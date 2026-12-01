// V11-K: visual-only rider animation, mechanical mesh data and distance budget.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function rideVisualState(speed=0){return {pitch:0,roll:0,brake:0,speed,near:true};}
export function rideVisualStep(s,{speed=0,steer=0,boost=false,braking=0,air=0,vy=0,down=false},dt){
 if(!(dt>0))return s;
 const decel=(Math.abs(s.speed)-Math.abs(speed))/dt;s.speed=speed;
 const fast=clamp(speed/80,0,1),brake=speed>.5?Math.max(clamp(braking,0,1),clamp((decel-4)/17,0,1)):0;
 // Negative rotation around X tilts the head toward the front (-Z).
 let pitch=-.045-.10*fast-(boost?.085:0)+brake*.13;
 let roll=-clamp(steer,-1,1)*.09*fast;
 if(air>.04){pitch=clamp(-.045+vy*.004,-.13,.08);roll*=.35;}
 if(speed<-.05){pitch=.025;roll=0;}
 if(down){pitch=0;roll=0;}
 const a=1-Math.exp(-dt*9);s.pitch+=(pitch-s.pitch)*a;s.roll+=(roll-s.roll)*a;s.brake+=((down?0:brake)-s.brake)*(1-Math.exp(-dt*13));return s;
}
export const lampLevels=(brake,night,rain,down=false)=>({tail:down?.18:.55+clamp(brake,0,1)*2.8+clamp(night,0,1)*.4,front:down?.2:.65+clamp(night,0,1)*1.7+clamp(rain,0,1)*.4});
export function detailNear(previous,distance,quality='high',hero=false){if(hero)return true;const limit=quality==='low'?18:quality==='mid'?30:45;return distance<=(previous?limit+8:limit);}
export function jetPulse(t,index){return [1+.055*Math.sin(t*33+index),1+.055*Math.cos(t*37+index),1+.12*Math.sin(t*25+index)+.06*Math.sin(t*47+index*2)];}
// Euler XYZ rotation around a point, consistent with Object3D default rotation order.
export function rotateRidePoint(p,pitch,roll,pivot=[0,1.23,.43]){const [x,y,z]=p.map((v,i)=>v-pivot[i]),c=Math.cos(roll),s=Math.sin(roll),xx=x*c-y*s,yy=x*s+y*c;return [xx+pivot[0],yy*Math.cos(pitch)-z*Math.sin(pitch)+pivot[1],yy*Math.sin(pitch)+z*Math.cos(pitch)+pivot[2]];}
function batch(){const positions=[],colors=[];const tri=(a,b,c,color)=>{for(const p of [a,b,c]){positions.push(...p);colors.push(...color);}};const quad=(a,b,c,d,col)=>{tri(a,b,c,col);tri(a,c,d,col);};return {positions,colors,tri,quad};}
const metal=[.37,.43,.49],dark=[.075,.085,.10],edge=[.58,.64,.69],rubber=[.038,.043,.05],gold=[.35,.23,.10];
// Wheel axle runs along X. Geometry uses local wheel coordinates and rotates with it.
export function wheelMechanics(hero=true){const b=batch(),n=hero?48:24,at=(x,r,a)=>[x,r*Math.cos(a),r*Math.sin(a)];
 for(const side of [-1,1])for(let i=0;i<n;i++){const a=i*2*Math.PI/n,c=(i+1)*2*Math.PI/n,x=side*.102;
  // Two annular bands plus bridge segments: real perforations rather than a painted disc.
  for(const [lo,hi,col] of [[.085,.135,metal],[.183,.216,edge],...(i%3!==1?[[.135,.183,metal]]:[])])b.quad(at(x,lo,a),at(x,hi,a),at(x,hi,c),at(x,lo,c),col);
  if(i%4===0)b.quad(at(x+side*.001,.216,a),at(x+side*.001,.227,a),at(x+side*.001,.227,c),at(x+side*.001,.216,c),dark);
 }
 if(hero)for(let i=0;i<n;i++){const a=i*2*Math.PI/n,c=a+.035;for(const side of [-1,1]){const offset=side*.10,shift=a+.065;b.quad(at(offset,.388,shift),at(side*.018,.447,a),at(side*.018,.447,c),at(offset,.388,shift+.035),rubber);}}
 return b;
}
export function bodyMechanics(hero=true){const b=batch(),n=hero?24:12;
 const ring=(x,y,z,r,a)=>[x+r*Math.cos(a),y+r*Math.sin(a),z];
 for(const side of [-1,1]){const x=side*.28,y=.62;for(let i=0;i<n;i++){const a=i*Math.PI*2/n,c=(i+1)*Math.PI*2/n;
  b.quad(ring(x,y,.57,.067,a),ring(x,y,.97,.086,a),ring(x,y,.97,.086,c),ring(x,y,.57,.067,c),metal);
  b.quad(ring(x,y,.97,.086,a),ring(x,y,1.068,.075,a),ring(x,y,1.068,.075,c),ring(x,y,.97,.086,c),edge);
  b.quad(ring(x,y,1.068,.075,a),ring(x,y,1.072,.054,a),ring(x,y,1.072,.054,c),ring(x,y,1.068,.075,c),edge);
  b.quad(ring(x,y,1.072,.054,a),ring(x,y,1.02,.050,a),ring(x,y,1.02,.050,c),ring(x,y,1.072,.054,c),dark);
 }}
 // Chain runs beside the rear sprocket; links are a single static detail batch.
 const links=hero?24:12;for(let i=0;i<links;i++){const z=.19+i*.73/links;for(const y of [.36,.57]){const d=.73/links*.77;b.quad([-.26,y-.017,z],[-.26,y+.017,z],[-.26,y+.017,z+d],[-.26,y-.017,z+d],i%2?gold:edge);}}
 return b;
}
