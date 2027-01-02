# Bauwerke an den beiden Meeresstrecken, in Blender modelliert (Schritte 2P, 2PA, 2PB, 29.12.2026). Alles eigene Entwuerfe.
#
#   blender -b -P tools/blender/aquilaris.py -- src/assets/kits/aquilaris.json [--only segelturm,faecher] [--bild /ordner]
#
# Kuestenlauf, das Gezeitenvolk: Es brennt Muschelkalk und zieht ihn ueber Rippen, so entstehen Haeuser wie Schalen und Tuerme wie Schneckengehaeuse. Alles steht auf
# Pfaehlen oder schwimmt, Segel geben Schatten und Kraft. Dazwischen Kreide, vom Meer zu Nadeln und Toren gewaschen.
# Hufeisenriff, die Korallengaertner: Sie bauen nicht, sie lassen wachsen. Haeuser, Tuerme und Boegen sind Koralle, geleuchtet wird mit Plankton. Kein Teil steht an beiden Strecken.
# Werkzeuge und Format wie in tatooine.py. Danach immer: node tools/blender/pack.mjs src/assets/kits/aquilaris.json und npm run build.
import base64, json, math, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh, bpy
from mathutils import noise
import tatooine as T
from tatooine import Euler, Matrix, PI, V, Work, ngon
from ando import bogen, gewoelbe, put

# Neue Stoffe nur hinten anfuegen, die Nummern stehen in den fertigen Teilen
T.MATS += [('muschel', 0xd3c8b2, .66, 6, 0), ('muschel2', 0xb29d84, .72, 6, 0), ('perl', 0xe2d9cc, .3, 0, 0), ('rippe', 0x6f7d7c, .5, 1, 0), ('salz', 0x5f7470, .62, 0, 0), ('segel', 0xdccaa2, .9, 3, 0), ('segel2', 0x2c6a74, .9, 3, 0), ('segel3', 0xbe6233, .9, 3, 0),
           ('kreide', 0xd9d5c8, .95, 2, 0), ('kreide2', 0xb9b4a2, .95, 2, 0), ('feuerstein', 0x4f4d49, .7, 2, 0), ('tang', 0x4b5528, .9, 3, 0), ('plankton', 0x7df2de, 1, 4, 0), ('laterne', 0xffcf8c, 1, 4, 0), ('planke', 0x978c78, .88, 2, 0), ('planke2', 0x7a705f, .9, 2, 0), ('tau', 0x9a8763, .95, 3, 0),
           ('k_rot', 0x8f4836, .86, 2, 0), ('k_ocker', 0x9a7748, .88, 2, 0), ('k_violett', 0x66516f, .86, 2, 0), ('k_rosa', 0xa98478, .86, 2, 0), ('k_tuerkis', 0x4d7871, .84, 2, 0), ('k_weiss', 0xcabfa9, .9, 2, 0), ('riff', 0x8a8470, .94, 2, 0), ('riff2', 0x6a6656, .95, 2, 0)]
T.MI.update({m[0]: i for i, m in enumerate(T.MATS)})
MI = T.MI
C, S = math.cos, math.sin
hin = lambda d: V((0, 1, 0)).rotation_difference(V(d).normalized()).to_matrix().to_4x4()


# ---------------------------------------------------------------- Werkzeuge
def flaeche(w, f, nu, nv, mat, dick=.2, mat2=None):
    """Gewoelbte Haut f(u, v) mit echter Dicke: Schalen, Segel, Blaetter."""
    P = [[V(f(i / nu, j / nv)) for j in range(nv + 1)] for i in range(nu + 1)]; bm = bmesh.new(); A, B = [], []
    for i in range(nu + 1):
        a, b = [], []
        for j in range(nv + 1):
            n = (P[min(nu, i + 1)][j] - P[max(0, i - 1)][j]).cross(P[i][min(nv, j + 1)] - P[i][max(0, j - 1)]); n = n.normalized() if n.length > 1e-7 else V((0, 1, 0)); a.append(bm.verts.new(P[i][j] + n * dick * .5)); b.append(bm.verts.new(P[i][j] - n * dick * .5))
        A.append(a); B.append(b)
    def neu(q, m):
        try: bm.faces.new(q).material_index = MI[m]
        except ValueError: pass
    for i in range(nu):
        for j in range(nv): neu((A[i][j], A[i + 1][j], A[i + 1][j + 1], A[i][j + 1]), mat); neu((B[i][j], B[i][j + 1], B[i + 1][j + 1], B[i + 1][j]), mat2 or mat)
        for j in (0, nv): neu((A[i][j], B[i][j], B[i + 1][j], A[i + 1][j]), mat)
    for j in range(nv):
        for i in (0, nu): neu((A[i][j], A[i][j + 1], B[i][j + 1], B[i][j]), mat)
    return w.add(bm, None, 0)


def schale(w, L, hoch, rippen=13, weit=1.18, mat='muschel', mat2='perl', dick=.26, nu=78, nv=22, lippe=.18):
    """Kammmuschel als Dach: Schloss bei x = 0, die Rippen laufen nach +x und heben sich zur gewellten Lippe."""
    def f(u, v):
        a = (u - .5) * 2 * weit; t = .05 + .95 * v; r = abs(C(a * rippen * PI / (2 * weit))) ** .7; l = L * t * (.84 + .16 * C(a * 1.2)) * (1 + .035 * r * t); y = hoch * (S(min(1, t * 1.12) * PI * .5) - .3 * t * t * (a / weit) ** 2) + lippe * hoch * t ** 4 + .055 * L * (r - .5) * t * (1 - .35 * t) + .012 * L * S(t * 40) * t * .25
        return (C(a) * l, y, S(a) * l * 1.04)
    return flaeche(w, f, nu, nv, mat, dick, mat2)


def segel(w, a, b, c, bauch, mat='segel', nu=16, nv=16, dick=.06):
    """Dreieckiges Segel zwischen drei Punkten, vom Wind gebaucht, mit Naht und Liektau."""
    a, b, c = V(a), V(b), V(c); n = (b - a).cross(c - a).normalized()
    def f(u, v): p = a.lerp(b, u).lerp(c, v); return p + n * bauch * (4 * u * (1 - u)) ** .8 * (1 - v) ** .6 * (4 * v * (1 - v)) ** .5
    flaeche(w, f, nu, nv, mat, dick); w.tube([f(0, i / 14) for i in range(15)], .07, 'tau', 5); w.tube([f(1, i / 14) for i in range(15)], .07, 'tau', 5); w.tube([f(i / 14, 0) for i in range(15)], .09, 'tau', 5)
    for q in (.28, .56): w.tube([V(f(i / 14, q)) + n * .04 for i in range(15)], .035, 'tau', 4)


def lampe(w, x, y, z, k=1.0, mat='laterne', seil=.6):
    """Perle in einer Kralle aus Kupfer, an einem Tau."""
    w.at(x, y, z, 0, 0, 0, k); w.tube([(0, seil + .5, 0), (0, .5, 0)], .03, 'tau', 4); w.lathe([(0, .56), (.16, .48), (.2, .3)], 'kupfer', 12); w.lathe([(0, .34), (.2, .3), (.33, .05), (.35, -.12), (.27, -.36), (0, -.47)], mat, 16)
    for j in range(4): a = j * PI / 2; w.tube([(C(a) * .19, .34, S(a) * .19), (C(a) * .4, 0, S(a) * .4), (C(a) * .3, -.4, S(a) * .3)], .028, 'kupfer', 5)
    w.pop()


def pfahl(w, x, z, oben, unten=-14, r=.42, schief=.0):
    """Pfahl mit Muscheln an der Wasserlinie, Tau und Kappe."""
    R = w.r; w.tube([(x * (1 + schief), unten, z * (1 + schief)), (x * (1 + schief * .4), (oben + unten) * .5, z * (1 + schief * .4)), (x, oben, z)], [r * 1.12, r * 1.04, r], 'planke2', 11)
    for y, q in ((-.6, 1.34), (.3, 1.26), (.9, 1.1)): w.lathe([(r * q * .9, y - .35), (r * q, y - .1), (r * q * .96, y + .2), (r * .9, y + .36)], 'tang' if y < 0 else 'riff', 14, mod=lambda a, i: 1 + .16 * S(a * 5 + y * 9 + i)); w.objs[-1].matrix_world = w.m[-1] @ Matrix.Translation((x, 0, z))
    put(w, w.lathe([(r * 1.16, -.16), (r * 1.2, .05), (r * .7, .2), (0, .22)], 'kupfer', 14), (x, oben, z))


def ponton(w, r, y=0, n=48, tief=-1.8):
    """Runder Schwimmkoerper: Kiel aus Muschelkalk, Deck aus gebleichten Planken, Fendertau."""
    w.lathe([(r * .3, y + tief), (r * .8, y + tief * .72), (r * .98, y + tief * .2), (r, y - .1)], 'muschel2', n, mod=lambda a, i: 1 + .012 * C(a * 24)); w.lathe([(r, y - .1), (r * 1.015, y + .1), (r * 1.01, y + .34), (r * .95, y + .4)], 'salz', n); w.tube([(C(k / 40 * 2 * PI) * r * 1.03, y + .02, S(k / 40 * 2 * PI) * r * 1.03) for k in range(41)], .2, 'tau', 7)
    b = .62; k = int(r * .97 / b)
    for i in range(-k, k + 1): x = i * b; l = math.sqrt(max(0, (r * .965) ** 2 - x * x)); (w.box(b * .9, .16, l * 2, x, y + .42 + w.r.uniform(-.02, .02), 0, ('planke', 'planke2', 'planke')[i % 3], .025) if l > .5 else None)


def reling(w, pts, h=1.1, lampen=0):
    pts = [V(p) for p in pts]
    for i, p in enumerate(pts): w.tube([p, p + V((0, h * .6, 0)), p + V((0, h * 1.05, 0))], [.09, .07, .05], 'rippe', 7); (lampe(w, p.x, p.y + h + .05, p.z, .7, seil=0) if lampen and i % lampen == 0 else None)
    for y in (.5, .98): [w.rope(a + V((0, h * y, 0)), b + V((0, h * y, 0)), .08, .035, 'tau', 6) for a, b in zip(pts, pts[1:])]


def fenster(w, p, d, r=.5, mat='laterne'):
    """Rundes Fenster mit Ring aus Perlmutt, d zeigt nach aussen."""
    put(w, w.lathe([(r * 1.34, -.2), (r * 1.36, .1), (r * 1.12, .2), (r * .98, .06)], 'perl', 20), p, hin(d)); put(w, w.lathe([(r, .03), (r * .5, .09), (0, .11)], mat, 16), p, hin(d))


def schichten(seed):
    """Kreide: Baenke verschieden harter Schichten, waagerecht im ganzen Teil. Liefert f(y, Winkel, Laengslage) und die Feuersteinbaender."""
    R = __import__('random').Random(seed); ys, y = [], -22.0
    while y < 60: h = R.uniform(.7, 2.3); ys.append((y, y + h, R.uniform(-1, 1), R.random() < .3)); y += h
    p = [R.uniform(0, 6) for _ in range(6)]
    def lage(y):
        for a, b, k, f in ys:
            if a <= y < b: t = (y - a) / (b - a); return k, f, min(1, min(t, 1 - t) * 7)
        return 0, False, 1
    def f(y, a, q=0.0):
        k, _, rand = lage(y); riss = max(0, 1 - abs(S(a * 3.5 + .6 * S(y * .13 + p[0]) + p[1] + q)) * 6) * .10 + max(0, 1 - abs(S(a * 8 + 1.1 * S(y * .21 + p[2]) + q)) * 7) * .05
        return .055 * k * rand - .03 * (1 - rand) - riss + .06 * S(a * 2 + p[3] + y * .05) + .035 * S(a * 5 + y * .19 + p[4]) + .016 * S(a * 17 + y * .9 + p[5]) + .011 * S(a * 31 - y * 1.7)
    return f, lambda y: lage(y)[1]


def kreiden(o, band, R):
    """Stoff je Hoehe: Kreide in zwei Toenen, Feuerstein in duennen Lagen."""
    for p in o.data.polygons: y = p.center.y; h = abs((y * .37) % 1 - .5); p.material_index = MI['feuerstein' if band(y) and h < .1 else 'kreide2' if S(y * .8) + .5 * S(p.center.x * .3 + p.center.z * .2) > .75 else 'kreide']


def fels(w, seed, H, rx, rz, x=0.0, z=0.0, n=132, dy=.56, tief=-18, art='kreide', stoffe=None):
    """Ein Felskoerper, der nicht gedreht aussieht: Lappen, tiefe Kluefte an festen Stellen, eine abgebrochene Schulter, er neigt sich. art 'kreide': duenne Baenke und eine
    Hohlkehle am Wasser. art 'riff': unten schlank, oben ueberhaengend, porig."""
    R = __import__('random').Random(seed); f, band = schichten(seed); p = [R.uniform(0, 6.28) for _ in range(9)]; kluft = [(R.uniform(0, 6.28), R.uniform(.05, .13), R.uniform(.10, .26)) for _ in range(7)]; sch, sh = R.uniform(0, 6.28), R.uniform(.45, .7); lx, lz = R.uniform(-.09, .09), R.uniform(-.09, .09); kreide = art == 'kreide'; bm = bmesh.new(); g = []
    ys = [tief + dy * i for i in range(int((H - 1.2 - tief) / dy))]; ys += [H - 1.0, H - .5, H - .15, H]
    for y in ys:
        t = max(0, y / H); oben = math.sqrt(max(.0004, 1 - max(0, (y - H + 2.6) / 2.62) ** 2)); basis = ((1.06 - .30 * t - (.24 * math.exp(-((y - 1.4) / 2.2) ** 2) if y < 12 else 0)) if kreide else (.74 + .52 * min(1, t * 1.25) ** 1.6 - .16 * math.exp(-((y - .8) / 2.4) ** 2))) * oben + (.22 * min(1, (-1 - y) / 6) if y < -1 else 0); row = []
        for k in range(n):
            a = k / n * 2 * PI; q = 1 + .15 * S(a * 2 + p[0] + y * .022) + .09 * S(a * 3 + p[1] - y * .038) + .06 * S(a * 5 + p[2] + y * .061) + .03 * S(a * 9 + p[3] - y * .11)
            for a0, b, d in kluft: e = math.atan2(S(a - a0 - .10 * S(y * .11 + a0 * 3)), C(a - a0 - .10 * S(y * .11 + a0 * 3))); q -= d * math.exp(-(e / b) ** 2) * (.45 + .55 * min(1, max(0, y + 4) / 9))
            q -= .27 * max(0, C(a - sch)) ** .8 * min(1, max(0, (t - sh) / .07)); o3 = V((C(a) * rx + seed * 3.1, y, S(a) * rz)); q += (.5 * f(y, a) + .05 * noise.fractal(o3 * .19, 1, 2.1, 4) if kreide else .20 * noise.fractal(o3 * .13, 1, 2.1, 5) - .13 * max(0, .42 - noise.voronoi(o3 * .30)[0][0]) - .10 * max(0, .36 - noise.voronoi(o3 * .74)[0][0])) + .022 * noise.noise(o3 * 1.4)
            row.append(bm.verts.new((x + lx * y + C(a) * rx * q * basis, y, z + lz * y + S(a) * rz * q * basis)))
        g.append(row)
    for a, b in zip(g, g[1:]):
        for k in range(n): bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    bm.faces.new(g[-1]); o = w.add(bm, 'kreide' if kreide else 'riff', 0)
    if kreide: kreiden(o, band, R)
    else: farbig(o, stoffe or ('riff', 'riff', 'riff2', 'riff', 'riff2', 'riff2'), seed, .09)
    return o


def farbig(o, stoffe, seed, fein=.16):
    """Bewuchs in Flecken: benachbarte Flaechen teilen sich einen Stoff, die Raender sind unregelmaessig."""
    p = seed * 1.7
    for q in o.data.polygons: c = q.center; v = S(c.x * fein + p) + S(c.y * fein * 1.3 + p * 2 + S(c.z * fein)) + S(c.z * fein * .9 - p) + .55 * S(c.x * fein * 3.1 + c.y * fein * 2.3) + .4 * S(c.z * fein * 4.7 - c.y * fein * 3.9); q.material_index = MI[stoffe[int((v + 3.95) / 7.9 * len(stoffe)) % len(stoffe)]]


def poren(o, k=1.0):
    """Halbmesser einer gewachsenen Oberflaeche: Beulen in vier Groessen, darin Loecher."""
    return 1 + .42 * k * noise.fractal(o * .13, 1, 2.1, 5) - .34 * k * max(0, .42 - noise.voronoi(o * .30)[0][0]) - .24 * k * max(0, .36 - noise.voronoi(o * .78)[0][0])


def bewuchs(w, orte, seed, k=1.0):
    """Korallen an gegebenen Stellen (Ort, Richtung nach aussen): Geweih, Teller, Knollen, Rohr."""
    R = __import__('random').Random(seed); F = ('k_rot', 'k_violett', 'k_rosa', 'k_ocker', 'k_tuerkis', 'k_weiss')
    for i, (p, o) in enumerate(orte):
        p, o = V(p), V(o).normalized(); f = F[R.randrange(6)]; art = i % 4
        if art == 0: ast(w, p - o * .2, o + V((0, .5, 0)), R.uniform(1.0, 1.9) * k, .27 * k, 3, f, 'k_weiss' if f != 'k_weiss' else 'k_rosa', None, .55)
        elif art == 1: q = R.uniform(1.5, 3.1) * k; put(w, w.lathe([(.35 * k, -1.0 * k), (.8 * k, -.4 * k), (q * .8, 0), (q, .16 * k), (q * .96, .34 * k), (q * .5, .2 * k), (0, .26 * k)], f, 44, mod=lambda b, j: 1 + (.07 * S(b * 5 + i) + .04 * S(b * 11 + i) + .03 * C(b * 27)) * min(1, j / 3)), p, hin(o + V((0, 1.7, 0))))
        elif art == 2: put(w, knolle(w, [(.5 * k, -.7 * k), (1.35 * k, 0), (1.3 * k, .7 * k), (.7 * k, 1.25 * k), (0, 1.4 * k)], f, 34, i, .12, 15), p, hin(o))
        else: [put(w, w.lathe([(.30 * k, -.6 * k), (.26 * k, h * .5), (.36 * k, h), (.27 * k, h), (.2 * k, h * .8), (0, h * .75)], f, 14, mod=lambda b, j: 1 + .06 * C(b * 7)), p + V((R.uniform(-.8, .8), 0, R.uniform(-.8, .8))) * k, hin(o + V((R.uniform(-.3, .3), .9, R.uniform(-.3, .3))))) for h in (R.uniform(1, 2.6) * k for _ in range(4))]


