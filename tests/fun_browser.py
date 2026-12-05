"""Experimental Babylon-only game, actual Chromium software WebGL. No real phone claims."""
import json, time
def exercise_fun(browser,base,out):
    out.mkdir(parents=True,exist_ok=True)
    report={'backend':'software WebGL via Chromium SwiftShader','complete':False,'cases':[]}
    url=base+'/src/fun/index.html'
    public=browser.new_page(viewport={'width':844,'height':390},device_scale_factor=1,has_touch=True,is_mobile=True,service_workers='block')
    requests=[];errors=[]
    public.on('request',lambda req:requests.append(req.url))
    public.on('pageerror',lambda e:errors.append(str(e)))
    public.add_init_script("localStorage.setItem('roadfury8','fun-canary');localStorage.setItem('rf11settings','fun-settings-canary')")
    try:
        t=time.monotonic()
        public.goto(url,wait_until='domcontentloaded',timeout=120000)
        public.locator('#start').wait_for(state='visible',timeout=120000)
        public.wait_for_function("!document.querySelector('#start').disabled",timeout=120000)
        report['publicReadyMs']=round((time.monotonic()-t)*1000)
        assert public.evaluate("typeof window.funQA==='undefined'&&typeof window.THREE==='undefined'&&BABYLON.Engine.Instances.length===1")
        public.screenshot(path=str(out/'project-fun-public-lobby.png'),timeout=60000)
        t=time.monotonic();public.locator('#start').tap()
        public.locator('#race').wait_for(state='visible')
        report['publicClickToHudMs']=round((time.monotonic()-t)*1000)
        public.wait_for_function("document.querySelector('#countdown').textContent===''&&Number(document.querySelector('#speed').textContent)>0",timeout=30000)
        public.locator('#skill').tap();public.wait_for_function("document.querySelector('#skill').dataset.ready==='false'")
        public.screenshot(path=str(out/'project-fun-public-race.png'),timeout=60000)
        public.locator('#pause').tap();assert public.locator('#dialog').is_visible()
        public.locator('#resume').tap();assert not public.locator('#dialog').is_visible()
        public.locator('#pause').tap();public.locator('#home').tap();assert public.locator('#lobby').is_visible()
        assert public.evaluate("localStorage.getItem('roadfury8')==='fun-canary'&&localStorage.getItem('rf11settings')==='fun-settings-canary'&&localStorage.length===2")
        assert not any('/vendor/three/' in x or '/src/game.js' in x or '/api/' in x for x in requests),requests
        assert not errors,errors
        report['publicIsolation']=True
    except Exception:
        public.screenshot(path=str(out/'project-fun-public-failure.png'),timeout=15000)
        raise
    finally:
        public.close()
    qa=browser.new_page(viewport={'width':844,'height':390},device_scale_factor=1,has_touch=True,is_mobile=True,service_workers='block')
    errors=[];qa.on('pageerror',lambda e:errors.append(str(e)))
    try:
        qa.goto(url+'?qa=1',wait_until='domcontentloaded',timeout=120000)
        qa.wait_for_function("!!window.funQA",timeout=120000)
        initial=qa.evaluate('funQA.audit()');assert initial['engines']==1 and initial['babylon']=='9.38.1'
        for id in ('duck','carpet','cart'):
            qa.locator('[data-ride='+id+']').tap()
            qa.screenshot(path=str(out/f'project-fun-{id}-lobby.png'),timeout=60000)
            qa.locator('#start').tap()
            qa.wait_for_function('funQA.audit().startFrameMs!==null')
            # Move toward actual route, drive to before the first gate, fire the real skill.
            state=qa.evaluate("id=>funQA.step(.90,id==='duck'?-1:id==='carpet'?1:0,false)",id)
            state=qa.evaluate("()=>funQA.step(6.4,0,false)")
            while state['d']<175: state=qa.evaluate("()=>funQA.step(.1,0,false)")
            state=qa.evaluate("()=>funQA.step(1.8,0,true)")
            assert state['gates']>=1,(id,state)
            qa.screenshot(path=str(out/f'project-fun-{id}-gate.png'),timeout=60000)
            assert state['variant']=='possibility' and state['launchReady'],(id,state)
            launched=qa.evaluate("()=>funQA.step(.05,0,true)")
            assert launched['launches']==1 and launched['burst']>0 and launched['active']==0,(id,launched)
            qa.screenshot(path=str(out/f'project-possibility-{id}-launch.png'),timeout=60000)
            result=qa.evaluate("()=>funQA.step(90,0,false)")
            assert result['mode']=='result' and 1<=result['place']<=4 and result['time']<=90
            qa.screenshot(path=str(out/f'project-fun-{id}-result.png'),timeout=60000)
            assert result['meshes']==initial['meshes'] and result['materials']==initial['materials'] and result['engines']==1
            qa.locator('#again').tap();qa.wait_for_function('funQA.audit().startFrameMs!==null')
            restarted=qa.evaluate('funQA.audit()')
            assert restarted['d']==0 and restarted['gates']==0 and restarted['meshes']==initial['meshes']
            qa.locator('#pause').tap();qa.locator('#home').tap()
            report['cases'].append({'mount':id,'initial':initial,'gate':state,'launch':launched,'result':result,'restart':restarted})
            (out/'project-fun-report.json').write_text(json.dumps(report,indent=2))
        qa.locator('#variant').tap()
        assert qa.evaluate("funQA.audit().variant")=='classic'
        qa.locator('#start').tap();qa.wait_for_function('funQA.audit().startFrameMs!==null')
        assert qa.evaluate("funQA.audit().launches===0 && !funQA.audit().launchReady")
        qa.screenshot(path=str(out/'project-possibility-classic-start.png'),timeout=60000)
        qa.locator('#pause').tap();qa.locator('#home').tap()
        report['classicSelectable']=True
        assert not errors,errors
        report['dispose']=qa.evaluate('funQA.dispose()');assert report['dispose']['disposed'] and report['dispose']['engines']==0
        report['complete']=True
        (out/'project-fun-report.json').write_text(json.dumps(report,indent=2))
        print('PASS PROJECT FUN Babylon-only public path, three real gate/finish/restart fixtures, isolation and disposal',flush=True)
    except Exception:
        qa.screenshot(path=str(out/'project-fun-qa-failure.png'),timeout=15000)
        raise
    finally:
        qa.close()
