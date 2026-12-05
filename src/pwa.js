// Explicit lobby-only resource updates; no automatic reload or save clearing.
(()=>{
 const cacheVersion='v136rc1p123';
 const ua=navigator.userAgent||'',native=/RoadFuryXIAndroid\//.test(ua),iphone=/iPhone|iPod/i.test(ua),ios=iphone||/iPad/i.test(ua)||(/Macintosh/i.test(ua)&&navigator.maxTouchPoints>1),wechat=/MicroMessenger/i.test(ua),standalone=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches;
 const $=id=>document.getElementById(id),open=$('pwaOpen'),dialog=$('pwaDialog'),hint=$('pwaHint'),install=$('pwaInstall'),prepare=$('pwaPrepare'),status=$('pwaStatus'),onlineFull=$('onlineFull');
 const check=$('pwaUpdateCheck'),apply=$('pwaApplyUpdate');
 let prompt=null,registration=null,updating=false,lastCheck=0;
 const safeToUpdate=()=>!document.hidden&&!document.body.classList.contains('playing')&&!window.roadOnline?.room&&getComputedStyle($('overlay')).display!=='none';
 function fullscreenRequest(){
  const root=document.documentElement;
  if(native||standalone())return null;
  if(typeof root.requestFullscreen==='function'&&document.fullscreenEnabled!==false)return ()=>root.requestFullscreen();
  if(typeof root.webkitRequestFullscreen==='function'&&document.webkitFullscreenEnabled!==false)return ()=>root.webkitRequestFullscreen();
  return null;
 }
 function hintUpdate(){
  const app=standalone(),phoneTab=iphone&&!app;
  open.textContent=phoneTab?'iPhone 全屏游玩说明 ›':'添加到主屏幕 / 离线游戏 ›';
  onlineFull.hidden=app||native;
  onlineFull.textContent=fullscreenRequest()?'申请全屏':phoneTab?'iPhone 全屏说明':'全屏游玩说明';
  if(app){
   hint.textContent='已在独立应用中运行。请横持手机，系统状态栏和手势区域可能仍然可见。';
  }else if(ios){
   const safari='在 Safari 点分享 → 添加到主屏幕。如有「作为网页 App 打开」选项，请开启。添加后从主屏幕图标启动并横持手机。';
   hint.textContent=(wechat?'在微信点右上角「···」选择在浏览器打开，或复制游戏链接到 Safari。':iphone?'iPhone 普通网页不能保证系统全屏；推荐通过主屏幕网页 App 启动。':'')+safari;
  }else{
   hint.textContent='浏览器支持安装时，可点击下方安装按钮，也可从浏览器菜单添加到主屏幕。';
  }
  install.hidden=!prompt||app;
 }
 function showHelp(){hintUpdate();if(!dialog.open)dialog.showModal();if(registration)checkUpdate(false);}
 open.onclick=showHelp;
 onlineFull.onclick=async()=>{
  if(native||standalone())return;
  const request=fullscreenRequest();
  if(!request){showHelp();return;}
  try{await request();}catch(_){showHelp();}
 };
 $('pwaClose').onclick=()=>{if(!updating)dialog.close();};dialog.addEventListener('cancel',e=>{if(updating)e.preventDefault();});dialog.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation();});
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;hintUpdate();});addEventListener('appinstalled',()=>{prompt=null;hintUpdate();});
 install.onclick=async()=>{if(!prompt)return;const event=prompt;prompt=null;try{await event.prompt();await event.userChoice;}catch(_){}hintUpdate();};
 function report(message){status.textContent=message;}
 function ask(worker,type,timeout=90000){return new Promise((resolve,reject)=>{const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();reject(Error('缓存检查超时'));},timeout);channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();e.data?.ok?resolve(e.data):reject(Error(e.data?.error||'缓存失败'));};try{worker.postMessage({type},[channel.port2]);}catch(e){clearTimeout(timer);channel.port1.close();reject(e);}});}
 async function refresh(){if(!registration?.active||updating)return;apply.hidden=!registration.waiting;if(registration.waiting){report('发现新版游戏资源。请返回大厅、结束联机并关闭其他游戏页面后，点击更新。存档保留。');return;}try{const r=await ask(registration.active,'RF_STATUS',8000);if(r.version!==cacheVersion){report('新版缓存准备中，请结束比赛后关闭全部游戏页面，再重新打开。');return;}report(r.ready?(navigator.serviceWorker.controller?'离线资源已准备，可断网重新打开游戏。':'资源已准备，请联网刷新一次后再断网。'):'在线游玩按需加载；点击准备离线游戏缓存全部地图、素材和引擎。');prepare.disabled=false;}catch(e){report('缓存状态暂不可用，仍可在线游玩。');}}
 async function checkUpdate(explicit){if(!registration||updating)return;if(!explicit&&Date.now()-lastCheck<15000){await refresh();return;}lastCheck=Date.now();check.disabled=true;try{await registration.update();await refresh();if(explicit&&!registration.waiting&&!registration.installing)report('当前游戏资源已检查；如有新版，准备完成后会显示更新按钮。');}catch(e){if(explicit)report('检查更新失败，请保持联网后重试；现有资源和存档不受影响。');}finally{check.disabled=false;}}
 // Native Back can dismiss dialogs. Block additional player clicks during activation.
 document.addEventListener('click',e=>{if(updating){e.preventDefault();e.stopImmediatePropagation();}},true);
 check.onclick=()=>checkUpdate(true);
 apply.onclick=async()=>{
  const worker=registration?.waiting;if(updating||!worker)return refresh();
  if(!safeToUpdate()){report('请先结束比赛或退出联机房间，再在大厅更新资源。');return;}
  updating=true;apply.disabled=true;check.disabled=true;$('pwaClose').disabled=true;prepare.disabled=true;
  report('正在切换已准备好的资源版本，请勿关闭页面…');
  try{
   await ask(worker,'RF_ACTIVATE',10000);
   await new Promise((resolve,reject)=>{const timer=setTimeout(()=>{worker.removeEventListener('statechange',state);reject(Error('新版激活超时，请关闭游戏页面后重新打开'));},20000);function state(){if(worker.state==='activated'||worker.state==='redundant'){clearTimeout(timer);worker.removeEventListener('statechange',state);worker.state==='activated'?resolve():reject(Error('新版资源未能激活，请重新检查'));}}worker.addEventListener('statechange',state);state();});
   if(!safeToUpdate())throw Error('当前不是大厅，请结束比赛后关闭游戏重新打开');
   location.reload();
  }catch(e){report(e.message||'资源切换失败，请重试');updating=false;apply.disabled=false;check.disabled=false;$('pwaClose').disabled=false;prepare.disabled=false;apply.hidden=!registration?.waiting;}
 };
 hintUpdate();
 if(!window.isSecureContext){report('当前是 HTTP 入口。从主屏幕打开游戏时，仍需联网。');return;}
 if(!('serviceWorker' in navigator)||new URLSearchParams(location.search).get('qa')==='1'){report('当前环境不支持离线缓存，仍可在线游玩。');return;}
 navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(async r=>{registration=r;check.hidden=false;const watch=()=>{const worker=r.installing;if(!worker)return;worker.addEventListener('statechange',()=>{if(worker.state==='redundant'&&!r.active)report('离线缓存安装失败，仍可在线游玩。');if(worker.state==='installed')refresh();});};watch();r.addEventListener('updatefound',watch);const ready=await navigator.serviceWorker.ready;registration=ready;await refresh();await checkUpdate(false);}).catch(()=>report('离线缓存安装失败，仍可在线游玩。'));
 navigator.serviceWorker.addEventListener('controllerchange',refresh);
 addEventListener('pageshow',()=>checkUpdate(false));document.addEventListener('visibilitychange',()=>{if(!document.hidden&&safeToUpdate())checkUpdate(false);});
 prepare.onclick=async()=>{if(!registration?.active)return;prepare.disabled=true;report('正在检查并下载游戏资源，请保持联网…');try{const r=await ask(registration.active,'RF_PREPARE');if(r.version!==cacheVersion)throw Error('请先重新打开新版游戏');await refresh();}catch(e){report('离线准备未完成：'+e.message+'。可稍后重试。');}finally{prepare.disabled=false;}};
})();
