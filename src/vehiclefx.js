// V11-K: visual-only rider animation, mechanical mesh data and distance budget.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function rideVisualState(speed=0){return {pitch:0,roll:0,brake:0,speed,near:true};}
export function rideVisualStep(s,{speed=0,steer=0,boost=false,braking=0,air=0,vy=0,down=false},dt){
 if(!(dt>0))return s;
 const decel=(Math.abs(s.speed)-Math.abs(speed))/dt;s.speed=speed;
 const fast=clamp(speed/80,0,1),brake=speed>.5?Math.max(clamp(braking,0,1),clamp((decel-4)/17,0,1)):0;
 // Negative rotation around X tilts the head toward the front (-Z).
 let pitch=-.045-.10*fast-(boost?.085:0)+brake*.13;
 let roll=-clamp(steer,-1,1)*.09*fast;
 if(air>.04){pitch=clamp(-.045+vy*.004,-.13,.08);roll*=.35;}
 if(speed<-.05){pitch=.025;roll=0;}
 if(down){pitch=0;roll=0;}
 const a=1-Math.exp(-dt*9);s.pitch+=(pitch-s.pitch)*a;s.roll+=(roll-s.roll)*a;s.brake+=((down?0:brake)-s.brake)*(1-Math.exp(-dt*13));return s;
}
export const lampLevels=(brake,night,rain,down=false)=>({tail:down?.18:.55+clamp(brake,0,1)*2.8+clamp(night,0,1)*.4,front:down?.2:.65+clamp(night,0,1)*1.7+clamp(rain,0,1)*.4});
export function detailNear(previous,distance,quality='high',hero=false){if(hero)return true;const limit=quality==='low'?18:quality==='mid'?30:45;return distance<=(previous?limit+8:limit);}
export function jetPulse(t,index){return [1+.055*Math.sin(t*33+index),1+.055*Math.cos(t*37+index),1+.12*Math.sin(t*25+index)+.06*Math.sin(t*47+index*2)];}
// Euler XYZ rotation around a point, consistent with Object3D default rotation order.
export function rotateRidePoint(p,pitch,roll,pivot=[0,1.23,.43]){const [x,y,z]=p.map((v,i)=>v-pivot[i]),c=Math.cos(roll),s=Math.sin(roll),xx=x*c-y*s,yy=x*s+y*c;return [xx+pivot[0],yy*Math.cos(pitch)-z*Math.sin(pitch)+pivot[1],yy*Math.sin(pitch)+z*Math.cos(pitch)+pivot[2]];}
function batch(){const positions=[],colors=[];const tri=(a,b,c,color)=>{for(const p of [a,b,c]){positions.push(...p);colors.push(...color);}};const quad=(a,b,c,d,col)=>{tri(a,b,c,col);tri(a,c,d,col);};return {positions,colors,tri,quad};}
const metal=[.37,.43,.49],dark=[.075,.085,.10],edge=[.58,.64,.69],rubber=[.038,.043,.05],gold=[.35,.23,.10];
// Wheel axle runs along X. Geometry uses local wheel coordinates and rotates with it.
export function wheelMechanics(hero=true){const b=batch(),n=hero?48:24,at=(x,r,a)=>[x,r*Math.cos(a),r*Math.sin(a)];
 for(const side of [-1,1])for(let i=0;i<n;i++){const a=i*2*Math.PI/n,c=(i+1)*2*Math.PI/n,x=side*.102;
  // Two annular bands plus bridge segments: real perforations rather than a painted disc.
  for(const [lo,hi,col] of [[.085,.135,metal],[.183,.216,edge],...(i%3!==1?[[.135,.183,metal]]:[])])b.quad(at(x,lo,a),at(x,hi,a),at(x,hi,c),at(x,lo,c),col);
  if(i%4===0)b.quad(at(x+side*.001,.216,a),at(x+side*.001,.227,a),at(x+side*.001,.227,c),at(x+side*.001,.216,c),dark);
 }
 if(hero)for(let i=0;i<n;i++){const a=i*2*Math.PI/n,c=a+.035;for(const side of [-1,1]){const offset=side*.10,shift=a+.065;b.quad(at(offset,.388,shift),at(side*.018,.447,a),at(side*.018,.447,c),at(offset,.388,shift+.035),rubber);}}
 return b;
}
export function bodyMechanics(hero=true){const b=batch(),n=hero?24:12;
 const ring=(x,y,z,r,a)=>[x+r*Math.cos(a),y+r*Math.sin(a),z];
 for(const side of [-1,1]){const x=side*.28,y=.62;for(let i=0;i<n;i++){const a=i*Math.PI*2/n,c=(i+1)*Math.PI*2/n;
  b.quad(ring(x,y,.57,.067,a),ring(x,y,.97,.086,a),ring(x,y,.97,.086,c),ring(x,y,.57,.067,c),metal);
  b.quad(ring(x,y,.97,.086,a),ring(x,y,1.068,.075,a),ring(x,y,1.068,.075,c),ring(x,y,.97,.086,c),edge);
  b.quad(ring(x,y,1.068,.075,a),ring(x,y,1.072,.054,a),ring(x,y,1.072,.054,c),ring(x,y,1.068,.075,c),edge);
  b.quad(ring(x,y,1.072,.054,a),ring(x,y,1.02,.050,a),ring(x,y,1.02,.050,c),ring(x,y,1.072,.054,c),dark);
 }}
 // Chain runs beside the rear sprocket; links are a single static detail batch.
 const links=hero?24:12;for(let i=0;i<links;i++){const z=.19+i*.73/links;for(const y of [.36,.57]){const d=.73/links*.77;b.quad([-.26,y-.017,z],[-.26,y+.017,z],[-.26,y+.017,z+d],[-.26,y-.017,z+d],i%2?gold:edge);}}
 return b;
}


