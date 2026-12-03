import assert from 'node:assert/strict';
import fs from 'node:fs';import vm from 'node:vm';
import {secretState,secretBegin,secretLeave,secretOnline,secretCommand} from '../src/secret-mode.js';
import {modeRules,completeProgress} from '../src/session.js';
const s=secretState();assert.deepEqual(s,{active:false,tainted:false});
assert.equal(secretCommand(s,'bad'),'unknown');assert.equal(secretCommand(s,'NITRO999'),'unknown');assert(!s.active);assert.equal(secretCommand(s,' fRiCa '),'active');secretBegin(s);assert(s.tainted&&s.active);
assert.equal(secretCommand(s,'NORMAL',{racing:true}),'normal');assert(!s.active&&s.tainted);
assert.equal(secretCommand(s,'FRICA',{racing:true,earned:0}),'active');secretLeave(s);assert(s.active&&!s.tainted);
secretBegin(s,true);assert(!s.active&&!s.tainted);
assert.equal(secretCommand(s,'FRICA',{online:true}),'online');assert(!s.active);
assert.equal(secretCommand(s,'FRICA',{racing:true,earned:50}),'earned');assert(!s.active&&!s.tainted);
assert.equal(secretCommand(s,'FRICA',{racing:true,earned:0}),'active');secretOnline(s);assert(!s.active&&s.tainted);
const game=fs.readFileSync('src/game.js','utf8'),line=n=>game.split('\n').find(x=>x.startsWith('function '+n+'('));
for(const mode of ['item','classic','pure','time']){
 const els=new Map(),$=id=>{if(!els.has(id))els.set(id,{style:{},textContent:'',hidden:false});return els.get(id)};
 const secretRun={active:false,tainted:true},save={cash:100,stage:2,progress:{},career:{}},history=[],ghostRecords={};
 const before=JSON.stringify(save);let writes=0,clips=0;
 const c=vm.createContext({secretRun,save,history,ghostRecords,onlineRace:null,soloDistance:3000,rules:modeRules(mode),raceType:mode,originalMode:'road',running:true,finished:false,paused:false,player:{d:3000,v:60,contacts:0,rescues:0},rivals:[],groundFX:{clear(){}},clearControls(){},boostActive:true,coins:0,kills:0,raceSeconds:60,maxSpeed:80,resultDelay:0,speedStats:{overtakes:0,near:0,best:0},careerActive:{id:'coast'},qaMode:false,progress:{},completeProgress,finishReward(){throw Error('reward calculated');},finishCareer(){throw Error('career called');},worldChallengeResult(){throw Error('world challenge called');},persist(){writes++},garage(){},say(){},tone(){},flushClips(){},markClip(){clips++},localStorage:{setItem(){writes++}},$});
 vm.runInContext(['bonus','finishRace','finishGhost','saveRecord','finishSession'].map(line).join('\n'),c);
 c.bonus(50,'金币');assert.equal(c.coins,0);c.finishSession();c.finishSession();
 assert(c.finished);assert.equal(JSON.stringify(save),before);assert.equal(history.length,0);assert.equal(Object.keys(ghostRecords).length,0);assert.equal(writes,0);assert.equal(clips,1);assert.equal($('resultReward').textContent,'—');assert($('resultNote').textContent.includes('不保存'));
}
assert(game.includes('nitro=infiniteNitro()?100:onlineRace?nitroStep(nitro,dt,boostActive,mega>0):mountNitroStep(nitro,dt,boostActive,mega>0,player.mountBalance)'));assert(game.includes('if(!infiniteNitro())nitro-=JUMP_COST'));assert(game.includes('if(!infiniteNitro())nitro-=15'));assert(game.includes('secretBegin(secretRun,secretBlocked())'));assert(fs.readFileSync('src/online.js','utf8').includes('room=m;window.roadSecretOnline?.()'));
console.log('PASS ephemeral command, online reset, earned-coin rejection, taint latch, four actual finish paths, no rewards/history/ghost writes, finite nitro and jump costs');
