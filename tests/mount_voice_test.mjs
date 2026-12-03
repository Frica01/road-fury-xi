import assert from 'node:assert/strict';
import {mountProfiles} from '../src/vehiclefx.js';
import {mountVoiceIds,renderMountVoice,mountVoiceVariant,mountVoiceState,mountVoiceEvent,createMountVoice} from '../src/mount-voice.js';
import fs from 'node:fs';
assert.deepEqual([...mountVoiceIds].sort(),mountProfiles.map(p=>p.id).sort());
const fingerprints=new Set();let bytes=0;
for(const id of mountVoiceIds){const a=renderMountVoice(id),b=renderMountVoice(id);assert.deepEqual(a.data,b.data);assert.equal(a.rate,24000);assert(a.data.length<=24000);let peak=0,sum=0;for(const v of a.data){assert(Number.isFinite(v));peak=Math.max(peak,Math.abs(v));sum+=v*v;}assert(peak>.7&&peak<.8&&sum/a.data.length>.002);fingerprints.add(JSON.stringify([...a.data.slice(100,130)]));bytes+=a.data.byteLength;}
assert.equal(fingerprints.size,20);
const frame={race:true,ready:true,enabled:true,contacts:0,speed:50,boost:false,down:false,finished:false};
let s=mountVoiceState();const step=(now,o={})=>mountVoiceEvent(s,{...frame,...o},now);
assert.equal(step(0),'start');assert.equal(step(.1,{boost:true}),null);assert.equal(step(2,{boost:false}),null);assert.equal(step(3,{boost:true}),'boost');assert.equal(step(3.1,{boost:true}),null);assert.equal(step(5,{contacts:1}),'impact');assert.equal(step(5.8,{contacts:2,down:true}),'crash');assert.equal(step(6,{contacts:2,down:true}),null);
assert.equal(step(9,{contacts:2,danger:true}),null);assert.equal(step(10,{contacts:2,danger:true,boost:true}),null);assert.equal(step(11,{contacts:2,boost:true}),null);assert.equal(step(20,{contacts:2}),'idle');
assert.equal(step(24,{ready:false,finished:true,winner:true,contacts:2}),'victory');assert.equal(step(25,{ready:false,finished:true,winner:true,contacts:2}),null);
s=mountVoiceState();assert.equal(step(0,{enabled:false}),null);assert.equal(step(1),null);
for(const e of ['garage','start','idle','boost','impact','crash','victory']){const [rate,gain]=mountVoiceVariant(e);assert(rate>0&&gain>0&&gain<=.19);}
let active=0,created=0,stopped=0,source;
const audio={state:'running',currentTime:0,createBuffer(ch,n,rate){created++;return {getChannelData:()=>new Float32Array(n)};},createGain(){return {gain:{value:0},connect(){return this},disconnect(){}}},createBufferSource(){source={playbackRate:{value:0},connect(x){return x},disconnect(){},start(){active++;},stop(){active--;stopped++;}};return source;}};
const player=createMountVoice(audio,{});
assert(player.greet('duck'));assert(!player.greet('owl'));player.stop();assert.equal(active,0);audio.currentTime=3;assert(player.greet('duck'));assert.equal(created,1);player.stop();
for(const id of mountVoiceIds){audio.currentTime+=3;assert(player.greet(id));player.stop();assert(player.audit().cached<=4);}
audio.currentTime+=3;player.reset();player.update('duck',frame);assert(player.audit().playing);player.update('duck',{...frame,danger:true});assert(!player.audit().playing);assert.equal(active,0);
const game=fs.readFileSync('src/game.js','utf8');assert(game.includes('mountVoice=createMountVoice(audio,engineBus)'));assert(game.includes('mountVoice?.reset();resetDanger()'));assert(game.includes('mountVoice?.greet(previewMountId||player.mount?.id)'));assert(game.includes('audioVolumes.engineVolume>0'));assert(game.includes('mountVoice?.update(mount.id'));
console.log('PASS 20 distinct deterministic PCM voices, '+bytes+' bytes total uncached; 4-buffer limit, all 7 scene variants, event priority/cooldowns/danger stop and lifecycle');