// MOTION I / MOUNTS I: visual profiles, not a new physics or save schema.
// IDs remain stable for save imports, records and ghosts. Non-bike silhouettes
// can provide a different posture/recovery adapter in the next mount iteration.
export const mountProfiles=Object.freeze([
 {id:'sport',name:'赛道摩托',family:'bike',posture:'seated',recovery:'righting',wheels:[true,true],mechanical:true},
 {id:'cruiser',name:'巡航重机',family:'bike',posture:'seated',recovery:'righting',wheels:[true,true],mechanical:true},
 {id:'cloud',name:'筋斗云',family:'hover',posture:'seated',recovery:'righting',wheels:[false,false],mechanical:false,custom:true,lift:.12,jetX:.28,jetY:.66,jetZ:1.10},
 {id:'hover',name:'悬浮摩托',family:'hover',posture:'seated',recovery:'righting',wheels:[false,false],mechanical:false},
 {id:'trike',name:'趣味三轮车',family:'bike',posture:'seated',recovery:'righting',wheels:[true,false],mechanical:false},
 {id:'shuttle',name:'疾风穿梭机',family:'hover',posture:'cockpit',recovery:'board',wheels:[false,false],mechanical:false,custom:true,lift:.12,jetX:.54,jetY:.68,jetZ:1.06},
 {id:'sword',name:'飞升失败号',family:'fantasy',posture:'standing',recovery:'board',wheels:[false,false],mechanical:false,custom:true,lift:.12,jetX:.12,jetY:.29,jetZ:1.35},
 {id:'owl',name:'咕咕航空',family:'creature',posture:'hanging',recovery:'harness',wheels:[false,false],mechanical:false,custom:true,lift:.40,jetX:.38,jetY:2.99,jetZ:.68},
 {id:'duck',name:'嘎嘎暴走',family:'toy',posture:'cockpit',recovery:'board',wheels:[false,false],mechanical:false,custom:true,lift:.13,jetX:.54,jetY:.68,jetZ:1.06},
 {id:'dragon',name:'实习龙王',family:'creature',posture:'cockpit',recovery:'board',wheels:[false,false],mechanical:false,custom:true,lift:.12,jetX:.48,jetY:.67,jetZ:1.02},
 {id:'chair',name:'下班冲刺号',family:'comedy',posture:'cockpit',recovery:'board',wheels:[false,false],mechanical:false,custom:true,lift:.12,jetX:.52,jetY:.67,jetZ:.91},
 {id:'fish',name:'摸鱼专线',family:'comedy',posture:'standing',recovery:'board',wheels:[false,false],mechanical:false,custom:true,lift:.51,jetX:.20,jetY:.36,jetZ:1.33},
 {id:'horse',name:'快乐小马 · 马上出发',family:'creature',posture:'cockpit',recovery:'board',wheels:[false,false],mechanical:false,custom:true,lift:.14,jetX:.29,jetY:.30,jetZ:1.05},
 {id:'broom',name:'魔女扫把 · 不扫地号',family:'fantasy',posture:'cockpit',recovery:'board',wheels:[false,false],mechanical:false,custom:true,lift:.13,jetX:.18,jetY:.58,jetZ:1.22},
 {id:'carpet',name:'波斯魔毯 · 随心飞',family:'fantasy',posture:'standing',recovery:'board',wheels:[false,false],mechanical:false,custom:true,lift:.25,jetX:.40,jetY:.42,jetZ:1.15},
 {id:'toilet',name:'思考者号 · 哲学冲刺',family:'comedy',posture:'cockpit',recovery:'board',wheels:[false,false],mechanical:false,custom:true,lift:.12,jetX:.32,jetY:.39,jetZ:1.10},
 {id:'banana',name:'香蕉单车 · 彪起来',family:'comedy',posture:'cockpit',recovery:'board',wheels:[false,false],mechanical:false,custom:true,lift:.10,jetX:.27,jetY:.44,jetZ:1.35},
 {id:'eagle',name:'猛鹰快递 · 爪爪航空',family:'creature',posture:'hanging',recovery:'harness',wheels:[false,false],mechanical:false,custom:true,lift:.40,jetX:.45,jetY:3.0,jetZ:.72},
 {id:'cart',name:'超市逃亡号 · 满载起飞',family:'comedy',posture:'standing',recovery:'board',wheels:[false,false],mechanical:false,custom:true,lift:.26,jetX:.51,jetY:.50,jetZ:1.20},
 {id:'bath',name:'泡泡浴缸号 · 洗澡也要赢',family:'comedy',posture:'cockpit',recovery:'board',wheels:[false,false],mechanical:false,custom:true,lift:.10,jetX:.46,jetY:.48,jetZ:1.15}
].map(p=>Object.freeze({...p,wheels:Object.freeze(p.wheels)})));
export const mountCategories=Object.freeze([
 ['mechanical','机械竞速',['sport','cruiser','trike','hover','shuttle']],
 ['pets','萌宠伙伴',['duck','owl','dragon','horse','eagle']],
 ['magic','奇幻飞行',['cloud','sword','broom','carpet']],
 ['comedy','搞怪脑洞',['chair','fish','toilet','banana','cart','bath']]
].map(([id,name,ids])=>Object.freeze({id,name,ids:Object.freeze(ids)})));
export function mountCategory(id){return mountCategories.find(c=>c.ids.includes(id))?.id||'mechanical';}
// Four independently articulated legs, mirrored and offset for a playful gallop.
export function mountGallop(time,speed,boost=false,rest=false){
 const t=Number.isFinite(time)?time:0,v=Number.isFinite(speed)?clamp(Math.abs(speed)/55,0,1):0;
 if(rest||v===0)return [0,0,0,0];
 return [0,.58,2.45,3.02].map(phase=>Math.sin(t*(5+v*8+(boost?3:0))+phase)*(.16+.43*v));
}
// MOUNT REVOLUTION I: contact-driven visual-only limb targets. Coordinate
// convention: positive X rotation sends a downward bone towards -Z.
export const strideRigs=Object.freeze({
 duck:Object.freeze({y:.60,a:.32,b:.34,foot:.105,offsets:Object.freeze([0,Math.PI]),stride:.25,lift:.17}),
 horse:Object.freeze({y:.75,a:.36,b:.40,foot:.105,offsets:Object.freeze([0,1.65,.72,2.37]),stride:.29,lift:.23}),
 dragon:Object.freeze({y:.58,a:.30,b:.34,foot:.09,offsets:Object.freeze([0,Math.PI,Math.PI,0]),stride:.22,lift:.15})
});
export function solveMountLeg(dy,dz,a,b,bend=-1){
 const d=clamp(Math.hypot(dy,dz),Math.abs(a-b)+.00001,a+b-.00001);
 const k=(bend<0?-1:1)*Math.acos(clamp((d*d-a*a-b*b)/(2*a*b),-1,1));
 const hip=Math.atan2(-dz,-dy)-Math.atan2(b*Math.sin(k),a+b*Math.cos(k));
 return {hip,knee:k,foot:-hip-k};
}
export function mountStride(id,phase=0,speed=0,still=false,bob=0){
 const c=Object.hasOwn(strideRigs,id)?strideRigs[id]:null;if(!c)return [];
 const v=still?0:clamp(Math.abs(Number.isFinite(speed)?speed:0)/55,0,1);
 const p=Number.isFinite(phase)?phase:0,ground=Number.isFinite(bob)?bob:0;
 return c.offsets.map(offset=>{
  const t=p+offset,z=-Math.cos(t)*c.stride*v,y=c.foot-ground+Math.max(0,Math.sin(t))*c.lift*v;
  return {...solveMountLeg(y-c.y,z,c.a,c.b),y,z};
 });
}
export function mountStridePhase(id,phase,speed,dt,boost=false,still=false){
 if(still||!Object.hasOwn(strideRigs,id)||!Number.isFinite(speed)||Math.abs(speed)<.01)return 0;
 const v=clamp(Math.abs(speed)/55,0,1),t=Number.isFinite(phase)?phase:0;
 return (t+clamp(Number.isFinite(dt)?dt:0,0,.1)*(id==='duck'?7+v*12:id==='horse'?5+v*9:6+v*11)*(boost?1.20:1))%(Math.PI*2);
}
// Cosmetic pedal cycle; no cadence or speed feedback into physics.
export function pedalPose(t,speed,boost=false,reduced=false){
 const v=Number.isFinite(speed)?clamp(Math.abs(speed)/55,0,1):0,p=(reduced||v===0?0:(Number.isFinite(t)?t:0)*(3+v*8+(boost?2:0)))%(Math.PI*2);
 // Solve the actual shoe-center target on the authored crank. The shoe is
 // offset -.08 in Z and -.49 in Y from the knee pivot; undo that fixed angle.
 const b=Math.hypot(.49,.08),offset=Math.atan2(.08,.49),hip=[],knee=[];
 for(const s of [-1,1]){
  const dy=.73+s*.16*Math.cos(p)+.07-(1.23+.10),dz=.08+s*.16*Math.sin(p)-.36;
  const q=solveMountLeg(dy,dz,.48,b);hip.push(q.hip);knee.push(q.knee-offset);
 }
 return {phase:p,hip,knee,arm:[0,0]};
}
export function bananaBite(t,speed,boost=false,attack=false,reduced=false){if(reduced||boost||attack||!Number.isFinite(t)||!Number.isFinite(speed)||Math.abs(speed)>35)return 0;const p=((t%7)+7)%7;return p>=3&&p<=4.5?Math.sin(Math.PI*(p-3)/1.5)**2:0;}
export function mountProfile(id){return mountProfiles.find(p=>p.id===id)||mountProfiles[0];}
export function recoveryApproach(distance,dt){
 const d=Number.isFinite(distance)?Math.max(0,distance):0,t=Number.isFinite(dt)?clamp(dt,0,.1):0;
 // Decelerate near the vehicle; never overshoot. Visual recovery time can vary.
 const step=Math.min(d,Math.min(4.8,1.1+d*2.6)*t);
 return {step,speed:t>0?step/t:0};
}
export function recoveryGait(distance,speed,stage='approach',u=1){
 const d=Number.isFinite(distance)?distance:0,v=Number.isFinite(speed)?clamp(speed,0,4.8):0,k=Number.isFinite(u)?clamp(u,0,1):0;
 const a=v/4.8,phase=d*Math.PI*2/1.72,hip=[],knee=[],arm=[];
 for(let i=0;i<2;i++){
  const p=phase+i*Math.PI;
  if(stage==='rise'){hip.push(.38*(1-k));knee.push(-.70*(1-k));arm.push(-.25-.74*k);}
  else if(stage==='brace'){hip.push(.11*k);knee.push(-.22*k);arm.push(-.99+.78*k);}
  else if(stage==='mount'){hip.push((i===0?.46:.13)*Math.sin(Math.PI*k));knee.push((i===0?-.72:-.22)*Math.sin(Math.PI*k));arm.push(-.21*(1-k));}
  else {hip.push(Math.sin(p)*.48*a);knee.push(-Math.max(0,Math.cos(p))*.65*a);arm.push(-.99-Math.sin(p)*.30*a);}
 }
 return {hip,knee,arm,lean:stage==='rise'?-.32*(1-k):stage==='brace'?-.25*k:stage==='mount'?-.25*(1-k):-.12*a,bob:stage==='approach'?(1-Math.cos(phase*2))*.027*a:0};
}

