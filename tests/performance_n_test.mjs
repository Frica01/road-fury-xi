import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {frameStepPlan,chunkPlan,drainChunks,performanceWindow,summarizeTiming,summarizeFrames,createGpuTimer,createFramePacer,frameLimit,adaptiveState,adaptiveStep,clarityBudget,renderProfile,rivalDetailTier,lightingBudget,scaledBloomSize,shadowRefresh,pointLightSelection,cpuWorkBudget,presentationDue,createWarmupQueue,performanceHint,createResourceTrend} from '../src/performance.js';
const src=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
let n=0;function test(name,fn){fn();n++;console.log('PASS '+name);}
function simulate(fps){let elapsed=0,d=0,steps=0,dropped=0;for(let i=0;i<fps*10;i++){const p=frameStepPlan(1/fps);elapsed+=p.total;dropped+=p.dropped;for(let j=0;j<p.count;j++){d+=75*p.dt;steps++;assert(p.dt<=.025+1e-10);}}return {elapsed,d,steps,dropped};}
for(const fps of [10,15,20,30,60,120])test(`${fps} FPS: 10 wall seconds consume 10 simulation seconds at constant speed`,()=>{const a=simulate(fps);assert(Math.abs(a.elapsed-10)<1e-8);assert(Math.abs(a.d-750)<1e-7);assert.equal(a.dropped,0);});
test('5 FPS and extreme stalls are capped with explicit lost-time accounting',()=>{const a=simulate(5);assert(Math.abs(a.elapsed-6)<1e-8);assert(Math.abs(a.dropped-4)<1e-8);const p=frameStepPlan(5);assert.equal(p.count,5);assert.equal(p.total,.12);assert.equal(p.dropped,4.88);});
test('invalid elapsed and zero do not advance physics',()=>{for(const v of [0,-1,NaN,Infinity])assert.deepEqual(frameStepPlan(v),{count:1,dt:0,total:0,dropped:0});});
test('jittery frames do not drop time below the stall cap',()=>{const frames=[.008,.04,.016,.1,.022,.062,.12];const sum=frames.reduce((a,b)=>a+b,0);assert(Math.abs(frames.reduce((a,b)=>a+frameStepPlan(b).total,0)-sum)<1e-12);});
test('startup prioritizes all collision region and 190m ahead',()=>{const p=chunkPlan(new Map(),0,10,100);assert.equal(p.start,-100);assert.equal(p.end,900);assert.equal(p.critical.length,30);assert.equal(p.pending.length,70);assert.equal(p.critical.at(-1),190);assert.equal(p.pending[0],200);assert.equal(p.evict.length,0);});
test('stream plan preserves existing chunks, supports forward/reverse/teleport and all quality tiers',()=>{for(const count of [60,80,100])for(const d of [0,9.9,10,700,6000,100000]){const old=new Map(Array.from({length:count},(_,i)=>[-100+10*i,{}]));const p=chunkPlan(old,d,10,count);const next=new Set([...old.keys()].filter(z=>!p.evict.includes(z)));for(const z of [...p.critical,...p.pending]){assert(!next.has(z));next.add(z);}assert.equal(next.size,count);assert.equal(Math.min(...next),p.start);assert.equal(Math.max(...next),p.end-10);}});
test('distant generation observes budget, progresses even for slow chunks, maximum four per drain',()=>{let t=0,q=[1,2,3,4,5,6],out=[];assert.equal(drainChunks(q,z=>{out.push(z);t+=5},()=>t),1);assert.deepEqual(out,[1]);assert.equal(drainChunks(q,z=>out.push(z),()=>t),4);assert.deepEqual(q,[6]);});
const buildCode=src.split('\n').find(l=>l.startsWith('function build(d)'));
test('actual build only drains distant queue once per rendered frame but ensures collision area on teleport',()=>{let disposed=0;const c=vm.createContext({chunks:new Map(),base:-999,chunkQueue:[],chunkDrained:false,workBudget:{chunkMs:3,chunkMax:4},STEP:10,COUNT:100,chunkPlan,drainChunks,world:{remove(){}},contactLatch:new Set(),performance:{now:()=>0},createChunk(z){c.chunks.set(z,{traverse(fn){fn({geometry:{dispose(){disposed++}}});}});}});vm.runInContext(buildCode,c);c.build(0);assert.equal(c.chunks.size,34);c.build(0);assert.equal(c.chunks.size,34);c.chunkDrained=false;c.build(0);assert.equal(c.chunks.size,38);c.build(700);assert(c.chunks.has(670)&&c.chunks.has(890));assert(disposed>0);assert.equal(c.base,600);c.chunks.clear();c.base=-999;c.chunkDrained=false;c.build(0);assert(c.chunks.has(0)&&!c.chunks.has(700));});
const batchCode=src.split('\n').find(l=>l.startsWith('function batchStatic('));
function batchFixture(){let cloned=0,disposed=0,merged=0;class Geometry{constructor(){this.index={};this.drawRange={start:0,count:Infinity};this.morphAttributes={};this.attributes={position:{itemSize:3,normalized:false,array:new Float32Array(9)}};}clone(){cloned++;return new Geometry()}applyMatrix4(m){this.matrix=m;return this;}dispose(){disposed++;}}class Mesh{constructor(g,m){Object.assign(this,{geometry:g,material:m,isMesh:true,castShadow:true,receiveShadow:true,renderOrder:0,visible:true,layers:{mask:1},frustumCulled:true,userData:{groundStrip:true},matrix:{}})}updateMatrix(){this.matrix.updated=true;}}const m={uuid:'mat'},make=()=>new Mesh(new Geometry(),m);const a=make(),b=make(),c=make(),d=make(),e=make();c.castShadow=false;d.material={uuid:'transparent',transparent:true};e.userData={obstacle:true};const parent={children:[a,b,c,d,e],remove(o){this.children=this.children.filter(x=>x!==o)},add(o){this.children.push(o)}};const perfStats={batchedMeshes:0};const ctx=vm.createContext({THREE:{Mesh},perfStats,mergeGeometries(gs){merged++;assert(gs.every(g=>g.matrix.updated));return new Geometry()}});vm.runInContext(batchCode,ctx);return {ctx,parent,a,b,c,d,e,perfStats,counts:()=>({cloned,disposed,merged})};}
test('actual static batch merges matching marked geometry and preserves excluded obstacles, transparency and shadows',()=>{const f=batchFixture();f.ctx.batchStatic(f.parent,o=>o.userData.groundStrip===true);assert.equal(f.parent.children.length,4);assert(f.parent.children.includes(f.c)&&f.parent.children.includes(f.d)&&f.parent.children.includes(f.e));assert.equal(f.perfStats.batchedMeshes,1);assert.deepEqual(f.counts(),{cloned:2,disposed:4,merged:1});assert(f.parent.children.at(-1).userData.groundStrip);});
test('failed geometry merge leaves originals intact',()=>{const f=batchFixture();f.ctx.mergeGeometries=()=>{throw Error('incompatible')};f.ctx.batchStatic(f.parent,o=>o.userData.groundStrip);assert.equal(f.parent.children.length,5);assert.equal(f.perfStats.batchedMeshes,0);assert.equal(f.counts().disposed,2);});
test('actual loop decouples bounded substeps from single render and exposes CPU/stream metrics',()=>{for(const t of ['const plan=frameStepPlan(elapsed)','const activeFrame=running&&!paused&&!finished&&!document.hidden&&!wasCounting','for(let sub=0;sub<stepPlan.count;sub++)','if(activeFrame&&!finished&&dt>0&&!onlineRace?.done)','worldUpdate(now,activeFrame&&!finished&&!onlineRace?.done?dt:0);}if(onlineRace)onlineFrame(now,plan.total);perfStats.simulationMs','if(!manual&&document.hidden){last=now;return;}','roadsideVolumes(p);perfStats.chunkMs','if(r.root.visible)syncTrafficPose(r)','performance:{...perfStats,pendingChunks:chunkQueue.length}','const visualStart=performance.now();portalWork();if(running&&!onlineRace&&rules.rivals)updateFunRivalLOD();','perfStats.submitMs=performance.now()-submitStart','batchStatic(r.root,()=>true)'])assert(src.includes(t),t);});
console.log(`${n}/${n} performance N checks passed (numeric simulation, actual extracted scheduling/batching with doubles, integration contracts)`);


