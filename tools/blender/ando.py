# Bauwerke fuer Ando Prime, in Blender modelliert (Remake 29.12.2026, Schritt 2LS). Alles eigene Entwuerfe.
#
#   blender -b -P tools/blender/ando.py -- src/assets/kits/ando.json [--only glutkamm,schmelzturm] [--bild /ordner]
#
# Frostspalt-Ring: ein Schmelzwerk-Revier. Leute holen Waerme aus der Tiefe und schmelzen damit Wege ins Eis (glutkamm, schmelzturm, kluftnest, eisfraese).
# Heulerschlucht: Windwerke. Alles faengt den Wind oder klingt darin (heulhorn, segelfuss, segelrad, gleiter, winde).
# Werkzeuge, Format und Zwischenstand wie in tatooine.py. Danach immer: node tools/blender/pack.mjs src/assets/kits/ando.json und npm run build.
import base64, json, math, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import tatooine as T
from tatooine import Euler, Matrix, PI, V, Work, ngon

# Neue Stoffe nur hinten anfuegen: Schiefer, Raureif, Hornkeramik, Eis, Segeltuch
T.MATS += [('schiefer', 0x3f444c, .88, 2, 0), ('schiefer2', 0x5a606a, .88, 2, 0), ('reif', 0xe2e9ef, .82, 6, 0), ('horn', 0xd2c8b3, .5, 0, 0), ('horn2', 0xa1967f, .62, 0, 0), ('eis', 0xa6cbdb, .2, 0, 0), ('segel', 0x2f6f7c, .8, 3, 0), ('segel2', 0xd9d2c0, .84, 3, 0)]
T.MI.update({m[0]: i for i, m in enumerate(T.MATS)})
UPX = Euler((PI / 2, 0, 0)).to_matrix().to_4x4()
SIDE = Euler((0, 0, PI / 2)).to_matrix().to_4x4()


def put(w, o, p, turn=None): o.matrix_world = w.m[-1] @ Matrix.Translation(V(p)) @ (turn or Matrix()); return o


def zapfen(w, a, b, n, lo, hi, r=.13):
    """Eiszapfen an der Unterkante von a nach b, dicht und duenn gemischt."""
    a, b = V(a), V(b)
    for _ in range(n):
        h = w.r.uniform(lo, hi) * (1 if w.r.random() < .7 else .45); q = r * (.6 + h / hi); p = a.lerp(b, w.r.random())
        put(w, w.lathe([(q, .12), (q * .92, -.1 * h), (q * .5, -.55 * h), (q * .16, -.9 * h), (0, -h)], 'eis', 7), p)


def nieten(w, a, b, n, r=.08, turn=UPX, mat='steel'):
    a, b = V(a), V(b)
    for i in range(n): put(w, w.lathe([(r, 0), (r, r * .5), (r * .6, r * .95), (0, r * 1.1)], mat, 7), a.lerp(b, i / max(1, n - 1)), turn)


def flansch(w, p, r, turn, mat='brass'):
    put(w, w.lathe([(r, -.14), (r * 1.45, -.14), (r * 1.45, .14), (r, .14)], mat, 18), p, turn)


def bogen(p0, p1, p2, p3, n):
    p0, p1, p2, p3 = V(p0), V(p1), V(p2), V(p3); return [p0 * (1 - t) ** 3 + p1 * 3 * t * (1 - t) ** 2 + p2 * 3 * t * t * (1 - t) + p3 * t ** 3 for t in (i / n for i in range(n + 1))]


def quer(pts, wide, deep, n=14, power=3.0, up=V((0, 0, 1))):
    """Querschnitte laengs einer Linie: `wide` in der Ebene der Linie, `deep` laengs z."""
    out = []
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); x = up.cross(t).normalized(); q = i / (len(pts) - 1); a, b = wide(q), deep(q); out.append([p + x * c + up * s for c, s in ngon(a, b, n, power, PI / n)])
    return out


def sockel(w, r, tief=11, stufen=3, mat='schiefer'):
    """Gestapelte Schieferbloecke, jede Lage etwas verdreht, Schnee auf den Absaetzen."""
    y = -tief; secs = [(y, r * 1.12), (-1.2, r * 1.06)]
    w.loft([[(x, yy, z) for x, z in ngon(q, q * .92, 9, 3.2, .2)] for yy, q in secs], mat, 0, .3)
    for k in range(stufen):
        q = r * (1 - .13 * k); y = -1.2 + k * 1.35; a = .2 + k * .19 + w.r.uniform(-.06, .06)
        w.loft([[(x, yy, z) for x, z in ngon(e * q, e * q * .92, 9, 3.2, a)] for yy, e in ((y, 1), (y + 1.1, .985), (y + 1.34, .93))], ('schiefer2', mat)[k % 2], 0, .1)
        w.loft([[(x, yy, z) for x, z in ngon(e * q * .96, e * q * .88, 16, 2.6, a)] for yy, e in ((y + 1.3, 1), (y + 1.52, .97), (y + 1.6, .86))], 'reif', 0, 0)
    return -1.2 + stufen * 1.35 + .1


