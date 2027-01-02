# Druckwerke am Aquilaris-Kuestenlauf (Schritt 2PJ, Issue #71, 02.01.2027). Alles eigene Entwuerfe, geladen von aquilaris.py.
#
# Ein Volk der Tiefsee, das man nie sieht: Ueber Wasser stehen nur seine Maschinen. Sie halten Druck, saugen, stauen, lassen ab. Was Druck haelt, traegt seine Rippen aussen;
# alles ist dreiteilig, gepanzert, unten vom Salz gebleicht. Licht gibt es nur in Schlitzen, kalt, und rot, wo etwas gefaehrlich ist. Keine Tueren, Daecher, Gelaender oder Lampen nach Menschenart.
# Die Werkzeuge hier benutzt auch ringwrack.py.
import math
import bmesh
import tatooine as T
from tatooine import Euler, Matrix, PI, V, Work
from ando import gewoelbe, put

C, S = math.cos, math.sin
hin = lambda d: V((0, 1, 0)).rotation_difference(V(d).normalized()).to_matrix().to_4x4()
lerp = lambda a, b, t: a + (b - a) * t
PANZER, SALZ, HEISS = ('panzer', 'panzer', 'panzer', 'panzer2', 'panzer2', 'panzer3'), ('salzrand', 'panzer3', 'panzer', 'panzer3'), ('korrosion', 'panzer2', 'bronze')
GERAET = ('tiefstahl', 'panzer2', 'panzer3', 'bronze', 'keramik')


# ---------------------------------------------------------------- Werkzeuge
def kurve(pts, n=7):
    """Weiche Linie durch alle Punkte (Catmull-Rom)."""
    P = [V(p) for p in pts]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; o = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1:i + 3]; o += [((b * 2) + (c - a) * t + (a * 2 - b * 5 + c * 4 - d) * t * t + (b * 3 - a - c * 3 + d) * t ** 3) * .5 for t in (k / n for k in range(n))]
    return o + [P[-2]]


def rohr(w, pts, r, mat='tiefstahl', alle=0, n=10, glatt=7, ring='bronze'):
    """Rohr durch die Punkte, auf Wunsch alle so viele Meter ein Flansch."""
    q = kurve(pts, glatt) if glatt else [V(p) for p in pts]; w.tube(q, r, mat, n); s = alle * .5
    for a, b in zip(q, q[1:]):
        s += (b - a).length
        if alle and s > alle: s = 0; put(w, w.lathe([(r * 1.0, -.2), (r * 1.34, -.15), (r * 1.34, .15), (r * 1.0, .2)], ring, max(12, n)), (a + b) / 2, hin(b - a))


def nut(w, a, b, breit=.3, licht='tiefenlicht', tief=.2):
    """Lichtschlitz: dunkler Kanal, darin ein schmaler Streifen."""
    a, b = V(a), V(b); d = (b - a) * .03; w.beam(a, b, breit * 2.2, tief, 'keramik', .03); w.beam(a + d, b - d, breit * .55, tief * 1.3, licht, .02)


def kolben(w, a, b, r=.4, teil=.55):
    """Presszylinder mit blanker Stange."""
    a, b = V(a), V(b); m = a.lerp(b, teil); d = b - a; w.tube([a, m], r, 'panzer2', 18); w.tube([m, b], r * .55, 'blank', 14)
    for p, q in ((a, 1.4), (a.lerp(m, .5), 1.14), (m, 1.3)): put(w, w.lathe([(r * .9, -r * .5), (r * q, -r * .36), (r * q, r * .36), (r * .9, r * .5)], 'bronze', 18), p, hin(d))
    for p in (a, b): w.box(r * 2.2, r * 2.2, r * 2.2, *p, 'tiefstahl', .12)


def quer(n, rx, rz, y, turn=0., x=0., z=0., k=None): return [V((x + C(a) * rx * (k(a) if k else 1), y, z + S(a) * rz * (k(a) if k else 1))) for a in (turn + i / n * 2 * PI for i in range(n))]


def umriss(p, zu=True):
    """Streckenzug als Funktion, jede Kante gleich viel vom Lauf."""
    q = list(p) + ([p[0]] if zu else []); n = len(q) - 1
    def g(u): i = min(n - 1, int(u * n + 1e-7)); t = u * n - i; return [lerp(a, b, t) for a, b in zip(q[i], q[i + 1])]
    return g


def platten(w, f, nu, nv, mats=PANZER, dick=.24, fuge=.07, weg=0., halb=.25, mu=1, mv=1, fase=.04, sinn=0, frei=None):
    """Haut aus einzelnen Panzerplatten ueber f(u, v). Jede hat Dicke, Fuge, eigenen Ton und sitzt etwas anders hoch. weg: Anteil fehlender, halb: quer geteilter,
    mu, mv: Unterteilung gegen Knicke, sinn: Aussenseite vorgeben (sonst vom Schwerpunkt weg), frei(p): diese Stelle auslassen."""
    R = w.r; P = lambda u, v: V(f(u, v)); bms = {}
    def eben(u0, u1, v0, v1): n = (P(u1, v1) - P(u0, v0)).cross(P(u0, v1) - P(u1, v0)); return n.normalized() if n.length > 1e-9 else V((0, 1, 0))
    if not sinn:
        G = [(P((i + .5) / nu, (j + .5) / nv), eben(i / nu, (i + 1) / nu, j / nv, (j + 1) / nv)) for i in range(nu) for j in range(nv)]; c = sum((p for p, _ in G), V((0, 0, 0))) / len(G); sinn = 1 if sum((p - c).dot(n) for p, n in G) >= 0 else -1
    for i in range(nu):
        for j in range(nv):
            if R.random() < weg or (frei and frei(P((i + .5) / nu, (j + .5) / nv))): continue
            u0, u1, v0, v1 = i / nu, (i + 1) / nu, j / nv, (j + 1) / nv; q = lerp(v0, v1, R.choice((.34, .5, .66)))
            for v0, v1 in (((v0, q), (q, v1)) if R.random() < halb else ((v0, v1),)):
                um, vm = (u0 + u1) / 2, (v0 + v1) / 2; a, b = min(.2, fuge / max(.01, (P(u1, vm) - P(u0, vm)).length)) * (u1 - u0), min(.2, fuge / max(.01, (P(um, v1) - P(um, v0)).length)) * (v1 - v0)
                h = dick * R.uniform(.5, 1.25); m = R.choice(mats); bm = bms.get(m) or bms.setdefault(m, bmesh.new()); g = []; n0 = eben(u0, u1, v0, v1) * sinn
                for s in range(mu + 1):
                    r = []
                    for t in range(mv + 1):
                        u, v = lerp(u0 + a, u1 - a, s / mu), lerp(v0 + b, v1 - b, t / mv); n = n0
                        if mu > 1 or mv > 1: n = eben(max(0, u - .01), min(1, u + .01), max(0, v - .01), min(1, v + .01)) * sinn
                        p = P(u, v); r.append((bm.verts.new(p + n * h), bm.verts.new(p - n * .06)))
                    g.append(r)
                for s in range(mu):
                    for t in range(mv): [bm.faces.new((g[s][t][k], g[s + 1][t][k], g[s + 1][t + 1][k], g[s][t + 1][k])) for k in (0, 1)]
                rand = [g[s][0] for s in range(mu)] + [g[mu][t] for t in range(mv)] + [g[s][mv] for s in range(mu, 0, -1)] + [g[0][t] for t in range(mv, 0, -1)]
                for p, q2 in zip(rand, rand[1:] + rand[:1]): bm.faces.new((p[0], p[1], q2[1], q2[0]))
    for m, bm in bms.items(): w.add(bm, m, fase)


def kranz(w, r, y, breit, hoch, mat='panzer2', n=54, k=None, licht=None):
    """Druckring mit Fasen, auf Wunsch mit Lichtfuge aussen."""
    w.lathe([(r - breit, y - hoch * .5), (r - breit * .2, y - hoch * .5), (r, y - hoch * .26), (r, y + hoch * .26), (r - breit * .2, y + hoch * .5), (r - breit, y + hoch * .5), (r - breit, y - hoch * .5)], mat, n, mod=(lambda a, i: k(a)) if k else None, bevel=.04)
    if licht: w.lathe([(r - .05, y - .09), (r + .05, y - .07), (r + .05, y + .07), (r - .05, y + .09)], licht, n, mod=(lambda a, i: k(a)) if k else None)


