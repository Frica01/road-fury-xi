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
 let mobile=false,handheld=false,active=false,w=0,h=0,rotated=false,physicalW=0,left=0,top=0,pending=false,autoAttempted=false;
 const fullElement=()=>document.fullscreenElement||document.webkitFullscreenElement;
 const fullButton=document.getElementById('menuFull'),root=document.documentElement;
 const qa=new URLSearchParams(location.search).get('qa')==='1';
 const standalone=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches||(!fullElement()&&matchMedia('(display-mode: fullscreen)').matches);
 const request=()=>typeof root.requestFullscreen==='function'&&document.fullscreenEnabled!==false?root.requestFullscreen:typeof root.webkitRequestFullscreen==='function'&&document.webkitFullscreenEnabled!==false?root.webkitRequestFullscreen:null;
 function updateFullButton(){if(!fullButton)return;const full=!!fullElement();fullButton.hidden=standalone()||!request();fullButton.textContent=full?'退出全屏':'全屏';fullButton.setAttribute('aria-pressed',String(full));fullButton.disabled=pending;}
 function unlock(){try{screen.orientation?.unlock?.();}catch(_){}}
 function lock(){if(!handheld||!fullElement())return;try{screen.orientation?.lock?.('landscape')?.catch?.(()=>{});}catch(_){}}
 function fullscreen(){
  if(pending||fullElement()||qa||standalone()||navigator.userActivation?.isActive===false)return;
  const fn=request();if(!fn)return;
  autoAttempted=true;pending=true;updateFullButton();
  const done=ok=>{pending=false;updateFullButton();layout();if(ok)lock();};
  try{Promise.resolve(fn.call(root)).then(()=>done(true),()=>done(false));}
  catch(_){done(false);}
 }
 // First trusted page click on handheld, menu on desktop; never request on page load.
 // Do not hijack scrolling,
 // text entry, native select menus, or repeatedly request after a voluntary exit.
 function firstMenuGesture(e){
  if(autoAttempted||qa||active||e.isTrusted!==true||standalone()||!request())return;
  if(!handheld&&!e.target.closest?.('#overlay'))return;
  if(!e.target.closest||e.target.closest('input,select,textarea,label,[contenteditable],#menuFull,#guideFull,#pwaInstall,#onlineCopy,#cloudCopy,#onlineFull,[data-no-auto-fullscreen]'))return;
  if(e.type==='keydown'&&(e.repeat||!['Enter',' '].includes(e.key)))return;
  if(navigator.userActivation?.isActive===false)return;
  autoAttempted=true;fullscreen();
 }
 fullButton?.addEventListener('click',()=>{autoAttempted=true;if(fullElement()){const exit=document.exitFullscreen||document.webkitExitFullscreen;try{Promise.resolve(exit?.call(document)).catch(()=>{});}catch{}return;}fullscreen();});
 document.addEventListener('click',firstMenuGesture,true);document.addEventListener('keydown',firstMenuGesture,true);
 function syncMode(){
  const choice=modeSelect.value;
  handheld=detectMobile()||choice==='touch';mobile=choice==='touch'||(choice==='auto'&&handheld);b.classList.toggle('landscape-ui',handheld);
  b.classList.toggle('mobile',mobile);b.classList.toggle('desktop',!mobile);
  if(mobile){if(rescue.parentNode!==toolbar)toolbar.prepend(rescue);}else{if(rescue.parentNode!==home)home.insertBefore(rescue,next);if(!handheld)unlock();}
  document.getElementById('controlModeInfo').textContent=mobile?'当前：手机触控':'当前：电脑键盘';
  window.dispatchEvent(new Event('gamecontrolchange'));layout();
 }
 // Race surface only: native gestures must not steal repeated or simultaneous input.
 function raceSurface(){return handheld&&active&&b.classList.contains('playing')&&!document.querySelector('dialog[open]');}
 function controlTarget(e){return !!e.target.closest?.('#touch [data-key],#joystick,#joystickZone');}
 function cancelGesture(e){if(e.cancelable)e.preventDefault();}
 for(const type of ['gesturestart','gesturechange','gestureend','dblclick'])document.addEventListener(type,e=>{if(raceSurface())cancelGesture(e);},{capture:true,passive:false});
 for(const type of ['touchstart','touchmove'])document.addEventListener(type,e=>{if(raceSurface()&&e.touches.length>1)cancelGesture(e);},{capture:true,passive:false});
 // Data-key controls use Pointer Events, not compatibility clicks. Cancel touchend
 // to stop Safari's double-tap recognizer without swallowing click-only menu controls.
 document.addEventListener('touchend',e=>{if(raceSurface()&&controlTarget(e))cancelGesture(e);},{capture:true,passive:false});
 function layout(){
  const vv=window.visualViewport,validVV=handheld&&vv&&Number.isFinite(vv.width)&&Number.isFinite(vv.height)&&vv.width>0&&vv.height>0;
  const useVV=validVV&&(Math.abs(vv.scale-1)<.01||raceSurface());
  // If native zoom already slipped through, fit the visible CSS-pixel rectangle
  // instead of reverting to the larger layout viewport and cropping the race.
  const pw=Math.max(1,Math.round(useVV?Math.min(innerWidth,vv.width):innerWidth)),ph=Math.max(1,Math.round(useVV?Math.min(innerHeight,vv.height):innerHeight));
  const x=useVV&&Number.isFinite(vv.offsetLeft)?vv.offsetLeft:0,y=useVV&&Number.isFinite(vv.offsetTop)?vv.offsetTop:0;
  const rotate=handheld&&pw<ph,nw=rotate?ph:pw,nh=rotate?pw:ph;
  if(nw===w&&nh===h&&rotate===rotated&&x===left&&y===top)return;
  w=nw;h=nh;rotated=rotate;physicalW=pw;left=x;top=y;
  b.classList.toggle('game-rotated',rotate);
  b.style.width=w+'px';b.style.height=h+'px';b.style.left=left+'px';b.style.top=top+'px';
  b.style.transform=rotate?`translateX(${pw}px) rotate(90deg)`:'none';
  b.style.setProperty('--game-w',w+'px');b.style.setProperty('--game-h',h+'px');
  b.style.setProperty('--game-center-x',(x+pw/2)+'px');b.style.setProperty('--game-center-y',(y+ph/2)+'px');
  window.dispatchEvent(new Event('gameviewportchange'));
 }
 function enter(){active=true;layout();if(fullElement())lock();}
 function leave(){active=false;layout();}
 function point(x,y){return rotated?{x:y-top,y:physicalW-(x-left)}:{x:x-left,y:y-top};}
 window.roadViewport={enter,leave,layout,point,fullscreen,get handheld(){return handheld},get width(){return w||innerWidth},get height(){return h||innerHeight},get rotated(){return rotated},get mobile(){return mobile}};
 function refresh(){layout();setTimeout(layout,180);setTimeout(layout,600);}
 function fullChanged(){if(!fullElement()&&!pending){unlock();}else if(fullElement()){autoAttempted=true;if(handheld)lock();}updateFullButton();refresh();}
 modeSelect.addEventListener('change',syncMode);syncMode();updateFullButton();
 ['resize','orientationchange','pageshow'].forEach(e=>window.addEventListener(e,refresh));
 ['fullscreenchange','webkitfullscreenchange'].forEach(e=>document.addEventListener(e,fullChanged));
 let viewportFrame=0;function scheduleViewport(){if(viewportFrame)return;viewportFrame=requestAnimationFrame(()=>{viewportFrame=0;layout();});}
 window.visualViewport?.addEventListener('resize',scheduleViewport);window.visualViewport?.addEventListener('scroll',scheduleViewport);screen.orientation?.addEventListener?.('change',layout);layout();
})();
