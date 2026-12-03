// Pure race tactics, countdown, bounded local ghost data and engine sound model.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
import {nitroStep,MIN_BOOST_NITRO} from './online-race.js';
// Equal access to power, different decisions. No position-dependent speed bonuses.
export const tactics=Object.freeze([
 {id:'aggressive',name:'狂暴型',look:1.2,margin:1.02,pass:1.3,corner:.85,attack:.96,commit:.72,start:38,reserve:10,burst:1.25,rest:1.6},
 {id:'technical',name:'技术型',look:1.85,margin:1.3,pass:1.12,corner:1,attack:.58,commit:1,start:58,reserve:20,burst:1.4,rest:2.6},
 {id:'steady',name:'稳健型',look:2.15,margin:1.6,pass:.72,corner:1.18,attack:.32,commit:1.65,start:82,reserve:32,burst:.9,rest:4.2},
 {id:'sprint',name:'冲刺型',look:1.55,margin:1.22,pass:.98,corner:1.05,attack:.42,commit:1.15,start:72,reserve:15,burst:2.6,rest:3.4},
 {id:'opportunity',name:'机会型',look:1.68,margin:1.18,pass:1.2,corner:.96,attack:.74,commit:.85,start:49,reserve:15,burst:1.65,rest:2.2}
].map(Object.freeze));
export function rivalIntent(r,player,style,combat,index){
 const side=index%2?1:-1,gap=player.d-r.d;
 const own=clamp(r.x,-5.2,5.2);
 if(combat&&Math.abs(gap)<13&&(style.id==='aggressive'||style.id==='opportunity'&&Math.abs(gap)<6))
  return clamp(player.x+side*2.35,-5.2,5.2);
 if(style.id==='steady')return clamp(own,-4.8,4.8);
 if(style.id==='technical')return side*2.6;
 if(style.id==='sprint')return side*1.7;
 if(style.id==='opportunity')return own;
 return side*3.9;
}
export function resetRivalBoost(r,index=0){
 r.aiNitro=100;r.aiBurst=0;r.aiRest=index%5*.18;r.aiBoost=false;r.passWindow=0;
}
// The same -16/+8 per second as the player. Commit a finite burst, release on risk.
export function rivalBoostStep(r,dt,style,eligible,final,passing,itemBoost=false){
 const elapsed=clamp(Number.isFinite(dt)?dt:0,0,.25);
 r.aiRest=Math.max(0,r.aiRest-elapsed);
 if(r.down){r.aiBurst=0;r.aiBoost=false;return false;}
 if(!eligible||itemBoost||r.aiNitro<=MIN_BOOST_NITRO||r.aiBurst<=0){
  if(r.aiBurst>0||r.aiBoost)r.aiRest=Math.max(r.aiRest,style.rest);
  r.aiBurst=0;r.aiBoost=false;
 }
 const wanted=final||style.id==='aggressive'||style.id==='technical'&&passing||style.id==='opportunity'&&passing||style.id==='sprint'&&r.aiNitro>=96||style.id==='steady'&&r.aiNitro>=98||Number.isFinite(style.cruise)&&r.aiNitro>=style.cruise;
 const threshold=final?Math.max(MIN_BOOST_NITRO+1,style.reserve):style.start;
 if(!r.aiBurst&&eligible&&!itemBoost&&!r.aiRest&&wanted&&r.aiNitro>=threshold){
  r.aiBurst=style.burst;r.aiBoost=true;
 }
 const used=r.aiBurst>0&&eligible&&!itemBoost&&r.aiNitro>MIN_BOOST_NITRO;
 r.aiNitro=nitroStep(r.aiNitro,elapsed,used,itemBoost);
 if(used){r.aiBurst=Math.max(0,r.aiBurst-elapsed);if(!r.aiBurst||r.aiNitro<=MIN_BOOST_NITRO){r.aiBurst=0;r.aiRest=style.rest;}}
 r.aiBoost=used;return used;
}
// Read-only obstacle snapshots. Mandatory bridge/branch routing remains authoritative.
export function planRival(r,objects,desired,target,style=tactics[1],bounds={min:-5.5,max:5.5},locked=false){
 const min=bounds.min,max=bounds.max, lane=clamp(desired,min,max);
 const look=clamp(Math.abs(r.v)*style.look,26,140);
 const candidates=locked?[lane]:[lane,clamp(r.x,min,max),-5.2,-2.6,0,2.6,5.2].map(x=>clamp(x,min,max));
 let best=null;
 for(const x of [...new Set(candidates)]){
  let cost=Math.abs(x-lane)*.10+Math.abs(x-r.x)*.065*(style.commit||1),cap=target,blocked=false,clearance=Infinity;
  for(const o of objects){if(o===r||!Number.isFinite(o.d)||!Number.isFinite(o.x))continue;
   const gap=o.d-r.d,closing=Math.max(0,r.v-(o.v||0)),width=(o.half||.9)+style.margin;
   if(gap< -Math.min(28,6+Math.max(0,(o.v||0)-r.v)*.8)||gap>look||Math.abs((o.airY||0)-(r.airY||0))>2.0)continue;
   const t=clamp(gap/Math.max(1,r.v),0,style.look),ox=o.x+(o.vx||0)*t;
   if(Math.abs(x-ox)>=width)continue;
   if(gap<0){if(Math.abs(x-r.x)>.6)cost+=5*(1-clamp(-gap/28,0,1));continue;}
   clearance=Math.min(clearance,gap);const safe=8+closing*.7;cost+=(gap<safe?7:2)*(1-clamp(gap/look,0,1))*(o.half>=1.4?1.6:1);
   if(gap<safe+closing*.8){cap=Math.min(cap,Math.max(3,(o.v||0)+Math.max(0,gap-5)*.75));blocked=true;}
  }
  if(!best||cost<best.cost)best={x,cap,blocked,cost,clearance};
 }
 const plan=best||{x:lane,cap:target,blocked:false,cost:0,clearance:Infinity};
 // A lane preference alone is not an overtaking opportunity. Look for a slower moving
 // vehicle in the current lane, and only accelerate into a genuinely open route.
 plan.passing=!locked&&!plan.blocked&&Math.abs(plan.x-r.x)>.6&&objects.some(o=>o!==r&&Number.isFinite(o.d)&&Number.isFinite(o.x)&&Number.isFinite(o.v)&&o.v>0&&r.v-o.v>=8&&o.d>r.d&&o.d-r.d<=look&&Math.abs(o.x-r.x)<(o.half||.9)+style.margin&&Math.abs((o.airY||0)-(r.airY||0))<=2);
 return plan;
}
// Keep the historic signature for callers; gap, combat and final no longer grant speed.
export function rivalTarget(base,gap,difficulty,style,combat,final,boost,slow){return Math.max(3,Math.min(91,Math.min(84,base)+(boost?15:0))-(slow?20:0));}
export function cornerTarget(target,curve,grade,wet,style=tactics[1]){
 const grip=(wet?4.0:6.2)/style.corner;
 const cap=Math.sqrt(grip/Math.max(.00001,Math.abs(curve)));
 return Math.min(target,Math.max(target*.73,cap))*(1-Math.max(0,grade-.12)*.35);
}
export function countdownStep(left,dt,active){return active?Math.max(0,left-Math.max(0,dt)):left;}
export const GHOST_STEP=.25, GHOST_MAX=2401;
export function raceKey(map,type,difficulty,level,vehicle,weather,rifts,distance=6000){return [map,type,difficulty,level,vehicle,weather,rifts?'rift':'fixed',...(distance===3000?['3000']:[])].join('|');}
export function ghostDistance(key){return key.endsWith('|3000')?3000:6000;}
export function ghostFrame(t,d,x,y,down){return [Math.round(t*100)/100,Math.round(d*10)/10,Math.round(x*100)/100,Math.round(y*100)/100,down?1:0];}
export function validGhost(g,distance=6000){return !!g&&Number.isFinite(g.time)&&g.time>0&&g.time<=600&&Array.isArray(g.frames)&&g.frames.length>=2&&g.frames.length<=GHOST_MAX&&g.frames.every((f,i)=>Array.isArray(f)&&f.length===5&&f.every(Number.isFinite)&&f[0]>=0&&(i===0?f[0]===0:f[0]>g.frames[i-1][0])&&f[1]>=0&&f[1]<=distance+10&&Math.abs(f[2])<=25&&f[3]>=0&&f[3]<=100&&(f[4]===0||f[4]===1))&&g.frames.at(-1)[1]>=distance-1&&Math.abs(g.frames.at(-1)[0]-g.time)<.1;}
export function ghostAt(frames,t){if(!frames?.length||t<0||t>frames.at(-1)[0])return null;let lo=0,hi=frames.length-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(frames[mid][0]<=t)lo=mid;else hi=mid;}const a=frames[lo],b=frames[hi],u=clamp((t-a[0])/Math.max(.001,b[0]-a[0]),0,1);return {d:a[1]+(b[1]-a[1])*u,x:a[2]+(b[2]-a[2])*u,y:a[3]+(b[3]-a[3])*u,down:!!(u<.5?a[4]:b[4])};}
export function updateBest(records,key,time,frames){const candidate={time:Math.round(time*100)/100,frames};const distance=ghostDistance(key);if(!validGhost(candidate,distance))return false;if(validGhost(records[key],distance)&&records[key].time<=candidate.time)return false;records[key]=candidate;const keys=Object.keys(records);while(keys.length>12)delete records[keys.shift()];return true;}
export function engineMix(speed,throttle,boost,down=false){const kmh=Math.abs(speed)*3.6,steps=[0,43,82,128,180,237],gear=speed<-.1?0:steps.filter(s=>kmh>=s).length;const base=steps[Math.max(0,gear-1)]||0,next=steps[gear]||335;const rpm=clamp(2400+clamp((kmh-base)/(next-base),0,1)*6800+throttle*500+(boost?600:0),1800,9800);return {gear,rpm,hz:rpm/60*1.55,sub:rpm/120,filter:350+rpm*.18,gain:down?0:.024+.022*throttle+.014*clamp(kmh/300,0,1)};}


