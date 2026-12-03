"""Single-process private room server. Position relay, NOT authoritative physics."""
import asyncio
import hashlib
import hmac
import json
import math
import os
import re
import secrets
import time
from contextlib import asynccontextmanager, suppress
from dataclasses import dataclass, field, fields
from copy import deepcopy
from pathlib import Path
from server.request_guard import same_site_origin

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.gzip import GZipMiddleware

ROOT = Path(__file__).resolve().parents[1]
WEB = Path(os.getenv('ROAD_FURY_WEB', str(ROOT))).resolve()
MAPS = {'road', 'desert', 'tibet', 'india', 'cyber', 'heaven', 'lava', 'alien', 'candy', 'ocean', 'jungle'}
OUTFITS = set('classic tiga tinky dipsy lala po moon wukong spider iron panda ember silver dune azure night frost'.split())
MAX_ROOMS, MAX_PLAYERS, MAX_CONNECTIONS = 100, 8, 256
START_DELAY, LAP_LENGTH, LAP_TIME_LIMIT = 5.0, 6000, 600.0
FINISH_GRACE_SECONDS = 30.0
ROOM_TTL, IDLE_TIMEOUT = 1800, 45
RECONNECT_TTL = 120
VERSION = 6
from server import online_combat as combat
from server import online_world as world
from server import online_escape as escape
from server import online_series as series
from server.online_ai import TARGETS, create_bots, assist_motion, ASSIST_LANE, ASSIST_MAX_STEP

def now(): return time.time()
def finite(value):
    # JSON can contain arbitrarily large integers; do not overflow float conversion.
    return type(value) in (int, float) and -1e100 <= value <= 1e100 and math.isfinite(value)
def clamp(value, lo, hi): return max(lo, min(hi, value))
def clean_name(name):
    return ''.join(c for c in str(name or '') if c.isprintable()).strip()[:16] or '骑手'

@dataclass(eq=False)
class Peer:
    ws: WebSocket
    id: str = field(default_factory=lambda: secrets.token_hex(8))
    queue: asyncio.Queue = field(default_factory=lambda: asyncio.Queue(64))
    room: object = None
    name: str = '骑手'
    outfit: str = 'classic'
    ready: bool = False
    seen: float = field(default_factory=now)
    sent_at: float = 0
    state: dict = field(default_factory=dict)
    finished: float | None = None
    rate_at: float = field(default_factory=now)
    rate_count: int = 0
    closing: bool = False
    strike: combat.Strike | None = None
    attack_at: float = 0
    slow_until: float = 0
    slow_from: float = 0
    speed_cap: float = 120
    hits: int = 0
    received: int = 0
    nitro_granted: int = 0
    shield_until: float = 0
    pickups: int = 0
    contacts: int = 0
    caught_until: float = 0
    escape_grace: float = 0
    rescues: int = 0
    reconnect: bool = False
    weather_v1: bool = False
    resume_digest: str = field(default='', repr=False)
    reserved_until: float | None = None
    seat_lane: float = 0
    assist_at: float = 0
    assist_seconds: float = 0
    def send(self, data):
        if self.closing: return
        try: self.queue.put_nowait(data)
        except asyncio.QueueFull:
            self.closing = True
            asyncio.create_task(self.ws.close(code=1013))
    def error(self, message): self.send({'type':'error','message':message})

