# Bauwerke, Basalt und Asche an den beiden Strecken von Mustafar, in Blender modelliert (Schritt 2NR, 30.12.2026). Alles eigene Entwuerfe.
#
#   blender -b -P tools/blender/mustafar.py -- src/assets/kits/mustafar.json [--only giessturm,stricklava] [--bild /ordner]
#
# Magma-Inferno, "Das Gusswerk": Maschinen, die ohne Aufsicht Ringstuecke aus Schmelze giessen. Helle Keramik mit kobaltblauer Glasur gegen schwarzen Basalt, keine Fenster.
# Saeulenwaende, Spratzkegel, Stricklava. Die Schmelze leuchtet, sonst nichts.
# Aschefall-Sprint, "Die Pegelwaerter": Leute, die seit Generationen messen, wie hoch die Asche steht. Steht sie zu hoch, bauen sie obenauf ein neues Stockwerk. Tuff, steile
# Daecher, Filtersegel, schwarzes Glas. Kein Teil steht an beiden Strecken. Werkzeuge aus malastare.py. Danach immer: node tools/blender/pack.mjs <datei>
# +x zeigt zur Bahn, y nach oben, z laengs der Bahn. Tore und Rippen: x quer ueber die Bahn.
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh, bpy
from mathutils import noise
import tatooine as T
from tatooine import Euler, Matrix, PI, V, Work, ngon
from ando import bogen, gewoelbe, put, quer
from oovo import achse, haut, hin
from malastare import C, MI, S, X, Y, Z, bauen, brocken, farbe, flansch, haufen, kreis, n3, pfeil, wand

# Neue Stoffe nur hinten anfuegen, die Nummern stehen in den fertigen Teilen
T.MATS += [('kachel', 0x8f897d, .42, 0, 0), ('kachel2', 0x736d62, .5, 0, 0), ('russkachel', 0x57514a, .72, 0, 0), ('kobalt', 0x2f4d68, .3, 0, 0), ('guss', 0x3b3937, .58, 1, 0), ('zunder', 0x5c4a3e, .82, 1, 0), ('basalt', 0x2a2929, .78, 2, 0), ('basalt2', 0x383635, .82, 2, 0), ('basaltkopf', 0x4b4744, .84, 2, 0),
           ('schmelze', 0xff6b1f, 1, 4, 0), ('schmelze2', 0xffa647, 1, 4, 0), ('glutrot', 0xc9431a, 1, 4, 0), ('tuff', 0x57504a, .95, 2, 0), ('tuff2', 0x453f39, .95, 2, 0), ('tuffhell', 0x6b645a, .95, 2, 0), ('tuffrot', 0x4a3129, .95, 2, 0), ('asche', 0x55524e, .98, 6, 0), ('asche2', 0x44413e, .98, 6, 0),
           ('obsidian', 0x0f1013, .06, 0, 0), ('obsidian2', 0x1b1d21, .12, 0, 0), ('bims', 0xa6a095, .95, 2, 0), ('filter', 0xa87a42, .92, 3, 0), ('filter2', 0x7c6a53, .92, 3, 0), ('schwefelgelb', 0xbfa646, .92, 6, 0), ('dachblech', 0x4d5053, .52, 1, 0), ('fenster', 0xffb668, 1, 4, 0), ('laden', 0x474b50, .56, 1, 0)]
MI.update({m[0]: i for i, m in enumerate(T.MATS)})
BAS = dict(stoffe=('basalt', 'basalt2'), lage=(.1, 1, .1), dicke=.3)
TUF = dict(stoffe=('tuff', 'tuff2'), lage=(0, 1, .06), dicke=.16)


# ---------------------------------------------------------------- Werkzeuge
def ziegel(w, W, H, D, x, y, z, mat='kachel', top=.94, n=22, power=5.0, stufen=0, tints=None, skip=0, gap=.1, deep=.05):
    """Gekachelter Koerper mit runden Ecken."""
    k = stufen or max(2, round(H / 1.9)); return w.loft([[(x + a * (1 + (top - 1) * i / k), y + H * i / k, z + b * (1 + (top - 1) * i / k)) for a, b in ngon(W / 2, D / 2, n, power)] for i in range(k + 1)], mat, 1, .04, tints=tints or (mat, mat, 'kachel2'), gap=gap, deep=deep, skip=skip)


def saeule(w, x, z, h, r, neig=(0, 0), seed=1, unten=-13, krumm=0., mats=('basalt', 'basalt2'), teile=0):
    """Basaltsaeule: fuenf bis sieben Seiten, Querfugen mit versetzten Trommeln, der Kopf heller und leicht hohl."""
    R = random.Random(seed); n = R.choice((5, 6, 6, 6, 7)); turn = R.uniform(0, 2); f = [R.uniform(.9, 1.1) for _ in range(n)]; L = h - unten; k = teile or max(3, round(L / (r * 2.6))); secs = []
    for i in range(k + 1):
        for e in ((0,) if i in (0, k) else (-.035, .035)): t = i / k; y = unten + L * t + e * r; dx, dz = neig[0] * t * L + krumm * t * t * L, neig[1] * t * L; v = 1 - (.045 if e else 0) + .03 * n3(i * 1.7, seed); secs.append([(x + dx + C(turn + q * 2 * PI / n) * r * f[q] * v, y, z + dz + S(turn + q * 2 * PI / n) * r * f[q] * v) for q in range(n)])
    c = V((sum(p[0] for p in secs[-1]) / n, h, sum(p[2] for p in secs[-1]) / n)); secs.append([(c.x + (p[0] - c.x) * .72, h - r * .1, c.z + (p[2] - c.z) * .72) for p in secs[-1]]); ob = w.loft(secs, mats[seed % 2], 0, min(.07, r * .09)); return farbe(ob, lambda c_, n_: 'basaltkopf' if n_.y > .7 and c_.y > h - r else mats[0] if n3(c_.x * .3, c_.y * .25, c_.z * .3 + seed) > -.05 else mats[1])


def tiegel(w, x, y, z, r, mat='guss', glut=True):
    """Schmelztiegel mit Ausguss, innen steht die Schmelze."""
    m = Matrix.Translation((x, y, z)); put(w, w.lathe([(0, -r * .95), (r * .55, -r * .9), (r * .86, -r * .5), (r, 0), (r * 1.02, r * .55), (r * 1.1, r * .6), (r * 1.1, r * .74), (r * .94, r * .74), (r * .88, r * .3), (r * .7, r * .16), (0, r * .16)], mat, 44, mod=lambda a, i: 1 + (.16 * max(0, C(a)) ** 14 if i in (4, 5, 6, 7) else 0)), (x, y, z))
    for q in (-r * .55, -r * .1, r * .34): w.tube([(x + C(a) * r * (1.03 if q > -r * .3 else .9), y + q, z + S(a) * r * (1.03 if q > -r * .3 else .9)) for a in (k / 40 * 2 * PI for k in range(41))], r * .045, 'zunder', 6)
    if glut: put(w, w.lathe([(0, r * .34), (r * .5, r * .33), (r * .86, r * .3)], 'schmelze2', 36), (x, y, z))
    [put(w, w.lathe([(0, -.35), (r * .2, -.35), (r * .2, .35), (0, .35)], 'zunder', 16), (x, y + r * .1, z + q * r * 1.08), hin(Z)) for q in (-1, 1)]; return m


def ascheschutt(w, x, z, lx, lz, h, seed=1): return farbe(haufen(w, x, z, lx, lz, h, 'asche', seed, 26, 3, .35, .16), lambda c, n: 'asche2' if n3(c.x * .4, c.y * .4, c.z * .4 + seed) > .12 else 'asche')


def laden(w, y, z, b, h, x, offen=False):
    """Fenster mit Laden an einer Wand nach +x."""
    w.box(.3, h + .5, b + .5, x, y, z, 'tuffhell', .06); w.box(.36, h, b, x + .02, y, z, 'fenster' if offen else 'dunkel', .02); w.box(.9, .22, b + .9, x + .3, y + h / 2 + .32, z, 'dachblech', .04, rz=-.3)
    if offen: [w.box(.1, h, b * .5, x + .5, y, z + q * b * .72, 'laden', .02, ry=q * .5) for q in (-1, 1)]
    else: [w.box(.1, h * .22, b * .96, x + .22, y - h * .36 + i * h * .24, z, 'laden', .02, rz=.35) for i in range(4)]


