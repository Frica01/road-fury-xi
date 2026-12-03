import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {mountProfiles,mountBalances,mountBalance,mountNitroStep,mountStatLine} from '../src/vehiclefx.js';
const source=fs.readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
const start=source.indexOf('function driveVelocity('),end=source.indexOf('\nfunction limitPlayerSpeed',start);
const drive=vm.runInNewContext(source.slice(start,end)+';driveVelocity',{REVERSE_MAX:7,REVERSE_BRAKE:12,REVERSE_ACCEL:5});
assert.equal(Object.keys(mountBalances).length,20);
const profiles=mountProfiles.map(p=>mountBalance(p.id));
assert.equal(new Set(profiles.map(p=>p.delta.join(','))).size,20);
for(const p of profiles){
 assert.equal(p.delta.reduce((a,b)=>a+b,0),0);assert(p.delta.every(v=>Math.abs(v)<=17));
 assert.equal(mountBalance(p.id,true),mountBalances.sport);assert.equal(mountNitroStep(50,1,true,false,mountBalance(p.id,true)),34);
 assert(mountStatLine(p).includes('抗撞'));assert(p.moment);
 for(const q of profiles)if(p!==q)assert(!p.delta.every((v,i)=>v>=q.delta[i]),'no dominant mount');
}
const rows=[];
for(const p of profiles){
 let sum=0,rank=0,n=0,low=Infinity,high=0;
 for(const [map,grade,corner] of [['road',0,.0004],['tibet',.09,.0014],['cyber',.02,.002]])for(const difficulty of [0,1,2])for(const mistakes of [0,2])for(const distance of [3000,6000]){
  let d=0,v=0,nitro=100,t=0,miss=0;const dt=.1,level=2;
  while(d<distance&&t<300){
   const hit=miss<mistakes&&d>=distance*(miss+1)/(mistakes+1);
   if(hit){v*=1-.38/p.armor;miss++;}
   const curve=corner*(.5+.5*Math.sin(d*.005)**2),cap=Math.sqrt(6.2*p.grip/Math.max(.0001,curve));
   const boost=nitro>20&&v<cap-2;
   v=drive(v,dt,0,1,boost,false,false,level,true,grade*Math.sin(d*.002),p);v=Math.min(v,cap);
   nitro=mountNitroStep(nitro,dt,boost,false,p);d+=v*dt;t+=dt;
  }
  assert(d>=distance&&Number.isFinite(t));
  const benchmark=distance/[62,68,74][difficulty];sum+=t;rank+=t<=benchmark?1:0;n++;low=Math.min(low,t);high=Math.max(high,t);
 }
 rows.push({id:p.id,samples:n,meanTime:+(sum/n).toFixed(2),benchmarkWins:rank,fastest:+low.toFixed(1),slowest:+high.toFixed(1)});
}
assert.equal(rows.length,20);console.log('PASS solo balance, online neutral, no dominant profile',JSON.stringify(rows));
