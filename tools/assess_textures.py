"""Optional offline lossless WebP assessment; pip install Pillow. No asset mutation."""
from pathlib import Path
from io import BytesIO
from PIL import Image, ImageChops
root=Path(__file__).resolve().parents[1]
total=encoded=0
for path in sorted((root/'assets/textures').glob('*.png')):
    with Image.open(path) as img:
        original=img.convert('RGBA')
        out=BytesIO()
        original.save(out,format='WEBP',lossless=True,quality=100,method=6,exact=True)
        size=out.tell();out.seek(0)
        with Image.open(out) as restored:
            diff=ImageChops.difference(original,restored.convert('RGBA'))
            assert all(v is None for v in (channel.getbbox() for channel in diff.split())),path
        old=path.stat().st_size
        total+=old;encoded+=size
        print(f'{path.name}: {old} -> {size} bytes ({100*(1-size/old):+.1f}%)')
print(f'TOTAL {total} -> {encoded} bytes ({100*(1-encoded/total):+.1f}%), pixel equality verified; no files changed.')
