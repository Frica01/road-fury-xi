"""Optional private guest backups. Never used as authoritative race results."""
import asyncio
import hashlib
import json
import os
import re
import secrets
import sqlite3
import time
from pathlib import Path
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import JSONResponse
from starlette.concurrency import run_in_threadpool
from server.request_guard import same_site_origin

router = APIRouter(prefix='/api/saves')
MAX_BYTES = 3_000_000
MAX_TOTAL = 128 * 1024 * 1024
MAX_SAVES = 1000
KEYS = {'roadfury8', 'rf105records', 'rf11ghosts', 'rf11settings'}
TOKEN = re.compile(r'[A-Za-z0-9_-]{43}')

def data_directory():
    return Path(os.getenv('ROAD_FURY_DATA', str(Path(__file__).resolve().parents[1] / 'data')))

def database():
    path = data_directory()
    path.mkdir(mode=0o700, parents=True, exist_ok=True)
    db = sqlite3.connect(path / 'guest_saves.sqlite3', timeout=5)
    db.execute('CREATE TABLE IF NOT EXISTS saves (digest TEXT PRIMARY KEY, revision INTEGER NOT NULL, updated INTEGER NOT NULL, payload BLOB NOT NULL)')
    db.commit()
    return db

def digest(token): return hashlib.sha256(token.encode('ascii')).hexdigest()

def authorized(request):
    value = request.headers.get('authorization', '')
    if not value.startswith('Bearer ') or not TOKEN.fullmatch(value[7:]):
        raise HTTPException(401, '需要有效的恢复密钥')
    return digest(value[7:])

def same_origin(request):
    if not same_site_origin(request.headers.get('origin'),request.headers.get('host','')):
        raise HTTPException(403, '禁止跨站访问')

def response(data, status=200):
    return JSONResponse(data, status_code=status, headers={'Cache-Control':'no-store','Pragma':'no-cache'})

async def payload(request):
    if request.headers.get('content-type','').split(';')[0].strip().lower() != 'application/json':
        raise HTTPException(415, '仅接受 JSON')
    body = bytearray()
    try:
        async with asyncio.timeout(15):
            async for chunk in request.stream():
                if len(body) + len(chunk) > MAX_BYTES: raise HTTPException(413, '备份超过 3 MB')
                body.extend(chunk)
    except TimeoutError:
        raise HTTPException(408, '上传超时，请重试')
    try:
        doc = json.loads(body, parse_constant=lambda x: (_ for _ in ()).throw(ValueError(x)))
        data = doc['data']
        if doc['format'] != 'road-fury-save' or type(doc['version']) is not int or doc['version'] != 1 or set(data) != KEYS: raise ValueError()
        if not isinstance(data['rf105records'], list) or any(not isinstance(data[k],dict) for k in KEYS - {'rf105records'}): raise ValueError()
        if len(data['rf105records']) > 30 or len(data['rf11ghosts']) > 12: raise ValueError()
        for k in ('cash','level','stage'):
            if type(data['roadfury8'].get(k)) is not int or not 0 <= data['roadfury8'][k] <= 9007199254740991: raise ValueError()
        if data['roadfury8']['level'] > 5: raise ValueError()
        if 'mounts' in data['roadfury8']:
            mounts=data['roadfury8']['mounts']
            valid={'hover','chair','fish','horse','banana','cart','broom','shuttle','sword','owl','toilet','eagle','dragon','carpet','bath'}
            if not isinstance(mounts,list) or len(mounts)>15 or any(not isinstance(v,str) or v not in valid for v in mounts) or len(set(mounts))!=len(mounts): raise ValueError()
        if 'mountClaims' in data['roadfury8']:
            claims=data['roadfury8']['mountClaims']
            valid_claims={'shuttle','sword','owl','toilet','eagle','dragon','carpet','bath'}
            if not isinstance(claims,list) or len(claims)>8 or any(not isinstance(v,str) or v not in valid_claims for v in claims) or len(set(claims))!=len(claims) or set(claims)&set(data['roadfury8'].get('mounts',[])): raise ValueError()
    except (ValueError, TypeError, KeyError, UnicodeError, RecursionError, OverflowError):
        raise HTTPException(400, '不是有效的 Road Fury 存档')
    return bytes(body)

def write(key, raw, expected=None):
    db = database()
    try:
        db.execute('BEGIN IMMEDIATE')
        old = db.execute('SELECT revision, updated, length(payload) FROM saves WHERE digest=?',(key,)).fetchone()
        if expected is None:
            if old: raise HTTPException(409, '密钥冲突，请重新创建')
            count, total = db.execute('SELECT count(*), coalesce(sum(length(payload)),0) FROM saves').fetchone()
            if count >= MAX_SAVES or total + len(raw) > MAX_TOTAL: raise HTTPException(507, '云存档容量已满')
            # Global bound, including after process restart. Deployment can also limit by IP at Nginx.
            if db.execute('SELECT count(*) FROM saves WHERE revision=1 AND updated>?',(int(time.time())-60,)).fetchone()[0] >= 10: raise HTTPException(429,'创建过于频繁')
            revision=1
        else:
            if not old: raise HTTPException(404,'找不到云存档')
            if old[0] != expected: raise HTTPException(409,'云存档已被另一设备更新，请重新读取后确认')
            if int(time.time())-old[1] < 2: raise HTTPException(429,'保存过于频繁')
            if db.execute('SELECT coalesce(sum(length(payload)),0) FROM saves').fetchone()[0] - old[2] + len(raw) > MAX_TOTAL: raise HTTPException(507,'云存档容量已满')
            revision=old[0]+1
        stamp=int(time.time())
        db.execute('INSERT INTO saves VALUES (?,?,?,?) ON CONFLICT(digest) DO UPDATE SET revision=excluded.revision,updated=excluded.updated,payload=excluded.payload',(key,revision,stamp,raw))
        db.commit()
        return {'revision':revision,'updated':stamp}
    finally: db.close()

def read(key):
    db=database()
    try:
        row=db.execute('SELECT revision,updated,payload FROM saves WHERE digest=?',(key,)).fetchone()
        if not row: raise HTTPException(404,'找不到云存档')
        return {'revision':row[0],'updated':row[1],'backup':json.loads(row[2])}
    finally: db.close()

@router.post('')
async def create(request: Request):
    same_origin(request)
    raw=await payload(request)
    token=secrets.token_urlsafe(32)
    result=await run_in_threadpool(write,digest(token),raw)
    return response({**result,'token':token},201)

@router.get('')
async def get(request: Request):
    same_origin(request)
    return response(await run_in_threadpool(read,authorized(request)))

@router.put('')
async def update(request: Request):
    same_origin(request)
    key=authorized(request)
    value=request.headers.get('if-match','')
    if not re.fullmatch(r'[1-9][0-9]{0,9}',value): raise HTTPException(428,'需要当前存档版本')
    raw=await payload(request)
    return response(await run_in_threadpool(write,key,raw,int(value)))

@router.delete('')
async def delete(request: Request):
    same_origin(request)
    key=authorized(request)
    def remove():
        db=database()
        try:
            cur=db.execute('DELETE FROM saves WHERE digest=?',(key,));db.commit()
            if not cur.rowcount: raise HTTPException(404,'找不到云存档')
        finally: db.close()
    await run_in_threadpool(remove)
    return response({'ok':True})