def kleinkram(w, x0, x1, z0, z1, y, n, big=1.4, face='y'): w.junk(x0, x1, z0, z1, y, n, GERAET, big, face)


def taster(w, x, y, z, h, rot=True, n=3):
    """Fuehler: drei Dornen um einen Stab, oben ein rotes Warnlicht."""
    w.tube([(x, y, z), (x, y + h, z)], [.16, .05], 'tiefstahl', 8)
    for k in range(n): a = k * 2 * PI / n + .4; w.tube([(x + C(a) * .2, y + h * .1, z + S(a) * .2), (x + C(a) * .7, y + h * .34, z + S(a) * .7), (x + C(a) * .5, y + h * (.55 + .1 * k), z + S(a) * .5)], [.09, .07, .02], 'panzer3', 6)
    if rot: put(w, w.lathe([(0, -.14), (.17, -.08), (.19, .05), (0, .2)], 'rotlicht', 12), (x, y + h, z))


def kessel(w, p, d, r, l, rippen=7, mat='panzer', kopf='panzer3', licht=None):
    """Druckbehaelter mit Rippen aussen und gewoelbten Boeden, Achse d."""
    L = l / 2; b = r * .42; o = w.lathe([(0, -L - b), (r * .5, -L - b * .8), (r * .86, -L - b * .35), (r, -L), (r, L), (r * .86, L + b * .35), (r * .5, L + b * .8), (0, L + b)], mat, 44, mats=[kopf] * 3 + [mat] + [kopf] * 3); M = hin(d); put(w, o, p, M)
    for i in range(rippen): y = lerp(-L, L, i / (rippen - 1)); put(w, w.lathe([(r * .99, y - .24), (r * 1.1, y - .17), (r * 1.1, y + .17), (r * .99, y + .24)], 'tiefstahl', 44), p, M)
    for i in range(6): a = i * PI / 3 + .3; q = M @ V((C(a) * r * 1.07, 0, S(a) * r * 1.07)); e = M @ V((0, L, 0)); w.beam(V(p) + q - e, V(p) + q + e, .34, .34, 'panzer2', .05)
    if licht: a = .9; q = M @ V((C(a) * r * 1.03, 0, S(a) * r * 1.03)); e = M @ V((0, L * .72, 0)); w.beam(V(p) + q - e, V(p) + q + e, .16, .16, licht, .02)


def sockel(w, p, tief=-13, hoch=2.4, stufe=1.6, mats=SALZ, nu=3):
    """Gesenkter Kasten aus einem Vieleck in x und z: schraege Schulter, Platten bis unter Wasser."""
    cx, cz = sum(a for a, _ in p) / len(p), sum(b for _, b in p) / len(p); g = lambda q, y: [V((cx + (a - cx) * q, y, cz + (b - cz) * q)) for a, b in p]; m = max(max(abs(a - cx), abs(b - cz)) for a, b in p); q1 = 1 - stufe / m
    w.loft([g(1.03, tief), g(1, 0), g(1, hoch - stufe), g(q1, hoch)], 'tiefstahl', 0, .1); u = umriss(p); n = len(p)
    platten(w, lambda a, v: (lambda e: (e[0], lerp(max(tief, -7), hoch - stufe - .1, v), e[1]))(u(a)), n * nu, 2, mats, .2); platten(w, lambda a, v: (lambda e, q: (cx + (e[0] - cx) * q, lerp(hoch - stufe, hoch, v), cz + (e[1] - cz) * q))(u(a), lerp(1, q1, v)), n * nu, 1, PANZER, .18)


# ================================================================ Kuestenlauf
def druckturm():
    """Druckturm, 57 m: drei gepanzerte Klingen halten einen Schacht, in dem das Wasser der Tiefe steht. Ringe klemmen sie zusammen, Presszylinder halten dagegen. Jede Klinge endet woanders."""
    w = Work(7101); R = w.r; k3 = lambda a: 1 + .15 * C(3 * a); rund = lambda r0, r1, y0, y1: (lambda u, v: (C(u * 2 * PI) * lerp(r0, r1, v) * k3(u * 2 * PI), lerp(y0, y1, v), S(u * 2 * PI) * lerp(r0, r1, v) * k3(u * 2 * PI)))
    w.loft([quer(54, r, r, y, 0, 0, 0, k3) for r, y in ((10.8, -13), (10.4, -1), (9.9, 1.4), (8.4, 2.7), (7.4, 3.0))], 'tiefstahl', 0, 0); platten(w, rund(10.6, 10.4, -8, -.5), 27, 3, SALZ, .2, mu=2); platten(w, rund(10.2, 8.5, .1, 2.6), 27, 1, PANZER, .2, mu=2)
    w.lathe([(2.6, 2.6), (2.6, 46), (1.9, 49), (0, 50)], 'keramik', 36)
    for i in range(15): y = 4.2 + i * 2.85; kranz(w, 3.3, y + .5, .8, .9, 'tiefstahl', 36); w.lathe([(2.63, y + 1.45), (2.72, y + 1.5), (2.72, y + 1.7), (2.63, y + 1.75)], 'tiefenlicht', 30) if i in (1, 2, 5, 9, 10, 13) else None
    for j, (H, b0, n) in enumerate(((57, 5.8, 23), (49, 5.2, 20), (42, 5.5, 17))):
        w.at(0, 0, 0, 0, -(j * 2 * PI / 3 + .2), 0); rad = lambda t: 3.3 + 5.2 * (1 - t) ** 1.8 + .9 * S(t * PI) ** 2; br = lambda t: lerp(b0, 1.3, t ** 1.25); tf = lambda t: lerp(3.0, .9, t); Y = lambda t: 2.2 + (H - 2.2) * t
        zug = lambda t: [(rad(t) - tf(t) * .3, -br(t) * .5), (rad(t) + tf(t) * .55, -br(t) * .52), (rad(t) + tf(t), -br(t) * .24), (rad(t) + tf(t), br(t) * .24), (rad(t) + tf(t) * .55, br(t) * .52), (rad(t) - tf(t) * .3, br(t) * .5)]
        w.loft([[V((x, Y(t), z)) for x, z in zug(t) + [(rad(t) - tf(t) * .62, br(t) * .2), (rad(t) - tf(t) * .62, -br(t) * .2)]] for t in (i / 30 for i in range(31))], 'tiefstahl', 0, 0)
        platten(w, lambda u, v: (lambda e: (e[0], Y(v), e[1]))(umriss(zug(v), False)(u)), 5, n, PANZER, .22, .08, .03, .3)
        for a, b in ((.1, .22), (.34, .41), (.56, .7)): nut(w, (rad(a) + tf(a) + .26, Y(a), 0), (rad(b) + tf(b) + .26, Y(b), 0), .26)
        for sd in (-1, 1):
            for a, b in ((.06, .24), (.28, .44)): kolben(w, (rad(a) - .2, Y(a), sd * (br(a) * .5 + .7)), (rad(b) - .2, Y(b), sd * (br(b) * .5 + .7)), .34)
        taster(w, rad(1), H - .2, 0, 4.2 - j * .6); w.pop()
    for y, r in ((12.5, 10.3), (22.5, 8.6), (32, 7.2), (39.5, 6.2)): kranz(w, r, y, 3.3, 1.7, 'panzer2', 54, k3, 'tiefenlicht' if y == 22.5 else None); [put(w, w.box(1.1, 2.3, 1.5, 0, 0, 0, 'bronze', .14), (C(a) * r * k3(a), y, S(a) * r * k3(a)), Euler((0, -a, 0)).to_matrix().to_4x4()) for a in (k * PI / 4.5 for k in range(9))]
    for k in range(7):
        a = k * .9 + .55; r0 = 8.6 * k3(a); rohr(w, [(C(a) * r0, 2.4, S(a) * r0), (C(a) * (r0 - .2), 8, S(a) * (r0 - .2)), (C(a + .2) * 8.9, 12.5, S(a + .2) * 8.9), (C(a + .34) * 6.2, 18, S(a + .34) * 6.2), (C(a + .5) * 4.2, 22 + k, S(a + .5) * 4.2)], (.42, .28, .34)[k % 3], ('tiefstahl', 'bronze', 'panzer3')[k % 3], 3.2)
    # Andockklaue zur Bahn hin
    w.at(0, 16.5, 0); [(w.slab([(7, -.4), (15, .6), (16.2, 1.8), (15, 2.0), (7, 2.2)], .9, 'panzer2', .1, Matrix.Translation((0, 0, z))), nut(w, (8, 1.0, z + .5 * (1 if z > 0 else -1)), (14.5, 1.4, z + .5 * (1 if z > 0 else -1)), .2)) for z in (-2.6, 2.6)]; kolben(w, (6.5, -3.2, 0), (13.6, .4, 0), .5); w.box(7, .5, 4.6, 10.6, .7, 0, 'tiefstahl', .1); kleinkram(w, 8, 13.4, -1.9, 1.9, .9, 12, 1.1); w.pop()
    for a in (.9, 2.6, 4.8): w.at(0, 0, 0, 0, -a, 0); kleinkram(w, 5.6, 8.2, -2.2, 2.2, 2.7, 12, 1.7); w.pop()
    return w


