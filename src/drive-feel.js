// Presentation & optional skill reward. Does not modify contact physics.
export function speedIntensity(v){return Math.max(0,Math.min(1,(Math.abs(v)-22)/58));}
// Detect a forward, high-speed pass at the trailing edge of the vehicle.
// Track clearance throughout the contact zone, and disqualify any actual collision.
export function nearPass(state,{a,b,c,e,halfD,halfX,speed,closing,grounded,hit}){
 if(state.done)return false;
 if(!grounded||hit){if(Math.max(a,b)>=-halfD-1&&Math.min(a,b)<=halfD+1)state.bad=true;}
 if(a < -halfD && b >= -halfD && b > a){state.entered=true;state.bad=!!hit||!grounded;state.min=Infinity;state.max=0;state.side=Math.sign(c+(e-c)*((-halfD-a)/(b-a)));}
 if(state.entered&&Math.max(a,b)>=-halfD&&Math.min(a,b)<=halfD){
  const t0=b===a?0:Math.max(0,Math.min(1,(-halfD-a)/(b-a))),t1=b===a?1:Math.max(0,Math.min(1,(halfD-a)/(b-a)));
  const l=c+(e-c)*Math.min(t0,t1),r=c+(e-c)*Math.max(t0,t1);
  const clearance=Math.sign(l)!==Math.sign(r)?0:Math.min(Math.abs(l),Math.abs(r));
  state.min=Math.min(state.min,clearance);state.max=Math.max(state.max,Math.abs(l),Math.abs(r));
  if(clearance<halfX+.15||speed<42||closing<8||!grounded||hit||b<a)state.bad=true;
 }
 if(state.entered&&a<halfD&&b>=halfD&&b>a){state.done=true;return !state.bad&&state.min<=halfX+.75&&state.max<=halfX+1.5;}
 return false;
}

// Solo-only handling: exact exponential response, immediate neutral and bounded high-speed steering.
export function steeringStep(previous,input,dt,speed){
 const target=Math.max(-1,Math.min(1,input));if(!target)return 0;
 const from=previous*target<0?0:previous;
 const tau=.045+.045*speedIntensity(speed);
 return target+(from-target)*Math.exp(-Math.max(0,dt)/tau);
}
export function steeringGain(speed){return 1-.18*speedIntensity(speed);}
export function soloDistanceFor(mode,value){return mode!=='free'&&String(value)==='3000'?3000:6000;}
export function finishReward(rank,kills,distance){return kills*75+Math.round(Math.max(100,1500-(rank-1)*70)*(distance===3000?.5:1));}
// Attack reach is checked at the actual strike, including locked attack side and altitude.
export function strikeReach(dx,dd,alt,side,weapon,kicking=false){return (dx>=0?1:-1)===side&&Math.abs(dx)<(kicking?2.2:weapon===1?2.8:3.5)&&Math.abs(dd)<3.8&&Math.abs(alt)<1.2;}
export function attackRecovery(weapon){return weapon===1?.16:.24;}
export function windupStep(remaining,dt,cancel=false){if(!(remaining>0)||cancel)return {remaining:0,strike:false};const left=Math.max(0,remaining-Math.max(0,dt));return left<=1e-9?{remaining:0,strike:true}:{remaining:left,strike:false};}

/* Bounded visual acceleration envelope, independent of vehicle physics. */
export function speedFeedback(previous,dt,{active,boost,speed,reduced=false}){
 if(!active)return {rush:0,pulse:0,boost:false,strength:0,fov:0};
 const time=Math.max(0,Math.min(.25,dt)),on=!!boost;
 const rush=Number(on)+(previous.rush-Number(on))*Math.exp(-time*(on?11:6));
 const pulse=(on&&!previous.boost?1:previous.pulse)*Math.exp(-time*5.5);
 const cruise=speedIntensity(speed);
 return {rush,pulse,boost:on,
   strength:reduced?0:Math.min(1,.32*cruise*(1-rush)+rush+.22*pulse),
   fov:reduced?0:6.5*cruise*(1-rush)+14*rush+1.6*pulse};
}
