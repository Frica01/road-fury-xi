// Shared resource contact and simplified deterministic economy sampling.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {lootContactTime,lootWinner,lootWindow,lootPlan,lootCredit} from '../src/racecraft.js';
import {finishReward} from '../src/drive-feel.js';
const track=(id,d0,d,x0=0,x=x0,y0=0,y=y0,eligible=true)=>({id,d0,d,x0,x,y0,y,eligible});
const coin={type:1,d:100,x:0};
assert.equal(lootWinner(coin,[track(0,88,102),track(4,95,105)]).id,4);
assert.equal(lootWinner(coin,[track(4,95,105),track(0,88,102)]).id,4);
assert.equal(lootWinner(coin,[track(2,95,105),track(1,95,105)]).id,1);
assert.equal(lootWinner(coin,[track(0,98,110,3,3),track(2,99,105,0,0,2,2)]),null);
assert.equal(lootWinner(coin,[track(0,98,110,0,0,0,0,false)]),null);
assert.equal(lootWinner(coin,[track(2,96,104,-3,3)]).id,2);
assert.equal(lootWinner({...coin,type:3},[track(2,98,104)]),null);
assert.equal(lootWinner(coin,[track(0,105,98)]).id,0);
assert.equal(lootCredit(90),100);assert.equal(lootCredit(12),47);
assert.equal(lootWindow([track(0,0,100),track(1,800,900)],3000).ahead,1120);
assert.equal(lootWindow([track(0,0,100),track(1,800,900)],3000).behind,80);
const cap=lootPlan(100,[track(0,0,6000)],6000,()=>0,()=>true,()=>1,4);
assert.equal(cap.items.length,4);assert.equal(cap.cursor,6000);
const source=fs.readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
const weights=JSON.parse('['+[...source.match(/const lootTypes=\[(.*?)\];/)[1].matchAll(/weight:(\d+)/g)].map(m=>m[1]).join(',')+']');
assert.equal(weights[1],15);
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function sample(seed,finish,mode,old){
 const random=rng(Math.imul(seed,2654435761)>>>0),pool=(mode==='item'?weights:weights.slice(0,2)).slice();if(old)pool[1]=30;
 const choose=u=>{let x=u*pool.reduce((a,b)=>a+b,0);for(let i=0;i<pool.length;i++){x-=pool[i];if(x<0)return i;}return pool.length-1;};
 const cars=Array.from({length:21},(_,i)=>({id:i,d:i===0?0:((i%7)-3)*9,x:[-3.5,0,3.5][i%3],v:48+random()*30,nitro:20,coins:0}));
 // Mix slow, average and fast player profiles; half opportunistically steer toward visible loot.
 const player=cars[0];player.v=[50,63,76][seed%3];player.x=[-3.5,0,3.5][seed%3];
 let items=[],cursor=100,spawned=0,coinSpawn=0,playerCoins=0,aiCoins=0,playerNitro=0,aiNitro=0,combo=0,last=-Infinity,comboCash=0,t=0,removed=0;
 const seen=new Set();
 while(cars[0].d<finish&&t<240){
  const tracks=cars.map(c=>{const d0=c.d,x0=c.x;if(c.id===0&&seed%2===0){const next=items.filter(o=>o.type<2&&o.d-c.d>5&&o.d-c.d<125).sort((a,b)=>a.d-b.d)[0];if(next)c.x+=Math.max(-1,Math.min(1,next.x-c.x));}c.d+=c.v*.25;return track(c.id,d0,c.d,x0,c.x);});
  const plan=lootPlan(cursor,tracks,finish,random,()=>true,choose,64-items.length);cursor=plan.cursor;items.push(...plan.items);spawned+=plan.items.length;coinSpawn+=plan.items.filter(o=>o.type===1).length;
  const behind=lootWindow(tracks,finish).behind;
  items=items.filter(o=>{const w=lootWinner(o,tracks);if(w){assert(!seen.has(o.d));seen.add(o.d);removed++;if(o.type===1){if(w.id===0)playerCoins++;else aiCoins++;}if(o.type===0){const c=cars[w.id];c.nitro=lootCredit(c.nitro);if(w.id===0)playerNitro++;else aiNitro++;}if(w.id===0&&[0,1,2,4].includes(o.type)){combo=t-last<4?combo+1:1;last=t;if(combo%3===0)comboCash+=100;}return false;}return o.d>=(o.type<2?behind:cars[0].d-20);});assert(items.length<=64);
  t+=.25;
 }
 const rank=1+cars.slice(1).filter(c=>c.d>cars[0].d).length;
 assert(playerCoins+aiCoins<=coinSpawn&&removed<=spawned);
 return {coinSpawn,playerCoins,aiCoins,playerNitro,aiNitro,comboCash,finishCash:finishReward(rank,0,finish),rank};
}
const rows=[];
for(const mode of ['item','classic','survival'])for(const distance of [3000,6000]){
 const samples=Array.from({length:20},(_,i)=>sample(i+1,distance,mode,false)),old=Array.from({length:20},(_,i)=>sample(i+1,distance,mode,true));
 const mean=(a,k)=>+(a.reduce((n,s)=>n+s[k],0)/a.length).toFixed(2);
 assert(mean(samples,'coinSpawn')<mean(old,'coinSpawn'),'coin scarcity');
 rows.push({mode,distance,samples:20,oldCoinSpawn:mean(old,'coinSpawn'),...Object.fromEntries(['coinSpawn','playerCoins','aiCoins','playerNitro','aiNitro','comboCash','finishCash'].map(k=>[k,mean(samples,k)]))});
}
assert(rows.some(r=>r.playerCoins>0)&&rows.some(r=>r.aiCoins>0),'both player and AI must collect in representative samples');
console.log('PASS shared loot contact, bounds, unique claims and economy samples',JSON.stringify(rows));
