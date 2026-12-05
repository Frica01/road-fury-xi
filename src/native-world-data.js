// Original deterministic world data; shared analytic road stays authoritative.
import {terrainProfile,elevation} from './terrain.js';
import {roadCenter,lateralLift} from './roadshape.js';
import {roadBounds} from './routes.js';
import {crossingAt} from './crossings.js';
const table={
 road:['coast',0x343e49,0x4b7b59,0x73967d,0x365d48,0x72614b,9,1],
 rift:['rift',0x4c5159,0x526f60,0x829b80,0x356552,0x68554b,9,2],
 jungle:['rainforest',0x74543a,0x25563a,0x49865a,0x267451,0x76533a,14,2],
 india:['market',0x766151,0x9c784c,0xc4a875,0x798849,0x805b35,5,2],
 tibet:['alpine',0x465260,0x8194a6,0xe2edf1,0x315b56,0x5e554b,22,2],
 desert:['dunes',0x775b43,0xb47e43,0xe3b677,0x777e4c,0x86643f,12,2],
 cyber:['neon',0x323c50,0x33485f,0x45637b,0x437f88,0x43546a,8,2],
 heaven:['cloud',0xc0b8a6,0xa6bdd0,0xe4eef2,0x8aaf91,0xb2a088,12,2],
 lava:['basalt',0x453a3c,0x513c40,0x895549,0x774b3f,0x513c35,16,2],
 alien:['extraterrestrial',0x49465e,0x645c80,0x947eb5,0x6461a7,0x535b79,14,2],
 candy:['candy',0x735f83,0xb88db2,0xe8c1d4,0xa66ba8,0x8c739a,10,2],
 ocean:['reef',0x405d73,0x326e83,0x5e9bb0,0x429f91,0x527e91,9,2],
 sakura:['blossom',0x576050,0x71906c,0xa4b78b,0xc687a3,0x745c4e,9,2],
 egypt:['ruins',0x76614c,0xb58b53,0xe2be84,0x85854a,0x8d6e43,11,2],
 moon:['lunar',0x53586a,0x72788d,0xabaec0,0x787f96,0x575e73,13,2],
 giant:['giant-forest',0x485b4c,0x3b6a50,0x739378,0x36744d,0x785b45,16,2],
 tropical:['island',0x69645a,0x8eab72,0xb0c69a,0x4a8b59,0x85674b,8,1],
 carnival:['festival',0x515c77,0x7988a0,0xb1a4be,0x7d84a4,0x6f6d90,7,2]
};
export const WORLD_PROFILES=Object.freeze(Object.fromEntries(Object.entries(table).map(([id,[family,road,ground,peak,leaf,bark,height,sides]])=>[id,Object.freeze({family,road,ground,peak,leaf,bark,height,sides})])));
export const NATIVE_WORLDS=Object.freeze(['road','jungle','tibet']);
export const WORLD_STEP=40,ROAD_STEP=10;
export const linearRGB=h=>[16,8,0].map(s=>{const c=(h>>s&255)/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;});
const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
export function roadPoint(id,d,x){return [roadCenter(d,id)+x,elevation(d,terrainProfile(id,true))+lateralLift(id,d,x),-d];}
function grid(rows,cols,point,color){
 const p=[],c=[],ix=[];
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){p.push(...point(i,j));c.push(...color(i,j),1);}
 for(let i=0;i<rows-1;i++)for(let j=0;j<cols-1;j++){const k=i*cols+j;ix.push(k,k+1,k+cols,k+1,k+cols+1,k+cols);}
 const positions=Float32Array.from(p),normals=new Float32Array(p.length);
 for(let k=0;k<ix.length;k+=3){const a=ix[k]*3,b=ix[k+1]*3,d=ix[k+2]*3,u=[p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2]],v=[p[d]-p[a],p[d+1]-p[a+1],p[d+2]-p[a+2]],w=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const l of [a,b,d])for(let j=0;j<3;j++)normals[l+j]+=w[j];}
 for(let i=0;i<normals.length;i+=3){const n=Math.hypot(normals[i],normals[i+1],normals[i+2]);if(n<1e-9)throw Error('Degenerate surface');for(let j=0;j<3;j++)normals[i+j]/=n;}
 return {positions,indices:Uint16Array.from(ix),normals,colors:Float32Array.from(c)};
}
export function nativeRoad(id,start){
 if(!NATIVE_WORLDS.includes(id)||start%10||crossingAt(id,start+5))return null;
 const c=linearRGB(WORLD_PROFILES[id].road);
 return grid(5,3,(i,j)=>roadPoint(id,start+i*2.5,[-7,0,7][j]),(i,j)=>c.map(x=>x*(j===1?1.035:.965)*(1+.025*Math.sin((start+i*2.5)*.075))));
}
export function roadMatches(a,b){
 if(!a||!b||a.positions.length!==b.positions.length||a.indices.length!==b.indices?.length)return false;
 for(let i=0;i<a.positions.length;i++)if(Math.abs(a.positions[i]-b.positions[i])>.0001)return false;
 for(let i=0;i<a.indices.length;i++)if(a.indices[i]!==b.indices[i])return false;
 return true;
}
function ridgeHeight(id,d,x){const t=Math.max(0,Math.min(1,(Math.abs(x)-55)/60)),s=.56+.25*Math.sin(d/42+Math.sign(x)*1.3)+.16*Math.sin(d/19+.7)+.08*Math.cos(d/8.7);return t*WORLD_PROFILES[id].height*Math.max(.15,s);}
export function ridgePoint(id,d,x){const p=roadPoint(id,d,x);p[1]+=.08+ridgeHeight(id,d,x);return p;}
export function nativeWorldChunk(id,start){
 const p=WORLD_PROFILES[id];if(!p||start%40)throw Error('Invalid world chunk');
 const ridges=[],plants=[],base=linearRGB(p.ground),peak=linearRGB(p.peak);
 for(const side of p.sides===1?[-1]:[-1,1]){
  const xs=[55,64,78,96,122,150].map(x=>side*x).sort((a,b)=>a-b);
  ridges.push(grid(9,xs.length,(i,j)=>ridgePoint(id,start+i*5,xs[j]),(i,j)=>{const d=start+i*5,x=xs[j],t=Math.max(0,Math.min(1,ridgeHeight(id,d,x)/(p.height*.72))),a=id==='tibet'?Math.pow(t,1.7):t*.8;return base.map((v,k)=>(v+(peak[k]-v)*a)*(.94+.06*Math.sin(d*.07+x*.033)));}));
  const count=id==='jungle'?6:id==='tibet'?3:4;
  for(let i=0;i<count;i++){const seed=start*13+side*107+i*11,d=start+3+(i+.35)*34/count,offset=side*(62+hash(seed)*27),position=ridgePoint(id,d,offset),h=(id==='jungle'?5.2:id==='tibet'?3.5:3.8)+hash(seed+1)*(id==='jungle'?4:2.3),radius=h*(id==='jungle'?.38:id==='tibet'?.26:.32),yaw=hash(seed+2)*Math.PI*2,b=roadBounds(id,d);
   if(Math.abs(offset)-radius<Math.max(Math.abs(b.min),Math.abs(b.max))+12)throw Error('Prop near driveable lane');plants.push({position,h,radius,yaw,offset,d});
  }
 }
 return {id,start,ridges,plants};
}
export function worldPlan(d,loaded=[]){if(!Number.isFinite(d))throw Error('Nonfinite distance');const center=Math.floor(d/40)*40,wanted=Array.from({length:9},(_,i)=>center+(i-2)*40),old=new Set(loaded);return {wanted,create:wanted.filter(x=>!old.has(x)),evict:loaded.filter(x=>!wanted.includes(x))};}
