"""CPU and actual WebSocket checks of server-owned pace riders."""
import asyncio,json,os,socket,subprocess,sys,tempfile,time,urllib.request
from pathlib import Path
from unittest.mock import patch
import websockets
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
from server import app as srv
from server.online_ai import create_bots
count=0
def check(name,ok):
    global count
    assert ok,name
    count+=1;print('PASS',name,flush=True)
def rules():
    for n in range(2,9):
        for target in (0,8,12,21):
            bots=create_bots(target,n,'seed');assert len(bots)==max(0,target-n) and n+len(bots)<=21
            assert len({b.id for b in bots})==len(bots)
    check('28 human-count/target combinations fit 20 remote meshes',True)
    bots=create_bots(21,2,'seed');check('deterministic race seed',bots==create_bots(21,2,'seed'));check('different race seed varies pace',bots!=create_bots(21,2,'other'))
    for bot in bots:
        assert 5.5<=abs(bot.lane)<=6.05
        last=-100
        for t in range(361):
            d,v=bot.motion(t);assert d>=last and 0<=v<=76;last=d
        for laps in (2,3):
            end=bot.snapshot(600,laps*6000);assert end['state']['d']==laps*6000 and end['state']['v']==0
            assert abs(bot.motion(end['finishMs']/1000)[0]-laps*6000)<.08
            assert bot.snapshot(900,laps*6000)['finishMs']==end['finishMs']
    check('outer lane clearance, monotonic progress, stable 2/3-lap finish',True)
    with patch.object(srv,'now',return_value=100.) as clock:
        srv.rooms.clear();a,b=srv.Peer(object()),srv.Peer(object())
        def msg(p,kind,**kw):srv.handle(p,{'type':kind,**kw})
        msg(a,'create',code='123456',target=True);check('invalid target rejected',a.room is None)
        msg(a,'create',code='123456',target=12);r=a.room;msg(b,'join',code=r.code,target=21);check('join cannot override target',r.target==12)
        msg(b,'target',target=21);check('guest cannot change target',r.target==12)
        msg(a,'ready',ready=True);msg(b,'ready',ready=True);msg(a,'target',target=21);check('host change clears readiness',not a.ready and not b.ready and r.target==21)
        msg(a,'start');check('bots cannot satisfy readiness',r.phase=='lobby')
        msg(a,'ready',ready=True);msg(b,'ready',ready=True);msg(a,'start');check('countdown 19 bots separate from humans',len(r.bot_states)==19 and len(r.snapshot()['players'])==2 and all(x['state']['v']==0 for x in r.bot_states))
        msg(a,'target',target=0);check('target locked during race',r.target==21)
        r.advance_bots(104);check('no movement before start',all(x['state']['v']==0 for x in r.bot_states))
        r.phase='race';r.advance_bots(115);check('AI moves without player packets',all(x['state']['d']>0 for x in r.bot_states))
        previous=r.bot_states.copy();clock.return_value=116
        expected=[bot.snapshot(clock.return_value-r.start_at,r.laps*srv.LAP_LENGTH) for bot in r.bots]
        msg(a,'state',race=r.race,id='ai-1',state={'d':50,'x':0,'v':50,'y':0,'seq':1});check('spoofing cannot control bots',r.bot_states==expected and r.bot_states!=previous and a.state['d']==50)
        clock.return_value=230.;msg(a,'state',race=r.race,state={'d':12000,'x':0,'v':90,'y':0,'seq':2});clock.return_value=231.;msg(b,'state',race=r.race,state={'d':12000,'x':0,'v':90,'y':0,'seq':1});check('all humans finish without waiting for AI',r.phase=='results' and any(x['finishMs'] is None for x in r.bot_states))
        frozen=r.bot_states.copy();r.advance_bots(500);check('results frozen',r.bot_states==frozen)
        msg(a,'rematch');check('rematch clears AI and retains target',r.phase=='lobby' and not r.bots and not r.bot_states and r.target==21)
        srv.detach(a);srv.detach(b);check('empty room reclaimed',not srv.rooms)
async def wire(port):
    url=f'ws://127.0.0.1:{port}/ws';origin=f'http://127.0.0.1:{port}'
    async def recv(ws,pred):
        async with asyncio.timeout(9):
            while True:
                m=json.loads(await ws.recv())
                if pred(m):return m
    async def send(ws,kind,**kw):await ws.send(json.dumps({'type':kind,**kw}))
    async with websockets.connect(url,origin=origin) as a,websockets.connect(url,origin=origin) as b:
        for ws in (a,b):check('real protocol 6 hello',(await recv(ws,lambda m:m['type']=='hello'))['protocol']==6)
        await send(a,'create',code='000321',target=21);await recv(a,lambda m:m['type']=='room');await send(b,'join',code='000321');await recv(b,lambda m:m['type']=='room');await send(a,'ready',ready=True);await send(b,'ready',ready=True);await recv(a,lambda m:m['type']=='room' and len(m['players'])==2 and all(p['ready'] for p in m['players']));await send(a,'start');sa=await recv(a,lambda m:m.get('phase')=='countdown');sb=await recv(b,lambda m:m.get('phase')=='countdown');check('same 19-bot roster and clock over real WS',sa['bots']==sb['bots'] and len(sa['bots'])==19 and sa['startAt']==sb['startAt'])
        pa=await recv(a,lambda m:m.get('phase')=='race' and m['bots'][0]['state']['v']>0);pb=await recv(b,lambda m:m.get('phase')=='race' and m['serverTime']>=pa['serverTime']);check('same moving AI snapshot to two actual clients',pa['serverTime']==pb['serverTime'] and pa['bots']==pb['bots']);check('21 participants',len(pa['players'])+len(pa['bots'])==21)
        print('snapshot UTF8 bytes:',len(json.dumps(pa,ensure_ascii=False,separators=(',',':')).encode()))
        await b.close();await recv(a,lambda m:m.get('phase')=='aborted');check('disconnect aborts AI race',True);await send(a,'rematch');r=await recv(a,lambda m:m.get('phase')=='lobby');check('real rematch resets AI',r['bots']==[] and r['target']==21)
if __name__=='__main__':
    rules()
    with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
    with tempfile.TemporaryDirectory() as data:
        proc=subprocess.Popen([sys.executable,'-m','uvicorn','server.app:app','--host','127.0.0.1','--port',str(port),'--ws','websockets','--ws-max-size','4096'],cwd=ROOT,env={**os.environ,'ROAD_FURY_DATA':data},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        try:
            for _ in range(80):
                try:
                    with urllib.request.urlopen(f'http://127.0.0.1:{port}/healthz',timeout=.5) as r:health=json.load(r)
                    break
                except Exception:time.sleep(.1)
            else:raise RuntimeError('HTTP unavailable')
            check('release health version',health['protocol']==6 and health['version']=='13.6-RC1');asyncio.run(wire(port))
        finally:proc.terminate();proc.wait(timeout=10)
    print(f'{count}/{count} AI checks passed')
