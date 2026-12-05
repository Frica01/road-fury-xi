// CPU-only model construction contract. These are deliberately Three.js test doubles,
// not mesh rendering or actual geometry validation; actual validation is in browser_test.py.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');let source=fs.readFileSync(path.join(root,'src/art.js'),'utf8').replace(/^import .*\n/gm,'').replace(/export function /g,'function ').replaceAll('import.meta.url',"'http://example.test/src/art.js'");
let count=0, high=0, low=0;const finite=(...nums)=>assert(nums.every(Number.isFinite),`nonfinite ${nums}`);
class Vec{constructor(x=0,y=0,z=0){this.set(x,y,z)}set(x,y,z){finite(x,y,z);Object.assign(this,{x,y,z});return this}clone(){return new Vec(this.x,this.y,this.z)}add(v){return this.set(this.x+v.x,this.y+v.y,this.z+v.z)}sub(v){return this.set(this.x-v.x,this.y-v.y,this.z-v.z)}multiplyScalar(n){return this.set(this.x*n,this.y*n,this.z*n)}length(){return Math.hypot(this.x,this.y,this.z)}normalize(){const len=this.length();assert(len>0);return this.multiplyScalar(1/len)}}
class Object3D{constructor(){this.position=new Vec();this.scale=new Vec(1,1,1);this.rotation=new Vec();this.matrix={}}updateMatrix(){}}
class Geo{constructor(...a){count++;for(const x of a)if(typeof x==='number')finite(x);this.index={};this.disposed=false;}applyMatrix4(){}applyQuaternion(){}dispose(){this.disposed=true;}getAttribute(){return{count:12,getX:i=>Math.cos(i),getY:i=>Math.sin(i),getZ:i=>Math.cos(i/2),setXYZ(i,x,y,z){finite(x,y,z)}}}computeVertexNormals(){}setIndex(a){assert(a.length);this.index=a}}
class Sphere extends Geo{constructor(radius,w,h){super(radius,w,h);if(w===28)high++;if(w===18)low++;}}
class Extrude extends Geo{constructor(s,o){super();assert(s.points.length>=3);finite(o.depth,o.bevelThickness,o.bevelSize);this.index=null;}}
class Shape{constructor(){this.points=[]}moveTo(x,y){this.lineTo(x,y)}lineTo(x,y){finite(x,y);this.points.push([x,y])}closePath(){}}
class Curve{constructor(p){assert(p.length>=2)}}class Q{setFromUnitVectors(a,b){assert(Math.abs(b.length()-1)<1e-6);return this}}
class Mesh extends Object3D{constructor(g,m){super();this.geometry=g;this.material=m;}}
class Group extends Object3D{constructor(){super();this.children=[]}add(o){this.children.push(o)}}
const T={Group,Vector2:class{constructor(x,y){finite(x,y)}},LatheGeometry:Geo,ConeGeometry:Geo,Object3D,Vector3:Vec,Quaternion:Q,Mesh,Shape,CatmullRomCurve3:Curve,SphereGeometry:Sphere,CylinderGeometry:Geo,TorusGeometry:Geo,TubeGeometry:Geo,ExtrudeGeometry:Extrude};const ctx=vm.createContext({T,mergeGeometries(gs){assert(gs.every(g=>g.index&&!g.disposed));return new Geo()},Math,Map,Array,URL,console});vm.runInContext(source,ctx);
const outfitLine=fs.readFileSync(path.join(root,'src/game.js'),'utf8').match(/const outfits=(\[.*?\]);/)[1],outfits=vm.runInNewContext(outfitLine);let passed=0;const group=()=>({children:[],add(o){this.children.push(o)}}),mat=(color,metalness=0,emissive=0)=>{finite(color,metalness,emissive);return{color,metalness,emissive}};
for(const f of outfits){for(const hero of [true,false]){const p=group();ctx.costumeDetail(f,p,mat,hero);const head=p.children.find(o=>o.name==='riderShowHead'),meshes=p.children.flatMap(o=>o===head?o.children.flatMap(i=>i.children):[o]);assert(meshes.length>=3&&meshes.length<=(hero?22:12),`${f.id} batches ${meshes.length}`);assert(meshes.every(o=>o.castShadow&&o.receiveShadow));assert.equal(!!head,hero);if(head){assert.deepEqual([head.scale.x,head.scale.y,head.scale.z],[1.14,1.12,1.14]);assert(head.children[0].children.length>0);}}console.log('PASS model construction branches + batches',f.id);passed++;}
assert(high>0&&low>0);console.log('PASS distinct player and rival sphere tessellation');passed++;
const m=Object.fromEntries(['black','metal','red','glass'].map(k=>[k,mat(1)]));for(const hero of [true,false]){const body=group(),wheels=[group(),group()];ctx.bikeDetail(body,wheels,mat(2),m,hero);assert(body.children.length>=3&&body.children.length<=5);assert(wheels.every(w=>w.children.length===2));}console.log('PASS vehicle decoration grouped separately from animated wheels');passed++;
for(const longneck of [false,true]){const materials=Object.fromEntries(['skin','belly','teeth','eye','dark'].map(k=>[k,mat(1)]));const d=ctx.dinosaurModel(longneck,materials);assert.equal(d.legs.length,longneck?4:2);assert(d.torso.children.includes(d.tail)&&d.torso.children.includes(d.head)&&d.head.children.includes(d.jaw));assert(d.legs.every(x=>d.torso.children.includes(x)&&x.children.length>0));assert(d.tail.children.length===1);assert(d.head.children.every(x=>x===d.jaw||x.geometry));console.log('PASS dinosaur construction and independent joints',longneck?'sauropod':'theropod');passed++;}
console.log(`${passed} CPU construction checks passed (Three.js doubles, not GPU)`);