// Flexible carpet edge wave: central standing deck stays still, with smooth
// displacement and derivative towards the tips. Pure visual; no altitude/physics.
export function carpetFabricPose(z,time=0,boost=false,reduced=false){
 const x=Number.isFinite(z)?clamp(z,-1.2,1.2):0,t=Number.isFinite(time)?time:0;
 if(reduced||x===0)return {y:0,pitch:0};
 const a=boost?.115:.075,k=3.3,w=boost?7:4.4,u=x/1.2,phase=t*w-k*x;
 const y=a*u*u*Math.sin(phase);
 const dy=a*(2*u/1.2*Math.sin(phase)-k*u*u*Math.cos(phase));
 return {y,pitch:-Math.atan(dy)};
}
// Visual-only, frame-rate-independent motion. The physics altitude is unchanged.
export function creativeMountMotion(id,t,speed,boost=false,down=false,reduced=false){
 const time=Number.isFinite(t)?t:0,v=Number.isFinite(speed)?clamp(Math.abs(speed)/90,0,1):0;
 if(down||reduced)return {bob:0,wing:.10,engine:1,bank:0,tail:0};
 const bird=id==='owl'||id==='eagle',duck=id==='duck',dragon=id==='dragon',fish=id==='fish',horse=id==='horse',magic=id==='broom'||id==='carpet'||id==='cloud'||id==='sword';
 const flutter=fish?.13:duck?.24:dragon?.48:bird&&!boost&&v>.65?(id==='eagle'?.09:.14):bird&&id==='eagle'?.47:boost?.36:.59;
 return {bob:Math.sin(time*(horse?10:magic?3:bird?6:duck?5:fish?4.4:3.4))*(horse?.052:magic?.045:bird?.055:duck?.045:.035),
  wing:.12+Math.sin(time*(id==='eagle'?(boost?8:5.4):boost?12:8))*flutter,engine:1+(boost?.30:.08)*(.5+.5*Math.sin(time*24)),bank:v*.08,
  tail:dragon||fish||horse||magic||id==='bath'||id==='banana'||id==='eagle'?Math.sin(time*(boost?11:6))*(.12+.22*v):id==='toilet'?Math.sin(time*(boost?9:2.4))*(boost?.30:.045):id==='cart'?Math.sin(time*(boost?8:4))*(boost?.12:.055):0};
}


// MOUNTS IV: presentation only, fixed authored palette and bounded pool.
const spiritProfiles=Object.freeze(Object.fromEntries([
 ['cloud','sparks',0xffdf75,0xe1fbff,[[440,880,.25,.045,'sine',0],[660,1100,.20,.035,'triangle',.10]]],
 ['duck','sparks',0xffcf36,0xfff4b0,[[410,255,.12,.048,'square',0],[475,290,.14,.040,'triangle',.14]]],
 ['dragon','breath',0x3ee5a4,0xffc66b,[[105,62,.23,.055,'sawtooth',0],[210,85,.20,.026,'triangle',.04]]],
 ['chair','paper',0xfff1d6,0xb8d9ff,[[330,480,.09,.035,'triangle',0],[660,810,.12,.031,'sine',.10]]],
 ['fish','bubbles',0x85dbff,0xc8fff0,[[390,690,.13,.040,'sine',0],[610,1040,.12,.027,'sine',.12]]],
 ['owl','feathers',0xe9c68b,0xfff1d2,[[310,220,.19,.043,'sine',0],[255,175,.15,.035,'sine',.19]]],
 ['sword','runes',0xb9a2ff,0x78f7e5,[[620,1240,.18,.035,'sine',0],[930,1560,.17,.023,'triangle',.10]]],
 ['shuttle','plasma',0x4de4ff,0xb2faff,[[185,530,.21,.040,'sine',0],[370,950,.17,.022,'sine',.03]]],
 ['horse','sparks',0xffbb64,0xff82b1,[[160,95,.10,.04,'triangle',0],[185,420,.24,.045,'triangle',.12]]],
 ['broom','runes',0xb887ff,0xffd35e,[[720,1350,.18,.04,'sine',0],[1080,1800,.15,.035,'triangle',.12]]],
 ['carpet','sparks',0xff69a5,0xffdc68,[[480,760,.19,.04,'sine',0],[720,1140,.17,.035,'sine',.12]]],
 ['toilet','bubbles',0x60d6ff,0xffffff,[[260,110,.22,.045,'triangle',0],[410,600,.14,.035,'sine',.10]]],
 ['banana','sparks',0xffd43b,0xfff4a3,[[370,520,.09,.04,'triangle',0],[550,760,.18,.03,'sine',.10]]],
 ['eagle','feathers',0xd9aa70,0xffefd8,[[780,390,.23,.04,'triangle',0],[900,540,.15,.028,'sine',.10]]],
 ['cart','paper',0xff5884,0xffd866,[[220,440,.12,.04,'square',0],[420,190,.19,.035,'triangle',.12]]],
 ['bath','bubbles',0xff9ed5,0x8be9ff,[[480,840,.12,.04,'sine',0],[650,1180,.16,.03,'sine',.10]]]
].map(([id,kind,color,accent,voice])=>[id,Object.freeze({id,kind,color,accent,voice:Object.freeze(voice.map(Object.freeze))})])));
export function mountSpiritProfile(id){return Object.hasOwn(spiritProfiles,id)?spiritProfiles[id]:null;}
export function mountSpiritCount(id,{active=false,boost=false,reduced=false,quality='high'}={}){
 return active&&boost&&!reduced&&mountSpiritProfile(id)?(quality==='low'?8:quality==='mid'?14:24):0;
}
export function mountVoiceCue(id,now,lastAt,boost,previous,enabled=true){
 const p=mountSpiritProfile(id);return enabled&&boost&&!previous&&p&&Number.isFinite(now)&&now-lastAt>=1.6?p.voice:null;
}
// Closed-form deterministic local trail. No spawned world objects or collisions.
export function mountSpiritSample(id,index,time){
 const i=Number.isFinite(index)?Math.max(0,Math.floor(index)):0,t=Number.isFinite(time)?Math.max(0,time):0;
 const phase=(t*1.65+i*.61803398875)%1,a=i*2.399963+t*2,s=i%2?1:-1;
 const fade=Math.sin(Math.PI*phase),r=.09+phase*.34;
 let x=s*(id==='duck'?.54:.28)+Math.cos(a)*r,y=.68+Math.sin(a)*r,z=(id==='duck'?1.06:.92)+phase*2.8,sx=.07*fade,sy=sx,sz=sx,rx=a,ry=a*.7,rz=a*.4;
 if(id==='dragon'){x=Math.cos(a)*(.05+phase*.27);y=1.16+Math.sin(a)*(.04+phase*.19);z=-1.30-phase*.95;sx=.045+.10*fade;sy=sx;sz=.10+.20*fade;}
 else if(id==='chair'){x=s*(.45+phase*.52)+Math.cos(a)*.16;y=.85+phase*.46+Math.sin(a)*.13;z=.85+phase*2.4;sx=.19*fade;sy=.13*fade;sz=1;rx=t*4+i;ry=t*3+i;rz=t*5+i;}
 else if(id==='fish'){x=Math.cos(a)*(.10+phase*.45);y=.42+phase*.50;z=.98+phase*2.35;sx=.07+.11*fade;sy=sx;sz=sx;rx=.12*Math.sin(a);ry=.12*Math.cos(a);rz=0;}
 else if(id==='owl'){x=s*(.50+phase*.60);y=2.93-phase*.35+Math.sin(a)*.13;z=.52+phase*2.4;sx=.065*fade;sy=.21*fade;sz=1;rx=t*3+i;ry=a;rz=s*.6;}
 else if(id==='sword'){x=Math.cos(a)*r*.65;y=.28+Math.sin(a)*r*.55;z=1.04+phase*2.9;sx=.045*fade;sy=.075*fade;sz=.22*fade;}
 else if(id==='eagle'){x=s*(.48+phase*.6);y=2.95-phase*.36;z=.55+phase*2.6;sx=.065*fade;sy=.20*fade;sz=1;}
 else if(id==='bath'||id==='toilet'){x=Math.cos(a)*(.25+phase*.4);y=.55+phase*.5;z=1.0+phase*2.5;sx=sy=sz=.07+.09*fade;}
 else if(id==='cart'){x=s*(.48+phase*.3);y=.75+phase*.4;z=1+phase*2.5;sx=.15*fade;sy=.12*fade;sz=1;}
 else if(id==='banana'){x=Math.cos(a)*.4;y=.35+phase*.3;z=1.1+phase*2.6;sx=sy=.09*fade;sz=.15*fade;}
 else if(id==='horse'){x=s*(.30+phase*.2);y=.12+phase*.36;z=.75+phase*2.8;sx=sy=sz=.11*fade;}
 else if(id==='broom'||id==='carpet'){x=Math.cos(a)*(.20+phase*.45);y=.48+Math.sin(a)*.18;z=1.10+phase*2.6;sx=sy=.10*fade;sz=.14*fade;}
 else if(id==='shuttle'){x=s*.54+Math.cos(a)*r*.42;y=.68+Math.sin(a)*r*.42;z=1.06+phase*3;sx=.045*fade;sy=sx;sz=.24*fade;}
 return {x,y,z,sx,sy,sz,rx,ry,rz};
}


