"""ONLINE FINAL: race-scoped reservation, repeated wire reconnects and settlement."""
import asyncio
import json
import socket
import subprocess
import time
import urllib.request
import os
import sys
import tempfile
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from server import app as srv
from server.online_ai import assist_motion, ASSIST_SPEED
import websockets


def send(p, kind, **extra):
    srv.handle(p, dict(type=kind, **extra))


def messages(p):
    out=[]
    while not p.queue.empty():
        out.append(p.queue.get_nowait())
    return out


def setup(opt_in=True, mode='pure', guest_opt_in=None):
    srv.rooms.clear()
    a,b=srv.Peer(object()),srv.Peer(object())
    send(a,'create',code='123456',mode=mode,reconnect=opt_in)
    send(b,'join',code='123456',reconnect=opt_in if guest_opt_in is None else guest_opt_in)
    send(a,'ready',ready=True);send(b,'ready',ready=True);send(a,'start')
    r=a.room
    ta=[x for x in messages(a) if x['type']=='resume_ticket']
    tb=[x for x in messages(b) if x['type']=='resume_ticket']
    return a,b,r,ta,tb


def unit():
    with patch.object(srv,'now') as clock:
        clock.return_value=100
        a,b,r,ta,tb=setup()
        assert len(ta)==len(tb)==1
        ticket=ta[0]; token=ticket['token']; race=r.race
        assert token!=tb[0]['token'] and len(token)==64
        assert token not in repr(a) and token not in json.dumps(r.snapshot())
        identity=a.id; lane=r.snapshot()['players'][0]['lane']
        clock.return_value=106
        r.phase='race'
        send(a,'state',race=race,state=dict(d=80,x=-.8,v=80,y=0,seq=1))
        assert a.state['d']==80
        srv.disconnect(a)
        assert r.phase=='race' and len(r.peers)==2 and r.host==identity
        assert not r.snapshot()['players'][0]['connected'] and a.state['v']==80 and r.snapshot()['players'][0]['autopilot']
        assert a.reserved_until==226
        before=dict(a.state)
        send(a,'state',race=race,state=dict(d=81,x=0,v=0,y=0,seq=2))
        assert a.state==before
        attacker=srv.Peer(object())
        send(attacker,'join',code=r.code,reconnect=True)
        assert attacker.room is None
        for extra in (dict(code=r.code,race=race,token='0'*64),dict(code=r.code,race='wrong',token=token),dict(code=r.code,race=race,token=[])):
            send(attacker,'resume',**extra)
            assert attacker.room is None
        for i in range(1,41):
            clock.return_value=106+i/10
            srv.advance_assist(r,clock.return_value)
        assert a.state['d']>before['d'] and abs(a.state['v']-42)<1e-8 and a.state['seq']==1
        assert abs(a.assist_seconds-4)<1e-8 and a.state['x']==-5.7 and not a.state['boost']
        before=dict(a.state)
        clock.return_value=110
        fresh=srv.Peer(object())
        send(fresh,'resume',code=r.code,race=race,token=token)
        assert fresh.room is r and fresh.id==identity and fresh.state==before
        assert r.peers[0] is fresh and r.host==identity and r.snapshot()['players'][0]['lane']==lane
        assert fresh.assist_seconds==a.assist_seconds and fresh.assist_at==0
        assert not r.snapshot()['players'][0]['autopilot'] and r.snapshot()['players'][0]['assisted']
        assert fresh.sent_at==110 and fresh.reserved_until is None and a.room is None
        assert [x for x in messages(fresh) if x['type']=='resumed'][0]['id']==identity
        srv.disconnect(a)
        assert r.peers[0] is fresh
        send(attacker,'resume',code=r.code,race=race,token=token)
        assert attacker.room is None
        clock.return_value=110.1
        send(fresh,'state',race=race,state=dict(d=before['d']+500,x=0,v=100,y=0,seq=2))
        assert fresh.state==before
        clock.return_value=111
        srv.advance_assist(r,111)
        assert fresh.state==before
        send(fresh,'state',race=race,state=dict(d=before['d']+10,x=0,v=10,y=0,seq=2))
        assert fresh.state['seq']==2
        srv.disconnect(fresh)
        clock.return_value=231
        send(attacker,'resume',code=r.code,race=race,token=token)
        assert attacker.room is None
        srv.expire_reserved(r,231)
        assert r.phase=='race' and r.host==b.id and len(r.peers)==1
        assert r.snapshot()['players'][0]['lane']==.8
        print('PASS private credential, race binding, duplicate rejection, stable seat, seq, expiry')

        clock.return_value=300
        a,b,r,ta,tb=setup()
        a.finished=1000; b.finished=2000; r.phase='results'
        srv.disconnect(a)
        fresh=srv.Peer(object())
        send(fresh,'resume',code=r.code,race=r.race,token=ta[0]['token'])
        assert fresh.finished==1000 and r.phase=='results'
        old_race=r.race;old_token=tb[0]['token']
        srv.disconnect(b)
        send(fresh,'rematch')
        assert r.phase=='lobby' and len(r.peers)==1 and not fresh.resume_digest
        attacker=srv.Peer(object());send(attacker,'resume',code=r.code,race=old_race,token=old_token)
        assert attacker.room is None
        print('PASS results retention and rematch invalidation')

        for opt,mode,guest in ((False,'pure',None),(True,'pure',False),(True,'combat',None),(True,'item',None),(True,'escape',None)):
            a,b,r,ta,tb=setup(opt,mode,guest)
            assert not ta and not tb
            srv.disconnect(a)
            assert r.phase=='aborted' and a.room is None
        a,b,r,ta,tb=setup()
        send(a,'leave')
        assert r.phase=='countdown' and not a.resume_digest and a.room is None and r.host==b.id
        print('PASS legacy/mixed clients, other modes and permanent leave')

        a,b,r,ta,tb=setup()
        srv.disconnect(a);srv.disconnect(b)
        clock.return_value+=srv.RECONNECT_TTL
        srv.expire_reserved(r,clock.return_value)
        assert r.code not in srv.rooms and not r.peers
        print('PASS all disconnected seats reclaimed')

        a,b,r,ta,tb=setup()
        fresh=srv.Peer(object());ticket=ta[0]
        send(fresh,'abandon',code=r.code,race=r.race,token=ticket['token'])
        assert any(x.get('retryable') is True for x in messages(fresh)) and a.room is r
        srv.disconnect(a)
        send(fresh,'abandon',code=r.code,race=r.race,token='0'*64)
        assert a.room is r and any(x.get('retryable') is False for x in messages(fresh))
        send(fresh,'abandon',code=r.code,race=r.race,token=ticket['token'])
        assert a.room is None and r.host==b.id and r.phase=='countdown'
        assert any(x['type']=='abandoned' for x in messages(fresh))
        send(fresh,'resume',code=r.code,race=r.race,token=ticket['token'])
        assert fresh.room is None
        print('PASS authenticated offline abandonment and retryable live-seat rejection')


