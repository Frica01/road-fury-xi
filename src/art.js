// V11-B: local visual assets and procedural detail. No physics or collision changes.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const asset=(folder,file)=>new URL(`../assets/${folder}/${file}`,import.meta.url).href;
export function loadSurface(name,renderer,{data=false,repeat=1}={}){
 const tex=new T.TextureLoader().load(asset('textures',name+'.png'),undefined,undefined,()=>console.warn('Surface unavailable:',name));
 tex.userData.rfSurfaceName=name;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(repeat,repeat);tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(!data)tex.colorSpace=T.SRGBColorSpace;return tex;
}
export function surfacePack(renderer,scene){
 const pack={};for(const name of ['asphalt','soil','sand','grass','paint-wear'])pack[name]=loadSurface(name,renderer);
 pack.ripple=loadSurface('water-normal',renderer,{data:true,repeat:1});pack.height=loadSurface('asphalt-height',renderer,{data:true});pack.fabric=loadSurface('fabric-height',renderer,{data:true,repeat:3});
 // Map-specific textures are fetched once, on the first relevant selection or portal.
 const lazy=(key,load)=>Object.defineProperty(pack,key,{enumerable:true,configurable:true,get(){const texture=load();Object.defineProperty(pack,key,{value:texture,enumerable:true});return texture;}});
 lazy('coastalAsphalt',()=>loadSurface('coastal-asphalt',renderer));lazy('coastalHeight',()=>loadSurface('coastal-asphalt-height',renderer,{data:true}));
 lazy('cyberAsphalt',()=>loadSurface('cyber-asphalt',renderer));lazy('cyberHeight',()=>loadSurface('cyber-asphalt-height',renderer,{data:true}));
 lazy('jungleSoil',()=>loadSurface('jungle-soil',renderer));lazy('jungleHeight',()=>loadSurface('jungle-soil-height',renderer,{data:true}));
 // Separate from sky colour: a soft reflection source for painted and metallic parts.
 pack.environment=new T.TextureLoader().load(asset('textures','studio-reflection.png'),t=>{scene.environment=t;},undefined,()=>console.warn('Reflection texture unavailable'));
 pack.environment.mapping=T.EquirectangularReflectionMapping;pack.environment.colorSpace=T.SRGBColorSpace;return pack;
}
export function surface(mat,map,bump=null,strength=.025){mat.map=map;if(bump){mat.bumpMap=bump;mat.bumpScale=strength;}mat.needsUpdate=true;return mat;}

