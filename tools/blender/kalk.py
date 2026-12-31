# Drei Hallen im Kalk von Baroonda (2OB, Sitzung 64, 31.12.2026). Alles eigene Entwuerfe.
#
#   blender -b -P tools/blender/fels.py -- <fels.json> --only dom,wurzel,spuel [--bild /ordner] [--fein .6]
#   blender -b -P tools/blender/tatooine.py -- <bausatz.json> --only domgut,wurzelgut,spuelgut      (NACH dem Fels)
#
# Bisher waren alle Tunnel des Kronendach-Rings dieselbe glatte Roehre mit Stahlboegen. Jetzt erzaehlt jede, was das Wasser und der Wald getan haben:
#   dom     die grosse Hoehle        Tropfsteindom: Sinterfahnen haengen in Falten an den Waenden, Saeulen sind zusammengewachsen, die Decke steht voller Zapfen
#   wurzel  die Wurzelstollen        der Wald darueber hat die Kluefte gefunden: Wurzeln kommen durch die Decke und laufen an den Waenden zum Boden
#   spuel   die Spuelgaenge          in der Regenzeit steht das Wasser bis zur Decke: runde Roehre, scharfe Fliessmulden, Kolke, eine Rinne in der Decke
#
# Bauweise, Lichtraum und gleiche Enden wie in gaenge.py und berg.py.
import math
import numpy as np
from fels import LONG, PI, V, Stone, _h, _werkstatt, noise
from gaenge import P, _gang, arch, cells, ease

W = 34.5
ring = lambda c, z: ((c - z + LONG / 2) % LONG) - LONG / 2
smax = lambda a, b, k: np.logaddexp(a / k, b / k) * k

# ================================================================ Tropfsteindom
SINTER = [(1, 8, 16.5, 5.2, 4.0), (-1, 20, 19.0, 6.4, 4.6), (1, 33, 13.0, 4.0, 3.2), (-1, 46, 15.0, 4.8, 3.8), (1, 58, 18.5, 6.0, 4.4), (-1, 66, 11.0, 3.2, 2.6)]  # Seite, Lage, Hoehe, halbe Breite, wie weit er vorsteht
SAEULEN = [(sx * (33.9 + .9 * math.sin(k * 2.7 + sx)), z, r, voll) for k, (sx, z, r, voll) in enumerate([(-1, 5, 1.5, 1), (1, 17, 1.9, 1), (-1, 31, 1.2, 0), (-1, 35.5, 1.7, 1), (1, 43, 1.3, 0), (1, 47, 2.1, 1), (-1, 57, 1.6, 1), (1, 69, 1.2, 0)])]
LD = [(9 * math.sin(k * 2.4 + .6), 15.4 + (k % 2) * 1.6, 9 + 18 * k, (0, 0, 0), 118) for k in range(4)] + [(sx * 36.4, 6.0, z, (0, 0, 0), 34) for sx, z in ((-1, 12), (1, 25), (-1, 40), (1, 52), (-1, 63))]


