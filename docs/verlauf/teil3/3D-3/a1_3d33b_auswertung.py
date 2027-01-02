#!/usr/bin/env python3
# 3D-3-3b, A1: Pixelvergleich der Paare aus a1_3d33b.sh. Aufruf: python3 a1_3d33b_auswertung.py <Bilderordner> <stufe> [<stufe> ...]
# Je Paar: Pixel mit irgendeinem Kanalunterschied (exakt), Pixel mit Unterschied ueber 8 von 255, groesster Kanalunterschied.
# Urteil: A1 (i) nach_h0 gegen vor1 und (ii) nach_h1z0 gegen nach_h0z0 muessen **0 Pixel exakt** ergeben; die Rauschband-Paare stehen zum Vergleich daneben.
# Die Gegenprobe nach_h1 gegen nach_h0 muss sich UNTERSCHEIDEN (sonst ist die Probe leer: dann ist kein Flimmern im Bild). Exit 1, wenn A1 verfehlt ist.
import os, sys
import numpy as np
from PIL import Image

D = sys.argv[1]
levels = sys.argv[2:] or ['high']


def load(f):
    return np.asarray(Image.open(f).convert('RGB')).astype(np.int16)


def cmp(a, b):
    if not (os.path.exists(a) and os.path.exists(b)):
        return None
    x, y = load(a), load(b)
    if x.shape != y.shape:
        return ('GROESSE', x.shape, y.shape)
    d = np.abs(x - y).max(axis=2)
    return int((d > 0).sum()), int((d > 8).sum()), int(d.max()), x.shape[0] * x.shape[1]


PAIRS = [
    ('Rauschband Vorher gegen Vorher', 'vor2', 'vor1', 'noise'),
    ('Rauschband Nachher (h0 z0 zweimal)', 'nach_h0z0b', 'nach_h0z0', 'noise'),
    ('A1 (i)  nach_h0 gegen vor1', 'nach_h0', 'vor1', 'a1'),
    ('A1 (i)  nach_h0 gegen vor2', 'nach_h0', 'vor2', 'a1'),
    ('A1 (ii) nach_h1z0 gegen nach_h0z0', 'nach_h1z0', 'nach_h0z0', 'a1'),
    ('Gegenprobe nach_h1 gegen nach_h0 (soll != 0)', 'nach_h1', 'nach_h0', 'probe'),
]
bad = 0
for lv in levels:
    print(f'=== Stufe {lv} ===')
    print('%-50s %10s %9s %5s %9s' % ('Paar', 'exakt!=0', '>8', 'max', 'Bild'))
    for name, a, b, kind in PAIRS:
        r = cmp(f'{D}/{lv}_{a}.jpg', f'{D}/{lv}_{b}.jpg')
        if r is None:
            print('%-50s FEHLT' % name); bad += 1; continue
        if r[0] == 'GROESSE':
            print('%-50s GROESSE verschieden %s %s' % (name, r[1], r[2])); bad += 1; continue
        ex, gt8, mx, n = r
        flag = ''
        if kind == 'a1' and ex != 0:
            flag = '  <-- A1 VERFEHLT'; bad += 1
        if kind == 'probe' and ex == 0:
            flag = '  <-- Probe leer (kein Flimmern im Bild?)'
        print('%-50s %10d %9d %5d %9d%s' % (name, ex, gt8, mx, n, flag))
print()
print('ERGEBNIS A1:', 'BESTANDEN' if bad == 0 else f'NICHT BESTANDEN ({bad} Befund(e))')
sys.exit(0 if bad == 0 else 1)
