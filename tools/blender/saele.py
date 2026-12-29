# Fuenf Saele fuer die Haupttunnel von Duenenpass und Arena (2KR, neunte Runde, 29.12.2026). Alles eigene Entwuerfe.
#
#   blender -b -P tools/blender/fels.py -- <fels.json> --only spalt,kristall,orgel,saeulen,kachel [--bild /ordner] [--fein .6]
#   blender -b -P tools/blender/tatooine.py -- <tatooine.json> --only klammern,drusen,pflasterwerk,saalgut,kachelwerk      (NACH dem Fels)
#
# Alle vier Haupttunnel des Duenenpasses waren dieselbe Roehre, in der Arena drei von vier. Jetzt wechselt, wodurch man faehrt:
#   spalt     Duenenpass   eine Verwerfung hat den Berg aufgerissen: schraeg stehende Waende, oben ein schmaler Schlitz, Stahlstreben halten sie auseinander
#   kristall  Duenenpass   in Hohlraeumen des Rostfelsens ist Gips gewachsen: mannsdicke helle Balken stehen quer ueber der Bahn
#   orgel     Duenenpass   ein Gang aus Basalt, in Saeulen erkaltet: an den Seiten stehen sie, von der Decke haengen ihre Enden, unten werden Pflastersteine gebrochen
#   saeulen   Arena        ein Saal, in den Kalk gehauen: dicke Pfeiler tragen die Decke, das Licht kommt aus den Gaengen dahinter
#
#   kachel    Arena        der Eingang zum Markt: Gurtbogen alle sechs Meter, dazwischen gefaltetes Gewoelbe, Nischen mit Baenken, ein Fries aus glasierten Kacheln
#
# Bauweise, Lichtraum und gleiche Enden wie in gaenge.py.
import math
import numpy as np
import fels
from fels import LONG, PI, V, Stone, _h, _werkstatt, noise
from gaenge import P, _gang, arch, cage, cells, ease

# ================================================================ Donnerspalt: halbe Breite 23,5 m, 26 m hoch
WS = 23.5
LS = [(-3.5 if k % 2 else 8.0, 11.2, 6 + 12 * k, (0, 0, 0), 66) for k in range(6)] + [(sx * 21.7, 1.3, 12 * k, (-sx * .32, .94, 0), 48) for k in range(1, 6) for sx in (-1, 1) if (k + (sx > 0)) % 2]


def spalt():
    def dist(a, b, c):
        up = np.maximum(b - 5.5, 0); mid = .3 * up + 1.1 * noise(a * 0, b / 9, c / 14.4, 3, P(14.4)) * ease(up / 5)
        half = WS - .45 - .66 * up - .012 * up * up + .9 * noise(np.sign(a) * 3, b / 8, c / 12, 7, P(12)) * ease(up / 4)
        return np.maximum((np.abs(a - mid) - half) * .82, b - 25.4 - .9 * noise(a / 6, b * 0, c / 9, 4, P(9)))

    def detail(a, b, c, d, st):
        i, (ja, jc), de, dj, _ = st.blocks(a, b, c, a + .5 * noise(a / 2.4, b / 2.4, c / 3, 13, P(3)), b - .24 * a + .7 * noise(a / 7, b / 7, c / 9, 9, P(9)), c + .5 * noise(a / 2.7, b / 2.7, c / 3, 15, P(3)))
        rnd = _h(i * 57 + 5, ja, jc + 900, 77); mirror = (a > 0) * ease((noise(a * 0, b / 7, c / 9, 5, P(9)) - .02) / .22) * ease((b - 2) / 3)  # Harnisch: wo die Bloecke aneinander entlanggeschrammt sind, ist die Wand blank und gerillt
        g = .8 * noise(a / 9, b / 8, c / 12, 6, P(12)) + ((rnd - .5) * 1.8 - np.where(rnd > .9, 1.2, 0) - .36 * np.exp(-(de / .16) ** 2) - .32 * np.exp(-(dj / .17) ** 2)) * (1 - .85 * mirror)
        g -= mirror * (.3 * (.5 + .5 * noise(b / .62, a * 0, c / 24, 41, P(24))) + .1 * (.5 + .5 * noise(b / .24, a * 0, c / 18, 42, P(18))))
        return g + (.14 * noise(a / .9, b / .8, c / .9, 21, P(.9)) + .06 * noise(a / .4, b / .36, c / .4, 22, P(.4))) * (1 - .7 * mirror)
    return _gang('spalt', .235, WS, 27.6, 28.2, dist, detail, Stone(221, -12, 44, (.9, 2.8), (1.6, 5.0), LONG), .32, 6, LS, 2.2)


# ================================================================ Gipshallen: halbe Breite 23,5 m, 26 m hoch
LG = [(sx * 17.2, 14.6, 9 + 18 * k, (0, 0, 0), 70) for k in range(4) for sx in (-1, 1) if (k + (sx > 0)) % 2] + [(sx * 21.6, 1.2, 18 * k + 1.5, (-sx * .3, .95, 0), 52) for k in range(1, 4) for sx in (-1, 1)] + [(0, 20.6, 27, (0, 0, 0), 34), (2, 20.6, 63, (0, 0, 0), 34)]


