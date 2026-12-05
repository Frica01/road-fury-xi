import assert from 'node:assert/strict';
import {sculpt,sculptPose,SCULPT_LOD,PALETTE} from '../src/native-sculpt.js';
import {NATIVE_RACE_MATRIX,FLIGHT_EVOLUTION_MOUNTS,EVOLUTION_MOUNTS} from '../src/native-race-matrix.js';
import {motionProfile} from '../src/native-motion-data.js';
assert.equal(FLIGHT_EVOLUTION_MOUNTS.length,6);assert.equal(EVOLUTION_MOUNTS.length,10);
assert.equal(NATIVE_RACE_MATRIX.filter(x=>x.stage===2).length,6);assert.equal(NATIVE_RACE_MATRIX.filter(x=>!x.raceCandidate).length,10);
const near=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const origin=(nodes,node)=>{let pos=[...node.at];for(let i=node.parent;i>=0;i=nodes[i].parent){assert.deepEqual(nodes[i].rotation,[0,0,0,1]);pos=pos.map((v,k)=>v+nodes[i].at[k]);}return pos;};
const key={cloud:'sculpted-cloud',sword:'tempered-blade',broom:'bundled-bristles',carpet:'woven-carpet-surface',owl:'aerial-body',eagle:'aerial-body'};
for(const id of FLIGHT_EVOLUTION_MOUNTS){
 let prior=0;
 for(const tier of Object.keys(SCULPT_LOD)){
  const a=sculpt(id,tier),b=sculpt(id,tier,true);
  assert(a.evolution===false&&b.evolution===true);assert.deepEqual(a,sculpt(id,tier));
  assert(b.triangles>prior&&b.triangles<90000&&b.triangles<=a.triangles*1.18,id+' budget');prior=b.triangles;
  const map=new Map(b.nodes.map(n=>[n.name,n]));assert.equal(map.size,b.nodes.length);
  assert.notDeepEqual(map.get(key[id]).geometry.positions,a.nodes.find(n=>n.name===key[id]).geometry.positions);
  for(const [i,n] of b.nodes.entries()){
   assert(n.parent<i&&n.parent>=-1);
   if(n.geometry){const g=n.geometry;assert(Object.hasOwn(PALETTE,n.material)&&g.positions.every(Number.isFinite)&&g.indices.every(k=>k<g.positions.length/3));for(let j=0;j<g.normals.length;j+=3)assert(Math.abs(Math.hypot(...g.normals.subarray(j,j+3))-1)<1e-5);}
   for(let step=0;step<60;step++){const q=sculptPose(n,{d:step*.15,v:35,raceSeconds:step/60,steer:.3});assert(q.at.every(Number.isFinite)&&Math.abs(Math.hypot(...q.rotation)-1)<1e-6);}
  }
  const root=map.get('rider-root');assert.equal(b.nodes[root.parent].name,id==='owl'||id==='eagle'?'bird-flight':'levitation');
  for(const k of ['L','R']){
   const side=k==='L'?-1:1;
   if(id==='owl'||id==='eagle'){assert(near(origin(b.nodes,map.get('glove-'+k)),origin(b.nodes,map.get('talon'+side)))<.035,id+' talon contact');const wing=map.get('wing-'+k);assert(wing.evolutionWing&&Math.abs(wing.evolutionWing.amplitude)<=.24);assert.notDeepEqual(sculptPose(wing,{raceSeconds:0}),sculptPose(wing,{raceSeconds:.23}));}
   else if(id==='cloud'||id==='broom')assert(near(origin(b.nodes,map.get('glove-'+k)),origin(b.nodes,map.get('grip'+side)))<.035,id+' hand contact');
   else{const boot=origin(b.nodes,map.get('boot-'+k));const deck=id==='sword'?.485:.472;assert(Math.abs(boot[1]-.095-deck)<.026,id+' deck contact');}
  }
  const fx=motionProfile({mount:id,active:true,v:60,slip:1.2,jumpY:0,boost:true},tier);assert.equal(fx.smokeCount+fx.flameCount,0);
  assert(motionProfile({mount:id,active:true,v:60,slip:1.2,jumpY:0,boost:true,reduced:true},tier).fovDelta===0);
  console.log('PASS evolved flight '+id+'/'+tier+' triangles '+a.triangles+' -> '+b.triangles+'; contact/pose and no generic exhaust');
 }
}
const owl=sculpt('owl','low',true),eagle=sculpt('eagle','low',true);
assert.notDeepEqual(owl.nodes.find(n=>n.name==='wing-L').evolutionWing,eagle.nodes.find(n=>n.name==='wing-L').evolutionWing);
