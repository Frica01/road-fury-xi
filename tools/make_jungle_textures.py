"""Original tileable wet dirt, generated offline; no runtime Python dependencies."""
from pathlib import Path
import numpy as np
from PIL import Image
n=512; rng=np.random.default_rng(13202)
f=np.fft.fftfreq(n)*n; rr=np.hypot(f[:,None],f[None,:])
def field(lo,hi):
    a=np.fft.ifft2(np.fft.fft2(rng.normal(size=(n,n)))*np.exp(-.5*(rr/hi)**2)*(1-np.exp(-.5*(rr/lo)**2))).real
    return a/max(a.std(),1e-9)
macro=field(1,9); grain=field(12,60); grit=field(65,225)
shade=6*macro+4*grain+2*grit
stone=np.maximum(0,field(24,80)-1.15)*10
pixels=np.stack([109+shade+stone,93+shade+stone,72+shade+stone],axis=-1)
height=128+8*grain+4*grit+stone
out=Path(__file__).resolve().parents[1]/'assets/textures'
Image.fromarray(np.clip(pixels,0,255).astype('uint8'),'RGB').save(out/'jungle-soil.png',optimize=True)
Image.fromarray(np.clip(height,0,255).astype('uint8'),'L').save(out/'jungle-soil-height.png',optimize=True)