def kristall():
    def dist(a, b, c):
        return arch(a, b, WS - .5 + 1.7 * np.maximum(0, noise(np.sign(a) * 3, b * 0, c / 18, 3, P(18))), 24.4 + 1.2 * noise(a * 0, b * 0, c / 14.4, 4, P(14.4)), 2.5) * 19

    def detail(a, b, c, d, st):
        arc = np.arctan2(b * 1.1, a) * 20; shift = .4 * noise(a / 3, b / 3, c / 3.6, 13, P(3.6))
        f1, _, who = cells(arc / 1.5 + shift, c / 1.5 + shift, P(1.5), 94); e1, _, wo = cells(arc / .5 + shift, c / .5 + shift, P(.5), 95)
        druse = ease((noise(a / 7, b / 6, c / 9, 5, P(9)) - .04) / .18) * ease((b - 1) / 3)  # ausgekleidete Hohlraeume: spitze Kristalle in einer Mulde
        i, (ja, jc), de, dj, _ = st.blocks(a, b, c, a + .5 * noise(a / 2.4, b / 2.4, c / 3, 14, P(3)), b + .12 * a + .6 * noise(a / 6, b / 6, c / 7.2, 9, P(7.2)), c + .5 * noise(a / 2.7, b / 2.7, c / 3, 15, P(3))); rnd = _h(i * 57 + 5, ja, jc + 900, 77)
        g = .7 * noise(a / 9, b / 8, c / 9, 6, P(9)) + (1 - druse) * ((rnd - .5) * 1.3 - .28 * np.exp(-(de / .15) ** 2) - .22 * np.exp(-(dj / .15) ** 2))
        g += druse * (np.maximum(0, 1 - f1 / .62) * (.5 + 1.7 * who ** 2) + np.maximum(0, 1 - e1 / .6) * (.12 + .3 * wo) - 1.0)
        return g + .12 * noise(a / .9, b / .8, c / .9, 21, P(.9)) * (1 - druse) + .05 * noise(a / .4, b / .36, c / .4, 22, P(.4))
    return _gang('kristall', .235, WS, 28.4, 28.2, dist, detail, Stone(231, -8, 40, (.6, 2.0), (1.4, 4.6), LONG), .34, 5.5, LG, 1.9)


# ================================================================ Pfeilersaal: halbe Breite 20,4 m, 27 m hoch, sechs Joche von zwoelf Metern
WP = 20.4
LP = [(sx * 25.9, 8.3, 6 + 12 * k, (0, 0, 0), 78) for k in range(6) for sx in (-1, 1)] + [(sx * 21.5, 15.8, 3 + 6 * i, (0, 0, 0), 9) for i in range(12) for sx in (-1, 1) if (i * 5 + (sx > 0) * 3) % 4 < 2]
half_round = lambda q, r: r * np.sqrt(np.maximum(0, 1 - np.minimum(1, q / r) ** 2))


def saeulen():
    def dist(a, b, c):
        t = np.abs(a); q = np.abs((c % 12) - 6); n = np.abs((c % 6) - 3)
        nave = np.maximum(t - 19.95, b - 19.6 - 5.6 * np.sqrt(np.maximum(0, 1 - np.minimum(1, t / 20.8) ** 2)))
        door = np.maximum.reduce([q - 3.9, b - 8.4 - half_round(q, 3.9), t - 24.6, 19 - t]); aisle = np.maximum.reduce([23.3 - t, t - 28.6, b - 9.6 - half_round(np.abs(t - 25.95), 2.9)])
        light = np.maximum.reduce([n - .85, b - 16.6 - half_round(n, .85), 14.9 - b, t - 22.3, 19 - t]); return np.minimum.reduce([nave, door, aisle, light])

    def detail(a, b, c, d, st):
        t = np.abs(a); q = np.abs((c % 12) - 6); i, (ja, jc), de, dj, _ = st.blocks(a, b, c, a + .4 * noise(a / 2.4, b / 2.4, c / 3, 13, P(3)), b + .4 * noise(a / 8, b / 8, c / 9, 9, P(9)), c + .4 * noise(a / 2.7, b / 2.7, c / 3, 15, P(3))); rnd = _h(i * 57 + 5, ja, jc + 900, 77)
        lost = ease((noise(a / 6, b / 5, c / 7.2, 5, P(7.2)) - .2) / .18)  # hier ist die behauene Haut abgefallen
        run = np.where(b > 20, a, b); row = np.floor(run / .55).astype(np.int64); lean = np.where(row % 2, 1, -1); pick = (c + lean * .5 * (run % .55)) / .3
        g = -(1 - lost) * .055 * (.5 + .5 * np.cos(2 * PI * pick)) * (_h(row, np.floor(pick).astype(np.int64) % P(.3), np.int64(4), 61) > .22)
        face = (t < 21.6) * (t > 18) * (1 - lost)  # die Seite zur Bahn: Kehlen im Pfeiler, ein Wulst am Kopf, darueber ein Band aus Rauten
        post = face * (q > 4.15) * ease((b - 2.2) / .3) * ease((11.6 - b) / .3); g -= post * .2 * (.5 + .5 * np.cos(2 * PI * c / .75)); g += face * (q > 4.15) * .24 * (np.exp(-((b - 12.1) / .3) ** 2) + np.exp(-((b - 1.7) / .34) ** 2))
        rhomb = np.abs((c / 1.5) % 1 - .5) * 2 + np.abs((b - 13.75) / .62); g -= face * (np.abs(b - 13.75) < .95) * (.07 + .15 * (rhomb < .82)); g += face * .16 * (np.exp(-((b - 12.95) / .12) ** 2) + np.exp(-((b - 14.55) / .12) ** 2))
        g -= lost * (.12 + .55 * rnd + .2 * np.exp(-(de / .12) ** 2) + .16 * np.exp(-(dj / .13) ** 2))
        return g + .2 * noise(a / 6, b / 6, c / 7.2, 6, P(7.2)) + .06 * noise(a / .7, b / .6, c / .72, 21, P(.72)) * (.4 + lost) + .03 * noise(a / .34, b / .3, c / .36, 22, P(.36))
    return _gang('saeulen', .22, WP, 30.8, 28.4, dist, detail, Stone(241, -3, 34, (.4, 1.3), (.9, 2.8), LONG), .3, 6.5, LP, .8)


