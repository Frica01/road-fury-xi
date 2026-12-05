import {createNativeRig} from '../native-rig.js';
import {LENGTH,LIMIT,STEP,RIDES,GATES,HAMMERS,center,height,hammerX,routeAt,routeWindow,createRace,stepRace,rank,flight,canLaunch} from './logic.js';
const $=id=>document.getElementById(id),B=globalThis.BABYLON,boot=performance.now(),qa=['127.0.0.1','localhost','[::1]'].includes(location.hostname)&&new URLSearchParams(location.search).get('qa')==='1';
let engine,scene,camera,rigs=[],rivalRigs=[],hammers=[],rings=[],ribbons=[],shadowDiscs=[],race=null,selected='duck',variant='possibility',mode='boot',count=0,acc=0,left=false,right=false,skill=false,pausedFrom='race',sound=true,audio=null,lastCue='',cueUntil=0,readyMs=0,startMark=0,startFrameMs=null,frames=[],frameCount=0,disposed=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
const V=(x=0,y=0,z=0)=>new B.Vector3(x,y,z);
const tips={duck:'左侧蓝色水路：在水门前开启水上冲刺，不再减速。',carpet:'右侧紫色气流：御风飞跃穿门，还能越过移动摆锤。',cart:'中央橙色赛道：疯狂下坡最快，但技能期间转向更重。'};
function visible(id,on){$(id).hidden=!on;}
function mat(name,hex,glow=0){const m=new B.StandardMaterial(name,scene);m.diffuseColor=B.Color3.FromHexString(hex);m.specularColor=new B.Color3(.16,.16,.16);m.emissiveColor=m.diffuseColor.scale(glow);return m;}
const palette={road:'#533e82',water:'#27cce3',flight:'#a16be6',cart:'#ffb33f',edge:'#fff0b1',green:'#38d2a5',pink:'#ff648d',yellow:'#ffcf42',purple:'#a16bfa',blue:'#43a7ff',white:'#fff1d8',sea:'#28b8ce',trunk:'#9c567e',dark:'#382657'};
let materials;
function mesh(name,kind,opts,m,x,y,z){const a=B.MeshBuilder[kind](name,opts,scene);a.position.set(x,y,z);a.material=m;return a;}
function strip(name,x0,x1,m,y=.02){const pos=[],indices=[],norm=[];for(let d=-25,i=0;d<=LENGTH+75;d+=3,i++){for(const x of [x0,x1])pos.push(center(d)+x,height(d)+y,-d);if(i>0){let k=i*2;indices.push(k-2,k-1,k,k,k-1,k+1);}}B.VertexData.ComputeNormals(pos,indices,norm);const a=new B.Mesh(name,scene),vd=new B.VertexData();vd.positions=pos;vd.indices=indices;vd.normals=norm;vd.applyToMesh(a);a.material=m;m.backFaceCulling=false;return a;}
function prop(name,kind,opts,m,x,y,z,batch){const a=mesh(name,kind,opts,m,x,y,z);batch.push(a);return a;}
function mergeBatch(batch){const groups=new Map();for(const a of batch){let arr=groups.get(a.material);if(!arr)groups.set(a.material,arr=[]);arr.push(a);}for(const [m,arr] of groups){if(arr.length<2)continue;const out=B.Mesh.MergeMeshes(arr,true,true,undefined,false,false);if(out){out.material=m;out.freezeWorldMatrix();}}}
function arch(g,i,batch){
 const x=center(g),y=height(g),z=-g;for(const [lane,offset,m] of [['duck',-5.25,materials.water],['cart',0,materials.cart],['carpet',5.25,materials.flight]]){
  for(const dx of [-2.2,2.2])prop('gate-post', 'CreateCylinder',{height:4.4,diameter:.34,tessellation:10},m,x+offset+dx,y+2.2,z,batch);
  prop('gate-bar','CreateBox',{width:4.75,height:.65,depth:.42},m,x+offset,y+4.35,z,batch);
  const ring=mesh('gate-ring-'+i+'-'+lane,'CreateTorus',{diameter:2.6,thickness:.17,tessellation:24},m,x+offset,y+2.05,z);ring.rotation.x=Math.PI/2;rings.push({ring,g,lane});
  // Original silhouettes: a three-drop wave, swept wings, and twin chevrons. Static, batched, no new material.
  const sign=(kind,opts,dx,dy,angle=0)=>{const a=prop('gate-symbol-'+lane,kind,opts,materials.white,x+offset+dx,y+5.12+dy,z,batch);a.rotation.z=angle;return a;};
  if(lane==='duck'){for(const [dx,dy] of [[-.77,-.10],[0,.28],[.77,-.10]]){const a=sign('CreateSphere',{diameter:.74,segments:8},dx,dy);a.scaling.set(.9,1.32,.58);}}
  else if(lane==='carpet'){sign('CreateBox',{width:1.25,height:.24,depth:.28},-.55,.07,.45);sign('CreateBox',{width:1.25,height:.24,depth:.28},.55,.07,-.45);sign('CreateSphere',{diameter:.45,segments:8},0,-.18);}
  else{for(const dx of [-.64,.64]){sign('CreateBox',{width:.78,height:.22,depth:.28},dx,.22,-.64);sign('CreateBox',{width:.78,height:.22,depth:.28},dx,-.22,.64);}}
 }
}
function buildWorld(){
 materials=Object.fromEntries(Object.entries(palette).map(([k,c])=>[k,mat(k,c,['water','flight','cart','edge','pink','yellow'].includes(k)?.14:0)]));
 strip('road',-8.2,8.2,materials.road);strip('blue-water-route',-7.5,-3.05,materials.water,.04);strip('orange-ground-route',-2.9,2.9,materials.cart,.04);strip('violet-air-route',3.05,7.5,materials.flight,.04);strip('edge-l',-8.15,-7.75,materials.edge,.07);strip('edge-r',7.75,8.15,materials.edge,.07);
 const sea=mesh('turquoise-ocean','CreateGround',{width:240,height:LENGTH+260},materials.sea,0,-1.9,-LENGTH/2);sea.freezeWorldMatrix();
 const batch=[];for(let d=-18,i=0;d<LENGTH+40;d+=15,i++){
  const c=center(d),y=height(d),z=-d;
  for(const x of [-3,3])prop('road-dash','CreateBox',{width:.12,height:.035,depth:3.6},materials.white,c+x,y+.095,z,batch);
  for(const side of [-1,1]){
   prop('island-bank','CreateBox',{width:5.8,height:.65,depth:15.4},materials.green,c+side*11.05,y-.33,z,batch);
   prop('edge-candy','CreateBox',{width:.36,height:.28,depth:2.9},i%2?materials.pink:materials.yellow,c+side*8.15,y+.18,z,batch);
   if(i%2===0){const tx=c+side*(12.1+(i%3)*.4);prop('palm-trunk','CreateCylinder',{height:3.8,diameterTop:.18,diameterBottom:.48,tessellation:8},materials.trunk,tx,y+1.8,z,batch);
    for(let j=0;j<4;j++){const a=j*Math.PI/2+i*.31,leaf=prop('palm-leaf','CreateSphere',{diameter:1,segments:6},i%4?materials.green:materials.yellow,tx+Math.cos(a)*1.1,y+3.95,z+Math.sin(a)*1.1,batch);leaf.scaling.set(2.6,.45,.85);leaf.rotation.y=-a;}
   }
   if(i%5===0){const x=c+side*20;const island=prop('candy-islet','CreateSphere',{diameter:1,segments:8},side>0?materials.purple:materials.pink,x,-1.1,z,batch);island.scaling.set(8.4,3.4,9.5);
    const top=prop('candy-dome','CreateSphere',{diameter:1,segments:8},i%2?materials.blue:materials.yellow,x,1,z,batch);top.scaling.set(4,5.8,4);}
  }
 }
 GATES.forEach((g,i)=>arch(g,i,batch));
 for(let i=0;i<HAMMERS.length;i++){const h=HAMMERS[i],x=center(h.d),y=height(h.d),z=-h.d;
  for(const dx of [-8,8])prop('hammer-support','CreateCylinder',{height:6.2,diameter:.55,tessellation:10},materials.pink,x+dx,y+3.1,z,batch);
  prop('hammer-beam','CreateBox',{width:16.5,height:.65,depth:.55},materials.yellow,x,y+6,z,batch);
  const root=new B.TransformNode('swing-'+i,scene);root.position.set(x,y,z);const rope=mesh('swing-stem','CreateCylinder',{height:4.6,diameter:.13,tessellation:6},materials.dark,0,3.65,0);rope.parent=root;
  const head=mesh('swing-head','CreateSphere',{diameter:1,segments:12},materials.pink,0,1.4,0);head.scaling.set(3.5,2.3,2.2);head.parent=root;const stripe=mesh('swing-band','CreateTorus',{diameter:2.2,thickness:.2,tessellation:16},materials.yellow,0,1.4,0);stripe.rotation.z=Math.PI/2;stripe.parent=root;hammers.push(root);
 }
 for(let i=0;i<12;i++){const x=center(LENGTH)-7.4+i*1.35;prop('finish-check','CreateBox',{width:1.32,height:.05,depth:2.6},i%2?materials.white:materials.dark,x,height(LENGTH)+.12,-LENGTH,batch);}
 mergeBatch(batch);
}
function decorateRig(rig,id){
 const colors={duck:{amber:'#ffcf31',gold:'#ff7940',scarlet:'#ff5082'},carpet:{violet:'#a65bff',gold:'#ffc943',scarlet:'#ff5d85'},cart:{alloy:'#dde4ff',scarlet:'#ff5782',amber:'#ffce3e'}};
 for(const node of rig.root.getChildMeshes()){const m=node.material,key=m?.name.split(':').at(-1),c=colors[id]?.[key];if(c){m.albedoColor=B.Color3.FromHexString(c);m.roughness=.52;m.metallic=.12;}}
}
function createRigs(){
 for(const id of Object.keys(RIDES)){const r=createNativeRig(B,scene,id,'mid',true);decorateRig(r,id);rigs.push({id,r});}
 for(const id of Object.keys(RIDES)){const r=createNativeRig(B,scene,id,'low',true);decorateRig(r,id);rivalRigs.push({id,r});}
 const sm=mat('contact','#2b194a');sm.alpha=.33;sm.disableLighting=true;
 for(let i=0;i<4;i++){const m=mesh('contact-'+i,'CreateDisc',{radius:1,tessellation:20},sm,0,0,0);m.rotation.x=Math.PI/2;m.scaling.set(1.15,1.8,1);shadowDiscs.push(m);}
 for(let i=0;i<10;i++){const m=mat('speed-'+i,i%2?'#fff39b':'#7af9ff',.9);m.alpha=.66;const bar=mesh('speed-ribbon-'+i,'CreateBox',{width:.055,height:.055,depth:4.2+i%3},m,0,0,0);bar.setEnabled(false);ribbons.push(bar);}
}
function setRigs(){for(const o of rigs)o.r.root.setEnabled(o.id===selected);for(const o of rivalRigs)o.r.root.setEnabled(mode!=='lobby'&&mode!=='boot');}
function rigPose(r,p,t,i){const d=p.d,x=center(d)+p.x,y=height(d)+flight(p);r.root.position.set(x,y,-d);r.root.rotationQuaternion=B.Quaternion.RotationYawPitchRoll(-Math.atan((center(d+.5)-center(d-.5)))+p.steer*.13,0,-p.steer*.10);r.pose({d,v:p.v,raceSeconds:t,steer:p.steer,reduced});const sh=shadowDiscs[i];sh.position.set(x,height(d)+.12,-d);sh.scaling.set(1.15+flight(p)*.25,1.8+flight(p)*.25,1);sh.setEnabled(true);}
function updateWorld(t,d){for(let i=0;i<hammers.length;i++){const h=HAMMERS[i];hammers[i].position.x=center(h.d)+hammerX(h,t);}for(const o of rings){o.ring.scaling.setAll(1+(!reduced?.06*Math.sin(t*3+o.g):0));}}
function lobbyView(t){const p={id:selected,d:4,x:0,v:0,steer:0,active:0};rigPose(rigs.find(o=>o.id===selected).r,p,t,0);for(let i=1;i<4;i++)shadowDiscs[i].setEnabled(false);const x=center(4);camera.position.set(x+5.3,3.9,3.5);camera.setTarget(V(x,1.25,-4));camera.fov=.79;updateWorld(t,0);for(const o of ribbons)o.setEnabled(false);}
function cue(s,sec=1.1){lastCue=s;cueUntil=(race?.time||0)+sec;$('cue').textContent=s;}
function beep(kind){if(!sound||!audio||audio.state!=='running')return;try{const o=audio.createOscillator(),g=audio.createGain(),now=audio.currentTime;const hz=kind==='hit'?95:kind==='gate'?680:kind==='launch'?440:kind==='finish'?880:260;o.type=kind==='hit'?'triangle':'sine';o.frequency.setValueAtTime(hz,now);o.frequency.exponentialRampToValueAtTime(hz*(kind==='hit'?.48:1.75),now+.15);g.gain.setValueAtTime(.06,now);g.gain.exponentialRampToValueAtTime(.001,now+.22);o.connect(g).connect(audio.destination);o.start();o.stop(now+.24);}catch{}}
function unlockSound(){try{if(!audio){const A=window.AudioContext||window.webkitAudioContext;if(A)audio=new A();}audio?.resume()?.catch(()=>{});}catch{}}
function simulate(){stepRace(race,{steer:Number(right)-Number(left),skill},STEP);skill=false;for(const e of race.events){if(e.kind==='gate')cue(canLaunch(race.player)?'穿门！再按弹射 / 保留技能':'专属捷径！ ×'+e.count,1.5);else if(e.kind==='launch')cue('彩虹弹射！',.85);else if(e.kind==='hit')cue('哎呀！被摆锤撞飞',1.25);else if(e.kind==='skill')cue(RIDES[e.id].skill+'！');beep(e.kind);}if(race.done)finish();}
function renderRace(dt){const p=race.player;rigPose(rigs.find(o=>o.id===selected).r,p,race.time,0);race.rivals.forEach((a,i)=>rigPose(rivalRigs.find(o=>o.id===a.id).r,a,race.time,i+1));updateWorld(race.time,p.d);const tx=center(p.d)+p.x*.48,ty=height(p.d)+4.2+flight(p)*.5,tz=-p.d+8.5,blend=reduced?1:1-Math.exp(-dt*12);camera.position.x=lerp(camera.position.x,tx,blend);camera.position.y=lerp(camera.position.y,ty,blend);camera.position.z=lerp(camera.position.z,tz,blend);camera.setTarget(V(center(p.d+13)+p.x*.32,height(p.d+13)+1.4+flight(p)*.35,-p.d-13));camera.fov=lerp(camera.fov,(p.burst||p.active)&&!reduced?(p.burst?1.03:.98):.80,blend);
 ribbons.forEach((a,i)=>{a.setEnabled((p.active>0||p.burst>0)&&!reduced);if(a.isEnabled()){const side=i%2?1:-1;const d=p.d+4+(i>>1)*4-((race.time*30)%4);a.position.set(center(d)+side*(4.1+(i%3)*.55),height(d)+.38+(i%3)*.38,-d);a.rotation.y=-Math.atan(center(d+.5)-center(d-.5));}});
 $('rank').textContent=rank(race)+'/4';$('speed').textContent=Math.round(p.v*3.6);$('clock').textContent=Math.ceil(LIMIT-race.time)+'秒';$('gateCount').textContent='捷径 '+p.gates+' / 7';$('progress').style.width=(100*p.d/LENGTH)+'%';const offer=canLaunch(p);$('skillName').textContent=offer?'彩虹弹射':RIDES[selected].skill;$('cool').textContent=offer?'可选 '+Math.max(0,p.active-.18).toFixed(1)+'秒':p.cooldown>0?p.cooldown.toFixed(1)+'秒':'就绪';$('skill').dataset.ready=String(offer||p.cooldown<=0);if(mode==='race'&&race.time>cueUntil){const next=GATES[p.gateSeen],gap=next===undefined?999:next-p.d;const v=gap>0&&gap<85?'捷径门 '+Math.ceil(gap)+'m · '+(routeAt(p.x)===selected?'准备技能':'切换专属路线'):'';if(v!==lastCue){lastCue=v;$('cue').textContent=v;}}
}
function clearInput(){left=right=skill=false;$('left').classList.remove('held');$('right').classList.remove('held');}
function start(){if(!['lobby','result','paused'].includes(mode))return;unlockSound();clearInput();race=createRace(selected,variant);mode='countdown';count=3;acc=0;frames=[];startFrameMs=null;startMark=performance.now();lastCue='';cueUntil=0;visible('lobby',false);visible('dialog',false);visible('race',true);$('countdown').textContent='3';$('cue').textContent='';setRigs();camera.position.set(center(0),4.2,8.5);camera.setTarget(V(0,1.4,-13));camera.fov=.8;renderRace(1);}
function finish(){if(mode==='result')return;mode='result';clearInput();$('countdown').textContent='';$('resultTag').textContent='彩虹岛 · 完赛';$('resultTitle').textContent=race.place===1?'彩虹冠军！':'第 '+race.place+' 名';$('resultText').textContent=(race.player.finish!==null?race.player.finish.toFixed(1)+'秒':'90秒挑战结束')+' · 捷径 '+race.player.gates+'/7 · 碰撞 '+race.player.hitCount+' 次'+(race.variant==='possibility'?' · 弹射 '+race.player.launches+' 次':'');visible('resume',false);visible('dialog',true);beep('finish');}
function pause(){if(!['countdown','race'].includes(mode))return;pausedFrom=mode;mode='paused';clearInput();$('resultTag').textContent='彩虹岛';$('resultTitle').textContent='暂停';$('resultText').textContent='准备好再冲一次。';visible('resume',true);visible('dialog',true);}
function resume(){if(mode!=='paused')return;mode=pausedFrom;acc=0;visible('dialog',false);}
function home(){mode='lobby';race=null;clearInput();visible('race',false);visible('dialog',false);visible('lobby',true);setRigs();lobbyView(0);}
function select(id){if(mode!=='lobby'||!RIDES[id])return;selected=id;for(const b of document.querySelectorAll('[data-ride]'))b.setAttribute('aria-pressed',String(b.dataset.ride===id));updateTip();setRigs();lobbyView(0);}
function updateTip(){$('tip').textContent=tips[selected]+(variant==='possibility'?' 穿门后可二次按键弹射，或保留技能。':'');}
function frame(){if(disposed)return;const raw=engine.getDeltaTime(),dt=clamp(raw/1000,0,.1);if(mode==='lobby')lobbyView(performance.now()/1000);else if(race){if(mode==='countdown'&&!qa){count-=dt;$('countdown').textContent=count>0?String(Math.ceil(count)):'';if(count<=0)mode='race';}if(mode==='race'&&!qa){acc+=dt;while(acc>=STEP&&mode==='race'){simulate();acc-=STEP;}}if(mode==='race'||mode==='countdown'){renderRace(dt);if(!qa&&raw>0&&frames.length<5400)frames.push(raw);}}
 scene.render();frameCount++;if(startMark&&startFrameMs===null&&mode!=='lobby')startFrameMs=performance.now()-startMark;}
