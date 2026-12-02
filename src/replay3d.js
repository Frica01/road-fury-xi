import * as THREE from 'three';
import {replayAt} from './immersion.js';
// Isolated replay scene; shared bike geometry/materials are never disposed here.
export function createReplay3D(host,frames,models,position,gap,branch){
 let renderer;const owned=[],instances=[];
 try{
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(1);renderer.setSize(640,360);renderer.domElement.style.cssText='width:100%;height:auto;display:block';
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x91aebc);scene.fog=new THREE.Fog(0x91aebc,90,250);
  const camera=new THREE.PerspectiveCamera(58,640/360,.1,400);scene.add(new THREE.HemisphereLight(0xe1f3ff,0x55614b,2));const light=new THREE.DirectionalLight(0xffe2bd,2.7);light.position.set(-30,50,20);scene.add(light);
  const material=(c)=>{const m=new THREE.MeshStandardMaterial({color:c,roughness:.86,side:THREE.DoubleSide});owned.push(m);return m;};
  const road=material(0x444b52),earth=material(0x627657),paint=material(0xe4d9ad),dirt=material(0xa18c66);
  const all=frames.flatMap(f=>[f.player,...f.actors]),lo=Math.floor((Math.min(...all.map(f=>f.d))-35)/2)*2,hi=Math.ceil((Math.max(...all.map(f=>f.d))+90)/2)*2;
  const strips=new Map([[road,[]],[earth,[]],[paint,[]],[dirt,[]]]);
  function quad(m,d,e,a,b,c=a,f=b,y=0){const p=position(d,a,y),q=position(d,b,y),r=position(e,c,y),s=position(e,f,y);strips.get(m).push(...p.toArray(),...q.toArray(),...r.toArray(),...q.toArray(),...s.toArray(),...r.toArray());}
  for(let d=lo;d<hi;d+=2){const e=d+2,g=gap(d+1);if(g){quad(earth,d,e,-43,-g.half,-43,-g.half,-.35);quad(earth,d,e,g.half,43,g.half,43,-.35);quad(earth,d,e,-g.half,g.half,-g.half,g.half,-5);}else quad(earth,d,e,-43,43,-43,43,-.35);if(g){quad(road,d,e,-8,-g.half);quad(road,d,e,g.half,8);}else{quad(road,d,e,-8,8);if(d%8===0)quad(paint,d,e,-.065,.065,-.065,.065,.035);}const a=branch(d),b=branch(e);if(a&&b){quad(dirt,d,e,a.x-a.half,a.x+a.half,b.x-b.half,b.x+b.half,.025);}}
  for(const [m,vertices] of strips){if(!vertices.length)continue;const g=new THREE.BufferGeometry();owned.push(g);g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.computeVertexNormals();scene.add(new THREE.Mesh(g,m));}
  const copies=new Map();for(const id of new Set(all.map(a=>a.id))){const source=models.get(id);if(!source)continue;const root=new THREE.Group(),body=source.body.clone(true);body.position.set(0,0,0);body.rotation.set(0,0,0);body.visible=true;const remove=[];body.traverse(o=>{if(o.isInstancedMesh)instances.push(o);if(o.name.startsWith('rivalDetail:'))o.visible=true;if(o.isLight||o.isPoints||o.isSprite||(o.isInstancedMesh&&o.name.startsWith('mountSpirit:')))remove.push(o);});remove.forEach(o=>o.removeFromParent());const wheels=source.wheels.map(w=>body.children[source.body.children.indexOf(w)]).filter(Boolean);root.add(body);scene.add(root);copies.set(id,{root,body,wheels});}
  host.replaceChildren(renderer.domElement);
  return {draw(time,view='follow'){if(renderer.getContext().isContextLost())throw Error('Replay WebGL context lost');const frame=replayAt(frames,time);if(!frame)return;for(const o of copies.values())o.root.visible=false;for(const a of [frame.player,...frame.actors]){const o=copies.get(a.id);if(!o)continue;o.root.visible=true;o.root.position.fromArray(a.world);o.root.rotation.y=a.yaw;o.body.rotation.set(a.pitch,0,a.roll);for(const w of o.wheels)w.rotation.x=-a.d/.43;}const p=frame.player,anchor=new THREE.Vector3(...p.world),side=view==='side'?7:3,back=view==='side'?2:9;camera.position.set(anchor.x+side*Math.cos(p.yaw)+back*Math.sin(p.yaw),anchor.y+4.3,anchor.z+back*Math.cos(p.yaw)-side*Math.sin(p.yaw));camera.lookAt(anchor.x,anchor.y+1,anchor.z);renderer.render(scene,camera);},dispose(){for(const o of instances)o.dispose();for(const o of owned)o.dispose();renderer.dispose();renderer.forceContextLoss();host.replaceChildren();}};
 }catch(error){for(const o of instances)o.dispose();for(const o of owned)o.dispose();renderer?.dispose();renderer?.forceContextLoss();host.replaceChildren();throw error;}
}
