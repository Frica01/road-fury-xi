"""Deterministic cooperative rules + real two-client WebSocket integration."""
import asyncio, json, os, socket, subprocess, sys, tempfile, time, urllib.request
from pathlib import Path
from unittest.mock import patch
import websockets
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
from server import app as srv, online_escape as esc, online_combat as combat, online_world as world
count=0
def check(name,ok):
    global count
    assert ok,name
    count+=1;print('PASS',name,flush=True)
def msg(p,kind,**kw):srv.handle(p,dict(type=kind,**kw))
def fixture(mode='escape'):
    a,b=[srv.Peer(object()) for _ in range(2)]
    r=srv.Room('123456',a.id,'road',mode=mode,peers=[a,b],phase='race',race='race1',start_at=90)
    esc.configure(r);esc.begin(r);world.begin(r)
    for i,p in enumerate(r.peers):
        p.room=r;p.sent_at=100;p.state=dict(d=100+i*10,x=i,v=0,y=0,seq=1,down=False,boost=False);p.rate_at=100
    r.rex_d=93;r.escape_tick=99.9
    return r,a,b
def fresh(r,t):
    for p in r.peers:p.sent_at=t
    esc.advance(r,t)
def rules():
    r,a,b=fixture();check('fixed jungle 1 lap 0 bots', (r.map,r.laps,r.target)==('jungle',1,0));check('22 shared nitro pickups only',len(r.items)==22 and all(v[3]=='nitro' for v in r.items.values()))
    snap=r.snapshot();check('cooperative snapshot separate from combat', 'escape' in snap and all('escape' in p and 'world' in p and 'combat' not in p for p in snap['players']))
    check('no teammate attacks',not combat.request(r,a,dict(race=r.race,side=1,weapon=1),100))
    a.escape_grace=101;fresh(r,100);check('start/recovery grace protects rider',a.caught_until==0)
    a.escape_grace=0;fresh(r,100.1);check('server catches slowest rider',a.caught_until==115.1 and b.caught_until==0 and a.state['v']==0)
    with patch.object(srv,'now',return_value=100.2):
        msg(a,'state',race=r.race,state=dict(d=5999,x=35,v=120,y=30,seq=2,boost=True));check('captured rider cannot advance or steer',(a.state['d'],a.state['x'],a.state['v'],a.state['y'],a.state['seq'],a.state['boost'])==(100,0,0,0,2,False))
    b.state['v']=20;fresh(r,100.3);check('fast passing is not rescue',not r.rescue_helper)
    b.state['v']=0;b.state['d']=121;fresh(r,100.4);check('out of range is not rescue',not r.rescue_helper)
    b.state['d']=110;b.state['y']=2;fresh(r,100.5);check('airborne helper cannot rescue',not r.rescue_helper)
    b.state['y']=0;fresh(r,100.6);check('nearby slow grounded helper starts timer',r.rescue_helper==b.id)
    b.sent_at=100.6;a.sent_at=101.1;esc.advance(r,101.1);check('stale helper resets timer',not r.rescue_helper)
    fresh(r,101.2);fresh(r,101.7);check('hold required',a.caught_until>0 and b.rescues==0)
    fresh(r,102.1);check('rescued rider released; helper credited',a.caught_until==0 and b.rescues==1);check('both awarded 15 once',a.nitro_granted==b.nitro_granted==15);check('rex pushed back 65m and grace granted',r.rex_d<=35 and a.escape_grace==b.escape_grace==110.1)
    fresh(r,102.2);check('no repeated rescue grant',a.nitro_granted==b.nitro_granted==15)
    r,a,b=fixture();fresh(r,100);b.finished=1000;fresh(r,101);check('finished rider cannot rescue',not r.rescue_helper);fresh(r,115.1);check('rescue deadline fails whole team',r.phase=='results' and r.escape_outcome=='failed')
    r,a,b=fixture();fresh(r,390);check('five minute limit',r.phase=='results' and r.escape_outcome=='failed')
    r,a,b=fixture();r.start_at=40;a.state['d']=b.state['d']=5900
    with patch.object(srv,'now',return_value=102.) as clock:
        msg(a,'state',race=r.race,state=dict(d=6000,x=0,v=80,y=0,seq=2));check('first arrival not victory',a.finished is not None and r.phase=='race')
        clock.return_value=102.1;msg(b,'state',race=r.race,state=dict(d=6000,x=0,v=80,y=0,seq=2));check('all riders arrive => team victory',r.phase=='results' and r.escape_outcome=='escaped')
        msg(a,'rematch');check('rematch clears escape and grants',r.phase=='lobby' and r.escape_outcome=='' and not r.items and all(p.caught_until==p.rescues==p.nitro_granted==0 for p in r.peers))
        msg(b,'mode',mode='pure');check('guest cannot change escape mode',r.mode=='escape');msg(a,'laps',laps=3);msg(a,'target',target=21);msg(a,'map',map='road');check('escape rules locked',(r.map,r.laps,r.target)==('jungle',1,0))
        msg(a,'mode',mode='pure');check('other mode restores legal lap count',r.mode=='pure' and r.laps==2 and 'escape' not in r.snapshot())
    r,a,b=fixture('pure');esc.advance(r,100);check('pure remains unaffected',not a.caught_until and 'escape' not in r.snapshot() and not r.items)
    r,a,b=fixture();a.state.update(d=175,x=-2.5,v=60);old=dict(a.state);a.state['d']=181;world.collect(r,a,old,.1,100);check('co-op shared nitro grant',a.nitro_granted==25 and len(r.items)==21)
    b.state.update(d=181,x=-2.5,v=60);world.collect(r,b,old,.1,100);check('co-op pickup cannot be duplicated',b.nitro_granted==0)

