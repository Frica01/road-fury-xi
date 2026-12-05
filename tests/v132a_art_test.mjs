import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {sceneryData,coastalRoadData,coastalTunnelData,jungleForestData,jungleTrackData} from '../src/scenery.js';
import {COASTAL_LIGHT,COASTAL_SURFACE,VEHICLE_FINISH,coastalGrade,cinematicLightProfile,contactShadowShape,contactRoadVertex,contactShadowAllowed,cinematicFXProfile,wetFilmRoughness,impactSparkCount,cinematicJetScale,nextGenGrade} from '../src/visual-style.js';
import {climateState,advanceClimate,PHASES} from '../src/climate.js';
import {roadCenter,lateralLift} from '../src/roadshape.js';
import {branchAt} from '../src/routes.js';
import {terrainProfile,elevation} from '../src/terrain.js';
import {lapDistance,loopSample} from '../src/online-race.js';
const src=fs.readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
const art=fs.readFileSync(new URL('../src/art.js',import.meta.url),'utf8');
const q=['low','mid','high'];let n=0;function test(name,fn){fn();n++;console.log('PASS',name)}
const profile=terrainProfile('road');const center=d=>roadCenter(d,'road'),h=(d,x)=>elevation(d,profile)+lateralLift('road',d,x),pos=(d,x=0,y=0)=>[center(d)+x,h(d,x)+y,-d];
const count=b=>b.positions.length/9;const valid=b=>{assert.equal(b.positions.length,b.colors.length);assert.equal(b.positions.length%9,0);assert(b.positions.every(Number.isFinite));assert(b.colors.every(x=>Number.isFinite(x)&&x>=0&&x<=1));};
for(const quality of q)test(`coastal rail geometry ${quality} across complete 6km`,()=>{for(let d=0;d<6000;d+=10){const side=branchAt('road',d+5)?.side||0;const b=coastalRoadData(d,pos,quality,side);valid(b);assert(count(b)>0&&count(b)<340);for(let i=0;i<b.positions.length;i+=3){const z=-b.positions[i+2],x=b.positions[i]-center(z),y=b.positions[i+1]-h(z,x);assert(Math.abs(x)<=8.35&&z>=d-.2&&z<=d+10.2,`${d} ${x} ${z}`);if(Math.abs(x)<7.2)assert(y<.075&&y>0,`${d}: ${x}, ${y}`);if(y>.10){assert(Math.abs(x)>7.6);assert(Math.sign(x)!==side,`${d} branch rail obstruction`);}}}});
test('guardrail batch budget and determinism',()=>{const low=coastalRoadData(10,pos,'low'),high=coastalRoadData(10,pos,'high');assert(count(low)<count(high));assert.equal(JSON.stringify(high),JSON.stringify(coastalRoadData(10,pos,'high')));assert(count(coastalRoadData(10,pos,'high',-1))<count(high));console.log(`  rail triangles/chunk low=${count(low)} high=${count(high)}`);});
test('layered coastal terrain is deterministic and low tier is cheaper',()=>{let tris={};for(const quality of q){tris[quality]=0;for(let d=0;d<6000;d+=10){const b=sceneryData('road',d,quality);for(const a of [b.solid,b.light]){valid(a);tris[quality]+=count(a);}}}assert(tris.low<tris.mid&&tris.mid<tris.high);assert.deepEqual(JSON.stringify(sceneryData('road',480)),JSON.stringify(sceneryData('road',480)));console.log('  coastal scenery triangles over 6km',tris);});
test('tunnel panels only inside existing tunnel and face down',()=>{for(let d=0;d<6000;d+=10){const b=coastalTunnelData(d,pos);valid(b);assert.equal(count(b),d>1800&&d<2130?4:0);if(count(b)){const p=b.positions,a=p.slice(0,3),c=p.slice(3,6),e=p.slice(6,9);const normal=(c[2]-a[2])*(e[0]-a[0])-(c[0]-a[0])*(e[2]-a[2]);assert(normal<0);assert(p.filter((_,i)=>i%3===1).every(y=>Math.abs(y-(h(d,0)+5.66))<1e-8));}}});
test('online repeated lap terrain and decorations use correct world position',()=>{const s=(d,fn)=>loopSample(d,fn),onlinePos=(d,x,y)=>[s(d,center)+x,s(d,n=>h(n,x))+y,-d];for(let lap=0;lap<3;lap++)for(const d of [10,480,1100,1900,2440,5900,5990]){const z=lap*6000+d,b=coastalRoadData(z,onlinePos,'high',branchAt('road',d+5)?.side||0);valid(b);assert(b.positions.filter((_,i)=>i%3===2).every(v=>v<=-z+.2&&v>=-z-10.2));assert.equal(count(coastalTunnelData(z,onlinePos,lapDistance(z))),d>1800&&d<2130?4:0);}});
// Execute the real addSceneryChunk function with geometry data and a capture sink.
test('actual chunk integration repeats coastal and jungle decorations without mixing themes',()=>{const captures=[];const context=vm.createContext({qaMode:false,mode:'road',STEP:10,GATE:1250,renderSettings:{q:'high'},trackDistance:lapDistance,sceneryData,coastalRoadData,coastalTunnelData,jungleForestData,jungleTrackData,roadBounds:()=>({min:-20.1,max:20.1}),jungleFoliageMat:'foliage',roadDetailData:()=>({positions:[]}),pos:(d,x=0,y=0)=>({d,toArray:()=>[x,y,-d]}),branchAt:(m,d)=>branchAt(m,lapDistance(d)),landmarkAt:()=>null,raceTerrain:{id:'road'},scenerySolid:'solid',sceneryLight:'light',roadDetailMat:'decals',coastalRailMat:'rail',sceneryMesh:(p,b,m,o)=>captures.push({b,m,o})});vm.runInContext(src.slice(src.indexOf('function addSceneryChunk('),src.indexOf('function addLandmarkChunk(')),context);context.addSceneryChunk({userData:{}},6480);assert.equal(captures[0].o.d,6480);assert(count(captures[0].b)>0);assert.deepEqual(JSON.stringify(captures[0].b),JSON.stringify(sceneryData('road',480,'high').solid));assert(captures.some(x=>x.m==='rail'&&count(x.b)>0));captures.length=0;context.mode='jungle';context.addSceneryChunk({userData:{}},6480);assert.deepEqual(JSON.stringify(captures[0].b),JSON.stringify(sceneryData('jungle',480,'high').solid));assert(captures.some(x=>x.m==='foliage'&&count(x.b)>0));assert(!captures.some(x=>x.m==='rail'));});
for(const phase of PHASES)test('coastal grading is finite in '+phase,()=>{const v=advanceClimate(climateState(),'road',0,.016,true,phase,true),g=coastalGrade(v);assert(g.mix>=0&&g.mix<=1&&g.exposure>=.99&&g.exposure<=1.13&&g.roughness>=.4&&g.roughness<=.86);assert(g.mix>=v.mix);if(phase==='night')assert(g.mix>=.94);});
test('shared finish tokens retain distinct surface types',()=>{assert(Object.isFrozen(COASTAL_LIGHT)&&Object.isFrozen(COASTAL_SURFACE)&&Object.isFrozen(VEHICLE_FINISH.paint));assert(VEHICLE_FINISH.rubber.roughness>VEHICLE_FINISH.paint.roughness&&VEHICLE_FINISH.metal.metalness>VEHICLE_FINISH.glass.metalness);assert(src.includes('o.material===r.paint'));assert(src.includes('player.paint.color.setHex(paintColors[save.cosmetics.paint])'));assert(src.includes('player.rimMaterial.color.setHex'));});
test('weather switching uses original climate clock and restores non-coastal rendering',()=>{assert(src.includes('advanceClimate(climate,map,player.d'));assert(src.includes('renderer.toneMappingExposure=look?.exposure??1.12'));assert(src.includes('roadMat.roughness=look?.roughness??(.88-Math.max(v.rain,v.wet*.8)*.55)'));assert(src.includes('wetLook={...v,rain:Math.max(v.rain,v.wet*.8)}'));assert(src.includes('coastal?visualPack.coastalAsphalt:visualPack.asphalt'));assert(src.includes('coastal?visualPack.coastalHeight:visualPack.height'));assert(art.includes('mat.uniforms.coastal.value=visual.coastal||0'));});
test('new geometry reuses managed chunk meshes and collision exclusions',()=>{assert(src.includes('if(mode!=="road")for(const x of [-8,8])'));assert(src.includes('if(crossing){addCrossingChunk(p,z,crossing);return;}'));assert(src.includes('o.castShadow=false;o.receiveShadow=false;o.userData.visualDetail=true'));assert(src.includes('o.userData.groundStrip||o.userData.visualDetail'));assert(src.includes('q.geometry.dispose();contactLatch.delete(q)'));});
test('offline cache includes visual module and two local asphalt maps',()=>{const sw=fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8');for(const name of ['src/visual-style.js','assets/textures/coastal-asphalt.png','assets/textures/coastal-asphalt-height.png']){assert(sw.includes(name));assert(fs.existsSync(new URL('../'+name,import.meta.url)));}const version=sw.match(/const VERSION='(v136rc1p\d+)'/)?.[1];assert(version);assert(fs.readFileSync('src/pwa.js','utf8').includes("cacheVersion='"+version+"'"));assert(fs.readFileSync('index.html','utf8').includes('?v='+version));});
console.log(`${n}/${n} V13.2-A visual checks passed (CPU/data/source/VM, not GPU)`);

test('GRAPHICS II light limits and full legacy restoration',()=>{
 for(const q of ['low','mid','high'])for(let level=0;level<4;level++)for(const night of [0,.5,1])for(const rain of [0,.5,1]){
  const p=cinematicLightProfile(q,level,{night,rain,wet:rain});
  assert.equal(p.enabled,q==='high'&&level<2);assert(p.hemi>=.89&&p.hemi<=1&&p.key>=1&&p.key<=1.05&&p.rim>=0&&p.rim<=.41&&p.contact>=0&&p.contact<=.27);
  assert.deepEqual(cinematicLightProfile(q,level,{night,rain},false),{enabled:false,hemi:1,key:1,rim:0,contact:0});
 }
});
test('GRAPHICS II contact fade, edge/void/pad guards and strip interpolation',()=>{
 const base=contactShadowShape('sport',0,0,.27),air=contactShadowShape('sport',1,0,.27),far=contactShadowShape('sport',3,0,.27);
 assert(air.opacity<base.opacity&&air.halfLength>base.halfLength&&far.opacity===0);
 assert(contactShadowShape('eagle',0,0,.27).halfWidth>base.halfWidth);
 assert(contactShadowAllowed(250,0,base,()=>false));assert(!contactShadowAllowed(250,6.2,base,()=>false));assert(!contactShadowAllowed(250,0,base,d=>d>=250.5));assert(!contactShadowAllowed(250,0,far,()=>false));
 const out=new Float64Array(3),h=(d,x)=>2*d+3*x+5,c=d=>d*.4;
 for(let d=-10;d<=10;d+=.25)for(let x=-7;x<=7;x+=.25){contactRoadVertex(out,0,d,x,h,c);assert(Math.abs(out[0]-(c(d)+x))<1e-9);assert(Math.abs(out[1]-(h(d,x)+.042))<1e-9);assert.equal(out[2],-d);}
 const nonlinear=(d,x)=>d*d+x*x;contactRoadVertex(out,0,.5,1,nonlinear,c);assert(Math.abs(out[1]-(.2*6.25+1/7*49+.042))<1e-9);
});

test('GRAPHICS II contact alpha plane keeps the original single-submit budget',()=>{const fx=fs.readFileSync(new URL('../src/groundfx.js',import.meta.url),'utf8');assert(fx.includes('side:THREE.DoubleSide,forceSinglePass:true,polygonOffset:true'));});

test('GRAPHICS V effect profile is bounded, reversible and reduced-motion safe',()=>{
 for(const q of ['low','mid','high'])for(let level=0;level<4;level++)for(const reduced of [false,true])for(const wet of [0,.25,.5,1]){
  const p=cinematicFXProfile(q,level,reduced,wet),on=q==='high'&&level<2&&!reduced;assert.equal(p.enabled,on);assert.equal(p.wet,on?wet:0);assert(p.halo<=.24&&p.streak<=.65&&p.streakWidth<=1);
  for(const base of [.29,.42,.86,.94]){const r=wetFilmRoughness(base,wet,on);assert(r>=.18&&r<=base);if(!on||!wet)assert.equal(r,base);}
  for(const n of [0,5,6,14,24,100]){const c=impactSparkCount(n,on);assert(c>=0&&c<=12);if(!on||n<6)assert.equal(c,0);}
  const b=[1,1,1],v=cinematicJetScale(b,2,1,on);if(!on)assert.equal(v,b);else assert(v[0]<1&&v[1]<1&&v[2]>=1.12&&v[2]<=1.27);
 }
});
test('NEXT GEN III bounded grade, no severe-weather visibility reduction, exact old tiers',()=>{
 for(const theme of ['road','rift','jungle','india','tibet','desert','cyber','heaven','lava','alien','candy','ocean','sakura','egypt','moon','giant','tropical','carnival'])
 for(const q of ['low','mid','high'])for(let level=0;level<4;level++)
 for(const phase of ['dawn','day','dusk','night','storm','fog','clearing'])for(const wet of [0,.5,1])for(const fog of [.0024,.0045,.006,.009]){
  const v={phase,night:phase==='night'?1:0,rain:wet,wet},p=nextGenGrade(theme,q,level,v,fog),a=nextGenGrade(theme,q,level,v,fog,false);
  assert.equal(p.enabled,q==='high'&&level<2);assert.equal(a.fog,fog);assert.equal(a.keyMix,0);assert.equal(a.fillMix,0);
  assert(p.keyMix>=0&&p.keyMix<=.10&&p.fillMix>=0&&p.fillMix<=.10);assert(p.fog>=fog&&p.fog<=Math.min(.009,fog*1.08));
  if(!p.enabled||['storm','fog','night'].includes(phase)||fog>.0045||wet===1)assert.equal(p.fog,fog);
  if(!p.enabled){assert.equal(p.keyMix,0);assert.equal(p.fillMix,0);}
  assert(Math.exp(-2500*(p.fog*p.fog-fog*fog))>=.99);
 }
});
