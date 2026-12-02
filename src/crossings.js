// Partial bridge-deck openings. The outer lanes are continuous, including when portals change the visual theme.
const locations={road:940,jungle:2780,rift:940,tibet:2800,desert:4690,heaven:940,lava:2800,alien:4690};
export const GAP_HALF=3.4,GAP_CLEARANCE=.45,GAP_MARGIN=.55,GAP_DEPTH=5;
export function crossings(id){const start=locations[id];return start===undefined?[]:[{start,end:start+10,half:GAP_HALF,label:'断桥 · 两侧绕行或飞跃'}];}
export function crossingAt(id,d){return crossings(id).find(g=>d>=g.start&&d<g.end)||null;}
export function crossingAhead(id,d,lookahead=250){const g=crossings(id).find(g=>d<g.end&&d>=g.start-lookahead);return g?{...g,distance:Math.max(0,g.start-d)}:null;}
export function gapUnsafe(id,d,x,margin=GAP_MARGIN){return crossings(id).some(g=>d>g.start-margin&&d<g.end+margin&&Math.abs(x)<g.half+margin);}
// Clip the swept movement segment to the unsupported rectangle, then check clearance at both ends.
export function gapContact(id,d0,x0,y0,d1,x1,y1){
 for(const g of crossings(id)){
  let lo=0,hi=1;
  for(const [a,b,min,max] of [[d0,d1,g.start-.15,g.end+.15],[x0,x1,-g.half-GAP_MARGIN,g.half+GAP_MARGIN]]){
   const delta=b-a;if(Math.abs(delta)<1e-9){if(a<min||a>max){lo=2;break;}}else{const t0=(min-a)/delta,t1=(max-a)/delta;lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));}
  }
  if(lo>hi)continue;
  if(Math.min(y0+(y1-y0)*lo,y0+(y1-y0)*hi)>=GAP_CLEARANCE)continue;
  // If a lateral move off a sound deck causes the failure, roll back to that deck.
  if(!gapUnsafe(id,d0,x0,1))return {d:d0,x:x0,gap:g};
  // Failed landing over the opening: recover at the departure lip, not the far lip.
  const reverse=d1<d0;return {d:reverse?g.end+1.4:g.start-1.4,x:x0,gap:g};
 }
 return null;
}
export function crossingLane(id,d,index,currentX,lookahead=190){const g=crossings(id).find(g=>d>=g.start-lookahead&&d<=g.end+25);if(!g)return null;return {x:(Math.abs(currentX)>4.6?Math.sign(currentX):index%2?-1:1)*5.5,gap:g};}
export function moveToCrossingLane(x,target,dt,rate=9){return x+Math.max(-rate*dt,Math.min(rate*dt,target-x));}
