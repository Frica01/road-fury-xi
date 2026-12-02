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


// PERFORMANCE I: bounded diagnostic samples; never used to alter simulation/quality.
export function performanceWindow(limit=600){
 const cap=Math.max(1,Math.min(1200,Number.isFinite(limit)?Math.floor(limit):600)),data=[];
 let cursor=0;
 return {push(v){if(!Number.isFinite(v)||v<0)return;if(data.length<cap)data.push(v);else{data[cursor]=v;cursor=(cursor+1)%cap;}},clear(){data.length=0;cursor=0;},values:()=>data.slice(),get count(){return data.length;}};
}
export function summarizeTiming(values){
 const a=values.filter(v=>Number.isFinite(v)&&v>=0).sort((x,y)=>x-y),n=a.length;
 if(!n)return {count:0,mean:null,p50:null,p95:null,p99:null,max:null};
 const pct=p=>a[Math.max(0,Math.ceil(n*p)-1)];
 return {count:n,mean:a.reduce((s,v)=>s+v,0)/n,p50:pct(.5),p95:pct(.95),p99:pct(.99),max:a[n-1]};
}
export function summarizeFrames(values){
 const valid=values.filter(v=>Number.isFinite(v)&&v>0),s=summarizeTiming(valid),n=valid.length;
 if(!n)return {...s,fps:null,low1:null,over16_7:0,over33_3:0,over50:0};
 const worst=valid.sort((a,b)=>b-a).slice(0,Math.max(1,Math.ceil(n*.01)));
 return {...s,fps:1000/s.mean,low1:1000/(worst.reduce((a,b)=>a+b,0)/worst.length),
  over16_7:valid.filter(v=>v>1000/60+.25).length,over33_3:valid.filter(v=>v>1000/30+.25).length,over50:valid.filter(v=>v>50).length};
}
// WebGL2 timer query, at most one in flight. No wait, flush, finish or readback.
export function createGpuTimer(gl,interval=250){
 let ext=null,query=null,active=false,last=-Infinity,latest=null,disjoints=0,status='unsupported';
 const samples=performanceWindow(120);
 try{if(gl&&typeof gl.createQuery==='function'&&!gl.isContextLost())ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');if(ext)status='ready';}catch{}
 function discard(){
  if(query){try{if(!gl.isContextLost()){if(active)gl.endQuery(ext.TIME_ELAPSED_EXT);gl.deleteQuery(query);}}catch{}}
  query=null;active=false;
 }
 function disable(){discard();status='unavailable';latest=null;samples.clear();}
 function poll(){
  if(!ext||!query||active||status==='unavailable')return;
  try{
   if(gl.isContextLost()){disable();return;}
   if(gl.getParameter(ext.GPU_DISJOINT_EXT)){disjoints++;discard();latest=null;samples.clear();status='disjoint';return;}
   if(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE))return;
   const ns=gl.getQueryParameter(query,gl.QUERY_RESULT);
   discard();
   if(Number.isFinite(ns)&&ns>=0){latest=ns/1e6;samples.push(latest);status='measured';}
  }catch{disable();}
 }
 return {
  begin(now){if(!ext||status==='unavailable'||!Number.isFinite(now))return false;poll();if(query||now-last<interval)return false;
   try{if(gl.isContextLost()){disable();return false;}if(gl.getParameter(ext.GPU_DISJOINT_EXT)){status='disjoint';latest=null;samples.clear();last=now;return false;}
    query=gl.createQuery();if(!query){disable();return false;}gl.beginQuery(ext.TIME_ELAPSED_EXT,query);active=true;last=now;return true;
   }catch{disable();return false;}},
  end(){if(!active)return;try{gl.endQuery(ext.TIME_ELAPSED_EXT);active=false;}catch{disable();}},
  cancel(){discard();last=-Infinity;},
  reset(){discard();last=-Infinity;latest=null;disjoints=0;samples.clear();if(ext&&status!=='unavailable')status='ready';},
  lose(){disable();},
  report(){return {supported:!!ext,status,pending:!!query,latestMs:latest,disjoints,timing:summarizeTiming(samples.values()),sampleIntervalMs:interval};}
 };
}