def sperrtor():
    """Sperrtor quer ueber der Bahn: zwei ungleiche Pfeiler, dazwischen hochgezogen die Flutsperre aus zwei Haelften. Bei Sturmflut faellt sie in die Nuten. Halbe Weite 41, darunter 25 m frei."""
    w = Work(7103); R = w.r
    for sd, H in ((-1, 52), (1, 44)):
        w.at(sd * 46.6, 0, 0, 0, 0 if sd > 0 else PI, 0); q = lambda y: 1 - .3 * max(0, y / H) ** 1.5 + (.1 if 23 < y < 33 else 0); sh = lambda y: .075 * max(0, y); zug = lambda y: [(sh(y) + a * q(y), b * q(y)) for a, b in ((-5.1, -2.8), (-2.2, -7.2), (4.2, -7.2), (7.2, -3.8), (7.2, 3.8), (4.2, 7.2), (-2.2, 7.2), (-5.1, 2.8))]
        ys = [-17, -2, 5, 12, 19, 23, 24, 32.5, 33.5, 38, H]; w.loft([[V((a, y, b)) for a, b in zug(y)] for y in ys], 'tiefstahl', 0, .12); n = int((H + 8) / 2.9)
        platten(w, lambda u, v: (lambda y: (lambda e: (e[0], y, e[1]))(umriss(zug(y))(u)))(lerp(-8, H - .6, v)), 16, n, PANZER, .26, .09, .03, .25)
        for z in (-4.6, 4.6): w.slab([(-3, -14), (10, -14), (9.6, 1.5), (8.6, 7), (8, 21), (5.5, 23), (2, 22)], 1.5, 'panzer2', .14, Matrix.Translation((0, 0, z))); w.slab([(7.4, 1.6), (9.8, 1.2), (8.2, 6.4)], 1.7, 'bronze', .1, Matrix.Translation((0, 0, z)))
        for z in (-1.7, 1.7): w.box(.9, 24, .7, -5.3 + .9, 13, z, 'keramik', .08, rz=-.075)
        nut(w, (-5.2, 2.5, 0), (-3.3, 24, 0), .34, 'tiefenlicht'); [kolben(w, (-1.6, 15, z), (-10.5, 29.4, z), .62, .6) for z in (-5.6, 5.6)]
        for k, z in enumerate((-2.6, 0, 2.6)): rohr(w, [(8.2, -6, z), (8.6, 6, z), (9.6, 16, z), (9.4, 27, z), (7.4, 35, z * .7), (4.6, 39 + k, z * .4)], .55 - .1 * (k % 2), ('tiefstahl', 'bronze', 'panzer3')[k], 4.2, 12)
        for y in (9, 17, 27.8, 36): [w.box(1.5, 1.2, 15.4 * q(y), sh(y) + 2.4 * q(y), y, 0, 'panzer2', .16)]
        kleinkram(w, sh(H) - 2, sh(H) + 3.6, -3.4, 3.4, H - .3, 16, 2.0); taster(w, sh(H) + 1, H, 0, 7); taster(w, sh(H) - 1.5, H, 2.2, 4, False); w.pop()
    Yb = lambda x: 1.7 * C(x / 41 * PI / 2); pr = [(26.3, -2.0), (28.6, -4.9), (34.6, -4.9), (38.0, -2.4), (38.0, 2.4), (34.6, 4.9), (28.6, 4.9), (26.3, 2.0)]; fuge = 7.0
    for x0, x1 in ((-43, fuge - .55), (fuge + .55, 43)):
        w.loft([[V((x, y + Yb(x), z)) for y, z in pr] for x in (lerp(x0, x1, i / 12) for i in range(13))], 'tiefstahl', 0, .12); platten(w, lambda u, v: (lambda x, e: (x, e[0] + Yb(x), e[1]))(lerp(x0, x1, v), umriss(pr)(u)), 8, max(8, int((x1 - x0) / 3.1)), PANZER, .28, .1, .04, .2)
        x = x0 + 1.5
        while x < x1 - 1: w.slab([(-.95, 27.6), (.95, 27.6), (.62, 25.9), (-.62, 25.9)], 3.0, 'panzer3', .1, Matrix.Translation((x, Yb(x), 0))); [w.box(.5, 9.2, .5, x + 1.55, 32.2 + Yb(x), z, 'panzer2', .08) for z in (-5.0, 5.0)]; x += 3.1
    w.box(.9, 10.6, 8.0, fuge, 32.2 + 1.6, 0, 'keramik', .05)
    for z in (-5.3, 5.3): w.at(fuge, 33.4, z, PI / 2, 0, 0); w.lathe([(0, -.5), (3.4, -.5), (3.6, -.2), (3.6, .2), (3.2, .5), (0, .55)], 'bronze', 48, mod=lambda a, i: 1 + (.06 if 1 < i < 4 and C(a * 14) > 0 else 0)); w.lathe([(1.2, -.7), (1.5, -.6), (1.5, .6), (1.2, .75), (0, .75)], 'tiefstahl', 30); w.pop(); nut(w, (fuge, 29.2, z * 1.02), (fuge, 30.4, z * 1.02), .3, 'rotlicht'); nut(w, (fuge, 36.5, z * .98), (fuge, 37.6, z * .98), .3, 'rotlicht')
    for x in (-34, -21, -8, 19, 32): w.box(2.6, .9, 1.6, x, 26.0 + Yb(x) + .5, 0, 'keramik', .12); w.box(1.9, .3, 1.0, x, 25.9 + Yb(x) + .2, 0, 'flutlicht', .05)
    for z in (-1.9, 1.9): rohr(w, [(-44, 39, z), (-30, 39.4, z), (-10, 40.5, z), (10, 40.6, z), (30, 39.6, z), (44, 38.6, z)], .42, 'tiefstahl', 5, 10)
    for a, b in ((-38, -24), (-18, -4), (12, 24), (28, 38)): kleinkram(w, a, b, -1.4, 1.4, 38 + Yb((a + b) / 2), 12, 2.2)
    for x0, y0, x1, y1 in ((-47, 46, -27, 40.3), (46, 40, 30, 39.4)): [w.rope((x0, y0, z), (x1, y1, z), 2.4, .13, 'rubber', 14) for z in (-1, 0, 1)]
    return w


