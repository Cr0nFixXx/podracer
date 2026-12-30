# Vier Saele fuer die Haupttunnel von Ando Prime (2LR, Sitzung 50, 29.12.2026). Alles eigene Entwuerfe.
#
#   blender -b -P tools/blender/fels.py -- <fels.json> --only firn,stufen,klemm,zapfen [--bild /ordner] [--fein .6]
#   blender -b -P tools/blender/tatooine.py -- <tatooine.json> --only firnlicht,stufenlicht,klemmlicht,zapfenlicht      (NACH dem Fels)
#
# Bisher waren alle acht dieselbe blaue Roehre. Jetzt erzaehlt jede, wie sie entstanden ist:
#   firn    Frostspalt-Ring   Schmelzwasser hat den Gang aus dem Gletscher gespuelt: Mulden wie in einer Muschel, Jahresschichten, oben klafft eine Spalte
#   stufen  Frostspalt-Ring   eine Halle, in den Schiefer gehauen: die Decke steigt in Stufen, zwischen Wandpfeilern liegen Nischen mit Heizschlangen
#   klemm   Heulerschlucht    der Berg ist aufgerissen, schraege Schieferplatten stehen an beiden Seiten, in der Spalte darueber klemmen Bloecke
#   zapfen  Heulerschlucht    Eissaeulen, von oben und unten zusammengewachsen, tragen die Decke, dahinter leuchten die Kammern
#
# Bauweise, Lichtraum und gleiche Enden wie in gaenge.py.
import math
import numpy as np
from fels import LONG, PI, V, Stone, _h, _werkstatt, noise
from gaenge import P, _gang, arch, cage, cells, ease

W = 34.5
ring = lambda c, z: ((c - z + LONG / 2) % LONG) - LONG / 2

# ================================================================ Firngang
LF = [(5 + 2.5 * math.sin(k * 2.1), 30.6, 6 + 12 * k, (0, -1, 0), 74) for k in range(6)] + [(sx * 32.7, 1.2, 9 + 18 * k + (6 if sx > 0 else 0), (-sx * .4, .9, 0), 30) for k in range(4) for sx in (-1, 1)]


def firn():
    mid = lambda c: 5 + 3.4 * noise(c * 0, c * 0, c / 18, 5, P(18))

    def dist(a, b, c):
        hall = arch(a, b, W - .5 + 2.6 * np.maximum(0, noise(np.sign(a) * 3, b * 0, c / 18, 3, P(18))), 24.6 + 1.5 * noise(a / 16, b * 0, c / 14.4, 4, P(14.4)), 2.3) * 24
        slot = np.maximum(np.abs(a - mid(c) - .22 * (b - 25)) - 1.5 - .9 * noise(a * 0, b / 6, c / 9, 8, P(9)), 18 - b); return np.minimum(hall, slot)  # die Spalte

    def detail(a, b, c, d, st):
        u = np.arctan2(np.maximum(b, 0) * 1.37, a) * 30; shift = .4 * noise(a / 4, b / 4, c / 4.5, 13, P(4.5)); f1, f2, who = cells(u / 2.7 + shift, c / 3.0 + shift, P(3.0), 101); e1, _, _ = cells(u / .92 + shift, c / 1.0 + shift, P(1.0), 102)
        year = (b + 2.2 * noise(a / 14, b * 0, c / 18, 7, P(18)) + .08 * a) / .82; n = np.floor(year); f = year - n; thick = _h(n.astype(np.int64), np.int64(3), np.int64(1), 88)
        g = .62 * np.minimum(1, (f1 / .62) ** 2) - .5 + .16 * np.minimum(1, (e1 / .6) ** 2)  # Mulden mit scharfen Graten
        g += (.1 + .2 * thick) * np.exp(-((f - .5) / .16) ** 2) - .12 * (thick > .8) * np.exp(-((f - .1) / .08) ** 2)  # Jahresschichten, dunkler Staub liegt tiefer
        crack = np.abs(noise(a / 5, b / 5, c / 6, 31, P(6))); g -= .5 * np.exp(-(crack / .035) ** 2)
        return g + .5 * noise(a / 10, b / 9, c / 12, 6, P(12)) + .05 * noise(a / .5, b / .4, c / .5, 22, P(.5))
    return _gang('firn', .25, W, 41.0, 32.4, dist, detail, Stone(301, -6, 42, (.8, 2.0), (1.6, 5.0), LONG), .34, 7, LF, 1.6)


