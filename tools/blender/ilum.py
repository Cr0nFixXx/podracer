# Bauwerke, Eis und Fels an den beiden Strecken von Ilum, in Blender modelliert (Schritte 2R, 2RA, 2RB, 30.12.2026). Alles eigene Entwuerfe.
#
#   blender -b -P tools/blender/ilum.py -- src/assets/kits/ilum.json [--only stimmgabel,firnblock] [--bild /ordner]
#
# Kristallschlucht, "Die Lauscher": ein Volk, das dem Eis zuhoerte. Es schnitt schmale Hallen in dunklen Schiefer, baute Tuerme wie Stimmgabeln und liess ueberall einen Spalt
# offen, damit der Wind hineinfindet. Gletscherbruch, Schiefer, Kristall nur als Fuge und als seltene Wegmarke. Heute sind nur Expeditionen da, ihre Zelte leuchten warm.
# Prismen-Ring, "Das Lichtwerk": eine verlassene Anlage, die Sonnenlicht einfing, buendelte und zerlegte. Heller Spatstein, Spiegel, dreikantige Prismen, Saeulenquarzit.
# Kein Teil steht an beiden Strecken. Werkzeuge und Format wie in tatooine.py. Danach immer: node tools/blender/pack.mjs src/assets/kits/ilum.json und npm run build.
# +x zeigt zur Bahn, y nach oben, z laengs der Bahn. Tore und Rippen: x quer ueber die Bahn.
import base64, json, math, os, random, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh, bpy
from mathutils import noise
import tatooine as T
from tatooine import Euler, Matrix, PI, V, Work, ngon
from ando import bogen, gewoelbe, put, quer
from oovo import achse, haut, hin

# Neue Stoffe nur hinten anfuegen, die Nummern stehen in den fertigen Teilen
T.MATS += [('klinge', 0x4b4f57, .86, 2, 0), ('klinge2', 0x575c65, .86, 2, 0), ('halle', 0x686e78, .7, 2, 0), ('halle2', 0x5a606a, .7, 2, 0), ('firn', 0xdfe6ec, .84, 6, 0), ('gletscher', 0xacc8d4, .26, 0, 0), ('gletscher2', 0xa3c1cf, .24, 0, 0), ('tiefeis', 0x6f9bb1, .16, 0, 0), ('truebeis', 0xb9cdd6, .4, 0, 0),
           ('kristall', 0xd3e4ed, .06, 3, 0), ('kristall2', 0xa8c2d4, .07, 3, 0), ('kern', 0x9ccbe8, 1, 4, 0), ('kern2', 0xbab6e2, 1, 4, 0), ('quarz', 0xa5adb3, .4, 2, 0), ('quarz2', 0x949ca3, .42, 2, 0), ('rauchquarz', 0x6b727a, .34, 2, 0), ('spat', 0xc0bcb0, .82, 2, 0), ('spat2', 0xa9a598, .84, 2, 0),
           ('spiegel', 0xdde5ea, .09, 1, 0), ('fassung', 0x555a60, .46, 1, 0), ('messglas', 0x7c6c54, .42, 1, 0), ('nacht', 0x14171b, .9, 0, 0), ('zelt', 0xc4652f, .86, 3, 0), ('zelt2', 0xd9d0bf, .86, 3, 0), ('lampe', 0xffc27d, 1, 4, 0), ('kiste', 0x5e6b70, .6, 0, 0), ('rumpf', 0x7d837f, .6, 0, 0), ('rumpf2', 0x5d6466, .64, 0, 0), ('leine', 0x9a8f7c, .95, 3, 0)]
T.MI.update({m[0]: i for i, m in enumerate(T.MATS)})
MI = T.MI
C, S = math.cos, math.sin
Z = V((0, 0, 1))
n_ = lambda x, y=0., z=0.: noise.noise(V((x, y, z)))