# ================================================================ Kuestenlauf
def segelturm():
    """Segelturm, 62 m: ein Schneckengehaeuse aus Muschelkalk. Entlang der Naht laeuft Kupfer, in jeder Windung leuchten Fenster, Schalen sind die Terrassen, oben stehen drei Segel im Wind."""
    w = Work(3301); R = w.r; H = 47; win = 7.4; t = lambda y: win * max(0, y / H) ** .8; r = lambda y: 7.9 * max(.02, 1 - y / (H + 1.5)) ** .72 + .12
    ys = [H * i / 168 for i in range(169)]; w.lathe([(r(y), y + 1.2) for y in ys], 'muschel', 128, mod=lambda a, i: .83 + .23 * max(0, S(PI * ((t(ys[i]) - a / (2 * PI)) % 1))) ** .55 + .011 * C(t(ys[i]) * 2 * PI * 11 + a) + .008 * C(a * 40))
    nah = [(2 * PI * q, H * (q / win) ** 1.25) for q in (win * i / 260 for i in range(4, 255))]; w.tube([(C(a) * r(y) * .87, y + 1.2, S(a) * r(y) * .87) for a, y in nah], [.2 * (1 - .6 * y / H) for _, y in nah], 'kupfer', 7)
    for i in range(3, 74):
        q = i * win / 76; y = H * (q / win) ** 1.25; a = 2 * PI * (t(y) - .5); e = r(y) * 1.05; k = .62 * (1 - .62 * y / H)
        if i % 9 != 4: fenster(w, (C(a) * e, y + 1.2, S(a) * e), (C(a), .1, S(a)), k, ('laterne', 'laterne', 'plankton')[i % 3])
    for j, (y, a, L) in enumerate(((7.5, .2, 8.6), (15.5, -1.1, 7.4), (22.5, 1.0, 6.6), (30, -.2, 5.4))):
        w.at(C(a) * r(y) * .72, y + 1.2, S(a) * r(y) * .72, 0, -a, 0); schale(w, L, -1.6, 11, 1.1, 'perl', 'muschel', .24, 60, 16, -.7); reling(w, [(C(q) * L * .93, 1.0, S(q) * L * .95) for q in (k * .22 for k in range(-5, 6))], 1.0, 3); segel(w, (.4, 6.4, -L * .55), (.4, 6.4, L * .55), (L * 1.02, 4.3, 0), .7, ('segel3', 'segel', 'segel2', 'segel')[j]); w.tube([(L * .95, .7, 0), (L * 1.02, 4.4, 0)], .1, 'rippe', 7); w.pop()
    w.tube([(0, H - 1, 0), (.1, H + 8, 0), (0, H + 16, 0)], [.34, .24, .1], 'rippe', 9); [segel(w, (0, H + 1.5, 0), (0, H + 15, 0), (C(a) * 8.2, H + 1.2, S(a) * 8.2), 1.4, m) for a, m in ((.35, 'segel'), (2.45, 'segel2'), (4.5, 'segel3'))]; lampe(w, 0, H + 16.2, 0, 1.6, 'plankton', 0)
    ponton(w, 12.4, .4, 64, -2.6); [pfahl(w, C(a) * 11.2, S(a) * 11.2, 1.9, -16, .55, .12) for a in (k * 2 * PI / 13 for k in range(13))]; reling(w, [(C(a) * 12, .9, S(a) * 12) for a in (.55 + k * (2 * PI - 1.1) / 22 for k in range(23))], 1.15, 4)
    w.lathe([(8.9, .6), (9.3, 1.1), (8.6, 2.3), (7.9, 2.9)], 'muschel2', 64, mod=lambda a, i: 1 + .02 * C(a * 32)); put(w, w.lathe([(2.0, 0), (2.05, .4), (1.6, .5), (1.5, .1)], 'kupfer', 30), (8.6, 3.0, 0), Euler((0, 0, -PI / 2)).to_matrix().to_4x4()); put(w, w.lathe([(1.55, .12), (0, .2)], 'laterne', 24), (8.5, 3.0, 0), Euler((0, 0, -PI / 2)).to_matrix().to_4x4()); return w


def schalenhaus():
    """Schalenhaus, 12 m: rundes Haus aus Muschelkalk auf einem Schwimmkoerper, darueber eine Kammmuschel als Dach. Es steigt und faellt an vier Pfaehlen mit der Flut."""
    w = Work(3307); R = w.r; ponton(w, 9.2, 0, 56, -2.2); [pfahl(w, C(a) * 9.9, S(a) * 9.9, 3.6 + R.uniform(-.5, .8), -13, .4) for a in (.7, 2.4, 3.9, 5.5)]; w.at(-1.6, .45, 0)
    w.lathe([(5.0, 0), (5.25, .5), (5.4, 1.8), (5.2, 3.2), (4.6, 4.2), (3.2, 5.0)], 'muschel', 72, mod=lambda a, i: 1 + .014 * C(a * 36) + .02 * S(a * 3)); w.tube([(C(a) * 5.36, 3.0, S(a) * 5.36) for a in (k * 2 * PI / 60 for k in range(61))], .11, 'kupfer', 6)
    w.lathe([(1.5, 0), (1.55, .3), (1.25, .5), (1.2, 0)], 'kupfer', 30); w.objs[-1].matrix_world = w.m[-1] @ Matrix.Translation((5.05, 1.55, 0)) @ Euler((0, 0, -PI / 2)).to_matrix().to_4x4(); w.lathe([(1.22, .16), (0, .26)], 'laterne', 24); w.objs[-1].matrix_world = w.m[-1] @ Matrix.Translation((5.0, 1.55, 0)) @ Euler((0, 0, -PI / 2)).to_matrix().to_4x4()
    for a in (.75, 1.3, 2.1, 2.9, 3.7, 4.5, -1.3, -.75): fenster(w, (C(a) * 5.36, 2.0, S(a) * 5.36), (C(a), 0, S(a)), .46)
    w.at(-6.2, 4.2, 0, 0, 0, .06); schale(w, 14.2, 3.9, 15, 1.12, 'muschel', 'perl', .3, 96, 26); w.pop(); [lampe(w, C(a) * 13.4 - 6.2, 7.6 - 1.4 * abs(a), S(a) * 13.7, 1.0, seil=1.2) for a in (-.8, -.4, 0, .4, .8)]
    for a in (-.55, .55): w.tube([(3.4, 0, S(a) * 9), (4.4, 4.4, S(a) * 9.6), (4.8, 7.4, S(a) * 10)], [.2, .16, .12], 'rippe', 8)
    w.tube([(-6.6, 0, 0), (-6.9, 7, 0), (-6.7, 13, 0)], [.24, .2, .1], 'rippe', 8); segel(w, (-6.7, 12.6, 0), (-6.8, 5.6, 0), (-13.4, 6.4, 1.2), 1.0, 'segel3'); w.pop()
    for x, z, m in ((4.8, 5.2, 'muschel2'), (5.9, 4.4, 'planke2'), (3.7, 6.3, 'kupfer'), (4.6, -5.6, 'planke2')): put(w, w.lathe([(.42, 0), (.54, .3), (.54, .8), (.42, 1.1), (0, 1.12)], m, 18), (x, .5, z))
    reling(w, [(C(a) * 8.9, .5, S(a) * 8.9) for a in (.75 + k * (2 * PI - 1.5) / 17 for k in range(18))], 1.05, 5); [w.rope((6.2, 3.2 + .3 * k, -5.8 + k), (8.2, .6, -3.6 + k * .9), .4, .03, 'tau') for k in range(5)]; return w


def kreidenadel():
    """Kreidenadel, 44 m: vom Meer aus der Kueste geschnitten, unten hohl gewaschen, von Klueften gespalten, daneben ein kleinerer Stumpf. Fuss 18 m unter Wasser."""
    w = Work(3313); R = w.r; fels(w, 41, 44, 11, 9.4, 0, 0, 150, .5); fels(w, 57, 19, 6.2, 7.0, -9.5, 8.5, 96, .55); w.lathe([(5.4, 41.6), (4.6, 43.4), (2.4, 44.5), (0, 44.9)], 'tang', 40, mod=lambda a, i: 1 + .16 * S(a * 3 + i) + .08 * S(a * 11)); w.objs[-1].matrix_world = w.m[-1] @ Matrix.Translation((-1.2, 0, .6))
    for k in range(17): a = R.uniform(0, 6.28); q = R.uniform(11, 17); s = R.uniform(1.2, 3.4); w.lathe([(0, -s), (s * .8, -s * .6), (s, 0), (s * .75, s * .5), (0, s * .72)], ('kreide', 'kreide2')[k % 2], 11, mod=lambda b, i: 1 + .26 * S(b * 3 + k) + .12 * S(b * 7 + i)); w.objs[-1].matrix_world = w.m[-1] @ Matrix.Translation((C(a) * q, -1.2 - R.uniform(0, 3), S(a) * q)) @ Euler((R.uniform(-.4, .4), a, R.uniform(-.4, .4))).to_matrix().to_4x4()
    return w


def kreidegrat():
    """Kreidegrat, 82 m lang und bis 40 m hoch: vier ineinander gewachsene Klippen, die laengs der Bahn stehen (+x zur Bahn). Stege und Lampen des Gezeitenvolks haengen daran."""
    w = Work(3371); R = w.r
    for sd, h, rx, rz, x, z in ((71, 25, 8.6, 13, .5, -29), (83, 39.5, 10.4, 15, -1.6, -7.5), (97, 31, 9.0, 13.5, .6, 13.5), (103, 20, 7.8, 11, -.4, 31.5)): fels(w, sd, h, rx, rz, x, z, 132, .56)
    for x, y, z, q in ((-1.5, 38.6, -7, 6.2), (.4, 30.2, 13, 5.4), (.4, 24.4, -29, 5), (-.6, 19.6, 31, 4.4)): put(w, w.lathe([(q, -1.6), (q * .94, -.2), (q * .5, .8), (0, 1.1)], 'tang', 44, mod=lambda a, i: 1 + .2 * S(a * 3 + z) + .1 * S(a * 7 + i) + .05 * S(a * 17)), (x, y, z))
    weg = [(10.6 + 1.1 * S(z * .23), 6.2 + .11 * (z + 26), z) for z in range(-26, 27, 4)]
    for a, b in zip(weg, weg[1:]): w.beam(a, b, 2.1, .2, 'planke', .03); w.beam((a[0] - 3.4, a[1] - 2.6, a[2]), (a[0] + .6, a[1] - .1, a[2]), .2, .2, 'planke2')
    reling(w, [(x + .95, y + .1, z) for x, y, z in weg], 1.1, 3); [w.rope((9.6, 17 - k, -18 + 13 * k), (9.0, 15.5 - k, -7 + 13 * k), 1.2, .06, 'tau') for k in range(3)]; [lampe(w, 9.6, 15.6 - k * .6, -14 + 6.4 * k, 1.5, seil=.7) for k in range(6)]
    for z, y in ((-20, 12), (4, 14), (18, 10)): w.at(7.4, y, z); schale(w, 6.2, 1.7, 11, 1.05, 'muschel', 'perl', .2, 60, 16); w.pop(); fenster(w, (8.2, y - 1.6, z - 1.5), (1, 0, 0), .55); fenster(w, (8.2, y - 1.6, z + 1.5), (1, 0, 0), .55)
    return w


def brocken(w, n, r0, r1, lo, hi, stoffe, seed):
    R = __import__('random').Random(seed)
    for k in range(n): a = R.uniform(0, 6.28); q = R.uniform(r0, r1); s = R.uniform(lo, hi); w.lathe([(0, -s), (s * .8, -s * .6), (s, 0), (s * .75, s * .5), (0, s * .72)], stoffe[k % len(stoffe)], 10, mod=lambda b, i: 1 + .26 * S(b * 3 + k) + .12 * S(b * 7 + i)); w.objs[-1].matrix_world = w.m[-1] @ Matrix.Translation((C(a) * q, R.uniform(-.5, .3), S(a) * q)) @ Euler((R.uniform(-.4, .4), a, R.uniform(-.4, .4))).to_matrix().to_4x4()


def kreideblock():
    """Kreidebank am Bahnrand, 14 m lang, 5 m hoch: drei Kloetze, Geroell, Tang in den Fugen. Leicht, steht zu Hunderten."""
    w = Work(3373); fels(w, 131, 5.2, 3.3, 4.6, 0, 0, 64, .42, -5); fels(w, 137, 3.5, 2.6, 3.2, 1.0, 5.4, 48, .42, -5); fels(w, 139, 4.3, 2.8, 3.1, -.8, -5.6, 48, .42, -5); brocken(w, 9, 3.4, 7, .35, 1.1, ('kreide', 'kreide2', 'feuerstein'), 5)
    for k, (x, y, z) in enumerate(((.4, 5.0, .6), (1.0, 3.3, 5.2), (-.8, 4.1, -5.4))): put(w, w.lathe([(1.9, -.7), (1.7, .05), (.8, .5), (0, .62)], 'tang', 22, mod=lambda a, i: 1 + .24 * S(a * 3 + k) + .12 * S(a * 7 + i)), (x, y, z))
    return w


def kreidezahn():
    """Kreidezahn am Bahnrand, 11 m: ein Rest der alten Kueste, unten hohl gewaschen."""
    w = Work(3375); fels(w, 149, 11, 2.9, 3.4, 0, 0, 72, .45, -6); fels(w, 151, 6.2, 2.2, 2.6, 2.0, 3.9, 52, .45, -6); brocken(w, 7, 3.2, 5.6, .35, 1.0, ('kreide', 'kreide2'), 8); return w


def brandungstor():
    """Brandungstor: ein Bogen aus Kreide quer ueber der Bahn, dieselben Schichten laufen durch beide Beine. Halbe Weite 41, Scheitel 32 m, darunter 25 m frei."""
    w = Work(3319); f, band = schichten(67); pts = bogen((-43, -17, 0), (-46, 19, 1), (-25, 35, 1), (2, 34, 0), 62)[:-1] + bogen((2, 34, 0), (27, 33, -1), (44, 20, -1), (41, -17, 0), 62); N = len(pts) - 1; bm = bmesh.new(); g = []
    for i, p in enumerate(pts):
        d = (pts[min(N, i + 1)] - pts[max(0, i - 1)]).normalized(); q = V((-d.y, d.x, 0)); e = abs(i / N - .5) * 2; rx = 5.0 + 4.4 * e ** 2.2; rz = 5.6 + 4.6 * e ** 2; row = []
        for k in range(52): a = k / 52 * 2 * PI; b = p + q * C(a) * rx + V((0, 0, S(a) * rz)); row.append(bm.verts.new(p + (q * C(a) * rx + V((0, 0, S(a) * rz))) * (1 + 1.5 * f(b.y, a, p.x * .06) - (.1 if abs(b.y - 1.5) < 2 else 0))))
        g.append(row)
    for a, b in zip(g, g[1:]):
        for k in range(52): bm.faces.new((a[k], a[(k + 1) % 52], b[(k + 1) % 52], b[k]))
    bm.faces.new(g[0]); bm.faces.new(g[-1]); o = w.add(bm, 'kreide', 0); kreiden(o, band, w.r); R = w.r
    for k in range(44): x = R.uniform(-34, 36); y = 34 * (1 - (abs(x) / 46) ** 2.6) + 4.2; s = R.uniform(1.0, 2.6); put(w, w.lathe([(s, -.8), (s * 1.05, -.2), (s * .7, .35), (0, .6)], 'tang', 12, mod=lambda b, i: 1 + .22 * S(b * 3 + k) + .1 * S(b * 7)), (x, y - .5, R.uniform(-2.6, 2.6)))
    for x in (-19, -7, 5, 17): w.tube([(x, 40, 0), (x + .3, 31, .5), (x, 24.6, 0)], .05, 'tau', 4); lampe(w, x, 23.8, 0, 2.4, 'laterne', 0)
    return w


def gezeitenwerk():
    """Gezeitenwerk: zwei Schalen halten die Achse des Rads, daneben laeuft das Wasser ueber drei Becken ab. Das Rad ist ein eigenes Teil und dreht sich."""
    w = Work(3323)
    for z in (-4.4, 4.4):
        w.loft([[(a, y, z + b + (z / 4.4) * .7 * S(y * .12)) for a, b in ngon(q, 1.25, 26, 2.5)] for y, q in ((-15, 5.4), (0, 4.7), (4, 3.8), (8, 3.0), (11, 2.5), (13.2, 2.3), (14.6, 1.7), (15.2, .7))], 'muschel', 0, .05); [w.tube([(q * 3.6, -4, z * 1.31), (q * 2.6, 6, z * 1.34), (q * 1.5, 13.6, z * 1.32)], .2, 'kupfer', 7) for q in (-1, 0, 1)]; put(w, w.lathe([(1.7, -.5), (1.9, -.2), (1.9, .3), (1.2, .7), (0, .8)], 'kupfer', 30), (0, 12.4, z * 1.24), Euler((PI / 2 * (1 if z > 0 else -1), 0, 0)).to_matrix().to_4x4())
    for i, (x, y) in enumerate(((13, 5.4), (17.5, 3.0), (22, .8))): w.at(x, y, 0, 0, 0, 0); w.lathe([(1.2, -7), (1.6, -3), (3.0, -1.1), (3.6, 0), (3.7, .3), (3.3, .24), (2.6, -.5), (0, -.8)], 'muschel', 48, mod=lambda a, k: 1 + .03 * C(a * 18)); w.lathe([(3.2, 0), (0, .02)], 'cool', 30); w.pop()
    w.lathe([(6.2, -1.4), (6.6, .2), (6.0, 1.4), (4.8, 2.6), (0, 3.4)], 'muschel2', 56, mod=lambda a, i: 1 + .02 * C(a * 28)); w.objs[-1].matrix_world = w.m[-1] @ Matrix.Translation((-13, 0, 0)); [fenster(w, (-13 + C(a) * 6.35, 1.0, S(a) * 6.35), (C(a), .2, S(a)), .6) for a in (k * PI / 5 for k in range(10))]; w.at(-13, 2.4, 0); schale(w, 8.4, 3.0, 11, 1.2); w.pop()
    [pfahl(w, x, z, 1.6, -15, .42) for x in (-19, -9, 9, 16, 23) for z in (-6.4, 6.4)]; return w


def gezeitenrad():
    """Rad des Gezeitenwerks, 22 m Durchmesser, Achse z: Speichen aus Rippen, Schaufeln aus Muscheln."""
    w = Work(3329); n = 18
    for z in (-2.2, 2.2): [w.tube([(C(a) * r, S(a) * r, z) for a in (k * 2 * PI / 90 for k in range(91))], q, m, 7) for r, q, m in ((10.4, .3, 'rippe'), (8.4, .18, 'kupfer'), (2.2, .26, 'kupfer'))]
    for k in range(n):
        a = k * 2 * PI / n
        for z in (-2.2, 2.2): w.tube([(C(a) * 1.6, S(a) * 1.6, z * .6), (C(a + .06) * 6, S(a + .06) * 6, z), (C(a) * 10.4, S(a) * 10.4, z)], [.24, .16, .12], 'rippe', 7)
        flaeche(w, lambda u, v: (C(a + (v - .5) * .24) * (8.5 + 2.9 * u + 0), S(a + (v - .5) * .24 + .06 * S(u * PI)) * (8.5 + 2.9 * u), (v * 0) + (-2.1 + 4.2 * v)), 10, 12, 'muschel', .12, 'perl'); [w.tube([(C(a) * r, S(a) * r, -2.1), (C(a) * r, S(a) * r, 2.1)], .08, 'planke2', 5) for r in (8.5, 11.2)]
    put(w, w.lathe([(1.7, -3.6), (1.8, -3), (1.1, -2.7), (1.1, 2.7), (1.8, 3), (1.7, 3.6), (0, 3.7)], 'kupfer', 32), (0, 0, 0), Euler((PI / 2, 0, 0)).to_matrix().to_4x4()); return w


