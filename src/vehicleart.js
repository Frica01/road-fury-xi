import * as T from 'three';
import {finishMaterial} from './art.js';
import {bodyMechanics,wheelMechanics,rideVisualState,rideVisualStep,lampLevels,detailNear,rotateRidePoint,mountSpiritProfile,mountSpiritCount,mountSpiritSample,mountIdlePose,mountGreetingPose,strideRigs,mountStride,mountStridePhase,carpetFabricPose,modelSculptData,nextGenSurface,nextGenTriangles} from './vehiclefx.js';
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
export function seatArm(rig,i,active,contact=null){const a=rig.arms[i].arm,shoulder=rig.shoulders[i],g=rig.grip[i];a.position.fromArray(rotateRidePoint(shoulder,rig.state.pitch,rig.state.roll));if(active){a.rotation.x=rig.state.pitch;return;}
 if(contact)rig.target.set(contact[0]-a.position.x,contact[1]-a.position.y,contact[2]-a.position.z);else rig.target.set(shoulder[0]+g.x-a.position.x,shoulder[1]+g.y-a.position.y,shoulder[2]+g.z-a.position.z);const length=rig.target.length();rig.axis.copy(g).normalize();rig.target.normalize();a.quaternion.setFromUnitVectors(rig.axis,rig.target);a.scale.setScalar(length/g.length());
}
export function vehicleRigAudit(rig){return {pitch:rig.state.pitch,roll:rig.state.roll,brake:rig.state.brake,tail:rig.tail.emissiveIntensity,front:rig.front.emissiveIntensity,detail:rig.state.near,geometryCache:cache.size};}


// One instanced mesh per selected mount, no per-frame mesh/material allocation.
function makeMountSpirit(id,root,materials){
 const p=mountSpiritProfile(id);if(!p)return null;
 const feather=new T.Shape();feather.moveTo(0,-.5);feather.quadraticCurveTo(-.62,-.05,0,.5);feather.quadraticCurveTo(.62,.12,0,-.5);
 const geometry=p.kind==='bubbles'?new T.TorusGeometry(1,.12,5,12):
  p.kind==='feathers'?new T.ShapeGeometry(feather,4):p.kind==='paper'?new T.PlaneGeometry(1,1):
  p.kind==='breath'?new T.SphereGeometry(1,8,6):new T.OctahedronGeometry(1,0);
 const material=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:p.kind==='breath'?.64:.86,depthWrite:false,side:T.DoubleSide});
 materials.push(material);
 const mesh=new T.InstancedMesh(geometry,material,24);mesh.name='mountSpirit:'+id;mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const color=new T.Color();for(let i=0;i<24;i++)mesh.setColorAt(i,color.setHex(i%3?p.color:p.accent));
 mesh.instanceColor.needsUpdate=true;root.add(mesh);
 return {id,mesh,dummy:new T.Object3D(),time:0};
}
export function stepMountSpirit(spirit,input={},dt=0){
 if(!spirit)return;
 const {mesh,dummy,id}=spirit,count=mountSpiritCount(id,input);
 mesh.count=count;mesh.visible=count>0;
 if(!count){spirit.time=0;return;}
 spirit.time=(spirit.time+Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0)))%600;
 for(let i=0;i<count;i++){const p=mountSpiritSample(id,i,spirit.time);dummy.position.set(p.x,p.y,p.z);dummy.scale.set(p.sx,p.sy,p.sz);dummy.rotation.set(p.rx,p.ry,p.rz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}
 mesh.instanceMatrix.needsUpdate=true;
}
export function mountSpiritAudit(spirit){
 if(!spirit)return {id:null,count:0,visible:false,finite:true};
 const {mesh,id}=spirit;return {id,count:mesh.count,visible:mesh.visible,finite:mesh.instanceMatrix.array.subarray(0,mesh.count*16).every(Number.isFinite)};
}