# ---------------------------------------------------------------- Magma-Inferno: das Gusswerk
def tiegeltor():
    """Tiegeltor: zwei Pylone unter Schuppen aus Keramik, dazwischen ein Traeger, an dem ein Tiegel haengt."""
    w = Work(7301); R = w.r
    for s in (-1, 1):
        ziegel(w, 9, 46, 13, s * 45, -11, 0, 'russkachel', .7, 24, 4, 22, ('russkachel', 'russkachel', 'guss')); ziegel(w, 15, 14, 21, s * 45.5, -13, 0, 'russkachel', .92, 26, 5, 6, ('russkachel', 'basalt2', 'russkachel'))
        for i in range(8):
            y = 1.5 + i * 4.15; k = 1 - i * .045
            for z in (-1, 1): haut(w, lambda u, v: (s * (39.6 - .9 * S(PI * v) + .55 * i * .35 - 1.5 * (1 - u) ** 2), y + 6.2 * u - .5 * abs(v * 2 - 1), z * (3.4 * k) + (v - .5) * 6.9 * k), 7, 8, 'kobalt' if (i * 2 + (z > 0)) % 5 == 0 else 'kachel' if i % 3 else 'kachel2', .42)
        saeule(w, s * 50, 9, 13, 1.7, (.01, .02), 3 + s); saeule(w, s * 47, 11, 7, 1.4, (0, .03), 7 + s); saeule(w, s * 51, -10, 9, 1.8, (.02, -.02), 9 + s); brocken(w, 7302 + s, 7, 4, 7, (s * 46, -2, -9), 5, **BAS); w.box(.5, 14, 1.0, s * 38.6, 8, 0, 'schmelze', .1); w.box(1.0, 16, 2.0, s * 39.2, 8, 0, 'guss', .1)
    for z in (-3, 3):
        P = [V((x, 34.5 + 7.5 * (1 - (x / 45) ** 2) ** .8, z)) for x in (-45 + 90 * i / 30 for i in range(31))]; w.loft(quer(P, lambda q: 1.5, lambda q: .75, 10, 4), 'guss', 1, .04, tints=('guss', 'zunder', 'guss'), gap=.07, deep=.03)
    for i in range(1, 15): x = -45 + 6 * i; y = 34.5 + 7.5 * (1 - (x / 45) ** 2) ** .8; w.beam((x, y, -3), (x, y, 3), .5, .7, 'zunder'); w.beam((x, y + .9, -3), (x + 6, 35.4 + 7.5 * max(0, 1 - ((x + 6) / 45) ** 2) ** .8, 3), .22, .22, 'guss')
    for x in range(-39, 40, 6): y = 36 + 7.5 * (1 - (x / 45) ** 2) ** .8; w.loft([[(x + dx, y + q, z) for dx, q in ((-2.7, .2), (-2.6, .8), (0, 1.5), (2.6, .8), (2.7, .2), (0, .85))] for z in (-4.6, -4.4, 4.4, 4.6)], 'kachel' if (x // 6) % 4 else 'kobalt', 0, .06)
    tiegel(w, 0, 34.8, 0, 4.0); [w.beam((q * .2, 41.6, z * 2.8), (q * .2, 35.4, z * 4.4), .5, .5, 'zunder') for q in (-1, 1) for z in (-1, 1)]; w.beam((0, 35.2, -5.2), (0, 35.2, 5.2), .6, .6, 'guss'); return w


def giessturm():
    """Giessturm, 54 m: gekachelter Schaft mit Kuehlrippen, oben ein Tiegel, eine Rinne fuehrt den glühenden Faden nach unten."""
    w = Work(7303); R = w.r; brocken(w, 7303, 13, 6, 13, (-1, -3.5, 0), 5, **BAS); ziegel(w, 15, 13, 15, 0, -11, 0, 'russkachel', .93, 28, 3.4, 6, ('russkachel', 'russkachel', 'guss'))
    secs = [(0, 5.6), (6, 5.1), (14, 4.3), (24, 3.6), (32, 3.4), (38, 3.7), (42, 4.6), (44, 5.6)]; P = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for a, b in zip(secs, secs[1:]) for t in (0, .33, .66)] + [secs[-1]]
    w.loft([kreis(r, y + 1, 28) for y, r in P], 'kachel', 1, .04, tints=('kachel', 'kachel', 'kachel2'), gap=.1, deep=.05, skip=.015); [w.loft([kreis(r + .12, y, 28) for r, y in ((a, y0), (b, y0 + 1.5))], 'kobalt', 1, .04, tints=('kobalt',) * 3, gap=.08) for a, b, y0 in ((4.66, 4.5, 11.2), (3.55, 3.5, 27))]
    for i in range(20):
        a = (i + .5) / 20 * 2 * PI
        if C(a) > .86: continue
        w.slab([(4.6, 15), (6.6, 17), (6.2, 30), (5.2, 36), (3.6, 37), (3.5, 24)], .22, 'russkachel' if i % 5 else 'kachel2', .05, Euler((0, -a, 0)).to_matrix().to_4x4())
    tiegel(w, 0, 47.4, 0, 5.8, 'guss'); [w.beam((C(a) * 5.4, 44, S(a) * 5.4), (C(a) * 6.9, 53.6, S(a) * 6.9), .7, .9, 'zunder') for a in (1.0, 2.3, 4.0, 5.3)]; w.lathe([(6.6, 53.2), (7.5, 53.2), (7.5, 54), (6.6, 54)], 'guss', 44); [haut(w, lambda u, v, a=a: (C(a + (v - .5) * 1.0) * (7.4 + 1.6 * u), 53.6 + 3.8 * u, S(a + (v - .5) * 1.0) * (7.4 + 1.6 * u)), 5, 8, 'kachel', .3) for a in (1.6, 2.7, 3.8, 4.9)]
    rin = [(6.7, 50.6), (7.1, 48), (6.5, 43), (5.0, 36), (4.6, 28), (5.0, 18), (5.7, 9), (6.9, 3), (9.4, .6)]; w.loft([[(x + a, y, b) for a, b in ((-.5, -1.1), (.75, -1.1), (.75, -.75), (.05, -.6), (.05, .6), (.75, .75), (.75, 1.1), (-.5, 1.1))] for x, y in rin], 'zunder', 0, .05); w.tube([(x + .38, y, .06 * S(y)) for x, y in rin], [.4, .3, .34, .3, .36, .3, .34, .42, .55], 'schmelze2', 9)
    w.lathe([(0, -2), (4.6, -2), (4.8, .9), (4.2, 1.0), (4.0, .3), (0, .3)], 'guss', 34).matrix_world = Matrix.Translation((11.4, 0, 0)); w.lathe([(0, .5), (2.2, .52), (4.05, .45)], 'schmelze', 30).matrix_world = Matrix.Translation((11.4, 0, 0)); [saeule(w, C(a) * r, S(a) * r, h, 1.5, (C(a) * .04, S(a) * .04), 20 + i) for i, (a, r, h) in enumerate(((2, 9.6, 9), (2.5, 11, 6), (3.6, 10, 12), (4.2, 11.4, 7), (1.4, 11, 4)))]; return w


def formkasten():
    """Formkasten: gestapelte Gussformen, die noch auskuehlen. In den Fugen steht Glut, sonst ist alles dicht."""
    w = Work(7305); R = w.r; ziegel(w, 17, 10, 21, 0, -9.4, 0, 'russkachel', .96, 26, 6, 4, ('russkachel', 'guss', 'russkachel'))
    for (x, z, y, W, H, D, t) in ((-1.5, -4.6, .7, 9.4, 3.4, 8.2, .05), (-1.2, -4.4, 4.5, 8.8, 3.2, 7.8, -.04), (-1.9, -4.8, 8.1, 8.0, 3.0, 7.2, .1), (-.6, 5, .7, 9.0, 3.6, 8.6, -.06), (-1.4, 5.2, 4.7, 8.0, 3.0, 7.4, .08)):
        w.at(x, y, z, 0, t, 0); ziegel(w, W, H * .5 - .14, D, 0, 0, 0, 'kachel2', .985, 24, 7, 2, ('kachel2', 'kachel', 'russkachel')); ziegel(w, W, H * .5 - .1, D, 0, H * .5 + .1, 0, 'kachel', .96, 24, 7, 2, ('kachel', 'kachel2', 'kobalt')); w.box(W * .95, .3, D * .95, 0, H * .5, 0, 'glutrot', .02)
        for a in (-1, 1): [w.box(.6, H * .5, .8, a * W * .5, H * .5, b * D * .27, 'guss', .07) for b in (-1, 1)]; [w.box(.8, H * .5, .6, b * W * .25, H * .5, a * D * .5, 'guss', .07) for b in (-1, 1)]
        w.pop()
    [w.beam((x, -4, z), (x, 13.4, z), .7, .7, 'guss', .07) for x in (5.4, -7.2) for z in (-9.6, .2, 9.8)]; [w.beam((x, 13.2, -9.8), (x, 13.2, 10), .7, .9, 'guss', .07) for x in (5.4, -7.2)]; w.beam((-7.4, 14, -4.4), (5.8, 14, -4.4), .9, .9, 'zunder', .07); w.box(2, 1.4, 2, -1.6, 13.2, -4.4, 'zunder', .1); w.tube([(-1.6, 12.6, -4.4), (-1.7, 11.4, -4.6)], .1, 'guss', 6)
    [haut(w, lambda u, v, z=z: (6.4 + .5 * S(PI * v), -.5 + 7 * u, z + (v - .5) * 5.2), 7, 8, 'kachel' if i % 2 else 'kobalt', .34) for i, z in enumerate((-7, 8.4))]; brocken(w, 7305, 3, 2, 3, (7.4, -.6, .6), 4, 10, **BAS); brocken(w, 7306, 2, 1.3, 2.4, (8, -.3, -3.6), 4, 10, **BAS); return w


def schildkuppel():
    """Schildkuppel, 12 m: ueberlappende Hitzeschilde wie Schuppen, unten ein Spalt mit Glut, oben ein Abzug."""
    w = Work(7307); w.lathe([(9.8, -9), (9.6, .2), (8.6, .9), (0, .9)], 'russkachel', 44); w.lathe([(7.7, .9), (7.7, 2.2)], 'glutrot', 44); w.lathe([(7.4, .9), (7.4, 3), (0, 9)], 'guss', 30)
    for j in range(6):
        t0 = j / 6; el = .1 + t0 * 1.25; n = max(6, round(17 * C(el))); r0 = 9.0
        for k in range(n):
            a = (k + .5 * (j % 2)) / n * 2 * PI; da = PI / n * 1.02
            if j == 1 and k == 0: continue
            haut(w, lambda u, v: (lambda e, r, b: (C(b) * C(e) * r, 1.4 + S(e) * r * 1.06, S(b) * C(e) * r))(el - .03 + .34 * u, r0 + .5 * (1 - u) ** 1.6 - .12 * abs(v * 2 - 1), a + (v * 2 - 1) * da * (1 - .1 * u)), 5, 6, 'kobalt' if (j * 7 + k * 3) % 11 == 0 else 'russkachel' if (j + k) % 6 == 0 else 'kachel' if (j + k) % 3 else 'kachel2', .26)
    w.lathe([(2.4, 10.2), (2.6, 11.6), (1.9, 12.2), (1.9, 13.4), (2.3, 13.6), (2.3, 14), (1.5, 14), (1.4, 12), (0, 12)], 'guss', 30); w.lathe([(0, 12.4), (1.4, 12.4)], 'glutrot', 22); w.loft([[(x, y, z) for y, z in ((.2, -2.0), (4.4, -1.7), (4.9, 0), (4.4, 1.7), (.2, 2.0))] for x in (7.2, 10.6)], 'guss', 0, .1); w.box(.3, 3.6, 2.7, 10.7, 2.1, 0, 'zunder', .08); [w.box(.2, .16, 2.4, 10.9, 1 + .8 * i, 0, 'schmelze' if i == 0 else 'guss', .03) for i in range(4)]
    [saeule(w, C(a) * 11.6, S(a) * 11.6, h, 1.2, (0, 0), 40 + i) for i, (a, h) in enumerate(((2.2, 4), (2.45, 6), (2.75, 3), (4.4, 5), (4.7, 2.6)))]; brocken(w, 7307, 3, 2, 4, (8.6, -.8, 7), 4, 10, **BAS); return w


def orgelwand():
    """Orgelwand, 84 m: Basaltsaeulen in fuenf Reihen, von beiden Seiten, von Druck gebogen, oben ein wirrer Kopf, am Fuss Trommeln und Risse mit Glut."""
    w = Work(7309); R = w.r; z = -41
    while z < 41:
        e = max(.12, 1 - abs(z / 42) ** 3.4); H = (19 + 5 * n3(z * .06, 2) + 2.6 * n3(z * .4, 5)) * e; bieg = .16 * n3(z * .045, 9) + .05
        for j, (x, k, r, s) in enumerate(((5.4, .62, 1.5, 1), (2.6, .86, 1.6, 1), (-.3, 1.0, 1.75, 1), (-3.2, .84, 1.65, -1), (-6.0, .58, 1.5, -1))): rr = r * R.uniform(.82, 1.14); saeule(w, x + R.uniform(-.5, .5), z + (j % 2) * 1.35 + R.uniform(-.2, .2), H * k * R.uniform(.86, 1.08), rr, (-.02 * s, bieg), int(z * 10) + j * 997 + 5000, -13, (-.05 - .06 * (j if s > 0 else 4 - j)) * s)
        z += 2.75
    form = lambda z, y, top: -1.6 + 1.1 * n3(z * .2, y * .2, 3) + .6 * n3(z * .7, y * .8, 6) - max(0, y - top + 6) * .3; k = lambda c, n: 'basaltkopf' if n.y > .72 else 'basalt2' if n3(c.x * .3, c.y * .3, c.z * .3) > .1 else 'basalt'; wand(w, 42, 21, 9, form, k, 120, 30)
    for _ in range(26): a = R.uniform(-37, 37); saeule(w, R.uniform(6.5, 11) * (1 if _ % 3 else -1), a, R.uniform(.2, 2.6), R.uniform(.9, 1.6), (R.uniform(-.2, .2), R.uniform(-.2, .2)), R.randint(1, 9999), -4)
    for _ in range(11): w.at(R.uniform(7, 11.5) * (1 if _ % 3 else -1), R.uniform(.6, 1.3), R.uniform(-34, 34), R.uniform(-.2, .2), R.uniform(0, 6), PI / 2 + R.uniform(-.3, .3)); saeule(w, 0, 0, R.uniform(1.4, 3.6), R.uniform(.9, 1.4), (0, 0), R.randint(1, 9999), -1.6); w.pop()
    for _ in range(7): a = R.uniform(-32, 32); w.tube([(7.4 + R.uniform(-.6, .8) + i * .35, .1 + .12 * R.random(), a + i * R.uniform(.7, 1.3)) for i in range(8)], [.05, .12, .16, .2, .17, .14, .1, .04], 'schmelze', 6)
    return w


def spratzkegel():
    """Spratzkegel, 15 m: aus Fladen aufgeschweisst, aus dem Schlund laufen zwei Straenge."""
    w = Work(7311); R = w.r; N = 30; prof = [(12.5 * (1 - i / N) ** 1.5 + 2.0, -7 + 21 * i / N) for i in range(N + 1)] + [(1.5, 14.6), (1.2, 13.6), (1.2, 12.4)]
    def m(a, i): return 1 + .13 * n3(C(a) * 2.4, S(a) * 2.4, i * .13) + .085 * n3(C(a) * 6, S(a) * 6, i * .5) + .05 * abs(n3(C(a) * 12, S(a) * 12, i * .9))
    farbe(w.lathe(prof, 'basalt', 130, mod=m), lambda c, n: 'glutrot' if c.y > 13 and n3(c.x, c.y, c.z) > .05 else 'zunder' if n3(c.x * .4, c.y * .4, c.z * .4) > .2 or c.y > 11 + 2 * n3(c.x, 0, c.z) else 'basalt2' if n3(c.x * .8, c.y * .8, c.z * .8) > 0 else 'basalt'); w.lathe([(0, 13.2), (1.0, 13.2), (1.5, 12.8)], 'schmelze2', 24)
    for i in range(70): a = R.uniform(0, 6.28); y = 13.6 * R.random() ** .8; r = 12.5 * (1 - (y + 7) / 21) ** 1.5 + 2.0; s = R.uniform(.5, 1.5) * (1.2 - y / 22); w.at(C(a) * r, y, S(a) * r, 0, -a, -.7); brocken(w, 7400 + i, s * .6, s * .3, s, (0, 0, 0), 2, 5, (0, 1, 0), .5, ('basalt', 'zunder'), None, .6, 1.2, .05); w.pop()
    for a, L in ((.15, 1.0), (2.7, .62)): P = [V((C(a + .12 * n3(i * .4, a)) * r, y, S(a + .12 * n3(i * .4, a)) * r)) for i, (r, y) in enumerate((12.5 * (1 - (y + 7) / 21) ** 1.5 + 2.3, y) for y in (14 - 15.4 * L * q / 16 for q in range(17)))]; w.tube(P, [.3 + .5 * i / 16 for i in range(17)], 'basalt2', 9); w.tube([p + V((C(a) * .3, .16, S(a) * .3)) for p in P], [.2 + .26 * i / 16 for i in range(17)], 'schmelze', 8)
    return w


def basaltfaecher():
    """Basaltfaecher, 19 m: Saeulen, die von einem Punkt ausgehen, wie eine halbe Blume aus Stein."""
    w = Work(7313); R = w.r
    for i in range(54): u = R.uniform(-1, 1); v = R.uniform(-.9, .9); q = max(abs(u), abs(v)); L = (18.5 - 6 * q * q) * R.uniform(.8, 1.08); saeule(w, u * 2.2, v * 2.6, L * C(q * .9), R.uniform(.85, 1.35) * (1 - .15 * q), (u * .62, v * .72), 6000 + i, -6, 0, teile=8)
    brocken(w, 7313, 7, 3, 7.6, (0, -1.6, 0), 5, **BAS)
    for i in range(12): a = R.uniform(0, 6.28); w.at(C(a) * R.uniform(7, 10), .7, S(a) * R.uniform(7, 10), R.uniform(-.3, .3), R.uniform(0, 6), PI / 2); saeule(w, 0, 0, R.uniform(1, 3), R.uniform(.7, 1.1), (0, 0), 6100 + i, -1.4); w.pop()
    return w


def stricklava():
    """Stricklava am Rand: Zungen, deren Haut sich beim Erkalten in Falten gelegt hat."""
    w = Work(7315); R = w.r
    for i, (x, z, rx, rz, h, t) in enumerate(((-.6, 0, 2.6, 3.4, 1.15, 0), (1.0, 2.2, 1.7, 1.9, .75, .7), (.9, -2.4, 1.8, 1.7, .8, -.6), (2.2, .2, 1.3, 1.4, .5, .1))):
        w.at(x, 0, z, 0, t, 0); bm = bmesh.new(); g = []; n = 38
        for a in range(n + 1):
            row = []
            for b in range(n + 1): u, v = a / n * 2 - 1, b / n * 2 - 1; r = math.hypot(u, v); e = max(0, 1 - r ** 3); d = math.hypot(u + .9, v * .8); row.append(bm.verts.new((u * rx, (-1.6 if a in (0, n) or b in (0, n) else h * e ** .55 + .11 * h * S(d * 27 + 2.2 * n3(u * 2 + i, v * 2)) * e + .04 * n3(u * 9, v * 9, i) - .1), v * rz)))
            g.append(row)
        for p, q in zip(g, g[1:]): [bm.faces.new((p[j], p[j + 1], q[j + 1], q[j])) for j in range(n)]
        ob = w.add(bm, 'basalt', 0); farbe(ob, lambda c, m: 'basaltkopf' if m.y > .93 and n3(c.x * 2, c.z * 2, i) > .1 else 'basalt2' if n3(c.x, c.z, i) > 0 else 'basalt'); w.pop()
    w.tube([(2.9, .16, -1.4), (2.5, .22, -.6), (2.9, .2, .3), (2.6, .14, 1.2), (3.0, .08, 1.9)], [.03, .08, .1, .07, .02], 'schmelze', 6); brocken(w, 7315, 1.1, .8, 1.3, (-1.9, .5, 1.7), 4, 9, **BAS); return w


def basaltstumpf():
    """Stuempfe und Trommeln von Saeulen am Rand."""
    w = Work(7317); R = w.r
    for i in range(13): a = i * 2.4; r = .75 * i ** .5; saeule(w, C(a) * r - .5, S(a) * r * 1.25, max(.2, R.uniform(.3, 2.9) * (1 - r / 5)), R.uniform(.52, .78), (R.uniform(-.07, .07), R.uniform(-.07, .07)), 6200 + i, -2.4, teile=3)
    for i, (x, z) in enumerate(((2.2, 1.8), (2.4, -1.3), (.4, 3.4))): w.at(x, .42, z, 0, R.uniform(0, 6), PI / 2 + .1); saeule(w, 0, 0, 1.0, .56, (0, 0), 6230 + i, -.8, teile=2); w.pop()
    haufen(w, .2, 0, 3.2, 3.8, .35, 'asche2', 3, 16, 1.5); return w


def glutlampe():
    """Glutlampe, 3,9 m: ein Stab aus Keramikringen, obenauf eine Haube ueber einem Stueck Glut."""
    w = Work(7319); w.lathe([(.75, -1.4), (.7, .1), (.5, .35), (0, .35)], 'russkachel', 18); w.lathe([(.12, .3)] + [q for i in range(6) for q in ((.14, .45 + i * .4), (.3, .52 + i * .4), (.32, .62 + i * .4), (.15, .74 + i * .4))] + [(.13, 2.9), (0, 2.9)], 'kachel', 20); w.lathe([(0, 2.85), (.42, 2.9), (.46, 3.0), (0, 3.05)], 'guss', 18); w.lathe([(0, 3.05), (.24, 3.05), (.3, 3.25), (.2, 3.46), (0, 3.5)], 'schmelze2', 14); [w.beam((C(a) * .4, 2.95, S(a) * .4), (C(a) * .4, 3.6, S(a) * .4), .06, .06, 'guss', 0) for a in (.5, 2.1, 3.7, 5.3)]; w.lathe([(.62, 3.5), (.66, 3.58), (.3, 3.86), (.1, 3.98), (0, 4.0)], 'kobalt', 20); haufen(w, 0, 0, 1.1, 1.1, .25, 'asche2', 1, 10, 1); return w


def weiser_magma():
    """Abzweigweiser, 12 m: ein Pfeil aus Hitzeschilden, in den Fugen steht Glut. Zeigt nach +x."""
    w = Work(7321); [ziegel(w, 1.5, 19, 1.5, x, -9, -1.1, 'russkachel', .7, 12, 4, 8, ('russkachel', 'guss', 'russkachel')) for x in (-4.8, 2.0)]; [w.beam((-6.6, y, -.8), (4.2, y, -.8), .4, .4, 'guss') for y in (4.4, 8.0)]
    for k in range(4):
        x = -6.3 + 3.9 * k
        for q in (-1, 1): w.slab([(x - 1.6, 6.2 + q * 3.5), (x + .9, 6.2 + q * 3.5), (x + 3.5, 6.2 + q * .16), (x + 1.0, 6.2 + q * .16)][::q], .34, 'kobalt' if k == 3 else 'kachel' if k % 2 else 'kachel2', .08, Matrix.Translation((0, 0, -.1 - .1 * k)))
        w.slab([(x + 1.05, 9.5), (x + 1.4, 9.5), (x + 3.9, 6.2), (x + 1.4, 2.9), (x + 1.05, 2.9), (x + 3.5, 6.2)], .2, 'schmelze2', .02, Matrix.Translation((0, 0, .12 - .1 * k)))
    [saeule(w, x, z, h, .8, (0, 0), 60 + i, -5) for i, (x, z, h) in enumerate(((-6, -.6, 2.2), (-3.6, -1.8, 1.4), (1.2, .2, 1.8), (3.2, -1.2, 2.6)))]; return w


def kachelrippe():
    """Rippe der Lavaroehren: ein Bogen aus Keramikschalen, zwischen ihnen Spalte mit schwacher Glut. Halbe Breite 28, Hoehe 26."""
    w = Work(7323); g = gewoelbe(28, 26, 96); N = len(g) - 1; w.loft([[p + n * a + Z * b for a, b in ((-.7, -1.2), (.3, -1.2), (.3, 1.2), (-.7, 1.2))] for p, n in g], 'guss', 0, .04)
    for k in range(0, N, 8):
        Q = g[k:k + 9]; w.loft([[p + n * (a + .1 * S(PI * i / 8)) + Z * b for a, b in ((.3, -1.95), (.75, -2.05), (1.35, -1.1), (1.55, 0), (1.35, 1.1), (.75, 2.05), (.3, 1.95))] for i, (p, n) in enumerate(Q) if .5 <= i <= 7.6], 'kobalt' if (k // 8) % 5 == 2 else 'kachel' if (k // 8) % 2 else 'kachel2', 0, .09); p, n = g[min(N, k + 8)]
        if 8 <= k < N - 8: w.tube([p + n * .75 + Z * b for b in (-1.6, 0, 1.6)], .22, 'glutrot', 7)
    [ziegel(w, 4.4, 9, 6, g[e][0].x, -5.5, 0, 'russkachel', .84, 18, 4, 4, ('russkachel', 'guss', 'russkachel')) for e in (0, N)]; return w


def schmelzrinne():
    """Schmelzrinne, 68 m: ein offener Kanal aus Keramik auf fuenf Beinen, darin fliesst Schmelze. An einer Fuge laeuft sie aus."""
    w = Work(7325); R = w.r; h = lambda z: 15.5 - z * .045
    for z in (-30, -15, 0, 15, 30):
        for q in (-1, 1): w.loft(quer(bogen((q * 5.4, -11, z), (q * 4.8, 2, z), (q * 2.2, 8, z), (q * 1.7, h(z) - .6, z), 9), lambda t: 1.1 - .4 * t, lambda t: 1.2 - .4 * t, 10, 4), 'russkachel', 1, .04, tints=('russkachel', 'russkachel', 'kachel2'), gap=.07)
        w.beam((-3.2, 6, z), (3.2, 6, z), .6, .7, 'guss'); w.box(5.6, .8, 2, 0, h(z) - .6, z, 'guss', .1); brocken(w, 7326 + int(z), 2.4, 1.6, 2.6, (5, -.6, z + 1), 4, 9, **BAS)
    for i in range(17):
        z0, z1 = -34 + 4 * i, -34 + 4 * i + 3.86; m = 'kobalt' if i % 6 == 2 else 'kachel' if i % 2 else 'kachel2'; w.loft([[(a, h(z) + b, z) for a, b in ((-2.5, 2.2), (-2.6, .5), (-1.4, -.5), (1.4, -.5), (2.6, .5), (2.5, 2.2), (2.0, 2.2), (1.8, .7), (0, .3), (-1.8, .7), (-2.0, 2.2))] for z in (z0, (z0 + z1) / 2, z1)], m, 0, .08)
    w.loft([[(a, h(z) + b, z) for a, b in ((-1.92, 1.35), (0, 1.45 + .07 * S(z * 1.3)), (1.92, 1.35), (1.6, .8), (-1.6, .8))] for z in (-34 + 68 * i / 40 for i in range(41))], 'schmelze2', 0, 0); farbe(w.objs[-1], lambda c, n: 'schmelze2' if n3(c.x * .8, c.z * .35) > -.12 else 'schmelze' if n3(c.x, c.z * .5, 3) > -.25 else 'zunder')
    zf = 7.95; w.tube([(2.4, h(zf) + 1.2, zf), (3.1, h(zf) - .4, zf), (3.3, 9, zf + .1), (3.3, 1.2, zf)], [.36, .3, .2, .4], 'schmelze2', 8); [w.tube([(2.5, h(zf) - .2, zf + q), (2.6, h(zf) - 1.6 - abs(q), zf + q), (2.6, h(zf) - 3 - abs(q) * 2, zf + q)], [.2, .14, .02], 'basalt2', 6) for q in (-1.1, -.5, .6, 1.2)]; haufen(w, 3.6, zf, 3.6, 3.8, 1.5, 'basalt', 4); w.tube([(3.4, 1.4, zf), (5, .8, zf + .6), (6.4, .3, zf + .3)], [.4, .36, .1], 'schmelze', 7); return w


def ringguss():
    """Ringguss: fertige Ringstuecke, 12 m hoch, zum Auskuehlen aneinandergelehnt. Die Schnittflaechen gluehen noch."""
    w = Work(7327); R = w.r
    for i in range(6):
        z = -17 + i * 6.4; a0 = -.12 + R.uniform(-.05, .05); a1 = PI * R.uniform(.62, 1.04); r = 11.4; n = 22; w.at(-4, -.6, z, R.uniform(-.05, .05), R.uniform(-.1, .1), R.uniform(-.1, .05)); secs = []
        for k in range(n + 1): a = a0 + (a1 - a0) * k / n; secs.append([(C(a) * (r + p), S(a) * (r + p), q) for p, q in ((-1.7, -1.5), (-1.1, -1.9), (1.0, -1.9), (1.7, -1.3), (1.7, 1.3), (1.0, 1.9), (-1.1, 1.9), (-1.7, 1.5))])
        w.loft(secs, 'zunder', 1, .05, tints=('zunder', 'guss', 'zunder'), gap=.1, deep=.05)
        for a, s in ((a0, -1), (a1, 1)): m = V((-S(a), C(a), 0)) * s; c = V((C(a) * r, S(a) * r, 0)) + m * .04; w.loft([[c + m * e + V((C(a), S(a), 0)) * p * f + Z * q * f for p, q in ((-1.4, -1.5), (1.3, -1.6), (1.4, 1.5), (-1.3, 1.5))] for e, f in ((0, 1), (.06, .96))], ('schmelze', 'glutrot', 'glutrot', 'schmelze', 'glutrot', 'zunder')[i], 0, 0)
        w.pop(); w.box(3, 1.8, 2.6, 7.6, -.2, z, 'russkachel', .15)
    [w.beam((q * 9.4 - 4, -2, z), (q * 7 - 4, 7.6, z), .8, .8, 'guss', .07) for q in (-1, 1) for z in (-20.4, 18.6)]; ascheschutt(w, -2, -8, 9, 9, 1.0, 4); ascheschutt(w, 2, 9, 9, 8, .8, 7); return w


# ---------------------------------------------------------------- Aschefall-Sprint: die Pegelwaerter
def stock(w, y, W, D, H, x=0., z=0., t=0., seed=1, hell=False, licht=1):
    """Ein Stockwerk aus Tuff, etwas versetzt auf das darunter gebaut: Band aus Quadern, Sims, Fenster mit Laden."""
    R = random.Random(seed); w.at(x, y, z, 0, t, 0); ob = w.loft([[(a * k, H * h, b * k) for a, b in ngon(W / 2, D / 2, 28, 7)] for h, k in ((0, 1.03), (.05, 1.03), (.06, 1), (.35, .985), (.65, .97), (.93, .955), (.94, 1.02), (1, 1.02))], 'tuff', 1, .05, tints=('tuffhell' if hell else 'tuff', 'tuff', 'tuffrot') if hell else ('tuff', 'tuff2', 'tuffrot'), gap=.09, deep=.06)
    for q in range(max(1, round(D / 4.4))): zz = (q - (max(1, round(D / 4.4)) - 1) / 2) * 3.8; laden(w, H * .52, zz, 1.3, 1.5, W / 2 * .985, R.random() < licht * .5)
    [w.box(.5, .4, .5, W / 2 * 1.04, H * .97, b, 'laden', .04) for b in (-D * .36, D * .36)]; w.pop(); return ob


def dach(w, y, W, D, H, x=0., z=0., t=0.):
    """Aschehaube: eine Schale aus Pressblech, nach Lee gebeugt. Auf der runden Seite rutscht die Asche ab, aus dem Schlitz im Kamm blaest gefilterte Luft (2NT, vorher ein Giebeldach wie auf einem Bauernhof)."""
    w.at(x, y, z, 0, t, 0); a = W / 2 + .8; h = min(H * .66, W * .66); P = lambda u, k=1.: (k * (-a * C(PI * u) + .34 * a * S(PI * u) ** 2), k * h * max(0, S(PI * u)) ** .72 - .45); L = D + 1.4; n = max(5, round(L / 1.5))
    haut(w, lambda u, v: (P(u)[0], P(u)[1] + .09 * abs(S(PI * n * v)) ** .6, (v - .5) * L), 24, n * 6, 'dachblech', .15)
    for v in (0, .34, .67, 1): w.tube([(P(i / 18, 1.02)[0], P(i / 18, 1.02)[1] + .1, (v - .5) * (L + .1)) for i in range(19)], .15, 'guss', 9)
    for s in (-1, 1):  # Stirnwand mit Bullauge
        w.slab([P(i / 14, .93) for i in range(15)][::-1], .42, 'tuff2', .05, Matrix.Translation((0, 0, s * D * .47))); q = min(.95, h * .2); c = (P(.55)[0] * .55, h * .4, s * (D * .47 + .2)); put(w, w.lathe([(q, -.12), (q * 1.36, -.12), (q * 1.36, .16), (q, .16)], 'guss', 26), c, hin(Z)); put(w, w.lathe([(0, .05), (q, .05), (q, -.02), (0, -.02)], 'fenster' if s > 0 else 'dunkel', 22), c, hin(Z))
        w.tube([(s * a * .99 + (.0), -.42, -L / 2 - .1), (s * a * .99, -.42, L / 2 + .1)], .2, 'guss', 9)
    kx, ky = P(.58); w.box(.9, .62, D * .84, kx, ky + .2, 0, 'dunkel', .08); [w.box(1.15, .1, .2, kx, ky + .56, (i / 11 - .5) * D * .8, 'guss', .02) for i in range(12)]
    for zz, r, m in ((D * .3, .3, 1.9), (D * .16, .2, 1.3)): w.tube([(kx + .9, ky - .3, zz), (kx + 1.0, ky + m, zz)], r, 'guss', 12); put(w, w.lathe([(0, .5), (r * 1.7, .16), (r * 1.7, .06), (r * .9, .06)], 'dachblech', 18), (kx + 1.0, ky + m, zz))
    for zz in (-D * .3, -D * .12): put(w, w.lathe([(0, -.1), (.5, -.1), (.56, 0), (.56, .95), (.42, 1.1), (0, 1.1)], 'filter2', 20), (kx + 1.15, ky - .5, zz)); [put(w, w.lathe([(.54, -.05), (.61, -.05), (.61, .05), (.54, .05)], 'guss', 20), (kx + 1.15, ky - .5 + q, zz)) for q in (.12, .5, .86)]
    w.pop()


def pegeltor():
    """Pegeltor: zwei Tuerme aus fuenf Stockwerken, die untersten stecken in Asche. Unter dem Steg haengen Klingen aus schwarzem Glas."""
    w = Work(7401); R = w.r
    for s in (-1, 1):
        w.at(s * 45, 0, 0, 0, 0 if s < 0 else PI, 0); [stock(w, -11 + i * 8.0, 13 - i * 1.2, 14 - i * 1.3, 8.0, R.uniform(-.4, .4), R.uniform(-.5, .5), R.uniform(-.05, .05), 760 + i + s * 9, i > 3, .5 + .5 * (i > 2)) for i in range(6)]; dach(w, 37, 7.4, 8.2, 8.5); w.pop(); ascheschutt(w, s * 41.5, 6, 6.5, 8, 4.6, 3 + s); ascheschutt(w, s * 46, -9, 9, 7, 6.2, 5 + s); ascheschutt(w, s * 50, 4, 8, 9, 7, 8 + s)
    for z in (-2.2, 2.2): P = [V((x, 33.6 + 4.6 * (1 - (x / 42) ** 2), z)) for x in (-42 + 84 * i / 24 for i in range(25))]; w.loft(quer(P, lambda q: .75, lambda q: .5, 8, 5), 'laden', 0, .06)
    for i in range(1, 28): x = -42 + 3 * i; y = 33.6 + 4.6 * (1 - (x / 42) ** 2); w.box(2.7, .22, 5.2, x, y + .9, 0, 'laden', .03, rz=-.0026 * x * 2.2); [w.beam((x, y + .9, z), (x, y + 2.3, z), .1, .1, 'laden', 0) for z in (-2.4, 2.4) if i % 2]
    for z in (-2.4, 2.4): w.tube([(x, 36 + 4.6 * (1 - (x / 42) ** 2), z) for x in range(-42, 43, 3)], .07, 'filter2', 5)
    for i, (x, L) in enumerate(((-21, 3.6), (-14, 5.0), (-7, 6.0), (0, 7.4), (7, 5.8), (14, 5.2), (21, 3.4))): y = 33.4 + 4.6 * (1 - (x / 42) ** 2); w.slab([(-.2, 0), (.5, -.5), (.95, -L * .5), (.1, -L), (-.7, -L * .45), (-.6, -.4)], .3, 'obsidian' if i % 2 else 'obsidian2', .1, Matrix.Translation((x, y - .7, 0)) @ Euler((0, .5 * n3(i, 2), 0)).to_matrix().to_4x4()); w.tube([(x, y, 0), (x, y - .9, 0)], .06, 'filter2', 5)
    return w


def pegelturm():
    """Pegelturm, 46 m: sieben Stockwerke, jedes auf das verschuettete darunter gesetzt. Nur das oberste ist bewohnt. Aussen laeuft die Messlatte."""
    w = Work(7403); R = w.r; y = -11
    for i, (W, H) in enumerate(((14.5, 9), (13.4, 8.6), (12.2, 8.2), (11.2, 7.8), (10.2, 7.4), (9.4, 7.0), (9.8, 6.6))): stock(w, y, W, W * R.uniform(.92, 1.06), H, R.uniform(-.7, .7), R.uniform(-.7, .7), R.uniform(-.09, .09), 770 + i, i > 5, (0, 0, 0, .2, .5, 1, 2)[i]); y += H - .1
    dach(w, y, 9.8, 10, 10.5); w.beam((5.8, -4, -3.4), (5.3, y + 2, -3.4), .5, .3, 'tuffhell'); [w.box(.7, .16, .5 if i % 5 else 1.4, 6.0 - .5 * (i / 46), -3 + i, -3.4 + (0 if i % 5 else .4), 'laden' if i % 5 else 'fenster', .02) for i in range(46)]
    w.beam((3, y - 1.6, 3.6), (12.4, y + 1.4, 3.6), .4, .5, 'laden'); w.rope((12.2, y + 1.3, 3.6), (12.2, y - 12, 3.6), 0, .06, 'filter2', 6); w.box(2.2, 1.8, 2.2, 12.2, y - 12.8, 3.6, 'laden', .1); w.beam((3, y - 4.6, 3.6), (9, y + .2, 3.6), .24, .24, 'laden')
    for (x, z, a, b, h, k) in ((8, 3, 9, 10, 6.4, 1), (-7, 6, 10, 9, 8.6, 2), (-3, -9, 10, 8, 7.2, 3), (7, -8, 8, 8, 5.0, 4)): ascheschutt(w, x, z, a, b, h, k)
    [w.beam((6.6 + q * .02, -2, 1.4 + q * .4), (5.4, y - 6, 1.4 + q * .4), .1, .1, 'laden', 0) for q in (-1, 1)]; [w.beam((6.6 - 1.2 * i / 64, -1.6 + i * .5, 1.0), (6.6 - 1.2 * i / 64, -1.6 + i * .5, 1.8), .06, .06, 'laden', 0) for i in range(64)]; return w


def aschehaus():
    """Aschehaus: niedrige Mauern, ein Dach so steil, dass nichts liegen bleibt. Der Eingang liegt schon im ersten Stock."""
    w = Work(7405); stock(w, -7, 11, 15, 7.4, seed=781, licht=0); stock(w, .3, 10.4, 14.2, 4.6, .1, 0, .02, 782, True, 1.6); dach(w, 4.7, 10.4, 14.2, 11.5, .1, 0, .02); w.at(3.4, 7.4, -2.6, 0, 0, 0); stock(w, 0, 3.4, 3.6, 2.8, seed=783, hell=True, licht=2); dach(w, 2.7, 3.4, 3.6, 3.2); w.pop(); stock(w, -6, 8, 8, 9.2, -1.5, 11.5, .1, 784, False, .8); dach(w, 3.2, 8, 8, 8.4, -1.5, 11.5, .1)
    w.box(3.2, .26, 3.4, 6.8, 1.1, 3.2, 'laden', .05); [w.beam((8.2, -4, z), (8.2, 3.4, z), .22, .22, 'laden') for z in (1.7, 4.7)]; w.box(.3, 2.6, 1.5, 5.4, 2.5, 3.2, 'dunkel', .04); haut(w, lambda u, v: (5.6 + 2.9 * u, 4.6 - 1.2 * u + .12 * S(v * 9), 1.5 + 3.4 * v), 5, 12, 'filter', .04); [w.box(1.1, .16, 2.4, 9.2 + .5 * i, .7 - .5 * i, 3.2, 'laden', .03) for i in range(3)]; w.tube([(-2.4, 7, 4), (-2.4, 14.4, 4)], .5, 'dachblech', 12); w.lathe([(.8, 14), (.9, 14.3), (0, 15.2)], 'dachblech', 16).matrix_world = Matrix.Translation((-2.4, 0, 4))
    for (x, z, a, b, h, k) in ((5.5, -6, 6, 7, 2.6, 1), (-6.5, 2, 7, 11, 4.4, 2), (4, 12, 6, 6, 2.2, 3), (0, -10, 8, 5, 3.2, 5)): ascheschutt(w, x, z, a, b, h, k)
    return w


def filterhaus():
    """Filterhaus: drei hohe Segel fangen die Asche aus dem Wind, damit dahinter jemand atmen kann."""
    w = Work(7407); R = w.r; stock(w, -7, 9, 13, 8, -2.5, 0, 0, 791, False, 0); stock(w, .9, 8.2, 12, 4.4, -2.5, 0, .03, 792, True, 1.6); dach(w, 5.2, 8.2, 12, 6.4, -2.5, 0, .03)
    for i, (z, h, x) in enumerate(((-8.6, 14.5, 3.8), (.4, 17, 5.2), (9.2, 13.4, 3.6))):
        for q in (-1, 1): w.tube([(x, -6, z + q * 3.4), (x - .3, h * .5, z + q * 3.1), (x - 1.3, h, z + q * 2.5)], [.3, .26, .16], 'laden', 9)
        [w.beam((x - .3 * t - 1.0 * t * t, h * t, z - 3.35 + .8 * t * t), (x - .3 * t - 1.0 * t * t, h * t, z + 3.35 - .8 * t * t), .16, .16, 'laden', 0) for t in (.16, .5, .98)]
        haut(w, lambda u, v: (x - .3 * u - 1.0 * u * u - 1.15 * S(PI * v) * S(PI * min(1, u * 1.1)) + .1 * S(v * 26), h * (.16 + .82 * u), z + (v - .5) * (6.5 - 1.6 * u * u)), 18, 26, 'filter' if i % 2 else 'filter2', .06); haut(w, lambda u, v: (x - .75 - .9 * S(PI * v), h * (.16 + .34 * u * (1 - .3 * abs(v * 2 - 1))), z + (v - .5) * 6.0), 6, 16, 'asche', .16); w.rope((x - 1.2, h * .96, z), (x + 3.6, -.2, z + 1), .3, .06, 'filter2', 7); ascheschutt(w, x + .6, z, 3.4, 4.4, 1.7, i + 3)
    ascheschutt(w, -7.5, 3, 7, 10, 3.8, 9); ascheschutt(w, -3, -9, 7, 5, 2.8, 6); return w


def tuffwand():
    """Tuffwand, 84 m: Lagen aus vielen Ausbruechen, harte stehen vor, weiche sind ausgeblasen, senkrechte Rinnen, unten Asche."""
    w = Work(7409)
    def form(z, y, top):
        t = max(0, min(1, y / max(1, top))); yy = y + .9 * n3(z * .05, 3) + .5 * n3(z * .02, 8); b = yy / 2.7 + .6 * n3(yy * .35, 2); f = b - math.floor(b); hart = .5 + .5 * n3(math.floor(b) * 3.7, 5); lag = (1.5 * hart + .5) * (1 if f < .34 else (1 - (f - .34) / .66) ** 2 * .7); rinne = min(1, abs(n3(z * .16, y * .02, 6)) * 2.4); loch = max(0, n3(z * .33, y * .42, 9) - .28) * 5.5; x = 5 * (1 - t) ** 1.25 - 2.2 + lag + 3.2 * rinne - loch * (.3 + .7 * (f > .4)) + .3 * n3(z * .9, y * .9, 2)
        return x + (max(0, 3.4 - max(0, y)) * .95) * (.7 + .5 * n3(z * .12, 4))
    def stoff(c, n): yy = c.y + .9 * n3(c.z * .05, 3) + .5 * n3(c.z * .02, 8); b = yy / 2.7 + .6 * n3(yy * .35, 2); k = n3(math.floor(b) * 5.3, 1.7); q = n3(c.x * .4, c.y * .6, c.z * .4); return 'asche' if n.y > .62 + .2 * q or c.y < 2.8 + 1.2 * q else 'tuffrot' if k > .3 else 'tuffhell' if k > .02 else 'tuff2' if k < -.24 else 'tuff'
    wand(w, 42, 22, 17, form, stoff, 230, 74); [brocken(w, 7410 + i, *(R(1, 2.8) for _ in range(3)), (R(7, 12), R(0, .8), R(-34, 34)), 4, 11, deckel='asche', **TUF) for R in (w.r.uniform,) for i in range(9)]; return w


def glasfluegel():
    """Glasfluegel, 17 m: Obsidian, der in grossen Schalen gebrochen ist. Muschelige Bruchflaechen, messerscharfe Kanten."""
    w = Work(7411); R = w.r
    for i, (x, z, h, b, d, rx, rz, ry) in enumerate(((0, 0, 17, 4.6, 2.2, .1, -.2, .3), (1.8, 5, 12, 3.6, 1.8, .34, -.06, .9), (-2.4, -5.2, 13.6, 3.8, 1.9, -.3, .1, -.4), (3.6, -3, 7.5, 2.8, 1.5, -.2, -.5, .2), (-4, 3.4, 9, 3.0, 1.6, .22, .42, 1.6), (4.6, 2.2, 5.2, 2.0, 1.2, .2, -.6, 2.2))):
        w.at(x, -3, z, rx, ry, rz); N = 26; secs = []
        for k in range(N + 1): t = k / N; r = (1 - t ** 2.2) * (1 - .24 * S(t * 7 + i)) + .015; secs.append([(a * r * b * (1 + .1 * S(t * 34 + a * 3 + i) * max(0, C(q * 1.0))), (h + 3) * t, c * r * d) for q, (a, c) in enumerate(ngon(1, 1, 22, 1.35))])
        farbe(w.loft(secs, 'obsidian', 0, 0), lambda c, n, i=i: 'obsidian2' if n3(c.x * .5, c.y * .4, c.z * .5 + i) > .22 else 'obsidian'); w.pop()
    [brocken(w, 7412 + i, R.uniform(.8, 2), R.uniform(.6, 1.2), R.uniform(.8, 2), (C(a) * r, .1, S(a) * r), 3, 7, (1, 0, 0), 2, ('obsidian', 'obsidian2'), None, .6, .12, 0) for i, (a, r) in enumerate((R.uniform(0, 6.28), R.uniform(6, 9.5)) for _ in range(13))]; ascheschutt(w, -1, 0, 9, 10, 1.6, 4); return w


def fumarolen():
    """Fumarolen, 9 m: Schlote aus Sinter und Schwefel, aus denen es raucht."""
    w = Work(7413); R = w.r
    for i, (x, z, h, r) in enumerate(((0, 0, 9, 3.6), (4, 3.8, 5.6, 2.4), (-3.4, 4.6, 6.6, 2.6), (3.2, -4.6, 4.4, 2.2), (-4.4, -3.4, 3.4, 2.0), (6.6, -.6, 2.4, 1.5))):
        N = 22; prof = [(r * ((1 - k / N) ** 1.3 * .8 + .26), -3 + (h + 3) * k / N) for k in range(N + 1)] + [(r * .16, h - .1), (r * .13, h - 1.2), (0, h - 1.4)]; ob = w.lathe(prof, 'tuffhell', 56, mod=lambda a, k, i=i: 1 + .16 * n3(C(a) * 2 + i, S(a) * 2, k * .25) + .09 * n3(C(a) * 6, S(a) * 6 + i, k * .7)); farbe(ob, lambda c, n, h=h, i=i: 'dunkel' if c.y > h - 1.5 and n.y < .2 and math.hypot(c.x, c.z) < r * .2 else 'schwefelgelb' if n3(c.x * .6, c.y * .4, c.z * .6 + i) + .5 * (c.y / h) > .34 else 'tuffrot' if n3(c.x * .5, c.y * .5, c.z * .5 + 7) > .16 else 'tuffhell'); ob.matrix_world = Matrix.Translation((x, 0, z))
    haufen(w, 1, 0, 9, 9, .8, 'schwefelgelb', 4); ascheschutt(w, -3, 1, 8, 9, 1.2, 6); return w


def bimsfeld():
    """Bimsbrocken am Rand, voller Blasen, halb in Asche."""
    w = Work(7415); R = w.r
    for i, (x, z, s) in enumerate(((-.5, -.8, 2.0), (1.1, 1.9, 1.35), (-1.7, 2.3, 1.1), (1.7, -2.2, 1.0), (2.5, .2, .65))):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=5 if s > 1.2 else 4, radius=1); o = V((i * 5.1, 2, i))
        for v in bm.verts: p = v.co.normalized(); d = noise.voronoi(p * 3.4 + o)[0][0]; d2 = noise.voronoi(p * 7.5 + o)[0][0]; q = 1 + .2 * noise.fractal(p * 1.6 + o, 1, 2, 4) - .16 * max(0, .42 - d) - .09 * max(0, .4 - d2); v.co = V((p.x * s, p.y * s * .72, p.z * s * 1.1)) * q + V((x, s * .3, z))
        farbe(w.add(bm, 'bims', 0), lambda c, n, i=i: 'asche' if n.y > .8 + .2 * n3(c.x, c.y, c.z) else 'tuffhell' if n3(c.x * .7, c.y * .7, c.z * .7 + i) > .15 else 'bims')
    ascheschutt(w, -.4, .2, 3.5, 4.2, .85, 5); return w


def glasbruch():
    """Scherben aus schwarzem Glas am Rand."""
    w = Work(7417); R = w.r
    for i in range(15): a = R.uniform(0, 6.28); r = R.uniform(.2, 2.5); L = R.uniform(.7, 2.7) * (1.1 - r / 4); b = R.uniform(.3, .8); w.slab([(-b, -.8), (b * .7, -.8), (b, L * .4), (b * .1, L), (-b * .8, L * .5)], R.uniform(.16, .4), 'obsidian' if i % 3 else 'obsidian2', .07, Matrix.Translation((C(a) * r, 0, S(a) * r * 1.3)) @ Euler((S(a) * R.uniform(.1, .9), R.uniform(0, 3.1), -C(a) * R.uniform(.1, .9))).to_matrix().to_4x4())
    ascheschutt(w, 0, 0, 3.1, 4.0, .6, 3); brocken(w, 7417, 1.2, .8, 1.3, (-1.4, .1, -1.6), 4, 11, deckel='asche', **TUF); return w


def aschelaterne():
    """Aschelaterne, 4 m: ein Steinfuss, darueber ein steiles Dach auf vier Staeben, das die Asche abhaelt."""
    w = Work(7419); w.loft([[(a, y, b) for a, b in ngon(r, r, 12, 5)] for y, r in ((-1.6, .7), (1.5, .5), (1.6, .66), (1.86, .66))], 'tuff', 0, .06); w.box(.62, .8, .62, 0, 2.3, 0, 'fenster', .08); [w.beam((x, 1.8, z), (x, 2.9, z), .09, .09, 'laden', 0) for x in (-.42, .42) for z in (-.42, .42)]; w.loft([[(a, y, b) for a, b in ngon(r, r, 4, 2, PI / 4)] for y, r in ((2.75, 1.05), (2.85, 1.08), (4.1, .1), (4.2, .05))], 'dachblech', 0, .04); ascheschutt(w, .1, .1, 1.3, 1.3, .5, 2); return w


def weiser_ashfall():
    """Abzweigweiser, 12 m: ein Pfeil aus schwarzem Glas in einem Holzrahmen, dahinter drei Laternen. Zeigt nach +x."""
    w = Work(7421); [w.beam((x, -9, -.8), (x, h, -.8), .7, .6, 'laden', .06) for x, h in ((-5.2, 11), (2.4, 9.8))]; [w.beam((-7.4, y, -.6), (4.4, y, -.6), .36, .36, 'laden') for y in (3.4, 9)]
    for q in (-1, 1): w.slab([(-7.8, 6.2 + q * 3.3), (-1.2, 6.2 + q * 3.7), (8, 6.2 + q * .1), (4.2, 6.2 + q * .1), (-6.4, 6.2 + q * .6)][::q], .3, 'obsidian', .12, Matrix.Translation((0, 0, -.1)))
    [pfeil(w, x, 6.2, 1.15, 1.8, 'fenster', 'dachblech', .16, .12) for x in (-3.6, -.2, 3.2)]; dach(w, 10.6, 2.2, 2.2, 2.4, -5.2, -.8); dach(w, 9.4, 2.0, 2.0, 2.2, 2.4, -.8); ascheschutt(w, -4, 0, 4.4, 3, 1.9, 3); ascheschutt(w, 2.6, -.4, 3.6, 3, 1.4, 5); return w


def tuffrippe():
    """Rippe der Stollen: ein Bogen aus versetzten Tuffquadern mit Holzkeilen, alle paar Steine eine Nische mit Licht. Halbe Breite 28, Hoehe 26."""
    w = Work(7423); R = w.r; g = gewoelbe(28, 26, 104); N = len(g) - 1
    for k in range(0, N, 4):
        Q = g[k:k + 5]; d = R.uniform(-.12, .16); b = 1.5 + .35 * ((k // 4) % 2); w.loft([[p + n * a + Z * z for a, z in ((-.7, -b), (1.1 + d, -b), (1.35 + d, -b * .7), (1.35 + d, b * .7), (1.1 + d, b), (-.7, b))] for i, (p, n) in enumerate(Q) if i in (0, 2, 4)], ('tuff', 'tuffhell', 'tuff2', 'tuff', 'tuffrot')[(k // 4) % 5], 0, .13)
        if 8 < k < N - 8 and (k // 4) % 5 == 2: p, n = g[k + 2]; t = (g[k + 3][0] - g[k + 1][0]).normalized(); m = achse(t, n, t.cross(n)); put(w, w.box(1.0, .5, 1.1, mat='fenster', bevel=.05), p + n * 1.5, m); [put(w, w.box(.2, .8, 1.4, mat='laden', bevel=.04), p + n * 1.6 + t * q * .62, m) for q in (-1, 1)]
        elif (k // 4) % 5 == 0 and 4 < k < N - 4: p, n = g[k]; t = (g[k + 1][0] - g[k - 1][0]).normalized(); put(w, w.box(.34, 1.6, 4.0, mat='laden', bevel=.06), p + n * .9, achse(t, n, t.cross(n)))
    for e in (0, N): stock(w, -7, 4.6, 6, 9, g[e][0].x, 0, 0 if e else PI, 795 + e % 2, False, 0); ascheschutt(w, g[e][0].x * .97, 3, 3, 3.4, 1.6, 2 + e % 5)
    return w


def arkade():
    """Verschuettete Arkade, 70 m: eine alte Wasserleitung, von der nur noch die Bogenscheitel aus der Asche ragen. Ein Joch ist gebrochen."""
    w = Work(7425); R = w.r
    for i in range(6):
        z0 = -35 + 11.7 * i; z1 = z0 + 11.7; zm = (z0 + z1) / 2; senk = (0, .3, .1, 1.2, .4, 1.6)[i]
        if i != 3:
            n = 18; [w.loft([[(x, y, z) for x, (y, z) in ((-2.3, a), (2.3, a), (2.3, b), (-2.3, b))] for a, b in (((S(t) * 4.6 + 1.0 - senk, zm + C(t) * 4.6), (S(t) * (6.0 + e) + 1.0 - senk, zm + C(t) * (6.0 + e))) for t in (PI * (k + .04) / n, PI * (k + .96) / n))], ('tuffhell', 'tuff', 'tuff')[k % 3], 0, .08) for k in range(n) for e in ((.25 if k % 2 else 0),)]
            w.box(5.4, 1.1, 11.4, 0, 8.0 - senk, zm, 'tuff2', .14, rx=R.uniform(-.02, .02)); [w.box(.7, 1.0, 11.2, q * 2.2, 8.9 - senk, zm, 'tuff', .1) for q in (-1, 1)]; w.box(3.4, .5, 11.2, 0, 8.7 - senk, zm, 'asche', .1)
        stock(w, -9, 5.2, 2.6, 12.6 - senk, 0, z0, 0, 800 + i, False, 0)
    [w.at(R.uniform(-5, 6), R.uniform(.2, 1.4), 5.8 + R.uniform(-5, 5), R.uniform(-.6, .6), R.uniform(0, 3), R.uniform(-.6, .6)) and w.box(R.uniform(1.2, 2.6), R.uniform(.9, 1.5), R.uniform(1.6, 3), 0, 0, 0, R.choice(('tuff', 'tuffhell')), .14) and w.pop() for _ in range(9)]; [ascheschutt(w, q * 5.4, -30 + i * 12, 6.0, 5.2, 1.5 + 1.4 * R.random(), i + q) for i in range(6) for q in (-1, 1)]; return w


def bombenkrater():
    """Einschlag einer Lavabombe: im Krater liegt sie noch, aufgerissen wie Brotkruste, in den Rissen Glut."""
    w = Work(7427); R = w.r; o = V((4, 7, 1)); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=6, radius=1)
    for v in bm.verts: p = v.co.normalized(); d = noise.voronoi(p * 2.3 + o)[0]; e = d[1] - d[0]; v.co = V((p.x * 4.6, p.y * 3.8, p.z * 5.4)) * (1 + .1 * n3(p.x * 2, p.y * 2, p.z * 2) - .13 * max(0, 1 - e * 5) + .02 * noise.fractal(p * 6, 1, 2, 3)) + V((0, 1.6, 0))
    farbe(w.add(bm, 'basalt', 0), lambda c, n: (lambda d: ('schmelze' if n3(c.x, c.y, c.z) > -.1 else 'glutrot') if d[1] - d[0] < .05 else 'basaltkopf' if n3(c.x * .5, c.y * .5, c.z * .5) > .1 else 'basalt2')(noise.voronoi(V((c.x / 4.6, (c.y - 1.6) / 3.8, c.z / 5.4)).normalized() * 2.3 + o)[0]))
    N = 22; prof = [(3, -4), (4.6, -1.2)] + [(5.6 + 11 * k / N, 2.6 * S(min(1, k / N * 2.6) * PI / 2) * (1 - k / N) ** .9 - .2 - 2.5 * (k == N)) for k in range(N + 1)]; farbe(w.lathe(prof, 'asche', 110, mod=lambda a, i: 1 + .1 * n3(C(a) * 2.6, S(a) * 2.6, i * .1) + .04 * n3(C(a) * 11, S(a) * 11, i * .3)), lambda c, n: 'asche2' if n3(c.x * .5, c.y, c.z * .5) > .05 else 'tuff2' if n3(c.x * .8, c.y, c.z * .8 + 5) > .22 else 'asche')
    [brocken(w, 7428 + i, *(R.uniform(.5, 1.5) for _ in range(3)), (C(a) * r, .9 - r * .04, S(a) * r), 3, 9, **BAS) for i, (a, r) in enumerate((R.uniform(0, 6.28), R.uniform(8, 15)) for _ in range(16))]; return w


# ---------------------------------------------------------------- Erzaehlorte auf leerem Land (2NS, 31.12.2026)
def zunge(w, x0, x1, b0, b1, h, seed, risse=.05, nx=90, nz=64, tief=2.8):
    """Erstarrte Schmelze, laeuft von x0 nach x1 breiter werdend aus: Stricke quer zum Fluss, dunkle Kruste, in den Rissen glueht es noch."""
    bm = bmesh.new(); g = []
    for i in range(nx + 1):
        u = i / nx; row = []; b = (b0 + (b1 - b0) * u ** .8) * (1 - max(0, u - .82) ** 1.4 * 9) + .5 * n3(u * 5, seed); kopf = min(1, (1 - u) * 7) ** .5
        for j in range(nz + 1):
            v = j / nz * 2 - 1; e = max(0, 1 - abs(v) ** 3.2) * kopf; z = v * max(.4, b) + .7 * n3(u * 3, 3.1, seed) * u; x = x0 + (x1 - x0) * u - (x1 - x0) * .1 * v * v * u; r = abs(S((x - .16 * z * z / max(1, b) + .8 * n3(x * .3, z * .3, seed)) * 2.6)); y = h * e ** .7 * (1 - .35 * u) * (1 + .22 * n3(x * .4, z * .4, seed + 4)) + .16 * r * e - .25 * (e < .02)
            row.append(bm.verts.new((x, -tief if j in (0, nz) or i == nx else y, z)))
        g.append(row)
    for a, b in zip(g, g[1:]):
        for j in range(nz): bm.faces.new((a[j], b[j], b[j + 1], a[j + 1]))
    def stoff(c, n): u = (c.x - x0) / (x1 - x0); k = abs(n3(c.x * .42, c.z * .42, seed + 9)); return 'schmelze' if k < risse * (1.15 - u) and c.y > .15 else 'glutrot' if k < risse * 2.1 * (1.1 - u) and c.y > .1 else 'basalt2' if n3(c.x * .8, c.z * .8, seed) > .15 else 'basalt'
    return farbe(w.add(bm, 'basalt', 0), stoff, .12)


def podest(w, rx, rz, tief, seed, stoffe, decke, x=0., z=0., n=128):
    """Felssockel mit ebener Decke auf y = 0: traegt einen Ort dort, wo das Land unter der Bahn liegt. Baenke, Rinnen, unten breiter."""
    bm = bmesh.new(); g = []; m = 20; umriss = lambda a: 1 + .13 * n3(C(a) * 1.6, S(a) * 1.6, seed) + .06 * n3(C(a) * 5, S(a) * 5, seed)
    for j in range(m + 7):
        row = []
        for i in range(n):
            a = i / n * 2 * PI; q = umriss(a)
            if j <= m: t = j / m; y = -tief * (1 - t); r = q * (1.3 - .3 * t ** 1.5) + .05 * (abs(S(y * 1.3 + 2 * n3(C(a), S(a), seed))) - .5) + .06 * n3(C(a) * 7, y * .35, S(a) * 7 + seed); y += .25 * n3(a * 3, y, seed) * (t < 1)
            else: t = (j - m) / 7; r = q * (1 - t); y = .12 * n3(C(a) * r * 5, S(a) * r * 5, seed) * (1 if t else 0)
            row.append(bm.verts.new((x + C(a) * rx * r, y, z + S(a) * rz * r)))
        g.append(row)
    for a, b in zip(g, g[1:]):
        for i in range(n): bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
    bm.faces.new(g[0]); bm.faces.new(g[-1]); return farbe(w.add(bm, stoffe[0], 0), lambda c, k: decke if k.y > .8 and c.y > -.8 else stoffe[1] if n3(c.x * .3, c.y * .5, c.z * .3 + seed) > .1 else stoffe[0], .4)


def loseasche(w, x, z, lx, lz, h, seed=1): return haufen(w, x, z, lx, lz, h, 'asche', seed, 34, 3, .35, .16)


def fehlguss():
    """Fehlguss: ein Traeger brach, der Tiegel kippte und goss seine Ladung ins Freie. Die Maschinen haben den Platz danach einfach ausgelassen."""
    w = Work(7461); R = w.r; podest(w, 15.5, 14.5, 9, 7461, ('basalt', 'basalt2'), 'basalt2', 1); zunge(w, -1.5, 14.5, 3.2, 8.4, 1.7, 7461, .032, 130, 96); zunge(w, -2, 9.5, 2.6, 5.4, 2.3, 7462, .045, 90, 72)
    ziegel(w, 4.4, 15, 4.4, -7.4, -3, -8.2, 'kachel', .9); ziegel(w, 4.9, 1.4, 4.9, -7.4, 11.2, -8.2, 'kobalt', .97, stufen=1); ziegel(w, 4.4, 6.4, 4.4, -7.4, -3, 8.4, 'kachel', .96, skip=.06)
    for i in range(9): a = R.uniform(0, 6.28); w.box(R.uniform(.5, 1.7), R.uniform(.5, 1.6), R.uniform(.5, 1.5), -7.4 + C(a) * 1.4, 3.5 + R.uniform(-.2, .9), 8.4 + S(a) * 1.4, R.choice(('kachel', 'kachel2', 'russkachel')), .1, R.uniform(-.6, .6), R.uniform(0, 3), R.uniform(-.6, .6))
    # der Traeger, am kurzen Pfeiler gebrochen
    P = [V((-7.2, 13.2, -10.8)), V((-7.2, 13.3, -7)), V((-6.6, 11.6, -2)), V((-5.8, 8.4, 3)), V((-5.0, 4.4, 7.4)), V((-4.4, 1.4, 10.4))]; w.loft(quer(P, lambda t: .9, lambda t: 1.15, 14, 7, X), 'guss', 1, .05, tints=('guss', 'guss', 'zunder'), gap=.1, deep=.06)
    for a, b in zip(P, P[1:]): c = (a + b) / 2; w.box(2.1, .5, .5, c.x, c.y + 1.2, c.z, 'zunder', .06, rx=math.atan2(a.y - b.y, b.z - a.z))
    # Tiegel auf der Seite
    w.at(-1.8, 4.3, .4, .12, -.1, -1.32); tiegel(w, 0, 0, 0, 5.4, 'guss', False); farbe(put(w, w.lathe([(4.86 * q / 40, .9 + 1.0 * (q / 40) ** 4 + .16 * n3(q * .3, 1, 5)) for q in range(41)], 'basalt', 128, mod=lambda a, i: 1 + .02 * S(5 * a + i * .2)), (0, 0, 0)), lambda c, n: (lambda k, r: 'schmelze' if k < .028 * (1.25 - r / 5) else 'glutrot' if k < .06 * (1.2 - r / 5) else 'basalt2' if n3(c.x * .9, c.z * .9, 3) > .1 else 'basalt')(abs(n3(c.x * .46, c.z * .46, 21)), math.hypot(c.x, c.z)), .16)
    for a in (k / 10 * 2 * PI for k in range(10)): w.beam((C(a) * 5.35, -2.2, S(a) * 5.35), (C(a) * 5.6, 2.9, S(a) * 5.6), .32, .5, 'zunder', .05)
    w.pop(); p = V((-1.6, 4.6, 6.4)); put(w, w.lathe([(0, -.9), (1.5, -.9), (1.7, -.5), (1.7, .5), (1.5, .9), (0, .9)], 'zunder', 28), p, hin(Z)); w.loft(quer([p + V((0, 0, .5)), p + V((-1.4, 2.0, .7)), p + V((-3.0, 3.0, .4)), V((-5.6, 7.2, 4.4))], lambda t: .55, lambda t: .8, 12, 5), 'guss', 0, .05)
    for a, b, s in (((-6.8, 12.2, -5), (-2.4, 9.0, -3.6), 1.4), ((-6.0, 9.6, 1.2), (-.6, 8.6, 2.0), 1.0)):  # Ketten
        a, b = V(a), V(b); K = [a.lerp(b, t) - V((0, s * 4 * t * (1 - t), 0)) for t in (i / 15 for i in range(16))]
        for i, (u, v) in enumerate(zip(K, K[1:])): c = (u + v) / 2; d = (v - u).normalized(); s1 = d.cross(Y).normalized() if i % 2 else d.cross(d.cross(Y)).normalized(); w.tube([c + d * C(q) * .34 + s1 * S(q) * .17 for q in (k / 12 * 2 * PI for k in range(13))], .06, 'guss', 6)
    # Schalungsringe und Scherben, halb eingegossen
    for x, z, a, b in ((6.8, 5.8, .5, .3), (4.4, -6.2, -.4, 1.2)): w.at(x, .5, z, a, b, .35); [w.box(3.4, .5, .8, 0, q * 1.3, 0, 'kachel', .08) for q in (-1, 1)]; [w.box(.5, 2.9, .8, q * 1.5, 0, 0, 'kachel2', .08) for q in (-1, 1)]; w.box(2.4, .3, .4, 0, .2, 0, 'kobalt', .05); w.pop()
    for i in range(22): a = R.uniform(-1.5, 1.5); d = R.uniform(3, 9.5); q = R.uniform(.35, 1.2); w.box(q * 1.3, q * .5, q, 2.6 + C(a) * d, .55 - .02 * d, S(a) * d * 1.15, R.choice(('kachel', 'kachel', 'kachel2', 'kobalt', 'russkachel')), .06, R.uniform(-.8, .8), R.uniform(0, 3), R.uniform(-.8, .8))
    for i in range(7): brocken(w, 7470 + i, R.uniform(.7, 1.8), R.uniform(.6, 1.2), R.uniform(.7, 1.6), (R.uniform(-9, 8), .1, (-1 if i % 2 else 1) * R.uniform(9, 12.5)), 3, 9, **BAS)
    return w


def ringstapel():
    """Ringstapel: fertige Ringe, vor Jahren zum Abholen gestapelt. Der oberste ist gerutscht und lehnt daran. Der Greifer kam noch, dann knickte sein Mast."""
    w = Work(7463); R = w.r; podest(w, 14.6, 14.6, 9, 7463, ('basalt', 'basalt2'), 'basalt2', -1.6); prof = [(5.5, -1.3), (8.5, -1.3), (8.5, -.78), (7.55, -.7), (7.55, .7), (8.5, .78), (8.5, 1.3), (5.5, 1.3), (5.5, 1.05), (5.2, 1.0), (5.2, -1.0), (5.5, -1.05), (5.5, -1.3)]
    def ring(naht, seed):
        w.lathe(prof, 'guss', 120, bevel=.05, mats=('guss', 'zunder', 'guss', 'russkachel', 'guss', 'zunder', 'guss', 'guss', 'kachel2', 'kachel', 'kachel2', 'guss')); a = naht
        for k in range(20): b = naht + (k + .5) * PI / 10; m = Matrix.Rotation(-b, 4, 'Y'); put(w, w.box(1.0, 1.44, .2, 0, 0, 0, 'guss', .03), (C(b) * 7.95, 0, S(b) * 7.95), m); [put(w, w.lathe([(0, -.1), (.17, -.1), (.17, .1), (0, .1)], 'zunder', 8), (C(b + .157) * 8.12, y, S(b + .157) * 8.12)) for y in (-1.34, 1.34)]
        [put(w, w.box(3.3, 2.66, .3, 0, 0, 0, 'glutrot' if seed == 1 else 'russkachel', .04), (C(a) * 6.86, 0, S(a) * 6.86), Matrix.Rotation(-a, 4, 'Y'))]
        for k in range(9): b = naht + .5 + k * .64; put(w, w.box(1.5, .1, .7, 0, 0, 0, 'kobalt' if k % 4 == 1 else 'kachel2', .03), (C(b) * 6.6, 1.32, S(b) * 6.6), Matrix.Rotation(-b, 4, 'Y'))
    for i, (x, z, t, u) in enumerate(((-3, 0, .02, 0), (-2.7, .35, -.015, .012), (-3.2, -.4, .03, -.02), (-2.5, .5, -.02, -.05))): w.at(x, .75 + i * 2.95, z, t, i * .9, u); ring(.4 + i, i); w.pop(); [w.box(1.3, .5, 1.3, x + C(a) * 6.8, 2.22 + i * 2.95, z + S(a) * 6.8, 'kachel', .1, ry=-a) for a in (.6, 2.2, 3.8, 5.3) if i < 3]
    w.at(7.2, 7.3, .8, .06, .06, -1.13); ring(1.9, 1); w.pop()
    # Mast mit geknicktem Arm und Greifer
    ziegel(w, 4.2, 22, 4.2, -11.8, -3, -9.6, 'kachel', .82, stufen=11); ziegel(w, 5.0, 1.6, 5.0, -11.8, 5.6, -9.6, 'kobalt', .97, stufen=1); put(w, w.lathe([(0, -1.5), (1.9, -1.5), (2.1, -1), (2.1, 1), (1.9, 1.5), (0, 1.5)], 'guss', 30), (-11.4, 19.4, -9.4), hin((.7, 0, -.7)))
    P = [V((-11.4, 19.4, -9.4)), V((-8, 21.4, -6.6)), V((-4.4, 21.9, -3.8)), V((-1.6, 20.6, -1.8)), V((.6, 18.4, -.6))]; w.loft(quer(P, lambda t: .95 - .3 * t, lambda t: 1.2 - .4 * t, 14, 7), 'guss', 1, .05, tints=('guss', 'guss', 'zunder'), gap=.1, deep=.06); [w.beam(P[0] + V((0, 2.4, 0)), p + V((0, 1, 0)), .16, .16, 'zunder', .02) for p in P[1:4]]; w.beam(P[0], P[0] + V((0, 2.8, 0)), .5, .5, 'guss', .05); w.tube([P[4], P[4] + V((.2, -1.6, .1)), P[4] + V((.6, -2.9, .2))], .2, 'zunder', 8)
    k = P[4] + V((.7, -3.6, .3)); put(w, w.lathe([(0, -.8), (1.2, -.7), (1.5, -.1), (1.2, .7), (.5, 1.0), (0, 1.0)], 'guss', 28), k)
    for a in (.3, 2.4, 4.5): u = V((C(a), 0, S(a))); w.loft(quer(bogen(k + u * 1.0, k + u * 3.4 + V((0, .7, 0)), k + u * 3.6 - V((0, 2.6, 0)), k + u * 1.7 - V((0, 4.0, 0)), 14), lambda t: .42 - .2 * t, lambda t: .5 - .22 * t, 10, 5, V((-S(a), 0, C(a)))), 'zunder', 1, .03, tints=('zunder', 'zunder', 'guss'), gap=.05, deep=.03); w.beam(k + u * .8 + V((0, .7, 0)), k + u * 2.5 + V((0, .1, 0)), .16, .16, 'kachel2', .02)
    # Schienen, abgeplatzte Kacheln, Asche
    for q in (-1.6, 1.6): w.loft(quer([V((-11.8 + q, .1, z)) for z in (-13, -6, 0, 6, 13)], lambda t: .3, lambda t: .3, 8, 6), 'guss', 0, .03)
    for i in range(20): a = R.uniform(-1.6, 1.6); d = R.uniform(9, 12.8); q = R.uniform(.35, 1.1); w.box(q * 1.3, q * .45, q, -2 + C(a) * d, .2, S(a) * d, R.choice(('kachel', 'kachel', 'kachel2', 'kobalt')), .06, R.uniform(-.6, .6), R.uniform(0, 3), R.uniform(-.6, .6))
    loseasche(w, -3, -9, 8, 6, 1.4, 14); loseasche(w, 1, 10, 9, 5.5, 1.1, 17); loseasche(w, 6.4, 2.6, 5, 7, .8, 19); [brocken(w, 7490 + i, R.uniform(.7, 1.7), R.uniform(.6, 1.1), R.uniform(.7, 1.5), (R.uniform(-6, 8), .1, (-1 if i % 2 else 1) * R.uniform(11, 13.6)), 3, 9, **BAS) for i in range(6)]
    return w


def leiter(w, a, b, breit=.9, m='laden', n=0):
    """Leiter von a nach b."""
    a, b = V(a), V(b); d = b - a; q = d.cross(Y).normalized() * breit / 2; [w.beam(a + q * s, b + q * s, .13, .13, m, .02) for s in (-1, 1)]; k = n or max(3, round(d.length / .55)); [w.beam(a.lerp(b, (i + .5) / k) - q, a.lerp(b, (i + .5) / k) + q, .09, .09, m, .01) for i in range(k)]


def ascheschacht():
    """Ascheschacht: die Pegelwaerter graben ein altes Haus frei. Drei Stockwerke tief war es verschwunden. Am Pegelstab sieht man, wie hoch die Asche stand, als die Grosseltern hier wohnten."""
    from oovo import ringwall
    w = Work(7467); R = w.r; podest(w, 17.4, 18.6, 9, 7467, ('tuff2', 'asche2'), 'asche', -1.5); ringwall(w, 12, 13.5, 3.0, .5, 7467, 'asche', 'asche', -1.5, 0, 200, 3.4, .12)
    stock(w, -4, 9.6, 11, 5.8, -3.6, 0, .06, 811, False, 0); stock(w, 1.8, 8.8, 10.2, 4.9, -3.6, 0, .03, 812, True, 1.8); stock(w, 6.7, 8.0, 9.2, 4.4, -3.7, .1, .07, 813, False, 1.4); dach(w, 11.1, 8.0, 9.2, 5.4, -3.7, .1, .07); loseasche(w, -8, 0, 5, 7, 3.4, 23)
    for z, h in ((-2.4, 1.2), (2.8, 2.2)): w.at(.9, 1.8, z); [w.box(.2, h, .9, 0, h / 2, 0, 'laden', .03)]; w.pop()
    # Pegelstab: heller und roter Ring je Meter, oben die Marke
    x, z = 6.4, -8.2; w.tube([(x, -3, z), (x, 17.6, z)], .26, 'tuffhell', 14)
    for i in range(17): put(w, w.lathe([(.27, -.22), (.36, -.2), (.36, .2), (.27, .22)], 'tuffrot' if i % 2 else 'laden', 16), (x, 1.0 + i, z)); w.box(.9 if i % 5 == 0 else .5, .1, .12, x + (.6 if i % 5 == 0 else .42), 1.0 + i, z, 'dachblech', .01)
    for y, m in ((13.2, 'filter'), (8.8, 'filter2'), (5.2, 'filter')): haut(w, lambda u, v: (x + .3 + 2.1 * u, y + .7 * v - .5 * u * u, z + .3 * S(u * 6 + y) * u), 14, 5, m, .04)
    put(w, w.lathe([(0, .5), (.3, .36), (.36, 0), (.2, -.3), (0, -.3)], 'fenster', 14), (x, 18.0, z)); [w.rope((x, 16.4, z), (x + C(a) * 7, .4, z + S(a) * 7), .2, .04, 'filter2', 7) for a in (.6, 2.6, 4.6)]
    # Aufzug auf dem Wall
    for q in (-1, 1): w.beam((4.4, -1, 9.0 + q * 2.2), (3.2, 9.4, 9.0 + q * .5), .34, .34, 'laden', .04); w.beam((-.2, 0, 9.0 + q * 2.0), (2.9, 9.2, 9.0 + q * .4), .28, .28, 'laden', .04); w.beam((3.95, 3, 9 + q * 1.55), (1.0, 3.4, 9 + q * 1.3), .16, .16, 'laden', .02)
    w.beam((4.2, 9.7, 9), (-2.6, 9.3, 7.2), .4, .4, 'laden', .05); put(w, w.lathe([(.2, -.14), (.62, -.14), (.5, 0), (.62, .14), (.2, .14)], 'dachblech', 24), (-2.2, 8.8, 7.3), hin((.25, 0, 1))); w.tube([(-2.2, 8.2, 7.3), (-2.2, 4.6, 7.3)], .05, 'filter2', 6); w.tube([(-2.0, 9.3, 7.4), (2.4, 9.4, 8.8), (4.6, 2.2, 9)], .05, 'filter2', 6)
    put(w, w.lathe([(0, 0), (.9, 0), (1.15, .3), (1.25, 1.3), (1.3, 1.36), (1.12, 1.36), (1.02, .4), (0, .34)], 'laden', 26, mod=lambda a, i: 1 + .025 * S(13 * a)), (-2.2, 2.9, 7.3)); put(w, w.lathe([(0, 1.5), (.7, 1.2), (1.05, .9)], 'asche', 20), (-2.2, 2.9, 7.3)); [w.tube([(-2.2 + C(a) * 1.18, 4.2, 7.3 + S(a) * 1.18), (-2.2, 4.8, 7.3)], .04, 'filter2', 5) for a in (.5, 2.6, 4.7)]; put(w, w.lathe([(0, -1), (.46, -1), (.5, 0), (.46, 1), (0, 1)], 'laden', 18), (4.7, 2.0, 9), hin(Z)); [w.beam((4.7, 2.0, 9 + q * 1.1), (5.3, 2.7, 9 + q * 1.1), .1, .1, 'dachblech', .01) for q in (-1, 1)]
    # Leitern, Bohlen, Siebe
    leiter(w, (3.8, 1.8, 2.6), (.7, 8.6, 2.0)); leiter(w, (8.6, .1, -2.6), (5.4, 3.6, -2.2)); [w.box(5.6, .14, .62, 2.6, 2.9 + .05 * i, -3.6 + i * .7, 'laden', .03, rz=-.05) for i in range(3)]
    for x, z, a in ((9.4, 5.0, .4), (9.0, 8.4, -.3)):
        w.at(x, .1, z, 0, a, 0); [w.beam((-1.2, 0, q * 1.1), (.9, 2.5, q * 1.1), .16, .16, 'laden', .02) for q in (-1, 1)]; [w.beam((-1.2 + 2.1 * t, 2.5 * t, -1.1), (-1.2 + 2.1 * t, 2.5 * t, 1.1), .05, .05, 'dachblech', 0) for t in (i / 15 for i in range(16))]; [w.beam((-1.1, .1, q * .22), (.8, 2.4, q * .22), .04, .04, 'dachblech', 0) for q in range(-4, 5)]; [w.beam((.9, 2.5, q * 1.1), (1.7, 0, q * 1.1), .12, .12, 'laden', .02) for q in (-1, 1)]; w.pop(); loseasche(w, x - 1.8, z, 2.6, 2.4, 1.1, int(z))
    for i in range(6): w.beam((8.2, .2, -5.2 + i * .34), (7.2, 2.3, -5.0 + i * .3), .07, .07, 'laden', .01); w.box(.5, .7, .08, 8.35, .05, -5.2 + i * .34, 'dachblech', .02, rz=.4)
    for x, z in ((4.6, 4.8), (5.6, -4.6)): w.tube([(x, 1.4, z), (x, 5.2, z)], .08, 'laden', 7); put(w, w.lathe([(0, .3), (.24, .22), (.28, -.1), (.16, -.26), (0, -.26)], 'fenster', 12), (x, 5.4, z))
    for i in range(8): a = R.uniform(-1.3, 1.3); q = R.uniform(.4, 1.2); brocken(w, 7500 + i, q * 1.2, q * .8, q, (C(a) * R.uniform(12, 14.4) - 1.5, .1, S(a) * 14.5), 3, 9, **TUF)
    return w


def aschepflug():
    """Aschepflug: ein Raeumschlitten unter Segel. Er hielt den Weg frei, bis der Haufen vor der Schar zu hoch wurde. Das Tuch ist zerrissen, die Asche hat ihn eingeholt."""
    w = Work(7469); R = w.r; podest(w, 13.4, 19, 9, 7469, ('tuff2', 'asche2'), 'asche', -.6); w.at(-1.2, 1.0, -1, -.05, .1, .07)
    # Schar: zwei gewoelbte Fluegel, vorn zusammengefuehrt (Fahrtrichtung +z)
    for q in (-1, 1): haut(w, lambda u, v: (q * 6.4 * u * (1 + .05 * v), -.9 + 4.2 * v, 12.4 - 7.4 * u + (1.5 * (v - .5) ** 2 * 4 - 1.5) * .8), 34, 16, 'dachblech', .3, 'zunder'); [w.beam((q * 6.3 * u, .6 + 1.6 * k, 11.0 - 7.4 * u), (q * 2.4, .9 + 1.2 * k, 5.0 - 2.2 * u), .28, .28, 'laden', .04) for u in (.35, .68, .97) for k in (0, 1)]; w.tube([(q * 6.45 * u, 3.4, 12.4 - 7.4 * u) for u in (i / 8 for i in range(9))], .16, 'laden', 8); w.loft(quer([V((q * 6.4 * u, -.75, 12.5 - 7.4 * u)) for u in (i / 8 for i in range(9))], lambda t: .3, lambda t: .18, 8, 4), 'zunder', 0, .03)
    w.beam((0, -.8, 12.4), (0, 4.0, 12.7), .5, .7, 'zunder', .08)
    # Kufen und Deck
    for q in (-1, 1): w.loft(quer(bogen((q * 3.2, 1.6, 9.6), (q * 3.2, -1.1, 9.4), (q * 3.2, -.6, 6), (q * 3.2, -.6, 3), 9) + [V((q * 3.2, -.6, z)) for z in (0, -4, -8, -11)], lambda t: .5, lambda t: .34, 10, 4), 'zunder', 0, .05); [w.beam((q * 3.2, -.4, z), (q * 2.7, 1.5, z), .3, .5, 'laden', .04) for z in (-9, -5, -1, 3, 6.6)]
    for i in range(19): w.box(6.2, .2, .86, R.uniform(-.06, .06), 1.62, -10.6 + i * .96, 'laden', .04, ry=R.uniform(-.015, .015))
    # Kajuete
    w.loft([[(a * k, 1.7 + h, -7.6 + b * k) for a, b in ngon(2.5, 2.7, 26, 5)] for h, k in ((0, 1), (.2, 1.03), (1.6, 1), (3.0, .96), (3.1, 1.03), (3.4, 1.0))], 'tuffhell', 1, .05, tints=('tuffhell', 'tuff', 'tuffrot'), gap=.08, deep=.05); w.at(0, 0, -7.6); laden(w, 3.5, .1, 1.3, 1.3, 2.46, True); dach(w, 5.1, 5.0, 5.4, 2.6); w.pop(); w.tube([(-1.2, 6.6, -9), (-1.2, 9.2, -9), (-1.5, 9.5, -9)], .22, 'dachblech', 10)
    # Mast, Rahe, zerrissenes Filtersegel
    w.tube([(0, .8, -1.2), (.1, 9, -1.3), (.35, 18.4, -1.8)], [.42, .34, .2], 'laden', 14); top = V((.3, 17.4, -1.7)); [w.rope(top, p, .15, .05, 'filter2', 7) for p in ((3.0, 1.7, -10), (-3.0, 1.7, -10), (3.0, 1.7, 6.4), (-3.0, 1.7, 6.4))]; put(w, w.lathe([(0, .4), (.26, .3), (.3, 0), (.18, -.24), (0, -.24)], 'fenster', 12), top + V((.1, 1.3, 0)))
    w.tube([(-5.8, 16.2, -1.0), (0, 16.4, -1.1), (6.4, 15.7, -1.2)], .19, 'laden', 9); w.tube([(-6.4, 4.9, -.6), (0, 4.6, -.8), (4.2, 5.4, -.8)], .19, 'laden', 9)
    def tuch(x0, x1, y0, m, seed, riss):
        def f(u, v): lo = y0 + riss * (.5 + .5 * n3(u * 7, seed)) * 6 + .5 * n3(u * 31, seed); y = 16.0 - (16.0 - lo) * v; x = x0 + (x1 - x0) * u; return (x + .25 * n3(u * 5, v * 4, seed), y, -.9 + 2.5 * S(PI * min(1, v * 1.02)) * (.55 + .45 * S(PI * u)) + .3 * n3(u * 6, v * 9, seed) + (1.6 * v * v * n3(u * 9, 1, seed) if riss else 0))
        haut(w, f, 34, 44, m, .05, 'filter2'); [w.tube([f(i / 14, v) for i in range(15)], .05, 'filter2', 5) for v in (.2, .42)]
    tuch(-5.6, -1.9, 5.2, 'filter', 3, 0); tuch(-1.8, 2.2, 5.0, 'filter', 7, .62); tuch(2.3, 6.1, 5.4, 'filter2', 12, 1.15); [w.rope((x, 16, -.9), (x + R.uniform(-.5, .5), R.uniform(4, 9), R.uniform(-1.5, 2.2)), .3, .035, 'filter2', 6) for x in (-1.9, 2.25, 3.4, 5.0, 6.0)]
    for x, z, s, m in ((1.8, .4, 1.1, 'laden'), (2.0, 2.0, .9, 'filter2'), (-1.9, 2.6, 1.2, 'laden'), (-2.0, -3.2, 1.0, 'dachblech'), (1.9, -4.0, .8, 'tuff')): w.box(s * 1.2, s, s, x, 1.75 + s / 2, z, m, .06, ry=R.uniform(-.4, .4)); w.box(s * 1.1, .12, s * .9, x, 1.8 + s, z, 'asche', .04)
    w.pop()
    # der Haufen vor der Schar, die eingeholte Seite, Schaufeln
    loseasche(w, -.4, 12.6, 9.2, 5.4, 3.4, 31); loseasche(w, -6.2, -3, 5.4, 11, 2.7, 37); loseasche(w, 5.0, 5.4, 4.6, 6, 1.5, 41); loseasche(w, 1.0, -11.8, 6.4, 3.4, 1.3, 43)
    for i, (x, z) in enumerate(((5.2, 1.2), (5.8, .2), (6.6, 8.6))): w.beam((x, .6, z), (x + .5, 3.1, z + .4), .08, .08, 'laden', .01); w.box(.5, .8, .08, x - .1, .5, z, 'dachblech', .02, rz=-.2)
    for i in range(9): q = R.uniform(.4, 1.3); brocken(w, 7520 + i, q * 1.2, q * .8, q, (R.uniform(4, 9), .05, R.uniform(-12, 14)), 3, 9, **TUF)
    return w


KIT = {f.__name__: f for f in (tiegeltor, giessturm, formkasten, schildkuppel, orgelwand, spratzkegel, basaltfaecher, stricklava, basaltstumpf, glutlampe, weiser_magma, kachelrippe, schmelzrinne, ringguss,
                               pegeltor, pegelturm, aschehaus, filterhaus, tuffwand, glasfluegel, fumarolen, bimsfeld, glasbruch, aschelaterne, weiser_ashfall, tuffrippe, arkade, bombenkrater,
                               fehlguss, ringstapel, ascheschacht, aschepflug)}

if __name__ == '__main__':  # (2SB: eigener Rang neben der Startanlage, nur beim eigenen Lauf: andere Welten laden diese Datei mit)
    import raenge
    KIT.update({f.__name__: f for f in raenge.teile('mustafar')})

if __name__ == '__main__': bauen(KIT)
