from pathlib import Path
import sys
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from server import app as srv


def verify(laps):
    srv.rooms.clear()
    with patch.object(srv, 'now') as now:
        now.return_value = 100
        host = srv.Peer(object())
        guest = srv.Peer(object())

        def send(peer, kind, **fields):
            srv.handle(peer, {'type': kind, **fields})

        send(host, 'create', code='123456')
        send(guest, 'join', code='123456')
        room = host.room
        assert room.snapshot().get('laps') == 2, 'lobby defaults to two laps'
        send(guest, 'laps', laps=3)
        assert room.snapshot()['laps'] == 2, 'guest cannot change the laps'
        send(host, 'laps', laps=True)
        assert room.snapshot()['laps'] == 2, 'boolean is not a lap count'
        send(host, 'ready', ready=True)
        send(guest, 'ready', ready=True)
        send(host, 'laps', laps=laps)
        assert room.snapshot()['laps'] == laps
        if laps != 2:
            assert not host.ready and not guest.ready, 'lap changes clear ready status'
        for peer in [host, guest]:
            send(peer, 'ready', ready=True)
        send(host, 'start')
        assert room.snapshot()['laps'] == laps
        send(host, 'laps', laps=5-laps)
        assert room.snapshot()['laps'] == laps, 'lap count is locked during a race'

        def drive(peer, distance, seq):
            send(peer, 'state', race=room.race,
                 state={'d': distance, 'x': 0, 'v': 90, 'y': 0, 'seq': seq})

        for lap in range(1, laps+1):
            now.return_value = 105 + 65 * lap
            drive(host, 6000 * lap, lap)
            assert host.state['d'] == 6000 * lap
            assert (host.finished is not None) == (lap == laps)
        assert room.phase != 'results'
        now.return_value += 1
        drive(guest, 6000 * laps, 1)
        assert guest.finished is not None and room.phase == 'results'


if __name__ == '__main__':
    for laps in (2, 3):
        verify(laps)
        print(f'PASS {laps} laps')

# Optional weather capability is locked per race, old protocol 6 clients remain on day.
def verify_weather(host_cap,guest_cap):
    srv.rooms.clear()
    with patch.object(srv,'now',return_value=100):
        a,b=srv.Peer(object()),srv.Peer(object())
        srv.handle(a,dict(type='create',code='654321',weatherV1=host_cap))
        srv.handle(b,dict(type='join',code='654321',weatherV1=guest_cap))
        for p in (a,b): srv.handle(p,dict(type='ready',ready=True))
        srv.handle(a,dict(type='start'))
        r=a.room
        assert r.snapshot().get('weatherSeed')==(r.race if host_cap and guest_cap else None)
        assert r.snapshot()['protocol']==6

if __name__=='__main__':
    for a,b in [(False,False),(True,False),(False,True),(True,True)]:
        verify_weather(a,b)
    print('PASS weather negotiation: both modern clients or fixed-day fallback')