def dom():
    def dist(a, b, c):
        t = np.abs(a); sg = np.sign(a); hall = arch(a, b, 38.0 + 2.0 * noise(sg * 3, b * 0, c / 18, 3, P(18)), 25.6 + 2.0 * noise(a / 11, b * 0, c / 12, 4, P(12)), 2.5) * 25; d = hall
        for sx, z0, y0, wz, out in SINTER:  # erstarrte Wasserfaelle: unten breit, in Falten, mit Stufen
            q = ring(c, z0); down = np.clip((y0 - b) / y0, 0, 1); wide = wz * (.55 + .6 * down); u = np.clip(np.abs(q) / wide, 0, 1); body = (1 - u * u) ** .8 * down ** .7
            fold = .34 * np.cos(q * 2.3 + .7 * np.sin(b * .45 + z0)) + .16 * np.cos(q * 5.1 + z0) + .22 * np.sin(b * 1.9 + .5 * np.cos(q * 1.3))
            d = np.where((sg == sx) & (u < 1) & (b < y0), smax(d, (t - (38.6 - out * body - fold * body)) * .9, .3), d)
        for x, z0, r, full in SAEULEN:  # Saeulen; die halben sind noch nicht zusammengewachsen
            e = np.hypot(a - x, ring(c, z0)); knot = 1 + .13 * np.sin(b * 1.7 + x) + .08 * np.sin(b * 4.3 + z0); wide = r * knot * (.62 + .9 * np.maximum(0, 1 - b / 5) ** 2 + 1.7 * np.maximum(0, (b - 13) / 11) ** 1.8)
            if not full: wide = np.minimum(wide, np.where(b < 11, r * 1.5 * np.sqrt(np.clip((7.2 - b) / 7.2, 0, 1)) + (b >= 7.2) * -3, r * 1.4 * np.sqrt(np.clip((b - 9.6) / 11, 0, 1)) + (b <= 9.6) * -3))
            d = smax(d, wide - e, .28)
        return d

    def detail(a, b, c, d, st):
        wall = ease((18 - b) / 5); lay = (b + .9 * noise(a / 10, b * 0, c / 14.4, 9, P(14.4))) / 4.3; f = lay - np.floor(lay); hard = _h(np.floor(lay).astype(np.int64), np.int64(3), np.int64(1), 71)
        g = -wall * (.2 + .75 * hard) * np.exp(-((f - .5) / .045) ** 2) + wall * (hard - .5) * .7  # Schichtfugen, vom Wasser ausgeraeumt
        u = np.arctan2(np.maximum(b, 0) * 1.35, a) * 30; sh = .4 * noise(a / 4, b / 4, c / 4.5, 13, P(4.5)); f1, _, _ = cells(u / 2.1 + sh, c / 2.4 + sh, P(2.4), 121); e1, _, _ = cells(u / .8 + sh, c / .9 + sh, P(.9), 122); g += .42 * np.minimum(1, (f1 / .62) ** 2) - .3 + .12 * np.minimum(1, (e1 / .6) ** 2)
        top = ease((b - 14) / 6); m1, _, who = cells(a / 2.0 + .3 * noise(a / 3, b * 0, c / 3, 11, P(3)), c / 2.0, P(2.0), 123); crowd = ease((noise(a / 8, b * 0, c / 9, 5, P(9)) + .25) / .5); mid = 1 - .3 * ease((14 - np.abs(a)) / 6)
        g += top * crowd * np.maximum(0, 1 - m1 / .46) ** 1.35 * (.5 + 6.0 * who ** 3) * mid  # Zapfen, in Gruppen, ueber der Bahn kuerzer
        n1, _, w2 = cells(a / .85, c / .9, P(.9), 124); g += top * np.maximum(0, 1 - n1 / .4) ** 1.2 * (.1 + 1.3 * w2 ** 2)  # dazwischen Strohhalme
        veil = np.abs(noise(a / 5.5, b * 0, c / 7.2, 41, P(7.2))); g += top * 2.0 * np.exp(-(veil / .035) ** 2) * (.55 + .45 * noise(a / 2, b * 0, c / 2.4, 42, P(2.4)))  # duenne Fahnen
        return g + .55 * noise(a / 9, b / 8, c / 12, 6, P(12)) + .1 * noise(a / 1.1, b / .9, c / 1.125, 21, P(1.125)) + .05 * noise(a / .45, b / .4, c / .45, 22, P(.45))
    return _gang('dom', .245, W, 43.0, 31.6, dist, detail, Stone(401, -6, 42, (.8, 2.4), (1.8, 5.5), LONG), .34, 7, LD, 1.7)


# ================================================================ Wurzelstollen
KLUFT = lambda c: 7.5 * np.sin(2 * PI * c / LONG + .8) + 3.0 * np.sin(4 * PI * c / LONG)
LW = [(float(KLUFT(z)) * .8, 14.6, z, (0, 0, 0), 104) for z in (9, 27, 45, 63)] + [(sx * 33.0, 5.2, z, (-sx * .3, 0, 0), 26) for sx, z in ((1, 3), (-1, 18), (1, 36), (-1, 54))]


