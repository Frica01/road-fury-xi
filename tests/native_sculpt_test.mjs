import assert from 'node:assert/strict';
import fs from 'node:fs';
import {sculpt,sculptPose,SCULPT_IDS,SCULPT_LOD,PALETTE} from '../src/native-sculpt.js';
import {exportSculptGLB} from '../src/native-glb.js';
// Same-runtime repeat must be byte-identical; cross-runtime comparison allows
// only tiny floating-point rounding, never topology, names, material or animation changes.
function compareGLB(actual,committed){
 const unpack=bytes=>{const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),n=v.getUint32(12,true);assert.equal(v.getUint32(0,true),0x46546c67);assert.equal(v.getUint32(4,true),2);assert.equal(v.getUint32(8,true),bytes.length);assert.equal(v.getUint32(16,true),0x4e4f534a);assert.equal(v.getUint32(n+24,true),0x004e4942);assert.equal(v.getUint32(n+20,true),bytes.length-n-28);return {json:JSON.parse(Buffer.from(bytes.subarray(20,n+20)).toString()),bin:new DataView(bytes.buffer,bytes.byteOffset+n+28,bytes.length-n-28)};};
 const a=unpack(actual),b=unpack(committed);let maxDelta=0;
 const close=(x,y,label)=>{assert(Number.isFinite(x)&&Number.isFinite(y));const delta=Math.abs(x-y);maxDelta=Math.max(delta,maxDelta);assert(delta<=2e-6,label+': '+delta);};
 function compare(x,y,path=''){if(typeof x==='number'&&typeof y==='number'){if(/(?:translation|rotation|min|max)\./.test(path))close(x,y,path);else assert.equal(x,y,path);return;}if(x&&typeof x==='object'){assert(y&&typeof y==='object');assert.deepEqual(Object.keys(x),Object.keys(y),path);for(const k of Object.keys(x))compare(x[k],y[k],path+'.'+k);}else assert.equal(x,y,path);}
 compare(a.json,b.json);assert.equal(a.bin.byteLength,b.bin.byteLength);
 const used=new Uint8Array(a.bin.byteLength);
 for(const ac of a.json.accessors){const view=a.json.bufferViews[ac.bufferView],width=ac.componentType===5126?4:2,arity={SCALAR:1,VEC3:3,VEC4:4}[ac.type];assert([5123,5126].includes(ac.componentType)&&arity);for(let i=0;i<ac.count*arity;i++){const o=view.byteOffset+i*width;for(let k=0;k<width;k++)used[o+k]=1;if(width===4)close(a.bin.getFloat32(o,true),b.bin.getFloat32(o,true),'accessor '+ac.type);else assert.equal(a.bin.getUint16(o,true),b.bin.getUint16(o,true));}}
 for(let i=0;i<used.length;i++)if(!used[i])assert.equal(a.bin.getUint8(i),b.bin.getUint8(i),'padding');
 console.log('PASS cross-runtime GLB semantic equivalence max float delta='+maxDelta);
}
for(const id of SCULPT_IDS){
 let prior=0;
 for(const tier of ['low','mid','high']){
  const a=sculpt(id,tier);assert(a.triangles>prior&&a.triangles<90000);prior=a.triangles;assert(a.joints>=4);
  a.nodes.forEach((n,i)=>{assert(n.parent<i&&n.parent>=-1);assert(Math.abs(Math.hypot(...n.rotation)-1)<1e-6);if(!n.geometry)return;const g=n.geometry;assert(g.positions.length===g.normals.length&&g.indices.length%3===0);assert(Object.hasOwn(PALETTE,n.material));assert(g.positions.every(Number.isFinite)&&g.normals.every(Number.isFinite));assert(g.indices.every(x=>x<g.positions.length/3));for(let j=0;j<g.normals.length;j+=3)assert(Math.abs(Math.hypot(...g.normals.subarray(j,j+3))-1)<1e-5);});
  for(let i=0;i<120;i++)for(const n of a.nodes){const pose=sculptPose(n,{d:i*.1,v:40,raceSeconds:i/60,steer:.4});assert(pose.at.every(Number.isFinite));assert(Math.abs(Math.hypot(...pose.rotation)-1)<1e-6);}
  const bytes=exportSculptGLB(id,tier),v=new DataView(bytes.buffer),length=v.getUint32(12,true);assert.equal(v.getUint32(0,true),0x46546c67);assert.equal(v.getUint32(4,true),2);assert.equal(v.getUint32(8,true),bytes.length);const g=JSON.parse(Buffer.from(bytes.subarray(20,20+length)).toString());assert.equal(g.nodes.length,a.nodes.length);assert(g.meshes.length>0&&g.animations.length>0);assert.equal(v.getUint32(20+length+4,true),0x004e4942);assert.equal(g.buffers[0].byteLength,v.getUint32(20+length,true));for(const b of g.bufferViews)assert(b.byteOffset%4===0&&b.byteOffset+b.byteLength<=g.buffers[0].byteLength);
  assert.deepEqual(bytes,exportSculptGLB(id,tier),'same runtime exact regeneration');if(tier==='high')compareGLB(bytes,fs.readFileSync(new URL('../assets/native/'+id+'.glb',import.meta.url)));
  console.log('PASS native sculpt '+id+'/'+tier+' triangles='+a.triangles+' GLB bytes='+bytes.length);
 }
}

for(const tier of ['low','mid','high'])for(const n of sculpt('sport',tier).nodes.filter(x=>x.name.endsWith('-tread'))){const {positions:p,normals:v}=n.geometry;for(let i=0;i<p.length;i+=3){const radial=Math.hypot(p[i+1],p[i+2]),w=[p[i],p[i+1]*(radial-.32)/radial,p[i+2]*(radial-.32)/radial];assert((w[0]*v[i]+w[1]*v[i+1]+w[2]*v[i+2])/Math.hypot(...w)>.9,'outward tire normals');}}
