"""RC1 guard, backup, HTTP/WS smoke and small-room load tests; no GPU/WAN claims."""
import asyncio, json, os, socket, subprocess, sys, tempfile, time, sqlite3, urllib.request
from pathlib import Path
from unittest.mock import patch
from contextlib import AsyncExitStack, closing
import websockets
from fastapi.testclient import TestClient
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
from server import app as srv, saves
from server.backup import backup
from server.request_guard import same_site_origin
n=0

def check(label,cond):
    global n
    assert cond,label
    n+=1;print('PASS',label,flush=True)

def rules():
    for origin,expected in [(None,True),('https://game.test',True),('https://evil.test',False),('null',False),('https://[invalid',False),('https://game.test/path',False),('https://game.test?x=1',False),('https://user@game.test',False),('',False)]:
        check('Origin guard '+str(origin),same_site_origin(origin,'game.test')==expected)
    check('huge integers rejected safely',not srv.finite(10**1000) and not srv.finite(float('nan')) and srv.finite(120))
    a,b=srv.Peer(object()),srv.Peer(object());r=srv.Room('123456',a.id,'road',peers=[a,b]);a.room=b.room=r
    a.send({'type':'combat','outcome':'hit'});r.broadcast(periodic=True)
    check('pending reliable event is not overwritten or buried',a.queue.qsize()==1 and a.queue.get_nowait()['type']=='combat')
    check('healthy writer receives periodic snapshot',b.queue.qsize()==1 and b.queue.get_nowait()['type']=='room')
    for _ in range(200):r.broadcast(periodic=True)
    check('slow writer queues at most one periodic snapshot',a.queue.qsize()==1 and b.queue.qsize()==1)
    r.phase='results';r.broadcast();check('reliable phase transition still enqueued',a.queue.qsize()==2 and a.queue.get_nowait()['phase']=='lobby' and a.queue.get_nowait()['phase']=='results')
    with tempfile.TemporaryDirectory() as d,patch.dict(os.environ,{'ROAD_FURY_DATA':d}):
        doc={'format':'road-fury-save','version':1,'data':{'roadfury8':{'cash':1,'level':1,'stage':1},'rf105records':[],'rf11ghosts':{},'rf11settings':{}}}
        with TestClient(srv.app) as c:
            z=c.post('/api/saves',json=doc);check('startup initialized writable store',z.status_code==201)
            token=z.json()['token'];source=Path(d)/'guest_saves.sqlite3';dest=Path(d)/'snapshot.sqlite3';backup(source,dest)
            with closing(sqlite3.connect(dest)) as db:
                check('backup integrity and original digest preserved',db.execute('pragma quick_check').fetchone()==('ok',) and db.execute('select digest from saves').fetchone()[0]==saves.digest(token))
            try:backup(source,dest);raise AssertionError('overwrote backup')
            except FileExistsError:check('backup refuses overwrite',True)
            raw=subprocess.check_output([sys.executable,'-m','server.backup'],cwd=ROOT,env=os.environ)
            check('CLI emits verified SQLite binary',raw.startswith(b'SQLite format 3\x00'))
            check('malformed origin rejected by HTTP route',c.get('/api/saves',headers={'Origin':'https://[invalid'}).status_code==403)
        with patch.dict(os.environ,{'ROAD_FURY_DATA':str(dest)}):
            try:
                with TestClient(srv.app): pass
                raise AssertionError('unwritable path advertised as ready')
            except (OSError,sqlite3.Error):check('invalid database path prevents startup',True)