def wurzel():
    def dist(a, b, c):
        hall = arch(a, b, W + .6 + 1.7 * np.maximum(-.3, noise(np.sign(a) * 3, b * 0, c / 14.4, 3, P(14.4))), 23.8 + 1.7 * noise(a / 9, b * 0, c / 9, 4, P(9)), 2.15) * 23
        slot = np.maximum(np.abs(a - KLUFT(c) - .18 * (b - 24)) - 1.7 - 1.0 * noise(a * 0, b / 5, c / 7.2, 8, P(7.2)), 17 - b); return np.minimum(hall, slot)

    def detail(a, b, c, d, st):
        i, (ja, jc), de, dj, _ = st.blocks(a, b, c, a + .5 * noise(a / 2.6, b / 2.6, c / 3, 13, P(3)), b + .1 * a + .6 * noise(a / 8, b / 8, c / 9, 9, P(9)), c + .5 * noise(a / 2.7, b / 2.7, c / 3, 15, P(3))); rnd = _h(i * 57 + 5, ja, jc + 900, 77)
        g = (rnd - .5) * 1.25 - np.where(rnd > .9, .9, 0) - .3 * np.exp(-(de / .15) ** 2) - .24 * np.exp(-(dj / .15) ** 2)
        wall = ease((17 - b) / 5) * ease((b - .5) / 2); flute = np.abs(np.cos(PI * (c / 1.2 + .5 * noise(a / 4, b / 9, c / 3.6, 17, P(3.6))))); g -= wall * .3 * (1 - flute) ** 1.6  # Karren: Rillen, in denen das Wasser herunterlief
        vein = np.abs(noise(a / 4.2, b / 6.5, c / 4.8, 31, P(4.8))); fine = np.abs(noise(a / 1.7, b / 2.6, c / 1.8, 32, P(1.8))); g += .5 * np.exp(-(vein / .05) ** 2) + .16 * np.exp(-(fine / .06) ** 2) * (noise(a / 7, b / 7, c / 9, 33, P(9)) > -.1)  # ueberwachsene Wurzelstraenge
        return g + .5 * noise(a / 9, b / 8, c / 12, 6, P(12)) + .1 * noise(a / .9, b / .8, c / .9, 21, P(.9)) + .05 * noise(a / .4, b / .36, c / .4, 22, P(.4))
    return _gang('wurzel', .24, W, 40.6, 31.0, dist, detail, Stone(411, -6, 42, (.7, 2.1), (1.4, 4.4), LONG), .34, 6, LW, 2.0)


# ================================================================ Spuelgang
KOLK = [(1, 8.5, 12, 3.6), (-1, 6.0, 24, 2.8), (-1, 12.5, 33, 3.2), (1, 5.5, 41, 2.6), (1, 13.0, 55, 3.4), (-1, 8.0, 62, 3.8)]  # Seite, Hoehe, Lage, Halbmesser
RINNE = lambda c: 8.5 * np.sin(2 * PI * c / LONG) + 3.5 * np.sin(6 * PI * c / LONG + 1.1)
LS = [(-float(RINNE(z)) * .5, 14.8, z, (0, 0, 0), 112) for z in (6, 24, 42, 60)] + [(sx * 35.6, 4.4, z, (0, 0, 0), 24) for sx, z in ((-1, 9), (1, 27), (-1, 45), (1, 66))]


