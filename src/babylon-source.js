// Only this transitional exporter knows Three. The native renderer gets plain data.
// Borrow read-only vertex buffers for the duration of a frame; copy on Babylon upload.
import * as THREE from 'three';
import {bufferDescriptor,frameContract} from './render-frame.js';
const rgb=c=>c?.isColor?[c.r,c.g,c.b]:[.65,.65,.65];
// Transfer only the original asphalt albedo assets; no arbitrary remote URLs.
const roadMap=m=>{const t=m.map,name=t?.userData?.rfSurfaceName;if(!['asphalt','coastal-asphalt','cyber-asphalt'].includes(name))return null;return {name,repeat:t.repeat.toArray(),offset:t.offset.toArray(),flipY:t.flipY!==false,anisotropy:t.anisotropy||1};};
const materialPacket=m=>({id:m.uuid,color:rgb(m.color),emissive:m.emissive?rgb(m.emissive):[0,0,0],emissiveIntensity:m.emissiveIntensity??0,metallic:m.metalness??0,roughness:m.roughness??.85,alpha:m.transparent?m.opacity:1,transparent:!!m.transparent,depthWrite:m.depthWrite!==false,wireframe:!!m.wireframe,alphaTest:m.alphaTest||0,unlit:!!m.isMeshBasicMaterial,doubleSided:m.side===THREE.DoubleSide,vertexColors:!!m.vertexColors,asphalt:roadMap(m),textured:!!(m.map||m.normalMap||m.bumpMap||m.envMap)});
export function captureThreeFrame(scene,camera,canvas,state,sun,hemi,hero=null,weather=null){
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 const wm=new THREE.Matrix4(),im=new THREE.Matrix4(),meshes=[],geometries=new Map(),materials=new Map();
 const skipped={shader:0,geometry:0,other:0,textured:0,instancesExpanded:0};
 scene.traverseVisible(o=>{
  if(!o.isMesh){if(o.isPoints||o.isLine||o.isSprite)skipped.other++;return;}
  if(o.frustumCulled&&!frustum.intersectsObject(o))return;
  const m=o.material;
  if(!m||Array.isArray(m)||!(m.isMeshStandardMaterial||m.isMeshBasicMaterial||m.isMeshPhongMaterial||m.isMeshLambertMaterial)||m.visible===false||m.opacity===0||m.depthTest===false){skipped.shader++;return;}
  let g=geometries.get(o.geometry.uuid);if(!g){g=bufferDescriptor(o.geometry);if(g)geometries.set(o.geometry.uuid,g);}
  if(!g){skipped.geometry++;return;}
  let mat=materials.get(m.uuid);if(!mat){mat=materialPacket(m);materials.set(m.uuid,mat);}
  if(mat.textured)skipped.textured++;
  let heroMesh=false;if(hero)for(let n=o;n;n=n.parent)if(n===hero.root){heroMesh=true;break;}
  const put=(id,matrix)=>meshes.push({id,geometry:g,material:mat,matrix:Array.from(matrix.elements),hero:heroMesh,ground:!!o.userData.groundStrip,prayerFlag:!!o.userData.prayerFlag,roadStart:!o.isInstancedMesh&&Number.isInteger(o.userData.nativeRoadStart)?o.userData.nativeRoadStart:null});
  if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,im);wm.multiplyMatrices(o.matrixWorld,im);put(o.uuid+':'+i,wm);skipped.instancesExpanded++;}}
  else put(o.uuid,o.matrixWorld);
 });
 const direction=camera.getWorldDirection(new THREE.Vector3()),up=new THREE.Vector3(0,1,0).applyQuaternion(camera.getWorldQuaternion(new THREE.Quaternion()));
 const lightDir=sun.target.getWorldPosition(new THREE.Vector3()).sub(sun.getWorldPosition(new THREE.Vector3())).normalize();
 return frameContract({state,pixels:[canvas.width,canvas.height],camera:{position:camera.getWorldPosition(new THREE.Vector3()).toArray(),direction:direction.toArray(),up:up.toArray(),fov:camera.fov*Math.PI/180,near:camera.near,far:camera.far},background:rgb(scene.background),fog:{color:rgb(scene.fog?.color),density:scene.fog?.density||0},light:{direction:lightDir.toArray(),sun:rgb(sun.color),sunIntensity:sun.intensity,sky:rgb(hemi.color),ground:rgb(hemi.groundColor),skyIntensity:hemi.intensity},meshes,skipped,weather:weather?{phase:weather.phase,wet:weather.wet||0,night:weather.night||0,precip:weather.precip||0,cloud:weather.cloud||0}:null,hero:hero?{matrix:hero.body.matrixWorld.toArray(),trail:hero.trail,eligible:hero.eligible&&hero.root.visible}:null});
}