def glutkamm():
    """Tor der Schmelzer, eine Haelfte: ein geneigter Mast, von dem ein Kamm aus Heizlamellen 30 m weit ueber die Bahn greift. Zwei stehen sich versetzt gegenueber."""
    w = Work(401); R = w.r; top = sockel(w, 6.6); mast = bogen((0, top - .6, 0), (-7.5, 11, 0), (-6.5, 27, 0), (6, 35, 0), 14); arm = bogen((6, 35, 0), (13, 39, 0), (24, 36.5, 0), (35, 29.5, 0), 16)
    w.loft(quer(mast, lambda q: 2.5 - 1.05 * q, lambda q: 3.1 - 1.3 * q, 12), 'schiefer', 1, .06, tints=('schiefer', 'schiefer', 'schiefer2'), gap=.13, deep=.12)
    w.loft(quer(arm, lambda q: 1.45 - 1.0 * q, lambda q: 1.8 - 1.2 * q, 12), 'iron', 1, .04, tints=('iron', 'iron', 'hull2'), gap=.09, deep=.07)
    for i in range(1, 14, 2):  # Klammern um den Mast
        p = mast[i]; d = (mast[i + 1] - mast[i - 1]).normalized(); q = i / 14; m = Matrix((V((0, 0, 1)).cross(d), d, V((0, 0, 1)))).transposed().to_4x4(); o = w.loft([[(x, y, z) for x, z in ngon((2.72 - 1.05 * q) * e, (3.32 - 1.3 * q) * e, 24, 3)] for y, e in ((-.3, 1), (-.24, 1.05), (.24, 1.05), (.3, 1))], 'kupfer', 0, 0); put(w, o, p, m)
    for i in range(33):  # Lamellen, zwei Reihen auf Luecke, die laengsten ueber der Fahrspur
        t = .06 + .92 * i / 32; k = t * 16; a = arm[int(min(15, k))].lerp(arm[min(16, int(k) + 1)], k - int(k)); z = (.85 - .5 * t) * (1 if i % 2 else -1); L = (4.2 + 5.6 * math.sin(PI * min(1, t * 1.12)) ** 1.3) * R.uniform(.9, 1.08); b = .62 - .18 * t; s = R.uniform(-.12, .12)
        w.slab([(-b, .3), (b, .3), (b * .95, -L * .3), (b * .55 + s, -L * .72), (s * 1.6, -L), (-b * .6 + s, -L * .66), (-b * .98, -L * .25)], .3, ('kupfer', 'kupfer', 'patina')[i % 3], .05, Matrix.Translation(a + V((0, -.9 + .5 * t, z))))
        for f in (-.19, .19): w.slab([(-b * .22, -L * .16), (b * .22, -L * .16), (b * .16 + s * .6, -L * .62), (-b * .2 + s * .6, -L * .6)], .05, 'warm', .01, Matrix.Translation(a + V((0, -.9 + .5 * t, z + f))))
        w.box(b * 2.3, .34, .6, a.x, a.y - .62 + .5 * t, a.z + z, 'iron', .05); nieten(w, a + V((-b * .8, -.6 + .5 * t, z + .32)), a + V((b * .8, -.6 + .5 * t, z + .32)), 3, .07)
    for z, r in ((1.9, .3), (2.55, .19), (-1.9, .3)):  # Heizrohre vom Sockel bis in den Kamm
        pts = [p + V((-1.5 + 1.0 * i / 14, 0, z * (1 - .35 * i / 14))) for i, p in enumerate(mast)] + [p + V((0, 1.35 - .9 * i / 16, z * .5 * (1 - .6 * i / 16))) for i, p in enumerate(arm[1:13])]; w.tube(pts, r, 'kupfer' if r > .2 else 'steel', 12)
        for i in range(2, len(pts) - 1, 4): d = (pts[i + 1] - pts[i - 1]).normalized(); flansch(w, pts[i], r, V((0, 1, 0)).rotation_difference(d).to_matrix().to_4x4())
    # Waerterstand am Mast, mit Licht
    w.at(-7.2, 15.5, 0); w.loft([[(x, y, z) for x, z in ngon(q, q * 1.15, 12, 2.8, PI / 12)] for y, q in ((-1.9, 1.2), (-1.2, 2.5), (1.9, 2.7), (2.5, 2.3))], 'schiefer2', 1, .05, tints=('schiefer2', 'hull2', 'schiefer'), gap=.1)
    for k in range(9): a = .5 + k * .62; w.box(.16, 1.5, .85, math.cos(a) * 2.66, .55, math.sin(a) * 3.0, 'warm', .02, ry=-a); w.box(.24, .16, 1.1, math.cos(a) * 2.75, 1.42, math.sin(a) * 3.1, 'iron', .03, ry=-a)
    w.lathe([(0, 3.9), (1.1, 3.6), (3.3, 2.5), (3.5, 2.3), (3.2, 2.3), (0, 2.6)], 'kupfer', 36, mod=lambda a, i: 1 + .025 * math.cos(a * 18)); w.lathe([(0, 4.15), (1.1, 3.86), (2.6, 3.06), (3.0, 2.72)], 'reif', 24); zapfen(w, (-3.2, 2.3, -1), (-2.4, 2.3, 2.6), 10, .5, 1.8); w.pop()
    for z in (-1, 1): w.rope(arm[13] + V((0, .6, z * .4)), (-15, .5, z * 7), 1.6, .09, 'steel', 18); w.rope(arm[7] + V((0, 1, z * .7)), (-13, .5, z * 6), .9, .09, 'steel', 14); w.box(2.2, 1.6, 2.2, -14.6, 0, z * 6.6, 'schiefer', .2, .1, .3 * z)
    for a, b, n in ((2, 6, 13), (6, 11, 13), (11, 15, 9)): zapfen(w, arm[a] + V((0, -1.2, 0)), arm[b] + V((0, -.7, 0)), n, .8, 3.2, .12)
    w.loft([[p + V((x, .1 + (1.3 - .9 * i / 16) + max(0, y) * .35, z)) for x, z in ((0, 0),) for y in (0,)] + [p + V((0, 1.15 - .8 * i / 16 + .34 * math.sin(PI * k / 7), (.95 - .6 * i / 16) * math.cos(PI * k / 7))) for k in range(8)] for i, p in enumerate(arm)], 'reif', 0, 0)
    put(w, w.lathe([(.28, 0), (.34, .12), (.34, .6), (.2, .8), (0, .86)], 'alarm', 16), arm[-1] + V((0, .3, 0))); w.junk(-5, 5, 5, 6.4, top - .2, 8, ('iron', 'schiefer2', 'kupfer'), 1.5); return w