@dataclass(eq=False)
class Room:
    code: str
    host: str
    map: str
    laps: int = 2
    target: int = 0
    mode: str = 'pure'
    bots: list = field(default_factory=list)
    bot_states: list = field(default_factory=list)
    peers: list = field(default_factory=list)
    phase: str = 'lobby'
    race: str = ''
    start_at: float = 0
    finish_deadline: float | None = None
    updated: float = field(default_factory=now)
    reason: str = ''
    items: dict = field(default_factory=dict)
    contacts: set = field(default_factory=set)
    rex_d: float = -65
    rex_x: float = 0
    escape_tick: float = 0
    rescue_helper: str = ""
    rescue_since: float = 0
    escape_outcome: str = ""
    reconnect_race: bool = False
    weather_seed: str = ''
    result_players: list | None = None
    series: dict = field(default_factory=dict)
    def advance_bots(self, t):
        if self.phase in ('countdown','race'):
            elapsed=max(0,t-self.start_at)
            previous={a['id']:a for a in self.bot_states if a['finishMs'] is not None and a['finishMs']<=elapsed*1000+.5}
            self.bot_states=[previous.get(b.id) or b.snapshot(elapsed,self.laps*LAP_LENGTH) for b in self.bots]
    def snapshot(self):
        league=series.snapshot(self)
        return {'type':'room',**({'series':league} if league is not None else {}),'protocol':VERSION,'code':self.code,'host':self.host,'map':self.map,'laps':self.laps,'target':self.target,'mode':self.mode,'bots':self.bot_states,'phase':self.phase,'race':self.race,'startAt':self.start_at*1000,**({'finishDeadline':self.finish_deadline*1000} if self.finish_deadline is not None else {}),**({'weatherSeed':self.weather_seed} if self.weather_seed else {}),'serverTime':now()*1000,'reason':self.reason,**({'resultPlayers':self.result_players} if self.result_players is not None else {}),**({'items':list(self.items.values())} if self.mode in ('item','escape') else {}),**({'escape':escape.snapshot(self)} if self.mode=='escape' else {}),'players':[{'id':p.id,'name':p.name,'outfit':p.outfit,'ready':p.ready,'lane':p.seat_lane if self.reconnect_race else (i-(len(self.peers)-1)/2)*1.6,'state':p.state,'finishMs':p.finished,'connected':p.reserved_until is None,'autopilot':self.reconnect_race and p.reserved_until is not None and p.finished is None and self.phase in ('countdown','race'),'assisted':p.assist_seconds>0,'assistSeconds':round(p.assist_seconds,3),**({'combat':combat.snapshot(p)} if self.mode in ('combat','item') else {}),**({'world':world.snapshot(p)} if self.mode in ('item','escape') else {}),**({'escape':escape.player_snapshot(p)} if self.mode=='escape' else {})} for i,p in enumerate(self.peers)]}
    def ensure_results_host(self):
        # Keep the racing host's identity until settlement; an online player can then rematch.
        if self.reconnect_race and self.phase=='results':
            active=[p for p in self.peers if p.reserved_until is None and not p.closing]
            if active and not any(p.id==self.host for p in active): self.host=active[0].id
    def settle(self, t):
        if self.phase not in ('countdown','race'): return
        self.advance_bots(t); self.phase='results'; self.updated=t
        series.settle(self)
        if self.mode in series.MODES:
            # Freeze every competitive mode, including legacy clients without reconnect.
            self.result_players=deepcopy(self.snapshot()['players'])
        self.ensure_results_host()
        self.broadcast()
    def broadcast(self, periodic=False):
        # Reliable phase changes/events still use the queue. Periodic snapshots are
        # replaceable; skip them for lagging writers instead of queuing old state.
        peers=[p for p in self.peers if p.reserved_until is None and not p.closing and (not periodic or p.queue.empty())]
        if not peers: return
        data=self.snapshot()
        for p in peers: p.send(data)
    def cancel(self, reason):
        self.phase='aborted'; self.reason=reason; self.updated=now(); self.broadcast()

rooms: dict[str, Room] = {}
connections: set[Peer] = set()

def detach(p):
    r=p.room
    if not r: return
    p.room=None; p.resume_digest=''; p.reserved_until=None
    if p in r.peers: r.peers.remove(p)
    if not r.peers: rooms.pop(r.code,None); return
    if r.host==p.id: r.host=next((a.id for a in r.peers if a.reserved_until is None and not a.closing),r.peers[0].id)
    r.updated=now()
    if r.phase in ('countdown','race'):
        if not r.reconnect_race: r.cancel('有玩家离开，本场比赛取消')
        elif not finish_if_complete(r,r.updated): r.broadcast()
    else: r.broadcast()

# ONLINE I: opt-in, race-scoped seat identity; transport is replaceable.
def issue_resume(p, r):
    token=secrets.token_hex(32)
    p.resume_digest=hashlib.sha256(token.encode('ascii')).hexdigest()
    p.send({'type':'resume_ticket','code':r.code,'race':r.race,'id':p.id,'token':token,'ttlSeconds':RECONNECT_TTL})

