"""Recreate the original, seamless V13.2-A coastal asphalt tiles (offline authoring only).
Requires numpy and Pillow; the generated PNGs are shipped, no runtime dependency.
"""
from pathlib import Path
import numpy as np
from PIL import Image
n=512; rng=np.random.default_rng(13201)
f=np.fft.fftfreq(n)*n; rr=np.hypot(f[:,None],f[None,:])
def field(lo,hi):
    noise=np.fft.fft2(rng.normal(size=(n,n)))
    filt=np.exp(-.5*(rr/hi)**2)*(1-np.exp(-.5*(rr/lo)**2))
    a=np.fft.ifft2(noise*filt).real
    return a/max(a.std(),1e-9)
base=field(2,12); aggregate=field(24,110); grit=field(70,230)
# Smooth subtle aggregate; no drawn cracks or baked directional lighting.
shade=2.7*base+4.2*aggregate+2.0*grit
pixels=np.stack([84+shade,88+shade,90+shade],axis=-1)
height=128+7*aggregate+3*grit
out=Path(__file__).resolve().parents[1]/'assets/textures'
Image.fromarray(np.clip(pixels,0,255).astype('uint8'),'RGB').save(out/'coastal-asphalt.png',optimize=True)
Image.fromarray(np.clip(height,0,255).astype('uint8'),'L').save(out/'coastal-asphalt-height.png',optimize=True)
