# Bauwerke und Fels an den beiden Mondstrecken, in Blender modelliert (Schritte 2Q, 2QA, 2QB, 29.12.2026). Alles eigene Entwuerfe.
#
#   blender -b -P tools/blender/oovo.py -- src/assets/kits/oovo.json [--only wabenturm,findling] [--bild /ordner]
#
# Gefaengnis, "Block 07": Jede Zelle ist eine Druckkapsel mit sechs Ecken, die sich herausziehen und wegfliegen laesst. Aus ihnen bestehen Tuerme und Riegel. Helles Blech,
# wenig Ocker, warmes Licht hinter Sehschlitzen. Dazwischen Kraterwaende mit abgerutschten Terrassen.
# Henker-Sprint, "Die Grube": Block 12 ist gerissen, der Tagebau steht still. Wer blieb, wohnt in Kapseln unter Goldfolie. Rost, Russ, ein toter Schaufelradbagger, Strossen im Fels.
# Kein Teil steht an beiden Strecken. Werkzeuge und Format wie in tatooine.py. Danach immer: node tools/blender/pack.mjs src/assets/kits/oovo.json und npm run build.
# +x zeigt zur Bahn, y nach oben, z laengs der Bahn. Tore und Spanten: x quer ueber die Bahn.
import base64, json, math, os, random, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh, bpy
from mathutils import noise
import tatooine as T
from tatooine import Euler, Matrix, PI, V, Work
from ando import bogen, gewoelbe, put, quer

# Neue Stoffe nur hinten anfuegen, die Nummern stehen in den fertigen Teilen
T.MATS += [('blech', 0x9a9da2, .5, 0, 0), ('blech2', 0x74787f, .56, 0, 0), ('blech3', 0x54585e, .6, 0, 0), ('druck', 0x3b3f46, .55, 1, 0), ('signal', 0xb9822a, .58, 0, 0), ('scheibe', 0x12161b, .08, 3, 0), ('zelllicht', 0xffcf8c, 1, 4, 0), ('suchlicht', 0xe6f1ff, 1, 4, 0),
           ('regolith', 0x77756f, .97, 2, 0), ('brekzie', 0x646360, .93, 2, 0), ('brekzie2', 0x5a5959, .92, 2, 0), ('auswurf', 0x7c7a74, .96, 2, 0),
           ('folie', 0xc99a3a, .26, 1, 0), ('folie2', 0xa06a2a, .34, 1, 0), ('rost', 0x6d4430, .82, 0, 0), ('huelle', 0x8a8279, .64, 0, 0), ('huelle2', 0x5d564f, .68, 0, 0), ('innen', 0x191716, .9, 0, 0), ('grube', 0x48433f, .94, 2, 0), ('grube2', 0x3e3a37, .93, 2, 0), ('ader', 0x9a5b34, .5, 1, 0), ('staub', 0x5d564e, .97, 2, 0), ('notlicht', 0xff8a48, 1, 4, 0), ('kalt', 0xa9d4ff, 1, 4, 0), ('plane', 0x7a6a55, .92, 3, 0), ('seil', 0x8d8270, .95, 3, 0)]
# Nur beim eigenen Lauf: ilum.py und malastare.py laden diese Datei mit, dort wuerden drei Stoffe mehr alle folgenden Nummern verschieben (2QD)
if __name__ == '__main__': T.MATS += [('algen', 0x26452a, .1, 0, 0), ('algen2', 0x3a5c33, .12, 0, 0), ('algenlicht', 0xa9d48c, 1, 4, 0)]
T.MI.update({m[0]: i for i, m in enumerate(T.MATS)})
MI = T.MI
C, S = math.cos, math.sin
hin = lambda d: V((0, 1, 0)).rotation_difference(V(d).normalized()).to_matrix().to_4x4()
achse = lambda x, y, z: Matrix((V(x).normalized(), V(y).normalized(), V(z).normalized())).transposed().to_4x4()
Z = V((0, 0, 1))


# ---------------------------------------------------------------- Werkzeuge
def six(x, r, q=1.0): return [V((x, S(PI / 2 + k * PI / 3) * r * q, C(PI / 2 + k * PI / 3) * r * q)) for k in range(6)]


def wabe(w, L, r, m='blech', art=0, ring='druck', licht='zelllicht', marke='signal'):
    """Zellenkapsel: sechseckiger Druckkoerper laengs +x, Rueckseite bei x = 0. art 0 belegt, 1 dunkel, 2 aufgerissen."""
    f = L - .66; w.loft([six(-.3, r, .84), six(.1, r, .97), six(L - .5, r, .97), six(L - .1, r, .93), six(L, r, .86), six(L - .06, r, .78), six(f, r, .72)], m, 0, .05); w.loft([six(L * .42, r, 1.0), six(L * .42 + .28, r, 1.0)], ring, 0, .04)
    if art == 2: w.loft([six(f + .02, r, .70), six(f + .06, r, .69)], 'innen', 0, 0); [w.beam((f, r * a, r * b), (f + R_(w, .4, 1.5), r * a * 1.1 + R_(w, -.4, .4), r * b * 1.2), .09, .05, ring) for a, b in ((.5, .3), (-.4, .42), (.1, -.6), (-.55, -.2))]; return
    w.box(.1, r * .17, r * .86, f + .03, r * .27, 0, licht if art == 0 else 'scheibe', .02); w.box(.3, r * .07, r * 1.08, f + .1, r * .42, 0, ring, .02); w.box(.22, r * .06, r, f + .08, r * .12, 0, ring, .02)
    put(w, w.lathe([(r * .33, -.05), (r * .35, .13), (r * .26, .2), (0, .2)], 'blech3' if ring == 'druck' else ring, 12), (f, -r * .24, 0), hin((1, 0, 0))); w.box(.24, r * .1, r * .3, L - .22, -r * .8, 0, marke, .02)


def R_(w, a, b): return w.r.uniform(a, b)


