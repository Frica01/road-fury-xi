import assert from 'node:assert/strict';
import {nearPass,speedIntensity} from '../src/drive-feel.js';
let n=0;function check(label,fn){fn();n++;console.log('PASS',label)}
const standard={halfD:2.8,halfX:1.45,speed:60,closing:30,grounded:true,hit:false};
const step=(s,a,b,c=1.9,e=c,extra={})=>nearPass(s,{...standard,a,b,c,e,...extra});
function pass(c=1.9,extra={}){const s={};step(s,-4,-2,c,c,extra);step(s,-2,1,c,c,extra);return step(s,1,3,c,c,extra)}
check('progressive speed FX bounded',()=>{assert.equal(speedIntensity(0),0);assert.equal(speedIntensity(80),1);assert.equal(speedIntensity(180),1);assert(speedIntensity(50)>0&&speedIntensity(50)<1)});
check('high-speed close pass grants on exit',()=>assert(pass()));
check('both sides work',()=>assert(pass(-1.9)));
check('too far no reward',()=>assert(!pass(3.2)));
check('too close no reward',()=>assert(!pass(1.5)));
check('slow pass no reward',()=>assert(!pass(1.9,{speed:30})));
check('low relative speed no reward',()=>assert(!pass(1.9,{closing:2})));
check('airborne no reward',()=>assert(!pass(1.9,{grounded:false})));
check('contact anywhere in zone disqualifies',()=>{const s={};step(s,-4,-2);step(s,-2,1,1.9,1.9,{hit:true});assert(!step(s,1,3))});
check('swept lateral crossover disqualifies',()=>{const s={};step(s,-4,-2);step(s,-2,1,1.9,-1.9);assert(!step(s,1,3,-1.9))});
check('must enter from behind',()=>assert(!step({},1,3)));
check('one reward per pass state',()=>{const s={};assert(step(s,-4,4));assert(!step(s,-4,4))});
check('reverse in contact zone disqualifies',()=>{const s={};step(s,-4,-2);step(s,-2,-2.5);assert(!step(s,-2.5,4))});
console.log(`${n}/${n} drive feel checks passed`);
