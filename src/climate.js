// Climate controls are independent of the road topology. Progress never moves backwards.
export const PHASES=['dawn','day','dusk','night','storm','fog'];
export const PHASE_LABEL={dawn:'日出',day:'晴昼',dusk:'黄昏',night:'夜间',storm:'风雨',fog:'薄雾'};
const MAPS={road:['rain','leaves'],rift:['rain','leaves'],jungle:['rain','leaves'],india:['rain','leaves'],tibet:['snow','snow'],desert:['dust','dust'],cyber:['rain','none'],heaven:['cloud','cloud'],lava:['embers','embers'],alien:['dust','dust'],candy:['petals','petals'],ocean:['bubbles','bubbles'],sakura:["rain","petals"],egypt:["dust","dust"],moon:["dust","dust"],giant:["rain","petals"],tropical:["rain","leaves"],carnival:["rain","petals"]};
const NAMES={rain:'降雨',snow:'飘雪',dust:'风沙',cloud:'流云',embers:'火山灰',petals:'花瓣',bubbles:'水下气泡',none:'晴朗',leaves:'落叶'};
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function climateState(plan=null){return {progress:0,override:null,phase:'dawn',visual:null,clock:0,rgb:null,plan};}
export function nextPhase(phase){return PHASES[(PHASES.indexOf(phase)+1)%PHASES.length];}
export function phaseAt(progress){return progress<900?'dawn':progress<2100?'day':progress<3300?'storm':progress<4500?'dusk':progress<5400?'night':'fog';}
// FUN REVOLUTION III: bounded authored weather stories, seeded once per race.
// The manual six-phase cycle is unchanged; clearing is an automatic-only phase.
const stories=[
 ['storm','clearing','day','dusk'],
 ['day','storm','clearing','day'],
 ['fog','day','storm','clearing'],
 ['dawn','day','storm','clearing'],
 ['storm','clearing','dusk','night'],
 ['night','dawn','fog','day']
];
export function climatePlan(seed,distance=6000){
 let h=2166136261;for(const ch of String(seed)){h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;}
 const phases=stories[h%stories.length].slice(),length=Math.max(1,Number.isFinite(distance)?distance:6000);
 const first=.22+(h>>>8)%9*.01,second=.49+(h>>>16)%8*.01,third=.74+(h>>>24)%8*.01;
 return {phases,starts:[0,first*length,second*length,third*length],length};
}
export function plannedPhase(plan,progress){
 if(!plan)return phaseAt(progress);
 let at=Math.max(0,Number.isFinite(progress)?progress:0),i=0;
 while(i+1<plan.starts.length&&at>=plan.starts[i+1])i++;
 return plan.phases[i];
}
// Shared room clock, independent of player position, frame rate or reconnect history.
const blendKeys=['mix','hemi','sun','fog','night','precip','cloud','rain','particles','sunHeight','celestial','wet'];
export function sharedClimate(state,map,seconds){
 const plan=state.plan;if(!plan)return advanceClimate(state,map,0,0,false,'day',true);
 const t=Math.max(0,Number.isFinite(seconds)?seconds:0),cycle=Math.min(t,plan.length),phase=plannedPhase(plan,cycle),i=plan.phases.indexOf(phase);
 // Duplicate phases are legal; find the current index by its boundary instead.
 let index=0;while(index+1<plan.starts.length&&cycle>=plan.starts[index+1])index++;
 const target=cachedTarget(map,phase),previous=cachedTarget(map,index?plan.phases[index-1]:phase);
 const u=index?clamp((cycle-plan.starts[index])/7,0,1):1,a=u*u*(3-2*u),v=state.visual||(state.visual={...target});
 for(const k of blendKeys)v[k]=previous[k]+(target[k]-previous[k])*a;
 let tint=0;for(const shift of [16,8,0])tint|=Math.round(((previous.tint>>shift)&255)+(((target.tint>>shift)&255)-((previous.tint>>shift)&255))*a)<<shift;
 v.tint=tint;v.kind=target.kind;v.label=target.label;v.phase=phase;state.phase=phase;state.clock=t;state.progress=t;return v;
}
// The palette is mixed with the current realm's original colors, not a universal blue sky.
export function climateTarget(map,phase){
 const [event,ambient]=MAPS[map]||MAPS.road;
 const p={dawn:[0xf4b994,.26,.91,1.12,1,0,0,.24],day:[0xa8d6f1,.20,1,1,0,0,0,.19],dusk:[0xf0a079,.35,.72,.78,1,0,0,.32],night:[0x182847,.64,.34,.17,1,1,0,.08],storm:[0x718899,.48,.67,.40,1.8,0,.85,.72],fog:[0xb0bec1,.40,.78,.55,2.5,0,0,.56],clearing:[0xc8dce6,.27,.89,.82,1.35,0,.08,.42]}[phase]||[0xa8d6f1,.20,1,1,0,0,0,.19];
 const [tint,mix,hemi,sun,fog,night,precip,cloud]=p;
 const special=['cyber','lava','alien','ocean','moon'].includes(map);
 const kind=phase==='storm'||phase==='clearing'?event:ambient;
 return {phase,label:phase==='clearing'?({rain:'雨歇 · 云散',snow:'雪歇 · 云散',dust:'风沙渐息',cloud:'云海渐开',embers:'火山灰消散',petals:'花雨渐歇',bubbles:'水流渐静'}[event]||'云开雾散'):phase==='storm'?NAMES[event]:PHASE_LABEL[phase]||'晴昼',kind,tint,mix:special?mix*.45:mix,hemi,sun,fog:Math.max(1,fog),night:special&&map!=='ocean'?Math.max(.45,night):night,precip,cloud:map==='ocean'?0:cloud,celestial:map==='ocean'?0:1,sunHeight:phase==='day'?.78:phase==='dusk'||phase==='dawn'?.15:.35,rain:event==='rain'?precip:0,wet:event==='rain'?(phase==='storm'?1:phase==='clearing'?.65:0):0,particles:kind==='none'||kind==='rain'?0:phase==='storm'?1:phase==='clearing'?.18:.35};
}
const targetCache=new Map();
function cachedTarget(map,phase){const key=(Object.hasOwn(MAPS,map)?map:'road')+':'+phase;if(!targetCache.has(key))targetCache.set(key,Object.freeze(climateTarget(map,phase)));return targetCache.get(key);}
export function advanceClimate(state,map,d,dt,active,setting='auto',snap=false){
 if(active){state.progress=Math.max(state.progress,Number.isFinite(d)?d:0);state.clock+=clamp(dt,0,.1);}
 const phase=state.override||(setting==='auto'?plannedPhase(state.plan,state.progress):PHASES.includes(setting)?setting:'day');
 const target=PHASES.includes(phase)||phase==='clearing'?cachedTarget(map,phase):climateTarget(map,phase),a=snap||!state.visual?1:1-Math.exp(-clamp(dt,0,.1)*1.35);
 if(a===1){state.visual={...target};state.rgb=[16,8,0].map(b=>(target.tint>>b)&255);}else {const v=state.visual;for(const k of blendKeys){const rate=k==='wet'&&target.wet<v.wet?1-Math.exp(-clamp(dt,0,.1)*.22):a;v[k]+=(target[k]-v[k])*rate;} // color blend component-wise, without integer interpolation artifacts
 for(let i=0;i<3;i++)state.rgb[i]+=(((target.tint>>(16-i*8))&255)-state.rgb[i])*a;v.tint=(Math.round(state.rgb[0])<<16)|(Math.round(state.rgb[1])<<8)|Math.round(state.rgb[2]);v.kind=target.kind;v.label=target.label;v.phase=phase;}
 state.phase=phase;return state.visual;
}
export function weatherBudget(q){return q==='low'?{rain:360,ambient:40}:q==='mid'?{rain:720,ambient:80}:{rain:1200,ambient:144};}
const wrap=(x,n)=>((x%n)+n)%n;
const rand=(i,s)=>{const x=Math.sin(i*127.1+s*311.7)*43758.5453;return x-Math.floor(x);};
const seeds=Array.from({length:1200},(_,i)=>[rand(i,1),rand(i,2),rand(i,3)]);
// World anchored repeating cell: camera motion does not regenerate random rain positions each frame.
export function particlePosition(i,t,cam,kind,out=null,offset=0){
 const seed=seeds[i]||[rand(i,1),rand(i,2),rand(i,3)];
 const rain=kind==='rain',up=kind==='bubbles'||kind==='embers',drift=rain?4:kind==='dust'?8:1.8,fall=rain?24:up?-1.9:kind==='snow'?1.4:2.8;
 const x=cam.x+wrap(seed[0]*100+t*drift-cam.x,100)-50;
 const y=cam.y+wrap(seed[1]*35-t*fall-cam.y,35)-8;
 const z=cam.z+wrap(seed[2]*110+t*(rain?1:2)-cam.z,110)-90;
 if(out){out[offset]=x;out[offset+1]=y;out[offset+2]=z;return out;}return [x,y,z];
}
export function cameraMotion(state,dt,speed,air,landing,lean,active,reduced=false){
 if(reduced){state.lift=state.roll=state.bump=0;return state;}
 const t=clamp(dt,0,.05),a=1-Math.exp(-t*7),target=active?clamp(air*.11,0,1.1):0;
 const liftRate=target>state.lift?7:5.5,bumpTarget=active?clamp(landing*.12,0,.16):0;
 state.lift+=(target-state.lift)*(1-Math.exp(-t*liftRate));state.roll+=((active?clamp(lean*.055,-.035,.035):0)-state.roll)*a;
 state.bump+=(bumpTarget-state.bump)*(1-Math.exp(-t*(bumpTarget>state.bump?10:6)));
 return state;
}
// Decorative quality can be reduced independently of the actual scene and physics.
export function decorativeQuality(q,adaptiveLevel,enabled=true){
 return enabled&&adaptiveLevel>=2&&q==='high'?'mid':enabled&&adaptiveLevel>=2&&q==='mid'?'low':q;
}
export function decorativeDue(last,map,d,t,q,reduced){
 if(!last||last.map!==map||last.q!==q||last.reduced!==reduced||t<last.t)return true;
 if(last.d===d&&(last.t===t||reduced))return false;
 if(Math.abs(d-last.d)>=4||Math.floor(d/180)!==Math.floor(last.d/180))return true;
 if(reduced)return d!==last.d;
 return t-last.t+1e-9>=(q==='low'?1/30:q==='mid'?1/45:0);
}

