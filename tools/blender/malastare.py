# Bauwerke, Fels und Kruste an den beiden Strecken von Malastare, in Blender modelliert (Schritt 2MR, 30.12.2026). Alles eigene Entwuerfe.
#
#   blender -b -P tools/blender/malastare.py -- src/assets/kits/malastare.json [--only siedeturm,krustenbruch] [--bild /ordner]
#
# Malastare-100-Sprint, "Das Siedewerk": eine Anlage, die Salz und Schwefel aus dem Boden kocht und ueber ihr Land hinausgewachsen ist. Bauchige Kessel, Flansche,
# Rohrbuendel in Mennige und Bitumen, dazu Schwefelterrassen und dunkler Fels mit ausgewaschenen Rinnen.
# Methan-Derby, "Die Gasstecher": Leute, die aufsteigendes Gas in Haeuten fangen. Sie wohnen unter Lehmglocken, an Masten haengen Blasen in Netzen. Schlammkegel,
# Salzkruste, Gipsblaetter. Kein Teil steht an beiden Strecken. Werkzeuge und Format wie in tatooine.py. Danach immer: node tools/blender/pack.mjs <datei>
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
T.MATS += [('mennige', 0x8a3f2a, .62, 0, 0), ('mennige2', 0x6d3324, .68, 0, 0), ('bitumen', 0x26231f, .46, 0, 0), ('blei', 0x6d6f69, .5, 1, 0), ('gusseisen', 0x3d3b37, .6, 1, 0), ('schwefel', 0x9c8a4c, .93, 6, 0), ('schwefel2', 0x776a42, .95, 6, 0), ('sinter', 0xbfb08a, .9, 2, 0), ('sinter2', 0x988663, .92, 2, 0),
           ('oelfels', 0x3a372f, .6, 2, 0), ('oelfels2', 0x4c473b, .74, 2, 0), ('sud', 0x4d5529, .07, 0, 0), ('natrium', 0xffb648, 1, 4, 0), ('zuendflamme', 0xff8f42, 1, 4, 0), ('beton', 0x77725f, .92, 2, 0),
           ('haut', 0xcbbd9d, .68, 3, 0), ('haut2', 0xb09b77, .72, 3, 0), ('reifen', 0x6b4a34, .56, 1, 0), ('tonerde', 0x8a8473, .95, 2, 0), ('tonerde2', 0x6c6759, .95, 2, 0), ('tonhell', 0xa89f89, .95, 2, 0), ('schlamm', 0x57534a, .26, 2, 0), ('salz', 0xd4cfbd, .72, 2, 0), ('salz2', 0xb5ae96, .78, 2, 0), ('gips', 0xcfc3a2, .3, 0, 0),
           ('gaslicht', 0xe6efa6, 1, 4, 0), ('netz', 0x463c31, .95, 3, 0), ('kondens', 0xb4c7b2, .15, 0, 0), ('dunkel', 0x12110f, .9, 0, 0)]
if __name__ == '__main__': T.MATS += [('sonnenhaut', 0xb9733a, .6, 3, 0)]  # (2MX: nur hier, mustafar.py zaehlt hinter dieser Liste weiter)
T.MI.update({m[0]: i for i, m in enumerate(T.MATS)})
MI = T.MI
C, S = math.cos, math.sin
Z, Y, X = V((0, 0, 1)), V((0, 1, 0)), V((1, 0, 0))
n3 = lambda x, y=0., z=0.: noise.noise(V((x, y, z)))


# ---------------------------------------------------------------- Werkzeuge, auch fuer mustafar.py
def farbe(ob, f, weit=1.1):
    """Stoff je Flaeche aus Ort und Richtung. Der Ort wird bis `weit` Meter verwackelt, sonst enden die Farben in geraden Kanten."""
    for p in ob.data.polygons: c = p.center; j = V((n3(c.x * 2.9, c.y * 2.9, c.z * 2.9), n3(c.y * 3.1, c.z * 3.1, c.x * 3.1 + 7), n3(c.z * 2.7, c.x * 2.7, c.y * 2.7 + 3))); p.material_index = MI[f(c + j * weit, p.normal)]
    return ob


