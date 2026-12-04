// REBIRTH 01: observational baseline. No runtime changes or fixed old-behavior gates.
import * as road from '../src/roadshape.js';
import * as feel from '../src/drive-feel.js';
import * as perf from '../src/performance.js';
function measure(road,feel,perf){
 const ids=['road','rift','jungle','india','tibet','desert','cyber','heaven','lava','alien','candy','ocean','sakura','egypt','moon','giant','tropical','carnival'];
 const round=(n,d=3)=>+n.toFixed(d);
 const check=(v,msg)=>{if(!v)throw Error(msg)};
 const rows=[];
 for(const id of ids)for(const distance of [3000,6000]){
  let ks=[],medium=0,strong=0,bends=0,run=0,sign=0,angle=0,peak=0,error=0,slip={};
  for(const v of [40,60,80])for(const wet of [false,true])slip[`${v}-${wet?'wet':'dry'}`]={native:0,default:0,mismatch:0,cap:0};
  for(let d=0;d<distance;d++){
   const k=road.roadTurn(d,id),a=Math.abs(k);ks.push(a*1000);angle+=a;peak=Math.max(peak,a);medium+=+(a>=.002);strong+=+(a>=.004);
   const next=a>=.002?Math.sign(k):0;if(next!==sign){if(run>=20)bends++;run=0;sign=next;}if(next)run++;
   if(d%100===0){const h=.25,dx=(road.roadCenter(d+h,id)-road.roadCenter(d-h,id))/(2*h),dd=(road.roadCenter(d+h,id)-2*road.roadCenter(d,id)+road.roadCenter(d-h,id))/(h*h);error=Math.max(error,Math.abs(k-dd/(1+dx*dx)**1.5));}
   for(const v of [40,60,80])for(const wet of [false,true]){
    const f=road.curveFeedback(d,v,'main',wet,id),g=road.curveFeedback(d,v,'main',wet),s=slip[`${v}-${wet?'wet':'dry'}`];
    check(Number.isFinite(f.drift)&&Math.abs(f.drift)<=1.25+1e-9&&Math.abs(f.lean)<=.42+1e-9,`bounds ${id}`);
    s.native+=+(Math.abs(f.drift)>1e-9);s.default+=+(Math.abs(g.drift)>1e-9);s.mismatch+=+(Math.abs(f.drift-g.drift)>.1);s.cap+=+(Math.abs(f.drift)>=1.25-1e-9);
   }
  }
  if(run>=20)bends++;
  check(error<1e-6,`curvature derivative ${id}`);
  const timing=perf.summarizeTiming(ks);
  rows.push({id,distance,p95Kx1000:round(timing.p95),peakKx1000:round(peak*1000),moderatePct:round(medium/distance*100,1),strongPct:round(strong/distance*100,1),bends,bendsPerKm:round(bends/(distance/1000),2),absCurvatureIntegral:round(angle),maxDerivativeError:error,slip:Object.fromEntries(Object.entries(slip).map(([key,val])=>[key,Object.fromEntries(Object.entries(val).map(([k,n])=>[k,round(n/distance*100,1)]))]))});
 }
 let steering=[];
 for(const speed of [0,40,60,80])for(const fps of [30,60,120]){
  let response=0,t=0,t90=null;
  for(let i=0;i<fps;i++){const p=perf.frameStepPlan(1/fps);for(let j=0;j<p.count;j++){response=feel.steeringStep(response,1,p.dt,speed);t+=p.dt;if(t90===null&&response>=.9)t90=t;}}
  const p=perf.frameStepPlan(1/fps),neutral=feel.steeringStep(response,0,p.dt,speed),reverse=feel.steeringStep(response,-1,p.dt,speed);
  check(neutral===0&&reverse<0&&reverse>=-1&&Math.abs(response)<=1,"steering bounds/reset");
  steering.push({speed,fps,t90Ms:round(t90*1000,1),gain:round(feel.steeringGain(speed)),neutral,firstReverse:round(reverse),end:round(response,6)});
 }
 for(const speed of [0,40,60,80]){const v=steering.filter(x=>x.speed===speed).map(x=>x.t90Ms);check(Math.max(...v)-Math.min(...v)<=25.1,"rate invariance");}
 const frame=perf.summarizeFrames([16,16,16,16,33,100]);check(frame.p95===100&&frame.p99===100&&frame.over50===1,"frame tail");
 return {schema:1,definition:{distance:'longitudinal d, not arc length',sampleM:1,moderateK:.002,strongK:.004,bendMinM:20,slip:'constant speeds m/s, no vehicle integration; native map vs omitted-id default; mismatch >0.1 m/s',frameFixture:'synthetic, not measured FPS'},rows,steering,frameFixture:frame,qualityProfiles:['low','mid','high'].map(q=>perf.renderProfile(q,true,2))};
}
console.log(JSON.stringify(measure(road,feel,perf),null,2));
console.log('PASS REBIRTH geometry, steering and diagnostic fixture');