# ---------------------------------------------------------------- Werkzeuge
def fels(w, seed, sx, sy, sz, at=(0, 0, 0), sub=5, schnitte=12, lage=(.34, .9, .22), dicke=.17, stoffe=('klinge', 'klinge2'), schnee=.56, rau=1.0, stufe=.07):
    """Schiefer oder Eis: Schnittflaechen, Spaltlagen mit Kanten in einer Richtung, oben Schnee."""
    R = random.Random(seed); rund = lambda: V((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized(); E = [(rund(), R.uniform(.5, .86)) for _ in range(schnitte)]; n0 = V(lage).normalized(); o = V((seed * 1.7 % 91, seed * .9 % 77, seed * 2.3 % 83)); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    for v in bm.verts:
        p = v.co.normalized(); q = p.copy()
        for n, d in E:
            e = q.dot(n) - d
            if e > 0: q -= n * e * .96
        f = p * 2.0 + o; k = q.dot(n0) / dicke + .5 * noise.noise(f * .9); k -= math.floor(k); q *= 1 + rau * (.10 * noise.fractal(f, 1, 2.1, 5) + stufe * (k - .5) + .05 * (.42 - noise.voronoi(f * 2.1)[0][0]) + .018 * noise.noise(f * 7)); v.co = V((q.x * sx, q.y * sy, q.z * sz)) + V(at)
    ob = w.add(bm, stoffe[0], 0)
    for f in ob.data.polygons: c = f.center; k = noise.noise(c * .21 + o) + .5 * noise.noise(c * .8 + o); f.material_index = MI['firn' if f.normal.y > schnee + .2 * k else stoffe[1] if k > .12 else stoffe[0]]
    return ob


def eisblock(w, p, s, seed, sub=3): R = random.Random(seed); return fels(w, seed, s * R.uniform(.8, 1.2), s * R.uniform(.7, 1.05), s * R.uniform(.8, 1.2), p, sub, 9, (.1, 1, .2), .5, ('gletscher', 'gletscher2'), .6, .45, .03)


def wehe(w, x, z, lx, lz, h, seed=0, n=24, tief=2.2, lee=.35):
    """Schneewehe: flach auf der Windseite, steil im Lee, geschlossener Koerper."""
    bm = bmesh.new(); g = []
    for i in range(n + 1):
        a = i / n * 2 - 1; row = []
        for j in range(n + 1):
            b = j / n * 2 - 1; r = math.hypot(a - lee * (1 - b * b) * .3, b); e = max(0, 1 - r * r); y = h * e ** 1.15 * (1 + .22 * noise.noise(V((a * 2.3 + seed, b * 2.3, 0)))) + .05 * S((x + a * lx) * 3.1 + 2 * b) * e; rand = i in (0, n) or j in (0, n); row.append(bm.verts.new((x + a * lx, -tief if rand else y - (.25 if e == 0 else 0), z + b * lz)))
        g.append(row)
    for a, b in zip(g, g[1:]):
        for j in range(n): bm.faces.new((a[j], a[j + 1], b[j + 1], b[j]))
    bm.faces.new([g[i][0] for i in range(n + 1)] + [g[n][j] for j in range(1, n + 1)] + [g[i][n] for i in range(n - 1, -1, -1)] + [g[0][j] for j in range(n - 1, 0, -1)]); return w.add(bm, 'firn', 0)


def kristall(w, a, b, r, stoff='kristall', n=6, seed=1, spitze=1.5, stufen=5):
    """Gewachsener Kristall: ungleiche Seiten, Wachstumsringe, schiefe Spitze."""
    a, b = V(a), V(b); d = b - a; L = d.length; t = d / L; x = (V((0, 1, 0)) if abs(t.y) < .9 else V((1, 0, 0))).cross(t).normalized(); y = t.cross(x); R = random.Random(seed); f = [R.uniform(.8, 1.18) for _ in range(n)]; turn = R.uniform(0, 2); secs = []; H = max(L * .55, L - spitze * r)
    for i in range(stufen + 1): q = i / stufen; rr = r * (1.05 - .13 * q + .03 * (1 if i % 2 else -1)); secs.append([a + t * H * q + (x * C(turn + k * 2 * PI / n) + y * S(turn + k * 2 * PI / n)) * rr * f[k] for k in range(n)])
    top = b + x * r * R.uniform(-.3, .3) + y * r * R.uniform(-.3, .3); secs.append([top + (x * C(turn + k * 2 * PI / n) + y * S(turn + k * 2 * PI / n)) * r * .07 for k in range(n)]); return w.loft(secs, stoff, 0, min(.05, r * .06))


def schlitz(w, x, y, z, h, b=.5, tief=.8, rahmen='halle2', licht='nacht'):
    """Hoher schmaler Spalt in einer Wand nach +x: dunkle Tiefe, zwei Lamellen, Sturz."""
    w.box(.14, h, b, x + .04, y + h / 2, z, licht, .01); [w.box(tief, h + .7, .3, x + tief / 2 - .12, y + h / 2 + .15, z + q * (b / 2 + .15), rahmen, .05) for q in (-1, 1)]; w.box(tief * 1.25, .36, b + 1.0, x + tief * .58, y + h + .3, z, rahmen, .06); w.box(tief * 1.1, .1, b + .8, x + tief * .55, y + h + .52, z, 'firn', .03)


def haube(w, x, y, z, lx, lz, h=.5, power=4.0): w.loft([[(x + a * q, yy, z + b * q) for a, b in ngon(lx, lz, 20, power)] for yy, q in ((y - .1, 1.0), (y + h * .55, .985), (y + h * .9, .88), (y + h, .66))], 'firn', 0, 0)


def block(w, W, H, D, x, y, z, mat='halle', top=.93, lagen=0):
    """Geschnittener Monolith mit feinen Lagerfugen."""
    n = lagen or max(1, round(H / 3.4))
    for i in range(n): q = lambda t: 1 + (top - 1) * t; a, b = i / n, (i + 1) / n; w.loft([[(x + c * q(t), y + H * t + e, z + s * q(t)) for c, s in ngon(W / 2 * k, D / 2 * k, 20, 9)] for t, e, k in ((a, .02, .985), (a, .12, 1), (b, -.12, 1), (b, -.02, .985))], mat if i % 3 else ('halle2' if mat == 'halle' else mat), 0, 0)


def zapfen(w, a, b, n, lo, hi, r=.12):
    a, b = V(a), V(b)
    for _ in range(n): h = w.r.uniform(lo, hi) * (1 if w.r.random() < .65 else .4); q = r * (.55 + h / hi); put(w, w.lathe([(q, .1), (q * .9, -.12 * h), (q * .48, -.56 * h), (q * .15, -.9 * h), (0, -h)], 'gletscher', 7), a.lerp(b, w.r.random()))


def zinke(w, p0, p1, p2, p3, a0, a1, d0, d1, mat='halle', n=16, up=Z, naht=None, ecken=10):
    """Gebogener Pfeiler mit Platten, auf Wunsch eine Kristallfuge auf der Seite `naht`."""
    P = bogen(p0, p1, p2, p3, n); w.loft(quer(P, lambda q: a0 + (a1 - a0) * q, lambda q: d0 + (d1 - d0) * q, ecken, 3.6, up), mat, 1, .05, tints=(mat, mat, 'halle2' if mat == 'halle' else 'spat2' if mat == 'spat' else mat), gap=.1, deep=.07)
    if naht: w.tube([p + V(naht) * (a0 + (a1 - a0) * i / n) * 1.01 for i, p in enumerate(P)][2:-1], .1, 'kern', 5)
    return P


# ---------------------------------------------------------------- Kristallschlucht: die Lauscher
def klangtor():
    """Klangtor: zwei gegabelte Pfeiler neigen sich ueber die Bahn, ohne sich zu beruehren. Zwischen ihnen haengt eine Klinge aus Kristall."""
    w = Work(6101); R = w.r
    for s in (-1, 1):
        block(w, 11, 15, 15, s * 43.5, -13, 0, 'halle', .94); block(w, 8.4, 6, 11, s * 43.2, 2, 0, 'halle2', .9); haube(w, s * 43.5, 2.0, 0, 5.2, 7.1, .5); schl = [(z, 7 + 2 * (abs(z) < 1)) for z in (-3.4, 0, 3.4)]
        for z, h in schl: w.at(s * 43.2, 0, 0, 0, 0 if s < 0 else PI, 0); schlitz(w, 4.0, -.6, z, h - 1.6, .55, .7); w.pop()
        zinke(w, (s * 43.6, 6, 0), (s * 46.5, 17, 0), (s * 44, 25, 0), (s * 41.6, 29, 0), 3.0, 2.3, 4.4, 4.8, 'halle', 9)
        for z in (-1, 1):
            P = zinke(w, (s * 42.2, 26, z * 1.9), (s * 41, 34, z * 5.6), (s * 36, 42, z * 4.2), (s * 26.5, 51 - 3 * (z > 0), z * 3.2), 2.0, .55, 1.9, .6, 'halle', 15, naht=(-s * .8, -.2, 0)); haube(w, P[-1].x, P[-1].y - .1, P[-1].z, .6, .6, .3)
            w.rope(P[-2], (s * 15.5, 43.2, z * .1), .5, .07, 'leine', 8); zapfen(w, P[8], P[13], 9, .8, 2.8)
        fels(w, 611 + s, 8, 7, 9, (s * 46, -3, 6), 5); fels(w, 617 + s, 6, 5, 6, (s * 47, -2, -8), 4); wehe(w, s * 40, 3, 7, 11, 2.0, s + 3)
    w.slab([(-17, 41.6), (-9, 38.2), (4, 36.4), (13, 38.0), (17.5, 41.8), (15, 44.0), (3, 43.0), (-8, 43.4), (-15, 44.4)], .55, 'kristall', .16); w.tube([(-15, 42.6, .32), (-4, 40.4, .32), (6, 39.6, .32), (15, 42, .32)], .07, 'kern', 5); w.tube([(-15, 42.6, -.32), (-4, 40.4, -.32), (6, 39.6, -.32), (15, 42, -.32)], .07, 'kern', 5); zapfen(w, (-10, 38.6, 0), (12, 37.4, 0), 14, .5, 1.9, .1); return w


def stimmgabel():
    """Stimmgabel, 48 m: Turm der Lauscher. Der Schaft oeffnet sich in zwei Zinken, dazwischen haengt eine Kristallklinge, die im Wind klingt."""
    w = Work(6103); R = w.r; fels(w, 6103, 14, 9, 13.5, (0, -4.5, 0), 6, 14); block(w, 12, 15, 12, 0, -9, 0, 'halle', .9); haube(w, 0, 5.9, 0, 5.5, 5.5, .5); prof = [(6, 4.6), (12, 4.1), (18, 3.7), (21, 4.0), (24, 4.5)]
    w.loft([[(x, y, z) for x, z in ngon(r * .86, r, 16, 4.5, PI / 16)] for y, r in prof], 'halle', 1, .06, tints=('halle', 'halle', 'halle2'), gap=.12, deep=.09); [schlitz(w, 3.75 - .1 * abs(z), 7.4 + abs(z) * .4, z, 9.5 - abs(z) * 1.6, .5, .75, licht='lampe' if z == 0 else 'nacht') for z in (-1.9, 0, 1.9)]
    w.loft([[(x, y, z) for x, z in ngon(r * .9, r * 1.12, 28, 5)] for y, r in ((23.6, 4.6), (24.0, 5.4), (24.6, 5.5), (24.9, 5.2))], 'halle2', 0, .05); haube(w, 0, 24.8, 0, 4.6, 5.7, .35, 5)
    for z in (-1, 1):
        P = zinke(w, (0, 24, z * 3.2), (0, 31, z * 5.8), (0, 40, z * 4.8), (0, 49 - 3 * (z > 0), z * 3.3), 1.75, .62, 1.5, .5, 'halle', 15, V((1, 0, 0))); w.tube([p + V((0, 0, -z * (1.7 - 1.1 * i / 15))) for i, p in enumerate(P)][1:-1], .1, 'kern', 5); haube(w, 0, P[-1].y - .1, P[-1].z, .6, .7, .35); w.rope(P[13], (0, 41.4, 0), .3, .06, 'leine', 6); zapfen(w, P[4] + V((.3, -1, 0)), P[9], 6, .6, 2)
    w.slab([(-.05, 29), (1.2, 33), (1.5, 38), (.5, 41.6), (-.6, 41.4), (-1.4, 37), (-1.0, 32.5)], .36, 'kristall', .1, Euler((0, PI / 2, 0)).to_matrix().to_4x4())
    for i in range(34): a = .5 + i * .17; r = 6.6 - .02 * i; w.box(1.9, .3, 1.0, C(a) * r, -2.2 + i * .25, S(a) * r, 'halle2', .04, ry=-a); w.box(1.7, .07, .8, C(a) * r, -2.0 + i * .25, S(a) * r, 'firn', .02, ry=-a)
    wehe(w, 7, -3, 7, 8, 2.2, 5); [fels(w, 6110 + i, R.uniform(1.4, 3), R.uniform(1.4, 3.6), R.uniform(1.4, 3), (C(a) * 11, -.6, S(a) * 11), 4, 9) for i, a in enumerate((.9, 2.3, 3.6, 5.2))]; return w


def lauschhalle():
    """Lauschhalle: drei geschnittene Schieferbloecke, dazwischen Spalte fuer den Wind, eine Tuer ohne Griff, halb zugeweht."""
    w = Work(6105); R = w.r
    for z, h, d, x, W in ((0, 16, 7.0, -.6, 10), (-6.6, 11, 5.0, 0, 9), (6.4, 8, 5.2, .5, 8.4)): block(w, W, h + 11, d, x, -11, z, 'halle', .95); haube(w, x, h, z, W * .46, d * .46, .6)
    for z, y, h, l in ((-1.7, 6, 7.6, 'nacht'), (0, 7.2, 7.4, 'lampe'), (1.7, 6, 7.6, 'nacht')): schlitz(w, 4.25, y, z, h, .46, .8, licht=l)
    for z, y, h, l in ((-7.6, 3.2, 5.8, 'nacht'), (-5.6, 3.2, 5.8, 'nacht'), (5.4, 2.4, 3.8, 'lampe'), (7.4, 2.4, 3.8, 'nacht')): schlitz(w, 4.35, y, z, h, .42, .7, licht=l)
    w.box(.5, 5.2, 3.0, 4.3, 2.2, 0, 'nacht', .05); w.box(.34, 4.9, 2.6, 4.6, 2.1, 0, 'halle2', .06); w.tube([(4.8, -.2, 0), (4.8, 4.5, 0)], .06, 'kern', 5); [w.box(1.1, 6.2, .7, 4.7, 2.4, q * 1.95, 'halle2', .08) for q in (-1, 1)]; w.box(1.5, .8, 5.0, 4.8, 5.4, 0, 'halle2', .08); w.box(1.4, .16, 4.8, 4.8, 5.86, 0, 'firn', .05)
    [w.tube([(4.35, y0, z), (4.32, y1, z + .1)], .07, 'kern', 5) for z, y0, y1 in ((-3.75, -.5, 10.4), (3.6, -.5, 7.6))]; w.box(3.4, .4, 6, 6.2, -.1, 0, 'halle2', .08); w.box(2.2, .4, 5, 5.6, .3, 0, 'halle2', .08)
    wehe(w, 6.4, 4.6, 5.2, 6, 2.7, 9); wehe(w, 5.8, -6.6, 4.6, 5, 2.1, 12); wehe(w, -5, 1, 5, 10, 3.6, 15); fels(w, 6105, 4.4, 4.6, 5, (-5.2, 0, -8), 4); zapfen(w, (4.9, 5.0, -2.3), (4.9, 5.0, 2.3), 9, .3, 1.1, .07); return w


def schneekammer():
    """Schneekammer: Wohnraum unter einer Wehe, zwei schraege Platten als Mund, warmes Licht in der Tiefe, Kamin, Schlitten."""
    w = Work(6107); wehe(w, -1.2, 0, 8.6, 9, 5.4, 3, 34, 7); w.box(6, 9, 7, -2, -4.4, 0, 'halle2', .3, top=.9)
    for q in (-1, 1): w.box(4.6, 6.6, .7, 5.0, 2.2, q * 2.2, 'halle', .09, rx=-q * .2, top=.86); w.box(4.0, .3, .8, 5.0, 5.4, q * 1.62, 'firn', .1, rx=-q * .2)
    w.box(5.2, .7, 3.6, 5.0, 5.0, 0, 'halle2', .1); haube(w, 5.0, 5.3, 0, 2.7, 2.0, .7); w.box(.2, 3.7, 2.5, 3.4, 1.7, 0, 'lampe', .04); [w.box(.5, 4.2, .2, 3.8, 1.8, z, 'halle2', .04) for z in (-.8, 0, .8)]; w.box(3.6, .3, 3.2, 6.2, -.05, 0, 'halle2', .06)
    w.lathe([(.55, 2), (.52, 6.6), (.7, 6.7), (.7, 7.1), (.4, 7.2)], 'fassung', 16); put(w, w.lathe([(0, .5), (.6, .3), (.95, 0), (.9, -.06)], 'fassung', 16), (0, 7.5, 0)); w.at(7.2, .5, 4.6, 0, .5); [w.tube([(x, .1, -2.6), (x, 0, 0), (x, .1, 1.9), (x, .8, 2.8)], .08, 'fassung', 6) for x in (-.6, .6)]; w.box(1.5, .16, 3.4, 0, .5, -.4, 'kiste', .04); w.box(1.2, .8, 1.5, 0, 1.0, -.9, 'zelt', .12); w.box(1.1, .5, .9, 0, .85, .6, 'kiste', .06); w.pop(); return w


def gletscherwand(seed, H, B, L=41, nu=236, nv=46):
    """Gletscherbruch, 82 m: Tuerme aus Eis, durch Spalten getrennt, jeder anders hoch und anders weit vorgerueckt. Schaut nach +x."""
    w = Work(seed); R = w.r; o = V((seed * .37 % 71, seed * .11 % 53, seed * .53 % 61)); bm = bmesh.new(); g = []; cuts = [-L - 1]
    while cuts[-1] < L: cuts.append(cuts[-1] + R.uniform(3.4, 11))
    cell = [(R.uniform(.6, 1.12), R.uniform(-1.6, 2.4), R.uniform(-.14, .14)) for _ in cuts]
    def punkt(u, v):
        z = -L + 2 * L * u; zz = z + 1.1 * noise.noise(V((z * .2, v * 3, seed))); c = max(i for i, a in enumerate(cuts) if a <= max(zz, cuts[0])); hi, push, lean = cell[c]; a, b = cuts[c], cuts[min(c + 1, len(cuts) - 1)]; e = min(zz - a, b - zz) if b > a else 9; kerbe = max(0, 1 - e / 1.25) ** 1.4; ende = min(1, (1 - abs(2 * u - 1)) * 4.4) ** .7
        K = H * hi * (1 - .42 * kerbe) * ende * (.92 + .12 * noise.noise(V((z * .3, 1, seed)))); xf = B * .5 + push * (.4 + .6 * ende) - 2.6 * kerbe
        if v < .3: t = v / .3; x, y = -B + (B * .62) * t ** 1.3, -13 + (K + 13) * t ** .8
        elif v < .46: t = (v - .3) / .16; x, y = -B * .38 + (xf + B * .38) * t, K * (1 - .06 * t * t) + .5 * noise.noise(V((z * .5, t * 3, seed)))
        else: t = (v - .46) / .54; y = K * .94 - (K * .94 + 13) * t; x = xf + lean * (y - K * .5) + 1.5 * t ** 2 - .5 * S(PI * min(1, t * 1.7))
        p = V((x, y - 14 * (1 - min(1, ende * 1.35)), z)); d = p * .17 + o; k = .8 * noise.fractal(d, 1, 2.1, 5) + 1.25 * (.42 - noise.voronoi(d * 1.6)[0][0]) + .42 * (.42 - noise.voronoi(d * 4.4)[0][0]) + .1 * noise.noise(p * 1.3); f = y * .8 + 1.1 * noise.noise(V((z * .07, 0, seed))); f -= math.floor(f); return p + V(((k + .16 * (f - .5)) * (1.1 if v > .4 else -.8), k * .4, .3 * noise.noise(d * 3)))
    for i in range(nu + 1): g.append([bm.verts.new(punkt(i / nu, j / nv)) for j in range(nv + 1)])
    for a, b in zip(g, g[1:]):
        for j in range(nv): bm.faces.new((a[j], a[j + 1], b[j + 1], b[j]))
        bm.faces.new((a[0], b[0], b[-1], a[-1]))
    bm.faces.new(g[0]); bm.faces.new(g[-1]); ob = w.add(bm, 'gletscher', 0)
    for f in ob.data.polygons:
        c = f.center; n = f.normal; k = noise.noise(c * .1 + o) + .5 * noise.noise(c * .5 + o); band = abs(noise.noise(V((c.z * .025, c.y * .34 + c.z * .02, seed)))); e = min(abs(c.z - a) for a in cuts); f.material_index = MI['firn' if n.y > .55 + .2 * k else 'tiefeis' if e < 1.0 and c.x > -2 else 'truebeis' if band < .055 else 'gletscher2' if k > .1 else 'gletscher']
    for i in range(24): z = R.uniform(-L * .9, L * .9); q = R.uniform(.5, 2.1); eisblock(w, (B * .5 + R.uniform(1.5, 5.5), .1 * q, z), q, seed + i * 7, 3 if q > 1.2 else 2)
    for i in range(5): wehe(w, B * .5 + 2, -L * .8 + i * L * .4, 5, 9, R.uniform(1.4, 2.6), seed + i, 16)
    return w


def gletscherbruch(): return gletscherwand(6109, 19, 11)


def schieferzahn():
    """Schieferzahn, 36 m: aufrecht gespaltener Fels, scharfe Lagen, Schnee nur auf den Simsen."""
    w = Work(6111); fels(w, 6111, 8.2, 35, 5.4, (0, 0, 0), 6, 16, (.95, .24, .2), .12, schnee=.5, stufe=.1); fels(w, 6112, 5, 21, 4.2, (-4.4, 0, 5.4), 5, 13, (.95, .28, .1), .14, stufe=.1); fels(w, 6113, 4.4, 14, 5, (4.6, 0, -5), 5, 12, (.9, .3, .3), .16, stufe=.1); wehe(w, -1, 4, 10, 10, 3.2, 4); [fels(w, 6120 + i, 1.8, 1.6, 2, (C(a) * 9, .2, S(a) * 9), 3, 8) for i, a in enumerate((.3, 1.7, 3.1, 4.4, 5.6))]; return w


def kristallmal():
    """Kristallmal: die seltene Wegmarke. Ein Buendel klarer Kristalle bis 19 m bricht aus dem Schiefer."""
    w = Work(6113); R = w.r; fels(w, 6140, 9, 5.5, 9, (0, -2.4, 0), 5, 13); K = [((0, -1, 0), (1.4, 19, .8), 2.1), ((-2.4, -1, 1.6), (-6.4, 13.5, 4.4), 1.5), ((2.2, -1, -1.4), (7, 11.5, -4.2), 1.35), ((.6, -1, 2.6), (3, 9.5, 8.2), 1.1), ((-1.4, -1, -2.4), (-3.6, 9, -7.6), 1.0), ((3.2, -1, 1.4), (8.6, 5.8, 3.8), .8), ((-3.6, -1, -.6), (-8.6, 5.4, -2), .75), ((1.2, -1, -3.2), (3, 4.8, -7.6), .6), ((-2, -1, 3.4), (-3.4, 4.2, 8), .55)]
    for i, (a, b, r) in enumerate(K): kristall(w, a, b, r, 'kristall' if i % 3 else 'kristall2', 6, 40 + i); p, q = V(a), V(b); w.tube([p.lerp(q, .2), p.lerp(q, .72)], r * .16, 'kern2' if i == 1 else 'kern', 5)
    [kristall(w, (C(a) * 4.6, -.6, S(a) * 4.6), (C(a) * R.uniform(5.4, 7.6), R.uniform(1.2, 3), S(a) * R.uniform(5.4, 7.6)), R.uniform(.2, .42), 'kristall2', 6, 60 + i) for i, a in enumerate(k * .52 for k in range(12))]; wehe(w, -3, -4, 7, 7, 1.8, 2, 18); return w


def firnblock():
    """Eisbloecke am Rand der Bahn, Schnee obenauf, ein paar Splitter davor."""
    w = Work(6115); R = w.r; eisblock(w, (0, .4, 0), 2.3, 71, 4); eisblock(w, (1.6, .1, 2.4), 1.4, 72, 4); eisblock(w, (-1.4, .1, -2.3), 1.2, 73); eisblock(w, (2.2, 0, -1.6), .8, 74); wehe(w, -.8, .6, 3.6, 3.8, 1.0, 6, 16, 1.8); [w.slab([(-.3, 0), (.35, .05), (.2, .7), (-.1, .9)], .16, 'gletscher2', .03, Matrix.Translation((R.uniform(-2.6, 2.8), 0, R.uniform(-2.8, 2.8))) @ Euler((R.uniform(-.8, .8), R.uniform(0, 6), R.uniform(-.5, .5))).to_matrix().to_4x4()) for _ in range(7)]; return w


def pressruecken():
    """Pressruecken: Schollen, die der Druck des Gletschers aufgestellt hat."""
    w = Work(6117); R = w.r
    for i in range(11):
        h, b = R.uniform(1.4, 4.2), R.uniform(1.2, 2.6); z = -3.6 + i * .72; w.slab([(-b, -1.6), (b * .9, -1.6), (b, h * .4), (b * .45, h * .92), (-b * .2, h), (-b * .86, h * .56)], R.uniform(.34, .62), ('gletscher', 'gletscher2', 'truebeis')[i % 3], .05, Matrix.Translation((R.uniform(-.9, .9), 0, z)) @ Euler((R.uniform(-.75, .35), R.uniform(-.7, .7), R.uniform(-.3, .3))).to_matrix().to_4x4())
    wehe(w, -.4, -1, 3, 4.4, 1.3, 8, 16, 1.8); wehe(w, .8, 2.4, 2.6, 2.4, .9, 9, 12, 1.8); return w


def wegkristall():
    """Wegkristall, 3 m: Schiefergabel mit einem Splitter, der schwach leuchtet. Im Schneesturm fuehren sie die Bahn entlang."""
    w = Work(6119); fels(w, 6119, 1.1, 1.3, 1.1, (0, -.7, 0), 3, 8); [w.loft(quer(bogen((0, -.6, z * .3), (0, .9, z * .75), (0, 1.9, z * .62), (0, 2.7 - .3 * (z > 0), z * .42), 8), lambda q: .2 - .1 * q, lambda q: .24 - .12 * q, 8, 3, V((1, 0, 0))), 'halle', 0, .02) for z in (-1, 1)]; kristall(w, (0, .9, 0), (.06, 2.9, 0), .24, 'kern', 6, 5); kristall(w, (.02, .8, 0), (0, 1.5, 0), .33, 'kristall2', 6, 6); return w


def winkel(w, x, y, h, tiefe, licht, fassung, z=0):
    """Winkel nach +x."""
    for q in (-1, 1): w.slab([(x - tiefe, y + q * h), (x - tiefe + .9, y + q * h), (x + .45, y), (x - .45, y)], .34, licht, .04, Matrix.Translation((0, 0, z))); w.slab([(x - tiefe - .3, y + q * (h + .3)), (x - tiefe + 1.2, y + q * (h + .3)), (x + .85, y), (x - .8, y)], .22, fassung, .05, Matrix.Translation((0, 0, z - .12)))


def weiser_crystal():
    """Abzweigweiser, 12 m: eine liegende Schieferklinge zeigt nach +x, darauf drei leuchtende Winkel, getragen von einer Gabel."""
    w = Work(6121); fels(w, 6121, 3.6, 2.6, 2.6, (-2, -.8, 0), 4)
    for x, s in ((-5, 1), (1.6, -1)): w.loft(quer(bogen((x, -9, -.7), (x + s * .3, 1, -.7), (x - s * .5, 5, -.7), (x + s * .7, 11.6 - (s < 0) * 2, -.7), 12), lambda q: .62 - .3 * q, lambda q: .6 - .3 * q, 10, 3.4), 'halle2', 0, .05)
    w.slab([(-7.6, 3.6), (3.4, 3.2), (7.4, 6.2), (3.2, 9.3), (-7.2, 8.8), (-6.0, 6.2)], .5, 'firn', .1, Matrix.Translation((0, 0, -.2))); w.slab([(-8, 3.2), (3.6, 2.8), (8.1, 6.2), (3.4, 9.7), (-7.6, 9.2), (-6.4, 6.2)], .4, 'halle', .1, Matrix.Translation((0, 0, -.5))); [winkel(w, x, 6.2, 1.9, 1.7, 'kern', 'klinge', .16) for x in (-3.2, .2, 3.6)]; haube(w, -1.6, 9.4, -.5, 5, .3, .4, 6); zapfen(w, (-6.6, 3.1, -.4), (3, 2.8, -.4), 11, .3, 1.3, .07); return w


def lauschbogen():
    """Rippe der Stollen in der Kristallschlucht: zwei Schalen aus Schiefer, in der Fuge dazwischen ein Kristallband. Halbe Breite 28, Hoehe 26."""
    w = Work(6123); R = w.r; g = gewoelbe(28, 26, 72); N = len(g) - 1
    for z in (-1, 1): w.loft([[p + n * a + Z * (z * .95 + b) for a, b in ((-.7, -.75), (.75, -.75), (1.05, -.3), (1.05, .3), (.75, .75), (-.7, .75))] for i, (p, n) in enumerate(g)], 'halle' if z < 0 else 'halle2', 1, .04, tints=('halle', 'halle2', 'halle'), gap=.09, deep=.05)
    w.loft([[p + n * a + Z * b for a, b in ((-.5, -.16), (.55, -.16), (.55, .16), (-.5, .16))] for p, n in g[6:-6]], 'kristall2', 0, 0); [w.tube([p + n * .62 for p, n in g[k:k + 7]], .07, 'kern', 5) for k in range(9, N - 14, 13)]
    for i in range(8, N - 6, 8): p, n = g[i]; t = (g[i + 1][0] - g[i - 1][0]).normalized(); put(w, w.box(1.3, .5, 3.7, mat='halle2', bevel=.08), p + n * 1.0, achse(t, n, t.cross(n)))
    for e in (0, N): p = g[e][0]; block(w, 3.6, 7.5, 5.0, p.x, -3.4, 0, 'halle', .86, 3); haube(w, p.x, 4.0, 0, 1.5, 2.1, .3)
    a, b = g[24], g[48]; [zapfen(w, g[k][0] + g[k][1] * 1.0, g[k + 5][0] + g[k + 5][1] * 1.0, 5, .4, 1.7, .09) for k in (26, 34, 42)]; return w


def expedition():
    """Expeditionslager: zwei Tunnelzelte mit warmem Licht, Funkmast an Leinen, Schlitten, Kisten, ein Kessel, der gefroren ist."""
    w = Work(6125); R = w.r
    for x, z, a, L, r, m in ((-2, -4.2, .25, 7.4, 2.1, 'zelt'), (1.4, 4.4, -.5, 5.8, 1.8, 'zelt2')):
        w.at(x, 0, z, 0, a); haut(w, lambda u, v: ((-L / 2 + L * u) * (1 - .06 * S(PI * v)), r * 1.05 * S(PI * v) ** .8 * (.72 + .28 * S(PI * u) ** .45) + .05 * abs(S(u * 5 * PI)) - .1, -r * C(PI * v) * (.86 + .14 * S(PI * u))), 30, 18, m, .06); [w.tube([(k * L / 5 - L / 2, r * 1.1 * S(PI * t / 9) ** .8 * (.72 + .28 * S(PI * k / 5) ** .45), -r * 1.03 * C(PI * t / 9)) for t in range(10)], .05, 'fassung', 5) for k in range(1, 5)]; w.slab([(-r * .9, -.1), (r * .9, -.1), (r * .72, r * .5), (0, r * .74), (-r * .72, r * .5)], .08, 'lampe', .01, Matrix.Translation((L / 2 - .02, 0, 0)) @ Euler((0, PI / 2, 0)).to_matrix().to_4x4()); w.slab([(-r * .3, -.1), (r * .3, -.1), (r * .26, r * .46), (-r * .26, r * .46)], .1, m, .02, Matrix.Translation((L / 2 + .06, 0, 0)) @ Euler((0, PI / 2, 0)).to_matrix().to_4x4()); [w.rope((k * L * .4, r * .9, q * r * .5), (k * L * .55, -.1, q * r * 1.7), .05, .025, 'leine', 4) for k in (-1, 0, 1) for q in (-1, 1)]; w.pop(); wehe(w, x - 1.6, z + .8, 3.4, 2.6, .9, z, 14, 1.4)
    w.tube([(-4.4, -1, 1), (-4.4, 11.5, 1)], [.12, .07], 'fassung', 8); [w.rope((-4.4, 10.4, 1), (-4.4 + C(a) * 5.4, -.1, 1 + S(a) * 5.4), .12, .025, 'leine', 6) for a in (.4, 2.5, 4.6)]; [w.beam((-5.2, y, 1), (-3.6, y, 1), .06, .06, 'fassung') for y in (9.2, 10, 10.8)]; put(w, w.lathe([(0, .5), (.16, .4), (.2, 0), (0, -.1)], 'lampe', 10), (-4.4, 11.8, 1))
    for i in range(9): q = R.uniform(.5, 1.1); w.box(q, q * .8, q * .9, R.uniform(-5.5, 3.6), q * .3, R.uniform(-1.6, 2.0), R.choice(('kiste', 'kiste', 'zelt', 'rumpf')), .06, ry=R.uniform(-.6, .6))
    w.at(4.6, .2, -1.2, 0, .3); [w.tube([(x, 0, -2), (x, -.05, .6), (x, .5, 2)], .07, 'fassung', 6) for x in (-.5, .5)]; w.box(1.3, .14, 2.8, 0, .4, -.2, 'kiste', .03); w.box(1.0, .6, 1.1, 0, .8, -.7, 'zelt2', .1); w.pop(); [w.tube([(3.4, 0, .8 + q), (3.2, 1.2, 1.2)], .04, 'fassung', 5) for q in (0, .8)]; put(w, w.lathe([(0, -.2), (.26, -.16), (.3, .05), (.2, .22), (0, .26)], 'fassung', 14), (3.2, .75, 1.2)); return w


def spaltenschiff():
    """Schiff im Eis, 34 m: ein Frachtsegler auf Kufen, die hintere Haelfte in einem klaren Block eingeschlossen, der Bug liegt frei."""
    w = Work(6127); R = w.r; w.at(0, 3.2, 0, .1, .3, .16); secs = []
    for i in range(15): t = i / 14; z = -17 + 34 * t; b = 3.9 * S(PI * min(1, .12 + t * .93)) ** .62 * (1 if t < .75 else 1 - .5 * ((t - .75) / .25) ** 2); h = 2.8 * S(PI * min(1, .16 + t * .86)) ** .55; secs.append([(x, y * (.72 if y < 0 else 1) + .5 * t * t * 3, z) for x, y in ngon(b, h, 20, 2.7, PI / 20)])
    w.loft(secs, 'rumpf', 1, .05, tints=('rumpf', 'rumpf2', 'zelt'), gap=.12, deep=.09, skip=.06)
    for q in (-1, 1): w.loft([[(q * 5.6 + x, y - 1.4, z) for x, y in ngon(r, r, 14, 2.4)] for z, r in ((-9, .5), (-7, 1.15), (3, 1.2), (6, .9), (7, .4))], 'rumpf2', 1, .04, tints=('rumpf2', 'rumpf', 'rumpf2'), gap=.1); w.beam((q * 2, -.4, -3), (q * 5, -1.2, -3), .5, 1.6, 'fassung'); w.tube([(q * 3.4, -3.6, -12), (q * 3.5, -3.8, 4), (q * 3.2, -3.2, 12), (q * 2.6, -1.6, 15)], .24, 'fassung', 8); [w.beam((q * 2.4, -1.6, z), (q * 3.5, -3.7, z), .24, .24, 'fassung') for z in (-8, -1, 6)]
    w.box(3.6, 1.5, 5, 0, 3.0, 6, 'rumpf2', .3, top=.7); w.box(3.0, .8, .2, 0, 3.4, 8.4, 'nacht', .05, rx=.3); [w.box(.7, .7, .1, q * 3.2, 1.0, 9 + k * 1.5, 'nacht', .05, ry=q * 1.2) for q in (-1, 1) for k in range(3)]; w.tube([(0, 3, 0), (.4, 13, -1.4)], [.3, .16], 'fassung', 9); w.beam((-3, 9, -1), (3.4, 9.6, -1), .16, .16, 'fassung'); w.rope((.4, 13, -1.4), (0, 2.6, 14), .9, .05, 'leine', 10); w.pop()
    fels(w, 6127, 8.4, 9, 11, (-1, .6, -8), 6, 15, (.2, 1, .1), .4, ('tiefeis', 'gletscher2'), .5, .7, .04); eisblock(w, (6, 0, -4), 3, 81, 4); eisblock(w, (-6, 0, 5), 2.6, 82, 4); wehe(w, 0, 7, 9, 9, 2.4, 3); wehe(w, -6, -4, 7, 10, 3, 6); return w


def hallenportal():
    """Halle der Stille, 44 m hoch: in den Schiefer geschnittene Front aus sieben Lamellen, in der Mitte eine Tuer ohne Griff, halb zugeweht. Spuren fuehren nur hinein."""
    w = Work(6129); R = w.r; fels(w, 6129, 15, 40, 15, (-12, -1, -19), 6, 16, (.2, .3, .9), .14, stufe=.09); fels(w, 6130, 14, 47, 14, (-13, -1, 18), 6, 16, (.2, .3, .9), .14, stufe=.09); fels(w, 6131, 13, 30, 22, (-19, 4, 0), 5, 14); block(w, 16, 47, 30, -9, -12, 0, 'halle', .97, 12)
    for i in range(-3, 4): h = 45 - 4.4 * abs(i); block(w, 5.2 - .5 * abs(i), h + 11, 1.9, .4 - .55 * abs(i), -11, i * 4.3, 'halle2' if i % 2 else 'halle', .9, 8); haube(w, .4 - .55 * abs(i), h, i * 4.3, 2.0, .8, .5)
    for i in (-3, -2, -1, 1, 2, 3):
        z = (i - .5 * (1 if i > 0 else -1)) * 4.3; h = 33 - 4 * abs(i); w.box(.3, h, 2.0, -1.0, 7 + h / 2, z, 'nacht', .02); w.tube([(-.8, 8, z), (-.8, 6 + h, z)], .11, 'kern', 5); [w.box(1.5, .5, 2.2, -.7, y, z, 'halle2', .07) for y in (12 + 2 * abs(i), 22 - abs(i))]
    w.box(3.6, 1.8, 9.4, .6, 15.4, 0, 'halle2', .14); haube(w, .8, 16.2, 0, 1.9, 4.5, .5); w.box(.5, 14.4, 6.0, .2, 7.4, 0, 'halle', .08); w.tube([(.5, .5, 0), (.5, 14.2, 0)], .08, 'kern', 5); [w.box(2.6, 15, 1.0, 1.0, 7.4, q * 3.6, 'halle2', .1) for q in (-1, 1)]
    for i in range(9): w.box(1.5, .7, 13 + i * .8, 3.4 + i * 1.35, .9 - i * .42, 0, 'halle2', .08)
    wehe(w, 6, 7.5, 9, 9, 6.2, 21, 30, 6); wehe(w, 5, -9, 8, 8, 4.4, 24, 26, 6); wehe(w, 11, 0, 8, 12, 1.3, 27, 26, 5); [w.box(.62, .05, .34, 17 - i * .8, 1.36 - abs(i - 8) * .06, .5 * (1 if i % 2 else -1) + .3 * S(i * .6), 'truebeis', .02) for i in range(15)]
    zapfen(w, (2.2, 14.4, -4.2), (2.2, 14.4, 4.2), 16, .6, 2.6, .12); [zapfen(w, (-.2, 30 - abs(z), z - 1), (-.2, 30 - abs(z), z + 1), 5, .8, 3) for z in (-8.6, 8.6)]; return w


# ---------------------------------------------------------------- Prismen-Ring: das Lichtwerk
def halter(w, P, r, turn, mat='fassung'): put(w, w.lathe([(r, -.35), (r * 1.22, -.35), (r * 1.28, 0), (r * 1.22, .35), (r, .35)], mat, 24), P, turn)


def prismentor():
    """Prismentor: zwei schraege Dreibeine aus Spatstein halten einen dreikantigen Glasbalken ueber die Bahn. Er wirft drei blasse Farbstreifen."""
    w = Work(6201); R = w.r; Y = 37.5; kristall(w, (-27, Y, 0), (27, Y, 0), 2.6, 'kristall', 3, 7, .2, 1)
    for s in (-1, 1):
        for a, b in ((43, -7.5), (43, 7.5), (50, 0)): P = zinke(w, (s * a, -12, b), (s * (a + 1), 8, b), (s * 38, 24, b * .5), (s * 27, Y + 1.5, b * .16), 1.9, .8, 1.9, .8, 'spat', 15); block(w, 6.6, 12.8, 6.6, s * a, -12, b, 'spat2', .9, 4); haube(w, s * a, .8, b, 2.8, 2.8, .45)
        halter(w, (s * 26, Y, 0), 2.7, hin((1, 0, 0))); halter(w, (s * 21, Y, 0), 2.6, hin((1, 0, 0)), 'messglas'); w.beam((s * 21, Y + 2, 0), (s * 30, Y + 6.5, 0), .7, .7, 'fassung'); w.beam((s * 30, Y + 6.5, 0), (s * 44, 20, 0), .5, .5, 'fassung'); put(w, w.lathe([(0, 2.0), (1.9, 1.6), (2.4, .2), (2.2, -1.6), (0, -2.0)], 'messglas', 26), (s * 45, 18, 0)); w.beam((s * 41, 6, -6), (s * 41, 6, 6), .5, .8, 'fassung'); fels(w, 6201 + s, 7, 5, 9, (s * 48, -2.4, 0), 5, 12, stoffe=('quarz2', 'rauchquarz')); wehe(w, s * 42, 0, 7, 11, 1.7, s + 5)
    for z, m in ((-.5, 'kern2'), (0, 'kern'), (.5, 'lampe')): w.tube([(-19, Y - 1.62, z * .9), (19, Y - 1.62, z * .9)], .07, m, 5)
    zapfen(w, (-20, Y - 1.5, .8), (20, Y - 1.5, .8), 18, .4, 1.8, .09); return w


def prismenwarte():
    """Prismenwarte, 47 m: drei Beine, eine Drehkammer mit Schlitzen, darueber halten drei Klauen ein aufrechtes Prisma in den Himmel."""
    w = Work(6203); R = w.r; fels(w, 6203, 13, 7, 13, (0, -4, 0), 6, 14, stoffe=('quarz2', 'rauchquarz'))
    for k in range(3): a = k * 2 * PI / 3 + .35; c, s = C(a), S(a); u = V((-s, 0, c)); P = zinke(w, (c * 11, -9, s * 11), (c * 11.6, 6, s * 11.6), (c * 5, 11, s * 5), (c * 3.6, 21, s * 3.6), 1.6, 1.0, 1.7, 1.1, 'spat', 13, u); block(w, 5, 9, 5, c * 11, -8, s * 11, 'spat2', .88, 3); haube(w, c * 11, .9, s * 11, 2.0, 2.0, .4); q = bogen((c * 4.2, 25, s * 4.2), (c * 7.4, 30, s * 7.4), (c * 6.6, 38, s * 6.6), (c * 2.9, 42, s * 2.9), 12); w.loft(quer(q, lambda t: .62 - .3 * t, lambda t: .8 - .42 * t, 10, 3, u), 'fassung', 0, .04); [halter(w, q[i], .62, V((0, 1, 0)).rotation_difference((q[i + 1] - q[i - 1]).normalized()).to_matrix().to_4x4(), 'messglas') for i in (3, 7)]
    w.lathe([(3.0, 18.4), (4.6, 19.4), (5.4, 20), (5.4, 24.2), (5.9, 24.6), (5.9, 25.2), (5.0, 25.5), (2.4, 25.8)], None, 48, mats=['spat2', 'spat2', 'spat', 'fassung', 'spat2', 'spat2', 'firn'])
    for k in range(18): a = k / 18 * 2 * PI; w.at(0, 0, 0, 0, a); schlitz(w, 5.36, 20.8, 0, 2.4, .42, .4, 'spat2', 'lampe' if k % 5 == 0 else 'nacht'); w.pop()
    kristall(w, (0, 25.6, 0), (.3, 47, .2), 3.0, 'kristall', 3, 9, 1.6, 2); w.tube([(0, 28, 0), (.1, 42, 0)], .2, 'kern', 6); w.lathe([(1.4, -8), (1.4, 18.6)], 'spat2', 20); [w.box(2.0, .16, .8, C(k * .42) * 2.3, -1 + k * .62, S(k * .42) * 2.3, 'fassung', .03, ry=-k * .42) for k in range(31)]; wehe(w, 5, 5, 8, 8, 2.0, 7); return w


def spiegelfaecher():
    """Spiegelfaecher: neun hohe Spiegelklingen auf einem Bogen aus Stein, jede auf eigenem Lager, zwei sind umgefallen."""
    w = Work(6205); R = w.r
    for i in range(9):
        a = (i - 4) * .27; x, z = 9 - 13 * C(a), 13 * S(a); block(w, 3.2, 10.6, 3.0, x, -9, z, 'spat2', .9, 3); haube(w, x, 1.55, z, 1.2, 1.2, .3)
        if i in (2, 7): w.at(x + 3.4, .7, z + 1, 0, a + .4, -1.35)
        else: w.at(x, 1.6, z, 0, -a, R.uniform(-.1, .02))
        h = 11.6 - .35 * (i - 4) ** 2 * .7; P = [(-1.05, .6), (1.05, .6), (1.2, h * .5), (.82, h * .9), (0, h), (-.82, h * .9), (-1.2, h * .5)]; m = Euler((0, PI / 2, 0)).to_matrix().to_4x4(); w.slab(P, .16, 'spiegel', .03, Matrix.Translation((.14, 0, 0)) @ m); w.slab([(q * .94, y) for q, y in P], .3, 'spat', .05, Matrix.Translation((-.1, 0, 0)) @ m); w.tube([(-.3, .1, 0), (-.34, h * .84, 0)], .16, 'fassung', 8); [w.beam((-.3, y, -.95), (-.3, y, .95), .14, .14, 'fassung') for y in (h * .25, h * .5, h * .72)]; put(w, w.lathe([(.5, -.3), (.62, -.2), (.62, .5), (.36, .7)], 'messglas', 18), (-.1, 0, 0)); w.pop()
    w.box(3, 8, 3, 0, -3.4, 0, 'spat2', .2); wehe(w, -2, 6, 6, 7, 1.8, 3); wehe(w, -1, -7, 5, 6, 1.5, 4); return w


def linsenhaus():
    """Linsenhaus: Kuppel aus Glasringen auf einem Steinkranz, warmes Licht am Fuss, ein niedriger Eingang, Schnee auf der Wetterseite."""
    w = Work(6207); w.lathe([(8.2, -9), (8.0, 2.4), (8.3, 2.6), (8.3, 3.2), (7.6, 3.4)], 'spat', 56, mod=lambda a, i: 1 + .008 * C(a * 28)); prof = [(7.7, 3.2)]
    for k in range(9): t = k / 9; r = 7.5 * (1 - t); y = 3.3 + 3.9 * (1 - (r / 7.6) ** 2) ** .8; prof += [(r, y), (r - .12, y + .24), (max(.05, r - .74), y + .26)]
    prof.append((0, prof[-1][1])); w.lathe(prof, 'kristall2', 56); w.lathe([(7.2, 3.1), (7.3, 3.3), (6.6, 3.5)], 'lampe', 48)
    for k in range(14):
        a = .5 + k / 14 * (2 * PI - 1.0); w.at(0, 0, 0, 0, a); schlitz(w, 8.0, .2, 0, 1.7, .4, .36, 'spat2', 'lampe' if k % 4 == 1 else 'nacht'); w.pop()
    [w.box(4.4, 4.6, .6, 9.2, .4, q * 1.5, 'spat2', .1, top=.92) for q in (-1, 1)]; w.box(4.6, .6, 4.0, 9.2, 2.9, 0, 'spat2', .1); haube(w, 9.2, 3.1, 0, 2.2, 1.9, .5); w.box(.2, 2.6, 2.3, 8.0, 1.2, 0, 'lampe', .04); w.box(.3, 2.4, 1.5, 8.2, 1.1, .3, 'fassung', .06); wehe(w, -5, 2, 6.4, 8, 5.4, 6, 26, 6); wehe(w, 8, 6, 4.6, 4.6, 1.5, 9, 16); put(w, w.lathe([(.3, 0), (.34, .4), (.16, .6), (.05, 2.4)], 'fassung', 10), (0, 7.1, 0)); return w


def saeule(w, x, z, h, r, lean=(0, 0), stoff='quarz', seed=0, y=-13, bruch=.6):
    """Quarzitsaeule (2RD, 01.01.2027: vorher sechs glatte, gleiche Waende, aus der Ferne ein Rohbau). Fuenf bis sieben ungleiche Seiten, die Ecken gebrochen, die Flaechen ein wenig hohl.
    Querfugen in ungleichen Abstaenden, jedes Stueck leicht versetzt und in eigenem Ton, in manchen Fugen haelt sich Schnee. Der Kopf ist schraeg abgebrochen."""
    R = random.Random(seed); n = R.choice((5, 6, 6, 6, 7)); dreh = R.uniform(0, 1); wk = [dreh + (j + R.uniform(-.2, .2)) / n * 2 * PI for j in range(n)]; f = [R.uniform(.9, 1.12) for _ in range(n)]; E = [(C(a) * q, S(a) * q) for a, q in zip(wk, f)]; U = []
    for j in range(n):
        (ax, az), (bx, bz) = E[j], E[(j + 1) % n]; U += [(ax + (bx - ax) * q * 1.0, az + (bz - az) * q) for q in (.08, .92)] if r < 1.5 else [(ax + (bx - ax) * .07, az + (bz - az) * .07), ((ax + bx) * .5 * .955, (az + bz) * .5 * .955), (ax + (bx - ax) * .93, az + (bz - az) * .93)]
    at = lambda yy: (x + lean[0] * (yy - y), z + lean[1] * (yy - y)); ring = lambda yy, k, dx=0, dz=0: [(at(yy)[0] + (a * k + dx) * r, yy - (lean[0] * a + lean[1] * b) * r * .7, at(yy)[1] + (b * k + dz) * r) for a, b in U]
    F = [y]; grund = min(-.4, h - 1)
    while F[-1] < grund - 1: F.append(min(grund, F[-1] + R.uniform(5, 7.5)))
    while F[-1] < h - 1.3: F.append(F[-1] + R.uniform(1.5, 4.4) * min(1.25, .55 + r * .28))
    F[-1] = h; F = [q for i, q in enumerate(F) if i in (0, len(F) - 1) or q < h - .7]; secs, band = [], []
    for i, (a, b) in enumerate(zip(F, F[1:])):
        k = 1 - .09 * max(0, a) / max(6, h) + R.uniform(-.03, .03); d = (R.uniform(-.05, .05), R.uniform(-.05, .05)) if a > -1 else (0, 0); c = min(.16, (b - a) * .12); secs += [ring(a + .03, k * .955, *d), ring(a + c, k, *d)] + ([ring((a + b) / 2, k * R.uniform(.975, 1.0), *d)] if a >= -1 and b - a > 2.4 else []) + [ring(b - c, k, *d), ring(b - .03, k * .95, *d)]; band.append((a, b, R.random(), R.random()))
    w0 = R.uniform(0, 6.28); hang = bruch * 1.5; kopf = [(p[0], p[1] + hang * ((p[0] - at(h)[0]) * C(w0) + (p[2] - at(h)[1]) * S(w0)) / r + bruch * .28 * R.uniform(-1, 1), p[2]) for p in ring(h, .9, *d)]; secs[-1] = [(p[0], min(p[1], q[1] - .05), p[2]) for p, q in zip(secs[-1], kopf)]
    ob = w.loft(secs + [kopf], stoff, 0, 0); nachbar = {'quarz': ('quarz', 'quarz2'), 'quarz2': ('quarz2', 'quarz'), 'rauchquarz': ('rauchquarz', 'quarz2')}[stoff]
    for p in ob.data.polygons:
        q = p.center.y + (lean[0] * (p.center.x - x) + lean[1] * (p.center.z - z)) * .7; a, b, u, v = min(band, key=lambda t: max(t[0] - q, q - t[1], 0)); flach = max(ob.data.vertices[i].co.y for i in p.vertices) - min(ob.data.vertices[i].co.y for i in p.vertices) < .22 + .5 * r * (abs(lean[0]) + abs(lean[1]))
        p.material_index = MI['firn' if flach and v > .5 and q > .5 else 'rauchquarz' if flach else nachbar[u > .68]]
    m = sum((V(p) for p in kopf), V()) / len(kopf); w.loft([[tuple(V(p).lerp(m, q) + V((0, e, 0))) for p in kopf] for q, e in ((.03, .03), (.1, .2), (.3, .33), (.6, .38))], 'firn', 0, 0)


def saeulenwand():
    """Saeulenquarzit, 82 m: dicht gepackt wie Orgelpfeifen, vorne niedrig, hinten hoch, in Gruppen gleicher Hoehe, faecherfoermig geneigt. Davor liegen gestuerzte Stuecke im Schnee."""
    w = Work(6209); R = w.r; L = 41; A = 3.5
    for reihe in range(4):
        m = int((2 * L - 5) / A)
        for j in range(m):
            z = -L + 2.5 + A * (j + .5 * (reihe % 2) + .5) + R.uniform(-.35, .35); x = (-7.2, -4.1, -1.0, 2.1)[reihe] + R.uniform(-.35, .35) + 1.2 * noise.noise(V((z * .09, 7, reihe))); e = min(1, max(.05, (L - abs(z)) / 13)) ** .7
            welle = .5 + .5 * noise.noise(V((z * .06, 3, 2))); gruppe = noise.noise(V((math.floor(z / 7.3 + .4 * reihe) * 3.7, reihe * 1.9, 5))); h = ((21.5, 17, 11, 5.4)[reihe] * (.5 + .62 * welle + .34 * gruppe) + R.uniform(-.9, .9)) * e
            if h < .6 or (reihe == 3 and R.random() < .22): continue
            t = noise.noise(V((z * .11, h * .09, reihe))); saeule(w, x, z, h, A * R.uniform(.55, .63), (.02 + .035 * reihe + R.uniform(-.008, .008), z / L * .15 + R.uniform(-.012, .012)), 'rauchquarz' if t < -.2 else 'quarz' if t > .05 else 'quarz2', 700 + reihe * 40 + j, -13, .75)
    for i, (x, z, ry, l, r) in enumerate(((7.4, -27, .5, 5.2, 1.5), (8.3, -8.5, 2.5, 4.0, 1.3), (6.9, 5.5, 1.1, 6.0, 1.6), (8.6, 19, .2, 3.6, 1.2), (7.2, 30.5, 2.0, 4.6, 1.4))): w.at(x, .55 * r, z, 0, ry, 1.45); saeule(w, 0, 0, l, r, (0, 0), ('quarz2', 'quarz', 'rauchquarz')[i % 3], 960 + i, -l * .25, .5); w.pop()
    [kristall(w, (3 + R.uniform(-1, 1), -1, z), (6 + R.uniform(-1, 1.4), R.uniform(4, 9), z + R.uniform(-3, 3)), R.uniform(.5, .95), 'kristall', 6, 800 + i) for i, z in enumerate((-19, -16.5, 12))]
    [wehe(w, 3.6, -L * .84 + i * L * .42, 6.4, 9.4, R.uniform(1.8, 3.4), 30 + i, 18, 7) for i in range(5)]; [fels(w, 6250 + i, R.uniform(.7, 1.7), R.uniform(.6, 1.3), R.uniform(.7, 1.7), (R.uniform(6, 9.4), .1, R.uniform(-L * .9, L * .9)), 3, 8, stoffe=('quarz2', 'rauchquarz')) for i in range(14)]; return w


def quarznadel():
    """Quarznadel, 31 m: ein Buendel Saeulen, von der Mitte nach aussen kleiner, eine ist gestuerzt."""
    w = Work(6211); R = w.r; [saeule(w, C(a) * d, S(a) * d, h, r, (C(a) * .07 * d / 5, S(a) * .07 * d / 5), m, 900 + i, -12, 1.2) for i, (a, d, h, r, m) in enumerate(((0, 0, 31, 2.6, 'quarz'), (.3, 3.9, 24, 2.1, 'quarz2'), (1.4, 4.2, 18, 2.2, 'rauchquarz'), (2.5, 3.8, 26, 1.9, 'quarz'), (3.6, 4.3, 14, 2.3, 'quarz2'), (4.6, 4.0, 21, 2.0, 'quarz2'), (5.6, 4.4, 11, 2.2, 'rauchquarz'), (.9, 7.2, 8, 1.8, 'quarz2'), (2.9, 7.4, 6, 1.9, 'quarz'), (5.1, 7.3, 7, 1.7, 'quarz2')))]
    w.at(6.4, 1.2, 5.6, 0, .7, 1.42); saeule(w, 0, 0, 5, 1.5, (0, 0), 'quarz', 931, -7); w.pop(); wehe(w, -3, 4, 9, 8, 2.8, 2, 22, 5); wehe(w, 5, -5, 6, 6, 1.8, 5, 18, 4); return w


def splitterstock():
    """Kleine gebrochene Saeulen am Rand, Schnee dazwischen."""
    w = Work(6213); R = w.r; [saeule(w, R.uniform(-1.9, 1.9), R.uniform(-2.5, 2.5), R.uniform(.7, 3.4), R.uniform(.45, .95), (R.uniform(-.2, .2), R.uniform(-.2, .2)), R.choice(('quarz', 'quarz2', 'rauchquarz')), 940 + i, -2, .25) for i in range(10)]; kristall(w, (.4, -.5, .8), (1.4, 2.5, 1.8), .3, 'kristall', 6, 3); wehe(w, -.6, 0, 3.4, 3.7, .9, 5, 16, 1.8); return w


def wehenstein():
    """Findlinge, vom Wind halb eingeweht."""
    w = Work(6215); fels(w, 6215, 2.7, 2.2, 2.4, (0, .3, .4), 5, 13, stoffe=('quarz2', 'rauchquarz')); fels(w, 6216, 1.5, 1.2, 1.7, (1.8, .1, -2), 4, 10, stoffe=('rauchquarz', 'quarz2')); fels(w, 6217, .9, .7, .8, (2.6, 0, 1.8), 3, 8, stoffe=('quarz2', 'quarz')); wehe(w, -1.5, -.2, 3.2, 4.2, 1.7, 4, 20, 2); return w


def sonnenstein():
    """Sonnenstein, 3,4 m: Steinplatte mit einem Schlitz, darin ein kleines Prisma mit warmem Kern."""
    w = Work(6217); w.box(1.5, 1.1, 1.5, 0, -.5, 0, 'spat2', .1); [w.box(.62, 3.2, .42, 0, 1.6, q * .42, 'spat', .07, rx=q * .04, top=.86) for q in (-1, 1)]; kristall(w, (0, 1.1, 0), (0, 2.9, 0), .26, 'kristall', 3, 4, .8, 3); w.box(.1, 1.0, .1, 0, 1.9, 0, 'lampe', .02); w.box(.8, .34, 1.4, 0, 3.25, 0, 'spat2', .07); w.box(.76, .12, 1.3, 0, 3.48, 0, 'firn', .04); wehe(w, -.4, .2, 1.2, 1.3, .34, 2, 10, 1); return w


def weiser_prism():
    """Abzweigweiser, 12 m: drei Spiegelklingen, zum Pfeil gelegt, davor drei leuchtende Winkel. Zeigt nach +x."""
    w = Work(6219); [w.beam((x, -9, -.7), (x + .4, h, -.7), .6, .6, 'spat2', .08) for x, h in ((-5, 10.6), (1.8, 9.4))]; [w.beam((-6.4, y, -.6), (3.4, y, -.6), .28, .28, 'fassung') for y in (4.2, 8.2)]
    for q in (-1, 1): w.slab([(-7.6, 6.2 + q * 3.5), (-3.2, 6.2 + q * 3.7), (7.8, 6.2), (3.4, 6.2), (-6.6, 6.2 + q * 1.4)], .24, 'spat', .06, Matrix.Translation((0, 0, -.26))); w.slab([(-7.2, 6.2 + q * 3.1), (-3.4, 6.2 + q * 3.3), (6.6, 6.2 + q * .1), (4.0, 6.2 + q * .1), (-6.3, 6.2 + q * 1.7)], .12, 'spiegel', .03, Matrix.Translation((0, 0, -.1)))
    [winkel(w, x, 6.2, 1.9, 1.7, 'lampe', 'fassung', .2) for x in (-3.4, 0, 3.4)]; [haube(w, x, h, -.7, .36, .36, .3) for x, h in ((-4.6, 10.6), (2.2, 9.4))]; fels(w, 6219, 3.4, 2.2, 2.4, (-2, -.8, -.4), 4, 10, stoffe=('quarz2', 'rauchquarz')); return w


def lichtrippe():
    """Rippe der Stollen am Prismen-Ring: ein Dreikantprofil aus Spatstein, darin Glasstaebe zwischen Fassungen. Halbe Breite 28, Hoehe 26."""
    w = Work(6221); g = gewoelbe(28, 26, 72); N = len(g) - 1; w.loft([[p + n * a + Z * b for a, b in ((-.7, -1.7), (.1, -1.7), (1.15, -.4), (1.15, .4), (.1, 1.7), (-.7, 1.7))] for p, n in g], 'spat', 1, .04, tints=('spat', 'spat2', 'spat'), gap=.09, deep=.05)
    for k in range(5, N - 8, 9):
        P = [p + n * 1.62 for p, n in g[k:k + 8]]; kristall(w, P[0], P[-1], .3, 'kristall', 3, k, .3, 4)
        for i in (0, 7): p, n = g[k + i]; t = (g[k + i + 1][0] - g[k + i - 1][0]).normalized(); put(w, w.box(.5, 1.3, 1.1, mat='fassung', bevel=.06), p + n * 1.5, achse(t, n, t.cross(n)))
        if (k // 9) % 2: w.tube([P[0].lerp(P[-1], .15), P[0].lerp(P[-1], .85)], .07, 'lampe', 5)
    for e in (0, N): p = g[e][0]; block(w, 3.8, 7, 5.2, p.x, -3.4, 0, 'spat2', .84, 3); haube(w, p.x, 3.5, 0, 1.5, 2.1, .3)
    return w


def gratruine():
    """Ruine am Grat, 26 m: Ring aus Steinplatten, gebrochen, eine Scheibe mit schmalem Spalt steht noch. Nur bei tiefer Sonne faellt Licht hindurch."""
    w = Work(6223); R = w.r
    for i in range(17):
        a = i / 17 * 2 * PI + .1
        if i in (3, 4, 9, 14): continue
        h = R.uniform(3, 12) if i % 4 else 14; x, z = C(a) * 15, S(a) * 15; w.at(x, 0, z, R.uniform(-.06, .06), -a, R.uniform(-.1, .06)); block(w, 1.7, h + 9, 4.3, 0, -9, 0, ('spat', 'spat2')[i % 2], .96, 0); haube(w, 0, h, 0, .75, 1.9, .5); w.pop()
    for q in (-1, 1): w.at(-15.5, 0, q * 3.2, 0, 0, 0); block(w, 2.6, 34, 5.4, 0, -9, 0, 'spat', .9, 9); haube(w, 0, 25, 0, 1.1, 2.3, .6); w.pop()
    w.box(2.8, 2.2, 11, -15.5, 24.6, 0, 'spat2', .2); haube(w, -15.5, 25.7, 0, 1.4, 5.2, .6); [w.at(x, .4, z, .1, a, 1.45) and block(w, 1.5, h, 3.8, 0, -h / 2, 0, 'spat2', .97, 3) or w.pop() for x, z, a, h in ((6, 9, .4, 9), (12, -10, 2, 7), (3, -4, 1.1, 6))]
    w.lathe([(4.6, -4), (4.6, .5), (4.2, .8), (3.2, .8), (3.1, .4), (0, .4)], 'spat2', 44); kristall(w, (0, .3, 0), (.6, 4.6, .3), .8, 'kristall', 3, 11, 1.2, 4); [wehe(w, x, z, a, b, h, i) for i, (x, z, a, b, h) in enumerate(((-9, 9, 9, 9, 4.6), (9, 6, 8, 9, 2.6), (2, -12, 10, 7, 3.4), (-12, -8, 7, 8, 3.8)))]; return w


def strahlgang():
    """Strahlgang, 66 m: fuenf schlanke Pfeiler tragen eine offene Glasrinne, in der einmal Licht lief. Ein Feld ist herausgebrochen."""
    w = Work(6225); R = w.r; Ps = []
    for i in range(5): z = -30 + 15 * i; h = 17 + 1.2 * S(i * 1.7); Ps.append((h, z)); block(w, 5.4, 12, 5.4, 0, -11, z, 'spat2', .86, 4); haube(w, 0, 1, z, 2.2, 2.2, .4); [w.loft(quer(bogen((q * 1.7, .5, z), (q * 1.5, 7, z), (q * .5, 11, z), (q * 1.5, h, z), 10), lambda t: .8 - .36 * t, lambda t: 1.1 - .5 * t, 10, 3.4), 'spat', 1, .04, tints=('spat', 'spat', 'spat2'), gap=.08) for q in (-1, 1)]; w.box(4.4, .7, 1.9, 0, h + .2, z, 'fassung', .1)
    for i in range(4):
        (h0, z0), (h1, z1) = Ps[i], Ps[i + 1]
        if i == 2: z1 = z0 + 5.2; h1 = h0 - .3
        w.loft([[(x, h + y, z) for x, y in ((-1.5, 1.9), (-1.7, 1.9), (-1.5, .75), (0, .4), (1.5, .75), (1.7, 1.9), (1.5, 1.9), (1.32, .95), (0, .62), (-1.32, .95))] for h, z in ((h0, z0), (h1, z1))], 'kristall2', 0, .03); [w.beam((q * 1.62, h0 + 1.95, z0), (q * 1.62, h1 + 1.95, z1), .2, .16, 'fassung') for q in (-1, 1)]; w.tube([(0, h0 + .8, z0), (0, h1 + .8, z1)], .09, 'kern' if i != 2 else 'kristall2', 5); zapfen(w, (-1.2, h0 + .5, z0 + 1), (1.2, h1 + .5, z1 - 1), 9, .4, 1.8, .08)
    w.at(4, .9, 10, .2, .5, .5); w.loft([[(x, y, z) for x, y in ((-1.5, 1.5), (-1.7, 1.5), (-1.5, .35), (0, 0), (1.5, .35), (1.7, 1.5), (1.5, 1.5), (0, .2))] for z in (-4, 4)], 'kristall2', 0, .03); w.pop(); [wehe(w, 1, -28 + i * 14, 5.6, 7, R.uniform(1.2, 2.4), i + 3, 16, 4) for i in range(5)]; return w


def heliostat():
    """Heliostat, 24 m: Spiegelscheibe aus Ringsegmenten in einem Steinjoch, zur Sonne gekippt, ein Segment fehlt."""
    w = Work(6227); R = w.r; block(w, 11, 11, 14, 0, -9.6, 0, 'spat2', .9, 4); haube(w, 0, 1.3, 0, 4.6, 6, .5)
    for q in (-1, 1): zinke(w, (0, 0, q * 5.4), (0, 6, q * 11.5), (0, 11, q * 11.2), (0, 15.4, q * 9.9), 1.5, .8, 1.6, .9, 'spat', 11, V((1, 0, 0))); put(w, w.lathe([(0, -.9), (1.2, -.9), (1.3, .9), (0, .9)], 'messglas', 22), (0, 15.2, q * 9.7), hin((0, 0, 1)))
    w.at(0, 15.2, 0, 0, 0, .42); n = 12
    for j, (r0, r1) in enumerate(((1.3, 4.6), (4.75, 8.6))):
        for k in range(n):
            if j and k == 4: continue
            a0, a1 = k * 2 * PI / n + .02, (k + 1) * 2 * PI / n - .02; dish = lambda r: .5 * (r / 8.6) ** 2; haut(w, lambda u, v: (dish(r0 + (r1 - r0) * v) + .5, C(a0 + (a1 - a0) * u) * (r0 + (r1 - r0) * v), S(a0 + (a1 - a0) * u) * (r0 + (r1 - r0) * v)), 5, 4, 'spiegel', .12, 'spat2')
    [put(w, w.lathe([(r, -.2), (r + .26, -.2), (r + .26, .2), (r, .2)], 'fassung', 56), (x, 0, 0), hin((1, 0, 0))) for r, x in ((8.62, .9), (4.6, .5), (1.1, .4))]; [w.beam((.1, C(a) * 1.2, S(a) * 1.2), (.6, C(a) * 8.6, S(a) * 8.6), .3, .22, 'fassung') for a in (k * PI / 3 for k in range(6))]; put(w, w.lathe([(0, -1.2), (1.2, -1.0), (1.3, .6), (.7, 1.0), (0, 1.0)], 'messglas', 24), (0, 0, 0), hin((1, 0, 0))); w.beam((0, 0, -9.6), (0, 0, 9.6), .7, .7, 'fassung'); w.pop()
    wehe(w, 4, 4, 6, 8, 1.8, 2); wehe(w, -4, -4, 6, 8, 2.4, 6); [w.slab([(-1.4, 0), (1.3, .1), (1.6, 3), (-1.7, 3.2)], .12, 'spiegel', .02, Matrix.Translation((5.4, .3, -4)) @ Euler((1.2, .4, 0)).to_matrix().to_4x4())]; return w


# ---------------------------------------------------------------- Erzaehlorte auf leerem Land (2RC, 31.12.2026)
def kern_(w, p, d, L, m='tiefeis', r=.34):
    """Bohrkern: runder Stab aus Eis mit Bruchrillen."""
    put(w, w.lathe([(0, 0), (r * .94, 0), (r, .05), (r, L * .31), (r * .95, L * .32), (r, L * .33), (r, L * .66), (r * .94, L * .67), (r, L * .69), (r, L - .05), (r * .88, L), (0, L)], m, 18), p, hin(d))


def linse(w, p, turn, r, d, schnitte=(), mat='kristall', n=64):
    """Geschliffene Linse, Achse z. schnitte: (Punkt, Richtung) je Bruchflaeche, was in der Richtung liegt, faellt weg."""
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=26, radius=1)
    for v in bm.verts: q = min(1, math.hypot(v.co.x, v.co.y)); v.co = V((v.co.x * r, v.co.y * r, math.copysign(d * (1 - q * q), v.co.z)))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-3)
    for c, k in schnitte:
        g = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=V(c), plane_no=V(k).normalized(), clear_outer=True); e = [q for q in g['geom_cut'] if isinstance(q, bmesh.types.BMEdge)]
        if e: bmesh.ops.holes_fill(bm, edges=e)
    return put(w, w.add(bm, mat, .03), p, turn)


