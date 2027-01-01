#!/usr/bin/env python3
# 3D-2b-3-5e-2: Auswertung der Bildprobe der Boost-Lanze (WebGPU, Verfolger, Cinder, Schlüssel 25).
# Aufruf: lanze_5e2.py <Ordner> [<Ausgabeordner>] [<Ansicht>]   (Ansicht: chase (Standard) oder mont)
# Eingabe: Ordner mit jet_<marke>_webgpu_<zustand>_<ansicht>_25.png, Marken l5before (Stand 2de9ef3, ohne Lanzenterm)
# und l5after (Stand b6ee7ba), Zustaende run (Boost 0) und boost (Boost 1). Erzeugt von /root/l5e2.sh (GPU-Rechner).
# Abnahme (Bericht 3D-2b, Abschnitt 3D-2b-3-5e-0, Punkte 1 und 2):
#   1. Boost 0: nachher gegen vorher HOECHSTENS 2 Pixel Unterschied.
#   2. Boost 1: sichtbar = Pixel mit mehr als 2 % Unterschied (Kanalunterschied > 5 von 255) gegen "ohne Lanze" (= vorher);
#      Ausbrennen (Definition 3D-2b-2: alle drei Kanaele >= 250) Zusatz nachher minus vorher HOECHSTENS 0,5 Prozentpunkte,
#      ganzes Bild und unterer Teil (ab 30 % Hoehe).
# Exit 0 nur, wenn alle Grenzen eingehalten sind und die Lanze wirkt (Unterschied bei Boost 1 ist nicht 0).
import os
import sys
from PIL import Image, ImageChops

MAX_PIX_BOOST0 = 2
THR = 5  # 2 % von 255 = 5,1: "mehr als 2 %" heisst Kanalunterschied >= 6
LIMIT_BURN = 0.5


def load(d, mark, state, view='chase'):
    p = os.path.join(d, 'jet_%s_webgpu_%s_%s_25.png' % (mark, state, view))
    if not os.path.exists(p):
        raise SystemExit('FEHLT: ' + p)
    return Image.open(p).convert('RGB')


def maxdiff(a, b):
    r, g, bl = ImageChops.difference(a, b).split()
    return ImageChops.lighter(ImageChops.lighter(r, g), bl)


def count_over(mx, thr):
    h = mx.histogram()
    return sum(h[thr + 1:])


def burn(im):
    r, g, b = im.split()
    m = ImageChops.darker(ImageChops.darker(r, g), b)
    y0 = int(im.height * 0.30)
    h = m.histogram()
    hu = m.crop((0, y0, im.width, im.height)).histogram()
    return 100.0 * sum(h[250:]) / (im.width * im.height), 100.0 * sum(hu[250:]) / (im.width * (im.height - y0))


def main(d, mapdir=None, view='chase'):
    ok = True
    pf = os.environ.get('MARK', 'l5')  # Marke: l5 (ein Strahl, Harness-Standard) oder l5all (jetAll: jedes Triebwerk)
    rb, ra = load(d, pf + 'before', 'run', view), load(d, pf + 'after', 'run', view)
    bb, ba = load(d, pf + 'before', 'boost', view), load(d, pf + 'after', 'boost', view)
    print('Ansicht: %s' % view)
    n = ra.width * ra.height
    print('Bildgroesse %dx%d = %d Pixel' % (ra.width, ra.height, n))

    m0 = maxdiff(rb, ra)
    any0 = count_over(m0, 0)
    print('\n[1] Boost 0 (Kontrolle), nachher gegen vorher:')
    print('    Pixel mit irgendeinem Unterschied: %d (Grenze %d)  |  groesster Kanalunterschied: %d' % (any0, MAX_PIX_BOOST0, m0.getextrema()[1]))
    if any0 > MAX_PIX_BOOST0:
        ok = False
        print('    VERLETZT')

    m1 = maxdiff(bb, ba)
    vis = count_over(m1, THR)
    anyb = count_over(m1, 0)
    print('\n[2] Boost 1, nachher (mit Lanze) gegen vorher (ohne Lanze):')
    print('    Pixel mit Unterschied > 2 %%: %d (%.4f %% des Bildes)  |  irgendein Unterschied: %d  |  groesster Kanalunterschied: %d' % (vis, 100.0 * vis / n, anyb, m1.getextrema()[1]))
    bbox = m1.point(lambda v: 255 if v > THR else 0).getbbox()
    print('    Rechteck der geaenderten Pixel (x0,y0,x1,y1): %s' % (bbox,))
    if vis == 0:
        ok = False
        print('    KEIN UNTERSCHIED: die Lanze wirkt im Bild nicht')

    (bg_b, bu_b), (bg_a, bu_a) = burn(bb), burn(ba)
    dz, du = bg_a - bg_b, bu_a - bu_b
    print('\n[3] Ausbrennen (alle Kanaele >= 250), Boost 1:')
    print('    ganzes Bild: vorher %.4f %%, nachher %.4f %%, Zusatz %+.4f Prozentpunkte' % (bg_b, bg_a, dz))
    print('    unten (ab 30 %% Hoehe): vorher %.4f %%, nachher %.4f %%, Zusatz %+.4f Prozentpunkte  (Grenze %.1f)' % (bu_b, bu_a, du, LIMIT_BURN))
    if dz > LIMIT_BURN or du > LIMIT_BURN:
        ok = False
        print('    VERLETZT')
    (rg_b, ru_b), (rg_a, ru_a) = burn(rb), burn(ra)
    print('    (Kontrolle Boost 0: vorher %.4f %%, nachher %.4f %%)' % (rg_b, rg_a))

    if mapdir:
        os.makedirs(mapdir, exist_ok=True)
        w, h = ba.width // 2, ba.height // 2
        amp = m1.point(lambda v: min(255, v * 6)).convert('RGB')
        sheet = Image.new('RGB', (w * 3, h))
        for i, im in enumerate((bb, ba, amp)):
            sheet.paste(im.resize((w, h)), (i * w, 0))
        sheet.save(os.path.join(mapdir, 'lanze_5e2_%s%s_paar.jpg' % (pf if pf != 'l5' else '', view)), quality=78)
        if bbox:
            pad = 40
            box = (max(0, bbox[0] - pad), max(0, bbox[1] - pad), min(ba.width, bbox[2] + pad), min(ba.height, bbox[3] + pad))
            cw, ch = box[2] - box[0], box[3] - box[1]
            s = min(1.0, 900.0 / (cw * 2))
            ww, hh = int(cw * s), int(ch * s)
            crop = Image.new('RGB', (ww * 2, hh))
            crop.paste(bb.crop(box).resize((ww, hh)), (0, 0))
            crop.paste(ba.crop(box).resize((ww, hh)), (ww, 0))
            crop.save(os.path.join(mapdir, 'lanze_5e2_%s%s_ausschnitt.jpg' % (pf if pf != 'l5' else '', view)), quality=82)
    print('\nErgebnis: ' + ('EINGEHALTEN' if ok else 'VERLETZT'))
    return ok


if __name__ == '__main__':
    sys.exit(0 if main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None, sys.argv[3] if len(sys.argv) > 3 else 'chase') else 1)
