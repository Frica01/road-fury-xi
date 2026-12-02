import assert from 'node:assert/strict';
import {nearPass,speedIntensity,speedFeedback} from '../src/drive-feel.js';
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
const neutral={rush:0,pulse:0,boost:false};
const fx=(previous,dt,extra={})=>speedFeedback(previous,dt,{active:true,boost:true,speed:80,...extra});
check('boost ignition pulse is bounded and decays without retrigger',()=>{const a=fx(neutral,1/60),b=fx(a,1/60);assert(a.pulse>0&&a.pulse<=1);assert(b.pulse<a.pulse);assert(b.rush>a.rush);assert(b.fov<=15.6);assert(b.strength<=1);});
check('boost envelope is frame-rate independent',()=>{let a=neutral,b=neutral;for(let i=0;i<30;i++)a=fx(a,1/30);for(let i=0;i<60;i++)b=fx(b,1/60);assert(Math.abs(a.rush-b.rush)<1e-9);assert(Math.abs(a.pulse-b.pulse)<1e-9);});
check('release decays; new press triggers again',()=>{const a=fx(neutral,.1),b=fx(a,.1,{boost:false}),c=fx(b,.1);assert(b.rush<a.rush&&b.pulse<a.pulse);assert(c.pulse>b.pulse);});
check('reduced motion suppresses speed lines and camera widening',()=>{const a=fx(neutral,.1,{reduced:true});assert.equal(a.strength,0);assert.equal(a.fov,0);assert(a.rush>0);});
check('pause clears acceleration feedback',()=>{const a=fx(neutral,.1),b=fx(a,.1,{active:false});assert.deepEqual(b,{rush:0,pulse:0,boost:false,strength:0,fov:0});});
check('cruising speed contributes feedback',()=>{const a=fx(neutral,.1,{boost:false,speed:80});assert.equal(a.strength,.32);assert.equal(a.fov,6.5);assert.equal(a.pulse,0);});
console.log(`${n}/${n} drive feel checks passed`);