def disconnect(p):
    r=p.room
    if not r: return
    if p.resume_digest and r.mode=='pure' and r.phase in ('countdown','race','results'):
        if p.reserved_until is not None: return
        p.closing=True; p.reserved_until=now()+RECONNECT_TTL
        # Smooth transition from last confirmed speed; a downed rider waits briefly.
        t=now(); p.assist_at=max(t,r.start_at)+(1.5 if p.state.get('down') else 0)
        if p.state: p.state={**p.state,'v':0 if p.finished is not None or p.state.get('down') else max(0,p.state['v']),'y':0,'boost':False}
        p.strike=None; r.updated=t; r.ensure_results_host(); r.broadcast()
        return
    detach(p)

def finish_if_complete(r, t):
    if r.phase not in ('countdown','race') or not r.peers or not all(a.finished is not None for a in r.peers):
        return False
    r.settle(t)
    return True

def competitive_deadline(r, t):
    """Clock authority stays server-side; a first finish survives disconnects."""
    hard=r.start_at+LAP_TIME_LIMIT*r.laps
    if r.mode not in series.MODES or r.phase not in ('countdown','race'): return hard
    r.advance_bots(min(t,hard,r.finish_deadline if r.finish_deadline is not None else hard))
    times=[p.finished for p in r.peers if p.finished is not None]
    times.extend(b['finishMs'] for b in r.bot_states if b['finishMs'] is not None)
    if times:
        candidate=r.start_at+min(times)/1000+FINISH_GRACE_SECONDS
        r.finish_deadline=min(candidate,r.finish_deadline if r.finish_deadline is not None else candidate)
    return min(hard,r.finish_deadline if r.finish_deadline is not None else hard)

def advance_race_clock(r,t):
    if r.mode not in series.MODES or r.phase not in ('countdown','race') or t<r.start_at: return
    deadline=competitive_deadline(r,t)
    advance_assist(r,min(t,deadline))
    if r.phase not in ('countdown','race'): return
    deadline=competitive_deadline(r,min(t,deadline))
    if t>=deadline:
        r.reason='第一名冲线后30秒 · 比赛结束' if r.finish_deadline is not None and deadline==r.finish_deadline else f'比赛达到 {int(LAP_TIME_LIMIT*r.laps/60)} 分钟时限'
        r.settle(deadline)

def advance_assist(r, t):
    if not r.reconnect_race or r.phase not in ('countdown','race') or t<r.start_at: return
    deadline=min(r.start_at+LAP_TIME_LIMIT*r.laps,r.finish_deadline if r.finish_deadline is not None else math.inf)
    for p in r.peers:
        if p.reserved_until is None or p.finished is not None: continue
        end=min(t,p.reserved_until,deadline)
        if end<=p.assist_at: continue
        lane=ASSIST_LANE if p.seat_lane>=0 else -ASSIST_LANE
        elapsed=end-p.assist_at
        p.state,used,crossing=assist_motion(p.state,elapsed,r.laps*LAP_LENGTH,lane)
        p.assist_at=end; p.assist_seconds+=used
        if crossing is not None:
            p.finished=round((end-min(ASSIST_MAX_STEP,elapsed)+crossing-r.start_at)*1000)
    competitive_deadline(r,min(t,deadline))
    finish_if_complete(r,min(t,deadline))

def expire_reserved(r, t):
    for p in list(r.peers):
        if p.reserved_until is not None and t>=p.reserved_until:
            detach(p)

