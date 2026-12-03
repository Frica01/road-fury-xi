"""Import only an owner-signed APK with matching metadata; no network/deployment."""
import argparse,hashlib,json,os,re,shutil,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[2]
p=argparse.ArgumentParser()
p.add_argument('artifact_dir',type=Path)
p.add_argument('--apksigner',required=True)
p.add_argument('--aapt',required=True)
p.add_argument('--signer-sha256',required=True,help='Owner public certificate SHA256, from local key setup')
a=p.parse_args()
src=a.artifact_dir
files=['ROAD-FURY-XI.apk','ROAD-FURY-XI-SHA256.txt','android-update.json']
m=json.loads((src/files[2]).read_text())
b=(src/files[0]).read_bytes()
sha=hashlib.sha256(b).hexdigest()
cert=a.signer_sha256.lower()
assert re.fullmatch('[0-9a-f]{64}',cert)
assert m['packageName']=='com.frica.roadfuryxi.android'
assert isinstance(m['versionCode'],int) and m['versionCode']>=3
assert m['sha256']==sha and m['size']==len(b) and 0<len(b)<=32*1024*1024
assert m['signerSha256']==cert
assert (src/files[1]).read_text().split()==[sha,files[0]]
out=subprocess.check_output([a.apksigner,'verify','--verbose','--print-certs',str(src/files[0])],text=True)
assert re.findall(r'Signer #\d+ certificate SHA-256 digest: ([0-9a-fA-F]{64})',out)==[cert]
assert 'Verified using v2 scheme (APK Signature Scheme v2): true' in out
badging=subprocess.check_output([a.aapt,'dump','badging',str(src/files[0])],text=True)
assert f"package: name='com.frica.roadfuryxi.android' versionCode='{m['versionCode']}'" in badging
assert 'application-debuggable' not in badging
dest=root/'downloads'
if (dest/files[2]).exists():
    old=json.loads((dest/files[2]).read_text())
    assert old['signerSha256']==cert and m['versionCode']>old['versionCode']
for name in files:
    temp=dest/(name+'.tmp')
    shutil.copyfile(src/name,temp);os.replace(temp,dest/name)
print('PASS imported pinned owner-signed APK and matching version metadata; review git diff and commit together.')
