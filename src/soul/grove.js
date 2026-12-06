// PROJECT GROVE I: actual Quaternius CC0 meshes, native Babylon presentation only.
import {center,height} from './logic.js';
export const GROVE_START=300,GROVE_END=430,MAX_WIND=.18;
export const PARTS=5,PACK_BYTES=585466,PACK_SHA='c3beffc4010b60b68f2ce660f7d9dcdf0a917896e6d77d98cd73b9a9676b93e7';
export const RAW_SHA='bef2f437a67a6760974e4adebd2f16d24b8c29e7751f0e0497e9267c1a97b3bc';
export const legacySite=d=>d>=GROVE_START&&d<=GROVE_END;
export function placements(){
 const a=[];
 for(const [side,ds] of [[-1,[304,321,337,353,371,389]],[1,[311,326,343,357,375,392]]]){
  ds.forEach((d,i)=>{const name=i%3===0?'CommonTree_1':'Pine_1';a.push({name,d,side,x:name==='CommonTree_1'?13.3:13.2,h:[9.4,10.2,8.6,10,9.8,8.4][i],yaw:(i*47+side*13+360)%360});});
 }
 [307,318,329,339,350,360,373,383,394,401,410,420].forEach((d,i)=>a.push({name:'Bush_Common',d,side:i%2===0?-1:1,x:11.1,h:1.3+i%3*.18,yaw:i*71%360}));
 [301,314,324,336,346,357,368,379,389,400,414,426].forEach((d,i)=>a.push({name:'Fern_1',d,side:i%2===0?1:-1,x:10.9,h:.75+i%3*.12,yaw:i*53%360}));
 return a;
}
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const decode=(s,Type)=>new Type(bytes(s).buffer);
const finite=a=>{for(const x of a)if(!Number.isFinite(x))throw Error('GROVE nonfinite data');};
export function buildGroveGeometry(data){
 if(data.archiveSHA256!=='34249255d72dd37fd9a99bde4c1ab8f6e08dd8238514e70e42ce4cf654713ff5')throw Error('GROVE archive identity');
 const models={},batches=new Map(),sites=placements();let triangles=0,minClearance=Infinity,rootAbove=-Infinity,rootBelow=Infinity,rootFar=0,zeroWeights=0,maxSpan=0;
 for(const name of new Set(sites.map(s=>s.name))){
  const raw=data.models[name];if(!raw?.length)throw Error('GROVE missing source '+name);
  let lo=Infinity,hi=-Infinity;
  const prims=raw.map(p=>{
   const pos=decode(p.p,Float32Array),normal=decode(p.n,Float32Array),uv=decode(p.uv,Float32Array),ind=decode(p.i,Uint16Array);
   if(pos.length!==p.vertices*3||normal.length!==pos.length||uv.length!==p.vertices*2||ind.length!==p.triangles*3||!data.textures[p.tex])throw Error('GROVE source structure');
   finite(pos);finite(normal);finite(uv);for(const i of ind)if(i>=p.vertices)throw Error('GROVE index');
   for(let i=1;i<pos.length;i+=3){lo=Math.min(lo,pos[i]);hi=Math.max(hi,pos[i]);}
   return {pos,normal,uv,ind,tex:p.tex};
  });if(!(hi>lo))throw Error('GROVE height');models[name]={lo,hi,prims};
 }
 for(const s of sites){
  const {lo,hi,prims}=models[s.name],scale=s.h/(hi-lo),x=s.x*s.side,root=height(s.d,x)-.02-.07,c=Math.cos(s.yaw*Math.PI/180),q=Math.sin(s.yaw*Math.PI/180);
  const wx=center(s.d)+x,phase=s.d*.071+s.side*.63;
  for(const p of prims){
   if(!batches.has(p.tex))batches.set(p.tex,{pos:[],normal:[],uv:[],weight:[],phase:[],indices:[]});
   const b=batches.get(p.tex),offset=b.pos.length/3,localZ=[];
   for(let i=0;i<p.pos.length;i+=3){
    const px=(c*p.pos[i]+q*p.pos[i+2])*scale+wx,py=(p.pos[i+1]-lo)*scale+root,pz=(-q*p.pos[i]+c*p.pos[i+2])*scale-s.d;
    const lat=s.side*(px-center(-pz));minClearance=Math.min(minClearance,lat-8.5);
    const w=MAX_WIND*Math.min(1,Math.max(0,(py-root-.08)/(s.h-.08)))**2;
    if(w===0){zeroWeights++;rootFar=Math.max(rootFar,lat);const delta=py-(height(-pz,px-center(-pz))-.02);rootAbove=Math.max(rootAbove,delta);rootBelow=Math.min(rootBelow,delta);}
    b.pos.push(px,py,pz);localZ.push(pz);b.normal.push(c*p.normal[i]+q*p.normal[i+2],p.normal[i+1],-q*p.normal[i]+c*p.normal[i+2]);b.weight.push(w);b.phase.push(phase);
   }
   for(const v of p.uv)b.uv.push(v);
   for(let i=0;i<p.ind.length;i+=3){const a=p.ind[i],e=p.ind[i+1],f=p.ind[i+2];maxSpan=Math.max(maxSpan,Math.max(localZ[a],localZ[e],localZ[f])-Math.min(localZ[a],localZ[e],localZ[f]));b.indices.push(offset+a,offset+e,offset+f);}
   triangles+=p.ind.length/3;
  }
 }
 const motionAllowance=MAX_WIND*(1+35/150+18/73)+(35/150**2+18/73**2)*maxSpan**2/8+.02;
 const audit={instances:sites.length,triangles,batches:batches.size,clearance:minClearance-motionAllowance,rootAbove,rootBelow,rootFar,zeroWeights,maxSpan,motionAllowance};
 if(audit.instances!==36||triangles!==70892||triangles>72000||batches.size!==5||audit.clearance<.3||rootFar>15||rootAbove>.1||rootBelow<-.3||zeroWeights===0)throw Error('GROVE layout gate '+JSON.stringify(audit));
 return {batches,audit};
}
const VS='precision highp float;attribute vec3 position;attribute vec3 normal;attribute vec2 uv;attribute float groveWeight;attribute float grovePhase;uniform mat4 worldViewProjection;uniform mat4 view;uniform float groveTime;uniform float groveWind;varying vec2 vUV;varying vec3 vN;varying float vDepth;void main(){vec3 p=position;float w=groveWeight*groveWind;p.x+=w*(.75*sin(groveTime*1.35+grovePhase+position.y*.18)+.25*sin(groveTime*2.3+grovePhase*.7));p.z+=w*.65*cos(groveTime*1.1+grovePhase);vUV=uv;vN=normal;vDepth=abs((view*vec4(p,1.0)).z);gl_Position=worldViewProjection*vec4(p,1.0);}';
const FS='precision highp float;uniform sampler2D albedo;uniform float cutoff;uniform vec3 groveFog;varying vec2 vUV;varying vec3 vN;varying float vDepth;void main(){vec4 c=texture2D(albedo,vUV);if(c.a<cutoff)discard;vec3 n=normalize(vN);float sun=abs(dot(n,normalize(vec3(.5,1.0,.35))));float lit=.70+.22*sun+.08*max(n.y,0.0);vec3 col=c.rgb*lit;float fog=clamp((vDepth-105.0)/165.0,0.0,1.0);gl_FragColor=vec4(mix(col,groveFog,fog),1.0);}';
async function unpack(){
 if(typeof DecompressionStream!=='function')throw Error('GROVE gzip unavailable');
 const arrays=await Promise.all(Array.from({length:PARTS},async(_,i)=>{const r=await fetch(new URL('grove-assets/part-'+i+'.bin',import.meta.url),{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('GROVE HTTP '+r.status);return new Uint8Array(await r.arrayBuffer());}));
 const pack=new Uint8Array(PACK_BYTES);let at=0;for(const a of arrays){pack.set(a,at);at+=a.length;}if(at!==PACK_BYTES)throw Error('GROVE payload size');
 const digest=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),x=>x.toString(16).padStart(2,'0')).join('');
 if(globalThis.crypto?.subtle&&await digest(pack)!==PACK_SHA)throw Error('GROVE payload digest');
 const raw=new Uint8Array(await new Response(new Blob([pack]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 if(raw.length!==1040308||(globalThis.crypto?.subtle&&await digest(raw)!==RAW_SHA))throw Error('GROVE raw digest');
 return JSON.parse(new TextDecoder().decode(raw));
}
const withTimeout=(p,ms)=>new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('GROVE resource timeout')),ms);p.then(x=>{clearTimeout(t);resolve(x);},e=>{clearTimeout(t);reject(e);});});
export async function createGrove(B,scene,engine,legacy,sampleSites,reduced){
 const meshes=[],materials=[],textures=[];let ready=false,error=null,enabled=true,active=false,time=0,distance=0,geo=null,dead=false;
 const clear=()=>{for(const m of meshes)m.dispose(false,false);for(const m of materials)m.dispose(false,false);for(const t of textures)t.dispose();meshes.length=materials.length=textures.length=0;};
 try{
  if(engine.webGLVersion<2)throw Error('GROVE requires WebGL2');
  const data=await unpack();geo=buildGroveGeometry(data);
  for(const [name,b] of geo.batches){
   const texInfo=data.textures[name];if(!(texInfo.cut>.19&&texInfo.cut<.21))throw Error('GROVE alpha cutoff');
   let tex;const loaded=new Promise((resolve,reject)=>{tex=new B.Texture('data:image/png;base64,'+texInfo.png,scene,false,false,B.Texture.TRILINEAR_SAMPLINGMODE,resolve,(message)=>reject(Error('GROVE texture '+message)));});
   textures.push(tex);tex.hasAlpha=true;tex.wrapU=tex.wrapV=B.Texture.WRAP_ADDRESSMODE;tex.anisotropicFilteringLevel=2;await withTimeout(loaded,15000);
   const mat=new B.ShaderMaterial('grove-'+name,scene,{vertexSource:VS,fragmentSource:FS},{attributes:['position','normal','uv','groveWeight','grovePhase'],uniforms:['worldViewProjection','view','groveTime','groveWind','cutoff','groveFog'],samplers:['albedo'],needAlphaBlending:false,needAlphaTesting:true});
   materials.push(mat);mat.backFaceCulling=false;mat.setTexture('albedo',tex);mat.setFloat('cutoff',texInfo.cut);mat.setFloat('groveTime',0);mat.setFloat('groveWind',0);mat.setColor3('groveFog',scene.fogColor);
   const mesh=new B.Mesh('grove-batch-'+name,scene),v=new B.VertexData();meshes.push(mesh);v.positions=new Float32Array(b.pos);v.normals=new Float32Array(b.normal);v.uvs=new Float32Array(b.uv);v.indices=b.pos.length/3>65535?new Uint32Array(b.indices):new Uint16Array(b.indices);v.applyToMesh(mesh);
   mesh.setVerticesData('groveWeight',new Float32Array(b.weight),false,1);mesh.setVerticesData('grovePhase',new Float32Array(b.phase),false,1);mesh.material=mat;mesh.isPickable=false;mesh.alwaysSelectAsActiveMesh=true;mesh.freezeWorldMatrix();
   await withTimeout(mat.forceCompilationAsync(mesh),15000);mesh.setEnabled(false);
  }
  ready=true;
 }catch(e){error=String(e?.message??e);console.warn('PROJECT GROVE fallback:',error);clear();}
 function update(d,t){
  distance=d;time=t;active=ready&&enabled&&!dead&&d>=GROVE_START-270&&d<=GROVE_END+120;
  const key=Math.floor(d/100);
  for(const s of legacy){const on=s.end>=key*100-120&&s.start<=key*100+450;for(const m of s.meshes)m.setEnabled(on&&!(ready&&enabled&&!dead));}
  if(ready&&enabled&&!dead)for(const s of sampleSites){if(!legacySite(s.d))continue;for(const m of s.original)m.setEnabled(false);scene.getMeshByName('world-fronds-'+s.d+'-'+s.side)?.setEnabled(false);}
  for(const m of meshes)m.setEnabled(active);
  for(const m of materials){m.setFloat('groveTime',reduced?0:t);m.setFloat('groveWind',reduced?0:1);}
 }
 function audit(){return {ready,enabled,active,error,reduced,distance,time,allocatedMeshes:meshes.length,allocatedMaterials:materials.length,allocatedTextures:textures.length,activeMeshes:meshes.filter(m=>m.isEnabled()).length,shaderReady:ready&&meshes.every(m=>m.material.isReady(m)),...(geo?.audit??{})};}
 return {setEnabled(on){enabled=!!on;},update,audit,dispose(){if(dead)return;dead=true;enabled=false;update(distance,time);clear();ready=false;active=false;}};
}
