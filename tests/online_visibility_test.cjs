const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { test } = require('node:test');
const { createContext, runInContext } = require('node:vm');

const game = readFileSync(resolve(__dirname, '../src/game.js'), 'utf8');
const onlineFrame = game.slice(game.indexOf('function onlineFrame('), game.indexOf('function stopOnline('));
const mapFrame = game.slice(game.indexOf('if(manual||now-lastMap>=renderSettings.mapInterval)'), game.indexOf('cage.visible=trap>0&&running&&!finished;'));
const mapHelperStart = game.indexOf('function drawMapRider(');
const mapHelpers = mapHelperStart < 0 ? '' : game.slice(mapHelperStart, game.indexOf('function onlineFrame('));

function setup(mobile) {
  const markers = [], zones=[];
  const poseCalls = [];
  const rider = { d: 400, x: 0, v: 0, airY: 0, root: { visible: true }, body: { rotation: { z: 0 } } };
  const remote = { id: 'guest', state: { d: 400, x: 1.6, v: 30, y: 0, boost: false, down: false } };
  const room = { race: 'race-1', players: [remote] };
  const player = { d: 400, x: 0, v: 30 };
  const painter = {
    clearRect() {}, fillRect(x,y,w,h){zones.push({x,y,w,h,color:this.fillStyle});}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, fill() {},
    arc(x, y, radius) { markers.push({ x, y, radius, color: this.fillStyle }); },
  };
  const context = createContext({
    onlineRace: { id: room.race, startAt: 1, lastSend: 0, seq: 0, actors: [{ id: remote.id, r: rider }] },
    window: { roadOnline: { room, serverNow: () => 0, send() {} } },
    mobile, player, renderSettings: { q: 'low' }, pose: (target) => poseCalls.push(target.d),
    manual: true, now: 0, lastMap: 0, center: () => 0, branchAt: () => null, nextBranch: () => null,
    landmarkAt: () => null, landmarkAhead: () => null, crossingAhead: () => null, roadSurface: () => ({ id: 'main', label: 'road' }),
    raceTerrain: { id: 'road' }, mode: 'road', rules: { rivals: false }, rivals: [], event:null,worldRide:null,
    $: (id) => id === 'map' ? { getContext: () => painter } : {classList:{toggle(){}},textContent:''},
  });
  runInContext(`${mapHelpers}\n${onlineFrame}`, context);
  return {
    rider, room, remote, markers, zones, painter, poseCalls, player, context,
    step: () => runInContext('onlineFrame(0, 1 / 12)', context),
    drawMap: () => runInContext(mapFrame, context),
  };
}

test('connected riders stay visible as snapshots cross the mobile and desktop distance thresholds', () => {
  for (const { mobile, boundary } of [{ mobile: true, boundary: 90 }, { mobile: false, boundary: 160 }]) {
    const { rider, remote, player, poseCalls, step } = setup(mobile);
    const snapshots = [player.d + boundary - 1, player.d + boundary + 1, player.d + boundary - 1];
    for (const distance of snapshots) {
      remote.state.d = distance;
      step();
      assert.equal(rider.root.visible, true, `${mobile ? 'mobile' : 'desktop'} at ${distance - player.d}m`);
    }
    assert.deepEqual(poseCalls, snapshots);
  }
});

test('a teammate outside the minimap stays visible at the corresponding edge', () => {
  const game = setup(true);
  for (const { distance, expectedY } of [{ distance: 900, expectedY: 5 }, { distance: 0, expectedY: 145 }]) {
    game.rider.d = distance;
    game.markers.length = 0;
    game.drawMap();
    assert.deepEqual(game.markers.map(({ y }) => y), [75, expectedY]);
  }
});

test('the online minimap distinguishes the local gold dot from red opponents', () => {
  const game = setup(true);
  game.rider.d = 440;
  game.rider.labelColor = '#fff';
  game.drawMap();
  assert.deepEqual(game.markers, [
    { x: 75, y: 75, radius: 5, color: '#ffb53c' },
    { x: 75, y: 65, radius: 4, color: '#ff4040' },
  ]);
});

test('an absent teammate is removed from the map and a returning valid snapshot restores the model', () => {
  const game = setup(false);
  game.room.players = [];
  game.step();
  game.drawMap();
  assert.equal(game.rider.root.visible, false);
  assert.equal(game.markers.length, 1);
  game.room.players = [game.remote];
  game.remote.state.d = 420;
  game.step();
  assert.equal(game.rider.root.visible, true);
});

test('a missing snapshot does not discard the last valid position of a connected teammate', () => {
  const game = setup(false);
  game.remote.state.d = 440;
  game.step();
  game.remote.state = null;
  game.step();
  assert.equal(game.rider.root.visible, true);
  assert.equal(game.rider.d, 440);
});


test('server bot snapshot uses existing rider pose, distinct marker and far-distance culling', () => {
  const g=setup(true);g.room.players=[];g.room.bots=[g.remote];g.rider.onlineAI=true;g.remote.state.d=440;g.step();g.drawMap();assert.equal(g.rider.root.visible,true);assert.equal(g.markers[1].color,'#78b5d3');g.remote.state.d=900;g.step();assert.equal(g.rider.root.visible,false);g.remote.state.d=400;g.step();assert.equal(g.rider.root.visible,true);
});

test('minimap marks gap center and outer bypasses and clips unseen zones',()=>{const g=setup(true);g.context.crossingAhead=()=>({start:440,end:450,half:3.4,distance:40});g.drawMap();assert.equal(g.zones.length,3);assert.equal(g.zones[0].color,'#ff786a');assert(g.zones[1].x<g.zones[0].x&&g.zones[2].x>g.zones[0].x);assert(g.zones.slice(1).every(z=>z.color==='#8de4b7'));assert.equal(g.context.drawMapZone(g.painter,1000,1010,0,3,'red',0),false);assert.equal(g.context.drawMapZone(g.painter,690,730,0,3,'red',0),true);assert.equal(g.zones.at(-1).y,0);});
test('local event and unused station visible only in solo; online markers unchanged',()=>{const g=setup(false);g.context.event={d:450,x:3.5,half:3,passed:false};g.context.worldRide={stations:[{id:'a',start:470,end:490,x:-3,half:1.5,color:0x39e2ff}],used:new Set()};g.drawMap();assert.equal(g.zones.length,0);g.context.onlineRace=null;g.drawMap();assert.deepEqual(g.zones.map(z=>z.color),['#ff786a','#39e2ff']);g.zones.length=0;g.context.event.passed=true;g.context.worldRide.used.add('a');g.drawMap();assert.equal(g.zones.length,0);});
