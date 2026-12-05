import assert from 'node:assert/strict';
import {RIDES,LENGTH,LIMIT,STEP,GATES,HAMMERS,createRace,stepRace,activate,flight,routeAt,rank} from '../src/fun/logic.js';
assert.equal(Object.keys(RIDES).length,3);assert.equal(routeAt(-5),'duck');assert.equal(routeAt(5),'carpet');assert.equal(routeAt(0),'cart');
for(const id of Object.keys(RIDES)){
 const s=createRace(id),p=s.player;p.d=GATES[0]-.1;p.x=RIDES[id].lane;p.v=25;
 stepRace(s,{skill:true});assert.equal(p.gates,1);assert(p.cooldown>0);assert(!activate(p));assert.equal(flight(p)>1,id==='carpet');
 const other=createRace(id);other.player.d=GATES[0]-.1;other.player.x=id==='duck'?5:-5;other.player.v=25;stepRace(other,{skill:true});assert.equal(other.player.gates,0);
 const a=createRace(id),b=createRace(id);for(let i=0;i<5400&&!a.done;i++){const input={steer:Math.sin(i/90),skill:i%390===0};stepRace(a,input);stepRace(b,input);}assert(a.done);assert.deepEqual(a,b);assert(a.time<=LIMIT&&a.player.d<=LENGTH&&rank(a)>=1&&rank(a)<=4);
 const replay=createRace(id);assert.equal(replay.player.d,0);assert.equal(replay.player.cooldown,0);
 console.log('PASS PROJECT FUN route, cooldown, deterministic 90s and replay: '+id);
}
const a=createRace('cart');a.player.d=HAMMERS[0].d-.1;a.player.v=25;a.player.x=0;stepRace(a,{});assert(a.player.hitCount===1&&a.player.stun>0);
const b=createRace('carpet');b.player.d=HAMMERS[0].d-.1;b.player.v=25;b.player.x=0;stepRace(b,{skill:true});assert.equal(b.player.hitCount,0);
assert.throws(()=>stepRace(createRace('duck'),{},.1));console.log('PASS PROJECT FUN obstacle and flight collision contract');