def schmelzturm():
    """Schmelzturm, 42 m: drei Beine halten eine Trommel aus Waermetauschern ueber einem Schacht, aus dem es glueht."""
    w = Work(419); R = w.r
    for k in range(3):
        a = k * 2 * PI / 3 + .3; c, s = math.cos(a), math.sin(a); leg = bogen((c * 11.5, -7, s * 11.5), (c * 11, 6, s * 11), (c * 5.6, 9, s * 5.6), (c * 4.6, 18, s * 4.6), 9); u = V((-s, 0, c)); secs = []
        for i, p in enumerate(leg): q = i / 9; t = (leg[min(9, i + 1)] - leg[max(0, i - 1)]).normalized(); x = u.cross(t).normalized(); secs.append([p + x * e + u * f for e, f in ngon(1.5 - .6 * q, 1.2 - .4 * q, 10, 3.2, PI / 10)])
        w.loft(secs, 'schiefer', 1, .05, tints=('schiefer', 'schiefer2', 'iron'), gap=.11); w.at(c * 11.4, 0, s * 11.4, ry=-a); w.box(4.6, 1.3, 4.2, 0, -.1, 0, 'schiefer2', .22); w.box(4.1, .24, 3.7, 0, .66, 0, 'reif', .1)
        for e in (-1, 1): nieten(w, (e * 1.9, .62, -1.6), (e * 1.9, .62, 1.6), 4, .16, Matrix())
        w.pop(); w.tube([leg[2] + V((-c * 1.6, 0, -s * 1.6)), leg[5] + V((-c * 1.5, 0, -s * 1.5)), leg[8] + V((-c * 1.0, 0, -s * 1.0))], .26, 'kupfer', 12)
    w.lathe([(2.5, -9), (2.5, 2.2), (3.1, 2.4), (3.1, 3.2), (2.1, 3.4), (2.1, 15)], 'iron', 40, mod=lambda a, i: 1 + .02 * math.cos(a * 20)); w.lathe([(4.6, -.6), (4.6, .3), (3.3, .55), (3.1, .2)], 'warm', 44); w.lathe([(4.9, -.9), (5.4, -.9), (5.5, .5), (5.1, .75), (4.7, .55)], 'schiefer2', 44)
    prof = [(3.2, 14), (6.4, 15), (6.8, 15.4), (6.8, 16.6), (6.1, 17), (6.1, 19.6), (6.9, 20), (6.9, 21.2), (6.0, 21.6), (6.0, 28), (6.8, 28.4), (6.8, 29.6), (5.6, 30.2), (4.2, 33.6), (3.4, 34)]; w.lathe(prof, None, 56, mats=['iron', 'iron', 'schiefer', 'iron', 'kupfer', 'iron', 'schiefer', 'iron', 'dark', 'iron', 'schiefer', 'iron', 'schiefer2', 'iron'])
    for k in range(44): a = k / 44 * 2 * PI; w.box(1.35, 6.1, .13, math.cos(a) * 6.45, 24.8, math.sin(a) * 6.45, ('kupfer', 'kupfer', 'patina', 'kupfer')[k % 4], .02, ry=-a)
    for k in range(22): a = k / 22 * 2 * PI + .07; w.box(.12, 5.2, .16, math.cos(a) * 6.08, 24.8, math.sin(a) * 6.08, 'warm', 0, ry=-a)
    w.tube([(math.cos(t) * 6.75, 17.1 + t * .115, math.sin(t) * 6.75) for t in (i / 24 * 2 * PI for i in range(85))], .2, 'kupfer', 9)
    for y, n in ((16, 26), (20.6, 26), (29, 26)):
        for k in range(n): a = k / n * 2 * PI; put(w, w.lathe([(.13, 0), (.13, .09), (0, .15)], 'steel', 7), (math.cos(a) * 6.86, y, math.sin(a) * 6.86), Euler((0, -a, -PI / 2), 'YXZ').to_matrix().to_4x4())
    # Laufsteg mit Gelaender, Leiter, Schornsteine
    w.lathe([(6.6, 13.7), (9, 13.7), (9.1, 13.8), (9, 13.95), (6.6, 13.95)], 'iron', 48)
    for k in range(24): a = k / 24 * 2 * PI; w.beam((math.cos(a) * 8.85, 13.9, math.sin(a) * 8.85), (math.cos(a) * 8.85, 15.1, math.sin(a) * 8.85), .08, .08, 'steel', .01)
    for y in (14.5, 15.1): w.tube([(math.cos(i / 48 * 2 * PI) * 8.85, y, math.sin(i / 48 * 2 * PI) * 8.85) for i in range(49)], .05, 'steel', 6)
    for e in (-.34, .34): w.beam((7.6, -1, 1.5 + e), (7.6, 13.8, 1.5 + e), .1, .1, 'steel', .01)
    for i in range(24): w.beam((7.6, .2 + i * .57, 1.16), (7.6, .2 + i * .57, 1.84), .06, .06, 'steel', 0)
    for x, z, h, l in ((1.5, .6, 42, 2.6), (-1.4, 1.2, 38.5, -1.7), (-.2, -1.7, 40, .8)): w.tube([(x, 32.5, z), (x * 1.1, h - 4, z * 1.1), (x * 1.2 + l * .25, h - 1.2, z * 1.2), (x * 1.2 + l, h, z * 1.2)], [.72, .72, .78, .95], 'iron', 16); [put(w, w.lathe([(.76, -.2), (.95, -.2), (.95, .2), (.76, .2)], 'kupfer', 18), (x * 1.05, 34.6 + j * 1.9, z * 1.05)) for j in range(2)]
    w.lathe([(3.3, 34.1), (2.6, 34.5), (0, 34.8)], 'reif', 30); w.lathe([(6.9, 29.65), (6.2, 30.05), (5.7, 30.2)], 'reif', 48); w.lathe([(9.0, 13.98), (8.2, 14.12), (6.9, 14.05)], 'reif', 48, .3, 2.6)
    for k in range(3): a = k * 2.1 + .4; zapfen(w, (math.cos(a) * 9, 13.7, math.sin(a) * 9), (math.cos(a + .9) * 9, 13.7, math.sin(a + .9) * 9), 12, .6, 2.6)
    w.at(9.6, 0, -4.5, ry=.4); w.box(4.2, 2.6, 3.2, 0, 1.1, 0, 'hull2', .12); w.junk(-1.8, 1.8, -1.3, 1.3, 2.4, 7, ('iron', 'kupfer', 'schiefer2'), 1.1); w.pop(); return w


