import assert from 'node:assert/strict';
import {lightingGrade,environmentFaces,reflectedRoughness,LIGHT_TIERS} from '../src/native-light-data.js';
let n=0;
for(const map of ['road','jungle','tibet'])for(const tier of Object.keys(LIGHT_TIERS))for(const phase of ['day','night','dawn','dusk','storm','fog','clearing'])for(const wet of [0,.5,1])for(const precip of [0,.5,1]){
 const weather=Object.freeze({phase,wet,precip,night:phase==='night'?1:0}),g=lightingGrade(map,weather,tier);
 assert(g.environment>=0&&g.environment<=.52&&g.fogScale>=1&&g.fogScale<=1.04);
 assert(!['fog','storm'].includes(phase)||g.fogScale===1);
 assert(g.shadow<=512&&g.cas<=56&&g.cube<=32);
 if(tier==='low')assert.equal(g.shadow+g.cas+g.cube+g.environment,0);
 assert(reflectedRoughness(.86,wet,true)>=.42);
 assert.equal(reflectedRoughness(.86,wet,false),.86);
 n++;
}
for(const size of [16,32]){
 const faces=environmentFaces(size);assert.equal(faces.length,6);assert.deepEqual(faces,environmentFaces(size));
 for(const face of faces){assert.equal(face.length,size*size*4);assert(face.every((x,i)=>i%4!==3||x===255));}
 assert.notDeepEqual(faces[2],faces[3]);
}
console.log('PASS '+n+' native lighting budgets, weather, roughness and deterministic reflection faces');
