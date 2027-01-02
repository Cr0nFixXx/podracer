# Bauwerke fuer Ando Prime, in Blender modelliert (Remake 29.12.2026, Schritt 2LS). Alles eigene Entwuerfe.
#
#   blender -b -P tools/blender/ando.py -- src/assets/kits/ando.json [--only glutkamm,schmelzturm] [--bild /ordner]
#
# Frostspalt-Ring: ein Schmelzwerk-Revier. Leute holen Waerme aus der Tiefe und schmelzen damit Wege ins Eis (glutkamm, schmelzturm, kluftnest, eisfraese).
# Beide Strecken, Hochgebirge (2LX): Bergtempel, Schrein, Waechter, Ruine, Lager, Fahnenmast, Tunnelboegen, Eisformen der Hoehlen.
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
        # 2NZ: ein geschlossener Koerper aus Rohr, Lippe und Trichter. Als drei offene Haeute zeigte die Innenwand nach aussen, und man sah durch den Trichter den Berg
        w.loft(secs + lip, 'horn', 0, 0, caps=(True, True)); rings = len(secs) + len(lip) - 1
        for f in w.objs[-1].data.polygons: k = f.index // n if f.index < rings * n else 0 if f.index == rings * n else rings; f.material_index = T.MI['horn' if k < len(secs) - 1 else 'kupfer' if k < len(secs) + 2 else 'soot']
        for i in (2, 6, 10, 14, 17): q = i / 22; p = line[i]; d = (line[i + 1] - line[i - 1]).normalized(); m = V((0, 1, 0)).rotation_difference(d).to_matrix().to_4x4(); put(w, w.lathe([(wide(q) * 1.0, -.34), (wide(q) * 1.09, -.28), (wide(q) * 1.09, .28), (wide(q) * 1.0, .34)], 'kupfer' if i % 4 else 'horn2', 26), p, m)
        for i in range(4, 17): p = line[i]; d = (line[i + 1] - line[i - 1]).normalized(); x = V((0, 0, 1)).cross(d).normalized(); q = i / 22; m = Matrix((-x, d, V((0, 0, 1)))).transposed().to_4x4(); put(w, w.box(.2, .95, .3 * r, mat='soot', bevel=.06), p - x * wide(q) * .97, m)  # Schallschlitze zur Bahn (-x: sonst ist die Matrix gespiegelt und der Kasten umgestuelpt)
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


# ================================================================ Hochgebirge (Schritt 2LX, 29.12.2026): alte Steinbauten, technisch nachgeruestet
def gewoelbe(R, H, n):
    """n+1 Punkte gleichen Abstands auf dem Tunnelprofil des Spiels (Superellipse, Potenz 3), dazu die Richtung nach innen."""
    P = [V((math.copysign(abs(math.cos(PI * k / 600)) ** (2 / 3), math.cos(PI * k / 600)) * R, max(0, math.sin(PI * k / 600)) ** (2 / 3) * H, 0)) for k in range(601)]; L = [0]; out = []; j = 0
    for a, b in zip(P, P[1:]): L.append(L[-1] + (b - a).length)
    for i in range(n + 1):
        t = L[-1] * i / n
        while j < 599 and L[j + 1] < t: j += 1
        d = (P[min(600, j + 4)] - P[max(0, j - 3)]).normalized(); out.append((P[j].lerp(P[j + 1], (t - L[j]) / max(1e-6, L[j + 1] - L[j])), V((-d.y, d.x, 0))))
    return out


def laterne(w, x, y, z, k=1.0):
    """Haengelaterne aus Eisen, warmes Licht, Schnee auf dem Hut."""
    w.at(x, y, z, k=k); w.tube([(0, 1.5, 0), (0, .62, 0)], .05, 'iron', 6); w.lathe([(0, .7), (.2, .66), (.62, .4), (.66, .32), (0, .36)], 'kupfer', 14); w.lathe([(0, .76), (.2, .72), (.5, .5)], 'reif', 14); w.lathe([(.3, .34), (.36, .2), (.36, -.42), (.24, -.56), (0, -.6)], 'warm', 12)
    for i in range(6): a = i * PI / 3; w.beam((math.cos(a) * .4, .34, math.sin(a) * .4), (math.cos(a) * .4, -.48, math.sin(a) * .4), .06, .06, 'iron', 0)
    w.lathe([(.3, -.62), (.46, -.52), (.46, -.44), (.3, -.44)], 'iron', 14); w.pop()


def tempelbogen():
    """Gurtbogen der Tempelstollen: Keilsteine auf Sockeln, Heizrohr und Klammern, Lampennischen, Schlussstein mit Klangplatte. Masse: halbe Breite 28, Hoehe 26."""
    w = Work(601); R = w.r; N = 35; g = gewoelbe(28, 26, N * 3)
    for i in range(N):
        a, b, z = .1, 1.42 + R.uniform(-.1, .16) + (.22 if i % 6 == 0 else 0), 1.35 + R.uniform(-.07, .07) + (.2 if i % 6 == 0 else 0); secs = []
        for j in range(4):
            p, n = g[i * 3 + j]; q = p if 0 < j < 3 else p.lerp(g[i * 3 + (1 if j == 0 else 2)][0], .05); secs.append([q + n * o + V((0, 0, zz)) for o, zz in ((a, -z), (b - .14, -z), (b, -z + .14), (b, z - .14), (b - .14, z), (a, z))])
        w.loft(secs, ('schiefer', 'schiefer2', 'schiefer')[i % 3], 0, .05)
        if i % 6 == 0 and 0 < i < N - 1:
            p, n = g[i * 3 + 1]; m = Matrix((V((n.y, -n.x, 0)), n, V((0, 0, 1)))).transposed().to_4x4()
            for zz in (-1, 1): put(w, w.lathe([(.34, 0), (.34, .16), (.2, .3), (0, .33)], 'kupfer', 12), p + n * 1.62 + V((0, 0, zz * .8)), m)
            w.beam(p + n * 1.62 + V((0, 0, -1.3)), p + n * 1.62 + V((0, 0, 1.3)), .5, .16, 'kupfer', .04)
    for zz, r in ((1.75, .2), (-1.75, .13)):
        pts = [p + n * .62 + V((0, 0, zz)) for p, n in g[6:-6:2]]; w.tube(pts, r, 'kupfer', 10)
        for i in range(3, len(pts) - 2, 7): d = (pts[i + 1] - pts[i - 1]).normalized(); flansch(w, pts[i], r, V((0, 1, 0)).rotation_difference(d).to_matrix().to_4x4())
    for s in (1, -1):
        for hx, h, d, x, y, m in ((3.0, 3.6, 4.5, 26.9, -2.2, 'schiefer2'), (2.5, 3.1, 3.7, 27.0, 1.1, 'schiefer'), (3.0, .5, 4.4, 26.8, 2.9, 'schiefer2'), (2.7, .4, 4.0, 26.9, 3.3, 'schiefer')): w.box(hx, h, d, s * x, y, 0, m, .14)
        w.box(2.7, .14, 4.1, s * 26.8, 3.56, 0, 'reif', .06); w.box(3.1, .16, 4.7, s * 26.6, -.36, 0, 'reif', .07)
        w.box(.5, 2.3, 1.9, s * 25.74, 1.1, 0, 'iron', .08); w.box(.52, 1.7, 1.24, s * 25.66, 1.1, 0, 'warm', .05)
        for zz in (-.42, 0, .42): w.beam((s * 25.36, .1, zz), (s * 25.36, 2.1, zz), .09, .09, 'iron', .01)
        for h in (.75, 1.45): w.beam((s * 25.36, h, -.66), (s * 25.36, h, .66), .08, .08, 'iron', .01)
        for zz in (-1.6, 1.6): nieten(w, (s * 25.6, -1.2, zz), (s * 25.6, 2.4, zz), 5, .1, Euler((0, 0, s * PI / 2)).to_matrix().to_4x4(), 'kupfer')
        p, n = g[int(N * 3 * (.23 if s > 0 else .77))]; w.beam(p + n * 1.3, p + n * 1.4 + V((-s * 1.5, 0, 0)), .22, .3, 'iron', .04); q = p + n * 1.4 + V((-s * 1.4, 0, 0)); laterne(w, q.x, q.y - 1.6, 0, 1.25)
    w.box(3.0, 2.5, 3.5, 0, 24.9, 0, 'schiefer2', .16); w.box(2.2, .5, 2.7, 0, 23.5, 0, 'schiefer', .1)
    for s in (1, -1):
        t = Euler((s * PI / 2, 0, 0)).to_matrix().to_4x4(); put(w, w.lathe([(1.0, 0), (1.0, .14), (.86, .2), (.8, .06), (.3, .06), (.3, .26), (0, .34)], 'brass', 32, mod=lambda a, i: 1 + (.05 * math.cos(a * 12) if i in (1, 2) else 0)), (0, 24.9, s * 1.75), t)
        w.rope((s * .8, 23.3, 0), (s * .62, 21.3, 0), 0, .05, 'steel', 4)
    w.slab([(-.95, 1.1), (.95, 1.1), (1.25, .2), (.7, -1.2), (0, -1.6), (-.7, -1.2), (-1.25, .2)], .12, 'patina', .03, Matrix.Translation((0, 20.3, 0))); put(w, w.lathe([(.5, 0), (.5, .08), (.36, .1), (.3, 0)], 'brass', 24), (0, 20.4, .08), UPX)
    for a, b in ((28, 40), (40, 49), (56, 65), (65, 77)): zapfen(w, g[a][0] + g[a][1] * 1.4, g[b][0] + g[b][1] * 1.4, 13, .4, 1.9, .1)
    return w


def windbogen():
    """Bogen der Heulerschlucht-Tunnel: zwei Rippen aus Hornkeramik auf Schiefersockeln, dazwischen Klangroehren, die im Zug toenen. Gleiche Masse wie tempelbogen."""
    w = Work(607); R = w.r; g = gewoelbe(28, 26, 96)
    for zz in (-1.15, 1.15):
        secs = []
        for i, (p, n) in enumerate(g[4:-4]):
            q = abs(i / 88 - .5) * 2; r = .3 + .36 * q ** 1.4; b = 1.06 + .1 * math.sin(i * .9); c = p + n * (.95 + .12 * math.sin(i * .35 + zz)); secs.append([c + n * (e * b) + V((0, 0, zz * (1 - .1 * q) + f * b)) for e, f in ngon(r * 1.25, r, 12, 2.6, PI / 12)])
        w.loft(secs, 'horn', 1, .03, tints=('horn', 'horn2', 'horn'), gap=.06, deep=.04)
    for i in range(8, 90, 8):
        p, n = g[i]; c = p + n * .95; w.beam(c + V((0, 0, -1.5)), c + V((0, 0, 1.5)), .3, .34, 'iron', .05)
        for zz in (-1.15, 1.15): m = Matrix((V((n.y, -n.x, 0)), n, V((0, 0, 1)))).transposed().to_4x4(); o = w.loft([[(x, y * 1.0, f) for x, f in ngon(.62 * e, .56 * e, 16, 3)] for y, e in ((-.2, 1), (-.15, 1.1), (.15, 1.1), (.2, 1))], 'kupfer', 0, 0); put(w, o, c + V((0, 0, zz)), Matrix((n, V((n.y, -n.x, 0)), V((0, 0, 1)))).transposed().to_4x4())
        if i < 84: p2, n2 = g[i + 8]; c2 = p2 + n2 * .95; w.rope(c + V((0, 0, -1.1)), c2 + V((0, 0, 1.1)), 0, .045, 'steel', 3); w.rope(c + V((0, 0, 1.1)), c2 + V((0, 0, -1.1)), 0, .045, 'steel', 3)
    for k in range(17):
        i = 33 + int(k * 30 / 16); p, n = g[i]; L = 1.0 + 1.9 * (.5 + .5 * math.sin(k * 1.7 + 1)); y = p.y - 1.75; w.rope((p.x, p.y - .9, 0), (p.x, y, 0), 0, .03, 'steel', 2); put(w, w.lathe([(.13, 0), (.17, -.06), (.17, -L), (.21, -L - .05), (.13, -L - .05), (.12, -.4)], ('kupfer', 'patina', 'horn2')[k % 3], 12), (p.x, y, 0))
    for s in (1, -1):
        w.at(s * 26.7, 0, 0, ry=.3 * s)
        for k, (q, h) in enumerate(((2.3, -3.8), (2.15, -1.5), (1.9, .4), (1.65, 2.0))): w.loft([[(x, yy, z) for x, z in ngon(q * e * .8, q * e, 9, 3.0, .2 + k * .23)] for yy, e in ((h, 1), (h + 1.7, .97), (h + 1.95, .9))], ('schiefer', 'schiefer2')[k % 2], 0, .09)
        w.loft([[(x, y, z) for x, z in ngon(1.35 * e, 1.6 * e, 14, 2.6)] for y, e in ((3.9, 1), (4.05, .95), (4.1, .8))], 'reif', 0, 0); w.pop()
        for zz in (-1.0, 1.0): w.box(.5, 1.5, .62, s * 24.9, 1.2, zz, 'iron', .06); w.box(.54, 1.1, .36, s * 24.82, 1.2, zz, 'warm', .03)
        p, n = g[24 if s > 0 else 72]; laterne(w, p.x + n.x * 2.2, p.y + n.y * 2.2 - 1.3, 0, 1.15); w.beam(p + n * 1.0, p + n * 2.3, .16, .16, 'iron', .02)
    for a, b in ((26, 40), (56, 70)): zapfen(w, g[a][0] + g[a][1] * 1.3, g[b][0] + g[b][1] * 1.3, 12, .4, 1.6, .09)
    return w


def eck(W, D, q, n=48, power=11.0):
    """Ring mit gerundeten Ecken: (x, z, wie sehr Ecke)."""
    out = []
    for k in range(n):
        a = 2 * PI * (k + .5) / n; c, s = math.cos(a), math.sin(a); f = (abs(c) ** power + abs(s) ** power) ** (-1 / power); out.append((c * f * W / 2 * q, s * f * D / 2 * q, min(1, abs(c * f * s * f)) ** 3))
    return out


def mauer(w, W, D, y0, y1, top=.93, rows=5, x=0, z=0):
    """Geboeschte Bruchsteinmauer mit einzelnen Steinen."""
    w.loft([[(x + a, y0 + (y1 - y0) * j / rows, z + b) for a, b, _ in eck(W, D, 1 - (1 - top) * j / rows, 52)] for j in range(rows + 1)], 'schiefer', 1, .05, tints=('schiefer', 'schiefer2', 'schiefer'), gap=.1, deep=.08)


def dach(w, W, D, y, over, h, x=0, z=0, mat='kupfer', eis=30):
    """Auskragendes Dach mit gehobenen Ecken, Sparren, Schnee und Eiszapfen."""
    A, B = W + 2 * over, D + 2 * over
    for mt, off, qs in ((mat, 0, ((.98, -.16), (1.0, -.02), (.985, .08), (.86, .2), (.7, .44), (.5, .74), (.3, 1.0))), ('reif', .13, ((.95, .1), (.9, .17), (.76, .34), (.58, .62), (.38, .93), (.28, 1.0)))):
        w.loft([[(x + a, y + off + yy * h + c * h * .5 * q ** 5, z + b) for a, b, c in eck(A, B, q, 56)] for q, yy in qs], mt, 0, .03 if mt == mat else 0)
    for a, b, _ in eck(A, B, .93, 56)[::2]: w.beam((x + a * .84, y - .2, z + b * .84), (x + a, y - .02, z + b), .16, .2, 'iron', .02)
    if eis:
        for sx, sz in ((1, 0), (-1, 0), (0, 1), (0, -1)): zapfen(w, (x + (sx or -.8) * A / 2 * .97, y - .1, z + (sz or -.8) * B / 2 * .97), (x + (sx or .8) * A / 2 * .97, y - .1, z + (sz or .8) * B / 2 * .97), eis, .3, 1.7, .09)


def fenster(w, W, D, y, top, nx, nz, h=2.0, b=1.0, x=0, z=0, licht=.62):
    """Fensterreihen auf allen vier Seiten: tiefe Laibung, Sturz mit Schnee, manche hell."""
    for s in (1, -1):
        for n, along, half, turn in ((nz, D, W / 2 * top, 0), (nx, W, D / 2 * top, 1)):
            for i in range(n):
                c = (i - (n - 1) / 2) * along * .8 / max(1, n); w.at(*((x + s * half, y, z + c) if not turn else (x + c, y, z + s * half)), ry=0 if not turn else PI / 2)
                w.box(.7, h + .5, b + .5, 0, 0, 0, 'schiefer2', .07); w.box(.76, h, b, 0, 0, 0, 'warm' if w.r.random() < licht else 'dark', .03); w.box(1.1, .22, b + .9, 0, h / 2 + .34, 0, 'iron', .04); w.box(.96, .1, b + .8, 0, h / 2 + .5, 0, 'reif', .03)
                for zz in (-b * .17, b * .17): w.beam((s * .39 if not turn else -s * .39, -h / 2, zz), (s * .39 if not turn else -s * .39, h / 2, zz), .06, .06, 'iron', 0)
                w.beam((s * .39 if not turn else -s * .39, 0, -b / 2), (s * .39 if not turn else -s * .39, 0, b / 2), .06, .06, 'iron', 0); w.pop()