def prisma(w, a, b, r, mat='kristall', turn=.0):
    """Dreikantiges Prisma mit gebrochenen Kanten."""
    a, b = V(a), V(b); t = (b - a).normalized(); x = (V((0, 1, 0)) if abs(t.y) < .9 else V((1, 0, 0))).cross(t).normalized(); y = t.cross(x); eck = [(q + e) for q in (0, 2 * PI / 3, 4 * PI / 3) for e in (-.09, .09)]
    return w.loft([[c + (x * C(q + turn) + y * S(q + turn)) * r * k for q in eck] for c, k in ((a, .94), (a + t * .08, 1), (b - t * .08, 1), (b, .94))], mat, 0, .02)


def kernlager():
    """Kernlager: ein Bohrgeruest ueber dem Eis, davor zwei Gestelle voller Bohrkerne. In einem steckt etwas, das leuchtet. Danach ging niemand mehr weiter hinunter: das Zelt ist unter dem Schnee eingeknickt."""
    w = Work(6271); R = w.r; o = V((-4.2, 0, -4.5)); top = o + V((0, 15.5, 0)); wehe(w, -4, -4.5, 9, 9, 1.2, 3, 26, 3.2); fuss = []
    for a in (.45, 2.55, 4.65):
        f = o + V((C(a) * 6.0, -2, S(a) * 6.0)); fuss.append(f); w.loft(quer(bogen(f, f.lerp(top, .33), f.lerp(top, .7), top - V((C(a), 0, S(a))) * .1, 12), lambda q: .42 - .16 * q, lambda q: .42 - .16 * q, 10, 4), 'rumpf', 1, .04, tints=('rumpf', 'rumpf', 'rumpf2'), gap=.07, deep=.04); put(w, w.lathe([(0, -.9), (1.35, -.9), (1.35, -.2), (.8, .3), (0, .3)], 'fassung', 22), f + V((0, 2.1, 0)))
    for t in (.3, .52, .74):
        for i in range(3): a, b = fuss[i].lerp(top, t), fuss[(i + 1) % 3].lerp(top, t); w.beam(a, b, .2, .2, 'fassung', .03); w.beam(a, fuss[(i + 1) % 3].lerp(top, t - .2), .11, .11, 'fassung', .02)
    put(w, w.lathe([(0, -.5), (.95, -.5), (1.05, -.2), (1.05, .35), (.7, .8), (0, .8)], 'rumpf2', 20), top); [put(w, w.lathe([(.35, -.14), (.8, -.14), (.72, 0), (.8, .14), (.35, .14)], 'fassung', 24), top + V((0, -1.2, q * .32)), hin(Z)) for q in (-1, 1)]
    # Strang, Kopf und halb gezogenes Rohr mit Kern
    w.tube([o + V((0, y, 0)) for y in (-2, 4, 9, 14.2)], .15, 'fassung', 10); [put(w, w.lathe([(.15, -.3), (.27, -.24), (.27, .24), (.15, .3)], 'rumpf2', 12), o + V((0, y, 0))) for y in (2.2, 5.6, 12.4)]; w.box(1.7, 2.3, 1.5, o.x, 9.4, o.z, 'zelt', .12); w.box(1.1, 1.2, 2.3, o.x, 9.2, o.z, 'rumpf2', .1); [w.tube(bogen(o + V((.8, 9.8, q * .5)), o + V((3, 11, q)), o + V((3.6, 5, q * 2)), o + V((3.4, .4, q * 2.6)), 12), .09, 'leine', 7) for q in (-1, 1)]
    put(w, w.lathe([(.44, 0), (.56, .05), (.56, 3.5), (.44, 3.6)], 'rumpf', 20), o + V((0, 3.6, 0))); kern_(w, o + V((0, 1.0, 0)), (0, 1, 0), 3.6, 'gletscher', .4); put(w, w.lathe([(.9, -.6), (1.5, -.5), (1.7, .1), (1.3, .7), (.9, .75), (.7, -.4)], 'gletscher2', 28, mod=lambda a, i: 1 + .07 * S(5 * a + i)), o)
    # Winde
    w.at(-8.6, .9, 1.2, 0, .5, 0); w.box(3.2, .3, 2.6, 0, 0, 0, 'rumpf2', .08); put(w, w.lathe([(0, -1.2), (1.05, -1.2), (1.05, -1.05), (.62, -1.0), (.68, 0), (.62, 1.0), (1.05, 1.05), (1.05, 1.2), (0, 1.2)], 'fassung', 26), (0, 1.25, 0), hin(Z)); [w.tube([(C(a) * .72, 1.25 + S(a) * .72, q) for a in (k / 18 * 2 * PI for k in range(19))], .06, 'leine', 5) for q in (i * .13 - .85 for i in range(14))]; w.box(1.0, 1.5, 1.3, -1.5, .9, 0, 'zelt', .1); w.pop(); w.rope((-8.4, 2.9, 1.0), top + V((-.3, -1, 0)), .3, .05, 'leine', 8)
    # Gestelle: das hintere steht, das vordere ist eingeknickt
    eis = ('tiefeis', 'gletscher', 'truebeis', 'gletscher2')
    def gestell(z, n, m=0):
        [w.beam((x, -2.4 if x < 0 else -2.2, q), (x * .86, n * 1.05 + .7, q), .2, .2, 'fassung', .03) for x in (-1.5, 1.5) for q in (z - 3.4, z, z + 3.4)]
        for i in range(n):
            y = .7 + i * 1.05; [w.beam((-1.6, y - .42, q), (1.6, y - .42, q), .14, .16, 'fassung', .02) for q in (z - 3.4, z, z + 3.4)]
            for k in range(4):
                if R.random() < .14: continue
                x = -1.15 + k * .77; haut(w, lambda u, v: (x + .37 * C(PI + PI * v), y + .37 * S(PI + PI * v), z - 3.7 + 7.4 * u), 6, 8, 'rumpf', .05); L = R.uniform(4.6, 7); kern_(w, (x, y + .03, z - 3.5 + R.uniform(0, 7 - L)), (0, 0, 1), L, R.choice(eis), .31)
                if m and i == n - 1 and k == 3: kern_(w, (x + .05, y + .5, z - 2.8), (.02, .02, 1), 5.4, 'kristall', .4); [w.tube([(x + .05 + .27 * C(a + q * .5), y + .5 + .27 * S(a + q * .5), z - 2.2 + q * .8) for q in range(6)], .07, 'kern', 6) for a in (0, 2.1, 4.2)]
    w.at(4.2, .3, -3.5, 0, .08, 0); gestell(0, 4, 1); w.pop(); w.at(4.6, -.2, 6.6, .13, -.16, -.2); gestell(0, 3); w.pop()
    for p, d, L, m in (((7.2, .32, 3.2), (.25, .02, 1), 4.6, 'tiefeis'), ((8.1, .3, 6.0), (-.4, .03, 1), 3.4, 'gletscher'), ((6.8, .34, 9.6), (.7, .06, .7), 2.6, 'truebeis'), ((8.9, .28, 2.0), (.1, .1, -1), 1.7, 'tiefeis'), ((3.2, .3, 11.6), (1, .02, .2), 3.8, 'gletscher2')): kern_(w, p, d, L, m, .32)
    # Zelt, in der Mitte vom Schnee eingedrueckt
    L, r = 9, 2.5; w.at(-5.6, .1, 7.6, 0, .32, 0); senk = lambda u: 1 - .62 * math.exp(-((u - .42) / .2) ** 2); hoch = lambda u, v: r * 1.1 * S(PI * v) ** .8 * (.72 + .28 * S(PI * u) ** .45) * (1 - (1 - senk(u)) * S(PI * v)) + .05 * abs(S(u * 6 * PI))
    haut(w, lambda u, v: (-L / 2 + L * u, hoch(u, v) - .15, -r * C(PI * v) * (.86 + .14 * S(PI * u)) * (1 + .16 * (1 - senk(u)))), 40, 22, 'zelt', .07); wehe(w, -.8, .1, 2.3, 1.7, 1.5, 9, 14, .4); w.slab([(-r * .86, -.1), (r * .86, -.1), (r * .7, r * .5), (0, r * .74), (-r * .7, r * .5)], .08, 'lampe', .01, Matrix.Translation((L / 2 - .03, 0, 0)) @ Euler((0, PI / 2, 0)).to_matrix().to_4x4()); w.slab([(-r * .32, -.1), (r * .32, -.1), (r * .28, r * .5), (-r * .28, r * .5)], .1, 'zelt2', .02, Matrix.Translation((L / 2 + .06, 0, 0)) @ Euler((0, PI / 2, 0)).to_matrix().to_4x4()); [w.rope((k * L * .42, r * .95, q * r * .4), (k * L * .56, -.2, q * r * 1.8), .06, .03, 'leine', 5) for k in (-1, 1) for q in (-1, 1)]; w.pop(); wehe(w, -8, 8, 5.5, 5, 1.5, 13, 20, 2.6)
    for i in range(11): q = R.uniform(.6, 1.25); x, z, a = R.uniform(-1.5, 2.4), R.uniform(8.6, 13.4), R.uniform(0, 3); w.box(q * 1.2, q * .8, q, x, q * .4 + (.75 if i > 7 else 0), z, R.choice(('kiste', 'rumpf', 'zelt2')), .07, ry=a); w.box(q * 1.1, .1, q * .9, x, q * .8 + .04 + (.75 if i > 7 else 0), z, 'firn', .04, ry=a)
    for x, z in ((6.9, -8.4), (.4, 5.2)): w.tube([(x, -1.4, z), (x, 5.4, z)], .09, 'fassung', 8); w.box(.9, .5, .5, x, 5.5, z, 'rumpf2', .06); w.box(.1, .34, .4, x + .46, 5.45, z, 'lampe', .02)
    wehe(w, 5, 8, 6, 8, .8, 21, 20, 2.4); return w


