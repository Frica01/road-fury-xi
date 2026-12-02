// V11-B: local visual assets and procedural detail. No physics or collision changes.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const asset=(folder,file)=>new URL(`../assets/${folder}/${file}`,import.meta.url).href;
export function loadSurface(name,renderer,{data=false,repeat=1}={}){
 const tex=new T.TextureLoader().load(asset('textures',name+'.png'),undefined,undefined,()=>console.warn('Surface unavailable:',name));
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(repeat,repeat);tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(!data)tex.colorSpace=T.SRGBColorSpace;return tex;
}
export function surfacePack(renderer,scene){
 const pack={};for(const name of ['asphalt','soil','sand','grass','paint-wear'])pack[name]=loadSurface(name,renderer);
 pack.ripple=loadSurface('water-normal',renderer,{data:true,repeat:1});pack.height=loadSurface('asphalt-height',renderer,{data:true});pack.fabric=loadSurface('fabric-height',renderer,{data:true,repeat:3});
 pack.coastalAsphalt=loadSurface('coastal-asphalt',renderer);pack.coastalHeight=loadSurface('coastal-asphalt-height',renderer,{data:true});
 pack.cyberAsphalt=loadSurface('cyber-asphalt',renderer);pack.cyberHeight=loadSurface('cyber-asphalt-height',renderer,{data:true});
 pack.jungleSoil=loadSurface('jungle-soil',renderer);pack.jungleHeight=loadSurface('jungle-soil-height',renderer,{data:true});
 // Separate from sky colour: a soft reflection source for painted and metallic parts.
 pack.environment=new T.TextureLoader().load(asset('textures','studio-reflection.png'),t=>{scene.environment=t;},undefined,()=>console.warn('Reflection texture unavailable'));
 pack.environment.mapping=T.EquirectangularReflectionMapping;pack.environment.colorSpace=T.SRGBColorSpace;return pack;
}
export function surface(mat,map,bump=null,strength=.025){mat.map=map;if(bump){mat.bumpMap=bump;mat.bumpScale=strength;}mat.needsUpdate=true;return mat;}
// Merge only static pieces within one coordinate space. Animated joints remain separate.
function sculpt(parent,hero=true){const batches=new Map();
 function add(g,m,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){const o=new T.Object3D();o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);o.updateMatrix();g.applyMatrix4(o.matrix);if(!g.index)g.setIndex(Array.from({length:g.getAttribute('position').count},(_,i)=>i));if(!batches.has(m))batches.set(m,[]);batches.get(m).push(g);}
 function ell(m,x,y,z,a,b=a,c=a,rz=0){add(new T.SphereGeometry(1,hero?28:18,hero?18:12),m,x,y,z,a,b,c,0,0,rz);}
 function bar(m,a,b,r){const start=new T.Vector3(...a),end=new T.Vector3(...b),d=end.clone().sub(start);const g=new T.CylinderGeometry(r,r,d.length(),10);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));const mid=start.add(end).multiplyScalar(.5);add(g,m,mid.x,mid.y,mid.z);}
 function tube(m,points,r=.012){const c=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));add(new T.TubeGeometry(c,Math.max(8,points.length*4),r,6,false),m);}
 function plate(m,points,z,depth=.035,bevel=.012){const s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();add(new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,steps:1,curveSegments:8}),m,0,0,z);}
 function ring(m,x,y,z,r,th=.015,rx=0,ry=0){add(new T.TorusGeometry(r,th,8,32),m,x,y,z,1,1,1,rx,ry);}
 function finish(){for(const [mat,gs] of batches){const g=mergeGeometries(gs,false);if(!g){for(const item of gs){const mesh=new T.Mesh(item,mat);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);}continue;}gs.forEach(x=>x.dispose());const o=new T.Mesh(g,mat);o.castShadow=true;o.receiveShadow=true;parent.add(o);}}
 return {add,ell,bar,tube,plate,ring,finish};
}
// Model details are native geometry, visible both in the race and in the wardrobe.
// Original adult riders: distinct face shapes, hair silhouettes and fitted protective clothing.
function femaleDetail(f,parent,makeMat,hero){
 const S=sculpt(parent,hero),{ell,tube,plate,bar}=S;
 const suit=makeMat(f.color,.06),trim=makeMat(f.accent,.18),skin=makeMat(f.skin),hair=makeMat(f.hair,.05),dark=makeMat(0x22232c,.12),white=makeMat(0xf6eee4),iris=makeMat(f.eye),lip=makeMat(0xa86560);
 const y=2.005,w=f.face,t=f.torso;
 const faceProfile={crop:[.40,.032,.014,.025,.034,.069],bob:[.43,.030,.012,.021,.030,.066],pony:[.39,.033,.015,.028,.037,.073],bun:[.41,.031,.013,.024,.032,.071],sweep:[.42,.032,.012,.023,.035,.064],braid:[.38,.034,.015,.027,.036,.072]}[f.style];
 const [spacing,eyeW,eyeH,noseW,mouthW,browY]=faceProfile;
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
  ell(white,x,y+.025,-.168,eyeW,eyeH,.012,side*.10);ell(iris,x,y+.025,-.179,.014,.014,.006);ell(dark,x,y+.025,-.184,.0065,.010,.004);if(hero)ell(white,x-.004,y+.031,-.188,.003);
  tube(hair,[[x-eyeW,y+browY-.007,-.16],[x,y+browY,-.173],[x+eyeW,y+browY-.009,-.16]],.006);
  if(hero)tube(dark,[[x-.031,y+.028,-.17],[x,y+.039,-.181],[x+.031,y+.026,-.17]],.0035);
 }
 ell(skin,0,y-.021,-.18,noseW,.041,.031);ell(skin,0,y-.048,-.196,.032,.019,.024);tube(lip,[[-mouthW,y-.096,-.151],[0,y-.102,-.164],[mouthW,y-.095,-.151]],.007);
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
export function costumeDetail(f,parent,makeMat,hero=true){
 if(f.female)return femaleDetail(f,parent,makeMat,hero);
 const S=sculpt(parent,hero),{ell,bar,tube,plate,ring}=S;const id=f.id;
 const main=makeMat(f.color,id==='iron'||id==='tiga'?.55:.05),accent=makeMat(f.accent,.18),dark=makeMat(0x202734,.15),gold=makeMat(0xd9a941,.58),face=makeMat(0xe9b58d),white=makeMat(0xf8f7ee),light=makeMat(0xc2f7ff,.1,0x52cfff),red=makeMat(0xc32e3d,.15);
 const Y=2.02;const human=['moon','wukong'].includes(id),tubby=['tinky','dipsy','lala','po'].includes(id);
 if(id==='classic'){
  ell(main,0,Y,.04,.27,.305,.29);plate(dark,[[-.226,2.10],[-.185,2.16],[.185,2.16],[.226,2.10],[.18,1.97],[-.18,1.97]],-.248,.07,.018);
  const visor=makeMat(0x537b98,.45);visor.roughness=.14;plate(visor,[[-.20,2.10],[-.16,2.13],[.16,2.13],[.20,2.10],[.16,2.00],[-.16,2.00]],-.275,.023,.012);
  tube(accent,[[0,2.32,.08],[0,2.30,-.08],[0,2.23,-.19]],.024);for(const s of [-1,1]){ell(dark,s*.258,2.045,.025,.025,.08,.08);ell(accent,s*.277,2.045,.025,.014,.042,.042);bar(dark,[s*.055,1.91,-.25],[s*.12,1.925,-.25],.009);}
 }else if(id==='iron'){
  ell(main,0,Y,.04,.28,.32,.29);plate(gold,[[-.18,2.26],[.18,2.26],[.23,2.11],[.18,1.89],[.095,1.78],[-.095,1.78],[-.18,1.89],[-.23,2.11]],-.259,.075,.018);
  for(const s of [-1,1]){plate(dark,[[s*.035,2.12],[s*.186,2.145],[s*.17,2.085],[s*.045,2.08]],-.286,.015,.006);plate(light,[[s*.055,2.112],[s*.167,2.128],[s*.157,2.10],[s*.055,2.092]],-.300,.008,.004);tube(dark,[[s*.2,2.24,-.245],[s*.22,2.12,-.257],[s*.18,1.91,-.26]],.009);ell(gold,s*.267,2.04,.025,.022,.089,.078);}
  bar(dark,[-.09,1.905,-.28],[.09,1.905,-.28],.013);ell(light,0,1.53,-.025,.085,.085,.025);ring(gold,0,1.53,-.045,.095,.013);
 }else if(id==='tiga'){
  ell(main,0,Y,.035,.265,.32,.275);plate(main,[[-.025,2.12],[-.045,2.30],[0,2.45],[.045,2.30],[.025,2.12]],-.045,.16,.013);
  for(const s of [-1,1]){ell(dark,s*.112,2.055,-.199,.12,.083,.087,s*.20);ell(light,s*.113,2.055,-.246,.102,.060,.046,s*.20);ell(accent,s*.255,2.035,.02,.022,.07,.09);tube(red,[[s*.28,1.73,.32],[s*.21,1.57,.49],[s*.09,1.31,.48]],.051);}
  tube(dark,[[-.08,1.94,-.246],[0,1.91,-.263],[.08,1.94,-.246]],.010);ell(light,0,1.58,-.025,.085,.10,.035);ring(gold,0,1.58,-.047,.095,.014);
 }else if(id==='spider'){
  ell(main,0,Y,.03,.273,.31,.285);for(const s of [-1,1]){const eye=[[s*.037,2.045],[s*.077,2.16],[s*.218,2.225],[s*.197,2.04],[s*.13,1.993]];plate(dark,eye,-.256,.045,.015);plate(white,[[s*.057,2.05],[s*.092,2.15],[s*.197,2.20],[s*.175,2.055],[s*.13,2.019]],-.278,.020,.006);}
  // Web contours sampled on the actual ellipsoid, not floating straight spokes.
  const at=(a,p)=>[.278*Math.sin(p)*Math.cos(a),Y+.316*Math.cos(p),.03+.29*Math.sin(p)*Math.sin(a)];
  for(let i=0;i<8;i++){let a=i*Math.PI/4;tube(dark,Array.from({length:8},(_,j)=>at(a,.14+j*.4)),.005);}
  for(let p of [.6,1.1,1.6,2.1,2.6])tube(dark,Array.from({length:25},(_,j)=>at(j*Math.PI/12,p)),.005);
  ell(dark,0,1.54,.55,.045,.10,.018);for(let s of [-1,1])for(let i=0;i<4;i++)bar(dark,[s*.02,1.48+i*.038,.55],[s*.17,1.42+i*.08,.49],.012);
 }else if(id==='panda'){
  ell(main,0,1.51,.27,.365,.44,.30);ell(main,0,Y,.04,.32,.315,.30);for(let s of [-1,1]){ell(accent,s*.237,2.265,.045,.12,.13,.105);ell(dark,s*.126,2.05,-.22,.105,.122,.072,s*.35);ell(white,s*.123,2.065,-.278,.039,.044,.021);ell(dark,s*.118,2.066,-.296,.022,.027,.014);ell(white,s*.112,2.08,-.306,.007);}
  ell(main,0,1.955,-.242,.12,.085,.068);ell(dark,0,1.99,-.302,.058,.037,.025);tube(dark,[[-.055,1.947,-.289],[0,1.928,-.305],[.055,1.947,-.289]],.008);
 }else if(human||tubby){
  ell(human?gold:main,0,Y,.045,tubby?.31:.27,tubby?.325:.295,.29);ell(face,0,Y-.005,-.199,.215,.224,.105);
  for(let s of [-1,1]){ell(white,s*.082,2.06,-.292,.051,.042,.018);ell(id==='moon'?accent:dark,s*.082,2.06,-.307,.026,.034,.013);ell(dark,s*.082,2.06,-.317,.012,.022,.008);ell(white,s*.074,2.075,-.326,.008);tube(dark,[[s*.035,2.119,-.30],[s*.083,2.131,-.298],[s*.126,2.121,-.28]],.009);ell(face,s*.143,1.999,-.269,.043,.022,.012);}
  ell(face,0,2.008,-.302,.032,.039,.035);tube(makeMat(0xa85d54),[[-.051,1.963,-.286],[0,1.95,-.307],[.051,1.963,-.286]],.009);
  if(id==='moon'){for(let s of [-1,1]){ell(gold,s*.24,2.24,.045,.135,.135,.13);tube(gold,[[s*.26,2.2,.10],[s*.34,1.86,.26],[s*.40,1.42,.58]],.069);ell(red,s*.235,2.22,-.062,.035,.039,.025);ell(gold,s*.232,2.01,.02,.06,.13,.085);}for(let i=0;i<7;i++)ell(gold,(i-3)*.052,2.207,-.207,.058,.09,.075,(i-3)*-.12);plate(gold,[[-.13,2.17],[0,2.125],[.13,2.17],[.11,2.19],[0,2.15],[-.11,2.19]],-.302,.012,.005);ell(red,0,2.155,-.325,.023,.027,.012);for(let s of [-1,1])ell(red,s*.12,1.54,.51,.15,.09,.065,s*.32);ell(gold,0,1.54,.57,.06);S.add(new T.CylinderGeometry(.25,.40,.24,24),accent,0,1.23,.30,1,1,1,-.24);for(let i=0;i<8;i++){let a=i*Math.PI/4;bar(white,[Math.cos(a)*.26,1.35,.30+Math.sin(a)*.26],[Math.cos(a)*.39,1.12,.30+Math.sin(a)*.39],.012);}}
  else if(id==='wukong'){ring(gold,0,2.15,.03,.26,.027,Math.PI/2);for(let s of [-1,1]){ell(face,s*.26,2.04,.025,.075,.11,.077);tube(gold,[[s*.18,2.22,-.18],[s*.09,2.19,-.272],[s*.03,2.24,-.26]],.026);tube(red,[[s*.25,1.7,.35],[s*.15,1.4,.48]],.058);}ell(red,0,1.35,.52,.16,.07,.055);}
  else{ell(main,0,1.51,.27,.36,.43,.29);for(let s of [-1,1]){ell(main,s*.29,2.03,.04,.10,.145,.10);ell(accent,s*.32,2.035,.04,.065,.09,.065);}const y=2.34;if(id==='tinky')tube(main,[[0,y,0],[-.15,y+.24,0],[.15,y+.24,0],[0,y,0]],.04);else if(id==='po'){bar(main,[0,y,0],[0,y+.12,0],.045);ring(main,0,y+.22,0,.104,.042);}else if(id==='lala')tube(main,[[0,y,0],[-.08,y+.13,0],[.09,y+.25,0],[.02,y+.38,0]],.043);else{bar(main,[0,y,0],[0,y+.35,0],.052);ell(main,0,y+.35,0,.052);}
   plate(dark,[[-.18,1.63],[.18,1.63],[.18,1.37],[-.18,1.37]],-.065,.025,.022);plate(accent,[[-.14,1.59],[.14,1.59],[.14,1.41],[-.14,1.41]],-.081,.012,.015);plate(dark,[[-.18,1.63],[.18,1.63],[.18,1.37],[-.18,1.37]],.53,.025,.022);plate(accent,[[-.14,1.59],[.14,1.59],[.14,1.41],[-.14,1.41]],.557,.012,.015);}
 }
 // Visible from the rear camera: shoulder pads, spine panel and contrasting seams.
 for(let s of [-1,1]){ell(accent,s*.255,1.69,.25,.118,.135,.13);tube(dark,[[s*.26,1.66,.40],[s*.20,1.49,.50],[s*.14,1.27,.45]],.014);}
 if(!tubby&&id!=='panda'&&id!=='spider'){plate(accent,[[-.16,1.63],[.16,1.63],[.13,1.4],[0,1.34],[-.13,1.4]],.47,.025,.012);plate(dark,[[-.05,1.60],[.05,1.60],[.04,1.41],[-.04,1.41]],.51,.013,.008);}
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
