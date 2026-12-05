// REBIRTH V: deterministic, presentation-only derived effects. No physics authority,
// RNG, wall clock, input mutation, collision, or persistence. SI units; Y up, -Z forward.
import {FLIGHT_EVOLUTION_MOUNTS} from './native-race-matrix.js';
export const MOTION_TIERS=Object.freeze({low:Object.freeze({smoke:4,flame:2,fov:0}),mid:Object.freeze({smoke:8,flame:4,fov:.012}),high:Object.freeze({smoke:12,flame:6,fov:.021})});
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:0));
export function motionProfile(state,tier,weather={}){
 const budget=MOTION_TIERS[tier];if(!budget)throw Error('Invalid motion tier');
 const active=!!state.active&&!state.down&&!state.online&&!state.reduced;
 const speed=clamp(Math.abs(state.v)/85),air=state.jumpY>.15,boost=active&&!!state.boost&&state.v>0;
 // Read the original lateral curve slip (m/s); steering only shapes the cue.
 const flying=FLIGHT_EVOLUTION_MOUNTS.includes(state.mount)||['hover','shuttle','fish'].includes(state.mount);
 const noExhaust=flying||['chair','toilet','banana','cart','bath'].includes(state.mount);
 const drift=active&&!air&&!flying&&state.v>12?clamp(Math.abs(state.slip)/1.25):0;
 const wet=clamp(weather.wet),smoke=drift*(.35+.65*speed);
 return {tier,active,air,boost,drift,speed,wet,smokeCount:Math.min(budget.smoke,Math.ceil(smoke*budget.smoke)),flameCount:boost&&!noExhaust?budget.flame:0,fovDelta:boost?budget.fov*speed:0,
  pitch:active&&air?clamp(state.jumpV/35,-1,1):0,steer:active?clamp(state.steer,-1,1):0};
}
const lerp=(a,b,t)=>a+(b-a)*t;
export function wakeRows(state,profile,trail){
 if(!profile.active||!Array.isArray(trail)||!trail.length)return [];
 const rows=[];
 for(let i=0;i<profile.smokeCount;i++){
  const t=(i+.5)/Math.max(1,profile.smokeCount),u=t*(trail.length-1),j=Math.floor(u),a=trail[j],b=trail[Math.min(trail.length-1,j+1)],w=u-j;
  if(!a||!b||a.length!==3||b.length!==3||![...a,...b].every(Number.isFinite))throw Error('Invalid trail sample');
  const spread=(i%2?1:-1)*(.12+t*.32)*profile.drift,phase=state.d*.42+i*2.39996323;
  rows.push({position:[lerp(a[0],b[0],w)+spread*Math.sin(phase),lerp(a[1],b[1],w)+.16+t*.52,lerp(a[2],b[2],w)],scale:[.14+t*.47,.12+t*.31,.22+t*.67]});
 }
 return rows;
}
export function jetRows(state,profile,matrix){
 if(!profile.flameCount)return [];
 if(!Array.isArray(matrix)||matrix.length!==16||!matrix.every(Number.isFinite))throw Error('Invalid hero matrix');
 const transform=(x,y,z)=>[matrix[0]*x+matrix[4]*y+matrix[8]*z+matrix[12],matrix[1]*x+matrix[5]*y+matrix[9]*z+matrix[13],matrix[2]*x+matrix[6]*y+matrix[10]*z+matrix[14]];
 const out=[],sport=state.mount==='sport';
 for(let i=0;i<profile.flameCount;i++){const t=(Math.floor(i/2)+.5)/Math.ceil(profile.flameCount/2),side=i%2?1:-1,pulse=.86+.14*Math.sin(state.d*1.7+i*1.4);
  out.push({position:transform(side*(sport?.29:.35),sport?.62:.72,(sport?1.05:1.0)+t*1.25),scale:[(.15-.07*t)*pulse,(.14-.06*t)*pulse,.42+.28*t],angle:Math.atan2(matrix[8],matrix[10])});
 }
 return out;
}
export function jointMotion(node,state,profile){
 // Preserve seated root, arms, hand contact and original body lean/air transform.
 // Only small head/animal joints are additive; no full skeleton retarget claim.
 if(!profile?.active)return null;
 const side=node.name.endsWith('-R')?1:-1;
 if(node.motion==='head')return {axis:[1,0,0],angle:profile.boost?-.10:profile.air?-.07*profile.pitch:0};
 if(node.motion==='look')return {axis:[0,1,0],angle:profile.steer*.10};
 if(profile.air&&(node.motion==='legL'||node.motion==='legR'))return {axis:[1,0,0],angle:-.25};
 if(profile.air&&(node.motion==='footL'||node.motion==='footR'))return {axis:[1,0,0],angle:.15};
 if(node.motion==='wingL'||node.motion==='wingR')return {axis:[0,0,1],angle:side*(profile.air?.22:profile.boost?.12:0)};
 return null;
}
