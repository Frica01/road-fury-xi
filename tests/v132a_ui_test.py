"""Actual Chromium DOM for visual menu and mobile HUD; no game engine or WebGL."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,re,sys
root=Path(__file__).resolve().parents[1]
s=(root/'index.html').read_text();s=re.sub(r'<script[^>]*>.*?</script>','',s,flags=re.S);s=re.sub(r'<link rel="(?:manifest|apple-touch-icon)"[^>]+>','',s)
for name in ('styles/base.css','styles/refined.css'):
    s=re.sub(r'<link rel="stylesheet" href="'+re.escape(name)+r'(?:\?[^"]*)?">',lambda m:'<style>'+(root/name).read_text()+'</style>',s)
# Use data URLs because this test deliberately has no HTTP engine.
for f in (root/'assets').rglob('*.svg'):
    s=s.replace('src="'+str(f.relative_to(root))+'"','src="data:image/svg+xml;base64,'+base64.b64encode(f.read_bytes()).decode()+'"')
for name in ('src/viewport.js','src/ui.js'):
    s=s.replace('</body>','<script>'+(root/name).read_text()+'</script></body>')
with sync_playwright() as p:
    b=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for w,h in [(1440,900),(390,844),(844,390),(568,320),(320,568)]:
        page=b.new_page(viewport={'width':w,'height':h},is_mobile=w<1000,has_touch=w<1000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(s,wait_until='load');page.locator('[data-category="real"]').click();page.locator('[data-scene="road"]').click();assert page.locator('#sceneName').inner_text()=='现代公路';assert page.locator('#sceneArt').evaluate('(e)=>e.complete&&e.naturalWidth>0');assert page.locator('.version').inner_text().startswith('V13.6-RC1');assert page.locator('#overlay').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1');
        page.locator('[data-category="fantasy"]').click();page.locator('[data-scene="jungle"]').click();assert page.locator('#sceneName').inner_text()=='侏罗纪世界';assert page.locator('#sceneArt').evaluate('(e)=>e.complete&&e.naturalWidth>0')
        page.locator('[data-category="future"]').click();page.locator('[data-scene="cyber"]').click();assert page.locator('#sceneName').inner_text()=='赛博都市';assert page.locator('#sceneArt').evaluate('(e)=>e.complete&&e.naturalWidth>0')
        if w==1440 and len(sys.argv)>1:
            page.screenshot(path=sys.argv[1],animations='disabled')
        page.evaluate('''(mobile)=>{document.getElementById('controlMode').value=mobile?'touch':'desktop';document.getElementById('controlMode').dispatchEvent(new Event('change'));document.documentElement.requestFullscreen=undefined;document.documentElement.webkitRequestFullscreen=undefined;roadViewport.enter();document.body.classList.add('playing');document.getElementById('overlay').style.display='none';for(const [id,t] of Object.entries({speed:'218',rank:'6 / 21',dist:'1.23 / 6 KM',sessionClock:'00:24.5',realm:'侏罗纪世界',pursuit:'霸王龙距离 13 m',weatherHUD:'日出',routeHUD:'主公路',gradeHUD:'上坡 4%',wanted:'通缉 1',kills:'击倒 2',ghostHUD:'个人最佳 00:56.20',outfitHUD:'套装 · 赤焰',lootHUD:'金币 120 · 跳跃就绪'}))document.getElementById(id).textContent=t;document.getElementById('pursuit').dataset.threat='near';const rescue=document.getElementById('rescueBtn');rescue.hidden=!mobile;rescue.disabled=true;rescue.textContent='↶\\n复位';}''',w<1000)
        if w<1000:
            page.wait_for_timeout(150)
            checks=page.evaluate('''()=>{const r=id=>document.querySelector(id).getBoundingClientRect(),over=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;const ids=['#joystick','#nitroBtn','#jumpBtn','#attackBtn','#rescueBtn','#touch .top','#right','#hud>div:first-child'];const overlaps=[];for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++)if(over(r(ids[i]),r(ids[j])))overlaps.push([ids[i],ids[j]]);return {overlaps,alpha:getComputedStyle(document.querySelector('#right')).backgroundColor,round:getComputedStyle(document.querySelector('#rescueBtn')).borderRadius,disabled:document.querySelector('#rescueBtn').disabled,rotated:roadViewport.rotated};}''')
            assert not checks['overlaps'], (w,h,checks);assert checks['round']=='50%' and checks['disabled'];assert checks['rotated']==(w<h);assert '0.18' in checks['alpha'],checks
        page.evaluate("""()=>{document.body.classList.add('peaceful','online-race');document.getElementById('pursuit').textContent='';document.getElementById('ghostHUD').textContent='好友联机 · 123456 · 2 真人 / 10 AI';}""")
        assert not page.locator('#attackBtn').is_visible()
        page.evaluate("""()=>{document.body.classList.add('online-combat');const hud=document.getElementById('onlineCombatHUD');hud.hidden=false;hud.textContent='← 左侧 来袭 · 飞跃 / 闪避';hud.classList.add('incoming');}""")
        assert page.locator('#weapon').is_visible() and page.locator('#onlineCombatHUD').is_visible() and not page.locator('#wanted').is_visible()
        if w<1000:
            assert page.locator('#attackBtn').is_visible()
            overlap=page.evaluate("""()=>{const a=document.querySelector('#hud>div:first-child').getBoundingClientRect(),b=document.querySelector('#joystick').getBoundingClientRect();return Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;}""")
            assert not overlap,(w,h,'combat HUD overlaps steering')
        page.evaluate("""()=>{document.getElementById('onlineCombatHUD').textContent='← 左侧 来袭 · 飞跃 / 闪避 · 道具 12 · 护盾 8s';}""")
        if w<1000:
            overlap=page.evaluate("""()=>{const a=document.querySelector('#hud>div:first-child').getBoundingClientRect(),b=document.querySelector('#joystick').getBoundingClientRect();return Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;}""")
            assert not overlap,(w,h,'item HUD overlaps steering')
        assert not errors,errors;print('PASS',w,h,flush=True);page.close()
    b.close()
print('5/5 isolated Chromium menu/HUD checks passed; no 3D engine')
