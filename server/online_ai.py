"""Server-owned arcade pace cars. Analytic clock-driven trajectories, not rigid-body physics.

The outer main-road lanes clear the fixed online barriers and centre bridge gaps.
No per-client RNG, no client control, no drafting/collision/attacks in this release.
"""
from dataclasses import dataclass
import math
import random

TARGETS = (0, 8, 12, 21)
RAMP = 5.0
OUTFITS = ('ember', 'silver', 'azure', 'frost', 'dune', 'night', 'classic', 'panda', 'iron', 'wukong', 'moon')

@dataclass(frozen=True)
class Bot:
    id: str
    name: str
    outfit: str
    lane: float
    delay: float
    speed: float
    phase: float
    grid: float

    def motion(self, elapsed):
        t = max(0.0, elapsed - self.delay)
        if t < RAMP:
            return self.grid + self.speed * t*t/(2*RAMP), self.speed*t/RAMP
        u = t - RAMP
        omega = 0.17
        # Smoothly introduce variation with zero change to speed at ramp end.
        delta = 2.0 * (math.sin(omega*u+self.phase)-math.sin(self.phase))
        d = self.grid + self.speed*(RAMP/2+u) + 2.0/omega*(math.cos(self.phase)-math.cos(omega*u+self.phase)) - 2.0*math.sin(self.phase)*u
        return d, self.speed+delta

    def snapshot(self, elapsed, finish):
        d, v = self.motion(elapsed)
        done = d >= finish
        finish_ms = None
        if done:
            lo, hi = 0.0, elapsed
            for _ in range(24):
                mid = (lo+hi)/2
                if self.motion(mid)[0] >= finish: hi = mid
                else: lo = mid
            finish_ms = round(hi*1000)
        return {'id':self.id,'name':self.name,'outfit':self.outfit,'ready':True,'ai':True,'lane':self.lane,
                'state':{'d':min(d,finish),'x':self.lane,'v':0 if done else v,'y':0,'down':False,'boost':False,'seq':max(0,int(elapsed*10))},'finishMs':finish_ms}


def create_bots(target, humans, race):
    rng = random.Random(race)
    return [Bot(f'ai-{i+1}',f'AI {i+1:02d}',OUTFITS[i%len(OUTFITS)],
                (-1 if i%2==0 else 1)*(5.5 + rng.uniform(0,.55)),
                rng.uniform(.1,.9),rng.uniform(53,72),rng.uniform(0,math.tau),-8*(1+i//2))
            for i in range(max(0,target-humans))]
