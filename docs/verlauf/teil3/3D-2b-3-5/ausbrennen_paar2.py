#!/usr/bin/env python3
# 3D-2b-3-5a: Auswertung des ECHTEN Paars aus jets_5a2.sh (gleicher Spielzustand, Strahl an gegen aus).
# Eingabe: Ordner mit <stufe>_<ansicht>_on.jpg und <stufe>_<ansicht>_off.jpg.
# Ausbrennen = Anteil der Pixel mit allen drei Kanaelen >= 250 (Definition aus 3D-2b-2); ganzes Bild und unterer Teil (ab 30 % Hoehe).
# Zusatz durch den Strahl = Wert(an) - Wert(aus), je Stufe und Ansicht. Exit 1, wenn ein Zusatz (ganz oder unten) ueber 0,5 Prozentpunkten
# liegt, wenn eine Haelfte eines Paars fehlt, oder wenn "an" und "aus" gleich sind (Pixeldifferenz 0 = der Schalter wirkte nicht).
# Zusaetzlich: Anteil der Pixel, die sich zwischen an und aus unterscheiden (Kanalunterschied > 24), als Wirkungsbeweis.
# Optional zweites Argument: Ordner fuer Differenzkarten (<stufe>_<ansicht>_diff.jpg: an | aus | Unterschied verstaerkt).
import sys, os, re
from PIL import Image, ImageChops

LIMIT = 0.5

def burn(im):
    r, g, b = im.convert('RGB').split()
    m = ImageChops.darker(ImageChops.darker(r, g), b)
    h = m.histogram(); y0 = int(im.height * 0.30)
    hu = m.crop((0, y0, im.width, im.height)).histogram()
    return 100.0 * sum(h[250:]) / (im.width * im.height), 100.0 * sum(hu[250:]) / (im.width * (im.height - y0))

def changed(a, b, thr=24):
    d = ImageChops.difference(a.convert('RGB'), b.convert('RGB'))
    mx = ImageChops.lighter(ImageChops.lighter(*d.split()[:2]), d.split()[2])
    h = mx.histogram()
    return 100.0 * sum(h[thr + 1:]) / (a.width * a.height), mx

def evaluate(d, mapdir=None, out=print):
    pairs = {}
    for f in sorted(os.listdir(d)):
        m = re.match(r'(\w+?)_(chase|cockpit|rear)_(on|off)\.jpg$', f)
        if m: pairs.setdefault((m.group(1), m.group(2)), {})[m.group(3)] = os.path.join(d, f)
    out('%-8s %-8s %9s %9s %9s | %9s %9s %9s | %10s' % ('Stufe', 'Ansicht', 'an ganz', 'aus ganz', 'Zusatz', 'an unten', 'aus unten', 'Zusatz', 'geaendert'))
    ok = bool(pairs); rows = []
    for k in sorted(pairs):
        p = pairs[k]
        if 'on' not in p or 'off' not in p:
            out('%-8s %-8s UNVOLLSTAENDIG (%s)' % (k[0], k[1], ','.join(p))); ok = False; continue
        a, b = Image.open(p['on']), Image.open(p['off'])
        (ag, au), (bg, bu) = burn(a), burn(b)
        ch, mx = changed(a, b)
        dz, du = ag - bg, au - bu
        flag = ''
        if dz > LIMIT or du > LIMIT: flag = '  VERLETZT'; ok = False
        if ch == 0.0: flag += '  KEIN UNTERSCHIED'; ok = False
        out('%-8s %-8s %9.4f %9.4f %+9.4f | %9.4f %9.4f %+9.4f | %9.3f %%%s' % (k[0], k[1], ag, bg, dz, au, bu, du, ch, flag))
        rows.append((k, dz, du, ch))
        if mapdir:
            os.makedirs(mapdir, exist_ok=True)
            w, h = a.width // 2, a.height // 2
            amp = mx.point(lambda v: min(255, v * 6)).convert('RGB')
            sheet = Image.new('RGB', (w * 3, h))
            for i, im in enumerate((a.convert('RGB'), b.convert('RGB'), amp)): sheet.paste(im.resize((w, h)), (i * w, 0))
            sheet.save(os.path.join(mapdir, '%s_%s_diff.jpg' % k), quality=80)
    if rows:
        out('\nGroesster Zusatz: ganz %+.4f, unten %+.4f Prozentpunkte (Grenze %.1f)' % (max(r[1] for r in rows), max(r[2] for r in rows), LIMIT))
    out('\nErgebnis: ' + ('EINGEHALTEN' if ok else 'VERLETZT oder unvollstaendig'))
    return ok

if __name__ == '__main__':
    sys.exit(0 if evaluate(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None) else 1)
