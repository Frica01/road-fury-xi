// Presentation & optional skill reward. Does not modify contact physics.
export function speedIntensity(v){return Math.max(0,Math.min(1,(Math.abs(v)-22)/58));}
// Detect a forward, high-speed pass at the trailing edge of the vehicle.
// Track clearance throughout the contact zone, and disqualify any actual collision.
export function nearPass(state,{a,b,c,e,halfD,halfX,speed,closing,grounded,hit}){
 if(state.done)return false;
 if(!grounded||hit){if(Math.max(a,b)>=-halfD-1&&Math.min(a,b)<=halfD+1)state.bad=true;}
 if(a < -halfD && b >= -halfD && b > a){state.entered=true;state.bad=!!hit||!grounded;state.min=Infinity;state.max=0;state.side=Math.sign(c+(e-c)*((-halfD-a)/(b-a)));}
 if(state.entered&&Math.max(a,b)>=-halfD&&Math.min(a,b)<=halfD){
  const t0=b===a?0:Math.max(0,Math.min(1,(-halfD-a)/(b-a))),t1=b===a?1:Math.max(0,Math.min(1,(halfD-a)/(b-a)));
  const l=c+(e-c)*Math.min(t0,t1),r=c+(e-c)*Math.max(t0,t1);
  const clearance=Math.sign(l)!==Math.sign(r)?0:Math.min(Math.abs(l),Math.abs(r));
  state.min=Math.min(state.min,clearance);state.max=Math.max(state.max,Math.abs(l),Math.abs(r));
  if(clearance<halfX+.15||speed<42||closing<8||!grounded||hit||b<a)state.bad=true;
 }
 if(state.entered&&a<halfD&&b>=halfD&&b>a){state.done=true;return !state.bad&&state.min<=halfX+.75&&state.max<=halfX+1.5;}
 return false;
}

// Solo-only handling: exact exponential response, immediate neutral and bounded high-speed steering.
export function steeringStep(previous,input,dt,speed){
 const target=Math.max(-1,Math.min(1,input));if(!target)return 0;
 const from=previous*target<0?0:previous;
 const tau=.045+.045*speedIntensity(speed);
 return target+(from-target)*Math.exp(-Math.max(0,dt)/tau);
}
export function steeringGain(speed){return 1-.18*speedIntensity(speed);}
export function soloDistanceFor(mode,value){return mode!=='free'&&String(value)==='3000'?3000:6000;}
export function finishReward(rank,kills,distance){return kills*75+Math.round(Math.max(100,1500-(rank-1)*70)*(distance===3000?.5:1));}
// Attack reach is checked at the actual strike, including locked attack side and altitude.
export function strikeReach(dx,dd,alt,side,weapon,kicking=false){return (dx>=0?1:-1)===side&&Math.abs(dx)<(kicking?2.2:weapon===1?2.8:3.5)&&Math.abs(dd)<3.8&&Math.abs(alt)<1.2;}
export function attackRecovery(weapon){return weapon===1?.16:.24;}
export function windupStep(remaining,dt,cancel=false){if(!(remaining>0)||cancel)return {remaining:0,strike:false};const left=Math.max(0,remaining-Math.max(0,dt));return left<=1e-9?{remaining:0,strike:true}:{remaining:left,strike:false};}

/* Bounded visual acceleration envelope, independent of vehicle physics. */
export function speedFeedback(previous,dt,{active,boost,speed,reduced=false,thrill=0,enhanced=false}){
 if(!active)return {rush:0,pulse:0,boost:false,strength:0,fov:0};
 const time=Math.max(0,Math.min(.25,dt)),on=!!boost;
 const rush=Number(on)+(previous.rush-Number(on))*Math.exp(-time*(on?11:6));
 const pulse=(on&&!previous.boost?1:previous.pulse)*Math.exp(-time*5.5);
 const cruise=speedIntensity(speed),accent=Math.max(0,Math.min(1,thrill));
 return {rush,pulse,boost:on,
   strength:reduced?0:Math.min(1,.32*cruise*(1-rush)+rush+.22*pulse+(enhanced?.07*cruise:0)+.19*accent),
   fov:reduced?0:Math.min(15.6,6.5*cruise*(1-rush)+14*rush+1.6*pulse+(enhanced?.6*cruise:0)+1.4*accent)};
}