def fischmarkt():
    """Fischmarkt auf Floessen: drei Schwimmkoerper, Sonnensegel an schiefen Masten, Koerbe, Kisten, Netze zum Trocknen."""
    w = Work(3331); R = w.r
    for x, z, r in ((0, 0, 6.4), (-3, 11.6, 5.2), (-2.4, -11.2, 5.0)): w.at(x, 0, z); ponton(w, r, 0, 40, -1.6); w.pop(); [pfahl(w, x + C(a) * (r + .5), z + S(a) * (r + .5), R.uniform(2.6, 4.2), -13, .34) for a in (.9, 3.0, 4.9)]
    [w.box(1.7, .16, 3.2, x, .52, z, 'planke', .03) for x, z in ((-1.4, 6.6), (-1.2, -6.6))]
    for i, (x, z, h) in enumerate(((3, -2.4, 6), (-3.4, 3, 7.4), (-5.6, 11, 6.6), (1, 13.4, 5.6), (-5, -10, 6.8), (1.2, -13, 5.8))): w.tube([(x, .4, z), (x + .3, h * .5, z + .2), (x + .1, h, z)], [.17, .13, .07], 'rippe', 7); lampe(w, x + .1, h - .4, z, .95, seil=.1)
    segel(w, (3.1, 5.8, -2.4), (-3.3, 7.2, 3), (3.6, 4.0, 4.6), .9, 'segel3'); segel(w, (3.1, 5.8, -2.4), (-3.3, 7.2, 3), (-4.4, 4.6, -4.2), -.9, 'segel'); segel(w, (-5.5, 6.4, 11), (1.1, 5.4, 13.4), (-.6, 4.0, 7.4), .7, 'segel2'); segel(w, (-4.9, 6.6, -10), (1.3, 5.6, -13), (.8, 4.0, -7.6), -.7, 'segel')
    for k in range(34):
        c, r = ((0, 5), (11.6, 4), (-11.2, 4))[k % 3]; a = R.uniform(0, 6.28); q = R.uniform(.35, .8) * r; x, z = C(a) * q - (0, 3, 2.4)[k % 3], c + S(a) * q
        if k % 2: put(w, w.lathe([(.36, 0), (.56, .4), (.6, .62), (.5, .6), (0, .42)], ('planke2', 'tau')[k % 4 > 1], 16, mod=lambda b, i: 1 + .04 * C(b * 12)), (x, .5, z)); put(w, w.lathe([(.5, .5), (.36, .74), (0, .82)], ('perl', 'k_rot', 'k_tuerkis')[k % 3], 14, mod=lambda b, i: 1 + .14 * S(b * 6 + i)), (x, .5, z))
        else: w.box(R.uniform(.7, 1.2), R.uniform(.5, .9), R.uniform(.6, 1), x, .86, z, ('planke', 'planke2', 'salz')[k % 3], .05, 0, R.uniform(0, 3))
    for x, z in ((4.6, 1.6), (-6.6, 14.2), (-6, -13.6)):  # Netz zwischen zwei Stangen
        for q in (0, 3.6): w.tube([(x, .3, z + q - 1.8), (x + .1, 4.2, z + q - 1.8)], .08, 'planke2', 6)
        f = lambda u, v: (x + .35 * S(u * PI) * (1 - v), 4.1 - 3.2 * v - .7 * S(u * PI), z - 1.8 + 3.6 * u); [w.tube([f(i / 9, j / 8) for j in range(9)], .022, 'tau', 3) for i in range(10)]; [w.tube([f(i / 9, j / 8) for i in range(10)], .022, 'tau', 3) for j in range(9)]
    return w


def auslegerboot():
    """Auslegerboot, 15 m: schlanker Rumpf aus Muschelkalk ueber Rippen, zwei Schwimmer, ein grosses Segel."""
    w = Work(3343)
    def rumpf(L, b, h, y0, m, x=0): w.loft([[(x + a, y0 + c + .9 * h * abs(t) ** 3.2, t * L * .5) for a, c in ngon(max(.05, b * (1 - abs(t) ** 2.4)), h * (1 - .4 * abs(t) ** 2), 22, 2.2)] for t in (i / 15 - 1 for i in range(31))], m, 0, 0)
    rumpf(15, 1.15, .95, .3, 'muschel'); w.tube([(0, 1.0 + 1.0 * abs(t) ** 3, t * 7.3) for t in (i / 12 - 1 for i in range(25))], .1, 'kupfer', 6); [rumpf(9, .36, .34, -.05, 'segel3', x) for x in (-4.2, 4.2)]
    for z in (-2.4, 2.4): w.tube([(-4.2, .2, z), (-2, 1.5, z), (0, 1.75, z), (2, 1.5, z), (4.2, .2, z)], .12, 'planke2', 7)
    w.tube([(0, .8, .8), (.15, 6, .7), (.1, 11.6, .4)], [.17, .13, .06], 'rippe', 8); w.tube([(.1, 2.2, .7), (.5, 2.3, -6.2)], .08, 'planke2', 6); segel(w, (.12, 11.2, .4), (.12, 2.4, .7), (.5, 2.5, -6), 1.1, 'segel2'); segel(w, (.12, 10, .5), (.1, 1.6, 6.8), (.3, 2.6, 1.2), .7, 'segel'); lampe(w, 0, 2.6, -7.0, .9, seil=0)
    for z in (-3.6, -.6, 3.4): w.box(1.7, .12, .7, 0, 1.0, z, 'planke', .03)
    return w


def bakenlaterne():
    """Leuchte am Bahnrand, 4,4 m: ein Halm aus Kupferrippe, der sich ueber die Bahn neigt, daran eine Perle in einer halben Schale."""
    w = Work(3347); w.lathe([(.55, -2.6), (.5, -.2), (.42, .2), (.2, .5)], 'muschel2', 18, mod=lambda a, i: 1 + .05 * C(a * 9)); w.tube([(0, 0, 0), (-.16, 1.6, 0), (.1, 3.2, 0), (.8, 4.3, 0), (1.5, 4.35, 0)], [.13, .11, .09, .07, .05], 'rippe', 9); w.at(.7, 4.5, 0, 0, 0, -.1); schale(w, 1.5, .34, 9, 1.0, 'muschel', 'perl', .06, 40, 10); w.pop(); lampe(w, 1.35, 3.95, 0, 1.1, seil=0); [w.lathe([(.17, y), (.2, y + .06), (.17, y + .12)], 'kupfer', 12) for y in (1.0, 2.1)]; return w


def weiser_aquilaris():
    """Abzweigweiser, 12 m: drei gestaffelte Segel an einem Mast, jedes weiter in Fahrtrichtung (+x) gestreckt. Die Saeume leuchten."""
    w = Work(3353); w.lathe([(2.4, -8), (2.2, -.5), (1.9, .8), (1.1, 1.3), (.5, 1.5)], 'muschel', 40, mod=lambda a, i: 1 + .03 * C(a * 18)); w.tube([(-1.0, .6, 0), (-1.3, 6, 0), (-.9, 12.2, 0)], [.36, .28, .14], 'rippe', 10); w.tube([(-.95, 11.7, 0), (-4.6, 1.0, 0)], .06, 'tau', 5)
    for y, l, h, m in ((1.9, 5.4, 3.0, 'segel3'), (5.0, 6.9, 3.2, 'segel'), (8.3, 8.4, 3.3, 'segel3')):
        a, b, c = (-1.15, y, .1), (-1.05, y + h, .1), (l, y + h * .5, .1); segel(w, a, b, c, .55, m, 18, 18, .12)
        for p, q in ((a, c), (b, c)): w.tube([V(p).lerp(V(q), i / 12) + V((0, 0, .24 * S(i / 12 * PI))) for i in range(13)], .17, 'laterne', 8); w.tube([V(p).lerp(V(q), i / 12) + V((0, 0, -.34)) for i in range(13)], .13, 'rippe', 7)
        put(w, w.lathe([(.1, -.3), (.4, 0), (.1, .4)], 'kupfer', 14), c, Euler((0, 0, -PI / 2)).to_matrix().to_4x4())
    return w


def muschelrippe():
    """Spant der Seeroehre und der Stollen am Kuestenlauf: eine Rippe aus Muschelkalk mit Kupferader und Perlen. Halbe Breite 28, Hoehe 26."""
    w = Work(3359); g = gewoelbe(28, 26, 72); N = len(g) - 1
    w.loft([[p + n * q + V((0, 0, z)) for q, z in ((-.3, -1.25), (.25, -1.1), (.75 + .12 * C(i * PI / 3), -.55), (1.0 + .16 * C(i * PI / 3), 0), (.75 + .12 * C(i * PI / 3), .55), (.25, 1.1), (-.3, 1.25))] for i, (p, n) in enumerate(g)], 'muschel', 0, .03); w.tube([p + n * 1.12 for p, n in g], .13, 'kupfer', 7)
    for i in range(6, N - 5, 6): p, n = g[i]; put(w, w.lathe([(.62, -.1), (.66, .12), (.44, .26)], 'kupfer', 20), p + n * 1.05, hin(n)); put(w, w.lathe([(.46, .1), (.34, .4), (0, .52)], 'laterne', 16), p + n * 1.05, hin(n))
    for e in (0, N): p = g[e][0]; k = -math.copysign(1, p.x); w.at(p.x, 0, 0); w.lathe([(2.3, -3.2), (2.1, .2), (1.7, 1.2), (.9, 2.5), (0, 3.2)], 'muschel2', 30, mod=lambda a, i: 1 + .05 * C(a * 11)); w.pop()
    return w


# ================================================================ Hufeisenriff
def ast(w, p, d, l, r, tiefe, mat, spitze, flach=None, streu=.42, enden=None):
    """Verzweigte Koralle: jeder Ast teilt sich, die Spitzen sind hell. flach: alle Aeste bleiben in der Ebene mit dieser Normalen."""
    R = w.r; p, d = V(p), V(d).normalized(); q = d.cross(flach if flach else V((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-1, 1)))).normalized(); e = p + d * l; m = p.lerp(e, .5) + q * l * R.uniform(-.1, .1); w.tube([p, m, e], [r, r * .88, r * .76], mat if tiefe > 1 else spitze, 8 if r > .35 else 6 if r > .15 else 5)
    if tiefe <= 0: put(w, w.lathe([(r * .7, -r), (r * .95, 0), (0, r)], spitze, 6), e, hin(d)); return enden.append(e) if enden is not None else None
    for k in range(2 if R.random() < .72 or tiefe < 2 else 3): a = (k * 2 - 1 if k < 2 else 0) * R.uniform(streu * .6, streu * 1.35); ast(w, e - d * r * .3, (d * C(a) + q * S(a)) + V((0, .12, 0)), l * R.uniform(.72, .92), r * .72, tiefe - 1, mat, spitze, flach, streu, enden)


def knolle(w, prof, mat, n=64, seed=0, rau=.05, fein=22):
    p = seed * 1.31; return w.lathe(prof, mat, n, mod=lambda a, i: 1 + rau * S(a * 3 + p + i * .3) + rau * .5 * S(a * 7 - i * .5 + p) + rau * .28 * S(a * fein + i * 1.9))


def faecher():
    """Faecherkoralle, 18 m: zwei Faecher hintereinander, quer zur Fahrtrichtung, ihre Aeste zu einem Netz verwachsen."""
    w = Work(3401); R = w.r; knolle(w, [(5.6, -9), (5.2, -1), (4.2, 1), (2.4, 2.4), (.9, 3)], 'riff', 56, 1)
    for z, h, m, s, x in ((0, 3.5, 'k_violett', 'k_rosa', 0), (2.6, 2.7, 'k_rot', 'k_ocker', -2.6)):
        e = []; [ast(w, (x, 1.8, z), (S(a), C(a), 0), h * (1 - .16 * abs(a)), .62 - .1 * abs(a), 6, m, s, V((0, 0, 1)), .3, e) for a in (-.62, 0, .62)]; e.sort(key=lambda p: math.atan2(p.x - x, p.y))
        for a, b in zip(e, e[1:]): (w.tube([a, a.lerp(b, .5) + V((0, .12, 0)), b], .07, s, 4) if (a - b).length < 2.6 else None)
    for k in range(9): a = R.uniform(0, 6.28); q = R.uniform(2.6, 5); put(w, knolle(w, [(.3, -.4), (.8, 0), (.7, .6), (0, .9)], ('k_tuerkis', 'k_ocker', 'k_weiss')[k % 3], 18, k, .1), (C(a) * q, .6, S(a) * q))
    return w


def roehrenturm():
    """Roehrenturm, 36 m: elf Roehrenkorallen, zu einem Turm verwachsen und bewohnt. Runde Fenster, Terrassen aus Tellerkoralle, Plankton in den Schlunden."""
    w = Work(3407); R = w.r; L = [(0, 0, 3.6, 36), (4.4, 1.2, 2.7, 27), (-3.6, 3.4, 2.9, 30), (1.4, -4.8, 2.5, 23), (-4.4, -2.6, 2.6, 21), (6.2, -3.4, 1.9, 16), (3.6, 5.6, 2.0, 18), (-7.2, 1.0, 1.8, 14), (7.6, 2.6, 1.5, 10), (-2.4, -7.2, 1.7, 12), (-1.2, 7.4, 1.6, 11)]
    for j, (x, z, r, h) in enumerate(L):
        c = ('k_ocker', 'k_rosa', 'k_ocker', 'k_violett')[j % 4]; X = lambda t: x * (1 + .32 * t * t); Z = lambda t: z * (1 + .32 * t * t); n = 44; bm = bmesh.new(); g = []
        for i in range(47): t = i / 46; q = r * (1.25 - .5 * t + .42 * t ** 9 + .035 * S(t * h * 1.6 + j)); g.append([bm.verts.new((X(t) + C(a) * q * (1 + .045 * C(a * 14)), -10 * (1 - min(1, t * 9)) + h * t, Z(t) + S(a) * q * (1 + .045 * C(a * 14)))) for a in (k / n * 2 * PI for k in range(n))])
        for i, q in ((1, 1.02), (2, .78), (3, .7)): g.append([bm.verts.new((X(1) + C(a) * r * 1.17 * q, h - (i - 1) * 1.1, Z(1) + S(a) * r * 1.17 * q)) for a in (k / n * 2 * PI for k in range(n))])
        for a, b in zip(g, g[1:]):
            for k in range(n): bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
        farbig(w.add(bm, c, 0), (c, c, c, 'riff', c), j, .2); put(w, w.lathe([(r * .84, 0), (0, .3)], 'plankton', 28), (X(1), h - 2.0, Z(1)))
        for i in range(int(h / 2.6)):
            t = R.uniform(.12, .9); a = R.uniform(-1.6, 1.6) + math.atan2(z, x + 3); q = r * (1.27 - .5 * t); fenster(w, (X(t) + C(a) * q, h * t, Z(t) + S(a) * q), (C(a), 0, S(a)), R.uniform(.3, .52), ('laterne', 'plankton', 'laterne')[i % 3])
    for a, y, r in ((.2, 7.5, 5.4), (-.9, 13, 4.6), (1.1, 18, 4.4), (.1, 23, 3.8)): x, z = C(a) * 6.4, S(a) * 6.4; w.at(x, y, z); w.lathe([(.6, -2.4), (1.5, -1.2), (r * .8, -.3), (r, .1), (r * .96, .34), (r * .3, .2), (0, .25)], 'k_tuerkis', 54, mod=lambda b, i: 1 + .05 * S(b * 5 + y) + .025 * C(b * 27)); reling(w, [(C(b) * r * .9, .3, S(b) * r * .9) for b in (a + k * .28 for k in range(-6, 7))], 1.0, 3); w.pop()
    knolle(w, [(12, -9), (11.4, -.6), (9.6, 1.4), (6, 2.6), (0, 3)], 'riff', 72, 4, .07); [w.rope((C(a) * 6, 24 - 3 * k, S(a) * 6), (C(a + .7) * 13, 1.5, S(a + .7) * 13), 1.0, .06, 'tau') for k, a in enumerate((.4, -.6, 1.4))]; return w


def hirnkoralle():
    """Hirnkorallen: ein Buckel von 17 m Durchmesser und vier kleinere, von engen Windungen ueberzogen."""
    w = Work(3413)
    for j, (x, z, r, h, m) in enumerate(((0, 0, 8.6, 7.4, 'k_ocker'), (9.2, 4.6, 3.9, 3.6, 'k_tuerkis'), (-6.4, 8.6, 4.6, 4.0, 'k_rosa'), (4.6, -9.6, 3.4, 2.8, 'k_weiss'), (-9.6, -5, 2.8, 2.2, 'k_ocker'))):
        n = 260 if j == 0 else 150; rows = 104 if j == 0 else 62; T0 = [-.42 + 1.42 * i / rows for i in range(rows + 1)]; k = 3.3 if j == 0 else 3.9
        def mod(a, i, x=x, z=z, r=r, h=h, k=k): q = C(T0[i] * PI / 2) * r; X, Y, Z = C(a) * q * k, S(T0[i] * PI / 2) * h * k, S(a) * q * k; g = S(X + .8 * S(Z * .31)) * C(Y * .8 + 1) + S(Y * .9) * C(Z) + S(Z + .8 * S(X * .27)) * C(X + .5); return 1 + .20 / r * math.tanh(g * 3.2) + .05 * S(a * 3 + j) * C(T0[i] * PI / 2)
        o = put(w, w.lathe([(max(.02, C(t * PI / 2) * r), S(t * PI / 2) * h) for t in T0], m, n, mod=mod), (x, -.4, z))
    o = knolle(w, [(13.5, -8), (12.8, -1.6), (10, -.3), (0, .2)], 'riff', 96, 7, .08); farbig(o, ('riff', 'riff2', 'riff'), 5); R = w.r; bewuchs(w, [((C(a) * 10.4, -.2, S(a) * 10.4), (C(a) * .5, 1, S(a) * .5)) for a in (R.uniform(0, 6.28) for _ in range(12))], 3, .8); return w


def gebankt(o, seed, hell='riff', dunkel='riff2', ader='k_weiss'):
    """Ton nach Gesteinslagen: jede Bank hat ihren, die Grenzen fallen leicht ein und schwanken. Flecken je Flaeche sahen aus wie Tarnstoff (2PG)."""
    R = __import__('random').Random(seed * 7 + 1); bank = []; y = -44.0
    while y < 80: y += R.uniform(.8, 2.9); bank.append((y, R.random()))
    for q in o.data.polygons: c = q.center; v = c.y + 1.2 * S(c.x * .09 + seed) + 1.0 * noise.noise(c * .12) + .25 * noise.noise(c * .7); f = next(f for e, f in bank if v < e); q.material_index = MI[ader if f > .94 else dunkel if f < .36 else hell]
    return o


