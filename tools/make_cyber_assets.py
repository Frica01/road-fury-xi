"""Generate original periodic asphalt and a vector city cover; no runtime dependency."""
from pathlib import Path
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parents[1]
n=512;rng=np.random.default_rng(13203);f=np.fft.fftfreq(n)*n;rr=np.hypot(f[:,None],f[None,:])
def field(lo,hi):
    a=np.fft.ifft2(np.fft.fft2(rng.normal(size=(n,n)))*np.exp(-.5*(rr/hi)**2)*(1-np.exp(-.5*(rr/lo)**2))).real
    return a/max(a.std(),1e-9)
macro,grain,grit=field(1,8),field(14,62),field(65,225)
shade=3.0*macro+2.2*grain+1.0*grit
pixels=np.stack([85+shade,94+shade,106+shade],axis=-1)
height=128+5*grain+2*grit
for name,arr,mode in [('cyber-asphalt',pixels,'RGB'),('cyber-asphalt-height',height,'L')]:
    Image.fromarray(np.clip(arr,0,255).astype('uint8'),mode).save(root/'assets/textures'/f'{name}.png',optimize=True)
# Original SVG concept art, not a rendered screenshot.
parts=['''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" role="img" aria-label="赛博都市"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#111b2e"/><stop offset="1" stop-color="#657b94"/></linearGradient><linearGradient id="road" x2="0" y2="1"><stop stop-color="#566579"/><stop offset="1" stop-color="#1b293a"/></linearGradient><linearGradient id="fade" x2="0" y2="1"><stop offset=".55" stop-color="#101927" stop-opacity="0"/><stop offset="1" stop-color="#101927" stop-opacity=".55"/></linearGradient></defs><rect width="800" height="450" fill="url(#sky)"/><circle cx="562" cy="104" r="36" fill="#b4cce3" opacity=".5"/>''']
for layer,(num,base,palette) in enumerate([(20,275,['#43556c','#4e6076']),(14,303,['#2e4056','#344960']),(10,345,['#20334a','#2c4056'])]):
    for i in range(num):
        x=i*800/num+int(rng.integers(-12,12));w=int(rng.integers(25,65));h=int(rng.integers(50,180+layer*25));y=base-h
        if layer==2 and 325<x<520: continue
        parts.append(f'<rect x="{x:.0f}" y="{y}" width="{w}" height="{h}" fill="{palette[i%2]}"/><rect x="{x+w*.16:.0f}" y="{y-8}" width="{w*.68:.0f}" height="9" fill="#55697d"/>')
        if layer:
            for j in range(12,h-8,15):
                if rng.random()>.25:parts.append(f'<rect x="{x+6:.0f}" y="{y+j}" width="{max(3,w-12)}" height="2.5" fill="{["#68c6d3","#e4b778","#aa91cb"][i%3]}" opacity="{.45+layer*.18}"/>')
parts.append('''<path d="M0 330 379 244 410 244 800 330V450H0Z" fill="#344353"/><path d="M0 450 381 244H411L800 450Z" fill="url(#road)"/><path d="M64 450 385 244M736 450 407 244" stroke="#a5b4c0" stroke-width="2"/><path d="M97 450 388 244" stroke="#68c6d3" stroke-width="5" opacity=".8"/><path d="M703 450 404 244" stroke="#e4b778" stroke-width="5" opacity=".8"/><path d="M320 450 393 244M480 450 399 244" stroke="#c0b6a0" stroke-dasharray="18 24" stroke-width="2" opacity=".65"/><path d="M0 285 310 246 310 256 0 318Z M800 286 490 246 490 256 800 318Z" fill="#53677c"/><path d="M0 289 310 249M800 290 490 249" stroke="#68c6d3" stroke-width="2"/><rect width="800" height="450" fill="url(#fade)"/></svg>''')
(root/'assets/maps/cyber.svg').write_text(''.join(parts))
