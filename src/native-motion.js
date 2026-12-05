// Two fixed-size native Babylon thin-instance pools, no per-frame mesh creation.
// Smoke is a short analytic wake, not a persistent physical tire particle simulation.
import {motionProfile,wakeRows,jetRows,MOTION_TIERS} from './native-motion-data.js';
export function createNativeMotion(B,scene){
 let tier=null,pools=null,report={tier:null,ownedMeshes:0,smoke:0,flame:0,fovDelta:0,profile:null};
 const zero=()=>({tier,ownedMeshes:0,smoke:0,flame:0,fovDelta:0,profile:null});
 function disposePools(){if(pools){for(const row of Object.values(pools)){row.mesh.dispose(false,false);row.mat.dispose(false,false);}pools=null;}report=zero();}
 function setTier(t){if(t!==null&&!MOTION_TIERS[t])throw Error('Invalid motion tier');if(tier!==t){disposePools();tier=t;report=zero();}return tier;}
 function make(name,capacity,c,alpha){
  const mesh=B.MeshBuilder.CreateSphere('rf-motion:'+name,{diameter:2,segments:5},scene),mat=new B.StandardMaterial('rf-motion:'+name,scene);
  try{mat.diffuseColor=B.Color3.FromArray(c);mat.emissiveColor=B.Color3.FromArray(c).scale(name==='jet'?.85:.25);mat.disableLighting=true;mat.alpha=alpha;mat.disableDepthWrite=true;mesh.material=mat;mesh.isPickable=false;mesh.alwaysSelectAsActiveMesh=true;
   const buffer=new Float32Array(capacity*16);mesh.thinInstanceSetBuffer('matrix',buffer,16,false);mesh.setEnabled(false);return {mesh,mat,buffer,capacity};
  }catch(e){mesh.dispose(false,false);mat.dispose(false,false);throw e;}
 }
 function ensure(){if(pools)return;const b=MOTION_TIERS[tier],created={};try{created.smoke=make('smoke',b.smoke,[.64,.66,.70],.23);created.jet=make('jet',b.flame,[.05,.57,1],.75);pools=created;}catch(e){for(const row of Object.values(created)){row.mesh.dispose(false,false);row.mat.dispose(false,false);}throw e;}}
 function write(pool,rows){if(rows.length>pool.capacity)throw Error('Motion pool overflow');pool.mesh.setEnabled(rows.length>0);if(!rows.length)return;
  rows.forEach((row,i)=>B.Matrix.Compose(B.Vector3.FromArray(row.scale),B.Quaternion.RotationAxis(B.Axis.Y,row.angle||0),B.Vector3.FromArray(row.position)).copyToArray(pool.buffer,i*16));
  pool.mesh.thinInstanceCount=rows.length;pool.mesh.thinInstanceBufferUpdated('matrix');
 }
 function sample(frame,nativeActive){
  if(!tier||!nativeActive||!frame.hero?.eligible){disposePools();return null;}
  const p=motionProfile(frame.state,tier,frame.weather);if(!p.active){disposePools();return p;}
  ensure();const wake=wakeRows(frame.state,p,frame.hero.trail),jets=jetRows(frame.state,p,frame.hero.matrix);
  const c=p.wet>.35?[.63,.79,.88]:[.64,.66,.70];pools.smoke.mat.diffuseColor.copyFromFloats(...c);pools.smoke.mat.emissiveColor.copyFromFloats(c[0]*.25,c[1]*.25,c[2]*.25);
  write(pools.smoke,wake);write(pools.jet,jets);report={tier,ownedMeshes:2,smoke:wake.length,flame:jets.length,fovDelta:p.fovDelta,profile:p};return p;
 }
 return {setTier,sample,suspend:disposePools,dispose:()=>setTier(null),audit:()=>({...report})};
}
