import {createNativeRig} from '../native-rig.js';
import {readGLB,makeRig,controls,blend,modes} from './rig.mjs';
const B=globalThis.BABYLON,$=id=>document.getElementById(id),V=(...a)=>new B.Vector3(...a);
async function init(){
 const bytes=new Uint8Array(await (await fetch('./assets/base.glb')).arrayBuffer()),data=readGLB(bytes),rig=makeRig(data);
 const engine=new B.Engine($('view'),true,{preserveDrawingBuffer:false,stencil:false});engine.setHardwareScalingLevel(Math.max(1,devicePixelRatio/1.5));const scene=new B.Scene(engine);scene.clearColor=new B.Color4(.09,.11,.16,1);
 const camera=new B.ArcRotateCamera('orbit',-Math.PI/2,1.15,5.8,V(0,1.05,0),scene);camera.lowerRadiusLimit=2.4;camera.upperRadiusLimit=10;camera.attachControl($('view'),true);
 const hemi=new B.HemisphericLight('softbox',V(.4,1,.3),scene);hemi.intensity=1.5;const sun=new B.DirectionalLight('rim',V(-.5,-1,-.4),scene);sun.intensity=1.4;
 const floor=B.MeshBuilder.CreateGround('floor',{width:18,height:18},scene);const fm=new B.StandardMaterial('floor-mat',scene);fm.diffuseColor=B.Color3.FromHexString('#344058');floor.material=fm;
 const bike=createNativeRig(B,scene,'sport','mid',true),stage=new B.TransformNode('bike-and-rider',scene);bike.root.parent=stage;bike.root.rotationQuaternion=B.Quaternion.RotationAxis(V(0,1,0),Math.PI);const old=bike.root.getChildTransformNodes(false).find(n=>n.name==='rider-root');if(!old)throw Error('original rider missing');old.setEnabled(false);bike.pose({d:0,v:0,steer:0,raceSeconds:0,reduced:true});
 const mat=new B.PBRMaterial('neutral-animation-mannequin',scene);mat.albedoColor=B.Color3.FromHexString('#91a6bb');mat.metallic=.12;mat.roughness=.66;mat.backFaceCulling=false;
 const meshes=data.parts.map((p,i)=>{const m=new B.Mesh('source-skin-'+i,scene),v=new B.VertexData();v.positions=p.positions;v.normals=p.normals;v.indices=p.indices;v.applyToMesh(m,true);m.material=mat;m.parent=stage;m.alwaysSelectAsActiveMesh=true;return m;});
 let mode='idle',previous=controls(mode,0),current=previous,elapsed=0,change=0,paused=false,last=performance.now(),lastDraw=0,lastReport=0;
 function choose(next){previous={...current};mode=next;change=elapsed;document.querySelectorAll('[data-mode]').forEach(x=>x.classList.toggle('active',x.dataset.mode===next));}
 for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>choose(b.dataset.mode);
 $('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'播放':'暂停';};
 $('side').onclick=()=>{camera.alpha=0;camera.beta=1.25;};$('back').onclick=()=>{camera.alpha=-Math.PI/2;camera.beta=1.18;};$('front').onclick=()=>{camera.alpha=Math.PI/2;camera.beta=1.15;};$('near').onclick=()=>{camera.radius=3.5;};$('far').onclick=()=>{camera.radius=6.5;};
 function draw(t){const a=Math.min(1,(t-change)/.42),u=a*a*(3-2*a);current=blend(previous,controls(mode,t),u);const pose=rig.pose(current);stage.rotation.z=current.bank;for(let i=0;i<meshes.length;i++){const v=rig.deform(data.parts[i],pose.matrices);meshes[i].updateVerticesData(B.VertexBuffer.PositionKind,v.positions);meshes[i].updateVerticesData(B.VertexBuffer.NormalKind,v.normals);}if(t-lastReport>.2||lastReport===0){$('status').textContent=mode+' · 最大腕/踝目标偏差 '+(1000*Math.max(...Object.values(pose.contact))).toFixed(1)+' mm（非皮肤接触）';lastReport=t;}return pose;}
 draw(0);await scene.whenReadyAsync();scene.render();$('loading').hidden=true;engine.runRenderLoop(()=>{const now=performance.now();if(!paused)elapsed+=Math.min(.05,(now-last)/1000);last=now;if(!paused&&now-lastDraw>32){draw(elapsed);lastDraw=now;}scene.render();});addEventListener('resize',()=>engine.resize());addEventListener('pagehide',()=>{engine.stopRenderLoop();scene.dispose();engine.dispose();},{once:true});
 if(['localhost','127.0.0.1'].includes(location.hostname)&&new URLSearchParams(location.search).get('qa')==='1')window.aliveQA=(name,time)=>{paused=true;choose(name);change=-10;const p=draw(time);scene.render();return {contact:p.contact,joints:p.joints,vertices:data.parts.reduce((s,p)=>s+p.positions.length/3,0),bones:data.skin.length,meshes:scene.meshes.length,materials:scene.materials.length};};
}
init().catch(e=>{$('loading').textContent='加载失败：'+e.message;console.error(e);});
