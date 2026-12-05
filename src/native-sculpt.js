// Original procedural sculpt source, independent of Three/Babylon/DOM.
import {EXTRA_ART_IDS,appendGarageArt} from './native-garage-art.js';
import {nativeRaceMount} from './native-race-matrix.js';
export const SCULPT_IDS=Object.freeze(['rider','sport','duck','dragon']);
export const NATIVE_ASSET_IDS=Object.freeze([...SCULPT_IDS,...EXTRA_ART_IDS]);
export const SCULPT_LOD=Object.freeze({low:[10,8],mid:[18,14],high:[28,22]});
export const PALETTE=Object.freeze({
 scarlet:{c:[.78,.025,.045],metal:.28,rough:.28},ink:{c:[.025,.036,.055],metal:.05,rough:.59},
 carbon:{c:[.075,.095,.13],metal:.12,rough:.5},tire:{c:[.027,.03,.033],metal:0,rough:.84},
 alloy:{c:[.53,.62,.72],metal:.7,rough:.32},ivory:{c:[.89,.85,.68],metal:.05,rough:.43},
 visor:{c:[.045,.16,.23],metal:.24,rough:.19},amber:{c:[.97,.57,.025],metal:0,rough:.36},
 gold:{c:[.99,.31,.035],metal:0,rough:.41},jade:{c:[.035,.48,.31],metal:0,rough:.43},
 mint:{c:[.24,.72,.49],metal:0,rough:.46},violet:{c:[.24,.085,.39],metal:0,rough:.46}
});
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const lerp=(a,b,t)=>a+(b-a)*t;
export const qaxis=(axis,a)=>{const s=Math.sin(a/2);return [axis[0]*s,axis[1]*s,axis[2]*s,Math.cos(a/2)]};
const unit=v=>{const n=Math.hypot(...v);return n>1e-10?v.map(x=>x/n):[0,0,1]};
function alignZ(a,b){const d=unit(b.map((v,i)=>v-a[i]));return d[2]<-.999999?[0,1,0,0]:unit4([-d[1],d[0],0,1+d[2]]);}
function unit4(v){const n=Math.hypot(...v);return v.map(x=>x/n);}
function normals(p,i){
 const n=new Float32Array(p.length);
 for(let k=0;k<i.length;k+=3){const a=i[k]*3,b=i[k+1]*3,c=i[k+2]*3,u=[p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2]],v=[p[c]-p[a],p[c+1]-p[a+1],p[c+2]-p[a+2]],w=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const j of [a,b,c])for(let d=0;d<3;d++)n[j+d]+=w[d];}
 for(let k=0;k<n.length;k+=3){const v=unit([n[k],n[k+1],n[k+2]]);n.set(v,k);}return n;
}
function result(p,i){const positions=Float32Array.from(p),indices=Uint16Array.from(i);return {positions,indices,normals:normals(positions,indices)};}
// Closed axial loft: asymmetric authored stations with smooth Catmull interpolation.
// Shared pole vertices and seam-free rings. Forward is -Z; Y up; metres.
export function loft(stations,tier){
 const [sides,segments]=SCULPT_LOD[tier],p=[],i=[];
 const sample=t=>{const x=t*(stations.length-1),k=Math.min(stations.length-2,Math.floor(x)),u=x-k,a=stations[Math.max(0,k-1)],b=stations[k],c=stations[k+1],d=stations[Math.min(stations.length-1,k+2)];return b.map((v,j)=>{if(j===0)return lerp(v,c[j],u);return .5*((2*v)+(-a[j]+c[j])*u+(2*a[j]-5*v+4*c[j]-d[j])*u*u+(-a[j]+3*v-3*c[j]+d[j])*u*u*u);});};
 const first=stations[0],last=stations.at(-1);p.push(first[1],first[2],first[0]);
 for(let j=1;j<segments;j++){const [z,cx,cy,rx,ry]=sample(j/segments);for(let k=0;k<sides;k++){const a=k*TAU/sides;p.push(cx+Math.max(.0005,rx)*Math.cos(a),cy+Math.max(.0005,ry)*Math.sin(a),z);}}
 const end=p.length/3;p.push(last[1],last[2],last[0]);
 for(let k=0;k<sides;k++){const a=1+k,b=1+(k+1)%sides;i.push(0,b,a);for(let j=0;j<segments-2;j++){const c=1+j*sides+k,d=1+j*sides+(k+1)%sides;i.push(c,d,c+sides,d,d+sides,c+sides);}i.push(end,1+(segments-2)*sides+k,1+(segments-2)*sides+(k+1)%sides);}
 return result(p,i);
}
function oval(rx,ry,rz,tier){const s=[];for(let k=0;k<=12;k++){const a=Math.PI*k/12;s.push([-Math.cos(a)*rz,0,0,rx*Math.sin(a),ry*Math.sin(a)]);}return loft(s,tier);}
function tire(R,r,tier){const [n,m0]=SCULPT_LOD[tier],m=Math.max(8,Math.floor(m0*.6)),p=[],i=[];for(let j=0;j<n;j++)for(let k=0;k<m;k++){const a=TAU*j/n,b=TAU*k/m;p.push(r*Math.sin(b),(R+r*Math.cos(b))*Math.cos(a),(R+r*Math.cos(b))*Math.sin(a));}
 for(let j=0;j<n;j++)for(let k=0;k<m;k++){const a=j*m+k,b=((j+1)%n)*m+k,c=j*m+(k+1)%m,d=((j+1)%n)*m+(k+1)%m;i.push(a,b,c,b,d,c);}return result(p,i);}
