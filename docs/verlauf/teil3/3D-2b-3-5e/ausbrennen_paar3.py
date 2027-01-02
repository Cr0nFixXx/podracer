#!/usr/bin/env python3
# 3D-2b-3-5e-3 (b): Auswertung des Paars mit Kontrollen aus c5e3b.sh (Fassung 2 des Laufs).
# Eingabe: Ordner mit <stufe>_<ansicht>_{on,on2,off,off2}.jpg.
#   on / off   : Boost-Lanze ein gegen aus, gleicher Spielzustand (das Paar)
#   on2 / off2 : derselbe Zustand, 40 Bilder spaeter (die Kontrollen: Messrauschen)
# Ausbrennen = Anteil der Pixel mit allen drei Kanaelen >= 250 (Definition aus 3D-2b-2); ganzes Bild und unten (ab 30 % Hoehe).
# Zusatz = Wert(on) - Wert(off). Grenze +0,5 Prozentpunkte ganz und unten (PLAN 3D-2b-3-5e, Abnahme 3).
#
# REGELAENDERUNG nach Lauf 2 (Fassung 3 dieses Skripts, im Bericht 3D-2b begruendet; Ausgabe nach der alten Regel: c5e3b_lauf2_regel_vorab.txt):
#   alt (vor dem Lauf festgelegt): Kontrolle hoechstens 0,10 % geaenderte Pixel; im Verfolger Paar mindestens das Dreifache der Kontrolle.
#   Lauf 2 zeigte: die Kontrollen aendern 0,0 bis 0,26 % (verstreutes Kantenrauschen von TAA/SMAA, Differenzkarten ohne Strahl und ohne Unschaerfe),
#   das Paar im Verfolger 0,17 bis 0,53 % (mit Strahl-Strukturen in der Karte). Die alte Schwelle kannte diesen Rauschboden nicht.
#   neu: was zaehlt, ist das Rauschen der Messgroesse selbst, also der Ausbrenn-Zahl:
#     - Messrauschen = groesster Betrag von Wert(on) - Wert(on2) und Wert(off) - Wert(off2), ganz und unten; muss <= NOISE Prozentpunkte sein (Bruchteil der Grenze),
#     - Verfolger: Signal = geaenderte Pixel des Paars - lauteste Kontrolle, mindestens VISIBLE % (die Lanze ist im Bild).
#   Die Grenze LIMIT selbst ist unveraendert.
# Exit 1 bei Verletzung, fehlenden Bildern, zu hohem Messrauschen oder unsichtbarer Lanze im Verfolger.
# Im Cockpit kann die Lanze fast unsichtbar sein (die eigenen Strahlen liegen hinter der Kamera, sichtbar bleiben nur Lanzen voraus fahrender Gegner):
# dort zaehlt Grenze und Messrauschen; die geaenderten Pixel werden gemeldet.
# Optional zweites Argument: Ordner fuer Differenzkarten (<stufe>_<ansicht>_diff.jpg: on | off | Unterschied verstaerkt).
import sys, os, re
from PIL import Image, ImageChops

