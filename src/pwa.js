// RC3: progressive enhancement; no forced navigation or reload.
(()=>{
 const cacheVersion='v136rc1p106';
 const ua=navigator.userAgent||'',native=/RoadFuryXIAndroid\//.test(ua),iphone=/iPhone|iPod/i.test(ua),ios=iphone||/iPad/i.test(ua)||(/Macintosh/i.test(ua)&&navigator.maxTouchPoints>1),wechat=/MicroMessenger/i.test(ua),standalone=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches;
 const $=id=>document.getElementById(id),open=$('pwaOpen'),dialog=$('pwaDialog'),hint=$('pwaHint'),install=$('pwaInstall'),prepare=$('pwaPrepare'),status=$('pwaStatus'),onlineFull=$('onlineFull');
 let prompt=null,registration=null;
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
 function showHelp(){hintUpdate();if(!dialog.open)dialog.showModal();}
 open.onclick=showHelp;
 onlineFull.onclick=async()=>{
  if(native||standalone())return;
  const request=fullscreenRequest();
  if(!request){showHelp();return;}
  try{await request();}catch(_){showHelp();}
 };
 $('pwaClose').onclick=()=>dialog.close();dialog.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation();});
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;hintUpdate();});addEventListener('appinstalled',()=>{prompt=null;hintUpdate();});
 install.onclick=async()=>{if(!prompt)return;const event=prompt;prompt=null;try{await event.prompt();await event.userChoice;}catch(_){}hintUpdate();};
 function report(message){status.textContent=message;}
 function ask(worker,type,timeout=90000){return new Promise((resolve,reject)=>{const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();reject(Error('缓存检查超时'));},timeout);channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();e.data?.ok?resolve(e.data):reject(Error(e.data?.error||'缓存失败'));};try{worker.postMessage({type},[channel.port2]);}catch(e){clearTimeout(timer);channel.port1.close();reject(e);}});}
 async function refresh(){if(!registration?.active)return;try{const r=await ask(registration.active,'RF_STATUS',8000);if(r.version!==cacheVersion){report('新版缓存准备中，请结束比赛后关闭全部游戏页面，再重新打开。');return;}report(r.ready?(navigator.serviceWorker.controller?'离线资源已准备，可断网重新打开游戏。':'资源已准备，请联网刷新一次后再断网。'):'在线游玩按需加载；点击准备离线游戏缓存全部地图、素材和引擎。');prepare.disabled=false;}catch(e){report('缓存状态暂不可用，仍可在线游玩。');}}
 hintUpdate();
 if(!window.isSecureContext){report('当前是 HTTP 入口。从主屏幕打开游戏时，仍需联网。');return;}
 if(!('serviceWorker' in navigator)||new URLSearchParams(location.search).get('qa')==='1'){report('当前环境不支持离线缓存，仍可在线游玩。');return;}
 navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(async r=>{registration=r;const watch=()=>{const worker=r.installing;if(!worker)return;worker.addEventListener('statechange',()=>{if(worker.state==='redundant'&&!r.active)report('离线缓存安装失败，仍可在线游玩。');if(worker.state==='installed'&&navigator.serviceWorker.controller)report('有新版可用。结束比赛后关闭所有游戏页面，再重新打开。');});};watch();r.addEventListener('updatefound',watch);const ready=await navigator.serviceWorker.ready;registration=ready;await refresh();}).catch(()=>report('离线缓存安装失败，仍可在线游玩。'));
 navigator.serviceWorker.addEventListener('controllerchange',refresh);
 prepare.onclick=async()=>{if(!registration?.active)return;prepare.disabled=true;report('正在检查并下载游戏资源，请保持联网…');try{const r=await ask(registration.active,'RF_PREPARE');if(r.version!==cacheVersion)throw Error('请先重新打开新版游戏');await refresh();}catch(e){report('离线准备未完成：'+e.message+'。可稍后重试。');}finally{prepare.disabled=false;}};
})();
