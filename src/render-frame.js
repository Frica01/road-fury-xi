// REBIRTH I: engine-neutral read-only boundary; never integrates physics or owns saves.
import {nativeRaceMount,nativeRaceMap} from './native-race-matrix.js';
export const LAB_VERSION='9.38.1';
export function labAllowed(location){
 return ['127.0.0.1','localhost','[::1]'].includes(location.hostname)&&new URLSearchParams(location.search).get('qa')==='1';
}
export function labRace(s){return s.running&&!s.online&&nativeRaceMap(s.map)&&s.raceType==='free'&&nativeRaceMount(s.mount);}
export function raceFrame({d,x,v,jumpY,down,contacts,mount,map,raceType,running,online,nitro,steer,raceSeconds,slip=0,jumpV=0,boost=false,active=false,reduced=false}){
 if(![d,x,v,jumpY,down,contacts,nitro,steer,raceSeconds,slip,jumpV].every(Number.isFinite))throw Error('Non-finite race frame');
 return Object.freeze({d,x,v,jumpY,down,contacts,mount,map,raceType,running:!!running,online:!!online,nitro,steer,raceSeconds,slip,jumpV,boost:!!boost,active:!!active,reduced:!!reduced});
}
export function bufferDescriptor(g){
 const p=g.getAttribute('position'),n=g.getAttribute('normal'),c=g.getAttribute('color'),uv=g.getAttribute('uv'),index=g.index;
 if(!p||p.itemSize!==3||[p,n,c,uv,index].some(a=>a?.isInterleavedBufferAttribute))return null;
 if(n&&(n.itemSize!==3||n.count!==p.count)||c&&(![3,4].includes(c.itemSize)||c.count!==p.count)||uv&&(uv.itemSize!==2||uv.count!==p.count))return null;
 const start=g.drawRange?.start||0,count=Math.min(index?.count??p.count,g.drawRange?.count??Infinity);
 if(start!==0||count!==(index?.count??p.count)||count%3!==0)return null;
 return {id:[g.uuid,p.version,n?.version,c?.version,uv?.version,index?.version,p.count,count].join(':'),positions:p.array,normals:n?.array||null,colors:c?.array||null,colorSize:c?.itemSize||0,uvs:uv?.array||null,indices:index?.array||null,vertices:p.count,triangles:count/3};
}
export function frameContract(f){
 if(!labRace(f.state)||!f.camera||!Array.isArray(f.meshes)||!f.meshes.length||!f.pixels.every(n=>Number.isInteger(n)&&n>0))throw Error('Invalid/empty lab frame');
 return f;
}
