"""Playwright browser regression; real Three.js if reachable, isolated DOM orientation otherwise.
Usage: python browser_test.py ../road_fury_v10_18.html [--chromium /path/to/chromium] [--output browser_results.json]
"""
import argparse,json,re,threading,contextlib,functools,os
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser();ap.add_argument('html',type=Path);ap.add_argument('--chromium',default=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').exists() else None));ap.add_argument('--output',type=Path,default=Path('browser_results.json'));ap.add_argument('--matrix',action='store_true',help='Run additional 12 maps x 5 modes real-engine startup/finish smoke tests');a=ap.parse_args(); html=a.html.resolve(); source=html.read_text(); results=[]; diagnostics={}
def test(name,fn):
 try: fn();results.append({'name':name,'status':'PASS'})
 except Exception as e:results.append({'name':name,'status':'FAIL','error':str(e)[:500]})
def check(x,msg='assertion failed'):
 if not x:raise AssertionError(msg)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(html.parent)));threading.Thread(target=server.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{server.server_port}/{html.name}?qa=1'
with sync_playwright() as p:
 opts={'headless':True,'args':['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']};
 if a.chromium:opts['executable_path']=a.chromium
 b=p.chromium.launch(**opts);pg=b.new_page(viewport={'width':900,'height':600});errors=[];failed=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('requestfailed',lambda r:failed.append({'url':r.url,'failure':r.failure}));
 try:
  pg.goto(url,wait_until='domcontentloaded',timeout=14000);pg.wait_for_function('window.roadQA !== undefined',timeout=6000);loaded=True
 except Exception as e:loaded=False;diagnostics['startup_error']=str(e)[:400]
 diagnostics['request_failures']=failed;diagnostics['page_errors']=errors;diagnostics['engine_loaded']=loaded
 try:
  probe=b.new_page();probe.set_content('<canvas></canvas>');diagnostics['standalone_webgl2']=probe.evaluate('!!document.querySelector("canvas").getContext("webgl2")');probe.close()
 except Exception:diagnostics['standalone_webgl2']=None
 if loaded:
  test('real engine startup',lambda:check(pg.locator('#loading').inner_text()=='3D 引擎已就绪'))
  def performance_streaming():
   pg.evaluate("roadQA.start('road')");pg.evaluate('roadQA.step(1)');first=pg.evaluate('roadQA.diagnostic()');check(first['version']=='12.0-RC' and first['chunkCount']>=30 and first['performance']['batchedMeshes']>0,str(first));pg.evaluate('roadQA.step(12)');second=pg.evaluate('roadQA.diagnostic()');check(second['chunkCount']>=first['chunkCount'] and second['performance']['pendingChunks']<=first['performance']['pendingChunks']);pg.evaluate('roadQA.scenario({d:2400,v:0,clearTraffic:true})');pg.evaluate('roadQA.step(1)');third=pg.evaluate('roadQA.diagnostic()');check(third['chunkCount']>=30 and pg.evaluate('roadQA.state().finite'),str(third));check(third['performance']['steps']>=1 and third['performance']['simulationMs']>=0)
  test('real streamed chunks, teleport and CPU diagnostics',performance_streaming)
  def quality_repeat_menu():
   for _ in range(3):
    pg.evaluate("roadQA.start('road')");pg.evaluate('roadQA.step(2)');check(pg.evaluate('roadQA.diagnostic().chunkCount')>=30);pg.evaluate('roadQA.menu()');pg.evaluate('roadQA.step(2)');check(pg.evaluate('roadQA.diagnostic().chunkCount')==0);check(pg.evaluate('roadQA.diagnostic().performance.pendingChunks')==0)
   before=pg.evaluate('localStorage.getItem("rf11settings")');pg.locator('#quality').select_option('mid');check(pg.evaluate('localStorage.getItem("rf11settings")')==before);pg.locator('#quality').select_option('high');pg.locator('#saveOpen').click();check(pg.locator('#saveDialog').is_visible());pg.locator('#saveClose').click()
  test('real repeated race menu cleanup and QA settings isolation',quality_repeat_menu)
  state=lambda:pg.evaluate('roadQA.state()')
  def step(n): pg.evaluate('(n)=>roadQA.step(n)',n)
  def scenario(**kw):pg.evaluate('(s)=>roadQA.scenario(s)',kw)
  def start(m):pg.evaluate('(m)=>roadQA.start(m)',m)
  def key(k,on):pg.evaluate('([k,on])=>roadQA.keys(k,on)',[k,on])
  def countdown_check():
   pg.evaluate("roadQA.start('road',true)");key('w',True);step(30);st=state();check(st['countdown']>0 and st['d']==0 and st['raceSeconds']==0,str(st));pg.evaluate('roadQA.pause()');before=state()['countdown'];step(15);check(state()['countdown']==before);pg.evaluate('roadQA.resume()');key('w',True);step(180);check(state()['countdown']==0 and state()['d']>0);key('w',False)
  test('real countdown pause, start and drive',countdown_check)
  def startup_grid_check():
   for v in ['chase','near','rider']:
    pg.evaluate('roadQA.menu()');pg.locator('#cameraMode').select_option(v);pg.evaluate("roadQA.start('road',true)");step(1);st=state();check(st['countdown']>0 and st['riderVisible'] and st['d']==0,str(st));check(all(t['positionError']<1e-6 for t in st['trafficGrid']),str(st['trafficGrid']));check(all(not t['visible'] or abs(t['d'])>100 for t in st['trafficGrid']));step(190);st=state();check(st['countdown']==0 and st['cameraMode']==v and st['riderVisible']==(v!='rider'),str(st))
   pg.evaluate('roadQA.menu()');pg.locator('#cameraMode').select_option('chase')
  test('real startup traffic transforms and chase camera in all views',startup_grid_check)

  def solo_modes():
   pg.evaluate('roadQA.menu()');pg.locator('#raceType').select_option('free');start('road');scenario(d=6001,v=25,clearTraffic=True);step(2);st=state();check(st['activeRivals']==0 and st['activeTraffic']==0 and not st['finished'] and st['d']>6000,str(st));before=st['cash'];scenario(finish=True);check(not state()['finished'] and state()['cash']==before)
   pg.evaluate('roadQA.menu()');pg.locator('#raceType').select_option('time');start('road');check(state()['activeRivals']==0);before=state()['cash'];scenario(finish=True);step(50);check(state()['finished'] and state()['cash']==before and pg.locator('#resultRank').inner_text()=='计时')
   pg.evaluate('roadQA.menu()');pg.locator('#raceType').select_option('item');start('road');check(state()['activeRivals']==20 and state()['activeTraffic']>0)
  test('real solo sessions and restoration of racing',solo_modes)
  if a.matrix:
   for map_id in ['road','rift','jungle','india','tibet','desert','cyber','heaven','lava','alien','candy','ocean']:
    for mode_id in ['item','classic','pure','time','free']:
     def matrix_case(m=map_id,mode=mode_id):
      pg.evaluate('roadQA.menu()');pg.locator('#raceType').select_option(mode);start(m);step(2);st=state();check(st['finite'] and st['mode']==m and st['raceType']==mode,str(st));check(st['activeRivals']==(20 if mode in ['item','classic','pure'] else 0));check((st['activeTraffic']>0)==(mode in ['item','classic','pure']));before=st['cash'];scenario(d=6001,v=10,clearTraffic=True);step(2);st=state();check(st['finite'] and st['finished']==(mode!='free'),str(st));cash=st['cash'];step(2);check(state()['cash']==cash);check((cash>before)==(mode in ['item','classic','pure']));pg.evaluate('roadQA.menu()');check(pg.evaluate('roadQA.diagnostic().chunkCount')==0)
     test('real engine matrix '+map_id+'/'+mode_id,matrix_case)
   pg.locator('#raceType').select_option('item')
  def camera_modes():
   start('road');key('v',True);key('v',False);step(1);check(state()['cameraMode']=='near');key('v',True);key('v',False);step(1);check(state()['cameraMode']=='rider' and not state()['riderVisible']);key('v',True);key('v',False);step(1);check(state()['cameraMode']=='chase' and state()['riderVisible'])
  test('real camera cycle and rider visibility',camera_modes)
  def replay_check():
   pg.evaluate('roadQA.menu()');pg.locator('#raceType').select_option('time');pg.locator('#cameraMode').select_option('rider');start('road');scenario(d=500,v=40,clearTraffic=True);key('w',True);step(90);check(pg.locator('#riderInstruments').is_visible());key('w',False);scenario(d=5998,v=40,clearTraffic=True);step(60);check(state()['finished']);before=state()['d'];pg.locator('#resultReplay').click();check(pg.locator('#clipChoice option').count()>0);pg.locator('#clipView').select_option('map');pg.locator('#clipRate').select_option('0.5');pg.wait_for_timeout(200);check('二维轨迹' in pg.locator('#clipStatus').inner_text());pg.locator('#clipView').select_option('side');pg.wait_for_timeout(200);check(pg.locator('#clip3D canvas').count()==1 or '3D不可用' in pg.locator('#clipStatus').inner_text());pg.locator('#clipClose').click();check(pg.locator('#clip3D canvas').count()==0 and state()['d']==before);pg.evaluate('roadQA.menu()');pg.locator('#cameraMode').select_option('chase');pg.locator('#raceType').select_option('item')
  test('real cockpit and replay playback, isolation, fallback and disposal',replay_check)


  for m in ['road','jungle','rift','india','tibet','desert','cyber','heaven','lava','alien','candy','ocean']:
   def maptest(m=m):
    start(m);step(2);st=state();check(st['mode']==m and st['rivals']==20 and st['finite']);check(pg.locator('#realm').inner_text()!='')
   test('actual engine map: '+m,maptest)
  pg.evaluate('roadQA.menu()');pg.locator('#wardrobeOpen').click()
  for el in pg.locator('[data-outfit]').all():
   outfit=el.get_attribute('data-outfit')
   def outfit_test(el=el,outfit=outfit):
    el.click();check(el.get_attribute('aria-pressed')=='true');audit=pg.evaluate('roadQA.artAudit()');check(audit['outfit']==outfit and audit['finite'] and audit['preview'] and 0<audit['triangles']<100000,str(audit))
   test('wardrobe '+outfit,outfit_test)
  pg.locator('#wardrobeClose').click()
  def texture_test():
   pg.wait_for_function('Object.values(roadQA.artAudit().textureStatus).every(Boolean)',timeout=10000)
  test('local art textures loaded in real engine',texture_test)
  for v in ['sport','cruiser','cloud','hover','trike']:
   def vt(v=v):pg.evaluate('roadQA.menu()');pg.locator('#vehicleChoice' if pg.locator('#vehicleChoice').count() else '#vehicleSelect').select_option(v);start('road');step(1);check(state()['finite'])
   test('vehicle '+v,vt)
  def drive():
   start('road');scenario(clearTraffic=True);key('w',True);step(60);key('w',False);check(state()['v']>5);check(state()['d']>0)
  test('driving acceleration',drive)
  def reverse():
   scenario(d=100,v=0,clearTraffic=True);key('s',True);step(60);key('s',False);check(state()['v']<0 and state()['d']<100)
  test('reverse',reverse)
  def jump():
   scenario(d=100,v=25,nitro=100,clearTraffic=True);key(' ',True);key(' ',False);check(abs(state()['nitro']-85)<1);step(15);check(state()['jumpY']>0)
  test('15% jump and altitude',jump)
  def crash():
   start('road');scenario(d=100,v=70,clearTraffic=True,crash=True);check(state()['down']);step(480);check(not state()['down'] and state()['running'] and not state()['finished'])
  test('fall and automatic recovery',crash)
  def finish():
   start('road');scenario(finish=True);st=state();check(st['finished']);step(50);check(state()['result']);cash=state()['cash'];step(60);check(state()['cash']==cash);pg.locator('#resultRetry').click();check(not state()['finished'])
  test('finish, reward once and retry',finish)
  def rift():
   start('rift');scenario(d=1251,v=30,clearTraffic=True);step(1);check(state()['realm']==1)
  test('fixed portal transition',rift)
  def branch_drive():
   start('road');scenario(d=700,x=-15,v=25,clearTraffic=True);step(4);st=state();check(st['x']<-8 and st['d']>700 and not st['down'],str(st));audit=pg.evaluate('roadQA.routeAudit()');check(audit['surface']['id']=='branch');check('岔路' in pg.locator('#routeHUD').inner_text());scenario(d=1118,x=-4.5,v=25,clearTraffic=True);step(10);check(state()['d']>1120 and abs(state()['x'])<=8)
  test('real engine branch drive and merge',branch_drive)
  def branch_reverse():
   start('road');scenario(d=700,x=-15,v=0,clearTraffic=True);key('s',True);step(60);key('s',False);check(state()['d']<700 and state()['x']<-8 and state()['v']<0)
  test('real engine branch reverse',branch_reverse)
  def branch_rescue():
   start('road');scenario(d=700,x=-15,v=20,clearTraffic=True,crash=True);old=state()['d'];check(pg.evaluate('roadQA.rescue()'));st=state();check(st['d']<=old and not st['down'] and st['v']==0)
  test('real engine branch rescue without advance',branch_rescue)
  def crossing_fail():
   start('road');scenario(d=938,x=0,v=40,nitro=100,clearTraffic=True);step(12);st=state();check(st['d']<940 and st['down'] and st['running'],str(st));check(pg.evaluate('roadQA.rescue()'));check(state()['d']<=st['d'] and not state()['down'])
  test('real engine gap failed crossing and rescue',crossing_fail)
  def crossing_detour():
   start('road');scenario(d=936,x=5.5,v=40,clearTraffic=True);key('w',True);step(30);key('w',False);st=state();check(st['d']>950 and not st['down'],str(st))
  test('real engine gap side deck traversal',crossing_detour)
  def crossing_leap():
   start('road');scenario(d=931,x=0,v=55,nitro=100,clearTraffic=True);key(' ',True);key(' ',False);key('w',True);step(30);key('w',False);st=state();check(st['d']>950 and not st['down'] and st['nitro']<95,str(st))
  test('real engine gap leap',crossing_leap)

  def crest():
   start('road');scenario(d=760,x=0,v=80,nitro=100,clearTraffic=True);key('w',True);step(30);key('w',False);st=state();check(st['naturalFlights']>=1 and st['jumpY']>0 and st['nitro']>=99,str(st));step(240);check(state()['jumpY']<.1 and state()['finite'],str(state()))
  test('natural crest flight, no nitro cost and landing',crest)
  def low_crest():
   start('road');scenario(d=760,x=0,v=20,clearTraffic=True);step(180);check(state()['naturalFlights']==0 and state()['finite'])
  test('low speed crosses crest without natural launch',low_crest)
  def quality_budget():
   start('road');pg.evaluate("document.getElementById('quality').value='low';document.getElementById('quality').dispatchEvent(new Event('change'))");step(2);d=pg.evaluate('roadQA.diagnostic()');check(d['chunkCount']<=60 and not d['renderProfile']['bloom']);pg.evaluate("document.getElementById('quality').value='high';document.getElementById('quality').dispatchEvent(new Event('change'))");step(2);d=pg.evaluate('roadQA.diagnostic()');check(d['chunkCount']==100 and d['renderProfile']['bloom'])
  test('quality budget rebuilds road chunks',quality_budget)

  def climate_cycle():
   pg.evaluate("document.getElementById('climateMode').value='auto'");start('road');scenario(d=2150,v=0,clearTraffic=True);step(120);d=pg.evaluate('roadQA.diagnostic().climate');check(d['phase']=='storm' and d['visual']['rain']>.5,str(d));scenario(d=1000,v=0,clearTraffic=True);step(2);check(pg.evaluate('roadQA.diagnostic().climate.phase')=='storm');pg.evaluate('roadQA.pause()');old=pg.evaluate('roadQA.diagnostic().climate.clock');step(30);check(pg.evaluate('roadQA.diagnostic().climate.clock')==old)
  test('real engine climate progress, rain transition and pause',climate_cycle)
  def climate_fixed():
   pg.evaluate("document.getElementById('climateMode').value='night'");start('desert');step(2);check(pg.evaluate('roadQA.diagnostic().climate.phase')=='night');pg.evaluate("dispatchEvent(new KeyboardEvent('keydown',{key:'t'}));dispatchEvent(new KeyboardEvent('keyup',{key:'t'}))");step(120);d=pg.evaluate('roadQA.diagnostic().climate');check(d['phase']=='storm' and d['visual']['kind']=='dust' and d['visual']['rain']==0,str(d));pg.evaluate("document.getElementById('climateMode').value='auto'");start('road');step(2);check(pg.evaluate('roadQA.diagnostic().climate.phase')=='dawn')
  test('real engine fixed weather, manual override, dry-map storm and reset',climate_fixed)

  def vehicle_rig():
   start('road');scenario(d=150,v=45,clearTraffic=True);key('w',True);key('shift',True);step(30);key('shift',False);key('w',False);a=pg.evaluate('roadQA.vehicleAudit()');check(a['pitch']<-.10 and a['geometryCache']==4,str(a))
   key('s',True);step(15);key('s',False);b=pg.evaluate('roadQA.vehicleAudit()');check(b['brake']>.5 and b['tail']>a['tail'] and b['pitch']>a['pitch'],str(b))
   scenario(crash=True);step(2);c=pg.evaluate('roadQA.vehicleAudit()');check(abs(c['pitch'])<.001 and c['tail']<1,str(c));check(pg.evaluate('roadQA.rescue()'));d=pg.evaluate('roadQA.vehicleAudit()');check(abs(d['pitch'])<.001 and d['brake']==0,str(d))
  test('real engine rider tuck, brake lamp, crash and rescue pose',vehicle_rig)

  test('no uncaught JS errors',lambda:check(not errors,str(errors)))
 else:
  results.append({'name':'real Three.js startup and 12 maps, wardrobe, gameplay, completion','status':'BLOCKED','error':diagnostics['startup_error']})
 # Isolated actual browser DOM: remove WebGL-dependent module; use original viewport code and CSS unchanged.
 layout_html=re.sub(r'<script type="module"[^>]*>.*?</script>','',source,flags=re.S);layout_html=re.sub(r'<script type="importmap">.*?</script>','',layout_html,flags=re.S)
 for path in ['styles/base.css','styles/refined.css']:layout_html=layout_html.replace(f'<link rel="stylesheet" href="{path}">','<style>'+(html.parent/path).read_text()+'</style>')
 for path in ['src/viewport.js','src/ui.js','src/boot.js']:layout_html=layout_html.replace(f'<script src="{path}"></script>','<script>'+(html.parent/path).read_text()+'</script>')
 for width,height,mob in [(390,844,True),(844,390,True),(360,640,True),(1280,720,False)]:
  page=b.new_page(viewport={'width':width,'height':height},is_mobile=mob,has_touch=mob,**({'user_agent':'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile Safari/604.1'} if mob else {}));page.set_content(layout_html,wait_until='domcontentloaded');
  def layout():
   dims=page.evaluate('([w,h,m])=>{document.body.classList.toggle("mobile",m);roadViewport.enter();return [roadViewport.width,roadViewport.height,roadViewport.rotated]}',[width,height,mob]);check(dims==[max(width,height) if mob else width,min(width,height) if mob else height,mob and width<height],str(dims))
  test(f'DOM viewport {width}x{height} mobile={mob}',layout)
  def mapping():
   p0=page.evaluate('roadViewport.point(30,50)');expected={'x':50,'y':width-30} if mob and width<height else {'x':30,'y':50};check(p0==expected,str(p0))
  test(f'pointer transform {width}x{height}',mapping)
  def menu():
   check(page.evaluate('()=>{roadViewport.leave();return !roadViewport.rotated && roadViewport.width===innerWidth && roadViewport.height===innerHeight}') )
  test(f'restore menu {width}x{height}',menu)
  if mob and width<height:
   def rotate():
    page.evaluate('roadViewport.enter()');page.set_viewport_size({'width':height,'height':width});page.wait_for_timeout(300);check(page.evaluate('!roadViewport.rotated && roadViewport.width===innerWidth'));page.set_viewport_size({'width':width,'height':height});page.wait_for_timeout(300);check(page.evaluate('roadViewport.rotated && roadViewport.width===innerHeight'))
   test(f'live rotation both directions {width}x{height}',rotate)
  page.close()
 b.close()
server.shutdown();summary={k:sum(x['status']==k for x in results) for k in ['PASS','FAIL','BLOCKED']};report={'summary':summary,'diagnostics':diagnostics,'results':results};a.output.write_text(json.dumps(report,ensure_ascii=False,indent=2));print(json.dumps(report,ensure_ascii=False,indent=2));raise SystemExit(1 if summary['FAIL'] else 2 if summary['BLOCKED'] else 0)
