"""Owner-dispatched, same-repository APK archive. No signing secrets or deploy."""
import hashlib
import io
import json
import os
import re
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

REPO = 'Frica01/road-fury-xi'
CERT = '83621d808df986c94d846dd80dc14ffd47d8defdfd04bccf30e54b72cfeaba23'
NAMES = ('ROAD-FURY-XI.apk','ROAD-FURY-XI-SHA256.txt','android-update.json')
PATHS = {'downloads/'+n for n in NAMES}
ARCHIVE_ONLY = {'.github/workflows/android-stable.yml','tools/archive_signed_apk.py',
                'CONTEXT.md','开发文档.md','DEPLOYMENT.md','android/README.md'}
ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)

def require(ok, msg):
    if not ok:
        raise RuntimeError(msg)

def git(*args):
    return subprocess.check_output(['git',*args],text=True).strip()

def api(path):
    return json.loads(subprocess.check_output(['gh','api','repos/'+REPO+'/'+path],timeout=60))

def listing(path,key):
    result = api(path)
    require(result['total_count']==len(result[key]),'Incomplete API listing: '+key)
    return result[key]

def owner_branch():
    require(os.environ.get('GITHUB_REPOSITORY')==REPO,'Wrong repository')
    require(os.environ.get('GITHUB_EVENT_NAME')=='workflow_dispatch','Manual dispatch required')
    for name in ('GITHUB_ACTOR','GITHUB_TRIGGERING_ACTOR'):
        require(os.environ.get(name,'').lower()==REPO.split('/')[0].lower(),'Repository owner approval required')
    branch = os.environ.get('GITHUB_REF_NAME','')
    require(os.environ.get('GITHUB_REF_TYPE')=='branch' and branch.startswith('android-build/'),
            'Select the approved android-build/ release branch (not main)')
    sha = os.environ['GITHUB_SHA']
    require(git('rev-parse','HEAD')==sha,'Checkout SHA mismatch')
    require(not git('status','--porcelain','--untracked-files=all'),'Dirty checkout')
    require(api('git/ref/heads/'+branch)['object']['sha']==sha,'Branch advanced; stop')
    return branch,sha

def trusted(run,workflow,sha,branch):
    return (run['repository']['full_name']==REPO and run['head_repository']['full_name']==REPO
            and run['workflow_id']==workflow['id'] and run['head_sha']==sha
            and run['head_branch']==branch and run['event']=='workflow_dispatch'
            and run['path'].split('@')[0]==workflow['path'])

def jobs(run):
    return listing(f"actions/runs/{run['id']}/attempts/{run['run_attempt']}/jobs?per_page=100",'jobs')

def full_before(sha,branch,deadline):
    workflow=api('actions/workflows/ci.yml')
    runs=listing(f"actions/workflows/ci.yml/runs?head_sha={sha}&event=workflow_dispatch&per_page=100",'workflow_runs')
    candidates=sorted((r for r in runs if trusted(r,workflow,sha,branch) and r['created_at']<=deadline),
                      key=lambda r:r['id'],reverse=True)
    require(candidates,'No independent FULL for exact signing source')
    run=api(f"actions/runs/{candidates[0]['id']}")
    require(trusted(run,workflow,sha,branch) and run['status']=='completed' and run['conclusion']=='success'
            and run['updated_at']<=deadline,'Latest independent FULL not passed before signing')
    policy=json.loads(git('show',sha+':.github/ci/policy.json'))
    js=jobs(run)
    require(all(j['status']=='completed' and j['conclusion']=='success'
                and j['run_attempt']==run['run_attempt'] for j in js),'Incomplete/failed FULL jobs')
    require(all(sum(j['name']==n for j in js)==1 for n in policy['fullJobs']),'Required FULL jobs missing')
    print('Verified independent FULL',run['id'],'attempt',run['run_attempt'],'source',sha,flush=True)
    return run