// MOUNTS V: showroom-only personality, independent of race animation and physics.
const idleLines=Object.freeze({cloud:'云朵就绪，今天也要自在飞！',duck:'嘎嘎！今天也要快乐出发。',dragon:'再睡一小会儿，就能飞升啦。',owl:'咕？你也在看我吗？',chair:'下班倒计时，随时准备起飞。',fish:'别看我这样，我还会扑腾。',sword:'灵气已就绪，御剑待发。',shuttle:'系统自检完成，等待发车。',horse:'嘶——今天也要撒欢跑！',broom:'本扫把只负责飞，不负责扫地。',carpet:'风一吹，毯子就想去旅行。',toilet:'我在思考，为什么人生如此堵车。',banana:'香蕉管够，脚踏实地！',eagle:'鹰师傅接单，双爪安全带已就绪。',cart:'结账？先冲过终点再说！',bath:'泡澡时间到，谁也别催。'});
export function mountIdleLine(id){return Object.hasOwn(idleLines,id)?idleLines[id]:'';}
export function mountIdlePose(id,time=0,reduced=false,dragging=false){
 const p={bob:0,roll:0,yaw:0,headX:0,headY:0,headZ:0,blink:1,wing:0,tail:0,glow:1};
 if(reduced||!mountIdleLine(id))return p;
 const t=Number.isFinite(time)?Math.max(0,time):0;
 // Smooth windows avoid snapping at the end of an occasional action.
 const pulse=(period,start,duration)=>{const x=(t%period-start)/duration;return x>0&&x<1?Math.sin(Math.PI*x)**2:0;};
 const blink=pulse(4.7,2.0,.24);
 if(id==='cloud'){p.bob=.055*Math.sin(t*2.3);p.roll=.045*Math.sin(t*1.8);p.tail=.17*Math.sin(t*2.1);p.glow=1+.13*Math.sin(t*2.4);}
 else if(id==='duck'){p.bob=.035*Math.sin(t*3);p.headY=.24*Math.sin(t*2.5);p.headZ=.11*Math.sin(t*3.1);p.wing=.10*Math.sin(t*4);p.blink=1-.93*blink;}
 else if(id==='dragon'){const nap=pulse(9,3,3.8);p.bob=.035*Math.sin(t*1.8);p.headX=.24*nap+.045*Math.sin(t*2);p.headY=.09*Math.sin(t*1.4);p.blink=1-.94*Math.max(nap,blink);p.wing=.075*Math.sin(t*2);p.tail=.16*Math.sin(t*2.2);}
 else if(id==='owl'){const curious=pulse(6,1.2,3);p.bob=.045*Math.sin(t*2.2);p.headZ=.24*curious*Math.sin(t*1.6);p.headY=.30*curious;p.blink=1-.94*blink;p.wing=.08*Math.sin(t*2.4);}
 else if(id==='chair'){p.yaw=dragging?0:.58*Math.sin(t*.75);p.bob=.012*Math.sin(t*2);p.glow=1+.17*Math.sin(t*2.6);}
 else if(id==='fish'){const flop=pulse(6,1.6,1.7);p.bob=.035*flop;p.roll=.11*flop*Math.sin(t*14);p.tail=.31*flop*Math.sin(t*13);p.wing=.16*flop*Math.sin(t*10);}
 else if(id==='sword'){p.bob=.085+.065*Math.sin(t*1.8);p.roll=.035*Math.sin(t*1.4);p.glow=1+.25*Math.sin(t*2);}
 else if(id==='eagle'){p.bob=.045*Math.sin(t*2.4);p.wing=.18*Math.sin(t*3);p.headY=.20*Math.sin(t*1.8);p.blink=1-.93*blink;}
 else if(id==='toilet'){p.bob=.055*Math.sin(t*2);p.roll=.04*Math.sin(t*2);p.glow=1+.20*Math.sin(t*3);p.tail=.045*Math.sin(t*3);}
 else if(id==='banana'){p.bob=.022*Math.sin(t*4);p.tail=.18*Math.sin(t*3);p.glow=1+.15*Math.sin(t*4);}
 else if(id==='cart'){p.bob=.035*Math.sin(t*3);p.roll=.06*Math.sin(t*3);p.glow=1+.20*Math.sin(t*4);}
 else if(id==='bath'){p.bob=.045*Math.sin(t*2.4);p.tail=.20*Math.sin(t*3);p.glow=1+.19*Math.sin(t*2);}
 else if(id==='horse'){p.bob=.045*Math.sin(t*3);p.headX=.12*Math.sin(t*2.6);p.blink=1-.93*blink;p.tail=.22*Math.sin(t*3);}
 else if(id==='broom'){p.bob=.08+.05*Math.sin(t*2.4);p.roll=.06*Math.sin(t*2);p.tail=.22*Math.sin(t*3);p.glow=1+.18*Math.sin(t*3);}
 else if(id==='carpet'){p.bob=.07+.05*Math.sin(t*2.2);p.roll=.07*Math.sin(t*1.8);p.wing=.18*Math.sin(t*3);p.tail=.18*Math.sin(t*4);}
 else if(id==='shuttle'){p.bob=.05*Math.sin(t*2.2);p.roll=.025*Math.sin(t*1.4);p.glow=1+.22*Math.sin(t*3.5);}
 return p;
}


// MOUNTS VI: one transient showroom reaction, never a reward or saved state.
const greetings=Object.freeze({
 cloud:Object.freeze({line:'腾云驾雾，出发！',duration:1.4}),
 duck:Object.freeze({line:'嘎嘎嘎！收到你的快乐！',duration:1.25}),
 dragon:Object.freeze({line:'啊！醒啦醒啦，这就出发！',duration:1.5}),
 owl:Object.freeze({line:'咕！原来是你呀。',duration:1.35}),
 chair:Object.freeze({line:'叮！下班申请已批准。',duration:1.5}),
 fish:Object.freeze({line:'扑腾！我真的还活着。',duration:1.15}),
 sword:Object.freeze({line:'剑鸣回应，与你同游。',duration:1.4}),
 shuttle:Object.freeze({line:'收到指令！推进器预热。',duration:1.4}),
 horse:Object.freeze({line:'嘶鸣！马上出发！',duration:1.4}),broom:Object.freeze({line:'魔法启动！扫帚拒绝加班！',duration:1.35}),carpet:Object.freeze({line:'叮铃！请坐稳，云端见！',duration:1.4}),
 toilet:Object.freeze({line:'灵感来了！冲水启动！',duration:1.4}),banana:Object.freeze({line:'香蕉充能，彪起来！',duration:1.4}),eagle:Object.freeze({line:'唳！抓紧肩带，出发！',duration:1.4}),cart:Object.freeze({line:'滴！本车商品全部打折！',duration:1.4}),bath:Object.freeze({line:'咕噜咕噜，泡泡发射！',duration:1.4})
});
export function mountGreeting(id){return Object.hasOwn(greetings,id)?greetings[id]:null;}
export function mountGreetingAllowed(id,now,lastAt){return !!mountGreeting(id)&&Number.isFinite(now)&&now-lastAt>=1.8;}
export function garageTap(maxTravel,elapsed){return Number.isFinite(maxTravel)&&maxTravel>=0&&maxTravel<=8&&Number.isFinite(elapsed)&&elapsed>=0&&elapsed<=.65;}
// Blend a short authored action into the existing idle pose, with smooth neutral endpoints.
export function mountGreetingPose(id,idle,elapsed,reduced=false,dragging=false){
 const g=mountGreeting(id);if(!g||reduced||dragging||!Number.isFinite(elapsed)||elapsed<=0||elapsed>=g.duration)return idle;
 const u=elapsed/g.duration,w=Math.sin(Math.PI*u)**2,beat=Math.sin(u*Math.PI*6);
 const p={...idle},mix=(k,v)=>{p[k]=idle[k]+(v-idle[k])*w;};
 if(id==='cloud'){mix('bob',.15);mix('tail',.24*beat);mix('roll',.075*beat);}
 else if(id==='duck'){mix('wing',.43*Math.sin(u*Math.PI*10));mix('bob',.12+.035*beat);mix('headZ',.17*beat);mix('blink',1);}
 else if(id==='dragon'){mix('headX',-.26);mix('blink',1);mix('bob',.16);mix('wing',.32*beat);mix('tail',.25*beat);}
 else if(id==='owl'){mix('headY',-.48);mix('headZ',.24*Math.sin(u*Math.PI*2));mix('blink',1);mix('wing',.24*beat);}
 else if(id==='chair'){mix('yaw',.92*Math.sin(u*Math.PI*2));mix('glow',1.55);mix('bob',.045);}
 else if(id==='fish'){mix('tail',.62*Math.sin(u*Math.PI*10));mix('wing',.25*beat);mix('roll',.19*Math.sin(u*Math.PI*8));mix('bob',.10);}
 else if(id==='sword'){mix('glow',1.85);mix('bob',.20);mix('roll',.09*beat);}
 else if(id==='eagle'){mix('wing',.38*beat);mix('headY',.25);mix('bob',.16);}
 else if(id==='toilet'){mix('glow',1.7);mix('tail',.25*beat);mix('bob',.15);mix('roll',.09*beat);}
 else if(id==='banana'){mix('tail',.38*beat);mix('bob',.10);mix('glow',1.45);}
 else if(id==='cart'){mix('glow',1.75);mix('bob',.15);mix('roll',.10*beat);}
 else if(id==='bath'){mix('tail',.36*beat);mix('bob',.13);mix('glow',1.65);}
 else if(id==='horse'){mix('headX',-.24);mix('bob',.16);mix('tail',.40*beat);}
 else if(id==='broom'){mix('bob',.18);mix('tail',.42*beat);mix('glow',1.7);}
 else if(id==='carpet'){mix('bob',.18);mix('wing',.32*beat);mix('roll',.12*beat);}
 else if(id==='shuttle'){mix('glow',1.95);mix('bob',.15);mix('roll',.06*beat);}
 return p;
}


