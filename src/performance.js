// Quality tiers preserve the user's explicit high-quality default.
export function renderProfile(quality,mobile,dpr){
 const q=quality==='auto'?(mobile?'mid':'high'):quality;
 return {q,ratio:q==='low'?.75:q==='mid'?Math.min(dpr,1):Math.min(dpr,1.6),chunks:q==='low'?60:q==='mid'?80:100,shadows:q!=='low',shadowSize:q==='high'?2048:1024,bloom:q==='high',mapInterval:q==='high'?50:80,trafficRange:q==='high'?220:160};
}
export function renderDue(now,last,active,wardrobe,hidden){return !hidden&&(active||now-last>=(wardrobe?100:66));}

// Hysteresis: only change render resolution after sustained pressure; never change physics.
export function adaptiveState(){return {level:0,sum:0,count:0,mean:0,slow:0,fast:0};}
export function adaptiveRatio(base,level){return Math.max(.55,base*[1,.85,.70,.60][Math.max(0,Math.min(3,level))]);}
export function adaptiveStep(s,ms,budgetMs=null){if(!Number.isFinite(ms)||ms<=0||ms>1000)return s.level;s.sum+=ms;s.count++;if(s.sum<1200||s.count<8)return s.level;s.mean=s.sum/s.count;s.sum=s.count=0;const budget=Number.isFinite(budgetMs)&&budgetMs>0?budgetMs:null;const slow=budget?budget*1.35:29,fast=budget?budget*1.12:19;if(s.mean>slow){s.slow++;s.fast=0;}else if(s.mean<fast){s.fast++;s.slow=0;}else{s.slow=s.fast=0;}if(s.slow>=2){s.level=Math.min(3,s.level+1);s.slow=0;}if(s.fast>=5){s.level=Math.max(0,s.level-1);s.fast=0;}return s.level;}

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


// PERFORMANCE II: presentation pacing only; rAF still drives simulation.
export const frameLimits=Object.freeze(['auto','30','60','90','120']);
export function frameLimit(value){return frameLimits.includes(value)?value:'auto';}
export function createFramePacer(){
 let mode='auto',phase=null,deadline=null,lastDraw=null,lastTick=null,fastest=null,draws=0,skips=0,callbacks=0,budget=null;
 function reset(){phase=null;deadline=lastDraw=lastTick=fastest=budget=null;draws=skips=callbacks=0;}
 return {
  reset,
  step(now,value='auto',active=true,wardrobe=false,hidden=false){
   const nextMode=frameLimit(value),nextPhase=active?'race':wardrobe?'garage':'menu';
   if(!Number.isFinite(now)||hidden){reset();return {draw:false,intervalMs:null,budgetMs:null};}
   if(mode!==nextMode||phase!==nextPhase||(lastTick!==null&&now<lastTick)){reset();mode=nextMode;phase=nextPhase;}
   const callbackMs=lastTick===null?null:now-lastTick;lastTick=now;
   if(active){
    callbacks++;
    // Fast observed callback interval is a cadence hint, not a display refresh measurement.
    if(callbackMs!==null&&callbackMs>=4&&callbackMs<=50)fastest=fastest===null?callbackMs:Math.min(fastest,callbackMs);
   }
   const requested=mode==='auto'?null:1000/Number(mode);
   budget=active&&requested!==null?Math.max(requested,fastest??requested):null;
   const period=active?requested:wardrobe?100:66,tolerance=.5;
   if(period!==null&&deadline!==null&&now+tolerance<deadline){if(active)skips++;return {draw:false,intervalMs:null,budgetMs:budget};}
   const intervalMs=lastDraw===null?null:now-lastDraw;lastDraw=now;
   if(period!==null){const candidate=(deadline??now)+period;deadline=candidate<=now+tolerance?now+period:candidate;}
   else deadline=null;
   if(active)draws++;
   return {draw:true,intervalMs,budgetMs:budget};
  },
  report(){return {mode,requestedFps:mode==='auto'?null:Number(mode),phase,callbacks,draws,skips,observedFastCallbackMs:fastest,adaptiveBudgetMs:budget};}
 };
}