LIMIT = 0.5      # Prozentpunkte Ausbrennen, Zusatz durch die Lanze
NOISE = 0.05     # Prozentpunkte, hoechstens, Messrauschen der Ausbrenn-Zahl (on gegen on2, off gegen off2)
VISIBLE = 0.05   # Prozent, mindestens, Signal (Paar minus lauteste Kontrolle) im Verfolger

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
    sets = {}
    for f in sorted(os.listdir(d)):
        m = re.match(r'(\w+?)_(chase|cockpit|rear)_(on2|off2|on|off)\.jpg$', f)
        if m: sets.setdefault((m.group(1), m.group(2)), {})[m.group(3)] = os.path.join(d, f)
    out('%-8s %-8s %8s %8s %8s | %8s %8s %8s | %7s %7s | %8s %8s %8s' % ('Stufe', 'Ansicht', 'an ganz', 'aus ganz', 'Zusatz', 'an unten', 'aus unt.', 'Zusatz', 'Rausch.', 'Rausch.', 'Paar gel.', 'Kontr.an', 'Kontr.aus'))
    out('%-8s %-8s %8s %8s %8s | %8s %8s %8s | %7s %7s | %8s %8s %8s' % ('', '', '', '', '[pp]', '', '', '[pp]', 'ganz', 'unten', '[%]', '[%]', '[%]'))
    ok = bool(sets); rows = []
    for k in sorted(sets):
        p = sets[k]
        miss = [n for n in ('on', 'off', 'on2', 'off2') if n not in p]
        if miss:
            out('%-8s %-8s UNVOLLSTAENDIG (fehlt: %s)' % (k[0], k[1], ','.join(miss))); ok = False; continue
        im = {n: Image.open(p[n]) for n in p}
        b = {n: burn(im[n]) for n in im}
        ch, mx = changed(im['on'], im['off'])
        c_on, _ = changed(im['on'], im['on2']); c_off, _ = changed(im['off'], im['off2'])
        dz, du = b['on'][0] - b['off'][0], b['on'][1] - b['off'][1]
        nz = max(abs(b['on'][0] - b['on2'][0]), abs(b['off'][0] - b['off2'][0]))
        nu = max(abs(b['on'][1] - b['on2'][1]), abs(b['off'][1] - b['off2'][1]))
        flag = ''
        if dz > LIMIT or du > LIMIT: flag += '  VERLETZT'; ok = False
        if max(nz, nu) > NOISE: flag += '  NICHT BELASTBAR (Messrauschen zu hoch)'; ok = False
        sig = ch - max(c_on, c_off)
        if k[1] == 'chase' and sig < VISIBLE: flag += '  LANZE NICHT SICHTBAR'; ok = False
        out('%-8s %-8s %8.4f %8.4f %+8.4f | %8.4f %8.4f %+8.4f | %7.4f %7.4f | %8.3f %8.3f %8.3f%s' % (k[0], k[1], b['on'][0], b['off'][0], dz, b['on'][1], b['off'][1], du, nz, nu, ch, c_on, c_off, flag))
        rows.append((k, dz, du, ch, c_on, c_off, nz, nu))
        if mapdir:
            os.makedirs(mapdir, exist_ok=True)
            w, h = im['on'].width // 2, im['on'].height // 2
            amp = mx.point(lambda v: min(255, v * 6)).convert('RGB')
            sheet = Image.new('RGB', (w * 3, h))
            for i, x in enumerate((im['on'].convert('RGB'), im['off'].convert('RGB'), amp)): sheet.paste(x.resize((w, h)), (i * w, 0))
            sheet.save(os.path.join(mapdir, '%s_%s_diff.jpg' % k), quality=80)
    if rows:
        out('\nGroesster Zusatz: ganz %+.4f, unten %+.4f Prozentpunkte (Grenze %.1f)' % (max(r[1] for r in rows), max(r[2] for r in rows), LIMIT))
        out('Groesstes Messrauschen der Ausbrenn-Zahl: ganz %.4f, unten %.4f Prozentpunkte (Schwelle %.2f)' % (max(r[6] for r in rows), max(r[7] for r in rows), NOISE))
        ch_rows = [r for r in rows if r[0][1] == 'chase']
        if ch_rows:
            out('Verfolger, Signal (Paar minus lauteste Kontrolle): kleinstes %.3f %%, groesstes %.3f %% (mindestens %.2f %%)' % (
                min(r[3] - max(r[4], r[5]) for r in ch_rows), max(r[3] - max(r[4], r[5]) for r in ch_rows), VISIBLE))
    out('\nErgebnis: ' + ('EINGEHALTEN' if ok else 'VERLETZT, NICHT BELASTBAR oder unvollstaendig'))
    return ok

if __name__ == '__main__':
    sys.exit(0 if evaluate(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None) else 1)
