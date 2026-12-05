// Shared presentation adapter; public access and loopback QA separately controlled by game.js. No CDN/save writes/second simulation.
import {LAB_VERSION,frameContract} from './render-frame.js';
import {createNativeRig} from './native-rig.js';
import {nativeRaceMount} from './native-race-matrix.js';
import {createNativeWorld} from './native-world.js';
import {createNativeLighting} from './native-lighting.js';
import {createNativeMotion} from './native-motion.js';
import {createGeometryAliases,planBridge} from './bridge-performance.js';
let loading=null;
function loadRuntime(){
 if(globalThis.BABYLON)return Promise.resolve(globalThis.BABYLON);
 if(!loading)loading=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src=new URL('../vendor/babylon/babylon.js',import.meta.url).href;
  const fail=message=>{clearTimeout(timer);script.onload=script.onerror=null;script.remove();reject(Error(message));};
  const timer=setTimeout(()=>fail('Pinned local Babylon runtime timed out'),20000);
  script.onload=()=>{clearTimeout(timer);if(globalThis.BABYLON)resolve(globalThis.BABYLON);else fail('Babylon namespace missing');};
  script.onerror=()=>fail('Pinned local Babylon runtime unavailable');
  document.head.append(script);
 }).catch(e=>{loading=null;throw e;});
 return loading;
}
export async function createBabylonLab(referenceCanvas){
 const B=await loadRuntime();if(B.Engine.Version!==LAB_VERSION)throw Error('Babylon version mismatch: '+B.Engine.Version);
 const canvas=document.createElement('canvas');canvas.id='babylonLabCanvas';canvas.setAttribute('aria-label','Babylon.js 实验画面');
 Object.assign(canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',visibility:'hidden'});
 referenceCanvas.before(canvas);
 let engine,scene;
 try{
  engine=new B.Engine(canvas,true,{preserveDrawingBuffer:true,stencil:true,disableWebGL2Support:false,adaptToDeviceRatio:false});
  if(engine.webGLVersion!==2)throw Error('WebGL2 required; use original Three.js');
  scene=new B.Scene(engine);scene.useRightHandedSystem=true;
  const camera=new B.FreeCamera('shared-camera',B.Vector3.Zero(),scene);scene.activeCamera=camera;camera.fovMode=B.Camera.FOVMODE_VERTICAL_FIXED;
  const sky=new B.HemisphericLight('shared-sky',new B.Vector3(0,1,0),scene),sun=new B.DirectionalLight('shared-sun',new B.Vector3(-1,-1,-1),scene);
  const meshes=new Map(),geometries=new Map(),materials=new Map(),asphaltTextures=new Map(),aliases=createGeometryAliases();
  const instrumentation=new B.SceneInstrumentation(scene);let optimized=false,optimizationPolicy='full';
  // Alternate policies are used solely by fixed-frame loopback QA to isolate a failed full-policy comparison.
  const setOptimization=(on,policy='full')=>{if(!['full','no-batch','no-alias','no-cache'].includes(policy))throw Error('Invalid diagnostic policy');optimized=!!on;optimizationPolicy=optimized?policy:'full';return optimized;};
  let closed=false,shown=false,stats=null,nativeTier=null,nativeRig=null,worldEnabled=false,evolution=false;
  const nativeWorld=createNativeWorld(B,scene),nativeLighting=createNativeLighting(B,scene,sun,sky),nativeMotion=createNativeMotion(B,scene);
  const col=a=>B.Color3.FromArray(a),vec=a=>B.Vector3.FromArray(a);
  function geometry(g){
   let out=geometries.get(g.id);if(out)return out;
   const vd=new B.VertexData();vd.positions=Float32Array.from(g.positions);
   vd.indices=g.indices?Array.from(g.indices):Array.from({length:g.vertices},(_,i)=>i);
   if(g.normals)vd.normals=Float32Array.from(g.normals);else{vd.normals=[];B.VertexData.ComputeNormals(vd.positions,vd.indices,vd.normals,{useRightHandedSystem:true});}
   if(g.uvs)vd.uvs=Float32Array.from(g.uvs);
   if(g.colors){vd.colors=new Float32Array(g.vertices*4);for(let i=0;i<g.vertices;i++){const j=i*g.colorSize,k=i*4;vd.colors[k]=g.colors[j];vd.colors[k+1]=g.colors[j+1];vd.colors[k+2]=g.colors[j+2];vd.colors[k+3]=g.colorSize===4?g.colors[j+3]:1;}}
   out=new B.Geometry(g.id,scene,vd,false);geometries.set(g.id,out);return out;
  }
  const materialKey=e=>e.material.id+(e.ground?':ground':'')+(e.material.asphalt&&e.geometry.uvs?':asphalt':'');
  function roadTexture(p){
   const key=JSON.stringify(p);let t=asphaltTextures.get(key);if(t)return t;
   if(!['asphalt','coastal-asphalt','cyber-asphalt'].includes(p.name))throw Error('Unexpected road albedo');
   t=new B.Texture(new URL('../assets/textures/'+p.name+'.png',import.meta.url).href,scene,false,p.flipY,B.Texture.TRILINEAR_SAMPLINGMODE);
   t.name='rf-bridge:'+p.name;t.gammaSpace=true;t.wrapU=t.wrapV=B.Texture.WRAP_ADDRESSMODE;t.uScale=p.repeat[0];t.vScale=p.repeat[1];t.uOffset=p.offset[0];t.vOffset=p.offset[1];t.anisotropicFilteringLevel=p.anisotropy;asphaltTextures.set(key,t);return t;
  }
  function cleanRoadTextures(all=false){const used=new Set([...materials.values()].map(m=>m.albedoTexture));for(const [key,t] of asphaltTextures)if(all||!used.has(t)){t.dispose();asphaltTextures.delete(key);}}
  function material(entry){
   const m=entry.material,ground=entry.ground,key=materialKey(entry);let out=materials.get(key);if(!out){out=new B.PBRMaterial(key,scene);materials.set(key,out);}
   out.albedoTexture=m.asphalt&&entry.geometry.uvs?roadTexture(m.asphalt):null;
   out.albedoColor.copyFrom(col(m.color));out.emissiveColor.copyFrom(col(m.emissive).scale(m.emissiveIntensity));out.metallic=m.metallic;out.roughness=m.roughness;out.alpha=m.alpha;out.unlit=m.unlit;out.backFaceCulling=!ground&&!m.doubleSided;return out;
  }
  function remove(id,row){row.geometry.releaseForMesh(row.mesh,false);row.mesh.dispose(false,false);meshes.delete(id);}
  function clearNative(){nativeRig?.dispose();nativeRig=null;}
  function setEvolution(on){on=!!on;if(on!==evolution){clearNative();evolution=on;}return evolution;}
  function setNative(tier){if(tier!==null&&!['low','mid','high'].includes(tier))throw Error('Invalid native LOD');if(nativeTier!==tier){clearNative();nativeTier=tier;}return nativeTier;}
  function setWorld(on){worldEnabled=!!on;if(!worldEnabled)nativeWorld.clear();return worldEnabled;}
  function draw(frame){
   if(closed)throw Error('Disposed Babylon lab');frameContract(frame);
   const [w,h]=frame.pixels;if(canvas.width!==w||canvas.height!==h)engine.setSize(w,h,true);
   camera.position.copyFrom(vec(frame.camera.position));camera.upVector.copyFrom(vec(frame.camera.up));camera.setTarget(camera.position.add(vec(frame.camera.direction)));camera.fov=frame.camera.fov;camera.minZ=frame.camera.near;camera.maxZ=frame.camera.far;
   const bg=col(frame.background).toGammaSpace();scene.clearColor.set(bg.r,bg.g,bg.b,1);scene.fogMode=B.Scene.FOGMODE_EXP2;scene.fogColor.copyFrom(col(frame.fog.color).toGammaSpace());scene.fogDensity=frame.fog.density;
   sun.direction.copyFrom(vec(frame.light.direction));sun.diffuse.copyFrom(col(frame.light.sun));sun.intensity=frame.light.sunIntensity;
   sky.diffuse.copyFrom(col(frame.light.sky));sky.groundColor.copyFrom(col(frame.light.ground));sky.intensity=frame.light.skyIntensity;
   const active=new Set(),geos=new Set(),mats=new Set(),matrix=B.Matrix.Identity();let triangles=0;
   const nativeActive=!!(nativeTier&&frame.hero?.eligible&&nativeRaceMount(frame.state.mount)&&frame.meshes.some(e=>e.hero));
   const motion=nativeMotion.sample(frame,nativeActive);if(motion)camera.fov=frame.camera.fov+motion.fovDelta;
   if(nativeActive){if(!nativeRig||nativeRig.audit().id!==frame.state.mount){clearNative();nativeRig=createNativeRig(B,scene,frame.state.mount,nativeTier,evolution);}nativeRig.pose(frame.state,frame.hero.matrix,motion);}else clearNative();
   const roadReplacement=worldEnabled?nativeWorld.update(frame):new Set();
   const eligible=frame.meshes.filter(entry=>!roadReplacement.has(entry.id)&&!(nativeActive&&entry.hero));
   const plan=planBridge(eligible,aliases,optimized,optimizationPolicy),frameMaterials=new Map();let materialWrites=0;
   const prayerFlags={source:eligible.filter(e=>e.prayerFlag).length,individual:0,batched:0};
   for(const {entry,members} of plan.rows){
    if(members)prayerFlags.batched+=members.filter(e=>e.prayerFlag).length;else if(entry.prayerFlag)prayerFlags.individual++;
    const key=materialKey(entry),g=geometry(entry.geometry);let m=optimized&&optimizationPolicy!=='no-cache'?frameMaterials.get(key):null;
    if(!m){m=material(entry);frameMaterials.set(key,m);materialWrites++;}
    active.add(entry.id);geos.add(entry.geometry.id);mats.add(key);triangles+=entry.geometry.triangles*(members?.length||1);
    let row=meshes.get(entry.id);
    if(!row){const mesh=new B.Mesh(entry.id,scene);mesh.rotationQuaternion=B.Quaternion.Identity();g.applyToMesh(mesh);row={mesh,geometry:g};meshes.set(entry.id,row);}
    else if(row.geometry!==g){row.geometry.releaseForMesh(row.mesh,false);g.applyToMesh(row.mesh);row.geometry=g;}
    const mesh=row.mesh;mesh.material=m;mesh.overrideMaterialSideOrientation=B.Material.CounterClockWiseSideOrientation;mesh.metadata={rfHero:entry.hero,rfGround:entry.ground};mesh.useVertexColors=entry.material.vertexColors&&!!entry.geometry.colors;mesh.hasVertexAlpha=false;
    if(members){
     const size=members.length*16;let changed=false;
     if(!row.buffer||row.buffer.length!==size){row.buffer=new Float32Array(size);members.forEach((e,i)=>row.buffer.set(e.matrix,i*16));mesh.thinInstanceSetBuffer('matrix',row.buffer,16,false);changed=true;}
     else{for(let i=0;i<members.length;i++)for(let j=0;j<16;j++){const k=i*16+j,v=Math.fround(members[i].matrix[j]);if(row.buffer[k]!==v){row.buffer[k]=v;changed=true;}}if(changed)mesh.thinInstanceBufferUpdated('matrix');}
     if(changed)mesh.thinInstanceRefreshBoundingInfo(true);mesh.setEnabled(true);continue;
    }
    B.Matrix.FromArrayToRef(entry.matrix,0,matrix);
    // Zero-scale animated props may be invisible in Three. Preserve translation
    // and hide degenerate transforms instead of inventing a collision or pose.
    const valid=matrix.decompose(mesh.scaling,mesh.rotationQuaternion,mesh.position);
    mesh.setEnabled(!!valid);
   }
   for(const [id,row] of meshes)if(!active.has(id))remove(id,row);
   for(const [id,g] of geometries)if(!geos.has(id)){g.dispose();geometries.delete(id);}
   for(const [id,m] of materials)if(!mats.has(id)){m.dispose(false,false);materials.delete(id);}
   cleanRoadTextures();nativeLighting.apply(frame);scene.render();
   stats={backend:'Babylon.js WebGL2',version:LAB_VERSION,meshes:meshes.size,geometries:geometries.size,materials:materials.size,submittedTriangles:triangles,activeIndices:scene.getActiveIndices(),pixels:[canvas.width,canvas.height],skipped:frame.skipped,native:nativeRig?.audit()||null,world:nativeWorld.audit(),worldEnabled,lighting:nativeLighting.audit(),motion:nativeMotion.audit(),cameraFov:camera.fov,asphalt:{textures:asphaltTextures.size,ready:[...asphaltTextures.values()].filter(t=>t.isReady()).length,meshes:[...meshes.values()].filter(row=>row.mesh.material?.albedoTexture&&row.mesh.material.albedoTexture.name.startsWith('rf-bridge:')).length},performance:{...plan.audit,prayerFlags,materialWrites,sourceMeshes:eligible.length,drawCalls:instrumentation.drawCallsCounter.current}};
   canvas.dataset.nativeMount=stats.native?.id||'';canvas.dataset.evolution=String(!!stats.native?.evolution);
   return {...stats};
  }
  function suspendPresentation(){
   if(!stats&&!meshes.size&&!nativeRig&&!nativeWorld.audit().ownedMeshes&&!nativeLighting.audit().grade&&!nativeMotion.audit().ownedMeshes)return;
   nativeMotion.suspend();nativeWorld.clear();nativeLighting.suspend();clearNative();
   for(const [id,row] of meshes)remove(id,row);for(const g of geometries.values())g.dispose();for(const m of materials.values())m.dispose(false,false);geometries.clear();materials.clear();cleanRoadTextures(true);aliases.clear();stats=null;delete canvas.dataset.nativeMount;delete canvas.dataset.evolution;
  }
  function show(on){if(closed)return;shown=!!on;canvas.style.visibility=shown?'visible':'hidden';referenceCanvas.style.visibility=shown?'hidden':'';}
  function dispose(){if(closed)return;show(false);closed=true;instrumentation.dispose();aliases.clear();nativeMotion.dispose();nativeLighting.dispose();clearNative();nativeWorld.clear();for(const [id,row] of meshes)remove(id,row);for(const g of geometries.values())g.dispose();for(const m of materials.values())m.dispose(false,false);geometries.clear();materials.clear();cleanRoadTextures(true);scene.dispose();engine.dispose();canvas.remove();}
  async function preview(id,tier,angle=0,t=0){
   if(closed)throw Error('Disposed');const sample=new B.Scene(engine);sample.useRightHandedSystem=true;sample.clearColor.set(.12,.17,.24,1);let rig;
   try{const c=new B.FreeCamera('studio-camera',new B.Vector3(Math.sin(angle)*5.4,2.8,Math.cos(angle)*5.4),sample);c.setTarget(new B.Vector3(0,1.12,0));c.fov=.74;sample.activeCamera=c;const h=new B.HemisphericLight('studio-fill',new B.Vector3(0,1,0),sample);h.intensity=2;h.groundColor.set(.32,.37,.45);const k=new B.DirectionalLight('studio-key',new B.Vector3(-.5,-1,-.6),sample);k.intensity=3;const rim=new B.DirectionalLight('studio-rim',new B.Vector3(.8,-.45,.5),sample);rim.intensity=1.4;rig=createNativeRig(B,sample,id,tier,evolution);rig.pose({d:t*.92,v:8,raceSeconds:t});
    // Fit all actual posed bounds, including tall hanging riders and broad wings.
    const bounds=rig.root.getHierarchyBoundingVectors(true),center=bounds.min.add(bounds.max).scale(.5),radius=bounds.max.subtract(bounds.min).length()*.5;
    const aspect=Math.max(.1,engine.getRenderWidth()/engine.getRenderHeight()),half=Math.min(c.fov*.5,Math.atan(Math.tan(c.fov*.5)*aspect)),distance=Math.max(3,radius/Math.sin(half)*1.12);
    c.position.copyFrom(center.add(new B.Vector3(Math.sin(angle),.24,Math.cos(angle)).normalize().scale(distance)));c.setTarget(center);
    await sample.whenReadyAsync();const times=[];for(let i=0;i<4;i++){const start=performance.now();sample.render();const png=canvas.toDataURL('image/png');if(i)times.push(performance.now()-start);if(i===3)return {png,times,audit:rig.audit(),pixels:[canvas.width,canvas.height],activeIndices:sample.getActiveIndices()};}}finally{rig?.dispose();sample.dispose();}
  }
  return {draw,show,dispose,canvas,setNative,setEvolution,setWorld,setOptimization,suspendPresentation,setLighting:nativeLighting.setTier,setMotion:nativeMotion.setTier,suspendMotion:nativeMotion.suspend,suspendWorld:()=>nativeWorld.clear(),preview,ready:()=>scene.isReady(),report:()=>({closed,shown,meshes:meshes.size,geometries:geometries.size,materials:materials.size,stats,asphaltTextures:asphaltTextures.size,world:nativeWorld.audit(),lighting:nativeLighting.audit(),motion:nativeMotion.audit(),aliases:aliases.audit(),optimized,webgpuCapability:!!navigator.gpu,webgpuEnabled:false})};
 }catch(e){scene?.dispose();engine?.dispose();canvas.remove();throw e;}
}
