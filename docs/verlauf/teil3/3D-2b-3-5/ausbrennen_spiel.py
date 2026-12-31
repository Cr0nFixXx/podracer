#!/usr/bin/env python3
# 3D-2b-3-5a: Ausbrennen im echten Spiel. Anteil der Pixel mit allen drei Kanaelen >= 250 (Definition aus 3D-2b-2 und steps_4d_cmp.py),
# Grenze 0,5 %. Eingabe: Ordner mit den Aufnahmen von jets_3c1.sh (<backend>_<stufe>_<ansicht>.jpg). Nur Pillow, kein numpy.
# Aufruf: python3 ausbrennen_spiel.py <Ordner>      Exit 1, wenn ein Bild ueber der Grenze liegt oder keins gefunden wurde.
import sys, os, re
from PIL import Image, ImageChops
GRENZE = 0.5
def burn(path):
    im = Image.open(path).convert('RGB')
    r, g, b = im.split()
    m = ImageChops.darker(ImageChops.darker(r, g), b)       # kleinster Kanal je Pixel
    h = m.histogram()
    ganz = 100.0 * sum(h[250:]) / (im.width * im.height)
    # unterer Bildteil (ab 30 % der Hoehe): dort sind Pods und Strahlen, die Sonnenscheibe steht im Himmel darueber
    y0 = int(im.height * 0.30)
    hu = m.crop((0, y0, im.width, im.height)).histogram()
    unten = 100.0 * sum(hu[250:]) / (im.width * (im.height - y0))
    return (ganz, unten), im.size
d = sys.argv[1]
rows = []
for f in sorted(os.listdir(d)):
    m = re.match(r'(gpu|webgl)_(\w+?)_(start|chase|cockpit|rear)\.jpg$', f)
    if m: rows.append((m.group(1), m.group(2), m.group(3), burn(os.path.join(d, f))))
order = {'low':0,'medium':1,'high':2,'ultra':3,'extreme':4}
rows.sort(key=lambda r: (r[0], order.get(r[1], 9), r[2]))
print('%-6s %-8s %-8s %12s %14s  %s' % ('Backend', 'Stufe', 'Ansicht', 'ganz [%]', 'unten 70 [%]', 'Groesse'))
worst, worst_u = {}, {}
for be, lv, v, ((p, pu), sz) in rows:
    print('%-6s %-8s %-8s %12.4f %14.4f  %dx%d' % ('WebGPU' if be == 'gpu' else 'WebGL2', lv, v, p, pu, sz[0], sz[1]))
    worst[v] = max(worst.get(v, 0), p); worst_u[v] = max(worst_u.get(v, 0), pu)
print()
for v in ('start', 'chase', 'cockpit', 'rear'):
    if v in worst: print('groesstes Ausbrennen %-8s ganz %.4f %%   unten 70 %% %.4f %%' % (v, worst[v], worst_u[v]))
allmax = max(worst.values()) if worst else -1
allmax_u = max(worst_u.values()) if worst_u else -1
print('Grenze %.1f %% ganzes Bild:   %s' % (GRENZE, 'EINGEHALTEN' if 0 <= allmax <= GRENZE else 'VERLETZT oder keine Bilder'))
print('Grenze %.1f %% unterer Teil: %s' % (GRENZE, 'EINGEHALTEN' if 0 <= allmax_u <= GRENZE else 'VERLETZT oder keine Bilder'))
sys.exit(0 if 0 <= allmax <= GRENZE else 1)       # Exit richtet sich nach dem strengen Mass (ganzes Bild)
