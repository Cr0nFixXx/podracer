# Die fuenf Hoehlen der Nebenwege von Tatooine (2KR, neunte Runde, 29.12.2026). Alles eigene Entwuerfe.
#
#   blender -b -P tools/blender/fels.py -- <fels.json> --only bohr,ader,wind,quader,krug [--bild /ordner] [--fein .6]
#   blender -b -P tools/blender/tatooine.py -- <tatooine.json> --only bohrring,stempel,windlicht,steinlicht,kruglicht      (NACH dem Fels)
#
# Bis hierher waren sie eine glatte Roehre mit demselben Bild darauf, nur anders gefaerbt. Jetzt erzaehlt jede, wie sie entstanden ist:
#   bohr    Rohrgang (Boonta-Kessel)      von einer Maschine gebohrt: Schneidrillen als Schraube, Abdruecke der Spannpratzen, ausgeplatzte Schalen
#   ader    Erzgang (Boonta-Kessel)       eine Erzader wurde zur Seite ausgeraeumt: niedrige Kammern zwischen Pfeilern, Holzstempel tragen die Decke
#   wind    Sturmkeller (Duenenpass)      vom Wind ausgehoehlt: Waben und Kessel in den Waenden, Laengsrillen in der Decke
#   quader  Muehlgang (Arena)             ein Steinbruch unter Tage: ganze Quader sind herausgesaegt, die Saegespuren stehen noch
#   krug    Krugkeller (Arena)            von Hand gehauenes Tonnengewoelbe mit zwei Reihen Nischen fuer Kruege
#
# Jedes Stueck ist 72 m lang. An beiden Enden ist sein Querschnitt derselbe und links wie rechts gleich: Das Spiel haengt es deshalb auch
# gewendet und gespiegelt aneinander (gallery.ts), in den zwei Kilometer langen Gaengen faellt die Wiederholung sonst auf.
import math, os, sys
import numpy as np
import fels
from fels import LONG, PI, V, Stone, _h, _werkstatt, mesh, nets, noise, shade, whole

ease = lambda t: (lambda q: q * q * (3 - 2 * q))(np.clip(t, 0, 1))
P = lambda c: round(LONG / c)


def _gang(name, h, W, wide, top, dist, detail, st, keep, far, lamps, foot_h=1.5):
    """`W` = halbe Breite der Roehre im Spiel (Piste + 3,4 m). `dist` = grober Abstand zur Wand, im Fels positiv, `detail` = was die Flaeche tut."""
    h /= fels.FINE; nz = round(LONG / h); h = LONG / nz; x = np.arange(-wide, wide + h, h, dtype=np.float32); y = np.arange(-1.4, top, h, dtype=np.float32); z = (np.arange(nz + 4) * h).astype(np.float32)
    X, Y = np.meshgrid(x, y, indexing='ij'); F = np.empty((len(x), len(y), len(z)), np.float32)
    for k in range(0, len(z), 32):  # scheibenweise, sonst reicht der Speicher nicht
        x3, y3, z3 = np.broadcast_arrays(X[..., None], Y[..., None], z[k:k + 32]); end = np.minimum(z3 % LONG, LONG - z3 % LONG); s = 1 - ease(end / 3.2)  # 1 = genau am Ende des Stuecks
        d = dist(x3, y3, z3) * (1 - s) + dist(np.abs(x3), y3, z3) * s; f = np.where(d > 0, 4, -4).astype(np.float32); t = np.abs(x3); m = (np.abs(d) < 3.5) | ((t > W - 3.2) & (y3 < 4))
        a, b, c, d, t, s = (np.asarray(q[m], np.float32) for q in (x3, y3, z3, d, t, s)); g = detail(a, b, c, d, st); q = s > 0
        if q.any(): g[q] = g[q] * (1 - s[q]) + detail(np.abs(a[q]), b[q], c[q], d[q], st) * s[q]
        g = d + g; mir = np.where(s > 0, t, a)
        foot = foot_h * np.clip((t - (W - 2.5)) / 2.4, 0, 1) ** 1.3 * (.62 + .5 * noise(mir / 5, b * 0, c / 6, 31, P(6)) * (1 - s)) - b + .42 * np.maximum(0, noise(mir / 1.1, b / 1.1, c / 1.125, 33, P(1.125)) - .2) + .1 * noise(mir / .5, b / .5, c / .5, 34, P(.5)); g = np.maximum(g, np.minimum(foot * .9, 1.6))
        # Lichtraum der Piste und der Racer
        g = np.minimum(g, np.where(b < 9, (t - (W - 2.45) - .03 * b) * 1.4, 4) + np.where(b < .4, 3, 0)); g = np.where((t < W - 3) & (b < 9), -1, g); f[m] = np.clip(g, -4, 4); F[:, :, k:k + 32] = f
    F[:, :, nz:] = F[:, :, :4]; v, q = nets(F, (x[0], y[0], 0), h); e = v[q][:, :, 2]; q = q[(e.min(1) >= -1e-4) & (e.max(1) <= LONG + h * 1.01)]; q = whole(q, len(v), .004); P2, N, T = mesh(name, v, q, keep, 1); occ, lit = shade(P2, N, T, far, None, lamps, LONG); return P2, N, T, lit, occ