# ================================================================ Stufenhalle: sechs Joche von zwoelf Metern
STUFEN = [(W - .9, 11.6), (28.6, 15.2), (23.2, 18.6), (17.4, 21.8), (10.8, 24.9)]
LS = [(sx * 36.0, 4.6, 6 + 12 * k, (0, 0, 0), 15) for k in range(6) for sx in (-1, 1)] + [(0, 20.4, 12 * k, (0, 0, 0), 96) for k in range(6)]


def stufen():
    def dist(a, b, c):
        t = np.abs(a); q = np.abs(((c + 6) % 12) - 6); room = np.minimum.reduce([np.maximum(t - w + .03 * b * (n == 0), b - h) for n, (w, h) in enumerate(STUFEN)])
        room = room + 1.25 * ease((1.55 - q) / .14) * ease((b - .4) / .3); m = 6 - q; niche = np.maximum.reduce([m - 2.9, b - 8.2 + .55 * np.maximum(0, m - 1.6), t - 38.2, .7 - b, 29 - t]); return np.minimum(room, niche)

    def detail(a, b, c, d, st):
        t = np.abs(a); q = np.abs(((c + 6) % 12) - 6); row = np.floor(b / 1.04); fb = b / 1.04 - row; along = np.where(b > 11.5, a, c) / 2.0 + .5 * (row % 2) + .13 * row; j = np.floor(along); fa = along - j; rnd = _h(row.astype(np.int64), (np.floor(c / 2.0) % 36).astype(np.int64), np.sign(a).astype(np.int64) + 3, 91)
        joint = np.exp(-(np.minimum(fb, 1 - fb) * 1.04 / .05) ** 2) + np.exp(-(np.minimum(fa, 1 - fa) * 2.0 / .05) ** 2); g = -.13 * np.minimum(1, joint) + (rnd - .5) * .16 - np.where(rnd > .955, .42, 0)
        lost = ease((noise(a / 6, b / 5, c / 7.2, 5, P(7.2)) - .34) / .12); band = np.exp(-((b - 9.9) / .85) ** 2) * (t > 30); z = np.abs(((c / 2.4) % 1) - .5) * 2; k = np.abs(b - 9.9) / .85
        g += band * .2 * (np.abs(np.maximum(z, k) * 3 % 1 - .5) > .24) + .2 * (np.abs(b - 11.0) < .16) * (t > 30) + .14 * (np.abs(b - 8.7) < .12) * (t > 30)  # Fries aus ineinander gestellten Quadraten
        g -= lost * (.25 + .5 * noise(a / 1.7, b / 1.4, c / 1.8, 17, P(1.8)))
        return g + .06 * noise(a / .8, b / .6, c / .8, 21, P(.8)) + .03 * noise(a / .35, b / .3, c / .36, 22, P(.36)) + .16 * noise(a / 9, b / 9, c / 12, 6, P(12))
    return _gang('stufen', .24, W, 40.4, 27.6, dist, detail, Stone(311, -4, 36, (.6, 1.1), (1.2, 2.4), LONG), .3, 5.5, LS, .6)


# ================================================================ Klemmspalt
KLEMM = [(1.5, 25.5, 8, 4.6, .3), (-3, 27.0, 19, 5.4, -.4), (3.5, 25.0, 31, 4.2, .7), (-1, 27.4, 43, 5.8, -.2), (4, 26.0, 55, 4.8, .5), (-2.5, 25.4, 65, 4.0, -.6)]
LK = [(8 if k % 2 else -8, 14.4, 6 + 12 * k, (0, 0, 0), 66) for k in range(6)] + [(sx * 32.7, 1.2, 12 * k + 3, (-sx * .35, .92, 0), 34) for k in range(6) for sx in (-1, 1) if (k + (sx > 0)) % 2]


