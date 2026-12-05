// Native lighting is a bounded presentation-only function of existing weather.
const palettes={road:[.64,.78,1],jungle:[.58,.78,.66],tibet:[.78,.89,1]};
export const LIGHT_TIERS=Object.freeze({low:Object.freeze({cube:0,shadow:0,cas:0,env:0}),mid:Object.freeze({cube:16,shadow:256,cas:32,env:.35}),high:Object.freeze({cube:32,shadow:512,cas:56,env:.52})});
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,Number.isFinite(v)?v:a));
export function lightingGrade(map,weather,tier){
 const p=LIGHT_TIERS[tier];if(!p)throw Error('Invalid lighting tier');
 const w=weather||{},phase=w.phase||'day',wet=clamp(w.wet),night=clamp(w.night),precip=clamp(w.precip),cloud=clamp(w.cloud),haze=phase==='fog'||phase==='storm';
 const tint=palettes[map]||palettes.road;
 return {tier,phase,wet,night,precip,cloud,cube:p.cube,shadow:p.shadow,cas:p.cas,environment:p.env*(1-.55*night-.20*precip),tint,exposure:1+.12*night-.07*precip,contrast:1.08-.09*precip,fogScale:haze?1:1+.04*(1-night),keyScale:1+.06*(1-precip),fillScale:1+.09*night,shadowDarkness:.28+.28*precip+.30*night};
}
export function reflectedRoughness(base,wet,ground){return ground?Math.max(.42,clamp(base,.04,1)-.22*clamp(wet)):clamp(base,.04,1);}
export function environmentFaces(size){if(![16,32].includes(size))throw Error('Invalid cube size');const faces=[];
 // Babylon raw cube order +X,-X,+Y,-Y,+Z,-Z; LDR linear sky/ground and broad softboxes.
 for(let side=0;side<6;side++){const data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const u=(x+.5)*2/size-1,v=(y+.5)*2/size-1,dirs=[[1,-v,-u],[-1,-v,u],[u,1,v],[u,-1,-v],[u,-v,1],[-u,-v,-1]],d=dirs[side],l=Math.hypot(...d),a=d.map(n=>n/l),sky=clamp(a[1]*.5+.5),soft=Math.pow(Math.max(0,(a[0]*-.42+a[1]*.81+a[2]*-.41)),12)*.43;
 const color=[.12+.25*sky+soft,.14+.31*sky+soft,.17+.38*sky+soft];const k=(y*size+x)*4;for(let i=0;i<3;i++)data[k+i]=Math.round(clamp(color[i])*255);data[k+3]=255;}
 faces.push(data);}return faces;
}