def cells(u, v, pv, s):
    """Waben: Abstand zur naechsten und uebernaechsten Zellmitte und die Nummer der Zelle. `v` laeuft im Ring von `pv` Zellen."""
    i, j = np.floor(u).astype(np.int64), np.floor(v).astype(np.int64); a = np.full(u.shape, 9, np.float32); b = a.copy(); who = np.zeros(u.shape, np.float32)
    for p in (-1, 0, 1):
        for q in (-1, 0, 1):
            m, n = i + p, (j + q) % pv; d = np.hypot(m + .15 + .7 * _h(m, n, np.int64(1), s) - u, j + q + .15 + .7 * _h(m, n, np.int64(2), s) - v); near = d < a; b = np.where(near, a, np.minimum(b, d)); who = np.where(near, _h(m, n, np.int64(3), s), who); a = np.where(near, d, a)
    return a, b, who


def arch(a, b, w, top, p=3.0): return ((np.abs(a) / w) ** p + (np.maximum(b, 0) / top) ** p) ** (1 / p) - 1


# ================================================================ Rohrgang: halbe Breite 15,4 m, 25 m hoch. Eine Bohrmaschine mit 35 m Durchmesser
WB, RB, YB = 15.4, 17.4, 7.9
LB = [(sx * 13.3, 17.9, 6 + 12 * k, (-sx * .62, -.78, .1 if k % 2 else -.1), 58) for k in range(6) for sx in (-1, 1) if (k + (sx > 0)) % 2] + [(sx * 15.4, 5.6, 12 * k, (-sx, -.1, 0), 13) for k in range(1, 6) for sx in (-1, 1) if (k * 3 + (sx > 0)) % 4 < 2]


def bohr():
    def dist(a, b, c): return np.hypot(a, b - YB) - RB

    def detail(a, b, c, d, st):
        w = np.arctan2(b - YB, a); arc = w * RB; turn = c / 1.8 + w / (2 * PI); u = turn - np.floor(turn); i, (ja, jc), de, dj, _ = st.blocks(arc, d * 0 + b, c, arc + .4 * noise(a / 2.4, b / 2.4, c / 3, 13, P(3)), b + .3 * noise(a / 4, b / 4, c / 4.5, 14, P(4.5)), c + .4 * noise(a / 2.7, b / 2.7, c / 3, 15, P(3))); rnd = _h(i * 57 + 5, ja, jc + 900, 77)
        burst = ease((noise(a / 6, b / 5, c / 7.2, 5, P(7.2)) + .55 * noise(a / 2.6, b / 2.4, c / 3, 6, P(3)) + .3 * (rnd - .5) - .3) / .16)  # hier platzte der Fels nach dem Bohrkopf ab
        g = -.46 * (1 - (2 * u - 1) ** 2) * (1 - .92 * burst) - .05 * np.cos(arc * 7 + turn * 2.1) * (1 - burst)
        g -= burst * (1 - .7 * ease((b - 17) / 6)) * (.25 + 1.15 * rnd + .3 * np.exp(-(de / .14) ** 2) + .25 * np.exp(-(dj / .15) ** 2))
        pad = (np.abs((c % 6) - 3) < 1.25) & (np.abs(b - YB) < .85) & (np.abs(a) > 12); g -= np.where(pad, .24, 0) * (1 - burst)  # Pratzen, mit denen sich die Maschine an den Waenden abstiess
        return g + .3 * noise(a / 9, b / 9, c / 9, 8, P(9)) + .09 * noise(a / .8, b / .7, c / .8, 21, P(.8)) * (.35 + burst) + .05 * noise(a / .36, b / .32, c / .36, 22, P(.36))
    return _gang('bohr', .22, WB, 20.8, 28.6, dist, detail, Stone(171, -14, 44, (.6, 1.6), (.9, 2.6), LONG), .34, 5, LB)


# ================================================================ Erzgang: halbe Breite 28,4 m, 25 m hoch, auf einer Seite Abbaukammern bis 39 m
# Der Gang liegt nicht unter einem Berg, sondern unter einer Haube aus Fels, die 1,2 m ueber der Decke endet (world.ts, buildTunnel): Nach oben ist kein
# Platz. Das Spiel haengt jedes Stueck so auf, dass die Kammern von der Nachbarstrasse weg zeigen.
WA = 28.4
LA = [(30.6, 8.4, 12 + 24 * k, (0, 0, 0), 74) for k in range(3)] + [(-25.0, 12.4, 6 + 12 * k, (.6, -.8, 0), 60) for k in range(6) if k % 2 == 0] + [(-25.0, 12.4, 18 + 24 * k, (.6, -.8, 0), 60) for k in range(3)] + [(23.6, 15.6, 24 * k, (-.7, -.7, 0), 58) for k in (1, 2)]