// Independent original meshes: no old motorcycle body is embedded here.
// Only paint is borrowed. The caller owns/disposes every created geometry and material.
export function makeCreativeMount(id,paint,withSpirit=true){
 const root=new T.Group(),materials=[],wings=[],engines=[],tails=[],legs=[],rollers=[],cloth=[];let snack=null;root.name='mountIdleRoot:'+id;
 const mat=(color,metalness=0,emissive=0,roughness=.46,kind=metalness>=.28?'metal':'vinyl')=>{const m=new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity:emissive?.72:0});if(!emissive)finishMaterial(m,kind);materials.push(m);return m;};
 const metal=mat(0x455464,.62,0,.30,'metal'),dark=mat(0x202d37,.15,0,.72,'rubber'),glow=mat(0x67e6df,.2,0x36b8d6,.32),gold=mat(0xdab46a,.55,0,.32,'metal'),cream=mat(0xf1ddba,0,0,.81,'foam'),brown=mat(0x987047,0,0,.82,'wood'),white=mat(0xfff7df,0,0,.28,'ceramic'),black=mat(0x29252b,0,0,.22,'glass');
 function put(p,g,m,x,y,z,sx=1,sy=1,sz=1){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;}
 const ell=(p,m,x,y,z,a,b,c,shape=null)=>{const o=put(p,new T.SphereGeometry(1,18,12),m,x,y,z,a,b,c);if(shape)o.userData.nextGenShape={family:id,shape};return o;};
 const eye=(o,s)=>{o.userData.mountEye=s;return o;};
 const box=(p,m,x,y,z,a,b,c)=>put(p,new T.BoxGeometry(a,b,c),m,x,y,z);
 const cylinder=(p,m,x,y,z,a,b,h)=>put(p,new T.CylinderGeometry(a,b,h,16),m,x,y,z);
 const ring=(p,m,x,y,z,r)=>put(p,new T.TorusGeometry(r,.018,6,16),m,x,y,z);
 const rod=(p,m,a,b,r)=>{const v=new T.Vector3(...a),end=new T.Vector3(...b),dir=end.clone().sub(v),mid=v.clone().add(end).multiplyScalar(.5);const o=cylinder(p,m,mid.x,mid.y,mid.z,r,r,dir.length());o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return o;};
 // Individually articulated, contact-driven legs; keep geometry local to
 // the existing mount lifetime/disposal path. No frame-time allocations of meshes.
 function strideLeg(s,z,m,lower,footMat){
  const c=strideRigs[id],leg=new T.Group();leg.position.set(s,c.y,z);root.add(leg);legs.push(leg);
  ell(leg,m,0,-c.a*.47,0,.12,c.a*.62,.13);
  const knee=new T.Group();knee.position.y=-c.a;leg.add(knee);
  ell(knee,lower,0,-c.b*.48,0,.085,c.b*.59,.10);
  const foot=new T.Group();foot.position.y=-c.b;knee.add(foot);
  if(id==='duck'){
   ell(foot,footMat,0,0,-.09,.185,.078,.245);
   for(const dx of [-.105,0,.105])ell(foot,footMat,dx,-.005,-.23,.068,.066,.115);
  }else if(id==='horse')ell(foot,footMat,0,0,-.025,.135,.105,.145);
  else{ell(foot,footMat,0,0,-.045,.145,.083,.17);for(const dx of [-.08,.08])ell(foot,cream,dx,0,-.17,.033,.04,.055);}
  leg.userData.strideKnee=knee;leg.userData.strideFoot=foot;
 }
 if(id==='cloud'){
  // A complete cloud, no motorcycle chassis, wheels or mechanical jet pods.
  const ivory=mat(0xfff3cc,0,0,.42,'foam'),golden=mat(0xffd049,.05,0,.4,'vinyl'),aqua=mat(0x8fe9e7,0,0,.48,'vinyl'),lavender=mat(0x9a87ef,0,0,.55,'foam');
  ell(root,ivory,0,.80,.10,.73,.45,.98);ell(root,golden,0,.63,.34,.65,.26,.91);
  for(const s of [-1,1]){
   ell(root,ivory,s*.46,.89,-.34,.43,.35,.52);ell(root,ivory,s*.49,.80,.45,.43,.32,.53);
   ell(root,aqua,s*.60,.64,.35,.25,.18,.45);ell(root,golden,s*.36,1.10,.55,.30,.19,.36);
   rod(root,golden,[s*.26,1.24,-.23],[s*.38,1.40,-.54],.05);
   ell(root,lavender,s*.38,1.40,-.54,.075,.075,.11);
  }
  ell(root,ivory,0,1.08,-.65,.46,.33,.47);ell(root,aqua,0,1.24,.34,.36,.105,.34);
  const trail=new T.Group();trail.position.set(0,.78,.77);root.add(trail);tails.push(trail);
  ell(trail,ivory,0,0,.21,.42,.26,.51);ell(trail,golden,0,.07,.63,.25,.18,.35);ell(trail,aqua,0,.10,.88,.13,.13,.25);
 }else if(id==='shuttle'){
  ell(root,paint,0,.64,-.08,.48,.34,1.03);ell(root,dark,0,.99,.36,.29,.20,.43);
  ell(root,metal,0,.86,-.66,.35,.16,.38);box(root,dark,0,1.22,.43,.48,.19,.58);
  for(const s of [-1,1]){
   box(root,metal,s*.40,.61,.14,.42,.15,.78);
   ell(root,paint,s*.56,.68,.18,.24,.22,.85);
   const nozzle=cylinder(root,dark,s*.56,.68,.96,.20,.22,.28);nozzle.rotation.x=Math.PI/2;
   ring(root,metal,s*.56,.68,1.11,.17);const core=ell(root,glow,s*.56,.68,1.11,.145,.145,.055);engines.push(core);
   rod(root,gold,[s*.19,1.06,-.46],[s*.42,1.26,-.55],.04);
   ell(root,glow,s*.28,.76,-.88,.085,.06,.14);
  }
 }else if(id==='sword'){
  // Wide faceted blade with a central luminous spine and compact guard.
  const edge=mat(0x45e3d0,.32,0,.27,'metal'),violet=mat(0x7451dc,.16,0,.38,'vinyl');const shape=new T.Shape();shape.moveTo(0,-1.64);shape.lineTo(.39,-1.0);shape.lineTo(.27,.86);shape.lineTo(0,1.10);shape.lineTo(-.27,.86);shape.lineTo(-.39,-1.0);shape.closePath();
  const blade=put(root,new T.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:true,bevelSize:.04,bevelThickness:.035,bevelSegments:1,steps:1}),edge,0,.18,0);blade.rotation.x=Math.PI/2;
  box(root,glow,0,.225,-.12,.095,.035,2.15).name='mountIdleGlow';for(const s of [-1,1]){rod(root,gold,[s*.35,.22,-.92],[s*.24,.22,.81],.026);ell(root,violet,s*.35,.25,.91,.19,.09,.13);}for(const s of [-1,1])box(root,dark,s*.17,.245,.38,.24,.07,.42);box(root,gold,0,.23,.92,.81,.14,.16);
  ell(root,gold,0,.22,1.31,.13,.10,.26);box(root,dark,0,.28,1.17,.16,.12,.44);
  for(const s of [-1,1]){ell(root,gold,s*.34,.23,.92,.11,.10,.12);engines.push(ell(root,glow,s*.12,.27,1.20,.055,.045,.18));}
 }else if(id==='owl'){
  // Soft rounded bird, independent flapping wing pivots and two visible harness straps.
  const plum=mat(0x7352b8,0,0,.48,'feather'),mint=mat(0x45cebd,0,0,.5,'feather'),lilac=mat(0xc1a2ff,0,0,.48,'feather');
  ell(root,plum,0,3.14,.09,.52,.40,.57);ell(root,cream,0,3.12,-.20,.37,.32,.26);
  ell(root,plum,0,3.48,-.27,.43,.37,.39);
  for(const s of [-1,1]){
   eye(ell(root,cream,s*.17,3.49,-.54,.18,.19,.085),s);
   eye(ell(root,gold,s*.17,3.49,-.61,.112,.12,.045),s);
   eye(ell(root,black,s*.17,3.49,-.65,.064,.073,.025),s);
   eye(ell(root,white,s*.15,3.53,-.67,.021,.025,.014),s);
   const ear=put(root,new T.ConeGeometry(.11,.24,6),plum,s*.25,3.77,-.23);ear.rotation.z=-s*.24;
   const wing=new T.Group();wing.position.set(s*.34,3.18,.08);wing.name=s<0?'mountWingL':'mountWingR';root.add(wing);wings.push(wing);
   ell(wing,plum,s*.35,0,.02,.54,.13,.34);
   for(let j=0;j<5;j++){const feather=ell(wing,j<2?lilac:j===4?mint:plum,s*(.49+j*.14),-.025,.20+j*.045,.34,.079,.15);feather.rotation.y=-s*.25;}
   rod(root,gold,[s*.19,2.88,.12],[s*.25,2.47,.30],.055);
   // Grip bars at the lifted hands; the safety harness also crosses the upper torso.
   rod(root,dark,[s*.25,2.47,.30],[s*.39,2.94,.10],.026);
   ell(root,gold,s*.24,2.89,.11,.09,.07,.12);
  }
  const beak=put(root,new T.ConeGeometry(.10,.18,5),gold,0,3.35,-.63);beak.rotation.x=-Math.PI/2;
  for(let i=0;i<3;i++)ell(root,i===1?mint:lilac,(i-1)*.15,3.08,.66,.14,.09,.34);
 }else if(id==='duck'){
  // A running duck, not a jet-powered rubber duck. Bright feet and tail stay
  // readable from the actual rear chase camera; grip points remain authored.
  const yellow=mat(0xffd52d,.02,0,.30,'vinyl'),orange=mat(0xff7928,0,0,.38,'vinyl'),light=mat(0xffed87,0,0,.44,'feather'),teal=mat(0x18bda9,.12,0,.34,'vinyl');
  ell(root,yellow,0,.84,.10,.62,.49,.92,'duckBody');
  ell(root,light,0,.72,-.39,.48,.34,.44,'duckChest');
  ell(root,yellow,0,1.30,-.72,.43,.44,.44,'duckHead');
  ell(root,orange,0,1.16,-1.13,.33,.125,.28,'bill');
  ell(root,light,0,1.25,-1.16,.24,.045,.18);
  ell(root,teal,0,1.27,.38,.34,.105,.34,'saddle');
  for(const s of [-1,1]){
   eye(ell(root,white,s*.32,1.43,-.90,.115,.13,.075),s);
   eye(ell(root,black,s*.36,1.43,-.95,.072,.086,.04),s);
   eye(ell(root,white,s*.38,1.47,-.97,.022,.025,.016),s);
   ell(root,orange,s*.40,1.23,-.77,.055,.065,.085);
   const wing=new T.Group();wing.position.set(s*.52,.92,.04);root.add(wing);wings.push(wing);
   ell(wing,light,s*.12,0,.18,.19,.25,.43,'duckWing');
   ell(wing,yellow,s*.18,-.045,.28,.13,.16,.31);
   box(root,teal,s*.37,1.23,.45,.06,.13,.37);
   rod(root,gold,[s*.29,1.35,-.35],[s*.40,1.40,-.56],.035);
   strideLeg(s*.34,.20,orange,orange,orange);
  }
  const tail=new T.Group();tail.position.set(0,1.04,.78);root.add(tail);tails.push(tail);
  for(const s of [-1,0,1])ell(tail,s===0?light:yellow,s*.15,.06,.22,.16,.23,.31,'duckTail').rotation.x=.44;
 }else if(id==='dragon'){
  // Rounded jade baby dragon: short horns, soft wings and an articulated tail.
  const jade=mat(0x28cf9d,.08,0,.38,'scale'),mint=mat(0xcaffd9,0,0,.48,'vinyl'),teal=mat(0x197e90,0,0,.46,'scale'),coral=mat(0xff7847,0,0,.42,'vinyl'),horn=mat(0xffe0a0,0,0,.44,'ceramic');
  ell(root,jade,0,.80,.03,.53,.47,.83,'dragonBody');
  ell(root,mint,0,.64,-.31,.36,.28,.47,'dragonBelly');
  ell(root,jade,0,1.30,-.79,.43,.41,.43,'dragonHead');
  ell(root,mint,0,1.12,-1.11,.31,.21,.25,'dragonMuzzle');
  ell(root,paint,0,1.24,.39,.34,.10,.35,'saddle');for(const s of [-1,1])box(root,gold,s*.30,1.18,.41,.035,.055,.42);
  for(const s of [-1,1]){
   eye(ell(root,white,s*.30,1.43,-1.00,.105,.12,.06),s);
   eye(ell(root,black,s*.32,1.43,-1.045,.066,.079,.035),s);
   eye(ell(root,white,s*.34,1.47,-1.065,.022,.024,.015),s);
   ell(root,coral,s*.35,1.22,-.98,.055,.055,.07);
   const h=put(root,new T.ConeGeometry(.10,.27,8),horn,s*.25,1.75,-.72);h.rotation.z=-s*.30;
   ell(root,teal,s*.39,1.34,-.55,.13,.15,.19);
   strideLeg(s*.32,-.43,jade,teal,jade);
   strideLeg(s*.34,.40,jade,teal,jade);
   const wing=new T.Group();wing.position.set(s*.38,.95,.08);root.add(wing);wings.push(wing);
   ell(wing,teal,s*.28,.12,.16,.40,.095,.32,'dragonWing');
   ell(wing,mint,s*.39,.11,.21,.29,.065,.24);
   rod(wing,jade,[0,0,0],[s*.61,.14,.21],.044);
   rod(root,gold,[s*.26,1.32,-.25],[s*.40,1.40,-.53],.035);
  }
  const tail=new T.Group();tail.position.set(0,.67,.64);root.add(tail);tails.push(tail);
  ell(tail,jade,0,.03,.25,.22,.21,.39,'dragonTail');
  ell(tail,jade,0,.13,.60,.13,.13,.28,'dragonTail');
  ell(tail,coral,0,.22,.80,.11,.16,.15);
  for(let j=0;j<3;j++){const spike=put(root,new T.ConeGeometry(.085,.17,6),coral,0,1.18-j*.06,.61+j*.15);spike.rotation.x=.18;}
 }else if(id==='chair'){
  // Office chair, five caster pairs, padded back and visible rocket hardware.
  const fabric=mat(0x6555b6,0,0,.78,'cloth'),edge=mat(0x42d7be,.18,0,.45,'vinyl'),rubber=mat(0x202330,0,0,.9,'rubber');
  box(root,fabric,0,1.24,.40,.68,.19,.70);
  ell(root,edge,0,1.30,.38,.34,.09,.34);
  const back=box(root,fabric,0,1.65,.82,.70,.73,.18);back.rotation.x=-.12;
  ell(root,edge,0,1.98,.80,.38,.15,.12);
  box(root,cream,0,1.62,.94,.44,.25,.035);box(root,paint,0,1.62,.97,.28,.065,.035);box(root,paint,0,1.62,.97,.065,.16,.035);
  cylinder(root,metal,0,.77,.40,.10,.12,.76);
  cylinder(root,dark,0,.36,.40,.19,.19,.16);
  for(let i=0;i<5;i++){
   const a=i*Math.PI*2/5,x=Math.sin(a)*.46,z=.40+Math.cos(a)*.46;
   rod(root,metal,[0,.35,.40],[x,.20,z],.058);
   const caster=new T.Group();caster.position.set(x,.12,z);root.add(caster);rollers.push(caster);for(const s of [-1,1]){const wheel=cylinder(caster,rubber,s*.057,0,0,.11,.11,.075);wheel.rotation.z=Math.PI/2;}const hub=cylinder(caster,gold,0,0,0,.064,.064,.21);hub.rotation.z=Math.PI/2;box(caster,cream,0,.078,0,.22,.025,.035);
  }
  box(root,metal,0,.76,-.18,.58,.08,.38);
  for(const s of [-1,1]){
   rod(root,metal,[s*.32,1.19,.48],[s*.43,1.51,.37],.045);
   box(root,edge,s*.43,1.51,.24,.13,.10,.45);
   rod(root,metal,[s*.34,1.35,-.04],[s*.41,1.40,-.55],.035);
   ell(root,paint,s*.52,.67,.42,.17,.19,.43);
   const nozzle=cylinder(root,metal,s*.52,.67,.83,.17,.19,.16);nozzle.rotation.x=Math.PI/2;
   ring(root,metal,s*.52,.67,.91,.145);engines.push(ell(root,glow,s*.52,.67,.91,.12,.12,.04));
  }
 }else if(id==='horse'){
  const peach=mat(0xff9b42,0,0,.42,'vinyl'),mane=mat(0x8955db,0,0,.46,'feather'),pink=mat(0xff6e9f,0,0,.45,'vinyl'),mint=mat(0x28d5b6,0,0,.38,'vinyl');
  ell(root,peach,0,.91,.11,.42,.39,.77);ell(root,cream,0,.86,-.36,.34,.34,.38);
  ell(root,peach,0,1.22,-.56,.27,.47,.37).rotation.x=-.3;
  ell(root,peach,0,1.64,-.83,.34,.33,.41);ell(root,cream,0,1.50,-1.13,.28,.20,.26);
  ell(root,paint,0,1.25,.35,.35,.09,.35);box(root,mint,0,1.21,.35,.76,.13,.60);
  for(const s of [-1,1]){
   eye(ell(root,white,s*.27,1.72,-.96,.10,.12,.07),s);eye(ell(root,black,s*.31,1.73,-1.0,.055,.074,.035),s);eye(ell(root,white,s*.33,1.77,-1.02,.019,.021,.016),s);
   ell(root,pink,s*.28,1.53,-1.08,.07,.06,.07);ell(root,peach,s*.19,1.96,-.72,.09,.19,.10).rotation.z=s*.22;
   rod(root,gold,[s*.18,1.52,-.39],[s*.30,1.55,-.58],.035);
   for(const z of [-.47,.54])strideLeg(s*.29,z,peach,peach,mane);
  }
  for(let i=0;i<4;i++)ell(root,mane,0,1.79-i*.15,-.49+i*.09,.18,.19,.17);
  const tail=new T.Group();tail.position.set(0,1.03,.76);root.add(tail);tails.push(tail);ell(tail,mane,0,-.15,.28,.19,.24,.44).rotation.x=.45;ell(tail,pink,0,-.24,.48,.13,.15,.25).rotation.x=.48;
  ell(root,gold,0,1.63,-1.35,.045,.04,.02);
 }else if(id==='broom'){
  const violet=mat(0x8650e8,0,0,.42,'vinyl'),straw=mat(0xffc74a,0,0,.55,'wood'),rose=mat(0xff659e,0,0,.44,'wood'),spark=mat(0xffee80,.1,0xc78b30);
  rod(root,brown,[0,.88,-1.58],[0,.75,.88],.085);ell(root,violet,0,1.24,.31,.32,.12,.43);
  rod(root,brown,[-.25,1.30,-.50],[.25,1.30,-.50],.055);rod(root,gold,[0,.82,-.48],[0,1.30,-.50],.04);
  const brush=new T.Group();brush.position.set(0,.73,.65);root.add(brush);tails.push(brush);
  for(let i=0;i<9;i++){const a=i*Math.PI*2/9;ell(brush,i%3?straw:rose,Math.cos(a)*.23,Math.sin(a)*.17,.48,.12,.12,.62).rotation.y=Math.cos(a)*.22;}ell(brush,straw,0,0,.68,.25,.17,.51);
  const band=cylinder(root,violet,0,.73,.79,.26,.26,.13);band.rotation.x=Math.PI/2;
  const star=put(root,new T.OctahedronGeometry(.17),spark,0,1.01,-1.49);engines.push(star);
  for(const side of [-1,1]){ell(brush,violet,side*.18,.02,.19,.12,.13,.12);ell(brush,gold,side*.19,.02,.32,.055,.07,.09);}
 }else if(id==='carpet'){
  const ruby=mat(0xff527f,0,0,.54,'cloth'),indigo=mat(0x7448d6,0,0,.56,'cloth'),aqua=mat(0x28d9c5,0,0,.48,'cloth'),sun=mat(0xffda54,0,0,.46,'cloth');
  // Seven overlapping cloth panels with attached embroidery. The central deck
  // remains level under the rider; the ends form a continuous travelling wave.
  for(let i=0;i<7;i++){
   const z=(i-3)*.32,section=new T.Group();
   section.position.set(0,.42+.10*Math.pow(Math.abs(z)/.96,4),z);section.userData.restY=section.position.y;
   section.name='mountIdleCloth'+i;root.add(section);cloth.push(section);
   box(section,ruby,0,0,0,1.48,.038,.38);box(section,indigo,0,.023,0,1.17,.018,.38);
   for(const side of [-1,1]){box(section,sun,side*.68,.027,0,.09,.018,.38);box(section,aqua,side*.42,.035,0,.13,.016,.13).rotation.y=Math.PI/4;}
   if(i===3)box(section,aqua,0,.036,0,.45,.017,.26);
   if(i===0||i===6){for(let j=0;j<5;j++)ell(section,sun,(j-2)*.24,0,(i===0?-1:1)*.21,.045,.037,.13);}
  }
  for(const side of [-1,1]){
   const edge=new T.Group();edge.position.set(side*.64,.49,.98);root.add(edge);wings.push(edge);ell(edge,ruby,0,0,.10,.13,.04,.15);
  }
  const tassel=new T.Group();tassel.position.set(0,.49,1.04);root.add(tassel);tails.push(tassel);
  for(let i=0;i<3;i++)ell(tassel,sun,(i-1)*.22,0,.15,.043,.039,.14);
 }else if(id==='toilet'){
  const porcelain=mat(0xfffbf1,0,0,.25,'ceramic'),aqua=mat(0x36d6dc,0,0,.32,'vinyl'),ruby=mat(0xff5d82,0,0,.48,'vinyl');
  // Closed ceramic shell, hollow-looking seat, tank and a tiny golden flush lever.
  ell(root,porcelain,0,.34,.31,.34,.23,.48);cylinder(root,porcelain,0,.57,.21,.29,.23,.35);
  ell(root,porcelain,0,.92,.04,.53,.37,.69);ell(root,dark,0,1.17,-.04,.40,.10,.46);
  const seat=put(root,new T.TorusGeometry(.43,.073,8,24),aqua,0,1.18,-.04);seat.rotation.x=Math.PI/2;seat.scale.set(1,1.23,.65);
  box(root,porcelain,0,1.17,.78,.80,.65,.35);ell(root,porcelain,0,1.52,.78,.46,.10,.25);
  box(root,aqua,0,1.23,.975,.63,.27,.035);ell(root,ruby,0,1.23,1.005,.13,.10,.035).name='mountIdleGlow';const flush=new T.Group();flush.position.set(.36,1.38,.76);root.add(flush);tails.push(flush);rod(flush,gold,[0,0,0],[.13,.04,-.03],.035);ell(flush,gold,.13,.04,-.03,.06,.05,.05);
  rod(root,gold,[-.35,1.37,-.32],[-.35,1.2,-.04],.035);
 }else if(id==='banana'){
  const yellow=mat(0xffcc29,.08,0,.37,'vinyl'),green=mat(0x1fcba6,.12,0,.38,'metal'),pink=mat(0xff588b,0,0,.42,'vinyl');
  for(const z of [-.96,.96]){const wheel=new T.Group();wheel.position.set(0,.46,z);root.add(wheel);rollers.push(wheel);const tire=put(wheel,new T.TorusGeometry(.39,.065,8,24),dark,0,0,0);tire.rotation.y=Math.PI/2;const rim=put(wheel,new T.TorusGeometry(.32,.035,6,20),green,0,0,0);rim.rotation.y=Math.PI/2;for(let i=0;i<6;i++){const a=i*Math.PI/3;rod(wheel,metal,[0,0,0],[0,.32*Math.cos(a),.32*Math.sin(a)],.012);}}
  for(const [a,b] of [[[0,.46,.96],[0,.73,.08]],[[0,.73,.08],[0,1.16,.42]],[[0,1.16,.42],[0,1.06,-.63]],[[0,1.06,-.63],[0,.73,.08]],[[0,1.06,-.63],[0,.46,-.96]]])rod(root,yellow,a,b,.075);
  ell(root,dark,0,1.25,.37,.26,.085,.31);rod(root,metal,[0,1.06,-.63],[0,1.30,-.57],.05);rod(root,green,[-.34,1.30,-.57],[.34,1.30,-.57],.045);
  const pedal=new T.Group();pedal.position.set(0,.73,.08);root.add(pedal);rollers.push(pedal);for(const s of [-1,1]){rod(pedal,metal,[s*.15,0,0],[s*.15,.16*s,0],.025);box(pedal,dark,s*.24,.16*s,0,.20,.055,.12);}
  const basket=box(root,green,0,.91,1.05,.76,.43,.64);box(root,pink,0,1.13,1.05,.80,.07,.68);const bunch=new T.Group();bunch.position.set(0,1.12,1.04);root.add(bunch);tails.push(bunch);
  for(let i=0;i<6;i++){const s=i%2?1:-1,x=(i%3-1)*.17,z=(i<3?-.13:.13);ell(bunch,yellow,x,.17,z,.11,.14,.30).rotation.y=s*.40;ell(bunch,cream,x,.18,z+.12,.06,.05,.13);ell(bunch,green,x,.16,z-.21,.035,.04,.055);}
  snack=new T.Group();snack.name='mountBananaSnack';snack.visible=false;root.add(snack);ell(snack,yellow,0,0,.06,.055,.07,.14).rotation.x=-.3;ell(snack,cream,0,.035,-.05,.039,.05,.07);for(const s of [-1,1])ell(snack,yellow,s*.04,-.055,.12,.025,.07,.07).rotation.z=s*.7;
  box(root,pink,0,1.03,1.36,.35,.17,.035);engines.push(ell(root,glow,0,.51,1.32,.10,.08,.07));
 }else if(id==='eagle'){
  const chest=mat(0xe29542,0,0,.48,'feather'),wingMat=mat(0x673f5d,0,0,.53,'feather'),ivory=mat(0xfff1d4,0,0,.45,'feather'),beakMat=mat(0xffb229,0,0,.35,'vinyl'),accent=mat(0xff714e,0,0,.44,'feather');
  ell(root,chest,0,3.14,.09,.51,.38,.59);ell(root,ivory,0,3.44,-.40,.37,.33,.38);
  const beak=put(root,new T.ConeGeometry(.14,.25,8),beakMat,0,3.34,-.70);beak.rotation.x=-Math.PI/2;
  for(const s of [-1,1]){
   eye(ell(root,white,s*.22,3.48,-.61,.11,.12,.075),s);eye(ell(root,black,s*.25,3.48,-.67,.065,.075,.035),s);
   const brow=box(root,ivory,s*.22,3.58,-.62,.24,.065,.12);brow.rotation.z=s*.16;
   const wing=new T.Group();wing.position.set(s*.37,3.20,.02);root.add(wing);wings.push(wing);ell(wing,chest,s*.37,.03,.12,.58,.14,.40);
   for(let i=0;i<5;i++){const feather=ell(wing,i===4?accent:i<2?chest:wingMat,s*(.55+i*.19),-.01,.19+i*.045,.42,.085,.16);feather.rotation.y=-s*.30;}
   // Talons wrap a shoulder harness, never the neck. Two claws and matching grip straps.
   rod(root,beakMat,[s*.20,2.91,.14],[s*.28,2.40,.25],.065);ell(root,beakMat,s*.28,2.37,.25,.12,.09,.15);
   for(let i=0;i<3;i++){const x=s*.28+(i-1)*.07;rod(root,beakMat,[x,2.38,.21],[x,2.22,.10],.036);rod(root,beakMat,[x,2.22,.10],[x,2.18,.25],.032);}
   rod(root,gold,[s*.28,2.18,.25],[s*.34,2.82,.15],.035);rod(root,dark,[s*.28,2.18,.25],[s*.39,2.13,.40],.047);
  }
  const tail=new T.Group();tail.position.set(0,3.06,.53);root.add(tail);tails.push(tail);for(let i=0;i<3;i++)ell(tail,i===1?ivory:accent,(i-1)*.16,0,.27,.15,.08,.39);
 }else if(id==='cart'){
  const red=mat(0xff526e,0,0,.43,'vinyl'),aqua=mat(0x36c9bd,0,0,.48,'vinyl'),yellow=mat(0xffd75c,0,0,.48,'vinyl'),violet=mat(0x7960c8,0,0,.43,'vinyl');
  // Open cage: rider stands on the floor INSIDE the basket, never buried under groceries.
  box(root,metal,0,.47,.15,1.02,.09,1.54);box(root,red,0,1.08,-.72,.88,.28,.09);
  for(const s of [-1,1]){
   for(const z of [-.63,.83]){const wheel=new T.Group();wheel.position.set(s*.49,.20,z);root.add(wheel);rollers.push(wheel);const tire=put(wheel,new T.TorusGeometry(.15,.055,6,16),dark,0,0,0);tire.rotation.y=Math.PI/2;cylinder(wheel,gold,0,0,0,.085,.085,.08).rotation.z=Math.PI/2;box(wheel,yellow,0,.07,0,.13,.035,.06);rod(root,metal,[s*.48,.29,z],[s*.48,.45,z],.04);}
   for(let i=0;i<5;i++){const z=-.60+i*.31;rod(root,metal,[s*.46,.52,z],[s*.56,1.17,z],.024);}
   for(const y of [.62,.90,1.17])rod(root,y===1.17?red:metal,[s*.55,y,-.63],[s*.55,y,.91],.027);
   rod(root,red,[s*.48,.51,-.68],[s*.42,1.83,-.62],.04);
  }
  rod(root,aqua,[-.42,1.83,-.62],[.42,1.83,-.62],.055);
  // A few groceries stay at the rear, leaving the standing area clear.
  for(const y of [.62,.90,1.17])rod(root,y===1.17?red:metal,[-.55,y,.91],[.55,y,.91],.027);for(const x of [-.43,.43])rod(root,metal,[x,.52,.91],[x,1.17,.91],.024);const groceries=new T.Group();groceries.position.set(0,.52,.75);root.add(groceries);tails.push(groceries);box(groceries,yellow,-.27,.20,0,.25,.38,.24);box(groceries,violet,.27,.21,.01,.26,.40,.24);box(groceries,cream,-.27,.22,.13,.20,.12,.025);box(groceries,cream,.27,.24,.14,.20,.14,.025);ell(groceries,red,0,.16,.03,.14,.14,.14);ell(groceries,aqua,0,.30,.02,.045,.07,.045);box(root,aqua,0,.79,.94,.34,.16,.035);
 }else if(id==='bath'){
  const ceramic=mat(0xfff3f5,0,0,.32,'ceramic'),pink=mat(0xff82bd,0,0,.44,'vinyl'),foam=mat(0xffffff,0,0,.68,'foam'),yellow=mat(0xffd631,0,0,.38,'vinyl');
  ell(root,ceramic,0,.64,.16,.64,.36,.94);const rim=put(root,new T.TorusGeometry(.56,.092,8,24),pink,0,1.00,.16);rim.rotation.x=Math.PI/2;rim.scale.set(1,1.50,.75);ell(root,mat(0x60d8de,.05,0,.30,'water'),0,.96,.16,.52,.075,.81).name='mountIdleGlow';
  for(const s of [-1,1]){
   for(const z of [-.55,.76]){ell(root,gold,s*.46,.28,z,.12,.16,.12);ell(root,gold,s*.47,.15,z,.17,.075,.15);}
   rod(root,gold,[s*.44,1.08,-.38],[s*.44,1.36,-.48],.034);
   for(let i=0;i<4;i++)ell(root,foam,s*(.44+i%2*.08),1.08+(i%2)*.06,-.54+i*.38,.15,.11,.18);
  }
  rod(root,gold,[.51,.98,.64],[.51,1.44,.64],.035);rod(root,gold,[.51,1.44,.64],[.35,1.44,.47],.035);
  for(const s of [-1,1])ell(root,pink,s*.25,.78,.97,.15,.13,.035);
  const duck=new T.Group();duck.position.set(-.36,1.13,-.53);root.add(duck);tails.push(duck);ell(duck,yellow,0,0,0,.15,.11,.20);ell(duck,yellow,0,.12,-.11,.11,.12,.11);ell(duck,gold,0,.10,-.22,.08,.04,.08);for(const s of [-1,1])ell(duck,black,s*.08,.15,-.15,.02,.025,.02);
 }else if(id==='fish'){
  // Deadpan salted fish: pale belly, silver scales, tiny fins and swaying fork tail.
  const silver=mat(0x83bfc4,.16,0,.42,'scale'),belly=mat(0xffe8bd,0,0,.72,'vinyl'),fin=mat(0x6b59a9,.06,0,.56,'scale'),scale=mat(0xc9efde,.12,0,.4,'scale');
  ell(root,silver,0,.34,-.13,.43,.30,1.01);
  ell(root,belly,0,.22,-.14,.38,.19,.86);
  ell(root,silver,0,.37,-.95,.35,.27,.38);
  box(root,paint,0,.59,.25,.60,.085,.85);for(const s of [-1,1])box(root,dark,s*.16,.642,.34,.23,.025,.49);
  for(const s of [-1,1]){
   ell(root,white,s*.29,.44,-1.06,.115,.13,.13);
   ell(root,black,s*.35,.44,-1.09,.057,.071,.075);
   rod(root,dark,[s*.17,.27,-1.23],[s*.05,.25,-1.29],.018);
   const sideFin=new T.Group();sideFin.position.set(s*.35,.30,-.12);root.add(sideFin);wings.push(sideFin);ell(sideFin,fin,s*.11,0,0,.34,.065,.34).rotation.y=-s*.38;
   for(let j=0;j<4;j++)ell(root,scale,s*(.40-.012*j),.39+(j%2)*.06,-.43+j*.23,.026,.10,.09);
  }
  const tail=new T.Group();tail.position.set(0,.34,.72);root.add(tail);tails.push(tail);
  ell(tail,fin,0,0,.19,.18,.13,.30);
  for(const s of [-1,1])ell(tail,fin,0,s*.19,.45,.105,.23,.34).rotation.x=s*.46;
 }
 // Isolate head and eyes at their authored pivots, preserving all world transforms.
 const pivot=id==='duck'?[0,1.14,-.69]:id==='dragon'?[0,1.16,-.68]:id==='owl'?[0,3.37,-.25]:id==='horse'?[0,1.55,-.80]:id==='eagle'?[0,3.37,-.40]:null;
 if(pivot){
  const parts=root.children.filter(o=>o.isMesh&&((id==='owl'||id==='eagle')?o.position.y>=3.35&&o.position.z<-.1:id==='duck'?o.position.y>=1.13&&o.position.z<-.65:id==='horse'?o.position.y>=1.45&&o.position.z<-.60:o.position.y>=1.10&&o.position.z<-.55));
  const head=new T.Group();head.name='mountIdleHead';head.position.set(...pivot);root.add(head);root.updateMatrixWorld(true);
  for(const o of parts)head.attach(o);
  for(const s of [-1,1]){
   const eyes=head.children.filter(o=>o.userData.mountEye===s);if(!eyes.length)continue;
   const e=new T.Group();e.name=s<0?'mountIdleEyeL':'mountIdleEyeR';e.position.copy(eyes[0].position);head.add(e);head.updateWorldMatrix(true,true);
   for(const o of eyes)e.attach(o);
  }
 }
 wings.forEach((o,i)=>o.name='mountIdleWing'+i);tails.forEach((o,i)=>o.name='mountIdleTail'+i);legs.forEach((o,i)=>o.name='mountIdleLeg'+i);rollers.forEach((o,i)=>o.name='mountIdleRoller'+i);
 // Record authored engine dimensions so each unique nozzle pulses without distortion.
 engines.forEach((o,i)=>{o.userData.restZ=o.scale.z;o.name='mountIdleEngine'+i;});
 const spirit=withSpirit?makeMountSpirit(id,root,materials):null;
 const result={root,materials,wings,engines,tails,legs,rollers,cloth,snack,spirit,time:0,phase:0,voiceAt:-Infinity};
 stepMountStride(result,id,0,0,false,true,0);
 return result;
}


