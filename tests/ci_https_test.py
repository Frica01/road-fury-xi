"""CI-only real Caddy TLS/prefix and PWA check against isolated Compose.
Does not contact or modify production. TLS is verified by the local test CA.
"""
import os, pathlib, subprocess, sys, tempfile, time, urllib.request, ssl, socket, hashlib, base64, json
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
NAME='rf-https-prefix-ci'
BASE='https://localhost:18443/road/'
def run(*args,**kw): return subprocess.run(args,cwd=ROOT,check=True,timeout=90,**kw)
assert os.environ.get('GITHUB_ACTIONS')=='true' and os.environ.get('RUNNER_ENVIRONMENT')=='github-hosted'
with tempfile.TemporaryDirectory() as temp:
    d=pathlib.Path(temp)
    cfg=d/'Caddyfile'
    cfg.write_text('https://localhost:18443 {\n tls internal\n redir /road /road/ 308\n handle_path /road/* {\n reverse_proxy 127.0.0.1:18080\n }\n}\n')
    run('docker','run','--rm','-d','--name',NAME,'--network','host','-v',str(cfg)+':/etc/caddy/Caddyfile:ro','caddy:2-alpine')
    try:
        ca=d/'ca.crt'
        for _ in range(40):
            if subprocess.run(['docker','cp',NAME+':/data/caddy/pki/authorities/local/root.crt',str(ca)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL).returncode==0:
                try:
                    with urllib.request.urlopen(BASE+'healthz',context=ssl.create_default_context(cafile=str(ca)),timeout=3) as resp:
                        assert resp.status==200
                    break
                except (OSError,ValueError):pass
            time.sleep(1)
        else:raise RuntimeError('Local Caddy TLS not ready')
        env=dict(os.environ,SSL_CERT_FILE=str(ca))
        run(sys.executable,'tools/smoke.py',BASE,'--rooms',env=env)
        run(sys.executable,'tests/android_download_test.py',BASE,env=env)
        expected=json.loads((ROOT/'downloads/android-update.json').read_text())
        run(sys.executable,'tools/apk_delivery_check.py',BASE,json.dumps(expected),env=env)
        # Obtain the actual leaf over CA-verified TLS; Chromium exception is only
        # for this ephemeral leaf public key, not arbitrary TLS certificates.
        with socket.create_connection(('localhost',18443),timeout=5) as raw:
            with ssl.create_default_context(cafile=str(ca)).wrap_socket(raw,server_hostname='localhost') as tls:
                leaf=tls.getpeercert(binary_form=True)
        pub=subprocess.check_output(['openssl','x509','-inform','DER','-pubkey','-noout'],input=leaf,timeout=5)
        der=subprocess.check_output(['openssl','pkey','-pubin','-outform','DER'],input=pub,timeout=5)
        spki=base64.b64encode(hashlib.sha256(der).digest()).decode()
        print('Starting isolated Chromium PWA check',flush=True)
        with sync_playwright() as pw:
            browser=pw.chromium.launch(timeout=15000,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-certificate-errors-spki-list='+spki])
            ctx=browser.new_context(service_workers='allow')
            ctx.set_default_timeout(20000)
            ctx.set_default_navigation_timeout(20000)
            page=ctx.new_page()
            page.goto(BASE,wait_until='domcontentloaded')
            print('PWA document loaded',flush=True)
            scope=page.evaluate("""async()=>{const deadline=Date.now()+25000;while(Date.now()<deadline){const r=await Promise.race([navigator.serviceWorker.getRegistration(),new Promise(resolve=>setTimeout(()=>resolve(null),1000))]);if(r?.active?.state==='activated')return r.scope;await new Promise(resolve=>setTimeout(resolve,250));}throw Error('PWA activation timed out');}""")
            assert scope==BASE,scope
            assert page.evaluate("new URL('ws',location.href).pathname")=='/road/ws'
            assert page.evaluate("new URL('api/saves',location.href).pathname")=='/road/api/saves'
            assert page.evaluate("fetch('manifest.webmanifest').then(r=>r.json()).then(m=>new URL(m.scope,location.href).href)")==BASE
            assert page.evaluate("fetch('assets/favicon.ico').then(r=>r.ok)")
            print('PASS actual Chromium /road/ PWA scope, manifest, relative WS/save/ICO; leaf SPKI only, separate CA-verified TLS smoke',flush=True)
            # Simulate only a rejected HEAD; GET still traverses real Caddy and Docker.
            # The UI must allow a trusted click and produce the exact signed APK.
            apk_url=BASE+'downloads/ROAD-FURY-XI.apk'
            page.route(apk_url,lambda route:route.abort() if route.request.method=='HEAD' else route.continue_())
            page.locator('#homeMoreOpen').click()
            entry=page.locator('#androidDownload')
            entry.scroll_into_view_if_needed()
            entry.click()
            page.wait_for_function("document.querySelector('#androidDownloadStatus').textContent.includes('检查未完成')")
            link=page.locator('#androidDownloadLink')
            assert link.is_visible() and link.evaluate('e=>e.href')==apk_url
            with page.expect_download(timeout=20000) as event:
                link.click()
            download=event.value
            assert download.suggested_filename=='ROAD-FURY-XI.apk'
            actual=download.path().read_bytes()
            assert len(actual)==expected['size'] and hashlib.sha256(actual).hexdigest()==expected['sha256']
            print('PASS actual Chromium direct APK GET through CA-verified Caddy prefix after failed HEAD',flush=True)
            browser.close()
    finally:
        run('docker','stop',NAME)