def horchschale():
    """Horchschale: eine Schale aus Schiefer, 19 m weit. Die Lauscher legten sich hinein und hoerten das Eis unter sich. Ein Fuenftel ist herausgebrochen, der Arm mit der Kristallspitze haengt noch ueber der Mitte."""
    w = Work(6277); R = w.r; wehe(w, -3, 0, 12.5, 14, 1.7, 5, 30, 3.4); rr = 9.6; a0, a1 = .62, .62 + 2 * PI * .81
    rand = lambda a: 1 - .05 * abs(n_(a * 3.1, 2, 7)) - .04 * max(0, n_(a * 9, 5, 1)); tal = lambda r: .062 * r * r + .1 * (1 if (r * .62) % 1 > .86 else 0)
    def schale(a, b, nu, nv, weg=(0, 0, 0), innen=.05): c = V(weg); haut(w, lambda u, v: V((C(a + (b - a) * v) * rr * (innen + (1 - innen) * u) * (rand(a + (b - a) * v) if u > .93 else 1), tal(rr * (innen + (1 - innen) * u)), S(a + (b - a) * v) * rr * (innen + (1 - innen) * u) * (rand(a + (b - a) * v) if u > .93 else 1))) - c, nu, nv, 'klinge2', .95, 'halle')
    w.at(-1.6, 3.4, 0, .05, 0, -.72); schale(a0, a1, 66, 120)
    for k in range(11):  # Rippen auf der Rueckseite
        a = a0 + .16 + (a1 - a0 - .32) * k / 10; w.loft(quer([V((C(a) * r, tal(r) - .75 - .5 * (1 - r / rr), S(a) * r)) for r in (.8 + (rr - 1.0) * i / 12 for i in range(13))], lambda q: .62 - .2 * q, lambda q: 1.1 - .55 * q, 10, 4, V((-S(a), 0, C(a)))), 'halle2', 1, .04, tints=('halle2', 'halle2', 'klinge2'), gap=.08, deep=.05)
    w.tube([V((C(a) * rr * .985 * rand(a), tal(rr) + .5, S(a) * rr * .985 * rand(a))) for a in (a0 + .05 + (a1 - a0 - .1) * i / 90 for i in range(91))], .1, 'kern', 6); [w.tube([V((C(a) * r, tal(r) + .47, S(a) * r)) for a in (a0 + .1 + (a1 - a0 - .2) * i / 60 for i in range(61))], .055, 'kern2', 5) for r in (3.1, 6.3)]
    P = zinke(w, (-9.4, 3.6, 0), (-12.4, 10, 0), (-6.5, 14.6, 0), (.2, 11.4, 0), 1.5, .5, 2.0, .7, 'halle', 22, Z, (0, 0, 1)); kristall(w, (.3, 11.7, 0), (.5, 7.4, 0), .62, 'kristall', 6, 6277); w.lathe([(0, .3), (.8, .42), (1.5, .75), (1.7, .95), (1.5, 1.0), (0, .62)], 'halle2', 32); zapfen(w, (-7, 12.6, .4), (-1, 12.2, .4), 14, .5, 1.6)
    for a, L in ((a0 + .3, 2.2), (a0 + 1.2, 3.0), (a1 - .4, 2.6)): fels(w, 6300 + int(a * 10), 1.4, .28, L * .6, (C(a) * rr * .5, tal(rr * .5) + .8, S(a) * rr * .5), 3, 9, (0, 1, .1), .3)
    w.pop()
    # der herausgebrochene Teil liegt vorn im Schnee, die Schnittkante nach oben
    w.at(7.6, .5, 8.8, .08, PI + .35, -.36); schale(-.42, .46, 34, 26, (6.4, 2.9, 0), .36); w.pop(); w.at(8.6, .5, -5.4, -.25, 1.2, .2); schale(-.16, .2, 16, 12, (7.4, 3.4, 0), .62); w.pop()
    block(w, 5.4, 7.6, 6.6, -6.2, -4, 0, 'halle', .86); block(w, 7.4, 4.8, 9.2, -6.6, -4.2, 0, 'klinge2', .92)
    for z, h, t in ((-11.4, 9.4, .05), (11.8, 7.2, -.1)):  # zwei Hoersteine mit Kristallfuge
        w.at(-1.4, -3, z, t, 0, -t); block(w, 1.7, h + 3, 2.6, 0, 0, 0, 'halle', .8); schlitz(w, .72, 4.0, 0, h * .56, .34, .4); w.beam((.86, 4.3, 0), (.8, 4 + h * .5, 0), .06, .1, 'kern', .01); haube(w, 0, h + 3, 0, .7, 1.05, .35); w.pop()
    for i in range(16): a = R.uniform(-1.3, 1.5); q = R.uniform(.3, 1.0); fels(w, 6320 + i, q * 1.5, q * .4, q, (4.4 + C(a) * R.uniform(2, 6.5), .15, S(a) * 9.5), 2, 7, (0, 1, .2), .3)
    wehe(w, 6.4, 7.6, 5.4, 6, 1.0, 17, 20, 2.4); wehe(w, 5.6, -7, 5, 6, .8, 23, 20, 2.4); return w


