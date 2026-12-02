const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const s=fs.readFileSync('src/game.js','utf8'),code=s.slice(s.indexOf('function applyOnlineWorldState('),s.indexOf('function onlineFrame('));
let count=0;function check(n,f){f();count++;console.log('PASS '+n);}
const added=[],removed=[],notices=[];
const a={id:'r',self:'a',itemMode:true,itemVisuals:new Map(),taken:new Set(),nitroGranted:0,shieldUntil:0,pickups:0,contacts:0,slowUntil:0,cap:120};
const player={d:20,x:0,v:60,attack:.5};const c=vm.createContext({onlineRace:a,player,nitro:40,boostActive:true,flash:0,beep(){},say:m=>notices.push(m),limitPlayerSpeed(v){player.v=Math.min(player.v,v)},makeLoot(d,x,type,label){const o={d,x,type,name:label,g:{rotation:{}},label:{},root:{position:{copy(){}}}};added.push(o);return o;},removeLoot(o){removed.push(o);},pos:(...args)=>args});vm.runInContext(code,c);
const run=x=>vm.runInContext(x,c);const room={players:[{id:'a',world:{nitro:0,shieldUntil:0,pickups:0,contacts:0}}],items:[[0,180,-2.5,'nitro'],[1,180,2.5,'shield'],[2,540,0,'nitro']]};c.room=room;
check('only nearby shared items rendered',()=>{run('syncOnlineWorld(room,0)');assert.equal(a.itemVisuals.size,2);assert.deepEqual(added.map(o=>o.type),[0,4]);});
check('repeat snapshot does not create extra meshes',()=>{run('syncOnlineWorld(room,100)');assert.equal(added.length,2);});
check('other rider pickup removes mesh without granting local nitro',()=>{run(`onlineWorldEvent({race:'r',outcome:'pickup',player:'b',item:1})`);assert.equal(a.itemVisuals.size,1);assert.equal(c.nitro,40);});
check('stale snapshot cannot respawn consumed item',()=>{run('syncOnlineWorld(room,200)');assert.equal(a.itemVisuals.size,1);});
check('local reward grants 25 and consumes item',()=>{run(`onlineWorldEvent({race:'r',outcome:'pickup',player:'a',item:0,kind:'nitro',nitro:25,shieldUntil:0,pickups:1,contacts:0})`);assert.equal(c.nitro,65);assert.equal(a.itemVisuals.size,0);});
check('duplicate event and snapshot do not regrant',()=>{run(`onlineWorldEvent({race:'r',outcome:'pickup',player:'a',item:0,kind:'nitro',nitro:25,shieldUntil:0,pickups:1,contacts:0})`);c.room={...room,players:[{id:'a',world:{nitro:25,shieldUntil:0,pickups:1,contacts:0}}]};run('syncOnlineWorld(room,300)');assert.equal(c.nitro,65);});
check('old race event ignored',()=>{run(`onlineWorldEvent({race:'old',outcome:'pickup',player:'a',item:2,nitro:50,shieldUntil:0,pickups:2,contacts:0})`);assert.equal(c.nitro,65);assert(!a.taken.has(2));});
check('cap and disable boost on contact',()=>{run(`onlineWorldEvent({race:'r',outcome:'contact',player:'a',nitro:25,shieldUntil:0,pickups:1,contacts:1,cap:40,until:1700})`);assert.equal(player.v,40);assert.equal(c.boostActive,false);assert.equal(a.slowUntil,1700);assert.equal(player.attack,0);});
check('snapshot can restore missed grant, capped at 100',()=>{run(`applyOnlineWorldState(onlineRace,{nitro:75,shieldUntil:3000,pickups:3,contacts:1})`);assert.equal(c.nitro,100);assert.equal(a.nitroGranted,75);assert.equal(a.shieldUntil,3000);});
check('finished race does not collect or retain meshes',()=>{player.d=450;run('syncOnlineWorld(room,400)');assert.equal(a.itemVisuals.size,1);a.done=true;run('syncOnlineWorld(room,500)');assert.equal(a.itemVisuals.size,0);assert.equal(removed.length,3);});
check('pure mode ignores events',()=>{a.itemMode=false;a.done=false;run(`onlineWorldEvent({race:'r',outcome:'pickup',player:'a',item:5,nitro:100,shieldUntil:0,pickups:4,contacts:1})`);assert(!a.taken.has(5));});
console.log(`${count}/${count} client world checks passed`);