// MOUNTS FINAL: authored contact targets and bounded camera/preview presentation.
const contactGrips=Object.freeze(Object.fromEntries([
 ['cloud',[.38,1.40,-.54]],['shuttle',[.42,1.26,-.55]],['duck',[.40,1.40,-.56]],['dragon',[.40,1.40,-.53]],
 ['chair',[.41,1.40,-.55]],['owl',[.34,2.82,.15]],['horse',[.30,1.55,-.58]],['broom',[.25,1.30,-.50]],['banana',[.34,1.30,-.57]],['eagle',[.34,2.82,.15]],['cart',[.42,1.83,-.62]],['bath',[.44,1.36,-.48]]
].map(([id,v])=>[id,Object.freeze(v)])));
export function mountGrip(id,side,lift){
 if(id==='toilet')return side>0?[.12,1.93,-.11]:[-.35,1.25,-.32];
 const p=Object.hasOwn(contactGrips,id)?contactGrips[id]:null;if(!p)return null;
 return [(side<0?-1:1)*p[0],p[1]-(Number.isFinite(lift)?lift:0),p[2]];
}
const framing=Object.freeze({
 cloud:Object.freeze([1.10,.09]),owl:Object.freeze([1.24,.58]),fish:Object.freeze([1.08,.18]),sword:Object.freeze([1.08,.12]),
 duck:Object.freeze([1.05,.03]),dragon:Object.freeze([1.08,.07]),chair:Object.freeze([1.06,.08]),shuttle:Object.freeze([1.06,.02]),horse:Object.freeze([1.13,.12]),broom:Object.freeze([1.12,.08]),carpet:Object.freeze([1.14,.15]),toilet:Object.freeze([1.12,.08]),banana:Object.freeze([1.12,.08]),eagle:Object.freeze([1.25,.58]),cart:Object.freeze([1.16,.15]),bath:Object.freeze([1.13,.08])
});
export function mountCameraFrame(id,aspect=16/9){
 const f=Object.hasOwn(framing,id)?framing[id]:[1,0],a=Number.isFinite(aspect)&&aspect>0?aspect:16/9;
 return {distance:f[0]*clamp(1.45/a,1,1.18),lift:f[1]};
}
export function garageFitDistance(width,height,depth,aspect,fov,whole=true){
 const safe=(v,f)=>Number.isFinite(v)&&v>0?v:f;
 const w=safe(width,.8),h=safe(height,2),d=safe(depth,.8),a=safe(aspect,1),t=Math.tan(clamp(safe(fov,35),15,90)*Math.PI/360);
 if(!whole)return Math.max(h/(2*t),w/(2*t*a))*1.12+d*.65;
 // Rotation-safe horizontal footprint, plus bounded greeting/wing motion clearance.
 const radial=Math.hypot(w,d)*.5;
 return Math.max((h*.5+.22)/t,(radial+.14)/(t*a))*1.12+radial;
}
export function garagePixelRatio(quality,dpr,mobile=false){
 const n=Number.isFinite(dpr)&&dpr>0?dpr:1;
 return Math.min(n,quality==='low'?1:quality==='mid'||mobile?1.35:2);
}


// MOUNT AUDIO: synthesized local player timbres. Reuse the two engine and two jet voices.
// [wave, subWave, pitch, sub ratio, filter scale, gain, modulation Hz, depth, jet pitch, jet gain, wind]
const audioProfiles=Object.freeze(Object.fromEntries([
 ['sport','sawtooth','triangle',1.12,.48,1.12,1.50,0,0,1.12,1.38,.80],
 ['cruiser','triangle','sawtooth',.68,.44,.64,1.65,19,.19,.72,1.42,.76],
 ['cloud','sine','triangle',1.65,.67,.80,1.48,1.4,.13,1.45,1.35,.83],
 ['hover','triangle','sine',1.82,.52,1.15,1.47,3.5,.07,1.63,1.43,.78],
 ['trike','square','triangle',.87,.56,.57,1.35,11,.22,.94,1.30,.79],
 ['shuttle','sine','triangle',1.42,.55,1.30,1.60,4.3,.08,1.82,1.48,.77],
 ['sword','sine','sine',2.55,.69,1.48,1.48,2.7,.10,2.06,1.42,.82],
 ['owl','triangle','sine',.78,.66,.68,1.50,4.8,.34,.88,1.35,.80],
 ['duck','triangle','square',1.05,.74,.80,1.45,6.2,.18,1.03,1.32,.80],
 ['dragon','sawtooth','triangle',.53,.48,.60,1.65,7.2,.28,.62,1.55,.75],
 ['chair','square','sine',1.30,.58,.72,1.40,13,.18,1.28,1.37,.80],
 ['fish','sine','triangle',1.98,.73,1.08,1.48,5.6,.23,1.55,1.35,.82],
 ['horse','triangle','square',.91,.52,.65,1.48,9,.26,.86,1.37,.80],
 ['broom','sine','triangle',2.18,.62,1.20,1.45,3.8,.17,1.93,1.40,.81],
 ['carpet','triangle','sine',1.74,.81,.94,1.46,2.3,.19,1.76,1.38,.82],
 ['toilet','sine','square',.77,.61,.85,1.45,5.4,.22,1.16,1.37,.80],
 ['banana','triangle','triangle',1.16,.55,.75,1.44,12,.20,1.26,1.36,.79],
 ['eagle','triangle','sine',1.35,.69,.81,1.49,5.2,.29,1.21,1.39,.81],
 ['cart','square','triangle',1.43,.50,.83,1.42,15,.20,1.51,1.43,.78],
 ['bath','sine','triangle',2.12,.78,1.03,1.44,4.1,.25,1.68,1.38,.82]
].map(([id,wave,subWave,pitch,subRatio,filter,volume,rate,depth,jetPitch,jetVolume,wind])=>[id,Object.freeze({id,wave,subWave,pitch,subRatio,filter,volume,rate,depth,jetPitch,jetVolume,wind})])));
const audioClamp=(v,min,max)=>Math.max(min,Math.min(max,Number.isFinite(v)?v:min));
export function mountAudioProfile(id){return Object.hasOwn(audioProfiles,id)?audioProfiles[id]:audioProfiles.sport;}
export function mountAudioMix(id,mix,speed,throttle,boost,active,now,online=false,down=false){
 const p=mountAudioProfile(id),v=audioClamp(Math.abs(speed),0,120),gas=audioClamp(throttle,0,1),t=Number.isFinite(now)?now:0;
 const mechanical=['sport','cruiser','trike','chair'].includes(p.id);
 const base=mechanical?audioClamp(mix?.hz,45,270):65+v*1.45+gas*22;
 const pulse=Math.sin(t*Math.PI*2*p.rate),mod=1+p.depth*pulse*.35;
 const audible=active&&!down;
 const level=audioClamp(mix?.gain,0,.07)*p.volume*(1+p.depth*pulse);
 return {id:p.id,wave:p.wave,subWave:p.subWave,frequency:audioClamp(base*p.pitch*mod,35,750),sub:audioClamp(base*p.pitch*p.subRatio/mod,25,500),filter:audioClamp((mechanical?mix?.filter:480+v*10)*p.filter,150,3200),gain:audible?audioClamp(level,0,.115):0,
  boostGain:audible&&boost?Math.min(.21,(online?.122:.136)*p.jetVolume):0,jet:(boost?260+v*2.1:160)*p.jetPitch,over:(boost?520+v*4.2:320)*p.jetPitch,jetFilter:audioClamp((650+v*5)*p.jetPitch,250,2800),wind:p.wind};
}
const extraBoostVoices=Object.freeze({
 sport:[[155,560,.28,.085,'sawtooth',0]],
 cruiser:[[95,180,.32,.10,'triangle',0],[120,65,.20,.035,'sawtooth',.12]],
 cloud:[[440,880,.25,.06,'sine',0],[660,1100,.20,.045,'triangle',.10]],
 hover:[[220,900,.27,.075,'triangle',0]],
 trike:[[200,350,.12,.055,'square',0],[260,140,.16,.055,'triangle',.13]]
});
export function mountBoostVoice(id,now,lastAt,boost,previous,enabled=true){
 if(!enabled||!boost||previous||!Number.isFinite(now)||now-lastAt<1.6)return null;
 const p=mountAudioProfile(id),notes=mountSpiritProfile(p.id)?.voice||extraBoostVoices[p.id];
 return notes.map(([f,to,d,vol,type,delay])=>[f,to,d,Math.min(.12,vol*(mountSpiritProfile(p.id)?1.75:1)),type,delay]);
}