def linsenschlitten():
    """Linsenschlitten: sollte eine Linse von zehn Metern zur Anlage bringen. Eine Kufe brach ein, die Linse sprang. Die eine Haelfte steckt noch im Ring, die andere im Schnee."""
    w = Work(6281); R = w.r; wehe(w, -2.4, 1, 9.5, 15.5, .7, 7, 30, 3.4); w.at(-1.4, 2.0, 0, .06, .1, -.16)
    for q in (-1, 1):
        P = bogen((q * 3.5, 3.9, 13.6), (q * 3.5, -.9, 13.4), (q * 3.5, -.35, 9.4), (q * 3.5, -.35, 6), 12) + [V((q * 3.5, -.35, z)) for z in (3, 0, -3, -6, -9, -11.4)]; w.loft(quer(P, lambda t: .75, lambda t: .5, 12, 4), 'fassung', 1, .04, tints=('fassung', 'fassung', 'messglas'), gap=.06, deep=.04); w.loft(quer([p + V((0, -.34, 0)) for p in P], lambda t: .95, lambda t: .16, 8, 4), 'spiegel', 0, .02)
        for z in (-10, -6, -2, 2, 6): w.loft(quer([V((q * 3.5, -.2, z)), V((q * 3.3, .7, z)), V((q * 2.9, 1.6, z))], lambda t: .5, lambda t: .8, 10, 4, Z), 'spat2', 0, .05)
    [w.box(7.6, .55, .8, 0, 1.75, z, 'spat2', .08) for z in (-10, -6, -2, 2, 6)]; [w.beam((x, 2.15, -11.2), (x, 2.15, 7.6), .55, .4, 'fassung', .05) for x in (-2.7, 0, 2.7)]
    for i in range(12):
        for x in (-1.9, 1.9):
            if R.random() > .1: w.box(3.3, .16, 1.36, x, 2.42, -10.4 + i * 1.5, R.choice(('spat', 'spat', 'spat2')), .05, ry=R.uniform(-.02, .02))
    # Ring mit der halben Linse
    c = V((0, 8.2, -1.6)); rr = 5.3; put(w, w.lathe([(rr, -.62), (rr + .55, -.62), (rr + .85, -.36), (rr + .85, .36), (rr + .55, .62), (rr, .62), (rr + .16, .3), (rr + .16, -.3), (rr, -.62)], 'fassung', 84), c, hin((1, 0, 0)))
    for k in range(24): a = k / 24 * 2 * PI; p = c + V((0, S(a), C(a))) * (rr + .55); [w.box(.26, .34, .34, p.x + s * .66, p.y, p.z, 'messglas', .05, rx=-a) for s in (-1, 1)]
    querz = Euler((0, PI / 2, 0)).to_matrix().to_4x4(); linse(w, c, querz, rr + .1, 1.05, (((1.1, 0, 0), (1, .22, .1)), ((0, 2.2, 0), (.5, 1, -.2)), ((.4, -1.6, 0), (.9, -.55, .15))))
    for a in (.5, 1.2, 2.0, 2.7): w.tube([c + V((.0, S(a) * r, C(a) * r)) + V((1.12 * (1 - (r / rr) ** 2) + .05, 0, 0)) for r in (rr * (.1 + .85 * i / 9) for i in range(10))], .03, 'truebeis', 4)
    for q in (-1, 1):
        for s in (-1, 1): w.loft(quer(bogen((s * 3.1, 2.4, -1.6 + q * 6.6), (s * 2.6, 4.4, -1.6 + q * 6.4), (s * 1.3, 6.2, -1.6 + q * 6.1), (0, 7.4 + q * .0, -1.6 + q * 5.9), 10), lambda t: .62 - .2 * t, lambda t: .7 - .2 * t, 10, 4), 'spat', 1, .04, tints=('spat', 'spat', 'spat2'), gap=.06, deep=.04)
        w.beam((-3.0, 2.6, -1.6 + q * 6.5), (3.0, 2.6, -1.6 + q * 6.5), .5, .5, 'fassung', .05)
    for z, q in ((-9, 1), (6.4, .8)): w.tube([c + V((s, S(a) * (rr + 1), C(a) * (rr + 1))) for s, a in ((.9, .3), (.9, 1.2), (.9, 2.1), (.9, 2.9))], .06, 'leine', 6) if z < 0 else None
    w.box(2.6, 2.4, 2.0, -1.8, 3.7, 6.2, 'spat', .12, top=.92); w.box(.1, 1.0, 1.2, -.46, 4.0, 6.2, 'nacht', .02); haube(w, -1.8, 4.9, 6.2, 1.2, .95, .4); [w.box(R.uniform(.7, 1.3), .8, R.uniform(.7, 1.3), 1.9 + R.uniform(-.5, .5), 2.95, 5.2 + i * .9, R.choice(('messglas', 'spat2')), .06, ry=R.uniform(0, 1)) for i in range(3)]; zapfen(w, (-3.4, 1.4, -10), (-3.4, 1.4, 6), 22, .4, 1.3); w.pop()
    # Bruchstuecke im Schnee
    linse(w, (8.0, 1.5, 3.4), Matrix.Rotation(.9, 4, 'Y') @ Matrix.Rotation(1.1, 4, 'X') @ Matrix.Rotation(.5, 4, 'Z'), rr, 1.0, (((.6, 0, 0), (-1, .1, .1)), ((0, 2.6, 0), (.1, 1, 0)), ((0, -3.2, 0), (-.3, -1, .1)))); linse(w, (6.6, .4, -6.6), Matrix.Rotation(-.5, 4, 'Y') @ Matrix.Rotation(1.35, 4, 'X'), rr * .9, .9, (((1.4, 0, 0), (-1, -.2, 0)), ((0, 1.2, 0), (0, 1, .2)), ((0, -.9, 0), (.2, -1, 0))))
    for i in range(20): a = R.uniform(-1.5, 1.6); p = V((3.4 + C(a) * R.uniform(1.5, 6), .1, S(a) * 9)); q = R.uniform(.3, .95); kristall(w, p + V((0, -.5, 0)), p + V((R.uniform(-.7, .7), q * 1.6, R.uniform(-.7, .7))), q * .42, R.choice(('kristall', 'kristall2')), 5, 6400 + i, 1.2, 2)
    w.rope((-.8, .9, 13.8), (2.2, -.4, 19.4), .1, .11, 'fassung', 10); w.rope((-2.6, .9, 13.8), (-4.8, -.5, 18.2), .1, .11, 'fassung', 10); wehe(w, 4.4, -1, 5.6, 9, .9, 29, 22, 2.6); wehe(w, -5.6, -9, 5, 6, 1.9, 31, 20, 2.6); return w