def stufen(w, x0, x1, y0, y1, z, breit, n):
    """Freitreppe mit Wangen, Schnee in den Winkeln."""
    for i in range(n): t = (i + .5) / n; x = x0 + (x1 - x0) * t; w.box(abs(x1 - x0) / n * 1.35, (y1 - y0) / n * 1.1 + 1.2, breit * w.r.uniform(.985, 1.01), x, y0 + (y1 - y0) * (i + 1) / n - .7, z, ('schiefer', 'schiefer2')[i % 2], .05)
    for s in (-1, 1): w.slab([(x0, y0 - 1), (x0, y0 + 1.2), (x1, y1 + 1.2), (x1, y1 - 2.4)], 1.1, 'schiefer2', .1, Matrix.Translation((0, 0, z + s * (breit / 2 + .5)))); w.slab([(x0, y0 + 1.2), (x0, y0 + 1.36), (x1, y1 + 1.36), (x1, y1 + 1.2)], .96, 'reif', .04, Matrix.Translation((0, 0, z + s * (breit / 2 + .5))))


def bergtempel():
    """Bergtempel, 60 m: vier geboeschte Geschosse mit gehobenen Daechern auf einem Felssockel, Freitreppe, Heizrohre, Klangrad am Turm. Front bei +x."""
    w = Work(613); mauer(w, 46, 58, -16, 5, .9, 7); w.box(42.5, .5, 53.5, 0, 5.1, 0, 'schiefer2', .15); w.loft([[(a, y, b) for a, b, _ in eck(42, 53, q, 52)] for y, q in ((5.3, 1), (5.62, .985), (5.7, .95))], 'reif', 0, 0)
    stufen(w, 41, 20.5, -7, 5.2, 0, 11, 26)
    T4 = ((32, 40, 5.3, 15, .93, 4, 7), (24, 29, 17.2, 26, .92, 3, 5), (17, 20, 28, 35.8, .92, 2, 4), (10.5, 11.5, 37.6, 47, .9, 1, 2)); xs = (-3, -4.5, -6, -7)
    for (W, D, y0, y1, top, nx, nz), x in zip(T4, xs):
        mauer(w, W, D, y0, y1, top, 5, x); fenster(w, W, D, y0 + (y1 - y0) * .6, 1 - (1 - top) * .6, nx, nz, 2.4 if W > 12 else 2.8, 1.2, x); dach(w, W * top, D * top, y1 + .1, 3.4 if W > 12 else 2.6, 2.3, x, 0, 'kupfer' if W > 12 else 'patina', 26 if W > 20 else 14)
        if W > 20: fenster(w, W, D, y0 + (y1 - y0) * .22, 1 - (1 - top) * .22, nx + 1, nz + 2, 1.1, .8, x, 0, .3)
        for s in (-1, 1): w.tube([(x + W / 2 * .5, y0 - .5, s * (D / 2 + .5)), (x + W / 2 * .5, y0 + (y1 - y0) * .5, s * (D / 2 * (1 + top) / 2 + .45)), (x + W / 2 * .5, y1 - .8, s * (D / 2 * top + .5)), (x + W / 2 * .1, y1 - .6, s * (D / 2 * top + .55)), (x - W / 2 * .4, y1 - .7, s * (D / 2 * top + .5))], .3, 'kupfer', 10)
    # Tor
    w.box(3, 8.6, 9, 12.6, 9.4, 0, 'schiefer2', .16); w.box(3.4, 6.6, 5.2, 12.8, 8.5, 0, 'dark', .1); w.box(3.5, 5.6, .5, 12.86, 8.0, 0, 'warm', .04); w.box(4.6, .7, 11, 12.8, 14.0, 0, 'iron', .1); w.box(4.4, .22, 10.6, 12.8, 14.5, 0, 'reif', .07)
    for s in (-1, 1): w.lathe([(1.0, 5.3), (1.15, 5.6), (.8, 6.1), (.72, 12.6), (1.05, 13.2), (1.05, 13.7)], 'schiefer', 16).matrix_world = w.m[-1] @ Matrix.Translation((15.6, 0, s * 4.6)); laterne(w, 15.8, 11.3, s * 2.6, 1.7); w.lathe([(1.5, 5.4), (1.8, 6.2), (1.9, 7.4), (1.5, 7.6), (1.3, 7.0), (0, 6.9)], 'iron', 20).matrix_world = w.m[-1] @ Matrix.Translation((19.0, 0, s * 9.6)); w.lathe([(1.25, 7.1), (.9, 7.9), (.3, 8.7), (0, 8.9)], 'warm', 12).matrix_world = w.m[-1] @ Matrix.Translation((19.0, 0, s * 9.6))
    # Klangrad: ein Kranz aus Platten an der Turmseite
    c = V((-.6, 41.5, 0)); t = Euler((0, 0, -PI / 2)).to_matrix().to_4x4()
    put(w, w.lathe([(3.7, -.2), (4.0, -.2), (4.0, .2), (3.7, .2)], 'brass', 48), c, t); put(w, w.lathe([(0, -.3), (.8, -.3), (.8, .4), (.4, .7), (0, .75)], 'iron', 20), c, t)
    for k in range(12): a = k * PI / 6; u = V((0, math.sin(a), math.cos(a))); w.beam(c + u * .7, c + u * 3.8, .16, .16, 'iron', .02); w.slab([(-.5, 0), (.5, 0), (.62, .9), (0, 1.5), (-.62, .9)], .1, 'patina', .02, Matrix.Translation(c + u * 4.0) @ Euler((-a + PI / 2, 0, 0)).to_matrix().to_4x4() @ Euler((0, PI / 2, 0)).to_matrix().to_4x4())
    w.lathe([(.8, 48.6), (1.3, 49.0), (1.3, 49.6), (.7, 50), (.5, 52)], 'schiefer2', 20).matrix_world = w.m[-1] @ Matrix.Translation((-7, 0, 0))
    for k in range(7): put(w, w.lathe([(.3, 0), (1.35 - k * .14, .1), (1.4 - k * .14, .3), (.3, .42)], ('kupfer', 'patina')[k % 2], 26), (-7, 51.2 + k * .72, 0))
    w.tube([(-7, 56, 0), (-7, 60, 0)], [.16, .05], 'steel', 8); put(w, w.lathe([(.3, 0), (.42, .2), (.42, .6), (0, .9)], 'alarm', 12), (-7, 59.6, 0))
    for s in (-1, 1): w.box(5, 6, 6, 9, 6.6, s * 20.5, 'schiefer', .14, top=.9); dach(w, 4.6, 5.6, 9.7, 1.5, 1.3, 9, s * 20.5, 'patina', 7); w.junk(12, 17, s * 15 - 3, s * 15 + 3, 5.7, 8, ('iron', 'kupfer', 'schiefer2'), 1.5)
    w.beam((14, 9, 24), (22, 11.5, 27), .5, .6, 'iron', .06); w.rope((21.6, 11.2, 26.9), (21.6, 1.5, 26.9), 0, .07, 'steel', 6); w.box(3, 1.6, 3, 21.6, .8, 26.9, 'ochre', .1)
    return w


def schrein():
    """Wegschrein, 13 m: Stufen, Kammer mit Licht, runder Leib, darueber ein Turm aus Waermeringen."""
    w = Work(617)
    for k, (q, y) in enumerate(((5.2, -6), (4.3, -.2), (3.6, .8))): w.loft([[(a, yy, b) for a, b, _ in eck(q * 2, q * 2, e, 40)] for yy, e in ((y, 1), (y + (6.4 if k == 0 else .95), .98), (y + (6.6 if k == 0 else 1.1), .95))], ('schiefer', 'schiefer2')[k % 2], 1 if k == 0 else 0, .06, tints=('schiefer', 'schiefer2', 'schiefer')); w.loft([[(a, yy, b) for a, b, _ in eck(q * 1.9, q * 1.9, e, 40)] for yy, e in ((y + (6.6 if k == 0 else 1.1), 1), (y + (6.78 if k == 0 else 1.26), .97), (y + (6.82 if k == 0 else 1.3), .9))], 'reif', 0, 0)
    mauer(w, 5, 5, 1.9, 5.0, .95, 3)
    for k in range(4): a = k * PI / 2; w.at(math.cos(a) * 2.4, 3.4, math.sin(a) * 2.4, ry=-a); w.box(.5, 2.2, 1.9, 0, 0, 0, 'iron', .08); w.box(.54, 1.7, 1.3, .03, 0, 0, 'warm', .04); [w.beam((.34, -.85, z), (.34, .85, z), .08, .08, 'iron', 0) for z in (-.35, 0, .35)]; w.pop()
    dach(w, 4.9, 4.9, 5.1, 1.0, .8, 0, 0, 'kupfer', 8); w.lathe([(1.4, 5.7), (2.2, 6.1), (2.3, 6.9), (1.9, 7.8), (1.1, 8.3), (.8, 8.5)], 'elfe' if 'elfe' in T.MI else 'horn', 40, mod=lambda a, i: 1 + .012 * math.cos(a * 16)); w.lathe([(2.0, 7.72), (1.2, 8.32), (.8, 8.5)], 'reif', 30, .4, 3.4)
    for k in range(9): put(w, w.lathe([(.22, 0), (1.05 - k * .085, .06), (1.1 - k * .085, .2), (.22, .3)], ('kupfer', 'brass', 'kupfer')[k % 3], 26), (0, 8.5 + k * .42, 0))
    w.tube([(0, 8.4, 0), (0, 13, 0)], [.2, .08], 'iron', 8); put(w, w.lathe([(0, 0), (.3, .3), (.34, .7), (.12, 1.2), (0, 1.3)], 'warm', 10), (0, 12.3, 0))
    for k in range(4): a = k * PI / 2 + PI / 4; w.rope((math.cos(a) * .3, 11.8, math.sin(a) * .3), (math.cos(a) * 5.0, .5, math.sin(a) * 5.0), .3, .045, 'steel', 8)
    w.junk(-3.4, 3.4, 3.6, 4.6, .95, 6, ('schiefer2', 'iron', 'kupfer'), .7); return w


def waechter():
    """Waechter, 24 m: verwitterte Steinfigur in weitem Mantel, glatte Maske mit Lichtschlitz, eine Feuerschale in den Haenden. Blickt nach +x."""
    w = Work(619); R = w.r; mauer(w, 13, 14, -9, 2.2, .93, 4); w.loft([[(a, y, b) for a, b, _ in eck(12, 13, q, 40)] for y, q in ((2.2, 1), (2.5, .97), (2.56, .9))], 'reif', 0, 0)
    secs = []
    for j in range(15):
        t = j / 14; y = 2.3 + 16.2 * t; rx = 4.4 - 1.9 * t ** .8 - .5 * math.sin(t * PI) + (.5 if t > .82 else 0) * (1 - (t - .9) * 4); rz = 5.4 - 1.5 * t + 1.1 * math.exp(-((t - .84) / .12) ** 2) - 2.6 * max(0, t - .9) * 8; secs.append([(x * (1 + .045 * math.cos(math.atan2(z, x) * 9 + t * 2)), y, z * (1 + .045 * math.cos(math.atan2(z, x) * 9 + t * 2))) for x, z in ngon(rx, max(1.5, rz), 44, 2.3)])
    w.loft(secs, 'schiefer', 1, .05, tints=('schiefer', 'schiefer2', 'schiefer'), gap=.12, deep=.09)
    w.loft([[(x * e + 0, y, z * e * .92) for x, z in ngon(2.1, 2.1, 28, 2.5)] for y, e in ((17.6, .7), (18.6, .95), (20.4, 1.02), (22.2, .92), (23.4, .62), (23.9, .2))], 'schiefer2', 0, .04); w.loft([[(x * e, y, z * e * .95) for x, z in ngon(2.5, 2.5, 30, 2.4)] for y, e in ((21.9, 1.06), (22.4, 1.12), (22.9, 1.0), (24.0, .7), (24.9, .16))], 'schiefer', 0, .06)
    w.loft([[(x * e - .1, y, z * e * .93) for x, z in ngon(2.35, 2.35, 26, 2.4)] for y, e in ((23.0, 1.0), (23.5, .9), (24.3, .62), (25.0, .14))], 'reif', 0, 0)
    w.loft([[(1.55 + .75 * math.cos(a) * e, 20.6 + 1.75 * math.sin(a) * e, 0 + k) for a in (i / 24 * 2 * PI for i in range(24))] for k, e in ((-1.5, .4), (-1.1, .85), (0, 1), (1.1, .85), (1.5, .4))], 'horn2', 0, .03); w.box(.3, .22, 2.0, 2.28, 20.9, 0, 'warm', .03)
    for s in (-1, 1):
        arm = bogen((.2, 16.4, s * 4.0), (2.4, 13.6, s * 5.4), (4.8, 11.0, s * 3.8), (5.4, 11.2, s * 1.4), 10); w.loft(quer(arm, lambda q: 1.5 - .7 * q, lambda q: 1.6 - .8 * q, 14, 2.4), 'schiefer', 1, .05, tints=('schiefer', 'schiefer2', 'schiefer'), gap=.09)
        for i in range(4): w.beam((5.0 + .3 * i, 11.0, s * (1.4 - .1 * i)), (6.2 + .1 * i, 11.7 - .1 * i, s * .5), .42, .5, 'schiefer2', .08)
        w.loft([[(x + .3 * q, 16.9 + .5 * (1 - q * q), s * (1.8 + 2.7 * (q + 1) / 2) + z) for x, z in ngon(1.7, .3, 14, 2.2)] for q in (-1, -.4, .2, .8, 1)], 'reif', 0, 0)
    put(w, w.lathe([(.4, -1.0), (1.4, -.7), (2.1, .1), (2.2, .4), (1.9, .4), (1.2, -.2), (0, -.3)], 'iron', 32), (6.0, 12.2, 0)); put(w, w.lathe([(1.7, .1), (1.3, .8), (.5, 1.9), (.1, 2.5), (0, 2.6)], 'warm', 16, mod=lambda a, i: 1 + .14 * math.sin(a * 5 + i * 2)), (6.0, 12.2, 0))
    for y in (6.2, 10.6): w.loft([[(x * e, y + q, z * e) for x, z in ngon(4.6 - (y - 2) * .11, 5.5 - (y - 2) * .05, 44, 2.3)] for q, e in ((-.3, 1.0), (-.24, 1.035), (.24, 1.035), (.3, 1.0))], 'kupfer', 0, 0)
    w.junk(6.2, 8, -4, 4, 2.4, 7, ('schiefer2', 'schiefer', 'iron'), 1.3); zapfen(w, (4.6, 10.6, -3.4), (5.0, 10.4, 3.4), 9, .4, 1.6); return w


def saeule(w, x, z, h, r=1.3, bruch=False, rz=0.0, y=0.0):
    w.at(x, y, z, rz=rz, ry=w.r.uniform(0, 1)); n = max(2, int(h / 2.6))
    for k in range(n): q = r * (1 - .02 * k); w.lathe([(0, k * 2.6), (q, k * 2.6), (q * 1.01, k * 2.6 + .1), (q * .98, k * 2.6 + 2.4), (q * .94, k * 2.6 + 2.55), (0, k * 2.6 + 2.55)], ('schiefer', 'schiefer2')[k % 2], 24, bevel=.05, mod=lambda a, i: 1 + .035 * math.cos(a * 12))
    if bruch: w.lathe([(r * .94, n * 2.6), (r * .8, n * 2.6 + .9), (r * .3, n * 2.6 + 1.3), (0, n * 2.6 + 1.0)], 'schiefer', 11, mod=lambda a, i: 1 + .3 * math.sin(a * 3 + i))
    else: w.box(r * 2.9, .8, r * 2.9, 0, n * 2.6 + .35, 0, 'schiefer2', .12); w.box(r * 3.4, .5, r * 3.4, 0, n * 2.6 + 1.0, 0, 'schiefer', .1); w.box(r * 3.2, .16, r * 3.2, 0, n * 2.6 + 1.34, 0, 'reif', .06)
    w.lathe([(r * 1.5, -.1), (r * 1.3, .3), (r * 1.0, .7)], 'reif', 18, .5, 4.4); w.pop()


