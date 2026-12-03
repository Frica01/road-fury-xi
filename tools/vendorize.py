"""Rewrite the built image to serve pinned Three.js from the same origin."""
from pathlib import Path
import os
import re
import sys
root=Path(sys.argv[1]); vendor=root/'vendor/three'; cdn='https://cdn.jsdelivr.net/npm/three@0.160.1/'
required=['build/three.module.js','examples/jsm/utils/BufferGeometryUtils.js',*[f'examples/jsm/postprocessing/{x}.js' for x in ('EffectComposer','RenderPass','UnrealBloomPass','OutputPass','Pass','ShaderPass','MaskPass')],*[f'examples/jsm/shaders/{x}.js' for x in ('CopyShader','LuminosityHighPassShader','OutputShader')],'LICENSE']
for path in required:
    if not (vendor/path).is_file(): raise SystemExit('Missing pinned Three.js file: '+path)
html=root/'index.html'; s=html.read_text(); assert s.count(cdn)==2; html.write_text(s.replace(cdn,'./vendor/three/'))
sw=root/'sw.js'; s=sw.read_text(); assert s.count("const CDN='"+cdn+"';")==1
sw.write_text(s.replace("const CDN='"+cdn+"';", "const CDN=new URL('vendor/three/',SCOPE).href;"))

# The deployed game uses explicit relative module URLs, not browser Import Map
# support. Preserve the source-only import map for GitHub Pages/local development.
# Only rewrite the shipped game modules and the pinned, required addon modules.
pattern = re.compile(r"""(?P<prefix>\bfrom\s*|\bimport\s*(?:\(\s*)?)(?P<quote>['"])(?P<name>three(?:/addons/[^'"]+)?)(?P=quote)""")
def resolve(path, match):
    name = match.group('name')
    target = vendor / ('build/three.module.js' if name == 'three' else 'examples/jsm/' + name[len('three/addons/'):])
    if not target.is_file():
        raise SystemExit(f'Missing imported Three.js module: {target}')
    relative = Path(os.path.relpath(target, path.parent)).as_posix()
    if not relative.startswith('.'):
        relative = './' + relative
    return match.group('prefix') + match.group('quote') + relative + match.group('quote')
for path in [*sorted((root/'src').rglob('*.js')), *(vendor/p for p in required if p.endswith('.js') and p.startswith('examples/'))]:
    source = path.read_text(encoding='utf-8')
    rewritten = pattern.sub(lambda match: resolve(path, match), source)
    if rewritten != source:
        path.write_text(rewritten, encoding='utf-8')
assert "from '../vendor/three/build/three.module.js'" in (root/'src/game.js').read_text(encoding='utf-8')

print('Three.js 0.160.1 vendored into same-origin site with explicit relative imports')
