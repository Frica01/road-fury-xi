import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {adaptiveState,adaptiveStep,adaptiveRatio} from '../src/performance.js';
const src=fs.readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
const code=src.split('\n').filter(l=>/^function (vehicleContact|trafficCollision|trafficFollow|trafficImpact|bikeFollow|bikeImpact)\(/.test(l)).join('\n');
function fixture(){const r={d:100,x:0,v:50,airY:0};let hits=0,limits=0;const c=vm.createContext({player:{d:100,x:0,v:70,down:0},jumpY:1,shield:0,cleanD:0,flash:0,obstacleLock:0,contactLatch:new Set(),boostActive:true,hitFX:0,hitSide:0,police:{},relativeAltitude:(r,air)=>c.jumpY-air,sweptContact:()=>true,obstacleImpact(){hits++;return true},limitPlayerSpeed(){limits++;},beep(){},say(){}});vm.runInContext(code,c);return {r,c,hit:(heavy=false,name='摩托车')=>c.vehicleContact(r,97,0,100,0,2,.88,1.55,heavy,name),hits:()=>hits,limits:()=>limits};}
let n=0;function test(name,f){f();n++;console.log('PASS '+name)}
test('airborne rider from above hits rival; own speed and boost unchanged',()=>{const f=fixture();f.hit();assert.ok(Math.abs(f.r.v-27.5)<1e-9);assert.equal(f.r.itemSlow,1.8);assert.equal(f.r.recoil,1);assert.equal(f.c.player.v,70);assert(f.c.boostActive);assert.equal(f.hits(),0)});
test('sustained air collision never repeatedly damages rival or limits player',()=>{const f=fixture();f.hit();for(let i=0;i<20;i++)f.hit();assert.ok(Math.abs(f.r.v-27.5)<1e-9);assert.equal(f.limits(),0);});
test('after separation normal collision penalty returns',()=>{const f=fixture();f.hit();f.c.jumpY=3;f.hit();assert.equal(f.c.contactLatch.size,0);f.c.jumpY=0;f.r.v=50;f.hit();assert.equal(f.c.player.contacts,1);const speed=f.c.player.v;f.hit();assert(f.c.player.v<=speed);assert.equal(f.c.player.contacts,1)});
test('landing while still overlapping does not punish player again for same hit',()=>{const f=fixture();f.hit();f.c.jumpY=0;f.hit();assert.equal(f.limits(),0);assert.equal(f.hits(),0)});
test('clearance above rival is not a hit',()=>{const f=fixture();f.c.jumpY=2;f.hit();assert.equal(f.r.v,50);assert.equal(f.hits(),0)});
test('rival at same altitude or higher uses regular contact',()=>{for(const air of [1,1.4]){const f=fixture();f.r.airY=air;f.hit();assert.equal(f.c.player.contacts,1)}});
test('high closing speed into truck or car still applies heavy obstacle penalty',()=>{for(const name of ['卡车','汽车']){const f=fixture();f.c.player.v=80;f.r.truck=name==='卡车';f.hit(true,name);assert.equal(f.hits(),1);assert.equal(f.r.v,50)}});
test('reverse and down state cannot trigger air ram',()=>{const a=fixture();a.c.player.v=-4;a.hit();assert.equal(a.r.v,50);assert.equal(a.hits(),0);const b=fixture();b.c.player.down=1;b.hit();assert.equal(b.r.v,50)});
test('no swept contact cannot trigger air ram',()=>{const f=fixture();f.c.sweptContact=()=>false;f.hit();assert.equal(f.r.v,50)});
function frames(s,ms,seconds){for(let i=0;i<seconds*1000/ms;i++)adaptiveStep(s,ms);}
test('sustained low FPS reduces scale in stages, not on a single spike',()=>{const s=adaptiveState();adaptiveStep(s,500);assert.equal(s.level,0);frames(s,40,3);assert.equal(s.level,1);frames(s,40,10);assert.equal(s.level,3)});
test('healthy FPS restores resolution slowly; medium FPS stays stable',()=>{const s=adaptiveState();s.level=2;frames(s,25,12);assert.equal(s.level,2);frames(s,16,7);assert.equal(s.level,1);frames(s,16,7);assert.equal(s.level,0)});
test('render scale bounded and invalid samples ignored',()=>{assert.equal(adaptiveRatio(1.6,0),1.6);assert.equal(adaptiveRatio(1.6,3),.96);assert.equal(adaptiveRatio(.75,3),.55);const s=adaptiveState();for(const ms of [0,-1,NaN,Infinity,10000])adaptiveStep(s,ms);assert.equal(s.count,0)});
test('actual game integrates scale, shadows and overlay early return without changing capped physics',()=>{for(const t of ['adaptFrame(pacing.intervalMs','renderer.shadowMap.autoUpdate=false','renderer.shadowMap.needsUpdate=true','!activeFX&&!combatDraw.dirty','strength<.005&&!drawRush.dirty','const plan=frameStepPlan(elapsed)'])assert(src.includes(t),t)});
console.log(`${n}/${n} jump collision and performance checks passed`);
