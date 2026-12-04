import * as r from '../src/roadshape.js';
import * as routes from '../src/routes.js';
import * as cross from '../src/crossings.js';
import * as terrain from '../src/terrain.js';
import * as lm from '../src/landmarks.js';
import * as feel from '../src/drive-feel.js';
import * as perf from '../src/performance.js';
import {readFileSync} from 'node:fs';
function runChecks(r,routes,cross,terrain,lm,feel,perf,baseline){
 const check=(c,m)=>{if(!c)throw Error(m)},near=(a,b,t=1e-8)=>Math.abs(a-b)<=t,ids=['road','jungle','cyber'];let checks=0,rows=[],gaps=[],sim=[];
 for(const id of baseline.rows.filter(x=>x.distance===6000).map(x=>x.id)){
  for(const mode of ['free','item','classic','pure','time','survival'])for(const qa of [false,true])for(const requested of [false,true])for(const online of [false,true]){
   check(r.rebirthLayout(id,mode,qa,requested,online)===(ids.includes(id)&&mode==='free'&&qa&&requested&&!online),"activation "+id);checks++;
  }
  if(!ids.includes(id))for(let d=0;d<6000;d+=13)check(r.roadCenter(d,id,true)===r.roadCenter(d,id)&&r.roadTurn(d,id,true)===r.roadTurn(d,id),"nonmarker changed");
 }
 for(const id of ids)for(const distance of [3000,6000]){
  let sign=0,run=0,n=0,peak=0,maxSlope=0,error=0,meshError=0,medium=0,strong=0,ks=[];
  for(let d=0;d<distance;d++){
   const k=r.roadTurn(d,id,true),a=Math.abs(k);ks.push(a*1000);peak=Math.max(peak,a);medium+=+(a>=.002);strong+=+(a>=.004);
   let next=a>=.002?Math.sign(k):0;if(next!==sign){if(run>=20)n++;run=0;sign=next}if(next)run++;
   const h=.25,x=r.roadCenter(d,id,true),dx=(r.roadCenter(d+h,id,true)-r.roadCenter(d-h,id,true))/(2*h),dd=(r.roadCenter(d+h,id,true)-2*x+r.roadCenter(d-h,id,true))/(h*h);
   error=Math.max(error,Math.abs(k-dd/(1+dx*dx)**1.5));maxSlope=Math.max(maxSlope,Math.abs(dx));
   const z=Math.floor(d/2.5)*2.5,frac=(d-z)/2.5;meshError=Math.max(meshError,Math.abs(x-(r.roadCenter(z,id,true)*(1-frac)+r.roadCenter(z+2.5,id,true)*frac)));
   for(const v of [40,60,80])for(const wet of [false,true]){const f=r.curveFeedback(d,v,'main',wet,id,true);check(Number.isFinite(f.drift)&&Math.abs(f.drift)<=1.25&&f.drift*k<=1e-9&&Math.abs(f.lean)<=.42&&near(f.bank,r.bank(d,id,true)),"feedback");checks++;}
   const branch=routes.branchAt(id,d),bounds=routes.roadBounds(id,d);if(branch){check(branch.x-branch.half>=bounds.min&&branch.x+branch.half<=bounds.max,"branch clearance");check(Number.isFinite(r.lateralLift(id,d,branch.x,true)),"branch elevation");}
   check(near(r.lateralLift(id,d,0,true),0)&&Math.abs(r.bank(d,id,true))<=.09,"bank/center");
  }
  if(run>=20)n++;const before=baseline.rows.find(x=>x.id===id&&x.distance===distance);
  check(n/before.bends>=1.25&&n/before.bends<=1.5,"density "+id+" "+distance+" "+n+"/"+before.bends);
  check(peak<=before.peakKx1000/1000*1.18&&maxSlope<=.55&&error<1e-6&&meshError<.02,"smoothness "+id);
  rows.push({id,distance,before:before.bends,after:n,increasePct:+((n/before.bends-1)*100).toFixed(1),peakKx1000:+(peak*1000).toFixed(3),p95Kx1000:+perf.summarizeTiming(ks).p95.toFixed(3),moderatePct:+(medium/distance*100).toFixed(1),strongPct:+(strong/distance*100).toFixed(1),maxSlope:+maxSlope.toFixed(3),maxDerivativeError:error,maxMeshCenterErrorM:meshError});
 }
 for(const id of ids){
  for(const g of cross.crossings(id)){
   for(const side of [-1,1]){
    const x=side*5.5;check(!cross.gapUnsafe(id,g.start+5,x)&&!cross.gapContact(id,g.start-2,x,0,g.end+2,x,0),"gap side");check(routes.roadSurface(id,g.start+5,x).id==='main',"gap lane");
    const a=feel.dangerAlert({d:g.start-300,x:0,v:80},[{id:'bridge',name:'gap',d:g.start,x:0,half:g.half,always:true,directional:true}]);check(a?.seconds===3.75&&a.level==='caution',"warning");
    gaps.push({id,side,x,warningSeconds:a.seconds});
   }
   check(!!cross.gapContact(id,g.start-1,0,0,g.end+1,0,0),"center gap contact");check(!cross.gapContact(id,g.start-1,0,1,g.end+1,0,1),"jump clearance");
  }
  const p=terrain.terrainProfile(id,true);for(const [d,w] of p.flightHills){check(terrain.flightZone(p,d),"flight zone");for(const z of [d-w,d,d+w])check(Number.isFinite(terrain.elevation(z,p)+r.lateralLift(id,z,5,true)),"flight surface");}
  for(const l of lm.landmarks(id)){for(const d of [l.start,l.start+1,l.end-1])check(lm.landmarkAt(id,d)?.kind===l.kind&&Number.isFinite(r.roadCenter(d,id,true)),"landmark");}
  for(const pad of feel.racePads(id,'free',6000)){check(Math.abs(pad.x)+pad.half<=7,"pad fit");}
  for(const v of [60,80])for(const wet of [false,true]){
   let ends=[];for(const fps of [30,60,120]){let x=0,response=0;const steps=fps*5;for(let i=0;i<steps;i++){const p=perf.frameStepPlan(1/fps);for(let j=0;j<p.count;j++){const t=i/fps+j*p.dt,d=100+v*t,cmd=Math.sign(r.roadTurn(d,id,true))*.16;response=feel.steeringStep(response,cmd,p.dt,v);const drift=r.curveFeedback(d,v,'main',wet,id,true).drift;x+=(response*feel.steeringGain(v)*Math.min(7.8,2+v*.085)+drift)*p.dt;check(Number.isFinite(x),"finite trace");}}ends.push(x);}
   check(Math.max(...ends)-Math.min(...ends)<.3,"trace delta "+id);sim.push({id,v,wet,endX:ends.map(x=>+x.toFixed(3)),spreadM:+(Math.max(...ends)-Math.min(...ends)).toFixed(3)});
  }
 }
 return {checks,rows,gaps,sim};
}
const data=runChecks(r,routes,cross,terrain,lm,feel,perf,JSON.parse(readFileSync(new URL('../docs/rebirth/baseline-01.json',import.meta.url),'utf8')));
console.log(JSON.stringify(data,null,2));
console.log('PASS REBIRTH DRIFT I geometry, activation, clearance proxies and fixed-step trace');
