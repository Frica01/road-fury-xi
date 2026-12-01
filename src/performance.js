// Quality tiers preserve the user's explicit high-quality default.
export function renderProfile(quality,mobile,dpr){
 const q=quality==='auto'?(mobile?'mid':'high'):quality;
 return {q,ratio:q==='low'?.75:q==='mid'?Math.min(dpr,1):Math.min(dpr,1.6),chunks:q==='low'?60:q==='mid'?80:100,shadows:q!=='low',shadowSize:q==='high'?2048:1024,bloom:q==='high',mapInterval:q==='high'?50:80,trafficRange:q==='high'?220:160};
}
export function renderDue(now,last,active,wardrobe,hidden){return !hidden&&(active||now-last>=(wardrobe?100:66));}

// Hysteresis: only change render resolution after sustained pressure; never change physics.
export function adaptiveState(){return {level:0,sum:0,count:0,mean:0,slow:0,fast:0};}
export function adaptiveRatio(base,level){return Math.max(.55,base*[1,.85,.70,.60][Math.max(0,Math.min(3,level))]);}
export function adaptiveStep(s,ms){if(!Number.isFinite(ms)||ms<=0||ms>1000)return s.level;s.sum+=ms;s.count++;if(s.sum<1200||s.count<8)return s.level;s.mean=s.sum/s.count;s.sum=s.count=0;if(s.mean>29){s.slow++;s.fast=0;}else if(s.mean<19){s.fast++;s.slow=0;}else{s.slow=s.fast=0;}if(s.slow>=2){s.level=Math.min(3,s.level+1);s.slow=0;}if(s.fast>=5){s.level=Math.max(0,s.level-1);s.fast=0;}return s.level;}

// Consume real elapsed time in bounded substeps; discard exceptional stalls rather than spiral.
export function frameStepPlan(elapsed){
 const raw=Number.isFinite(elapsed)?Math.max(0,elapsed):0;
 const total=Math.min(.12,raw),count=Math.max(1,Math.ceil(total/.025-1e-9));
 return {count,dt:total/count,total,dropped:raw-total};
}
// Keep all collision-relevant chunks synchronous. Stream only the distant tail.
export function chunkPlan(chunks,d,step,count,criticalAhead=190){
 const start=Math.floor(d/step)*step-step*10,end=start+count*step;
 const critical=[],pending=[],evict=[];
 for(const z of chunks.keys())if(z<start||z>=end)evict.push(z);
 for(let z=start;z<end;z+=step)if(!chunks.has(z)){
  (z<=d+criticalAhead?critical:pending).push(z);
 }
 return {start,end,critical,pending,evict};
}
// A budget limits expensive distant generation, with at least one chunk of progress.
export function drainChunks(queue,make,clock,budget=3,max=4){
 const start=clock();let n=0;
 while(queue.length&&n<max&&(n===0||clock()-start<budget)){make(queue.shift());n++;}
 return n;
}
