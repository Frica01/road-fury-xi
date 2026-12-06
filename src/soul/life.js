// LIFE: one player, original SOUL meshes and palette, weighted articulated joints.
import {riderParts,sweep} from './rider.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
export const joints=[
 ['pelvis',-1,[0,1.27,.43]],['chest',0,[0,1.68,-.10]],['head',1,[0,1.86,-.28]],
 ['shoulder-L',1,[-.22,1.68,-.10]],['elbow-L',3,[-.43,1.49,-.27]],['grip-L',4,[-.405,1.41,-.54]],
 ['shoulder-R',1,[.22,1.68,-.10]],['elbow-R',6,[.43,1.49,-.27]],['grip-R',7,[.405,1.41,-.54]],
 ['hip-L',0,[-.19,1.32,.43]],['knee-L',9,[-.55,.91,-.08]],['foot-L',10,[-.40,.58,.21]],
 ['hip-R',0,[.19,1.32,.43]],['knee-R',12,[.55,.91,-.08]],['foot-R',13,[.40,.58,.21]]
];
const zero=()=>[0,0,0];
// Analytic pose controls are independent of authoritative physics. Fixed hand/foot sockets in ordinary riding.
export function lifePose(p,brake=0,reduced=false){
 const speed=clamp(Math.abs(p.v||0)/90,0,1),turn=clamp((p.steer||0)*.65-(p.roll||0)*.8,-1,1),air=smooth((p.y||0)/.6),load=clamp(-(p.vy||0)/12,0,1)*(1-air);
 const tuck=reduced?0:speed*(1-brake)*.10, lean=reduced?0:turn*.095,br=reduced?0:brake*.075,lift=reduced?0:air*.055;
 const pelvis=[lean*.42,lift-load*.018,-tuck*.20+br*.3],chest=[lean,-tuck*.33+lift-load*.035,-tuck+br],head=add(chest,[lean*.22,lift*.3,tuck*.12]);
 const delta=[pelvis,chest,head];
 for(const s of [-1,1]){
  const attack=p.side===s&&!reduced?smooth(p.windup>0?1-p.windup/.14:(p.recovery||0)/.16):0;
  const shoulder=add(chest,[s*attack*.025,attack*.012,0]),grip=[s*attack*.40,attack*.08,attack*.15];
  const elbow=add(mix(shoulder,grip,.48),[s*(Math.abs(turn)*.021+attack*.065),-air*.018,0]);
  delta.push(shoulder,elbow,grip);
 }
 for(const s of [-1,1])delta.push(pelvis,[lean*.30+s*(Math.abs(turn)*.045+air*.032),lift*.35-load*.014,-tuck*.18],zero());
 return {delta,suspension:reduced?0:-.022*speed-.035*load+.024*air};
}
function binding(part,t){
 if(part.name==='racing-suit'||part.name==='back-panel')return [0,1,smooth(t)];
 if(/helmet|visor/.test(part.name))return [2,2,0];
 const side=part.name.endsWith('-L')?0:1;
 if(part.name.startsWith('glove'))return [5+side*3,5+side*3,0];
 if(part.name.startsWith('boot'))return [11+side*3,11+side*3,0];
 const base=part.name.startsWith('sleeve')?3+side*3:9+side*3;
 return t<.5?[base,base+1,smooth(t*2)]:[base+1,base+2,smooth(t*2-1)];
}
// Local contact correction from measured animated rider/fairing vertex containment.
export function lifeParts(){return riderParts().map(p=>({...p,rows:p.rows.map((row,i)=>{const a=row.slice();if(p.name==='racing-suit'&&i<=3)a[1]+=.045*[.5,1,1,.5][i];if(p.name==='back-panel'&&i<=2)a[1]+=.045*[.8,1,.5][i];if(p.name.startsWith('trouser')&&i<=2){a[0]+=Math.sign(a[0])*.025*[.3,1,.6][i];a[1]+=.045*[.9,.6,.15][i];}return a;})}));}
export const PEG={x:.36,y:.4254,z:.1219,width:.24,height:.04,depth:.08};
export function lifeGeometry(part,radial=24,steps=5){
 const g=sweep(part.rows,radial,steps),rings=(part.rows.length-1)*steps+1,indices=[],weights=[];
 for(let i=0;i<g.positions.length/3;i++){const t=i<rings*radial?Math.floor(i/radial)/(rings-1):i===rings*radial?0:1;const [a,b,w]=binding(part,t);indices.push(a,b,0,0);weights.push(1-w,w,0,0);}
 return {...g,jointIndices:indices,weights};
}
export function skinPoint(g,i,pose){const k=i*4,base=g.positions.slice(i*3,i*3+3);return add(base,mix(pose.delta[g.jointIndices[k]],pose.delta[g.jointIndices[k+1]],g.weights[k+1]));}
export function makeLifeRider(B,scene,root){
 const group=new B.TransformNode('life-rider-root',scene);group.parent=root;
 const skeleton=new B.Skeleton('life-player','life-player',scene);
 const bones=joints.map(([name,parent,at],i)=>new B.Bone(name,skeleton,parent<0?null:skeleton.bones[parent],B.Matrix.Translation(...(parent<0?at:sub(at,joints[parent][2]))),undefined,undefined,i));
 const palette={suit:'#12a9bb',ivory:'#fff4d2',visor:'#202340',pink:'#ff527f',dark:'#34304e'};
 const mats=Object.fromEntries(Object.entries(palette).map(([k,c])=>{const m=new B.PBRMaterial('life:'+k,scene);m.albedoColor=B.Color3.FromHexString(c);m.roughness={suit:.48,ivory:.36,visor:.19,pink:.47,dark:.66}[k];m.metallic=k==='visor'?.22:.04;return [k,m];}));
 const parts=lifeParts().map(part=>{const g=lifeGeometry(part),m=new B.Mesh('life-'+part.name,scene),v=new B.VertexData();v.positions=g.positions;v.indices=g.indices;v.normals=[];B.VertexData.ComputeNormals(v.positions,v.indices,v.normals,{useRightHandedSystem:true});v.matricesIndices=g.jointIndices;v.matricesWeights=g.weights;v.applyToMesh(m);m.numBoneInfluencers=2;m.skeleton=skeleton;m.material=mats[part.color];m.overrideMaterialSideOrientation=B.Material.CounterClockWiseSideOrientation;m.parent=group;return {part,g,m};});
 let current=lifePose({}),brakeBlend=0;
 function pose(p,brake=0,reduced=false,dt=1){brakeBlend+=(Number(brake)-brakeBlend)*(1-Math.exp(-Math.max(0,dt)*12));current=lifePose(p,brakeBlend,reduced);for(let i=0;i<bones.length;i++){const parent=joints[i][1],rest=parent<0?joints[i][2]:sub(joints[i][2],joints[parent][2]),d=parent<0?current.delta[i]:sub(current.delta[i],current.delta[parent]);bones[i].setPosition(B.Vector3.FromArray(add(rest,d)),B.Space.LOCAL);}group.position.y=current.suspension;return current.suspension;}
 function audit(){skeleton.prepare();let error=0,maxMotion=0,vertices=0;for(const {g,m} of parts){const a=skeleton.getTransformMatrices(m);for(let i=0;i<g.positions.length/3;i++){const x=g.positions[i*3],y=g.positions[i*3+1],z=g.positions[i*3+2],out=[0,0,0];for(let k=0;k<2;k++){const j=g.jointIndices[i*4+k]*16,w=g.weights[i*4+k];for(let q=0;q<3;q++)out[q]+=w*(x*a[j+q]+y*a[j+4+q]+z*a[j+8+q]+a[j+12+q]);}const expected=skinPoint(g,i,current);error=Math.max(error,Math.hypot(...sub(out,expected)));maxMotion=Math.max(maxMotion,Math.hypot(...sub(out,[x,y,z])));vertices++;}}return {bones:bones.length,parts:parts.length,vertices,skinError:error,maxMotion,grips:[current.delta[5],current.delta[8]],feet:[current.delta[11],current.delta[14]],suspension:current.suspension};}
 function sockets(){group.computeWorldMatrix(true);return {grip:[5,8].map(i=>B.Vector3.TransformCoordinates(B.Vector3.FromArray(add(joints[i][2],current.delta[i])),group.getWorldMatrix())),sole:['L','R'].map(side=>{const {g}=parts.find(p=>p.part.name==='boot-'+side);let best=-1,low=Infinity;for(let i=0;i<g.positions.length/3;i++){const v=skinPoint(g,i,current);if(Math.abs(v[2]-.15)<.06&&v[1]<low){low=v[1];best=i;}}return B.Vector3.TransformCoordinates(B.Vector3.FromArray(skinPoint(g,best,current)),group.getWorldMatrix());})};}
 return {pose,audit,sockets,setEnabled:on=>group.setEnabled(on)};
}
