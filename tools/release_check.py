"""Strict source consistency checks; not a license audit or device test."""
import json
import re
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
def read(path): return (ROOT / path).read_text(encoding='utf-8')
def require(path):
    p = ROOT / path
    assert p.is_file() and p.stat().st_size > 0, f'Missing or empty resource: {path}'
    assert p.resolve().is_relative_to(ROOT), f'Resource outside repository: {path}'

html, sw, pwa, smoke = map(read, ('index.html','sw.js','src/pwa.js','tools/smoke.py'))
version = re.search(r"const VERSION='(v[\w]+)'", sw).group(1)
for name, source in [('index', html), ('pwa', pwa), ('smoke', smoke)]:
    tokens = set(re.findall(r'v136rc1p\d+', source))
    assert tokens == {version}, (name, tokens, version)
local = re.search(r'const LOCAL=\[(.*?)\];',sw,re.S).group(1)
entries = re.findall(r"""['"]([^'"]+)['"]""",local)
paths = [urlsplit(x).path for x in entries]
assert len(entries) == len(set(entries)), 'duplicate precache URL'
for x in paths: require(x)
for path in ROOT.joinpath('assets').rglob('*'):
    if path.is_file():
        assert path.relative_to(ROOT).as_posix() in paths, f'Asset missing in precache: {path}'
for path in ROOT.joinpath('src').glob('*.js'):
    rel = path.relative_to(ROOT).as_posix()
    assert rel in paths, f'Module missing in precache: {rel}'
    for spec in re.findall(r"""(?:\bfrom\s*|\bimport\s*)['"](\.[^'"]+)['"]""",read(rel)):
        require(path.parent.relative_to(ROOT) / spec)
for url in re.findall(r"""(?:src|href)=['"]((?:src|styles|assets)/[^'"]+)['"]""",html):
    require(urlsplit(url).path)
    assert url in entries, f'HTML URL not precached: {url}'
manifest = json.loads(read('manifest.webmanifest'))
assert manifest['orientation'] == 'landscape' and manifest['scope'] == manifest['start_url'] == './'
for icon in manifest['icons']:
    require(icon['src'])
    assert icon['src'] in paths
pkg=json.loads(read('package.json'))
assert pkg['version']=='13.6.0-rc.1' and pkg['dependencies']['three']=='0.160.1'
for name in ('Dockerfile','Dockerfile.ecr'):
    assert 'three@0.160.1' in read(name), name
print(f'PASS {version}: {len(entries)} precache URLs, all local assets and relative JS imports, manifest and pinned Three.js')
