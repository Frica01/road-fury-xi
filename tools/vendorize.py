"""Rewrite the built image to serve pinned Three.js from the same origin."""
from pathlib import Path
import sys
root=Path(sys.argv[1]); vendor=root/'vendor/three'; cdn='https://cdn.jsdelivr.net/npm/three@0.160.1/'
required=['build/three.module.js','examples/jsm/utils/BufferGeometryUtils.js',*[f'examples/jsm/postprocessing/{x}.js' for x in ('EffectComposer','RenderPass','UnrealBloomPass','OutputPass','Pass','ShaderPass','MaskPass')],*[f'examples/jsm/shaders/{x}.js' for x in ('CopyShader','LuminosityHighPassShader','OutputShader')],'LICENSE']
for path in required:
    if not (vendor/path).is_file(): raise SystemExit('Missing pinned Three.js file: '+path)
html=root/'index.html'; s=html.read_text(); assert s.count(cdn)==2; html.write_text(s.replace(cdn,'./vendor/three/'))
sw=root/'sw.js'; s=sw.read_text(); assert s.count("const CDN='"+cdn+"';")==1
sw.write_text(s.replace("const CDN='"+cdn+"';", "const CDN=new URL('vendor/three/',SCOPE).href;"))
print('Three.js 0.160.1 vendored into same-origin site')
