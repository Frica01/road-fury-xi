"""Bounded room-local friend series. Results are not authoritative anti-cheat rankings."""
MODES = ('pure', 'combat', 'item')
POINTS = (10, 8, 6, 5, 4, 3, 2, 1)
MAX_ENTRIES = 32


def settle(room):
    if room.mode not in MODES or len(room.peers) < 2 or not room.race:
        return
    board = room.series.setdefault(room.mode, {'rounds': 0, 'entries': {}, 'race': '', 'last': []})
    if board['race'] == room.race:
        return
    board['race'] = room.race
    board['rounds'] += 1
    entries = board['entries']
    eligible = sorted((p for p in room.peers if p.finished is not None and not p.assist_seconds),
                      key=lambda p: (p.finished, p.id))
    places = {}
    prior = None
    rank = 0
    for i, p in enumerate(eligible, 1):
        if p.finished != prior:
            rank = i
            prior = p.finished
        places[p.id] = rank
    fastest = eligible[0].finished if eligible else None
    hits = max((p.hits for p in eligible), default=0)
    pickups = max((p.pickups for p in eligible), default=0)
    last = []
    for p in room.peers:
        row = entries.setdefault(p.id, {'id': p.id, 'name': p.name, 'points': 0,
                                      'rounds': 0, 'wins': 0, 'finishes': 0})
        row['name'] = p.name
        row['rounds'] += 1
        place = places.get(p.id)
        points = POINTS[place - 1] if place is not None else 0
        row['points'] += points
        row['wins'] += int(place == 1)
        row['finishes'] += int(place is not None)
        awards = []
        if place is not None:
            if p.finished == fastest:
                awards.append('最快骑手')
            if room.mode in ('combat', 'item') and hits > 0 and p.hits == hits:
                awards.append('公路斗士')
            if room.mode == 'item' and pickups > 0 and p.pickups == pickups:
                awards.append('道具达人')
        last.append({'id': p.id, 'name': p.name, 'rank': place, 'points': points,
                     'assisted': bool(p.assist_seconds), 'finishMs': p.finished, 'awards': awards})
    board['last'] = sorted(last, key=lambda p: (p['rank'] is None, p['rank'] or 99, p['id']))
    active = {p.id for p in room.peers}
    # Inactive entries remain visible until the fixed history capacity is reached.
    for key in list(entries):
        if len(entries) <= MAX_ENTRIES:
            break
        if key not in active:
            del entries[key]


def snapshot(room):
    if room.mode not in MODES or room.phase in ('countdown', 'race'):
        return None
    board = room.series.get(room.mode, {})
    active = {p.id: p for p in room.peers}
    rows = sorted(board.get('entries', {}).values(),
                  key=lambda p: (-p['points'], -p['wins'], -p['finishes'], p['id']))
    standings = []
    prior, rank = None, 0
    for i, p in enumerate(rows, 1):
        score = (p['points'], p['wins'], p['finishes'])
        if score != prior:
            rank, prior = i, score
        standings.append({**p, 'rank': rank, 'present': p['id'] in active,
                          'connected': p['id'] in active and active[p['id']].reserved_until is None})
    return {'rounds': board.get('rounds', 0),
            'standings': standings,
            'last': board.get('last', []) if room.phase == 'results' and board.get('race') == room.race else []}
