// Babylon native bounded IBL and PCF shadow owner. No new physics or weather simulation.
import {lightingGrade,environmentFaces,reflectedRoughness} from './native-light-data.js';
export function createNativeLighting(B,scene,sun,sky){
 let tier=null,cube=null,shadow=null,grade=null,receivers=new Set(),casterList=[],bases=new WeakMap();
 const initial={env:scene.environmentTexture,envIntensity:scene.environmentIntensity,exposure:scene.imageProcessingConfiguration.exposure,contrast:scene.imageProcessingConfiguration.contrast};
 function clear(){
  for(const m of receivers)if(!m.isDisposed())m.receiveShadows=false;receivers.clear();casterList=[];
  if(shadow){shadow.dispose();shadow=null;}scene.environmentTexture=initial.env;scene.environmentIntensity=initial.envIntensity;
  cube?.dispose();cube=null;scene.imageProcessingConfiguration.exposure=initial.exposure;scene.imageProcessingConfiguration.contrast=initial.contrast;
  for(const m of scene.materials){const b=bases.get(m);if(b!==undefined)m.roughness=b;}bases=new WeakMap();grade=null;
 }
 function setTier(t){if(t!==null&&!['low','mid','high'].includes(t))throw Error('Invalid lighting tier');if(tier!==t){clear();tier=t;}return tier;}
 function apply(frame){
  if(!tier)return;
  grade=lightingGrade(frame.state.map,frame.weather,tier);const g=grade;
  if(g.cube&&!cube){cube=new B.RawCubeTexture(scene,environmentFaces(g.cube),g.cube,B.Constants.TEXTUREFORMAT_RGBA,B.Constants.TEXTURETYPE_UNSIGNED_BYTE,true,false,B.Texture.TRILINEAR_SAMPLINGMODE);cube.name='RF procedural environment';cube.gammaSpace=false;scene.environmentTexture=cube;}
  scene.environmentIntensity=g.environment;scene.imageProcessingConfiguration.exposure=g.exposure;scene.imageProcessingConfiguration.contrast=g.contrast;scene.fogDensity=frame.fog.density*g.fogScale;
  sun.intensity=frame.light.sunIntensity*g.keyScale;sky.intensity=frame.light.skyIntensity*g.fillScale;
  const hero=[],ground=[];
  for(const m of scene.meshes){if(m.isDisposed()||!m.isEnabled())continue;if(m.metadata?.rfHero)hero.push(m);if(m.metadata?.rfGround)ground.push(m);}
  for(const m of ground){const material=m.material;if(material&&typeof material.roughness==='number'){if(!bases.has(material))bases.set(material,material.roughness);material.roughness=reflectedRoughness(bases.get(material),g.wet,true);}}
  if(g.shadow){
   if(!shadow){shadow=new B.ShadowGenerator(g.shadow,sun);shadow.usePercentageCloserFiltering=true;shadow.filteringQuality=B.ShadowGenerator.QUALITY_LOW;shadow.bias=.001;shadow.normalBias=.025;sun.shadowMinZ=0;sun.shadowMaxZ=100;}
   const next=hero.slice(0,g.cas);if(next.length!==casterList.length||next.some((m,i)=>m!==casterList[i])){shadow.getShadowMap().renderList=next;casterList=next;}
   shadow.setDarkness(g.shadowDarkness);const nextReceivers=new Set(ground);for(const m of receivers)if(!nextReceivers.has(m)&&!m.isDisposed())m.receiveShadows=false;for(const m of nextReceivers)m.receiveShadows=true;receivers=nextReceivers;
  }
 }
 return {setTier,apply,suspend:clear,dispose:()=>{setTier(null);},audit:()=>({tier,grade,cubeSize:cube?.getSize().width||0,shadowSize:shadow?.getShadowMap()?.getSize().width||0,casters:casterList.length,receivers:receivers.size})};
}