// WORLDS II: free-drive only; one successful refill per station per drive.
const worldStationPlans={
 road:[['speed',1800,1860,0,5,18,0xf4bc60,'极速补能带'],['speed',3500,3560,0,5,18,0xf4bc60,'极速补能带']],
 heaven:[['flight',1480,1590,0,6,24,0xffd78a,'云海飞跃带'],['flight',3650,3770,0,6,24,0xffd78a,'云海飞跃带']],
 cyber:[['energy',1800,1860,-3.5,1.7,30,0x39e2ff,'霓虹能量带'],['energy',3500,3560,3.5,1.7,30,0x39e2ff,'霓虹能量带']],
 candy:[['energy',1800,1860,3.5,1.8,25,0xff80c0,'糖果能量带'],['energy',3500,3560,-3.5,1.8,25,0xff80c0,'糖果能量带']],
 ocean:[['cruise',1800,1870,0,5,22,0x78f0df,'深海巡航带'],['cruise',3500,3570,0,5,22,0x78f0df,'深海巡航带']]
};
export function worldStations(map,mode,online=false){
 if(online||mode!=='free')return [];
 return (worldStationPlans[map]||[]).map(([kind,start,end,x,half,reward,color,label],i)=>({id:map+'-'+i,kind,start,end,x,half,reward,color,label}));
}
export function stationHint(z){
 return z.kind==='speed'?'保持 216 km/h 以上':z.kind==='flight'?'在标记带上腾空':z.kind==='cruise'?'保持 90–198 km/h，不使用氮气':z.x<0?'进入左侧发光车道':'进入右侧发光车道';
}
export function stationStep(stations,used,{d,previousD,x,speed,air,boost,down,nitro}){
 if(d<=previousD||down||!Number.isFinite(nitro))return null;
 const z=stations.find(z=>!used.has(z.id)&&d>=z.start&&d<z.end&&Math.abs(x-z.x)<=z.half&&(
  z.kind==='speed'?speed>=60&&air<.35:z.kind==='flight'?speed>5&&air>=.35:z.kind==='cruise'?speed>=25&&speed<=55&&air<.35&&!boost:speed>5&&air<.35));
 if(!z)return null;
 const gain=Math.min(z.reward,Math.max(0,100-nitro));if(gain<=0)return null;
 used.add(z.id);return {station:z,gain,nitro:nitro+gain};
}


// ACCESSIBILITY III: shape only the touch steering axis; retain full-scale input.
export function touchSteering(value,preset='standard'){
 const v=Number.isFinite(value)?Math.max(-1,Math.min(1,value)):0;
 const [dead,power]=preset==='soft'?[.18,1.35]:preset==='quick'?[.07,.75]:[.12,1];
 const magnitude=Math.abs(v);
 if(magnitude<=dead)return 0;
 return Math.sign(v)*Math.pow((magnitude-dead)/(1-dead),power);
}
// Frame-edge feedback, not per simulation substep. Baseline on pause/start.
export function touchFeedback(previous,current,now,enabled){
 const next={...current,last:previous?.last??-Infinity};
 if(!enabled||!previous||!previous.active||!current.active)return {state:next,pattern:null};
 if(now-next.last<160)return {state:next,pattern:null};
 const pattern=current.contacts>previous.contacts?[45,35,35]:
  current.rescues>previous.rescues?[20,35,20]:
  current.air&&!previous.air?30:
  current.attack&&!previous.attack?18:
  current.boost&&!previous.boost?24:null;
 if(pattern!==null)next.last=now;
 return {state:next,pattern};
}


