import assert from 'node:assert/strict';
import {WORLD_PROFILES,NATIVE_WORLDS,nativeRoad,roadMatches,nativeWorldChunk,worldPlan} from '../src/native-world-data.js';
import {terrainProfile,elevation} from '../src/terrain.js';
import {roadCenter,lateralLift} from '../src/roadshape.js';
import {roadBounds} from '../src/routes.js';
import {crossingAt} from '../src/crossings.js';
assert.equal(Object.keys(WORLD_PROFILES).length,18);
for(const id of Object.keys(WORLD_PROFILES))for(let d=0;d<=6000;d+=40){
 const a=nativeWorldChunk(id,d),b=nativeWorldChunk(id,d+40);
 for(const [i,g] of a.ridges.entries()){const row=g.positions.length/9;assert(g.positions.every(Number.isFinite)&&g.normals.every(Number.isFinite));assert.deepEqual(g.positions.slice(-row),b.ridges[i].positions.slice(0,row));assert.deepEqual(g.colors.slice(-row/3*4),b.ridges[i].colors.slice(0,row/3*4));for(let j=1;j<g.normals.length;j+=3)assert(g.normals[j]>0);}
 for(const p of a.plants){const b=roadBounds(id,p.d);assert(Math.abs(p.offset)-p.radius>=Math.max(Math.abs(b.min),Math.abs(b.max))+12);}
}
for(const id of NATIVE_WORLDS)for(let d=-100;d<6200;d+=10){
 const g=nativeRoad(id,d);if(crossingAt(id,d+5)){assert.equal(g,null);continue;}assert(g&&g.positions.length===45&&g.indices.length===48);
 for(let i=0;i<5;i++)for(let j=0;j<3;j++){const z=d+i*2.5,x=[-7,0,7][j],k=(i*3+j)*3,expected=[roadCenter(z,id)+x,elevation(z,terrainProfile(id,true))+lateralLift(id,z,x),-z];for(let a=0;a<3;a++)assert(Math.abs(g.positions[k+a]-expected[a])<.001);}
 assert(roadMatches(g,g));const bad={...g,positions:g.positions.slice()};bad.positions[0]+=.01;assert(!roadMatches(g,bad));
}
let live=[],created=0,retired=0;
for(const d of [...Array.from({length:2000},(_,i)=>i*10),100,6000,20,15000,-40,0]){const p=worldPlan(d,live);created+=p.create.length;retired+=p.evict.length;live=p.wanted;assert.equal(live.length,9);assert.equal(created-retired,9);}
console.log('PASS 18 world profiles, source road samples, gap exclusion, seams, clearance and bounded streaming');
