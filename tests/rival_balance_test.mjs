// Deterministic simplified 21-rider scenario; not a real-player win-rate prediction.
import {tactics,planRival,cornerTarget,rivalIntent,resetRivalBoost,rivalTarget,rivalSkill,rivalRaceStyle,rivalPace,rivalRoutePlan,rivalDriveStep} from '../src/racecraft.js';
import {nitroStep} from '../src/online-race.js';

function assert(ok,msg){if(!ok)throw Error(msg);}
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function race(seed,difficulty,mistakes){
 const random=rng(seed),skill=rivalSkill(difficulty),finish=seed%2?3000:6000,dt=.25,level=seed%3===0?5:2;
 const p={d:0,x:0,v:0,nitro:100,down:0,half:.88},drivers=Array.from({length:20},(_,i)=>{const r={d:i<3?110+i*12:i<8?55+(i-3)*9:i<15?8+(i-8)*6:-8-(i-15)*9,x:(i%3-1)*3,v:12,half:.88,style:rivalRaceStyle(tactics[i%5],skill),base:rivalPace(i<3?76:i<8?66:i<15?58:54,skill)};resetRivalBoost(r,i);return r;});
 const traffic=Array.from({length:18},(_,i)=>({d:170+i*330+random()*60,x:i%2?4:-4,v:18+random()*5,half:i%4===0?1.85:1.45}));
 const errorAt=Array.from({length:mistakes},(_,i)=>(i+1)*finish/(mistakes+1)+random()*30);
 let errors=0,t=0,rank=21,boostTime=0;
 const curve=d=>.0002+.0013*Math.pow(Math.sin(d*.004+seed),6);
 const wet=seed%4===0;
 while(p.d<finish&&t<240){
  const objects=[...traffic,...drivers,p];
  if(errors<errorAt.length&&p.d>=errorAt[errors]){p.down=2.4;p.v*=.25;errors++;}
  if(p.down>0){p.down=Math.max(0,p.down-dt);p.v=Math.max(0,p.v-35*dt);}
  else{
   const plan=planRival(p,objects,0,72+level*3,tactics[1]);
   p.x+=Math.max(-1.5,Math.min(1.5,plan.x-p.x));
   const boost=p.nitro>18&&!plan.blocked&&plan.clearance>60&&curve(p.d)<.0012;
   const cap=cornerTarget((boost?91:72)+level*3,curve(p.d),0,wet,tactics[1]);
   p.v=Math.min(cap,Math.max(0,p.v+((boost?24:13)+level)*dt));
   if(plan.blocked)p.v=Math.min(p.v,Math.max(plan.cap,p.v-28*dt));
   p.nitro=nitroStep(p.nitro,dt,boost);
  }
  for(const [i,r] of drivers.entries()){
   const x=r.x;
   rivalDriveStep(r,dt,objects,{x:rivalIntent(r,p,r.style,false,i),branch:false},r.base,curve(r.d),0,wet,r.style,skill,finish,i);
   r.vx=(r.x-x)/dt;r.d+=r.v*dt;
   assert(r.v>=0&&r.v<=91&&r.aiNitro>=0&&r.aiNitro<=100&&Math.abs(r.x)<=5.5,'bounded AI');
   if(r.aiBoost)boostTime+=dt;
  }
  p.d+=p.v*dt;for(const o of traffic)o.d+=o.v*dt;t+=dt;
 }
 assert(p.d>=finish,'player must finish');
 rank=1+drivers.filter(r=>r.d>p.d).length;
 return {rank,time:t,boostTime};
}
function balance(){
 const rows=[];
 for(const mistakes of [0,2,5])for(let difficulty=0;difficulty<3;difficulty++){
  const samples=Array.from({length:12},(_,i)=>race(i+1,difficulty,mistakes));
  rows.push({mistakes,difficulty,samples:samples.length,wins:samples.filter(s=>s.rank===1).length,meanRank:+(samples.reduce((n,s)=>n+s.rank,0)/samples.length).toFixed(2),meanAIBoost:+(samples.reduce((n,s)=>n+s.boostTime,0)/samples.length/20).toFixed(2)});
 }
 for(const mistakes of [0,2,5]){
  const [n,h,c]=rows.filter(r=>r.mistakes===mistakes);
  assert(n.meanRank<=h.meanRank+.25&&h.meanRank<=c.meanRank+.25,'difficulty rank ordering '+JSON.stringify([n,h,c]));
 }
 return rows;
}
function checks(){
 const skill=rivalSkill(2),style=rivalRaceStyle(tactics[1],skill);
 assert(rivalPace(76,rivalSkill(0))<rivalPace(76,rivalSkill(1))&&rivalPace(76,rivalSkill(1))<rivalPace(76,skill),'pace ordering');
 const r={d:0,x:0,v:60};resetRivalBoost(r);
 const plan=rivalRoutePlan(r,[{d:12,x:0,v:10,half:1.85}],0,80,style,skill,{min:-5.5,max:5.5});
 assert(plan.blocked&&plan.cap<80,'brake during unsafe transition');
 const lock=rivalRoutePlan(r,[{d:30,x:0,v:10,half:1.85}],0,80,style,skill,{min:0,max:0},true);
 assert(lock.x===0&&lock.blocked,'mandatory lane');
 for(const gap of [-1000,0,1000])assert(rivalTarget(75,gap,2,style,true,true,false,false)===75,'no catchup');
}
checks();const rows=balance();console.log(JSON.stringify(rows));