test('PERFORMANCE I bounded window, percentiles, 1% low and empty fallback',()=>{const w=performanceWindow(3);for(const v of [1,2,3,4,NaN,-1])w.push(v);assert.deepEqual(w.values().sort((a,b)=>a-b),[2,3,4]);assert.equal(w.count,3);w.clear();assert.equal(summarizeTiming(w.values()).mean,null);const a=Array(99).fill(1000/60).concat(100),f=summarizeFrames(a);assert.equal(f.count,100);assert.equal(f.low1,10);assert.equal(f.p99,1000/60);assert.equal(f.max,100);assert.equal(f.over50,1);assert.equal(f.over16_7,1);assert.equal(f.over33_3,1);assert.equal(summarizeFrames([0,NaN]).fps,null);});
function timerFixture(supported=true){let available=false,disjoint=false,lost=false,reads=0,deleted=0,created=0,ended=0;const ext={TIME_ELAPSED_EXT:1,GPU_DISJOINT_EXT:2};const gl={QUERY_RESULT_AVAILABLE:3,QUERY_RESULT:4,isContextLost:()=>lost,getExtension:()=>supported?ext:null,createQuery(){return {id:++created}},beginQuery(){},endQuery(){ended++},deleteQuery(){deleted++},getParameter(){return disjoint},getQueryParameter(q,p){if(p===3)return available;reads++;assert(available);return 8e6;}};return {timer:createGpuTimer(gl),setAvailable:v=>available=v,setDisjoint:v=>disjoint=v,setLost:v=>lost=v,counts:()=>({reads,deleted,created,ended})};}
test('GPU timing polls availability, limits outstanding query, converts ns and clears on disjoint',()=>{const f=timerFixture(),t=f.timer;assert(t.begin(0));t.end();assert(!t.begin(300));assert.equal(f.counts().reads,0);assert.equal(f.counts().created,1);f.setAvailable(true);assert(t.begin(301));assert.equal(t.report().latestMs,8);t.end();f.setDisjoint(true);assert(!t.begin(600));assert.equal(t.report().latestMs,null);assert.equal(t.report().timing.count,0);assert.equal(t.report().disjoints,1);assert.equal(f.counts().deleted,2);f.setDisjoint(false);assert(t.begin(900));t.end();t.cancel();assert(!t.report().pending);assert.equal(f.counts().deleted,3);});
test('unsupported/context loss GPU fallback never invents measurements or blocks',()=>{const f=timerFixture(false);assert(!f.timer.begin(0));assert.equal(f.timer.report().status,'unsupported');assert.equal(f.timer.report().latestMs,null);const a=timerFixture();assert(a.timer.begin(0));a.timer.end();a.setLost(true);assert(!a.timer.begin(500));assert.equal(a.timer.report().status,'unavailable');assert.equal(a.timer.report().latestMs,null);assert(!a.timer.report().pending);});