// GRAPHICS I: original finish families, high quality only. Shared linear
// 64x64 scalar textures; no external requests, geometry, lights or render passes.
const finishProfiles=Object.freeze({
 paint:{r:.78,e:1.30,m:.06,map:'grain',b:.003,coat:.88},
 vinyl:{r:.79,e:1.16,m:0,map:'grain',b:.005},
 metal:{r:.72,e:1.25,m:.13,map:'brush',b:.005},
 ceramic:{r:.68,e:1.22,m:0,map:'grain',b:0},
 glass:{r:.78,e:1.18,m:0,map:null,b:0},
 rubber:{r:1.15,e:.60,m:0,map:'rubber',b:.012},
 cloth:{r:1.22,e:.65,m:0,map:'weave',b:.010},
 feather:{r:1.23,e:.72,m:0,map:'brush',b:.012},
 scale:{r:.80,e:1.22,m:.08,map:'scale',b:.012},
 foam:{r:1.20,e:.65,m:0,map:'grain',b:.005},
 wood:{r:1.06,e:.70,m:0,map:'brush',b:.013},
 water:{r:.82,e:1.20,m:0,map:null,b:0},
 road:{r:1,e:1.02,m:0,map:'grit',b:0,dynamic:true},
 ground:{r:1,e:.80,m:0,map:'grit',b:0},
 mark:{r:.94,e:.85,m:0,map:'grit',b:0},
 stoneFlat:{r:.91,e:.84,m:0,map:null,b:0},
 leafFlat:{r:.92,e:.72,m:0,map:null,b:0},
 railFlat:{r:.78,e:1.17,m:.09,map:null,b:0}
});
const finishEntries=new Map(),finishTextures=new Map();
let finishHD=false,finishNextGen=false;
// Relative to the existing high-tier finish, with no new texture or shader feature.
const nextGenFinishFactors=Object.freeze({paint:[.91,1.07],metal:[.90,1.08],ceramic:[.94,1.05],glass:[.94,1.04],cloth:[1.06,.89],feather:[1.07,.88],scale:[.94,1.04],rubber:[1.03,.90],stoneFlat:[1.06,.88],leafFlat:[1.04,.91],railFlat:[.95,1.04]});
const clampFinish=(v,min,max)=>Math.max(min,Math.min(max,v));
function microSurface(kind){
 if(finishTextures.has(kind))return finishTextures.get(kind);
 const size=64,data=new Uint8Array(size*size*4),tau=Math.PI*2;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x+.5)*tau/size,v=(y+.5)*tau/size;
  // Integer harmonics make each tile periodic and safe to mipmap.
  let p=0;
  if(kind==='weave')p=.55*Math.cos(12*u)*Math.cos(12*v)+.23*Math.cos(24*u+12*v);
  else if(kind==='brush')p=.66*Math.sin(16*v+Math.sin(2*u))+.20*Math.cos(6*v+2*u);
  else if(kind==='scale')p=.56*Math.cos(8*u+1.5*Math.sin(8*v))+.28*Math.cos(8*v);
  else if(kind==='rubber')p=.48*Math.cos(8*u+8*v)+.30*Math.sin(12*u-4*v);
  else if(kind==='grit')p=.42*Math.sin(11*u+17*v)+.32*Math.cos(19*u-13*v)+.16*Math.sin(5*u-7*v);
  else p=.42*Math.sin(9*u+7*v)+.26*Math.cos(15*u-11*v)+.17*Math.cos(4*u+4*v);
  const value=Math.round(clampFinish(.86+p*(kind==='grit'?.16:.13),.63,1)*255),i=(y*size+x)*4;
  data[i]=data[i+1]=data[i+2]=value;data[i+3]=255;
 }
 const t=new T.DataTexture(data,size,size,T.RGBAFormat);
 t.name='rf-finish:'+kind;t.wrapS=t.wrapT=T.RepeatWrapping;
 t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;
 t.colorSpace=T.NoColorSpace;t.needsUpdate=true;finishTextures.set(kind,t);return t;
}
function applyFinish(mat,entry){
 const {p,base}=entry,hd=finishHD;
 if(!p.dynamic){mat.roughness=hd?clampFinish(base.roughness*p.r,.12,1):base.roughness;mat.metalness=hd?clampFinish(base.metalness+p.m,0,.95):base.metalness;}
 mat.envMapIntensity=hd?base.envMapIntensity*p.e:base.envMapIntensity;
 const nextR=hd&&p.map&&!base.roughnessMap?microSurface(p.map):base.roughnessMap;
 let changed=mat.roughnessMap!==nextR;mat.roughnessMap=nextR;
 // Weather owns road/jungle roughness and the original map-specific bump.
 if(!p.dynamic&&p.b>0&&!base.bumpMap){
  const nextB=hd&&p.map?microSurface(p.map):base.bumpMap;
  changed=changed||mat.bumpMap!==nextB;mat.bumpMap=nextB;mat.bumpScale=hd?p.b:base.bumpScale;
 }
 if(p.coat&&base.clearcoat!==undefined){
  mat.clearcoat=hd?Math.max(base.clearcoat,p.coat):base.clearcoat;
  mat.clearcoatRoughness=hd?Math.max(.12,base.clearcoatRoughness*.72):base.clearcoatRoughness;
 }
 const factors=hd&&finishNextGen?nextGenFinishFactors[entry.kind]:null;
 if(factors&&!p.dynamic){
  mat.roughness=clampFinish(mat.roughness*factors[0],.12,1);mat.envMapIntensity*=factors[1];
  if(entry.kind==='paint'&&base.clearcoatRoughness!==undefined)mat.clearcoatRoughness=Math.max(.12,mat.clearcoatRoughness*.92);
 }
 if(changed)mat.needsUpdate=true;
}
export function finishMaterial(mat,kind){
 const p=finishProfiles[kind];if(!p||!mat?.isMeshStandardMaterial||finishEntries.has(mat))return mat;
 const base={roughness:mat.roughness,metalness:mat.metalness,envMapIntensity:mat.envMapIntensity,roughnessMap:mat.roughnessMap,bumpMap:mat.bumpMap,bumpScale:mat.bumpScale,clearcoat:mat.clearcoat,clearcoatRoughness:mat.clearcoatRoughness};
 const entry={kind,p,base};finishEntries.set(mat,entry);
 const remove=()=>{finishEntries.delete(mat);mat.removeEventListener('dispose',remove);};
 mat.addEventListener('dispose',remove);applyFinish(mat,entry);return mat;
}
export function setMaterialDetail(enabled){
 enabled=!!enabled;if(enabled===finishHD)return;finishHD=enabled;
 for(const [mat,entry] of finishEntries)applyFinish(mat,entry);
}
export function setNextGenMaterialDetail(enabled){
 enabled=!!enabled;if(enabled===finishNextGen)return;finishNextGen=enabled;
 for(const [mat,entry] of finishEntries)if(nextGenFinishFactors[entry.kind])applyFinish(mat,entry);
}
export function nextGenMaterialAudit(){const values={};for(const [m,{kind}] of finishEntries)if(nextGenFinishFactors[kind]&&!values[kind])values[kind]=[m.roughness,m.envMapIntensity,m.clearcoatRoughness??null];return {enabled:finishHD&&finishNextGen,values};}
export function materialFinishAudit(){
 const kinds={},maps=new Set();let activeMaps=0;
 for(const [m,{kind,p,base}] of finishEntries){kinds[kind]=(kinds[kind]||0)+1;if(m.roughnessMap&&m.roughnessMap!==base.roughnessMap){activeMaps++;maps.add(m.roughnessMap.name);}if(m.bumpMap&&m.bumpMap!==base.bumpMap&&!p.dynamic)maps.add(m.bumpMap.name);}
 return {enabled:finishHD,registered:finishEntries.size,kinds,activeMaps,maps:[...maps].sort(),sharedTextures:finishTextures.size,baseBytes:finishTextures.size*64*64*4};
}

