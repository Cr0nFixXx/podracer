# Kueste und Riff an den beiden Meeresstrecken, in Blender modelliert. Alles eigene Entwuerfe.
#
#   blender -b -P tools/blender/aquilaris.py -- src/assets/kits/aquilaris.json [--only druckturm,ringjoch] [--bild /ordner]
#
# Hier stehen nur die Felsen. Die Bauwerke sind seit Issue #71 (02.01.2027) neu: druckwerk.py (Kuestenlauf, Maschinen eines Volks der Tiefsee) und ringwrack.py (Hufeisenriff, ein
# abgestuerzter Ring aus der Umlaufbahn). Die Muschelhaeuser, Segel und bunten Korallen davor wirkten kindlich und freundlich. Kein Teil steht an beiden Strecken.
# Werkzeuge und Format wie in tatooine.py. Danach immer: node tools/blender/pack.mjs src/assets/kits/aquilaris.json und npm run build:web.
import base64, json, math, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh, bpy
from mathutils import noise
import tatooine as T
from tatooine import Euler, Matrix, PI, V, Work, ngon
from ando import put
import druckwerk as D
import ringwrack as G

# Neue Stoffe nur hinten anfuegen, die Nummern stehen in den fertigen Teilen. Die Farben darf man aendern: Kueste aus nassem Schiefer, Riff ohne Buntes (Issue #71)
T.MATS += [('muschel', 0xd3c8b2, .66, 6, 0), ('muschel2', 0xb29d84, .72, 6, 0), ('perl', 0xe2d9cc, .3, 0, 0), ('rippe', 0x6f7d7c, .5, 1, 0), ('salz', 0x5f7470, .62, 0, 0), ('segel', 0xdccaa2, .9, 3, 0), ('segel2', 0x2c6a74, .9, 3, 0), ('segel3', 0xbe6233, .9, 3, 0),
           ('kreide', 0x5d6668, .95, 2, 0), ('kreide2', 0x474f52, .95, 2, 0), ('feuerstein', 0x2a2e30, .7, 2, 0), ('tang', 0x2b3424, .9, 3, 0), ('plankton', 0x7df2de, 1, 4, 0), ('laterne', 0xffcf8c, 1, 4, 0), ('planke', 0x978c78, .88, 2, 0), ('planke2', 0x7a705f, .9, 2, 0), ('tau', 0x9a8763, .95, 3, 0),
           ('k_rot', 0x4a322c, .86, 2, 0), ('k_ocker', 0x574c38, .88, 2, 0), ('k_violett', 0x3a3742, .86, 2, 0), ('k_rosa', 0x655a54, .86, 2, 0), ('k_tuerkis', 0x31474a, .84, 2, 0), ('k_weiss', 0x85827a, .9, 2, 0), ('riff', 0x55564f, .94, 2, 0), ('riff2', 0x404442, .95, 2, 0)]
T.MATS += [('panzer', 0x4b555b, .6, 0, 0), ('panzer2', 0x353d43, .64, 0, 0), ('panzer3', 0x626d70, .58, 0, 0), ('salzrand', 0x858a86, .86, 0, 0), ('korrosion', 0x4d362a, .86, 0, 0), ('bronze', 0x5e4a36, .5, 1, 0), ('tiefstahl', 0x2c3338, .5, 1, 0), ('keramik', 0x1a1f23, .3, 0, 0), ('blank', 0x9aa3a8, .28, 1, 0),
           ('tiefenlicht', 0x9fe2f2, 1, 4, 0), ('rotlicht', 0xff3a22, 1, 4, 2), ('flutlicht', 0xe4f2ff, 1, 4, 0), ('bernstein', 0xffb347, 1, 4, 0), ('abgrund', 0x1c6f80, 1, 4, 0), ('reaktor', 0x7fd4ff, 1, 4, 0), ('notlicht', 0xff9a58, 1, 4, 0),
           ('ringhaut', 0x71767a, .58, 0, 0), ('ringhaut2', 0x4f565c, .62, 0, 0), ('kachel', 0x2e3035, .78, 0, 0), ('brand', 0x1e1c1b, .92, 0, 0), ('scheibe', 0x12161b, .08, 3, 0), ('folie_g', 0x7a6034, .36, 1, 0), ('warnband', 0x93641f, .62, 0, 0)]