export function sculpt(id,tier='high',evolution=false){
 if(!NATIVE_ASSET_IDS.includes(id)||!SCULPT_LOD[tier])throw Error('Unknown sculpt/LOD');
 const nodes=[];
 const add=(name,parent,at=[0,0,0],geometry=null,material=null,rotation=[0,0,0,1],motion=null)=>{if(nodes.some(n=>n.name===name))throw Error('Duplicate joint');const index=nodes.length;nodes.push({name,parent,at,geometry,material,rotation,motion});return index;};
 const joint=(name,parent,at,motion=null)=>add(name,parent,at,null,null,[0,0,0,1],motion);
 const ball=(name,parent,at,dim,mat,rot=[0,0,0,1])=>add(name,parent,at,oval(...dim,tier),mat,rot);
 const shell=(name,parent,at,stations,mat,rot=[0,0,0,1])=>add(name,parent,at,loft(stations,tier),mat,rot);
 const limb=(name,parent,a,b,r1,r2,mat)=>{const center=a.map((v,i)=>(v+b[i])/2),len=Math.hypot(...a.map((v,i)=>v-b[i]));return ball(name,parent,center,[r1,r2,len/2+Math.min(r1,r2)*.5],mat,alignZ(a,b));};
 const root=joint(id,-1,[0,0,0]);
 const evolved=!!evolution&&nativeRaceMount(id);
 function rider(parent,seat,animal=false,standalone=false,posture=null){
  const rider=joint('rider-root',parent,[0,seat,0]),head=joint('helmet-joint',rider,[0,.81,-.12],'head');
  shell('tailored-jacket',rider,[0,.36,.05],evolved?[[-.36,0,.04,0,0],[-.25,0,.10,.21,.27],[-.12,0,.04,.31,.39],[.05,0,.015,.34,.41],[.19,0,-.015,.31,.35],[.29,0,-.055,.23,.26],[.37,0,-.09,0,0]]:[[-.33,0,.06,0,0],[-.21,0,.09,.23,.28],[.02,0,.02,.34,.42],[.25,0,-.035,.29,.34],[.36,0,-.09,0,0]],'ink',qaxis([1,0,0],-.32));
  if(evolved)shell('back-protector',rider,[0,.40,.25],[[0,0,0,0,0],[.035,0,.01,.21,.27],[.075,0,.02,.23,.29],[.12,0,0,.17,.21],[.15,0,0,0,0]],'scarlet');else ball('back-protector',rider,[0,.40,.29],[.24,.26,.07],'scarlet');
  shell('helmet',head,[0,0,0],evolved?[[-.32,0,-.045,0,0],[-.25,0,-.035,.20,.18],[-.12,0,.005,.277,.26],[.05,0,.025,.29,.29],[.20,0,.02,.255,.265],[.28,0,.005,.16,.18],[.34,0,0,0,0]]:[[-.29,0,-.015,0,0],[-.21,0,-.01,.23,.17],[0,0,.025,.285,.285],[.22,0,.015,.23,.25],[.32,0,0,0,0]],'ivory');
  ball('dark-visor',head,[0,-.025,-.23],[.255,.135,.09],'visor');
  ball('helmet-rear-stripe',head,[0,.07,.27],[.075,.21,.045],'scarlet');
  for(const side of [-1,1]){const k=side<0?'L':'R',x=side*.25;
   const shoulder=joint('shoulder-'+k,rider,[x,.53,-.03]);
   ball('shoulder-pad-'+k,shoulder,[0,0,0],[.14,.15,.17],'scarlet');
   const upper=posture==='hanging'?[side*.09,.28,.02]:posture==='standing'?[side*.25,-.11,-.10]:[side*.10,-.19,-.26];
   const lower=posture==='hanging'?[0,.23,.07]:posture==='standing'?[side*.22,-.04,-.07]:[side*.055,-.09,-.25];
   limb('sleeve-'+k,shoulder,[0,0,0],upper,.113,.113,'ink');
   const elbow=joint('elbow-'+k,shoulder,upper);
   limb('forearm-'+k,elbow,[0,0,0],lower,.086,.086,'carbon');
   ball('glove-'+k,elbow,posture?lower:[side*.055,-.09,-.26],[.095,.08,.11],'ink');
   const hip=joint('hip-'+k,rider,[side*(posture==='pedal'?.24:.20),.02,.15]);
   const kneeAt=posture==='pedal'?[0,-.40,0]:[side*.16,-(standalone?.47:animal?.32:.36),standalone?0:-.27];
   limb('trouser-'+k,hip,[0,0,0],kneeAt,.125,.13,'ink');
   const knee=joint('knee-'+k,hip,kneeAt);
   const ankle=posture==='pedal'?[0,-.40,0]:[0,-(standalone?.43:animal?.24:.24),standalone?0:.30];
   limb('shin-'+k,knee,[0,0,0],ankle,.095,.10,'carbon');
   const boot=ball('boot-'+k,knee,[ankle[0],ankle[1]-.015,ankle[2]-.065],[.105,.095,.19],'ink');
   if(evolved&&posture==='pedal'){nodes[hip].pedalLeg={side,seat,part:'hip'};nodes[knee].pedalLeg={side,seat,part:'knee'};nodes[boot].pedalLeg={side,seat,part:'boot'};}
  }
 }
 if(id==='rider'){rider(root,1.01,false,true);}
 if(id==='sport'){
  shell('continuous-aero-fairing',root,[0,0,0],evolved?[[-1.26,0,.94,0,0],[-1.12,0,.98,.21,.15],[-.91,0,.95,.36,.25],[-.68,0,.88,.40,.32],[-.42,0,.79,.36,.34],[-.10,0,.73,.29,.28],[.26,0,.73,.23,.21],[.60,0,.81,.18,.15],[1.02,0,.88,0,0]]:[[-1.22,0,.91,0,0],[-1.03,0,.95,.32,.23],[-.72,0,.91,.39,.32],[-.32,0,.88,.34,.40],[.05,0,.80,.29,.31],[.45,0,.78,.25,.25],[.99,0,.88,0,0]],'scarlet');
  shell('sculpted-fuel-tank',root,[0,0,0],evolved?[[-.75,0,1.07,0,0],[-.58,0,1.12,.24,.19],[-.36,0,1.16,.34,.23],[-.10,0,1.15,.35,.23],[.15,0,1.11,.29,.19],[.36,0,1.05,.19,.12],[.55,0,1.01,0,0]]:[[-.72,0,1.04,0,0],[-.49,0,1.10,.31,.26],[-.09,0,1.14,.35,.25],[.36,0,1.07,.25,.18],[.56,0,1.02,0,0]],'scarlet');
  shell('swept-tail',root,[0,0,0],[[.13,0,1.01,0,0],[.40,0,1.08,.26,.17],[.82,0,1.04,.30,.15],[1.17,0,1.08,0,0]],'scarlet');
  ball('seat',root,[0,1.13,.48],[.26,.078,.38],'ink');ball('windscreen',root,[0,1.22,-.87],[.25,.19,.15],'visor',qaxis([1,0,0],-.55));
  ball('tail-light',root,[0,1.07,1.03],[.21,.055,.09],'ivory');
  for(const z of [-.91,.91]){const k=z<0?'front':'rear',w=joint(k+'-axle',root,[0,.43,z],'wheel');
   add(k+'-tread',w,[0,0,0],tire(.32,.105,tier),'tire');ball(k+'-hub',w,[0,0,0],[.105,.27,.27],'alloy');
   for(let j=0;j<5;j++){const a=j*TAU/5;ball(k+'-spoke-'+j,w,[.11,.15*Math.cos(a),.15*Math.sin(a)],[.025,.135,.028],'carbon',qaxis([1,0,0],a));}
  }
  for(const side of [-1,1]){const k=side<0?'L':'R';limb('fork-'+k,root,[side*.21,.43,-.91],[side*.25,1.17,-.55],.047,.047,'alloy');limb('swingarm-'+k,root,[side*.18,.61,.18],[side*.22,.43,.91],.064,.05,'carbon');limb('exhaust-'+k,root,[side*.29,.60,.28],[side*.30,.67,1.02],.073,.07,'alloy');limb('handle-'+k,root,[0,1.24,-.47],evolved?[side*.405,1.41,-.54]:[side*.43,1.26,-.54],.036,.036,'carbon');if(evolved)ball('contact-grip-'+k,root,[side*.405,1.41,-.54],[.085,.045,.045],'ink');}
  rider(root,1.16);
 }
 if(id==='duck'||id==='dragon'){
  const duck=id==='duck',main=duck?'amber':'jade',accent=duck?'gold':'mint';
  const body=joint('creature-body',root,[0,0,0],duck?'bob':'float');
  shell('single-sculpt-body',body,[0,0,0],evolved?(duck?[[-1.02,0,.81,0,0],[-.80,0,.80,.33,.29],[-.48,0,.82,.49,.40],[-.10,0,.83,.58,.48],[.28,0,.81,.64,.45],[.68,0,.83,.46,.32],[.96,0,.88,.25,.19],[1.17,0,.93,0,0]]:[[-1.04,0,.85,0,0],[-.76,0,.83,.33,.29],[-.48,0,.80,.48,.38],[-.12,0,.78,.55,.43],[.25,0,.78,.56,.40],[.70,0,.79,.35,.26],[1.12,0,.86,0,0]]):[[-.98,0,.78,0,0],[-.68,0,.77,.39,.36],[-.25,0,.80,.57,.49],[.24,0,.80,.62,.46],[.75,0,.80,.39,.30],[1.15,0,.91,0,0]],main);
  const head=joint('creature-neck',body,[0,1.13,-.56],'look');
  shell('expressive-head',head,[0,0,0],[[-.58,0,.05,0,0],[-.38,0,.06,.28,.28],[-.05,0,.13,.45,.39],[.30,0,.10,.39,.34],[.52,0,.03,0,0]],main);
  if(duck){shell('broad-beak',head,[0,-.025,-.29],evolved?[[-.49,0,-.01,0,0],[-.39,0,-.005,.20,.065],[-.26,0,0,.32,.105],[-.07,0,.015,.34,.125],[.10,0,.025,.19,.09],[.17,0,.035,0,0]]:[[-.43,0,0,0,0],[-.32,0,0,.30,.10],[-.08,0,.005,.31,.13],[.13,0,.025,0,0]],accent);}
  else{if(evolved)shell('muzzle',head,[0,-.015,-.43],[[-.35,0,-.01,0,0],[-.23,0,.015,.25,.15],[-.06,0,.02,.33,.22],[.17,0,.045,.31,.20],[.31,0,.07,0,0]],accent);else ball('muzzle',head,[0,-.015,-.43],[.31,.22,.32],accent);}
  for(const side of [-1,1]){const k=side<0?'L':'R';
   ball('eye-'+k,head,[side*.32,.22,-.28],[.105,.12,.073],'ivory');ball('pupil-'+k,head,[side*.34,.22,-.33],[.06,.073,.035],'ink');
   if(!duck)limb('horn-'+k,head,[side*.27,.34,.05],[side*.34,.58,.20],.085,.075,'ivory');
   const wing=joint('wing-'+k,body,[side*.39,.87,.03],side<0?'wingL':'wingR');
   shell('wing-surface-'+k,wing,[side*(duck?.16:.30),0,.07],[[-.46,0,0,0,0],[-.24,0,.04,duck?.21:.40,.13],[.12,side*.08,.01,duck?.19:.39,.13],[.55,side*.13,.06,0,0]],duck?'amber':'violet',qaxis([0,0,1],side*(duck?.22:.15)));
   const leg=joint('leg-'+k,body,[side*.30,.48,.10],side<0?'legL':'legR');
   limb('thigh-'+k,leg,[0,0,0],[0,-.22,.06],.105,.10,main);const foot=joint('ankle-'+k,leg,[0,-.21,.06],side<0?'footL':'footR');
   if(evolved)shell('foot-'+k,foot,[0,-.16,-.08],[[-.29,0,0,0,0],[-.19,0,-.005,duck?.185:.145,.075],[0,0,.015,.16,.085],[.17,0,.015,.12,.065],[.25,0,.02,0,0]],accent);else ball('foot-'+k,foot,[0,-.16,-.08],[.16,.085,.26],accent);
  }
  const tail=joint('tail-pivot',body,[0,.88,.70],'tail');
  shell('tail-sculpt',tail,[0,0,0],[[-.08,0,0,0,0],[.16,0,.015,.30,.22],[duck?.41:.65,0,.10,.19,.12],[duck?.60:1.02,0,.25,0,0]],main);
  if(evolved){shell('rider-saddle',body,[0,1.13,.17],[[-.47,0,0,0,0],[-.30,0,.035,.26,.10],[.05,0,.025,.34,.11],[.28,0,.04,.30,.10],[.44,0,.05,0,0]],'carbon');for(const side of [-1,1]){const k=side<0?'L':'R';limb('saddle-rein-'+k,body,[side*.26,1.19,-.18],[side*.405,1.47,-.54],.034,.034,'carbon');ball('contact-grip-'+k,body,[side*.405,1.47,-.54],[.082,.045,.045],'ink');}}else ball('rider-saddle',body,[0,1.15,.25],[.34,.10,.35],'carbon');rider(body,1.22,true);
 }
 if(EXTRA_ART_IDS.includes(id))appendGarageArt(id,{root,joint,ball,shell,limb,add,tire,tier,qaxis,rider,nodes,evolved});
 return {id,tier,evolution:evolved,nodes,triangles:nodes.reduce((n,x)=>n+(x.geometry?.indices.length||0)/3,0),joints:nodes.filter(x=>!x.geometry).length};
}
// Rigid joint motion. Source distance/time controls visuals only; no root motion.
export function sculptPose(node,state){const d=state.d||0,t=state.raceSeconds||0,v=Math.abs(state.v||0),stride=d*TAU/.92,walk=Math.min(1,v/8);let at=[...node.at],rotation=node.rotation;
 const phase=node.evolutionPhase??(node.motion==='legR'||node.motion==='footR'?Math.PI:0);
 switch(node.motion){case 'wheel':rotation=qaxis([1,0,0],-d/.425);break;case 'head':rotation=qaxis([0,1,0],clamp(state.steer||0,-1,1)*.08);break;
 case 'bob':at[1]+=.035*Math.abs(Math.sin(stride))*walk;break;case 'float':{const f=node.evolutionFloat;at[1]+=(f?.amplitude??.045)*Math.sin(t*(f?.frequency??5));break;}
 case 'look':rotation=qaxis([0,1,0],.08*Math.sin(t*2));break;
 case 'legL':case 'legR':rotation=qaxis([1,0,0],.46*Math.sin(stride+phase)*walk);break;
 case 'footL':case 'footR':rotation=qaxis([1,0,0],-.24*Math.sin(stride+phase)*walk);break;
 case 'wingL':case 'wingR':{const f=node.evolutionWing;rotation=qaxis([0,0,1],(node.motion==='wingL'?-1:1)*((f?.rest??.12)+(f?.amplitude??.22)*Math.sin(t*(f?.frequency??6))));break;}
 case 'flight-tassel':rotation=qaxis([1,0,0],.18*Math.sin(t*4.4+(node.evolutionPhase??0))*walk);break;
 case 'comic-flush':rotation=qaxis([0,0,1],.12*Math.sin(t*4)*walk);break;case 'comic-cargo':rotation=qaxis([1,0,0],.09*Math.sin(d*1.8)*walk);break;
 case 'tail':rotation=qaxis([0,1,0],.15*Math.sin(t*5));break;
 case 'swivel':rotation=qaxis([0,1,0],.07*Math.sin(d*.9)*walk);break;case 'pedal':rotation=qaxis([1,0,0],-d/.27);break;}
 if(node.pedalLeg){const {side,seat,part}=node.pedalLeg,angle=-d/.27,py=.48+side*.15*Math.cos(angle)+.095,pz=.02+side*.15*Math.sin(angle),dy=py-(seat+.02),dz=pz-.15;
  const distance=Math.min(.79999,Math.max(.00001,Math.hypot(dy,dz))),base=Math.atan2(-dz,-dy),bend=Math.acos(distance/.80),hip=base+bend,knee=-2*bend;
  if(part==='hip')rotation=qaxis([1,0,0],hip);if(part==='knee')rotation=qaxis([1,0,0],knee);if(part==='boot'){at=[0,-.40,0];rotation=qaxis([1,0,0],-hip-knee);}
 }
 return {at,rotation};
}
