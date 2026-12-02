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
window.roadOnlineGame={canResume(){return true},start(m,id,resuming=false){events.push(['start',m.race,id,resuming,m.players.find(p=>p.id===id)?.state])},result(m){events.push(['result',m.race])},abort(){events.push(['abort'])},correct(m){events.push(['correct',m.race])},combat(m){events.push(['combat',m.outcome])},world(m){events.push(['world',m.outcome])}};
class TestWS {static OPEN=1;constructor(url){this.readyState=1;window.mockSocket=this;this.url=url;setTimeout(()=>this.receive({type:'hello',protocol:6,id:'a',serverTime:Date.now()}),0)}send(data){sent.push(JSON.parse(data))}receive(m){this.onmessage?.({data:JSON.stringify(m)})}close(){this.readyState=3;this.onclose?.({})}}
window.WebSocket=TestWS;
</script></head>''')
results=[]
with sync_playwright() as w:
 b=w.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for width,height in [(1440,900),(390,844),(844,390),(568,320),(320,568)]:
  p=b.new_page(viewport={'width':width,'height':height},is_mobile=width<1000,has_touch=width<1000,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile Safari/604.1' if width<1000 else 'Mozilla/5.0');p.set_default_timeout(3000);errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.set_content(s,wait_until='load')
  p.locator('#onlineOpen').click();assert p.locator('#onlineDialog').evaluate('(e)=>e.open');assert p.locator('#onlineDialog').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
  p.locator('#onlineCode').fill('123');p.locator('#onlineJoin').click();assert '6～12' in p.locator('#onlineStatus').inner_text();assert p.evaluate('sent.length')==0
  def choose(id,value):
   if p.evaluate('roadViewport.handheld'):
    p.locator('[data-select-id="'+id+'"]').click();p.locator('#landscapeChoiceOptions [data-value="'+value+'"]').click()
   else: p.locator('#'+id).select_option(value)
  p.locator('#onlineCode').fill('123456');p.locator('#onlineName').fill('测试骑手');choose('onlineMode','combat');p.locator('#onlineCreate').click();p.wait_for_function("sent.some(m=>m.type==='create')");assert p.evaluate("sent.find(m=>m.type==='create').code")=='123456';assert p.evaluate("sent.find(m=>m.type==='create').target")==12;assert p.evaluate("sent.find(m=>m.type==='create').mode")== 'combat'
  room={'type':'room','protocol':6,'code':'123456','host':'a','phase':'lobby','map':'road','laps':2,'target':12,'mode':'combat','bots':[],'race':'','startAt':0,'serverTime':0,'reason':'','players':[{'id':'a','name':'测试骑手','ready':False,'finishMs':None,'state':{}},{'id':'b','name':'<img onerror=x>','ready':False,'finishMs':None,'state':{}}]}
  p.evaluate('(m)=>mockSocket.receive(m)',room);assert p.locator('#onlineRoomCode').inner_text()=='123456';assert p.locator('#onlinePlayers li').count()==2;assert p.locator('#onlinePlayers img').count()==0;assert p.locator('#onlineStart').is_disabled();assert '10 AI' in p.locator('#onlinePhase').inner_text();choose('onlineTarget','21');assert p.evaluate("sent.some(m=>m.type==='target'&&m.target===21)");room['target']=21;p.evaluate('(m)=>mockSocket.receive(m)',room);assert '19 AI' in p.locator('#onlinePhase').inner_text()
  choose('onlineMode','pure');assert p.evaluate("sent.some(m=>m.type==='mode'&&m.mode==='pure')");choose('onlineMode','combat');assert p.evaluate("sent.some(m=>m.type==='mode'&&m.mode==='combat')");choose('onlineMode','item');assert p.evaluate("sent.some(m=>m.type==='mode'&&m.mode==='item')");room['mode']='item';p.evaluate('(m)=>mockSocket.receive(m)',room);assert p.locator('#onlineMode').input_value()=='item';p.locator('#onlineReady').click();assert p.evaluate("sent.some(m=>m.type==='ready'&&m.ready===true)")
  for peer in room['players']:peer['ready']=True
  p.evaluate('(m)=>mockSocket.receive(m)',room);assert not p.locator('#onlineStart').is_disabled();p.locator('#onlineStart').click();assert p.evaluate("sent.some(m=>m.type==='start')")
  room.update(phase='countdown',race='test-race',startAt=5000);p.evaluate('(m)=>{mockSocket.receive(m);mockSocket.receive(m)}',room);assert p.evaluate("events.filter(e=>e[0]==='start').length")==1;assert not p.locator('#onlineDialog').evaluate('(e)=>e.open');p.evaluate("mockSocket.receive({type:'combat',race:'test-race',outcome:'hit'})");assert p.evaluate("events.some(e=>e[0]==='combat'&&e[1]==='hit')");p.evaluate("mockSocket.receive({type:'world',race:'test-race',outcome:'pickup'})");assert p.evaluate("events.some(e=>e[0]==='world'&&e[1]==='pickup')")
  room.update(phase='results',bots=[{'id':f'ai-{i}','name':f'AI {i}', 'ready':True,'finishMs':100000+i,'state':{'d':12000}} for i in range(19)]);p.evaluate('(m)=>mockSocket.receive(m)',room);assert p.evaluate("events.some(e=>e[0]==='result')")
  p.evaluate('roadOnline.backToLobby()');assert p.locator('#onlinePlayers li').count()==21;assert p.locator('#onlineTarget').is_disabled();p.locator('#onlineRematch').click();assert p.evaluate("sent.some(m=>m.type==='rematch')")
  p.locator('#onlineClose').click();assert p.evaluate("sent.some(m=>m.type==='leave')");assert not errors,errors
  # Opt-in pure race ticket, explicit suspend, retry, authoritative resume and results.
  p.locator('#onlineOpen').click();p.locator('#onlineCode').fill('123456');choose('onlineMode','pure');p.locator('#onlineCreate').click()
  p.wait_for_function("sent.filter(m=>m.type==='create').length===2")
  assert p.evaluate("sent.filter(m=>m.type==='create').at(-1).reconnect===true")
  room.update(phase='lobby',race='',mode='pure',bots=[],startAt=0)
  p.evaluate('(m)=>mockSocket.receive(m)',room)
  race='1'*16;ticket={'type':'resume_ticket','code':'123456','race':race,'id':'a'*16,'token':'b'*64,'ttlSeconds':120}
  # The mock hello uses id 'a'; set the first ticket id to the actual valid hex seat.
  # Reconnect hello uses a different transport id, as on the real server.
  p.evaluate("mockSocket.receive({type:'hello',protocol:6,id:'aaaaaaaaaaaaaaaa',serverTime:Date.now()})")
  room['players'][0]['id']=ticket['id'];room['host']=ticket['id']
  for peer in room['players']: peer.update(state={'d':0,'x':0,'v':0,'y':0,'seq':0},finishMs=None,connected=True)
  room.update(phase='race',race=race,startAt=5000)
  p.evaluate('([t,m])=>{mockSocket.receive(t);mockSocket.receive(m)}',[ticket,room])
  assert p.evaluate('roadOnline.canSuspend()')
  assert p.evaluate('roadOnline.suspendRace()')
  assert p.locator('#onlineOpen').inner_text()=='重返赛场'
  p.locator('#onlineOpen').click();assert p.locator('#onlineResumePanel').is_visible()
  p.locator('#onlineResume').click();p.wait_for_function("sent.some(m=>m.type==='resume')")
  p.evaluate("mockSocket.receive({type:'resume_denied',retryable:true,message:'retry'})")
  assert p.locator('#onlineResumePanel').is_visible() and not p.locator('#onlineResume').is_disabled()
  p.locator('#onlineResume').click();p.wait_for_function("sent.filter(m=>m.type==='resume').length===2")
  room['players'][0].update(state={'d':321,'x':5.7,'v':42,'y':0,'seq':17},assisted=True,assistSeconds=8)
  ack={'type':'resumed','code':ticket['code'],'race':race,'id':ticket['id'],'state':room['players'][0]['state'],'finishMs':None}
  p.evaluate('([a,m])=>{mockSocket.receive(a);mockSocket.receive(m);mockSocket.receive(m)}',[ack,room])
  assert p.evaluate("events.filter(e=>e[0]==='start'&&e[3]===true).length")==1
  assert p.evaluate("events.filter(e=>e[0]==='start'&&e[3]===true)[0][4].seq")==17
  assert p.evaluate("roadOnline.self") == ticket['id']
  p.evaluate('mockSocket.close()');assert p.locator('#onlineResumePanel').is_visible()
  p.locator('#onlineResume').click();p.wait_for_function("sent.filter(m=>m.type==='resume').length===3")
  room.update(phase='results');room['players'][0]['finishMs']=123456
  p.evaluate('([a,m])=>{mockSocket.receive(a);mockSocket.receive(m)}',[ack,room])
  assert p.evaluate("events.filter(e=>e[0]==='start'&&e[3]===true).length")==2
  p.evaluate('roadOnline.backToLobby()');assert 'AI 辅助' in p.locator('#onlinePlayers').inner_text()
  p.locator('#onlineClose').click();assert p.locator('#onlineOpen').inner_text()=='好友联机'
  assert not errors,errors
  results.append({'viewport':[width,height],'dialog':True,'validation':True,'room_flow':True,'single_start':True,'no_overflow':True,'no_page_errors':True});print('PASS',width,height,flush=True);p.close()
 b.close()
(root/'tests/v13a_ui_results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2));print('5/5 viewports passed with engine/WebSocket doubles')
