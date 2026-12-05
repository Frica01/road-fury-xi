import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {cinematicFXProfile} from '../src/visual-style.js';
const src=fs.readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
const names=['sweptContact','vehicleContact','trafficCollision','trafficFollow','trafficImpact','bikeFollow','bikeImpact','obstacleProtected','obstacleImpact','limitPlayerSpeed'];
const code=names.map(n=>src.split('\n').find(l=>l.startsWith('function '+n+'('))).join('\n')+'\n'+src.slice(src.indexOf('function impact(n)'),src.indexOf('function pose(r,dt'));
function effectFixture(){const calls=[];return {sparkCalls:calls,effectsProfile:()=>cinematicFXProfile('low',0,false),running:true,paused:false,finished:false,document:{hidden:false},groundFX:{spark:(origin,n)=>calls.push({origin,n})},pos:(d,x)=>({x,y:0,z:-d})};}
let n=0;function test(label,fn){fn();n++;console.log('PASS '+label)}
function fixture({v=10,tv=0,truck=true,side=false,lateral=0,reverse=false,ahead=false,dt=.04,shield=0,air=0,grace=0}={}){
 const hd=truck?3.8:2.8,hx=truck?1.85:1.45,od=100,ox=0,r={d:od+tv*dt,x:ox,v:tv,truck};
 const rel=v-tv,pd=side?od:od+(reverse||ahead?1:-1)*(hd+Math.abs(rel)*dt*.5),px=side?-hx-Math.abs(lateral)*dt*.5:0;
 const player={d:pd+v*dt,x:px+lateral*dt,v,down:0,recoveryGrace:grace,contacts:0};
 const c=vm.createContext({...effectFixture(),player,jumpY:air,jumpV:0,shield,cleanD:10,flash:0,obstacleLock:0,boostActive:true,contactLatch:new Set(),relativeAltitude:()=>c.jumpY,police:{},beep(){},say(){},markClip(){}});vm.runInContext(code,c);
 const hit=()=>c.vehicleContact(r,pd,px,od,ox,hd,hx,truck?2.55:1.8,true,truck?'卡车':'汽车',dt);
 return {c,player,r,hit,hd,hx,pd,px,od,ox,dt};
}
test('walking-speed collision with stopped truck does not fall',()=>{const f=fixture({v:2});f.hit();assert.equal(f.player.down,0);assert.equal(f.player.v,0);assert.equal(f.player.contacts,1)});
test('slow collision with moving truck retains most speed and does not fall',()=>{const f=fixture({v:12,tv:10});f.hit();assert.equal(f.player.down,0);assert.equal(f.player.v,10)});
test('high absolute speed but small closing speed does not crash',()=>{const f=fixture({v:72,tv:70});f.hit();assert.equal(f.player.down,0);assert(f.player.v>60);assert.equal(f.c.obstacleLock,0)});
test('moderate truck rear-end slows without crash',()=>{const f=fixture({v:30,tv:15});f.hit();assert.equal(f.player.down,0);assert(f.player.v<=15);assert.equal(f.player.rescueWindow,8)});
test('truck threshold just below 20 m/s is non-crash',()=>{const f=fixture({v:29.99,tv:10});f.hit();assert.equal(f.player.down,0)});
test('truck threshold at 20 m/s causes crash',()=>{const f=fixture({v:30,tv:10});f.hit();assert.equal(f.player.down,1);assert.equal(f.player.v,0)});
test('ordinary car threshold 25 m/s, not truck threshold',()=>{let f=fixture({truck:false,v:32,tv:10});f.hit();assert.equal(f.player.down,0);f=fixture({truck:false,v:35,tv:10});f.hit();assert.equal(f.player.down,1)});
test('high longitudinal speed with gentle lateral scrape does not fall',()=>{const f=fixture({v:72,tv:70,side:true,lateral:3});f.hit();assert.equal(f.player.down,0);assert(f.player.v>60);assert.equal(f.r.trafficAxis,'x');assert.equal(f.c.obstacleLock,0)});
test('fast lateral impact can cause fall',()=>{const f=fixture({v:50,tv:50,side:true,lateral:22});f.hit();assert.equal(f.player.down,1)});
test('slow reverse into stationary truck does not fall',()=>{const f=fixture({v:-7,reverse:true});f.hit();assert.equal(f.player.down,0);assert.equal(f.player.v,0)});
test('truck catching slow player from behind can cause fall',()=>{const f=fixture({v:2,tv:25,ahead:true});f.hit();assert.equal(f.player.down,1)});
test('shield and recovery grace still protect against crash, not slowdown',()=>{for(const opt of [{shield:5},{grace:1}]){const f=fixture({v:50,tv:10,...opt});f.hit();assert.equal(f.player.down,0);assert(f.player.v<=16);assert.equal(f.c.boostActive,false)}});
test('persistent rear contact caps at traffic speed without repeated impact',()=>{const f=fixture({v:12,tv:10});f.hit();f.player.v=15;f.hit();assert.equal(f.player.v,10);assert.equal(f.player.contacts,1);assert.equal(f.c.boostActive,false)});
test('separation releases contact latch and next impact can trigger again',()=>{const f=fixture({v:12,tv:10});f.hit();f.player.d=80;f.c.vehicleContact(f.r,80,0,100,0,f.hd,f.hx,2.55,true,'卡车',.04);assert.equal(f.c.contactLatch.size,0);f.player.d=f.pd+12*.04;f.player.v=12;f.hit();assert.equal(f.player.contacts,2)});
test('airborne clearance and near miss do not trigger traffic impact',()=>{let f=fixture({v:50,air:3});f.hit();assert.equal(f.player.contacts,0);f=fixture({v:50});f.player.x=10;f.c.vehicleContact(f.r,f.pd,10,100,0,f.hd,f.hx,2.55,true,'卡车',.04);assert.equal(f.player.contacts,0)});
test('no positive closing speed during overlap is not a new collision penalty',()=>{const f=fixture({v:10,tv:12});f.player.d=f.r.d-2;f.c.vehicleContact(f.r,98,0,100,0,f.hd,f.hx,2.55,true,'卡车',.04);assert.equal(f.player.contacts,0)});
test('GRAPHICS V actual impact presentation preserves low/high physics and emits once',()=>{const low=fixture({v:30,tv:10}),high=fixture({v:30,tv:10});high.c.effectsProfile=()=>cinematicFXProfile('high',0,false);low.hit();high.hit();assert.equal(low.c.sparkCalls.length,0);assert.equal(high.c.sparkCalls.length,1);assert.equal(high.c.sparkCalls[0].n,24);for(const k of ['v','down','contacts','rescueWindow','rescueAt','rescueHeavy'])assert.equal(high.player[k],low.player[k]);high.hit();assert.equal(high.c.sparkCalls.length,1);});
test('actual traffic call forwards physical dt to the collision classifier',()=>assert(src.includes("true,r.truck?'卡车':r===police?'警车':'汽车',dt);")));
function bikeFixture({v=60,tv=40,side=false,lateral=0,shield=0,itemShield=0,grace=0,rivalGrace=0,air=0,down=0,dt=.04,ahead=false}={}){const hd=2.05,hx=.88,od=100,ox=0,r={d:od+tv*dt,x:ox,v:tv,down,itemShield,recoveryGrace:rivalGrace};const rel=v-tv,pd=side?od:od+(ahead?1:-1)*(hd+Math.abs(rel)*dt*.5),px=side?-hx-Math.abs(lateral)*dt*.5:0;const player={d:pd+v*dt,x:px+lateral*dt,v,down:0,recoveryGrace:grace,contacts:0};const c=vm.createContext({...effectFixture(),player,jumpY:air,jumpV:0,shield,cleanD:10,flash:0,obstacleLock:0,boostActive:true,contactLatch:new Set(),relativeAltitude:()=>c.jumpY,police:{},hitFX:0,hitSide:0,beep(){},say(){},markClip(){}});vm.runInContext(code,c);const hit=()=>c.vehicleContact(r,pd,px,od,ox,hd,hx,1.55,false,'摩托车',dt);return {c,r,player,hit};}
test('ordinary bike rear-end: both slow, neither falls, no obstacle lock',()=>{const f=bikeFixture();f.hit();assert.equal(f.player.down,0);assert.equal(f.r.down,0);assert(f.player.v<60&&f.r.v<40);assert.equal(f.c.obstacleLock,0);assert.equal(f.player.contacts,1);assert.equal(f.c.boostActive,false);});
test('26 m/s bike collision no longer knocks only player down',()=>{const f=bikeFixture({v:66,tv:40});f.hit();assert.equal(f.player.down,0);assert.equal(f.r.down,0);assert(f.player.v<66&&f.r.v<40)});
test('extreme rear-end at 40 m/s closes both riders down',()=>{const f=bikeFixture({v:80,tv:40});f.hit();assert.equal(f.player.down,1);assert.equal(f.r.down,1);assert.equal(f.player.v,0);assert.equal(f.r.v,0)});
test('AI rear-ending player follows same rule, ordinary and extreme',()=>{let f=bikeFixture({v:40,tv:60,ahead:true});f.hit();assert(!f.player.down&&!f.r.down);assert(f.player.v<40&&f.r.v<60);f=bikeFixture({v:30,tv:70,ahead:true});f.hit();assert(f.player.down&&f.r.down)});
test('side contact both slow and recoil, no fall at normal lateral speed',()=>{const f=bikeFixture({v:55,tv:55,side:true,lateral:7});f.hit();assert(!f.player.down&&!f.r.down);assert(f.player.v<55&&f.r.v<55);assert(f.player.recoil>0&&f.r.recoil>0);assert.equal(f.player.recoilSide,-f.r.recoilSide);});
test('extreme lateral contact falls both',()=>{const f=bikeFixture({v:55,tv:55,side:true,lateral:24});f.hit();assert(f.player.down&&f.r.down)});
test('shield and recovery grace protect each rider independently',()=>{for(const opt of [{shield:5},{grace:1}]){const f=bikeFixture({v:80,tv:40,...opt});f.hit();assert(!f.player.down&&f.r.down);assert(f.player.v<80)}for(const opt of [{itemShield:5},{rivalGrace:1}]){const f=bikeFixture({v:80,tv:40,...opt});f.hit();assert(f.player.down&&!f.r.down);assert(f.r.v<40)}});
test('persistent bike contact only caps trailing speed, no repeated penalty',()=>{const f=bikeFixture();f.hit();const v=f.r.v;f.player.v=70;f.hit();assert.equal(f.player.contacts,1);assert.equal(f.r.v,v);assert(f.player.v<=v);});
test('already downed rival is not knocked down again and rider is not forced to fall',()=>{const f=bikeFixture({v:80,tv:0,down:1});f.hit();assert(!f.player.down);assert.equal(f.r.down,1);assert.equal(f.player.contacts,1);});
test('airborne clearance and existing jump attack unchanged',()=>{let f=bikeFixture({air:2});f.hit();assert.equal(f.player.contacts,0);assert.equal(f.r.v,40);f=bikeFixture({air:.5});f.hit();assert.equal(f.player.down,0);assert.equal(f.r.v,22);assert.equal(f.r.itemSlow,1.8)});
console.log(`${n}/${n} traffic and bike impact checks passed (actual extracted game functions)`);
