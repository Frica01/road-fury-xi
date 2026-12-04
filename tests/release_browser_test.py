"""Release-only browser smoke against the built same-origin site.

Real Three.js and WebGL via Chromium SwiftShader; not a real phone/GPU benchmark.
Use a fresh browser context and QA mode. Never run against production.
"""
import sys, os, base64, re, json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

base=sys.argv[1].rstrip('/')
assert urlsplit(base).hostname in ('127.0.0.1','localhost'), 'isolated local instance only'
maps=('road','rift','jungle','india','tibet','desert','cyber','heaven','lava','alien','candy','ocean','sakura','egypt','moon','giant','tropical','carnival')
modes=('item','classic','pure','time','free')
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':640,'height':360},device_scale_factor=1,service_workers='block')
    # Existing all-model visual/physics regressions operate on a fully collected save, not a cheat run.
    page.add_init_script("if(location.protocol==='http:' && !localStorage.getItem('roadfury8'))localStorage.setItem('roadfury8',JSON.stringify({cash:0,level:0,stage:0,vehicle:'sport',mounts:['hover','chair','fish','horse','banana','cart','broom','shuttle','sword','owl','toilet','eagle','dragon','carpet','bath']}))")
    # Simulate a mobile browser that cannot resolve Import Maps. Every existing
    # WebGL regression on this page must still start with real local Three.js.
    def without_import_map(route):
        response=route.fetch()
        html=re.sub(r'<script type="importmap">.*?</script>', '', response.text(), flags=re.S)
        route.fulfill(response=response, body=html)
    page.route(base+'/?qa=1', without_import_map)
    page.set_default_timeout(20000)
    errors=[]; bad=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' and ('Shader Error' in m.text or 'VALIDATE_STATUS' in m.text) else None)
    page.on('response',lambda r:bad.append(f'{r.status} {r.url}') if r.status>=400 and r.url.startswith(base+'/') else None)
    page.goto(base+'/?qa=1',wait_until='domcontentloaded',timeout=120000)
    page.wait_for_function('window.roadEngineReady === true && !!window.roadQA',timeout=120000)
    page.evaluate("""()=>{document.querySelector('#quality').value='low';document.querySelector('#quality').dispatchEvent(new Event('change'));document.querySelector('#raceDistance').value='3000';}""")
    assert [page.locator('#'+key).input_value() for key in ('musicVolume','engineVolume','effectsVolume')]==['65','65','80']
    assert not page.evaluate('roadQA.artAudit().preview'), 'garage must not allocate a second WebGL renderer on startup'
    assert page.locator('#skinPreview canvas').count()==0
    assert page.locator('#skinPicker img[loading=lazy][decoding=async]').count()==17
    assert page.locator('script[type=importmap]').count()==0
    print('PASS actual WebGL startup without Import Map; optional garage WebGL and portrait decoding deferred',flush=True)
    texture_urls=lambda: page.evaluate("performance.getEntriesByType('resource').map(e=>e.name).filter(n=>n.includes('/assets/textures/'))")
    optional=('coastal-asphalt','cyber-asphalt','jungle-soil')
    assert not any(key in url for key in optional for url in texture_urls()),texture_urls()
    def startup_sample():
        return page.evaluate("""()=>{const r=performance.getEntriesByType('resource'),n=performance.getEntriesByType('navigation')[0],m=performance.getEntriesByName('road-engine-ready')[0];return {readyMs:m.startTime,observedMs:performance.now(),resources:r.length,transferBytes:r.reduce((s,e)=>s+e.transferSize,0),navigationBytes:n.transferSize,cacheHits:r.filter(e=>e.transferSize===0&&e.decodedBodySize>0).length};}""")
    print('STARTUP p54 cold software Chromium',startup_sample(),flush=True)
    # Same browser context; navigate away instead of a forced reload. No Service Worker in QA.
    for sample in range(3):
        page.goto('about:blank')
        page.goto(base+'/?qa=1',wait_until='domcontentloaded',timeout=120000)
        page.wait_for_function('window.roadEngineReady === true && !!window.roadQA',timeout=120000)
        assert not any(key in url for key in optional for url in texture_urls()),texture_urls()
        print(f'STARTUP p54 warm {sample+1} software Chromium',startup_sample(),flush=True)
    page.evaluate("""()=>{document.querySelector('#quality').value='low';document.querySelector('#quality').dispatchEvent(new Event('change'));document.querySelector('#raceDistance').value='3000';}""")
    page.evaluate("document.querySelector('[data-scene=cyber]').click()")
    page.wait_for_function("roadQA.artAudit().textureStatus.cyberAsphalt && roadQA.artAudit().textureStatus.cyberHeight")
    assert not any('jungle-soil' in url for url in texture_urls()),texture_urls()
    page.evaluate("document.querySelector('[data-scene=rift]').click()")
    print('PASS per-world texture loading with unchanged source images',flush=True)
    # Actual world dialog navigation; draft browsing must not load/select a different world.
    for width,height in ((640,360),(844,390),(1440,900)):
        page.set_viewport_size({'width':width,'height':height})
        page.wait_for_function("roadViewport.width===%d"%width)
        assert page.locator('#start').is_visible() and not page.locator('#quickStart').is_visible()
        home_dir=Path(os.environ.get('RF_UI_EVIDENCE','artifacts/fun-revolution-i'));home_dir.mkdir(parents=True,exist_ok=True)
        page.screenshot(path=str(home_dir/f'home-desktop-{width}x{height}.png'),timeout=90000)
        geometry=page.evaluate("""()=>{const l=document.querySelector('.home-polish .menu-layout'),n=document.querySelector('.home-polish .play-nav'),s=document.querySelector('.home-polish'),o=document.querySelector('#overlay');return {sizes:[o,s,l,...l.children].map(e=>({class:e.className,client:[e.clientWidth,e.clientHeight],scroll:[e.scrollWidth,e.scrollHeight],row:getComputedStyle(e).gridRow})),fit:l.scrollHeight<=l.clientHeight+2&&[...l.children].every(p=>p.scrollHeight<=p.clientHeight+2),navBelow:n.offsetTop>=l.offsetTop+l.offsetHeight-1}}""")
        assert geometry['fit'] and geometry['navBelow'],(width,height,geometry)
        print('PASS desktop compact home',width,height,geometry,flush=True)
        page.locator('#worldOpen').click()
        d=page.locator('#worldDialog')
        d.locator('[data-category=journey]').click()
        d.locator('[data-world-draft=tropical]').click()
        assert d.get_attribute('data-draft')=='tropical'
        assert page.locator('[data-scene=rift]').get_attribute('aria-pressed')=='true'
        assert d.evaluate("e=>e.scrollHeight<=e.clientHeight+2 && e.offsetWidth>e.offsetHeight")
        assert d.locator('.world-draft-info').evaluate("e=>{const r=e.getBoundingClientRect();return [...e.querySelectorAll('h3,p,button')].every(n=>{const q=n.getBoundingClientRect();return q.top>=r.top-1 && q.bottom<=r.bottom+1})}"), 'world information clipped'
        assert d.locator('#worldConfirm').evaluate("e=>{const r=e.getBoundingClientRect(),d=e.closest('dialog').getBoundingClientRect();return r.top>=d.top && r.bottom<=d.bottom && r.bottom<=innerHeight}")
        world_dir=Path(os.environ.get('RF_UI_EVIDENCE','artifacts/fun-revolution-i'))
        world_dir.mkdir(parents=True,exist_ok=True)
        page.screenshot(path=str(world_dir/f'world-door-{width}x{height}.png'),timeout=90000)
        d.locator('#worldCancel').click()
        assert page.locator('[data-scene=rift]').get_attribute('aria-pressed')=='true'
    page.set_viewport_size({'width':640,'height':360})
    page.locator('#worldOpen').click()
    page.locator('#worldDialog [data-category=real]').click()
    page.locator('#worldDialog [data-world-draft=road]').click()
    page.locator('#worldConfirm').click()
    assert page.locator('[data-scene=road]').get_attribute('aria-pressed')=='true'
    page.evaluate("document.querySelector('[data-scene=rift]').click()")
    print('PASS actual world selector, three viewports, draft cancellation and committed map',flush=True)
    # Actual settings DOM and game engine. QA already prevents production storage writes.
    ux_evidence=Path(os.environ.get('RF_UI_EVIDENCE','artifacts/fun-revolution-i'))
    ux_evidence.mkdir(parents=True,exist_ok=True)
    # SwiftShader may still be reallocating buffers after three viewport sizes.
    # Keep the same live page and a real click; never force-click or skip the modal.
    page.wait_for_function("!document.querySelector('#worldDialog').open && roadViewport.width===640 && roadViewport.height===360",timeout=90000)
    page.locator('#wardrobeOpen').click(timeout=90000)
    page.locator('#wardrobe').wait_for(state='visible',timeout=90000)
    assert page.evaluate("document.querySelector('#wardrobe').open"), 'garage must actually open after world confirmation'
    page.locator('[data-view=upgrade]').click()
    assert page.locator('#engineLevel').inner_text()=='Lv.1 / 6'
    page.screenshot(path=str(ux_evidence/'engine-upgrade-640x360.png'))
    assert page.locator('#engineBalance').inner_text()=='持有奖金 $0 · 升级费用 $300',page.locator('#engineBalance').inner_text()
    assert page.locator('#upgrade').is_disabled() and '还需 $300' in page.locator('#engineStatus').inner_text()
    assert not page.locator('#garageFields').is_visible()
    assert page.locator('#upgrade').evaluate("e=>{const r=e.getBoundingClientRect(),d=e.closest('dialog').getBoundingClientRect();return r.top>=d.top && r.bottom<=d.bottom && r.bottom<=innerHeight}")
    page.screenshot(path=str(ux_evidence/'engine-upgrade-640x360.png'))
    page.locator('[data-view=vehicle]').click()
    page.locator('#wardrobeClose').click()
    page.evaluate("document.querySelector('#raceType').value='item';syncModeDescription()")
    page.locator('#modeDescription').scroll_into_view_if_needed()
    assert '随机道具' in page.locator('#modeDescription').inner_text()
    page.screenshot(path=str(ux_evidence/'ux-modes-640x360.png'))
    page.evaluate("document.querySelector('#advancedSettings').showModal()")
    page.locator('[data-settings-category=cheats]').click()
    assert page.locator('#secretHint').is_visible() and page.locator('#secretHint').inner_text()=='输入 frica 获得无限氮气与全座驾临时试驾（仅单人）'
    assert '正常模式' in page.locator('#secretStatus').inner_text()
    page.screenshot(path=str(ux_evidence/'ux-cheats-640x360.png'))
    page.locator('#secretInput').fill('NITRO999')
    page.locator('#secretApply').click()
    assert '未知指令' in page.locator('#secretStatus').inner_text()
    page.locator('#secretInput').fill('frica')
    page.locator('#secretApply').click()
    assert '无限氮气已启用' in page.locator('#secretStatus').inner_text()
    page.evaluate("document.querySelector('#advancedSettings').close();roadQA.start('road');roadQA.scenario({d:150,x:0,v:50,nitro:1,clearTraffic:true});roadQA.keys('w',true);roadQA.keys('shift',true);roadQA.step(12)")
    assert page.evaluate('roadQA.state().nitro')==100
    assert not page.locator('#secretInfinity').evaluate('e=>e.hidden')
    page.evaluate("document.querySelector('#advancedSettings').showModal();document.querySelector('[data-settings-category=cheats]').click()")
    page.locator('#secretInput').fill('NORMAL')
    page.locator('#secretApply').click()
    assert '仍不计奖励' in page.locator('#secretStatus').inner_text()
    page.evaluate("document.querySelector('#advancedSettings').close();roadQA.scenario({finish:true})")
    assert '娱乐局' in page.locator('#resultReason').inner_text()
    assert page.locator('#resultReward').inner_text()=='—'
    page.evaluate("roadQA.menu();roadQA.start('road');roadQA.scenario({d:150,x:0,v:50,nitro:50,clearTraffic:true});roadQA.keys('w',true);roadQA.keys('shift',true);roadQA.step(12)")
    assert page.evaluate('roadQA.state().nitro')<50
    page.evaluate("roadQA.menu();document.querySelector('[data-scene=rift]').click()")
    print('PASS actual settings commands, unlimited finite meter, sticky entertainment result, normal restart',flush=True)
    # Explicit existing values must win, including zero. Keep QA saves isolated.
    page.evaluate("localStorage.setItem('rf11settings',JSON.stringify({musicVolume:0,engineVolume:85,effectsVolume:45}))")
    page.goto(base+'/?qa=1',wait_until='domcontentloaded',timeout=120000)
    page.wait_for_function('window.roadEngineReady === true && !!window.roadQA',timeout=120000)
    assert [page.locator('#'+key).input_value() for key in ('musicVolume','engineVolume','effectsVolume')]==['0','85','45']
    page.evaluate("localStorage.removeItem('rf11settings')")
    page.goto(base+'/?qa=1',wait_until='domcontentloaded',timeout=120000)
    page.wait_for_function('window.roadEngineReady === true && !!window.roadQA',timeout=120000)
    page.evaluate("""()=>{document.querySelector('#quality').value='low';document.querySelector('#quality').dispatchEvent(new Event('change'));document.querySelector('#raceDistance').value='3000';}""")
    print('PASS default audio balance and explicit saved volume including zero',flush=True)
    # Opt-in native API lab: software WebGL actual draw/readback; WebGPU availability varies.
    assert not page.evaluate("document.querySelector('#gpuLabDialog').open")
    page.evaluate("document.querySelector('#gpuLabOpen').click()")
    page.locator('#gpuLabRun').click()
    page.wait_for_function("!document.querySelector('#gpuLabRun').disabled",timeout=90000)
    lab=page.locator('#gpuLabResult').inner_text()
    assert 'WEBGL2' in lab and 'measured' in lab and '像素验证通过' in lab and 'WEBGPU' in lab,lab
    assert page.locator('#gpuLabExport').is_enabled()
    page.locator('#gpuLabClose').click()
    assert page.evaluate('roadQA.diagnostic().capture.backend') in ('WebGL 1','WebGL 2')
    print('PASS isolated native GPU lab WebGL draw/readback and WebGPU capability result',flush=True)
    # Real render loop telemetry, not a manually stepped synthetic FPS measurement.
    assert page.evaluate('roadQA.diagnostic().capture.gpu.status')=='not-started'
    page.evaluate("document.querySelector('#frameLimit').value='30';document.querySelector('#frameLimit').dispatchEvent(new Event('change'));document.querySelector('#debugToggle').click();document.querySelector('#raceType').value='free';roadQA.start('road');roadQA.perfLive()")
    page.wait_for_function('roadQA.diagnostic().capture.frame.count>=3',timeout=60000)
    cap=page.evaluate('roadQA.diagnostic().capture')
    assert cap['config']['frameLimit']=='30' and cap['pacing']['requestedFps']==30 and cap['pacing']['draws']<=cap['pacing']['callbacks'],cap
    assert cap['frame']['fps']<=36,cap # software WebGL may be slower; do not require a minimum
    assert cap['schema']==2 and cap['totalIntervals']>=3 and cap['elapsedMs']>0 and cap['resourceTrend']['total']>=1,cap
    assert cap['enabled'] and cap['frame']['fps']>0 and cap['frame']['p95']>0 and cap['metrics']['drawCalls']['max']>0 and cap['drawingBuffer'][0]>0,cap
    assert cap['gpu']['status'] in ('unsupported','ready','measured','disjoint','unavailable'),cap
    if cap['gpu']['latestMs'] is not None: assert cap['gpu']['latestMs']>=0,cap
    page.evaluate("document.querySelector('#debugToggle').click();roadQA.menu();document.querySelector('#frameLimit').value='auto';document.querySelector('#frameLimit').dispatchEvent(new Event('change'));roadQA.step(1)")
    assert not page.evaluate('roadQA.diagnostic().capture.enabled') and not page.evaluate('roadQA.diagnostic().capture.gpu.pending')
    print('PASS actual render telemetry and nonblocking GPU capability fallback (software WebGL; not a hardware benchmark)',flush=True)
    # Actual optional post shader compile/render and resolution change, then restore low direct path.
    page.evaluate("""()=>{for(const [id,value] of Object.entries({resolutionScale:'1.25',renderPolicy:'fixed',postAA:'on',sharpenMode:'on'})){const e=document.getElementById(id);e.value=value;e.dispatchEvent(new Event('change'));}roadQA.perfLive();}""")
    page.wait_for_function("roadQA.diagnostic().capture.clarity.post && roadQA.diagnostic().capture.clarity.ratio===1.25")
    page.wait_for_timeout(800)
    clarity=page.evaluate('roadQA.diagnostic().capture')
    assert clarity['clarity']['antialias'] and clarity['clarity']['sharpen']>0 and clarity['drawingBuffer']==[800,450],clarity
    assert abs(clarity['clarity']['texel'][0]*800-1)<.001 and not errors and not bad,(clarity,errors,bad)
    page.evaluate("""()=>{for(const id of ['resolutionScale','postAA','sharpenMode','renderPolicy']){const e=document.getElementById(id);e.value=id==='renderPolicy'?'clarity':'auto';e.dispatchEvent(new Event('change'));}roadQA.step(1);}""")
    assert not page.evaluate('roadQA.diagnostic().capture.clarity.post')
    print('PASS actual clarity pass and resolution controls',flush=True)
    # High quality bloom uses a smaller internal mip chain, not a smaller scene.
    page.evaluate("""()=>{const e=document.querySelector('#quality');e.value='high';e.dispatchEvent(new Event('change'));roadQA.perfLive();}""")
    page.wait_for_timeout(800)
    lit=page.evaluate('roadQA.diagnostic().capture')
    assert lit['drawingBuffer']==[640,360] and lit['lighting']['bloomActive'],lit
    assert lit['lighting']['bloomInput']==[480,270] and lit['lighting']['bloomBright']==[240,135],lit
    assert lit['lighting']['pointSlots']==2 and lit['lighting']['pointSlotsVisible']<=2 and lit['lighting']['shadowEnabled'] and lit['lighting']['shadowBounds']==[45,55],lit
    assert not errors and not bad,(errors,bad)
    page.evaluate("""()=>{const e=document.querySelector('#quality');e.value='low';e.dispatchEvent(new Event('change'));roadQA.step(1);}""")
    lit=page.evaluate('roadQA.diagnostic().capture.lighting')
    assert not lit['bloomActive'] and not lit['shadowEnabled'] and lit['pointSlots']==1 and lit['pointSlotsVisible']<=1 and lit['boostCount']==24 and lit['portalCount']==96,lit
    print('PASS actual bloom target dimensions, light slot capacity and low quality path',flush=True)
    # Real Three.js instances and visual-only LOD; no hardware FPS claim.
    audit=page.evaluate('roadQA.diagnostic().rivalRendering')
    assert audit['actors']==20 and audit['instanceMeshes']==60 and audit['representedParts']==560 and audit['avoidedFineMeshSubmissions']==500 and audit['uniqueInstanceGeometries']==2 and audit['sharedPrimitiveGeometries']==4,audit
    near=page.evaluate("roadQA.rivalRenderProbe(0,'high')")
    mid=page.evaluate("roadQA.rivalRenderProbe(65,'high')")
    far=page.evaluate("roadQA.rivalRenderProbe(110,'high')")
    assert near['tier']==0 and all(near['fine']) and all(near['trim']),near
    assert mid['tier']==1 and not any(mid['fine']) and all(mid['trim']),mid
    assert far['tier']==2 and not any(far['fine']) and not any(far['trim']),far
    assert near['rider']==mid['rider']==far['rider'] and near['root']==far['root']
    action=page.evaluate("roadQA.rivalRenderProbe(110,'high',true)")
    assert action['tier']==0 and all(action['fine']) and all(action['trim']),action
    # Submit the instanced rival geometry through the live renderer as well.
    page.evaluate("document.querySelector('#raceType').value='item';syncModeDescription();document.querySelector('#debugToggle').click();roadQA.start('road',true);roadQA.perfLive()")
    page.wait_for_function("roadQA.diagnostic().capture.frame.count>=2 && roadQA.diagnostic().rivalRendering.tiers[0]>0",timeout=60000)
    assert not errors and not bad,(errors,bad)
    engine=page.evaluate('roadQA.diagnostic().engine')
    assert engine['warmup']['status'] in ('complete','fallback') and 1<=engine['warmup']['attempted']<=3 and engine['workBudget']['chunkMax'] in (1,2,4),engine
    page.evaluate("document.querySelector('#debugToggle').click();roadQA.menu();roadQA.step(1)")
    print('PASS shared rival geometry, instancing, LOD hysteresis and pre-countdown shader warmup',flush=True)
    # Actual Three.js fun mount models, bounded LOD, reuse and no-rival mode isolation.
    page.evaluate("document.querySelector('#raceType').value='item';syncModeDescription();roadQA.start('road',true)")
    fun=page.evaluate("roadQA.funRivalProbe(0,'high')")
    assert fun['cached']==5 and sorted(r['id'] for r in fun['rows'])==['broom','carpet','cart','duck','toilet'],fun
    assert sum(r['full'] for r in fun['rows'])==2 and all(r['full']!=r['simple'] and not r['shell'] and not r['wheels'] and r['riderAttached'] and 0<r['simpleMeshes']<r['fullMeshes'] for r in fun['rows']),fun
    model_ids={r['id']:(r['uuid'],r['simpleUuid']) for r in fun['rows']}
    assert all(r['finite'] and r['detailHidden'] and r['standing']==(r['id'] in ('cart','carpet')) and abs(r['riderY']-r['lift'])<.08 for r in fun['rows']),fun
    for mount in model_ids:
        recovery=page.evaluate('id=>roadQA.funRivalRecovery(id)',mount)
        assert recovery['detached'] and recovery['attached'] and not recovery['down'] and not recovery['shell'] and set(recovery['phases'])=={'fall','ground','rise','approach','brace','mount'},recovery
        assert recovery['standing']==(mount in ('cart','carpet')) and abs(recovery['riderY']-recovery['lift'])<.08,recovery
    print('PASS all five AI mount crash recovery phases and standing poses',flush=True)
    fun=page.evaluate("roadQA.funRivalProbe(0,'low')")
    assert sum(r['full'] for r in fun['rows'])==1,fun
    fun=page.evaluate("roadQA.funRivalProbe(120,'high')")
    assert all(r['simple'] and not r['full'] for r in fun['rows']),fun
    page.evaluate('roadQA.menu()')
    assert page.evaluate('roadQA.funRivalAudit()')=={'cached':5,'rows':[]}
    for _ in range(3):
        page.evaluate("document.querySelector('#raceType').value='item';syncModeDescription();roadQA.start('road',true)")
        again=page.evaluate("roadQA.funRivalProbe(0,'high')")
        assert again['cached']==5 and {r['id']:(r['uuid'],r['simpleUuid']) for r in again['rows']}==model_ids,again
        page.evaluate('roadQA.menu()')
        assert page.evaluate('roadQA.funRivalAudit()')=={'cached':5,'rows':[]}
    print('PASS three AI mount pool reuse cycles, identical model UUIDs',flush=True)
    page.evaluate("document.querySelector('#raceType').value='time';syncModeDescription();roadQA.start('road',true)")
    assert page.evaluate('roadQA.funRivalAudit()')['rows']==[]
    page.evaluate('roadQA.menu()')
    print('PASS solo rival creative mount grid, actual geometry, full-model budget and menu/time isolation',flush=True)
    # SURVIVAL: actual engine flag collision cache and transactional reward paths.
    page.evaluate("document.querySelector('#raceType').value='free';syncModeDescription();roadQA.start('tibet');roadQA.scenario({d:250,x:0,v:40,clearTraffic:true});roadQA.step(3)")
    flag=page.evaluate('roadQA.flagAudit()')
    assert flag['flags']>0 and flag['collisions']==0,flag
    page.evaluate("roadQA.menu();document.querySelector('#raceType').value='survival';syncModeDescription();roadQA.start('road');roadQA.survivalBonus()")
    start=page.evaluate('roadQA.survivalAudit()')
    assert start['coins']==100 and start['mode']=='survival',start
    safe=page.evaluate('roadQA.survivalProbe(0,10)')
    assert safe['last']==0 and not safe['caught'],safe
    chase=page.evaluate('roadQA.survivalProbe(30,10)')
    assert 9.9<chase['last']<10.1 and not chase['caught'],chase
    reset=page.evaluate('roadQA.survivalProbe(40,1,false)')
    assert reset['last']==0,reset
    caught=page.evaluate('roadQA.survivalProbe(41,15.1)')
    assert caught['caught'] and caught['finished'] and caught['coins']==0 and caught['cash']==start['cash'] and caught['stage']==start['stage'] and caught['progress']==start['progress'] and caught['history']==start['history'],caught
    page.evaluate('roadQA.step(45)')
    assert page.locator('#resultTitle').inner_text()=='你被抓住啦！' and page.locator('#resultReward').inner_text()=='0'
    page.evaluate("roadQA.menu();roadQA.start('road');roadQA.survivalBonus();roadQA.scenario({finish:true})")
    won=page.evaluate('roadQA.survivalAudit()')
    assert won['finished'] and not won['caught'] and won['cash']>start['cash']+100 and won['stage']==start['stage']+1,won
    page.evaluate("roadQA.menu();document.querySelector('#raceType').value='item';syncModeDescription();roadQA.start('road');roadQA.menu()")
    print('PASS noncollidable Tibet flags and survival protection, reset, elimination and deferred rewards',flush=True)
    # Exercise actual geometry/material creation for all legacy save IDs in QA.
    ids=page.locator('#skinPicker [data-outfit]').evaluate_all('(cards)=>cards.map(c=>c.dataset.outfit)')
    assert len(ids)==len(set(ids))==17
    for outfit in ids:
        audit=page.evaluate("""id=>{document.querySelector('[data-outfit="'+id+'"]').click();return roadQA.artAudit();}""",outfit)
        assert audit['finite'] and audit['meshes']>=3 and audit['triangles']>0, audit
        assert audit['showHead']['scale']==[1.14,1.12,1.14] and len(audit['showHead']['rotation'])==3,audit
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
    world_evidence=Path(os.environ.get('RF_UI_EVIDENCE','artifacts/fun-revolution-i'))
    world_evidence.mkdir(parents=True,exist_ok=True)
    def capture_render(path):
        result=page.evaluate('roadQA.renderEvidence()')
        image=result.pop('png')
        assert result['colors']>=16 and result['triangles']>100 and result['chunks']>0,result
        assert image.startswith('data:image/png;base64,')
        path.write_bytes(base64.b64decode(image.split(',',1)[1]))
        return result
    for m in maps:
        run(m,'free')
        if m in ('sakura','egypt','moon','giant','tropical','carnival'):
            page.evaluate("()=>{document.querySelector('#climateMode').value='day';roadQA.scenario({d:580,x:0,v:35,clearTraffic:true});roadQA.step(8)}")
            view=capture_render(world_evidence/('world-'+m+'.png'))
            assert view['map']==m and view['terrain']==m,view
            print('PASS actual new-world rendered frame',m,view,flush=True)
    for mode in modes[:-1]: run('road',mode)
    # PLAYABILITY FINAL: exercise real game loop, result UI, retry and mode isolation.
    # Controlled QA positions shorten the race; this is not a human difficulty test.
    # Exercise the actual previously failing path: a pending home child-close can
    # cross a programmatic race start, leaving More above the result layer.
    page.evaluate("""()=>{const d=document.querySelector('#homeMoreDialog');if(!d.open)d.showModal();} """)
    for race_mode in ('pure','classic','item','time'):
        page.evaluate("""mode=>{roadQA.menu();document.querySelector('#raceType').value=mode;document.querySelector('#raceDistance').value='3000';syncModeDescription();roadQA.start('road');roadQA.scenario({d:2050,x:0,v:40,clearTraffic:true,rivalD:2850});roadQA.step(4);}""",race_mode)
        assert not page.locator('#homeMoreDialog').is_visible(),race_mode
        ranked=race_mode!='time'
        assert page.locator('#racePulseHUD').is_visible()==ranked, race_mode
        if ranked: assert '最后1公里' in page.locator('#racePulseHUD').inner_text(),race_mode
        page.evaluate('roadQA.pause();roadQA.step(2)')
        assert not page.locator('#racePulseHUD').is_visible(),race_mode
        page.evaluate('roadQA.resume();roadQA.scenario({d:2999.8,x:0,v:40,clearTraffic:true});roadQA.step(2);roadQA.step(48)')
        state=page.evaluate('roadQA.state()')
        assert state['finite'] and state['finished'] and state['result'],(race_mode,state)
        assert not page.locator('#racePulseHUD').is_visible()
        if ranked:
            assert '末段' in page.locator('#resultReason').inner_text()
            assert '高速超车' in page.locator('#resultNote').inner_text()
        else: assert '不计排名' in page.locator('#resultReason').inner_text()
        saved=(state['cash'],state['stage'])
        page.evaluate('roadQA.step(8)')
        state=page.evaluate('roadQA.state()')
        assert (state['cash'],state['stage'])==saved,(race_mode,state)
        page.locator('#resultRetry').click()
        state=page.evaluate('roadQA.state()')
        assert state['running'] and not state['finished'] and state['d']==0 and not state['result'],state
        assert page.locator('#resultReplay').is_disabled()
        page.evaluate('roadQA.menu();roadQA.step(1)')
        assert not page.locator('#racePulseHUD').is_visible() and not errors and not bad,(race_mode,errors,bad)
        print(f'PASS player loop: {race_mode} finish, no duplicate reward, retry, menu',flush=True)
    # Race finish grace: controlled active race clock, real game settlement and UI.
    page.evaluate("roadQA.menu();document.querySelector('#raceType').value='classic';document.querySelector('#raceDistance').value='3000';roadQA.start('road');roadQA.scenario({d:2400,x:0,v:0,clearTraffic:true});roadQA.finishWindowProbe(100)")
    before=page.evaluate('roadQA.state()')
    assert before['firstFinishAt']==100 and not before['finished'],before
    # renderEvidence advances 12 real simulation frames (~0.2s); render before the exact boundary.
    page.evaluate('roadQA.finishWindowProbe(129.5);roadQA.renderEvidence()')
    assert not page.evaluate('roadQA.state().finished')
    assert '倒计时' in page.locator('#racePulseHUD').inner_text()
    page.screenshot(path=str(ux_evidence/'race-grace-countdown.png'))
    page.evaluate('roadQA.finishWindowProbe(129.99)')
    assert not page.evaluate('roadQA.state().finished')
    page.evaluate('roadQA.pause();roadQA.step(4)')
    assert not page.evaluate('roadQA.state().finished')
    page.evaluate('roadQA.resume();roadQA.finishWindowProbe(130);roadQA.step(48)')
    end=page.evaluate('roadQA.state()')
    assert end['finished'] and end['raceTimedOut'] and end['result'] and end['cash']==before['cash'] and end['stage']==before['stage'],end
    assert '未完赛' in page.locator('#resultTitle').inner_text()
    page.screenshot(path=str(ux_evidence/'race-grace-timeout.png'))
    page.locator('#resultRetry').click()
    assert page.evaluate('roadQA.state().firstFinishAt===null && !roadQA.state().raceTimedOut')
    page.evaluate("roadQA.start('road');roadQA.scenario({d:2400,x:0,v:0,clearTraffic:true});roadQA.finishWindowProbe(100);roadQA.finishWindowProbe(129);roadQA.scenario({finish:true});roadQA.step(48)")
    assert page.evaluate('roadQA.state().finished && !roadQA.state().raceTimedOut')
    page.evaluate('roadQA.menu()')
    print('PASS solo first-finish grace, pause, timeout without finish reward, restart and player finish',flush=True)
    # AIRBORNE: real game loop with controlled high-drop initial state, then a real gap.
    page.evaluate("roadQA.menu();document.querySelector('#raceType').value='free';syncModeDescription();roadQA.start('road');roadQA.scenario({d:250,x:0,v:65,clearTraffic:true,nitro:73});roadQA.landingProbe(12,-35);roadQA.keys('w',true)")
    landed=None
    for _ in range(100):
        state=page.evaluate('()=>{roadQA.step(1);return roadQA.state()}')
        if state['jumpY']==0:
            landed=state
            break
    assert landed and landed['lastLanding']>30 and not landed['down'] and landed['v']>55 and 73<=landed['nitro']<=100,landed
    page.evaluate("roadQA.scenario({d:939,x:0,v:65,shield:0});roadQA.keys('w',true);roadQA.step(4)")
    gap=page.evaluate('roadQA.state()')
    assert gap['down'] and gap['v']<20,gap
    print('PASS actual high-drop touchdown without crash or speed penalty; real bridge gap still crashes',landed['lastLanding'],landed['v'],flush=True)
    # FUN REVOLUTION III: actual shader/material/particle state through weather transitions.
    page.evaluate("roadQA.menu();document.querySelector('#raceType').value='free';document.querySelector('#climateMode').value='auto';syncModeDescription();roadQA.start('road');roadQA.scenario({d:150,x:0,v:30,clearTraffic:true})")
    weather=None
    for seed in range(100):
        candidate=page.evaluate("s=>roadQA.weatherProbe(s,150)",seed)
        if candidate['plan']['phases'][:3]==['storm','clearing','day']:
            weather=candidate
            break
    assert weather and weather['visible'] and weather['visual']['wet']==1,weather
    from pathlib import Path
    import os
    weather_evidence=Path(os.environ.get('RF_UI_EVIDENCE','artifacts/fun-revolution-i'))
    weather_evidence.mkdir(parents=True,exist_ok=True)
    page.evaluate('roadQA.step(1)')
    capture_render(weather_evidence/'weather-storm.png')
    clearing=page.evaluate("(d)=>roadQA.weatherProbe(null,d,6)",weather['plan']['starts'][1]+1)
    assert clearing['phase']=='clearing' and clearing['visual']['wet']>.5 and clearing['visual']['rain']<.15,clearing
    page.evaluate('roadQA.step(1)')
    capture_render(weather_evidence/'weather-clearing.png')
    clear=page.evaluate("(d)=>roadQA.weatherProbe(null,d,12)",weather['plan']['starts'][2]+1)
    assert clear['phase']=='day' and not clear['visible'] and clear['roughness']>weather['roughness'] and clear['visual']['wet']<.1,clear
    page.evaluate('roadQA.step(1)')
    capture_render(weather_evidence/'weather-sun.png')
    page.evaluate("document.querySelector('#climateMode').value='day';roadQA.menu()")
    print('PASS real climate storm / clearing / sunshine, rain fades and material dries',flush=True)
    # FUN REVOLUTION II: actual game loop, geometry and swept ground contact.
    page.evaluate("roadQA.menu();document.querySelector('#raceType').value='free';syncModeDescription();roadQA.start('road');roadQA.scenario({d:317,x:-3.9,v:60,clearTraffic:true});roadQA.keys('w',true);roadQA.step(6)")
    pad=page.evaluate('roadQA.padAudit()')
    state=page.evaluate('roadQA.state()')
    assert pad['kind']=='boost' and len(pad['used'])==1 and state['v']>72 and not state['down'] and pad['meshes']>0 and pad['collisions']==0,(pad,state)
    page.evaluate("roadQA.scenario({d:317,x:3.9,v:60,clearTraffic:true});roadQA.keys('w',true);roadQA.step(6)")
    slow=page.evaluate('roadQA.state()')
    pad=page.evaluate('roadQA.padAudit()')
    assert pad['kind']=='slow' and len(pad['used'])==2 and 40<slow['v']<46 and not slow['down'],(pad,slow)
    page.evaluate("roadQA.scenario({d:317,x:-3.9,v:60,clearTraffic:true});roadQA.keys('w',true);roadQA.step(6)")
    assert page.evaluate('roadQA.state().v')<65 and len(page.evaluate('roadQA.padAudit().used'))==2
    page.evaluate("roadQA.menu();document.querySelector('#raceType').value='time';syncModeDescription();roadQA.start('road');roadQA.scenario({d:317,x:-3.9,v:60,clearTraffic:true});roadQA.step(6)")
    assert page.evaluate('roadQA.padAudit().pads')==[]
    print('PASS real WebGL pad boost, slow, no repeat, no collision volumes and timed-mode isolation',state['v'],slow['v'],flush=True)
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
    for mount,posture in (('shuttle','cockpit'),('sword','standing'),('owl','hanging'),('duck','cockpit'),('dragon','cockpit'),('chair','cockpit'),('fish','standing'),('horse','cockpit'),('broom','cockpit'),('carpet','standing'),('toilet','cockpit'),('banana','cockpit'),('eagle','hanging'),('cart','standing'),('bath','cockpit')):
        page.evaluate("""id=>{const el=document.querySelector('#vehicleChoice');el.value=id;el.dispatchEvent(new Event('change'));}""",mount)
        audit=page.evaluate('roadQA.mountAudit()')
        assert audit['id']==mount and audit['posture']==posture and audit['custom'] and audit['finite'] and audit['meshes']>=8 and audit['triangles']>0 and not audit['shellVisible'] and not audit['wheelVisible'],audit
        page.evaluate("""()=>{document.querySelector('#raceType').value='free';roadQA.start('road');roadQA.scenario({d:250,x:0,v:25,clearTraffic:true});roadQA.step(4);}""")
        audit=page.evaluate('roadQA.mountAudit()')
        assert audit['riderY']>0 and audit['attached'] and audit['standingLegs']==(posture!='cockpit' or mount=='banana'),audit
        head=page.evaluate('roadQA.artAudit().showHead.rotation')
        assert all(abs(x)<=.31 for x in head),head
        page.emulate_media(reduced_motion='reduce')
        page.evaluate('roadQA.step(2)')
        assert page.evaluate('roadQA.artAudit().showHead.rotation')==[0,0,0]
        page.emulate_media(reduced_motion='no-preference')
        if mount in ('shuttle','duck','dragon','chair','owl','horse','broom','toilet','banana','eagle','cart','bath'):
            assert all(g is not None and g<.001 for g in audit['grips']),audit
        if mount in ('owl','duck','dragon','eagle'):
            assert len(audit['wings'])==2 and abs(sum(audit['wings']))<1e-6,audit
        if mount in ('dragon','fish'):
            assert len(audit['tails'])==1 and abs(audit['tails'][0])<=.341,audit
        if mount in ('banana','cart'):
            assert len(audit['rollers'])==(3 if mount=='banana' else 4) and any(abs(x)>.01 for x in audit['rollers']),audit
        if mount=='horse':
            assert len(audit['legs'])==4 and any(abs(x)>.01 for x in audit['legs']),audit
        assert audit['triangles']<18000,audit
        assert audit['spirit']=={'id':mount,'count':0,'visible':False,'finite':True},audit
        page.evaluate("roadQA.keys('w',true);roadQA.keys('shift',true);roadQA.step(8)")
        spirit=page.evaluate('roadQA.mountAudit().spirit')
        assert spirit=={'id':mount,'count':8,'visible':True,'finite':True},spirit
        page.emulate_media(reduced_motion='reduce')
        page.evaluate('roadQA.step(2)')
        assert not page.evaluate('roadQA.mountAudit().spirit.visible')
        page.emulate_media(reduced_motion='no-preference')
        page.evaluate("roadQA.keys('shift',false);roadQA.keys('w',false);roadQA.step(2)")
        assert not page.evaluate('roadQA.mountAudit().spirit.visible')
        page.evaluate("roadQA.keys('w',true);roadQA.keys('shift',true);roadQA.step(2);roadQA.pause();roadQA.step(2)")
        assert not page.evaluate('roadQA.mountAudit().spirit.visible')
        page.evaluate("roadQA.resume();roadQA.keys('w',false);roadQA.keys('shift',false)")
        page.evaluate("roadQA.scenario({crash:true});roadQA.step(3)")
        assert not page.evaluate('roadQA.mountAudit().spirit.visible')
        for _ in range(100):
            state=page.evaluate('()=>{roadQA.step(6);return roadQA.state()}')
            assert state['finite'],state
            if not state['down']: break
        assert not state['down'] and page.evaluate('roadQA.mountAudit().attached'),state
        page.evaluate('roadQA.menu()')
        print(f'PASS independent mount, movement, crash and return: {mount}',flush=True)
    page.evaluate("""()=>{const el=document.querySelector('#vehicleChoice');el.value='shuttle';el.dispatchEvent(new Event('change'));}""")
    assert not page.evaluate('roadQA.mountAudit().standingLegs')
    page.evaluate("""()=>{const el=document.querySelector('#vehicleChoice');el.value='sport';el.dispatchEvent(new Event('change'));}""")
    audit=page.evaluate('roadQA.mountAudit()')
    assert audit['shellVisible'] and audit['wheelVisible'] and audit['riderY']==0 and audit['spirit']['id'] is None,audit
    # Category filtering must never silently change the selected mount.
    page.evaluate("document.querySelector('#wardrobeOpen').click();document.querySelector('[data-view=vehicle]').click()")
    assert page.locator('#mountBrowser [data-mount-id]').count()==20
    assert page.locator('#vehicleChoice optgroup').count()==4
    page.evaluate('roadQA.garageTick(180)')
    page.wait_for_function("roadQA.mountThumbAudit().count===20 && [...document.querySelectorAll('#mountBrowser .mount-thumb')].every(i=>i.complete && i.naturalWidth===160 && i.naturalHeight===100)")
    thumb=page.evaluate('roadQA.mountThumbAudit()')
    assert thumb['count']==20 and not thumb['failed'] and thumb['bytes']<2400000 and thumb['selected']=='sport',thumb
    assert page.locator('#mountBrowser [aria-pressed=true][data-mount-id]').count()==1
    evidence=Path(os.environ.get('RF_UI_EVIDENCE','artifacts/fun-revolution-i'))
    evidence.mkdir(parents=True,exist_ok=True)
    page.screenshot(path=str(evidence/'garage-640x360.png'))
    print('PASS all 20 actual model thumbnail captures and bounded cache',thumb,flush=True)
    for category,count in [('mechanical',5),('pets',5),('magic',4),('comedy',6)]:
        page.locator(f'[data-mount-category={category}]').click()
        assert page.locator('#mountBrowser [data-mount-id]').count()==count
        assert page.locator('#vehicleChoice').input_value()=='sport'
    page.locator('[data-mount-category=pets]').click()
    page.locator('[data-mount-id=horse]').click()
    assert page.evaluate("roadQA.garageAudit().previewMount")=='horse'
    page.locator('#mountPurchase').click()
    assert page.locator('#vehicleChoice').input_value()=='horse' and page.evaluate('roadQA.mountAudit().id')=='horse'
    page.locator('[data-mount-category=magic]').click()
    page.locator('[data-mount-id=carpet]').click()
    assert page.evaluate("roadQA.garageAudit().previewMount")=='carpet'
    page.locator('#mountPurchase').click()
    assert page.locator('#vehicleChoice').input_value()=='carpet'
    page.locator('[data-mount-category=all]').click()
    page.locator('[data-mount-id=sport]').click()
    assert page.evaluate("roadQA.garageAudit().previewMount")=='sport'
    page.locator('#mountPurchase').click()
    assert page.evaluate('roadQA.mountThumbAudit().count')==20
    page.locator('#wardrobeClose').click()
    page.screenshot(path=str(evidence/'menu-640x360.png'))
    print('PASS 20 mounts partitioned into four category tabs, no selection side effect',flush=True)
    # Additional real mobile landscape layout; same live WebGL model pipeline.
    mobile=browser.new_page(viewport={'width':844,'height':390},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers='block',user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile Safari/604.1')
    try:
        mobile.add_init_script("if(location.protocol==='http:' && !localStorage.getItem('roadfury8'))localStorage.setItem('roadfury8',JSON.stringify({cash:300,level:0,stage:0}))")
        mobile.goto(base+'/?qa=1',wait_until='domcontentloaded',timeout=120000)
        mobile.wait_for_function('window.roadEngineReady === true && !!window.roadQA',timeout=120000)
        mobile.evaluate("document.querySelector('#quality').value='low';document.querySelector('#quality').dispatchEvent(new Event('change'))")
        assert mobile.locator('#start').evaluate("e=>e.offsetHeight>=44 && getComputedStyle(e,'::before').maskImage!=='none'")
        assert mobile.locator('#start').evaluate("e=>{const r=e.getBoundingClientRect(),p=e.closest('.setup-panel').getBoundingClientRect();return r.top>=p.top && r.bottom<=p.bottom && r.bottom<=innerHeight}")
        mobile.screenshot(path=str(evidence/'menu-mobile-844x390.png'))
        mobile.locator('[data-select-id="raceType"]').click()
        mobile.locator('#landscapeChoiceOptions button[data-value="survival"]').click()
        mobile.locator('#modeDescription').scroll_into_view_if_needed()
        assert '连续末位15秒' in mobile.locator('#modeDescription').inner_text()
        mobile.screenshot(path=str(evidence/'ux-modes-mobile-844x390.png'))
        mobile.locator('[data-select-id="raceType"]').click()
        mobile.locator('#landscapeChoiceOptions button[data-value="item"]').click()
        mobile.evaluate("document.querySelector('#advancedSettings').showModal()")
        mobile.locator('[data-settings-category=cheats]').click()
        assert mobile.locator('#secretHint').is_visible() and mobile.locator('#secretApply').is_visible()
        assert mobile.locator('#secretPanel').evaluate("e=>{const r=e.getBoundingClientRect(),d=e.closest('dialog').getBoundingClientRect();return r.left>=d.left && r.right<=d.right && r.top>=d.top && r.bottom<=d.bottom && r.bottom<=innerHeight}")
        mobile.screenshot(path=str(evidence/'ux-cheats-mobile-844x390.png'))
        assert mobile.locator('#secretInput').evaluate("e=>e.readOnly&&e.inputMode==='none'")
        mobile.locator('#secretInput').click()
        for char in 'frica': mobile.locator(f'[data-secret-key={char}]').click()
        # Check all 26 keys and every action without Playwright auto-scrolling.
        # The rotated portrait viewport uses the same logical landscape frame.
        for kw,kh in ((844,390),(640,360),(390,844)):
            mobile.set_viewport_size({'width':kw,'height':kh})
            mobile.wait_for_function("(v)=>roadViewport.width===Math.max(v[0],v[1]) && roadViewport.height===Math.min(v[0],v[1]) && roadViewport.rotated===(v[0]<v[1])",arg=[kw,kh])
            mobile.screenshot(path=str(ux_evidence/f'ux-secret-keyboard-{kw}x{kh}.png'),timeout=90000)
            kb=mobile.locator('#secretKeyboard').evaluate("""d=>{const r=d.getBoundingClientRect(),visible=e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>0&&b.top>=r.top-2&&b.bottom<=r.bottom+2&&b.left>=r.left-2&&b.right<=r.right+2};const buttons=[...d.querySelectorAll('button')];return {scroll:d.scrollTop,overflow:d.scrollHeight-d.clientHeight,wide:d.scrollWidth-d.clientWidth,keys:d.querySelectorAll('[data-secret-key]').length,buttons:buttons.length,all:buttons.every(e=>visible(e)&&e.offsetHeight>=44),output:visible(d.querySelector('#secretKeyboardValue')),frame:r.top>=-2&&r.left>=-2&&r.bottom<=innerHeight+2&&r.right<=innerWidth+2}}""")
            assert kb['scroll']==0 and kb['overflow']<=2 and kb['wide']<=2 and kb['keys']==26 and kb['buttons']==30 and kb['all'] and kb['output'] and kb['frame'],(kw,kh,kb)
        mobile.set_viewport_size({'width':844,'height':390})
        mobile.wait_for_function("roadViewport.width===844 && roadViewport.height===390 && !roadViewport.rotated")
        mobile.locator('#secretKeyConfirm').click()
        assert '无限氮气已启用' in mobile.locator('#secretStatus').inner_text()
        mobile.locator('#secretInput').click()
        for char in 'normal': mobile.locator(f'[data-secret-key={char}]').click()
        mobile.locator('#secretKeyConfirm').click()
        assert '已恢复正常模式' in mobile.locator('#secretStatus').inner_text()
        mobile.evaluate("document.querySelector('#advancedSettings').close()")
        print('PASS mobile inline mode help, dedicated cheats tab, visible hint and command toggle',flush=True)
        mobile.evaluate("document.querySelector('#wardrobeOpen').click();document.querySelector('[data-view=vehicle]').click();roadQA.garageTick(180)")
        mobile.wait_for_function("roadQA.mountThumbAudit().count===20 && [...document.querySelectorAll('#mountBrowser .mount-thumb')].every(i=>i.complete && i.naturalWidth===160)")
        assert mobile.locator('#mountBrowser').evaluate("e=>e.scrollWidth<=e.clientWidth+2")
        assert mobile.locator('#mountBrowser [data-mount-id]').first.evaluate("e=>{const r=e.getBoundingClientRect(),d=e.closest('dialog').getBoundingClientRect();return r.top>=d.top && r.bottom<=d.bottom && r.bottom<=innerHeight}")
        mobile.screenshot(path=str(evidence/'garage-mobile-844x390.png'))
        print('PASS mobile landscape action icons, 20 model thumbnails and no card overflow',flush=True)
        mobile.locator('[data-view=upgrade]').click()
        assert mobile.locator('#upgrade').is_enabled() and mobile.locator('#engineLevel').inner_text()=='Lv.1 / 6'
        assert mobile.locator('#upgrade').evaluate("e=>{const r=e.getBoundingClientRect(),d=e.closest('dialog').getBoundingClientRect();return r.top>=d.top && r.bottom<=d.bottom && r.bottom<=innerHeight}")
        mobile.screenshot(path=str(evidence/'engine-upgrade-mobile-ready.png'))
        mobile.locator('#upgrade').click()
        assert mobile.locator('#engineLevel').inner_text()=='Lv.2 / 6'
        assert mobile.locator('#engineTrack .filled').count()==2
        assert mobile.locator('#engineBalance').inner_text()=='持有奖金 $0 · 升级费用 $600'
        assert '强化成功' in mobile.locator('#engineStatus').inner_text() and mobile.locator('#upgrade').is_disabled()
        assert mobile.locator('#wardrobeLabel').inner_text()=='车库 · 强化 Lv.2'
        mobile.screenshot(path=str(evidence/'engine-upgrade-mobile-success.png'),animations='disabled')
        mobile.locator('[data-view=vehicle]').click()
        assert mobile.locator('#vehicleChoice').input_value()=='sport' and mobile.locator('#mountBrowser [data-mount-id]').count()==20
        mobile.locator('[data-view=upgrade]').click()
        assert mobile.locator('#upgrade').is_disabled() and mobile.locator('#engineLevel').inner_text()=='Lv.2 / 6'
        # Fresh seeded max-level save; QA purchases never write persistent state.
        assert mobile.evaluate("JSON.parse(localStorage.getItem('roadfury8')).level")==0
        mobile.evaluate("localStorage.setItem('roadfury8',JSON.stringify({cash:9999,level:5,stage:0}))")
        mobile.goto(base+'/?qa=1',wait_until='domcontentloaded',timeout=120000)
        mobile.wait_for_function('window.roadEngineReady === true && !!window.roadQA',timeout=120000)
        mobile.locator('#wardrobeOpen').click()
        mobile.locator('[data-view=upgrade]').click()
        assert mobile.locator('#engineLevel').inner_text()=='Lv.6 / 6'
        assert mobile.locator('#engineTrack .filled').count()==6
        assert mobile.locator('#upgrade').is_disabled() and 'MAX' in mobile.locator('#engineStatus').inner_text()
        assert '费用' not in mobile.locator('#engineBalance').inner_text()
        mobile.screenshot(path=str(evidence/'engine-upgrade-mobile-max.png'))
        print('PASS independent engine entry, exact deduction, six levels, disabled insufficient/max, QA storage isolation',flush=True)
    finally:
        mobile.close()
    # Showroom clones animate without mutating live race head/tail transforms.
    page.evaluate("document.querySelector('#wardrobeOpen').click();document.querySelector('[data-view=vehicle]').click()")
    assert page.evaluate('roadQA.artAudit().preview') and page.locator('#skinPreview canvas').count()==1
    page.evaluate("window.firstGarageCanvas=document.querySelector('#skinPreview canvas');document.querySelector('#wardrobeClose').click()")
    page.wait_for_function("roadQA.garageAudit().id===null")
    page.evaluate("document.querySelector('#wardrobeOpen').click()")
    assert page.evaluate("window.firstGarageCanvas===document.querySelector('#skinPreview canvas')")
    page.evaluate("document.querySelector('[data-view=vehicle]').click()")
    for mount in ('duck','dragon','owl','chair','fish','sword','shuttle','horse','broom','carpet','toilet','banana','eagle','cart','bath'):
        page.evaluate("""id=>{const el=document.querySelector('#vehicleChoice');el.value=id;el.dispatchEvent(new Event('change'));}""",mount)
        before=page.evaluate('roadQA.garageAudit()')
        head_before=page.evaluate('roadQA.artAudit()')
        page.evaluate('roadQA.garageTick(60)')
        after=page.evaluate('roadQA.garageAudit()')
        head_after=page.evaluate('roadQA.artAudit()')
        assert head_before['showHead']==head_after['showHead'] and head_after['previewHead']!=head_before['previewHead'],(head_before,head_after)
        assert after['id']==mount and after['finite'] and after['nodes']>=2 and after['time']>before['time'] and after['pixelRatio']<=1,after
        assert before['liveHead']==after['liveHead'] and before['liveTail']==after['liveTail'],(before,after)
        assert after['pose']!=before['pose'],(before,after)
        page.emulate_media(reduced_motion='reduce')
        page.evaluate('roadQA.garageTick(2)')
        quiet=page.evaluate('roadQA.garageAudit()')
        assert quiet['pose']=={'bob':0,'roll':0,'yaw':0,'headX':0,'headY':0,'headZ':0,'blink':1,'wing':0,'tail':0,'glow':1},quiet
        assert page.evaluate('roadQA.artAudit().previewHead')==[0,0,0]
        page.emulate_media(reduced_motion='no-preference')
        # A real pointer tap, not a direct reaction QA hook. Dragging never greets.
        page.evaluate('roadQA.garageTick(2)')
        host=page.locator('#skinPreview')
        bounds=host.bounding_box()
        x,y=bounds['x']+bounds['width']*.5,bounds['y']+bounds['height']*.5
        page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+25,y,steps=3);page.mouse.move(x,y,steps=3);page.mouse.up()
        assert not page.evaluate('roadQA.garageAudit().greeting')
        host.click()
        assert page.evaluate('roadQA.garageAudit().greeting')
        if mount=='toilet':
            # A real resize while the greeting is active must not recreate/reset the clone.
            prior=page.evaluate('roadQA.garageAudit()')
            original=host.evaluate("(el)=>{const h=el.clientHeight;el.style.maxHeight=Math.max(24,h-24)+'px';return h}")
            page.wait_for_function("h=>{const el=document.querySelector('#skinPreview'),canvas=el.querySelector('canvas');return el.clientHeight<h&&Math.abs(canvas.height-el.clientHeight*roadQA.garageAudit().pixelRatio)<=2}",arg=original)
            resized=page.evaluate('roadQA.garageAudit()')
            assert resized['greeting'] and resized['time']>=prior['time'] and resized['angle']==prior['angle'],(prior,resized)
            host.evaluate("(el)=>el.style.removeProperty('max-height')")
            page.wait_for_function("h=>{const el=document.querySelector('#skinPreview'),canvas=el.querySelector('canvas');return el.clientHeight>=h&&Math.abs(canvas.height-el.clientHeight*roadQA.garageAudit().pixelRatio)<=2}",arg=original)
        page.evaluate('roadQA.garageTick(12)')
        reaction=page.evaluate('roadQA.garageAudit()')
        assert reaction['greeting'] and reaction['finite'] and reaction['liveHead']==before['liveHead'] and reaction['liveTail']==before['liveTail'],reaction
        page.evaluate('roadQA.garageTick(48)')
        assert not page.evaluate('roadQA.garageAudit().greeting')
        page.emulate_media(reduced_motion='reduce')
        host.focus();host.press('Enter')
        assert page.evaluate('roadQA.garageAudit().greeting')
        page.evaluate('roadQA.garageTick(12)')
        still=page.evaluate('roadQA.garageAudit()')
        assert still['pose']==quiet['pose'],still
        page.evaluate('roadQA.garageTick(48)')
        assert not page.evaluate('roadQA.garageAudit().greeting')
        page.emulate_media(reduced_motion='no-preference')
        print(f'PASS showroom idle, greeting, drag, keyboard and reduced motion: {mount}',flush=True)
    page.evaluate("document.querySelector('[data-view=rider]').click()")
    assert page.evaluate('roadQA.garageAudit().id') is None
    page.evaluate("document.querySelector('[data-view=vehicle]').click();document.querySelector('#wardrobeClose').click()")
    page.wait_for_function('roadQA.garageAudit().id===null')
    page.evaluate("""()=>{const el=document.querySelector('#vehicleChoice');el.value='sport';el.dispatchEvent(new Event('change'));roadQA.menu();}""")
    d=page.evaluate('roadQA.diagnostic()')
    assert d['chunkCount']==0 and d['contextLost']==0 and not errors and not bad and not d['errors'], (d,errors,bad)
    print('PASS 12 worlds, 5 modes represented; menu cleanup; no page/resource errors',flush=True)
    # Repeated same-world real render/exit cycles, not a simulated device memory benchmark.
    for cycle in range(6):
        page.evaluate("""()=>{const t=document.querySelector('#raceType');t.value='free';syncModeDescription();roadQA.start('road');roadQA.scenario({d:240,x:0,v:25,clearTraffic:true});roadQA.perfLive();}""")
        page.wait_for_function('roadQA.diagnostic().chunkCount>0 && roadQA.diagnostic().drawCalls>0',timeout=60000)
        live=page.evaluate('roadQA.diagnostic()')
        page.evaluate('roadQA.menu()')
        page.wait_for_function('roadQA.diagnostic().chunkCount===0 && roadQA.diagnostic().performance.pendingChunks===0')
        clean=page.evaluate('roadQA.diagnostic()')
        assert clean['contextLost']==0 and not clean['errors'] and not errors and not bad,(clean,errors,bad)
        print('MEMORY p54 cycle',cycle+1,{'liveGeometries':live['geometries'],'menuGeometries':clean['geometries'],'liveTextures':live['textures'],'menuTextures':clean['textures'],'chunks':clean['chunkCount'],'pending':clean['performance']['pendingChunks']},flush=True)
    print('PASS six real rendering lifecycle cycles; zero leftover chunks and no context loss',flush=True)
    # Actual menu interaction, not a fabricated screenshot. Pause the short effect at its peak.
    for width,height in ((640,360),(844,390),(1440,900)):
        page.set_viewport_size({'width':width,'height':height})
        page.wait_for_function("roadViewport.width>0")
        page.evaluate("roadQA.menu();document.querySelector('#raceType').value='item';syncModeDescription()")
        chip=page.locator('[role=group][aria-label="难度"] [data-value="2"]')
        page.evaluate("""()=>{window.menuSoundResults=[];if(!window.originalMenuSound)window.originalMenuSound=window.roadMenuSound;window.roadMenuSound=k=>{const result=window.originalMenuSound(k);menuSoundResults.push({k,result});return result;};}""")
        chip.click()
        assert page.locator('#difficulty').input_value()=='2'
        assert page.evaluate("menuSoundResults.length===1 && menuSoundResults[0].k==='select'")
        # A screenshot of the actual animation state, without changing its CSS.
        chip.locator('.rf-menu-ink').evaluate("e=>e.getAnimations().forEach(a=>{a.pause();a.currentTime=130})")
        page.screenshot(path=str(ux_evidence/f'menu-feedback-{width}x{height}.png'))
        page.wait_for_function("!document.querySelector('.rf-menu-ink')")
        page.evaluate("document.querySelector('#effectsVolume').value='0';document.querySelector('#effectsVolume').dispatchEvent(new Event('input'))")
        chip.click()
        assert page.evaluate("menuSoundResults.at(-1).result===false")
        page.evaluate("document.querySelector('#effectsVolume').value='80';document.querySelector('#effectsVolume').dispatchEvent(new Event('input'))")
        page.emulate_media(reduced_motion='reduce')
        chip.focus();chip.press('Enter')
        assert chip.locator('.rf-menu-ink').count()==0
        page.emulate_media(reduced_motion='no-preference')
    page.evaluate("window.roadMenuSound=window.originalMenuSound;document.querySelector('#difficulty').value='1';syncModeDescription()")
    print('PASS actual home-menu feedback, effect volume zero, reduced motion and three viewport screenshots',flush=True)
    page.set_viewport_size({'width':640,'height':360})
    # Actual engine driving audit and screenshots, not a human win-rate test.
    for difficulty in (0,1,2):
        page.evaluate("""d=>{document.querySelector('#raceType').value='pure';document.querySelector('#difficulty').value=String(d);syncModeDescription();roadQA.start('road');roadQA.keys('w',true);roadQA.step(180)}""",difficulty)
        audit=page.evaluate('roadQA.rivalDrivingAudit()')
        assert audit['active'] and audit['difficulty']==difficulty and len(audit['drivers'])==20,audit
        assert all(0<=r['v']<=91 and 0<=r['nitro']<=100 and r['look']>0 and r['planned'] for r in audit['drivers']),audit
        page.evaluate('roadQA.renderEvidence()')
        page.screenshot(path=str(evidence/f'ai-difficulty-{difficulty}-640x360.png'))
        page.evaluate('roadQA.menu()')
    print('PASS live solo AI skill tiers, finite nitro, bounded speed and actual screenshots',flush=True)
    # MOBILE CONTROL II: actual shared scene streaming across a deterministic random portal.
    page.evaluate("""()=>{roadQA.menu();document.querySelector('#raceType').value='classic';document.querySelector('#raceDistance').value='6000';document.querySelector('#randomRifts').checked=true;syncModeDescription();roadQA.start('road');roadQA.scenario({d:1450,x:0,v:72,shield:30,clearTraffic:true});roadQA.portalFixture('jungle',2000);roadQA.keys('w',true)}""")
    page.evaluate("roadQA.step(20);roadQA.renderEvidence()")
    page.screenshot(path=str(ux_evidence/'flight-portal-before.png'),timeout=90000)
    audit=page.evaluate("""()=>{const samples=[];for(let i=0;i<600;i++){const d=roadQA.state().d,t=performance.now();roadQA.step(1);const ms=performance.now()-t,a=roadQA.portalAudit();if(d>1850&&d<2150)samples.push({d,ms,chunkMs:a.chunkMs,builds:a.builds});if(roadQA.state().d>2070&&a.last)break;}return {state:roadQA.state(),audit:roadQA.portalAudit(),samples}}""")
    assert audit['state']['mode']=='jungle' and audit['audit']['last']['reused']>=30 and audit['audit']['last']['missingCritical']==0,audit
    assert audit['samples'],audit
    print('PORTAL real Chromium manual frame CPU ms and chunk timing',audit['audit'],audit['samples'],flush=True)
    page.evaluate("roadQA.keys('w',false);roadQA.renderEvidence()")
    page.screenshot(path=str(ux_evidence/'flight-portal-after.png'),timeout=90000)
    # Actual natural flight on added solo crest; no change to manual jump or landing penalty.
    page.evaluate("""()=>{roadQA.menu();document.querySelector('#raceType').value='free';syncModeDescription();roadQA.start('road');const [c,w]=roadQA.flightHills()[2];roadQA.scenario({d:c-w-12,x:0,v:80,nitro:100,clearTraffic:true});roadQA.keys('w',true);roadQA.keys('shift',true)}""")
    flight=page.evaluate("""()=>{let peak=0,snap=false;for(let i=0;i<240;i++){roadQA.step(1);const s=roadQA.state();peak=Math.max(peak,s.jumpY);if(!snap&&s.jumpY>.6){snap=true;return {peak,state:s};}}return {peak,state:roadQA.state()}}""")
    assert flight['peak']>.6 and flight['state']['naturalFlights']>0 and not flight['state']['down'],flight
    page.evaluate("roadQA.renderEvidence()")
    page.screenshot(path=str(ux_evidence/'flight-added-crest.png'),timeout=90000)
    page.evaluate("roadQA.step(180);roadQA.keys('w',false);roadQA.keys('shift',false)")
    assert page.evaluate("roadQA.state().finite && !roadQA.state().down"),page.evaluate('roadQA.state()')
    page.evaluate("roadQA.menu()")
    print('PASS added solo crest actual driving and portal staged geometry reuse',flush=True)
    # LEGENDARY GARAGE I: actual game and real pointer input in native and logical landscape.
    for width,height in ((640,360),(844,390),(390,844)):
        page.set_viewport_size({'width':width,'height':height})
        page.evaluate("""()=>{document.querySelector('#controlMode').value='touch';document.querySelector('#controlMode').dispatchEvent(new Event('change'));document.querySelector('#raceType').value='classic';syncModeDescription();roadQA.start('road');roadQA.scenario({d:250,x:0,v:30,clearTraffic:true});roadQA.step(3);roadQA.renderEvidence()}""")
        page.wait_for_function("roadViewport.mobile && roadViewport.width>roadViewport.height")
        assert page.evaluate('roadViewport.rotated')==(width<height)
        # Shared mobile HUD: exercise real multi-touch on the rendered game via Chromium CDP.
        if width>=height:
            edge=(Path(__file__).resolve().parents[1]/'android/app/src/main/assets/edge-insets.js').read_text()
            page.evaluate(edge+f'({width},{height},36,0,0,0,36,42,14,12)')
            assert page.locator('#touch .top').evaluate('e=>e.offsetTop<=5'), 'gesture-only top inset must not push toolbar down'
            assert page.evaluate("document.documentElement.classList.contains('rf-native-edge')")
            hud=page.evaluate("""()=>{const h=document.querySelector('#hud'),r=document.querySelector('#right'),t=document.querySelector('#touch .top'),p=getComputedStyle(h);return {left:parseFloat(p.paddingLeft),right:parseFloat(p.paddingRight),rankRight:r.getBoundingClientRect().right,toolbarRight:t.getBoundingClientRect().right,viewport:innerWidth,rankCSS:getComputedStyle(r).right,toolbarCSS:getComputedStyle(t).right}}""")
            page.screenshot(path=str(ux_evidence/f'native-hud-symmetry-{width}x{height}.png'),timeout=90000)
            assert abs(hud['left']-hud['right'])<1 and abs(hud['rankRight']-hud['toolbarRight'])<1 and abs(hud['viewport']-hud['rankRight']-hud['left'])<2,hud
            print('PASS native HUD symmetry',width,height,hud,flush=True)
        page.evaluate("""()=>{const d=document.querySelector('#dangerHUD');d.style.display='block';d.dataset.level='urgent';d.dataset.lane='right';document.querySelector('#dangerTitle').textContent='注意危险！';document.querySelector('#dangerDetail').textContent='前方断桥 · 177m';document.querySelector('#dangerAction').textContent='右侧绕行 → · 减速'}""")
        assert page.evaluate("""()=>{const r=s=>document.querySelector(s).getBoundingClientRect(),a=r('#touch .top'),b=r('#right'),n=r('#nitroBtn'),j=r('#jumpBtn'),t=r('#attackBtn');const overlap=(a,b)=>Math.min(a.right,b.right)>Math.max(a.left,b.left)&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top);return !overlap(a,b)&&!overlap(n,j)&&!overlap(n,t)&&!overlap(t,j)&&document.querySelector('#nitroBtn').offsetWidth>=document.querySelector('#attackBtn').offsetWidth*1.35}""")
        # Geometry in the logical coordinate system, including rotated landscape.
        for hand in ('right','left'):
            for size in ('compact','standard','large'):
                page.evaluate("([hand,size])=>{for(const [id,value] of [['touchHand',hand],['touchSize',size]]){const e=document.getElementById(id);e.value=value;e.dispatchEvent(new Event('change'))}}",[hand,size])
                page.screenshot(path=str(ux_evidence/f'thumb-arc-{hand}-{size}-{width}x{height}.png'),timeout=90000)
                audit=page.evaluate("""hand=>{const pad=document.querySelector('#touch .actionPad'),n=document.querySelector('#nitroBtn'),j=document.querySelector('#jumpBtn'),r=document.querySelector('#rescueBtn'),a=document.querySelector('#attackBtn');const rect=e=>e.getBoundingClientRect(),overlap=(a,b)=>Math.min(a.right,b.right)>Math.max(a.left,b.left)+1&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1;const visible=[n,j,r,a].filter(e=>getComputedStyle(e).display!=='none');const boxes=visible.map(rect),inside=boxes.every(b=>b.left>=0&&b.top>=0&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1);return {inside,separate:boxes.every((b,i)=>boxes.slice(i+1).every(c=>!overlap(b,c))),boost:n.offsetWidth>=j.offsetWidth*1.35,rescue:r.offsetWidth>=40,rescueGap:r.offsetTop>a.offsetTop+a.offsetHeight-1,mirror:hand==='right'?a.offsetLeft<n.offsetLeft:a.offsetLeft>n.offsetLeft,primaryJump:Math.abs(j.offsetLeft+j.offsetWidth/2-n.offsetLeft-n.offsetWidth/2)<2&&j.offsetTop+j.offsetHeight<n.offsetTop,inward:(hand==='right'?pad.offsetLeft+pad.offsetWidth<=roadViewport.width-Math.max(18,parseFloat(getComputedStyle(document.body).getPropertyValue('--safe-r'))||0)-15:pad.offsetLeft>=Math.max(18,parseFloat(getComputedStyle(document.body).getPropertyValue('--safe-l'))||0)+15),joystick:!overlap(rect(pad),rect(document.querySelector('#joystickZone'))),attackVisible:visible.includes(a),bounds:visible.map(e=>({id:e.id,width:e.offsetWidth,height:e.offsetHeight,x:e.offsetLeft,y:e.offsetTop,rect:rect(e).toJSON()}))}}""",hand)
                assert all(audit[k] for k in ('inside','separate','boost','rescue','rescueGap','mirror','primaryJump','inward','joystick','attackVisible')),(width,height,hand,size,audit)
                print('PASS thumb arc',width,height,hand,size,audit,flush=True)
        page.evaluate("()=>{for(const [id,value] of [['touchHand','right'],['touchSize','standard']]){const e=document.getElementById(id);e.value=value;e.dispatchEvent(new Event('change'))}}")
        assert page.locator('#touch .top button:visible').count()==2
        assert page.locator('#touch [data-key=v]').is_visible()
        page.screenshot(path=str(ux_evidence/f'mobile-control-hud-{width}x{height}.png'),timeout=90000)
        page.evaluate("document.querySelector('#dangerHUD').style.display='none'")
        z=page.locator('#joystickZone').bounding_box()
        n=page.locator('#nitroBtn').bounding_box()
        x,y=z['x']+z['width']*.5,z['y']+z['height']*.5
        nx,ny=n['x']+n['width']/2,n['y']+n['height']/2
        cdp=page.context.new_cdp_session(page)
        p1={'x':x,'y':y,'id':1}
        p2={'x':nx,'y':ny,'id':2}
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[p1]})
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[p1,p2]})
        p1={**p1,**({'x':x+30} if width>=height else {'y':y+30})}
        cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[p1,p2]})
        assert page.evaluate("roadQA.touchAudit().joyX>0 && document.querySelector('#nitroBtn').classList.contains('active')")
        page.screenshot(path=str(ux_evidence/f'mobile-control-dual-touch-{width}x{height}.png'),timeout=90000)
        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        assert page.evaluate("roadQA.touchAudit().joyPointer===null && roadQA.touchAudit().joyX===0 && !document.querySelector('#nitroBtn').classList.contains('active')")
        cdp.detach()
        page.evaluate("document.getElementById('rf-native-edge-style')?.remove();document.documentElement.classList.remove('rf-native-edge')")
        print('PASS mobile floating steer plus nitro, safe-area simulation and actual WebGL screenshot',width,height,flush=True)
        page.locator('#touch [data-key=escape]').click(timeout=90000)
        d=page.locator('#racePause')
        assert d.is_visible() and page.evaluate('roadQA.state().paused')
        assert d.locator('.race-pause-body').evaluate("e=>getComputedStyle(e).gridTemplateColumns.split(' ').length===1")
        assert d.locator('#racePauseActions').evaluate("e=>getComputedStyle(e).gridTemplateColumns.split(' ').length===1")
        assert d.locator('#autoGasQuick').is_visible()
        before_gas=page.locator('#autoGas').is_checked()
        d.locator('#autoGasQuick').click()
        assert page.locator('#autoGas').is_checked()!=before_gas
        d.locator('#autoGasQuick').click()
        assert page.locator('#autoGas').is_checked()==before_gas
        page.screenshot(path=str(ux_evidence/f'ux-race-menu-{width}x{height}.png'))
        assert page.evaluate("history.state.rfMobileBack===true")
        page.evaluate("history.back()")
        page.wait_for_function("!document.querySelector('#racePause').open && !roadQA.state().paused")
        page.evaluate("history.back()")
        page.wait_for_function("document.querySelector('#racePause').open && roadQA.state().paused")
        before=page.evaluate('roadQA.state()')
        for action in ('exit','restart'):
            page.locator('#raceExit' if action=='exit' else '#raceRestart').click()
            assert d.get_attribute('data-confirm')==action
            assert d.locator('#raceConfirm').is_visible() and not d.locator('#racePauseActions').is_visible()
            assert d.evaluate("""e=>{const r=e.getBoundingClientRect(),c=e.querySelector('.race-pause-copy'),a=e.querySelector('#raceConfirm');return e.offsetWidth<=422&&e.scrollHeight<=e.clientHeight+2&&e.scrollWidth<=e.clientWidth+2&&getComputedStyle(e.querySelector('.race-pause-body')).gridTemplateColumns.split(' ').length===1&&a.offsetTop>=c.offsetTop+c.offsetHeight&&[...a.children].every(b=>b.offsetHeight>=44)&&r.left>=-2&&r.top>=-2&&r.right<=innerWidth+2&&r.bottom<=innerHeight+2}""")
            page.screenshot(path=str(ux_evidence/f'compact-confirm-{action}-{width}x{height}.png'),timeout=90000)
            page.locator('#raceConfirmCancel').click()
            assert d.locator('#racePauseActions').is_visible()
            assert page.evaluate('roadQA.state().paused && roadQA.state().running')
        after=page.evaluate('roadQA.state()')
        assert after['d']==before['d'] and after['cash']==before['cash'] and after['stage']==before['stage']
        page.locator('#raceExit').click()
        page.locator('#raceConfirmAccept').click(timeout=90000)
        page.wait_for_function("!roadQA.state().running && !document.querySelector('#racePause').open",timeout=90000)
        assert page.locator('#overlay').is_visible()
        assert not errors and not bad,(errors,bad)
        print('PASS actual compact confirmation and preserved progress',width,height,flush=True)
    # Actual engine uses the production arbitration in its physics step.
    page.set_viewport_size({'width':844,'height':390})
    for item_type in (0,1):
        page.evaluate("""t=>{roadQA.menu();document.querySelector('#raceType').value='classic';syncModeDescription();roadQA.start('road');roadQA.lootFixture(t);roadQA.pause()}""",item_type)
        before=page.evaluate('roadQA.lootAudit()')
        cash=page.evaluate('roadQA.state().cash')
        assert before['remaining']==1 and before['items'][0]['type']==item_type
        # Keep the physics paused while the relocated camera/road chunks settle.
        page.evaluate('roadQA.step(60)')
        page.evaluate('roadQA.renderEvidence()')
        assert page.evaluate('roadQA.diagnostic().performance.pendingChunks')==0
        assert page.evaluate('roadQA.lootAudit().remaining')==1
        page.screenshot(path=str(ux_evidence/f'shared-loot-{item_type}-before.png'),timeout=90000)
        page.evaluate('roadQA.resume();roadQA.step(30);roadQA.pause()')
        after=page.evaluate('roadQA.lootAudit()')
        assert after['remaining']==0 and after['last']['id']==1 and after['last']['type']==item_type,after
        assert page.evaluate('roadQA.state().cash')==cash
        assert (after['aiNitro']==1 and after['last']['gain']>0) if item_type==0 else (after['aiCoins']==1 and after['aiCash']==50),after
        page.evaluate('roadQA.renderEvidence()')
        page.screenshot(path=str(ux_evidence/f'shared-loot-{item_type}-after.png'),timeout=90000)
        page.evaluate('roadQA.menu()')
    page.evaluate("document.querySelector('#raceType').value='pure';syncModeDescription();roadQA.start('road');roadQA.step(12)")
    assert not page.evaluate('roadQA.lootAudit().active') and page.evaluate('roadQA.lootAudit().remaining')==0
    page.evaluate('roadQA.menu()')
    print('PASS actual shared nitro/coin, no player credit, pure isolation and screenshots',flush=True)
    # Actual selected mount profiles and first-boost moment, no unlocks in this stage.
    page.set_viewport_size({'width':844,'height':390})
    for mount in ('sport','shuttle','horse','toilet','broom','bath'):
        page.evaluate("""id=>{roadQA.menu();const el=document.querySelector('#vehicleChoice');el.value=id;el.dispatchEvent(new Event('change'));document.querySelector('#raceType').value='free';syncModeDescription()}""",mount)
        page.locator('#wardrobeOpen').click(timeout=90000)
        page.locator('[data-view=vehicle]').click(timeout=90000)
        assert '仅单机生效' in page.locator('#mountPerformance').inner_text()
        page.screenshot(path=str(ux_evidence/f'mount-personality-{mount}-garage.png'),timeout=90000)
        page.locator('#wardrobeClose').click()
        page.evaluate("roadQA.start('road');roadQA.scenario({d:220,x:0,v:35,nitro:100,clearTraffic:true});roadQA.keys('w',true);roadQA.keys('shift',true);roadQA.step(12)")
        audit=page.evaluate('roadQA.mountBalanceAudit()')
        assert audit['id']==mount and audit['stats']['id']==mount and sum(audit['stats']['delta'])==0 and audit['moment'],audit
        page.evaluate('roadQA.renderEvidence()')
        page.screenshot(path=str(ux_evidence/f'mount-personality-{mount}-boost.png'),timeout=90000)
        page.evaluate('roadQA.menu()')
    print('PASS actual mount selection, performance labels and boost moments',flush=True)
    # Dedicated fresh collection: actual persistent purchase, locked selection and trial rollback.
    collection=browser.new_page(viewport={'width':844,'height':390},device_scale_factor=1,service_workers='block')
    try:
        collection.add_init_script("if(location.protocol==='http:' && !localStorage.getItem('roadfury8'))localStorage.setItem('roadfury8',JSON.stringify({cash:1800,level:2,stage:7,vehicle:'sport',mounts:[],mountClaims:['owl']}))")
        collection.goto(base,wait_until='domcontentloaded',timeout=120000)
        collection.wait_for_function('window.roadEngineReady === true',timeout=120000)
        collection.locator('#wardrobeOpen').click(timeout=90000)
        collection.locator('[data-view=vehicle]').click()
        def assert_collection_layout():
            bounds=collection.evaluate("""()=>{const dialog=document.querySelector('#wardrobe'),stage=dialog.querySelector('.garage-stage'),panel=dialog.querySelector('.rc2-garage'),d=dialog.getBoundingClientRect(),s=stage.getBoundingClientRect();const visible=(el,b)=>{const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&r.top>=b.top-2&&r.bottom<=b.bottom+2&&r.left>=b.left-2&&r.right<=b.right+2};return {outer:dialog.scrollTop,header:visible(dialog.querySelector('.wardrobe-header'),d),tabs:visible(dialog.querySelector('.garage-tabs'),d),preview:visible(document.querySelector('#skinPreview'),s),stats:visible(document.querySelector('#mountPerformance'),s),purchase:document.querySelector('#mountPurchase').hidden||visible(document.querySelector('#mountPurchase'),s),stageScroll:stage.scrollTop,list:panel.scrollHeight>panel.clientHeight}}""")
            assert bounds['outer']==0 and bounds['header'] and bounds['tabs'] and bounds['preview'] and bounds['stats'] and bounds['purchase'] and bounds['stageScroll']==0 and bounds['list'],bounds
        assert collection.locator('#mountBrowser [data-locked=false]').count()==5
        collection.locator('[data-mount-id=eagle]').click()
        assert collection.locator('#mountPurchase').is_disabled()
        assert collection.evaluate("document.querySelector('#vehicleChoice').value==='sport'")
        collection.screenshot(path=str(ux_evidence/'ux-challenge-locked-844x390.png'))
        collection.locator('[data-mount-id=owl]').click()
        assert collection.locator('#mountPurchase').is_enabled()
        collection.screenshot(path=str(ux_evidence/'ux-challenge-claimable-844x390.png'))
        collection.locator('[data-mount-id=horse]').click()
        assert collection.locator('#vehicleChoice').input_value()=='sport'
        assert '1800 金币' in collection.locator('#mountPurchase').inner_text()
        collection.screenshot(path=str(ux_evidence/'collection-locked-844x390.png'),timeout=90000)
        assert_collection_layout()
        collection.locator('#mountPurchase').click()
        assert collection.locator('#vehicleChoice').input_value()=='horse'
        assert collection.evaluate("JSON.parse(localStorage.getItem('roadfury8')).cash")==0
        assert collection.evaluate("JSON.parse(localStorage.getItem('roadfury8')).mounts")==['horse']
        collection.locator('[data-mount-id=horse]').click()
        assert collection.locator('#mountPurchase').is_disabled()
        collection.screenshot(path=str(ux_evidence/'collection-owned-844x390.png'),timeout=90000)
        assert_collection_layout()
        collection.locator('#wardrobeClose').click()
        collection.evaluate("document.querySelector('#advancedSettings').showModal();document.querySelector('[data-settings-category=cheats]').click()")
        collection.locator('#secretInput').fill('frica')
        collection.locator('#secretApply').click()
        collection.evaluate("document.querySelector('#advancedSettings').close()")
        collection.locator('#wardrobeOpen').click(timeout=90000)
        collection.locator('[data-view=vehicle]').click()
        collection.locator('[data-mount-id=eagle]').click()
        assert collection.locator('#vehicleChoice').input_value()=='horse'
        collection.locator('#mountPurchase').click()
        assert collection.locator('#vehicleChoice').input_value()=='eagle'
        assert collection.evaluate("JSON.parse(localStorage.getItem('roadfury8')).vehicle")=='horse'
        collection.screenshot(path=str(ux_evidence/'collection-trial-844x390.png'),timeout=90000)
        assert_collection_layout()
        collection.locator('#wardrobeClose').click()
        collection.evaluate("document.querySelector('#advancedSettings').showModal();document.querySelector('[data-settings-category=cheats]').click()")
        collection.locator('#secretInput').fill('normal')
        collection.locator('#secretApply').click()
        assert collection.locator('#vehicleChoice').input_value()=='horse'
        collection.reload(wait_until='domcontentloaded',timeout=120000)
        collection.wait_for_function('window.roadEngineReady === true',timeout=120000)
        assert collection.locator('#vehicleChoice').input_value()=='horse'
        assert collection.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('roadfury8'));return s.cash===0&&s.level===2&&s.stage===7&&s.mounts.join(',')==='horse'})()")
        collection.locator('#wardrobeOpen').click()
        collection.locator('[data-view=vehicle]').click()
        collection.locator('[data-mount-id=owl]').click()
        collection.locator('#mountPurchase').click()
        assert collection.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('roadfury8'));return s.cash===0&&s.vehicle==='owl'&&s.mounts.includes('owl')&&!s.mountClaims})()")
        print('PASS real collection purchase, idempotence, trial isolation, pending claim and reload',flush=True)
    finally:
        collection.close()
    # REBIRTH experimental layout, isolated QA context; old visual gates above unchanged.
    drift=browser.new_page(viewport={'width':640,'height':360},device_scale_factor=1,service_workers='block')
    try:
        drift_errors=[]
        drift.on('pageerror',lambda e:drift_errors.append(str(e)))
        drift.goto(base+'/?qa=1&rebirth=1',wait_until='domcontentloaded',timeout=120000)
        drift.wait_for_function('window.roadEngineReady === true && !!window.roadQA',timeout=120000)
        evidence=Path(os.environ.get('RF_UI_EVIDENCE','artifacts/fun-revolution-i'))
        evidence.mkdir(parents=True,exist_ok=True)
        for m in ('road','jungle','cyber'):
            before=drift.evaluate("""m=>{roadQA.menu();document.getElementById('quality').value='low';document.getElementById('quality').dispatchEvent(new Event('change'));document.getElementById('raceType').value='time';roadQA.start(m);return roadQA.driftLayoutAudit(580,0,60)}""",m)
            assert not before['experimental'] and before['ghost'],before
            after=drift.evaluate("""m=>{roadQA.menu();document.getElementById('raceType').value='free';roadQA.start(m);roadQA.scenario({d:580,x:0,v:35,clearTraffic:true});roadQA.step(4);return roadQA.driftLayoutAudit(580,0,60)}""",m)
            assert after['experimental'] and not after['ghost'] and not after['reward'] and not after['rivals'],after
            assert after['id']==m and abs(after['position'][0]-after['center'])<1e-8 and abs(after['center']-before['center'])>.1,after
            assert abs(after['feedback']['bank']-max(-.09,min(.09,-after['curve']*19)))<1e-8,after
            assert drift.evaluate('roadQA.state().finite')
            view=drift.evaluate('roadQA.renderEvidence()')
            assert view['colors']>12 and view['triangles']>0,view.keys()
            (evidence/('rebirth-drift-'+m+'.png')).write_bytes(base64.b64decode(view['png'].split(',',1)[1]))
            # Real input and frame loop, isolated experimental race.
            sample=drift.evaluate("""()=>{let best=80;for(let d=80;d<230;d++)if(Math.abs(roadQA.driftLayoutAudit(d,0,70).curve)>Math.abs(roadQA.driftLayoutAudit(best,0,70).curve))best=d;const a=roadQA.driftLayoutAudit(best,0,70);roadQA.scenario({d:best,x:0,v:70,clearTraffic:true});const k=a.curve>0?'d':'a';roadQA.keys(k,true);roadQA.keys('w',true);roadQA.step(12);const entered=roadQA.driftAudit();roadQA.keys(k,false);roadQA.keys(k==='d'?'a':'d',true);roadQA.step(8);const counter=roadQA.driftAudit();roadQA.keys(k==='d'?'a':'d',false);roadQA.keys('w',false);roadQA.pause();const paused=roadQA.driftAudit();return {entered,counter,paused,state:roadQA.state()}}""")
            assert sample['entered']['phase'] in ('entry','slide') and abs(sample['entered']['slip'])>.025,sample
            assert abs(sample['counter']['slip'])<abs(sample['entered']['slip']) and sample['paused']['slip']==0 and sample['state']['finite'],sample
            drift.evaluate('roadQA.resume()')
            if m=='road':
                compare=drift.evaluate("""()=>{const snap=()=>{const s=roadQA.state();return JSON.stringify([s.d,s.x,s.v,s.cash,s.stage,s.nitro,localStorage.length,Object.entries(localStorage).sort()])};const old=snap(),opts={seed:17,style:'technical',difficulty:1,record:true};const a=roadQA.driftCompare(opts),{trace,...plain}=a,b=roadQA.driftCompare({...opts,record:false,replay:trace});return {result:plain,exact:JSON.stringify(plain)===JSON.stringify(b),unchanged:old===snap(),steps:trace.length}}""")
                assert compare['result']['completed'] and compare['result']['reward']==0 and compare['exact'] and compare['unchanged'] and compare['steps']>100,compare
                print('PASS REBIRTH deterministic QA compare/replay, no scene or save mutation',flush=True)
            # Previous map screenshots are retained; handling state tested separately.
            drift.evaluate('roadQA.menu()')
            assert not drift.evaluate('roadQA.driftLayoutAudit().experimental')
        # Sequential same-entity comparison; actual moving traffic and physics.
        outcomes={}
        for driver in ('straight','human','technical'):
            start=drift.evaluate("""driver=>{roadQA.menu();document.getElementById('raceType').value='free';document.getElementById('climateMode').value='day';document.getElementById('autoGas').checked=false;roadQA.start('cyber');roadQA.scenario({d:100,x:0,v:50,nitro:100,shield:0,clearTraffic:true});return roadQA.liveDriftStart({style:driver,seed:17,distance:100,withTraffic:true})}""",driver)
            assert not start['reward'] and not start['ghost'] and not start['finish'] and start['obstacle']['d']==139,start
            if driver=='human': drift.evaluate("roadQA.keys('w',true)")
            drift.evaluate('roadQA.step(75)')
            if driver=='human': drift.evaluate("roadQA.keys('w',false)")
            out=drift.evaluate('roadQA.liveDriftAudit()')
            assert out['cashUnchanged'] and out['stageUnchanged'] and not out['reward'] and out['command'],out
            outcomes[driver]=out
            frame=drift.evaluate('roadQA.driftFrameEvidence()')
            (evidence/('rebirth-live-'+driver+'-canvas.png')).write_bytes(base64.b64decode(frame.pop('png').split(',',1)[1]))
            drift.screenshot(path=str(evidence/('rebirth-live-'+driver+'.png')),timeout=90000)
            assert frame['unchanged'] and frame['colors']>12 and frame['lit']>.1,frame
        print('REBIRTH LIVE actual moving traffic encounter',outcomes,flush=True)
        assert outcomes['straight']['contacts']>0,outcomes
        assert outcomes['human']['contacts']==outcomes['straight']['contacts'] and abs(outcomes['human']['d']-outcomes['straight']['d'])<.1,outcomes
        assert outcomes['technical']['contacts']<=outcomes['straight']['contacts'],outcomes
        taken=drift.evaluate('roadQA.liveDriftTakeover()')
        assert taken['style']=='human' and taken['command'] is None,taken
        drift.evaluate('roadQA.menu()')
        assert drift.evaluate('roadQA.liveDriftAudit()===null')
        assert not drift_errors,drift_errors
        print('PASS REBIRTH experimental three-map render and legacy timed layout isolation',flush=True)
    finally:
        drift.close()
    touch=browser.new_page(viewport={'width':844,'height':390},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers='block',user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile Safari/604.1')
    try:
        touch.goto(base+'/?qa=1&rebirth=1',wait_until='domcontentloaded',timeout=120000)
        touch.wait_for_function('window.roadEngineReady === true && !!window.roadQA',timeout=120000)
        sign=touch.evaluate("""()=>{document.getElementById('quality').value='low';document.getElementById('quality').dispatchEvent(new Event('change'));document.getElementById('raceType').value='free';document.getElementById('climateMode').value='day';document.getElementById('autoGas').checked=true;roadQA.start('road');roadQA.scenario({d:97,x:0,v:70,nitro:100,clearTraffic:true});roadQA.step(2);return Math.sign(roadQA.driftLayoutAudit(97,0,70).curve)}""")
        z=touch.locator('#joystickZone').bounding_box();n=touch.locator('#nitroBtn').bounding_box()
        x,y=z['x']+z['width']/2,z['y']+z['height']/2
        p1={'x':x,'y':y,'id':1};p2={'x':n['x']+n['width']/2,'y':n['y']+n['height']/2,'id':2}
        cdp=touch.context.new_cdp_session(touch)
        try:
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[p1]})
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[p1,p2]})
            p1={**p1,'x':x+30*sign}
            cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[p1,p2]})
            assert touch.evaluate("roadQA.touchAudit().joyX!==0 && document.querySelector('#nitroBtn').classList.contains('active')")
            touch.evaluate('roadQA.step(12)')
            audit=touch.evaluate('roadQA.driftAudit()')
            assert audit['boost'] and abs(audit['slip'])>.025 and audit['phase'] in ('entry','slide'),audit
            evidence=Path(os.environ.get('RF_UI_EVIDENCE','artifacts/fun-revolution-i'))
            evidence.mkdir(parents=True,exist_ok=True)
            touch.screenshot(path=str(evidence/'rebirth-dual-drift-844x390.png'),timeout=90000)
            # PR61 screenshot was nearly black; capture both render paths at the same tick.
            dual_frames=[]
            for raw in (False,True):
                frame=touch.evaluate('raw=>roadQA.driftFrameEvidence(raw)',raw)
                (evidence/('rebirth-dual-drift-'+('raw' if raw else 'display')+'.png')).write_bytes(base64.b64decode(frame.pop('png').split(',',1)[1]))
                dual_frames.append(frame)
            print('REBIRTH dual visual audit',dual_frames,flush=True)
            assert all(f['unchanged'] and f['colors']>12 and f['lit']>.1 for f in dual_frames),dual_frames
        finally:
            cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            cdp.detach()
        assert touch.evaluate("roadQA.touchAudit().joyPointer===null && roadQA.touchAudit().joyX===0 && !document.querySelector('#nitroBtn').classList.contains('active')")
        touch.evaluate('roadQA.step(90)')
        assert touch.evaluate("roadQA.driftAudit().slip===0 && roadQA.driftAudit().phase==='grip'")
        for map_id,gap in (('road',940),('jungle',2780)):
            touch.evaluate("""m=>{roadQA.menu();document.getElementById('raceType').value='free';roadQA.start(m);roadQA.scenario({d:97,x:0,v:60,nitro:100,clearTraffic:true});const k=roadQA.driftLayoutAudit(97,0,60).curve>0?'d':'a';roadQA.keys(k,true);roadQA.keys('w',true);roadQA.step(12);roadQA.keys(' ',true);roadQA.step(2);roadQA.keys(' ',false);roadQA.keys(k,false);roadQA.keys('w',false)}""",map_id)
            assert touch.evaluate("roadQA.state().jumpY>0 && roadQA.driftAudit().slip===0")
            frame=touch.evaluate("roadQA.driftFrameEvidence()")
            (evidence/("rebirth-flight-"+map_id+".png")).write_bytes(base64.b64decode(frame.pop("png").split(",",1)[1]))
            assert frame["unchanged"] and frame["colors"]>12 and frame["lit"]>.1,frame
            touch.evaluate("""d=>{roadQA.scenario({d:d-1,x:0,v:65,shield:0});roadQA.keys('w',true);roadQA.step(4);roadQA.keys('w',false)}""",gap)
            assert touch.evaluate("roadQA.state().v===0 && roadQA.driftAudit().slip===0")
            frame=touch.evaluate("roadQA.driftFrameEvidence()")
            (evidence/("rebirth-gap-"+map_id+".png")).write_bytes(base64.b64decode(frame.pop("png").split(",",1)[1]))
            assert frame["unchanged"] and frame["colors"]>12 and frame["lit"]>.1,frame
            touch.evaluate('roadQA.rescue()')
            assert touch.evaluate("roadQA.driftAudit().slip===0 && roadQA.state().finite")
            touch.evaluate("roadQA.step(2)")
            frame=touch.evaluate("roadQA.driftFrameEvidence()")
            (evidence/("rebirth-rescue-"+map_id+".png")).write_bytes(base64.b64decode(frame.pop("png").split(",",1)[1]))
            assert frame["unchanged"] and frame["colors"]>12 and frame["lit"]>.1,frame
        touch.evaluate('roadQA.menu()')
        assert not touch.evaluate('roadQA.driftLayoutAudit().experimental')
        print('PASS REBIRTH mobile dual touch, boost, release, airborne, crossing and rescue drift state',flush=True)
    finally:
        touch.close()
    # Same-state draw-submission A/B. Neither physics nor quality changes.
    gpu=browser.new_page(viewport={'width':640,'height':360},device_scale_factor=1,service_workers='block')
    try:
        gpu.goto(base+'/?qa=1&rebirth=1',wait_until='domcontentloaded',timeout=120000)
        gpu.wait_for_function('window.roadEngineReady === true && !!window.roadQA',timeout=120000)
        evidence=Path(os.environ.get('RF_UI_EVIDENCE','artifacts/fun-revolution-i'))
        evidence.mkdir(parents=True,exist_ok=True)
        rows=[]
        for m in ('road','jungle','cyber'):
            for q in ('low','high'):
                gpu.evaluate("""([m,q])=>{roadQA.menu();const set=(id,v)=>{const e=document.getElementById(id);if(e.type==='checkbox')e.checked=v;else e.value=v;e.dispatchEvent(new Event('change'));};set('quality',q);set('resolutionScale',q==='low'?'0.75':'1.25');set('renderPolicy','fixed');set('smoothMode',false);set('raceType','free');set('climateMode','day');set('randomRifts',false);set('autoGas',false);set('cameraMode','chase');set('vehicleChoice','sport');document.querySelector('[data-outfit=classic]').click();roadQA.start(m);roadQA.scenario({d:240,x:0,v:0,clearTraffic:true});roadQA.step(4)}""",[m,q])
                # Real async texture readiness is part of same-scene comparability.
                # PR65's first road frame was cold (9 vs 11 GPU textures); both later
                # frames were pixel-identical. Wait without advancing simulation.
                gpu.wait_for_function('roadQA.gpuTextureAudit().ready',polling=100,timeout=60000)
                warm=gpu.evaluate('roadQA.gpuSectorFixedEvidence(false)')
                assert warm['textureAudit']['ready'] and warm['unchanged'],warm
                # A/B/A, same state, exact drawing buffer. Third frame verifies restoration.
                samples=[]
                for name,enabled in (('legacy',False),('batch',True),('restored',False)):
                    s=gpu.evaluate('enabled=>roadQA.gpuSectorFixedEvidence(enabled)',enabled)
                    (evidence/f'rebirth-gpu-{m}-{q}-{name}.png').write_bytes(base64.b64decode(s.pop('png').split(',',1)[1]))
                    samples.append(s)
                a,b,c=samples
                delta=sum(abs(x-y) for i,(x,y) in enumerate(zip(a['pixels'],b['pixels'])) if i%4!=3)/(64*36*3)
                restore=sum(abs(x-y) for i,(x,y) in enumerate(zip(a['pixels'],c['pixels'])) if i%4!=3)/(64*36*3)
                for s in samples: s.pop('pixels')
                assert all(s['unchanged'] and s['colors']>12 and s['lit']>.1 and s['pending']==0 for s in samples),samples
                assert a['state']==b['state']==c['state'] and a['drawingBuffer']==b['drawingBuffer']==c['drawingBuffer'] and a['chunks']==b['chunks']==c['chunks'],samples
                assert all(s['textureAudit']['ready'] for s in samples) and a['textureAudit']==b['textureAudit']==c['textureAudit'] and a['textures']==b['textures']==c['textures'],samples
                assert b['sector']['avoided']>0 and b['drawCalls']<a['drawCalls'] and b['triangles']<=a['triangles']*1.2, samples
                assert delta<=2 and restore<=2 and c['sector']['sectors']==0 and c['drawCalls']==a['drawCalls'],(delta,restore,samples)
                rows.append({'map':m,'quality':q,'before':a,'after':b,'restored':c,'pixelMAE':delta,'restoredMAE':restore})
                (evidence/'rebirth-gpu-fixed-ab.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf-8')
                legacy_pass=gpu.evaluate('roadQA.gpuPassEvidence()')
                gpu.evaluate('roadQA.gpuSectorFixedEvidence(true)')
                batch_pass=gpu.evaluate('roadQA.gpuPassEvidence()')
                for probe in (legacy_pass,batch_pass):
                    assert probe['unchanged'] and probe['calls']>0 and probe['triangles']>0 and all(p['calls']>=0 and p['triangles']>=0 and p['cpuMs']>=0 for p in probe['passes']),probe
                    assert sum(p['calls'] for p in probe['passes'] if not p['nested'])==probe['calls'],probe
                assert legacy_pass['state']==batch_pass['state'] and legacy_pass['drawingBuffer']==batch_pass['drawingBuffer'] and legacy_pass['post']==batch_pass['post'],(legacy_pass,batch_pass)
                rows[-1]['passProfile']={'legacy':legacy_pass,'batch':batch_pass}
                (evidence/'rebirth-gpu-fixed-ab.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf-8')
                # Return while batching is active, verify aggregates and chunks are both gone.
                gpu.evaluate('roadQA.menu()')
                clean=gpu.evaluate('({sector:roadQA.gpuSectorReport(),chunks:roadQA.diagnostic().chunkCount,pending:roadQA.diagnostic().performance.pendingChunks})')
                assert clean['sector']['sectors']==clean['sector']['attempted']==clean['chunks']==clean['pending']==0,clean
        (evidence/'rebirth-gpu-fixed-ab.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf-8')
        print('PASS GPU I fixed scene A/B/A draw calls, pixel comparison and cleanup',[(r['map'],r['quality'],r['before']['drawCalls'],r['after']['drawCalls'],r['pixelMAE']) for r in rows],flush=True)
    finally:
        gpu.close()
    browser.close()