def zelle(w, L, r, seed, dach='schiefer2'):
    """Wohnzelle: liegende Tonne aus Schieferplatten und Kupferreifen, runde Fensterwand vorn."""
    n = 22; w.loft([[(x, y, z) for x, y in ngon(r * e, r * e, n, 2.5, PI / n)] for z, e in ((-L / 2, .9), (-L / 2 + .3, 1), (-L / 6, 1.02), (L / 6, 1.02), (L / 2 - .3, 1), (L / 2, .9))], 'schiefer', 1, .04, tints=('schiefer', 'schiefer2', 'hull2'), gap=.09, deep=.07)
    for z in (-L / 2 + .5, -L / 6, L / 6, L / 2 - .5): w.loft([[(x, y, z + q) for x, y in ngon(r * e, r * e, 32, 2.5)] for q, e in ((-.16, 1.02), (-.12, 1.07), (.12, 1.07), (.16, 1.02))], 'kupfer', 0, 0)
    for s in (-1, 1):
        for k in range(8): a = k / 8 * 2 * PI + .2; w.box(.52, .75, .12, math.cos(a) * r * .52, math.sin(a) * r * .52, s * (L / 2 + .02), 'warm', .03, rz=a - PI / 2)
        w.lathe([(r * .86, 0), (r * .86, .2), (r * .76, .28), (r * .72, .06)], 'iron', 32).matrix_world = w.m[-1] @ Matrix.Translation((0, 0, s * L / 2)) @ Euler((s * PI / 2, 0, 0)).to_matrix().to_4x4()
        w.lathe([(0, .3), (.36, .26), (.42, .05)], 'brass', 16).matrix_world = w.m[-1] @ Matrix.Translation((0, 0, s * L / 2)) @ Euler((s * PI / 2, 0, 0)).to_matrix().to_4x4()
    for k in range(3): z = -L / 3 + k * L / 3; w.box(.1, .85, .7, r * 1.0, .1, z, 'warm', .02); w.box(.22, .14, .95, r * 1.05, .66, z, 'iron', .02)
    for s, m in ((-1, dach), (1, dach)): w.slab([(0, 0), (r * 1.45, -r * .5), (r * 1.5, -r * .36), (0, r * .16)], L * 1.06, m, .05, Matrix.Translation((0, r * 1.06, 0)) @ Matrix.Diagonal((s, 1, 1, 1))); w.slab([(0, 0), (r * 1.32, -r * .44), (r * 1.2, -r * .26), (0, r * .17)], L * .98, 'reif', .06, Matrix.Translation((0, r * 1.14, 0)) @ Matrix.Diagonal((s, 1, 1, 1))); zapfen(w, (s * r * 1.46, r * .56, -L / 2), (s * r * 1.46, r * .56, L / 2), 12, .4, 1.7, .09)


def kluftnest():
    """Kluftnest: vier Wohnzellen haengen an Eisenrippen vor der Wand (Wand bei x = 0, Bahn bei +x), Stege, Leitern und Heizrohre dazwischen."""
    w = Work(433); R = w.r
    for z in (-10, -3.4, 3.2, 9.8):  # Rippen aus der Wand
        rib = bogen((-5, -6, z), (2.4, 2, z), (2.8, 15, z), (-4, 27 + R.uniform(-3, 2), z), 14); w.loft(quer(rib, lambda q: .75 - .3 * q, lambda q: .55 - .2 * q, 8, 4), 'iron', 1, .03, tints=('iron', 'iron', 'hull2'), gap=.07, deep=.05)
        for i in (3, 6, 9, 12): put(w, w.lathe([(.55, -.5), (.62, -.4), (.62, .4), (.55, .5)], 'kupfer', 14), rib[i], UPX)
    for x, y, z, L, r, a in ((5.2, 5.2, -5.6, 8.4, 2.9, .06), (4.4, 12.2, 4.4, 9.2, 3.0, -.05), (4.0, 19.0, -5.2, 7.2, 2.5, .08), (6.4, 3.6, 6.8, 6.4, 2.3, .16)):
        w.at(x, y, z, ry=a); zelle(w, L, r, int(z)); w.pop()
        for s in (-.34, .34): w.beam((-1, y - r - 2.2, z + s * L), (x + r * .7, y - r * .72, z + s * L), .42, .5, 'iron', .05); w.beam((-1, y - r * .4, z + s * L), (x + r * .4, y - r * .85, z + s * L), .34, .4, 'iron', .05)
    for y, z0, z1, x in ((1.0, -11, 11, 6.6), (8.6, -9.5, 9.5, 5.4), (15.6, -9, 3, 4.8)):  # Laufstege
        w.box(3.0, .18, z1 - z0, x - .4, y, (z0 + z1) / 2, 'iron', .04); n = int((z1 - z0) / 1.6)
        for i in range(n + 1): z = z0 + i * (z1 - z0) / n; w.beam((x + 1.0, y, z), (x + 1.0, y + 1.15, z), .07, .07, 'steel', 0)
        for h in (.6, 1.15): w.beam((x + 1.0, y + h, z0), (x + 1.0, y + h, z1), .07, .07, 'steel', 0)
        w.box(1.6, .12, (z1 - z0) * .7, x - .9, y + .14, (z0 + z1) / 2 + .8, 'reif', .05); zapfen(w, (x + 1.05, y - .1, z0), (x + 1.05, y - .1, z1), 26, .3, 1.5, .08)
    for y0, y1, z, x in ((1, 8.6, 10.2, 6.2), (8.6, 15.6, -8.2, 5.0)):
        for e in (-.3, .3): w.beam((x, y0, z + e), (x - .5, y1 + 1, z + e), .08, .08, 'steel', 0)
        for i in range(int((y1 - y0) / .5)): w.beam((x - .035 * i, y0 + .3 + i * .5, z - .3), (x - .035 * i, y0 + .3 + i * .5, z + .3), .05, .05, 'steel', 0)
    for z, r in ((-1.0, .42), (-1.9, .26), (.6, .2)): w.tube([(-3, -4, z), (2.2, 1, z), (2.4, 9, z - .3), (2.2, 17, z), (-.5, 23, z), (-4, 24, z)], r, 'kupfer' if r > .22 else 'steel', 12)
    for x, z, h in ((6.4, -9.2, 5), (6.9, .4, 4), (6.2, 9.4, 5.4)): w.beam((x, -6, z), (x, h - 3.6, z), .55, .55, 'schiefer2', .08); w.box(1.9, .8, 1.9, x, -.2, z, 'schiefer', .14)
    for k in range(5): z = -8 + k * 3.8; w.box(.05, 1.5, .8, 6.55, 7.6, z, ('segel', 'segel2', 'cloth')[k % 3], .01, rz=R.uniform(-.08, .08))
    w.tube([(1, 25.5, 2), (1.2, 31, 2)], .12, 'steel', 8); w.lathe([(.16, 31), (.22, 31.1), (.22, 31.5), (0, 31.7)], 'alarm', 12).matrix_world = Matrix.Translation((1.2, 0, 2)); w.junk(5, 7, -10, 10, 1.1, 12, ('iron', 'kupfer', 'hull2', 'schiefer2'), 1.0); return w


