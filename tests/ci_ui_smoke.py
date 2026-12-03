"""Focused real WebGL mobile UI smoke; FULL retains comprehensive suite."""
import os, sys
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
base=sys.argv[1].rstrip('/')
assert urlsplit(base).hostname in ('127.0.0.1','localhost')
out=Path(os.environ['RF_UI_EVIDENCE']);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for w,h in ((844,390),(640,360),(390,844)):
        page=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers='block',user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile Safari/604.1')
        page.add_init_script("if(location.protocol==='http:')localStorage.setItem('roadfury8',JSON.stringify({cash:1200,level:0,stage:0,vehicle:'sport',mounts:[]}))")
        page.goto(base+'/?qa=1',wait_until='domcontentloaded',timeout=120000)
        page.wait_for_function('window.roadEngineReady===true && !!window.roadQA',timeout=120000)
        page.evaluate("document.querySelector('#quality').value='low';document.querySelector('#quality').dispatchEvent(new Event('change'))")
        page.screenshot(path=str(out/f'smart-menu-{w}x{h}.png'))
        page.locator('#wardrobeOpen').click(timeout=90000)
        page.locator('[data-view=vehicle]').click()
        page.locator('[data-mount-id=horse]').click()
        assert page.evaluate("roadQA.garageAudit().previewMount==='horse' && roadQA.collectionAudit().selected==='sport'")
        assert page.locator('#mountPurchase').is_disabled()
        page.screenshot(path=str(out/f'smart-garage-{w}x{h}.png'))
        page.locator('#wardrobeClose').click()
        page.evaluate("document.querySelector('#advancedSettings').showModal();document.querySelector('[data-settings-category=cheats]').click()")
        page.locator('#secretInput').click()
        for char in 'frica': page.locator(f'[data-secret-key={char}]').click()
        page.screenshot(path=str(out/f'smart-keyboard-{w}x{h}.png'))
        assert page.locator('#secretKeyboard').evaluate("""d=>{const r=d.getBoundingClientRect();return d.scrollHeight<=d.clientHeight+2&&[...d.querySelectorAll('button')].every(b=>{const q=b.getBoundingClientRect();return b.offsetHeight>=44&&q.top>=r.top-2&&q.bottom<=r.bottom+2&&q.left>=r.left-2&&q.right<=r.right+2})}"""),(w,h)
        page.locator('#secretKeyConfirm').click()
        assert '无限氮气已启用' in page.locator('#secretStatus').inner_text()
        page.evaluate("document.querySelector('#advancedSettings').close();roadQA.start('road');roadQA.scenario({d:250,x:0,v:30,clearTraffic:true});roadQA.step(3);roadQA.renderEvidence()")
        assert page.locator('#touch .top button:visible').count()==2
        assert page.locator('#touch [data-key=v]').is_visible()
        page.locator('#touch [data-key=escape]').click(timeout=90000)
        assert page.evaluate('roadQA.state().paused')
        assert page.locator('#racePause #autoGasQuick').is_visible()
        before_gas=page.locator('#autoGas').is_checked()
        page.locator('#autoGasQuick').click()
        assert page.locator('#autoGas').is_checked()!=before_gas
        page.locator('#autoGasQuick').click()
        assert page.locator('#autoGas').is_checked()==before_gas
        page.screenshot(path=str(out/f'smart-race-menu-{w}x{h}.png'))
        assert page.locator('#racePause').evaluate("d=>d.scrollHeight<=d.clientHeight+2 && getComputedStyle(d.querySelector('#racePauseActions')).gridTemplateColumns.split(' ').length===1")
        page.close()
        print('PASS focused real mobile UI',w,h,flush=True)
    browser.close()