def resume(p, data, t, abandon=False):
    code,race,token=data.get('code'),data.get('race'),data.get('token')
    def denied(retryable=False):
        p.send({'type':'resume_denied','retryable':retryable,'message':'原连接仍有效，请稍后重试' if retryable else '重连资格无效或已过期'})
    if p.room or not isinstance(code,str) or not isinstance(race,str) or not isinstance(token,str) or not re.fullmatch(r'[0-9a-f]{64}',token):
        return denied()
    r=rooms.get(code)
    if not r or r.race!=race or r.mode!='pure' or r.phase not in ('countdown','race','results'):
        return denied()
    old=next((a for a in r.peers if a.resume_digest and hmac.compare_digest(a.resume_digest,hashlib.sha256(token.encode('ascii')).hexdigest())),None)
    if not old: return denied()
    if old.reserved_until is None: return denied(True)
    if t>=old.reserved_until or not old.closing: return denied()
    if not abandon and r.weather_seed and data.get('weatherV1') is not True: return denied()
    if abandon:
        detach(old); p.send({'type':'abandoned','code':code,'race':race}); return
    advance_race_clock(r,t)
    # Preserve the game identity, never copy the socket, queue or limiter.
    transport={'ws','queue','seen','rate_at','rate_count','closing','reserved_until'}
    for attr in fields(Peer):
        if attr.name not in transport: setattr(p,attr.name,getattr(old,attr.name))
    p.reserved_until=None; p.assist_at=0; p.sent_at=max(t,r.start_at)
    r.peers[r.peers.index(old)]=p
    old.room=None; old.resume_digest=''; old.reserved_until=None
    r.updated=t; r.ensure_results_host()
    p.send({'type':'resumed','code':r.code,'race':r.race,'id':p.id,'state':dict(p.state),'finishMs':p.finished,'assisted':p.assist_seconds>0,'assistSeconds':round(p.assist_seconds,3)})
    r.broadcast()

def fail(p,message): p.error(message)

