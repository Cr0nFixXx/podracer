#!/usr/bin/env python3
# 3D-2b-3-5a: Karte der Pixel mit allen drei Kanaelen >= 250 (magenta eingefaerbt), Ansicht Verfolger, vier Stufen nebeneinander.
# Aufruf: python3 ausbrennen_karte.py <Ordner mit den Aufnahmen> <Ausgabe.jpg> [Backend gpu|webgl] [Ansicht chase]
import sys, os
from PIL import Image, ImageChops, ImageDraw, ImageFont
d, out = sys.argv[1], sys.argv[2]
be = sys.argv[3] if len(sys.argv) > 3 else 'gpu'
view = sys.argv[4] if len(sys.argv) > 4 else 'chase'
levels = [l for l in ('low', 'high', 'ultra', 'extreme') if os.path.exists(f'{d}/{be}_{l}_{view}.jpg')]
try: F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15)
except Exception: F = ImageFont.load_default()
pw, ph, bar = 480, 270, 26
im = Image.new('RGB', (pw * len(levels), ph + bar), (14, 18, 24)); dr = ImageDraw.Draw(im)
for i, l in enumerate(levels):
    src = Image.open(f'{d}/{be}_{l}_{view}.jpg').convert('RGB')
    r, g, b = src.split()
    m = ImageChops.darker(ImageChops.darker(r, g), b).point(lambda v: 255 if v >= 250 else 0)
    pct = 100.0 * m.histogram()[255] / (src.width * src.height)
    mag = Image.new('RGB', src.size, (255, 0, 200))
    dim = src.point(lambda v: int(v * 0.55))              # Bild abgedunkelt, damit die Markierung auffaellt
    marked = Image.composite(mag, dim, m.filter(__import__('PIL.ImageFilter', fromlist=['x']).MaxFilter(5)))
    im.paste(marked.resize((pw, ph), Image.LANCZOS), (i * pw, bar))
    dr.text((i * pw + 8, 4), f'{l}: {pct:.3f} % >=250', fill=(220, 230, 240), font=F)
im.save(out, 'JPEG', quality=82, optimize=True, progressive=True)
print(out, os.path.getsize(out) // 1024, 'kB', levels)