T.MI.update({m[0]: i for i, m in enumerate(T.MATS)})
MI = T.MI
C, S = math.cos, math.sin
hin = D.hin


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


def kreidenadel():
    """Kreidenadel, 44 m: vom Meer aus der Kueste geschnitten, unten hohl gewaschen, von Klueften gespalten, daneben ein kleinerer Stumpf. Fuss 18 m unter Wasser."""
    w = Work(3313); R = w.r; fels(w, 41, 44, 11, 9.4, 0, 0, 150, .5); fels(w, 57, 19, 6.2, 7.0, -9.5, 8.5, 96, .55); w.lathe([(5.4, 41.6), (4.6, 43.4), (2.4, 44.5), (0, 44.9)], 'tang', 40, mod=lambda a, i: 1 + .16 * S(a * 3 + i) + .08 * S(a * 11)); w.objs[-1].matrix_world = w.m[-1] @ Matrix.Translation((-1.2, 0, .6))
    for k in range(17): a = R.uniform(0, 6.28); q = R.uniform(11, 17); s = R.uniform(1.2, 3.4); w.lathe([(0, -s), (s * .8, -s * .6), (s, 0), (s * .75, s * .5), (0, s * .72)], ('kreide', 'kreide2')[k % 2], 11, mod=lambda b, i: 1 + .26 * S(b * 3 + k) + .12 * S(b * 7 + i)); w.objs[-1].matrix_world = w.m[-1] @ Matrix.Translation((C(a) * q, -1.2 - R.uniform(0, 3), S(a) * q)) @ Euler((R.uniform(-.4, .4), a, R.uniform(-.4, .4))).to_matrix().to_4x4()
    return w


def kreidegrat():
    """Schiefergrat, 82 m lang und bis 40 m hoch: vier ineinander gewachsene Klippen, die laengs der Bahn stehen (+x zur Bahn). Zwei Druckleitungen laufen in schweren Schellen an der Wand entlang."""
    w = Work(3371); R = w.r
    for sd, h, rx, rz, x, z in ((71, 25, 8.6, 13, .5, -29), (83, 39.5, 10.4, 15, -1.6, -7.5), (97, 31, 9.0, 13.5, .6, 13.5), (103, 20, 7.8, 11, -.4, 31.5)): fels(w, sd, h, rx, rz, x, z, 132, .56)
    for y, r, m, out in ((9.6, .95, 'tiefstahl', 11.2), (12.4, .55, 'bronze', 10.4)): D.rohr(w, [(out + 1.0 * S(z * .2 + y), y + .9 * S(z * .09), z) for z in range(-38, 39, 7)], r, m, 4.6, 14, 5)
    for z in range(-33, 34, 11): x = 11.2 + 1.0 * S(z * .2 + 9.6); w.box(3.0, 5.6, 1.3, x - 2.0, 10.6 + .9 * S(z * .09), z, 'panzer2', .16); w.box(.7, 6.4, 1.7, x - .6, 10.6 + .9 * S(z * .09), z, 'panzer3', .1); w.beam((x - 5.4, 5.4, z), (x - 1.4, 8.6, z), .8, .7, 'tiefstahl', .08)
    for z in (-16.5, 16.5): D.kessel(w, (12.0, 15.6, z), (0, 1, 0), 1.3, 3.4, 4, 'panzer', 'bronze'); D.nut(w, (13.5, 14.2, z), (13.5, 17.0, z), .24, 'rotlicht')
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


