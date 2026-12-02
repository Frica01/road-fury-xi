// Landscape-first handheld UI; native fullscreen is progressive enhancement.
(()=>{
 function detectMobile(){
  const ua=navigator.userAgent||'';
  const handheld=/Android|iPhone|iPad|iPod|Windows Phone|Mobile/i.test(ua)||(/Macintosh/i.test(ua)&&navigator.maxTouchPoints>1&&matchMedia('(pointer:coarse)').matches);
  return handheld||(matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches);
 }
 const modeSelect=document.getElementById('controlMode'),b=document.body;
 const rescue=document.getElementById('rescueBtn'),toolbar=document.querySelector('#touch .actionPad');
 const home=rescue.parentNode,next=rescue.nextSibling;
 let mobile=false,handheld=false,active=false,w=0,h=0,rotated=false,physicalW=0,left=0,top=0,ownsFullscreen=false,pending=false;
 const fullElement=()=>document.fullscreenElement||document.webkitFullscreenElement;
 function unlock(){try{screen.orientation?.unlock?.();}catch(_){}}
 function lock(){if(!handheld||!fullElement())return;try{screen.orientation?.lock?.('landscape')?.catch?.(()=>{});}catch(_){}}
 function exitOwned(){if(!ownsFullscreen)return;ownsFullscreen=false;if(!fullElement())return;try{const exit=document.exitFullscreen||document.webkitExitFullscreen;exit?.call(document)?.catch?.(()=>{});}catch(_){}}
 function fullscreen(){
  if(pending||fullElement()||new URLSearchParams(location.search).get('qa')==='1'||navigator.userActivation?.isActive===false)return;
  const root=document.documentElement,request=root.requestFullscreen||root.webkitRequestFullscreen;
  if(!request)return;
  pending=true;ownsFullscreen=true;
  try{Promise.resolve(request.call(root)).then(()=>{pending=false;if(!handheld){exitOwned();return;}layout();lock();},()=>{pending=false;ownsFullscreen=false;layout();});}
  catch(_){pending=false;ownsFullscreen=false;layout();}
 }
 function syncMode(){
  const choice=modeSelect.value;
  handheld=detectMobile()||choice==='touch';mobile=choice==='touch'||(choice==='auto'&&handheld);b.classList.toggle('landscape-ui',handheld);
  b.classList.toggle('mobile',mobile);b.classList.toggle('desktop',!mobile);
  if(mobile){if(rescue.parentNode!==toolbar)toolbar.prepend(rescue);}else{if(rescue.parentNode!==home)home.insertBefore(rescue,next);if(!handheld){unlock();if(!pending)exitOwned();}}
  document.getElementById('controlModeInfo').textContent=mobile?'当前：手机触控':'当前：电脑键盘';
  window.dispatchEvent(new Event('gamecontrolchange'));layout();
 }
 function layout(){
  const vv=window.visualViewport,useVV=handheld&&vv&&Math.abs(vv.scale-1)<.01;
  const pw=Math.max(1,Math.round(useVV?Math.min(innerWidth,vv.width):innerWidth)),ph=Math.max(1,Math.round(useVV?Math.min(innerHeight,vv.height):innerHeight));
  const x=useVV?vv.offsetLeft:0,y=useVV?vv.offsetTop:0;
  const rotate=handheld&&pw<ph,nw=rotate?ph:pw,nh=rotate?pw:ph;
  if(nw===w&&nh===h&&rotate===rotated&&x===left&&y===top)return;
  w=nw;h=nh;rotated=rotate;physicalW=pw;left=x;top=y;
  b.classList.toggle('game-rotated',rotate);
  b.style.width=w+'px';b.style.height=h+'px';b.style.left=left+'px';b.style.top=top+'px';
  b.style.transform=rotate?`translateX(${pw}px) rotate(90deg)`:'none';
  b.style.setProperty('--game-w',w+'px');b.style.setProperty('--game-h',h+'px');
  window.dispatchEvent(new Event('gameviewportchange'));
 }
 function enter(){const first=!active;active=true;layout();if(handheld&&first){if(fullElement())lock();else fullscreen();}}
 function leave(){active=false;layout();}
 function point(x,y){return rotated?{x:y-top,y:physicalW-(x-left)}:{x:x-left,y:y-top};}
 window.roadViewport={enter,leave,layout,point,fullscreen,get handheld(){return handheld},get width(){return w||innerWidth},get height(){return h||innerHeight},get rotated(){return rotated},get mobile(){return mobile}};
 function refresh(){layout();setTimeout(layout,180);setTimeout(layout,600);}
 function fullChanged(){if(!fullElement()&&!pending){ownsFullscreen=false;unlock();}else if(fullElement()&&handheld)lock();refresh();}
 modeSelect.addEventListener('change',syncMode);syncMode();
 ['resize','orientationchange','pageshow'].forEach(e=>window.addEventListener(e,refresh));
 ['fullscreenchange','webkitfullscreenchange'].forEach(e=>document.addEventListener(e,fullChanged));
 window.visualViewport?.addEventListener('resize',layout);window.visualViewport?.addEventListener('scroll',layout);screen.orientation?.addEventListener?.('change',layout);layout();
})();