def riffels(w, seed, H, rx, rz, x=0.0, z=0.0, n=168, dy=.36, tief=-16):
    """Riffkalk, rundum ausgeformt: Baenke, die verschieden weit vorstehen, Kluefte, Hohlkehle am Wasser, Poren in zwei Groessen."""
    R = __import__('random').Random(seed); p = [R.uniform(0, 6.28) for _ in range(9)]; kluft = [(R.uniform(0, 6.28), R.uniform(.05, .11), R.uniform(.12, .28)) for _ in range(8)]; lx, lz = R.uniform(-.07, .07), R.uniform(-.07, .07); bank = []; y = tief - 4.0
    while y < H + 5: h = R.uniform(.7, 2.7); bank.append((y, y + h, R.uniform(-.085, .10))); y += h
    def lage(y):
        for a, b, k in bank:
            if a <= y < b: return k, min(1, min(y - a, b - y) / .34)
        return 0, 1
    bm = bmesh.new(); g = []; ys = [tief + dy * i for i in range(int((H - 1.0 - tief) / dy))] + [H - .8, H - .4, H - .12, H]
    for y in ys:
        t = max(0, y / H); oben = math.sqrt(max(.0009, 1 - max(0, (y - H + 2.2) / 2.22) ** 2)); basis = (.80 + .40 * min(1, t * 1.2) ** 1.5 - .17 * math.exp(-((y - .8) / 2.1) ** 2)) * oben + (.2 * min(1, (-1 - y) / 6) if y < -1 else 0); row = []
        for k in range(n):
            a = k / n * 2 * PI; q = 1 + .15 * S(a * 2 + p[0] + y * .03) + .08 * S(a * 3 + p[1] - y * .05) + .05 * S(a * 5 + p[2] + y * .08); o = V((C(a) * rx + seed * 3.1, y, S(a) * rz))
            for a0, b, d in kluft: e = a - a0 - .12 * S(y * .13 + a0 * 3); e = math.atan2(S(e), C(e)); q -= d * math.exp(-(e / b) ** 2) * (.35 + .65 * min(1, max(0, y + 4) / 8))
            v, rand = lage(y + 1.2 * S(a + p[4]) + .9 * noise.noise(o * .11)); q += v * rand * (.9 + .8 * noise.noise(o * .17 + V((9, 0, 0)))) - .04 * (1 - rand) + .14 * noise.fractal(o * .16, 1, 2.1, 4) + .034 * noise.noise(o * .9) + .02 * noise.noise(o * 2.1) - .11 * max(0, .40 - noise.voronoi(o * .34)[0][0]) - .07 * max(0, .36 - noise.voronoi(o * .95)[0][0])
            row.append(bm.verts.new((x + lx * y + C(a) * rx * q * basis, y, z + lz * y + S(a) * rz * q * basis)))
        g.append(row)
    for a, b in zip(g, g[1:]):
        for k in range(n): bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    bm.faces.new(g[-1]); return gebankt(w.add(bm, 'riff', 0), seed)


def riffwand():
    """Riffwand, 74 m lang und bis 25 m hoch: vier Koepfe aus gebanktem Riffkalk, unten vom Wasser eingeschnuert, oben ueberhaengend, rundum bewachsen und bewohnt. Steht laengs der Bahn, beide Seiten sind Schauseiten."""
    w = Work(3439); R = w.r; K = ((211, 17, 8.4, 12.5, 0, -26), (223, 25, 9.6, 13.5, -1.4, -6), (227, 20, 8.8, 12.5, .4, 13), (229, 13.5, 7.4, 9.5, 0, 29)); [riffels(w, sd, h, rx, rz, x, z) for sd, h, rx, rz, x, z in K]; orte = []
    for sd, h, rx, rz, x, z in K:
        for k in range(38): a = R.uniform(-1.3, 1.3) + (PI if k % 2 else 0); t = R.uniform(.1, .96); q = .80 + .40 * min(1, t * 1.2) ** 1.5; orte.append(((x + C(a) * rx * q * .99, h * t * .93, z + S(a) * rz * q * .99), (C(a), .15, S(a))))
        for k in range(9): a = R.uniform(0, 6.28); q = R.uniform(.1, .85); orte.append(((x + C(a) * rx * q, h - .4, z + S(a) * rz * q), (C(a) * .2, 1, S(a) * .2)))
    bewuchs(w, orte, 7, 1.25)
    for sd, h, rx, rz, x, z in K[:3]:
        for seite in (0, PI):
            [fenster(w, (x + C(a + seite) * rx * 1.1, h * t, z + S(a + seite) * rz * 1.1), (C(a + seite), 0, S(a + seite)), .62, 'plankton') for a, t in ((-.5, .52), (.1, .46), (.55, .55))]; y = h * .38; w.at(x + C(seite) * rx * .98, y, z); w.lathe([(.5, -1.6), (1.6, -.6), (3.4, -.1), (3.6, .12), (3.4, .28), (1.2, .18), (0, .2)], 'k_tuerkis', 48, mod=lambda b, i: 1 + .05 * S(b * 5 + sd) * min(1, i / 2)); reling(w, [(C(b + seite) * 3.3, .26, S(b + seite) * 3.3) for b in (-1.3 + k * .26 for k in range(11))], 1.0, 3); w.pop()
    return w


def riffstock():
    """Riffkopf am Bahnrand, 5 m hoch: zwei Koepfe, dicht bewachsen. Leicht, steht zu Hunderten."""
    w = Work(3441); R = w.r; K = ((233, 4.6, 2.9, 4.0, 0, 0), (239, 3.2, 2.2, 2.9, .8, 5.0)); [fels(w, sd, h, rx, rz, x, z, 64, .38, -5, 'riff') for sd, h, rx, rz, x, z in K]; orte = []
    for sd, h, rx, rz, x, z in K:
        for k in range(8): a = R.uniform(0, 6.28); q = R.uniform(.2, .9); orte.append(((x + C(a) * rx * q, h - .25, z + S(a) * rz * q), (C(a) * .3, 1, S(a) * .3)))
        for k in range(5): a = R.uniform(-1.8, 1.8); t = R.uniform(.35, .9); orte.append(((x + C(a) * rx * 1.05, h * t, z + S(a) * rz * 1.05), (C(a), .2, S(a))))
    bewuchs(w, orte, 31, .62); return w


def riffbusch():
    """Kleiner Korallengarten am Bahnrand, 4,5 m: ein Faecher, ein Teller, Rohre und Knollen auf einem flachen Sockel."""
    w = Work(3443); R = w.r; farbig(knolle(w, [(3.6, -4), (3.4, -.4), (2.4, .4), (0, .7)], 'riff', 40, 3, .12), ('riff', 'riff2'), 4); e = []; [ast(w, (.2, .4, -.8), (S(a), C(a), 0), 1.05, .2, 5, 'k_violett', 'k_rosa', V((0, 0, 1)), .3, e) for a in (-.5, 0, .5)]
    bewuchs(w, [((C(a) * q, .5, S(a) * q), (C(a) * .4, 1, S(a) * .4)) for a, q in ((R.uniform(0, 6.28), R.uniform(1.2, 2.9)) for _ in range(11))], 37, .8); return w


rauh = lambda o: poren(o, .8) + .045 * (1 if (o.y * .55 + 1.1 * noise.noise(o * .12)) % 1 > .42 else -1) * min(1, abs((o.y * .55 + 1.1 * noise.noise(o * .12)) % 1 - .42) * 5) + .035 * noise.noise(o * .9) + .02 * noise.noise(o * 2.2)  # Baenke, Koernung (2PG)


def riffbogen():
    """Riffbogen quer ueber der Bahn: ein gewachsener Bogen, von Geweihkorallen, Tellern und Leuchtplankton besetzt. Halbe Weite 41, Scheitel 31 m, darunter 24 m frei."""
    w = Work(3419); R = w.r; pts = bogen((-41, -16, 0), (-47, 24, -2), (-19, 33, -1), (0, 31.5, 0), 168)[:-1] + bogen((0, 31.5, 0), (21, 30, 1), (45, 25, 2), (42, -16, 0), 168); N = len(pts) - 1; bm = bmesh.new(); g = []; n = 118
    for i, p in enumerate(pts):
        d = (pts[min(N, i + 1)] - pts[max(0, i - 1)]).normalized(); q = V((-d.y, d.x, 0)); e = abs(i / N - .5) * 2; r = 3.3 + 4.9 * e ** 2.4
        g.append([bm.verts.new(p + (q * C(a) + V((0, 0, S(a) * 1.1))) * r * rauh(p + (q * C(a) + V((0, 0, S(a) * 1.1))) * r)) for a in (k / n * 2 * PI for k in range(n))])
    for a, b in zip(g, g[1:]):
        for k in range(n): bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    bm.faces.new(g[0]); bm.faces.new(g[-1]); gebankt(w.add(bm, 'riff', 0), 11); orte = []
    for k in range(96):
        i = R.randint(36, N - 36); p = pts[i]; d = (pts[i + 1] - pts[i - 1]).normalized(); q = V((-d.y, d.x, 0)); q = q if q.y > 0 or abs(p.x) > 30 else -q; e = abs(i / N - .5) * 2; r = 3.3 + 4.9 * e ** 2.4; a = R.uniform(-1.0, 1.0); o = (q * C(a) + V((0, 0, S(a)))).normalized()
        orte.append((p + o * r * .95, o))
    bewuchs(w, orte, 13, 1.35)
    for x in (-24, -15, -6, 4, 13, 23): y = 31.6 - .0062 * x * x - 4.2; h = R.uniform(1.6, 3.4); w.tube([(x, y + 2, 0), (x + .2, y - h * .5, .1), (x, y - h, 0)], .06, 'tang', 5); put(w, w.lathe([(0, .5), (.7, .3), (.95, -.2), (.7, -.35), (0, -.2)], 'plankton', 22, mod=lambda a, i: 1 + .05 * C(a * 8)), (x, y - h - .4, 0)); [w.tube([(x + C(a) * .7, y - h - .6, S(a) * .7), (x + C(a) * .8, y - h - 1.6, S(a) * .8), (x + C(a) * .5, y - h - 2.6, S(a) * .5)], [.06, .04, .015], 'k_rosa', 4) for a in (j * PI / 3 for j in range(6))]
    return w


def roehren():
    """Roehrenkorallen, 15 m: eine Gruppe wie Orgelpfeifen, jede am Rand ausgestellt, im Schlund glimmt es. Steht dicht an der Bahn."""
    w = Work(3431); R = w.r
    for j in range(13):
        a = j * 2.4; d = .95 * math.sqrt(j) * 1.25; h = R.uniform(4.5, 15) * (1.05 - .045 * j); r = R.uniform(.55, 1.15); c = ('k_violett', 'k_rosa', 'k_violett', 'k_ocker', 'k_rosa')[j % 5]; n = 30; x, z = C(a) * d, S(a) * d; lx, lz = C(a) * .16 + R.uniform(-.05, .05), S(a) * .16 + R.uniform(-.05, .05); bm = bmesh.new(); g = []
        for i in range(24): t = i / 23; y = -5 + (h + 5) * t; q = r * (1.18 - .34 * t + .42 * t ** 10) * (1 + .05 * S(y * 2.1 + j)); g.append([bm.verts.new((x + lx * max(0, y) * (.6 + .4 * t) + C(b) * q * (1 + .06 * C(b * 9)), y, z + lz * max(0, y) * (.6 + .4 * t) + S(b) * q * (1 + .06 * C(b * 9)))) for b in (k / n * 2 * PI for k in range(n))])
        X, Z = x + lx * h, z + lz * h; [g.append([bm.verts.new((X + C(b) * r * 1.2 * q, h - dy, Z + S(b) * r * 1.2 * q)) for b in (k / n * 2 * PI for k in range(n))]) for dy, q in ((.05, .84), (.6, .68), (1.5, .6))]
        for u, v in zip(g, g[1:]):
            for k in range(n): bm.faces.new((u[k], u[(k + 1) % n], v[(k + 1) % n], v[k]))
        w.add(bm, c, 0); put(w, w.lathe([(r * .74, 0), (0, .12)], 'plankton', 18), (X, h - 1.45, Z))
    farbig(knolle(w, [(5.4, -5), (5.0, -.5), (3.6, .5), (0, .9)], 'riff', 48, 2, .1), ('riff', 'riff2'), 3); bewuchs(w, [((C(a) * 4.2, .2, S(a) * 4.2), (C(a), .7, S(a))) for a in (R.uniform(0, 6.28) for _ in range(9))], 21, .7); return w


def korallenhaus():
    """Korallenhaus, 12 m: fuenf Knollen, ineinander gewachsen, mit runden Tueren und Fenstern, Teller als Vordaecher, Rauchroehren obenauf."""
    w = Work(3433); R = w.r; K = [(0, 0, 4.6, 7.6, 'k_rosa'), (4.6, 4.4, 3.4, 5.2, 'k_ocker'), (3.6, -5.0, 3.6, 6.0, 'k_weiss'), (-4.4, 3.8, 3.2, 9.6, 'k_rosa'), (-4.0, -4.4, 3.0, 4.6, 'k_ocker')]
    for j, (x, z, r, h, m) in enumerate(K):
        put(w, knolle(w, [(r * 1.0, -6), (r * 1.08, 0), (r * 1.1, h * .22), (r, h * .5), (r * .74, h * .8), (r * .4, h * .97), (r * .3, h * 1.02), (r * .22, h * .96)], m, 128, j, .05, 47), (x, 0, z)); farbig(w.objs[-1], (m, m, m, 'riff'), j + 3, .3); a0 = math.atan2(z, x + 2) if j else 0; q = r * 1.09
        if j < 3: w.at(x + C(a0) * q, 1.5, z + S(a0) * q, 0, -a0, 0); w.lathe([(1.2, -.4), (1.3, .15), (1.02, .3), (.96, 0)], 'k_tuerkis', 26); w.objs[-1].matrix_world = w.m[-1] @ Euler((0, 0, -PI / 2)).to_matrix().to_4x4(); w.lathe([(1.0, .02), (0, .1)], 'laterne', 20); w.objs[-1].matrix_world = w.m[-1] @ Euler((0, 0, -PI / 2)).to_matrix().to_4x4(); w.lathe([(.3, -.7), (.9, -.2), (2.2, .1), (2.1, .28), (0, .2)], 'k_tuerkis', 36, mod=lambda b, i: 1 + .06 * S(b * 5 + j)); w.objs[-1].matrix_world = w.m[-1] @ Matrix.Translation((.6, 2.0, 0)); w.pop()
        for k in range(6): a = a0 + R.uniform(-1.9, 1.9); t = R.uniform(.35, .72); e = r * (1.12 - .62 * max(0, t - .25)); (fenster(w, (x + C(a) * e, h * t, z + S(a) * e), (C(a), .3, S(a)), R.uniform(.26, .5), ('laterne', 'laterne', 'plankton')[k % 3]) if k or j else None)
        put(w, w.lathe([(r * .2, 0), (0, .15)], 'plankton', 16), (x, h * .98, z))
    knolle(w, [(10.6, -8), (10.2, -.4), (8.6, .7), (0, 1)], 'riff', 72, 3, .06); [ast(w, (C(a) * 8.6, .3, S(a) * 8.6), (C(a) * .5, 1, S(a) * .5), 1.3, .26, 3, ('k_rot', 'k_violett')[k % 2], 'k_weiss', None, .5) for k, a in enumerate((1.0, 2.3, 3.2, 4.4, 5.4))]
    [w.tube([(7.4, .4, z), (7.6, 3.4, z * 1.02)], .1, 'planke2', 6) for z in (-7, 0, 7)]; [w.rope((7.6, 3.3, a), (7.6, 3.3, b), .5, .04, 'tau') for a, b in ((-7, 0), (0, 7))]; [lampe(w, 7.6, 2.4 - .3 * (abs(z) % 3), z, .8, 'plankton', .3) for z in (-5, -2.5, 2.5, 5)]; return w


def tischkoralle():
    """Tischkorallen, 7 m: drei Teller auf gedrehten Fuessen, jeder Rand ausgefranst."""
    w = Work(3449)
    for j, (x, z, r, h, m) in enumerate(((0, 0, 6.4, 5.4, 'k_ocker'), (4.8, 3.6, 4.2, 3.2, 'k_tuerkis'), (-4.6, 3.0, 4.8, 7.0, 'k_rosa'))): w.at(x, 0, z, .05 * (j - 1), j, .06 * (1 - j)); w.lathe([(1.8, -6), (1.3, 0), (.8, h * .5), (1.1, h * .82), (2.2, h * .93), (r * .7, h), (r, h + .34), (r * .985, h + .5), (r * .6, h + .3), (0, h + .14)], m, 110, mod=lambda a, i: 1 + (.055 * S(a * 6 + j) + .035 * S(a * 13 + 2 * j) + .025 * C(a * 41)) * min(1, i / 5) + (.09 * S(a * 4 + i) if i < 4 else 0)); w.pop()
    knolle(w, [(8.4, -7), (8, -.8), (5, .3), (0, .5)], 'riff', 48, 9, .08); return w


def tribuene():
    """Brandungstribuene, 34 m lang: fuenf Stufen auf Pfaehlen, drei Kammmuscheln aus Koralle als Dach, blickt nach +x. Sitze: Stufe k bei x = 3.4 - 2.1 k, y = 6.2 + 1.2 k."""
    w = Work(3457); L = 17
    for k in range(5): x, y = 3.4 - 2.1 * k, 5.6 + 1.2 * k; w.box(2.3, .5, L * 2, x, y, 0, ('planke', 'planke2')[k % 2], .06); w.box(.5, .42, L * 2 - .6, x - .5, y + .46, 0, 'k_weiss', .1); [w.beam((x - 1, y - .2, z), (x - 1, y - 1.5, z), .22, .22, 'planke2') for z in range(-16, 17, 4)]
    for z in range(-16, 17, 4): [pfahl(w, x, z, 5.4 + (0 if x > 0 else 4.4), -15, .4, .06) for x in (3.8, -5.6)]; w.beam((3.8, 1.5, z), (-5.6, 7.4, z), .24, .24, 'planke2'); w.beam((3.8, 5.0, z), (-5.6, .8, z), .2, .2, 'planke2')
    for z, m in ((-11.4, 'k_rosa'), (0, 'k_weiss'), (11.4, 'k_ocker')): w.at(-8.4, 13.2, z, 0, 0, .14); schale(w, 13.6, 4.2, 13, .62, m, 'k_weiss', .34, 74, 22, .3); w.pop(); [w.tube([(-7.6, 9.8, z + q), (-8.4, 14, z + q * .8), (-5.6, 17.0, z + q * .5)], [.42, .32, .18], 'k_tuerkis', 10) for q in (-3, 3)]; [lampe(w, 3.6 + .4 * C(q), 17.4 - .06 * q * q, z + q, 1.2, 'plankton', .9) for q in (-4, -1.4, 1.4, 4)]
    reling(w, [(4.6, 5.9, z) for z in range(-16, 17, 2)], 1.1, 4); [w.box(1.1, .2, 2.6, 5.4 + .5 * i, 5.0 - .62 * i, -13, 'planke', .04) for i in range(9)]
    for z in (-15, -5, 5, 15): w.tube([(4.8, 5.8, z), (4.9, 9.4, z), (4.7, 11.6, z)], [.12, .09, .05], 'planke2', 7); segel(w, (4.7, 11.4, z), (4.8, 8.6, z), (4.9, 9.6, z + 3.6), .3, ('segel2', 'segel3')[z % 2 if z > 0 else 0], 8, 8)
    return w