def eisfraese():
    """Eisfraese, festgefahren: ein gezahntes Rad von 19 m, das sich quer in den Schnee gegraben hat, dahinter der Schlitten mit dem Fuehrerstand."""
    w = Work(449); R = w.r; w.at(0, 5.4, 0, rz=.16, ry=.12); D = Euler((0, 0, PI / 2)).to_matrix().to_4x4()
    put(w, w.lathe([(6.7, -1.1), (8.2, -1.25), (8.6, -1.0), (8.6, 1.0), (8.2, 1.25), (6.7, 1.1), (6.5, .8), (6.5, -.8), (6.7, -1.1)], 'iron', 72), (0, 0, 0), D); put(w, w.lathe([(0, -2.3), (1.3, -2.2), (1.9, -1.5), (1.9, 1.5), (1.3, 2.2), (0, 2.3)], 'schiefer2', 36), (0, 0, 0), D); put(w, w.lathe([(1.95, -.5), (2.2, -.42), (2.2, .42), (1.95, .5)], 'brass', 36), (0, 0, 0), D)
    for k in range(9): a = k / 9 * 2 * PI; b = a + .16; [w.beam((e, math.cos(a) * 1.7, math.sin(a) * 1.7), (e * 1.4, math.cos(b) * 6.7, math.sin(b) * 6.7), .34, .7, 'hull2', .05) for e in (-.55, .55)]; w.beam((-.6, math.cos((a + b) / 2) * 4.2, math.sin((a + b) / 2) * 4.2), (.6, math.cos((a + b) / 2) * 4.2, math.sin((a + b) / 2) * 4.2), .3, .3, 'iron', .04)
    for k in range(30):
        a = k / 30 * 2 * PI; m = Euler((a, 0, 0)).to_matrix().to_4x4(); h = 1.75 if R.random() > .12 else .7
        put(w, w.loft([[(x, y, z) for x, z in ((-.95, -.42), (.95, -.42), (.95, .5), (-.95, .5))] if y < .5 else [(x, y, z) for x, z in ((-.7, .1), (.7, .1), (.7, .42), (-.7, .42))] for y in (0, .4, h)], 'steel', 0, .05), m @ V((0, 8.5, 0)), m); put(w, w.box(1.2, .22, .5, mat='kupfer', bevel=.04), m @ V((0, 8.75, -.55)), m)
    w.pop(); w.at(8.8, 1.2, .8, rz=-.06, ry=.05)
    for s in (-1, 1): w.loft([[(x, y, z + s * 3.1) for y, z in ngon(q, .55, 10, 3)] for x, q in ((-6, .35), (-5, .6), (6.5, .62), (8.6, .4))], 'iron', 0, .06); w.beam((-5.5, .3, s * 3.1), (-8.8, 4.2, s * 1.9), .8, 1.0, 'hull2', .1); w.beam((-2, .3, s * 3.1), (-8.8, 4.2, s * 1.9), .5, .6, 'iron', .06)
    w.loft([[(x, y + 2.7, z) for y, z in ngon(a, b, 16, 3.4, PI / 16)] for x, a, b in ((-3.4, 1.2, 1.9), (-2.8, 1.8, 2.5), (4.6, 1.9, 2.6), (6.4, 1.5, 2.2), (7, 1, 1.6))], 'ochre', 1, .05, tints=('ochre', 'hull2', 'schiefer2'), gap=.1)
    w.loft([[(x, y, z) for x, z in ngon(q, q * .95, 12, 3, PI / 12, 3.4)] for y, q in ((4.3, 1.9), (6.4, 1.8), (6.9, 1.4))], 'schiefer2', 0, .08)
    for k in range(5): a = PI - .9 + k * .45; w.box(.1, 1.2, .72, 3.4 + math.cos(a) * 1.86, 5.6, math.sin(a) * 1.78, 'cool' if k % 2 else 'warm', .02, ry=-a)
    for z in (-.9, .1, .9): w.tube([(5.4, 4.2, z), (5.7, 6.4, z), (6.6, 7.4, z)], [.3, .3, .38], 'iron', 12)
    w.tube([(-3, 3.6, 1.2), (-5.4, 5.6, 1.6), (-8.4, 4.6, 1.2)], .24, 'rubber', 10); w.tube([(-3, 3.6, -1.2), (-5.2, 5.2, -1.7), (-8.4, 4.4, -1.2)], .24, 'rubber', 10); w.junk(-2.5, 1.4, -1.9, 1.9, 4.4, 10, ('iron', 'kupfer', 'steel'), 1.2); w.box(8.5, .4, 4.2, 1.6, 4.62, 0, 'reif', .18); zapfen(w, (-3, 1.4, 2.6), (6, 1.4, 2.6), 16, .3, 1.4, .09); w.pop()
    for i in range(26): a = R.uniform(0, 2 * PI); q = R.uniform(4, 11); s = R.uniform(.5, 2.1); w.box(s * R.uniform(.8, 1.5), s, s * R.uniform(.8, 1.4), math.cos(a) * q * .5 - 1, s * .1, math.sin(a) * q, 'eis' if i % 3 else 'reif', .14, R.uniform(-.7, .7), a, R.uniform(-.6, .6))
    return w