// Local player-only acting; no gameplay or collision feedback. Angles stay bounded
// to preserve the original face/hair identity and the authored mount grip targets.
export function riderShowPose(id,time=0,{speed=0,steer=0,boost=false,attack=false,air=false,down=false,reduced=false,garage=false,greeting=false,finish=false,winner=false}={}){
 const neutral={pitch:0,yaw:0,roll:0,wave:0};if(reduced)return neutral;
 const t=Number.isFinite(time)?Math.max(0,time):0,turn=Number.isFinite(steer)?clamp(steer,-1,1):0,v=Number.isFinite(speed)?clamp(Math.abs(speed)/70,0,1):0;
 if(down)return {pitch:.12,yaw:0,roll:-.13,wave:0};
 if(finish){const u=clamp(t/.65,0,1),p=Math.sin(Math.PI*u);return {pitch:-.12*p,yaw:.34*u,roll:.10*Math.sin(u*Math.PI*2),wave:winner?Math.sin(Math.PI*u)*.9:0};}
 if(garage){const p=greeting?Math.sin(t*6):Math.sin(t*1.9);return {pitch:.055*p,yaw:.17*Math.sin(t*1.4),roll:(greeting?.16:.045)*p,wave:0};}
 if(attack)return {pitch:-.08,yaw:turn*.12,roll:-turn*.10,wave:0};
 let pitch=boost?-.12:air?-.09:0,yaw=turn*.14,roll=-turn*.12;
 if(id==='toilet'){pitch+=.07;roll+=.08*Math.sin(t*1.8);yaw+=.07*Math.sin(t*1.1);}
 else if(id==='banana'){pitch+=.06*Math.sin(t*(3+v*8));roll+=.07*Math.sin(t*5);}
 else if(id==='eagle'||id==='owl'){yaw+=.09*Math.sin(t*2.3);roll+=.06*Math.sin(t*4.4);}
 else if(id==='chair'){pitch-=.045*v;roll+=.06*Math.sin(t*5);}
 else if(id==='fish'){pitch+=.045*Math.sin(t*4.4);roll+=.065*Math.sin(t*6);}
 else if(id==='cart'){pitch-=.04*v;roll+=.06*Math.sin(t*7);}
 else if(id==='bath'){pitch+=.055*Math.sin(t*2.2);yaw+=.10*Math.sin(t*1.9);}
 else {pitch+=.035*v*Math.sin(t*4);roll+=.035*v*Math.sin(t*3);}
 return {pitch:clamp(pitch,-.22,.22),yaw:clamp(yaw,-.3,.3),roll:clamp(roll,-.22,.22),wave:0};
}

// MOUNTS IV: shuffle only the cosmetic grid, never AI pace or physics.
export const rivalMountIds=Object.freeze(['toilet','duck','broom','carpet','cart']);
export function rivalMountGrid(random=Math.random){
 const ids=[...rivalMountIds],grid=Array(20).fill(null);
 const pick=n=>Math.min(n-1,Math.max(0,Math.floor(random()*n)));
 for(let i=ids.length-1;i>0;i--){const j=pick(i+1);[ids[i],ids[j]]=[ids[j],ids[i]];}
 [[0,3],[3,8],[8,12],[12,15],[15,20]].forEach(([a,b],i)=>{grid[a+pick(b-a)]=ids[i];});
 return grid;
}
// Distance hysteresis and a hard simultaneous full-model budget. Hidden actors never win a slot.
export function rivalMountNear(entries,quality){
 const limit=quality==='high'?2:1,enter=quality==='high'?24:quality==='mid'?19:14;
 return entries.map((e,i)=>({i,...e})).filter(e=>e.visible&&Number.isFinite(e.distance)&&e.distance<=enter+(e.near?6:0))
  .sort((a,b)=>(a.distance-(a.near?3:0))-(b.distance-(b.near?3:0))||a.i-b.i).slice(0,limit).map(e=>e.i);
}

// LEGENDARY GARAGE III: solo-only trade-offs. All percentage budgets sum to zero.
const balanceRows=[["sport","均衡竞速",[0,0,0,0,0],16741445,16765302,"红线起步！"],["cruiser","重装巡航",[-3,-6,-7,3,13],16101981,16777215,"老炮不慌！"],["cloud","节能飘逸",[-5,-4,5,12,-8],14153215,8174335,"腾云驾雾！"],["hover","灵巧悬浮",[1,2,10,-5,-8],4253951,11796469,"地面再见！"],["trike","稳定载重",[-6,-5,2,-3,12],16767315,16747576,"三轮也能赢！"],["shuttle","极速喷射",[8,10,-6,-10,-2],5104895,11729663,"跃迁启动！"],["sword","飞剑爆发",[5,7,5,-8,-9],12165887,7927781,"御剑不及格！"],["owl","精准转向",[-2,-4,12,6,-12],15320715,16773586,"咕咕导航！"],["duck","灵活趣味",[-3,6,5,-4,-4],16764726,16774320,"嘎嘎超车！"],["dragon","强力冲刺",[6,8,-5,-12,3],4122020,16762475,"实习龙息！"],["chair","短程爆发",[-2,12,-4,-8,2],16773590,12114431,"打卡下班！"],["fish","省油摸鱼",[-7,-4,8,10,-7],8772607,13172720,"带薪摸鱼！"],["horse","敏捷长跑",[-2,5,8,1,-12],16759652,16745137,"马到成功！"],["broom","魔法机动",[3,-2,13,3,-17],12093439,16765790,"不扫地只超车！"],["carpet","平稳续航",[-4,-3,3,14,-10],16738725,16768104,"魔毯起飞！"],["toilet","重装防撞",[-6,-8,-5,5,14],6346495,16777215,"哲学冲水！"],["banana","轻快蹬踏",[-5,8,4,7,-14],16766011,16774307,"香蕉补给！"],["eagle","疾速俯冲",[7,4,3,-4,-10],14264944,16773080,"快递已发车！"],["cart","推车冲刺",[-4,3,-4,-3,8],16734340,16767078,"购物车失控！"],["bath","泡泡防护",[-5,-7,-2,2,12],16752341,9169407,"泡泡开香槟！"]];
export const mountBalances=Object.freeze(Object.fromEntries(balanceRows.map(([id,style,delta,color,accent,moment])=>[id,Object.freeze({id,style,delta:Object.freeze(delta),speed:1+delta[0]/100,accel:1+delta[1]/100,grip:1+delta[2]/100,efficiency:1+delta[3]/100,armor:1+delta[4]/100,color,accent,moment})])));
export function mountBalance(id,online=false){return online?mountBalances.sport:(mountBalances[id]||mountBalances.sport);}
export function mountNitroStep(value,dt,boost,freeBoost,stats=mountBalances.sport){return clamp(value+(freeBoost?0:boost?-16/stats.efficiency:8)*dt,0,100);}
export function mountStatLine(stats){return ['极速','加速','操控','氮效','抗撞'].map((name,i)=>name+' '+(stats.delta[i]>0?'+':'')+stats.delta[i]+'%').join(' · ');}

