// Presentation only; authoritative 60Hz physics, rank, collision and input stay unchanged.
const fields=['d','x','v','y','vy','steer','roll','slip','windup','recovery'];
export function visualSnapshot(r){return {time:r.time,player:{...r.player},rivals:r.rivals.map(x=>({...x}))};}
export function interpolateActor(a,b,t){const o={...b};for(const k of fields)o[k]=a[k]+(b[k]-a[k])*t;if(a.side!==b.side){o.windup=b.windup;o.recovery=b.recovery;}return o;}
export function visualFrame(previous,current,alpha){if(!previous)return current;const t=Math.min(1,Math.max(0,alpha));return {time:previous.time+(current.time-previous.time)*t,player:interpolateActor(previous.player,current.player,t),rivals:current.rivals.map((r,i)=>interpolateActor(previous.rivals[i],r,t))};}
