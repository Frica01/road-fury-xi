import * as THREE from 'three';
import {impactSparkCount} from './visual-style.js';
export function groundEffect(surface,wet,speed,airborne,brake,landing=0){
 if(airborne||Math.abs(speed)<5&&landing<=0)return {kind:'none',rate:0,burst:0};
 const kind=wet?'water':surface!=='main'?'dust':brake>.65&&Math.abs(speed)>16?'rubber':'none';
 return {kind:landing>5&&kind==='none'?'rubber':kind,rate:kind==='none'?0:Math.min(55,Math.abs(speed)*.55),burst:landing>5?Math.min(18,Math.ceil(landing*.7)):0};
}
export function createGroundFX(scene,capacity=96){
 const positions=new Float32Array(capacity*3),colors=new Float32Array(capacity*3),alphas=new Float32Array(capacity),sizes=new Float32Array(capacity),styles=new Float32Array(capacity);
 const states=Array.from({length:capacity},()=>({life:0,max:1,vx:0,vy:0,vz:0,gravity:0,kind:'none'}));
 const geo=new THREE.BufferGeometry();for(const [name,data,n] of [['position',positions,3],['tint',colors,3],['opacityValue',alphas,1],['radius',sizes,1],['fxStyle',styles,1]])geo.setAttribute(name,new THREE.BufferAttribute(data,n).setUsage(THREE.DynamicDrawUsage));
 const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{pixelRatio:{value:1},enhanced:{value:0}},vertexShader:`attribute vec3 tint;attribute float opacityValue;attribute float radius;attribute float fxStyle;varying vec3 vTint;varying float vAlpha;varying float vStyle;uniform float pixelRatio;void main(){vTint=tint;vAlpha=opacityValue;vStyle=fxStyle;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(radius*pixelRatio*300./max(1.,-p.z),1.,48.);}`,fragmentShader:`varying vec3 vTint;varying float vAlpha;varying float vStyle;uniform float enhanced;void main(){vec2 p=(gl_PointCoord-.5)*2.;float r=length(p),a=(1.-smoothstep(.1,1.,r))*vAlpha;vec3 c=vTint;float s=abs(vStyle);if(s>3.5&&enhanced<.5)discard;if(enhanced>.5){if(s<1.5&&s>.5){vec2 q=vec2(p.x+p.y*.28*sign(vStyle),p.y);r=length(q*vec2(2.4,.91));a=(1.-smoothstep(.12,1.,r))*vAlpha;c=mix(vTint,vec3(.94,.98,1.),(1.-smoothstep(0.,.42,r))*.56);}else if(s>3.5){vec2 q=vec2(p.x-p.y*.60*sign(vStyle),p.y);r=length(q*vec2(3.2,.95));a=(1.-smoothstep(.08,1.,r))*vAlpha;c=mix(vTint,vec3(1.,.98,.72),1.-smoothstep(0.,.58,r));}else if(s>1.5){a=(1.-smoothstep(0.,1.,r))*vAlpha*.86;}}if(a<.015)discard;gl_FragColor=vec4(c,a);}`});
 const points=new THREE.Points(geo,mat);points.frustumCulled=false;points.visible=false;scene.add(points);let cursor=0,carry=0,enhanced=false,sparkSeed=92741;
 const palette={water:[.66,.83,.94],dust:[.72,.57,.40],rubber:[.43,.44,.46]};
 function clear(){for(const s of states){s.life=0;s.kind='none';}alphas.fill(0);styles.fill(0);geo.attributes.opacityValue.needsUpdate=true;geo.attributes.fxStyle.needsUpdate=true;points.visible=false;carry=0;cursor=0;sparkSeed=92741;}
 function setEnhanced(on){on=!!on;if(enhanced===on)return;enhanced=on;mat.uniforms.enhanced.value=on?1:0;if(!on){for(let i=0;i<capacity;i++)if(states[i].kind==='spark'){states[i].life=0;states[i].kind='none';alphas[i]=styles[i]=0;}geo.attributes.opacityValue.needsUpdate=geo.attributes.fxStyle.needsUpdate=true;points.visible=states.some(s=>s.life>0);}}
 // Optional shape toggle for frozen QA captures; no particle state change.
 function presentation(on){mat.uniforms.enhanced.value=on?1:0;}
 const randomSpark=()=>{sparkSeed=(Math.imul(sparkSeed,1664525)+1013904223)>>>0;return sparkSeed/4294967296;};
 function spark(origin,strength){const n=impactSparkCount(strength,enhanced);for(let j=0;j<n;j++){const i=cursor++%capacity,p=i*3,s=states[i],side=j%2?1:-1;s.kind='spark';s.max=s.life=.20+randomSpark()*.18;positions[p]=origin.x+side*.19;positions[p+1]=origin.y+.40+randomSpark()*.18;positions[p+2]=origin.z+.18;colors.set(j%3?[1,.49,.13]:[1,.76,.35],p);s.vx=side*(1.8+randomSpark()*3.7);s.vy=.8+randomSpark()*2.5;s.vz=2+randomSpark()*4;s.gravity=9;sizes[i]=.17+randomSpark()*.14;styles[i]=side*4;alphas[i]=.78;}if(n){for(const a of Object.values(geo.attributes))a.needsUpdate=true;points.visible=true;}return n;}
 function audit(){const kinds={};let live=0,finite=true;for(let i=0;i<capacity;i++){const s=states[i];if(s.life>0){live++;kinds[s.kind]=(kinds[s.kind]||0)+1;finite=finite&&Number.isFinite(s.life)&&Number.isFinite(alphas[i])&&Number.isFinite(sizes[i])&&[positions[i*3],positions[i*3+1],positions[i*3+2]].every(Number.isFinite);}}return {capacity,live,kinds,finite,visible:points.visible,enhanced:mat.uniforms.enhanced.value===1,styleBytes:styles.byteLength};}
 function step(dt,origin,plan,ratio=1,budget=1){if(dt<=0)return;mat.uniforms.pixelRatio.value=ratio;let count=0;if(plan.kind!=='none'){carry+=plan.rate*dt*budget;count=Math.min(24,Math.floor(carry)+Math.round(plan.burst*budget));carry%=1;}else carry=0;
  for(let j=0;j<count;j++){let i=cursor++%capacity,p=i*3,s=states[i],water=plan.kind==='water';positions[p]=origin.x+(Math.random()-.5)*.6;positions[p+1]=origin.y+.1;positions[p+2]=origin.z+(Math.random()-.5)*.6;colors.set(palette[plan.kind]||palette.rubber,p);s.kind=plan.kind;s.max=s.life=water?.35+Math.random()*.25:.45+Math.random()*.65;s.vx=(Math.random()-.5)*(water?5:3);s.vy=water?2+Math.random()*2:.3+Math.random()*1.2;s.vz=2+Math.random()*3;s.gravity=water?10:1.2;sizes[i]=water?.15+Math.random()*.12:.35+Math.random()*.35;styles[i]=(s.vx<0?-1:1)*(water?1:plan.kind==='dust'?2:3);}
  let alive=0;for(let i=0;i<capacity;i++){let s=states[i],p=i*3;s.life=Math.max(0,s.life-dt);alphas[i]=s.life/s.max*(s.kind==='spark'?.78:.55);if(!s.life)continue;alive++;positions[p]+=s.vx*dt;positions[p+1]+=s.vy*dt;positions[p+2]+=s.vz*dt;s.vy-=s.gravity*dt;if(s.kind!=='spark')sizes[i]+=dt*.18;}
  for(const a of Object.values(geo.attributes))a.needsUpdate=true;points.visible=alive>0;
 }
 return {step,clear,capacity,setEnhanced,presentation,spark,audit};
}