// PLAYABILITY I: clean passes are presentation-only, never extra race rewards.
export function cleanOvertake({a,b,c,e,speed,closing,forward,grounded,hit}){
 if(!grounded||hit||!forward||speed<42||closing<8||a>=2.05||b<2.05||b<=a)return false;
 const x=c+(e-c)*(2.05-a)/(b-a);
 return Math.abs(x)>=1.03&&Math.abs(x)<=8.5;
}
export function speedRun(){return {chain:0,best:0,overtakes:0,near:0,last:-Infinity,kind:'',contacts:0,rescues:0};}
export function syncSpeedRun(run,time,contacts,rescues,down){
 if(down||contacts!==run.contacts||rescues!==run.rescues||time-run.last>4.5){
  run.chain=0;run.last=-Infinity;run.kind='';
 }
 run.contacts=contacts;run.rescues=rescues;
}
export function recordSpeedRun(run,kind,time){
 if(kind!=='near'&&kind!=='overtake')return false;
 if(time-run.last>4.5)run.chain=0;
 const cue=time-run.last>=.28;
 run.chain++;run.best=Math.max(run.best,run.chain);run[kind==='near'?'near':'overtakes']++;
 run.last=time;run.kind=kind;return cue;
}
export function speedMoment(run,time,active){
 const age=time-run.last;
 const visible=active&&run.chain>0&&age>=0&&age<2.2;
 return {label:visible?(run.kind==='near'?'极限擦身':'高速超车')+(run.chain>1?' ×'+run.chain:''):'',pulse:visible?Math.max(0,1-age/.65):0};
}


// PLAYABILITY II: fixed presentation profiles, no damage, reach or cooldown changes.
const combatStyles=Object.freeze({
 club:Object.freeze({color:'#ffbb72',light:'#fff1c4',duration:.38,spread:1,arcs:1,particles:10,width:5,label:'重击'}),
 chain:Object.freeze({color:'#8ce8ff',light:'#e8fcff',duration:.44,spread:1.2,arcs:3,particles:14,width:2,label:'铁链命中'}),
 kick:Object.freeze({color:'#ffdf9e',light:'#fff4d9',duration:.36,spread:.8,arcs:2,particles:8,width:4,label:'飞踢'})
});
export function combatStyle(weapon,kicking=false){return combatStyles[kicking?'kick':weapon===1?'club':'chain'];}
export function combatMotion(progress,weapon,kicking=false){
 const p=Math.max(0,Math.min(1,Number.isFinite(progress)?progress:0));
 const peak=kicking?.42:weapon===1?.35:.40;
 return Math.sin(Math.PI*.5*(p<=peak?p/peak:(1-p)/(1-peak)));
}
export function combatMoment(cue,reduced=false,quality='high'){
 if(!cue||!Number.isFinite(cue.age)||cue.age<0)return null;
 const style=combatStyle(cue.weapon,cue.kicking),kind=cue.kind;
 const outcome=kind==='counter'?['精准反击','#ffe29a',.55]:kind==='knockdown'?['击倒！','#ffce7c',.55]:kind==='blocked'?['护盾格挡','#a1e6ff',.34]:kind==='dodge'?['成功闪避','#9ff7d1',.38]:kind==='miss'?['挥空','#d1d9e5',.3]:kind==='received'?['遭到攻击','#ff9a86',.38]:kind==='hit'?[style.label,style.color,style.duration]:null;
 if(!outcome||cue.age>=outcome[2])return null;
 const [label,color,duration]=outcome,progress=cue.age/duration;
 const particles=kind==='miss'||kind==='dodge'?0:kind==='blocked'?8:style.particles;
 return {label,color,light:style.light,progress,alpha:Math.min(1,(1-progress)*1.5),particles:reduced?0:Math.min(particles,quality==='low'?6:quality==='mid'?10:14),side:cue.side<0?-1:1,spread:style.spread,kind,reduced};
}