// PLAYABILITY V: read-only race rhythm. All ranks use the existing distance ordering.
export function raceSnapshot(d,rivals){
 let rank=1,ahead=Infinity,behind=Infinity;
 for(const r of rivals){if(!Number.isFinite(r.d))continue;const gap=r.d-d;
  if(gap>0){rank++;ahead=Math.min(ahead,gap);}else behind=Math.min(behind,Math.abs(gap));
 }
 return {rank,ahead,behind};
}
export function racePhase(d,finish){
 const remaining=Math.max(0,finish-d);
 return remaining<=500?3:remaining<=1000?2:d>=Math.min(600,finish*.2)?1:0;
}
const phaseNames=['开局争夺','中段角逐','最后1公里','最后500米'];
export function resetRacePulse(d,rivals){
 const s=raceSnapshot(d,rivals);
 return {...s,startRank:s.rank,bestRank:s.rank,worstRank:s.rank,phase:0,finalRank:null,highWater:d,nextAt:0,highlight:false,ended:false};
}
// Sample every 0.2s, or immediately on a milestone/finish. Never replay phases on retreat.
export function racePulseStep(s,d,time,rivals,finish,force=false,down=false){
 if(s.ended||!Number.isFinite(d)||!Number.isFinite(time)||!(finish>1000))return null;
 const phase=Math.max(s.phase,racePhase(d,finish)),changed=phase!==s.phase;
 if(!force&&!changed&&time+1e-9<s.nextAt)return null;
 const oldRank=s.rank,oldPhase=s.phase,forward=d>s.highWater;
 Object.assign(s,raceSnapshot(d,rivals));
 s.nextAt=time+.2;s.highWater=Math.max(s.highWater,d);s.phase=phase;
 s.bestRank=Math.min(s.bestRank,s.rank);s.worstRank=Math.max(s.worstRank,s.rank);
 if(oldPhase<2&&phase>=2)s.finalRank=s.rank;
 const comeback=!s.highlight&&!down&&forward&&s.finalRank!==null&&s.finalRank-s.rank>=2;
 if(comeback)s.highlight=true;
 if(force)s.ended=true;
 return {changed,phase,gain:oldRank-s.rank,comeback};
}
export function racePulseText(s){
 if(!s||s.ended)return '';
 const ahead=Number.isFinite(s.ahead)?'前 '+Math.round(s.ahead)+'m':'';
 const behind=Number.isFinite(s.behind)?'后 '+Math.round(s.behind)+'m':'';
 // Keep one gap on the compact HUD; close pursuer takes priority for a leader or near tie.
 const gap=s.rank===1?behind:s.behind<=8&&s.behind<s.ahead?behind:ahead;
 return phaseNames[s.phase]+(gap?' · '+gap:'');
}
export function racePulseSummary(s){
 if(!s?.ended)return '';
 const gain=s.finalRank===null?0:s.finalRank-s.rank;
 const total=s.startRank-s.rank;
 const parts=[total>0?'全程净升 '+total+' 位':total<0?'全程净降 '+(-total)+' 位':'全程名次持平'];
 if(s.finalRank!==null)parts.push(gain>0?'末段净升 '+gain+' 位':gain<0?'末段净降 '+(-gain)+' 位':'末段守住名次');
 if(s.rank===1&&s.behind<=8)parts.push('险胜 · 后车 '+s.behind.toFixed(1)+'m');
 else if(s.ahead<=8)parts.push('紧贴前车 '+s.ahead.toFixed(1)+'m');
 return parts.join(' · ');
}


 // PLAYER'S CHOICE II: fixed skill tiers; no input from player rank, gap or save level.
 export const rivalSkills=Object.freeze([
  {pace:-3,pack:.10,look:1,margin:1,interval:.36,lateral:1,accel:.72,brake:1.5,cruise:99,rest:1,corner:1.12},
  {pace:3,pack:.35,look:1.24,margin:1.08,interval:.26,lateral:1.18,accel:.9,brake:1.8,cruise:88,rest:.84,corner:1},
  {pace:8,pack:.62,look:1.48,margin:1.14,interval:.19,lateral:1.35,accel:1.05,brake:2.1,cruise:76,rest:.72,corner:.92}
 ].map(Object.freeze));
 export const rivalSkill=d=>rivalSkills[d]||rivalSkills[1];
 export function rivalRaceStyle(style,skill){
  return {...style,look:style.look*skill.look,margin:style.margin*skill.margin,corner:style.corner*skill.corner,rest:style.rest*skill.rest,cruise:skill.cruise};
 }
 export function rivalPace(base,skill){return clamp(base+skill.pace+(76-base)*skill.pack,3,84);}
 export function rivalLaneRate(style,skill,locked,x,air){return (locked||Math.abs(x)>6?7.2:Math.min(6,Math.max(2.4,style.pass*3)*skill.lateral))*(air?.5:1);}
 // Reuse the lane scorer, adding projected transition and rear-approach safety.
 export function rivalRoutePlan(r,objects,desired,target,style,skill,bounds,locked=false){
  const plan=planRival(r,objects,desired,target,style,bounds,locked);
  const rate=rivalLaneRate(style,skill,locked,r.x,!!r.airY),delta=plan.x-r.x;
  const travel=Math.abs(delta)/Math.max(.1,rate);
  let transition=false;
  for(const o of objects){
   if(o===r||!Number.isFinite(o.d)||!Number.isFinite(o.x)||Math.abs((o.airY||0)-(r.airY||0))>2)continue;
   const gap=o.d-r.d,closing=r.v-(o.v||0),width=(o.half||.9)+style.margin;
   if(Math.abs(delta)<.55||gap>Math.max(28,r.v*2.2)||gap< -32)continue;
   const t=closing!==0?gap/closing:Infinity;
   if(t<0||t>travel+.35)continue;
   const x=r.x+Math.sign(delta)*Math.min(Math.abs(delta),rate*t),ox=o.x+(o.vx||0)*t;
   if(Math.abs(x-ox)>=width)continue;
   transition=true;
   if(gap>=0){plan.cap=Math.min(plan.cap,Math.max(3,(o.v||0)+Math.max(0,gap-6)*.65));plan.blocked=true;}
   else if(!locked){
    const hold=planRival(r,objects,r.x,target,style,{min:r.x,max:r.x},true);
    return {...hold,passing:false,transition:true};
   }
  }
  return {...plan,transition};
 }
 // Shared by the live engine and deterministic balance harness.
 export function rivalDriveStep(r,dt,objects,choice,base,curve,slope,wet,style,skill,finish,index=0){
  const wasBoost=!!(r.itemBoost>0||r.aiBoost),targetFor=boost=>cornerTarget(rivalTarget(base,0,0,style,false,false,boost,r.itemSlow>0),curve,slope,wet,style);
  let target=targetFor(wasBoost);
  r.planClock=(r.planClock||0)-dt;
  if(!r.plan||r.planClock<=0||r.planLocked!==choice.branch||choice.branch&&Math.abs(r.plan.x-choice.x)>.1){
   r.plan=rivalRoutePlan(r,objects,choice.x,target,style,skill,choice.branch?{min:choice.x,max:choice.x}:{min:-5.5,max:5.5},choice.branch);
   r.planClock=skill.interval+index%3*.025;r.planLocked=choice.branch;
   if(r.plan.passing)r.passWindow=1.4;
  }
  r.passWindow=Math.max(0,(r.passWindow||0)-dt);
  if(!choice.branch)choice.x=r.plan.x;
  const final=r.d>=finish-500&&r.d<finish,passing=r.passWindow>0;
  const eligible=r.d>=0&&r.d<finish&&r.v>=35&&!choice.branch&&!r.plan.blocked&&!r.plan.transition&&r.plan.clearance>Math.max(38,r.v*.95)&&Math.abs(choice.x-r.x)<1.6&&curve<(wet?.0008:.002)&&Math.abs(slope)<.12&&!(r.airY>0)&&!(r.itemSlow>0);
  if(r.plan.blocked||choice.branch)r.passWindow=0;
  rivalBoostStep(r,dt,style,eligible,final,passing,r.itemBoost>0);
  const boosting=!!(r.itemBoost>0||r.aiBoost);
  if(boosting!==wasBoost)target=targetFor(boosting);
  const desired=Math.min(target,r.plan.blocked?r.plan.cap:Infinity);
  const speed=clamp(desired*(1-Math.max(-.08,Math.min(.16,slope*.5))),0,91);
  const response=(r.plan.blocked?skill.brake:skill.accel)*(r.airY>0?.28:1);
  r.v=clamp(r.v+(speed-r.v)*Math.min(1,dt*response),0,91);
  const lateral=rivalLaneRate(style,skill,choice.branch,r.x,!!r.airY);
  r.x+=clamp(choice.x-r.x,-lateral*dt,lateral*dt);
  return target;
 }