export function windBend(t,seed,storm=0){return Math.sin(t*1.6+seed)*(.012+.024*clamp(storm,0,1))+Math.sin(t*3.1+seed*.7)*.006;}

// WORLDS III: ambient silhouettes in fixed roadside cells, with no collision effects.
const lifeProfiles={
 road:['gull',0xf1e7d5,0x8ca9b6,2.4,11,6],
 rift:['shard',0x60e4e9,0xb49aff,2.8,9,8],
 jungle:['bird',0x67d99c,0xffc06a,2.1,9,5],
 india:['pennant',0xf5b84c,0xd65b77,2.1,5,2],
 tibet:['pennant',0xe6f6ff,0x5caceb,2.2,8,2],
 desert:['gust',0xe9bf83,0xb67f4c,4.3,2,3],
 cyber:['drone',0x3ad8ff,0xd48dff,2.5,8,3],
 heaven:['gull',0xffe5a1,0xe3f3ff,3.6,12,5],
 lava:['ember',0xff7435,0xffc664,2.6,4,5],
 alien:['shard',0xae8bff,0x69e6d6,3.1,7,6],
 candy:['confetti',0xff83c5,0x8af0dc,1.7,5,5],
 ocean:['fish',0x6ce2de,0xf5bf72,3.4,8,5],
sakura:["confetti",0xe79bb9,0xffe0bf,2.1,7,5],egypt:["gust",0xd4a566,0xffde8c,2.1,7,5],moon:["shard",0x9ba8c3,0x83efff,2.1,7,5],giant:["shard",0xd47bc6,0xc2ff80,2.1,7,5],tropical:["gull",0xf5d49c,0x69d9e3,2.1,7,5],carnival:["confetti",0xff8b75,0xffd45b,2.1,7,5]
};
export const worldLifeBudget=q=>q==='low'?8:q==='mid'?16:24;
export function worldLifeActors(map,d,t,q,reduced=false){
 const profile=lifeProfiles[map];if(!profile||!Number.isFinite(d)||!Number.isFinite(t))return [];
 const [kind,color,accent,size,height,motion]=profile,base=Math.floor(d/180),count=worldLifeBudget(q),out=[];
 for(let i=0;i<count;i++){
  const cell=base+Math.floor(i/8),j=i%8,k=cell*8+j,phase=rand(k,7)*Math.PI*2,clock=reduced?0:t,side=j%2?1:-1;
  const distance=cell*180+75+(j%4)*16+Math.sin(clock*.34+phase)*motion;
  const x=side*(38+Math.floor(j/2)*7+Math.sin(clock*.6+phase)*motion);
  const y=height+rand(k,8)*7+Math.sin(clock*.9+phase)*Math.min(3,motion*.55);
  const giant=map==='ocean'&&j===0,scale=size*(giant?2.3:0.8+rand(k,9)*.4);
  out.push({kind:giant?'ray':kind,d:distance,x,y,size:scale,color,accent,phase:clock*2.1+phase,side});
 }
 return out;
}
// Low-poly silhouettes use at most four triangles per actor.
export function worldLifeTriangles(a){
 const f=Math.sin(a.phase),s=a.side<0?1:-1,tri=[];
 const add=(x,y,z,u,v,w,p,q,r,accent=false)=>tri.push({p:[x*s,y,z,u*s,v,w,p*s,q,r],color:accent?a.accent:a.color});
 switch(a.kind){
 case 'fish':
  add(-1,0,0,0,.42,0,.8,0,0);add(-1,0,0,.8,0,0,0,-.42,0,true);
  add(.65,0,0,1.35,.55,f*.2,1.35,-.55,f*.2);add(-.18,.28,0,.27,.72,0,.45,.15,0,true);break;
 case 'ray':
  add(-1.8,0,f*.3,0,.3,0,1.8,0,-f*.3);add(-1.8,0,f*.3,0,-.45,0,1.8,0,-f*.3,true);
  add(-.13,-.25,0,.13,-.25,0,0,-1.6,.3);break;
 case 'bird':case 'gull':
  add(-1.5,.35+f*.45,.2,0,0,0,-.35,.18,-.25);
  add(1.5,.35+f*.45,.2,0,0,0,.35,.18,-.25);
  add(-.25,-.15,0,.25,-.15,0,0,.45,-.2,true);break;
 case 'drone':
  add(-.9,.18,0,.9,.18,0,0,-.35,0);add(-.9,.18,0,0,.48,0,.9,.18,0,true);
  add(-1.25,.25+f*.08,0,-.4,.25,0,-.85,.43,0,true);add(.4,.25,0,1.25,.25+f*.08,0,.85,.43,0,true);break;
 case 'pennant':
  add(-.85,.42,0,.7,.35,f*.28,-.85,-.52,0);
  add(-.85,-.52,0,.7,.35,f*.28,.7,-.13,-f*.25,true);break;
 case 'gust':
  add(-1.7,-.1,0,1.7,.12,0,-.4,.35+f*.1,0);
  add(-1.2,-.35,0,1.3,-.15,0,.2,.1,0,true);break;
 case 'ember':
  add(-.5,-.7,0,.6,-.5,0,.1+f*.22,1.3,0);
  add(-.2,-.45,.03,.3,-.25,.03,.05+f*.15,.64,.03,true);break;
 case 'confetti':
  add(-.6,.3,f*.2,.45,.7,0,.6,-.3,-f*.2);add(-.6,.3,f*.2,.6,-.3,-f*.2,-.45,-.7,0,true);break;
 default:
  add(0,1,0,-.55,0,0,0,-1,0);add(0,1,0,.55,0,f*.22,0,-1,0,true);
 }
 return tri;
}

