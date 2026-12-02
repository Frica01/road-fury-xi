"""Deterministic attack rules + real two-client transport; no WebGL required."""
import asyncio, json, socket, subprocess, sys, tempfile, os, time, urllib.request
from pathlib import Path
from unittest.mock import patch
import websockets
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
from server import app as srv
from server import online_combat as c
count=0
def check(name, ok):
    global count
    assert ok, name
    count+=1; print('PASS',name,flush=True)

def fixture(mode='combat'):
    a,b,z=[srv.Peer(object()) for _ in range(3)]
    room=srv.Room('123456',a.id,'road',mode=mode,peers=[a,b,z],phase='race',race='race1',start_at=90)
    for i,p in enumerate(room.peers):
        p.room=room;p.sent_at=100;p.state={'d':100,'x':i*2,'v':60,'y':0,'seq':1,'down':False,'boost':True};p.rate_at=100
    return room,a,b,z

def update(t,*ps):
    for p in ps:p.sent_at=t;p.state['seq']+=1

def attack(r,p,t=100,side=1,w=1,**kw):
    return c.request(r,p,{'race':r.race,'side':side,'weapon':w,**kw},t)

def events(p):
    out=[]
    while not p.queue.empty():out.append(p.queue.get_nowait())
    return out

def rules():
    r,a,b,z=fixture('pure');check('pure mode rejects combat',not attack(r,a) and a.strike is None)
    r,a,b,z=fixture();r.start_at=101;check('cannot attack before start',not attack(r,a));r.start_at=90
    check('invalid weapon and side rejected',not attack(r,a,w=True) and not attack(r,a,side=0))
    check('old race rejected',not c.request(r,a,{'race':'old','side':1,'weapon':1},100))
    check('first attack accepted and nearest human locked',attack(r,a) and a.strike.target==b.id)
    check('same windup event broadcast to all peers',events(a)==events(b)==events(z))
    check('spam during windup rejected',not attack(r,a,100.1))
    update(100.44,a,b,z);c.advance(r,100.44);check('no early hit',a.hits==0)
    update(100.46,a,b,z);c.advance(r,100.46);check('hit resolved once at due time',a.hits==1 and b.received==1 and z.received==0)
    check('club penalty caps speed and disables boost',abs(b.state['v']-40.8)<1e-6 and not b.state['boost'])
    ev=events(a);check('identical hit event to all peers',ev==events(b)==events(z) and ev[0]['outcome']=='hit')
    c.advance(r,100.47);check('no duplicate resolution',a.hits==1)
    update(100.5,a,b,z);check('cooldown and victim attack lock',not attack(r,a,100.5) and not attack(r,b,100.5,side=-1))
    check('snapshot carries public penalty and score',c.snapshot(b)['received']==1 and c.snapshot(a)['hits']==1)
    with patch.object(srv,'now',return_value=100.6):
        srv.handle(b,{'type':'state','race':r.race,'state':{'d':104,'x':2,'y':0,'v':120,'seq':b.state['seq']+1,'boost':True}})
    check('server clamps speed despite client override',b.state['v']<=b.speed_cap and not b.state['boost'])
    with patch.object(srv,'now',return_value=100.7):
        before=b.state['d'];srv.handle(b,{'type':'state','race':r.race,'state':{'d':before+11,'x':2,'y':0,'v':120,'seq':b.state['seq']+1,'boost':True}})
    check('excess progress rejected during penalty',b.state['d']==before and any(x['type']=='correction' for x in events(b)))
    update(102,a,b,z);check('new attack allowed after cooldown',attack(r,a,102));b.state['x']=8;update(102.46,a,b,z);c.advance(r,102.46);check('lateral dodge succeeds',a.hits==1)
    r,a,b,z=fixture();attack(r,a,w=2);b.state['y']=2;update(100.56,a,b,z);c.advance(r,100.56);check('jump evades strike',a.hits==0 and b.received==0)
    r,a,b,z=fixture();b.state['x']=3.2;z.state['x']=9;attack(r,a);update(100.46,a,b,z);c.advance(r,100.46);check('club misses at chain-only distance',a.hits==0)
    r,a,b,z=fixture();b.state['x']=3.2;z.state['x']=9;attack(r,a,w=2);update(100.56,a,b,z);c.advance(r,100.56);check('chain reaches 3.2m',a.hits==1)
    r,a,b,z=fixture();attack(r,a);update(100.46,a,z);c.advance(r,100.46);check('stale victim is not hit',a.hits==0)
    r,a,b,z=fixture();attack(r,a);b.state['down']=True;update(100.46,a,b,z);c.advance(r,100.46);check('fallen victim protected',a.hits==0)
    r,a,b,z=fixture();attack(r,a);b.state['x']=-2;update(100.46,a,b,z);c.advance(r,100.46);check('locked side cannot hit opposite side',a.hits==0)
    r,a,b,z=fixture();attack(r,a,w=2);update(100.02,a,b,z);attack(r,b,100.02,side=-1,w=1);update(100.48,a,b,z);c.advance(r,100.48);check('faster club interrupts chain windup',b.hits==1 and a.hits==0 and a.strike is None and any(x.get('counter') for x in events(b)))
    r,a,b,z=fixture();attack(r,a);z.state['x']=4;attack(r,z,side=-1,w=2);update(100.46,a,b,z);c.advance(r,100.46);update(100.56,a,b,z);c.advance(r,100.56);check('victim immunity during slow prevents stun stacking',b.received==1 and z.hits==0)
    r,a,b,z=fixture();r.bots=[object()];b.finished=1;z.finished=2;attack(r,a);check('finished players and AI cannot be targeted',a.strike.target=='')
    c.reset(a);check('reset clears score, cooldown and pending strike',not a.strike and a.hits==a.received==a.attack_at==a.slow_until==0)
    r,a,b,z=fixture();r.phase='lobby';a.ready=b.ready=True
    srv.handle(b,{'type':'mode','mode':'pure'});check('guest cannot change mode',r.mode=='combat')
    srv.handle(a,{'type':'mode','mode':'pure'});check('host mode change clears readiness',r.mode=='pure' and not a.ready and not b.ready)

