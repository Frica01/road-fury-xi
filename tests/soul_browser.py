"""SOUL isolated public journey, real Chromium software GL only."""
import base64, json, subprocess, uuid
from pathlib import Path
def exercise_soul(browser,base,out):
    out=Path(out);out.mkdir(parents=True,exist_ok=True)
    page=browser.new_page(viewport={'width':844,'height':390},device_scale_factor=1,is_mobile=True,has_touch=True,service_workers='block')
    errors=[];requests=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:requests.append(r.url))
    try:
        page.goto(base+'/src/soul/index.html',wait_until='domcontentloaded')
        page.wait_for_function("typeof soulMetrics==='function' && !document.querySelector('#start').disabled",timeout=120000)
        page.screenshot(path=str(out/'soul-lobby.png'))
        initial=page.evaluate("soulMetrics()")
        page.locator('#start').tap()
        page.wait_for_function("soulMetrics().mode==='race' && soulMetrics().player.v>15",timeout=120000)
        page.keyboard.down('Shift')
        page.wait_for_function("soulMetrics().player.v>45",timeout=120000)
        page.screenshot(path=str(out/'soul-boost.png'))
        page.keyboard.up('Shift')
        page.keyboard.press('Space')
        page.wait_for_function("soulMetrics().player.y>.3",timeout=30000)
        page.screenshot(path=str(out/'soul-flight.png'))
        page.wait_for_function("soulMetrics().samples>=90",timeout=60000)
        first=page.evaluate("soulMetrics()")
        page.locator('#pause').tap()
        page.wait_for_function("soulMetrics().mode==='paused' && !soulMetrics().audio.live && soulMetrics().audio.active===0",timeout=10000)
        paused=page.evaluate('soulMetrics().audio')
        page.locator('#again').tap()
        page.wait_for_function("soulMetrics().mode==='race' && soulMetrics().samples>=90",timeout=120000)
        second=page.evaluate("soulMetrics()")
        assert first['meshes']==second['meshes'] and first['materials']==second['materials']
        assert initial['engine']>=2 and first['firstMs'] is not None and second['p95']>0
        assert first['activeChunks']<first['totalChunks'] and second['activeChunks']<second['totalChunks']
        assert page.evaluate("typeof soulFixture==='undefined' && typeof soulPresentationQA==='undefined' && typeof worldQA==='undefined'")
        page.wait_for_function("soulMetrics().audio?.loaded.length===3",timeout=30000)
        assert first['audio']['loops']==6 and second['audio']['loops']==6
        assert first['audio']['played'].get('shift',0)>0
        assert first['audio']['played'].get('nitro',0)>0
        assert first['audio']['active']<=8 and second['audio']['active']<=8
        assert not errors,errors
        assert not any('/vendor/three' in u or '/api/' in u or '/src/game.js' in u for u in requests)
        (out/'soul-performance.json').write_text(json.dumps({'softwareWebGL':True,'initial':initial,'first':first,'restart':second,'pausedAudio':paused,'requests':requests},indent=2))
    finally: page.close()
    fixture=browser.new_page(viewport={'width':844,'height':390},device_scale_factor=1)
    try:
        fixture.goto(base+'/src/soul/index.html?qa=1')
        fixture.wait_for_function("typeof soulFixture==='function'&&!document.querySelector('#start').disabled",timeout=120000)
        fixture.locator('#start').click()
        fixture.wait_for_function("soulMetrics().mode==='race'",timeout=120000)
        fixture.evaluate("soulFixture('crest')")
        fixture.wait_for_function("soulMetrics().player.natural>0 && soulMetrics().player.y>.1",timeout=30000)
        fixture.screenshot(path=str(out/'soul-natural-crest.png'))
        fixture.evaluate("soulFixture('strike')")
        fixture.keyboard.press('f')
        fixture.wait_for_function("soulMetrics().hits>0",timeout=30000)
        fixture.screenshot(path=str(out/'soul-strike.png'))
        fixture.evaluate("soulPresentationQA('begin')")
        aba=[]
        for label,alphas in [('a-fixed',[1,1,1]),('b-interpolated',[0,.5,1]),('a-fixed-return',[1,1,1])]:
            frames=[]
            for i,alpha in enumerate(alphas):
                frame=fixture.evaluate("a=>soulPresentationQA('draw',a)",alpha)
                png=fixture.screenshot(path=str(out/f'soul-frame-{label}-{i}.png'))
                # Measure actual screenshot pixels, not a synthetic clear-state flag.
                purple=fixture.evaluate('''async data=>{const image=await createImageBitmap(await (await fetch('data:image/png;base64,'+data)).blob());const c=document.createElement('canvas');c.width=image.width;c.height=image.height;const x=c.getContext('2d');x.drawImage(image,0,0);const a=x.getImageData(Math.floor(c.width*.30),Math.floor(c.height*.34),Math.floor(c.width*.40),Math.floor(c.height*.50)).data;let n=0;for(let i=0;i<a.length;i+=4)if(a[i]>a[i+1]+10&&a[i+2]>a[i]+15&&a[i+1]>100)n++;image.close();return n;}''',base64.b64encode(png).decode())
                frame['roadPixels']=purple
                assert frame['roadY']>frame['oceanY']+.5 and purple>3000,frame
                frames.append(frame)
            aba.append({'label':label,'frames':frames})
        assert all(f['authoritative']==500 and f['clear'] and f['depthClear'] for a in aba for f in a['frames'])
        assert [{k:v for k,v in f.items() if k!='roadPixels'} for f in aba[0]['frames']]==[{k:v for k,v in f.items() if k!='roadPixels'} for f in aba[2]['frames']]
        mid=aba[1]['frames'];assert mid[0]['d']<mid[1]['d']<mid[2]['d'] and abs(mid[1]['d']-(mid[0]['d']+mid[2]['d'])/2)<1e-6
        (out/'soul-frame-aba.json').write_text(json.dumps({'fixture':True,'softwareWebGL':True,'cases':aba},indent=2))
        fixture.evaluate("soulPresentationQA('end')")
        # Actual A/B/A, three fixed chase-camera locations and two times, no simulation advancement.
        world=[];pngs={}
        for label,on in [('A',False),('B',True),('A-return',False)]:
            poses=[]
            for d in [300,500,720]:
                for tm in [1,4]:
                    result=fixture.evaluate('([on,d,t])=>worldQA(on,d,t)',[on,d,tm]);poses.append(result)
                    shot=fixture.screenshot(path=str(out/f'world-{label}-{d}-{tm}.png'));pngs[(label,d,tm)]=base64.b64encode(shot).decode()
                    c=result['coast'];assert c['enabled']==on and c['trees']==8 and c['clouds']==3 and c['textureSizes']==[256,128] and c['oceanY']==-7.2,c
                    assert (c['activeTrees']>0 and c['activeClouds']>0) if on else (c['activeTrees']==0 and c['activeClouds']==0),c
            fixture.evaluate('on=>worldQA(on,500,1)',on);samples=fixture.evaluate('()=>worldFrames(61)')[1:];world.append({'label':label,'poses':poses,'raf':samples})
        pixelDiff='''async ([a,b])=>{const pixels=async s=>{const im=await createImageBitmap(await (await fetch('data:image/png;base64,'+s)).blob());const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);im.close();return x.getImageData(0,Math.floor(c.height*.18),c.width,Math.floor(c.height*.64)).data;};const x=await pixels(a),y=await pixels(b);let n=0;for(let i=0;i<x.length;i+=4)if(Math.abs(x[i]-y[i])+Math.abs(x[i+1]-y[i+1])+Math.abs(x[i+2]-y[i+2])>24)n++;return n/(x.length/4);}'''
        diffs=[]
        for d in [300,500,720]:
            for tm in [1,4]:
                a=pngs[('A',d,tm)];b=pngs[('B',d,tm)];r=pngs[('A-return',d,tm)]
                ab=fixture.evaluate(pixelDiff,[a,b]);ar=fixture.evaluate(pixelDiff,[a,r]);assert ab>.01 and ar<.005,(d,tm,ab,ar);diffs.append({'d':d,'time':tm,'AB':ab,'AA':ar})
            motion=fixture.evaluate(pixelDiff,[pngs[('B',d,1)],pngs[('B',d,4)]]);assert motion>.001,(d,motion);diffs.append({'d':d,'motion':motion})
        def p95(xs): return sorted(xs)[int((len(xs)-1)*.95)]
        assert p95(world[1]['raf'])<=max(p95(world[0]['raf']),p95(world[2]['raf']))*1.30+12,world
        assert len({(p['meshes'],p['materials']) for a in world for p in a['poses']})==1
        (out/'world-aba.json').write_text(json.dumps({'injected':True,'softwareWebGL':True,'cases':world,'pixelDiffs':diffs,'maxRatio':1.30,'allowanceMs':12},indent=2))
        (out/'soul-fixtures.json').write_text(json.dumps({'injected':True,'afterStrike':fixture.evaluate('soulMetrics()')},indent=2))
    finally: fixture.close()
    name='soul-ci-'+uuid.uuid4().hex[:10];image=name+':test'
    try:
        subprocess.run(['docker','build','-f','src/soul/Dockerfile','-t',image,'.'],check=True,timeout=240)
        subprocess.run(['docker','run','-d','--name',name,'-p','127.0.0.1::8000',image],check=True,timeout=30)
        host=subprocess.check_output(['docker','port',name,'8000/tcp'],text=True).strip()
        import urllib.request,time
        url='http://'+host+'/src/soul/index.html';deadline=time.monotonic()+30
        while True:
            try:
                with urllib.request.urlopen(url,timeout=2) as response: assert response.status==200
                break
            except OSError:
                if time.monotonic()>deadline: raise
                time.sleep(.2)
        page=browser.new_page(viewport={'width':844,'height':390},device_scale_factor=1)
        try:
            page.goto(url);page.wait_for_function("typeof soulMetrics==='function'&&!document.querySelector('#start').disabled",timeout=120000)
            page.screenshot(path=str(out/'soul-isolated-docker.png'))
            page.locator('#start').click()
            page.wait_for_function("soulMetrics().audio?.loaded.length===3",timeout=30000)
            (out/'soul-isolated-docker.json').write_text(json.dumps({'ready':page.evaluate('soulMetrics()'),'image':image},indent=2))
        finally:page.close()
    finally:
        subprocess.run(['docker','rm','-f',name],capture_output=True,timeout=30)
        subprocess.run(['docker','image','rm',image],capture_output=True,timeout=30)

if __name__=='__main__':
    import sys,os
    from urllib.parse import urlsplit
    from playwright.sync_api import sync_playwright
    base=sys.argv[1].rstrip('/')
    assert urlsplit(base).hostname in ('127.0.0.1','localhost')
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        try: exercise_soul(browser,base,Path(os.environ.get('RF_UI_EVIDENCE','artifacts/soul')))
        finally: browser.close()