// WORLDS IV: sparse, scenic 3D landmarks, never collision objects.
const wonderPlans={
 ocean:[['whale',850,-42,20],['whale',2450,42,24],['whale',4450,-42,23]],
 heaven:[['dragon',950,48,24],['dragon',2850,-48,27],['dragon',4650,48,24]],
 lava:[['volcano',1050,-65,0],['volcano',2850,65,0],['volcano',4650,-65,0]],
 alien:[['ufo',950,45,24],['ufo',2850,-45,24],['ufo',4650,45,24]]
};
export const WONDER_CAPACITY=1536;
export function worldWonder(map,d,t,q,reduced=false){
 if(!Number.isFinite(d)||!Number.isFinite(t))return null;
 const entries=wonderPlans[map]||[],entry=entries.find(e=>e[1]-d>=-65&&e[1]-d<=290);
 if(!entry)return null;
 const [kind,at,x,y]=entry,clock=reduced?0:t;
 return {kind,d:at,x,y:y+(kind==='volcano'?0:Math.sin(clock*.45+at)*2),phase:clock,detail:q==='low'?6:q==='mid'?8:10};
}
// Local XYZ closed ellipsoids, tapering bodies and fins. Flat vertex colors
// supply volume cues even on low quality; no textures or point lights required.
export function wonderTriangles(a){
 if(!a)return [];
 const out=[],n=a.detail,f=Math.sin(a.phase*1.15),side=a.x<0?-1:1;
 const tri=(p,q,r,color)=>out.push({p:[...p,...q,...r],color});
 const ell=(x,y,z,rx,ry,rz,color,shade,rings=3,segments=n)=>{
  const vertex=(i,j)=>{const p=-Math.PI/2+i*Math.PI/rings,t=j*Math.PI*2/segments;return [x+rx*Math.cos(p)*Math.cos(t),y+ry*Math.sin(p),z+rz*Math.cos(p)*Math.sin(t)];};
  for(let i=0;i<rings;i++)for(let j=0;j<segments;j++){const p=vertex(i,j),q=vertex(i,j+1),r=vertex(i+1,j),s=vertex(i+1,j+1),c=i===0||j%4===0?shade:color;if(i>0)tri(p,q,r,c);if(i<rings-1)tri(q,s,r,c);}
 };
 if(a.kind==='whale'){
  ell(-3*side,0,0,13,4.3,4.2,0x377b9e,0x99d8df,4);
  ell(8*side,-.2,0,5.2,2.1,2.1,0x397e9e,0x8acdd7);
  const tail=16*side,y=f*1.5;
  tri([10*side,0,0],[tail,y,-6],[tail,y,0],0x286682);tri([10*side,0,0],[tail,y,0],[tail,y,6],0x347e9a);
  tri([-3*side,-1,2],[4*side,-3,8],[3*side,0,2],0x83c9d1);
  tri([-3*side,-1,-2],[4*side,-3,-8],[3*side,0,-2],0x286682);
  ell(-11*side,.4,3.2,.3,.3,.3,0x172e45,0x172e45,2,6);
 }else if(a.kind==='dragon'){
  const count=10;
  for(let i=0;i<count;i++){const x=(i-4.5)*3.3*side,y=Math.sin(i*.72-a.phase)*3.0,z=Math.cos(i*.72-a.phase)*1.8,r=1.9-i*.10;ell(x,y,z,2.6,r,r,0xd6a04d,0xffe6a1,3,6);}
  const x=-17*side,y=Math.sin(-a.phase)*3;
  ell(x,y,0,3.8,2.5,2.1,0xe7b650,0xffedb5,3,6);
  tri([x,y+1,0],[x-2*side,y+5,-1],[x+2*side,y+2,-1],0xffe4a1);
  tri([x,y+1,0],[x+2*side,y+5,1],[x+3*side,y+1,1],0xffe4a1);
  tri([x,y-1,1],[x-5*side,y-.2,2],[x-3*side,y+1,1],0xd6a04d);
 }else if(a.kind==='ufo'){
  ell(0,0,0,9,1.7,9,0x819caf,0x3c587b,4);
  ell(0,1.8,0,4,2.7,4,0x7fe7ee,0x3975a8,3);
  ell(0,-1.2,0,5,.65,5,0xb9a4ff,0x6570a5,2);
  for(let j=0;j<8;j++){const t=j*Math.PI/4+a.phase*.35,x=Math.cos(t)*7,z=Math.sin(t)*7;ell(x,-.35,z,.48,.48,.48,0x76fff0,0x76fff0,2,4);}
  // Remote planet forms part of the scenic silhouette, not sky lighting.
  ell(-side*14,27,-35,12,12,12,0x9478c2,0x544f98,4);
 }else if(a.kind==='volcano'){
  const rim=5;
  for(let j=0;j<n;j++){const t=j*Math.PI*2/n,u=(j+1)*Math.PI*2/n,p=[Math.cos(t)*22,0,Math.sin(t)*22],q=[Math.cos(u)*22,0,Math.sin(u)*22],r=[Math.cos(t)*rim,23,Math.sin(t)*rim],s=[Math.cos(u)*rim,23,Math.sin(u)*rim];tri(p,q,r,j%2?0x493b42:0x66504a);tri(q,s,r,0x59424a);tri([0,22.7,0],r,s,0xff9a35);}
  for(let i=0;i<5;i++){const h=(a.phase*2.1+i*4)%20,x=Math.sin(i*2+h*.15)*2.8;ell(x,24+h,0,1.4+h*.14,2.3,1.4+h*.14,i%2?0xf49b57:0x85696d,0x654f59,2,6);}
  for(let i=0;i<6;i++){const t=i*Math.PI/3,spread=3+((a.phase*4+i*2)%14),h=27+Math.sin(spread*.22)*7;tri([Math.cos(t)*spread,h,Math.sin(t)*spread],[Math.cos(t)*spread+.8,h-2,Math.sin(t)*spread],[Math.cos(t)*spread- .7,h-2,Math.sin(t)*spread+.6],0xffbd58);}
 }
 return out;
}