def heulhorn():
    """Heulhoerner, eine Seite des Tors: fuenf gebogene Schallroehren bis 44 m, die sich ueber die Bahn (+x) neigen. Der Wind blaest sie an."""
    w = Work(461); R = w.r; top = sockel(w, 8.2, 12, 3); horns = ((-3.4, -4.6, 27, 9, 1.0), (.4, -2.0, 39, 14, 1.3), (-2.4, 1.0, 33, 11, 1.15), (1.6, 3.6, 22, 8.5, .9), (-4.6, 4.6, 17, 6, .8))
    for hx, hz, H, reach, r in horns:
        line = bogen((hx, top - 1, hz), (hx - 3.4, H * .42, hz * 1.12), (hx - 1.5, H * .92, hz * 1.25), (hx + reach, H, hz * 1.3), 22); wide = lambda q: r * (.95 - .12 * math.sin(q * PI) + .1 * q + 1.65 * max(0, q - .74) ** 1.6 * 6); n = 26; secs = []
        for i, p in enumerate(line): t = (line[min(22, i + 1)] - line[max(0, i - 1)]).normalized(); x = V((0, 0, 1)).cross(t).normalized(); y = t.cross(x); q = i / 22; secs.append([p + (x * c + y * s) * wide(q) * (1 + .012 * math.cos(9 * k)) for k, (c, s) in enumerate(ngon(1, 1, n))])
        t = (line[-1] - line[-2]).normalized(); x = V((0, 0, 1)).cross(t).normalized(); y = t.cross(x); lip = [[line[-1] + t * d + (x * c + y * s) * wide(1) * e for c, s in ngon(1, 1, n)] for d, e in ((.16, 1.04), (.3, .97), (.05, .9), (-2.2, .55), (-6, .34))]
        w.loft(secs, 'horn', 0, 0, caps=(True, False)); w.loft([secs[-1]] + lip[:3], 'kupfer', 0, 0, caps=(False, False)); w.loft(lip[2:], 'soot', 0, 0, caps=(False, True))
        for i in (2, 6, 10, 14, 17): q = i / 22; p = line[i]; d = (line[i + 1] - line[i - 1]).normalized(); m = V((0, 1, 0)).rotation_difference(d).to_matrix().to_4x4(); put(w, w.lathe([(wide(q) * 1.0, -.34), (wide(q) * 1.09, -.28), (wide(q) * 1.09, .28), (wide(q) * 1.0, .34)], 'kupfer' if i % 4 else 'horn2', 26), p, m)
        for i in range(4, 17): p = line[i]; d = (line[i + 1] - line[i - 1]).normalized(); x = V((0, 0, 1)).cross(d).normalized(); q = i / 22; m = Matrix((x, d, V((0, 0, 1)))).transposed().to_4x4(); put(w, w.box(.2, .95, .3 * r, mat='soot', bevel=.06), p - x * wide(q) * .97, m)  # Schallschlitze zur Bahn
        zapfen(w, line[-2] - y * wide(.95) * .9 + V((0, 0, -wide(1) * .5)), line[-2] - y * wide(.95) * .9 + V((0, 0, wide(1) * .5)), 7, .7, 2.6, .13)
    for y, z0, z1, x in ((8.5, -6.2, 6.2, -4.4), (15.5, -5.6, 5.6, -5.2)):  # Joche, die alle Roehren halten
        for e in (-1.7, 1.9): w.tube([(x + e, y, z0), (x + e * 1.3, y + .2, 0), (x + e, y, z1)], .3, 'iron', 12)
        for z in (z0, z0 * .33, z1 * .4, z1): w.beam((x - 1.7, y, z), (x + 1.9, y, z), .42, .5, 'iron', .05); nieten(w, (x - 1.4, y + .28, z), (x + 1.6, y + .28, z), 5, .1, Matrix())
    for z in (-1, 1): w.rope((-5.4, 15.5, z * 5.4), (-17, 0, z * 9), 1.2, .1, 'steel', 14); w.rope((-3.6, 24, z * 3), (-19, 0, z * 5), 1.7, .1, 'steel', 16); w.box(2.4, 1.8, 2.4, -17, -.2, z * 8.8, 'schiefer', .22, .1, z * .4); w.box(2.2, 1.6, 2.2, -19, -.2, z * 4.8, 'schiefer2', .22, -.1, z * .2)
    for k in range(11): t = (k + .5) / 11; a, b = V((-5.4, 15.5, 5.4)), V((-17, 0, 9)); p = a.lerp(b, t) - V((0, 4.8 * t * (1 - t), 0)); w.slab([(0, 0), (.55, -.1), (.42, -1.5), (.1, -1.7)], .03, ('segel', 'segel2', 'cloth')[k % 3], .01, Matrix.Translation(p) @ Euler((0, R.uniform(-.5, .5), 0)).to_matrix().to_4x4())
    w.at(-7.6, top - .3, 0); w.box(3.4, 2.7, 5.2, 0, 1.3, 0, 'hull2', .14); w.box(3.7, .3, 5.5, 0, 2.8, 0, 'reif', .14); [w.box(.1, .7, .9, 1.74, 1.5, z, 'warm', .02) for z in (-1.6, 0, 1.6)]; w.pop(); w.junk(-7, 6, 5.4, 7, top - .3, 8, ('iron', 'schiefer2', 'kupfer'), 1.3); return w