test('PERFORMANCE II independent pacing at 30/60/90/120/144Hz without changing simulation time',()=>{
 for(const hz of [30,60,90,120,144])for(const cap of ['auto','30','60','90','120']){
  const pacer=createFramePacer();let d=0,draws=0;
  for(let i=0;i<hz*10;i++){const p=frameStepPlan(1/hz);for(let j=0;j<p.count;j++)d+=75*p.dt;if(pacer.step(i*1000/hz,cap,true).draw)draws++;}
  const expected=10*Math.min(hz,cap==='auto'?hz:Number(cap));
  assert(Math.abs(draws-expected)<=2,{hz,cap,draws,expected});assert(Math.abs(d-750)<1e-7);assert.equal(pacer.report().callbacks,hz*10);assert.equal(pacer.report().draws+pacer.report().skips,hz*10);
 }
});
test('pacing resets across menu, resume, hidden, changed targets, and never bursts after stalls',()=>{
 const p=createFramePacer();assert(p.step(0,'30').draw);assert(!p.step(16,'30').draw);assert(p.step(3000,'30').draw);assert(!p.step(3001,'30').draw);assert(p.step(3010,'60').draw);assert.equal(p.step(3020,'60',false).intervalMs,null);assert(p.step(3021,'60',true).draw);assert(!p.step(5000,'60',true,false,true).draw);assert.equal(p.step(6000,'60').intervalMs,null);assert.equal(frameLimit('garbage'),'auto');
});
test('intentional 30fps and display-limited 120fps do not trigger resolution downgrade; sustained pressure does',()=>{
 for(const [hz,cap] of [[60,'30'],[60,'120'],[120,'90']]){
  const p=createFramePacer(),s=adaptiveState();for(let i=0;i<hz*10;i++){const f=p.step(i*1000/hz,cap);if(f.draw&&f.intervalMs!==null)adaptiveStep(s,f.intervalMs,f.budgetMs);}assert.equal(s.level,0);
 }
 const p=createFramePacer(),s=adaptiveState();for(let i=0;i<120;i++)p.step(i*1000/60,'60');for(let i=0;i<180;i++){const f=p.step(2000+i*40,'60');if(f.draw&&f.intervalMs!==null)adaptiveStep(s,f.intervalMs,f.budgetMs);}assert(s.level>=1);
});
test('game render cap is applied only after simulation and online tick',()=>{const i=src.indexOf("const pacing=manual?null:renderPacer.step");assert(i>src.indexOf('if(onlineRace)onlineFrame(now,plan.total)'));assert(i>src.indexOf('for(let sub=0;sub<stepPlan.count;sub++)'));assert(src.includes("if(pacing?.draw&&!(roadViewport.handheld&&!running&&$('wardrobe').open)){for(const r of rivals)if(r.root.visible)updateRivalDetail"));assert(src.includes('adaptFrame(pacing.intervalMs'));});


