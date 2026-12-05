// V13.2-A: shared visual tokens. Values affect rendering only, never road physics.
export const COASTAL_LIGHT=Object.freeze({sky:0xaacbd7,ground:0x738477,sun:0xffe1b6,fog:.0024,hemi:1.78,light:2.85});
export const COASTAL_SURFACE=Object.freeze({asphalt:0xe0e6ec,grass:0x6b8066,sand:0xc7b599,water:0x387e91,rail:0x9eacb4,paint:0xf0ebdb,mark:0xd8a956});
export const VEHICLE_FINISH=Object.freeze({paint:Object.freeze({metalness:.48,roughness:.36,clearcoat:.72,clearcoatRoughness:.30,envMapIntensity:.85}),rubber:Object.freeze({color:0x202327,roughness:.94}),metal:Object.freeze({color:0xb1bec4,metalness:.74,roughness:.37}),fabric:Object.freeze({color:0x252d35,roughness:.76}),glass:Object.freeze({color:0x344d5e,metalness:.35,roughness:.22})});
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
// Smooth weather transitions use the existing climate interpolator. No phase reset.
export function coastalGrade(v){const night=clamp(v.night,0,1),rain=clamp(v.rain,0,1);return {mix:Math.max(v.mix,night*.94),exposure:1.04+.08*night-.04*rain,roughness:.86-.44*rain};}
// V13.2-B: rainforest belongs to the same restrained cinematic palette.
export const JUNGLE_LIGHT=Object.freeze({sky:0xa4bbb0,ground:0x46594a,sun:0xffdfaa,fog:.0043,hemi:1.84,light:2.65});
export const JUNGLE_SURFACE=Object.freeze({soil:0xe1d4bf,grass:0x65795a,bark:0x625045,moss:0x4d674a,leaf:0x375e47,fern:0x74965d,rock:0x67786c});
export function jungleGrade(v){const night=clamp(v.night,0,1),rain=clamp(v.rain,0,1);return {mix:Math.max(v.mix,night*.91),exposure:1.04+.07*night-.035*rain,roughness:.94-.38*rain};}

// V13.2-C: restrained neon city, using the same shared material vocabulary.
export const CYBER_LIGHT=Object.freeze({sky:0x29364e,ground:0x303d50,sun:0xc4d6f1,fog:.0031,hemi:1.95,light:2.55});
export const CYBER_SURFACE=Object.freeze({road:0xc5d4e3,deck:0x465363,glass:0x293b51,steel:0x52657b,cyan:0x68c6d3,amber:0xe4b778,violet:0xaa91cb});
export function cyberGrade(v){const night=clamp(v.night,0,1),rain=clamp(v.rain,0,1);return {mix:Math.max(v.mix,night*.62),exposure:1.06+.06*night-.04*rain,roughness:.58-.29*rain,metalness:.14+.10*rain};}


// GRAPHICS II: reversible presentation-only sample. No extra shadow map,
// exposure change, clock change or simulated lighting-dependent grip.
export function cinematicLightProfile(quality,level,visual={},override=null){
 const enabled=quality==='high'&&level<2&&override!==false;
 const n=clamp(Number.isFinite(visual.night)?visual.night:0,0,1);
 const wet=clamp(Math.max(visual.rain||0,(visual.wet||0)*.8),0,1);
 if(!enabled)return {enabled:false,hemi:1,key:1,rim:0,contact:0};
 return {enabled:true,hemi:1-.10*(1-n)*(1-wet*.45),key:1+.045*(1-wet)*(1-n),rim:.28+.12*n-.08*wet,contact:.27-.075*wet-.07*n};
}
const wideContact=new Set(['eagle','owl','carpet','cart','bath','cloud']);
const narrowContact=new Set(['sport','cruiser','banana','sword','broom','fish']);
export function contactShadowShape(id,air=0,lift=0,strength=.27){
 const h=Math.max(0,Number.isFinite(air)?air:0)+Math.max(0,Number.isFinite(lift)?lift:0);
 const scale=1+Math.min(1.2,h)*.22;
 return {halfWidth:(wideContact.has(id)?1.08:narrowContact.has(id)?.58:.83)*scale,halfLength:1.65*scale,opacity:clamp(strength,0,.35)*Math.max(0,1-h/2.6)};
}
// Match the real strip() lattice: 2.5m longitudinal samples and
// [-7,0,7] lateral samples, diagonal B--C. Never use this on a bridge gap.
export function contactRoadVertex(out,i,d,x,height,center){
 const a=Math.floor(d/2.5)*2.5,b=a+2.5,t=(d-a)/2.5,l=x<0?-7:0,r=l+7,u=clamp((x-l)/7,0,1);
 const y=t+u<=1?(1-t-u)*height(a,l)+u*height(a,r)+t*height(b,l):(t+u-1)*height(b,r)+(1-t)*height(a,r)+(1-u)*height(b,l);
 out[i]=center(a)*(1-t)+center(b)*t+x;out[i+1]=y+.042;out[i+2]=-d;
}
export function contactShadowAllowed(d,x,shape,blocked){
 return Number.isFinite(d)&&Number.isFinite(x)&&shape.opacity>.012&&Math.abs(x)+shape.halfWidth<6.35&&!blocked(d-shape.halfLength)&&!blocked(d)&&!blocked(d+shape.halfLength);
}


