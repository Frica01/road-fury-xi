"""Release-only browser smoke against the built same-origin site.

Real Three.js and WebGL via Chromium SwiftShader; not a real phone/GPU benchmark.
Use a fresh browser context and QA mode. Never run against production.
"""
import sys
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

base=sys.argv[1].rstrip('/')
assert urlsplit(base).hostname in ('127.0.0.1','localhost'), 'isolated local instance only'
maps=('road','rift','jungle','india','tibet','desert','cyber','heaven','lava','alien','candy','ocean')
modes=('item','classic','pure','time','free')
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':640,'height':360},device_scale_factor=1,service_workers='block')
    page.set_default_timeout(20000)
    errors=[]; bad=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:bad.append(f'{r.status} {r.url}') if r.status>=400 and r.url.startswith(base+'/') else None)
    page.goto(base+'/?qa=1',wait_until='domcontentloaded',timeout=120000)
    page.wait_for_function('window.roadEngineReady === true && !!window.roadQA',timeout=120000)
    page.evaluate("""()=>{document.querySelector('#quality').value='low';document.querySelector('#quality').dispatchEvent(new Event('change'));document.querySelector('#raceDistance').value='3000';}""")
    # Exercise actual geometry/material creation for all legacy save IDs in QA.
    ids=page.locator('#skinPicker [data-outfit]').evaluate_all('(cards)=>cards.map(c=>c.dataset.outfit)')
    assert len(ids)==len(set(ids))==17
    for outfit in ids:
        audit=page.evaluate("""id=>{document.querySelector('[data-outfit="'+id+'"]').click();return roadQA.artAudit();}""",outfit)
        assert audit['finite'] and audit['meshes']>=3 and audit['triangles']>0, audit
        assert not errors and not bad, (errors,bad)
        print(f'PASS actual rider geometry: {outfit}',flush=True)
    page.evaluate("document.querySelector('[data-outfit=classic]').click()")
    def run(map_id,mode):
        result=page.evaluate("""([map,mode])=>{roadQA.menu();document.querySelector('#raceType').value=mode;syncModeDescription();roadQA.start(map);roadQA.step(2);return {state:roadQA.state(),diag:roadQA.diagnostic()};}""",[map_id,mode])
        s,d=result['state'],result['diag']
        assert s['finite'] and s['running'] and s['mode']==map_id and s['raceType']==mode, s
        assert d['chunkCount']>0 and d['drawCalls']>0 and d['triangles']>0 and d['contextLost']==0, d
        assert not errors and not d['errors'] and not bad, (errors,d['errors'],bad)
        print(f'PASS actual engine: {map_id}/{mode}',flush=True)
    for m in maps: run(m,'free')
    for mode in modes[:-1]: run('road',mode)
    # Actual recovery after a forced crash, sample all phases using bounded frame batches.
    page.evaluate("""()=>{roadQA.menu();document.querySelector('#raceType').value='free';roadQA.start('road');roadQA.scenario({d:250,x:0,v:30,clearTraffic:true,crash:true});}""")
    phases=set()
    for _ in range(100):
        state=page.evaluate('()=>{roadQA.step(6);return roadQA.state()}')
        assert state['finite'], state
        if state['phase']: phases.add(state['phase'])
        if not state['down']: break
    assert not state['down'] and {'approach','brace','mount'}<=phases, (state,phases)
    print('PASS actual crash recovery', sorted(phases),flush=True)
    page.evaluate('roadQA.menu();roadQA.step(1)')
    # All existing mounts must switch safely, including resetting wheels when switching back.
    for mount in ('sport','cruiser','cloud','hover','trike','sport'):
        info=page.evaluate("""id=>{const el=document.querySelector('#vehicleChoice');el.value=id;el.dispatchEvent(new Event('change'));return roadQA.diagnostic().mount;}""",mount)
        assert info=={'id':mount,'posture':'seated','recovery':'righting'},info
    d=page.evaluate('roadQA.diagnostic()')
    assert d['chunkCount']==0 and d['contextLost']==0 and not errors and not bad and not d['errors'], (d,errors,bad)
    print('PASS 12 worlds, 5 modes represented; menu cleanup; no page/resource errors',flush=True)
    browser.close()
