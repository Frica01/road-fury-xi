// SOUL audio: original ROAD FURY engine model, original repository WAVs, bounded Web Audio graph.
import {engineMix} from '../racecraft.js';
import {mountAudioMix} from '../vehiclefx.js';
export function createSoulAudio(){
 const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
 const ctx=new C(),master=ctx.createGain(),limit=ctx.createDynamicsCompressor();master.gain.value=0;master.connect(limit).connect(ctx.destination);limit.threshold.value=-14;limit.ratio.value=5;
 const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=noise.getChannelData(0);let seed=127;for(let i=0;i<data.length;i++){seed=(Math.imul(1664525,seed)+1013904223)>>>0;data[i]=seed/2147483648-1;}
 const sources=[],buffers=new Map(),active=new Set(),played={},levels={};let lastGear=null,lastBoost=false,closed=false,live=false;
 const filter=ctx.createBiquadFilter();filter.type='lowpass';const engine=ctx.createGain();engine.gain.value=0;filter.connect(engine).connect(master);
 const osc=(type,output)=>{const o=ctx.createOscillator();o.type=type;o.connect(output);o.start();sources.push(o);return o;};
 const primary=osc('sawtooth',filter),sub=osc('triangle',filter);
 function texture(type='bandpass'){const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noise;s.loop=true;f.type=type;f.Q.value=.7;g.gain.value=0;s.connect(f).connect(g).connect(master);s.start();sources.push(s);return {f,g};}
 const wind=texture(),tire=texture(),jet=texture(),jetGain=ctx.createGain();jetGain.gain.value=0;jetGain.connect(master);const jetTone=osc('sine',jetGain);
 const ready=Promise.all(['shift','impact','pickup'].map(async name=>{try{const r=await fetch(new URL('../../assets/audio/'+name+'.wav',import.meta.url));if(!r.ok)throw Error(name);buffers.set(name,await ctx.decodeAudioData(await r.arrayBuffer()));}catch{}}));
 function param(p,v,t=.065){p.setTargetAtTime(v,ctx.currentTime,t);}
 function one(name,vol=.26){if(!live||closed||ctx.state!=='running'||active.size>=8)return false;const b=buffers.get(name);if(!b)return false;const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;g.gain.value=vol;s.connect(g).connect(master);active.add(s);s.onended=()=>{active.delete(s);s.disconnect();g.disconnect();};s.start();played[name]=(played[name]||0)+1;return true;}
 function burst(name,f,to,d,vol){if(!live||closed||ctx.state!=='running'||active.size>=8)return;const s=ctx.createBufferSource(),q=ctx.createBiquadFilter(),g=ctx.createGain(),t=ctx.currentTime;s.buffer=noise;q.type='bandpass';q.Q.value=.8;q.frequency.setValueAtTime(f,t);q.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(vol,t+.014);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(q).connect(g).connect(master);active.add(s);s.onended=()=>{active.delete(s);s.disconnect();q.disconnect();g.disconnect();};s.start(t);s.stop(t+d+.01);played[name]=(played[name]||0)+1;}
 function silence(){live=false;lastGear=null;lastBoost=false;param(master.gain,0,.025);for(const s of [...active])try{s.stop();}catch{}}
 function update(p,enabled,braking=false){if(closed)return;live=!!(enabled&&p&&ctx.state==='running');const gas=braking?0:1,v=Math.abs(p?.v||0),boost=live&&p.boost,air=(p?.y||0)>.12,mix=engineMix(v,gas,boost),m=mountAudioMix('sport',mix,v,gas,boost,live,ctx.currentTime);
 param(master.gain,live?.74:0,.035);param(primary.frequency,m.frequency);param(sub.frequency,m.sub);param(filter.frequency,m.filter);param(engine.gain,m.gain*1.75);param(wind.f.frequency,550+v*19);param(wind.g.gain,live?Math.min(.16,v/800+(air?.04:0)):0);param(tire.f.frequency,420+v*8);param(tire.g.gain,live&&!air?Math.min(.13,v/1800+Math.abs(p.slip)*.075+(braking?.03:0)):0);param(jet.f.frequency,m.jetFilter);param(jet.g.gain,boost?m.boostGain*.65:0);param(jetTone.frequency,m.jet);param(jetGain.gain,boost?m.boostGain*.22:0);
 Object.assign(levels,{engine:m.gain*1.75,wind:live?Math.min(.16,v/800+(air?.04:0)):0,boost:boost?m.boostGain:0,tire:live&&!air?Math.min(.13,v/1800+Math.abs(p.slip)*.075+(braking?.03:0)):0});
 if(live&&lastGear!==null&&mix.gear>lastGear){if(!one('shift',.34))burst('shiftFallback',850,180,.13,.16);}if(boost&&!lastBoost)burst('nitro',420,2100,.27,.23);lastGear=live?mix.gear:null;lastBoost=boost;
 }
 function event(name){if(name==='hit'||name==='rail'||name==='strike'||name==='land'){if(!one('impact',name==='land'?.27:.46))burst('impactFallback',1600,100,.21,.34);}else if(name==='jump'||name==='crest')burst('flight',450,2200,.28,.18);else if(name==='swing'||name==='miss')burst('swing',2300,370,.16,.24);}
 return {resume:()=>ctx.resume().catch(()=>{}),update,event,silence,ready,audit:()=>({state:ctx.state,loaded:[...buffers.keys()].sort(),loops:sources.length,active:active.size,played:{...played},levels:{...levels},live}),close(){if(closed)return;silence();closed=true;for(const s of sources)try{s.stop();}catch{}ctx.close().catch(()=>{});}};
}
