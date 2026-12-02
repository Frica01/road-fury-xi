// Original arcade score. No external recordings, no per-frame synthesis.
// [BPM, tonic MIDI, scale, chord roots (scale degrees), motif, lead wave, bass wave, groove]
const themes=Object.freeze({
 menu:[108,50,[0,2,3,5,7,8,10],[0,5,3,4],[0,2,4,7,4,3,2,1],'triangle','sine',0],
 road:[145,40,[0,2,3,5,7,8,10],[0,5,3,4],[0,0,4,3,2,4,6,4],'sawtooth','triangle',1],
 jungle:[140,43,[0,2,3,5,7,8,10],[0,3,0,4],[0,3,4,0,6,4,3,2],'triangle','sine',2],
 india:[138,45,[0,1,4,5,7,8,11],[0,4,5,0],[0,1,2,4,5,4,2,1],'triangle','triangle',2],
 tibet:[128,48,[0,2,4,7,9],[0,3,4,2],[0,2,3,4,5,4,3,2],'sine','sine',0],
 desert:[142,42,[0,2,3,6,7,8,11],[0,5,3,4],[0,1,3,4,6,5,3,1],'triangle','sawtooth',2],
 cyber:[155,45,[0,2,3,5,7,8,10],[0,5,2,6],[0,4,7,4,2,6,9,6],'square','sawtooth',1],
 heaven:[136,48,[0,2,4,7,9],[0,3,4,2],[0,1,3,4,5,3,2,1],'triangle','sine',0],
 lava:[160,38,[0,1,3,5,6,8,10],[0,4,5,1],[0,0,1,3,4,3,1,0],'sawtooth','square',1],
 alien:[150,44,[0,2,3,6,7,9,10],[0,3,6,4],[0,4,5,7,3,6,4,2],'sine','triangle',1],
 candy:[148,48,[0,2,4,5,7,9,11],[0,3,4,0],[0,2,4,6,7,5,3,1],'triangle','square',2],
 ocean:[132,43,[0,2,3,5,7,9,10],[0,3,5,4],[0,2,4,5,4,2,1,3],'sine','sine',0],
 victory:[132,48,[0,2,4,5,7,9,11],[0,4],[0,2,4,7,4,7,9,7],'triangle','triangle',0],
 finish:[112,48,[0,2,4,5,7,9,11],[0,3],[0,2,4,3,2,4,2,0],'triangle','sine',0]
});
export const soundtrackThemes=Object.freeze(Object.keys(themes));
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,Number.isFinite(v)?v:lo));
export const audioDefaults=Object.freeze({musicVolume:65,engineVolume:65,effectsVolume:80});
export function soundtrackState(s){
 if(s.hidden||s.muted||s.paused||s.replay||s.blocked||!s.volume)return {key:null,volume:0,intensity:0,once:false};
 const key=s.finished?(s.winner?'victory':'finish'):!s.running?'menu':s.map==='rift'?(s.realm?'jungle':'road'):Object.hasOwn(themes,s.map)?s.map:'road';
 const once=key==='victory'||key==='finish';
 const volume=clamp(s.volume/100)*.30*(s.danger==='urgent'?.18:s.danger==='caution'?.42:s.counting?.55:s.waiting?.45:1);
 const intensity=once||!s.running?0:s.counting||s.waiting?.12:s.final?.90:s.boost?.72:.32;
 return {key,volume,intensity,once};
}
const noteHz=n=>440*2**((n-69)/12);
const degree=(scale,n)=>scale[((n%scale.length)+scale.length)%scale.length]+12*Math.floor(n/scale.length);
export function soundtrackScore(key){
 const [bpm,root,scale,chords,motif,lead,bass,groove]=themes[key]||themes.road;
 const once=key==='victory'||key==='finish',bars=once?2:8,beat=60/bpm,duration=bars*4*beat,notes=[];
 const add=(layer,at,len,midi,wave,amp,end=midi)=>{const time=at*beat,d=Math.min(len*beat,duration-time-.008);if(d>.025)notes.push({layer,time,d,hz:noteHz(midi),end:noteHz(end),wave,amp});};
 for(let bar=0;bar<bars;bar++){
  const b=bar*4,ch=chords[bar%chords.length],base=root+degree(scale,ch);
  for(const off of [0,2,4])add(0,b,3.7,root+12+degree(scale,ch+off),'sine',.044);
  for(let k=0;k<8;k++){
   const t=b+k/2;
   if(k%2===0||groove===1||groove===2&&k===5)add(0,t,.40,base+(k===6?12:0),bass,.11);
   if(k%2===0||groove===2&&k===3)add(0,t,.38,root+24+degree(scale,motif[(k+bar*2)%motif.length]+ch),lead,.061);
   add(1,t,.18,root+24+degree(scale,motif[(k+bar)%motif.length]+ch), 'triangle',.043);
   if(k%2===0||groove===1)add(1,t,.085,44,'sine',.17,25);
   if(k%2===1)add(1,t,.05,97,'triangle',.038,76);
   if(k===2||k===6)add(0,t,.10,57,'triangle',.075,40);
  }
 }
 return {key,bpm,duration,once,notes};
}
export async function renderSoundtrack(key,Offline=globalThis.OfflineAudioContext||globalThis.webkitOfflineAudioContext){
 if(!Offline)throw Error('Offline audio unavailable');
 const score=soundtrackScore(key),rate=22050,ctx=new Offline(2,Math.ceil(score.duration*rate),rate);
 const merger=ctx.createChannelMerger(2),layers=[ctx.createGain(),ctx.createGain()];
 layers.forEach((g,i)=>{g.gain.value=.75;g.connect(merger,0,i);});merger.connect(ctx.destination);
 for(const n of score.notes){
  const o=ctx.createOscillator(),g=ctx.createGain();o.type=n.wave;o.frequency.setValueAtTime(n.hz,n.time);o.frequency.exponentialRampToValueAtTime(n.end,n.time+n.d);
  g.gain.setValueAtTime(0,n.time);g.gain.linearRampToValueAtTime(n.amp,n.time+Math.min(.012,n.d*.2));g.gain.exponentialRampToValueAtTime(.0001,n.time+n.d);o.connect(g).connect(layers[n.layer]);o.start(n.time);o.stop(n.time+n.d);
 }
 return ctx.startRendering();
}
// A single stereo loop carries base and intensity in separate channels. At most
// one active source and one fading source; only two rendered tracks retained.
export function createSoundtrack(audio,master,render=renderSoundtrack){
 const bus=audio.createGain(),base=audio.createGain(),drive=audio.createGain();bus.gain.value=0;base.gain.value=1;drive.gain.value=0;base.connect(bus);drive.connect(bus);bus.connect(master);
 const cache=new Map(),failed=new Set();let pending=null,active=null,played=null,lastKey=null,fade=null,lastVolume=-1,lastIntensity=-1;
 const ramp=(p,v,tau)=>p.setTargetAtTime(v,audio.currentTime,tau);
 function stop(immediate=false){
  if(fade){try{fade.stop();}catch{}fade=null;}
  if(active){const a=active;active=null;try{if(immediate)a.source.stop();else{ramp(a.gate.gain,0,.035);ramp(a.layer.gain,0,.035);a.source.stop(audio.currentTime+.14);fade=a.source;}}catch{}}
  if(immediate&&lastVolume!==-1){bus.gain.cancelScheduledValues(audio.currentTime);bus.gain.setValueAtTime(0,audio.currentTime);lastVolume=-1;}
 }
 function update(state){
  const key=state.key;
  if(key!==lastKey){stop(!key);if(key!==null&&key!==played)played=null;lastKey=key;}
  if(!key||audio.state!=='running'){stop(true);return;}
  if(lastVolume!==state.volume){ramp(bus.gain,state.volume,.08);lastVolume=state.volume;}
  if(lastIntensity!==state.intensity){ramp(drive.gain,state.intensity,.18);lastIntensity=state.intensity;}
  if(active||state.once&&played===key||failed.has(key))return;
  if(!cache.has(key)){
   if(!pending){pending=key;Promise.resolve().then(()=>render(key)).then(buffer=>{cache.set(key,buffer);while(cache.size>2)cache.delete(cache.keys().next().value);}).catch(()=>failed.add(key)).finally(()=>{pending=null;});}
   return;
  }
  const buffer=cache.get(key);cache.delete(key);cache.set(key,buffer);
  const source=audio.createBufferSource(),split=audio.createChannelSplitter(2),gate=audio.createGain(),layer=audio.createGain();
  source.buffer=buffer;source.loop=!state.once;gate.gain.value=0;source.connect(split);split.connect(gate,0);split.connect(layer,1);layer.connect(drive);gate.connect(base);
  // Both layers fade together using the per-source intensity gate as well.
  const t=audio.currentTime;ramp(gate.gain,1,.05);layer.gain.value=0;ramp(layer.gain,1,.05);
  const entry={source,gate,layer};active=entry;source.onended=()=>{try{source.disconnect();split.disconnect();gate.disconnect();layer.disconnect();}catch{}if(active===entry)active=null;if(fade===source)fade=null;};
  source.start(t);if(state.once)played=key;
 }
 return {update,stop,resetResult(){played=null;},debug:()=>({cached:cache.size,pending,active:!!active})};
}
