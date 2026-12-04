
"""Opt-in real-rAF game benchmark. Local isolated QA only; no production saves.
Software mode checks functionality, NOT hardware performance.
"""
import argparse
import json
import math
import time
from pathlib import Path
from urllib.parse import urlsplit

MAPS = ('road','india','tibet','desert','jungle','heaven','lava','candy','rift','cyber','alien','ocean','sakura','egypt','moon','giant','tropical','carnival')
PRESETS = {
    'eco': ('low','30','0.75','smooth'),
    'balanced30': ('mid','30','1','clarity'),
    'balanced60': ('mid','60','1','clarity'),
    'hd60': ('high','60','1.25','clarity'),
    'hd90': ('high','90','1.25','clarity'),
    'hd120': ('high','120','1.25','clarity'),
    'auto': ('high','auto','auto','clarity'),
}
def matrix(suite):
    if suite == 'smoke':
        return [(m,'eco','free') for m in MAPS]+[('road',p,'pure' if p=='hd60' else 'free') for p in PRESETS if p!='eco']
    if suite == 'full':
        return [(m,p,'pure' if p=='hd60' else 'free') for m in MAPS for p in PRESETS]
    if suite == 'rebirth-gpu':
        return [(m,p,'free') for m in ('road','jungle','cyber') for p in ('eco','hd60')]
    if suite == 'rebirth':
        return [(m,p,'pure') for m in ('road','jungle','cyber') for p in ('eco','hd60')]
    return [(m,p,'free') for m in ('road','jungle','cyber') for p in ('eco','hd60')]

def check_capture(c, preset):
    quality,cap,_,_=PRESETS[preset]
    assert c['schema']==2 and c['config']['quality']==quality and c['config']['frameLimit']==cap,c
    assert c['frame']['count']>=2 and math.isfinite(c['frame']['fps']) and c['frame']['fps']>0,c
    assert c['metrics']['drawCalls']['max']>0 and c['metrics']['triangles']['max']>0,c
    assert c['pacing']['draws']<=c['pacing']['callbacks'] and c['resourceTrend']['total']>0,c
    if cap!='auto':
        # Generous timing tolerance on a short sample; not a hardware target.
        assert c['frame']['fps']<=float(cap)*1.25+2,c

def target_assessment(c, preset, hardware):
    cap=PRESETS[preset][1]
    if not hardware: return {'status':'not-assessed-software'}
    if cap=='auto': return {'status':'no-explicit-target'}
    f=c['frame']
    if f['count']<120: return {'status':'insufficient-samples','samples':f['count']}
    fps=float(cap);budget=1000/fps
    checks={'meanFps':f['fps']>=fps*.90,'low1':f['low1']>=fps*.75,'p95':f['p95']<=budget*1.5,'p99':f['p99']<=budget*2}
    return {'status':'within-proposed-target' if all(checks.values()) else 'below-proposed-target','requestedFps':fps,'checks':checks,'note':'Last rolling window only. Hardware and display refresh capability require independent verification.'}