def klemm():
    def dist(a, b, c):
        up = np.maximum(b - 8.4, 0); half = W - .5 - 1.22 * up - .02 * up * up + 1.6 * noise(np.sign(a) * 3, b / 9, c / 12, 7, P(12)) * ease(up / 4); gap = np.maximum(2.6 + .8 * noise(a * 0, b / 5, c / 9, 9, P(9)), half); d = np.maximum((np.abs(a - 1.2 * noise(a * 0, b / 9, c / 18, 3, P(18)) * ease(up / 9)) - gap) * .74, b - 31)
        for x, y, z, r, tilt in KLEMM:  # Bloecke, die in der Spalte haengen geblieben sind
            p, q, s = a - x, b - y, ring(c, z); u, v = p * math.cos(tilt) + q * math.sin(tilt), q * math.cos(tilt) - p * math.sin(tilt); d = np.maximum(d, .9 * np.minimum.reduce([r * 1.25 - np.abs(u), r * .72 - np.abs(v), r * .95 - np.abs(s + .3 * u), r * 1.75 - np.abs(u) * .8 - np.abs(v) - np.abs(s) * .5]))
        return d

    def detail(a, b, c, d, st):
        sg = np.where(a > 0, 1, -1); lay = b * .42 + sg * a * .9 + .5 * c * .16; i, (ja, jc), de, dj, _ = st.blocks(a, b, c, a * .3 + b + .5 * noise(a / 2.4, b / 2.4, c / 3, 13, P(3)), lay + .5 * noise(a / 7, b / 7, c / 9, 9, P(9)), c + .5 * noise(a / 2.7, b / 2.7, c / 3, 15, P(3))); rnd = _h(i * 57 + 5, ja, jc + 900, 77)
        g = .8 * noise(a / 9, b / 8, c / 12, 6, P(12)) + (rnd - .5) * 2.1 - np.where(rnd > .9, 1.1, 0) - .34 * np.exp(-(de / .13) ** 2) - .3 * np.exp(-(dj / .16) ** 2)  # Schieferplatten, jede bricht an eigener Stelle
        return g + .1 * noise(lay / .22, a * 0, c / 3, 41, P(3)) + .1 * noise(a / .9, b / .8, c / .9, 21, P(.9)) + .05 * noise(a / .4, b / .36, c / .4, 22, P(.4))
    return _gang('klemm', .25, W, 40.0, 33.0, dist, detail, Stone(321, -34, 62, (.5, 1.7), (1.8, 6.0), LONG), .34, 6, LK, 2.6)


# ================================================================ Saeulen aus Eis
SAEULEN = [(sx * (33.4 + .5 * math.sin(k * 3.1 + sx)), 5.2 + 12 * k + (0 if sx > 0 else 5.6) + 1.3 * math.sin(k * 1.7 + sx), 1.25 + .5 * (.5 + .5 * math.sin(k * 2.3 + sx * 1.1))) for k in range(6) for sx in (-1, 1)]
LZ = [(sx * 37.4, 6.5, 11 + 12 * k + (0 if sx > 0 else 5.6) if 11 + 12 * k + 5.6 < 70 else 5, (0, 0, 0), 30) for k in range(6) for sx in (-1, 1) if (k + (sx > 0)) % 2] + [(6 * math.sin(k * 2.2), 15.0, 9 + 18 * k, (0, 0, 0), 125) for k in range(4)]


def zapfen():
    def dist(a, b, c):
        hall = arch(a, b, 38.6 + 1.6 * noise(np.sign(a) * 3, b * 0, c / 14.4, 3, P(14.4)), 25.4 + 1.6 * noise(a / 10, b * 0, c / 9, 4, P(9)), 2.7) * 25; d = hall
        for x, z, r in SAEULEN:  # in der Mitte schmal, oben und unten breit
            e = np.hypot(a - x, ring(c, z)); wide = r * (1 + .32 * noise(a * 0 + x, b / 1.6, c * 0, 5)) + 1.5 * np.maximum(0, 1 - b / 3.4) ** 2 + 4.2 * np.maximum(0, (b - 12.5) / 11) ** 1.7; d = np.logaddexp(d / .35, (wide - e) / .35) * .35
        return d

    def detail(a, b, c, d, st):
        u = np.arctan2(np.maximum(b, 0) * 1.3, a) * 30; f1, _, who = cells(a / 2.3 + .2 * noise(a / 3, b * 0, c / 3, 11, P(3)), c / 2.0, P(2.0), 111); top = ease((b - 16) / 6); drop = np.maximum(0, 1 - f1 / .5) ** 1.4 * (.5 + 3.0 * who ** 2)  # Zapfen an der Decke
        flute = .13 * np.cos(np.arctan2(a, ring(c, 0) + .01) * 0 + (a * 1.7 + c * 5.2) + 1.5 * noise(a / 2, b / 9, c / 2, 14, P(2))) * (1 - top); cup, _, _ = cells(u / 1.5, c / 1.5, P(1.5), 112)
        return top * drop + flute + .22 * np.minimum(1, (cup / .6) ** 2) - .12 + .5 * noise(a / 9, b / 9, c / 12, 6, P(12)) + .05 * noise(a / .5, b / .9, c / .5, 22, P(.5))
    return _gang('zapfen', .25, W, 42.4, 30.6, dist, detail, Stone(331, -6, 42, (.8, 2.0), (1.6, 5.0), LONG), .34, 7, LZ, 1.2)