def schleifbank():
    """Schleifbank: hier wurden Prismen geschliffen. Auf der Bank liegen sie in der Reihe, vom rohen Block bis zum fertigen Stueck, das Schleifrad steht mitten im sechsten. Der Spiegel, der das Licht brachte, ist umgeknickt."""
    w = Work(6287); R = w.r; wehe(w, -3, 0, 8.5, 17, 1.2, 11, 30, 3.4); block(w, 6.0, 6.0, 29, -2.2, -3.6, 0, 'spat', .95, 3); block(w, 6.8, 1.1, 30, -2.2, 1.7, 0, 'spat2', .98, 1); [w.beam((x, 2.95, -14.4), (x, 2.95, 14.4), .34, .36, 'fassung', .05) for x in (-4.9, .5)]
    for z in (i * 2.05 - 14.3 for i in range(15)): w.box(4.6, .28, .5, -2.2, 2.86, z, 'fassung', .04)
    roh = ((-12.2, 0), (-8.8, 0), (-5.2, 1), (-1.6, 1), (2.0, 2), (5.6, 3), (9.2, 3), (12.6, 3))
    for i, (z, art) in enumerate(roh):
        if art == 0: fels(w, 6500 + i, 2.1, 1.25, 1.45, (-2.2, 4.0, z), 4, 13, (.1, 1, .1), .5, ('rauchquarz', 'quarz2'), .8, .7, .03)
        elif i == 6: prisma(w, (-3.9, 3.62, z), (-1.4, 3.62, z + .2), 1.15, 'kristall', .5); prisma(w, (1.6, 1.0, z + 1.6), (3.6, .1, z + .4), 1.15, 'kristall', .2)
        else: prisma(w, (-4.3 + (.3 if art == 1 else 0), 3.68, z + R.uniform(-.1, .1)), (-.1, 3.68, z + R.uniform(-.1, .1)), (1.32, 1.22, 1.2, 1.16)[art], ('quarz', 'quarz', 'kristall2', 'kristall')[art], PI / 2)
        for q in (-1, 1): w.box(4.2, .55, .22, -2.2, 3.2, z + q * 1.02, 'messglas', .04, rx=q * .5)
    # Schleifportal
    z0 = 2.0
    for x in (-5.4, 1.0): block(w, 1.3, 6.6, 2.4, x, 3.0, z0, 'spat', .86, 2); [put(w, w.lathe([(0, -.35), (.5, -.35), (.56, 0), (.5, .35), (0, .35)], 'fassung', 20), (x, 3.3, z0 + q * .85), hin((1, 0, 0))) for q in (-1, 1)]
    w.loft(quer([V((x, 10.4 + .25 * C(x * .4), z0)) for x in (-7.2, -5, -2.2, .6, 2.8)], lambda t: .85, lambda t: .8, 14, 5), 'spat2', 1, .05, tints=('spat2', 'spat2', 'spat'), gap=.08, deep=.05); put(w, w.lathe([(0, -.3), (2.2, -.3), (2.5, -.24), (3.0, -.2), (3.0, .2), (2.5, .24), (2.2, .3), (0, .3)], 'fassung', 72, mod=lambda a, i: 1 + (.012 * (1 if S(36 * a) > 0 else -1) if i in (3, 4) else 0), mats=('fassung', 'fassung', 'spat2', 'rauchquarz', 'spat2', 'fassung', 'fassung')), (-2.2, 6.3, z0), hin((1, 0, 0))); put(w, w.lathe([(0, -1.6), (.7, -1.6), (.8, -1.4), (.8, 1.4), (.7, 1.6), (0, 1.6)], 'messglas', 24), (-2.2, 6.3, z0), hin((1, 0, 0)))
    for x in (-3.7, -.7): w.loft(quer([V((x, 9.4, z0)), V((x, 7.8, z0)), V((x, 6.0, z0))], lambda t: .4, lambda t: .95 - .25 * t, 10, 4), 'fassung', 0, .04)
    for x in (-3.4, -1): w.tube(bogen((x, 10.6, z0), (x, 12.4, z0 + 2), (x - 1, 9, z0 + 5.4), (x - 3.4, 3.2, z0 + 5.6), 14), .12, 'leine', 8)
    haube(w, -2.2, 11.3, z0, 4.6, .7, .5); P = [V((-6.4, 7.8, -14)), V((-6.6, 7.4, -7)), V((-6.4, 7.1, -1.4)), V((-6.2, 5.2, .4))]; w.tube(P, .26, 'messglas', 12); [w.beam((-6.5, 7.4, z), (-6.1, 2.4, z), .24, .24, 'fassung', .03) for z in (-13, -7.4, -2)]; zapfen(w, P[0], P[2], 34, .5, 2.4)
    # umgeknickter Spiegelmast
    w.tube([(-6.4, -3, 13.6), (-6.4, 4.8, 13.6), (-6.2, 5.8, 13.4)], .42, 'fassung', 14); w.tube([(-6.1, 5.7, 13.3), (-2.4, 7.0, 10.4), (1.6, 6.4, 7.8)], .34, 'fassung', 14); w.at(3.1, 5.0, 6.9, .5, -.4, -.75); put(w, w.lathe([(0, .06), (1.6, .14), (2.7, .4), (2.8, .3), (1.6, .02), (0, -.06)], 'spiegel', 48, .7, 5.5), (0, 0, 0)); w.tube([(C(a) * 2.8, .36, S(a) * 2.8) for a in (.7 + k / 40 * 4.8 for k in range(41))], .14, 'fassung', 8); [w.beam((0, -.5, 0), (C(a) * 2.6, .2, S(a) * 2.6), .12, .16, 'fassung', .02) for a in (0, 1.57, 3.14, 4.71)]; w.pop()
    for i in range(26): p = V((R.uniform(2.6, 7.6), .05, R.uniform(-12, 12))); q = R.uniform(.3, 1.0); prisma(w, p + V((0, -.2, 0)), p + V((R.uniform(-1, 1), R.uniform(.1, 1.1), R.uniform(-1, 1))) * 1.0, q * .5, R.choice(('kristall', 'kristall2', 'quarz')), R.uniform(0, 2))
    for i in range(5): z = -13 + i * 1.5; w.box(1.2, .9, 1.2, 3.4 + .4 * (i % 2), .35, z, R.choice(('messglas', 'spat2')), .07, ry=R.uniform(-.4, .4)); w.box(1.1, .1, 1.1, 3.4 + .4 * (i % 2), .84, z, 'firn', .04)
    wehe(w, 4.2, 5, 5.4, 9, .7, 37, 22, 2.6); wehe(w, -7.2, -4, 4.4, 9, 2.2, 41, 22, 2.8); return w


