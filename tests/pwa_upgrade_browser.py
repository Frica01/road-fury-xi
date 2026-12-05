"""Actual Chromium worker lifecycle on a separate localhost fixture origin.
Real PWA/worker scripts; other shell resources are fixture responses."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit
import json
import re

def exercise_upgrade(browser,evidence):
    root=Path(__file__).resolve().parents[1]
    worker=(root/'sw.js').read_text()
    pwa=(root/'src/pwa.js').read_text()
    current=re.search(r"const VERSION='([^']+)'",worker).group(1)
    future=current+'-fixture-next'
    state={'version':current}
    class Handler(BaseHTTPRequestHandler):
        def log_message(self,*args): pass
        def do_GET(self):
            path=urlsplit(self.path).path
            v=state['version']
            if path in ('/road/','/road/index.html'):
                body=f"""<!doctype html><html><body data-release="{v}"><div id="overlay"><button id="pwaOpen">打开资源管理</button><button id="onlineFull">全屏</button></div>
                <dialog id="pwaDialog"><button id="pwaClose">关闭</button><p id="pwaHint"></p><button id="pwaInstall" hidden>安装</button><button id="pwaPrepare" disabled>离线</button><button id="pwaUpdateCheck" hidden>检查更新</button><button id="pwaApplyUpdate" hidden>应用更新</button><p id="pwaStatus"></p></dialog>
                <script src="src/pwa.js?v={v}"></script></body></html>"""
                mime='text/html'
            elif path=='/road/sw.js':
                body=worker.replace(current,v);mime='application/javascript'
            elif path=='/road/src/pwa.js':
                body=pwa.replace(current,v);mime='application/javascript'
            elif path.startswith('/road/'):
                body='/* fixture shell resource */';mime='application/javascript'
            else:
                self.send_error(404);return
            data=body.encode('utf-8')
            self.send_response(200);self.send_header('Content-Type',mime+'; charset=utf-8');self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
    server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    thread=Thread(target=server.serve_forever,daemon=True);thread.start()
    url=f'http://127.0.0.1:{server.server_port}/road/'
    ctx=browser.new_context(viewport={'width':844,'height':390},has_touch=True,service_workers='allow',user_agent='RoadFuryXIAndroid/4 Chromium fixture')
    report={'schema':1,'scope':url,'fixture':True,'current':current,'future':future}
    try:
        page=ctx.new_page();page.goto(url);page.evaluate('navigator.serviceWorker.ready.then(()=>true)');page.reload()
        page.wait_for_function('!!navigator.serviceWorker.controller')
        page.evaluate("""async()=>{localStorage.setItem('roadfury8','{"cash":77}');localStorage.setItem('rf11settings','{"renderEngine":"babylon"}');await caches.open('unrelated-app');}""")
        saved=page.evaluate('JSON.stringify({...localStorage})')
        second=ctx.new_page();second.goto(url);second.wait_for_function('!!navigator.serviceWorker.controller')
        page.bring_to_front()
        state['version']=future
        page.locator('#pwaOpen').click()
        page.locator('#pwaUpdateCheck').click()
        page.wait_for_function("navigator.serviceWorker.getRegistration().then(r=>!!r.waiting)")
        page.locator('#pwaApplyUpdate').wait_for(state='visible')
        assert page.locator('body').get_attribute('data-release')==current
        page.evaluate("document.body.classList.add('playing')")
        page.locator('#pwaApplyUpdate').click()
        assert '结束比赛' in page.locator('#pwaStatus').inner_text()
        page.evaluate("document.body.classList.remove('playing');window.roadOnline={room:{phase:'lobby'}}")
        page.locator('#pwaApplyUpdate').click()
        assert '退出联机房间' in page.locator('#pwaStatus').inner_text()
        page.evaluate("delete window.roadOnline")
        page.locator('#pwaApplyUpdate').click()
        page.wait_for_function("document.querySelector('#pwaStatus').textContent.includes('关闭其他游戏页面') && !document.querySelector('#pwaApplyUpdate').disabled")
        assert page.locator('body').get_attribute('data-release')==current
        report['raceBlocked']=report['roomBlocked']=report['multipleClientsBlocked']=True
        second.close()
        page.locator('#pwaApplyUpdate').click()
        page.wait_for_function("v=>document.body.dataset.release===v",arg=future,timeout=60000)
        page.wait_for_function("!!navigator.serviceWorker.controller")
        assert page.evaluate('JSON.stringify({...localStorage})')==saved
        keys=page.evaluate('caches.keys()')
        assert 'unrelated-app' in keys and 'road-fury:'+url+':'+current not in keys and 'road-fury:'+url+':'+future in keys,keys
        report.update(reloaded=True,storageUnchanged=True,unrelatedCachePreserved=True,obsoleteScopeCacheRemoved=True)
        ctx.set_offline(True);page.reload();assert page.locator('body').get_attribute('data-release')==future
        assert page.evaluate('JSON.stringify({...localStorage})')==saved
        report['offlineAfterUpdate']=True
        print('PASS actual Chromium explicit lobby SW update, multi-client/race/room guard, saved data and scoped offline cache',flush=True)
    finally:
        (evidence/'evolution-i-pwa-upgrade.json').write_text(json.dumps(report,indent=2))
        ctx.close();server.shutdown();server.server_close();thread.join(timeout=3)