// Shared by player and near AI. Authored limb contacts are solved against
// model bob, not the simulation altitude or collision shape.
export function stepMountStride(m,id,speed,dt,boost=false,still=false,bob=0){
 if(!Object.hasOwn(strideRigs,id))return;
 m.phase=mountStridePhase(id,m.phase,speed,dt,boost,still);
 const poses=mountStride(id,m.phase,speed,still,bob);
 m.legs.forEach((leg,i)=>{const p=poses[i];leg.rotation.x=p.hip;leg.userData.strideKnee.rotation.x=p.knee;leg.userData.strideFoot.rotation.x=p.foot;});
}

// Shared player / near-AI cloth motion. All panels/ornaments are created once.
export function stepMountFlight(m,id,time,boost=false,reduced=false){
 if(id!=='carpet')return;
 for(const section of m.cloth){
  const p=carpetFabricPose(section.position.z,time,boost,reduced);
  section.position.y=section.userData.restY+p.y;section.rotation.x=p.pitch;
 }
 // Keep rear tassels attached to the moving trailing edge.
 const p=carpetFabricPose(.96,time,boost,reduced);
 for(const o of [...m.tails,...m.wings])o.position.y=.49+p.y;
}
// Bind only cloned showroom nodes. No shared material mutation, no new frame geometry.
export function createMountIdleRig(model,id){
 const root=model.getObjectByName('mountIdleRoot:'+id);if(!root)return null;
 const nodes=[];root.traverse(o=>{if(/^mountIdle(?:Head|Eye[LR]|Wing\d+|Tail\d+|Leg\d+|Roller\d+|Engine\d+|Cloth\d+|Glow)$/.test(o.name))nodes.push({o,rotation:o.rotation.clone(),scale:o.scale.clone()});});
 return {id,model,nodes,y:model.position.y,roll:model.rotation.z,pose:mountIdlePose(id,0,true)};
}
export function stepMountIdle(rig,time,reduced=false,dragging=false,reactionAge=Infinity){
 if(!rig)return 0;
 const p=mountGreetingPose(rig.id,mountIdlePose(rig.id,time,reduced,dragging),reactionAge,reduced,dragging);rig.pose=p;
 rig.model.position.y=rig.y+p.bob;rig.model.rotation.z=rig.roll+p.roll;
 for(const {o,rotation,scale} of rig.nodes){
  o.rotation.copy(rotation);o.scale.copy(scale);
  if(o.name==='mountIdleHead'){o.rotation.x+=p.headX;o.rotation.y+=p.headY;o.rotation.z+=p.headZ;}
  else if(o.name.startsWith('mountIdleEye'))o.scale.y*=p.blink;
  else if(o.name.startsWith('mountIdleWing'))o.rotation.z+=(o.name.endsWith('0')?-1:1)*p.wing;
  else if(o.name.startsWith('mountIdleTail'))o.rotation.y+=p.tail;
  else if(o.name.startsWith('mountIdleLeg'))o.rotation.x+=(Number(o.name.slice(-1))%2?1:-1)*p.headX;
  else if(o.name.startsWith('mountIdleRoller'))o.rotation.x+=p.glow-1;
  else if(o.name.startsWith('mountIdleEngine'))o.scale.z*=p.glow;
  else if(o.name.startsWith('mountIdleCloth')){const f=carpetFabricPose(o.position.z,time,false,reduced||dragging);o.position.y=o.userData.restY+f.y;o.rotation.x=f.pitch;}
  else if(o.name==='mountIdleGlow')o.scale.y*=p.glow;
 }
 return p.yaw;
}
export function mountIdleAudit(rig){
 if(!rig)return {id:null,nodes:0,pose:null,finite:true};
 return {id:rig.id,nodes:rig.nodes.length,pose:{...rig.pose},nodePose:rig.nodes.map(({o})=>[o.name,o.rotation.x,o.rotation.y,o.rotation.z,...o.scale.toArray()]),finite:rig.nodes.every(({o})=>[...o.position.toArray(),...o.scale.toArray(),o.rotation.x,o.rotation.y,o.rotation.z].every(Number.isFinite))};
}