def spuel():
    def dist(a, b, c):
        swell = 1 + .035 * noise(np.sign(a) * 3, b * 0, c / 14.4, 3, P(14.4)); d = (np.sqrt((a / (37.4 * swell)) ** 2 + ((b - 6.0) / (18.6 * swell)) ** 2) - 1) * 21
        d = np.minimum(d, np.hypot((a - RINNE(c)) * .8, b - 24.4) - 3.7 - .5 * noise(a * 0, b * 0, c / 6, 8, P(6)))  # die Rinne in der Decke
        for sx, y, z, r in KOLK: d = np.minimum(d, np.sqrt((a - sx * (37.2 - .12 * abs(y - 6))) ** 2 + (b - y) ** 2 + ring(c, z) ** 2) - r)  # Kolke, von kreisenden Steinen gebohrt
        return d

    def detail(a, b, c, d, st):
        u = np.arctan2(b - 6.0, a) * 29; sh = .35 * noise(a / 5, b / 5, c / 6, 13, P(6)); f1, f2, who = cells(u / 2.6 + sh, c / 3.0 + .5 * sh, P(3.0), 131); e1, _, _ = cells(u / .95 + sh, c / 1.0 + sh, P(1.0), 132); steep = ((c / 3.0 + .5 * sh) % 1) - .5
        g = .74 * np.minimum(1, (f1 / .6) ** 2) - .52 - .2 * steep * (f1 < .6) + .16 * np.minimum(1, (e1 / .58) ** 2)  # Fliessmulden mit scharfen Graten, stromauf steiler
        lay = (b + .06 * a + .5 * noise(a / 12, b * 0, c / 18, 9, P(18))) / 1.7; n = np.floor(lay); f = lay - n; hard = _h(n.astype(np.int64), np.int64(5), np.int64(2), 73); g += (hard > .62) * .34 * np.exp(-((f - .5) / .2) ** 2) - .12 * np.exp(-(np.minimum(f, 1 - f) / .05) ** 2)  # harte Baenke stehen als Leisten vor
        return g + .45 * noise(a / 10, b / 9, c / 12, 6, P(12)) + .05 * noise(a / .6, b / .5, c / .6, 21, P(.6)) + .03 * noise(a / .3, b / .3, c / .3, 22, P(.3))
    return _gang('spuel', .245, W, 42.6, 30.2, dist, detail, Stone(421, -6, 42, (.7, 1.9), (2.0, 6.0), LONG), .34, 6.5, LS, 2.5)


ROCK = {'dom': dom, 'wurzel': wurzel, 'spuel': spuel}
INSIDE = {'dom': LD, 'wurzel': LW, 'spuel': LS}


# ================================================================ Einbauten der Baumleute
def _hand():
    import kronen, urwald
    return kronen, urwald


def _leuchter(w, rock, x, y, z, K, n=3):
    """Drei Harzlampen an Seilen von der Decke, jede auf eigener Hoehe."""
    q = rock((x, y - 1, z), (0, 1, 0)); up = q.y + .3
    for k in range(n):
        a = k * 2.1 + x; px, pz = x + .85 * math.cos(a), z + .85 * math.sin(a); py = y + .5 - .75 * k; w.rope((x + .1 * math.cos(a), up, z + .1 * math.sin(a)), (px, py, pz), .05, .05, 'cloth2', 5); K.kapsel(w, px, py, pz, 1.45, 0)
    w.tube([(x + 1.0 * math.cos(t), y + 1.7, z + 1.0 * math.sin(t)) for t in (i / 14 * 2 * PI for i in range(15))], .09, 'timber2', 7, False)


