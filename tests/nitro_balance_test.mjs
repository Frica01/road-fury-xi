import assert from 'node:assert/strict';
import {nitroStep,MIN_BOOST_NITRO} from '../src/online-race.js';
assert.equal(nitroStep(100,1,true),84);
assert.equal(nitroStep(0,1,false),8);
assert.equal(nitroStep(20,1,true,true),20);
assert.equal(nitroStep(100,20,true),0);
assert.equal(nitroStep(0,20,false),100);
assert.equal(MIN_BOOST_NITRO,10);
console.log('PASS nitro balance, free boost, clamp and threshold');