def ader():
    def dist(a, b, c):
        hall = arch(a, b, WA - .5, 24.3) * 21; q = np.abs(((c + 12) % 24) - 12); pillar = 2.6 + .7 * noise(a / 5, b / 4, c / 6, 3, P(6)) - q  # Bergfesten: alle 24 m blieb ein Pfeiler stehen
        roof = 17.2 - .72 * (a - 22) + .9 * noise(a / 7, b * 0, c / 8, 4, P(8)); return np.minimum(hall, np.maximum.reduce([(b - roof) * .81, .3 + .2 * (a - 27) - b, a - 38.6 - 1.1 * noise(a * 0, b / 5, c / 6, 11, P(6)), 20 - a, pillar]))

    def detail(a, b, c, d, st):
        i, (ja, jc), de, dj, _ = st.blocks(a, b, c, a + .5 * noise(a / 2.4, b / 2.4, c / 3, 13, P(3)), b + .14 * a + .6 * noise(a / 6, b / 6, c / 7.2, 9, P(7.2)), c + .5 * noise(a / 2.7, b / 2.7, c / 3, 15, P(3))); rnd = _h(i * 57 + 5, ja, jc + 900, 77); fresh = ease((noise(a / 7, b / 6, c / 8, 5, P(8)) + .15) / .3); high = ease((b - 19) / 5)
        g = .6 * noise(a / 8, b / 7, c / 9, 6, P(9)) + (rnd - .5) * (1.5 - .5 * fresh) * (1 - .55 * high) - np.where(rnd > .92, .9, 0) * (1 - high) - .34 * np.exp(-(de / .15) ** 2) - .28 * np.exp(-(dj / .16) ** 2)
        hole = np.abs(((c + .35 * b + 2.2 * cell_of(i)) / 1.2) % 1 - .5); g -= fresh * (rnd > .35) * .2 * np.exp(-((hole - .5) / .07) ** 2)  # halbe Sprengloecher auf frischen Flaechen
        ore = np.exp(-((b - 9.5 + .5 * (np.abs(a) - 24) + 1.2 * noise(a / 6, b * 0, c / 7.2, 44, P(7.2))) / 1.1) ** 2); g += ore * (.26 * noise(a / .7, b / .7, c / .72, 41, P(.72)) + .2 * np.maximum(0, noise(a / .3, b / .3, c / .3, 42, P(.3))))  # der Rest der Ader: ein koerniger Streifen
        return g + .13 * noise(a / .9, b / .8, c / .9, 21, P(.9)) + .06 * noise(a / .4, b / .36, c / .4, 22, P(.4))
    return _gang('ader', .26, WA, 41.4, 27.6, dist, detail, Stone(181, -4, 46, (.6, 2.2), (1.4, 5.2), LONG), .32, 6.5, LA, 1.9)


def cell_of(i): return fels.cell(i, 63)


# ================================================================ Sturmkeller: halbe Breite 20,4 m, 21 m hoch, vom Wind ausgehoehlt
WW = 20.4
LW = [(sx * 14.9, 12.9, z, (-sx * .55, -.8, 0), 50) for z, sx in ((9, 1), (27, -1), (45, 1), (63, -1))] + [(sx * 20.2, 3.6, z, (0, 0, 0), 12) for z, sx in ((18, -1), (36, 1), (54, -1))]


def wind():
    def dist(a, b, c): return arch(a, b, WW - .35 + .9 * np.maximum(0, noise(np.sign(a) * 3, b * 0, c / 14.4, 3, P(14.4))), 20.0 + .7 * np.maximum(0, noise(a * 0, b * 0, c / 12, 4, P(12))), 2.7) * 16

    def detail(a, b, c, d, st):
        w = np.arctan2(b * 1.15, a); arc = w * 17.5; wall = ease((14.5 - b) / 6) * ease((b - .6) / 1.6); shift = .5 * noise(a / 3, b / 3, c / 3.6, 13, P(3.6))
        f1, f2, who = cells(arc / 3.3 + shift, (c / 3.6) + .3 * shift, P(3.6), 91); e1, e2, wo = cells(arc / 1.05 + shift * 2, c / 1.2 + shift, P(1.2), 92); m1, m2, _ = cells(arc / .46, c / .5, P(.5), 93)
        field = ease((noise(a / 8, b / 5, c / 9, 5, P(9)) + .22) / .35); big = ease((f2 - f1) / .36) * (.7 + 1.9 * who ** 1.6); small = ease((e2 - e1) / .3) * (.3 + .62 * wo); fine = ease((m2 - m1) / .36) * .16
        g = -wall * (big * (.4 + .6 * field) + small * (.25 + .75 * field) + fine * field * (wo > .3))
        roof = ease((b - 10) / 6); g -= roof * (.7 * (.5 + .5 * noise(arc / 1.7, a * 0, c / 24, 41, P(24))) + .22 * (.5 + .5 * noise(arc / .7, a * 0, c / 14.4, 42, P(14.4))))  # Laengsrillen, vom Sand geschliffen
        i, _, de, _, _ = st.blocks(a, b, c, a, b + .5 * noise(a / 7, b / 7, c / 9, 9, P(9)), c); return g - (st.hard[i] - .5) * .5 * wall - .13 * np.exp(-(de / .12) ** 2) + .4 * noise(a / 8, b / 6, c / 9, 6, P(9)) + .05 * noise(a / .5, b / .4, c / .5, 21, P(.5))
    return _gang('wind', .235, WW, 24.6, 24.4, dist, detail, Stone(191, -3, 30, (.5, 1.7), (3, 8), LONG), .32, 4.5, LW, 1.9)


