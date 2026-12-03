// Executed as an expression with numeric arguments from the Activity. No native bridge.
((pw,ph,l,t,r,b,gl,gt,gr,gb)=>{
 const d=document.documentElement;
 if(!d||!document.body||!(pw>0&&ph>0))return;
 const css=document.createElement('style');
 const id='rf-native-edge-style';
 const previous=document.getElementById(id);
 const style=previous||css;
 style.id=id;
 const x=innerWidth/pw,y=innerHeight/ph;
 const inset=(v,s)=>Math.max(0,Math.min(160,Math.ceil(Number(v)*s)||0));
 const p=[inset(l,x),inset(t,y),inset(r,x),inset(b,y)];
 const g=[inset(Math.max(l,gl),x),inset(Math.max(t,gt),y),inset(Math.max(r,gr),x),inset(Math.max(b,gb),y)];
 const rotated=document.body.classList.contains('game-rotated');
 const logical=a=>rotated?[a[1],a[2],a[3],a[0]]:a;
 const [sl,st,sr,sb]=logical(p),[cl,ct,cr,cb]=logical(g);
 d.classList.add('rf-native-edge');
 for(const [key,value] of Object.entries({l:sl,t:st,r:sr,b:sb,cl,ct,cr,cb}))d.style.setProperty('--rf-'+key,value+'px');
 style.textContent = [
 'html.rf-native-edge body #menuFull,html.rf-native-edge body #androidDownload{display:none!important}',
 'html.rf-native-edge body #overlay{padding:max(6px,var(--rf-t)) max(8px,var(--rf-r)) max(6px,var(--rf-b)) max(8px,var(--rf-l))!important}',
 'html.rf-native-edge body #hud{padding:max(8px,var(--rf-t)) max(12px,var(--rf-r)) max(8px,var(--rf-b)) max(12px,var(--rf-l))!important}',
 'html.rf-native-edge body #raceResult{padding:max(12px,var(--rf-t)) max(12px,var(--rf-r)) max(12px,var(--rf-b)) max(12px,var(--rf-l))!important}',
 'html.rf-native-edge body.mobile.playing{--safe-l:var(--rf-cl);--safe-r:var(--rf-cr);--safe-t:var(--rf-ct);--safe-b:var(--rf-cb)}',
 'html.rf-native-edge body.mobile.playing #joystick{left:max(18px,var(--rf-cl));bottom:max(18px,var(--rf-cb))}',
 'html.rf-native-edge body.mobile.playing .actionPad{right:max(18px,var(--rf-cr));bottom:max(18px,var(--rf-cb))}',
 'html.rf-native-edge body.mobile[data-touch-hand=left].playing #joystick{right:max(18px,var(--rf-cr));left:auto}',
 'html.rf-native-edge body.mobile[data-touch-hand=left].playing .actionPad{left:max(18px,var(--rf-cl));right:auto}',
 'html.rf-native-edge body.mobile.playing #touch .top{right:max(12px,var(--rf-cr));top:max(8px,var(--rf-ct))}',
 'html.rf-native-edge body #dangerHUD{top:max(8px,var(--rf-t))}',
 'html.rf-native-edge body #msg{top:calc(max(8px,var(--rf-t)) + 29px)}',
 'html.rf-native-edge body:not(.game-rotated) dialog[open]{max-width:calc(100vw - 2 * max(8px,var(--rf-l),var(--rf-r)))!important;max-height:calc(100vh - 2 * max(8px,var(--rf-t),var(--rf-b)))!important}'
 ].join('\n');
 if(!previous)d.appendChild(style);
})