def handle(p, data):
    if p.closing: return
    if not isinstance(data,dict): return fail(p,'消息格式错误')
    t=now(); p.seen=t
    if t-p.rate_at>=1: p.rate_at=t; p.rate_count=0
    p.rate_count+=1
    if p.rate_count>35: return
    kind=data.get('type')
    if not isinstance(kind,str): return fail(p,'消息类型无效')
    if kind=='ping':
        stamp=data.get('stamp'); p.send({'type':'pong','stamp':stamp if finite(stamp) else 0,'serverTime':t*1000}); return
    if kind in ('resume','abandon'): return resume(p,data,t,kind=='abandon')
    if kind in ('create','join'):
        if p.room: return fail(p,'请先退出当前房间')
        code=data.get('code','')
        if kind=='create' and code=='':
            for _ in range(100):
                code=str(secrets.randbelow(900000)+100000)
                if code not in rooms: break
        if not isinstance(code,str) or not re.fullmatch(r'[0-9]{6,12}',code): return fail(p,'房间号须为6～12位数字')
        r=rooms.get(code)
        if kind=='create':
            if r: return fail(p,'房间号已存在')
            if len(rooms)>=MAX_ROOMS: return fail(p,'服务器房间已满')
            map_id=data.get('map','road')
            if not isinstance(map_id,str) or map_id not in MAPS: return fail(p,'赛道不支持')
            laps=data.get('laps',2)
            if type(laps) is not int or (laps not in (2,3) and not (laps==1 and data.get('mode')=='escape')): return fail(p,'圈数只能选 2 圈或 3 圈（逃亡固定1圈）')
            target=data.get('target',0)
            if type(target) is not int or target not in TARGETS: return fail(p,'AI 补位仅支持关闭、8、12 或 21 名总车手')
            mode=data.get('mode','pure')
            if mode not in (*combat.MODES, "escape"): return fail(p,'比赛模式不支持')
            r=rooms[code]=Room(code,p.id,map_id,laps=laps,target=target,mode=mode); escape.configure(r)
        elif not r: return fail(p,'房间不存在')
        if r.phase!='lobby' or len(r.peers)>=MAX_PLAYERS: return fail(p,'房间已满或比赛已经开始')
        p.name=clean_name(data.get('name')); outfit=data.get('outfit'); p.outfit=outfit if isinstance(outfit,str) and outfit in OUTFITS else 'classic'
        combat.reset(p); world.reset(p); escape.reset(p); p.room=r; p.ready=False; p.finished=None; p.state={}; p.reconnect=data.get('reconnect') is True; p.weather_v1=data.get('weatherV1') is True; p.resume_digest=''; p.reserved_until=None; p.assist_at=p.assist_seconds=0; r.peers.append(p); r.updated=t; r.broadcast(); return
    if kind=='leave': detach(p); p.send({'type':'left'}); return
    r=p.room
    if not r: return fail(p,'请先加入房间')
    if kind=='ready' and r.phase=='lobby':
        p.ready=data.get('ready') is True; r.updated=t; r.broadcast(); return
    if kind=='map' and r.phase=='lobby' and p.id==r.host:
        if r.mode=='escape': return fail(p,'逃亡固定侏罗纪6公里、仅真人')
        m=data.get('map');
        if not isinstance(m,str) or m not in MAPS: return fail(p,'赛道不支持')
        r.map=m; r.updated=t
        for a in r.peers: a.ready=False
        r.broadcast(); return
    if kind=='laps' and r.phase=='lobby' and p.id==r.host:
        if r.mode=='escape': return fail(p,'逃亡固定侏罗纪6公里、仅真人')
        laps=data.get('laps')
        if type(laps) is not int or laps not in (2,3): return fail(p,'圈数只能选 2 圈或 3 圈')
        if laps==r.laps: return
        r.laps=laps; r.updated=t
        for a in r.peers: a.ready=False
        r.broadcast(); return
    if kind=='target' and r.phase=='lobby' and p.id==r.host:
        if r.mode=='escape': return fail(p,'逃亡固定侏罗纪6公里、仅真人')
        target=data.get('target')
        if type(target) is not int or target not in TARGETS: return fail(p,'AI 补位仅支持关闭、8、12 或 21 名总车手')
        if target==r.target: return
        r.target=target; r.updated=t
        for a in r.peers: a.ready=False
        r.broadcast(); return
    if kind=='mode' and r.phase=='lobby' and p.id==r.host:
        mode=data.get('mode')
        if mode not in (*combat.MODES, "escape"): return fail(p,'比赛模式不支持')
        if mode!=r.mode:
            r.mode=mode; escape.configure(r); r.updated=t
            for a in r.peers: a.ready=False
            r.broadcast()
        return
    if kind=='series_reset':
        if r.phase!='lobby' or p.id!=r.host or r.mode not in series.MODES: return fail(p,'仅房主可在准备阶段重置当前模式积分')
        r.series.pop(r.mode,None); r.updated=t; r.broadcast(); return
    if kind=='attack':
        advance_race_clock(r,t)
        combat.request(r,p,data,t); return
    if kind=='start':
        if r.phase!='lobby' or p.id!=r.host or len(r.peers)<2 or not all(a.ready for a in r.peers): return fail(p,'仅房主可在至少两人全部准备后开始')
        r.phase='countdown'; r.race=secrets.token_hex(8); r.start_at=t+START_DELAY; r.finish_deadline=None; r.reason=''; r.updated=t
        r.reconnect_race=r.mode=='pure' and all(a.reconnect for a in r.peers)
        r.weather_seed=r.race if all(a.weather_v1 for a in r.peers) else ''
        for i,a in enumerate(r.peers):
            a.seat_lane=(i-(len(r.peers)-1)/2)*1.6; a.assist_at=a.assist_seconds=0
            combat.reset(a); world.reset(a)
            a.state={'d':0,'x':(i-(len(r.peers)-1)/2)*1.6,'v':0,'y':0,'down':False,'boost':False,'seq':0}; a.finished=None; a.sent_at=r.start_at
        world.begin(r);
        if r.mode=='escape': escape.begin(r)
        r.bots=create_bots(r.target,len(r.peers),r.race); r.advance_bots(t)
        if r.reconnect_race:
            for a in r.peers: issue_resume(a,r)
        r.broadcast(); return
    if kind=='rematch' and r.phase in ('results','aborted') and p.id==r.host:
        for a in list(r.peers):
            if a.reserved_until is not None: detach(a)
        for a in r.peers: a.resume_digest=''; a.assist_at=a.assist_seconds=0
        r.reconnect_race=False; r.result_players=None
        r.phase='lobby'; r.race=''; r.weather_seed=''; r.reason=''; r.start_at=0; r.finish_deadline=None; r.updated=t; r.bots=[]; r.bot_states=[]; r.items.clear(); r.contacts.clear(); r.escape_outcome=''; r.rescue_helper=''; r.rescue_since=0; r.rex_d=-65; r.rex_x=0
        for a in r.peers: combat.reset(a); world.reset(a); escape.reset(a); a.ready=False; a.finished=None; a.state={}
        r.broadcast(); return
    if kind=='state':
        if r.phase not in ('countdown','race') or t<r.start_at or data.get('race')!=r.race or p.finished is not None: return
        if r.mode in series.MODES:
            advance_race_clock(r,t)
            if r.phase=='results': return
        v=data.get('state');
        if not isinstance(v,dict) or any(not finite(v.get(k)) for k in ('d','x','v','y','seq')): return fail(p,'无效车辆状态')
        seq=v['seq']; old=p.state
        if type(seq)!=int or seq<=old.get('seq',0) or seq>10000000: return
        # Receive-time plausibility envelope; this is not anti-cheat or server physics.
        dt=max(0,t-p.sent_at)
        if dt<.045: return
        if r.mode=='escape' and (t-r.start_at>=escape.TIME_LIMIT or any(a.caught_until and t>=a.caught_until for a in r.peers)):
            escape.advance(r,t); return
        if r.mode=='escape' and p.caught_until:
            escape.freeze_packet(p,seq,t); r.updated=t; return
        finish=r.laps*LAP_LENGTH
        d=clamp(v['d'],0,finish); x=clamp(v['x'],-35,35); speed=clamp(v['v'],-15,120); y=clamp(v['y'],0,30)
        max_step=combat.progress_limit(p,t,dt) if r.mode!='pure' else 120*dt
        if d>min(finish,old['d']+max_step+2,(t-r.start_at)*120+2) or d<max(0,old['d']-max(25,120*dt)):
            p.send({'type':'correction','race':r.race,'state':old}); return
        slowed=r.mode!='pure' and t<p.slow_until
        if slowed: speed=clamp(speed,-p.speed_cap,p.speed_cap)
        p.state={'d':d,'x':x,'v':speed,'y':y,'down':v.get('down') is True,'boost':v.get('boost') is True and not slowed,'seq':seq}; p.sent_at=t; r.updated=t
        world.collect(r,p,old,dt,t)
        if d>=finish:
            p.strike=None; p.finished=round((t-r.start_at)*1000); p.state['v']=0
            if r.mode in series.MODES: competitive_deadline(r,t)
        if all(a.finished is not None for a in r.peers):
            if r.mode=='escape': escape.finish(r,'escaped','全员成功逃离霸王龙！',t); return
            r.settle(t)
        return
    return fail(p,'当前房间状态不支持此操作')