// PLAYABILITY III: bounded, map-specific solo hazard plans. Randomness is injectable for tests.
const eventCatalog=Object.freeze({
 road:[['rock','山体落石'],['train','临时列车封道'],['cargo','货车散落物']],
 jungle:[['beast','恐龙横穿'],['rock','古树倒塌']],
 india:[['cargo','集市货物散落'],['train','临时车流封道']],
 tibet:[['rock','高原落石'],['snow','雪崩碎冰']],
 desert:[['beast','沙虫突袭'],['dust','沙尘路障']],
 cyber:[['beam','激光封锁'],['cargo','无人机货物坠落']],
 heaven:[['beast','神龙掠过'],['beam','云海能量屏障']],
 lava:[['rock','火山落石'],['beam','岩浆喷发']],
 alien:[['beam','UFO 牵引光束'],['rock','异星陨石']],
 candy:[['rock','巨型糖果滚落'],['cargo','糖果货箱散落']],
 ocean:[['beast','巨型触手横扫'],['beam','深海能量屏障']]
});
const eventWidths={rock:2.7,train:3.2,cargo:2.6,beast:3.1,snow:2.8,dust:3,beam:3};
export function roadEventOptions(map){return (eventCatalog[map]||eventCatalog.road).map(([kind,name])=>({id:map+':'+kind,kind,name,half:eventWidths[kind]}));}
export function planRoadEvent({map,d,speed,finish,previous='',exclusions=[],safe=()=>true,random=Math.random}){
 if(!Number.isFinite(d)||!Number.isFinite(speed)||!Number.isFinite(finish)||speed<=15)return null;
 const choices=roadEventOptions(map),eligible=choices.filter(x=>x.id!==previous);
 const sample=arr=>arr[Math.min(arr.length-1,Math.max(0,Math.floor(random()*arr.length)))];
 const selected=sample(eligible.length?eligible:choices),lead=Math.max(420,Math.max(0,speed)*5+6);
 for(const extra of [0,50,100,150]){
  const at=Math.ceil((d+lead+extra)/10)*10;
  if(at>finish-220)break;
  if(exclusions.some(p=>Number.isFinite(p)&&Math.abs(at-p)<260))continue;
  for(const x of [sample([-2.5,0,2.5]),0,-2.5,2.5]){
   const preferred=x<0?5.5:-5.5;
   for(const safeX of [preferred,-preferred]){
    if(Math.abs(safeX-x)<selected.half+1.1)continue;
    let clear=true;for(let z=at-100;z<=at+20;z+=10)if(!safe(z,safeX)){clear=false;break;}
    if(clear)return {...selected,d:at,x,safeX,action:safeX<0?'左侧绕行':'右侧绕行'};
   }
  }
 }
 return null;
}
export function roadEventWarning(event,playerD){
 const gap=event.d-playerD;
 return gap< -15?'':'⚠ '+event.name+' · '+event.action+' · '+Math.max(0,Math.round(gap))+'m';
}
export function roadEventDue(event,prevD,playerD){
 // Never reward a reverse traversal, a teleport, or a hazard first seen beyond its entrance.
 return !event.passed&&!event.hit&&event.approached===true&&prevD<=event.d+6&&playerD>event.d+6&&playerD>prevD&&playerD-prevD<=20;
}


// DANGER ALERT: read-only forward time-to-contact estimates, never a collision verdict.
export function dangerAlert(player,candidates){
 if(!Number.isFinite(player.v)||player.v<=3||!Number.isFinite(player.d)||!Number.isFinite(player.x))return null;
 let best=null;
 for(const h of candidates){
  if(!Number.isFinite(h.d)||!Number.isFinite(h.x)||!(h.half>0)||h.d<=player.d-(h.depth||0))continue;
  const gap=Math.max(0,h.d-player.d-(h.depth||0));
  const closing=player.v-(h.v||0);
  if(closing<=0||h.traffic&&closing<12)continue;
  const inPath=Math.abs(player.x-h.x)<=h.half+.55;
  if(!h.always&&!inPath)continue;
  const seconds=gap/closing;
  if(seconds>5)continue;
  const level=seconds<=2&&inPath||seconds<=2&&h.always&&!h.directional?'urgent':'caution';
  const action=h.directional&&!inPath?'保持当前安全侧':h.action||'减速 · 观察前方';
  const score=seconds+(level==='urgent'?0:2)+(h.traffic?.35:0);
  if(!best||score<best.score)best={id:h.id,name:h.name,level,distance:Math.ceil(gap),seconds,action,score,lane:h.x-h.half<=-2&&h.x+h.half>=2?'center':h.x<-2?'left':h.x>2?'right':'center'};
 }
 return best;
}
// A continuous hazard may chime once per level; repeated switches have a global cooldown.
export function dangerCue(state,alert,time){
 if(!alert){state.id=null;state.level=null;return false;}
 const same=state.id===alert.id,upgrade=same&&state.level==='caution'&&alert.level==='urgent';
 if(same&&!upgrade)return false;
 if(time-(state.at??-Infinity)<(upgrade?.6:1.5))return false;
 state.id=alert.id;state.level=alert.level;state.at=time;return true;
}

