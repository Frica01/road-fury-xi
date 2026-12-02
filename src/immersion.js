// Pure replay and sound functions; no renderer or DOM dependency.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const lerp=(a,b,t)=>a+(b-a)*t;
export function nearbyVoices(player,rivals,limit=3){
 return rivals.filter(r=>!r.down&&Number.isFinite(r.d)&&Number.isFinite(r.x)&&Number.isFinite(r.v))
 .map(r=>{const d=r.d-player.d,x=r.x-player.x,range=Math.hypot(d,x);return {r,d,x,range};})
 .filter(o=>o.range<65).sort((a,b)=>a.range-b.range).slice(0,limit)
 .map(({r,d,x,range})=>({id:r.id,pan:clamp(x/6,-1,1),gain:.025*(1-range/65)**2, hz:clamp((58+Math.abs(r.v)*1.5)*(1+clamp(-(r.v-player.v)*Math.sign(d)/120,-.16,.16)),45,260)}));
}
// Shift sound and throttle release use a real-time cooldown, not frame count.
export function engineEvent(state,mix,throttle,speed,active,now){
 const result=active&&state.active&&now-state.at>=.32?(mix.gear>state.gear&&state.gear>0&&throttle>.35?'shift':state.throttle>.75&&throttle<.15&&speed>24?'release':null):null;
 if(result)state.at=now;Object.assign(state,{active,gear:mix.gear,throttle});return result;
}
export function sampleActor(r,id,y,position,grade,yaw){
 const p=position(r.d,r.x,r.down?0:y);return {id,d:r.d,x:r.x,y:r.down?0:y,v:r.v,down:!!r.down,world:[p.x,p.y,p.z],pitch:r.down?0:clamp(r.body?.rotation.x??grade,-.65,.65),roll:r.down?1.15:clamp(r.body?.rotation.z??0,-.8,.8),yaw};
}
export function replayAt(frames,time){
 if(!frames.length)return null;let a=frames[0],b=a;for(let i=1;i<frames.length;i++){b=frames[i];if(b.t>=time)break;a=b;}
 const u=a===b?0:clamp((time-a.t)/Math.max(.00001,b.t-a.t),0,1);
 const interpolate=(x,y)=>({... (u<.5?x:y),d:lerp(x.d,y.d,u),x:lerp(x.x,y.x,u),y:lerp(x.y,y.y,u),v:lerp(x.v,y.v,u),world:x.world.map((p,i)=>lerp(p,y.world[i],u)),pitch:lerp(x.pitch,y.pitch,u),roll:lerp(x.roll,y.roll,u),yaw:lerp(x.yaw,y.yaw,u)});
 const p=interpolate(a.player,b.player);const next=new Map(b.actors.map(x=>[x.id,x]));const actors=a.actors.filter(x=>next.has(x.id)||u<.5).map(x=>next.has(x.id)?interpolate(x,next.get(x.id)):x);if(u>=.5){const prev=new Set(a.actors.map(x=>x.id));actors.push(...b.actors.filter(x=>!prev.has(x.id)));}return {player:p,actors,mode:u<.5?a.mode:b.mode};
}
export function playbackTime(elapsed,first,last,rate=1){return Math.min(last,first+Math.max(0,elapsed)*rate);}
export function cockpitReadout(speed,mix){return {speed:Math.round(Math.abs(speed)*3.6),gear:speed<-.1?'R':speed<.15?'N':String(mix.gear),rpm:Math.round(mix.rpm),fraction:clamp(mix.rpm/9800,0,1)};}

// Presentation only: bounded offset during the existing solo result delay.
export function finishCameraOffset(remaining,reduced=false){
 if(reduced||!Number.isFinite(remaining)||remaining<=0||remaining>=.65)return {yaw:0,lift:0};
 const envelope=Math.sin(Math.PI*clamp(1-remaining/.65,0,1));
 return {yaw:.20*envelope,lift:.24*envelope};
}
// Keep the replay list chronological; recommend the most relevant existing clip.
export function preferredReplayIndex(clips){
 const score=name=>/^冲线时刻/.test(name)?5:/^飞跃卡车/.test(name)?4:/^精彩超车|^成功避险/.test(name)?3:/^坡顶飞跃/.test(name)?2:/^碰撞摔车/.test(name)?0:1;
 let best=-1,priority=-1;
 clips.forEach((clip,i)=>{if(!Array.isArray(clip.frames)||clip.frames.length<2)return;const p=score(String(clip.name||''));if(p>=priority){priority=p;best=i;}});
 return best;
}

// Smooth, bounded presentation mix: no new audio nodes or vehicle physics.
export function windMix(speed,boost=false,airborne=false,active=true,surge=0){
 const v=clamp(Number.isFinite(speed)?Math.abs(speed):0,0,120),u=v/120;
 const accent=clamp(Number.isFinite(surge)?surge:0,0,1);
 const gain=active?Math.min(.115,.102*Math.pow(u,.82)+(boost?.008:0)+(airborne?.005:0)+.012*accent)*Math.min(1,v/8):0;
 return {gain,hz:Math.min(2500,380+v*16+(boost?140:0)+(airborne?90:0)+180*accent)};
}
