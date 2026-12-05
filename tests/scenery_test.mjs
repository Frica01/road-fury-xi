import assert from 'node:assert/strict';
import fs from 'node:fs';
import {sceneryThemes,sceneryData,roadDetailData,fineSceneryWanted,fineSceneryData,landscapeThemes} from '../src/scenery.js';
import {roadCenter} from '../src/roadshape.js';
import {roadBounds} from '../src/routes.js';
import {elevation,terrainProfile} from '../src/terrain.js';
const src=fs.readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
let n=0;const test=(name,fn)=>{fn();n++;console.log('PASS '+name)};
const themes=Object.keys(sceneryThemes),qualities=['low','mid','high'];
const count=b=>b.positions.length/9;
const valid=b=>{assert.equal(b.positions.length,b.colors.length);assert.equal(b.positions.length%9,0);assert(b.positions.every(Number.isFinite));assert(b.colors.every(c=>Number.isFinite(c)&&c>=0&&c<=1));};
test('18 unique landmark types and labels',()=>{assert.equal(themes.length,18);assert.equal(new Set(Object.values(sceneryThemes).map(t=>t.kind)).size,18);assert.equal(new Set(Object.values(sceneryThemes).map(t=>t.label)).size,18)});
for(const mode of themes)test(mode+' landmark geometry, colour and actual road clearance',()=>{
 for(const d of [720,2440,4340])for(const quality of qualities){const a=sceneryData(mode,d,quality);assert(a.landmark);assert(count(a.solid)>30);for(const b of [a.solid,a.light]){valid(b);for(let i=0;i<b.positions.length;i+=3){const x=b.positions[i]+roadCenter(d,mode),z=d-b.positions[i+2],offset=x-roadCenter(z,mode),bounds=roadBounds(mode,z);assert(offset<bounds.min-8||offset>bounds.max+8,`${mode} ${d} ${offset}`);}}}
});
test('scenery deterministic on re-entry and independent of call order',()=>{let a=sceneryData('desert',720);sceneryData('road',240);assert.deepEqual(JSON.stringify(a),JSON.stringify(sceneryData('desert',720)))});
test('all scenery batches obey clearance across race and quality levels',()=>{for(const mode of themes)for(const q of qualities)for(let d=0;d<=6000;d+=10){const a=sceneryData(mode,d,q);for(const b of [a.solid,a.light]){valid(b);for(let i=0;i<b.positions.length;i+=3){const z=d-b.positions[i+2],x=b.positions[i]+roadCenter(d,mode)-roadCenter(z,mode),bounds=roadBounds(mode,z);assert(x<bounds.min-8||x>bounds.max+8,`${mode} ${q} ${d} ${x}`);}}}});
test('portal themes stay outside every locked race layout',()=>{for(const theme of themes)for(let d=0;d<=6000;d+=10){const a=sceneryData(theme,d,'high');for(const b of [a.solid,a.light]){if(!b.positions.length)continue;for(const layout of themes){const center=roadCenter(d,layout);for(let i=0;i<b.positions.length;i+=3){const z=d-b.positions[i+2],x=b.positions[i]+center-roadCenter(z,layout),bounds=roadBounds(layout,z);assert(x<bounds.min-8||x>bounds.max+8,`${theme}/${layout} ${d} ${x}`);}}}}});
test('quality reduces scenery triangle and batch budget',()=>{for(const id of themes){let c={};for(const q of qualities){let tris=0,batches=0;for(let d=0;d<1000;d+=10){let a=sceneryData(id,d,q);for(const b of [a.solid,a.light]){tris+=count(b);batches+=count(b)>0?1:0}}c[q]=[tris,batches]}assert(c.low[0]<c.high[0]);assert(c.low[1]<=c.high[1]);assert(c.high[0]<65000,`${id} ${c.high}`)}});
test('new world foreground density remains bounded even in low quality',()=>{for(const id of ['sakura','egypt','moon','giant','tropical','carnival']){let tris=0,batches=0;for(let d=0;d<1000;d+=10){const a=sceneryData(id,d,'low');for(const b of [a.solid,a.light]){tris+=count(b);batches+=Number(count(b)>0);}}assert(batches>=13&&batches<=15,id);assert(tris>0&&tris<3200,id+' '+tris);assert(count(sceneryData(id,80,'low').solid)>0);assert.equal(count(sceneryData(id,40,'low').solid),0);}});
test('road decals conform to provided ground height and stay in driving surface',()=>{for(const mode of themes){const p=terrainProfile(mode),pos=(d,x,y)=>[x,elevation(d,p)+y,-d];for(const d of [0,80,720,2440,4340,5960]){const a=roadDetailData(d,pos);valid(a);assert(count(a)>0);for(let i=0;i<a.positions.length;i+=3){assert(Math.abs(a.positions[i])<=7);assert(Math.abs(a.positions[i+1]-elevation(-a.positions[i+2],p)-.043)<1e-8);}}}});
test('no road details beyond finish, low quality sparse',()=>{const pos=(d,x,y)=>[x,y,-d];assert(!count(roadDetailData(5980,pos)));assert(!count(roadDetailData(-20,pos)));assert(!count(roadDetailData(20,pos,'low')));assert(count(roadDetailData(80,pos,'low'))<count(roadDetailData(80,pos,'high')))});
test('actual game mesh integration: all paths, collision exclusion, ford skip and gap early return',()=>{assert.equal((src.match(/finishMark\(p,z\);addSceneryChunk\(p,z\);/g)||[]).length,3);assert(src.includes('if(crossing){addCrossingChunk(p,z,crossing);return;}'));assert(src.includes("?.kind!=='ford')sceneryMesh"));assert(src.includes('o.userData.visualDetail=true'));assert(src.includes('o.userData.groundStrip||o.userData.visualDetail'));assert(src.includes('o.castShadow=false;o.receiveShadow=false;o.userData.visualDetail'));assert(src.includes("surface(line,visualPack['paint-wear'])"))});
console.log(`${n} passed (CPU geometry data, road-clearance and integration checks; not GPU rendering)`);


