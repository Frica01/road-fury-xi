import assert from 'node:assert/strict';
import {RIDES,LENGTH,LIMIT,STEP,GATES,HAMMERS,createRace,stepRace,activate,flight,routeAt,rank,canLaunch} from '../src/fun/logic.js';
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

// POSSIBILITY: compare the two choices from identical gate-crossing state; no new permanent rewards.
for(const id of Object.keys(RIDES)){
 const gate=(variant='possibility',x=RIDES[id].lane)=>{const s=createRace(id,variant),p=s.player;p.d=GATES[0]-.1;p.x=x;p.v=25;stepRace(s,{skill:true});return s;};
 const keep=gate(),spend=structuredClone(keep),classic=gate('classic');assert.equal(keep.player.gates,1);assert(canLaunch(keep.player));assert(!canLaunch(classic.player));assert(!activate(keep.player));
 const cooldown=spend.player.cooldown;stepRace(spend,{skill:true});assert.equal(spend.player.launches,1);assert.equal(spend.player.active,0);assert.equal(spend.player.burst,.95);assert(Math.abs(spend.player.cooldown-(cooldown-STEP))<1e-10);assert(!canLaunch(spend.player));assert(spend.events.some(e=>e.kind==='launch'));stepRace(spend,{skill:true});assert.equal(spend.player.launches,1);
 for(let i=0;i<40;i++){stepRace(spend);stepRace(keep);}assert(spend.player.d>keep.player.d);assert(keep.player.active>0);assert.equal(flight(spend.player),0);if(id==='carpet')assert(flight(keep.player)>1);
 const wrong=gate('possibility',id==='duck'?5:-5);assert.equal(wrong.player.gates,0);assert(!canLaunch(wrong.player));stepRace(wrong,{skill:true});assert.equal(wrong.player.launches,0);
 const expired=gate();expired.player.active=.18;stepRace(expired,{skill:true});assert.equal(expired.player.launches,0);assert.equal(expired.player.token,false);
 const replay=createRace(id,'possibility');assert.equal(replay.player.launches,0);assert.equal(replay.player.token,false);
 const c=createRace(id,'possibility'),d=createRace(id,'possibility');for(let i=0;i<5400&&!c.done;i++){const input={steer:Math.sin(i/90),skill:i%390===0||canLaunch(c.player)};stepRace(c,input);stepRace(d,input);}assert(c.done&&c.time<=LIMIT);assert.deepEqual(c,d);
 console.log('PASS POSSIBILITY launch/keep/miss/expiry/replay/determinism: '+id, 'extra distance', (spend.player.d-keep.player.d).toFixed(2));
}
const stay=createRace('carpet','possibility'),burn=createRace('carpet','possibility');for(const s of [stay,burn]){s.player.d=GATES[0]-.1;s.player.x=5.25;s.player.v=25;stepRace(s,{skill:true});}stepRace(burn,{skill:true});for(let i=0;i<25;i++){stepRace(burn);stepRace(stay);}for(const s of [stay,burn]){s.player.d=HAMMERS[0].d-.1;s.player.x=0;s.player.v=30;s.time=0;stepRace(s);}assert.equal(stay.player.hitCount,0);assert.equal(burn.player.hitCount,1);assert.equal(burn.player.burst,0);assert.equal(flight({id:'carpet',active:0}),0);assert.throws(()=>createRace('cart','bad'));
console.log('PASS POSSIBILITY flight vs catapult collision and lobby pose');