def ast(w, p, d, l, r, tiefe, mat, spitze, flach=None, streu=.42, enden=None):
    """Verzweigte Koralle: jeder Ast teilt sich, die Spitzen sind hell. flach: alle Aeste bleiben in der Ebene mit dieser Normalen."""
    R = w.r; p, d = V(p), V(d).normalized(); q = d.cross(flach if flach else V((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-1, 1)))).normalized(); e = p + d * l; m = p.lerp(e, .5) + q * l * R.uniform(-.1, .1); w.tube([p, m, e], [r, r * .88, r * .76], mat if tiefe > 1 else spitze, 8 if r > .35 else 6 if r > .15 else 5)
    if tiefe <= 0: put(w, w.lathe([(r * .7, -r), (r * .95, 0), (0, r)], spitze, 6), e, hin(d)); return enden.append(e) if enden is not None else None
    for k in range(2 if R.random() < .72 or tiefe < 2 else 3): a = (k * 2 - 1 if k < 2 else 0) * R.uniform(streu * .6, streu * 1.35); ast(w, e - d * r * .3, (d * C(a) + q * S(a)) + V((0, .12, 0)), l * R.uniform(.72, .92), r * .72, tiefe - 1, mat, spitze, flach, streu, enden)


def knolle(w, prof, mat, n=64, seed=0, rau=.05, fein=22):
    p = seed * 1.31; return w.lathe(prof, mat, n, mod=lambda a, i: 1 + rau * S(a * 3 + p + i * .3) + rau * .5 * S(a * 7 - i * .5 + p) + rau * .28 * S(a * fein + i * 1.9))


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
    """Riffwand, 74 m lang und bis 25 m hoch: vier Koepfe aus gebanktem Riffkalk, unten vom Wasser eingeschnuert, oben ueberhaengend, spaerlich bewachsen. Steht laengs der Bahn, beide Seiten sind Schauseiten."""
    w = Work(3439); R = w.r; K = ((211, 17, 8.4, 12.5, 0, -26), (223, 25, 9.6, 13.5, -1.4, -6), (227, 20, 8.8, 12.5, .4, 13), (229, 13.5, 7.4, 9.5, 0, 29)); [riffels(w, sd, h, rx, rz, x, z) for sd, h, rx, rz, x, z in K]; orte = []
    for sd, h, rx, rz, x, z in K:
        for k in range(13): a = R.uniform(-1.3, 1.3) + (PI if k % 2 else 0); t = R.uniform(.1, .96); q = .80 + .40 * min(1, t * 1.2) ** 1.5; orte.append(((x + C(a) * rx * q * .99, h * t * .93, z + S(a) * rz * q * .99), (C(a), .15, S(a))))
        for k in range(4): a = R.uniform(0, 6.28); q = R.uniform(.1, .85); orte.append(((x + C(a) * rx * q, h - .4, z + S(a) * rz * q), (C(a) * .2, 1, S(a) * .2)))
    bewuchs(w, orte, 7, 1.25)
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


KIT = {f.__name__: f for f in (kreidenadel, kreidegrat, kreideblock, kreidezahn, riffwand, riffstock, riffbusch, *D.TEILE, *G.TEILE)}

if __name__ == '__main__':  # (2SB: eigener Rang neben der Startanlage, nur beim eigenen Lauf: andere Welten laden diese Datei mit)
    import raenge
    KIT.update({f.__name__: f for f in raenge.teile('aquilaris')})

if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; out = a[0]; only = [n for n in a[a.index('--only') + 1].split(',') if n] if '--only' in a else list(KIT); pics = a[a.index('--bild') + 1] if '--bild' in a else None; store = out + '.d'; os.makedirs(store, exist_ok=True)
    for name in only:
        t = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); w = KIT[name](); bpy.context.view_layer.update(); z, nv, nt = T.finish(name, w); open(f'{store}/{name}.bin', 'wb').write(z); print(f'{name:16} {nv:6} Ecken {nt:6} Dreiecke {len(z) // 1024:5} kB {time.time() - t:5.1f} s', flush=True)
        if pics: os.makedirs(pics, exist_ok=True); T.picture(f'{pics}/{name}.jpg')
    old = json.load(open(out))['parts'] if os.path.exists(out) else {}
    done = {n: base64.b64encode(open(f'{store}/{n}.bin', 'rb').read()).decode() if os.path.exists(f'{store}/{n}.bin') else old[n] for n in KIT if os.path.exists(f'{store}/{n}.bin') or n in old}
    json.dump({'mats': [[f'{c:06x}', r, k, ch] for _, c, r, k, ch in T.MATS], 'parts': done}, open(out, 'w'), separators=(',', ':')); print(f'{len(done)} von {len(KIT)} Stuecken, {os.path.getsize(out) // 1024} kB', flush=True)
