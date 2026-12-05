import assert from 'node:assert/strict';
import {sculpt,sculptPose,SCULPT_LOD,PALETTE} from '../src/native-sculpt.js';
import {NATIVE_RACE_MATRIX,EVOLUTION_MOUNTS} from '../src/native-race-matrix.js';
import {mountProfiles} from '../src/vehiclefx.js';
assert.deepEqual(NATIVE_RACE_MATRIX.map(x=>x.id),mountProfiles.map(x=>x.id));
assert.equal(NATIVE_RACE_MATRIX.filter(x=>!x.raceCandidate).length,16);
const worldAt=(nodes,n)=>{let out=[...n.at];for(let p=n.parent;p>=0;p=nodes[p].parent){const parent=nodes[p];assert.deepEqual(parent.rotation,[0,0,0,1]);out=out.map((v,i)=>v+parent.at[i]);}return out;};
for(const id of EVOLUTION_MOUNTS){
 let prior=0;
 for(const tier of Object.keys(SCULPT_LOD)){
  const a=sculpt(id,tier),b=sculpt(id,tier,true),a2=sculpt(id,tier);
  assert.equal(a.evolution,false);assert.equal(b.evolution,true);assert.deepEqual(a,a2);
  assert(b.triangles>prior&&b.triangles<90000);prior=b.triangles;
  assert(b.triangles<=a.triangles*1.18,id+' excessive geometry growth');
  const byName=new Map(b.nodes.map(n=>[n.name,n]));assert.equal(byName.size,b.nodes.length);
  for(const [i,n] of b.nodes.entries()){
   assert(n.parent<i&&n.parent>=-1);
   if(n.geometry){const g=n.geometry;assert(g.positions.every(Number.isFinite)&&g.normals.every(Number.isFinite)&&g.indices.every(k=>k<g.positions.length/3)&&Object.hasOwn(PALETTE,n.material));for(let j=0;j<g.normals.length;j+=3)assert(Math.abs(Math.hypot(...g.normals.subarray(j,j+3))-1)<1e-5);}
   for(let step=0;step<60;step++){const p=sculptPose(n,{d:step*.11,v:35,raceSeconds:step/60,steer:.5});assert(p.at.every(Number.isFinite)&&Math.abs(Math.hypot(...p.rotation)-1)<1e-6);}
  }
  for(const k of ['L','R']){
   const hand=worldAt(b.nodes,byName.get('glove-'+k));const grip=worldAt(b.nodes,byName.get(id==='horse'?'grip'+(k==='L'?-1:1):'contact-grip-'+k));
   assert(Math.hypot(...hand.map((x,i)=>x-grip[i]))<.035,id+' rider grip mismatch '+k);
  }
  if(id==='horse'){const phases=b.nodes.filter(n=>n.name.startsWith('fore-leg-')||n.name.startsWith('hind-leg-')).map(n=>n.evolutionPhase);assert.equal(new Set(phases).size,4);}
  assert.notDeepEqual(b.nodes.find(n=>n.name==='helmet').geometry.positions,a.nodes.find(n=>n.name==='helmet').geometry.positions);
  console.log('PASS evolved '+id+'/'+tier+' triangles '+a.triangles+' -> '+b.triangles+'; grip contact and finite poses');
 }
}
