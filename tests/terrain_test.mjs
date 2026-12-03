import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {HILLS,GRAVITY,TERRAIN_GRAVITY,terrainProfile,flightZone,elevation,grade,curvature,gradePercent,airborneStep} from '../src/terrain.js';
import {renderProfile,renderDue} from '../src/performance.js';
const s=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
let n=0;function test(name,fn){fn();console.log('PASS',name);n++;}
const simulate=(speed,hz=60,allow=true)=>{let max=0,count=0,land=0;for(const [c,w] of HILLS){let y=0,vy=0,kind=false;const dt=1/hz;for(let d=c-w-40;d<c+w+180;d+=speed*dt){const a=airborneStep(d,d+speed*dt,y,vy,dt,kind?TERRAIN_GRAVITY:GRAVITY,allow);if(a.launched){count++;kind=true;}y=a.y;vy=a.vy;if(a.landing){land=Math.max(land,a.landing);kind=false;}max=Math.max(max,y);assert.ok(Number.isFinite(y)&&Number.isFinite(vy)&&y>=0);}assert.equal(y,0);assert.equal(vy,0);}return {max,count,land};};
test('six compact hills; elevation, derivative and curvature continuous at boundaries',()=>{assert.equal(HILLS.length,6);for(const [c,w] of HILLS)for(const d of [c-w,c+w]){assert.ok(Math.abs(elevation(d+.001)-elevation(d-.001))<.001);assert.ok(Math.abs(grade(d+.001)-grade(d-.001))<.001);assert.ok(Math.abs(curvature(d+.001)-curvature(d-.001))<.001);}});
test('analytic elevation derivatives agree with numeric derivatives',()=>{for(let d=0;d<6000;d+=3.7){assert.ok(Math.abs((elevation(d+.01)-elevation(d-.01))/.02-grade(d))<1e-6);assert.ok(Math.abs((grade(d+.01)-grade(d-.01))/.02-curvature(d))<5e-6);assert.ok(Math.abs(grade(d))<.30);}});
test('rendered 2.5m segments stay near collision elevation',()=>{for(let d=-100;d<6100;d+=2.5){const mid=(elevation(d)+elevation(d+2.5))/2;assert.ok(Math.abs(mid-elevation(d+1.25))<.02);}});
test('slow riders remain grounded at every hill',()=>{for(const v of [5,20,35])assert.equal(simulate(v).count,0);});
test('fast riders naturally leave ground and land again at every hill',()=>{for(const v of [65,80,95]){const r=simulate(v);assert.equal(r.count,6);assert.ok(r.max>.4&&r.max<10,JSON.stringify(r));assert.ok(r.land>0);console.log('  fixed speed',v,'m/s',JSON.stringify(r));}});
test('30/60/120 Hz fixed-speed flight remains bounded and comparable',()=>{const a=simulate(80,30),b=simulate(80,60),c=simulate(80,120);assert.equal(a.count,6);assert.equal(c.count,6);assert.ok(Math.abs(a.max-b.max)<.7&&Math.abs(c.max-b.max)<.7);});
test('natural flight disabled during trap/collision lock',()=>assert.equal(simulate(90,60,false).count,0));
test('reverse does not trigger natural flight',()=>{for(let d=0;d<6000;d++)assert.equal(airborneStep(d,d-7/60,0,0,1/60).launched,false);});
test('pause leaves airborne state unchanged',()=>assert.deepEqual(airborneStep(760,760,2,-3,0),{y:2,vy:-3,landing:0,launched:false}));
test('manual flight preserves old flat-ground height and returns to zero',()=>{let y=0,vy=10,peak=0;for(let i=0;i<180;i++){const a=airborneStep(0,0,y,vy,1/60);y=a.y;vy=a.vy;peak=Math.max(y,peak);}assert.ok(peak>2.5&&peak<2.7);assert.equal(y,0);assert.equal(vy,0);});
const driveCode=s.slice(s.indexOf('function driveVelocity('),s.indexOf('function limitPlayerSpeed('));const drive=vm.runInNewContext(driveCode+'\ndriveVelocity',{REVERSE_MAX:7,REVERSE_BRAKE:12,REVERSE_ACCEL:5});
test('actual drive function uphill slows acceleration; downhill helps',()=>{let a=20,b=20,c=20;for(let i=0;i<60;i++){a=drive(a,1/60,0,1,false,false,false,0,true,.2);b=drive(b,1/60,0,1,false,false,false,0,true,0);c=drive(c,1/60,0,1,false,false,false,0,true,-.2);}assert.ok(a<b&&b<c);});
test('uphill and downhill change ordinary top speed, with bounded downhill cap',()=>{let a=0,b=0;for(let i=0;i<1200;i++){a=drive(a,1/60,0,1,false,false,false,0,true,.25);b=drive(b,1/60,0,1,false,false,false,0,true,-.25);}assert.ok(a<72&&b>72&&b<=72*1.08+1e-7);});
test('brake never changes forward sign and reverse is limited on slopes',()=>{for(const g of [-.27,.27]){assert.equal(drive(.01,.04,1,0,false,false,false,0,true,g),0);assert.equal(drive(0,.04,1,0,false,false,false,0,false,g),0);assert.ok(drive(-7,.04,1,0,false,false,false,0,true,g)>=-7);}});
test('airborne acceleration and braking reduced, reverse impossible',()=>{const a=drive(40,.04,0,1,false,false,true,0,true,.2),b=drive(40,.04,0,1,false,false,false,0,true,.2);assert.ok(a<b);assert.ok(drive(40,.04,1,0,false,false,true,0,true,0)>drive(40,.04,1,0,false,false,false,0,true,0));assert.equal(drive(0,.04,1,0,false,false,true,0,true,0),0);});
const jumpCode=s.slice(s.indexOf('function jumpStep('),s.indexOf('// Recovery is a state machine'));
function gameFlight(v,lock=0){const p={d:720,v,down:0};const c=vm.createContext({player:p,jumpY:0,jumpV:0,jumpCD:0,chaos:{},trap:0,obstacleLock:lock,airborneStep:(...args)=>airborneStep(...args.slice(0,7)),TERRAIN_GRAVITY,boostActive:true,nitro:73,say(){},obstacleImpact(){p.down=1;c.jumpY=c.jumpV=0;},});vm.runInContext(jumpCode,c);let peak=0;for(let i=0;i<300;i++){let old=p.d;p.d+=p.v/60;c.jumpStep(1/60,old);peak=Math.max(peak,c.jumpY);}return {p,c,peak};}
test('actual jumpStep natural flight keeps nitro and ends grounded',()=>{const {p,c,peak}=gameFlight(80);assert.ok(p.naturalFlights>=1&&peak>1);assert.equal(c.nitro,73);assert.equal(c.jumpY,0);assert.equal(c.jumpV,0);assert.ok(p.lastLanding>0);});
test('actual jumpStep ignores locked terrain launch',()=>{const {p,peak}=gameFlight(80,1);assert.equal(p.naturalFlights,undefined);assert.equal(peak,0);});
test('quality tiers preserve high default and reduce mobile work on auto',()=>{const hi=renderProfile('high',true,3),lo=renderProfile('low',true,3),mid=renderProfile('auto',true,3);assert.equal(hi.q,'high');assert.equal(hi.chunks,100);assert.equal(hi.ratio,1.6);assert.equal(mid.q,'mid');assert.equal(lo.chunks,60);assert.equal(lo.bloom,false);assert.equal(lo.shadows,false);assert.ok(lo.trafficRange<hi.trafficRange);assert.ok(lo.mapInterval>hi.mapInterval);});
test('frame budget only throttles idle rendering, never active race',()=>{assert.equal(renderDue(1,0,true,false,false),true);assert.equal(renderDue(20,0,false,false,false),false);assert.equal(renderDue(70,0,false,false,false),true);assert.equal(renderDue(70,0,false,true,false),false);assert.equal(renderDue(110,0,false,true,false),true);assert.equal(renderDue(110,0,true,false,true),false);});
test('actual source wires grade, airborne motion, pitch, minimap and quality',()=>{for(const t of ['height=elevation','grade(player.d,player.x)','jumpStep(dt,prevD,prevX)','Math.atan2(vy','gradeHUD','renderSettings.chunks','visualBudget.post)composer.render();else renderer.render','lastMap>=renderSettings.mapInterval'])assert.ok(s.includes(t),t);});
// Actual landing handlers, driven through the real integrator at high impact velocity.
const rivalCode=s.slice(s.indexOf('function rivalFlight('),s.indexOf('function jumpStep('));
for(const hz of [30,60,120])for(const initialVy of [-18,-35,-60]){
 test('solo landing preserves momentum '+hz+'Hz '+initialVy+'m/s',()=>{
  const p={d:250,x:0,v:80,down:0,contacts:3,rescues:2};let collisions=0;
  const c=vm.createContext({player:p,jumpY:12,jumpV:initialVy,jumpCD:.5,chaos:{},trap:0,obstacleLock:0,airborneStep:(d0,d1,y,vy,dt,g,allow)=>airborneStep(d0,d1,y,vy,dt,g,allow,undefined,{dy:0,tangent:0,endTangent:0,grade:0,curvature:0}),TERRAIN_GRAVITY,boostActive:true,nitro:73,coins:17,onlineRace:null,say(){},tone(){},obstacleImpact(){collisions++;p.down=1;p.v=0;}});
  vm.runInContext(jumpCode+'\n'+rivalCode,c);
  const r={d:250,x:0,v:80,down:0,airY:12,airV:initialVy};
  for(let i=0;i<hz*3;i++){let old=p.d;p.d+=p.v/hz;c.jumpStep(1/hz,old);let oldR=r.d;r.d+=r.v/hz;c.rivalFlight(r,oldR,1/hz);if(c.jumpY===0&&r.airY===0)break;}
  assert.equal(c.jumpY,0);assert.equal(c.jumpV,0);assert(p.lastLanding>14);assert.equal(p.v,80);assert.equal(p.down,0);assert.equal(p.contacts,3);assert.equal(p.rescues,2);assert.equal(c.obstacleLock,0);assert.equal(c.boostActive,true);assert.equal(c.nitro,73);assert.equal(c.coins,17);assert.equal(collisions,0);assert(p.landingShake>0&&p.landingShake<=.24);assert.equal(r.v,80);assert.equal(r.down,0);assert.equal(r.airY,0);assert.equal(r.airV,0);
 });
}
test('online protocol 6 retains both old landing thresholds',()=>{
 for(const [landing,expectedV,expectedCrash] of [[10,80,0],[20,65.6,0],[35,0,1]]){
  const p={d:250,x:0,v:80,down:0};let crashes=0;
  const c=vm.createContext({player:p,jumpY:1,jumpV:-landing,jumpCD:0,chaos:{},trap:0,obstacleLock:0,onlineRace:{},boostActive:true,TERRAIN_GRAVITY,airborneStep:()=>({y:0,vy:0,landing,launched:false}),say(){},obstacleImpact(name,severe){assert.equal(name,'重着陆');assert(severe);crashes++;p.v=0;p.down=1;}});
  vm.runInContext(jumpCode,c);c.jumpStep(1/60);assert(Math.abs(p.v-expectedV)<1e-8);assert.equal(crashes,expectedCrash);
 }
});
console.log(`${n} passed (terrain and performance CPU tests)`);