def domgut(store):
    """Im Dom sammeln die Baumleute Tropfwasser und spielen auf den Steinen: ein Laufsteg an der Wand, Kruege unter den Zapfen, Klangsteine im Rahmen."""
    K, U = _hand(); w, rock = _werkstatt(store, 'dom', 91); R = w.r
    for x, y, z, _, power in LD:
        if y > 10: _leuchter(w, rock, x, y, z, K); continue
        sx = 1 if x > 0 else -1; K.gabel(w, sx * 33.6, -.2, 4.8, z, .2, 1.1); K.kapsel(w, sx * 33.6, 5.4, z, 1.25, .35)
    sx = -1; y0 = 7.8  # Laufsteg an der linken Wand
    for i in range(15):
        z = 13 + 2.0 * i; q = rock((sx * 30, y0 + .4, z), (sx, -.05, 0)); far = min(-34.0, q.x + .2); w.tube([(far, y0 - .25, z), (-32.6, y0 - .1, z)], .13, 'timber2', 7); w.tube([(far, y0 - 2.0, z), (-33.2, y0 - .2, z)], .1, 'timber2', 6)
        if i < 14: [w.box(1.95, .09, .27, (max(far, -36.4) - 32.6) / 2, y0 + .03, z + .16 + .33 * j, 'timber' if (i + j) % 4 else 'timber2', .02, 0, R.uniform(-.03, .03), R.uniform(-.015, .015)) for j in range(6)]
        w.tube([(-32.65, y0, z), (-32.6, y0 + 1.15, z)], .06, 'timber2', 6)
        if i: [w.rope((-32.62, y0 + h, z - 2), (-32.62, y0 + h, z), .07, .035, 'cloth2', 5) for h in (.6, 1.1)]
    for z in (12.6, 41.6):
        for o in (-.3, .3): w.tube([(-32.7 - .35, -.1, z + o), (-32.7, y0 + 1.0, z + o)], .06, 'timber2', 6)
        for i in range(17): w.tube([(-32.7 - .35 * (1 - i / 17), .3 + i * .46, z - .34), (-32.7 - .35 * (1 - i / 17), .3 + i * .46, z + .34)], .04, 'timber', 5)
    for z, sx in ((3.5, 1), (22.5, 1), (29, 1), (39.5, 1), (54.5, -1), (60, -1)):  # Kruege unter den Zapfen
        for k in range(3): x = sx * (33.2 + .85 * k); h = R.uniform(.7, 1.15); w.at(x, .1, z + R.uniform(-.4, .4), 0, R.uniform(0, 6), 0, h); w.lathe([(0, 0), (.3, .02), (.52, .42), (.46, .82), (.24, 1.02), (.3, 1.14), (.25, 1.14), (.19, 1.0), (0, .96)], ('clay', 'plaster', 'indigo')[(k + int(z)) % 3], 20); w.pop()
    for z, sx in ((13.5, 1), (62.5, 1)):  # Klangsteine
        x = sx * 33.4
        for o in (-2.0, 2.0): K.gabel(w, x, -.2, 3.7, z + o, .15, .7, 1)
        w.tube([(x, 3.75, z - 2.4), (x + .05, 3.85, z), (x, 3.75, z + 2.4)], .12, 'timber', 8)
        for k in range(7): l = 2.35 - .24 * k; p = z - 1.6 + .53 * k; w.rope((x, 3.7, p), (x, 3.3, p), .0, .02, 'cloth2', 3); w.box(.12, l, .34, x, 3.3 - l / 2, p, 'lime' if k % 2 else 'lime2', .05, 0, 0, R.uniform(-.03, .03))
    for k in range(9): z = 4 + 7.6 * k; sx = 1 if k % 2 else -1; U.moos(w, sx * 33.0, .12, z, R.uniform(.7, 1.3), .3)
    return w


def wurzelgut(store):
    """Was durch die Kluft kommt: Wurzelstraenge an Decke und Waenden, haengende Faeden, Lampen in den Gabeln, geflochtene Fanggitter am Fuss."""
    K, U = _hand(); w, rock = _werkstatt(store, 'wurzel', 93); R = w.r
    for x, y, z, _, power in LW:
        if y > 10: _leuchter(w, rock, x, y, z, K); continue
        sx = 1 if x > 0 else -1; q = rock((sx * 28, 6.6, z), (sx, 0, 0)); U.wurzel(w, (q.x + sx * .6, 7.4, z - .4), (q.x - sx * 1.3, 6.3, z), .2, .1); K.kapsel(w, q.x - sx * 1.25, 6.35, z, 1.2, .35)
    for k, (z, sx) in enumerate(((4, -1), (13, 1), (22, 1), (30, -1), (39, -1), (48, 1), (57, 1), (65, -1))):  # Straenge aus der Kluft an die Wand und hinab
        m = float(KLUFT(z)); o = rock((m, 18, z), (0, 1, 0)); pts = [(m, min(o.y, 29) + .5, z), (m + sx * 1.8, 23.6, z + .6)]
        for t, (dy, dz) in enumerate(((-.05, 1.2), (.25, 2.0), (.62, 2.6))):
            q = rock((sx * (6 + 5 * t), 9 + 3 * t, z + dz), V((sx * (.35 + .5 * t), 1.0 - .28 * t, 0))); pts.append((q.x - sx * .35, q.y - .35, z + dz))
        q = rock((sx * 27, 9, z + 3.4), (sx, .05, 0)); pts.append((q.x - sx * .3, q.y, z + 3.4)); q = rock((sx * 29, 3.4, z + 3.0), (sx, 0, 0)); pts.append((q.x - sx * .4, 3.2, z + 3.0)); pts.append((sx * max(33.0, abs(q.x) - 1.6), -.3, z + 3.8))
        U.strang(w, pts, R.uniform(.75, 1.25), 4 if k % 3 else 5, 1.5, 'root', 34, .6, .55, 9)
        for e in range(3): p = pts[2 + e]; b = rock((p[0], p[1] - 1.2, p[2] + 2), V((sx * .6, .5, .6 if e % 2 else -.7))); U.wurzel(w, p, (b.x, b.y, b.z), .24, .05, .9)
    for k in range(26):  # Faeden aus der Kluft
        z = 1.5 + 2.7 * k; m = float(KLUFT(z)) + R.uniform(-1.6, 1.6); q = rock((m, 18, z), (0, 1, 0)); U.liane(w, m, min(q.y, 28) + .2, z, R.uniform(3.5, 8.5), R.uniform(.03, .07), k % 3 == 0)
    for z, sx in ((9, -1), (34, 1), (52, -1)):  # Fanggitter: halten Steine von der Bahn
        w.at(sx * 33.1, -.1, z, 0, sx * PI / 2, 0); U.geflecht(w, 6.4, 2.1, 9, 8, 'cane', .06, .35); w.pop()
        for o in (-3.2, 3.2): K.gabel(w, sx * 33.3, -.3, 2.6, z + o, .16, .6)
        for i in range(5): w.at(sx * (34.0 + R.uniform(0, 1.0)), .3, z + R.uniform(-2.6, 2.6), R.uniform(0, 3), R.uniform(0, 3), 0, R.uniform(.35, .8)); w.box(1.2, .9, 1.0, 0, 0, 0, 'lime2', .22); w.pop()
    for k in range(8): z = 3 + 8.6 * k; sx = 1 if k % 2 else -1; U.moos(w, sx * 33.1, .1, z, R.uniform(.8, 1.5), .32); U.laub(w, sx * 34.0, .5, z + 2.6, R.uniform(.7, 1.1), 40, .55)
    return w


