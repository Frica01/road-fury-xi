import * as THREE from 'three';
import {particlePosition,weatherBudget} from './climate.js';
const colors={snow:0xeaf5ff,dust:0xd7b386,leaves:0xb2b066,cloud:0xe6f2ff,embers:0xffa25b,petals:0xffbad8,bubbles:0xb8e7fa};
export function createAtmosphere(scene){
 const capacity=144,positions=new Float32Array(capacity*3),geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
 const material=new THREE.PointsMaterial({size:.16,color:0xffffff,transparent:true,opacity:.4,depthWrite:false,sizeAttenuation:true});
 const points=new THREE.Points(geometry,material);points.frustumCulled=false;points.visible=false;scene.add(points);
 function step(cam,t,visual,q,active){const count=Math.floor(weatherBudget(q).ambient*visual.particles);points.visible=active&&count>0&&!!colors[visual.kind];if(!points.visible)return;geometry.setDrawRange(0,count);material.color.setHex(colors[visual.kind]);material.size=visual.kind==='cloud'?.6:visual.kind==='dust'?.32:visual.kind==='leaves'?.22:.14;material.opacity=visual.kind==='dust'?.25:.48;for(let i=0;i<count;i++)positions.set(particlePosition(i,t,cam,visual.kind),i*3);geometry.attributes.position.needsUpdate=true;}
 return {step,clear(){points.visible=false;},capacity};
}
