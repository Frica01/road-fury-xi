"""Actual Chromium UI tests, no GPU. Inline local assets solely for isolated browser testing."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re,base64,json,os
root=Path(__file__).resolve().parents[1]
s=(root/'index.html').read_text();s=re.sub(r'<script type="(?:module|importmap)"[^>]*>.*?</script>','',s,flags=re.S)
for path in ('styles/base.css','styles/refined.css'):s=s.replace(f'<link rel="stylesheet" href="{path}">','<style>'+(root/path).read_text()+'</style>')
for path in ('src/viewport.js','src/ui.js'):s=s.replace(f'<script src="{path}"></script>','<script>'+(root/path).read_text()+'</script>')
s=s.replace('<script src="src/boot.js"></script>','')
assets={str(f.relative_to(root)):'data:image/svg+xml;base64,'+base64.b64encode(f.read_bytes()).decode() for f in (root/'assets').rglob('*.svg')}
shim='<script>const testAssets='+json.dumps(assets)+''';const original=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');Object.defineProperty(HTMLImageElement.prototype,'src',{get:original.get,set(v){original.set.call(this,testAssets[v]||v)}});</script>''';s=s.replace('</head>',shim+'</head>')
for path,uri in assets.items():s=s.replace('src="'+path+'"','src="'+uri+'"')
results=[]
def test(name,fn):
 try:fn();results.append({'name':name,'status':'PASS'});print('PASS',name,flush=True)
 except Exception as e:results.append({'name':name,'status':'FAIL','error':str(e)});print('FAIL',name,e,flush=True)
with sync_playwright() as p:
 opts={'headless':True,'args':['--no-sandbox']};exe=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium')
 if Path(exe).exists():opts['executable_path']=exe
 b=p.chromium.launch(**opts)
 for name,w,h,mob in [('desktop',1440,900,False),('phone portrait',390,844,True),('phone landscape',844,390,True)]:
  page=b.new_page(viewport={'width':w,'height':h},is_mobile=mob,has_touch=mob,**({'user_agent':'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile Safari/604.1'} if mob else {}));errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_default_timeout(3000);page.set_content(s,wait_until='load')
  def maps():
   assert page.locator('[data-scene]').count()==12
   for card in page.locator('[data-scene]').all():
    card.click();assert card.get_attribute('aria-pressed')=='true';assert page.locator('#sceneName').inner_text()==card.locator('.map-name').inner_text();assert page.locator('#sceneArt').evaluate('(i)=>i.complete&&i.naturalWidth>0')
   page.locator('[data-scene=rift]').click()
  test(name+' 12 maps select and load',maps)
  def fit():
   assert page.evaluate('document.querySelector("#overlay").scrollWidth<=document.querySelector("#overlay").clientWidth+1');assert page.locator('#start').is_disabled();page.locator('#start').scroll_into_view_if_needed();assert page.locator('#start').is_visible()
  test(name+' menu fit, scroll, start lock',fit)
  def climate():
   for mode in ['day','night','storm','fog','auto']:
    page.select_option('#climateMode',mode);assert page.locator('#climateMode').input_value()==mode
  test(name+' dynamic and fixed weather selector',climate)
  def ghost():
   assert page.locator('#ghostToggle').is_checked();page.locator('#ghostToggle').uncheck();assert not page.locator('#ghostToggle').is_checked();page.locator('#ghostToggle').check();assert not page.locator('#countdownHUD').is_visible()
  test(name+' ghost option and hidden countdown',ghost)
  def smooth():
   assert page.locator('#smoothMode').is_checked();page.locator('#smoothMode').uncheck();assert not page.locator('#smoothMode').is_checked();page.locator('#smoothMode').check();assert page.locator('#quality').input_value()=='high'
  test(name+' adaptive smooth option and high default',smooth)
  def sessions():
   for mode in ['item','classic','pure','time','free']:
    page.select_option('#raceType',mode);assert page.locator('#raceType').input_value()==mode;assert page.locator('#weaponChoice').is_disabled()==(mode in ['pure','time','free']);assert page.locator('#ghostToggle').is_disabled()==(mode=='free');assert page.locator('#modeDescription').inner_text()
   page.select_option('#raceType','item');assert not page.locator('#weaponChoice').is_disabled()
   for sel,val in [('cameraMode','rider'),('paintChoice','ice'),('rimChoice','gold'),('flameChoice','violet')]:
    page.select_option('#'+sel,val);assert page.locator('#'+sel).input_value()==val
  test(name+' race mode and customization selections',sessions)

  def outfits():
   page.locator('#wardrobeOpen').click();assert page.locator('#wardrobe').is_visible();assert page.locator('[data-outfit]').count()==11
   for card in page.locator('[data-outfit]').all():
    card.click();assert card.get_attribute('aria-pressed')=='true';assert page.locator('#wardrobeName').inner_text()==card.locator('.avatarName').inner_text();assert page.locator('#wardrobePortrait').evaluate('(i)=>i.complete&&i.naturalWidth>0')
   page.locator('[data-outfit=iron]').click();assert page.evaluate('document.querySelector("#wardrobe").scrollWidth<=document.querySelector("#wardrobe").clientWidth+1');page.locator('#wardrobeClose').click();assert '钢铁侠' in page.locator('#wardrobeLabel').inner_text()
  test(name+' 11 portraits and wardrobe selection',outfits)
  def controls():
   page.evaluate('document.body.classList.add("playing");roadViewport.enter()')
   for choice,expected in [('desktop',False),('touch',True),('auto',mob)]:
    page.select_option('#controlMode',choice);assert page.evaluate('roadViewport.mobile')==expected;assert page.evaluate('roadViewport.rotated')==(expected and w<h);assert page.evaluate('getComputedStyle(document.querySelector("#touch")).display!=="none"')==expected
   page.evaluate('roadViewport.leave();document.body.classList.remove("playing")');assert not page.evaluate('roadViewport.rotated')
  test(name+' control modes and rotation',controls)
  def result():
   page.evaluate('document.querySelector("#overlay").style.display="none";document.querySelector("#raceResult").hidden=false');assert page.locator('#resultRetry').is_visible() and page.locator('#resultMenu').is_visible() and page.locator('#resultReplay').is_visible();assert page.evaluate('document.querySelector("#resultPanel").scrollWidth<=document.querySelector("#resultPanel").clientWidth+1');page.evaluate('document.querySelector("#overlay").style.display="grid";document.querySelector("#raceResult").hidden=true')
  test(name+' result layout',result)
  def backup_ui():
   # Bind the exact local source in isolated closures, without loading Three.js or network URLs.
   def local_module(path,exports):
    code=(root/path).read_text();code=re.sub(r'^import .*?;\s*','',code,flags=re.M);code=re.sub(r'\bexport\s+(?=(?:const|function|let|class)\b)','',code)
    return code+'\nreturn {'+','.join(exports)+'};'
   race=local_module('src/racecraft.js',['validGhost','ghostDistance']);session=local_module('src/session.js',['cleanProgress','cosmeticOptions']);quality=local_module('src/quality.js',['exportBackup','parseBackup','restoreBackup']);menu=re.sub(r'^import .*?;\s*','',(root/'src/quality-menu.js').read_text(),flags=re.M)
   page.evaluate("""([race,session,quality,menu])=>{const map=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}});localStorage.setItem('roadfury8',JSON.stringify({cash:123,level:1,stage:2}));const r=new Function(race)(),s=new Function(session)(),q=new Function('validGhost','ghostDistance','cleanProgress','cosmeticOptions',quality)(r.validGhost,r.ghostDistance,s.cleanProgress,s.cosmeticOptions);new Function('exportBackup','parseBackup','restoreBackup',menu)(q.exportBackup,q.parseBackup,q.restoreBackup);URL.createObjectURL=b=>{window.testBackup=b;return 'blob:mock';};URL.revokeObjectURL=()=>{};HTMLAnchorElement.prototype.click=function(){};}""",[race,session,quality,menu])
   page.locator('#saveOpen').click();assert page.locator('#saveDialog').is_visible();page.locator('#saveExport').click();assert page.evaluate('async()=>JSON.parse(await testBackup.text()).data.roadfury8.cash')==123
   page.locator('#saveImport').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'{}'});page.wait_for_function('document.querySelector("#saveStatus").textContent.includes("导入失败")');assert page.evaluate('JSON.parse(localStorage.getItem("roadfury8")).cash')==123
   page.locator('#saveClose').click();assert not page.locator('#saveDialog').is_visible()
  test(name+' backup dialog export and reject malformed import',backup_ui)
  def recovery_ui():
   page.add_script_tag(content=(root/'src/boot.js').read_text());page.evaluate('roadEngineFailure("测试引擎中断")');assert page.locator('#engineRecovery').is_visible();assert page.locator('#engineRetry').is_visible();assert page.locator('#start').is_disabled();assert '测试引擎中断' in page.locator('#loading').inner_text()
  test(name+' startup recovery controls',recovery_ui)
  def noerrors():assert not errors,errors
  test(name+' no UI JS errors',noerrors)
  if name=='desktop':
   page.evaluate('document.querySelector("#overlay").scrollTop=0');page.screenshot(path=str(root/'tests/menu-preview.png'));page.locator('#wardrobeOpen').click();page.screenshot(path=str(root/'tests/wardrobe-preview.png'))
  page.close()
 b.close()
(root/'tests/ui_results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2));raise SystemExit(any(x['status']=='FAIL' for x in results))
