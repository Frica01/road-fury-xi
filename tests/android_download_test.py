"""Verify the exact packaged APK via source ASGI and real container HTTP."""
import hashlib, sys, tempfile, urllib.request, urllib.error
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
APK='/downloads/ROAD-FURY-XI.apk'
SUM='/downloads/ROAD-FURY-XI-SHA256.txt'
DIGEST='45bbe17b396caf05afdf6e1cbca75acf38cfcb0c21db004bbba4dff19ca09094'
EXPECTED=(ROOT/'downloads/ROAD-FURY-XI.apk').read_bytes()
assert len(EXPECTED)==16824 and EXPECTED[:4]==b'PK\x03\x04'
assert hashlib.sha256(EXPECTED).hexdigest()==DIGEST
assert (ROOT/'downloads/ROAD-FURY-XI-SHA256.txt').read_text().split()==[DIGEST,'ROAD-FURY-XI.apk']

def verify(fetch):
    code,headers,body=fetch('HEAD',APK)
    assert code==200 and body==b''
    assert headers['content-type']=='application/vnd.android.package-archive'
    assert int(headers['content-length'])==len(EXPECTED)
    assert 'attachment' in headers['content-disposition'] and 'ROAD-FURY-XI.apk' in headers['content-disposition']
    assert headers['cache-control']=='no-store'
    code,headers,body=fetch('GET',APK)
    assert code==200 and body==EXPECTED
    assert hashlib.sha256(body).hexdigest()==DIGEST
    code,headers,body=fetch('GET',SUM)
    assert code==200 and body.decode().split()==[DIGEST,'ROAD-FURY-XI.apk']
    for path in ['/downloads/','/downloads/unknown.apk','/downloads/secret.txt']:
        assert fetch('GET',path)[0]==404
    print('PASS exact APK HEAD/GET, SHA256, MIME and fixed download paths',flush=True)

if len(sys.argv)>1:
    base=sys.argv[1].rstrip('/')
    def fetch(method,path):
        req=urllib.request.Request(base+path,method=method)
        try:
            with urllib.request.urlopen(req,timeout=10) as r:
                return r.status,r.headers,r.read()
        except urllib.error.HTTPError as e:
            return e.code,e.headers,e.read()
    verify(fetch)
else:
    from fastapi.testclient import TestClient
    from unittest.mock import patch
    from server import app as srv
    client=TestClient(srv.app)
    def fetch(method,path):
        r=client.request(method,path)
        return r.status_code,r.headers,r.content
    verify(fetch)
    with tempfile.TemporaryDirectory() as temp,patch.object(srv,'WEB',Path(temp)):
        assert fetch('GET',APK)[0]==404
        assert fetch('HEAD',APK)[0]==404
        assert fetch('GET',SUM)[0]==404
    print('PASS missing package returns 404',flush=True)