def quallenlampe():
    """Leuchte am Riff, 5 m: ein Korallenstiel, daran eine glimmende Glocke mit Fangarmen, wie eine Qualle im Wasser."""
    w = Work(3461); knolle(w, [(.8, -2.8), (.72, -.2), (.5, .3), (.2, .6)], 'riff', 20, 2, .09); w.tube([(0, 0, 0), (-.3, 1.8, .1), (.1, 3.6, 0), (.9, 4.7, 0), (1.5, 4.9, 0)], [.2, .16, .12, .09, .05], 'k_rot', 9); w.tube([(-.2, 2.2, .1), (-.7, 3.0, .3), (-.8, 3.8, .3)], [.11, .08, .05], 'k_rot', 7); w.at(1.5, 4.55, 0); w.lathe([(0, .5), (.45, .4), (.78, .08), (.86, -.26), (.7, -.36), (.4, -.2), (0, -.12)], 'plankton', 30, mod=lambda a, i: 1 + .05 * C(a * 10)); w.lathe([(.5, .4), (.8, .1), (.89, -.2)], 'k_rosa', 12, 0, 2 * PI, 0, lambda a, i: 1.0)
    for j in range(8): a = j * PI / 4; w.tube([(C(a) * .66, -.3, S(a) * .66), (C(a) * .78, -.95, S(a) * .78), (C(a + .3) * .5, -1.7 - .3 * (j % 2), S(a + .3) * .5)], [.05, .035, .012], 'k_rosa', 5)
    w.pop(); return w


def weiser_reef():
    """Abzweigweiser am Riff, 11 m: drei Fluegel aus Tellerkoralle, die in Fahrtrichtung (+x) wachsen, ihr Rand glimmt."""
    w = Work(3463); knolle(w, [(2.6, -8), (2.3, -.4), (1.8, .8), (1.0, 2.4), (.8, 6), (.9, 9.6), (.3, 10.4)], 'riff', 40, 5, .09)
    for i, (y, l, m) in enumerate(((2.6, 5.4, 'k_rot'), (5.4, 6.8, 'k_ocker'), (8.3, 8.2, 'k_rot'))):
        h = 1.5; f = lambda u, v: (-1.2 + (l + 1.2) * v, y + h * (u - .5) * 2 * (1 - v ** 1.6) + .3 * S(v * 3), .5 * C((u - .5) * PI) * (1 - v) + .16 * S(u * 22) * v * (1 - v)); flaeche(w, f, 26, 26, m, .3, 'k_weiss')
        for u in (0, 1): w.tube([V(f(u, j / 14)) + V((0, 0, .16)) for j in range(15)], .19, 'plankton', 8)
        put(w, w.lathe([(.1, -.3), (.42, 0), (.1, .4)], 'plankton', 14), f(.5, 1), Euler((0, 0, -PI / 2)).to_matrix().to_4x4())
    [ast(w, (C(a) * 1.4, .4, S(a) * 1.4), (C(a), 1, S(a)), .8, .2, 3, 'k_violett', 'k_rosa', None, .5) for a in (1.4, 2.8, 4.4)]; return w


def korallenrippe():
    """Spant der Roehren am Hufeisenriff: Koralle ist um einen Ring gewachsen, dazwischen glimmt Plankton. Halbe Breite 28, Hoehe 26."""
    w = Work(3467); R = w.r; g = gewoelbe(28, 26, 90); N = len(g) - 1; q = lambda i, a: 1 + .14 * S(a * 2 + i * .5) + .1 * S(a * 4 - i * .8) + .05 * S(a * 7 + i * 1.7)
    w.loft([[p + n * (.45 + .72 * C(a) * q(i, a)) + V((0, 0, 1.05 * S(a) * q(i, a))) for a in (k / 18 * 2 * PI for k in range(18))] for i, (p, n) in enumerate(g)], 'riff', 0, 0)
    for i in range(5, N - 4, 3):
        p, n = g[i]; z = R.uniform(-.6, .6); o = p + n * .9 + V((0, 0, z)); k = i % 4
        if k == 0: put(w, w.lathe([(.62, -.1), (.7, .2), (.4, .5), (0, .56)], 'plankton', 18), o, hin(n))
        elif k == 1: ast(w, o, n + V((0, 0, z)), .62, .16, 2, ('k_rot', 'k_violett')[i % 2], 'k_weiss', None, .6)
        elif k == 2: put(w, w.lathe([(.2, -.4), (.5, 0), (R.uniform(.9, 1.4), .2), (0, .24)], ('k_ocker', 'k_tuerkis')[i % 2], 22, mod=lambda b, j: 1 + .07 * S(b * 5 + i)), o, hin(n))
        else: put(w, knolle(w, [(.3, -.3), (.62, 0), (.5, .4), (0, .56)], ('k_rosa', 'k_weiss')[i % 2], 16, i, .1), o, hin(n))
    for e in (0, N): p = g[e][0]; w.at(p.x, 0, 0); knolle(w, [(2.7, -3.4), (2.4, .2), (1.9, 1.5), (1.0, 2.8), (0, 3.4)], 'riff2', 32, e, .1); w.pop()
    return w


# ================================================================ Erzaehlorte auf leerem Land (2PC, 31.12.2026)
def schneckenhof():
    """Schneckenhof: ein Gehaeuse von 17 m, vom Sturm an Land geworfen. Eine Familie des Gezeitenvolks hat eine Wand in die Muendung gezogen, Fenster hineingebohrt und bleibt."""
    w = Work(3461); R = w.r; b = math.log(1.72) / (2 * PI); t1 = 9.5 * PI; rk, ro = 4.5, 4.7; m = V((-2.6, 7.0, -.6)); ax = V((-.18, .1, 1)).normalized(); ex = V((1, 0, .18)).normalized(); ey = ax.cross(ex).normalized()
    def ort(t, f, k=1.0):
        q = math.exp(b * (t - t1)); rad = ex * C(t) + ey * S(t); rho = ro * q * k * (1 + .035 * abs(S(f * 6)) + .022 * S(t * 26) + .012 * S(t * 61 + f * 2) + .05 * max(0, C(f - .5)) ** 8); return m + rad * rk * q + ax * (4.4 * q - 3.4) + (rad * C(f) + ax * S(f)) * rho
    nt, nf = 330, 44; bm = bmesh.new(); g = [[bm.verts.new(ort(t1 - 7.6 * PI * (1 - i / nt), j / nf * 2 * PI)) for j in range(nf)] for i in range(nt + 1)]
    for i, (a, c) in enumerate(zip(g, g[1:])):
        k = noise.noise(V((i * .11, 0, 3))) + .5 * noise.noise(V((i * .47, 2, 3)))  # Anwachsstreifen laufen um das ganze Gewinde, Flecken je Flaeche saehen aus wie Pixel
        for j in range(nf): bm.faces.new((a[j], c[j], c[(j + 1) % nf], a[(j + 1) % nf])).material_index = MI['muschel2' if k > .16 else 'perl' if k < -.34 else 'muschel']
    w.add(bm, None, 0); lippe = [ort(t1, f, 1.0) for f in (k / 48 * 2 * PI for k in range(49))]; w.tube(lippe, .3, 'perl', 8); w.tube([p + V((.16, 0, 0)) for p in lippe], .12, 'kupfer', 6)
    for k in range(17): t = t1 - .4 - k * .42; p, o = ort(t, .55), (ort(t, .55) - ort(t, .55, .4)).normalized(); q = math.exp(b * (t - t1)); put(w, w.lathe([(.55 * q, -.3), (.42 * q, .35 * q), (.2 * q, .95 * q), (0, 1.35 * q)], 'muschel2', 12), p, hin(o))
    # Wand in der Muendung: Rippen, Tuer, Fenster
    c0 = sum((V(p) for p in lippe[:-1]), V()) / 48; wand = lambda q, x: [tuple(c0 + (V(p) - c0) * q + V((x, 0, 0))) for p in lippe[:-1]]; w.loft([wand(.97, -.75), wand(.97, -.45)], 'perl', 0, .03)
    for f in (.35, 1.0, 1.65, 2.3, 2.95): p, q = V(wand(.96, -.3)[int(f / (2 * PI) * 48) % 48]), V(wand(.96, -.3)[int((2 * PI - f) / (2 * PI) * 48) % 48]); w.beam(p, q, .16, .2, 'rippe', .03)
    tuer = V((c0.x + .1, 2.0, c0.z + .5)); w.slab([(1.05 * C(a), 1.5 * S(a) * (1.25 if S(a) > 0 else 1)) for a in (k / 24 * 2 * PI for k in range(24))], .26, 'planke2', .04, Matrix.Translation(tuer) @ Euler((0, PI / 2, 0)).to_matrix().to_4x4()); w.tube([tuer + V((.1, 1.6 * S(a) * (1.25 if S(a) > 0 else 1), 1.15 * C(a))) for a in (k / 30 * 2 * PI for k in range(31))], .14, 'kupfer', 7)
    for y, z, r in ((4.4, -1.9, .72), (4.7, 1.7, .6), (5.9, -.1, .8), (2.4, -2.5, .5)): fenster(w, (c0.x - .3, y - .3, c0.z + z), (1, 0, 0), r)
    for t, f, r in ((t1 - 1.2, .1, .62), (t1 - 1.9, .7, .55), (t1 - 2.5, .1, .6), (t1 - 3.3, .55, .5), (t1 - 4.3, .2, .42), (t1 - 5.4, .5, .34), (t1 - 1.6, 1.25, .5), (t1 - 7.0, .4, .28)): p = ort(t, f); fenster(w, p, (p - ort(t, f, .5)), r)
    # Steg, Treppe, Netze, Laternen
    [w.box(4.6, .16, .62, 4.4 + c0.x, .95 + R.uniform(-.02, .02), c0.z - 3.2 + i * .68, ('planke', 'planke2')[i % 2], .03) for i in range(10)]; [pfahl(w, c0.x + x, c0.z + z, 1.0 if x < 6 else 2.4, -5, .24) for x in (2.4, 6.5) for z in (-3.3, 0, 3.1)]
    for i in range(5): w.box(.62, .14, 2.2, c0.x + 6.9 + i * .52, .7 - i * .24, c0.z, 'planke', .03)
    for z in (-3.3, 3.1): w.rope((c0.x + 6.5, 2.2, c0.z + z), (c0.x + 2.4, 2.4, c0.z + z), .2, .05, 'tau', 7)
    [lampe(w, c0.x + 6.5, 2.0, c0.z + z, .8, seil=0) for z in (-3.3, 3.1)]; lampe(w, c0.x + .7, 4.2, c0.z + .5, .9)
    for x, z, h in ((5.6, -9.0, 5.2), (4.8, -13.4, 4.6), (1.4, -11.4, 4.9)): pfahl(w, x, z, h, -5, .2)
    N = [V((5.6, 5.0, -9.0)), V((4.8, 4.4, -13.4)), V((1.4, 4.7, -11.4))]
    for a, c in ((N[0], N[1]), (N[1], N[2])):
        seile = [[a.lerp(c, u) - V((0, v * 3.2 + .7 * 4 * u * (1 - u) * (1 - .3 * v), .25 * S(v * 3 + u * 5))) for u in (i / 13 for i in range(14))] for v in (i / 8 for i in range(9))]; [w.tube(s, .03, 'tau', 4) for s in seile]; [w.tube([s[i] for s in seile], .025, 'tau', 4) for i in range(0, 14)]; [put(w, w.lathe([(0, .2), (.17, .1), (.17, -.1), (0, -.2)], 'segel3', 10), seile[0][i]) for i in (2, 5, 8, 11)]
    segel(w, (c0.x + 1.0, 8.2, c0.z - 3.4), (c0.x + 6.4, 4.9, c0.z - 4.6), (c0.x + 5.8, 4.9, c0.z + 4.2), -1.1, 'segel3', 20, 20); [w.tube([(c0.x + x, -3, c0.z + z), (c0.x + x, 5.0, c0.z + z)], .12, 'planke2', 7) for x, z in ((6.4, -4.6), (5.8, 4.2))]
    w.tube([(-3.4, 11.6, -1.6), (-3.4, 14.4, -1.7), (-3.9, 15.0, -1.8)], .3, 'kupfer', 12); w.lathe([(0, 0), (.6, 0), (.5, .3), (0, .5)], 'patina', 14); w.objs[-1].matrix_world = Matrix.Translation((-4.0, 15.1, -1.8))
    for i in range(13): a = R.uniform(-1.6, 1.8); d = R.uniform(8, 12); q = R.uniform(.4, 1.3); put(w, knolle(w, [(.8 * q, -.8 * q), (1.15 * q, -.1 * q), (1.0 * q, .4 * q), (.55 * q, .68 * q), (0, .74 * q)], ('kreide2', 'riff', 'kreide')[i % 3], 30, i, .13, 11), (C(a) * d - 1, .1, S(a) * d * 1.2), Matrix.Rotation(i, 4, 'Y'))
    for k in range(18): a = R.uniform(0, 6.28); p = ort(t1 - R.uniform(0, 2.2), PI + R.uniform(-1.2, 1.2)); w.tube([p, p + V((R.uniform(-.2, .5), -.8, R.uniform(-.3, .3))), p + V((R.uniform(-.3, .8), -1.9, R.uniform(-.5, .5)))], [.09, .07, .03], 'tang', 5)
    return w


def bergefloss():
    """Bergefloss: im Tretrad laufen zwei Leute und heben die Glocke. An Deck liegt, was sie aus der versunkenen Stadt geholt haben: Saeulentrommeln, Kruege, ein Ring, der noch leuchtet."""
    w = Work(3463); R = w.r; ponton(w, 8.4, 0, 72, -3.4); w.at(-1.2, 0, 11.4); ponton(w, 4.6, 0, 48, -3.0); w.pop(); [w.box(3.0, .16, .6, -.8, .62, 7.0 + i * .66, 'planke', .03) for i in range(3)]
    # Bock und Ausleger, zur Bahn geneigt
    for q in (-1, 1): w.tube([(-3.6, .4, q * 3.6 - 1), (-1.0, 7.4, q * 2.0 - 1), (1.0, 12.6, q * .5 - 1)], [.4, .34, .26], 'planke2', 12); w.tube([(4.4, .4, q * 3.0 - 1), (2.8, 6.4, q * 1.8 - 1), (1.2, 12.4, q * .5 - 1)], [.34, .3, .24], 'planke2', 12); w.beam((-1.6, 5.4, q * 2.4 - 1), (3.1, 5.4, q * 2.0 - 1), .24, .28, 'planke', .04); w.tube([(-.9, 7.2, q * 1.9 - 1), (3.6, 10.6, q * .9 - 1), (8.8, 14.0, -1)], .2, 'planke2', 10)
    [w.lathe([(.42, -.2), (.5, 0), (.42, .2)], 'kupfer', 14) for _ in range(1)]; w.objs[-1].matrix_world = Matrix.Translation((1.1, 12.5, -1)) @ hin((.2, 1, 0))
    put(w, w.lathe([(.25, -.22), (.95, -.22), (.8, 0), (.95, .22), (.25, .22)], 'kupfer', 30), (8.8, 13.6, -1), hin(V((0, 0, 1)))); w.tube([(8.6, 14.0, -1), (4, 12.6, -1), (.4, 9.0, -1), (-2.0, 4.9, -1)], .09, 'tau', 6)
    # Tretrad
    c = V((-2.6, 4.7, -1)); r = 3.7
    for q in (-1, 1): w.tube([c + V((C(a) * r, S(a) * r, q * 1.1)) for a in (k / 60 * 2 * PI for k in range(61))], .2, 'planke2', 8); [w.beam(c + V((0, 0, q * 1.1)), c + V((C(a) * r, S(a) * r, q * 1.1)), .16, .2, 'planke', .03) for a in (k * PI / 4 for k in range(8))]
    [w.box(.72, .12, 2.3, c.x + C(a) * (r - .12), c.y + S(a) * (r - .12), c.z, ('planke', 'planke2')[k % 2], .02, rz=a + PI / 2) for k, a in enumerate(k / 32 * 2 * PI for k in range(32))]; put(w, w.lathe([(0, -2.0), (.42, -2.0), (.42, 2.0), (0, 2.0)], 'kupfer', 16), c, hin(V((0, 0, 1)))); [w.tube([c + V((C(a) * .5, S(a) * .5, z)) for a in (k / 16 * 2 * PI for k in range(17))], .09, 'tau', 5) for z in (-1.7 + .18 * i for i in range(5))]
    # Glocke am Seil, nass, mit Bullaugen
    g = V((8.9, 4.4, -1)); w.tube([(9.6, 13.7, -1), (9.3, 10, -1), (g.x, g.y + 3.7, -1)], .09, 'tau', 6); put(w, w.lathe([(1.95, -2.1), (2.2, -2.1), (2.25, -1.8), (2.05, -1.6), (1.9, 0), (1.7, 1.3), (1.2, 2.3), (.5, 2.8), (.3, 3.2), (0, 3.25)], 'patina', 56, mod=lambda a, i: 1 + .008 * S(9 * a + i)), g); [put(w, w.lathe([(rr - .02, -.12), (rr + .1, -.08), (rr + .1, .08), (rr - .02, .12)], 'kupfer', 52), g + V((0, y, 0))) for y, rr in ((-1.5, 2.03), (.1, 1.89), (1.5, 1.62))]
    for a in (0, 1.05, 2.1, 3.14, 4.2, 5.24): fenster(w, g + V((C(a) * 1.94, -.65, S(a) * 1.94)), (C(a), 0, S(a)), .36, 'plankton' if a < 4 else 'laterne')
    for k in range(3): a = k * 2.1 + .4; w.tube([g + V((C(a) * 1.2, 2.3, S(a) * 1.2)), g + V((0, 3.9, 0))], .07, 'kupfer', 5)
    for k in range(16): a = R.uniform(0, 6.28); w.tube([g + V((C(a) * 2.15, -2.0, S(a) * 2.15)), g + V((C(a) * 2.2, -2.6, S(a) * 2.2)), g + V((C(a) * 2.1 + .1, -3.0 - R.random(), S(a) * 2.1))], [.08, .06, .02], 'tang', 5)
    # Fundstuecke
    for x, z, h, t, u in ((3.2, 4.6, 1.5, .0, 1.5), (4.9, 3.4, 1.2, .5, 1.5), (3.8, 6.0, 1.0, 1.1, .0)): w.at(x, .55 + (1.0 if u > 1 else .5), z, 0, t, u); w.lathe([(0, -h), (1.0, -h), (1.06, -h + .1), (1.0, 0), (1.06, h - .1), (1.0, h), (0, h)], 'kreide', 48, mod=lambda a, i: 1 - (.055 * abs(S(9 * a)) if 1 < i < 5 else 0)); w.pop()
    krug = [(0, 0), (.24, 0), (.5, .5), (.54, .9), (.36, 1.35), (.18, 1.5), (.18, 1.75), (.28, 1.85), (.18, 1.86), (0, 1.7)]
    for x, z, t in ((-5.6, 3.6, 0), (-4.8, 4.5, 0), (-5.9, 4.8, 0), (-3.9, 5.4, 1.45), (-5.2, 5.8, 0)): w.at(x, .5 + (.5 if t else 0), z, 0, x, t); w.lathe(krug, 'segel3' if x < -5 else 'muschel2', 24); [w.tube([(q * .3, 1.35, 0), (q * .58, 1.5, 0), (q * .22, 1.72, 0)], .06, 'muschel2', 6) for q in (-1, 1)]; w.pop()
    w.at(1.0, 1.9, 5.8, .25, .5, 1.25); w.lathe([(1.15, -.2), (1.5, -.24), (1.62, 0), (1.5, .24), (1.15, .2), (1.08, 0), (1.15, -.2)], 'patina', 54); w.tube([(C(a) * 1.36, .25, S(a) * 1.36) for a in (k / 40 * 2 * PI for k in range(41))], .07, 'plankton', 6); [w.box(.3, .5, .3, C(a) * 1.62, 0, S(a) * 1.62, 'kupfer', .05, ry=-a) for a in (k * PI / 5 for k in range(10))]; w.pop()
    # zweites Floss: Dach aus Segel, Kisten, Laternen
    for x, z in ((-4.2, 9.4), (1.8, 9.4), (-4.2, 13.6), (1.6, 13.4)): w.tube([(x, .4, z), (x, 4.0, z)], .11, 'planke2', 7); lampe(w, x, 3.4, z, .75)
    flaeche(w, lambda u, v: (-4.4 + 6.4 * u, 4.1 - 1.0 * 4 * u * (1 - u) * 4 * v * (1 - v) + .1 * S(u * 9), 9.2 + 4.6 * v), 22, 18, 'segel2', .06, 'segel'); [w.box(s, s * .8, s, x, .5 + s * .4, z, m, .05, ry=t) for x, z, s, m, t in ((-3.2, 12.6, 1.1, 'planke2', .2), (-2.2, 13.4, .9, 'segel3', .7), (-.2, 13.2, 1.0, 'planke', -.3), (-3.0, 10.6, .8, 'muschel2', .5))]
    reling(w, [(C(a) * 8.0, .45, S(a) * 8.0) for a in (1.9 + k * .27 for k in range(9))], 1.1, 3); lampe(w, 1.0, 11.2, -1, 1.1, seil=.7); [w.rope((C(a) * 8.3, .3, S(a) * 8.3), (C(a) * 13, -3.4, S(a) * 13), .4, .08, 'tau', 8) for a in (-.6, 2.5, 4.0)]
    return w