test('PERFORMANCE III clarity-first drops bloom and decorations before resolution; fixed retains ratio',()=>{
 const p=renderProfile('high',false,2),b=l=>clarityBudget(p,{level:l,resolution:'1.5'});
 assert.equal(b(0).ratio,1.5);assert(b(0).bloom&&b(0).post&&b(0).antialias);
 assert.equal(b(1).ratio,1.5);assert(!b(1).bloom&&b(1).decorativeLevel>=2&&b(1).shadowInterval>b(0).shadowInterval);
 assert.equal(b(2).ratio,1.5);assert(b(3).ratio<1.5);
 assert.equal(clarityBudget(p,{level:3,resolution:'1.5',policy:'fixed'}).ratio,1.5);
 assert(clarityBudget(p,{level:1,resolution:'1.5',policy:'smooth'}).ratio<1.5);
});
test('resolution and optional post obey independent settings, device bounds and direct low-quality path',()=>{
 const p=renderProfile('low',true,3);
 assert(!clarityBudget(p).post);
 const b=clarityBudget(p,{resolution:'2',mobile:true,width:1920,height:1080,maxDimension:2048});
 assert(b.limited&&b.ratio*1920<=2048+1e-8&&b.ratio*b.ratio*1920*1080<=3700000+1e-8);
 for(const resolution of ['auto','0.75','1','1.25','1.5','2','bad'])for(const level of [0,1,2,3]){
  const v=clarityBudget(p,{resolution,level,width:640,height:360,edge:'on',sharpen:'on'});assert(v.ratio>0&&v.ratio<=2&&v.post&&v.antialias&&v.sharpen===.24);
 }
 const no=clarityBudget(renderProfile('high',false,2),{edge:'off',sharpen:'off',level:1});assert(!no.post);
});


