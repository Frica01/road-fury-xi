import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRace,stepRace,driveVelocity,steerRate,LENGTH,STEP} from '../src/soul/logic.js';
import {sweep,riderParts} from '../src/soul/rider.js';
const game=fs.readFileSync(new URL('../src/game.js',import.meta.url),'utf8'),source=fs.readFileSync(new URL('../src/soul/logic.js',import.meta.url),'utf8');
const exact=game.slice(game.indexOf('const REVERSE_MAX=7'),game.indexOf('function limitPlayerSpeed')).replace('function steerRate','export function steerRate').replace('function driveVelocity','export function driveVelocity');
assert.ok(source.includes(exact),'original exact acceleration / steering parity');
assert.equal(driveVelocity(72,STEP,0,1,false,false,false,0,false),72);assert.equal(driveVelocity(91,STEP,0,1,true,false,false,0,false),91);
assert.ok(steerRate(72)>7);
let s=createRace(),max=0,air=0;for(let i=0;i<10000&&!s.done;i++){stepRace(s,{boost:i%600<220,steer:Math.abs(s.player.x)>1?-Math.sign(s.player.x)*.25:0,jump:i===400});max=Math.max(max,s.player.v);air=Math.max(air,s.player.y);assert.ok([s.player.x,s.player.d,s.player.v,s.player.y,s.player.nitro].every(Number.isFinite));assert.ok(s.player.nitro>=0&&s.player.nitro<=100);}
assert.ok(s.done&&s.player.d===LENGTH&&max>72&&air>1,'complete high speed / air journey');
s=createRace();s.player.d=775;s.player.v=85;let natural=0;for(let i=0;i<180;i++){stepRace(s,{});natural=Math.max(natural,s.player.natural);}assert.ok(natural>0,'natural flight');
s=createRace();s.player.v=30;s.rivals[0].d=1;s.rivals[0].x=1.2;s.rivals[0].v=30;for(let i=0;i<14;i++)stepRace(s,{attack:i===0});assert.ok(s.hits>0,'real reach and strike');
for(const part of riderParts()){const g=sweep(part.rows),n=g.positions.length/3,edges=new Map();assert.ok(g.positions.every(Number.isFinite));for(let i=0;i<g.indices.length;i+=3){const tri=g.indices.slice(i,i+3);assert.ok(new Set(tri).size===3&&tri.every(k=>k>=0&&k<n));for(let j=0;j<3;j++){const a=tri[j],b=tri[(j+1)%3],k=[Math.min(a,b),Math.max(a,b)].join(':');edges.set(k,(edges.get(k)||0)+1);}}assert.ok([...edges.values()].every(x=>x===2),part.name+' closed');}
console.log('PASS SOUL original formula parity, speed, jump, strike, finish and closed sweeps');
