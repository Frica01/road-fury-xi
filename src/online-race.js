export const LAP_LENGTH = 6000;
export const MIN_BOOST_NITRO = 10;

export function lapDistance(distance) {
  return distance < 0 ? distance : distance % LAP_LENGTH;
}

// 在每圈最后 120 米平滑接回起点的地形和方向。
export function loopSample(distance, sample) {
  const local = lapDistance(distance);
  const blendLength = 120;
  const untilLap = LAP_LENGTH - local;
  if (untilLap >= blendLength) return sample(local);
  const t = 1 - untilLap / blendLength;
  const weight = t ** 3 * (10 - 15 * t + 6 * t * t);
  return sample(local) * (1 - weight) + sample(local - LAP_LENGTH) * weight;
}

export function lapProgress(distance, laps) {
  const current = Math.min(laps, 1 + Math.floor(distance / LAP_LENGTH));
  return { current, distance: Math.min(LAP_LENGTH, distance - (current - 1) * LAP_LENGTH) };
}

const obstacles = new Map([
  [320, -3.5], [650, 3.5], [1240, -3.5], [2140, 0], [2520, 3.5],
  [3610, -3.5], [4200, 0], [4930, 3.5], [5540, -3.5],
]);

export function obstacleLane(chunkStart, laps) {
  if (chunkStart < 0 || chunkStart >= laps * LAP_LENGTH) return undefined;
  return obstacles.get(lapDistance(chunkStart));
}

// Shared by solo and network races; server pickup grants remain unchanged.
export function nitroStep(value,dt,boost,freeBoost=false){
  return Math.max(0,Math.min(100,value+(freeBoost?0:boost?-16:8)*dt));
}