def korallenschule():
    """Korallenschule: an Boegen haengen junge Korallen in Reihen, bis sie gross genug fuer das Riff sind. In der Mitte steht der Mutterstock, von dem alle stammen."""
    w = Work(3467); R = w.r; F = ('k_rot', 'k_violett', 'k_rosa', 'k_ocker', 'k_tuerkis')
    fels(w, 3467, 2.6, 7.2, 8.0, -1.0, 0, 110, .4, -7, 'riff'); w.at(-1.0, 2.2, 0); enden = []; [ast(w, (C(a) * .5, -.4, S(a) * .5), (C(a) * .5, 1, S(a) * .5), 3.1, .78, 5, 'k_violett', 'k_weiss', None, .46, enden) for a in (.2, 2.3, 4.4)]; put(w, knolle(w, [(2.4, -1.2), (2.2, 0), (1.6, .7), (.9, 1.0), (0, 1.1)], 'k_violett', 50, 5, .1, 16), (0, -.2, 0)); w.pop()
    for i, e in enumerate(enden):
        if i % 9 == 4: put(w, w.lathe([(0, .16), (.14, .08), (.14, -.08), (0, -.16)], 'plankton', 8), e + V((0, .1, 0)))
    # Boegen mit Leinen, daran die Setzlinge, von klein nach gross
    for q, z0 in ((-1, -10.6), (1, 10.6)):
        for k in range(4):
            z = z0 + q * (k * 2.6 - 3.0); hoch = 5.4; P = bogen((-6.6, -4.2, z), (-6.2, hoch + 2.0, z), (6.2, hoch + 2.0, z), (6.6, -4.2, z), 26); w.tube(P, .2, 'salz', 9); [put(w, w.lathe([(.19, -.3), (.36, -.1), (.34, .2), (.19, .34)], F[(k + j) % 5], 12, mod=lambda a, i: 1 + .12 * S(3 * a + i)), p) for j, p in enumerate((P[4], P[-5]))]
            for j in range(7):
                x = -4.8 + j * 1.6; y = min(p.y for p in P if abs(p.x - x) < .9) - .1; g = .42 + .34 * k + R.uniform(-.1, .15); f = F[(j + k * 2) % 5]; h = R.uniform(1.0, 1.9)
                if R.random() < .08: w.tube([(x, y, z), (x + .1, y - h, z)], .03, 'tau', 4); continue
                w.tube([(x, y, z), (x, y - h, z)], .035, 'tau', 4); p = V((x, y - h, z)); put(w, w.lathe([(0, -.14), (.2 * g + .1, -.1), (.2 * g + .1, .06), (0, .1)], 'riff', 10), p)
                if (j + k) % 3 == 0: [ast(w, p, (C(a), -.35, S(a)), .62 * g + .2, .11 * g + .03, 2, f, 'k_weiss', None, .6) for a in (R.uniform(0, 1) + 2.1 * u for u in range(3))]
                elif (j + k) % 3 == 1: put(w, w.lathe([(.12 * g, .3 * g), (.9 * g, .1 * g), (1.0 * g, -.02), (.6 * g, -.1 * g), (0, -.14 * g)], f, 30, mod=lambda a, i: 1 + .09 * S(5 * a + i) + .04 * S(11 * a)), p - V((0, .15 * g, 0)))
                else: put(w, knolle(w, [(0, .3 * g), (.6 * g, .15 * g), (.78 * g, -.3 * g), (.5 * g, -.8 * g), (0, -.95 * g)], f, 26, j, .12, 13), p)
        for x in (-5.3, 0, 5.3): w.tube([(x, 4.9 if x else 5.6, z0 + q * (k * 2.6 - 3.0)) for k in range(4)], .09, 'tau', 6)
        [lampe(w, x, 4.6, z0 + q * 4.6, .9, 'plankton', .7) for x in (-3.2, 3.2)]
    # Koerbe auf dem Wasser, ein Steg, Werkzeug
    for x, z, r in ((8.6, -4.6, 1.7), (9.4, 1.0, 1.4), (8.2, 5.6, 1.6)):
        w.at(x, .3, z); ponton(w, r, 0, 30, -1.2); w.tube([(C(a) * r * .8, 1.0, S(a) * r * .8) for a in (k / 24 * 2 * PI for k in range(25))], .1, 'tau', 6); [w.tube([(C(a) * r * .86, .4, S(a) * r * .86), (C(a) * r * .8, 1.0, S(a) * r * .8)], .05, 'planke2', 5) for a in (k / 12 * 2 * PI for k in range(12))]; bewuchs(w, [((C(a) * r * .4, .6, S(a) * r * .4), (C(a) * .3, 1, S(a) * .3)) for a in (.4, 2.0, 3.6, 5.2)], int(z * 7), .42); w.pop()
    [w.box(.66, .15, 2.3, 3.6 + i * .72, 1.5, -.2, ('planke', 'planke2')[i % 2], .03) for i in range(8)]; [pfahl(w, x, z, 1.7, -7, .22) for x in (4.2, 8.4) for z in (-1.2, .9)]; bewuchs(w, [((C(a) * 6.2 - 1, 2.2 + .4 * S(a * 3), S(a) * 6.8), (C(a) * .6, 1, S(a) * .6)) for a in (k * .7 + .3 for k in range(9))], 77, .8)
    return w


def tauchboot():
    """Tauchboot: vor langer Zeit auf das Riff gelaufen und in der Mitte gebrochen. Die Koralle hat das Heck schon geholt. Vorn brennt noch ein Licht, die Gaertner nehmen das Boot als Lager."""
    w = Work(3469); R = w.r; fels(w, 3469, 2.4, 6.4, 13.4, -1.8, .5, 120, .42, -7, 'riff')
    def huelle(z0, z1, n, risse):  # Rumpf laengs z, 25 m, Spanten sichtbar, wo er offen ist
        rad = lambda z: 3.3 * max(.04, 1 - abs((z + 1) / 13.6) ** 2.6) ** .62; Z = [z0 + (z1 - z0) * i / n for i in range(n + 1)]
        w.loft([[(x * rad(z) * .92, y * rad(z) * 1.08, z + (risse * (n3_(x * 2.4, y * 2.4, z0) + .4 * S(9 * a_)) if (i == n if risse > 0 else i == 0) else 0)) for a_, (x, y) in ((k / 44 * 2 * PI, (C(k / 44 * 2 * PI), S(k / 44 * 2 * PI))) for k in range(44))] for i, z in enumerate(Z)], 'salz', 1, .04, (z0 < -10, z1 > 10), ('salz', 'patina', 'rust'), .1, .06, .07); return rad
    n3_ = lambda x, y, z: noise.noise(V((x, y, z)))
    w.at(-1.4, 5.0, 1.8, -.13, .1, .16); rad = huelle(.6, 12.4, 12, -.9); [w.tube([(C(a) * rad(z) * .84, S(a) * rad(z) * 1.0, z) for a in (k / 36 * 2 * PI for k in range(37))], .13, 'rippe', 6) for z in (.2, 1.2, 2.2)]; [w.tube([(C(a) * rad(z) * .93, S(a) * rad(z) * 1.09, z) for a in (k / 44 * 2 * PI for k in range(45))], .12, 'kupfer', 6) for z in (3.4, 6.2, 9.0)]
    for z, m in ((4.8, 'laterne'), (7.4, 'dark'), (9.8, 'dark')):
        for q in (-1, 1): put(w, w.lathe([(.5, -.2), (.72, -.16), (.74, .1), (.56, .16), (.48, .04)], 'kupfer', 22), (q * rad(z) * .9, .5, z), hin((q, .12, 0))); put(w, w.lathe([(.5, .02), (.26, .07), (0, .08)], m if q > 0 else 'dark', 16), (q * rad(z) * .9, .5, z), hin((q, .12, 0)))
    put(w, w.lathe([(1.5, -.4), (1.55, .9), (1.3, 1.7), (.7, 2.1), (0, 2.2)], 'patina', 34), (0, rad(5) * 1.02, 5.2)); [put(w, w.lathe([(.3, -.1), (.46, -.08), (.46, .08), (.34, .12), (0, .06)], 'kupfer', 16, mats=('kupfer', 'kupfer', 'kupfer', 'laterne' if k == 0 else 'dark')), (C(a) * 1.5, rad(5) * 1.02 + .7, 5.2 + S(a) * 1.5), hin((C(a), 0, S(a)))) for k, a in enumerate((.1, .9, 1.9, 5.4))]; w.tube([(0, rad(5) + 2.1, 5.2), (0, rad(5) + 4.6, 5.0), (.4, rad(5) + 5.0, 5.0)], .13, 'kupfer', 8); put(w, w.lathe([(0, .3), (.5, .28), (.8, .12), (1.05, -.3), (1.1, -.9), (0, -.9)], 'iron', 26), (0, 0, 12.2), hin(V((0, 0, 1)))); [w.tube([(C(a) * 1.0, S(a) * 1.0, 12.0), (C(a) * 1.5, S(a) * 1.5, 11.2), (C(a) * 2.0, S(a) * 2.1, 9.8)], .1, 'rippe', 6) for a in (.4, 1.45, 2.5, 3.5, 4.6, 5.6)]
    bug = [(w.m[-1] @ V((C(a) * rad(z) * .92, S(a) * rad(z) * 1.08, z)), w.m[-1].to_3x3() @ V((C(a), S(a), 0))) for z, a in ((10.8, 2.0), (9.2, 2.6), (7.6, 1.2), (3.2, 2.3), (2.0, .9), (5.6, 3.0), (8.6, -.7), (4.2, -.5))]; w.pop(); bewuchs(w, bug, 3475, .62)
    # Heck, tiefer und verdreht
    w.at(-2.4, 3.0, -2.6, .2, -.2, -.34); rad = huelle(-12.6, -.8, 12, .9); [w.tube([(C(a) * rad(z) * .84, S(a) * rad(z), z) for a in (k / 36 * 2 * PI for k in range(37))], .13, 'rippe', 6) for z in (-.4, -1.5, -2.6)]
    for a in (0, PI / 2, PI, 3 * PI / 2): w.slab([(1.0, -2.2), (4.0, -1.2), (4.2, .8), (1.6, 1.8)], .22, 'patina', .06, Matrix.Translation((0, 0, -11.2)) @ Matrix.Rotation(a, 4, 'Z') @ Euler((PI / 2, 0, 0)).to_matrix().to_4x4())
    put(w, w.lathe([(0, .7), (.4, .5), (.5, 0), (.42, -.6), (0, -.6)], 'kupfer', 18), (0, 0, -13.4), hin(V((0, 0, -1)))); [flaeche(w, lambda u, v: (C(a + .5 * (v - .5) * u) * (.4 + 2.3 * u), S(a + .5 * (v - .5) * u) * (.4 + 2.3 * u), -13.4 + .7 * (v - .5) * (.3 + u)), 10, 8, 'kupfer', .12) for a in (0, 2.09, 4.19)]
    orte = []
    for k in range(22): z = R.uniform(-12, -1.6); a = R.uniform(.1, 3.0); orte.append((w.m[-1] @ V((C(a) * rad(z) * .92, S(a) * rad(z) * 1.08, z)), (w.m[-1].to_3x3() @ V((C(a), S(a), 0)))))
    w.pop(); bewuchs(w, orte, 3471, .95); bewuchs(w, [((C(a) * 5.6 - 1.8, 2.0, S(a) * 12), (C(a) * .5, 1, S(a) * .4)) for a in (k * .62 for k in range(10))], 3473, .8)
    # Lager in der Bruchstelle: Netz, Kisten, Leiter, Laternen
    for x, y, z, s, m in ((1.8, 2.9, -.6, 1.2, 'planke2'), (3.0, 2.7, .6, 1.0, 'segel3'), (2.2, 3.9, -.2, .8, 'muschel2'), (3.4, 2.6, -1.8, .9, 'planke')): w.box(s, s * .8, s, x, y, z, m, .05, R.uniform(-.1, .1), R.uniform(0, 1))
    w.tube([(4.6, -5, 1.6), (4.6, 7.6, 1.4)], .14, 'planke2', 8); w.tube([(4.6, 7.4, 1.4), (1.0, 7.9, 1.4)], .1, 'planke2', 7); [lampe(w, x, 6.6, 1.4, .9, m, .5) for x, m in ((3.6, 'laterne'), (2.2, 'plankton'))]; [w.beam((5.0 + q, -2, 3.0), (2.6 + q, 5.2, 3.2), .1, .12, 'planke', .02) for q in (-.35, .35)]; [w.beam((4.6 - .24 * i, -.8 + .72 * i, 3.03), (5.4 - .24 * i, -.8 + .72 * i, 3.03), .08, .08, 'planke2', .01) for i in range(8)]
    for k in range(24): z = R.uniform(-10, 9); p = V((R.uniform(.4, 1.8), 3.4 if z > 0 else 1.2, z)); w.tube([p, p + V((.7, -.9, R.uniform(-.3, .3))), p + V((R.uniform(.5, 1.1), -2.1, R.uniform(-.5, .5)))], [.09, .07, .02], 'tang', 5)
    return w


# ---------------------------------------------------------------- Grosse Orte fuer die leeren Abschnitte (Schritt 2PF, 02.01.2027). Eigene Entwuerfe: an der Kueste drei Anlagen, die man arbeiten sieht, am Riff zwei gewachsene
def horn(w, pts, rad, dick=.2, mat='muschel', innen='perl', tief=12, n=44, rille=.035, zahl=13, boden='soot'):
    """Hohles, gebogenes Rohr mit offener Muendung: aussen Laengsrippen, man sieht `tief` Ringe weit hinein. Die Ringe folgen der Mittellinie ohne Verdrehung."""
    P = [V(p) for p in pts]; bm = bmesh.new(); A, B = [], []; prev = None; last = len(P) - 1
    for i, p in enumerate(P):
        t = (P[min(i + 1, last)] - P[max(0, i - 1)]).normalized(); x = (prev - t * prev.dot(t)).normalized() if prev else t.cross(V((0, 0, 1))).normalized(); prev = x; y = t.cross(x); ring = lambda r, k: [bm.verts.new(p + (x * C(a) + y * S(a)) * r * (1 + k * C(a * zahl))) for a in (j / n * 2 * PI for j in range(n))]
        A.append(ring(rad[i], rille))
        if i >= last - tief: B.append(ring(rad[i] - dick - .02 * (last - i), 0))
    def haut(a, b, m):
        for k in range(n): bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k])).material_index = MI[m]
    for a, b in zip(A, A[1:]): haut(a, b, mat)
    haut(A[-1], B[-1], innen); [haut(b, a, innen) for a, b in zip(B, B[1:])]; bm.faces.new(B[0]).material_index = MI[boden]; bm.faces.new(A[0]).material_index = MI[mat]; return w.add(bm, None, 0)


def reif(w, p, d, r, mat='kupfer', h=.16, n=40):
    """Spannband um ein Rohr, mit Schloss."""
    put(w, w.lathe([(r - .03, -h), (r + .1, -h * .8), (r + .14, 0), (r + .1, h * .8), (r - .03, h)], mat, n), p, hin(d)); w.box(.3, h * 2.6, .5, p[0] + r + .16, p[1], p[2], 'iron', .04)


def kessel(w, p, d, r, l, mat='patina', baender=4):
    """Druckkessel, liegend oder stehend: gewoelbte Boeden, Spannbaender, Mannloch, Manometer."""
    prof = [(0, -l / 2 - r * .42)] + [(r * S(a), -l / 2 - r * .42 * C(a)) for a in (.35, .7, 1.05, 1.35)] + [(r, -l / 2), (r, l / 2)] + [(r * S(a), l / 2 + r * .42 * C(a)) for a in (1.35, 1.05, .7, .35)] + [(0, l / 2 + r * .42)]; M = hin(d); put(w, w.lathe(prof, mat, 56), p, M); p = V(p); d = V(d).normalized()
    for i in range(baender): put(w, w.lathe([(r - .02, -.14), (r + .1, -.1), (r + .1, .1), (r - .02, .14)], 'kupfer', 56), p + d * l * ((i + .5) / baender - .5), M)
    o = p + d * (l / 2 + r * .40); put(w, w.lathe([(0, .3), (r * .34, .28), (r * .36, .1), (r * .36, -.2)], 'kupfer', 28), o, M); [put(w, w.lathe([(0, .14), (.07, .12), (.07, -.02)], 'steel', 6), o + M.to_3x3() @ V((C(a) * r * .29, .28, S(a) * r * .29)), M) for a in (k * PI / 4 for k in range(8))]


def leiter(w, a, b, breit=.7):
    a, b = V(a), V(b); q = (b - a).cross(V((1, 0, 0))).normalized() * breit * .5; w.tube([a - q, b - q], .06, 'rippe', 6); w.tube([a + q, b + q], .06, 'rippe', 6); n = int((b - a).length / .42); [w.tube([a.lerp(b, i / n) - q, a.lerp(b, i / n) + q], .04, 'rippe', 5) for i in range(1, n)]


def antenne(w, x, y, z, h, turn=0.0):
    w.tube([(x, y, z), (x, y + h, z)], [.14, .07], 'rippe', 8); w.at(x, y + h * .74, z, 0, turn, -.5); w.lathe([(0, 0), (.7, .1), (1.3, .36), (1.5, .52), (1.44, .58), (.6, .24), (0, .14)], 'perl', 36); w.tube([(0, .1, 0), (0, 1.1, 0)], .05, 'kupfer', 6); w.pop(); [w.tube([(x - .7, y + h - .5 * k, z), (x + .7, y + h - .5 * k, z)], .03, 'steel', 4) for k in range(3)]; put(w, w.lathe([(0, .22), (.14, .1), (.14, -.1), (0, -.14)], 'alarm', 10), (x, y + h + .2, z))