// PERFORMANCE III: independent logical-pixel resolution, bounded GPU allocations,
// and staged presentation-only degradation. Never changes chunks or collisions.
export function clarityBudget(profile,{resolution='auto',policy='clarity',edge='auto',sharpen='auto',level=0,mobile=false,width=1280,height=720,maxDimension=8192}={}){
 const positive=(v,f)=>Number.isFinite(v)&&v>0?v:f;
 const w=positive(width,1280),h=positive(height,720),max=positive(maxDimension,8192);
 const requested=['0.75','1','1.25','1.5','2'].includes(resolution)?Number(resolution):positive(profile.ratio,1);
 const baseRatio=Math.min(requested,2,max/w,max/h,Math.sqrt((mobile?3700000:8300000)/(w*h)));
 const l=Math.max(0,Math.min(3,Number.isFinite(level)?Math.floor(level):0));
 const strategy=['clarity','smooth','fixed'].includes(policy)?policy:'clarity';
 const factor=strategy==='fixed'?1:strategy==='smooth'?[1,.85,.70,.60][l]:[1,1,1,.80][l];
 const ratio=Math.min(baseRatio,Math.max(Math.min(.55,baseRatio),baseRatio*factor));
 const bloom=!!profile.bloom&&l<(strategy==='smooth'?2:1);
 const shadowInterval=[33,50,83,100][l];
 const decorativeLevel=strategy==='smooth'?l:Math.min(3,l?l+1:0);
 // Auto AA/sharpen run only on an already active bloom pipeline; explicit
 // choices can enable the single extra pass independently.
 const antialias=edge==='on'||(edge==='auto'&&bloom);
 const strength=sharpen==='on'?.24:sharpen==='auto'&&bloom?.12:0;
 return {requestedRatio:requested,baseRatio,ratio,limited:baseRatio<requested-.001,policy:strategy,level:l,bloom,shadowInterval,decorativeLevel,antialias,sharpen:strength,post:bloom||antialias||strength>0};
}


// PERFORMANCE IV: visual-only hysteresis. The rider, silhouette, physics and root
// visibility are not governed by this function.
export function rivalDetailTier(previous,distance,quality='high',action=false){
 if(action)return 0;
 const d=Number.isFinite(distance)?Math.max(0,distance):0;
 const [near,far]=quality==='low'?[28,52]:quality==='mid'?[38,68]:[52,95];
 const p=previous===1||previous===2?previous:0;
 if(p===0)return d>far+6?2:d>near+4?1:0;
 if(p===1)return d<near-4?0:d>far+6?2:1;
 return d<near-4?0:d<far-6?1:2;
}


// PERFORMANCE V: independent lighting budgets; all counts are presentation only.
export function lightingBudget(quality='high',level=0,mobile=false){
 const l=Math.max(0,Math.min(3,Number.isFinite(level)?Math.floor(level):0));
 const q=quality==='low'?0:quality==='mid'?1:2;
 const factor=[1,.8,.65,.5][l];
 return {bloomScale:mobile?.65:.75,pointSlots:q===2?2:1,
  shadowWidth:q===2?[45,40,36,32][l]:[35,32,30,28][l],
  shadowHeight:q===2?[55,50,46,42][l]:[45,42,38,36][l],
  shadowInterval:[33,50,83,100][l],shadowTravel:q===2?3:4,
  boostCount:Math.max(12,Math.round([24,42,60][q]*factor)),
  portalCount:Math.max(36,Math.round([96,168,240][q]*factor)),
  rainFactor:factor};
}
export function scaledBloomSize(width,height,scale){
 const size=v=>Number.isFinite(v)&&v>0?v:1;
 const s=Math.min(1,Math.max(.25,Number.isFinite(scale)?scale:1));
 return [Math.max(32,Math.floor(size(width)*s)),Math.max(32,Math.floor(size(height)*s))];
}
export function shadowRefresh(now,last,travel,profile,forced=false){
 if(forced||!Number.isFinite(last)||now<last)return true;
 return now-last>=profile.shadowInterval||(now-last>=16&&travel>=profile.shadowTravel);
}
// Order is deliberate: near rider boost, nearby gate, nearby police.
// Slots are reused; unused slots must not participate in lighting.
export function pointLightSelection({boost=false,gateDistance=Infinity,sirenDistance=Infinity,gate=false,siren=false}={},slots=2){
 const a=[];
 if(boost)a.push('boost');
 if(gate&&Number.isFinite(gateDistance)&&gateDistance<48)a.push('gate');
 if(siren&&Number.isFinite(sirenDistance)&&sirenDistance<25)a.push('siren');
 return a.slice(0,Math.max(0,Math.min(2,slots)));
}