// LEGENDARY GARAGE IV: local collection; explicit field distinguishes migrated saves.
export const mountCatalog=Object.freeze(Object.fromEntries([["sport","free",0,"初始座驾"],["cruiser","free",0,"初始座驾"],["cloud","free",0,"初始座驾"],["trike","free",0,"初始座驾"],["duck","free",0,"初始座驾"],["hover","coin",900,"900 金币兑换"],["chair","coin",1200,"1200 金币兑换"],["fish","coin",1500,"1500 金币兑换"],["horse","coin",1800,"1800 金币兑换"],["banana","coin",2100,"2100 金币兑换"],["cart","coin",2400,"2400 金币兑换"],["broom","coin",2800,"2800 金币兑换"],["shuttle","challenge",0,"困难或疯狂竞速前三"],["sword","challenge",0,"天界自然腾空3次并完赛"],["owl","challenge",0,"困难或疯狂竞速零碰撞零救援完赛"],["toilet","challenge",0,"道具或经典赛摔车2次仍完赛"],["eagle","challenge",0,"疯狂竞速前三且零碰撞零救援"],["dragon","achievement",0,"收藏6枚世界勋章"],["carpet","achievement",0,"完成6张不同地图"],["bath","achievement",0,"累计5场零碰撞零救援正式完赛"]].map(([id,tier,price,condition])=>[id,Object.freeze({id,tier,price,condition})])));
export const mountTierNames=Object.freeze({free:'普通',coin:'稀有',challenge:'史诗',achievement:'传说'});
export const freeMounts=Object.freeze(Object.values(mountCatalog).filter(p=>p.tier==='free').map(p=>p.id));
export function cleanMountCollection(raw,legacyVehicle){
 const owned=Array.isArray(raw)?raw:raw===undefined?[legacyVehicle]:[];
 return [...new Set(owned.filter(id=>typeof id==='string'&&Object.hasOwn(mountCatalog,id)&&mountCatalog[id].tier!=='free'))];
}
export function mountOwned(save,id){return Object.hasOwn(mountCatalog,id)&&(freeMounts.includes(id)||Array.isArray(save?.mounts)&&save.mounts.includes(id));}
export function mountUsable(save,id,trial=false,online=false){return Object.hasOwn(mountCatalog,id)&&(mountOwned(save,id)||trial&&!online);}
export function mountPurchase(save,id,blocked=false){
 const entry=Object.hasOwn(mountCatalog,id)?mountCatalog[id]:null;
 if(blocked)return {ok:false,reason:'blocked'};
 if(!entry||entry.tier!=='coin')return {ok:false,reason:'condition'};
 if(mountOwned(save,id))return {ok:false,reason:'owned'};
 if(!Number.isSafeInteger(save.cash)||save.cash<entry.price)return {ok:false,reason:'cash'};
 return {ok:true,save:{...save,cash:save.cash-entry.price,mounts:cleanMountCollection([...(save.mounts||[]),id]),vehicle:id}};
}
export function mountAchievements(progress={}){
 const grants=[];
 if((progress.medals?.length||0)>=6)grants.push('dragon');
 if((progress.maps?.length||0)>=6)grants.push('carpet');
 if((progress.glory?.clean||0)>=5)grants.push('bath');
 return grants;
}
export function completeMounts(save,s,defer=false){
 const owned=cleanMountCollection(save.mounts),fresh=[],pending=cleanMountClaims(save.mountClaims,owned);
 if(s?.completed!==true||s.online||s.tainted||!['item','classic','pure','time','survival'].includes(s.mode)||![3000,6000].includes(s.distance))return {owned,fresh,pending};
 const eligible=['item','classic','pure','survival'].includes(s.mode),podium=eligible&&Number.isInteger(s.rank)&&s.rank>=1&&s.rank<=3,clean=s.contacts===0&&s.rescues===0;
 const add=id=>{if(!mountOwned({...save,mounts:owned},id)&&!pending.includes(id)){(defer?pending:owned).push(id);fresh.push(id);}};
 if(podium&&s.difficulty>=1)add('shuttle');
 if(s.map==='heaven'&&s.flights>=3)add('sword');
 if(eligible&&s.difficulty>=1&&clean)add('owl');
 if(['item','classic'].includes(s.mode)&&s.falls>=2)add('toilet');
 if(podium&&s.difficulty===2&&clean)add('eagle');
 for(const id of mountAchievements(save.progress))add(id);
 return {owned,fresh,pending};
}

export function cleanMountClaims(raw,owned=[]){return [...new Set((Array.isArray(raw)?raw:[]).filter(id=>typeof id==='string'&&Object.hasOwn(mountCatalog,id)&&['challenge','achievement'].includes(mountCatalog[id].tier)&&!owned.includes(id)))];}
export function mountClaim(save,id,blocked=false){
 if(blocked)return {ok:false,reason:'blocked'};
 if(mountOwned(save,id))return {ok:false,reason:'owned'};
 const pending=cleanMountClaims(save.mountClaims,save.mounts||[]);
 if(!pending.includes(id))return {ok:false,reason:'condition'};
 const next={...save,mounts:cleanMountCollection([...(save.mounts||[]),id]),vehicle:id};
 const rest=pending.filter(x=>x!==id);if(rest.length)next.mountClaims=rest;else delete next.mountClaims;
 return {ok:true,save:next};
}
export function mountAccess(save,id,trial=false,blocked=false){
 const entry=mountCatalog[id],owned=mountOwned(save,id),ready=cleanMountClaims(save.mountClaims,save.mounts||[]).includes(id);
 if(!entry)return {condition:'未知座驾',label:'不可用',enabled:false};
 if(trial&&!owned)return {condition:entry.condition+' · 临时试驾',label:'临时试驾',enabled:true};
 if(owned)return {condition:'已解锁',label:'装备座驾',enabled:!blocked};
 if(entry.tier==='coin'){const cash=Math.max(0,save.cash||0);return {condition:entry.condition+' · '+cash+'/'+entry.price,label:cash>=entry.price?'兑换并装备 · '+entry.price+' 金币':'还差 '+(entry.price-cash)+' 金币',enabled:!blocked&&cash>=entry.price};}
 const progress=id==='dragon'?Math.min(6,save.progress?.medals?.length||0)+'/6':id==='carpet'?Math.min(6,save.progress?.maps?.length||0)+'/6':id==='bath'?Math.min(5,save.progress?.glory?.clean||0)+'/5':ready?'已达成':'未达成';
 return {condition:entry.condition+' · '+progress,label:ready?'领取并装备':'条件未达成 · 解锁',enabled:!blocked&&ready};
}


// GRAPHICS IV: hand-authored convex surface layers, metres in the existing
// model's local space. Rear +Z is the race view. No contact/animation inputs.
const sculptDesigns=Object.freeze({
 sport:{parts:[[0,.94,.88,.24,.10,.15,0xc82e26],[-.23,.64,1.03,.065,.075,.10,0xb5c5d5],[.23,.64,1.03,.065,.075,.10,0xb5c5d5],[0,.97,1.06,.16,.035,.025,0xffb4a0]]},
 cruiser:{parts:[[-.43,.79,.91,.14,.135,.045,0xd5b477],[.43,.79,.91,.14,.135,.045,0xd5b477],[-.43,.87,.94,.12,.035,.025,0x635344],[.43,.87,.94,.12,.035,.025,0x635344]]},
 trike:{parts:[[-.54,.48,.95,.11,.075,.06,0xb3c9d0],[.54,.48,.95,.11,.075,.06,0xb3c9d0],[0,.64,1.03,.23,.055,.09,0x536c7a],[0,.68,1.10,.09,.038,.025,0xffc16c]]},
 hover:{parts:[[-.43,.50,.87,.13,.085,.045,0x6f92aa],[.43,.50,.87,.13,.085,.045,0x6f92aa],[-.43,.38,.70,.095,.029,.14,0x8ce9ed],[.43,.38,.70,.095,.029,.14,0x8ce9ed]]},
 shuttle:{parts:[[-.56,.79,.75,.155,.065,.19,0x8ca8b3],[.56,.79,.75,.155,.065,.19,0x8ca8b3],[-.56,.67,1.14,.095,.09,.018,0xc8dfdf],[.56,.67,1.14,.095,.09,.018,0xc8dfdf]]},
 cloud:{parent:'mountIdleTail0',parts:[[-.17,.10,.31,.19,.075,.21,0xffdf8a],[.17,.10,.31,.19,.075,.21,0xfff5d5],[0,.15,.70,.13,.055,.20,0xc6c5f4],[0,.07,.95,.065,.052,.095,0xb9eee5]]},
 sword:{parts:[[-.17,.28,.68,.045,.022,.20,0xc8f8ed],[.17,.28,.68,.045,.022,.20,0xc8f8ed],[0,.33,1.17,.075,.042,.13,0xffcf75],[0,.29,.92,.095,.032,.046,0xfff1c5]]},
 owl:{parts:[[-.25,3.17,.55,.115,.14,.075,0xbda5ef],[.25,3.17,.55,.115,.14,.075,0xbda5ef],[0,3.23,.64,.17,.115,.045,0x87ddd1],[0,3.06,.60,.10,.075,.04,0xc8afea]]},
 duck:{parent:'mountIdleTail0',parts:[[-.15,.09,.35,.085,.13,.12,0xffe889],[0,.15,.38,.095,.12,.14,0xfff0ac],[.15,.09,.35,.085,.13,.12,0xffe889],[0,.02,.45,.10,.06,.075,0xf4b62a]]},
 dragon:{parent:'mountIdleTail0',parts:[[0,.22,.26,.095,.06,.105,0xb3f5bd],[-.13,.10,.35,.06,.085,.105,0x46af99],[.13,.10,.35,.06,.085,.105,0x46af99],[0,.24,.59,.066,.052,.11,0xffb36e]]},
 chair:{parts:[[-.245,1.68,.93,.065,.26,.037,0x43cabc],[.245,1.68,.93,.065,.26,.037,0x43cabc],[0,1.42,.95,.18,.043,.034,0xb8a2e6],[0,1.81,.94,.17,.045,.035,0xe1d5f1]]},
 fish:{parent:'mountIdleTail0',parts:[[0,.16,.50,.072,.11,.17,0xa7a5e0],[0,-.16,.50,.072,.11,.17,0xa7a5e0],[0,.08,.67,.07,.06,.09,0x90ded9],[0,-.08,.67,.07,.06,.09,0x90ded9]]},
 horse:{parent:'mountIdleTail0',parts:[[-.07,-.13,.34,.075,.14,.23,0xbba3ed],[.07,-.16,.36,.075,.13,.20,0xa16de1],[0,-.25,.52,.085,.065,.13,0xff9bc3],[0,-.10,.13,.065,.085,.12,0xdac4f5]]},
 broom:{parent:'mountIdleTail0',parts:[[-.12,.05,.80,.065,.07,.31,0xffe39a],[.12,.05,.80,.065,.07,.31,0xffe39a],[0,.11,.73,.08,.06,.36,0xffd47b],[0,-.09,.73,.08,.045,.29,0xd69545]]},
 carpet:{parent:'mountIdleCloth6',parts:[[-.58,.038,.08,.072,.023,.14,0xffdc82],[.58,.038,.08,.072,.023,.14,0xffdc82],[-.29,.043,.11,.105,.022,.065,0xff8fae],[.29,.043,.11,.105,.022,.065,0xff8fae]]},
 toilet:{parts:[[-.27,1.41,.965,.067,.045,.025,0xbddde0],[.27,1.41,.965,.067,.045,.025,0xbddde0],[0,1.09,.985,.19,.028,.022,0xc2efed],[0,.91,.70,.16,.035,.052,0xdde7e8]]},
 banana:{parts:[[-.29,.91,1.36,.055,.16,.027,0xe5f6ce],[.29,.91,1.36,.055,.16,.027,0xe5f6ce],[0,.83,1.38,.17,.035,.02,0xf4d47b],[0,1.14,1.38,.19,.024,.026,0xffa0af]]},
 eagle:{parent:'mountIdleTail0',parts:[[-.16,.055,.35,.085,.045,.22,0xffba6b],[0,.065,.35,.09,.043,.25,0xfff0c4],[.16,.055,.35,.085,.045,.22,0xffba6b],[0,.04,.58,.065,.036,.10,0xe4c7a3]]},
 cart:{parts:[[-.50,.79,.94,.075,.12,.032,0xf5d67d],[.50,.79,.94,.075,.12,.032,0xf5d67d],[-.30,1.17,.94,.12,.033,.027,0xff8797],[.30,1.17,.94,.12,.033,.027,0xff8797]]},
 bath:{parts:[[-.31,.70,1.00,.095,.055,.048,0xf0b4d2],[.31,.70,1.00,.095,.055,.048,0xf0b4d2],[0,.75,1.085,.14,.07,.027,0xf5c8db],[0,.57,1.04,.18,.025,.028,0xc7a8bc]]}
});
export function modelSculptDesign(id,outfit=null){
 if(id!=='rider')return sculptDesigns[id]||null;
 // Follow the original upper-body pivot. No detail on face, hands or joints.
 const c=outfit?.accent??0xffac56,w=outfit?.female?Math.min(.115,(outfit.torso||.22)*.44):.15,z=outfit?.female?.48:.545;
 return {parts:[[-w,1.54,z,.045,.15,.028,c],[w,1.54,z,.045,.15,.028,c],[0,1.61,z+.018,w*.62,.047,.022,0xe4d7bc],[0,1.42,z+.006,w*.8,.031,.025,0x53616b]]};
}
export function modelSculptData(id,outfit=null){
 const spec=modelSculptDesign(id,outfit),positions=[],normals=[],colors=[],indices=[];
 if(!spec)return {positions,normals,colors,indices,parent:null};
 const linear=c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;};
 const n=10,m=5;
 for(const [x,y,z,a,b,c,col] of spec.parts){
  const start=positions.length/3,rgb=[16,8,0].map(s=>linear((col>>s)&255));
  for(let j=0;j<=m;j++){const theta=j*Math.PI/m,st=Math.sin(theta),ct=Math.cos(theta);
   for(let i=0;i<=n;i++){const phi=i*2*Math.PI/n,u=st*Math.cos(phi),v=ct,w=st*Math.sin(phi),nx=u/a,ny=v/b,nz=w/c,len=Math.hypot(nx,ny,nz);
    positions.push(x+a*u,y+b*v,z+c*w);normals.push(nx/len,ny/len,nz/len);colors.push(...rgb);
   }}
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=start+j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;if(j>0)indices.push(a,b,c);if(j<m-1)indices.push(b,d,c);}
 }
 return {positions,normals,colors,indices,parent:spec.parent||null};
}
export function modelSculptEnabled(quality,level=0,garage=false){return quality==='high'&&(garage||level<2);}