// LEGENDARY GARAGE II: pure contact arbitration; shared by live and economic tests.
export function lootContactTime(item,track){
 if(!track.eligible||![item.d,item.x,track.d0,track.x0,track.y0,track.d,track.x,track.y].every(Number.isFinite))return Infinity;
 let lo=0,hi=1;
 for(const [a,b,min,max] of [[track.d0-item.d,track.d-item.d,-2,2],[track.x0-item.x,track.x-item.x,-1.65,1.65],[track.y0,track.y,0,1.3]]){
  const delta=b-a;
  if(Math.abs(delta)<1e-9){if(a<min||a>max)return Infinity;continue;}
  const t0=(min-a)/delta,t1=(max-a)/delta;
  lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));
  if(lo>hi)return Infinity;
 }
 return lo;
}
export function lootWinner(item,tracks){
 let best=null,time=Infinity;
 for(const track of tracks){
  if(item.type>1&&track.id!==0)continue;
  const t=lootContactTime(item,track);
  if(Number.isFinite(t)&&(t<time-1e-9||Math.abs(t-time)<=1e-9&&(!best||track.id<best.id))){best=track;time=t;}
 }
 return best;
}
export function lootWindow(tracks,finish){
 const positions=tracks.map(t=>t.d).filter(Number.isFinite);
 return {ahead:Math.min(finish,Math.max(0,...positions)+220),behind:Math.min(...positions)-20};
}
export function lootPlan(cursor,tracks,finish,random,allowed,choose,capacity=64){
 const {ahead}=lootWindow(tracks,finish),items=[];
 while(cursor<ahead){
  const d=cursor;cursor+=100+random()*60;
  const lanes=[-3.5,0,3.5].filter(x=>allowed(d,x));
  if(lanes.length&&items.length<capacity)items.push({d,x:lanes[Math.floor(random()*lanes.length)],type:choose(random())});
 }
 return {cursor,items};
}
export function lootCredit(nitro){return Math.min(100,Math.max(0,nitro)+35);}

// A solo ranked race ends on player finish or 30 active racing seconds after the first rival.
export const FINISH_GRACE_SECONDS=30;
export function finishWindow(first,elapsed,rivalFinished,playerFinished=false){
 const started=first===null&&rivalFinished?elapsed:first;
 const remaining=started===null?null:Math.max(0,FINISH_GRACE_SECONDS-(elapsed-started));
 return {first:started,remaining,expired:!playerFinished&&remaining!==null&&remaining<=1e-7};
}