// One reusable 32x32 radial alpha texture and 4x4 projected grid.
// Never attached to the chunk/collision graph; no per-frame geometry creation.
export function createContactShadow(scene,writeVertex){
 const size=32,rgba=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const q=Math.hypot((x+.5)*2/size-1,(y+.5)*2/size-1),a=Math.max(0,1-q*q),i=(y*size+x)*4;
  rgba[i]=rgba[i+1]=rgba[i+2]=255;rgba[i+3]=Math.round(255*a*a);
 }
 const tex=new THREE.DataTexture(rgba,size,size,THREE.RGBAFormat);tex.name='rf-contact-shadow';tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
 const geo=new THREE.PlaneGeometry(1,1,4,4),position=geo.getAttribute('position'),uv=geo.getAttribute('uv');position.setUsage(THREE.DynamicDrawUsage);
 // The planar alpha patch has no overlapping back/front shells. Three r160
 // otherwise submits transparent DoubleSide geometry twice (observed 64 vs 32 triangles).
 const mat=new THREE.MeshBasicMaterial({color:0x17212b,map:tex,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const mesh=new THREE.Mesh(geo,mat);mesh.name='rf-contact-shadow';mesh.visible=false;mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=false;mesh.renderOrder=1;scene.add(mesh);
 let last=null;
 return {hide(){mesh.visible=false;last=null;},update(d,x,shape,height,center){
  for(let i=0;i<position.count;i++)writeVertex(position.array,i*3,d+(uv.getY(i)*2-1)*shape.halfLength,x+(uv.getX(i)*2-1)*shape.halfWidth,height,center);
  position.needsUpdate=true;mat.opacity=shape.opacity;mesh.visible=true;last={d,x,...shape};
 },audit(){return {allocated:true,visible:mesh.visible,triangles:32,textureBytes:rgba.length,last,finite:position.array.every(Number.isFinite)};}};
}
