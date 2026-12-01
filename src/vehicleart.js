import * as T from 'three';
import {bodyMechanics,wheelMechanics,rideVisualState,rideVisualStep,lampLevels,detailNear,rotateRidePoint} from './vehiclefx.js';
const cache=new Map(),material=new T.MeshStandardMaterial({vertexColors:true,metalness:.45,roughness:.48,side:T.DoubleSide});
function mechMesh(parent,kind,hero){const key=kind+':'+hero;let g=cache.get(key);if(!g){const data=kind==='body'?bodyMechanics(hero):wheelMechanics(hero);g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data.positions,3));g.setAttribute('color',new T.Float32BufferAttribute(data.colors,3));g.computeVertexNormals();g.computeBoundingSphere();cache.set(key,g);}const o=new T.Mesh(g,material);o.castShadow=false;o.receiveShadow=false;parent.add(o);return o;}
export function makeVehicleRig(body,wheels,upper,arms,tail,front,hero){
 const parts=[mechMesh(body,'body',hero),...wheels.map(w=>mechMesh(w,'wheel',hero))];
 return {upper,arms,tail,front,hero,parts,state:rideVisualState(),shoulders:arms.map(a=>a.arm.position.toArray()),grip:arms.map((a,i)=>new T.Vector3((i?1:-1)*.13,-.42,-.77)),axis:new T.Vector3(),target:new T.Vector3()};
}
function upperPose(rig){const {pitch,roll}=rig.state;rig.upper.rotation.set(pitch,0,roll);rig.upper.position.fromArray(rotateRidePoint([0,0,0],pitch,roll));}
export function resetVehicleRig(rig,speed=0){rig.state=rideVisualState(speed);upperPose(rig);rig.arms.forEach((a,i)=>{a.arm.position.fromArray(rig.shoulders[i]);a.arm.rotation.set(0,0,0);a.arm.scale.setScalar(1);a.club.visible=false;a.chain.visible=false;});const l=lampLevels(0,0,0);rig.tail.emissiveIntensity=l.tail;rig.front.emissiveIntensity=l.front;rig.parts.forEach(o=>o.visible=true);}
export function animateVehicleRig(rig,input,dt){
 if(input.down){Object.assign(rig.state,{pitch:0,roll:0,brake:0,speed:input.speed});}else{rideVisualStep(rig.state,input,dt);}upperPose(rig);
 const l=lampLevels(rig.state.brake,input.night||0,input.rain||0,input.down);rig.tail.emissiveIntensity=l.tail;rig.front.emissiveIntensity=l.front;
 rig.state.near=detailNear(rig.state.near,input.distance||0,input.quality,rig.hero);rig.parts.forEach((o,i)=>o.visible=rig.state.near&&(i!==0||input.mechanical!==false));
}
// Preserve the original grip position when not attacking; keep attack and walking animation in charge of their own joints.
export function seatArm(rig,i,active){const a=rig.arms[i].arm,shoulder=rig.shoulders[i],g=rig.grip[i];a.position.fromArray(rotateRidePoint(shoulder,rig.state.pitch,rig.state.roll));if(active){a.rotation.x=rig.state.pitch;return;}
 rig.target.set(shoulder[0]+g.x-a.position.x,shoulder[1]+g.y-a.position.y,shoulder[2]+g.z-a.position.z);const length=rig.target.length();rig.axis.copy(g).normalize();rig.target.normalize();a.quaternion.setFromUnitVectors(rig.axis,rig.target);a.scale.setScalar(length/g.length());
}
export function vehicleRigAudit(rig){return {pitch:rig.state.pitch,roll:rig.state.roll,brake:rig.state.brake,tail:rig.tail.emissiveIntensity,front:rig.front.emissiveIntensity,detail:rig.state.near,geometryCache:cache.size};}