def gitter(w, a, b, s0, s1, n, mat='druck', d=.2, weg=()):
    """Vierkantiges Fachwerk von a nach b, halbe Weite s0 bis s1. weg: Felder, in denen Staebe fehlen."""
    a, b = V(a), V(b); t = (b - a).normalized(); x = (V((0, 1, 0)) if abs(t.y) < .9 else Z).cross(t).normalized(); y = t.cross(x); ek = lambda i: [a.lerp(b, i / n) + (x * p + y * q) * (s0 + (s1 - s0) * i / n) for p, q in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
    for i in range(n):
        p, q = ek(i), ek(i + 1)
        for k in range(4):
            if i in weg and k % 2: continue
            w.beam(p[k], q[k], d * 1.5, d * 1.5, mat); w.beam(p[k], q[(k + 1) % 4], d, d * .7, mat); w.beam(q[k], q[(k + 1) % 4], d, d * .7, mat)


def haut(w, f, nu, nv, mat, dick=.08, mat2=None):
    """Blech oder Folie f(u, v) mit echter Dicke."""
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


def plane(w, a, b, c, d, sack=.7, mat='folie', mat2='folie2', seed=0, nu=22, nv=16):
    """Goldfolie zwischen vier Punkten: haengt durch und ist zerknittert."""
    a, b, c, d = V(a), V(b), V(c), V(d); n = (b - a).cross(d - a).normalized(); n = n if n.y > 0 else -n
    def f(u, v): p = a.lerp(b, u).lerp(d.lerp(c, u), v); k = noise.noise(p * .9 + V((seed, 0, 0))) * .2 + noise.noise(p * 2.7 + V((0, seed, 0))) * .1; return p + n * (k - sack * 4 * u * (1 - u) * 4 * v * (1 - v) * .5)
    haut(w, f, nu, nv, mat, .04, mat2)


def brocken(w, seed, sx, sy, sz, stoffe, sub=4, schnitte=11, gruben=7, oben='regolith', y=0.0, rau=1.0, at=(0, 0, 0)):
    """Fels ohne Wetter: von Einschlaegen gebrochen, Flaechen und Kanten, Naepfe mit Rand, oben Staub."""
    R = random.Random(seed); rund = lambda: V((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized(); E = [(rund(), R.uniform(.52, .84)) for _ in range(schnitte)]; G = [(rund(), R.uniform(.14, .42)) for _ in range(gruben)]; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); o = V((seed * 1.7, seed * .9, seed * 2.3))
    for v in bm.verts:
        p = v.co.normalized(); q = p.copy()
        for n, d in E:
            e = q.dot(n) - d
            if e > 0: q -= n * e * .95
        for c, r in G:
            a = (p - c).length
            if a < r * 1.35: q *= 1 - .34 * r * max(0, 1 - (a / r) ** 2) + .07 * r * math.exp(-((a / r - 1.08) / .13) ** 2)
        f = p * 2.1 + o; q *= 1 + rau * (.10 * noise.fractal(f, 1, 2.1, 5) + .07 * (.45 - noise.voronoi(f * 1.6)[0][0]) + .02 * noise.noise(f * 6)); v.co = V((q.x * sx, q.y * sy + y, q.z * sz)) + V(at)
    ob = w.add(bm, stoffe[0], 0)
    for f in ob.data.polygons: c = f.center; k = noise.noise(c * .23 + o) + .5 * noise.noise(c * .9 + o); f.material_index = MI[oben if f.normal.y > .72 + .25 * k else stoffe[1] if k > .16 else stoffe[0]]
    return ob


def wand(seed, H, B, stufen, stoffe, art='krater', L=41, nu=184, nv=50):
    """Lange Felswand, 82 m: 'krater' mit abgerutschten Terrassen, 'grube' mit Strossen, Bohrrillen und Erzadern. Schaut nach +x."""
    w = Work(seed); R = w.r; o = V((seed * .37, seed * .11, seed * .53)); bm = bmesh.new(); g = []; grat = -.22; grube = art == 'grube'; oben, hell, dunkel = stoffe
    def punkt(u, v):
        z = -L + 2 * L * u; s = 2 * v - 1; e = min(1, (1 - abs(2 * u - 1)) * 4.2) ** .75; z0 = z + 2.4 * noise.noise(V((z * .09, s, seed))); K = H * (.74 + .36 * noise.fractal(V((z * .045, seed * .7, 0)), 1, 2.1, 4)) * e
        if s < grat: t = (s + 1) / (grat + 1); y = K * t ** .85
        else:
            t = (1 - s) / (1 - grat); q = t * stufen + (0 if grube else .5 * noise.noise(V((z * .06, t * 2, seed + 4))) * min(1, t * 3) * min(1, (1 - t) * 5)); q = min(stufen - 1e-4, max(0, q)); f = math.floor(q); r = q - f; h = .34 if grube else .5; y = K * (f + (min(1, r / h) ** (1.0 if grube else .8)) * (.96 if grube else .9) + (.04 if grube else .1) * r) / stufen
        x = s * B * (.82 + .3 * noise.noise(V((z * .07, 3, seed)))) + 1.2 * noise.noise(V((z * .19, y * .1, seed)))
        p = V((x, y - 13 * (1 - min(1, e * 1.3)) - (13 * max(0, abs(s) - .86) / .14), z0)); d = p * .16 + o; k = .9 * noise.fractal(d, 1, 2.1, 5) + 1.0 * (.42 - noise.voronoi(d * 1.9)[0][0]) + .35 * (.42 - noise.voronoi(d * 5.2)[0][0]) + .16 * noise.noise(p * .9)
        if grube and s > grat: k = k * .62 + .16 * (abs(S(z * 2.1)) - .5) * (1 if r < h else 0)
        return p + V((k * (1.35 if s > grat else -1), k * .75, .35 * noise.noise(d * 3)))
    for i in range(nu + 1): g.append([bm.verts.new(punkt(i / nu, j / nv)) for j in range(nv + 1)])
    for a, b in zip(g, g[1:]):
        for j in range(nv): bm.faces.new((a[j], a[j + 1], b[j + 1], b[j]))
    ob = w.add(bm, hell, 0)
    for f in ob.data.polygons:
        c = f.center; n = f.normal; k = noise.noise(c * .11 + o) + .5 * noise.noise(c * .47 + o); ader = grube and abs(noise.noise(V((c.z * .05, c.y * .22 + c.z * .03, seed)))) < .035 and n.y < .6
        f.material_index = MI['ader' if ader else oben if abs(n.y) > .74 + .16 * k else dunkel if k > .12 or (grube and S(c.y * 1.4 + k) > .7) else hell]
    for i in range(26): z = R.uniform(-L * .9, L * .9); q = R.uniform(.5, 1.9); brocken(w, seed + i * 7, q, q * .8, q * 1.1, (hell, dunkel), 2, 7, 1, oben, at=(R.uniform(B * .62, B * 1.05), R.uniform(-.2, .7), z))
    return w


def strahler(w, x, y, z, ziel, r=.7, licht='suchlicht', m='blech3'):
    put(w, w.lathe([(r * .5, -r * 1.5), (r * .95, -r * 1.2), (r * 1.08, .05), (r * .94, .12), (r * .9, -.05)], m, 22), (x, y, z), hin(ziel)); put(w, w.lathe([(r * .9, -.02), (r * .5, .07), (0, .1)], licht, 18), (x, y, z), hin(ziel))


# ================================================================ Gefaengnis, Block 07
def wabenturm():
    """Wabenturm, 64 m: vierzehn Kraenze aus Zellenkapseln um einen Kern, jeder verdreht. Manche sind ausgefahren, manche fehlen. Zwei Dockarme, oben die Leitwarte."""
    w = Work(4101); R = w.r; r = 2.35; h = r * 1.52
    w.lathe([(5.6, -16), (5.6, 1), (4.7, 3.4), (4.2, 6), (4.2, 55), (5.0, 56.2), (5.0, 57.2)], 'blech3', 14, bevel=.08)
    for row in range(14):
        y = 5.8 + row * h; k0 = 1 - .22 * abs(row - 6) / 7
        for k in range(7):
            a = (k + .5 * (row % 2)) / 7 * 2 * PI + row * .05
            if R.random() < .07: w.at(C(a) * 4.1, y, S(a) * 4.1, 0, -a, 0); w.loft([six(-.2, r, .8), six(.5, r, .8)], 'druck', 0, .05); w.loft([six(.5, r, .7), six(.54, r, .69)], 'innen', 0, 0); w.pop(); continue
            w.at(C(a) * 3.9, y, S(a) * 3.9, 0, -a, 0); wabe(w, R.choice((5.2, 5.4, 6.3, 7.9)) * k0, r * .985, R.choice(('blech', 'blech', 'blech2', 'blech', 'blech3')), 0 if R.random() < .6 else 1); w.pop()
    for k in range(7): a = (k + .25) / 7 * 2 * PI; w.tube([(C(a + y * .013) * 5.9, y, S(a + y * .013) * 5.9) for y in range(0, 57, 4)], .2, 'druck', 6)
    for y in (31.4, 12.2):
        w.lathe([(4, y - .5), (11.4, y - .28), (11.5, y + .02), (4, y + .12)], 'blech3', 44); w.tube([(C(k / 44 * 2 * PI) * 11.3, y + 1.15, S(k / 44 * 2 * PI) * 11.3) for k in range(45)], .055, 'signal', 5)
        for k in range(22): a = k / 22 * 2 * PI; w.beam((C(a) * 11.3, y, S(a) * 11.3), (C(a) * 11.3, y + 1.15, S(a) * 11.3), .08, .08, 'signal')
    for a, y, L in ((.75, 43, 11), (3.7, 25, 9), (5.2, 50, 7)):
        w.at(C(a) * 6, y, S(a) * 6, 0, -a, 0); gitter(w, (0, 0, 0), (L, 0, 0), 1.0, .7, 5, 'blech2', .16); put(w, w.lathe([(1.5, -.5), (2.1, -.5), (2.2, .4), (1.7, .7), (1.5, .3)], 'signal', 28), (L + .4, 0, 0), hin((1, 0, 0))); [strahler(w, L - 1, -1.1, q, (.5, -1, q * .3), .4) for q in (-.8, .8)]; w.pop()
    w.lathe([(4.6, 57), (7.0, 58.4), (7.3, 59.4), (7.1, 59.6)], 'blech', 40); w.lathe([(7.0, 59.5), (7.35, 60.7), (6.9, 61.7)], 'scheibe', 40); w.lathe([(7.2, 61.6), (7.2, 62.1), (4.4, 63.4), (1.6, 63.8), (0, 63.9)], 'blech2', 40)
    for k in range(20): a = k / 20 * 2 * PI; w.beam((C(a) * 7.15, 59.4, S(a) * 7.15), (C(a) * 7.05, 61.9, S(a) * 7.05), .16, .2, 'blech3')
    for a in (.3, 2.4, 4.5): strahler(w, C(a) * 6.6, 57.6, S(a) * 6.6, (C(a), -.8, S(a)), .85)
    w.tube([(0, 63.6, 0), (.1, 70, 0), (0, 74, 0)], [.22, .13, .05], 'druck', 7); w.lathe([(0, 74), (.32, 74.2), (.3, 74.6), (0, 74.8)], 'alarm', 12); [w.beam((q, 63.4, 1.6), (q * 1.1, 67 + q, 1.6), .1, .1, 'druck') for q in (-1.5, 1.2)]
    for k in range(6): a = (k + .5) / 6 * 2 * PI; w.beam((C(a) * 12.4, -15, S(a) * 12.4), (C(a) * 4.8, 10.5, S(a) * 4.8), 1.7, 1.2, 'blech2', .12); w.box(3.4, 1.4, 3.4, C(a) * 10.2, -5.6, S(a) * 10.2, 'blech3', .2, ry=-a)
    put(w, w.lathe([(2.3, -.6), (2.9, -.4), (2.9, .5), (2.3, .7), (2.2, .1)], 'signal', 32), (5.5, 2.9, 0), hin((1, 0, 0))); put(w, w.lathe([(2.25, .1), (1.2, .3), (0, .34)], 'blech2', 28), (5.4, 2.9, 0), hin((1, 0, 0))); return w


def zellenriegel():
    """Zellenriegel, 48 m lang: vier Reihen Waben auf Stuetzen, davor der Laufgang der Waechter, auf dem Dach Kuehlbleche."""
    w = Work(4103); R = w.r; r = 2.35; w.box(5.6, 17.4, 47.4, -3.6, 12.6, 0, 'blech3', .25); w.box(6.6, .7, 48.6, -3.4, 21.6, 0, 'blech2', .15); w.box(6.6, .9, 48.6, -3.4, 3.6, 0, 'blech2', .15)
    for row in range(4):
        for k in range(12 - row % 2):
            if R.random() < .05: continue
            w.at(-1.1, 6.5 + row * 3.58, (k - 5.5 + .5 * (row % 2)) * 4.1); wabe(w, R.choice((3.5, 3.6, 4.3, 5.4)), r * .985, R.choice(('blech', 'blech', 'blech2', 'blech3')), 0 if R.random() < .55 else 1); w.pop()
    for i in range(6): z = -21.5 + i * 8.6; w.beam((-5.2, -15, z), (-4.6, 4, z), 1.5, 1.5, 'blech2', .1); w.beam((.4, -15, z), (-.6, 4, z), 1.3, 1.3, 'blech2', .1); w.beam((-5, -7, z), (-.2, 2.6, z), .5, .5, 'druck')
    w.box(2.8, .22, 48.6, 2.2, 3.5, 0, 'druck', .04); [w.tube([(3.5, y, -24.2), (3.5, y, 24.2)], .06, 'signal', 5) for y in (4.1, 4.7)]
    for i in range(25): z = -24 + i * 2; w.beam((3.5, 3.5, z), (3.5, 4.7, z), .08, .08, 'signal'); w.box(.5, .12, .9, 2.8, 3.33, z + 1, 'suchlicht', .02) if i % 4 == 1 and i < 24 else None
    for i in range(13): w.box(4.8, 3.2, .14, -3.5, 23.7, -21.6 + i * 3.6, 'blech', .03, rz=.06); w.box(5.2, .2, .3, -3.5, 22.1, -21.6 + i * 3.6, 'druck', .03)
    for x in (-1.3, -5.6): w.tube([(x, 22.4, -23.4), (x, 22.4, 23.4)], .3, 'druck', 8)
    for q in (-1, 1): w.box(4.8, 15.2, .5, -3.6, 12.6, q * 23.9, 'blech', .1); w.box(1.6, 6.4, .3, -3.6, 13, q * 24.2, 'signal', .05); strahler(w, -.6, 22.4, q * 23.6, (1, -.7, q * .4), .8)
    w.junk(-6, -1, -22, 22, 22, 26, ('blech2', 'blech3', 'druck', 'signal'), 1.7); return w


def wachnadel():
    """Wachnadel, 36 m: drei geschwungene Beine, die sich in halber Hoehe fast treffen, darauf eine Linse mit dunklem Glasband."""
    w = Work(4105)
    for a in (.5, .5 + 2 * PI / 3, .5 + 4 * PI / 3): w.tube(bogen((C(a) * 11, -15, S(a) * 11), (C(a) * 8, 4, S(a) * 8), (C(a) * .4, 14, S(a) * .4), (C(a) * 3.4, 28.6, S(a) * 3.4), 26), [1.25 - .75 * i / 26 for i in range(27)], 'blech2', 14); w.beam((C(a) * 8.6, -2.4, S(a) * 8.6), (C(a) * 7.0, 4.6, S(a) * 7.0), 1.9, .5, 'signal', .08); w.lathe([(2.6, -4), (2.4, -1.4), (1.7, -.4)], 'blech3', 20); w.objs[-1].matrix_world = Matrix.Translation((C(a) * 9.5, 0, S(a) * 9.5))
    for y, r in ((15.4, 2.1), (19.6, 2.3)): w.lathe([(r * .7, y - .35), (r * 1.1, y - .3), (r * 1.1, y + .3), (r * .7, y + .35)], 'druck', 26)
    w.lathe([(0, 26.4), (2.2, 26.8), (5.2, 28.5), (6.9, 30.2), (7.0, 30.6)], 'blech', 48); w.lathe([(6.8, 30.5), (7.15, 31.4), (6.6, 32.3)], 'scheibe', 48); w.lathe([(6.9, 32.2), (6.8, 32.7), (4.2, 34.1), (1.4, 34.8), (0, 34.9)], 'blech2', 48)
    for k in range(18): a = k / 18 * 2 * PI; w.beam((C(a) * 7.0, 30.5, S(a) * 7.0), (C(a) * 6.75, 32.4, S(a) * 6.75), .14, .18, 'blech3')
    w.tube([(C(k / 40 * 2 * PI) * 5.9, 28.9, S(k / 40 * 2 * PI) * 5.9) for k in range(41)], .14, 'zelllicht', 6); w.beam((3.8, 27.2, 0), (5.6, 25.4, 0), .5, .7, 'druck'); strahler(w, 6.4, 25.0, 0, (1, -.85, 0), 1.5); [strahler(w, 5.2, 27.0, q, (1, -.7, q * .4), .5) for q in (-2.6, 2.6)]
    w.tube([(-1, 34.7, 0), (-1.1, 40, 0)], [.12, .04], 'druck', 6); w.lathe([(0, 0), (1.6, .35), (1.7, .5), (.4, .2), (0, .16)], 'blech', 26); w.objs[-1].matrix_world = Matrix.Translation((1.6, 35.6, 1.4)) @ hin((.6, 1, .5)); w.beam((1.4, 34.4, 1.2), (1.6, 35.6, 1.4), .16, .16, 'druck'); return w


def schleusentor():
    """Schleusentor: ein Druckschott quer ueber der Bahn, die Lamellen seiner Blende sind eingefahren. Halbe Weite 43, darunter 26 m frei."""
    w = Work(4107); pts = bogen((-43, -17, 0), (-48, 22, 0), (-29, 36.5, 0), (0, 36.5, 0), 34)[:-1] + bogen((0, 36.5, 0), (29, 36.5, 0), (48, 22, 0), (43, -17, 0), 34); N = len(pts) - 1
    w.loft(quer(pts, lambda q: 3.0 + 2.0 * abs(2 * q - 1) ** 2.2, lambda q: 4.4 + 1.8 * abs(2 * q - 1) ** 2, 12, 6.0), 'blech', 1, .06, tints=('blech', 'blech2', 'blech3'), gap=.18, deep=.14)
    for i in range(7, N - 6, 3):
        p = pts[i]; t = (pts[i + 1] - pts[i - 1]).normalized(); n = V((t.y, -t.x, 0)); n = n if n.dot(V((0, 6, 0)) - p) > 0 else -n; m = achse(t, n, t.cross(n)); q = p + n * 2.3
        for z in (-1.5, 1.5): put(w, w.slab([(-2.9, 0), (2.9, 0), (2.3, 3.0), (-.9, 4.3)], .55, 'blech3', .08), q + Z * z, m); put(w, w.slab([(-1.1, 3.5), (2.0, 2.45), (2.25, 2.95), (-.9, 4.05)], .72, 'signal' if i % 2 else 'druck', .04), q + Z * z, m)
        put(w, w.box(.8, .5, 1.7, mat='zelllicht', bevel=.05), q + n * .7, m); [put(w, w.lathe([(.55, -.2), (.62, .3), (.4, .5), (0, .5)], 'druck', 10), p + Z * z * 4.6 + n * .4, hin((0, 0, z))) for z in (-1, 1)]
    w.box(11, 3.4, 7.4, 0, 41.2, 0, 'blech2', .35, top=.86); w.box(10.4, 1.2, 7.6, 0, 41.4, 0, 'scheibe', .1); w.box(12, .5, 8.4, 0, 43.1, 0, 'blech3', .15); w.junk(-4, 4, -3, 3, 43.3, 12, ('blech2', 'druck', 'signal'), 1.4); [strahler(w, x, 40, z * 3.9, (x * .1, -1, z * .5), .8) for x in (-4, 4) for z in (-1, 1)]; w.tube([(3, 43, 0), (3.1, 50, 0)], [.16, .05], 'druck', 6)
    for x in (-1, 1):
        w.box(13, 9, 13.5, x * 43.5, -4.5, 0, 'blech3', .5, top=.84); w.box(9, 1.6, 11, x * 43.5, .7, 0, 'signal', .15); [w.beam((x * 49, -14, z), (x * 45, 12, z * .7), 1.4, 1.4, 'blech2', .1) for z in (-5.6, 5.6)]; [w.tube([(x * 38.6, -3, z), (x * 40.2, 10, z), (x * 41, 20, z)], .42, 'druck', 9) for z in (-3.4, 3.4)]
    return w


def dockarm():
    """Dockarm mit Ueberfuehrer: Ein Ausleger haelt ein flaches Schiff, unter seinem Bauch haengen sechs Zellenkapseln."""
    w = Work(4109); R = w.r; w.lathe([(3.4, -15), (3.4, -1), (2.5, 1), (1.7, 3), (1.6, 19), (2.4, 20), (2.4, 22.4), (0, 22.8)], 'blech2', 12, bevel=.08); w.objs[-1].matrix_world = Matrix.Translation((-6, 0, -9)); gitter(w, (-6, 20.6, -9), (-3, 20.6, 9), 1.3, 1.0, 7, 'blech3', .2); w.beam((-6, 9, -9), (-4.4, 19.6, 0), .7, .7, 'druck'); [w.beam((-3.6 + x, 20, 7), (-3.6 + x, 16.4, 7), .5, .7, 'signal') for x in (-1.4, 1.4)]
    sec = lambda t: [V((-3.6 + 5.2 * (S(PI * min(1, max(.02, t)) ** .8)) ** .55 * C(a) * (1 if abs(C(a)) < .99 else 1.04), 14.6 + 1.75 * S(PI * min(1, max(.02, t)) ** .8) ** .6 * S(a) * (1 if S(a) > 0 else .7), -4 + 21 * t)) for a in (k / 26 * 2 * PI for k in range(26))]
    w.loft([sec(i / 24) for i in range(25)], 'blech', 1, .04, tints=('blech', 'blech', 'blech2'), gap=.12, deep=.07); w.box(6.4, .7, 1.6, -3.6, 15.2, 14.6, 'scheibe', .2, rx=.4); w.box(3.4, .5, 9, -3.6, 16.5, 6, 'blech3', .15)
    for k in range(3):
        for x in (-1, 1): w.at(-3.6 + x * .6, 12.2, 1.6 + k * 4.0, 0, 0 if x > 0 else PI, 0); wabe(w, 4.0, 1.9, R.choice(('blech2', 'blech3')), (k + (x > 0)) % 2); w.pop()
    for x in (-3, 3): put(w, w.lathe([(.5, -2), (1.25, -1.6), (1.35, 1.2), (1.05, 2.2), (.8, 1.2)], 'druck', 26), (-3.6 + x, 14.8, -4.6), hin((0, 0, -1))); put(w, w.lathe([(.85, 1.2), (0, 1.0)], 'innen', 20), (-3.6 + x, 14.8, -4.6), hin((0, 0, -1)))
    [strahler(w, -3.6 + x, 13.6, 16.2, (x * .2, -.4, 1), .4) for x in (-1.6, 1.6)]; w.tube([(-6, 4, -7.2), (-4, 8, -3), (-3.6, 13, -1)], .2, 'druck', 7); return w


def kuehlfaecher():
    """Kuehlfaecher, 21 m: neun Radiatoren stehen wie eine Hand gegen den Himmel und geben die Waerme des Blocks ab."""
    w = Work(4111); w.lathe([(3.6, -12), (3.4, .2), (2.4, 1.4), (1.3, 2.4), (1.1, 6), (1.7, 7), (1.6, 8), (0, 8.4)], 'blech3', 20, bevel=.05)
    for i in range(9):
        a = (i - 4) * .3; m = Euler((a, 0, 0)).to_matrix().to_4x4() @ Euler((0, PI / 2, 0)).to_matrix().to_4x4(); put(w, w.slab([(-.8, 1.8), (.8, 1.8), (1.75, 13), (-1.75, 13)], .16, 'blech' if i % 3 else 'blech2', .03), (0, 6.8, 0), m)
        for q in (.35, .7, 1.05): put(w, w.box(3.2 * q + .3, .18, .34, mat='druck', bevel=.03), V((0, 6.8, 0)) + V((0, C(a), S(a))) * (1.8 + 11 * q * .92), m)
        put(w, w.box(3.7, .3, .4, mat='signal', bevel=.03), V((0, 6.8, 0)) + V((0, C(a), S(a))) * 13, m)
    w.tube([(.7, 0, 1.2), (.9, 4, 1.0), (.5, 7, .3)], .26, 'druck', 8); w.tube([(.7, 0, -1.2), (.9, 4, -1.0), (.5, 7, -.3)], .26, 'signal', 8); w.junk(-2.6, 2.6, -2.6, 2.6, 1.1, 8, ('blech2', 'druck'), 1.2); return w


def foerderkran():
    """Foerderkran, 31 m: vier Beine, oben das Seilrad, unten haengt der Kuebel mit Erz ueber dem Schacht."""
    w = Work(4113); R = w.r; F = [(x, z) for x in (-1, 1) for z in (-1, 1)]; p = lambda x, z, y: V((x * (6.4 - 4.6 * y / 27), y, z * (5.4 - 3.8 * y / 27)))
    for x, z in F: w.beam(p(x, z, -13), p(x, z, 27), .75, .75, 'blech2', .08)
    for y0, y1 in ((0, 6.5), (6.5, 13), (13, 19), (19, 24.5)):
        for (x, z), (x2, z2) in (((-1, -1), (-1, 1)), ((1, -1), (1, 1)), ((-1, -1), (1, -1)), ((-1, 1), (1, 1))): w.beam(p(x, z, y1), p(x2, z2, y1), .34, .34, 'blech3'); (w.beam(p(x, z, y0), p(x2, z2, y1), .24, .24, 'druck'), w.beam(p(x2, z2, y0), p(x, z, y1), .24, .24, 'druck')) if y0 > 0 else None
    w.box(5, .5, 5, 0, 26.4, 0, 'blech3', .08); rad = Euler((PI / 2, 0, 0)).to_matrix().to_4x4(); put(w, w.lathe([(3.4, -.5), (3.9, -.5), (3.6, 0), (3.9, .5), (3.4, .5)], 'signal', 44), (0, 29.6, 0), rad); put(w, w.lathe([(0, -.9), (.6, -.8), (.7, 0), (.6, .8), (0, .9)], 'druck', 18), (0, 29.6, 0), rad); [w.beam((0, 29.6, 0), (C(a) * 3.5, 29.6 + S(a) * 3.5, 0), .3, .24, 'signal') for a in (k * PI / 4 for k in range(8))]; [w.beam((x, 26.6, z), (0, 29.6, z), .45, .45, 'blech2') for x in (-1.8, 1.8) for z in (-1.1, 1.1)]
    for x in (-3.6, 3.6): w.tube([(x, 29.6, 0), (x * .35, 11.6, 0)] if x > 0 else [(x, 29.6, 0), (-11, 3, 0)], .08, 'druck', 5)
    w.lathe([(.5, 4.2), (1.9, 5), (2.5, 8.2), (2.6, 8.6), (2.3, 8.6), (2.1, 7.4)], 'blech3', 10, bevel=.06); w.beam((-2.4, 8.4, 0), (1.26, 11.6, 0), .16, .16, 'druck'); w.beam((2.4, 8.4, 0), (1.26, 11.6, 0), .16, .16, 'druck'); [brocken(w, 50 + i, .8, .7, .8, ('brekzie', 'brekzie2'), 2, 6, 0, 'brekzie2', at=(R_(w, -1.3, 1.3), 8 + R_(w, 0, .6), R_(w, -1.3, 1.3))) for i in range(7)]
    w.lathe([(3.4, -3), (4.6, -.6), (4.4, .9), (3.6, 1.0), (3.4, -2)], 'blech3', 28); w.box(5.4, 5, 7, -12, 1.4, 0, 'blech2', .2, top=.92); w.box(.3, 1, 4.4, -9.3, 2.4, 0, 'zelllicht', .05); w.junk(-14, -10, -3, 3, 3.9, 9, ('blech3', 'druck', 'signal'), 1.5); [strahler(w, x * 1.7, 25.4, z * 1.6, (x, -1.6, z), .6) for x, z in F]; return w


def erzlaster():
    """Erzlaster, 15 m: sechs Netzraeder, eine Mulde voll Gestein, vorn eine Wabe als Kanzel."""
    w = Work(4115); R = w.r; w.box(3.6, .9, 13, 0, 2.6, 0, 'blech3', .12); rad = hin((1, 0, 0))
    for z in (-4.6, 0, 4.6):
        for x in (-1, 1): put(w, w.lathe([(1.35, -.8), (1.85, -.75), (1.95, 0), (1.85, .75), (1.35, .8), (1.3, 0)], 'druck', 56, mod=lambda a, i: 1 + .035 * (1 if S(a * 14) > 0 else -1)), (x * 3.1, 1.75, z), rad); put(w, w.lathe([(0, -.55), (.7, -.5), (.75, .3), (.4, .6), (0, .62)], 'blech2', 18), (x * 3.1, 1.75, z), rad); [w.beam((x * 3.1, 1.75, z), (x * 3.1, 1.75 + S(a) * 1.4, z + C(a) * 1.4), .22, .16, 'blech2') for a in (k * PI / 3 for k in range(6))]; w.beam((x * 1.6, 2.6, z), (x * 2.7, 1.8, z), .4, .5, 'signal')
    q = [(-2.6, 3.4), (2.6, 3.4), (3.4, 6.2), (-3.4, 6.2)]; w.loft([[V((x * k, y, z)) for x, y in q] for z, k in ((-6.4, .9), (-6.2, 1), (2.6, 1), (2.8, .9))], 'signal', 0, .1); [w.beam((x * 3.05, 3.4, z), (x * 3.5, 6.3, z), .25, .3, 'blech3') for x in (-1, 1) for z in (-5.4, -3, -.6, 1.8)]
    [brocken(w, 90 + i, R_(w, .7, 1.4), R_(w, .5, 1.0), R_(w, .7, 1.4), ('brekzie', 'brekzie2'), 2, 6, 1, 'brekzie2', at=(R_(w, -2.2, 2.2), 6.2 + R_(w, 0, .7), R_(w, -5.4, 1.8))) for i in range(18)]
    w.at(0, 5.0, 3.6, 0, -PI / 2, 0); wabe(w, 3.4, 1.9, 'blech', 1); w.pop(); w.box(2.8, .8, .2, 0, 5.5, 6.7, 'scheibe', .05); [strahler(w, x, 3.4, 6.7, (0, -.15, 1), .36) for x in (-1.3, 1.3)]; w.tube([(1.5, 6.4, 4), (1.6, 9, 4)], [.08, .03], 'druck', 5); return w


def containerstapel():
    """Fuenf sechseckige Frachtrollen, gestapelt wie Waben, mit Gurten."""
    w = Work(4117)
    for x, y, m in ((-3.2, 1.6, 'blech2'), (0, 1.6, 'signal'), (3.2, 1.6, 'blech'), (-1.6, 4.4, 'blech3'), (1.6, 4.4, 'blech')):
        w.at(x, y, 0, 0, PI / 2, 0); w.loft([six(-4, 1.75, .8), six(-3.8, 1.75, .97), six(3.8, 1.75, .97), six(4, 1.75, .8)], m, 0, .06); [w.loft([six(q, 1.75, 1.0), six(q + .3, 1.75, 1.0)], 'druck', 0, .04) for q in (-2.8, -.15, 2.5)]; [put(w, w.lathe([(.7, 0), (.72, .14), (.4, .2), (0, .2)], 'druck', 12), (q * 4, 0, 0), hin((q, 0, 0))) for q in (-1, 1)]; w.pop()
    w.box(10, .4, 7, 0, -.1, 0, 'blech3', .1); w.box(9.6, 5, 6.6, 0, -2.7, 0, 'brekzie', .5); return w


def bahnleuchte():
    """Bahnleuchte, 5 m: ein gebogener Arm, darunter eine sechseckige Laterne."""
    w = Work(4119); w.lathe([(.7, -4), (.62, .1), (.36, .5), (.2, .7)], 'blech3', 6, bevel=.03); w.tube(bogen((0, .4, 0), (-.2, 3, 0), (0, 5.4, 0), (1.5, 5.3, 0), 14), [.17 - .005 * i for i in range(15)], 'blech2', 8); put(w, w.lathe([(0, .5), (.35, .42), (.62, .05), (.6, -.12), (.5, -.12)], 'signal', 6), (1.5, 5.0, 0)); put(w, w.lathe([(.5, -.08), (.34, -.3), (0, -.36)], 'zelllicht', 12), (1.5, 5.0, 0)); return w


def weiser_oovo():
    """Abzweigweiser, 12 m: drei Pfeilwinkel aus Blech an zwei Holmen, jeder eine Zelle breit. Er zeigt nach +x, die Kanten leuchten."""
    w = Work(4121)
    for x in (-5.6, 1.6): w.beam((x, -9, -.5), (x, 11.4, -.5), .5, .6, 'blech3', .06); w.box(2.2, 1.6, 2.2, x, -.3, -.5, 'blech2', .15)
    for y in (3.2, 9.6): w.beam((-7.2, y, -.45), (5.2, y, -.45), .36, .4, 'druck')
    for i in range(3):
        x = -7.0 + i * 4.5; P = [(x, 2.0), (x + 2.5, 2.0), (x + 5.0, 6.4), (x + 2.5, 10.8), (x, 10.8), (x + 2.5, 6.4)]; w.slab(P, .5, ('blech2', 'blech', 'signal')[i], .06)
        for a, b in ((P[1], P[2]), (P[2], P[3])): a, b = V((*a, .34)), V((*b, .34)); d = (b - a).normalized(); w.beam(a + d * .3 - V((.55, 0, 0)), b - d * .3 - V((.55, 0, 0)), .42, .2, 'zelllicht', .03); w.beam(a + V((-.55, 0, -.75)), b + V((-.55, 0, -.75)), .2, .2, 'druck')
    put(w, w.lathe([(1.0, -.2), (1.1, .1), (.8, .25), (0, .25)], 'signal', 6), (-5.6, 11.9, -.4), hin((0, 0, 1))); return w


def druckspant():
    """Druckspant fuer Stollen und Roehren am Gefaengnis: gekantetes Profil mit Laschen und Lampen. Halbe Breite 28, Hoehe 26."""
    w = Work(4123); g = gewoelbe(28, 26, 66); N = len(g) - 1; w.loft([[p + n * q + Z * z for q, z in ((-.4, -1.35), (.35, -1.35), (.95, -.8), (.95, .8), (.35, 1.35), (-.4, 1.35))] for p, n in g], 'blech3', 0, .05)
    for i in range(4, N - 3, 5): p, n = g[i]; t = (g[i + 1][0] - g[i - 1][0]).normalized(); m = achse(t, n, t.cross(n)); put(w, w.box(1.5, .3, 2.3, mat='blech', bevel=.06), p + n * 1.0, m); [put(w, w.lathe([(.14, 0), (.14, .16), (0, .18)], 'druck', 6), p + n * 1.14 + t * a + Z * b, hin(n)) for a in (-.5, .5) for b in (-.8, .8)]
    for i in (9, 19, 29, 37, 47, 57): p, n = g[i]; t = (g[i + 1][0] - g[i - 1][0]).normalized(); m = achse(t, n, t.cross(n)); put(w, w.box(2.2, .34, 1.0, mat='zelllicht', bevel=.05), p + n * 1.12, m); [put(w, w.box(2.5, .5, .16, mat='druck', bevel=.03), p + n * 1.15 + Z * z, m) for z in (-.6, .6)]
    for e in (0, N): p = g[e][0]; w.box(3.0, 4.2, 4.4, p.x, .3, 0, 'blech2', .25, top=.8); w.box(2.4, .7, 4.6, p.x, 1.5, 0, 'signal', .06)
    for z in (-1.0, 1.0): w.tube([p + n * .5 + Z * z * 1.7 for p, n in g], .15, 'druck', 6)
    return w


def kraterwand(): return wand(4125, 19, 13, 3, ('auswurf', 'brekzie', 'brekzie2'))


def zackenberg():
    """Zackenberg, 44 m: aus dem Krater hochgeschlagener Fels, glatte Bruchflaechen, Staub nur auf den Simsen."""
    w = Work(4127); brocken(w, 4127, 15, 40, 13, ('brekzie', 'brekzie2'), 6, 26, 14, 'auswurf', 4, 1.7); brocken(w, 4128, 9, 24, 9, ('brekzie2', 'brekzie'), 5, 19, 7, 'auswurf', 2, 1.5, (9, 0, 11)); brocken(w, 4129, 8, 17, 7, ('brekzie', 'brekzie2'), 5, 17, 6, 'auswurf', 1, 1.5, (-8, 0, -11)); return w


def findling(): w = Work(4131); brocken(w, 4131, 5.2, 4.2, 4.6, ('brekzie', 'brekzie2'), 5, 12, 11, 'auswurf', 1.4); brocken(w, 4132, 1.8, 1.4, 1.6, ('brekzie2', 'brekzie'), 3, 8, 3, 'auswurf', .3, 1, (5.4, 0, 3.4)); return w


def splitterfels(): w = Work(4133); [brocken(w, 4133 + i, a, b, c, ('brekzie', 'brekzie2'), 3, 11, 2, 'auswurf', b * .25, .8, (x, 0, z)) for i, (a, b, c, x, z) in enumerate(((1.9, 2.4, 1.6, 0, 0), (1.3, 1.1, 1.5, 2.1, 1.2), (.9, .8, .8, -1.7, 1.6), (.7, .5, .8, 1.1, -1.9)))]; return w


# ================================================================ Henker-Sprint, die Grube
def schaufelrad():
    """Schaufelradbagger, 46 m hoch, 78 m lang: steht seit dem Riss von Block 12 still. Ein Seil ist gerissen, unter dem Drehkranz wohnt jemand."""
    w = Work(4201); R = w.r
    for x in (-7, 7):
        w.loft([[V((x + q, y, z)) for y, z in ((.2, -7), (.2, 7), (1.6, 8.6), (3.2, 8), (3.6, 5), (3.6, -5), (3.2, -8), (1.6, -8.6))] for q in (-1.9, 1.9)], 'huelle2', 0, .15); [w.box(4.2, .3, .7, x, .1 if abs(z) < 7.2 else 1, z, 'rost', .04) for z in (-7.6 + i * .95 for i in range(17))]; [put(w, w.lathe([(0, -2.1), (1.0, -2.1), (1.1, 0), (1.0, 2.1), (0, 2.1)], 'rost', 18), (x, 1.7, z), hin((1, 0, 0))) for z in (-5.6, -1.9, 1.9, 5.6)]
    w.box(17, 1.6, 7, 0, 4.2, 0, 'huelle2', .2); w.lathe([(6.4, 5), (7.2, 5.4), (7.2, 6.6), (6, 7), (5.6, 8.4), (0, 8.4)], 'rost', 40); w.box(9, 5.4, 13, 0, 11, -2, 'huelle', .3, top=.9); w.box(9.2, 1.0, 4, 0, 12, 2.4, 'innen', .1)
    [w.beam((x * 3.6, 8.4, z), (x * .9, 41, -4), .95, .95, 'huelle2', .08) for x in (-1, 1) for z in (3.4, -7)]; [w.beam((x * (3.6 - 2.7 * t), 8.4 + 32.6 * t, 3.4 - 7.4 * t), (x * (3.6 - 2.7 * u), 8.4 + 32.6 * u, -7 + 3 * u), .3, .3, 'rost') for x in (-1, 1) for t, u in ((.15, .35), (.35, .55), (.55, .75), (.75, .9))]
    gitter(w, (0, 12, 5), (0, 20, 33), 2.3, 1.3, 11, 'huelle2', .28, (6, 7)); gitter(w, (0, 13, -8), (0, 20, -33), 2.0, 1.6, 9, 'huelle2', .28, (3,)); w.box(6, 6, 6.4, 0, 18.4, -34, 'rost', .3); w.junk(-2.6, 2.6, -36, -32, 21.4, 8, ('huelle2', 'rost'), 1.8)
    ax = V((0, 20, 36)); q = hin((1, 0, 0)); put(w, w.lathe([(5.6, -1.0), (7.6, -1.2), (7.9, 0), (7.6, 1.2), (5.6, 1.0)], 'rost', 48), ax, q); put(w, w.lathe([(0, -1.8), (1.7, -1.6), (1.9, 0), (1.7, 1.6), (0, 1.8)], 'huelle2', 24), ax, q)
    for k in range(12):
        a = k * PI / 6 + .1; d = V((0, S(a), C(a))); t = V((0, C(a), -S(a))); w.beam(ax + d * 1.6, ax + d * 6, .5, .34, 'huelle2')
        if k in (3, 8): continue
        m = achse((1, 0, 0), d, V((1, 0, 0)).cross(d)); put(w, w.loft([[V((x * u, y, z * u)) for x, z in ((-1.5, -1.0), (1.5, -1.0), (1.5, 1.1), (-1.5, 1.1))] for y, u in ((0, .72), (1.9, 1), (1.95, .88), (.4, .62))], 'huelle2', 0, .06), ax + d * 7.6, m); [put(w, w.box(.34, 1.0, .3, mat='druck', bevel=.05), ax + d * 9.9 + V((x, 0, 0)) - t * .9, m) for x in (-1.2, -.4, .4, 1.2)]
    [w.tube([(x, 40.6, -4), (x * 1.4, 21.6, 32)], .16, 'seil', 6) for x in (-.9,)]; w.tube(bogen((.9, 40.6, -4), (4, 26, 4), (6, 8, 9), (9, .4, 14), 26), .16, 'seil', 6); [w.tube([(x, 40.6, -4), (x * 1.6, 21.8, -31)], .16, 'seil', 6) for x in (-.9, .9)]; w.tube(bogen((.9, 21, 32), (2, 12, 30), (3, 4, 27), (8, .3, 24), 20), .16, 'seil', 6)
    w.box(3, 3.4, 4, 5.6, 12.4, 6.4, 'huelle', .2, rz=-.12); w.box(3.2, 1.3, 3.2, 5.7, 13, 6.8, 'scheibe', .05, rz=-.12)
    plane(w, (-9, 5.2, 9), (9, 4.6, 10), (7, 9.6, 3.6), (-7, 10, 3.6), 1.4, seed=3); plane(w, (9.6, .6, -8), (9.8, .6, 6), (7.4, 5.6, 5), (7.4, 5.8, -7), .9, 'folie2', 'folie', 5); [strahler(w, x, y, z, d, .5, 'notlicht', 'rost') for x, y, z, d in ((8.4, 5.2, 0, (1, -.6, 0)), (4.6, 14.6, 8.6, (.4, -.6, 1)), (0, 9.4, 4.8, (0, -.8, 1)))]; w.box(.2, 1.6, 2.4, 7.2, 5.9, -2, 'notlicht', .04)
    w.box(20, 7, 21, 0, -3.8, 0, 'grube', 1.2, top=.84); return w


def wrackblock():
    """Gerissener Zellenblock, 30 m: ein Stueck von Block 12, schraeg im Boden. Rahmen verbogen, Kapseln offen, zwei wieder bewohnt."""
    w = Work(4203); R = w.r; r = 2.35; w.at(0, -3, 0, .08, 0, -.2); w.box(5, 19, 27, -4.6, 9, 0, 'huelle2', .4)
    for row in range(5):
        for k in range(7 - row % 2):
            if R.random() < .2: w.box(.4, 3.0, 3.2, -1.9, 3 + row * 3.6, (k - 3 + .5 * (row % 2)) * 4.1, 'innen', .1); continue
            daheim = (row, k) in ((1, 2), (2, 4), (3, 1)); a = 0 if daheim else R.choice((1, 2, 2)); w.at(-2.4 + R_(w, -.3, .9), 3 + row * 3.6, (k - 3 + .5 * (row % 2)) * 4.1, R_(w, -.06, .06), R_(w, -.09, .09), R_(w, -.08, .08)); wabe(w, R.choice((3.4, 3.8, 4.8)), r * .97, R.choice(('huelle', 'huelle2', 'rost')), a, 'rost', 'notlicht', 'folie2'); w.pop()
            if daheim: y, z = 3 + row * 3.6, (k - 3 + .5 * (row % 2)) * 4.1; plane(w, (1.0, y + 1.6, z - 2), (1.0, y + 1.6, z + 2), (4.2, y + .4, z + 2.3), (4.2, y + .4, z - 2.3), .3, seed=row, nu=12, nv=10); [w.beam((1, y - .6, z + q * 2), (4.2, y + .4, z + q * 2.3), .07, .07, 'rost') for q in (-1, 1)]
    for i in range(6): z = -13.4 + i * 5.4 + R_(w, -.7, .7); L = R_(w, 3, 9); w.tube(bogen((-6.4, 17 + R_(w, -2, 2), z), (-4, 22, z), (-1 + L * .4, 23, z + R_(w, -2, 2)), (L * .8, 19 + R_(w, -4, 2), z + R_(w, -3, 3)), 12), [.42 - .02 * j for j in range(13)], 'rost', 8)
    for i in range(14): a = (R_(w, -1, 2), R_(w, 4, 20), R_(w, -13, 13)); w.rope(a, V(a) + V((R_(w, .5, 2.5), -R_(w, 2, 6), R_(w, -1.6, 1.6))), .5, .06, 'rubber', 7)
    [haut(w, lambda u, v, z=z, h=h, q=q: (-7.2 + 3.4 * u + .5 * S(v * 5 + z), h * v + 2, z + q * (u - .5) + .4 * S(u * 7)), 10, 14, 'huelle', .14, 'innen') for z, h, q in ((-14.4, 13, 2), (14.2, 17, -3))]; w.pop()
    [w.box(R_(w, .8, 2.4), R_(w, .2, .9), R_(w, .8, 2.6), R_(w, 3, 10), R_(w, .1, .5), R_(w, -14, 14), R.choice(('huelle', 'huelle2', 'rost')), .06, R_(w, -.4, .4), R_(w, 0, 3), R_(w, -.4, .4)) for _ in range(30)]; w.box(12, 6, 29, -3.6, -4.4, 0, 'grube', 1.0, top=.9); return w


def rumpfspant():
    """Gerippe eines Ueberfuehrers, 36 m: der Bauch ist aufgerissen, die Spanten stehen noch, Folie ist als Dach darueber gespannt."""
    w = Work(4205); R = w.r
    for i in range(8):
        z = -17 + i * 4.8; k = 1 - .32 * abs(i - 3) / 4; a0, a1 = (-.35, PI + R_(w, -.9, .4)) if i % 2 else (R_(w, -.2, .7), PI + .35); m = 20; arc = [(C(a0 + (a1 - a0) * j / m) * 8.4 * k, S(a0 + (a1 - a0) * j / m) * 9.6 * k + .6, z + .25 * S(j * .7)) for j in range(m + 1)]; w.loft(quer([V(p) for p in arc], lambda q: .62, lambda q: .3, 8, 5), ('huelle2', 'rost')[i % 2], 0, .04)
    for a in (.15, .75, 1.35, 2.2, 2.9): w.tube([(C(a) * 8.3 * (1 - .32 * abs(i - 3) / 4), S(a) * 9.5 * (1 - .32 * abs(i - 3) / 4) + .6, -17 + i * 4.8) for i in range(8 if a != 1.35 else 5)], .24, 'huelle2', 7)
    for a0, a1, z0, z1, m in ((1.7, 2.9, -17, -4, 'huelle'), (.1, .8, -8, 6, 'huelle'), (2.1, 3.0, 4, 16, 'huelle2'), (.9, 1.5, 6, 13, 'huelle2')): haut(w, lambda u, v, a0=a0, a1=a1, z0=z0, z1=z1: (lambda a, z: (C(a) * 8.75 * (1 - .32 * abs((z + 17) / 4.8 - 3) / 4), S(a) * 9.95 * (1 - .32 * abs((z + 17) / 4.8 - 3) / 4) + .6, z))(a0 + (a1 - a0) * u + .05 * S(v * 23), z0 + (z1 - z0) * v + .7 * noise.noise(V((u * 5, v * 3, a0)))), 14, 18, m, .16, 'innen')
    plane(w, (-7.4, 7.4, -4), (7.2, 7.0, -3), (6.6, 7.6, 5), (-7, 8, 4), 1.2, seed=9); plane(w, (7.6, .6, -3), (7.4, .6, 4), (7.2, 7, 4), (7.2, 7, -3), .4, 'folie2', 'folie', 11)
    w.lathe([(2.2, 0), (2.9, 1.4), (3.0, 3.4), (2.2, 5), (1.6, 3.6)], 'rost', 30); w.objs[-1].matrix_world = Matrix.Translation((-3, 2.6, -20)) @ hin((.2, .3, -1)); [w.box(R_(w, .7, 2), R_(w, .3, 1.2), R_(w, .7, 2.2), R_(w, -5, 9), .3, R_(w, -17, 17), R.choice(('huelle', 'rost', 'huelle2', 'folie2')), .06, ry=R_(w, 0, 3)) for _ in range(24)]; strahler(w, 4.4, 6.2, 0, (.4, -1, .2), .45, 'notlicht', 'rost'); w.box(15, 6, 38, 0, -2.9, 0, 'grube', 1.4, top=.8); return w


def folienhaus():
    """Folienhaus, 9 m: eine Zellenkapsel halb im Staub, darueber Goldfolie auf krummen Stangen. Tuer, Ofenrohr, Vorrat."""
    w = Work(4207); R = w.r; w.at(-4.2, 1.3, 0, 0, 0, .05); wabe(w, 7.4, 2.7, 'huelle', 0, 'rost', 'notlicht', 'folie2'); w.pop(); w.at(-4.6, 1.0, 5.0, 0, .5, -.06); wabe(w, 5.2, 2.2, 'huelle2', 1, 'rost', 'notlicht', 'folie2'); w.pop()
    P = [(4.6, 4.4, -4.6), (5.2, 3.8, 4.8), (-5.4, 5.6, 5.6), (-5.6, 5.4, -4.4)]; plane(w, *P, 1.3, seed=2, nu=28, nv=24); plane(w, (-5.4, 5.6, 5.6), (-5.6, 5.4, -4.4), (-8.6, .2, -5), (-8.4, .2, 6), .6, 'folie2', 'folie', 6)
    for x, y, z in P: w.tube([(x * 1.06, -2, z * 1.05), (x * 1.02, y * .5, z), (x, y + .3, z)], .1, 'rost', 7); w.rope((x, y, z), (x * 1.6, 0, z * 1.5), .12, .035, 'seil', 6)
    w.tube([(-2.4, 3.6, -1), (-2.5, 6.4, -1.1), (-2.2, 7.6, -1)], .2, 'rost', 9); w.junk(2.6, 5, -3.6, -1.2, 0, 6, ('huelle2', 'rost', 'folie2'), 1.5); w.junk(1, 4, 2.4, 5, 0, 6, ('huelle', 'rost', 'signal'), 1.6); w.rope((4.6, 4.2, -4.4), (5.2, 3.7, 4.6), .5, .04, 'seil', 8); [strahler(w, 4.8, 3.4, z, (.2, -1, 0), .26, 'notlicht', 'rost') for z in (-2, 1.8)]; w.box(13, 5, 14, -1, -2.6, 0, 'staub', 1.0, top=.78); return w


def spiegelblume():
    """Spiegelblume, 15 m: acht Folienblaetter sammeln Sonnenlicht auf einen Kolben. Der Mast war einmal ein Kranarm."""
    w = Work(4209); w.lathe([(2.0, -8), (1.8, .2), (.9, .9)], 'huelle2', 10, bevel=.06); w.tube([(0, .4, 0), (-.5, 4.6, .2), (.2, 8.6, 0)], [.5, .4, .32], 'rost', 10); m = Matrix.Translation((.4, 9, 0)) @ Euler((0, 0, -.75)).to_matrix().to_4x4()
    for k in range(8):
        a = k * PI / 4; f = lambda u, v, a=a: (C(a + (u - .5) * .74 * (1 - .25 * v)) * (.9 + 4.6 * v), .11 * (.9 + 4.6 * v) ** 1.75 + .07 * S(u * 9 + k) + .05 * S(v * 11), S(a + (u - .5) * .74 * (1 - .25 * v)) * (.9 + 4.6 * v)); haut(w, f, 9, 14, 'folie', .05, 'huelle2').matrix_world = m; b = w.tube([(C(a) * q, .11 * q ** 1.75 - .14, S(a) * q) for q in (.6, 1.8, 3.2, 4.6, 5.4)], .09, 'rost', 6); b.matrix_world = m
    for a in (.4, 2.5, 4.6): w.tube([(C(a) * 4.8, 1.8, S(a) * 4.8), (0, 5.2, 0)], .06, 'rost', 5).matrix_world = m
    w.lathe([(0, 4.6), (.5, 4.8), (.6, 5.5), (.3, 5.9), (0, 6)], 'kalt', 16).matrix_world = m; w.tube([(.3, .6, 1), (-.2, 4, .8), (.3, 8.2, .2)], .08, 'rubber', 6); w.junk(-1.8, 1.8, -1.8, 1.8, .2, 5, ('huelle2', 'rost'), 1.1); return w


def krantor():
    """Krantor: die Bruecke eines Portalkrans quer ueber der Bahn, ein Bein knickt ein. Halbe Weite 42, darunter 26 m frei."""
    w = Work(4211); R = w.r; gitter(w, (-43, -16, 0), (-39.5, 30, 0), 3.0, 1.9, 13, 'huelle2', .34, (5,)); gitter(w, (44, -16, 1.5), (42.6, 12, .6), 3.0, 2.4, 8, 'huelle2', .34, (3, 6)); gitter(w, (42.6, 12, .6), (39.5, 29, 0), 2.4, 1.9, 5, 'rost', .34, (1,)); gitter(w, (-42, 31, 0), (42, 30, 0), 2.1, 2.1, 22, 'huelle2', .32, (9, 16))
    w.box(7, 3.0, 6.4, -34, 35, 0, 'rost', .2); w.box(7.2, 1.1, 4.6, -34, 35.4, 0, 'innen', .1); put(w, w.lathe([(1.5, -2.2), (1.7, -2.2), (1.3, -1.6), (1.3, 1.6), (1.7, 2.2), (1.5, 2.2)], 'huelle2', 26), (-27, 34, 0), Euler((PI / 2, 0, 0)).to_matrix().to_4x4()); w.tube([(-34, 33.6, 0), (-34.2, 22, .4), (-34, 13, 0)], .12, 'seil', 6); w.lathe([(0, 11.2), (.8, 11.5), (1.0, 12.6), (.5, 13.2)], 'rost', 16); w.objs[-1].matrix_world = Matrix.Translation((-34, 0, 0)); w.tube(bogen((-34, 11.4, 0), (-34, 9.2, 0), (-32, 9.0, 0), (-32.3, 10.6, 0), 10), .26, 'rost', 8)
    for x, L, m in ((31, 9, 'folie'), (35.4, 12, 'folie2'), (-29.4, 7, 'folie')): haut(w, lambda u, v, x=x, L=L: (x + 3.4 * (u - .5) * (1 - .2 * v), 28.4 - L * v, .5 * S(v * 6 + x) * v + .3 * S(u * 7 + v * 5)), 12, 22, m, .05, 'folie2')
    for x in (-24, -14, -4, 6, 16, 26): strahler(w, x, 28.3, 0, (0, -1, .15), .75, 'notlicht' if x % 4 else 'kalt', 'rost')
    w.tube([V((x, 32.6 + .4 * S(x * .3), 2.6)) for x in range(-40, 41, 4)], .2, 'rubber', 7); w.rope((-20, 32, 2.4), (4, 32, 2.4), 3.2, .12, 'rubber', 16); w.junk(-20, 24, -1.6, 1.6, 33, 16, ('huelle2', 'rost', 'folie2'), 1.6)
    for x in (-43, 44): w.box(12, 9, 12, x, -5.4, 0, 'grube', 1.0, top=.8); w.box(9, 1.2, 9, x, -.7, 0, 'huelle2', .15)
    return w


def lichtgalgen():
    """Lichtgalgen, 38 m: ein Kranmast, der schief steht. Seile halten ihn, oben haengt der Scheinwerfer, der immer noch die Bahn absucht."""
    w = Work(4215); gitter(w, (-3.4, -14, 0), (-.6, 31, 0), 1.9, .9, 14, 'huelle2', .26, (4, 9)); gitter(w, (-.6, 29.4, 0), (8.6, 27.4, 0), .8, .5, 5, 'rost', .2); w.beam((-1, 33, 0), (8.2, 28, 0), .1, .1, 'seil'); w.tube([(-.6, 31, 0), (-.9, 36, .2), (-.6, 40, 0)], [.16, .1, .05], 'rost', 6)
    w.tube([(7, 27.2, 0), (6.7, 26.2, 0), (6.4, 25.6, 0)], .12, 'rost', 6); strahler(w, 6.4, 25, 0, (1, -.85, 0), 1.4, 'suchlicht', 'rost'); [strahler(w, 4.2, 27.2, z, (.4, -1, z * .3), .45, 'notlicht', 'huelle2') for z in (-.8, .8)]
    for x, z in ((-13, 6), (-12, -8), (4, 12), (5, -11)): w.rope((-1.1, 28, 0), (x, -1.5, z), 1.2, .07, 'seil', 12); w.box(1.8, 1.4, 1.8, x, -1.4, z, 'grube', .3)
    w.box(4.6, .24, 4.4, -1.4, 17.2, 0, 'huelle2', .05); [w.beam((-1.4 + a * 2.2, 17.2, b * 2.1), (-1.4 + a * 2.2, 18.4, b * 2.1), .08, .08, 'rost') for a in (-1, 1) for b in (-1, 1)]; plane(w, (-3.4, 19.6, -2), (-3.4, 19.6, 2), (.8, 18.8, 2.2), (.8, 18.8, -2.2), .4, seed=6, nu=12, nv=10)
    haut(w, lambda u, v: (-1.6 + 1.3 * u + .3 * S(v * 7), 27 - 6.5 * v, 1.3 + .9 * v + .25 * S(u * 9 + v * 6)), 8, 16, 'folie', .04, 'folie2'); w.box(6, 6, 6, -3, -3.6, 0, 'grube', .8, top=.72); w.box(3.4, 2.2, 2.6, -5.4, .6, 1.6, 'rost', .12, ry=.3); return w


def strossenwand(): return wand(4213, 21, 13, 4, ('staub', 'grube', 'grube2'), 'grube')


def grubenzahn():
    """Grubenzahn, 34 m: beim Abbau stehen gelassener Pfeiler, oben ein Steg, an der Seite Leitern und ein Folienzelt."""
    w = Work(4217); R = w.r; brocken(w, 4217, 9.5, 31, 9, ('grube', 'grube2'), 6, 24, 4, 'staub', 1, 1.3); [w.lathe([(9.6 * q, y - .3), (10.2 * q, y - .2), (10.2 * q, y + .2), (9.6 * q, y + .3)], 'rost', 26, mod=lambda a, i: .93 + .05 * S(a * 3 + y)) for y, q in ((7, .93), (15, .84), (22, .66))]
    [(w.beam((8.9, y, -.5), (8.9, y, .5), .08, .08, 'rost')) for y in (k * .62 for k in range(2, 24))]; [w.tube([(9.1, -1, z), (8.8, 8, z), (8.8, 15, z)], .09, 'rost', 6) for z in (-.5, .5)]; w.box(4.4, .3, 6, 9.0, 15.2, 0, 'huelle2', .06); [w.beam((7, 11, z), (10.8, 15, z), .24, .24, 'rost') for z in (-2.4, 2.4)]; plane(w, (6.4, 19.2, -3), (6.4, 19.2, 3), (11.4, 17.4, 3.2), (11.4, 17.4, -3.2), .5, seed=4, nu=14, nv=12); [w.tube([(11, 15.2, z), (11.4, 17.5, z)], .07, 'rost', 6) for z in (-3, 3)]; strahler(w, 10.4, 16.9, 0, (.5, -1, 0), .4, 'notlicht', 'rost'); return w


def kluftblock(): w = Work(4219); brocken(w, 4219, 5, 3.9, 4.4, ('grube', 'grube2'), 5, 16, 4, 'staub', 1.2, .8); brocken(w, 4220, 2.2, 1.6, 2, ('grube2', 'grube'), 3, 11, 1, 'staub', .3, .8, (5, 0, -3)); return w


def schlacke():
    """Abraum mit Schrott: kleine Bloecke, eine Schiene, ein Rohr, ein Fetzen Folie."""
    w = Work(4221); R = w.r; [brocken(w, 4221 + i, R_(w, .5, 1.7), R_(w, .4, 1.3), R_(w, .5, 1.6), ('grube', 'grube2'), 3 if i < 3 else 2, 10, 1, 'staub', .2, .8, (R_(w, -2.4, 2.4), 0, R_(w, -2.4, 2.4))) for i in range(9)]; w.beam((-2.6, .2, 1), (2.4, 1.5, -.6), .2, .3, 'rost'); w.tube([(-1, .1, -2.4), (.6, 1.0, -.6), (1.4, 2.1, .8)], .16, 'huelle2', 7); plane(w, (-1.6, 1.0, .2), (.6, 1.3, .4), (.8, .3, 2.2), (-1.4, .1, 2.4), .2, 'folie2', 'folie', 8, 9, 8); return w


def kapselrest(): w = Work(4223); w.at(0, .9, 0, .2, .5, .16); wabe(w, 5.4, 2.4, 'huelle', 2, 'rost'); w.pop(); w.junk(1, 6, -3, 3, 0, 9, ('huelle', 'rost', 'innen'), 1.3); w.rope((2, 2, 0), (5, .2, 2), .3, .05, 'rubber', 7); w.box(6, 3, 6, 0, -1.8, 0, 'staub', .6, top=.7); return w


def lorenzug():
    """Drei Erzloren auf einem verbogenen Gleis, die letzte ist gekippt."""
    w = Work(4225); R = w.r
    for x in (-1.1, 1.1): w.tube([(x + .3 * S(z * .2), .35 + .12 * S(z * .5), z) for z in range(-11, 12, 2)], .12, 'rost', 6)
    [w.box(3.4, .22, .5, 0, .12, z, 'huelle2', .04, ry=R_(w, -.1, .1)) for z in (-10.6 + i * 1.5 for i in range(15))]
    for z, k in ((-7, 0), (-1.6, 0), (4.6, 1)):
        w.at(1.6 * k, .5 + .5 * k, z, 0, .3 * k, -1.1 * k); w.loft([[V((x * q, y, s * q)) for x, s in ((-1.4, -2), (1.4, -2), (1.4, 2), (-1.4, 2))] for y, q in ((.8, .8), (3, 1.05), (3.05, .95), (1.1, .72))], ('rost', 'huelle2')[z < -5], 0, .08); [put(w, w.lathe([(0, -.14), (.55, -.14), (.62, .1), (0, .14)], 'huelle2', 18), (x, .55, s), hin((1, 0, 0))) for x in (-1.1, 1.1) for s in (-1.3, 1.3)]; [brocken(w, 300 + i + int(z * 9), .7, .6, .7, ('grube', 'ader'), 2, 7, 0, 'staub', at=(R_(w, -.8, .8), 2.8, R_(w, -1.4, 1.4))) for i in range(6 if not k else 0)]; w.pop()
    [brocken(w, 330 + i, .7, .5, .6, ('grube', 'ader'), 2, 7, 0, 'staub', at=(R_(w, 2.6, 5), .1, R_(w, 3, 7))) for i in range(7)]; w.box(5.4, 3, 24, .3, -1.5, 0, 'staub', .8, top=.8); return w


def notlampe():
    """Notlampe, 4 m: Lampe im Kaefig an einem krummen Rohr, ein Kabel laeuft daran hoch."""
    w = Work(4227); w.lathe([(.8, -3), (.6, .2), (.2, .5)], 'huelle2', 8, bevel=.04); w.tube([(0, .2, 0), (-.25, 2, .1), (.3, 3.7, 0), (.9, 4.1, 0)], [.13, .12, .1, .08], 'rost', 7); w.tube([(.1, .1, .1), (-.1, 1.8, .2), (.42, 3.6, .1), (.9, 4.0, .05)], .035, 'rubber', 5); put(w, w.lathe([(0, .34), (.3, .28), (.36, .05), (.3, .02)], 'huelle2', 12), (.95, 3.75, 0)); put(w, w.lathe([(.24, .04), (.26, -.2), (.14, -.42), (0, -.46)], 'notlicht', 14), (.95, 3.75, 0)); [w.tube([(.95 + C(a) * .3, 3.77, S(a) * .3), (.95 + C(a) * .34, 3.5, S(a) * .34), (.95, 3.22, 0)], .02, 'rost', 4) for a in (k * PI / 3 for k in range(6))]; return w


def weiser_executioner():
    """Abzweigweiser, 11 m: aus Rumpfblech geschnittene Pfeile vor Goldfolie, verschieden gross, mit Schweissdraht verbunden. Er zeigt nach +x."""
    w = Work(4229); R = w.r; w.beam((-5, -9, -.5), (-5.6, 11.6, -.5), .5, .5, 'rost', .06); w.beam((1.6, -9, -.6), (2.2, 9.4, -.5), .5, .5, 'huelle2', .06); w.beam((-6.8, 10.6, -.5), (3.6, 8.6, -.5), .3, .3, 'rost'); w.beam((-6.8, 2.2, -.5), (5, 2.8, -.5), .3, .3, 'rost')
    haut(w, lambda u, v: (-6.6 + 10.6 * u, 2.4 + (8.0 - 1.6 * u) * v, -.32 + .12 * S(u * 13 + v * 4) + .08 * S(v * 17)), 26, 20, 'folie', .05, 'folie2')
    for y, l, h, m, d in ((8.2, 11.2, 2.3, 'huelle', -.05), (5.4, 13.4, 2.7, 'rost', .04), (2.4, 9.6, 2.1, 'huelle2', -.02)): put(w, w.slab([(-6.9, -h * .32), (-6.9 + l - h, -h * .36), (-6.9 + l - h - .3, -h * .66), (-6.9 + l, .05), (-6.9 + l - h - .2, h * .7), (-6.9 + l - h, h * .34), (-6.6, h * .36)], .22, m, .04), (0, y, .1), Euler((0, 0, d)).to_matrix().to_4x4()); [w.tube([(x, y + q * h * .2, .34), (x + 1.5, y + d * 2 + q * h * .2, .34)], .09, 'notlicht', 6) for x in (-5.6, -3.4, -1.2, 1.0) if x + 2.6 < -6.9 + l for q in (-1, 1)]; put(w, w.slab([(-.15, -h * .5), (.35, -h * .5), (h * .72, 0), (.35, h * .5), (-.15, h * .5), (h * .4, 0)], .3, 'notlicht', .03), (-6.9 + l - h, y + d * (l - h - 6.9), .16))
    w.rope((-5.4, 11.4, -.4), (2.2, 9.2, -.4), .5, .04, 'rubber', 8); w.junk(-6.4, -4, -1.6, .8, 0, 4, ('huelle2', 'rost'), 1.1); return w


def grubenstempel():
    """Grubenstempel fuer Stollen und Roehren am Henker-Sprint: ein alter Doppelbogen, geflickt, gestuetzt, mit Kabeln und wenigen Lampen. Halbe Breite 28, Hoehe 26."""
    w = Work(4231); R = w.r; g = gewoelbe(28, 26, 72); N = len(g) - 1
    for z, m in ((-.8, 'rost'), (.75, 'huelle2')): w.loft([[p + n * (q + .1 * S(i * .5 + z)) + Z * (z + k) for q, k in ((-.35, -.4), (.55, -.4), (.55, -.12), (.2, -.12), (.2, .12), (.55, .12), (.55, .4), (-.35, .4))] for i, (p, n) in enumerate(g)], m, 0, .02)
    for i in range(3, N - 2, 6): p, n = g[i]; t = (g[i + 1][0] - g[i - 1][0]).normalized(); put(w, w.box(R_(w, .5, 1.1), .24, 2.6, mat=R.choice(('huelle', 'rost', 'huelle2')), bevel=.04), p + n * .5, achse(t, n, t.cross(n)) @ Euler((0, R_(w, -.2, .2), 0)).to_matrix().to_4x4())
    for x, l in ((-1, 9), (1, 14)): w.beam((x * 26.4, -1, .1), (x * 25.0, l, .3), .7, .6, 'huelle2', .05); w.beam((x * 25.8, 1.4, 0), (x * 27.2, 1.4, 0), .5, 1.4, 'rost')
    for o, r in ((.75, .14), (.95, .1), (.6, .1)): w.tube([p + n * (o + .22 * abs(S(i * .44 + o * 9))) + Z * (o - .8) * 2 for i, (p, n) in enumerate(g)], r, 'rubber', 6)
    for i, m in ((13, 'notlicht'), (31, 'kalt'), (46, 'notlicht'), (60, 'notlicht')): p, n = g[i]; strahler(w, *(p + n * 1.1), n, .52, m, 'rost')
    a, b = g[20][0] + g[20][1] * .7, g[33][0] + g[33][1] * .7; haut(w, lambda u, v: a.lerp(b, u) + V((0, 1.4 * S(PI * u) * 1.2 - .5 * S(PI * u) * v + .1 * S(u * 21 + v * 5), -1.2 + 2.4 * v)), 22, 8, 'folie2', .05, 'folie')
    for e in (0, N): p = g[e][0]; w.box(2.8, 4.4, 3.8, p.x, .2, 0, 'grube', .4, top=.72)
    return w


# ---------------------------------------------------------------- Erzaehlorte auf leerem Land (2QD, 31.12.2026)
def ringwall(w, rx, rz, h, breit, seed, mat='auswurf', mat2='regolith', x=0., z=0., n=120, tief=3.2, offen=None):
    """Ringwall um einen Einschlag oder eine Grube, geschlossener Koerper. offen: Winkel, an dem der Wall fast eben ist."""
    prof = ((1 - breit * 1.1, -tief), (1 - breit * .95, -.5), (1 - breit * .6, .22), (1 - breit * .28, .72), (1, 1.0), (1 + breit * .32, .74), (1 + breit * .7, .3), (1 + breit * 1.15, .02), (1 + breit * 1.4, -tief)); bm = bmesh.new(); g = []
    for i in range(n):
        a = i / n * 2 * PI; q = 1 + .10 * noise.noise(V((C(a) * 1.7, S(a) * 1.7, seed))) + .035 * noise.noise(V((C(a) * 6, S(a) * 6, seed))); k = h * (1 + .42 * noise.noise(V((C(a) * 2.6, S(a) * 2.6, seed + 5)))); k *= 1 - .8 * max(0, C(a - offen)) ** 10 if offen is not None else 1
        g.append([bm.verts.new((x + C(a) * rx * p * q, y if y < 0 else y * k + .16 * noise.noise(V((C(a) * p * 9, y * 3, S(a) * p * 9 + seed))), z + S(a) * rz * p * q)) for p, y in prof])
    m = len(prof)
    for i in range(n):
        for j in range(m): bm.faces.new((g[i][j], g[i][(j + 1) % m], g[(i + 1) % n][(j + 1) % m], g[(i + 1) % n][j]))
    ob = w.add(bm, mat, 0)
    for f in ob.data.polygons: f.material_index = MI[mat2 if noise.noise(f.center * .5 + V((seed, 0, 0))) > .08 else mat]
    return ob


def bruchkapsel():
    """Bruchkapsel: eine Zelle riss beim Umladen aus ihrem Traeger. Sie liegt mit der offenen Seite zur Bahn im eigenen Krater. Wer darin sass, hat aus Folie ein Zelt gebaut und das Notlicht wieder angeklemmt."""
    w = Work(4231); R = w.r; ringwall(w, 11.5, 12.5, 2.3, .42, 4231, offen=.15); brocken(w, 4232, 7.4, 1.0, 8.2, ('brekzie', 'brekzie2'), 5, 6, 12, 'regolith', -.7); brocken(w, 4230, 6.4, 3.0, 5.6, ('brekzie', 'brekzie2'), 5, 12, 6, 'regolith', 0, 1.0, (-5.2, .6, -.4)); brocken(w, 4229, 3.4, 2.6, 4.4, ('brekzie', 'brekzie2'), 5, 11, 4, 'regolith', 0, 1.0, (1.6, .9, -.6))
    w.at(-6.8, 3.2, -1.4, .2, .28, .3); wabe(w, 12.4, 4.3, 'blech', 2)
    for x in (2.6, 5.4, 9.2): w.loft([six(x, 4.3, 1.03), six(x + .3, 4.3, 1.03)], 'druck', 0, .04)
    for k in range(6):  # Leitungen und Kaesten auf den Seiten
        a = PI / 6 + k * PI / 3; o = V((0, S(a), C(a))) * 4.3 * .87; t = V((0, C(a), -S(a))); m = achse((1, 0, 0), o, t if k % 2 else -t)
        for x, b, h, l, f in ((3.7, 1.5, .5, 1.3, 'blech2'), (6.6, 2.2, .3, 1.7, 'blech3'), (8.3, .7, .7, .9, 'signal' if k == 1 else 'druck')):
            if R.random() < .8: put(w, w.box(1.8 if x > 6 else 1.2, h, b, 0, 0, 0, f, .06), V((x, 0, 0)) + o + t * R.uniform(-.7, .7), Matrix((V((1, 0, 0)), o.normalized(), t)).transposed().to_4x4())
        w.tube([V((x, 0, 0)) + o * 1.02 + t * 1.5 for x in (.6, 4, 8, 11.6)], .1, 'druck', 8)
    for a, b in ((.9, .5), (-.2, 1.0), (.35, -1.0)):  # abgerissene Greifer des Traegers
        p = V((4.6, a * 4.2, b * 4.0)); w.loft(quer(bogen(p, p * 1.25, p * 1.25 + V((3, .8, 0)), p * 1.12 + V((4.6, 1.8, 0)), 9), lambda q: .5 - .2 * q, lambda q: .42 - .14 * q, 8, 9), 'signal', 1, .05, tints=('signal', 'blech3', 'blech3'), gap=.09, deep=.07); [put(w, w.lathe([(0, -.55), (.5, -.55), (.58, -.3), (.58, .3), (.5, .55), (0, .55)], 'druck', 18), q, hin((.1, b, a))) for q in (p * 1.1, p * 1.25 + V((2.2, .7, 0)))]
    for a in range(9): q = a / 9 * 2 * PI; p = V((12.0, S(q) * 3.4, C(q) * 3.3)); w.tube(bogen(p, p + V((1.2, 0, 0)), p + V((2.2, -.6, R.uniform(-1, 1))), p + V((2.4, -R.uniform(1, 2.6), R.uniform(-1.4, 1.4))), 8), .07, ('druck', 'signal', 'blech3')[a % 3], 6)
    w.box(.16, 4.4, 4.4, 9.4, 0, 0, 'blech3', .04); [w.box(1.9, .24, 1.6, 10.4, -1.7 + i * 1.75, 1.8, 'plane', .06) for i in range(3)]; [w.box(.12, .5, .9, 9.52, y, z, 'zelllicht', .02) for y, z in ((1.6, -1.4), (.2, -1.4))]; w.box(1.4, 1.7, .9, 10.4, -1.9, -1.9, 'blech2', .06)
    for k in range(6): a = k * PI / 3 + PI / 6; put(w, w.lathe([(0, .3), (.2, .26), (.3, .08), (.3, -.1), (0, -.1)], 'notlicht' if k % 2 else 'zelllicht', 14), (11.9, S(a) * 3.9, C(a) * 3.9), hin((1, 0, 0))); put(w, w.lathe([(.28, -.16), (.42, -.12), (.42, .04), (.28, .06)], 'druck', 14), (11.9, S(a) * 3.9, C(a) * 3.9), hin((1, 0, 0)))
    w.box(.7, .34, .34, 6.4, 4.55, .4, 'druck', .05); put(w, w.lathe([(0, .62), (.24, .52), (.32, .2), (.32, 0), (0, 0)], 'notlicht', 16), (6.4, 4.7, .4)); w.pop()
    w.tube([(6.6, -1.4, 5.6), (6.6, 8.2, 5.6)], .11, 'druck', 8); [w.beam((6.6, 3.4, 5.6), (6.6 + C(a) * 1.8, -.4, 5.6 + S(a) * 1.8), .1, .1, 'druck', .02) for a in (.4, 2.5, 4.6)]; [(w.box(.5, .8, 1.1, 6.6, 8.3, 5.6 + q * .75, 'blech3', .05, ry=q * .3), w.box(.08, .6, .9, 6.88, 8.3, 5.6 + q * .75, 'zelllicht', .02, ry=q * .3)) for q in (-1, 1)]
    # Duesenkranz, beim Aufschlag abgerissen
    w.at(1.6, .7, 9.6, .9, .4, .5); put(w, w.lathe([(0, -1.0), (1.5, -1.0), (1.9, -.4), (1.9, .2), (1.4, .5), (0, .5)], 'blech3', 28), (0, 0, 0)); [put(w, w.lathe([(.22, 0), (.34, -.4), (.62, -1.1), (.78, -1.6), (.7, -1.6), (.5, -1.0), (.2, -.3)], 'druck', 20), (C(a) * 1.0, -.9, S(a) * 1.0)) for a in (.3, 1.87, 3.44, 5.0)]; w.pop()
    # Zelt aus Folie an der offenen Seite, davor Licht, Kisten, ein Stuhl aus Blech
    P = [V((3.4, 4.2, -8.4)), V((8.6, 3.0, -8.8)), V((8.9, 2.7, -3.2)), V((3.9, 5.2, -2.8))]; plane(w, *P, .9, 'folie', 'folie2', 3, 34, 26); plane(w, P[0], P[1], (9.0, .2, -10.2), (3.0, .2, -10.4), .4, 'folie', 'folie2', 5, 28, 18); plane(w, P[1], P[2], (10.4, .2, -2.6), (10.2, .2, -9.6), .4, 'folie', 'folie2', 8, 28, 18)
    for p in P: w.tube([p + V((0, .25, 0)), V((p.x, -1.4, p.z))], .1, 'druck', 8)
    [w.rope(a, b, .08, .035, 'seil', 6) for a, b in ((P[1], (11.4, -.1, -12.0)), (P[2], (12.2, -.1, -1.2)), (P[0], (1.4, .4, -12.4)))]; put(w, w.lathe([(0, .3), (.22, .22), (.26, -.1), (.16, -.24), (0, -.24)], 'notlicht', 12), (6.2, 3.1, -5.8)); w.rope((3.6, 5.0, -4.6), (6.2, 3.4, -5.8), .1, .03, 'seil', 6)
    for x, z, s, m in ((5.2, -7.6, 1.2, 'blech2'), (6.4, -7.9, .9, 'signal'), (5.0, -6.2, .8, 'blech'), (7.2, -4.2, 1.0, 'blech3'), (7.4, -5.4, .7, 'blech2')): w.box(s * 1.2, s, s, x, s * .5 + .1, z, m, .07, ry=R.uniform(-.5, .5))
    for i in range(12): a = R.uniform(-1.4, 1.5); d = R.uniform(8, 13.4); w.box(R.uniform(.8, 2.1), .08, R.uniform(.6, 1.5), C(a) * d, .75 - .03 * d + R.uniform(0, .3), S(a) * d, R.choice(('blech', 'blech2', 'blech3', 'signal')), .02, R.uniform(-.5, .5), R.uniform(0, 3), R.uniform(-.5, .5))
    for i in range(9): a = R.uniform(0, 6.28); q = R.uniform(.5, 1.5); brocken(w, 4240 + i, q * 1.2, q, q * 1.1, ('brekzie', 'brekzie2'), 3, 9, 2, 'regolith', at=(C(a) * 12.6, .5, S(a) * 13.6))
    return w


def kette(w, x, r, z0, z1, y, breit=1.5, glied=.62, weg=(), mat='druck'):
    """Raupenkette um zwei Raeder, laengs z. weg: Anteil der Laufflaeche (von, bis), der fehlt."""
    L = z1 - z0; U = 2 * L + 2 * PI * r; n = round(U / glied)
    for i in range(n):
        s = i / n * U
        if weg and weg[0] < i / n < weg[1]: continue
        if s < L: p, a = V((x, y - r, z0 + s)), 0
        elif s < L + PI * r: q = (s - L) / r; p, a = V((x, y - C(q) * r, z1 + S(q) * r)), -q
        elif s < 2 * L + PI * r: p, a = V((x, y + r, z1 - (s - L - PI * r))), PI
        else: q = (s - 2 * L - PI * r) / r; p, a = V((x, y + C(q) * r, z0 - S(q) * r)), PI - q
        w.box(breit, .16, glied * .86, p.x, p.y, p.z, mat, .03, rx=a); u = V((0, C(a), S(a))); w.box(breit * .9, .16, .13, p.x, p.y - u.y * .14, p.z - u.z * .14, 'blech3', .02, rx=a)
    for z in (z0, z1): put(w, w.lathe([(0, -breit * .3), (r * .5, -breit * .34), (r * .56, -breit * .2), (r * .82, -breit * .2), (r * .9, -breit * .3), (r * .9, breit * .3), (r * .82, breit * .2), (r * .56, breit * .2), (r * .5, breit * .34), (0, breit * .3)], 'blech3', 30, mod=lambda a, i: 1 - (.05 * (S(12 * a) > .3) if i in (4, 5) else 0)), (x, y, z), hin((1, 0, 0)))
    m = max(2, round(L / 1.5))
    for i in range(1, m): z = z0 + L * i / m; put(w, w.lathe([(0, -breit * .28), (r * .44, -breit * .28), (r * .5, 0), (r * .44, breit * .28), (0, breit * .28)], 'blech2', 20), (x, y - r * .42, z), hin((1, 0, 0)))


def wachraupe():
    """Wachraupe: Streife des Blocks, in einen alten Krater gerutscht. Eine Kette ist abgesprungen und liegt daneben. Aufgebockt, halb ausgeschlachtet, aber das Suchlicht brennt noch."""
    w = Work(4237); R = w.r; ringwall(w, 9.5, 13.5, 1.5, .5, 4237, x=-2, offen=.0); brocken(w, 4238, 6.6, .9, 10, ('brekzie', 'brekzie2'), 5, 5, 14, 'regolith', -.7, at=(-2, 0, 0)); w.at(-.8, 1.7, 0, .07, .16, -.13)
    kette(w, -3.5, 1.35, -5.6, -1.0, .2); kette(w, -3.5, 1.35, 1.0, 5.6, .2); kette(w, 3.5, 1.35, -5.6, -1.0, .2); kette(w, 3.5, 1.35, 1.0, 5.6, .2, weg=(.02, .99))
    for q in (-1, 1):
        for z in (-3.3, 3.3): w.loft([[(q * x, y, z + a) for a, y in ((-3.9, .7), (-3.1, 1.9), (3.1, 1.9), (3.9, .7), (3.3, .35), (-3.3, .35))] for x in (2.6, 4.45)], 'blech', 1, .05, tints=('blech', 'blech', 'blech2'), gap=.07, deep=.04); w.beam((q * 2.2, 1.0, z), (q * 3.5, .2, z), .7, .7, 'druck', .06)
    # Wanne und Kabine, sechseckig wie alles im Block
    sek = lambda z, b, u, o, m: [(x, y, z) for x, y in ((b, m), (b * .82, o), (b * .3, o + .12), (-b * .3, o + .12), (-b * .82, o), (-b, m), (-b * .78, u), (-b * .3, u - .1), (b * .3, u - .1), (b * .78, u))]
    w.loft([sek(z, b, u, o, m) for z, b, u, o, m in ((-7.4, 1.7, 1.3, 2.7, 2.0), (-6.8, 2.5, .9, 3.4, 2.1), (-4, 2.75, .8, 3.7, 2.2), (-1, 2.8, .8, 3.8, 2.2), (2, 2.8, .8, 3.8, 2.2), (4.6, 2.75, .8, 3.7, 2.2), (6.9, 2.4, 1.0, 3.2, 2.1), (7.7, 1.6, 1.4, 2.6, 2.0))], 'blech', 1, .05, tints=('blech', 'blech', 'blech2'), gap=.09, deep=.05, skip=.05)
    w.loft([sek(z, b, 3.5, o, 4.6) for z, b, o in ((1.6, 1.8, 5.3), (2.2, 2.2, 5.9), (4.6, 2.2, 5.9), (5.9, 1.9, 5.2), (6.3, 1.5, 4.7))], 'blech2', 1, .05, tints=('blech2', 'blech2', 'blech'), gap=.07, deep=.04)
    for q in (-1, 1): w.box(.1, .62, 1.9, q * 2.13, 5.0, 3.5, 'scheibe', .02, rz=q * .22); w.box(.12, .16, 2.3, q * 2.24, 5.42, 3.5, 'druck', .02); w.box(.14, .1, 1.1, q * 2.18, 4.56, 3.4, 'zelllicht', .02)
    w.box(2.5, .55, .1, 0, 5.02, 6.02, 'scheibe', .02, rx=.55); w.box(3.6, .5, .9, 0, 2.3, 7.9, 'signal', .06); [w.box(.5, .4, .14, q * 1.3, 2.9, 7.75, 'suchlicht' if q > 0 else 'scheibe', .03) for q in (-1, 1)]; [w.box(5.4, .07, .3, 0, 3.87 - .02 * i, -4.6 + i * 1.3, 'signal' if i == 1 else 'blech3', .02) for i in range(4)]
    # Turm mit Suchlicht
    put(w, w.lathe([(1.5, 3.7), (1.6, 4.1), (1.2, 4.5), (.7, 4.7), (0, 4.7)], 'blech3', 28), (0, 0, -2.4)); gitter(w, (0, 4.6, -2.4), (0, 9.4, -2.6), .55, .4, 5, 'druck', .1); w.box(1.9, .3, 1.9, 0, 9.5, -2.6, 'blech2', .06); strahler(w, .3, 10.6, -2.5, (.86, -.2, .46), 1.15); [w.beam((q * .95 + .1, 9.6, -2.9 + .35 * q), (q * .95 + .1, 10.7, -2.6 + .35 * q), .2, .34, 'druck', .04) for q in (-1, 1)]; [w.tube([(q * .5, 9.6, -3.2), (q * .5, 12.6, -3.3)], .04, 'druck', 6) for q in (-1, 1)]
    # offener Motorraum, Klappe steht hoch
    w.box(2.9, .2, 2.4, 0, 3.86, -5.4, 'innen', .02); [put(w, w.lathe([(0, -1.0), (.5, -1.0), (.56, -.8), (.56, .8), (.5, 1.0), (0, 1.0)], ('druck', 'signal', 'druck')[i], 18), (-.9 + i * .9, 4.15, -5.4), hin(Z)) for i in range(3)]; w.box(3.0, .14, 2.6, 0, 5.1, -6.9, 'blech', .05, rx=-1.15); [w.beam((q * 1.3, 3.9, -6.2), (q * 1.3, 5.2, -6.6), .08, .08, 'druck', .01) for q in (-1, 1)]; [w.tube(bogen((R.uniform(-1, 1), 4.3, -5), (2, 5.2, -5.2), (2.9, 4, -5.6), (3.0 + .2 * i, 1.6, -6.4), 9), .06, ('signal', 'druck', 'blech3')[i], 6) for i in range(3)]
    w.pop()
    # Boecke, abgesprungene Kette, Werkzeug
    for z in (2.6, 5.0): [w.beam((3.4 + a, -1, z + b), (3.2 + a * .3, 2.1, z + b * .3), .2, .2, 'signal', .03) for a in (-.7, .7) for b in (-.7, .7)]; w.box(1.0, .25, 1.0, 3.2, 2.15, z, 'druck', .05)
    for i in range(24): t = i / 23; p = V((6.6 + 1.5 * S(t * 4.4), .62 + .05 * (i % 2), -2.6 + 10.4 * t + .8 * S(t * 7))); d = V((6.6 * C(t * 4.4), 0, 10.4 + 5.6 * C(t * 7))); w.box(1.5, .17, .54, p.x, p.y, p.z, 'druck', .03, R.uniform(-.1, .1), math.atan2(d.x, d.z), R.uniform(-.08, .08))
    put(w, w.lathe([(0, -.4), (.6, -.4), (.68, -.2), (1.1, -.2), (1.22, -.4), (1.22, .4), (1.1, .2), (.68, .2), (.6, .4), (0, .4)], 'blech3', 30), (8.6, .75, -3.4), hin((.2, 1, .12)))
    for x, z, s, m in ((5.8, 9.4, 1.1, 'signal'), (7.0, 9.8, .8, 'blech2'), (5.6, 10.8, .7, 'blech')): w.box(s * 1.3, s * .8, s, x, s * .4 + .3, z, m, .06, ry=R.uniform(0, 1))
    for x, z in ((8.2, 7.2), (7.8, -6.4)): [w.beam((x, 2.5, z), (x + C(a) * .7, 0, z + S(a) * .7), .07, .07, 'druck', .01) for a in (0, 2.1, 4.2)]; w.box(.3, .5, .7, x, 2.7, z, 'blech3', .04); w.box(.06, .36, .54, x - .18, 2.7, z, 'zelllicht', .01)
    for i in range(7): a = R.uniform(-1, 1.2) + (PI if i % 2 else 0); q = R.uniform(.5, 1.4); brocken(w, 4260 + i, q * 1.2, q, q * 1.1, ('brekzie', 'brekzie2'), 3, 9, 2, 'regolith', at=(-2 + C(a) * 10, .4, S(a) * 14.4))
    return w


def bohrkrone():
    """Bohrkrone: der Vortrieb kam hier wieder ans Licht und blieb stecken. 14 m Durchmesser, die Haelfte der Rollen fehlt. Im Schild wohnt jemand, vor der Krone haengt sein Licht."""
    w = Work(4243); R = w.r; brocken(w, 4243, 11, 9.5, 14, ('grube', 'grube2'), 6, 17, 5, 'staub', 1.0, 1.0, (-10.5, 0, 0)); brocken(w, 4244, 6, 4.4, 5.4, ('grube', 'grube2'), 5, 14, 3, 'staub', 0, 1.0, (-3.6, 0, 9.6)); brocken(w, 4245, 5, 3.4, 5.8, ('grube', 'grube2'), 5, 14, 3, 'staub', 0, 1.0, (-3.4, 0, -10.2)); w.at(-3.2, 4.2, 0, 0, .1, .11); rr = 6.7
    kreis = lambda x, r: [(x, S(a) * r, C(a) * r) for a in (k / 40 * 2 * PI for k in range(40))]
    w.loft([kreis(x, r) for x, r in ((-7, rr), (-5, rr), (-3, rr), (-1, rr), (1, rr), (3, rr), (4.6, rr), (5.2, rr * 1.03), (6.0, rr * 1.03))], 'huelle', 1, .05, tints=('huelle', 'huelle2', 'rost'), gap=.1, deep=.06, skip=.05); w.loft([kreis(5.9, rr * .97), kreis(6.02, rr * .95)], 'innen', 0, 0)
    for x in (-2.0, 2.0): put(w, w.lathe([(rr + .02, -.3), (rr + .34, -.24), (rr + .34, .24), (rr + .02, .3)], 'rost', 72), (x, 0, 0), hin((1, 0, 0)))
    # Bohrkopf: gewoelbtes Rad aus acht Armen, Rand, Rollen
    kopf = lambda r: 8.4 - .035 * r * r
    put(w, w.lathe([(rr - .1, 0), (rr + .15, .2), (rr + .15, 1.1), (rr - .5, 1.7), (rr - 1.0, 1.5), (rr - .7, .2), (rr - .1, 0)], 'huelle2', 96, mod=lambda a, i: 1 + (.018 * (S(24 * a) > .2) if i in (1, 2) else 0)), (5.7, 0, 0), hin((1, 0, 0))); put(w, w.lathe([(0, 1.0), (.9, .9), (1.6, .4), (1.9, -.3), (1.9, -1.4), (0, -1.4)], 'rost', 40), (8.4, 0, 0), hin((1, 0, 0)))
    for k in range(8):
        a = k / 8 * 2 * PI + .2; u = V((0, S(a), C(a))); t = V((0, C(a), -S(a))); w.loft([[V((kopf(r) + dx, 0, 0)) + u * r + t * b for dx, b in ((0, -.62), (.2, -.5), (.2, .5), (0, .62), (-1.3, .5), (-1.3, -.5))] for r in (1.4, 2.6, 3.8, 5.0, 6.2)], 'huelle', 1, .05, tints=('huelle', 'huelle', 'rost'), gap=.07, deep=.04)
        for j, r in enumerate((2.3, 3.3, 4.3, 5.3, 6.2)):
            p = V((kopf(r) + .28, 0, 0)) + u * r
            if R.random() < .3: w.box(.4, .9, .5, p.x - .1, p.y, p.z, 'innen', .04, rx=-a); continue
            m = Matrix((u, t, V((1, 0, 0)))).transposed().to_4x4(); put(w, w.lathe([(0, -.34), (.3, -.34), (.34, -.12), (.66, -.05), (.7, 0), (.66, .05), (.34, .12), (.3, .34), (0, .34)], 'druck' if j % 2 else 'ader', 22), p, hin(u)); [w.beam(p + u * q * .4 - t * .5, p + u * q * .4 + t * .5, .16, .5, 'huelle2', .03) for q in (-1, 1)]
        for r in (3.0, 4.9): a2 = a + PI / 8; u2 = V((0, S(a2), C(a2))); w.beam(V((kopf(r) - .5, 0, 0)) + u * r, V((kopf(r) - .5, 0, 0)) + V((0, S(a + PI / 4), C(a + PI / 4))) * r, .5, .3, 'rost', .04)
    for k in range(5): a = -.9 + k * .22; w.tube([V((8.5 + .1 * q, -2.0 - q * .9, a * 5 + .1 * S(q * 2 + k))) for q in range(5)], .09, 'rost', 6)
    # Wohnung im Schild: Kapsel, Treppe, Folie, Licht
    w.at(1.2, 2.2, 6.2, 0, -.9, 0); wabe(w, 5.6, 1.9, 'huelle', 0, 'rost', 'notlicht'); w.pop(); w.pop()
    for i in range(9): w.box(1.7, .16, .5, 2.6 + i * .16, 4.6 - i * .55, 9.0 + i * .52, 'rost', .03, ry=.2)
    for q in (-.8, .8): w.beam((2.6 + q, 5.2, 8.7), (4.0 + q, .2, 13.6), .12, .22, 'huelle2', .03); w.beam((2.6 + q, 6.2, 8.7), (4.0 + q, 1.2, 13.6), .07, .07, 'rost', .01)
    A = [V((3.4, 9.6, 5.6)), V((8.4, 6.2, 9.4)), V((7.6, 5.4, 15.4)), V((1.6, 7.4, 14.6))]; plane(w, *A, 1.4, 'folie', 'folie2', 13, 36, 28); [w.tube([p, V((p.x + .2, -1.6, p.z + .3))], .12, 'rost', 8) for p in A[1:]]; [w.rope(p, q, .1, .04, 'seil', 7) for p, q in ((A[1], (11, 0, 8)), (A[2], (10, 0, 17.4)), (A[3], (-.6, 1.6, 17)))]
    L = [V((6.3, 10.2, -5.2)), V((8.6, 7.2, 0)), V((8.4, 6.2, 9.4))]; [w.rope(a, b, .5, .035, 'seil', 10) for a, b in zip(L, L[1:])]; [put(w, w.lathe([(0, .2), (.15, .15), (.18, -.08), (0, -.2)], 'notlicht', 10), a.lerp(b, t) - V((0, .5 * 4 * t * (1 - t) + .22, 0))) for a, b in zip(L, L[1:]) for t in (.2, .5, .8)]
    for x, z, s, m in ((5.2, 12.4, 1.2, 'huelle2'), (6.3, 13.4, .9, 'rost'), (5.0, 14.4, 1.0, 'huelle'), (7.0, 11.0, .7, 'folie2')): w.box(s * 1.2, s, s, x, s * .5 - .05, z, m, .06, ry=R.uniform(0, 1))
    for i in range(15): a = R.uniform(-1.2, 1.2); q = R.uniform(.5, 1.7); brocken(w, 4280 + i, q * 1.2, q * .8, q * 1.1, ('grube', 'grube2'), 3, 9, 2, 'staub', at=(5.4 + C(a) * R.uniform(1, 5.4), .1, S(a) * 9 - 1.5))
    for x, z, a in ((8.4, -8.2, .5), (6.8, -11.4, 1.7)): put(w, w.lathe([(0, -.34), (.3, -.34), (.34, -.12), (.66, -.05), (.7, 0), (.66, .05), (.34, .12), (.3, .34), (0, .34)], 'druck', 22, bevel=0), (x, .5, z), hin((S(a), .9, C(a))))
    return w


def algenwand():
    """Algenwand: elf Roehren aus altem Kanzelglas, darin Algen. So machen die Zurueckgelassenen ihre Luft. Ein Spiegel aus Blechresten wirft Sonne darauf, zwei Druckkugeln sammeln, was entsteht."""
    w = Work(4249); R = w.r; brocken(w, 4249, 7.5, 1.5, 15.5, ('grube', 'grube2'), 5, 8, 6, 'staub', -.8, 1.0, (-2, 0, 0)); x0 = 1.6
    for z in (-9.4, -4.7, 0, 4.7, 9.4): gitter(w, (x0 - 1.5, -2.4, z), (x0 - 1.7, 11.2, z), .38, .3, 7, 'rost', .11); w.beam((x0 - 1.5, 9.8, z), (x0 - 6.6, .4, z), .22, .3, 'huelle2', .04)
    for y in (1.0, 10.6): w.box(1.1, .5, 20.6, x0 - .9, y, 0, 'huelle2', .06); w.tube([(x0 - .2, y + (.5 if y < 5 else -.5), z) for z in (-10.4, -5, 0, 5, 10.4)], .34, 'huelle', 14)
    for i in range(11):
        z = -9 + i * 1.8; leer = i in (3, 8); r = .66; m = 'scheibe' if leer else ('algen', 'algen2', 'algen')[i % 3]; put(w, w.lathe([(0, 0), (r * .9, 0), (r, .1), (r, 7.6), (r * .9, 7.7), (0, 7.7)], m, 28, mod=lambda a, q: 1), (x0, 1.9, z))
        for y in (1.7, 4.4, 7.1, 9.6): put(w, w.lathe([(r * .98, -.18), (r + .12, -.14), (r + .12, .14), (r * .98, .18)], 'druck', 26), (x0, y, z))
        [w.tube([(x0 - .2, q, z), (x0, q + (.4 if q < 5 else -.4), z)], .16, 'huelle', 10) for q in (1.5, 10.1)]; w.box(.1, 6.6, .16, x0 - .86, 5.6, z, 'scheibe' if leer else 'algenlicht', .01)
        if not leer: [put(w, w.lathe([(0, .09), (.09, 0), (0, -.09)], 'algenlicht', 8), (x0 + r * .99 * C(a), 2.2 + R.uniform(.2, 7), z + r * .99 * S(a))) for a in (R.uniform(-1.3, 1.3) for _ in range(5))]
        if i == 8: [w.beam((x0 + .2, 5.6, z + q), (x0 + .5, 5.6 + R.uniform(.4, 1.6), z + q * 2), .07, .03, 'scheibe', 0) for q in (-.4, -.1, .3)]
    # Druckkugeln und Leitungen
    for z, r in ((-13.6, 2.5), (13.4, 2.1)): put(w, w.lathe([(0, -r)] + [(r * C(a), r * S(a)) for a in (-PI / 2 + PI * k / 20 for k in range(1, 20))] + [(0, r)], 'huelle', 40), (-1.6, r + .7, z)); put(w, w.lathe([(r * .97, -.24), (r * 1.06, -.2), (r * 1.06, .2), (r * .97, .24)], 'rost', 44), (-1.6, r + .7, z)); [w.beam((-1.6 + C(a) * r * .75, r * .5 + .7, z + S(a) * r * .75), (-1.6 + C(a) * r * .95, -1.6, z + S(a) * r * .95), .24, .24, 'rost', .04) for a in (.7, 2.3, 3.9, 5.5)]; w.tube(bogen((-1.6, 2 * r + .7, z), (-1.6, 2 * r + 2.6, z), (x0 - .2, 10, z * .9), (x0 - .2, 10.1, z * .76), 12), .2, 'huelle2', 10); put(w, w.lathe([(0, -.1), (.5, -.1), (.56, 0), (.5, .1), (0, .1)], 'ader', 18), (.2, r + 1.4, z + (1.2 if z < 0 else -1.2)), hin((1, .2, 0)))
    # Dach aus Folie bis hinter die Wand
    plane(w, (x0 + .9, 11.7, -10.6), (x0 + .7, 11.4, 0), (-7.4, 1.6, .4), (-7.0, 1.2, -11.0), 1.1, 'folie', 'folie2', 21, 40, 30); plane(w, (x0 + .7, 11.4, 0), (x0 + 1.0, 11.8, 10.6), (-7.2, 1.0, 11.2), (-7.4, 1.6, .4), 1.1, 'folie', 'folie2', 27, 40, 30)
    # Spiegel aus Blechresten
    w.tube([(7.4, -1.6, 10.6), (7.4, 3.6, 10.6)], .2, 'rost', 10); w.at(7.2, 4.9, 10.6, .1, .25, .85)
    for i in range(5):
        for j in range(4):
            if (i, j) not in ((4, 3), (0, 3)): w.box(1.05, .06, 1.05, (i - 2) * 1.12, .05 * ((i - 2) ** 2 + (j - 1.5) ** 2), (j - 1.5) * 1.12, R.choice(('scheibe', 'blech', 'blech')), .02, R.uniform(-.04, .04) - (j - 1.5) * .09, 0, (i - 2) * .09)
    [w.beam((-2.6, -.18, z), (2.6, -.18, z), .14, .14, 'rost', .02) for z in (-1.2, 1.2)]; [w.beam((x, -.18, -2), (x, -.18, 2), .14, .14, 'rost', .02) for x in (-1.6, 1.6)]; w.pop()
    # Bank, Kannen, Kisten
    w.box(1.3, .16, 5.2, 5.0, 1.0, -4.2, 'huelle2', .04); [w.box(1.0, 1.1, .16, 5.0, .45, z, 'rost', .03) for z in (-6.4, -2.0)]; [put(w, w.lathe([(0, 0), (.3, 0), (.34, .1), (.34, .7), (.16, .95), (.16, 1.1), (0, 1.1)], ('algen', 'huelle', 'algen2', 'folie2')[i], 16), (5.0 + R.uniform(-.3, .3), 1.08, -6.0 + i * 1.1)) for i in range(4)]
    for x, z, s, m in ((4.6, 2.6, 1.1, 'huelle'), (5.8, 3.4, .8, 'rost'), (4.4, 4.4, .9, 'huelle2'), (5.4, -8.6, 1.0, 'folie2')): w.box(s * 1.2, s, s, x, s * .5 - .1, z, m, .06, ry=R.uniform(0, 1))
    for i in range(10): a = R.uniform(-1.2, 1.2); q = R.uniform(.4, 1.3); brocken(w, 4290 + i, q * 1.2, q * .8, q * 1.1, ('grube', 'grube2'), 3, 9, 2, 'staub', at=(3 + C(a) * R.uniform(2, 6), 0, S(a) * 13))
    return w


# ---------------------------------------------------------------- Hallen der Station (2QF, 01.01.2027)
# Der groessere Teil der Runde fuehrt durch Block 07. Module von 16 m Laenge und 24 m Hoehe, die der Bahn folgen (src/game/stationHalls.ts). x = 0 ist der Fuss der Wand,
# +x zeigt in die Halle, die Tiefe der Wand liegt bei -x. Bogen und Schott liegen quer, halbe Weite 40, und werden auf die Halle gestreckt. Eigene Entwuerfe.
ZY = lambda: achse((0, 0, 1), (0, 1, 0), (-1, 0, 0))  # Platten aus der xy-Ebene stehen damit in der Wand, Dicke nach -x


def sockel(w, farbe='blech2', marke=True):
    """Fuss und Gesims jeder Hallenwand: Kasten mit Trittkante und Bodenlicht, oben Kabelkanal und Lichtband."""
    w.box(5.4, 3.2, 16, -2.6, 0, 0, farbe, .12); w.box(.6, .55, 16, .38, -.35, 0, 'druck', .08); w.box(.12, .17, 14.4, .15, 1.12, 0, 'suchlicht', .02); w.box(4.4, 2.7, 16, -2.9, 22.65, 0, 'blech3', .16); w.box(.5, .5, 16, -.62, 21.2, 0, 'druck', .06); w.box(.14, .34, 14.6, -.66, 22.3, 0, 'zelllicht', .03)
    for z in (-5.3, 0, 5.3): w.box(.18, 1.5, 3.6, .12, -.15, z, 'blech3', .05); [w.box(.1, .2, .2, .24, y, z + q, 'druck', .03) for y in (-.75, .45) for q in (-1.5, 1.5)]
    if marke: [w.box(.06, .5, .34, .18, .62, -7.1 + i * .62, 'signal', .01, rx=.5) for i in range(4)]


def steg(w, y, x0=.1, breit=2.1, licht=True):
    """Laufgang der Waechter mit Gelaender, Konsolen und Licht an der Unterseite."""
    w.box(breit, .18, 16, x0 + breit / 2, y, 0, 'druck', .04); w.box(.14, .36, 16, x0 + breit, y + .02, 0, 'blech2', .03); [w.tube([(x0 + breit, y + h, -8), (x0 + breit, y + h, 8)], .055, 'signal', 5) for h in (.62, 1.18)]
    for i in range(8): z = -7 + i * 2; w.beam((x0 + breit, y, z), (x0 + breit, y + 1.18, z), .08, .08, 'signal'); w.beam((x0 - .6, y - 1.25, z), (x0 + breit * .9, y - .08, z), .13, .2, 'blech3') if i % 2 else None
    if licht: [w.box(.34, .08, 1.5, x0 + breit * .55, y - .14, z, 'suchlicht', .02) for z in (-4, 4)]


def zellen(w, kanzel=False):
    R = w.r; sockel(w); w.box(.7, 20.4, 16, -5.3, 11.4, 0, 'blech3', .08); r = 2.28
    for row in range(5):
        for k in range(3 if row % 2 else 4):
            z = (k - (1 if row % 2 else 1.5)) * 4; y = 4.22 + row * 3.42
            if kanzel and abs(z) < 4.5 and 1 <= row <= 3: continue
            q = R.random(); w.at(-5, y, z); wabe(w, R.choice((4.1, 4.3, 4.5, 4.9)) + .1, r * .985, R.choice(('blech', 'blech', 'blech2', 'blech3')), 0 if q < .56 else 1); w.pop()
    for z in (-7.35, 7.35):  # Versorgungsschaechte neben den halben Reihen
        for x, rr, m in ((-.9, .26, 'blech2'), (-1.6, .36, 'druck'), (-.75, .1, 'signal')): w.tube([(x, 1.6, z + (.5 if x == -1.6 else 0) * (1 if z < 0 else -1)), (x, 21, z + (.5 if x == -1.6 else 0) * (1 if z < 0 else -1))], rr, m, 8)
        for y in (6.1, 12.9, 19.4): w.box(1.5, .3, 1.5, -1.2, y, z, 'blech3', .05)
    steg(w, 9.36); steg(w, 16.2, licht=False)


def zellenwand():
    """Zellentrakt: fuenf Reihen Waben, zwei Laufgaenge, Schaechte fuer Luft und Wasser."""
    w = Work(4231); zellen(w); return w


def wachkanzel():
    """Zellentrakt mit verglaster Kanzel der Waechter, zwei Scheinwerfer suchen die Bahn ab."""
    w = Work(4232); zellen(w, True); pr = lambda x, z: [(-5, z), (x - 1.5, z), (x, z * .55), (x, -z * .55), (x - 1.5, -z), (-5, -z)]
    for y0, y1, x, z, m in ((7.0, 7.7, 2.9, 5.6, 'blech2'), (7.7, 9.3, 2.5, 5.3, 'blech'), (9.3, 12.3, 2.75, 5.4, 'scheibe'), (12.3, 13.1, 3.0, 5.7, 'blech2'), (13.1, 14.2, 2.1, 5.0, 'blech3')): w.loft([[V((a, y, b)) for a, b in pr(x, z)] for y in (y0, y1)], m, 0, .1)
    for a, b in ((2.8, 3.0), (2.8, 0), (2.8, -3.0), (2.05, 4.3), (2.05, -4.3)): w.beam((a, 9.2, b), (a + .05, 12.4, b), .24, .3, 'druck')
    w.box(.1, .2, 5.2, 2.86, 11.85, 0, 'zelllicht', .02); w.box(.12, .5, 1.9, 2.55, 8.5, 0, 'signal', .03); [strahler(w, 2.6, 6.5, q * 4.1, (1, -.5, q * .5), .8) for q in (-1, 1)]; w.tube([(1, 14.2, 2), (1, 17.4, 2)], .09, 'druck', 6); w.box(.5, .4, .5, 1, 17.5, 2, 'signal', .05)
    for q in (-1, 1): w.beam((-4, 3.4, q * 4), (1.6, 7, q * 4), .6, .8, 'blech3', .08)
    return w


SECHS = [(S(k * PI / 3) * 7.5, C(k * PI / 3) * 7.5) for k in range(6)]


def hafen(w, offen):
    R = w.r; sockel(w, 'blech3', False); Y = 10.5; c = ZY(); tafel = lambda poly, t, m, x, b=.1: put(w, w.slab(poly, t, m, b), (x, Y, 0), c); E = 7.5; h = E / 2; b = E * C(PI / 6)
    for q in (-1, 1):  # die Wand um das Sechseck, in Feldern
        for poly, m in (([(0, E), (q * b, h), (q * 8, h), (q * 8, 10.8), (0, 10.8)], 'blech2'), ([(q * b, h), (q * b, -h), (q * 8, -h), (q * 8, h)], 'blech3'), ([(0, -E), (q * b, -h), (q * 8, -h), (q * 8, -8.9), (0, -8.9)], 'blech2')): tafel(poly, .8, m, -2.6)
        for y, z, hh, d in ((7.2, 5.4, 2.6, 3.4), (-6.4, 5.6, 2.4, 3.2)): w.box(.5, hh, d, -2.0, Y + y, q * z, 'blech', .12); w.box(.2, hh * .5, d * .6, -1.7, Y + y, q * z, 'blech3', .06)
        w.beam((-1.6, Y - 5.6, q * 7.3), (-1.2, Y + 5.6, q * 7.3), .55, .5, 'druck'); w.tube([(-1, Y - 4.6, q * 7.25), (-1, Y + .6, q * 7.25)], .3, 'blech', 10); w.tube([(-1, Y + .6, q * 7.25), (-1, Y + 4.8, q * 7.25)], .15, 'signal', 8)
        w.box(.2, .3, 2.2, -1.72, Y + 9.3, q * 4.4, 'zelllicht', .03); w.box(.9, .3, .9, -1.5, Y + 8.35, q * 6.9, 'druck', .05); put(w, w.lathe([(0, 0), (.33, 0), (.33, .55), (.2, .74), (0, .74)], 'alarm', 12), (-1.5, Y + 8.5, q * 6.9)); put(w, w.lathe([(0, -.1), (.42, -.1), (.42, 1.5), (.3, 1.75), (0, 1.75)], 'signal', 12), (1.5, -.5, q * 5.6))
    P = [V((0, a[1], a[0])) for a in SECHS]
    for k in range(6):
        a, d = P[k] + V((-1.7, Y, 0)), P[(k + 1) % 6] + V((-1.7, Y, 0)); w.beam(a, d, 1.5, 2.1, 'blech2', .16); w.beam(a + V((1.1, 0, 0)), d + V((1.1, 0, 0)), .42, .34, 'druck'); m = (a + d) / 2; w.box(.5, 1.1, 1.1, -.55, m.y, m.z, 'signal' if k % 2 else 'blech', .08)
        put(w, w.lathe([(0, 0), (.95, 0), (.95, .9), (.7, 1.15), (0, 1.15)], 'blech3', 6), a + V((.3, 0, 0)), hin((1, 0, 0)))
    if offen:  # Ausblick auf den Mond: Streben und ein kleiner Ring, kein Glas
        w.at(-2.4, Y, 0); [w.beam((0, a[1] * .96, a[0] * .96), (0, a[1] * .3, a[0] * .3), .42, .5, 'blech2', .08) for a in SECHS[::2]]; [w.beam((0, SECHS[k][1] * .3, SECHS[k][0] * .3), (0, SECHS[(k + 1) % 6][1] * .3, SECHS[(k + 1) % 6][0] * .3), .5, .6, 'druck') for k in range(6)]; [w.beam((0, a[1] * .96, a[0] * .96), (0, a[1] * .3, a[0] * .3), .16, .2, 'druck') for a in SECHS[1::2]]; w.pop(); w.box(1.4, .3, 9, -.9, 3.0, 0, 'blech', .08); return
    w.box(.5, 21.4, 16, -3.6, 11.6, 0, 'innen', .05)
    for k in range(6):  # sechs Keile, die sich ineinander schliessen
        a, d = V(SECHS[k]), V(SECHS[(k + 1) % 6]); m = (a + d) / 2; u = lambda v, f, z=.05: tuple(v * f + m * z); tafel([u(a, .17), u(a, .86), u(d, .86), u(d, .17)], .55, 'blech' if k % 2 else 'blech2', -2.3, .09); tafel([u(a, .4, .09), u(a, .7, .09), u(d, .7, .09), u(d, .4, .09)], .2, 'blech3', -1.96, .05); tafel([u(a, .2, .04), u(a, .27, .04), u(d, .27, .04), u(d, .2, .04)], .12, 'signal', -1.98, .02)
    put(w, w.lathe([(0, 0), (1.5, 0), (1.5, .5), (1.1, .8), (.7, .8), (.6, .55), (0, .55)], 'druck', 18), (-2.1, Y, 0), hin((1, 0, 0))); put(w, w.lathe([(.62, .6), (.95, .6), (.95, .68), (.62, .68)], 'zelllicht', 18), (-2.0, Y, 0), hin((1, 0, 0)))


def hafentor():
    """Kapselhafen: sechseckiges Schott, hinter dem die Zellen andocken."""
    w = Work(4233); hafen(w, False); return w


def hafenfenster():
    """Kapselhafen, Schott offen: man sieht hinaus auf den Mond."""
    w = Work(4234); hafen(w, True); return w


def algenorgel():
    """Luftwerk: vier Saeulen mit Algen, die den Block atmen lassen. Sammelrohre, Pumpen, ein Laufgang auf halber Hoehe."""
    w = Work(4235); R = w.r; sockel(w, 'blech2', False); w.box(.6, 20.4, 16, -5.2, 11.4, 0, 'blech3', .08)
    for k in range(4):
        z = (k - 1.5) * 4; m = 'algen' if k % 2 else 'algen2'; pr, ms = [(1.2, 1.5), (1.85, 1.7), (1.85, 2.9), (1.5, 3.1)], ['blech', 'blech', 'blech']; y = 3.1
        while y < 18.4: pr += [(1.52, y + 1.42), (1.52, y + 1.62)]; ms += [m, 'algenlicht']; y += 1.62
        pr += [(1.85, y + .2), (1.85, y + 1.2), (1.1, y + 1.6)]; ms += ['blech', 'blech', 'blech2']; put(w, w.lathe(pr, n=20, mats=ms), (-2.1, 0, z)); w.tube([(-2.1 + C(a) * 1.66, 3.2 + a * .78, z + S(a) * 1.66) for a in (i * .42 for i in range(46))], .07, 'druck', 5, False)
        w.tube([(-2.1, y + 1.5, z), (-2.1, 20.9, z)], .34, 'blech2', 8); w.tube([(-.5, 1.6, z + 1.5), (-.2, 3.4, z + 1.5), (-.9, 4.4, z + 1.3)], .17, 'blech', 7); w.box(.4, .5, .4, -.2, 3.6, z + 1.5, 'signal', .06); w.box(.2, 1.1, .8, .05, 5.4, z + 2, 'blech', .05) if k < 3 else None
        for a in (.6, 2.2): w.beam((-5, 11.4 + a, z), (-3.5, 11.4 + a, z), .3, .5, 'blech3')
    for x, y, rr in ((-2.1, 21, .62), (-4.1, 20.4, .4), (-4.2, 2.4, .46)): w.tube([(x, y, -8), (x, y, 8)], rr, 'blech', 10); [w.tube([(x, y, z - .18), (x, y, z + .18)], rr * 1.28, 'druck', 10) for z in (-6, -2, 2, 6)]
    for z in (-4, 4): put(w, w.lathe([(0, 0), (.9, 0), (.9, .5), (.62, .7), (.62, 2.0), (.72, 2.1), (.72, 2.4), (0, 2.6)], 'blech', 14), (1.4, -.5, z)); w.box(.16, .2, .5, 2.06, 1.1, z, 'algenlicht', .02)
    steg(w, 11.1, .05, 1.9); return w


def werkwand():
    """Umwaelzwerk: drei Hauptleitungen, ein Verdichter mit Kuehlrippen, Ventile, Leiter und Laufgang."""
    w = Work(4236); R = w.r; sockel(w, 'blech3'); w.box(.6, 20.4, 16, -5.3, 11.4, 0, 'druck', .08)
    for x, y, rr, m, k in ((-2.3, 4.5, 1.95, 'blech2', 0), (-2.7, 9.6, 2.15, 'blech', 1), (-2.0, 14.7, 1.55, 'blech2', 2), (-3.2, 18.7, 1.1, 'blech', 0)):
        pr, ms = [], []
        for i in range(4):
            a = -8 + i * 4; q = [(rr, a), (rr, a + 1.5), (rr + .16, a + 1.52), (rr + .16, a + 2.5), (rr, a + 2.52), (rr, a + 3.6), (rr + .32, a + 3.6), (rr + .32, a + 4)]; pr += q; ms += [m, 'blech3', 'signal' if (i + k) % 3 == 0 else 'blech3', 'blech3', m, 'druck', 'druck', 'druck']
        put(w, w.lathe(pr, n=20, mats=ms[:-1]), (x, y, 0), hin((0, 0, 1))); [w.beam((-5.1, y - rr * .7, z), (x + .3, y - rr * .9, z), .4, .6, 'blech3') for z in (-6, -2, 2, 6)]
    pr = [(0, 0), (1.9, 0), (1.9, .8), (1.35, 1)]
    for i in range(15): y = 1.1 + i * .5; pr += [(1.25, y), (1.72, y + .05), (1.72, y + .16), (1.25, y + .22)]
    pr += [(1.3, 8.7), (1.75, 9), (1.75, 10.1), (.9, 10.7), (0, 10.7)]; put(w, w.lathe(pr, 'blech3', 18), (1.0, -.5, -4.4)); w.tube([(1, 10, -4.4), (1, 12.1, -4.4), (-1.6, 12.6, -4.4)], .42, 'blech', 9); w.box(.2, 1.3, 1.0, 2.75, 1.5, -4.4, 'blech', .06); w.box(.1, .26, .6, 2.88, 1.8, -4.4, 'zelllicht', .02)
    for y, z, rr in ((6.9, 4.4, .8), (12.1, 1.6, .62), (6.9, .4, .5)): w.tube([(-1.2, y, z), (.2, y, z)], .13, 'druck', 7); w.tube([(.2, y + C(a) * rr, z + S(a) * rr) for a in (i * PI / 8 for i in range(17))], .09, 'signal', 6, False); [w.beam((.2, y - C(a) * rr, z - S(a) * rr), (.2, y + C(a) * rr, z + S(a) * rr), .07, .07, 'signal') for a in (0, PI / 2)]
    for q in (-.35, .35): w.tube([(.3, -.4, 7 + q), (.3, 17.4, 7 + q)], .06, 'signal', 5)
    for i in range(34): w.beam((.3, .2 + i * .5, 6.65), (.3, .2 + i * .5, 7.35), .05, .05, 'signal')
    for z in (-1.5, 2.4, 5.2): w.box(.5, 1.7, 1.2, .1, 2.6, z, 'blech', .07); w.box(.08, .16, .7, .38, 3.1, z, R.choice(('zelllicht', 'suchlicht')), .02); w.rope((.1, 3.4, z), (-1.3, 7.4, z + .8), -.5, .07)
    steg(w, 12.2, .2, 1.9); return w


def bogenlinie(n=30, W=40., H0=24., UP=8.):
    """Innenkante einer Halle: gerade Beine bis 24 m, darueber ein flaches Gewoelbe bis 32 m. Dieselbe Formel wie `crown` in stationHalls.ts."""
    P = [V((-W, -1.4, 0)), V((-W, 8, 0)), V((-W, 16, 0))] + [V((u * W, H0 + UP * (1 - abs(u) ** 2.4), 0)) for u in (-C(i * PI / n) for i in range(n + 1))] + [V((W, 16, 0)), V((W, 8, 0)), V((W, -1.4, 0))]; out = []
    for i, p in enumerate(P): t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); out.append((p, V((-t.y, t.x, 0))))
    return out


def hallenbogen():
    """Spant zwischen zwei Modulen: gekanteter Kasten, innen Lampen, an den Beinen Kabel und Warnstreifen. Halbe Weite 40, wird gestreckt."""
    w = Work(4237); g = bogenlinie(); N = len(g) - 1; w.loft([[p + n * q + Z * z for q, z in ((-.5, -.75), (0, -1.25), (1.7, -1.25), (2.3, -.7), (2.3, .7), (1.7, 1.25), (0, 1.25), (-.5, .75))] for p, n in g], 'blech2', 0, .06)
    for i in range(5, N - 4, 3): p, n = g[i]; t = (g[i + 1][0] - g[i - 1][0]).normalized(); m = achse(t, n, t.cross(n)); put(w, w.box(2.3, .22, .8, mat='suchlicht' if i % 2 else 'zelllicht', bevel=.03), p - n * .56, m); put(w, w.box(3.0, .3, 1.4, mat='druck', bevel=.05), p - n * .46, m); [put(w, w.box(.5, .5, 3.1, mat='blech3', bevel=.06), p + n * .9 + t * q, m) for q in (-1.9, 1.9)]
    for q in (-1, 1):
        for y in (1.5, 2.7, 3.9, 5.1): w.box(.1, .5, 1.5, q * 39.42, y, 0, 'signal', .02, rx=.45)
        w.box(.5, 1.8, 1.3, q * 39.35, 8.2, 0, 'blech3', .08); w.box(.12, 1.3, .22, q * 39.04, 8.2, 0, 'suchlicht', .02); [w.tube([(q * 39.35, 9.6, z), (q * 39.35, 20.6, z)], .09, 'druck', 6) for z in (-.3, 0, .3)]; w.box(1.4, 1.1, 3.4, q * 40.1, -.9, 0, 'blech3', .12)
    return w


def hallenschott():
    """Druckschott zwischen zwei Hallen und an jedem Ende: breiter Rahmen, eingefahrene Torzaehne, die Nummer des Blocks aus Blech. Halbe Weite 40."""
    w = Work(4238); I = [(37.6, -2), (37.6, 9), (37.6, 16.5), (32.5, 23.2), (21, 27), (9, 28.4)]; A = [(49, -12), (49, 9), (49, 20), (42.5, 31), (24, 36.6), (9, 38.2)]; I = [(-x, y) for x, y in I] + I[::-1]; A = [(-x, y) for x, y in A] + A[::-1]
    for i in range(len(I) - 1):
        a, b, c, d = I[i], I[i + 1], A[i + 1], A[i]; w.slab([a, b, c, d], 3.2, 'blech2' if i % 2 else 'blech3', .22); m = lambda p, q, f: (p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f); f1, f2 = .16, .82; w.slab([m(m(a, b, .1), m(d, c, .1), f1), m(m(a, b, .9), m(d, c, .9), f1), m(m(a, b, .9), m(d, c, .9), f2), m(m(a, b, .1), m(d, c, .1), f2)], 3.9, 'blech' if i % 3 == 1 else 'blech2', .16)
        w.beam((*a, 0), (*b, 0), 1.0, 4.4, 'druck', .12)
        for z in (-2.05, 2.05): w.beam((*m(m(a, b, .18), m(d, c, .18), .075), z), (*m(m(a, b, .82), m(d, c, .82), .075), z), .34, .16, 'zelllicht' if i % 2 else 'suchlicht', .03)
    for q in (-1, 1):
        for i in range(7): y = 1.6 + i * 2.1; w.slab([(q * 37.9, y - .85), (q * 36.5, y - .3), (q * 36.5, y + .3), (q * 37.9, y + .85)], 1.5, 'signal' if i % 2 else 'druck', .06)
        for z in (-2.1, 2.1): [w.box(3.4, .55, .12, q * 43.5, 3 + i * 1.3, z, 'signal', .02, rz=.5 * q) for i in range(5)]; w.box(2.6, 5.4, .5, q * 43.4, 14.5, z, 'blech3', .12); [w.box(1.7, .22, .14, q * 43.4, 12.8 + i * .8, z + (.3 if z > 0 else -.3), 'suchlicht' if i == 4 else 'druck', .02) for i in range(5)]
    for s_ in (-1, 1):  # 07, aus Blechstreifen
        z = s_ * 2.25; w.box(13, 6.4, .5, 0, 33.2, s_ * 1.95, 'blech', .14); t = .28
        for x, y, a, b in ((-4.3, 33.2, .8, 4.6), (-1.5, 33.2, .8, 4.6), (-2.9, 35.1, 2.2, .8), (-2.9, 31.3, 2.2, .8)): w.box(a, b, t, s_ * x, y, z, 'druck', .05)
        w.box(4.0, .8, t, s_ * 3.3, 35.1, z, 'druck', .05); w.beam((s_ * 4.8, 34.9, z), (s_ * 2.7, 30.9, z), t, .9, 'druck'); w.box(11, .3, .2, 0, 29.6, z, 'zelllicht', .03)
    return w


def oberlicht():
    """Feld im Scheitel einer Halle: sechseckige Streben, durch die man die Sterne sieht. 16 m lang, 13 m breit, Mitte bei y = 0."""
    w = Work(4239); r = 2.66; seen = set()
    for i in range(-2, 3):
        for k in range(-2, 3):
            x, z = i * r * 1.5, (k + .5 * (i % 2)) * r * math.sqrt(3); P = [(x + C(a * PI / 3) * r, z + S(a * PI / 3) * r) for a in range(6)]
            for a in range(6):
                p, q = P[a], P[(a + 1) % 6]; key = tuple(sorted(((round(p[0], 1), round(p[1], 1)), (round(q[0], 1), round(q[1], 1)))))
                if key in seen or max(abs(p[1]), abs(q[1])) > 8.2 or max(abs(p[0]), abs(q[0])) > 6.8: continue
                seen.add(key); w.beam((p[0], .2, p[1]), (q[0], .2, q[1]), .3, .7, 'blech2', .05); w.beam((p[0], -.25, p[1]), (q[0], -.25, q[1]), .12, .16, 'druck', .02)
    for x in (-6.6, 6.6): w.box(.9, 1.1, 16, x, .1, 0, 'blech3', .12); [w.box(.3, .14, 2.4, x * .965, -.5, z, 'zelllicht', .03) for z in (-4, 4)]
    return w


def haengekapsel():
    """Zellenkapsel am Kran: Katze auf zwei Schienen, vier Seile, Greifrahmen. Aufhaengung bei y = 0, Kapsel laengs z."""
    w = Work(4240); w.at(0, -9.6, -3.4, ry=-PI / 2); wabe(w, 7.2, 2.5, 'blech', 0); w.pop()
    for z in (-2.2, 1.6): w.loft([[V((S(a) * rr, -9.6 + C(a) * rr, z + q)) for a in (k * PI / 3 for k in range(6))] for q, rr in ((-.35, 2.74), (.35, 2.74))], 'signal', 0, .06); w.box(3.0, .7, .9, 0, -6.6, z, 'druck', .1)
    w.box(1.3, .6, 6.2, 0, -6.1, -.3, 'blech3', .1); [w.beam((x * .5, -6, z), (x, -1.2, z), .07, .07, 'druck', 0) for x in (-1.2, 1.2) for z in (-2.4, 1.8)]; w.box(3.6, 1.3, 5.4, 0, -.9, -.3, 'blech2', .16); w.box(1.2, .9, 2.0, 1.1, -.2, -.3, 'signal', .1); [put(w, w.lathe([(0, -.3), (.5, -.3), (.5, .3), (0, .3)], 'druck', 12), (x, -.1, z), hin((1, 0, 0))) for x in (-1.5, 1.5) for z in (-2.3, 1.7)]
    w.box(.4, .3, 1.2, 0, -1.7, 2.3, 'suchlicht', .04); [put(w, w.lathe([(0, 0), (.24, 0), (.24, .4), (.12, .52), (0, .52)], 'alarm', 10), (x, -.25, -2.7)) for x in (-1.3, 1.3)]; return w


def kranbahn():
    """Schienen der Hafenkraene, 16 m: zwei Traeger mit Steg, Querjoche und Haenger zum Gewoelbe, Stromschiene. Laufflaeche bei y = .3."""
    w = Work(4241)
    for x in (-1.5, 1.5): w.box(.55, .14, 16, x, .37, 0, 'blech3', .03); w.box(.14, .62, 16, x, .74, 0, 'blech2', .03); w.box(.55, .14, 16, x, 1.1, 0, 'blech3', .03); [w.box(.3, .6, .1, x + (.14 if x > 0 else -.14), .74, -7 + i * 2, 'blech3', .02) for i in range(8)]
    for z in (-6, -2, 2, 6): w.box(4.2, .34, .4, 0, 1.34, z, 'druck', .05); [w.beam((x, 1.4, z), (x * 1.25, 3.1, z), .16, .16, 'druck', .02) for x in (-1.9, 1.9)]
    w.tube([(.55, .62, -8), (.55, .62, 8)], .07, 'signal', 6); [w.box(.5, .2, .16, .8, .74, -7 + i * 2, 'druck', .02) for i in range(8)]; return w

# ---------------------------------------------------------------- Zellenschlucht und Gittergalerien (2QH, 02.01.2027)
# Statt der Gitterroehren: Die Bahn schwebt zwischen zwei Zellenbloecken, oben offen. Statt der Gewoelbegaenge: auf einer Seite Isolationszellen, auf der anderen schwere Staebe.
# Module von 16 m wie oben: x = 0 ist die Vorderkante, +x zeigt zur Bahn, y = 0 ist die Hoehe der Bahn. Gesetzt von src/game/cellWard.ts. Eigene Entwuerfe.
def kleinwabe(w, x, y, z, r, L, m, an):
    """Zelle in den oberen Reihen: nur Koerper, Rahmen und Schlitz, dort zaehlt der Umriss."""
    w.at(x, y, z); w.loft([six(0, r, .96), six(L, r, .96), six(L, r, .78), six(L - .5, r, .74)], m, 0, 0, (False, True)); w.box(.16, r * .2, r * .9, L - .44, r * .24, 0, 'zelllicht' if an else 'scheibe', 0); w.pop()


def gesims(w, y, tief=3.0, dick=1.3, rohr=True):
    """Umlaufender Wehrgang zwischen zwei Zellenfeldern: Kasten, Konsolen, Gelaender, Leitungen darunter."""
    w.box(tief + 2, dick, 16, tief / 2 - 1, y, 0, 'blech3', .12); w.box(.3, .5, 16, tief + .1, y - .2, 0, 'druck', .05)
    for z in (-6, -2, 2, 6): w.beam((-.6, y - 3.4, z), (tief * .86, y - .6, z), .3, .5, 'druck'); w.beam((tief - .1, y + .6, z), (tief - .1, y + 1.9, z), .09, .09, 'blech3', 0)
    for h in (1.25, 1.9): w.tube([(tief - .1, y + h, -8), (tief - .1, y + h, 8)], .06, 'blech3', 5)
    if rohr: [w.tube([(x, y - q, -8), (x, y - q, 8)], r, m, 8) for x, q, r, m in ((.9, 1.3, .34, 'blech2'), (1.7, 1.15, .2, 'druck'), (.2, 1.5, .22, 'signal'))]


def blockfront():
    """Zellenblock an der Schlucht: unten drei Reihen ausgeformter Waben, darueber zwei Felder, die sich nach oben verengen. Tiefe Pfeiler, Wehrgaenge, Fallrohre."""
    w = Work(4241); R = w.r; w.box(1.2, 78, 16, -6.2, 25, 0, 'innen', .1); w.box(6.5, 15, 16, -2.6, -8.6, 0, 'blech3', .2); w.box(.5, 1.0, 16, .8, -1.9, 0, 'druck', .08); w.box(.16, .2, 13.6, .74, -.9, 0, 'suchlicht', .02)
    for z in (-7.2, 7.2):  # Pfeiler, unten breit, oben schmal
        w.loft([[V((a, y, z + b)) for a, b in ((-6, -.9), (t, -.62), (t, .62), (-6, .9))] for y, t in ((-1.2, 1.7), (20, 1.1), (21, .5), (41, .1), (42, -.7), (64, -1.1))], 'blech2', 0, .12); w.box(.24, 17, .5, 1.5, 9, z, 'druck', .05); w.box(.3, 1.1, .8, 1.66, 3.4, z, 'signal', .05)
    for row in range(5):
        for k in range(3 if row % 2 else 4):
            if R.random() < .05: continue
            z = (k - (1 if row % 2 else 1.5)) * 3.5; w.at(-5, 2.9 + row * 3.1, z); wabe(w, R.choice((4.4, 4.7, 5.0, 5.5)), 2.0, R.choice(('blech2', 'blech3', 'blech3')), 0 if R.random() < .22 else 1); w.pop()
    for y0, rows, r, zs in ((25.0, 5, 1.86, 4), (45.0, 5, 1.72, 4)):
        for row in range(rows):
            for k in range(zs - row % 2):
                if R.random() < .07: continue
                kleinwabe(w, -5.6, y0 + row * 2.95, (k - (zs - 1 - row % 2) / 2) * 3.3, r, R.choice((3.6, 4.0, 4.4)) - (y0 > 40) * .8, R.choice(('blech3', 'druck', 'blech3')), R.random() < .12)
    gesims(w, 21); gesims(w, 41.4, 2.2); w.box(7, 2.6, 16, -2.9, 62, 0, 'blech3', .2); w.box(5.2, 1.0, 16, -3.2, 63.9, 0, 'druck', .1)
    for z, r, m in ((-5.9, .36, 'blech2'), (5.8, .26, 'druck'), (6.3, .14, 'signal')): w.tube([(-.2, -1, z), (-.2, 20, z), (-1.6, 22, z), (-1.6, 40, z), (-2.4, 42.4, z), (-2.4, 61, z)], r, m, 8)
    for z in (-4.5, 1.5, 5.2): w.box(1.6, R.uniform(1.2, 3.2), 1.9, -3, 65, z, 'blech3', .1)
    return w


def blockfront2():
    """Geschlossener Trakt: schraege Betonstahl-Platten, hohe Schaechte mit roten Schlitzen, Luftgitter und eine grosse Abluftroehre."""
    w = Work(4242); R = w.r; w.box(1.2, 76, 16, -6.2, 24, 0, 'innen', .1); w.box(7, 15.5, 16, -2.9, -8.4, 0, 'blech3', .2); w.box(.16, .2, 13.6, .68, -1.0, 0, 'suchlicht', .02)
    for i, z in enumerate((-6.3, -2.1, 2.1, 6.3)):  # vier Platten, jede anders geneigt und gestuft
        t = (.9, .2, .6, -.2)[i]; w.loft([[V((a, y, z + b)) for a, b in ((-6, -1.55), (x, -1.55), (x + .35, 0), (x, 1.55), (-6, 1.55))] for y, x in ((-.8, t + .6), (18.6, t), (19.4, t - .8), (39, t - 1.1), (40, t - 1.9), (61, t - 2.4))], ('blech3', 'blech2', 'blech3', 'druck')[i], 0, .12)
        for y in (6.5, 12.2, 27, 33, 48, 54): w.box(.22, .34, 1.5, t + .5 - (y > 19) * 1.1 - (y > 40) * 1.0, y, z, 'alarm' if R.random() < .3 else 'scheibe', .03); w.box(.3, .12, 1.9, t + .56 - (y > 19) * 1.1 - (y > 40) * 1.0, y + .36, z, 'druck', .02)
    for z in (-4.2, 0, 4.2): w.beam((-2.2, -1, z), (-3.4, 60, z), .5, .5, 'druck', .05); [w.beam((-2.4 - y * .02, y, z - .5), (-2.4 - y * .02, y, z + .5), .12, .12, 'blech3', 0) for y in range(3, 58, 5)]
    for y0 in (21.5, 42): w.box(4.6, 1.1, 16, -2.0, y0 - 1.3, 0, 'blech3', .1); [w.box(.5, .16, 13, -.2 - (y0 > 30) * 1.1, y0 + j * .5, 0, 'druck', .02, rz=-.5) for j in range(6)]
    c = achse((1, 0, 0), (0, 0, 1), (0, -1, 0))
    w.tube([(1.5, 3.4, -8), (1.5, 3.4, 8)], 1.05, 'blech2', 16); [put(w, w.lathe([(1.06, -.3), (1.32, -.3), (1.32, .3), (1.06, .3)], 'druck', 16), (1.5, 3.4, z), c) for z in (-6, 0, 6)]; [w.beam((-1.5, 1.4, z), (1.5, 2.2, z), .4, .6, 'blech3') for z in (-6, 0, 6)]
    w.box(6.2, 2.4, 16, -3.4, 61.6, 0, 'blech3', .2); [put(w, w.lathe([(1.0, 0), (1.15, 2.2), (1.5, 2.6), (1.5, 3.1), (1.1, 3.1), (1.0, 2.5)], 'druck', 14), (-3.2, 62.6, z)) for z in (-5, .6, 5)]
    return w


def blockturm():
    """Aufzugsturm, springt aus der Front vor: offener Schacht mit Kabine, Scheinwerferkranz, Mast mit Warnlicht. Bricht die Linie der Bloecke."""
    w = Work(4243); w.box(1.2, 78, 16, -6.2, 25, 0, 'innen', .1); w.box(13, 15.5, 16, .6, -8.4, 0, 'blech3', .25)
    for q in (-1, 1): w.loft([[V((a, y, q * b)) for a, b in ((-6, 8), (x - 1.6, 8), (x, 6.2), (x, 3.3), (-6, 3.3))] for y, x in ((-.8, 7.2), (30, 6.2), (31, 5.0), (58, 4.2), (59, 3.0), (72, 2.4))], 'druck' if q < 0 else 'blech3', 0, .16); [w.box(.34, .5, 3.1, x0, y, q * 4.75, 'blech3' if q < 0 else 'druck', .04) for y, x0 in ((6.5, 7.0), (12, 6.8), (17.5, 6.6), (23, 6.45), (28.5, 6.25), (36, 4.85), (41.5, 4.7), (47, 4.55), (52.5, 4.4))]; [w.box(.2, 1.5, .5, x0, y, q * (4.2 + .9 * (i % 2)), 'zelllicht' if (i + (q > 0)) % 4 == 0 else 'scheibe', .03) for i, (y, x0) in enumerate(((9.2, 7.02), (14.7, 6.85), (20.2, 6.65), (25.7, 6.5), (38.7, 4.9), (44.2, 4.75), (49.7, 4.6)))]; w.tube([(5.4, -1, q * 7.3), (4.8, 30, q * 7.3), (3.6, 32, q * 7.3), (2.8, 57, q * 7.3)], .42, 'blech2', 9); w.beam((7.2, -1, q * 3.7), (5.4, 33, q * 3.7), .5, .7, 'druck', .06); w.box(.3, 1.2, 1.6, 7.25, 4.4, q * 4.8, 'signal', .05)
    w.box(.6, 74, 6.8, 1.2, 35, 0, 'innen', .05)
    for y in range(4, 70, 6): w.beam((4.4 - y * .03, y, -3.3), (4.4 - y * .03, y, 3.3), .34, .42, 'druck', .04); w.beam((4.4 - y * .03, y, -3.3), (4.2 - y * .03, y + 6, 3.3), .16, .2, 'blech3', 0)
    for z in (-1.9, 1.9): w.tube([(3, 0, z), (2.2, 70, z)], .09, 'druck', 5)
    w.box(2.6, 4.0, 4.6, 3.0, 23, 0, 'blech2', .18); w.box(.16, .9, 3.2, 4.36, 23.9, 0, 'zelllicht', .03); w.box(.2, .5, 4.2, 4.36, 21.6, 0, 'signal', .03)
    w.loft([[V((a, y, b)) for a, b in ((-4, 7.4 * k), (5.2 * k + 1, 6.6 * k), (7.4 * k, 2.4 * k), (7.4 * k, -2.4 * k), (5.2 * k + 1, -6.6 * k), (-4, -7.4 * k))] for y, k in ((57.4, .8), (59.2, 1.06), (60.4, 1.06), (61, .92), (64, .92), (64.6, 1.0), (65.6, .9))], 'blech3', 0, .12); w.box(.2, 1.7, 7.6, 6.72, 62.5, 0, 'scheibe', .03)
    for z in (-4.6, 4.6): strahler(w, 6.0, 57.6, z, (1, -1.5, -z * .12), 1.0)
    gitter(w, (-1, 65.5, 0), (-1, 84, 0), 1.3, .5, 6, 'druck', .13); put(w, w.lathe([(0, 0), (.5, 0), (.5, 1.1), (.3, 1.5), (0, 1.5)], 'alarm', 12), (-1, 84, 0)); w.tube([(-.2, 65, 2.2), (-.2, 78, 2.2)], .08, 'blech3', 5)
    return w


def feldpylon():
    """Haelt die Racer in der Schwebe: ein einzelner Ausleger neben der Bahn, der sich ueber sie neigt. Spulenpakete, Isolatoren, Kuehlrohre. Kein Ring."""
    w = Work(4244); L = bogen((0, -9, 0), (-3.5, 8, 0), (-2.6, 22, 0), (7.5, 33, 0), 22)
    w.loft(quer(L, lambda q: 1.9 - .95 * q, lambda q: 2.3 - 1.25 * q, 8, 6.0), 'blech3', 0, .12)
    for i, k in ((5, 1.5), (8, 1.4), (11, 1.3), (14, 1.2), (17, 1.1)):
        d = (L[i + 1] - L[i - 1]).normalized(); q = i / 22; a, b = 1.9 - .95 * q + .5, 2.3 - 1.25 * q + .5; put(w, w.loft([[V((x * a * f, y, z * b * f)) for x, z in ((-1, -.6), (-.6, -1), (.6, -1), (1, -.6), (1, .6), (.6, 1), (-.6, 1), (-1, .6))] for y, f in ((-k * .5, .9), (-k * .5 + .16, 1.05), (k * .5 - .16, 1.05), (k * .5, .9))], 'kupferspule' if 'kupferspule' in MI else 'rost', 0, .05), L[i], hin(d))
        put(w, w.loft([[V((x * a * 1.12, y, z * b * 1.12)) for x, z in ((-1, -.6), (-.6, -1), (.6, -1), (1, -.6), (1, .6), (.6, 1), (-.6, 1), (-1, .6))] for y in (-.12, .12)], 'druck', 0, .03), L[i] + d * (k * .5 + .2), hin(d))
    e, d = L[-1], (L[-1] - L[-3]).normalized(); put(w, w.lathe([(.9, -.6), (1.5, .2), (1.5, 1.1), (1.0, 1.7), (.45, 1.9), (0, 1.9)], 'druck', 18), e, hin(d)); put(w, w.lathe([(1.52, .5), (1.58, .5), (1.58, .78), (1.52, .78)], 'kalt', 18), e, hin(d))
    for z in (-1.5, 1.5): w.tube([p + V((-1.9 + .7 * i / 22, 0, z * (1 - .5 * i / 22))) for i, p in enumerate(L)], .2, 'blech2', 7); w.beam((-7.5, -9, z * 2.6), (L[9].x - .8, L[9].y, z * .7), .6, .8, 'blech3', .08)
    w.box(6, 4, 7, -2, -9, 0, 'blech2', .3, top=.8); w.box(.3, 1.4, 1.4, 1.75, 2, 0, 'signal', .05); w.box(.2, .5, .5, 1.0, 17, 1.9, 'alarm', .05)
    return w


def gefangenenbruecke():
    """Geschlossener Gang von Block zu Block, hoch ueber der Bahn. Halbe Laenge 60, wird gestreckt. Unterzug, Sehschlitze, Ketten, eine Zelle haengt daran."""
    w = Work(4245); prof = ((-2.6, 0), (-3.1, 1.6), (-2.5, 4.4), (2.5, 4.4), (3.1, 1.6), (2.6, 0)); w.loft([[V((x, y, z)) for z, y in prof] for x in (-60, 60)], 'blech3', 0, .12)
    for i in range(21):
        x = -60 + i * 6; w.loft([[V((x + o, y * 1.07 - .15, z * 1.08)) for z, y in prof] for o in (-.35, .35)], 'druck', 0, .06)
        if i < 20: [w.box(2.6, .34, .16, x + 3, 2.5, q * 2.98, 'zelllicht' if (i * 7 + (q > 0) * 3) % 5 < 2 else 'scheibe', .02, rx=-q * .2) for q in (-1, 1)]
    for q in (-1, 1):  # Fachwerk unter dem Gang, zur Mitte tiefer
        y = lambda x: -5.6 + 3.2 * abs(x) / 60; P = [V((x, y(x), q * 1.5)) for x in range(-60, 61, 12)]; [w.beam(a, b, .5, .6, 'blech2', .05) for a, b in zip(P, P[1:])]
        for i, p in enumerate(P): w.beam(p, (p.x, .1, q * 2.3), .3, .34, 'druck', .03); w.beam(p, (P[i + 1].x, .1, q * 2.3), .22, .26, 'druck', .03) if i < 10 else None
    for x in range(-48, 49, 12): w.beam((x, -5.6 + 3.2 * abs(x) / 60, -1.5), (x, -5.6 + 3.2 * abs(x) / 60, 1.5), .3, .3, 'druck', .03)
    for x, l in ((-34, 9), (-9, 14), (21, 7), (40, 11)): [w.tube([(x + o, -4, 0), (x + o, -4 - l, 0)], .07, 'druck', 5) for o in (-.8, .8)]; w.at(x - 2.2, -6.4 - l, 0); wabe(w, 4.6, 2.2, 'blech3', 1 if l > 8 else 0); w.pop()
    w.box(.5, .5, .5, 0, -6.1, 0, 'alarm', .08); [w.tube([(-60, 4.9, z), (60, 4.9, z)], r, m, 7) for z, r, m in ((-1.2, .32, 'blech2'), (.4, .2, 'signal'), (1.2, .26, 'druck'))]
    return w


def gitterjoch():
    """Offene Seite einer Galerie: schraege Strebepfeiler, schwere Staebe, Bruestung mit Leitungen. Zwei Staebe sind aufgebogen, da wollte jemand hinaus. 16 m lang, 27 m hoch."""
    w = Work(4246); R = w.r; w.box(2.6, 4.6, 16, -1.4, 0, 0, 'blech3', .16); w.box(3.2, .5, 16, -1.3, 2.5, 0, 'druck', .08); w.box(.14, .18, 13.4, -.06, 1.4, 0, 'suchlicht', .02); [w.box(.12, 1.3, 4.4, -.05, -.4, z, 'blech2', .05) for z in (-5.2, 0, 5.2)]
    for z in (-7.3, 7.3):
        w.loft([[V((a, y, z + b)) for a, b in ((x0, -.72), (x1, -.55), (x1, .55), (x0, .72))] for y, x0, x1 in ((-10, -13, -6.5), (-2, -8.6, -.35), (4, -6.4, -.3), (18, -3.1, -.3), (27.4, -2.1, -.3))], 'blech2', 0, .12); w.box(.24, 7, .5, -.14, 9, z, 'druck', .04); w.box(.26, .8, .7, -.12, 4.6, z, 'signal', .04)
    krumm = {3: (-1.5, .5), 4: (-1.2, -.6)}
    for i in range(9):
        z = -6.0 + i * 1.5
        if i in krumm: a, b = krumm[i]; w.tube([(-1.1, 2.6, z), (-1.1, 6, z), (-1.1 + a, 9, z + b), (-1.1 + a * .7, 12, z + b), (-1.1, 15, z), (-1.1, 27, z)], .26, 'druck', 8)
        else: w.tube([(-1.1, 2.6, z), (-1.1, 27, z)], .26, 'druck', 8)
        [put(w, w.lathe([(.27, -.22), (.44, -.22), (.44, .22), (.27, .22)], 'blech3', 8), (-1.1, y, z)) for y in (2.9, 15, 26)]
    for y in (15, 25.6): w.box(.8, .7, 15, -1.1, y, 0, 'blech3', .08)
    for x, y, r, m in ((-2.4, 3.5, .5, 'blech2'), (-3.3, 3.2, .3, 'druck'), (-2.9, 4.3, .16, 'signal')): w.tube([(x, y, -8), (x, y, 8)], r, m, 10)
    return w


def isowand():
    """Geschlossene Seite einer Galerie: zwei Reihen Isolationszellen mit Rundtueren, dazwischen ein Laufgang in der Nische. 16 m lang, 27 m hoch."""
    w = Work(4247); R = w.r; w.box(.8, 42, 16, -5.6, 8, 0, 'druck', .1)
    for z in (-7.4, 0, 7.4): w.loft([[V((a, y, z + b)) for a, b in ((-5.8, -.8), (x, -.5), (x, .5), (-5.8, .8))] for y, x in ((-13, -9.4), (2, -8.4), (14, -7.3), (28, -6.7))], 'blech3', 0, .1)
    for y in (3.4, 14.8, 26.4): w.box(1.5, .9, 16, -6.5, y, 0, 'blech3', .08)
    for z, y, h in ((-3.7, 8.9, 8.4), (3.7, 9.4, 7.0), (-3.7, 20.4, 7.6), (3.7, 20.8, 8.6)): w.box(.5, h, 4.6, -6.1, y, z, 'blech3', .06); w.box(.3, .5, 2.2, -6.4, y + h * .32, z, 'scheibe', .03)
    for y, q, m in ((17.2, .42, 'blech2'), (18.3, .24, 'druck'), (6.1, .3, 'signal')): w.tube([(-7.0, y, -8), (-7.0, y, 8)], q, m, 8)
    w.box(5, 4.4, 16, -2.7, 0, 0, 'blech3', .14); w.box(.16, .2, 13.6, -.14, 1.5, 0, 'suchlicht', .02)
    for y0, kopf in ((2.2, 13.0), (14.6, 25.8)):
        m = (y0 + kopf) / 2; w.box(.6, kopf - y0, 16, -3.5, m, 0, 'innen', .06)
        for k, z in enumerate((-5.33, 0, 5.33)):
            tuer = ('blech2', 'blech3', 'blech2')[(k + (y0 > 9)) % 3]; c = hin((1, 0, 0)); put(w, w.lathe([(2.35, 0), (2.35, .9), (1.95, 1.15), (1.95, .6), (0, .6)], tuer, 24, bevel=.04), (-3.3, m - .2, z), c); put(w, w.lathe([(1.5, .6), (1.5, 1.0), (1.15, 1.2), (.5, 1.2), (.4, .95), (0, .95)], 'blech3', 18), (-3.3, m - .2, z), c)
            for a in range(6): w.beam(V((-2.25, m - .2 + S(a * PI / 3) * 1.45, z + C(a * PI / 3) * 1.45)), V((-2.25, m - .2 + S(a * PI / 3) * 2.2, z + C(a * PI / 3) * 2.2)), .3, .36, 'druck', .04)
            w.box(.18, .22, 1.5, -2.5, m + 3.3, z, 'alarm' if R.random() < .45 else 'zelllicht', .03); w.box(.4, 1.3, .8, -2.9, m - .4, z + 2.62, 'blech2', .05)
        for z in (-8, -2.67, 2.67, 8): w.loft([[V((a, y, max(-8, min(8, z + b)))) for a, b in ((-5, -.7), (x, -.5), (x, .5), (-5, .7))] for y, x in ((y0 - .2, -.3), (kopf - 2.2, -.3), (kopf, -1.0))], 'blech2', 0, .1)
    w.box(3.0, .5, 16, -1.9, 13.9, 0, 'blech3', .08); w.tube([(-.55, 15.6, -8), (-.55, 15.6, 8)], .07, 'blech3', 6); w.tube([(-.55, 15.0, -8), (-.55, 15.0, 8)], .05, 'blech3', 5); [w.beam((-.55, 14, z), (-.55, 15.6, z), .1, .1, 'blech3', 0) for z in range(-7, 8, 2)]
    w.box(4.6, 1.8, 16, -3.0, 26.6, 0, 'blech3', .14); [w.tube([(x, y, -8), (x, y, 8)], r, m, 9) for x, y, r, m in ((-1.2, 25.4, .36, 'blech2'), (-1.9, 25.0, .2, 'signal'))]
    return w


def galerierost():
    """Decke einer Galerie: zwei schwere Quertraeger, Laengsbalken, einzelne Bleche, Kopfbaender an den Seiten. Halbe Breite 32, 16 m lang, y = 0 ist die Unterkante ueber der Bahnmitte."""
    w = Work(4248); R = w.r
    for z in (-4, 4):
        for a, b in (((-32, -.2, z), (0, .9, z)), ((0, .9, z), (32, -.2, z))): w.beam(a, b, 1.0, 1.7, 'blech3', .1); w.beam(V(a) + V((0, -.9, 0)), V(b) + V((0, -.9, 0)), 1.5, .2, 'druck', .03)
        for q in (-1, 1): w.beam((q * 31.6, -11.2, z), (q * 22.6, -1.1, z), .7, .9, 'blech2', .08); w.beam((q * 31.9, -5.5, z), (q * 27.4, -1.0, z), .34, .4, 'druck', .04); w.box(.9, 1.5, 1.5, q * 31.6, -11.4, z, 'druck', .08)
    for x in (-27, -18, -9, 0, 9, 18, 27): w.box(.5, .8, 16, x, 1.9 - abs(x) * .035, 0, 'druck' if x % 18 else 'blech3', .05)
    for x0, z0, z1 in ((-22.5, -8, -2), (-13.5, 1, 8), (4.5, -7, 1), (22.5, -3, 8), (13.5, 3.5, 8)): w.box(8.0, .16, z1 - z0, x0, 2.4 - abs(x0) * .035, (z0 + z1) / 2, 'blech3', .03)
    for x, r, m in ((-24, .55, 'blech2'), (-22.6, .3, 'druck'), (16, .42, 'blech3'), (17.2, .16, 'signal'), (5, .2, 'druck')): w.tube([(x, -.9 - r, -8), (x, -.9 - r, 8)], r, m, 9)
    for x in (-11, 12): w.rope((x, -.5, -6), (x + 3, -.5, 7), 1.5, .09, 'druck')  # (bleibt ueber der festen Decke)
    return w


def blockruecken():
    """Rueckseite eines Zellenblocks, zum Mond: Strebepfeiler, versenkte Felder, Gesimse, Fallrohre, wenige Fenster. +x zeigt nach aussen, 16 m lang, 64 m hoch, mit Fuss bis -18."""
    w = Work(4249); R = w.r; w.box(.8, 82, 16, -.5, 22.5, 0, 'druck', .08)
    for z in (-7.3, -2.45, 2.45, 7.3): w.loft([[V((a, y, z + b)) for a, b in ((-.4, -.75), (t, -.45), (t, .45), (-.4, .75))] for y, t in ((-18, 4.6), (1, 3.0), (20, 2.2), (21, 1.5), (41, 1.1), (42, .8), (62.6, .5))], 'blech3', 0, .1)
    for y, t in ((20.6, 2.0), (41.4, 1.5), (62.8, 1.0)): w.box(t, 1.2, 16, t * .5, y, 0, 'blech3', .1); w.box(.3, .4, 16, t + .1, y - .3, 0, 'druck', 0)
    for z in (-4.9, 0, 4.9):
        y = 2.5
        while y < 60:
            h = R.uniform(3.2, 7.0); k = R.random()
            if not any(abs(y + h / 2 - g) < h / 2 + .9 for g in (20.6, 41.4, 62.8)):
                w.box(.34, h - .5, 3.5, .1, y + h / 2, z, 'blech3' if k < .6 else 'druck' if k < .85 else 'blech2', .04)
                if k < .34: w.box(.24, .42, 2.0, .34, y + h * .7, z, 'zelllicht' if k < .05 else 'scheibe', 0)
                elif k > .8: [w.box(.3, .14, 2.7, .36, y + .9 + j * .55, z, 'druck', 0, rz=.5) for j in range(int((h - 1.6) / .55))]
            y += h
    for z, q, m in ((-6.1, .4, 'blech2'), (5.9, .3, 'druck'), (1.2, .2, 'signal')): w.tube([(1.6, -18, z), (1.3, 19, z), (.9, 22, z), (.7, 62, z)], q, m, 7)
    for z in (-3.4, 3.1): w.box(2.2, R.uniform(1.6, 3.4), 2.4, -1.6, 64.4, z, 'blech3', .08)
    return w


def fangnetz():
    """Decke einer Galerie ueber einer Nische: ein Fangnetz zwischen zwei Laengstraegern, es haengt durch. Ein Loch ist hineingerissen, Bleche liegen darin. Masse wie `galerierost`."""
    w = Work(4250); sack = lambda x, z: -2.6 * (1 - (x / 32) ** 2) * (1 - .25 * (z / 8) ** 2); loch = lambda x, z: (x + 11) ** 2 / 20 + (z - 2) ** 2 / 9 < 1
    for q in (-1, 1): w.box(.7, 1.3, 16, q * 31.3, .2, 0, 'blech3', .08); w.tube([(q * 30.4, -.5, -8), (q * 30.4, -.5, 8)], .22, 'druck', 7); [w.beam((q * 31.6, -11.2, z), (q * 27.0, -.4, z), .5, .6, 'blech3', .06) for z in (-8, 0)]
    for i in range(25):
        x = -30 + i * 2.5; P = [(x, sack(x, z), z) for z in (-8, -5, -2, 1, 4, 6, 8)]; teil = []
        for a in P + [None]:
            if a and not loch(a[0], a[2]): teil.append(a); continue
            if len(teil) > 1: w.tube(teil, .075, 'druck', 4)
            if teil and a: w.tube([teil[-1], (teil[-1][0] + .7, max(-2.8, teil[-1][1] - .4), teil[-1][2] + .5), (teil[-1][0] + 1.5, max(-2.8, teil[-1][1] - .8), teil[-1][2] + .7)], .06, 'druck', 4)  # (lose Enden rollen sich seitlich auf, sie haengen nicht unter die feste Decke)
            teil = []
    for j in range(7):
        z = -7.2 + j * 2.4; teil = []
        for a in [(x, sack(x, z), z) for x in range(-31, 32, 2)] + [None]:
            if a and not loch(a[0], a[2]): teil.append(a); continue
            if len(teil) > 1: w.tube(teil, .065, 'blech3', 4)
            teil = []
    for x, z, a, b in ((7, 1.5, .5, .3), (9.5, -2.0, -.3, .7), (15, 4, .2, 1.3), (-20, -3, .4, .2)): w.box(2.3, .14, 1.5, x, sack(x, z) + .25, z, 'blech2' if x > 0 else 'rost', .03, rx=a * .5, ry=b, rz=a * .6)
    return w


def galeriekopf():
    """Einfahrt einer Galerie: zwei schwere Torpfeiler, Sturz mit Winden, darunter ein hochgezogenes Fallgitter mit Spitzen. Halbe lichte Breite 32, x quer ueber die Bahn, y = 0 ist die Bahn."""
    w = Work(4251)
    for q in (-1, 1):
        w.loft([[V((q * a, y, b)) for a, b in ((31.7, -d), (x - 1.4, -d), (x, -d + 1.1), (x, d - 1.1), (x - 1.4, d), (31.7, d))] for y, x, d in ((-13, 45, 3.4), (-1, 43.5, 3.1), (14, 41, 2.8), (15, 40, 2.4), (30, 38, 2.2), (31, 39.2, 2.7), (35.5, 38.6, 2.5))], 'druck', 0, .2)
        for z in (-1, 1):
            for y, h, b in ((3.5, 6.4, 6.4), (10.6, 5.4, 5.6), (19.5, 6.6, 4.4), (26.6, 5.0, 4.0)): w.box(b, h, .5, q * (32.9 + b / 2), y, z * (2.95 - y * .022), 'blech3', .08); w.box(b * .5, .34, .3, q * (32.9 + b / 2), y + h * .3, z * (3.2 - y * .022), 'scheibe' if (y > 9) == (z > 0) else 'zelllicht', .03)
            w.tube([(q * 41.6, -4, z * 2.2), (q * 40.2, 14, z * 2.0), (q * 37.4, 16, z * 2.3), (q * 37.0, 30, z * 2.3)], .34, 'blech2', 8); w.box(.5, 1.5, .7, q * 32.4, 7.6, z * 2.9, 'alarm', .08); [w.box(.7, .55, .12, q * (32.3 + i * .05), 1.0 + i * 1.0, z * 3.2, 'signal', .02, rz=.5) for i in range(3)]
        w.box(.7, 35, 1.5, q * 31.6, 16.5, 0, 'blech3', .08); w.tube([(q * 34.6, 36, 1.2), (q * 34.6, 24.5, 3.4)], .09, 'blech3', 5); w.box(2.6, 4.2, 1.5, q * 34.6, 22.4, 3.5, 'rost', .12)
    w.box(66, 2.6, 4.2, 0, 33.6, 0, 'blech3', .2); w.box(66, .7, 5.0, 0, 35.3, 0, 'druck', .1); w.box(58, .2, .5, 0, 32.2, 1.7, 'suchlicht', .03)
    for i in range(-14, 15): x = i * 2.14; w.tube([(x, 32.6, 0), (x, 28.9, 0)], .27, 'druck', 8); put(w, w.lathe([(.27, 0), (.34, -.3), (.05, -1.5), (0, -1.5)], 'druck', 8), (x, 28.9, 0))
    for y in (29.6, 31.6): w.box(62.4, .5, .7, 0, y, 0, 'blech3', .06)
    for i in range(-5, 6): x = i * 5.8; w.beam((x - 2.9, 32.6, -2.1), (x, 35, -2.1), .34, .34, 'druck', .04); w.beam((x, 35, -2.1), (x + 2.9, 32.6, -2.1), .34, .34, 'druck', .04)
    quer_ = achse((0, 1, 0), (1, 0, 0), (0, 0, 1)); [put(w, w.lathe([(0, -2.2), (1.5, -2.2), (1.5, -1.9), (1.1, -1.8), (1.1, 1.8), (1.5, 1.9), (1.5, 2.2), (0, 2.2)], 'blech2', 20), (x, 37.1, 0), quer_) for x in (-21, 21)]; [w.tube([(x + o, 37.1, 1.1), (x + o, 32, .2)], .1, 'druck', 5) for x in (-21, 21) for o in (-1, 1)]; w.box(7, 2.6, 3.4, 0, 37, 0, 'blech3', .2); w.box(.2, .9, 2.2, 3.5, 37.2, 0, 'zelllicht', .03)
    return w


KIT = {f.__name__: f for f in (wabenturm, zellenriegel, wachnadel, schleusentor, dockarm, kuehlfaecher, foerderkran, erzlaster, containerstapel, bahnleuchte, weiser_oovo, druckspant, kraterwand, zackenberg, findling, splitterfels,
                               schaufelrad, wrackblock, rumpfspant, folienhaus, spiegelblume, krantor, lichtgalgen, strossenwand, grubenzahn, kluftblock, schlacke, kapselrest, lorenzug, notlampe, weiser_executioner, grubenstempel,
                               bruchkapsel, wachraupe, bohrkrone, algenwand, zellenwand, wachkanzel, hafentor, hafenfenster, algenorgel, werkwand, hallenbogen, hallenschott, oberlicht, haengekapsel, kranbahn, blockfront, blockfront2, blockturm, feldpylon, gefangenenbruecke, gitterjoch, isowand, galerierost, blockruecken, fangnetz, galeriekopf)}

if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; out = a[0]; only = [n for n in a[a.index('--only') + 1].split(',') if n] if '--only' in a else list(KIT); pics = a[a.index('--bild') + 1] if '--bild' in a else None; store = out + '.d'; os.makedirs(store, exist_ok=True)
    for name in only:
        t = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); w = KIT[name](); bpy.context.view_layer.update(); z, nv, nt = T.finish(name, w); open(f'{store}/{name}.bin', 'wb').write(z); print(f'{name:18} {nv:6} Ecken {nt:6} Dreiecke {len(z) // 1024:5} kB {time.time() - t:5.1f} s', flush=True)
        if pics: os.makedirs(pics, exist_ok=True); T.picture(f'{pics}/{name}.jpg')
    old = json.load(open(out))['parts'] if os.path.exists(out) else {}
    done = {n: base64.b64encode(open(f'{store}/{n}.bin', 'rb').read()).decode() if os.path.exists(f'{store}/{n}.bin') else old[n] for n in KIT if os.path.exists(f'{store}/{n}.bin') or n in old}
    json.dump({'mats': [[f'{c:06x}', r, k, ch] for _, c, r, k, ch in T.MATS], 'parts': done}, open(out, 'w'), separators=(',', ':')); print(f'{len(done)} von {len(KIT)} Stuecken, {os.path.getsize(out) // 1024} kB', flush=True)
