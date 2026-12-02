// Original synthesized, mono one-shots; generated only for a selected mount on demand.
const RATE=24000,TAU=Math.PI*2,MAX_CACHE=4;
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const profiles=Object.freeze({
 sport:{kind:'motor',pulses:[[0,.33,95,210,.9],[.35,.20,210,130,.55]]},
 cruiser:{kind:'motor',pulses:[[0,.26,58,91,1],[.29,.31,72,45,.8]]},
 trike:{kind:'rattle',pulses:[[0,.20,85,125,1],[.23,.23,115,75,.65]]},
 cloud:{kind:'chime',pulses:[[0,.40,430,620,.8],[.18,.41,640,840,.65]]},
 hover:{kind:'hover',pulses:[[0,.47,165,480,1]]},
 shuttle:{kind:'hover',pulses:[[0,.25,330,850,1],[.28,.27,480,220,.65]]},
 sword:{kind:'blade',pulses:[[0,.46,850,1420,1],[.17,.34,1500,920,.48]]},
 owl:{kind:'hoot',pulses:[[0,.24,385,305,1],[.29,.36,340,265,.8]]},
 duck:{kind:'quack',pulses:[[0,.22,205,145,1],[.28,.23,232,160,.92]]},
 dragon:{kind:'growl',pulses:[[0,.67,87,44,1]]},
 chair:{kind:'creak',pulses:[[0,.26,750,320,1],[.30,.21,480,850,.7]]},
 fish:{kind:'splash',pulses:[[0,.17,460,120,1],[.21,.15,350,90,.8],[.39,.12,750,170,.55]]},
 horse:{kind:'whinny',pulses:[[0,.15,110,60,.8],[.16,.11,125,55,.65],[.29,.39,510,180,1]]},
 broom:{kind:'magic',pulses:[[0,.31,360,960,1],[.30,.22,1060,620,.65]]},
 carpet:{kind:'bells',pulses:[[0,.36,660,620,.8],[.16,.32,880,820,.75],[.34,.29,1100,990,.55]]},
 toilet:{kind:'flush',pulses:[[0,.60,370,95,1]]},banana:{kind:'cycle',pulses:[[0,.14,880,740,1],[.19,.12,980,820,.8],[.34,.16,280,170,.7]]},eagle:{kind:'screech',pulses:[[0,.32,980,520,1],[.35,.22,780,390,.65]]},cart:{kind:'cart',pulses:[[0,.17,170,330,.8],[.20,.30,540,190,1]]},bath:{kind:'bubble',pulses:[[0,.16,340,710,1],[.19,.15,420,910,.8],[.38,.18,560,1040,.65]]}
});
export const mountVoiceIds=Object.freeze(Object.keys(profiles));
export const organicMount=id=>['duck','owl','dragon','fish','horse','eagle'].includes(id);
export function renderMountVoice(id){
 const p=Object.hasOwn(profiles,id)?profiles[id]:profiles.sport;
 const frames=Math.ceil((Math.max(...p.pulses.map(([at,d])=>at+d))+.025)*RATE),data=new Float32Array(frames);
 let seed=0x6d2b79f5;
 const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;};
 for(const [at,d,f0,f1,amp] of p.pulses){
  let phase=0,lp=0,prev=0,slow=0;const start=Math.round(at*RATE),n=Math.round(d*RATE);
  for(let i=0;i<n;i++){
   const u=i/n,t=i/RATE,raw=noise();lp+=.13*(raw-lp);slow+=.022*(raw-slow);
   const hz=(f0+(f1-f0)*u)*(1+.035*Math.sin(TAU*17*t));phase+=TAU*hz/RATE;
   const s=Math.sin(phase),r=Math.sin(2*phase),q=Math.sin(3*phase),flutter=.72+.28*Math.sin(TAU*26*t);
   let x;
   switch(p.kind){
    case 'quack': { // Nasal, harmonically rich voiced rasp with two moving resonances.
     const fA=760+260*u,fB=1450-240*u;let resonant=0;
     for(let h=2;h<=12;h++){const f=h*hz;const form=Math.exp(-(((f-fA)/230)**2))+.48*Math.exp(-(((f-fB)/310)**2));resonant+=Math.sin(h*phase+.12*h)*form/h;}
     x=(.12*s+.15*r+.20*q+2.8*resonant+.29*(lp-slow))*flutter;break;
    }
    case 'flush':x=(.65*(lp-slow)+.24*Math.sin(phase+2*Math.sin(phase*.39))+.15*r)*(.7+.3*Math.sin(TAU*13*t));break;
    case 'cycle':x=(.57*s+.22*Math.sin(phase*2.7)+.13*(raw-lp))*(.66+.34*Math.sin(TAU*31*t));break;
    case 'screech':x=(.6*s+.24*q+.16*lp)*(.66+.34*Math.sin(TAU*23*t));break;
    case 'cart':x=.46*s+.29*q+.36*(raw-lp)*(.5+.5*Math.sin(TAU*36*t));break;
    case 'bubble':x=.67*Math.sin(phase+1.5*Math.sin(phase*.28))+.22*r+.13*lp;break;
    case 'whinny':x=(.46*s+.24*r+.22*q+.23*lp)*(.55+.45*Math.sin(TAU*(14+18*u)*t));break;
    case 'magic':x=.48*Math.sin(phase+1.8*Math.sin(phase*.47))+.24*(raw-lp)+.17*r;break;
    case 'bells':x=.64*s+.25*Math.sin(phase*2.76)+.10*Math.sin(phase*4.08)+.12*lp;break;
    case 'hoot':x=.82*s+.13*r+.10*lp;break;
    case 'growl':x=(.48*s+.30*q+.21*Math.sin(phase*.5)+.42*lp)*(.65+.35*Math.sin(TAU*19*t));break;
    case 'splash':x=.52*(raw-lp)+.30*lp+.25*Math.sin(phase+2*Math.sin(phase*.47));break;
    case 'blade':x=(.48*s+.18*Math.sin(phase*1.618)+.12*Math.sin(phase*2.414))*(1-u)+.3*(raw-lp);break;
    case 'creak':x=(.55*Math.sin(phase+.65*Math.sin(phase*.32))+.20*q+.25*lp)*flutter;break;
    case 'chime':x=.65*s+.18*Math.sin(phase*1.51)+.11*Math.sin(phase*2.01);break;
    case 'hover':x=.55*Math.sin(phase+1.4*Math.sin(phase*.67))+.22*Math.sin(phase*.5)+.14*lp;break;
    case 'rattle':x=(.4*s+.28*q+.32*lp)*(.65+.35*Math.sin(TAU*38*t));break;
    default:x=.44*s+.27*r+.16*q+.12*Math.sin(5*phase)+.22*lp;
   }
   const env=Math.min(1,t/.025)*Math.pow(Math.max(0,1-u),.58)*Math.min(1,(1-u)/.065);
   const dc=x-prev*.96;prev=x;data[start+i]+=amp*env*(.88*x+.12*dc);
  }
 }
 let peak=0;for(const x of data)peak=Math.max(peak,Math.abs(x));
 if(peak>0)for(let i=0;i<data.length;i++)data[i]*=.78/peak;
 return {rate:RATE,data};
}
const variants=Object.freeze({garage:[1,.17],start:[1.07,.15],idle:[.94,.095],boost:[1.24,.19],impact:[1.37,.145],crash:[.77,.17],victory:[1.16,.19]});
export function mountVoiceVariant(event){return Object.hasOwn(variants,event)?variants[event]:null;}
export function mountVoiceState(){return {started:false,finished:false,down:false,boost:false,contacts:0,last:-Infinity,nextIdle:Infinity};}
// Read-only game observation: no timers, no changes to physics or network.
export function mountVoiceEvent(s,f,now){
 const wasStarted=s.started,wasFinished=s.finished,wasDown=s.down,wasBoost=s.boost,contacts=s.contacts;
 s.started=!!f.ready||s.started&&!!f.race;s.finished=!!f.finished;s.down=!!f.down;s.boost=!!f.boost;s.contacts=f.contacts||0;
 if(!f.race){s.started=false;s.finished=false;s.nextIdle=Infinity;return null;}
 const start=f.ready&&!wasStarted;
 if(start)s.nextIdle=now+7;
 const victory=f.finished&&!wasFinished&&f.winner;
 const crash=f.ready&&f.down&&!wasDown;
 const hit=f.ready&&s.contacts>contacts;
 const boost=f.ready&&f.boost&&!wasBoost&&!f.down;
 if(!f.enabled||f.danger||(!f.ready&&!victory)||f.finished&&!victory)return null;
 let event=victory?'victory':crash?'crash':start&&!f.down?'start':hit&&!f.down?'impact':boost?'boost':!f.down&&f.speed>8&&now>=s.nextIdle?'idle':null;
 if(!event)return null;
 const priority=event==='crash'||event==='victory';
 if(now-s.last<(priority?.65:1.8))return null;
 s.last=now;s.nextIdle=now+8+(Math.floor(now*17)%5);return event;
}
export function createMountVoice(audio,bus){
 const cache=new Map(),s=mountVoiceState();let live=null,garageAt=-Infinity,wasRace=false;
 function stop(){if(!live)return;const item=live;live=null;try{item.source.stop();}catch{}try{item.source.disconnect();item.gain.disconnect();}catch{}}
 function play(id,event){
  const v=mountVoiceVariant(event);if(!v||audio.state!=='running')return false;
  if(live&&event!=='crash'&&event!=='victory')return false;
  stop();
  try{
   const key=Object.hasOwn(profiles,id)?id:'sport';let buffer=cache.get(key);
   if(buffer){cache.delete(key);cache.set(key,buffer);}else{
    const pcm=renderMountVoice(key);buffer=audio.createBuffer(1,pcm.data.length,pcm.rate);buffer.getChannelData(0).set(pcm.data);cache.set(key,buffer);
    if(cache.size>MAX_CACHE)cache.delete(cache.keys().next().value);
   }
   const source=audio.createBufferSource(),gain=audio.createGain();source.buffer=buffer;source.playbackRate.value=v[0];gain.gain.value=v[1];source.connect(gain).connect(bus);live={source,gain};
   source.onended=()=>{if(live?.source===source)live=null;try{source.disconnect();gain.disconnect();}catch{}};
   source.start();return true;
  }catch{stop();return false;}
 }
 return {stop,reset(){stop();Object.assign(s,mountVoiceState());wasRace=false;},greet(id){const now=audio.currentTime;if(now-garageAt<1.8)return false;if(play(id,'garage')){garageAt=now;return true;}return false;},
 update(id,f){if(!f.enabled||f.danger||(wasRace&&!f.race)||(f.race&&!f.ready&&!f.finished))stop();wasRace=!!f.race;const event=mountVoiceEvent(s,f,audio.currentTime);if(event)play(id,event);},
 audit(){return {cached:cache.size,playing:!!live};}};
}
