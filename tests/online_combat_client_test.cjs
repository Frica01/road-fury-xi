const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const s=fs.readFileSync('src/game.js','utf8'),source=s.slice(s.indexOf('function onlineAttack(){'),s.indexOf('function onlineFrame(now,dt){'));
let count=0;function check(n,f){f();count++;console.log('PASS '+n);}
let time=1000;const sent=[],say=[],actor={};const race={id:'r',self:'a',startAt:500,combat:true,actors:[{id:'b',r:actor}],slowUntil:0,cap:120,nextAttack:0};
const room={race:'r',players:[{id:'a',state:{d:20,x:0,y:0,seq:1},combat:{hits:0,received:0,until:0,cap:120,cooldown:0}},{id:'b',state:{d:20,x:-2,y:0},combat:{strike:null}}],bots:[{id:'ai',state:{d:20,x:1}}]};
const player={d:20,x:0,v:60},hud={hidden:false,textContent:'',classList:{toggle(k,v){hud.incoming=v;}}};const c=vm.createContext({window:{roadOnline:{room,serverNow:()=>time,send:(kind,data)=>{sent.push({kind,...data});return true;}}},onlineRace:race,player,running:true,finished:false,countdown:0,jumpY:0,joyX:0,padInput:{steer:0},keys:{},weapon:1,boostActive:true,flash:0,hitFX:0,hitSide:0,$:()=>hud,beep(){},say:m=>say.push(m),limitPlayerSpeed(v){player.v=Math.min(player.v,v);}});vm.runInContext(source,c);
const run=x=>vm.runInContext(x,c);
check('actual client chooses nearby human not nearer AI',()=>{run('onlineAttack()');assert.deepEqual(JSON.parse(JSON.stringify(sent[0])),{kind:'attack',race:'r',side:-1,weapon:1});});
check('local retry throttle',()=>{run('onlineAttack()');assert.equal(sent.length,1);});
check('windup uses server time and cooldown',()=>{run(`onlineCombatEvent({race:'r',outcome:'windup',attacker:'a',target:'b',side:-1,weapon:1,duration:.45,due:1450,cooldown:2100})`);assert.equal(race.nextAttack,2100);assert(player.attack>0);assert.equal(player.pendingHit,false);});
check('remote attack animation and warning',()=>{run(`onlineCombatEvent({race:'r',outcome:'windup',attacker:'b',target:'a',side:1,weapon:2,duration:.55,due:1550,cooldown:2400})`);assert.equal(actor.weapon,2);assert(actor.attack>0);assert(say.at(-1).includes('来袭'));});
check('old race event ignored',()=>{run(`onlineCombatEvent({race:'old',outcome:'hit',attacker:'b',target:'a',cap:10,until:3000})`);assert.equal(player.v,60);});
check('server hit applies cap, flash and interrupts attack',()=>{run(`onlineCombatEvent({race:'r',outcome:'hit',attacker:'b',target:'a',cap:40,until:2150,side:1})`);assert.equal(player.v,40);assert.equal(player.attack,0);assert.equal(c.boostActive,false);assert.equal(race.slowUntil,2150);assert(c.flash>0);assert.equal(player.combatCue.kind,'received');});
check('snapshot updates warning and scores',()=>{room.players[1].combat.strike={target:'a',side:1,due:1400};room.players[0].combat={hits:2,received:1,until:2150,cap:40,cooldown:2100};run('syncOnlineCombat(window.roadOnline.room,1000)');assert.equal(race.hits,2);assert(hud.incoming);assert(hud.textContent.includes('左侧'));});
check('snapshot shows slow timer when no pending threat',()=>{room.players[1].combat.strike=null;run('syncOnlineCombat(window.roadOnline.room,1000)');assert(!hud.incoming);assert(hud.textContent.includes('受击减速'));});
check('pure mode sends no attacks',()=>{time=3000;race.combat=false;run('onlineAttack()');assert.equal(sent.length,1);});
check('finished player sends no attacks',()=>{race.combat=true;race.done=true;run('onlineAttack()');assert.equal(sent.length,1);});
console.log(`${count}/${count} client combat checks passed (actual functions in VM, no WebGL)`);