def wirbelkammer():
    """Wirbelkammer: Gezeitenstrom durch einen gepanzerten Ring. Das Laufrad (wirbelrad) dreht in der Mitte, Achse z, 12,4 m hoch. Obenauf der Erreger mit Kuehlblaettern."""
    w = Work(7105); R = w.r; M = 12.4; pr = [(12.3, -4.2), (14.6, -4.6), (16.2, -2.4), (16.2, 2.4), (14.6, 4.6), (12.3, 4.2)]; ring = lambda u, v: (lambda e, a: (C(a) * e[0], M + S(a) * e[0], e[1]))(umriss(pr, False)(u), v * 2 * PI)
    w.loft([[V((C(a) * r, M + S(a) * r, z)) for r, z in pr + [(11.9, 3.6), (11.9, -3.6)]] for a in (i / 72 * 2 * PI for i in range(73))], 'tiefstahl', 0, 0, (False, False)); platten(w, ring, 5, 40, PANZER, .28, .1, .05, .2)
    for i in range(20): a = i * PI / 10; w.at(0, M, 0, 0, 0, a); w.box(2.4, .5, 9.9, 14.6, 0, 0, 'panzer2', .1); w.box(.5, .9, 3.0, 16.5, 0, 0, 'bronze', .08); w.pop()
    for sd in (-1, 1): sockel(w, [(sd * a, b) for a, b in ((8.5, -8), (16, -8.5), (19, -5), (19, 5), (16, 8.5), (8.5, 8))][::sd], -13, 4.2, 1.4); [w.slab([(sd * 12, 3), (sd * 19, 3), (sd * 17.4, 11), (sd * 15, 13.5), (sd * 12.6, 8)], 1.3, 'panzer2', .14, Matrix.Translation((0, 0, z))) for z in (-5.4, 5.4)]; [kolben(w, (sd * 17.8, 4.6, z), (sd * 14.6, 20, z), .5, .6) for z in (-2.6, 2.6)]
    for z in (-5.2, 5.2):  # Spinne vor und hinter dem Laufrad
        for a in (PI / 2, PI / 2 + 2 * PI / 3, PI / 2 + 4 * PI / 3): w.at(0, M, z, 0, 0, a); w.slab([(1.0, -1.1), (13.4, -.55), (14.4, 0), (13.4, .55), (1.0, 1.1)], .95, 'panzer', .12); w.slab([(3, -.35), (11.5, -.2), (11.5, .2), (3, .35)], 1.15, 'keramik', .05); w.pop()
        w.at(0, M, z, PI / 2, 0, 0); w.lathe([(0, -.9), (2.3, -.9), (2.6, -.4), (2.6, .4), (2.3, .9), (0, .9)], 'bronze', 40, mod=lambda a, i: 1 + .025 * C(a * 12)); w.lathe([(1.0, -1.0), (1.2, -1.02), (1.2, 1.02), (1.0, 1.0)], 'tiefenlicht', 30); w.pop()
    w.loft([[V((x, y, z * q)) for x, y in ((-7.5, 27.4), (-5.6, 32.6), (5.6, 32.6), (7.5, 27.4))] for z, q in ((-3.6, 1), (3.6, 1))], 'panzer2', 0, .2); [w.slab([(-5.2, 31.8), (5.2, 31.8), (4.0, 37.5 + 1.6 * S(k * .9)), (-2.2, 38.8 + 1.2 * S(k * .9))], .22, 'panzer3', .03, Matrix.Translation((0, 0, -3.2 + k * .8))) for k in range(9)]; nut(w, (-6.9, 28.6, 3.75), (6.9, 28.6, 3.75), .28); nut(w, (-6.9, 28.6, -3.75), (6.9, 28.6, -3.75), .28)
    for sd in (-1, 1): rohr(w, [(sd * 6, 30, 0), (sd * 12, 31, 0), (sd * 17.4, 26, 0), (sd * 19.2, 18, 0), (sd * 18.6, 9, 0), (sd * 17.6, 3, 0)], .8, 'tiefstahl', 4, 14); rohr(w, [(sd * 5, 31.6, 1.8), (sd * 12.6, 33, 1.6), (sd * 19.2, 26.5, 1.6), (sd * 20.4, 17, 1.6), (sd * 18.2, 3, 2.6)], .36, 'bronze', 3, 10); kleinkram(w, sd * 15 - 2.6, sd * 15 + 2.6, -6, 6, 4.0, 14, 1.9)
    taster(w, 3, 32.4, 0, 9); taster(w, -3.6, 32.4, 1.5, 6, False); return w


def wirbelrad():
    """Laufrad der Wirbelkammer, 22 m, Achse z: elf gesichelte Blaetter zwischen Nabe und Laufring."""
    w = Work(7107); n = 11
    for k in range(n):
        a = k * 2 * PI / n
        def f(u, v, a=a): r = lerp(1.9, 10.9, u); tw = lerp(1.15, .34, u); c = lerp(2.2, 3.7, S(u * PI * .8)) * (v - .5); q = a + .62 * u ** 1.7 + c * C(tw) / max(2.4, r); return (C(q) * r, S(q) * r, c * S(tw) * 1.25)
        N = 14; J = 7; g = []; bm = bmesh.new()
        for s in range(N + 1):
            zeile = []
            for side in (1, -1):
                for t in (range(J + 1) if side > 0 else range(J - 1, 0, -1)):
                    p = V(f(s / N, t / J)); e = V(f(min(1, s / N + .01), t / J)) - V(f(max(0, s / N - .01), t / J)); g2 = V(f(s / N, min(1, t / J + .02))) - V(f(s / N, max(0, t / J - .02))); nn = e.cross(g2).normalized(); zeile.append(bm.verts.new(p + nn * side * .2 * (1 - .6 * s / N) * S((t / J) * PI) ** .6))
            g.append(zeile)
        for A, B in zip(g, g[1:]): [bm.faces.new((A[i], A[(i + 1) % len(A)], B[(i + 1) % len(A)], B[i])) for i in range(len(A))]
        bm.faces.new(g[0]); bm.faces.new(g[-1]); w.add(bm, ('panzer3', 'salzrand', 'panzer3')[k % 3], 0)
    for z in (-1.5, 1.5): w.tube([(C(a) * 11.1, S(a) * 11.1, z) for a in (i / 72 * 2 * PI for i in range(73))], .3, 'tiefstahl', 8)
    for i in range(33): a = i * 2 * PI / 33; w.at(C(a) * 11.15, S(a) * 11.15, 0, 0, 0, a); w.box(.5, .34, 3.0, 0, 0, 0, 'bronze' if i % 3 == 0 else 'panzer2', .05); w.pop()
    w.at(0, 0, 0, PI / 2, 0, 0); w.lathe([(0, -4.4), (.8, -4.0), (1.7, -2.9), (2.1, -1.8), (2.1, 1.8), (1.7, 2.9), (.8, 4.0), (0, 4.4)], 'panzer2', 40, mats=['bronze', 'bronze', 'panzer2', 'tiefstahl', 'panzer2', 'bronze', 'bronze']); [w.lathe([(2.05, y - .12), (2.25, y - .08), (2.25, y + .08), (2.05, y + .12)], 'tiefenlicht', 40) for y in (-1.5, 1.5)]; w.pop(); return w


def tiefenkammer():
    """Tiefenkammer, 16 m: eine aufgetauchte Kapsel. Gepanzerter Keil auf vier Stelzen, seitlich Druckflaschen, vorn nur ein Sehschlitz."""
    w = Work(7109); R = w.r; zug = lambda t: (lambda b, h: [(-b, 3.4), (-b * .74, 3.4 + h * .8), (-b * .3, 3.4 + h), (b * .3, 3.4 + h), (b * .74, 3.4 + h * .8), (b, 3.4), (b * .66, 3.4 - h * .7), (-b * .66, 3.4 - h * .7)])(4.3 * (1 - .78 * max(0, t) ** 1.9 - .18 * max(0, -t) ** 2), 2.9 * (1 - .62 * max(0, t) ** 1.7 - .25 * max(0, -t) ** 2)); Z = lambda t: t * 8.0
    w.loft([[V((a, b, Z(t))) for a, b in zug(t)] for t in (i / 10 - 1 for i in range(21))], 'tiefstahl', 0, 0); platten(w, lambda u, v: (lambda e: (e[0], e[1], Z(v * 2 - 1)))(umriss(zug(v * 2 - 1))(u)), 8, 10, PANZER, .2, .07, .04, .3)
    for t in (-.55, -.1, .32): p = zug(t); w.loft([[V((a * q, 3.4 + (b - 3.4) * q, Z(t) + d)) for a, b in p] for q, d in ((1.0, -.5), (1.13, -.34), (1.13, .34), (1.0, .5))], 'panzer2', 0, .06)
    for sd in (-1, 1): kessel(w, (sd * 4.9, 2.2, -2.2), (0, 0, 1), 1.15, 6.2, 5, 'panzer3', 'panzer2'); nut(w, (sd * 1.9, 4.5, 6.2), (sd * 2.9, 4.6, 3.9), .24); [kolben(w, (sd * 3.2, 1.6, z), (sd * 6.2, -4.5, z * 1.22), .36, .5) for z in (-5, 3.6)]; [w.tube([(sd * 6.2, -4.3, z * 1.22), (sd * 7.0, -11, z * 1.3)], [.55, .8], 'salzrand', 10) for z in (-5, 3.6)]
    w.slab([(-5.5, 5.6), (1.5, 6.0), (-1.0, 9.6), (-4.2, 10.2)], .7, 'panzer2', .1, Matrix.Translation((0, 0, 0)) @ Euler((0, PI / 2, 0)).to_matrix().to_4x4()); rohr(w, [(1.2, 6.1, -5.5), (1.6, 7.3, -3), (1.4, 6.6, 0), (1.0, 5.6, 2)], .24, 'bronze', 1.8); rohr(w, [(-1.3, 6.0, -6), (-2.0, 7.0, -4), (-4.6, 4.6, -3)], .3, 'tiefstahl', 1.6)
    put(w, w.lathe([(1.5, -.3), (1.9, -.2), (1.9, .2), (1.5, .35), (0, .35)], 'bronze', 32), (4.1, 4.0, -.4), hin((1, .25, 0))); put(w, w.lathe([(1.15, .34), (1.3, .4), (1.3, .44), (1.15, .46)], 'tiefenlicht', 30), (4.1, 4.0, -.4), hin((1, .25, 0)))
    kleinkram(w, -1.6, 1.6, -7, -1, 6.1, 9, 1.1); taster(w, -.8, 6.0, -6.4, 4.4); return w