def autopilot_rules():
    initial=dict(d=0,x=0,v=0,y=0,down=False,boost=True,seq=7)
    state=initial.copy()
    for _ in range(100):
        old=state
        state,used,cross=assist_motion(state,.1,12000,5.7)
        assert state['d']>=old['d'] and 0<=state['v']<=ASSIST_SPEED and used==.1 and cross is None
    assert abs(state['v']-ASSIST_SPEED)<1e-8 and state['x']==5.7 and state['seq']==7 and not state['boost']
    after,used,cross=assist_motion(state,100,12000,5.7)
    assert used==.5 and abs(after['d']-state['d']-21)<1e-8
    with patch.object(srv,'now') as clock:
        clock.return_value=100
        a,b,r,ta,tb=setup()
        srv.disconnect(a)
        srv.advance_assist(r,104)
        assert a.state['d']==0 and not a.assist_seconds
        clock.return_value=106
        r.phase='race'
        a.state.update(d=11999,v=42)
        b.finished=1000
        srv.advance_assist(r,106)
        assert r.phase=='results' and a.state['d']==12000 and a.state['v']==0 and a.finished is not None
        result=a.finished
        srv.advance_assist(r,107)
        assert a.finished==result
        fresh=srv.Peer(object())
        send(fresh,'resume',code=r.code,race=r.race,token=ta[0]['token'])
        assert fresh.finished==result and fresh.assist_seconds>0
        assert r.host==b.id and r.result_players is not None
        assert next(x for x in r.result_players if x['id']==fresh.id)['assisted']
        send(fresh,'rematch'); assert r.phase=='results'  # returning host does not reclaim ownership
        send(b,'rematch')
        assert r.phase=='lobby' and not r.reconnect_race and fresh.assist_seconds==0 and r.result_players is None
        clock.return_value=200
        a,b,r,ta,tb=setup()
        clock.return_value=206
        r.phase='race';a.state.update(d=10,v=60,down=True)
        srv.disconnect(a);srv.advance_assist(r,207)
        assert a.state['d']==10 and a.state['v']==0
        srv.advance_assist(r,208)
        assert a.state['d']>10 and not a.state['down']
        b.finished=2000
        clock.return_value=326
        srv.expire_reserved(r,326)
        assert r.phase=='results' and r.host==b.id and len(r.peers)==1
    print('PASS conservative pace, no catch-up, countdown/down recovery, assisted finish, expiry completion')


