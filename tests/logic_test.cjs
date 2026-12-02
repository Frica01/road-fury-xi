// Source-level regression tests: real game functions + explicit small test doubles.
// Usage: node logic_test.cjs ../road_fury_v10_18.html
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const file=process.argv[2]||'road_fury_v10_18.html',s=fs.readFileSync(file,'utf8');
let passed=0,failed=0,results=[];
function test(name,f){try{f();passed++;results.push({name,status:'PASS'});}catch(e){failed++;results.push({name,status:'FAIL',error:String(e.message)});}}
function fn(name){const start=s.indexOf('function '+name+'(');if(start<0)throw Error('Missing '+name);let sub=s.slice(start),line=sub.split('\n')[0];if(name==='crashPose')return sub.slice(0,sub.indexOf('\nconst combatCanvas'));if(name==='chaosStep')return sub.slice(0,sub.indexOf('\nconst cage='));if(line.endsWith('{')){let end=sub.indexOf('\n}');return sub.slice(0,end+2);}return line;}
function run(names,globals={},suffix=''){const ctx=vm.createContext({secretRun:{tainted:false},soloDistance:6000,finishReward:vm.runInNewContext(fs.readFileSync(require("node:path").join(__dirname,"../src/drive-feel.js"),"utf8").match(/export function finishReward[^\n]+/)[0].replace("export ","")+";finishReward"),...globals,Math,Number,Set,Map,center:globals.center||(()=>0),groundFX:{clear(){}},relativeAltitude:(r,air=0)=>(ctx.jumpY||0)-air});vm.runInContext(names.map(fn).join('\n')+'\n'+suffix,ctx);return ctx;}
function eq(a,b){assert.equal(a,b)}
const dv=run(['driveVelocity'],{REVERSE_MAX:7,REVERSE_ACCEL:5,REVERSE_BRAKE:12}).driveVelocity;
const drive=(v,b=0,t=0,boost=false,down=false,air=false,rev=true,dt=.04)=>dv(v,dt,b,t,boost,down,air,0,rev);
test('normal acceleration and cap',()=>{let v=0;for(let i=0;i<500;i++)v=drive(v,0,1);eq(v,72)});
test('nitro acceleration and cap',()=>{let v=0;for(let i=0;i<500;i++)v=drive(v,0,1,true);eq(v,91)});
test('brake before reversing',()=>{eq(drive(.3,1),0);assert(drive(0,1)<0)});
test('reverse capped at 7 m/s',()=>{let v=0;for(let i=0;i<500;i++)v=drive(v,1);eq(v,-7)});
test('accelerate out of reverse without crossing zero',()=>{eq(drive(-.1,0,1),0);assert(drive(0,0,1)>0)});
test('no reverse at start line',()=>eq(drive(0,1,0,false,false,false,false),0));
test('no reverse airborne',()=>eq(drive(0,1,0,false,false,true),0));
test('crash slows signed speed',()=>{assert(drive(10,0,1,true,true)<10);assert(drive(-5,0,1,true,true)>-5)});
test('coasting decelerates both directions',()=>{assert(drive(10)<10);assert(drive(-5)>-5)});
test('analog throttle scales acceleration',()=>assert(drive(0,0,.4)<drive(0,0,1)));
const player={d:12,x:0,v:80,down:0,recoveryGrace:0};
const sw=run(['sweptContact'],{player}).sweptContact;
test('forward high speed swept collision',()=>{player.d=12;player.x=0;assert(sw(0,0,6,0,6,0,1,1))});
test('reverse high speed swept collision',()=>{player.d=0;assert(sw(12,0,6,0,6,0,1,1))});
test('lateral crossing collision',()=>{player.d=6;player.x=3;assert(sw(6,-3,6,0,6,0,1,1))});
test('parallel lane near miss',()=>{player.d=12;player.x=3;assert(!sw(0,3,6,0,6,0,1,1))});
test('moving obstacle crossing',()=>{player.d=6;player.x=0;assert(sw(6,0,6,-5,6,5,1,1))});
test('separated time intervals do not collide',()=>{player.d=10;player.x=10;assert(!sw(0,0,2,8,2,8,1,1))});
const types=vm.runInNewContext(s.match(/const lootTypes=(\[.*?\]);/)[1]);
const lc=run(['chooseLoot'],{lootTypes:types,raceType:'item'});
test('exactly seven items; no repair',()=>{eq(types.length,7);assert(!types.some(x=>/维修|机油|汽油/.test(x.name)))});
test('weights sum to 100',()=>eq(types.reduce((a,x)=>a+x.weight,0),100));
test('all seven weighted probability intervals',()=>{let counts=Array(7).fill(0);for(let i=0;i<10000;i++)counts[lc.chooseLoot((i+.5)/10000)]++;assert.deepEqual(counts,Array.from(types,x=>x.weight*100));});
test('classic race has only nitro and coins',()=>{lc.raceType='classic';for(let i=0;i<1000;i++)assert(lc.chooseLoot((i+.5)/1000)<2);lc.raceType='item'});
test('loot spacing retained',()=>assert(/LOOT_MIN=100, LOOT_MAX=160/.test(s)));
test('jump cost remains 15',()=>assert(/const JUMP_COST=15;/.test(s)));
const terrainSource=fs.readFileSync(require('node:path').join(__dirname,'../src/terrain.js'),'utf8').replace(/export /g,'').replace('function airborneStep(', 'function rawAirborneStep(')+'\nfunction airborneStep(d0,d1,y,vy,dt,g,allow){return rawAirborneStep(d0,d1,y,vy,dt,g,allow)}';
const jc=run(['jumpStep'],{jumpCD:1.35,jumpY:0,jumpV:10,player:{down:0,d:0},chaos:{},obstacleLock:0,trap:0,say:()=>{},boostActive:false,obstacleImpact:()=>{}},terrainSource);
test('jump returns to ground and cooldown ends',()=>{let peak=0;for(let i=0;i<120;i++){jc.jumpStep(1/60);peak=Math.max(peak,jc.jumpY)}assert(peak>2.5&&peak<3);eq(jc.jumpY,0);eq(jc.jumpV,0);eq(jc.jumpCD,0)});
test('crash cancels airborne state',()=>{jc.jumpY=2;jc.jumpV=4;jc.player.down=1;jc.jumpStep(.04);eq(jc.jumpY,0);eq(jc.jumpV,0)});
let oc=run(['obstacleProtected','obstacleImpact','impact','limitPlayerSpeed'],{player,shield:0,cleanD:12,flash:0,boostActive:true,jumpY:0,jumpV:0,obstacleLock:0,beep:()=>{},say:()=>{},markClip:()=>{}});
function resetP(v=80){Object.assign(player,{v,down:0,recoveryGrace:0,d:0,x:0});oc.shield=0;oc.boostActive=true;oc.obstacleLock=0;}
test('light collision loses at least 62% speed and cancels boost',()=>{resetP();oc.obstacleImpact('bike');assert(player.v<=80*.38);eq(player.down,0);eq(oc.boostActive,false);assert(oc.obstacleLock>0)});
test('heavy collision stops and falls',()=>{resetP();oc.obstacleImpact('truck',true);eq(player.v,0);eq(player.down,1)});
test('shield cannot bypass collision slowdown',()=>{resetP();oc.shield=7;oc.obstacleImpact('truck',true);eq(player.down,0);assert(player.v<=16);eq(oc.boostActive,false)});
test('recovery grace cannot bypass slowdown',()=>{resetP();player.recoveryGrace=1;oc.obstacleImpact('truck',true);eq(player.down,0);assert(player.v<=16)});
test('reverse collision retains sign and slows',()=>{resetP(-7);oc.obstacleImpact('bike');assert(player.v<0&&Math.abs(player.v)<=7*.38)});
test('100 crash cycles do not damage or finish player',()=>{for(let i=0;i<100;i++){resetP();oc.obstacleImpact('truck',true);eq(player.down,1);eq(player.v,0)}assert(!('hp' in player));});
const rb={};let rc;test('roadblock collision re-entry after reversing',()=>{const p={d:750,x:0,v:30,down:0};let hits=0;rc=run(['blockDistance','roadblockContact','sweptContact','limitPlayerSpeed','staticContact','trafficCollision','trafficImpact','trafficFollow'],{player:p,barricade:rb,contactLatch:new Set(),jumpY:0,boostActive:true,obstacleImpact:()=>{hits++;return true}});rc.roadblockContact(745,0);eq(hits,1);p.d=760;rc.roadblockContact(750,0);p.d=750;p.v=-30;rc.roadblockContact(760,0);eq(hits,2)});
test('roadblock while airborne clears height',()=>{assert(rc);rc.contactLatch.clear();rc.jumpY=2;rc.roadblockContact(745,0);eq(rc.contactLatch.size,0)});
test('AI environmental recoil always has valid direction',()=>assert(/r\.recoilSide\|\|r\.side\|\|1/.test(s)));
test('event can collide after previously passing',()=>assert(/if\(Math\.max\(prevD,player\.d\)>=e\.d-6/.test(s)));
test('boss player hit not permanently exempt',()=>assert(/r===player\|\|!b\.hit\.has\(r\)/.test(s)));
test('default high graphics / chain',()=>{assert(/<option value="high" selected/.test(s)||/<option selected value="high"/.test(s));assert(/<option value="2" selected/.test(s)||/<option selected value="2"/.test(s))});
// State-machine tests use small explicit scene/DOM doubles; no GPU or rendering assertions.
test('finish once, preserve result until explicit choice',()=>{const els=new Map(),$=id=>{if(!els.has(id))els.set(id,{style:{},hidden:true,textContent:'',setAttribute(){},focus(){}});return els.get(id)};let records=0,clears=0;const save={cash:100,stage:0},p={d:5999,v:60,down:0};const c=run(['finishRace','resultStep'],{finished:false,running:true,paused:false,player:p,rivals:[{d:6100},{d:5900}],save,kills:2,coins:50,raceSeconds:65,maxSpeed:80,boostActive:true,resultDelay:0,clearControls:()=>clears++,saveRecord:()=>records++,persist:()=>{},garage:()=>{},$:id=>$(id),say:()=>{},tone:()=>{},pose:()=>{}});c.finishRace();eq(records,0);p.d=6000;c.finishRace();eq(records,1);eq(c.finished,true);eq(clears,1);eq($('resultRank').textContent,'2 / 21');eq(save.stage,1);const cash=save.cash;c.finishRace();eq(save.cash,cash);eq(records,1);c.resultStep(.3);eq($('raceResult').hidden,true);c.resultStep(.4);eq($('raceResult').hidden,false);c.resultStep(20);eq($('raceResult').hidden,false);eq(c.running,true)});
test('crash recovery visits all stages and reattaches rider',()=>{class V{constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z})}clone(){return new V(this.x,this.y,this.z)}set(x,y,z){Object.assign(this,{x,y,z});return this}copy(a){return this.set(a.x,a.y,a.z)}lerp(a,u){return this.set(this.x+(a.x-this.x)*u,this.y+(a.y-this.y)*u,this.z+(a.z-this.z)*u)}}const o={position:new V(),rotation:new V(),parent:null},body={rotation:new V(),add(r){r.parent=this},getWorldPosition(v){return v.set(0,0,0)}},r={down:1,v:0,x:0,attack:0,root:{rotation:new V(),localToWorld(v){return v},updateMatrixWorld(){}},body,rider:o};o.parent=body;let scene={updateMatrixWorld(){},attach(o){o.parent=this}};const c=run(['recoverRider','crashPose'],{player:r,scene,...vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../src/vehiclefx.js'),'utf8').replaceAll('export function ','function ').replaceAll('export const ','const ')+';({recoveryApproach,recoveryGait})'),THREE:{Vector3:V,MathUtils:{clamp:(v,a,b)=>Math.max(a,Math.min(b,v))}},height:()=>0,say:()=>{},walkPose:()=>{}});let seen=new Set();for(let i=0;i<1000&&r.down;i++){c.crashPose(r,1/60);if(r.crash)seen.add(r.crash.phase)}for(const phase of ['fall','ground','rise','approach','brace','mount'])assert(seen.has(phase),phase);eq(r.down,0);eq(r.rider.parent,body);eq(r.recoveryGrace,1.6)});
test('actual hazard logic re-entry after passing cannot bypass collision',()=>{let hits=0,bonuses=0;const p={d:100,x:0,v:45,down:0,root:{scale:{setScalar(){}}}};const e={d:100,x:0,age:3,half:4,passed:true,hit:true,affected:new Set(),obj:{position:{},rotation:{}},zone:{material:{}},name:'巨石坠落',action:'横向变道'};const c=run(['chaosStep','sweptContact','limitPlayerSpeed'],{comboTime:0,chaos:{},chaosNames:{ice:'',bomb:''},boostActive:true,jumpY:0,jumpV:0,shield:0,player:p,obstacleLock:0,cleanD:0,rivals:[],passed:new Set(),event:e,nextEvent:10,roadEventWarning:()=>'',roadEventDue:()=>false,dangerHUD:{style:{}},framePrevX:0,contactLatch:new Set(),bonus:()=>bonuses++,markClip:()=>{},obstacleImpact:()=>{hits++;return true},clearEvent:()=>{},spawnEvent:()=>{}});c.chaosStep(.04,109,0);eq(hits,1);c.chaosStep(.04,100,40);eq(hits,1);assert(p.v<=16);p.d=112;c.chaosStep(.04,100,80);p.d=100;c.chaosStep(.04,112,120);eq(hits,2);eq(bonuses,0)});

for(const [type,expected] of [[0,'nitro'],[1,'coin'],[2,'launch'],[3,'trap'],[4,'shield'],[5,'ice'],[6,'bomb']])test('pickup effect: '+expected,()=>{const p={d:100,x:0,down:0,v:40};const o={d:100,x:0,type,g:{rotation:{}},label:{},root:{position:{copy(){}}}};let bonusAmount=0,removed=0;const c=run(['updateLoot','limitPlayerSpeed'],{nextLoot:10000,LOOT_MIN:100,LOOT_MAX:160,player:p,loot:[o],jumpY:0,jumpV:0,jumpCD:0,nitro:30,shield:0,trap:0,chaos:{},lootNearDanger:()=>false,pos:()=>({}),say:()=>{},tone:()=>{},beep:()=>{},bonus:n=>bonusAmount+=n,pickupCombo:()=>{},removeLoot:()=>removed++,obstacleImpact:()=>{p.v=12}});c.updateLoot(1,95);eq(c.loot.length,0);eq(removed,1);switch(type){case 0:eq(c.nitro,65);break;case 1:eq(bonusAmount,50);break;case 2:eq(c.jumpV,13);eq(c.jumpCD,1.35);break;case 3:eq(c.trap,2.2);eq(p.v,12);break;case 4:eq(c.shield,7);break;case 5:eq(c.chaos.ice,1.8);eq(p.v,12);break;case 6:eq(c.chaos.bomb,4);break;}});
test('vehicle sustained contact follows other bike and re-entry triggers impact again',()=>{const p={d:100,x:0,v:50,down:0},r={d:100,x:0,v:48};let hits=0;const c=run(['vehicleContact','sweptContact','limitPlayerSpeed','trafficCollision','trafficImpact','trafficFollow','bikeFollow','bikeImpact'],{player:p,police:{},contactLatch:new Set(),jumpY:0,shield:0,boostActive:true,cleanD:0,flash:0,beep(){},say(){},obstacleImpact:()=>{hits++;p.down=1;return true}});c.vehicleContact(r,95,0,100,0,2,1,2,false,'bike',.1);eq(p.contacts,1);p.v=60;c.vehicleContact(r,100,0,100,0,2,1,2,false,'bike',.1);eq(p.contacts,1);assert(p.v<=r.v);p.d=110;c.vehicleContact(r,110,0,100,0,2,1,2,false,'bike',.1);p.d=100;p.v=-7;c.vehicleContact(r,110,0,100,0,2,1,2,false,'bike',.1);eq(hits,1);eq(r.down,1)});

console.log(JSON.stringify({file,passed,failed,results},null,2));process.exitCode=failed?1:0;