// NEXT GEN I — original, continuous volume recipes, not accessory meshes.
// [transverse,vertical,longitudinal exponent, fore/aft taper, vertical taper].
// Coordinate system matches original +Z rear. All recipes fit the old AABB
// and keep mesh transform, rig origin, contact anchors, material, UV and draw count.
const nextGenRecipes=Object.freeze({
 duckBody:[.79,.84,.88,.10,.04],duckChest:[.87,.82,.94,.06,.08],duckHead:[.77,.79,.82,.07,.09],
 bill:[.57,.67,.68,.17,.03],saddle:[.49,.62,.53,.07,.03],duckWing:[.83,.70,.79,-.16,.04],duckTail:[.82,.68,.70,-.16,.07],
 dragonBody:[.81,.80,.86,.12,.08],dragonBelly:[.86,.76,.89,.10,.10],dragonHead:[.68,.76,.78,.10,.12],dragonMuzzle:[.66,.74,.65,.18,.05],
 dragonWing:[.76,.76,.73,-.19,.05],dragonTail:[.92,.86,.85,-.23,.02],
 tank:[.66,.72,.73,.18,-.07],tailFairing:[.55,.67,.62,-.20,.05],fairing:[.61,.70,.66,.18,.08],seat:[.42,.52,.46,-.06,.03],engine:[.39,.43,.44,.02,.03],
 jacket:[.73,.85,.88,.04,-.20],backpad:[.54,.65,.61,.06,-.13],shoulder:[.58,.60,.63,.04,.08],boot:[.47,.69,.54,.14,.04],helmet:[.65,.80,.76,.08,.17]
});
export const nextGenShapes=Object.freeze(Object.keys(nextGenRecipes));
export function nextGenTier(q,level=0,garage=false){
 return q==='high'?(garage||level===0?2:level===1?1:0):0;
}
export function nextGenTriangles(tier){return tier===2?952:tier===1?396:0;}
export function nextGenSurface(shape,tier,radii=[1,1,1],center=[0,0,0]){
 const recipe=nextGenRecipes[shape];if(!recipe||!(tier===1||tier===2)||!radii.every(x=>Number.isFinite(x)&&x>0)||!center.every(Number.isFinite))throw Error('next-gen surface input');
 const [ex,ey,ez,tz,ty]=recipe,n=tier===2?28:18,m=tier===2?18:12,stride=n+1,positions=[],uvs=[],indices=[];
 const pow=(v,e)=>Math.abs(v)<1e-12?0:Math.sign(v)*Math.pow(Math.abs(v),e);
 for(let j=0;j<=m;j++){
  const t=j*Math.PI/m,sy=Math.cos(t),s=j===0||j===m?0:Math.sin(t);
  for(let i=0;i<=n;i++){
   const p=(i===n?0:i)*Math.PI*2/n,z=s*Math.sin(p),x=s*Math.cos(p);
   // Shoulder fullness and longitudinal taper are integrated in the skin.
   // Multipliers never expand the existing axis extents.
   const xx=pow(x,ex)*(1-Math.abs(tz)*(tz>0?(z+1)/2:(1-z)/2))*(1-Math.abs(ty)*(ty>0?(1-sy)/2:(1+sy)/2));
   const yy=pow(sy,ey),zz=pow(z,ez)*(1-Math.abs(ty)*.30*(1-sy*sy));
   positions.push(center[0]+radii[0]*xx,center[1]+radii[1]*yy,center[2]+radii[2]*zz);
   uvs.push(i/n,1-j/m);
  }
 }
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*stride+i,b=a+1,c=a+stride,d=c+1;if(j>0)indices.push(a,b,c);if(j<m-1)indices.push(b,d,c);}
 // Area-weighted normals, welded across the UV seam and all pole duplicates.
 const normals=new Array(positions.length).fill(0);
 for(let k=0;k<indices.length;k+=3){const a=indices[k]*3,b=indices[k+1]*3,c=indices[k+2]*3,ux=positions[b]-positions[a],uy=positions[b+1]-positions[a+1],uz=positions[b+2]-positions[a+2],vx=positions[c]-positions[a],vy=positions[c+1]-positions[a+1],vz=positions[c+2]-positions[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const v of [a,b,c]){normals[v]+=nx;normals[v+1]+=ny;normals[v+2]+=nz;}}
 for(let j=0;j<=m;j++){const first=j*stride*3,last=first+n*3;if(j===0||j===m){let x=0,y=0,z=0;for(let i=first;i<=last;i+=3){x+=normals[i];y+=normals[i+1];z+=normals[i+2];}for(let i=first;i<=last;i+=3){normals[i]=x;normals[i+1]=y;normals[i+2]=z;}}else{for(let k=0;k<3;k++)normals[first+k]=normals[last+k]=normals[first+k]+normals[last+k];}}
 for(let i=0;i<normals.length;i+=3){const l=Math.hypot(normals[i],normals[i+1],normals[i+2]);if(!(l>0))throw Error('degenerate next-gen normal');normals[i]/=l;normals[i+1]/=l;normals[i+2]/=l;}
 return {positions,normals,uvs,indices};
}
export function nextGenFit(baseTriangles,parts,limit=17999){
 for(const tier of [2,1])if(baseTriangles+parts.reduce((sum,n)=>sum+nextGenTriangles(tier)-n,0)<=limit)return tier;
 return 0;
}
