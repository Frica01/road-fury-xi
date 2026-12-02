import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
const names=['sweptContact','vehicleContact','trafficCollision','trafficFollow','trafficImpact','obstacleProtected','obstacleImpact','limitPlayerSpeed'];
const code=names.map(n=>src.split('\n').find(l=>l.startsWith('function '+n+'('))).join('\n')+'\n'+src.slice(src.indexOf('function impact(n)'),src.indexOf('function pose(r,dt'));
let n=0;function test(label,fn){fn();n++;console.log('PASS '+label)}
function fixture({v=10,tv=0,truck=true,side=false,lateral=0,reverse=false,ahead=false,dt=.04,shield=0,air=0,grace=0}={}){
 const hd=truck?3.8:2.8,hx=truck?1.85:1.45,od=100,ox=0,r={d:od+tv*dt,x:ox,v:tv,truck};
 const rel=v-tv,pd=side?od:od+(reverse||ahead?1:-1)*(hd+Math.abs(rel)*dt*.5),px=side?-hx-Math.abs(lateral)*dt*.5:0;
 const player={d:pd+v*dt,x:px+lateral*dt,v,down:0,recoveryGrace:grace,contacts:0};
 const c=vm.createContext({player,jumpY:air,jumpV:0,shield,cleanD:10,flash:0,obstacleLock:0,boostActive:true,contactLatch:new Set(),relativeAltitude:()=>c.jumpY,police:{},beep(){},say(){},markClip(){}});vm.runInContext(code,c);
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
test('actual traffic call forwards physical dt to the collision classifier',()=>assert(src.includes("true,r.truck?'卡车':r===police?'警车':'汽车',dt);")));
console.log(`${n}/${n} traffic impact checks passed (actual extracted game functions)`);
