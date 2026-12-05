import {completeMounts,mountProfile} from '../src/vehiclefx.js';
// Release-candidate checks: extracted game functions + CPU-only scenario models.
// They do not execute the full Three.js game or measure device FPS/GPU memory.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {modeRules,completeProgress,achievements} from '../src/session.js';
import {terrainProfile,elevation,grade,airborneStep,TERRAIN_GRAVITY} from '../src/terrain.js';
import {branchAt,roadBounds,roadSurface,constrainRoute,surfaceSpeed} from '../src/routes.js';
import {lateralLift,roadCenter,curveFeedback} from '../src/roadshape.js';
import {landmarkSurface} from '../src/landmarks.js';
import {crossingAhead,gapContact,gapUnsafe} from '../src/crossings.js';
import {frameStepPlan,chunkPlan,drainChunks} from '../src/performance.js';
import {writeSettings,settingsKey} from '../src/quality.js';
const src=fs.readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
const line=name=>src.split('\n').find(l=>l.startsWith('function '+name+'('));
const maps=['road','rift','jungle','india','tibet','desert','cyber','heaven','lava','alien','candy','ocean','sakura','egypt','moon','giant','tropical','carnival'];
const modes=['item','classic','pure','time','free'];
let n=0;function test(name,fn){fn();n++;console.log('PASS '+name);}
// Run the real finish dispatcher on all combinations, with renderer and persistence doubles.
function finishFixture(map,mode){const els=new Map();const $=id=>{if(!els.has(id))els.set(id,{style:{},textContent:''});return els.get(id);};const count={reward:0,ghost:0,persist:0};const c=vm.createContext({secretRun:{tainted:false},onlineRace:null,speedStats:{overtakes:3,near:2,best:2},soloDistance:6000,rules:modeRules(mode),raceType:mode,originalMode:map,finished:false,running:true,paused:false,player:{d:5999,v:75,contacts:0,rescues:0,naturalFlights:3},rivals:[{d:5000}],groundFX:{clear(){}},clearControls(){},boostActive:true,finishRace(){count.reward++;c.finished=true;},finishGhost(){count.ghost++;},markClip(){},flushClips(){},$,raceSeconds:90.25,maxSpeed:75,resultDelay:0,say(){},worldChallengeResult(){},qaMode:false,careerActive:null,progress:{},completeMounts,mountProfile,syncMountBrowser(){}, difficulty:0,completeProgress,save:{cash:100},persist(){count.persist++;},achievements,kills:0});vm.runInContext(line('finishSession'),c);return {c,count};}
const drive=vm.runInNewContext(src.slice(src.indexOf('const REVERSE_MAX='),src.indexOf('function limitPlayerSpeed('))+'\ndriveVelocity');
for(const map of maps)for(const mode of modes)test(`RC matrix ${map}/${mode}: road surface, finite motion, crossing bypass, finish policy`,()=>{
 const profile=terrainProfile(map);const rules=modeRules(mode);let d=0,x=0,v=0,y=0,vy=0,t=0,steps=0;const frames=[1/60,1/30,.10,.012,.075];
 // Deliberately use a simple scripted safe lane, not the real AI or full collision system.
 while(d<6100&&steps<25000){const plan=frameStepPlan(frames[steps%frames.length]);for(let j=0;j<plan.count;j++){
  const dt=plan.dt,oldD=d,oldX=x,oldY=y,g=grade(d,profile),b=roadBounds(map,d),crossing=crossingAhead(map,d);
  const target=crossing?5.5:branchAt(map,d)?.x||0;x=constrainRoute(map,d,x+Math.max(-7*dt,Math.min(7*dt,target-x)));
  const surface=landmarkSurface(map,d,roadSurface(map,d,x));v=surfaceSpeed(drive(v,dt,0,1,false,false,y>0,5,true,g),dt,surface.factor,5,false);
  d+=v*dt;x=constrainRoute(map,d,x);const air=airborneStep(oldD,d,y,vy,dt,TERRAIN_GRAVITY,true,profile);y=air.y;vy=air.vy;
  assert([d,x,v,y,vy,roadCenter(d,map),elevation(d,profile)+lateralLift(map,d,x),curveFeedback(d,v,surface.id,false,map).drift].every(Number.isFinite));assert(v>=0&&v<110&&y>=0&&x>=Math.min(b.min,roadBounds(map,d).min)-1e-8&&x<=Math.max(b.max,roadBounds(map,d).max)+1e-8);
  assert(!gapContact(map,oldD,oldX,oldY,d,x,y),'scripted safe lane crossed unsupported deck');t+=dt;
 }steps++;}
 assert(d>=6100&&t<300,'scripted CPU traversal did not complete');const {c,count}=finishFixture(map,mode);c.finishSession();assert(!c.finished);c.player.d=6000;c.finishSession();c.finishSession();assert.equal(c.finished,rules.finish);assert.equal(count.reward,rules.rivals?1:0);assert.equal(count.ghost,mode==='time'?1:0);assert.equal(count.persist,rules.finish?1:0);if(rules.finish)assert(c.progress.maps.includes(map));
});
// Exercise actual chunk scheduling/eviction, with geometry ownership doubles, over a 100km route.
for(const COUNT of [60,80,100])test(`RC streaming ${COUNT} chunks: 100km forward, reverse, teleport, repeat cleanup`,()=>{
 let created=0,disposed=0;const live=new Set();const c=vm.createContext({secretRun:{tainted:false},onlineRace:null,soloDistance:6000,chunks:new Map(),base:-999,chunkQueue:[],chunkDrained:false,workBudget:{chunkMs:3,chunkMax:4},STEP:10,COUNT,chunkPlan,drainChunks,world:{remove(){}},contactLatch:new Set(),performance:{now:()=>0},createChunk(z){assert(!c.chunks.has(z));const token={geometry:{dispose(){assert(live.delete(token),'double disposal');disposed++;}}};live.add(token);created++;c.chunks.set(z,{traverse(fn){fn(token);}});}});vm.runInContext(line('build')+'\n'+line('releaseMenuChunks'),c);
 const tick=d=>{c.chunkDrained=false;c.build(d);assert(c.chunks.size<=COUNT&&live.size===c.chunks.size);const start=Math.floor(d/10)*10;for(let z=start-100;z<=d+190;z+=10)assert(c.chunks.has(z));};
 for(let d=0;d<=100000;d+=10)tick(d);for(let d=100000;d>=99500;d-=10)tick(d);for(const d of [0,6000,100000,10,0])tick(d);for(let i=0;i<10;i++){c.releaseMenuChunks();assert.equal(live.size,0);assert.equal(c.chunkQueue.length,0);tick(0);}c.releaseMenuChunks();assert.equal(created,disposed);assert.equal(live.size,0);console.log(`  ownership doubles: ${created} created / ${disposed} disposed`);
});
function storageFixture(qaMode){const data=new Map([['roadfury8','original-save'],['rf105records','original-history'],[settingsKey,'{"quality":"high"}']]);let writes=0;const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>{writes++;data.set(k,v);}};const c=vm.createContext({secretRun:{tainted:false},onlineRace:null,soloDistance:6000,qaMode,localStorage,writeSettings,save:{cash:900},history:[],originalMode:'road',player:{d:6000},rivals:[],raceSeconds:80,maxSpeed:80,kills:0,finishGhost(){},markClip(){},flushClips(){}});const persist=src.match(/function persist\(\)\{.*?\}(?=function garage)/)[0];vm.runInContext(line('retain')+'\n'+persist+'\n'+line('saveRecord'),c);return {c,data,writes:()=>writes};}
test('QA writes isolated: progress, history, settings',()=>{const f=storageFixture(true),before=[...f.data];f.c.persist();f.c.saveRecord();f.c.retain({quality:'low'});assert.deepEqual([...f.data],before);assert.equal(f.writes(),0);});
test('normal mode still writes progress, history, settings',()=>{const f=storageFixture(false);f.c.persist();f.c.saveRecord();f.c.retain({quality:'low'});assert.equal(f.writes(),3);assert.equal(JSON.parse(f.data.get('roadfury8')).cash,900);assert.equal(JSON.parse(f.data.get(settingsKey)).quality,'low');});
test('QA mode is initialized before startup persistence',()=>assert(src.indexOf('const qaMode=')<src.indexOf('function persist()')));
test('QA manual clock is isolated from live RAF and uses a fixed 60 Hz step',()=>{assert(src.includes('if(!manual&&qaStepping)return;'));assert(src.includes('qaStepping=true;selectScene(m);reset();'));assert(src.includes('loop(last+1000/60,true);'));assert(src.includes('function returnToMenu(){engineAccess?.stop();mountVoice?.reset();resetDanger();renderPacer.reset();const hadOnline=!!onlineRace;if(hadOnline)stopOnline();qaStepping=false;'));});
test('QA import cannot overwrite real save',()=>assert(fs.readFileSync(new URL('../src/quality-menu.js',import.meta.url),'utf8').includes("get('qa')==='1')throw Error")));
test('menu restores temporary outfit and E synchronizes weapon choice',()=>{assert(line('returnToMenu').includes('if(baseOutfit){setOutfit(baseOutfit);baseOutfit=null;}temporaryOutfit=0;'));assert(src.includes("$('weaponChoice').value=String(weapon);retain({weaponChoice:String(weapon)})"));});
console.log(`${n}/${n} RC checks passed (60 CPU combinations, 3 streaming ownership simulations, QA isolation and integration checks)`);