async def ticker():
    while True:
        await asyncio.sleep(.1); t=now()
        for p in list(connections):
            if t-p.seen>IDLE_TIMEOUT and not p.closing:
                p.closing=True; asyncio.create_task(p.ws.close(code=1001))
        for r in list(rooms.values()):
            if r.phase=='countdown' and t>=r.start_at: r.phase='race'
            advance_race_clock(r,t)
            expire_reserved(r,t)
            if rooms.get(r.code) is not r: continue
            r.advance_bots(t)
            combat.advance(r,t)
            world.advance(r,t)
            escape.advance(r,t)
            if r.phase=='race' and t-r.start_at>=LAP_TIME_LIMIT*r.laps:
                r.reason=f'比赛达到 {int(LAP_TIME_LIMIT*r.laps/60)} 分钟时限'; r.settle(t)
            if r.phase in ('countdown','race'):
                # Results only need occasional delivery; snapshots also carry server time.
                r.broadcast(periodic=True)
            if r.phase in ('lobby','results','aborted') and t-r.updated>ROOM_TTL:
                for p in list(r.peers): p.send({'type':'left','message':'房间已超时关闭'}); p.room=None; p.resume_digest=''; p.reserved_until=None
                rooms.pop(r.code,None)

@asynccontextmanager
async def lifespan(app):
    # Fail startup rather than advertise an unusable cloud-save service.
    from server.saves import database
    from starlette.concurrency import run_in_threadpool
    def check_storage():
        db=database()
        try: db.execute("BEGIN IMMEDIATE"); db.rollback()
        finally: db.close()
    await run_in_threadpool(check_storage)
    task=asyncio.create_task(ticker())
    try: yield
    finally:
        task.cancel()
        with suppress(asyncio.CancelledError): await task