// Merge only static pieces within one coordinate space. Animated joints remain separate.
function sculpt(parent,hero=true,cartoon=false){const batches=new Map(),headBatches=new Map(),show=hero&&cartoon;
 function add(g,m,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,centerY=y){const o=new T.Object3D();o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);o.updateMatrix();g.applyMatrix4(o.matrix);if(!g.index)g.setIndex(Array.from({length:g.getAttribute('position').count},(_,i)=>i));const dest=show&&centerY>=1.86?headBatches:batches;if(!dest.has(m))dest.set(m,[]);dest.get(m).push(g);}
 function ell(m,x,y,z,a,b=a,c=a,rz=0,nextShape=null){const g=new T.SphereGeometry(1,hero?28:18,hero?18:12);if(hero&&nextShape)(g.userData??={}).nextGenShape={family:'rider',shape:nextShape,center:[x,y,z],radii:[a,b,c]};add(g,m,x,y,z,a,b,c,0,0,rz);}
 function bar(m,a,b,r){const start=new T.Vector3(...a),end=new T.Vector3(...b),d=end.clone().sub(start);const g=new T.CylinderGeometry(r,r,d.length(),10);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));const mid=start.add(end).multiplyScalar(.5);add(g,m,mid.x,mid.y,mid.z);}
 function tube(m,points,r=.012){const c=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));add(new T.TubeGeometry(c,Math.max(8,points.length*4),r,6,false),m,0,0,0,1,1,1,0,0,0,points.reduce((sum,p)=>sum+p[1],0)/points.length);}
 function plate(m,points,z,depth=.035,bevel=.012){const s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();add(new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,steps:1,curveSegments:8}),m,0,0,z,1,1,1,0,0,0,points.reduce((sum,p)=>sum+p[1],0)/points.length);}
 function ring(m,x,y,z,r,th=.015,rx=0,ry=0){add(new T.TorusGeometry(r,th,8,32),m,x,y,z,1,1,1,rx,ry);}
 function finish(){function emit(target,groups){for(const [mat,gs] of groups){const g=mergeGeometries(gs,false);if(!g){for(const item of gs){const mesh=new T.Mesh(item,mat);mesh.castShadow=true;mesh.receiveShadow=true;target.add(mesh);}continue;}gs.forEach(x=>x.dispose());const o=new T.Mesh(g,mat);if(gs.length===1&&gs[0].userData?.nextGenShape)(o.userData??={}).nextGenShape=gs[0].userData.nextGenShape;o.castShadow=true;o.receiveShadow=true;target.add(o);}}emit(parent,batches);if(headBatches.size){const pivot=new T.Group(),inner=new T.Group();pivot.name='riderShowHead';pivot.position.set(0,1.86,.04);pivot.scale.set(1.14,1.12,1.14);inner.position.set(0,-1.86,-.04);pivot.add(inner);parent.add(pivot);emit(inner,headBatches);}}
 return {add,ell,bar,tube,plate,ring,finish};
}
// Model details are native geometry, visible both in the race and in the wardrobe.
// Original adult riders: distinct face shapes, hair silhouettes and fitted protective clothing.
function femaleDetail(f,parent,makeMat,hero){
 const S=sculpt(parent,hero,true),{ell,tube,plate,bar}=S;
 const suit=makeMat(f.color,.06),trim=makeMat(f.accent,.18),skin=makeMat(f.skin),hair=makeMat(f.hair,.05),dark=makeMat(0x22232c,.12),white=makeMat(0xf6eee4),iris=makeMat(f.eye),lip=makeMat(0xa86560);
 const y=2.005,w=f.face,t=f.torso;
 const faceProfile={crop:[.40,.032,.014,.025,.034,.069],bob:[.43,.030,.012,.021,.030,.066],pony:[.39,.033,.015,.028,.037,.073],bun:[.41,.031,.013,.024,.032,.071],sweep:[.42,.032,.012,.023,.035,.064],braid:[.38,.034,.015,.027,.036,.072]}[f.style];
 const [spacing,baseEyeW,baseEyeH,noseW,mouthW,browY]=faceProfile,eyeW=baseEyeW*(hero?1.16:1),eyeH=baseEyeH*(hero?1.34:1);
 // Torso follows the existing upper-body pivot; limb grip joints remain unchanged.
 ell(suit,0,1.29,.37,t*.92,.18,.19);ell(suit,0,1.45,.30,t*.77,.22,.19);ell(suit,0,1.64,.19,t,.21,.18);ell(dark,0,1.32,.38,t*.94,.055,.20);
 ell(skin,0,1.80,.085,.079,.10,.084);ell(dark,0,1.77,.10,.115,.065,.105);
 for(const side of [-1,1]){ell(trim,side*(t-.005),1.70,.235,.092,.107,.11);tube(trim,[[side*t*.83,1.65,.34],[side*t*.62,1.45,.47],[side*t*.77,1.31,.53]],.016);}
 plate(trim,[[-t*.58,1.70],[t*.58,1.70],[t*.50,1.46],[0,1.38],[-t*.50,1.46]],.34,.035,.012);tube(dark,[[0,1.76,.015],[0,1.57,.005],[0,1.36,.16]],.011);
 // Taper the actual head mesh below the cheeks, not a face painted onto a helmet.
 const head=new T.SphereGeometry(1,hero?28:18,hero?18:12),v=head.getAttribute('position');
 for(let i=0;i<v.count;i++){const yy=v.getY(i),jaw=yy<0?1-(1-f.jaw)*Math.min(1,-yy*1.45):1;v.setXYZ(i,v.getX(i)*jaw,yy,v.getZ(i)*(yy<-.25?.93:1));}head.computeVertexNormals();S.add(head,skin,0,y,-.015,w,.213,.167);
 ell(hair,0,y+.10,.052,w*1.05,.15,.159);ell(hair,0,y-.005,.105,w*1.04,.19,.12);
 for(const side of [-1,1]){ell(skin,side*w*.98,y-.015,.005,.028,.052,.028);const x=side*w*spacing;
  ell(white,x,y+.025,-.168,eyeW,eyeH,.012,side*.10);ell(iris,x,y+.025,-.179,hero?.017:.014,hero?.019:.014,.006);ell(dark,x,y+.025,-.184,hero?.009:.0065,hero?.014:.010,.004);if(hero)ell(white,x-.004,y+.031,-.188,.003);
  tube(hair,[[x-eyeW,y+browY-.007,-.16],[x,y+browY,-.173],[x+eyeW,y+browY-.009,-.16]],.006);
  if(hero)tube(dark,[[x-.031,y+.028,-.17],[x,y+.039,-.181],[x+.031,y+.026,-.17]],.0035);
 }
 ell(skin,0,y-.021,-.18,noseW,.041,.031);ell(skin,0,y-.048,-.196,.032,.019,.024);tube(lip,[[-mouthW,y-(hero?.087:.096),-.151],[0,y-.102,-.164],[mouthW,y-(hero?.087:.095),-.151]],.007);
 const strand=(x,dy,z,a,b,c,rot=0)=>ell(hair,x,y+dy,z,a,b,c,rot);
 switch(f.style){
 case 'crop':for(let i=0;i<5;i++)strand((i-2)*.047,.145,-.095,.052,.071,.076,-.35);strand(-w*.93,.027,.01,.035,.091,.09);break;
 case 'bob':for(const side of [-1,1])strand(side*w*.88,-.048,.012,.055,.155,.118,side*.09);for(let i=0;i<4;i++)strand((i-1.5)*.052,.15,-.108,.06,.065,.066,-.22);break;
 case 'pony':strand(0,.11,.19,.09,.083,.085);tube(hair,[[0,y+.11,.20],[.045,y-.07,.34],[.075,y-.30,.46]],.061);ell(trim,0,y+.105,.20,.084,.045,.067);break;
 case 'bun':strand(0,.228,.095,.087,.075,.09);ringPin();for(const side of [-1,1])tube(hair,[[side*.08,y+.17,-.10],[side*w*.96,y+.06,-.06],[side*w*.92,y-.06,.02]],.036);break;
 case 'sweep':strand(-.052,.137,-.123,.112,.068,.055,-.28);strand(-w*.82,.025,-.028,.065,.125,.092,-.22);strand(w*.92,-.005,.065,.035,.1,.095);break;
 case 'braid':for(const side of [-1,1]){for(let j=0;j<(hero?6:4);j++)strand(side*(.135+.022*Math.sin(j*2)),-.045-j*(hero?.061:.092),.15+j*(hero?.045:.065),.044,.052,.048,side*.2);ell(trim,side*.135,y-.40,.42,.046,.025,.045);}break;
 }
 function ringPin(){bar(trim,[-.11,y+.23,.10],[.12,y+.25,.10],.012);}
 // Each outfit has a distinct protective gear silhouette, using the same material batches.
 if(f.style==='crop'){for(const side of [-1,1])plate(trim,[[side*.08,1.66],[side*.19,1.61],[side*.11,1.48],[side*.045,1.53]],.02,.022,.008);}
 if(f.style==='pony'){for(const side of [-1,1]){ell(dark,side*.075,y+.17,-.115,.063,.036,.039);ell(trim,side*.13,1.39,.49,.068,.085,.034);}tube(dark,[[-.18,1.71,.35],[0,1.52,.49],[.18,1.35,.48]],.024);}
 if(f.style==='bun'){for(const side of [-1,1]){tube(trim,[[side*.21,1.70,.28],[side*.11,1.55,.03],[side*.04,1.44,.09]],.024);ell(dark,side*.20,1.32,.43,.045,.095,.045);}}
 if(f.style==='sweep'){plate(trim,[[-.17,1.68],[.07,1.59],[.15,1.48],[-.12,1.54]],.39,.023,.008);ell(dark,-.19,1.69,.25,.09,.12,.09);}

 if(f.style==='braid'){ell(trim,0,1.76,.13,.148,.082,.125);}
 if(f.style==='bob'){plate(dark,[[-.09,1.58],[.09,1.58],[.075,1.48],[-.075,1.48]],-.004,.018,.006);}
 S.finish();
}
// RELEASE 02: original helmets and mascot silhouettes; legacy IDs are save keys only.
export function costumeDetail(f,parent,makeMat,hero=true){
 if(f.female)return femaleDetail(f,parent,makeMat,hero);
 const S=sculpt(parent,hero,true),{ell,bar,tube,plate,ring}=S,id=f.id,Y=2.02;
 const main=makeMat(f.color,id==='iron'?.48:.08),accent=makeMat(f.accent,.18),dark=makeMat(0x202734,.15),gold=makeMat(0xc8a66b,.35),white=makeMat(0xf8f5df),light=makeMat(0x83e0d9,.1,0x368e95),ink=makeMat(0x30343e);
 const helmet=(w=.25,h=.29)=>ell(main,0,Y,.04,w,h,.27);
 const slit=(x=0,y=2.06,w=.17)=>{plate(dark,[[x-w,y+.055],[x+w,y+.055],[x+w*.92,y-.055],[x-w*.92,y-.055]],-.245,.045,.014);bar(light,[x-w*.65,y,-.291],[x+w*.65,y,-.291],.014);};
 const eye=(x,y,z=-.275)=>{ell(white,x,y,z,.037,.042,.023);ell(ink,x,y,z-.02,.020,.025,.014);};
 const back=(w=.18)=>plate(accent,[[-w,1.68],[w,1.68],[w*.82,1.40],[0,1.34],[-w*.82,1.40]],.47,.026,.01);
 if(id==='classic'){
  ell(main,0,Y,.04,.27,.305,.29,0,'helmet');plate(dark,[[-.226,2.10],[-.185,2.16],[.185,2.16],[.226,2.10],[.18,1.97],[-.18,1.97]],-.248,.07,.018);
  const visor=makeMat(0x537b98,.45);visor.roughness=.14;plate(visor,[[-.20,2.10],[-.16,2.13],[.16,2.13],[.20,2.10],[.16,2.00],[-.16,2.00]],-.275,.023,.012);
  tube(accent,[[0,2.32,.08],[0,2.30,-.08],[0,2.23,-.19]],.024);for(const s of [-1,1]){ell(dark,s*.258,2.045,.025,.025,.08,.08);ell(accent,s*.277,2.045,.025,.014,.042,.042);bar(dark,[s*.055,1.91,-.25],[s*.12,1.925,-.25],.009);}

 }else if(id==='panda'){
  ell(main,0,1.51,.27,.365,.44,.30);ell(main,0,Y,.04,.32,.315,.30);for(let s of [-1,1]){ell(accent,s*.237,2.265,.045,.12,.13,.105);ell(dark,s*.126,2.05,-.22,.105,.122,.072,s*.35);ell(white,s*.123,2.065,-.278,.039,.044,.021);ell(dark,s*.118,2.066,-.296,.022,.027,.014);ell(white,s*.112,2.08,-.306,.007);}
  ell(main,0,1.955,-.242,.12,.085,.068);ell(dark,0,1.99,-.302,.058,.037,.025);tube(dark,[[-.055,1.947,-.289],[0,1.928,-.305],[.055,1.947,-.289]],.008);

 }else if(id==='tiga'){
  // Broad woven riding hat, enclosed face guard and cloth shoulder wrap.
  helmet(.235,.28);slit();S.add(new T.ConeGeometry(.43,.19,12),accent,0,2.34,.03);
  S.add(new T.CylinderGeometry(.435,.435,.038,16),gold,0,2.245,.03);
  for(const s of [-1,1])tube(accent,[[s*.25,1.78,.28],[s*.13,1.54,.52],[s*.19,1.30,.46]],.043);
  back();
 }else if(id==='tinky'){
  // Faceless purple yam dumpling, no human face, aerial or belly screen.
  ell(main,0,Y,.04,.35,.29,.29);ell(main,0,1.50,.27,.35,.41,.29);
  for(const s of [-1,1]){eye(s*.105,2.075);ell(accent,s*.20,1.99,-.20,.055,.026,.023);}
  tube(dark,[[-.047,1.98,-.275],[0,1.963,-.296],[.047,1.98,-.275]],.009);
  for(let k=0;k<3;k++)ell(accent,(k-1)*.09,2.235,.07,.045,.052,.049);
  back(.16);
 }else if(id==='dipsy'){
  // Fish helmet with flat side fins and a single swept dorsal ridge.
  ell(main,0,Y,.03,.28,.24,.32);slit(0,2.055,.155);
  for(const s of [-1,1])plate(accent,[[s*.22,2.15],[s*.42,2.09],[s*.27,1.96]],.025,.045,.012);
  plate(accent,[[-.07,2.23],[0,2.38],[.14,2.23]],.055,.055,.012);
  for(let k=0;k<3;k++)bar(dark,[-.13,1.48+k*.07,.51],[.13,1.48+k*.07,.51],.016);
  back();
 }else if(id==='lala'){
  // Eggshell racing helmet with angular crack, not an existing mascot costume.
  helmet(.29,.33);slit(0,2.07,.17);
  tube(white,[[-.24,2.19,-.11],[-.11,2.23,-.20],[-.06,2.13,-.255],[.06,2.25,-.22],[.17,2.19,-.18]],.017);
  ell(accent,-.23,2.12,.01,.053,.087,.055);back();
 }else if(id==='po'){
  // Bowl-shaped helmet, sculpted rice grains on top and chopstick motif.
  helmet(.27,.25);slit(0,2.025,.16);
  S.add(new T.CylinderGeometry(.32,.26,.13,16),main,0,2.23,.03);
  ring(accent,0,2.30,.03,.316,.024,Math.PI/2);
  for(let k=0;k<7;k++)ell(white,(k%3-1)*.12,2.32+Math.floor(k/3)*.026,.02+(k%2)*.09,.078,.047,.074);
  for(let k=0;k<2;k++)bar(gold,[.04+k*.06,2.28,.10],[.27+k*.06,2.51,.10],.013);
  back();
 }else if(id==='moon'){
  // Moonlit knight: asymmetrical visor, lunar shoulder and long scarf.
  helmet(.245,.30);slit(0,2.07,.17);
  plate(accent,[[-.21,2.18],[-.08,2.29],[.11,2.25],[.20,2.16],[.02,2.21],[-.08,2.14]],-.225,.026,.008);
  tube(accent,[[-.19,1.77,.19],[0,1.80,.36],[.23,1.65,.51],[.33,1.40,.62]],.046);
  ring(accent,0,1.57,.51,.11,.016);back(.14);
 }else if(id==='wukong'){
  // Road cultivator, hood and folded wind scarf; no circlet or monkey face.
  ell(main,0,Y,.055,.285,.33,.30);slit(0,2.055,.155);
  tube(accent,[[-.24,2.12,-.17],[-.16,2.27,-.20],[0,2.33,-.13],[.16,2.27,-.20],[.24,2.12,-.17]],.034);
  for(const s of [-1,1])tube(accent,[[s*.19,1.79,.17],[s*.23,1.65,.43],[s*.08,1.42,.56]],.052);
  back();
 }else if(id==='spider'){
  // Rectangular terminal visor, pixel keys on helmet and back, no web or spider.
  S.add(new T.CylinderGeometry(.27,.24,.50,6),main,0,2.02,.03);
  plate(dark,[[-.24,2.17],[.24,2.17],[.24,1.91],[-.24,1.91]],-.25,.065,.018);
  for(let row=0;row<2;row++)for(let col=0;col<4;col++){const x=(col-1.5)*.095,y=2.08-row*.09;plate((row+col)%3===0?light:accent,[[x-.03,y-.025],[x+.03,y-.025],[x+.03,y+.025],[x-.03,y+.025]],-.315,.008,.003);}
  back();for(let k=0;k<3;k++)bar(dark,[-.12,1.45+k*.07,.515],[.12,1.45+k*.07,.515],.011);
 }else if(id==='iron'){
  // Industrial work exosuit: wide hexagonal shell, orange hazard stripes, one horizontal visor.
  S.add(new T.CylinderGeometry(.28,.27,.50,6),main,0,2.03,.04);
  slit(0,2.09,.19);plate(accent,[[-.22,1.97],[.22,1.97],[.15,1.83],[-.15,1.83]],-.247,.05,.012);
  for(const s of [-1,1]){ell(dark,s*.27,2.03,.04,.048,.11,.092);bar(accent,[s*.22,1.71,.33],[s*.22,1.42,.48],.045);}
  back(.21);for(let k=0;k<3;k++)bar(dark,[-.13,1.46+k*.06,.52],[.13,1.52+k*.06,.52],.012);
 }
 for(const s of [-1,1]){ell(accent,s*.255,1.69,.25,.118,.135,.13);tube(dark,[[s*.26,1.66,.40],[s*.20,1.49,.50],[s*.14,1.27,.45]],.014);}
 if(id==='classic')back();
 S.finish();
}

