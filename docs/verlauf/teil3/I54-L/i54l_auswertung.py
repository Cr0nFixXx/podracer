#!/usr/bin/env python3
# I54-L: Auswertung der Bildprobe der Fahnenlaenge (Aufruf: i54l_auswertung.py <Ordner mit jet_i54l*_webgpu_*_25.png> <Ausgabe.jpg>).
# Fahne = Pixel mit Kanalunterschied > 5 von 255 gegen die Kontrolle ohne Strahl (i54lnojet). Gemeldet: Zahl der Pixel, Rahmen (Breite x Hoehe), Verhaeltnis nachher / vorher.
import os, sys
from PIL import Image, ImageChops
d, out = sys.argv[1], sys.argv[2]
def load(tag, st, v): return Image.open(os.path.join(d, 'jet_%s_webgpu_%s_%s_25.png' % (tag, st, v))).convert('RGB')
def mask(img, ctl):
    r, g, b = ImageChops.difference(img, ctl).split()
    m = ImageChops.lighter(ImageChops.lighter(r, g), b).point(lambda x: 255 if x > 5 else 0)
    return m
rows = []; print('Ansicht Zustand | vorher: Pixel Rahmen | nachher: Pixel Rahmen | Verhaeltnis Pixel, Breite, Hoehe')
for v in ('chase', 'mont'):
    for st in ('run', 'boost'):
        ctl = load('i54lnojet', st, v); res = {}
        for t in ('before', 'after'):
            img = load('i54l' + t, st, v); m = mask(img, ctl); bb = m.getbbox(); n = sum(1 for x in m.getdata() if x)
            res[t] = (n, bb, m, img)
        nb, bb0, _, ib = res['before']; na, bb1, _, ia = res['after']
        w0, h0 = (bb0[2] - bb0[0], bb0[3] - bb0[1]) if bb0 else (0, 0); w1, h1 = (bb1[2] - bb1[0], bb1[3] - bb1[1]) if bb1 else (0, 0)
        print('%-5s %-5s | %7d %4dx%-4d | %7d %4dx%-4d | %.3f  %.3f  %.3f' % (v, st, nb, w0, h0, na, w1, h1, na / nb if nb else 0, w1 / w0 if w0 else 0, h1 / h0 if h0 else 0))
        rows.append((v, st, ib, ia))
# Bildpaar (vorher | nachher) je Zeile, verkleinert
W = 640; H = 360; sheet = Image.new('RGB', (2 * W, len(rows) * H))
for k, (v, st, ib, ia) in enumerate(rows):
    sheet.paste(ib.resize((W, H)), (0, k * H)); sheet.paste(ia.resize((W, H)), (W, k * H))
sheet.save(out, quality=72)
print('Bild:', out, os.path.getsize(out), 'Bytes')
