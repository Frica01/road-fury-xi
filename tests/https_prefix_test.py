"""CI-only real Caddy TLS/prefix and PWA check against isolated Compose.
Does not contact or modify production. TLS is verified by the local test CA.
"""
import os, pathlib, subprocess, sys, tempfile, time, urllib.request, ssl
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
NAME='rf-https-prefix-ci'
BASE='https://localhost:18443/road/'
def run(*args,**kw): return subprocess.run(args,cwd=ROOT,check=True,**kw)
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
        # Caddy leaf is signed by an intermediate; browser trust exception confined to this ephemeral context.
        with sync_playwright() as pw:
            browser=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            ctx=browser.new_context(ignore_https_errors=True,service_workers='allow')
            page=ctx.new_page()
            page.goto(BASE,wait_until='domcontentloaded')
            page.wait_for_function("navigator.serviceWorker && navigator.serviceWorker.getRegistration().then(r=>!!r?.active)",timeout=30000)
            scope=page.evaluate("navigator.serviceWorker.ready.then(r=>r.scope)")
            assert scope==BASE,scope
            assert page.evaluate("new URL('ws',location.href).pathname")=='/road/ws'
            assert page.evaluate("new URL('api/saves',location.href).pathname")=='/road/api/saves'
            assert page.evaluate("fetch('manifest.webmanifest').then(r=>r.json()).then(m=>new URL(m.scope,location.href).href)")==BASE
            assert page.evaluate("fetch('assets/favicon.ico').then(r=>r.ok)")
            print('PASS actual Chromium /road/ PWA scope, manifest, relative WS/save/ICO; test-only browser certificate exception, separate TLS verified smoke',flush=True)
            browser.close()
    finally:
        run('docker','stop',NAME)
