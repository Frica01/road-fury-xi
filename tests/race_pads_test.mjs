import assert from 'node:assert/strict';
import {racePads,padState,padContact,padStep,padNear,worldStations} from '../src/drive-feel.js';
import {crossings} from '../src/crossings.js';
import {roadSurface} from '../src/routes.js';
const maps=['road','rift','jungle','india','tibet','desert','cyber','heaven','lava','alien','candy','ocean','sakura','egypt','moon','giant','tropical','carnival'];
const point=(d,x,y=0)=>({d,x,y});
for(const map of maps)for(const mode of ['item','classic','survival','free'])for(const distance of [3000,6000]){
 const pads=racePads(map,mode,distance);
 assert.equal(pads.length,distance===3000?10:20);
 for(const p of pads){
  assert(p.end-p.start===20&&p.half===1.25&&Math.abs(p.x)===3.9&&p.end<=distance-140);
  assert.equal(roadSurface(map,p.start,p.x).id,'main');
  assert(Math.abs(p.x)-p.half>2.5);
  for(const g of crossings(map))assert(p.end+50<g.start||p.start-50>g.end);
  assert(p.end+50<1250||p.start-50>1250);
  for(let d=750;d<distance;d+=750)assert(p.end+50<d||p.start-50>d);
  for(const s of worldStations(map,mode))assert(p.end<s.start||p.start>s.end);
 }
}
for(const mode of ['time','pure'])assert.deepEqual(racePads('road',mode,6000),[]);
assert.deepEqual(racePads('road','item',6000,true),[]);
const pads=racePads('road','item',3000),[boost,slow]=pads;
assert(padNear(pads,boost.start-10,10));assert(!padNear(pads,boost.start-11,10));
for(const hz of [30,60,120])for(const p of [boost,slow]){
 const state=padState(),other=padState();let speed=80,otherSpeed=80,hit=0,d=p.start-4;
 for(let i=0;i<hz;i++){const next=d+speed/hz;
  const a=padStep(pads,state,point(d,p.x),point(next,p.x),speed,1/hz),b=padStep(pads,other,point(d,p.x),point(next,p.x),otherSpeed,1/hz);
  speed=a.speed;otherSpeed=b.speed;hit+=Number(!!a.hit);assert.equal(speed,otherSpeed);d=next;}
 assert.equal(hit,1);assert.equal(speed,p.kind==='boost'?100:56);
 assert.equal(state.used.size,1);assert.equal(padStep(pads,state,point(p.start-3,p.x),point(p.end+1,p.x),speed,1/hz).speed,speed);
}
assert(padContact(boost,point(boost.start-3,boost.x),point(boost.end+3,boost.x)));
assert(!padContact(boost,point(boost.start-3,0),point(boost.end+3,0)));
assert(!padContact(boost,point(boost.start-3,boost.x,2),point(boost.end+3,boost.x,2)));
assert(!padContact(boost,point(boost.end+3,boost.x),point(boost.start-3,boost.x)));
assert(padContact(boost,point(boost.start-2,0),point(boost.start+8,boost.x)));
assert(padContact(boost,point(boost.start-2,boost.x,1),point(boost.end+2,boost.x,0)));
for(const speed of [0,4,-5])assert.equal(padStep(pads,padState(),point(boost.start-1,boost.x),point(boost.end+1,boost.x),speed,.016).hit,null);
const state=padState(),from=point(boost.start-1,boost.x),to=point(boost.end+1,boost.x);
assert.equal(padStep(pads,state,from,to,90,.016,true).hit,null);
assert.equal(state.used.size,0);
assert.equal(padStep(pads,state,from,to,90,.016).speed,105);
assert.equal(padStep(pads,padState(),from,to,108,.016).speed,108);
assert.equal(padStep(pads,state,to,to,105,0).speed,105);assert.equal(state.remaining,2);
for(let i=0;i<21;i++)padStep(pads,state,to,to,105,.1);
assert.equal(state.remaining,0);assert.equal(state.kind,'');
console.log('PASS FUN REVOLUTION II fixed safety layout, mode isolation, swept 3-axis contact, once per rider, cap, reverse, airborne, pause and equal AI/player effects');
