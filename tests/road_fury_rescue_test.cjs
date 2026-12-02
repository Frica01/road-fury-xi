// Source-level regression tests for emergency recovery. No GPU required.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(process.argv[2]||'road_fury_v10_19.html','utf8');
const fn=n=>src.split('\n').find(l=>l.startsWith('function '+n+'('));
const ctx=vm.createContext({onlineRace:null,Math,Number,Set,groundFX:{clear(){}},running:true,paused:false,finished:false,obstacleLock:0,player:{down:1,d:100,x:0,v:0,rescueWindow:8,rescueAt:100,rescueHeavy:true,rescueCooldown:0,body:{rotation:{set(){}}}},mode:'road',realm:0,GATE:1250,rescueSafe:()=>true,recoverRider:p=>{p.down=0;p.crash=null},jumpY:1,jumpV:2,boostActive:true,cleanD:200,hitStop:.1,contactLatch:new Set([1]),clearControls:()=>{},framePrevD:100,framePrevX:0,pose:()=>{},say:()=>{},nitro:45,coins:120,trap:1,chaos:{bomb:2}});
vm.runInContext(['chooseRescuePoint','canRescue','emergencyRescue'].map(fn).join('\n'),ctx);
let n=0;const test=(name,f)=>{f();n++;console.log('PASS',name)};
const choose=ctx.chooseRescuePoint;
test('light impact chooses safe lateral lane, no forward progress',()=>{const t=choose(100,0,100,false,0,(d,x)=>x!==0);assert.equal(t.d,100);assert.notEqual(t.x,0)});
test('heavy collision retreats 10m',()=>assert.equal(choose(100,0,100,true,0,()=>true).d,90));
test('blocked point searches farther back',()=>assert.equal(choose(100,0,100,true,0,d=>d<=80).d,80));
test('safe lane checked before longer retreat',()=>{let t=choose(100,0,100,true,0,(d,x)=>d===90&&x===3.5);assert.equal(t.d,90);assert.equal(t.x,3.5)});
test('never retreats across start or portal boundary',()=>{assert.equal(choose(5,0,5,true,0,()=>true).d,0);assert.equal(choose(1255,0,1255,true,1250,()=>true).d,1250)});
test('no safe destination returns null',()=>assert.equal(choose(100,0,100,false,0,()=>false),null));
test('cannot reset while driving normally, paused or finished',()=>{let p=ctx.player;p.down=0;p.rescueWindow=0;assert.equal(ctx.canRescue(),false);p.down=1;ctx.paused=true;assert.equal(ctx.canRescue(),false);ctx.paused=false;ctx.finished=true;assert.equal(ctx.canRescue(),false);ctx.finished=false;});
test('recovery clears crash and motion, preserves resources and traps',()=>{assert.equal(ctx.emergencyRescue(),true);let p=ctx.player;assert.equal(p.d,90);assert.equal(p.down,0);assert.equal(p.v,0);assert.equal(p.rescueCooldown,5);assert.equal(ctx.nitro,45);assert.equal(ctx.coins,120);assert.equal(ctx.trap,1);assert.equal(ctx.chaos.bomb,2);assert.equal(ctx.jumpY,0);assert.equal(ctx.boostActive,false);assert.equal(ctx.cleanD,0);assert.equal(ctx.contactLatch.size,0)});
test('cooldown prevents repeated reset even after another crash',()=>{ctx.player.down=1;assert.equal(ctx.emergencyRescue(),false);assert.equal(ctx.player.d,90)});
test('blocked rescue does not move or restore rider',()=>{ctx.player.rescueCooldown=0;ctx.rescueSafe=()=>false;assert.equal(ctx.emergencyRescue(),false);assert.equal(ctx.player.d,90);assert.equal(ctx.player.down,1)});
console.log(`${n} passed`);
