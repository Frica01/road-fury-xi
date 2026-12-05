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
    from soul_browser import exercise_soul
    exercise_soul(browser,base,Path(os.environ.get('RF_UI_EVIDENCE','artifacts/fun-revolution-i')))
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
    try:
        page.wait_for_function('window.roadEngineReady === true && !!window.roadQA',timeout=120000)
    except Exception:
        print('Engine startup page errors:',errors,flush=True)
        raise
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
    page.evaluate("window.qaLabClosed=false;document.querySelector('#gpuLabDialog').addEventListener('close',()=>{window.qaLabClosed=true},{once:true})")
    page.locator('#gpuLabClose').click()
    page.wait_for_function('window.qaLabClosed')
    assert not page.evaluate("document.querySelector('#homeMoreDialog').open"), 'hidden programmatic entry must not restore More'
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
    for race_mode in ('pure','classic','item','time'):
        page.evaluate("""mode=>{roadQA.menu();document.querySelector('#raceType').value=mode;document.querySelector('#raceDistance').value='3000';syncModeDescription();roadQA.start('road');roadQA.scenario({d:2050,x:0,v:40,clearTraffic:true,rivalD:2850});roadQA.step(4);}""",race_mode)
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
        assert not page.evaluate("document.querySelector('#homeMoreDialog').open"), 'stale home tools must not cover race results'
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
    # Manual QA steps update simulation but do not submit a render. Capture actual WebGL.
    def mount_frame(name):
        ux_evidence.mkdir(parents=True,exist_ok=True)
        result=page.evaluate('roadQA.renderEvidence(0)')
        assert result['colors']>=16 and result['triangles']>100 and result['chunks']>0,result
        (ux_evidence/name).write_bytes(base64.b64decode(result['png'].split(',',1)[1]))
    def mount_garage_frame(name):
        # Keep the actual frame even when a layout assertion fails.
        page.screenshot(path=str(ux_evidence/name),timeout=90000)
        if page.viewport_size=={'width':640,'height':360}:
            boxes=page.evaluate("""()=>{const stage=document.querySelector('.garage-stage'),s=stage.getBoundingClientRect(),preview=document.querySelector('#skinPreview'),stats=document.querySelector('#mountPerformance'),action=document.querySelector('#mountPurchase');const within=el=>{const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&r.top>=s.top-2&&r.bottom<=s.bottom+2&&r.left>=s.left-2&&r.right<=s.right+2};return {height:preview.getBoundingClientRect().height,preview:within(preview),stats:within(stats),purchase:action.hidden||within(action),actionHeight:action.getBoundingClientRect().height,scroll:stage.scrollTop,overflow:stage.scrollHeight-stage.clientHeight,layout:getComputedStyle(stage).display}}""")
            assert boxes['height']>=60 and boxes['preview'] and boxes['stats'] and boxes['purchase'] and boxes['actionHeight']>=44 and boxes['scroll']==0 and boxes['overflow']<=2,boxes
    # GRAPHICS I: true A/B/A render/readback on the same frozen high-quality scene.
    # Timings include PNG readback/encoding, not GPU time or hardware FPS.
    finish_report=[]
    old_climate=page.locator('#climateMode').input_value()
    page.evaluate("""()=>{const q=document.querySelector('#quality');q.value='high';q.dispatchEvent(new Event('change'));document.querySelector('#climateMode').value='day';document.querySelector('#raceType').value='free';}""")
    def finish_pair(label,garage=False):
        frames=[]
        for suffix,on in (('a-legacy',False),('b-hd',True),('a-restored',False)):
            out=page.evaluate("([on,garage])=>roadQA.materialEvidence(on,garage)",[on,garage])
            png=base64.b64decode(out.pop('png').split(',',1)[1])
            (ux_evidence/f'graphics-i-{label}-{suffix}.png').write_bytes(png)
            frames.append((png,out))
        a,b,a2=[v for _,v in frames]
        assert a['state']==b['state']==a2['state'] and a['pixels']==b['pixels']==a2['pixels'],(a,b,a2)
        assert a['calls']==b['calls']==a2['calls'] and a['triangles']==b['triangles']==a2['triangles'] and a['triangles']>100,(a,b,a2)
        assert a['chunks']==b['chunks']==a2['chunks'] and not a['materials']['enabled'] and b['materials']['enabled'] and not a2['materials']['enabled'],(a,b,a2)
        assert a['materials']['activeMaps']==a2['materials']['activeMaps']==0 and b['materials']['activeMaps']>0 and b['materials']['sharedTextures']<=6 and b['materials']['baseBytes']<=98304,(a,b,a2)
        assert a['materials']['registered']==b['materials']['registered']==a2['materials']['registered'],(a,b,a2)
        assert frames[0][0]!=frames[1][0],label
        finish_report.append({'case':label,'garage':garage,'legacy':a,'hd':b,'restored':a2})
        (ux_evidence/'graphics-i-material-report.json').write_text(json.dumps({'schema':1,'mode':'software-swiftshader','timing':'render plus PNG readback; not GPU or FPS','cases':finish_report},indent=2))
        print('PASS real fixed-frame material A/B/A',label,a['calls'],b['calls'],a['triangles'],b['triangles'],b['materials']['maps'],flush=True)
    for world,mount in (('road','sport'),('candy','duck'),('jungle','dragon'),('cyber','sword'),('tropical','carpet'),('ocean','fish'),('road','toilet')):
        page.evaluate("""([world,mount])=>{roadQA.menu();const el=document.querySelector('#vehicleChoice');el.value=mount;el.dispatchEvent(new Event('change'));roadQA.start(world);roadQA.scenario({d:250,x:0,v:25,clearTraffic:true});roadQA.step(4);}""",[world,mount])
        page.evaluate('roadQA.renderEvidence(0)')
        finish_pair(world+'-'+mount)
        if mount in ('carpet','toilet'):
            page.evaluate("roadQA.menu();document.querySelector('#wardrobeOpen').click();document.querySelector('[data-view=vehicle]').click();roadQA.garageTick(12)")
            finish_pair('garage-'+mount,True)
            page.locator('#wardrobeClose').click()
    page.evaluate("""climate=>{roadQA.menu();const q=document.querySelector('#quality');q.value='low';q.dispatchEvent(new Event('change'));document.querySelector('#climateMode').value=climate;}""",old_climate)
    assert not page.evaluate('roadQA.materialAudit().enabled') and page.evaluate('roadQA.materialAudit().activeMaps')==0
    print('PASS low quality restores original finish and all fixed material A/B/A pairs',flush=True)
    # GRAPHICS II: isolate lighting on the verified legacy-material baseline.
    # Keep the cumulative I A/B/A tests above intact; inspect a combined HD frame too.
    light_report=[]
    page.evaluate("""()=>{const q=document.querySelector('#quality');q.value='high';q.dispatchEvent(new Event('change'));document.querySelector('#raceType').value='free';}""")
    def light_pair(label,garage=False):
        frames=[]
        for suffix,on,hdmat in (('a-original',False,False),('b-light',True,False),('a-restored',False,False),('combined',True,True)):
            out=page.evaluate("([on,garage,hdmat])=>roadQA.lightEvidence(on,garage,hdmat)",[on,garage,hdmat])
            png=base64.b64decode(out.pop('png').split(',',1)[1])
            (ux_evidence/f'graphics-ii-{label}-{suffix}.png').write_bytes(png)
            frames.append((png,out))
        a,b,a2,combined=[v for _,v in frames]
        assert a['state']==b['state']==a2['state']==combined['state'] and a['pixels']==b['pixels']==a2['pixels']==combined['pixels'],(a,b,a2,combined)
        assert a['light']['rim']==a2['light']['rim']==0 and b['light']['rim']>0 and a['light']['hemi']==a2['light']['hemi'] and a['light']['garage']==a2['light']['garage'],(a,b,a2)
        assert a['light']['shadowSize']==b['light']['shadowSize']==a2['light']['shadowSize'] and a['light']['shadowBias']==b['light']['shadowBias'],(a,b)
        assert a['calls']==a2['calls'] and a['triangles']==a2['triangles'] and a['triangles']>100 and b['calls']<=a['calls']+1 and b['triangles']<=a['triangles']+32,(a,b,a2)
        assert not a['light']['contact']['visible'] and not a2['light']['contact']['visible'] and b['light']['contact']['finite'] and b['light']['contact']['textureBytes']<=4096,(a,b,a2)
        if not garage: assert b['light']['contact']['visible'],b
        assert not a['materials'] and not b['materials'] and not a2['materials'] and combined['materials']
        assert frames[0][0]!=frames[1][0],label
        light_report.append({'case':label,'legacy':a,'light':b,'restored':a2,'combined':combined})
        (ux_evidence/'graphics-ii-lighting-report.json').write_text(json.dumps({'schema':1,'backend':'SwiftShader software','timing':'render and PNG readback, not hardware FPS','cases':light_report},indent=2))
        print('PASS lighting A/B/A + combined',label,a['calls'],b['calls'],a['triangles'],b['triangles'],flush=True)
    for world,mount,weather in (('road','sport','day'),('jungle','duck','storm'),('cyber','owl','night')):
        page.evaluate("""([world,mount,weather])=>{roadQA.menu();document.querySelector('#climateMode').value=weather;const v=document.querySelector('#vehicleChoice');v.value=mount;v.dispatchEvent(new Event('change'));roadQA.start(world);roadQA.scenario({d:250,x:0,v:25,clearTraffic:true});roadQA.step(4);}""",[world,mount,weather])
        light_pair(world+'-'+mount+'-'+weather)
    page.evaluate("roadQA.menu();document.querySelector('#wardrobeOpen').click();document.querySelector('[data-view=vehicle]').click();roadQA.garageTick(12)")
    light_pair('garage-owl',True)
    page.locator('#wardrobeClose').click()
    page.evaluate("""()=>{roadQA.menu();document.querySelector('#climateMode').value='day';roadQA.start('road');roadQA.scenario({d:942,x:0,v:0,clearTraffic:true});roadQA.step(1);}""")
    assert not page.evaluate('roadQA.hdLightingAudit().contact.visible')
    page.evaluate("""()=>{roadQA.scenario({d:250,x:0,v:0,clearTraffic:true});roadQA.step(2);const q=document.querySelector('#quality');q.value='low';q.dispatchEvent(new Event('change'));roadQA.step(1);}""")
    assert not page.evaluate('roadQA.hdLightingAudit().contact.visible') and page.evaluate('roadQA.hdLightingAudit().rim')==0
    page.evaluate("""climate=>{roadQA.menu();document.querySelector('#climateMode').value=climate;}""",old_climate)
    print('PASS contact shadow gap and low quality guards',flush=True)

    # GRAPHICS III: same frozen camera and unchanged I/II presentation.
    # Hide only the new fine meshes for A/B/A; preserve legacy environment.
    fine_report=[]
    page.evaluate("""()=>{const q=document.querySelector('#quality');q.value='high';q.dispatchEvent(new Event('change'));document.querySelector('#climateMode').value='day';document.querySelector('#raceType').value='free';}""")
    for world in ('road','jungle','cyber','desert','sakura','carnival'):
        page.evaluate("""world=>{roadQA.menu();const v=document.querySelector('#vehicleChoice');v.value='sport';v.dispatchEvent(new Event('change'));roadQA.start(world);roadQA.scenario({d:240,x:0,v:25,clearTraffic:true});roadQA.step(5);}""",world)
        frames=[]
        for suffix,on in (('a-original',False),('b-detail',True),('a-restored',False)):
            out=page.evaluate("on=>roadQA.sceneryEvidence(on)",on)
            png=base64.b64decode(out.pop('png').split(',',1)[1])
            (ux_evidence/f'graphics-iii-{world}-{suffix}.png').write_bytes(png)
            frames.append((png,out))
        a,b,a2=[v for _,v in frames]
        assert a['state']==b['state']==a2['state'] and a['pixels']==b['pixels']==a2['pixels'] and a['chunks']==b['chunks']==a2['chunks'],(a,b,a2)
        assert a['detail']['visible']==a2['detail']['visible']==0 and 0<b['detail']['visible']<=9 and b['detail']['batches']==b['detail']['visible'],b
        assert b['detail']['finite'] and b['detail']['collisionEntries']==0 and all(x['visualOnly'] and x['triangles']<=320 for x in b['detail']['rows']),b
        assert a['calls']==a2['calls'] and a['triangles']==a2['triangles'] and a['triangles']>100,(a,b,a2)
        assert a['calls']<=b['calls']<=a['calls']+b['detail']['batches'] and a['triangles']<=b['triangles']<=a['triangles']+b['detail']['triangles'],(a,b)
        assert frames[0][0]!=frames[1][0],world
        fine_report.append({'case':world,'legacy':a,'detail':b,'restored':a2})
        (ux_evidence/'graphics-iii-scenery-report.json').write_text(json.dumps({'schema':1,'backend':'software','timing':'render and PNG readback, not GPU or FPS','cases':fine_report},indent=2))
        print('PASS fine scenery A/B/A',world,a['calls'],b['calls'],a['triangles'],b['triangles'],flush=True)
    page.evaluate("""()=>{roadQA.menu();roadQA.start('road');roadQA.scenario({d:942,x:5.5,v:0,clearTraffic:true});roadQA.step(8);}""")
    assert all(x['local']!=940 for x in page.evaluate('roadQA.fineSceneryAudit().rows'))
    page.evaluate("""()=>{const q=document.querySelector('#quality');q.value='low';q.dispatchEvent(new Event('change'));roadQA.step(1);}""")
    assert page.evaluate('roadQA.fineSceneryAudit().batches')==0
    page.evaluate("""climate=>{roadQA.menu();document.querySelector('#climateMode').value=climate;}""",old_climate)
    assert page.evaluate('roadQA.fineSceneryAudit().batches')==0
    print('PASS fine scenery gap, low-quality release and return-to-menu',flush=True)

    # GRAPHICS IV: fixed rear close-up camera (QA only); no gameplay camera or state edits.
    sculpt_report=[]
    page.evaluate("""()=>{const q=document.querySelector('#quality');q.value='high';q.dispatchEvent(new Event('change'));document.querySelector('#climateMode').value='day';document.querySelector('#raceType').value='free';}""")
    for mount in ('sport','cruiser','trike','hover','shuttle','cloud','sword','owl','duck','dragon','chair','fish','horse','broom','carpet','toilet','banana','eagle','cart','bath'):
        page.evaluate("""id=>{roadQA.menu();const el=document.querySelector('#vehicleChoice');el.value=id;el.dispatchEvent(new Event('change'));roadQA.start('road');roadQA.scenario({d:250,x:0,v:25,clearTraffic:true});roadQA.step(4);}""",mount)
        frames=[]
        for suffix,on in (('a-original',False),('b-sculpt',True),('a-restored',False)):
            out=page.evaluate("on=>roadQA.sculptEvidence(on)",on)
            png=base64.b64decode(out.pop('png').split(',',1)[1])
            (ux_evidence/f'graphics-iv-{mount}-{suffix}.png').write_bytes(png)
            frames.append((png,out))
        a,b,a2=[v for _,v in frames]
        assert a['state']==b['state']==a2['state'] and b['state'][3]==mount and a['pixels']==b['pixels']==a2['pixels'],(a,b,a2)
        assert a['detail']['count']==b['detail']['count']==2 and a['detail']['visible']==a2['detail']['visible']==0 and b['detail']['visible']==2,b
        assert b['detail']['triangles']==640 and all(x['finite'] and not x['castShadow'] for x in b['detail']['parts']),b
        assert a['calls']==a2['calls'] and a['triangles']==a2['triangles'] and a['triangles']>100 and a['calls']<=b['calls']<=a['calls']+2 and a['triangles']<=b['triangles']<=a['triangles']+640,(a,b,a2)
        assert frames[0][0]!=frames[1][0],mount
        sculpt_report.append({'case':mount,'legacy':a,'sculpt':b,'restored':a2})
        (ux_evidence/'graphics-iv-model-report.json').write_text(json.dumps({'schema':1,'backend':'software','camera':'QA rear closeup, not live gameplay camera','timing':'render/PNG readback, not GPU or FPS','cases':sculpt_report},indent=2))
        print('PASS model sculpture A/B/A',mount,a['calls'],b['calls'],a['triangles'],b['triangles'],flush=True)
    page.evaluate("""()=>{roadQA.menu();document.querySelector('#wardrobeOpen').click();document.querySelector('[data-view=vehicle]').click();roadQA.garageTick(12)}""")
    assert page.evaluate('roadQA.modelSculptAudit(true).visible')>0
    page.screenshot(path=str(ux_evidence/'graphics-iv-garage-bath.png'),timeout=90000)
    page.locator('#wardrobeClose').click()
    page.evaluate("""()=>{const q=document.querySelector('#quality');q.value='low';q.dispatchEvent(new Event('change'));}""")
    assert page.evaluate('roadQA.modelSculptAudit().visible')==0
    page.evaluate("""climate=>{roadQA.menu();document.querySelector('#climateMode').value=climate;}""",old_climate)
    print('PASS high-tier model layers and low-quality restoration',flush=True)

    # GRAPHICS V: render actual unchanged state with optional FX only toggled.
    # Dust is an explicit isolated particle fixture; rain/boost and impact use game paths.
    fx_report=[]
    def fx_pair(label):
        frames=[]
        for suffix,on in (('a-original',False),('b-fx',True),('a-restored',False)):
            out=page.evaluate("on=>roadQA.fxEvidence(on)",on)
            png=base64.b64decode(out.pop('png').split(',',1)[1])
            (ux_evidence/f'graphics-v-{label}-{suffix}.png').write_bytes(png)
            frames.append((png,out))
        a,b,a2=[v for _,v in frames]
        assert a['state']==b['state']==a2['state'] and a['pixels']==b['pixels']==a2['pixels'] and a['phase']==b['phase']==a2['phase'],(a,b,a2)
        assert a['calls']==b['calls']==a2['calls'] and a['triangles']==b['triangles']==a2['triangles'] and a['points']==b['points']==a2['points'],(a,b,a2)
        assert a['fx']['ground']['live']==b['fx']['ground']['live']==a2['fx']['ground']['live'] and b['fx']['ground']['live']<=96 and b['fx']['ground']['finite'],b
        assert not a['fx']['ground']['enhanced'] and b['fx']['ground']['enhanced'] and not a2['fx']['ground']['enhanced'],(a,b,a2)
        assert a['fx']['road']==a2['fx']['road'] and a['fx']['jungle']==a2['fx']['jungle'],(a,a2)
        assert frames[0][0]!=frames[1][0],label
        fx_report.append({'case':label,'legacy':a,'fx':b,'restored':a2})
        (ux_evidence/'graphics-v-fx-report.json').write_text(json.dumps({'schema':1,'backend':'software','timing':'render/PNG readback, not GPU or FPS','cases':fx_report},indent=2))
        print('PASS visual FX A/B/A',label,b['fx']['ground'],a['calls'],b['calls'],flush=True)
        return b
    page.evaluate("""()=>{const q=document.querySelector('#quality');q.value='high';q.dispatchEvent(new Event('change'));document.querySelector('#climateMode').value='storm';const v=document.querySelector('#vehicleChoice');v.value='sport';v.dispatchEvent(new Event('change'));document.querySelector('#raceType').value='free';roadQA.start('road');roadQA.scenario({d:250,x:0,v:35,nitro:100,clearTraffic:true});roadQA.keys('w',true);roadQA.step(24);}""")
    assert page.evaluate("roadQA.effectsAudit().ground.kinds.water||0")>0
    rain_fx=fx_pair('storm-spray')
    assert rain_fx['fx']['road']<rain_fx['fx']['wetBase']['road']
    page.evaluate("roadQA.keys('shift',true);roadQA.step(12)")
    boost_fx=fx_pair('storm-nitro')
    assert any(j['visible'] for j in boost_fx['fx']['jets'])
    page.screenshot(path=str(ux_evidence/'graphics-v-nitro-hud.png'),timeout=90000)
    page.evaluate("""()=>{roadQA.menu();document.querySelector('#climateMode').value='day';roadQA.start('road');roadQA.scenario({d:250,x:0,v:25,clearTraffic:true,shield:0});roadQA.step(4);roadQA.fxDustFixture();}""")
    assert page.evaluate("roadQA.effectsAudit().ground.kinds.dust||0")>0
    fx_pair('dust-fixture')
    page.evaluate("roadQA.scenario({crash:true});roadQA.step(1)")
    assert page.evaluate("roadQA.effectsAudit().ground.kinds.spark||0")>0
    fx_pair('collision-sparks')
    page.emulate_media(reduced_motion='reduce')
    page.evaluate("roadQA.step(1)")
    assert not page.evaluate('roadQA.effectsAudit().profile.enabled') and not page.evaluate('roadQA.effectsAudit().ground.enhanced')
    assert page.evaluate("roadQA.effectsAudit().ground.kinds.spark||0")==0
    page.emulate_media(reduced_motion='no-preference')
    page.evaluate("""()=>{const q=document.querySelector('#quality');q.value='low';q.dispatchEvent(new Event('change'));roadQA.step(1);}""")
    assert not page.evaluate('roadQA.effectsAudit().ground.enhanced')
    page.evaluate("""climate=>{roadQA.menu();document.querySelector('#climateMode').value=climate;}""",old_climate)
    assert page.evaluate('roadQA.effectsAudit().ground.live')==0
    print('PASS optional FX reduced-motion, low tier and menu pool cleanup',flush=True)

    # NEXT GEN I: same existing mesh nodes and transform, authored surface replacement.
    # The normal camera is untouched; close-up and garage are separate QA evidence.
    ng_report=[]
    def ng_pair(label,view):
        frames=[]
        for suffix,tier in (('a-original',0),('b-nextgen',2),('a-restored',0)):
            out=page.evaluate("args=>roadQA.nextGenEvidence(args[0],args[1])",[tier,view])
            png=base64.b64decode(out.pop('png').split(',',1)[1])
            (ux_evidence/f'nextgen-i-{label}-{suffix}.png').write_bytes(png)
            frames.append((png,out))
        a,b,a2=[v for _,v in frames]
        assert a['state']==b['state']==a2['state'] and a['pixels']==b['pixels']==a2['pixels'],(a,b,a2)
        assert a['calls']==b['calls']==a2['calls'] and a['triangles']==a2['triangles'],(a,b,a2)
        assert len(a['parts'])==len(b['parts'])==len(a2['parts'])>0 and all(x['finite'] for x in b['parts']),b
        assert all(x['tier']==0 for x in a['parts']+a2['parts']) and any(x['tier']>0 for x in b['parts']),b
        assert [x['transform'] for x in a['parts']]==[x['transform'] for x in b['parts']]==[x['transform'] for x in a2['parts']],b
        assert b['triangles']-a['triangles']<=16000 and frames[0][0]!=frames[1][0],(label,a,b)
        ng_report.append({'case':label,'view':view,'legacy':a,'nextgen':b,'restored':a2})
        (ux_evidence/'nextgen-i-report.json').write_text(json.dumps({'schema':1,'backend':'software','timing':'render and PNG readback, not GPU/FPS','cases':ng_report},indent=2))
        print('PASS nextgen surface A/B/A',label,a['calls'],b['calls'],a['triangles'],b['triangles'],flush=True)
        return b
    page.evaluate("""()=>{roadQA.menu();const q=document.querySelector('#quality');q.value='high';q.dispatchEvent(new Event('change'));document.querySelector('[data-outfit=classic]').click();document.querySelector('#climateMode').value='day';document.querySelector('#raceType').value='free';}""")
    for mount in ('sport','duck','dragon'):
        page.evaluate("""id=>{roadQA.menu();const el=document.querySelector('#vehicleChoice');el.value=id;el.dispatchEvent(new Event('change'));roadQA.start('road');roadQA.scenario({d:250,x:0,v:25,clearTraffic:true});roadQA.step(4);}""",mount)
        for view in ('normal','close'):
            b=ng_pair(mount+'-'+view,view)
            assert any(x['family']==mount and x['tier']>0 for x in b['parts']) and any(x['family']=='rider' and x['tier']>0 for x in b['parts']),b
        page.evaluate("""()=>{roadQA.menu();document.querySelector('#wardrobeOpen').click();document.querySelector('[data-view=vehicle]').click();roadQA.garageTick(12)}""")
        ng_pair(mount+'-garage','garage')
        page.locator('#wardrobeClose').click()
    page.evaluate("""()=>{document.querySelector('#wardrobeOpen').click();document.querySelector('[data-view=rider]').click();roadQA.garageTick(12)}""")
    ng_pair('classic-rider-garage','garage')
    page.locator('#wardrobeClose').click()
    for q in ('mid','low'):
        page.evaluate("""q=>{const el=document.querySelector('#quality');el.value=q;el.dispatchEvent(new Event('change'))}""",q)
        assert all(x['tier']==0 and x['triangles']==x['base'] for x in page.evaluate('roadQA.nextGenAudit()'))
    page.evaluate("""climate=>{roadQA.menu();document.querySelector('#climateMode').value=climate;}""",old_climate)
    print('PASS nextgen old meshes restored at medium/low; geometry owners preserved',flush=True)
    # NEXT GEN II: compare original and sculpted environment at the same actual frame.
    landscape_report=[]
    page.evaluate("""()=>{const q=document.querySelector('#quality');q.value='high';q.dispatchEvent(new Event('change'));document.querySelector('#climateMode').value='day';document.querySelector('#raceType').value='free';}""")
    for world in ('road','jungle','tibet','desert','lava','alien'):
        page.evaluate("""world=>{roadQA.menu();const v=document.querySelector('#vehicleChoice');v.value='sport';v.dispatchEvent(new Event('change'));roadQA.start(world);roadQA.scenario({d:250,x:0,v:25,clearTraffic:true});roadQA.step(5);}""",world)
        # Original chase comparison retained for Tibet even if subpixel changes are occluded.
        # The strict visible-change gate runs on a fixed closer inspection of the same meshes.
        chase=None
        if world=='tibet':
            chase=[]
            for suffix,on in (('a-original',False),('b-landscape',True),('a-restored',False)):
                out=page.evaluate("on=>roadQA.landscapeEvidence(on)",on)
                png=base64.b64decode(out.pop('png').split(',',1)[1])
                (ux_evidence/f'nextgen-ii-tibet-chase-{suffix}.png').write_bytes(png)
                chase.append((png,out))
            assert chase[0][0]==chase[2][0]
            assert chase[0][1]['state']==chase[1][1]['state']==chase[2][1]['state']
            assert chase[0][1]['camera']==chase[1][1]['camera']==chase[2][1]['camera']
        frames=[]
        for suffix,on in (('a-original',False),('b-landscape',True),('a-restored',False)):
            out=page.evaluate("args=>roadQA.landscapeEvidence(...args)",[on,world=='tibet'])
            png=base64.b64decode(out.pop('png').split(',',1)[1])
            (ux_evidence/f'nextgen-ii-{world}-{suffix}.png').write_bytes(png)
            frames.append((png,out))
        a,b,a2=[v for _,v in frames]
        assert a['state']==b['state']==a2['state'] and a['pixels']==b['pixels']==a2['pixels'] and a['chunks']==b['chunks']==a2['chunks'],(a,b,a2)
        assert a['batches']==b['batches']==a2['batches']>0 and a['changedTriangles']==b['changedTriangles']==a2['changedTriangles']>0,(a,b,a2)
        assert a['calls']==a2['calls'] and a['triangles']==a2['triangles'] and a['textures']==b['textures']==a2['textures'],(a,b,a2)
        # Same topology and mesh count; frustum culling may differ with the new silhouette.
        assert abs(b['calls']-a['calls'])<=b['batches'] and abs(b['triangles']-a['triangles'])<=b['changedTriangles'],(a,b)
        assert frames[0][0]!=frames[1][0],world
        assert frames[0][0]==frames[2][0] and a['camera']==b['camera']==a2['camera'],world
        landscape_report.append({'case':world,'legacy':a,'landscape':b,'restored':a2,'chaseChanged':None if chase is None else chase[0][0]!=chase[1][0]})
        (ux_evidence/'nextgen-ii-report.json').write_text(json.dumps({'schema':1,'backend':'software','timing':'render and PNG readback, not hardware FPS','cases':landscape_report},indent=2))
        print('PASS landscape replacement A/B/A',world,a['calls'],b['calls'],a['triangles'],b['triangles'],flush=True)
    page.evaluate("""climate=>{roadQA.menu();document.querySelector('#climateMode').value=climate;}""",old_climate)
    # NEXT GEN III: normal chase camera, unchanged world/vehicle/lighting pass count.
    grade_report=[]
    for world,mount,weather in (('road','sport','day'),('jungle','duck','storm'),('tibet','dragon','dawn'),('cyber','sport','night'),('desert','sport','dusk'),('alien','dragon','day')):
        page.evaluate("""([world,mount,weather])=>{roadQA.menu();const q=document.querySelector('#quality');q.value='high';q.dispatchEvent(new Event('change'));document.querySelector('#climateMode').value=weather;document.querySelector('#raceType').value='free';const v=document.querySelector('#vehicleChoice');v.value=mount;v.dispatchEvent(new Event('change'));roadQA.start(world);roadQA.scenario({d:250,x:0,v:25,clearTraffic:true});roadQA.step(5);}""",[world,mount,weather])
        label=world+'-'+mount+'-'+weather
        frames=[]
        for suffix,on in (('a-original',False),('b-grade',True),('a-restored',False)):
            out=page.evaluate("on=>roadQA.gradeEvidence(on)",on)
            png=base64.b64decode(out.pop('png').split(',',1)[1])
            (ux_evidence/f'nextgen-iii-{label}-{suffix}.png').write_bytes(png)
            frames.append((png,out))
        a,b,a2=[v for _,v in frames]
        assert a['state']==b['state']==a2['state'] and a['pixels']==b['pixels']==a2['pixels'] and a['chunks']==b['chunks']==a2['chunks'],(a,b,a2)
        for key in ('calls','triangles','textures'):
            assert a[key]==b[key]==a2[key],(key,a,b,a2)
        assert a['grade']==a2['grade'] and a['grade']['exposure']==b['grade']['exposure'],(a,b,a2)
        assert not a['grade']['materials']['enabled'] and b['grade']['materials']['enabled'] and a['grade']['materials']['values']!=b['grade']['materials']['values'],(a,b)
        if weather in ('storm','night'): assert a['grade']['fog']==b['grade']['fog'],(a,b)
        assert frames[0][0]!=frames[1][0],label
        grade_report.append({'case':label,'legacy':a,'grade':b,'restored':a2})
        (ux_evidence/'nextgen-iii-report.json').write_text(json.dumps({'schema':1,'backend':'software','timing':'render and PNG readback, not hardware FPS','cases':grade_report},indent=2))
        print('PASS nextgen grade A/B/A',label,a['calls'],b['calls'],a['triangles'],b['triangles'],flush=True)
    for q in ('mid','low'):
        page.evaluate("""q=>{const el=document.querySelector('#quality');el.value=q;el.dispatchEvent(new Event('change'));roadQA.step(1)}""",q)
        assert not page.evaluate('roadQA.nextGenGradeAudit().materials.enabled')
    page.evaluate("""climate=>{roadQA.menu();document.querySelector('#climateMode').value=climate;}""",old_climate)
    print('PASS nextgen grade low/mid restoration',flush=True)
    comedy=('chair','fish','toilet','cart','bath')
    # All existing mounts must switch safely, including resetting wheels when switching back.
    for mount in ('sport','cruiser','cloud','hover','trike','sport'):
        info=page.evaluate("""id=>{const el=document.querySelector('#vehicleChoice');el.value=id;el.dispatchEvent(new Event('change'));return roadQA.diagnostic().mount;}""",mount)
        assert info=={'id':mount,'posture':'seated','recovery':'righting'},info
    for mount,posture in (('cloud','seated'),('shuttle','cockpit'),('sword','standing'),('owl','hanging'),('duck','cockpit'),('dragon','cockpit'),('chair','cockpit'),('fish','standing'),('horse','cockpit'),('broom','cockpit'),('carpet','standing'),('toilet','cockpit'),('banana','cockpit'),('eagle','hanging'),('cart','standing'),('bath','cockpit')):
        page.evaluate("""id=>{const el=document.querySelector('#vehicleChoice');el.value=id;el.dispatchEvent(new Event('change'));}""",mount)
        audit=page.evaluate('roadQA.mountAudit()')
        assert audit['id']==mount and audit['posture']==posture and audit['custom'] and audit['finite'] and audit['meshes']>=8 and audit['triangles']>0 and not audit['shellVisible'] and not audit['wheelVisible'],audit
        page.evaluate("""()=>{document.querySelector('#raceType').value='free';roadQA.start('road');roadQA.scenario({d:250,x:0,v:25,clearTraffic:true});roadQA.step(4);}""")
        audit=page.evaluate('roadQA.mountAudit()')
        assert audit['riderY']>0 and audit['attached'] and audit['standingLegs']==(posture in ('standing','hanging') or mount=='banana'),audit
        head=page.evaluate('roadQA.artAudit().showHead.rotation')
        assert all(abs(x)<=.31 for x in head),head
        page.emulate_media(reduced_motion='reduce')
        page.evaluate('roadQA.step(2)')
        assert page.evaluate('roadQA.artAudit().showHead.rotation')==[0,0,0]
        page.emulate_media(reduced_motion='no-preference')
        if mount in ('cloud','shuttle','duck','dragon','chair','owl','horse','broom','toilet','banana','eagle','cart','bath'):
            assert all(g is not None and g<.001 for g in audit['grips']),audit
        if mount in ('owl','duck','dragon','eagle','fish'):
            assert len(audit['wings'])==2 and abs(sum(audit['wings']))<1e-6,audit
        if mount in ('dragon','fish'):
            assert len(audit['tails'])==1 and abs(audit['tails'][0])<=.341,audit
        if mount in ('banana','cart'):
            assert len(audit['rollers'])==(3 if mount=='banana' else 4) and any(abs(x)>.01 for x in audit['rollers']),audit
        if mount in ('duck','horse','dragon'):
            assert len(audit['legs'])==(2 if mount=='duck' else 4) and len(audit['strideFeet'])==len(audit['legs']) and not audit['nativeJets'],audit
            assert all(0.05<=p[1]<=.36 for p in audit['strideFeet']),audit
        if mount=='banana':
            assert len(audit['pedalError'])==2 and max(audit['pedalError'])<.002 and not audit['nativeJets'],audit
        if mount in ('cloud','sword','owl','eagle','broom','carpet'):
            assert not audit['nativeJets'],audit
            if mount=='carpet': assert len(audit['cloth'])==7 and any(abs(p[1])>.001 for p in audit['cloth']),audit
            ux_evidence.mkdir(parents=True,exist_ok=True)
            mount_frame(f'mount-revolution-ii-{mount}-rear-a.png')
            page.evaluate('roadQA.step(5)')
            second=page.evaluate('roadQA.mountAudit()')
            if mount=='carpet': assert second['cloth']!=audit['cloth'],second
            if mount in ('owl','eagle'): assert second['wings']!=audit['wings'],second
            mount_frame(f'mount-revolution-ii-{mount}-rear-b.png')
        if mount in ('duck','banana','horse','dragon'):
            ux_evidence.mkdir(parents=True,exist_ok=True)
            mount_frame(f'mount-revolution-i-{mount}-rear-a.png')
            page.evaluate('roadQA.step(5)')
            second=page.evaluate('roadQA.mountAudit()')
            if mount=='banana': assert max(second['pedalError'])<.002,second
            else: assert second['strideFeet']!=audit['strideFeet'],second
            mount_frame(f'mount-revolution-i-{mount}-rear-b.png')
        if mount in comedy:
            assert not audit['nativeJets'],audit
            if mount=='chair': assert len(audit['rollers'])==5 and any(abs(x)>.01 for x in audit['rollers']),audit
            else: assert len(audit['tails'])==1,audit
            mount_frame(f'mount-revolution-iii-{mount}-rear-a.png')
            page.evaluate('roadQA.step(5)')
            second=page.evaluate('roadQA.mountAudit()')
            if mount=='chair': assert second['rollers']!=audit['rollers'],second
            else: assert second['tails']!=audit['tails'],second
            mount_frame(f'mount-revolution-iii-{mount}-rear-b.png')
        assert audit['triangles']<18000,audit
        assert audit['spirit']=={'id':mount,'count':0,'visible':False,'finite':True},audit
        page.evaluate("roadQA.keys('w',true);roadQA.keys('shift',true);roadQA.step(8)")
        if mount in ('duck','banana','horse','dragon'):
            mount_frame(f'mount-revolution-i-{mount}-boost.png')
        if mount in ('cloud','sword','owl','eagle','broom','carpet'):
            mount_frame(f'mount-revolution-ii-{mount}-boost.png')
        if mount in comedy:
            mount_frame(f'mount-revolution-iii-{mount}-boost.png')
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
        if mount in ('duck','banana','horse','dragon'):
            page.evaluate("document.querySelector('#wardrobeOpen').click();document.querySelector('[data-view=vehicle]').click();roadQA.garageTick(12)")
            mount_garage_frame(f'mount-revolution-i-{mount}-garage.png')
            page.locator('#wardrobeClose').click()
        if mount in ('cloud','sword','owl','eagle','broom','carpet'):
            page.evaluate("document.querySelector('#wardrobeOpen').click();document.querySelector('[data-view=vehicle]').click();roadQA.garageTick(12)")
            mount_garage_frame(f'mount-revolution-ii-{mount}-garage.png')
            page.locator('#wardrobeClose').click()
        if mount in comedy:
            page.evaluate("document.querySelector('#wardrobeOpen').click();document.querySelector('[data-view=vehicle]').click();roadQA.garageTick(12)")
            mount_garage_frame(f'mount-revolution-iii-{mount}-garage.png')
            page.locator('#wardrobeClose').click()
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
        if mount in ('fish','toilet','bath'):
            assert after['nodePose']!=before['nodePose'],(before,after)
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

    # Genuine native Babylon draw from the same authoritative game frame.
    # Comparison uses identical camera/state/pixels; material/effect parity is not claimed.
    lab=browser.new_page(viewport={'width':640,'height':360},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers='block',user_agent='Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36')
    try:
        lab.set_default_timeout(30000)
        lab.add_init_script("localStorage.setItem('roadfury8',JSON.stringify({cash:300,level:0,stage:0,vehicle:'sport',mounts:['horse','dragon','sword','broom','carpet','owl','eagle','hover','chair','fish','banana','cart','shuttle','toilet','bath']}))")
        lab.goto(base+'/?qa=1&babylon=1',wait_until='domcontentloaded',timeout=120000)
        lab.wait_for_function('window.roadEngineReady===true && !!roadQA.babylonOpen',timeout=120000)
        stored=lab.evaluate("JSON.stringify({...localStorage})")
        lab.evaluate("""()=>{for(const [id,value] of Object.entries({quality:'low',raceType:'free',climateMode:'day'})){const e=document.getElementById(id);e.value=value;e.dispatchEvent(new Event('change'));}document.querySelector('#autoGas').checked=false;}""")


        # VI: independent native showroom evidence, before road-dependent comparisons.
        lab.evaluate("roadQA.menu();roadQA.start('road');roadQA.step(2)")
        lab.evaluate('roadQA.babylonOpen()')
        garage_ids=('sport','cruiser','cloud','hover','trike','shuttle','sword','owl','duck','dragon','chair','fish','horse','broom','carpet','toilet','banana','eagle','cart','bath')
        garage_report=[]
        for mount in garage_ids:
            samples=[]
            for tier,angle,label in ([('mid',0,'rear'),('high',2.45,'front'),('low',0,'low')] if mount in ('banana','horse','owl','cart') else [('mid',0,'rear')]):
                out=lab.evaluate("args=>roadQA.babylonStudio(...args)",[mount,tier,angle,.35])
                assert out['audit']['id']==mount and out['audit']['tier']==tier and out['activeIndices']>0
                png=base64.b64decode(out.pop('png').split(',',1)[1])
                assert png[:8]==b'\x89PNG\r\n\x1a\n'
                (ux_evidence/f'babylon-vi-{mount}-{label}.png').write_bytes(png)
                samples.append(out)
            garage_report.append({'mount':mount,'samples':samples})
        lab.evaluate('roadQA.babylonClose();roadQA.menu()')
        (ux_evidence/'babylon-vi-garage-report.json').write_text(json.dumps({'schema':1,'backend':'software WebGL2; native studio; no race replacement expansion','cases':garage_report},indent=2))
        # Separate QA page: actual read-only garage dialog, all options, no equip/unlock.
        garage=browser.new_page(viewport={'width':844,'height':390},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers='block')
        try:
            garage.goto(base+'/?qa=1&babylon=1&garageNative=1',wait_until='domcontentloaded',timeout=120000)
            garage.wait_for_function('window.roadEngineReady===true && !!document.querySelector("#babylonGarageOpen")',timeout=120000)
            garage.evaluate("document.querySelector('#wardrobeOpen').click();document.querySelector('[data-view=vehicle]').click()")
            original=garage.evaluate('roadQA.collectionAudit()')
            garage.locator('#babylonGarageOpen').click(timeout=90000)
            garage.wait_for_function("document.querySelector('#babylonGarageImage').naturalWidth>0",timeout=120000)
            assert garage.locator('#babylonGarageMount option').count()==20
            # The source selects are deliberately hidden in landscape mode.
            # Exercise the real touch-visible proxy, not forced hidden selection.
            for field,value in (('babylonGarageMount','owl'),('babylonGarageTier','high'),('babylonGarageAngle','2.45')):
                garage.locator(f'button.landscape-choice-trigger[data-select-id="{field}"]').click()
                garage.locator(f'#landscapeChoiceOptions button[data-value="{value}"]').click()
                assert garage.locator('#'+field).input_value()==value
            garage.locator('#babylonGarageRender').click()
            garage.wait_for_function("document.querySelector('#babylonGarageImage').dataset.mount==='owl' && document.querySelector('#babylonGarageImage').complete",timeout=120000)
            garage.screenshot(path=str(ux_evidence/'babylon-vi-garage-owl.png'),timeout=90000)
            garage.locator('#babylonGarageClose').click()
            assert garage.evaluate('roadQA.collectionAudit()')==original
            assert garage.evaluate('roadQA.babylonReport()') is None
        finally:
            garage.close()
        print('PASS all 20 native showroom models and real read-only garage UI',flush=True)

        # II: actual native studio draws independent of the original scene conversion.
        lab.evaluate("roadQA.start('road');roadQA.step(2)")
        lab.evaluate('roadQA.babylonOpen()')
        native_report=[]
        for asset in ('rider','sport','duck','dragon'):
            tiers=[]
            for tier in ('low','mid','high'):
                out=lab.evaluate("args=>roadQA.babylonStudio(...args)",[asset,tier,0,0])
                assert out['activeIndices']>0 and out['audit']['triangles']>0,(asset,tier,out['audit'])
                png=base64.b64decode(out.pop('png').split(',',1)[1])
                assert png[:8]==b'\x89PNG\r\n\x1a\n'
                (ux_evidence/f'babylon-ii-{asset}-{tier}-rear.png').write_bytes(png)
                tiers.append(out)
            assert tiers[0]['audit']['triangles']<tiers[1]['audit']['triangles']<tiers[2]['audit']['triangles']
            front=lab.evaluate("args=>roadQA.babylonStudio(...args)",[asset,'high',2.45,.35])
            (ux_evidence/f'babylon-ii-{asset}-high-front.png').write_bytes(base64.b64decode(front.pop('png').split(',',1)[1]))
            native_report.append({'id':asset,'tiers':tiers,'front':front})
        lab.evaluate('roadQA.babylonClose()')
        (ux_evidence/'babylon-ii-native-studio.json').write_text(json.dumps({'schema':1,'backend':'software WebGL2, native rigid rig; not hardware FPS','cases':native_report},indent=2))
        print('PASS Babylon native sculpt actual studio draws, four models, three LODs',flush=True)
        results=[]
        for mount in ('sport','duck'):
            lab.evaluate("""mount=>{roadQA.menu();const el=document.querySelector('#vehicleChoice');el.value=mount;el.dispatchEvent(new Event('change'));roadQA.start('road');roadQA.scenario({d:250,x:0,v:30,clearTraffic:true,shield:0});roadQA.step(4);}""",mount)
            assert lab.evaluate('roadQA.babylonState().mount')==mount
            lab.evaluate('roadQA.babylonOpen()')
            pair=lab.evaluate('roadQA.babylonEvidence()')
            assert pair['state']==pair['after'] and pair['state']['mount']==mount
            assert pair['three']['pixels']==pair['babylon']['pixels'] and pair['babylon']['activeIndices']>0 and pair['babylon']['version']=='9.38.1' and pair['babylon']['colors']>8,pair['babylon']
            for name in ('three','babylon'):
                png=base64.b64decode(pair[name].pop('png').split(',',1)[1])
                assert png[:8]==b'\x89PNG\r\n\x1a\n'
                (ux_evidence/f'babylon-i-{mount}-{name}.png').write_bytes(png)

            # Native replacement uses the identical original game state and chase camera.
            lab.evaluate("roadQA.babylonNative('high')")
            native=lab.evaluate('roadQA.babylonEvidence()')
            assert native['state']==native['after']==pair['state'] and native['babylon']['native']['id']==mount,native['babylon']
            (ux_evidence/f'babylon-ii-{mount}-native-race.png').write_bytes(base64.b64decode(native['babylon'].pop('png').split(',',1)[1]))
            native['three'].pop('png')
            lab.evaluate("roadQA.babylonNative(null)")
            restore=lab.evaluate('roadQA.babylonEvidence()')
            assert restore['state']==pair['state'] and restore['babylon']['native'] is None
            (ux_evidence/f'babylon-ii-{mount}-restored-race.png').write_bytes(base64.b64decode(restore['babylon'].pop('png').split(',',1)[1]))
            restore['three'].pop('png')
            (ux_evidence/f'babylon-ii-{mount}-race.json').write_text(json.dumps({'original':pair,'native':native,'restored':restore},indent=2))
            before=lab.evaluate('roadQA.babylonState()')
            lab.evaluate("roadQA.keys('w',true);roadQA.keys('d',true);roadQA.step(18);roadQA.keys('d',false);roadQA.step(18);roadQA.keys('w',false)")
            driven=lab.evaluate('roadQA.babylonState()')
            assert driven['d']>before['d'] and driven['x']>before['x'],(before,driven)
            lab.evaluate("roadQA.scenario({d:250,x:7.5,v:35,shield:0});roadQA.keys('d',true);roadQA.step(45);roadQA.keys('d',false)")
            contact=lab.evaluate('roadQA.babylonState()')
            assert abs(contact['x'])<=8.1 and contact['contacts']>driven['contacts'],(driven,contact)
            lab.evaluate("roadQA.scenario({d:250,x:0,v:30,shield:0});roadQA.step(4)")
            assert lab.evaluate('roadQA.babylonDraw()')
            assert lab.evaluate('roadQA.babylonReport().shown')
            lab.screenshot(path=str(ux_evidence/f'babylon-i-{mount}-mobile-hud.png'),timeout=90000)
            close=lab.evaluate('roadQA.babylonClose()')
            assert close['closed'] and close['meshes']==close['geometries']==close['materials']==0
            results.append({'mount':mount,'pair':pair,'driven':driven,'contact':contact,'dispose':close})
        # Actual Chromium touch events drive the original floating joystick, not a copied input system.
        lab.evaluate("roadQA.menu();roadQA.start('road');roadQA.scenario({d:250,x:0,v:30});roadQA.step(4)")
        lab.evaluate('roadQA.babylonOpen()')
        assert lab.evaluate('roadQA.babylonDraw()')
        z=lab.locator('#joystickZone').bounding_box()
        assert z and z['width']>0 and z['height']>0
        cdp=lab.context.new_cdp_session(lab)
        point={'x':z['x']+z['width']*.5,'y':z['y']+z['height']*.5,'id':1}
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[point]})
        point['x']+=20
        cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[point]})
        assert lab.evaluate('roadQA.touchAudit().joyX')>0
        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        assert lab.evaluate('roadQA.touchAudit().joyX')==0
        cdp.detach()
        lab.evaluate('roadQA.babylonClose()')
        assert lab.evaluate("JSON.stringify({...localStorage})")==stored
        (ux_evidence/'babylon-i-report.json').write_text(json.dumps({'schema':1,'renderer':'SwiftShader WebGL2, fixed camera and source state; materials/effects NOT equivalent','cases':results,'storageUnchanged':True,'realChromiumTouch':True},indent=2))
        print('PASS Babylon actual paired renders, source driving/contact, touch, zero resource owners, save isolation',flush=True)

        # III: same authoritative state, native roads, ridges and thin-instance batches.
        world_report=[]
        for world in ('road','jungle','tibet'):
            lab.evaluate("""world=>{roadQA.menu();document.querySelector('#raceType').value='free';roadQA.start(world);roadQA.scenario({d:250,x:0,v:35,clearTraffic:true,shield:0});roadQA.step(4);}""",world)
            lab.evaluate('roadQA.babylonOpen()')
            lab.evaluate('roadQA.babylonWorld(false)')
            before=lab.evaluate('roadQA.babylonEvidence()')
            lab.evaluate('roadQA.babylonWorld(true)')
            after=lab.evaluate('roadQA.babylonEvidence()')
            assert before['state']==after['state']==after['after']
            w=after['babylon']['world']
            assert w['theme']==world and w['chunks']==9 and w['roadMeshes']>0 and w['thinInstances']>0,w
            for label,out in (('bridge',before),('native',after)):
                (ux_evidence/f'babylon-iii-{world}-{label}.png').write_bytes(base64.b64decode(out['babylon'].pop('png').split(',',1)[1]))
                out['three'].pop('png')
            for distance in (650,2100,4200,300):
                lab.evaluate("d=>{roadQA.scenario({d,x:0,v:30,clearTraffic:true});roadQA.step(2);if(!roadQA.babylonDraw())throw Error('native world draw failed');}",distance)
                audit=lab.evaluate('roadQA.babylonReport().world')
                assert audit['chunks']==9 and audit['created']-audit['retired']==9 and audit['ownedMeshes']<=80,audit
            lab.evaluate('roadQA.babylonWorld(false)')
            cleared=lab.evaluate('roadQA.babylonReport().world')
            assert cleared['chunks']==cleared['roadMeshes']==cleared['ownedMeshes']==cleared['materials']==0 and cleared['created']==cleared['retired']
            lab.evaluate('roadQA.babylonClose()')
            world_report.append({'world':world,'bridge':before,'native':after,'disposed':cleared})
        (ux_evidence/'babylon-iii-world-report.json').write_text(json.dumps({'schema':1,'backend':'software WebGL2; equal camera/state/pixels, not hardware FPS','cases':world_report},indent=2))
        assert lab.evaluate("JSON.stringify({...localStorage})")==stored
        print('PASS Babylon native worlds, exact road strip ownership, thin instances, teleport cleanup and fallback',flush=True)



        # FINAL: regression of the actually observed white asphalt in bridge-only mode.
        lab.evaluate("""()=>{roadQA.menu();document.querySelector('#raceType').value='free';document.querySelector('#climateMode').value='day';const v=document.querySelector('#vehicleChoice');v.value='sport';v.dispatchEvent(new Event('change'));roadQA.start('road');roadQA.scenario({d:250,x:0,v:35,clearTraffic:true,shield:0});roadQA.step(4);}""")
        lab.evaluate('roadQA.babylonOpen()')
        lab.evaluate("roadQA.babylonWorld(false);roadQA.babylonLight(null);roadQA.babylonNative(null);roadQA.babylonOptimize(false)")
        asphalt=lab.evaluate('roadQA.babylonEvidence()')
        audit=asphalt['babylon']['asphalt']
        assert asphalt['state']==asphalt['after'] and audit['meshes']>0 and audit['textures']>0 and audit['ready']==audit['textures'],audit
        assert sum(v<210 for v in asphalt['babylon']['roadLuma'])>=3,asphalt['babylon']['roadLuma']
        assert sum(v>25 for v in asphalt['babylon']['roadContrast'])>=3
        for label in ('three','babylon'):
            (ux_evidence/f'babylon-final-asphalt-{label}.png').write_bytes(base64.b64decode(asphalt[label].pop('png').split(',',1)[1]))
        lab.evaluate("roadQA.menu();roadQA.babylonDraw()")
        assert lab.evaluate('roadQA.babylonReport().asphaltTextures')==0
        closed=lab.evaluate('roadQA.babylonClose()')
        assert closed['asphaltTextures']==0
        (ux_evidence/'babylon-final-asphalt.json').write_text(json.dumps(asphalt,indent=2))
        print('PASS bridge asphalt original texture and UV, visible nonwhite road and texture cleanup',flush=True)

        # VII: independent bridge optimization at fixed LOD/light; no reduced visual budget.
        # Actual draw calls + wall time breakdown. Eight measured draws per A/B/A pass.
        perf_report=[]
        # Persist each scene before any gate can discard the failed frames/measurements.
        perf_path=ux_evidence/'babylon-vii-bridge-report.json'
        def write_perf(cases,complete=False):
            perf_path.write_text(json.dumps({'schema':1,'backend':'SwiftShader WebGL2, fixed LOD and state, capture/submit/readback wall time, not hardware FPS','complete':complete,'cases':cases},indent=2))
        for world,mount in (('road','sport'),('jungle','duck'),('tibet','sport')):
            lab.evaluate("""([world,mount])=>{roadQA.menu();document.querySelector('#raceType').value='free';document.querySelector('#climateMode').value='day';const v=document.querySelector('#vehicleChoice');v.value=mount;v.dispatchEvent(new Event('change'));roadQA.start(world);roadQA.scenario({d:250,x:0,v:35,clearTraffic:true,shield:0});roadQA.step(4);}""",[world,mount])
            lab.evaluate('roadQA.babylonOpen()')
            lab.evaluate("roadQA.babylonNative('mid');roadQA.babylonWorld(true);roadQA.babylonLight(null);roadQA.babylonMotion(null)")
            out=lab.evaluate('roadQA.babylonPerfEvidence()')
            assert out['state']==out['after'] and len(out['runs'])==3
            a,b,c=out['runs']
            for label,row in zip(('before','optimized','restore'),out['runs']):
                (ux_evidence/f'babylon-vii-{world}-{label}.png').write_bytes(base64.b64decode(row.pop('png').split(',',1)[1]))
            current={'world':world,'mount':mount,'comparison':out,'stream':None,'release':None,'diagnostics':{},'complete':False}
            perf_report.append(current)
            write_perf(perf_report)
            assert [x['enabled'] for x in out['runs']]==[False,True,False]
            for row in out['runs']:
                s=row['stats'];p=s['performance']
                assert s['native']['tier']=='mid' and s['native']['id']==mount and s['world']['roadMeshes']>0 and s['world']['chunks']==9
                assert p['drawCalls']>0 and row['total']['samples']==8
                assert s['submittedTriangles']==a['stats']['submittedTriangles'] and p['sourceMeshes']==a['stats']['performance']['sourceMeshes']
                assert s['pixels']==a['stats']['pixels'] and s['cameraFov']==a['stats']['cameraFov']
                assert s['world']['thinInstances']==a['stats']['world']['thinInstances']
                flags=p['prayerFlags']
                assert flags['source']==a['stats']['performance']['prayerFlags']['source'] and flags['source']==flags['individual'] and flags['batched']==0,flags
                if world=='tibet': assert flags['source']>0,flags
            assert b['stats']['geometries']<=a['stats']['geometries'] and b['stats']['meshes']<=a['stats']['meshes']
            assert b['stats']['performance']['materialWrites']<=a['stats']['performance']['materialWrites']
            assert b['stats']['performance']['drawCalls']<=max(a['stats']['performance']['drawCalls'],c['stats']['performance']['drawCalls'])
            assert c['delta']['max']==0,c['delta']
            if b['delta']['fractionOver3']>.002 or b['delta']['meanAbs']>.15:
                # Original full-policy gate remains mandatory. These alternate A/B/A samples only locate the cause.
                for policy in ('no-batch','no-alias','no-cache'):
                    diagnostic=lab.evaluate('policy=>roadQA.babylonPerfEvidence(policy)',policy)
                    for label,row in zip(('before','optimized','restore'),diagnostic['runs']):
                        (ux_evidence/f'babylon-vii-{world}-{policy}-{label}.png').write_bytes(base64.b64decode(row.pop('png').split(',',1)[1]))
                    current['diagnostics'][policy]=diagnostic
                    write_perf(perf_report)
            assert b['delta']['fractionOver3']<=.002 and b['delta']['meanAbs']<=.15,b['delta']
            lab.evaluate('roadQA.babylonOptimize(true)')
            stream=[]
            for distance in (650,2100,4200,300):
                lab.evaluate("d=>{roadQA.scenario({d,x:0,v:30,clearTraffic:true});roadQA.step(2);if(!roadQA.babylonDraw())throw Error('perf draw failed');}",distance)
                p=lab.evaluate('roadQA.babylonReport().stats.performance')
                assert p['uniqueGeometries']<=p['sourceGeometries']<=p['sourceMeshes']
                assert p['prayerFlags']['source']==p['prayerFlags']['individual'] and p['prayerFlags']['batched']==0,p['prayerFlags']
                stream.append(p)
            lab.evaluate("roadQA.menu();roadQA.babylonDraw()")
            released=lab.evaluate('roadQA.babylonReport()')
            assert released['meshes']==released['geometries']==released['materials']==released['aliases']['sourceGeometries']==released['world']['ownedMeshes']==released['motion']['ownedMeshes']==0,released
            close=lab.evaluate('roadQA.babylonClose()')
            assert close['closed'] and close['aliases']['sourceGeometries']==0
            current.update({'stream':stream,'release':released,'complete':True})
            write_perf(perf_report)
        write_perf(perf_report,complete=True)
        assert lab.evaluate("JSON.stringify({...localStorage})")==stored
        print('PASS exact bridge geometry/instance A/B/A, pixel fidelity, draw calls, bounded streaming and menu cleanup',flush=True)

        # IV: explicitly test visible road (prior images showed sky through the deck),
        # native rig + world, same state, phase, tiers, budget and restore.
        light_report=[]
        for world,mount,weather in (('road','sport','day'),('jungle','duck','storm'),('tibet','sport','night')):
            lab.evaluate("""([world,mount,weather])=>{roadQA.menu();document.querySelector('#raceType').value='free';document.querySelector('#climateMode').value=weather;const v=document.querySelector('#vehicleChoice');v.value=mount;v.dispatchEvent(new Event('change'));roadQA.start(world);roadQA.scenario({d:250,x:0,v:35,clearTraffic:true,shield:0});roadQA.step(4);}""",[world,mount,weather])
            lab.evaluate('roadQA.babylonOpen()')
            lab.evaluate("roadQA.babylonNative('mid');roadQA.babylonWorld(true);roadQA.babylonLight(null)")
            state=lab.evaluate('roadQA.babylonState()')
            rows=[]
            for tier in (None,'low','mid','high',None):
                lab.evaluate("tier=>roadQA.babylonLight(tier)",tier)
                out=lab.evaluate('roadQA.babylonEvidence()')
                assert out['state']==state==out['after'],out['state']
                b=out['babylon'];audit=b['lighting']
                assert b['native']['id']==mount and b['world']['roadMeshes']>0
                if tier:
                    assert audit['tier']==tier and audit['grade']['phase']==weather,audit
                    if tier=='low':
                        assert audit['cubeSize']==audit['shadowSize']==audit['casters']==0,audit
                    else:
                        assert audit['cubeSize']==(16 if tier=='mid' else 32) and audit['shadowSize']==(256 if tier=='mid' else 512) and 0<audit['casters']<=(32 if tier=='mid' else 56) and audit['receivers']>0,audit
                else:
                    assert audit['tier'] is None and audit['cubeSize']==audit['shadowSize']==audit['casters']==audit['receivers']==0,audit
                if weather=='day':
                    assert sum(v>25 for v in b['roadContrast'])>=3,b['roadContrast']
                label=('before' if not rows else 'restore') if tier is None else tier
                (ux_evidence/f'babylon-iv-{world}-{weather}-{label}.png').write_bytes(base64.b64decode(b.pop('png').split(',',1)[1]))
                out['three'].pop('png')
                rows.append({'tier':label,'render':out})
            close=lab.evaluate('roadQA.babylonClose()')
            assert close['lighting']['cubeSize']==close['lighting']['shadowSize']==close['world']['ownedMeshes']==0
            light_report.append({'map':world,'mount':mount,'weather':weather,'rows':rows,'close':close})
        (ux_evidence/'babylon-iv-light-report.json').write_text(json.dumps({'schema':1,'backend':'software WebGL2; render + PNG readback, not mobile hardware FPS','cases':light_report},indent=2))
        assert lab.evaluate("JSON.stringify({...localStorage})")==stored
        print('PASS native lighting budgets, actual frames, road visibility, phase, native rig, restore and ownership',flush=True)

        # V: actual original driving state, same fixed tick with native motion off/on/off.
        # Keep light/world off here to isolate independent motion resource and camera changes.
        motion_report=[]
        lab.emulate_media(reduced_motion='no-preference')
        for mount in ('sport','duck'):
            lab.evaluate("""mount=>{roadQA.menu();document.querySelector('#climateMode').value='day';document.querySelector('#raceType').value='free';const v=document.querySelector('#vehicleChoice');v.value=mount;v.dispatchEvent(new Event('change'));roadQA.start('road');roadQA.scenario({d:250,x:0,v:35,nitro:100,clearTraffic:true,shield:0});roadQA.step(4);}""",mount)
            lab.evaluate('roadQA.babylonOpen()')
            lab.evaluate("roadQA.babylonNative('mid');roadQA.babylonWorld(false);roadQA.babylonLight(null)")
            for effect in ('drift','boost','flight'):
                lab.evaluate("roadQA.keys('shift',false);roadQA.keys('w',false);roadQA.keys('d',false);roadQA.babylonMotion(null)")
                if effect=='drift':
                    # Find a curve where the authoritative game's slip calculation is nonzero.
                    found=lab.evaluate("""()=>{for(let d=180;d<1800;d+=10){roadQA.scenario({d,x:0,v:65,nitro:100,clearTraffic:true});if(Math.abs(roadQA.babylonState().slip)>.65)return d;}return null;}""")
                    assert found is not None
                    lab.evaluate("roadQA.keys('w',true);roadQA.step(2)")
                    assert abs(lab.evaluate('roadQA.babylonState().slip'))>.2
                elif effect=='boost':
                    lab.evaluate("roadQA.scenario({d:250,x:0,v:35,nitro:100,clearTraffic:true});roadQA.keys('w',true);roadQA.keys('shift',true);roadQA.step(12)")
                    assert lab.evaluate('roadQA.babylonState().boost')
                else:
                    # Actual existing terrain flight on sport; an existing QA air fixture
                    # for duck (not a claim of natural duck terrain flight).
                    if mount=='sport':
                        lab.evaluate("""()=>{const [c,w]=roadQA.flightHills()[2];roadQA.scenario({d:c-w-12,x:0,v:80,nitro:100,clearTraffic:true});roadQA.keys('w',true);roadQA.keys('shift',true);}""")
                        flight=lab.evaluate("""()=>{for(let i=0;i<240;i++){roadQA.step(1);const s=roadQA.state();if(s.jumpY>.6)return s;}return roadQA.state();}""")
                        assert flight['jumpY']>.6 and flight['naturalFlights']>0 and not flight['down'],flight
                    else:
                        lab.evaluate("roadQA.scenario({d:250,x:0,v:35,clearTraffic:true});roadQA.landingProbe(2,8);roadQA.step(2)")
                        assert lab.evaluate('roadQA.babylonState().jumpY')>.15
                state=lab.evaluate('roadQA.babylonState()')
                rows=[]
                for tier,label in ((None,'before'),('mid','motion'),(None,'restore')):
                    lab.evaluate("tier=>roadQA.babylonMotion(tier)",tier)
                    out=lab.evaluate('roadQA.babylonEvidence()')
                    b=out['babylon'];a=b['motion']
                    assert out['state']==state==out['after'] and b['native']['id']==mount
                    if tier:
                        assert a['ownedMeshes']==2 and a['smoke']<=8 and a['flame']<=4 and a['fovDelta']<=.012,a
                        if effect=='drift': assert a['smoke']>0 and not a['flame'],a
                        if effect=='boost': assert a['flame']>0 and a['fovDelta']>0,a
                        if effect=='flight': assert a['profile']['air'] and a['smoke']==0,a
                    else:
                        assert a['ownedMeshes']==a['smoke']==a['flame']==a['fovDelta']==0,a
                    (ux_evidence/f'babylon-v-{mount}-{effect}-{label}.png').write_bytes(base64.b64decode(b.pop('png').split(',',1)[1]))
                    out['three'].pop('png')
                    rows.append({'label':label,'render':out})
                assert abs(rows[0]['render']['babylon']['cameraFov']-rows[2]['render']['babylon']['cameraFov'])<1e-8
                motion_report.append({'mount':mount,'effect':effect,'state':state,'rows':rows})
            lab.evaluate("roadQA.babylonMotion('high')")
            lab.emulate_media(reduced_motion='reduce')
            reduced=lab.evaluate('roadQA.babylonEvidence()')
            assert reduced['state']['reduced'] and reduced['babylon']['motion']['ownedMeshes']==0
            lab.emulate_media(reduced_motion='no-preference')
            lab.evaluate("roadQA.keys('shift',false);roadQA.keys('w',false);roadQA.keys('d',false);roadQA.babylonMotion(null)")
            closed=lab.evaluate('roadQA.babylonClose()')
            assert closed['motion']['ownedMeshes']==closed['motion']['smoke']==closed['motion']['flame']==0
        (ux_evidence/'babylon-v-motion-report.json').write_text(json.dumps({'schema':1,'backend':'software WebGL2; fixed-tick A/B/A; render + PNG readback, not mobile GPU FPS','cases':motion_report},indent=2))
        assert lab.evaluate("JSON.stringify({...localStorage})")==stored
        print('PASS native motion same authoritative state, curve slip, actual sport flight, duck air fixture, boost, reduced motion and owner cleanup',flush=True)

        # EVOLUTION I: identical authoritative frame, original native art / evolved / restored.
        evolution_report=[]
        for mount in ('sport','duck','horse','dragon'):
            lab.evaluate("""mount=>{roadQA.menu();document.querySelector('#climateMode').value='day';document.querySelector('#raceType').value='free';const v=document.querySelector('#vehicleChoice');v.value=mount;v.dispatchEvent(new Event('change'));roadQA.start('road');roadQA.scenario({d:250,x:0,v:35,clearTraffic:true,shield:0});roadQA.step(4);}""",mount)
            assert lab.evaluate('roadQA.babylonState().mount')==mount
            lab.evaluate('roadQA.babylonOpen()')
            lab.evaluate("roadQA.babylonNative('high');roadQA.babylonWorld(true);roadQA.babylonLight('high');roadQA.babylonMotion('high')")
            runs=[]
            for label,evolved in (('a-original',False),('b-evolved',True),('a-restored',False)):
                lab.evaluate('on=>roadQA.babylonEvolution(on)',evolved)
                out=lab.evaluate('roadQA.babylonEvidence()')
                assert out['state']==out['after'] and out['state']['mount']==mount
                native=out['babylon']['native']
                assert native and native['id']==mount and native['evolution']==evolved and native['triangles']<90000
                assert out['babylon']['activeIndices']>0 and len(out['babylon']['times'])==3
                (ux_evidence/f'evolution-i-{mount}-{label}-race.png').write_bytes(base64.b64decode(out['babylon'].pop('png').split(',',1)[1]))
                out['three'].pop('png')
                studio=lab.evaluate("args=>roadQA.babylonStudio(...args)",[mount,'high',0,.35])
                assert studio['activeIndices']>0 and studio['audit']['evolution']==evolved
                (ux_evidence/f'evolution-i-{mount}-{label}-close.png').write_bytes(base64.b64decode(studio.pop('png').split(',',1)[1]))
                runs.append({'label':label,'race':out,'close':studio})
            assert runs[0]['race']['state']==runs[1]['race']['state']==runs[2]['race']['state']
            assert runs[0]['race']['babylon']['native']==runs[2]['race']['babylon']['native']
            assert runs[1]['race']['babylon']['native']['triangles']<=runs[0]['race']['babylon']['native']['triangles']*1.18
            closed=lab.evaluate('roadQA.babylonClose()')
            assert closed['closed'] and closed['meshes']==closed['geometries']==closed['materials']==0 and closed['world']['ownedMeshes']==0
            evolution_report.append({'mount':mount,'runs':runs,'dispose':closed})
            (ux_evidence/'evolution-i-race-report.json').write_text(json.dumps({'schema':1,'complete':len(evolution_report)==4,'backend':'software WebGL2; fixed state; wall-clock render + PNG readback, not hardware GPU/FPS','cases':evolution_report},indent=2))
        assert lab.evaluate("JSON.stringify({...localStorage})")==stored
        print('PASS four evolved native race and close A/B/A cases, unchanged state and save, bounded geometry and disposal',flush=True)

        # EVOLUTION II: identical authoritative frame, original native art / evolved / restored.
        evolution_report=[]
        for mount in ('cloud','sword','broom','carpet','owl','eagle'):
            lab.evaluate("""mount=>{roadQA.menu();document.querySelector('#climateMode').value='day';document.querySelector('#raceType').value='free';const v=document.querySelector('#vehicleChoice');v.value=mount;v.dispatchEvent(new Event('change'));roadQA.start('road');roadQA.scenario({d:250,x:0,v:35,nitro:100,clearTraffic:true,shield:0});roadQA.step(4);roadQA.keys('w',true);roadQA.keys('shift',true);roadQA.step(12);}""",mount)
            assert lab.evaluate('roadQA.babylonState().mount')==mount and lab.evaluate('roadQA.babylonState().boost')
            lab.evaluate('roadQA.babylonOpen()')
            lab.evaluate("roadQA.babylonNative('high');roadQA.babylonWorld(true);roadQA.babylonLight('high');roadQA.babylonMotion('high')")
            runs=[]
            for label,evolved in (('a-original',False),('b-evolved',True),('a-restored',False)):
                lab.evaluate('on=>roadQA.babylonEvolution(on)',evolved)
                out=lab.evaluate('roadQA.babylonEvidence()')
                assert out['state']==out['after'] and out['state']['mount']==mount
                native=out['babylon']['native']
                assert native and native['id']==mount and native['evolution']==evolved and native['triangles']<90000
                assert out['babylon']['activeIndices']>0 and len(out['babylon']['times'])==3
                (ux_evidence/f'evolution-ii-{mount}-{label}-race.png').write_bytes(base64.b64decode(out['babylon'].pop('png').split(',',1)[1]))
                assert out['babylon']['motion']['profile']['boost'] and out['babylon']['motion']['smoke']==out['babylon']['motion']['flame']==0,out['babylon']['motion']
                out['three'].pop('png')
                studio=lab.evaluate("args=>roadQA.babylonStudio(...args)",[mount,'high',0,.35])
                assert studio['activeIndices']>0 and studio['audit']['evolution']==evolved
                (ux_evidence/f'evolution-ii-{mount}-{label}-close.png').write_bytes(base64.b64decode(studio.pop('png').split(',',1)[1]))
                row={'label':label,'race':out,'close':studio}
                if evolved:
                    side=lab.evaluate("args=>roadQA.babylonStudio(...args)",[mount,'high',2.45,.65])
                    assert side['activeIndices']>0 and side['audit']['evolution']
                    (ux_evidence/f'evolution-ii-{mount}-b-evolved-angle.png').write_bytes(base64.b64decode(side.pop('png').split(',',1)[1]))
                    row['angle']=side
                runs.append(row)
            assert runs[0]['race']['state']==runs[1]['race']['state']==runs[2]['race']['state']
            assert runs[0]['race']['babylon']['native']==runs[2]['race']['babylon']['native']
            assert runs[1]['race']['babylon']['native']['triangles']<=runs[0]['race']['babylon']['native']['triangles']*1.18
            lab.evaluate("roadQA.babylonEvolution(true);roadQA.keys('shift',false);roadQA.keys('w',false)")
            lab.emulate_media(reduced_motion='reduce')
            reduced=lab.evaluate('roadQA.babylonEvidence()')
            assert reduced['state']['reduced'] and reduced['babylon']['motion']['ownedMeshes']==0
            lab.emulate_media(reduced_motion='no-preference')
            closed=lab.evaluate('roadQA.babylonClose()')
            assert closed['motion']['ownedMeshes']==0 and closed['asphaltTextures']==0
            assert closed['closed'] and closed['meshes']==closed['geometries']==closed['materials']==0 and closed['world']['ownedMeshes']==0
            evolution_report.append({'mount':mount,'runs':runs,'dispose':closed})
            (ux_evidence/'evolution-ii-race-report.json').write_text(json.dumps({'schema':1,'complete':len(evolution_report)==6,'backend':'software WebGL2; fixed state; wall-clock render + PNG readback, not hardware GPU/FPS','cases':evolution_report},indent=2))
        assert lab.evaluate("JSON.stringify({...localStorage})")==stored
        print('PASS six evolved flight race and close A/B/A cases, unchanged state and save, bounded geometry and disposal',flush=True)

        # EVOLUTION III: identical authoritative frame, original native art / evolved / restored.
        evolution_report=[]
        for mount in ('cruiser','hover','trike','shuttle','chair','fish','toilet','banana','cart','bath'):
            lab.evaluate("""mount=>{roadQA.menu();document.querySelector('#climateMode').value='day';document.querySelector('#raceType').value='free';const v=document.querySelector('#vehicleChoice');v.value=mount;v.dispatchEvent(new Event('change'));roadQA.start('road');roadQA.scenario({d:250,x:0,v:35,nitro:100,clearTraffic:true,shield:0});roadQA.step(4);roadQA.keys('w',true);roadQA.keys('shift',true);roadQA.step(12);}""",mount)
            assert lab.evaluate('roadQA.babylonState().mount')==mount and lab.evaluate('roadQA.babylonState().boost')
            lab.evaluate('roadQA.babylonOpen()')
            lab.evaluate("roadQA.babylonNative('high');roadQA.babylonWorld(true);roadQA.babylonLight('high');roadQA.babylonMotion('high')")
            runs=[]
            for label,evolved in (('a-original',False),('b-evolved',True),('a-restored',False)):
                lab.evaluate('on=>roadQA.babylonEvolution(on)',evolved)
                out=lab.evaluate('roadQA.babylonEvidence()')
                assert out['state']==out['after'] and out['state']['mount']==mount
                native=out['babylon']['native']
                assert native and native['id']==mount and native['evolution']==evolved and native['triangles']<90000
                assert out['babylon']['activeIndices']>0 and len(out['babylon']['times'])==3
                (ux_evidence/f'evolution-iii-{mount}-{label}-race.png').write_bytes(base64.b64decode(out['babylon'].pop('png').split(',',1)[1]))
                fx=out['babylon']['motion']
                assert fx['profile']['boost'],fx
                if mount not in ('cruiser','trike'): assert fx['flame']==0,fx
                if mount in ('hover','shuttle','fish'): assert fx['smoke']==0,fx
                out['three'].pop('png')
                studio=lab.evaluate("args=>roadQA.babylonStudio(...args)",[mount,'high',0,.35])
                assert studio['activeIndices']>0 and studio['audit']['evolution']==evolved
                (ux_evidence/f'evolution-iii-{mount}-{label}-close.png').write_bytes(base64.b64decode(studio.pop('png').split(',',1)[1]))
                row={'label':label,'race':out,'close':studio}
                if evolved:
                    side=lab.evaluate("args=>roadQA.babylonStudio(...args)",[mount,'high',2.45,.65])
                    assert side['activeIndices']>0 and side['audit']['evolution']
                    (ux_evidence/f'evolution-iii-{mount}-b-evolved-angle.png').write_bytes(base64.b64decode(side.pop('png').split(',',1)[1]))
                    row['angle']=side
                runs.append(row)
            assert runs[0]['race']['state']==runs[1]['race']['state']==runs[2]['race']['state']
            assert runs[0]['race']['babylon']['native']==runs[2]['race']['babylon']['native']
            assert runs[1]['race']['babylon']['native']['triangles']<=runs[0]['race']['babylon']['native']['triangles']*1.18
            lab.evaluate("roadQA.babylonEvolution(true);roadQA.keys('shift',false);roadQA.keys('w',false)")
            lab.emulate_media(reduced_motion='reduce')
            reduced=lab.evaluate('roadQA.babylonEvidence()')
            assert reduced['state']['reduced'] and reduced['babylon']['motion']['ownedMeshes']==0
            lab.emulate_media(reduced_motion='no-preference')
            closed=lab.evaluate('roadQA.babylonClose()')
            assert closed['motion']['ownedMeshes']==0 and closed['asphaltTextures']==0
            assert closed['closed'] and closed['meshes']==closed['geometries']==closed['materials']==0 and closed['world']['ownedMeshes']==0
            evolution_report.append({'mount':mount,'runs':runs,'dispose':closed})
            (ux_evidence/'evolution-iii-race-report.json').write_text(json.dumps({'schema':1,'complete':len(evolution_report)==10,'backend':'software WebGL2; fixed state; wall-clock render + PNG readback, not hardware GPU/FPS','cases':evolution_report},indent=2))
        assert lab.evaluate("JSON.stringify({...localStorage})")==stored
        print('PASS ten evolved mechanical/comic race and close A/B/A cases, unchanged state and save, bounded geometry and disposal',flush=True)



    finally:
        lab.close()
    # Public opt-in: actual settings, no QA query or QA state mutations.
    access=browser.new_page(viewport={'width':844,'height':390},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers='block',user_agent='Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36 RoadFuryXIAndroid/4')
    access_errors=[]
    access.on('pageerror',lambda e:access_errors.append(str(e)))
    access.on('console',lambda m:access_errors.append(m.text) if m.type in ('warning','error') else None)
    def access_snapshot(label):
        record=access.evaluate("""()=>({url:location.href,settings:JSON.parse(localStorage.getItem('rf11settings')||'{}'),map:document.querySelector('[data-scene][aria-pressed=true]')?.dataset.scene,mode:document.querySelector('#raceType')?.value,quality:document.querySelector('#quality')?.value,camera:document.querySelector('#cameraMode')?.value,mount:document.querySelector('#vehicleChoice')?.value,engine:document.querySelector('#renderEngine')?.value,state:document.querySelector('#renderEngineHUD')?.dataset.state,info:document.querySelector('#renderEngineInfo')?.textContent,canvas:document.querySelector('#babylonLabCanvas')?.style.visibility??null,playing:document.body.classList.contains('playing'),hidden:document.hidden,dialogs:[...document.querySelectorAll('dialog[open]')].map(d=>d.id),qa:typeof window.roadQA})""")
        record['errors']=access_errors[-30:]
        (ux_evidence/f'engine-access-{label}.json').write_text(json.dumps(record,ensure_ascii=False,indent=2))
        return record
    def access_fixture(label):
        record=access_snapshot(label)
        assert (record['map'],record['mode'],record['quality'],record['camera'])==('road','free','low','chase'),record
    try:
        access.add_init_script("""(()=>{if(!localStorage.getItem('rf11settings'))localStorage.setItem('rf11settings',JSON.stringify({scene:'road',raceType:'free',quality:'low',cameraMode:'chase',musicVolume:0,engineVolume:0,effectsVolume:0,autoGas:false}));})()""")
        access.goto(base+'/',wait_until='domcontentloaded',timeout=120000)
        access.wait_for_function('window.roadEngineReady===true',timeout=120000)
        assert access.evaluate('typeof window.roadQA')=='undefined'
        assert access.locator('#renderEngine').input_value()=='three' and access.locator('#babylonLabCanvas').count()==0
        access_fixture('fixture-initial')
        access.locator('#homeMoreOpen').click()
        access.locator('#advancedOpen').click()
        access.locator('button.landscape-choice-trigger[data-select-id="renderEngine"]').click()
        access.locator('#landscapeChoiceOptions button[data-value="babylon"]').click()
        assert access.locator('#renderEngine').input_value()=='babylon'
        assert access.evaluate("JSON.parse(localStorage.getItem('rf11settings')).renderEngine")=='babylon'
        access.screenshot(path=str(ux_evidence/'engine-access-settings-mobile.png'),timeout=90000)
        access.reload(wait_until='domcontentloaded',timeout=120000)
        access.wait_for_function('window.roadEngineReady===true',timeout=120000)
        assert access.locator('#renderEngine').input_value()=='babylon' and access.locator('#babylonLabCanvas').count()==0
        access_fixture('fixture-reload')
        access.locator('#start').click()
        ready="document.querySelector('#renderEngineHUD').dataset.state==='babylon' && getComputedStyle(document.querySelector('#babylonLabCanvas')).visibility==='visible'"
        access.wait_for_function(ready,timeout=120000)
        # The ready flag can change while a new scene shader is prepared. Capture
        # only a visible Babylon frame with matching state before and after capture.
        import time
        deadline=time.monotonic()+120
        while True:
            remaining=deadline-time.monotonic()
            assert remaining>0,'No consistent visible Babylon screenshot within 120s'
            access.wait_for_function(ready,timeout=max(1,int(remaining*1000)))
            before=access_snapshot('babylon-before')
            if before['state']!='babylon' or before['canvas']!='visible':
                continue
            access.screenshot(path=str(ux_evidence/'engine-access-babylon-mobile.png'),timeout=min(90000,max(1,int((deadline-time.monotonic())*1000))))
            after=access_snapshot('babylon')
            if after['state']=='babylon' and after['canvas']=='visible':
                break
        assert access.locator('#babylonLabCanvas').count()==1
        # Mobile path: the visible pause control emits a synthetic game key, without
        # the browser's native Escape dialog-dismiss action.
        access.locator('#touch button[data-key="escape"]').tap()
        access.wait_for_function("document.querySelector('#racePause')?.open === true")
        access.locator('#raceExit').tap()
        access.locator('#raceConfirmAccept').tap()
        assert access.locator('#babylonLabCanvas').count()==0
        assert not access.locator('#racePause').evaluate('e=>e.open')
        access.wait_for_function("getComputedStyle(document.querySelector('#overlay')).display!=='none' && !document.body.classList.contains('playing')")
        access_snapshot('menu-release')
        access.locator('#start').click()
        access.wait_for_function(ready,timeout=120000)
        # Inject only a context-loss notification, not a game/QA state change.
        access.locator('#babylonLabCanvas').evaluate("e=>e.dispatchEvent(new Event('webglcontextlost',{cancelable:true}))")
        access.wait_for_function("document.querySelector('#renderEngineHUD').dataset.state==='fallback' && !document.querySelector('#babylonLabCanvas')")
        access_snapshot('fallback')
        access.screenshot(path=str(ux_evidence/'engine-access-fallback-mobile.png'),timeout=90000)
        # Mobile path: the visible pause control emits a synthetic game key, without
        # the browser's native Escape dialog-dismiss action.
        access.locator('#touch button[data-key="escape"]').tap()
        access.wait_for_function("document.querySelector('#racePause')?.open === true")
        access.locator('#raceExit').tap()
        access.locator('#raceConfirmAccept').tap()
        assert access.locator('#babylonLabCanvas').count()==0
        assert not access.locator('#racePause').evaluate('e=>e.open')
        access.wait_for_function("getComputedStyle(document.querySelector('#overlay')).display!=='none' && !document.body.classList.contains('playing')")
        access_snapshot('fallback-menu-release')
        access.reload(wait_until='domcontentloaded',timeout=120000)
        access.wait_for_function('window.roadEngineReady===true',timeout=120000)
        # The compact home hides legacy mode chips. Use the actual landscape picker.
        access.locator('button.landscape-choice-trigger[data-select-id="raceType"]').tap()
        access.locator('#landscapeChoiceOptions button[data-value="classic"]').tap()
        assert access.locator('#raceType').input_value()=='classic'
        assert access.locator('#renderEngine').input_value()=='babylon'
        access.locator('#start').click()
        access.wait_for_function("document.body.classList.contains('playing') && getComputedStyle(document.querySelector('#overlay')).display==='none' && document.querySelector('#renderEngineHUD').dataset.state==='standby'")
        assert access.locator('#babylonLabCanvas').count()==0
        access_snapshot('unsupported')
        access.screenshot(path=str(ux_evidence/'engine-access-unsupported-mobile.png'),timeout=90000)
        public=browser.new_page(viewport={'width':844,'height':390},service_workers='block')
        try:
            public.route('http://road-fury-public.test/**',lambda route:route.fulfill(response=route.fetch(url=base+route.request.url.split('road-fury-public.test',1)[1])))
            public.goto('http://road-fury-public.test/?qa=1&babylon=1&native=1&world=1&garageNative=1',wait_until='domcontentloaded',timeout=120000)
            public.wait_for_function('window.roadEngineReady===true',timeout=120000)
            assert public.evaluate('typeof window.roadQA')=='undefined'
            assert public.locator('#babylonExperimentStatus,#babylonGarageOpen,#babylonLabCanvas').count()==0
            assert public.locator('#renderEngine').input_value()=='three'
            public_report=public.evaluate("""()=>({hostname:location.hostname,url:location.href,qa:typeof window.roadQA,engine:document.querySelector('#renderEngine').value,experiment:!!document.querySelector('#babylonExperimentStatus'),garage:!!document.querySelector('#babylonGarageOpen'),canvas:!!document.querySelector('#babylonLabCanvas')})""")
            assert public_report['hostname']=='road-fury-public.test',public_report
            (ux_evidence/'engine-access-public-isolation.json').write_text(json.dumps(public_report,ensure_ascii=False,indent=2))
        finally:
            public.close()
        print('PASS production engine access, retained choice, actual mobile Babylon draw, menu disposal, context-loss fallback, unsupported mode and public QA isolation',flush=True)
    except Exception:
        try:
            access_snapshot('failure')
            access.screenshot(path=str(ux_evidence/'engine-access-failure.png'),timeout=15000)
        except Exception as diagnostic_error:
            print('Engine access diagnostic capture failed:',diagnostic_error,flush=True)
        raise
    finally:
        access.close()
    # Actual public non-QA entry, with owned fixture mounts; require the real native adapter, not only the HUD.
    public_mounts=[]
    for mount in ('horse','dragon'):
        real=browser.new_page(viewport={'width':844,'height':390},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers='block',user_agent='Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36 RoadFuryXIAndroid/4')
        try:
            real.add_init_script("localStorage.setItem('roadfury8',JSON.stringify({cash:0,vehicle:"+json.dumps(mount)+",mounts:['horse','dragon'],outfit:'classic'}));localStorage.setItem('rf11settings',JSON.stringify({scene:'road',raceType:'free',quality:'low',cameraMode:'chase',renderEngine:'babylon',musicVolume:0,engineVolume:0,effectsVolume:0,autoGas:false}))")
            real.goto(base+'/',wait_until='domcontentloaded',timeout=120000)
            real.wait_for_function('window.roadEngineReady===true',timeout=120000)
            assert real.evaluate('typeof window.roadQA')=='undefined'
            assert real.locator('#vehicleChoice').input_value()==mount and real.locator('#renderEngine').input_value()=='babylon'
            assert real.locator('#babylonLabCanvas').count()==0
            real.locator('#start').tap()
            condition="id=>document.querySelector('#renderEngineHUD').dataset.state==='babylon' && document.querySelector('#babylonLabCanvas')?.dataset.nativeMount===id && document.querySelector('#babylonLabCanvas')?.dataset.evolution==='true' && getComputedStyle(document.querySelector('#babylonLabCanvas')).visibility==='visible'"
            deadline=time.monotonic()+120
            while True:
                assert deadline>time.monotonic(),mount+' stable native public screenshot timed out'
                real.wait_for_function(condition,arg=mount,timeout=max(1,int((deadline-time.monotonic())*1000)))
                real.screenshot(path=str(ux_evidence/f'evolution-i-public-{mount}.png'),timeout=min(90000,max(1,int((deadline-time.monotonic())*1000))))
                if real.evaluate(condition,mount):break
            real.locator('#touch button[data-key="escape"]').tap()
            real.wait_for_function("document.querySelector('#racePause')?.open === true")
            real.locator('#raceExit').tap();real.locator('#raceConfirmAccept').tap()
            real.wait_for_function("!document.querySelector('#babylonLabCanvas')&&!document.querySelector('#racePause').open&&!document.body.classList.contains('playing')")
            public_mounts.append({'mount':mount,'nativeEvolved':True,'qaAbsent':True,'disposed':True})
            (ux_evidence/'evolution-i-public-mounts.json').write_text(json.dumps(public_mounts,indent=2))
        except Exception:
            real.screenshot(path=str(ux_evidence/f'evolution-i-public-{mount}-failure.png'),timeout=15000)
            raise
        finally:
            real.close()
    print('PASS public evolved horse and dragon actual native draw, menu disposal',flush=True)
    # Actual public non-QA entry, with owned fixture mounts; require the real native adapter, not only the HUD.
    public_mounts=[]
    for mount in ('cloud','sword','broom','carpet','owl','eagle'):
        real=browser.new_page(viewport={'width':844,'height':390},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers='block',user_agent='Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36 RoadFuryXIAndroid/4')
        world={'cloud':'road','sword':'road','broom':'jungle','carpet':'jungle','owl':'tibet','eagle':'tibet'}[mount]
        try:
            real.add_init_script("localStorage.setItem('roadfury8',JSON.stringify({cash:0,vehicle:"+json.dumps(mount)+",mounts:['horse','dragon','sword','broom','carpet','owl','eagle'],outfit:'classic'}));localStorage.setItem('rf11settings',JSON.stringify({scene:"+json.dumps(world)+",raceType:'free',quality:'low',cameraMode:'chase',renderEngine:'babylon',musicVolume:0,engineVolume:0,effectsVolume:0,autoGas:false}))")
            real.goto(base+'/',wait_until='domcontentloaded',timeout=120000)
            real.wait_for_function('window.roadEngineReady===true',timeout=120000)
            assert real.evaluate('typeof window.roadQA')=='undefined'
            assert real.locator('#vehicleChoice').input_value()==mount and real.locator('#renderEngine').input_value()=='babylon'
            assert real.locator('#babylonLabCanvas').count()==0
            assert real.locator('[data-scene][aria-pressed=true]').get_attribute('data-scene')==world
            real.locator('#start').tap()
            condition="id=>document.querySelector('#renderEngineHUD').dataset.state==='babylon' && document.querySelector('#babylonLabCanvas')?.dataset.nativeMount===id && document.querySelector('#babylonLabCanvas')?.dataset.evolution==='true' && getComputedStyle(document.querySelector('#babylonLabCanvas')).visibility==='visible'"
            deadline=time.monotonic()+120
            while True:
                assert deadline>time.monotonic(),mount+' stable native public screenshot timed out'
                real.wait_for_function(condition,arg=mount,timeout=max(1,int((deadline-time.monotonic())*1000)))
                real.screenshot(path=str(ux_evidence/f'evolution-ii-public-{mount}.png'),timeout=min(90000,max(1,int((deadline-time.monotonic())*1000))))
                if real.evaluate(condition,mount):break
            real.locator('#touch button[data-key="escape"]').tap()
            real.wait_for_function("document.querySelector('#racePause')?.open === true")
            real.locator('#raceExit').tap();real.locator('#raceConfirmAccept').tap()
            real.wait_for_function("!document.querySelector('#babylonLabCanvas')&&!document.querySelector('#racePause').open&&!document.body.classList.contains('playing')")
            public_mounts.append({'mount':mount,'world':world,'nativeEvolved':True,'qaAbsent':True,'disposed':True})
            (ux_evidence/'evolution-ii-public-mounts.json').write_text(json.dumps(public_mounts,indent=2))
        except Exception:
            real.screenshot(path=str(ux_evidence/f'evolution-ii-public-{mount}-failure.png'),timeout=15000)
            raise
        finally:
            real.close()
    print('PASS public six evolved flight mounts actual native draw, menu disposal',flush=True)
    # Actual public non-QA entry, with owned fixture mounts; require the real native adapter, not only the HUD.
    public_mounts=[]
    for mount in ('cruiser','hover','trike','shuttle','chair','fish','toilet','banana','cart','bath'):
        real=browser.new_page(viewport={'width':844,'height':390},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers='block',user_agent='Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36 RoadFuryXIAndroid/4')
        world={'cruiser':'road','hover':'road','trike':'jungle','shuttle':'tibet','chair':'road','fish':'jungle','toilet':'tibet','banana':'road','cart':'jungle','bath':'tibet'}[mount]
        try:
            real.add_init_script("localStorage.setItem('roadfury8',JSON.stringify({cash:0,vehicle:"+json.dumps(mount)+",mounts:['horse','dragon','sword','broom','carpet','owl','eagle','hover','chair','fish','banana','cart','shuttle','toilet','bath'],outfit:'classic'}));localStorage.setItem('rf11settings',JSON.stringify({scene:"+json.dumps(world)+",raceType:'free',quality:'low',cameraMode:'chase',renderEngine:'babylon',musicVolume:0,engineVolume:0,effectsVolume:0,autoGas:false}))")
            real.goto(base+'/',wait_until='domcontentloaded',timeout=120000)
            real.wait_for_function('window.roadEngineReady===true',timeout=120000)
            assert real.evaluate('typeof window.roadQA')=='undefined'
            assert real.locator('#vehicleChoice').input_value()==mount and real.locator('#renderEngine').input_value()=='babylon'
            assert real.locator('#babylonLabCanvas').count()==0
            assert real.locator('[data-scene][aria-pressed=true]').get_attribute('data-scene')==world
            real.locator('#start').tap()
            condition="id=>document.querySelector('#renderEngineHUD').dataset.state==='babylon' && document.querySelector('#babylonLabCanvas')?.dataset.nativeMount===id && document.querySelector('#babylonLabCanvas')?.dataset.evolution==='true' && getComputedStyle(document.querySelector('#babylonLabCanvas')).visibility==='visible'"
            deadline=time.monotonic()+120
            while True:
                assert deadline>time.monotonic(),mount+' stable native public screenshot timed out'
                real.wait_for_function(condition,arg=mount,timeout=max(1,int((deadline-time.monotonic())*1000)))
                real.screenshot(path=str(ux_evidence/f'evolution-iii-public-{mount}.png'),timeout=min(90000,max(1,int((deadline-time.monotonic())*1000))))
                if real.evaluate(condition,mount):break
            real.locator('#touch button[data-key="escape"]').tap()
            real.wait_for_function("document.querySelector('#racePause')?.open === true")
            real.locator('#raceExit').tap();real.locator('#raceConfirmAccept').tap()
            real.wait_for_function("!document.querySelector('#babylonLabCanvas')&&!document.querySelector('#racePause').open&&!document.body.classList.contains('playing')")
            public_mounts.append({'mount':mount,'world':world,'nativeEvolved':True,'qaAbsent':True,'disposed':True})
            (ux_evidence/'evolution-iii-public-mounts.json').write_text(json.dumps(public_mounts,indent=2))
        except Exception:
            real.screenshot(path=str(ux_evidence/f'evolution-iii-public-{mount}-failure.png'),timeout=15000)
            raise
        finally:
            real.close()
    print('PASS public ten evolved mechanical/comic mounts actual native draw, menu disposal',flush=True)
    from pwa_upgrade_browser import exercise_upgrade
    exercise_upgrade(browser,ux_evidence)
    browser.close()
