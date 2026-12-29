# Gassen, Bergungslager und die Bauten der Abkuerzungen in der Wueste (29.12.2026, Issue #33). Alles eigene Entwuerfe.
# Wird von tatooine.py geladen (`bind`), Aufruf und Format wie dort:
#   blender -b -P tools/blender/tatooine.py -- <ziel>.json --only gasse_hof,gasse_lauben --bild /ordner
# Ein Gassenmodul ist 24 m lang (z), die Strasse liegt bei x < 0, y = 0 ist die Hoehe ihres Randes. Mauern reichen 3,5 m unter den Boden.
import math, random
from mathutils import Matrix, Vector as V, noise

PI = math.pi


def bind(g):
    for k in ('Work', 'bmesh', 'bpy', 'MI', 'dome', 'ngon', 'bell'): globals()[k] = g[k]


# ---------------------------------------------------------------- Mauerwerk
def front(w, x, y, z): return w.at(x, y, z, 0, -PI / 2, 0)   # Wand zur Strasse: ihr x laeuft entlang der Strasse, ihr +z zeigt zur Strasse
def links(w, x, y, z): return w.at(x, y, z, 0, PI, 0)        # Wand, die nach -z schaut


def schnitte(a, b, fest, cell):
    k = sorted({round(c, 4) for c in [a, b] + [f for f in fest if a < f < b]}); out = []
    for p, q in zip(k, k[1:]): n = max(1, round((q - p) / cell)); out += [p + (q - p) * i / n for i in range(n)]
    return out + [k[-1]]


def mauer(w, L, H, t=.7, holes=(), mat='plaster', amp=.09, top=.16, cell=1.1, y0=-3.5, oben=None):
    """Wand von x 0 bis L, aussen bei z = 0, nach innen t dick. holes = (x, y, b, h). `oben(x)`: gebrochene Oberkante."""
    s = w.r.uniform(0, 90); xs = schnitte(0, L, [c for h in holes for c in (h[0], h[0] + h[2])], cell); ys = schnitte(y0, H, [0] + [c for h in holes for c in (h[1], h[1] + h[3])], cell); bm = bmesh.new(); vs = {}
    leer = lambda x, y: any(h[0] < x < h[0] + h[2] and h[1] < y < h[1] + h[3] for h in holes) or (oben is not None and y > oben(x))
    def v(i, j):
        if (i, j) not in vs:
            x, y = xs[i], ys[j]; d = amp * noise.noise(V((x * .31 + s, y * .27, s))) + amp * .45 * noise.noise(V((x * 1.1, y * 1.3 + s, s))); vs[i, j] = bm.verts.new((x, y + (top * noise.noise(V((x * .45 + s, 3.1, s))) if j == len(ys) - 1 else 0), d))
        return vs[i, j]
    for i in range(len(xs) - 1):
        for j in range(len(ys) - 1):
            if not leer((xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2): bm.faces.new((v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)))
    e = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:]); bmesh.ops.translate(bm, vec=(0, 0, -t), verts=[q for q in e['geom'] if isinstance(q, bmesh.types.BMVert)]); return w.add(bm, mat, .05, angle=.9)


def bogen(w, x, b, hs, t, mat, n=9):
    """macht aus der rechteckigen Oeffnung (x, b, Hoehe hs + b/2) einen Rundbogen"""
    c, r = x + b / 2, b / 2
    for s in (-1, 1): w.slab([(c + s * (r + .02), hs + r + .02), (c, hs + r + .02)] + [(c + s * r * math.sin(k / n * PI / 2), hs + r * math.cos(k / n * PI / 2)) for k in range(n + 1)], t, mat, .03, Matrix.Translation((0, 0, -t / 2)))


def sockel(w, L, y=-.5, frei=(), hoch=2):
    """grobe Quader am Fuss einer Wand"""
    for k in range(hoch):
        x = -.1 - k * .35
        while x < L:
            b = w.r.uniform(.8, 1.75); m = x + b / 2
            if not any(a - .1 < m < a + c + .1 for a, c in frei): w.box(b - .05, .58, .62 - .16 * k, m, y + .29 + k * .6, .08, 'stone', .09, rz=w.r.uniform(-.02, .02), ry=w.r.uniform(-.04, .04))
            x += b


def putz(w, x, y, b, h):
    """abgeplatzter Putz: der Verband darunter liegt frei"""
    for j in range(int(h / .27)):
        for i in range(int(b / .58)):
            px, py = i * .58 + (j % 2) * .29, j * .27
            if ((px - b / 2) / (b / 2)) ** 2 + ((py - h / 2) / (h / 2)) ** 2 + w.r.uniform(-.35, .3) < .72: w.box(.53, .225, .14, x + px, y + py, .06, w.r.choice(('stone', 'stone', 'clay')), .025)


def balken(w, x0, x1, y, n, mat='rust'):
    for k in range(n): x = x0 + (x1 - x0) * (k + .5) / n; w.box(.26, .3, w.r.uniform(.7, 1.15), x, y, .2, mat, .05); w.box(.32, .06, .1, x, y + .17, .5, 'iron', .02)


# ---------------------------------------------------------------- Oeffnungen (Wand-Koordinaten, +z nach aussen)
def fenster(w, x, y, b, h, art='laden', t=.7):
    R = w.r; m = x + b / 2; w.box(b + .4, .2, .62, m, y - .1, .08, 'stone', .05); w.box(b + .6, .28, .5, m, y + h + .13, .03, R.choice(('stone', 'iron')), .05)
    for s in (-1, 1): w.box(.16, h, .4, m + s * (b / 2 + .04), y + h / 2, -.06, 'clay', .04)
    w.box(b, h, .06, m, y + h / 2, -t + .1, 'warm' if art == 'licht' else 'soot', 0)
    if art == 'licht':
        for k in range(1, max(2, round(b / .7))): w.box(.07, h, .1, x + b * k / max(2, round(b / .7)), y + h / 2, -t + .2, 'dark', .02)
        w.box(b, .07, .1, m, y + h * .62, -t + .2, 'dark', .02)
    elif art == 'laden':
        f = R.choice(('teal', 'ochre', 'rust', 'hull2')); n = max(4, int(h / .2)); w.box(b, .09, .1, m, y + .05, -.2, f, .02); w.box(b, .09, .1, m, y + h - .05, -.2, f, .02)
        for k in range(n):
            if R.random() < .93: w.box(b - .06, .035, .2, m, y + h * (k + .5) / n, -.22, f, .01, rx=.62 + R.uniform(-.12, .12))
    elif art == 'gitter':
        for k in range(max(3, int(b / .24))): xx = x + b * (k + .5) / max(3, int(b / .24)); w.tube([(xx, y, -.16), (xx, y + h, -.16)], .032, 'iron', 6)
        for q in (.3, .72): w.box(b, .06, .09, m, y + h * q, -.16, 'iron', .015)
    else:  # Klappe, mit einer Stange aufgestellt
        a = R.uniform(.75, 1.2); w.at(m, y + h, .06, -a); w.box(b + .1, h, .06, 0, -h / 2, 0, 'rust', .02); [w.box(b, .09, .06, 0, -h * q, .05, 'iron', .015) for q in (.2, .8)]; w.pop()
        w.tube([(x + .15, y + .1, .1), (x + .15, y + h - math.cos(a) * h * .9, .06 + math.sin(a) * h * .9)], .03, 'steel', 5)


def raum(w, x, b, h, tief=3.2, waren=True):
    """was hinter einer offenen Tuer liegt: Boden, Rueckwand, Regal, Lampe"""
    R = w.r; m = x + b / 2; z = -.7 - tief / 2; w.box(b + 1.6, .16, tief, m, -.02, z, 'stone', .02); w.box(b + 1.6, h + .3, .2, m, h / 2, -.7 - tief, 'clay', .02); w.box(b + 1.6, .16, tief, m, h + .16, z, 'soot', .02)
    for s in (-1, 1): w.box(.2, h + .2, tief, m + s * (b / 2 + .8), h / 2, z, 'clay', .02)
    w.box(min(b, 1.8), .1, .16, m, h - .12, z - .3, 'warm', .02)
    if waren:
        for q in range(3): w.box(b + 1.1, .07, .6, m, .55 + q * .72, -.7 - tief + .45, 'rust', .02)
        for _ in range(int(5 + b * 3)): q = R.randrange(3); w.box(R.uniform(.2, .5), R.uniform(.2, .5), R.uniform(.25, .45), m + R.uniform(-.5, .5) * (b + .6), .8 + q * .72, -.7 - tief + .45, R.choice(('ochre', 'teal', 'red', 'steel', 'brass', 'cloth2')), .03)
        w.box(b * .7, .1, .9, m, .95, z + .1, 'steel', .03); [w.box(.1, .95, .1, m + s * b * .32, .47, z + .1, 'iron', .02) for s in (-1, 1)]; haufen(w, m, 0, z + .2, b * .25, .3, 2, .5, 1.0)


def tuer(w, x, b, h, art='schott', t=.7, tief=3.2):
    R = w.r; m = x + b / 2
    for s in (-1, 1): w.box(.24, h + .2, .5, m + s * (b / 2 + .08), h / 2, -.02, 'iron' if art == 'rolltor' else 'clay', .05)
    w.box(b + .7, .34, .56, m, h + .16, .02, 'iron', .06); w.box(b + .9, .2, 1.0, m, -.02, .4, 'stone', .06)
    if art == 'rolltor':
        auf = R.uniform(.25, .85); raum(w, x, b, h, tief); w.box(b + .5, .62, .62, m, h + .5, .2, 'hull2', .08); w.box(.5, .4, .4, m + b * .4, h + .5, .55, 'ochre', .06); f = R.choice(('steel', 'ochre', 'teal', 'rust')); k = 0
        while .17 * k < h * (1 - auf): w.box(b - .04, .155, .07, m, h - .08 - .17 * k, -.18, f, .03); k += 1
        w.box(b, .12, .14, m, h - .17 * k - .02, -.18, 'iron', .03)
    elif art == 'schott':
        w.box(b, h, .06, m, h / 2, -t + .06, 'soot', 0); e = R.uniform(.05, .3) * b; f = R.choice(('hull2', 'teal', 'rust', 'ochre')); w.box(b - .02, h - .06, .16, m + e, h / 2, -.16, f, .05); w.box(b + 1, .12, .14, m + e * .5, h + .02, .1, 'steel', .03)
        for q in (.22, .5, .78): w.box(b - .1, .1, .1, m + e, h * q, -.05, 'iron', .03)
        w.box(.1, .5, .12, m + e - b * .36, h * .45, -.02, 'brass', .03)
    else:  # Streifenvorhang
        raum(w, x, b, h, tief); n = max(4, int(b / .34)); f = R.choice(('cloth', 'cloth2', 'teal'))
        for k in range(n): xx = x + b * (k + .5) / n; q = R.uniform(-.14, .14); w.tube([(xx, h, -.1), (xx + q * .4, h * .55, -.06), (xx + q, .16, -.02 + q)], [.15, .15, .13], f, 5)
    w.box(.26, .42, .2, x - .42, 1.5, .1, 'dark', .04); w.box(.14, .14, .06, x - .42, 1.58, .22, R.choice(('cool', 'warm')), .01); w.lathe([(0, -.16), (.17, -.1), (.2, .05), (.08, .12), (0, .13)], 'warm', 10).matrix_world = w.m[-1] @ Matrix.Translation((m, h + .02, .52)); w.tube([(m, h + .14, .52), (m, h + .34, .45), (m, h + .34, .2)], .03, 'iron', 5)


