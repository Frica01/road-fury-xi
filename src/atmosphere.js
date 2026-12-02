import * as THREE from 'three';
import {particlePosition,weatherBudget,worldLifeActors,worldLifeTriangles,worldWonder,wonderTriangles,WONDER_CAPACITY,decorativeDue} from './climate.js';
const colors={snow:0xeaf5ff,dust:0xd7b386,leaves:0xb2b066,cloud:0xe6f2ff,embers:0xffa25b,petals:0xffbad8,bubbles:0xb8e7fa};
export function createAtmosphere(scene){
 const capacity=144,positions=new Float32Array(capacity*3),geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
 const material=new THREE.PointsMaterial({size:.16,color:0xffffff,transparent:true,opacity:.4,depthWrite:false,sizeAttenuation:true});
 const points=new THREE.Points(geometry,material);points.frustumCulled=false;points.visible=false;scene.add(points);
 function step(cam,t,visual,q,active){const count=Math.floor(weatherBudget(q).ambient*visual.particles);points.visible=active&&count>0&&!!colors[visual.kind];if(!points.visible)return;geometry.setDrawRange(0,count);material.color.setHex(colors[visual.kind]);material.size=visual.kind==='cloud'?.6:visual.kind==='dust'?.32:visual.kind==='leaves'?.22:.14;material.opacity=visual.kind==='dust'?.25:.48;for(let i=0;i<count;i++)positions.set(particlePosition(i,t,cam,visual.kind),i*3);geometry.attributes.position.needsUpdate=true;}
 return {step,clear(){points.visible=false;},capacity};
}

// One bounded dynamic mesh; all actors are decorative and non-solid.
function createDecorativeMesh(scene,capacity,actors,triangles){
 const positions=new Float32Array(capacity*3),rgb=new Float32Array(capacity*3),geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
 geometry.setAttribute('color',new THREE.BufferAttribute(rgb,3).setUsage(THREE.DynamicDrawUsage));
 geometry.setDrawRange(0,0);
 const material=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),mesh=new THREE.Mesh(geometry,material),color=new THREE.Color();
 mesh.frustumCulled=false;mesh.visible=false;mesh.castShadow=false;mesh.receiveShadow=false;scene.add(mesh);
 let last=null,builds=0;
 function clear(){mesh.visible=false;geometry.setDrawRange(0,0);last=null;}
 function step(map,d,t,q,active,position,reduced=false){
  if(!active){if(last)clear();return;}
  if(!decorativeDue(last,map,d,t,q,reduced))return;
  last={map,d,t,q,reduced};builds++;
  let vertex=0;
  for(const a of actors(map,d,t,q,reduced)){
   const center=position(a.d,a.x,a.y);
   for(const tr of triangles(a)){
    color.setHex(tr.color);
    for(let j=0;j<9;j+=3){if(vertex>=capacity)break;const k=vertex++*3,scale=a.size??1;positions[k]=center.x+tr.p[j]*scale;positions[k+1]=center.y+tr.p[j+1]*scale;positions[k+2]=center.z+tr.p[j+2]*scale;rgb[k]=color.r;rgb[k+1]=color.g;rgb[k+2]=color.b;}
   }
  }
  geometry.setDrawRange(0,vertex);mesh.visible=vertex>0;
  geometry.attributes.position.needsUpdate=true;geometry.attributes.color.needsUpdate=true;
 }
 return {step,clear,capacity,get builds(){return builds}};
}

export function createWorldLife(scene){return createDecorativeMesh(scene,24*4*3,worldLifeActors,worldLifeTriangles);}
export function createWorldWonders(scene){
 return createDecorativeMesh(scene,WONDER_CAPACITY,(...args)=>{const a=worldWonder(...args);return a?[a]:[];},wonderTriangles);
}
