"""Real local WebSocket transport + deterministic server rule tests (no 3D)."""
import asyncio, json, os, socket, subprocess, sys, time, urllib.request
from pathlib import Path
from unittest.mock import patch
import websockets
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
from server import app as srv

count=0
def check(name, cond):
    global count
    assert cond, name
    count+=1;print('PASS',name,flush=True)

class MockWS: pass

def rules():
    srv.rooms.clear(); clock=[100.0]
    with patch.object(srv,'now',side_effect=lambda:clock[0]):
        a,b=srv.Peer(MockWS()),srv.Peer(MockWS())
        a.rate_at=b.rate_at=clock[0]
        def msg(p,kind,**extra): srv.handle(p,{'type':kind,**extra})
        msg(a,'create',code='000001',name='A',outfit='azure',map='road'); r=a.room
        msg(b,'join',code='000001',name='B',outfit='frost')
        check('leading zero room code and RC4 outfits preserved',r.code=='000001' and a.outfit=='azure' and b.outfit=='frost')
        msg(b,'map',map='desert');check('guest cannot change track',r.map=='road')
        msg(a,'start');check('cannot start before ready',r.phase=='lobby')
        msg(a,'ready',ready=True);msg(b,'ready',ready=True);msg(a,'map',map='desert');check('map change clears all ready',not a.ready and not b.ready and r.map=='desert')
        msg(a,'ready',ready=True);msg(b,'ready',ready=True);msg(a,'start');check('server shared countdown and unique lanes',r.phase=='countdown' and r.start_at==105 and a.state['x']!=b.state['x'])
        def state(p,d,seq,race=None):msg(p,'state',race=r.race if race is None else race,state={'d':d,'x':0,'y':0,'v':90,'seq':seq})
        state(a,1,1);check('pre-start movement ignored',a.state['d']==0)
        clock[0]=106;state(a,6000,1);check('impossible teleport rejected',a.state['d']==0 and a.finished is None)
        state(a,80,1,'old-race');check('old race id rejected',a.state['d']==0)
        state(a,80,1);check('plausible position accepted',a.state['d']==80)
        clock[0]=107;state(a,100,1);check('stale sequence ignored',a.state['d']==80)
        state(a,100,2);check('sequence progresses',a.state['d']==100)
        # 用可控时钟验证经过第一圈和两圈完赛时的服务端顺序。
        clock[0]=175;state(a,6000,3);check('first lap does not finish a two-lap race',a.finished is None and a.state['d']==6000)
        clock[0]=235;state(a,12000,4);check('first finisher recorded but race not over',a.finished==130000 and r.phase!='results')
        clock[0]=237;state(b,12000,1);check('all finish results use server receipt time',b.finished==132000 and r.phase=='results')
        state(a,100,5);check('finished state immutable',a.state['d']==12000)
        msg(b,'rematch');check('guest cannot reset match',r.phase=='results')
        msg(a,'rematch');check('host rematch resets readiness and positions',r.phase=='lobby' and not a.state and not b.ready)
        srv.detach(a);check('host transfer on departure',r.host==b.id and len(r.peers)==1)
        srv.detach(b);check('empty room reclaimed',not srv.rooms)

