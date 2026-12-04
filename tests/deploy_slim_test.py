"""Actual context export, ECR image/HTTP and distinct historical SHA rollback.
CI-hosted isolated runner only. Never run against a deployment server.
"""
import hashlib
import io
import json
import os
from pathlib import Path
import sqlite3
import subprocess
import sys
import tarfile
import tempfile
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
HISTORICAL = 'e2f0f56d03553d0e7553a69057f0a27a209908f3'  # compatible fixed baseline; not a production release
BASE = 'http://127.0.0.1:18080'
ECR = 'http://127.0.0.1:18081'
ROOT_FILES = {'Dockerfile','Dockerfile.ecr','requirements.txt','index.html','manifest.webmanifest','sw.js','tools/vendorize.py'}
RUNTIME_DIRS = {'src','server','styles','assets','downloads'}

def run(*args, cwd=ROOT, env=None, capture=False, input=None):
    p = subprocess.run(args,cwd=cwd,env=env,input=input,check=True,stdout=subprocess.PIPE if capture else None)
    return p.stdout

def read(*args, **kw):
    return run(*args,capture=True,**kw).decode().strip()

def get(base,path,body=None,token=None):
    headers={'Authorization':'Bearer '+token} if token else {}
    if body is not None: headers['Content-Type']='application/json'
    request=urllib.request.Request(base+path,data=json.dumps(body).encode() if body is not None else None,headers=headers)
    with urllib.request.urlopen(request,timeout=10) as response:
        return response.read()

def smoke(base,source=ROOT):
    run(sys.executable,str(source/'tools/smoke.py'),base,'--rooms',cwd=source)
    run(sys.executable,str(source/'tests/android_download_test.py'),base,cwd=source)
    assert get(base,'/assets/favicon.ico') == (source/'assets/favicon.ico').read_bytes()

def context_check(work):
    # Export the actual Docker-filtered build context, not a regex approximation.
    source=work/'source';source.mkdir()
    with tarfile.open(fileobj=io.BytesIO(run('git','archive','HEAD',capture=True)),mode='r:') as archive:
        archive.extractall(source,filter='data')
    probes=['src/.env','assets/private.pem','server/probe.sqlite3','downloads/secret.jks',
            'src/__pycache__/probe.pyc','src/node_modules/probe.js','tests/SLIM_PROBE',
            'android/SLIM_PROBE','docs/SLIM_PROBE','tools/SLIM_PROBE','artifacts/SLIM_PROBE','.git/SLIM_PROBE']
    for name in probes:
        p=source/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_text('synthetic excluded fixture')
    expected={p.relative_to(source).as_posix() for p in source.rglob('*') if p.is_file()
              and (p.relative_to(source).as_posix() in ROOT_FILES or p.relative_to(source).parts[0] in RUNTIME_DIRS)
              and p.relative_to(source).as_posix() not in probes}
    out=work/'export'
    run('docker','buildx','build','--progress=plain','--file','-','--output','type=local,dest='+str(out),str(source),
        input=b'FROM scratch\nCOPY . /context/\n')
    actual={p.relative_to(out/'context').as_posix() for p in (out/'context').rglob('*') if p.is_file()}
    assert actual==expected, {'missing':sorted(expected-actual),'unexpected':sorted(actual-expected)}
    assert all(name not in actual for name in probes)
    for name in ('downloads/ROAD-FURY-XI.apk','downloads/ROAD-FURY-XI-SHA256.txt','downloads/android-update.json','assets/favicon.ico','tools/vendorize.py'):
        assert name in actual
    print('PASS actual BuildKit whitelist export:',len(actual),'files',sum((out/'context'/p).stat().st_size for p in actual),'bytes; excluded',len(probes),'synthetic fixtures',flush=True)
    for name in ('src/.env','assets/private.pem','server/probe.sqlite3','downloads/secret.jks','artifacts/probe.png','android/app/build/probe.apk'):
        assert subprocess.run(['git','check-ignore','--no-index','-q',name],cwd=ROOT).returncode==0,name
    for name in ('.env.example','downloads/ROAD-FURY-XI.apk','docs/art/favicon.svg','开发文档.md'):
        assert subprocess.run(['git','check-ignore','--no-index','-q',name],cwd=ROOT).returncode==1,name
    print('PASS Git ignore secrets/output; retain signed APK, icon source and development history',flush=True)

