"""Manually invoked deployment for the standard ROAD FURY XI Compose topology."""
import datetime as dt
import fcntl
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import uuid

ROOT = Path(__file__).resolve().parents[1]
CONTAINER = 'road-fury-server'
VOLUME = 'road-fury-saves'
STATE = Path(os.environ.get('RF_STATE_DIR', str(Path.home()/'.local/state/road-fury-xi'))).expanduser().resolve()


def run(*args, capture=False):
    return subprocess.run(args, cwd=ROOT, check=True, text=True,
                          stdout=subprocess.PIPE if capture else None).stdout


def read(*args):
    return run(*args, capture=True).strip()


def git_head(ref='HEAD'):
    return read('git', 'rev-parse', '--verify', ref+'^{commit}')


def clean_checkout():
    if read('git', 'status', '--porcelain'):
        raise RuntimeError('Working tree is dirty; use a clean deployment checkout')


def stamp():
    return dt.datetime.now(dt.timezone.utc).strftime('%Y%m%dT%H%M%SZ')+'-'+uuid.uuid4().hex[:8]


def inspect_container():
    return json.loads(read('docker', 'inspect', '--type', 'container', CONTAINER))[0]


def assert_volume(live=None):
    run('docker', 'volume', 'inspect', VOLUME, capture=True)
    if live is not None:
        mounts = live['Mounts']
        if len(mounts) != 1 or not any(m['Type']=='volume' and m.get('Name')==VOLUME
                                      and m['Destination']=='/app/data' and m['RW'] for m in mounts):
            raise RuntimeError('Unexpected live mounts; manual deployment required')


def compose_args(project, mode, extra=None):
    args = ['docker','compose','--project-directory',str(ROOT),'-p',project,'-f',str(ROOT/'compose.yaml')]
    if mode == 'ecr':
        args += ['-f',str(ROOT/'compose.override.yaml')]
    elif mode != 'standard':
        raise RuntimeError('RF_COMPOSE_MODE must be standard or ecr')
    if extra:
        args += ['-f',str(extra)]
    return args


def validate_config(config):
    services = config.get('services', {})
    if set(services) != {'game'} or set(config.get('volumes', {})) != {'road_fury_saves'}:
        raise RuntimeError('Unsupported Compose topology; manual deployment required')
    game = services['game']
    mounts = game.get('volumes', [])
    if game.get('container_name') != CONTAINER or len(mounts) != 1:
        raise RuntimeError('Unexpected container name or mount count')
    mount = mounts[0]
    if (mount.get('type'),mount.get('source'),mount.get('target'),bool(mount.get('read_only'))) != (
            'volume','road_fury_saves','/app/data',False):
        raise RuntimeError('Unexpected service mount')
    if config['volumes']['road_fury_saves'].get('name') != VOLUME:
        raise RuntimeError('Unexpected data volume name')
    return config


def runtime_config(config, image):
    config = json.loads(json.dumps(validate_config(config)))
    config['services']['game'].pop('build', None)
    config['services']['game']['image'] = image
    return config


def image_id(image):
    return read('docker','image','inspect','--format','{{.Id}}',image)


def write_state(state):
    with tempfile.NamedTemporaryFile(mode='w',dir=STATE,delete=False) as file:
        json.dump(state,file,indent=2)
        file.flush()
        os.fsync(file.fileno())
        path = Path(file.name)
    path.replace(STATE/'state.json')


def load_state():
    if not (STATE/'state.json').is_file():
        raise RuntimeError('Run deploy.sh adopt on the currently deployed checkout first')
    return json.loads((STATE/'state.json').read_text())


def verify_live(state):
    live = inspect_container()
    assert_volume(live)
    if live['Config']['Labels'].get('com.docker.compose.project') != state['project']:
        raise RuntimeError('Live Compose project changed')
    if live['Image'] != state['current']['image_id']:
        raise RuntimeError('Live image differs from deployment journal; inspect manually')
    if image_id(state['current']['image']) != state['current']['image_id']:
        raise RuntimeError('Retained image tag changed')
    return live


def backup():
    assert_volume(inspect_container())
    directory = STATE/'backups'
    directory.mkdir(mode=0o700,exist_ok=True)
    path = directory/('guest-saves-'+stamp()+'.sqlite3')
    try:
        with path.open('xb') as file:
            subprocess.run(['docker','exec',CONTAINER,'python','-m','server.backup'],
                           cwd=ROOT,stdout=file,check=True)
            file.flush()
            os.fsync(file.fileno())
        if path.stat().st_size < 100:
            raise RuntimeError('SQLite backup empty or invalid')
        with path.open('rb') as file:
            digest = hashlib.file_digest(file,'sha256').hexdigest()
        path.with_suffix('.sha256').write_text(digest+'  '+path.name+'\n')
    except BaseException:
        path.unlink(missing_ok=True)
        raise
    print('Verified backup:',path,flush=True)
    return str(path)


