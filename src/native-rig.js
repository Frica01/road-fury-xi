// Babylon adapter owns only new art; geometry and rig descriptions are engine-independent.
import {sculpt,sculptPose,PALETTE} from './native-sculpt.js';
import {jointMotion} from './native-motion-data.js';
export function createNativeRig(B,scene,id,tier,evolution=false){
 const asset=sculpt(id,tier,evolution),root=new B.TransformNode('native:'+id,scene),nodes=[],materials=new Map();let disposed=false;
 for(const data of asset.nodes){
  let node;
  if(data.geometry){
   node=new B.Mesh(data.name,scene);const v=new B.VertexData();v.positions=data.geometry.positions;v.indices=data.geometry.indices;v.normals=data.geometry.normals;v.applyToMesh(node,false);
   let m=materials.get(data.material);if(!m){const p=PALETTE[data.material];m=new B.PBRMaterial('native:'+data.material,scene);m.albedoColor=B.Color3.FromArray(p.c);m.metallic=p.metal;m.roughness=p.rough;materials.set(data.material,m);}node.material=m;node.overrideMaterialSideOrientation=B.Material.CounterClockWiseSideOrientation;node.metadata={rfHero:true};
  }else node=new B.TransformNode(data.name,scene);
  node.parent=data.parent<0?root:nodes[data.parent];node.rotationQuaternion=B.Quaternion.Identity();nodes.push(node);
 }
 function pose(state,matrix=null,motion=null){if(disposed)throw Error('Native rig disposed');
  if(matrix){const m=B.Matrix.FromArray(matrix);if(!m.decompose(root.scaling,root.rotationQuaternion||(root.rotationQuaternion=B.Quaternion.Identity()),root.position))throw Error('Invalid hero transform');}
  const visual=asset.evolution&&state.reduced?{...state,d:0,v:0,raceSeconds:0,steer:0}:state;
  for(let i=0;i<nodes.length;i++){const p=sculptPose(asset.nodes[i],visual);nodes[i].position.copyFromFloats(...p.at);nodes[i].rotationQuaternion.copyFromFloats(...p.rotation);const extra=jointMotion(asset.nodes[i],state,motion);if(extra&&extra.angle)nodes[i].rotationQuaternion.multiplyInPlace(B.Quaternion.RotationAxis(B.Vector3.FromArray(extra.axis),extra.angle));}
 }
 function dispose(){if(disposed)return;disposed=true;root.dispose(false,false);for(const m of materials.values())m.dispose(false,false);materials.clear();}
 pose({});return {root,pose,dispose,audit:()=>({id,tier,evolution:asset.evolution,triangles:asset.triangles,joints:asset.joints,nodes:nodes.length,materials:materials.size,disposed})};
}
