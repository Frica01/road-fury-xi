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
