// Continuous road elevation, in metres; identical across portals to avoid height discontinuities.
export const HILLS=Object.freeze([[780,72,9],[1510,85,11],[2670,68,9],[3700,85,12],[4550,70,9],[5350,90,12]].map(Object.freeze));
// Each starting world has its own smooth elevation profile. Lock it for the race, including portals.
const styles={road:[1,1,0,1],rift:[1.05,1.04,16,1],jungle:[1.15,1.12,-25,1.25],india:[.48,1.15,30,.55],tibet:[1.65,1.40,-15,1.35],desert:[1.12,.98,35,.78],cyber:[.78,1.05,-35,.42],heaven:[1.32,1.23,20,.7],lava:[1.30,1.20,-40,1.3],alien:[1.04,.98,55,.8],candy:[.82,1.10,-55,.8],ocean:[.60,1.20,45,.48],sakura:[0.93,1.18,-65,0.85],egypt:[0.67,1.45,70,0.62],moon:[1.48,1.17,75,1.1],giant:[1.17,1.15,-85,1.4],tropical:[0.7,1.3,-95,0.55],carnival:[1.1,0.94,95,0.76]};
const profiles=Object.fromEntries(Object.entries(styles).map(([id,[a,w,shift,base]])=>[id,Object.freeze({id,base,hills:Object.freeze(HILLS.map(([c,width,h],i)=>Object.freeze([c+shift*(i%2?-.7:1),width*w,h*a])))})]));
// Optional solo racing profile; legacy online/time-trial elevation and saved records stay unchanged.
const flightProfiles=Object.fromEntries(Object.entries(profiles).map(([id,profile])=>{
 const scale=Math.max(.8,Math.min(1.18,styles[id][0])),width=Math.max(.95,Math.min(1.08,styles[id][1]));
 // Four non-overlapping additions, clear of fixed crossings, police checkpoints,
 // landmark tunnels and the original 1250m gate. Same analytic surface for riders and mesh.
 const extra=[[2390,50*width,3.6*scale],[4210,48*width,3.4*scale],[4930,46*width,6.0*scale],[5740,100*width,12.0*scale]].map(Object.freeze);
 return [id,Object.freeze({...profile,hills:Object.freeze([...profile.hills,...extra].sort((a,b)=>a[0]-b[0])),flightHills:Object.freeze(extra)})];
}));
export function terrainProfile(id='road',flight=false){return (flight?flightProfiles[id]:profiles[id])||(flight?flightProfiles.road:profiles.road);}
// Keep newly generated fixed events away from the added crests and landing zones.
export function flightZone(profile,d,margin=55){return !!profile.flightHills?.some(([c,w])=>d>=c-w-margin&&d<=c+w+margin);}
export const GRAVITY=19;
export const TERRAIN_GRAVITY=25; // tuned arcade gravity, not a rigid-body simulator
export function elevation(d,profile=terrainProfile()){
 let y=profile.base*(4*Math.sin(d/105)+2*Math.sin(d/49));
 for(const [c,w,a] of profile.hills){const u=(d-c)/w;if(Math.abs(u)<1)y+=a*(1-u*u)**3;}
 return y;
}
export function grade(d,profile=terrainProfile()){
 let g=profile.base*(4/105*Math.cos(d/105)+2/49*Math.cos(d/49));
 for(const [c,w,a] of profile.hills){const u=(d-c)/w;if(Math.abs(u)<1)g-=6*a*u*(1-u*u)**2/w;}
 return g;
}
export function curvature(d,profile=terrainProfile()){
 let g=profile.base*(-4/105**2*Math.sin(d/105)-2/49**2*Math.sin(d/49));
 for(const [c,w,a] of profile.hills){const u=(d-c)/w;if(Math.abs(u)<1)g-=6*a*(1-u*u)*(1-5*u*u)/(w*w);}
 return g;
}
// vy is world-space vertical velocity after lift-off. Manual jumps start with relative impulse.
export function airborneStep(d0,d1,y,vy,dt,g=GRAVITY,allowNatural=true,profile=terrainProfile(),surface=null){
 if(dt<=0)return {y,vy,landing:0,launched:false};
 const speed=(d1-d0)/dt,dy=surface?surface.dy:elevation(d1,profile)-elevation(d0,profile),tangent=surface?surface.tangent:grade(d0,profile)*speed;
 let launched=false;
 if(y===0&&vy===0){
  g=g===GRAVITY?TERRAIN_GRAVITY:g;
  if(!allowNatural||speed<35||Math.abs(surface?surface.grade:grade(d0,profile))>.065||(surface?surface.curvature:curvature(d0,profile))*speed*speed>=-g*1.08)return {y:0,vy:0,landing:0,launched:false};
  vy=tangent;launched=true;
 }else if(y===0&&vy>0){vy+=tangent;}
 const next=y+vy*dt-.5*g*dt*dt-dy,nextVy=vy-g*dt;
 if(next<=0)return {y:0,vy:0,landing:launched?0:Math.max(0,(surface?surface.endTangent:grade(d1,profile)*speed)-nextVy),launched:false};
 return {y:next,vy:nextVy,landing:0,launched};
}
export function gradePercent(d,profile=terrainProfile()){return Math.round(grade(d,profile)*100);}
