import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';
import { branchAt, roadBounds } from '../src/routes.js';
import { lateralLift, roadCenter } from '../src/roadshape.js';
import { elevation, terrainProfile } from '../src/terrain.js';
import { lapDistance, loopSample, obstacleLane } from '../src/online-race.js';

const THREE = await import(process.env.ROAD_FURY_THREE_MODULE ?? 'three');
const source = readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
const section = (start, end) => source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start) + start.length));

function buildBridge(onlineRace = null) {
  const raceTerrain = terrainProfile('road');
  const sample = (d, input) => onlineRace ? loopSample(d, input) : input(d);
  const center = (d) => sample(d, (n) => roadCenter(n, raceTerrain.id));
  const height = (d, x = 0) => sample(d, (n) => elevation(n, raceTerrain) + lateralLift(raceTerrain.id, n, x));
  const pos = (d, x = 0, offset = 0) => new THREE.Vector3(center(d) + x, height(d, x) + offset, -d);
  const material = new THREE.MeshBasicMaterial();
  const world = new THREE.Group();
  const chunks = new Map();
  const impacts = [];
  const player = { d: 0, x: 0, down: false };
  const noop = () => {};
  const context = createContext({
    THREE, raceTerrain, center, height, pos, player, chunks, world, branchAt, performance, onlineRace,
    slope: (d) => (center(d+1)-center(d-1))/2, mm: () => material, obstacleLane,
    trackDistance: (d) => onlineRace ? lapDistance(d) : d,
    roadBounds, perfStats: { chunkMs: 0, chunkBuilds: 0 }, mode: 'road', STEP: 10,
    extraMaps: {}, roadMat: material, grass: material, sand: material, water: material,
    line: material, rail: material, yellow: material, strip: () => ({ position: {} }),
    crossingAt: () => null, seeded: () => 0, jumpY: 0, contactLatch: new Set(),
    tree: noop, addBranchChunk: noop, addLandmarkChunk: noop, finishMark: noop, addSceneryChunk: noop, batchStatic: noop,
    staticContact: (mesh) => impacts.push(mesh) > 0,
  });
  const mesh = section('function mesh(', '\n');
  const sweep = section('function sweptContact(', '\n');
  const chunk = section(source.includes('function addCoastalBridge(') ? 'function addCoastalBridge(' : 'function createChunk(', 'function build(');
  const collisions = section('const chunkCollisionCache=', 'function blockDistance(');
  runInContext(`${mesh}\n${sweep}\n${chunk}\n${collisions}`, context);
  if (!onlineRace) runInContext('for(let d=3110;d<3500;d+=10)createChunk(d);', context);
  return { center, chunks, context, player, impacts };
}

test('riders can drive through every bridge span at normal road positions', () => {
  const { context, player, impacts } = buildBridge();
  for (const lane of [0, -3, 3, -6, 6]) {
    player.x = lane;
    for (let d = 3112; d <= 3500; d += 2) {
      player.d = d;
      runInContext('roadsideContact(player.d-2,player.x,1/60)', context);
      const hit = impacts[0];
      assert.equal(impacts.length, 0, `unexpected ${hit?.geometry.type} collision at ${d} m in lane ${lane}`
        + (hit ? ` (${JSON.stringify(hit.geometry.parameters)})` : ''));
    }
  }
});

test('the added obstacles collide only in their own lane on later laps', () => {
  const { context, impacts, player } = buildBridge({ laps: 3 });
  for (const start of [320, 6320, 12320]) {
    runInContext(`createChunk(${start});`, context);
    player.d = start+6;
    player.x = 3.5;
    impacts.length = 0;
    runInContext('roadsideContact(player.d-2,player.x,1/60)', context);
    assert.equal(impacts.length, 0, `the bypass remains clear at ${start}`);
    player.x = -3.5;
    runInContext('roadsideContact(player.d-2,player.x,1/60)', context);
    assert.equal(impacts.length, 1, `the obstacle can be hit at ${start}`);
  }
});

test('decorative bridge cables stay outside the width of the roadway for every support', () => {
  const { center, chunks } = buildBridge();
  let cables = 0;
  for (const group of chunks.values()) {
    for (const object of group.children) {
      if (object.geometry.type !== 'CylinderGeometry' || object.geometry.parameters.height < 19) continue;
      cables++;
      for (const t of [0, .25, .5, .75, 1]) {
        const point = object.localToWorld(new THREE.Vector3(0, object.geometry.parameters.height * (t - .5), 0));
        const d = -point.z;
        const x = point.x - center(d);
        const { min, max } = roadBounds('road', d);
        assert.ok(x < min - .1 || x > max + .1, `cable at ${d.toFixed(1)} m enters the roadway`);
      }
    }
  }
  assert.equal(cables, 14, 'all seven pairs of bridge cables should still be present');
});
