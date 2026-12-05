
import * as THREE from 'three';
import {careerEvents,careerRewards,careerSummary,careerUnlocked,careerPaintAllowed,completeCareer} from './career.js';
import {racePads,padState,padNear,padStep,speedIntensity,speedFeedback,nearPass,steeringStep,steeringGain,soloDistanceFor,finishReward,strikeReach,attackRecovery,windupStep,worldStations,stationHint,stationStep,touchSteering,touchFeedback,cleanOvertake,speedRun,syncSpeedRun,recordSpeedRun,speedMoment,combatStyle,combatMotion,combatMoment,planRoadEvent,roadEventWarning,roadEventDue,dangerAlert,dangerCue} from './drive-feel.js';
let racePulse=null;let passStates=new WeakMap(),speedPassed=new WeakSet(),speedStats=speedRun(),lastNearPass=-Infinity,soloDistance=6000,steerResponse=0,nextEnemyStrike=0;
import {localQA,publicEngineEligible,createEngineAccess} from './engine-access.js';
const qaMode=localQA(location);
let qaStepping=false;
let babylonExperiment=null,babylonPending=null,engineAccess=null;
let careerActive=null,careerRestore=null;
import {readSettings,writeSettings,cleanSave,cleanHistory,cleanGhosts,padSample,padNeutral,padEdges,neutralPad} from './quality.js';
let retained={};try{retained=readSettings(localStorage);}catch{}
let padInput=neutralPad(),padArmed=false,padIndex=null,contextUnavailable=false;
function retain(patch){if(qaMode)return;try{writeSettings(localStorage,patch);}catch{}}
import {createSoundtrack,soundtrackState,audioDefaults} from './soundtrack.js';
import {createMountVoice,organicMount} from './mount-voice.js';
import {secretState,secretBegin,secretLeave,secretOnline,secretCommand} from './secret-mode.js';
import {nearbyVoices,engineEvent,sampleActor,replayAt,playbackTime,cockpitReadout,finishCameraOffset,preferredReplayIndex,windMix} from './immersion.js';
import {createReplay3D} from './replay3d.js';
import {survivalStep,modeRules,views,viewNames,nextView,cameraPreset,paintColors,rimColors,flameColors,cosmeticOptions,achievements,cleanProgress,completeProgress,flameRewards,flameAllowed,glorySummary,gloryDay} from './session.js';
let rules=modeRules('item'),cameraMode='chase';
import {tactics,planRival,cornerTarget,rivalTarget,rivalIntent,resetRivalBoost,rivalSkill,rivalRaceStyle,rivalPace,rivalDriveStep,resetRacePulse,racePulseStep,racePulseText,racePulseSummary,finishWindow,countdownStep,raceKey,ghostFrame,validGhost,ghostAt,updateBest,GHOST_STEP,GHOST_MAX,engineMix,lootWinner,lootWindow,lootPlan,lootCredit} from './racecraft.js';
let countdown=0,countdownAt=null,ghostKey='',ghostRecords={},ghostTrace=[],ghostPrevious=null,ghostNext=0,ghostNew=false;
try{const data=JSON.parse(localStorage.getItem('rf11ghosts')||'{}');ghostRecords=cleanGhosts(data);}catch{}
import {elevation as terrainElevation,grade as terrainGrade,curvature as terrainCurvature,airborneStep as terrainFlight,gradePercent as terrainPercent,terrainProfile,flightZone,TERRAIN_GRAVITY} from './terrain.js';
import {lateralLift,lateralSamples,crossBreaks,roadCenter,curveFeedback as curveFeedbackRaw,bank as bankRaw,roadTurn as roadTurnRaw} from './roadshape.js';
import {landmarkAt as landmarkAtRaw,landmarkAhead as landmarkAheadRaw,landmarkSurface,tireMix} from './landmarks.js';
import {crossingAt as crossingAtRaw,crossingAhead as crossingAheadRaw,gapUnsafe as gapUnsafeRaw,gapContact as gapContactRaw,crossingLane,moveToCrossingLane,GAP_HALF,GAP_DEPTH} from './crossings.js';
import {LAP_LENGTH,MIN_BOOST_NITRO,nitroStep,lapDistance,loopSample,lapProgress,obstacleLane} from './online-race.js';
import {createGroundFX,groundEffect,createContactShadow} from './groundfx.js';
import {climateState,climatePlan,sharedClimate,advanceClimate,nextPhase,weatherBudget,particlePosition,cameraMotion,windBend ,decorativeQuality} from './climate.js';
import {createAtmosphere,createWorldLife,createWorldWonders} from './atmosphere.js';
import {COASTAL_LIGHT,COASTAL_SURFACE,VEHICLE_FINISH,coastalGrade,JUNGLE_LIGHT,JUNGLE_SURFACE,jungleGrade,CYBER_LIGHT,CYBER_SURFACE,cyberGrade,cinematicLightProfile,contactShadowShape,contactRoadVertex,contactShadowAllowed,cinematicFXProfile,wetFilmRoughness,cinematicJetScale,nextGenGrade} from './visual-style.js';
import {sceneryData,roadDetailData,coastalRoadData,coastalTunnelData,sceneryThemes,jungleForestData,jungleTrackData,cyberTrackData,fineSceneryWanted,fineSceneryData} from './scenery.js';
import {suspensionState,suspensionStep,suspensionPose} from './suspension.js';
let raceTerrain=terrainProfile('rift');
let onlineRace=null,onlineRestore=null,onlineBack=false;
const secretRun=secretState();
const trackDistance=d=>onlineRace?lapDistance(d):d;
const landmarkAt=(id,d)=>landmarkAtRaw(id,trackDistance(d));
const landmarkAhead=(id,d)=>landmarkAheadRaw(id,trackDistance(d));
const absoluteCrossing=(sample,id,d)=>{
 const local=trackDistance(d),gap=sample(id,local),offset=d-local;
 return gap&&offset?{...gap,start:gap.start+offset,end:gap.end+offset}:gap;
};
const crossingAt=(id,d)=>absoluteCrossing(crossingAtRaw,id,d);
const crossingAhead=(id,d)=>absoluteCrossing(crossingAheadRaw,id,d);
const gapUnsafe=(id,d,x,margin)=>gapUnsafeRaw(id,trackDistance(d),x,margin);
const gapContact=(id,d0,x0,y0,d1,x1,y1)=>{
 const local=trackDistance(d0),offset=d0-local;
 const hit=gapContactRaw(id,local,x0,y0,d1-offset,x1,y1);
 return hit&&offset?{...hit,d:hit.d+offset}:hit;
};
const roadTurnForAI=d=>roadTurnRaw(d,raceTerrain.id);
const bank=d=>onlineRace?loopSample(d,n=>bankRaw(n,raceTerrain.id)):bankRaw(d,raceTerrain.id);
const curveFeedback=(d,v,surface,wet)=>curveFeedbackRaw(trackDistance(d),v,surface,wet||(surface==='main'&&landmarkAt(raceTerrain.id,d)?.kind==='ford'),raceTerrain.id);
const baseElevation=(d,x)=>terrainElevation(d,raceTerrain)+lateralLift(raceTerrain.id,d,x);
const elevation=(d,x=0)=>onlineRace?loopSample(d,n=>baseElevation(n,x)):baseElevation(d,x);
const grade=(d,x=0)=>onlineRace?(elevation(d+.25,x)-elevation(d-.25,x))/.5:terrainGrade(d,raceTerrain)+(lateralLift(raceTerrain.id,d+.25,x)-lateralLift(raceTerrain.id,d-.25,x))/.5;
const curvature=(d,x=0)=>onlineRace?(elevation(d+.25,x)-2*elevation(d,x)+elevation(d-.25,x))/.0625:terrainCurvature(d,raceTerrain)+(lateralLift(raceTerrain.id,d+.25,x)-2*lateralLift(raceTerrain.id,d,x)+lateralLift(raceTerrain.id,d-.25,x))/.0625;
const gradePercent=(d,x=0)=>Math.round(grade(d,x)*100);
const airborneStep=(d0,d1,y,vy,dt,g,allow,x0=0,x1=x0)=>{const v=dt>0?(d1-d0)/dt:0;return terrainFlight(d0,d1,y,vy,dt,g,allow,raceTerrain,{dy:elevation(d1,x1)-elevation(d0,x0),tangent:grade(d0,x0)*v,endTangent:grade(d1,x1)*v,grade:grade(d0,x0),curvature:curvature(d0,x0)});};
const relativeAltitude=(r,air=0)=>height(player.d,player.x)+jumpY-height(r.d,r.x)-air;
import {renderProfile,createFramePacer,adaptiveState,adaptiveStep,clarityBudget,rivalDetailTier,lightingBudget,scaledBloomSize,shadowRefresh,pointLightSelection,cpuWorkBudget,presentationDue,createWarmupQueue,performanceHint,frameStepPlan,chunkPlan,drainChunks,performanceWindow,summarizeTiming,summarizeFrames,createGpuTimer,createResourceTrend} from './performance.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {surfacePack,surface,costumeDetail,bikeDetail,makeEffects,createSky,dinosaurModel,finishMaterial,setMaterialDetail,materialFinishAudit,setNextGenMaterialDetail,nextGenMaterialAudit} from './art.js';
import {makeVehicleRig,resetVehicleRig,animateVehicleRig,seatArm,vehicleRigAudit,makeCreativeMount,stepMountSpirit,mountSpiritAudit,createMountIdleRig,stepMountIdle,mountIdleAudit,makeSimpleRivalMount,stepMountStride,stepMountFlight,makeModelSculpt,collectNextGen,setNextGen,nextGenMeshAudit} from './vehicleart.js';
import {jetPulse,mountProfiles,mountProfile,mountCategories,mountCategory,pedalPose,bananaBite,riderShowPose,recoveryApproach,recoveryGait,creativeMountMotion,mountAudioMix,mountBoostVoice,mountIdleLine,mountGreeting,mountGreetingAllowed,garageTap,mountGrip,mountCameraFrame,garageFitDistance,garagePixelRatio,rivalMountGrid,rivalMountNear,mountBalance,mountNitroStep,mountStatLine,mountCatalog,mountTierNames,mountOwned,mountUsable,mountPurchase,completeMounts,mountClaim,mountAccess,modelSculptEnabled,nextGenTier,nextGenFit} from './vehiclefx.js';
import {branchAt as branchAtRaw,roadBounds as roadBoundsRaw,roadSurface as roadSurfaceRaw,branchChoice as branchChoiceRaw,constrainRoute as constrainRouteRaw,surfaceSpeed,branchRange as branchRangeRaw,rescueLanes as rescueLanesRaw,nextBranch as nextBranchRaw,BRANCH_HALF} from './routes.js';
const branchAt=(_m,d)=>branchAtRaw(raceTerrain.id,trackDistance(d)),roadBounds=(_m,d)=>roadBoundsRaw(raceTerrain.id,trackDistance(d)),roadSurface=(m,d,x)=>landmarkSurface(raceTerrain.id,trackDistance(d),roadSurfaceRaw(m,trackDistance(d),x,raceTerrain.id)),branchChoice=(_m,d,i,x)=>branchChoiceRaw(raceTerrain.id,trackDistance(d),i,x),constrainRoute=(_m,d,x)=>constrainRouteRaw(raceTerrain.id,trackDistance(d),x),branchRange=(_m,a,b)=>branchRangeRaw(raceTerrain.id,trackDistance(a),trackDistance(a)+b-a),rescueLanes=(_m,d,x)=>rescueLanesRaw(raceTerrain.id,trackDistance(d),x),nextBranch=(_m,d)=>nextBranchRaw(raceTerrain.id,trackDistance(d));
const $=id=>document.getElementById(id), scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(68,roadViewport.width/roadViewport.height,.1,1200), renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(roadViewport.width,roadViewport.height);renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;document.body.prepend(renderer.domElement);const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));const bloom=new UnrealBloomPass(new THREE.Vector2(roadViewport.width,roadViewport.height),.65,.45,.85);// Composer still renders the scene at full requested resolution. Only the bloom
// mip chain gets smaller; the original Three.js pass owns and resizes its targets.
let bloomScale=roadViewport.mobile?.65:.75,bloomInput=[0,0],bloomSize=[0,0];
const setBloomSize=bloom.setSize.bind(bloom);
bloom.setSize=(w,h)=>{bloomInput=[w,h];const size=scaledBloomSize(w,h,bloomScale);if(size[0]!==bloomSize[0]||size[1]!==bloomSize[1]){setBloomSize(...size);bloomSize=size;}};
composer.addPass(bloom);composer.addPass(new OutputPass());
// One optional five-tap LDR pass, after tone mapping/output conversion.
// Edge-oriented smoothing and bounded local contrast; no temporal history or upscaler.
const clarityPass=new ShaderPass({
 uniforms:{tDiffuse:{value:null},texel:{value:new THREE.Vector2(1,1)},edge:{value:0},strength:{value:0}},
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
 fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 texel;uniform float edge;uniform float strength;varying vec2 vUv;
 float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
 void main(){vec4 c=texture2D(tDiffuse,vUv);vec3 n=texture2D(tDiffuse,vUv+vec2(0.,texel.y)).rgb;
 vec3 s=texture2D(tDiffuse,vUv-vec2(0.,texel.y)).rgb;vec3 e=texture2D(tDiffuse,vUv+vec2(texel.x,0.)).rgb;
 vec3 w=texture2D(tDiffuse,vUv-vec2(texel.x,0.)).rgb;
 float lc=lum(c.rgb),ln=lum(n),ls=lum(s),le=lum(e),lw=lum(w);
 float lo=min(lc,min(min(ln,ls),min(le,lw))),hi=max(lc,max(max(ln,ls),max(le,lw)));
 float contrast=hi-lo;float gx=abs(le-lw),gy=abs(ln-ls);
 vec3 across=gx>gy?(e+w)*.5:(n+s)*.5;
 float blend=edge*.30*smoothstep(max(.035,hi*.10),max(.095,hi*.28),contrast);
 vec3 soft=mix(c.rgb,across,blend);
 vec3 detail=clamp(c.rgb-(n+s+e+w)*.25,vec3(-.12),vec3(.12));
 vec3 result=clamp(soft+detail*strength*(1.-blend),0.,1.);
 gl_FragColor=vec4(result,c.a);}`
});clarityPass.enabled=false;composer.addPass(clarityPass);
const gl=renderer.getContext(),maxRenderDimension=Math.min(renderer.capabilities.maxTextureSize,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)||renderer.capabilities.maxTextureSize);
scene.background=new THREE.Color(0xe0a88d);scene.fog=new THREE.FogExp2(0xd6aa99,.0025);const hemi=new THREE.HemisphereLight(0xb8d9ff,0x79634c,2);scene.add(hemi);const sun=new THREE.DirectionalLight(0xffd4a0,3);sun.position.set(-35,65,20);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-45,right:45,top:55,bottom:-55,near:1,far:180});scene.add(sun,sun.target);sun.shadow.normalBias=.035;sun.shadow.bias=-.00015;const sceneRim=new THREE.DirectionalLight(0xc1deff,0);sceneRim.visible=false;sceneRim.castShadow=false;scene.add(sceneRim,sceneRim.target);let contactShadow=null;const visualPack=surfacePack(renderer,scene),updateSky=createSky(scene);
const mats={rubber:new THREE.MeshStandardMaterial(VEHICLE_FINISH.rubber),metal:new THREE.MeshStandardMaterial(VEHICLE_FINISH.metal),black:new THREE.MeshStandardMaterial(VEHICLE_FINISH.fabric),glass:new THREE.MeshStandardMaterial(VEHICLE_FINISH.glass),skin:new THREE.MeshStandardMaterial({color:0xd5a27a}),red:new THREE.MeshStandardMaterial({color:0xff1420,emissive:0xff0610,emissiveIntensity:1.4}),white:new THREE.MeshStandardMaterial({color:0xfff2ce,emissive:0xffdf91,emissiveIntensity:1})};
function mesh(g,m,p,x=0,y=0,z=0){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o}const box=(p,m,x,y,z,a,b,c)=>mesh(new THREE.BoxGeometry(a,b,c),m,p,x,y,z);const ball=(p,m,x,y,z,a,b=a,c=a)=>{let o=mesh(new THREE.SphereGeometry(1,20,12),m,p,x,y,z);o.scale.set(a,b,c);return o};function rod(p,m,a,b,r){a=new THREE.Vector3(...a);b=new THREE.Vector3(...b);let d=b.clone().sub(a),o=mesh(new THREE.CylinderGeometry(r,r,d.length(),12),m,p);o.position.copy(a.add(b).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o}
// Fixed-size, app-lifetime geometry cache for the 20 standard rival bikes only.
const rivalGeometry=new Map();
function rivalPrimitive(id,make){if(!rivalGeometry.has(id))rivalGeometry.set(id,make());return rivalGeometry.get(id);}
function rivalInstances(parent,kind,material,count,write){
 const geometry=kind==='spokes'?rivalPrimitive(kind,()=>new THREE.CylinderGeometry(.018,.018,.24,12)):rivalPrimitive(kind,()=>new THREE.BoxGeometry(.07,.018,.38));
 const o=new THREE.InstancedMesh(geometry,material,count),dummy=new THREE.Object3D();
 o.name='rivalDetail:'+kind;o.castShadow=true;o.receiveShadow=true;
 for(let i=0;i<count;i++){write(dummy,i);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix);}
 o.instanceMatrix.needsUpdate=true;o.computeBoundingBox();o.computeBoundingSphere();parent.add(o);return o;
}
// Five model pairs, each owned by at most one rival per solo race. Reparent on
// reset; never clone, allocate or dispose a mount inside the frame loop.
const funRivalPool=new Map();
function clearFunRivals(){
 for(const r of rivals){const f=r.funMount;if(!f)continue;
  r.body.remove(f.full.root,f.simple);r.funMount=null;
  r.bikeShell.forEach(o=>o.visible=true);r.wheels.forEach(o=>o.visible=true);r.detailTier=-1;updateRivalDetail(r,0,'high',true);
 }
}
function assignFunRivals(){
 if(onlineRace||!rules.rivals)return;
 rivalMountGrid().forEach((id,i)=>{if(!id)return;const r=rivals[i];let f=funRivalPool.get(id);
  if(!f){const full=makeCreativeMount(id,new THREE.MeshStandardMaterial({color:0xff9b42,roughness:.46}),false),simple=makeSimpleRivalMount(id);
   full.root.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});
   let fullMeshes=0,simpleMeshes=0;full.root.traverse(o=>{if(o.isMesh)fullMeshes++;});simple.traverse(o=>{if(o.isMesh)simpleMeshes++;});
   f={id,profile:mountProfile(id),full,simple,fullMeshes,simpleMeshes,near:false,time:0};funRivalPool.set(id,f);}
  f.near=false;f.time=0;f.full.root.visible=false;f.simple.visible=true;
  r.funMount=f;r.body.add(f.full.root,f.simple);r.bikeShell.forEach(o=>o.visible=false);r.wheels.forEach(o=>o.visible=false);updateRivalDetail(r,0,'high');
  animateFunMount(f,creativeMountMotion(id,0,0,false,true),0,0,true);
 });
}
function updateFunRivalLOD(quality=renderSettings.q,probe=null){
 const active=rivals.filter(r=>r.funMount);
 const near=rivalMountNear(active.map(r=>({visible:r.root.visible,near:r.funMount.near,distance:probe??Math.hypot(r.d-player.d,r.x-player.x)})),quality);
 active.forEach((r,i)=>{const f=r.funMount,was=f.near;f.near=near.includes(i);f.full.root.visible=f.near;f.simple.visible=!f.near;if(f.near&&!was)animateFunMount(f,creativeMountMotion(f.id,f.time,r.v,!!(r.aiBoost||r.itemBoost),!!(r.down||r.crash),reducedSpeedMotion.matches),0,r.v,!!(r.down||r.crash||reducedSpeedMotion.matches));});
}
function poseFunRival(r,dt,boost=false){
 const f=r.funMount;if(!f)return;const p=f.profile,m=f.full;
 f.time=(f.time+Math.max(0,dt))%600;
 const motion=creativeMountMotion(f.id,f.time,r.v,boost,!!(r.down||r.crash),reducedSpeedMotion.matches);
 m.root.position.y=f.simple.position.y=motion.bob;
 // Never alter the existing bike physics profile or collision dimensions.
 r.visualRig.parts[0].visible=false;
 if(!r.down&&!r.crash&&r.rider.parent===r.body){
  r.rider.position.y=p.lift+motion.bob;
  if(p.posture==='standing'&&!r.runLegs?.some(x=>x.g.visible))walkPose(r,true,{hip:[.06,-.06],knee:[-.12,-.12],arm:[-.72,-.72]});
  r.arms.forEach((a,i)=>{if(!(r.attack>0&&!r.kicking&&r.side===(i?1:-1))){const grip=mountGrip(p.id,i?1:-1,p.lift);if(grip)seatArm(r.visualRig,i,false,grip);}});
 }
 if(f.near)animateFunMount(f,motion,dt,r.v,!!(r.down||r.crash||reducedSpeedMotion.matches));
}
function animateFunMount(f,motion,dt,speed,still){const m=f.full;
 m.root.position.y=f.simple.position.y=motion.bob;
 m.wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*motion.wing);m.tails.forEach(o=>o.rotation.y=motion.tail);m.engines.forEach(o=>o.scale.z=o.userData.restZ*motion.engine);
 m.rollers.forEach(o=>{o.rotation.x=still?0:(o.rotation.x-speed*dt/.15)%(Math.PI*2);});
 stepMountStride(m,f.id,speed,dt,false,still,motion.bob);stepMountFlight(m,f.id,f.time,false,still);
}
function funRivalAudit(){return {cached:funRivalPool.size,rows:rivals.filter(r=>r.funMount).map(r=>({id:r.funMount.id,near:r.funMount.near,visible:r.root.visible,full:r.funMount.full.root.visible,simple:r.funMount.simple.visible,fullMeshes:r.funMount.fullMeshes,simpleMeshes:r.funMount.simpleMeshes,shell:r.bikeShell.some(o=>o.visible),wheels:r.wheels.some(o=>o.visible),riderAttached:r.rider.parent===r.body,standing:!!r.runLegs?.some(x=>x.g.visible),riderY:r.rider.position.y,lift:r.funMount.profile.lift,uuid:r.funMount.full.root.uuid,simpleUuid:r.funMount.simple.uuid,detailHidden:r.detailFine.every(o=>!o.visible)&&r.detailTrim.every(o=>!o.visible),finite:[r.rider.position.y,r.funMount.full.root.position.y,...r.funMount.full.rollers.map(o=>o.rotation.x)].every(Number.isFinite)}))};}
function updateRivalDetail(r,distance,quality,action=false){
 if(r.funMount){r.detailTier=2;for(const o of r.detailFine)o.visible=false;for(const o of r.detailTrim)o.visible=false;return;}
 const tier=rivalDetailTier(r.detailTier,distance,quality,action);
 if(r.detailTier===tier)return;
 r.detailTier=tier;
 for(const o of r.detailFine)o.visible=tier===0;
 for(const o of r.detailTrim)o.visible=tier<2;
}
function rivalRenderAudit(){
 const unique=new Set();let instances=0,representedParts=0,visibleFine=0,visibleTrim=0;
 for(const r of rivals){for(const o of r.detailFine){if(o.isInstancedMesh){instances++;representedParts+=o.count;unique.add(o.geometry);}if(o.visible)visibleFine++;}for(const o of r.detailTrim)if(o.visible)visibleTrim++;}
 return {actors:rivals.length,sharedPrimitiveGeometries:rivalGeometry.size,instanceMeshes:instances,representedParts,uniqueInstanceGeometries:unique.size,avoidedFineMeshSubmissions:representedParts-instances,visibleFine,visibleTrim,tiers:[0,1,2].map(t=>rivals.filter(r=>r.root.visible&&r.detailTier===t).length)};
}
function bike(color,hero=false){const ng=(o,family,shape)=>{if(hero)o.userData.nextGenShape={family,shape};return o;};let root=new THREE.Group(), body=new THREE.Group();root.add(body);scene.add(root);let paint=new THREE.MeshPhysicalMaterial({color,...VEHICLE_FINISH.paint});finishMaterial(paint,'paint');let wheels=[], riderLegs=[],detailFine=[],detailTrim=[];const rimMaterial=hero?mats.metal.clone():mats.metal;if(hero)finishMaterial(rimMaterial,'metal');const tail=mats.red.clone(),front=mats.white.clone();for(let z of [-.91,.91]){let w=new THREE.Group();w.position.set(0,.43,z);body.add(w);let t=mesh(hero?new THREE.TorusGeometry(.34,.105,12,28):rivalPrimitive('tire',()=>new THREE.TorusGeometry(.34,.105,12,28)),mats.rubber,w);t.rotation.y=Math.PI/2;let rim=mesh(hero?new THREE.CylinderGeometry(.265,.265,.17,24):rivalPrimitive('rim',()=>new THREE.CylinderGeometry(.265,.265,.17,24)),rimMaterial,w);rim.rotation.z=Math.PI/2;if(hero){for(let i=0;i<8;i++){let a=i*Math.PI/4;rod(w,mats.black,[-.10,0,0],[-.10,Math.cos(a)*.24,Math.sin(a)*.24],.018)}}else detailFine.push(rivalInstances(w,'spokes',mats.black,8,(o,i)=>{const a=i*Math.PI/4;o.position.set(-.10,Math.cos(a)*.12,Math.sin(a)*.12);o.rotation.set(a,0,0);}));wheels.push(w)}ng(box(body,mats.black,0,.75,.15,.46,.40,.65),'sport','engine');ng(ball(body,paint,0,1,-.13,.36,.30,.55),'sport','tank');ng(ball(body,paint,0,.91,.69,.29,.16,.44),'sport','tailFairing');ng(box(body,mats.black,0,1.09,.54,.40,.13,.56),'sport','seat');ng(ball(body,paint,0,.96,-.75,.36,.27,.37),'sport','fairing');box(body,front,0,.99,-1.05,.34,.12,.06);box(body,tail,0,.99,1.03,.31,.11,.06);for(let s of [-1,1]){rod(body,mats.metal,[s*.22,.43,-.91],[s*.22,1.29,-.56],.045);rod(body,mats.metal,[s*.25,.56,.15],[s*.28,.62,1.06],.075);rod(body,mats.metal,[s*.43,1.26,-.54],[0,1.24,-.55],.035);riderLegs.push(rod(body,mats.black,[s*.17,1.23,.43],[s*.30,.86,-.02],.115));riderLegs.push(rod(body,mats.black,[s*.30,.86,-.02],[s*.31,.72,.52],.10));riderLegs.push(ng(ball(body,mats.black,s*.31,.69,.53,.12,.10,.20),'rider','boot'))}let rider=new THREE.Group();body.add(rider);riderLegs.forEach(o=>rider.add(o));const upper=new THREE.Group();rider.add(upper);let torso=ng(ball(upper,mats.black,0,1.49,.27,.31,.43,.23),'rider','jacket');torso.rotation.x=-.45;ng(ball(upper,paint,0,1.54,.43,.26,.27,.10),'rider','backpad');let helmet=ball(upper,mats.black,0,1.98,.04,.25,.28,.26);helmet.visible=false;ball(upper,mats.glass,0,2.01,-.155,.22,.115,.09).visible=false;let arms=[];let kickLeg=new THREE.Group();kickLeg.position.set(0,1.05,.15);rider.add(kickLeg);rod(kickLeg,mats.black,[0,0,0],[.32,-.35,.10],.105);rod(kickLeg,mats.black,[.32,-.35,.10],[.3,-.62,-.1],.09);kickLeg.visible=false;for(let s of [-1,1]){let arm=new THREE.Group();arm.position.set(s*.27,1.70,.22);rider.add(arm);rod(arm,mats.black,[0,0,0],[s*.11,-.23,-.26],.105);rod(arm,mats.black,[s*.11,-.23,-.26],[s*.13,-.42,-.77],.085);ball(arm,mats.black,s*.13,-.42,-.77,.11);let weapon=new THREE.Group();weapon.position.set(s*.13,-.42,-.77);arm.add(weapon);let club=new THREE.Group();weapon.add(club);rod(club,new THREE.MeshStandardMaterial({color:0x9b6330,roughness:.65}),[0,-.09,0],[0,.72,0],.075);rod(club,mats.black,[0,-.12,0],[0,.13,0],.08);let chain=new THREE.Group();weapon.add(chain);for(let j=0;j<9;j++){let link=mesh(new THREE.TorusGeometry(.069,.018,8,14),mats.metal,chain,s*j*.095,-j*j*.004,0);link.rotation.y=j%2*Math.PI/2}arms.push({arm,club,chain})}if(!hero)detailFine.push(rivalInstances(body,'fins',mats.metal,12,(o,i)=>o.position.set(i<6?-.24:.24,.62+(i%6)*.045,.12)));for(let side of [-1,1]){if(hero)for(let j=0;j<6;j++)box(body,mats.metal,side*.24,.62+j*.045,.12,.07,.018,.38);rod(body,mats.metal,[side*.22,.45,.91],[side*.28,.91,.48],.045);mesh(new THREE.TorusGeometry(.065,.015,8,20),mats.metal,body,side*.28,.62,1.07);ball(body,mats.black,side*.28,.62,1.075,.052,.052,.015);ng(box(upper,paint,side*.25,1.69,.25,.12,.20,.18),'rider','shoulder');}const wheelBase=wheels.map(w=>new Set(w.children));bikeDetail(body,wheels,paint,{...mats,red:tail},hero);if(!hero)wheels.forEach((w,i)=>{for(const o of w.children)if(!wheelBase[i].has(o)){o.name='rivalDetail:trim';detailTrim.push(o);}});const visualRig=makeVehicleRig(body,wheels,upper,arms,tail,front,hero);return {root,body,rider,upper,visualRig,paint,rimMaterial,wheels,arms,helmet,kickLeg,riderLegs,detailFine,detailTrim,detailTier:0,bikeShell:body.children.filter(o=>o!==rider&&!wheels.includes(o)),attack:0,side:1,x:0,d:0,v:0,stagger:0,down:0,weapon:0}}
// Outfit/vehicle setup runs before the renderer budget is finalized.
let nextGenPlayer=[],nextGenPreview=[],nextGenClassic=true,visualBudget=null;
const groundFX=createGroundFX(scene),atmosphere=createAtmosphere(scene),worldLife=createWorldLife(scene),worldWonders=createWorldWonders(scene);
let climate=climateState(),cameraFX={lift:0,roll:0,bump:0};const skyTint=new THREE.Color();
const player=bike(0xe93a26,true), rivals=Array.from({length:20},(_,i)=>bike([0x36a7ed,0xf5cc30,0x81ce54,0x9a64e8][i%4]));const roadMat=new THREE.MeshStandardMaterial({color:0x343943,roughness:.88}),grass=new THREE.MeshStandardMaterial({color:0x556b43}),sand=new THREE.MeshStandardMaterial({color:0xb5a17c}),line=new THREE.MeshStandardMaterial({color:0xeee4d3}),yellow=new THREE.MeshStandardMaterial({color:0xf6b743}),rail=new THREE.MeshStandardMaterial({color:COASTAL_SURFACE.rail,metalness:.55,roughness:.48}),water=new THREE.MeshStandardMaterial({color:0x2f7488,metalness:.55,roughness:.23});
// Twin exhaust afterburners, attached to the bike body so they follow lean and steering.
const boostFX=new THREE.Group();boostFX.name='mountRaceBoost';player.body.add(boostFX);boostFX.visible=false;
const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=128;
const gc=glowCanvas.getContext('2d'),gg=gc.createRadialGradient(64,64,0,64,64,64);
gg.addColorStop(0,'rgba(235,255,255,1)');gg.addColorStop(.18,'rgba(80,210,255,.8)');gg.addColorStop(.45,'rgba(35,100,255,.32)');gg.addColorStop(1,'rgba(0,40,255,0)');gc.fillStyle=gg;gc.fillRect(0,0,128,128);
const glowTex=new THREE.CanvasTexture(glowCanvas), jets=[];
for(const side of [-1,1]){const jet=new THREE.Group();jet.position.set(side*.28,.62,1.08);boostFX.add(jet);
for(const [radius,length,color,opacity] of [[.19,1.3,0x245dff,.48],[.12,.94,0x29dfff,.85],[.065,.53,0xfff6c9,1]]){const g=new THREE.ConeGeometry(radius,length,16);g.rotateX(Math.PI/2);g.translate(0,0,length/2);const m=new THREE.MeshBasicMaterial({color,transparent:true,opacity,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false});jet.add(new THREE.Mesh(g,m));}
const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));glow.position.z=.26;glow.scale.set(.85,.85,1);jet.add(glow);jets.push(jet);}
const boostLight=new THREE.PointLight(0x338dff,0,5,2);boostLight.position.set(0,.63,1.55);boostLight.visible=false;boostFX.add(boostLight);
let boostActive=false,boostBlocked=false;
const center=d=>onlineRace?loopSample(d,n=>roadCenter(n,raceTerrain.id)):roadCenter(d,raceTerrain.id), height=elevation, slope=d=>(center(d+1)-center(d-1))/2;const pos=(d,x=0,y=0)=>new THREE.Vector3(center(d)+x,height(d,x)+y,-d);const setPosition=(out,d,x=0,y=0)=>out.set(center(d)+x,height(d,x)+y,-d);let world=new THREE.Group();scene.add(world);const STEP=10,segments=[];let COUNT=100,renderSettings=renderProfile("high",false,devicePixelRatio),lastMap=-Infinity,previewAccum=0;const renderPacer=createFramePacer();function strip(p,mat,a,b,d){let g=new THREE.BufferGeometry(),verts=[],uv=[],idx=[],xs=lateralSamples(a,b),n=xs.length;for(let i=0;i<=4;i++){let z=d+STEP*i/4;for(const x of xs){const v=pos(z,x);verts.push(v.x,v.y,v.z);uv.push(x/4,z/4);}if(i<4)for(let j=0;j<n-1;j++){let k=i*n+j;idx.push(k,k+1,k+n,k+1,k+n+1,k+n);}}g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();let o=mesh(g,mat,p);o.castShadow=false;o.userData.groundStrip=true;if(a===-7&&b===7&&(mat===roadMat||mat===jungleRoad))o.userData.nativeRoadStart=d;return o}function seeded(n){let a=Math.sin(n*127.1+311.7)*43758.5453;return a-Math.floor(a)}const bark=new THREE.MeshStandardMaterial({color:0x66503c}),leaf=new THREE.MeshStandardMaterial({color:0x254b35});function markWind(chunk,o,seed){(chunk.userData.wind??=[]).push({o,seed,z:o.rotation.z,x:o.rotation.x});}
function tree(p,x,y,z,s){const chunk=p,treeGroup=new THREE.Group();p.add(treeGroup);p=treeGroup;rod(p,bark,[x,y,z],[x,y+s*2,z],s*.10);for(let j=0;j<3;j++){const o=mesh(new THREE.ConeGeometry(s*(.75-j*.16),s*1.5,7),leaf,p,x,y+s*(1.4+j*.55),z);markWind(chunk,o,z*.13+j*.45);}}
let base=-999; const chunks=new Map();let chunkQueue=[],chunkDrained=false;let workBudget=cpuWorkBudget(),cpuMean=0,lastHud=-Infinity,lastLabels=-Infinity,lastScenery=-Infinity,lastHudState='',lastLabelState='';const warmup=createWarmupQueue();
const perfStats={steps:0,droppedSeconds:0,simulationMs:0,visualMs:0,submitMs:0,chunkMs:0,chunkBuilds:0,batchedMeshes:0};
function batchStatic(parent,eligible){const groups=new Map();for(const o of parent.children){if(!o.isMesh||o.isInstancedMesh||!eligible(o)||Array.isArray(o.material)||o.material.transparent||o.geometry.drawRange.start!==0||o.geometry.drawRange.count!==Infinity||Object.keys(o.geometry.morphAttributes).length)continue;const attrs=Object.entries(o.geometry.attributes).map(([k,a])=>k+':'+a.itemSize+':'+a.normalized+':'+a.array.constructor.name).sort().join('|');const key=[o.material.uuid,attrs,!!o.geometry.index,o.castShadow,o.receiveShadow,o.renderOrder,o.visible,o.layers.mask,o.frustumCulled].join('/');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);}for(const list of groups.values()){if(list.length<2)continue;const gs=list.map(o=>{o.updateMatrix();return o.geometry.clone().applyMatrix4(o.matrix);});let g;try{g=mergeGeometries(gs,false);}catch{g=null;}finally{gs.forEach(x=>x.dispose());}if(!g)continue;const first=list[0],merged=new THREE.Mesh(g,first.material);merged.castShadow=first.castShadow;merged.receiveShadow=first.receiveShadow;merged.renderOrder=first.renderOrder;merged.visible=first.visible;merged.layers.mask=first.layers.mask;merged.frustumCulled=first.frustumCulled;merged.userData={...first.userData};for(const o of list){parent.remove(o);o.geometry.dispose();}parent.add(merged);perfStats.batchedMeshes+=list.length-1;}}

water.normalMap=visualPack.ripple;water.normalScale.set(.65,.65);surface(roadMat,visualPack.asphalt,visualPack.height,.027);roadMat.color.set(0xffffff);roadMat.roughness=.9;surface(line,visualPack['paint-wear']);surface(yellow,visualPack['paint-wear']);surface(grass,visualPack.grass);surface(sand,visualPack.sand);mats.black.bumpMap=visualPack.fabric;mats.black.bumpScale=.007;
for(const [m,k] of [[mats.rubber,'rubber'],[mats.metal,'metal'],[mats.black,'cloth'],[mats.glass,'glass'],[roadMat,'road'],[grass,'ground'],[sand,'ground'],[line,'mark'],[yellow,'mark'],[rail,'metal'],[water,'water']])finishMaterial(m,k);


// The road is continuous across the boundary; upcoming chunks are built before arrival.
let originalMode="rift", nextRift=0, riftDest="", riftAt=0, raceSeconds=0, firstFinishAt=null, raceTimedOut=false, maxSpeed=0, finalAnnounced=false, boss=null, bossClock=0;let mode="rift"; const GATE=1250, jungleGrass=new THREE.MeshStandardMaterial({color:JUNGLE_SURFACE.grass,roughness:1}), jungleRoad=new THREE.MeshStandardMaterial({color:JUNGLE_SURFACE.soil,roughness:.94,bumpScale:.028}), rockMat=new THREE.MeshStandardMaterial({color:0x555b48,roughness:.94});surface(jungleGrass,visualPack.grass);finishMaterial(jungleRoad,'road');finishMaterial(jungleGrass,'ground');finishMaterial(rockMat,'stoneFlat');
const gate=new THREE.Group();scene.add(gate);gate.position.copy(pos(GATE,0,5));gate.rotation.y=-Math.atan(slope(GATE));
const gateMat=new THREE.MeshBasicMaterial({color:new THREE.Color(0x54dfff).multiplyScalar(3)});
for(let i=0;i<3;i++){let ring=mesh(new THREE.TorusGeometry(9+i*.35,.11+i*.045,10,96),gateMat,gate);ring.scale.y=.75;ring.rotation.z=i*.35;ring.castShadow=false;}
const portalMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{t:{value:0}},vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 v;uniform float t;void main(){vec2 p=(v-.5)*2.;float r=length(p);if(r>1.)discard;float a=atan(p.y,p.x);float wave=sin(a*9.-r*24.+t*4.)*.5+.5;float ripple=sin(r*43.-t*8.+sin(a*5.))* .5+.5;float rim=smoothstep(.72,1.,r);vec3 c=mix(vec3(.035,.18,.12),vec3(.12,.8,1.7),wave*.65+rim*.35);float spiral=pow(.5+.5*sin(a*5.+r*17.-t*2.),5.);float ringDist=(r-.50-.10*sin(t*1.2))*18.;float ring=exp(-ringDist*ringDist);c+=vec3(.45,1.1,1.8)*pow(ripple,7.)*(.25+rim);c+=vec3(.34,.17,.58)*spiral*(1.-rim)+vec3(.30,.65,.80)*ring*.35;gl_FragColor=vec4(c,clamp(.30+rim*.60+wave*.16+ring*.08,0.,1.));}`});
const disk=mesh(new THREE.CircleGeometry(8.95,96),portalMat,gate);disk.scale.y=.75;disk.castShadow=false;disk.receiveShadow=false;
const sparksGeo=new THREE.BufferGeometry(), sparksData=new Float32Array(240*3);sparksGeo.setAttribute('position',new THREE.BufferAttribute(sparksData,3));const sparks=new THREE.Points(sparksGeo,new THREE.PointsMaterial({color:new THREE.Color(0x80dcff).multiplyScalar(2),size:.17,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));gate.add(sparks);const gateLight=new THREE.PointLight(0x42cfff,100,38,2);gateLight.visible=false;gate.add(gateLight);
const fallsMat=new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,uniforms:{t:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float t;void main(){float f=sin(v.x*115.+sin(v.y*18.+t*4.)*2.)*.5+.5;float w=sin(v.y*50.+t*13.+v.x*12.)*.5+.5;gl_FragColor=vec4(mix(vec3(.15,.5,.65),vec3(.85,1.,1.),f*w),.70);}'});
function prepareWorldSurfaces(m){if(m==='road'){void visualPack.coastalAsphalt;void visualPack.coastalHeight;}else if(m==='cyber'){void visualPack.cyberAsphalt;void visualPack.cyberHeight;}else if(m==='jungle'&&!jungleRoad.map){surface(jungleRoad,visualPack.jungleSoil,visualPack.jungleHeight,.028);}}
function jungleChunk(p,z){
 prepareWorldSurfaces('jungle');
 strip(p,jungleRoad,-7,7,z);strip(p,jungleGrass,-100,-7,z);strip(p,jungleGrass,7,100,z);
 const local=trackDistance(z);if(local%320!==0)return;
 // One distant waterfall/pool outside the entire drivable envelope.
 const a=pos(z,48);const cliff=ball(p,rockMat,a.x+5,a.y+12,a.z,11,15,13);cliff.userData.visualDetail=true;
 const f=mesh(new THREE.PlaneGeometry(7,22),fallsMat,p,a.x,a.y+11,a.z-8);f.rotation.y=-.5;f.castShadow=false;f.receiveShadow=false;f.userData.visualDetail=true;
 const pool=ball(p,water,a.x,a.y+.05,a.z,10,.15,12);pool.userData.visualDetail=true;
}
const dinoSkin=new THREE.MeshStandardMaterial({color:0x78866b,roughness:.86}), dinoBelly=new THREE.MeshStandardMaterial({color:0xa6a17f,roughness:.95}), teeth=new THREE.MeshStandardMaterial({color:0xe8dfbd}), eyeMat=new THREE.MeshStandardMaterial({color:0xc39a53,roughness:.38,emissive:0x392711,emissiveIntensity:.18});
function reptileTexture(){const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle='#777';g.fillRect(0,0,512,512);for(let y=-8;y<520;y+=12)for(let x=-8;x<520;x+=14){let xx=x+(Math.round(y/12)%2)*7, v=135+seeded(x*31+y*17)*75;g.fillStyle=`rgb(${v},${v},${v})`;g.beginPath();g.ellipse(xx,y,6+seeded(x+y*13)*1.5,5+seeded(x*13+y)*1.5,0,0,Math.PI*2);g.fill();}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,2);t.anisotropy=4;return t}const scales=reptileTexture();dinoSkin.bumpMap=scales;dinoSkin.bumpScale=.045;dinoBelly.bumpMap=scales;dinoBelly.bumpScale=.025;
function dinosaur(longneck=false){return dinosaurModel(longneck,{skin:dinoSkin,belly:dinoBelly,teeth,eye:eyeMat,dark:mats.black});}
const roadsideRex=dinosaur(), rex=dinosaur(), herd=Array.from({length:4},()=>dinosaur(true));scene.add(roadsideRex.root,rex.root,...herd.map(a=>a.root));roadsideRex.root.scale.setScalar(1.8);roadsideRex.root.visible=false;rex.root.scale.setScalar(1.55);rex.root.visible=false;herd.forEach((a,i)=>{a.root.scale.setScalar(1.65+i*.18);a.root.visible=false});let realm=0,rexD=0,rexX=0,rexHit=0,rexGrace=0,transition=0,ambientGain,ambientFilter,ambientOsc;
function dinoContact(a,d,x,hd,hx){if(!running||paused||finished)return;let touching=Math.abs(player.d-d)<hd+.5&&Math.abs(player.x-x)<hx+.4;if(!touching)contactLatch.delete(a);if(player.down||relativeAltitude({d,x})>6)return;if(contactLatch.has(a)){if(touching){limitPlayerSpeed(player.v<0?2:16);boostActive=false;}return;}if(!sweptContact(framePrevD,framePrevX,d,x,d,x,hd,hx))return;if(obstacleImpact('恐龙',true))contactLatch.add(a);}
function animateDino(a,t,pace){a.legs.forEach((l,i)=>l.rotation.x=Math.sin(t*pace+i*Math.PI)*.53);a.tail.rotation.y=Math.sin(t*2.6)*.23;a.head.rotation.y=Math.sin(t*1.6)*.09;a.jaw.rotation.x=.17+.18*Math.sin(t*3);a.torso.position.y=Math.abs(Math.sin(t*pace))*.19;}
function applyRealm(){ // state is derived from the active realm each frame, so transitions never compound tint.
 if(mode==='road'&&!realm)return COASTAL_LIGHT;
 if(realm||mode==='jungle')return JUNGLE_LIGHT;
 if(mode==='cyber')return CYBER_LIGHT;
 const m=extraMaps[mode];return m?{sky:m.sky,ground:m.ground,sun:m.sun,fog:m.fog,hemi:2,light:3}:realm?{sky:0x8cae91,ground:0x3f4a25,sun:0xffe1a0,fog:.006,hemi:2.2,light:3.2}:{sky:0xe0a88d,ground:0x79634c,sun:0xffd4a0,fog:.0025,hemi:2,light:3};
}
function sceneryMotion(t,visual,active){if(!active)return;visualPack.ripple.offset.set((t*.027)%1,(t*.041)%1);fallsMat.uniforms.t.value=t;const range=renderSettings.q==='low'?65:renderSettings.q==='mid'?95:140;for(let z=Math.floor((player.d-40)/STEP)*STEP;z<player.d+range;z+=STEP){const list=chunks.get(z)?.userData.wind;if(!list)continue;for(const w of list){const a=windBend(t,w.seed,visual.precip);w.o.rotation.z=w.z+a;w.o.rotation.x=w.x+a*.45;}}}
let wetFilmBase=null;
function effectsProfile(){const v=climate.visual;return cinematicFXProfile(renderSettings.q,visualBudget?.level||0,reducedSpeedMotion.matches,Math.max(v?.rain||0,(v?.wet||0)*.8));}
function applyWetFilm(on){if(!wetFilmBase)return;const wet=Math.max(0,wetFilmBase.wet);roadMat.roughness=wetFilmRoughness(wetFilmBase.road,wet,on);jungleRoad.roughness=wetFilmRoughness(wetFilmBase.jungle,wet,on&&wetFilmBase.isJungle);}
function syncCinematicEffects(){const p=effectsProfile();applyWetFilm(p.enabled);groundFX.setEnhanced(p.enabled&&running&&!paused&&!finished&&!document.hidden);}
function effectsAudit(){const p=effectsProfile();return {profile:p,wetBase:wetFilmBase?{...wetFilmBase}:null,road:roadMat.roughness,jungle:jungleRoad.roughness,ground:groundFX.audit(),jets:jets.map(j=>({visible:j.visible&&boostFX.visible,scale:j.scale.toArray()}))};}
function climateFrame(dt,snap=false){
 const active=running&&!paused&&!finished&&!document.hidden&&countdown<=0;
 const map=realm?'jungle':mode,base=applyRealm();const v=onlineRace?.weatherSeed&&climate.plan?sharedClimate(climate,map,Math.max(0,(window.roadOnline.serverNow()-onlineRace.startAt)/1000)):advanceClimate(climate,map,player.d,active||!running||snap?dt:0,active,$('climateMode').value,snap);
 const coastal=map==='road',jungle=map==='jungle',cyber=map==='cyber',wetLook={...v,rain:Math.max(v.rain,v.wet*.8)},look=coastal?coastalGrade(wetLook):jungle?jungleGrade(wetLook):cyber?cyberGrade(wetLook):null;v.coastal=coastal?1:0;v.jungle=jungle?1:0;jungleRoad.roughness=jungle?look.roughness:.94;renderer.toneMappingExposure=look?.exposure??1.12;
 skyTint.setHex(v.tint);scene.background.setHex(base.sky).lerp(skyTint,look?.mix??v.mix);scene.fog.color.copy(scene.background);scene.fog.density=Math.min(.009,base.fog*v.fog);
 hemi.color.copy(scene.background);hemi.groundColor.setHex(base.ground);hemi.intensity=base.hemi*v.hemi;sun.color.setHex(base.sun).lerp(skyTint,v.mix*.35);sun.intensity=base.light*v.sun;
 rain.visible=v.rain>.12;rain.material.opacity=v.rain*.38;roadMat.roughness=look?.roughness??(.88-Math.max(v.rain,v.wet*.8)*.55);roadMat.metalness=cyber?look.metalness:0;roadMat.color.setHex(coastal?COASTAL_SURFACE.asphalt:cyber?CYBER_SURFACE.road:0xffffff);const roadTexture=cyber?visualPack.cyberAsphalt:coastal?visualPack.coastalAsphalt:visualPack.asphalt;if(roadMat.map!==roadTexture){roadMat.map=roadTexture;roadMat.bumpMap=cyber?visualPack.cyberHeight:coastal?visualPack.coastalHeight:visualPack.height;roadMat.bumpScale=cyber?.009:coastal?.014:.027;roadMat.needsUpdate=true;}grass.color.setHex(coastal?COASTAL_SURFACE.grass:0x556b43);sand.color.setHex(coastal?COASTAL_SURFACE.sand:0xb5a17c);water.color.setHex(coastal?COASTAL_SURFACE.water:0x2f7488);line.color.setHex(coastal?COASTAL_SURFACE.paint:0xeee4d3);yellow.color.setHex(coastal?COASTAL_SURFACE.mark:0xf6b743);
 wetFilmBase={road:roadMat.roughness,jungle:jungleRoad.roughness,isJungle:jungle,wet:wetLook.rain};syncCinematicEffects();
 if($('weatherHUD').textContent!==v.label)$('weatherHUD').textContent=v.label;$('weatherHUD').classList.toggle('hud-quiet',!['storm','clearing','fog','night'].includes(v.phase));return v;
}

// Reversible lighting foundation; artistic tuning against the new material
// evidence remains separate. No state writes into driving/AI/network systems.
function applyNextGenGrade(v=climate.visual,override=null){
 const level=visualBudget?.level||0;
 if(!v){setNextGenMaterialDetail(false);return null;}
 const base=applyRealm(),p=nextGenGrade(realm?'jungle':mode,renderSettings.q,level,v,Math.min(.009,base.fog*v.fog),override);
 setNextGenMaterialDetail(p.enabled);
 // Rebuild from the climate's original base every time, never compound the grade.
 scene.fog.density=p.fog;skyTint.setHex(v.tint);
 sun.color.setHex(base.sun).lerp(skyTint,v.mix*.35).lerp(gradeKey.setHex(p.key),p.keyMix);
 hemi.color.copy(scene.background).lerp(gradeFill.setHex(p.fill),p.fillMix);
 return p;
}
const gradeKey=new THREE.Color(),gradeFill=new THREE.Color();
function nextGenGradeAudit(){return {fog:scene.fog.density,key:sun.color.toArray(),fill:hemi.color.toArray(),exposure:renderer.toneMappingExposure,materials:nextGenMaterialAudit()};}
function applyPresentationLighting(v=climate.visual,override=null){
 applyNextGenGrade(v);
 const p=cinematicLightProfile(renderSettings.q,visualBudget?.level||0,v||{},override);
 const enabled=p.enabled;
 previewHemi.intensity=enabled?1.48:1.65;
 previewLight.intensity=enabled?2.85:2.8;
 fillPreview.intensity=enabled?.96:1.1;
 rimPreview.intensity=enabled?1.42:1.2;
 if(v){const base=applyRealm();hemi.intensity=base.hemi*v.hemi*p.hemi;sun.intensity=base.light*v.sun*p.key;}
 sceneRim.visible=enabled;sceneRim.intensity=p.rim;
 if(enabled){setPosition(sceneRim.position,player.d-15,19,17);setPosition(sceneRim.target.position,player.d,player.x,1.1);sceneRim.color.setHex(0xc1deff).lerp(scene.background,.18);}
 if(!enabled||!running||finished||player.down||player.crash||!player.root.visible){contactShadow?.hide();return;}
 const shape=contactShadowShape(player.mount?.id||'sport',jumpY,player.mount?.lift||0,p.contact);
 const blocked=d=>!!crossingAt(raceTerrain.id,d)||!!landmarkAt(raceTerrain.id,d)||padNear(padLayout,d,3);
 if(!contactShadowAllowed(player.d,player.x,shape,blocked)){contactShadow?.hide();return;}
 contactShadow??=createContactShadow(scene,contactRoadVertex);contactShadow.update(player.d,player.x,shape,height,center);
}
function hdLightingAudit(){
 return {rim:sceneRim.visible?sceneRim.intensity:0,hemi:hemi.intensity,key:sun.intensity,shadowSize:sun.shadow.mapSize.x,shadowBias:sun.shadow.bias,garage:[previewHemi.intensity,previewLight.intensity,fillPreview.intensity,rimPreview.intensity],contact:contactShadow?.audit()||{allocated:false,visible:false,triangles:0,textureBytes:0,last:null,finite:true}};
}

function ambience(){if(!audio||ambientGain)return;let b=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;let n=audio.createBufferSource();n.buffer=b;n.loop=true;ambientFilter=audio.createBiquadFilter();ambientFilter.type='lowpass';ambientFilter.frequency.value=550;ambientGain=audio.createGain();ambientGain.gain.value=0;n.connect(ambientFilter).connect(ambientGain).connect(effectsBus);n.start();}
function worldUpdate(now,dt){let t=now*.001;const portalTime=reducedSpeedMotion.matches?0:climate.clock;portalMat.uniforms.t.value=portalTime;gate.visible=(!!riftDest&&player.d>=riftAt-260)||(mode==="rift"&&player.d<GATE+35&&player.d>GATE-650);if(!riftDest)gate.position.copy(pos(GATE,0,5));if(gate.visible){const count=lightBudget.portalCount;sparksGeo.setDrawRange(0,count);for(let j=0;j<count;j++){const i=Math.floor(j*240/count);let a=i*2.399+portalTime*(.5+i%4*.12),r=9.1+.6*Math.sin(i*7+portalTime*3);sparksData.set([Math.cos(a)*r,Math.sin(a)*r*.75,Math.sin(i+portalTime*3)*.9],j*3);}sparksGeo.attributes.position.needsUpdate=true;gateLight.intensity=100+18*Math.sin(portalTime*3);}let active=running&&!paused&&!finished&&countdown<=0&&dt>0;if(active&&mode==="rift"&&player.d>=GATE&&!realm){clearEvent();clearBoss();nextEvent=10;realm=1;transition=1;rexD=player.d-45;rexX=player.x;rexHit=0;rexGrace=8;applyRealm();say(rules.chaos?'侏罗纪 · 小心身后的霸王龙！':'侏罗纪 · 自由欣赏森林');beep(65);}
if(active){transition=Math.max(0,transition-dt*1.45);if(realm&&rules.chaos){rexGrace=Math.max(0,rexGrace-dt);rexHit=Math.max(0,rexHit-dt);const rexSpeed=boostActive?12:rexGrace>0?8:23;rexD+=rexSpeed*dt;rexD=Math.min(rexD,player.d-(rexGrace>0?12:5));rexX+=THREE.MathUtils.clamp(player.x-rexX,-dt*2,dt*2);if(player.d-rexD<9&&Math.abs(rexX-player.x)<2.8&&rexHit<=0&&rexGrace<=0&&!boostActive&&!player.down){obstacleImpact('霸王龙袭击',false);rexHit=8;rexGrace=5;rexD=player.d-40;say('霸王龙袭击！加速脱离！');beep(48);} }}
if(active&&realm&&rules.chaos&&rexGrace<=0){dinoContact(rex,rexD,rexX,5.8,2.8);if(contactLatch.has(rex)){rexD=player.d-40;rexGrace=5;rexHit=8;contactLatch.delete(rex);}}rex.root.visible=!!realm&&rules.chaos;rex.root.position.copy(pos(rexD,rexX));rex.root.rotation.y=-Math.atan(slope(rexD));if(rex.root.visible)animateDino(rex,t,7);herd.forEach((a,i)=>{let d=(mode==="jungle"?0:GATE)+25+i*95+Math.max(0,Math.ceil((player.d-25-((mode==="jungle"?0:GATE)+25+i*95))/380))*380;let side=i%2?1:-1;a.root.visible=!!realm&&rules.chaos&&Math.abs(d-player.d)<450;a.root.position.copy(pos(d,side*(8.8+Math.sin(t*.65+i)*1.1)));a.root.rotation.y=-Math.atan(slope(d))+side*1.2;if(a.root.visible)animateDino(a,t+i,2.2);if(a.root.visible&&active)dinoContact(a,d,side*(8.8+Math.sin(t*.65+i)*1.1),5.5,3.8);});let rd=(mode==="jungle"?0:GATE)+72+Math.max(0,Math.ceil((player.d-20-((mode==="jungle"?0:GATE)+72))/420))*420;roadsideRex.root.visible=!!realm&&rules.chaos;roadsideRex.root.position.copy(pos(rd,-10));roadsideRex.root.rotation.y=-Math.atan(slope(rd))+1.1;if(roadsideRex.root.visible)animateDino(roadsideRex,t,3.3);if(realm&&active&&rules.chaos)dinoContact(roadsideRex,rd,-10,6,4.6);$('riftFlash').style.opacity=transition*(reducedSpeedMotion.matches?.08:.32);$('realm').textContent=realm?'侏罗纪世界':(extraMaps[mode]?extraMaps[mode].name:mode==='road'?'现代公路':'现代公路 · 裂隙 '+Math.max(0,Math.round(GATE-player.d))+' m');const pursuit=$('pursuit'),gap=player.d-rexD;pursuit.textContent=realm&&rules.chaos?'霸王龙距离 '+Math.round(gap)+' m':'';pursuit.dataset.threat=realm&&rules.chaos?(gap<=15?'near':gap<=35?'alert':'safe'):'';if(audio){ambience();if(ambientGain){ambientGain.gain.setTargetAtTime(active&&!muted?(realm?.075:.035):0,audio.currentTime,.25);ambientFilter.frequency.setTargetAtTime(realm?370:900,audio.currentTime,.5);}}}

const extraMaps={cyber:{name:'赛博都市',sky:CYBER_LIGHT.sky,ground:CYBER_LIGHT.ground,sun:CYBER_LIGHT.sun,fog:CYBER_LIGHT.fog},heaven:{name:'西游天庭',sky:0xb9d9f6,ground:0xe1e6ef,sun:0xffe4ae,fog:0.003},lava:{name:'火山炼狱',sky:0x59302d,ground:0x352b2a,sun:0xff9453,fog:0.006},alien:{name:'外星基地',sky:0x30264e,ground:0x574477,sun:0x91a9ff,fog:0.004},candy:{name:'糖果世界',sky:0xffcde1,ground:0xf7b5d5,sun:0xfff0cc,fog:0.003},ocean:{name:'深海世界',sky:0x16466b,ground:0x246075,sun:0x8ce5ff,fog:0.005},india:{name:'恒河街市',sky:0xe5c3a0,ground:0xb49a70,sun:0xffd4a0,fog:.006},tibet:{name:'雪域天路',sky:0xa7d1ef,ground:0x99998a,sun:0xfff2dc,fog:.0028},desert:{name:'沙漠狂飙',sky:0xe5b37b,ground:0xd4a05b,sun:0xffd08c,fog:.005},sakura:{name:"樱花物语",sky:0xe9cfe8,ground:0x8dbb78,sun:0xffefc6,fog:0.003},egypt:{name:"法老遗迹",sky:0xf3d6a0,ground:0xcfaa72,sun:0xffd88a,fog:0.004},moon:{name:"星际漫游",sky:0x292d52,ground:0x858ba2,sun:0xcbd9ff,fog:0.0022},giant:{name:"巨物森林",sky:0x7da9a6,ground:0x447b54,sun:0xeaffb7,fog:0.004},tropical:{name:"热带狂欢",sky:0xa6e4f1,ground:0xe9ce95,sun:0xfff0b4,fog:0.0024},carnival:{name:"疯狂游乐园",sky:0xe8b7ed,ground:0x8aa5bb,sun:0xffd4a8,fog:0.0028}};
const mapM={};function mm(c){return mapM[c]||(mapM[c]=new THREE.MeshStandardMaterial({color:c,roughness:.88,side:THREE.DoubleSide}));}
const terrainM={};function terrainMat(m){if(!terrainM[mode]){const tex=mode==='cyber'?visualPack.cyberAsphalt:['desert','egypt','tropical'].includes(mode)?visualPack.sand:['india','tibet','lava','alien','moon'].includes(mode)?visualPack.soil:visualPack.grass;terrainM[mode]=finishMaterial(surface(new THREE.MeshStandardMaterial({color:m.ground,roughness:.96}),tex),'ground');}return terrainM[mode];}
function extraChunk(p,z){const m=extraMaps[mode],a=pos(z);strip(p,roadMat,-7,7,z);strip(p,terrainMat(m),-90,-7,z);strip(p,terrainMat(m),7,90,z);for(let x of [-6.7,6.7])strip(p,line,x-.07,x+.07,z).position.y=.03;if(z%20===0)strip(p,yellow,-.07,.07,z).position.y=.04;
function b(x,y,zz,w,h,d,c){return box(p,mm(c),a.x+x,a.y+y,a.z+zz,w,h,d)}function cone(x,y,zz,r,h,c,n=7){return mesh(new THREE.ConeGeometry(r,h,n),mm(c),p,a.x+x,a.y+y,a.z+zz)}
const glow=(c)=>{let k='g'+c;return mapM[k]||(mapM[k]=new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:1.8,roughness:.45}))};
const orb=(x,y,zz,r,c)=>ball(p,glow(c),a.x+x,a.y+y,a.z+zz,r);
const bar=(x,y,zz,w,h,d,c)=>box(p,glow(c),a.x+x,a.y+y,a.z+zz,w,h,d);
if(mode==='tropical')strip(p,water,35,200,z);
if(mode==='cyber'&&z%20===0){for(let side of [-1,1]){let x=side*(18+seeded(z+side)*9),h=12+seeded(z+5)*32; b(x,h/2,0,12,h,16,CYBER_SURFACE.glass);for(let j=2;j<h;j+=4)bar(x-side*6.1,j,0,.12,.24,14,side===1?CYBER_SURFACE.violet:CYBER_SURFACE.cyan);bar(x,h+.4,0,10,.5,12,CYBER_SURFACE.steel);if(z%60===0){b(side*9,4,0,.25,8,.25,0x37425a);bar(side*9,8,0,3,.3,1,0x69ddff);}}}
if(mode==='heaven'&&z%30===0){for(let side of [-1,1]){let x=side*(19+seeded(z)*12);ball(p,mm(0xf7f8ff),a.x+x,a.y-1,a.z,15,3,12);for(let j=0;j<3;j++){b(x,2+j*3,0,8-j*1.4,3,7-j,0xeed8ac);cone(x,4+j*3,0,6-j,2.5,0xc58c35,4);}b(side*9,1.6,0,.7,3.2,.7,0xe4d6bb);orb(side*9,3.5,0,.48,0xffdc80);}}
if(mode==='lava'){strip(p,glow(0xff420b),10,27,z);if(z%40===0){cone(-23,8,0,12,22,0x352b2a,8);cone(35,12,0,18,35,0x3b2929,7);orb(35,28,0,2,0xff7721);for(let j=0;j<3;j++)cone(-10-j*4,2,3-j*3,2,5,0x241e23,5);}}
if(mode==='alien'&&z%30===0){for(let side of [-1,1]){let x=side*(15+seeded(z)*9);let q=mesh(new THREE.OctahedronGeometry(2.5),glow(side===1?0x37e8db:0xa950ff),p,a.x+x,a.y+3,a.z);q.scale.y=2.4;q.rotation.z=side*.25;ball(p,mm(0x564979),a.x+x*2,a.y+16,a.z,12,7,9);}if(z%90===0){ball(p,mm(0xb5bacb),a.x+12,a.y+15,a.z,5,.8,5);orb(12,15.6,0,1.5,0x58edff);}if(z%240===0)ball(p,mm(0xc79cb0),a.x-65,a.y+72,a.z-100,22);}
if(mode==='candy'){strip(p,mm(0x70402e),12,23,z);if(z%20===0){for(let side of [-1,1]){let x=side*(13+seeded(z)*8);b(x,3,0,.45,6,.45,0xfaf3e6);ball(p,mm(side===1?0xff5b91:0x65d5e9),a.x+x,a.y+6,a.z,2.8,2.8,.7);let ring=mesh(new THREE.TorusGeometry(1.65,.17,8,24),mm(0xfff2e8),p,a.x+x,a.y+6,a.z+.65);if(z%60===0){b(side*30,5,0,10,10,10,0xe99ce1);cone(side*30,12,0,7,5,0xff7b9c,4);}}}}
if(mode==='ocean'){if(!branchAt(mode,z)){let arch=mesh(new THREE.TorusGeometry(10,.23,8,28),mm(0x79b8cc),p,a.x,a.y,a.z);arch.scale.y=.85;arch.userData.roadArch=true;} if(z%30===0){for(let side of [-1,1]){let x=side*14;for(let j=0;j<4;j++){let h=2+seeded(z+j)*4;cone(x+j*side,h/2,0,.6,h,[0xf56c75,0xf5ae70,0xa884df,0x5ae1d1][j],5);}ball(p,mm(0x8cb8cb),a.x+side*22,a.y+12,a.z,3,.8,1);cone(side*25,12,0,1.2,2,0x8cb8cb,4).rotation.z=Math.PI/2;}}}
if(mode==='india'){strip(p,water,24,110,z);for(let j=0;j<5;j++)b(12+j*2,-.15-j*.16,0,2,.3,10,0xc6ac8b);if(z%20===0){let h=5+seeded(z)*8;b(-15,h/2,0,12,h,9,[0xdca36e,0xd7b887,0xb97d62][Math.abs(z/20)%3]);for(let j=1;j<h/3;j++)for(let x of [-18,-14,-10])b(x,j*2.6,4.55,1.2,1.4,.12,0x493d37);b(-10,2,5,6,.18,3,0xb63b39);b(-10,1,5,5,1.5,2,0xc38f52);for(let j=0;j<5;j++)b(-12+j,.85,6,.55,.55,.55,[0xe8ad36,0x8caa40,0xc54d37][j%3]);}if(z%60===0){b(12,2,0,5,4,5,0xc89256);cone(12,5,0,3,4,0xb46e42);b(8,.05,2,1.6,.1,3,0x55504a);}if(z%30===0){let puddle=mesh(new THREE.CircleGeometry(1.1,16),mm(0x635d4e),p,a.x+5,a.y+.045,a.z);puddle.rotation.x=-Math.PI/2;puddle.scale.y=2;}}
if(mode==='tibet'){if(z%30===0){for(let side of [-1,1]){let x=side*(30+seeded(z+side)*20),h=24+seeded(z+4)*34;cone(x,h*.4,0,24,h,0x777d80,6);cone(x,h*.77,0,13,h*.45,0xf1f5f8,6);}}if(z%70===0){b(-10,2.75,0,.15,5.5,.15,0x79604c);b(10,2.75,0,.15,5.5,.15,0x79604c);for(let j=0;j<12;j++){const flag=b(-9+j*1.6,5.1-Math.sin(j/11*Math.PI)*.8,0,1.1,.65,.04,[0x287db9,0xffffff,0xe34f3b,0x4b9a55,0xf3c344][j%5]);flag.userData.visualDetail=true;flag.userData.prayerFlag=true;}}if(z%100===0){b(18,2,0,8,4,8,0xf0e8d6);b(18,4.2,0,9,.6,9,0x922f27);b(18,4.8,0,5,.8,5,0xd3ae48);}}
if(mode==='desert'){if(z%20===0){for(let side of [-1,1]){let x=side*(20+seeded(z+side)*25),h=4+seeded(z)*12;ball(p,mm(0xd5a05e),a.x+x,a.y-2,a.z,18,h,22);}}if(z%90===0){for(let j=0;j<3;j++)cone(-16-j*5,4+j*2,0,3,12+j*4,0xa96942,5);}if(z%180===0){let pool=mesh(new THREE.CircleGeometry(5,24),water,p,a.x+17,a.y+.06,a.z);pool.rotation.x=-Math.PI/2;for(let j=0;j<3;j++)tree(p,a.x+13+j*3,a.y,a.z-5,2.4);}}
}
const branchMats=new Map();
function branchMaterial(){const theme=mode==='rift'?'jungle':mode;if(!branchMats.has(theme)){let hard=['cyber','heaven','ocean','alien'].includes(theme),tex=hard?visualPack.asphalt:theme==='desert'?visualPack.sand:visualPack.soil;branchMats.set(theme,finishMaterial(surface(new THREE.MeshStandardMaterial({color:hard?0xc8d2dc:0xc4ad87,roughness:.94}),tex),hard?'road':'ground'));}return branchMats.get(theme);}
function branchRibbon(p,z,mat,left,right,y){const a=branchAt(mode,z),b=branchAt(mode,z+STEP);if(!a||!b)return;const edge=(f,x)=>f.side<0?Math.min(-7,x):Math.max(7,x);const verts=[],uv=[],idx=[];let nonzero=false;const n=crossBreaks.length+2;for(let i=0;i<=4;i++){const d=z+STEP*i/4,f=branchAt(mode,d),lo=edge(f,f.x+left),hi=edge(f,f.x+right);if(lo!==hi)nonzero=true;const xs=[lo,...crossBreaks.map(x=>Math.max(lo,Math.min(hi,x))),hi];for(const x of xs){verts.push(...pos(d,x,y).toArray());uv.push(x/4,d/4);}if(i<4)for(let j=0;j<n-1;j++){const k=i*n+j;idx.push(k,k+1,k+n,k+1,k+n+1,k+n);}}if(!nonzero)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const o=mesh(g,mat,p);o.castShadow=false;o.userData.groundStrip=true;return o;}
function addBranchChunk(p,z){const a=branchAt(mode,z),b=branchAt(mode,z+STEP);const range=branchRange(mode,z-35,z+STEP+35);if(!range)return;p.updateWorldMatrix(true,true);for(const o of [...p.children]){if(o.userData.groundStrip)continue;const box=new THREE.Box3().setFromObject(o);if(box.isEmpty())continue;const d=-(box.min.z+box.max.z)/2,mid=center(d),lo=box.min.x-mid,hi=box.max.x-mid,c=(lo+hi)/2;if(Math.abs(c)<7.5||box.max.y<height(d)+.1)continue;if(hi>=range.lo&&lo<=range.hi){p.remove(o);o.traverse(q=>q.geometry?.dispose());}}
 if(!a||!b)return;branchRibbon(p,z,branchMaterial(),-BRANCH_HALF,BRANCH_HALF,.065);for(const side of [-1,1])branchRibbon(p,z,line,side*2.8-.055,side*2.8+.055,.085);if(z%20===0)branchRibbon(p,z,yellow,-.055,.055,.09);
}
// Flat checkered finish marking; no collision volume or extra checkpoint.
function finishMark(p,z){if(onlineRace?(trackDistance(z)!==5990||z>=onlineRace.finishDistance):(!rules.finish||z!==soloDistance-10))return;for(let row=0;row<2;row++)for(let col=0;col<14;col++){let a=-7+col,b=a+1,d=z+7+row*1.5;let g=new THREE.BufferGeometry();const pts=[pos(d,a,.10),pos(d,b,.10),pos(d+1.5,a,.10),pos(d+1.5,b,.10)];g.setAttribute('position',new THREE.Float32BufferAttribute(pts.flatMap(v=>v.toArray()),3));g.setIndex([0,1,2,1,3,2]);g.computeVertexNormals();const o=mesh(g,(row+col)%2?line:mm(0x171a20),p);o.castShadow=false;o.userData.groundStrip=true;}}
// Landmark geometry uses the same ground samples as driving, with no extra collision-free obstacles in playable lanes.
const fordMat=new THREE.MeshStandardMaterial({color:0x559eaf,metalness:.35,roughness:.16,transparent:true,opacity:.52,depthWrite:false});
fordMat.normalMap=visualPack.ripple;fordMat.normalScale.set(.42,.42);
const bridgeDeckMat=surface(new THREE.MeshStandardMaterial({color:0xa0aeb7,roughness:.85}),visualPack.asphalt);
const bridgeEdgeMat=new THREE.MeshStandardMaterial({color:0xc4d1d6,roughness:.68,metalness:.3});
// All new scenery is beyond the playable envelope; road detail is flat and non-solid.
const scenerySolid=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.93});
const sceneryLight=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});
const cyberInlayMat=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:true,side:THREE.DoubleSide});
const roadDetailMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96});
const jungleFoliageMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94,side:THREE.DoubleSide});
const coastalRailMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.76,metalness:.15,side:THREE.DoubleSide});
for(const [m,k] of [[scenerySolid,'stoneFlat'],[roadDetailMat,'stoneFlat'],[jungleFoliageMat,'leafFlat'],[coastalRailMat,'railFlat'],[bridgeDeckMat,'ground'],[bridgeEdgeMat,'metal'],[fordMat,'water']])finishMaterial(m,k);
function sceneryMesh(p,data,material,origin=null){
 if(!data.positions.length)return;
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(data.positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(data.colors,3));g.computeVertexNormals();
 const o=mesh(g,material,p);if(origin)o.position.copy(origin);o.castShadow=false;o.receiveShadow=false;o.userData.visualDetail=true;o.userData.staticDecor=true;
 return o;
}
function addSceneryChunk(p,z){
 const theme=mode==='rift'&&z>=GATE?'jungle':mode,q=renderSettings.q;
 p.userData.fineSource={theme,local:trackDistance(z)};
 const local=['road','jungle','cyber'].includes(theme)?trackDistance(z):z,detail=sceneryData(theme,local,q),origin=pos(z);
 const solid=sceneryMesh(p,detail.solid,scenerySolid,origin);sceneryMesh(p,detail.light,sceneryLight,origin);
 if(detail.landscape&&solid&&qaMode)p.userData.landscapeQA={mesh:solid,theme,local};
 if(landmarkAt(raceTerrain.id,z+STEP/2)?.kind!=='ford')sceneryMesh(p,theme==='jungle'?jungleTrackData(z,(d,x,y)=>pos(d,x,y).toArray(),q,local):roadDetailData(local,(d,x,y)=>pos(z+d-local,x,y).toArray(),q),roadDetailMat);
 if(theme==='jungle')sceneryMesh(p,jungleForestData(z,(d,x,y)=>pos(d,x,y).toArray(),q,d=>roadBounds(raceTerrain.id,d),local),jungleFoliageMat);
 if(theme==='cyber')sceneryMesh(p,cyberTrackData(z,(d,x,y)=>pos(d,x,y).toArray(),q,local),cyberInlayMat);
 if(theme==='road'){sceneryMesh(p,coastalRoadData(z,(d,x,y)=>pos(d,x,y).toArray(),q,branchAt(mode,z+STEP/2)?.side||0),coastalRailMat);sceneryMesh(p,coastalTunnelData(z,(d,x,y)=>pos(d,x,y).toArray(),local),sceneryLight);}
}

// Fine geometry is owned by its current chunk. It is built only within the
// high-tier presentation window (two batches per draw, not in physics).

function refreshNextGenPlayer(){
 const id=player.mount?.id||'sport';nextGenPlayer=collectNextGen(player.root).filter(e=>e.recipe.family===id||(e.recipe.family==='rider'&&nextGenClassic));
 const mount=player.root.getObjectByName('mountIdleRoot:'+id);
 if(mount&&['duck','dragon'].includes(id)){let count=320;mount.traverse(o=>{if(o.isMesh)count+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;});const entries=nextGenPlayer.filter(e=>e.recipe.family===id);const max=nextGenFit(count,entries.map(e=>e.baseTriangles));entries.forEach(e=>e.maxTier=max);}
 syncNextGen();
}
function syncNextGen(){
 setNextGen(nextGenPlayer,nextGenTier(renderSettings.q,visualBudget?.level||0));
 setNextGen(nextGenPreview,nextGenTier(renderSettings.q,0,true));
}
function nextGenAudit(garage=false){return nextGenMeshAudit(garage?nextGenPreview:nextGenPlayer);}
function syncModelSculpt(){
 const on=modelSculptEnabled(renderSettings.q,visualBudget?.level||0);
 if(playerFineMount)playerFineMount.visible=on;
 if(playerFineRider)playerFineRider.visible=on;
 const previewOn=modelSculptEnabled(renderSettings.q,0,true);
 for(const o of previewFineParts)o.visible=previewOn;
 syncNextGen();
}
function modelSculptAudit(garage=false){
 const nodes=garage?previewFineParts:[playerFineMount,playerFineRider].filter(Boolean);
 return {count:nodes.length,visible:nodes.filter(o=>o.visible).length,triangles:nodes.reduce((n,o)=>n+o.geometry.index.count/3,0),parts:nodes.map(o=>({name:o.name,visible:o.visible,triangles:o.geometry.index.count/3,finite:o.geometry.attributes.position.array.every(Number.isFinite)&&o.geometry.attributes.normal.array.every(Number.isFinite),castShadow:o.castShadow,parent:o.parent?.name||'local-model'}))};
}

function fineSceneryBlocked(z,local){
 if(local<0||local>=5980||(local>=1790&&local<=2130)||(local>=3090&&local<=3500))return true;
 for(const at of [z-.1,z+5,z+10.1])if(crossingAt(raceTerrain.id,at)||landmarkAt(raceTerrain.id,at)||padNear(padLayout,at,4))return true;
 return false;
}
function syncFineScenery(){
 let budget=2;const enabled=running&&!finished,level=visualBudget?.level||0,q=enabled?renderSettings.q:'low';
 for(const [z,p] of chunks){
  const src=p.userData.fineSource,old=p.userData.fineMesh;
  const wanted=!!src&&fineSceneryWanted(q,level,z+5-player.d,src.local)&&!fineSceneryBlocked(z,src.local);
  if(!wanted){if(old){p.remove(old);old.geometry.dispose();delete p.userData.fineMesh;}continue;}
  if(old||budget<=0)continue;
  const surface=(d,x)=>{const out=[0,0,0];contactRoadVertex(out,0,d,x,height,center);out[1]+=.018;return out;};
  const data=fineSceneryData(src.theme,z,src.local,(d,x,y)=>pos(d,x,y).toArray(),surface,d=>roadBounds(raceTerrain.id,d));
  const o=sceneryMesh(p,data,jungleFoliageMat);if(o){o.name='rf-fine-scenery';o.userData.staticDecor=false;o.userData.fineDetail=true;p.userData.fineMesh=o;budget--;}
 }
}
function fineSceneryAudit(){
 const rows=[];let triangles=0,visible=0,collisionEntries=0,finite=true;
 for(const [z,p] of chunks){const o=p.userData.fineMesh;if(!o)continue;const a=o.geometry.getAttribute('position');triangles+=a.count/3;visible+=Number(o.visible);finite=finite&&a.array.every(Number.isFinite);collisionEntries+=roadsideVolumes(p).filter(x=>x.o===o).length;rows.push({z,local:p.userData.fineSource.local,theme:p.userData.fineSource.theme,triangles:a.count/3,visualOnly:o.userData.visualDetail===true,visible:o.visible});}
 return {batches:rows.length,triangles,visible,collisionEntries,finite,rows};
}

function addLandmarkChunk(p,z){
 const f=landmarkAt(raceTerrain.id,z+STEP/2);if(!f)return;
 if(f.kind==='ford'){const o=strip(p,fordMat,-7,7,z);o.position.y=.055;o.renderOrder=2;}
 if(f.kind==='bridge'){for(const side of [-1,1]){const lo=side<0?-7.6:6.8,hi=side<0?-6.8:7.6;strip(p,bridgeDeckMat,lo,hi,z).position.y=.06;strip(p,bridgeEdgeMat,side*7.45-.06,side*7.45+.06,z).position.y=.075;}}
 if(z%20!==0)return;
 const palette={road:0xa8b6bd,rift:0x89b5a4,jungle:0x63846a,india:0xc7a174,tibet:0x8797a2,desert:0xb98252,cyber:0x527cbd,heaven:0xe3c87f,lava:0x695255,alien:0x927ac0,candy:0xe7a5c5,ocean:0x5b98ac};
 const c=mm(palette[mode]||palette.road),trim=mm(0xb3c6cf);
 for(const side of [-1,1]){
  // No new object can intersect the existing playable road/branch envelope.
  const a=pos(z,side*29),far=pos(z,side*43);
  if(f.kind==='bridge'){box(p,c,a.x,a.y-3,a.z,2,9,2);if(z%40===0)box(p,trim,a.x,a.y+2,a.z,3,.4,3);}
  else if(f.kind==='gallery'){const h=9+seeded(z+side)*10;mesh(new THREE.ConeGeometry(6,h,7),c,p,far.x,far.y+h*.32,far.z);}
  else if(f.kind==='dunes'){if(z%40===0)ball(p,c,far.x,far.y-1,far.z,11,4+seeded(z)*5,13);}
  else if(f.kind==='market'){box(p,c,a.x,a.y+2,a.z,5,4,4);box(p,trim,a.x,a.y+4.2,a.z,6,.4,5);}
  else if(f.kind==='ford'&&z%40===0){tree(p,far.x,far.y,far.z,2.5);}
 }
}
const gapFloorMat=new THREE.MeshStandardMaterial({color:0x263b49,roughness:.92});
const gapWallMat=new THREE.MeshStandardMaterial({color:0x5a646b,roughness:.94,side:THREE.DoubleSide});
const gapMarkMat=new THREE.MeshStandardMaterial({color:0xf6bc45,emissive:0xe49b21,emissiveIntensity:.35});
function crossingLip(p,d){
 for(let j=0;j<8;j++){const x=-3.2+j*.8,pts=[pos(d,x,.045),pos(d,x+.4,.045),pos(d+.28,x,.045),pos(d+.28,x+.4,.045)];const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts.flatMap(v=>v.toArray()),3));g.setIndex([0,1,2,1,3,2]);g.computeVertexNormals();const o=mesh(g,gapMarkMat,p);o.castShadow=false;o.userData.groundStrip=true;}
}
function addCrossingChunk(p,z,g){
 const left=-GAP_HALF,right=GAP_HALF;
 const forest=mode==='jungle'||(mode==='rift'&&z>=GATE),extra=extraMaps[mode];if(forest)prepareWorldSurfaces('jungle');
 if(extra){for(const [a,b] of [[-90,-7],[7,90]])strip(p,terrainMat(extra),a,b,z);}
 else if(forest){for(const [a,b] of [[-100,-7],[7,100]])strip(p,jungleGrass,a,b,z);}
 else {strip(p,grass,mode==='road'?-175:-70,-7,z);strip(p,sand,7,22,z);strip(p,water,22,200,z);}
 for(const [a,b] of [[-7,left],[right,7]])strip(p,forest?jungleRoad:roadMat,a,b,z);
 strip(p,gapFloorMat,left,right,z).position.y=-GAP_DEPTH;
 // Visible vertical faces, using exactly the same road sample coordinates as the intact deck.
 const face=(a,b)=>{const v=[...a,...b],geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v.flatMap(q=>q.toArray()),3));geo.setIndex([0,1,2,1,3,2]);geo.computeVertexNormals();const o=mesh(geo,gapWallMat,p);o.userData.groundStrip=true;o.castShadow=false;return o;};
 for(let i=0;i<4;i++){const d=z+i*STEP/4,e=d+STEP/4;for(const x of [left,right]){const top=[pos(d,x),pos(e,x)],bottom=[pos(d,x,-GAP_DEPTH),pos(e,x,-GAP_DEPTH)];face(x<0?top:bottom,x<0?bottom:top);}}
 for(const d of [z,z+STEP]){let top=[pos(d,left),pos(d,right)],bottom=[pos(d,left,-GAP_DEPTH),pos(d,right,-GAP_DEPTH)];face(d===z?bottom:top,d===z?top:bottom);}
 for(const x of [-6.65,6.65,left-.12,right+.12])strip(p,gapMarkMat,x-.075,x+.075,z).position.y=.035;
 // Side-deck support ribs are below the driving surface, not collision obstacles.
 for(const x of [-5.2,5.2]){const q=pos(z+5,x,-2.5);const o=box(p,bridgeEdgeMat,q.x,q.y,q.z,.55,5,1.3);o.userData.groundStrip=true;}
 addBranchChunk(p,z);
}
function addCoastalBridge(p,z){
 for(const side of [-1,1]){
  const x=side*10;
  const support=pos(z,x);
  box(p,rail,support.x,support.y-2,support.z,.6,5,1);
  if(z%50!==0)continue;
  box(p,rail,support.x,support.y+7,support.z,.8,15,.8);
  // 缆索沿道路外侧布置，仅用于桥梁装饰，不生成碰撞体。
  const top=pos(z,x,14);
  const anchor=pos(z+20,x);
  const cable=rod(p,rail,top.toArray(),anchor.toArray(),.1);
  cable.userData.visualDetail=true;
 }
}
function addRaceObstacle(p,z){
 const lane=obstacleLane(z,onlineRace.laps);
 if(lane===undefined)return;
 const mark=pos(z+5,lane,.46);
 const barrier=box(p,mm(0xe95c20),mark.x,mark.y,mark.z,1.5,.92,1.3);
 barrier.rotation.y=-Math.atan(slope(z+5));
 const stripe=box(p,mm(0xffdf86),mark.x,mark.y+.49,mark.z,1.48,.07,1.28);
 stripe.rotation.y=barrier.rotation.y;stripe.userData.visualDetail=true;
}
const stationMaterials=new Map();
let padLayout=[],padStates=new WeakMap();
let padMaterials=null;
function getPadMaterials(){return padMaterials??={
 boost:[new THREE.MeshBasicMaterial({color:0x166d47,side:THREE.DoubleSide}),new THREE.MeshBasicMaterial({color:0xb1ff8e,side:THREE.DoubleSide})],
 slow:[new THREE.MeshBasicMaterial({color:0x9a3138,side:THREE.DoubleSide}),new THREE.MeshBasicMaterial({color:0xffda93,side:THREE.DoubleSide})]
};}
function addPadChunk(group,z){
 for(const p of padLayout){
  if(z<p.start||z+STEP>p.end)continue;
  const [base,ink]=getPadMaterials()[p.kind],surface=strip(group,base,p.x-p.half,p.x+p.half,z);
  surface.position.y=.065;surface.castShadow=false;surface.userData.visualDetail=true;surface.userData.racePad=p.kind;
  // Two distinct directional chevrons or transverse caution bars on each 10m segment.
  const vertices=[],indices=[];
  const quad=(points)=>{const n=vertices.length/3;for(const [d,x] of points)vertices.push(...pos(d,x,.09).toArray());indices.push(n,n+1,n+2,n,n+2,n+3);};
  for(const d of [z+2,z+6]){
   if(p.kind==='boost'){
    quad([[d,p.x-1],[d+1.7,p.x],[d+2.25,p.x],[d+.55,p.x-1]]);
    quad([[d,p.x+1],[d+1.7,p.x],[d+2.25,p.x],[d+.55,p.x+1]]);
   }else quad([[d,p.x-1],[d,p.x+1],[d+.55,p.x+1],[d+.55,p.x-1]]);
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();
  const marking=mesh(geo,ink,group);marking.castShadow=false;marking.userData.groundStrip=true;marking.userData.visualDetail=true;marking.userData.racePad=p.kind;
 }
}
function riderPad(r,d0,x0,y0,dt,blocked=false){
 if(!padLayout.length)return null;
 let state=padStates.get(r);if(!state){state=padState();padStates.set(r,state);}
 const result=padStep(padLayout,state,{d:d0,x:x0,y:y0},{d:r.d,x:r.x,y:r===player?jumpY:r.airY||0},r.v,dt,blocked||!!r.down);
 r.v=result.speed;
 if(result.hit&&r===player){const boost=result.hit.kind==='boost';say(boost?'⚡ 加速地板！':'减速地板 · 继续冲刺！');tone(boost?360:260,boost?880:115,.19,.07,boost?'triangle':'sine');}
 return result.hit;
}

function addWorldStationChunk(p,z){
 const station=worldRide.stations.find(s=>z>=s.start&&z+STEP<=s.end);if(!station)return;
 let mat=stationMaterials.get(station.color);if(!mat){mat=new THREE.MeshBasicMaterial({color:station.color,side:THREE.DoubleSide});stationMaterials.set(station.color,mat);}
 for(const x of [station.x-station.half,station.x+station.half]){
  const o=strip(p,mat,x-.12,x+.12,z);o.position.y=.11;o.userData.visualDetail=true;
 }
 if((z-station.start)%20===0){
  const pts=[pos(z+.8,station.x-station.half,.12),pos(z+.8,station.x+station.half,.12),pos(z+1.4,station.x-station.half,.12),pos(z+1.4,station.x+station.half,.12)];
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pts.flatMap(v=>v.toArray()),3));geo.setIndex([0,1,2,1,3,2]);geo.computeVertexNormals();const o=mesh(geo,mat,p);o.castShadow=false;o.userData.groundStrip=true;o.userData.visualDetail=true;
 }
}
function updateWorldRide(previousD){
 if(!worldRide?.stations.length)return;
 const hit=stationStep(worldRide.stations,worldRide.used,{d:player.d,previousD,x:player.x,speed:player.v,air:jumpY,boost:boostActive,down:player.down,nitro});
 if(hit){nitro=hit.nitro;say(hit.station.label+' · 氮气 +'+Math.round(hit.gain));beep(660);}
 const z=worldRide.stations.find(s=>!worldRide.used.has(s.id)&&player.d>=s.start-180&&player.d<s.end);
 const hud=$('worldRideHUD');hud.hidden=!z;
 if(z){const text=z.label+' · '+(player.d<z.start?Math.ceil(z.start-player.d)+'m · ':'')+stationHint(z);if(hud.textContent!==text)hud.textContent=text;}
}
function createChunk(z,target=chunks,parent=world){const begin=performance.now();let p=new THREE.Group();target.set(z,p);parent.add(p);try{if(onlineRace)addRaceObstacle(p,z);const crossing=crossingAt(raceTerrain.id,z+STEP/2);if(crossing){addCrossingChunk(p,z,crossing);return;}if(crossingAt(raceTerrain.id,z+STEP+.1))crossingLip(p,z+STEP-1);if(crossingAt(raceTerrain.id,z-.1))crossingLip(p,z+.6);if(extraMaps[mode]){extraChunk(p,z);addBranchChunk(p,z);addLandmarkChunk(p,z);finishMark(p,z);addSceneryChunk(p,z);return;}if(mode==="jungle"||(mode==="rift"&&z>=GATE)){jungleChunk(p,z);addBranchChunk(p,z);addLandmarkChunk(p,z);finishMark(p,z);addSceneryChunk(p,z);return;}strip(p,roadMat,-7,7,z);strip(p,grass,mode==='road'?-175:-70,-7,z);strip(p,sand,7,22,z);strip(p,water,22,200,z);for(let x of [-6.7,6.7]){let o=strip(p,line,x-.07,x+.07,z);o.position.y=.025}if(z%20===0){let o=strip(p,yellow,-.08,.08,z);o.position.y=.027}
 // 道路边界已处理护栏碰撞，避免弯道上的栏杆包围盒伸入车道。
 if(mode!=="road")for(const x of [-8,8]){
  const fork=branchAt(mode,z+STEP/2);
  if(fork&&Math.sign(x)===fork.side)continue;
  const a=pos(z,x,.55),b=pos(z+STEP,x,.55);
  Object.assign(rod(p,rail,a.toArray(),b.toArray(),.09).userData,{visualDetail:true,staticDecor:true});
  Object.assign(rod(p,rail,pos(z,x).toArray(),a.toArray(),.07).userData,{visualDetail:true,staticDecor:true});
 }
if(z%30===0){let a=pos(z,-12-seeded(z)*15);tree(p,a.x,a.y,a.z,2+seeded(z+1)*2);let h=pos(z,-45);mesh(new THREE.ConeGeometry(16+seeded(z+2)*18,18+seeded(z+3)*35,5),grass,p,h.x,h.y+8,h.z)}const routeZ=trackDistance(z);if(routeZ>3100&&routeZ<3500)addCoastalBridge(p,z);if(routeZ>1800&&routeZ<2130){let a=pos(z,0);box(p,rail,a.x-9,a.y+3,a.z,.6,6,STEP);box(p,rail,a.x+9,a.y+3,a.z,.6,6,STEP);box(p,mats.black,a.x,a.y+6,a.z,19,.6,STEP)}addBranchChunk(p,z);addLandmarkChunk(p,z);finishMark(p,z);addSceneryChunk(p,z);}finally{if(worldRide?.stations.length)addWorldStationChunk(p,z);if(padLayout.length)addPadChunk(p,z);batchStatic(p,o=>o.userData.groundStrip===true&&!o.userData.visualDetail);batchStatic(p,o=>o.userData.visualDetail===true&&o.userData.staticDecor===true);roadsideVolumes(p);perfStats.chunkMs+=performance.now()-begin;perfStats.chunkBuilds++;}}
// Destination geometry is prepared off-scene, at most one chunk per rendered callback.
let portalStage=null,portalRetired=[],lastPortal=null;
function disposePortalGroup(o){o.traverse(q=>{q.geometry?.dispose();contactLatch.delete(q);});}
function clearPortalWork(){if(portalStage){for(const o of portalStage.chunks.values())disposePortalGroup(o);portalStage=null;}for(const o of portalRetired)disposePortalGroup(o);portalRetired=[];lastPortal=null;}
function schedulePortal(dest,at){
 riftDest=dest;riftAt=at;prepareWorldSurfaces(riftDest);
 gate.position.copy(pos(at,0,5));gate.rotation.y=-Math.atan(slope(at));
 const first=Math.floor(at/STEP)*STEP-STEP*10,last=Math.floor(at/STEP)*STEP+STEP*22;
 portalStage={dest,at,root:new THREE.Group(),chunks:new Map(),next:first,last,announced:false};
}
function portalWork(){
 // Old groups are detached at the transition; dispose a bounded batch on later frames.
 const until=performance.now()+1;
 for(let i=0;i<4&&portalRetired.length&&(i===0||performance.now()<until);i++)disposePortalGroup(portalRetired.shift());
 if(!portalStage||portalStage.next>portalStage.last||(!running||paused||finished))return;
 if(perfStats.chunkMs>workBudget.chunkMs&&player.d<portalStage.at-250)return;
 const s=portalStage,previous=mode;
 try{mode=s.dest;createChunk(s.next,s.chunks,s.root);s.next+=STEP;}finally{mode=previous;}
}
function commitPortalStage(){
 const begin=performance.now(),stage=portalStage;
 for(const o of chunks.values()){world.remove(o);portalRetired.push(o);}
 chunks.clear();chunkQueue=[];base=-999;
 if(stage&&stage.dest===mode){
  for(const [z,o] of stage.chunks){world.add(o);chunks.set(z,o);}
 }else if(stage){for(const o of stage.chunks.values())portalRetired.push(o);}
 portalStage=null;
 lastPortal={at:riftAt,reused:chunks.size,missingCritical:chunkPlan(chunks,player.d,STEP,COUNT).critical.length,swapMs:performance.now()-begin};
}
function build(d){const start=Math.floor(d/STEP)*STEP-STEP*10;if(start!==base||chunks.size===0){const plan=chunkPlan(chunks,d,STEP,COUNT);base=plan.start;for(const z of plan.evict){const o=chunks.get(z);world.remove(o);o.traverse(q=>{if(q.geometry)q.geometry.dispose();contactLatch.delete(q)});chunks.delete(z);}for(const z of plan.critical)createChunk(z);chunkQueue=plan.pending;}if(!chunkDrained){chunkDrained=true;drainChunks(chunkQueue,createChunk,()=>performance.now(),workBudget.chunkMs,workBudget.chunkMax);}}

const traffic=Array.from({length:14},(_,i)=>{let root=new THREE.Group();scene.add(root);let m=new THREE.MeshStandardMaterial({color:[0x335a88,0xaab0b5,0x903c32][i%3],metalness:.34,roughness:.43});box(root,m,0,.65,0,1.8,.85,3.7);box(root,mats.glass,0,1.3,.15,1.5,.65,1.9);for(let s of [-1,1])for(let z of [-1.15,1.15]){let w=mesh(new THREE.CylinderGeometry(.36,.36,.26,16),mats.rubber,root,s*.92,.35,z);w.rotation.z=Math.PI/2}for(let s of [-1,1])box(root,mats.red,s*.62,.75,1.87,.32,.18,.05);if(i>0&&i%3===0){box(root,m,0,1.65,.55,2.5,1.7,3.4);box(root,mats.glass,0,1.45,-1.65,2.1,.7,.9);root.scale.z=1.2;}return {root,d:0,x:0,v:0,truck:i>0&&i%3===0}});const police=traffic[0];police.root.children[0].material=new THREE.MeshStandardMaterial({color:0xeeeeee});const blue=new THREE.MeshStandardMaterial({color:0x166aff,emissive:0x166aff}),red=new THREE.MeshStandardMaterial({color:0xff2020,emissive:0xff2020});box(police.root,blue,-.37,1.73,0,.65,.16,.24);box(police.root,red,.37,1.73,0,.65,.16,.24);const siren=new THREE.PointLight(0x2266ff,0,18);siren.visible=false;police.root.add(siren);siren.position.y=2;for(const r of traffic)batchStatic(r.root,()=>true);
const barricade=new THREE.Group();scene.add(barricade);const orange=new THREE.MeshStandardMaterial({color:0xff7820});for(let x of [-2,0,2]){box(barricade,orange,x,.65,0,1.7,.45,.3);for(let u of [-.65,.65])box(barricade,mats.black,x+u,.35,0,.12,.7,.5)}barricade.visible=false;
const rainGeo=new THREE.BufferGeometry(), rainData=new Float32Array(1800*6);rainGeo.setAttribute('position',new THREE.BufferAttribute(rainData,3));const rain=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({color:0xc7e6ff,transparent:true,opacity:.38}));rain.frustumCulled=false;scene.add(rain);rain.visible=false;
// Source lights retain authored transforms/colors but are not submitted themselves.
const pointSlots=Array.from({length:2},()=>{const light=new THREE.PointLight(0xffffff,0,5,2);light.visible=false;scene.add(light);return light;});
const lightPosition=new THREE.Vector3(),lightSources={boost:boostLight,gate:gateLight,siren};
let selectedLights=[];
function updatePointSlots(){
 const distance=o=>o.getWorldPosition(lightPosition).distanceTo(camera.position);
 selectedLights=pointLightSelection({boost:boostFX.visible,gate:gate.visible,gateDistance:gate.visible?distance(gateLight):Infinity,siren:police.root.visible&&wanted>0,sirenDistance:police.root.visible&&wanted>0?distance(siren):Infinity},lightBudget.pointSlots);
 for(let i=0;i<pointSlots.length;i++){const slot=pointSlots[i],source=lightSources[selectedLights[i]];slot.visible=!!source&&i<lightBudget.pointSlots;if(!source){slot.intensity=0;continue;}source.getWorldPosition(slot.position);slot.color.copy(source.color);slot.intensity=source.intensity;slot.distance=source.distance;slot.decay=source.decay;}
}
const headlamp=new THREE.SpotLight(0xffefd0,0,100,.40,.5,1);scene.add(headlamp,headlamp.target);
let save=cleanSave({});try{Object.assign(save,cleanSave(JSON.parse(localStorage.getItem('roadfury8')||'{}')))}catch{}for(const k of ['cash','level','stage'])save[k]=Number.isFinite(save[k])?Math.max(0,Math.floor(save[k])):0;save.level=Math.min(5,save.level);function persist(){if(qaMode)return true;try{localStorage.setItem('roadfury8',JSON.stringify(save));globalThis.roadSaveStatus?.(true);return true}catch{globalThis.roadSaveStatus?.(false);return false}}function garage(){
 const level=save.level+1,max=level===6,cost=300*level,affordable=save.cash>=cost,button=$('upgrade');
 $('garage').textContent=`奖金 \u0024${save.cash} · 引擎 Lv.${level} · 赛事 ${save.stage+1}`;
 $('wardrobeLabel').textContent='车库 · 强化 Lv.'+level;
 $('engineLevel').textContent=`Lv.${level} / 6`;$('engineTrack').setAttribute('aria-valuenow',String(level));
 for(const [i,segment] of [...$('engineTrack').children].entries())segment.classList.toggle('filled',i<level);
 $('engineBalance').textContent=`持有奖金 \u0024${save.cash}`+(max?'':` · 升级费用 \u0024${cost}`);
 const stats=mountBalance(save.vehicle);$('engineStats').textContent=`平路理论极速 ${Math.round((72+save.level*3)*stats.speed*3.6)} km/h · 基础加速度 ${+((13+save.level)*stats.accel).toFixed(2)} m/s²`;
 button.disabled=!window.roadEngineReady||max||!affordable;button.textContent=max?'已达到最高等级':`强化至 Lv.${level+1} · \u0024${cost}`;
 $('engineStatus').textContent=!window.roadEngineReady?'等待引擎加载':max?'MAX · 引擎已满级':affordable?'强化后极速与加速能力提升':`还需 \u0024${cost-save.cash} 奖金，参加单机比赛赚取`;
}
$('upgrade').onclick=e=>{
 const cost=300*(save.level+1);
 if(!window.roadEngineReady||save.level>=5||save.cash<cost)return;
 save.cash-=cost;save.level++;persist();garage();
 $('engineStatus').textContent=`强化成功！Lv.${save.level+1}`+(save.level===5?' · MAX':' · 动力提升');
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('engineUpgrade').animate?.([{boxShadow:'0 0 24px #ffc768b0'},{boxShadow:'0 0 0 #ffc76800'}],{duration:520,easing:'ease-out'});
 if(e.isTrusted&&!muted&&!document.hidden&&audioVolumes.effectsVolume>0){try{sound();if(effectsBus){effectsBus.gain.setTargetAtTime(audioVolumes.effectsVolume/80,audio.currentTime,.02);tone(220,440,.16,.08,'triangle');tone(440,660,.15,.09,'triangle',.11);tone(660,880,.22,.08,'sine',.21);}}catch{/* Audio failure must not roll back a completed purchase. */}}
};garage();let wanted=0,roadblocks=new Set();

const outfits=[{id:'classic',name:'经典骑手',color:0x222934,accent:0xe93a26},{id:'tiga',name:'筑基不及格',color:0x425f79,accent:0xd8bc7b,bio:'炼气三百年，驾照一次过'},{id:'tinky',name:'芋圆大仙',color:0x8568ae,accent:0xf4c9a2,bio:'紫薯成精，快乐巡航'},{id:'dipsy',name:'摸鱼宗主',color:0x287d83,accent:0xf1d48c,bio:'上班摸鱼，下班追风'},{id:'lala',name:'脆皮大学生',color:0xe4b94e,accent:0xf9eee0,bio:'一碰就碎，照样冲线'},{id:'po',name:'干饭战神',color:0xd96635,accent:0xf7e4ad,bio:'油门到底，饭碗不倒'},{id:'moon',name:'月下剑客',color:0x293754,accent:0xd1c9f0,bio:'月色为刃，公路为江湖'},{id:'wukong',name:'御风散修',color:0x637a55,accent:0xe0ab65,bio:'御风不御剑，骑车也飞升'},{id:'spider',name:'键盘侠',color:0x46506c,accent:0x57d4c7,bio:'网上重拳，路上稳健'},{id:'iron',name:'牛马机甲',color:0x596d7d,accent:0xffa64d,bio:'打工续航，周末解放'},{id:'panda',name:'熊猫',color:0xf5f5ef,accent:0x161c23},{id:'ember',name:'赤焰',color:0x34333c,accent:0xe84942,female:true,skin:0xe6b18f,hair:0x29232b,eye:0x554034,style:'crop',face:.166,jaw:.83,torso:.238,limb:.86},{id:'silver',name:'银翼',color:0xdbe5ed,accent:0x4ccde6,female:true,skin:0xf1c9b4,hair:0xbfcbd8,eye:0x527b99,style:'bob',face:.158,jaw:.76,torso:.225,limb:.82},{id:'dune',name:'荒野旅者',color:0x725747,accent:0xe6b56a,female:true,skin:0xc79069,hair:0x664132,eye:0x65482e,style:'pony',face:.174,jaw:.88,torso:.257,limb:.95},{id:'azure',name:'青鸾',color:0x234c49,accent:0x8fdbbe,female:true,skin:0xf0c7a7,hair:0x25252d,eye:0x3b302a,style:'bun',face:.161,jaw:.79,torso:.231,limb:.84},{id:'night',name:'夜莺',color:0x30283d,accent:0xb284e4,female:true,skin:0xd4a18c,hair:0x583b73,eye:0x583c60,style:'sweep',face:.169,jaw:.82,torso:.244,limb:.9},{id:'frost',name:'凛冬',color:0x496784,accent:0xd9f0f8,female:true,skin:0xf2c7ad,hair:0xc3a16c,eye:0x597c91,style:'braid',face:.172,jaw:.86,torso:.265,limb:.94}];
const themes={classic:[0x245dff,0x29dfff,'#80d9ff'],tiga:[0xe7a91f,0xffe57b,'#ffe17b'],tinky:[0x8844ff,0xe39cff,'#ddaaff'],dipsy:[0x19b850,0xaaff62,'#aaff75'],lala:[0xffa522,0xfff17a,'#fff17a'],po:[0xff2353,0xffad56,'#ff9a88'],moon:[0xf52b9f,0xffb8ef,'#ffb8ef'],wukong:[0xf08c11,0xffed85,'#ffcf60'],spider:[0x235cff,0xef4257,'#e4edff'],iron:[0x168bff,0xb8faff,'#a6faff'],panda:[0x25a45f,0xd9ffbf,'#aaffbc'],ember:[0xe84942,0xe84942,'#e84942'],silver:[0x4ccde6,0x4ccde6,'#4ccde6'],dune:[0xe6b56a,0xe6b56a,'#e6b56a'],azure:[0x8fdbbe,0x8fdbbe,'#8fdbbe'],night:[0xb284e4,0xb284e4,'#b284e4'],frost:[0xd9f0f8,0xd9f0f8,'#d9f0f8']};
let activeTheme=themes.classic;
const boostColorA=new THREE.Color(),boostColorB=new THREE.Color();const particleGeo=new THREE.BufferGeometry(), particleData=new Float32Array(60*3),particleColors=new Float32Array(60*3);particleGeo.setAttribute('position',new THREE.BufferAttribute(particleData,3));particleGeo.setAttribute('color',new THREE.BufferAttribute(particleColors,3));const costumeParticles=new THREE.Points(particleGeo,new THREE.PointsMaterial({size:.105,vertexColors:true,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false}));costumeParticles.frustumCulled=false;boostFX.add(costumeParticles);
// Neutral glow texture permits tinting without retaining a blue cast.
const ng=gc.createRadialGradient(64,64,0,64,64,64);ng.addColorStop(0,'white');ng.addColorStop(.25,'rgba(255,255,255,.7)');ng.addColorStop(1,'rgba(255,255,255,0)');gc.clearRect(0,0,128,128);gc.fillStyle=ng;gc.fillRect(0,0,128,128);glowTex.needsUpdate=true;
function applyTheme(id){activeTheme=flameColors[cosmeticOptions(save.cosmetics).flame]||themes[id]||themes.classic;for(const j of jets){j.children[0].material.color.setHex(activeTheme[0]);j.children[1].material.color.setHex(activeTheme[1]);j.children[3].material.color.setHex(activeTheme[1]);}boostLight.color.setHex(activeTheme[1]);$('boostLabel').style.color=activeTheme[2];}
const originalRiderParts=[];player.rider.traverse(o=>{if(o.isMesh)originalRiderParts.push({o,m:o.material})});
const costume=new THREE.Group();player.upper.add(costume);let outfitMats=[],playerFineRider=null;
function outfitMaterial(color,metalness=0,emissive=0){let m=new THREE.MeshStandardMaterial({color,roughness:.45,metalness,emissive,emissiveIntensity:emissive?.65:0});outfitMats.push(m);return m;}
function dressRider(r,f,parts,costume,makeMat){
 // Restore original mesh proportions before applying an independent rider silhouette.
 for(const part of parts){const {o}=part;if(!part.baseScale)part.baseScale=o.scale.clone();o.scale.copy(part.baseScale);if(o.parent===r.upper){if(part.baseVisible===undefined)part.baseVisible=o.visible;o.visible=f.female?false:part.baseVisible;}if(f.female&&(r.riderLegs.includes(o)||o.parent===r.kickLeg||r.arms.some(a=>o.parent===a.arm))){o.scale.x*=f.limb;o.scale.z*=f.limb;if(o.geometry.type==='SphereGeometry')o.scale.y*=f.limb;}}

 if(f.id!=='classic'){const main=makeMat(f.color,f.id==='iron'?.55:.04),accent=makeMat(f.accent,.15);main.bumpMap=visualPack.fabric;main.bumpScale=f.id==='iron'?.002:.008;
 for(const {o,m} of parts){if(m===mats.black)o.material=main;else if(m===mats.glass)o.material=accent;else if(m!==mats.metal&&(o.parent===r.rider||o.parent===r.upper))o.material=accent;}}
 r.outfitLimb=f.limb||1;costumeDetail(f,costume,makeMat,r===player);if(r===player){playerFineRider=makeModelSculpt(costume,'rider',f);if(playerFineRider)playerFineRider.visible=renderSettings.q==='high';}
}
let temporaryOutfit=0,baseOutfit=null;
function setOutfit(id,temporary=false){clearOutfitPreview();setNextGen(nextGenPlayer,0);const f=outfits.find(x=>x.id===id)||outfits[0];nextGenClassic=f.id==='classic';if(!temporary){save.outfit=f.id;persist();}for(const {o,m} of originalRiderParts)o.material=m;for(const o of [...costume.children]){costume.remove(o);o.traverse(q=>q.geometry?.dispose())}outfitMats.forEach(m=>m.dispose());outfitMats=[];
dressRider(player,f,originalRiderParts,costume,outfitMaterial);player.showHead=costume.getObjectByName('riderShowHead');refreshNextGenPlayer();
if(player.mount?.custom&&!player.crash&&!player.down)applyCreativeRider(player,0,false);applyTheme(f.id);$('wardrobeLabel').textContent='车库 · 强化 Lv.'+(save.level+1);syncPortrait(f);$('outfitHUD').textContent='套装 · '+f.name;$('skinDesc').textContent=f.name+' · '+(f.bio||(f.female?'独立面部、发型与骑行装备':'专属氮气与战斗光效'))+' · 不影响车辆属性';document.querySelectorAll('[data-outfit]').forEach(b=>{let active=b.dataset.outfit===f.id;b.style.background=active?'#ffb53c':'#344354';b.style.color=active?'#111':'#fff';b.setAttribute('aria-pressed',String(active));});renderOutfitPreview();}
// Separate preview scene reuses model geometry/materials without modifying the actual rider.
const previewScene=new THREE.Scene(),previewCamera=new THREE.PerspectiveCamera(36,320/190,.1,30);previewCamera.position.set(.1,1.92,-2.1);previewCamera.lookAt(0,1.84,.03);previewScene.environment=visualPack.environment;const previewHemi=new THREE.HemisphereLight(0xffffff,0x8094b0,1.65);previewScene.add(previewHemi);const previewLight=new THREE.DirectionalLight(0xffffff,2.8);previewLight.position.set(-2.6,5,-3.5);const fillPreview=new THREE.DirectionalLight(0xb8d8ff,1.1);fillPreview.position.set(4,2,-3);const rimPreview=new THREE.DirectionalLight(0xffffff,1.2);rimPreview.position.set(1.8,2.4,2.8);previewScene.add(fillPreview);previewScene.add(previewLight);previewScene.add(rimPreview);let previewModel=null,previewRenderer=null,previewSpin=0,previewAngle=0,previewDrag=null,previewIdle=null,previewIdleTime=0,previewClock=0,previewGreetingAt=-Infinity,previewFraming=null,previewAssets=null,previewMountId=null,previewFineParts=[];
// The optional second GPU context is allocated only on the first actual garage visit.
let previewAttempted=false;
function ensurePreviewRenderer(){if(previewRenderer)return true;if(previewAttempted)return false;previewAttempted=true;try{previewRenderer=new THREE.WebGLRenderer({antialias:true,alpha:true});previewRenderer.setPixelRatio(Math.min(devicePixelRatio,2));previewRenderer.setSize(360,240);previewRenderer.toneMapping=THREE.ACESFilmicToneMapping;previewRenderer.toneMappingExposure=1.08;$('skinPreview').replaceChildren(previewRenderer.domElement);return true;}catch{previewRenderer?.dispose();previewRenderer=null;$('skinPreview').textContent='当前设备无法显示独立预览';return false;}}
function clearOutfitPreview(){setNextGen(nextGenPreview,0);nextGenPreview=[];previewMountId=null;previewFineParts=[];if(previewAssets){for(const g of previewAssets.geometries)g.dispose();for(const m of previewAssets.materials)m.dispose();previewAssets=null;}previewFraming=null;previewIdle=null;previewIdleTime=0;previewClock=0;previewGreetingAt=-Infinity;previewDrag=null;previewAccum=0;if(previewModel){previewScene.remove(previewModel);previewModel=null;}}
function renderOutfitPreview(){if(!$('wardrobe').open||!ensurePreviewRenderer())return;clearOutfitPreview();const whole=$('wardrobe').dataset.garageView!=='rider';const wanted=whole?(inspectedMount||player.mount.id):null;previewMountId=wanted;const independent=whole&&wanted!==player.mount.id;
 if(independent){const profile=mountProfile(wanted),model=new THREE.Group(),geometries=new Set(),materials=[];if(profile.custom){const mount=makeCreativeMount(wanted,player.paint,false);model.add(mount.root);makeModelSculpt(mount.root,wanted);mount.root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);});materials.push(...mount.materials);}else{for(const shell of player.bikeShell){const copy=shell.clone(true);copy.visible=true;model.add(copy);}player.wheels.forEach((wheel,i)=>{const copy=wheel.clone(true);copy.visible=profile.wheels[i];copy.position.y=.43;copy.rotation.set(0,0,0);model.add(copy);});const decor=new THREE.Group();addLegacyMountDecor(decor,wanted);makeModelSculpt(decor,wanted);model.add(decor);decor.traverse(o=>{if(o.geometry)geometries.add(o.geometry);});}previewAssets={geometries,materials};previewModel=model;}
 else previewModel=(whole?player.root:player.rider).clone(true);if(whole&&!independent){const remove=[];previewModel.traverse(o=>{if(o.isLight||o.name==='mountRaceBoost'||(o.isInstancedMesh&&o.name.startsWith('mountSpirit:')))remove.push(o)});for(const o of remove){o.removeFromParent();if(o.isInstancedMesh)o.dispose();}}const variants=collectNextGen(previewModel);setNextGen(variants,0);nextGenPreview=variants.filter(e=>e.recipe.family===wanted||(e.recipe.family==='rider'&&nextGenClassic&&!independent));setNextGen(nextGenPreview,nextGenTier(renderSettings.q,0,true));previewModel.getObjectByName('riderShowHead')?.rotation.set(0,0,0);previewModel.traverse(o=>{if(o.name.startsWith('rf-sculpt:')){previewFineParts.push(o);o.visible=modelSculptEnabled(renderSettings.q,0,true);}});previewModel.position.set(0,whole?0:-.05,0);previewModel.rotation.set(0,0,0);previewModel.scale.setScalar(1.03);previewIdle=whole?createMountIdleRig(previewModel,wanted):null;syncGarageGreeting();previewScene.add(previewModel);previewModel.updateMatrixWorld(true);
const bounds=new THREE.Box3();previewModel.traverseVisible(o=>{if(!o.isMesh)return;o.geometry.computeBoundingBox();const b=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);if(!whole){if(b.max.y<1.39)return;b.min.y=Math.max(b.min.y,1.39);}bounds.union(b);});if(bounds.isEmpty())bounds.set(new THREE.Vector3(-.36,1.46,-.34),new THREE.Vector3(.36,2.58,.56));previewFraming={whole,c:bounds.getCenter(new THREE.Vector3()),sz:bounds.getSize(new THREE.Vector3())};previewSpin=0;previewAngle=0;resizeOutfitPreview();}
// Layout changes (including greeting text wrapping) only reframe the existing clone.
function resizeOutfitPreview(){if(!$('wardrobe').open||!previewModel||!previewRenderer||!previewFraming)return;const {whole,c,sz}=previewFraming,host=$('skinPreview'),w=host.clientWidth||360,h=host.clientHeight||240;const ratio=garagePixelRatio(renderSettings.q,devicePixelRatio,roadViewport.mobile);if(previewRenderer.getPixelRatio()!==ratio)previewRenderer.setPixelRatio(ratio);previewRenderer.setSize(w,h,false);previewCamera.aspect=w/h;previewCamera.fov=whole?35:27;const dist=garageFitDistance(sz.x,sz.y,sz.z,previewCamera.aspect,previewCamera.fov,whole);previewCamera.position.set(c.x+(whole?dist*.55:.04),c.y+(whole?dist*.16:.02),c.z-dist*(whole?.83:1));previewCamera.lookAt(c.x,c.y+.01,c.z+.02);previewCamera.updateProjectionMatrix();previewRenderer.render(previewScene,previewCamera);}

// One small still per interval, using the existing garage context, never the live player or save.
function captureMountThumb(id){
 const profile=mountProfile(id),model=new THREE.Group(),owned=new Set();let custom=null;
 const size=previewRenderer.getSize(new THREE.Vector2()),ratio=previewRenderer.getPixelRatio(),visible=previewModel?.visible;
 try{
  if(profile.custom){custom=makeCreativeMount(id,player.paint,false);model.add(custom.root);custom.root.traverse(o=>{if(o.geometry)owned.add(o.geometry);});}
  else{
   for(const shell of player.bikeShell){const copy=shell.clone(true);copy.visible=true;model.add(copy);}
   player.wheels.forEach((wheel,i)=>{const copy=wheel.clone(true);copy.visible=profile.wheels[i];copy.position.y=.43;copy.rotation.set(0,0,0);model.add(copy);});
   const decor=new THREE.Group();addLegacyMountDecor(decor,id);model.add(decor);decor.traverse(o=>{if(o.geometry)owned.add(o.geometry);});
  }
  if(previewModel)previewModel.visible=false;previewScene.add(model);model.updateMatrixWorld(true);
  const bounds=new THREE.Box3();model.traverseVisible(o=>{if(!o.isMesh)return;o.geometry.computeBoundingBox();bounds.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));});
  if(bounds.isEmpty())throw Error('empty mount thumbnail');
  const c=bounds.getCenter(new THREE.Vector3()),s=bounds.getSize(new THREE.Vector3()),camera=new THREE.PerspectiveCamera(35,1.6,.1,40),d=garageFitDistance(s.x,s.y,s.z,1.6,35,true)*.88;
  camera.position.set(c.x+d*.73,c.y+d*.30,c.z-d*.61);camera.lookAt(c);previewRenderer.setPixelRatio(1);previewRenderer.setSize(160,100,false);previewRenderer.render(previewScene,camera);
  const url=previewRenderer.domElement.toDataURL('image/webp',.86);if(url.length<100||url.length>120000||!url.startsWith('data:image/'))throw Error('thumbnail encoding');
  mountThumbs.set(id,url);
 }finally{
  previewScene.remove(model);for(const geometry of owned)geometry.dispose();custom?.materials.forEach(m=>m.dispose());if(previewModel)previewModel.visible=visible;
  previewRenderer.setPixelRatio(ratio);previewRenderer.setSize(size.x,size.y,false);previewRenderer.renderLists.dispose();
 }
}
function mountThumbnailStep(dt){
 if(!$('wardrobe').open||$('wardrobe').dataset.garageView!=='vehicle'||document.hidden||previewDrag)return;
 mountThumbElapsed+=dt;if(mountThumbElapsed<.12)return;mountThumbElapsed=0;
 const card=[...mountCards.children].find(b=>!mountThumbs.has(b.dataset.mountId)&&!mountThumbFailures.has(b.dataset.mountId));if(!card)return;
 try{captureMountThumb(card.dataset.mountId);applyMountThumb(card);}catch{mountThumbFailures.add(card.dataset.mountId);}
}
function syncGarageGreeting(){const host=$('skinPreview'),tip=$('garagePreviewTip'),id=previewIdle?.id,g=mountGreeting(id),active=!!g&&previewClock-previewGreetingAt<g.duration;const line=active?g.line:g?mountIdleLine(id)+' · 轻点互动 / 拖动旋转':'拖动模型查看不同角度';if(tip&&tip.textContent!==line)tip.textContent=line;if(host){host.tabIndex=g?0:-1;if(g){host.setAttribute('role','button');host.setAttribute('aria-label',mountProfile(id).name+'：互动（Enter 或空格）');}else{host.removeAttribute('role');host.removeAttribute('aria-label');}}}
function greetMountSound(e){if(!e.isTrusted||qaMode||muted||document.hidden||$('wardrobe').dataset.garageView!=='vehicle'||audioVolumes.engineVolume<=0)return;sound();mountVoice?.greet(previewMountId||player.mount?.id);}
function greetMount(){if(!previewIdle||!$('wardrobe').open||document.hidden||!mountGreetingAllowed(previewIdle.id,previewClock,previewGreetingAt))return false;previewGreetingAt=previewClock;syncGarageGreeting();return true;}
function previewStep(dt){if(!previewRenderer||!previewModel||!$('wardrobe').open||document.hidden)return;previewAccum+=Math.max(0,Math.min(.1,dt));if(previewAccum<1/(roadViewport.handheld?($('frameLimit').value==='30'?12:18):24))return;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;const elapsed=previewAccum;previewAccum=0;mountThumbnailStep(elapsed);previewClock+=elapsed;if(!reduced){previewSpin+=elapsed*.9;previewIdleTime+=elapsed;}const age=previewClock-previewGreetingAt;const yaw=stepMountIdle(previewIdle,previewIdleTime,reduced,!!previewDrag,age);if(previewIdle&&age>=mountGreeting(previewIdle.id).duration)syncGarageGreeting();previewModel.rotation.y=previewAngle+(previewDrag||reduced?0:Math.sin(previewSpin)*.18)+yaw;const head=previewModel.getObjectByName('riderShowHead');if(head){const p=riderShowPose(previewIdle?.id||player.mount.id,previewIdleTime,{garage:true,greeting:!!previewIdle&&age<mountGreeting(previewIdle.id).duration,reduced:reduced||!!previewDrag});head.rotation.set(p.pitch,p.yaw,p.roll);}previewRenderer.render(previewScene,previewCamera);}
new ResizeObserver(resizeOutfitPreview).observe($('skinPreview'));
$('wardrobe').addEventListener('garageviewchange',renderOutfitPreview);
const previewHost=$('skinPreview');
previewHost.addEventListener('pointerdown',e=>{
 if(!previewModel||e.button!==0)return;
 if(previewDrag){previewDrag.cancelled=true;return;}
 if(!e.isPrimary)return;
 const p=roadViewport.point(e.clientX,e.clientY);previewDrag={id:e.pointerId,x:p.x,startX:p.x,startY:p.y,travel:0,at:performance.now(),moved:false,cancelled:false};
 previewHost.setPointerCapture(e.pointerId);
});
function trackPreviewPointer(e){
 if(previewDrag?.id!==e.pointerId)return;
 const p=roadViewport.point(e.clientX,e.clientY),d=previewDrag;
 d.travel=Math.max(d.travel,Math.hypot(p.x-d.startX,p.y-d.startY));
 if(d.travel>8){previewAngle+=(p.x-(d.moved?d.x:d.startX))*.012;d.moved=true;}
 else if(d.moved)previewAngle+=(p.x-d.x)*.012;
 d.x=p.x;
}
previewHost.addEventListener('pointermove',trackPreviewPointer);
previewHost.addEventListener('pointerup',e=>{
 if(previewDrag?.id!==e.pointerId)return;
 trackPreviewPointer(e);const d=previewDrag;previewDrag=null;
 if(!d.cancelled&&!d.moved&&garageTap(d.travel,(performance.now()-d.at)/1000)){greetMount();greetMountSound(e);}
});
for(const event of ['pointercancel','lostpointercapture'])previewHost.addEventListener(event,e=>{if(previewDrag?.id===e.pointerId)previewDrag=null;});
previewHost.addEventListener('keydown',e=>{if(!previewModel||$('wardrobe').dataset.garageView!=='vehicle'||!['Enter',' '].includes(e.key))return;e.preventDefault();e.stopPropagation();if(!e.repeat){greetMount();greetMountSound(e);}});

for(const b of document.querySelectorAll('[data-outfit]'))b.onclick=()=>setOutfit(b.dataset.outfit);setOutfit(pendingOutfit||save.outfit||'classic');$('wardrobeOpen').onclick=()=>{if(!$('wardrobe').open)$('wardrobe').showModal();renderOutfitPreview()};$('wardrobeClose').onclick=()=>$('wardrobe').close();$('wardrobe').addEventListener('close',()=>{if($('wardrobe').open)return;mountVoice?.stop();inspectedMount=null;syncMountBrowser();clearOutfitPreview();previewRenderer?.renderLists.dispose();});$('wardrobe').addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation()});


function assignRivals(remote=null){const pool=outfits.filter(f=>f.id!==save.outfit&&f.id!=='classic');for(let i=pool.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}(remote?rivals.slice(0,remote.length):rivals).forEach((r,i)=>{if(!r.originalParts){r.originalParts=[];r.rider.traverse(o=>{if(o.isMesh)r.originalParts.push({o,m:o.material})});r.costume=new THREE.Group();r.upper.add(r.costume);r.costumeMats=[];r.paintParts=[];r.body.traverse(o=>{if(o.isMesh&&o.material===r.paint)r.paintParts.push(o)});}for(const {o,m} of r.originalParts)o.material=m;for(const o of [...r.costume.children]){r.costume.remove(o);o.traverse(q=>q.geometry?.dispose())}r.costumeMats.forEach(m=>m.dispose());r.costumeMats=[];const f=remote?(outfits.find(o=>o.id===remote[i].outfit)||outfits[0]):pool[i%pool.length];r.personality=tactics[i%tactics.length];resetRivalBoost(r,i);r.profile=[i<3?"领跑":i<8?"精英":i<15?"主力":"追赶",i<3?76:i<8?66:i<15?58:54,r.personality.attack,1+i%2];r.displayName=f.name+" #"+(i+1);r.labelColor=themes[f.id][2];dressRider(r,f,r.originalParts,r.costume,(color,metalness=0,emissive=0)=>{let m=new THREE.MeshStandardMaterial({color,roughness:.45,metalness,emissive,emissiveIntensity:emissive?.65:0});r.costumeMats.push(m);return m});if(r.paintParts.length)r.paintParts[0].material.color.setHex(f.accent);r.weapon=r.profile[3];r.cooldown=0;});}
const rivalLabels=document.createElement('div');rivalLabels.id='rivalLabels';document.body.appendChild(rivalLabels);
const labels=rivals.map(()=>{const el=document.createElement('div');el.className='rivalLabel';rivalLabels.appendChild(el);return el});const labelVec=new THREE.Vector3();
function updateRivalLabels(now,manual=false){
 const state=running&&!finished&&!paused;if(!presentationDue(now,lastLabels,workBudget.labelMs,manual||state!==lastLabelState))return;lastLabels=now;lastLabelState=state;
 camera.updateMatrixWorld();
 const w=roadViewport.width,h=roadViewport.height,maxDist=mobile?32:45,maxLabels=mobile?3:5,font=mobile?10:11, candidates=[];
 if(running&&!finished&&!paused)rivals.forEach((r,i)=>{
  const gap=r.d-player.d,distance=Math.hypot(gap,r.x-player.x);
  if(r.down||!r.root.visible||gap< -4||distance>=maxDist)return;
  labelVec.copy(r.root.position);labelVec.y+=3.05;labelVec.project(camera);
  if(labelVec.z< -1||labelVec.z>1||Math.abs(labelVec.x)>1||Math.abs(labelVec.y)>1)return;
  const x=(labelVec.x*.5+.5)*w,y=(.5-labelVec.y*.5)*h,name=(r.displayName||'')+(!onlineRace&&r.personality?' · '+r.personality.name.slice(0,-1):''),half=Math.max(13,Array.from(name).length*font*.53+3);
  if(!name||y<75||y>h*.80||x-half<w*.13||x+half>w*.87)return;
  const alpha=.78*(1-Math.max(0,distance-9)/(maxDist-9));if(alpha<.13)return;
  candidates.push({i,x,y,name,alpha,distance,half});
 });
 candidates.sort((a,b)=>a.distance-b.distance);const shown=[],visible=new Set();
 for(const c of candidates){
  if(shown.length>=maxLabels)break;
  if(shown.some(a=>Math.abs(a.x-c.x)<a.half+c.half+6&&Math.abs(a.y-c.y)<font+7))continue;
  const e=labels[c.i];e.style.left=c.x+'px';e.style.top=c.y+'px';e.style.opacity=c.alpha.toFixed(2);if(e.textContent!==c.name)e.textContent=c.name;if(e.style.display!=='block')e.style.display='block';shown.push(c);visible.add(c.i);
 }
 labels.forEach((e,i)=>{if(!visible.has(i)&&e.style.display!=='none')e.style.display='none'});
}

const JUMP_COST=15;
let mobile=roadViewport.mobile;addEventListener('gamecontrolchange',()=>{mobile=roadViewport.mobile;clearControls();quality();});$('autoGas').checked=retained.autoGas??false;let joyX=0,joyY=0,joyPointer=null;let worldRide=null,practice=null,practiceRestore=null,touchFeedbackState=null;let survivalLast=0,survivalCaught=false;let raceType='item',difficulty=1,trap=0,shield=0,mega=0,coinBoost=0,trafficGrace=0;let keys={},running=false,paused=false,finished=false,nitro=100,kills=0,weapon=2,flash=0,notice=0,muted=retained.muted??false,audio,osc,gain;let soundtrack=null,engineBus=null,effectsBus=null,mountVoice=null;let audioMaster,engineFilter,engineSub,windGain,windFilter,noiseBuffer,boostSound,jetTone,jetOvertone,jetAir,jetFilter,lastWarn=0,lastBoost=false,lastJump=false,nextAmbience=0;
let localEffects=null,tireGain=null,tireFilter=null,mountAudioId='',mountAudioCueAt=-Infinity;
let rivalAudio=[],voiceUpdate=-Infinity;const engineEvents={active:false,at:-Infinity,gear:0,throttle:0};
function setupRivalAudio(){for(let i=0;i<3;i++){const o=audio.createOscillator(),g=audio.createGain(),f=audio.createBiquadFilter(),pan=audio.createStereoPanner?.();o.type='triangle';g.gain.value=0;f.type='lowpass';f.frequency.value=420;o.connect(f).connect(g);if(pan)g.connect(pan).connect(effectsBus);else g.connect(effectsBus);o.start();rivalAudio.push({o,g,pan});}}
function spatialAudio(active,t){if(!active){for(const a of rivalAudio)a.g.gain.setTargetAtTime(0,t,.06);voiceUpdate=-Infinity;return;}if(t-voiceUpdate<.09)return;voiceUpdate=t;const voices=nearbyVoices(player,rules.rivals?rivals:[]);rivalAudio.forEach((a,i)=>{const v=voices[i];a.g.gain.setTargetAtTime(v?.gain||0,t,.08);if(v){a.o.frequency.setTargetAtTime(v.hz,t,.08);a.pan?.pan.setTargetAtTime(v.pan,t,.08);}});}
const cockpit=document.createElement('div');cockpit.id='riderInstruments';cockpit.hidden=true;cockpit.innerHTML='<div class="instrument-top"><b id="cockpitGear">N</b><strong id="cockpitSpeed">0</strong><small>KM/H</small></div><div class="instrument-rpm"><i id="cockpitRPMBar"></i></div><small id="cockpitRPM">2400 RPM</small>';document.body.append(cockpit);let cockpitAt=-Infinity;
function updateCockpit(visible,now){cockpit.hidden=!visible;if(!visible||now-cockpitAt<80)return;cockpitAt=now;const throttle=keys.s||keys.arrowdown||joyY>0||padInput.brake>0?0:keys.w||keys.arrowup||$('autoGas').checked?1:Math.max(0,-joyY,padInput.throttle);const read=cockpitReadout(player.v,engineMix(player.v,throttle,boostActive,!!player.down));$('cockpitGear').textContent=read.gear;$('cockpitSpeed').textContent=read.speed;$('cockpitRPM').textContent=read.rpm+' RPM';$('cockpitRPMBar').style.width=(read.fraction*100)+'%';}

function sound(){try{if(audio){if(audio.state==='suspended')audio.resume().catch(()=>{});return;}const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audio=new AC();audioMaster=audio.createGain();audioMaster.gain.value=.65;let limiter=audio.createDynamicsCompressor();audioMaster.connect(limiter).connect(audio.destination);engineBus=audio.createGain();effectsBus=audio.createGain();engineBus.connect(audioMaster);effectsBus.connect(audioMaster);engineBus.gain.value=1;effectsBus.gain.value=1;soundtrack=createSoundtrack(audio,audioMaster);mountVoice=createMountVoice(audio,engineBus);localEffects=makeEffects(audio,effectsBus);noiseBuffer=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);let data=noiseBuffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;osc=audio.createOscillator();osc.type='sawtooth';engineSub=audio.createOscillator();engineSub.type='triangle';engineFilter=audio.createBiquadFilter();engineFilter.type='lowpass';gain=audio.createGain();gain.gain.value=0;osc.connect(engineFilter);engineSub.connect(engineFilter);engineFilter.connect(gain).connect(engineBus);osc.start();engineSub.start();let wind=audio.createBufferSource();wind.buffer=noiseBuffer;wind.loop=true;windFilter=audio.createBiquadFilter();windFilter.type='bandpass';windFilter.Q.value=.6;windGain=audio.createGain();windGain.gain.value=0;wind.connect(windFilter).connect(windGain).connect(effectsBus);wind.start();const tire=audio.createBufferSource();tire.buffer=noiseBuffer;tire.loop=true;tireFilter=audio.createBiquadFilter();tireFilter.type="bandpass";tireFilter.Q.value=.9;tireGain=audio.createGain();tireGain.gain.value=0;tire.connect(tireFilter).connect(tireGain).connect(effectsBus);tire.start();let n=audio.createBufferSource();n.buffer=noiseBuffer;n.loop=true;jetFilter=audio.createBiquadFilter();jetFilter.type='bandpass';jetFilter.Q.value=.65;jetFilter.frequency.value=750;let low=audio.createBiquadFilter();low.type='lowpass';low.frequency.value=1600;jetAir=audio.createGain();jetAir.gain.value=.24;boostSound=audio.createGain();boostSound.gain.value=0;n.connect(jetFilter).connect(low).connect(jetAir).connect(boostSound);n.start();jetTone=audio.createOscillator();jetTone.type='sine';jetTone.frequency.value=180;let jg=audio.createGain();jg.gain.value=.65;jetTone.connect(jg).connect(boostSound);jetTone.start();jetOvertone=audio.createOscillator();jetOvertone.type='sine';jetOvertone.frequency.value=360;let og=audio.createGain();og.gain.value=.16;jetOvertone.connect(og).connect(boostSound);jetOvertone.start();boostSound.connect(engineBus);setupRivalAudio();audio.resume().catch(()=>{});}catch(e){console.warn('Audio unavailable',e);}}
function tone(f,to,d=.15,vol=.10,type='triangle',delay=0,bus=effectsBus){if(!audioMaster||muted||document.hidden)return;let t=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(15,to),t+d);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(bus||audioMaster);o.start(t);o.stop(t+d+.02);}
function noise(d=.2,vol=.15,f=900,to=200,delay=0){if(!audioMaster||muted||document.hidden)return;let t=audio.currentTime+delay,n=audio.createBufferSource(),g=audio.createGain(),q=audio.createBiquadFilter();n.buffer=noiseBuffer;q.type='bandpass';q.Q.value=.7;q.frequency.setValueAtTime(f,t);q.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+d);n.connect(q).connect(g).connect(effectsBus||audioMaster);n.start(t);n.stop(t+d);}
function beep(f=120){if(!muted&&!document.hidden&&((f===650&&localEffects?.('pickup',.40))||(f===85&&localEffects?.('impact',.35))))return;if(f===220){noise(.18,.17,weapon===2?5000:1800,450);if(weapon===2)tone(1800,750,.13,.06,'triangle');}else if(f===85){noise(.13,.25,1800,250);tone(130,38,.16,.18,'triangle');}else if(f===86){noise(.13,.12,3400,650);tone(980,390,.10,.055,'triangle');}else if(f===87){noise(.15,.13,2400,300);tone(420,820,.13,.06,'triangle');}else if(f===88){tone(620,380,.12,.045,'sine');}else if(f===89){noise(.12,.035,1500,450);}else if(f===48||f===60){if(audio&&audio.currentTime-lastWarn<.09)return;lastWarn=audio?.currentTime||0;noise(.35,.24,1200,90);tone(85,25,.35,.20,'triangle');}else if(f===350){tone(180,850,.25,.12);noise(.22,.09,500,2400);}else if(f===650){tone(660,660,.12,.10);tone(880,880,.13,.10,'sine',.09);tone(1320,1320,.16,.08,'sine',.18);}else if(f===420){[440,660,880].forEach((x,i)=>tone(x,x,.19,.10,'triangle',i*.13));}else if(f===65){tone(90,32,.65,.19,'sawtooth');noise(.6,.10,500,130);}else tone(f,Math.max(35,f*.6),.18,.09);}
function say(s){$('msg').textContent=s;notice=1.5;if(s==='GO!'){[330,440,660].forEach((f,i)=>tone(f,f,.16,.12,'triangle',i*.12));}else if(/穿越 ·/.test(s)){noise(.7,.15,400,4500);tone(140,1200,.55,.12);}else if(/囚笼|冰冻|炸弹爆发/.test(s)){tone(550,95,.35,.12,'square');}else if(/成功避|解除|COMBO/.test(s)){tone(740,990,.22,.08);}}
const audioVolumes={...audioDefaults};for(const id of Object.keys(audioDefaults)){audioVolumes[id]=retained[id]??audioDefaults[id];$(id).value=audioVolumes[id];$(id).addEventListener('input',()=>{audioVolumes[id]=Number($(id).value);retain({[id]:audioVolumes[id]});if(!muted&&id==='musicVolume'&&audioVolumes[id]>0)sound();});}

 // Reuse the existing effects bus and mute/volume preferences; no extra AudioContext.
 let lastMenuCue=-Infinity;
 window.roadMenuSound=kind=>{
  if(!window.roadEngineReady||running||muted||document.hidden||contextUnavailable||audioVolumes.effectsVolume<=0||performance.now()-lastMenuCue<70)return false;
  try{
   sound();if(!audio||!effectsBus)return false;
   lastMenuCue=performance.now();effectsBus.gain.setTargetAtTime(audioVolumes.effectsVolume/80,audio.currentTime,.015);
   if(kind==='start'){tone(330,550,.10,.055,'triangle');tone(660,880,.13,.045,'sine',.07);}
   else if(kind==='select')tone(680,480,.075,.045,'sine');
   else{tone(410,590,.085,.05,'triangle');tone(720,620,.075,.025,'sine',.045);}
   return true;
  }catch{return false;}
 };

function soundtrackFrame(){if(!soundtrack)return;const danger=dangerHUD.style.display==='none'?null:dangerHUD.dataset.level;const ranked=(rules.rivals||onlineRace&&!onlineRace.escapeMode);soundtrack.update(soundtrackState({volume:audioVolumes.musicVolume,hidden:document.hidden,muted,paused:paused||!!$('racePause')?.open,replay:replayDialog.open,blocked:contextUnavailable||!!gpuLabController||qaMode,finished,running,map:mode,realm,counting:countdown>0,waiting:!!onlineRace?.done,boost:boostActive&&!player.down,final:running&&rules.finish&&((onlineRace?.finishDistance??soloDistance)-player.d<=1000),danger:rules.survival&&survivalLast>=10&&!finished?'urgent':danger,winner:finished&&ranked&&/^1\s*\//.test($('resultRank').textContent)}));}
function audioFrame(){if(!audioMaster)return;soundtrackFrame();let t=audio.currentTime,active=running&&!paused&&!finished&&!muted&&!document.hidden&&!replayDialog.open;let speed=Math.abs(player.v),boost=active&&boostActive&&!player.down;audioMaster.gain.setTargetAtTime(muted||document.hidden?0:.65,t,.04);engineBus.gain.setTargetAtTime(audioVolumes.engineVolume/85,t,.06);effectsBus.gain.setTargetAtTime(audioVolumes.effectsVolume/80,t,.06);const throttle=keys.s||keys.arrowdown||joyY>0||padInput.brake>0?0:keys.w||keys.arrowup||$('autoGas').checked?1:Math.max(0,-joyY,padInput.throttle);const mix=engineMix(player.v,throttle,boost,!!player.down);const mount=mountAudioMix(player.mount?.id,mix,speed,throttle,boost,active,t,!!onlineRace,!!player.down);if(mountAudioId!==mount.id){mountAudioId=mount.id;osc.type=mount.wave;engineSub.type=mount.subWave;}const mechanical=['sport','cruiser','trike','chair'].includes(mount.id);const event=engineEvent(engineEvents,mix,throttle,speed,active&&!player.down&&countdown<=0,t);if(mechanical&&event==='shift'){if(!localEffects?.('shift',.20))tone(175,95,.10,.035,'triangle');}else if(mechanical&&event==='release'){noise(.12,.045,900,190);tone(105,52,.09,.035,'triangle');}spatialAudio(active&&countdown<=0,t);gain.gain.setTargetAtTime(mount.gain*(organicMount(mount.id)?.68:1),t,.07);osc.frequency.setTargetAtTime(mount.frequency,t,.08);engineSub.frequency.setTargetAtTime(mount.sub,t,.08);engineFilter.frequency.setTargetAtTime(mount.filter*(onlineRace?1:1+.10*speedIntensity(speed)),t,.12);const wind=windMix(speed,boost,jumpY>.35,active,onlineRace?0:speedHighlight.pulse);windGain.gain.setTargetAtTime(wind.gain*mount.wind,t,.12);windFilter.frequency.setTargetAtTime(wind.hz,t,.12);boostSound.gain.setTargetAtTime(mount.boostGain*(organicMount(mount.id)?.72:1),t,boost?.08:.16);jetTone.frequency.setTargetAtTime(mount.jet,t,.16);jetOvertone.frequency.setTargetAtTime(mount.over,t,.16);jetFilter.frequency.setTargetAtTime(mount.jetFilter,t,.20);const danger=dangerHUD.style.display!=='none'&&!!dangerHUD.dataset.level;const voiceEnabled=!qaMode&&!muted&&!document.hidden&&!paused&&!$('racePause')?.open&&!replayDialog.open&&!contextUnavailable&&!gpuLabController&&audioVolumes.engineVolume>0&&audio.state==='running';mountVoice?.update(mount.id,{race:running,ready:running&&!finished&&countdown<=0&&!onlineRace?.done&&!onlineRace?.escapeCaught,finished,winner:finished&&(rules.rivals||onlineRace&&!onlineRace.escapeMode)&&/^1\s*\//.test($('resultRank').textContent),enabled:voiceEnabled,danger,down:!!player.down,boost,contacts:player.contacts||0,speed});const cue=!mountVoice&&mountBoostVoice(mount.id,t,mountAudioCueAt,boost,lastBoost,voiceEnabled&&!danger&&active&&countdown<=0);if(cue){mountAudioCueAt=t;for(const note of cue)tone(...note,engineBus);if(mount.id==='chair')noise(.14,.04,1800,650);}if(tireGain&&tireFilter){const mix=tireMix(roadSurface(mode,player.d,player.x),rain.visible,speed,jumpY>0||!!player.down,active);tireGain.gain.setTargetAtTime(mix.gain,t,.10);tireFilter.frequency.setTargetAtTime(mix.hz,t,.12);}if(active&&lastJump&&jumpY<=0&&!player.down){const hit=player.lastLanding||0;noise(.13+Math.min(hit,30)*.004,Math.min(.19,.06+hit*.004),650,100);if(hit>0)tone(85,35,.12,Math.min(.06,hit*.002));}lastBoost=boost;lastJump=active&&jumpY>0;if(active&&t>nextAmbience){nextAmbience=t+3+Math.random()*5;let map=mode==='rift'?(realm?'jungle':'road'):mode;if(map==='jungle'){tone(1100,1800,.18,.035,'sine');tone(1600,900,.20,.035,'sine',.24);}else if(map==='cyber'||map==='alien'){tone(260,520,.45,.035,'sine');}else if(map==='lava'||map==='desert'){noise(.8,.045,200,80);}else if(map==='heaven'||map==='tibet'){tone(420,419,.8,.035,'sine');}else if(map==='ocean'){tone(85,130,.65,.04,'sine');}else if(map==='candy'){tone(880,1100,.25,.035,'sine');}else if(map==='india'||map==='road'){tone(350,340,.25,.035,'triangle');}}}
let resultDelay=0;
// The preparation frame must be rendered before the real-time countdown starts.
function startCountdown(){countdown=3;countdownAt=null;$('countdownHUD').hidden=false;$('countdownHUD').textContent='准备';}
function primeCountdown(now){if(onlineRace)return;if(countdown>0&&countdownAt===null&&running&&!finished&&!paused&&!document.hidden){countdownAt=now;$('countdownHUD').textContent='3';}}
function resetCountdownClock(){if(countdownAt!==null)countdownAt=performance.now();}
function syncTrafficPose(r){r.root.position.copy(pos(r.d,r.x));r.root.rotation.order='YXZ';r.root.rotation.y=-Math.atan(slope(r.d));r.root.rotation.x=Math.atan(grade(r.d,r.x));r.root.rotation.z=0;}
function prepareTrafficGrid(){for(const r of traffic){syncTrafficPose(r);r.root.visible=rules.traffic&&r!==police&&Math.abs(r.d-player.d)<renderSettings.trafficRange;}}

function tickCountdown(now,manualElapsed=null){if(onlineRace){if(finished)return;const remaining=Math.max(0,(onlineRace.startAt-window.roadOnline.serverNow())/1000);countdown=remaining;$("countdownHUD").hidden=remaining<=0;if(remaining>0)$("countdownHUD").textContent=String(Math.ceil(remaining));return;}if(countdown<=0||!running||finished||countdownAt===null)return;const elapsed=manualElapsed===null?Math.max(0,(now-countdownAt)/1000):manualElapsed;countdownAt=now;const prev=Math.ceil(countdown);countdown=countdownStep(countdown,elapsed,!paused&&!document.hidden);if(countdown<1e-9)countdown=0;const next=Math.ceil(countdown);if(next!==prev){if(next>0){$('countdownHUD').textContent=String(next);tone(440,440,.12,.08);}else{countdownAt=null;$('countdownHUD').hidden=true;say('GO!');}}}
function releaseMenuChunks(){for(const o of chunks.values()){world.remove(o);o.traverse(q=>{q.geometry?.dispose();contactLatch.delete(q);});}chunks.clear();chunkQueue=[];base=-999;}
function raceMenuConfirm(action=null){const d=$('racePause');if(!d?.open&&action)return;if(!d)return;const confirmBox=$('raceConfirm'),actions=$('racePauseActions');d.dataset.confirm=action||'';confirmBox.hidden=!action;actions.hidden=!!action;$('racePauseTitle').textContent=action==='restart'?'重新开始比赛？':action==='exit'?(onlineRace?'彻底退出联机？':'返回主菜单？'):(onlineRace?'比赛菜单':'游戏暂停');$('racePauseNotice').textContent=action?(onlineRace?'退出后可能无法恢复当前席位。':'本局进度将丢失，已保存的数据不受影响。'):(onlineRace?'联机比赛继续进行，打开菜单时停止操控。':'比赛已暂停，进度保留。');if(action){$('raceConfirmAccept').textContent=action==='restart'?'确认重开':'确认退出';$('raceConfirmCancel').focus({preventScroll:true});}}
function closeRaceMenu(){const settings=$('advancedSettings');if(settings?.open&&settings.classList.contains('in-race'))settings.close();const d=$('racePause');if(d?.open)d.close();}
function openRaceMenu(){if(!running||finished||contextUnavailable)return;let d=$('racePause');if(!d){d=document.createElement('dialog');d.id='racePause';d.className='race-pause';d.setAttribute('aria-labelledby','racePauseTitle');d.innerHTML='<div class="race-pause-body"><section class="race-pause-copy"><span class="race-pause-kicker">ROAD FURY XI / RACE MENU</span><h2 id="racePauseTitle">比赛菜单</h2><p id="racePauseNotice"></p></section><div id="racePauseActions" class="race-pause-actions"><button id="raceResume" type="button">继续游戏</button><button id="raceSettings" type="button">游戏设置</button><button id="raceRestart" type="button">重新开始</button><button id="raceSuspend" type="button" hidden>暂离比赛 · AI代驾</button><button id="raceExit" type="button">返回主菜单</button></div><div id="raceConfirm" class="race-pause-actions" hidden><button id="raceConfirmCancel" type="button">取消</button><button id="raceConfirmAccept" type="button">确认退出</button></div></div>';document.body.append(d);$('racePauseActions').insertBefore($('autoGasQuick'),$('raceRestart'));$('raceResume').onclick=closeRaceMenu;$('raceRestart').onclick=()=>{if(!onlineRace)raceMenuConfirm('restart');};$('raceSettings').onclick=()=>{const settings=$('advancedSettings');if(settings&&!settings.open){clearControls();settings.classList.add('in-race');settings.addEventListener('close',()=>{settings.classList.remove('in-race');clearControls();},{once:true});settings.showModal();}};$('raceSuspend').onclick=()=>{if(window.roadOnline?.suspendRace()){onlineBack=true;returnToMenu();}};$('raceExit').onclick=()=>raceMenuConfirm('exit');$('raceConfirmCancel').onclick=()=>{const focus=d.dataset.confirm==='restart'?'raceRestart':'raceExit';raceMenuConfirm();$(focus).focus({preventScroll:true});};$('raceConfirmAccept').onclick=()=>{if(!d.open||!running||finished)return;const action=d.dataset.confirm;if(action==='restart'&&!onlineRace){raceMenuConfirm();closeRaceMenu();reset();}else if(action==='exit'){raceMenuConfirm();returnToMenu();}};d.addEventListener('cancel',e=>{if(d.dataset.confirm){e.preventDefault();$('raceConfirmCancel').click();}});d.addEventListener('close',()=>{if(d.open)return;raceMenuConfirm();clearControls();if(running&&!finished&&!onlineRace&&!document.hidden){paused=false;resetCountdownClock();}});}if(d.open)return;clearControls();if(!onlineRace){paused=true;resetCountdownClock();}$('racePauseTitle').textContent=onlineRace?'比赛菜单':'游戏暂停';$('racePauseNotice').textContent=onlineRace?'联机比赛继续进行，打开菜单时停止操控。':'比赛已暂停，进度保留。';$('raceRestart').hidden=!!onlineRace;$('raceSuspend').hidden=!onlineRace||!window.roadOnline?.canSuspend();$('raceExit').textContent=onlineRace?'彻底退出比赛':'返回主菜单';d.classList.toggle('is-online',!!onlineRace);raceMenuConfirm();d.showModal();}
window.roadRaceBack=()=>{if(!running)return false;if(finished){returnToMenu();return true;}openRaceMenu();return true;};
function returnToMenu(){engineAccess?.stop();mountVoice?.reset();resetDanger();renderPacer.reset();const hadOnline=!!onlineRace;if(hadOnline)stopOnline();qaStepping=false;practice=null;$('practiceHUD').hidden=true;worldRide=null;padLayout=[];padStates=new WeakMap();$('worldRideHUD').hidden=true;worldLife.clear();worldWonders.clear();closeRaceMenu();last=performance.now();if(baseOutfit){setOutfit(baseOutfit);baseOutfit=null;}temporaryOutfit=0;cockpit.hidden=true;document.body.classList.remove('peaceful');player.rider.visible=true;cameraMode='chase';flushClips();countdown=0;countdownAt=null;$('countdownHUD').hidden=true;ghostModel.visible=false;$('ghostHUD').textContent='';groundFX.clear();atmosphere.clear();climate=climateState();cameraFX={lift:0,roll:0,bump:0};clearFunRivals();[player,...rivals].forEach(recoverRider);resultDelay=0;$('raceResult').hidden=true;clearEvent();clearBoss();resetLoot();riftDest='';clearPortalWork();releaseMenuChunks();mode=originalMode;selectScene(mode);running=false;finished=false;paused=false;boostActive=false;racePulse=null;$('racePulseHUD').hidden=true;$('racePulseHUD').textContent='';hitFX=0;hitStop=0;player.combatCue=null;stepMountSpirit(creativeMount?.spirit);clearControls();roadViewport.leave();$('overlay').style.display='grid';$('overlay').querySelector('h1').textContent='ROAD FURY XI';$('start').textContent='进入比赛 →';$('loading').textContent='选择场景后开始';$('msg').textContent='';$('strikeWarning').hidden=true;secretLeave(secretRun);syncSecretUI();garage();syncMountBrowser();if(hadOnline)restoreOnlineSettings();if(careerActive)restoreCareerSettings();if(practiceRestore){$('raceType').value=practiceRestore;practiceRestore=null;syncModeDescription();}}
function finishRace(){if(finished||!running||player.d<soloDistance)return;finished=true;paused=false;groundFX.clear();clearControls();boostActive=false;player.v=0;player.pendingHit=false;player.attack=0;const rank=1+rivals.filter(r=>r.d>player.d).length;saveRecord();const reward=secretRun.tainted?0:finishReward(rank,kills,soloDistance);if(!secretRun.tainted){save.cash+=reward+(typeof rules!=='undefined'&&rules.survival?coins:0);save.stage++;persist();garage();}const time=Math.floor(raceSeconds);$('resultTitle').textContent='成功完赛！';$('resultReason').textContent='恭喜完成本场竞速挑战！';$('resultRankLabel').textContent='最终排名';$('resultRank').textContent=rank+' / 21';$('resultDist').textContent=(Math.min(soloDistance,player.d)/1000).toFixed(2)+' km';$('resultTime').textContent=Math.floor(time/60)+':'+String(time%60).padStart(2,'0');$('resultSpeed').textContent=Math.round(maxSpeed*3.6);$('resultKills').textContent=kills;$('resultReward').textContent=secretRun.tainted?'—':'+'+(coins+reward);$('overlay').style.display='none';resultDelay=.65;say('抵达终点！');(rank===1?[440,550,660,880]:[440,550,660]).forEach((f,i)=>tone(f,f,.2,.07,'triangle',i*.13));}
function finishWindowStep(atFinish=false){
 if(!running||finished||paused||countdown>0||onlineRace||!rules.rivals||!rules.finish)return;
 const w=finishWindow(firstFinishAt,raceSeconds,rivals.some(r=>r.d>=soloDistance),atFinish);
 firstFinishAt=w.first;
 if(!w.expired)return;
 raceTimedOut=true;finished=true;paused=false;groundFX.clear();clearControls();boostActive=false;player.v=0;player.pendingHit=false;player.attack=0;flushClips();
 const rank=1+rivals.filter(r=>r.d>player.d).length,retainedCoins=rules.survival||secretRun.tainted?0:coins;
 if(rules.survival)coins=0;
 $('resultTitle').textContent='比赛结束 · 未完赛';$('resultReason').textContent='第一名冲线后30秒已到';
 $('resultRankLabel').textContent='结束时排名';$('resultRank').textContent=rank+' / 21';
 $('resultDist').textContent=(Math.min(soloDistance,player.d)/1000).toFixed(2)+' km';
 $('resultTime').textContent='未完赛';$('resultSpeed').textContent=Math.round(maxSpeed*3.6);$('resultKills').textContent=kills;
 $('resultReward').textContent=secretRun.tainted?'—':String(retainedCoins);
 $('resultNote').textContent=retainedCoins?'已拾取金币保留 · 无完赛奖励、纪录或成就':'不发放完赛奖励，不保存完赛纪录或成就';
 $('resultBest').textContent='';$('resultAchievements').textContent='';$('resultCareer').hidden=true;$('resultCareerMenu').hidden=true;$('resultEquip').hidden=true;
 $('overlay').style.display='none';resultDelay=.65;say('比赛时间到');
}
function updateSurvival(dt){
 if(!rules.survival||onlineRace||finished||!running||paused||countdown>0)return;
 const last=rivals.length>0&&rivals.every(r=>r.d>player.d);const before=survivalLast;survivalLast=survivalStep(survivalLast,raceSeconds,dt,last);
 if(before<5&&survivalLast>=5){say('霸王龙逼近！超越对手！');beep(90);}
 if(before<10&&survivalLast>=10){say('最后5秒！快超车！');beep(65);}
 if(survivalLast>=15){survivalCaught=true;finished=true;paused=false;groundFX.clear();clearControls();boostActive=false;player.v=0;player.pendingHit=false;player.attack=0;coins=0;flushClips();$('resultTitle').textContent='你被抓住啦！';$('resultReason').textContent='连续末位15秒 · 霸王龙追上了你';$('resultRankLabel').textContent='比赛结果';$('resultRank').textContent='淘汰';$('resultDist').textContent=(Math.min(soloDistance,player.d)/1000).toFixed(2)+' km';$('resultTime').textContent=raceSeconds.toFixed(1)+' s';$('resultSpeed').textContent=Math.round(maxSpeed*3.6);$('resultKills').textContent=kills;$('resultReward').textContent='0';$('resultNote').textContent='本局金币、完赛奖励与纪录均不保存';$('resultBest').textContent='';$('resultAchievements').textContent='';$('resultCareer').hidden=true;$('resultCareerMenu').hidden=true;$('resultEquip').hidden=true;$('overlay').style.display='none';resultDelay=.65;say('被霸王龙抓住！');tone(120,45,.5,.12,'sawtooth');}
}
function showSurvival(now){
 if(!rules.survival||onlineRace)return;const pursuit=$('pursuit');const visible=running&&(!finished||survivalCaught&&resultDelay>0)&&survivalLast>=5;
 rex.root.visible=visible;if(visible){const distance=survivalCaught?3:Math.max(3,45*(15-survivalLast)/10);const d=Math.max(0,player.d-distance);rex.root.position.copy(pos(d,player.x));rex.root.rotation.y=-Math.atan(slope(d));animateDino(rex,reducedSpeedMotion.matches?0:now/1000,7);}
 pursuit.textContent=!running||finished?'':raceSeconds<30?'追逐保护 '+Math.ceil(30-raceSeconds)+'s':survivalLast>0?'末位警告 · '+Math.ceil(15-survivalLast)+'s':'追逐安全';pursuit.dataset.threat=survivalLast>=10?'near':survivalLast>=5?'alert':'safe';
}
function resultStep(dt){if(!finished||resultDelay<=0)return;const pauseDialog=typeof document!=='undefined'?document.getElementById('racePause'):null;if(pauseDialog?.open){const settings=document.getElementById('advancedSettings');if(settings?.open&&settings.classList.contains('in-race'))settings.close();pauseDialog.close();}if(player.down&&(!player.crash||player.crash.phase==='fall'))pose(player,dt,0);if(player.showHead&&!onlineRace&&!player.down&&!player.crash&&!raceTimedOut){const p=riderShowPose(player.mount.id,.65-Math.max(0,resultDelay-dt),{finish:true,winner:/^1\s*\//.test($('resultRank').textContent),reduced:reducedSpeedMotion.matches});player.showHead.rotation.set(p.pitch,p.yaw,p.roll);if(p.wave>0){const a=player.arms[1];a.arm.rotation.set(0,0,p.wave*2.4);a.arm.scale.setScalar(1);a.club.visible=false;a.chain.visible=false;}else if(player.visualRig){const contact=mountGrip(player.mount.id,1,player.mount.lift);if(contact)seatArm(player.visualRig,1,false,contact);else if(player.mount.posture==='standing')player.arms[1].arm.rotation.set(-.72,0,.22);else seatArm(player.visualRig,1,false);}}resultDelay=Math.max(0,resultDelay-dt);if(resultDelay===0){$('msg').textContent='';$('raceResult').hidden=false;$('resultPanel').setAttribute('tabindex','-1');$('resultPanel').focus({preventScroll:true});}}
function equipUnlockedFlame(id){if(!flameAllowed(save.progress,id))return false;save.cosmetics.flame=id;$('flameChoice').value=id;applyCosmetics();persist();renderOutfitPreview();return true;}
$('resultEquip').onclick=()=>{const b=$('resultEquip');if(!finished||onlineRace||resultDelay!==0||!b.dataset.flame)return;if(equipUnlockedFlame(b.dataset.flame)){b.textContent='已装备 ✓';b.disabled=true;}};
$('resultRetry').onclick=()=>{if(!onlineRace&&finished&&resultDelay===0)reset();};$('resultMenu').onclick=()=>{if(finished&&resultDelay===0){const online=!!onlineRace;if(online)onlineBack=true;returnToMenu();if(online)window.roadOnline?.backToLobby();}};
function reset(){engineAccess?.stop();soundtrack?.resetResult();mountVoice?.reset();resetDanger();mountAudioCueAt=-Infinity;lastBoost=false;renderPacer.reset();cpuMean=0;workBudget=cpuWorkBudget();lastHud=lastLabels=lastScenery=-Infinity;warmup.reset(lightBudget.pointSlots,!onlineRace&&typeof renderer.compile==='function');if(debugOn)resetPerformanceCapture();passStates=new WeakMap();speedPassed=new WeakSet();speedStats=speedRun();touchFeedbackState=null;lastNearPass=-Infinity;steerResponse=0;nextEnemyStrike=0;perfStats.droppedSeconds=0;chunkQueue=[];lastShadow=-Infinity;renderer.shadowMap.needsUpdate=true;worldLife.clear();worldWonders.clear();groundFX.clear();atmosphere.clear();climate=climateState();cameraFX={lift:0,roll:0,bump:0};resultDelay=0;$('raceResult').hidden=true;$('resultEquip').hidden=true;$('resultEquip').dataset.flame='';clearControls();roadViewport.enter();if(baseOutfit){setOutfit(baseOutfit);baseOutfit=null;}temporaryOutfit=0;replayFrames=[];replayClips=[];pendingClips=[];replayTick=0;$('resultReplay').disabled=true;$('resultReplay').title='本局暂无精彩回放';lastOvertakeClip=-100;applyVehicle();if(running||finished)mode=originalMode;prepareWorldSurfaces(mode==='rift'?'jungle':mode);resetExtras();raceType=$('raceType').value;raceTerrain=terrainProfile(originalMode,!onlineRace&&raceType!=='time');if(window.roadPracticeRequested&&!onlineRace&&raceType==='free'&&!qaMode)practiceRestore=window.roadPracticePrevious||null;practice=practiceRestore&&!onlineRace&&raceType==='free'&&!qaMode?{stage:0,startX:0,elapsed:0}:null;window.roadPracticeRequested=false;window.roadPracticePrevious=null;$('practiceHUD').hidden=true;soloDistance=soloDistanceFor(raceType,$('raceDistance').value);climate=climateState(onlineRace?.weatherSeed?climatePlan(onlineRace.weatherSeed,Math.max(90,onlineRace.laps*85)):!onlineRace&&raceType!=='time'&&raceType!=='pure'?climatePlan(Math.random(),soloDistance):null);rules=onlineRace?{...modeRules('time'),name:'好友联机',ghost:false}:modeRules(raceType);survivalLast=0;survivalCaught=false;padLayout=racePads(originalMode,raceType,soloDistance,!!onlineRace);padStates=new WeakMap();worldRide={stations:worldStations(originalMode,raceType,!!onlineRace),used:new Set()};$('worldRideHUD').hidden=true;cameraMode=views.includes($('cameraMode').value)?$('cameraMode').value:'chase';player.rider.visible=true;difficulty=rules.rivals?Number($('difficulty').value):1;trap=shield=mega=coinBoost=trafficGrace=0;keys={};clearJoy();resetLoot();resetChaos();hitStop=0;hitFX=0;player.combatCue=null;clearFunRivals();[player,...rivals].forEach(recoverRider);realm=mode==="jungle"?1:0;transition=0;rexD=-45;rexX=0;rexHit=0;rexGrace=8;clearPortalWork();releaseMenuChunks();applyRealm();Object.assign(player,{d:0,x:0,v:0,down:0,attack:0,attackRecovery:0,pendingHit:false,kicking:false,recoil:0,recoveryGrace:0,rescueWindow:0,rescueCooldown:0,rescueAt:0,rescueHeavy:false,airKind:"",naturalFlights:0,lastLanding:0,landingShake:0,contacts:0,rescues:0,mountFalls:0});rivals.forEach((r,i)=>Object.assign(r,{d:i<3?110+i*12:i<8?55+(i-3)*9:i<15?8+(i-8)*6:-8-(i-15)*9,x:(i%3-1)*3,v:12,stagger:0,down:0,attack:0,strikeWindup:0,cooldown:0,kicking:false,recoil:0,recoilSide:1,weapon:1+i%2,naturalFlights:0,plan:null,planClock:0,raceStyle:null}));if(rules.rivals)assignRivals();assignFunRivals();racePulse=!onlineRace&&rules.rivals?resetRacePulse(player.d,rivals):null;$('racePulseHUD').hidden=true;$('racePulseHUD').textContent='';traffic.forEach((r,i)=>Object.assign(r,{d:170+i*145,x:i%2?4:-4,v:18+i%4,ramCD:0,jumpReward:false}));secretBegin(secretRun,secretBlocked());nitro=100;boostActive=false;boostBlocked=false;rush=0;speedFX={rush:0,pulse:0,boost:false};kills=0;weapon=Number($('weaponChoice').value);wanted=0;roadblocks.clear();police.d=-65;police.v=0;finished=false;paused=false;running=true; $('overlay').style.display='none';sound();startGhost();if(rules.finish)startCountdown();else{warmup.reset(0,false);countdown=0;countdownAt=null;$('countdownHUD').hidden=true;}player.body.rotation.z=0;pose(player,0);rivals.forEach(r=>{r.root.visible=rules.rivals;r.body.rotation.z=0;if(rules.rivals)pose(r,0);});updateFunRivalLOD();prepareTrafficGrid();player.rider.visible=true;syncSessionHUD();syncSecretUI();last=performance.now();}
$('start').onclick=()=>{reset();};$('quickStart').onclick=()=>$('start').click();function selectScene(m){mode=m;originalMode=m;prepareWorldSurfaces(m);document.querySelectorAll('[data-scene]').forEach(b=>{b.style.background=b.dataset.scene===m?'#ffb53c':'#344354';b.style.color=b.dataset.scene===m?'#111':'#fff';b.setAttribute('aria-pressed',String(b.dataset.scene===m))});syncSceneCard(m);$('sceneDesc').textContent={cyber:'霓虹高楼、悬浮无人机',heaven:'云海、金顶宫殿、浮空山',lava:'岩浆河、火山、黑曜石',alien:'异星晶体、巨型行星、飞碟',candy:'棒棒糖、糖果城堡、巧克力河',ocean:'透明隧道、珊瑚、游鱼',road:'滨海高速 · 山体隧道 · 海湾长桥',jungle:'层叠雨林、湿润土路与霸王龙追逐',rift:'1250 米处穿越时空裂隙',india:'河畔集市、三轮车、狭窄街道与积水',tibet:'雪山、经幡、高原盘山公路',desert:'沙丘、岩柱、沙尘与绿洲',sakura:"樱花、朱红鸟居与山间弯道",egypt:"金字塔、方尖碑与砂岩神殿",moon:"月面基地、陨石坑与远方行星",giant:"巨型蘑菇、发光孢子与幽深森林",tropical:"椰林、碧海、沙滩与海上栈道",carnival:"摩天轮、彩色过山车与游园街"}[m]}document.querySelectorAll('[data-scene]').forEach(b=>b.onclick=()=>{selectScene(b.dataset.scene);retain({scene:b.dataset.scene});});selectScene(pendingScene||retained.scene||'rift');addEventListener('keydown',e=>{let k=e.key.toLowerCase();if($('worldDialog')?.open||$('landscapeChoice')?.open||$('gpuLabDialog').open||$('accessGuide').open||$('racePause')?.open||replayDialog.open||$('saveDialog').open||$('advancedSettings')?.open||$('onlineDialog')?.open||$('pwaDialog')?.open||$('careerDialog')?.open||contextUnavailable)return;if(finished){if(k==='m'&&!e.repeat){muted=!muted;retain({muted});}return;}if(!running&&($('achievementDialog').open||$('wardrobe').open||['SELECT','INPUT','TEXTAREA'].includes(e.target?.tagName)||e.target instanceof HTMLButtonElement&&(k===' '||k==='enter')))return;if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();keys[k]=true;if(e.repeat)return;if(k===' '&&running&&!paused&&!finished&&!onlineRace?.done&&countdown<=0&&!player.down&&jumpY===0&&jumpV===0&&jumpCD===0&&player.v>5){if(nitro>=JUMP_COST){if(!infiniteNitro())nitro-=JUMP_COST;trap=0;jumpV=10;jumpCD=1.35;beep(350);say(infiniteNitro()?'飞跃！无限氮气':'飞跃！氮气 -'+JUMP_COST);}else{say('氮气不足，飞跃需要'+JUMP_COST+'点');}}if(k==='r'&&running&&!onlineRace)reset();if(k==='escape'&&running)openRaceMenu();if(k==='p'&&running&&!onlineRace){paused=!paused;resetCountdownClock();if(paused)clearControls();}if(k==='e'&&running){weapon=weapon===1?2:1;$('weaponChoice').value=String(weapon);retain({weaponChoice:String(weapon)});}if(k==='m'){muted=!muted;retain({muted});}if(k==='v'&&running){cameraMode=nextView(cameraMode);$('cameraMode').value=cameraMode;retain({cameraMode});say('视角 · '+viewNames[cameraMode]);}if(k==='t'&&running&&!paused&&!onlineRace&&raceType!=='time'){climate.override=nextPhase(climate.phase);}if(k==='j'||k==='k')smartAttack();});function attackTarget(){if(!rules.combat)return;return rivals.filter(r=>!r.down&&strikeReach(r.x-player.x,r.d-player.d,relativeAltitude(r,r.airY||0),r.x>=player.x?1:-1,weapon)).sort((a,b)=>Math.hypot(a.x-player.x,a.d-player.d)-Math.hypot(b.x-player.x,b.d-player.d))[0];}function smartAttack(){if(onlineRace){onlineAttack();return;}if(!rules.combat||!running||paused||finished||countdown>0||player.down||player.attack>0||player.attackRecovery>0)return;let target=attackTarget();player.side=target?(target.x>=player.x?1:-1):((joyX+padInput.steer<-.1||keys.a||keys.arrowleft)?-1:1);player.attack=player.attackDuration=weapon===1?.22:.28;player.attackRecovery=player.attack+attackRecovery(weapon);player.kicking=false;player.weapon=weapon;player.pendingHit=true;beep(220);}function resolveStrike(){if(!rules.combat||!player.pendingHit)return;player.pendingHit=false;const r=rivals.filter(r=>!r.down&&strikeReach(r.x-player.x,r.d-player.d,relativeAltitude(r,r.airY||0),player.side,player.weapon,player.kicking)).sort((a,b)=>Math.hypot(a.x-player.x,a.d-player.d)-Math.hypot(b.x-player.x,b.d-player.d))[0];if(!r){player.combatCue={kind:'miss',weapon:player.weapon,side:player.side,age:0};say('挥空 · 注意距离');return;}if(r.itemShield>0){player.combatCue={kind:'blocked',weapon:player.weapon,side:player.side,age:0};beep(88);say('护盾抵挡！');return;}const counter=r.strikeWindup>0;if(counter){r.strikeWindup=0;r.attack=0;nextEnemyStrike=raceSeconds+.55;nitro=Math.min(100,nitro+6);}r.stagger+=(player.kicking?36:[27,40,34][player.weapon])+(counter?18:0);r.v*=.78;r.x+=player.side*.65;r.recoil=1;r.recoilSide=player.side;hitStop=.025;beep(counter?87:player.weapon===1?85:86);hitFX=0;hitSide=player.side;player.combatCue={kind:counter?'counter':'hit',weapon:player.weapon,kicking:player.kicking,side:player.side,age:0};say(counter?'抢先反击 · 氮气 +6':'命中！');if(r.stagger>=100){r.down=1;r.strikeWindup=0;r.v=Math.min(18,r.v);r.stagger=0;kills++;if(kills%2===0)bonus(100,'连续击倒');wanted=Math.min(5,wanted+1);nitro=Math.min(100,nitro+18);player.combatCue.kind='knockdown';say('击倒 +1')}}addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);addEventListener('blur',()=>{clearControls();if(running&&!finished&&!onlineRace&&(!mobile||document.hidden))paused=true});addEventListener('gameviewportchange',()=>{clearControls();camera.aspect=roadViewport.width/roadViewport.height;camera.updateProjectionMatrix();applyVisualBudget(true)});
let hitStop=0, hitFX=0,hitSide=1;
let jumpY=0,jumpV=0,jumpCD=0,coins=0,loot=[];
let lootStats={spawned:0,playerNitro:0,playerCoins:0,aiNitro:0,aiCoins:0,last:null};
function secretBlocked(){return !!onlineRace||!!window.roadOnline?.room;}
function infiniteNitro(){return secretRun.active&&!secretBlocked();}
function syncSecretUI(){const on=infiniteNitro(),locked=secretBlocked(),status=$('secretStatus');$('secretInfinity').hidden=!on;$('secretRunNotice').hidden=!secretRun.tainted||!running||!!onlineRace;if(status)status.textContent=locked?'联机禁用秘密指令':on?'无限氮气已启用 · 娱乐局不计奖励与纪录':secretRun.tainted&&running?'无限氮气已关闭 · 本局仍为娱乐局':'正常模式';}
function applySecretCommand(raw){const result=secretCommand(secretRun,raw,{online:secretBlocked(),racing:running&&!finished,earned:coins});if(infiniteNitro()){nitro=100;boostBlocked=false;}if(result==='normal'||result==='online')restoreLegalMount();else if(result==='active')syncMountBrowser();syncSecretUI();const messages={unknown:'未知指令',earned:'本局已获得正式金币，请重新开赛前激活',online:'联机禁用秘密指令',active:'无限氮气已启用 · 全座驾临时试驾 · 娱乐局',normal:secretRun.tainted&&running?'已关闭 · 本局仍不计奖励与纪录':'已恢复正常模式'};$('secretStatus').textContent=messages[result];return result;}
$('secretForm').addEventListener('submit',e=>{e.preventDefault();applySecretCommand($('secretInput').value);$('secretInput').value='';});
new MutationObserver(()=>{if($('advancedSettings').open)syncSecretUI();}).observe($('advancedSettings'),{attributes:true,attributeFilter:['open']});
window.roadSecretOnline=()=>{const was=secretRun.active;secretOnline(secretRun);if(was||!mountOwned(save,vehicleSelect.value)&&!onlineRace)restoreLegalMount();else syncMountBrowser();syncSecretUI();};
const lootTypes=[{name:'氮气补给',color:0x27cfff,weight:35},{name:'金币奖励',color:0xffc72c,weight:15},{name:'弹射飞跃',color:0xa36cff,weight:5},{name:'能量囚笼',color:0xff3855,weight:8},{name:'无敌护盾',color:0x46ffdf,weight:7},{name:'香蕉皮',color:0xf9dc29,weight:10},{name:'定时炸弹',color:0xff4646,weight:5}];
function chooseLoot(random=Math.random()){const pool=raceType==='item'?lootTypes:lootTypes.slice(0,2);let n=random*pool.reduce((sum,o)=>sum+o.weight,0);for(let i=0;i<pool.length;i++){n-=pool[i].weight;if(n<0)return i;}return pool.length-1;}
function makeLoot(d,x,type,displayName=lootTypes[type].name){const root=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:lootTypes[type].color,emissive:lootTypes[type].color,emissiveIntensity:1.3,metalness:.35,roughness:.35});const dark=new THREE.MeshStandardMaterial({color:0x213143});const white=new THREE.MeshBasicMaterial({color:0xffffff});let g=new THREE.Group();root.add(g);if(type===0){mesh(new THREE.CapsuleGeometry(.24,.55,5,16),m,g);box(g,dark,0,.48,0,.22,.19,.22);box(g,white,0,.03,.25,.14,.40,.03).rotation.z=-.35;}else if(type===5){let banana=mesh(new THREE.TorusGeometry(.43,.12,10,24,Math.PI*1.35),m,g);banana.rotation.z=-.8;box(g,dark,.34,.27,0,.09,.14,.09);}else if(type===6){ball(g,m,0,0,0,.46);box(g,dark,0,.47,0,.16,.2,.16);rod(g,white,[0,.52,0],[.22,.72,0],.035);ball(g,white,.22,.72,0,.08);}else if(type>=2){mesh(new THREE.OctahedronGeometry(.62),m,g);let a=mesh(new THREE.TorusGeometry(.77,.065,8,28),white,g);a.rotation.x=.5;box(g,white,0,0,.48,.12,.43,.08); }else{let c=mesh(new THREE.CylinderGeometry(.42,.42,.13,32),m,g);c.rotation.x=Math.PI/2;let ring=mesh(new THREE.TorusGeometry(.33,.035,8,24),white,g,0,0,.075);box(g,white,0,0,.08,.10,.38,.03);}let ring=mesh(new THREE.TorusGeometry(.66,.035,8,32),m,root,0,-.47,0);ring.rotation.x=Math.PI/2;const cv=document.createElement('canvas');cv.width=512;cv.height=128;const ctx=cv.getContext('2d');ctx.fillStyle='rgba(9,17,28,.88)';ctx.beginPath();ctx.roundRect(5,5,502,118,24);ctx.fill();ctx.strokeStyle='#'+lootTypes[type].color.toString(16).padStart(6,'0');ctx.lineWidth=7;ctx.stroke();ctx.font='bold 62px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ffffff';ctx.fillText(displayName,256,65,460);const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;const label=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:false,depthWrite:false,toneMapped:false}));label.position.y=1.55;label.scale.set(4.3,1.075,1);label.renderOrder=30;root.add(label);scene.add(root);root.position.copy(pos(d,x,1));return {root,g,d,x,type,label};}
function removeLoot(o){scene.remove(o.root);const materials=new Set();o.root.traverse(q=>{if(q.geometry)q.geometry.dispose();contactLatch.delete(q);if(q.material)materials.add(q.material)});materials.forEach(m=>{if(m.map)m.map.dispose();m.dispose()});}
function resetLoot(){loot.forEach(removeLoot);loot=[];lootStats={spawned:0,playerNitro:0,playerCoins:0,aiNitro:0,aiCoins:0,last:null};for(const r of rivals)r.aiLootCoins=0;coins=0;jumpY=jumpV=jumpCD=0;player.airKind="";player.landingShake=0;nextLoot=LOOT_START;}
const LOOT_START=100, LOOT_MIN=100, LOOT_MAX=160;
let nextLoot=LOOT_START;
function lootNearDanger(d,x){return (typeof padLayout!=='undefined'&&padNear(padLayout,d,8))||gapUnsafe(raceTerrain.id,d,x,4)||!!((event&&Math.abs(d-event.d)<35)||(boss&&Math.abs(d-boss.d)<35)||traffic.some(r=>(r!==police||wanted>0)&&Math.abs(d-r.d)<16&&Math.abs(x-r.x)<(r.truck?3:2))||(wanted>=2&&Math.abs(d-Math.round(d/750)*750)<22));}
function updateLoot(now,tracks){
 const window=lootWindow(tracks,soloDistance),leader=window.ahead===soloDistance?Math.max(...tracks.map(t=>t.d)):window.ahead-220;
 const planned=lootPlan(nextLoot,tracks,soloDistance,Math.random,(d,x)=>!lootNearDanger(d,x),chooseLoot,Math.max(0,64-loot.length));
 nextLoot=planned.cursor;
 for(const p of planned.items){loot.push(makeLoot(p.d,p.x,p.type));lootStats.spawned++;}
 for(let i=loot.length-1;i>=0;i--){
  const o=loot[i],shared=o.type<2,front=shared?leader:player.d;
  if(lootNearDanger(o.d,o.x)&&o.d>front+12){removeLoot(o);loot.splice(i,1);continue;}
  const winner=lootWinner(o,tracks);
  if(winner){
   // Remove first: one entity can never pay two riders or survive a reverse traversal.
   removeLoot(o);loot.splice(i,1);
   if(shared)lootStats.last={id:winner.id,type:o.type,d:o.d};
   if(winner.id!==0){
    const r=winner.rider;
    if(o.type===0){const before=r.aiNitro;r.aiNitro=lootCredit(before);lootStats.aiNitro++;lootStats.last.gain=r.aiNitro-before;}
    else if(o.type===1){r.aiLootCoins=(r.aiLootCoins||0)+50;lootStats.aiCoins++;}
    continue;
   }
   if(o.type===0)lootStats.playerNitro++;else if(o.type===1)lootStats.playerCoins++;
   switch(o.type){case 0:nitro=lootCredit(nitro);say('氮气 +35');break;case 1:bonus(50,'金币');break;case 2:jumpV=13;jumpCD=1.35;trap=0;say('弹射！免费飞跃');break;case 3:if(shield<=0){trap=2.2;limitPlayerSpeed(12);say('能量囚笼！氮气或跳跃可解除');}else say('护盾抵消陷阱');break;case 4:shield=7;say('护盾 7 秒 · 防摔不免减速');break;case 5:if(!shield){obstacleImpact('香蕉皮',false);chaos.ice=1.8;}else say('护盾抵消陷阱');break;case 6:if(!shield){chaos.bomb=4;say('定时炸弹！氮气或跳跃解除');}else say('护盾抵消陷阱');break;}if([0,1,2,4].includes(o.type)){pickupCombo();beep(650);}else tone(440,110,.25,.08,'triangle');
   continue;
  }
  if(o.d<(shared?window.behind:player.d-20)){removeLoot(o);loot.splice(i,1);continue;}
  o.root.visible=o.d>=player.d-25&&o.d<player.d+240;
  if(o.root.visible){o.g.rotation.y=now*.0025;o.label.visible=o.d-player.d<115&&o.d-player.d>-5;o.root.position.copy(pos(o.d,o.x,1+Math.sin(now*.004+o.d)*.16));}
 }
}
function rivalFlight(r,prevD,dt,prevX=r.x){
 if(r.down){r.airY=r.airV=r.landingPulse=0;return;}
 const a=airborneStep(prevD,r.d,r.airY||0,r.airV||0,dt,TERRAIN_GRAVITY,true,prevX,r.x);
 r.airY=a.y;r.airV=a.vy;if(a.launched)r.naturalFlights=(r.naturalFlights||0)+1;
 if(a.landing>0){r.landingPulse=a.landing;}
}
function jumpStep(dt,prevD=player.d,prevX=player.x){
 jumpCD=Math.max(0,jumpCD-dt);if(player.down){jumpY=jumpV=0;player.airKind='';return;}
 if(jumpY===0)player.airKind=jumpV>0?'manual':'';
 const a=airborneStep(prevD,player.d,jumpY,jumpV,dt,chaos.gravity>0?8.5:player.airKind==='terrain'?TERRAIN_GRAVITY:19,obstacleLock<=0&&trap<=0,prevX,player.x);
 jumpY=a.y;jumpV=a.vy;
 if(a.launched){player.airKind='terrain';player.naturalFlights=(player.naturalFlights||0)+1;say('坡顶腾空！');}
 if(a.landing>0){
  player.landingPulse=a.landing;player.lastLanding=a.landing;player.airKind='';
  // Protocol 6 rooms retain the original landing rule for mixed-cache client fairness.
  if(typeof onlineRace!=='undefined'&&onlineRace){
   if(a.landing>30){obstacleImpact('重着陆',true);}else if(a.landing>14){player.v*=.82;boostActive=false;player.landingShake=.24;say('重着陆 · 减速');}else if(a.landing>5){player.landingShake=.12;}
  }else if(a.landing>5){
   // Solo: touchdown is cosmetic only. Real collisions still run immediately afterward.
   player.landingShake=Math.min(.24,.12+(a.landing-5)*.006);
   if(a.landing>14){say('漂亮落地！');if(typeof tone==='function')tone(105,48,.13,.045,'triangle');}
  }
 }
}

// Recovery is a state machine; neither the rider nor the bike is teleported.
function runLegs(r){if(r.runLegs)return r.runLegs;return r.runLegs=[-1,1].map(side=>{let g=new THREE.Group();g.position.set(side*.17,1.23,.36);r.rider.add(g);let m=r.riderLegs[side===-1?0:3].material;rod(g,m,[0,0,0],[0,-.48,0],.11);let knee=new THREE.Group();knee.position.y=-.48;g.add(knee);rod(knee,m,[0,0,0],[0,-.47,0],.09);ball(knee,m,0,-.49,-.08,.12,.09,.19);g.visible=false;return {g,knee};});}
function walkPose(r,on,gait=null){
 if(!on&&!r.runLegs)return;
 const legs=runLegs(r);r.riderLegs.forEach(o=>o.visible=!on);
 legs.forEach(({g,knee},i)=>{
  g.position.x=(i?1:-1)*.17;g.visible=on;g.rotation.x=on?gait.hip[i]:0;knee.rotation.x=on?gait.knee[i]:0;
  const material=r.riderLegs[i*3].material,limb=r.outfitLimb||1;
  if(on&&(g.userData.walkMaterial!==material||g.userData.walkLimb!==limb)){
   g.userData.walkMaterial=material;g.userData.walkLimb=limb;
   g.traverse(o=>{if(o.isMesh){o.material=material;if(!o.userData.baseLimbScale)o.userData.baseLimbScale=o.scale.clone();o.scale.copy(o.userData.baseLimbScale);o.scale.x*=limb;o.scale.z*=limb;}});
  }
 });
 r.arms.forEach((a,i)=>{a.arm.rotation.set(on?gait.arm[i]:0,0,0);a.arm.scale.setScalar(1);a.club.visible=false;a.chain.visible=false;});
}
function applyCreativeRider(r,dt,boost){
 const p=r.mount;if(!p?.custom||!creativeMount||r.crash||r.down)return;
 creativeMount.time+=Math.max(0,dt);const m=creativeMountMotion(p.id,creativeMount.time,r.v,boost,false,reducedSpeedMotion.matches);
 r.rider.position.set(0,p.lift+m.bob,0);creativeMount.root.position.y=m.bob;r.visualRig.parts[0].visible=false;
 creativeMount.wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*m.wing);creativeMount.engines.forEach(o=>o.scale.z=o.userData.restZ*m.engine);creativeMount.tails.forEach(o=>o.rotation.y=m.tail);stepMountStride(creativeMount,p.id,r.v,dt,boost,reducedSpeedMotion.matches,m.bob);stepMountFlight(creativeMount,p.id,creativeMount.time,boost,reducedSpeedMotion.matches);const reduced=reducedSpeedMotion.matches;creativeMount.rollers.forEach((o,i)=>{if(p.id==='banana'&&i===2)o.rotation.x=pedalPose(creativeMount.time,r.v,boost,reduced).phase;else if(!reduced)o.rotation.x-=r.v*dt/(p.id==='cart'?.15:p.id==='chair'?.11:.39);else o.rotation.x=0;});
 if(p.id==='banana'){walkPose(r,true,pedalPose(creativeMount.time,r.v,boost,reduced));r.runLegs.forEach(({g},i)=>g.position.x=(i?1:-1)*.24);const bite=bananaBite(creativeMount.time,r.v,boost,r.attack>0,reduced);creativeMount.bite=bite;creativeMount.snack.visible=bite>.78;creativeMount.snack.position.set(.14,1.93+p.lift,-.15);}
 if(p.posture==='standing'||p.posture==='hanging'){
  const hanging=p.posture==='hanging',gait={hip:hanging?[.10,-.10]:[.06,-.06],knee:hanging?[-.12,-.12]:[-.12,-.12],arm:hanging?[2.0,2.0]:[-.72,-.72]};walkPose(r,true,gait);r.upper.rotation.set(0,0,0);r.upper.position.set(0,0,0);r.arms.forEach((a,i)=>a.arm.position.fromArray(r.visualRig.shoulders[i]));
 }
 if(dt===0)r.arms.forEach((a,i)=>{const contact=mountGrip(p.id,i?1:-1,p.lift);if(contact)seatArm(r.visualRig,i,false,contact);});
}
function recoverRider(r){if(r.showHead)r.showHead.rotation.set(0,0,0);if(r!==player)updateRivalDetail(r,0,'high',true);r.strikeWindup=0;r.pendingHit=false;r.attack=0;r.attackRecovery=0;walkPose(r,false);if(r.visualRig)resetVehicleRig(r.visualRig,r.v);if(r.rider.parent!==r.body)r.body.add(r.rider);r.rider.position.set(0,0,0);r.rider.rotation.set(0,0,0);r.crash=null;r.recoil=0;r.down=0;r.airY=r.airV=r.landingPulse=0;r.suspension=null;if(r.mount?.custom)applyCreativeRider(r,0,false);if(r.funMount)poseFunRival(r,0);}
function crashPose(r,dt){if(!r.down)return;if(!r.crash){scene.updateMatrixWorld(true);scene.attach(r.rider);if(r.mount?.custom){walkPose(r,false);creativeMount.root.position.y=0;stepMountSpirit(creativeMount.spirit);creativeMount.wings.forEach((w,i)=>w.rotation.z=(i?1:-1)*.10);creativeMount.tails.forEach(o=>o.rotation.y=0);stepMountStride(creativeMount,r.mount.id,0,0,false,true,0);stepMountFlight(creativeMount,r.mount.id,0,false,true);creativeMount.rollers.forEach(o=>o.rotation.x=0);if(creativeMount.snack)creativeMount.snack.visible=false;creativeMount.engines.forEach(o=>o.scale.z=o.userData.restZ);}r.crash={t:0,phase:'fall',walkDistance:0,v:Math.min(12,Math.max(4,r.v*.55)),side:r===player?-1:(r.x>player.x?1:-1),start:r.rider.position.clone(),yaw:r.root.rotation.y};r.attack=0;r.pendingHit=false;if(r===player)say('摔车！');}let c=r.crash;c.t+=dt;const o=r.rider;const smooth=x=>{x=THREE.MathUtils.clamp(x,0,1);return x*x*(3-2*x)};const ground=()=>height(-o.position.z,o.position.x-center(-o.position.z));const phase=p=>{c.phase=p;c.t=0;c.start=o.position.clone();c.rot=o.rotation.clone();};
if(c.phase==='fall'){let u=Math.min(1,c.t/.65);o.position.x=c.start.x+c.side*2.5*u;o.position.z=c.start.z-c.v*.65*(u-u*u*.5);o.position.y=ground()+.18+Math.max(0,Math.sin(u*Math.PI)*1.05);o.rotation.set(u*.8,c.yaw,c.side*u*1.45);if(u>=1)phase('ground');}
else if(c.phase==='ground'){if(c.t>=.35){phase('rise');if(r===player)say('起身！');}}
else if(c.phase==='rise'){
 const u=smooth(c.t/.55),gait=recoveryGait(0,0,'rise',u);
 walkPose(r,true,gait);o.rotation.set(c.rot.x*(1-u)+gait.lean,c.yaw,c.rot.z*(1-u));
 o.position.y=c.start.y*(1-u)+(ground()-.16)*u-.12*Math.sin(Math.PI*u);
 if(c.t>=.55){phase('approach');if(r===player)say('返回座驾！');}
}
else if(c.phase==='approach'){
 const target=r.root.localToWorld(new THREE.Vector3(-.85,0,.15)),dx=target.x-o.position.x,dz=target.z-o.position.z,dist=Math.hypot(dx,dz),{step,speed}=recoveryApproach(dist,dt);
 if(dist>.001){o.position.x+=dx/dist*step;o.position.z+=dz/dist*step;o.rotation.y=Math.atan2(-dx,-dz);}
 c.walkDistance+=step;const gait=recoveryGait(c.walkDistance,speed);walkPose(r,true,gait);
 o.rotation.x=gait.lean;o.rotation.z=0;o.position.y=ground()-.16+gait.bob;
 if(dist-step<.10&&Math.abs(r.v)<.2){phase('brace');if(r===player)say(r.mount?.recovery==='harness'?'重新挂上吊带！':r.mount?.recovery==='board'?'准备登乘！':'扶正座驾！');}
}
else if(c.phase==='brace'){
 const u=smooth(c.t/.30),target=r.root.localToWorld(new THREE.Vector3(0,0,.15)),yaw=Math.atan2(o.position.x-target.x,o.position.z-target.z),delta=Math.atan2(Math.sin(yaw-c.rot.y),Math.cos(yaw-c.rot.y)),gait=recoveryGait(0,0,'brace',u);
 walkPose(r,true,gait);o.rotation.set(gait.lean,c.rot.y+delta*u,0);o.position.y=ground()-.16-.07*u;r.body.rotation.z=(r.mount?.custom ? .2 : 1.15)*(1-u);
 if(c.t>=.30){phase('mount');if(r===player)say('重新上车！');}
}
else if(c.phase==='mount'){
 const u=smooth(c.t/.35),gait=recoveryGait(0,0,'mount',u);
 r.body.rotation.z=0;r.root.updateMatrixWorld(true);const target=r.body.getWorldPosition(new THREE.Vector3());if(r.mount?.custom)target.y+=r.mount.lift;else if(r.funMount)target.y+=r.funMount.profile.lift;
 o.position.copy(c.start).lerp(target,u);o.position.y+=Math.sin(Math.PI*u)*.12;
 const delta=Math.atan2(Math.sin(r.root.rotation.y-c.rot.y),Math.cos(r.root.rotation.y-c.rot.y));
 o.rotation.set(gait.lean,c.rot.y+delta*u,0);walkPose(r,u<.72,gait);
 if(c.t>=.35){recoverRider(r);r.body.rotation.z=0;r.v=0;if(r===player){r.recoveryGrace=1.6;say('继续竞速！');}}
}}

const combatCanvas=$('combatFX'),combatCtx=combatCanvas.getContext('2d');function combatDraw(dt){
 const w=roadViewport.width,h=roadViewport.height,dpr=Math.min(devicePixelRatio,renderScale,roadViewport.handheld&&$('frameLimit').value==='30'?1:Infinity);
 if(combatCanvas.width!==Math.round(w*dpr)||combatCanvas.height!==Math.round(h*dpr)){combatCanvas.width=Math.round(w*dpr);combatCanvas.height=Math.round(h*dpr);}
 const active=running&&!paused&&!finished&&!document.hidden&&!$('racePause')?.open;
 const reduced=reducedSpeedMotion.matches,q=renderSettings.q;
 if(!active){player.combatCue=null;hitFX=0;}
 const cue=player.combatCue;
 const moment=active?combatMoment(cue,reduced,q):null;
 if(cue){if(moment)cue.age+=Math.max(0,dt);else player.combatCue=null;}
 const swing=active&&player.attack>0&&!reduced,legacy=active&&hitFX>0&&!reduced;
 const activeFX=swing||legacy||!!moment;
 if(!activeFX&&!combatDraw.dirty)return;
 const c=combatCtx;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);combatDraw.dirty=activeFX;
 const unit=Math.min(w,h),span=unit*.24;
 if(swing){
  const p=1-player.attack/(player.attackDuration||.22),style=combatStyle(player.weapon,player.kicking),motion=combatMotion(p,player.weapon,player.kicking);
  c.save();c.translate(w*.5,h*.53);c.scale(player.side<0?-1:1,1);c.globalAlpha=motion*.82;c.strokeStyle=style.color;c.shadowColor=style.color;c.shadowBlur=q==='high'?10:0;
  const count=q==='low'?1:style.arcs;
  for(let j=0;j<count;j++){c.lineWidth=Math.max(1,style.width-j);c.beginPath();c.ellipse(10,15,span*(.55+j*.12)*style.spread,span*(.27+j*.05),-.28,-1.25+p*.85,.25+p*.8);c.stroke();}
  c.restore();
 }
 if(legacy){hitFX=Math.max(0,hitFX-dt*2.5);c.save();c.translate(w*(.5+hitSide*.14),h*.49);c.globalAlpha=hitFX;c.strokeStyle='#ffce65';for(let i=0;i<(q==='low'?6:q==='mid'?10:14);i++){let a=i*2.399,r=(1-hitFX)*unit*.16+10;c.beginPath();c.moveTo(Math.cos(a)*r,Math.sin(a)*r);c.lineTo(Math.cos(a)*(r+16),Math.sin(a)*(r+16));c.stroke();}c.restore();}
 else if(reduced)hitFX=0;
 if(moment){
  c.save();c.translate(w*(.5+moment.side*.14),h*.46);c.globalAlpha=moment.alpha;c.strokeStyle=moment.color;c.fillStyle=moment.color;
  for(let i=0;i<moment.particles;i++){const a=i*2.399,r=(.025+moment.progress*.12)*unit*moment.spread,len=unit*.045*(1-moment.progress);c.lineWidth=1+i%2;c.beginPath();c.moveTo(Math.cos(a)*r,Math.sin(a)*r);c.lineTo(Math.cos(a)*(r+len),Math.sin(a)*(r+len));c.stroke();}
  if(!reduced&&moment.kind==='blocked'){c.lineWidth=2;c.beginPath();c.arc(0,0,unit*(.04+.04*moment.progress),0,Math.PI*2);c.stroke();}
  c.font='900 '+Math.max(14,Math.min(26,unit*.044))+'px system-ui';c.textAlign='center';c.shadowColor='#111820';c.shadowBlur=3;c.fillText(moment.label,0,-unit*.09);c.restore();
 }
}
function impact(n){if(player.down||player.recoveryGrace>0||shield>0)return;player.contacts=(player.contacts||0)+1;if(effectsProfile().enabled&&running&&!paused&&!finished&&!document.hidden)groundFX.spark(pos(player.d,player.x),n);cleanD=0;flash=.4;beep(60);boostActive=false;if(n>=18){player.mountFalls=(player.mountFalls||0)+1;player.rescueWindow=8;player.rescueAt=player.d;player.rescueHeavy=false;player.down=1;player.v=Math.sign(player.v)*Math.min(18,Math.abs(player.v)*.35);jumpY=jumpV=0;obstacleLock=Math.max(obstacleLock,1.4);say('摔车！');markClip('碰撞摔车')}else{player.v*=1-.38/(player.mountBalance?.armor??1);obstacleLock=Math.max(obstacleLock,.55);}}function pose(r,dt,steer=0,visual={}){const air=r.down?0:r===player?jumpY:(r.airY||0),vy=r===player?jumpV:(r.airV||0);r.root.position.copy(pos(r.d,r.x,air));r.root.rotation.y=-Math.atan(slope(r.d));const pitch=air>0?Math.atan2(vy,Math.max(12,Math.abs(r.v))):Math.atan(grade(r.d,r.x));const mount=r.mount||mountProfile('sport'),sprung=!r.down&&mount.mechanical;if(!r.suspension||dt===0||(!sprung&&r.wasSprung))r.suspension=suspensionState(r.v);r.wasSprung=sprung;const surf=roadSurface(mode,r.d,r.x);if(sprung)suspensionStep(r.suspension,{speed:r.v,d:r.d,roughness:surf.id==='main'?.12:surf.id==='branch'?.55:1,airborne:air>0,landing:r.landingPulse||0},dt);r.landingPulse=0;const suspension=suspensionPose(r.suspension);r.body.position.y=suspension.heave;r.wheels.forEach((w,i)=>w.position.y=.43+(i===0?suspension.front:suspension.rear));r.body.rotation.x=THREE.MathUtils.lerp(r.body.rotation.x,Math.max(-.55,Math.min(.55,pitch+suspension.pitch)),dt===0?1:Math.min(1,dt*10));r.body.rotation.z=THREE.MathUtils.lerp(r.body.rotation.z,r.down?(['brace','mount'].includes(r.crash?.phase)?r.body.rotation.z:mount.custom ? .2 : 1.15):Math.max(-.65,Math.min(.65,-steer*.34+(air>0?0:curveFeedback(r.d,r.v,surf.id,rain.visible).lean))),Math.min(1,dt*9));r.wheels.forEach(w=>w.rotation.x-=r.v*dt/.43);if(r.visualRig){if(!r.crash&&(dt===0||r.down))resetVehicleRig(r.visualRig,r.v);animateVehicleRig(r.visualRig,{speed:r.v,steer:visual.steer??steer,boost:visual.boost,braking:visual.braking,air,vy,down:!!r.down,night:visual.night,rain:visual.rain,distance:Math.abs(r.d-player.d),mechanical:mount.mechanical,quality:visual.quality||"high"},dt);}if(mount.custom&&!r.down&&!r.crash)applyCreativeRider(r,dt,visual.boost);r.kickLeg.visible=!!r.kicking&&r.attack>0;r.kickLeg.scale.x=r.side;r.kickLeg.rotation.z=-r.side*Math.sin(Math.PI*(1-r.attack/(r.attackDuration||.22)))*1.5;r.arms.forEach((a,i)=>{let active=!r.kicking&&r.attack>0&&r.side===(i?1:-1),t=active?(onlineRace?Math.sin(Math.PI*(1-r.attack/(r.attackDuration||.22))):combatMotion(1-r.attack/(r.attackDuration||.22),r.weapon,r.kicking)):0;a.arm.rotation.z=(i?1:-1)*t*1.9;a.arm.rotation.y=-(i?1:-1)*t*1.5;a.club.visible=active&&r.weapon===1;a.chain.visible=active&&r.weapon===2;a.chain.rotation.z=(i?1:-1)*t*2;a.club.scale.setScalar(1.65);a.chain.scale.setScalar(1.65);a.arm.scale.setScalar(1+t*.27);if(r.visualRig&&!r.down&&!r.crash&&(mount.posture==='seated'||mount.posture==='cockpit')){let contact=mountGrip(mount.id,i?1:-1,mount.lift);if(mount.id==='banana'&&i===1&&!active&&creativeMount?.bite){const b=creativeMount.bite;contact=contact.map((x,j)=>x+([.14,1.93,-.15][j]-x)*b);}if(contact)seatArm(r.visualRig,i,active,contact);else seatArm(r.visualRig,i,active)}});if(r===player&&r.pendingHit&&r.attack>0&&r.attack-dt<=(r.attackDuration||.22)*.65){if(!r.down)resolveStrike();else r.pendingHit=false;}if(mount.custom&&!r.down&&!r.crash&&(mount.posture==='standing'||mount.posture==='hanging'))r.arms.forEach((a,i)=>{if(!(r.attack>0&&r.side===(i?1:-1)&&!r.kicking)){const contact=mountGrip(mount.id,i?1:-1,mount.lift);if(contact)seatArm(r.visualRig,i,false,contact);else{a.arm.rotation.set(-.72,0,(i?1:-1)*.22);a.arm.scale.setScalar(1);}}else a.arm.rotation.x=0;});if(r===player&&r.showHead){const p=riderShowPose(mount.id,typeof raceSeconds==='number'?raceSeconds:0,{speed:r.v,steer,boost:!!visual.boost,attack:r.attack>0,air:air>0,down:!!r.down,reduced:reducedSpeedMotion.matches});r.showHead.rotation.set(p.pitch,p.yaw,p.roll);}r.attack=Math.max(0,r.attack-dt);if(r.recoil>0){r.body.rotation.z+=-(r.recoilSide||r.side||1)*r.recoil*.46;r.recoil=Math.max(0,r.recoil-dt*3.5);}if(r.funMount)poseFunRival(r,dt,visual.boost);crashPose(r,dt)}
const rushCanvas=$('rushFX'), rushCtx=rushCanvas.getContext('2d');
let rush=0,speedFX={rush:0,pulse:0,boost:false};let speedHighlight={label:'',pulse:0};
function speedEvent(kind){
 syncSpeedRun(speedStats,raceSeconds,player.contacts||0,player.rescues||0,!!player.down);
 if(player.down)return;
 if(recordSpeedRun(speedStats,kind,raceSeconds)){noise(.17,.045,kind==='near'?1700:1000,300);tone(330,620,.11,.035,'sine');}
}const baseFov=68;const reducedSpeedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const streaks=Array.from({length:65},()=>({angle:Math.random()*Math.PI*2,phase:Math.random(),length:.055+Math.random()*.11,rate:.55+Math.random()*1.1}));
function drawRush(dt, strength){
 const w=roadViewport.width,h=roadViewport.height,dpr=Math.min(devicePixelRatio,renderScale,roadViewport.handheld&&$('frameLimit').value==='30'?1:Infinity);
 if(rushCanvas.width!==Math.round(w*dpr)||rushCanvas.height!==Math.round(h*dpr)){rushCanvas.width=Math.round(w*dpr);rushCanvas.height=Math.round(h*dpr);}
 const label=$('boostLabel'),title=speedHighlight.label||'NITRO';if(label.textContent!==title)label.textContent=title;label.style.opacity=speedHighlight.label?1:rush;if(strength<.005&&!drawRush.dirty)return;
 rushCtx.setTransform(dpr,0,0,dpr,0,0);rushCtx.clearRect(0,0,w,h);drawRush.dirty=strength>=.005;
 if(!drawRush.dirty)return;
 const cx=w*.5,cy=h*.5,R=Math.hypot(w,h)*.6,fx=effectsProfile();
 const halo=rushCtx.createRadialGradient(cx,cy,Math.min(w,h)*.35,cx,cy,R);
 halo.addColorStop(0,activeTheme[2]+'00');halo.addColorStop(1,activeTheme[2]+Math.round(strength*fx.halo*255).toString(16).padStart(2,'0'));rushCtx.fillStyle=halo;rushCtx.fillRect(0,0,w,h);
 const count=renderSettings.q==='low'?24:renderSettings.q==='mid'?40:streaks.length;for(let i=0;i<count;i++){const l=streaks[i];l.phase=(l.phase+dt*l.rate*(.7+strength+speedFX.pulse*.45))%1;const r=R*(.42+l.phase*.65), end=r+R*l.length*strength*(1+speedFX.pulse*.25),dx=Math.cos(l.angle),dy=Math.sin(l.angle);const x=cx+dx*r,y=cy+dy*r,ex=cx+dx*end,ey=cy+dy*end;
 const g=rushCtx.createLinearGradient(x,y,ex,ey);g.addColorStop(0,'rgba(130,220,255,0)');g.addColorStop(1,`rgba(200,240,255,${strength*fx.streak*Math.sin(Math.PI*l.phase)})`);rushCtx.strokeStyle=g;rushCtx.lineWidth=(1+strength*1.5)*fx.streakWidth;rushCtx.beginPath();rushCtx.moveTo(x,y);rushCtx.lineTo(ex,ey);rushCtx.stroke();}
}
const chaosNames={ice:'打滑 / 冰冻',bomb:'炸弹倒计时'};
let chaos={},event=null,nextEvent=12,lastRoadEvent='',combo=0,comboTime=0,cleanD=0,passed=new Set();
const dangerHUD=document.createElement('div');dangerHUD.id='dangerHUD';dangerHUD.setAttribute('role','status');dangerHUD.innerHTML='<div class="danger-comic-head"><span class="danger-bang" aria-hidden="true">!</span><strong id="dangerTitle">注意危险</strong><span class="danger-en" aria-hidden="true">DANGER!</span></div><div id="dangerDetail"></div><div id="dangerAction"></div>';document.body.appendChild(dangerHUD);
let dangerState={},dangerAt=-Infinity;
function resetDanger(){dangerState={};dangerAt=-Infinity;dangerHUD.style.display='none';delete dangerHUD.dataset.level;delete dangerHUD.dataset.lane;}
function updateDanger(now,active){
 if(!active||player.v<=3){dangerHUD.style.display='none';dangerCue(dangerState,null,now/1000);dangerAt=-Infinity;return;}
 if(now-dangerAt<100)return;dangerAt=now;
 const list=[],lead=Math.max(30,player.v*5+10);
 const gap=absoluteCrossing((id,d)=>crossingAheadRaw(id,d,lead),raceTerrain.id,player.d);
 if(gap)list.push({id:'bridge:'+gap.start,name:'前方断桥',d:gap.start,x:0,half:gap.half,depth:0,always:true,directional:true,action:player.x<0?'← 左侧绕行 · 减速':'右侧绕行 → · 减速'});
 if(!onlineRace){
  if(event&&!event.passed)list.push({id:'event:'+event.d,name:event.name,d:event.d,x:event.x,half:event.half,depth:6,always:true,directional:true,action:event.safeX<0?'← 左侧绕行':'右侧绕行 →'});
  if(boss&&player.d<boss.d+7)list.push({id:'boss:'+boss.d,name:boss.name,d:boss.d,x:0,half:7,depth:7,always:true,action:'减速 · 观察巨兽移动'});
  if(wanted>=2){const d=blockDistance(player.d);list.push({id:'block:'+d,name:'警察路障',d,x:0,half:3.4,depth:1.6,directional:true,always:true,action:player.x<0?'← 左侧绕行':'右侧绕行 →'});}
  if(rules.traffic)for(const [i,r] of traffic.entries()){
   if(r===police&&!wanted)continue;
   list.push({id:'traffic:'+i+':'+(r.warningGeneration||0),name:r.truck?'前方卡车':'前方车辆',d:r.d,x:r.x,v:r.v,half:r.truck?1.85:1.45,depth:r.truck?3.8:2.8,traffic:true,action:'减速 · 确认空隙后变道'});
  }
  if(realm&&rules.chaos)for(const [i,a] of herd.entries()){
   if(!a.root.visible)continue;const d=-a.root.position.z,x=a.root.position.x-center(d);
   list.push({id:'herd:'+i+':'+Math.round(d/100),name:'恐龙靠近',d,x,half:3.8,depth:5.5,action:'减速 · 远离恐龙'});
  }
 }else{
  // Same authored barrier coordinates as renderer/collision; no network or protocol changes.
  for(let z=Math.max(0,Math.floor((player.d-10)/STEP)*STEP);z<=player.d+lead;z+=STEP){const x=obstacleLane(z,onlineRace.laps);if(x!==undefined)list.push({id:'online:'+z,name:'前方路障',d:z+5,x,half:1.2,depth:2,directional:true,action:'减速 · 绕开路障'});}
 }
 const alert=dangerAlert(player,list);
 if(!alert){dangerHUD.style.display='none';dangerCue(dangerState,null,now/1000);return;}
 dangerHUD.style.display='block';dangerHUD.dataset.level=alert.level;dangerHUD.dataset.lane=alert.lane;
 const title=alert.level==='urgent'?'危险！立即避让':'注意危险！',detail=alert.name+' · '+alert.distance+'m';
 for(const [id,value] of [['dangerTitle',title],['dangerDetail',detail],['dangerAction',alert.action]])if($(id).textContent!==value)$(id).textContent=value;
 if(dangerCue(dangerState,alert,now/1000)){tone(alert.level==='urgent'?920:660,alert.level==='urgent'?660:530,.13,.08,'triangle');if(alert.level==='urgent')tone(920,660,.12,.07,'triangle',.17);}
}
function bonus(n,label){if(!rules.reward||secretRun.tainted)return;coins+=n;if(!rules.survival){save.cash+=n;persist();}say(label+' +'+n);}
function pickupCombo(){combo=comboTime>0?combo+1:1;comboTime=4;if(combo%3===0)bonus(100,'拾取 COMBO ×'+combo);}
let obstacleLock=0, framePrevD=0, framePrevX=0;
function sweptContact(pd,px,od,ox,d,x,halfD,halfX){let a=pd-od,b=player.d-d,c=px-ox,e=player.x-x,lo=0,hi=1;if(Math.min(a,b)>halfD||Math.max(a,b)<-halfD||Math.min(c,e)>halfX||Math.max(c,e)<-halfX)return false;for(let [u,v,h] of [[a,b,halfD],[c,e,halfX]]){let delta=v-u;if(Math.abs(delta)<1e-8){if(Math.abs(u)>h)return false;continue;}let t1=(-h-u)/delta,t2=(h-u)/delta;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));if(lo>hi)return false;}return true;}
const contactLatch=new Set();
// Traffic impacts use closing speed along the contact normal (m/s), not absolute bike speed.
function trafficCollision(r,pd,px,od,ox,hd,hx,dt){const a=pd-od,b=player.d-r.d,c=px-ox,e=player.x-r.x;const entry=(u,v,h)=>Math.abs(u)>h&&Math.abs(v-u)>1e-8?((Math.sign(u)*h-u)/(v-u)):-Infinity;const ed=entry(a,b,hd),ex=entry(c,e,hx);const axis=ed===-Infinity&&ex===-Infinity?(Math.abs(a)/hd>=Math.abs(c)/hx?'d':'x'):ed>=ex?'d':'x';const delta=axis==='d'?player.v-r.v:dt>1e-6?(e-c)/dt:0;const side=Math.sign(axis==='d'?a:c)||Math.sign(axis==='d'?b:e)||-Math.sign(delta)||-1;const closing=Math.max(0,-side*delta);const threshold=r.crashThreshold??(r.truck?20:25);return {axis,side,closing,crash:closing>=threshold};}
function trafficFollow(r){if(r.trafficAxis==='d'&&r.trafficSide===-1&&player.v>Math.max(0,r.v))player.v=Math.max(0,r.v);else if(r.trafficAxis==='d'&&r.trafficSide===1&&player.v<0)player.v=0;boostActive=false;}
function trafficImpact(r,hit,name){if(hit.closing<.25)return false;if(hit.crash)return obstacleImpact(name,true);const speed=player.v,light=hit.closing<5;player.contacts=(player.contacts||0)+1;player.v=speed*(1-Math.min(.55,(.06+hit.closing*.025)/(player.mountBalance?.armor??1)));trafficFollow(r);if(!light){player.rescueWindow=8;player.rescueAt=player.d;player.rescueHeavy=r.rescueHeavy!==false;}cleanD=0;flash=light?.18:.42;beep(light?65:48);say(name+(light?' · 轻微擦碰':' · 撞击减速！'));return true;}
// Equal-class rider contacts: ordinary bumps cost speed, not a forced dismount.
function bikeFollow(r){if(r.trafficAxis==='d'){if(r.trafficSide===-1&&player.v>Math.max(0,r.v))player.v=Math.max(0,r.v);else if(r.trafficSide===1&&r.v>Math.max(0,player.v))r.v=Math.max(0,player.v);}boostActive=false;}
function bikeImpact(r,hit){if(hit.closing<.25)return false;const light=hit.closing<5,extreme=!r.down&&hit.closing>=(hit.axis==='d'?40:22),playerProtected=shield>0||player.recoveryGrace>0,rivalProtected=r.itemShield>0||r.recoveryGrace>0,playerFall=extreme&&!playerProtected,rivalFall=extreme&&!rivalProtected;const severity=Math.min(1,hit.closing/30),baseLoss=.025+.19*severity,playerWeight=hit.axis==='d'?(hit.side<0?1.35:.75):1,rivalWeight=hit.axis==='d'?(hit.side>0?1.35:.75):1;const side=r.x>=player.x?1:-1;if(playerFall){obstacleImpact('摩托车',true);player.rescueHeavy=false;}else{player.contacts=(player.contacts||0)+1;player.v*=1-Math.min(.32,baseLoss*playerWeight/(player.mountBalance?.armor??1));player.recoil=Math.max(player.recoil||0,Math.min(.8,hit.closing/24));player.recoilSide=-side;if(!light){player.rescueWindow=8;player.rescueAt=player.d;player.rescueHeavy=false;}}if(!r.down){if(rivalFall){r.down=1;r.v=0;r.airY=r.airV=0;r.attack=0;r.strikeWindup=0;r.pendingHit=false;}else{r.v=Math.max(0,r.v*(1-Math.min(.32,baseLoss*rivalWeight)));r.recoil=Math.max(r.recoil||0,Math.min(.8,hit.closing/24));r.recoilSide=side;}}if(!playerFall&&!rivalFall)bikeFollow(r);boostActive=false;cleanD=0;flash=extreme?.6:light?.12:.3;beep(extreme?48:light?75:60);say(playerFall&&rivalFall?'猛烈撞击 · 双方摔车！':playerFall?'猛烈撞击 · 你摔车了！':rivalFall?'猛烈撞击 · 对手摔车！':extreme?'保护防摔 · 双方减速':light?'摩托车 · 双方擦碰':'摩托车 · 双方减速！');return true;}
function vehicleContact(r,pd,px,od,ox,hd,hx,h,heavy,name,dt=0){const touching=Math.abs(player.d-r.d)<=hd+.5&&Math.abs(player.x-r.x)<=hx+.4;if(!touching)contactLatch.delete(r);if(!touching&&!sweptContact(pd,px,od,ox,r.d,r.x,hd,hx))return;const altitude=relativeAltitude(r,r.airY||0);if(Math.abs(altitude)>=h)contactLatch.delete(r);if(player.down||Math.abs(altitude)>=h)return;if(contactLatch.has(r)){if(touching&&!r.airContact){if(heavy)trafficFollow(r);else if(!r.down&&!player.down)bikeFollow(r);else trafficFollow(r);}return;}if(!sweptContact(pd,px,od,ox,r.d,r.x,hd,hx))return;r.airContact=false;if(heavy){const hit=trafficCollision(r,pd,px,od,ox,hd,hx,dt);r.trafficAxis=hit.axis;r.trafficSide=hit.side;if(trafficImpact(r,hit,name))contactLatch.add(r);return;}if(!heavy&&name==='摩托车'&&jumpY>.25&&altitude>.25&&player.v>0){r.airContact=true;contactLatch.add(r);r.v=Math.max(0,r.v*.55);r.itemSlow=Math.max(r.itemSlow||0,1.8);r.recoil=1;r.recoilSide=r.x>=player.x?1:-1;hitFX=1;hitSide=r.recoilSide;beep(85);say('飞跃撞击 · 对手减速！');return;}const hit=trafficCollision(r,pd,px,od,ox,hd,hx,dt);r.trafficAxis=hit.axis;r.trafficSide=hit.side;if(bikeImpact(r,hit))contactLatch.add(r);}

function obstacleProtected(){return shield>0;}
function obstacleImpact(name,severe=false){if(player.down)return false;let speed=player.v,protectedHit=obstacleProtected()||player.recoveryGrace>0;let crash=severe&&!protectedHit;if(!protectedHit)impact(crash?24:14);else player.contacts=(player.contacts||0)+1;player.rescueWindow=8;player.rescueAt=player.d;player.rescueHeavy=severe&&!/恐龙|巨型|巨兽|沙虫|触手/.test(name);player.v=crash?0:Math.sign(speed)*Math.min(Math.abs(player.v),Math.abs(speed)*.38,16);if(crash){jumpY=jumpV=0;}obstacleLock=Math.max(obstacleLock,crash?1.4:.85);boostActive=false;cleanD=0;flash=.65;beep(48);say(name+(crash?' · 撞击摔车！':protectedHit?' · 保护防摔，碰撞减速！':' · 碰撞减速！'));return true;}
function staticContact(key,name,pd,px,d,x,hd,hx,dt,threshold=20){const r={d,x,v:0,crashThreshold:threshold};if(contactLatch.has(key)){r.trafficAxis=key.trafficAxis;r.trafficSide=key.trafficSide;trafficFollow(r);return false;}const hit=trafficCollision(r,pd,px,d,x,hd,hx,dt);r.trafficAxis=key.trafficAxis=hit.axis;r.trafficSide=key.trafficSide=hit.side;if(trafficImpact(r,hit,name)){contactLatch.add(key);return true;}return false;}
// Roadside collision volumes cached per chunk; flat road surfaces and distant scenery are excluded.
const chunkCollisionCache=new WeakMap();
function roadsideVolumes(group){let list=chunkCollisionCache.get(group);if(!list){list=[];group.updateWorldMatrix(true,true);group.traverse(o=>{if(!o.isMesh||o.userData.groundStrip||o.userData.visualDetail)return;if(o.userData.roadArch){const d=-o.position.z;for(const side of [-1,1])list.push({o,d,x:side*9.8,hd:.75,hx:.6,low:0,high:4.5});return;}let b=new THREE.Box3().setFromObject(o);if(b.isEmpty())return;let d=-(b.min.z+b.max.z)/2,baseY=height(d),mid=center(d),minX=b.min.x-mid,maxX=b.max.x-mid;if(maxX< -23||minX>23||b.max.y<baseY+.18||b.min.y>baseY+4.5||b.max.y-b.min.y<.12)return;list.push({o,d,x:(minX+maxX)/2,hd:(b.max.z-b.min.z)/2+1,hx:(maxX-minX)/2+.45,low:b.min.y-baseY,high:b.max.y-baseY});});chunkCollisionCache.set(group,list);}return list;}
function roadsideContact(pd,px,dt){if(player.down)return;let from=Math.floor((Math.min(pd,player.d)-30)/STEP)*STEP,to=Math.ceil((Math.max(pd,player.d)+30)/STEP)*STEP;for(let z=from;z<=to;z+=STEP){let group=chunks.get(z);if(!group)continue;let list=roadsideVolumes(group);for(let c of list){let touching=Math.abs(player.d-c.d)<c.hd+.5&&Math.abs(player.x-c.x)<c.hx+.4;if(!touching)contactLatch.delete(c.o);if(!sweptContact(pd,px,c.d,c.x,c.d,c.x,c.hd,c.hx))continue;const rel=height(player.d,player.x)+jumpY-height(c.d);if(rel>c.high||rel+2<c.low)continue;if(staticContact(c.o,'路旁障碍',pd,px,c.d,c.x,c.hd,c.hx,dt,c.high-c.low>2?20:30))return;}}}
function blockDistance(d){return Math.max(1,Math.ceil((d-4)/750))*750;}
function roadblockContact(pd,px,dt){const d=blockDistance(Math.min(pd,player.d));const touching=Math.abs(player.d-d)<=2.1&&Math.abs(player.x)<=3.8;if(!touching)contactLatch.delete(barricade);if(relativeAltitude({d,x:0})>=1.5||player.down||!sweptContact(pd,px,d,0,d,0,1.6,3.4))return;staticContact(barricade,'警察路障',pd,px,d,0,1.6,3.4,dt,20);}

// Emergency recovery never advances race progress, grants items or cancels penalties.
function chooseRescuePoint(d,x,impactD,heavy,minD,isSafe,lanesAt=()=>[0,-3.5,3.5,-5.5,5.5].sort((a,b)=>Math.abs(a-x)-Math.abs(b-x)),legacy=false){const start=Math.max(minD,Math.min(d,impactD));if(legacy&&!heavy){for(const lane of lanesAt(d)){if(Math.abs(lane-x)>=1.2&&isSafe(d,lane))return {d,x:lane};}}let fallback=null;const visited=new Set();for(const back of [10,20,30,45,60,80]){const target=Math.max(minD,start-back);if(visited.has(target))continue;visited.add(target);for(const lane of lanesAt(target)){if(!isSafe(target,lane))continue;const point={d:target,x:lane};if(legacy)return point;fallback??=point;let clear=true;for(let ahead=2;ahead<=14;ahead+=2){if(!isSafe(target+ahead,lane)){clear=false;break;}}if(clear)return point;}}return fallback;}
function rescueSafe(d,x){if(gapUnsafe(raceTerrain.id,d,x,1.5)||Math.abs(grade(d,x))>.38)return false;const overlap=(od,ox,hd,hx)=>Math.abs(d-od)<=hd+1.6&&Math.abs(x-ox)<=hx+.8;const b=branchAt(mode,d);if(Math.abs(x)>5.5&&(!b||Math.abs(x-b.x)>b.half-1))return false;for(const r of (rules.rivals?rivals:[])){if(overlap(r.d,r.x,2.05,.88))return false;}for(const r of (rules.traffic?traffic:[])){if(r===police&&!wanted)continue;if(overlap(r.d,r.x,r.truck?3.8:2.8,r.truck?1.85:1.45))return false;}if(event&&overlap(event.d,event.x,6,event.half))return false;if(boss&&overlap(boss.d,boss.x,7,4.8))return false;if(wanted>=2&&overlap(Math.max(1,Math.round(d/750))*750,0,1.6,3.4))return false;if(realm&&rules.chaos){if(overlap(rexD,rexX,5.8,2.8))return false;for(const a of [roadsideRex,...herd]){if(a.root.visible){let od=-a.root.position.z,ox=a.root.position.x-center(od);if(overlap(od,ox,6,4.6))return false;}}}for(let z=Math.floor((d-30)/STEP)*STEP;z<=Math.ceil((d+30)/STEP)*STEP;z+=STEP){let group=chunks.get(z);if(!group)continue;for(const c of roadsideVolumes(group)){if(c.low>2||c.high<0)continue;if(overlap(c.d,c.x,c.hd,c.hx))return false;}}if(loot.some(o=>overlap(o.d,o.x,2,1.65)))return false;return true;}
function canRescue(){return running&&!paused&&!finished&&!onlineRace?.done&&!onlineRace?.escapeCaught&&(player.down||player.rescueWindow>0||obstacleLock>0)&&!(player.rescueCooldown>0);}
function emergencyRescue(){if(!canRescue())return false;const minD=mode==='rift'&&realm?GATE:0;const target=chooseRescuePoint(player.d,player.x,Number.isFinite(player.rescueAt)&&player.rescueWindow>0?player.rescueAt:player.d,player.rescueHeavy,minD,rescueSafe,typeof rescueLanes==='function'?(d)=>rescueLanes(mode,d,player.x):undefined,!!onlineRace);if(!target){say('附近暂无安全复位点，请等待障碍移开');return false;}const retreat=Math.max(0,Math.round(player.d-target.d)),lateral=target.x-player.x;recoverRider(player);player.rescues=(player.rescues||0)+1;groundFX.clear();Object.assign(player,{d:target.d,x:target.x,v:0,attack:0,attackRecovery:0,pendingHit:false,kicking:false,recoil:0,recoveryGrace:0,rescueWindow:0,rescueCooldown:5,rescueAt:target.d,rescueHeavy:false});player.body.rotation.set(0,0,0);jumpY=jumpV=0;player.airKind="";player.landingShake=0;boostActive=false;obstacleLock=0;cleanD=0;hitStop=0;contactLatch.clear();clearControls();framePrevD=target.d;framePrevX=target.x;pose(player,0,0);say((retreat>0?'已后退 '+retreat+'m':'已复位')+(Math.abs(lateral)>=1.2?(lateral<0?' · 已向左侧复位':' · 已向右侧复位'):' · 重新选择路线'));return true;}
function crossingPlayer(d0,x0,y0){
 const hit=gapContact(raceTerrain.id,d0,x0,y0,player.d,player.x,jumpY);if(!hit)return false;
 player.d=hit.d;player.x=hit.x;jumpY=jumpV=0;player.airKind='';
 if(!player.down)obstacleImpact('断桥落差',true);
 player.v=0;boostActive=false;player.rescueWindow=8;player.rescueAt=player.d;player.rescueHeavy=true;
 say('断桥 · 请从两侧绕行或飞跃');return true;
}
function crossingRival(r,d0,x0,y0){const hit=gapContact(raceTerrain.id,d0,x0,y0,r.d,r.x,r.airY||0);if(!hit)return false;r.d=hit.d;r.x=hit.x;r.airY=r.airV=0;r.v=0;return true;}
function rescueHUD(){const b=$('rescueBtn'),eligible=running&&!paused&&!finished&&(player.down||player.rescueWindow>0||obstacleLock>0);b.hidden=mobile?(!running||finished):!eligible;b.disabled=!canRescue();const label=mobile?(player.rescueCooldown>0?'↶\n'+Math.ceil(player.rescueCooldown)+'s':'↶\n复位'):(player.rescueCooldown>0?'↶ 复位 '+Math.ceil(player.rescueCooldown)+'s':'↶ 紧急复位');if(b.textContent!==label)b.textContent=label;}
$('rescueBtn').addEventListener('click',emergencyRescue);addEventListener('keydown',e=>{if(e.key.toLowerCase()==='f'&&!e.repeat&&canRescue()){e.preventDefault();emergencyRescue();}});

function resetChaos(){contactLatch.clear();obstacleLock=0;clearEvent();chaos={};nextEvent=10+Math.random()*6;lastRoadEvent='';combo=comboTime=cleanD=0;passed.clear();player.root.scale.setScalar(1);}
function clearEvent(){if(event){contactLatch.delete(event);scene.remove(event.root);let ms=new Set();event.root.traverse(o=>{o.geometry?.dispose();if(o.material)ms.add(o.material)});ms.forEach(m=>m.dispose());event=null;}dangerHUD.style.display='none';}
function spawnEvent(){
 const map=mode==='rift'?(realm?'jungle':'road'):mode;
 const exclusions=[mode==='rift'&&!realm?GATE:null,rules.randomRifts&&$('randomRifts').checked?(riftDest?riftAt:nextRift):null];
 const plan=planRoadEvent({map,d:player.d,speed:player.v,finish:soloDistance,previous:lastRoadEvent,exclusions,safe:(z,x)=>{
  if(flightZone(raceTerrain,z)||(typeof padLayout!=='undefined'&&padNear(padLayout,z,18))||crossingAt(raceTerrain.id,z)||crossingAt(raceTerrain.id,z-5)||crossingAt(raceTerrain.id,z+5))return false;
  const bounds=roadBounds(mode,z);
  return x>bounds.min+1&&x<bounds.max-1&&roadSurface(mode,z,x).id==='main';
 }});
 if(!plan)return false;
 const {kind,name,d,x,safeX,half,action}=plan;
 const root=new THREE.Group(),obj=new THREE.Group();root.add(obj);
 const color=kind==='beam'?(map==='lava'?0xff5b14:0x73efdc):kind==='snow'?0xcbe9f9:kind==='dust'?0xd9ad6d:map==='candy'?0xff83bd:0x795b49;
 const m=new THREE.MeshStandardMaterial({color,roughness:.8,emissive:kind==='beam'?0x194033:0});
 const warn=new THREE.MeshBasicMaterial({color:0xff5037,transparent:true,opacity:.48,depthWrite:false});
 const safeMat=new THREE.MeshBasicMaterial({color:0x72e9b0,transparent:true,opacity:.42,depthWrite:false});
 const zone=box(root,warn,0,.12,0,half*2,.045,12);zone.castShadow=false;
 // Place green lane markers independently on the road surface (not relative to the obstacle).
 for(const offset of [-20,-10,0,10]){const marker=box(root,safeMat,0,0,0,1.7,.04,5);marker.castShadow=false;marker.receiveShadow=false;
  marker.position.copy(pos(d+offset,safeX,.13).sub(pos(d,x)));marker.rotation.y=-Math.atan(slope(d+offset));}
 if(kind==='train'||kind==='cargo'){
  const count=kind==='train'?3:4;
  for(let i=0;i<count;i++){const px=(i-(count-1)/2)*(half*1.65/count);
   box(obj,m,px,.85,0,half*1.55/count,1.7,kind==='train'?2.6:1.4);}
 }else if(kind==='beast'){
  for(let i=0;i<6;i++)ball(obj,m,Math.sin(i*.8)*half*.46,.7+i*.28,(i-2)*.38,.75-i*.045,.72-i*.04,.75);
  ball(obj,m,0,2.6,1.6,1,.7,.9);
 }else if(kind==='beam'){
  ball(obj,m,0,3.7,0,half*.86,.35,1.3);
  const beam=mesh(new THREE.ConeGeometry(half*.85,3.3,12),warn,obj,0,1.75,0);beam.rotation.z=Math.PI;
 }else{
  for(let i=0;i<5;i++){const rock=mesh(new THREE.IcosahedronGeometry(kind==='dust'?.8:1,0),m,obj,(i-2)*half*.34,.55+(i%2)*.4,(i%3-1)*.8);rock.rotation.set(i,i*2,0);}
 }
 obj.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});
 root.position.copy(pos(d,x));scene.add(root);
 event={...plan,root,obj,zone,age:0,passed:false,hit:false,approached:false,affected:new Set()};
 lastRoadEvent=plan.id;
 tone(740,620,.19,.07,'triangle');tone(520,440,.19,.06,'triangle',.22);
 return true;
}
function chaosStep(dt,prevD,now){let bomb=chaos.bomb||0;for(let k of Object.keys(chaosNames))chaos[k]=Math.max(0,(chaos[k]||0)-dt);if(bomb>0){if(boostActive||jumpY>.5){chaos.bomb=0;bonus(30,'炸弹解除');}else if(!chaos.bomb&&!shield){obstacleImpact('炸弹爆发',true);}}if(chaos.cloud>0&&!player.down){jumpY=Math.max(jumpY,1.9+Math.sin(now*.006)*.25);jumpV=0;}let scale=chaos.giant>0?1.45:chaos.tiny>0?.68:1;player.root.scale.setScalar(scale);if(chaos.giant>0)for(let r of rivals){if(!r.down&&Math.abs(r.d-player.d)<3&&Math.abs(r.x-player.x)<2){r.down=1;r.v*=.4;}}if(player.down||obstacleLock>0)cleanD=0;else cleanD+=Math.max(0,player.d-prevD);if(cleanD>=500){cleanD-=500;bonus(100,'无碰撞500米');}for(let r of rivals){if(player.d>prevD&&prevD<r.d&&player.d>=r.d&&!passed.has(r)){passed.add(r);bonus(20,'超车');}}if(!event){nextEvent-=dt;if(nextEvent<=0&&!boss&&player.v>15){if(!spawnEvent())nextEvent=3;}return;}let e=event;e.age+=dt;e.obj.position.y=Math.max(0,1.2-e.age)*1.5;e.obj.rotation.y=0;e.zone.material.opacity=.42;let gap=e.d-player.d;if(prevD<=e.d-6&&player.d>=prevD&&player.d-prevD<=20)e.approached=true;const half=e.half;
for(let r of rivals){if(!e.affected.has(r)&&Math.abs(r.d-e.d)<6&&Math.abs(r.x-e.x)<half){e.affected.add(r);if(!r.itemShield&&!r.down){r.v*=.48;r.recoil=1;if(e.kind==='beast')r.down=1;}}}
if(Math.max(prevD,player.d)>=e.d-6&&Math.min(prevD,player.d)<=e.d+6){let inside=sweptContact(prevD,framePrevX,e.d,e.x,e.d,e.x,6,half);let energy=e.kind==='beam';let airborne=relativeAltitude(e)>(e.kind==='train'?2.9:e.kind==='beast'?3.3:energy?4:2.2)+e.obj.position.y;let escaped=energy&&boostActive&&player.v>=55;if(inside&&!airborne&&!escaped){e.hit=true;if(!contactLatch.has(e)){if(obstacleImpact(e.name,e.kind==='train'||e.kind==='beast'||player.v>48))contactLatch.add(e);}else if(!player.down){limitPlayerSpeed(player.v<0?2:16);boostActive=false;}}}
if(Math.abs(player.d-e.d)>6.5||Math.abs(player.x-e.x)>half+.4)contactLatch.delete(e);if(!e.passed&&player.d>e.d+6){const safe=roadEventDue(e,prevD,player.d)&&!player.down;e.passed=true;if(safe){bonus(150,'成功避险');markClip('成功避险');}}
if(gap< -35){clearEvent();nextEvent=13+Math.random()*12;}}
const cage=new THREE.Group();const cageMat=new THREE.MeshBasicMaterial({color:0xff315e,transparent:true,opacity:.65});for(let i=0;i<8;i++){let a=i*Math.PI/4;box(cage,cageMat,Math.cos(a)*1.6,1.4,Math.sin(a)*1.6,.045,2.8,.045);}for(let y of [.15,1.4,2.8]){let ring=mesh(new THREE.TorusGeometry(1.6,.035,6,32),cageMat,cage,0,y,0);ring.rotation.x=Math.PI/2;}scene.add(cage);cage.visible=false;let last=performance.now();

const raceTools=document.createElement('div');raceTools.style.cssText='display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin:8px';raceTools.innerHTML='<label><input type="checkbox" id="randomRifts" checked> 随机世界穿越</label><button id="recordsOpen">挑战排行榜</button>';$('menuTools').append(raceTools);$('advancedFields')?.append($('randomRifts').closest('label'));
const records=document.createElement('dialog');records.id='recordsDialog';records.setAttribute('aria-label','本机挑战记录');records.style.cssText='color:white;background:#172438;border:1px solid #57718a;border-radius:14px;max-width:90vw;max-height:85vh;padding:20px';document.body.append(records);let history=[];try{history=cleanHistory(JSON.parse(localStorage.getItem('rf105records')||'[]'));}catch{}
$('recordsOpen').onclick=()=>{records.replaceChildren();let h=document.createElement('h2');h.textContent='本机挑战记录';records.append(h);for(const distance of [3000,6000]){const rows=history.filter(r=>(r.distance||6000)===distance).slice(0,15);if(!rows.length)continue;const title=document.createElement('h3');title.textContent=distance/1000+' KM · '+(distance===3000?'快速赛':'标准赛');records.append(title);for(let r of rows){let p=document.createElement('p');p.textContent=`${r.map} · 第${r.rank}名 · ${r.time}s · ${r.speed}km/h · 击倒${r.kills}`;records.append(p);}}if(!history.length)records.append('暂无完赛记录');let b=document.createElement('button');b.textContent='关闭';b.onclick=()=>records.close();records.append(b);records.showModal();};
function saveRecord(){finishGhost();flushClips();markClip('冲线时刻',true);if(secretRun.tainted)return;history.push({map:originalMode,rank:1+rivals.filter(r=>r.d>player.d).length,time:Math.round(raceSeconds*10)/10,speed:Math.round(maxSpeed*3.6),kills,...(soloDistance===3000?{distance:3000}:{})});history.sort((a,b)=>a.rank-b.rank||a.time/(a.distance||6000)-b.time/(b.distance||6000));history=history.slice(0,30);if(qaMode)return;try{localStorage.setItem('rf105records',JSON.stringify(history));}catch{}}
const ghostModel=new THREE.Group();scene.add(ghostModel);ghostModel.visible=false;
const ghostMat=new THREE.MeshBasicMaterial({color:0x61e5f6,transparent:true,opacity:.40,depthWrite:false});
for(const z of [-.91,.91]){const w=mesh(new THREE.TorusGeometry(.34,.10,8,16),ghostMat,ghostModel,0,.43,z);w.rotation.y=Math.PI/2;}
ball(ghostModel,ghostMat,0,.9,0,.34,.27,.8);ball(ghostModel,ghostMat,0,1.45,.25,.28,.4,.25);ball(ghostModel,ghostMat,0,1.98,0,.25,.27,.25);ghostModel.traverse(o=>{o.castShadow=false;o.receiveShadow=false});
function startGhost(){ghostKey=raceKey(originalMode,(padLayout.length?raceType+'-pads':raceType),difficulty,save.level,vehicleSelect.value,$('climateMode').value,rules.randomRifts&&$('randomRifts').checked,soloDistance);ghostTrace=[ghostFrame(0,0,0,0,false)];ghostNext=GHOST_STEP;ghostPrevious=rules.ghost?(ghostRecords[ghostKey]||null):null;ghostNew=false;ghostModel.visible=false;$('ghostHUD').textContent=!rules.ghost?'自由驾驶 · 不计排名':ghostPrevious?'个人最佳 '+ghostPrevious.time.toFixed(2)+'s · 幽灵车':'个人最佳 · 暂无记录';$('resultBest').textContent='';}
function sampleGhost(){if(raceSeconds>=ghostNext&&ghostTrace.length<GHOST_MAX-1&&raceSeconds<600){ghostTrace.push(ghostFrame(raceSeconds,Math.min(soloDistance,player.d),player.x,jumpY,player.down));ghostNext=raceSeconds+GHOST_STEP;}}
function finishGhost(){if(secretRun.tainted){$('resultBest').textContent='娱乐局 · 不保存个人最佳';return;}if(!qaMode&&raceSeconds>0&&raceSeconds<=600){const end=ghostFrame(raceSeconds,soloDistance,player.x,jumpY,player.down);if(ghostTrace.at(-1)?.[0]===end[0])ghostTrace.pop();ghostTrace.push(end);ghostNew=updateBest(ghostRecords,ghostKey,raceSeconds,ghostTrace);if(ghostNew)try{localStorage.setItem('rf11ghosts',JSON.stringify(ghostRecords));}catch{} }$('resultBest').textContent=ghostNew?'NEW RECORD · 新个人最佳 '+ghostRecords[ghostKey].time.toFixed(2)+'s'+(ghostPrevious?' · 提升 '+Math.max(0,ghostPrevious.time-ghostRecords[ghostKey].time).toFixed(2)+'s':' · 首次记录'):ghostPrevious?'个人最佳 '+ghostPrevious.time.toFixed(2)+'s':'个人幽灵车记录需在10分钟内完成';}
function showGhost(){const f=running&&!finished&&countdown<=0&&$('ghostToggle').checked&&ghostPrevious?ghostAt(ghostPrevious.frames,raceSeconds):null;ghostModel.visible=!!f&&Math.abs(f.d-player.d)<100&&Math.hypot(f.d-player.d,f.x-player.x)>2;if(ghostModel.visible){ghostModel.position.copy(pos(f.d,f.x,f.y));ghostModel.rotation.y=-Math.atan(slope(f.d));ghostModel.rotation.x=Math.atan(grade(f.d,f.x));ghostModel.rotation.z=f.down?1.1:0;}}
const vehicleSelect=document.createElement('select');vehicleSelect.id='vehicleChoice';for(const cat of mountCategories){const group=document.createElement('optgroup');group.label=cat.name;for(const id of cat.ids){const o=document.createElement('option');o.value=id;o.textContent=mountProfile(id).name;group.appendChild(o);}vehicleSelect.appendChild(group);}vehicleSelect.value=save.vehicle||'sport';let inspectedMount=null;const vehicleLabel=document.createElement('label');vehicleLabel.append('座驾 ',vehicleSelect);($('garageFields')||$('settings')).appendChild(vehicleLabel);const mountBrowser=document.createElement('section');mountBrowser.id='mountBrowser';mountBrowser.setAttribute('aria-label','座驾分类');const mountTabs=document.createElement('div'),mountCards=document.createElement('div');mountTabs.className='mount-tabs';mountCards.className='mount-cards';const mountInfo=document.createElement('div');mountInfo.className='mount-performance';mountInfo.id='mountPerformance';mountBrowser.append(mountTabs,mountCards);$('garagePreviewTip').after(mountInfo);const mountAction=document.createElement('button');mountAction.id='mountPurchase';mountAction.type='button';mountAction.hidden=true;mountInfo.after(mountAction);mountAction.onclick=()=>{const id=inspectedMount||vehicleSelect.value;if(mountUsable(save,id,infiniteNitro(),secretBlocked())){if(running&&!finished||secretBlocked())return;vehicleSelect.value=id;vehicleSelect.dispatchEvent(new Event('change'));return;}const result=mountCatalog[id].tier==='coin'?mountPurchase(save,id,mountShopBlocked()):mountClaim(save,id,mountShopBlocked());if(!result.ok)return;const previous=save;save=result.save;if(!persist()){save=previous;syncMountBrowser();say('保存失败，未改变收藏或金币');return;}inspectedMount=null;vehicleSelect.value=save.vehicle;applyVehicle();garage();renderOutfitPreview();say('已永久解锁 '+mountProfile(id).name);};vehicleLabel.parentElement.prepend(mountBrowser);let mountFilter='all';const mountThumbs=new Map();let mountThumbElapsed=0;const mountThumbFailures=new Set();for(const cat of [{id:'all',name:'全部'},...mountCategories]){const btn=document.createElement('button');btn.type='button';btn.textContent=cat.name+' '+(cat.ids?.length||mountProfiles.length);btn.dataset.mountCategory=cat.id;btn.onclick=()=>{mountFilter=cat.id;syncMountBrowser();};mountTabs.append(btn);}function mountShopBlocked(){return secretRun.active||secretRun.tainted||secretBlocked()||running&&!finished;}
function restoreLegalMount(){inspectedMount=null;if(vehicleSelect.value!==save.vehicle&&!onlineRace){vehicleSelect.value=save.vehicle;applyVehicle();garage();renderOutfitPreview();}else{syncMountBrowser();renderOutfitPreview();}}
function syncMountBrowser(){
 const id=inspectedMount||vehicleSelect.value,stats=mountBalance(id),entry=mountCatalog[id]||mountCatalog.sport,owned=mountOwned(save,id),trial=infiniteNitro(),count=mountProfiles.filter(p=>mountOwned(save,p.id)).length;
 const access=mountAccess(save,id,trial,mountShopBlocked()),equipped=id===vehicleSelect.value;
 mountInfo.textContent=count+'/20 收藏 · '+mountTierNames[entry.tier]+' · '+mountProfile(id).name+'｜'+stats.style+'｜'+mountStatLine(stats)+'｜'+access.condition+'｜仅单机生效';
 mountAction.hidden=false;
 mountAction.disabled=equipped||running&&!finished||secretBlocked()||(!owned&&!trial&&!access.enabled);
 mountAction.textContent=equipped?(owned?'✓ 已装备':'临时试驾中'):access.label;
 for(const opt of vehicleSelect.options)opt.disabled=!mountUsable(save,opt.value,trial,secretBlocked());
 for(const b of mountTabs.children)b.setAttribute('aria-pressed',String(b.dataset.mountCategory===mountFilter));
 const ids=mountFilter==='all'?mountCategories.flatMap(c=>c.ids):mountCategories.find(c=>c.id===mountFilter).ids;
 // Keep existing cards and scroll/focus on selection changes. Filter only rebuilds the list.
 if(mountCards.dataset.filter!==mountFilter){
  mountCards.dataset.filter=mountFilter;mountCards.replaceChildren();
  for(const id of ids){
   const p=mountProfile(id),b=document.createElement('button'),image=document.createElement('img'),name=document.createElement('span'),sub=document.createElement('span'),status=document.createElement('span'),cat=mountCategories.find(c=>c.ids.includes(id));
   b.type='button';b.dataset.mountId=id;b.dataset.family=cat.id;b.setAttribute('aria-label',p.name);image.className='mount-thumb';image.alt='';image.width=160;image.height=100;image.decoding='async';image.hidden=true;
   const fallback=document.createElement('span');fallback.className='mount-thumb-fallback';fallback.textContent=cat.name;fallback.setAttribute('aria-hidden','true');
   name.className='mount-name';name.textContent=p.name.split(' · ')[0];sub.className='mount-sub';sub.textContent=p.name.split(' · ')[1]||cat.name;status.className='mount-status';
   b.append(image,fallback,name,sub,status);b.onclick=()=>{inspectedMount=id;syncMountBrowser();renderOutfitPreview();};mountCards.append(b);
  }
 }
 for(const b of mountCards.children){const id=b.dataset.mountId,selected=vehicleSelect.value===id;b.setAttribute('aria-pressed',String((inspectedMount||vehicleSelect.value)===id));const owned=mountOwned(save,id),entry=mountCatalog[id];b.dataset.rarity=entry.tier;b.dataset.locked=String(!owned);b.querySelector('.mount-status').textContent=(owned?'🔓 ':'🔒 ')+mountTierNames[entry.tier]+' · '+(selected?(owned?'✓ 已装备':'临时试驾'):owned?'已拥有':infiniteNitro()?'试驾':entry.tier==='coin'?entry.price+' 金币':mountAccess(save,id).enabled?'可领取':'条件锁定');b.title=entry.condition;applyMountThumb(b);}
}
function applyMountThumb(card){
 const url=mountThumbs.get(card.dataset.mountId),image=card.querySelector('.mount-thumb');if(!url)return;
 if(image.getAttribute('src')!==url)image.src=url;image.hidden=false;card.querySelector('.mount-thumb-fallback').hidden=true;
}
vehicleSelect.onchange=()=>{if(running&&!finished||!mountUsable(save,vehicleSelect.value,infiniteNitro(),secretBlocked())){vehicleSelect.value=player.mount?.id||save.vehicle;syncMountBrowser();return;}inspectedMount=null;if(!infiniteNitro()){const previous=save.vehicle;save.vehicle=vehicleSelect.value;if(!persist()){save.vehicle=previous;vehicleSelect.value=previous;}}applyVehicle();garage();renderOutfitPreview();};const vehicleDecor=new THREE.Group();player.body.add(vehicleDecor);let creativeMount=null,playerFineMount=null;const vehicleMat=new THREE.MeshStandardMaterial({color:0xf1bb54,metalness:.5,roughness:.4}),cloudMat=new THREE.MeshStandardMaterial({color:0xe6f6ff,roughness:.85}),hoverMat=new THREE.MeshBasicMaterial({color:0x4cdeff});
finishMaterial(vehicleMat,'metal');finishMaterial(cloudMat,'foam');
function addLegacyMountDecor(decor,k){if(k==='cruiser'){for(const side of [-1,1]){box(decor,vehicleMat,side*.43,.78,.60,.32,.37,.60);rod(decor,mats.metal,[side*.24,1.1,-.55],[side*.39,1.48,-.65],.04);}}else if(k==='cloud'){for(let i=0;i<8;i++)ball(decor,cloudMat,Math.sin(i*2.4)*.47,.43,Math.cos(i*2.4)*.86,.46,.29,.52);}else if(k==='hover'){for(const side of [-1,1]){box(decor,mats.metal,side*.43,.50,0,.30,.22,1.75);box(decor,hoverMat,side*.43,.36,0,.22,.06,1.55);}}else if(k==='trike'){for(const side of [-1,1]){let wheel=mesh(new THREE.TorusGeometry(.33,.10,10,24),mats.rubber,decor,side*.63,.43,.91);wheel.rotation.y=Math.PI/2;}rod(decor,mats.metal,[-.65,.43,.91],[.65,.43,.91],.07);}}
function applyVehicle(){if(!onlineRace&&!mountUsable(save,vehicleSelect.value,infiniteNitro(),secretBlocked()))vehicleSelect.value=save.vehicle;clearOutfitPreview();setNextGen(nextGenPlayer,0);nextGenPlayer=[];if(creativeMount){creativeMount.materials.forEach(m=>m.dispose());creativeMount=null;}for(const o of [...vehicleDecor.children]){vehicleDecor.remove(o);o.traverse(q=>{if(q.isInstancedMesh)q.dispose();q.geometry?.dispose();});}const profile=mountProfile(vehicleSelect.value),k=profile.id;player.mount=profile;player.mountBalance=mountBalance(k,!!onlineRace);player.mountMomentUntil=0;player.mountMomentSeen=false;syncMountBrowser();player.bikeShell.forEach(o=>o.visible=!profile.custom);player.wheels.forEach((w,i)=>w.visible=profile.wheels[i]);jets.forEach((j,i)=>{j.position.set((i?1:-1)*(profile.jetX??.28),profile.jetY??.62,profile.jetZ??1.08);j.visible=!['duck','horse','dragon','banana','cloud','sword','owl','eagle','broom','carpet','chair','toilet','fish','cart','bath'].includes(k);});boostLight.position.set(0,profile.jetY??.63,(profile.jetZ??1.08)+.47);if(profile.custom){creativeMount=makeCreativeMount(k,player.paint);vehicleDecor.add(creativeMount.root);}else addLegacyMountDecor(vehicleDecor,k);playerFineMount=makeModelSculpt(creativeMount?.root||vehicleDecor,k);if(playerFineMount)playerFineMount.visible=renderSettings.q==='high';if(!player.crash){walkPose(player,false);player.rider.position.set(0,0,0);resetVehicleRig(player.visualRig,player.v);if(profile.custom){player.visualRig.parts[0].visible=false;applyCreativeRider(player,0,false);}}refreshNextGenPlayer();}applyVehicle();
// Cosmetic palette and persistent achievement cabinet. No performance parameters are changed.
let progress=cleanProgress(save.progress);save.cosmetics=cosmeticOptions(save.cosmetics);
function applyCosmetics(){save.cosmetics=cosmeticOptions(save.cosmetics);if(!flameAllowed(save.progress,save.cosmetics.flame))save.cosmetics.flame='theme';player.paint.color.setHex(paintColors[save.cosmetics.paint]);player.rimMaterial.color.setHex(rimColors[save.cosmetics.rim]);applyTheme(save.outfit||'classic');}
for(const reward of careerRewards){const opt=document.createElement('option');opt.value=reward.id;opt.textContent=reward.name+' · '+reward.stars+'星解锁';$('paintChoice').append(opt);}
for(const reward of flameRewards){const opt=document.createElement('option');opt.value=reward.id;opt.textContent=reward.name;$('flameChoice').append(opt);}
function refreshFlameRewards(){for(const reward of flameRewards){const opt=[...$('flameChoice').options].find(o=>o.value===reward.id);opt.disabled=!flameAllowed(save.progress,reward.id);opt.textContent=reward.name+(opt.disabled?' · '+reward.medals+'枚勋章解锁':' · 世界限定');}}
for(const [id,key] of [['paintChoice','paint'],['rimChoice','rim'],['flameChoice','flame']]){const el=$(id);el.value=save.cosmetics[key];el.addEventListener('change',()=>{if((key==='paint'&&!careerPaintAllowed(save.career,el.value))||(key==='flame'&&!flameAllowed(save.progress,el.value))){el.value=save.cosmetics[key];return;}save.cosmetics[key]=el.value;applyCosmetics();persist();renderOutfitPreview();});}applyCosmetics();refreshCareer();refreshFlameRewards();
function renderGlory(){const day=gloryDay(),s=glorySummary(progress,day);$('gloryDailyDate').textContent=day+' UTC';$('gloryTotals').textContent='完赛 '+s.glory.races+' 场 · '+s.glory.km+' km · 干净完赛 '+s.glory.clean+' 场 · 前三 '+s.glory.podiums+' 次 · 每日挑战 '+s.glory.tasks+' 项';$('gloryDailyHint').textContent=s.clockLocked?'本机日期早于已记录日期，恢复日期后继续每日挑战；里程碑不受影响。':'每日 00:00 UTC（北京时间08:00）刷新；不签到、不扣进度、不发金币。';for(const [id,items] of [['gloryDailyList',s.daily],['gloryTitleList',s.titles]]){const box=$(id);box.replaceChildren();for(const t of items){const el=document.createElement('article'),title=document.createElement('strong'),bar=document.createElement('progress'),desc=document.createElement('small');const done=t.value>=t.goal;el.className=done?'earned':'';title.textContent=(done?'✓ ':'◇ ')+(t.title||t.name);bar.max=t.goal;bar.value=t.value;bar.setAttribute('aria-label',t.title||t.name);desc.textContent=(t.desc||t.goal+' '+t.unit)+' · '+t.value+'/'+t.goal;el.append(title,bar,desc);box.append(el);}}}
$('achievementOpen').disabled=false;syncModeDescription();$('achievementOpen').onclick=()=>{renderGlory();const list=$('achievementList');list.replaceChildren();for(const [id,title,desc] of achievements){const article=document.createElement('article');const strong=document.createElement('strong');strong.textContent=(progress.unlocked.includes(id)?'✓ ':'◇ ')+title;const small=document.createElement('small');small.textContent=desc;article.className=progress.unlocked.includes(id)?'earned':'';article.append(strong,small);list.append(article);}$('achievementCount').textContent=progress.unlocked.length+' / '+achievements.length+' · 已完成 '+progress.maps.length+'/18 张地图';const medals=$('worldMedalList');medals.replaceChildren();$('worldMedalCount').textContent=(progress.medals?.length||0)+' / 18';for(const card of document.querySelectorAll('[data-scene]')){const id=card.dataset.scene,earned=!!progress.medals?.includes(id),article=document.createElement('article'),img=document.createElement('img'),title=document.createElement('strong'),small=document.createElement('small');article.className=earned?'earned':'';img.src='assets/maps/'+id+'.svg';img.alt='';title.textContent=card.querySelector('.map-name').textContent;small.textContent=earned?'已收藏':worldObjective(id,'item')?.goal||'完成世界挑战';article.append(img,title,small);medals.append(article);}const flames=$('flameRewardList');flames.replaceChildren();for(const r of flameRewards){const article=document.createElement('article'),swatch=document.createElement('span'),title=document.createElement('strong'),small=document.createElement('small');article.className=flameAllowed(progress,r.id)?'earned':'';swatch.className='flame-swatch';swatch.style.setProperty('--flame-a','#'+flameColors[r.id][0].toString(16).padStart(6,'0'));swatch.style.setProperty('--flame-b','#'+flameColors[r.id][1].toString(16).padStart(6,'0'));title.textContent=r.name;small.textContent=flameAllowed(progress,r.id)?'已解锁 · 可直接装备':r.medals+'枚世界勋章解锁';article.append(swatch,title,small);if(flameAllowed(progress,r.id)){const b=document.createElement('button');b.type='button';b.textContent=save.cosmetics.flame===r.id?'已装备':'装备';b.disabled=save.cosmetics.flame===r.id;b.onclick=()=>{if(equipUnlockedFlame(r.id))$('achievementOpen').onclick();};article.append(b);}flames.append(article);}if(!$('achievementDialog').open)$('achievementDialog').showModal();};$('achievementClose').onclick=()=>$('achievementDialog').close();
// Optional career flow. All race mechanics and normal rewards use the existing dispatcher.
function refreshCareer(){
 const summary=careerSummary(save.career);
 $('careerMenuSummary').textContent=summary.title+' · '+summary.total+' / 18 星';
 for(const r of careerRewards){const o=[...$('paintChoice').options].find(o=>o.value===r.id);if(o){o.disabled=!summary.rewards.includes(r.id);o.textContent=r.name+(o.disabled?' · '+r.stars+'星解锁':' · 生涯限定');}}
 return summary;
}
function renderCareer(){
 const s=refreshCareer();$('careerRank').textContent=s.title;$('careerStars').textContent=s.total+' / 18 星 · '+s.completed+' / 6 赛事';$('careerProgress').value=s.total;
 const list=$('careerList');list.replaceChildren();
 for(const event of careerEvents){
  const stars=s.stars[event.id]||0,unlocked=careerUnlocked(save.career,event.id),article=document.createElement('article');article.className='career-event'+(unlocked?'':' locked')+(s.next===event.id?' next':'');
  const art=document.createElement('img');art.src='assets/maps/'+event.map+'.svg';art.alt='';art.loading='lazy';
  const content=document.createElement('div'),chapter=document.createElement('small'),title=document.createElement('h3'),detail=document.createElement('p'),goals=document.createElement('p'),medal=document.createElement('span'),button=document.createElement('button');
  chapter.textContent=event.chapter;title.textContent=event.title;detail.textContent=event.mapName+' · '+event.distance/1000+'km · '+modeRules(event.mode).name+' · '+(event.mode==='time'?'计时':['普通','困难','疯狂'][event.difficulty]);
  goals.className='career-goals';goals.textContent=event.brief+' 铜杯：完赛；银杯：'+event.silver+'；金杯：'+event.gold+'。';
  medal.className='career-medal';medal.textContent='★'.repeat(stars)+'☆'.repeat(3-stars)+' · '+['未获奖杯','铜杯','银杯','金杯'][stars];
  button.type='button';button.disabled=!unlocked||qaMode||contextUnavailable||!window.roadEngineReady;button.textContent=!unlocked?'完成上一场解锁':stars?'再次挑战 →':'开始挑战 →';button.onclick=()=>launchCareer(event.id);button.dataset.career=event.id;
  content.append(chapter,title,detail,goals,medal,button);article.append(art,content);list.append(article);
 }
 const rewards=$('careerRewards');rewards.replaceChildren();for(const r of careerRewards){const el=document.createElement('div'),color=document.createElement('span'),label=document.createElement('strong'),desc=document.createElement('small');color.className='career-swatch';color.style.backgroundColor='#'+r.color.toString(16).padStart(6,'0');label.textContent=r.name;desc.textContent=s.rewards.includes(r.id)?'已解锁 · 车库可选':r.stars+' 星解锁';el.append(color,label,desc);rewards.append(el);}
}
function launchCareer(id){
 if(qaMode||contextUnavailable||!window.roadEngineReady||running||onlineRace||window.roadOnline?.room||careerActive||!careerUnlocked(save.career,id))return;
 const event=careerEvents.find(e=>e.id===id);if(!event)return;
 careerRestore={map:originalMode,mode:$('raceType').value,distance:$('raceDistance').value,difficulty:$('difficulty').value};careerActive=event;
 $('raceType').value=event.mode;$('raceDistance').value=String(event.distance);$('difficulty').value=String(event.difficulty);selectScene(event.map);syncModeDescription();$('careerDialog').close();reset();
}
function restoreCareerSettings(){
 const previous=careerRestore;careerActive=null;careerRestore=null;
 if(previous){$('raceType').value=previous.mode;$('raceDistance').value=previous.distance;$('difficulty').value=previous.difficulty;selectScene(previous.map);syncModeDescription();}
 refreshCareer();
}
function finishCareer(rank){
 if(secretRun.tainted)return;
 const r=completeCareer(save.career,careerActive.id,{completed:true,online:!!onlineRace,map:originalMode,mode:raceType,distance:soloDistance,difficulty,time:raceSeconds,rank,kills,contacts:player.contacts||0,rescues:player.rescues||0});
 if(!r.earned)return;save.career=r.career;const s=refreshCareer();
 const messages=[careerActive.title+' · 本场 '+['','铜杯','银杯','金杯'][r.earned]+' '+r.earned+'星','历史最佳 '+r.best+'星 · 总计 '+s.total+'/18星'];
 if(r.newChapter)messages.push('解锁 '+careerEvents.find(e=>e.id===r.newChapter).title);if(r.newTitle)messages.push('新称号 '+r.newTitle);if(r.newRewards.length)messages.push('解锁车漆 '+r.newRewards.map(id=>careerRewards.find(x=>x.id===id).name).join(' / '));
 $('resultCareer').textContent=messages.join(' · ');$('resultCareer').hidden=false;$('resultCareerMenu').hidden=false;
}
$('careerOpen').onclick=()=>{if(!running&&!onlineRace&&!careerActive){renderCareer();$('careerDialog').showModal();}};
$('careerClose').onclick=()=>$('careerDialog').close();$('careerDialog').addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation();});
$('resultCareerMenu').onclick=()=>{if(careerActive&&finished&&resultDelay===0){returnToMenu();$('careerOpen').click();}};
function updateTouchFeedback(now,active){
 const enabled=mobile&&!qaMode&&!document.hidden&&$('touchVibration').checked&&typeof navigator.vibrate==='function';
 const result=touchFeedback(touchFeedbackState,{active:!!active,contacts:player.contacts||0,rescues:player.rescues||0,boost:!!boostActive,air:jumpY>.35||jumpV>0,attack:player.attack>0},now,enabled);
 touchFeedbackState=result.state;
 if(result.pattern!==null){try{navigator.vibrate(result.pattern);}catch{}}
}
function updatePractice(dt,active){
 const hud=$('practiceHUD');if(!practice||!active||paused||finished||onlineRace){hud.hidden=true;return;}
 const p=practice;p.elapsed+=Math.max(0,dt);const mobileHint=mobile;
 const hints=[mobileHint?'向上推摇杆，加速前进':'按 W 或 ↑ 加速前进',mobileHint?'左右推摇杆，练习转向':'按 A / D 或 ← / → 转向',mobileHint?'按住氮气按钮，体验加速':'按住 Shift，体验氮气加速',mobileHint?'点击飞跃按钮，尝试跳跃':'按空格，尝试飞跃','练习完成！尽情探索世界'];
 if(p.stage===0&&player.v>12){p.stage=1;p.startX=player.x;}
 else if(p.stage===1&&Math.abs(player.x-p.startX)>1.4)p.stage=2;
 else if(p.stage===2&&boostActive)p.stage=3;
 else if(p.stage===3&&jumpY>.35){p.stage=4;p.elapsed=0;}
 if(p.stage===4&&p.elapsed>4){practice=null;hud.hidden=true;return;}
 const text=(p.stage<4?'练习 '+(p.stage+1)+'/4 · ':'')+hints[p.stage];
 if($('practiceText').textContent!==text)$('practiceText').textContent=text;hud.hidden=false;
}
$('practiceDismiss').onclick=()=>{practice=null;$('practiceHUD').hidden=true;};
function syncSessionHUD(){$('resultMenu').textContent=onlineRace?'返回联机房间':'返回主菜单';clearWorldChallenge();document.body.classList.toggle('peaceful',!rules.combat);$('resultAchievements').textContent='';$('resultCareer').hidden=true;$('resultCareer').textContent='';$('resultCareerMenu').hidden=true;if(careerActive)$('ghostHUD').textContent='生涯 · '+careerActive.target;$('resultNote').textContent=rules.rivals?'奖励已保存 · 等待你的选择':'计时挑战 · 不发放竞速奖励';$('rank').textContent=rules.name;}
function finishSession(){const finish=onlineRace?.finishDistance??soloDistance;if(finished||!running||!rules.finish||player.d<finish)return;if(onlineRace){if(onlineRace.done)return;onlineRace.done=true;player.d=finish;player.v=0;pose(player,0);clearControls();say(onlineRace.escapeMode?'已抵达 · 等待全队逃生':'已冲线 · 等待服务器结算');return;}const rank=rules.rivals?1+rivals.filter(r=>r.d>player.d).length:null;if(rules.rivals){finishRace();$('resultNote').textContent+=' · 高速超车 '+speedStats.overtakes+' · 极限擦身 '+speedStats.near+' · 最佳连击 ×'+speedStats.best;}else{finished=true;paused=false;groundFX.clear();clearControls();boostActive=false;player.v=0;player.pendingHit=false;player.attack=0;finishGhost();flushClips();markClip('冲线时刻',true);$('resultTitle').textContent='计时挑战完成！';$('resultReason').textContent='独立赛道记录 · 不计排名与金币';$('resultRankLabel').textContent='比赛模式';$('resultRank').textContent='计时';$('resultDist').textContent=(soloDistance/1000).toFixed(2)+' km';$('resultTime').textContent=raceSeconds.toFixed(2)+' s';$('resultSpeed').textContent=Math.round(maxSpeed*3.6);$('resultKills').textContent='—';$('resultReward').textContent='—';$('overlay').style.display='none';resultDelay=.65;say('抵达终点！');}if(secretRun.tainted){$('resultReason').textContent='娱乐局 · 本局使用过秘密指令';$('resultRankLabel').textContent=rules.rivals?'娱乐排名':'娱乐计时';$('resultReward').textContent='—';$('resultNote').textContent='不保存纪录、金币、成就、世界勋章或生涯奖励';$('resultBest').textContent='娱乐局 · 不保存个人最佳';$('resultAchievements').textContent='';$('resultCareer').hidden=true;$('resultCareerMenu').hidden=true;$('resultEquip').hidden=true;return;}const worldPassed=worldChallengeResult(originalMode,raceType,{speed:maxSpeed*3.6,flights:player.naturalFlights||0,contacts:player.contacts||0,rescues:player.rescues||0,kills});if(!qaMode){const updated=completeProgress(progress,{completed:true,mode:raceType,map:originalMode,rank,contacts:player.contacts||0,rescues:player.rescues||0,speed:maxSpeed*3.6,flights:player.naturalFlights||0,kills,worldChallenge:worldPassed===true,distance:soloDistance,online:false});progress=updated.progress;save.progress=progress;const collected=completeMounts(save,{completed:true,mode:raceType,map:originalMode,distance:soloDistance,difficulty,rank,contacts:player.contacts||0,rescues:player.rescues||0,flights:player.naturalFlights||0,falls:player.mountFalls||0,online:false,tainted:secretRun.tainted},true);save.mounts=collected.owned;if(collected.pending?.length)save.mountClaims=collected.pending;else delete save.mountClaims;if(updated.medal){$('resultWorld').textContent+=' · 新勋章';refreshFlameRewards();if(updated.flames.length){$('resultWorld').textContent+=' · 解锁 '+updated.flames.map(id=>flameRewards.find(r=>r.id===id).name).join(' / ');const id=updated.flames.at(-1),b=$('resultEquip');b.dataset.flame=id;b.textContent='装备 '+flameRewards.find(r=>r.id===id).name;b.disabled=false;b.hidden=false;}}if(careerActive)finishCareer(rank);persist();$('resultAchievements').textContent=[updated.fresh.length?'新成就 · '+updated.fresh.map(id=>achievements.find(a=>a[0]===id)[1]).join(' / '):'',...(updated.honor||[]),...collected.fresh.map(id=>'可领取座驾 · '+mountProfile(id).name)].filter(Boolean).join(' · ');syncMountBrowser();}}
function resetExtras(){originalMode=mode;nextRift=1900+Math.random()*400;riftDest='';riftAt=0;raceSeconds=maxSpeed=0;firstFinishAt=null;raceTimedOut=false;finalAnnounced=false;clearBoss();bossClock=18;for(let r of rivals){r.vx=0;r.itemCD=8+Math.random()*15;r.itemBoost=0;r.itemSlow=0;r.itemShield=0;}}
function makeBoss(){tone(75,38,.85,.16,'sawtooth');noise(.8,.12,420,100);let map=mode==='rift'?(realm?'jungle':'road'):mode;if(['road','jungle','india','tibet'].includes(map)){let a=dinosaur(false);a.root.scale.setScalar(2.3);return {...a,kind:'dino',name:'巨型霸王龙'};}const root=new THREE.Group(),parts=[],owned=[];const mk=(color,emissive=0)=>{let m=new THREE.MeshStandardMaterial({color,emissive,emissiveIntensity:emissive?1.8:0,metalness:.35,roughness:.5});owned.push(m);return m;};const skin=mk(map==='ocean'?0x8b42a3:map==='desert'?0xb78343:map==='heaven'?0xe7aa28:0x535e76),eye=mk(0xff7133,0xff3300);let name='巨型机械守卫';if(map==='ocean'){name='深海巨型章鱼';ball(root,skin,0,4,0,2.4,2.7,2.2);for(let i=0;i<8;i++){let g=new THREE.Group();root.add(g);g.rotation.y=i*Math.PI/4;for(let j=0;j<7;j++)ball(g,skin,0,1+Math.sin(j*.5)*.8,j*.8,.55-j*.045,.55-j*.045,.65);parts.push(g);}}else if(['desert','heaven','lava'].includes(map)){name=map==='desert'?'巨型沙虫':map==='heaven'?'天界神龙':'熔岩巨蛇';for(let i=0;i<12;i++){let g=new THREE.Group();root.add(g);g.position.set(0,2+Math.sin(i*.45)*1.4,i*.9-5);ball(g,skin,0,0,0,1.1-i*.045,1.1-i*.045,1.2);if(i===0){for(let side of [-1,1])ball(g,eye,side*.65,.35,-.8,.18);}parts.push(g);}}else{if(map==='alien')name='异星机械巨兽';ball(root,skin,0,5,0,1.6,2.2,1.3);box(root,skin,0,7,0,2,1.5,1.8);for(let side of [-1,1]){box(root,eye,side*.47,7,-.92,.5,.22,.1);let g=new THREE.Group();g.position.set(side*1.7,5.7,0);root.add(g);rod(g,skin,[0,0,0],[side*.9,-3,0],.6);ball(g,skin,side*.9,-3,0,.8);parts.push(g);rod(root,skin,[side*.8,3.5,0],[side*1.2,.6,0],.65);}}return {root,kind:'other',parts,owned,name};}
function clearBoss(){if(boss){contactLatch.delete(boss);scene.remove(boss.root);boss.root.traverse(o=>{if(o.geometry)o.geometry.dispose();});boss.owned?.forEach(m=>m.dispose());boss=null;}}
function extraStep(dt,prevD){if(temporaryOutfit>0){temporaryOutfit-=dt;if(temporaryOutfit<=0&&baseOutfit){setOutfit(baseOutfit);baseOutfit=null;say("变身结束");}}raceSeconds+=dt;maxSpeed=Math.max(maxSpeed,player.v);if(rules.finish&&player.d>=(onlineRace?.finishDistance??soloDistance)-500&&!finalAnnounced){finalAnnounced=true;say('最后500米！终极冲刺！');beep(420);}
if(rules.randomRifts&&$('randomRifts').checked&&player.d<soloDistance-900){if(!riftDest&&nextRift<soloDistance-500&&player.d>=nextRift-650){let choices=['road','jungle',...Object.keys(extraMaps)].filter(k=>k!==mode&&!(realm&&k==='jungle'));schedulePortal(choices[Math.floor(Math.random()*choices.length)],nextRift);}if(portalStage&&!portalStage.announced&&player.d>=riftAt-260){portalStage.announced=true;say('时空裂隙即将出现！');}if(riftDest&&player.d>=riftAt){mode=riftDest;groundFX.clear();player.x=constrainRoute(mode,player.d,player.x);for(const r of rivals)r.x=constrainRoute(mode,r.d,r.x);contactLatch.clear();realm=mode==='jungle'?1:0;rexD=player.d-45;rexGrace=8;rexHit=0;transition=1;applyRealm();commitPortalStage();clearEvent();clearBoss();nextEvent=10;say('穿越 · '+(extraMaps[mode]?.name|| (realm?'侏罗纪':'现代公路')));riftDest='';nextRift=player.d+1500+Math.random()*400;}}
for(let r of (rules.rivals?rivals:[])){r.itemBoost=Math.max(0,(r.itemBoost||0)-dt);r.itemSlow=Math.max(0,(r.itemSlow||0)-dt);r.itemShield=Math.max(0,(r.itemShield||0)-dt);if(raceType!=='item'||r.down)continue;r.itemCD-=dt;if(r.itemCD<=0){r.itemCD=12+Math.random()*20;let near=Math.abs(r.d-player.d)<65;let k=Math.floor(Math.random()*3);if(k===0){if(r.plan?.blocked){r.itemCD=2.5;continue;}r.itemBoost=3;if(near)say(r.displayName+' 使用冲刺！');}else if(k===1){r.itemShield=5;}else if(near&&Math.abs(r.x-player.x)<4&&!shield&&!chaos.ghost){chaos.ice=Math.max(chaos.ice||0,1.5);say(r.displayName+' 释放冰冻！');}}}
if(!rules.chaos)return;
if(!boss){if(!event)bossClock-=dt;if(!event&&bossClock<=0&&player.d+Math.max(250,player.v*5+7)<soloDistance-220&&player.v>15&&!flightZone(raceTerrain,player.d+Math.max(250,player.v*5+7))&&(!padLayout.length||!padNear(padLayout,player.d+Math.max(250,player.v*5+7),28))){let a=makeBoss();scene.add(a.root);boss={...a,d:player.d+Math.max(250,player.v*5+7),x:12,age:0,hit:new Set()};say(a.name+"来袭！请紧急变道！");}}else{let b=boss;b.age+=dt;b.oldX=b.x;b.x=12*Math.cos(Math.min(1,b.age/8)*Math.PI);b.root.position.copy(pos(b.d,b.x));b.root.rotation.y=Math.PI/2;if(b.kind==='dino')animateDino(b,raceSeconds,5);else b.parts.forEach((g,i)=>{g.rotation.x=Math.sin(raceSeconds*4+i*.6)*.3;g.rotation.z=Math.cos(raceSeconds*3+i)*.2;});for(let r of [player,...rivals]){if((r===player||!b.hit.has(r))&&(r===player?sweptContact(prevD,framePrevX,b.d,b.oldX??b.x,b.d,b.x,7,4.8):Math.abs(r.d-b.d)<7&&Math.abs(r.x-b.x)<4.8)){if(r===player){if(relativeAltitude(b)>(b.kind==='dino'?9:6)){if(!b.safeReward){bonus(200,'巨兽避险');b.safeReward=true;}}else if(contactLatch.has(b)){if(!player.down){limitPlayerSpeed(player.v<0?2:16);boostActive=false;}}else if(obstacleImpact(b.name,true)){contactLatch.add(b);b.hit.add(r);}}else if(!r.itemShield){b.hit.add(r);r.v*=.65;r.recoil=1;r.down=1;}}}if(Math.abs(player.d-b.d)>7.5||Math.abs(player.x-b.x)>5.2)contactLatch.delete(b);if(player.d>b.d+80||b.age>16){clearBoss();bossClock=24+Math.random()*15;}}
}

let replayFrames=[],replayClips=[],pendingClips=[],replayTick=0,replayRAF=0,lastOvertakeClip=-100,replay3D=null,replayActiveClip=null;
const replayDialog=document.createElement('dialog');replayDialog.id='raceReplay';replayDialog.setAttribute('aria-label','精彩回放');replayDialog.style.cssText='background:#142234;color:white;border:1px solid #7999ba;border-radius:12px;width:min(660px,92vw);max-height:92%;overflow:auto;text-align:center';replayDialog.innerHTML='<h3>精彩瞬间 · 3D轨迹重演</h3><div class="replay-options"><select id="clipChoice"></select><select id="clipRate" aria-label="播放速度"><option value="1">正常速度</option><option value="0.5">0.5× 慢动作</option></select><select id="clipView" aria-label="回放视角"><option value="follow">跟随视角</option><option value="side">侧面视角</option><option value="map">二维轨迹</option></select></div><div id="clip3D" style="margin:8px auto"></div><canvas id="clipCanvas" width="420" height="230" style="width:100%;height:auto;background:#162533;margin:8px auto"></canvas><p id="clipStatus" aria-live="polite"></p><button id="clipAgain">重新播放</button> <button id="clipClose">关闭</button>';document.body.appendChild(replayDialog);
const replayButton=document.createElement('button');replayButton.textContent='精彩回放';raceTools.appendChild(replayButton);
function releaseReplay(){cancelAnimationFrame(replayRAF);replayRAF=0;if(replay3D){replay3D.dispose();replay3D=null;}replayActiveClip=null;$('clip3D').replaceChildren();}
replayButton.onclick=()=>{if(replayDialog.open)return;clearControls();const sel=$('clipChoice');sel.replaceChildren();replayClips.forEach((c,i)=>{const o=document.createElement('option');o.value=i;o.textContent=c.name;sel.appendChild(o)});if(!replayClips.length){const o=document.createElement('option');o.value='';o.textContent='暂无精彩瞬间，先进行比赛';sel.appendChild(o);}const recommended=preferredReplayIndex(replayClips);if(recommended>=0)sel.value=String(recommended);replayDialog.showModal();audioFrame();playClip();};$('clipClose').onclick=()=>replayDialog.close();$('clipChoice').onchange=playClip;$('clipRate').onchange=playClip;$('clipView').onchange=playClip;$('clipAgain').onclick=playClip;
replayDialog.addEventListener('close',()=>{releaseReplay();clearControls();last=performance.now();resetCountdownClock();});replayDialog.addEventListener('keydown',e=>e.stopPropagation());$('resultReplay').onclick=()=>replayButton.click();
function sampleReplay(dt){replayTick+=dt;if(replayTick<.1&&!(rules.finish&&player.d>=soloDistance))return;replayTick%=.1;const snap=(r,id,y)=>sampleActor(r,id,y,pos,Math.atan(grade(r.d,r.x)),-Math.atan(slope(r.d)));const frame={t:raceSeconds,mode,player:snap(player,'player',jumpY),actors:(rules.rivals?rivals:[]).flatMap((r,i)=>Math.abs(r.d-player.d)<60?[snap(r,'r'+i,r.airY||0)]:[])};if(replayFrames.at(-1)?.t>=frame.t)return;replayFrames.push(frame);while(replayFrames.length>1&&frame.t-replayFrames[0].t>5)replayFrames.shift();for(const c of [...pendingClips]){c.frames.push(frame);if(--c.after<=0){storeClip(c);pendingClips.splice(pendingClips.indexOf(c),1);}}}
function storeClip(c){replayClips.push({name:c.name,frames:c.frames});if(replayClips.length>8)replayClips.shift();$('resultReplay').disabled=false;$('resultReplay').title='';}
function flushClips(){for(const c of pendingClips)storeClip(c);pendingClips=[];}
function markClip(name,immediate=false){if(replayFrames.length>5){const c={name:name+' · '+Math.round(player.d)+'m',frames:replayFrames.slice(),after:20};if(immediate)storeClip(c);else if(pendingClips.length<4)pendingClips.push(c);}}
function playClip(){cancelAnimationFrame(replayRAF);replayRAF=0;const index=$('clipChoice').value,clip=index===''?null:replayClips[Number(index)],canvas=$('clipCanvas'),c=canvas.getContext('2d'),view=$('clipView').value,status=$('clipStatus');canvas.style.display='block';if(!clip){releaseReplay();c.clearRect(0,0,420,230);status.textContent='暂无可播放的轨迹';return;}let fallback=false;if(view==='map'||replayActiveClip!==clip)releaseReplay();if(view!=='map'){try{if(!replay3D){const models=new Map([['player',player],...rivals.map((r,i)=>['r'+i,r])]);replay3D=createReplay3D($('clip3D'),clip.frames,models,pos,d=>crossingAt(raceTerrain.id,d),d=>branchAt(mode,d));replayActiveClip=clip;}canvas.style.display='none';}catch{fallback=true;}}
 const first=clip.frames[0].t,end=clip.frames.at(-1).t,rate=Number($('clipRate').value)||1,start=performance.now();
 function draw(now){if(!replayDialog.open)return;const time=playbackTime((now-start)/1000,first,end,rate),frame=replayAt(clip.frames,time),f=frame.player;if(replay3D)try{replay3D.draw(time,view);}catch{releaseReplay();fallback=true;canvas.style.display='block';}if(!replay3D){c.fillStyle='#183044';c.fillRect(0,0,420,230);c.fillStyle='#424a55';c.fillRect(154,0,112,230);c.strokeStyle='#e6dfab';c.setLineDash([9,10]);for(let x of [191,229]){c.beginPath();c.moveTo(x,0);c.lineTo(x,230);c.stroke();}c.setLineDash([]);for(const a of frame.actors){c.fillStyle='#f1a75b';c.fillRect(210+a.x*8-5,160-(a.d-f.d)*3,10,17);}c.fillStyle=f.down?'#fc6565':'#62dcff';c.fillRect(210+f.x*8-7,160-f.y*9,14,24);}
 status.textContent=(fallback?'3D不可用 · 二维回放':replay3D?'3D轨迹重演':'二维轨迹')+' · '+Math.round(f.v*3.6)+' km/h · '+(f.down?'摔车':f.y>.5?'飞跃':'行驶')+' · '+(time-first).toFixed(1)+' / '+(end-first).toFixed(1)+'s';if(time<end)replayRAF=requestAnimationFrame(draw);}
 replayRAF=requestAnimationFrame(draw);
}
const REVERSE_MAX=7,REVERSE_ACCEL=5,REVERSE_BRAKE=12;
function steerRate(v){const speed=Math.abs(v);return Math.min(7.8,2+speed*.085+Math.max(0,1-Math.abs(speed-12)/12)*.8);}
function driveVelocity(v,dt,brake,throttle,boost,down,airborne,level,canReverse,g=0,stats={speed:1,accel:1}){
 if(down)return Math.sign(v)*Math.max(0,Math.abs(v)-35*dt);
 const gravity=airborne?0:9.81*g/Math.sqrt(1+g*g),traction=airborne?.25:1;
 if(brake>0){
  if(v>0)return Math.max(0,v-(28*brake*traction+gravity)*dt);
  if(airborne||!canReverse)return Math.min(0,v+REVERSE_BRAKE*dt);
  return Math.max(-REVERSE_MAX,Math.min(0,v-(REVERSE_ACCEL*brake+gravity)*dt));
 }
 if(throttle>0){
  if(v<0)return Math.min(0,v+Math.max(0,REVERSE_BRAKE*throttle-gravity)*dt);
  const cap=(boost?91+level*3:72+level*3)*stats.speed*(1-Math.max(-.08,Math.min(.16,(airborne?0:g)*.5)));
  const next=Math.max(0,v+((boost?24+level:13+level)*stats.accel*throttle*traction-gravity)*dt);
  return Math.min(next,Math.max(cap,v-12*dt));
 }
 return v>0?Math.max(0,v-(4*traction+gravity)*dt):v<0?Math.min(0,v+(4-gravity)*dt):0;
}
function limitPlayerSpeed(max){player.v=Math.sign(player.v)*Math.min(Math.abs(player.v),max);}
let adaptive=adaptiveState(),renderScale=renderSettings.ratio,lastShadow=-Infinity,lightBudget=lightingBudget('high',0,roadViewport.mobile),shadowAnchor=new THREE.Vector3(),shadowRefreshes=0,shadowUpdated=false;
function syncClarityTexel(){const size=renderer.getDrawingBufferSize(clarityPass.uniforms.texel.value);size.set(1/Math.max(1,size.x),1/Math.max(1,size.y));}
function applyRenderScale(ratio,resize=false){const changed=Math.abs(renderer.getPixelRatio()-ratio)>.001;if(resize){renderer.setDrawingBufferSize(roadViewport.width,roadViewport.height,ratio);renderer.domElement.style.width=roadViewport.width+'px';renderer.domElement.style.height=roadViewport.height+'px';composer.setSize(roadViewport.width,roadViewport.height);if(changed)composer.setPixelRatio(ratio);}else if(changed){renderer.setPixelRatio(ratio);composer.setPixelRatio(ratio);}renderScale=ratio;syncClarityTexel();}
function applyVisualBudget(resize=false){visualBudget=clarityBudget(renderSettings,{resolution:$('resolutionScale').value,policy:$('renderPolicy').value,edge:$('postAA').value,sharpen:$('sharpenMode').value,level:$('smoothMode').checked?adaptive.level:0,mobile:roadViewport.mobile,width:roadViewport.width,height:roadViewport.height,maxDimension:maxRenderDimension});lightBudget=lightingBudget(renderSettings.q,visualBudget.level,roadViewport.mobile);bloomScale=lightBudget.bloomScale;applyRenderScale(visualBudget.ratio,resize);bloom.setSize(...bloomInput);bloom.enabled=visualBudget.bloom;const sc=sun.shadow.camera;if(sc.right!==lightBudget.shadowWidth||sc.top!==lightBudget.shadowHeight){Object.assign(sc,{left:-lightBudget.shadowWidth,right:lightBudget.shadowWidth,top:lightBudget.shadowHeight,bottom:-lightBudget.shadowHeight});sc.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true;lastShadow=-Infinity;}for(let i=lightBudget.pointSlots;i<pointSlots.length;i++){pointSlots[i].visible=false;pointSlots[i].intensity=0;}clarityPass.enabled=visualBudget.antialias||visualBudget.sharpen>0;clarityPass.uniforms.edge.value=visualBudget.antialias?1:0;clarityPass.uniforms.strength.value=visualBudget.sharpen;const info=$('resolutionInfo');if(info)info.textContent=renderer.domElement.width+' × '+renderer.domElement.height+' · '+Math.round(visualBudget.ratio*100)+'%'+(visualBudget.limited?' · 设备像素预算限制':'');}
function adaptFrame(ms,active,budgetMs){if(!$('smoothMode').checked||!active||ms===null)return;const level=adaptive.level;adaptiveStep(adaptive,ms,budgetMs);if(level!==adaptive.level)applyVisualBudget();}
function pollPad(){let pads;try{pads=navigator.getGamepads?.();}catch{}const p=Array.from(pads||[]).find(p=>p?.connected&&p.mapping==='standard');if($('racePause')?.open){padInput=neutralPad();padArmed=false;return;}if(!$('gamepadEnabled').checked||!p||!running||finished||$('saveDialog').open){if(padIndex!==null&&!p&&running&&!finished&&!onlineRace){paused=true;resetCountdownClock();clearControls();}padIndex=null;padInput=neutralPad();padArmed=false;return;}if(padIndex!==p.index){padIndex=p.index;padArmed=false;padInput=neutralPad();}const next=padSample(p);if(!padArmed){if(padNeutral(next))padArmed=true;return;}const edges=padEdges(padInput,next);padInput=next;for(const [i,k] of [' ','f','v','p'].entries())if(edges[i]){dispatchEvent(new KeyboardEvent('keydown',{key:k}));dispatchEvent(new KeyboardEvent('keyup',{key:k}));}}
function loop(now,manual=false){if(!manual)requestAnimationFrame(loop);if(!manual&&qaStepping)return;if(!manual&&document.hidden){last=now;return;}if(replayDialog.open){mountVoice?.stop();renderPacer.reset();suspendPerformanceCapture();last=now;return;}if(!running&&($('gpuLabDialog').open||gpuLabController)){soundtrack?.stop(true);mountVoice?.stop();renderPacer.reset();suspendPerformanceCapture();last=now;return;}if(contextUnavailable){last=now;return;}if(!manual)pollPad();const callbackStart=performance.now();const elapsed=Math.max(0,(now-last)/1000);const plan=frameStepPlan(elapsed);let dt=plan.total;last=now;chunkDrained=false;perfStats.chunkMs=0;perfStats.chunkBuilds=0;const simStart=performance.now();const wasCounting=countdown>0;tickCountdown(manual?now:performance.now(),manual?elapsed:null);const activeFrame=running&&!paused&&!finished&&!document.hidden&&!wasCounting&&countdown<=0&&!onlineRace?.done&&!onlineRace?.escapeCaught;let frozen=0;if(activeFrame&&hitStop>0){frozen=Math.min(hitStop,dt);hitStop=Math.max(0,hitStop-dt);}if(debugOn&&!activeFrame)suspendPerformanceCapture();const stepPlan=frameStepPlan(activeFrame?Math.max(0,dt-frozen):0);if(activeFrame)perfStats.droppedSeconds+=plan.dropped;perfStats.steps=activeFrame&&stepPlan.total>0?stepPlan.count:0;boostActive=false;let climateVisual;for(let sub=0;sub<stepPlan.count;sub++){dt=activeFrame?stepPlan.dt:(wasCounting?0:plan.total);climateVisual=climateFrame(dt);if(!running||finished||paused)dangerHUD.style.display='none';if(activeFrame&&!finished&&dt>0&&!onlineRace?.done){player.landingShake=Math.max(0,(player.landingShake||0)-dt);player.rescueWindow=Math.max(0,(player.rescueWindow||0)-dt);player.rescueCooldown=Math.max(0,(player.rescueCooldown||0)-dt);comboTime=Math.max(0,comboTime-dt);trap=Math.max(0,trap-dt);shield=Math.max(0,shield-dt);mega=Math.max(0,mega-dt);coinBoost=Math.max(0,coinBoost-dt);trafficGrace=Math.max(0,trafficGrace-dt);if(infiniteNitro())nitro=100;if(trap>0&&(keys.shift||padInput.boost)&&nitro>=15){if(!infiniteNitro())nitro-=15;trap=0;say('氮气破笼！')}player.attackRecovery=Math.max(0,(player.attackRecovery||0)-dt);if(!document.querySelector('dialog[open]')&&(keys.j||keys.k||padInput.attack))smartAttack();let brake=Math.max(keys.s||keys.arrowdown?1:0,Math.max(0,joyY),padInput.brake),throttle=brake>0?0:Math.max(keys.w||keys.arrowup||$('autoGas').checked?1:0,Math.max(0,-joyY),padInput.throttle),steer=THREE.MathUtils.clamp((keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+joyX+padInput.steer,-1,1),boostHeld=!!(keys.shift||padInput.boost);if($('racePause')?.open){throttle=0;brake=0;steer=0;boostHeld=false;}
 if(!boostHeld)boostBlocked=false;
 else if(nitro<MIN_BOOST_NITRO)boostBlocked=true;
 const boost=boostHeld&&!boostBlocked&&throttle>0&&!player.down&&player.v>=0;boostActive=boost;if(boost&&!onlineRace&&!player.mountMomentSeen){player.mountMomentSeen=true;player.mountMomentUntil=raceSeconds+2.2;}player.v=driveVelocity(player.v,dt,brake,throttle,boost,player.down,jumpY>0||jumpV>0,onlineRace?0:save.level,trap<=0&&player.d>0,grade(player.d,player.x),player.mountBalance);player.recoveryGrace=Math.max(0,(player.recoveryGrace||0)-dt);if(chaos.ice>0)steer*=.45;if(chaos.mirror>0)steer*=-1;if(chaos.rainbow>0&&!player.down){player.v=Math.max(player.v,86);boostActive=true;}obstacleLock=Math.max(0,obstacleLock-dt);if(obstacleLock>0){limitPlayerSpeed(player.v<0?2:16);boostActive=false;}if(trap>0){player.v=Math.max(0,Math.min(player.v,12));steer=0;boostActive=false;}const beforeJump=jumpY,lootWasDown=!!player.down,padBeforeContacts=player.contacts||0;const curve=curveFeedback(player.d,player.v,roadSurface(mode,player.d,player.x).id,rain.visible&&!onlineRace);let prevX=player.x;const roadNow=roadSurface(mode,player.d,player.x);if(jumpY<.35&&!player.down){player.v=surfaceSpeed(player.v,dt,roadNow.factor,onlineRace?0:save.level,boostActive,player.mountBalance?.speed??1);if(roadNow.id==='offroad')steer*=.82;}let proposedX=player.x;if(!onlineRace){steerResponse=player.down||trap>0?0:steeringStep(steerResponse,steer,dt,player.v);steer=steerResponse*steeringGain(player.v)*(player.mountBalance?.grip??1);}if(!player.down)proposedX+=steer*steerRate(player.v)*dt*(jumpY>0?.5:1)+(jumpY===0&&trap<=0&&player.v>0?curve.drift*dt:0);if(onlineRace?.combat&&window.roadOnline.serverNow()<onlineRace.slowUntil){limitPlayerSpeed(onlineRace.cap);boostActive=false;}let prevD=player.d;framePrevD=prevD;framePrevX=prevX;player.d=Math.max(0,player.d+player.v*dt);if(player.d===0&&player.v<0)player.v=0;const bound=roadBounds(mode,player.d),coast=!extraMaps[mode]&&mode!=='jungle'&&!(mode==='rift'&&player.d>=GATE);let low=bound.min,high=bound.max;if(coast){if(low===-8)low=-7.55;if(high===8)high=7.55;}player.x=THREE.MathUtils.clamp(proposedX,low,high);if(proposedX<low||proposedX>high){if(jumpY<.85&&!contactLatch.has('rail')){const outward=proposedX<low?-1:1,closing=Math.max(0,outward*(proposedX-prevX)/Math.max(dt,1e-6));if(closing>=.25){const hit={axis:'x',side:-outward,closing,crash:false};if(trafficImpact({trafficAxis:'x',rescueHeavy:false},hit,coast?'护栏 / 道路边界':'道路边界'))contactLatch.add('rail');}}}else if(player.x>low+.35&&player.x<high-.35)contactLatch.delete('rail');jumpStep(dt,prevD,prevX);if(beforeJump===0&&jumpY>0&&player.airKind==='terrain')markClip('坡顶飞跃');const lootCrossing=crossingPlayer(prevD,prevX,beforeJump);if(lootCrossing){prevD=framePrevD=player.d;prevX=framePrevX=player.x;}build(player.d);roadsideContact(prevD,prevX,dt);const lootTracks=rules.loot&&!onlineRace?[{id:0,d0:prevD,x0:prevX,y0:beforeJump,d:player.d,x:player.x,y:jumpY,eligible:!lootWasDown&&!player.down&&!lootCrossing}]:null;const overtakesBefore=passed.size;if(rules.chaos)chaosStep(dt,prevD,now);if(passed.size>overtakesBefore&&raceSeconds-lastOvertakeClip>5){lastOvertakeClip=raceSeconds;markClip('精彩超车');}extraStep(dt,prevD);if(rules.ghost)sampleGhost();if(wanted>=2)roadblockContact(prevD,prevX,dt);else contactLatch.delete(barricade);nitro=infiniteNitro()?100:onlineRace?nitroStep(nitro,dt,boostActive,mega>0):mountNitroStep(nitro,dt,boostActive,mega>0,player.mountBalance);updateWorldRide(prevD);const raceObstacles=rules.rivals?[...traffic.filter(o=>o!==police||wanted>0).map(o=>({d:o.d,x:o.x,v:o.v,vx:o.vx||0,half:o.truck?1.85:1.45})),...rivals,{d:player.d,x:player.x,v:player.v,vx:(player.x-prevX)/dt,airY:jumpY,half:.88}]:[];if(rules.rivals&&event)raceObstacles.push({d:event.d,x:event.x,v:0,half:event.half});if(rules.rivals&&boss)raceObstacles.push({d:boss.d,x:boss.x,v:0,half:4.8});for(let [i,r] of (rules.rivals?rivals:[]).entries()){let oldD=r.d,oldX=r.x,oldAir=r.airY||0,lootRivalDown=!!r.down;if(r.down){r.aiBoost=false;r.aiBurst=0;r.passWindow=0;r.plan=null;r.aiRest=Math.max(r.aiRest||0,1);r.v=Math.max(0,r.v-35*dt)}else{r.cooldown=Math.max(0,r.cooldown-dt);const skill=rivalSkill(difficulty),style=r.raceStyle||(r.raceStyle=rivalRaceStyle(r.personality||tactics[i%tactics.length],skill)),curveAhead=Math.abs(roadTurnForAI(r.d+Math.max(12,r.v*.65*skill.look))),slopeAhead=grade(r.d,r.x),basePace=rivalPace(r.profile[1],skill);let tx=rivalIntent(r,player,style,rules.combat,i);const choice=branchChoice(mode,r.d,i,THREE.MathUtils.clamp(tx,-5.5,5.5));const bypass=crossingLane(raceTerrain.id,r.d,i,r.x);if(bypass&&!choice.branch){choice.x=bypass.x;choice.branch=true;}const target=rivalDriveStep(r,dt,raceObstacles,choice,basePace,curveAhead,slopeAhead,rain.visible,style,skill,soloDistance,i);if(!(r.airY>0))r.x+=curveFeedback(r.d,r.v,roadSurface(mode,r.d,r.x).id,rain.visible).drift*dt*.55;const sf=roadSurface(mode,r.d,r.x);if(sf.factor<1&&!(r.airY>0))r.v=Math.min(r.v,Math.max(target*sf.factor,r.v-30*dt));if(rules.combat&&Math.abs(r.d-player.d)<3&&Math.abs(r.x-player.x)<2.6&&r.attack<=0&&r.cooldown<=0&&!player.down&&!player.recoveryGrace&&shield<=0&&Math.abs(relativeAltitude(r,r.airY||0))<1.2&&!(jumpY>.25&&relativeAltitude(r,r.airY||0)>.25)&&raceSeconds>=nextEnemyStrike&&!rivals.some(a=>a.strikeWindup>0)&&Math.random()<dt*r.profile[2]*(1+difficulty*.85)){r.kicking=false;r.attack=r.attackDuration=.65;r.strikeWindup=.36;r.cooldown=2.5-difficulty*.4;r.side=player.x>=r.x?1:-1;beep(180);}}r.d+=r.v*dt;r.x=constrainRoute(mode,r.d,r.x);r.vx=(r.x-oldX)/dt;rivalFlight(r,oldD,dt,oldX);const lootRivalCrossing=crossingRival(r,oldD,oldX,oldAir);if(lootRivalCrossing){oldD=r.d;oldX=r.x;}if(lootTracks)lootTracks.push({id:i+1,rider:r,d0:oldD,x0:oldX,y0:oldAir,d:r.d,x:r.x,y:r.airY||0,eligible:!lootRivalDown&&!r.down&&!lootRivalCrossing});if(r.strikeWindup>0){const w=windupStep(r.strikeWindup,dt,!!r.down||!!player.down||!rules.combat);r.strikeWindup=w.remaining;if(!w.strike&&!w.remaining){r.attack=0;nextEnemyStrike=raceSeconds+.55;}if(w.strike){nextEnemyStrike=raceSeconds+.55;if(shield>0||player.recoveryGrace>0){say('保护状态 · 攻击无效');}else if(strikeReach(player.x-r.x,player.d-r.d,relativeAltitude(r,r.airY||0),r.side,r.weapon)&&!(jumpY>.25&&relativeAltitude(r,r.airY||0)>.25)){impact(9+r.weapon*3+difficulty);player.combatCue={kind:'received',weapon:r.weapon,side:r.x<player.x?-1:1,age:0};say(r.displayName+' 命中！');}else{player.combatCue={kind:'dodge',weapon:r.weapon,side:r.x<player.x?-1:1,age:0};beep(89);say('闪过攻击！');}}}const rivalContacts=player.contacts||0;vehicleContact(r,prevD,prevX,oldD,oldX,2.05,.88,1.55,false,'摩托车',dt);if(!onlineRace&&!r.down&&!speedPassed.has(r)&&cleanOvertake({a:prevD-oldD,b:player.d-r.d,c:prevX-oldX,e:player.x-r.x,speed:player.v,closing:player.v-r.v,forward:player.d>prevD,grounded:!player.down&&jumpY<.15&&(r.airY||0)<.15&&Math.abs(relativeAltitude(r,r.airY||0))<.5,hit:contactLatch.has(r)||(player.contacts||0)!==rivalContacts})){speedPassed.add(r);speedEvent('overtake');}riderPad(r,oldD,oldX,oldAir,dt,!!r.itemSlow);r.root.visible=Math.abs(r.d-player.d)<(mobile?90:160)||!!r.crash; if(r.root.visible||r.down)pose(r,dt,0,{steer:dt>0?Math.max(-1,Math.min(1,(r.x-oldX)/dt/5)):0,boost:r.itemBoost>0||r.aiBoost,night:climateVisual.night,rain:climateVisual.rain,quality:renderSettings.q})}if(lootTracks)updateLoot(now,lootTracks);for(let r of (rules.traffic?traffic:[])){let oldD=r.d,oldX=r.x;if(r===police){r.root.visible=wanted>0;if(wanted===0)continue;r.v+=(Math.min(88,Math.max(0,player.v)+8+wanted*2)-r.v)*dt*.8;r.x+=THREE.MathUtils.clamp(player.x-r.x,-dt*2,dt*2);if(r.d<player.d-150)r.d=player.d-100;siren.intensity=8;blue.emissiveIntensity=Math.sin(now*.02)>0?5:.1;red.emissiveIntensity=Math.sin(now*.02)<0?5:.1;}if(r.truck){r.ramCD=Math.max(0,(r.ramCD||0)-dt);let gap=r.d-player.d;let targetX=gap>0&&gap<55&&difficulty>0&&rules.combat?player.x:Math.sin(r.d*.012)*4;r.x+=THREE.MathUtils.clamp(targetX-r.x,-dt*(1.1+difficulty*.55),dt*(1.1+difficulty*.55));const roadDetour=crossingLane(raceTerrain.id,r.d,traffic.indexOf(r),r.x);r.x=THREE.MathUtils.clamp(r.x,roadDetour?-5.5:-4.8,roadDetour?5.5:4.8);if(rules.combat&&gap>8&&gap<45&&Math.abs(r.x-player.x)<2&&r.ramCD===0){say('前方卡车封路！');r.ramCD=4;}}r.vx=(r.x-oldX)/dt;r.d+=r.v*dt;if(r.d<player.d-100){r.d=player.d+900+Math.random()*300;r.warningGeneration=(r.warningGeneration||0)+1;r.jumpReward=false;oldD=r.d;oldX=r.x;contactLatch.delete(r);passStates.delete(r);}const trafficBypass=crossingLane(raceTerrain.id,r.d,traffic.indexOf(r),r.x);if(trafficBypass){r.x=moveToCrossingLane(r.x,trafficBypass.x,dt,10);const hit=gapContact(raceTerrain.id,oldD,oldX,0,r.d,r.x,0);if(hit){r.d=hit.d;r.x=moveToCrossingLane(hit.x,trafficBypass.x,dt,10);oldD=r.d;oldX=r.x;}if(gapUnsafe(raceTerrain.id,r.d,r.x,1.9)){r.d=Math.min(r.d,trafficBypass.gap.start-2);oldD=r.d;oldX=r.x;}}r.root.visible=Math.abs(r.d-player.d)<renderSettings.trafficRange;if(r.root.visible)syncTrafficPose(r);if(r.truck&&!r.jumpReward&&r.d>=prevD&&r.d<player.d+2&&Math.abs(r.x-player.x)<2&&relativeAltitude(r)>2.25){r.jumpReward=true;bonus(50,"飞跃卡车");markClip('飞跃卡车');}const beforeContacts=player.contacts||0;vehicleContact(r,prevD,prevX,oldD,oldX,r.truck?3.8:2.8,r.truck?1.85:1.45,r.truck?2.55:1.8,true,r.truck?'卡车':r===police?'警车':'汽车',dt);if(!onlineRace&&r!==police){let st=passStates.get(r);if(!st){st={};passStates.set(r,st);}if(nearPass(st,{a:prevD-oldD,b:player.d-r.d,c:prevX-oldX,e:player.x-r.x,halfD:r.truck?3.8:2.8,halfX:r.truck?1.85:1.45,speed:player.v,closing:player.v-r.v,grounded:!player.down&&jumpY<.15&&Math.abs(relativeAltitude(r))<.5,hit:contactLatch.has(r)||(player.contacts||0)!==beforeContacts})){speedEvent('near');if(rules.loot&&raceSeconds-lastNearPass>=2){lastNearPass=raceSeconds;const gained=Math.min(12,100-nitro);nitro=Math.min(100,nitro+12);if(gained>0)say('极限擦身 · 氮气 +'+Math.round(gained));}}}}riderPad(player,prevD,prevX,beforeJump,dt,obstacleLock>0||trap>0||(player.contacts||0)!==padBeforeContacts);if(!onlineRace)syncSpeedRun(speedStats,raceSeconds,player.contacts||0,player.rescues||0,!!player.down);groundFX.step(dt,pos(player.d-1,player.x),groundEffect(roadSurface(mode,player.d,player.x).id,rain.visible||!!roadSurface(mode,player.d,player.x).wet,player.v,jumpY>0||!!player.down,brake,player.landingPulse||0),renderSettings.ratio,renderSettings.q==='low'?.4:renderSettings.q==='mid'?.7:1);pose(player,dt,steer,{boost:boostActive,braking:brake,night:climateVisual.night,rain:climateVisual.rain,quality:renderSettings.q});if(!onlineRace)sampleReplay(dt);const atFinish=rules.finish&&player.d>=(onlineRace?.finishDistance??soloDistance);if(racePulse&&!onlineRace&&!finished){const pulse=racePulseStep(racePulse,player.d,raceSeconds,rivals,soloDistance,atFinish,!!player.down);if(pulse?.comeback)markClip('末段超越');}if(!atFinish&&rules.survival)updateSurvival(dt);finishWindowStep(atFinish);if(atFinish){const wasFinished=finished;finishSession();if(!wasFinished&&finished&&racePulse?.ended&&!onlineRace){const summary=racePulseSummary(racePulse);if(summary)$('resultReason').textContent=summary;}}notice-=dt;if(notice<=0)$('msg').textContent='';flash=Math.max(0,flash-dt*2)}else if(paused)$('msg').textContent='PAUSED · P 继续';if(running)build(player.d);worldUpdate(now,activeFrame&&!finished&&!onlineRace?.done?dt:0);}if(onlineRace)onlineFrame(now,plan.total);perfStats.simulationMs=performance.now()-simStart;const visualStart=performance.now();portalWork();if(running&&!onlineRace&&rules.rivals)updateFunRivalLOD();if(rules.survival)showSurvival(now);dt=plan.total;if(presentationDue(now,lastScenery,workBudget.sceneryMs,manual)){lastScenery=now;sceneryMotion(climate.clock,climateVisual,running&&!paused&&!finished&&!document.hidden);}resultStep(dt);previewStep(dt);showGhost();// Camera follows the actual bike transform, not a delayed world-space target.
const finishShot=finishCameraOffset(finished&&!onlineRace&&!player.down?resultDelay:0,reducedSpeedMotion.matches);const yaw=player.root.rotation.y+finishShot.yaw, anchor=player.crash?player.root.position.clone().lerp(player.rider.position,.48):player.root.position;
// Bounded dolly zoom: widen peripheral vision while preserving rider's apparent scale.
const visualDriving=running&&!paused&&!finished&&!player.down&&!document.hidden&&countdown<=0&&!onlineRace?.done&&!onlineRace?.escapeCaught;
 speedHighlight=speedMoment(speedStats,raceSeconds,visualDriving&&!onlineRace);
 speedFX=speedFeedback(speedFX,dt,{active:visualDriving,boost:boostActive,speed:player.v,reduced:reducedSpeedMotion.matches,thrill:speedHighlight.pulse,enhanced:!onlineRace});
 rush=speedFX.rush;
 const preset=cameraPreset(running&&!finished?cameraMode:'chase',!!player.down,countdown>0);const framing=mountCameraFrame(player.mount?.id,camera.aspect),mountFrame=framing.distance,frameLift=framing.lift;const fov=baseFov+speedFX.fov*(preset.id==='rider'?.65:1)+preset.fov;
const dolly=Math.tan(THREE.MathUtils.degToRad(baseFov/2))/Math.tan(THREE.MathUtils.degToRad(fov/2));
if(Math.abs(camera.fov-fov)>1e-5){camera.fov=fov;camera.updateProjectionMatrix();}
cameraMotion(cameraFX,paused?0:dt,player.v,jumpY,player.landingShake||0,player.body.rotation.z,running&&!paused&&!finished&&!player.down,reducedSpeedMotion.matches);
player.rider.visible=preset.id!=='rider';updateCockpit(preset.id==='rider'&&running&&!finished&&!player.mount?.custom,now);
if(preset.id==='rider'){const eye=pos(player.d,player.x,jumpY+preset.eye+(player.mount?.lift||0)+Math.max(-.07,Math.min(.07,player.body.position.y*.6)));camera.position.copy(eye);const forward=pos(player.d+18,player.x,jumpY+preset.eye+(player.mount?.lift||0)-.55);camera.lookAt(forward);}else{camera.position.set(anchor.x+Math.sin(yaw)*preset.distance*dolly*mountFrame,anchor.y+1.65+frameLift+preset.lift*dolly-jumpY*.6+cameraFX.lift-cameraFX.bump+finishShot.lift,anchor.z+Math.cos(yaw)*preset.distance*dolly*mountFrame);camera.position.y=Math.max(camera.position.y,height(player.d-preset.distance,player.x)+1.35);camera.lookAt(anchor.x,anchor.y+1.65+frameLift-jumpY*.6+Math.max(-.7,Math.min(.7,grade(player.d,player.x)*3)),anchor.z);}
// Roll around the optical axis, so shake cannot push the rider away from center.
camera.rotateZ(cameraFX.roll-Math.atan(bank(player.d))*.12+(Math.sin(now*.043)+.35*Math.sin(now*.091))*.005*(reducedSpeedMotion.matches?0:rush)+Math.sin(now*.08)*(player.landingShake||0)*(reducedSpeedMotion.matches?0:.035));
updateDanger(now,visualDriving&&!$('racePause')?.open);drawRush(dt,speedFX.strength);combatDraw(dt);updatePractice(plan.total,activeFrame);updateTouchFeedback(now,activeFrame&&!finished&&!paused);$('msg').classList.toggle('finish-moment',finished&&!onlineRace&&resultDelay>0);
stepMountSpirit(creativeMount?.spirit,{active:visualDriving&&!onlineRace&&preset.id!=='rider',boost:boostActive,reduced:reducedSpeedMotion.matches,quality:decorativeQuality(renderSettings.q,visualBudget.decorativeLevel,$('smoothMode').checked)},plan.total);
boostFX.visible=visualDriving&&boostActive;boostLight.intensity=boostFX.visible?9+2*(reducedSpeedMotion.matches?0:speedFX.pulse):0;costumeParticles.visible=!creativeMount?.spirit?.mesh.visible;
if(boostFX.visible){const count=costumeParticles.visible?lightBudget.boostCount:0;particleGeo.setDrawRange(0,count);const identity=!onlineRace&&save.cosmetics.flame==='theme'?player.mountBalance:null;const a=boostColorA.setHex(identity?.color??activeTheme[0]),b=boostColorB.setHex(identity?.accent??activeTheme[1]);for(let j=0;j<count;j++){const i=Math.floor(j*60/count);let t=(now*.0018+i/60)%1,angle=i*2.399+now*.002,rad=.05+t*.42;const k=j*3;particleData[k]=(i%2?1:-1)*(player.mount?.jetX??.28)+Math.cos(angle)*rad;particleData[k+1]=(player.mount?.jetY??.62)+Math.sin(angle)*rad;particleData[k+2]=(player.mount?.jetZ??1.08)+t*3;const c=i%3?a:b;particleColors[k]=c.r;particleColors[k+1]=c.g;particleColors[k+2]=c.b;}particleGeo.attributes.position.needsUpdate=true;particleGeo.attributes.color.needsUpdate=true;jets.forEach((j,i)=>{j.scale.set(...cinematicJetScale(jetPulse(climate.clock,i),climate.clock,i,effectsProfile().enabled))});}
setPosition(sun.position,player.d+15,-35,65);setPosition(sun.target.position,player.d+15);if(manual){applyPresentationLighting(climateVisual);syncFineScenery();syncModelSculpt();syncCinematicEffects();}document.body.classList.toggle('playing',running&&!finished);rescueHUD();if(mobile){$('attackBtn').classList.toggle('ready',!!attackTarget()&&!player.down&&!paused);$('jumpBtn').classList.toggle('unavailable',nitro<JUMP_COST||jumpCD>0||player.down||jumpY>0||jumpV!==0);$('nitroBtn').querySelector('small').textContent=infiniteNitro()?'氮气 ∞':'氮气 '+Math.floor(nitro)+'%';}const hudState=running+':'+paused+':'+finished+':'+mode;const hudDue=presentationDue(now,lastHud,workBudget.hudMs,manual||hudState!==lastHudState);if(hudDue){lastHud=now;lastHudState=hudState;$('effectHUD').textContent=[!onlineRace&&running&&!finished&&raceSeconds<player.mountMomentUntil?player.mountBalance.moment:'',padStates.get(player)?.remaining>0?(padStates.get(player).kind==='boost'?'⚡ 加速地板':'减速地板'):'',trap>0?'囚困 '+trap.toFixed(1)+'s':'',shield>0?'护盾 '+shield.toFixed(1)+'s':'',...Object.keys(chaosNames).filter(k=>chaos[k]>0).map(k=>chaosNames[k]+' '+chaos[k].toFixed(1)+'s')].filter(Boolean).join(' · ');$('lootHUD').textContent='金币 '+coins+(jumpY>0?' · 飞跃':jumpCD>0?' · 飞跃冷却':nitro<JUMP_COST?' · 飞跃氮气不足':'');$('wanted').classList.toggle('hud-quiet',wanted===0);$('kills').classList.toggle('hud-quiet',kills===0);$('weapon').classList.toggle('hud-action',player.attack>0||player.attackRecovery>0);$('rank').textContent=onlineRace?onlineRank():rules.rivals?(1+rivals.filter(r=>r.d>player.d).length)+' / 21':rules.name;const pulseHUD=$('racePulseHUD'),basePulse=running&&!paused&&!finished&&countdown<=0&&!onlineRace?racePulseText(racePulse):'',onlineDeadline=onlineRace&&!onlineRace.escapeMode?window.roadOnline?.room?.finishDeadline:null,remaining=onlineRace?(Number.isFinite(onlineDeadline)?Math.max(0,(onlineDeadline-window.roadOnline.serverNow())/1000):null):firstFinishAt===null?null:finishWindow(firstFinishAt,raceSeconds,false).remaining,pulseText=running&&!finished&&countdown<=0&&(!paused||onlineRace)&&remaining!==null?'比赛结束倒计时 '+Math.ceil(remaining)+'s':basePulse;pulseHUD.hidden=!pulseText;if(pulseHUD.textContent!==pulseText)pulseHUD.textContent=pulseText;const lap=onlineRace?lapProgress(player.d,onlineRace.laps):null;
 $('dist').textContent=lap?'第 '+lap.current+' / '+onlineRace.laps+' 圈 · '+(lap.distance/1000).toFixed(2)+' / 6 KM':((rules.finish?Math.min(player.d,soloDistance):player.d)/1000).toFixed(2)+(rules.finish?' / '+soloDistance/1000+' KM':' KM');$('sessionClock').textContent=onlineRace?Math.max(0,(window.roadOnline.serverNow()-onlineRace.startAt)/1000).toFixed(1)+' s':Math.floor(raceSeconds/60)+':'+(raceSeconds%60).toFixed(1).padStart(4,'0');$('kills').textContent='击倒 '+kills;$('weapon').textContent=(weapon===1?'🏏 棍棒':'⛓ 铁链')+(rules.combat&&(player.attack>0||player.attackRecovery>0)?' · 恢复中':'');$('wanted').textContent='通缉 '+ '★'.repeat(wanted)+'☆'.repeat(5-wanted);}const speedText=String(Math.round(Math.abs(player.v)*3.6)).padStart(3,'0');if($('speed').textContent!==speedText)$('speed').textContent=speedText;$('reverseGear').style.display=player.v<-.05?'inline':'none';$('nitro').value=nitro;const threat=running&&!paused&&!finished&&rules.combat&&!player.down?rivals.find(r=>!r.down&&r.strikeWindup>0):null;const warning=$('strikeWarning');warning.hidden=!threat;if(threat){const label=(threat.x<player.x?'← 左侧':'右侧 →')+' 来袭 · 拉开距离 / 飞跃';if(warning.textContent!==label)warning.textContent=label;}$('flash').style.opacity=flash;barricade.visible=wanted>=2;setPosition(barricade.position,blockDistance(player.d));setPosition(headlamp.position,player.d,player.x,1.2);setPosition(headlamp.target.position,player.d+45,player.x,.3);headlamp.intensity=player.down?0:160*climateVisual.night+45*climateVisual.rain;const wetCount=Math.min(1800,Math.floor(weatherBudget(renderSettings.q).rain*climateVisual.rain*lightBudget.rainFactor));rainGeo.setDrawRange(0,wetCount*2);if(rain.visible){for(let i=0;i<wetCount;i++){const k=i*6;particlePosition(i,climate.clock,camera.position,'rain',rainData,k);rainData[k+3]=rainData[k]-.15;rainData[k+4]=rainData[k+1]-1.3;rainData[k+5]=rainData[k+2]+.2;}rainGeo.attributes.position.needsUpdate=true;}atmosphere.step(camera.position,climate.clock,climateVisual,decorativeQuality(renderSettings.q,visualBudget.decorativeLevel,$('smoothMode').checked),running&&!finished);const sceneryQ=decorativeQuality(renderSettings.q,visualBudget.decorativeLevel,$('smoothMode').checked);worldLife.step(realm?'jungle':mode,player.d,climate.clock,sceneryQ,running&&!finished,pos,reducedSpeedMotion.matches);worldWonders.step(realm?'jungle':mode,player.d,climate.clock,sceneryQ,running&&!finished,pos,reducedSpeedMotion.matches);audioFrame();if(hudDue){const gp=gradePercent(player.d,player.x),bankPct=Math.round(bank(player.d)*100);$('gradeHUD').textContent=(gp>1?'↗ 上坡 +'+gp+'%':gp< -1?'↘ 下坡 '+gp+'%':'平路')+(jumpY>.1?' · 离地 '+jumpY.toFixed(1)+'m':'')+(Math.abs(bankPct)>=4?' · 弯道倾斜 '+Math.abs(bankPct)+'%':'');$('gradeHUD').classList.toggle('hud-quiet',Math.abs(gp)<=1&&jumpY<=.1&&Math.abs(bankPct)<4);}if(manual||now-lastMap>=renderSettings.mapInterval){lastMap=now;let m=$('map').getContext('2d'),mapCenter=center(player.d);m.clearRect(0,0,150,150);m.strokeStyle='#c9c9c9';m.lineWidth=12;m.beginPath();for(let i=0;i<150;i++){let d=player.d+(75-i)*4,x=75+(center(d)-mapCenter-player.x)*.7;i?m.lineTo(x,i):m.moveTo(x,i)}m.stroke();m.strokeStyle='#e2bd70';m.lineWidth=5;m.beginPath();let pen=false;for(let i=0;i<150;i++){let d=player.d+(75-i)*4,b=branchAt(mode,d);if(!b){pen=false;continue;}let x=75+(center(d)-mapCenter+b.x-player.x)*.7;if(pen)m.lineTo(x,i);else m.moveTo(x,i);pen=true;}m.stroke();const fork=branchAt(mode,player.d),ahead=nextBranch(mode,player.d);const feature=landmarkAt(raceTerrain.id,player.d),upcoming=landmarkAhead(raceTerrain.id,player.d);const crossingWarning=crossingAhead(raceTerrain.id,player.d);if(crossingWarning)drawMapGap(m,crossingWarning,mapCenter);if(!onlineRace&&event&&!event.passed)drawMapZone(m,event.d-6,event.d+6,event.x,event.half,'#ff786a',mapCenter);if(!onlineRace&&worldRide?.stations.length)for(const z of worldRide.stations){if(!worldRide.used.has(z.id))drawMapZone(m,z.start,z.end,z.x,z.half,'#'+z.color.toString(16).padStart(6,'0'),mapCenter);}$('routeHUD').classList.toggle('hud-quiet',!crossingWarning&&!feature&&!(upcoming&&upcoming.distance<=180)&&!fork&&!(ahead&&ahead.distance<=250)&&roadSurface(mode,player.d,player.x).id==='main');$('routeHUD').textContent=(crossingWarning?'⚠ 断桥 '+Math.ceil(crossingWarning.distance)+'m · 两侧绕行 / 飞跃 · ':'')+roadSurface(mode,player.d,player.x).label+(feature&&feature.kind!=='ford'?' · '+feature.label:!feature&&upcoming&&upcoming.distance<=180?' · '+upcoming.label+' '+Math.ceil(upcoming.distance)+'m':'')+(fork?' · '+(fork.side<0?'左':'右')+'侧岔路':ahead&&ahead.distance<=250?' · '+(ahead.side<0?'左':'右')+'侧岔路 '+Math.ceil(ahead.distance)+'m':'');
 const mapRiders=onlineRace?onlineRace.actors.map(({r})=>r).filter(r=>r.root.visible):rules.rivals?rivals:[];
 drawMapRider(m,player,mapCenter,!!onlineRace);
 for(const rider of mapRiders)drawMapRider(m,rider,mapCenter,!!onlineRace);
 if(onlineRace?.escapeMode&&Number.isFinite(onlineRace.rexD)&&!onlineRace.result)drawEscapeRex(m,onlineRace,mapCenter);
}cage.visible=trap>0&&running&&!finished;cage.position.copy(player.root.position);updateRivalLabels(now,manual);const pacing=manual?null:renderPacer.step(now,$('frameLimit').value,running&&!paused&&!finished,$('wardrobe').open,document.hidden);if(pacing?.draw&&!(roadViewport.handheld&&!running&&$('wardrobe').open)){for(const r of rivals)if(r.root.visible)updateRivalDetail(r,Math.hypot(r.d-player.d,r.x-player.x),renderSettings.q,!!(r.down||r.attack||r.crash));adaptFrame(pacing.intervalMs,running&&!paused&&!finished&&countdown<=0,pacing.budgetMs);applyPresentationLighting(climateVisual);syncFineScenery();syncModelSculpt();syncCinematicEffects();updatePointSlots();shadowUpdated=false;if(renderSettings.shadows&&shadowRefresh(now,lastShadow,shadowAnchor.distanceTo(player.root.position),lightBudget,renderer.shadowMap.needsUpdate)){renderer.shadowMap.needsUpdate=true;lastShadow=now;shadowAnchor.copy(player.root.position);shadowUpdated=true;}updateSky(camera,climateVisual,climate.clock);const warmed=onlineRace||!running||paused||finished||countdown<=0||countdownAt!==null||warmup.step(n=>{const before=pointSlots.map(l=>l.visible);try{pointSlots.forEach((l,i)=>{l.visible=i<n;});renderer.compile(scene,camera);}finally{pointSlots.forEach((l,i)=>{l.visible=before[i];});}},()=>performance.now());perfStats.visualMs=performance.now()-visualStart;const capture=debugOn&&running&&!paused&&!finished&&countdown<=0&&!onlineRace?.done&&!onlineRace?.escapeCaught;preparePerformanceFrame(now,capture);if(debugOn)renderer.info.reset();const submitStart=performance.now();try{if(!renderBabylonExperiment()&&!renderPublicEngine()){if(visualBudget.post)composer.render();else renderer.render(scene,camera);}}finally{if(capture)gpuTimer?.end();}perfStats.submitMs=performance.now()-submitStart;if(warmed)primeCountdown(performance.now());debugFrame(now,capture);}if(manual)primeCountdown(now);else{const cpuMs=performance.now()-callbackStart;cpuMean=cpuMean?cpuMean*.88+cpuMs*.12:cpuMs;workBudget=cpuWorkBudget(cpuMean,Math.min(16.67,pacing?.budgetMs??16.67));}}const touchPointers=new Map();function sendKey(k,down){dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{key:k,cancelable:true}));}document.querySelectorAll('#touch [data-key]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();if(e.pointerType==='mouse'&&e.button!==0)return;try{b.setPointerCapture(e.pointerId);}catch{}const first=![...touchPointers.values()].includes(b);touchPointers.set(e.pointerId,b);b.classList.add('active');if(first)sendKey(b.dataset.key,true)});const release=e=>{if(touchPointers.get(e.pointerId)!==b)return;touchPointers.delete(e.pointerId);if(![...touchPointers.values()].includes(b)){b.classList.remove('active');sendKey(b.dataset.key,false)}};b.addEventListener('pointerup',release);b.addEventListener('pointercancel',release);b.addEventListener('lostpointercapture',release)});for(const type of ['pointerup','pointercancel'])window.addEventListener(type,e=>{const b=touchPointers.get(e.pointerId);if(!b)return;touchPointers.delete(e.pointerId);if(![...touchPointers.values()].includes(b)){b.classList.remove('active');sendKey(b.dataset.key,false);}});const joystick=$('joystick'),stick=$('stick');
const joyZone=document.createElement('div');joyZone.id='joystickZone';joyZone.setAttribute('aria-label','浮动驾驶轮盘区域');joystick.before(joyZone);
let joyOrigin=null;
function clearJoy(){
 const id=joyPointer;joyPointer=null;joyOrigin=null;joyX=joyY=0;
 joystick.classList.remove('floating-active');stick.style.transform='translate(-50%,-50%)';
 for(const k of ['left','right','top','bottom'])joystick.style.removeProperty(k);
 if(id!==null){try{if(joyZone.hasPointerCapture(id))joyZone.releasePointerCapture(id);}catch{}}
}
function moveJoy(e){
 if(e.pointerId!==joyPointer||!joyOrigin)return;
 const p=roadViewport.point(e.clientX,e.clientY),radius=joystick.clientWidth*.36;
 let x=(p.x-joyOrigin.x)/radius,y=(p.y-joyOrigin.y)/radius,m=Math.hypot(x,y);
 if(m>1){x/=m;y/=m;}
 const dead=v=>Math.abs(v)<.12?0:Math.sign(v)*(Math.abs(v)-.12)/.88;
 joyX=touchSteering(x,$('touchSteer').value);joyY=dead(y);
 stick.style.transform=`translate(calc(-50% + ${x*radius}px),calc(-50% + ${y*radius}px))`;
}
function beginJoy(e){
 if(joyPointer!==null||!running||finished||paused||document.querySelector('dialog[open]')||(e.pointerType==='mouse'&&e.button!==0))return;
 e.preventDefault();const p=roadViewport.point(e.clientX,e.clientY),half=joystick.offsetWidth/2;
 const clamp=(v,min,max)=>Math.max(min,Math.min(Math.max(min,max),v));
 const left=joyZone.offsetLeft,top=joyZone.offsetTop;
 const cx=clamp(p.x,left+half,left+joyZone.clientWidth-half);
 const cy=clamp(p.y,top+half,top+joyZone.clientHeight-half);
 joyPointer=e.pointerId;joyOrigin=p;joyX=joyY=0;
 Object.assign(joystick.style,{left:(cx-half)+'px',top:(cy-half)+'px',right:'auto',bottom:'auto'});
 joystick.classList.add('floating-active');
 try{joyZone.setPointerCapture(e.pointerId);}catch{}
}
joyZone.addEventListener('pointerdown',beginJoy);
joyZone.addEventListener('pointermove',moveJoy);
window.addEventListener('pointermove',e=>{if(e.target!==joyZone)moveJoy(e)});
for(const type of ['pointerup','pointercancel','lostpointercapture'])joyZone.addEventListener(type,e=>{if(e.pointerId===joyPointer)clearJoy()});
for(const type of ['pointerup','pointercancel'])window.addEventListener(type,e=>{if(e.pointerId===joyPointer)clearJoy()});
addEventListener('gameviewportchange',clearJoy);
for(const id of ['touchHand','touchSize'])$(id).addEventListener('change',clearJoy);
function clearControls(){steerResponse=0;padInput=neutralPad();padArmed=false;clearJoy();keys={};touchPointers.clear();document.querySelectorAll('#touch .active').forEach(b=>b.classList.remove('active'));}$('touchSteer').addEventListener('change',clearJoy);function stopTouchFeedback(){touchFeedbackState=null;if(typeof navigator.vibrate==='function'){try{navigator.vibrate(0);}catch{}}}$('touchVibration').addEventListener('change',stopTouchFeedback);addEventListener('blur',()=>{clearControls();stopTouchFeedback();});document.addEventListener('visibilitychange',()=>{if(document.hidden){if(audioMaster)audioMaster.gain.setTargetAtTime(0,audio.currentTime,.02);lastBoost=false;renderPacer.reset();suspendPerformanceCapture();clearControls();stopTouchFeedback();if(running&&!finished&&!onlineRace)paused=true;}});document.addEventListener('contextmenu',e=>{if(e.target.closest?.('#touch'))e.preventDefault()});function quality(){renderSettings=renderProfile($('quality').value,mobile,devicePixelRatio);setMaterialDetail(renderSettings.q==='high');COUNT=renderSettings.chunks;base=-999;adaptive=adaptiveState();renderer.shadowMap.enabled=renderSettings.shadows;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;lastShadow=-Infinity;if(sun.shadow.mapSize.x!==renderSettings.shadowSize){sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(renderSettings.shadowSize,renderSettings.shadowSize);}applyVisualBudget(true);applyPresentationLighting();syncFineScenery();syncModelSculpt();syncCinematicEffects();}$('quality').onchange=quality;function graphicsChanged(){adaptive=adaptiveState();applyVisualBudget();if(debugOn)resetPerformanceCapture();}$('smoothMode').onchange=graphicsChanged;for(const id of ['resolutionScale','renderPolicy','postAA','sharpenMode'])$(id).onchange=graphicsChanged;$('frameLimit').onchange=()=>{renderPacer.reset();graphicsChanged();};quality();document.addEventListener("click",e=>{if(e.isTrusted&&!muted&&!qaMode&&(running||audioVolumes.musicVolume>0))sound();},{passive:true});document.addEventListener("visibilitychange",()=>{if(document.hidden&&audioMaster){soundtrack?.stop(true);mountVoice?.stop();audioMaster.gain.setTargetAtTime(0,audio.currentTime,.02);}});
// V10.20 QA: diagnostic panel is opt-in; no game-state mutation through the production panel.
const debugStats={frames:0,elapsed:0,slow:0,worst:0,errors:[],contextLost:0};let debugOn=false,debugLast=0,debugFrameAt=null,gpuTimer=null,captureKey='',captureConfig=null,capturePacing=null;
const resourceTrend=createResourceTrend();
const captureWindows=Object.fromEntries(['frame','simulation','visual','submit','chunk','drawCalls','triangles','geometries','textures','scale','pixels','activePointLights','shadowUpdates','bloomPixels'].map(k=>[k,performanceWindow(600)]));
function suspendPerformanceCapture(){debugFrameAt=null;gpuTimer?.cancel();}
function resetPerformanceCapture(){suspendPerformanceCapture();captureKey='';captureConfig=null;capturePacing=null;shadowRefreshes=0;resourceTrend.reset();for(const w of Object.values(captureWindows))w.clear();gpuTimer?.reset();Object.assign(debugStats,{frames:0,elapsed:0,slow:0,worst:0});}
function preparePerformanceFrame(now,active){if(!debugOn)return;if(!active){suspendPerformanceCapture();return;}const config={map:mode,raceType,quality:renderSettings.q,frameLimit:$('frameLimit').value,resolutionScale:$('resolutionScale').value,renderPolicy:$('renderPolicy').value,postAA:$('postAA').value,sharpenMode:$('sharpenMode').value,adaptive:$('smoothMode').checked,viewport:[roadViewport.width,roadViewport.height],mount:player.mount?.id||'sport',outfit:save.outfit};const key=JSON.stringify(config);if(key!==captureKey){resetPerformanceCapture();captureKey=key;captureConfig=config;}gpuTimer?.begin(now);}
function lightingAudit(){return {...lightBudget,cinematic:hdLightingAudit(),bloomInput:bloomSize.slice(),bloomBright:[bloom.renderTargetBright.width,bloom.renderTargetBright.height],bloomActive:bloom.enabled,shadowEnabled:renderer.shadowMap.enabled,shadowRefreshes,shadowBounds:[sun.shadow.camera.right,sun.shadow.camera.top],pointSlotsVisible:pointSlots.filter(l=>l.visible).length,activePoints:selectedLights.slice(),boostDrawCount:boostFX.visible&&costumeParticles.visible&&Number.isFinite(particleGeo.drawRange.count)?particleGeo.drawRange.count:0,portalDrawCount:gate.visible&&Number.isFinite(sparksGeo.drawRange.count)?sparksGeo.drawRange.count:0,rainDrawCount:rain.visible&&Number.isFinite(rainGeo.drawRange.count)?rainGeo.drawRange.count/2:0};}
function performanceReport(){const frame=summarizeFrames(captureWindows.frame.values()),metrics=Object.fromEntries(Object.entries(captureWindows).filter(([k])=>k!=='frame').map(([k,w])=>[k,summarizeTiming(w.values())]));return {schema:2,build:new URL(import.meta.url).searchParams.get('v'),enabled:debugOn,config:captureConfig,windowLimit:600,elapsedMs:debugStats.elapsed,totalIntervals:debugStats.frames,resourceTrend:resourceTrend.report(),frame,metrics,pacing:capturePacing??renderPacer.report(),gpu:gpuTimer?.report()||{supported:null,status:'not-started',pending:false,latestMs:null,timing:summarizeTiming([])},drawingBuffer:[renderer.domElement.width,renderer.domElement.height],backend:renderer.capabilities.isWebGL2?'WebGL 2':'WebGL 1',clarity:{...visualBudget,texel:clarityPass.uniforms.texel.value.toArray()},bloom:!!visualBudget.bloom,lighting:lightingAudit(),shadowSize:renderSettings.shadows?renderSettings.shadowSize:0};}
const debugPanel=document.createElement('aside');debugPanel.id='debugPanel';debugPanel.hidden=true;debugPanel.style.cssText='position:absolute;top:76px;left:8px;z-index:7;background:#101820e8;color:#c7f5e1;border:1px solid #5b8676;border-radius:8px;padding:8px;font:11px/1.4 monospace;max-width:52%;max-height:58%;overflow:hidden;pointer-events:none;white-space:pre-wrap';document.body.append(debugPanel);
const debugTools=document.createElement('div');debugTools.style.cssText='display:flex;gap:8px;justify-content:center;margin:5px';debugTools.innerHTML='<button id="debugToggle" type="button">性能监控：关</button><button id="debugExport" type="button">导出测试报告</button>';$('menuTools').append(debugTools);
function toggleDebug(){debugOn=!debugOn;renderer.info.autoReset=!debugOn;debugPanel.hidden=!debugOn;$('debugToggle').textContent='性能监控：'+(debugOn?'开':'关');if(debugOn){if(!gpuTimer)gpuTimer=createGpuTimer(renderer.getContext());resetPerformanceCapture();debugLast=0;}else suspendPerformanceCapture();}
function diagnostic(){const capture=performanceReport(),frame=capture.frame;return {capture,version:'13.6-RC1',performance:{...perfStats,pendingChunks:chunkQueue.length},engine:{cpuMeanMs:cpuMean,workBudget:{...workBudget},warmup:warmup.report(),hint:performanceHint(cpuMean,capture.gpu.latestMs,capture.pacing.adaptiveBudgetMs??16.67)},adaptive:{enabled:$('smoothMode').checked,level:adaptive.level,renderScale,baseScale:visualBudget.baseRatio,frameMs:adaptive.mean||null},vehicle:vehicleRigAudit(player.visualRig),mount:{id:player.mount?.id||'sport',posture:player.mount?.posture||'seated',recovery:player.mount?.recovery||'righting'},sceneryTheme:sceneryThemes[mode]?.label||'海岸灯塔',climate:{phase:climate.phase,visual:climate.visual,progress:climate.progress,clock:climate.clock,plan:climate.plan},ambientCapacity:atmosphere.capacity,worldLifeCapacity:worldLife.capacity,wonderCapacity:worldWonders.capacity,decorativeBuilds:{life:worldLife.builds,wonders:worldWonders.builds,quality:decorativeQuality(renderSettings.q,visualBudget.decorativeLevel,$('smoothMode').checked)},bank:bank(player.d),groundEffectCapacity:groundFX.capacity,branchHeight:elevation(player.d,player.x)-elevation(player.d),terrainProfile:raceTerrain.id,aiFlights:rivals.reduce((n,r)=>n+(r.naturalFlights||0),0),suspension:player.suspension,grade:gradePercent(player.d,player.x),altitude:jumpY,naturalFlights:player.naturalFlights||0,lastLanding:player.lastLanding||0,renderProfile:renderSettings,chunkCount:chunks.size,time:new Date().toISOString(),viewport:[roadViewport.width,roadViewport.height],rotated:roadViewport.rotated,mobile,quality:$('quality').value,map:mode,running,paused,finished,speed:Math.round(player.v*3.6),fps:frame.fps===null?null:Math.round(frame.fps),p95FrameMs:frame.p95===null?null:Math.round(frame.p95*10)/10,frames:debugStats.frames,slowFrames:debugStats.slow,worstFrameMs:Math.round(debugStats.worst),drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,visibleRivals:rivals.filter(r=>r.root.visible).length,rivalRendering:rivalRenderAudit(),touches:touchPointers.size+(joyPointer===null?0:1),webgl2:renderer.capabilities.isWebGL2,audio:audio?.state||'not started',errors:debugStats.errors.slice(),contextLost:debugStats.contextLost};}
function exportDebug(){const a=document.createElement('a');const url=URL.createObjectURL(new Blob([JSON.stringify(diagnostic(),null,2)],{type:'application/json'}));a.href=url;a.download='road-fury-diagnostics.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('debugToggle').onclick=toggleDebug;$('debugExport').onclick=exportDebug;addEventListener('keydown',e=>{if(e.key==='F2'&&!e.repeat){e.preventDefault();toggleDebug();}else if(e.key==='F3'&&!e.repeat&&debugOn){e.preventDefault();exportDebug();}});
function recordError(x){debugStats.errors.push(String(x).slice(0,500));if(debugStats.errors.length>30)debugStats.errors.shift();}addEventListener('error',e=>recordError(e.message||'resource load error'));addEventListener('unhandledrejection',e=>recordError(e.reason));renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();debugStats.contextLost++;engineAccess?.stop();gpuTimer?.lose();suspendPerformanceCapture();if(onlineRace)returnToMenu();contextUnavailable=true;soundtrack?.stop(true);mountVoice?.stop();if(running&&!finished&&!onlineRace)paused=true;clearControls();if(audioMaster)audioMaster.gain.setTargetAtTime(0,audio.currentTime,.02);window.roadEngineFailure?.('3D 图形上下文丢失，当前比赛已停止。请重新加载。',true);});
function debugFrame(now,capture){
 if(!debugOn)return;
 if(capture){
  if(shadowUpdated)shadowRefreshes++;capturePacing=renderPacer.report();const ms=debugFrameAt===null?null:now-debugFrameAt;debugFrameAt=now;
  if(ms!==null&&ms>0&&Number.isFinite(ms)){debugStats.frames++;debugStats.elapsed+=ms;debugStats.worst=Math.max(debugStats.worst,ms);if(ms>50)debugStats.slow++;captureWindows.frame.push(ms);}
  const info=renderer.info,values={simulation:perfStats.simulationMs,visual:perfStats.visualMs,submit:perfStats.submitMs,chunk:perfStats.chunkMs,drawCalls:info.render.calls,triangles:info.render.triangles,geometries:info.memory.geometries,textures:info.memory.textures,scale:renderScale,pixels:renderer.domElement.width*renderer.domElement.height,activePointLights:selectedLights.length,shadowUpdates:shadowUpdated?1:0,bloomPixels:bloom.enabled?bloom.renderTargetBright.width*bloom.renderTargetBright.height:0};
  for(const [k,v] of Object.entries(values))captureWindows[k].push(v);
  resourceTrend.observe(debugStats.elapsed,()=>({geometries:info.memory.geometries,textures:info.memory.textures,chunks:chunks.size,pendingChunks:chunkQueue.length,drawCalls:info.render.calls,triangles:info.render.triangles,renderScale}));
 }
 if(now-debugLast<500)return;debugLast=now;const d=diagnostic(),p=d.capture,f=p.frame,g=p.gpu,fmt=v=>v==null?'--':v.toFixed(1);
 debugPanel.textContent=`PERF · ${d.fps??'--'} / ${p.config?.frameLimit==='auto'?'AUTO':p.config?.frameLimit??$('frameLimit').value} FPS | 1% Low ${fmt(f.low1)}\nFrame P95 ${fmt(f.p95)} / P99 ${fmt(f.p99)} ms\nCPU sim ${fmt(d.performance.simulationMs)} | visual ${fmt(d.performance.visualMs)}\nCPU submit ${fmt(d.performance.submitMs)} | GPU ${g.latestMs==null?g.status:fmt(g.latestMs)+'ms'}\n${p.drawingBuffer.join('×')} | Scale ${d.adaptive.renderScale.toFixed(2)} L${d.adaptive.level}\nDraw ${d.drawCalls} | Tri ${d.triangles}\nGeo ${d.geometries} | Tex ${d.textures} | >50ms ${f.over50}\n${p.backend} | samples ${f.count} | GPU ${g.timing.count}\nErrors ${d.errors.length} | GL lost ${d.contextLost}`;
}
function artAudit(){const meshes=[];costume.traverse(o=>{if(!o.isMesh)return;o.geometry.computeBoundingBox();const b=o.geometry.boundingBox,positions=o.geometry.getAttribute('position');meshes.push({vertices:positions.count,finite:Array.from(positions.array).every(Number.isFinite)&&[...b.min.toArray(),...b.max.toArray()].every(Number.isFinite),triangles:(o.geometry.index?.count||positions.count)/3});});return {outfit:save.outfit,showHead:player.showHead?{scale:player.showHead.scale.toArray(),rotation:[player.showHead.rotation.x,player.showHead.rotation.y,player.showHead.rotation.z]}:null,previewHead:previewModel?.getObjectByName('riderShowHead')?.rotation.toArray().slice(0,3)||null,meshes:meshes.length,triangles:meshes.reduce((a,m)=>a+m.triangles,0),finite:meshes.length>0&&meshes.every(m=>m.finite),preview:!!previewRenderer,textureStatus:Object.fromEntries(Object.keys(visualPack).map(k=>[k,!!Object.getOwnPropertyDescriptor(visualPack,k).value?.image?.width]))};}
if(qaMode){window.roadQA={nextGenAudit,nextGenEvidence:(tier,view='normal')=>{
 const garage=view==='garage';if(renderSettings.q!=='high'||(garage?(!previewModel||!previewRenderer):(!qaStepping||!running||onlineRace)))throw Error('fixed next-gen QA frame required');
 const nodes=garage?nextGenPreview:nextGenPlayer,rr=garage?previewRenderer:renderer,ss=garage?previewScene:scene,cc=garage?previewCamera:camera.clone();if(view==='close'){const target=player.root.localToWorld(new THREE.Vector3(0,1.25,0)),dir=camera.position.clone().sub(target).normalize();cc.position.copy(target).addScaledVector(dir,4.5);cc.lookAt(target);cc.updateMatrixWorld(true);}
 const old=nodes.map(e=>e.o.geometry);try{setNextGen(nodes,tier);rr.setRenderTarget(null);rr.render(ss,cc);const times=[];let png='';for(let i=0;i<2;i++){const start=performance.now();rr.render(ss,cc);png=rr.domElement.toDataURL('image/png');times.push(performance.now()-start);}return {png,times,calls:rr.info.render.calls,triangles:rr.info.render.triangles,pixels:[rr.domElement.width,rr.domElement.height],state:[player.d,player.x,player.v,player.mount.id,...player.rider.position.toArray()],parts:nextGenAudit(garage)};}finally{nodes.forEach((e,i)=>e.o.geometry=old[i]);}
 },effectsAudit,fxDustFixture:()=>{if(!qaStepping||!running||onlineRace||!effectsProfile().enabled)throw Error('isolated QA dust sample required');for(let i=0;i<4;i++)groundFX.step(.10,pos(player.d-1,player.x),{kind:'dust',rate:40,burst:0},renderSettings.ratio,1);return groundFX.audit();},fxEvidence:(enabled)=>{
 if(!qaStepping||!running||onlineRace||renderSettings.q!=='high')throw Error('fixed high-quality FX frame required');
 const prev=groundFX.audit().enhanced,scales=jets.map(j=>j.scale.clone()),oldRoad=roadMat.roughness,oldJungle=jungleRoad.roughness;
 try{applyWetFilm(enabled);groundFX.presentation(enabled);if(boostFX.visible)jets.forEach((j,i)=>j.scale.set(...cinematicJetScale(jetPulse(climate.clock,i),climate.clock,i,enabled)));renderer.setRenderTarget(null);renderer.render(scene,camera);const start=performance.now();renderer.render(scene,camera);const png=renderer.domElement.toDataURL('image/png');return {png,readbackMs:performance.now()-start,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,points:renderer.info.render.points,pixels:[renderer.domElement.width,renderer.domElement.height],state:[player.d,player.x,player.v,player.mount.id,player.contacts||0],phase:climate.phase,fx:effectsAudit()};}finally{roadMat.roughness=oldRoad;jungleRoad.roughness=oldJungle;groundFX.presentation(prev);jets.forEach((j,i)=>j.scale.copy(scales[i]));}
 },modelSculptAudit,sculptEvidence:(enabled,garage=false)=>{
 if(!qaStepping||renderSettings.q!=='high'||(garage?(!previewRenderer||!previewModel):!running))throw Error('fixed high-quality sculpt QA frame required');
 const nodes=garage?previewFineParts:[playerFineMount,playerFineRider].filter(Boolean),old=nodes.map(o=>o.visible),rr=garage?previewRenderer:renderer,ss=garage?previewScene:scene;
 const cc=garage?previewCamera:camera.clone();if(!garage){const bird=['owl','eagle'].includes(player.mount.id),target=player.root.localToWorld(new THREE.Vector3(0,bird?2:1.15,0)),dir=camera.position.clone().sub(target).normalize();cc.position.copy(target).addScaledVector(dir,bird?7:4.5);cc.lookAt(target);cc.updateMatrixWorld(true);}
 try{nodes.forEach(o=>o.visible=!!enabled);rr.setRenderTarget(null);rr.render(ss,cc);const begin=performance.now();rr.render(ss,cc);const png=rr.domElement.toDataURL('image/png');return {png,readbackMs:performance.now()-begin,calls:rr.info.render.calls,triangles:rr.info.render.triangles,pixels:[rr.domElement.width,rr.domElement.height],state:[player.d,player.x,player.v,player.mount.id],detail:modelSculptAudit(garage)};}finally{nodes.forEach((o,i)=>o.visible=old[i]);}
 },nextGenGradeAudit,gradeEvidence:(enabled)=>{
 if(!qaStepping||!running||onlineRace||renderSettings.q!=='high'||visualBudget.level>=2)throw Error('fixed high-quality grade QA frame required');
 try{
  applyNextGenGrade(climate.visual,enabled);renderer.setRenderTarget(null);renderer.render(scene,camera);let png='';const times=[];
  for(let i=0;i<2;i++){const start=performance.now();renderer.render(scene,camera);png=renderer.domElement.toDataURL('image/png');times.push(performance.now()-start);}
  return {png,times,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,textures:renderer.info.memory.textures,pixels:[renderer.domElement.width,renderer.domElement.height],chunks:chunks.size,state:[player.d,player.x,player.v,player.mount.id],phase:climate.phase,grade:nextGenGradeAudit()};
 }finally{applyNextGenGrade();}
 },landscapeEvidence:(enabled,detailView=false)=>{
 if(!qaStepping||!running||onlineRace||renderSettings.q!=='high')throw Error('fixed high-quality landscape QA frame required');
 const rows=[...chunks.values()].map(p=>p.userData.landscapeQA).filter(x=>x?.mesh.parent);
 const swaps=[];let changedTriangles=0,view=camera;
 // Snow ridge geometry is outside the chase camera's reliable visible area.
 // Keep the original chase evidence and add a fixed, deterministic QA-only
 // close inspection of the same changed source geometry, independent of A/B.
 if(detailView){
  const row=[...rows].sort((a,b)=>Math.abs(a.local-player.d)-Math.abs(b.local-player.d)||a.local-b.local)[0];if(!row)throw Error('No landscape detail subject');
  const current=row.mesh.geometry.getAttribute('position'),legacy=sceneryData(row.theme,row.local,'high',false).solid.positions;
  if(current.array.length!==legacy.length)throw Error('Landscape topology changed');let best=-1,at=0;
  for(let i=0;i<legacy.length;i+=9){let delta=0;for(let j=0;j<9;j++)delta+=Math.abs(current.array[i+j]-legacy[i+j]);if(delta>best){best=delta;at=i;}}
  if(!(best>0))throw Error('No changed landscape triangle');
  const center=new THREE.Vector3();for(let j=0;j<9;j+=3)center.add(new THREE.Vector3(current.array[at+j],current.array[at+j+1],current.array[at+j+2]));center.multiplyScalar(1/3);row.mesh.localToWorld(center);
  view=camera.clone();view.position.copy(center).add(new THREE.Vector3(center.x>player.root.position.x?-18:18,12,22));view.lookAt(center);view.updateMatrixWorld(true);
 }
 try{
  for(const row of rows){const o=row.mesh;changedTriangles+=o.geometry.getAttribute('position').count/3;if(enabled)continue;
   const data=sceneryData(row.theme,row.local,'high',false).solid,g=new THREE.BufferGeometry();
   g.setAttribute('position',new THREE.Float32BufferAttribute(data.positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(data.colors,3));g.computeVertexNormals();swaps.push([o,o.geometry,g]);o.geometry=g;
  }
  renderer.setRenderTarget(null);renderer.render(scene,view);const times=[];let png='';
  for(let i=0;i<2;i++){const begin=performance.now();renderer.render(scene,view);png=renderer.domElement.toDataURL('image/png');times.push(performance.now()-begin);}
  return {png,times,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,textures:renderer.info.memory.textures,pixels:[renderer.domElement.width,renderer.domElement.height],chunks:chunks.size,state:[player.d,player.x,player.v,player.mount.id],batches:rows.length,changedTriangles,view:detailView?'detail':'chase',camera:view.position.toArray()};
 }finally{for(const [o,old,g] of swaps){o.geometry=old;g.dispose();}}
 },fineSceneryAudit,sceneryEvidence:(enabled)=>{
 if(!qaStepping||!running||renderSettings.q!=='high'||visualBudget.level>=2)throw Error('fixed high-quality scenery QA frame required');
 for(let i=0;i<10;i++)syncFineScenery();const objects=[...chunks.values()].map(p=>p.userData.fineMesh).filter(Boolean),old=objects.map(o=>o.visible);
 try{objects.forEach(o=>o.visible=!!enabled);renderer.setRenderTarget(null);renderer.render(scene,camera);let png='';const times=[];for(let i=0;i<2;i++){const begin=performance.now();renderer.render(scene,camera);png=renderer.domElement.toDataURL('image/png');times.push(performance.now()-begin);}return {png,times,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,textures:renderer.info.memory.textures,pixels:[renderer.domElement.width,renderer.domElement.height],chunks:chunks.size,state:[player.d,player.x,player.v,player.mount.id],phase:climate.phase,detail:fineSceneryAudit()};}finally{objects.forEach((o,i)=>o.visible=old[i]);}
 },hdLightingAudit,lightEvidence:(enabled,garage=false,hdMaterial=false)=>{
 if(!qaStepping||renderSettings.q!=='high'||visualBudget.level>=2||(garage?(!previewRenderer||!previewModel):!running))throw Error('fixed high-quality lighting QA frame required');
 const oldMaterial=materialFinishAudit().enabled;setMaterialDetail(hdMaterial);
 try{applyPresentationLighting(climate.visual,enabled);const rr=garage?previewRenderer:renderer,ss=garage?previewScene:scene,cc=garage?previewCamera:camera;rr.setRenderTarget(null);rr.render(ss,cc);const times=[];let png='';for(let i=0;i<2;i++){const start=performance.now();rr.render(ss,cc);png=rr.domElement.toDataURL('image/png');times.push(performance.now()-start);}return {png,times,calls:rr.info.render.calls,triangles:rr.info.render.triangles,textures:rr.info.memory.textures,pixels:[rr.domElement.width,rr.domElement.height],chunks:chunks.size,state:[player.d,player.x,player.v,player.mount.id],phase:climate.phase,materials:materialFinishAudit().enabled,light:hdLightingAudit()};}finally{setMaterialDetail(oldMaterial);applyPresentationLighting();}
 },materialAudit:materialFinishAudit,materialEvidence:(enabled,garage=false)=>{
 if(!qaStepping||renderSettings.q!=='high'||(garage?(!previewRenderer||!previewModel):!running))throw Error('fixed high-quality QA frame required');
 setMaterialDetail(enabled);
 const rr=garage?previewRenderer:renderer,ss=garage?previewScene:scene,cc=garage?previewCamera:camera;
 rr.setRenderTarget(null);rr.render(ss,cc);
 const times=[];let png='';
 for(let i=0;i<3;i++){const begin=performance.now();rr.render(ss,cc);png=rr.domElement.toDataURL('image/png');times.push(performance.now()-begin);}
 return {png,renderReadbackMs:times,calls:rr.info.render.calls,triangles:rr.info.render.triangles,textures:rr.info.memory.textures,pixels:[rr.domElement.width,rr.domElement.height],chunks:chunks.size,phase:climate.phase,state:[player.d,player.x,player.v,player.mount.id],materials:materialFinishAudit()};
 },flightHills:()=>raceTerrain.flightHills||[],portalFixture:(dest,at)=>{if(!running||onlineRace||!rules.randomRifts||!['road','jungle',...Object.keys(extraMaps)].includes(dest)||dest===mode)throw Error('solo portal fixture');nextRift=at;schedulePortal(dest,at);},portalAudit:()=>({staged:portalStage?.chunks.size||0,last:lastPortal,retired:portalRetired.length,chunkMs:perfStats.chunkMs,builds:perfStats.chunkBuilds}),touchAudit:()=>({joyX,joyY,joyPointer,keys:{...keys}}),collectionAudit:()=>({owned:mountProfiles.filter(p=>mountOwned(save,p.id)).map(p=>p.id),saved:save.vehicle,selected:vehicleSelect.value,cash:save.cash,active:secretRun.active,tainted:secretRun.tainted}),mountBalanceAudit:()=>({id:player.mount.id,stats:player.mountBalance,moment:player.mountMomentSeen&&raceSeconds<player.mountMomentUntil?player.mountBalance.moment:'',nitro,speed:player.v}),lootAudit:()=>({...lootStats,active:rules.loot&&!onlineRace,remaining:loot.length,aiCash:rivals.reduce((s,r)=>s+(r.aiLootCoins||0),0),rivals:rivals.map(r=>({nitro:r.aiNitro,coins:r.aiLootCoins||0,d:r.d,x:r.x})),items:loot.map(o=>({type:o.type,d:o.d,x:o.x}))}),lootFixture:type=>{if(!running||!rules.loot||onlineRace||!qaStepping||![0,1].includes(type))throw Error('solo loot QA only');loot.forEach(removeLoot);loot=[];nextLoot=soloDistance;Object.assign(player,{d:200,x:-3.5,v:25,down:0});for(const [i,r] of rivals.entries()){Object.assign(r,{d:900+i*90,x:5,v:35,down:0,airY:0,airV:0,plan:null,planClock:0,aiLootCoins:0});}Object.assign(rivals[0],{d:215,x:0,v:45,aiNitro:20});loot.push(makeLoot(225,0,type));pose(player,0);for(const r of rivals)pose(r,0);},rivalDrivingAudit:()=>({difficulty,active:rules.rivals&&!onlineRace,drivers:rivals.map(r=>({d:r.d,x:r.x,v:r.v,nitro:r.aiNitro,boost:!!r.aiBoost,pace:rivalPace(r.profile?.[1]||54,rivalSkill(difficulty)),look:r.raceStyle?.look||0,planned:!!r.plan,blocked:!!r.plan?.blocked}))}),renderEvidence:(steps=12)=>{if(!running||!qaStepping)throw Error('start QA race first');for(let i=0;i<Math.max(0,Math.min(12,steps));i++)loop(last+1000/60,true);updateSky(camera,climate.visual,climate.clock);renderer.setRenderTarget(null);renderer.render(scene,camera);const canvas=renderer.domElement,sample=document.createElement('canvas');sample.width=32;sample.height=18;const ctx=sample.getContext('2d',{willReadFrequently:true});ctx.drawImage(canvas,0,0,32,18);const a=ctx.getImageData(0,0,32,18).data,colors=new Set();for(let i=0;i<a.length;i+=4)colors.add((a[i]>>4)*256+(a[i+1]>>4)*16+(a[i+2]>>4));return {png:canvas.toDataURL('image/png'),colors:colors.size,triangles:renderer.info.render.triangles,chunks:chunks.size,map:mode,terrain:raceTerrain.id,phase:climate.phase};},weatherProbe:(seed,d,seconds=0)=>{if(onlineRace||!running)throw Error('solo QA only');if(seed!==null)climate=climateState(climatePlan(seed,soloDistance));player.d=d;let v=climateFrame(0,seed!==null);for(let i=0;i<Math.min(1200,Math.round(seconds*60));i++)v=climateFrame(1/60);return {phase:climate.phase,visual:{...v},plan:climate.plan,roughness:roadMat.roughness,visible:rain.visible};},padAudit:()=>({pads:padLayout.map(p=>({...p})),used:[...(padStates.get(player)?.used||[])],kind:padStates.get(player)?.kind||'',remaining:padStates.get(player)?.remaining||0,meshes:[...chunks.values()].reduce((n,g)=>{g.traverse(o=>{if(o.userData.racePad)n++;});return n;},0),collisions:[...chunks.values()].reduce((n,g)=>n+roadsideVolumes(g).filter(c=>c.o.userData.racePad).length,0)}),mountThumbAudit:()=>({count:mountThumbs.size,failed:[...mountThumbFailures],bytes:[...mountThumbs.values()].reduce((n,s)=>n+s.length,0),selected:vehicleSelect.value,saved:save.vehicle,canvas:!!previewRenderer}),landingProbe:(height=12,vy=-35)=>{if(!running||finished||onlineRace)throw Error('solo landing only');jumpY=height;jumpV=vy;player.airKind='manual';return roadQA.state();},survivalAudit:()=>({last:survivalLast,caught:survivalCaught,cash:save.cash,coins,finished,mode:raceType,progress:JSON.stringify(progress),history:history.length,stage:save.stage}),survivalProbe:(elapsed,seconds,last=true)=>{if(!rules.survival||onlineRace)throw Error('survival only');raceSeconds=elapsed;for(const r of rivals)r.d=player.d+(last?100:-100);for(let i=0;i<Math.round(seconds*60)&&!finished;i++){raceSeconds+=1/60;updateSurvival(1/60);}return roadQA.survivalAudit();},survivalBonus:()=>bonus(100,'QA'),flagAudit:()=>{let flags=0,collisions=0;for(const group of chunks.values()){group.traverse(o=>{if(o.userData.prayerFlag)flags++;});collisions+=roadsideVolumes(group).filter(c=>c.o.userData.prayerFlag).length;}return {flags,collisions};},funRivalAudit,funRivalRecovery:(id)=>{const r=rivals.find(r=>r.funMount?.id===id);if(!r||!running||onlineRace)throw Error('solo fun rival required');r.v=0;r.down=1;r.root.visible=true;const phases=new Set();let detached=false;for(let i=0;i<480&&r.down;i++){pose(r,1/60);if(r.crash){phases.add(r.crash.phase);detached||=r.rider.parent===scene;}}return {phases:[...phases],detached,down:r.down,attached:r.rider.parent===r.body,standing:!!r.runLegs?.some(x=>x.g.visible),riderY:r.rider.position.y,lift:r.funMount.profile.lift,shell:r.bikeShell.some(o=>o.visible)};},funRivalProbe:(distance,quality)=>{updateFunRivalLOD(quality,distance);return funRivalAudit();},rivalRenderProbe:(distance,quality='high',action=false)=>{const r=rivals[0];updateRivalDetail(r,distance,quality,action);return {tier:r.detailTier,fine:r.detailFine.map(o=>o.visible),trim:r.detailTrim.map(o=>o.visible),rider:r.rider.visible,root:r.root.visible};},perfLive:()=>{qaStepping=false;last=performance.now();},perfReset:()=>{resetPerformanceCapture();renderPacer.reset();},garageAudit:()=>({...mountIdleAudit(previewIdle),previewMount:previewMountId,time:previewIdleTime,greeting:!!previewIdle&&previewClock-previewGreetingAt<mountGreeting(previewIdle.id).duration,angle:previewAngle,pixelRatio:previewRenderer?.getPixelRatio()||0,liveHead:creativeMount?.root.getObjectByName('mountIdleHead')?.rotation.toArray().slice(0,3)||null,liveTail:creativeMount?.tails.map(t=>t.rotation.y)||[]}),garageTick:(n=1)=>{qaStepping=true;for(let i=0;i<Math.min(300,n);i++)previewStep(1/24);},mountAudit:()=>{const meshes=[];vehicleDecor.traverse(o=>{if(o.isMesh){const a=o.geometry.getAttribute('position');meshes.push({finite:Array.from(a.array).every(Number.isFinite),triangles:(o.geometry.index?.count||a.count)/3});}});return {id:player.mount.id,posture:player.mount.posture,custom:!!player.mount.custom,meshes:meshes.length,finite:meshes.every(m=>m.finite),triangles:meshes.reduce((a,m)=>a+m.triangles,0),shellVisible:player.bikeShell.some(o=>o.visible),wheelVisible:player.wheels.some(o=>o.visible),riderY:player.rider.position.y,standingLegs:!!player.runLegs?.some(x=>x.g.visible),wings:creativeMount?.wings.map(w=>w.rotation.z)||[],tails:creativeMount?.tails.map(t=>t.rotation.y)||[],legs:creativeMount?.legs.map(t=>t.rotation.x)||[],strideFeet:creativeMount?.legs.filter(t=>t.userData.strideFoot).map(t=>{const w=t.userData.strideFoot.getWorldPosition(new THREE.Vector3());return player.body.worldToLocal(w).toArray();})||[],pedalError:player.mount.id==='banana'&&player.runLegs&&creativeMount?player.runLegs.map(({knee},i)=>{const s=i?1:-1,foot=player.body.worldToLocal(knee.localToWorld(new THREE.Vector3(0,-.49,-.08))),target=player.body.worldToLocal(creativeMount.rollers[2].localToWorld(new THREE.Vector3(s*.24,s*.16,0)));target.y+=.07;return foot.distanceTo(target);}):[],nativeJets:jets.some(j=>j.visible),cloth:creativeMount?.cloth.map(o=>[o.position.y,o.rotation.x])||[],rollers:creativeMount?.rollers.map(t=>t.rotation.x)||[],snack:!!creativeMount?.snack?.visible,spirit:mountSpiritAudit(creativeMount?.spirit),grips:player.arms.map((a,i)=>{const target=mountGrip(player.mount.id,i?1:-1,player.mount.lift);if(!target)return null;const hand=a.arm.localToWorld(player.visualRig.grip[i].clone());player.rider.worldToLocal(hand);return hand.distanceTo(new THREE.Vector3(...target));}),attached:player.rider.parent===player.body};},vehicleAudit:()=>vehicleRigAudit(player.visualRig),crossingAudit:()=>crossingAhead(raceTerrain.id,player.d),artAudit,terrainAudit:(d=player.d)=>({profile:raceTerrain.id,height:height(d),grade:grade(d),curvature:curvature(d)}),routeAudit:(d=player.d,x=player.x)=>({branch:branchAt(mode,d),bounds:roadBounds(mode,d),surface:roadSurface(mode,d,x),lanes:rescueLanes(mode,d,x)}),state:()=>({mode,realm,raceType,cameraMode,countdownReady:countdownAt!==null,trafficGrid:traffic.map(r=>({d:r.d,x:r.x,visible:r.root.visible,positionError:r.root.position.distanceTo(pos(r.d,r.x))})),activeRivals:rules.rivals?rivals.length:0,activeTraffic:rules.traffic?traffic.length:0,riderVisible:player.rider.visible,running,paused,finished,countdown,raceSeconds,firstFinishAt,raceTimedOut,ghostVisible:ghostModel.visible,d:player.d,x:player.x,v:player.v,down:player.down,phase:player.crash?.phase||null,nitro,jumpY,jumpV,jumpCD,airKind:player.airKind||"",naturalFlights:player.naturalFlights||0,lastLanding:player.lastLanding||0,weapon,coins,cash:save.cash,stage:save.stage,shield,trap,loot:loot.map(o=>({type:o.type,d:o.d,x:o.x})),rivals:rivals.length,finite:[player,...rivals].every(r=>[r.d,r.x,r.v,r.body.rotation.z,r.body.rotation.x,r.airY||0,r.airV||0].every(Number.isFinite)),result:!$('raceResult').hidden,viewport:[roadViewport.width,roadViewport.height],rotated:roadViewport.rotated}),diagnostic,rescue:emergencyRescue,start:(m,withCountdown=false)=>{qaStepping=true;selectScene(m);reset();if(!withCountdown){countdown=0;countdownAt=null;$('countdownHUD').hidden=true;}},pause:()=>{paused=true;resetCountdownClock();clearControls();},finishWindowProbe:(elapsed)=>{if(!running||finished||onlineRace||!rules.rivals)throw Error('ranked solo required');raceSeconds=elapsed;finishWindowStep(false);return roadQA.state();},scenario:(p)=>{if(!running||finished)throw Error('start race first');if(Number.isFinite(p.d)){jumpY=jumpV=0;player.airKind='';}for(const k of ['d','x','v'])if(Number.isFinite(p[k]))player[k]=p[k];if(Number.isFinite(p.nitro))nitro=p.nitro;if(Number.isFinite(p.shield))shield=p.shield;if(p.clearTraffic){for(let [i,r] of [...rivals,...traffic].entries()){r.d=player.d+1000+i*100;r.x=6;}}if(Number.isFinite(p.rivalD)){for(const r of rivals){r.d=p.rivalD;r.x=6;}}if(p.crash)obstacleImpact('QA',true);if(Number.isInteger(p.loot)&&p.loot>=0&&p.loot<lootTypes.length){loot.push(makeLoot(player.d,player.x,p.loot));}if(p.finish){player.d=soloDistance;finishSession();}},keys:(k,on)=>sendKey(k,on),resume:()=>{paused=false;resetCountdownClock();},step:(n=1)=>{for(let i=0;i<Math.min(600,n);i++){loop(last+1000/60,true);}},menu:returnToMenu};}

for(const id of ['raceType','raceDistance','difficulty','quality','frameLimit','resolutionScale','renderPolicy','postAA','sharpenMode','weaponChoice','climateMode','controlMode','cameraMode','smoothMode','autoGas','ghostToggle','randomRifts','gamepadEnabled','touchSize','touchOpacity','touchHand','touchSteer','touchVibration']){const el=$(id);if(Object.hasOwn(retained,id)){if(el.type==='checkbox')el.checked=retained[id];else el.value=retained[id];}el.addEventListener('change',()=>retain({[id]:el.type==='checkbox'?el.checked:el.value}));}syncModeDescription();applyTouchPreferences();$('controlMode').dispatchEvent(new Event('change'));quality();window.roadRefreshChoices?.();

// V13-A: reuse single-player time-trial physics and existing rival meshes for remote riders.
// Remote vehicles use server snapshots; item mode adds server soft-contact penalties.
function startOnline(room,self,resuming=false){
 if(qaMode)throw Error('QA 模式不支持联机');if(running&&!finished||careerActive)throw Error('请先返回主菜单并结束当前单机比赛');gpuLabController?.abort();if(labDialog.open)labDialog.close();
 secretOnline(secretRun);restoreLegalMount();onlineRestore={map:originalMode,mode:$('raceType').value,weather:$('climateMode').value,vehicle:save.vehicle};
 const mine=room.players.find(p=>p.id===self);if(!mine)throw Error('房间中找不到当前玩家');
 document.body.classList.add("online-race");onlineRace={id:room.race,startAt:room.startAt,weatherSeed:typeof room.weatherSeed==='string'&&room.weatherSeed===room.race?room.weatherSeed:null,self,laps:room.laps,finishDistance:LAP_LENGTH*room.laps,actors:[],seq:0,lastSend:0,done:false,result:false,combat:room.mode==='combat'||room.mode==='item',escapeMode:room.mode==='escape',escapeCaught:false,escapeRescues:0,itemMode:room.mode==='item'||room.mode==='escape',itemVisuals:new Map(),taken:new Set(),nitroGranted:0,shieldUntil:0,pickups:0,contacts:0,lastWorldRoom:null,slowUntil:0,cap:120,nextAttack:0,hits:0,received:0};
 $('raceType').value='time';$('climateMode').value='day';vehicleSelect.value='sport';selectScene(room.map);reset();document.body.classList.toggle('online-combat',onlineRace.combat);document.body.classList.toggle('online-escape',onlineRace.escapeMode);$('resultKills').nextElementSibling.textContent=onlineRace.escapeMode?'救援次数':onlineRace.combat?'命中次数':'击倒对手';player.x=mine.state.x;if(resuming){const st=mine.state;Object.assign(player,{d:st.d,x:st.x,v:mine.finishMs==null?st.v:0,down:0});jumpY=st.y;jumpV=0;onlineRace.seq=st.seq;onlineRace.done=mine.finishMs!=null;nitro=0;boostActive=false;framePrevD=player.d;framePrevX=player.x;raceSeconds=Math.max(0,(window.roadOnline.serverNow()-room.startAt)/1000);if(st.down){player.down=1;player.v=0;}build(player.d);camera.position.copy(pos(player.d-7,player.x,3.7));clearControls();say(onlineRace.done?'已恢复完赛状态':'已接管车辆 · 氮气重新积累');}pose(player,0);
 countdown=Math.max(0,(room.startAt-window.roadOnline.serverNow())/1000);$('countdownHUD').hidden=countdown<=0;ghostPrevious=null;ghostModel.visible=false;
 $('ghostHUD').textContent=onlineRace.escapeMode?'绝境逃亡 · '+room.players.length+' 人合作':'好友联机 · '+room.code+' · '+room.players.length+' 真人 / '+(room.bots||[]).length+' AI';$('resultRetry').hidden=true;$('resultReplay').hidden=true;$('resultMenu').textContent='返回联机房间';
 // Build only the actual remote riders, using the same wardrobe materials and rigs.
 const peers=[...room.players,...(room.bots||[])].filter(p=>p.id!==self);assignRivals(peers);peers.forEach((p,i)=>{const r=rivals[i];r.displayName=p.name;r.onlineAI=!!p.ai;
  Object.assign(r,{d:p.state.d,x:p.state.x,v:0,airY:0,airV:0,down:0,attack:0});r.root.visible=true;pose(r,0);onlineRace.actors.push({id:p.id,r});
 });
}
function onlineRank(){const room=window.roadOnline?.room;if(!room)return '联机';if(onlineRace.escapeMode)return '逃生 '+room.players.filter(p=>p.finishMs!=null).length+'/'+room.players.length;const ordered=[...room.players,...(room.bots||[])].sort((a,b)=>(a.finishMs??Infinity)-(b.finishMs??Infinity)||(b.id===onlineRace.self?player.d:b.state.d||0)-(a.id===onlineRace.self?player.d:a.state.d||0));return (ordered.findIndex(p=>p.id===onlineRace.self)+1)+' / '+ordered.length;}
function drawMapRider(map,rider,mapCenter,online){
 const ownRider=rider===player;
 const keepOnMap=online&&!ownRider&&!rider.onlineAI;
 const rawY=75-(rider.d-player.d)/4;
 if(!Number.isFinite(rawY)||(!keepOnMap&&(rawY<0||rawY>150)))return;
 // 超出小地图时，把队友标记留在前方或后方的边缘。
 const y=keepOnMap?Math.max(5,Math.min(145,rawY)):rawY;
 const mapDistance=y===rawY?rider.d:player.d+(75-y)*4;
 const rawX=75+(center(mapDistance)-mapCenter+rider.x-player.x)*.7;
 const x=keepOnMap?Math.max(5,Math.min(145,rawX)):rawX;
 const radius=online?(ownRider?5:4):3;
 map.fillStyle=ownRider?'#ffb53c':(online?(rider.onlineAI?'#78b5d3':onlineRace?.escapeMode?(rider.escapeCaught?'#ffba72':'#85d7be'):'#ff4040'):(rider.labelColor||'#f44'));
 map.beginPath();
 map.arc(x,y,radius,0,Math.PI*2);
 map.fill();
}
// Clip projected zones to the visible map, without marking unseen traffic.
function drawMapZone(map,start,end,x,half,color,mapCenter){
 const top=75-(end-player.d)/4,bottom=75-(start-player.d)/4;
 if(![top,bottom,x,half].every(Number.isFinite)||bottom<0||top>150||half<=0)return false;
 const y=Math.max(0,top),h=Math.min(150,bottom)-y;
 if(h<=0)return false;
 const xx=75+(center((Math.max(start,player.d-300)+Math.min(end,player.d+300))/2)-mapCenter+x-player.x)*.7;
 const width=Math.max(3,half*1.4);
 map.fillStyle=color;map.fillRect(xx-width/2,y,width,Math.max(2,h));
 return true;
}
function drawMapGap(map,g,mapCenter){
 if(!drawMapZone(map,g.start,g.end,0,g.half,'#ff786a',mapCenter))return;
 // The crossing physics keeps the outer deck intact; show the two bypass strips.
 for(const x of [-5.5,5.5])drawMapZone(map,g.start-9,g.end+9,x,.65,'#8de4b7',mapCenter);
}
function drawEscapeRex(map,a,mapCenter){
 const y=Math.max(7,Math.min(143,75-(a.rexD-player.d)/4)),d=player.d+(75-y)*4;
 const x=Math.max(7,Math.min(143,75+(center(d)-mapCenter+a.rexX-player.x)*.7));
 map.fillStyle='#ff9673';map.beginPath();map.moveTo(x,y-6);map.lineTo(x-6,y+5);map.lineTo(x+6,y+5);map.closePath();map.fill();
}
// The server chooses the target and decides hits. Local controls send intent only.
function onlineAttack(){
 const a=onlineRace,net=window.roadOnline,room=net?.room;
 if(!a?.combat||!running||finished||a.done||countdown>0||player.down||!room||room.race!==a.id)return;
 const t=net.serverNow();if(t<Math.max(a.nextAttack,a.slowUntil))return;
 const mine=room.players.find(p=>p.id===a.self);if(!mine?.state?.seq)return;
 const candidates=room.players.filter(p=>p.id!==a.self&&p.finishMs==null&&!p.state?.down&&Math.abs(p.state.d-player.d)<5.3&&Math.abs(p.state.x-player.x)>.65&&Math.abs(p.state.x-player.x)<5&&Math.abs(p.state.y-jumpY)<2.5).sort((p,q)=>Math.hypot(p.state.d-player.d,p.state.x-player.x)-Math.hypot(q.state.d-player.d,q.state.x-player.x));
 const side=candidates.length?(candidates[0].state.x>=player.x?1:-1):((joyX+padInput.steer<-.1||keys.a||keys.arrowleft)?-1:1);
 if(net.send('attack',{race:a.id,side,weapon}))a.nextAttack=t+250; // retry throttle until server confirms
}
function onlineCombatEvent(m){
 const a=onlineRace,net=window.roadOnline;if(!a?.combat||a.result||m.race!==a.id)return;
 const local=m.attacker===a.self, victim=m.target===a.self;
 const actor=local?player:a.actors.find(o=>o.id===m.attacker)?.r;
 if(m.outcome==='windup'){
  if(actor){actor.side=m.side;actor.weapon=m.weapon;actor.kicking=false;actor.pendingHit=false;actor.attackDuration=m.duration+.22;actor.attack=Math.max(0,Math.min(actor.attackDuration,(m.due-net.serverNow())/1000+.22));}
  if(local){a.nextAttack=m.cooldown;beep(220);say('蓄力攻击 · '+(m.side<0?'左侧':'右侧'));}
  if(victim&&!a.done){beep(180);say((m.side>0?'左侧':'右侧')+'来袭 · 拉开距离 / 飞跃');}
 }else if(m.outcome==='hit'){
  const target=victim?player:a.actors.find(o=>o.id===m.target)?.r;
  if(target){target.recoil=1;target.recoilSide=m.side;target.attack=0;}
  if(victim&&!a.done){a.slowUntil=m.until;a.cap=m.cap;limitPlayerSpeed(a.cap);boostActive=false;flash=.35;player.combatCue={kind:'received',weapon:m.weapon,side:-m.side,age:0};beep(60);say('遭到攻击 · 短时减速');}
  if(local){hitFX=0;hitSide=m.side;player.combatCue={kind:m.counter?'counter':'hit',weapon:m.weapon,side:m.side,age:0};beep(m.counter?87:m.weapon===1?85:86);say(m.counter?'反击命中 · 打断对手':'命中对手！');}
 }else if(m.outcome==='blocked'){
  if(victim){a.shieldUntil=0;player.combatCue={kind:'blocked',weapon:actor?.weapon,side:actor?.x<player.x?-1:1,age:0};beep(88);say('护盾抵挡了攻击');}
  if(local){player.combatCue={kind:'blocked',weapon:player.weapon,side:player.side,age:0};say('对方护盾挡住了攻击');}
 }else if(m.outcome==='miss'&&local){player.combatCue={kind:'miss',weapon:player.weapon,side:player.side,age:0};say('挥空 · 对手已闪避或不在范围');}
}
function syncOnlineCombat(room,t){
 const a=onlineRace,mine=room.players.find(p=>p.id===a.self)?.combat;if(!mine)return;
 a.slowUntil=Math.max(a.slowUntil,mine.until);a.cap=mine.until>=a.slowUntil?mine.cap:a.cap;a.nextAttack=Math.max(a.nextAttack,mine.cooldown);a.hits=mine.hits;a.received=mine.received;
 const threat=room.players.find(p=>p.combat?.strike?.target===a.self&&p.combat.strike.due>t);
 const hud=$('onlineCombatHUD');hud.hidden=a.done||finished;let label=t<a.startAt?'等待起跑':player.down?'摔车恢复中':threat?((threat.combat.strike.side>0?'← 左侧':'右侧 →')+' 来袭 · 飞跃 / 闪避'):t<a.slowUntil?'受击减速 '+((a.slowUntil-t)/1000).toFixed(1)+'s':t<a.nextAttack?'攻击恢复 '+((a.nextAttack-t)/1000).toFixed(1)+'s':'格斗就绪 · 命中 '+a.hits;
 if(a.itemMode)label+=' · 道具 '+a.pickups+(a.shieldUntil>t?' · 护盾 '+Math.ceil((a.shieldUntil-t)/1000)+'s':'');
 if(hud.textContent!==label)hud.textContent=label;hud.classList.toggle('incoming',!!threat);
}
// Shared pickups: visuals only; only server grants rewards, monotonically counted.
function applyOnlineWorldState(a,state){
 if(!state)return;
 const delta=Math.max(0,state.nitro-a.nitroGranted);
 if(delta>0){nitro=Math.min(100,nitro+delta);a.nitroGranted=state.nitro;}
 a.shieldUntil=state.shieldUntil;a.pickups=state.pickups;a.contacts=state.contacts;
}
function onlineWorldEvent(m){
 const a=onlineRace;if(!a?.itemMode||a.result||m.race!==a.id)return;
 if(m.outcome==='pickup'){
  a.taken.add(m.item);const item=a.itemVisuals.get(m.item);if(item){removeLoot(item);a.itemVisuals.delete(m.item);}
 }
 if(m.player!==a.self||a.done)return;
 applyOnlineWorldState(a,m);
 if(m.outcome==='pickup'){beep(440);say(m.kind==='nitro'?'抢到氮气 · +25':'防护盾 · 8秒内抵挡一次真人撞击或攻击');}
 if(m.outcome==='contact'){
  if(m.until>=a.slowUntil){a.slowUntil=m.until;a.cap=m.cap;limitPlayerSpeed(a.cap);boostActive=false;}
  player.recoil=1;player.attack=0;flash=.25;beep(75);say('车辆接触 · 短时减速');
 }
 if(m.outcome==='blocked'){beep(380);say('护盾抵挡了车辆接触');}
}
function clearOnlineItems(a){if(!a?.itemVisuals)return;for(const item of a.itemVisuals.values())removeLoot(item);a.itemVisuals.clear();}
function syncOnlineWorld(room,now){
 const a=onlineRace;
 if(a.lastWorldRoom!==room){a.lastWorldRoom=room;if(!a.done)applyOnlineWorldState(a,room.players.find(p=>p.id===a.self)?.world);}
 if(a.done){clearOnlineItems(a);return;}
 const nearby=new Set();
 for(const [id,d,x,kind] of room.items||[]){
  if(a.taken.has(id)||d<player.d-15||d>player.d+220)continue;
  nearby.add(id);let item=a.itemVisuals.get(id);
  if(!item){item=makeLoot(d,x,kind==='nitro'?0:4,kind==='nitro'?'氮气 +25':'防护盾');a.itemVisuals.set(id,item);}
  item.g.rotation.y=now*.0025;item.label.visible=d-player.d<115&&d-player.d>-5;item.root.position.copy(pos(d,x,1+Math.sin(now*.004+d)*.16));
 }
 for(const [id,item] of a.itemVisuals){if(!nearby.has(id)){removeLoot(item);a.itemVisuals.delete(id);}}
}
// Cooperative pursuit state is entirely received from the shared room snapshot.
function syncOnlineEscape(room,t,dt){
 const a=onlineRace,e=room.escape,mine=room.players.find(p=>p.id===a.self);if(!e||!mine?.escape)return;
 const caught=mine.escape.caughtUntil>0,previous=a.escapeCaught;
 if(caught){
  if(!previous){recoverRider(player);clearControls();say('被困！等待队友靠近减速救援');beep(65);}
  a.escapeCaught=true;a.done=false;player.d=mine.state.d;player.x=mine.state.x;player.v=0;jumpY=jumpV=0;boostActive=false;pose(player,0);
 }else if(previous){a.escapeCaught=false;clearControls();say('救援成功！全速逃离');beep(440);}
 if(mine.escape.rescues>a.escapeRescues){a.escapeRescues=mine.escape.rescues;say('队友获救！双方氮气 +15');beep(440);}
 // Only the server moves the dinosaur; interpolate its visual transform, never apply local dino collisions.
 a.rexD=a.rexD==null?e.rexD:a.rexD+(e.rexD-a.rexD)*Math.min(1,dt*12);
 a.rexX=a.rexX==null?e.rexX:a.rexX+(e.rexX-a.rexX)*Math.min(1,dt*12);
 rex.root.visible=running&&!finished&&!a.done&&Math.abs(a.rexD-player.d)<260;
 rex.root.position.copy(pos(a.rexD,a.rexX));rex.root.rotation.y=-Math.atan(slope(a.rexD));if(rex.root.visible)animateDino(rex,t/1000,7);
 const victim=room.players.find(p=>p.escape?.caughtUntil>0),gap=Math.max(0,Math.round(player.d-e.rexD));
 const pursuit=$('pursuit');pursuit.textContent=a.done?'已逃生 · 等待队友':'霸王龙 '+gap+' m';pursuit.dataset.threat=gap<=15?'near':gap<=35?'alert':'safe';
 const hud=$('onlineCombatHUD');hud.hidden=finished;
 if(victim){const seconds=Math.max(0,Math.ceil((victim.escape.caughtUntil-t)/1000));
  hud.textContent=caught?'被困 · '+seconds+'s 等待救援':a.done?'队友被困 · 终点无法救援':e.helper===a.self?'正在救援 · 保持低速':'队友被困 '+seconds+'s · '+(victim.state.d>=player.d?'前方 ':'后方 ')+Math.round(Math.abs(victim.state.d-player.d))+'m · 靠近减速';
 }else{const time=Math.max(0,Math.ceil((e.deadline-t)/1000)),last=Math.min(...room.players.filter(p=>p.finishMs==null).map(p=>p.state.d));hud.textContent=a.done?'剩余 '+time+'s · 等待队友':player.d-last>75?'队友落后 · '+Math.round(player.d-last)+'m · '+time+'s':'全员抵达 · 剩余 '+time+'s';}
 hud.classList.toggle('incoming',!!victim);
}
function onlineFrame(now,dt){const a=onlineRace,net=window.roadOnline,room=net?.room;if(!a||!room||room.race!==a.id||a.result)return;
 if(a.itemMode)syncOnlineWorld(room,now);
 if(a.combat)syncOnlineCombat(room,net.serverNow());
 if(a.escapeMode)syncOnlineEscape(room,net.serverNow(),dt);
 if(net.serverNow()>=a.startAt&&now-a.lastSend>=100){a.lastSend=now;net.send('state',{race:a.id,state:{d:Math.min(a.finishDistance,player.d),x:player.x,v:player.v,y:jumpY,down:!!player.down,boost:boostActive,seq:++a.seq}});}
 const alpha=Math.min(1,Math.max(.06,dt*12));
 // Build lookup once per frame instead of allocating and searching per actor.
 const byId=new Map([...room.players,...(room.bots||[])].map(p=>[p.id,p]));
 for(const {id,r} of a.actors){
  const remote=byId.get(id);
  if(!remote){r.root.visible=false;continue;}
  const st=remote.state;
  if(!st||!Number.isFinite(st.d))continue;
  if(a.escapeMode){r.escapeCaught=remote.escape?.caughtUntil>0;r.displayName=remote.name+(r.escapeCaught?' · 被困':'');}else r.displayName=remote.name+(remote.autopilot?' · AI代驾':remote.connected===false?' · 离线':'');
  r.d+=(st.d-r.d)*alpha;
  r.x+=(st.x-r.x)*alpha;
  r.v+=(st.v-r.v)*alpha;
  r.airY+=(st.y-r.airY)*alpha;
  r.down=0;
  // 保持队友模型可渲染，由摄像机和场景遮挡决定屏幕内的可见性。
  r.root.visible=!r.onlineAI||Math.abs(r.d-player.d)<=(mobile?180:260);
  if(!r.root.visible)continue;
  pose(r,dt,0,{boost:st.boost,quality:renderSettings.q});
  if(st.down)r.body.rotation.z=1.15;
 }
}
function stopOnline(){clearOnlineItems(onlineRace);document.body.classList.remove("online-race","online-combat","online-escape");rex.root.visible=false;$('onlineCombatHUD').hidden=true;$('resultKills').nextElementSibling.textContent='击倒对手';const back=onlineBack;onlineBack=false;onlineRace=null;rivals.forEach(r=>{r.root.visible=false;r.down=0;});if(!back)window.roadOnline?.leaveRace();}
function restoreOnlineSettings(){if(!onlineRestore)return;const s=onlineRestore;onlineRestore=null;$('raceType').value=s.mode;$('climateMode').value=s.weather;vehicleSelect.value=s.vehicle;applyVehicle();selectScene(s.map);syncModeDescription();$('resultRetry').hidden=false;$('resultReplay').hidden=false;$('resultMenu').textContent='返回主菜单';}
window.roadOnlineGame={returnToLobby(){if(!onlineRace?.result||!finished)return false;onlineBack=true;returnToMenu();return true;},canResume:()=>!running&&!onlineRace&&!careerActive&&!contextUnavailable&&!qaMode,start:startOnline,combat:onlineCombatEvent,world:onlineWorldEvent,correct(m){if(!onlineRace||m.race!==onlineRace.id||onlineRace.result)return;player.d=m.state.d;player.x=m.state.x;player.v=m.state.v;jumpY=m.state.y;jumpV=0;onlineRace.done=false;framePrevD=player.d;framePrevX=player.x;contactLatch.clear();pose(player,0);},result(room){if(!onlineRace||onlineRace.result||room.race!==onlineRace.id)return;onlineRace.result=true;clearOnlineItems(onlineRace);$('onlineCombatHUD').hidden=true;countdown=0;$("countdownHUD").hidden=true;finished=true;paused=false;player.v=0;clearControls();boostActive=false;const order=[...(room.resultPlayers||room.players),...(room.bots||[])].sort((a,b)=>(a.finishMs??Infinity)-(b.finishMs??Infinity)||(b.state.d||0)-(a.state.d||0)),mine=order.find(p=>p.id===onlineRace.self);$('resultTitle').textContent='好友比赛结束';$('resultReason').textContent=order.map((p,i)=>({p,i})).filter(({p,i})=>i<3||p.id===onlineRace.self).map(({p,i})=>(i+1)+'. '+p.name+' '+(p.finishMs===null?'未完赛':(p.finishMs/1000).toFixed(2)+'s')+(p.assisted?' [AI辅助]':'')).join(' · ');$('resultRankLabel').textContent='最终排名';$('resultRank').textContent=(order.indexOf(mine)+1)+' / '+order.length;$('resultDist').textContent=(Math.min(onlineRace.finishDistance,player.d)/1000).toFixed(2)+' km';$('resultTime').textContent=mine?.finishMs==null?'未完赛':(mine.finishMs/1000).toFixed(2)+' s';$('resultSpeed').textContent=Math.round(maxSpeed*3.6);$('resultKills').textContent=onlineRace.combat?String(mine?.combat?.hits??0):'—';$('resultReward').textContent='—';$('resultAchievements').textContent='';$('resultBest').textContent='';$('resultNote').textContent='好友联机 · 不计单机奖励 · '+(room.reason||'已完成服务器结算')+(mine?.assisted?' · AI辅助 '+Math.round(mine.assistSeconds||0)+'秒':'')+(onlineRace.itemMode?' · 拾取 '+(mine?.world?.pickups??0)+' · 接触 '+(mine?.world?.contacts??0):'');const round=room.series?.last?.find(p=>p.id===onlineRace.self);if(round)$('resultNote').textContent+=' · '+(round.assisted?'AI辅助不计分':round.rank===null?'未完赛 · 0分':'友谊赛 +'+round.points+' 分'+(round.awards.length?' · '+round.awards.join(' / '):''));if(onlineRace.escapeMode){rex.root.visible=false;$('resultTitle').textContent=room.escape?.outcome==='escaped'?'全员逃亡成功！':'绝境逃亡失败';$('resultReason').textContent=room.reason;$('resultRankLabel').textContent='团队逃生';$('resultRank').textContent=room.players.filter(p=>p.finishMs!=null).length+' / '+room.players.length;$('resultKills').textContent=String(mine?.escape?.rescues??0);$('resultNote').textContent='合作逃亡 · 全队救援 '+room.players.reduce((n,p)=>n+(p.escape?.rescues??0),0)+' 次 · 不计单机奖励';}resultDelay=.1;},abort(){if(onlineRace){onlineBack=true;returnToMenu();}}};

// Optional lab: no WebGPU request or module evaluation on the normal boot path.
let gpuLabController=null,gpuLabReport=null;
const labDialog=$('gpuLabDialog'),labRun=$('gpuLabRun');
$('gpuLabOpen').onclick=()=>{if(running||onlineRace||window.roadOnline?.room||gpuLabController||contextUnavailable)return;clearControls();labDialog.showModal();};
$('gpuLabClose').onclick=()=>{gpuLabController?.abort();labDialog.close();};
labDialog.addEventListener('close',()=>{gpuLabController?.abort();clearControls();last=performance.now();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)gpuLabController?.abort();});
labRun.onclick=async()=>{if(!labDialog.open||gpuLabController||running||onlineRace||window.roadOnline?.room)return;
 const controller=new AbortController();gpuLabController=controller;labRun.disabled=true;$('gpuLabExport').disabled=true;gpuLabReport=null;$('gpuLabResult').textContent='';$('gpuLabStatus').textContent='初始化独立实验…';
 try{const {runGraphicsLab}=await import('./gpu-lab.js');const report=await runGraphicsLab($('gpuLabProfile').value,{signal:controller.signal,reverse:$('gpuLabReverse').checked,onPhase:key=>{$('gpuLabStatus').textContent='测试 '+key+' …';}});
  if(controller.signal.aborted){$('gpuLabStatus').textContent='已停止';return;}
  gpuLabReport=report;const fmt=v=>v==null?'—':v.toFixed(2);
  $('gpuLabResult').textContent=report.order.map(k=>{const r=report[k];return k.toUpperCase()+' · '+r.status+(r.verified?' · 像素验证通过':'')+'\n提交 P50: '+fmt(r.submitMs?.p50)+' ms · 完成 P50/P95: '+fmt(r.completionMs?.p50)+' / '+fmt(r.completionMs?.p95)+' ms'+(r.reason?'\n'+r.reason:'');}).join('\n\n');
  $('gpuLabStatus').textContent='测试结束 · 正式游戏仍使用 WebGL';$('gpuLabExport').disabled=false;
 }catch(e){$('gpuLabStatus').textContent=controller.signal.aborted?'已停止':'实验失败，正式游戏不受影响';}
 finally{gpuLabController=null;labRun.disabled=false;}
};
$('gpuLabExport').onclick=()=>{if(!gpuLabReport)return;const url=URL.createObjectURL(new Blob([JSON.stringify(gpuLabReport,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='road-fury-gpu-lab.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
// Public opt-in renderer uses only the presentation adapter; QA remains loopback-only.
function renderPublicEngine(){
 if(!engineAccess||$('renderEngine').value!=='babylon')return false;
 const state=babylonRaceState(),eligible=publicEngineEligible({...state,paused,finished,hidden:document.hidden,career:!!careerActive,practice:!!practice,tainted:!!secretRun.tainted,outfit:save.outfit,camera:cameraMode});
 return engineAccess.tick(eligible,renderSettings.q,()=>publicRenderSource.captureThreeFrame(scene,camera,renderer.domElement,publicRenderContract.raceFrame(state),sun,hemi,babylonHero(),climate.visual));
}
let publicRenderSource=null,publicRenderContract=null;
function setupEngineAccess(){
 const select=$('renderEngine'),info=$('renderEngineInfo'),hud=$('renderEngineHUD');
 if(qaMode){select.disabled=true;info.textContent='本地 QA 使用独立实验入口';return;}
 const labels={three:'Three.js · 经典模式',standby:'Three.js · 仅滨海/雨林/雪山自由驾驶、摩托/鸭子/小马/幼龙、经典骑手及追尾视角启用 Babylon',loading:'正在准备 Babylon · 当前使用 Three.js',babylon:'Babylon.js · 次世代体验',fallback:'Babylon 暂不可用 · 已回退 Three.js；可重新选择重试'};
 engineAccess=createEngineAccess({open:async()=>{const [contract,source,adapter]=await Promise.all([import('./render-frame.js'),import('./babylon-source.js'),import('./babylon-lab.js')]);publicRenderSource=source;publicRenderContract=contract;const lab=await adapter.createBabylonLab(renderer.domElement);lab.setEvolution(true);return lab;},restore:()=>{renderer.domElement.style.visibility='';},status:state=>{if(info.dataset.state!==state){info.dataset.state=state;info.textContent=labels[state];hud.dataset.state=state;hud.textContent=state==='babylon'?'Babylon.js · 体验':state==='loading'?'Three.js · 新引擎准备中':state==='fallback'?'Three.js · 已回退':'Three.js · 经典';}hud.hidden=select.value!=='babylon';}});
 select.value=retained.renderEngine==='babylon'?'babylon':'three';engineAccess.setPreference(select.value);select.addEventListener('change',()=>{retain({renderEngine:select.value});engineAccess.setPreference(select.value);});window.roadRefreshChoices?.();
 addEventListener('pagehide',()=>engineAccess.stop());document.addEventListener('visibilitychange',()=>{if(document.hidden)engineAccess.stop();});
}
// Explicit local-only render lab. No simulation branch or persistence path.
function babylonRaceState(){return {d:player.d,x:player.x,v:player.v,jumpY,down:player.down||0,contacts:player.contacts||0,mount:player.mount.id,map:mode,raceType,running,online:!!onlineRace,nitro,steer:steerResponse,raceSeconds,slip:curveFeedback(player.d,player.v,roadSurface(mode,player.d,player.x).id,rain.visible).drift,jumpV,boost:boostActive,active:running&&!paused&&!finished&&!document.hidden&&countdown<=0,reduced:reducedSpeedMotion.matches};}
function babylonHero(){return {root:player.root,body:player.body,trail:Array.from({length:8},(_,i)=>{const d=Math.max(0,player.d-1.3-i*.72);return pos(d,player.x,.035).toArray();}),eligible:!player.down&&!player.crash&&cameraMode!=='rider'&&player.rider.visible&&player.rider.parent===player.body&&save.outfit==='classic'};}
function closeBabylonExperiment(){const old=babylonExperiment;babylonExperiment=null;old?.lab.dispose();return old?.lab.report()||null;}
function renderBabylonExperiment(){
 const exp=babylonExperiment;if(!exp)return false;
 const state=babylonRaceState();if(!exp.contract.labRace(state)){exp.lab.suspendPresentation();exp.lab.show(false);return false;}
 try{exp.lab.draw(exp.source.captureThreeFrame(scene,camera,renderer.domElement,exp.contract.raceFrame(state),sun,hemi,babylonHero(),climate.visual));exp.lab.show(true);return true;}
 catch(e){closeBabylonExperiment();const b=document.getElementById('babylonExperimentStatus');if(b)b.textContent='Babylon 实验回退：'+e.message;console.warn('Babylon experiment fallback',e);return false;}
}
async function openBabylonExperiment(){
 if(!qaMode||!['127.0.0.1','localhost','[::1]'].includes(location.hostname))throw Error('Loopback QA only');
 if(babylonExperiment)return babylonExperiment.lab.report();
 if(!babylonPending)babylonPending=(async()=>{
  const [contract,source,adapter]=await Promise.all([import('./render-frame.js'),import('./babylon-source.js'),import('./babylon-lab.js')]);
  if(!contract.labAllowed(location))throw Error('QA only');
  const lab=await adapter.createBabylonLab(renderer.domElement);babylonExperiment={lab,contract,source};return lab.report();
 })().finally(()=>babylonPending=null);
 return babylonPending;
}
async function babylonEvidence(){
 const exp=babylonExperiment;if(!exp||!qaStepping||!exp.contract.labRace(babylonRaceState()))throw Error('Fixed solo coastal sample required');
 const before=exp.contract.raceFrame(babylonRaceState());
 updateSky(camera,climate.visual,climate.clock);
 const packet=exp.source.captureThreeFrame(scene,camera,renderer.domElement,before,sun,hemi,babylonHero(),climate.visual);
 const measure=(draw,canvas)=>{let png='',times=[];for(let i=0;i<4;i++){const t=performance.now();draw();png=canvas.toDataURL('image/png');const ms=performance.now()-t;if(i)times.push(ms);}return {png,times};};
 renderer.setRenderTarget(null);const three=measure(()=>renderer.render(scene,camera),renderer.domElement);
 Object.assign(three,{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,pixels:[renderer.domElement.width,renderer.domElement.height]});
 await new Promise((resolve,reject)=>{const deadline=performance.now()+30000;function ready(){if(performance.now()>deadline)return reject(Error('Babylon shaders timed out'));try{exp.lab.draw(packet);if(exp.lab.ready()&&exp.lab.report().stats?.activeIndices>0)return resolve();requestAnimationFrame(ready);}catch(e){reject(e);}}ready();});
 const babylon=measure(()=>exp.lab.draw(packet),exp.lab.canvas);Object.assign(babylon,exp.lab.report().stats);
 const sample=document.createElement('canvas');sample.width=32;sample.height=18;const ctx=sample.getContext('2d',{willReadFrequently:true});ctx.drawImage(exp.lab.canvas,0,0,32,18);const data=ctx.getImageData(0,0,32,18).data,colors=new Set();for(let i=0;i<data.length;i+=4)colors.add((data[i]>>4)*256+(data[i+1]>>4)*16+(data[i+2]>>4));babylon.colors=colors.size;
 // Sky/road contrast samples: lower central lane versus upper sky. Excludes HUD.
 const pixel=(x,y)=>Array.from(data.subarray((y*32+x)*4,(y*32+x)*4+3));const skyPixel=pixel(16,1);babylon.roadContrast=[12,14,17,19].map(x=>Math.hypot(...pixel(x,15).map((v,i)=>v-skyPixel[i])));babylon.roadLuma=[12,14,17,19].map(x=>pixel(x,15).reduce((sum,v)=>sum+v,0)/3);
 return {state:before,after:exp.contract.raceFrame(babylonRaceState()),three,babylon,timing:'software render plus PNG readback; non-equivalent materials/effects',featureParity:false};
}
async function babylonPerfEvidence(policy='full'){
 const exp=babylonExperiment;if(!exp||!qaStepping||!exp.contract.labRace(babylonRaceState()))throw Error('Fixed solo sample required');
 const {summarizeSamples}=await import('./bridge-performance.js'),state=exp.contract.raceFrame(babylonRaceState());
 updateSky(camera,climate.visual,climate.clock);
 const capture=()=>exp.source.captureThreeFrame(scene,camera,renderer.domElement,state,sun,hemi,babylonHero(),climate.visual);
 const packet=capture(),canvas=exp.lab.canvas,sample=document.createElement('canvas');sample.width=packet.pixels[0];sample.height=packet.pixels[1];const ctx=sample.getContext('2d',{willReadFrequently:true});
 const read=()=>{ctx.drawImage(canvas,0,0);return ctx.getImageData(0,0,sample.width,sample.height).data;};
 const compare=(a,b)=>{let sum=0,changed=0,max=0;for(let i=0;i<a.length;i+=4){let d=0;for(let k=0;k<3;k++){const v=Math.abs(a[i+k]-b[i+k]);sum+=v;d=Math.max(d,v);max=Math.max(max,v);}if(d>3)changed++;}return {meanAbs:sum/(a.length*.75),fractionOver3:changed/(a.length/4),max};};
 const runs=[];let original=null;
 try{for(const enabled of [false,true,false]){
  exp.lab.setOptimization(enabled,policy);
  await new Promise((resolve,reject)=>{const deadline=performance.now()+30000;function ready(){try{exp.lab.draw(packet);if(exp.lab.ready())return resolve();if(performance.now()>deadline)return reject(Error('Perf shader timeout'));requestAnimationFrame(ready);}catch(e){reject(e);}}ready();});
  const captureMs=[],submitMs=[],readbackMs=[],totalMs=[];let pixels=null,stats=null;
  for(let i=0;i<10;i++){const t0=performance.now(),p=capture(),t1=performance.now();stats=exp.lab.draw(p);const t2=performance.now();pixels=read();const t3=performance.now();if(i>=2){captureMs.push(t1-t0);submitMs.push(t2-t1);readbackMs.push(t3-t2);totalMs.push(t3-t0);}}
  if(!original)original=pixels.slice();
  runs.push({enabled,stats,delta:compare(original,pixels),capture:summarizeSamples(captureMs),submit:summarizeSamples(submitMs),readback:summarizeSamples(readbackMs),total:summarizeSamples(totalMs),png:canvas.toDataURL('image/png')});
 }return {state,after:exp.contract.raceFrame(babylonRaceState()),runs,policy,method:'fixed state SwiftShader; CPU capture, synchronous draw submission and canvas readback wall time; not GPU timer/FPS'};
 }finally{exp.lab.setOptimization(false);}
}
if(qaMode&&['127.0.0.1','localhost','[::1]'].includes(location.hostname)){
 Object.assign(window.roadQA,{babylonOpen:openBabylonExperiment,babylonClose:closeBabylonExperiment,babylonEvidence,babylonState:babylonRaceState,babylonReport:()=>babylonExperiment?.lab.report()||null,babylonDraw:()=>renderBabylonExperiment(),babylonOptimize:on=>{if(!babylonExperiment)throw Error('Open lab first');return babylonExperiment.lab.setOptimization(on);},babylonPerfEvidence,babylonMotion:tier=>{if(!babylonExperiment)throw Error('Open lab first');return babylonExperiment.lab.setMotion(tier);},babylonLight:tier=>{if(!babylonExperiment)throw Error('Open lab first');return babylonExperiment.lab.setLighting(tier);},babylonWorld:on=>{if(!babylonExperiment)throw Error('Open lab first');return babylonExperiment.lab.setWorld(on);},babylonNative:tier=>{if(!babylonExperiment)throw Error('Open lab first');return babylonExperiment.lab.setNative(tier);},babylonEvolution:on=>{if(!babylonExperiment||!qaStepping)throw Error('Fixed QA frame required');return babylonExperiment.lab.setEvolution(on);},babylonStudio:(id,tier,angle,t)=>{if(!babylonExperiment||!qaStepping)throw Error('Fixed QA frame required');return babylonExperiment.lab.preview(id,tier,angle,t);}});
 addEventListener('pagehide',closeBabylonExperiment);
 // Standalone local preview only; never equip, purchase or change save.
 if(new URLSearchParams(location.search).get('garageNative')==='1')import('./native-garage-ui.js').then(({installNativeGarage})=>installNativeGarage({profiles:mountProfiles,host:$('garagePreviewTip').parentElement,selected:()=>inspectedMount||vehicleSelect.value,canOpen:()=>!running&&$('wardrobe').open,preview:async(id,tier,angle)=>{const owned=!babylonExperiment;try{await openBabylonExperiment();return await babylonExperiment.lab.preview(id,tier,angle,0);}finally{if(owned)closeBabylonExperiment();}}})).catch(e=>console.warn('Native garage preview unavailable',e));
 if(new URLSearchParams(location.search).get('babylon')==='1'){
  const b=document.createElement('button');b.id='babylonExperimentStatus';b.type='button';
  Object.assign(b.style,{position:'absolute',top:'8px',left:'50%',transform:'translateX(-50%)',zIndex:'8',fontSize:'11px',padding:'6px',maxWidth:'60%'});
  b.textContent='BABYLON LAB · 点击启用 / 滨海 / 雨林 / 雪山自由驾驶 · 摩托/鸭子/小马/幼龙';
  b.onclick=async()=>{if(babylonExperiment){closeBabylonExperiment();b.textContent='THREE.JS · 点击启用 Babylon';return;}b.disabled=true;try{await openBabylonExperiment();if(new URLSearchParams(location.search).get('native')==='1')babylonExperiment.lab.setNative('high');if(new URLSearchParams(location.search).get('world')==='1')babylonExperiment.lab.setWorld(true);if(new URLSearchParams(location.search).get('light')==='1')babylonExperiment.lab.setLighting(renderSettings.q==='high'?'high':renderSettings.q==='low'?'low':'mid');if(new URLSearchParams(location.search).get('motion')==='1')babylonExperiment.lab.setMotion(renderSettings.q==='high'?'high':renderSettings.q==='low'?'low':'mid');if(new URLSearchParams(location.search).get('perf')==='1')babylonExperiment.lab.setOptimization(true);b.textContent='BABYLON LAB · 滨海 / 雨林 / 雪山自由驾驶 / 点击回退';}catch(e){b.textContent='实验未启动：'+e.message;}finally{b.disabled=false;}};
  document.body.append(b);
 }
}

setupEngineAccess();pose(player,0);camera.position.copy(pos(-7,0,3.7));$('loading').textContent='3D 引擎已就绪';$('start').disabled=false;$('quickStart').disabled=false;$('careerOpen').disabled=false;$('gpuLabOpen').disabled=false;window.roadEngineReady=true;garage();performance.mark('road-engine-ready');$('engineRecovery').hidden=true;requestAnimationFrame(loop);