def flutorgel():
    """Flutorgel, 38 m: die Brandung presst Luft in zwei Kessel, elf Hoerner aus Muschelkalk blasen den Ueberdruck ab, mit der Druckluft laufen die Werkzeuge der Kueste. Auf halber Hoehe ein Wartungssteg, am Fuss die Leitstelle."""
    w = Work(3501); R = w.r; H = [17, 22.5, 27, 32, 36, 38, 35, 30.5, 26, 21, 16]; steg = []
    w.loft([[(a, y, b) for a, b in ngon(rx, rz, 84, 2.7)] for y, rx, rz in ((-16, 10.4, 16.8), (-4, 9.2, 15.6), (-1.2, 8.5, 14.9), (-.9, 9.1, 15.5), (.5, 9.1, 15.5), (.8, 8.6, 15.0), (1.5, 8.6, 15.0), (1.7, 8.2, 14.6))], 'muschel2', 0, .06); [w.box(.5, 1.5, 1.0, 8.9, -.2, z, 'iron', .08) for z in range(-13, 14, 3)]
    for j, h in enumerate(H):
        u = (j - 5) / 5; z0 = u * 10.6; x0 = -3.4 + 2.6 * u * u; r = .98 + .74 * h / 38; L = lambda t: V((x0 - 8.2 * t ** 2.3 * h / 38, 1.5 + h * t, z0 + 7.4 * u * t ** 1.9)); N = 74; Q = lambda t: r * (1.34 - .46 * min(1, t * 3.4) + .08 * t + 1.05 * max(0, (t - .85) / .15) ** 2.0)
        horn(w, [L(i / N) for i in range(N + 1)], [Q(i / N) for i in range(N + 1)], .2, ('muschel', 'muschel2', 'muschel')[j % 3], 'perl', 15, 48, .034, 13)
        for t in (.13, .3, .47, .64, .8): d = (L(t + .01) - L(t - .01)).normalized(); reif(w, L(t), d, Q(t) * 1.035)
        o = L(.075) + V((Q(.075) * .98, 0, 0)); w.box(.5, 1.9, 1.25, o.x, o.y, o.z, 'kupfer', .12); w.box(.16, .5, .95, o.x + .24, o.y + .35, o.z, 'plankton', .04); w.box(.5, .16, 1.3, o.x + .25, o.y + .8, o.z, 'iron', .04, rz=-.3)
        ty = (14.6 - 1.5) / h; (steg.append(L(ty) + V((Q(ty) + 1.5, 0, 0))) if h > 17 else None); kz = 6.2 if u > 0 else -6.2; w.tube([(3.0, 4.4, kz + u * 3), (1.4, 5.0, z0 * .8 + kz * .1), (x0 + Q(.16), 1.5 + h * .16 - .5, z0)], .3, 'kupfer', 12); w.lathe([(.5, -.2), (.56, 0), (.5, .2)], 'iron', 14); w.objs[-1].matrix_world = w.m[-1] @ Matrix.Translation((1.4, 5.0, z0 * .8 + kz * .1))
    for kz in (-6.4, 6.4): kessel(w, (4.0, 3.9, kz), (0, 0, 1), 2.1, 8.6); [w.box(3.4, 1.6, .7, 4.0, 2.2, kz + q, 'muschel2', .1) for q in (-3, 0, 3)]; w.tube([(5.6, 5.3, kz), (6.6, 6.6, kz), (6.6, 7.6, kz)], .16, 'kupfer', 8); put(w, w.lathe([(0, .16), (.5, .14), (.52, -.14), (0, -.16)], 'perl', 24), (6.6, 7.9, kz), hin((1, 0, 0)))
    for a, b in zip(steg, steg[1:]): w.beam(a, b, 1.9, .16, 'rippe', .03); [w.beam(a.lerp(b, k / 5) + V((-.95, .1, 0)), a.lerp(b, k / 5) + V((.95, .1, 0)), .1, .05, 'steel', .01) for k in range(5)]; m = a.lerp(b, .5); w.tube([m + V((-.8, -.1, 0)), m + V((-2.2, -1.9, 0))], .12, 'rippe', 7)
    reling(w, [(p.x + .9, p.y + .1, p.z) for p in steg], 1.1, 4); leiter(w, (steg[0].x + .4, 1.7, steg[0].z - .8), (steg[0].x + .4, 15.6, steg[0].z - .8)); leiter(w, (steg[-1].x + .4, 1.7, steg[-1].z + .8), (steg[-1].x + .4, 15.6, steg[-1].z + .8))
    w.lathe([(3.2, 1.2), (3.3, 2.0), (3.5, 4.4), (3.1, 5.2), (0, 5.5)], 'muschel', 56, mod=lambda a, i: 1 + .018 * C(a * 22)); w.objs[-1].matrix_world = w.m[-1] @ Matrix.Translation((4.6, 0, 0)); [fenster(w, (4.6 + C(a) * 3.42, 3.7, S(a) * 3.42), (C(a), .1, S(a)), .58, 'laterne' if k % 3 else 'plankton') for k, a in enumerate((-1.4, -.9, -.4, .1, .6, 1.1, 1.6))]; w.at(3.2, 5.0, 0); schale(w, 6.4, 2.0, 11, 1.1, 'muschel', 'perl', .2, 66, 18); w.pop(); antenne(w, 2.2, 5.6, 1.6, 6.5, .4)
    for a, b, q in ((2, 5, 1.6), (5, 8, 1.6), (3, 7, 2.6)): f = lambda j: V((-3.4 + 2.6 * ((j - 5) / 5) ** 2 - 8.2 * .8 ** 2.3 * H[j] / 38, 1.5 + H[j] * .8, (j - 5) / 5 * 10.6 + 7.4 * (j - 5) / 5 * .8 ** 1.9)); w.rope(f(a), f(b), q, .07, 'tau', 14)
    for k in range(26): a = R.uniform(0, 6.28); p = V((C(a) * 9.1, R.uniform(-.7, .4), S(a) * 15.4)); w.tube([p, p + V((C(a) * .5, -1.0, S(a) * .4)), p + V((C(a) * .3, -2.4, S(a) * .6))], [.1, .08, .03], 'tang', 5)
    return w


def hebewiege():
    """Hebewiege, 31 m: drei Schwingen heben einen Gleiter zur Reparatur aus dem Wasser. Hinten halten Ballastkessel das Gleichgewicht, Druckzylinder kippen das Ganze. Der Rumpf ist offen, man sieht Spanten und Licht darin."""
    w = Work(3503); R = w.r; zs = (-10.5, 0, 10.5); m0 = V((-1.5, 15.2, 0))
    w.loft([[(a - 2, y, b) for a, b in ngon(rx, rz, 84, 3.2)] for y, rx, rz in ((-15, 12.5, 18.6), (-3, 11.2, 17.4), (-.6, 10.7, 16.9), (-.3, 11.2, 17.4), (1.0, 11.2, 17.4), (1.3, 10.8, 17.0))], 'muschel2', 0, .06)
    for z in zs:
        sec = []; N = 72
        for i in range(N + 1):
            t = i / N; a = -1.42 - t * 3.55; q = 14.0 + .8 * S(t * PI); d = .62 + 1.55 * S(min(1, t * 1.15 + .12) * PI) ** .8 * (1 - .25 * t); c = m0 + V((C(a) * q, S(a) * q, z)); e = V((C(a), S(a), 0)); sec.append([c + e * x + V((0, 0, y)) for x, y in ngon(d, .95 - .25 * t, 20, 3.4)])
        w.loft(sec, 'muschel', 0, .04); [w.tube([m0 + V((C(a) * (14.0 + .8 * S((-1.42 - a) / 3.55 * PI) + k * 1.1), S(a) * (14.0 + .8 * S((-1.42 - a) / 3.55 * PI) + k * 1.1), z + sd * 1.02)) for a in (-1.6 - i / 40 * 3.1 for i in range(41))], .09, 'kupfer', 6) for sd in (-1, 1) for k in (-.6, .6)]
        for a in (-2.0, -2.5, -3.0, -3.5, -4.0, -4.5): p = m0 + V((C(a) * 14.6, S(a) * 14.6, z)); w.box(.5, 4.4, 2.3, p.x, p.y, p.z, 'iron', .1, rz=a - PI / 2)
        w.tube([(-8.5, 1.2, z + 1.9), (-12.6, 8.2, z + 1.5)], .52, 'steel', 18); w.tube([(-12.2, 7.5, z + 1.52), (-14.6, 11.6, z + 1.3)], .3, 'perl', 16); w.box(1.6, 1.4, 1.6, -8.3, 1.4, z + 1.9, 'iron', .12); kessel(w, (-18.2, 13.0, z), (0, 0, 1), 1.9, 4.6, 'patina', 2); w.beam((-16.6, 14.0, z), (-14.6, 16.5, z), .7, .9, 'rippe', .08)
        tip = m0 + V((C(-4.95) * 14, S(-4.95) * 14, z)); w.at(tip.x + .4, tip.y, z); w.lathe([(0, 1.0), (1.0, .9), (1.1, 0), (1.0, -.7), (.4, -.9)], 'kupfer', 30); w.pop(); [w.tube([(tip.x + .4 + q * .5, tip.y - .6, z), (4.4 + q * 3.1, 15.6, z)], .075, 'steel', 6) for q in (-1, 1)]; w.box(1.3, .9, 1.0, 4.4, 21.5, z, 'iron', .1)
        w.tube([(4.4 + C(a) * 3.3, 13.4 + S(a) * 2.5, z) for a in (k / 36 * 2 * PI for k in range(37))], .2, 'segel3', 8)
    # Der Gleiter: schlanker Doppelrumpf, mittschiffs offen
    prof = [(-15.5, .15, .12, .9), (-14, .8, .55, .7), (-11, 1.7, 1.15, .35), (-7, 2.5, 1.7, .1), (-3, 2.85, 2.0, 0), (3, 2.85, 2.05, 0), (7.5, 2.5, 1.9, .1), (11, 1.9, 1.5, .3), (13.5, 1.5, 1.2, .45)]; sek = lambda z, a, b, y: [(4.4 + p, 13.4 + y + q, z) for p, q in ngon(a, b, 30, 2.5)]
    w.loft([sek(*p) for p in prof[:5]], 'hull', .6, .03, (True, True), ('hull', 'hull', 'teal'), .09, .07, .10); w.loft([sek(*p) for p in prof[5:]], 'hull', .6, .03, (True, True), ('hull', 'hull', 'teal'), .09, .07, .08)
    for z in (-2.2, -1.1, 0, 1.1, 2.2): w.tube([(4.4 + a, 13.4 + b, z) for a, b in ngon(2.7, 1.9, 32, 2.5)] + [(4.4 + 2.7, 13.4, z)], .13, 'rust', 7)
    [w.tube([(4.4 + a, 13.4 + b, z) for z in (-3, 0, 3)], .1, 'rust', 6) for a, b in ngon(2.75, 1.95, 10, 2.5)]; w.box(2.2, 1.4, 4.2, 4.2, 12.9, 0, 'dark', .15); [w.box(.3, .3, .8, 5.4, 13.0 + .5 * k, -1.2 + k * 1.2, 'warm', .05) for k in range(3)]; w.junk(3.4, 5.2, -2, 2, 13.6, 14, ('steel', 'kupfer', 'dark', 'teal'), .8)
    for q in (-1, 1): w.loft([[(4.4 + q * 5.0 + a, 11.6 + b, z) for a, b in ngon(r, r * .8, 20, 2.3)] for z, r in ((-9, .1), (-7.5, .55), (-3, .8), (4, .75), (7, .5), (8.2, .2))], 'hull2', .5, .03, (True, True), ('hull2', 'hull2', 'ochre'), .08, .05); [w.beam((4.4 + q * 2.2, 13.0, z), (4.4 + q * 4.8, 11.9, z), .22, .5, 'rippe', .04) for z in (-4, 3.4)]
    w.slab([(0, 0), (3.6, 0), (3.1, 2.6), (1.6, 3.2)], .24, 'teal', .05, Matrix.Translation((4.4, 15.1, 10.8)) @ Euler((0, PI / 2, 0)).to_matrix().to_4x4()); [put(w, w.lathe([(.62, -.7), (.78, 0), (.7, .9), (.5, .95), (.42, .2)], 'dark', 28), (4.4 + q * .8, 13.9, 13.9), hin((0, 0, 1))) for q in (-1, 1)]
    # Arbeit ringsum
    for x, z, t in ((6.4, -14, .2), (6.9, -11.2, -.3), (5.2, 14.4, .5)): w.box(1.5, 1.2, 1.5, x, 1.9, z, ('planke2', 'hull2', 'ochre')[int(t * 10) % 3], .08, ry=t); w.box(1.1, .8, 1.1, x + .1, 2.9, z + .2, 'hull', .06, ry=t * 2)
    for k in range(5): w.box(.14, 2.6, 2.0, 7.2 + k * .24, 2.6, 8.4 + k * .15, ('hull', 'teal', 'hull2')[k % 3], .04, rz=.16 + k * .02)
    [put(w, w.lathe([(1.15, -.55), (1.2, -.45), (.5, -.4), (.5, .4), (1.2, .45), (1.15, .55)], 'rippe', 30), (x, 2.5, z), hin((1, 0, .2))) for x, z in ((7.4, 3.0), (7.8, 5.6))]; w.at(-2, 1.2, -13.6); w.lathe([(2.6, 0), (2.7, .8), (2.8, 3.0), (2.4, 3.7), (0, 4.0)], 'muschel', 48, mod=lambda a, i: 1 + .018 * C(a * 20)); [fenster(w, (C(a) * 2.78, 2.3, S(a) * 2.78), (C(a), .1, S(a)), .5) for a in (-.8, -.2, .4, 1.0)]; w.pop(); antenne(w, -3.4, 5.0, -14.0, 7, 1.0)
    steg = [(8.9, 9.0 + .0 * z, z) for z in range(-12, 13, 4)]
    for a, b in zip(steg, steg[1:]): w.beam(a, b, 1.7, .16, 'rippe', .03)
    reling(w, [(x + .8, y + .1, z) for x, y, z in steg], 1.1, 3); [w.tube([(8.9, 1.2, z), (8.9, 9.0, z)], .2, 'rippe', 9) for z in (-12, -4, 4, 12)]; [w.tube([(8.9, 1.4, z), (8.9, 8.8, z + 8)], .09, 'rippe', 6) for z in (-12, -4, 4)]; leiter(w, (9.6, 1.3, 12.4), (9.6, 9.9, 12.4)); [lampe(w, 4.4 + q, 9.4, z, 1.1, seil=.9) for q, z in ((-2, -6), (2, 0), (-2, 6))]; return w