# ---------------------------------------------------------------- Ausstattung
def tuch(w, pts, f, dick=.03):
    """Stoff aus einem Punktraster [[(x, y, z)]]"""
    bm = bmesh.new(); g = [[bm.verts.new(V(p)) for p in r] for r in pts]
    for a, b in zip(g, g[1:]):
        for k in range(len(a) - 1): bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
    e = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:]); bmesh.ops.translate(bm, vec=(0, dick, 0), verts=[q for q in e['geom'] if isinstance(q, bmesh.types.BMVert)]); return w.add(bm, f, 0)


def vordach(w, x, y, b, tief, fall, f=None, stangen=True):
    """Sonnentuch an der Wand, durchhaengend, vorn auf Stangen"""
    R = w.r; f = f or R.choice(('cloth', 'cloth2', 'teal', 'ochre')); s = R.uniform(0, 50); P = lambda u, v: (x + b * u, y - fall * v - .32 * math.sin(PI * u) * (.35 + .65 * math.sin(PI * min(1, v * .9))) + .07 * noise.noise(V((u * 5 + s, v * 4, s))) - (.26 if v > .999 else 0), .05 + tief * min(v, .97)); tuch(w, [[P(u / 10, v / 7) for u in range(11)] for v in range(8)], f)
    if stangen:
        for u in (0, .5, 1) if b > 5 else (0, 1): p = P(u, .93); w.tube([(p[0], -.6, p[2] + .1), (p[0], p[1] + .28, p[2])], .055, 'iron', 7); w.box(.4, .3, .4, p[0], 0, p[2] + .1, 'stone', .06); w.rope((p[0], p[1] + .2, p[2]), (p[0] + (u - .5) * 1.6, -.1, p[2] + 1.3), .05, .018, 'cloth2', 5)
    w.tube([(x - .1, y + .05, .08), (x + b + .1, y + .05, .08)], .05, 'iron', 6)


def fass(w, x, y, z, r=.42, h=1.1, f=None):
    f = f or w.r.choice(('ochre', 'teal', 'rust', 'steel', 'red')); o = w.m[-1] @ Matrix.Translation((x, y, z)); w.lathe([(0, 0), (r, 0), (r, h * .32), (r * 1.05, h * .34), (r, h * .36), (r, h * .65), (r * 1.05, h * .67), (r, h * .69), (r, h), (r * .9, h), (r * .9, h - .04), (0, h - .04)], f, 18, bevel=.015).matrix_world = o


def krug(w, x, y, z, k=1.0, f='clay'): w.lathe([(0, 0), (.24 * k, 0), (.44 * k, .3 * k), (.46 * k, .55 * k), (.3 * k, .86 * k), (.17 * k, .95 * k), (.22 * k, 1.06 * k), (.16 * k, 1.06 * k), (.12 * k, .9 * k), (0, .88 * k)], f, 18).matrix_world = w.m[-1] @ Matrix.Translation((x, y, z))


def kiste(w, x, y, z, b, h, d, f, ry=0.0):
    w.at(x, y, z, 0, ry); w.box(b, h, d, 0, h / 2, 0, f, .05); w.box(b + .05, .07, d + .05, 0, h * .84, 0, 'iron', .02); w.box(b + .05, .07, d + .05, 0, h * .14, 0, 'iron', .02)
    for s in (-1, 1): w.box(.08, h, .06, s * b * .4, h / 2, d / 2 + .01, 'iron', .02); w.box(.08, h, .06, s * b * .4, h / 2, -d / 2 - .01, 'iron', .02)
    w.pop()


def sack(w, x, y, z, k=1.0, f='cloth2'):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=.5 * k); s = w.r.uniform(0, 40)
    for v in bm.verts: v.co.y = max(-.26 * k, v.co.y * .62); v.co *= 1 + .16 * noise.noise(v.co * 2.6 + V((s, 0, 0)))
    w.add(bm, f, 0, local=Matrix.Translation((x, y + .26 * k, z)) @ Matrix.Rotation(w.r.uniform(0, 6), 4, 'Y'))


def haufen(w, x, y, z, b, t, n, k0=.6, k1=1.3):
    """Kisten, Faesser, Kruege, Saecke dicht beieinander"""
    R = w.r
    for _ in range(n):
        px, pz, q = x + R.uniform(-b, b), z + R.uniform(-t, t), R.random(); k = R.uniform(k0, k1)
        if q < .42: kiste(w, px, y, pz, k * R.uniform(.8, 1.3), k * .8, k, R.choice(('ochre', 'teal', 'hull2', 'rust', 'red')), R.uniform(-.5, .5)); (R.random() < .4) and kiste(w, px + .1, y + k * .8, pz, k * .7, k * .5, k * .6, R.choice(('ochre', 'steel', 'teal')), R.uniform(-.6, .6))
        elif q < .66: fass(w, px, y, pz, .38 * k, 1.0 * k)
        elif q < .84: krug(w, px, y, pz, k * .95, R.choice(('clay', 'stone')))
        else: sack(w, px, y, pz, k)


def leitung(w, pts, r=.09, mat='brass', schellen=True):
    w.tube(pts, r, mat, 9)
    if schellen:
        for a, b in zip(pts, pts[1:]): a, b = V(a), V(b); n = max(1, int((b - a).length / 2.2)); [w.box(r * 3, r * 3, r * 3, *a.lerp(b, (k + .5) / n), 'iron', .02) for k in range(n)]


def kabel(w, a, b, sag, n=3):
    for k in range(n): d = V((w.r.uniform(-.12, .12), w.r.uniform(-.1, .1), w.r.uniform(-.12, .12))); w.rope(V(a) + d, V(b) + d, sag * w.r.uniform(.8, 1.25), .028, 'rubber', 11)