// PERFORMANCE VI: independent CPU presentation/stream budgets, not physics clocks.
export function cpuWorkBudget(cpuMs=0,callbackBudget=16.67){
 const budget=Number.isFinite(callbackBudget)?Math.max(8,Math.min(33.34,callbackBudget)):16.67;
 const load=Number.isFinite(cpuMs)?Math.max(0,cpuMs)/budget:0;
 const tier=load>=.85?2:load>=.55?1:0;
 return {tier,load,chunkMs:[3,2,1][tier],chunkMax:[4,2,1][tier],hudMs:[50,66,100][tier],labelMs:[33,50,66][tier],sceneryMs:[0,33,50][tier]};
}
export function presentationDue(now,last,interval,force=false){return force||!Number.isFinite(last)||now<last||now-last>=interval;}
// At most one compile variant per preparation render. A failure is a nonfatal
// fallback: the renderer can still compile lazily. Never run during live play.
export function createWarmupQueue(){
 let next=0,count=0,status='idle',attempted=0,ms=0;
 return {
  reset(slots=0,enabled=true){next=attempted=ms=0;count=enabled?Math.max(1,Math.min(3,Math.floor(slots)+1)):0;status=count?'pending':'skipped';},
  step(compile,clock){if(status!=='pending')return true;const start=clock();attempted++;try{compile(next++);if(next>=count)status='complete';}catch{status='fallback';}finally{ms+=Math.max(0,clock()-start);}return status!=='pending';},
  report(){return {status,attempted,variants:count,ms};}
 };
}
export function performanceHint(cpuMs,gpuMs,budgetMs){
 if(!Number.isFinite(budgetMs)||budgetMs<=0)return 'unknown';
 const cpu=Number.isFinite(cpuMs)&&cpuMs>=budgetMs*.75,gpu=Number.isFinite(gpuMs)&&gpuMs>=budgetMs*.75;
 if(cpu&&gpu)return 'mixed';if(cpu)return 'cpu-pressure';if(gpu)return 'gpu-pressure';
 return Number.isFinite(gpuMs)?'within-budget':'gpu-unknown';
}


// PERFORMANCE FINAL: bounded, config-local trend of real rendered frames.
// Resource counts are observations, not memory bytes or proof of a leak.
export function createResourceTrend(limit=120,intervalMs=5000){
 const cap=Math.max(1,Math.min(240,Number.isFinite(limit)?Math.floor(limit):120));
 const period=Number.isFinite(intervalMs)?Math.max(1000,intervalMs):5000;
 const keys=['geometries','textures','chunks','pendingChunks','drawCalls','triangles','renderScale'];
 let first=null,last=null,peaks={},points=[],next=0,total=0;
 return {
  reset(){first=last=null;peaks={};points=[];next=total=0;},
  observe(elapsed,read){
   if(!Number.isFinite(elapsed)||elapsed<0||elapsed<next)return false;
   const raw=read(),point={elapsedMs:elapsed};
   for(const key of keys){const v=raw[key];point[key]=Number.isFinite(v)&&v>=0?v:null;if(point[key]!==null)peaks[key]=Math.max(peaks[key]??0,v);}
   if(!first)first={...point};last=point;points.push(point);if(points.length>cap)points.shift();total++;next=elapsed+period;return true;
  },
  report(){return {intervalMs:period,limit:cap,total,first:first?{...first}:null,last:last?{...last}:null,peaks:{...peaks},points:points.map(p=>({...p})),delta:first&&last?Object.fromEntries(keys.map(k=>[k,first[k]===null||last[k]===null?null:last[k]-first[k]])):null};}
 };
}