// GRAPHICS V: presentation-only controls. No gameplay time, wet grip,
// speed, collision or input changes. All optional motion is opt-in high.
export function cinematicFXProfile(quality,level,reduced,wet=0){
 const enabled=quality==='high'&&level<2&&!reduced,w=clamp(Number.isFinite(wet)?wet:0,0,1);
 return {enabled,wet:enabled?w:0,halo:enabled?.16:.24,streak:enabled?.52:.65,streakWidth:enabled?.85:1};
}
export function wetFilmRoughness(base,wet,enabled=true){
 if(!enabled||!Number.isFinite(wet)||wet<=0)return base;
 return Math.max(.18,base*(1-.24*clamp(wet,0,1)));
}
export function impactSparkCount(strength,enabled){
 return enabled&&Number.isFinite(strength)&&strength>=6?Math.min(12,Math.max(4,Math.round(strength*.5))):0;
}
export function cinematicJetScale(base,t,index,enabled){
 if(!enabled)return base;
 const pulse=.5+.5*Math.sin(t*16+index*1.8);
 return [base[0]*(.82+.07*pulse),base[1]*(.82+.07*pulse),base[2]*(1.12+.15*pulse)];
}

// NEXT GEN III: bounded, theme-specific grading on the existing fog and lights.
// No extra pass, fog volume or shadow source. Severe weather keeps its original visibility.
const nextGenGrades=Object.freeze({
 road:[0xffe9d1,0xc3d9e9,.09,.08,.07],rift:[0xffe1c2,0xbdd2e6,.08,.06,.06],
 jungle:[0xffe3b7,0xb5d1c9,.09,.07,.04],india:[0xffe2bd,0xd7c6b5,.08,.06,.03],
 tibet:[0xfff1d7,0xd1e5f7,.07,.10,.08],desert:[0xffdbad,0xe9cdb2,.10,.07,.04],
 cyber:[0xcbdcf7,0x8fa9ce,.08,.08,.03],heaven:[0xffefca,0xcce1f7,.07,.07,.05],
 lava:[0xffbd8e,0x9c93ad,.08,.08,0],alien:[0xbecaff,0xb5a7d6,.08,.09,.05],
 candy:[0xffecd8,0xd9cbe5,.07,.07,.03],ocean:[0xc0e7ff,0x88b9d5,.08,.07,0],
 sakura:[0xffe8d7,0xd6cbe8,.08,.08,.04],egypt:[0xffdfa8,0xdcc8ad,.09,.06,.04],
 moon:[0xd4deff,0xaab2db,.08,.07,.02],giant:[0xf2efbd,0x9bc2b0,.08,.07,.04],
 tropical:[0xffedc8,0xbde2ee,.09,.08,.05],carnival:[0xffe0cf,0xc4cce9,.08,.08,.03]
});
export function nextGenGrade(theme,q,level,v={},baseFog=0,override=null){
 const enabled=q==='high'&&level<2&&override!==false,raw=Number.isFinite(baseFog)?clamp(baseFog,0,.009):0;
 const [key,fill,km,fm,depth]=nextGenGrades[theme]||nextGenGrades.road;
 const unit=x=>Number.isFinite(x)?clamp(x,0,1):0;
 const night=unit(v.night),wet=Math.max(unit(v.rain),unit(v.wet)),clear=(1-night)*(1-wet);
 const safeDepth=(!['storm','fog','night'].includes(v.phase)&&raw<=.0045)?depth*clear:0;
 return {enabled,key,fill,keyMix:enabled?km*(.45+.55*clear):0,fillMix:enabled?fm*(.60+.40*clear):0,
  fog:enabled?Math.min(.009,raw*(1+safeDepth)):raw};
}
