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


# ONLINE II: conservative disconnected-seat pace, not full client physics.
ASSIST_SPEED = 42.0
ASSIST_MAX_STEP = .5
ASSIST_LANE = 5.7

def assist_motion(state, elapsed, finish, lane):
    """Return new state, simulated seconds, and optional finish crossing offset."""
    dt=max(0.0,min(ASSIST_MAX_STEP,elapsed))
    d=max(0.0,min(finish,state['d']))
    if dt<=0 or d>=finish:
        return dict(state),0.0,None
    v=max(0.0,min(120.0,state['v']))
    rate=6.0 if v<ASSIST_SPEED else 10.0
    direction=1 if v<ASSIST_SPEED else -1
    ramp=min(dt,abs(ASSIST_SPEED-v)/rate)
    end_v=v+direction*rate*ramp
    distance=(v+end_v)*.5*ramp+end_v*(dt-ramp)
    crossing=None
    if d+distance>=finish:
        lo,hi=0.0,dt
        for _ in range(24):
            mid=(lo+hi)*.5
            a=min(mid,ramp)
            moved=v*a+direction*rate*a*a*.5+end_v*(mid-a)
            if d+moved>=finish: hi=mid
            else: lo=mid
        crossing=hi
    used=dt if crossing is None else crossing
    x=state['x']
    x+=max(-2.0*used,min(2.0*used,lane-x))
    result={**state,'d':min(finish,d+distance),'x':x,
            'v':0.0 if crossing is not None else end_v,
            'y':0.0,'down':False,'boost':False}
    return result,used,crossing
