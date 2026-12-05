// Deterministic GLB 2.0 exporter for authored rigid-node art; no runtime loader or external asset.
import {sculpt,sculptPose,PALETTE} from './native-sculpt.js';
export function exportSculptGLB(id,tier='high'){
 const asset=sculpt(id,tier),g={asset:{version:'2.0',generator:'ROAD FURY XI native sculpt v1'},scene:0,scenes:[{nodes:[0]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[{byteLength:0}],animations:[]},blocks=[];let size=0;
 const align=n=>(n+3)&~3;
 function accessor(values,type,component,target,minmax=false){
  const count=values.length/({SCALAR:1,VEC3:3,VEC4:4}[type]),width=component===5126?4:2,bytes=new Uint8Array(align(values.length*width)),view=new DataView(bytes.buffer);
  for(let i=0;i<values.length;i++)if(width===4)view.setFloat32(i*4,values[i],true);else view.setUint16(i*2,values[i],true);
  const b=g.bufferViews.push({buffer:0,byteOffset:size,byteLength:values.length*width,...(target?{target}:{})})-1;blocks.push(bytes);size+=bytes.length;
  const a={bufferView:b,componentType:component,count,type};
  if(minmax){const k=values.length/count;a.min=Array(k).fill(Infinity);a.max=Array(k).fill(-Infinity);for(let i=0;i<values.length;i++){a.min[i%k]=Math.min(a.min[i%k],values[i]);a.max[i%k]=Math.max(a.max[i%k],values[i]);}}
  return g.accessors.push(a)-1;
 }
 const mats=new Map();
 for(const n of asset.nodes){const node={name:n.name,translation:n.at,rotation:n.rotation};if(n.geometry){if(!mats.has(n.material)){const p=PALETTE[n.material];mats.set(n.material,g.materials.push({name:n.material,pbrMetallicRoughness:{baseColorFactor:[...p.c,1],metallicFactor:p.metal,roughnessFactor:p.rough}})-1);}
  const geo=n.geometry;node.mesh=g.meshes.push({name:n.name,primitives:[{attributes:{POSITION:accessor(geo.positions,'VEC3',5126,34962,true),NORMAL:accessor(geo.normals,'VEC3',5126,34962)},indices:accessor(geo.indices,'SCALAR',5123,34963),material:mats.get(n.material)}]})-1;
 }const index=g.nodes.push(node)-1;if(n.parent>=0)(g.nodes[n.parent].children??=[]).push(index);}
 const moving=asset.nodes.map((n,index)=>({n,index})).filter(x=>x.n.motion);
 if(moving.length){const time=Float32Array.from({length:25},(_,i)=>i/24),input=accessor(time,'SCALAR',5126,0,true),anim={name:'rig-motion-sample',samplers:[],channels:[]};
  for(const {n,index} of moving){const path=['bob','float'].includes(n.motion)?'translation':'rotation',values=[];for(const t of time){const p=sculptPose(n,{d:t*.92,v:8,raceSeconds:t*TAU_FOR_CLIP(),steer:0});values.push(...(path==='translation'?p.at:p.rotation));}const output=accessor(Float32Array.from(values),path==='rotation'?'VEC4':'VEC3',5126,0);anim.channels.push({sampler:anim.samplers.push({input,output,interpolation:'LINEAR'})-1,target:{node:index,path}});}
  g.animations.push(anim);
 }
 g.buffers[0].byteLength=size;const json=JSON.stringify(g),jsonLength=align(json.length),out=new Uint8Array(12+8+jsonLength+8+size),v=new DataView(out.buffer);
 v.setUint32(0,0x46546c67,true);v.setUint32(4,2,true);v.setUint32(8,out.length,true);v.setUint32(12,jsonLength,true);v.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+jsonLength);for(let i=0;i<json.length;i++)out[20+i]=json.charCodeAt(i);let offset=20+jsonLength;v.setUint32(offset,size,true);v.setUint32(offset+4,0x004e4942,true);offset+=8;for(const b of blocks){out.set(b,offset);offset+=b.length;}return out;
}
function TAU_FOR_CLIP(){return Math.PI*2/6;}