ROCK = {'firn': firn, 'stufen': stufen, 'klemm': klemm, 'zapfen': zapfen}
INSIDE = {'firn': LF, 'stufen': LS, 'klemm': LK, 'zapfen': LZ}


# ================================================================ Einbauten
def firnlicht(store):
    """Der Firngang wird offen gehalten: Strahler am Fuss, eine geheizte Leitung fuehrt das Schmelzwasser ab, Pegelstangen, Strickleitern haengen aus der Spalte."""
    from saele import _flood
    w, rock = _werkstatt(store, 'firn', 71); R = w.r
    for x, y, z, _, power in LF:
        if y < 2: _flood(w, x, z, 1 if x > 0 else -1)
    for sx in (-1, 1):  # Leitung auf Stuetzen, alle zwoelf Meter ein Ventil
        w.tube([(sx * 33.5, .95, z) for z in range(0, 73, 12)], .3, 'steel' if sx > 0 else 'rust', 16, False); w.tube([(sx * 33.5, 1.52, z) for z in range(0, 73, 12)], .09, 'brass', 9, False)
        for k in range(12):
            z = 3 + 6 * k; w.box(.9, .12, .5, sx * 33.5, .08, z, 'iron', .02); w.beam((sx * 33.2, .1, z), (sx * 33.3, .75, z), .1, .1, 'iron'); w.beam((sx * 33.8, .1, z), (sx * 33.7, .75, z), .1, .1, 'iron')
            w.at(sx * 33.5, .95, z, PI / 2, 0, 0); w.lathe([(.3, -.1), (.42, -.1), (.42, .1), (.3, .1)], 'iron', 18); w.pop()
            if k % 4 == 1: w.tube([(sx * 33.5, 1.2, z + 1), (sx * 33.5, 1.95, z + 1)], .07, 'steel', 8); w.at(sx * 33.5, 1.98, z + 1); w.lathe([(.26, -.03), (.33, 0), (.26, .03)], 'red', 16); w.beam((-.3, 0, 0), (.3, 0, 0), .04, .04, 'red', 0); w.beam((0, 0, -.3), (0, 0, .3), .04, .04, 'red', 0); w.pop()
    for z, sx in ((12, 1), (30, -1), (52, 1), (66, -1)):  # Pegelstangen
        w.tube([(sx * 32.75, 0, z), (sx * 32.75, 5.4, z)], .06, 'cloth2', 8)
        for i in range(9): w.box(.15, .28, .04, sx * 32.75, .5 + i * .55, z + .05, 'red' if i % 2 else 'soot', .004)
        w.box(.5, .3, .06, sx * 32.75, 5.3, z, 'ochre', .02)
    for k in (1, 3, 4):  # Strickleitern
        z = 6 + 12 * k; q = rock((5, 16, z), (0, 1, 0)); y0 = 17.2; top = min(q.y, 30)
        for o in (-.3, .3): w.rope((5 + o, top, z), (5 + o * .9, y0, z + .4), .05, .03)
        for i in range(int((top - y0) / .5)): t = i / ((top - y0) / .5); w.tube([(5 - .29, y0 + (top - y0) * t, z + .4 * (1 - t)), (5 + .29, y0 + (top - y0) * t, z + .4 * (1 - t))], .025, 'clay', 6)
    for z, sx in ((21, 1), (44, -1)):  # Schlitten mit Bohrkernen
        x = sx * 33.2; w.box(1.2, .12, 3.0, x, .62, z + 3, 'clay', .03)
        for o in (-.45, .45): w.tube([(x + o, .12, z + 1.4), (x + o, .1, z + 4.3), (x + o, .5, z + 4.9)], .06, 'steel', 8)
        for i in range(5): w.tube([(x - .4 + .2 * i, .82 + .16 * (i % 2), z + 1.8), (x - .4 + .2 * i, .82 + .16 * (i % 2), z + 4.1)], .085, 'plaster' if i % 3 else 'teal', 10)
    return w