// Five bounded, low-poly silhouettes. Local geometry/materials are reused for the
// lifetime of the rival pool; no textures, lights, shadows or particles.
export function makeSimpleRivalMount(id){
 const root=new T.Group(),sphere=new T.SphereGeometry(1,8,6),cube=new T.BoxGeometry(1,1,1);
 const palette=new Map();
 function part(g,color,x,y,z,a,b,c){if(!palette.has(color))palette.set(color,new T.MeshStandardMaterial({color,roughness:.65}));const o=new T.Mesh(g,palette.get(color));o.position.set(x,y,z);o.scale.set(a,b,c);root.add(o);return o;}
 const ell=(color,...v)=>part(sphere,color,...v),box=(color,...v)=>part(cube,color,...v);
 const dark=0x29252b,white=0xfffbf1,gold=0xffdb65,metal=0x667988;
 if(id==='duck'){
  ell(0xffd52d,0,.76,.10,.57,.49,.91);ell(0xffd52d,0,1.24,-.72,.40,.43,.43);ell(0xff832b,0,1.13,-1.11,.30,.115,.25);
  for(const s of [-1,1]){ell(dark,s*.30,1.37,-.87,.075,.092,.06);ell(0xffee78,s*.54,.84,.19,.18,.23,.43);ell(0xff7928,s*.34,.27,.20,.09,.23,.10);ell(0xff7928,s*.34,.09,.10,.18,.08,.24);}ell(0x18bda9,0,1.27,.38,.34,.10,.34);ell(0xffed87,0,1.07,1.00,.23,.23,.29);
 }else if(id==='toilet'){
  ell(white,0,.42,.21,.33,.35,.46);ell(white,0,.92,.04,.53,.37,.69);ell(dark,0,1.17,-.04,.40,.10,.46);
  box(white,0,1.17,.78,.80,.65,.35);box(0x36d6dc,0,1.23,.975,.63,.27,.035);ell(0xff6a82,0,1.23,1.005,.13,.10,.035);ell(0x36d6dc,0,1.18,-.04,.47,.045,.54);
 }else if(id==='broom'){
  box(0x987047,0,.81,-.25,.15,.15,2.30);ell(0x9455e8,0,1.24,.31,.28,.11,.41);
  ell(0xffca63,0,.73,1.1,.29,.23,.58);box(0x9455e8,0,.73,.79,.43,.43,.13);box(gold,0,1.01,-1.49,.17,.17,.17).rotation.z=Math.PI/4;
 }else if(id==='carpet'){
  box(0xff557c,0,.42,0,1.42,.065,2.28);box(0x7353cf,0,.46,0,1.13,.035,1.69);box(0x42d5d1,0,.49,0,.55,.03,.55).rotation.y=Math.PI/4;
  for(const s of [-1,1])box(gold,s*.64,.46,0,.065,.035,1.8);
 }else if(id==='cart'){
  box(metal,0,.47,.15,1.02,.09,1.54);box(0xff526e,0,1.08,-.72,.88,.28,.09);
  for(const s of [-1,1]){box(metal,s*.55,.90,.14,.055,.53,1.54);for(const z of [-.63,.83])ell(dark,s*.49,.20,z,.08,.15,.15);}
  box(0x36c9bd,0,1.83,-.62,.84,.09,.09);box(gold,-.27,.72,.75,.25,.38,.24);box(0x7960c8,.27,.73,.76,.26,.40,.24);box(0x36c9bd,0,.79,.94,.34,.16,.035);
 }
 return root;
}