// FUN REVOLUTION II: deterministic paired lane pads; no save fields or online protocol changes.
// Timed record/pure races keep their original layout. Fixed slots avoid all known bridge gaps,
// world stations, the 1250m portal and the recurring 750m police checkpoints.
export function racePads(map,mode,distance,online=false){
 if(online||!['item','classic','survival','free'].includes(mode))return [];
 const slots=[320,610,1080,1680,2540,3190,3930,4310,5010,5650];
 return slots.filter(d=>d+20<=distance-140).flatMap((start,i)=>['boost','slow'].map((kind,j)=>({
  id:'pad:'+start+':'+kind,start,end:start+20,x:(i%2?1:-1)*(j?-1:1)*3.9,half:1.25,kind
 })));
}
export function padState(){return {used:new Set(),kind:'',remaining:0};}
export function padNear(pads,d,margin=0){return pads.some(p=>d>=p.start-margin&&d<=p.end+margin);}
export function padContact(p,from,to){
 if(to.d<=from.d||![from.d,from.x,from.y,to.d,to.x,to.y].every(Number.isFinite))return false;
 let lo=0,hi=1;
 for(const [a,b,min,max] of [[from.d,to.d,p.start,p.end],[from.x,to.x,p.x-p.half,p.x+p.half],[from.y,to.y,-.1,.35]]){
  const delta=b-a;if(Math.abs(delta)<1e-9){if(a<min||a>max)return false;continue;}
  const t0=(min-a)/delta,t1=(max-a)/delta;lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));if(lo>hi)return false;
 }
 return true;
}
export function padStep(pads,state,from,to,speed,dt,blocked=false){
 if(!(dt>0))return {speed,hit:null};
 state.remaining=Math.max(0,state.remaining-Math.min(dt,.1));
 if(!state.remaining)state.kind='';
 if(blocked||!Number.isFinite(speed)||speed<5||to.d<=from.d)return {speed,hit:null};
 const hit=pads.find(p=>!state.used.has(p.id)&&padContact(p,from,to));
 if(!hit)return {speed,hit:null};
 state.used.add(hit.id);state.kind=hit.kind;state.remaining=2;
 // One impulse, never a perpetual acceleration override. Existing throttle/brake and
 // collisions resume normally on subsequent steps. High speeds are not cut by boost.
 return {speed:hit.kind==='boost'?Math.max(speed,Math.min(105,speed*1.25)):speed*.70,hit};
}

// REBIRTH II: ephemeral, experimental solo-only handling. No persistence or speed bonus.
// Signed slip is lateral velocity in m/s, not a second steering input.
export const driftState=()=>({phase:'grip',slip:0,turn:0});
export function resetDrift(s){s.phase='grip';s.slip=0;s.turn=0;return s;}
const driftClamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function driftStep(s,dt,{input=0,speed=0,curve={drift:0},grip=1,boost=false,blocked=false}={}){
 if(blocked||!Number.isFinite(speed)||speed<12||!Number.isFinite(s.slip)||!Number.isFinite(input)||!Number.isFinite(curve.drift))return resetDrift(s);
 const t=driftClamp(Number.isFinite(dt)?dt:0,0,.12);if(!t)return s;
 const turn= Math.abs(input)>=.18?Math.sign(input):0, demand=Math.abs(curve.drift);
 const eligible=speed>=32&&demand>=.12&&turn!==0&&turn*curve.drift<0;
 // Opposite steering or a reversed bend releases the previous slide before a new one.
 if(!s.turn&&eligible)s.turn=turn;
 const counter=!!s.turn&&!!turn&&turn!==s.turn;
 const sustain=!!s.turn&&eligible&&!counter&&turn===s.turn&&(!s.slip||s.slip*curve.drift>=0);
 const mountGrip=driftClamp(Number.isFinite(grip)?grip:1,.75,1.25);
 const target=sustain?Math.sign(curve.drift)*Math.min(1.45,demand*(.78+.24*Math.min(1,Math.abs(input))+(boost?.08:0))/mountGrip):0;
 const tau=counter?.10:sustain?.18:.23;
 s.slip+=(target-s.slip)*(-Math.expm1(-t/tau));
 if(!sustain&&Math.abs(s.slip)<.025)return resetDrift(s);
 s.phase=counter?'counter':sustain?(Math.abs(s.slip)<.35?'entry':'slide'):'recover';
 return s;
}
export function driftVisual(s,reduced=false){
 const strength=driftClamp(Math.abs(s.slip)/1.45,0,1);
 return {strength,lean:Math.sign(s.slip)*strength*.12,roll:reduced?0:Math.sign(s.slip)*strength*.025};
}
export function driftGroundPlan(plan,s,reduced=false){
 const strength=driftVisual(s).strength;if(strength<.12)return plan;
 // Reuse existing pool and surface colour. No extra burst, mesh or draw call.
 return {...plan,kind:plan.kind==='none'?'rubber':plan.kind,rate:Math.max(plan.rate,(reduced?8:24)*strength)};
}
export function driftTireMix(mix,s,active){
 const strength=active?driftVisual(s).strength:0;
 return strength?{...mix,gain:Math.min(.13,mix.gain+.065*strength),hz:mix.hz+520*strength}:mix;
}