def brocken(w, seed, sx, sy, sz, at=(0, 0, 0), sub=5, schnitte=12, lage=(.2, 1, .15), dicke=.2, stoffe=('oelfels', 'oelfels2'), deckel=None, kante=.6, rau=1.0, stufe=.06):
    """Bruchstein: Schnittflaechen, Baenke in einer Richtung, auf Wunsch eine Decke auf allem, was nach oben sieht."""
    R = random.Random(seed); rund = lambda: V((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized(); E = [(rund(), R.uniform(.5, .86)) for _ in range(schnitte)]; n0 = V(lage).normalized(); o = V((seed * 1.7 % 91, seed * .9 % 77, seed * 2.3 % 83)); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    for v in bm.verts:
        p = v.co.normalized(); q = p.copy()
        for n, d in E:
            e = q.dot(n) - d
            if e > 0: q -= n * e * .96
        f = p * 2.0 + o; k = q.dot(n0) / dicke + .5 * noise.noise(f * .9); k -= math.floor(k); q *= 1 + rau * (.10 * noise.fractal(f, 1, 2.1, 5) + stufe * (k - .5) + .05 * (.42 - noise.voronoi(f * 2.1)[0][0]) + .018 * noise.noise(f * 7)); v.co = V((q.x * sx, q.y * sy, q.z * sz)) + V(at)
    def stoff(c, n): k = noise.noise(c * .21 + o) + .5 * noise.noise(c * .8 + o); return deckel if deckel and n.y > kante + .2 * k else stoffe[1] if k > .12 else stoffe[0]
    return farbe(w.add(bm, stoffe[0], 0), stoff)


def haufen(w, x, z, lx, lz, h, mat, seed=0, n=24, tief=2.4, lee=.3, rau=.22):
    """Flacher Haufen aus losem Stoff, geschlossener Koerper."""
    bm = bmesh.new(); g = []
    for i in range(n + 1):
        a = i / n * 2 - 1; row = []
        for j in range(n + 1): b = j / n * 2 - 1; r = math.hypot(a - lee * (1 - b * b) * .3, b); e = max(0, 1 - r * r); rand = i in (0, n) or j in (0, n); row.append(bm.verts.new((x + a * lx, -tief if rand else h * e ** 1.1 * (1 + rau * n3(a * 2.3 + seed, b * 2.3)) + .07 * n3(a * 9, b * 9, seed) * e - (.25 if e == 0 else 0), z + b * lz)))
        g.append(row)
    for a, b in zip(g, g[1:]):
        for j in range(n): bm.faces.new((a[j], a[j + 1], b[j + 1], b[j]))
    bm.faces.new([g[i][0] for i in range(n + 1)] + [g[n][j] for j in range(1, n + 1)] + [g[i][n] for i in range(n - 1, -1, -1)] + [g[0][j] for j in range(n - 1, 0, -1)]); return w.add(bm, mat, 0)


def wand(w, L, H, tief, form, stoff, nz=200, ny=54, unter=13, enden=3.2, zug=0., kamm=None):
    """Felswand laengs z, 2 L lang, beide Seiten ausgeformt (im Spiel steht mal die eine, mal die andere zur Bahn). form(z, y, oben) gibt den Abstand der Seite von der Mitte,
    die Enden laufen aus, damit Nachbarn ineinandergreifen. `tief` = Dicke des Kamms."""
    secs = []; my = ny * 3 // 4
    for i in range(nz + 1):
        z = -L + 2 * L * i / nz; e = max(.05, 1 - abs(z / L) ** enden); top = H * e * (.86 + .4 * n3(z * .05, H, 1.7) + .1 * n3(z * .21, 3.1, H)) * (kamm(z) if kamm else 1); hint = top * (.8 + .3 * n3(z * .08, 4.4, H)); row = []; duenn = .35 + .65 * e; k0 = tief * .16
        for j in range(ny + 1): y = -unter + (top + unter) * j / ny; row.append(((form(z, y, top) + k0) * duenn, y, z + zug * n3(y * .2, z * .1, 8)))
        back = [(-(form(z + 211.7, y, hint) + k0) * duenn, y, z) for y in (hint - (hint + unter) * j / my for j in range(my + 1))]
        x0, x1 = row[-1][0], back[0][0]; row += [(x0 + (x1 - x0) * q, top + (hint - top) * q + (1.3 * n3(z * .13, q * 3, 5) + 1.5) * e * S(PI * q), z) for q in (.14, .32, .5, .68, .86)] + back; secs.append(row)
    return farbe(w.loft(secs, 'stone', 0, 0), stoff)


def kreis(r, y, n=26, x=0, z=0): return [(x + C(k / n * 2 * PI) * r, y, z + S(k / n * 2 * PI) * r) for k in range(n)]


def bauch(y, h, hals, r, n=8, p=.6): return [(hals + (r - hals) * max(0, S(PI * i / n)) ** p, y + h * i / n) for i in range(n + 1)]


def kessel(w, prof, mat='mennige', n=26, x=0, z=0, tints=None, gap=.09, deep=.05, skip=0): return w.loft([kreis(r, y, n, x, z) for r, y in prof], mat, 1, .04, tints=tints or (mat, mat, 'mennige2'), gap=gap, deep=deep, skip=skip)


def flansch(w, p, r, d=(0, 1, 0), mat='blei', n=22, dick=.17):
    put(w, w.lathe([(r * .98, -dick), (r * 1.26 + .06, -dick), (r * 1.3 + .08, -dick * .6), (r * 1.3 + .08, dick * .6), (r * 1.26 + .06, dick), (r * .98, dick)], mat, n), p, hin(d))


def rohr(w, pts, r, mat='mennige', n=12, alle=0, fl='blei'):
    """Rohr durch Punkte, alle paar Punkte ein Flanschpaar."""
    P = [V(p) for p in pts]; w.tube(P, r, mat, n)
    if alle:
        for i in range(alle // 2, len(P) - 1, alle): flansch(w, P[i], r, (P[i + 1] - P[i - 1]).normalized() if i else (P[1] - P[0]).normalized(), fl, max(12, n))
    return P


def handrad(w, p, d, r, mat='mennige2'):
    m = hin(d); put(w, w.lathe([(r - .09, 0), (r, -.09), (r + .09, 0), (r, .09), (r - .09, 0)], mat, 26), p, m); q = V(p); a = m.to_3x3() @ X; b = m.to_3x3() @ Z; [w.beam(q - v * r, q + v * r, .1, .07, mat, .02) for v in (a, b, (a + b).normalized())]; w.beam(q, q - V(d).normalized() * .7, .16, .16, 'gusseisen')


def rippenrand(w, prof, zahl, tiefe, mat, n=108, x=0, z=0, mats=None): return put(w, w.lathe(prof, mat, n, mod=lambda a, i: 1 - tiefe * abs(C(zahl * a / 2)) ** 6, mats=mats), (x, 0, z))


def pfeil(w, x, y, b, h, mat, rahmen, d=.2, z=0):
    """Winkel als Pfeilspitze nach +x, mit Fassung."""
    P = [(x - b, y - h), (x - b * .42, y - h), (x + b * .55, y), (x - b * .42, y + h), (x - b, y + h), (x - b * .05, y)]; w.slab(P, d, mat, .03, Matrix.Translation((0, 0, z + d * .6))); c = V((x, y, 0)); w.slab([tuple((V((p[0], p[1], 0)) - c) * 1.22 + c)[:2] for p in P], d, rahmen, .04, Matrix.Translation((0, 0, z)))


# ---------------------------------------------------------------- Malastare-100-Sprint: das Siedewerk
def siedetor():
    """Siedetor: zwei Kesselgruppen, ueber die Bahn schwingt ein Buendel aus fuenf Rohren, in der Mitte ein Ventilkopf."""
    w = Work(7101); R = w.r
    for s in (-1, 1):
        kessel(w, [(5.6, -12), (5.6, 1)] + bauch(1, 13, 4.2, 6.4) + bauch(14, 11, 4.0, 5.4)[1:] + [(2.6, 28), (2.4, 31)], 'mennige', 26, s * 44.5, -2, ('mennige', 'mennige', 'bitumen')); kessel(w, [(3.3, -12), (3.3, 2)] + bauch(2, 17, 2.6, 3.7) + [(1.5, 21)], 'bitumen', 20, s * 42.6, 7.4, ('bitumen', 'bitumen', 'mennige2'))
        for y in (1, 14, 25): flansch(w, (s * 44.5, y, -2), 4.1, (0, 1, 0), 'blei', 30, .3)
        w.box(15, 13, 21, s * 45, -8, 1.5, 'beton', .3, top=.94); rohr(w, bogen((s * 42.6, 20.5, 7.4), (s * 42.6, 26, 7.4), (s * 44, 27, 3), (s * 44.5, 24, -1), 9), .8, 'blei', 10, 4)
        [w.beam((s * 39.4, y, -7), (s * 39.4, y, 4), .16, .16, 'gusseisen') for y in (8.6, 9.6)]; w.box(2.6, .2, 12, s * 40, 7.6, -1.5, 'gusseisen', .05); handrad(w, (s * 38.4, 5, -2), (-s, 0, 0), 1.5); brocken(w, 711 + s, 8, 5, 9, (s * 47, -3, 9), 5, deckel='schwefel2'); haufen(w, s * 41, -10, 7, 7, 1.6, 'schwefel', s + 4)
    for k, (z, r, hub, m) in enumerate(((-5.4, 1.15, 13.5, 'bitumen'), (-2.6, 1.7, 15.5, 'mennige'), (.7, 1.0, 17.4, 'blei'), (3.2, 1.45, 14.5, 'mennige2'), (6.1, .75, 16.4, 'blei'))):
        P = [V((x, 29.5 + hub * (1 - (x / 44.5) ** 2) ** .62 - .25 * (abs(x) > 44), z * (.55 + .45 * (1 - (x / 44.5) ** 2)))) for x in (-44.5 * C(PI * i / 34) for i in range(35))]; rohr(w, P, r, m, 14, 6)
    for x in (-30, -15, 15, 30): y = 29.5 + 14 * (1 - (x / 44.5) ** 2) ** .62; w.box(.5, 6.4, 14.6, x, y + .6, .4, 'gusseisen', .1); w.box(1.3, .3, 15.6, x, y - 2.6, .4, 'gusseisen', .06)
    put(w, w.lathe([(0, -4.2), (2.2, -4.0), (3.4, -2), (3.6, 1.4), (2.6, 3.2), (1.2, 4.4), (1.1, 6.6), (0, 6.6)], 'mennige', 30), (0, 44.6, .6)); flansch(w, (0, 43.8, .6), 3.6, (0, 1, 0), 'blei', 34, .3); handrad(w, (0, 52, .6), (0, 1, 0), 2.6); [w.box(1.1, .5, .5, x, 39.8, .6, 'natrium', .06) for x in (-1.6, 1.6)]; return w


def siedeturm():
    """Siedeturm, 50 m: vier bauchige Kessel uebereinander, Wendelsteg, Fackellanze."""
    w = Work(7103); R = w.r; w.lathe([(9.5, -14), (9.2, -1), (8.8, .6), (0, .6)], 'beton', 40); y = .6; ring = []
    for k, (h, r, hals) in enumerate(((13, 7.0, 4.3), (11, 6.1, 3.7), (9.4, 5.1, 3.1), (7.6, 4.1, 2.4))): kessel(w, [(hals, y)] + bauch(y, h, hals, r)[1:], ('mennige', 'bitumen', 'mennige', 'mennige2')[k], 28, 0, 0, (('mennige', 'mennige', 'mennige2') if k % 2 == 0 else ('bitumen', 'bitumen', 'mennige2')), skip=.02 if k == 1 else 0); flansch(w, (0, y, 0), hals, (0, 1, 0), 'blei', 34, .34); y += h; ring.append((y, hals))
    for (yy, r), rr in zip(ring, (6.2, 5.4, 4.6, 3.6)): w.lathe([(r * .7, yy), (rr, yy), (rr, yy + .22), (r * .7, yy + .22)], 'gusseisen', 36); [w.beam((C(a) * rr * .97, yy, S(a) * rr * .97), (C(a) * rr * .97, yy + 1.3, S(a) * rr * .97), .09, .09, 'gusseisen', 0) for a in (i / 16 * 2 * PI for i in range(16))]; w.tube([(C(a) * rr * .97, yy + 1.3, S(a) * rr * .97) for a in (i / 32 * 2 * PI for i in range(33))], .06, 'mennige2', 5)
    rad = lambda q: 7.9 - 3.6 * q; w_ = lambda q: 6.6 * PI * q; H = 40; haut(w, lambda u, v: (C(w_(u)) * (rad(u) + 1.1 * v), 1 + H * u, S(w_(u)) * (rad(u) + 1.1 * v)), 190, 1, 'gusseisen', .12); w.tube([(C(w_(u)) * (rad(u) + 1.05), 2.2 + H * u, S(w_(u)) * (rad(u) + 1.05)) for u in (i / 190 for i in range(191))], .055, 'mennige2', 5)
    for i in range(0, 191, 4): u = i / 190; a = w_(u); r = rad(u) + 1.05; w.beam((C(a) * r, 1 + H * u, S(a) * r), (C(a) * r, 2.2 + H * u, S(a) * r), .07, .07, 'gusseisen', 0)
    for a, r, m in ((.5, .55, 'blei'), (.72, .35, 'blei'), (2.6, .7, 'bitumen'), (4.2, .42, 'mennige2')): rohr(w, [(C(a) * 9.4, -2, S(a) * 9.4), (C(a) * 8.9, 6, S(a) * 8.9), (C(a) * 8.0, 20, S(a) * 8.0), (C(a) * 6.8, 31, S(a) * 6.8), (C(a) * 4.4, 40.6, S(a) * 4.4), (C(a) * 2, 41.6, S(a) * 2)], r, m, 10, 2)
    w.tube([(0, y, 0), (0, y + 9, 0)], [.7, .42], 'gusseisen', 12); [w.rope((0, y + 7, 0), (C(a) * 4, y - 2, S(a) * 4), .2, .05, 'gusseisen', 5) for a in (.4, 2.5, 4.6)]; w.lathe([(.4, y + 8.8), (.75, y + 9.1), (.75, y + 10), (.6, y + 10), (.55, y + 9.3), (.3, y + 9)], 'gusseisen', 18); w.lathe([(0, y + 9.4), (.42, y + 9.9), (.5, y + 10.8), (.3, y + 12), (0, y + 13.4)], 'zuendflamme', 12)
    for yy, r in ((8, 7.2), (20, 6.3), (30, 5.3)): [put(w, w.box(.34, .5, 1.1, mat='natrium', bevel=.05), (C(a) * r, yy, S(a) * r), Euler((0, -a, 0)).to_matrix().to_4x4()) for a in (.0, 1.9, 4.0)]
    brocken(w, 7103, 7, 5, 8, (-8, -3, 6), 5, deckel='schwefel2'); haufen(w, 8, -4, 6, 8, 1.7, 'schwefel', 3); haufen(w, -2, -10, 9, 5, 2.1, 'schwefel2', 6); return w


def kesselhaus():
    """Kesselhaus: ein liegender Siedekessel, an dessen Seite man wohnt. Schlote, Vordach, warmes Licht."""
    w = Work(7105); R = w.r; w.box(14, 11, 21, 0, -5.2, 0, 'beton', .25, top=.95); q = [(C(k / 24 * 2 * PI), S(k / 24 * 2 * PI)) for k in range(24)]
    w.loft([[(-1.5 + a * r, 5.6 + b * r, z) for a, b in q] for z, r in ((-9.6, 1.2), (-9.2, 2.9), (-8.2, 4.1), (-6.6, 4.7), (-3.3, 4.8), (0, 4.75), (3.3, 4.8), (6.6, 4.7), (8.2, 4.1), (9.2, 2.9), (9.6, 1.2))], 'mennige', 1, .04, tints=('mennige', 'mennige', 'bitumen'), gap=.09, deep=.05)
    for z in (-6.4, 0, 6.4): put(w, w.lathe([(4.74, -.3), (5.05, -.3), (5.05, .3), (4.74, .3)], 'gusseisen', 40), (-1.5, 5.6, z), hin(Z)); w.box(8.6, 3.2, 1.0, -1.5, 1.6, z, 'beton', .1)
    for k, z in enumerate((-6.6, -4.4, -2.2, 0, 2.2, 4.4)): rohr(w, bogen((-3.6, 9.6, z), (-4.4, 11.4 + .3 * (k % 2), z), (-7.2, 11.6, z * .8), (-7.4, 7.6, z * .5), 12), .42 + .1 * (k % 3), ('bitumen', 'blei', 'mennige2')[k % 3], 11, 4)
    w.loft([[(-7.4 + a * q, y, b * q) for a, b in ngon(1.5, 4.4, 24, 3)] for y, q in ((-4, 1.05), (7.4, 1), (9.2, .7), (12.6, .55), (13.0, .72), (13.4, .72))], 'bitumen', 1, .05, tints=('bitumen', 'bitumen', 'mennige2'), gap=.09)
    haut(w, lambda u, v: (2.6 + 5.0 * u, 7.0 - 2.5 * u - .16 * S(v * 40), -7.4 + 11.6 * v), 4, 60, 'mennige2', .07); [w.beam((7.2, 0, z), (7.2, 4.5, z), .2, .2, 'gusseisen') for z in (-7, -3.2, .6, 3.9)]; w.box(4.4, 4.2, 10.6, 4.6, 2.3, -1.9, 'beton', .12); w.box(.2, 2.6, 1.5, 6.86, 1.5, -4.6, 'dunkel', .03); w.box(.16, 2.4, 1.3, 6.98, 1.5, -4.6, 'mennige2', .05)
    for z in (-1.6, .8, 2.6): w.box(.12, .8, 1.3, 6.84, 2.9, z, 'natrium', .02); [w.box(.18, .9, .09, 6.94, 2.9, z + d, 'gusseisen', .02) for d in (-.45, 0, .45)]
    handrad(w, (-1.5, 5.6, 10.3), (0, 0, 1), 1.9); flansch(w, (-1.5, 5.6, 9.5), 2.2, (0, 0, 1)); rohr(w, bogen((-1.5, 5.6, -9.4), (-1.5, 5.6, -13), (3, 5.4, -13), (5.4, -2, -12.4), 12), .75, 'blei', 12, 4); rohr(w, [(6.2, .5, 5), (6.2, 1.6, 7), (5.6, 1.8, 10), (4.6, -1, 12.6)], .4, 'mennige2', 9, 2); w.junk(4, 7.4, 5, 10, .2, 9, ('gusseisen', 'blei', 'mennige2'), 1.5); haufen(w, 5.5, 8.5, 4, 5, 1.0, 'schwefel2', 5); return w


def rippentank():
    """Rippentank, 15 m: gefaechert wie eine Frucht, jede Rippe ein eigener Druckkoerper, auf einem Kranz aus Stuetzen."""
    w = Work(7107); n = 14; prof = [(1.2, 14.6), (3.6, 14.3), (6.2, 13.0), (8.0, 10.8), (8.6, 8.2), (8.0, 5.6), (6.2, 3.6), (3.4, 2.5), (0, 2.3)]; P = []
    for a, b in zip(prof, prof[1:]): P += [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for t in (0, .5)]
    rippenrand(w, P + [prof[-1]], n, .17, 'mennige', 168, mats=['mennige2' if i in (6, 7) else 'mennige' for i in range(len(P))]); w.lathe([(0, 14.4), (2.2, 14.6), (2.3, 15.6), (1.6, 16.1), (0, 16.2)], 'blei', 26); handrad(w, (0, 17, 0), Y, 1.2)
    for i in range(n): a = (i + .5) / n * 2 * PI; w.beam((C(a) * 7.3, -8, S(a) * 7.3), (C(a) * 6.9, 5.0, S(a) * 6.9), .5, .5, 'gusseisen'); w.tube([(C(a) * r * .985, y, S(a) * r * .985) for r, y in prof[1:-2]], .14, 'blei', 6)
    w.lathe([(7.5, 1.0), (7.9, 1.0), (7.9, 1.6), (7.5, 1.6)], 'gusseisen', 48); w.lathe([(9.4, 8.0), (10.4, 8.0), (10.4, 8.2), (9.4, 8.2)], 'gusseisen', 56); w.tube([(C(a) * 10.35, 9.3, S(a) * 10.35) for a in (k / 48 * 2 * PI for k in range(49))], .06, 'mennige2', 5); [w.beam((C(a) * 10.35, 8.1, S(a) * 10.35), (C(a) * 10.35, 9.3, S(a) * 10.35), .08, .08, 'gusseisen', 0) for a in (k / 24 * 2 * PI for k in range(24))]
    [w.beam((10.1 + q * .02, -2, q * .35), (10.1, 8.2, q * .35), .1, .1, 'gusseisen', 0) for q in (-1, 1)]; [w.beam((10.1, -1.6 + .4 * i, -.35), (10.1, -1.6 + .4 * i, .35), .06, .06, 'gusseisen', 0) for i in range(24)]; rohr(w, [(0, 2.4, 0), (0, .8, 0), (3, .5, 2), (8, .4, 5), (12.4, -1.5, 7.6)], .7, 'bitumen', 12, 2); [w.box(.4, .5, .9, C(a) * 9.0, 7.6, S(a) * 9.0, 'natrium', .05) for a in (.3, 2.4, 4.5)]
    w.lathe([(9.8, -9), (9.6, -.4), (8.8, .1), (0, .1)], 'beton', 40); haufen(w, -5, 7, 6, 5, 1.2, 'schwefel', 2); return w


def bank(b, seed=0):
    """Harte und weiche Baenke uebereinander: 0 … 1, wie weit eine Bank an dieser Stelle vorsteht. Oben scharf abgesetzt, unten laeuft sie aus."""
    k = math.floor(b); f = b - k; h = S(k * 12.9898 + seed) * 43758.5453; h -= math.floor(h); g = lambda a, c: max(0, min(1, (f - a) / (c - a)))
    return (.25 + .75 * h if h > .42 else .12) * (3 * g(0, .3) ** 2 - 2 * g(0, .3) ** 3) * (1 - g(.84, .97))


def rinnen(z0, breit, fuss):
    """Weicher Fels, vom Regen in V-Rinnen zerlegt: harte Baenke stehen vor und brechen die Rinnen, darunter Schuttfaecher. `breit` = Fuss des Hangs vor dem Kamm.
    (2MW, 01.01.2027: vorher hingen die Falten wie ein Vorhang, und am Fuss stand eine Treppe aus Kaesten)"""
    def lauf(z, y): z += z0; return z + 5 * n3(y * .07, z * .03, 2) + 1.3 * n3(y * .23, z * .12, 12)
    def tal(z, y): return abs(n3(lauf(z, y) * .085, y * .016, 4))
    def form(z, y, top):
        t = max(0, min(1, y / max(1, top))); l = lauf(z, y); q = z + z0; tief = (1 - t) ** .6 * .75 + .25
        g = min(1, tal(z, y) * 2.3); g2 = min(1, abs(n3(l * .25 + 3 * g, y * .05, 9)) * 2.2); g3 = min(1, abs(n3(l * .74, y * .15, 3)) * 2)
        x = breit * (1 - t) ** 1.25 - 3.4 + tief * (4.5 * g + 1.9 * g2 * (.45 + .55 * g) + .8 * g3)
        lage = y + 1.8 * n3(q * .045, y * .03, 5) + .05 * q; x += (1.5 * bank(lage / 3.7, 1) + .55 * bank(lage / 1.25, 6)) * (.35 + .65 * max(0, min(1, .5 + 1.5 * n3(q * .09, math.floor(lage / 3.7) * 3.7, 8)))) * (.4 + .6 * g)
        x += .55 * n3(q * .6, y * .7, 1) + .3 * n3(q * 1.5, y * 1.7, 6)
        f = max(0, 8.5 - y - 5.5 * g) / 8.5; return x + (fuss * f ** 1.25 + .5 * f * n3(q * 1.1, y * 1.5, 14)) * (1 if y > 0 else 1 + .05 * -y)
    def stoff(c, n):
        k = n3(c.x * .2, c.y * .2, c.z * .2) + .5 * n3(c.x * .7, c.y * .7, c.z * .7); q = c.z + z0; b = (c.y + 1.8 * n3(q * .045, c.y * .03, 5) + .05 * q) / 3.7; b -= math.floor(b)
        if c.y < 6 + 3.5 * k and n.y > .34: return 'sinter2' if k > .34 else 'schwefel2' if k > .02 else 'oelfels2'
        return 'schwefel2' if n.y > .7 + .2 * k else 'oelfels2' if b < .3 + .25 * k or k > .3 else 'oelfels'
    return form, stoff, lambda z: 1 - .3 * max(0, 1 - tal(z, 20) * 5) + .1 * n3((z + z0) * .55, 2, 2)


def rinnenwand():
    """Rinnenwand, 84 m: dunkler Oelfels, zerrinnt zu Graten."""
    w = Work(7109); form, stoff, kamm = rinnen(0, 6.4, 4.6); wand(w, 42, 26, 15, form, stoff, 250, 66, enden=2.6, kamm=kamm)
    [brocken(w, 7110 + i, *(R(.9, 3.0) for _ in range(3)), (R(8, 13), R(-.5, .5), R(-34, 34)), 4, 13, kante=.72, deckel='schwefel2') for R in (w.r.uniform,) for i in range(12)]; return w


def sinterbecken():
    """Sinterbecken: neun Schalen stufenweise uebereinander, der Sud laeuft von einer in die naechste."""
    w = Work(7111); R = w.r
    for i, (x, z, r, y) in enumerate(((-5, 0, 5.2, 6.0), (-1.6, -5.4, 4.2, 4.6), (-.6, 4.8, 4.6, 4.3), (3.6, -1.0, 4.4, 3.2), (4.2, 6.6, 3.6, 2.4), (3.4, -8, 3.4, 2.5), (8.0, 2.8, 3.8, 1.5), (7.9, -4.6, 3.5, 1.4), (11, -.8, 2.9, .7))):
        m = lambda a, k, i=i: 1 + .16 * n3(C(a) * 1.3 + i * 7, S(a) * 1.3) + .05 * n3(C(a) * 4 + i, S(a) * 4); put(w, w.lathe([(0, y - .5), (r * .8, y - .42), (r * .9, y - .1), (r * .95, y + .06), (r, y + .02), (r * 1.05, y - .3), (r * 1.06, y - .9), (r * 1.12, y - 1.1), (r * 1.13, y - 1.9), (r * 1.2, y - 2.2), (r * 1.22, y - 4), (r * 1.4, -7)], n=64, mod=m, mats=['sinter2', 'sinter2', 'sinter', 'schwefel', 'sinter2', 'sinter', 'schwefel2', 'sinter2', 'oelfels2', 'schwefel2', 'oelfels2']), (x, 0, z)); put(w, w.lathe([(0, y - .12), (r * .9, y - .12)], 'sud', 48, mod=m), (x, 0, z))
        for _ in range(9): a = R.uniform(-1.4, 1.4); h = R.uniform(.5, 1.7); w.tube([(x + C(a) * r * 1.03, y - .1, z + S(a) * r * 1.03), (x + C(a) * r * 1.08, y - h * .5, z + S(a) * r * 1.08), (x + C(a) * r * 1.09, y - h, z + S(a) * r * 1.09)], [.16, .13, .03], 'sinter', 6)
    brocken(w, 7111, 6, 6.6, 7, (-9.4, 1, 1), 5, deckel='schwefel2'); brocken(w, 7112, 4, 4, 5, (-7, 0, -8), 5, deckel='schwefel2'); return w


def rinnenberg():
    """Rinnenberg, 44 m lang, 30 m hoch: was von einem Hoehenruecken uebrig ist, Grate und Rinnen auf beiden Seiten. (2MW: vorher ein gleichmaessiger Kegel)"""
    w = Work(7113); form, stoff, kamm = rinnen(613, 13.5, 3.4); wand(w, 22, 32, 11, form, stoff, 116, 58, unter=10, enden=1.75, kamm=kamm)
    [brocken(w, 7114 + i, 2.7 - .25 * i, 2.1 - .1 * i, 2.5, (x, -.3, z), 4, 11, deckel='schwefel2') for i, (x, z) in enumerate(((15.5, 4), (-15, -5), (9, 16.5), (-8, 17), (13, -11)))]; return w


def krustenbruch():
    """Aufgebrochene Mineralkruste am Rand: gekippte Schollen, Schwefel in den Bruechen."""
    w = Work(7115); R = w.r; brocken(w, 7115, 2.6, 1.5, 3, (-.6, 0, 0), 5, 12, deckel='schwefel2')
    for i in range(7): a = i / 7 * 2 * PI + .4; r = R.uniform(1.1, 2.4); k = R.randint(5, 7); poly = [(C(q / k * 2 * PI) * R.uniform(.9, 1.7), S(q / k * 2 * PI) * R.uniform(.9, 1.7)) for q in range(k)]; w.slab(poly, R.uniform(.22, .42), R.choice(('sinter2', 'sinter', 'oelfels2')), .07, Matrix.Translation((C(a) * r, R.uniform(.2, .9), S(a) * r)) @ Euler((PI / 2 + R.uniform(-.75, .75), R.uniform(0, 6), R.uniform(-.4, .4))).to_matrix().to_4x4())
    haufen(w, .4, .3, 3.1, 3.6, .7, 'schwefel', 3, 18, 1.6); return w


def flanschrohr():
    """Was vom Umbau uebrig blieb: Rohrstuecke mit Flansch, ein Kruemmer, ein Ventil, halb verkrustet."""
    w = Work(7117); rohr(w, [(-1.4, .35, -3.4), (-1.1, .6, -1), (-.8, .75, 1.6)], .85, 'mennige2', 14, 0); flansch(w, (-.8, .75, 1.6), .85, (.12, .06, 1)); flansch(w, (-1.4, .35, -3.4), .85, (.12, .06, 1)); w.lathe([(0, 0), (.72, 0)], 'dunkel', 20).matrix_world = Matrix.Translation((-.785, .757, 1.75)) @ hin((.12, .06, 1))
    rohr(w, bogen((1.4, -.4, 2.6), (1.4, 1.9, 2.6), (1.4, 2.1, 1.2), (1.5, 1.9, -.9), 12), .5, 'blei', 12, 0); flansch(w, (1.5, 1.9, -.9), .5, (0, -.1, -1)); w.box(1.3, 1.0, 1.3, 1.4, .1, 2.6, 'beton', .1); rohr(w, [(2.4, .3, -2.6), (.8, .32, -3.0)], .34, 'bitumen', 10); handrad(w, (2.5, .8, -1.4), (.3, 1, .1), .62); brocken(w, 7117, 1.7, 1.0, 2, (-2, 0, 2.6), 4, 10, deckel='schwefel2'); haufen(w, 0, -.2, 3.2, 3.8, .55, 'schwefel2', 7, 18, 1.5); return w


def siedelampe():
    """Siedelampe, 4,6 m: gebogenes Rohr mit Kaefig, Natriumlicht."""
    w = Work(7119); w.box(1.1, 1.2, 1.1, 0, -.35, 0, 'beton', .1, top=.8); P = bogen((0, .2, 0), (0, 5.2, 0), (.3, 5.4, 0), (1.5, 4.4, 0), 14); w.tube(P, .12, 'mennige2', 9); flansch(w, (0, .4, 0), .14); flansch(w, P[6], .13, (P[7] - P[5]).normalized()); w.lathe([(0, 4.5), (.2, 4.48), (.42, 4.2), (.44, 4.1), (0, 4.1)], 'gusseisen', 16).matrix_world = Matrix.Translation((1.55, 0, 0)); w.lathe([(0, 3.45), (.22, 3.5), (.27, 3.8), (.24, 4.1), (0, 4.1)], 'natrium', 14).matrix_world = Matrix.Translation((1.55, 0, 0))
    [w.tube([(1.55 + C(a) * .3, 4.1, S(a) * .3), (1.55 + C(a) * .36, 3.75, S(a) * .36), (1.55 + C(a) * .2, 3.36, S(a) * .2)], .022, 'gusseisen', 4) for a in (k / 6 * 2 * PI for k in range(6))]; haufen(w, .1, .2, 1.1, 1.1, .3, 'schwefel2', 3, 10, 1); return w


def weiser_malastare():
    """Abzweigweiser, 12 m: ein Rohr, zum Pfeil gebogen, mit drei leuchtenden Winkeln und einem Manometer. Zeigt nach +x."""
    w = Work(7121); [w.beam((x, -9, -.7), (x, h, -.7), .55, .55, 'gusseisen', .06) for x, h in ((-5, 9.4), (1.6, 8.4))]
    for q in (-1, 1): rohr(w, [(-7.6, 6.2 + q * 1.5, 0), (-2, 6.2 + q * 1.5, 0), (2.4, 6.2 + q * 1.5, 0), (2.7, 6.2 + q * 3.6, 0), (7.6, 6.2 + q * .1, 0)], .42, 'mennige', 12, 0); flansch(w, (-3.6, 6.2 + q * 1.5, 0), .42, X); flansch(w, (5.2, 6.2 + q * 1.8, 0), .42, V((4.9, -q * 3.5, 0)).normalized())
    [pfeil(w, x, 6.2, 1.0, 1.0, 'natrium', 'gusseisen', .16, .1) for x in (-5.6, -3, -.4)]; put(w, w.lathe([(0, -.25), (1.35, -.25), (1.45, .1), (1.2, .25), (1.1, .12), (0, .12)], 'blei', 28), (-6.6, 9.6, -.2), hin(Z)); w.beam((-6.6, 9.6, .02), (-5.9, 10.2, .02), .1, .05, 'mennige2'); brocken(w, 7121, 3, 1.8, 2.2, (-2, -.8, -.5), 4, 10, deckel='schwefel2'); return w


def rohrspant():
    """Rippe der Stollen: genieteter Ringspant, innen laufen vier Rohre mit. Halbe Breite 28, Hoehe 26."""
    w = Work(7123); g = gewoelbe(28, 26, 84); N = len(g) - 1; w.loft([[p + n * a + Z * b for a, b in ((-.6, -1.3), (.2, -1.3), (.2, -.5), (.95, -.5), (.95, -.9), (1.2, -.9), (1.2, .9), (.95, .9), (.95, .5), (.2, .5), (.2, 1.3), (-.6, 1.3))] for p, n in g], 'mennige2', 1, .04, tints=('mennige2', 'mennige2', 'bitumen'), gap=.07, deep=.03)
    for k, (a, z, r, m) in enumerate(((1.75, -.7, .42, 'blei'), (1.8, .55, .55, 'mennige'), (2.35, -.05, .26, 'bitumen'))): P = [p + n * a + Z * z for p, n in g[4 + k * 7:N - 3 - k * 9]]; w.tube(P, r, m, 10); [flansch(w, P[i], r, (P[i + 1] - P[i - 1]).normalized(), 'gusseisen', 14, .12) for i in range(3, len(P) - 2, 10)]
    for i in range(8, N - 7, 6): p, n = g[i]; t = (g[i + 1][0] - g[i - 1][0]).normalized(); put(w, w.box(.35, 1.9, 2.5, mat='gusseisen', bevel=.05), p + n * 1.5, achse(t, n, t.cross(n)))
    for i in (18, 34, 50, 66): p, n = g[i]; t = (g[i + 1][0] - g[i - 1][0]).normalized(); put(w, w.box(1.4, .5, .6, mat='natrium', bevel=.05), p + n * 1.45 + Z * 1.4, achse(t, n, t.cross(n)))
    [w.box(3.6, 6, 4.6, g[e][0].x, -2.6, 0, 'beton', .2, top=.86) for e in (0, N)]; return w


def rohrbruecke():
    """Rohrbruecke, 68 m: drei Leitungen auf Boecken. Ein Flansch ist geplatzt, darunter waechst ein Zapfen aus Schwefel."""
    w = Work(7125); R = w.r; zs = (-30, -15, 0, 15, 30)
    for z in zs:
        for q in (-1, 1): w.beam((q * 4.6, -11, z), (q * 1.7, 15.2, z), .62, .8, 'mennige2', .08); w.box(2.4, 5, 2.6, q * 4.4, -2.6, z, 'beton', .15, top=.85)
        [w.beam((-a, y, z), (a, y, z), .4, .5, 'gusseisen') for a, y in ((3.4, 3), (2.5, 9.4))]; w.box(6.4, .6, 1.2, 0, 15.2, z, 'gusseisen', .08); w.beam((-3.3, 3, z), (2.4, 9.4, z), .2, .2, 'gusseisen'); w.beam((3.3, 3, z), (-2.4, 9.4, z), .2, .2, 'gusseisen')
    for x, r, m, k in ((-2.0, 1.0, 'mennige', 0), (.35, 1.25, 'bitumen', 1), (2.3, .7, 'blei', 2)):
        P = []
        for i in range(69):
            z = -34 + i; loop = max(0, 1 - ((z - 7.5) / 3.6) ** 2) if k != 1 else 0; P.append((x + 3.4 * loop * (1 if x > 0 else -1), 16.6 + r * .4 - .12 * abs(S(z * PI / 15)) * 4, z))
        rohr(w, P, r, m, 14, 11 if k else 9)
    w.lathe([(2.2, 0), (2.0, .4), (.9, .6), (0, .5)], 'schwefel', 24).matrix_world = Matrix.Translation((-2, 0, -8)); [w.tube([(-2 + R.uniform(-.8, .8), 15.7, -8 + R.uniform(-1.3, 1.3)), (-2 + R.uniform(-.7, .7), 12, -8 + R.uniform(-.8, .8)), (-2 + R.uniform(-.4, .4), R.uniform(4, 9), -8 + R.uniform(-.4, .4))], [.5, .3, .04], 'schwefel', 8) for _ in range(12)]; brocken(w, 7126, 2.2, 3.4, 2.1, (-2, .5, -8), 4, 9, stoffe=('schwefel', 'schwefel2')); haufen(w, -2, -8, 6, 6, 1.6, 'schwefel', 2)
    haut(w, lambda u, v: (3.2 + 1.1 * v, 15.9, -34 + 68 * u), 68, 1, 'gusseisen', .1); w.tube([(4.3, 17.1, -34 + i * 2) for i in range(35)], .06, 'mennige2', 5); [w.beam((4.3, 15.9, -34 + i * 2), (4.3, 17.1, -34 + i * 2), .07, .07, 'gusseisen', 0) for i in range(35)]; [w.box(.5, .4, .9, 3.0, 15.3, z, 'natrium', .05) for z in (-22, -7, 22)]; return w


def stempelpumpe():
    """Stempelpumpe, 24 m: ein Gestell wie ein Webstuhl, darin geht ein dicker Kolben. Zwei Trommeln halten dagegen."""
    w = Work(7127); w.box(15, 10, 17, 0, -4.7, 0, 'beton', .25, top=.95)
    for q in (-1, 1):
        for p in (-1, 1): w.beam((p * 5.6, 0, q * 6.4), (p * 3.4, 20.6, q * 5.2), 1.0, 1.2, 'mennige', .1)
        w.beam((-3.6, 20.4, q * 5.2), (3.6, 20.4, q * 5.2), 1.0, 1.0, 'mennige2', .08); w.beam((-5.2, 6, q * 6.05), (5.2, 6, q * 6.05), .6, .6, 'gusseisen'); w.beam((-5.2, 6, q * 6.05), (4, 17, q * 5.4), .34, .34, 'gusseisen'); w.beam((5.2, 6, q * 6.05), (-4, 17, q * 5.4), .34, .34, 'gusseisen')
        put(w, w.lathe([(0, -1.5), (2.9, -1.5), (3.1, -1.2), (3.1, 1.2), (2.9, 1.5), (0, 1.5)], 'bitumen', 34), (0, 12.4, q * 8.4), hin(X)); w.beam((0, 21.4, q * 8.4), (0, 15, q * 8.4), .22, .22, 'gusseisen'); put(w, w.lathe([(0, -.4), (1.5, -.4), (1.35, 0), (1.5, .4), (0, .4)], 'gusseisen', 28), (0, 21.6, q * 7.2), hin(X))
    w.beam((0, 21.6, -9), (0, 21.6, 9), .7, .7, 'gusseisen'); w.box(8.4, 1.4, 11.6, 0, 20.9, 0, 'mennige2', .12); kessel(w, [(3.6, 0), (3.6, 1), (3.1, 1.2), (3.1, 7.6), (3.5, 7.8), (3.5, 8.6), (2.2, 8.8)], 'mennige', 28); w.lathe([(2.05, 7), (2.05, 18), (2.5, 18.2), (2.5, 19), (0, 19)], 'blei', 30); w.tube([(0, 19, 0), (0, 21, 0)], .5, 'blei', 12); [flansch(w, (0, y, 0), 3.15, Y, 'blei', 32, .22) for y in (1.4, 7.4)]
    rohr(w, [(3, 1.6, 0), (7, 1.6, 0), (8.6, 1.2, 1.4), (9.2, .2, 6), (9.6, -2, 12)], .7, 'bitumen', 12, 2); handrad(w, (7, 3.2, 0), Y, 1.0); [w.box(.4, .5, 1, 5.2, 7, z, 'natrium', .05) for z in (-4.6, 4.6)]; haufen(w, 4, -8, 6, 4, 1.1, 'schwefel2', 4); return w


# ---------------------------------------------------------------- Methan-Derby: die Gasstecher
def blase(w, p, r, h, d=(0, 1, 0), mat='haut', felder=12, reifen=2, netz=True, seed=1):
    """Gasblase aus vernaehten Haeuten: prall, zwischen den Naehten gewoelbt, von Reifen und Netz gehalten."""
    p = V(p); m = hin(d); N = 22; prof = [(max(.02, S(PI * i / N)) ** .82 * r, -h / 2 + h * i / N) for i in range(N + 1)]; put(w, w.lathe(prof, mat, felder * 8, mod=lambda a, i: 1 - .075 * abs(C(felder * a / 2)) ** 5 + .012 * n3(C(a) * 3 + seed, S(a) * 3, i * .4), mats=['haut2' if i in (0, 1, N - 2, N - 1) else mat for i in range(N)]), p, m); q3 = m.to_3x3()
    for k in range(reifen): i = round(N * (k + 1) / (reifen + 1)); rr, y = prof[i]; w.tube([p + q3 @ V((C(a) * rr * 1.02, y, S(a) * rr * 1.02)) for a in (j / 40 * 2 * PI for j in range(41))], .11, 'reifen', 6)
    if netz: [w.tube([p + q3 @ V((C(a + g * .5 * i / N) * prof[i][0] * 1.012, prof[i][1], S(a + g * .5 * i / N) * prof[i][0] * 1.012)) for i in range(1, N)], .035, 'netz', 4) for a in (j / felder * 2 * PI for j in range(felder)) for g in (-1, 1)]


def glocke(w, x, z, r, h, seed, tuer=True, licht=3, schlot=True):
    """Lehmglocke: in Ringen aufgezogen, unten dick, oben ein Rauchloch. Tuer als kurzer Gang nach +x."""
    R = random.Random(seed); N = 26; prof = [(r * (1.16 if i == 0 else 1) * (1 - (i / N) ** 2.6) ** .5 + .5 * (i == N), h * i / N) for i in range(N)] + [(r * .12, h * .985)]; prof = [(r * 1.2, -5), (r * 1.18, -.1)] + prof
    def m(a, i): return 1 + .014 * (1 if i % 2 else -1) + .03 * n3(C(a) * 1.4 + seed, S(a) * 1.4, i * .1) + .01 * n3(C(a) * 6, S(a) * 6, i * .8 + seed)
    ob = w.lathe(prof, 'tonerde', 72, mod=m); farbe(ob, lambda c, n: 'salz2' if c.y < .7 + .5 * n3(c.x * .6, c.z * .6, seed) else 'tonerde2' if n3(c.x * .06, c.y * 1.15, c.z * .06 + seed) > .2 else 'tonerde', .35); ob.matrix_world = w.m[-1] @ Matrix.Translation((x, 0, z))
    if tuer:
        bo = [(C(a) * 1.3, 1.5 + S(a) * 1.5) for a in (k / 14 * PI for k in range(15))] + [(-1.3, -.6), (1.3, -.6)]; w.loft([[(x + q, y * k, z + b * k) for b, y in bo] for q, k in ((r * .72, 1.18), (r * 1.18, 1.2), (r * 1.24, 1.12))], 'tonhell', 0, .06); w.loft([[(x + q, y * .82, z + b * .82) for b, y in bo] for q in (r * 1.1, r * 1.255)], 'dunkel', 0, 0); haut(w, lambda u, v: (x + r * 1.28 + .12 * S(v * 9), 2.6 - 2.5 * u, z - 1.0 + 1.1 * v), 8, 10, 'haut2', .04)
    for k in range(licht): a = (-1.0, 1.05, 2.2, -2.3)[k]; y = h * (.42 + .1 * (k % 2)); rr = r * (1 - (y / h) ** 2.6) ** .5; d = V((C(a), .22, S(a))).normalized(); put(w, w.lathe([(0, 0), (.42, 0), (.42, .1)], 'gaslicht', 16), (x + C(a) * rr * .985, y, z + S(a) * rr * .985), hin(d)); put(w, w.lathe([(.42, -.2), (.72, -.2), (.7, .22), (.42, .26)], 'tonhell', 18), (x + C(a) * rr * .985, y, z + S(a) * rr * .985), hin(d))
    if schlot: w.tube([(x, h * .93, z), (x + .1, h * 1.12, z), (x - .1, h * 1.26, z)], [r * .16, r * .13, r * .15], 'tonerde2', 14)


def blasentor():
    """Blasentor: zwei Tuerme aus gestapelten Lehmglocken, dazwischen haengen fuenf Gasblasen an einem Bogen aus Reifen."""
    w = Work(7201)
    for s in (-1, 1):
        for k, (r, h, y, o) in enumerate(((7.4, 12, -1, 0), (5.6, 10.5, 9, .8), (4.2, 10, 17.6, 0))): w.at(s * 44, y, o * 2 - 1, 0, 0 if s < 0 else PI, 0); glocke(w, 0, 0, r, h, 721 + k * 3 + s, k == 0, 3, False); w.pop()
        w.tube([(s * 44, 25, -1), (s * 43.6, 32, -1), (s * 41, 39, -1)], [1.0, .8, .6], 'reifen', 14); [w.rope((s * 42, 36.5, -1), (s * (44 + 6 * C(a)), 9, -1 + 6 * S(a)), .5, .07, 'netz', 7) for a in (.5, 2.2, 4, 5.4)]; haufen(w, s * 42, 8, 7, 6, 1.7, 'salz', s + 3); haufen(w, s * 46, -9, 7, 6, 1.4, 'tonerde2', s + 6); brocken(w, 722 + s, 5, 3.4, 5, (s * 48, -1.6, 7), 5, stoffe=('tonerde2', 'tonerde'), deckel='salz2')
    B = [V((-41 + 82 * i / 40, 39 + 9 * S(PI * i / 40), -1)) for i in range(41)]; [w.tube([p + V((0, dy, dz)) for p in B], .3, 'reifen', 9) for dy, dz in ((0, -1.1), (0, 1.1), (1.5, 0))]
    for i in range(1, 40, 2): p = B[i]; w.beam(p + V((0, 0, -1.1)), p + V((0, 0, 1.1)), .16, .16, 'reifen', 0); w.beam(p + V((0, 0, -1.1)), p + V((0, 1.5, 0)), .13, .13, 'reifen', 0); w.beam(p + V((0, 0, 1.1)), p + V((0, 1.5, 0)), .13, .13, 'reifen', 0)
    for i, r, k in ((6, 2.7, 0), (13, 3.5, 1), (20, 4.3, 2), (27, 3.4, 3), (34, 2.6, 4)): p = B[i]; blase(w, p + V((0, 1.9 + r * 1.05, 0)), r, r * 2.3, (0, 1, 0), 'haut' if k % 2 else 'haut2', 10, 2, True, k); [w.rope(p + V((0, .1, q * 1.1)), p + V((0, 2.6 + r, q * r)), .1, .05, 'netz', 5) for q in (-1, 1)]
    [w.lathe([(0, 0), (.4, .1), (.5, .6), (.3, 1), (0, 1.1)], 'gaslicht', 12).__setattr__('matrix_world', Matrix.Translation((x, 39 + 9 * S(PI * (x + 41) / 82) - 1.9, -1))) for x in (-28, -14, 0, 14, 28)]; return w


def blasenturm():
    """Blasenturm, 47 m: ein dreibeiniger Mast, an dem drei Gasblasen uebereinander in ihren Reifen stehen. Auf den Ringen wohnt die Wache."""
    w = Work(7203); R = w.r
    for a in (.3, .3 + 2 * PI / 3, .3 + 4 * PI / 3): P = bogen((C(a) * 9, -10, S(a) * 9), (C(a) * 7.6, 8, S(a) * 7.6), (C(a) * 8.6, 26, S(a) * 8.6), (C(a) * 1.0, 45, S(a) * 1.0), 22); w.tube(P, [.75 - .4 * i / 22 for i in range(23)], 'reifen', 11); [w.tube([P[i] + (P[i + 1] - P[i]) * .02, P[i] + (P[i + 1] - P[i]) * .16], [.95 - .4 * i / 22] * 2, 'netz', 10) for i in range(3, 20, 4)]; w.lathe([(1.9, -9), (1.8, .2), (1.2, .8), (0, .8)], 'tonerde', 22).matrix_world = Matrix.Translation((C(a) * 8.6, 0, S(a) * 8.6))
    for y, r, h, m, k in ((12, 6.3, 13, 'haut', 1), (24.6, 5.6, 11.5, 'haut2', 2), (35.6, 4.2, 9.4, 'haut', 3)): blase(w, (0, y, 0), r, h, Y, m, 14, 3, True, k)
    for y, r in ((4.6, 8.2), (18.4, 7.8), (30.2, 6.6)): w.lathe([(r - 1.9, y), (r, y), (r, y + .26), (r - 1.9, y + .26)], 'reifen', 44); w.tube([(C(a) * (r - .1), y + 1.4, S(a) * (r - .1)) for a in (k / 40 * 2 * PI for k in range(41))], .05, 'netz', 4); [w.beam((C(a) * (r - .1), y, S(a) * (r - .1)), (C(a) * (r - .1), y + 1.4, S(a) * (r - .1)), .08, .08, 'reifen', 0) for a in (k / 18 * 2 * PI for k in range(18))]
    for y, a in ((4.8, -.4), (18.6, 2.1), (30.4, .9)): r = 7.2 if y < 30 else 5.7; w.at(C(a) * r, y, S(a) * r, 0, -a, 0); glocke(w, 0, 0, 1.7, 3.0, 731 + int(y), False, 2, True); w.pop()
    w.tube([(0, 44, 0), (0, 51, 0)], [.3, .12], 'reifen', 8); haut(w, lambda u, v: (5.4 * u + .1, 50 - .9 * u + (.75 - .4 * u) * C(v * 2 * PI) + .15 * S(u * 7), (.75 - .4 * u) * S(v * 2 * PI) + .4 * S(u * 4)), 18, 12, 'haut2', .03); [w.beam((8.3 + q * .02, -1, 2.2 + q * .4), (7.4, 30, 1.8 + q * .4), .1, .1, 'reifen', 0) for q in (-1, 1)]; [w.beam((8.3 - .9 * i / 60, -1 + i * .5, 2.2 - .4 * i / 60 - .4), (8.3 - .9 * i / 60, -1 + i * .5, 2.2 - .4 * i / 60 + .4), .06, .06, 'reifen', 0) for i in range(62)]
    haufen(w, 6, -7, 7, 6, 1.6, 'salz', 2); haufen(w, -6, 6, 8, 7, 1.9, 'tonerde2', 5); brocken(w, 7203, 5, 3, 6, (-7, -1.5, -6), 5, stoffe=('tonerde2', 'tonerde'), deckel='salz2'); return w


def glockenhaus():
    """Glockenhaus: eine grosse und zwei kleine Lehmglocken um einen Hof, dazwischen Leinen, Kruege, ein kleiner Gasvorrat."""
    w = Work(7205); R = w.r; glocke(w, -1.5, -1, 6.4, 9.6, 741); glocke(w, 1.2, 8.4, 3.7, 5.6, 742, True, 2); glocke(w, -3.4, -10, 3.2, 4.8, 743, False, 2); blase(w, (-6, 12.6, 3.6), 2.5, 5.2, (.1, 1, .1), 'haut2', 10, 2, True, 4); [w.rope((-6 + C(a) * 2.2, 11.6, 3.6 + S(a) * 2.2), (-6 + C(a) * 3.4, .2, 3.6 + S(a) * 3.4), .2, .05, 'netz', 6) for a in (0, 1.6, 3.1, 4.7)]
    w.rope((4.4, 5.2, -3), (2.2, 5.0, 7.6), .8, .035, 'netz', 10); [haut(w, lambda u, v, z=z: (4.0 - (z + 3) * .17 + .12 * S(v * 8 + z), 4.5 - 1.5 * v, z + 1.0 * u), 6, 8, m, .03) for z, m in ((-1.2, 'haut'), (.6, 'haut2'), (2.6, 'mennige2'))]; [w.lathe([(0, 0), (.4, .05), (.62, .5), (.5, 1.0), (.26, 1.25), (.32, 1.4), (.2, 1.4)], R.choice(('tonerde2', 'tonhell')), 18).__setattr__('matrix_world', Matrix.Translation((x, -.05, z)) @ Matrix.Scale(k, 4)) for x, z, k in ((6.3, 2.4, 1), (7.2, 3.3, .8), (6.4, 4.2, 1.15), (6.8, -5.6, .9))]
    haufen(w, 3, -8, 6, 5, .8, 'salz', 4); haufen(w, 5.5, 3, 5, 6, .35, 'tonerde2', 6); return w


def gasnest():
    """Gasnest: eine Huette auf Stelzen, die eine grosse Blase halb traegt. Leinen halten sie am Boden."""
    w = Work(7207); w.at(0, 0, 0)
    for x in (-3.4, 3.4):
        for z in (-3.6, 3.6): w.tube([(x * 1.3, -8, z * 1.3), (x * 1.08, 2, z * 1.1), (x, 5.2, z)], [.34, .28, .24], 'reifen', 9); w.lathe([(.9, -3), (.85, .15), (.4, .4), (0, .4)], 'tonerde', 16).matrix_world = Matrix.Translation((x * 1.22, 0, z * 1.24))
    [w.beam(a, b, .2, .2, 'reifen') for a, b in (((-3.9, 1.6, -4), (3.4, 4.8, -3.6)), ((3.9, 1.6, 4), (-3.4, 4.8, 3.6)), ((3.9, 1.6, -4), (3.4, 4.8, 3.6)))]; w.box(9.4, .4, 10, 0, 5.2, 0, 'reifen', .08); w.loft([[(a, 5.4 + h, b) for a, b in ngon(3.3 * q, 3.7 * q, 28, 3.2)] for h, q in ((0, 1), (1.2, 1.05), (2.9, 1.0), (3.8, .82), (4.2, .5))], 'tonhell', 0, .06); w.box(.3, 2.2, 1.3, 3.36, 6.6, -1, 'dunkel', .04); w.box(.2, .9, 1.2, 3.42, 7, 1.4, 'gaslicht', .03); w.box(.26, 1.1, .1, 3.46, 7, 1.4, 'reifen', .02)
    blase(w, (0, 16.2, 0), 5.8, 11.4, Y, 'haut', 14, 3, True, 7); [w.rope((C(a) * 5.5, 14, S(a) * 5.5), (C(a) * 3.6, 5.5, S(a) * 4.0), .1, .06, 'netz', 6) for a in (k / 8 * 2 * PI for k in range(8))]; [w.rope((C(a) * 5.6, 15, S(a) * 5.6), (C(a) * 11, -.4, S(a) * 11), .8, .06, 'netz', 9) for a in (.7, 2.5, 3.9, 5.5)]; [w.beam((C(a) * 11, -2, S(a) * 11), (C(a) * 11.3, .9, S(a) * 11.3), .22, .22, 'reifen') for a in (.7, 2.5, 3.9, 5.5)]
    [w.beam((4.6, 5.2 - i * .55, 2.6), (5.0 + i * .28, 5.2 - i * .55, 2.6 + 0), .1, .9, 'reifen', .02) for i in range(11)]; w.tube([(0, 10.6, 0), (0, 9.4, 0)], .5, 'reifen', 10); haufen(w, 1, 1, 7, 7, .5, 'salz', 3); w.pop(); return w


def schlammwand():
    """Schlammwand, 84 m: Schlamm ist in breiten Zungen ueber weiche Baenke gelaufen und in Wuelsten erstarrt, dazwischen hat der Regen die Baenke freigelegt. Oben Kruste, am Fuss Salz.
    (2MX, 01.01.2027: vorher waren die Lippen der Wuelste schmaler als das Netz, aus jeder wurde eine Treppe aus Kaesten)"""
    w = Work(7209); lauf = lambda z, y: z + 4.2 * n3(y * .06, z * .03, 2) + 1.2 * n3(y * .2, z * .13, 12); zunge = lambda z, y: .5 + .5 * S(lauf(z, y) * .4 + 2.6 * n3(lauf(z, y) * .045, 3, 1)); weich = lambda b, q: (bank(b - .09, q) + bank(b - .03, q) + bank(b + .03, q) + bank(b + .09, q)) / 4
    def form(z, y, top):
        t = max(0, min(1, y / max(1, top))); g = zunge(z, y); l = lauf(z, y); x = 6.4 * (1 - t) ** 1.2 - 3.0 + 2.7 * g ** 1.4 * (1 - .45 * t)
        for k, (yy, r) in enumerate(((.8, 1.9), (.53, 2.5), (.25, 2.9))): d = (t - yy - .1 * n3(z * .06, k * 5, 2) - .07 * g) / .19; x += r * (.35 + .75 * g) * (.6 + .8 * max(0, n3(z * .1 + k * 9, k, 6) + .3)) * math.exp(-max(0, d) ** 2 * 3.6) / (1 + math.exp(-(d + .95) * 3.1))
        lage = y + 1.6 * n3(z * .04, y * .03, 5) + .04 * z; x += (1.15 * weich(lage / 3.1, 3) + .5 * weich(lage / 1.3, 8)) * (1 - .8 * g)
        x += .6 * (1 - abs(S(l * 1.25 + 2.6 * n3(z * .12, y * .05, 3)))) ** 1.5 * (.35 + .65 * g) * (1 - .35 * t) + .5 * n3(z * .45, y * .55, 7) + .24 * n3(z * 1.3, y * 1.5, 6); f = max(0, 7.5 - y - 3 * g) / 7.5; return x + (4.0 * f ** 1.3 + .4 * f * n3(z * 1.1, y * 1.4, 14)) * (1 if y > 0 else 1 + .05 * -y)
    # (grosse Zonen: entschied jede Flaeche fuer sich, las man das Netz als Ziegelmauer)
    def stoff(c, n): k = n3(c.x * .07, c.y * .1, c.z * .07) + .3 * n3(c.x * .26, c.y * .3, c.z * .26); g = zunge(c.z, c.y); return 'salz' if c.y < 2.4 + 3.4 * k else 'salz2' if c.y < 4.4 + 4.2 * k else 'salz2' if n.y > .86 and c.y > 13 else 'schlamm' if g > .84 and k < .06 and c.y < 13 else 'tonhell' if k < -.3 else 'tonerde2' if k > .17 else 'tonerde'
    wand(w, 42, 21, 16, form, stoff, 236, 72, enden=2.7, kamm=lambda z: 1 - .22 * max(0, .6 - zunge(z, 20)) + .09 * n3(z * .5, 2, 2)); [brocken(w, 7210 + i, *(R(1, 2.7) for _ in range(3)), (R(8, 13), R(-.3, .5), R(-34, 34)), 4, 9, (.1, 1, .1), .4, ('tonerde', 'tonerde2'), 'salz2', .5, .6) for R in (w.r.uniform,) for i in range(8)]; return w


def schlammkegel():
    """Schlammkegel, 13 m: Gas drueckt nassen Schlamm nach oben, er laeuft in Zungen ab. Im Krater steht er noch."""
    w = Work(7211); N = 56; prof = [(16 * (1 - i / N) ** 1.25 + 2.3, -6 + 18.4 * i / N) for i in range(N + 1)] + [(1.9, 12.8), (1.5, 12.2), (1.4, 11.6)]
    def m(a, i): t = min(1, i / N); return 1 + (1 - t) * (.2 * max(0, n3(C(a) * 2.1, S(a) * 2.1, i * .05)) + .09 * abs(S(a * 7 + 2.5 * n3(C(a) * 2, S(a) * 2, i * .08)))) + .02 * S(i * 1.9 + 6 * n3(C(a) * 1.5, S(a) * 1.5)) * (t < .97) + .03 * n3(C(a) * 6, S(a) * 6, i * .3)
    farbe(w.lathe(prof, 'tonerde', 220, mod=m), lambda c, n: 'schlamm' if n3(C(math.atan2(c.z, c.x)) * 2.6, S(math.atan2(c.z, c.x)) * 2.6, 5) > .16 + .02 * max(0, 9 - c.y) or c.y > 11.4 else 'salz2' if c.y < .8 + n3(c.x * .4, 0, c.z * .4) else 'tonerde2' if n3(c.x * .1, c.y * .22, c.z * .1 + 4) > .24 else 'tonerde', .3)  # (2MX: grosse Zonen, kleinere Maschen, vorher ein Flickenteppich)
    w.lathe([(0, 12.0), (.6, 12.1), (1.7, 11.9)], 'schlamm', 30); w.lathe([(0, 12.5), (.4, 12.4), (.62, 12.05)], 'schlamm', 18).matrix_world = Matrix.Translation((.3, 0, -.4)); [brocken(w, 7212 + i, 1.5, 1.1, 1.6, (C(a) * 14, -.2, S(a) * 14), 4, 7, (.1, 1, 0), .4, ('tonerde2', 'tonerde'), 'salz2', .5, .6) for i, a in enumerate((.2, 2.3, 3.7, 5.3))]; return w


def gipskamm():
    """Gipskamm, 14 m: grosse Blaetter aus Gips, wie ein Faecher aus dem Boden gewachsen, honigfarben und halb durchsichtig."""
    w = Work(7213); R = w.r; brocken(w, 7213, 6.5, 3, 7, (-1, -1.2, 0), 5, 10, stoffe=('tonerde2', 'tonerde'), deckel='salz2')
    for i in range(17): t = i / 16 * 2 - 1; L = R.uniform(6, 14) * (1 - .45 * t * t); b = R.uniform(1.0, 2.3); w.slab([(-b, -3), (b * .8, -3), (b * 1.05, L * .55), (b * .35, L), (-b * .7, L * .8)], R.uniform(.28, .6), 'gips' if i % 4 else 'salz', .09, Matrix.Translation((R.uniform(-2.4, 2.2), 0, t * 5)) @ Euler((t * .85 + R.uniform(-.1, .1), R.uniform(-.7, .7), R.uniform(-.24, .24))).to_matrix().to_4x4())
    for _ in range(16): a = R.uniform(0, 6.28); r = R.uniform(4.4, 7); L = R.uniform(1.4, 3.6); w.slab([(-.4, -1), (.4, -1), (.45, L * .6), (0, L), (-.35, L * .75)], .2, 'gips', .05, Matrix.Translation((C(a) * r * .8, 0, S(a) * r)) @ Euler((S(a) * .8, R.uniform(0, 3), -C(a) * .8)).to_matrix().to_4x4())
    haufen(w, 1, 0, 7, 8, .7, 'salz', 5); return w


def krustenplatten():
    """Salzkruste am Rand: Vielecke, vom Druck darunter zu kleinen Zelten aufgestellt."""
    w = Work(7215); R = w.r
    for i in range(9): a = i / 9 * 2 * PI + R.uniform(-.2, .2); r = R.uniform(.8, 2.5); k = R.randint(5, 6); s = R.uniform(.9, 1.5); poly = [(C(q / k * 2 * PI) * s * R.uniform(.85, 1.1), S(q / k * 2 * PI) * s * R.uniform(.85, 1.1)) for q in range(k)]; w.slab(poly, R.uniform(.14, .26), R.choice(('salz', 'salz2', 'salz')), .05, Matrix.Translation((C(a) * r, R.uniform(.25, .75), S(a) * r)) @ Euler((0, -a, 0)).to_matrix().to_4x4() @ Euler((PI / 2, 0, 0)).to_matrix().to_4x4() @ Euler((0, R.uniform(.35, 1.0) * (1 if i % 3 else -1), 0)).to_matrix().to_4x4())
    haufen(w, 0, 0, 3.4, 3.8, .55, 'salz2', 2, 18, 1.5); brocken(w, 7215, 1.3, .9, 1.4, (-1.2, .1, 1.6), 4, 8, (.1, 1, 0), .4, ('tonerde', 'tonerde2'), 'salz2', .5, .6); return w


def septarie():
    """Knollen aus Ton, von Adern durchzogen und vom Wind freigelegt."""
    w = Work(7217); R = w.r
    for i, (x, y, z, r) in enumerate(((-.6, .8, -1.2, 2.0), (.9, .5, 1.5, 1.45), (-1.6, .3, 2.2, 1.0), (1.8, .2, -1.4, .8), (.6, .1, 3.2, .6))):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=5 if r > 1 else 4, radius=1); o = V((i * 7.1, 3, i * 2.7)); ader = {}
        for v in bm.verts: p = v.co.normalized(); d = noise.voronoi(p * 1.9 + o)[0]; e = d[1] - d[0]; v.co = V((p.x, p.y * .82, p.z)) * r * (1 + .05 * n3(p.x * 2 + i, p.y * 2, p.z * 2) - .05 * max(0, 1 - e * 9)) + V((x, y, z))
        ob = w.add(bm, 'tonerde', 0); farbe(ob, lambda c, n, o=o, x=x, y=y, z=z: (lambda d: 'salz' if d[1] - d[0] < .075 else 'tonerde2' if n3(c.x, c.y, c.z) > .1 else 'tonerde')(noise.voronoi(V((c.x - x, (c.y - y) / .82, c.z - z)).normalized() * 1.9 + o)[0]), .06)
    haufen(w, 0, .4, 3.4, 4.2, .6, 'salz2', 6, 18, 1.6); return w


def gaslaterne():
    """Gaslaterne, 4,4 m: eine kleine leuchtende Blase an einem krummen Stab."""
    w = Work(7219); w.lathe([(.8, -1.2), (.76, .2), (.4, .5), (0, .5)], 'tonerde', 16); w.tube(bogen((0, .2, 0), (-.3, 2.8, .1), (.1, 5.2, 0), (1.3, 4.7, 0), 14), [.13 - .005 * i for i in range(15)], 'reifen', 8); w.lathe([(.02, 3.1), (.3, 3.3), (.44, 3.7), (.34, 4.1), (.1, 4.4), (.02, 4.45)], 'gaslicht', 20, mod=lambda a, i: 1 - .06 * abs(C(4 * a)) ** 4).matrix_world = Matrix.Translation((1.3, 0, 0)); [w.tube([(1.3 + C(a) * .47, 3.7, S(a) * .47) for a in (k / 18 * 2 * PI for k in range(19))], .025, 'reifen', 4), w.tube([(1.3, 4.7, 0), (1.3, 4.4, 0)], .04, 'netz', 4)]; haufen(w, 0, 0, 1.2, 1.2, .3, 'salz2', 1, 10, 1); return w


def weiser_methane():
    """Abzweigweiser, 12 m: ein gespanntes Segel aus Haut in Pfeilform zwischen zwei Masten, davor drei leuchtende Winkel. Zeigt nach +x."""
    w = Work(7221); [w.tube([(x, -9, -.6), (x + .3, 3, -.7), (x, h, -.5)], [.4, .34, .2], 'reifen', 10) for x, h in ((-5.4, 11.6), (2.2, 10.2))]; P = [(-7.6, 9.4), (1.6, 9.8), (7.8, 6.2), (1.6, 2.6), (-7.6, 3.0), (-5.2, 6.2)]; w.slab(P, .14, 'haut', .04, Matrix.Translation((0, 0, -.2))); [w.tube([(*a, -.2), (*b, -.2)], .16, 'reifen', 8) for a, b in zip(P, P[1:] + P[:1])]; [w.beam((x, 3, -.32), (x + .5, 9.5, -.32), .14, .14, 'reifen') for x in (-3.4, -.6, 2.4)]
    [pfeil(w, x, 6.2, 1.15, 1.5, 'gaslicht', 'reifen', .16, .05) for x in (-3.0, .2, 3.4)]; [w.rope((-7.6 + 9.2 * i / 7, 9.4 + .4 * i / 7, -.2), (-5.4 if i < 4 else 2.2, 11.4 if i < 4 else 10, -.5), .1, .04, 'netz', 4) for i in range(8)]; [w.lathe([(1.5, -4), (1.4, .4), (.7, 1), (0, 1)], 'tonerde', 18).__setattr__('matrix_world', Matrix.Translation((x, 0, -.6))) for x in (-5.4, 2.2)]; return w


def hautspant():
    """Rippe der Stollen: ein Bogen aus gebuendelten Staeben, dazwischen gespannte Haeute mit Licht dahinter. Halbe Breite 28, Hoehe 26."""
    w = Work(7223); g = gewoelbe(28, 26, 84); N = len(g) - 1; [w.tube([p + n * a + Z * b for p, n in g], r, 'reifen', 9) for a, b, r in ((.2, -1.3, .42), (.2, 1.3, .42), (1.15, 0, .36))]
    for i in range(3, N - 2, 6):
        p, n = g[i]; [w.beam(p + n * .2 + Z * q * 1.3, p + n * 1.15, .16, .16, 'reifen', 0) for q in (-1, 1)]; t = (g[i + 1][0] - g[i - 1][0]).normalized(); put(w, w.box(.5, 1.5, 3.2, mat='netz', bevel=.1), p + n * .55, achse(t, n, t.cross(n)))
        if (i // 6) % 3 and i < N - 9: Q = g[i:i + 7]; haut(w, lambda u, v: Q[round(u * 6)][0] + Q[round(u * 6)][1] * (.3 + .95 * (1 - abs(v * 2 - 1)) - .28 * S(PI * u)) + Z * (v * 2 - 1) * 1.25, 6, 8, 'haut' if (i // 6) % 2 else 'haut2', .05)
        else: put(w, w.lathe([(0, 0), (.4, .1), (.52, .5), (.3, .9), (0, 1)], 'gaslicht', 14), p + n * 1.3, hin(n))
    [w.lathe([(2.4, -5), (2.3, 2), (1.6, 3), (0, 3)], 'tonerde', 24).__setattr__('matrix_world', Matrix.Translation((g[e][0].x, 0, 0))) for e in (0, N)]; return w


def kondensatfall():
    """Kondensatfall: aus einem abgerissenen Rohr ist Kondensat gelaufen und zu einer blassen Kaskade gefroren."""
    w = Work(7225); R = w.r; w.tube([(-14, 13.4, -2), (-6, 13.2, -1), (0, 12.8, 0), (1.6, 12.6, .2)], 2.3, 'mennige2', 24); flansch(w, (-6, 13.2, -1), 2.3, (1, 0, .1), 'gusseisen', 30, .3); w.lathe([(0, 0), (2.0, 0)], 'dunkel', 26).matrix_world = Matrix.Translation((1.66, 12.6, .2)) @ hin((1, 0, .1)); [w.beam((x, -9, z - 2.4), (x, 11.6, z - .6), .7, .7, 'gusseisen') for x, z in ((-10, -1), (-3, 0))]; [w.beam((x, -9, z + 2.4), (x, 11.6, z + .6), .7, .7, 'gusseisen') for x, z in ((-10, -1), (-3, 0))]
    def eis(u, v): a = (u - .5) * 2.5; r = 2.2 + 8.8 * v ** 1.7; f = .55 * abs(S(u * 31 + 3 * n3(u * 5, v * 3))) + .8 * n3(u * 6, v * 5, 2); return (1.2 + C(a) * r * .75 + f, 12.4 - 13.4 * v ** 1.15 + .35 * S(v * 19 + 4 * u) * (1 - v), S(a) * r + .2)
    haut(w, eis, 110, 40, 'kondens', .5); [w.tube([(1.6 + C(a) * r, y, S(a) * r * 1.2), (1.8 + C(a) * r, y - h * .5, S(a) * r * 1.2), (1.8 + C(a) * r, y - h, S(a) * r * 1.2)], [.3, .2, .03], 'kondens', 7) for a, r, y, h in ((R.uniform(-1.3, 1.3), R.uniform(1.4, 3.8), R.uniform(8, 11.4), R.uniform(1.5, 5)) for _ in range(26))]; [brocken(w, 7226 + i, *(R.uniform(1.2, 3) for _ in range(3)), (R.uniform(5, 12), .2, R.uniform(-11, 11)), 4, 9, (.1, 1, .2), .5, ('kondens', 'kondens'), None, .6, .4, .03) for i in range(7)]; haufen(w, 5, 0, 9, 13, 1.1, 'salz', 3); brocken(w, 7225, 6, 5, 8, (-8, -1, 0), 5, stoffe=('tonerde2', 'tonerde'), deckel='salz2'); return w


def saugglocke():
    """Saugglocke, 27 m: ein Gasspeicher, der sich wie ein Fernrohr hebt. Er steht schief im Schlamm, Rollen fuehren ihn an acht Stielen."""
    w = Work(7227); w.at(0, -3.5, 0, .07, 0, -.05); T_ = ('mennige2', 'mennige2', 'reifen')
    kessel(w, [(12.4, -9), (12.4, 7.8), (12.0, 8.2)], 'tonerde2', 44, 0, 0, ('tonerde2', 'tonerde2', 'reifen')); kessel(w, [(11.4, 6), (11.4, 15.4), (11.0, 15.8)], 'mennige2', 40, 0, 0, T_, skip=.02); kessel(w, [(10.4, 14), (10.4, 22), (9.4, 24.2), (6, 25.8), (2.4, 26.5), (0.6, 26.7)], 'blei', 38, 0, 0, ('blei', 'blei', 'mennige2')); [w.lathe([(r, y), (r + .7, y), (r + .7, y + .5), (r, y + .5)], 'gusseisen', 60) for r, y in ((12.2, 7.6), (11.2, 15.2), (10.2, 21.6))]
    for i in range(8): a = i / 8 * 2 * PI + .2; c, s = C(a), S(a); w.beam((c * 14.2, -9, s * 14.2), (c * 14.2, 25.4, s * 14.2), .8, .8, 'gusseisen', .06); [put(w, w.lathe([(0, -.3), (.65, -.3), (.65, .3), (0, .3)], 'blei', 16), (c * 13.0, y, s * 13.0), hin((-s, 0, c))) for y in (8, 15.6)]; b = a + PI / 4; [w.beam((c * 14.2, y, s * 14.2), (C(b) * 14.2, y, S(b) * 14.2), .4, .4, 'gusseisen') for y in (12, 25)]; w.beam((c * 14.2, 12, s * 14.2), (C(b) * 14.2, 25, S(b) * 14.2), .16, .16, 'gusseisen', 0); w.beam((c * 14.2, 25, s * 14.2), (C(b) * 14.2, 12, S(b) * 14.2), .16, .16, 'gusseisen', 0)
    [w.box(.5, .7, 1.4, C(a) * 14.7, 24, S(a) * 14.7, 'gaslicht', .06) for a in (.2, 1.77, 3.34, 4.9)]; w.pop(); rohr(w, bogen((10, 3, 9), (14, 4, 12), (17, 3, 13), (19, -2, 15), 10), 1.0, 'reifen', 14, 3); [haufen(w, C(a) * 13, S(a) * 13, 8, 8, R, m, i) for i, (a, R, m) in enumerate(((.3, 1.8, 'schlamm'), (1.9, 2.6, 'tonerde2'), (3.4, 3.2, 'tonerde2'), (4.9, 2.2, 'schlamm')))]; return w


# ---------------------------------------------------------------- Erzaehlorte neben den Strecken (2MT, 31.12.2026), eigene Entwuerfe, zwei je Strecke
def zunge(w, L, breit, hoch, seed, stoff, n=104, m=64):
    """Erstarrter Strom nach +x: Wuelste quer zum Fluss, ausgefranste Raender. breit(q), hoch(q) fuer q = 0 (Quelle) bis 1 (Spitze)."""
    secs = []
    for i in range(n + 1):
        q = i / n; b, h = breit(q), hoch(q); row = []
        for j in range(m + 1): u = j / m * 2 - 1; e = max(0, 1 - abs(u) ** 2.4) ** .55; row.append((L * q + 1.6 * (1 - u * u) * q + .3 * n3(q * 9, u * 4, seed), h * e * (1 + .22 * n3(u * 3, q * 7, seed + 3)) + .15 * S(34 * q - 5 * u * u + 1.6 * n3(u * 2, q * 5, seed)) * min(1, h) * e, u * b * (1 + .2 * n3(q * 7, u * 1.5, seed + 9))))
        secs.append(row + [(L * q, -2.8, b * .9), (L * q, -2.8, -b * .9)])
    return farbe(w.loft(secs, 'oelfels', 0, 0), stoff)


def schlackekipper():
    """Umgestuerzter Kippwagen, 26 m: die Pfanne ist vom Gestell gerutscht, die Schlacke lief auf das Land und erstarrte. Dahinter das aufgeworfene Gleis."""
    w = Work(7211); R = w.r; hub = lambda z: 1.5 + max(0, z - 5) ** 1.6 * .1; seit = lambda z: -7.5 + max(0, z - 4) ** 1.5 * .07; haufen(w, -7.5, 0, 6.8, 18, 1.45, 'beton', 5, 30, 2.8, 0, .4)
    for q in (-1, 1):
        P = [(seit(z) + q * 2.1, hub(z), z) for z in (-16.5 + 33 * i / 30 for i in range(31))]; [w.beam(a, b, .26, .4, 'gusseisen', .03) for a, b in zip(P, P[1:])]
    for i in range(19): z = -16 + 1.78 * i; w.box(6.2, .32, .74, seit(z) + R.uniform(-.25, .25), hub(z) - .36 - (.5 if i in (11, 14) else 0), z, 'bitumen', .05, ry=R.uniform(-.09, .09), rx=-.12 * max(0, z - 6) ** .5)
    w.at(-5.0, 3.3, -2.0, rz=-.46, ry=.14)
    for q in (-1, 1): w.beam((q * 1.9, 0, -7.4), (q * 1.9, 0, 7.4), .62, 1.1, 'mennige2', .08); w.slab([(-2.3, 0), (2.3, 0), (1.0, 4.4), (.5, 5.0), (-.5, 5.0), (-1.0, 4.4)], .5, 'mennige', .07, Matrix.Translation((0, .4, q * 6.3))); w.beam((0, .5, q * 7.4), (0, .5, q * 9.0), .5, .5, 'gusseisen'); put(w, w.lathe([(0, -.2), (.75, -.2), (.8, .1), (.5, .35), (0, .4)], 'blei', 22), (0, .5, q * 9.1), hin(Z * q))
    for z in (-7.2, -2.4, 2.4, 7.2): w.beam((-1.9, 0, z), (1.9, 0, z), .5, .84, 'mennige2', .06)
    for z in (-4.8, 4.8):
        w.tube([(-2.7, -1.2, z), (2.7, -1.2, z)], .3, 'gusseisen', 14)
        for q in (-1, 1): put(w, w.lathe([(0, -.3), (.5, -.34), (.62, -.12), (1.05, -.1), (1.22, -.24), (1.3, -.24), (1.3, .1), (1.52, .12), (1.52, .3), (0, .3)], 'blei', 36), (q * 2.1, -1.2, z), hin(X * -q)); w.box(.5, .9, 1.5, q * 1.9, -.9, z, 'gusseisen', .08)
    w.pop(); d = V((.88, -.4, .12)).normalized(); m = hin(d); m3 = m.to_3x3(); p0 = V((-1.4, 6.0, -1.6)); beule = lambda a, i: 1 + .02 * n3(C(a) * 2, S(a) * 2, i * .4) - .07 * max(0, C(a - 2.2)) ** 8
    put(w, w.lathe([(0, -.3), (1.6, -.25), (3.0, .3), (4.1, 1.6), (4.7, 3.6), (4.95, 6.2), (5.35, 6.4), (5.4, 7.0), (4.6, 7.05), (4.4, 6.0), (4.1, 3.8), (3.4, 2.0), (0, 1.2)], 'bitumen', 72, mod=beule, mats=['bitumen'] * 7 + ['oelfels2'] * 5), p0, m)
    for y, r in ((2.0, 4.4), (4.2, 4.92)): put(w, w.lathe([(r - .2, y - .3), (r + .22, y - .3), (r + .22, y + .3), (r - .2, y + .3), (r - .2, y - .3)], 'mennige', 60), p0, m)
    for k in range(14): a = k / 14 * 2 * PI; w.beam(p0 + m3 @ V((C(a) * 3.5, .7, S(a) * 3.5)), p0 + m3 @ V((C(a) * 5.05, 6.3, S(a) * 5.05)), .22, .3, 'mennige2', .03)
    for q in (-1, 1): put(w, w.lathe([(0, 0), (1.15, 0), (1.15, .5), (.7, .6), (.7, 1.7), (0, 1.7)], 'gusseisen', 26), p0 + m3 @ V((0, 4.2, q * 4.9)), m @ hin(Z * q))
    w.at(2.6, 0, -1.4); zunge(w, 14.5, lambda q: 3.6 + 4.6 * S(PI * min(1, q * .8)) * (1 - .45 * q), lambda q: 2.5 * (1 - q) ** 1.1 + .5 * (1 - q ** 6), 4, lambda c, n: 'oelfels2' if n3(c.x * .3, c.y * .3, c.z * .3) + .5 * n3(c.x * 1.3, c.y, c.z * 1.3) > .2 else 'oelfels'); haufen(w, 1.2, -3.4, 1.9, 1.5, 1.6, 'schwefel', 6, 22, 1.2, .1, .8); haufen(w, 6.4, 5.4, 2.4, 1.5, .7, 'schwefel2', 9, 22, 1.4, .1, .9); w.pop()
    [brocken(w, 40 + k, R.uniform(.5, 1.2), R.uniform(.4, .8), R.uniform(.5, 1.2), (R.uniform(6, 17), .2, R.uniform(-9, 7)), 3, 9) for k in range(7)]; haufen(w, 3, 9, 5, 4.5, 1.2, 'schwefel2', 8); w.tube(bogen((-6, 3.6, 5), (-3, 1.5, 9), (2, 0, 9), (6, .3, 12), 14), .16, 'bitumen', 8); return w


def siedepfannen():
    """Aufgegebene Pfannenreihe, 30 m: fuenf Siedepfannen in Stufen, uebergelaufen und versalzt, darueber ein halb eingestuerztes Dach, am Ende der gebrochene Schlot."""
    w = Work(7223); R = w.r
    def rund(b, t, r=.9, n=6): return [(cx + C(a0 + k / n * PI / 2) * r, cz + S(a0 + k / n * PI / 2) * r) for cx, cz, a0 in ((b - r, t - r, 0), (-b + r, t - r, PI / 2), (-b + r, -t + r, PI), (b - r, -t + r, 1.5 * PI)) for k in range(n + 1)]
    ecke = rund(3.9, 2.45)
    for i in range(5):
        z = -11.4 + 5.7 * i; y = 1.9 + .6 * (4 - i); w.at(.5 * S(i * 2.1), y, z, rz=(.02, -.03, .05, -.02, .16)[i], rx=(0, .02, 0, -.03, .1)[i]); w.loft([[(px * k, h, pz * k) for px, pz in ecke] for k, h in ((.86, -.8), (.95, -.62), (1, .3), (1.05, .38), (1.05, .54), (.96, .54), (.94, .16))], 'gusseisen' if i % 2 else 'blei', 0, .03); haufen(w, 0, 0, 3.6, 2.25, .5 + .3 * (i % 3), 'sinter', i + 3, 26, .4, .2, .8)
        for px in (-2.6, 0, 2.6):
            for q in (-1, 1): w.box(.85, y + 4, .8, px, -y / 2 - 2.7, q * 1.6, 'beton', .1, ry=R.uniform(-.05, .05))
        w.box(.2, 1.1, 1.3, 3.2, -1.5, 0, 'dunkel', .05); w.box(.34, .3, 2.0, 3.25, -.86, 0, 'gusseisen', .05); [w.tube([(3.95, .5, q), (4.1, .1, q), (4.12, -.5 - R.random(), q + .1)], [.16, .13, .03], 'sinter', 7) for q in (R.uniform(-2, 2) for _ in range(9))]; w.pop(); haufen(w, 5.6 + .4 * i, z, 3.0, 2.9, .9 + .35 * (i % 2), 'sinter2' if i % 2 else 'sinter', i * 3 + 1, 22, 2.4, .1, .7)
    for i in range(7): # Dachbinder: vorn stehen sie, hinten sind sie eingeknickt
        z = -14.6 + 4.9 * i; k = (0, .04, -.03, .1, .34, .62, 0)[i]; h = 7.6 - 3.4 * max(0, k - .2); top = (k * 6, h + 2.6 - 4 * max(0, k - .2), z + k * 3)
        for q in (-1, 1): a, b = (q * 5.5, -3, z), (q * 5.5 + k * 5, h, z + k * 2); w.beam(a, b, .32, .4, 'mennige2', .04); w.beam(b, top, .26, .36, 'mennige2', .04); w.box(.9, .5, .9, q * 5.5, .1, z, 'beton', .08)
        w.beam((-5.5 + k * 5, h, z + k * 2), (5.5 + k * 5, h, z + k * 2), .16, .22, 'gusseisen', .02)
        if i < 3: [w.beam((x, y, z), (x, y, z + 4.9), .16, .2, 'gusseisen', .02) for x, y in ((-5.4, 7.7), (-2.7, 9.0), (0, 10.3), (2.7, 9.0), (5.4, 7.7))]
    for x0, x1, z0, z1, n in ((-5.6, -.2, -14.4, -9.9, 5), (.2, 5.6, -14.4, -10.6, 4), (-5.6, -.2, -9.5, -5.2, 4)):
        for k in range(n): t = k / n; u = 1 / n; w.box(5.9, .07, (z1 - z0) * u * .94, (x0 + x1) / 2, 9.2 + R.uniform(-.04, .06), z0 + (z1 - z0) * (t + u / 2), 'mennige' if R.random() < .7 else 'mennige2', .02, rz=(.45 if x0 < -1 else -.45) + R.uniform(-.02, .02))
    [w.box(4.6, .07, 1.2, R.uniform(-3, 6), .7 + .5 * R.random(), R.uniform(4, 13), 'mennige2', .02, rx=R.uniform(-.3, .3), ry=R.uniform(-1, 1), rz=R.uniform(-.4, .4)) for _ in range(6)]
    for k in range(6): z = -13 + 4.4 * k; schief = R.uniform(-.05, .05) if k < 4 else -.3; w.box(1.4, .12, 4.2, 6.2, 2.9 - .32 * k, z, 'gusseisen', .03, rx=schief); w.beam((6.2, -3, z), (6.2, 2.8 - .32 * k, z), .2, .2, 'gusseisen', .02); w.tube([(6.85, 4.0 - .32 * k, z - 2), (6.9, 4.02 - .32 * k, z), (6.85, 4.0 - .32 * k + schief * 3, z + 2)], .05, 'mennige', 6); w.beam((6.85, 2.9 - .32 * k, z), (6.88, 4.0 - .32 * k, z), .07, .07, 'mennige', 0)
    w.lathe([(2.4, -6), (2.2, 0), (1.95, 4), (1.7, 8.4), (1.75, 9.3), (1.0, 9.0), (1.0, 5)], 'beton', 40, mod=lambda a, i: 1 + .03 * n3(C(a) * 3, S(a) * 3, i) + (.0 if i < 3 else .1 * n3(C(a) * 2.2, S(a) * 2.2, 7))).matrix_world = w.m[-1] @ Matrix.Translation((-1.5, 0, 17.6)); [put(w, w.lathe([(2.0 - .07 * k, 0), (2.16 - .07 * k, 0), (2.16 - .07 * k, .22), (2.0 - .07 * k, .22), (2.0 - .07 * k, 0)], 'gusseisen', 34), (-1.5, 1.2 + 2.2 * k, 17.6)) for k in range(3)]
    for a, b in (((3.6, .4, -8), (5.2, 6.2, -9.2)), ((3.2, .5, 3), (6.6, 4.4, 1.2))): w.beam(a, b, .1, .1, 'bitumen', 0); w.box(1.3, .24, .16, a[0], a[1], a[2], 'gusseisen', .03, ry=.4)
    w.box(.34, .5, .34, 5.3, 6.6, -14.4, 'natrium', .06); return w


def salzernter():
    """Eingesunkener Salzernter, 27 m: vorn die Schaeltrommel, vier Schaufelraeder, hinten das Foerderband auf seinem Ausleger. Jemand hat ihn zur Huette gemacht."""
    w = Work(7237); R = w.r; w.at(0, 2.5, 0, rx=.1, rz=-.06); lg = lambda z: (1 - .34 * max(0, (z - 3) / 5) ** 1.5) * (1 - .22 * max(0, (-z - 3) / 5) ** 1.6)
    w.loft([[(c * 1.0, 1.9 + e * .9 + .35 * (1 - abs(z) / 8), z) for c, e in ngon(3.3 * lg(z), 2.6 * lg(z), 26, 3.4, 0)] for z in (-8 + 16 * i / 16 for i in range(17))], 'reifen', 1, .05, tints=('reifen', 'reifen', 'haut2'), gap=.09, deep=.06, skip=.04)
    for q in (-1, 1):
        for z, r in ((5.0, 3.0), (-5.0, 3.5)):
            put(w, w.lathe([(r - .3, -.75), (r, -.75), (r + .06, 0), (r, .75), (r - .3, .75), (r - .3, -.75)], 'gusseisen', 54), (q * 4.5, .4, z), hin(X)); put(w, w.lathe([(0, -.95), (.55, -.95), (.72, -.5), (.72, .5), (.55, .95), (0, .95)], 'reifen', 24), (q * 4.5, .4, z), hin(X))
            for k in range(12): a = k / 12 * 2 * PI; c, e = C(a), S(a); w.beam((q * 4.5, .4 + e * .6, z + c * .6), (q * 4.5, .4 + e * (r - .2), z + c * (r - .2)), .26, .2, 'gusseisen', .03)
            for k in range(18): a = k / 18 * 2 * PI + .1; w.at(q * 4.5, .4 + S(a) * (r + .22), z + C(a) * (r + .22), rx=-a); w.box(1.7, .16, .62, 0, 0, 0, 'blei', .03); w.pop()
        w.beam((q * 2.2, 1.6, 6.5), (q * 4.3, .3, 12.2), .5, .7, 'reifen', .06); w.tube([(q * 2.0, 3.6, 6.2), (q * 3.8, 1.5, 11.4)], .17, 'blei', 10); w.tube([(q * 2.0, 3.6, 6.2), (q * 3.0, 2.5, 9)], .28, 'gusseisen', 12)
    put(w, w.lathe([(0, -4.6), (1.75, -4.6), (1.95, -4.3), (1.95, 4.3), (1.75, 4.6), (0, 4.6)], 'reifen', 44), (0, .1, 12.4), hin(X))
    for g in range(3):
        for k in range(46): a = g * 2.094 + k * .3; x = -4.3 + 8.6 * k / 45; w.at(x, .1 + S(a) * 2.15, 12.4 + C(a) * 2.15, rx=-a); w.box(.26, .5, .7, 0, 0, 0, 'blei' if k % 7 else 'gusseisen', .05, top=.6); w.pop()
    # Ausleger mit Band, am Ende abgeknickt
    P = [V((0, 4.4, -6)), V((.3, 7.0, -11)), V((.8, 9.4, -15.6)), V((2.6, 6.4, -20)), V((4.6, 1.2, -23))]
    for a, b in zip(P, P[1:]):
        for q in (-1, 1):
            o = V((q * 1.1, 0, 0)); w.beam(a + o, b + o, .2, .26, 'gusseisen', .03); w.beam(a + o + V((0, 1.5, 0)), b + o + V((0, 1.5, 0)), .16, .2, 'gusseisen', .02)
            for k in range(4): t0, t1 = k / 4, (k + 1) / 4; w.beam(a.lerp(b, t0) + o + V((0, 1.5 * (k % 2), 0)), a.lerp(b, t1) + o + V((0, 1.5 * ((k + 1) % 2), 0)), .1, .1, 'gusseisen', 0)
        for k in range(5): c = a.lerp(b, (k + .5) / 5); w.tube([c - X * 1.05 + Y * .35, c + X * 1.05 + Y * .35], .17, 'blei', 10)
        haut(w, lambda u, v, a=a, b=b: tuple(a.lerp(b, u) + V((-.9 + 1.8 * v, .58 - .16 * S(PI * v), 0))), 8, 6, 'dunkel', .05)
    # Huette obenauf: Ringzelt aus Haeuten, Leiter, Laterne, schlaffe Blase
    w.lathe([(2.7, 4.6), (2.75, 5.2), (2.5, 6.8), (1.5, 8.1), (.5, 8.7), (.4, 8.9)], 'haut', 64, mod=lambda a, i: 1 - .06 * abs(C(5 * a)) ** 3 * min(1, i) + .02 * n3(C(a) * 3, S(a) * 3, i)).matrix_world = w.m[-1] @ Matrix.Translation((0, 0, 1.2)); [w.tube([(C(a) * r, y, 1.2 + S(a) * r) for r, y in ((2.8, 4.6), (2.82, 5.2), (2.58, 6.8), (1.55, 8.15), (.4, 9.6))], .07, 'reifen', 6) for a in (k / 10 * 2 * PI for k in range(10))]
    haut(w, lambda u, v: (2.6 + 3.4 * u, 6.9 - 2.3 * u - .5 * S(PI * u) * S(PI * v) + .12 * n3(u * 5, v * 6), -1.6 + 5.2 * v), 14, 18, 'haut2', .05); [w.beam((5.9, -1, z), (6.0, 4.7, z), .13, .13, 'reifen', .02) for z in (-1.5, 3.5)]
    [w.beam((4.0 + q * .02, -2.4, 7.4 + q * .4), (3.3, 5.0, 7.0 + q * .4), .09, .09, 'reifen', 0) for q in (-1, 1)]; [w.beam((4.0 - .7 * k / 14, -2.2 + 7.2 * k / 14, 7.0 - .4 * k / 14), (4.0 - .7 * k / 14, -2.2 + 7.2 * k / 14, 7.8 - .4 * k / 14), .07, .07, 'reifen', 0) for k in range(15)]
    blase(w, (-1.4, 12.2, -1.6), 1.5, 3.4, (.3, 1, -.2), 'haut2', 10, 2, True, 5); w.tube([(-.1, 8.7, 1.1), (-1.1, 9.5, -.1), (-1.88, 10.7, -1.28)], .07, 'netz', 6); w.lathe([(0, 0), (.3, .1), (.34, .6), (.2, .85), (0, .9)], 'gaslicht', 18).matrix_world = w.m[-1] @ Matrix.Translation((5.9, 3.7, 3.4)); w.pop()
    [haufen(w, x, z, a, b, h, m, k, 26, 2.8, .15, .5) for k, (x, z, a, b, h, m) in enumerate(((0, 1, 9, 13, 1.7, 'salz2'), (1, 15.5, 7, 4, 1.9, 'salz'), (5.5, -23, 5, 5, 2.3, 'salz'), (6.5, 6, 4, 4.5, 1.0, 'schlamm'), (-6, -5, 4.5, 5.5, 1.2, 'salz')))]; return w


def blasenwrack():
    """Wrack eines Gasfaengers, 36 m: die Spanten stehen noch, die Haut haengt in Fetzen, der Korb liegt zerbrochen daneben, ein Trichter ragt aus dem Schlamm."""
    w = Work(7247); R = w.r; L = 18; N = 11; rad = lambda q: 6.8 * max(.05, S(PI * q)) ** .6; ring = lambda q, a, k=1.0: V((C(a) * rad(q) * k + .7 * S(q * 5), S(a) * rad(q) * k * (.84 if S(a) > 0 else 1), -L + 2 * L * q)); w.at(0, 2.2, 0, rx=.1, rz=.07, ry=.05)
    for i in range(1, N):
        q = i / N; P = [ring(q, .5 * PI + a) for a in (k / 56 * 2 * PI for k in range(57))]
        if i in (4, 8): P = P[9:]; e = P[0]; w.tube([e, e + V((.8, -.7, .3)), e + V((2.0, -2.6, .8))], [.2, .18, .08], 'reifen', 8)  # gebrochen, das Ende haengt herab
        w.tube(P, .21, 'reifen', 8); w.tube([p * .94 + V((0, 0, ring(q, 0).z * .06)) for p in P], .09, 'reifen', 6); [w.beam(P[k], P[k] * .94 + V((0, 0, ring(q, 0).z * .06)), .1, .1, 'reifen', 0) for k in range(3, len(P) - 2, 5)]
    for j in range(14):
        a = j / 14 * 2 * PI + .1; k0, k1 = (2, 58) if j % 4 else (2 + int(R.random() * 14), 44 + int(R.random() * 12)); w.tube([ring(k / 60, a + .03 * n3(k * .1, j), 1.01) for k in range(k0, k1)], .1, 'reifen', 6)
        if j % 3 == 0: w.tube([ring(k / 60, a + .22 + .3 * S(k * .11), 1.02) for k in range(6, 54)], .035, 'netz', 4)
    for q0, q1, a0, a1, sack, mat in ((.09, .27, .35, 1.9, .9, 'haut'), (.27, .46, 1.35, 3.0, 1.6, 'haut'), (.55, .73, .1, 1.35, 1.2, 'haut2'), (.64, .82, 2.0, 3.3, 1.4, 'haut'), (.36, .55, -.35, .4, .7, 'haut2'), (.82, .9, .5, 2.4, .5, 'haut')):
        haut(w, lambda u, v, q0=q0, q1=q1, a0=a0, a1=a1, sack=sack: tuple(ring(q0 + (q1 - q0) * u, a0 + (a1 - a0) * v * (1 + .1 * n3(u * 6, a0)), 1.03 - .14 * sack * S(PI * u) * min(1, v * 3) + .02 * n3(u * 9, v * 9)) - V((0, .5 * sack * S(PI * u) * v * v, 0))), 22, 30, mat, .05)
    for q0, q1 in ((.004, .09), (.91, .996)): haut(w, lambda u, v, q0=q0, q1=q1: tuple(ring(q0 + (q1 - q0) * u, v * 2 * PI, 1.03)), 8, 44, 'haut2', .06)
    w.pop(); haut(w, lambda u, v: (5.5 + 8 * u, .5 + 1.6 * (1 - u) ** 3 + .45 * abs(n3(u * 4, v * 6, 2)) + .3 * S(v * 17 + 3 * u) * u * .5, -10 + 15 * v + 1.5 * u), 34, 44, 'haut', .06); haut(w, lambda u, v: (-6.5 - 5 * u, .4 + .5 * abs(n3(u * 4, v * 5, 9)), 2 + 9 * v), 20, 26, 'haut2', .06)
    # der Korb: geflochten, eine Wand eingedrueckt
    w.at(7.6, 1.3, 9.6, rz=-.5, ry=.5, rx=.12); w.loft([[(c, y, e) for c, e in ngon(1.9 * k, 3.4 * k, 30, 3.2, 0)] for y, k in ((-1.4, .86), (-1.0, .96), (0, 1.0), (1.0, 1.03), (1.2, 1.08), (1.34, 1.08), (1.3, .98), (.2, .94), (-1.0, .9))], 'reifen', 0, .03); [w.tube([(c * 1.02, y, e * 1.02) for c, e in ngon(1.95, 3.45, 30, 3.2, 0)] + [tuple(V((ngon(1.95, 3.45, 30, 3.2, 0)[0][0] * 1.02, y, ngon(1.95, 3.45, 30, 3.2, 0)[0][1] * 1.02)))], .07, 'netz', 6) for y in (-.7, -.35, 0, .35, .7)]; [w.tube([(c, 1.2, e), (c * .7, 3.4, e * .7)], .06, 'netz', 5) for c, e in ngon(1.95, 3.4, 8, 3.2, .2)]; w.box(1.2, .9, 1.0, 0, -.3, 1.4, 'gusseisen', .08); w.pop()
    # der Fangtrichter: Eisen, Rippen, Schlauch zum Wrack
    w.at(9.5, 0, -9, rx=-.5, rz=.35); w.lathe([(.55, -4), (.6, 0), (1.0, 1.6), (2.2, 3.4), (3.4, 4.6), (3.7, 4.7), (3.7, 4.9), (3.3, 4.85), (2.0, 3.6), (.8, 1.9), (.4, 0)], 'gusseisen', 48); [w.tube([(C(a) * r, y, S(a) * r) for r, y in ((.66, 0), (1.06, 1.6), (2.28, 3.4), (3.55, 4.65))], .08, 'mennige2', 6) for a in (k / 12 * 2 * PI for k in range(12))]; w.pop(); w.tube(bogen((9.2, 1, -9.3), (6, 3.5, -6), (5, 0, -2), (2, 1.2, -1), 22), .3, 'dunkel', 12)
    [haufen(w, x, z, a, b, h, m, k + 11, 28, 2.8, .1, .6) for k, (x, z, a, b, h, m) in enumerate(((0, 13, 8, 7, 2.1, 'schlamm'), (0, -3, 8.5, 13, 1.1, 'salz2'), (9, 9, 4.5, 4.5, 1.0, 'schlamm'), (9.5, -9, 3.6, 3.4, 1.0, 'salz')))]; w.lathe([(0, 0), (.3, .1), (.34, .6), (.2, .85), (0, .9)], 'gaslicht', 18).matrix_world = w.m[-1] @ Matrix.Translation((8.6, 2.9, 10.2)); return w


def tragblase():
    """Tragblase, 28 m: eine liegende Gasblase im Netz, die eine Hochbahn mit haelt. Ursprung ist der Ring, an dem ihre Seile zusammenlaufen, damit sie im Wind um ihn schwankt. +x zeigt zur Bahn."""
    w = Work(7251); R = w.r; M = V((-7.6, 17.2, 0)); r, L, F = 6.2, 28, 14; blase(w, M, r, L, Z, 'haut', F, 4, True, 5)
    rad = lambda q: max(.02, S(PI * q)) ** .82 * r; at = lambda q, a, k=1.0: M + V((C(a) * rad(q) * k, S(a) * rad(q) * k, -L / 2 + L * q))
    for q0, q1, a0, a1, m in ((.3, .41, .1, .62, 'haut2'), (.55, .62, -.75, -.3, 'salz2'), (.64, .8, 2.3, 2.75, 'haut2'), (.2, .27, 3.4, 3.8, 'salz2'), (.44, .5, -.35, .05, 'haut2')): haut(w, lambda u, v, q0=q0, q1=q1, a0=a0, a1=a1: at(q0 + (q1 - q0) * u, a0 + (a1 - a0) * v, 1.018), 8, 10, m, .05)
    # Bug: Kappe mit Ventil und Handrad, dazu das Buglicht im Korb
    put(w, w.lathe([(0, -.5), (2.1, -.5), (2.05, -.1), (1.5, .55), (.75, .95), (.7, 1.5), (.95, 1.55), (.95, 1.8), (0, 1.85)], 'mennige2', 30), M + Z * (L / 2 - .55), hin(Z)); handrad(w, M + Z * (L / 2 + 2.0), Z, .62, 'gusseisen'); b = at(.95, -PI / 2, 1.0) - Y * .7; w.lathe([(0, 0), (.34, .1), (.42, .5), (.26, .95), (0, 1.05)], 'gaslicht', 18).matrix_world = Matrix.Translation(b - Y * .5); [w.tube([b + V((C(a) * .5, -.6, S(a) * .5)), b + V((C(a) * .52, .1, S(a) * .52)), b + V((C(a) * .16, .72, S(a) * .16))], .045, 'gusseisen', 5) for a in (k / 6 * 2 * PI for k in range(6))]
    # Heck: drei Leitflossen aus gespannter Haut
    for a in (PI / 2, PI / 2 + 2.15, PI / 2 - 2.15):
        d = V((C(a), S(a), 0)); t = V((-S(a), C(a), 0)); fuss = lambda u, a=a: at(.21 - .175 * u, a, .99); kopf = lambda u, d=d: M + d * (8.2 - .7 * u) + Z * (-L / 2 + 2.4 - 4.6 * u); haut(w, lambda u, v, t=t, fuss=fuss, kopf=kopf: fuss(u) * (1 - v) + kopf(u) * v + t * (.42 * S(PI * u) * S(PI * v)), 14, 10, 'haut2', .06)
        for u in (0, .34, .67, 1): w.tube([fuss(u) * (1 - v) + kopf(u) * v + t * (.42 * S(PI * u) * S(PI * v) + .07) for v in (k / 6 for k in range(7))], .1 if u in (0, 1) else .06, 'reifen', 6)
        w.tube([kopf(k / 8) for k in range(9)], .1, 'reifen', 6)
    # zwei Lastgurte um den Bauch, ihre Seile laufen im Ring zusammen
    for q in (.27, .73): haut(w, lambda u, v, q=q: at(q - .016 + .032 * v, u * 2 * PI, 1.03), 56, 3, 'mennige2', .05)
    for q in (.17, .27, .4, .6, .73, .83):
        for sa in (-1, 1): e = at(q, -PI / 2 + sa * (1.05 if q in (.27, .73) else .8), 1.03); w.tube([e, e * .62 + V((0, .1, 0)), e * .3 + V((0, .08, 0)), V((0, .2, 0))], .062 if q in (.27, .73) else .042, 'netz', 5); put(w, w.lathe([(0, -.16), (.2, -.16), (.2, .16), (0, .16)], 'gusseisen', 10), e, hin(e - M))
    w.tube([(C(a) * .42, .18 + S(a) * .42, 0) for a in (k / 22 * 2 * PI for k in range(23))], .1, 'gusseisen', 8)
    # Fuellschlauch vom Ring zum Bauch, mit Kupplung
    e = at(.5, -PI / 2 + .15, 1.0); w.tube(bogen(V((-.5, -1.2, .8)), V((-3.5, -.6, 2.2)), e - Y * 5.5 + Z * 1.5, e, 26), .15, 'bitumen', 9); flansch(w, e, .2, e - M, 'blei', 14, .12); put(w, w.lathe([(.16, 0), (.95, .06), (.9, .2), (.3, .34), (.16, .34)], 'mennige2', 22), e, hin(M - e))
    # Ballast: Schlammsaecke an kurzen Leinen
    for q, sa, h in ((.27, -1, 2.0), (.4, 1, 2.8), (.6, -1, 2.4), (.73, 1, 2.1), (.83, -1, 1.6)): e = at(q, -PI / 2 + sa * .5, 1.03); w.tube([e, e - Y * h], .035, 'netz', 4); put(w, w.lathe([(0, 0), (.32, .05), (.46, .4), (.4, .85), (.16, 1.12), (.2, 1.28), (0, 1.3)], 'tonerde2', 14, mod=lambda a, i, q=q: 1 + .1 * n3(C(a) * 2 + q * 9, S(a) * 2, i * .5)), e - Y * (h + 1.25))
    return w


def blasenwinde():
    """Winde am Rand der Hochbahn: zwei Klauen greifen unter das Deck, auf dem Tritt steht die Seiltrommel mit ihrem Antrieb. Ursprung ist die Fahrbahnkante, +x zeigt zur Bahn."""
    w = Work(7253); RING = V((-4.2, 3.4, 0))
    for z in (-2.7, 2.7): P = bogen((2.8, -3.0, z), (.4, -4.3, z), (-2.4, -4.0, z * .85), (-5.4, -1.9, z * .6), 16); w.loft(quer(P, lambda q: .42 - .14 * q, lambda q: .34 - .08 * q, 12, 3.0), 'gusseisen', 0, .03); w.beam((.35, -2.9, z), (-.55, -.35, z), .34, .5, 'mennige2', .05); w.beam((-.55, -.5, z), (-4.0, -1.55, z * .7), .26, .4, 'mennige2', .05); [put(w, w.lathe([(0, -.32), (.2, -.32), (.2, .32), (0, .32)], 'blei', 6), (x, y, z), hin(Z)) for x, y in ((.1, -2.2), (-.35, -.95))]
    w.beam((-.5, -.75, -3.4), (-.5, -.75, 3.4), .3, .34, 'gusseisen', .05)
    # Tritt mit Gelaender auf der Aussenseite
    w.lathe([(0, -1.62), (2.75, -1.62), (2.85, -1.5), (2.85, -1.36), (2.7, -1.3), (0, -1.3)], 'gusseisen', 40).matrix_world = Matrix.Translation((-4.4, 0, 0)); A = [PI * .5 + PI * k / 14 for k in range(15)]; g = lambda a, y: V((-4.4 + C(a) * 2.7, y, S(a) * 2.7))
    for y, d in ((-.25, .055), (-.8, .035)): w.tube([g(a, y) for a in A], d, 'mennige', 7)
    [w.beam(g(a, -1.3), g(a, -.22), .08, .08, 'mennige2', 0) for a in A[::2]]
    # Trommel, Seil, Bock
    T_ = [(0, -1.25), (1.02, -1.25), (1.06, -1.18), (1.02, -1.08), (.66, -1.04), (.66, 1.04), (1.02, 1.08), (1.06, 1.18), (1.02, 1.25), (0, 1.25)]; c = V((-4.4, .15, 0)); put(w, w.lathe(T_, 'mennige2', 34), c, hin(Z)); w.tube([c + V((C(a) * .74, S(a) * .74, -.98 + 1.96 * k / 190)) for k in range(191) for a in (k / 190 * 14 * 2 * PI,)], .075, 'netz', 5)
    for z in (-1.55, 1.55): [w.beam((-4.4 + x, -1.3, z), (-4.4, .3, z), .22, .26, 'gusseisen', .04) for x in (-1.0, 1.0)]; put(w, w.lathe([(0, -.2), (.34, -.2), (.34, .2), (0, .2)], 'blei', 18), c + Z * z, hin(Z))
    # Umlenkgabel: das Seil laeuft ueber eine Rolle in den Ring
    [w.beam((-3.1, -1.3, z), (-4.0, 2.5, z * .45), .2, .26, 'mennige', .04) for z in (-.8, .8)]; put(w, w.lathe([(0, -.12), (.46, -.12), (.4, 0), (.46, .12), (0, .12)], 'blei', 22), (-4.0, 2.45, 0), hin(Z)); w.tube([c + V((-.1, .76, .3)), (-3.75, 1.7, .1), (-3.62, 2.3, 0), (-3.7, 2.72, 0), (-3.95, 2.95, 0), RING], .075, 'netz', 6)
    # Antrieb: Elektromotor mit Kuehlrippen, Messuhr, zwei Druckflaschen mit Leitung zum Schlauch
    w.box(1.0, .95, 1.1, -5.7, -.8, 1.5, 'bitumen', .08); [w.box(1.08, .05, 1.0, -5.7, -1.15 + .12 * k, 1.5, 'gusseisen', 0) for k in range(7)]; w.beam((-5.1, -.6, 1.5), (-4.4, .1, 1.5), .2, .3, 'gusseisen', .03)
    for z in (-1.35, -2.0): w.lathe([(0, 0), (.27, .03), (.3, .12), (.3, 1.35), (.2, 1.6), (.09, 1.68), (.09, 1.85), (0, 1.86)], 'schwefel' if z < -1.5 else 'mennige', 18).matrix_world = Matrix.Translation((-5.5, -1.3, z)); w.tube([(-5.5, .5, z), (-5.4, .8, z), (-5.0, .9, z + .3), (-4.75, 1.6, -.5), (-4.7, 2.2, .8)], .05, 'bitumen', 6)
    put(w, w.lathe([(0, 0), (.3, 0), (.33, .06), (.33, .14), (.28, .16), (0, .12)], 'salz', 22), (-3.0, .15, -1.0), hin(X)); w.beam((-3.05, -1.3, -1.0), (-3.05, 0, -1.0), .09, .09, 'gusseisen', 0)
    # Randlicht zur Bahn hin und ein Wimpel, an dem man den Wind liest
    w.beam((-.7, -.75, 3.2), (-.7, 1.35, 3.2), .13, .13, 'gusseisen', .02); w.lathe([(0, 0), (.2, .05), (.26, .3), (.18, .58), (0, .64)], 'gaslicht', 16).matrix_world = Matrix.Translation((-.7, 1.35, 3.2)); w.lathe([(.32, 0), (.12, .16), (0, .2)], 'mennige2', 16).matrix_world = Matrix.Translation((-.7, 1.97, 3.2))
    w.beam((-.7, -.75, -3.2), (-.7, 3.6, -3.2), .1, .1, 'gusseisen', .02); haut(w, lambda u, v: (-.7 - 2.6 * u, 3.5 - .95 * v * (1 - .75 * u) - .35 * u + .1 * S(u * 9), -3.2 + .28 * S(u * 6.5) * u), 20, 6, 'mennige', .03); return w


def destillierkolonne():
    """Destillierkolonne neben einer Hochbahn: der Schaft kommt 82 m aus dem Grund, die Glocke steht ueber der Fahrbahn, ein Schwanenhals fuehrt den Dampf zur Vorlage. Ursprung auf Hoehe der Fahrbahn, +x zeigt zur Bahn."""
    w = Work(7261); T_ = ('bitumen', 'bitumen', 'mennige2'); kessel(w, [(2.7, -84), (2.6, -70), (2.5, -56), (2.4, -42), (2.3, -28), (2.2, -14), (2.1, 1.2)], 'bitumen', 24, 0, 0, T_, skip=.0)
    for k in range(8): y = -76 + 10.4 * k; flansch(w, (0, y, 0), 2.62 - .045 * k, Y, 'gusseisen', 20, .26); w.lathe([(2.3, .3), (3.05 + .2 * (k % 3), .22), (3.2 + .25 * (k % 3), -.12), (2.95, -.9 - .5 * (k % 2)), (2.5, -1.9 - .6 * (k % 3)), (2.2, -2.1)], 'sinter' if k % 2 else 'schwefel', 26, mod=lambda a, i, k=k: 1 + .09 * n3(C(a) * 2.2 + k, S(a) * 2.2, i * .6)).matrix_world = Matrix.Translation((0, y - .3, 0))
    # Kuehlschlange um den Hals, vier Halter
    w.tube([(C(a) * 3.35, -9.6 + 9.6 * k / 132, S(a) * 3.35) for k in range(133) for a in (k / 132 * 5.5 * 2 * PI,)], .42, 'mennige', 7); [w.beam((C(a) * 3.35, -10.2, S(a) * 3.35), (C(a) * 3.35, .6, S(a) * 3.35), .16, .3, 'gusseisen', .02) for a in (.5, .5 + PI / 2, .5 + PI, .5 + PI * 1.5)]
    # Tritt mit Gelaender
    w.lathe([(2.0, .9), (4.7, .9), (4.8, 1.0), (4.8, 1.14), (4.6, 1.2), (2.0, 1.2)], 'gusseisen', 44); [w.tube([(C(a) * 4.62, y, S(a) * 4.62) for a in (k / 44 * 2 * PI for k in range(45))], d, 'mennige2', 6) for y, d in ((2.25, .055), (1.75, .035))]; [w.beam((C(a) * 4.62, 1.2, S(a) * 4.62), (C(a) * 4.62, 2.27, S(a) * 4.62), .07, .07, 'mennige2', 0) for a in (k / 16 * 2 * PI for k in range(16))]
    # Glocke aus genieteten Platten, Schauglaeser, Halsring
    kessel(w, [(2.1, 1.2), (3.3, 3.0), (3.9, 5.6), (3.95, 8.4), (3.4, 11.2), (2.3, 13.3), (1.35, 14.5)], 'mennige', 30, 0, 0, ('mennige', 'mennige', 'mennige2')); flansch(w, (0, 14.6, 0), 1.3, Y, 'blei', 26, .2); flansch(w, (0, 7.0, 0), 3.97, Y, 'gusseisen', 40, .16)
    for k in range(7):
        a = k / 7 * 2 * PI + .2; d = V((C(a), 0, S(a))); q = d * 3.86 + Y * 5.0; put(w, w.lathe([(.4, 0), (.66, 0), (.66, .24), (.4, .24), (.4, 0)], 'blei', 20), q, hin(d)); put(w, w.lathe([(0, .1), (.42, .06)], 'natrium', 18), q, hin(d))
    # Schwanenhals und Vorlage auf der Aussenseite
    P = bogen((0, 14.4, 0), (0, 21.5, 0), (-8.6, 22, 0), (-8.8, 9.4, 0), 20); w.tube(P, [1.25 - .62 * i / 20 for i in range(21)], 'mennige', 14); [flansch(w, P[i], 1.27 - .62 * i / 20, (P[i + 1] - P[i - 1]).normalized(), 'blei', 16, .13) for i in (5, 10, 15)]
    kessel(w, [(.66, 9.4), (1.7, 8.6), (2.1, 7.2), (2.1, 2.2), (1.5, .8), (.5, .2)], 'blei', 24, -8.8, 0, ('blei', 'blei', 'mennige2')); rohr(w, bogen((-8.8, .3, 0), (-8.8, -3.4, 0), (-6, -5.2, 0), (-2.2, -5.4, 0), 16), .42, 'mennige2', 10, 6, 'blei'); [w.beam((-8.8, 1.6, z), (-2.6, -4.6, z * .5), .2, .26, 'gusseisen', .03) for z in (-1.5, 1.5)]; w.beam((-7.0, 1.05, 0), (-4.7, 1.05, 0), 1.3, .12, 'gusseisen', .02)
    # Sicherheitsventil, Handrad, Steigleiter zum Hals
    w.tube([(1.2, 13.6, 1.2), (2.4, 14.6, 2.4), (2.6, 16.8, 2.6)], .24, 'blei', 9); w.lathe([(.24, 0), (.5, .5), (.46, .56), (.2, .1)], 'gusseisen', 16).matrix_world = Matrix.Translation((2.6, 16.7, 2.6)); handrad(w, (4.05, 3.4, 0), X, .75, 'schwefel'); [w.beam((2.9 + .3, 1.2, -2.6 + q), (1.0, 14.2, -1.5 + q), .07, .07, 'gusseisen', 0) for q in (-.3, .3)]; [w.beam((3.2 - 2.2 * i / 22, 1.2 + 13 * i / 22, -2.9 + 1.1 * i / 22), (3.2 - 2.2 * i / 22, 1.2 + 13 * i / 22, -2.3 + 1.1 * i / 22), .05, .05, 'gusseisen', 0) for i in range(1, 22)]
    return w


def sinterkragen():
    """Sinterkragen, 27 m: Lauge ist ueber den Rand der Hochbahn gelaufen und zu Wuelsten und Vorhaengen erstarrt. Ursprung ist die Fahrbahnkante, +x zeigt zur Bahn, z laeuft an ihr entlang."""
    w = Work(7263); R = w.r; L = 13.5; huelle = lambda u: max(0, S(PI * u)) ** .55; falte = lambda z, v, k: .62 * abs(S(z * 1.25 + 1.6 * n3(z * .35, k))) + .3 * abs(S(z * 3.1 + 2 * n3(z * .5, k, 4))) + .3 * n3(z * .7, v * 3, k)
    def bahn(k, lang, aus, z0=0., weit=1.0):
        def f(u, v):
            z = z0 + (2 * u - 1) * L * weit; e = huelle(u); g = falte(z, v, k)
            if v < .3: t = v / .3; return (-.12 - 1.25 * t - aus * .4 * t, -.12 + (.62 * S(PI * t) + .16 * g) * (.25 + .75 * e), z)
            t = (v - .3) / .7; return (-1.37 - aus * .4 - (.75 * S(PI * .8 * t) + g * (.25 + .9 * t) + aus) * (.2 + .8 * e), -.12 - t * (1.0 + lang * e * (.62 + .5 * abs(n3(z * .22, k, 7)) + .28 * abs(S(z * .9 + k)))), z)
        return f
    haut(w, bahn(1, 6.4, .0), 112, 17, 'sinter', .3); haut(w, bahn(5, 3.6, .55, 1.6, .7), 72, 12, 'sinter2', .26); haut(w, bahn(9, 2.0, .95, -4.2, .42), 42, 8, 'schwefel', .22)
    f = bahn(1, 6.4, .0)
    for i in range(34): u = .05 + .9 * (i + .5 * R.random()) / 34; x, y, z = f(u, 1); h = (.6 + 2.6 * R.random() ** 2) * (.4 + .6 * huelle(u)); r = .1 + .16 * R.random(); w.tube([(x + .12, y + .5, z), (x + .1, y - h * .35, z + .04), (x + .1, y - h, z)], [r * 1.5, r, .015], 'sinter' if i % 4 else 'sinter2', 5)
    # Becken auf dem Wulst, in denen die Lauge steht
    for z, r in ((-7.2, .62), (-2.6, .8), (1.4, .55), (5.6, .74), (9.4, .5)): w.lathe([(r * 1.25, -.35), (r * 1.18, .0), (r, .1), (r * .9, .02), (r * .86, -.16)], 'sinter', 26, mod=lambda a, i, z=z: 1 + .1 * n3(C(a) * 2 + z, S(a) * 2)).matrix_world = Matrix.Translation((-.95, .42, z)); w.lathe([(0, 0), (r * .9, 0)], 'sud', 22).matrix_world = Matrix.Translation((-.95, .38, z))
    [brocken(w, 7264 + i, .5 + .5 * R.random(), .35 + .3 * R.random(), .6 + .7 * R.random(), (-1.0 - .5 * R.random(), .3, -11 + 22 * i / 8 + R.random()), 2, 7, (.2, 1, .2), .12, ('sinter2', 'sinter'), None, .5, .7) for i in range(9)]; return w


def tragblase_fern():
    """Fernstufe der Tragblase: Rumpf, Gurte, Flossen und ein paar Seile, sonst nichts."""
    w = Work(7255); M = V((-7.6, 17.2, 0)); r, L, N = 6.2, 28, 9; prof = [(max(.02, S(PI * i / N)) ** .82 * r, -L / 2 + L * i / N) for i in range(N + 1)]; put(w, w.lathe(prof, 'haut', 16, mats=['haut2' if i in (0, N - 1) else 'haut' for i in range(N)]), M, hin(Z))
    for q in (.27, .73): k = S(PI * q) ** .82 * r * 1.03; z = -L / 2 + L * q; put(w, w.lathe([(k * .99, -.5), (k, -.45), (k, .45), (k * .99, .5)], 'mennige2', 16), M + Z * z, hin(Z))
    for q in (.16, .4, .6, .84): k = S(PI * q) ** .82 * r * 1.02; z = -L / 2 + L * q; put(w, w.lathe([(k * .99, -.12), (k * 1.01, 0), (k * .99, .12)], 'reifen', 14), M + Z * z, hin(Z))
    put(w, w.lathe([(2.1, -.5), (1.5, .55), (.7, 1.4), (0, 1.85)], 'mennige2', 10), M + Z * (L / 2 - .55), hin(Z))
    for a in (PI / 2, PI / 2 + 2.15, PI / 2 - 2.15): d = V((C(a), S(a), 0)); haut(w, lambda u, v, d=d: M + d * (3.4 - 2.4 * u) * (1 - v) + d * (8.2 - .7 * u) * v + Z * ((-L / 2 + 5.8 - 4.9 * u) * (1 - v) + (-L / 2 + 2.4 - 4.6 * u) * v), 2, 2, 'haut2', .12)
    for q, sa in ((.27, -1), (.27, 1), (.73, -1), (.73, 1)): a = -PI / 2 + sa * 1.05; k = S(PI * q) ** .82 * r; w.beam(M + V((C(a) * k, S(a) * k, -L / 2 + L * q)), (0, .2, 0), .12, .12, 'netz', 0)
    return w


def laugenmast():
    """Laugenleitung am Rand der Hochbahn, ein Feld von 22 m: ein Mast haelt das Rohr 8 m ueber der Fahrbahn, unter seinen Lecks sind Saeulen aus Sinter gewachsen. Die Enden passen aneinander. Ursprung ist die Fahrbahnkante, +x zeigt zur Bahn."""
    w = Work(7265); R = w.r; H = 8.3; X0 = -1.15
    # Klaue und Mast, oben ein Galgen mit Rohrschelle
    for z in (-.9, .9): w.loft(quer(bogen((.9, -2.6, z), (-.7, -3.2, z), (-1.7, -2.2, z), (-1.75, -.2, z * .8), 10), lambda q: .3, lambda q: .26, 8, 3.0), 'gusseisen', 0, .03); w.beam((-1.75, -.3, z * .8), (-1.95, H + .4, z * .28), .2, .26, 'mennige2', .03)
    for y in (1.6, 3.9, 6.2): k = .8 - .52 * y / H; w.beam((-1.8, y, -k), (-1.88, y + 1.5, k * .8), .09, .09, 'gusseisen', 0); w.beam((-1.8, y, k), (-1.88, y + 1.5, -k * .8), .09, .09, 'gusseisen', 0)
    w.beam((-2.05, H + .45, 0), (X0 + .5, H + .5, 0), .24, .3, 'mennige2', .03); w.beam((-1.9, H - 1.6, 0), (X0 + .1, H + .35, 0), .13, .13, 'gusseisen', 0)
    # das Rohr: haengt zwischen den Masten leicht durch, geflickt und umwickelt, an den Enden Gummibaelge
    durch = lambda z: H - .5 * (abs(z) / 11) ** 2; w.tube([(X0, durch(z), z) for z in (-11.2 + 22.4 * k / 18 for k in range(19))], .46, 'mennige', 14)
    [flansch(w, (X0, durch(z), z), .47, Z, 'blei', 18, .14) for z in (-7.6, 0, 7.6)]; [put(w, w.lathe([(.44, -.55), (.62, -.4), (.5, -.2), (.64, 0), (.5, .2), (.62, .4), (.44, .55)], 'bitumen', 16), (X0, durch(11), z), hin(Z)) for z in (-11, 11)]
    for z, l in ((-3.6, 1.5), (4.1, 2.1), (9.0, .9)): put(w, w.lathe([(.47, -l / 2), (.6, -l / 2 + .08), (.57, 0), (.61, l / 2 - .08), (.47, l / 2)], 'schwefel2' if l > 2 else 'netz', 16, mod=lambda a, i, z=z: 1 + .05 * n3(C(a) * 3 + z, S(a) * 3, i)), (X0, durch(z), z), hin(Z))
    put(w, w.lathe([(0, 0), (.34, 0), (.34, .5), (.2, .7), (0, .74)], 'blei', 14), (X0, durch(1.7) + .42, 1.7)); handrad(w, (X0, durch(1.7) + 1.35, 1.7), Y, .5, 'schwefel')
    # Sinter: eine Saeule, die das Rohr erreicht hat, eine halbe mit ihrem Zapfen darueber, Tropfkegel dazwischen
    def saeule(z, y0, y1, r0, r1, seed, mat='sinter'): n = 13; w.lathe([(0, y0 - .1)] + [((r0 + (r1 - r0) * (i / n) ** .7) * (1 + .22 * S(i * 1.9 + seed)) * (1 - .25 * S(PI * i / n)), y0 + (y1 - y0) * i / n) for i in range(n)] + [(r1 * .4, y1), (0, y1 + .02)], mat, 22, mod=lambda a, i: 1 + .17 * n3(C(a) * 1.8 + seed, S(a) * 1.8, i * .5) + .07 * abs(S(a * 4 + i * .4))).matrix_world = Matrix.Translation((X0 - .15, 0, z))
    saeule(-3.6, -.5, durch(3.6) - .2, 1.3, .62, 3); saeule(4.1, -.5, 4.3, 1.1, .16, 8); saeule(8.8, -.4, 1.7, .8, .1, 11, 'sinter2'); saeule(-7.9, -.4, 2.6, .85, .12, 15); saeule(-1.2, -.3, 1.0, .55, .1, 19, 'schwefel')
    for z, h, r in ((4.1, 2.5, .34), (8.8, 1.7, .2), (-7.9, 1.9, .24), (-1.2, 1.1, .15), (6.3, .9, .12), (-5.4, 1.3, .14), (2.6, .7, .1)): y = durch(z) - .42; w.tube([(X0, y, z), (X0 - .04, y - h * .4, z), (X0 - .08, y - h, z)], [r, r * .6, .02], 'sinter' if h > 1 else 'sinter2', 8)
    w.tube([(X0 - .08, durch(4.1) - 2.9, 4.1), (X0 - .1, 4.3, 4.1)], .035, 'sud', 5); [put(w, w.lathe([(0, .06), (rr * .7, .05), (rr, -.14)], m, 18, mod=lambda a, i, z=z: 1 + .16 * n3(C(a) * 2 + z, S(a) * 2)), (X0 - .2, 0, z)) for z, rr, m in ((-3.4, 1.9, 'sinter2'), (4.3, 1.6, 'sinter2'), (8.6, 1.1, 'schwefel'), (-7.7, 1.3, 'sinter'))]; return w


# ---------------------------------------------------------------- Grosse Orte fuer die leeren Strecken des Methan-Derbys (2MX, 01.01.2027), eigene Entwuerfe
def schlitten(w, x, z, k=1.0, kipp=0., hoch=0.):
    """Windenschlitten, an dem eine Blase haengt: zwei Kufen, Trommel mit Seil, Steine als Last. Steht auf einem eigenen Schlammhuegel."""
    R = w.r; haufen(w, x, z, 4.6 * k, 4.2 * k, .5, 'tonerde2', int(x * 3 + z * 7) % 89, 16, 3.4, .1, .3); w.at(x, .42 + hoch, z, 0, R.uniform(-.7, .7), kipp, k)
    for q in (-1, 1): w.tube([(-2.7, .7, q * 1.3), (-2.2, .14, q * 1.3), (-1, .1, q * 1.3), (1, .1, q * 1.3), (2.2, .14, q * 1.3), (2.8, .8, q * 1.3)], .16, 'gusseisen', 8); [w.beam((e * .62, .25, q * 1.14), (0, 1.42, q * 1.14), .17, .15, 'gusseisen', .03) for e in (-1, 1)]
    [w.beam((t, .28, -1.5), (t, .28, 1.5), .3, .16, 'reifen', .03) for t in (-1.9, -.95, 0, .95, 1.9)]; put(w, w.lathe([(0, -1.05), (.88, -1.05), (.88, -.9), (.48, -.86), (.48, .86), (.88, .9), (.88, 1.05), (0, 1.05)], 'mennige2', 26), (0, 1.35, 0), hin(Z))
    [put(w, w.lathe([(.48, -.1), (.62, 0), (.48, .1)], 'netz', 18), (0, 1.35, -.74 + .21 * i), hin(Z)) for i in range(8)]; [brocken(w, int(x * 11 + z) % 977 + i, .62, .42, .55, (-1.7, .72, -.7 + .72 * i), 3, 8, stoffe=('tonerde2', 'tonerde')) for i in range(3)]; w.pop()


def blasenherde():
    """Blasenherde, 72 m: Gasblasen stehen an Seilen ueber dem Schlick, alle vom selben Wind geneigt. Eine hat sich losgerissen und schleift ihren Schlitten, eine haengt leer am Mast und wird geflickt."""
    w = Work(7301); R = w.r; lage = lambda i: (.17 + .05 * S(i * 2.1), 1, .1 * C(i * 1.7))
    for i, (x, z, y, r, h) in enumerate(((-7, -28, 22, 5.8, 14.5), (7, -18, 31, 4.7, 12), (-9, -7, 39, 6.8, 17), (7, 2, 18, 4.3, 11), (-5, 12, 29, 5.5, 14.5), (-12, 25, 42, 5.2, 13.5))):
        d = lage(i); top = V((x + .17 * y, y, z + .05 * y)); mund = top - V(d).normalized() * h * .5; blase(w, top, r, h, d, 'haut' if i % 3 else 'haut2', 12, 3, i in (0, 3), 41 + i); schlitten(w, x, z, 1.25); w.rope((x, 2.0, z), mund, .8, .075, 'netz', 12)
        put(w, w.lathe([(0, -.6), (.42, -.6), (.55, -.1), (.34, .5), (0, .5)], 'blei', 16), mund, hin(d)); w.box(.42, .55, .42, mund.x, mund.y - 1.1, mund.z, 'gaslicht', .07)
        for a in (.5, 2.6, 4.7): q = V((x + C(a) * 7.2, .1, z + S(a) * 7.2)); w.rope(q + V((0, .45, 0)), top + V((C(a) * r * .9, -h * .1, S(a) * r * .9)), 1.0, .04, 'netz', 9); haufen(w, q.x, q.z, 1.5, 1.5, .45, 'tonerde', i * 5 + int(a), 9, 2.8, 0, .3); w.beam(q - V((0, 2, 0)), q + V((C(a) * .35, .7, S(a) * .35)), .2, .2, 'reifen', .03)
    # die Ausreisserin: straffes Seil, Schlitten halb in der Luft, Schleifspur dahinter
    d = (.5, 1, .34); top = V((26, 33, 33)); blase(w, top, 4.9, 12.5, d, 'haut', 12, 3, True, 77); schlitten(w, 10, 22, 1.25, .5, 1.3); mund = top - V(d).normalized() * 6.2; w.rope((10.6, 3.6, 22.4), mund, .1, .075, 'netz', 10); put(w, w.lathe([(0, -.6), (.42, -.6), (.55, -.1), (.34, .5), (0, .5)], 'blei', 16), mund, hin(d)); [haufen(w, 6.5 - 3.4 * i, 19.5 - 2.6 * i, 2.1, .8, .42, 'tonhell', 60 + i, 12, 2.6, 0, .6) for i in range(4)]
    # der Mast mit der leeren Haut, Geruest, Leiter, Laternen
    w.beam((-1, -3, 34), (-1, 18.4, 34), .7, .7, 'reifen', .08); w.beam((-1, 17.2, 29.4), (-1, 17.2, 38.6), .42, .42, 'reifen', .05); [w.beam((-1, 12.4, 34), (-1, 17, 34 + q * 3.6), .24, .24, 'reifen', .03) for q in (-1, 1)]; [w.rope((-1, 18.2, 34), (-1 + C(a) * 9, .3, 34 + S(a) * 9), .5, .05, 'netz', 8) for a in (.9, 2.4, 3.9, 5.4)]
    haut(w, lambda u, v: (-.4 + (.35 + .9 * u) * S(v * 15 + 1.6 * u) * (.35 + .65 * u) + .6 * u * u, 16.9 - 12.6 * u - .5 * S(v * 9) * u, 30.2 + 7.6 * (.5 + (v - .5) * (1 - .42 * u * u)) + .3 * S(u * 7) * u), 40, 56, 'haut', .05); haut(w, lambda u, v: (-.1 + (.35 + .9 * (.42 + .2 * u)) * S((.3 + .3 * v) * 15 + 1.6 * (.42 + .2 * u)) * .68 + .22, 11.6 - 2.5 * u, 32.6 + 2.0 * v), 10, 12, 'sonnenhaut', .05)
    w.box(4.2, .18, 8.6, 3.4, 6.2, 34, 'reifen', .03); [w.beam((x, -2.5, z), (x, 7.4, z), .2, .2, 'reifen', .03) for x in (1.6, 5.3) for z in (30, 34, 38)]; [w.beam((5.3, y, 30), (5.3, y, 38), .1, .1, 'reifen', 0) for y in (6.9, 7.35)]; [w.beam((5.5 + .05 * k, .35 * k, 31), (5.5 + .05 * k, .35 * k, 31.8), .07, .07, 'reifen', 0) for k in range(18)]; [w.beam((5.5, -.5, z), (6.4, 6.3, z), .09, .09, 'reifen', 0) for z in (31, 31.8)]
    [put(w, w.lathe([(0, 0), (.3, .1), (.34, .6), (.2, .85), (0, .9)], 'gaslicht', 16), q) for q in ((5.3, 7.45, 30), (5.3, 7.45, 38), (-1, 18.5, 34))]; [haufen(w, x, z, a, b, h, m, k, 20, 3, .2, .4) for k, (x, z, a, b, h, m) in enumerate(((2, -24, 9, 6, .5, 'schlamm'), (-1, -12, 7, 5, .4, 'schlamm'), (1, 7, 8, 5, .45, 'schlamm'), (-3, 19, 6, 7, .4, 'schlamm'), (3, 34, 6.5, 7, .6, 'tonerde')))]; return w


def schlammdom():
    """Schlammdom, 66 m breit, 18 m hoch: ein Berg, der aus dem Boden quillt. Alte Stroeme liegen in Zungen uebereinander, oben brodelt der Kessel. Ueber den zweiten Schlot haben die Gasstecher eine Haube gestuelpt, ein Steg fuehrt hinauf."""
    w = Work(7311); R = w.r; NA, NR = 216, 74; K = 4.2
    def ort(a, q):
        c, e = C(a), S(a); r = K + 29 * q * (1 + .15 * n3(c * 1.3, e * 1.3, 3)); y = 17.2 * (1 - q) ** 1.42 * (1 + .1 * n3(c * 1.5 + 7, e * 1.5)); lap = q * 6.5 + .9 * n3(c * 2.1, e * 2.1, 5) + .35 * n3(c * 6, e * 6, q * 3); f = lap - math.floor(lap); gross = .5 + .5 * n3(c * 1.7 + math.floor(lap) * 3.1, e * 1.7, 9)
        y += (1.5 * gross * (1 - f ** 5) - .5) * min(1, q * 9) * (1 - q) ** .35; y -= 1.25 * (1 - abs(S(a * 11 + 2.4 * n3(c * 2, e * 2, q * 2.2)))) ** 5 * min(1, q * 6) * (1 - q * .7); y += .32 * n3(c * r * .5, e * r * .5, 1) + .12 * n3(c * r * 1.7, e * r * 1.7, 2); y += .55 * max(0, 1 - q * 9) * (1 + .5 * n3(c * 4, e * 4, 8))
        return V((c * r, y if q < .985 else -5.5, e * r))
    bm = bmesh.new(); g = [[bm.verts.new(ort(k / NA * 2 * PI, (i / NR) ** 1.15)) for k in range(NA)] for i in range(NR + 1)]
    for a, b in zip(g, g[1:]):
        for k in range(NA): bm.faces.new((a[k], b[k], b[(k + 1) % NA], a[(k + 1) % NA]))
    innen = [[bm.verts.new((v.co.x * e, v.co.y * 1.0 - t + .2 * n3(v.co.x, v.co.z, t), v.co.z * e)) for v in g[0]] for e, t in ((.93, .5), (.86, 1.5), (.8, 2.6))]; L = [g[0]] + innen
    for a, b in zip(L, L[1:]):
        for k in range(NA): bm.faces.new((a[k], a[(k + 1) % NA], b[(k + 1) % NA], b[k]))
    bm.faces.new(innen[-1][::-1]); ob = w.add(bm, 'tonerde', 0)
    def stoff(c, n): a = math.atan2(c.z, c.x); r = math.hypot(c.x, c.z); nass = abs(S(a * 2.5 + 1.1 * n3(c.x * .09, c.z * .09, 3))) < .17 + .1 * n3(c.x * .2, c.z * .2); return 'schlamm' if r < K * 1.02 or (nass and r < 24) else 'salz2' if c.y < .8 + .8 * n3(c.x * .3, c.z * .3) else 'tonhell' if n.y > .93 and n3(c.x * .23, c.z * .23, 6) > .02 else 'tonerde2' if n3(c.x * .11, c.y * .9, c.z * .11) > .12 else 'tonerde'
    farbe(ob, stoff, .6); y0 = 15.3; w.lathe([(0, y0), (K * .86, y0)], 'schlamm', 60); [put(w, w.lathe([(0, .62), (.4, .55), (.72, .3), (.86, 0)], 'schlamm', 20, mod=lambda a, i, j=j: 1 + .05 * S(3 * a + j)), (C(a) * r, y0, S(a) * r), Matrix.Scale(k, 4)) for j, (a, r, k) in enumerate(((.3, 1.4, 1.7), (2.1, 2.3, 1.1), (3.9, 1.5, .8), (5.1, 2.5, 1.35), (1.2, 2.8, .7)))]
    # Gas, das am Rand brennt: schmale Flammen aus eingeschlagenen Rohren
    for a, h in ((2.5, 3.6), (2.95, 2.5), (4.4, 3.0)): q = ort(a, .03); w.tube([q - V((0, 1.5, 0)), q + V((0, 1.5, 0))], .2, 'gusseisen', 10); put(w, w.lathe([(.05, 0), (.34, h * .16), (.42, h * .3), (.3, h * .55), (.12, h * .82), (0, h)], 'zuendflamme', 14, mod=lambda b, i, a=a: 1 + .2 * S(2 * b + i * 1.3 + a)), q + V((0, 1.5, 0)))
    # zweiter Schlot mit Lehmhaube, zur Bahn hin
    q = ort(.35, .44); x, y, z = q; w.lathe([(3.6, -2.5), (3.1, .4), (2.3, 1.7), (1.5, 2.3), (1.2, 2.0), (1.1, .5)], 'tonerde2', 40, mod=lambda a, i: 1 + .07 * n3(C(a) * 2, S(a) * 2, i)).matrix_world = Matrix.Translation(q); w.lathe([(4.3, 3.4), (4.5, 3.9), (4.1, 5.6), (3.0, 7.3), (1.5, 8.3), (.8, 8.6), (.8, 10.2), (1.1, 10.3), (1.1, 10.7), (0, 10.7)], 'tonhell', 64, mod=lambda a, i: 1 + .025 * n3(C(a) * 3, S(a) * 3, i) + .012 * (i % 2)).matrix_world = Matrix.Translation(q); w.lathe([(4.28, 3.45), (3.9, 4.0), (3.4, 5.4), (2.2, 7.0), (0, 7.8)], 'dunkel', 48).matrix_world = Matrix.Translation(q)
    [w.beam((x + C(a) * 3.6, y - 3.5, z + S(a) * 3.6), (x + C(a) * 4.0, y + 4.1, z + S(a) * 4.0), .34, .34, 'reifen', .04) for a in (.4, 1.66, 2.9, 4.2, 5.4)]; put(w, w.lathe([(4.45, -.16), (4.66, -.16), (4.66, .16), (4.45, .16)], 'gusseisen', 64), q + V((0, 4.0, 0)))
    P = bogen((x + 1, y + 9.6, z), (x + 7, y + 10, z + 2), (x + 11, 7, z + 6), (x + 16, 2.2, z + 9), 14); rohr(w, P, .46, 'mennige2', 14, 4); [w.beam((P[k].x, -4, P[k].z), (P[k].x, P[k].y - .4, P[k].z), .28, .28, 'gusseisen', .03) for k in (8, 11, 14)]; e = P[-1]; haufen(w, e.x + 1, e.z + 3.5, 5, 7, .7, 'tonerde', 5, 18, 4, 0, .3); [blase(w, (e.x + .6 + .5 * k, 4.4, e.z + 1.2 + 3.9 * k), 1.75, 5.2, (.08, 1, .05 * k), 'haut' if k else 'sonnenhaut', 10, 2, False, 91 + k) for k in range(2)]; w.tube([e, e + V((.4, -.8, 1.2)), e + V((.6, -1.0, 5.4))], .22, 'mennige2', 10)
    # Steg aus Bohlen, Handlauf, Laternen
    W = [ort(-.62 + .16 * S(t * 5), 1.0 - t * .96) + V((0, .55, 0)) for t in (i / 46 for i in range(47))]; W = [V((p.x, max(.5, p.y), p.z)) for p in W]
    for i, (p, n) in enumerate(zip(W, W[1:])):
        t = (n - p).normalized(); k = Y.cross(t).normalized(); w.beam(p - k * 1.1, p + k * 1.1, .62, .12, 'reifen', .02)
        if i % 4 == 0:
            for v in (-1, 1): w.beam(p + k * 1.05 * v - Y * 1.6, p + k * 1.05 * v + Y * 1.25, .1, .1, 'reifen', 0)
            if i % 12 == 0: put(w, w.lathe([(0, 0), (.26, .1), (.3, .55), (.18, .8), (0, .85)], 'gaslicht', 14), p + k * 1.05 + Y * 1.3)
    [w.tube([p + Y.cross((W[min(46, i + 1)] - W[max(0, i - 1)]).normalized()).normalized() * 1.05 * v + Y * 1.2 for i, p in enumerate(W) if i % 4 == 0], .045, 'netz', 5) for v in (-1, 1)]; return w


def salzrippe():
    """Salzrippe, 66 m, 11 m hoch (der Felsrand an der Bahn verdeckt alles unter fuenf): der Druck unter der Kruste hat zwei Platten gegeneinander geschoben. Ihre Schollen stehen uebereinander wie Eis am Ufer, aus dem Spalt zieht Gas, Messstangen warnen davor."""
    w = Work(7321); R = w.r
    for i in range(36):
        z = -32 + 64 * i / 35 + R.uniform(-.9, .9); q = max(.12, 1 - (z / 34) ** 2); h = 2.4 + 12.5 * q * (.55 + .6 * R.random()); v = 1 if i % 2 else -1; gr = i % 5 == 2; w.at(v * R.uniform(.2, 2.6), -1.1, z, rx=R.uniform(-.3, .3), ry=R.uniform(-.55, .55), rz=v * R.uniform(.3, .95)); brocken(w, 7321 + i, .6 + .35 * R.random(), h * .62, R.uniform(2.6, 4.9) * (1.2 if gr else 1), (0, h * .45, 0), 4 if gr else 3, 11, (1, .06, .05), .42, ('salz', 'salz2') if i % 4 else ('salz2', 'tonhell'), None, .6, .6, .07); w.pop()
    for i in range(30): a = R.uniform(-31, 31); v = R.choice((-1, 1)); k = R.uniform(.35, 1.15); brocken(w, 7400 + i, k * 1.5, k * .5, k * 1.2, (v * R.uniform(3, 8.5), k * .2, a), 3, 9, (.1, 1, .1), .4, ('salz', 'salz2'), None, .6, .6, .06)
    [haufen(w, x, z, a, b, h, m, k, 26, 4, .15, .45) for k, (x, z, a, b, h, m) in enumerate(((0, -19, 8, 15, 1.7, 'salz2'), (0, 3, 9, 16, 2.3, 'salz2'), (-.5, 21, 8, 14, 1.8, 'salz2'), (4, -8, 6, 9, 1.0, 'salz'), (-5, 12, 6, 9, 1.1, 'tonerde2')))]
    for k, (x, z, y) in enumerate(((7.4, -22, 8.4), (8.6, -5, 9.4), (8.0, 13, 8.2), (7.6, 27, 8.6))): w.beam((x, -3, z), (x + .3, y, z + .2), .16, .16, 'reifen', .02); [put(w, w.lathe([(.1, -.16), (.17, -.16), (.17, .16), (.1, .16)], 'mennige', 12), (x + .3 * t / y, t, z)) for t in (2.2, 3.4, 4.6)]; haut(w, lambda u, v, x=x, y=y, z=z, k=k: (x + .35 + 1.9 * u, y - .15 - 1.0 * v * (1 - .5 * u) - .35 * u * u, z + .2 + .22 * S(u * 6 + k + v)), 12, 6, 'sonnenhaut', .03); put(w, w.lathe([(0, 0), (.2, .07), (.23, .42), (.14, .6), (0, .64)], 'gaslicht', 12), (x + .3, y + .05, z + .2))
    return w


def hautgestell():
    """Trockengestelle, 58 m: frisch gegerbte Gashaeute, straff in Rahmen gespannt, das Licht scheint hindurch. Eine ist gerissen. Davor Bottiche mit Gerbe, ein Steg, gerollte Ware."""
    w = Work(7331); R = w.r
    for i, (x, z, ry, h, b, m) in enumerate(((-3, -22, .14, 15.5, 13, 'haut'), (1.5, -7, -.1, 18.5, 14.5, 'sonnenhaut'), (-3.5, 9.5, .12, 14.5, 13, 'haut2'), (.5, 24, -.18, 17, 12, 'sonnenhaut'))):
        w.at(x, 0, z, 0, ry); H = b / 2
        for q in (-1, 1): w.beam((0, -3.5, q * H), (.9, h + 1.7, q * H * .95), .6, .55, 'reifen', .07); w.beam((-6.4, -3, q * H * .92), (.45, h * .74, q * H * .965), .34, .34, 'reifen', .04); w.beam((-3.1, 1.2, q * H * .93), (.15, 2.2, q * H), .2, .2, 'reifen', .03); [put(w, w.lathe([(.44, -.3), (.56, -.3), (.56, .3), (.44, .3)], 'netz', 16), (.05 + .9 * t / h, t, q * H * (1 - .05 * t / h))) for t in (1.8, h + .5)]
        w.beam((.85, h + .6, -H), (.85, h + .6, H), .46, .5, 'reifen', .06); w.beam((.1, 1.7, -H), (.1, 1.7, H), .4, .42, 'reifen', .05); riss = i == 2
        rand = lambda u, v, H=H, i=i: (v - .5) * 2 * (H - 1.5) * (1 - .09 * abs(S(4 * PI * u + i)) - .05 * abs(n3(u * 5, i, v * 2)))
        def f(u, v, h=h, rand=rand, riss=riss, i=i): z_ = rand(u, v); y = 2.9 + (h - 3.5) * u - .35 * abs(S(5 * PI * v)) * (1 - 2 * abs(u - .5)) * (1 if u < .5 else -1) * .6; d = max(0, (v - .6) / .4) * max(0, 1 - u * 1.25) if riss else 0; return (.25 + .06 * u * h + .75 * S(PI * u) * S(PI * v) + .06 * n3(u * 9, v * 9, i) + 2.6 * d * d + .5 * d * S(v * 17 + u * 5), y - 1.6 * d * d, z_ - 1.1 * d)
        haut(w, f, 44, 52, m, .05); [w.tube([V(f(u, v)) + V((.045, 0, 0)) for v in (k / 26 for k in range(27))], .05, 'haut2', 5) for u in (.27, .53, .78)]; [w.tube([V(f(u, v)) + V((.045, 0, 0)) for u in (k / 22 for k in range(23))], .05, 'haut2', 5) for v in (.24, .5, .71)]
        for k in range(10):
            u = (k + .5) / 10
            for v, q in ((0, -1), (1, 1)):
                if riss and q > 0 and u < .7: continue
                p = V(f(u, v)); t = 2.9 + (h - 3.5) * u; w.tube([p, (.05 + .9 * t / h, t + .25, q * H * (1 - .05 * t / h) - q * .2)], .035, 'netz', 4)
        for k in range(11): v = (k + .5) / 11; w.tube([f(1, v), (.85, h + .4, (v - .5) * 2 * (H - .6))], .035, 'netz', 4); (riss and v > .58) or w.tube([f(0, v), (.1, 1.9, (v - .5) * 2 * (H - .6))], .035, 'netz', 4)
        w.pop()
    for k, (x, z, r) in enumerate(((7.5, -15, 2.5), (8.4, -8.6, 2.1), (7.3, 1.6, 2.6), (8.2, 17.4, 2.2))): haufen(w, x, z, r * 1.7, r * 1.7, .45, 'tonerde', k, 14, 3.5, 0, .3); put(w, w.lathe([(r * .9, -1), (r * .98, .3), (r, 1.9), (r * 1.06, 2.05), (r * 1.06, 2.3), (r * .93, 2.3), (r * .9, 1.7)], 'tonerde2', 52, mod=lambda a, i: 1 + .012 * n3(C(a) * 4, S(a) * 4, i)), (x, .2, z)); put(w, w.lathe([(0, 1.95), (r * .92, 1.95)], 'sud', 40), (x, .2, z)); put(w, w.lathe([(r * 1.0, .9), (r * 1.05, .95), (r * 1.0, 1.0)], 'gusseisen', 48), (x, .2, z)); w.beam((x - .6, 1.4, z - .4), (x + 1.2, 5.0, z + .9), .12, .12, 'reifen', 0)
    w.box(1.9, .14, 42, 4.6, .55, 0, 'reifen', .03); [w.beam((x, -2, z), (x, .5, z), .2, .2, 'reifen', 0) for x in (3.9, 5.3) for z in range(-20, 21, 5)]; [put(w, w.lathe([(0, -2.1), (.55, -2.1), (.62, -2.0), (.62, 2.0), (.55, 2.1), (0, 2.1)], m, 22, mod=lambda a, i: 1 + .04 * S(3 * a)), (x, y, z), hin((.1, .02, 1))) for x, y, z, m in ((6.6, .75, 8.6, 'haut2'), (7.9, .75, 8.9, 'haut'), (7.2, 1.85, 8.7, 'sonnenhaut'), (6.9, .75, 26, 'haut'), (8.2, .75, 26.3, 'haut2'))]; haufen(w, 7.3, 8.7, 3, 3.4, .25, 'tonerde', 9, 12, 3, 0, .2); haufen(w, 7.5, 26, 3, 3.4, .25, 'tonerde', 11, 12, 3, 0, .2)
    for z in (-19, -2, 15, 30): w.beam((5.9, -2, z), (5.9, 4.4, z), .16, .16, 'reifen', .02); put(w, w.lathe([(0, 0), (.26, .1), (.3, .55), (.18, .8), (0, .85)], 'gaslicht', 14), (5.9, 4.4, z))
    [haufen(w, x, z, a, b, h, m, k + 20, 22, 3.6, .2, .4) for k, (x, z, a, b, h, m) in enumerate(((-2, -22, 5, 9, .5, 'tonerde2'), (1, -7, 5, 9, .5, 'tonerde'), (-3, 9, 5, 9, .55, 'tonerde2'), (0, 24, 5, 8, .5, 'tonerde')))]; return w



KIT = {f.__name__: f for f in (siedetor, siedeturm, kesselhaus, rippentank, rinnenwand, sinterbecken, rinnenberg, krustenbruch, flanschrohr, siedelampe, weiser_malastare, rohrspant, rohrbruecke, stempelpumpe,
                               blasentor, blasenturm, glockenhaus, gasnest, schlammwand, schlammkegel, gipskamm, krustenplatten, septarie, gaslaterne, weiser_methane, hautspant, kondensatfall, saugglocke, schlackekipper, siedepfannen, salzernter, blasenwrack, tragblase, blasenwinde, destillierkolonne, sinterkragen, tragblase_fern, laugenmast,
                               blasenherde, schlammdom, salzrippe, hautgestell)}


def bauen(KIT):
    a = sys.argv[sys.argv.index('--') + 1:]; out = a[0]; only = [n for n in a[a.index('--only') + 1].split(',') if n] if '--only' in a else list(KIT); pics = a[a.index('--bild') + 1] if '--bild' in a else None; store = out + '.d'; os.makedirs(store, exist_ok=True)
    for name in only:
        t = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); w = KIT[name](); bpy.context.view_layer.update(); z, nv, nt = T.finish(name, w); open(f'{store}/{name}.bin', 'wb').write(z); print(f'{name:18} {nv:6} Ecken {nt:6} Dreiecke {len(z) // 1024:5} kB {time.time() - t:5.1f} s', flush=True)
        if pics: os.makedirs(pics, exist_ok=True); T.picture(f'{pics}/{name}.jpg')
    old = json.load(open(out))['parts'] if os.path.exists(out) else {}
    done = {n: base64.b64encode(open(f'{store}/{n}.bin', 'rb').read()).decode() if os.path.exists(f'{store}/{n}.bin') else old[n] for n in KIT if os.path.exists(f'{store}/{n}.bin') or n in old}
    json.dump({'mats': [[f'{c:06x}', r, k, ch] for _, c, r, k, ch in T.MATS], 'parts': done}, open(out, 'w'), separators=(',', ':')); print(f'{len(done)} von {len(KIT)} Stuecken, {os.path.getsize(out) // 1024} kB', flush=True)


if __name__ == '__main__':  # (2SB: eigener Rang neben der Startanlage, nur beim eigenen Lauf: andere Welten laden diese Datei mit)
    import raenge
    KIT.update({f.__name__: f for f in raenge.teile('malastare')})

if __name__ == '__main__': bauen(KIT)