def kondensator():
    """Kondensatorfeld, 27 m: neun Kuehlblaetter in einer Reihe, durch alle laufen dieselben Sammelrohre. Zwischen ihnen glimmt es, bei Nebel steht Dampf darueber."""
    w = Work(7111); R = w.r; sockel(w, [(-5.5, -13), (5.5, -13), (7.5, -10.5), (7.5, 10.5), (5.5, 13), (-5.5, 13), (-7.5, 10.5), (-7.5, -10.5)], -13, 3.0)
    for k in range(9):
        z = -10.4 + k * 2.6; h = 17 + 9 * S(k / 8 * PI * .78 + .35); w.slab([(-5.2, 2.6), (5.4, 2.6), (5.0, h * .55), (3.4, h * .86), (.4, h), (-2.6, h * .9), (-4.6, h * .5)], .34, 'panzer3', .05, Matrix.Translation((0, 0, z)))
        for x0, x1, a, b in ((-4.5, 4.6, .2, .2), (-4.4, 4.3, .42, .42), (-3.6, 3.4, .66, .66)): w.beam((x0, h * a, z), (x1, h * b, z), .62, .3, 'panzer2', .05)
        w.tube([(5.1, 2.8, z), (4.9, h * .55, z), (3.3, h * .86, z), (.3, h, z)], .22, 'tiefstahl', 7); [w.slab([(-4.2 + i * 1.25, 3.4), (-3.4 + i * 1.25, 3.4), (-3.5 + i * 1.1, h * (.78 if 1 < i < 6 else .5)), (-4.1 + i * 1.1, h * (.76 if 1 < i < 6 else .48))], .56, 'panzer', .03, Matrix.Translation((0, 0, z))) for i in range(7)]
        if k < 8: w.beam((-3.4, 3.15, z + 1.3), (3.8, 3.15, z + 1.3), .5, .2, 'tiefenlicht', .03)
    for x, y, r in ((-2.4, 5.6, .95), (2.6, 7.6, .8), (.2, 13.2, .7)): rohr(w, [(x, y - 3, -14.6), (x, y, -12.8), (x, y, 0), (x, y, 12.8), (x, y - 3, 14.6)], r, 'tiefstahl', 2.6, 14, 6)
    for sd in (-1, 1): kessel(w, (sd * .5, 4.3, sd * 12.6), (1, 0, 0), 1.3, 5, 4, 'panzer', 'bronze'); kleinkram(w, -5, 5, sd * 11.6 - .9, sd * 11.6 + .9, 2.9, 9, 1.4)
    nut(w, (7.1, 2.3, -9), (7.1, 2.3, 9), .26); taster(w, -1, 23.5, 0, 6); return w


def lotse():
    """Lotse, 14 m: unbemannter Schlepper auf zwei Tragkufen, der leere Kapseln einsammelt. Schwimmt an der Ankerkette."""
    w = Work(7113)
    def rumpf(L, b, h, y0, x, m): w.loft([[V((x + a, y0 + c, t * L * .5)) for a, c in ((-q * b, 0), (-q * b * .6, h * q), (q * b * .6, h * q), (q * b, 0), (q * b * .4, -h * .9 * q), (-q * b * .4, -h * .9 * q))] for t, q in ((-1, .55), (-.8, .9), (-.2, 1), (.4, .86), (.8, .42), (1, .08))], m, 0, .05)
    rumpf(14, 1.7, 1.25, 1.9, 0, 'panzer'); [(rumpf(10.5, .62, .6, .1, x, 'salzrand'), [w.slab([(0, 1.9), (x, .4), (x, .9), (0, 2.7)], .5, 'panzer2', .05, Matrix.Translation((0, 0, z))) for z in (-2.8, 1.8)]) for x in (-4.0, 4.0)]
    w.loft([[V((a * q, 2.9 + b * q, z)) for a, b in ((-1.1, 0), (-.7, 1.3), (.7, 1.3), (1.1, 0))] for z, q in ((-4.6, .7), (-3.4, 1), (.2, 1), (1.6, .5))], 'panzer2', 0, .06); nut(w, (-.72, 3.9, .5), (.72, 3.9, .5), .24); [nut(w, (sd * 1.5, 2.3, -5), (sd * 1.45, 2.3, 3), .18) for sd in (-1, 1)]
    put(w, w.lathe([(.9, -1.2), (1.1, -.9), (1.1, .9), (.7, 1.3), (0, 1.3)], 'keramik', 24), (0, 2.1, -7.0), hin((0, 0, -1))); w.tube([(0, 4.0, -3.4), (.5, 7.2, -4.2), (0, 9.2, -2.2), (0, 7.6, -.2)], [.22, .17, .12, .07], 'tiefstahl', 8); kleinkram(w, -.9, .9, -6, 3.8, 3.05, 8, .9); taster(w, 0, 4.1, -1.4, 2.6); return w


def signalstab():
    """Leuchte am Bahnrand, 4,8 m: eine gebogene Klinge, unter ihrer Spitze ein kalter Lichtbalken."""
    w = Work(7115); w.loft([quer(6, r, r, y, .3) for r, y in ((.75, -2.8), (.7, -.1), (.5, .35), (.34, .5))], 'salzrand', 0, .06); p = kurve([(-.1, .2, 0), (-.34, 1.8, 0), (-.05, 3.4, 0), (.75, 4.5, 0), (1.9, 4.75, 0)], 6)
    w.loft([[q + V((a * k, b * k, c * k)) for a, b, c in ((-.18, .06, 0), (0, 0, -.13), (.2, -.06, 0), (0, 0, .13))] for q, k in ((q, 1.15 - .75 * i / (len(p) - 1)) for i, q in enumerate(p))], 'panzer2', 0, .02); w.beam((.55, 4.18, 0), (1.95, 4.5, 0), .34, .2, 'keramik', .04); w.beam((.62, 4.08, 0), (1.88, 4.38, 0), .2, .14, 'flutlicht', .03)
    [w.box(.5, .2, .42, -.24, y, 0, 'bronze', .05) for y in (.9, 2.2)]; w.tube([(-.3, .3, .1), (-.55, 1.8, .1), (-.26, 3.3, .1)], .05, 'rubber', 5); return w


def weiser_aquilaris():
    """Abzweigweiser, 12 m: drei Panzerkeile an einem Pfeiler, jeder weiter in Fahrtrichtung (+x) gestreckt, in jeden sind drei Keile aus Licht eingelassen."""
    w = Work(7117); w.loft([quer(6, r, r * .8, y, 0, x) for r, y, x in ((2.5, -9, -1), (2.3, 0, -1), (1.5, 1.2, -1.1), (.95, 3, -1.2), (.8, 11.6, -1.3), (.4, 13, -1.3))], 'panzer2', 0, .08); taster(w, -1.3, 12.8, 0, 2.4)
    for y, l, h in ((1.9, 5.6, 2.8), (5.2, 7.2, 2.9), (8.6, 8.8, 2.9)):
        p = [(-.9, y), (l - 2.2, y), (l, y + h / 2), (l - 2.2, y + h), (-.9, y + h), (.9, y + h / 2)]; w.slab(p, .55, 'keramik', .08)
        for z in (-.3, .3): g = umriss(p); [w.beam((*g((i + .04) / 6), z), (*g((i + .96) / 6), z), .34, .3, 'panzer', .06) for i in range(6)]; [w.slab([(l * q - .2, y + .5), (l * q + .16, y + .5), (l * q + 1.05, y + h / 2), (l * q + .16, y + h - .5), (l * q - .2, y + h - .5), (l * q + .69, y + h / 2)], .2, 'bernstein', .02, Matrix.Translation((0, 0, z))) for q in (.2, .42, .64)]
        kolben(w, (-1.3, y + .2, 0), (-.2, y + h * .5, 0), .2)
    return w