def ruine():
    """Tempelruine: gebrochene Saeulen, ein stehender Torrahmen, gestuerzter Balken, Relief mit Kreisen, alles halb im Schnee."""
    w = Work(631); R = w.r
    for x, z, h, b in ((-9, -12, 13, 0), (-9, -4, 15.6, 0), (-9, 4, 15.6, 0), (-9, 12, 8, 1), (4, -13, 6, 1), (6, 11, 10.4, 1), (3, 4, 3, 1)): saeule(w, x, z, h, 1.35, b, 0, -1.2)
    w.box(3.4, 1.9, 13, -9, 16.6, 0, 'schiefer2', .16); w.box(3.9, .7, 14, -9, 17.9, 0, 'schiefer', .12); w.box(3.7, .24, 13.6, -9, 18.35, 0, 'reif', .08); zapfen(w, (-7.2, 15.7, -6), (-7.2, 15.7, 6), 22, .5, 2.4)
    saeule(w, 5, -3, 13, 1.3, 1, 1.42, .6); w.box(3.0, 2.0, 11, 8.5, .2, 3, 'schiefer2', .2, .06, .5, .2); w.box(2.8, .3, 10.6, 8.5, 1.36, 3, 'reif', .1, .06, .5, .2)
    mauer(w, 2.6, 20, -4, 7.5, .86, 5, -15, 0)
    for k, (z, r) in enumerate(((-5, 2.4), (1.4, 1.7), (6.2, 2.1))):
        t = Euler((0, 0, -PI / 2)).to_matrix().to_4x4()
        for q in (1, .7, .4): put(w, w.lathe([(r * q - .16, 0), (r * q - .1, .22), (r * q + .1, .22), (r * q + .16, 0)], ('schiefer2', 'kupfer')[int(q < .8)], 34), (-13.75, 3.4 + .3 * k, z), t)
        put(w, w.lathe([(0, .3), (.3, .24), (.36, 0)], 'warm', 14), (-13.75, 3.4 + .3 * k, z), t)
    for k in range(9): a = R.uniform(0, 6.28); q = R.uniform(.7, 1.9); w.box(q * 1.7, q, q * 1.3, R.uniform(-6, 11), R.uniform(-.4, .5), R.uniform(-13, 13), ('schiefer', 'schiefer2')[k % 2], .14, R.uniform(-.4, .4), a, R.uniform(-.4, .4))
    for x, z, r in ((-9, -8, 5), (0, 0, 6.5), (6, 9, 5), (-13, 6, 5.5), (4, -11, 4.5)): w.lathe([(r, -1.6), (r * .8, -.5), (r * .5, .2), (r * .2, .55), (0, .6)], 'reif', 30, mod=lambda a, i, s=x: 1 + .16 * math.sin(a * 2 + s) + .09 * math.sin(a * 5 + s * 2))
    w.at(-4.5, 0, -7.5, ry=.6); w.box(1.6, 1.2, 1.2, 0, .3, 0, 'ochre', .1); w.tube([(.9, .4, 0), (2.2, .2, .6), (3.6, 1.2, .8)], .08, 'rubber', 6); w.box(.16, 1.0, 1.5, 3.7, 2.4, .9, 'iron', .04); w.box(.18, .84, 1.3, 3.76, 2.4, .9, 'warm', .02); w.beam((3.6, -.6, .9), (3.6, 2, .9), .14, .14, 'steel', .02); w.pop(); return w


def lager():
    """Lager einer Seilschaft: drei Kuppelzelte aus Segeltuch, ein Schlepper auf Kufen, Kisten, Funkmast, Feuertonne."""
    w = Work(641); R = w.r
    for x, z, r, m, a in ((-6, -8, 4.6, 'segel', .3), (-9, 3.5, 3.8, 'segel2', -.5), (-3, 11, 4.2, 'segel', 1.1)):
        w.at(x, 0, z, ry=a); w.lathe([(r * 1.02, -.6), (r, .3), (r * .93, r * .34), (r * .74, r * .6), (r * .42, r * .79), (0, r * .86)], m, 48, mod=lambda q, i: 1 + .03 * math.cos(q * 8) * (i > 0)); w.lathe([(r * .8, r * .555), (r * .46, r * .8), (0, r * .885)], 'reif', 40, .3, 4.6)
        for k in range(8): q = k * PI / 4; w.tube([(math.cos(q) * r * 1.03 * c, y * r * .87, math.sin(q) * r * 1.03 * c) for c, y in ((math.cos(t), math.sin(t)) for t in (i / 9 * PI / 2 for i in range(10)))], .06, 'iron', 6); w.rope((math.cos(q) * r * .8, r * .55, math.sin(q) * r * .8), (math.cos(q) * r * 1.5, -.2, math.sin(q) * r * 1.5), .1, .03, 'rubber', 5)
        w.box(1.6, 2.5, 2.2, r * .92, 1.0, 0, 'hull2', .12); w.box(1.66, 1.7, 1.2, r * .94, .9, 0, 'warm', .05); w.box(1.8, .2, 2.6, r * .92, 2.4, 0, 'reif', .06); w.pop()
    w.at(5.5, 0, -4, ry=.5); w.loft([[(x, y * 1.0 + 1.6, z) for x, y in ngon(1.5 * e, 1.1 * e, 20, 3)] for z, e in ((-4.2, .5), (-3.6, .85), (-1, 1), (2, 1), (3.6, .8), (4.4, .4))], 'hull', 1, .05, tints=('hull', 'hull2', 'ochre')); w.box(2.1, 1.0, 1.9, 0, 3.0, 1.0, 'dark', .16); w.box(2.2, .2, 2.0, 0, 3.6, 1.0, 'reif', .06)
    for s in (-1, 1): w.tube([(s * 1.7, .35, -4.6), (s * 1.7, 0, -3.6), (s * 1.7, 0, 3.4), (s * 1.7, .9, 4.8)], .17, 'steel', 8); [w.beam((s * 1.7, 0, z), (s * 1.0, 1.1, z), .14, .2, 'iron', .02) for z in (-2.6, 0, 2.4)]; put(w, w.lathe([(.5, 0), (.62, .2), (.62, 1.8), (.42, 2.3), (.34, 1.9)], 'iron', 20), (s * 1.0, 1.9, -3.4), Euler((-PI / 2, 0, 0)).to_matrix().to_4x4())
    w.pop(); w.at(2, 0, 5, ry=.2); w.junk(-2.4, 2.4, -2, 2, 0, 14, ('ochre', 'hull2', 'iron', 'segel'), 1.5); w.box(4.4, .16, 3.6, 0, 2.0, 0, 'segel2', .05, .08, 0, .05); [w.beam((x, -.2, z), (x, 2.0, z), .1, .1, 'steel', 0) for x in (-2, 2) for z in (-1.6, 1.6)]; w.pop()
    w.lathe([(.75, 0), (.8, .1), (.8, 1.2), (.7, 1.25), (.66, .9), (0, .9)], 'iron', 22).matrix_world = w.m[-1] @ Matrix.Translation((-1.5, 0, 0)); w.lathe([(.62, .95), (.4, 1.7), (.12, 2.4), (0, 2.5)], 'warm', 11, mod=lambda a, i: 1 + .2 * math.sin(a * 4 + i)).matrix_world = w.m[-1] @ Matrix.Translation((-1.5, 0, 0))
    w.beam((8, -.5, 8), (8, 9.5, 8), .2, .2, 'steel', .02); [w.beam((8 - q, 7.4 + q * .3, 8), (8 + q, 7.4 + q * .3, 8), .07, .07, 'steel', 0) for q in (1.6, 1.2, .8)]; put(w, w.lathe([(0, 0), (.9, .3), (1.1, .5), (.86, .36), (0, .1)], 'hull2', 24), (8.2, 8.6, 8), Euler((0, 0, -1.1)).to_matrix().to_4x4()); [w.rope((8, 8.8, 8), (8 + 4 * math.cos(a), -.2, 8 + 4 * math.sin(a)), .1, .03, 'steel', 5) for a in (.4, 2.5, 4.6)]; put(w, w.lathe([(.16, 0), (.22, .2), (0, .5)], 'alarm', 10), (8, 9.5, 8)); return w


def fahnenmast():
    """Fahnenmast, 15 m: Steinfuss, geneigter Mast mit Eisenringen, oben eine Seiltrommel fuer die Fahnenleinen."""
    w = Work(643); y = sockel(w, 2.6, 7, 2); w.tube([(0, y - .3, 0), (.1, 6, 0), (.35, 11, 0), (.8, 15, 0)], [.42, .36, .28, .2], 'schiefer2', 12)
    for q, x in ((4, .06), (7.5, .16), (11, .35)): put(w, w.lathe([(.3, -.16), (.5, -.16), (.5, .16), (.3, .16)], 'kupfer', 16), (x, q, 0))
    put(w, w.lathe([(.2, -.5), (.62, -.5), (.62, -.36), (.4, -.3), (.4, .3), (.62, .36), (.62, .5), (.2, .5)], 'brass', 22), (.8, 14.6, 0), UPX); w.lathe([(.5, 15.2), (.3, 15.5), (0, 15.6)], 'reif', 14).matrix_world = w.m[-1] @ Matrix.Translation((.8, 0, 0)); laterne(w, .2, 8.0, .9, .9); w.beam((.2, 9.6, 0), (.2, 9.6, 1.0), .12, .12, 'iron', .02); return w


# ---------------------------------------------------------------- Formen aus Eis fuer Hoehlen und Stollen
def eissaeule():
    """Eissaeule, 26 m, gewachsen aus Tropfwasser: Wuelste, Laengsrippen, oben und unten breit, ein Kranz duenner Nachbarn."""
    w = Work(653); R = w.r; H = 26
    def eine(x, z, k, ph):
        prof = []
        for j in range(91): t = j / 90; y = -2 + (H + 2) * t; prof.append((k * (.95 + 2.3 * math.exp(-(y + 2) / 2.6) + 3.0 * math.exp(-(H - y) / 3.4) + .16 * math.sin(y * 1.9 + ph) + .1 * math.sin(y * 4.3 + ph * 2) + .3 * math.sin(y * .45 + ph)), y))
        put(w, w.lathe(prof, 'eis', 72, mod=lambda a, i: 1 + .13 * math.cos(a * 7 + i * .06 + ph) * abs(math.sin(i * .03 + 1)) + .07 * math.cos(a * 15 - i * .11) + .05 * math.cos(a * 3 + ph)), (x, 0, z))
    eine(0, 0, 1, 1.3); eine(2.4, 1.7, .42, 4.1); eine(-1.9, 2.3, .3, 2.2)
    for k in range(26): a = R.uniform(0, 2 * PI); q = R.uniform(1.8, 5.6); h = R.uniform(1.5, 8) * (1.2 - q / 8); r = .12 + h * .045; put(w, w.lathe([(r * 1.6, .6), (r, 0), (r * .8, -h * .3), (r * .5, -h * .62), (r * .2, -h * .9), (0, -h)], 'eis', 11, mod=lambda a, i: 1 + .12 * math.sin(a * 3 + i * 1.7)), (math.cos(a) * q, H, math.sin(a) * q))
    for k in range(12): a = R.uniform(0, 2 * PI); q = R.uniform(2.6, 5); h = R.uniform(.6, 2.6); r = .3 + h * .2; put(w, w.lathe([(r * 1.4, -.6), (r, 0), (r * .72, h * .4), (r * .4, h * .8), (0, h)], 'eis', 13, mod=lambda a, i: 1 + .1 * math.sin(a * 4 + i)), (math.cos(a) * q, -1.0, math.sin(a) * q))
    return w


def eisvorhang():
    """Eisvorhang, 16 m breit, 12 m hoch: gefaltete Bahn aus gefrorenem Sickerwasser, unten in Zapfen. Haengt vor einer Wand (Wand bei x = 0, Bahn bei +x)."""
    w = Work(659); R = w.r; U, W2 = 110, 40; bm = T.bmesh.new(); rows = []
    fold = lambda u, v: .75 * math.sin(u * 21 + 1.3 * math.sin(v * 3)) * (.35 + .65 * v) + .4 * math.sin(u * 47 + 2) * v + .5 * math.sin(u * 6.5)
    low = [6.5 + 4.2 * abs(math.sin(u * 5.3 + .7)) ** .7 + 1.2 * math.sin(u * 33) for u in (i / U for i in range(U + 1))]
    for side in (1, -1):
        g = []
        for i in range(U + 1):
            u = i / U; col = []
            for j in range(W2 + 1): v = j / W2; th = (1.0 * (1 - v) ** .6 + .09) * min(1, 6 * u, 6 * (1 - u)); col.append(bm.verts.new((1.5 + 1.2 * math.sin(v * 1.5) + fold(u, v) + side * th * .5, -v * low[i], (u - .5) * 16)))
            g.append(col)
        for i in range(U):
            for j in range(W2): f = (g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]); bm.faces.new(f if side > 0 else f[::-1])
        rows.append(g)
    a, b = rows
    for i in range(U): bm.faces.new((a[i][W2], a[i + 1][W2], b[i + 1][W2], b[i][W2])); bm.faces.new((a[i + 1][0], a[i][0], b[i][0], b[i + 1][0]))
    w.add(bm, 'eis', 0)
    for i in range(2, U - 1, 2): u = i / U; h = R.uniform(.5, 3.6) * (1 if R.random() < .6 else .4); r = .09 + h * .035; put(w, w.lathe([(r * 1.3, .5), (r, 0), (r * .74, -h * .35), (r * .4, -h * .7), (0, -h)], 'eis', 9), (1.5 + 1.2 * math.sin(1.5) + fold(u, 1), -low[i] + .2, (u - .5) * 16))
    w.lathe([(3.2, .9), (3.0, -.2), (2.0, -.9), (0, -1.1)], 'eis', 30, mod=lambda a, i: 1 + .2 * math.sin(a * 3 + i)).matrix_world = w.m[-1] @ Matrix.Translation((0, 0, 0)) @ Matrix.Diagonal((.9, 1, 2.8, 1)); return w


def zapfenfeld():
    """Zapfenfeld fuer die Decke, 9 m: siebzig Eiszapfen aller Laengen auf einem Wulst."""
    w = Work(661); R = w.r; w.lathe([(5.2, .9), (4.8, .1), (3.4, -.35), (1.6, -.55), (0, -.6)], 'eis', 54, mod=lambda a, i: 1 + .14 * math.sin(a * 3 + 1 + i) + .08 * math.sin(a * 7 - i * 2))
    for k in range(70):
        a = R.uniform(0, 2 * PI); q = 4.6 * R.random() ** .62; h = R.uniform(.7, 6.6) * (1.12 - q / 7.5) * (1 if R.random() < .55 else .42); r = .1 + h * .052; ph = R.uniform(0, 6)
        put(w, w.lathe([(r * 1.9, .55), (r * 1.15, .05), (r * .98, -h * .14), (r * .86, -h * .3), (r * .7, -h * .47), (r * .52, -h * .63), (r * .34, -h * .79), (r * .15, -h * .93), (0, -h)], 'eis', 13, mod=lambda a, i, p=ph: 1 + .1 * math.sin(a * 3 + p + i * 1.3) + .06 * math.sin(i * 2.6 + p)), (math.cos(a) * q, -.3, math.sin(a) * q), Euler((R.uniform(-.05, .05), 0, R.uniform(-.05, .05))).to_matrix().to_4x4())
    return w


