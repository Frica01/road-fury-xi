// Private-room client. No network connection until the player requests one.
(()=>{
 const $=id=>document.getElementById(id),dialog=$('onlineDialog'),open=$('onlineOpen'),status=$('onlineStatus'),code=$('onlineCode'),name=$('onlineName'),map=$('onlineMap'),laps=$('onlineLaps'),target=$('onlineTarget'),mode=$('onlineMode'),list=$('onlinePlayers');
 let ws=null,connecting=null,self='',room=null,offset=0,pingTimer=0,started='',signature='',intentional=false;
 let lastMessage=0,lastRoom=0,lastPong=0,samples=[],rtt=null;
 const ticketKey='rf-online-resume-v1';let ticket=null,pending=null,ack=null,resumeTimer=0;
 function validTicket(t){return t&&typeof t.code==='string'&&/^\d{6,12}$/.test(t.code)&&typeof t.race==='string'&&/^[a-f0-9]{16}$/.test(t.race)&&typeof t.id==='string'&&/^[a-f0-9]{16}$/.test(t.id)&&typeof t.token==='string'&&/^[a-f0-9]{64}$/.test(t.token);}
 try{const saved=JSON.parse(sessionStorage.getItem(ticketKey)||'null');if(validTicket(saved))ticket=saved;}catch{}
 function setTicket(value){ticket=value;try{if(ticket)sessionStorage.setItem(ticketKey,JSON.stringify(ticket));else sessionStorage.removeItem(ticketKey);}catch{}refreshTicket();}
 function refreshTicket(){const available=!!ticket&&!room;open.textContent=available?'重返赛场':'好友联机';$('onlineResumePanel').hidden=!available;$('onlineResumeCode').textContent=available?'房间 '+ticket.code+' · 席位由服务器确认':'';
 for(const id of ['onlineResume','onlineAbandon','onlineForget'])$(id).disabled=!!pending;
 $('onlineCreate').disabled=$('onlineJoin').disabled=available||!!pending;}
 function clearPending(){clearTimeout(resumeTimer);pending=null;ack=null;refreshTicket();}
 function canSuspend(){return !!ticket&&room?.race===ticket.race&&['countdown','race'].includes(room.phase);}
 function matches(m){return ticket&&m.code===ticket.code&&m.race===ticket.race;}
 const netLabel=$('onlineNetwork'),netHUD=$('onlineNetHUD');
 const show=()=>{if(!dialog.open){dialog.showModal();const body=$('onlineBody');if(body)body.scrollTop=0;}render();};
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
  $('onlineEntry').hidden=!!room;$('onlineLobby').hidden=!room;$('onlineRoomActions').hidden=!room;$('onlineClose').textContent=room?'退出房间':'关闭';refreshTicket();
  if(!room){signature='';$('onlineSeries').hidden=true;lockEscape();window.roadRefreshChoices?.();return;}
  const key=JSON.stringify([room.code,room.host,room.map,room.laps,room.target,room.mode,room.phase,room.reason,room.players.map(p=>[p.id,p.name,p.ready,p.finishMs,p.connected,p.autopilot,p.assisted]),room.phase==='results'?room.bots:undefined,room.series]);if(key===signature)return;signature=key;
  $('onlineRoomCode').textContent=room.code;map.value=room.map;laps.value=String(room.laps);target.value=String(room.target??0);mode.value=room.mode||'pure';lockEscape(!host||!lobby);window.roadRefreshChoices?.();list.replaceChildren();
  for(const p of (room.phase==='results'&&room.mode!=='escape'?[...(room.resultPlayers||room.players),...(room.bots||[])].sort((a,b)=>(a.finishMs??Infinity)-(b.finishMs??Infinity)||(b.state?.d||0)-(a.state?.d||0)):room.players)){const li=document.createElement('li'),label=document.createElement('span'),state=document.createElement('small');label.textContent=p.name+(p.id===self?'（我）':'')+(p.id===room.host?' · 房主':'');state.textContent=p.finishMs!==null?(p.finishMs/1000).toFixed(2)+'s':lobby?(p.ready?'已准备':'未准备'):room.phase==='results'?'未完赛':'比赛中';const live=room.players.find(a=>a.id===p.id);if(live?.autopilot)state.textContent='AI 代驾中';else if(live?.connected===false)state.textContent+=' · 离线';else if(!live&&room.resultPlayers&&room.resultPlayers.some(a=>a.id===p.id))state.textContent+=' · 已离房';if(p.assisted&&!live?.autopilot)state.textContent+=' · AI 辅助';li.append(label,state);list.append(li);}
  const board=room.series,seriesBox=$('onlineSeries');seriesBox.hidden=!board;if(board){$('onlineSeriesCount').textContent='累计 '+board.rounds+' 场';const standings=$('onlineStandings');standings.replaceChildren();for(const [i,p] of board.standings.entries()){const li=document.createElement('li'),label=document.createElement('span'),score=document.createElement('small');label.textContent=(p.rank??i+1)+'. '+p.name+(p.id===self?'（我）':'')+(!p.present?' · 已离房':!p.connected?' · 离线':'');score.textContent=p.points+' 分 · '+p.wins+' 胜';li.append(label,score);standings.append(li);}const mineRound=board.last.find(p=>p.id===self);$('onlineSeriesLast').textContent=mineRound?(mineRound.assisted?'本局 AI 辅助 · 不计分':mineRound.rank===null?'本局未完赛 · 0分':'本局 +'+mineRound.points+' 分'+(mineRound.awards.length?' · '+mineRound.awards.join(' / '):'')):'';$('onlineSeriesReset').hidden=!host||!lobby;$('onlineSeriesReset').disabled=!board.rounds;}
  $('onlineReady').hidden=!lobby;$('onlineReady').textContent=mine?.ready?'取消准备':'准备';$('onlineStart').hidden=!lobby||!host;$('onlineStart').disabled=room.players.length<2||!room.players.every(p=>p.ready);
  $('onlineRematch').hidden=!host||!['results','aborted'].includes(room.phase);$('onlineNextHint').hidden=host||!['results','aborted'].includes(room.phase);$('onlineCopy').hidden=!lobby;
  $('onlinePhase').textContent=room.phase==='lobby'?room.players.length+'/8 真人 · '+(room.mode==='escape'?'合作逃亡 · 6KM':room.target?Math.max(0,room.target-room.players.length)+' AI 补位':'无 AI')+' · 等待准备':room.phase==='results'?(room.mode==='escape'?(room.escape?.outcome==='escaped'?'全员逃亡成功':room.reason||'逃亡失败'):'本场比赛结束'):room.phase==='aborted'?room.reason:'比赛进行中';
 }
 function closeSocket(keepTicket=false){if(!keepTicket)setTicket(null);clearPending();intentional=true;clearInterval(pingTimer);const old=ws;ws=null;connecting=null;if(old)old.close(1000);room=null;self='';started='';signature='';render();networkStatus();}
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
    if(m.type==='resume_ticket'){if(validTicket(m)&&m.id===self)setTicket({code:m.code,race:m.race,id:m.id,token:m.token});return;}
    if(m.type==='resumed'){if(pending==='resume'&&matches(m)&&m.id===ticket.id){self=m.id;ack=m;}return;}
    if(m.type==='abandoned'){if(pending==='abandon'&&matches(m)){setTicket(null);closeSocket();report('已彻底退出原比赛');}return;}
    if(m.type==='resume_denied'){if(pending){clearPending();if(!m.retryable)setTicket(null);closeSocket(!!ticket);report(m.message);}return;}
    if(m.type==='error'){if(pending){clearPending();closeSocket(true);}report(m.message);return;}
    if(m.type==='left'){setTicket(null);clearPending();room=null;signature='';render();networkStatus();report(m.message||'已退出房间');return;}
    if(m.type==='world'){window.roadOnlineGame?.world(m);return;}
    if(m.type==='combat'){window.roadOnlineGame?.combat(m);return;}
    if(m.type==='correction'){window.roadOnlineGame?.correct(m);return;}
    if(m.type!=='room')return;if(pending&&(!ack||pending!=='resume'||!matches(m)))return;const resuming=!!ack;if(resuming)clearPending();const previousPhase=room?.phase;room=m;window.roadSecretOnline?.();if(ticket&&(m.race!==ticket.race||m.phase==='aborted'||m.phase==='lobby'))setTicket(null);lastRoom=performance.now();render();networkStatus();
    if(m.phase==='lobby'&&started&&previousPhase==='results'){const returned=window.roadOnlineGame?.returnToLobby?.();started='';if(returned)show();report('下一场 · 请准备，房间与累计积分保留');}
    if((['countdown','race'].includes(m.phase)||(resuming&&m.phase==='results'))&&started!==m.race){if(!window.roadEngineReady||!window.roadOnlineGame){if(resuming){closeSocket(true);show();}else{send('leave');setTicket(null);}report('3D 引擎尚未就绪，请重试');return;}if(started&&started!==m.race)window.roadOnlineGame.returnToLobby?.();started=m.race;dialog.close();try{window.roadOnlineGame.start(m,self,resuming);}catch(e){if(resuming){closeSocket(true);}else{send('leave');setTicket(null);}window.roadOnlineGame.abort();show();report('无法启动比赛：'+e.message);}}
    if(m.phase==='results'&&started===m.race)window.roadOnlineGame?.result(m);
    if(m.phase==='aborted'&&started===m.race){window.roadOnlineGame?.abort();started='';show();report(m.reason);}
   };
   socket.onerror=()=>{clearTimeout(timeout);reject(Error('联机服务器不可达；单机游戏仍可使用'));if(ws===socket)socket.close();};
   socket.onclose=()=>{clearTimeout(timeout);reject(Error('联机连接已关闭'));if(ws!==socket)return;clearInterval(pingTimer);const previous=room,hadRace=!!started&&previous?.phase!=='results';if(previous)code.value=previous.code;ws=null;self='';room=null;signature='';render();networkStatus();if(!intentional){clearPending();if(hadRace||ticket&&previous?.phase==='results')window.roadOnlineGame?.abort();started='';if(ticket){show();report('连接断开 · AI 代驾 / 席位保留最多120秒，请重新进入');}else if(previous?.phase!=='results'){show();report(previous?'连接断开 · 原比赛可能已取消':'连接断开，请重试；单机仍可使用');}}};
  });connecting=attempt;attempt.then(()=>{if(connecting===attempt)connecting=null;},()=>{if(connecting===attempt)connecting=null;});return attempt;
 }
 async function enter(type){
  if(new URLSearchParams(location.search).get('qa')==='1'){report('QA 模式不支持联机');return;}
  if(ticket){report('请先恢复或放弃原比赛');return;}
  if(!window.roadEngineReady){report('请等待3D引擎加载完成');return;}
  if((type==='join'||code.value.trim())&&!/^\d{6,12}$/.test(code.value.trim())){report('请输入6～12位数字房间号');return;}
  $('onlineCreate').disabled=$('onlineJoin').disabled=true;report('正在连接联机服务器…');
  try{await connect();if(intentional||!dialog.open)return;const selected=document.querySelector('[data-outfit][aria-pressed="true"]');send(type,{code:code.value.trim(),name:name.value,outfit:selected?.dataset.outfit||'classic',map:map.value,laps:Number(laps.value),target:Number(target.value),mode:mode.value,reconnect:true});report('等待房间响应…');}catch(e){report(e.message);}finally{refreshTicket();}
 }
 open.onclick=()=>{if(!room){const selected=document.querySelector('[data-scene][aria-pressed="true"]')?.dataset.scene;if(mode.value!=='escape'&&[...map.options].some(o=>o.value===selected))map.value=selected;}show();report(ticket&&!room?'有未结束的比赛，请恢复或放弃原席位':'竞速 / 格斗 / 道具 / 合作逃亡 · 2～8人');};
 $('onlineClose').onclick=()=>{if(room){send('leave');closeSocket();}else closeSocket(true);dialog.close();};
 const roomBody=$('onlineBody');let drag=null,suppressClick=false;
 roomBody.addEventListener('pointerdown',e=>{suppressClick=false;if(!window.roadViewport?.rotated||e.pointerType!=='touch'||!e.isPrimary||e.target.closest?.('input,select,textarea,button,label'))return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,top:roomBody.scrollTop,moved:false};});
 roomBody.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.abs(dx)<8)return;if(!drag.moved&&Math.abs(dx)<Math.abs(dy)){drag=null;return;}drag.moved=true;suppressClick=true;try{roomBody.setPointerCapture(e.pointerId);}catch{}roomBody.scrollTop=drag.top+dx;if(e.cancelable)e.preventDefault();});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])roomBody.addEventListener(type,e=>{if(drag?.id===e.pointerId)drag=null;});
 roomBody.addEventListener('click',e=>{if(suppressClick){suppressClick=false;e.preventDefault();e.stopPropagation();}},true);
 dialog.addEventListener('cancel',e=>{e.preventDefault();$('onlineClose').click();});dialog.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation();});
 $('onlineCreate').onclick=()=>enter('create');$('onlineJoin').onclick=()=>enter('join');$('onlineReady').onclick=()=>{if(room){const mine=room.players.find(p=>p.id===self);send('ready',{ready:!mine?.ready});}};
 $('onlineStart').onclick=()=>send('start');map.onchange=()=>{if(room)send('map',{map:map.value});};$('onlineRematch').onclick=()=>send('rematch');$('onlineSeriesReset').onclick=()=>{if(room?.phase==='lobby'&&room.host===self&&room.series?.rounds&&confirm('重置当前比赛模式的累计积分？其他模式积分不受影响。'))send('series_reset');};
 laps.onchange=()=>{if(room)send('laps',{laps:Number(laps.value)});};
 mode.onchange=()=>{if(room)send('mode',{mode:mode.value});else lockEscape();};
 target.onchange=()=>{if(room)send('target',{target:Number(target.value),mode:mode.value});};
 $('onlineCopy').onclick=async()=>{if(!room||room.phase!=='lobby')return;const url=new URL(location.pathname,location.origin);url.searchParams.set('room',room.code);const data={title:'摩托暴走 · 好友联机',text:'加入我的房间 '+room.code,url:url.href};if(typeof navigator.share==='function'){try{await navigator.share(data);report('邀请分享已完成');return;}catch(e){if(e?.name==='AbortError'){report('已取消分享，可以再次邀请');return;}}}try{await navigator.clipboard.writeText(url.href);report('邀请链接已复制');}catch{report('邀请链接：'+url.href);}};
 async function restore(kind){
  if(!ticket||pending||room)return;
  if(kind==='resume'&&(!window.roadEngineReady||!window.roadOnlineGame?.canResume?.())){show();report('请先结束当前游戏并等待引擎就绪');return;}
  show();pending=kind;refreshTicket();report(kind==='resume'?'正在恢复原比赛…':'正在放弃原席位…');
  try{await connect();if(pending!==kind||!ticket||!dialog.open)return;if(!send(kind,{code:ticket.code,race:ticket.race,token:ticket.token}))throw Error('连接尚未就绪');
   resumeTimer=setTimeout(()=>{closeSocket(true);report('服务器响应超时，请重试');},8000);
  }catch(e){closeSocket(true);report(e.message);}
 }
 $('onlineResume').onclick=()=>restore('resume');
 $('onlineAbandon').onclick=()=>{if(confirm('彻底退出原比赛？此操作无法恢复。'))restore('abandon');};
 $('onlineForget').onclick=()=>{if(confirm('仅清除本机重连凭证？服务端席位会继续保留至超时。')){closeSocket();report('已清除本机重连凭证');}};
 window.roadOnline={serverNow,canSuspend,suspendRace(){if(!canSuspend())return false;closeSocket(true);return true;},get room(){return room},get self(){return self},send,show,leaveRace(){if(room)send('leave');closeSocket();},backToLobby(){show();report('查看累计积分 · 等待房主开启下一场准备，或者退出房间');}};
 refreshTicket();
 const invite=new URLSearchParams(location.search).get('room');if(/^\d{6,12}$/.test(invite||'')){code.value=invite;show();report('好友邀请 · 请输入昵称并加入');}
})();