function audit(){const a=[...frames].sort((x,y)=>x-y);return {mode,selected,variant,launches:race?.player.launches??0,launchReady:race?canLaunch(race.player):false,burst:race?.player.burst??0,flight:race?flight(race.player):0,time:race?.time??0,d:race?.player.d??0,place:race?.place??null,gates:race?.player.gates??0,hits:race?.player.hitCount??0,active:race?.player.active??0,cooldown:race?.player.cooldown??0,readyMs,startFrameMs,frameCount,samples:a.length,p95:a.length?a[Math.floor((a.length-1)*.95)]:null,p99:a.length?a[Math.floor((a.length-1)*.99)]:null,meshes:scene?.meshes.length,materials:scene?.materials.length,engines:B.Engine.Instances.length,triangles:rigs.map(o=>o.r.audit().triangles),babylon:B.Engine.Version,webgl:engine?.webGLVersion,disposed};}
function dispose(){if(disposed)return;disposed=true;clearInput();engine?.stopRenderLoop();for(const o of [...rigs,...rivalRigs])o.r.dispose();scene?.dispose();engine?.dispose();audio?.close()?.catch(()=>{});}
function controls(){
 for(const b of document.querySelectorAll('[data-ride]'))b.onclick=()=>select(b.dataset.ride);$('start').onclick=start;$('again').onclick=start;$('home').onclick=home;$('pause').onclick=pause;$('resume').onclick=resume;
 $('variant').onclick=()=>{if(mode!=='lobby')return;variant=variant==='possibility'?'classic':'possibility';$('variant').textContent=variant==='possibility'?'弹射实验：开':'原版规则：开';$('variant').setAttribute('aria-pressed',String(variant==='possibility'));updateTip();};
 $('sound').onclick=()=>{sound=!sound;$('sound').textContent='音效 '+(sound?'开':'关');$('sound').setAttribute('aria-pressed',String(sound));};
 $('full').onclick=()=>{try{if(document.fullscreenElement)document.exitFullscreen()?.catch(()=>{});else document.documentElement.requestFullscreen?.()?.catch(()=>{});}catch{}};
 for(const [id,set] of [['left',v=>left=v],['right',v=>right=v]]){const b=$(id);b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);set(true);b.classList.add('held');};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{set(false);b.classList.remove('held');};}
 $('skill').onpointerdown=e=>{e.preventDefault();skill=true;unlockSound();};$('skill').onclick=e=>{if(e.detail===0)skill=true;};
 addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight',' ','Escape','a','d'].includes(e.key))e.preventDefault();if(e.key==='ArrowLeft'||e.key==='a')left=true;if(e.key==='ArrowRight'||e.key==='d')right=true;if(e.key===' '&&!e.repeat)skill=true;if(e.key==='Escape'&&!e.repeat){if(mode==='paused')resume();else pause();}});addEventListener('keyup',e=>{if(e.key==='ArrowLeft'||e.key==='a')left=false;if(e.key==='ArrowRight'||e.key==='d')right=false;});addEventListener('blur',()=>{clearInput();pause();});document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();pause();}});addEventListener('resize',()=>engine?.resize());addEventListener('pagehide',e=>{if(!e.persisted)dispose();else pause();});$('retryBoot').onclick=()=>location.reload();
}
async function init(){
 controls();if(!B||B.Engine.Version!=='9.38.1')throw Error('Babylon 本地运行时缺失或版本不符');
 engine=new B.Engine($('view'),true,{preserveDrawingBuffer:false,stencil:false,antialias:true},false);engine.onContextLostObservable.add(()=>{clearInput();pause();$('loadtext').textContent='图形上下文丢失，请重新加载实验。';$('retryBoot').hidden=false;visible('loading',true);});engine.setHardwareScalingLevel(Math.max(1,Math.min(2,devicePixelRatio/1.25)));scene=new B.Scene(engine);scene.useRightHandedSystem=true;scene.clearColor=new B.Color4(.43,.79,.98,1);scene.fogMode=B.Scene.FOGMODE_LINEAR;scene.fogColor=new B.Color3(.48,.82,.97);scene.fogStart=58;scene.fogEnd=160;
 camera=new B.FreeCamera('chase',V(0,4.2,8.5),scene);camera.minZ=.15;camera.maxZ=210;camera.fov=.8;scene.activeCamera=camera;const sky=new B.HemisphericLight('sky',V(0,1,0),scene);sky.intensity=1.5;sky.groundColor=new B.Color3(.48,.28,.65);const sun=new B.DirectionalLight('sun',V(-.45,-1,-.5),scene);sun.intensity=2.0;sun.diffuse=new B.Color3(1,.87,.67);
 buildWorld();createRigs();$('loadtext').textContent='预热全部座驾与材质…';lobbyView(0);
 const compiled=new Set();for(const m of scene.meshes){if(m.material&&!compiled.has(m.material)){compiled.add(m.material);await m.material.forceCompilationAsync(m);}}
 mode='lobby';setRigs();lobbyView(0);await scene.whenReadyAsync();scene.render();readyMs=performance.now()-boot;visible('loading',false);visible('lobby',true);$('start').disabled=false;engine.runRenderLoop(frame);
 if(qa)window.funQA={audit,step:(seconds,steer=0,activate=false)=>{if(!race)throw Error('start first');if(mode==='countdown'){mode='race';$('countdown').textContent='';}let n=Math.round(seconds/STEP);if(n<0||n>5400)throw Error('step budget');for(let i=0;i<n&&mode==='race';i++){left=steer<0;right=steer>0;skill=activate&&i===0;simulate();}clearInput();renderRace(1);scene.render();return audit();},dispose:()=>{dispose();return {disposed,engines:B.Engine.Instances.length};}};
}
init().catch(e=>{console.error(e);dispose();$('loadtext').textContent='实验加载失败：'+e.message;$('retryBoot').hidden=false;});