async def wire(port):
    url=f'ws://127.0.0.1:{port}/ws'
    async def recv(ws,pred):
        async with asyncio.timeout(18):
            while True:
                m=json.loads(await ws.recv())
                if pred(m):return m
    async def send(ws,kind,**kw):await ws.send(json.dumps(dict(type=kind,**kw)))
    async with websockets.connect(url) as a,websockets.connect(url) as b:
        ha,hb=[await recv(ws,lambda m:m['type']=='hello') for ws in (a,b)];check('real WS protocol 6',ha['protocol']==hb['protocol']==6)
        await send(a,'create',code='123456',mode='escape',map='road',laps=1,target=21);await recv(a,lambda m:m['type']=='room');await send(b,'join',code='123456');await recv(b,lambda m:m['type']=='room');await send(a,'ready',ready=True);await send(b,'ready',ready=True);await recv(a,lambda m:m['type']=='room' and len(m['players'])==2 and all(p['ready'] for p in m['players']));await send(a,'start')
        sa,sb=[await recv(ws,lambda m:m.get('phase')=='countdown') for ws in (a,b)];check('real clients same cooperative layout and clock',sa['race']==sb['race'] and sa['startAt']==sb['startAt'] and sa['items']==sb['items'] and not sa['bots'] and sa['laps']==1)
        await asyncio.sleep(max(0,sa['startAt']/1000-time.time())+.1)
        seq=0;helping=False;cheat=False;stop=False
        async def states():
            nonlocal seq
            while not stop:
                seq+=1
                elapsed=time.time()-sa['startAt']/1000
                for ws,d,x in ((a,6000 if cheat else 0,-.8),(b,10 if helping else min(30,elapsed*50),.8)):
                    await send(ws,'state',race=sa['race'],state=dict(d=d,x=x,v=0,y=0,seq=seq))
                await asyncio.sleep(.1)
        task=asyncio.create_task(states())
        try:
            victim=lambda m:m.get('type')=='room' and any(p.get('escape',{}).get('caughtUntil',0)>0 for p in m['players'])
            va,vb=[await recv(ws,victim) for ws in (a,b)];check('real clients agree on shared capture and rex',va['escape']==vb['escape'] and va['players'][0]['escape']==vb['players'][0]['escape'] and va['players'][0]['escape']['caughtUntil']>0)
            cheat=True;await asyncio.sleep(.35);f=await recv(a,lambda m:victim(m) and m['players'][0]['state']['seq']>=seq-1);check('real frozen client cannot fake finish',f['players'][0]['state']['d']==0 and f['players'][0]['finishMs'] is None)
            cheat=False;helping=True
            rescued=lambda m:m.get('type')=='room' and m['players'][1].get('escape',{}).get('rescues')==1
            ra,rb=[await recv(ws,rescued) for ws in (a,b)];check('real rescue shared on both clients',ra['players'][0]['escape']['caughtUntil']==rb['players'][0]['escape']['caughtUntil']==0 and ra['players'][1]['escape']['rescues']==rb['players'][1]['escape']['rescues']==1)
            check('real rescue grants both exactly 15',all(p['world']['nitro']==15 for p in ra['players']) and all(p['world']['nitro']==15 for p in rb['players']))
        finally:stop=True;await task
if __name__=='__main__':
    rules()
    with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
    data=tempfile.TemporaryDirectory()
    proc=subprocess.Popen([sys.executable,'-m','uvicorn','server.app:app','--host','127.0.0.1','--port',str(port),'--ws','websockets','--ws-max-size','4096'],cwd=ROOT,env={**os.environ,'ROAD_FURY_DATA':data.name},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        for _ in range(60):
            try:
                with urllib.request.urlopen(f'http://127.0.0.1:{port}/healthz',timeout=.5):break
            except Exception:time.sleep(.1)
        else:raise RuntimeError('local HTTP unavailable')
        asyncio.run(wire(port));print(f'{count}/{count} escape checks passed')
    finally:proc.terminate();proc.wait(timeout=10);data.cleanup()