app=FastAPI(lifespan=lifespan,docs_url=None,redoc_url=None,openapi_url=None)
from server.saves import router as saves_router
app.include_router(saves_router)
@app.get('/healthz')
async def health(): return {'ok':True,'version':'13.6-RC1','protocol':VERSION,'rooms':len(rooms),'connections':len(connections)}
@app.websocket('/ws')
async def websocket(ws: WebSocket):
    origin=ws.headers.get('origin'); host=ws.headers.get('host','')
    if not same_site_origin(origin,host):
        await ws.close(code=1008); return
    if len(connections)>=MAX_CONNECTIONS: await ws.close(code=1013); return
    await ws.accept(); p=Peer(ws); connections.add(p); p.send({'type':'hello','protocol':VERSION,'id':p.id,'serverTime':now()*1000})
    async def writer():
        while True:
            data=await p.queue.get(); await asyncio.wait_for(ws.send_json(data),timeout=5)
    async def reader():
        while True:
            event=await ws.receive()
            if event['type']=='websocket.disconnect': return
            msg=event.get('text')
            if msg is None: await ws.close(code=1003); return
            if len(msg.encode('utf-8',errors='replace'))>4096: await ws.close(code=1009); return
            try: data=json.loads(msg,parse_constant=lambda s:None)
            except (ValueError,TypeError,RecursionError): p.error('无效JSON'); continue
            handle(p,data)
    tasks=[asyncio.create_task(writer()),asyncio.create_task(reader())]
    try: await asyncio.wait(tasks,return_when=asyncio.FIRST_COMPLETED)
    finally:
        p.closing=True; disconnect(p); connections.discard(p)
        for task in tasks: task.cancel()
        await asyncio.gather(*tasks,return_exceptions=True)
        with suppress(Exception): await ws.close()

for directory in ('src','styles','assets','vendor'):
    if (WEB/directory).is_dir():
        static=StaticFiles(directory=WEB/directory)
        # Compress text modules/styles only; leave media, save API and WebSocket untouched.
        if directory in ('src','styles','vendor'):
            static=GZipMiddleware(static,minimum_size=1024,compresslevel=5)
        app.mount('/'+directory,static,name=directory)
@app.get('/')
@app.get('/index.html')
async def index(): return FileResponse(WEB/'index.html',headers={'Cache-Control':'no-cache'})
@app.get('/sw.js')
async def worker(): return FileResponse(WEB/'sw.js',media_type='application/javascript',headers={'Cache-Control':'no-cache'})
@app.get('/manifest.webmanifest')
async def manifest(): return FileResponse(WEB/'manifest.webmanifest',media_type='application/manifest+json')


# Fixed personal Android preview files; no directory listing or arbitrary paths.
@app.api_route('/downloads/ROAD-FURY-XI.apk', methods=['GET','HEAD'])
async def android_preview_apk():
    path = WEB / 'downloads' / 'ROAD-FURY-XI.apk'
    if not path.is_file():
        return JSONResponse({'error':'installer unavailable'},status_code=404,headers={'Cache-Control':'no-store'})
    return FileResponse(path,media_type='application/vnd.android.package-archive',filename='ROAD-FURY-XI.apk',
                        headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})

@app.api_route('/downloads/ROAD-FURY-XI-SHA256.txt', methods=['GET','HEAD'])
async def android_preview_checksum():
    path = WEB / 'downloads' / 'ROAD-FURY-XI-SHA256.txt'
    if not path.is_file():
        return JSONResponse({'error':'checksum unavailable'},status_code=404,headers={'Cache-Control':'no-store'})
    return FileResponse(path,media_type='text/plain',filename='ROAD-FURY-XI-SHA256.txt',
                        headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})


# Optional stable-shell update metadata. Never substitute an unsigned/test APK.
@app.api_route('/downloads/android-update.json', methods=['GET','HEAD'])
async def android_update_metadata():
    path = WEB / 'downloads' / 'android-update.json'
    if not path.is_file():
        return JSONResponse({'error':'no stable Android update'},status_code=404,headers={'Cache-Control':'no-store'})
    return FileResponse(path,media_type='application/json',headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
