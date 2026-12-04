"""Verify the exact committed APK trio via HTTP(S), no redirect or remote fetch.
Standalone stdlib only; deploy.py also streams this script into the running game
container so the local check cannot accidentally query a different application.
"""
import argparse
import hashlib
import json
import re
import urllib.request

APK = 'ROAD-FURY-XI.apk'
META = 'android-update.json'
SUM = 'ROAD-FURY-XI-SHA256.txt'
MIME = 'application/vnd.android.package-archive'
LIMIT = 32 * 1024 * 1024

def require(condition, message):
    if not condition:
        raise RuntimeError(message)

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise RuntimeError('APK delivery must not redirect: '+str(code))

def verify(base, expected, opener=None):
    require(expected.get('packageName')=='com.frica.roadfuryxi.android','Unexpected APK package')
    require(type(expected.get('versionCode')) is int and expected['versionCode']>=3,'Invalid APK version')
    require(type(expected.get('size')) is int and 0<expected['size']<=LIMIT,'Invalid APK size')
    for key in ('sha256','signerSha256'):
        require(isinstance(expected.get(key),str) and bool(re.fullmatch('[0-9a-f]{64}',expected[key])), 'Invalid APK '+key)
    root=base.rstrip('/')+'/downloads/'
    opener=opener or urllib.request.build_opener(NoRedirect())
    def fetch(name,method='GET',limit=8192):
        url=root+name
        req=urllib.request.Request(url,method=method,headers={'Cache-Control':'no-cache','Accept-Encoding':'identity'})
        with opener.open(req,timeout=15) as response:
            require(response.status==200 and response.geturl()==url,'Unexpected APK response: '+name)
            require('no-store' in response.headers.get('Cache-Control','').lower(),'Missing no-store: '+name)
            data=response.read(limit+1)
            require(len(data)<=limit,'Oversized APK response: '+name)
            return response.headers,data
    headers,data=fetch(APK,'HEAD',0)
    require(not data and headers.get_content_type()==MIME,'Invalid APK HEAD/MIME')
    require(headers.get('Content-Length')==str(expected['size']),'Wrong APK HEAD length')
    headers,data=fetch(APK,limit=expected['size'])
    require(headers.get_content_type()==MIME and headers.get('Content-Length')==str(expected['size']),'Invalid APK GET headers')
    require(len(data)==expected['size'] and data.startswith(b'PK\x03\x04') and hashlib.sha256(data).hexdigest()==expected['sha256'],'APK bytes/SHA256 mismatch')
    headers,data=fetch(META)
    require(headers.get_content_type()=='application/json' and json.loads(data)==expected,'APK version metadata differs from approved source')
    headers,data=fetch(SUM)
    require(data.decode().split()==[expected['sha256'],APK],'APK checksum file mismatch')
    print('PASS APK delivery:',base,'versionCode',expected['versionCode'],'bytes',expected['size'],'SHA256',expected['sha256'],flush=True)

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('base')
    p.add_argument('expected_json')
    a=p.parse_args()
    verify(a.base,json.loads(a.expected_json))