def main():
    a=argparse.ArgumentParser(description=__doc__)
    a.add_argument('base');a.add_argument('--suite',choices=('smoke','full','soak','rebirth','rebirth-gpu'),default='smoke')
    a.add_argument('--seconds',type=float,help='measurement wall seconds per case (default smoke 0, full/rebirth 20, soak 600)')
    a.add_argument('--fixed-view',action='store_true',help='stationary scene with real rAF; REBIRTH GPU suite only')
    a.add_argument('--sector',choices=('legacy','batch'),default='legacy',help='isolated REBIRTH GPU suite only')
    a.add_argument('--repeats',type=int,default=1,help='repeat each case; use 3 for comparable GPU study')
    a.add_argument('--hardware',action='store_true',help='request headful browser without forced software flags; hardware use not verified')
    a.add_argument('--width',type=int,default=640);a.add_argument('--height',type=int,default=360)
    a.add_argument('--device-label',default='unspecified');a.add_argument('--output',type=Path,default=Path('performance-report.json'))
    args=a.parse_args();base=args.base.rstrip('/');u=urlsplit(base)
    if u.scheme not in ('http','https') or u.hostname not in ('localhost','127.0.0.1') or u.username or u.password or u.query or u.fragment:
        a.error('Use an isolated loopback game instance only.')
    seconds=args.seconds if args.seconds is not None else {'smoke':0,'full':20,'soak':600,'rebirth':20,'rebirth-gpu':20}[args.suite]
    if not math.isfinite(seconds) or not 0<=seconds<=900 or not 320<=args.width<=2560 or not 180<=args.height<=1440:
        a.error('Invalid measurement duration or viewport.')
    if not 1<=args.repeats<=5 or ((args.sector!='legacy' or args.fixed_view) and args.suite!='rebirth-gpu'):
        a.error('Invalid repeats/sector combination.')
    from playwright.sync_api import sync_playwright
    report={'schema':1,'suite':args.suite,'deviceLabel':args.device_label,'mode':'hardware-requested-unverified' if args.hardware else 'software-swiftshader',
            'sector':args.sector,'repeats':args.repeats,'fixedView':args.fixed_view,'viewport':[args.width,args.height],'secondsPerCase':seconds,'cases':[],'complete':False,
            'note':'Actual game rAF samples; no minimum FPS gate. Rolling 600-frame capture, resource counts are not memory bytes. QA uses fixed initial conditions, not a deterministic replay.'}
    args.output.parent.mkdir(parents=True,exist_ok=True)
    def save(): args.output.write_text(json.dumps(report,ensure_ascii=False,indent=2,allow_nan=False),encoding='utf-8')
    save()
    with sync_playwright() as p:
        flags=['--no-sandbox'] if args.hardware else ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
        browser=p.chromium.launch(headless=not args.hardware,args=flags)
        try:
            page=browser.new_page(viewport={'width':args.width,'height':args.height},device_scale_factor=1,service_workers='block')
            page.set_default_timeout(60000)
            errors=[];bad=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('console',lambda m:errors.append(m.text) if m.type=='error' and ('Shader Error' in m.text or 'VALIDATE_STATUS' in m.text) else None)
            page.on('response',lambda r:bad.append(f'{r.status} {r.url}') if r.status>=400 and r.url.startswith(base+'/') else None)
            query='/?qa=1&rebirth=1'+('&gpu=1' if args.sector=='batch' else '') if args.suite=='rebirth-gpu' else '/?qa=1'
            page.goto(base+query,wait_until='domcontentloaded',timeout=120000)
            page.wait_for_function('window.roadEngineReady===true && !!window.roadQA',timeout=120000)
            report['browser']=browser.version
            if args.suite=='rebirth-gpu': report['device']=page.evaluate('roadQA.gpuDeviceAudit()')
            for map_id,preset,mode,repeat in [(m,p,t,r+1) for m,p,t in matrix(args.suite) for r in range(args.repeats)]:
                item={'repeat':repeat,'map':map_id,'preset':preset,'raceType':mode,'status':'running'}
                report['cases'].append(item);save()
                print(f'RUN {map_id}/{preset}/{mode}',flush=True)
                try:
                    q,cap,scale,policy=PRESETS[preset]
                    page.evaluate("""([map,q,cap,scale,policy,mode,fixed])=>{
                      roadQA.menu();
                      const set=(id,value)=>{const e=document.getElementById(id);if(e.type==='checkbox')e.checked=value;else e.value=value;e.dispatchEvent(new Event('change'));};
                      set('quality',q);set('frameLimit',cap);set('resolutionScale',scale);set('renderPolicy',policy);
                      set('smoothMode',false);set('postAA','auto');set('sharpenMode','auto');set('climateMode','day');
                      set('raceType',mode);set('raceDistance','6000');set('autoGas',!fixed);set('randomRifts',false);set('ghostToggle',false);set('cameraMode','chase');
                      set('vehicleChoice','sport');document.querySelector('[data-outfit=classic]').click();
                      if(!roadQA.diagnostic().capture.enabled)document.getElementById('debugToggle').click();
                      roadQA.start(map);roadQA.scenario({d:240,x:0,v:fixed?0:25,clearTraffic:mode==='free'});roadQA.perfLive();
                    }""",[map_id,q,cap,scale,policy,mode,args.fixed_view])
                    page.wait_for_function('roadQA.diagnostic().capture.frame.count>=2',polling=250,timeout=60000)
                    if args.suite=='rebirth-gpu':
                        page.wait_for_function('roadQA.gpuTextureAudit().ready',polling=100,timeout=60000)
                        page.wait_for_function('roadQA.diagnostic().capture.frame.count>=10 && roadQA.diagnostic().performance.pendingChunks===0',polling=250,timeout=120000)
                    start_state=page.evaluate('roadQA.state()')
                    page.evaluate('roadQA.perfReset()')
                    start=time.monotonic()
                    page.wait_for_function('roadQA.diagnostic().capture.frame.count>=3',polling=250,timeout=60000)
                    windows=[]
                    while time.monotonic()-start<seconds:
                        page.wait_for_timeout(min(5000,max(1,(seconds-(time.monotonic()-start))*1000)))
                        d=page.evaluate('roadQA.diagnostic()')
                        if d['capture']['frame']['count']>=2:
                            c=d['capture'];windows.append({'wallSeconds':round(time.monotonic()-start,2),'config':c['config'],'frame':c['frame'],'gpu':c['gpu'],'resourceTrend':c['resourceTrend']['last'],'engine':d['engine']})
                        if d['contextLost'] or d['errors'] or errors or bad or d['finished']: break
                    d=page.evaluate('roadQA.diagnostic()');s=page.evaluate('roadQA.state()');c=d['capture']
                    item.update(capture=c,engine=d['engine'],windows=windows,distance=s['d'],raceSeconds=s['raceSeconds'],finished=s['finished'],droppedSeconds=d['performance']['droppedSeconds'])
                    check_capture(c,preset)
                    item['targetAssessment']=target_assessment(c,preset,args.hardware)
                    if args.suite=='rebirth-gpu':
                        item['sectorAudit']=d['gpuSectors'];item['sampleSufficient']=time.monotonic()-start>=20 and seconds>=20 and c['frame']['count']>=120;item['measuredWallSeconds']=round(time.monotonic()-start,3);item['startDistance']=start_state['d'];item['startRaceSeconds']=start_state['raceSeconds']
                        assert c['config']['gpuSector']==(args.sector=='batch'),c['config']
                    assert s['finite'] and d['chunkCount']>0 and not d['contextLost'] and not d['errors'] and not errors and not bad,(s,d['errors'],errors,bad)
                    cleanup=page.evaluate("""()=>{roadQA.menu();roadQA.step(1);const d=roadQA.diagnostic();return {chunks:d.chunkCount,pending:d.performance.pendingChunks,geometries:d.geometries,textures:d.textures,contextLost:d.contextLost};}""")
                    item['cleanup']=cleanup;assert cleanup['chunks']==cleanup['pending']==cleanup['contextLost']==0,cleanup
                    item['status']='pass'
                    print(f"PASS {map_id}/{preset}: {c['frame']['fps']:.1f} observed FPS (not a target), cleanup OK",flush=True)
                except Exception as e:
                    item['status']='failed';item['error']=str(e)[:4000];item['pageErrors']=errors[-10:];item['badResponses']=bad[-10:];raise
                finally: save()
            report['complete']=True;save()
        finally: browser.close()

if __name__=='__main__': main()
