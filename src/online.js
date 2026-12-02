// Private-room client. No network connection until the player requests one.
(()=>{
 const $=id=>document.getElementById(id),dialog=$('onlineDialog'),open=$('onlineOpen'),status=$('onlineStatus'),code=$('onlineCode'),name=$('onlineName'),map=$('onlineMap'),laps=$('onlineLaps'),target=$('onlineTarget'),mode=$('onlineMode'),list=$('onlinePlayers');
 let ws=null,connecting=null,self='',room=null,offset=0,pingTimer=0,started='',signature='',intentional=false;
 let lastMessage=0,lastRoom=0,lastPong=0,samples=[],rtt=null;
 const netLabel=$('onlineNetwork'),netHUD=$('onlineNetHUD');
 const show=()=>{if(!dialog.open)dialog.showModal();render();};
 const report=text=>{status.textContent=text;};
 const send=(type,extra={})=>{if(ws?.readyState!==WebSocket.OPEN)return false;
  // State packets are replaceable; never stack stale motion behind a slow socket.
  if(type==='state'&&ws.bufferedAmount>32768)return false;
  if(ws.bufferedAmount>65536){ws.close(4001,'send backlog');return false;}
  try{ws.send(JSON.stringify({type,...extra}));return true;}catch{return false;}
 };
 const serverNow=()=>performance.now()+offset;
 function networkStatus(){
  const t=performance.now(),active=!!room&&['countdown','race'].includes(room.phase);
  const stale=active&&t-lastRoom>1500,slow=stale||rtt>=250||t-lastPong>4500;
  const label=ws&&self?(stale?'同步延迟':rtt==null?'测量网络…':`延迟 ${Math.round(rtt)} ms`)+(slow?' · 网络不稳':''):'未连接';
  if(netLabel&&netLabel.textContent!==label)netLabel.textContent=label;
  if(netHUD){netHUD.hidden=!active||!slow;const warning=stale?'同步延迟 · 计时继续':rtt==null?'网络不稳 · 测量中':`网络不稳 · ${Math.round(rtt)} ms`;if(netHUD.textContent!==warning)netHUD.textContent=warning;}
 }
 function heartbeat(socket){
  if(ws!==socket)return;const t=performance.now();
  if(t-lastMessage>8000||t-lastPong>10000||(room&&['countdown','race'].includes(room.phase)&&t-lastRoom>8000)){socket.close(4000,'heartbeat timeout');return;}
  networkStatus();send('ping',{stamp:t});
 }
 function lockEscape(locked=false){
  const escape=mode.value==='escape';
  if(escape){map.value='jungle';laps.value='1';target.value='0';}
  else if(laps.value==='1')laps.value='2';
  map.disabled=laps.disabled=target.disabled=locked||escape;mode.disabled=locked;
 }
 function render(){
  const mine=room?.players.find(p=>p.id===self),host=room?.host===self,lobby=room?.phase==='lobby';
  $('onlineEntry').hidden=!!room;$('onlineLobby').hidden=!room;
  if(!room){signature='';lockEscape();window.roadRefreshChoices?.();return;}
  const key=JSON.stringify([room.code,room.host,room.map,room.laps,room.target,room.mode,room.phase,room.reason,room.players.map(p=>[p.id,p.name,p.ready,p.finishMs]),room.phase==='results'?room.bots:undefined]);if(key===signature)return;signature=key;
  $('onlineRoomCode').textContent=room.code;map.value=room.map;laps.value=String(room.laps);target.value=String(room.target??0);mode.value=room.mode||'pure';lockEscape(!host||!lobby);window.roadRefreshChoices?.();list.replaceChildren();
  for(const p of (room.phase==='results'&&room.mode!=='escape'?[...room.players,...(room.bots||[])].sort((a,b)=>(a.finishMs??Infinity)-(b.finishMs??Infinity)||(b.state?.d||0)-(a.state?.d||0)):room.players)){const li=document.createElement('li'),label=document.createElement('span'),state=document.createElement('small');label.textContent=p.name+(p.id===self?'（我）':'')+(p.id===room.host?' · 房主':'');state.textContent=p.finishMs!==null?(p.finishMs/1000).toFixed(2)+'s':lobby?(p.ready?'已准备':'未准备'):room.phase==='results'?'未完赛':'比赛中';li.append(label,state);list.append(li);}
  $('onlineReady').hidden=!lobby;$('onlineReady').textContent=mine?.ready?'取消准备':'准备';$('onlineStart').hidden=!lobby||!host;$('onlineStart').disabled=room.players.length<2||!room.players.every(p=>p.ready);
  $('onlineRematch').hidden=!host||!['results','aborted'].includes(room.phase);$('onlineCopy').hidden=!lobby;
  $('onlinePhase').textContent=room.phase==='lobby'?room.players.length+'/8 真人 · '+(room.mode==='escape'?'合作逃亡 · 6KM':room.target?Math.max(0,room.target-room.players.length)+' AI 补位':'无 AI')+' · 等待准备':room.phase==='results'?(room.mode==='escape'?(room.escape?.outcome==='escaped'?'全员逃亡成功':room.reason||'逃亡失败'):'本场比赛结束'):room.phase==='aborted'?room.reason:'比赛进行中';
 }
 function closeSocket(){intentional=true;clearInterval(pingTimer);const old=ws;ws=null;connecting=null;if(old)old.close(1000);room=null;self='';started='';signature='';render();networkStatus();}
 function connect(){
  if(ws?.readyState===WebSocket.OPEN&&self)return Promise.resolve();if(connecting)return connecting;
  intentional=false;const attempt=new Promise((resolve,reject)=>{
   const socketUrl = new URL('ws', location.href);
   socketUrl.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
   const socket = new WebSocket(socketUrl);ws=socket;
   const timeout=setTimeout(()=>{socket.close();reject(Error('连接超时，请确认正在访问腾讯云完整部署版'));},7000);
   socket.onmessage=event=>{if(ws!==socket)return;let m;try{m=JSON.parse(event.data);}catch{return;}if(!m||typeof m!=='object')return;lastMessage=performance.now();
    if(m.type==='hello'){if(m.protocol!==6){clearTimeout(timeout);reject(Error('联机协议版本不同，请关闭旧页面后重新打开'));socket.close();return;}self=m.id;offset=m.serverTime-performance.now();samples=[];rtt=null;lastPong=lastRoom=performance.now();clearTimeout(timeout);resolve();clearInterval(pingTimer);pingTimer=setInterval(()=>heartbeat(socket),2000);heartbeat(socket);return;}
    if(m.type==='pong'){const t=performance.now(),delay=t-m.stamp;if(Number.isFinite(delay)&&delay>=0&&delay<10000&&Number.isFinite(m.serverTime)){lastPong=t;rtt=delay;samples.push({rtt:delay,offset:m.serverTime+delay/2-t});if(samples.length>8)samples.shift();offset=samples.reduce((best,a)=>a.rtt<best.rtt?a:best).offset;networkStatus();}return;}
    if(m.type==='error'){report(m.message);return;}
    if(m.type==='left'){room=null;signature='';render();networkStatus();report(m.message||'已退出房间');return;}
    if(m.type==='world'){window.roadOnlineGame?.world(m);return;}
    if(m.type==='combat'){window.roadOnlineGame?.combat(m);return;}
    if(m.type==='correction'){window.roadOnlineGame?.correct(m);return;}
    if(m.type!=='room')return;room=m;lastRoom=performance.now();render();networkStatus();
    if(['countdown','race'].includes(m.phase)&&started!==m.race){if(!window.roadEngineReady||!window.roadOnlineGame){send('leave');report('3D 引擎尚未就绪，请重新加入');return;}started=m.race;dialog.close();try{window.roadOnlineGame.start(m,self);}catch(e){send('leave');window.roadOnlineGame.abort();show();report('无法启动比赛：'+e.message);}}
    if(m.phase==='results'&&started===m.race)window.roadOnlineGame?.result(m);
    if(m.phase==='aborted'&&started===m.race){window.roadOnlineGame?.abort();started='';show();report(m.reason);}
   };
   socket.onerror=()=>{clearTimeout(timeout);reject(Error('联机服务器不可达；单机游戏仍可使用'));if(ws===socket)socket.close();};
   socket.onclose=()=>{clearTimeout(timeout);reject(Error('联机连接已关闭'));if(ws!==socket)return;clearInterval(pingTimer);const previous=room,hadRace=!!started&&previous?.phase!=='results';if(previous)code.value=previous.code;ws=null;self='';room=null;signature='';render();networkStatus();if(!intentional){if(hadRace)window.roadOnlineGame?.abort();started='';if(previous?.phase!=='results'){show();report(previous?'连接断开 · 房间号已保留，可重新加入（进行中的比赛取消）':'连接断开，请重试；单机仍可使用');}}};
  });connecting=attempt;attempt.then(()=>{if(connecting===attempt)connecting=null;},()=>{if(connecting===attempt)connecting=null;});return attempt;
 }
 async function enter(type){
  if(new URLSearchParams(location.search).get('qa')==='1'){report('QA 模式不支持联机');return;}
  if(!window.roadEngineReady){report('请等待3D引擎加载完成');return;}
  if((type==='join'||code.value.trim())&&!/^\d{6,12}$/.test(code.value.trim())){report('请输入6～12位数字房间号');return;}
  $('onlineCreate').disabled=$('onlineJoin').disabled=true;report('正在连接联机服务器…');
  try{await connect();if(intentional||!dialog.open)return;const selected=document.querySelector('[data-outfit][aria-pressed="true"]');send(type,{code:code.value.trim(),name:name.value,outfit:selected?.dataset.outfit||'classic',map:map.value,laps:Number(laps.value),target:Number(target.value),mode:mode.value});report('等待房间响应…');}catch(e){report(e.message);}finally{$('onlineCreate').disabled=$('onlineJoin').disabled=false;}
 }
 open.onclick=()=>{if(!room){const selected=document.querySelector('[data-scene][aria-pressed="true"]')?.dataset.scene;if(mode.value!=='escape'&&[...map.options].some(o=>o.value===selected))map.value=selected;}show();report('竞速 / 格斗 / 道具 / 合作逃亡 · 2～8人');};
 $('onlineClose').onclick=()=>{if(room)send('leave');closeSocket();dialog.close();};
 dialog.addEventListener('cancel',e=>{e.preventDefault();$('onlineClose').click();});dialog.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation();});
 $('onlineCreate').onclick=()=>enter('create');$('onlineJoin').onclick=()=>enter('join');$('onlineReady').onclick=()=>{if(room){const mine=room.players.find(p=>p.id===self);send('ready',{ready:!mine?.ready});}};
 $('onlineStart').onclick=()=>send('start');map.onchange=()=>{if(room)send('map',{map:map.value});};$('onlineRematch').onclick=()=>send('rematch');
 laps.onchange=()=>{if(room)send('laps',{laps:Number(laps.value)});};
 mode.onchange=()=>{if(room)send('mode',{mode:mode.value});else lockEscape();};
 target.onchange=()=>{if(room)send('target',{target:Number(target.value),mode:mode.value});};
 $('onlineCopy').onclick=async()=>{if(!room||room.phase!=='lobby')return;const url=new URL(location.pathname,location.origin);url.searchParams.set('room',room.code);const data={title:'摩托暴走 · 好友联机',text:'加入我的房间 '+room.code,url:url.href};if(typeof navigator.share==='function'){try{await navigator.share(data);report('邀请分享已完成');return;}catch(e){if(e?.name==='AbortError'){report('已取消分享，可以再次邀请');return;}}}try{await navigator.clipboard.writeText(url.href);report('邀请链接已复制');}catch{report('邀请链接：'+url.href);}};
 window.roadOnline={serverNow,get room(){return room},get self(){return self},send,show,leaveRace(){if(room)send('leave');closeSocket();},backToLobby(){show();report('可以等待房主再来一局，或者退出房间');}};
 const invite=new URLSearchParams(location.search).get('room');if(/^\d{6,12}$/.test(invite||'')){code.value=invite;show();report('好友邀请 · 请输入昵称并加入');}
})();