def stufenlicht(store):
    """In den Nischen gluehen Heizschlangen ueber einer Bank aus Schiefer, in der Mitte haengen Feuerschalen aus Kupfer, dazwischen Tuchbahnen."""
    w, rock = _werkstatt(store, 'stufen', 73); R = w.r
    for k in range(6):
        z = 6 + 12 * k
        for sx in (-1, 1):
            x = sx * 37.4; pts = []
            for i in range(7): y = 1.7 + i * .72; e = (-1.9, 1.9) if i % 2 == 0 else (1.9, -1.9); pts += [(x, y, z + e[0]), (x, y, z + e[1])]
            w.tube(pts, .13, 'warm', 10, False); w.tube([(x + sx * .16, 1.2, z - 2.2), (x + sx * .16, 6.6, z - 2.2)], .1, 'brass', 9); w.tube([(x + sx * .16, 1.2, z + 2.2), (x + sx * .16, 6.6, z + 2.2)], .1, 'brass', 9)
            for i in range(4): w.box(.24, .12, 4.7, x + sx * .14, 2.0 + i * 1.45, z, 'iron', .02)
            w.box(1.5, .5, 5.0, sx * 35.3, 1.0, z, 'basalt', .06); w.box(1.2, .22, 4.4, sx * 35.3, 1.36, z, 'cloth', .08)
            for j in (-1.6, 0, 1.6):
                if R.random() < .6: w.at(sx * 34.8, 1.46, z + j); w.lathe([(0, 0), (.16, .02), (.22, .18), (.14, .34), (.09, .4), (0, .4)], 'brass', 16); w.pop()
    for k in range(6):
        z = 12 * k; q = rock((0, 12, z), (0, 1, 0)); y = 19.0
        for t in (0, 2.09, 4.19): w.tube([(math.cos(t) * .15, q.y + .2, z + math.sin(t) * .15), (math.cos(t) * 1.02, y + .1, z + math.sin(t) * 1.02)], .035, 'iron', 6)
        w.at(0, y, z); w.lathe([(0, -.62), (.5, -.56), (.95, -.2), (1.12, .12), (1.18, .12), (1.18, .2), (1.02, .2), (.86, -.08), (.4, -.38), (0, -.44)], 'brass', 30); w.lathe([(0, -.1), (.84, -.02), (.6, .16), (0, .24)], 'warm', 24); w.pop()
    for k in range(6):  # Tuchbahnen an den Wandpfeilern
        for sx in (-1, 1):
            z = 12 * k; c = ('red', 'ochre', 'teal')[(k + (sx > 0)) % 3]
            for i in range(9): w.box(.05, .62, 1.5 - .05 * i, sx * (32.05 + .03 * math.sin(i * .9)), 8.6 - i * .6 + 1.2, z, c if i % 4 else 'cloth', .01)
            w.tube([(sx * 32.05, 10.2, z - .95), (sx * 32.05, 10.2, z + .95)], .06, 'brass', 8)
    return w