def tunnelspant():
    """Spant der Seeroehre und der Stollen: gepanzerter Kastentraeger in Segmenten, Gelenke mit Presszylindern, Licht nur in den Kaempfern. Halbe Breite 28, Hoehe 26."""
    w = Work(7119); g = gewoelbe(28, 26, 72); N = len(g) - 1; prof = ((-.35, -1.35), (.55, -1.2), (1.05, -.6), (1.05, .6), (.55, 1.2), (-.35, 1.35)); w.loft([[p + n * q * .8 + V((0, 0, z * .84)) for q, z in prof] for p, n in g], 'tiefstahl', 0, 0)
    for a in range(0, N, 8):
        b = min(N, a + 7)
        for j in range(5): q0, z0, q1, z1 = *prof[j], *prof[j + 1]; platten(w, lambda u, v: (lambda i: g[i][0] + g[i][1] * lerp(q0, q1, u) + V((0, 0, lerp(z0, z1, u))))(int(round(lerp(a, b, v)))), 1, 1, PANZER, .14, .05, 0, 0, 1, max(1, b - a), .03, 0)
        p, n = g[min(N, b)]; put(w, w.box(2.0, 1.9, 3.1, 0, 0, 0, 'panzer2', .16), p + n * .35, hin(n)); put(w, w.lathe([(.55, -1.8), (.62, -1.6), (.62, 1.6), (.55, 1.8), (0, 1.8)], 'bronze', 20), p + n * .7, hin((0, 0, 1)))
    for e in (0, N):
        p = g[e][0]; sd = math.copysign(1, p.x); w.loft([quer(6, r, r * 1.1, y, 0, p.x) for r, y in ((2.6, -3.4), (2.4, .4), (1.7, 2.2), (1.2, 3.4))], 'panzer2', 0, .1); nut(w, (p.x - sd * 1.75, 1.0, -.9), (p.x - sd * 1.75, 1.0, .9), .3)
    for i in (12, N - 12): p, n = g[i]; d = (g[i + 1][0] - g[i - 1][0]).normalized(); w.beam(p + n * 1.1 - d * 1.5, p + n * 1.1 + d * 1.5, .7, .3, 'keramik', .04); w.beam(p + n * 1.2 - d * 1.3, p + n * 1.2 + d * 1.3, .34, .3, 'tiefenlicht', .03)
    return w


def pumpwerk():
    """Pumpwerk, 38 m: drei stehende Druckkessel, gegeneinander verspannt, davor der liegende Speicher. Rohre von Mannshoehe verbinden sie. Es drueckt das Wasser aus den Stollen der Tiefe."""
    w = Work(7121); R = w.r; sockel(w, [(-17, -12), (-9, -18), (9, -18), (16, -12), (17, 10), (10, 18), (-10, 18), (-17, 11)], -13, 3.2, 1.8, SALZ, 4)
    for x, z, r, h in ((-8.5, -6.5, 4.6, 27), (-9, 6.5, 4.2, 21), (.5, -1.0, 4.0, 33)):
        kessel(w, (x, 3.4 + h / 2, z), (0, 1, 0), r, h - 3, int(h / 2.5), 'panzer', 'panzer2', 'tiefenlicht'); w.at(x, 0, z); w.loft([quer(8, r * q, r * q, y, .39) for q, y in ((1.5, 2.9), (1.44, 5.2), (1.12, 6.4))], 'panzer2', 0, .1); [w.slab([(r * 1.0, 3), (r * 1.72, 3), (r * 1.2, h * .42), (r * 1.0, h * .5)], .6, 'panzer3', .08, Euler((0, k * PI / 3, 0)).to_matrix().to_4x4()) for k in range(6)]; kranz(w, r * 1.3, h * .72, r * .3, 1.0, 'bronze', 44); platten(w, lambda u, v: (C(u * 2 * PI) * r * 1.07, lerp(h * .18, h * .62, v), S(u * 2 * PI) * r * 1.07), 12, 4, PANZER, .2, .1, .35, .2, 2, 1); taster(w, 0, h + 5.0, 0, 4.5, h > 25); w.pop()
    kessel(w, (9.6, 7.0, .5), (0, 0, 1), 3.1, 21, 10, 'panzer3', 'panzer2', 'tiefenlicht'); [w.slab([(5.6, 2.8), (13.6, 2.8), (12.9, 6.6), (11.5, 4.5), (9.6, 3.8), (7.7, 4.5), (6.3, 6.6)], 1.3, 'panzer2', .12, Matrix.Translation((0, 0, z))) for z in (-8, -2.5, 3, 8.5)]
    for pts, r, m in (([(.5, 36.4, -1), (2, 39.5, -1), (7.2, 38, 0), (12.6, 30, .5), (13.6, 18, .5), (10.6, 10, .5)], 1.0, 'tiefstahl'), ([(-8.5, 30.6, -6.5), (-7, 33.5, -6), (-2.6, 32, -4), (-.5, 26, -2)], .8, 'tiefstahl'), ([(-9, 24.4, 6.5), (-8, 27.3, 7.5), (-3, 27, 9.5), (3.4, 20, 9.6), (9.6, 10, 9.0)], .9, 'bronze'), ([(9.6, 7, -11.5), (9, 7.6, -15.5), (2, 9, -16), (-6, 10, -13), (-8.5, 9, -10.5)], .75, 'panzer3'), ([(-13, 8, 6.5), (-16, 9, 4), (-16, 9, -3), (-13.2, 8, -6)], .7, 'tiefstahl')): rohr(w, pts, r, m, 3.4, 14)
    for a, b in (((-8.5, 20, -2), (-9, 20, 2.6)), ((-4.6, 24, -5), (-2.4, 24, -3.4)), ((-5.4, 15, 4.6), (-2.6, 15, 1.6)), ((-4.4, 12, -4.8), (-2.6, 12, -3.6))): kolben(w, a, b, .6)
    for a in ((11, 15.6, -9, 9), (-16, -13, -4, 4), (-4, 4, 8, 16), (1, 5, -16, -9)): kleinkram(w, *a, 3.1, 16, 2.4)
    nut(w, (17, 2.1, -9), (17, 2.1, 7), .3); return w


def tauchschacht():
    """Tauchschacht, 30 m: ein Ring ueber dem Abgrund, drei Krallen halten die Druckkapsel, die in die Tiefe faehrt. Aus dem Schacht kommt Licht."""
    w = Work(7123); R = w.r; w.lathe([(17.2, -12), (17.0, 1.0), (15.6, 2.8), (11.6, 3.2), (10.4, 2.4), (10.2, -9), (17.2, -12)], 'tiefstahl', 72); rund = lambda r0, r1, y0, y1: (lambda u, v: (C(u * 2 * PI) * lerp(r0, r1, v), lerp(y0, y1, v), S(u * 2 * PI) * lerp(r0, r1, v)))
    platten(w, rund(17.1, 17.0, -6, .9), 36, 3, SALZ, .22, mu=2); platten(w, rund(17.0, 15.7, 1.0, 2.8), 36, 1, PANZER, .2, mu=2); platten(w, rund(15.4, 11.8, 2.85, 3.2), 30, 1, PANZER, .2, mu=2, sinn=0); w.lathe([(10.3, 1.4), (10.1, 1.5), (10.1, 1.9), (10.3, 2.0)], 'tiefenlicht', 64); w.lathe([(10.3, -3), (0, -3.2)], 'abgrund', 48)
    for k in range(3):
        w.at(0, 0, 0, 0, -(k * 2 * PI / 3 + PI), 0); q = kurve([(14.2, 2.6, 0), (16.4, 9, 0), (16.2, 17, 0), (12.6, 24.5, 0), (6.6, 28.6, 0), (2.6, 27.4, 0)], 6); L = len(q) - 1; b = lambda t: lerp(2.5, .7, t ** 1.2)
        def zug(i): t = i / L; d = (q[min(L, i + 1)] - q[max(0, i - 1)]).normalized(); n = V((-d.y, d.x, 0)); return [q[i] + n * a * b(t) + V((0, 0, c * b(t))) for a, c in ((-.75, -.3), (-.2, -.72), (.75, -.5), (1.0, 0), (.75, .5), (-.2, .72), (-.75, .3))]
        w.loft([zug(i) for i in range(L + 1)], 'tiefstahl', 0, 0); platten(w, lambda u, v: (lambda i, t: V(umriss([tuple(p) for p in zug(i)])(u)).lerp(V(umriss([tuple(p) for p in zug(min(L, i + 1))])(u)), t))(min(L - 1, int(v * L * .99999)), v * L - min(L - 1, int(v * L * .99999))), 7, 15, PANZER, .2, .07, .04, .1)
        kolben(w, (12.0, 3.4, 0), (13.6, 15.2, 0), .7, .6); [kolben(w, (15.4, 3, z), (17.6, 12, z * .6), .42) for z in (-2.6, 2.6)]; nut(w, (17.9, 8.6, 0), (18.3, 14, 0), .3); w.rope((2.8, 27.2, 0), (1.6, 15.4, 0), 0, .12, 'rubber', 4); w.rope((3.4, 27.3, .5), (2.0, 15.0, .5), 0, .08, 'rubber', 4); rohr(w, [(13.0, 3, 2.6), (15.2, 9, 2.4), (15.0, 17, 2.0), (12.0, 23.4, 1.6), (7.0, 27, 1.2)], .3, 'bronze', 2.6); kleinkram(w, 12.4, 15.2, -6, -3.2, 3.1, 7, 1.5); kleinkram(w, 12.4, 15.2, 3.2, 6, 3.1, 7, 1.5); w.pop()
    w.at(0, 10.8, 0); w.lathe([(0, -4.4), (1.6, -4.0), (3.0, -2.6), (3.5, -.6), (3.5, 1.4), (2.9, 3.0), (1.6, 4.1), (0, 4.4)], 'panzer2', 48); platten(w, lambda u, v: (C(u * 2 * PI) * (3.56 - 1.1 * (2 * v - 1) ** 4), lerp(-2.4, 2.9, v), S(u * 2 * PI) * (3.56 - 1.1 * (2 * v - 1) ** 4)), 12, 4, PANZER, .2, .08, 0, .2, 2, 1); kranz(w, 4.2, .3, .9, 1.0, 'bronze', 48, None, 'tiefenlicht'); [kolben(w, (C(a) * 3.0, -2.4, S(a) * 3.0), (C(a) * 3.9, -6.2, S(a) * 3.9), .3) for a in (k * PI / 3 for k in range(6))]; w.lathe([(1.2, 4.1), (1.5, 4.3), (1.5, 5.0), (.6, 5.4), (0, 5.4)], 'bronze', 30); w.pop()
    return w


