import assert from 'node:assert/strict';
import {sculpt,sculptPose,SCULPT_LOD,PALETTE} from '../src/native-sculpt.js';
import {NATIVE_RACE_MATRIX,MACHINE_EVOLUTION_MOUNTS,COMEDY_EVOLUTION_MOUNTS} from '../src/native-race-matrix.js';
import {motionProfile} from '../src/native-motion-data.js';
const ids=[...MACHINE_EVOLUTION_MOUNTS,...COMEDY_EVOLUTION_MOUNTS];
assert.equal(ids.length,10);assert.equal(NATIVE_RACE_MATRIX.filter(x=>x.stage===3).length,10);assert(NATIVE_RACE_MATRIX.every(x=>x.raceCandidate));
const key={cruiser:'long-teardrop-tank',hover:'hover-fuselage',trike:'three-wheel-shell',shuttle:'dart-fuselage',chair:'ergonomic-back',fish:'streamlined-fish',toilet:'cistern',banana:'banana-cargo',cart:'cargo-floor',bath:'enameled-tub-shell'};
function rotate(v,q){const [x,y,z,w]=q,[a,b,c]=v,tx=2*(y*c-z*b),ty=2*(z*a-x*c),tz=2*(x*b-y*a);return [a+w*tx+y*tz-z*ty,b+w*ty+z*tx-x*tz,c+w*tz+x*ty-y*tx];}
function point(nodes,i,state){let v=[0,0,0];while(i>=0){const n=nodes[i],p=sculptPose(n,state);v=rotate(v,p.rotation).map((x,k)=>x+p.at[k]);i=n.parent;}return v;}
for(const id of ids){let last=0;for(const tier of Object.keys(SCULPT_LOD)){
 const a=sculpt(id,tier),b=sculpt(id,tier,true);assert(!a.evolution&&b.evolution);assert.deepEqual(a,sculpt(id,tier));
 assert(b.triangles>last&&b.triangles<90000&&b.triangles<=a.triangles*1.18,id+' budget');last=b.triangles;
 const map=new Map(b.nodes.map((n,i)=>[n.name,i]));assert.equal(map.size,b.nodes.length);
 assert.notDeepEqual(b.nodes[map.get(key[id])].geometry.positions,a.nodes.find(n=>n.name===key[id]).geometry.positions);
 for(const [i,n] of b.nodes.entries()){assert(n.parent<i&&n.parent>=-1);if(n.geometry){const g=n.geometry;assert(Object.hasOwn(PALETTE,n.material)&&g.positions.every(Number.isFinite)&&g.indices.every(k=>k<g.positions.length/3));for(let j=0;j<g.normals.length;j+=3)assert(Math.abs(Math.hypot(...g.normals.subarray(j,j+3))-1)<1e-5);}
 for(let step=0;step<60;step++){const q=sculptPose(n,{d:step*.13,v:35,raceSeconds:step/60,steer:.3});assert(q.at.every(Number.isFinite)&&Math.abs(Math.hypot(...q.rotation)-1)<1e-6);}}
 for(const k of ['L','R']){const side=k==='L'?-1:1;
 if(id==='fish'||id==='cart'){const foot=point(b.nodes,map.get('boot-'+k),{});assert(Math.abs(foot[1]-.095-(id==='fish'?1.065:.44))<.035,id+' deck contact');}
 else{const hand=point(b.nodes,map.get('glove-'+k),{}),grip=point(b.nodes,map.get('grip'+side),{});assert(Math.hypot(...hand.map((x,i)=>x-grip[i]))<.035,id+' grip contact');}
 if(id==='banana')for(let step=0;step<60;step++){const state={d:step*.035,v:25};const boot=point(b.nodes,map.get('boot-'+k),state),pedal=point(b.nodes,map.get('pedal'+side),state);assert(Math.hypot(boot[0]-pedal[0],boot[1]-.095-pedal[1],boot[2]-pedal[2])<.035,'pedal contact '+step);}
 }
 const fx=motionProfile({mount:id,active:true,v:60,slip:1.2,jumpY:0,boost:true},tier);if(!['cruiser','trike'].includes(id))assert.equal(fx.flameCount,0);if(['hover','shuttle','fish'].includes(id))assert.equal(fx.smokeCount,0);
 console.log('PASS evolved machine/comedy '+id+'/'+tier+' triangles '+a.triangles+' -> '+b.triangles);
}}
