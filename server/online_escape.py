"""Cooperative pursuit over accepted client positions; not rigid-body physics."""
from server import online_combat as combat

CAPTURE_SECONDS = 15
RESCUE_SECONDS = .8
TIME_LIMIT = 300


def reset(p):
    p.caught_until = 0
    p.escape_grace = 0
    p.rescues = 0


def configure(r):
    if r.mode == 'escape':
        r.map, r.laps, r.target = 'jungle', 1, 0
    elif r.laps == 1:
        r.laps = 2


def begin(r):
    r.rex_d, r.rex_x, r.escape_tick = -65., 0., r.start_at
    r.rescue_helper, r.rescue_since = '', 0.
    r.escape_outcome = ''
    for p in r.peers:
        reset(p)
        p.escape_grace = r.start_at + 7


def snapshot(r):
    return dict(rexD=r.rex_d, rexX=r.rex_x, deadline=(r.start_at+TIME_LIMIT)*1000,
                outcome=r.escape_outcome, helper=r.rescue_helper,
                rescueSince=r.rescue_since*1000)


def player_snapshot(p):
    return dict(caughtUntil=p.caught_until*1000, rescues=p.rescues, graceUntil=p.escape_grace*1000)


def finish(r, outcome, reason, t):
    r.escape_outcome, r.reason, r.phase, r.updated = outcome, reason, 'results', t
    r.broadcast()


def freeze_packet(p, seq, t):
    # Captured position cannot be advanced or steered by the client.
    p.state = {**p.state, 'v':0, 'y':0, 'boost':False, 'down':False, 'seq':seq}
    p.sent_at = t


def advance(r, t):
    if r.mode != 'escape' or r.phase != 'race' or t < r.start_at:
        return
    if t-r.start_at >= TIME_LIMIT:
        finish(r, 'failed', '逃亡超时 · 未能全员抵达', t); return
    remaining = [p for p in r.peers if p.finished is None]
    if not remaining:
        finish(r, 'escaped', '全员成功逃离霸王龙！', t); return
    dt = max(0, min(.25, t-r.escape_tick)); r.escape_tick = t
    caught = next((p for p in remaining if p.caught_until), None)
    if caught:
        if t >= caught.caught_until:
            finish(r, 'failed', f'{caught.name} 未能获救 · 全队逃亡失败', t); return
        # Rescue requires both fresh states; a teammate must stay nearby and slow down.
        helpers = [p for p in remaining if p is not caught and combat.live(p,t)
                   and abs(p.state['d']-caught.state['d'])<=18
                   and abs(p.state['x']-caught.state['x'])<=6
                   and abs(p.state['v'])<=12 and p.state['y']<=.9]
        helper = min(helpers,key=lambda p:(abs(p.state['d']-caught.state['d']),p.id),default=None)
        if not helper or not combat.live(caught,t):
            r.rescue_helper, r.rescue_since = '', 0.; return
        if r.rescue_helper != helper.id:
            r.rescue_helper, r.rescue_since = helper.id,t; return
        if t-r.rescue_since >= RESCUE_SECONDS:
            caught.caught_until=0; caught.escape_grace=t+8; helper.escape_grace=t+8
            helper.rescues+=1; helper.nitro_granted+=15; caught.nitro_granted+=15
            r.rex_d=min(r.rex_d,caught.state['d']-65)
            r.rescue_helper,r.rescue_since='',0.
        return
    r.rescue_helper,r.rescue_since='',0.
    # One shared pursuer follows the slowest unfinished rider. Its position is never client supplied.
    last=min(remaining,key=lambda p:(p.state['d'],p.id))
    gap=last.state['d']-r.rex_d
    speed=max(20,min(65,26+max(0,gap-35)*.35))
    r.rex_d=min(last.state['d']-5,r.rex_d+speed*dt)
    r.rex_x+=max(-2*dt,min(2*dt,last.state['x']-r.rex_x))
    # Team threat is longitudinal rather than a dinosaur rigid-body collision.
    if last.state['d']-r.rex_d<=9 and t>=last.escape_grace and last.state.get("seq",0)>0 and 0<=t-last.sent_at<=combat.FRESH:
        last.caught_until=t+CAPTURE_SECONDS
        freeze_packet(last,last.state['seq'],last.sent_at)