def spuelgut(store):
    """In der Regenzeit laeuft der Gang voll. Darum haengen die Boote hoch an der Wand, Kerbhoelzer halten den Stand jedes Jahres fest, eine Rinne treibt Schoepfraeder."""
    K, U = _hand(); w, rock = _werkstatt(store, 'spuel', 95); R = w.r
    for x, y, z, _, power in LS:
        if y > 10: _leuchter(w, rock, x, y, z, K); continue
        sx = 1 if x > 0 else -1; K.gabel(w, sx * 33.5, -.2, 4.0, z, .2, 1.0); K.kapsel(w, sx * 33.5, 4.6, z, 1.2, .3)
    for z, sx in ((16, 1), (36, -1), (52, 1)):  # Boote unter der Decke
        q = rock((sx * 30, 12.6, z), (sx, .1, 0)); x = q.x - sx * 2.3; w.at(x, 11.6, z, 0, 0, sx * .5); U.kiel(w, 7.4, 1.9, .95, 'timber', 'timber2', 14); w.pop()
        for o in (-2.3, 2.3): u = rock((x, 12, z + o), (sx * .25, 1, 0)); w.rope((u.x, u.y + .2, z + o), (x - .8, 11.6, z + o), .05, .04, 'cloth2', 4); w.rope((u.x, u.y + .2, z + o), (x + .8, 11.8, z + o), .05, .04, 'cloth2', 4)
    for z, sx in ((5, -1), (20, -1), (31, 1), (47, -1), (70, 1)):  # Kerbholz: jedes Band ein Hochwasser
        w.tube([(sx * 33.0, -.2, z), (sx * 33.05, 4.4, z), (sx * 33.0, 8.6, z)], [.2, .18, .13], 'timber', 9)
        for i in range(9): y = 1.0 + .82 * i + R.uniform(-.2, .2); w.at(sx * 33.02, y, z); w.lathe([(.17, -.07), (.25, -.07), (.25, .07), (.17, .07)], ('red', 'ochre', 'indigo', 'cloth2')[(i * 3 + int(z)) % 4], 14); w.pop()
        K.scheibe(w, sx * 33.0, 8.9, z, .55, 'x', .16, 'timber', 'ochre')
    for sx, z0, z1 in ((1, 1, 23), (-1, 50, 71)):  # Rinne an der Wand
        for k in range(int((z1 - z0) / 3)):
            z = z0 + 3 * k; y = 3.4 - .05 * k; w.beam((sx * 33.5, -.2, z), (sx * 33.6, y, z), .16, .16, 'timber2')
            for o in (-.42, 0, .42): w.box(.36 if o else .72, .07 if not o else .4, 3.05, sx * 33.6 + o * (.86 if o else 1), y + (.05 if not o else .24), z + 1.5, 'timber' if (k + int(o * 3)) % 3 else 'timber2', .02)
        z = (z0 + z1) / 2; w.at(sx * 33.6, 2.6, z, 0, PI / 2, 0)
        w.tube([(math.cos(t) * 1.7, math.sin(t) * 1.7, 0) for t in (i / 22 * 2 * PI for i in range(23))], .08, 'timber2', 6, False)
        for i in range(10): t = i / 10 * 2 * PI; w.beam((0, 0, 0), (math.cos(t) * 1.75, math.sin(t) * 1.75, 0), .09, .09, 'timber2'); w.box(.34, .06, .7, math.cos(t) * 1.8, math.sin(t) * 1.8, 0, 'timber', .02, 0, 0, t)
        w.pop()
    for k in range(10): z = 2 + 7.1 * k; sx = 1 if k % 2 else -1; w.at(sx * (33.8 + R.uniform(0, 1)), .3, z, R.uniform(0, 3), R.uniform(0, 3), 0, R.uniform(.4, 1.0)); w.box(1.3, .9, 1.1, 0, 0, 0, 'lime2' if k % 3 else 'lime', .3); w.pop()
    return w


