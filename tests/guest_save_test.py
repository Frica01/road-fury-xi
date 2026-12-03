"""Real FastAPI route integration and SQLite persistence; isolated temporary data."""
import json, os, sys, tempfile, sqlite3, subprocess
from pathlib import Path
from unittest.mock import patch
from fastapi.testclient import TestClient
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
from server.app import app
from server import saves
n=0
def check(label,value):
    global n
    assert value,label
    n+=1;print('PASS',label)
backup={'format':'road-fury-save','version':1,'data':{'roadfury8':{'cash':100,'level':1,'stage':2,'outfit':'azure'},'rf105records':[],'rf11ghosts':{},'rf11settings':{}}}
with tempfile.TemporaryDirectory() as d,patch.dict(os.environ,{'ROAD_FURY_DATA':d}):
    with TestClient(app) as c:
        def get(key,**headers):return c.get('/api/saves',headers={'Authorization':'Bearer '+key,**headers})
        r=c.post('/api/saves',json=backup);check('create guest backup',r.status_code==201);token=r.json()['token'];check('256-bit recovery key',len(token)==43 and r.json()['revision']==1);auth={'Authorization':'Bearer '+token}
        check('private backup readable and no-store',get(token).json()['backup']==backup and get(token).headers['cache-control']=='no-store')
        check('no token rejected',c.get('/api/saves').status_code==401)
        check('wrong token rejected',get('a'*43).status_code==404)
        check('cross-site origin rejected',get(token,Origin='https://evil.example').status_code==403)
        check('invalid JSON rejected',c.post('/api/saves',content='{',headers={'Content-Type':'application/json'}).status_code==400)
        check('oversized payload rejected',c.post('/api/saves',content='x'*3_000_001,headers={'Content-Type':'application/json'}).status_code==413)
        check('invalid schema rejected',c.post('/api/saves',json={'format':'road-fury-save'}).status_code==400)
        check('invalid level rejected',c.post('/api/saves',json={**backup,'data':{**backup['data'],'roadfury8':{'cash':0,'stage':0,'level':6}}}).status_code==400)
        check('missing revision rejected',c.put('/api/saves',headers=auth,json=backup).status_code==428)
        check('stale revision rejected',c.put('/api/saves',headers={**auth,'If-Match':'2'},json=backup).status_code==409)
        check('rapid repeated update rejected',c.put('/api/saves',headers={**auth,'If-Match':'1'},json=backup).status_code==429)
        changed=json.loads(json.dumps(backup));changed['data']['roadfury8']['cash']=200;changed['data']['roadfury8']['career']={'stars':{'coast':3,'fighter':3}};changed['data']['roadfury8']['cosmetics']={'paint':'careerCopper','rim':'silver','flame':'theme'}
        changed['data']['roadfury8']['mounts']=['horse','eagle'];changed['data']['roadfury8']['vehicle']='horse'
        invalid=json.loads(json.dumps(changed));invalid['data']['roadfury8']['mounts']=['horse','horse'];check('duplicate mounts rejected',c.post('/api/saves',json=invalid).status_code==400)
        invalid['data']['roadfury8']['mounts']=['unknown'];check('unknown mount rejected',c.post('/api/saves',json=invalid).status_code==400)
        changed['data']['roadfury8']['mountClaims']=['owl']
        invalid=json.loads(json.dumps(changed));invalid['data']['roadfury8']['mountClaims']=['horse'];check('invalid claim rejected',c.post('/api/saves',json=invalid).status_code==400)
        invalid=json.loads(json.dumps(changed));invalid['data']['roadfury8']['mountClaims']=['eagle'];check('already owned claim rejected',c.post('/api/saves',json=invalid).status_code==400)
        import time
        with patch.object(saves.time,'time',return_value=time.time()+3):
            r=c.put('/api/saves',headers={**auth,'If-Match':'1'},json=changed);check('valid revision increments',r.status_code==200 and r.json()['revision']==2)
        check('concurrent old revision cannot overwrite',c.put('/api/saves',headers={**auth,'If-Match':'1'},json=backup).status_code==409 and get(token).json()['backup']==changed)
        with sqlite3.connect(Path(d)/'guest_saves.sqlite3') as db:
            row=db.execute('select digest,revision from saves').fetchone();check('only hash of recovery token stored',row[0]==saves.digest(token) and row[0]!=token and row[1]==2)
        with patch.object(saves,'MAX_SAVES',1):check('storage capacity bounded',c.post('/api/saves',json=backup).status_code==507)
    # New interpreter, same persisted database; no shared in-process state.
    result=subprocess.check_output([sys.executable,'-c','from server.saves import read,digest; import sys,json; print(json.dumps(read(digest(sys.argv[1]))))',token],cwd=ROOT,env=os.environ)
    check('new process recovers persisted snapshot',json.loads(result)['backup']==changed)
    check('career stars and paint preserved by cloud storage',json.loads(result)['backup']['data']['roadfury8']['career']=={'stars':{'coast':3,'fighter':3}} and json.loads(result)['backup']['data']['roadfury8']['cosmetics']['paint']=='careerCopper')
    with TestClient(app) as c:
        check('delete removes cloud only',c.delete('/api/saves',headers=auth).status_code==200 and c.get('/api/saves',headers=auth).status_code==404)
print(f'{n}/{n} guest-save integration checks passed')
