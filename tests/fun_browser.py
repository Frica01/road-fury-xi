"""Experimental Babylon-only game, actual Chromium software WebGL. No real phone claims."""
import json, time, os, subprocess, urllib.request, urllib.error
def frame_sample(page):
    # Independent browser RAF clock during actual unpaused gameplay, no QA stepping.
    values=page.evaluate("""()=>new Promise(resolve=>{let last=null,a=[],start=performance.now();function tick(t){if(last!==null)a.push(t-last);last=t;if(a.length>=90||t-start>=15000){let s=[...a].sort((x,y)=>x-y);resolve({samples:a,elapsed:t-start,p95:s[Math.floor((s.length-1)*.95)],p99:s[Math.floor((s.length-1)*.99)]});}else requestAnimationFrame(tick);}requestAnimationFrame(tick);})""")
    assert len(values['samples'])>=30 and values['p95']>0 and values['p99']>=values['p95'],values
    return values

def independent_image(browser,out):
    # Local CI-only transient container, distinct from production compose and volumes.
    tag='road-fury-fun:ci-'+str(os.getpid())
    container=None
    try:
        subprocess.run(['docker','build','-f','src/fun/Dockerfile','-t',tag,'.'],check=True,timeout=300)
        container=subprocess.check_output(['docker','run','--rm','-d','-p','127.0.0.1::8000',tag],text=True,timeout=30).strip()
        port=subprocess.check_output(['docker','port',container,'8000/tcp'],text=True,timeout=20).strip().rsplit(':',1)[1]
        base='http://127.0.0.1:'+port
        deadline=time.monotonic()+30
        while True:
            try:
                with urllib.request.urlopen(base+'/src/fun/index.html',timeout=2) as res: assert res.status==200
                break
            except OSError:
                if time.monotonic()>deadline: raise
                time.sleep(.25)
        for path in ('/src/game.js','/vendor/three/build/three.module.js','/sw.js','/downloads/ROAD-FURY-XI.apk','/api/save'):
            try:
                urllib.request.urlopen(base+path,timeout=3)
            except urllib.error.HTTPError as e:
                assert e.code==404,(path,e.code)
            else: raise AssertionError('unexpected old production resource: '+path)
        inspect=json.loads(subprocess.check_output(['docker','inspect',container],text=True,timeout=20))[0]
        assert inspect['Mounts']==[] and inspect['Config']['User']=='fun'
        page=browser.new_page(viewport={'width':844,'height':390},device_scale_factor=1,service_workers='block')
        try:
            page.goto(base+'/src/fun/index.html',wait_until='domcontentloaded',timeout=120000)
            page.wait_for_function("!document.querySelector('#start').disabled",timeout=120000)
            assert page.evaluate("BABYLON.Engine.Version==='9.38.1'&&BABYLON.Engine.Instances.length===1&&typeof window.THREE==='undefined'")
            page.screenshot(path=str(out/'project-fun-independent-image.png'),timeout=60000)
        finally: page.close()
        return {'built':True,'http':True,'oldResources404':True,'noMounts':True,'nonRoot':True,'engine':'9.38.1','image':inspect['Image']}
    finally:
        if container: subprocess.run(['docker','stop',container],check=False,timeout=30)
        subprocess.run(['docker','image','rm',tag],check=False,timeout=30)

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
        report['publicFirstRenderMs']=public.evaluate("performance.getEntriesByName('fun-start-to-render').at(-1).duration")
        report['publicNaturalFrames']=frame_sample(public)
        public.screenshot(path=str(out/'project-fun-public-race.png'),timeout=60000)
        public.locator('#pause').tap();assert public.locator('#dialog').is_visible()
        public.locator('#resume').tap();assert not public.locator('#dialog').is_visible()
        public.locator('#pause').tap();public.locator('#again').tap()
        public.wait_for_function("document.querySelector('#countdown').textContent===''&&Number(document.querySelector('#speed').textContent)>0",timeout=30000)
        report['publicRestartRenderMs']=public.evaluate("performance.getEntriesByName('fun-start-to-render').at(-1).duration")
        report['publicRestartFrames']=frame_sample(public)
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
            result=qa.evaluate("()=>funQA.step(90,0,false)")
            assert result['mode']=='result' and 1<=result['place']<=4 and result['time']<=90
            qa.screenshot(path=str(out/f'project-fun-{id}-result.png'),timeout=60000)
            assert result['meshes']==initial['meshes'] and result['materials']==initial['materials'] and result['engines']==1
            qa.locator('#again').tap();qa.wait_for_function('funQA.audit().startFrameMs!==null')
            restarted=qa.evaluate('funQA.audit()')
            assert restarted['d']==0 and restarted['gates']==0 and restarted['meshes']==initial['meshes']
            qa.locator('#pause').tap();qa.locator('#home').tap()
            report['cases'].append({'mount':id,'initial':initial,'gate':state,'result':result,'restart':restarted})
            (out/'project-fun-report.json').write_text(json.dumps(report,indent=2))
        assert not errors,errors
        report['dispose']=qa.evaluate('funQA.dispose()');assert report['dispose']['disposed'] and report['dispose']['engines']==0
        report['independentImage']=independent_image(browser,out)
        report['complete']=True
        (out/'project-fun-report.json').write_text(json.dumps(report,indent=2))
        print('PASS PROJECT FUN Babylon-only public path, three real gate/finish/restart fixtures, natural RAF, independent Docker HTTP isolation and disposal',flush=True)
    except Exception:
        qa.screenshot(path=str(out/'project-fun-qa-failure.png'),timeout=15000)
        raise
    finally:
        qa.close()