# ================================================================ Muehlgang: halbe Breite 15,4 m, 25 m hoch, ein Steinbruch unter Tage
WQ = 15.4
LQ = [(sx * 13.7, 1.55, 6 + 12 * k, (sx * .3, .92, .18 if k % 2 else -.18), 74) for k in range(6) for sx in (-1, 1) if (k + (sx > 0)) % 2] + [(0, 23.0, 18 + 36 * k, (0, -1, 0), 60) for k in (0, 1)]
KAMMER = ((9, 1), (45, -1))  # Kammern, aus denen ganze Bloecke fehlen: Lage, Seite


def quader():
    def dist(a, b, c):
        d = np.maximum(np.abs(a) - 15.15, b - 24.15)
        for z0, sx in KAMMER: d = np.minimum(d, np.maximum.reduce([np.abs(((c - z0 + 36) % 72) - 36) - 3.6, b - 6.1, a * sx - 19.2, 14 - a * sx]))
        return d

    def detail(a, b, c, d, st):
        side = np.abs(a) - 15.15 > b - 24.15; j = np.floor(b / 2.05).astype(np.int64); sg = np.sign(a).astype(np.int64)
        gz = np.where(fels.cell(j * 2 + sg, 15) > .5, 4.5, 3.0); q = c / gz + fels.cell(j * 2 + sg, 16) * 3 // 1 * .5; n = np.floor(q).astype(np.int64) % np.round(LONG / gz).astype(np.int64); fz = (q - np.floor(q)) * gz; ez = np.minimum(fz, gz - fz); eb = np.minimum(b % 2.05, 2.05 - b % 2.05)
        col = np.floor((a + 40) / 3.1).astype(np.int64); ea = np.minimum((a + 40) % 3.1, 3.1 - (a + 40) % 3.1); top_n = np.floor(c / 4.0).astype(np.int64) % 18; et = np.minimum(c % 4.0, 4.0 - c % 4.0)
        rs = _h(j + 20, n, sg + 3, 77); rt = _h(col, top_n, np.int64(5), 78); steps = lambda r: np.where(r < .4, 0, np.where(r < .68, .55, np.where(r < .88, 1.1, np.where(r < .96, 1.75, 2.4))))
        g = np.where(side, -steps(rs), -steps(rt) * .72); e = np.where(side, np.minimum(ez, eb), np.minimum(ea, et)); g += .12 * np.exp(-(e / .1) ** 2) * (steps(rs) > .1) - .07 * np.exp(-(e / .05) ** 2)  # Kante, an der die Saege stehen blieb, und die Fuge
        saw = np.where(side, b * .94 + .34 * fz + 3 * rs, (a + 40) * .9 + .4 * c + 3 * rt); g -= .035 * (.5 + .5 * np.cos(2 * PI * saw / .34)) + .03 * (np.cos(2 * PI * saw / 1.02) > .93)  # Boegen des Saegeblatts
        chip = ease((noise(a / 1.6, b / 1.6, c / 1.6, 5, P(1.6)) - .3) / .2) * np.exp(-(e / .35) ** 2); return g - .3 * chip + .03 * noise(a / .5, b / .45, c / .5, 21, P(.5)) + .12 * noise(a / 7, b / 7, c / 7.2, 6, P(7.2))
    return _gang('quader', .2, WQ, 21.4, 27.6, dist, detail, None, .3, 5, LQ, .7)


# ================================================================ Krugkeller: halbe Breite 20,4 m, 21 m hoch, von Hand gehauen
WK = 20.4
LK = [(0, 16.6, 6 + 12 * k, (0, 0, 0), 50) for k in range(6)] + [(sx * 20.7, 8.5, 2 + 4 * i, (0, 0, 0), 9) for i in range(18) for sx in (-1, 1) if (i * 5 + (sx > 0) * 7) % 9 == 2]


