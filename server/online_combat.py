"""Server-owned attack timing and penalties over client-reported positions.
Not authoritative vehicle physics; AI remains a non-combat pace car.
"""
from dataclasses import dataclass

WEAPONS = {1: (.45, 1.10, 2.8, .68), 2: (.55, 1.40, 3.5, .76)}
MODES = ('pure', 'combat', 'item')
FRESH = .40
SLOW = 1.15

@dataclass
class Strike:
    target: str
    side: int
    weapon: int
    at: float
    due: float


def reset(peer):
    peer.strike = None
    peer.attack_at = 0
    peer.slow_until = 0
    peer.slow_from = 0
    peer.speed_cap = 120
    peer.hits = 0
    peer.received = 0


def live(p, t):
    return (p.finished is None and p.state.get('seq', 0) > 0
            and 0 <= t - p.sent_at <= FRESH and not p.state.get('down'))


def reach(a, b, side, weapon, *, warning=False):
    dx = b.state['x'] - a.state['x']
    dd = b.state['d'] - a.state['d']
    dy = b.state['y'] - a.state['y']
    # Jump height is relative to terrain, so only compare nearby longitudinal positions.
    extra = 1.5 if warning else 0
    return (.65 <= dx * side <= WEAPONS[weapon][2] + extra
            and abs(dd) <= 3.8 + extra and abs(dy) <= 1.0 + extra)


def emit(room, outcome, attacker, target='', **fields):
    event = {'type': 'combat', 'race': room.race, 'outcome': outcome,
             'attacker': attacker.id, 'target': target, **fields}
    for p in room.peers:
        p.send(event)


def request(room, p, data, t):
    if (room.mode not in ('combat','item') or room.phase not in ('countdown', 'race')
            or t < room.start_at or data.get('race') != room.race
            or not live(p, t) or p.strike or t < max(p.attack_at, p.slow_until)):
        return False
    side, weapon = data.get('side'), data.get('weapon')
    if type(side) is not int or side not in (-1, 1) or type(weapon) is not int or weapon not in WEAPONS:
        return False
    windup, cooldown, _, _ = WEAPONS[weapon]
    candidates = [b for b in room.peers if b is not p and live(b, t) and reach(p,b,side,weapon,warning=True)]
    target = min(candidates, key=lambda b: ((b.state['x']-p.state['x'])**2+(b.state['d']-p.state['d'])**2,b.id), default=None)
    p.strike = Strike(target.id if target else '', side, weapon, t, t+windup)
    p.attack_at = t + cooldown
    emit(room, 'windup', p, p.strike.target, side=side, weapon=weapon, due=p.strike.due*1000, cooldown=p.attack_at*1000, duration=windup)
    return True


def advance(room, t):
    if room.mode not in ('combat','item') or room.phase not in ('countdown','race') or t < room.start_at:
        return
    pending = sorted((p for p in room.peers if p.strike and p.strike.due <= t), key=lambda p:(p.strike.due,p.id))
    for a in pending:
        s = a.strike
        if not s:  # an earlier strike interrupted this attacker
            continue
        a.strike = None
        b = next((p for p in room.peers if p.id == s.target), None)
        if not live(a,t) or not b or not live(b,t) or t < b.slow_until or not reach(a,b,s.side,s.weapon):
            emit(room,'miss',a,s.target)
            continue
        if room.mode=='item' and b.shield_until>t:
            b.shield_until=0
            emit(room,'blocked',a,b.id)
            continue
        counter = b.strike is not None
        b.strike = None
        b.slow_from = t
        b.slow_until = t+SLOW
        b.speed_cap = max(10, min(65, abs(b.state['v'])*WEAPONS[s.weapon][3]))
        b.state = {**b.state, 'v': max(-b.speed_cap,min(b.speed_cap,b.state['v'])), 'boost': False}
        a.hits += 1; b.received += 1
        emit(room,'hit',a,b.id,side=s.side,weapon=s.weapon,cap=b.speed_cap,until=b.slow_until*1000,counter=counter)


def snapshot(p):
    s=p.strike
    return {'hits':p.hits,'received':p.received,'cap':p.speed_cap,'until':p.slow_until*1000,
            'cooldown':p.attack_at*1000,'strike':{'target':s.target,'side':s.side,'weapon':s.weapon,'due':s.due*1000,'duration':s.due-s.at} if s else None}


def progress_limit(p, t, dt):
    # The previous packet may straddle the end of the slow window.
    limited = max(0, min(t,p.slow_until)-max(p.sent_at,p.slow_from))
    return p.speed_cap*limited + 120*(dt-limited)