const html=fs.readFileSync(path.join(root,'index.html'),'utf8');const revised={tiga:'筑基不及格',tinky:'芋圆大仙',dipsy:'摸鱼宗主',lala:'脆皮大学生',po:'干饭战神',moon:'月下剑客',wukong:'御风散修',spider:'键盘侠',iron:'牛马机甲'};for(const [id,name] of Object.entries(revised)){assert.equal(outfits.find(f=>f.id===id).name,name);assert(html.includes('<span class="avatarName">'+name+'</span>'));const svg=fs.readFileSync(path.join(root,'assets/portraits',id+'.svg'),'utf8');assert(svg.includes('aria-label="'+name+'"')&&svg.includes('<text'));}assert(!/迪迦|天线宝宝|美少女战士|蜘蛛侠|钢铁侠/.test(html));console.log('PASS nine redesigned characters and portraits; legacy IDs preserved');

{

 T.DataTexture=class{constructor(data,w,h){this.image={data,width:w,height:h}}};
 Object.assign(T,{RGBAFormat:1,RepeatWrapping:2,LinearMipmapLinearFilter:3,LinearFilter:4,NoColorSpace:''});
 const fakeMat=()=>({isMeshStandardMaterial:true,roughness:.5,metalness:.15,envMapIntensity:1,roughnessMap:null,bumpMap:null,bumpScale:.02,clearcoat:.4,clearcoatRoughness:.3,handlers:new Set(),addEventListener(n,fn){this.handlers.add(fn)},removeEventListener(n,fn){this.handlers.delete(fn)},dispose(){for(const h of [...this.handlers])h()}});
 const paint=fakeMat(),fabric=fakeMat(),road=fakeMat(),oldBump={name:'existing-height'},mirror=fakeMat();
 fabric.bumpMap=oldBump;road.bumpMap=oldBump;
 ctx.finishMaterial(paint,'paint');ctx.finishMaterial(fabric,'cloth');ctx.finishMaterial(road,'road');ctx.finishMaterial(mirror,'paint');
 assert.equal(ctx.materialFinishAudit().sharedTextures,0);
 ctx.setMaterialDetail(true);assert(paint.roughness<.5&&paint.clearcoat>.4&&paint.envMapIntensity>1&&paint.roughnessMap===mirror.roughnessMap);assert(fabric.roughness>.5&&fabric.bumpMap===oldBump&&fabric.roughnessMap!==null);assert.equal(road.roughness,.5);assert.equal(road.bumpMap,oldBump);assert.equal(ctx.materialFinishAudit().sharedTextures,3);
 for(const m of [paint,fabric,road]){const d=m.roughnessMap.image;assert.equal(d.data.length,64*64*4);assert(d.data.every(Number.isFinite));assert(d.data.some((x,i)=>i%4===0&&x!==d.data[0]));}
 road.roughness=.37;road.bumpMap={name:'weather-height'};const weather=road.bumpMap;
 ctx.setMaterialDetail(false);assert.equal(paint.roughness,.5);assert.equal(paint.clearcoat,.4);assert.equal(paint.envMapIntensity,1);assert.equal(paint.bumpMap,null);assert.equal(paint.bumpScale,.02);assert.equal(paint.roughnessMap,null);assert.equal(fabric.bumpMap,oldBump);assert.equal(road.roughness,.37);assert.equal(road.bumpMap,weather);assert.equal(ctx.materialFinishAudit().activeMaps,0);
 for(let i=0;i<100;i++){const m=fakeMat();ctx.finishMaterial(m,'scale');ctx.setMaterialDetail(true);ctx.setMaterialDetail(false);m.dispose();}
 assert.equal(ctx.materialFinishAudit().registered,4);assert.equal(ctx.materialFinishAudit().sharedTextures,4);
 for(const m of [paint,fabric,road,mirror])m.dispose();assert.equal(ctx.materialFinishAudit().registered,0);
 console.log('PASS HD material families, shared periodic textures, legacy restoration and disposal (CPU doubles)');

}
