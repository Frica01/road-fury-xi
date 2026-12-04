import * as api from '../src/drive-feel.js';
import * as routes from '../src/routes.js';
import * as road from '../src/roadshape.js';
import * as terrain from '../src/terrain.js';
import * as cross from '../src/crossings.js';
import * as lm from '../src/landmarks.js';
import * as mount from '../src/vehiclefx.js';
import * as race from '../src/online-race.js';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
const motor=new Function(src.slice(src.indexOf('const REVERSE_MAX='),src.indexOf('function limitPlayerSpeed'))+';return {driveVelocity,steerRate};')();
function makePhysics(routes,road,terrain,cross,lm,mount,race,motor){
 const lift=(m,d,x)=>road.lateralLift(m,d,x,true),elev=(m,d,x,p)=>terrain.elevation(d,p)+lift(m,d,x),grade=(m,d,x,p)=>terrain.grade(d,p)+(lift(m,d+.25,x)-lift(m,d-.25,x))/.5,curvature=(m,d,x,p)=>terrain.curvature(d,p)+(lift(m,d+.25,x)-2*lift(m,d,x)+lift(m,d-.25,x))/.0625;
 return {mount:mount.mountBalance,profile:m=>terrain.terrainProfile(m,true),surface:(m,d,x)=>lm.landmarkSurface(m,d,routes.roadSurface(m,d,x)),grade,curve:(m,d)=>road.roadTurn(d,m,true),feedback:(m,d,v,s,w)=>road.curveFeedback(d,v,s,w||lm.landmarkAt(m,d)?.kind==='ford',m,true),crossing:cross.crossingAhead,gap:cross.gapContact,bounds:routes.roadBounds,flight:(m,d0,d1,y,vy,dt,p,x0,x1,allow)=>{const v=(d1-d0)/dt;return terrain.airborneStep(d0,d1,y,vy,dt,terrain.TERRAIN_GRAVITY,allow,p,{dy:elev(m,d1,x1,p)-elev(m,d0,x0,p),tangent:grade(m,d0,x0,p)*v,endTangent:grade(m,d1,x1,p)*v,grade:grade(m,d0,x0,p),curvature:curvature(m,d0,x0,p)});},velocity:motor.driveVelocity,steerRate:motor.steerRate,surfaceSpeed:routes.surfaceSpeed,nitro:mount.mountNitroStep,minNitro:race.MIN_BOOST_NITRO};
}
function runLab(api,p){
 const rows=[],check=(v,m)=>{if(!v)throw Error(m)};
 for(const map of ['road','jungle','cyber'])for(const seed of [17,71])for(const style of ['steady','technical','aggressive'])for(const wet of [false,true])for(const difficulty of [0,1,2]){
  const opts={map,seed,style,wet,difficulty},r=api.driftLabRun(p,opts);check(r.reward===0&&r.maxSlip<=1.45&&r.nitro>=0&&r.nitro<=100,"bounds");rows.push(r);
 }
 const sample={map:'road',seed:17,style:'technical',difficulty:1,wet:false,distance:3000,record:true};const rec=api.driftLabRun(p,sample);const {trace,...plain}=rec;const replay=api.driftLabRun(p,{...sample,record:false,replay:trace});check(JSON.stringify(plain)===JSON.stringify(replay),"exact replay");check(JSON.stringify(plain)===JSON.stringify(api.driftLabRun(p,{...sample,record:false})),"seed reproducibility");
 const long=['road','jungle','cyber'].map(map=>api.driftLabRun(p,{map,seed:71,style:'technical',difficulty:1,distance:6000}));
 const mounts=['sport','cruiser','owl','shuttle'].map(mount=>api.driftLabRun(p,{map:'jungle',seed:17,style:'technical',difficulty:1,mount}));
 return {rows,long,mounts,replay:{steps:trace.length,result:plain,exact:true}};
}
function negativeTests(api,p){
 const check=(v,m)=>{if(!v)throw Error(m)};
 const straight=Array.from({length:10800},()=>[0,1,0,0]);
 const center=['road','jungle'].map(map=>api.driftLabRun(p,{map,seed:17,replay:straight}));
 check(center.every(r=>r.gaps>0&&r.rescues===r.gaps&&r.reward===0),"forced unsupported deck");
 const collision=api.driftLabRun(p,{map:'cyber',seed:71,replay:straight});check(collision.contacts>0,"straight careless driver must encounter moving obstacle proxy");
 const neutral=api.driftLabRun(p,{map:'road',seed:17,replay:[]});check(!neutral.completed&&neutral.endD===0&&neutral.reward===0,"neutral driver cannot finish");
 let invalid=false;try{api.driftLabRun(p,{map:'road',seed:17,replay:[[NaN,1,0,0]]});}catch{invalid=true;}check(invalid,"invalid input rejected");
 return {center,collision,neutral,invalid};
}
function summarizeDifficulty(rows){return [0,1,2].map(d=>{const a=rows.filter(r=>r.difficulty===d);return {difficulty:d,n:a.length,completed:a.filter(r=>r.completed).length,mean:+(a.reduce((s,r)=>s+r.seconds,0)/a.length).toFixed(2),contacts:a.reduce((s,r)=>s+r.contacts,0),gaps:a.reduce((s,r)=>s+r.gaps,0)};});}
const physics=makePhysics(routes,road,terrain,cross,lm,mount,race,motor);
const data=runLab(api,physics),negative=negativeTests(api,physics),difficulty=summarizeDifficulty(data.rows);
if(!data.rows.every(x=>x.completed)||!data.long.every(x=>x.completed)||!data.mounts.every(x=>x.completed)||!(difficulty[0].mean>difficulty[1].mean&&difficulty[1].mean>difficulty[2].mean))throw Error('completion or difficulty gate');
console.log(JSON.stringify({negative,difficulty}));
console.log(JSON.stringify(data));
console.log('PASS REBIRTH DRIFT III deterministic shared-kernel comparison and input replay');