# ================================================================ Basaltorgel: halbe Breite 23,5 m, 26 m hoch
LO = [(sx * 14.5, 17.2, 6 + 12 * k, (0, 0, 0), 62) for k in range(6) for sx in (-1, 1) if (k + (sx > 0)) % 2] + [(sx * 21.7, 1.3, 12 * k + 2, (-sx * .3, .95, 0), 56) for k in range(6) for sx in (-1, 1) if (k * 2 + (sx > 0)) % 3 < 2]


def orgel():
    top = lambda a: 25.2 * np.maximum(0, 1 - np.minimum(1, np.abs(a) / (WS + .5)) ** 2.7) ** (1 / 2.7)  # Hoehe der Decke ueber der Stelle a
    def dist(a, b, c): return arch(a, b, WS + .5, 25.2, 2.7) * 19

    def detail(a, b, c, d, st):
        """Der Grundriss ist in Vielecke geteilt. Jede Saeule steht ab ihrer eigenen Hoehe: an der Seite bis zum Boden, in der Mitte haengt nur ihr Ende."""
        size = 1.5; u = a / size + .22 * noise(a / 4, b * 0, c / 4.5, 51, P(4.5)); v = c / size + .22 * noise(a / 4 + 9, b * 0, c / 4.5, 52, P(4.5)); pv = P(size)
        i, j = np.floor(u).astype(np.int64), np.floor(v).astype(np.int64); near = np.full(a.shape, 9, np.float32); own = near.copy(); own2 = near.copy(); void = near.copy(); s0 = np.zeros(a.shape, np.float32)
        for p in (-1, 0, 1):
            for q in (-1, 0, 1):
                m, n = i + p, (j + q) % pv; cu = m + .2 + .6 * _h(m, n, np.int64(1), 97); dd = np.hypot(cu - u, j + q + .2 + .6 * _h(m, n, np.int64(2), 97) - v); rnd = _h(m, n, np.int64(3), 97); t0 = cu * size
                low = top(t0) + (rnd - .5) * 2.6 - np.where(rnd > .93, 2.2, 0) + .8 * noise(t0 / 7, t0 * 0, (j + q) * size / 9, 53, P(9)); low = np.where(np.abs(t0) > WS - .9 + .7 * rnd, -9, low)
                s = b - low; s0 = np.where(dd < near, s, s0); near = np.minimum(near, dd); here = s > 0
                own2 = np.where(here, np.where(dd < own, own, np.minimum(own2, dd)), own2); own = np.where(here, np.minimum(own, dd), own); void = np.where(here, void, np.minimum(void, dd))
        side = (np.minimum(void, 3) - np.minimum(own, 3)) * .5 * size; f = np.where(s0 > 0, np.minimum(s0, side), np.maximum(s0, side))
        f -= .2 * np.exp(-((own2 - own) / .09) ** 2) * (own2 < 8)  # die Fuge zwischen zwei Saeulen
        ring = _h(i * 31 + 7, j % pv, np.int64(5), 98); f -= (s0 > 0) * .1 * np.exp(-((((b + ring * 3) % 1.9) - .95) / .05) ** 2)  # Querrisse, an ihnen brechen sie ab
        return np.clip(f, -3, 3) - d + .07 * noise(a / .8, b / 1.6, c / .8, 21, P(.8)) + .035 * noise(a / .3, b / .5, c / .3, 22, P(.3))
    return _gang('orgel', .22, WS, 27.4, 28.6, dist, detail, Stone(251, -4, 40, (3, 6), (2, 5), LONG), .32, 6, LO, 1.9)


# ================================================================ Kachelgang: halbe Breite 20,4 m, 27 m hoch, zwoelf Joche von sechs Metern
LK = [(sx * 21.6, 5.6, 3 + 6 * k, (0, 0, 0), 26) for k in range(12) for sx in (-1, 1) if (k + (sx > 0)) % 2] + [(0, 23.0, 6 * k + 3, (0, 0, 0), 20) for k in range(12) if k % 2] + [(sx * 17.6, 14.4, 12 * k, (-sx * .55, .83, 0), 34) for k in range(6) for sx in (-1, 1)]


