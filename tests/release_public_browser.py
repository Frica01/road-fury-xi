"""Original public engine-access and mount regression, independently runnable.
All assertions from release_browser_test.py retained; fresh browser contexts.
"""
import sys, os, json, time
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

def exercise_public(browser,base,ux_evidence):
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

if __name__=='__main__':
    base=sys.argv[1].rstrip('/')
    assert urlsplit(base).hostname in ('127.0.0.1','localhost'), 'isolated local instance only'
    ux_evidence=Path(os.environ.get('RF_UI_EVIDENCE','artifacts/fun-revolution-i'))
    ux_evidence.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        try: exercise_public(browser,base,ux_evidence)
        finally: browser.close()