def klemmlicht(store):
    """Klemmspalt: Haengelampen an Seilen quer durch die Spalte, Stahlnetze unter den Bloecken, Dehnungsmesser, Strahler."""
    from saele import _flood
    w, rock = _werkstatt(store, 'klemm', 79); R = w.r
    for x, y, z, _, power in LK:
        if y < 2: _flood(w, x, z, 1 if x > 0 else -1); continue
        a, b = rock((x, 16.4, z), (-1, .1, 0)), rock((x, 16.4, z), (1, .1, 0)); w.rope(a + V((-.3, 0, 0)), b + V((.3, 0, 0)), .8, .05); w.rope(V((x, 15.9, z)), V((x, y + .6, z)), .02, .04); w.at(x, y, z); cage(w, .56, 1.35); w.pop()
        for e, s in ((a, -1), (b, 1)): w.at(e.x, e.y, e.z); w.lathe([(0, -.2), (.22, -.2), (.22, .1), (0, .14)], 'iron', 10); w.pop()
    for x, y, z, r, tilt in KLEMM:  # Fangnetz unter jedem Block
        y0 = max(16.5, y - r * 1.5); n = 7
        for i in range(n + 1):
            t = i / n - .5; a, b = rock((x, y0, z + t * r * 2.2), (-1, .06, 0)), rock((x, y0, z + t * r * 2.2), (1, .06, 0)); w.rope(a, b, .9, .035)
        for i in range(1, 8): t = i / 8; w.tube([V((x + (t - .5) * r * 3, y0 - .9 * (1 - (2 * t - 1) ** 2) + .05, z - r * 1.1)), V((x + (t - .5) * r * 3, y0 - .9 * (1 - (2 * t - 1) ** 2) + .05, z + r * 1.1))], .025, 'steel', 5)
    for z, sx in ((9, 1), (27, -1), (45, 1), (63, -1)):  # Dehnungsmesser: Stab, Dose, Kabel, Tafel
        p = rock((sx * 26, 5.2, z), (sx, 0, 0)); w.tube([p + V((sx * .3, 0, 0)), p + V((-sx * .7, .1, 0))], .07, 'brass', 10); w.box(.4, .5, .34, p.x - sx * .5, p.y + .3, z, 'ochre', .05); w.box(.05, .5, .8, p.x - sx * .25, p.y + 1.1, z, 'plaster', .01); w.tube([p + V((-sx * .5, 0, .1)), p + V((-sx * .2, -2.5, .4)), V((sx * 33.2, .1, z + 1.4))], .035, 'rubber', 6)
    for z, sx in ((15, -1), (38, 1), (57, -1)):  # Stapel Stempelholz und Ketten
        for i in range(6): w.tube([(sx * (33.0 + .34 * (i % 3)), .24 + .34 * (i // 3), z), (sx * (33.0 + .34 * (i % 3)), .24 + .34 * (i // 3), z + 3.6 + .3 * i)], .17, ('clay', 'iron')[i % 2], 10)
    return w


def zapfenlicht(store):
    """Zwischen den Eissaeulen: Laternen auf Dreibeinen in den Kammern, Kabel, Messkisten, ein eingefrorener Schlitten."""
    w, rock = _werkstatt(store, 'zapfen', 83); R = w.r
    for x, y, z, _, power in LZ:
        if y > 10: q = rock((x, y, z), (0, 1, 0)); w.rope(q + V((0, .2, 0)), V((x, y + .6, z)), .02, .04); w.at(x, y, z); cage(w, .56, 1.35); w.pop(); continue
        for t in (0, 2.09, 4.19): w.tube([(x + math.cos(t) * .9, .1, z + math.sin(t) * .9), (x, 2.5, z)], .05, 'steel', 8)
        w.at(x, 2.9, z); w.lathe([(0, -.4), (.3, -.36), (.36, 0), (.3, .36), (0, .44)], 'warm', 18); w.lathe([(.2, .4), (.46, .42), (.3, .62), (0, .7)], 'iron', 18); w.pop()
        for i in range(3): w.beam((x + .4 * math.cos(i * 2.09), 2.5, z + .4 * math.sin(i * 2.09)), (x + .4 * math.cos(i * 2.09), 3.4, z + .4 * math.sin(i * 2.09)), .04, .04, 'iron', 0)
        w.tube([(x, .1, z), (x - math.copysign(1.6, x), .06, z + 2.2), (x - math.copysign(2.4, x), .05, z + 6)], .04, 'rubber', 6)
        for j in range(3): w.box(.9, .7, 1.1, x + math.copysign(.9, x), .4 + .72 * (j // 2), z + 1.6 + 1.25 * (j % 2), ('teal', 'hull2', 'ochre')[j], .04); w.box(.92, .06, 1.12, x + math.copysign(.9, x), .52 + .72 * (j // 2), z + 1.6 + 1.25 * (j % 2), 'iron', .01)
    for z, sx in ((24, 1), (49, -1)):
        x = sx * 37; w.box(1.6, .16, 3.8, x, .9, z, 'clay', .04, rz=.12)
        for o in (-.7, .7): w.tube([(x + o, .2, z - 2.1), (x + o, .25, z + 1.8), (x + o, .8, z + 2.6)], .07, 'steel', 8)
        w.box(1.2, .8, 1.6, x, 1.4, z - .5, 'red', .06, rz=.12); w.tube([(x - .6, 1.0, z + 1.7), (x, 1.9, z + 1.9), (x + .6, 1.1, z + 1.7)], .05, 'steel', 8)
    return w


FIT = {'firnlicht': firnlicht, 'stufenlicht': stufenlicht, 'klemmlicht': klemmlicht, 'zapfenlicht': zapfenlicht}