def rippenwerft():
    """Rippenwerft, 54 m lang, 17 m hoch: ein gestrandeter Riese, vom Wind blank geschliffen. Zwischen den Rippen hat das Gezeitenvolk Planen gespannt und baut darin Boote. Gebrochene Rippen sind mit Stahl geschient, auf dem Rueckgrat laeuft ein Kran."""
    w = Work(3507); R = w.r; n = 13; Z = lambda u: -23 + 40 * u; hoch = lambda u: 16.5 * (S(PI * (.16 + .74 * u)) ** .8); breit = lambda u: 11.5 * (S(PI * (.13 + .76 * u)) ** .9); O = lambda u: V((-1.2 + .9 * S(u * 7), hoch(u), Z(u)))
    for k in range(34):
        u = k / 33 * 1.06 - .03; p = O(max(0, min(1, u))) + V((0, 0, Z(u) - Z(max(0, min(1, u))))); q = .95 - .35 * abs(u - .45); w.at(p.x, p.y, p.z, .0, R.uniform(-.05, .05), 0); put(w, w.lathe([(0, -.62), (q * .96, -.6), (q * 1.06, -.42), (q * .8, 0), (q * 1.06, .42), (q * .96, .6), (0, .62)], 'perl', 26, mod=lambda a, i: 1 + .05 * S(a * 3 + k) + .03 * S(a * 9)), (0, 0, 0), hin((0, 0, 1)))
        w.loft([[(x * .3 * f, y * 1.0, z * (.55 - .2 * y / 3) - .35 * y / 3) for x, z in ngon(1, 1, 12, 2.4)] for y, f in ((.5, 1.3), (1.4, 1), (2.3 * q + .6, .8), (2.9 * q + .6, .35))], 'muschel', 0, .03); [w.tube([(0, 0, 0), (sd * 1.5 * q, .25, -.1), (sd * 2.2 * q, .05, -.35)], [.4, .28, .12], 'perl', 9) for sd in (-1, 1)]; w.pop()
    for k in range(n):
        u = (k + .3) / n
        for sd in (-1, 1):
            o = O(u); b = breit(u) * (1 + .05 * S(k * 2.1 + sd)); h = o.y; kurz = (sd > 0 and k in (4, 9)) or (sd < 0 and k == 6); N = 30; pts, rad = [], []
            for i in range(N + 1): t = i / N * (.62 if kurz else 1); a = t * PI * .56; pts.append((o.x + sd * (b * S(a) ** .86 + .5 * t), h * (1 - t ** 1.75) - 3.4 * t ** 6 + .5 * S(t * PI), o.z + 1.3 * t + .6 * S(t * 3 + k))); rad.append((.62 - .24 * t) * (1 + .05 * S(i * 1.7 + k)) * (1 if not kurz or i < N else .6))
            w.tube(pts, rad, 'muschel' if (k + sd) % 4 else 'perl', 14)
            if kurz:
                e = V(pts[-1]); f = V((o.x + sd * b * 1.03, .4, o.z + 1.8)); [w.tube([V(pts[-7]) + V((0, 0, q)), e.lerp(f, .4) + V((sd * .3, 0, q)), f + V((0, 0, q))], .14, 'steel', 8) for q in (-.4, .4)]; [w.box(.5, .24, 1.3, *e.lerp(f, q), 'iron', .04) for q in (.05, .3, .55, .8)]; [put(w, w.lathe([(.5, -.2), (.66, -.16), (.66, .16), (.5, .2)], 'kupfer', 20), pts[j], hin(V(pts[j + 1]) - V(pts[j - 1]))) for j in (-4, -9)]
            elif k % 3 == 0: [put(w, w.lathe([(.38, -.18), (.6, -.14), (.6, .14), (.38, .18)], 'kupfer', 20), pts[j], hin(V(pts[j + 1]) - V(pts[j - 1]))) for j in (9, 17)]
    # Schaedel: flacher Keil mit drei Kaemmen und Barten, das Maul zum Meer hin offen
    c = O(1.0) + V((0, -2.6, 5.5)); dach = lambda u, v: (c.x + (u - .5) * (7.4 - 4.6 * v ** 1.3), c.y + 2.9 - 2.5 * v - 6.6 * abs(u - .5) ** 2.2 + .55 * abs(C((u - .5) * 3 * PI)) * (1 - v), c.z - 5 + 14 * v); flaeche(w, dach, 46, 34, 'perl', .5, 'muschel')
    for sd in (-1, 1): w.tube([(c.x + sd * 3.5, c.y + .6, c.z - 4), (c.x + sd * 3.9, c.y - 2.4, c.z + 1), (c.x + sd * 2.6, c.y - 3.4, c.z + 6), (c.x + sd * .7, c.y - 3.2, c.z + 9.6)], [.8, .7, .55, .3], 'muschel', 14); [w.slab([(0, 0), (.55, 0), (.4, -1.9), (.1, -2.3)], .07, 'muschel2', .01, Matrix.Translation((c.x + sd * (3.3 - i * .17), c.y + .4 - i * .1, c.z - 2.5 + i * .72)) @ Euler((0, .5 * sd, 0)).to_matrix().to_4x4()) for i in range(15)]; w.lathe([(1.15, -.25), (1.3, 0), (1.15, .25), (.8, .1), (.8, -.1)], 'muschel2', 26); w.objs[-1].matrix_world = w.m[-1] @ Matrix.Translation((c.x + sd * 2.8, c.y + 1.35, c.z - 2.4)) @ hin((sd, .5, 0))
    # Planen, Boden, Arbeit
    for j, (k, sd, m) in enumerate(((1, 1, 'segel2'), (2, -1, 'segel'), (5, -1, 'segel3'), (6, 1, 'segel'), (8, -1, 'segel2'), (10, 1, 'segel3'))):
        u0, u1 = (k + .3) / n, (k + 1.3) / n; P = lambda u, t: (O(u).x + sd * (breit(u) * 1.04 * S(t * PI * .56) ** .86 + .5 * t + .45), O(u).y * (1 - t ** 1.75) + .7 + .5 * S(t * PI), O(u).z + 1.3 * t); flaeche(w, lambda a, b: tuple(V(P(u0, .04 + .62 * b)).lerp(V(P(u1, .04 + .62 * b)), a) - V((sd * .5 * S(a * PI), .5 * S(a * PI), 0))), 14, 24, m, .07)
    w.loft([[(a, y, b - 2) for a, b in ngon(rx, rz, 72, 2.8)] for y, rx, rz in ((-9, 10.4, 22), (-.6, 9.4, 21), (.35, 9.2, 20.8), (.6, 8.8, 20.4))], 'planke2', 0, .05); [w.box(17.2, .12, .8, 0, .68, -21.5 + i * .92, ('planke', 'planke2', 'planke')[i % 3], .02) for i in range(43)]
    for z in (-12, 4): w.loft([[(a * f, 2.6 + b * f + (1 - f) * .6, z + s) for a, b in ngon(1.9, 1.1, 22, 2.4)] for s, f in ((-5.4, .08), (-4.2, .55), (-2, .95), (1, 1), (3.6, .8), (5, .4))], 'muschel' if z < 0 else 'hull', .5, .03, (True, True), (('muschel', 'muschel2', 'muschel') if z < 0 else ('hull', 'hull2', 'teal')), .08, .05, .12); [w.beam((-2.2, .7, z + q), (2.2, 2.0, z + q), .3, .3, 'planke2', .04) for q in (-2.4, 2.4)]; [w.beam((2.2, .7, z + q), (-2.2, 2.0, z + q), .3, .3, 'planke2', .04) for q in (-2.4, 2.4)]
    kessel(w, (-5.2, 2.6, -4), (0, 1, 0), 1.3, 2.6); kessel(w, (-5.4, 2.4, -.6), (0, 1, 0), 1.1, 2.2); w.tube([(-5.2, 4.4, -4), (-3.4, 6.4, -3), (-1.5, 5.0, -5)], .1, 'rubber', 7); w.junk(4.6, 7.6, -9, 9, .74, 26, ('steel', 'planke', 'hull2', 'kupfer', 'ochre'), 1.1); [lampe(w, O(u).x + q, O(u).y - 3.2, O(u).z, 1.2, seil=2.2) for u, q in ((.2, 1), (.36, -2), (.5, 1.4), (.66, -1.2), (.8, .8))]
    for sd in (-.9, .9): w.tube([O(u) + V((sd, 3.9, 0)) for u in (.24 + k / 20 * .5 for k in range(21))], .13, 'steel', 8)
    [w.beam(O(u) + V((-1, 3.8, 0)), O(u) + V((1, 3.8, 0)), .2, .2, 'iron', .03) for u in (.25, .37, .49, .61, .73)]; k0 = O(.52); w.box(2.6, 1.4, 3.0, k0.x, k0.y + 5.0, k0.z, 'ochre', .14); w.box(1.2, 1.3, 1.3, k0.x + .4, k0.y + 6.2, k0.z + .6, 'dark', .1); w.beam((k0.x, k0.y + 5.4, k0.z), (k0.x + 10.5, k0.y + 8.2, k0.z), .5, .7, 'rippe', .06); w.tube([(k0.x, k0.y + 8.4, k0.z), (k0.x + 10.2, k0.y + 8.4, k0.z)], .07, 'steel', 6); w.tube([(k0.x + 10.2, k0.y + 8.0, k0.z), (k0.x + 10.2, 5.2, k0.z)], .07, 'steel', 6); w.box(.7, .9, .5, k0.x + 10.2, 5.0, k0.z, 'iron', .08); antenne(w, O(.1).x, O(.1).y + 2.4, O(.1).z, 5, -.6)
    brocken(w, 16, 11, 15, .4, 1.3, ('kreide', 'kreide2', 'riff'), 9); return w


def atemschwamm():
    """Atemschwaemme, 30 m: sechs Kelche, groesser als jedes Haus. Sie atmen Meerwasser ein und warmen Dunst aus, in den Schluenden lebt Plankton. Die Gaertner ernten es ueber Stege, Schlaeuche und einen Ausleger."""
    w = Work(3511); R = w.r; G = [(0, 0, 5.0, 29.5, 'k_ocker'), (8.6, -7.2, 3.9, 20.5, 'k_rosa'), (-7.6, -6.4, 4.2, 24, 'k_violett'), (6.4, 8.2, 3.5, 17, 'k_ocker'), (-6.8, 8.0, 3.7, 20, 'k_rosa'), (12.2, 1.6, 2.5, 11, 'k_tuerkis')]
    for j, (x, z, r, h, m) in enumerate(G):
        N = 66; L = lambda t: V((x * (1 + .22 * t * t), -8 + (h + 8) * t, z * (1 + .22 * t * t))); f = lambda t: r * (.62 + .46 * S(min(1, t * 1.06) * PI * .62) ** 1.2 + .30 * max(0, t - .72) ** 1.3 + .02 * S(t * 31 + j)); o = horn(w, [L(i / N) for i in range(N + 1)], [f(i / N) for i in range(N + 1)], .62, m, 'k_weiss', 22, 84, .075, 15 + j % 3, 'plankton'); farbig(o, (m, m, m, 'riff', m), j + 20, .1)
        for k in range(int(h * .9)): t = R.uniform(.32, .93); a = R.uniform(0, 6.28); p = L(t) + V((C(a) * f(t) * 1.02, 0, S(a) * f(t) * 1.02)); put(w, w.lathe([(.05, .1), (.26, .16), (.36, .02), (.4, -.14)], 'k_weiss', 12), p, hin((C(a), .25, S(a))))
        p = L(1); [w.tube([p + V((C(a) * f(1) * 1.03, -.2, S(a) * f(1) * 1.03)), p + V((C(a) * f(1) * 1.13, .9 + .5 * S(a * 5), S(a) * f(1) * 1.13))], [.17, .06], 'k_weiss', 6) for a in (i / 34 * 2 * PI for i in range(34))]
    # Ringstege um die zwei hohen Kelche, Treppe, Ausleger
    for (x, z, r, h, _), y in ((G[0], 15.5), (G[2], 12.5), (G[1], 10.5)):
        t = (y + 8) / (h + 8); c = V((x * (1 + .22 * t * t), y, z * (1 + .22 * t * t))); q = r * (.62 + .46 * S(min(1, t * 1.06) * PI * .62) ** 1.2) * 1.06; w.at(c.x, c.y, c.z); w.lathe([(q, -.5), (q + 1.9, -.16), (q + 2.1, .08), (q + 2.0, .2), (q, .16)], 'k_tuerkis', 72, mod=lambda a, i: 1 + (.03 * S(a * 6) if 0 < i < 4 else 0)); reling(w, [(C(a) * (q + 1.85), .2, S(a) * (q + 1.85)) for a in (k / 30 * 2 * PI for k in range(31))], 1.05, 7); [w.tube([(C(a) * (q + 1.6), -.3, S(a) * (q + 1.6)), (C(a) * q * .97, -2.6, S(a) * q * .97)], [.16, .24], 'k_weiss', 8) for a in (k * PI / 5 for k in range(10))]
        [w.box(.5, .9, .9, C(a) * (q + .5), .6, S(a) * (q + .5), ('kupfer', 'hull2')[k % 2], .08, ry=-a) for k, a in enumerate((-.5, .9, 2.4, 4.0))]; w.pop()
    b0 = V((1.6, 15.7, -6.0)); w.beam(b0, (-3.4, 12.9, -6.4), 1.5, .16, 'rippe', .03); w.beam((6.6, 15.6, -1.6), (8.4, 10.8, -4.0), 1.4, .16, 'rippe', .03)
    w.at(6.9, 15.7, .6); w.lathe([(.9, 0), (1.0, .3), (.7, 1.5), (.5, 2.6)], 'kupfer', 26); w.tube([(0, 2.2, 0), (4.0, 6.2, .6), (9.0, 7.4, 1.0)], [.34, .26, .16], 'rippe', 12); w.tube([(9.0, 7.3, 1.0), (9.0, 1.2, 1.0)], .06, 'tau', 6); w.at(9.0, .2, 1.0); w.lathe([(0, -1.2), (.9, -.9), (1.25, 0), (1.0, .9), (.8, 1.0)], 'kupfer', 26, mod=lambda a, i: 1 + .03 * C(a * 12)); w.lathe([(1.0, .6), (0, .85)], 'plankton', 22); w.pop(); w.pop()
    for (x, z), h in (((13.5, -3.4), 3.2), ((15.2, -1.2), 2.6)): kessel(w, (x, 1.6 + h / 2, z), (0, 1, 0), 1.15, h, 'patina', 2)
    for a, b, c in (((6.4, 15.9, 2.6), (11, 9, 1.0), (13.5, 5.6, -3.4)), ((9.0, 20.0, -7.4), (14, 12, -5), (15.2, 4.9, -1.2)), ((1.2, 15.9, 6.0), (3.4, 9, 9.6), (6.0, 2.2, 13.4))): w.tube([a, V(a).lerp(V(b), .5) + V((.4, .9, 0)), b, V(b).lerp(V(c), .5) - V((.3, .6, 0)), c], .17, 'rubber', 9)
    leiter(w, (7.2, 1.0, 3.4), (7.2, 16.4, 3.4)); knolle(w, [(18.5, -9), (17.6, -1), (15.0, 1.0), (9, 2.0), (0, 2.4)], 'riff', 96, 6, .07)
    for k in range(20): a = R.uniform(0, 6.28); q = R.uniform(11, 17); put(w, knolle(w, [(.4, -.5), (1.1, 0), (1.0, .8), (.4, 1.3), (0, 1.35)], ('k_tuerkis', 'k_ocker', 'k_weiss', 'k_rosa')[k % 4], 22, k, .12), (C(a) * q, .9, S(a) * q), Matrix.Scale(R.uniform(.7, 1.9), 4))
    return w


def lichtreuse():
    """Lichtreuse, 35 m: ein Turm aus Koralle, in zwei Richtungen zu einem Korb geflochten. Drinnen haengen drei Kugeln voll Plankton, nachts zeigt er den Booten den Weg. Kupferklauen und Seile halten die Kugeln, eine Winde holt sie zum Fuettern herunter."""
    w = Work(3513); R = w.r; H = 34; q = lambda t: 3.3 + 5.6 * S(min(1, t * 1.02) ** .82 * PI) ** 1.05 - .6 * t; n = 15
    for sd, m in ((1, 'k_rot'), (-1, 'k_ocker')):
        for k in range(n):
            a0 = k / n * 2 * PI + (.1 if sd < 0 else 0); N = 74; pts = [(C(a0 + sd * t * 2.3) * (q(t) + sd * .16 * S(t * n * 2.3)), 1.0 + H * t, S(a0 + sd * t * 2.3) * (q(t) + sd * .16 * S(t * n * 2.3))) for t in (i / N for i in range(N + 1))]; w.tube(pts, [(.46 - .22 * i / N) * (1 + .1 * S(i * 1.1 + k)) for i in range(N + 1)], m, 11); p = V(pts[-1]); d = (p - V(pts[-3])).normalized(); ast(w, p - d * .2, d + V((0, .5, 0)), 1.5, .2, 2, m, 'k_weiss')
            for j in range(3): i = R.randrange(8, N - 4); p = V(pts[i]); o = V((p.x, 0, p.z)).normalized(); ast(w, p, o + V((0, .6, 0)), R.uniform(.7, 1.2), .15, 2, m, 'k_weiss' if sd > 0 else 'k_rosa')
    for t in (.1, .27, .46, .66, .84): w.tube([(C(a) * q(t) * .985, 1.0 + H * t + .12 * S(a * 6), S(a) * q(t) * .985) for a in (k / 72 * 2 * PI for k in range(73))], .26, 'k_violett', 9)
    w.tube([(0, 0, 0), (0, H * .96, 0)], [.5, .22], 'rippe', 14); [w.tube([(0, H * .9, 0), (C(a) * q(.84) * .97, 1.0 + H * .84, S(a) * q(.84) * .97)], .12, 'rippe', 8) for a in (k * PI / 3 for k in range(6))]
    for y, r, x, z in ((9.5, 2.7, .0, .0), (17.5, 3.1, .0, .0), (25.0, 2.3, .0, .0)):
        w.at(x, y, z); w.lathe([(r * S(a), -r * C(a)) for a in (.28 + i / 22 * 2.58 for i in range(23))], 'plankton', 46, mod=lambda a, i: 1 + .012 * S(a * 7 + i)); [w.tube([(C(a) * .5, r * 1.12, S(a) * .5), (C(a) * r * .84, r * .8, S(a) * r * .84), (C(a) * r * 1.07, 0, S(a) * r * 1.07), (C(a) * r * .84, -r * .8, S(a) * r * .84), (C(a) * .5, -r * 1.12, S(a) * .5)], .13, 'kupfer', 8) for a in (k * PI / 4 for k in range(8))]; [w.lathe([(.3, sd * r * 1.02), (.8, sd * r * 1.08), (.7, sd * r * 1.24), (.3, sd * r * 1.3)], 'kupfer', 24) for sd in (-1, 1)]; [w.tube([(C(a) * r * 1.07, 0, S(a) * r * 1.07), (C(a) * (q((y - 1) / H) - .2), .9, S(a) * (q((y - 1) / H) - .2))], .05, 'steel', 5) for a in (k * PI / 3 + .2 for k in range(6))]; w.pop()
    # Fuss: Riff, Steg, Winde, Tuer
    knolle(w, [(13.5, -9), (12.8, -1), (10.4, 1.0), (6, 1.9), (0, 2.2)], 'riff', 88, 9, .07); w.at(0, 6.0, 0); w.lathe([(q(.15) + .2, -.3), (q(.15) + 2.2, -.1), (q(.15) + 2.3, .12), (q(.15) + .2, .16)], 'k_tuerkis', 72, mod=lambda a, i: 1 + (.03 * S(a * 7) if 0 < i < 3 else 0)); reling(w, [(C(a) * (q(.15) + 2.05), .15, S(a) * (q(.15) + 2.05)) for a in (k / 30 * 2 * PI for k in range(31))], 1.05, 6); w.pop()
    for a in (k * PI / 4 for k in range(8)): w.tube([(C(a) * (q(.15) + 1.8), 5.8, S(a) * (q(.15) + 1.8)), (C(a) * (q(.05) + .8), 2.0, S(a) * (q(.05) + .8))], [.2, .3], 'k_weiss', 9)
    w.at(8.6, 1.4, 4.6); w.box(1.8, .3, 2.6, 0, .2, 0, 'iron', .05); put(w, w.lathe([(0, -1.1), (1.0, -1.1), (1.0, -.9), (.6, -.85), (.6, .85), (1.0, .9), (1.0, 1.1), (0, 1.1)], 'kupfer', 30), (0, 1.3, 0), hin((0, 0, 1))); [w.box(.2, 1.7, .3, 0, .9, z, 'iron', .04) for z in (-1.25, 1.25)]; w.tube([(0, 2.0, 0), (-5.6, 9.0, -3.2), (-8.6, H * .9 - 1.4, -4.6)], .06, 'tau', 6); w.pop(); leiter(w, (q(.15) + 2.4, 1.2, -.5), (q(.15) + 2.4, 7.2, -.5)); kessel(w, (9.6, 2.5, -4.4), (0, 1, 0), 1.0, 2.0, 'patina', 2); w.tube([(9.6, 4.0, -4.4), (8.6, 5.6, -3.4), (6.4, 6.3, -2.6)], .12, 'rubber', 8)
    for k in range(16): a = R.uniform(0, 6.28); d = R.uniform(8, 12.5); put(w, knolle(w, [(.4, -.5), (1.1, 0), (1.0, .8), (.4, 1.3), (0, 1.35)], ('k_violett', 'k_ocker', 'k_weiss', 'k_rosa')[k % 4], 22, k + 30, .12), (C(a) * d, .9, S(a) * d), Matrix.Scale(R.uniform(.7, 1.7), 4))
    return w


KIT = {f.__name__: f for f in (segelturm, schalenhaus, kreidenadel, kreidegrat, kreideblock, kreidezahn, brandungstor, gezeitenwerk, gezeitenrad, fischmarkt, auslegerboot, bakenlaterne, weiser_aquilaris, muschelrippe, faecher, roehrenturm, hirnkoralle, riffwand, riffstock, riffbusch, riffbogen, roehren, korallenhaus, tischkoralle, tribuene, quallenlampe, weiser_reef, korallenrippe,
                               schneckenhof, bergefloss, korallenschule, tauchboot, flutorgel, hebewiege, rippenwerft, atemschwamm, lichtreuse)}

if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; out = a[0]; only = [n for n in a[a.index('--only') + 1].split(',') if n] if '--only' in a else list(KIT); pics = a[a.index('--bild') + 1] if '--bild' in a else None; store = out + '.d'; os.makedirs(store, exist_ok=True)
    for name in only:
        t = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); w = KIT[name](); bpy.context.view_layer.update(); z, nv, nt = T.finish(name, w); open(f'{store}/{name}.bin', 'wb').write(z); print(f'{name:16} {nv:6} Ecken {nt:6} Dreiecke {len(z) // 1024:5} kB {time.time() - t:5.1f} s', flush=True)
        if pics: os.makedirs(pics, exist_ok=True); T.picture(f'{pics}/{name}.jpg')
    old = json.load(open(out))['parts'] if os.path.exists(out) else {}
    done = {n: base64.b64encode(open(f'{store}/{n}.bin', 'rb').read()).decode() if os.path.exists(f'{store}/{n}.bin') else old[n] for n in KIT if os.path.exists(f'{store}/{n}.bin') or n in old}
    json.dump({'mats': [[f'{c:06x}', r, k, ch] for _, c, r, k, ch in T.MATS], 'parts': done}, open(out, 'w'), separators=(',', ':')); print(f'{len(done)} von {len(KIT)} Stuecken, {os.path.getsize(out) // 1024} kB', flush=True)