test('PERFORMANCE IV rival detail hysteresis keeps near/action detail and never mutates physics',()=>{
 for(const [q,n,f] of [['low',28,52],['mid',38,68],['high',52,95]]){
  assert.equal(rivalDetailTier(0,n+3,q),0);assert.equal(rivalDetailTier(0,n+5,q),1);
  assert.equal(rivalDetailTier(1,n-3,q),1);assert.equal(rivalDetailTier(1,n-5,q),0);
  assert.equal(rivalDetailTier(1,f+7,q),2);assert.equal(rivalDetailTier(2,f-5,q),2);assert.equal(rivalDetailTier(2,f-7,q),1);
  assert.equal(rivalDetailTier(2,0,q),0);assert.equal(rivalDetailTier(2,1000,q,true),0);
 }assert.equal(rivalDetailTier(2,NaN),0);
});
test('static batch can merge matching nonindexed scenery but excludes instances and preserves collision marks',()=>{
 const f=batchFixture();f.a.geometry.index=null;f.b.geometry.index=null;f.c.isInstancedMesh=true;
 f.ctx.batchStatic(f.parent,o=>o.userData.groundStrip===true);
 assert.equal(f.perfStats.batchedMeshes,1);assert(f.parent.children.includes(f.c)&&f.parent.children.includes(f.e));
});


test('PERFORMANCE V bloom independent dimensions and bounded lighting budgets',()=>{
 assert.deepEqual(scaledBloomSize(1920,1080,.75),[1440,810]);assert.deepEqual(scaledBloomSize(1920,1080,.65),[1248,702]);
 for(const q of ['low','mid','high'])for(const mobile of [true,false]){const base=lightingBudget(q,0,mobile);for(let l=0;l<=3;l++){const b=lightingBudget(q,l,mobile);assert(b.boostCount<=base.boostCount&&b.portalCount<=base.portalCount&&b.rainFactor<=1);assert(b.shadowWidth<=base.shadowWidth&&b.shadowHeight<=base.shadowHeight&&b.shadowInterval>=base.shadowInterval);assert.equal(b.pointSlots,q==='high'?2:1);assert.equal(b.bloomScale,mobile?.65:.75);}}
 const p=lightingBudget('high',3);assert(shadowRefresh(0,-Infinity,0,p));assert(!shadowRefresh(10,0,100,p));assert(shadowRefresh(20,0,4,p));assert(shadowRefresh(100,0,0,p));assert(shadowRefresh(1,0,0,p,true));
});
test('point lighting slots prioritize close active sources and never exceed capacity',()=>{
 const all={boost:true,gate:true,gateDistance:20,siren:true,sirenDistance:10};
 assert.deepEqual(pointLightSelection(all,2),['boost','gate']);assert.deepEqual(pointLightSelection(all,1),['boost']);
 assert.deepEqual(pointLightSelection({...all,boost:false,gateDistance:60},2),['siren']);assert.deepEqual(pointLightSelection({gate:true,gateDistance:NaN}),[]);assert.deepEqual(pointLightSelection(all,0),[]);
});


