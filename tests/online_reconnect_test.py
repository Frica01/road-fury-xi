"""ONLINE I: race-scoped reservation and legacy compatibility."""
import json
import os
import sys
import tempfile
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from server import app as srv
from fastapi.testclient import TestClient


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
        assert not r.snapshot()['players'][0]['connected'] and a.state['v']==0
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
        clock.return_value=110
        fresh=srv.Peer(object())
        send(fresh,'resume',code=r.code,race=race,token=token)
        assert fresh.room is r and fresh.id==identity and fresh.state==before
        assert r.peers[0] is fresh and r.host==identity and r.snapshot()['players'][0]['lane']==lane
        assert fresh.sent_at==110 and fresh.reserved_until is None and a.room is None
        assert [x for x in messages(fresh) if x['type']=='resumed'][0]['id']==identity
        srv.disconnect(a)
        assert r.peers[0] is fresh
        send(attacker,'resume',code=r.code,race=race,token=token)
        assert attacker.room is None
        clock.return_value=110.1
        send(fresh,'state',race=race,state=dict(d=500,x=0,v=100,y=0,seq=2))
        assert fresh.state==before
        clock.return_value=111
        send(fresh,'state',race=race,state=dict(d=90,x=0,v=10,y=0,seq=2))
        assert fresh.state['seq']==2
        srv.disconnect(fresh)
        clock.return_value=231
        send(attacker,'resume',code=r.code,race=race,token=token)
        assert attacker.room is None
        srv.expire_reserved(r,231)
        assert r.phase=='aborted' and r.host==b.id and len(r.peers)==1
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
        assert r.phase=='aborted' and not a.resume_digest and a.room is None
        print('PASS legacy/mixed clients, other modes and permanent leave')

        a,b,r,ta,tb=setup()
        srv.disconnect(a);srv.disconnect(b)
        clock.return_value+=srv.RECONNECT_TTL
        srv.expire_reserved(r,clock.return_value)
        assert r.code not in srv.rooms and not r.peers
        print('PASS all disconnected seats reclaimed')


def wire():
    srv.rooms.clear()
    def recv(ws, predicate):
        for _ in range(100):
            m=ws.receive_json()
            if predicate(m): return m
        raise AssertionError('expected message not received')
    with tempfile.TemporaryDirectory() as d,patch.dict(os.environ,{'ROAD_FURY_DATA':d}),TestClient(srv.app) as client:
        with client.websocket_connect('/ws') as a:
            hello=a.receive_json();assert hello['type']=='hello'
            a.send_json(dict(type='create',code='345678',reconnect=True))
            recv(a,lambda m:m['type']=='room')
            with client.websocket_connect('/ws') as b:
                b.receive_json();b.send_json(dict(type='join',code='345678',reconnect=True))
                recv(b,lambda m:m['type']=='room')
                a.send_json(dict(type='ready',ready=True));b.send_json(dict(type='ready',ready=True))
                recv(a,lambda m:m['type']=='room' and len(m['players'])==2 and all(x['ready'] for x in m['players']))
                a.send_json(dict(type='start'))
                ticket=recv(b,lambda m:m['type']=='resume_ticket')
                recv(a,lambda m:m['type']=='room' and m['phase']=='countdown')
            offline=recv(a,lambda m:m['type']=='room' and any(not x['connected'] for x in m['players']))
            assert offline['race']==ticket['race'] and len(offline['players'])==2
            with client.websocket_connect('/ws') as c:
                new=c.receive_json();assert new['id']!=ticket['id']
                c.send_json(dict(type='resume',code=ticket['code'],race=ticket['race'],token=ticket['token']))
                ack=recv(c,lambda m:m['type']=='resumed')
                assert ack['id']==ticket['id']
                snap=recv(c,lambda m:m['type']=='room' and all(x['connected'] for x in m['players']))
                assert snap['race']==ticket['race'] and len(snap['players'])==2
                c.send_json(dict(type='leave'));recv(c,lambda m:m['type']=='left')
                recv(a,lambda m:m['type']=='room' and m['phase']=='aborted')
            a.send_json(dict(type='leave'));recv(a,lambda m:m['type']=='left')
    srv.rooms.clear()
    print('PASS actual ASGI WebSocket disconnect/reconnect and permanent leave')


if __name__=='__main__':
    unit()
    wire()
