// Native Babylon per-chunk ownership; no physics or save state.
import {WORLD_PROFILES,NATIVE_WORLDS,nativeWorldChunk,nativeRoad,roadMatches,worldPlan,linearRGB,WORLD_STEP} from './native-world-data.js';
export function createNativeWorld(B,scene){
 const chunks=new Map(),roads=new Map(),materials=new Map();let theme=null,created=0,retired=0;
 function mat(name,hex,rough=.9){let m=materials.get(name);if(!m){m=new B.PBRMaterial('world:'+name,scene);m.albedoColor=B.Color3.FromArray(linearRGB(hex));m.metallic=0;m.roughness=rough;materials.set(name,m);}return m;}
 function surface(name,g,m){const mesh=new B.Mesh(name,scene),v=new B.VertexData();v.positions=g.positions;v.indices=g.indices;v.normals=g.normals;v.colors=g.colors;v.applyToMesh(mesh,false);mesh.material=m;m.backFaceCulling=false;mesh.overrideMaterialSideOrientation=B.Material.CounterClockWiseSideOrientation;mesh.metadata={rfGround:true};mesh.useVertexColors=true;mesh.hasVertexAlpha=false;return mesh;}
 function thin(mesh,rows,kind,m){mesh.material=m;const data=new Float32Array(rows.length*16);rows.forEach((r,i)=>{const trunk=kind==='trunk',h=trunk?r.h*.67:r.h*.72,w=trunk?r.h*.045:r.radius,at=[r.position[0],r.position[1]+(trunk?h/2:r.h*.79),r.position[2]];B.Matrix.Compose(new B.Vector3(w,h,w),B.Quaternion.RotationAxis(B.Axis.Y,r.yaw),B.Vector3.FromArray(at)).copyToArray(data,i*16);});mesh.thinInstanceSetBuffer('matrix',data,16,true);mesh.thinInstanceRefreshBoundingInfo(true);}
 function build(id,z){const d=nativeWorldChunk(id,z),p=WORLD_PROFILES[id],nodes=[];try{for(let i=0;i<d.ridges.length;i++)nodes.push(surface('ridge:'+z+':'+i,d.ridges[i],mat('ridge',0xffffff)));
  const trunk=B.MeshBuilder.CreateCylinder('trunk:'+z,{height:1,diameter:2,tessellation:7},scene);nodes.push(trunk);thin(trunk,d.plants,'trunk',mat('bark',p.bark));
  const leaf=id==='tibet'?B.MeshBuilder.CreateCylinder('pine:'+z,{height:1,diameterTop:0,diameterBottom:2,tessellation:9},scene):B.MeshBuilder.CreateSphere('canopy:'+z,{diameter:2,segments:8},scene);nodes.push(leaf);thin(leaf,d.plants,'leaf',mat('leaf',p.leaf,.82));created++;return {nodes,plants:d.plants.length};
 }catch(e){nodes.forEach(n=>n.dispose(false,false));throw e;}}
 function retire(z){const c=chunks.get(z);if(c){c.nodes.forEach(n=>n.dispose(false,false));chunks.delete(z);retired++;}}
 function clear(){for(const z of [...chunks.keys()])retire(z);for(const m of roads.values())m.dispose(false,false);roads.clear();for(const m of materials.values())m.dispose(false,false);materials.clear();theme=null;}
 function update(frame){const id=frame.state.map;if(!NATIVE_WORLDS.includes(id)){clear();return new Set();}if(theme!==id){clear();theme=id;}
  const plan=worldPlan(frame.state.d,[...chunks.keys()]);for(const z of plan.evict)retire(z);for(const z of plan.create)chunks.set(z,build(id,z));
  const active=new Set();for(const e of frame.meshes){if(!Number.isInteger(e.roadStart)||e.roadStart<plan.wanted[0]||e.roadStart>=plan.wanted.at(-1)+WORLD_STEP)continue;
   if(!roads.has(e.id)){const g=nativeRoad(id,e.roadStart);if(!roadMatches(g,e.geometry)||e.matrix.some((n,i)=>Math.abs(n-([0,5,10,15].includes(i)?1:0))>1e-7))continue;roads.set(e.id,surface('native-road:'+e.roadStart,g,mat('road',0xffffff,.86)));}
   active.add(e.id);
  }for(const [k,m] of roads)if(!active.has(k)){m.dispose(false,false);roads.delete(k);}return active;
 }
 const audit=()=>({theme,chunks:chunks.size,roadMeshes:roads.size,ownedMeshes:[...chunks.values()].reduce((n,c)=>n+c.nodes.length,0)+roads.size,thinInstances:[...chunks.values()].reduce((n,c)=>n+c.plants*2,0),materials:materials.size,created,retired,keys:[...chunks.keys()].sort((a,b)=>a-b)});
 return {update,clear,audit};
}