def entlastung():
    """Entlastungsbatterie, 40 m: elf Schaechte blasen den Ueberdruck der Stollen ab. Gestaffelt wie eine Mauer gegen die See, oben Lamellen, unten der Sammler."""
    w = Work(7125); R = w.r; sockel(w, [(-11, -14), (6, -14), (12, -9), (12, 9), (6, 14), (-11, 14), (-13, 10), (-13, -10)], -14, 3.0, 1.6, SALZ, 3)
    for k, (x, z, h, r) in enumerate(((-7, -10.4, 23, 2.2), (-7.6, -5.4, 31, 2.5), (-8, 0, 40, 2.8), (-7.6, 5.6, 34, 2.5), (-7, 10.6, 26, 2.2), (-2.2, -8.2, 18, 2.0), (-2.6, -2.8, 27, 2.3), (-2.6, 2.8, 29, 2.3), (-2.2, 8.2, 20, 2.0), (2.6, -5.4, 14, 1.8), (2.6, 5.4, 15.5, 1.8))):
        w.at(x, 0, z, 0, .2 * S(k * 2.1), 0); g = lambda q: [(C(a) * q, S(a) * q) for a in (i * PI / 3 + PI / 6 for i in range(6))]; w.loft([[V((a, y, b)) for a, b in g(r * q)] for q, y in ((1.25, 2.6), (1.2, 4.4), (.92, 5.4), (.92, h * .8), (1.06, h * .82), (1.06, h - 1.2), (.8, h))], 'tiefstahl', 0, .08); platten(w, lambda u, v: (lambda e: (e[0], lerp(5.6, h * .79, v), e[1]))(umriss(g(r * .95))(u)), 6, int(h / 3.2), PANZER, .2, .08, .05, .3)
        for i in range(6):
            y = h * .835 + i * (h * .15 - .8) / 6; w.loft([[V((a, y + d, b)) for a, b in g(r * q)] for q, d in ((1.1, 0), (1.26, .1), (1.26, .24), (1.08, .5))], ('panzer3', 'panzer2')[i % 2], 0, .03)
        w.lathe([(r * .6, h - .2), (r * .66, h + .1), (r * .5, h + .12), (r * .48, h - 1.4), (0, h - 1.5)], 'keramik', 24); [kranz(w, r * 1.16, h * q, r * .3, .7, 'bronze', 36) for q in (.3, .6)]
        if k % 2 == 0: a = PI / 3 * round(k * .7); nut(w, (C(a) * r * 1.03, h * .36, S(a) * r * 1.03), (C(a) * r * 1.03, h * .55, S(a) * r * 1.03), .24)
        w.pop()
    for y, r, x in ((8, 1.5, 6.4), (11.4, .9, 4.4)): rohr(w, [(x - 3, y - 4, -13), (x, y, -10.5), (x + 1.2, y, -3), (x + 1.2, y, 3), (x, y, 10.5), (x - 3, y - 4, 13)], r, 'tiefstahl' if r > 1 else 'bronze', 3, 16)
    for z in (-9, -4.5, 0, 4.5, 9): rohr(w, [(7.2, 8, z), (5.2, 10.5, z), (1.6, 11, z * .96), (-1.6, 9.5, z * .92)], .62, 'panzer3', 2.4, 12); kolben(w, (9.8, 3, z + 1.4), (7.8, 7.0, z + 1.4), .36)
    kessel(w, (9.2, 4.6, 0), (0, 0, 1), 1.5, 9, 6, 'panzer', 'bronze', 'rotlicht'); kleinkram(w, 2, 11, -12, -6, 2.9, 12, 2.0); kleinkram(w, 2, 11, 6, 12, 2.9, 12, 2.0); taster(w, -8, 39.8, 0, 7); nut(w, (11.9, 2.0, -8), (11.9, 2.0, 8), .3); return w


