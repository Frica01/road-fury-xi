"""Actual Chromium DOM, with WebSocket/engine doubles; transport tested separately."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re,json,base64
root=Path(__file__).resolve().parents[1];s=(root/'index.html').read_text()
s=re.sub(r'<script type="(?:module|importmap)"[^>]*>.*?</script>','',s,flags=re.S)
s=re.sub(r'<script src="src/(?:boot|pwa)\.js(?:\?[^\"]*)?"></script>','',s)
s=re.sub(r'<link rel="(?:manifest|apple-touch-icon)"[^>]+>','',s)
for n in ('styles/base.css','styles/refined.css'):
 s=re.sub(r'<link rel="stylesheet" href="'+re.escape(n)+r'(?:\?[^\"]*)?">',lambda _: '<style>'+(root/n).read_text()+'</style>',s)
for n in ('src/viewport.js','src/ui.js','src/online.js'):
 s=re.sub(r'<script src="'+re.escape(n)+r'(?:\?[^\"]*)?"></script>',lambda _:'<script>'+((root/n).read_text().replace('(()=>{', '(()=>{const location={href:\'https://game.example/\',protocol:\'https:\',search:\'\',pathname:\'/\',origin:\'https://game.example\'};',1) if n=='src/online.js' else (root/n).read_text())+'</script>',s)
for f in (root/'assets').rglob('*.svg'):
 s=s.replace('src="'+str(f.relative_to(root))+'"','src="data:image/svg+xml;base64,'+base64.b64encode(f.read_bytes()).decode()+'"')
# Runtime doubles simulate server hello, and expose sent messages and engine hook counts.
s=s.replace('</head>','''<script>
window.roadEngineReady=true;window.events=[];window.sent=[];
window.roadOnlineGame={start(m,id){events.push(['start',m.race,id])},result(m){events.push(['result',m.race])},abort(){events.push(['abort'])},correct(m){events.push(['correct',m.race])},combat(m){events.push(['combat',m.outcome])},world(m){events.push(['world',m.outcome])}};
class TestWS {static OPEN=1;constructor(url){this.readyState=1;window.mockSocket=this;this.url=url;setTimeout(()=>this.receive({type:'hello',protocol:6,id:'a',serverTime:Date.now()}),0)}send(data){sent.push(JSON.parse(data))}receive(m){this.onmessage?.({data:JSON.stringify(m)})}close(){this.readyState=3;this.onclose?.({})}}
window.WebSocket=TestWS;
</script></head>''')
def select_mode(p,value):
 # Mobile uses a real landscape choice dialog, not the hidden native select.
 if p.evaluate('roadViewport.handheld'):
  trigger=p.locator('[data-select-id="onlineMode"]')
  assert trigger.is_visible() and trigger.is_enabled()
  trigger.click()
  p.locator('#landscapeChoiceOptions button[data-value="'+value+'"]').click()
  assert not p.locator('#landscapeChoiceOptions').is_visible()
 else:
  p.locator('#onlineMode').select_option(value)
 assert p.locator('#onlineMode').input_value()==value
results=[]
with sync_playwright() as w:
 b=w.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for width,height in [(1440,900),(390,844),(844,390),(568,320),(320,568)]:
  p=b.new_page(viewport={'width':width,'height':height},is_mobile=width<1000,has_touch=width<1000,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile Safari/604.1' if width<1000 else 'Mozilla/5.0');p.set_default_timeout(3000);errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(s,wait_until='load')
  # Fixed viewport DOM test; trusted fullscreen has its own real browser gate.
  p.evaluate("Object.defineProperty(document,'fullscreenEnabled',{value:false,configurable:true});Object.defineProperty(document,'webkitFullscreenEnabled',{value:false,configurable:true})")
  p.locator('#onlineOpen').click();p.wait_for_function("document.querySelector('#onlineDialog').open && !document.querySelector('#onlineEntry').hidden");select_mode(p,'escape');assert p.locator('#onlineMap').input_value()=='jungle' and p.locator('#onlineLaps').input_value()=='1' and p.locator('#onlineTarget').input_value()=='0';assert all(p.locator('#'+x).is_disabled() for x in ('onlineMap','onlineLaps','onlineTarget'))
  select_mode(p,'pure');assert p.locator('#onlineLaps').input_value()=='2' and not p.locator('#onlineMap').is_disabled();select_mode(p,'escape');p.locator('#onlineCode').fill('123456');p.locator('#onlineCreate').click();p.wait_for_function("sent.some(m=>m.type==='create')");assert p.evaluate("sent.find(m=>m.type==='create').mode==='escape'&&sent.find(m=>m.type==='create').laps===1&&sent.find(m=>m.type==='create').target===0")
  room={'type':'room','protocol':6,'code':'123456','host':'a','phase':'lobby','map':'jungle','laps':1,'target':0,'mode':'escape','bots':[],'race':'','startAt':0,'serverTime':0,'reason':'','players':[{'id':'a','name':'测试骑手','ready':True,'finishMs':None,'state':{}},{'id':'b','name':'队友','ready':True,'finishMs':None,'state':{}}]}
  p.evaluate('(m)=>mockSocket.receive(m)',room);assert '合作逃亡' in p.locator('#onlinePhase').inner_text();assert p.locator('#onlineDialog').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1');assert not p.locator('#onlineStart').is_disabled();p.locator('#onlineStart').click();assert p.evaluate("sent.some(m=>m.type==='start')")
  if width==1440: pass
  room.update(phase='countdown',race='escape-race',startAt=5000);p.evaluate('(m)=>mockSocket.receive(m)',room);assert p.evaluate("events.filter(e=>e[0]==='start').length")==1
  p.evaluate("""(mobile)=>{document.getElementById('controlMode').value=mobile?'touch':'desktop';document.getElementById('controlMode').dispatchEvent(new Event('change'));document.documentElement.requestFullscreen=undefined;document.documentElement.webkitRequestFullscreen=undefined;roadViewport.enter();document.body.classList.add('playing','peaceful','online-race','online-escape');document.getElementById('overlay').style.display='none';for(const [id,t] of Object.entries({speed:'120',rank:'逃生 0/2',dist:'第 1 / 1 圈 · 1.23 / 6 KM',sessionClock:'24.5 s',realm:'侏罗纪世界',pursuit:'霸王龙 13 m',weatherHUD:'白天',routeHUD:'主公路',gradeHUD:'上坡 4%',ghostHUD:'绝境逃亡 · 2 人合作',outfitHUD:'套装 · 赤焰',lootHUD:'氮气 80% · 跳跃就绪'}))document.getElementById(id).textContent=t;document.getElementById('pursuit').dataset.threat='near';const hud=document.getElementById('onlineCombatHUD');hud.hidden=false;hud.textContent='队友被困 15s · 后方 123m · 靠近减速';hud.classList.add('incoming');}""",width<1000)
  p.evaluate("mockSocket.receive({type:'pong',stamp:performance.now()-310,serverTime:Date.now()})");assert p.locator('#onlineNetHUD').is_visible() and '网络不稳' in p.locator('#onlineNetHUD').inner_text()
  assert p.locator('#onlineCombatHUD').is_visible() and p.locator('#pursuit').is_visible() and not p.locator('#attackBtn').is_visible()
  if width<1000:
   p.wait_for_timeout(100)
   overlap=p.evaluate("""()=>{const a=document.querySelector('#hud>div:first-child').getBoundingClientRect(),b=document.querySelector('#joystick').getBoundingClientRect();return Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;}""");assert not overlap,(width,height,'escape HUD overlaps steering')
  room.update(phase='results',escape={'outcome':'escaped'},reason='全员成功逃离霸王龙！');p.evaluate('(m)=>mockSocket.receive(m)',room);p.evaluate('roadOnline.backToLobby()');assert '全员逃亡成功' in p.locator('#onlinePhase').inner_text();assert p.locator('#onlinePlayers li').count()==2;assert not errors,errors
  print('PASS',width,height,flush=True);p.close()
 b.close()
print('5/5 degraded-network + escape HUD DOM viewports passed (engine and WebSocket doubles)')
