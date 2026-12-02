import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';
import { crossingAhead, gapUnsafe } from '../src/crossings.js';
import { LAP_LENGTH, MIN_BOOST_NITRO, lapDistance, lapProgress, loopSample, obstacleLane } from '../src/online-race.js';
import { roadCenter } from '../src/roadshape.js';
import { elevation, terrainProfile } from '../src/terrain.js';

const maps = ['road','desert','tibet','india','cyber','heaven','lava','alien','candy','ocean','jungle'];

test('two and three laps preserve 6000m per lap and advance at exact boundaries', () => {
  assert.equal(LAP_LENGTH, 6000);
  assert.deepEqual(lapProgress(5999, 3), { current: 1, distance: 5999 });
  assert.deepEqual(lapProgress(6000, 3), { current: 2, distance: 0 });
  assert.deepEqual(lapProgress(12000, 3), { current: 3, distance: 0 });
  assert.deepEqual(lapProgress(12000, 2), { current: 2, distance: 6000 });
  assert.deepEqual(lapProgress(18000, 3), { current: 3, distance: 6000 });
});

test('all online routes repeat their geometry with no displacement or slope jump at the lap line', () => {
  const epsilon = .05;
  for (const map of maps) {
    for (const input of [d => roadCenter(d, map), d => elevation(d, terrainProfile(map))]) {
      const at = d => loopSample(d, input);
      for (const line of [6000, 12000]) {
        assert.equal(at(line), at(0), map);
        const before = (at(line) - at(line-epsilon))/epsilon;
        const after = (at(line+epsilon) - at(line))/epsilon;
        assert.ok(Math.abs(before-after) < .02, `${map} at ${line}`);
      }
      assert.equal(at(6410), at(410), map);
    }
  }
});

test('hazards repeat per lap, leave other lanes open and avoid existing bridge gaps', () => {
  let count = 0;
  for (let start = 0; start < LAP_LENGTH; start += 10) {
    const lane = obstacleLane(start, 3);
    assert.equal(obstacleLane(start+6000, 3), lane);
    assert.equal(obstacleLane(start+12000, 3), lane);
    assert.equal(obstacleLane(start+12000, 2), undefined);
    if (lane === undefined) continue;
    count++;
    const distance = lapDistance(start)+5;
    for (const map of maps) {
      assert.ok(!gapUnsafe(map, distance, lane, 35), map);
      const upcoming = crossingAhead(map, distance);
      assert.ok(!upcoming || upcoming.distance > 55, map);
    }
  }
  assert.equal(count, 9);
});

test('holding boost below 10% disables it until released, for keyboard and gamepad', () => {
  const source = readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  const start = source.indexOf('boostHeld=');
  const term = 'boostActive=boost;';
  const code = source.slice(start, source.indexOf(term, start)+term.length);
  const context = createContext({ MIN_BOOST_NITRO, keys:{}, padInput:{}, throttle:1,
    nitro:10, boostBlocked:false, boostActive:false, player:{down:false,v:30} });
  const run = (nitro, shift, pad) => {
    Object.assign(context, { nitro, keys:{shift}, padInput:{boost:pad} });
    runInContext(`{const ${code}}`, context);
    return context.boostActive;
  };
  assert.equal(run(10, true, false), true);
  assert.equal(run(9.99, true, false), false);
  assert.equal(run(12, true, false), false);
  assert.equal(run(12, false, false), false);
  assert.equal(run(12, false, true), true);
});
