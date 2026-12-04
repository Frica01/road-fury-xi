// Lateral cross section and branch-only hills. Race layout is fixed across visual portals.
import {branchAt} from './routes.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
// Distinct horizontal alignments. Default road keeps legacy geometry.
const alignments={road:[35,150,18,73],rift:[34,145,20,70],jungle:[32,138,17,58],india:[19,170,9,85],tibet:[48,155,22,76],desert:[44,195,12,85],cyber:[22,160,12,65],heaven:[38,150,17,68],lava:[37,142,21,72],alien:[31,135,19,65],candy:[26,145,15,70],ocean:[24,180,10,90],sakura:[36,126,13,74],egypt:[27,188,13,100],moon:[32,172,21,85],giant:[41,132,16,67],tropical:[42,205,10,115],carnival:[28,126,22,78]};
// Explicit QA free-drive only. Legacy layout and map IDs remain intact.
const rebirthAlignments=Object.freeze({road:Object.freeze([19.6,111,10.08,54.02]),jungle:Object.freeze([15.36,96.6,8.16,40.6]),cyber:Object.freeze([11.44,115.2,6.24,46.8])});
export function rebirthLayout(id,mode,qa,requested,online=false){return qa===true&&requested===true&&!online&&mode==='free'&&Object.hasOwn(rebirthAlignments,id);}
const alignment=(id,rebirth)=>rebirth&&Object.hasOwn(rebirthAlignments,id)?rebirthAlignments[id]:alignments[id]||alignments.road;
export const roadCenter=(d,id='road',rebirth=false)=>{const [a,w,b,v]=alignment(id,rebirth);return a*Math.sin(d/w)+b*Math.sin(d/v);};
export const roadTurn=(d,id='road',rebirth=false)=>{
 const [a,w,b,v]=alignment(id,rebirth);
 const dx=a/w*Math.cos(d/w)+b/v*Math.cos(d/v);
 return (-a/w**2*Math.sin(d/w)-b/v**2*Math.sin(d/v))/(1+dx*dx)**1.5;
};
export const bank=(d,id='road',rebirth=false)=>clamp(-roadTurn(d,id,rebirth)*19,-.09,.09);
const amplitudes={road:2.1,rift:2.5,jungle:3.1,india:1.1,tibet:3.5,desert:3.2,cyber:1.4,heaven:2.8,lava:3,alien:2.7,candy:1.8,ocean:1,sakura:2.3,egypt:2.8,moon:3.1,giant:3.2,tropical:1.7,carnival:2.6};
const bump=(d,c,w)=>{const u=(d-c)/w;return Math.abs(u)<1?(1-u*u)**3:0;};
export function branchLift(id,d,b=branchAt(id,d)){if(!b)return 0;
 const mid=(b.start+b.end)/2,amp=amplitudes[id]??2;
 return amp*(bump(d,mid-48,65)+.62*bump(d,mid+85,['desert','tibet','jungle'].includes(id)?35:48));
}
// Piecewise linear lateral section so that mesh vertices and physics share the same surface.
export function lateralLift(id,d,x,rebirth=false){
 const b=branchAt(id,d),edge=clamp(x,-7,7)*bank(d,id,rebirth);
 if(!b)return edge;
 const u=x*b.side,weight=clamp((u-7)/5,0,1)*clamp((35-u)/13,0,1);
 return edge+branchLift(id,d,b)*weight;
}
export const crossBreaks=Object.freeze([-35,-22,-12,-7,0,7,12,22,35]);
export function lateralSamples(a,b){return [a,...crossBreaks.filter(x=>x>a&&x<b),b];}
export function curveFeedback(d,v,surface='main',wet=false,id='road',rebirth=false){
 const k=roadTurn(d,id,rebirth),a=v*v*k,grip=(surface==='main'?1:surface==='branch'?.85:.65)*(wet?.72:1);
 const excess=Math.max(0,Math.abs(a)-5.5*grip);
 return {lean:clamp(-Math.atan(a/9.81)*.7,-.42,.42),drift:-Math.sign(a)*Math.min(1.25,excess*.24),grip,bank:clamp(-k*19,-.09,.09)};
}