KIT = {f.__name__: f for f in (klangtor, stimmgabel, lauschhalle, schneekammer, gletscherbruch, schieferzahn, kristallmal, firnblock, pressruecken, wegkristall, weiser_crystal, lauschbogen, expedition, spaltenschiff, hallenportal,
                               prismentor, prismenwarte, spiegelfaecher, linsenhaus, saeulenwand, quarznadel, splitterstock, wehenstein, sonnenstein, weiser_prism, lichtrippe, gratruine, strahlgang, heliostat,
                               kernlager, horchschale, linsenschlitten, schleifbank)}

if __name__ == '__main__':  # (2SB: eigener Rang neben der Startanlage, nur beim eigenen Lauf: andere Welten laden diese Datei mit)
    import raenge
    KIT.update({f.__name__: f for f in raenge.teile('ilum')})

if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; out = a[0]; only = [n for n in a[a.index('--only') + 1].split(',') if n] if '--only' in a else list(KIT); pics = a[a.index('--bild') + 1] if '--bild' in a else None; store = out + '.d'; os.makedirs(store, exist_ok=True)
    for name in only:
        t = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); w = KIT[name](); bpy.context.view_layer.update(); z, nv, nt = T.finish(name, w); open(f'{store}/{name}.bin', 'wb').write(z); print(f'{name:18} {nv:6} Ecken {nt:6} Dreiecke {len(z) // 1024:5} kB {time.time() - t:5.1f} s', flush=True)
        if pics: os.makedirs(pics, exist_ok=True); T.picture(f'{pics}/{name}.jpg')
    old = json.load(open(out))['parts'] if os.path.exists(out) else {}
    done = {n: base64.b64encode(open(f'{store}/{n}.bin', 'rb').read()).decode() if os.path.exists(f'{store}/{n}.bin') else old[n] for n in KIT if os.path.exists(f'{store}/{n}.bin') or n in old}
    json.dump({'mats': [[f'{c:06x}', r, k, ch] for _, c, r, k, ch in T.MATS], 'parts': done}, open(out, 'w'), separators=(',', ':')); print(f'{len(done)} von {len(KIT)} Stuecken, {os.path.getsize(out) // 1024} kB', flush=True)
