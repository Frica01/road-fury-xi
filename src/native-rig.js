// Babylon adapter owns only new art; geometry and rig descriptions are engine-independent.
import {sculpt,sculptPose,PALETTE} from './native-sculpt.js';
export function createNativeRig(B,scene,id,tier){
 const asset=sculpt(id,tier),root=new B.TransformNode('native:'+id,scene),nodes=[],materials=new Map();let disposed=false;
 for(const data of asset.nodes){
  let node;
  if(data.geometry){
   node=new B.Mesh(data.name,scene);const v=new B.VertexData();v.positions=data.geometry.positions;v.indices=data.geometry.indices;v.normals=data.geometry.normals;v.applyToMesh(node,false);
   let m=materials.get(data.material);if(!m){const p=PALETTE[data.material];m=new B.PBRMaterial('native:'+data.material,scene);m.albedoColor=B.Color3.FromArray(p.c);m.metallic=p.metal;m.roughness=p.rough;materials.set(data.material,m);}node.material=m;node.overrideMaterialSideOrientation=B.Material.CounterClockWiseSideOrientation;node.metadata={rfHero:true};
  }else node=new B.TransformNode(data.name,scene);
  node.parent=data.parent<0?root:nodes[data.parent];node.rotationQuaternion=B.Quaternion.Identity();nodes.push(node);
 }
 function pose(state,matrix=null){if(disposed)throw Error('Native rig disposed');
  if(matrix){const m=B.Matrix.FromArray(matrix);if(!m.decompose(root.scaling,root.rotationQuaternion||(root.rotationQuaternion=B.Quaternion.Identity()),root.position))throw Error('Invalid hero transform');}
  for(let i=0;i<nodes.length;i++){const p=sculptPose(asset.nodes[i],state);nodes[i].position.copyFromFloats(...p.at);nodes[i].rotationQuaternion.copyFromFloats(...p.rotation);}
 }
 function dispose(){if(disposed)return;disposed=true;root.dispose(false,false);for(const m of materials.values())m.dispose(false,false);materials.clear();}
 pose({});return {root,pose,dispose,audit:()=>({id,tier,triangles:asset.triangles,joints:asset.joints,nodes:nodes.length,materials:materials.size,disposed})};
}