def start(record, project):
    assert_volume()
    if image_id(record['image']) != record['image_id']:
        raise RuntimeError('Retained image tag does not match recorded ID')
    with tempfile.NamedTemporaryFile(mode='w',suffix='.json',dir=STATE) as file:
        json.dump(record['config'],file)
        file.flush()
        run('docker','compose','--project-directory',str(ROOT),'-p',project,'-f',file.name,
            'up','-d','--no-build','--pull','never','--wait','--wait-timeout','120','game')
    live = inspect_container()
    assert_volume(live)
    if live['Image'] != record['image_id'] or live['Config']['Labels'].get('com.docker.compose.project') != project:
        raise RuntimeError('Unexpected running image or project')
    run('docker','exec',CONTAINER,'python','-c',
        "import json,urllib.request; r=json.load(urllib.request.urlopen('http://127.0.0.1:8000/healthz',timeout=5)); assert r['ok'],r")
    print('Healthy:',record['image'],flush=True)


def adopt():
    if (STATE/'state.json').exists():
        raise RuntimeError('Deployment journal already exists; refusing to replace it')
    clean_checkout()
    mode = os.environ.get('RF_COMPOSE_MODE','')
    live = inspect_container()
    assert_volume(live)
    if not live['State']['Running']:
        raise RuntimeError('Existing service is not running')
    project = live['Config']['Labels'].get('com.docker.compose.project')
    if not project:
        raise RuntimeError('Container is not managed by Compose')
    args = compose_args(project,mode)
    config = validate_config(json.loads(read(*args,'config','--format','json')))
    expected = read(*args,'config','--hash','game').split()[-1]
    if live['Config']['Labels'].get('com.docker.compose.config-hash') != expected:
        raise RuntimeError('Live Compose config differs from checkout; adopt the actual deployed configuration or manage manually')
    image = 'road-fury:retained-'+stamp()
    run('docker','image','tag',live['Image'],image)
    current = dict(commit=git_head(),image=image,image_id=live['Image'],config=runtime_config(config,image))
    write_state(dict(project=project,mode=mode,current=current,previous=None,pending=None))
    print('Adopted running image:',image,'commit:',current['commit'],flush=True)


def deploy(ref):
    state = load_state()
    if state['pending']:
        raise RuntimeError('Interrupted deployment recorded; run rollback.sh before another deployment')
    clean_checkout()
    commit = git_head(ref)
    if commit != git_head():
        raise RuntimeError('Requested commit is not checked out; fetch and checkout the approved commit first')
    verify_live(state)
    mode = state['mode']
    if os.environ.get('RF_COMPOSE_MODE',mode) != mode:
        raise RuntimeError('Compose mode changed; use manual migration')
    project = state['project']
    image = 'road-fury:git-'+commit[:12]+'-'+stamp()
    with tempfile.NamedTemporaryFile(mode='w',suffix='.json',dir=STATE) as override:
        json.dump({'services':{'game':{'image':image}}},override)
        override.flush()
        args = compose_args(project,mode,override.name)
        config = validate_config(json.loads(read(*args,'config','--format','json')))
        backup_path = backup()
        run(*args,'build','game')
    candidate = dict(commit=commit,image=image,image_id=image_id(image),config=runtime_config(config,image))
    state['pending'] = dict(candidate=candidate,backup=backup_path)
    write_state(state)
    try:
        start(candidate,project)
    except Exception:
        print('Deployment failed; reverting to retained image/config',file=sys.stderr,flush=True)
        start(state['current'],project)
        state['pending'] = None
        write_state(state)
        raise RuntimeError('Deployment failed; previous service restored')
    state['previous'],state['current'],state['pending'] = state['current'],candidate,None
    write_state(state)


def rollback():
    state = load_state()
    if state['pending']:
        target = state['current']
    else:
        target = state['previous']
        if not target:
            raise RuntimeError('No previous deployment recorded')
        verify_live(state)
        backup()
        state['pending'] = dict(candidate=target,rollback=True)
        write_state(state)
    start(target,state['project'])
    state['current'],state['previous'],state['pending'] = target,None,None
    write_state(state)


def main():
    if len(sys.argv) != 2:
        raise RuntimeError('Usage: deploy.sh adopt|status|logs|<checked-out-commit-or-tag>; rollback.sh')
    if STATE == ROOT or ROOT in STATE.parents:
        raise RuntimeError('Deployment state must be outside the Git checkout')
    os.umask(0o077)
    STATE.mkdir(parents=True,exist_ok=True,mode=0o700)
    STATE.chmod(0o700)
    with (STATE/'lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX | fcntl.LOCK_NB)
        command = sys.argv[1]
        if command == 'adopt':
            adopt()
        elif command == 'rollback':
            rollback()
        elif command == 'status':
            state=load_state()
            print('Current:',state['current']['commit'],state['current']['image'])
            print('Previous:',state['previous']['commit'] if state['previous'] else 'none')
            print('Pending:',bool(state['pending']))
            run('docker','ps','-a','--filter','name=^/road-fury-server$')
        elif command == 'logs':
            run('docker','logs','--tail','100',CONTAINER)
        else:
            deploy(command)


if __name__ == '__main__':
    try:
        main()
    except (RuntimeError, OSError, subprocess.CalledProcessError, ValueError, KeyError) as error:
        print('Deployment stopped:',error,file=sys.stderr)
        sys.exit(1)