test('solo additional crests preserve legacy terrain and provide bounded natural flight across all maps',()=>{
 const maps=['road','rift','jungle','india','tibet','desert','cyber','heaven','lava','alien','candy','ocean','sakura','egypt','moon','giant','tropical','carnival'];
 const results=[];
 for(const id of maps){
  const old=terrainProfile(id),p=terrainProfile(id,true);
  assert.equal(old.hills.length,6);assert.equal(p.hills.length,10);assert.equal(p.flightHills.length,4);
  let flights=0,peak=0;
  for(const [c,w] of p.flightHills){
   assert(flightZone(p,c));assert(!flightZone(old,c));
   for(const [a,b] of old.hills)assert(Math.abs(a-c)>b+w,id+' overlapping hill');
   for(const d of [c-w,c+w])assert(Math.abs(elevation(d,p)-elevation(d,old))<1e-8);
   for(let d=c-w;d<c+w;d+=2.5){
    assert(Math.abs(grade(d,p))<.38,id+' grade '+d);
    assert(Math.abs((elevation(d,p)+elevation(d+2.5,p))/2-elevation(d+1.25,p))<.035,id+' mesh error');
   }
   let y=0,vy=0,air=false;const v=80,dt=1/60;
   for(let d=c-w-30;d<c+w+150;d+=v*dt){
    const a=airborneStep(d,d+v*dt,y,vy,dt,air?TERRAIN_GRAVITY:GRAVITY,true,p);
    if(a.launched){flights++;air=true;assert(Math.abs(d-c)<=w,id+' launch outside added hill');}y=a.y;vy=a.vy;
    peak=Math.max(peak,y);assert(Number.isFinite(y)&&Number.isFinite(vy)&&y>=0);
    if(a.landing){assert(air);air=false;break;}
   }
   assert.equal(y,0,id+' landing');assert.equal(vy,0);assert(!air);
  }
  assert(flights===4&&peak<12,id+' flight '+flights+' '+peak);results.push({id,flights,peak});
 }
 console.log('SOLO flight profiles',JSON.stringify(results));
});
