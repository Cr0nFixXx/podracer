#!/usr/bin/env python3
# 3D-2b-3-5a: Karte der Pixel >= 250 (magenta) fuer das Paar jets=0 / jets=2 und den Fall Schaden. Eingabe: Ordner von jets_5a.sh, Ausgabe: JPEG.
import sys, os
from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageFilter
d, out = sys.argv[1], sys.argv[2]
items = [('ultra_j0_r1_chase.jpg', 'jets=0 (alte Flammen)'), ('ultra_j2_r1_chase.jpg', 'jets=2 (neuer Strahl)'), ('ultra_j2_r1_chase_schaden.jpg', 'jets=2, Schaden hp 10/10')]
try: F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15)
except Exception: F = ImageFont.load_default()
pw, ph, bar = 520, 292, 26
im = Image.new('RGB', (pw * len(items), ph + bar), (14, 18, 24)); dr = ImageDraw.Draw(im)
for i, (f, label) in enumerate(items):
    src = Image.open(os.path.join(d, f)).convert('RGB'); r, g, b = src.split()
    m = ImageChops.darker(ImageChops.darker(r, g), b).point(lambda v: 255 if v >= 250 else 0)
    pct = 100.0 * m.histogram()[255] / (src.width * src.height)
    marked = Image.composite(Image.new('RGB', src.size, (255, 0, 200)), src.point(lambda v: int(v * 0.6)), m.filter(ImageFilter.MaxFilter(5)))
    im.paste(marked.resize((pw, ph), Image.LANCZOS), (i * pw, bar))
    dr.text((i * pw + 8, 4), f'{label}: {pct:.3f} %', fill=(220, 230, 240), font=F)
im.save(out, 'JPEG', quality=82, optimize=True, progressive=True); print(out, os.path.getsize(out) // 1024, 'kB')
