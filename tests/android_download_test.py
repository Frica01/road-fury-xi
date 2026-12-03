"""Verify the exact packaged APK via source ASGI and real container HTTP."""
import hashlib, json, re, sys, tempfile, urllib.request, urllib.error
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
APK='/downloads/ROAD-FURY-XI.apk'
SUM='/downloads/ROAD-FURY-XI-SHA256.txt'
DIGEST=(ROOT/'downloads/ROAD-FURY-XI-SHA256.txt').read_text().split()[0]
assert re.fullmatch(r'[0-9a-f]{64}',DIGEST)
META=ROOT/'downloads/android-update.json'
EXPECTED=(ROOT/'downloads/ROAD-FURY-XI.apk').read_bytes()
assert 0<len(EXPECTED)<=32*1024*1024 and EXPECTED[:4]==b'PK\x03\x04'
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
    code,headers,body=fetch('GET','/downloads/android-update.json')
    if META.is_file():
        assert code==200 and headers['content-type'].startswith('application/json')
        assert headers['cache-control']=='no-store'
        meta=json.loads(body)
        assert meta==json.loads(META.read_text())
        assert meta['packageName']=='com.frica.roadfuryxi.android' and meta['versionCode']>=3
        assert meta['sha256']==DIGEST and meta['size']==len(EXPECTED)
        assert re.fullmatch(r'[0-9a-f]{64}',meta['signerSha256'])
        assert fetch('HEAD','/downloads/android-update.json')[0]==200
        assert fetch('HEAD','/downloads/android-update.json')[2]==b''
    else:
        assert code==404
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
        assert fetch('GET','/downloads/android-update.json')[0]==404
    print('PASS missing package returns 404',flush=True)
