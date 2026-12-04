"""Readiness probe. Optional disposable room verifies real WS join/leave (no race)."""
import argparse
import gzip
import asyncio
import json
import urllib.request
from urllib.parse import urlsplit
import websockets

async def check_ws(base, room_test):
    u=urlsplit(base)
    origin=f'{u.scheme}://{u.netloc}'
    url=('wss' if u.scheme=='https' else 'ws')+'://'+u.netloc+u.path.rstrip('/')+'/ws'
    async def recv(ws, condition):
        async with asyncio.timeout(8):
            while True:
                value=json.loads(await ws.recv())
                if condition(value): return value
    async def send(ws, kind, **extra): await ws.send(json.dumps(dict(type=kind,**extra)))
    async with websockets.connect(url,origin=origin,open_timeout=8) as a:
        hello=await recv(a,lambda m:m['type']=='hello'); assert hello['protocol']==6
        await send(a,'ping',stamp=123); assert (await recv(a,lambda m:m['type']=='pong'))['stamp']==123
        print('PASS WebSocket handshake and ping')
        if room_test:
            async with websockets.connect(url,origin=origin,open_timeout=8) as b:
                await recv(b,lambda m:m['type']=='hello')
                await send(a,'create',code='',name='Smoke A',map='road'); r=await recv(a,lambda m:m['type']=='room')
                await send(b,'join',code=r['code'],name='Smoke B'); await recv(b,lambda m:m['type']=='room' and len(m['players'])==2)
                await send(b,'leave'); await recv(b,lambda m:m['type']=='left')
                await send(a,'leave'); await recv(a,lambda m:m['type']=='left')
                print('PASS temporary two-client room created and cleaned')

def main():
    parser=argparse.ArgumentParser();parser.add_argument('url');parser.add_argument('--rooms',action='store_true');parser.add_argument('--source',action='store_true',help='Allow CDN import map in source-only local dev; deployment must use local vendor')
    args=parser.parse_args();base=args.url.rstrip('/');u=urlsplit(base)
    if u.scheme not in ('http','https') or not u.netloc or u.username or u.password or u.query or u.fragment or u.path not in ('','/road'): parser.error('Use an http(s) site origin or /road/ without credentials, query or fragment')
    def get(path):
        with urllib.request.urlopen(base+path,timeout=10) as resp: return resp.read()
    health=json.loads(get('/healthz')); assert health['ok'] and health['version']=='13.6-RC1' and health['protocol']==6,health
    print('PASS health version and protocol')
    html=get('/');assert b'onlineDialog' in html and b'v136rc1p100' in html
    assert b'href="assets/favicon.ico"' in html
    ico=get('/assets/favicon.ico'); assert ico[:6]==b'\x00\x00\x01\x00\x03\x00' and len(ico)>1000
    assert b'v136rc1p100' in get('/sw.js')
    assert b'WebSocket' in get('/src/online.js?v=v136rc1p100')
    if not args.source:
        assert b'./vendor/three/' in html
        assert len(get('/vendor/three/build/three.module.js'))>100000
        assert b"from '../vendor/three/build/three.module.js'" in get('/src/game.js?v=v136rc1p100')
        assert b"from 'three'" not in get('/src/game.js?v=v136rc1p100')
        print('PASS same-origin Three.js and direct module imports')
        for path in ('/src/game.js?v=v136rc1p100','/vendor/three/build/three.module.js'):
            raw=get(path)
            req=urllib.request.Request(base+path,headers={'Accept-Encoding':'gzip'})
            with urllib.request.urlopen(req,timeout=10) as resp:
                encoded=resp.read();assert resp.headers.get('Content-Encoding')=='gzip',path
                assert 'accept-encoding' in resp.headers.get('Vary','').lower(),path
            assert gzip.decompress(encoded)==raw and len(encoded)<len(raw),path
            print(f'PASS gzip {path}: {len(raw)} -> {len(encoded)} bytes')
    print('PASS index, worker and client')
    asyncio.run(check_ws(base,args.rooms))

if __name__=='__main__': main()
