// Pure race tactics, countdown, bounded local ghost data and engine sound model.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const tactics=Object.freeze([
 {name:'激进型',look:1.15,margin:1.0,pass:1.3,corner:.8,boost:1.2},
 {name:'技术型',look:1.8,margin:1.3,pass:1.0,corner:1,boost:1.0},
 {name:'稳健型',look:2.1,margin:1.55,pass:.7,corner:1.15,boost:.8},
 {name:'格斗型',look:1.35,margin:1.1,pass:.9,corner:.9,boost:.95}
].map(Object.freeze));
// Read-only obstacle snapshots. Mandatory bridge/branch routing remains authoritative.
export function planRival(r,objects,desired,target,style=tactics[1],bounds={min:-5.5,max:5.5},locked=false){
 const min=bounds.min,max=bounds.max, lane=clamp(desired,min,max);
 const look=clamp(Math.abs(r.v)*style.look,26,140);
 const candidates=locked?[lane]:[lane,clamp(r.x,min,max),-5.2,-2.6,0,2.6,5.2].map(x=>clamp(x,min,max));
 let best=null;
 for(const x of [...new Set(candidates)]){
  let cost=Math.abs(x-lane)*.10+Math.abs(x-r.x)*.065,cap=target,blocked=false;
  for(const o of objects){if(o===r||!Number.isFinite(o.d)||!Number.isFinite(o.x))continue;
   const gap=o.d-r.d,closing=Math.max(0,r.v-(o.v||0)),width=(o.half||.9)+style.margin;
   if(gap< -Math.min(28,6+Math.max(0,(o.v||0)-r.v)*.8)||gap>look||Math.abs((o.airY||0)-(r.airY||0))>2.0)continue;
   const t=clamp(gap/Math.max(1,r.v),0,style.look),ox=o.x+(o.vx||0)*t;
   if(Math.abs(x-ox)>=width)continue;
   if(gap<0){if(Math.abs(x-r.x)>.6)cost+=5*(1-clamp(-gap/28,0,1));continue;}
   const safe=8+closing*.7;cost+=(gap<safe?7:2)*(1-clamp(gap/look,0,1))*(o.half>=1.4?1.6:1);
   if(gap<safe+closing*.8){cap=Math.min(cap,Math.max(3,(o.v||0)+Math.max(0,gap-5)*.75));blocked=true;}
  }
  if(!best||cost<best.cost)best={x,cap,blocked,cost};
 }
 return best||{x:lane,cap:target,blocked:false,cost:0};
}
// Bounded catch-up in combat races; no player-dependent rubber band in pure racing.
export function rivalTarget(base,gap,difficulty,style,combat,final,boost,slow){const catchup=combat&&gap>18&&gap<140?Math.min(6,Math.max(0,gap-18)*.10,Math.max(0,140-gap)*.15)*(0.65+.15*clamp(difficulty,0,2)):0;const sprint=final?3*style.boost:0;return Math.max(3,base+catchup+sprint+(boost?15:0)-(slow?20:0));}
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