export function bikeDetail(body,wheels,paint,mats,hero=true){
 const s=sculpt(body,hero);const {ell,bar,plate}=s;for(let side of [-1,1]){ell(paint,side*.23,.91,-.29,.145,.24,.43);ell(mats.black,side*.28,.81,.15,.095,.17,.33);for(let i=0;i<4;i++)bar(mats.metal,[side*.37,.75+i*.042,-.29],[side*.37,.75+i*.042,.02],.012);bar(mats.metal,[side*.32,.69,.68],[side*.32,.86,.35],.032);ell(mats.red,side*.12,.98,1.075,.105,.037,.024);}
 ell(mats.glass,0,1.17,-.87,.27,.20,.09);ell(mats.black,0,1.10,.49,.23,.075,.32);s.finish();
 for(const w of wheels){const r=sculpt(w,hero);for(const side of [-1,1]){r.ring(mats.metal,side*.092,0,0,.238,.012,0,Math.PI/2);for(let i=0;i<6;i++){let a=i*Math.PI/3;r.bar(mats.black,[side*.103,0,0],[side*.103,Math.cos(a)*.223,Math.sin(a)*.223],.018);}}r.finish();}
}
export function makeEffects(audio,master){const buffers=new Map(),names=['shift','pickup','impact'];for(const name of names){fetch(asset('audio',name+'.wav')).then(r=>{if(!r.ok)throw Error(name);return r.arrayBuffer()}).then(b=>audio.decodeAudioData(b)).then(b=>buffers.set(name,b)).catch(()=>{});}
 return (name,volume=.3)=>{const buffer=buffers.get(name);if(!buffer||audio.state!=='running')return false;const src=audio.createBufferSource(),g=audio.createGain();src.buffer=buffer;g.gain.value=volume;src.connect(g).connect(master);src.start();src.onended=()=>{src.disconnect();g.disconnect();};return true;};
}
export function createSky(scene){
 const mat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{horizon:{value:new T.Color(0x9faec4)},night:{value:0},clouds:{value:.2},clock:{value:0},sunHeight:{value:.3},celestial:{value:1},coastal:{value:0},jungle:{value:0}},vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
 varying vec3 dir; uniform vec3 horizon;uniform float night,clouds,clock,sunHeight,celestial,coastal,jungle;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 void main(){vec3 d=normalize(dir);float h=smoothstep(0.,.88,max(0.,d.y));vec3 top=horizon*vec3(.48,.70,1.02);vec3 col=mix(horizon,top,h);vec3 coastTop=horizon*vec3(.32,.57,.88);vec3 coastHorizon=horizon*vec3(1.10,1.05,.98);col=mix(col,mix(coastHorizon,coastTop,h),coastal);col=mix(col,mix(horizon*vec3(1.05,1.06,.91),horizon*vec3(.49,.65,.66),h),jungle);float band=exp(-abs(d.y)*8.);col+=horizon*.09*band;
 vec3 sunDir=normalize(vec3(-.52,sunHeight,-.75));float a=max(0.,dot(d,sunDir));col+=vec3(1.,.65,.29)*pow(a,44.)*.24*(1.-night)*(1.-clouds)*celestial;col+=vec3(1.,.84,.55)*smoothstep(.9993,.9998,a)*(1.-night)*(1.-clouds)*celestial;
 vec3 moonDir=normalize(vec3(.55,.48,-.65));col+=vec3(.75,.85,1.)*smoothstep(.9989,.9993,dot(d,moonDir))*night*(1.-clouds)*celestial;
 vec2 uv=vec2(atan(d.z,d.x),asin(clamp(d.y,-1.,1.)));vec2 cell=floor(uv*95.);float star=step(.986,hash(cell))*(1.-smoothstep(.04,.25,length(fract(uv*95.)-.5)));col+=vec3(.7,.83,1.)*star*night*smoothstep(.03,.25,d.y)*(1.-clouds)*celestial;
 float wave=sin(uv.x*9.+clock*.12+sin(uv.y*17.))+sin(uv.x*17.-clock*.08+uv.y*12.)*.5+sin(uv.y*29.+uv.x*4.)*.4;float c=smoothstep(.38,1.1,wave)*smoothstep(.02,.15,d.y)*(1.-smoothstep(.45,.86,d.y))*clouds;col=mix(col,mix(vec3(.8,.85,.9),vec3(.15,.19,.27),night),c*.55);
 // Extra broad cloud bands for coastal air, using inexpensive analytic waves.
 float veil=smoothstep(.5,1.35,sin(uv.x*5.+uv.y*25.+clock*.025)+.35*sin(uv.x*13.-uv.y*19.));veil*=smoothstep(.025,.11,d.y)*(1.-smoothstep(.25,.60,d.y));col=mix(col,mix(vec3(.80,.84,.85),vec3(.14,.18,.24),night),veil*clouds*.44*coastal);
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const sky=new T.Mesh(new T.SphereGeometry(1000,24,14),mat);sky.frustumCulled=false;sky.renderOrder=-1000;scene.add(sky);return (camera,visual,clock=0)=>{sky.position.copy(camera.position);if(scene.background?.isColor)mat.uniforms.horizon.value.copy(scene.background);if(visual){mat.uniforms.night.value=visual.night;mat.uniforms.clouds.value=visual.cloud;mat.uniforms.clock.value=clock;mat.uniforms.sunHeight.value=visual.sunHeight;mat.uniforms.celestial.value=visual.celestial;mat.uniforms.coastal.value=visual.coastal||0;mat.uniforms.jungle.value=visual.jungle||0;}};
}

// V13.2-B: distinct theropod/sauropod silhouettes. Preserve animated joint API.
// Static geometry is merged per joint and material; the game retains ownership.
export function dinosaurModel(longneck,materials){
 const {skin,belly,teeth,eye,dark}=materials,root=new T.Group(),torso=new T.Group();root.add(torso);
 const joint=(p,x,y,z)=>{const a=new T.Group();a.position.set(x,y,z);p.add(a);return a;};
 const body=sculpt(torso,false);
 body.ell(skin,0,3.12,0,longneck?1.23:1.09,longneck?1.19:1.16,longneck?2.02:1.92);
 body.ell(belly,0,2.68,-.18,.88,.72,1.38);
 body.ell(skin,0,3.42,-.98,.79,.93,.95);body.finish();
 const tail=joint(torso,0,3.29,1.48),tailArt=sculpt(tail,false);
 // Continuous taper, wider at the hip and pointed at the tip.
 const profile=[[0,.79],[.48,.69],[1.2,.54],[2.0,.40],[2.8,.27],[3.6,.15],[4.1,.025]].map(([y,r])=>new T.Vector2(r,y));
 tailArt.add(new T.LatheGeometry(profile,12),skin,0,0,0,1,.95,1,Math.PI/2+.12);tailArt.finish();
 const head=joint(torso,0,3.6,-1.55),headArt=sculpt(head,false),h=longneck?3.7:1.1;
 // Larger theropod skull, narrowed long-neck skull; eyes are recessed beneath the brow.
 headArt.ell(skin,0,longneck?1.45:.45,longneck?-.55:-.37,longneck?.45:.72,longneck?1.95:.88,longneck?.58:.74);
 if(longneck){headArt.bar(skin,[0,.8,-.27],[0,h,-1],.39);headArt.ell(belly,0,1.75,-.91,.27,1.46,.29);}
 headArt.ell(skin,0,h,-1.23,longneck?.45:.71,longneck?.47:.68,longneck?.68:1.02);
 headArt.ell(skin,0,h-.13,-1.98,longneck?.37:.60,longneck?.27:.43,longneck?.56:.78);
 const jaw=joint(head,0,h-.40,-1.08),jawArt=sculpt(jaw,false);jawArt.ell(belly,0,-.07,-.76,longneck?.32:.53,.18,longneck?.54:.82);jawArt.ell(dark,0,.08,-.72,longneck?.29:.47,.045,longneck?.45:.68);
 for(const side of [-1,1]){const ew=longneck?.39:.61;headArt.ell(dark,side*ew,h+.07,-1.47,.085,.10,.13);headArt.ell(eye,side*(ew+.055),h+.075,-1.49,.046,.063,.068);headArt.ell(dark,side*(ew+.09),h+.075,-1.50,.016,.043,.032);headArt.ell(skin,side*(ew-.06),h+.24,-1.44,.20,.12,.28);headArt.ell(dark,side*(longneck?.28:.48),h-.03,-2.38,.055,.034,.069);
  if(!longneck)for(let j=0;j<7;j++){const r=.05+j*.002;headArt.add(new T.ConeGeometry(r,.18,5),teeth,side*.45,h-.34,-1.48-j*.16,1,1,1,0,0,Math.PI);jawArt.add(new T.ConeGeometry(r,.15,5),teeth,side*.42,.15,-.46-j*.16);}}
 headArt.finish();jawArt.finish();
 const legs=[];
 for(const side of [-1,1]){for(const front of longneck?[false,true]:[false]){const a=joint(torso,side*.85,2.9,front?-1.05:.40),s=sculpt(a,false);s.ell(skin,0,-.57,0,longneck?.37:.52,1.02,longneck?.40:.56);s.bar(skin,[0,-1.05,0],[0,-2.39,.20],longneck?.25:.23);s.ell(belly,0,-2.63,-.21,.36,.23,.56);for(let toe=-1;toe<=1;toe++)s.ell(dark,toe*.19,-2.64,-.63,.085,.09,.20);s.finish();legs.push(a);}
  if(!longneck){const a=joint(torso,side*.72,3.15,-1.24),s=sculpt(a,false);s.bar(skin,[0,0,0],[side*.12,-.55,-.30],.15);s.bar(skin,[side*.12,-.55,-.30],[side*.04,-.62,-.76],.11);for(const j of [-1,1])s.ell(dark,side*.04+j*.055,-.65,-.79,.045,.06,.14);s.finish();}}
 // Alternate diagonal pairs in quadruped gait, matching the existing alternating animator.
 if(longneck)[legs[2],legs[3]]=[legs[3],legs[2]];
 return {root,torso,legs,tail,head,jaw};
}