def krug():
    def dist(a, b, c):
        t = np.abs(a); near = 6 - np.abs((c % 12) - 6); bay = .5 * ease((near - .75) / .3); hall = np.maximum(t - 19.75 - bay, b - 10.1 - bay - 10.35 * np.sqrt(np.maximum(0, 1 - np.minimum(1, t / 20.7) ** 2))); n = np.abs((c % 4) - 2); r = lambda w: w * np.sqrt(np.maximum(0, 1 - np.minimum(1, n / w) ** 2))
        low = np.maximum.reduce([n - 1.3, b - 4.6 - r(1.3), 2.35 - b, t - 21.9]); high = np.maximum.reduce([n - 1.1, b - 9.6 - r(1.1), 7.75 - b, t - 21.7]); return np.minimum.reduce([hall, low, high])

    def detail(a, b, c, d, st):
        i, (ja, jc), de, dj, _ = st.blocks(a, b, c, a + .4 * noise(a / 2.4, b / 2.4, c / 3, 13, P(3)), b + .4 * noise(a / 8, b / 8, c / 9, 9, P(9)), c + .4 * noise(a / 2.7, b / 2.7, c / 3, 15, P(3))); rnd = _h(i * 57 + 5, ja, jc + 900, 77); lost = ease((noise(a / 6, b / 5, c / 7.2, 5, P(7.2)) - .16) / .18)  # wo die geglaettete Haut abgefallen ist
        arc = np.where(b > 11, a * 1.0, b); row = np.floor(arc / .62).astype(np.int64); lean = np.where(row % 2, 1, -1); pick = (c + lean * .5 * (arc % .62)) / .3; g = -(1 - lost) * .06 * (.5 + .5 * np.cos(2 * PI * pick)) * (_h(row, np.floor(pick).astype(np.int64) % P(.3), np.int64(4), 61) > .22)  # Hiebe der Spitzhacke, Reihe um Reihe gegenlaeufig
        g -= lost * (.12 + .5 * rnd + .2 * np.exp(-(de / .12) ** 2) + .16 * np.exp(-(dj / .13) ** 2)); return g + .22 * noise(a / 6, b / 6, c / 7.2, 6, P(7.2)) + .06 * noise(a / .7, b / .6, c / .72, 21, P(.72)) * (.4 + lost) + .03 * noise(a / .34, b / .3, c / .36, 22, P(.36))
    return _gang('krug', .22, WK, 24.2, 23.6, dist, detail, Stone(211, -3, 30, (.4, 1.2), (.9, 2.8), LONG), .32, 4.5, LK, .9)


ROCK = {'bohr': bohr, 'ader': ader, 'wind': wind, 'quader': quader, 'krug': krug}
INSIDE = {'bohr': LB, 'ader': LA, 'wind': LW, 'quader': LQ, 'krug': LK}


# ================================================================ Einbauten: wo das gebackene Licht herkommt
def cage(w, r=.34, k=1.0, mat='warm'):  # Birne im Korb, haengt an ihrem Ursprung
    w.lathe([(0, .5 * k), (.06, .48 * k), (.09, .3 * k), (r, .2 * k), (r + .05, .06 * k), (r, .04 * k)], 'iron', 18); w.lathe([(0, -.34 * k), (r * .55, -.26 * k), (r * .66, -.06 * k), (r * .4, .08 * k), (0, .1 * k)], mat, 14)
    for i in range(5): t = i / 5 * 2 * PI; w.tube([(math.cos(t) * r, .05 * k, math.sin(t) * r), (math.cos(t) * r * .95, -.24 * k, math.sin(t) * r * .95), (0, -.44 * k, 0)], .016, 'iron', 5)


def bohrring(store):
    """Stahlringe, die der Maschine folgten: gebogene Traeger mit Laschen, daran die Lampen, dazwischen ein Kabelstrang."""
    w, rock = _werkstatt(store, 'bohr', 21); R = w.r
    for k in range(6):
        z, n = 6 + 12 * k, 26; ring = [V((math.cos(a) * 17.0, YB + math.sin(a) * 17.0, z)) for a in (math.radians(-25 + 230 * i / n) for i in range(n + 1))]
        for i, (p, q) in enumerate(zip(ring, ring[1:])):
            for dz in (-.2, .2): w.beam(p + V((0, 0, dz)), q + V((0, 0, dz)), .3, .05, 'rust' if (i * 7 + k) % 5 == 0 else 'iron', .01)
            w.beam(p, q, .06, .42, 'iron', 0)
            if i % 4 == 2: c = (p + q) / 2; out = (c - V((0, YB, z))).normalized(); w.beam(c, rock(c - out * 2, out), .12, .16, 'steel', .01); w.beam(c + V((0, 0, -.42)), c + V((0, 0, .42)), .5, .09, 'steel', .02)
        for sx in (-1, 1): w.box(1.1, .3, 1.2, sx * 15.2, .15, z, 'hull2', .05)
    for x, y, z, a, power in LB:
        sx = 1 if x > 0 else -1; l = V((x, y, z))
        if power > 40:
            q = (-V(a).normalized()).to_track_quat('Y', 'Z').to_matrix().to_4x4(); q.translation = l; w.beam(l + V((sx * .2, .3, 0)), l + V((sx * 1.3, .9, 0)), .14, .14, 'iron'); w.m.append(q); w.box(2.3, .3, .8, 0, .24, 0, 'hull2', .06); w.box(2.1, .06, .6, 0, .02, 0, 'warm', .02)
            for i in range(9): w.box(.05, .22, .74, -1 + i * .25, .48, 0, 'dark', .01)
            for i in (-1, 1): w.box(.05, .34, .9, i * 1.17, .06, 0, 'steel', .02)
            w.pop()
        else: w.at(l.x + sx * .55, l.y, l.z, 0, 0, sx * PI / 2); w.lathe([(0, .12), (.42, .1), (.46, .0), (.4, -.05)], 'iron', 18); w.lathe([(0, -.2), (.2, -.17), (.33, -.05), (.33, .02), (0, .04)], 'warm', 16); w.pop()
    for sx, y in ((-1, 14.6), (1, 13.2)):
        for i, (dy, r, m) in enumerate(((0, .09, 'rubber'), (.24, .06, 'red'), (.42, .07, 'rubber'))): w.tube([(sx * (math.sqrt(17 ** 2 - (y + dy - YB) ** 2) - .3), y + dy - .22 * abs(math.sin(j / 24 * 6 * PI)), j * 3) for j in range(25)], r, m, 6, False)
    return w