def segelfuss():
    """Fuss des Schraubensegels: Schiefersockel, Generatorgehaeuse, Gittermast bis 34 m."""
    w = Work(479); top = sockel(w, 4.6, 9, 2); w.lathe([(3.1, top - .2), (3.2, top + .4), (2.7, top + .9), (2.7, top + 3.2), (2.3, top + 3.9), (1.2, top + 4.4)], None, 36, mats=['iron', 'iron', 'ochre', 'iron', 'schiefer2'])
    for k in range(18): a = k / 18 * 2 * PI; w.box(.5, 1.9, .12, math.cos(a) * 2.86, top + 2.1, math.sin(a) * 2.86, 'iron', .02, ry=-a)
    w.tube([(0, top + 4, 0), (0, 20, 0), (0, 35, 0)], [.62, .5, .34], 'steel', 18); w.lathe([(.2, 35), (.3, 35.1), (.3, 35.7), (0, 36)], 'alarm', 14)
    for k in range(3): a = k * 2 * PI / 3 + .5; w.rope((math.cos(a) * .5, 33.6, math.sin(a) * .5), (math.cos(a) * 14, -.4, math.sin(a) * 14), 1.0, .07, 'steel', 14); w.box(1.6, 1.4, 1.6, math.cos(a) * 14, -.1, math.sin(a) * 14, 'schiefer', .18, .1, a)
    w.box(2.2, 1.7, 1.4, 3.7, top + .4, 1.4, 'hull2', .1); w.tube([(3.4, top + 1.2, 1.2), (2.6, top + 1.6, .8), (1.6, top + 3.6, .3)], .16, 'rubber', 8); return w


