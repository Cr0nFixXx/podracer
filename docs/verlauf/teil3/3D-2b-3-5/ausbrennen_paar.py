#!/usr/bin/env python3
# 3D-2b-3-5a: Paarvergleich im echten Spiel. Eingabe: Ordner von jets_5a.sh mit <stufe>_j<0|2>_r<n>_chase.jpg (und *_schaden.jpg).
# Ausbrennen = Anteil der Pixel mit allen drei Kanaelen >= 250 (Definition aus 3D-2b-2). "Zusatz durch den Strahl" = Mittel(jets=2) - Mittel(jets=0)
# bei gleicher Stufe, gleichem Spielstart (Strecke, Kamera, Sonne gleich; Gegner und Banner je Start zufaellig), ganzes Bild und unterer Teil (ab 30 % Hoehe).
# Exit 1, wenn der Zusatz ueber 0,5 Prozentpunkten liegt oder Bilder fehlen.
import sys, os, re
from PIL import Image, ImageChops
def burn(path):
    im = Image.open(path).convert('RGB'); r, g, b = im.split()
    m = ImageChops.darker(ImageChops.darker(r, g), b)
    h = m.histogram(); y0 = int(im.height * 0.30)
    hu = m.crop((0, y0, im.width, im.height)).histogram()
    return 100.0 * sum(h[250:]) / (im.width * im.height), 100.0 * sum(hu[250:]) / (im.width * (im.height - y0))
d = sys.argv[1]
data = {}
for f in sorted(os.listdir(d)):
    m = re.match(r'(\w+?)_j(\d)_r(\d)_(chase|chase_schaden|cockpit_schaden)\.jpg$', f)
    if m: data[(m.group(1), int(m.group(2)), int(m.group(3)), m.group(4))] = burn(os.path.join(d, f))
print('%-8s %-5s %-4s %-17s %10s %14s' % ('Stufe', 'jets', 'Lauf', 'Ansicht', 'ganz [%]', 'unten 70 [%]'))
for k in sorted(data): print('%-8s %-5d %-4d %-17s %10.4f %14.4f' % (k[0], k[1], k[2], k[3], data[k][0], data[k][1]))
ok = bool(data)
for lv in sorted({k[0] for k in data}):
    mean = {}
    for j in (0, 2):
        v = [data[k] for k in data if k[0] == lv and k[1] == j and k[3] == 'chase']
        if not v: ok = False; continue
        mean[j] = (sum(x[0] for x in v) / len(v), sum(x[1] for x in v) / len(v), len(v))
    if len(mean) == 2:
        dz, du = mean[2][0] - mean[0][0], mean[2][1] - mean[0][1]
        print('\n%s: jets=0 ganz %.4f / unten %.4f (n=%d)   jets=2 ganz %.4f / unten %.4f (n=%d)' % (lv, mean[0][0], mean[0][1], mean[0][2], mean[2][0], mean[2][1], mean[2][2]))
        print('%s: Zusatz durch den Strahl: ganz %+.4f Prozentpunkte, unten %+.4f Prozentpunkte (Grenze 0,5)' % (lv, dz, du))
        ok = ok and dz <= 0.5 and du <= 0.5
print('\nErgebnis:', 'EINGEHALTEN' if ok else 'VERLETZT oder unvollstaendig')
sys.exit(0 if ok else 1)