def doline():
    """Einsturztrichter ueber der groessten Kammer: ein Ring aus Kalkbaenken, Bloecke haengen noch am Rand, Wurzeln, Lianen und Farne wachsen hinein.
    y = 0 liegt an der Unterkante der Decke, das Land darueber beginnt bei 3,2. Loch 17 m Halbmesser, aussen 38 m."""
    K, U = _hand(); w = U.Work(97); R = w.r; n = 112; ph = [R.uniform(0, 6.28) for _ in range(6)]
    prof = [(16.4, -2.6), (17.0, -.6), (16.5, .2), (16.8, 2.0), (18.3, 2.5), (18.0, 4.6), (19.4, 5.1), (19.2, 7.2), (20.7, 7.7), (20.6, 9.6), (22.2, 10.3), (24.6, 10.9), (27.0, 9.9), (28.4, 7.8), (30.6, 6.9), (32.2, 4.9), (34.8, 3.9), (38.2, 1.6), (39.5, -1.5)]
    rim = lambda a: 1 + .055 * math.sin(3 * a + ph[0]) + .035 * math.sin(5 * a + ph[1]) + .02 * math.sin(11 * a + ph[2])
    crag = lambda a, i: rim(a) * (1 + .012 * math.sin(23 * a + ph[3] + i * 1.7) + .010 * math.sin(41 * a + ph[4] - i * 2.3) + .008 * (1 if math.sin(9 * a + i * 2.1) > .3 else -1))
    w.lathe(prof, 'lime', n, mod=crag)
    at = lambda a, r, y: (math.cos(a) * r * rim(a), y, math.sin(a) * r * rim(a))
    for k in range(46):  # lose Bloecke auf den Baenken und am Rand
        a = R.uniform(0, 2 * PI); r, y = R.choice(((17.7, 2.6), (18.8, 5.2), (20.1, 7.8), (22.6, 10.5), (25.4, 10.6), (29.5, 7.3), (33.4, 4.5))); g = R.uniform(.5, 1.7); x, y, z = at(a, r + .4, y + .1)
        w.at(x, y, z, R.uniform(-.25, .25), R.uniform(0, 3), R.uniform(-.25, .25), g); w.box(1.6, R.uniform(.7, 1.1), 1.2, 0, .2, 0, 'lime2' if k % 3 else 'lime', .2); w.pop()
    for k in range(54): a = R.uniform(0, 2 * PI); r, y = R.choice(((17.6, 2.5), (18.7, 5.1), (20.0, 7.7), (22.6, 10.4), (24.8, 10.8), (28.0, 8.4), (31.6, 6.0))); x, y, z = at(a, r + .3, y); U.moos(w, x, y, z, R.uniform(.8, 2.0), .3)
    for k in range(40): a = R.uniform(0, 2 * PI); r, y = R.choice(((18.0, 2.7), (19.2, 5.3), (20.5, 8.0), (23.2, 10.9), (25.6, 10.7), (27.6, 9.4))); x, y, z = at(a, r + .3, y + .5); U.laub(w, x, y, z, R.uniform(.9, 1.9), 54, R.uniform(.7, 1.15))
    for k in range(38): a = k / 38 * 2 * PI + R.uniform(-.06, .06); r, y = R.choice(((17.0, 1.6), (17.9, 4.2), (19.1, 6.8))); x, y, z = at(a, r - .3, y); U.liane(w, x, y, z, R.uniform(6, 17), R.uniform(.05, .1))
    for k in range(9):  # Wurzeln, die durch das Loch nach unten suchen
        a = k / 9 * 2 * PI + R.uniform(-.2, .2); p = [at(a, 24.5, 10.6), at(a + .03, 21.0, 10.4), at(a + .05, 18.6, 7.6), at(a + .06, 16.2, 2.5), at(a + .08, 15.6, -4.0)]; l = R.uniform(6, 16); x, y, z = p[-1]; p += [(x * .97, y - l * .5, z * .97), (x * .95, y - l, z * .95)]
        U.strang(w, p, R.uniform(.34, .62), 3, 1.6, 'root', 30, .6, .22, 8)
    for a, h, lean in ((.6, 11.5, .28), (2.5, 9.0, .36), (4.4, 12.5, .2)):  # Baeume, die sich zum Licht neigen
        x, y, z = at(a, 24.6, 10.2); d = V((-math.cos(a), 0, -math.sin(a))); top = V((x, y, z)) + d * h * lean + V((0, h, 0)); U.strang(w, [(x, y - 1, z), tuple(V((x, y, z)) + d * h * lean * .3 + V((0, h * .5, 0))), tuple(top)], .85, 4, .8, 'root', 18, .62, .45, 9)
        for q in range(5): U.wurzel(w, (x, y + .6, z), (x + R.uniform(-3.4, 3.4), y - .6, z + R.uniform(-3.4, 3.4)), .32, .08, .8)
        for q in range(9): b = top + V((R.uniform(-3.6, 3.6), R.uniform(-1.6, 2.4), R.uniform(-3.6, 3.6))); U.wurzel(w, tuple(top - V((0, 1.2, 0))), tuple(b), .2, .06, .5); U.laub(w, b.x, b.y, b.z, R.uniform(1.8, 2.7), 86, 1.05)
    return w


