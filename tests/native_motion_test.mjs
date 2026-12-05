import assert from 'node:assert/strict';
import {motionProfile,wakeRows,jetRows,jointMotion,MOTION_TIERS} from '../src/native-motion-data.js';
import {sculpt} from '../src/native-sculpt.js';
const matrix=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],trail=Array.from({length:8},(_,i)=>[0,0,i*.72]);let n=0;
for(const tier of Object.keys(MOTION_TIERS))for(const mount of ['sport','duck'])for(const v of [-25,0,15,45,85,110])for(const slip of [-1.25,0,1.25])for(const jumpY of [0,.5,3])for(const boost of [false,true])for(const reduced of [false,true])for(const active of [false,true]){
 const state=Object.freeze({mount,v,slip,jumpY,jumpV:12,boost,reduced,active,down:0,online:false,steer:.7,d:250}),p=motionProfile(state,tier,{wet:.5}),wake=wakeRows(state,p,trail),jet=jetRows(state,p,matrix);
 assert(wake.length===p.smokeCount&&jet.length===p.flameCount);
 assert(wake.length<=MOTION_TIERS[tier].smoke&&jet.length<=MOTION_TIERS[tier].flame&&p.fovDelta<=.021);
 assert([...wake,...jet].every(r=>[...r.position,...r.scale].every(Number.isFinite)));
 if(!active||reduced||v<=0)assert.equal(wake.length+jet.length+p.fovDelta,0);
 if(jumpY>.15)assert.equal(wake.length,0);if(!boost)assert.equal(jet.length,0);
 assert.deepEqual(wake,wakeRows(state,p,trail));assert.deepEqual(jet,jetRows(state,p,matrix));n++;
}
for(const mount of ['sport','duck','dragon'])for(const tier of Object.keys(MOTION_TIERS)){
 const a=sculpt(mount,tier),state=Object.freeze({active:true,down:0,online:false,v:70,slip:1,jumpY:2,jumpV:12,boost:true,reduced:false,d:250}),p=motionProfile(state,tier);
 for(const node of a.nodes){const j=jointMotion(node,state,p);if(j){assert(!/rider-root|arm|elbow|glove|wheel|axle/.test(node.name));assert(Math.abs(j.angle)<=.25);assert.equal(Math.hypot(...j.axis),1);}}
 for(const state2 of [{...state,down:1},{...state,online:true},{...state,reduced:true}]){const q=motionProfile(state2,tier);assert.equal(q.smokeCount+q.flameCount+q.fovDelta,0);for(const node of a.nodes)assert.equal(jointMotion(node,state2,q),null);}
}
console.log('PASS '+n+' deterministic native motion profiles, bounded wake/jet, low motion, pose contact and isolation');
