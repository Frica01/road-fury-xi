"""Shared item and contact rules over accepted client states (not rigid-body physics)."""
import random
from server import online_combat as combat

GATES = (180, 540, 1080, 1560, 1980, 2380, 3160, 3880, 4480, 5160, 5760)
NITRO = 25
SHIELD_SECONDS = 8
CONTACT_SECONDS = .7


def reset(peer):
    peer.nitro_granted = 0
    peer.shield_until = 0
    peer.pickups = 0
    peer.contacts = 0


def begin(room):
    room.items.clear()
    room.contacts.clear()
    if room.mode not in ('item','escape'):
        return
    rng = random.Random(room.race)
    for lap in range(room.laps):
        for gate in GATES:
            for x in (-2.5, 2.5):
                i = len(room.items)
                room.items[i] = (i, lap * 6000 + gate, x, 'shield' if room.mode=='item' and rng.random() < .30 else 'nitro')


def snapshot(peer):
    return dict(nitro=peer.nitro_granted, shieldUntil=peer.shield_until*1000,
                pickups=peer.pickups, contacts=peer.contacts)


def emit(room, outcome, **fields):
    event = dict(type='world', race=room.race, outcome=outcome, **fields)
    for p in room.peers:
        p.send(event)


def collect(room, p, old, dt, t):
    """Swept crossing of item plane, first accepted packet wins; no client claim RPC."""
    if room.mode not in ('item','escape') or not old.get('seq') or not 0 < dt <= combat.FRESH:
        return
    st = p.state
    if old.get('down') or st.get('down') or st['d'] <= old['d'] or st['v'] <= 0:
        return
    for i, (_, d, x, kind) in list(room.items.items()):
        if not old['d'] < d <= st['d']:
            continue
        f = (d-old['d'])/(st['d']-old['d'])
        if abs(old['x']+(st['x']-old['x'])*f-x) > 1.1 or old['y']+(st['y']-old['y'])*f > .9:
            continue
        del room.items[i]
        p.pickups += 1
        if kind == 'nitro':
            p.nitro_granted += NITRO
        else:
            p.shield_until = t + SHIELD_SECONDS
        emit(room, 'pickup', player=p.id, item=i, kind=kind, **snapshot(p))


def advance(room, t):
    """Soft-contact speed penalty, one per overlap, fresh grounded humans only."""
    if room.mode != 'item' or room.phase != 'race' or t < room.start_at:
        return
    live = [p for p in room.peers if combat.live(p,t)]
    active = set()
    for i, a in enumerate(live):
        for b in live[i+1:]:
            sa,sb = a.state,b.state
            key=tuple(sorted((a.id,b.id)))
            # Hysteresis: remain latched until the pair actually separates.
            latched=key in room.contacts
            if abs(sa['x']-sb['x']) > (1.4 if latched else .95) or abs(sa['d']-sb['d']) > (3.1 if latched else 2.1) or abs(sa['y']-sb['y']) > .65:
                continue
            # Don't latch a harmless low-speed overlap before an actual contact.
            if latched:
                active.add(key); continue
            if max(sa['v'],sb['v']) < 12:
                continue
            active.add(key)
            for p in (a,b):
                if t < p.slow_until:
                    continue
                p.contacts += 1
                if p.shield_until > t:
                    p.shield_until=0
                    emit(room,'blocked',player=p.id,**snapshot(p))
                    continue
                p.slow_from=t; p.slow_until=t+CONTACT_SECONDS
                p.speed_cap=max(8,min(65,abs(p.state['v'])*.82))
                p.strike=None
                p.state={**p.state,'v':max(-p.speed_cap,min(p.speed_cap,p.state['v'])),'boost':False}
                emit(room,'contact',player=p.id,cap=p.speed_cap,until=p.slow_until*1000,**snapshot(p))
    room.contacts=active