def segelrad():
    """Schraubensegel, dreht sich um den Mast: drei verwundene Bahnen aus Tuch zwischen Kupferstegen."""
    w = Work(487); N = 26
    for b in range(3):
        a0 = b * 2 * PI / 3; r = lambda t: 5.6 - 2.3 * abs(2 * t - .85) ** 1.7; edge = {}
        for i in range(N + 1): t = i / N; a = a0 + t * 2.7; y = 9.5 + t * 22.5; edge[i] = (V((math.cos(a) * r(t), y, math.sin(a) * r(t))), V((math.cos(a + .95) * r(t) * .5, y, math.sin(a + .95) * r(t) * .5)))
        for i in range(N):  # Tuch, bauchig zwischen Vorder- und Hinterkante
            rows = []
            for j in (i, i + 1):
                p, q = edge[j]; m = (p + q) / 2; out = V((m.x, 0, m.z)).normalized(); rows.append([p.lerp(q, u) + out * 1.15 * math.sin(PI * u) for u in (k / 6 for k in range(7))])
            sec = [r_ + [v - V((0, 0, 0)) - V((v.x, 0, v.z)).normalized() * .07 for v in reversed(r_)] for r_ in rows]; w.loft(sec, ('segel', 'segel', 'segel2', 'segel', 'segel')[(i // 3 + b) % 5], 0, 0)
        w.tube([edge[i][0] for i in range(N + 1)], .17, 'kupfer', 10); w.tube([edge[i][1] for i in range(N + 1)], .12, 'kupfer', 8)
        for i in range(0, N + 1, 5): p, q = edge[min(N, i)]; w.tube([(0, p.y - .5, 0), (p.x * .5, p.y - .12, p.z * .5), tuple(p)], [.2, .13, .11], 'iron', 10); w.tube([(0, p.y - .5, 0), tuple(q)], .1, 'iron', 8)
    for y in (9, 14, 19, 24, 29): w.lathe([(.66, y - .7), (.95, y - .55), (.95, y + .25), (.66, y + .4)], 'iron', 22)
    return w


def gleiter():
    """Fesselgleiter, 27 m Spannweite: ein Nurfluegel mit zwei Mantelturbinen, der am Seil im Schluchtwind steht und Strom nach unten schickt."""
    w = Work(499); M = 18; prof = [(0, 0), (.06, .5), (.2, .92), (.42, 1), (.68, .7), (.88, .3), (1, .04), (.9, -.14), (.62, -.36), (.34, -.46), (.12, -.36), (.03, -.18)]
    secs = [];
    for i in range(M + 1): s = i / M * 2 - 1; q = abs(s); c = 6.4 - 4.3 * q ** 1.2; th = 1.05 - .82 * q ** .8; secs.append([(s * 13.4, 1.6 * q ** 2.4 + p[1] * th, -2.6 + 5.4 * q ** 1.25 + p[0] * c) for p in prof])
    w.loft(secs, 'hull', 1, .02, tints=('segel2', 'segel2', 'segel'), gap=.07, deep=.04)
    w.loft([[(x, y - .1, z) for x, y in ngon(a, b, 16, 2.6)] for z, a, b in ((-4.8, .2, .2), (-3.6, .9, .7), (-1, 1.35, 1.05), (2.4, 1.2, .9), (4.6, .5, .4))], 'schiefer2', 1, .03, tints=('schiefer2', 'hull2', 'ochre'), gap=.07, deep=.05); w.lathe([(0, -.1), (.34, 0), (.42, .3), (.2, .5)], 'cool', 14).matrix_world = Matrix.Translation((0, .1, -4.5)) @ Euler((-PI / 2, 0, 0)).to_matrix().to_4x4()
    for s in (-1, 1):
        put(w, w.lathe([(1.5, -1.5), (1.72, -1.7), (1.95, -1.4), (1.9, .6), (1.6, 1.6), (1.48, 1.5), (1.55, .2), (1.5, -1.5)], 'kupfer', 34), (s * 5.2, -1.5, 1.4), UPX); put(w, w.lathe([(0, -1.3), (.36, -.8), (.42, .5), (.1, 1.5)], 'iron', 18), (s * 5.2, -1.5, 1.4), UPX)
        for k in range(11): a = k / 11 * 2 * PI; w.box(.42, 1.25, .1, s * 5.2 + math.cos(a) * .95, -1.5 + math.sin(a) * .95, .6, 'steel', .02, ry=.5, rz=a - PI / 2)
        w.beam((s * 5.2, .3, 1.2), (s * 5.2, -.2, 1.6), .5, 2.2, 'schiefer2', .06); w.slab([(-.2, 0), (2.2, .2), (3.0, 2.6), (1.9, 2.9)], .16, 'segel', .04, Matrix.Translation((s * 12.2, 1.3, 3.0)) @ Euler((0, -PI / 2, -s * .24), 'YXZ').to_matrix().to_4x4()); put(w, w.lathe([(.14, 0), (.17, .1), (.1, .34), (0, .38)], 'alarm' if s > 0 else 'cool', 10), (s * 13.3, 1.7, 2.9))
        w.rope((s * 5.2, -3.2, 1.0), (0, -9.4, 0), .12, .06, 'steel', 8); w.rope((s * 10.2, .5, 1.8), (0, -9.4, 0), .2, .05, 'steel', 8)
    w.rope((0, -1.1, -2.6), (0, -9.4, 0), .1, .06, 'steel', 8); w.lathe([(0, -9.9), (.24, -9.7), (.3, -9.3), (.16, -9.0), (0, -8.9)], 'iron', 14); return w


def winde():
    """Winde des Fesselgleiters: Trommel im Rahmen, Umlenkrolle, Schaltkasten, Windschild aus Schiefer."""
    w = Work(503); top = sockel(w, 5.2, 8, 1); w.at(0, top, 0)
    for s in (-1, 1): w.slab([(-3.2, -.3), (3.2, -.3), (2.2, 3.6), (.7, 4.9), (-.9, 4.9), (-2.3, 3.4)], .5, 'iron', .07, Matrix.Translation((0, 0, s * 2.7))); nieten(w, (-2.7, .1, s * 3.0), (2.7, .1, s * 3.0), 9, .11, Euler((s * PI / 2, 0, 0)).to_matrix().to_4x4()); put(w, w.lathe([(1.0, 0), (1.0, .3), (.6, .55), (0, .6)], 'brass', 22), (0, 2.6, s * 2.95), Euler((s * PI / 2, 0, 0)).to_matrix().to_4x4())
    put(w, w.lathe([(1.5 + .13 * (k % 2), -1.95 + 3.9 * k / 40) for k in range(41)], 'steel', 40), (0, 2.6, 0), UPX)
    for z in (-2.12, 2.12): put(w, w.lathe([(0, -.16), (2.25, -.16), (2.35, -.08), (2.35, .08), (2.25, .16), (0, .16)], 'iron', 44), (0, 2.6, z), UPX); [w.box(.3, 1.2, .5, math.cos(a) * 1.7, 2.6 + math.sin(a) * 1.7, z, 'hull2', .04, rz=a - PI / 2) for a in (k * PI / 4 for k in range(8))]
    w.beam((0, 4.8, -2.7), (0, 4.8, 2.7), .5, .5, 'iron', .06); put(w, w.lathe([(.55, -.22), (.85, -.2), (.68, 0), (.85, .2), (.55, .22)], 'steel', 24), (0, 5.8, 0), UPX); w.beam((0, 4.8, -.4), (0, 6.0, -.4), .3, .3, 'iron', .04); w.beam((0, 4.8, .4), (0, 6.0, .4), .3, .3, 'iron', .04); w.rope((-1.5, 3.4, 0), (0, 6.5, 0), 0, .08, 'steel', 6); w.rope((0, 6.5, 0), (0, 9.5, 0), 0, .08, 'steel', 4)
    w.box(2.0, 2.6, 1.6, 4.3, 1.0, 1.2, 'ochre', .1); w.box(.1, .5, .9, 5.34, 1.5, 1.2, 'warm', .02); w.tube([(3.4, .8, 1.2), (2.4, .4, 1.8), (1.2, 1.2, 2.6)], .15, 'rubber', 8)
    for k in range(7): a = PI + (k - 3) * .3; w.box(.5, 4.6 + 1.1 * math.sin(k * 2.1), 1.45, math.cos(a) * 5.4, 1.6, math.sin(a) * 5.4, ('schiefer', 'schiefer2')[k % 2], .1, 0, -a, .1)
    w.pop(); return w


KIT = {'glutkamm': glutkamm, 'schmelzturm': schmelzturm, 'kluftnest': kluftnest, 'eisfraese': eisfraese, 'heulhorn': heulhorn, 'segelfuss': segelfuss, 'segelrad': segelrad, 'gleiter': gleiter, 'winde': winde}

if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; out = a[0]; only = [n for n in a[a.index('--only') + 1].split(',') if n] if '--only' in a else list(KIT); pics = a[a.index('--bild') + 1] if '--bild' in a else None; store = out + '.d'; os.makedirs(store, exist_ok=True)
    for name in only:
        t = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); w = KIT[name](); bpy.context.view_layer.update(); z, nv, nt = T.finish(name, w); open(f'{store}/{name}.bin', 'wb').write(z); print(f'{name:12} {nv:6} Ecken {nt:6} Dreiecke {len(z) // 1024:5} kB {time.time() - t:5.1f} s', flush=True)
        if pics: os.makedirs(pics, exist_ok=True); T.picture(f'{pics}/{name}.jpg')
    old = json.load(open(out))['parts'] if os.path.exists(out) else {}
    done = {n: base64.b64encode(open(f'{store}/{n}.bin', 'rb').read()).decode() if os.path.exists(f'{store}/{n}.bin') else old[n] for n in KIT if os.path.exists(f'{store}/{n}.bin') or n in old}
    json.dump({'mats': [[f'{c:06x}', r, k, ch] for _, c, r, k, ch in T.MATS], 'parts': done}, open(out, 'w'), separators=(',', ':')); print(f'{len(done)} von {len(KIT)} Stuecken, {os.path.getsize(out) // 1024} kB', flush=True)
