"""Inspect the committed owner-signed APK with Android build tools (no signing secrets)."""
import hashlib,json,pathlib,re,subprocess,sys
root=pathlib.Path(__file__).resolve().parents[1]/'downloads'
apk=root/'ROAD-FURY-XI.apk'
m=json.loads((root/'android-update.json').read_text())
b=apk.read_bytes()
digest=hashlib.sha256(b).hexdigest()
assert m['packageName']=='com.frica.roadfuryxi.android' and type(m['versionCode']) is int and m['versionCode']>=3
assert m['size']==len(b) and 0<len(b)<=32*1024*1024 and m['sha256']==digest
assert (root/'ROAD-FURY-XI-SHA256.txt').read_text().split()==[digest,apk.name]
cert=subprocess.check_output([sys.argv[1],'verify','--verbose','--print-certs',str(apk)],text=True)
assert 'Verified using v2 scheme (APK Signature Scheme v2): true' in cert
assert re.findall(r'Signer #\d+ certificate SHA-256 digest: ([0-9a-fA-F]{64})',cert)==[m['signerSha256']]
assert m['signerSha256']=='83621d808df986c94d846dd80dc14ffd47d8defdfd04bccf30e54b72cfeaba23'
badging=subprocess.check_output([sys.argv[2],'dump','badging',str(apk)],text=True)
assert f"package: name='{m['packageName']}' versionCode='{m['versionCode']}'" in badging
assert 'application-debuggable' not in badging
print('PASS actual owner certificate, package, version and APK trio SHA256')