test('PERFORMANCE VI CPU budget trims only optional work, keeps distant queue progressing',()=>{const normal=cpuWorkBudget(2),busy=cpuWorkBudget(12),heavy=cpuWorkBudget(25);assert.deepEqual([normal.tier,busy.tier,heavy.tier],[0,1,2]);assert.deepEqual([normal.chunkMax,busy.chunkMax,heavy.chunkMax],[4,2,1]);assert(heavy.hudMs>normal.hudMs&&heavy.labelMs>normal.labelMs);assert(presentationDue(10,0,50,true));assert(!presentationDue(49,0,50));assert(presentationDue(50,0,50));assert(presentationDue(0,50,100));assert.equal(performanceHint(14,null,16.67),'cpu-pressure');assert.equal(performanceHint(4,15,16.67),'gpu-pressure');assert.equal(performanceHint(15,15,16.67),'mixed');assert.equal(performanceHint(4,null,16.67),'gpu-unknown');});
test('warmup processes one variant per preparation frame and fails open',()=>{const w=createWarmupQueue(),seen=[];w.reset(2);assert(!w.step(n=>seen.push(n),()=>0));assert(!w.step(n=>seen.push(n),()=>0));assert(w.step(n=>seen.push(n),()=>0));assert.deepEqual(seen,[0,1,2]);assert.equal(w.report().status,'complete');w.reset(2);assert(w.step(()=>{throw Error('compile')},()=>0));assert.equal(w.report().status,'fallback');w.reset(2,false);assert(w.step(()=>assert.fail(),()=>0));assert.equal(w.report().status,'skipped');});

const {labProfile,probeWebGPU}=await import('../src/gpu-lab.js');
test('PERFORMANCE VII bounded profiles and secure fallback',()=>{const l=labProfile('light'),h=labProfile('heavy');assert.equal(l.grid**2,1024);assert.equal(h.grid**2,4096);assert.equal(l.samples,16);assert.deepEqual(labProfile('invalid'),l);assert.deepEqual(labProfile('toString'),l);l.grid=999;assert.equal(labProfile('light').grid,32);});
const labCases=[
 [{secure:false,gpu:null},'insecure-context'],
 [{secure:true,gpu:null},'unsupported'],
 [{secure:true,gpu:{requestAdapter:async()=>null}},'no-adapter'],
 [{secure:true,gpu:{requestAdapter:async()=>{throw Error('denied')}}},'adapter-failed'],
 [{secure:true,gpu:{requestAdapter:async()=>({features:new Set(['timestamp-query'])})}},'adapter-ready']
];
for(const [opts,status] of labCases){const result=await probeWebGPU(opts);test('GPU adapter probe '+status,()=>assert.equal(result.status,status));}
const cancelLab=new AbortController();cancelLab.abort();const cancelled=await probeWebGPU({secure:true,gpu:{requestAdapter:()=>assert.fail('cancelled must not request')},signal:cancelLab.signal});test('GPU probe cancelled before request',()=>assert.equal(cancelled.status,'cancelled'));
test('GPU lab lazy path leaves primary Three.js renderer intact',()=>{assert(src.includes("await import('./gpu-lab.js')"));assert(src.includes("if(!running&&($('gpuLabDialog').open||gpuLabController)){soundtrack?.stop(true);mountVoice?.stop();renderPacer.reset();suspendPerformanceCapture();last=now;return;}"));assert(src.includes('new THREE.WebGLRenderer'));});


test('PERFORMANCE FINAL resource trend keeps bounded snapshots, initial baseline and peaks',()=>{
 const t=createResourceTrend(3,1000);let calls=0;
 const read=()=>({geometries:++calls,textures:8,chunks:60,pendingChunks:0,drawCalls:10,triangles:20,renderScale:1});
 assert(t.observe(0,read));assert(!t.observe(999,read));for(let i=1;i<=4;i++)assert(t.observe(i*1000,read));
 const r=t.report();assert.equal(calls,5);assert.equal(r.total,5);assert.equal(r.points.length,3);assert.equal(r.first.geometries,1);assert.equal(r.points[0].elapsedMs,2000);assert.equal(r.last.geometries,5);assert.equal(r.delta.geometries,4);assert.equal(r.peaks.geometries,5);
 r.points[0].geometries=99;assert.equal(t.report().points[0].geometries,3);
 t.reset();assert.equal(t.report().total,0);assert.equal(t.report().first,null);assert.equal(t.report().delta,null);
 assert(t.observe(0,()=>({geometries:NaN,textures:-1})));assert.equal(t.report().first.geometries,null);assert.equal(t.report().delta.textures,null);
});