def ecr_check():
    config=json.loads(read('docker','compose','-f','compose.yaml','-f','compose.override.yaml','config','--format','json'))
    assert config['services']['game']['build']['dockerfile']=='Dockerfile.ecr'
    image='rf-ecr-slim-ci:check';name='rf-ecr-slim-ci'
    run('docker','build','-f','Dockerfile.ecr','-t',image,'.')
    run('docker','run','--rm','-d','--name',name,'-p','127.0.0.1:18081:8000','--tmpfs','/app/data:rw,mode=1777',image)
    try:
        for _ in range(60):
            try:
                if json.loads(get(ECR,'/healthz'))['ok']:break
            except (OSError,ValueError):pass
            time.sleep(1)
        else: raise RuntimeError('ECR container did not become healthy')
        smoke(ECR)
        print('PASS actual pinned ECR build, HTTP, WebSocket, signed APK and ICO',flush=True)
    finally:
        run('docker','stop',name)

def historical_check(work):
    sha=read('git','rev-parse','HEAD')
    assert sha!=HISTORICAL
    # Checkout a real previous candidate in an isolated worktree, not a fake journal.
    run('git','fetch','--no-tags','origin',HISTORICAL)
    historical=work/'historical'
    run('git','worktree','add','--detach',str(historical),HISTORICAL)
    try:
        live=json.loads(read('docker','inspect','--type','container','road-fury-server'))[0]
        project=live['Config']['Labels']['com.docker.compose.project']
        assert live['Mounts'][0]['Name']=='road-fury-saves'
        env=dict(os.environ,RF_STATE_DIR=str(work/'journal'),RF_COMPOSE_MODE='standard')
        # First create a disposable real save; check it across old/new/rollback.
        backup={'format':'road-fury-save','version':1,'data':{'roadfury8':{'cash':137,'level':1,'stage':2,'outfit':'azure'},'rf105records':[],'rf11ghosts':{},'rf11settings':{}}}
        token=json.loads(get(BASE,'/api/saves',body=backup))['token']
        def save_ok():
            result=json.loads(get(BASE,'/api/saves',token=token))
            assert result['backup']==backup and result['revision']==1
        run('docker','compose','-p',project,'-f','compose.yaml','up','-d','--build','--wait',cwd=historical)
        save_ok()
        run('bash','deploy.sh','adopt',cwd=historical,env=env)
        run('bash','deploy.sh',sha,env=env)
        state_path=Path(env['RF_STATE_DIR'])/'state.json'
        state=json.loads(state_path.read_text())
        assert state['current']['commit']==sha and state['previous']['commit']==HISTORICAL and not state['pending']
        assert read('docker','image','ls','road-fury','--format','{{.Repository}}:{{.Tag}}')=='road-fury:latest'
        save_ok();smoke(BASE)
        run('bash','rollback.sh',env=env)
        state=json.loads(state_path.read_text())
        assert state['current']['commit']==HISTORICAL and state['previous']['commit']==sha and not state['pending']
        assert read('docker','image','ls','road-fury','--format','{{.Repository}}:{{.Tag}}')=='road-fury:latest'
        save_ok();smoke(BASE,historical)
        backups=list((Path(env['RF_STATE_DIR'])/'backups').glob('*.sqlite3'))
        assert len(backups)>=2
        for p in backups:
            assert hashlib.sha256(p.read_bytes()).hexdigest()==p.with_suffix('.sha256').read_text().split()[0]
            with sqlite3.connect(p.resolve().as_uri()+'?mode=ro',uri=True) as db:
                assert db.execute('PRAGMA quick_check').fetchall()==[('ok',)]
        assert read('git','rev-parse','HEAD')==sha
        print('PASS distinct historical SHA rebuild rollback, real save persistence, SHA256/SQLite backups and fixed image tag',flush=True)
    finally:
        run('git','worktree','remove',str(historical))

if __name__=='__main__':
    assert os.environ.get('GITHUB_ACTIONS')=='true' and os.environ.get('RUNNER_ENVIRONMENT')=='github-hosted' and os.environ.get('RUNNER_TEMP'), 'isolated GitHub-hosted CI only'
    assert not os.environ.get('RF_PUBLIC_HEALTH_URL'), 'no production health endpoint in CI'
    with tempfile.TemporaryDirectory(dir=os.environ['RUNNER_TEMP'],prefix='rf-slim-') as d:
        work=Path(d)
        context_check(work)
        ecr_check()
        historical_check(work)