def signed_artifact(run_id,branch,target):
    require(re.fullmatch(r'[1-9][0-9]*',run_id) is not None,'Invalid source run ID')
    run=api('actions/runs/'+run_id)
    workflow=api('actions/workflows/android-stable.yml')
    source=run['head_sha']
    require(trusted(run,workflow,source,branch),'Wrong signing workflow/repo/branch/event')
    current=run_id==os.environ['GITHUB_RUN_ID']
    require((current and source==target and run['run_attempt']==int(os.environ['GITHUB_RUN_ATTEMPT']))
            or (not current and run['status']=='completed' and run['conclusion']=='success'),'Source run not successful')
    require(subprocess.run(['git','merge-base','--is-ancestor',source,target]).returncode==0,'Source not an ancestor')
    changes=set(filter(None,git('diff','--name-only','--no-renames','-z',source,target).split('\0')))
    unexpected=changes-(ARCHIVE_ONLY|PATHS)
    require(not unexpected,'Signing source runtime/build inputs changed: '+repr(sorted(unexpected)))
    full=full_before(source,branch,run['created_at'])
    signed=[j for j in jobs(run) if j['name']=='signed']
    require(len(signed)==1 and signed[0]['status']=='completed' and signed[0]['conclusion']=='success'
            and signed[0]['run_attempt']==run['run_attempt'],'Missing latest signed job')
    require(any(s['name']=='Verify signed release and write download metadata' and s['conclusion']=='success'
                for s in signed[0]['steps']),'Missing actual APK signature verification')
    arts=listing('actions/runs/'+run_id+'/artifacts?per_page=100','artifacts')
    matches=[a for a in arts if a['name']=='ROAD-FURY-XI-Android-Stable' and not a['expired']]
    require(len(matches)==1,'Missing or ambiguous stable artifact')
    artifact=matches[0]
    require(artifact['created_at']>=signed[0]['started_at'] and artifact['created_at']<=signed[0]['completed_at'],
            'Artifact does not belong to latest signed job interval')
    raw=subprocess.check_output(['gh','api',f"repos/{REPO}/actions/artifacts/{artifact['id']}/zip"],timeout=90)
    require(artifact.get('digest')=='sha256:'+hashlib.sha256(raw).hexdigest(),'Artifact ZIP digest mismatch')
    return run,full,artifact,raw

def archive():
    branch,target=owner_branch()
    version=int(os.environ['VERSION_CODE'])
    require(os.environ['FRICA_CERT']==CERT,'Original certificate mismatch')
    run,full,artifact,raw=signed_artifact(os.environ['SOURCE_RUN'],branch,target)
    with tempfile.TemporaryDirectory(prefix='rf-signed-') as tmp:
        folder=Path(tmp)
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            entries=z.namelist()
            # apksigner also emits a v4 idsig sidecar. It is not a download-trio member.
            allowed=set(NAMES)|{NAMES[0]+'.idsig'}
            require(len(entries)==len(set(entries)) and set(NAMES)<=set(entries)<=allowed,
                    'Unexpected or duplicate artifact paths: '+repr(entries))
            for name in NAMES:
                info=z.getinfo(name)
                require(0<info.file_size<=32*1024*1024,'Invalid artifact size')
                (folder/name).write_bytes(z.read(name))
        meta=json.loads((folder/NAMES[2]).read_text())
        require(meta['versionCode']==version,'Requested version differs from signed artifact')
        old=json.loads((ROOT/'downloads'/NAMES[2]).read_text())
        if old['versionCode']==version:
            require(all((ROOT/'downloads'/n).read_bytes()==(folder/n).read_bytes() for n in NAMES),
                    'Same version has different bytes; never overwrite')
            print('Already archived, identical verified source artifact; no commit')
            with open(os.environ['GITHUB_OUTPUT'],'a') as out:
                print('commit='+target,'changed=false',sep='\n',file=out)
            return
        require(old['versionCode']<version,'Version must increase')
        sdk=Path(os.environ['ANDROID_HOME'])/'build-tools/35.0.0'
        subprocess.run([sys.executable,'android/tools/import-signed-apk.py',str(folder),
                        '--apksigner',str(sdk/'apksigner'),'--aapt',str(sdk/'aapt'),
                        '--signer-sha256',CERT],check=True)
    require(set(git('diff','--name-only','--no-renames').splitlines())==PATHS
            and not git('ls-files','--others','--exclude-standard')
            and not git('diff','--cached','--name-only'),
            'Unexpected changed paths (expected only three tracked files)')
    subprocess.run(['git','add','--',*sorted(PATHS)],check=True)
    require(set(git('diff','--cached','--name-only').splitlines())==PATHS,'Unexpected staged paths')
    require(api('git/ref/heads/'+branch)['object']['sha']==target,'Branch advanced before archive')
    subprocess.run(['git','-c','user.name=github-actions[bot]','-c','user.email=41898282+github-actions[bot]@users.noreply.github.com',
                    'commit','-m',f"Archive signed APK V{version}",
                    '-m',f"Source {run['head_sha']}; FULL {full['id']} attempt {full['run_attempt']}; signed {run['id']} attempt {run['run_attempt']}; artifact {artifact['id']}; APK SHA256 {meta['sha256']}"],check=True)
    commit=git('rev-parse','HEAD')
    subprocess.run(['git','push','origin','HEAD:refs/heads/'+branch],check=True)
    require(api('git/ref/heads/'+branch)['object']['sha']==commit,'Archive push not confirmed')
    with open(os.environ['GITHUB_OUTPUT'],'a') as out:
        print('commit='+commit,'changed=true',sep='\n',file=out)
    print('ARCHIVED',commit,'tree',git('rev-parse','HEAD^{tree}'),'version',version,'SHA256',meta['sha256'],flush=True)

if __name__=='__main__':
    if sys.argv[1:]==['--preflight']:
        b,s=owner_branch()
        current=api('actions/runs/'+os.environ['GITHUB_RUN_ID'])
        full_before(s,b,current['created_at'])
    else:
        require(not sys.argv[1:],'Unexpected arguments')
        archive()
