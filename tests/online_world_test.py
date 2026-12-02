"""Pure rules and real dual WebSocket clients: no WebGL claims."""
import asyncio, json, os, socket, subprocess, sys, tempfile, time, urllib.request
from pathlib import Path
from unittest.mock import patch
import websockets
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
from server import app as srv, online_combat as combat, online_world as w
count=0
def check(name,ok):
    global count
    assert ok,name
    count+=1;print('PASS',name,flush=True)
def fixture(mode='item'):
    a,b=[srv.Peer(object()) for _ in range(2)]
    r=srv.Room('123456',a.id,'road',mode=mode,peers=[a,b],phase='race',race='race1',start_at=90)
    for i,p in enumerate(r.peers):
        p.room=r;p.sent_at=100;p.state=dict(d=175,x=-2.5+i*5,v=60,y=0,seq=1,down=False,boost=True);p.rate_at=100
    w.begin(r);return r,a,b
def drain(p):
    out=[]
    while not p.queue.empty():out.append(p.queue.get_nowait())
    return out
def cross(r,p,t=100.1,y=0,x=-2.5):
    old=p.state.copy();p.state.update(d=181,x=x,y=y,seq=old['seq']+1);w.collect(r,p,old,.1,t)
def rules():
    r,a,b=fixture();items=dict(r.items);w.begin(r);check('seeded identical layout',r.items==items)
    check('44 unique items in 2 laps',len(items)==44 and len({i[0] for i in items.values()})==44)
    r.laps=3;w.begin(r);check('66 items in 3 laps',len(r.items)==66 and max(i[1] for i in r.items.values())==17760)
    # Every gate stays away from fixed obstacle chunks, all partial gaps, and seam.
    check('all item planes avoid gaps and obstacle chunks',all(120<d<5880 and all(abs(d-k)>22 for k in [320,650,940,1240,2140,2520,2780,2800,3610,4200,4690,4930,5540]) for d in w.GATES))
    for mode in ('pure','combat'):
        r,a,b=fixture(mode);cross(r,a);w.advance(r,100);check(mode+' unchanged: no items or collision',not r.items and a.pickups==a.contacts==0 and 'items' not in r.snapshot())
    r,a,b=fixture();r.items={0:(0,180,-2.5,'nitro')};cross(r,a);check('swept pickup grants 25 exactly once',a.nitro_granted==25 and a.pickups==1 and not r.items)
    b.state['x']=-2.5;cross(r,b);check('second rider cannot claim consumed item',b.pickups==0)
    check('pickup event identical on both peers',drain(a)==drain(b))
    check('public snapshot contains cumulative grant',r.snapshot()['players'][0]['world']['nitro']==25)
    for desc,kwargs,changes in [('jump',{'y':3},{'y':3}),('wrong lane',{'x':0},{'x':0}),('fallen',{}, {'down':True}),('reverse',{}, {'v':-5}),('first sample',{}, {'seq':0})]:
        r,a,b=fixture();r.items={0:(0,180,-2.5,'nitro')};a.state.update(changes);cross(r,a,**kwargs);check(desc+' does not collect',a.pickups==0)
    r,a,b=fixture();r.items={0:(0,180,-2.5,'nitro')};old=a.state.copy();a.state['d']=190;w.collect(r,a,old,.5,101);check('stale segment cannot collect',a.pickups==0)
    r,a,b=fixture();r.items={0:(0,180,-2.5,'shield')};cross(r,a);check('shield active 8 seconds',abs(a.shield_until-108.1)<1e-7)
    r,a,b=fixture();b.state['x']=-2;w.advance(r,100);check('contact applies symmetric speed cap',a.contacts==b.contacts==1 and a.speed_cap==b.speed_cap==49.199999999999996 and not a.state['boost'])
    check('contact events same on both',drain(a)==drain(b));w.advance(r,100.1);check('overlap does not repeatedly penalize',a.contacts==1 and b.contacts==1)
    for p in (a,b):p.sent_at=101
    w.advance(r,101);check('persistent overlap stays latched after penalty',a.contacts==1)
    b.state['x']=2.5;w.advance(r,101);b.state['x']=-2;w.advance(r,101.1);check('separation rearms contact',a.contacts==2)
    r,a,b=fixture();b.state.update(x=-2,y=2);w.advance(r,100);check('height separation avoids contact',not a.contacts and not b.contacts)
    r,a,b=fixture();b.state['x']=-2;b.sent_at=99;w.advance(r,100);check('stale player avoids contact',not a.contacts and not b.contacts)
    r,a,b=fixture();b.state['x']=-2;a.shield_until=108;w.advance(r,100);check('shield consumes once and prevents contact penalty',a.shield_until==0 and a.slow_until==0 and b.slow_until>100)
    r,a,b=fixture();a.shield_until=99;b.state['x']=-2;w.advance(r,100);check('expired shield does not protect',a.slow_until>100)
    r,a,b=fixture();a.shield_until=108;b.state['x']=-.5
    check('item mode supports attacks',combat.request(r,b,dict(race=r.race,side=-1,weapon=1),100))
    a.sent_at=b.sent_at=100.46;combat.advance(r,100.46);check('shield blocks strike without score or cap',a.shield_until==0 and a.slow_until==0 and b.hits==0 and any(e.get('outcome')=='blocked' for e in drain(b)))
    r,a,b=fixture();b.state['x']=-2;w.advance(r,100)
    with patch.object(srv,'now',return_value=100.1):srv.handle(a,dict(type='state',race=r.race,state=dict(a.state,d=180,seq=2,v=120,boost=True)))
    check('contact cap applied on accepted update',a.state['v']<=a.speed_cap and not a.state['boost'])
    w.reset(a);check('reset clears all item stats and protection',w.snapshot(a)==dict(nitro=0,shieldUntil=0,pickups=0,contacts=0))
    r,a,b=fixture();r.phase='lobby';a.ready=b.ready=True;srv.handle(b,dict(type='mode',mode='pure'));check('guest cannot change item mode',r.mode=='item');srv.handle(a,dict(type='mode',mode='pure'));check('host change resets readiness',r.mode=='pure' and not a.ready and not b.ready)