// One bounded vertex-colour mesh per player mount or outfit. The existing
// mount/costume owner disposes geometry; material is shared for app lifetime.
const sculptMaterial=new T.MeshStandardMaterial({vertexColors:true,metalness:.12,roughness:.46});
export function makeModelSculpt(root,id,outfit=null){
 const data=modelSculptData(id,outfit);if(!data.indices.length)return null;
 const parent=data.parent?root.getObjectByName(data.parent):root;if(!parent)return null;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data.positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(data.normals,3));g.setAttribute('color',new T.Float32BufferAttribute(data.colors,3));g.setIndex(data.indices);g.computeBoundingSphere();
 const o=new T.Mesh(g,sculptMaterial);o.name='rf-sculpt:'+id;o.castShadow=false;o.receiveShadow=false;o.visible=false;parent.add(o);return o;
}

// Variants are lazily owned by the ORIGINAL geometry. Clones may share the
// variants while their owner is alive. Restore before existing disposal paths.
const nextGenBases=new WeakMap(),nextGenVariants=new WeakMap();
export function collectNextGen(root){const entries=[];root?.traverse(o=>{const recipe=o.userData?.nextGenShape;if(!recipe||!o.isMesh)return;const base=nextGenBases.get(o.geometry)?.base||o.geometry;entries.push({o,base,recipe,maxTier:2,baseTriangles:(base.index?.count||base.attributes.position.count)/3});});return entries;}
function nextGenGeometry(entry,tier){
 const {base,recipe}=entry;if(!tier)return base;
 let cache=nextGenVariants.get(base);if(!cache){cache=new Map();nextGenVariants.set(base,cache);base.addEventListener('dispose',()=>{for(const g of cache.values())g.dispose();cache.clear();nextGenVariants.delete(base);});}
 const key=JSON.stringify(recipe)+':'+tier;if(cache.has(key))return cache.get(key);
 const p=base.parameters||{},radii=recipe.radii||(base.type==='BoxGeometry'?[p.width/2,p.height/2,p.depth/2]:[p.radius||1,p.radius||1,p.radius||1]);
 const data=nextGenSurface(recipe.shape,tier,radii,recipe.center||[0,0,0]),g=new T.BufferGeometry();
 for(const [name,values,size] of [['position',data.positions,3],['normal',data.normals,3],['uv',data.uvs,2]])g.setAttribute(name,new T.Float32BufferAttribute(values,size));
 g.setIndex(data.indices);g.computeBoundingBox();g.computeBoundingSphere();nextGenBases.set(g,{base,tier});cache.set(key,g);return g;
}
export function setNextGen(entries,tier){for(const e of entries){const want=Math.min(tier,e.maxTier),current=nextGenBases.get(e.o.geometry)?.tier||0;if(current!==want||(!want&&e.o.geometry!==e.base))e.o.geometry=nextGenGeometry(e,want);}}
export function nextGenMeshAudit(entries){return entries.map(e=>({family:e.recipe.family,shape:e.recipe.shape,tier:nextGenBases.get(e.o.geometry)?.tier||0,base:e.baseTriangles,triangles:(e.o.geometry.index?.count||e.o.geometry.attributes.position.count)/3,finite:e.o.geometry.attributes.position.array.every(Number.isFinite)&&e.o.geometry.attributes.normal.array.every(Number.isFinite),transform:[...e.o.position.toArray(),...e.o.scale.toArray(),e.o.rotation.x,e.o.rotation.y,e.o.rotation.z]}));}