async def wire(port):
    url=f'ws://127.0.0.1:{port}/ws';origin=f'http://127.0.0.1:{port}'
    async def recv(ws,fn):
        async with asyncio.timeout(8):
            while True:
                x=json.loads(await ws.recv())
                if fn(x):return x
    async def send(ws,kind,**extra):await ws.send(json.dumps(dict(type=kind,**extra)))
    async with websockets.connect(url,origin=origin) as a:
        await recv(a,lambda m:m['type']=='hello');await a.send('{bad');await recv(a,lambda m:m['type']=='error');await a.send(json.dumps({'type':[]}));await recv(a,lambda m:m['type']=='error');await send(a,'ping',stamp=10**1000);pong=await recv(a,lambda m:m['type']=='pong');check('malformed messages and huge stamp cannot crash connection',pong['stamp']==0)
        await a.send(b'not text')
        try:await a.recv();raise AssertionError('accepted binary')
        except websockets.exceptions.ConnectionClosed as e:check('binary frame rejected with 1003',e.rcvd.code==1003)
    async with AsyncExitStack() as stack:
        ps=[await stack.enter_async_context(websockets.connect(url,origin=origin)) for _ in range(8)]
        for p in ps:await recv(p,lambda m:m['type']=='hello')
        await send(ps[0],'create',code='',map='road',target=21,mode='item');room=await recv(ps[0],lambda m:m['type']=='room');code=room['code']
        for i,p in enumerate(ps[1:],1):await send(p,'join',code=code,name=f'load {i}');await recv(p,lambda m:m['type']=='room' and len(m['players'])==i+1)
        for p in ps:await send(p,'ready',ready=True)
        await recv(ps[0],lambda m:m['type']=='room' and all(p['ready'] for p in m['players']));await send(ps[0],'start');start=await asyncio.gather(*(recv(p,lambda m:m['type']=='room' and m['phase']=='countdown') for p in ps))
        check('8 real clients share race and 13 AI',len({m['race'] for m in start})==1 and all(len(m['bots'])==13 for m in start))
        # Drain sockets throughout countdown; no state until actual start.
        race=start[0]['race'];at=start[0]['startAt']/1000
        stats=[{'snapshots':0,'bytes':0,'seq':0} for _ in ps]
        async def consume(i,p):
            async for raw in p:
                m=json.loads(raw)
                if m.get('type')=='room' and m.get('phase')=='race':
                    stats[i]['snapshots']+=1;stats[i]['bytes']+=len(raw.encode());stats[i]['seq']=max(stats[i]['seq'],max((x['state'].get('seq',0) for x in m['players']),default=0))
        readers=[asyncio.create_task(consume(i,p)) for i,p in enumerate(ps)]
        try:
            await asyncio.sleep(max(0,at-time.time())+.15)
            begin=time.monotonic()
            for seq in range(1,51):
                await asyncio.gather(*(send(p,'state',race=race,state={'d':seq*2,'x':(i-3.5)*1.6,'v':20,'y':0,'seq':seq}) for i,p in enumerate(ps)));await asyncio.sleep(.1)
            await asyncio.sleep(.2);duration=time.monotonic()-begin
            print('LOAD',json.dumps({'duration_s':round(duration,2),'clients':8,'total_riders':21,'snapshots': [s['snapshots'] for s in stats],'application_mbps':round(sum(s['bytes'] for s in stats)*8/duration/1e6,3),'last_seq':[s['seq'] for s in stats]}),flush=True)
            check('all 8 receive live state throughout 5-second load',all(s['snapshots']>=35 and s['seq']>=48 for s in stats))
        finally:
            for task in readers:task.cancel()
            await asyncio.gather(*readers,return_exceptions=True)
    await asyncio.sleep(.2)
    with urllib.request.urlopen(origin+'/healthz') as r:check('load rooms reclaimed',json.load(r)['rooms']==0)

if __name__=='__main__':
    rules()
    with tempfile.TemporaryDirectory() as d,socket.socket() as sock:
        sock.bind(('127.0.0.1',0));port=sock.getsockname()[1];sock.close()
        proc=subprocess.Popen([sys.executable,'-m','uvicorn','server.app:app','--host','127.0.0.1','--port',str(port),'--ws','websockets','--ws-max-size','4096'],cwd=ROOT,env={**os.environ,'ROAD_FURY_DATA':d},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        try:
            for _ in range(100):
                try:
                    with urllib.request.urlopen(f'http://127.0.0.1:{port}/healthz',timeout=.3) as r:assert json.load(r)['ok']
                    break
                except Exception:time.sleep(.1)
            else:raise RuntimeError('server startup failed')
            subprocess.run([sys.executable,'tools/smoke.py',f'http://127.0.0.1:{port}','--source','--rooms'],cwd=ROOT,check=True);check('launch smoke tool against local source server',True)
            asyncio.run(wire(port))
        finally:proc.terminate();proc.wait(timeout=10)
    print(f'{n}/{n} launch checks passed',flush=True)