def eisbruch():
    """Bruchbloecke: von der Decke gestuerztes Eis, Splitter und Grus."""
    w = Work(673); R = w.r
    for k in range(22):
        q = (R.uniform(1.7, 3.0) if k < 5 else R.uniform(.5, 1.5)); a = R.uniform(0, 2 * PI); d = R.uniform(0, 1.6) if k < 3 else R.uniform(1.8, 5.2); bm = T.bmesh.new()
        for _ in range(16): v = V((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized() * R.uniform(.8, 1.05); bm.verts.new((v.x * q * 1.25, v.y * q * .85, v.z * q))
        T.bmesh.ops.convex_hull(bm, input=bm.verts[:]); T.bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); o = w.add(bm, 'eis', .06 * q, 2, .3); put(w, o, (math.cos(a) * d, q * .36 - .3, math.sin(a) * d * 1.3), Euler((R.uniform(-.6, .6), R.uniform(0, 6), R.uniform(-.6, .6))).to_matrix().to_4x4())
    w.lathe([(6.2, -.8), (4.6, -.1), (2.4, .35), (0, .5)], 'reif', 40, mod=lambda a, i: 1 + .16 * math.sin(a * 3 + i) + .1 * math.sin(a * 7)); return w


def kultnische():
    """Kultnische in der Hoehlenwand: Steinrahmen, drei Stufen, eine kleine Figur vor Licht, Opferschalen (Wand bei x = 0, Bahn bei +x)."""
    w = Work(677)
    for k, (d, h) in enumerate(((4.4, -.9), (3.4, -.2), (2.5, .45))): w.box(d, 1.1, 9 - k * 1.3, d / 2 - .8, h, 0, ('schiefer', 'schiefer2')[k % 2], .1)
    w.box(2.2, 9.6, 9.4, -.7, 5.2, 0, 'schiefer', .2); w.box(1.2, 7.0, 5.0, .2, 4.9, 0, 'dark', .1); w.box(.3, 6.2, 4.2, .72, 4.8, 0, 'warm', .06)
    for s in (-1, 1): saeule(w, 1.3, s * 3.3, 7.8, .55, 0, 0, 1.0); laterne(w, 2.0, 6.6, s * 2.0, .95); w.lathe([(.3, 1.1), (.62, 1.5), (.7, 1.8), (.56, 1.8), (0, 1.5)], 'iron', 18).matrix_world = w.m[-1] @ Matrix.Translation((2.0, 0, s * 2.4)); w.lathe([(.5, 1.7), (.3, 2.2), (0, 2.8)], 'warm', 9).matrix_world = w.m[-1] @ Matrix.Translation((2.0, 0, s * 2.4))
    w.box(2.6, 1.0, 9.8, .9, 9.6, 0, 'schiefer2', .14); w.slab([(-5.2, 0), (5.2, 0), (0, 2.6)], 2.0, 'schiefer', .12, Matrix.Translation((.7, 10.1, 0)) @ Euler((0, PI / 2, 0)).to_matrix().to_4x4()); put(w, w.lathe([(.9, 0), (.9, .14), (.7, .2), (.62, .05), (.2, .05), (.2, .2), (0, .26)], 'brass', 26), (1.75, 10.95, 0), Euler((0, 0, -PI / 2)).to_matrix().to_4x4())
    w.loft([[(1.5 + x, y, z) for x, z in ngon(a, b, 24, 2.3)] for y, a, b in ((1.0, .9, 1.3), (1.5, .85, 1.25), (3.0, .6, .85), (4.2, .5, .95), (4.7, .32, .4))], 'schiefer2', 0, .04); w.loft([[(1.5 + x, y, z) for x, z in ngon(a, a, 20, 2.3)] for y, a in ((4.6, .28), (5.0, .48), (5.5, .5), (5.9, .36), (6.1, .1))], 'horn2', 0, .03)
    zapfen(w, (2.1, 9.1, -4.6), (2.1, 9.1, 4.6), 26, .4, 2.2, .1); w.box(3.2, .16, 8.6, 1.0, .02, 0, 'reif', .05); return w


# ---------------------------------------------------------------- Heulerschlucht: dieselben Aufgaben, eigene Bauart aus Schiefer, Hornkeramik und Segeltuch
def windkloster():
    """Windkloster, 54 m: drei runde Trommeln mit Hornrippen und weiten Segeldaechern, zwei Rufhoerner ueber der Treppe, oben ein Fluegelrad. Front bei +x."""
    w = Work(683); R = w.r; tn = ('schiefer', 'schiefer2', 'schiefer')
    w.loft([[(x, y, z) for x, z in ngon(q, q, 44, 2.3)] for y, q in ((-16, 23.6), (-9, 22.6), (-3, 21.6), (2, 20.7), (5, 20.2))], 'schiefer', 1, .06, tints=tn, gap=.13, deep=.1); w.lathe([(20.3, 4.9), (20.0, 5.3), (18.6, 5.46), (0, 5.5)], 'reif', 60); stufen(w, 40, 19, -7, 5.2, 0, 9, 26)
    for k, (r, y0, y1) in enumerate(((15.2, 5.2, 16.5), (10.8, 20.2, 29.8), (6.9, 33.2, 42.4))):
        w.loft([[(x, y0 + (y1 - y0) * j / 6, z) for x, z in ngon(r * (1 - .055 * j / 6), r * (1 - .055 * j / 6), 52, 2)] for j in range(7)], 'schiefer', 1, .05, tints=tn, gap=.1, deep=.08); n = (18, 14, 10)[k]
        for y, e in ((y0 + .5, 1.03), (y1 - .5, .975)): w.lathe([(r * e, -.28), (r * e + .3, -.24), (r * e + .3, .24), (r * e, .28)], 'kupfer', 64).matrix_world = w.m[-1] @ Matrix.Translation((0, y, 0))
        for j in range(n):
            a = 2 * PI * j / n; c, s = math.cos(a), math.sin(a); f = lambda q, y: (c * q, y, s * q)
            w.tube([f(r * 1.2, y0 - .7), f(r * 1.13, y0 + 1.6), f(r * 1.04, (y0 + y1) / 2), f(r * 1.05, y1 - .8), f(r * 1.3, y1 + .45)], [.52, .46, .36, .34, .24], 'horn', 11)
            b = a + PI / n; w.at(math.cos(b) * r * .985, y0 + (y1 - y0) * .58, math.sin(b) * r * .985, ry=-b); w.box(.6, 3.5, 1.7, 0, 0, 0, 'iron', .1); w.box(.66, 3.0, 1.2, 0, 0, 0, 'warm' if R.random() < .62 else 'dark', .05); w.beam((.36, -1.5, 0), (.36, 1.5, 0), .09, .09, 'iron', 0); w.beam((.36, .4, -.6), (.36, .4, .6), .08, .08, 'iron', 0); w.box(1.0, .16, 2.2, .1, 1.95, 0, 'reif', .04); w.pop()
        w.lathe([(r * .62, y1 + 3.9), (r * .9, y1 + 2.35), (r * 1.2, y1 + 1.0), (r * 1.4, y1 + .42), (r * 1.41, y1 + .2), (r * 1.25, y1 + .42), (r * .9, y1 + .8), (r * .6, y1 + .9)], 'segel', 90, mod=lambda a, i, n=n: 1 + (.045 * math.cos(a * n) if 1 < i < 6 else 0)); w.lathe([(r * .6, y1 + 4.05), (r * .88, y1 + 2.56), (r * 1.14, y1 + 1.32), (r * 1.22, y1 + 1.04)], 'reif', 80, mod=lambda a, i, n=n: 1 + (.05 * math.sin(a * 5) + .03 * math.cos(a * n) if i > 1 else 0))
        for j in range(34): a = R.uniform(0, 2 * PI); h = R.uniform(.4, 2.1); put(w, w.lathe([(.11, .1), (.09, -.3 * h), (.05, -.7 * h), (0, -h)], 'eis', 7), (math.cos(a) * r * 1.385, y1 + .25, math.sin(a) * r * 1.385))
    w.lathe([(4.2, 46.2), (3.0, 47.2), (1.1, 48.4), (.8, 51), (.8, 53)], 'schiefer2', 30)
    for k in range(10): a = k * PI / 5; w.at(math.cos(a) * 3.1, 51.2, math.sin(a) * 3.1, ry=-a, rx=.5); w.slab([(-2.3, -.7), (2.6, -1.0), (3.0, 1.1), (-2.2, .8)], .12, ('segel', 'segel2')[k % 2], .03); w.beam((-2.4, 0, 0), (2.8, 0, 0), .16, .16, 'iron', .02); w.pop()
    w.tube([(0, 53, 0), (0, 57, 0)], [.2, .06], 'steel', 8); put(w, w.lathe([(.3, 0), (.42, .2), (.42, .6), (0, .9)], 'alarm', 12), (0, 56.6, 0))
    for s in (-1, 1):
        pts = bogen((13, 8, s * 6.5), (20, 8.4, s * 7), (26, 11, s * 8), (33, 16, s * 9.4), 16); w.tube(pts, [.42 + .5 * (i / 16) ** 2.2 for i in range(17)], 'horn', 18); d = (pts[-1] - pts[-2]).normalized(); put(w, w.lathe([(.9, -.2), (1.2, .5), (1.9, 1.3), (2.5, 1.7), (2.3, 1.6), (1.1, .5), (.6, -.4)], 'brass', 30), pts[-1], V((0, 1, 0)).rotation_difference(d).to_matrix().to_4x4())
        for i in (4, 9, 13): d = (pts[i + 1] - pts[i - 1]).normalized(); flansch(w, pts[i], .5 + .4 * (i / 16) ** 2, V((0, 1, 0)).rotation_difference(d).to_matrix().to_4x4(), 'kupfer'); w.beam(pts[i] + V((0, -.4, 0)), (pts[i].x, -6 if pts[i].x > 20 else 4, pts[i].z), .34, .34, 'iron', .04)
        w.at(-3, 24.5, s * 13.2, ry=.2 * s); zelle(w, 7, 2.4, 5 + s); w.pop(); [w.beam((-3 + q, 20.5, s * 10.4), (-3 + q, 22.6, s * 13.4), .4, .5, 'horn2', .06) for q in (-1.6, 1.6)]
    w.box(3.2, 8, 7.4, 14.2, 9.2, 0, 'schiefer2', .2); w.box(3.5, 6, 4.4, 14.4, 8.2, 0, 'dark', .1); w.box(3.6, 5.2, .46, 14.44, 7.8, 0, 'warm', .04); w.slab([(-4.8, 0), (4.8, 0), (0, 3.2)], 3.8, 'segel', .1, Matrix.Translation((14.4, 13.2, 0)) @ Euler((0, PI / 2, 0)).to_matrix().to_4x4()); laterne(w, 16.6, 10.2, 2.5, 1.6); laterne(w, 16.6, 10.2, -2.5, 1.6); return w


def windschrein():
    """Windschrein, 12 m: zwei gekreuzte Hornstosszaehne, dazwischen drei Wickeltrommeln auf einer Achse, die der Wind dreht, Laterne unter einem Segelhut."""
    w = Work(691)
    for k, (q, y) in enumerate(((4.2, -6), (3.3, -.1), (2.5, .8))): w.loft([[(x, yy, z) for x, z in ngon(q * e, q * e, 11 + 3 * k, 2.4, .3 * k)] for yy, e in ((y, 1), (y + (6.3 if k == 0 else .85), .97), (y + (6.5 if k == 0 else 1.02), .92))], ('schiefer', 'schiefer2')[k % 2], 0, .1); w.loft([[(x, yy, z) for x, z in ngon(q * e, q * e, 22, 2.4)] for yy, e in ((y + (6.5 if k == 0 else 1.0), .93), (y + (6.66 if k == 0 else 1.14), .88), (y + (6.7 if k == 0 else 1.18), .7))], 'reif', 0, 0)
    for s in (1, -1): z = bogen((s * 2.4, 1.2, .3 * s), (s * 4.0, 5.2, .3 * s), (s * 1.8, 9.6, -.2 * s), (-s * 1.5, 12.2, -.4 * s), 18); w.loft(quer(z, lambda q: .58 - .44 * q, lambda q: .46 - .34 * q, 14, 2.3), 'horn', 1, .02, tints=('horn', 'horn2', 'horn'), gap=.05, deep=.03); [put(w, w.lathe([(.5 - .1 * j, -.14), (.66 - .1 * j, -.14), (.66 - .1 * j, .14), (.5 - .1 * j, .14)], 'kupfer', 16), z[i], V((0, 1, 0)).rotation_difference((z[i + 1] - z[i - 1]).normalized()).to_matrix().to_4x4()) for j, i in enumerate((3, 8, 13))]
    w.tube([(0, 1.6, 0), (0, 9.4, 0)], .12, 'steel', 10)
    for (r, y0, y1), m in zip(((1.3, 2.2, 4.1), (1.05, 4.5, 6.0), (.8, 6.4, 7.6)), ('brass', 'kupfer', 'patina')): w.lathe([(.12, y0), (r, y0), (r * 1.08, y0 + .1), (r * 1.08, y0 + .26), (r, y0 + .34), (r, y1 - .34), (r * 1.08, y1 - .26), (r * 1.08, y1 - .1), (r, y1), (.12, y1)], m, 72, mod=lambda a, i: 1 + (.045 * (1 if math.cos(a * 12) > .2 else 0) if 3 < i < 6 else 0)); [w.slab([(0, 0), (.62, .06), (.7, .5), (0, .62)], .05, 'segel', .01, Matrix.Translation((math.cos(a) * r, (y0 + y1) / 2 - .3, math.sin(a) * r)) @ Euler((0, -a, 0)).to_matrix().to_4x4()) for a in (k * PI / 2 for k in range(4))]
    laterne(w, 0, 8.6, 0, 1.0); w.lathe([(0, 10.6), (.5, 10.3), (1.4, 9.7), (1.7, 9.5), (1.5, 9.5), (0, 10.0)], 'segel', 32, mod=lambda a, i: 1 + .04 * math.cos(a * 8)); w.lathe([(0, 10.75), (.5, 10.45), (1.2, 10.0)], 'reif', 24); w.junk(-2.2, 2.2, 2.0, 2.8, 1.9, 5, ('schiefer2', 'iron', 'kupfer'), .5); return w


def steinhorn():
    """Steintier der Schlucht, 17 m: ein zottiger Kletterer mit eingerollten Hoernern auf hohem Sockel, Laterne am Hals. Blickt nach +x."""
    w = Work(701); R = w.r; tn = ('schiefer', 'schiefer2', 'schiefer'); mauer(w, 18, 11, -9, 2, .94, 4); w.loft([[(a, y, b) for a, b, _ in eck(16.8, 10.2, q, 40)] for y, q in ((2, 1), (2.3, .97), (2.36, .9))], 'reif', 0, 0)
    for x in (-4.6, 3.8):
        for s in (-1, 1): leg = bogen((x, 2, s * 2.7), (x - .3, 4.4, s * 2.8), (x + .4, 6.4, s * 2.6), (x, 8.8, s * 1.9), 8); w.loft(quer(leg, lambda q: .95 + .8 * q, lambda q: .85 + .7 * q, 14, 2.4), 'schiefer', 1, .04, tints=tn, gap=.08); w.box(2.6, .9, 2.1, x + .3, 2.4, s * 2.7, 'schiefer2', .2)
    secs = []
    for j in range(17): t = j / 16; q = math.sin(PI * (.06 + .9 * t)) ** .62; secs.append([(-7.0 + 12.6 * t, 9.7 + 1.5 * t + 2.9 * q * y * (1 + .035 * math.cos(math.atan2(z, y) * 13 + t * 9)), 2.7 * q * z * (1 + .035 * math.cos(math.atan2(z, y) * 13 + t * 9))) for y, z in ngon(1, 1, 40, 2.2)])
    w.loft(secs, 'schiefer', 1, .04, tints=tn, gap=.09, deep=.08)
    for j in range(70):  # Zotteln an Bauch und Flanken
        t = R.uniform(.06, .94); s = R.choice((-1, 1)); q = math.sin(PI * (.06 + .9 * t)) ** .62; L = R.uniform(1.4, 3.8); p = V((-7.0 + 12.6 * t, 9.7 + 1.5 * t - 1.6 * q * R.uniform(.2, 1), s * 2.62 * q)); w.tube([p, p + V((-.1, -L * .4, s * .22)), p + V((-.3, -L * .75, s * .16)), p + V((-.5, -L, 0))], [.36, .34, .22, .05], ('schiefer', 'schiefer2')[j % 2], 7)
    neck = bogen((4.2, 11.4, 0), (6.4, 12.4, 0), (7.6, 14.2, 0), (8.6, 15.2, 0), 8); w.loft(quer(neck, lambda q: 2.3 - .8 * q, lambda q: 2.2 - .8 * q, 22, 2.3), 'schiefer', 1, .04, tints=tn, gap=.08); kopf = bogen((8.0, 15.5, 0), (9.4, 15.7, 0), (11.0, 14.6, 0), (12.2, 13.2, 0), 8); w.loft(quer(kopf, lambda q: 1.6 - .85 * q, lambda q: 1.5 - .75 * q, 22, 2.5), 'schiefer2', 0, .05)
    for s in (-1, 1):
        pts = []; rr = []
        for i in range(46): t = i / 45; a = .9 + 7.4 * t; q = 3.0 * (1 - .62 * t); pts.append((7.4 + q * math.cos(a) * .95, 15.0 + q * math.sin(a), s * (1.2 + 3.1 * t ** .8))); rr.append((.98 * (1 - t) ** .75 + .1) * (1 + .09 * math.sin(i * 2.1)))
        w.tube(pts, rr, 'horn', 18); w.box(.34, .3, .62, 10.35, 15.25, s * 1.06, 'warm', .06, 0, -.35 * s, -.5); w.slab([(0, 0), (1.5, .3), (1.9, -.3), (.3, -.7)], .3, 'schiefer2', .08, Matrix.Translation((7.4, 15.3, s * 1.5)) @ Euler((0, s * .9 + (PI if s < 0 else 0) * 0, 0)).to_matrix().to_4x4())
    w.loft([[(-6.4 + 11.4 * t, 9.72 + 1.5 * t + 2.98 * math.sin(PI * (.06 + .9 * t)) ** .62 * (1 - .16 * abs(q) ** 2) + (.0 if abs(q) > .9 else .16), 1.9 * q * math.sin(PI * (.06 + .9 * t)) ** .62) for q in (-1, -.8, -.5, 0, .5, .8, 1, .5, 0, -.5)] for t in (j / 12 for j in range(13))], 'reif', 0, 0)
    w.tube([(6.6 + 1.9 * math.cos(a) * .5, 12.6 - 1.9 * math.cos(a) * .7, 2.1 * math.sin(a)) for a in (k / 20 * 2 * PI for k in range(21))], .2, 'brass', 9); laterne(w, 7.9, 9.7, 0, 1.5); zapfen(w, (-4, 7.2, -2.5), (3, 7.4, -2.5), 9, .4, 1.5); zapfen(w, (-4, 7.2, 2.5), (3, 7.4, 2.5), 9, .4, 1.5); w.junk(6, 8.6, -4, 4, 2.2, 6, ('schiefer2', 'schiefer', 'iron'), 1.1); return w


def bogenruine():
    """Bogenruine: zwei gebrochene Hornrippen eines alten Tors, Truemmer im Schnee, eine gefallene Glocke, Klangroehren am Stumpf."""
    w = Work(709); R = w.r; tn = ('horn', 'horn2', 'horn')
    for a, cut in ((bogen((-12, -2, 0), (-15, 11, 0), (-10, 21, 0), (-1, 23.5, 0), 26), 22), (bogen((13, -2, 1.5), (15.5, 7, 1.5), (13, 13, 1.5), (8, 15.5, 1.5), 20), 16), (bogen((-11.5, -2, 5), (-14, 7, 5.4), (-11.5, 12, 5.6), (-8, 14, 5.6), 16), 11)):
        w.loft(quer(a[:cut], lambda q: 1.5 - .5 * q, lambda q: 1.25 - .4 * q, 16, 2.5), 'horn', 1, .04, tints=tn, gap=.09, deep=.08); d = (a[cut - 1] - a[cut - 2]).normalized(); put(w, w.lathe([(.95, -.1), (.8, .5), (.4, .9), (0, .5)], 'horn2', 9, mod=lambda q, i: 1 + .3 * math.sin(q * 3 + i)), a[cut - 1], V((0, 1, 0)).rotation_difference(d).to_matrix().to_4x4())
        for i in (4, 9, 14):
            if i < cut - 1: d = (a[i + 1] - a[i - 1]).normalized(); put(w, w.lathe([(1.3, -.3), (1.75, -.3), (1.75, .3), (1.3, .3)], 'kupfer', 24), a[i], V((0, 1, 0)).rotation_difference(d).to_matrix().to_4x4())
    for x, z, q in ((-12, 0, 3.6), (13, 1.5, 3.4), (-11.5, 5.2, 2.8)): w.loft([[(x + a, y, z + b) for a, b in ngon(q * e, q * e, 10, 2.8, .3)] for y, e in ((-7, 1.05), (.9, 1), (1.3, .93))], 'schiefer', 0, .12); w.loft([[(x + a, y, z + b) for a, b in ngon(q * e, q * e, 24, 2.4)] for y, e in ((1.25, .94), (1.45, .88), (1.5, .7))], 'reif', 0, 0)
    for k, (x, z, a, L) in enumerate(((-3, 7, .5, 9), (4, -5, 2.1, 7), (6, 6, -.6, 6), (-5, -6, 1.2, 5))): w.at(x, .3, z, ry=a, rz=.12 * (-1) ** k, rx=.1); g = bogen((-L / 2, 0, 0), (-L / 5, .9, .5), (L / 5, 1.0, .5), (L / 2, .1, 0), 9); w.loft(quer(g, lambda q: 1.15 - .2 * q, lambda q: 1.0 - .2 * q, 14, 2.5), 'horn2', 1, .04, tints=('horn2', 'horn', 'horn2'), gap=.08); w.pop()
    w.at(1.5, 1.7, 1.0, rz=1.25, ry=.7); w.lathe([(0, 3.4), (.9, 3.3), (1.5, 2.6), (1.8, 1.4), (2.5, .2), (2.75, -.1), (2.5, -.1), (1.6, 1.3), (1.3, 2.4), (0, 2.9)], 'patina', 44, mod=lambda q, i: 1 + (.012 * math.cos(q * 14))); w.lathe([(.4, 3.3), (.5, 3.9), (.2, 4.2), (0, 4.1)], 'iron', 14); w.pop()
    for k in range(9): x = -11.2 + k * 1.05; y = 20.6 + k * .28 - .02 * (k - 4) ** 2; w.rope((x, y, 0), (x, y - 1.2, 0), 0, .035, 'steel', 2); put(w, w.lathe([(.12, 0), (.17, -.06), (.17, -1.4 - .5 * (k % 3)), (.12, -1.5 - .5 * (k % 3))], ('kupfer', 'patina', 'horn2')[k % 3], 12), (x, y - 1.2, 0))
    for x, z, r in ((-3, 5, 6), (5, -3, 6.4), (10, 5, 4.6), (-7, -5, 5), (0, 0, 5)): w.lathe([(r, -1.7), (r * .8, -.6), (r * .5, .1), (r * .2, .5), (0, .55)], 'reif', 30, mod=lambda a, i, s=x: 1 + .16 * math.sin(a * 2 + s) + .09 * math.sin(a * 5 + s * 2)).matrix_world = w.m[-1] @ Matrix.Translation((x, 0, z))
    zapfen(w, (-13.6, 9, 0), (-9, 19, 0), 14, .4, 1.8); w.at(3, 0, 9, ry=.4); w.box(1.5, 1.1, 1.1, 0, .3, 0, 'ochre', .1); laterne(w, 1.6, 1.2, .3, 1.0); w.beam((1.6, -.5, .3), (1.6, 2.7, .3), .1, .1, 'iron', .01); w.pop(); return w


def gleiterlager():
    """Lager der Gleiterflieger: zwei Firstzelte hinter Windschirmen, ein Gleiter auf Kufen, Kisten, ein kleines Windrad."""
    w = Work(719); R = w.r
    for x, z, a, L, m in ((-6, -6.5, .25, 9.5, 'segel2'), (-7.5, 6, -.2, 8, 'segel')):
        w.at(x, 0, z, ry=a); w.slab([(-3.4, -.5), (3.4, -.5), (3.0, .7), (.12, 4.9), (-.12, 4.9), (-3.0, .7)], L, m, .08); [w.slab([(s * .1, 5.0), (s * 1.9, 2.3), (s * 1.8, 2.15), (s * .1, 4.86)], L * .96, 'reif', .03) for s in (-1, 1)]; w.tube([(0, 4.95, -L / 2 - .7), (0, 4.95, L / 2 + .7)], .11, 'horn', 9)
        for s in (-1, 1): w.box(2.0, 2.4, .16, 0, .9, s * (L / 2 + .02), 'dark', .05); w.box(1.2, 1.7, .2, 0, .7, s * (L / 2 + .03), 'warm', .04); [w.rope((0, 4.9, s * (L / 2 + .5)), (q, -.3, s * (L / 2 + 3.6)), .1, .035, 'rubber', 5) for q in (-1.6, 1.6)]
        w.pop()
    for k in range(5):  # Windschirm
        a = PI * .72 + k * .33; b = a + .33; p, q = V((math.cos(a) * 13.5, 0, math.sin(a) * 13.5)), V((math.cos(b) * 13.5, 0, math.sin(b) * 13.5)); w.beam(p + V((0, -1, 0)), p + V((0, 4.4, 0)), .24, .24, 'horn2', .04); w.loft([[p.lerp(q, t) + V((-math.cos(a) * .7 * math.sin(PI * t) * math.sin(PI * h) + e, 4.1 * h + .1, -math.sin(a) * .7 * math.sin(PI * t) * math.sin(PI * h))) for h, e in ((0, 0), (.25, 0), (.5, 0), (.75, 0), (1, 0), (1, .07), (.75, .07), (.5, .07), (.25, .07), (0, .07))] for t in (i / 8 for i in range(9))], ('segel', 'segel2')[k % 2], 0, 0)
    w.at(5.5, 1.5, -1, ry=.35, rz=.03); w.loft([[(x, y, z) for x, y in ngon(.85 * e, .75 * e, 18, 2.4)] for z, e in ((-4, .16), (-3, .6), (-1, 1), (1.4, 1), (3, .7), (4, .3))], 'hull', 1, .04, tints=('hull', 'hull2', 'ochre')); w.box(1.1, .6, 1.6, 0, .75, .8, 'dark', .16)
    for s in (-1, 1): w.slab([(s * .7, -.9), (s * 7.4, -2.1), (s * 7.8, -1.1), (s * .7, 1.5)], .13, 'segel', .03, Matrix.Translation((0, .5, .4)) @ Euler((PI / 2, 0, s * .06)).to_matrix().to_4x4()); w.slab([(s * 1, -.2), (s * 7, -1.2), (s * 7.2, -.8), (s * 1, .8)], .08, 'reif', .02, Matrix.Translation((0, .62, .4)) @ Euler((PI / 2, 0, s * .06)).to_matrix().to_4x4()); w.tube([(s * 1.1, -1.2, -2.6), (s * 1.1, -1.5, -2), (s * 1.1, -1.5, 2.2), (s * 1.1, -1.0, 3)], .1, 'steel', 7); [w.beam((s * 1.1, -1.5, q), (s * .5, -.4, q), .1, .1, 'iron', .01) for q in (-1.5, 1.6)]
    w.pop(); w.at(1.5, 0, 6.5, ry=.5); w.junk(-2.4, 2.4, -2, 2, 0, 13, ('ochre', 'hull2', 'iron', 'segel'), 1.4); w.pop(); w.lathe([(.75, 0), (.8, .1), (.8, 1.1), (.7, 1.15), (.66, .8), (0, .8)], 'iron', 22).matrix_world = w.m[-1] @ Matrix.Translation((-.6, 0, .6)); w.lathe([(.62, .85), (.4, 1.6), (.12, 2.3), (0, 2.4)], 'warm', 11, mod=lambda a, i: 1 + .2 * math.sin(a * 4 + i)).matrix_world = w.m[-1] @ Matrix.Translation((-.6, 0, .6))
    w.tube([(9, -.5, 7), (9.1, 5, 7), (9, 10, 7)], [.2, .16, .11], 'horn', 10); put(w, w.lathe([(0, -.5), (.4, -.3), (.44, .3), (0, .7)], 'iron', 16), (9, 10.2, 7), UPX)
    for k in range(3): w.at(9, 10.2, 7.55, rz=k * 2 * PI / 3 + .3); w.slab([(-.12, .2), (.3, .5), (.36, 3.0), (.1, 3.3), (-.14, 2.9)], .07, 'segel2', .02); w.pop()
    return w


def hornmast():
    """Hornmast, 15 m: Schieferfuss, geschwungener Mast aus Hornkeramik mit Kupferringen, oben eine Umlenkrolle fuer die Fahnenleinen."""
    w = Work(727); y = sockel(w, 2.4, 7, 2); z = bogen((0, y - .4, 0), (-1.8, 6, 0), (-1.5, 11.5, 0), (.8, 15.0, 0), 22); w.loft(quer(z, lambda q: .62 - .42 * q, lambda q: .56 - .38 * q, 14, 2.3), 'horn', 1, .02, tints=('horn', 'horn2', 'horn'), gap=.05, deep=.03)
    for i in (4, 9, 14, 18): r = .62 - .42 * i / 22; put(w, w.lathe([(r, -.15), (r + .16, -.15), (r + .16, .15), (r, .15)], 'kupfer', 16), z[i], V((0, 1, 0)).rotation_difference((z[i + 1] - z[i - 1]).normalized()).to_matrix().to_4x4())
    put(w, w.lathe([(.18, -.42), (.58, -.42), (.58, -.3), (.38, -.24), (.38, .24), (.58, .3), (.58, .42), (.18, .42)], 'brass', 22), (.8, 14.6, 0), UPX); laterne(w, -1.0, 7.2, .95, .9); w.beam((-1.2, 8.7, 0), (-1.05, 8.7, 1.0), .11, .11, 'iron', .02); return w


def wegleuchte():
    """Wegleuchte, 3 m: Steinpfosten mit Lichtkammer unter einem Schieferhut, Schnee darauf (Lichterweg zum Bergtempel)."""
    w = Work(733); w.box(1.3, 1.5, 1.3, 0, -.5, 0, 'schiefer2', .1); w.box(.62, 1.5, .62, 0, .95, 0, 'schiefer', .07, top=.88); w.box(1.05, .2, 1.05, 0, 1.75, 0, 'schiefer2', .05); w.box(.6, .62, .6, 0, 2.14, 0, 'warm', .05)
    for x in (-.36, .36): [w.beam((x, 1.85, z), (x, 2.45, z), .13, .13, 'schiefer', .02) for z in (-.36, .36)]
    w.loft([[(x * q, y, z * q) for x, z, _ in eck(1.5, 1.5, 1, 24)] for y, q in ((2.42, .98), (2.52, 1.0), (2.66, .8), (2.92, .3), (3.02, .1))], 'schiefer', 0, .02); w.loft([[(x * q, y, z * q) for x, z, _ in eck(1.4, 1.4, 1, 24)] for y, q in ((2.56, .97), (2.74, .8), (3.02, .3), (3.12, .1))], 'reif', 0, 0); w.lathe([(1.2, -.5), (.9, .1), (.5, .3)], 'reif', 18, .4, 4.2); return w


def hornleuchte():
    """Hornleuchte, 3,4 m: ein gebogenes Horn auf Schiefer, daran eine Haengelaterne (Lichterweg zum Windkloster)."""
    w = Work(739); w.loft([[(x, y, z) for x, z in ngon(q, q, 9, 2.6, .3)] for y, q in ((-1.2, .95), (.35, .85), (.5, .76))], 'schiefer', 0, .06); z = bogen((0, .3, 0), (-.7, 2.0, 0), (-.3, 3.4, 0), (.75, 3.35, 0), 12); w.loft(quer(z, lambda q: .24 - .17 * q, lambda q: .21 - .15 * q, 12, 2.2), 'horn', 0, 0); laterne(w, .72, 1.95, 0, .85); w.loft([[(x, y, z2) for x, z2 in ngon(q, q, 18, 2.3)] for y, q in ((.46, .8), (.58, .7), (.62, .4))], 'reif', 0, 0); put(w, w.lathe([(.2, -.07), (.29, -.07), (.29, .07), (.2, .07)], 'kupfer', 14), z[4], Matrix()); return w


def winkel(w, x, y, h, tiefe, dick=.24):
    """Leuchtender Winkel, zeigt nach +x: zwei Glutschlitze in einer Kupferfassung."""
    for s in (-1, 1):
        a, b = (x - .62, y + s * h, tiefe), (x + .62, y + s * .06, tiefe)
        w.beam(a, b, .22, dick * 2.1, 'kupfer', .05); w.beam((a[0] + .05, a[1], tiefe + .13), (b[0] - .05, b[1], tiefe + .13), .16, dick * 1.25, 'warm', .03)


def weiser_frost():
    """Kurvenweiser am Frostspalt-Ring, 15 m breit, zeigt nach +x, Front +z, Fuss bis -9 m: fuenf gebrochene Schiefertafeln, die sich in die Kurve neigen und hoeher werden. Heizrohre halten die Leuchtwinkel eisfrei."""
    w = Work(877); R = w.r; mauer(w, 15.4, 4.2, -9, .7, .96, 4); w.loft([[(x, y, z) for x, z in ngon(7.6 * e, 2.0 * e, 40, 8.0)] for y, e in ((.66, 1.0), (.86, .99), (.98, .93))], 'reif', 0, 0)
    for i in range(5):
        x = -6.1 + 2.95 * i; h = 4.4 + 1.2 * i + R.uniform(-.2, .2); b = 1.1 + .06 * i; w.at(x, .5, R.uniform(-.25, .25), 0, R.uniform(-.05, .05), -(.15 + .04 * i))
        w.slab([(-b, -1.4), (b, -1.4), (b * 1.02, h * .45), (b * .93, h * .87), (b * .35, h), (-b * .45, h * .95), (-b * .97, h * .74), (-b * 1.03, h * .3)], .82, ('schiefer', 'schiefer2')[i % 2], .13)
        w.slab([(-b * .9, h * .12), (b * .88, h * .1), (b * .8, h * .8), (b * .2, h * .9), (-b * .5, h * .84), (-b * .86, h * .66)], .98, ('schiefer2', 'schiefer')[i % 2], .07)  # abgeplatzte Schale davor
        w.slab([(-b * .99, h * .73), (-b * .45, h * .945), (b * .35, h * .995), (b * .38, h + .22), (-b * .42, h * .95 + .3), (-b * .98, h * .74 + .26)], 1.24, 'reif', .1)
        winkel(w, .02, h * .47, .55 + .1 * i, .55)
        w.tube(bogen((-b - .22, -1.0, .32), (-b - .3, h * .5, .34), (-b - .1, h * 1.02, .3), (b * .35, h + .62, .2), 14), .13, 'kupfer', 12); flansch(w, (-b - .25, h * .28, .33), .15, Matrix()); flansch(w, (-b - .24, h * .62, .33), .15, Matrix())
        for q in (.2, .5): w.beam((-b - .3, h * q, .33), (-b * .7, h * q, .36), .12, .16, 'iron', .03)
        zapfen(w, (b * .42, h * .97, -.3), (b * 1.0, h * .86, .34), 6, .25, .9, .055); zapfen(w, (b * 1.02, h * .5, -.36), (b * 1.0, h * .42, .36), 3, .2, .5, .05); w.pop()
    w.tube([(-7.9, .55, 1.75), (-4, .5, 1.9), (0, .56, 1.86), (4, .5, 1.92), (7.7, .55, 1.75)], .24, 'kupfer', 14); [flansch(w, (x, .53, 1.87), .27, SIDE) for x in (-6.6, -3.5, -.4, 2.7, 5.8)]
    laterne(w, 6.9, .9, 1.1, 1.2); w.junk(-7, 7, -1.9, -1.1, .9, 7, ('schiefer', 'schiefer2', 'iron'), 1.1); return w


def weiser_howler():
    """Kurvenweiser der Heulerschlucht, 15 m breit, zeigt nach +x, Front +z, Fuss bis -9 m: sechs Hornrippen, die wie eine Schwinge in die Kurve greifen, dazwischen gespanntes Segeltuch. Der Wind zieht hindurch, Lichtnaehte laufen zur Spitze."""
    w = Work(883); R = w.r; w.at(-5.4, 0, 0); top = sockel(w, 2.7, 9, 2); w.pop(); n = 20; lines = []
    for i in range(6):
        t = i / 5; tip = V((7.5 - 5.2 * abs(t - .36) ** 1.5, 1.7 + 8.6 * t ** .92, .16 * i - .4)); a = V((-5.9 + .34 * i, top - .7, .2 * i - .5)); line = bogen(a, a + V((-.5 - .7 * t, 2.6 + 3.9 * t, 0)), tip + V((-6.4 + 1.6 * t, .9 + .5 * t, 0)), tip, n); lines.append(line)
        w.loft(quer(line, lambda q: .3 * (1 - q) ** .8 + .07, lambda q: .34 * (1 - q) ** .7 + .08, 16, 2.2), ('horn', 'horn2')[i % 2], 0, 0)
        for k in (1, 5, 9, 13): d = (line[k + 1] - line[k - 1]).normalized(); q = k / n; m = V((0, 1, 0)).rotation_difference(d).to_matrix().to_4x4(); r = .32 * (1 - q) ** .75 + .1; put(w, w.lathe([(r * .9, -.16), (r * 1.12, -.12), (r * 1.12, .12), (r * .9, .16)], 'kupfer', 18), line[k], m)
        for k in range(7, n - 1, 2): d = .36 * (1 - k / n) ** .7 + .1; w.beam(line[k] + V((0, 0, d)), line[k + 1] + V((0, 0, d)), .17, .1, 'warm', .02)
        put(w, w.lathe([(0, .55), (.1, .4), (.16, .1), (.17, -.2), (.08, -.3)], 'warm', 12), tip, V((0, 1, 0)).rotation_difference((line[-1] - line[-3]).normalized()).to_matrix().to_4x4())
    for i in range(5):  # Segeltuch, zur Spitze hin offen
        a, b = lines[i], lines[i + 1]; secs = []; end = n - 2 - (i * 7) % 4
        for k in range(4, end + 1):
            row = [a[k].lerp(b[k], v / 8) + V((0, 0, .34 * math.sin(v / 8 * PI) * math.sin((k - 4) / (end - 4) * PI) + .05 * math.sin(k * 1.7 + v))) for v in range(9)]; secs.append([p + V((0, 0, .025)) for p in row] + [p - V((0, 0, .025)) for p in reversed(row)])
        w.loft(secs, ('segel', 'segel2', 'segel', 'cloth', 'segel')[i], 0, 0)
        for k in range(5, end, 2): [w.beam(p[k] + V((0, 0, .12)), p[k].lerp(o[k], .13) + V((0, 0, .1)), .05, .05, 'steel', .01) for p, o in ((a, b), (b, a))]  # Schnuerung
    for s in (-1, 1): w.rope(lines[5][9], (-7.6, -.6, s * 2.6), .5, .06, 'steel', 12); w.rope(lines[3][8], (-7.9, -.7, s * 1.6), .4, .06, 'steel', 12)
    zapfen(w, lines[5][9] - V((0, .3, 0)), lines[5][17] - V((0, .15, 0)), 12, .25, 1.0, .05); laterne(w, -3.2, top - 1.4, 1.5, 1.1); w.junk(-7.4, -3.4, -2, 2, top - .1, 4, ('schiefer2', 'iron', 'kupfer'), .8); return w


# ================================================================ Erzaehlorte (2LZD, 31.12.2026): leere Stellen neben beiden Strecken. Eigene Entwuerfe.
NX = Euler((0, 0, -PI / 2)).to_matrix().to_4x4()  # y zeigt nach +x, zur Bahn


def bahn(w, reihen, mat, t=.07):
    """Tuch oder Wasser aus Punktreihen: duenn, von beiden Seiten geschlossen."""
    g = [[V(p) for p in r] for r in reihen]; secs = []
    for i, r in enumerate(g):
        q, o = g[min(i + 1, len(g) - 1)], g[max(i - 1, 0)]; d = []
        for k in range(len(r)): n = (q[k] - o[k]).cross(r[min(k + 1, len(r) - 1)] - r[max(k - 1, 0)]); d.append(n.normalized() * t if n.length > 1e-6 else V((0, t, 0)))
        secs.append(list(r) + [p + e for p, e in zip(reversed(r), reversed(d))])
    return w.loft(secs, mat, 0, 0)


def wehe(w, x, z, lx, lz, h, seed=1, n=34, tief=5, lee=.3, rau=.26, mat='reif'):
    """Schneewehe: flacher Haufen, geschlossener Koerper. Eigene Fassung statt `haufen` aus malastare.py: ein Import mitten im Bau haengt dort gleichnamige Stoffe an und verschiebt die Nummern."""
    import bmesh
    from mathutils import noise
    bm = bmesh.new(); g = []; q = lambda a, b, c=0.: noise.noise(V((a, b, c)))
    for i in range(n + 1):
        a = i / n * 2 - 1; row = []
        for j in range(n + 1): b = j / n * 2 - 1; r = math.hypot(a - lee * (1 - b * b) * .3, b); e = max(0, 1 - r * r); rand = i in (0, n) or j in (0, n); row.append(bm.verts.new((x + a * lx, -tief if rand else h * e ** 1.1 * (1 + rau * q(a * 2.3 + seed, b * 2.3)) + .07 * q(a * 9, b * 9, seed) * e - (.3 if e == 0 else 0), z + b * lz)))
        g.append(row)
    for c, d in zip(g, g[1:]):
        for j in range(n): bm.faces.new((c[j], c[j + 1], d[j + 1], d[j]))
    bm.faces.new([g[i][0] for i in range(n + 1)] + [g[n][j] for j in range(1, n + 1)] + [g[i][n] for i in range(n - 1, -1, -1)] + [g[0][j] for j in range(n - 1, 0, -1)]); return w.add(bm, mat, 0)


def platte(w, rx, rz, tief=9, mat='schiefer', schnee=True):
    """Fundament aus Schiefer mit Schneedecke, Oberkante auf y = 0."""
    w.loft([[(x, y, z) for x, z in ngon(q * rx, q * rz, 34, 2.5, .1)] for y, q in ((-tief, 1.12), (-6.4, 1.09), (-4.8, 1.072), (-3.2, 1.054), (-1.6, 1.036), (-.1, 1.018))], mat, 1, .08, tints=(mat, mat, 'schiefer2'), gap=.13, deep=.1); w.loft([[(x, y, z) for x, z in ngon(q * rx, q * rz, 34, 2.5, .1)] for y, q in ((-.3, 1.04), (.02, 1.045), (.12, 1.0))], 'schiefer2', 0, .06)
    if schnee: w.loft([[(x, y, z) for x, z in ngon(q * rx, q * rz, 44, 2.5, .1)] for y, q in ((.02, .955), (.24, .94), (.3, .9))], 'reif', 0, 0)


def eisbad():
    """Waermebad der Schmelzer: drei Becken aus Schiefer, eines ueber dem anderen. Ein Kupferrohr bringt warmes Wasser aus der Tiefe, umgezogen wird sich in zwei Druckkapseln."""
    w = Work(951); R = w.r; C, S = math.cos, math.sin; platte(w, 13.4, 15.4); B = ((-6.4, 3.5, -2.6, 4.3, 1), (.4, 1.9, 2.4, 4.7, 2), (6.8, .5, -3.0, 4.6, 3))
    for x, y, z, r, s in B:
        f = lambda a, i, s=s: 1 + .045 * S(3 * a + s * 1.7) + .022 * S(7 * a + s * 3.1)
        put(w, w.lathe([(r + 1.7, -y - 1.6), (r + 1.35, -.5), (r + 1.42, .5), (r + 1.2, .92), (r + .3, 1.0), (r + .06, .82), (r - .1, -.5)], None, 84, mod=f, mats=('schiefer', 'schiefer2', 'schiefer2', 'schiefer', 'schiefer2', 'dark')), (x, y, z)); put(w, w.lathe([(r + .12, .5), (r * .5, .5), (0, .5)], 'quelle', 84, mod=f), (x, y, z))
        for k in range(27): a = k * 2 * PI / 27 + R.uniform(-.05, .05); q = (r + .78) * f(a, 0); w.box(R.uniform(.8, 1.15), .2, R.uniform(.8, 1.25), x + C(a) * q, y + 1.04, z + S(a) * q, ('schiefer', 'schiefer2', 'schiefer2')[k % 3], .05, R.uniform(-.04, .04), -a)
        for k in range(7): a = k * .9 + s; q = (r + .74) * f(a, 0); put(w, w.lathe([(.17, 0), (.21, .12), (.14, .3), (0, .36)], 'warm', 12), (x + C(a) * q, y + 1.12, z + S(a) * q))
        for k in range(12): a = R.uniform(-1.3, 1.3); p = V((x + C(a) * (r + 1.38) * f(a, 0), y + .42, z + S(a) * (r + 1.38) * f(a, 0))); zapfen(w, p, p + V((0, 0, .6)), 2, .35, min(1.6, y + .5), .1)
        w.box(.5, .16, 2.4, x + r * .55, y + .34, z + r * .5, 'schiefer2', .04, ry=.8)  # Sitzbrett im Wasser
    for (x, y, z, r, s), (x2, y2, z2, r2, s2) in zip(B, B[1:]):  # Kupferspeier von Becken zu Becken
        d = V((x2 - x, 0, z2 - z)).normalized(); e = V((-d.z, 0, d.x)); c = V((x, 0, z))
        for u in (-1.1, 0, 1.1):
            p = c + e * u; w.tube([p + d * (r - .3) + V((0, y + .66, 0)), p + d * (r + 1.2) + V((0, y + .72, 0)), p + d * (r + 1.95) + V((0, y + .5, 0))], [.24, .26, .3], 'kupfer', 14); w.tube([p + d * (r + 1.9) + V((0, y + .5, 0)), p + d * (r + 2.2) + V((0, y + .1, 0)), p + d * (r + 2.32) + V((0, y2 + .45, 0))], [.24, .2, .26], 'quelle', 12)
            put(w, w.lathe([(.2, .02), (.5, .06), (.62, 0)], 'reif', 14), p + d * (r + 2.34) + V((0, y2 + .5, 0)))
    # Standrohr aus der Tiefe, mit Rad und Schwanenhals
    w.tube([(-11, -3, -8), (-11, 8.4, -8), (-10.6, 9.9, -7.6), (-9.3, 10.4, -6.2), (-8.1, 9.7, -4.9), (-7.7, 8.5, -4.4)], .56, 'kupfer', 20); [flansch(w, (-11, y, -8), .56, Matrix(), m) for y, m in ((1.0, 'patina'), (4.4, 'brass'), (7.6, 'patina'))]; w.tube([(-7.68, 8.5, -4.38), (-7.5, 6.2, -4.1), (-7.4, 4.0, -4.0)], [.44, .36, .5], 'quelle', 14); put(w, w.lathe([(.5, 0), (1.1, .08), (1.4, 0)], 'reif', 20), (-7.4, 4.0, -4.0))
    put(w, w.lathe([(.8, -.07), (.92, 0), (.8, .07), (.7, 0), (.8, -.07)], 'red', 26), (-10.2, 3.0, -8), NX); [w.beam((-10.2, 3.0, -8), (-10.2, 3 + .8 * S(a), -8 + .8 * C(a)), .07, .07, 'red', 0) for a in (0, 1.57, 3.14, 4.71)]; w.beam((-11, 3, -8), (-10.1, 3, -8), .16, .16, 'steel', 0)
    w.tube([(-11, 1.8, -7.6), (-12.2, 1.6, -4), (-12.4, 1.6, 2), (-11.6, 1.7, 5.4), (-10.6, 1.9, 7.6)], .26, 'patina', 12); w.lathe([(1.5, -.4), (1.6, .3), (1.2, .5), (.7, .55)], 'schiefer2', 30).matrix_world = w.m[-1] @ Matrix.Translation((-11, 0, -8))
    # Druckkapseln als Umkleiden: Rumpfschalen mit Spanten, die Stirn mit Schleusentuer und Bullauge zur Bahn
    for x, z in ((-8.0, 8.4), (-1.6, 12.2)):
        w.at(x, 2.75, z); put(w, w.lathe([(0, -3.15), (1.4, -3.15), (1.95, -2.95), (2.36, -2.35), (2.5, -1.3), (2.5, 1.3), (2.36, 2.35), (1.95, 2.95), (1.4, 3.15), (0, 3.15)], None, 48, mats=('hull2', 'hull2', 'hull', 'hull', 'hull2', 'hull', 'hull', 'hull2', 'hull2')), (0, 0, 0), NX)
        for k in range(12): a = k * PI / 6 + .13; w.tube([(-2.7, 2.2 * C(a), 2.2 * S(a)), (-1.4, 2.54 * C(a), 2.54 * S(a)), (1.4, 2.54 * C(a), 2.54 * S(a)), (2.7, 2.2 * C(a), 2.2 * S(a))], .07, 'iron', 6)
        for u, q in ((-1.35, 2.5), (.15, 2.5), (1.35, 2.5)): put(w, w.lathe([(q, -.15), (q + .13, -.1), (q + .13, .1), (q, .15)], 'kupfer', 48), (u, 0, 0), NX)
        put(w, w.lathe([(2.46, -.07), (2.56, 0), (2.46, .07)], 'cool', 48), (1.95, 0, 0), NX); put(w, w.lathe([(2.56, -2.3), (2.74, -1.4), (2.78, 0), (2.74, 1.4), (2.56, 2.3)], 'reif', 26, -.95 + PI, .95 + PI), (0, 0, 0), NX)
        T1 = Matrix.Translation((3.05, -.35, -.55)) @ Euler((0, PI / 2, 0)).to_matrix().to_4x4(); w.slab([(-.85, -1.0), (-.55, -1.3), (.55, -1.3), (.85, -1.0), (.85, 1.0), (.55, 1.3), (-.55, 1.3), (-.85, 1.0)], .34, 'iron', .06, T1); w.slab([(-.66, -.9), (-.44, -1.1), (.44, -1.1), (.66, -.9), (.66, .9), (.44, 1.1), (-.44, 1.1), (-.66, .9)], .46, 'red', .05, T1); w.box(.1, .16, .8, 3.32, .5, -.55, 'warm', .02); put(w, w.lathe([(.26, -.04), (.33, 0), (.26, .04), (.2, 0), (.26, -.04)], 'steel', 18), (3.36, -.45, -.55), NX)
        put(w, w.lathe([(.5, .0), (.58, .14), (.44, .18), (.42, .04), (0, .05)], None, 24, mats=('kupfer', 'kupfer', 'kupfer', 'warm')), (2.98, .5, 1.05), NX); w.box(.1, .1, .3, 3.2, 1.35, -.55, 'alarm', .02); zapfen(w, (2.7, 2.1, -1.2), (2.7, 2.1, 1.2), 9, .3, .9, .08)
        for u in (-1.7, 1.7):
            for v in (-1, 1): w.beam((u, -1.7, v * 1.4), (u * 1.05, -2.8, v * 2.1), .22, .3, 'iron', .04); w.box(.8, .16, .8, u * 1.05, -2.75, v * 2.15, 'steel', .05)
        w.box(1.5, .14, 2.2, 3.9, -1.9, -.55, 'steel', .03); [w.box(1.4, .05, .07, 3.9, -1.8, -1.5 + .24 * k, 'dark', 0) for k in range(9)]; w.box(.9, .14, 2.2, 4.9, -2.3, -.55, 'steel', .03); w.box(1.3, .5, 1.1, -1.0, 2.7, 0, 'hull2', .1); [w.box(1.2, .3, .06, -1.0, 3.04, -.4 + .16 * k, 'dark', .01) for k in range(6)]; w.tube([(-2.2, 2.2, .7), (-2.2, 4.6, .7)], .05, 'steel', 6); put(w, w.lathe([(.08, 0), (.1, .1), (0, .18)], 'alarm', 8), (-2.2, 4.6, .7)); w.pop()
    for x, y, z, r, s_ in B: put(w, w.lathe([(r - .02, .24), (r - .12, .34), (r - .02, .47)], 'cool', 84, mod=lambda a, i, s=s_: 1 + .045 * S(3 * a + s * 1.7) + .022 * S(7 * a + s * 3.1)), (x, y, z))  # Licht am Beckenrand, unter Wasser
    for k in range(18): a = k * PI / 9; w.box(.7, 1.7, .08, -11 + C(a) * .95, 5.9, -8 + S(a) * .95, ('kupfer', 'patina')[k % 3 == 0], .01, 0, -a)  # Waermetauscher am Standrohr
    put(w, w.lathe([(.6, -.9), (.66, 0), (.6, .9)], 'warm', 24), (-11, 5.9, -8)); w.at(-9.2, 0, -9.8, ry=-.5); w.box(1.0, 1.5, 1.9, 0, .75, 0, 'hull2', .1); w.box(.5, .9, 1.7, .32, 1.75, 0, 'hull', .08, 0, 0, .5); w.box(.06, .56, 1.3, .62, 1.86, 0, 'cool', .02, 0, 0, .5); w.pop(); w.rope((-9.4, .5, -9.6), (-10.8, 1.6, -8.4), .2, .06, 'rubber', 6)
    for k in range(11):  # Windschirm aus stehenden Schieferplatten
        a = 2.0 + k * .235; h = 3.4 + 1.5 * h_(k) + (1.2 if 3 < k < 8 else 0); x, z = C(a) * 12.6, S(a) * 14.2; w.box(.7, h + 2, 3.3, x, h / 2 - 1, z, ('schiefer', 'schiefer2', 'schiefer')[k % 3], .16, R.uniform(-.03, .03), -a, R.uniform(-.05, .05), .9); w.box(.95, .34, 3.1, x, h + .1, z, 'reif', .14, 0, -a)
    w.tube([(9.6, -1, 5.6), (9.5, 3.3, 5.6)], .12, 'iron', 8); w.tube([(8.6, -1, 13.0), (8.7, 3.3, 13.0)], .12, 'iron', 8); w.rope((9.5, 3.2, 5.6), (8.7, 3.2, 13.0), .16, .04, 'rubber', 10)
    for k, m in enumerate(('segel', 'cloth2', 'cloth', 'segel2', 'segel')): z = 6.5 + k * 1.3; x = 9.45 - .108 * (z - 5.6); bahn(w, [[(x + .1 * S(k + u) * v, 3.05 - 1.7 * v - .05 * S(u * 3), z + .95 * u / 4 - .3) for v in (0, .25, .5, .75, 1)] for u in range(5)], m, .04)
    for x, z in ((11.4, 3.2), (11.6, -8.4), (3.4, 10.4), (-2.2, -9.6)): w.tube([(x, -1, z), (x, 2.4, z), (x + .3, 3.0, z), (x + .8, 3.1, z)], [.13, .11, .09, .07], 'iron', 9); put(w, w.lathe([(.1, .3), (.32, .16), (.36, -.24), (.2, -.44), (0, -.46)], 'warm', 14), (x + .85, 2.7, z)); put(w, w.lathe([(.05, .42), (.44, .14), (.4, .1)], 'kupfer', 14), (x + .85, 2.7, z))
    w.junk(8, 11, -12, -9, .2, 7, ('hull2', 'schiefer2', 'kupfer'), 1.1)
    for i in range(12): w.box(1.0, .6, 3.4 + .06 * i, 13.7 + .72 * i, -.32 - .5 * i, 6.4, ('schiefer2', 'schiefer')[i % 2], .06); w.box(.62, .1, 2.6, 13.62 + .72 * i, .02 - .5 * i, 6.4, 'reif', .04)  # Treppe zur Bahn
    for q in (4.6, 8.3): w.tube([(13.4, 0, q), (13.4, 1.3, q)], .08, 'iron', 7); w.tube([(21.0, -5.4, q + .1), (21.0, -4.0, q + .1)], .08, 'iron', 7); w.rope((13.4, 1.25, q), (21.0, -4.05, q + .1), .25, .05, 'rubber', 8)
    return w


def h_(n): return (math.sin(n * 12.9898 + 4.1) * 43758.5453) % 1


def lawinenkeil():
    """Lawinenkeil: ein Schiffsbug aus Schiefer teilt jede Lawine, in seinem Schutz wohnt die Wache. Rechts und links tuermt sich der letzte Abgang."""
    w = Work(953); R = w.r; C, S = math.cos, math.sin
    def umriss(q, y): p = [((-14.5 + 20.5 * t) * q, y, (.9 + 9.6 * t ** .74) * q) for t in (k / 9 for k in range(10))]; return p + [(x, y_, -z) for x, y_, z in reversed(p)]
    w.loft([umriss(q, y) for y, q in ((-9, 1.13), (-3, 1.06), (0, 1), (2.6, .965), (5.2, .93), (7.8, .895), (10.2, .86))], 'schiefer', 1, .1, tints=('schiefer', 'schiefer', 'schiefer2'), gap=.2, deep=.16); w.loft([umriss(q, y) for y, q in ((10.1, .885), (10.75, .88), (11.0, .83))], 'schiefer2', 0, .1); w.loft([umriss(q, y) for y, q in ((10.95, .85), (11.5, .82), (11.75, .7))], 'reif', 0, 0)
    w.beam((-15.2, -2, 0), (-12.3, 11.2, 0), 1.0, .8, 'iron', .12); nieten(w, (-15.35, .4, 0), (-13.0, 10.6, 0), 12, .15, Euler((0, 0, PI / 2 + .2)).to_matrix().to_4x4())
    for s in (-1, 1):  # Stahlrippen auf den Flanken, abgeschliffen vom Schnee
        for t in (.3, .55, .8): a = V(((-14.5 + 20.5 * t) * 1.0, -1, s * (.95 + 9.6 * t ** .74))); b = V(((-14.5 + 20.5 * t) * .885, 10.0, s * (.9 + 9.6 * t ** .74) * .885)); w.beam(a, b, .5, .5, 'iron', .08); [w.box(.8, .5, .8, *a.lerp(b, q), 'rust', .08) for q in (.25, .6)]
    # Wachhaus im Windschatten
    w.at(8.3, 0, 0); w.loft([[(x, y, z) for x, z in ngon(q * 4.7, q * 8.3, 28, 5.5, PI / 28)] for y, q in ((-9, 1.05), (0, 1), (2.5, .995), (5, .99), (7.4, .98))], 'schiefer2', 1, .06, tints=('schiefer2', 'schiefer2', 'schiefer'), gap=.12, deep=.08)
    w.loft([[(x, y, z) for x, z in ngon(q * 5.6, q * 9.3, 32, 4.5, PI / 32)] for y, q in ((7.2, 1), (7.55, 1.02), (8.7, .7), (9.4, .34), (9.6, .2))], 'kupfer', 1, .03, tints=('kupfer', 'kupfer', 'patina'), gap=.06, deep=.04); w.loft([[(x - .5, y, z) for x, z in ngon(q * 5.6, q * 9.3, 40, 3.4, PI / 32)] for y, q in ((8.3, .82), (8.95, .7), (9.75, .36), (9.95, .1))], 'reif', 0, 0)
    for y, n, h in ((1.0, 4, 1.7), (4.7, 5, 1.9)):
        for k in range(n):
            z = (k - (n - 1) / 2) * (13.0 / n)
            if y < 2 and k == 1: continue
            w.box(.5, h + .5, 1.75, 4.62, y + h / 2, z, 'iron', .08); w.box(.5, h, 1.25, 4.72, y + h / 2, z, 'warm', .03); w.box(.56, .08, 1.3, 4.74, y + h / 2, z, 'iron', 0); w.box(.56, h, .08, 4.74, y + h / 2, z, 'iron', 0); w.box(.8, .16, 2.0, 4.8, y - .2, z, 'schiefer', .04); w.box(.7, .12, 1.8, 4.85, y - .08, z, 'reif', .04)
    z = -13 / 8; w.box(.5, 3.0, 2.1, 4.7, 1.3, z, 'iron', .08); w.box(.5, 2.6, 1.6, 4.82, 1.2, z, 'red', .06); w.box(.16, .16, .5, 5.12, 1.3, z + .5, 'brass', .03); w.box(1.9, .2, 3.0, 5.6, 3.05, z, 'kupfer', .04, 0, 0, -.16); w.box(1.8, .14, 2.8, 5.6, 3.2, z, 'reif', .04, 0, 0, -.16)
    w.box(2.3, .26, 14.4, 5.9, 4.1, 0, 'hull2', .06); [w.beam((4.4, 2.6, q), (6.8, 4.0, q), .26, .3, 'iron', .04) for q in (-6.6, -3.2, 3.2, 6.6)]; [w.tube([(6.9, 4.2, q), (6.9, 5.4, q)], .07, 'iron', 6) for q in (i * 1.4 - 7 for i in range(11))]; [w.tube([(6.9, y, -7), (6.9, y, 7)], .06, 'iron', 6) for y in (4.8, 5.4)]; zapfen(w, (6.95, 4.0, -7), (6.95, 4.0, 7), 46, .3, 1.4, .09)
    [w.box(1.1, .3, 2.6, 5.4 + i * .8, -.1 - i * .24, z, 'schiefer', .06) for i in range(4)]; w.pop()
    # Dach: Suchlicht, Signalhorn, Funkmast
    w.at(7.6, 10.0, -4.4, ry=-.25); w.lathe([(.9, -.6), (.8, .1), (.5, .3)], 'iron', 20); [w.beam((0, .1, q), (0, 1.5, q), .2, .3, 'iron', .04) for q in (-1.3, 1.3)]; put(w, w.lathe([(0, -1.2), (.7, -1.15), (1.1, -.5), (1.2, .8), (1.3, .9), (1.14, .94), (1.06, .6)], 'hull2', 32), (0, 1.6, 0), NX); put(w, w.lathe([(1.08, .72), (.6, .86), (0, .9)], 'cool', 28), (0, 1.6, 0), NX); w.pop()
    q = bogen((3.0, 10.6, 5.2), (4.0, 15.6, 5.2), (7.5, 16.2, 5.0), (12.6, 14.2, 4.4), 18); w.tube(q, [.2 + 1.15 * (i / 18) ** 2.2 for i in range(19)], 'horn', 26); w.tube([p + V((0, .02, 0)) for p in q[2:5]], .44, 'kupfer', 16); [w.beam(q[7] + V((0, -.2, 0)), (6.0, 9.4, 5.2 + e), .16, .16, 'iron', .02) for e in (-1.2, 1.2)]
    w.tube([(1.5, 11, 0), (1.5, 21.5, 0)], [.26, .12], 'iron', 10); [w.beam((1.5, y, -d), (1.5, y, d), .08, .08, 'steel', 0) for y, d in ((17.5, 1.9), (18.6, 1.4), (19.7, .9))]; put(w, w.lathe([(.2, 0), (.28, .2), (.24, .55), (0, .72)], 'alarm', 14), (1.5, 21.5, 0)); [w.rope((1.5, 19, 0), (1.5 + 6 * C(a), 10.9, 5 * S(a)), .1, .035, 'steel', 6) for a in (.6, 2.6, 4.4)]
    # Lawinensonden, Schlitten, Schneemassen
    for k in range(10): z = 8.6 + .28 * k; w.tube([(14.6 + .05 * k, -.4, z + .5), (13.1, 7.4 + .5 * h_(k), z - .1)], .055, 'steel', 6); w.tube([(13.35, 6.2, z + 0), (13.1, 7.45 + .5 * h_(k), z - .1)], .08, 'cloth', 6)
    w.beam((12.9, 5.4, 8.2), (12.9, 5.4, 11.6), .14, .14, 'hull2', .02); [w.beam((12.9, -1, q), (12.9, 5.4, q), .16, .16, 'hull2', .02) for q in (8.3, 11.5)]
    w.at(15.2, .3, -7.6, ry=.35); [w.tube([(q, .5, -2.6), (q, 0, -1.9), (q, 0, 2.2)], .1, 'horn2', 8) for q in (-.6, .6)]; w.box(1.4, .16, 3.8, 0, .5, .1, 'hull2', .04); w.box(1.1, .7, 1.4, 0, .95, -.6, 'red', .1); w.box(1.0, .5, 1.1, 0, .85, .9, 'segel', .1); w.pop()
    for a in ((-7, 12.2, 11.5, 6.4, 6.6, 3), (-8, -12.4, 11.5, 6.6, 7.8, 8), (3.5, 14.6, 6, 4.4, 2.8, 4), (-17, .5, 5.5, 7, 3.0, 5)): wehe(w, *a)
    for k in range(34): a = R.uniform(0, 6.28); s = R.choice((-1, 1)); q = R.uniform(.35, 1.5); x = R.uniform(-14, 6); put(w, w.lathe([(0, -.8), (.7, -.5), (1, 0), (.75, .55), (0, .8)], ('reif', 'reif', 'eis')[k % 3], 7, mod=lambda b, i: 1 + .22 * S(b * 2 + k + i)), (x, R.uniform(.2, 1.4), s * (13.5 + R.uniform(0, 5) - .1 * abs(x))), Euler((a, a * 1.7, a * .6)).to_matrix().to_4x4() @ Matrix.Scale(q, 4))
    return w


def segelmacherei():
    """Segelmacherei: unter Rippen aus Horn naehen sie die Segel der Schlucht. Davor haengt ein neues im Spannrahmen, ein Windrad wartet auf sein Tuch."""
    w = Work(957); R = w.r; C, S = math.cos, math.sin; platte(w, 12.6, 17.2); w.box(11, .3, 18, -2.2, .3, -5.2, 'hull2', .06); [w.box(11.1, .04, .07, -2.2, .47, -13.8 + 1.0 * i, 'dark', 0) for i in range(18)]
    rip = [bogen((-9.2, -.6, z), (-10.2, 7.8, z), (-4.4, 11.6, z), (4.2, 9.0 + .3 * S(i * 1.3), z), 16) for i, z in ((i, -13.8 + i * 2.45) for i in range(8))]
    for i, r in enumerate(rip): w.tube(r, [.38 - .2 * k / 16 for k in range(17)], ('horn', 'horn2')[i % 2], 12); [put(w, w.lathe([(.4 - .012 * k, -.2), (.47 - .012 * k, 0), (.4 - .012 * k, .2)], 'kupfer', 14), r[k], Euler((0, 0, (-.1, -.3, -1.0, -1.5)[j])).to_matrix().to_4x4()) for j, k in enumerate((3, 7, 11, 14))]
    for i in range(7):  # Tuchbahnen, zwischen den Rippen durchhaengend
        a, b = rip[i], rip[i + 1]; g = [[a[k].lerp(b[k], t) + V((.25 * S(PI * t) * (1 if k < 8 else .2), -.5 * S(PI * t) * min(1, k / 7), 0)) for k in range(0, 17 if i != 4 else 11)] for t in (j / 7 for j in range(8))]; bahn(w, g, ('segel', 'segel2', 'segel2', 'segel', 'segel2', 'segel', 'segel2')[i], .06)
        if i != 4: bahn(w, [[p + V((0, .2, 0)) for p in r[8:15]] for r in g[1:7]], 'reif', .22)
        else: put(w, w.tube([a[11] + V((0, -.2, .1)), b[11] + V((0, -.2, -.1))], .42, 'segel2', 14), (0, 0, 0))
    for i in (0, 2, 4, 6, 7): p = rip[i][-1]; w.tube([p + V((-.1, -.1, 0)), p + V((.5, -5, 0)), (5.4, -1, p.z)], [.17, .2, .24], 'horn2', 10); w.rope(p, (9.6, .1, p.z + .8 * S(i)), .3, .04, 'rubber', 7)
    [w.rope(rip[i][k], rip[i + 1][k], .05, .06, 'rubber', 4) for i in range(7) for k in (4, 13, 16)]; zapfen(w, rip[0][16], rip[7][16], 30, .3, 1.3, .08)
    # Zuschneidetisch, Tuchrollen, Regal, Lampen
    w.box(3.4, .24, 10.4, -1.4, 1.65, -6.4, 'hull2', .06); [w.beam((x, .3, z), (x * .95, 1.6, z), .22, .22, 'horn2', .03) for x in (-2.8, -.1) for z in (-11, -7.9, -4.8, -1.8)]; bahn(w, [[(x, 1.8 + .06 * S(x * 5 + z) - (1.3 * max(0, x - .2) if x > .2 else 0), z) for x in (-2.9, -2, -1, 0, .25, .5, .8, 1.0)] for z in (-10.6 + .7 * j for j in range(9))], 'segel', .05); w.box(.5, .3, .9, -2, 1.95, -3.4, 'iron', .06); w.lathe([(0, 0), (.3, 0), (.34, .5), (0, .6)], 'brass', 14).matrix_world = w.m[-1] @ Matrix.Translation((-1.2, 1.78, -2.6))
    for j in range(4):
        for k in range(3): put(w, w.lathe([(0, -1.7), (.42, -1.7), (.44, 0), (.42, 1.7), (0, 1.7)], ('segel', 'segel2', 'cloth', 'horn')[(j * 2 + k) % 4], 20), (-7.6 + .15 * k, 1.0 + 1.15 * k, -11.6 + 3.9 * j), UPX); put(w, w.lathe([(.12, -1.95), (.12, 1.95)], 'hull2', 8), (-7.6 + .15 * k, 1.0 + 1.15 * k, -11.6 + 3.9 * j), UPX)
        w.beam((-8.1, 0, -13.5 + 3.9 * j), (-7.4, 4.3, -13.5 + 3.9 * j), .2, .2, 'hull2', .03)
    for z in (-11.4, -6.6, -1.6): w.rope((-1.4, 10.2, z), (-1.4, 6.6, z), 0, .035, 'rubber', 3); put(w, w.lathe([(.08, .5), (.5, .2), (.56, .1), (.5, .08)], 'kupfer', 20), (-1.4, 6.2, z)); put(w, w.lathe([(.44, .12), (.4, -.2), (.2, -.42), (0, -.46)], 'warm', 18), (-1.4, 6.2, z))
    # Naehbruecke: ein Arm auf Schienen setzt die Naht, das Licht steckt in den Schienen. Daneben der Stromspeicher
    for x in (-3.5, .7): w.beam((x, 4.7, -12.4), (x, 4.7, -.4), .28, .36, 'iron', .04); w.box(.1, .1, 11.4, x + (.2 if x < 0 else -.2), 4.52, -6.4, 'cool', .02); [w.beam((x, .4, z), (x, 4.6, z), .22, .22, 'steel', .03) for z in (-12.2, -.6)]
    w.box(4.9, .5, 1.1, -1.4, 4.95, -7.2, 'hull', .1); w.box(1.3, 1.0, 1.4, -1.0, 4.4, -7.2, 'hull2', .12); w.box(.06, .3, .9, -.32, 4.4, -7.2, 'cool', .02); arm = [V((-1.0, 3.9, -7.2)), V((.1, 3.3, -6.9)), V((-1.2, 2.7, -6.7)), V((-1.1, 1.95, -6.7))]; [w.tube([p, q], [.2 - .04 * k, .17 - .04 * k], 'steel', 12) for k, (p, q) in enumerate(zip(arm, arm[1:]))]; [put(w, w.lathe([(0, -.26), (.26, -.22), (.26, .22), (0, .26)], 'kupfer', 18), p, UPX) for p in arm[:3]]; put(w, w.lathe([(.05, 0), (.09, .12), (0, .2)], 'cool', 8), arm[3])
    w.at(8.6, .1, -5.2, ry=.15); w.box(1.9, 1.7, 2.8, 0, .85, 0, 'hull2', .12); w.box(1.5, .3, 2.3, 0, 1.8, 0, 'hull', .08); [w.box(.08, 1.1, .16, .98, .9, -1.0 + .28 * k, 'dark', .01) for k in range(6)]; w.box(.08, .16, .7, .98, 1.3, .95, 'cool', .02); w.box(.08, .16, .3, .98, 1.0, .95, 'warm', .02); w.pop(); w.rope((8.0, .6, -4.4), (.8, 4.6, -.7), .9, .06, 'rubber', 12)
    # Spannrahmen mit neuem Segel
    A, B, D, E = V((3.0, 13.6, 5.6)), V((2.0, 10.6, 15.8)), V((1.8, 1.7, 15.4)), V((2.8, 1.5, 6.2)); w.tube([(3.2, -1.5, 4.9), (3.4, 7, 4.8), (3.1, 14.6, 5.0)], [.42, .34, .2], 'horn', 14); w.tube([(2.0, -1.5, 16.5), (2.2, 5, 16.6), (2.0, 11.6, 16.4)], [.38, .3, .18], 'horn', 14); w.tube([(3.0, .9, 4.6), (2.0, .9, 16.9)], .2, 'horn2', 10)
    P = lambda u, v: (A.lerp(B, u)).lerp(E.lerp(D, u), v) + V((1.5 * S(PI * u) * S(PI * v) ** .8, 0, 0))
    for s in range(6): bahn(w, [[P(u, (s + v) / 6) for u in (i / 18 for i in range(19))] for v in (0, .25, .5, .75, 1)], ('segel', 'segel2')[s % 2], .05); w.tube([P(i / 18, s / 6) + V((.03, 0, 0)) for i in range(19)], .05, 'horn2', 5)
    for v in (i / 9 for i in range(10)): w.rope(P(0, v), (3.35, 14.2 - 12.8 * v, 4.85), .02, .035, 'rubber', 3); w.rope(P(1, v), (2.15, 11.2 - 9.8 * v, 16.5), .02, .035, 'rubber', 3)
    [w.rope(p, q, .3, .05, 'steel', 8) for p, q in (((3.1, 14.4, 5), (-6, .2, 6.5)), ((2, 11.4, 16.4), (-6.5, .2, 14)), ((3.1, 14.4, 5), (11, .1, 7)), ((2, 11.4, 16.4), (9, .1, 16)))]
    # Windrad ohne Tuch, Seiltrommeln, Kisten
    w.at(8.6, 3.5, -10.8, ry=.5, rz=.3); [put(w, w.lathe([(q, -.12), (q + .15, 0), (q, .12), (q - .15, 0), (q, -.12)], 'iron', 56), (0, 0, 0), NX) for q in (3.4, 2.2)]; put(w, w.lathe([(0, -.5), (.45, -.4), (.5, .3), (0, .6)], 'brass', 18), (0, 0, 0), NX)
    for k in range(6): a = k * PI / 3 + .2; w.beam((0, 0, 0), (0, 3.4 * S(a), 3.4 * C(a)), .16, .16, 'horn2', .03); (k < 2) and bahn(w, [[(.35 * S(PI * v) * e, r_ * S(a + v * .92), r_ * C(a + v * .92)) for v in (0, .25, .5, .75, 1)] for e, r_ in ((.2, .6), (.6, 1.5), (1, 2.4), (1, 3.3))], ('segel', 'segel2')[k], .05)
    w.pop()
    for x, z, t in ((8.2, 1.2, .3), (9.8, 3.4, 1.1)): w.at(x, .95, z, ry=t); [put(w, w.lathe([(0, q - .08), (.95, q - .08), (.95, q + .08), (0, q + .08)], 'hull2', 24), (0, 0, 0), UPX) for q in (-.7, .7)]; put(w, w.lathe([(.62, -.62), (.68, -.3), (.62, 0), (.68, .3), (.62, .62)], 'rubber', 22), (0, 0, 0), UPX); w.pop()
    w.at(9, .2, -3); w.junk(-1.6, 1.6, -2, 2, 0, 9, ('hull2', 'segel', 'hull2', 'horn2'), 1.3); w.pop(); return w


def eissegler():
    """Eissegler: Rennschlitten der Talleute, von einer Boe umgeworfen. Der Mast ist gebrochen, aus dem Reservesegel haben sie im Windschatten ein Notzelt gebaut."""
    w = Work(961); R = w.r; C, S = math.cos, math.sin; from mathutils import noise; f = lambda a, y: 1 + .09 * noise.noise(V((C(a) * 1.7, y * .3, S(a) * 1.7))) + .03 * noise.noise(V((C(a) * 5, y, S(a) * 5))); w.loft([[(x * f(math.atan2(z, x), y), y, z * f(math.atan2(z, x), y)) for x, z in ngon((1 + (q - 1) * .4) * 14.2, q * 17, 64, 2.2)] for y, q in ((-8, 1.62), (-5, 1.44), (-3.4, 1.31), (-2, 1.19), (-.9, 1.08), (-.2, .97), (.12, .8))], 'reif', 0, 0); wehe(w, -1, 0, 12.4, 15, 1.0, 2, 44, 3, .1, .2); wehe(w, -6.5, 1.5, 6.5, 10, 3.0, 9)
    w.at(-2.2, 2.7, .5, ry=.16, rz=-.44); prof = ((-8.8, .14, .14, .62), (-7.6, .72, .55, .34), (-5.0, 1.32, 1.0, .06), (-1.5, 1.66, 1.24, 0), (2.0, 1.62, 1.2, 0), (5.2, 1.2, .95, .12), (7.8, .56, .5, .42), (9.4, .1, .12, .72)); w.loft([[(x, y + c, z) for x, y in ngon(a, b, 26, 2.2)] for z, a, b, c in prof], 'horn', 1, .04, tints=('horn', 'horn', 'horn2'), gap=.07, deep=.05)
    for s in (-1, 1): w.tube([(s * a * .93, c + b * .42, z) for z, a, b, c in prof], .11, 'kupfer', 8); w.loft([[(s * (a * .99 + e), c + y_, z) for e, y_ in ((-.05, -.12), (.03, -.12), (.03, .26), (-.05, .26))] for z, a, b, c in prof[1:7]], 'segel', 0, 0)
    w.loft([[(x, 1.12 + y, z) for x, y in ngon(a, .24, 16, 3)] for z, a in ((1.0, .7), (1.8, .95), (4.2, .8), (5.0, .5))], 'dark', 0, .04); w.loft([[(x, 1.3 + max(0, y), z) for x, y in ngon(a, b, 18, 2.4)] for z, a, b in ((-.6, .5, .1), (.2, .8, .7), (1.1, .84, .82), (1.3, .8, .78))], 'eis', 0, .02); w.box(.9, 1.0, .3, 0, 1.6, 3.9, 'dark', .08, -.2); put(w, w.lathe([(.42, -.05), (.5, 0), (.42, .05), (.36, 0), (.42, -.05)], 'brass', 20), (0, 1.7, 1.7), Euler((1.1, 0, 0)).to_matrix().to_4x4())
    q = [V((x, 1.15 - .021 * x * x, -1.4 + .008 * x * x)) for x in (-9 + i for i in range(19))]; w.tube(q, [.2 + .16 * (1 - abs(i - 9) / 9) for i in range(19)], 'horn2', 14); w.tube([p + V((0, .1, 1.5)) for p in q[3:16]], .12, 'steel', 8)
    kufe = [(-2.7, .62), (-2.3, .1), (-1.6, -.12), (1.6, -.12), (2.4, .12), (3.0, .75), (2.5, .5), (1.4, .4), (-1.4, .4), (-2.2, .5)]; ZY = Euler((0, -PI / 2, 0)).to_matrix().to_4x4()
    for x, z in ((-9, -.75), (9, -.75), (0, 7.6)): y = -1.55 if x else -1.3; w.slab(kufe, .2, 'steel', .04, Matrix.Translation((x, y, z)) @ ZY); w.beam((x, y + .3, z), (x * .985, -.45 if x else -.3, z), .34, .7, 'horn2', .06); [w.beam((x, y + .35, z + e), (x * .97, -.5 if x else -.35, z - .2), .1, .1, 'steel', .01) for e in (-1.2, 1.2)]
    for q in (-1, 1):  # Hilfsduesen am Heck, Kuehlrippen, Leitung
        put(w, w.lathe([(.36, 1.5), (.6, 1.3), (.72, .5), (.72, -.4), (.56, -1.1), (.5, -1.15), (.44, -.9), (.5, -.2)], None, 28, mats=('hull', 'hull', 'hull2', 'steel', 'steel', 'dark', 'dark')), (q * 1.25, .72, -6.9), UPX); put(w, w.lathe([(.46, -.5), (0, -.46)], 'warm', 22), (q * 1.25, .72, -6.9), UPX); [put(w, w.lathe([(.7, y - .05), (.8, y), (.7, y + .05)], 'kupfer', 28), (q * 1.25, .72, -6.9), UPX) for y in (-.2, .1, .4)]; w.beam((q * .7, .6, -6.6), (q * 1.1, .7, -6.6), .3, .5, 'hull2', .05); w.tube([(q * 1.2, 1.4, -6.4), (q * 1.0, 1.5, -5.0), (q * .8, 1.2, -4.0)], .08, 'rubber', 7)
    w.slab([(0, 0), (1.5, .3), (1.9, 1.7), (1.4, 1.8), (.2, .7)], .12, 'segel', .03, Matrix.Translation((0, 1.0, -6.2)) @ Euler((0, PI / 2, 0)).to_matrix().to_4x4()); w.tube([(.3, 1.3, 5.2), (.3, 2.6, 5.3)], .05, 'steel', 6); w.box(.34, .22, .3, .3, 2.7, 5.3, 'hull2', .05); w.box(.2, .1, .04, .3, 2.7, 5.46, 'cool', .01)
    w.tube([(0, .8, -1.4), (0, 6.6, -1.5)], [.32, .27], 'horn', 14); [w.slab([(-.13, 0), (.13, 0), (.04, 1.2 * h_(k) + .5), (-.03, .4 * h_(k + 3) + .7)], .08, ('horn', 'horn2')[k % 2], .01, Matrix.Translation((.2 * C(k), 6.4, -1.5 + .2 * S(k))) @ Euler((.1 * S(k), k, .12 * C(k))).to_matrix().to_4x4()) for k in range(9)]; [w.rope((0, 6.2, -1.5), (x, -.1, -1.2), .15, .045, 'steel', 7) for x in (-8.6, 8.6)]; w.rope((0, 6.2, -1.5), (0, .9, 8.6), .2, .045, 'steel', 7); w.pop()
    # abgebrochener Mast mit Fluegelsegel, liegt ueber dem Schnee
    M0, M1 = V((2.2, 8.2, -1.0)), V((12.6, .7, 10.6)); L = lambda t: M0.lerp(M1, t) + V((0, 1.1 * S(PI * t), 0)); w.tube([L(i / 12) for i in range(13)], [.27 - .13 * i / 12 for i in range(13)], 'horn', 14); wurf = lambda t, v: (lambda p, e: p.lerp(e, v) + V((0, -.9 * S(PI * v) * (1 - t) + .18 * S(v * 9 + t * 7), 0)))(L(t), V((-2.0 + 10.4 * t, max(.75, 4.4 * (1 - t * 2.3)), 5.8 + 7.8 * t)))
    for s in range(7):
        if s == 3: bahn(w, [[wurf(.06 + .92 * (s + u) / 7, v) for v in (0, .12, .22, .3, .36)] for u in (0, .3, .6)], 'segel2', .05); continue
        bahn(w, [[wurf(.06 + .92 * (s + u) / 7, v) for v in (i / 12 for i in range(13))] for u in (0, .25, .5, .75, .97)], ('segel', 'segel2')[s % 2], .05); w.tube([wurf(.06 + .92 * s / 7, i / 12) + V((0, .06, 0)) for i in range(13)], .07, 'horn2', 6)
    [bahn(w, [[wurf(t + u, v) + V((0, .16, 0)) for v in (.3, .45, .6, .75, .9)] for u in (0, .04, .08)], 'reif', .2) for t in (.5, .74, .86)]; w.rope(L(.5), (-1.0, 6.0, .4), .7, .05, 'steel', 10)
    # Notzelt, Feuertonne, Vorraete, Signalflaggen
    w.at(6.8, .7, -7.4, ry=.12); g = [[(x, 3.9 * (1 - abs(x) / 3.4) ** .86 - .1, z) for x in (-3.4, -2.5, -1.6, -.8, 0, .8, 1.6, 2.5, 3.4)] for z in (-3.4, -1.2, 1.2, 3.4)]; bahn(w, g, 'segel2', .07); w.slab([(-3.1, 0), (3.1, 0), (0, 3.6)], .06, 'segel', 0, Matrix.Translation((0, 0, -3.2))); w.slab([(-3.1, 0), (-.9, 0), (-.2, 3.4), (0, 3.6)], .06, 'segel', 0, Matrix.Translation((0, 0, 3.2))); w.slab([(.9, 0), (3.1, 0), (0, 3.6), (.2, 3.4)], .06, 'segel', 0, Matrix.Translation((0, 0, 3.2))); w.box(3.6, .1, 4, 0, .1, 0, 'cloth', .02); put(w, w.lathe([(.2, 0), (.26, .1), (.26, .45), (0, .6)], 'warm', 12), (0, 1.0, .6)); [w.tube([(0, -.6, z), (0, 4.4, z)], .12, 'horn2', 8) for z in (-3.5, 3.5)]; bahn(w, [[(x * 1.03, 3.98 * (1 - abs(x) / 3.4) ** .86 + .02, z) for x in (-2.6, -1.8, -1, -.3)] for z in (-3, -1, 1, 3)], 'reif', .16); w.pop()
    put(w, w.lathe([(.7, -.6), (.74, .1), (.74, 1.1), (.64, 1.15), (.6, .8), (0, .8)], 'iron', 22), (10.8, .5, -3.2)); put(w, w.lathe([(.56, .85), (.36, 1.6), (.12, 2.2), (0, 2.3)], 'warm', 11, mod=lambda a, i: 1 + .2 * S(a * 4 + i)), (10.8, .5, -3.2)); w.at(8.2, .7, -1.6, ry=.4); w.junk(-1.7, 1.7, -1.4, 1.4, 0, 8, ('horn2', 'segel', 'hull2', 'red'), 1.2); w.pop()
    for x, z in ((12.4, -10.6), (12.8, -.6)): w.tube([(x, -1, z), (x + .1, 5.6, z)], [.1, .06], 'horn2', 7); [bahn(w, [[(x + .1, 5.5 - 1.2 * j - v * .9 * (1 - u), z + 2.0 * u + .1 * S(u * 6 + v)) for v in (0, .5, 1)] for u in (0, .25, .5, .75, .98)], ('cloth', 'segel2')[j % 2], .03) for j in range(2)]
    return w


KIT = {'glutkamm': glutkamm, 'schmelzturm': schmelzturm, 'kluftnest': kluftnest, 'eisfraese': eisfraese, 'heulhorn': heulhorn, 'segelfuss': segelfuss, 'segelrad': segelrad, 'gleiter': gleiter, 'winde': winde,
       'tempelbogen': tempelbogen, 'windbogen': windbogen, 'bergtempel': bergtempel, 'schrein': schrein, 'waechter': waechter, 'ruine': ruine, 'lager': lager, 'fahnenmast': fahnenmast,
       'eissaeule': eissaeule, 'eisvorhang': eisvorhang, 'zapfenfeld': zapfenfeld, 'eisbruch': eisbruch, 'kultnische': kultnische,
       'windkloster': windkloster, 'windschrein': windschrein, 'steinhorn': steinhorn, 'bogenruine': bogenruine, 'gleiterlager': gleiterlager, 'hornmast': hornmast, 'wegleuchte': wegleuchte, 'hornleuchte': hornleuchte, 'weiser_frost': weiser_frost, 'weiser_howler': weiser_howler,
       'eisbad': eisbad, 'lawinenkeil': lawinenkeil, 'segelmacherei': segelmacherei, 'eissegler': eissegler}

if __name__ == '__main__':  # (2SB: eigener Rang neben der Startanlage, nur beim eigenen Lauf: andere Welten laden diese Datei mit)
    import raenge
    KIT.update({f.__name__: f for f in raenge.teile('ando')})

if __name__ == '__main__':
    T.MATS += [('quelle', 0x3f9a98, .07, 0, 0)]; T.MI['quelle'] = len(T.MATS) - 1  # warmes Wasser (2LZD), nur hier: andere Welten laden diese Datei mit
    a = sys.argv[sys.argv.index('--') + 1:]; out = a[0]; only = [n for n in a[a.index('--only') + 1].split(',') if n] if '--only' in a else list(KIT); pics = a[a.index('--bild') + 1] if '--bild' in a else None; store = out + '.d'; os.makedirs(store, exist_ok=True)
    for name in only:
        t = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); w = KIT[name](); bpy.context.view_layer.update(); z, nv, nt = T.finish(name, w); open(f'{store}/{name}.bin', 'wb').write(z); print(f'{name:12} {nv:6} Ecken {nt:6} Dreiecke {len(z) // 1024:5} kB {time.time() - t:5.1f} s', flush=True)
        if pics: os.makedirs(pics, exist_ok=True); T.picture(f'{pics}/{name}.jpg')
    old = json.load(open(out))['parts'] if os.path.exists(out) else {}
    done = {n: base64.b64encode(open(f'{store}/{n}.bin', 'rb').read()).decode() if os.path.exists(f'{store}/{n}.bin') else old[n] for n in KIT if os.path.exists(f'{store}/{n}.bin') or n in old}
    json.dump({'mats': [[f'{c:06x}', r, k, ch] for _, c, r, k, ch in T.MATS], 'parts': done}, open(out, 'w'), separators=(',', ':')); print(f'{len(done)} von {len(KIT)} Stuecken, {os.path.getsize(out) // 1024} kB', flush=True)