async def wire(port):
    url=f'ws://127.0.0.1:{port}/ws';origin=f'http://127.0.0.1:{port}'
    async def recv(ws,pred):
        async with asyncio.timeout(10):
            while True:
                m=json.loads(await ws.recv())
                if pred(m):return m
    async def send(ws,kind,**kw):await ws.send(json.dumps(dict(type=kind,**kw)))
    async with websockets.connect(url,origin=origin) as a,websockets.connect(url,origin=origin) as b:
        aa,bb=[await recv(ws,lambda m:m['type']=='hello') for ws in (a,b)]
        check('real protocol 6',aa['protocol']==bb['protocol']==6)
        await send(a,'create',code='123456',mode='item',target=8);await recv(a,lambda m:m['type']=='room')
        await send(b,'join',code='123456');await recv(b,lambda m:m['type']=='room')
        for ws in (a,b):await send(ws,'ready',ready=True)
        await recv(a,lambda m:m['type']=='room' and len(m['players'])==2 and all(p['ready'] for p in m['players']))
        await send(a,'start');sa,sb=[await recv(ws,lambda m:m.get('phase')=='countdown') for ws in (a,b)]
        check('real shared items and AI at start',sa['items']==sb['items'] and len(sa['items'])==44 and len(sa['bots'])==6)
        print('item-mode countdown JSON bytes',len(json.dumps(sa,ensure_ascii=False,separators=(',',':')).encode()),flush=True)
        await asyncio.sleep(max(0,sa['startAt']/1000-time.time())+.2)
        race=sa['race'];seq=0
        async def state(ws,d,x,seq,y=0):await send(ws,'state',race=race,state=dict(d=d,x=x,v=65,y=y,seq=seq,boost=True))
        for d in range(0,193,8):
            seq+=1
            await state(a,d,-2.5,seq);await state(b,max(0,d-8),-2.5,seq)
            await asyncio.sleep(.105)
        pa,pb=[await recv(ws,lambda m:m.get('outcome')=='pickup' and m.get('item')==0) for ws in (a,b)]
        check('real pickup event matches both clients',pa==pb and pa['player']==aa['id'])
        snap=await recv(b,lambda m:m.get('phase')=='race' and all(i[0]!=0 for i in m['items']) and m['players'][1]['state']['d']>=180)
        check('real competing second client sees item removed, no duplicate grant',snap['players'][0]['world']['pickups']==1 and snap['players'][1]['world']['pickups']==0)
        for i in range(4):
            seq+=1;await state(a,192+i*3,0,seq);await state(b,192+i*3,.4,seq);await asyncio.sleep(.105)
        ca,cb=[await recv(ws,lambda m:m.get('outcome')=='contact' and m.get('player')==bb['id']) for ws in (a,b)]
        check('real collision event identical',ca==cb and ca['cap']<65)
        snap=await recv(a,lambda m:m.get('phase')=='race' and m['players'][1]['world']['contacts']>0)
        check('real collision snapshot clamps victim',snap['players'][1]['state']['v']<=ca['cap'] and not snap['players'][1]['state']['boost'])
        await b.close();await recv(a,lambda m:m.get('phase')=='aborted');await send(a,'rematch');s=await recv(a,lambda m:m.get('phase')=='lobby');check('real rematch clears item state',not s['items'] and s['players'][0]['world']['pickups']==0)

if __name__=='__main__':
    rules()
    with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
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
    print(f'{count}/{count} world checks passed')