def stempel(store):
    """Holzstempel tragen die Decke der Kammern, oben ein Kopfholz, unten ein Keil. Dazwischen ein Gleis mit Hunten, wie die Bergleute sie stehen liessen."""
    w, rock = _werkstatt(store, 'ader', 23); R = w.r
    def log(p, q, r):
        n = 6; w.tube([p.lerp(q, i / n) + V((R.uniform(-.04, .04), 0, R.uniform(-.04, .04))) * (0 < i < n) for i in range(n + 1)], [r * R.uniform(.92, 1.08) for _ in range(n + 1)], 'clay', 12, False)
        w.box(r * 3.4, .22, r * 6.5, q.x, q.y - .02, q.z, 'ochre', .03, rz=-.62); w.box(r * 2.6, .16, r * 2.6, p.x, p.y + .06, p.z, 'ochre', .02)
        w.lathe([(r * 1.12, .9), (r * 1.2, .92), (r * 1.2, 1.02), (r * 1.12, 1.04)], 'rust', 14).matrix_world = __import__('mathutils').Matrix.Translation(p)
    for bay in range(3):
        for x in (28.8, 32.2, 35.4):
            for j in range(6):
                z = bay * 24 + 4.2 + j * 3.1 + R.uniform(-.5, .5)
                if R.random() < .14: continue
                up, down = rock((x, 3.4, z), (0, 1, 0)), rock((x, 3.4, z), (0, -1, 0)); down = V((x, max(down.y, .2), z))
                if 1.8 < up.y - down.y < 15: log(down, V((x, up.y - .1, z)), R.uniform(.2, .3))
        for j in range(5):  # Kappen von Stempel zu Stempel
            z = bay * 24 + 5.6 + j * 3.2; a, b = (rock((x, 3.4, z), (0, 1, 0)) for x in (28.2, 36)); w.beam(a + V((0, -.2, 0)), b + V((0, -.2, 0)), .34, .3, 'clay', .03)
        z0, z1 = bay * 24 + 3.6, bay * 24 + 20.4; y = max(rock((30.4, 4, (z0 + z1) / 2), (0, -1, 0)).y, .3) + .55
        for dx in (-.55, .55): w.box(.09, .16, z1 - z0, 30.4 + dx, y, (z0 + z1) / 2, 'steel', .02)
        for j in range(16): w.box(1.7, .12, .24, 30.4 + R.uniform(-.06, .06), y - .13, z0 + .5 + j * 1.06, 'clay', .02, ry=R.uniform(-.06, .06))
        for j in range(R.choice((1, 2, 2))):
            w.at(30.4, y + .1, z0 + 4.5 + j * 2.6 + bay); w.box(1.25, .95, 1.9, 0, .95, 0, 'rust' if (bay + j) % 2 else 'hull2', .07); w.box(1.05, .1, 1.7, 0, 1.44, 0, 'dark', .02)
            for i in range(9): w.box(R.uniform(.25, .5), R.uniform(.2, .4), R.uniform(.25, .5), R.uniform(-.35, .35), 1.5 + R.uniform(0, .14), R.uniform(-.65, .65), 'stone', .05, ry=R.uniform(0, 3), rz=R.uniform(-.4, .4))
            for sx in (-1, 1):
                w.box(.07, .16, 2.05, sx * .66, 1.4, 0, 'iron', .02)
                for sz in (-1, 1): w.lathe([(0, -.05), (.24, -.05), (.24, .02), (.2, .05), (0, .05)], 'iron', 16).matrix_world = __import__('mathutils').Matrix.Translation((30.4 + sx * .55, y + .32, z0 + 4.5 + j * 2.6 + bay + sz * .6)) @ __import__('mathutils').Matrix.Rotation(PI / 2, 4, 'Z')
            w.pop()
    for x, y, z, a, power in LA:
        l = V((x, y, z)); sx = 1 if x > 0 else -1
        if a == (0, 0, 0): w.rope(rock(l, (0, 1, 0)), l + V((0, .6, 0)), .02, .035)
        else: p = rock(l + V((-sx * 2, .9, 0)), (sx, 0, 0)); w.beam(p, l + V((0, .75, 0)), .12, .16, 'iron', .01); w.beam(p + V((0, -1.1, 0)), l + V((sx * .4, .6, 0)), .07, .07, 'iron', 0)
        w.at(l.x, l.y, l.z); cage(w, .5, 1.2); w.pop()
    return w