// REBIRTH GPU I: fixed, nonoverlapping visual sectors. Never owns collision chunks.
// An incomplete sector stays in its original representation. The adapter owns
// merged resources; release restores originals before any source chunk is evicted.
export function createSectorBatches({step=10,width=3,assemble,release}){
 if(!Number.isFinite(step)||step<=0||!Number.isInteger(width)||width<2||width>4||typeof assemble!=='function'||typeof release!=='function')throw Error('invalid sector adapter');
 const span=step*width,entries=new Map();let built=0,released=0,failed=0,snapshot=null,settled=false,scans=0,fastHits=0;
 const key=z=>Math.floor(z/span)*span;
 function invalidate(z){settled=false;const k=key(z);if(!entries.has(k))return;const e=entries.get(k);entries.delete(k);if(e){release(e);released++;}}
 function clear(){for(const k of [...entries.keys()])invalidate(k);snapshot=null;settled=false;}
 function sync(chunks,budget=1){
  // Stable topology fast path: no sorted key arrays or sector member arrays.
  // Compare references too; equal size/replaced chunk must invalidate old geometry.
  if(settled&&snapshot&&snapshot.size===chunks.size){
   let same=true;for(const [z,o] of chunks)if(snapshot.get(z)!==o||!snapshot.has(z)){same=false;break;}
   if(same){fastHits++;return 0;}
  }
  scans++;
  for(const k of entries.keys())for(let i=0;i<width;i++){const z=k+i*step;if(!chunks.has(z)||(snapshot&&snapshot.get(z)!==chunks.get(z))){invalidate(k);break;}}
  let n=0,pending=false;for(const k of [...new Set([...chunks.keys()].map(key))].sort((a,b)=>a-b)){
   if(entries.has(k))continue;
   const members=Array.from({length:width},(_,i)=>chunks.get(k+i*step));if(members.some(x=>!x))continue;
   if(n>=budget){pending=true;break;}
   const e=assemble(members,k);entries.set(k,e||null);n++;if(e)built++;else failed++;
  }
  snapshot=new Map(chunks);settled=!pending;return n;
 }
 return {sync,invalidate,clear,report(){const active=[...entries.values()].filter(Boolean);return {sectors:active.length,attempted:entries.size,built,released,failed,scans,fastHits,sources:active.reduce((s,e)=>s+e.sources,0),meshes:active.reduce((s,e)=>s+e.meshes,0),avoided:active.reduce((s,e)=>s+e.sources-e.meshes,0)};}};
}

// QA-only temporary pass instrumentation. CPU wall time is inclusive and is
// NOT GPU time. Nested shadow rows are part of their parent scene row.
export function measureRenderCalls(targets,read,clock,run){
 const patches=[],rows=[];
 try{
  for(const {name,target,method='render',nested=false} of targets){
   if(!target||typeof target[method]!=='function')continue;
   const original=target[method],own=Object.hasOwn(target,method);
   const row={name,nested,invocations:0,calls:0,triangles:0,cpuMs:0};rows.push(row);
   target[method]=function(...args){const a=read(),start=clock();try{return original.apply(this,args);}finally{const b=read();row.invocations++;row.calls+=b.calls-a.calls;row.triangles+=b.triangles-a.triangles;row.cpuMs+=Math.max(0,clock()-start);}};
   patches.push({target,method,original,own});
  }
  const value=run();return {value,passes:rows};
 }finally{for(const {target,method,original,own} of patches.reverse()){if(own)target[method]=original;else delete target[method];}}
}
