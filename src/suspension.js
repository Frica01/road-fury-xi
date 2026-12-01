// Cosmetic two-axle damped suspension, in metres. No change to race progress or collision geometry.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export function suspensionState(speed=0){return {front:0,rear:0,fv:0,rv:0,prevSpeed:speed};}
export function suspensionStep(s,{speed,d,roughness=0,airborne=false,landing=0},dt){
 if(!(dt>0))return s;
 const accel=clamp((speed-s.prevSpeed)/dt,-30,30);s.prevSpeed=speed;
 const travel=.14, bump=roughness*Math.min(1,Math.abs(speed)/35)*.028;
 const targetF=airborne?-.045:clamp(-accel*.0024+Math.sin(d*2.1)*bump,-.07,.085);
 const targetR=airborne?-.045:clamp(accel*.0017+Math.sin((d-1.82)*2.1)*bump,-.07,.085);
 if(landing>0){s.fv+=Math.min(2.1,landing*.095);s.rv+=Math.min(1.8,landing*.08);}
 // Substepping keeps the spring stable across 25–120 Hz frame rates.
 const n=Math.ceil(dt/.008),h=dt/n;
 for(let i=0;i<n;i++)for(const [p,v,t] of [['front','fv',targetF],['rear','rv',targetR]]){
  s[v]+=((t-s[p])*190-s[v]*17)*h;s[p]+=s[v]*h;
  if(s[p]>travel||s[p]<-.085){s[p]=clamp(s[p],-.085,travel);s[v]=0;}
 }
 return s;
}
export function suspensionPose(s){return {heave:-(s.front+s.rear)/2,pitch:(s.rear-s.front)/1.82,front:s.front,rear:s.rear};}
