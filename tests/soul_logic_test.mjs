import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRace,stepRace,driveVelocity,steerRate,LENGTH,STEP,height} from '../src/soul/logic.js';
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

import {visualSnapshot,visualFrame} from '../src/soul/presentation.js';
import {sculpt} from '../src/native-sculpt.js';
const b=createRace(),before=visualSnapshot(b);b.player.d=80/60;b.time=STEP;const after=visualFrame(before,b,.5);assert.ok(Math.abs(after.player.d-80/120)<1e-10);assert.equal(b.player.d,80/60);assert.equal(visualFrame(before,b,0).player.d,0);assert.equal(visualFrame(before,b,1).player.d,b.player.d);
const body=sculpt('sport','mid',true).nodes.filter(n=>['continuous-aero-fairing','sculpted-fuel-tank','swept-tail','seat'].includes(n.name)).map(n=>({name:n.name,points:Array.from(n.geometry.positions).map((v,i)=>v+n.at[i%3]),indices:Array.from(n.geometry.indices)}));
function inside(p,m){const a=m.points,ii=m.indices;let hits=0;const [x,y,z]=p;for(let k=0;k<ii.length;k+=3){const i=ii[k]*3,j=ii[k+1]*3,l=ii[k+2]*3;const y1=a[i+1],z1=a[i+2],dy=a[j+1]-y1,dz=a[j+2]-z1,ey=a[l+1]-y1,ez=a[l+2]-z1,det=dy*ez-dz*ey;if(Math.abs(det)<1e-10)continue;const u=((y-y1)*ez-(z-z1)*ey)/det,v=(dy*(z-z1)-dz*(y-y1))/det;if(u>0&&v>0&&u+v<1&&a[i]+u*(a[j]-a[i])+v*(a[l]-a[i])>x+1e-5)hits++;}return hits%2;}
const counts={};for(const part of riderParts().filter(p=>/racing-suit|trouser|boot/.test(p.name))){const pos=sweep(part.rows).positions;counts[part.name]={};for(const mesh of body){let n=0;for(let i=0;i<pos.length;i+=3)n+=inside(pos.slice(i,i+3),mesh);counts[part.name][mesh.name]=n;}}
for(const side of ['L','R']){assert.equal(counts['trouser-'+side]['continuous-aero-fairing'],0);assert.equal(counts['trouser-'+side]['sculpted-fuel-tank'],0);}
assert.ok(counts['racing-suit']['sculpted-fuel-tank']<=35);assert.ok(counts['racing-suit']['seat']<=10);console.log('SOUL measured contact vertex containment (not exhaustive triangle intersections)',JSON.stringify(counts));

let minRoad=Infinity;for(let d=-40;d<=LENGTH+60;d+=1)for(const x of [-15,-7,0,7,15])minRoad=Math.min(minRoad,height(d,x)-.02);assert.ok(minRoad>=-6.65&&minRoad-(-7.2)>.5);console.log('SOUL actual sampled road minimum',minRoad,'ocean',-7.2);

import {joints,lifeGeometry,lifePose,skinPoint,lifeParts,PEG} from '../src/soul/life.js';
assert.equal(joints.length,15);assert.ok(joints.every((j,i)=>j[1]<i));
const cases=[{v:65},{v:88,boost:true},{v:65,steer:.85,roll:-.32},{v:42,brake:1},{v:65,y:2,vy:4},{v:65,vy:-10},{v:65,side:1,recovery:.12}];
let worst=0,minEdge=Infinity,maxEdge=0,verts=0;
for(const part of lifeParts()){const g=lifeGeometry(part);verts+=g.positions.length/3;for(let i=0;i<g.positions.length/3;i++){assert.ok(g.jointIndices.slice(i*4,i*4+4).every(j=>j>=0&&j<joints.length));assert.ok(Math.abs(g.weights.slice(i*4,i*4+4).reduce((a,b)=>a+b,0)-1)<1e-8);}
 const rest=lifePose({v:0});for(let i=0;i<g.positions.length/3;i++)assert.deepEqual(skinPoint(g,i,rest),g.positions.slice(i*3,i*3+3));
 for(const c of cases){const pose=lifePose(c,c.brake||0),v=Array.from({length:g.positions.length/3},(_,i)=>skinPoint(g,i,pose));for(let i=0;i<v.length;i++)worst=Math.max(worst,Math.hypot(...v[i].map((x,k)=>x-g.positions[i*3+k])));for(let i=0;i<g.indices.length;i+=3){for(let j=0;j<3;j++){const a=g.indices[i+j],b=g.indices[i+(j+1)%3],base=Math.hypot(...g.positions.slice(a*3,a*3+3).map((x,k)=>x-g.positions[b*3+k]));if(base<.005)continue;const ratio=Math.hypot(...v[a].map((x,k)=>x-v[b][k]))/base;minEdge=Math.min(minEdge,ratio);maxEdge=Math.max(maxEdge,ratio);}}}
}assert.ok(worst>.2&&worst<.6);assert.ok(minEdge>.35&&maxEdge<3.5);console.log('LIFE weighted mesh deformation',JSON.stringify({bones:joints.length,verts,worst,minEdge,maxEdge}));

// Test actual weighted mesh vertices against the original four closed motorcycle volumes.
const animated={};const states=[...cases,{v:65,steer:-.85,roll:.32}];
for(const [i,c] of states.entries()){const pose=lifePose(c,c.brake||0),result={};for(const part of lifeParts().filter(p=>/racing-suit|trouser|boot|sleeve|glove/.test(p.name))){const g=lifeGeometry(part),n=g.positions.length/3;result[part.name]={};for(const mesh of body){let count=0;for(let k=0;k<n;k++)count+=inside(skinPoint(g,k,pose),mesh);result[part.name][mesh.name]=count;}}animated[i]=result;const suit=result['racing-suit'];assert.ok(suit['sculpted-fuel-tank']<=35&&suit['swept-tail']<=34&&suit['seat']<=10,JSON.stringify(result));for(const side of ['L','R']){const leg=result['trouser-'+side];assert.equal(leg['continuous-aero-fairing'],0);assert.equal(leg['sculpted-fuel-tank'],0);assert.ok(leg['swept-tail']<=6&&leg['seat']<=2);const boot=lifeGeometry(lifeParts().find(p=>p.name==='boot-'+side));let low=Infinity;for(let k=0;k<boot.positions.length/3;k++){const v=skinPoint(boot,k,pose);if(Math.abs(v[2]-.15)<.06)low=Math.min(low,v[1]);}assert.ok(Math.abs(low-(PEG.y+PEG.height/2))<.012);}}
console.log('LIFE animated vertex containment and peg contact',JSON.stringify(animated));
