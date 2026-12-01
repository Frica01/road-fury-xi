
// The menu is responsive; gameplay always has a landscape coordinate system.
(()=>{
 function detectMobile(){
  const ua=navigator.userAgent||'';
  const handheld=/Android|iPhone|iPad|iPod|Windows Phone|Mobile/i.test(ua)||(/Macintosh/i.test(ua)&&navigator.maxTouchPoints>1&&matchMedia('(pointer:coarse)').matches);
  if(handheld)return true;
  return matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches;
 }
 const modeSelect=document.getElementById('controlMode');
 let mobile=false;
 function syncMode(){
  const choice=modeSelect.value;
  mobile=choice==='touch'||(choice==='auto'&&detectMobile());
  document.body.classList.toggle('mobile',mobile);
  document.body.classList.toggle('desktop',!mobile);
  document.getElementById('controlModeInfo').textContent=mobile?'当前：手机触控':'当前：电脑键盘';
  window.dispatchEvent(new Event('gamecontrolchange'));
  layout();
 }

 let active=false,w=0,h=0,rotated=false;
 function layout(){
  const pw=Math.max(1,window.innerWidth),ph=Math.max(1,window.innerHeight);
  const rotate=mobile&&active&&pw<ph, nw=rotate?ph:pw,nh=rotate?pw:ph;
  if(nw===w&&nh===h&&rotate===rotated)return;
  w=nw;h=nh;rotated=rotate;
  const b=document.body;b.classList.toggle('game-rotated',rotate);
  b.style.width=w+'px';b.style.height=h+'px';
  b.style.transform=rotate?`translateX(${pw}px) rotate(90deg)`:'none';
  b.style.setProperty('--game-w',w+'px');b.style.setProperty('--game-h',h+'px');
  window.dispatchEvent(new Event('gameviewportchange'));
 }
 function enter(){
  active=true;layout();if(!mobile)return;
  // Do not require native fullscreen or orientation APIs. CSS is the guaranteed layout path.
  try{const p=screen.orientation?.lock?.('landscape');p?.catch?.(()=>{});}catch(_){}
 }
 function leave(){active=false;try{screen.orientation?.unlock?.();}catch(_){}layout();}
 function point(x,y){return rotated?{x:y,y:window.innerWidth-x}:{x,y};}
 window.roadViewport={enter,leave,layout,point,get width(){return w||window.innerWidth},get height(){return h||window.innerHeight},get rotated(){return rotated},get mobile(){return mobile}};
 modeSelect.addEventListener('change',syncMode);syncMode();
 ['resize','orientationchange','pageshow','fullscreenchange'].forEach(e=>window.addEventListener(e,()=>{layout();setTimeout(layout,180);setTimeout(layout,600);}));
 window.visualViewport?.addEventListener('resize',layout);screen.orientation?.addEventListener?.('change',layout);layout();
})();
