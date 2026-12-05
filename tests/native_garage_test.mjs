import assert from 'node:assert/strict';
import {mountProfiles} from '../src/vehiclefx.js';
import {sculpt,sculptPose,NATIVE_ASSET_IDS,SCULPT_IDS} from '../src/native-sculpt.js';
import {ART_POSTURES,EXTRA_ART_IDS} from '../src/native-garage-art.js';
import {exportSculptGLB} from '../src/native-glb.js';
assert.equal(EXTRA_ART_IDS.length,17);assert.equal(NATIVE_ASSET_IDS.length,21);
assert.deepEqual(new Set(NATIVE_ASSET_IDS.filter(x=>x!=='rider')),new Set(mountProfiles.map(p=>p.id)));
const signatures=new Set();let checks=0;
for(const profile of mountProfiles){const id=profile.id;assert.equal(ART_POSTURES[id],profile.posture);let previous=0;
 for(const tier of ['low','mid','high']){
 const a=sculpt(id,tier);assert(a.triangles>previous&&a.triangles<90000);previous=a.triangles;
 if(tier==='high'){const sig=a.nodes.filter(n=>n.geometry).map(n=>n.name+':'+n.at.join(',')).join('|');assert(!signatures.has(sig));signatures.add(sig);}
 for(const [i,n] of a.nodes.entries()){assert(n.parent<i);assert(Math.abs(Math.hypot(...n.rotation)-1)<1e-6);
 if(n.geometry){const g=n.geometry;assert(g.positions.every(Number.isFinite)&&g.normals.every(Number.isFinite)&&g.indices.every(k=>k<g.positions.length/3));for(let j=0;j<g.normals.length;j+=3)assert(Math.abs(Math.hypot(...g.normals.subarray(j,j+3))-1)<1e-5);}
 for(let j=0;j<60;j++){const p=sculptPose(n,{d:j*.13,v:40,raceSeconds:j/60,steer:.4});assert(p.at.every(Number.isFinite)&&Math.abs(Math.hypot(...p.rotation)-1)<1e-6);checks++;}
 }
 if(tier==='high'){const u=exportSculptGLB(id),v=new DataView(u.buffer),n=v.getUint32(12,true),j=JSON.parse(Buffer.from(u.subarray(20,20+n)).toString());assert.equal(v.getUint32(0,true),0x46546c67);assert.equal(v.getUint32(8,true),u.length);assert.equal(j.nodes.length,a.nodes.length);assert(j.animations.length&&j.bufferViews.every(b=>b.byteOffset%4===0&&b.byteOffset+b.byteLength<=j.buffers[0].byteLength));}
 }}
assert.equal(signatures.size,20);console.log('PASS 20 native mount IDs, 60 LOD assets, original postures, unique rigs, GLB exports and '+checks+' poses');