async def wire(port):
    url=f'ws://127.0.0.1:{port}/ws';origin=f'http://127.0.0.1:{port}'
    async def recv(ws,pred):
        async with asyncio.timeout(8):
            while True:
                m=json.loads(await ws.recv())
                if pred(m):return m
    async def send(ws,kind,**kw):await ws.send(json.dumps({'type':kind,**kw}))
    async with websockets.connect(url,origin=origin) as a,websockets.connect(url,origin=origin) as b:
        aa,bb=[await recv(ws,lambda m:m['type']=='hello') for ws in (a,b)]
        check('real protocol 6 hello',aa['protocol']==bb['protocol']==6)
        await send(a,'create',code='123456',mode='combat',target=8);await recv(a,lambda m:m['type']=='room');await send(b,'join',code='123456');await recv(b,lambda m:m['type']=='room');await send(a,'ready',ready=True);await send(b,'ready',ready=True);await recv(a,lambda m:m['type']=='room' and len(m['players'])==2 and all(p['ready'] for p in m['players']));await send(a,'start');sa=await recv(a,lambda m:m.get('phase')=='countdown');sb=await recv(b,lambda m:m.get('phase')=='countdown');check('combat room has same race and six pace AI',sa['race']==sb['race'] and sa['mode']=='combat' and len(sa['bots'])==6)
        await asyncio.sleep(max(0,sa['startAt']/1000-time.time())+.15)
        seq=0;y=0;stop=False
        async def states():
            nonlocal seq
            while not stop:
                seq+=1
                for ws,x,height in ((a,-.8,0),(b,.8,y)):
                    await send(ws,'state',race=sa['race'],state={'d':5,'x':x,'v':60,'y':height,'seq':seq,'boost':True})
                await asyncio.sleep(.1)
        task=asyncio.create_task(states())
        try:
            await recv(a,lambda m:m['type']=='room' and all(p['state']['seq']>0 for p in m['players']))
            await send(a,'attack',race=sa['race'],weapon=1,side=1)
            wa,wb=[await recv(ws,lambda m:m.get('outcome')=='windup') for ws in (a,b)];check('real shared locked target and windup',wa==wb and wa['target']==bb['id'])
            ha,hb=[await recv(ws,lambda m:m.get('outcome')=='hit') for ws in (a,b)];check('real clients receive identical hit and cap',ha==hb and ha['attacker']==aa['id'] and ha['target']==bb['id'])
            snap=await recv(b,lambda m:m['type']=='room' and any(p.get('combat',{}).get('received')==1 for p in m['players']));victim=next(p for p in snap['players'] if p['id']==bb['id']);check('real snapshot enforces speed cap',victim['state']['v']<=ha['cap'] and not victim['state']['boost'])
            await asyncio.sleep(1.35);await send(a,'attack',race=sa['race'],weapon=2,side=1);await recv(a,lambda m:m.get('outcome')=='windup');y=2
            ma,mb=[await recv(ws,lambda m:m.get('outcome')=='miss') for ws in (a,b)];check('real jump dodge broadcasts miss to both',ma==mb)
        finally:
            stop=True;await task
if __name__=='__main__':
    rules()
    with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
    with tempfile.TemporaryDirectory() as tmp:
        proc=subprocess.Popen([sys.executable,'-m','uvicorn','server.app:app','--host','127.0.0.1','--port',str(port),'--ws','websockets','--ws-max-size','4096'],cwd=ROOT,env={**os.environ,'ROAD_FURY_DATA':tmp},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        try:
            for _ in range(80):
                try:
                    with urllib.request.urlopen(f'http://127.0.0.1:{port}/healthz',timeout=.5):break
                except Exception:time.sleep(.1)
            else:raise RuntimeError('HTTP unavailable')
            asyncio.run(wire(port))
        finally:proc.terminate();proc.wait(timeout=10)
    print(f'{count}/{count} combat checks passed')