def final_rules():
    with patch.object(srv,'now') as clock:
        clock.return_value=100
        a,b,r,ta,tb=setup()
        r.phase='race'; clock.return_value=106
        srv.disconnect(a)
        a.state.update(d=11999,v=42); b.finished=1000
        srv.advance_assist(r,107)
        assert r.phase=='results' and r.host==b.id
        frozen=json.loads(json.dumps(r.result_players))
        assert len(frozen)==2 and frozen[0]['assisted'] and frozen[0]['finishMs'] is not None
        # The archived ranking remains available after the original host's ticket expires.
        clock.return_value=226; srv.expire_reserved(r,226)
        assert len(r.peers)==1 and r.snapshot()['resultPlayers']==frozen
        send(b,'rematch')
        assert r.phase=='lobby' and r.result_players is None

        clock.return_value=300
        a,b,r,ta,tb=setup()
        r.phase='race'; a.finished=1000; b.finished=2000
        assert srv.finish_if_complete(r,306)
        srv.disconnect(a); assert r.host==b.id
        srv.disconnect(b)
        fresh=srv.Peer(object())
        send(fresh,'resume',code=r.code,race=r.race,token=ta[0]['token'])
        assert r.host==fresh.id and fresh.finished==1000
        assert len(r.snapshot()['resultPlayers'])==2

        clock.return_value=500
        a,b,r,ta,tb=setup()
        r.phase='race'; a.state.update(d=11999,v=42); a.sent_at=r.start_at+1199
        clock.return_value=r.start_at+srv.LAP_TIME_LIMIT*r.laps+.01
        send(a,'state',race=r.race,state=dict(d=12000,x=0,v=42,y=0,seq=1))
        assert r.phase=='results' and a.finished is None and r.result_players[0]['finishMs'] is None
    print('PASS assisted ranking archive, results host failover, rematch and hard race deadline')


def series_rules():
    with patch.object(srv,'now') as clock:
        clock.return_value=100
        a,b,r,ta,tb=setup()
        aid,bid=a.id,b.id
        a.finished,b.finished=1000,2000
        r.settle(106)
        first=r.snapshot()['series']
        assert first['rounds']==1 and [p['points'] for p in first['standings']]==[10,8]
        assert first['last'][0]['awards']==['最快骑手']
        r.settle(107)
        assert r.snapshot()['series']==first
        clock.return_value=108
        send(a,'rematch')
        assert r.phase=='lobby' and r.snapshot()['series']['rounds']==1
        send(a,'ready',ready=True);send(b,'ready',ready=True);send(a,'start')
        assert 'series' not in r.snapshot()
        tickets=[x for x in messages(a) if x['type']=='resume_ticket']
        clock.return_value=114
        r.phase='race';srv.disconnect(a);a.assist_seconds=2
        a.finished,b.finished=1000,2000
        r.settle(115)
        snap=r.snapshot()['series']
        assert snap['rounds']==2 and r.host==bid
        assert {p['id']:p['points'] for p in snap['standings']}=={aid:10,bid:18}
        assert next(p for p in snap['last'] if p['id']==aid)['assisted']
        fresh=srv.Peer(object())
        ticket=tickets[-1];send(fresh,'resume',code=r.code,race=r.race,token=ticket['token'])
        assert fresh.id==aid and r.snapshot()['series']['rounds']==2
        send(b,'rematch');send(fresh,'series_reset')
        assert r.snapshot()['series']['rounds']==2
        send(b,'mode',mode='combat');assert r.snapshot()['series']['rounds']==0
        send(b,'mode',mode='pure');assert r.snapshot()['series']['rounds']==2
        send(fresh,'leave')
        assert next(p for p in r.snapshot()['series']['standings'] if p['id']==aid)['present'] is False
        send(b,'series_reset');assert r.snapshot()['series']['rounds']==0

        clock.return_value=300
        a,b,r,_,_=setup(mode='item')
        a.finished=b.finished=1000;a.hits=3;b.pickups=2
        r.settle(306)
        board=r.snapshot()['series']
        assert [p['points'] for p in board['standings']]==[10,10]
        assert [p['rank'] for p in board['standings']]==[1,1]
        assert next(p for p in board['last'] if p['id']==a.id)['awards']==['最快骑手','公路斗士']
        assert next(p for p in board['last'] if p['id']==b.id)['awards']==['最快骑手','道具达人']
        archived=json.loads(json.dumps(r.snapshot()['resultPlayers']))
        a.state['d']=123  # archive must not alias mutable rider state
        assert r.snapshot()['resultPlayers']==archived
        send(a,'leave')
        assert r.snapshot()['resultPlayers']==archived and len(r.peers)==1
        assert r.host==b.id
        send(b,'rematch');assert 'resultPlayers' not in r.snapshot()
        clock.return_value=400
        a,b,r,_,_=setup(mode='combat')
        r.cancel('cancelled');r.settle(406)
        assert r.snapshot()['series']['rounds']==0
        clock.return_value=500
        a,b,r,_,_=setup(mode='escape')
        srv.escape.finish(r,'escaped','ok',506)
        assert 'series' not in r.snapshot()
        # Bounded archive: retain the continuing host, even after many departed guests.
        clock.return_value=600
        a,b,r,_,_=setup()
        a.finished=1000;b.finished=None;r.settle(606)
        assert {p['id']:p['points'] for p in r.snapshot()['series']['standings']}=={a.id:10,b.id:0}
        for i in range(40):
            guest=srv.Peer(object())
            guest.name=a.name;guest.finished=2000
            r.peers=[a,guest];r.race='capacity-'+str(i);r.phase='race'
            r.settle(607+i)
            messages(a);messages(guest)
        board=r.snapshot()['series']
        assert len(board['standings'])==32 and board['rounds']==41
        assert next(p for p in board['standings'] if p['id']==a.id)['points']==410
        assert next(p for p in board['standings'] if p['id']==guest.id)['points']==8
        assert all(p['id']!=b.id for p in board['standings'])
        r.peers=[a];r.race='single';r.phase='race';r.settle(650)
        assert r.snapshot()['series']['rounds']==41
    print('PASS friend series settlement, tie, assisted exclusion, resume, mode isolation, reset, escape, DNF and bounded archive')