def gleiterdock():
    """Gleiterdock, 33 m: sechs Klauen halten einen Tiefseegleiter ueber Wasser, in der Mitte steht sein Rumpf offen. Ueber ihm faehrt ein Arm mit Brennern."""
    w = Work(7127); R = w.r; sockel(w, [(-12, -16), (9, -16), (13, -11), (13, 11), (9, 16), (-12, 16), (-15, 11), (-15, -11)], -13, 3.0, 1.6, SALZ, 3)
    for z in (-10.5, 0, 10.5):
        for sd, top in ((-1, 31), (1, 15)):
            q = kurve([(sd * 9.6 - 1, 2.4, z), (sd * 12.2 - 1, 8, z), (sd * 11.4 - 1, top * .62, z), (sd * (8.2 if sd > 0 else 7.6) - 1, top * .92, z), (sd * (4.4 if sd > 0 else -1) - 1, top if sd < 0 else top + .6, z)], 6); L = len(q) - 1; b = lambda t: lerp(1.9, .6, t ** 1.3)
            def zug(i): t = i / L; d = (q[min(L, i + 1)] - q[max(0, i - 1)]).normalized(); n = V((-d.y, d.x, 0)); return [q[i] + n * a * b(t) + V((0, 0, c * b(t))) for a, c in ((-.8, -.5), (0, -.8), (.8, -.5), (.8, .5), (0, .8), (-.8, .5))]
            w.loft([zug(i) for i in range(L + 1)], 'tiefstahl', 0, .05); platten(w, lambda u, v: (lambda i, t: V(umriss([tuple(p) for p in zug(i)])(u)).lerp(V(umriss([tuple(p) for p in zug(min(L, i + 1))])(u)), t))(min(L - 1, int(v * L * .99999)), v * L - min(L - 1, int(v * L * .99999))), 6, 11 if sd < 0 else 7, PANZER, .18, .07, .04, .1); kolben(w, (sd * 5 - 1, 3, z), (sd * 10.4 - 1, 10, z), .5)
    w.beam((1.2, 31.4, -13), (1.2, 31.4, 13), 1.6, 1.1, 'panzer2', .12); nut(w, (1.2, 30.7, -12), (1.2, 30.7, 12), .26); w.beam((-8, 27.5, -12.5), (-8, 27.5, 12.5), 1.0, .8, 'bronze', .1)
    # der Gleiter
    zg = lambda t: (lambda b, h: [(-1 - b, 12.4), (-1 - b * .5, 12.4 + h), (-1 + b * .5, 12.4 + h), (-1 + b, 12.4), (-1 + b * .46, 12.4 - h * .8), (-1 - b * .46, 12.4 - h * .8)])(4.6 * (1 - abs(t) ** 2.3) ** .7 + .2, 2.7 * (1 - abs(t) ** 2.1) ** .7 + .15); w.loft([[V((a, b, t * 15.5)) for a, b in zg(t)] for t in (i / 14 - 1 for i in range(29))], 'keramik', 0, 0); platten(w, lambda u, v: (lambda e, t: (e[0], e[1], t * 15.5))(umriss(zg(v * 2 - 1))(u), v * 2 - 1), 6, 18, ('panzer3', 'salzrand', 'panzer3', 'panzer'), .16, .06, .02, .2, 1, 1, .03, 0, lambda p: -5 < p.z < 2.4 and p.y > 12.5)
    for z in range(-4, 3): w.loft([[V((a, b, z + d)) for a, b in zg(z / 15.5)] for d in (-.14, .14)], 'bronze', 0, .03)
    w.box(3.4, 1.4, 5.6, -1, 13.0, -1.2, 'tiefstahl', .1); kleinkram(w, -2.6, .6, -3.8, 1.4, 13.6, 16, 1.2); [w.slab([(-1, 12), (sd * 9 - 1, 10.6), (sd * 10.4 - 1, 11.2), (sd * 3 - 1, 13.4)], .5, 'panzer3', .06, Matrix.Translation((0, 0, 7.5)) @ Euler((0, sd * .3, 0)).to_matrix().to_4x4()) for sd in (-1, 1)]; [nut(w, (sd * 3.0 - 1, 13.6, 8), (sd * 1.7 - 1, 13.2, 12.4), .2) for sd in (-1, 1)]
    w.box(2.6, 1.6, 2.6, 1.2, 29.9, -2, 'panzer', .14); w.tube([(1.2, 29, -2), (1.6, 24, -2.2), (.2, 20.5, -1.6), (-.6, 16.6, -1.2)], [.5, .36, .3, .18], 'tiefstahl', 12); [put(w, w.lathe([(.5, -.6), (.66, -.4), (.66, .4), (.5, .6)], 'bronze', 20), p, hin((0, 0, 1))) for p in ((1.6, 24, -2.2), (.2, 20.5, -1.6))]; put(w, w.lathe([(0, -.5), (.24, -.3), (.2, 0), (0, .2)], 'flutlicht', 14), (-.65, 16.2, -1.2))
    rohr(w, [(-13, 3, -6), (-14, 10, -6), (-12.4, 17, -5), (-6, 15.6, -3), (-2, 14.2, -2)], .34, 'rubber', 0, 10); rohr(w, [(8.6, 3, 5), (9.8, 7, 5), (6, 9.6, 4), (1.4, 10.4, 3)], .3, 'rubber', 0, 10); [kessel(w, (-11.4, 5.4, z), (0, 1, 0), 1.5, 3.4, 4, 'panzer', 'bronze') for z in (-5.4, 5.4)]; kleinkram(w, 5, 11, -14, 14, 2.9, 22, 2.0); nut(w, (12.9, 2.0, -10), (12.9, 2.0, 10), .3); taster(w, 1.2, 32, 12, 4); return w


def kieldock():
    """Kieldock, 25 m hoch, 40 m lang: ein Rumpf im Bau. Zwoelf kantige Spanten, das Heck schon gepanzert, der Bug noch offen. Der Bauportal-Bogen haengt darueber."""
    w = Work(7129); R = w.r; sockel(w, [(-10, -20), (9, -20), (13, -15), (13, 15), (9, 20), (-10, 20), (-13, 15), (-13, -15)], -13, 2.8, 1.6, SALZ, 3)
    def zug(t): b = 7.6 * (1 - .74 * max(0, t) ** 2 - .3 * max(0, -t) ** 2); h = 13 * (1 - .5 * max(0, t) ** 2.2 - .12 * max(0, -t) ** 2); return [(-b * .2, 4.2), (-b * .8, 5.6), (-b, 9), (-b * .9, 4.2 + h * .74), (-b * .5, 4.2 + h), (b * .5, 4.2 + h), (b * .9, 4.2 + h * .74), (b, 9), (b * .8, 5.6), (b * .2, 4.2)]
    for i in range(12): t = i / 11 * 2 - 1; z = t * 17.5; p = zug(t); w.loft([[V((a + (x - a) * q, b + (y - b) * q, z + d)) for (x, y), (a, b) in zip(p, [(0, 9.5)] * 10)] for q, d in ((1, -.4), (1, .4))], 'panzer2', 0, .06, (False, False)); g = umriss(p); [w.beam((*g(k / 20), z), (*g((k + 1) / 20), z), .75, .55, 'panzer3' if i % 3 else 'bronze', .06) for k in range(20)]
    platten(w, lambda u, v: (lambda e, t: (e[0] * 1.03, 9.5 + (e[1] - 9.5) * 1.03, t * 17.5))(umriss(zug(v * 2 - 1))(u), v * 2 - 1), 10, 22, PANZER, .22, .08, .06, .2, 1, 1, .04, 0, lambda p: p.z > 1.5 + 5 * S(p.y * .7 + p.x) or (p.y > 14 and p.z > -6))
    for k in range(10): a, b = zug(-1)[k], zug(1)[k]; w.tube([(zug(t)[k][0] * .97, 9.5 + (zug(t)[k][1] - 9.5) * .97, t * 17.5) for t in (i / 20 - 1 for i in range(41))], .2, 'tiefstahl', 7)
    kessel(w, (0, 9, -6), (0, 0, 1), 2.7, 11, 6, 'panzer', 'bronze', 'tiefenlicht'); rohr(w, [(0, 9, 1), (1, 10.5, 5), (-1, 9.5, 9), (0, 8.6, 13)], .7, 'tiefstahl', 2.4, 14); [put(w, w.lathe([(1.5, -1), (2.2, .6), (2.4, 1.6), (2.2, 1.7), (1.3, .2)], 'keramik', 30), (x, 9.5, -18.4), hin((0, 0, -1))) for x in (-3, 3)]
    for z in (-15, -7.5, 0, 7.5, 15): [w.slab([(sd * 4, 2.6), (sd * 10.5, 2.6), (sd * 9.2, 7.4), (sd * 7.4, 8.6), (sd * 5.6, 5.4)], 1.0, 'panzer2', .1, Matrix.Translation((0, 0, z))) for sd in (-1, 1)]
    for z in (4.5, 9.5):
        q = [(-12, 2.6), (-13, 12), (-10.5, 20), (-5, 24.4), (5, 24.4), (10.5, 20), (13, 12), (12, 2.6)]; [w.beam((*a, z), (*b, z), 1.3, 1.3, 'panzer', .12) for a, b in zip(q, q[1:])]; [w.box(1.9, 1.9, 1.9, *p, z, 'bronze', .2) for p in q[1:-1]]; nut(w, (-4.6, 23.6, z), (4.6, 23.6, z), .26, 'flutlicht')
    for y, x in ((12, 13), (20, 10.5), (24.4, 5), (24.4, -5), (20, -10.5), (12, -13)): w.beam((x, y, 4.5), (x, y, 9.5), .7, .7, 'tiefstahl', .06)
    for x, a in ((-3.6, .5), (3.2, -.4)): w.box(1.8, 1.5, 2.2, x, 23.0, 7, 'panzer', .12); w.tube([(x, 22.4, 7), (x + a * 3, 20.4, 7.6), (x + a * 1.2, 18.0, 8.4)], [.34, .26, .12], 'tiefstahl', 10); put(w, w.lathe([(0, -.4), (.2, -.2), (.16, 0), (0, .2)], 'flutlicht', 12), (x + a * 1.1, 17.8, 8.5))
    kleinkram(w, 7, 11.6, -18, 18, 2.7, 26, 2.2); kleinkram(w, -11.6, -8, -18, 18, 2.7, 20, 2.2); nut(w, (12.9, 1.9, -13), (12.9, 1.9, 13), .3); taster(w, -5, 25, 7, 5); return w


TEILE = (druckturm, sperrtor, wirbelkammer, wirbelrad, tiefenkammer, kondensator, lotse, signalstab, weiser_aquilaris, tunnelspant, pumpwerk, tauchschacht, entlastung, gleiterdock, kieldock)