def windlicht(store):
    """Laternen an einem Drahtseil, jede mit einer Fahne aus Blech: Der Wind dreht sie, deshalb haengt keine wie die andere. Unten Sandsaecke und Fangnetze."""
    w, rock = _werkstatt(store, 'wind', 25); R = w.r
    for sx in (-1, 1): w.rope((sx * 15.4, 14.6, 0), (sx * 15.4, 14.6, 36), 1.1, .04); w.rope((sx * 15.4, 14.6, 36), (sx * 15.4, 14.6, 72), 1.1, .04)
    for z in range(0, 72, 9):
        for sx in (-1, 1): p = rock((sx * 14, 15.4, z), (sx, .12, 0)); w.beam(p, (sx * 15.3, 14.7, z), .1, .12, 'iron', .01); w.tube([p, p + V((sx * .7, .1, 0))], .13, 'steel', 8)
    for x, y, z, a, power in LW:
        if power > 40:
            w.at(x, y, z, R.uniform(-.1, .1), R.uniform(0, 6), R.uniform(-.12, .12)); cage(w, .46, 1.3); w.box(1.5, .05, .06, .75, .78, 0, 'iron', .01); w.box(.9, .62, .03, 1.75, .78, 0, R.choice(('red', 'hull', 'ochre')), .01); w.tube([(0, .6, 0), (0, 1.45, 0)], .03, 'steel', 6); w.pop()
        else: w.at(x, y - .7, z); w.lathe([(0, 0), (.42, .02), (.46, .3), (.3, .5), (.36, .62)], 'clay', 20); w.lathe([(0, .36), (.24, .4), (.2, .72), (.07, .98), (0, 1.02)], 'warm', 14); w.pop()
    for z, sx in ((5, -1), (31, 1), (58, -1)):  # Sandfang: Pfosten mit Netz, davor verwehte Saecke
        for i in range(4): w.tube([(sx * 18.6, .1, z + i * 1.9), (sx * 19.1, 3.3 + .3 * (i % 2), z + i * 1.9)], .09, 'iron', 8)
        for j in range(7): w.rope((sx * 18.7, .5 + j * .42, z), (sx * 18.7, .5 + j * .42, z + 5.7), .12, .022)
        for i in range(9): w.at(sx * (18.3 + .5 * (i % 2)), .25 + .42 * (i // 4), z + .4 + (i % 4) * 1.3 + .5 * (i // 4), R.uniform(-.1, .1), R.uniform(-.3, .3), R.uniform(-.15, .15)); w.lathe([(0, .3), (.34, .26), (.5, .08), (.46, -.14), (.2, -.24), (0, -.25)], R.choice(('cloth', 'cloth2')), 14); w.pop()
    return w


def steinlicht(store):
    """Strahler am Boden streifen die gesaegten Waende. Oben laufen zwei Kranschienen mit Katze, Steinzange und einem Quader, der nie abgeholt wurde."""
    w, rock = _werkstatt(store, 'quader', 27); R = w.r
    for x, y, z, a, power in LQ:
        if y < 5:
            sx = 1 if x > 0 else -1; w.box(1.0, .16, 1.0, x, .1, z, 'iron', .03); w.tube([(x, .15, z), (x, y - .5, z)], .09, 'steel', 9); q = (-V(a).normalized()).to_track_quat('Y', 'Z').to_matrix().to_4x4(); q.translation = V((x, y, z)); w.m.append(q); w.lathe([(0, .62), (.24, .6), (.34, .4), (.6, .02), (.66, .02), (.62, -.06)], 'hull', 26); w.lathe([(0, .02), (.56, .02), (.56, -.03), (0, -.05)], 'warm', 22)
            for i in range(3): t = i / 3 * PI; w.beam((math.cos(t) * .6, -.06, math.sin(t) * .6), (-math.cos(t) * .6, -.06, -math.sin(t) * .6), .025, .025, 'iron', 0)
            w.pop(); w.tube([(x, .1, z), (x + sx * .9, .06, z + .6), (sx * 14.9, .06, z + 2.4)], .045, 'rubber', 6)
        else: w.at(x, y, z); w.box(3.4, .3, 1.0, 0, .3, 0, 'hull2', .06); w.box(3.1, .06, .74, 0, .1, 0, 'warm', .02); w.pop(); w.beam((x, y + .4, z), rock((x, y + .6, z), (0, 1, 0)), .2, .2, 'iron', .01)
    for x in (-6.2, 6.2):
        w.box(.5, .08, 72, x, 22.5, 36, 'iron', .01); w.box(.1, .6, 72, x, 22.8, 36, 'iron', 0); w.box(.42, .08, 72, x, 23.1, 36, 'iron', .01)
        for z in range(3, 72, 6): w.beam((x, 23.1, z), rock((x, 23.4, z), (0, 1, 0)), .2, .24, 'steel', .02)
    z = 27; w.box(13.4, .8, 1.2, 0, 22.0, z, 'ochre', .06); w.box(13.6, .1, 1.5, 0, 22.45, z, 'iron', .02)
    for sx in (-1, 1): w.lathe([(0, -.3), (.42, -.3), (.42, -.2), (.34, -.16), (.34, .16), (.42, .2), (.42, .3), (0, .3)], 'steel', 20).matrix_world = __import__('mathutils').Matrix.Translation((sx * 6.2, 22.95, z + .9)) @ __import__('mathutils').Matrix.Rotation(PI / 2, 4, 'X')
    w.box(1.9, 1.1, 1.7, 2.2, 21.1, z, 'hull2', .08); w.lathe([(0, -.9), (.6, -.9), (.6, .9), (0, .9)], 'steel', 18).matrix_world = __import__('mathutils').Matrix.Translation((2.2, 20.5, z)) @ __import__('mathutils').Matrix.Rotation(PI / 2, 4, 'Z')
    for dz in (-.5, .5): w.rope((2.2, 20.4, z + dz), (2.2, 17.6, z + dz * .3), .01, .05)
    for sx in (-1, 1): w.beam((2.2, 17.5, z), (2.2 + sx * 1.35, 16.7, z), .16, .2, 'iron', .02); w.beam((2.2 + sx * 1.35, 16.7, z), (2.2 + sx * 1.0, 15.3, z), .16, .2, 'iron', .02)
    w.box(1.9, 1.7, 2.8, 2.2, 14.9, z, 'plaster', .07)
    for z0, sx in KAMMER:  # liegen gebliebene Quader
        for i, (dx, dz, s) in enumerate(((0, -1.9, 1), (.3, 1.3, .86))): w.at(sx * (17.0 + dx), .1, z0 + dz, 0, R.uniform(-.12, .12), 0, s); w.box(2.2, 1.9, 2.6, 0, .95, 0, 'plaster', .06); w.box(2.3, .12, .2, 0, .06, .7, 'clay', .02); w.pop()
    return w


def kruglicht(store):
    """Kronen aus Tonlampen im Gewoelbe, einzelne Lichter und Kruege in den Nischen."""
    w, rock = _werkstatt(store, 'krug', 29); R = w.r
    def jar(s, m): w.lathe([(0, 1.22), (.15, 1.21), (.2, 1.06), (.17, .98), (.36, .74), (.4, .42), (.27, .04), (0, 0)], m, 18)
    for x, y, z, a, power in LK:
        if power > 40:
            p = rock((0, 18, z), (0, 1, 0)); w.rope(p, (0, y + 1.0, z), .02, .045); w.lathe([(1.28, .1), (1.4, .06), (1.4, -.06), (1.28, -.1)], 'brass', 30).matrix_world = __import__('mathutils').Matrix.Translation((0, y + .3, z))
            for i in range(9):
                t = i / 9 * 2 * PI; q = V((math.cos(t) * 1.34, y + .3, z + math.sin(t) * 1.34)); w.rope((0, y + 1.0, z), q, .02, .018); w.at(q.x, q.y - .34, q.z); w.lathe([(0, 0), (.16, .02), (.22, .14), (.18, .22)], 'clay', 14); w.lathe([(0, .16), (.09, .2), (.07, .36), (0, .5)], 'warm', 10); w.pop()
        else: w.at(x, y - .72, z); w.lathe([(0, 0), (.24, .02), (.3, .16), (.22, .28)], 'clay', 16); w.lathe([(0, .2), (.12, .26), (.1, .46), (0, .64)], 'warm', 10); w.pop()
    lit = {(L[2], L[0] > 0) for L in LK if L[4] < 40}
    for i in range(18):
        for sx in (-1, 1):
            z = 2 + 4 * i
            for y, busy in ((2.42, False), (7.82, (z, sx > 0) in lit)):
                if busy or R.random() < .3: continue
                for j in range(R.choice((1, 2, 2, 3))): s = R.uniform(.85, 1.25); w.at(sx * (20.7 + R.uniform(-.1, .35)), y, z - .7 + j * .72 + R.uniform(-.08, .08), R.uniform(-.04, .04), R.uniform(0, 6), 0, s); jar(s, R.choice(('clay', 'clay', 'plaster', 'ochre', 'teal'))); w.pop()
    return w


FIT = {'bohrring': bohrring, 'stempel': stempel, 'windlicht': windlicht, 'steinlicht': steinlicht, 'kruglicht': kruglicht}
import saele  # die Saele der Haupttunnel, sie nutzen das Werkzeug von oben
ROCK.update(saele.ROCK); INSIDE.update(saele.INSIDE); FIT.update(saele.FIT)