async def wire(port):
    url=f'ws://127.0.0.1:{port}/ws'
    origin=f'http://127.0.0.1:{port}'
    async def recv(ws,predicate):
        async with asyncio.timeout(12):
            while True:
                m=json.loads(await ws.recv())
                if predicate(m): return m
    async def send(ws,kind,**extra):
        await ws.send(json.dumps(dict(type=kind,**extra)))
    async with websockets.connect(url,origin=origin) as a:
        await recv(a,lambda m:m['type']=='hello')
        await send(a,'create',code='345678',reconnect=True)
        await recv(a,lambda m:m['type']=='room')
        async with websockets.connect(url,origin=origin) as b:
            await recv(b,lambda m:m['type']=='hello')
            await send(b,'join',code='345678',reconnect=True)
            await recv(b,lambda m:m['type']=='room')
            await send(a,'ready',ready=True);await send(b,'ready',ready=True)
            await recv(a,lambda m:m['type']=='room' and len(m['players'])==2 and all(x['ready'] for x in m['players']))
            await send(a,'start')
            ticket=await recv(b,lambda m:m['type']=='resume_ticket')
            await recv(a,lambda m:m['type']=='room' and m['phase']=='countdown')
        offline=await recv(a,lambda m:m['type']=='room' and any(not x['connected'] for x in m['players']))
        assert offline['race']==ticket['race'] and len(offline['players'])==2
        moving=await recv(a,lambda m:m['type']=='room' and m['phase']=='race' and any(x['autopilot'] and x['state']['d']>0 for x in m['players']))
        assert next(x for x in moving['players'] if x['id']==ticket['id'])['assisted']
        async with websockets.connect(url,origin=origin) as c:
            new=await recv(c,lambda m:m['type']=='hello');assert new['id']!=ticket['id']
            await send(c,'resume',code=ticket['code'],race=ticket['race'],token=ticket['token'])
            ack=await recv(c,lambda m:m['type']=='resumed')
            assert ack['id']==ticket['id'] and ack['state']['d']>0 and ack['assisted']
            snap=await recv(c,lambda m:m['type']=='room' and all(x['connected'] for x in m['players']))
            assert snap['race']==ticket['race'] and len(snap['players'])==2
            await send(c,'leave');await recv(c,lambda m:m['type']=='left')
            await recv(a,lambda m:m['type']=='room' and m['phase']=='race' and len(m['players'])==1)
        await send(a,'leave');await recv(a,lambda m:m['type']=='left')
    print('PASS real local WebSocket disconnect, moving autopilot, resume and permanent leave')

    async with websockets.connect(url,origin=origin) as a, websockets.connect(url,origin=origin) as b, websockets.connect(url,origin=origin) as c:
        for ws in (a,b,c): await recv(ws,lambda m:m['type']=='hello')
        await send(a,'create',code='456789',reconnect=True)
        await recv(a,lambda m:m['type']=='room')
        await send(b,'join',code='456789',reconnect=True)
        await recv(b,lambda m:m['type']=='room')
        await send(c,'join',code='456789',reconnect=True)
        await recv(c,lambda m:m['type']=='room' and len(m['players'])==3)
        for ws in (a,b,c): await send(ws,'ready',ready=True)
        await recv(a,lambda m:m['type']=='room' and len(m['players'])==3 and all(p['ready'] for p in m['players']))
        await send(a,'start')
        ticket=await recv(a,lambda m:m['type']=='resume_ticket')
        ident=ticket['id']; credentials={k:ticket[k] for k in ('code','race','token')}
        def seat(m): return next((p for p in m['players'] if p['id']==ident),None)
        initial=await recv(b,lambda m:m['type']=='room' and m['phase']=='race')
        lane=seat(initial)['lane']
        await a.close()
        last_d=0
        for cycle in range(3):
            offline=await recv(b,lambda m:m['type']=='room' and m['race']==ticket['race'] and seat(m) and seat(m)['autopilot'] and seat(m)['state']['d']>last_d)
            assert len(offline['players'])==3 and offline['host']==ident and seat(offline)['lane']==lane
            async with websockets.connect(url,origin=origin) as fresh:
                await recv(fresh,lambda m:m['type']=='hello')
                await send(fresh,'resume',**credentials)
                ack=await recv(fresh,lambda m:m['type']=='resumed')
                assert ack['id']==ident and ack['state']['d']>=seat(offline)['state']['d'] and ack['assisted']
                joined=await recv(c,lambda m:m['type']=='room' and m['race']==ticket['race'] and seat(m) and seat(m)['connected'] and seat(m)['state']['d']>=ack['state']['d'])
                assert len(joined['players'])==3 and seat(joined)['lane']==lane
                last_d=ack['state']['d']
                async with websockets.connect(url,origin=origin) as duplicate:
                    await recv(duplicate,lambda m:m['type']=='hello')
                    await send(duplicate,'resume',**credentials)
                    denied=await recv(duplicate,lambda m:m['type']=='resume_denied')
                    assert denied['retryable'] is True
                if cycle==1: fresh.transport.abort()  # abrupt TCP loss, no WebSocket close handshake
                else: await fresh.close()
        await recv(b,lambda m:m['type']=='room' and m['race']==ticket['race'] and seat(m) and not seat(m)['connected'])
        async with websockets.connect(url,origin=origin) as fresh:
            await recv(fresh,lambda m:m['type']=='hello')
            await send(fresh,'abandon',**credentials)
            await recv(fresh,lambda m:m['type']=='abandoned')
        remaining=await recv(b,lambda m:m['type']=='room' and m['race']==ticket['race'] and len(m['players'])==2)
        assert remaining['phase']=='race' and remaining['host']==remaining['players'][0]['id'] and seat(remaining) is None
        await send(b,'leave'); await recv(b,lambda m:m['type']=='left')
        await recv(c,lambda m:m['type']=='room' and len(m['players'])==1)
        await send(c,'leave'); await recv(c,lambda m:m['type']=='left')
    print('PASS three real clients, three resumes, TCP loss, duplicate rejection and host abandonment')


if __name__=='__main__':
    unit()
    autopilot_rules()
    final_rules()
    series_rules()
    root=Path(__file__).resolve().parents[1]
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
    with tempfile.TemporaryDirectory() as data:
        proc=subprocess.Popen([sys.executable,'-m','uvicorn','server.app:app','--host','127.0.0.1','--port',str(port),'--ws','websockets'],cwd=root,env={**os.environ,'ROAD_FURY_DATA':data})
        try:
            for _ in range(80):
                try:
                    with urllib.request.urlopen(f'http://127.0.0.1:{port}/healthz',timeout=.5) as response:
                        assert json.load(response)['protocol']==6
                    break
                except OSError: time.sleep(.1)
            else: raise RuntimeError('local server unavailable')
            asyncio.run(wire(port))
        finally:
            proc.terminate();proc.wait(timeout=10)
