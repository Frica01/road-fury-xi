"""ALIVE-only software Chromium evidence. Never certifies hardware or aesthetics."""
import json, os, sys, hashlib, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
base=sys.argv[1].rstrip('/')
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
modes=['idle','start','boost','left','right','flight','land','brake']
errors=[];records=[];transitions=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    try:
        page=browser.new_page(viewport={'width':844,'height':390},device_scale_factor=1,has_touch=True,is_mobile=True)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(base+'/src/alive/index.html?qa=1',wait_until='domcontentloaded')
        page.wait_for_function("typeof aliveQA==='function' && document.querySelector('#loading').hidden",timeout=120000)
        for mode in modes:
            for view in ['front','side','back']:
                item=page.evaluate('([m,v])=>aliveQA(m,.5,v)',[mode,view])
                img=page.locator('#view').screenshot(path=str(out/f'{mode}-{view}.png'))
                assert item['webgl']>=2 and item['bones']==65 and item['vertices']==8483,item
                assert max(item['contact'].values())<.01,item
                records.append({'mode':mode,'view':view,'state':item,'sha256':hashlib.sha256(img).hexdigest()})
        # Actual rendered samples of all eight cyclic transitions, not wall-clock playback capture.
        for i,mode in enumerate(modes):
            prev=modes[i-1]
            samples=[]
            for k in range(9):
                item=page.evaluate('([a,b,u])=>aliveQA(b,.5,"side",a,u)',[prev,mode,k/8])
                img=page.locator('#view').screenshot(path=str(out/f'transition-{prev}-{mode}-{k:02d}.png'))
                samples.append({'u':k/8,'state':item,'sha256':hashlib.sha256(img).hexdigest()})
            transitions.append({'from':prev,'to':mode,'samples':samples})
        assert len({(r['state']['meshes'],r['state']['materials']) for r in records})==1
        assert all(len({x['sha256'] for x in r['samples']})>1 for r in transitions),transitions
        assert not errors,errors
        public=browser.new_page(viewport={'width':844,'height':390})
        public.goto(base+'/src/alive/index.html');public.wait_for_function("document.querySelector('#loading').hidden",timeout=120000)
        assert public.evaluate("typeof aliveQA==='undefined'")
        public.get_by_text('加速',exact=True).click()
        public.get_by_text('侧视',exact=True).click()
        public.get_by_text('暂停',exact=True).click()
        public.screenshot(path=str(out/'public-controls.png'))
        public.close()
    finally:
        (out/'browser.json').write_text(json.dumps({'softwareWebGL':True,'records':records,'transitions':transitions,'errors':errors},indent=2))
        browser.close()