def wehe(w, x0, x1, z0, z1, h, seed=0):
    """angewehter Sand: ein flacher Keil, der an x1 am hoechsten liegt"""
    n, m = max(4, int((z1 - z0) / 1.1)), 7; P = lambda i, j: (x0 + (x1 - x0) * j / m, -.35 + (h + .35) * (j / m) ** 1.7 * (.55 + .45 * noise.noise(V((i * .42 + seed, 1.3, seed)))) * math.sin(PI * (.06 + .88 * i / n)) ** .5, z0 + (z1 - z0) * i / n); bm = bmesh.new(); g = [[bm.verts.new(P(i, j)) for j in range(m + 1)] for i in range(n + 1)]
    for a, b in zip(g, g[1:]):
        for k in range(m): bm.faces.new((a[k], b[k], b[k + 1], a[k + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if sum((f.normal.y for f in bm.faces)) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    me = bpy.data.meshes.new('s')
    for f in bm.faces: f.material_index = MI['sand']; f.smooth = True
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('s', me); bpy.context.collection.objects.link(o); o.matrix_world = w.m[-1].copy(); w.objs.append(o)


def dachkram(w, x0, x1, z0, z1, y, arten):
    R = w.r
    for art in arten:
        x, z = R.uniform(x0, x1), R.uniform(z0, z1); w.at(x, y, z, 0, R.choice((0, PI / 2)) + R.uniform(-.12, .12))
        if art == 'tank':
            f = R.choice(('steel', 'rust', 'ochre')); w.at(0, 1.55, 0, 0, 0, PI / 2); w.lathe([(0, -1.35), (.5, -1.32), (.76, -1.1), (.78, -.5), (.82, -.48), (.82, -.4), (.78, -.38), (.78, .38), (.82, .4), (.82, .48), (.78, .5), (.76, 1.1), (.5, 1.32), (0, 1.35)], f, 22, bevel=.02); w.pop()
            for s in (-1, 1): [w.beam((s * .85, 0, q * .7), (s * .85, 1.2, q * .5), .1, .1, 'iron', .02) for q in (-1, 1)]; w.beam((s * .85, .5, -.62), (s * .85, .5, .62), .07, .07, 'iron', .01)
            leitung(w, [(1.2, 1.1, 0), (1.5, .9, 0), (1.5, .05, 0)], .07)
        elif art == 'haube': h = R.uniform(1, 1.9); w.lathe([(.3, 0), (.3, h), (.52, h + .1), (.5, h + .4), (.12, h + .62), (0, h + .64)], 'steel', 16, bevel=.02); w.box(.9, .2, .9, 0, .1, 0, 'stone', .04)
        elif art == 'luke': w.box(1.7, 1.9, 1.6, 0, .95, 0, 'clay', .1); w.box(.9, 1.5, .1, 0, .8, .82, 'rust', .03); w.box(2, .16, 2, 0, 1.96, 0, 'stone', .05)
        elif art == 'paneel':
            for s in (-1.25, 1.25): w.at(s, 1.0, 0, -.55); w.box(2.3, .07, 1.7, 0, 0, 0, 'dark', .02); [w.box(.03, .09, 1.66, q * .56, .01, 0, 'steel', .005) for q in (-1.5, -.5, .5, 1.5)]; w.box(2.36, .1, .06, 0, 0, .84, 'steel', .01); w.box(2.36, .1, .06, 0, 0, -.84, 'steel', .01); w.pop(); [w.beam((s + q, 0, -.6), (s + q, 1.4, -.62), .07, .07, 'iron', .01) for q in (-.9, .9)]
        elif art == 'mast':
            h = R.uniform(5.5, 8.5); w.tube([(0, 0, 0), (.05, h, 0)], [.09, .04], 'steel', 7); [w.beam((-.8 + q * .16, h * (.6 + q * .12), 0), (.8 - q * .16, h * (.6 + q * .12) + .05, 0), .05, .05, 'steel', .01) for q in range(3)]; w.at(.1, h * .5, .16, .5); w.lathe([(0, 0), (.5, .1), (.85, .34), (.8, .36), (.46, .15), (0, .06)], 'hull', 20); w.tube([(0, .05, 0), (0, .55, 0)], .03, 'iron', 5); w.pop()
            for a in range(3): w.rope((.03, h * .82, 0), (math.cos(a * 2.1) * 2.2, .05, math.sin(a * 2.1) * 2.2), .05, .014, 'steel', 4)
            w.lathe([(0, h), (.1, h + .1), (0, h + .24)], 'alarm', 8)
        else:  # Leine mit Tuechern
            for s in (-1, 1): w.tube([(s * 2.1, 0, 0), (s * 2.1, 2.1, 0)], .045, 'iron', 6)
            w.rope((-2.1, 2.05, 0), (2.1, 2.05, 0), .12, .014, 'cloth2', 8)
            for k in range(4): xx = -1.6 + k * 1.02; b, l = R.uniform(.5, .85), R.uniform(.7, 1.3); s = R.uniform(0, 30); tuch(w, [[(xx + b * u / 4, 1.94 - l * v / 5, .1 * v / 5 * math.sin(u * 1.3 + s)) for u in range(5)] for v in range(6)], R.choice(('cloth', 'cloth2', 'teal', 'ochre')), .012)
        w.pop()


def haus(w, x0, z0, bx, bz, H, mat, vorn=(), seite_a=(), seite_b=(), y=0.0, unten=-3.5, dach=(), brust=.85, rueck=True, schaden=()):
    """Ein Baukoerper: x0 zur Strasse, bx tief, bz lang. vorn/seiten = ('f', art, x, y, b, h) | ('t', art, x, b, h). Rueckgabe: Hoehe des Daches."""
    def wand(L, teile, base):
        holes = [(p[2], p[3], p[4], p[5]) if p[0] == 'f' else (p[2], 0 if y == 0 else .05, p[3], p[4]) for p in teile]; mauer(w, L, H, .7, holes, mat, y0=unten if y == 0 else -.1)
        for p in teile: fenster(w, *p[2:6], p[1]) if p[0] == 'f' else tuer(w, p[2], p[3], p[4], p[1])
        if base and y == 0: sockel(w, L, -.5, [(p[2] - .3, p[3] + .6) for p in teile if p[0] == 't'])
    front(w, x0, y, z0); wand(bz, vorn, True); [putz(w, *s) for s in schaden]; balken(w, .4, bz - .4, H - brust - .25, max(3, int(bz / 1.25))); w.pop()
    links(w, x0 + bx, y, z0); wand(bx, seite_a, False); w.pop(); w.at(x0, y, z0 + bz); wand(bx, seite_b, False); w.pop()
    if rueck: w.box(.5, H + 3.5, bz - .2, x0 + bx - .3, y + H / 2 - 1.75, z0 + bz / 2, mat, .05)
    r = y + H - brust; w.box(bx - .5, .4, bz - .5, x0 + bx / 2, r - .2, z0 + bz / 2, 'stone', .04)
    for a, b, c, d in ((x0 - .06, z0 - .06, .86, bz + .12), (x0, z0 - .06, bx, .82), (x0, z0 + bz - .76, bx, .82)): w.box(c, .2, d, a + c / 2, y + H + .06, b + d / 2, 'stone', .07)
    if dach: dachkram(w, x0 + 2, x0 + bx - 1.6, z0 + 1.6, z0 + bz - 1.6, r, dach)
    return r


def treppe(w, x, y, z, n, b, st=.28, au=.36, mat='stone'):
    """steigt in +x, b breit in z"""
    for k in range(n): w.box(au + .05, st * (k + 1) if k < 4 else 1.4, b, x + au * (k + .5), y + st * (k + 1) - (st * (k + 1) if k < 4 else 1.4) / 2, z, mat, .035)


def gelaender(w, a, b, h=1.0):
    a, b = V(a), V(b); n = max(2, int((b - a).length / 1.5)); up = V((0, h, 0)); w.tube([a + up, b + up], .035, 'iron', 6); w.tube([a + up * .55, b + up * .55], .022, 'iron', 5); [w.tube([a.lerp(b, k / n), a.lerp(b, k / n) + up], .03, 'iron', 6) for k in range(n + 1)]


# ================================================================ Gassenmodule (24 m)
def gasse_hof():
    """Werkhof: Wohnhaus, Hofmauer mit breitem Tor, dahinter eine offene Halle mit Portalkran."""
    w = Work(601); R = w.r
    haus(w, .3, 0, 9.5, 9.2, 8.4, 'plaster', [('t', 'schott', 1.1, 1.6, 2.6), ('f', 'laden', 4.1, 1.2, 1.3, 1.5), ('f', 'licht', 6.5, 1.3, 1.6, 1.2), ('f', 'laden', 1.3, 4.9, 1.1, 1.5), ('f', 'licht', 3.8, 5, 2.3, 1.25), ('f', 'klappe', 7.3, 4.9, 1, 1.3)], [('f', 'gitter', 3, 4.6, 1.2, 1.3)], [('f', 'laden', 5.4, 5, 1.2, 1.4), ('t', 'schott', 1.6, 1.4, 2.4)], dach=('tank', 'mast', 'haube', 'leine', 'paneel'), schaden=[(2.6, 3.0, 2.2, 1.5), (7.6, .9, 1.4, 1.9)])
    front(w, .3, 0, 0); vordach(w, 3.6, 3.35, 5.0, 2.4, .7); haufen(w, 5.8, 0, 1.2, 1.7, .6, 6); leitung(w, [(9.05, 7.4, .16), (9.05, 3, .16), (9.05, .3, .16)], .09); w.pop()
    front(w, .8, 0, 9.2); mauer(w, 14.8, 4.1, .8, [(3.6, 0, 6.2, 3.35)], 'clay', top=.4); sockel(w, 14.8, -.5, [(3.4, 6.6)]); w.box(7.4, .6, 1.1, 6.7, 3.7, -.35, 'iron', .08); putz(w, .4, 1.6, 2.3, 1.7); putz(w, 11.2, .7, 2.8, 2.4)
    for x in (3.2, 10.2): w.box(1, 5.2, 1.5, x, 1.9, -.2, 'plaster', .14, top=.88); w.box(1.2, .3, 1.7, x, 4.65, -.2, 'stone', .08); w.lathe([(0, 0), (.24, .06), (.28, .3), (.12, .46), (0, .48)], 'warm', 12).matrix_world = w.m[-1] @ Matrix.Translation((x, 4.8, .1))
    w.at(3.7, 0, .12, 0, .85); w.box(3, 3.1, .12, 1.5, 1.6, 0, 'rust', .04); [w.box(2.9, .12, .1, 1.5, q, .1, 'iron', .03) for q in (.4, 1.6, 2.8)]; w.beam((.1, .3, .1), (2.9, 2.9, .1), .12, .1, 'iron', .03); w.pop(); haufen(w, 12.6, 0, .9, 1.3, .4, 5); w.pop()
    front(w, 10.2, 0, 9.6); mauer(w, 14.2, 6.6, .6, [(1.2, 0, 5.4, 4.2), (8.2, 0, 4.4, 3.8)], 'plaster', top=.3); tuer(w, 1.2, 5.4, 4.2, 'rolltor', tief=4.4); tuer(w, 8.2, 4.4, 3.8, 'rolltor', tief=4.4); fenster(w, 7, 4.9, 1, 1, 'gitter'); balken(w, .5, 13.7, 5.9, 11); w.pop(); w.box(6, .35, 14.4, 13, 6.4, 16.8, 'stone', .06); dachkram(w, 11.5, 15, 11, 22, 6.55, ('haube', 'tank', 'haube', 'paneel'))
    for z in (12.4, 20.4): [w.beam((x, -1, z + e * .9), (x, 5.6, z), .24, .24, 'ochre', .04) for x in (3.4, 8.2) for e in (-1, 1)]; w.beam((3.2, 5.6, z), (8.4, 5.6, z), .3, .42, 'ochre', .05)
    w.beam((5.8, 5.9, 11.6), (5.8, 5.9, 21.2), .34, .5, 'ochre', .05); w.box(.9, .6, 1, 5.8, 5.45, 16, 'iron', .08); w.rope((5.8, 5.2, 16), (5.8, 3.2, 16), 0, .03, 'steel', 2)
    w.at(5.8, 1.9, 16, 0, .5, PI / 2); w.lathe([(0, -1.5), (.5, -1.5), (.62, -1.1), (.9, -.8), (.95, .3), (.7, .7), (.75, 1.4), (.5, 1.5), (0, 1.5)], None, 26, mats=['iron', 'steel', 'steel', 'hull2', 'brass', 'steel', 'iron', 'iron'], bevel=.03); [w.tube([(math.cos(a) * .8, -.7, math.sin(a) * .8), (math.cos(a) * 1.05, 0, math.sin(a) * 1.05), (math.cos(a) * .72, .8, math.sin(a) * .72)], .05, 'brass', 6) for a in (k * PI / 4 for k in range(8))]; w.pop()
    haufen(w, 4.2, 0, 22, .8, 1.2, 5); haufen(w, 8.6, 0, 11.2, .8, 1, 5); w.junk(3, 8, 12, 21, .02, 14, ('rust', 'steel', 'iron', 'hull2'), .8); kabel(w, (4, 7.4, 9), (11, 6.4, 17), 1.1, 3); kabel(w, (.8, 4.4, 12), (1, 7.6, 8), .5, 2)
    wehe(w, -2.6, .45, .3, 8.6, .55, 3); wehe(w, -2.2, .7, 18.6, 24, .7, 9); return w


def gasse_lauben():
    """Laubengang mit ungleichen Boegen, Laeden dahinter, darueber drei Haeuser um eine Terrasse und ein Windturm."""
    w = Work(607); R = w.r; B = [(1.3, 4.4), (7.0, 3.4), (11.7, 5.2), (18.2, 4.2)]; front(w, .4, 0, 0)
    mauer(w, 24, 5.6, 1.1, [(x, 0, b, 2.7 + b / 2) for x, b in B], 'clay', cell=.95); [bogen(w, x, b, 2.7, 1.1, 'clay') for x, b in B]; sockel(w, 24, -.5, [(x, b) for x, b in B]); balken(w, .4, 23.6, 5.2, 19)
    for x in (.55, 6.25, 11, 17.45, 23.1): w.box(1.25, 5.4, 1.5, x, 1.6, .3, 'plaster', .16, top=.72); w.box(1.05, .26, 1.1, x, 4.4, .25, 'stone', .07)
    for x, b in B: w.tube([(x + b / 2, 2.6 + b / 2, -.5), (x + b / 2, 2.2 + b / 2, -.5)], .02, 'iron', 5); w.lathe([(0, 0), (.2, .06), (.24, .3), (.14, .5), (0, .52)], 'warm', 10).matrix_world = w.m[-1] @ Matrix.Translation((x + b / 2, 1.75 + b / 2, -.5))
    putz(w, 5.4, 3.1, 1.8, 1.9); putz(w, 16.6, 1.2, 1.5, 2.6); w.pop()
    front(w, 4.6, 0, 0); mauer(w, 24, 5.6, .6, [(1.5, 0, 3.2, 2.9), (6.8, 0, 1.5, 2.6), (9.6, 1.1, 1.6, 1.4), (12.6, 0, 3.6, 3), (18, 0, 1.5, 2.6), (20.6, 1, 2.2, 1.5)], 'plaster'); tuer(w, 1.5, 3.2, 2.9, 'rolltor'); tuer(w, 6.8, 1.5, 2.6, 'schott'); fenster(w, 9.6, 1.1, 1.6, 1.4, 'licht'); tuer(w, 12.6, 3.6, 3, 'vorhang'); tuer(w, 18, 1.5, 2.6, 'schott'); fenster(w, 20.6, 1, 2.2, 1.5, 'licht')
    for x in (5.9, 10.4, 17.2, 21.8): haufen(w, x, 0, .8, .7, .4, 3)
    w.pop(); w.box(4.6, .2, 24, 2.4, -.08, 12, 'stone', .03); w.box(9.4, .5, 23.9, 4.9, 5.55, 12, 'stone', .06)
    haus(w, 1.4, .1, 7.6, 7.4, 4.6, 'plaster', [('f', 'laden', .9, 1.1, 1.2, 1.7), ('f', 'licht', 3, 1.2, 1.7, 1.3), ('f', 'laden', 5.6, 1.1, 1, 1.7)], (), [('f', 'gitter', 2.4, 1.2, 1, 1.2)], y=5.8, dach=('haube', 'leine', 'mast'), schaden=[(.4, 2.9, 1.8, .9)])
    haus(w, 3.0, 9.6, 6.4, 5.6, 7.2, 'clay', [('t', 'schott', .7, 1.3, 2.3), ('f', 'licht', 2.8, 1.2, 1.9, 1.2), ('f', 'laden', 1.1, 4.1, 1.1, 1.4), ('f', 'laden', 3.4, 4.1, 1.1, 1.4)], [('f', 'laden', 2, 3.8, 1, 1.3)], [('f', 'gitter', 2, 1.3, 1, 1.2)], y=5.8, dach=('tank', 'haube'))
    haus(w, 1.8, 17.4, 7.4, 6.4, 3.9, 'plaster', [('f', 'klappe', .8, 1.1, 1.2, 1.4), ('t', 'vorhang', 3.4, 1.7, 2.5)], [('f', 'laden', 3, 1.1, 1, 1.3)], (), y=5.8, dach=('paneel', 'luke'))
    front(w, 1.4, 5.8, 7.5); vordach(w, .1, 2.9, 2.0, 1.2, .3, stangen=False); w.pop(); gelaender(w, (.7, 5.8, 7.6), (.7, 5.8, 17.2)); front(w, 3, 5.8, 9.6); vordach(w, .2, 2.95, 5.2, 2.1, .5); w.pop(); haufen(w, 1.7, 5.8, 8.6, .5, .6, 3); haufen(w, 2, 5.8, 16.2, .6, .7, 3)
    w.at(8.6, 5.8, 16.6)  # Windturm
    w.box(2.3, 13, 2.3, 0, 6.5, 0, 'plaster', .14, top=.92); w.box(2.7, .4, 2.7, 0, 13, 0, 'stone', .09)
    for a in range(4):
        w.at(0, 0, 0, 0, a * PI / 2); [w.box(.26, 3.2, .3, x, 10.4, 1.1, 'soot', .02) for x in (-.6, -.2, .2, .6)]; w.box(1.9, .16, .34, 0, 8.7, 1.12, 'stone', .04); w.pop()
    w.pop(); kabel(w, (1.6, 9.8, 7), (3.2, 12, 10), .5, 3); kabel(w, (3, 12.4, 15), (2, 9, 18), .4, 3); leitung(w, [(.25, 5.3, .7), (.25, 5.3, 23.4)], .11, 'brass'); leitung(w, [(.2, 5.0, .7), (.2, 5.0, 23.4)], .07, 'rubber')
    front(w, .4, 0, 0); vordach(w, 11.6, 4.6, 5.4, 2.3, .9, 'cloth'); haufen(w, 13.6, 0, 1.3, 1.6, .5, 5); w.pop(); wehe(w, -2.4, .3, 16, 24, .6, 5); wehe(w, -1.8, .2, 5.4, 11.4, .4, 7); return w


def gasse_treppe():
    """Treppengasse: zwischen zwei Haeusern steigt eine Gasse zum Hang, oben verbindet sie ein Brueckenzimmer."""
    w = Work(613); R = w.r
    haus(w, .2, 0, 11, 8.6, 11.4, 'clay', [('t', 'rolltor', .9, 3.0, 3.0), ('f', 'gitter', 5.4, 1.3, 1.2, 1.3), ('f', 'laden', 1.2, 4.7, 1.2, 1.7), ('f', 'laden', 3.4, 4.7, 1.2, 1.7), ('f', 'licht', 5.9, 4.8, 1.6, 1.3), ('f', 'licht', 1.3, 8.2, 2.6, 1.2), ('f', 'klappe', 5.6, 8, 1.2, 1.5)], [('f', 'laden', 3, 5, 1.2, 1.4)], [('t', 'schott', 2.2, 1.3, 2.3), ('f', 'licht', 5.4, 5, 1.3, 1.2), ('f', 'laden', 2.4, 8, 1, 1.4)], dach=('tank', 'mast', 'leine', 'haube'), schaden=[(4.4, 3.3, 2, 1.2), (.3, 6.6, 1.8, 1.4)])
    haus(w, -.2, 14.8, 9.6, 9.2, 7.6, 'plaster', [('t', 'schott', 1, 1.5, 2.6), ('t', 'vorhang', 4.2, 2.6, 2.8), ('f', 'laden', 7.6, 1.2, 1, 1.5), ('f', 'licht', 1.4, 4.4, 1.8, 1.3), ('f', 'laden', 4.4, 4.3, 1.1, 1.6), ('f', 'laden', 6.6, 4.3, 1.1, 1.6)], [('t', 'schott', 5.2, 1.3, 2.3), ('f', 'licht', 2.6, 4.4, 1.1, 1.2)], (), dach=('paneel', 'luke', 'haube', 'leine'), schaden=[(2.7, .9, 1.3, 1.9)])
    treppe(w, 1.6, 0, 11.7, 20, 5.7); w.box(9, 5.6, 6.1, 13.2, 2.75, 11.7, 'stone', .06); mitte = 11.7
    front(w, 4.2, 6.0, 8.5); mauer(w, 6.4, 4.0, .5, [(1.2, 1, 1.5, 1.4), (3.7, 1, 1.5, 1.4)], 'plaster', y0=-.3); fenster(w, 1.2, 1, 1.5, 1.4, 'licht'); fenster(w, 3.7, 1, 1.5, 1.4, 'laden'); w.pop(); w.box(4.6, .55, 6.4, 6.4, 5.7, mitte, 'iron', .08); w.box(4.6, .4, 6.6, 6.4, 10.1, mitte, 'stone', .08); w.box(.5, 4, 6.4, 8.5, 8, mitte, 'plaster', .05)
    for z in (8.9, 14.5): w.slab([(-.1, -2.2), (1.6, 0), (-.1, 0)], .5, 'iron', .05, Matrix.Translation((4.3, 5.6, z)))
    for k, (x, y) in enumerate(((2.4, 6.6), (3.4, 9.0), (10.4, 8.2), (12, 9.6))):  # Tuecher quer ueber der Gasse
        s = R.uniform(0, 30); tuch(w, [[(x + 1.3 * (v / 4 - .5), y - 1.0 * math.sin(PI * u / 9) + .06 * math.sin(u + v + s), 8.8 + 5.8 * u / 9) for u in range(10)] for v in range(5)], ('cloth', 'cloth2', 'teal', 'ochre')[k], .02)
    for z in (8.95, 14.55): leitung(w, [(1.0, 3.4, z), (9.8, 3.4 + 2.4, z)], .08, 'brass'); [w.box(.2, .3, .2, x, 3 + x * .28, z + (.1 if z < 10 else -.1), 'warm', .03) for x in (2.6, 5.6, 8.6)]
    gelaender(w, (1.6, .4, 14.3), (8.8, 5.8, 14.3)); haufen(w, .4, 0, 9.4, .5, .4, 3); haufen(w, .5, 0, 13.9, .5, .4, 3); haufen(w, 10.4, 5.6, 9.6, .7, .7, 4); kabel(w, (.6, 9.4, 8), (.4, 6.4, 16), .9, 4)
    front(w, .2, 0, 0); vordach(w, .5, 3.9, 4, 2.2, .8); w.pop(); front(w, -.2, 0, 14.8); vordach(w, 3.8, 3.7, 4.8, 2.5, .8, 'ochre'); haufen(w, 7.6, 0, 1, .8, .5, 4); w.pop(); wehe(w, -2.4, .3, 4.4, 8.6, .55, 13); wehe(w, -1, 2, 9, 14.4, .45, 15); return w


def gasse_kontor():
    """Kontor der Frachtgilde: runder Eckturm mit Lichtband, langer Tresen, darueber ein Lamellengang."""
    w = Work(619); R = w.r; w.at(4.4, 0, 4.2); w.lathe([(4.3, -3.5), (4.25, .6), (4.0, .8), (3.9, 7.4), (4.3, 7.7), (4.3, 8.1), (3.85, 8.3), (3.8, 11.2), (4.5, 11.5), (4.5, 12), (3.9, 12.1), (3.9, 11.6), (0, 11.6)], None, 44, mats=['stone', 'stone', 'plaster', 'stone', 'stone', 'stone', 'plaster', 'stone', 'stone', 'stone', 'stone', 'stone'], bevel=.05)
    for k in range(15): a = PI * .55 + k / 14 * PI * 1.0; w.at(math.cos(a) * 3.9, 9.9, math.sin(a) * 3.9, 0, -a); w.box(.24, 1.6, .5, .02, 0, 0, 'warm' if k % 4 else 'soot', .02); w.box(.6, 2, .12, .16, 0, .34, 'iron', .03); w.pop()
    for k in range(9): a = PI * .62 + k / 8 * PI * .8; w.at(math.cos(a) * 4, 4.4, math.sin(a) * 4, 0, -a); w.box(.5, 1.9, .9, 0, 0, 0, 'clay', .08); w.box(.3, 1.3, .5, .16, 0, 0, 'warm' if k % 3 == 1 else 'soot', .02); w.pop()
    w.at(-4.0, 0, 0, 0, -PI / 2); tuer(w, -.8, 1.6, 2.7, 'schott'); w.pop(); w.lathe([(4.05, 6.1), (4.4, 6.2), (4.4, 6.5), (4.05, 6.6)], 'rust', 44, bevel=.03); dachkram(w, -1.5, 1.5, -1.5, 1.5, 11.6, ('mast', 'haube', 'tank')); w.pop()
    front(w, 1.0, 0, 8.0); mauer(w, 16, 5.0, .7, [(1.2, 1.05, 8.6, 1.9), (11.4, 0, 2.6, 2.9)], 'plaster'); sockel(w, 16, -.5, [(11.1, 3.2)]); w.box(9.2, .16, 1.5, 5.5, 1.02, .15, 'steel', .05); w.box(8.8, .9, .3, 5.5, .5, .06, 'teal', .06); w.box(9.4, .4, .7, 5.5, 3.15, .05, 'iron', .06); raum(w, 1.2, 8.6, 2.95, 3.4); tuer(w, 11.4, 2.6, 2.9, 'rolltor')
    for k in range(4): w.box(.14, 1.9, .5, 1.2 + 8.6 * (k + .5) / 4 + 1.07, 2, -.3, 'iron', .03)
    vordach(w, .8, 3.6, 9.4, 2.6, .85, 'cloth2'); haufen(w, 5.6, 1.1, .2, 3.8, .25, 9, .3, .55); haufen(w, 14.9, 0, .9, .5, .4, 3); putz(w, 10, 3.2, 2.4, 1.3); w.pop()
    w.box(9.4, .5, 16.4, 5.6, 5.2, 16, 'stone', .08); front(w, 2.0, 5.4, 8.2); mauer(w, 15.6, 4.2, .5, [(.8, .9, 14, 1.8)], 'clay', y0=-.1); w.box(14, 1.8, .06, 7.8, 1.8, -.5, 'warm', 0); [w.box(.09, 1.8, .14, .8 + 14 * k / 16, 1.8, -.42, 'dark', .02) for k in range(17)]
    for k in range(31): w.box(.1, 3.3, .75, .5 + k * .487, 1.65, .95, 'rust' if k % 7 == 3 else 'ochre', .02, ry=.5 + .1 * math.sin(k * .7))
    w.box(15.6, .16, 1.1, 7.8, 3.36, .7, 'iron', .04); w.box(15.6, .16, 1.1, 7.8, -.02, .7, 'iron', .04); w.pop(); w.box(7.6, .4, 15.8, 6, 9.5, 16, 'stone', .07)
    links(w, 9.8, 5.4, 8.2); mauer(w, 7.8, 4.2, .5, (), 'clay', y0=-.1); w.pop(); w.at(2, 5.4, 23.8); mauer(w, 7.8, 4.2, .5, [(2, 1, 1.4, 1.4)], 'clay', y0=-.1); fenster(w, 2, 1, 1.4, 1.4, 'laden'); w.pop(); w.at(1, 0, 24); mauer(w, 9, 5, .6, (), 'plaster'); w.pop(); dachkram(w, 4, 8.5, 9.5, 22, 9.7, ('paneel', 'paneel', 'tank', 'haube', 'mast'))
    leitung(w, [(.7, 4.9, 9), (.7, 4.9, 23.6)], .1); kabel(w, (1.2, 9.6, 6), (1.8, 9.2, 9), .3, 4); wehe(w, -2.2, .9, 17.4, 24, .6, 21); wehe(w, -2, .8, 0, 5, .5, 22); return w


def gasse_ruine():
    """Eingestuerztes Haus, notduerftig bewohnt: gebrochene Mauern, schraege Decke, Stuetzen, Geruest, eine Plane und Licht darunter."""
    w = Work(631); R = w.r; oben = lambda x: 9.2 - 1.5 * abs(x - 3) * .42 + 1.3 * math.sin(x * 1.9) if x < 10.5 else 5.4 - (x - 10.5) * .42 + .8 * math.sin(x * 2.3)
    teile = [(1.4, 0, 1.6, 2.6), (4.8, 1.2, 1.3, 1.5), (8, 1.1, 1.8, 1.7), (1.6, 4.8, 1.2, 1.6), (4.6, 4.8, 1.2, 1.6), (12.6, 0, 2.4, 2.8)]
    front(w, .4, 0, 0); mauer(w, 20, 9.6, .8, teile, 'clay', cell=.8, oben=oben, amp=.14); sockel(w, 20, -.5, [(1.1, 2.2), (12.2, 3.2)]); tuer(w, 1.4, 1.6, 2.6, 'schott'); fenster(w, 4.8, 1.2, 1.3, 1.5, 'gitter'); fenster(w, 1.6, 4.8, 1.2, 1.6, 'laden'); putz(w, 5.8, 2.9, 4, 2.6); putz(w, 10.4, .8, 2, 3.4); putz(w, 15, .4, 3, 2.6); w.pop()
    links(w, 10.4, 0, 0); mauer(w, 10, 8.4, .7, [(4, 4.6, 1.2, 1.5)], 'clay', oben=lambda x: 4.6 + x * .4 + .7 * math.sin(x * 2.2), cell=.8); w.pop(); w.box(.6, 9, 11, 10, 1, 5.6, 'clay', .08)
    w.box(9, .4, 7.6, 5.4, 4.2, 4, 'stone', .06); w.at(5.2, 3.2, 11.4, .5, .12, -.1); w.box(8.4, .4, 7.4, 0, 0, 0, 'stone', .06); [w.tube([(-3.6 + k * .9, .05, 3.6), (-3.6 + k * .9 + R.uniform(-.2, .2), R.uniform(-.3, .4), 4.5 + R.random())], .03, 'rust', 5) for k in range(9)]; w.pop()
    for k in range(5): z = 1.2 + k * 1.7; w.box(8.8, .3, .28, 5.2, 7.2 - k * .12, z, 'rust', .05, rz=R.uniform(-.05, .02)) if k < 3 else w.beam((1.2, 6.6, z), (8, 2.2 + k * .3, z + R.uniform(-.6, .6)), .28, .3, 'rust', .05)
    for _ in range(85):  # Schuttkegel
        a, d = R.uniform(-1.2, 1.2), R.random() ** .6; x, z = 3.2 + R.uniform(-3.4, 3.8), 15.6 + a * 4.4 * d; h = max(0, 2.2 * (1 - d) - abs(x - 4) * .22); k = R.uniform(.25, .95); w.box(k * 1.3, k * .7, k, x, h * R.random() + .1, z, R.choice(('clay', 'stone', 'plaster')), .06, rx=R.uniform(-.7, .7), ry=R.uniform(0, 3), rz=R.uniform(-.7, .7))
    wehe(w, -2.6, 5.4, 11, 21.4, 1.5, 31); [w.beam((-1.4, -.4, z), (.3, 4.6, z), .24, .24, 'rust', .04) for z in (4.2, 8.6, 11.2)]; w.box(.2, .3, 8, .3, 4.6, 7.8, 'rust', .04)
    for z in (17.2, 20, 22.8): [w.tube([(x, -.6, z), (x, 6.4, z)], .06, 'steel', 7) for x in (1.2, 4.0)]; [w.tube([(1.2, y, z), (4, y, z)], .045, 'steel', 6) for y in (2.1, 4.2, 6.2)]
    for y in (2.1, 4.2, 6.2): [w.tube([(x, y, 17), (x, y, 23)], .045, 'steel', 6) for x in (1.2, 4)]
    for y in (2.2, 4.3): [w.box(.62, .07, 5.8, 1.6 + k * .7, y, 20, 'rust' if k % 2 else 'ochre', .02, rx=R.uniform(-.01, .01)) for k in range(4)]
    w.tube([(1.2, 0, 17.2), (1.2, 6.2, 22.8)], .035, 'steel', 6); [w.tube([(4.35, .3 + k * .42, 18.2), (4.35, .3 + k * .42, 18.8)], .025, 'steel', 5) for k in range(10)]; [w.tube([(4.35, 0, z), (4.35, 4.8, z)], .035, 'steel', 6) for z in (18.2, 18.8)]
    s = 3.3; tuch(w, [[(.9 + 7.4 * v / 8, 5.9 - 1.6 * (v / 8) ** 1.3 - .7 * math.sin(PI * u / 10) + .1 * math.sin(u * 1.7 + v), 9.4 + 7.8 * u / 10) for u in range(11)] for v in range(9)], 'teal', .02); w.lathe([(0, 0), (.22, .06), (.26, .3), (0, .5)], 'warm', 12).matrix_world = Matrix.Translation((4.4, 3.4, 13)); kabel(w, (1.4, 6, 9), (4.4, 3.9, 13), .2, 2); haufen(w, 6.8, 0, 13, 1.2, 1.8, 8); haufen(w, .3, 0, 9.8, .5, .8, 4); front(w, 1, 0, 23.9); w.pop(); return w


def gasse_tanks():
    """Versorgungshof: Hochtanks, Rohrgalerie mit Laufsteg, Zapfstelle unter einem Fachwerkdach."""
    w = Work(641); R = w.r; front(w, 1.4, 0, 0); mauer(w, 24, 2.7, .6, [(8.4, 0, 7.4, 2.6)], 'plaster', top=.3); sockel(w, 24, -.5, [(8.2, 7.8)]); putz(w, 2.2, .6, 3, 1.7); putz(w, 18.4, .5, 2.6, 1.8); w.pop()
    for x, z, r, h, f in ((7.2, 3.6, 2.5, 8.6, 'ochre'), (7.6, 9.4, 1.9, 6.8, 'steel'), (7.4, 20.2, 2.7, 9.4, 'rust')):
        w.at(x, 0, z); w.lathe([(r + .5, -3), (r + .5, .5), (r + .1, .7), (r, .9)] + sum([[(r, .9 + (h - 1.7) * k / 5 + .1), (r + .07, .9 + (h - 1.7) * k / 5 + .16), (r + .07, .9 + (h - 1.7) * k / 5 + .3), (r, .9 + (h - 1.7) * k / 5 + .36)] for k in range(1, 5)], []) + [(r, h - .8), (r * .86, h - .2), (r * .5, h + .1), (.4, h + .2), (.4, h + .7), (0, h + .72)], f, 40, bevel=.025); [w.tube([(-r - .12, .8 + k * .4, -.28), (-r - .12, .8 + k * .4, .28)], .03, 'iron', 5) for k in range(int((h - 1.6) / .4))]; [w.tube([(-r - .12, .5, s * .28), (-r - .12, h - .6, s * .28), (-r + .5, h + .2, s * .28)], .035, 'iron', 6) for s in (-1, 1)]
        w.lathe([(r + .05, h * .55), (r + .12, h * .55 + .05), (r + .12, h * .55 + .5), (r + .05, h * .55 + .55)], 'red', 40); a = R.uniform(2.4, 3.6); leitung(w, [(math.cos(a) * (r + .25), h - .9, math.sin(a) * (r + .25)), (math.cos(a) * (r + .25), .6, math.sin(a) * (r + .25))], .12, 'steel'); w.pop()
    for k, (y, r, f) in enumerate(((3.6, .26, 'brass'), (3.6, .18, 'steel'), (4.3, .3, 'rust'), (4.3, .14, 'teal'))): leitung(w, [(3.2 + (k % 2) * .8, y, -.1), (3.2 + (k % 2) * .8, y, 24.1)], r, f, False); [w.lathe([(r + .1, -.1), (r + .16, 0), (r + .1, .1)], 'iron', 14).__setattr__('matrix_world', w.m[-1] @ Matrix.Translation((3.2 + (k % 2) * .8, y, 2 + 4 * q)) @ Matrix.Rotation(PI / 2, 4, 'X')) for q in range(6)]
    for z in (1, 7.4, 16.6, 23): [w.beam((x, -1, z), (x, 5.4, z), .22, .22, 'iron', .04) for x in (2.6, 4.6)]; [w.beam((2.4, y, z), (4.8, y, z), .2, .26, 'iron', .04) for y in (3.2, 3.95, 5.4)]
    w.box(1.7, .08, 24, 3.6, 5.56, 12, 'steel', .02); gelaender(w, (2.75, 5.6, .2), (2.75, 5.6, 23.8)); gelaender(w, (4.45, 5.6, .2), (4.45, 5.6, 23.8))
    for x, z in ((2.2, 5), (2.2, 19), (4.9, 12)): w.at(x, 3.8, z, 0, R.random()); w.tube([(math.cos(a) * .42, 0, math.sin(a) * .42) for a in (k / 14 * 2 * PI for k in range(15))], .045, 'red', 6, False); w.tube([(0, -.5, 0), (0, .08, 0)], .05, 'steel', 6); [w.beam((0, 0, 0), (math.cos(a) * .42, 0, math.sin(a) * .42), .04, .04, 'red', .01) for a in (0, 2.1, 4.2)]; w.pop()
    for z in (8.9, 15.3): [w.beam((x, -1, z), (x, 5, z), .26, .26, 'teal', .05) for x in (-.4, 2.4)]  # Zapfstelle
    for z in (8.9, 12.1, 15.3): w.beam((-1.6, 5.1, z), (3, 5.5, z), .16, .5, 'teal', .04); [w.beam((-1.4 + k * .9, 4.9 + k * .08, z), (-.95 + k * .9, 5.4 + k * .08, z), .07, .07, 'iron', .01) for k in range(5)]
    [w.box(.72, .06, 7.4, -1.4 + k * .74, 5.42 + k * .065, 12.1, 'rust' if k in (1, 4) else 'hull2', .015, rz=.088) for k in range(7)]
    for z in (10.4, 13.8): w.box(.7, 2.0, .9, .9, 1, z, 'ochre', .1); w.box(.1, .5, .6, .52, 1.5, z, 'cool', .02); w.box(.74, .16, .94, .9, .25, z, 'iron', .03); w.tube([(.9, 1.7, z + .5), (.4, 2.2, z + .75), (.2, 1.2, z + .85), (.5, .5, z + .7), (.7, 1.3, z + .6)], .06, 'rubber', 8)
    w.box(2.6, .1, 1.2, .8, 5, 12.1, 'warm', .02); haufen(w, .2, 0, 3.4, .7, 1.8, 7); haufen(w, .3, 0, 20.4, .7, 1.8, 8); [fass(w, 5.2 + (k % 3) * .95, 0, 14.6 + (k // 3) * .95, .44, 1.2) for k in range(6)]; haus(w, 9.4, 12.2, 4, 5, 4.4, 'clay', [('t', 'schott', .8, 1.3, 2.3), ('f', 'licht', 2.7, 1.2, 1.5, 1.2)], dach=('mast', 'haube')); kabel(w, (4, 5.9, 12), (9.6, 4.4, 13), .6, 3); wehe(w, -2.2, 1.3, .4, 7.8, .7, 41); wehe(w, -2.4, 1.3, 16.6, 23.8, .6, 43); return w


def gasse_ende():
    """Hier laeuft die Stadt aus: Pferchmauer, Zisternenkopf, Steinstapel, Schattensegel, zuletzt nur noch Mauerreste im Sand."""
    w = Work(647); R = w.r; front(w, 1.0, 0, 0); mauer(w, 21, 3.4, .7, [(4.6, 0, 1.8, 2.5)], 'clay', oben=lambda x: 3.3 - max(0, x - 7) * .19 + .55 * math.sin(x * 1.7) + .3 * math.sin(x * 4.1), cell=.7, amp=.14); sockel(w, 21, -.5, [(4.3, 2.4)]); putz(w, 1, .7, 2.8, 2); putz(w, 8.6, .3, 4, 1.8); w.pop()
    w.at(5.8, 0, 6.6); w.lathe([(2.7, -2.5), (2.7, .7), (2.3, 1.0), (2.1, 1.0), (2.1, .2), (0, .2)], None, 34, mats=['stone', 'stone', 'stone', 'stone', 'teal'], bevel=.06); [w.beam((s * 2.2, .4, 0), (s * .3, 4.6, 0), .24, .24, 'rust', .04) for s in (-1, 1)]; w.lathe([(.3, -.5), (.34, 0), (.3, .5)], 'steel', 14).matrix_world = w.m[-1] @ Matrix.Translation((0, 4.4, 0)) @ Matrix.Rotation(PI / 2, 4, 'X'); w.rope((0, 4.2, 0), (0, 1.3, 0), 0, .025, 'cloth2', 2); krug(w, 0, .8, 0, .7); w.pop()
    for _ in range(26): z = 14 + R.random() * 9; k = R.uniform(.3, 1.0); w.box(k * 1.5, k * .8, k, 1.2 + R.uniform(-1.6, 3.4), .15 + R.random() * .5 * (z < 18), z, R.choice(('stone', 'clay')), .08, rx=R.uniform(-.3, .3), ry=R.uniform(0, 3), rz=R.uniform(-.3, .3))
    for k in range(4): w.box(1.5, .7, 1, 7.4 + (k % 2) * .4, .35 + (k // 2) * .72, 14 + (k % 2) * 1.1, 'stone', .09, ry=R.uniform(-.2, .2))
    M = [(3.0, 5.4, 9.4), (9.4, 6.4, 10), (8.8, 4.8, 17), (2.6, 4.6, 16.4)]; tuch(w, [[tuple(V(M[0]).lerp(V(M[1]), u / 9).lerp(V(M[3]).lerp(V(M[2]), u / 9), v / 9) - V((0, 1.3 * math.sin(PI * u / 9) * math.sin(PI * v / 9), 0))) for u in range(10)] for v in range(10)], 'cloth2', .02); [w.tube([(x, -.8, z), (x, y + .3, z)], .08, 'rust', 8) for x, y, z in M]; [w.rope((x, y, z), (x + (x - 6) * .5, -.2, z + (z - 13) * .5), .05, .02, 'cloth2', 4) for x, y, z in M]
    haufen(w, 6, 0, 13, 1.8, 1.6, 9); w.box(1.1, .5, 3.4, .1, .2, 3, 'stone', .1); w.box(.8, .1, 3, .1, .47, 3, 'teal', .02); w.tube([(.3, 0, 12), (.35, 4.6, 12)], .09, 'iron', 8); w.tube([(.35, 4.6, 12), (-.2, 5, 12), (-.6, 4.8, 12)], .06, 'iron', 7); w.box(.5, .2, .36, -.7, 4.66, 12, 'warm', .04); wehe(w, -2.6, 1, 3, 13, .8, 51); wehe(w, -3, 3.4, 13, 24, 1.1, 53); return w


# ================================================================ Bergung am Wrack
def bergung():
    """Bergungslager: Geruestturm mit Winde, zerschnittene Platten, Gasflaschen, Zelt, Strahler. 16 x 12 m."""
    w = Work(653); R = w.r; X, Z = (0, 2.6, 5.2), (0, 2.6)
    for x in X:
        for z in Z: w.tube([(x, -1.5, z), (x, 13, z)], .075, 'steel', 8); w.box(.6, .16, .6, x, .02, z, 'iron', .03); [w.lathe([(.1, -.06), (.13, 0), (.1, .06)], 'iron', 10).__setattr__('matrix_world', Matrix.Translation((x, y, z))) for y in (2.4, 4.8, 7.2, 9.6, 12)]
    for y in (2.4, 4.8, 7.2, 9.6, 12): [w.tube([(X[0] - .2, y, z), (X[-1] + .2, y, z)], .05, 'steel', 7) for z in Z]; [w.tube([(x, y, -.2), (x, y, 2.8)], .05, 'steel', 7) for x in X]
    for y in (2.4, 7.2, 9.6): [w.box(5.4, .07, .5, 2.6, y + .1, .35 + k * .62, R.choice(('ochre', 'rust', 'rust')), .02, rz=R.uniform(-.008, .008)) for k in range(4)]; gelaender(w, (0, y + .1, -.05), (5.2, y + .1, -.05), 1.05)
    for a, b in (((0, 0, 0), (2.6, 4.8, 0)), ((5.2, 0, 0), (2.6, 4.8, 0)), ((0, 4.8, 2.6), (2.6, 9.6, 2.6)), ((5.2, 4.8, 2.6), (2.6, 9.6, 2.6)), ((0, 7.2, 0), (2.6, 12, 0))): w.tube([a, b], .04, 'steel', 6)
    for k, y in enumerate((0, 2.5, 4.8, 7.3)): x = .7 if k % 2 else 4.2; [w.tube([(x, y, z), (x + .3, y + 2.6, z)], .035, 'brass', 6) for z in (1.9, 2.35)]; [w.tube([(x + .3 * q / 6, y + 2.6 * q / 6, 1.9), (x + .3 * q / 6, y + 2.6 * q / 6, 2.35)], .025, 'brass', 5) for q in range(1, 7)]
    w.beam((2.6, 12.4, 1.3), (-4.4, 13, 1.3), .26, .4, 'ochre', .04); w.beam((2.6, 14.4, 1.3), (-3.6, 13, 1.3), .1, .1, 'steel'); w.beam((2.6, 12, 1.3), (2.6, 14.4, 1.3), .2, .2, 'ochre', .03); w.box(1.2, .9, 1, 4, 12.7, 1.3, 'hull2', .08); w.rope((-4, 12.7, 1.3), (-4, 5.8, 1.3), 0, .03, 'steel', 3); w.at(-4, 4.4, 1.3, .16, .5, .12); w.box(3.6, 2.6, .14, 0, 0, 0, 'hull', .04); [w.box(.16, 2.5, .24, x, 0, .14, 'iron', .03) for x in (-1.2, 0, 1.2)]; [w.rope((s * 1.4, 1.3, 0), (0, 2.8, 0), 0, .025, 'steel', 2) for s in (-1, 1)]; w.pop()
    for k in range(7): w.at(8.6 + R.uniform(-.2, .2), .2 + k * .24, 2.2, 0, R.uniform(-.1, .1), R.uniform(-.02, .02)); w.box(3.8, .13, 2.7, 0, 0, 0, R.choice(('hull', 'hull2', 'red', 'rust', 'teal')), .03); [w.box(.13, .12, 2.6, x, .1, 0, 'iron', .02) for x in (-1.3, 0, 1.3)]; w.pop()
    for k in range(6): x, z = 11.8 + (k % 3) * .5, .8 + (k // 3) * .52; w.lathe([(0, 0), (.2, 0), (.2, 1.35), (.12, 1.55), (.06, 1.6), (.06, 1.75), (.1, 1.78), (0, 1.82)], ('teal', 'red', 'ochre')[k % 3], 14, bevel=.01).matrix_world = Matrix.Translation((x, 0, z)) @ Matrix.Rotation(R.uniform(-.05, .05), 4, 'X')
    w.box(1.9, .08, .9, 12.4, .75, 1.05, 'iron', .02); w.at(9.4, 0, 6.6, 0, .3)  # Zelt
    tuch(w, [[(-2.6 + 5.2 * u / 8, 2.9 - 2.7 * abs(v / 8 - .5) * 2 - .25 * math.sin(PI * u / 8) + .05 * math.sin(u * 2 + v), -2.3 + 4.6 * v / 8) for u in range(9)] for v in range(9)], 'cloth2', .025); [w.tube([(s * 2.6, 0, 0), (s * 2.6, 3, 0)], .06, 'iron', 7) for s in (-1, 1)]; [w.rope((s * 2.6, 2.9, 0), (s * 4.4, 0, 0), .04, .02, 'cloth2', 4) for s in (-1, 1)]; w.box(.3, .2, .2, 0, 2.3, 0, 'warm', .03); haufen(w, 0, 0, 0, 1.6, 1.2, 7); w.pop()
    for x, z, a in ((-2.2, 5.4, .4), (13.4, 4.4, -.8)): w.at(x, 0, z, 0, a); [w.tube([(math.cos(q) * .9, 0, math.sin(q) * .9), (0, 2.2, 0)], .035, 'steel', 6) for q in (0, 2.1, 4.2)]; w.tube([(0, 2, 0), (0, 4.4, 0)], .05, 'steel', 7); w.box(1.5, .1, .1, 0, 4.4, 0, 'iron', .02); [(w.at(s * .5, 4.7, 0, .4), w.box(.62, .5, .3, 0, 0, 0, 'dark', .05), w.box(.5, .38, .05, 0, 0, -.17, 'warm', .01), w.pop()) for s in (-1, 1)]; w.pop()
    w.at(4.4, .9, 6.2, 0, .4, PI / 2); w.lathe([(.95, -.5), (.95, -.42), (.4, -.4), (.4, .4), (.95, .42), (.95, .5), (.2, .5), (.2, -.5), (.95, -.5)], 'rust', 26, bevel=.02); w.lathe([(.42, -.38), (.62, -.3), (.64, .3), (.42, .38)], 'rubber', 22); w.pop(); kabel(w, (4.6, .6, 5.8), (5.2, 2.4, 2.6), .6, 2); w.junk(-3, 7, 4, 7.4, 0, 12, ('rust', 'hull2', 'steel', 'iron', 'red'), 1.0); return w


def rumpfstueck():
    """Abgerissenes Stueck Aussenhaut, 26 x 13 m: gewoelbte Platten, dahinter Spanten, Stringer, Daemmung, Leitungen."""
    w = Work(659); R = w.r; N, M = 9, 5; r = 17; P = lambda u, v, d=0.0: (math.sin((v - .5) * .86) * (r + d), math.cos((v - .5) * .86) * (r + d) - r + 1.4, (u - .5) * 26); rag = [[R.uniform(-1.1, .8) if i in (0, N) or j in (0, M) else 0 for j in range(M + 1)] for i in range(N + 1)]
    for i in range(N):
        for j in range(M):
            if R.random() < .1 or ((i in (0, N - 1)) and R.random() < .35): continue
            c = [V(P(a / N, b / M)) + V((0, 0, rag[a][b])) for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]; m = sum(c, V()) / 4; c = [m + (q - m) * .975 for q in c]; n = V((m.x, m.y + r - 1.4, 0)).normalized(); d = n * R.choice((.1, .1, .16, .05)); bm = bmesh.new(); f = bm.faces.new([bm.verts.new(q + d) for q in c]); e = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=n * -.16, verts=[q for q in e['geom'] if isinstance(q, bmesh.types.BMVert)]); w.add(bm, R.choice(('hull', 'hull', 'hull', 'hull2', 'red', 'rust')), .04)
            (R.random() < .3) and w.box(R.uniform(.5, 1.3), .12, R.uniform(.5, 1.3), *(m + n * .22), R.choice(('hull2', 'iron', 'ochre')), .04, rz=-math.atan2(n.x, n.y))
    for i in range(N + 1):
        z = (i / N - .5) * 26 + rag[i][2] * .4; L = R.uniform(.72, 1.0); pts = [V(P(0, .5 + (k / 12 - .5) * L, -.55)) for k in range(13)]; [w.beam((a.x, a.y, z), (b.x, b.y, z), .2, .7, 'iron', .04) for a, b in zip(pts, pts[1:])]; [w.beam((a.x * .965, a.y - .42, z), (b.x * .965, b.y - .42, z), .5, .1, 'rust', .02) for a, b in zip(pts, pts[1:])]
    for j in range(7): v = .1 + j * .133; q = V(P(0, v, -.34)); w.beam((q.x, q.y, -13 + R.uniform(-1.6, 1.2)), (q.x, q.y, 13 + R.uniform(-1.2, 1.8)), .13, .3, R.choice(('iron', 'steel', 'rust')), .02)
    for v, f, k in ((.3, 'brass', .13), (.36, 'steel', .1), (.62, 'rubber', .16), (.68, 'brass', .08)): q = V(P(0, v, -1.05)); e = R.uniform(9, 14); w.tube([(q.x, q.y, -12), (q.x, q.y, e - 3), (q.x + .3, q.y - .4, e), (q.x + R.uniform(-1, 1), q.y - R.uniform(1.4, 2.6), e + 1.6)], k, f, 9)
    for _ in range(9): v, z = R.uniform(.15, .85), R.uniform(-11, 11); q = V(P(0, v, -.8)); tuch(w, [[(q.x + .9 * a / 3, q.y - 1.5 * b / 5 - .2 * math.sin(a + b), z + .25 * math.sin(b * 1.4 + a)) for a in range(4)] for b in range(6)], R.choice(('cloth2', 'ochre')), .05)
    for _ in range(12): v, z = R.uniform(.2, .8), R.choice((-1, 1)) * R.uniform(12.4, 14); q = V(P(0, v, -.4)); w.tube([(q.x, q.y, z), (q.x + R.uniform(-.6, .6), q.y - R.uniform(.3, 1.2), z * 1.08)], R.uniform(.03, .08), 'rubber', 6)
    return w


# ================================================================ Bauten der Gabelungen und Abkuerzungen
def derrick():
    """Steinbruch: Auslegerkran aus Fachwerk, am Haken ein gesaegter Block."""
    w = Work(661); R = w.r; H = 17
    for sx in (-1, 1):
        for sz in (-1, 1): w.beam((sx * 1.5, -2, sz * 1.5), (sx * .5, H, sz * .5), .26, .26, 'rust', .04)
    for k in range(9):
        a, b = 1.5 - k / 9, 1.5 - (k + 1) / 9; y, q = k * H / 9, (k + 1) * H / 9
        for s in (-1, 1): w.beam((-a, y, s * a), (b, q, s * b), .13, .13, 'iron', .02); w.beam((s * a, y, -a), (s * b, q, b), .13, .13, 'iron', .02); w.beam((-b, q, s * b), (b, q, s * b), .12, .12, 'iron', .02); w.beam((s * b, q, -b), (s * b, q, b), .12, .12, 'iron', .02)
    w.at(0, 4.4, 0, 0, 0, .56)
    for s in (-1, 1): w.beam((1, 0, s * .8), (19, 0, s * .3), .2, .2, 'ochre', .03); w.beam((1, 1.3, s * .5), (19, .5, s * .2), .16, .16, 'ochre', .03)
    for k in range(12): x, q = 1 + k * 1.5, 2.5 + k * 1.5; f = lambda t: .8 - .5 * (t - 1) / 18; [w.beam((x, 0, s * f(x)), (q, 1.3 - .8 * (q - 1) / 18, s * f(q) * .64), .09, .09, 'iron', .015) for s in (-1, 1)]; w.beam((x, 0, -f(x)), (q, 0, f(q)), .08, .08, 'iron', .015)
    w.pop(); tip = V((math.cos(.56) * 19, 4.4 + math.sin(.56) * 19, 0)); [w.rope((0, H, s * .4), tip + V((0, .4, s * .2)), .2, .04, 'steel', 6) for s in (-1, 1)]; [w.rope((0, H, 0), (math.cos(a) * 15, -.5, math.sin(a) * 15), .5, .035, 'steel', 7) for a in (2.3, 3.14, 4.0)]; [w.box(1.6, 1.3, 1.6, math.cos(a) * 15, -.1, math.sin(a) * 15, 'stone', .15, ry=a) for a in (2.3, 3.14, 4.0)]
    w.rope(tip, tip - V((0, 8.4, 0)), 0, .04, 'steel', 3); w.at(tip.x, tip.y - 10, 0, 0, .7, .04); w.box(3.4, 1.7, 2, 0, 0, 0, 'stone', .07); [w.tube([(s * 1.05, 1, 1.02), (s * 1.05, .86, 0), (s * 1.05, 1, -1.02)], .04, 'steel', 6) for s in (-1, 1)]; [w.rope((s * 1.05, .9, 0), (0, 1.8, 0), 0, .035, 'steel', 2) for s in (-1, 1)]; w.pop()
    w.box(3.4, 2.6, 2.6, -3.2, 1.3, 0, 'teal', .12); w.box(2.9, 1, .1, -3.2, 1.8, 1.32, 'warm', .02); w.box(3.8, .2, 3, -3.2, 2.7, 0, 'iron', .05); w.at(-1.2, 1.3, 2.6, PI / 2); w.lathe([(.9, -.8), (.9, -.7), (.5, -.68), (.5, .68), (.9, .7), (.9, .8), (0, .8)], 'rust', 24, bevel=.02); w.pop(); [w.box(1.5, .9, 1.1, -5.6 + (k % 2) * .3, .45 + (k // 2) * .92, -.6 + (k % 2) * 1.2, 'stone', .1) for k in range(6)]; return w


def quader():
    """Gesaegte Bloecke auf Schienen, mit Bohrrinnen und Keilen, daneben Abraum. 18 x 9 m."""
    w = Work(673); R = w.r
    for z in (-1.1, 1.1): w.box(18, .22, .16, 0, .12, z, 'steel', .02); w.box(18, .08, .34, 0, .02, z, 'iron', .02)
    for k in range(13): w.box(.34, .2, 3.4, -8.4 + k * 1.4, -.06, 0, 'rust', .04, ry=R.uniform(-.03, .03))
    def block(x, y, z, b, h, d, ry):
        w.at(x, y + h / 2, z, 0, ry); w.box(b, h, d, 0, 0, 0, R.choice(('stone', 'stone', 'clay')), .06); n = int(b / .34)
        for i in range(n): xx = -b / 2 + (i + .5) * b / n; [w.tube([(xx, -h * .5, s * (d / 2 + .005)), (xx, h * R.uniform(.1, .5), s * (d / 2 + .005))], .045, 'clay', 6) for s in (-1, 1)]
        w.pop()
    for x, y, b in ((-5.6, .3, 3.4), (-1.4, .3, 3.1), (3.0, .3, 3.6), (-3.6, 2.0, 3.0), (.9, 2.0, 2.8)): block(x, y, R.uniform(-.1, .1), b, 1.65, 2.3, R.uniform(-.05, .05))
    for x, z, b, ry in ((7.2, 3.4, 2.8, .5), (4.2, 4.6, 2.4, -.3), (-2, 4.4, 3.2, .16), (-6.4, 4.8, 2.6, -.6)): block(x, -.3, z, b, 1.5, 1.9, ry)
    block(1.2, 1.1, 4.6, 2.2, 1.3, 1.7, .5); [w.box(k * 1.4, k * .8, k, R.uniform(-8.6, 8.6), .1, R.choice((-1, 1)) * R.uniform(2.6, 6), 'stone', .08, rx=R.uniform(-.5, .5), ry=R.uniform(0, 3), rz=R.uniform(-.5, .5)) for k in (R.uniform(.2, .8) for _ in range(38))]
    w.at(8.2, 0, -.2); w.box(1.6, .9, 2.4, 0, .9, 0, 'ochre', .1); w.box(1.2, .5, 1.6, 0, 1.6, 0, 'hull2', .08); [(w.at(x, .42, z, 0, 0, PI / 2), w.lathe([(0, -.14), (.4, -.14), (.44, 0), (.4, .14), (0, .14)], 'iron', 18, bevel=.02), w.pop()) for x in (-.7, .7) for z in (-1.1, 1.1)]; w.tube([(.3, 1.8, .4), (.3, 2.8, .4)], .1, 'rust', 8); w.pop(); return w


def bottiche():
    """Faerberhof: gemauerte Becken mit Laugen in verschiedenen Farben, Stege, Ruehrstangen. 17 x 13 m."""
    w = Work(677); R = w.r; F = ['cloth', 'teal', 'ochre', 'red', 'soot', 'cloth2', 'teal']; k = 0
    for q, r in ((0, 0), (1, 0), (-1, 0), (0, 1), (1, 1), (-1, 1), (0, -1), (1, -1)):
        x, z = q * 4.9 + (r % 2) * 2.45 - 1.2, r * 4.3; rr = R.uniform(1.85, 2.2); s = R.uniform(0, 9); w.at(x, 0, z); w.lathe([(rr + .4, -2.5), (rr + .4, .8), (rr + .3, 1.02), (rr, 1.05), (rr - .05, .9), (rr - .06, .2)], 'clay' if k % 2 else 'stone', 34, mod=lambda a, i: 1 + .025 * math.sin(a * 5 + s) + .012 * math.sin(a * 13), bevel=.03); w.lathe([(rr - .03, .72), (rr * .5, .73), (0, .72)], F[k % 7], 30); w.lathe([(rr + .32, .98), (rr + .36, 1.02), (rr + .43, .5), (rr + .41, .46)], F[k % 7], 24, R.uniform(0, 3), R.uniform(3.4, 5)); w.pop(); k += 1
        if R.random() < .6: a = R.uniform(0, 6); w.tube([(x + math.cos(a) * .5, .5, z + math.sin(a) * .5), (x + math.cos(a) * 2.6, 2.5, z + math.sin(a) * 2.6)], .05, 'rust', 7)
    for z in (2.15, -2.15): [w.box(14.6, .08, .34, -.4, 1.12, z + s * .38, 'rust', .02, rz=R.uniform(-.004, .004)) for s in (-1, 0, 1)]
    for x in (-7.8, 6.6):
        [w.tube([(x, -1, z), (x, 5.4, z)], .09, 'rust', 8) for z in (-5, 0, 5)]; w.tube([(x, 5.2, -5.2), (x, 5.2, 5.2)], .07, 'rust', 7)
        for i in range(8): z = -4.6 + i * 1.18; l = R.uniform(2.6, 4.2); s = R.uniform(0, 9); tuch(w, [[(x + .16 * math.sin(b * .8 + s) * b / 9, 5.2 - l * b / 9, z + .95 * a / 4) for a in range(5)] for b in range(10)], F[(i + int(x)) % 6], .015)
    haufen(w, 5, 0, 6, 1.6, .7, 6); haufen(w, -6, 0, -6, 1.4, .6, 5); return w


def rohrwerk():
    """Rostklamm: gestrandete Drucktanks auf Boecken, Rohrbuendel, Leiter, Leckspuren. 20 x 9 m."""
    w = Work(683); R = w.r
    for x, z, y, L, r, f, t in ((-3.4, 0, 3.2, 12, 2.3, 'rust', .02), (6.2, 2.0, 1.9, 8, 1.7, 'hull2', .14)):
        w.at(x, y, z, 0, t * 3, PI / 2 + t); w.lathe([(0, -L / 2 - r * .5), (r * .6, -L / 2 - r * .34), (r * .94, -L / 2)] + sum([[(r, -L / 2 + L * k / 5 + .1), (r + .06, -L / 2 + L * k / 5 + .15), (r + .06, -L / 2 + L * k / 5 + .32), (r, -L / 2 + L * k / 5 + .37)] for k in range(5)], []) + [(r * .94, L / 2), (r * .6, L / 2 + r * .34), (0, L / 2 + r * .5)], f, 40, bevel=.02); w.lathe([(.55, 0), (.55, .5), (.75, .5), (.75, .66), (0, .7)], 'iron', 20, bevel=.02).matrix_world = w.m[-1] @ Matrix.Translation((0, L * .1, r)) @ Matrix.Rotation(PI / 2, 4, 'X'); w.pop()
    for x in (-7.4, -3.4, .6): w.slab([(-2.6, -2), (2.6, -2), (2.2, 1.6), (1.4, 2.0), (0, 1.0), (-1.4, 2.0), (-2.2, 1.6)], .7, 'iron', .07, Matrix.Translation((x, .2, 0)) @ Matrix.Rotation(PI / 2, 4, 'Y'))
    for k in range(5): z = -3.2 - k * .5; y = .5 + (k % 2) * .5; r = (.24, .16, .3, .12, .2)[k]; leitung(w, [(-10, y, z), (R.uniform(-2, 3), y, z), (R.uniform(4, 6), y + .2, z + .2), (9.6, y - R.uniform(0, .5), z + R.uniform(-.5, .8))], r, ('rust', 'brass', 'steel', 'teal', 'rust')[k], False); [w.lathe([(r + .05, -.12), (r + .14, -.1), (r + .14, .1), (r + .05, .12)], 'iron', 14, bevel=.01).__setattr__('matrix_world', Matrix.Translation((x, y, z)) @ Matrix.Rotation(PI / 2, 4, 'Z')) for x in (-8, -4.4, -.8)]
    for x in (-8.6, -4, .8): w.beam((x, -1, -2.8), (x, 1.5, -2.8), .16, .16, 'iron', .02); w.beam((x, -1, -5.6), (x, 1.5, -5.6), .16, .16, 'iron', .02); w.beam((x, .1, -2.7), (x, .1, -5.7), .18, .18, 'iron', .02)
    leitung(w, [(-6.4, 5.4, 0), (-6.4, 6.6, 0), (-6.4, 6.6, -3.2), (-6.4, 1, -3.2)], .2, 'brass'); leitung(w, [(-1, 5.5, 0), (-1, 6.2, 0), (4.6, 4.2, 1.6), (4.6, 3.5, 1.7)], .16, 'steel')
    [w.tube([(x, 0, 2.7), (x, 5.8, 2.2), (x, 6.2, 1.4)], .045, 'steel', 7) for x in (-3.9, -3.3)]; [w.tube([(-3.9, .4 + k * .42, 2.66 - k * .033), (-3.3, .4 + k * .42, 2.66 - k * .033)], .03, 'steel', 5) for k in range(13)]; w.box(5.4, .08, 1.2, -4, 5.7, 0, 'steel', .02); gelaender(w, (-6.6, 5.74, .6), (-1.4, 5.74, .6)); haufen(w, 3, 0, -1.6, 2, .8, 8); w.junk(-9, 9, 2.6, 4.6, 0, 16, ('rust', 'iron', 'steel', 'hull2'), 1.2); w.box(.5, .4, .4, -6.6, 6.2, .5, 'alarm', .05); return w


def sandzaun():
    """Duenenkehle: Sandfaenger aus schraegen Lamellen, halb verweht. 24 m."""
    w = Work(691); R = w.r
    for k in range(9): z = k * 3; a = R.uniform(.12, .3); w.beam((-.3, -1.6, z), (-.3 - math.sin(a) * 5, 4.4 + R.uniform(-.5, .5), z), .18, .24, 'rust', .03); w.beam((1.7, -.6, z), (-1.0, 2.6, z), .12, .12, 'iron', .02)
    for k in range(8):
        z = k * 3 + 1.5
        for j in range(9):
            if R.random() < .88: y = .3 + j * .46; w.box(.05, .3, 2.9, -.42 - y * .22, y, z, R.choice(('rust', 'hull2', 'ochre', 'teal')) if R.random() < .3 else 'rust', .012, rz=.5 + R.uniform(-.1, .1), rx=R.uniform(-.05, .05))
    [w.rope((-.5 - y * .22, y, 0), (-.5 - y * .22, y, 24), .05, .02, 'steel', 12) for y in (1, 2.6, 4)]; wehe(w, -7, -.2, 0, 24, 2.6, 61); w.at(0, 0, 24, 0, PI); wehe(w, -4.6, .4, 0, 24, 1.6, 67); w.pop(); [(w.tube([(-1.4, 4.2, z), (-1.4, 5.8, z)], .05, 'iron', 6), w.lathe([(0, 0), (.16, .05), (.18, .24), (0, .36)], 'warm', 10).__setattr__('matrix_world', Matrix.Translation((-1.4, 5.7, z)))) for z in (3, 12, 21)]; return w


def windsaeule():
    """Mast der Windsaeule, 15 m, mit Kragen, Abspannung und Speicherblock. Der Laeufer (`windlaeufer`) dreht sich darum."""
    w = Work(701); R = w.r; w.lathe([(1.7, -2), (1.7, .6), (1.4, .9), (.72, 1.2), (.6, 3.4), (.46, 3.6), (.42, 15.4), (.7, 15.6), (.7, 16), (.3, 16.3), (0, 16.4)], None, 26, mats=['stone', 'stone', 'iron', 'hull', 'iron', 'steel', 'iron', 'iron', 'iron', 'dark'], bevel=.03); [w.slab([(.6, .9), (1.65, .9), (.6, 3.2)], .16, 'iron', .03, Matrix.Rotation(k * PI / 3, 4, 'Y')) for k in range(6)]; w.lathe([(0, 16.3), (.16, 16.5), (0, 16.8)], 'alarm', 8)
    w.box(1.9, 1.5, 1.3, 2.7, .75, 0, 'teal', .1); w.box(1.5, .7, .06, 2.7, 1, .68, 'dark', .03); w.box(.3, .3, .06, 3.3, 1, .72, 'cool', .01); leitung(w, [(.5, 1.5, 0), (1.4, 1.5, 0), (1.9, 1, 0)], .1, 'brass'); [w.rope((math.cos(a) * .4, 15, math.sin(a) * .4), (math.cos(a) * 8, -.4, math.sin(a) * 8), .3, .03, 'steel', 7) for a in (.6, 2.7, 4.8)]; [w.box(1, .8, 1, math.cos(a) * 8, 0, math.sin(a) * 8, 'stone', .12) for a in (.6, 2.7, 4.8)]; return w


def windlaeufer():
    """drei verwundene Fluegel an Speichen, Drehachse y"""
    w = Work(709); n = 14
    for b in range(3):
        L = []
        for i in range(n + 1):
            t = i / n; a = b * 2 * PI / 3 + (t - .5) * 1.5; r = 2.9 + .5 * math.sin(PI * t); y = 4.6 + 9.6 * t; c, s = math.cos(a), math.sin(a); d = .62 * (.7 + .3 * math.sin(PI * t)); L.append([(c * r + s * u * d - c * v, y, s * r - c * u * d - s * v) for u, v in ((-1, 0), (-.3, .12), (.5, .1), (1, 0), (.5, -.08), (-.3, -.1))])
        w.loft(L, 'hull', 0, .015); [w.tube([(math.cos(b * 2 * PI / 3 + (t - .5) * 1.5) * .3, 4.6 + 9.6 * t, math.sin(b * 2 * PI / 3 + (t - .5) * 1.5) * .3), (math.cos(b * 2 * PI / 3 + (t - .5) * 1.5) * (2.9 + .5 * math.sin(PI * t)), 4.6 + 9.6 * t, math.sin(b * 2 * PI / 3 + (t - .5) * 1.5) * (2.9 + .5 * math.sin(PI * t)))], .09, 'rust', 8) for t in (.18, .82)]
    w.lathe([(.5, 6), (.58, 6.1), (.58, 6.7), (.5, 6.8)], 'iron', 20, bevel=.02); w.lathe([(.5, 12), (.58, 12.1), (.58, 12.7), (.5, 12.8)], 'iron', 20, bevel=.02); return w


def wehr():
    """Spuelrinne: altes Wehr quer zum Hang, drei Schuetze an Spindeln, Bedienungssteg, angeschwemmtes Treibgut. 20 m breit."""
    w = Work(719); R = w.r
    for k in range(4): x = -9.6 + k * 6.4; w.slab([(-2.4, -3), (3.4, -3), (2.6, 6), (1.4, 8.6), (-1.6, 8.6), (-2.2, 5)], 1.5, 'stone', .14, Matrix.Translation((x, 0, 0)) @ Matrix.Rotation(PI / 2, 4, 'Y')); w.box(1.8, .5, 3.6, x, 8.8, .1, 'iron', .08); [w.box(1.6, .1, .2, x, y, 2.6 - y * .05, 'rust', .02) for y in (1.4, 3, 4.6)]
    for k in range(3):
        x = -6.4 + k * 6.4; y = (.2, 3.0, 1.2)[k]; w.box(4.7, 4.6, .3, x, y + 2.3, .2, 'rust', .05); [w.box(4.6, .24, .34, x, y + q, .42, 'iron', .04) for q in (.4, 1.7, 3, 4.3)]; [w.box(.2, 4.5, .28, x + q, y + 2.3, .4, 'iron', .03) for q in (-1.5, 0, 1.5)]; w.box(4.9, .2, .4, x, y, .2, 'dark', .04)
        for s in (-1, 1): w.tube([(x + s * 1.2, y + 4.4, .2), (x + s * 1.2, 11, .2)], .1, 'steel', 9); w.box(.7, .7, .8, x + s * 1.2, 9.6, .2, 'ochre', .08)
        w.box(3.4, .24, .3, x, 9.7, .2, 'iron', .03); w.at(x, 9.7, .9, PI / 2); w.tube([(math.cos(a) * .55, 0, math.sin(a) * .55) for a in (q / 16 * 2 * PI for q in range(17))], .05, 'red', 6, False); [w.beam((0, 0, 0), (math.cos(a) * .55, 0, math.sin(a) * .55), .05, .05, 'red', .01) for a in (0, 1.57, 3.14, 4.71)]; w.pop()
    w.box(21, .1, 1.8, 0, 9.1, -.9, 'steel', .02); gelaender(w, (-10.4, 9.15, -1.7), (10.4, 9.15, -1.7)); [w.tube([(10.6, y, -1.2), (10.6, y, -.6)], .03, 'steel', 5) for y in (k * .42 for k in range(22))]; [w.tube([(10.6, -.5, z), (10.6, 9.9, z)], .04, 'steel', 6) for z in (-1.2, -.6)]
    for x in (-9.6, -3.2, 3.2, 9.6): w.box(.5, .24, .4, x, 7.4, 2.6, 'warm', .05)
    for _ in range(30): x, z = R.uniform(-9.5, 9.5), R.uniform(2.4, 6.4); l = R.uniform(.8, 4.2); w.at(x, .15 + R.random() * .7, z, R.uniform(-.3, .3), R.uniform(0, 3.1), R.uniform(-.25, .25)); (w.box(l, .14, l * .4, 0, 0, 0, R.choice(('rust', 'hull2', 'teal', 'hull')), .03) if R.random() < .5 else w.tube([(-l / 2, 0, 0), (l / 2, .1, 0)], R.uniform(.05, .16), R.choice(('rust', 'steel')), 7)); w.pop()
    w.at(0, 0, 0, 0, PI / 2); wehe(w, -8.4, -1.6, -10.4, 10.4, 1.5, 71); w.pop(); return w


KIT = {'gasse_hof': gasse_hof, 'gasse_lauben': gasse_lauben, 'gasse_treppe': gasse_treppe, 'gasse_kontor': gasse_kontor, 'gasse_ruine': gasse_ruine, 'gasse_tanks': gasse_tanks, 'gasse_ende': gasse_ende, 'bergung': bergung, 'rumpfstueck': rumpfstueck,
       'derrick': derrick, 'quader': quader, 'bottiche': bottiche, 'rohrwerk': rohrwerk, 'sandzaun': sandzaun, 'windsaeule': windsaeule, 'windlaeufer': windlaeufer, 'wehr': wehr}
