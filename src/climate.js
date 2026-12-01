// Climate controls are independent of the road topology. Progress never moves backwards.
export const PHASES=['dawn','day','dusk','night','storm','fog'];
export const PHASE_LABEL={dawn:'日出',day:'晴昼',dusk:'黄昏',night:'夜间',storm:'风雨',fog:'薄雾'};
const MAPS={road:['rain','leaves'],rift:['rain','leaves'],jungle:['rain','leaves'],india:['rain','leaves'],tibet:['snow','snow'],desert:['dust','dust'],cyber:['rain','none'],heaven:['cloud','cloud'],lava:['embers','embers'],alien:['dust','dust'],candy:['petals','petals'],ocean:['bubbles','bubbles']};
const NAMES={rain:'降雨',snow:'飘雪',dust:'风沙',cloud:'流云',embers:'火山灰',petals:'花瓣',bubbles:'水下气泡',none:'晴朗',leaves:'落叶'};
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function climateState(){return {progress:0,override:null,phase:'dawn',visual:null,clock:0,rgb:null};}
export function nextPhase(phase){return PHASES[(PHASES.indexOf(phase)+1)%PHASES.length];}
export function phaseAt(progress){return progress<900?'dawn':progress<2100?'day':progress<3300?'storm':progress<4500?'dusk':progress<5400?'night':'fog';}
// The palette is mixed with the current realm's original colors, not a universal blue sky.
export function climateTarget(map,phase){
 const [event,ambient]=MAPS[map]||MAPS.road;
 const p={dawn:[0xf4b994,.26,.91,1.12,1,0,0,.24],day:[0xa8d6f1,.20,1,1,0,0,0,.19],dusk:[0xf0a079,.35,.72,.78,1,0,0,.32],night:[0x182847,.64,.34,.17,1,1,0,.08],storm:[0x718899,.48,.67,.40,1.8,0,.85,.72],fog:[0xb0bec1,.40,.78,.55,2.5,0,0,.56]}[phase]||[0xa8d6f1,.20,1,1,0,0,0,.19];
 const [tint,mix,hemi,sun,fog,night,precip,cloud]=p;
 const special=['cyber','lava','alien','ocean'].includes(map);
 const kind=phase==='storm'?event:ambient;
 return {phase,label:phase==='storm'?NAMES[event]:PHASE_LABEL[phase]||'晴昼',kind,tint,mix:special?mix*.45:mix,hemi,sun,fog:Math.max(1,fog),night:special&&map!=='ocean'?Math.max(.45,night):night,precip,cloud:map==='ocean'?0:cloud,celestial:map==='ocean'?0:1,sunHeight:phase==='day'?.78:phase==='dusk'||phase==='dawn'?.15:.35,rain:event==='rain'?precip:0,particles:kind==='none'||kind==='rain'?0:phase==='storm'?1:.35};
}
export function advanceClimate(state,map,d,dt,active,setting='auto',snap=false){
 if(active){state.progress=Math.max(state.progress,Number.isFinite(d)?d:0);state.clock+=clamp(dt,0,.1);}
 const phase=state.override||(setting==='auto'?phaseAt(state.progress):PHASES.includes(setting)?setting:'day');
 const target=climateTarget(map,phase),a=snap||!state.visual?1:1-Math.exp(-clamp(dt,0,.1)*1.35);
 if(a===1){state.visual={...target};state.rgb=[16,8,0].map(b=>(target.tint>>b)&255);}else {const v=state.visual;for(const k of ['mix','hemi','sun','fog','night','precip','cloud','rain','particles','sunHeight','celestial'])v[k]+=(target[k]-v[k])*a; // color blend component-wise, without integer interpolation artifacts
 state.rgb=state.rgb.map((c,i)=>c+(((target.tint>>[16,8,0][i])&255)-c)*a);const rgb=state.rgb.map(Math.round);v.tint=(rgb[0]<<16)|(rgb[1]<<8)|rgb[2];v.kind=target.kind;v.label=target.label;v.phase=phase;}
 state.phase=phase;return state.visual;
}
export function weatherBudget(q){return q==='low'?{rain:360,ambient:40}:q==='mid'?{rain:720,ambient:80}:{rain:1200,ambient:144};}
const wrap=(x,n)=>((x%n)+n)%n;
const rand=(i,s)=>{const x=Math.sin(i*127.1+s*311.7)*43758.5453;return x-Math.floor(x);};
const seeds=Array.from({length:1200},(_,i)=>[rand(i,1),rand(i,2),rand(i,3)]);
// World anchored repeating cell: camera motion does not regenerate random rain positions each frame.
export function particlePosition(i,t,cam,kind){
 const seed=seeds[i]||[rand(i,1),rand(i,2),rand(i,3)];
 const rain=kind==='rain',up=kind==='bubbles'||kind==='embers',drift=rain?4:kind==='dust'?8:1.8,fall=rain?24:up?-1.9:kind==='snow'?1.4:2.8;
 const x=cam.x+wrap(seed[0]*100+t*drift-cam.x,100)-50;
 const y=cam.y+wrap(seed[1]*35-t*fall-cam.y,35)-8;
 const z=cam.z+wrap(seed[2]*110+t*(rain?1:2)-cam.z,110)-90;
 return [x,y,z];
}
export function cameraMotion(state,dt,speed,air,landing,lean,active){
 const t=clamp(dt,0,.05),a=1-Math.exp(-t*7),target=active?clamp(air*.11,0,1.1):0;
 state.lift+=(target-state.lift)*a;state.roll+=((active?clamp(lean*.055,-.035,.035):0)-state.roll)*a;
 state.bump+=((active?clamp(landing*.12,0,.16):0)-state.bump)*a;
 return state;
}

export function windBend(t,seed,storm=0){return Math.sin(t*1.6+seed)*(.012+.024*clamp(storm,0,1))+Math.sin(t*3.1+seed*.7)*.006;}
