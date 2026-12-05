import assert from 'node:assert/strict';
import {sameGeometry,createGeometryAliases,batchable,planBridge,summarizeSamples} from '../src/bridge-performance.js';
const g=(id,x=1)=>({id,vertices:3,triangles:1,colorSize:0,positions:new Float32Array([0,0,0,x,0,0,0,1,0]),normals:new Float32Array([0,0,1,0,0,1,0,0,1]),indices:new Uint16Array([0,1,2]),colors:null});
const m={id:'m',alpha:1,transparent:false,depthWrite:true},matrix=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e=(id,geometry,over={})=>({id,geometry,material:m,matrix:[...matrix],hero:false,ground:false,roadStart:null,...over});
assert(sameGeometry(g('a'),g('b')));assert(!sameGeometry(g('a'),g('b',2)));assert(!sameGeometry({...g('a'),uvs:new Float32Array([0,0,1,0,0,1])},{...g('b'),uvs:new Float32Array([0,0,.5,0,0,1])}));
assert(!sameGeometry(g('a'),{...g('b'),indices:new Uint32Array([0,1,2])}));
for(const flags of [{transparent:true},{textured:true},{wireframe:true},{depthWrite:false},{alphaTest:.1},{alpha:.9}])assert(!batchable(e('a',g('a'),{material:{...m,...flags}})));
for(const flags of [{hero:true},{ground:true},{roadStart:0},{prayerFlag:true}])assert(!batchable(e('a',g('a'),flags)));
for(const [i,x] of [[0,-1],[0,2],[4,.2],[3,.1],[0,0]])assert(!batchable(e('a',g('a'),{matrix:matrix.map((v,j)=>i===j?x:v)})));
assert(batchable(e('a',g('a'),{matrix:matrix.map((v,i)=>i===12?45:v)})));
const rows=[e('a',g('a')),e('b',g('b')),e('c',g('c')),e('d',g('d',2)),e('ground',g('e'),{ground:true}),e('alpha',g('f'),{material:{...m,transparent:true}}),e('hero',g('h'),{hero:true}),e('mirror',g('i'),{matrix:matrix.map((x,i)=>i===0?-1:x)})];
const registry=createGeometryAliases(()=>0); // deliberately collide fingerprints
let p=planBridge(rows,registry,true);assert.equal(p.audit.uniqueGeometries,2);assert.equal(p.audit.aliases,6);assert.equal(p.audit.batches,1);assert.equal(p.audit.instances,3);assert.equal(p.rows.length,6);
assert.deepEqual(new Set(p.rows.flatMap(r=>r.members?r.members.map(e=>e.id):[r.entry.id])),new Set(rows.map(e=>e.id)));
p=planBridge(rows,registry,true);assert.equal(p.audit.hashes+p.audit.comparisons,0);
assert.equal(planBridge(rows,registry,false).rows.length,8);assert.equal(registry.audit().sourceGeometries,0);
for(let i=0;i<2006;i++){const z=Array.from({length:12},(_,j)=>e('id'+(i+j),g('g'+(i+j),1+(i+j)%3)));const a=planBridge(z,registry,true).audit;assert.equal(a.sourceGeometries,12);assert.equal(a.uniqueGeometries,3);assert.equal(a.batches,3);assert.equal(a.instances,12);assert.equal(a.savedOwners,9);}
const noBatch=planBridge(rows,registry,true,'no-batch');assert.equal(noBatch.audit.batches,0);assert.equal(noBatch.audit.uniqueGeometries,2);assert.deepEqual(noBatch.rows.map(r=>r.entry.id),rows.map(r=>r.id));
const noAlias=planBridge(rows,registry,true,'no-alias');assert.equal(noAlias.audit.aliases,0);assert.equal(noAlias.audit.sourceGeometries,8);assert.equal(noAlias.audit.uniqueGeometries,8);assert.equal(noAlias.audit.batches,0);
const noCache=planBridge(rows,registry,true,'no-cache');assert.equal(noCache.audit.batches,1);assert.equal(noCache.audit.uniqueGeometries,2);
// Same geometry and material as batchable objects: preserve every flag owner, while other objects still batch.
const flags=Array.from({length:12},(_,i)=>e('flag'+i,g('flagGeo'+i),{prayerFlag:true,matrix:matrix.map((v,j)=>j===12?i:v)}));
const mixed=planBridge([...rows,...flags],registry,true);assert.equal(mixed.audit.batches,1);assert.equal(mixed.audit.instances,3);assert.equal(mixed.audit.uniqueGeometries,2);
assert.deepEqual(mixed.rows.filter(r=>r.entry.prayerFlag).map(r=>r.entry.id),flags.map(e=>e.id));assert(mixed.rows.filter(r=>r.entry.prayerFlag).every(r=>!r.members));
assert(mixed.rows.every(r=>!r.members||r.members.every(e=>!e.prayerFlag)));
registry.clear();assert.equal(registry.audit().sourceGeometries,0);
assert.deepEqual(summarizeSamples([8,7,6,5,4,3,2,1]),{samples:8,p50:4,p95:8,p99:8,min:1,max:8});
console.log('PASS exact geometry equivalence, hash collision, conservative batches, 2006 bounded streaming frames and sample statistics');