test('GRAPHICS III independent near/mid budget and exact low-quality exclusion',()=>{
 for(const q of qualities)for(let l=0;l<4;l++)for(let d=-20;d<=6000;d+=10){
  let count=0;for(let z=d-200;z<=d+200;z+=10)count+=Number(fineSceneryWanted(q,l,z+5-d,z));
  assert(count<=9);if(q!=='high'||l>=2)assert.equal(count,0);
 }
});
test('GRAPHICS III deterministic 18-theme fine geometry, road edge and all locked layouts',()=>{
 for(const theme of themes)for(const layout of themes){
  const profile=terrainProfile(layout),position=(d,x,y)=>[roadCenter(d,layout)+x,elevation(d,profile)+y,-d],surface=(d,x)=>position(d,x,.06),bounds=d=>roadBounds(layout,d);
  for(const d of [0,240,720,1220,2440,4340,5960]){
   const a=fineSceneryData(theme,d,d,position,surface,bounds);valid(a);assert(count(a)>20&&count(a)<=320);assert.equal(a.roadVertices,60);assert.deepEqual(a,fineSceneryData(theme,d,d,position,surface,bounds));
   for(let i=0;i<a.positions.length;i+=3){const z=-a.positions[i+2],x=a.positions[i]-roadCenter(z,layout),b=bounds(z);if(i/3<a.roadVertices){assert(Math.abs(x)>6.1&&Math.abs(x)<6.6);assert(Math.abs(a.positions[i+1]-elevation(z,profile)-.06)<1e-7);}else{assert(x<b.min-1||x>b.max+1,theme+'/'+layout+' '+d+' '+x);}}
  }
 }
});
test('GRAPHICS III chunk ownership, explicit visual-only flags and original gates',()=>{
 assert(src.includes("o.userData.fineDetail=true;p.userData.fineMesh=o"));
 assert(src.includes("p.remove(old);old.geometry.dispose();delete p.userData.fineMesh"));
 assert(src.includes("if(old||budget<=0)continue"));
 assert(src.includes("crossingAt(raceTerrain.id,at)||landmarkAt(raceTerrain.id,at)||padNear"));
});

// NEXT GEN II: replacement of broad background geometry, not a new layer.
test('NEXT GEN II exact topology, original low/mid, landmarks and all other worlds',()=>{
 for(const theme of themes)for(const q of qualities)for(const d of [0,60,120,240,720,2440,4340,5940]){
  const a=sceneryData(theme,d,q,false),b=sceneryData(theme,d,q,true);
  valid(b.solid);valid(b.light);assert.equal(count(a.solid),count(b.solid));assert.equal(JSON.stringify(a.light),JSON.stringify(b.light));
  if(!b.landscape)assert.equal(JSON.stringify(a),JSON.stringify(b));else{assert(landscapeThemes.includes(theme)&&q==='high'&&!b.landmark);assert.notDeepEqual(a.solid.positions,b.solid.positions);assert.equal(JSON.stringify(b),JSON.stringify(sceneryData(theme,d,q,true)));}
 }
});
test('NEXT GEN II boot budget exists before initial outfit/vehicle refresh',()=>{
 const declaration=src.indexOf('visualBudget=null;'),outfit=src.indexOf("setOutfit(pendingOutfit||save.outfit||'classic')");
 assert(declaration>=0&&outfit>declaration);
 assert.equal((src.match(/visualBudget=null/g)||[]).length,1);
});