// REBIRTH III: deterministic, isolated driver comparison. Not a live race or reward path.
// Every controller (AI or input replay) feeds the identical player-derived physical kernel.
// Obstacles use a deliberately documented swept rectangle proxy; actual scene collisions
// still require browser playtest. Never reads another driver's rank or progress.
export const driftLabStyles=Object.freeze({
 steady:Object.freeze({speed:56,grip:4.2,look:1.7,boostCurve:.0008,lane:1.4}),
 technical:Object.freeze({speed:65,grip:5.6,look:1.35,boostCurve:.0015,lane:2.0}),
 aggressive:Object.freeze({speed:73,grip:7.0,look:.85,boostCurve:.0021,lane:2.5})
});
export function driftLabRun(p,{map='road',seed=1,style='technical',difficulty=1,wet=false,distance=3000,mount='sport',replay=null,record=false}={}){
 if(!['road','jungle','cyber'].includes(map)||!Object.hasOwn(driftLabStyles,style)||![0,1,2].includes(difficulty)||![3000,6000].includes(distance)||!Number.isInteger(seed)||!Number.isSafeInteger(seed)||replay!==null&&(!Array.isArray(replay)||replay.length>10800))throw Error('invalid drift lab fixture');
 let random=seed>>>0;const rand=()=>{random=(Math.imul(random,1664525)+1013904223)>>>0;return random/4294967296;};
 const cfg=driftLabStyles[style],stats=p.mount(mount),dt=1/60,profile=p.profile(map),obs=[];
 for(let d=480;d<distance-180;d+=560){
  const z=d+rand()*60,side=rand()<.5?-1:1,phase=rand()*Math.PI*2;
  if(p.crossing(map,z,220))continue;
  obs.push({d:z,side,phase,v:1.2+rand()*1.1,half:1.15});
 }
 const at=(o,t)=>({d:o.d+Math.min(100,t*o.v),x:o.side*2.3+Math.sin(t*.43+o.phase)*1.3});
 const clamp=driftClamp,s={d:0,x:0,v:0,y:0,vy:0,nitro:100,boostBlocked:false,response:0,drift:driftState(),lock:0},trace=[],hits=new Set();
 let time=0,steps=0,contacts=0,gaps=0,flights=0,rescues=0,boostTime=0,slideTime=0,maxSlip=0,maxSpeed=0,counterTime=0;
 function collision(o,d0,x0,d1,x1,t){const a=at(o,t),b=at(o,t+dt);let lo=0,hi=1;for(const [a0,b0,h] of [[d0-a.d,d1-b.d,2.65],[x0-a.x,x1-b.x,o.half+.88]]){const delta=b0-a0;if(Math.abs(delta)<1e-9){if(Math.abs(a0)>h)return false;}else{const l=(-h-a0)/delta,u=(h-a0)/delta;lo=Math.max(lo,Math.min(l,u));hi=Math.min(hi,Math.max(l,u));}}return lo<=hi;}
 for(;steps<10800&&s.d<distance;steps++){
  time=steps*dt;const sf=p.surface(map,s.d,s.x),gr=p.grade(map,s.d,s.x,profile),k=p.curve(map,s.d),forward=s.d+Math.max(20,s.v*cfg.look*(.8+.2*difficulty)),ahead=Math.max(Math.abs(k),Math.abs(p.curve(map,forward)),Math.abs(p.curve(map,(s.d+forward)/2))),gap=p.crossing(map,s.d,190);
  let targetX=cfg.lane*Math.sign(k||1),desired=Math.min(cfg.speed+3*(difficulty-1),Math.max(32,Math.sqrt(cfg.grip*(.80+.20*difficulty)*(wet?.72:1)/Math.max(.0001,ahead))+13));
  const nearest=obs.map(o=>({o,...at(o,time)})).filter(o=>o.d>=s.d-4&&o.d-s.d<Math.max(45,s.v*cfg.look)).sort((a,b)=>a.d-b.d)[0];
  if(nearest){const projected=at(nearest.o,time+Math.max(0,nearest.d-s.d)/Math.max(12,s.v));targetX=projected.x>=0?-4.6:4.6;if(Math.abs(s.x-projected.x)<2.4&&nearest.d-s.d<Math.max(18,s.v*.55))desired=Math.min(desired,32);}
  if(gap){targetX=Math.abs(s.x)>3.8?Math.sign(s.x)*5.5:(seed%2?5.5:-5.5);if(Math.abs(s.x-targetX)>1.6&&gap.distance<Math.max(18,s.v*.60))desired=Math.min(desired,30);}
  let steer=clamp((targetX-s.x)*.7,-1,1),brake=s.v>desired+2?clamp((s.v-desired)/12,.1,1):0,throttle=brake?0:s.v<desired-1?1:.32;
  let boost=!brake&&!gap&&!nearest&&s.v>35&&s.nitro>20&&ahead<cfg.boostCurve&&Math.abs(gr)<.12&&s.v<desired+9;
  // Human/replayed commands use exactly this same kernel. A missing command is neutral.
  if(replay){const cmd=replay[steps]||[0,0,0,0];if(!Array.isArray(cmd)||cmd.length!==4||!cmd.every(Number.isFinite))throw Error('invalid replay command');[steer,throttle,brake,boost]=[clamp(cmd[0],-1,1),clamp(cmd[1],0,1),clamp(cmd[2],0,1),cmd[3]>.5];}
  if(record)trace.push([steer,throttle,brake,boost?1:0]);
  if(!boost)s.boostBlocked=false;else if(s.nitro<=p.minNitro)s.boostBlocked=true;
  const locked=s.lock>0;s.lock=Math.max(0,s.lock-dt);
  const activeBoost=boost&&!s.boostBlocked&&!brake&&throttle>0&&!locked;
  const d0=s.d,x0=s.x,y0=s.y;
  s.v=p.velocity(s.v,dt,brake,brake?0:throttle,activeBoost,false,s.y>0||s.vy>0,0,false,gr,stats);
  if(locked)s.v=Math.min(s.v,16);
  if(s.y<.35){s.v=p.surfaceSpeed(s.v,dt,sf.factor,0,activeBoost,stats.speed);if(sf.id==='offroad')steer*=.82;}
  driftStep(s.drift,dt,{input:steer,speed:s.v,curve:p.feedback(map,s.d,s.v,sf.id,wet||!!sf.wet),grip:stats.grip,boost:activeBoost,blocked:locked||s.y>0||s.vy>0});
  s.response=steeringStep(s.response,steer,dt,s.v);s.x+=s.response*steeringGain(s.v)*stats.grip*p.steerRate(s.v)*dt*(s.y>0?.5:1)+(s.y===0?s.drift.slip*dt:0);
  s.d=Math.min(distance,s.d+s.v*dt);const bounds=p.bounds(map,s.d);if(map!=='jungle'){if(bounds.min===-8)bounds.min=-7.55;if(bounds.max===8)bounds.max=7.55;}s.x=clamp(s.x,bounds.min,bounds.max);
  const air=p.flight(map,d0,s.d,s.y,s.vy,dt,profile,x0,s.x,!locked);s.y=air.y;s.vy=air.vy;if(air.launched)flights++;
  const hit=p.gap(map,d0,x0,y0,s.d,s.x,s.y);
  if(hit){gaps++;rescues++;s.d=Math.max(0,hit.d-8);s.x=seed%2?5.5:-5.5;s.v=s.y=s.vy=s.response=0;s.lock=.55;resetDrift(s.drift);}
  else if(s.y<.45){for(let i=0;i<obs.length;i++)if(!hits.has(i)&&collision(obs[i],d0,x0,s.d,s.x,time)){hits.add(i);contacts++;s.v*=.62;s.lock=.55;resetDrift(s.drift);}}
  if(s.y>0||s.vy>0)resetDrift(s.drift);
  s.nitro=p.nitro(s.nitro,dt,activeBoost,false,stats);if(activeBoost)boostTime+=dt;if(Math.abs(s.drift.slip)>.025)slideTime+=dt;if(s.drift.phase==='counter')counterTime+=dt;
  maxSlip=Math.max(maxSlip,Math.abs(s.drift.slip));maxSpeed=Math.max(maxSpeed,s.v);
  if(![s.d,s.x,s.v,s.y,s.vy,s.nitro,s.drift.slip].every(Number.isFinite)||s.nitro<0||s.nitro>100||Math.abs(s.drift.slip)>1.450000001)throw Error('invalid lab state');
 }
 const round=v=>+v.toFixed(4);return {map,seed,style,difficulty,wet,mount,distance,completed:s.d>=distance,seconds:round(steps*dt),contacts,gaps,rescues,flights,boostSeconds:round(boostTime),slideSeconds:round(slideTime),counterSeconds:round(counterTime),maxSlip:round(maxSlip),maxSpeed:round(maxSpeed),nitro:round(s.nitro),endD:round(s.d),endX:round(s.x),reward:0,...(record?{trace}:{})};
}

