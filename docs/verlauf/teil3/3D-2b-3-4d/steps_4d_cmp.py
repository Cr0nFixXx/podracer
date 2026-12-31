#!/usr/bin/env python3
# 3D-2b-3-4d: Vorher/Nachher-Vergleich der Strahlbilder (Ausgabe von steps_4d.sh). Kein exakter Vergleich: der Schrittabstand ändert sich absichtlich.
# Je Bildpaar (Backend, Zustand, Ansicht, Racer):
#   diff>8   Anteil der Pixel, deren größter Kanalunterschied über 8 von 255 liegt (Prozent des Bildes)
#   mean     mittlerer Betrag des Unterschieds über diese Pixel
#   max      größter Kanalunterschied im Bild
#   HP v/n   Hochpass-Energie vorher / nachher (Bild minus Bild mit Gauß 1,5 px, mittlerer Betrag): Maß für Rauschen; Verhältnis nachher/vorher
#   >=250    Anteil der Pixel mit allen drei Kanälen >= 250 (Ausbrennen) vorher / nachher
# Exit 1, wenn das Verhältnis der Hochpass-Energie über 1,05 liegt (Rauschen im Strahl) oder das Ausbrennen nachher über 0,5 % (Grenze aus 3D-2b-2) oder ein Bild fehlt.
import glob, os, re, sys
import numpy as np
from PIL import Image, ImageFilter

D = '/root/out'


def load(f):
    return np.asarray(Image.open(f).convert('RGB')).astype(np.float32)


def hp(a):
    blur = np.asarray(Image.fromarray(a.astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5))).astype(np.float32)
    return float(np.abs(a - blur).mean())


rows, bad, worst_ratio, worst_burn = [], 0, 0.0, 0.0
print('%-7s %-4s %-5s %-5s %3s | %7s %6s %4s | %7s %7s %6s | %8s %8s' % ('Backend', 'Prob', 'Zust.', 'Ans.', 'Rac', 'diff>8%', 'mean', 'max', 'HP vor', 'HP nach', 'Verh.', '>=250 v', '>=250 n'))
for kind in ('s', 'g'):
    for fa in sorted(glob.glob(f'{D}/jet_{kind}0d_*.png')):
        fb = fa.replace(f'jet_{kind}0d_', f'jet_{kind}1d_')
        m = re.match(rf'.*/jet_{kind}0d_(\w+)_(\w+)_(\w+)_(\d+)\.png', fa)
        if not m:
            continue
        be, st, v, rid = m.groups()
        if not os.path.exists(fb):
            print('FEHLT', fb); bad += 1; continue
        a, b = load(fa), load(fb)
        if a.shape != b.shape:
            print('GROESSE verschieden', fa, a.shape, b.shape); bad += 1; continue
        d = np.abs(a - b).max(axis=2)
        sel = d > 8
        share = 100.0 * sel.mean()
        mean = float(d[sel].mean()) if sel.any() else 0.0
        ha, hb = hp(a), hp(b)
        ratio = hb / ha if ha > 0 else 1.0
        ba, bb = 100.0 * (a.min(axis=2) >= 250).mean(), 100.0 * (b.min(axis=2) >= 250).mean()
        worst_ratio, worst_burn = max(worst_ratio, ratio), max(worst_burn, bb)
        print('%-7s %-4s %-5s %-5s %3s | %7.3f %6.1f %4d | %7.4f %7.4f %6.3f | %7.4f%% %7.4f%%' % (be, kind, st, v, rid, share, mean, d.max(), ha, hb, ratio, ba, bb))
        rows.append((be, kind, st, v, rid, share, ratio, bb))
print()
print('Bildpaare: %d, fehlend/ungleich: %d' % (len(rows), bad))
print('groesstes Verhaeltnis der Hochpass-Energie (nachher/vorher): %.3f  (Grenze 1,05)' % worst_ratio)
print('groesstes Ausbrennen nachher: %.4f %%  (Grenze 0,5 %%)' % worst_burn)
ok = bad == 0 and len(rows) > 0 and worst_ratio <= 1.05 and worst_burn <= 0.5
print('ERGEBNIS:', 'BESTANDEN' if ok else 'NICHT BESTANDEN')
sys.exit(0 if ok else 1)
