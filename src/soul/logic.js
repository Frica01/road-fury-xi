import {steeringStep,steeringGain,speedFeedback,strikeReach,attackRecovery,windupStep} from '../drive-feel.js';
import {elevation as terrainElevation,grade as terrainGrade,curvature as terrainCurvature,airborneStep,terrainProfile,TERRAIN_GRAVITY} from '../terrain.js';
import {roadCenter,curveFeedback,bank} from '../roadshape.js';
import {mountBalance,mountNitroStep} from '../vehiclefx.js';
import {surfaceSpeed} from '../routes.js';
import {MIN_BOOST_NITRO} from '../online-race.js';
// Exact original base acceleration and steering rate from main 024f83357344b4ec4a2ca73b9e27e5e1ce748740; parity test locks this copy.
const REVERSE_MAX=7,REVERSE_ACCEL=5,REVERSE_BRAKE=12;
export function steerRate(v){const speed=Math.abs(v);return Math.min(7.8,2+speed*.085+Math.max(0,1-Math.abs(speed-12)/12)*.8);}
export function driveVelocity(v,dt,brake,throttle,boost,down,airborne,level,canReverse,g=0,stats={speed:1,accel:1}){
 if(down)return Math.sign(v)*Math.max(0,Math.abs(v)-35*dt);
 const gravity=airborne?0:9.81*g/Math.sqrt(1+g*g),traction=airborne?.25:1;
 if(brake>0){
  if(v>0)return Math.max(0,v-(28*brake*traction+gravity)*dt);
  if(airborne||!canReverse)return Math.min(0,v+REVERSE_BRAKE*dt);
  return Math.max(-REVERSE_MAX,Math.min(0,v-(REVERSE_ACCEL*brake+gravity)*dt));
 }
 if(throttle>0){
  if(v<0)return Math.min(0,v+Math.max(0,REVERSE_BRAKE*throttle-gravity)*dt);
  const cap=(boost?91+level*3:72+level*3)*stats.speed*(1-Math.max(-.08,Math.min(.16,(airborne?0:g)*.5)));
  const next=Math.max(0,v+((boost?24+level:13+level)*stats.accel*throttle*traction-gravity)*dt);
  return Math.min(next,Math.max(cap,v-12*dt));
 }
 return v>0?Math.max(0,v-(4*traction+gravity)*dt):v<0?Math.min(0,v+(4-gravity)*dt):0;
}