// DRIFT FINAL: observation-only controller for the actual player input path.
// No rank, progress gap, force, velocity assignment or free nitro.
export function driftLiveCommand({style='technical',difficulty=1,d=0,x=0,v=0,nitro=100,curve=0,ahead=0,grade=0,wet=false,gap=null,traffic=[],seed=1,down=false}={}){
 if(![d,x,v,nitro,curve,ahead,grade].every(Number.isFinite)||down)return {steer:0,throttle:0,brake:0,boost:false};
 if(style==='straight')return {steer:0,throttle:1,brake:0,boost:false};
 const cfg=driftLabStyles[style];if(!cfg||!Object.hasOwn(driftLabStyles,style))throw Error('invalid live driver');
 const c=driftClamp,k=Math.max(Math.abs(curve),Math.abs(ahead)),skill=c(difficulty,0,2);
 let lane=cfg.lane*Math.sign(curve||1),desired=Math.min(cfg.speed+3*(skill-1),Math.max(32,Math.sqrt(cfg.grip*(.8+.2*skill)*(wet?.72:1)/Math.max(.0001,k))+13));
 const nearest=traffic.filter(o=>[o.d,o.x,o.v].every(Number.isFinite)&&o.d>=d-4&&o.d-d<Math.max(45,v*cfg.look)).sort((a,b)=>a.d-b.d)[0];
 if(nearest){const t=c((nearest.d-d)/Math.max(12,v-nearest.v),0,2),projected=nearest.x+(nearest.vx||0)*t;lane=projected>=0?-5:5;if(Math.abs(x-projected)<3&&nearest.d-d<Math.max(20,(v-nearest.v)*.8))desired=Math.min(desired,25);}
 if(gap){lane=Math.abs(x)>3.8?Math.sign(x)*5.5:seed%2?5.5:-5.5;if(Math.abs(x-lane)>1.6&&gap.distance<Math.max(18,v*.6))desired=Math.min(desired,30);}
 const steer=c((lane-x)*.7,-1,1),brake=v>desired+2?c((v-desired)/12,.1,1):0,throttle=brake?0:v<desired-1?1:.32;
 return {steer,throttle,brake,boost:!brake&&!gap&&!nearest&&v>35&&nitro>20&&k<cfg.boostCurve&&Math.abs(grade)<.12&&v<desired+9};
}
