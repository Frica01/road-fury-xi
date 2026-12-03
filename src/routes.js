// Shared longitudinal race coordinate (d) and lateral offset (x). All paths rejoin.
export const ROUTE_WINDOWS=Object.freeze([[400,1120],[2350,3060],[4000,4850]].map(Object.freeze));
export const BRANCH_HALF=3.1;
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const sideFor=mode=>mode==='india'?1:-1;
export function branchAt(mode,d){
 const index=ROUTE_WINDOWS.findIndex(([a,b])=>d>=a&&d<=b);
 if(index<0)return null;
 const [start,end]=ROUTE_WINDOWS[index],side=sideFor(mode),blend=smooth(Math.min(d-start,end-d)/230);
 return {index,start,end,side,x:side*(4.5+10.5*blend),half:BRANCH_HALF,blend};
}
export function roadBounds(mode,d){
 const b=branchAt(mode,d),edge=b?Math.max(8,Math.abs(b.x)+BRANCH_HALF+2*b.blend):8;
 return {min:b?.side===-1?-edge:-8,max:b?.side===1?edge:8};
}
export function roadSurface(mode,d,x,layout=mode){
 if(Math.abs(x)<=7)return {id:'main',label:'主公路',factor:1};
 const b=branchAt(layout,d);
 if(b&&Math.abs(x-b.x)<=b.half){
  const hard=['cyber','heaven','ocean','alien'].includes(mode);
  return {id:'branch',label:hard?'分支道路':'山野小路',factor:hard?.96:.88};
 }
 const sand=mode==='desert',snow=mode==='tibet';
 return {id:'offroad',label:sand?'沙地越野':snow?'雪地越野':'路外越野',factor:sand?.64:snow?.72:.76};
}
export function branchChoice(mode,d,index,mainTarget){
 const b=branchAt(mode,d);
 if(!b||((index+b.index)%3!==0))return {x:mainTarget,branch:false};
 // Merge smoothly rather than fighting the main-road lane controller.
 return {x:b.x,branch:true};
}
export function constrainRoute(mode,d,x){const {min,max}=roadBounds(mode,d);return Math.max(min,Math.min(max,x));}
export function surfaceSpeed(v,dt,factor,level,boost,speedFactor=1){
 if(factor>=1||v<=0)return v;
 const max=(boost?91+level*3:72+level*3)*factor*speedFactor;
 // Smooth but firm speed cap; no instant speed jump at a surface boundary.
 return Math.min(v,Math.max(max,v-32*dt));
}
export function branchRange(mode,d0,d1){
 let lo=Infinity,hi=-Infinity;
 for(let d=Math.floor(d0/5)*5;d<=d1+5;d+=5){const b=branchAt(mode,d);if(b){lo=Math.min(lo,b.x-b.half-.7);hi=Math.max(hi,b.x+b.half+.7);}}
 return Number.isFinite(lo)?{lo,hi}:null;
}
export function rescueLanes(mode,d,x){const b=branchAt(mode,d);return [...new Set([0,-3.5,3.5,-5.5,5.5,...(b?[b.x]:[])])].sort((a,b)=>Math.abs(a-x)-Math.abs(b-x));}

export function nextBranch(mode,d){const w=ROUTE_WINDOWS.find(([a])=>a>d);return w?{distance:w[0]-d,side:sideFor(mode)}:null;}