export const LENGTH=3000, STEP=1/60, WIDTH=7.55;
const profile=terrainProfile('road',true), stats=mountBalance('sport'),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const center=d=>roadCenter(d,'road');
const lift=(d,x)=>clamp(x,-7,7)*bank(d,'road');
export const height=(d,x=0)=>terrainElevation(d,profile)+lift(d,x);
const grade=(d,x)=>terrainGrade(d,profile)+(lift(d+.25,x)-lift(d-.25,x))/.5;
const curvature=(d,x)=>terrainCurvature(d,profile)+(lift(d+.25,x)-2*lift(d,x)+lift(d-.25,x))/.0625;
export const HAZARDS=Object.freeze([{d:360,x:-3.5},{d:1080,x:3.5},{d:1790,x:0},{d:2620,x:-3.5}].map(Object.freeze));
const actor=(d,x)=>({d,x,v:0,y:0,vy:0,airKind:'',steer:0,roll:0,slip:0,nitro:100,boost:false,blocked:false,jumpCD:0,recovery:0,windup:0,side:1,hit:0,contacts:0,rail:false,natural:0,landings:0,finish:null});
export function createRace(){return {player:actor(0,0),rivals:[actor(12,-3.1),actor(23,3.1)],time:0,done:false,events:[],hits:0,feedback:{rush:0,pulse:0,boost:false,strength:0,fov:0}};}
function motion(p,input,dt,time,events){
 if(p.finish!==null)return;
 p.hit=Math.max(0,p.hit-dt);p.jumpCD=Math.max(0,p.jumpCD-dt);p.recovery=Math.max(0,p.recovery-dt);
 if(!input.boost)p.blocked=false;else if(p.nitro<MIN_BOOST_NITRO)p.blocked=true;
 const braking=input.brake?1:0;p.boost=!!input.boost&&!p.blocked&&!braking&&p.v>=0;
 if(input.jump&&p.y===0&&p.vy===0&&p.jumpCD===0&&p.v>5&&p.nitro>=15){p.nitro-=15;p.vy=10;p.airKind='manual';p.jumpCD=1.35;events.push('jump');}
 const d0=p.d,x0=p.x,y0=p.y;
 p.v=driveVelocity(p.v,dt,braking,braking?0:1,p.boost,false,p.y>0||p.vy>0,0,p.d>0,grade(p.d,p.x),stats);
 const surface=Math.abs(p.x)>7?'offroad':'main';
 if(p.y<.35)p.v=surfaceSpeed(p.v,dt,surface==='main'?1:.76,0,p.boost,stats.speed);
 const curve=curveFeedback(p.d,p.v,surface,false,'road');
 p.steer=steeringStep(p.steer,clamp(input.steer||0,-1,1)*(surface==='offroad'?.82:1),dt,p.v);
 const turn=p.steer*steeringGain(p.v)*stats.grip;
 p.slip=p.y===0&&p.v>0?curve.drift:0;p.roll=curve.lean-turn*.22;
 const proposed=p.x+(turn*steerRate(p.v)*(p.y>0?.5:1)+p.slip)*dt;
 p.x=clamp(proposed,-WIDTH,WIDTH);
 if(Math.abs(proposed)>WIDTH&&p.y<.85&&!p.rail){p.v*=.65;p.contacts++;p.rail=true;events.push('rail');}
 if(Math.abs(p.x)<WIDTH-.35)p.rail=false;
 p.d=clamp(p.d+p.v*dt,0,LENGTH);
 if(p.d===0&&p.v<0)p.v=0;
 const speed=(p.d-d0)/dt,a=airborneStep(d0,p.d,p.y,p.vy,dt,p.airKind==='terrain'?TERRAIN_GRAVITY:19,true,profile,{dy:height(p.d,p.x)-height(d0,x0),tangent:grade(d0,x0)*speed,endTangent:grade(p.d,p.x)*speed,grade:grade(d0,x0),curvature:curvature(d0,x0)});
 p.y=a.y;p.vy=a.vy;if(a.launched){p.airKind='terrain';p.natural++;events.push('crest');}if(a.landing>0){p.airKind='';p.landings++;events.push('land');}
 for(const h of HAZARDS){if(d0<h.d&&p.d>=h.d){const u=(h.d-d0)/Math.max(1e-8,p.d-d0);if(Math.abs(x0+(p.x-x0)*u-h.x)<1.45&&y0+(p.y-y0)*u<.85){p.v=Math.min(p.v*.38,16);p.contacts++;events.push('hit');}}}
 p.nitro=mountNitroStep(p.nitro,dt,p.boost,false,stats);
 if(p.d>=LENGTH)p.finish=time;
}
export function stepRace(s,input={},dt=STEP){
 if(s.done)return s;if(!(dt>0&&dt<=STEP+.000001))throw Error('fixed step');
 s.events.length=0;s.time+=dt;const p=s.player;
 motion(p,input,dt,s.time,s.events);
 for(const [i,r] of s.rivals.entries()){const near=HAZARDS.find(h=>h.d>=r.d&&h.d-r.d<100);const desired=near&&Math.abs(near.x-r.x)<2?(near.x>0?-3:3):i?-3.0:3.0;const ri={steer:clamp((desired-r.x)*.4,-1,1),boost:r.nitro>30&&Math.sin(s.time*.25+i*2)>.35,brake:r.hit>0,jump:false};motion(r,ri,dt,s.time,[]);}
 if(input.attack&&p.windup===0&&p.recovery===0&&p.y<1.2){const q=[...s.rivals].sort((a,b)=>Math.abs(a.d-p.d)-Math.abs(b.d-p.d))[0];p.side=q&&q.x<p.x?-1:1;p.windup=.14;s.events.push('swing');}
 if(p.windup>0){const w=windupStep(p.windup,dt);p.windup=w.remaining;if(w.strike){p.recovery=attackRecovery(1);const r=s.rivals.find(r=>!r.hit&&r.finish===null&&strikeReach(r.x-p.x,r.d-p.d,height(r.d,r.x)+r.y-height(p.d,p.x)-p.y,p.side,1));if(r){r.hit=.8;r.v*=.65;s.hits++;s.events.push('strike');}else s.events.push('miss');}}
 s.feedback=speedFeedback(s.feedback,dt,{active:true,boost:p.boost,speed:p.v,thrill:Math.abs(p.slip)/1.25});if(p.finish!==null)s.done=true;return s;
}
export const rank=s=>1+s.rivals.filter(r=>r.d>s.player.d||(r.finish!==null&&(s.player.finish===null||r.finish<s.player.finish))).length;