def kachel():
    def dist(a, b, c):
        t = np.abs(a); q = np.abs((c % 6) - 3)  # 0 = Mitte des Jochs, 3 = Gurtbogen
        shell = arch(a, b, WP - .3, 25.6, 2.25) * 17; vault = 1.9 * ease((b - 10.5) / 3) * np.sqrt(np.maximum(0, 1 - (q / 3) ** 2)); rib = 1.15 * ease((q - 2.28) / .16) * ease((b - 1) / .4)
        niche = np.maximum.reduce([q - 1.95, b - 6.6 - half_round(q, 1.95), t - 23.4, 17 - t, .9 - b]); eye = np.maximum(np.hypot(q, a / 1.0) - 1.5, 21 - b); return np.minimum(np.minimum(np.minimum(shell - vault, shell) + rib, niche), np.maximum(eye, b - 28.2))

    def detail(a, b, c, d, st):
        t = np.abs(a); q = np.abs((c % 6) - 3); k = np.floor(c / 6); i, (ja, jc), de, dj, _ = st.blocks(a, b, c, a + .3 * noise(a / 2.4, b / 2.4, c / 3, 13, P(3)), b + .2 * noise(a / 8, b / 8, c / 9, 9, P(9)), c); rnd = _h(i * 57 + 5, ja, jc + 900, 77)
        lost = ease((noise(a / 5, b / 4, c / 7.2, 5, P(7.2)) - .3) / .1); run = np.hypot(np.maximum(b - 9, 0), 0) + (WP - np.minimum(t, WP)) * .9  # hier fiel der Putz
        fold = np.abs(((run / 1.5) % 1) - .5) * 2 + np.abs(((c / 1.5) % 1) - .5) * 2; web = (b > 12.4) * (q < 2.2) * (1 - lost); g = -web * (.34 * np.maximum(0, 1 - fold) + .1 * (np.abs(fold - 1) < .16))  # gefaltete Zellen zwischen den Gurten
        face = (t > 14) * (1 - lost); g += face * .26 * (np.exp(-((b - 8.95) / .16) ** 2) + np.exp(-((b - 11.75) / .16) ** 2)) - face * (np.abs(b - 10.35) < 1.2) * .16  # Gesimse, dazwischen liegt der Fries vertieft
        g += face * (np.abs(np.hypot(q, np.maximum(b - 6.6, 0)) - 2.3) < .2) * (b > .9) * .2 + (q > 2.45) * (b < 1.5) * .3  # Rahmen der Nische, Sockel des Pfeilers
        g -= lost * (.2 + .3 * rnd + .16 * np.exp(-(de / .1) ** 2) + .14 * np.exp(-(dj / .1) ** 2))
        return g + .05 * noise(a / .7, b / .6, c / .72, 21, P(.72)) * (.4 + 2 * lost) + .022 * noise(a / .3, b / .28, c / .3, 22, P(.3)) + .12 * noise(a / 6, b / 6, c / 9, 6, P(9))
    return _gang('kachel', .19, WP, 26.0, 29.0, dist, detail, Stone(261, -3, 34, (.5, .7), (1.0, 1.6), LONG), .3, 5.5, LK, .5)


ROCK = {'spalt': spalt, 'kristall': kristall, 'orgel': orgel, 'saeulen': saeulen, 'kachel': kachel}
INSIDE = {'spalt': LS, 'kristall': LG, 'orgel': LO, 'saeulen': LP, 'kachel': LK}


# ================================================================ Einbauten
def _toward(w, p, d):
    """Koordinaten, deren Hochachse von `p` nach `d` zeigt, gerechnet im laufenden System (ohne das lagen die Scherben der Kisten mitten auf der Bahn)."""
    q = V(d).normalized().to_track_quat('Y', 'Z').to_matrix().to_4x4(); q.translation = V(p); w.m.append(w.m[-1] @ q)


def _flood(w, x, z, sx, mat='warm'):
    """Strahler am Wandfuss, er steht auf einer Platte und leuchtet die Wand hinauf."""
    w.box(1.0, .14, 1.0, x, .1, z, 'iron', .03); w.tube([(x, .1, z), (x, .75, z)], .1, 'steel', 9); _toward(w, (x, 1.1, z), (-sx * .32, .94, 0))
    w.lathe([(0, -.42), (.34, -.4), (.5, -.12), (.54, .16), (.47, .16), (.42, -.06), (0, -.1)], 'hull2', 20); w.lathe([(0, .02), (.41, .02), (.41, .07), (0, .1)], mat, 18)
    for i in range(3): t = i / 3 * PI; w.beam((math.cos(t) * .52, .17, math.sin(t) * .52), (-math.cos(t) * .52, .17, -math.sin(t) * .52), .025, .025, 'iron', 0)
    w.pop(); w.tube([(x, .1, z + .4), (x + sx * .5, .06, z + 1.4), (x + sx * .7, .06, z + 4.2)], .045, 'rubber', 6)


