"""Isolated actual Chromium DOM. Execute real career functions, stub only the 3D runtime."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64, re, json, sys
root=Path(__file__).resolve().parents[1]
s=(root/'index.html').read_text();s=re.sub(r'<script[^>]*>.*?</script>','',s,flags=re.S);s=re.sub(r'<link rel="(?:manifest|apple-touch-icon)"[^>]+>','',s)
for name in ('styles/base.css','styles/refined.css'):
    s=re.sub(r'<link rel="stylesheet" href="'+re.escape(name)+r'(?:\?[^"]*)?">',lambda m:'<style>'+(root/name).read_text()+'</style>',s)
images={f.stem:'data:image/svg+xml;base64,'+base64.b64encode(f.read_bytes()).decode() for f in (root/'assets/maps').glob('*.svg')}
for f in (root/'assets').rglob('*.svg'):
    s=s.replace('src="'+str(f.relative_to(root))+'"','src="data:image/svg+xml;base64,'+base64.b64encode(f.read_bytes()).decode()+'"')
for name in ('src/viewport.js','src/ui.js'):
    s=s.replace('</body>','<script>'+(root/name).read_text()+'</script></body>')
career=(root/'src/career.js').read_text().replace('export ','')
session=re.sub(r"^import .*?;\n",'',(root/'src/session.js').read_text(),flags=re.M).replace('export ','')
game=(root/'src/game.js').read_text();block=game[game.index('function refreshCareer('):game.index('function syncSessionHUD(')]
# Resolve decorative images in the isolated no-HTTP DOM; game code otherwise unchanged.
block=block.replace("art.src='assets/maps/'+event.map+'.svg'","art.src=fixtureImages[event.map]")
fixture='''const $=id=>document.getElementById(id);let save={cash:0},careerActive=null,careerRestore=null,onlineRace=null,running=false,finished=false,qaMode=false,contextUnavailable=false,originalMode='desert',raceType='pure',soloDistance=3000,difficulty=0,raceSeconds=65,kills=3,player={contacts:0,rescues:0},resultDelay=0;
window.roadEngineReady=true;function selectScene(m){originalMode=m;syncSceneCard(m);}function reset(){running=true;finished=false;raceType=$('raceType').value;soloDistance=Number($('raceDistance').value);difficulty=Number($('difficulty').value);$('overlay').style.display='none';}function returnToMenu(){running=false;finished=false;$('overlay').style.display='grid';$('raceResult').hidden=true;restoreCareerSettings();}
for(const r of careerRewards){const o=document.createElement('option');o.value=r.id;$('paintChoice').append(o);}$('raceType').value='classic';$('raceDistance').value='6000';$('difficulty').value='2';selectScene('desert');syncModeDescription();$('careerOpen').disabled=false;'''
js='(()=>{'+career+'\n'+session+'\nconst fixtureImages='+json.dumps(images)+';\n'+fixture+'\n'+block+'''\nrefreshCareer();window.careerFixture={get state(){return {running,finished,active:careerActive?.id??null,mode:originalMode,type:$('raceType').value,distance:$('raceDistance').value,difficulty:$('difficulty').value,save};},finish(){finished=true;finishCareer(1);$('raceResult').hidden=false;},exit(){returnToMenu();},start(id){launchCareer(id);}};})()'''
with sync_playwright() as p:
    b=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for w,h in [(1440,900),(390,844),(844,390),(568,320),(320,568)]:
        page=b.new_page(viewport={'width':w,'height':h},is_mobile=w<1000,has_touch=w<1000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(s,wait_until='load');page.evaluate(js)
        page.locator('#careerOpen').click();assert page.locator('#careerDialog').is_visible();assert page.locator('#careerList article').count()==6
        assert page.locator('[data-career="coast"]').is_enabled();assert page.locator('[data-career="fighter"]').is_disabled()
        assert page.locator('#careerStars').inner_text()=='0 / 18 星 · 0 / 6 赛事';assert page.locator('#careerDialog').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1');assert page.locator('#overlay').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
        page.evaluate("careerFixture.start('rift')");assert page.evaluate('careerFixture.state.active') is None
        if w==1440 and len(sys.argv)>1:page.screenshot(path=sys.argv[1],animations='disabled')
        page.locator('[data-career="coast"]').click();state=page.evaluate('careerFixture.state');assert state['active']=='coast' and state['mode']=='road' and state['type']=='pure' and state['distance']=='3000' and state['difficulty']=='0';assert not page.locator('#careerDialog').is_visible()
        page.evaluate('careerFixture.finish()');assert '金杯' in page.locator('#resultCareer').inner_text();assert page.evaluate('careerFixture.state.save.career.stars.coast')==3
        page.locator('#resultCareerMenu').click();state=page.evaluate('careerFixture.state');assert state['active'] is None and state['mode']=='desert' and state['type']=='classic' and state['distance']=='6000' and state['difficulty']=='2';assert page.locator('[data-career="fighter"]').is_enabled();assert page.locator('[data-career="summit"]').is_disabled();assert page.locator('#careerStars').inner_text()=='3 / 18 星 · 1 / 6 赛事'
        page.locator('[data-career="fighter"]').click();page.evaluate('careerFixture.finish()');assert '赤铜勋章' in page.locator('#resultCareer').inner_text();assert page.locator('#paintChoice option[value="careerCopper"]').evaluate('(e)=>!e.disabled');assert page.locator('#paintChoice option[value="careerAurora"]').evaluate('(e)=>e.disabled');page.evaluate('careerFixture.exit()');assert '6 / 18 星' in page.locator('#careerMenuSummary').inner_text();assert not errors,errors
        print('PASS',w,h,flush=True);page.close()
    b.close()
print('5/5 isolated Chromium career flow checks passed; no 3D engine')