async def transport(port):
    url=f'ws://127.0.0.1:{port}/ws';origin=f'http://127.0.0.1:{port}'
    async def receive(ws,predicate,timeout=4):
        async with asyncio.timeout(timeout):
            while True:
                m=json.loads(await ws.recv())
                if predicate(m):return m
    async def send(ws,kind,**extra): await ws.send(json.dumps({'type':kind,**extra}))
    async def snap(ws,phase=None,**kwargs):return await receive(ws,lambda m:m['type']=='room' and (phase is None or m['phase']==phase) and all(m.get(k)==v for k,v in kwargs.items()))
    async with websockets.connect(url,origin=origin) as a,websockets.connect(url,origin=origin) as b:
        aa=await receive(a,lambda m:m['type']=='hello');bb=await receive(b,lambda m:m['type']=='hello');check('two real WebSocket clients unique ids',aa['id']!=bb['id'])
        await send(a,'create',code='123',map='road');await receive(a,lambda m:m['type']=='error');check('invalid room code rejected over network',True)
        await send(a,'create',code='123456',name='骑手A',map='road',outfit='ember');ra=await snap(a,'lobby');check('real create room',ra['code']=='123456')
        await send(b,'create',code='123456',name='B',map='road');await receive(b,lambda m:m['type']=='error');check('duplicate room rejected',True)
        await send(b,'join',code='123456',name='骑手B',outfit='silver');rb=await snap(b,'lobby');check('real join room and membership',len(rb['players'])==2)
        await send(b,'start');await receive(b,lambda m:m['type']=='error');check('guest start rejected',True)
        await send(a,'ready',ready=True);await send(b,'ready',ready=True);await receive(a,lambda m:m['type']=='room' and all(x['ready'] for x in m['players']));await send(a,'start');sa=await snap(a,'countdown');sb=await snap(b,'countdown');check('both clients receive identical race and start time',sa['startAt']==sb['startAt'] and sa['race']==sb['race'])
        await asyncio.sleep(max(0,(sa['startAt']/1000-time.time()))+.35)
        await send(a,'state',race=sa['race'],state={'d':5,'x':1,'v':10,'y':.2,'seq':1,'boost':True,'down':False})
        remote=await receive(b,lambda m:m['type']=='room' and any(p['id']==aa['id'] and p['state'].get('seq')==1 for p in m['players']));p=next(p for p in remote['players'] if p['id']==aa['id']);check('actual vehicle state reaches second client',p['state']['d']==5 and p['state']['boost'])
        await send(b,'state',race=sa['race'],state={'d':6000,'x':0,'v':90,'y':0,'seq':1});await receive(b,lambda m:m['type']=='correction');check('network teleport correction',True)
        await b.close();ab=await snap(a,'aborted');check('disconnect aborts active race',len(ab['players'])==1)
        await send(a,'rematch');await snap(a,'lobby');check('room can return to lobby after abort',True)
        await send(a,'leave');await receive(a,lambda m:m['type']=='left');check('explicit room leave',True)
    try:
        async with websockets.connect(url,origin='https://untrusted.example'):raise AssertionError('cross-origin accepted')
    except websockets.exceptions.InvalidStatus as e:check('cross-origin WebSocket rejected',e.response.status_code==403)
    # 8 slots, ninth blocked; auto-generated code.
    from contextlib import AsyncExitStack
    async with AsyncExitStack() as stack:
        ps=[await stack.enter_async_context(websockets.connect(url,origin=origin)) for _ in range(9)]
        for p in ps:await receive(p,lambda m:m['type']=='hello')
        await send(ps[0],'create',code='',map='road');r=await snap(ps[0],'lobby');code=r['code'];check('automatic six-digit room code',len(code)==6 and code.isdigit())
        for p in ps[1:8]:await send(p,'join',code=code);await snap(p,'lobby')
        await send(ps[8],'join',code=code);await receive(ps[8],lambda m:m['type']=='error');check('8 player room cap enforced',True)
    await asyncio.sleep(.3)

if __name__=='__main__':
    rules()
    with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
    proc=subprocess.Popen([sys.executable,'-m','uvicorn','server.app:app','--host','127.0.0.1','--port',str(port),'--ws','websockets','--ws-max-size','4096'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        for _ in range(60):
            try:
                with urllib.request.urlopen(f'http://127.0.0.1:{port}/healthz',timeout=.5) as r: health=json.load(r)
                break
            except Exception:time.sleep(.1)
        else:raise RuntimeError('Local HTTP server unavailable')
        check('real HTTP health endpoint',health['ok'] and health['version']=='13.6-RC1' and health['protocol']==6)
        with urllib.request.urlopen(f'http://127.0.0.1:{port}/') as r:check('same service delivers complete front end',b'onlineDialog' in r.read())
        with urllib.request.urlopen(f'http://127.0.0.1:{port}/src/online.js?v=v13a') as r:check('same service delivers online client',b'WebSocket' in r.read())
        asyncio.run(transport(port))
        with urllib.request.urlopen(f'http://127.0.0.1:{port}/healthz') as r:check('rooms and connections reclaimed after clients close',json.load(r)['rooms']==0)
        print(f'{count}/{count} checks passed (real local HTTP/WS + deterministic rule tests)')
    finally:proc.terminate();proc.wait(timeout=10)