def klammern(store):
    """Streben, die den Spalt offen halten: Teleskoprohre mit Spindel, Druckplatten im Fels, Zugstangen dazu, an jeder haengt eine Lampe."""
    w, rock = _werkstatt(store, 'spalt', 33); R = w.r
    for k in range(6):
        z = 6 + 12 * k; x0 = -3.5 if k % 2 else 8.0; mid = 3 + (k % 3); y = 13.0 + .5 * (k % 2); p, q = rock((mid, y, z), (-1, .02, 0)), rock((mid, y, z), (1, .03, 0)); d = q - p; at = lambda f: p + d * f
        w.tube([at(-.02), at(.62)], .3, 'rust', 16, False); w.tube([at(.55), at(1.02)], .21, 'iron', 16, False)
        for f, r, m in ((.06, .36, 'iron'), (.3, .345, 'ochre'), (.34, .345, 'ochre'), (.6, .42, 'steel'), (.635, .36, 'steel'), (.94, .28, 'iron')): w.tube([at(f), at(f) + d.normalized() * .34], r, m, 16)
        for e, s in ((p, 1), (q, -1)):  # Druckplatte mit Rippen und Ankern
            _toward(w, e + d.normalized() * s * .12, d * s); w.box(1.9, .16, 1.9, 0, .0, 0, 'rust', .04)
            for i in range(4): t = i * PI / 2 + PI / 4; w.beam((math.cos(t) * .95, .05, math.sin(t) * .95), (math.cos(t) * .3, .75, math.sin(t) * .3), .1, .14, 'iron', .01); w.lathe([(0, .08), (.11, .08), (.11, .2), (0, .22)], 'steel', 6).matrix_world = w.m[-1] @ __import__('mathutils').Matrix.Translation((math.cos(t + .6) * 1.0, 0, math.sin(t + .6) * 1.0))
            w.pop()
        a, b = rock((mid + 1, y + 6.2, z + 4.2), (-1, 0, 0)), rock((mid + 1, y + 6.2, z + 4.2), (1, 0, 0)); w.tube([a + V((-.3, 0, 0)), b + V((.3, 0, 0))], .15, 'iron', 10, False)
        for f in (.25, .75): w.beam(at(f), a + (b - a) * f, .09, .09, 'steel', .01)
        l = V((x0, 11.2, z)); w.rope(V((x0, y - .2, z)), l + V((0, .6, 0)), .02, .035); w.at(l.x, l.y, l.z); cage(w, .5, 1.25); w.pop()
        w.rope(at(.12) + V((0, .4, 0)), at(.12) + V((0, .4, 12)), .8, .05); w.rope(at(.14) + V((0, .5, 0)), at(.14) + V((0, .5, 12)), 1.0, .035)
    for x, y, z, a, power in LS:
        if power < 60: _flood(w, x, z, 1 if x > 0 else -1)
    for z, sx in ((11, -1), (47, 1)):  # Ersatzstreben, liegen am Rand bereit
        for i in range(4): w.tube([(sx * 22.3 + sx * .1 * (i % 2), .35 + .5 * (i // 2), z + .5 * (i % 2)), (sx * 22.3 + sx * .1 * (i % 2), .35 + .5 * (i // 2), z + 5.4 + .4 * i)], .24, ('rust', 'iron', 'ochre')[i % 3], 14)
        for j in (1, 4.6): w.box(1.3, .14, .22, sx * 22.4, .1, z + j, 'clay', .02)
    return w


def drusen(store):
    """Gipskristalle: Buendel aus sechseckigen Balken mit Spitze. Die grossen stehen quer im Raum und stuetzen sich an der anderen Seite ab, am Rand wachsen kleine."""
    w, rock = _werkstatt(store, 'kristall', 35); R = w.r; pale = ('salt', 'cloth2', 'salt', 'plaster')
    def grow(p, d, length, r):
        d = V(d).normalized(); hit = rock(V(p) + d * 1.5, d); length = min(length, (hit - V(p)).length + 1.0); q = V(p) + d * length
        for s in np.linspace(0, 1, 9):  # nichts Tieferes als zehn Meter ueber der Bahn
            e = V(p) + d * length * float(s)
            if abs(e.x) < 21.6 and e.y - r < 9.9: return
        _toward(w, V(p) - d * .9, d); w.lathe([(0, 0), (r, 0), (r * .985, length - .9 - 1.3 * r), (r * .4, length - .2 * r), (0, length)] if length > 3 * r else [(0, 0), (r, 0), (0, length)], R.choice(pale), 6); w.pop()
    for z, sx in ((6, 1), (19, -1), (33, 1), (46, -1), (60, 1)):
        base = rock((sx * 14, 14.5 + R.uniform(-1, 2.5), z), (sx, .1, 0)); aim = V((-sx, R.uniform(.05, .34), R.uniform(-.5, .5)))
        for i in range(R.choice((4, 5, 6))):
            d = aim + V((R.uniform(-.1, .1), R.uniform(-.16, .3), R.uniform(-.45, .45))); grow(rock(base + V((-sx * 3, R.uniform(-1.2, 2.4), R.uniform(-2.2, 2.2))), (sx, .05, 0)), d, R.uniform(7, 15) if i else R.uniform(26, 36), R.uniform(.28, .62) if i else R.uniform(.85, 1.15))
        for i in range(16): grow(rock(base + V((-sx * 3, R.uniform(-2.6, 3.4), R.uniform(-3.6, 3.6))), (sx, .05, 0)), V((-sx, R.uniform(-.7, .8), R.uniform(-.9, .9))), R.uniform(.8, 3.4), R.uniform(.07, .22))
    for z in range(4, 72, 9):  # von der Decke
        top = rock((R.uniform(-9, 9), 15, z + R.uniform(-2, 2)), (0, 1, 0))
        for i in range(7): grow(rock(top + V((R.uniform(-2, 2), -4, R.uniform(-2, 2))), (0, 1, 0)), V((R.uniform(-.7, .7), -1, R.uniform(-.7, .7))), R.uniform(1.2, 6.4), R.uniform(.12, .42))
    for z in range(3, 72, 6):  # am Wandfuss
        for sx in (-1, 1):
            if R.random() < .35: continue
            for i in range(R.randint(5, 9)): p = V((sx * R.uniform(22.3, 23.2), .1, z + R.uniform(-1.6, 1.6))); grow(p, V((sx * R.uniform(-.02, .5), 1, R.uniform(-.55, .55))), R.uniform(.6, 3.2), R.uniform(.08, .3))
    for x, y, z, a, power in LG:
        sx = 1 if x > 0 else -1
        if y < 5: _flood(w, x, z, sx)
        else: l = V((x, y, z)); w.rope(rock(l, (0, 1, 0)), l + V((0, .6, 0)), .02, .035); w.at(l.x, l.y, l.z); cage(w, .46, 1.2); w.pop()
    for z, sx in ((24, 1), (54, -1)):  # wer sie bricht: Leiter, Kisten mit Scherben
        w.at(sx * 22.4, 0, z)
        for i in (-.3, .3): w.beam((sx * .1, .1, i), (sx * .9, 6.4, i), .08, .12, 'iron', .01)
        for i in range(14): w.tube([(sx * (.14 + .056 * i), .5 + .43 * i, -.3), (sx * (.14 + .056 * i), .5 + .43 * i, .3)], .03, 'steel', 6)
        for i in range(3):
            w.box(.95, .7, 1.2, -sx * .1, .4, 1.6 + i * 1.5, ('ochre', 'hull2', 'clay')[i], .04)
            for j in range(5): _toward(w, (-sx * .1 + R.uniform(-.3, .3), .55, 1.6 + i * 1.5 + R.uniform(-.4, .4)), (R.uniform(-.6, .6), 1, R.uniform(-.6, .6))); w.lathe([(0, 0), (.09, 0), (.085, .5), (0, .7)], 'salt', 6); w.pop()
        w.pop()
    return w


def saalgut(store):
    """Was der Markt hier lagert: Ballen, Kruege und Kisten in den Seitengaengen, Tuchbahnen in den Bogen, Oellampen an Ketten."""
    w, rock = _werkstatt(store, 'saeulen', 37); R = w.r
    for x, y, z, a, power in LP:
        l = V((x, y, z)); sx = 1 if x > 0 else -1
        if power > 40:
            top = rock(l, (0, 1, 0)); w.at(l.x, l.y, l.z); w.lathe([(0, -.5), (.34, -.46), (.66, -.2), (.74, .04), (.66, .02), (.3, -.26), (0, -.3)], 'brass', 24); w.lathe([(0, -.24), (.3, -.2), (.5, -.04), (.34, .06), (.16, .34), (0, .5)], 'warm', 18); w.pop()
            for i in range(3): t = i / 3 * 2 * PI + .4; w.rope(l + V((math.cos(t) * .7, .02, math.sin(t) * .7)), top + V((math.cos(t) * .12, .1, math.sin(t) * .12)), .01, .022)
        else: w.at(x, y - .75, z); w.lathe([(0, 0), (.36, .02), (.4, .22), (.24, .4), (.3, .5)], 'clay', 18); w.lathe([(0, .3), (.2, .34), (.16, .6), (.05, .82), (0, .86)], 'warm', 12); w.pop()
    for k in range(6):
        for sx in (-1, 1):
            z = 6 + 12 * k; kind = (k * 2 + (sx > 0)) % 5
            for s in (-1, 1):  # Tuch, aus dem Bogen gerafft
                tint = ('cloth', 'cloth2', 'teal', 'ochre')[(k + (s > 0) + 2 * (sx > 0)) % 4]
                for i in range(9): f = i / 8; w.at(sx * 22.6, 11.7 - 3.6 * f - .5 * math.sin(f * PI), z + s * (.5 + 3.1 * f ** .6), 0, .1 * math.sin(i * 2.1), s * .5 * (1 - f)); w.box(.05, .62, .5 + .12 * math.sin(i * 1.7), 0, 0, 0, tint, .015); w.pop()
            x = sx * 26.2
            if kind in (0, 3):
                for i in range(7): w.at(x + R.uniform(-.2, .2), .5 + .86 * (i // 3 if i < 6 else 2), z - 2.3 + (i % 3) * 1.5 + .7 * (i // 3 % 2), 0, 0, PI / 2); w.lathe([(0, -.95), (.44, -.95), (.47, -.8), (.47, .8), (.44, .95), (0, .95)], ('cloth', 'cloth2', 'teal')[i % 3], 18); [w.lathe([(.48, j - .05), (.5, j), (.48, j + .05)], 'clay', 18) for j in (-.5, .5)]; w.pop()
            elif kind in (1, 4):
                for i in range(9): r = R.uniform(.34, .58); w.at(x + R.uniform(-1.1, 1.1), .02, z - 3 + i * .74, 0, 0, 0, r * 2); w.lathe([(0, 0), (.3, .02), (.46, .4), (.5, .72), (.36, 1.1), (.2, 1.26), (.25, 1.4), (.19, 1.4), (.15, 1.24)], ('clay', 'plaster', 'rust')[i % 3], 24); w.pop()
            else:
                for i in range(6): s = R.uniform(.9, 1.3); w.at(x + R.uniform(-.7, .7), s * .5 + (1.15 if i > 3 else 0), z - 2.6 + (i % 4) * 1.6, 0, R.uniform(-.2, .2), 0); w.box(s * 1.1, s, s * 1.2, 0, 0, 0, ('ochre', 'hull2', 'clay')[i % 3], .05); [w.box(s * 1.14, .08, s * 1.24, 0, e * s, 0, 'iron', .01) for e in (-.3, .3)]; w.pop()
    return w


def _hexa(w, r, h, mat='basalt'): w.lathe([(0, 0), (r, 0), (r, h), (0, h)], mat, 6, bevel=.02)


def pflasterwerk(store):
    """Steinbruch fuer Pflaster: Netze unter der Decke fangen, was herunterkommt, am Fuss liegen gebrochene Saeulen, eine Saege schneidet sie in Scheiben."""
    w, rock = _werkstatt(store, 'orgel', 39); R = w.r
    for k in range(6):  # Fangnetz je Joch, an Ankern im Fels, haengt durch
        z0, z1 = 12 * k + 1.2, 12 * k + 10.8; n, m = 17, 9
        def net(u, v): x = -13 + 26 * u; return V((x, 17.4 - 2.1 * math.sin(u * PI) * math.sin(v * PI) - .9 * (2 * u - 1) ** 2 + .25 * math.sin(u * 9 + k), z0 + (z1 - z0) * v))
        for i in range(n): w.tube([net(i / (n - 1), j / 10) for j in range(11)], .022 if i % 8 else .045, 'steel', 4, False)
        for j in range(m): w.tube([net(i / 16, j / (m - 1)) for i in range(17)], .022 if j % 8 else .045, 'steel', 4, False)
        for u in (0, .25, .5, .75, 1):
            for v in (0, 1): p = net(u, v); a = rock(p, ((u - .5) * .9, 1, 0)); w.rope(p, a, .02, .03); _toward(w, a, (0, -1, 0)); w.lathe([(0, 0), (.24, 0), (.24, .07), (.09, .1), (.09, .3), (0, .32)], 'rust', 10); w.pop()
        for _ in range(5): u, v = R.uniform(.25, .75), R.uniform(.2, .8); p = net(u, v); _toward(w, p + V((0, .18, 0)), (R.uniform(-1, 1), R.uniform(.1, .6), R.uniform(-1, 1))); _hexa(w, R.uniform(.3, .55), R.uniform(.5, 1.3)); w.pop()
    for x, y, z, a, power in LO:
        sx = 1 if x > 0 else -1
        if y < 5: _flood(w, x, z, sx, 'cool')
        else: l = V((x, y, z)); w.rope(rock(l, (0, 1, 0)), l + V((0, .6, 0)), .02, .035); w.at(l.x, l.y, l.z); cage(w, .5, 1.25, 'cool'); w.pop()
    for z, sx in ((9, 1), (28, -1), (45, 1), (63, -1)):  # gebrochene Saeulen, gestapelt und mit Keilen gesichert
        for i, (dx, dy) in enumerate(((0, .52), (.98, .52), (.49, 1.38))): w.at(sx * (22.0 + dx), dy, z - 1.6 + .2 * i, PI / 2, 0, 0); _hexa(w, .5, 3.4 + .3 * i); w.pop()
        for j in (-1.2, 1.4): w.box(2.4, .12, .24, sx * 22.4, .08, z + j, 'clay', .02)
        for i in range(3):  # Scheiben auf der Palette
            for j in range(R.randint(4, 7)): w.at(sx * (22.2 + .5 * (i % 2)), .16 + .17 * j, z + 3.4 + i * 1.02, 0, R.uniform(-.2, .2), 0); _hexa(w, .5, .15); w.pop()
        w.box(2.0, .1, 3.4, sx * 22.4, .07, z + 4.4, 'clay', .02)
    for z, sx in ((18, -1), (54, 1)):  # Seilsaege: zwei Raeder in einem Rahmen, dazwischen laeuft das Seil durch den Stein
        w.at(sx * 22.3, 0, z)
        for i in (-1.7, 1.7): w.beam((0, 0, i), (0, 4.6, i), .2, .24, 'rust', .02); w.beam((-sx * .9, .1, i), (sx * .9, .1, i), .2, .2, 'rust', .02); w.at(-sx * .28, 3.5, i, 0, 0, PI / 2); w.lathe([(0, -.05), (.5, -.05), (.62, -.1), (.66, 0), (.62, .1), (.5, .05), (0, .05)], 'iron', 28); w.pop()
        w.beam((0, 4.6, -1.9), (0, 4.6, 1.9), .24, .28, 'rust', .02); w.box(.9, 1.0, .9, sx * .2, 5.2, .6, 'ochre', .05); w.tube([(-sx * .28, 2.9, -1.7), (-sx * .28, 2.8, 1.7)], .02, 'steel', 5); w.tube([(-sx * .28, 4.14, -1.7), (-sx * .28, 4.14, 1.7)], .02, 'steel', 5)
        w.at(0, .4, -1.3, PI / 2, 0, 0); _hexa(w, .52, 2.6); w.pop(); w.tube([(sx * .2, 5.6, .6), (sx * .8, 7.4, .4), (sx * 1.0, 9.0, 0)], .06, 'rubber', 7); w.pop()
    return w


def kachelwerk(store):
    """Fries aus glasierten Kacheln, Baenke und Wasserschalen in den Nischen, Laternen, ein Band aus Tuch von Gurt zu Gurt."""
    w, rock = _werkstatt(store, 'kachel', 41); R = w.r; tone = ('glaze', 'glaze2', 'glaze3')
    for sx in (-1, 1):
        for k in range(12):
            z0 = 6 * k + 3
            for i in range(14):  # Muster: Rauten in zwei Reihen, je Joch andere Farben, manche fehlen
                for j in range(3):
                    z, y = z0 - 1.95 + i * .3, 9.55 + j * .8; hit = rock((sx * 12, y, z), (sx, 0, 0)); fall = R.random()
                    if fall < .07 or abs(hit.x) > 21.4 or abs(hit.x) < 13: continue
                    w.box(.07, .27, .27, hit.x - sx * .03, y, z, tone[(i + 2 * j + k) % 3], .012); 
                    if (i + j) % 2: w.box(.06, .2, .2, hit.x - sx * .03, y + .4, z + .15, tone[(j + k + 1) % 3], .01, PI / 4)
            hang = rock((sx * 17, 7.6, z0), (sx, 0, 0)); kind = (k * 5 + (sx > 0) * 2) % 4
            if kind in (0, 2):  # Bank mit Polstern
                w.box(1.1, .16, 3.2, sx * 21.9, 1.45, z0, 'clay', .03); [w.box(.9, .5, .24, sx * 21.9, 1.15, z0 + e, 'stone', .03) for e in (-1.2, 1.2)]
                for i in range(3): w.box(.8, .22, .84, sx * 21.9, 1.64, z0 - 1 + i, ('cloth', 'cloth2', 'teal')[(i + k) % 3], .09); w.box(.2, .56, .8, sx * 22.4, 1.9, z0 - 1 + i, ('cloth2', 'teal', 'cloth')[(i + k) % 3], .09, 0, 0, sx * -.2)
            elif kind == 1:  # Wasserschale, daraus trinkt, wer von draussen kommt
                w.at(sx * 21.9, .9, z0); w.lathe([(0, 0), (.34, 0), (.24, .3), (.2, .7), (.42, .9), (.95, 1.06), (1.0, 1.16), (.92, 1.17), (.5, 1.02), (0, .98)], 'glaze3', 36); w.lathe([(0, 1.05), (.7, 1.05), (.7, 1.07), (0, 1.07)], 'cool', 24); w.tube([(sx * .5, 2.2, 0), (sx * .2, 2.24, 0), (0, 2.1, 0), (0, 1.8, 0)], .045, 'brass', 9); w.pop()
            else:  # Kruege auf einem Bord
                for y in (1.5, 3.2): w.box(.9, .1, 3.2, sx * 22.1, y, z0, 'clay', .02)
                for i in range(9): r = R.uniform(.24, .4); w.at(sx * R.uniform(21.9, 22.2), (1.55, 3.25)[i % 2], z0 - 1.4 + .35 * i, 0, 0, 0, r * 2); w.lathe([(0, 0), (.3, .02), (.46, .4), (.5, .72), (.36, 1.1), (.2, 1.26), (.25, 1.4), (.19, 1.4), (.15, 1.24)], ('clay', 'glaze', 'plaster')[i % 3], 24); w.pop()
            if (k + (sx > 0)) % 2: l = V((sx * 21.6, 5.6, z0)); w.rope(rock(l, (0, 1, 0)), l + V((0, .5, 0)), .01, .025); w.at(l.x, l.y, l.z); cage(w, .32, .9); w.pop()
            if k % 2 == 0: g = V((sx * 18.2, 12.6, 6 * k)); w.at(sx * 17.6, 13.3, 6 * k); w.lathe([(0, 0), (.5, .1), (.62, .5), (.55, .52), (.4, .2), (0, .14)], 'brass', 22); w.lathe([(0, .2), (.42, .26), (.3, .5), (0, .56)], 'warm', 16); w.pop(); w.beam(rock(g, (sx, 0, 0)), (sx * 17.6, 13.3, 6 * k), .07, .1, 'iron', .01)
    for k in range(12):  # Lampe im Auge des Gewoelbes, Wimpel quer
        if k % 2: l = V((0, 23.0, 6 * k + 3)); w.rope(rock(l, (0, 1, 0)), l + V((0, .7, 0)), .01, .04); w.at(l.x, l.y, l.z); w.lathe([(0, -.9), (.5, -.7), (.75, -.1), (.5, .5), (0, .7)], 'warm', 20); [w.tube([(math.cos(t) * .8, .5, math.sin(t) * .8), (math.cos(t) * .84, -.1, math.sin(t) * .84), (0, -1.0, 0)], .03, 'brass', 6) for t in [i / 8 * 2 * PI for i in range(8)]]; w.pop()
        else:
            a, b = rock((0, 14.2, 6 * k + .2), (-1, 0, 0)), rock((0, 14.2, 6 * k + .2), (1, 0, 0)); w.rope(a, b, 1.3, .03)
            for i in range(1, 22): f = i / 22; p = a + (b - a) * f; y = p.y - 1.3 * 4 * f * (1 - f); w.box(.7, .8, .03, p.x, y - .45, p.z, ('cloth', 'cloth2', 'teal', 'ochre')[(i + k) % 4], .01, R.uniform(-.25, .25), 0, 0, .35)
    return w


FIT = {'klammern': klammern, 'drusen': drusen, 'pflasterwerk': pflasterwerk, 'saalgut': saalgut, 'kachelwerk': kachelwerk}
