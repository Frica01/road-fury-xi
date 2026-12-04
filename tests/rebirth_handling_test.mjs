import * as api from '../src/drive-feel.js';
import * as road from '../src/roadshape.js';
import * as perf from '../src/performance.js';
import * as tire from '../src/landmarks.js';
import * as ground from '../src/groundfx.js';
function checkDrift(api,road,perf,tire,ground){
 const check=(x,m)=>{if(!x)throw Error(m)},round=x=>+x.toFixed(4),rows=[],series=[],s=api.driftState();let assertions=0;
 // Fixed bend samples use real experimental curve, equal input timeline at all rates.
 for(const id of ['road','jungle','cyber']){
  let d=0;for(let i=40;i<360;i++)if(Math.abs(road.roadTurn(i,id,true))>Math.abs(road.roadTurn(d,id,true)))d=i;
  for(const speed of [20,40,60,80])for(const wet of [false,true])for(const boost of [false,true]){
   const curve=road.curveFeedback(d,speed,'main',wet,id,true),turn=-Math.sign(curve.drift)||1,ends=[];
   for(const fps of [30,60,120]){
    const state=api.driftState();let x=0,peak=0,entry=0,afterCounter=0;const phases=new Set();
    for(let i=0;i<fps*3;i++){
     const p=perf.frameStepPlan(1/fps),input=i<fps?.65*turn:i<fps*1.4?-.65*turn:0;
     for(let j=0;j<p.count;j++){api.driftStep(state,p.dt,{input,speed,curve,boost});x+=state.slip*p.dt;peak=Math.max(peak,Math.abs(state.slip));phases.add(state.phase);const vis=api.driftVisual(state),dry=ground.groundEffect('main',wet,speed,false,0),fx=api.driftGroundPlan(dry,state),audio=api.driftTireMix(tire.tireMix({id:'main'},wet,speed,false,true),state,true);check(Math.abs(state.slip)<=1.45+1e-9&&Math.abs(vis.lean)<=.12&&Math.abs(vis.roll)<=.025&&fx.rate<=55&&audio.gain<=.13&&api.driftVisual(state,true).roll===0,"feedback bound");assertions++;}
     if(i===fps-1)entry=Math.abs(state.slip);if(i===Math.ceil(fps*1.4)-1)afterCounter=Math.abs(state.slip);
     if(id==='road'&&speed===60&&!wet&&!boost&&fps===60&&i%6===5)series.push({t:round((i+1)/fps),slip:round(Math.abs(state.slip)),phase:state.phase});
    }
    check(state.phase==='grip'&&state.slip===0,"settle "+id);if(speed===20||Math.abs(curve.drift)<.12)check(peak===0,"low speed/low demand");else{check(entry>.025&&afterCounter<entry*.05,"counter recovers "+id+" "+entry+" "+afterCounter);check(phases.has('entry')||phases.has('slide'),"entry");}
    ends.push(x);rows.push({id,d,speed,wet,boost,fps,peak:round(peak),entry:round(entry),afterCounter:round(afterCounter),distance:round(x),phases:[...phases]});
   }
   check(Math.max(...ends)-Math.min(...ends)<.04,"rate integral "+id);
  }
 }
 for(const blocked of [true,false]){api.resetDrift(s);for(let i=0;i<30;i++)api.driftStep(s,1/60,{input:1,speed:70,curve:{drift:-1.25}});check(s.phase==='slide',"slide");api.driftStep(s,1/60,{input:1,speed:blocked?70:0,curve:{drift:-1.25},blocked});check(s.slip===0&&s.phase==='grip',"hard clear");check(api.driftGroundPlan({kind:'none',rate:0,burst:0},s).rate===0,"no particles");check(api.driftTireMix({gain:0,hz:760},s,false).gain===0,"silent");}
 // Wet vs dry grip at a medium speed, reduced motion/air/blocked and boost bounds.
 for(const grip of [.75,1,1.25]){api.resetDrift(s);for(let i=0;i<60;i++)api.driftStep(s,1/60,{input:.8,speed:60,curve:{drift:-1},grip,boost:true});check(s.slip<0&&Math.abs(s.slip)<=1.45,"mount grip");}
 return {assertions,rows,series};
}
const result=checkDrift(api,road,perf,tire,ground);
console.log(JSON.stringify({assertions:result.assertions,cases:result.rows.length,series:result.series}));
console.log('PASS REBIRTH DRIFT II state, countersteer, lifecycle and feedback budgets');

for(const hz of [30,60,120]){
 const s=api.driftState(),dt=1/hz,base={speed:60,curve:{drift:-1.25}};
 for(let i=0;i<hz;i++)api.driftStep(s,dt,{...base,input:.65});
 let prev=Math.abs(s.slip);api.driftStep(s,dt,{...base,input:0});
 if(s.phase!=='recover'||Math.abs(s.slip)>=prev)throw Error('release must decay');
 for(let i=0;i<hz*2;i++){prev=Math.abs(s.slip);api.driftStep(s,dt,{...base,input:0});if(Math.abs(s.slip)>prev)throw Error('release monotonic');}
 if(s.slip!==0||s.phase!=='grip')throw Error('release settle');
}
console.log('PASS release without countersteer at 30/60/120 FPS');