def lichtgarten():
    """Wo das Tageslicht den Hoehlenboden erreicht, waechst ein Streifen Wald: Bloecke der Decke, Farne, junge Staemme. 26 m lang (z), 3 m breit, Bahn bei x < 0."""
    K, U = _hand(); w = U.Work(98); R = w.r
    for k in range(15): z = -12.5 + 1.75 * k + R.uniform(-.5, .5); g = R.uniform(.6, 1.6) * (1.2 - .5 * abs(z) / 13); w.at(R.uniform(1.0, 2.6), .1, z, R.uniform(-.4, .4), R.uniform(0, 3), R.uniform(-.4, .4), g); w.box(1.7, 1.2, 1.4, 0, .2, 0, 'lime' if k % 3 else 'lime2', .26); w.pop(); U.moos(w, R.uniform(.6, 2.4), .35 * g + .3, z + .5, R.uniform(.6, 1.1), .35)
    for k in range(22): z = R.uniform(-12, 12); U.laub(w, R.uniform(.8, 2.9), R.uniform(.4, .9), z, R.uniform(.6, 1.25) * (1.15 - .4 * abs(z) / 12), 46, R.uniform(.5, .95))
    for z, h in ((-6.5, 5.2), (1.2, 7.6), (7.8, 4.4)):
        U.strang(w, [(1.9, -.2, z), (1.7, h * .55, z + .3), (1.2, h, z + .1)], .26, 3, .7, 'root', 14, .62, .4, 7)
        for q in range(5): b = (1.2 + R.uniform(-1.3, .9), h + R.uniform(-.5, 1.1), z + R.uniform(-1.4, 1.4)); U.laub(w, *b, R.uniform(.9, 1.5), 60, .8)
    return w


FIT = {'domgut': domgut, 'wurzelgut': wurzelgut, 'spuelgut': spuelgut}
AUSSEN = {'doline': doline, 'lichtgarten': lichtgarten}
