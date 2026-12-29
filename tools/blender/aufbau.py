# Aufbauten der Nebenwege in der Wueste (29.12.2026, Issue #33): jeder Arm ist ein eigener Ort. Alles eigene Entwuerfe.
# Wird von tatooine.py geladen (`bind`), Aufruf und Format wie dort:
#   blender -b -P tools/blender/tatooine.py -- <ziel>.json --only kiel_a,tank_a --bild /ordner
# Ein Modul ist 24 m lang (z 0 .. 24) und fuer 17 m halbe Breite gezeichnet, die Fahrbahn liegt bei y = 0. Im Spiel wird es wie ein Brueckenfeld
# an die Strasse gebogen (src/game/superworks.ts). Regel: Innerhalb der Fahrbahn (|x| < 17,4) haengt nichts tiefer als 16 m.
import math
from mathutils import Matrix, Vector as V, noise

PI = math.pi


def bind(g):
    for k in ('Work', 'bmesh', 'bpy', 'MI', 'gassen'): globals()[k] = g[k]


# ---------------------------------------------------------------- Bausteine
def feld(w, pts, t, mat, bevel=.03):
    """Blech zwischen drei oder vier Punkten."""
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new(V(p)) for p in pts]); bm.normal_update(); n = f.normal.copy(); e = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=n * t, verts=[q for q in e['geom'] if isinstance(q, bmesh.types.BMVert)]); return w.add(bm, mat, bevel)


def aussen(pts, d):
    """Linie in der xy-Ebene um d nach aussen (weg von der Fahrbahn) versetzt."""
    out = []
    for i, p in enumerate(pts):
        a, b = V(pts[max(0, i - 1)]), V(pts[min(len(pts) - 1, i + 1)]); t = (b - a).normalized(); n = V((t.y, -t.x)); out.append((p[0] + n.x * d, p[1] + n.y * d))
    return out


def spant(w, z, pts, s_=1, d=1.5, web='hull2', dick=.24, loch=.36):
    """Schiffsspant: Innen- und Aussengurt, dazwischen Stege mit Erleichterungsoeffnung. pts = innere Linie der rechten Seite."""
    q = aussen(pts, d); a = [(s_ * x, y, z) for x, y in pts]; b = [(s_ * x, y, z) for x, y in q]; w.tube(a, dick, 'iron', 9); w.tube(b, dick * 1.25, 'iron', 9)
    for i in range(len(a) - 1): w.web(a[i], b[i], b[i + 1], a[i + 1], .14, loch, web if i % 3 else 'rust'); w.beam(a[i], b[i], .2, .34, 'iron', .03)
    return q


def lampe(w, x, y, z, m='warm', b=.7): w.box(b + .2, .22, .5, x, y + .16, z, 'iron', .04); w.box(b, .1, .34, x, y, z, m, .01)


def rohr(w, pts, r, mat='brass', n=11, schellen=0):
    """Leitung mit Flanschen an den Enden und runden Boegen."""
    p = [V(q) for q in pts]; out = [p[0]]
    for a, b, c in zip(p, p[1:], p[2:]):
        k = min(r * 3, (b - a).length * .45, (c - b).length * .45); u, v = b + (a - b).normalized() * k, b + (c - b).normalized() * k; out += [u.lerp(b, t).lerp(b.lerp(v, t), t) for t in (0, .25, .5, .75, 1)]
    out.append(p[-1]); w.tube(out, r, mat, n)
    for a, b in ((p[0], p[1]), (p[-1], p[-2])): d = (b - a).normalized(); w.tube([a, a + d * .16], r * 1.45, 'steel', n); w.tube([a + d * .24, a + d * .38], r * 1.45, 'iron', n)
    for k in range(schellen): q = p[0].lerp(p[-1], (k + 1) / (schellen + 1)); w.box(r * 2.7, r * 2.7, .2, q.x, q.y, q.z, 'iron', .03)


def rad(w, x, y, z, r, ry=0.0, mat='red'):
    """Handrad eines Schiebers."""
    w.at(x, y, z, 0, ry, 0); w.tube([(r * math.cos(a), r * math.sin(a), 0) for a in (k / 16 * 2 * PI for k in range(17))], r * .12, mat, 7, False); [w.beam((0, 0, 0), (r * math.cos(a), r * math.sin(a), 0), r * .1, None, mat, .01) for a in (0, PI / 2, PI, PI * 1.5)]; w.tube([(0, 0, -r * .7), (0, 0, .1)], r * .14, 'steel', 7); w.pop()


def leiter(w, x, y0, y1, z, dx=0.0, breit=.5):
    for e in (-1, 1): w.tube([(x, y0, z + e * breit / 2), (x + dx, y1, z + e * breit / 2)], .045, 'steel', 6)
    n = int((y1 - y0) / .42); [w.tube([(x + dx * i / n, y0 + (y1 - y0) * i / n, z - breit / 2), (x + dx * i / n, y0 + (y1 - y0) * i / n, z + breit / 2)], .03, 'steel', 5) for i in range(1, n)]


def steg(w, x, y, z0, z1, b=1.5, s_=1):
    """Laufsteg mit Gelaender auf der Fahrbahnseite."""
    n = int((z1 - z0) / .5); [w.box(b, .05, .1, x, y, z0 + (i + .5) * (z1 - z0) / n, 'steel', 0) for i in range(n)]; [w.box(.12, .22, z1 - z0, x + e * b / 2, y - .06, (z0 + z1) / 2, 'iron', .03) for e in (-1, 1)]
    for h in (.55, 1.05): w.tube([(x - s_ * b / 2, y + h, z0), (x - s_ * b / 2, y + h, z1)], .04, 'steel', 6)
    k = max(2, round((z1 - z0) / 2.2)); [w.box(.09, 1.1, .09, x - s_ * b / 2, y + .55, z0 + (z1 - z0) * i / k, 'iron', .02) for i in range(k + 1)]


def gitter(w, a, b, breit, n, mat='iron', d=.16):
    """Fachwerkstuetze zwischen zwei Punkten: vier Gurte und Streben."""
    a, b = V(a), V(b); h = breit / 2; c = [(-h, -h), (h, -h), (h, h), (-h, h)]; at = lambda t, k: a.lerp(b, t) + (V((c[k][0], 0, c[k][1])) if abs((b - a).normalized().y) > .7 else V((0, c[k][0], c[k][1])))
    for k in range(4):
        w.beam(at(0, k), at(1, k), d * 1.5, None, mat, .03)
        for i in range(n): t, u = i / n, (i + 1) / n; w.beam(at(t, k), at(u, (k + 1) % 4), d * .7, None, mat, .01); w.beam(at(t, k), at(t, (k + 1) % 4), d * .7, None, mat, .01)


def bruchstein(w, b, h, l, x, y, z, mat='stone', ry=0.0, seite=1):
    """Rohblock aus dem Bruch: Stirnseiten gesaegt, Strassenseite mit halben Bohrloechern, der Rest gebrochen. y = Unterkante."""
    s = w.r.uniform(0, 90); nx, ny, nz = max(3, round(b / .45)), max(3, round(h / .42)), max(3, round(l / .3)); bm = bmesh.new(); vs = {}; loch = w.r.uniform(.5, .72)
    def v(i, j, k):
        if (i, j, k) not in vs:
            u, q, t = b * (i / nx - .5), h * j / ny, l * (k / nz - .5); p = V((u + s, q, t)); n1, n2 = noise.noise(p * .55), noise.noise(p * 1.9 + V((7, s, 3))); d = V((0, 0, 0)); vorn = i == (0 if seite > 0 else nx)
            if i in (0, nx): d.x = (1 if i else -1) * (.16 * n1 + .07 * n2 - (.085 if vorn and q > h * .28 and abs((t / loch) % 1 - .5) < .17 else 0))
            if j == ny: d.y = .17 * n1 + .08 * n2 - .1 * (i in (0, nx)) - .05 * (k in (0, nz))
            if k in (0, nz) and 0 < i < nx: d.z = (1 if k else -1) * .015 * math.sin(q * 21 + u * 1.5)
            vs[i, j, k] = bm.verts.new((u + d.x, q + d.y, t + d.z))
        return vs[i, j, k]
    for a, m in (((0, nx), 0), ((0, ny), 1), ((0, nz), 2)):
        for e in a:
            r1, r2 = ((range(ny), range(nz)), (range(nx), range(nz)), (range(nx), range(ny)))[m]
            for i in r1:
                for j in r2: g = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; bm.faces.new([v(*((e, c, d) if m == 0 else (c, e, d) if m == 1 else (c, d, e))) for c, d in g])
    return w.add(bm, mat, 0, local=Matrix.Translation((x, y, z)) @ Matrix.Rotation(ry, 4, 'Y'))


KIEL = [(19.6, -1.4), (21.1, 3.6), (22.3, 9), (22.2, 14.6), (20.4, 19.6), (16.6, 23.8), (11, 26.8), (4.8, 28.4)]


# ---------------------------------------------------------------- Boonta: Kielsteg, Tankweg, Plattenweg
def kiel(offen, seed):
    """Der Weg laeuft auf dem Kiel des Frachters durch sein Gerippe: Spanten, Laengstraeger, was von der Aussenhaut haengen blieb."""
    w = Work(seed); R = w.r; zz = (4.5, 16.5)
    for i, z in enumerate(zz):
        for s_ in (-1, 1):
            n = len(KIEL) if not offen else (6 if (i + (s_ > 0)) % 2 else 4); p = KIEL[:n]; q = spant(w, z, p, s_, 1.6, 'hull2' if s_ > 0 else 'hull')
            if n < len(KIEL):  # abgerissenes Ende: Gurte verbogen, Bleche haengen
                a, b = V((s_ * p[-1][0], p[-1][1], z)), V((s_ * q[-1][0], q[-1][1], z)); w.tube([a, a + V((-s_ * .9, 1.5, .5)), a + V((-s_ * .7, 2.7, 1.5))], .2, 'rust', 7); w.tube([b, b + V((-s_ * .2, 1.9, -.7)), b + V((-s_ * 1.2, 3.1, -1.6))], .26, 'rust', 7); feld(w, [a, b, b + V((-s_ * .3, 1.4, -.4)), a + V((-s_ * .6, 1.0, .4))], .1, 'rust')
            for k, y in enumerate((5.2, 12.4)): lampe(w, s_ * (20.7 if k == 0 else 21.6), y, z + .5, 'warm' if (i + k) % 2 == 0 else 'cool', .5)
        if not offen: w.tube([(-4.8, 28.4, z), (0, 28.9, z), (4.8, 28.4, z)], .24, 'iron', 9); w.tube([(-5.0, 30.0, z), (0, 30.6, z), (5.0, 30.0, z)], .3, 'iron', 9); [w.beam((x, 28.7, z), (x, 30.2, z), .22, .3, 'iron', .03) for x in (-3, 0, 3)]
    q = aussen(KIEL, 1.75); top = len(KIEL) if not offen else 4
    for s_ in (-1, 1):
        for k in range(top): w.box(.36, .62, 24, s_ * q[k][0], q[k][1], 12, 'iron', .05) if k else w.box(.5, .9, 24, s_ * q[k][0], q[k][1], 12, 'iron', .06)
        for k in range(top - 1):  # Aussenhaut: unten fast geschlossen, nach oben immer loechriger
            for z0, z1 in ((0, 4.3), (4.7, 10.4), (10.6, 16.3), (16.7, 24)):
                if R.random() > (.86, .7, .52, .4, .34, .3, .26)[k] * (.75 if offen else 1): continue
                a, b = V((s_ * (q[k][0] + .3), q[k][1])), V((s_ * (q[k + 1][0] + .3), q[k + 1][1])); lo, hi = R.uniform(0, .06), R.uniform(.72, .98); f = R.choice(('hull', 'hull', 'hull2', 'hull', 'rust', 'ochre')); j = lambda: R.uniform(-.25, .25) * (k > 1)
                P = lambda t, z: (a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, z); feld(w, [P(lo, z0 + .08), P(lo, z1 - .08), P(hi + j() * .4, z1 - .1 + j()), P(hi + j() * .4, z0 + .1 + j())], .13, f, .04); m = P((lo + hi) / 2, (z0 + z1) / 2)
                if R.random() < .5: w.box(.12, .1, z1 - z0 - .4, m[0] - s_ * .12, m[1], m[2], 'iron', .02)
        rohr(w, [(s_ * 20.0, 2.6, 0), (s_ * 20.0, 2.6, 24)], .26, 'brass', 10, 4); w.tube([(s_ * 20.5, 3.5, 0), (s_ * 20.5, 3.4, 8), (s_ * 20.5, 3.55, 16), (s_ * 20.5, 3.5, 24)], .12, 'rubber', 7, False)
    steg(w, 20.9, 8.6, 0, 24, 1.5, 1); leiter(w, 20.6, .2, 8.6, 8.2); [w.beam((22.0, 8.4, z), (20.4, 8.4, z), .18, .26, 'iron', .03) for z in (2, 8, 14, 20)]
    for _ in range(5 if offen else 7):  # Kabel und Ketten, alle ueber dem Freiraum
        s_, k = R.choice((-1, 1)), R.randrange(4, 7) if not offen else 3; x, y = q[k][0] - 1.9, q[k][1] - .5; z = R.uniform(1, 16); w.rope((s_ * x, y, z), (s_ * (x - R.uniform(0, 1.5)), y + .2, z + R.uniform(4, 7)), R.uniform(.7, 1.9), .06, 'rubber', 10)
    if not offen: w.rope((-10.5, 26.4, 4.5), (9, 27.2, 16.5), 2.6, .09, 'steel', 14); w.at(-1.5, 22.6, 10, .1, .5, .16); w.box(3.4, .16, 2.4, 0, 0, 0, 'hull', .04); w.box(.16, .3, 2.3, -1.2, .16, 0, 'iron', .03); w.pop(); [w.rope((-1.5 + e, 22.7, 10), (-1.0 + e * .7, 25.2, 10.2), .05, .05, 'steel', 5) for e in (-1.2, 1.2)]
    else: w.at(-23.6, 1.6, 12, 0, .2, -.5); w.box(.2, 6.2, 5.2, 0, 0, 0, 'hull', .05); [w.box(.3, .22, 5.2, .16, y, 0, 'iron', .03) for y in (-2, 0, 2)]; w.pop()
    w.junk(20.0, 21.2, 1, 23, -1.0, 12, ('iron', 'steel', 'hull2', 'ochre'), 1.1); return w


def buehne(w, s_, zs=(2, 8, 16, 22)):
    """Auskragung neben der Fahrbahn: Konsolen, Rost, Gelaender aussen."""
    for z in zs: w.beam((s_ * 17.0, -1.2, z), (s_ * 28.2, -1.2, z), .42, .56, 'iron', .05); w.beam((s_ * 17.4, -4.9, z), (s_ * 26.4, -1.5, z), .34, .34, 'steel', .04)
    for k in range(9): w.box(1.12, .1, 24, s_ * (18.9 + k * 1.16), -.84, 12, 'iron' if k % 3 else 'steel', .02)
    for h in (-.2, .4): w.tube([(s_ * 28.3, h, 0), (s_ * 28.3, h, 24)], .06, 'steel', 6)
    [w.box(.14, 1.5, .14, s_ * 28.3, -.3, 1 + k * 2.75, 'iron', .02) for k in range(9)]


def kessel(w, x, y, z, r, L, f, streif, liegend=True):
    """Druckbehaelter mit gewoelbten Boeden, Baendern, Mannloch und Leiter."""
    w.at(x, y, z, PI / 2 if liegend else 0, 0, 0); h = L / 2; w.lathe([(0, -h - r * .42), (r * .5, -h - r * .36), (r * .84, -h - r * .17), (r, -h + .1), (r, h - .1), (r * .84, h + r * .17), (r * .5, h + r * .36), (0, h + r * .42)], f, 40)
    for t in (-.92, -.34, .34, .92): w.lathe([(r + .01, t * h - .17), (r + .11, t * h - .13), (r + .11, t * h + .13), (r + .01, t * h + .17)], 'iron', 40)
    w.lathe([(r + .012, -.24 * h), (r + .03, -.23 * h), (r + .03, .02 * h), (r + .012, .03 * h)], streif, 40); w.lathe([(0, h + r * .56), (r * .2, h + r * .55), (r * .22, h + r * .3)], 'steel', 14); w.pop()


def tank(portal, seed):
    """Tanklager am Weg: links liegende Kessel, rechts Kugeln und Tuerme, jedes zweite Feld eine Rohrbruecke darueber."""
    w = Work(seed); R = w.r; F = (('hull', 'red'), ('ochre', 'iron'), ('teal', 'hull'), ('hull2', 'ochre'), ('rust', 'hull')); buehne(w, -1); buehne(w, 1)
    for i, z in enumerate((6.2, 17.8)):
        f, g = F[(i + seed) % 5]; kessel(w, -23.4, 3.1, z, 3.1, 8.4, f, g)
        for e in (-2.9, 2.9): w.box(5.2, 1.5, .5, -23.4, -.25, z + e, 'iron', .08, top=.72)
        leiter(w, -20.1, -.7, 5.6, z + 1.6, -1.1); rohr(w, [(-23.4, 6.1, z), (-23.4, 7.3, z), (-19.8, 7.3, z), (-19.8, -.4, z)], .2, 'brass'); rad(w, -19.8, 3.0, z + .4, .42)
    w.lathe([(0, 9.7), (1.5, 9.35), (2.8, 8.4), (3.75, 6.8), (4.05, 5), (3.75, 3.2), (2.8, 1.6), (1.5, .65), (0, .3)], F[(seed + 3) % 5][0], 44, mats=None).matrix_world = Matrix.Translation((23.6, -.2, 7.4))  # Kugelbehaelter
    for k in range(8): a = k / 8 * 2 * PI + .2; w.tube([(23.6 + 3.95 * math.cos(a), 4.9, 7.4 + 3.95 * math.sin(a)), (23.6 + 4.15 * math.cos(a), -.8, 7.4 + 4.15 * math.sin(a))], .19, 'iron', 8)
    w.lathe([(4.07, 4.6), (4.35, 4.66), (4.35, 5.0), (4.07, 5.06)], 'iron', 44).matrix_world = Matrix.Translation((23.6, -.2, 7.4))
    for k, (x, z, h, r) in enumerate(((21.4, 16, 9.4, 1.35), (24.8, 15.4, 12.6, 1.6), (22.6, 20.4, 7.2, 1.7))): kessel(w, x, h / 2 - .2, z, r, h - 1.2, F[(k + seed + 1) % 5][0], F[(k + seed + 2) % 5][1], False); w.lathe([(r * 1.25, -.8), (r * 1.25, -.5), (r * .9, -.4)], 'iron', 20).matrix_world = Matrix.Translation((x, 0, z))
    for k, (y, r, m) in enumerate(((.05, .34, 'brass'), (.75, .22, 'steel'), (.05, .22, 'teal'))): rohr(w, [(19.0 + k * .72, y, 0), (19.0 + k * .72, y, 24)], r, m, 10, 5)
    for x, z in ((-19.0, 12), (19.4, 12.2)): w.box(1.2, 2.2, 1.0, x, .3, z, 'hull2', .07); w.box(.08, .5, .6, x - .64 * (1 if x > 0 else -1), .8, z, 'cool', .01)
    if portal:
        for s_ in (-1, 1): gitter(w, (s_ * 19.6, -1.2, 12), (s_ * 19.6, 20.4, 12), 1.7, 9); w.beam((s_ * 19.6, 15.5, 12), (s_ * 14.5, 19.8, 12), .3, .3, 'iron', .04)
        gitter(w, (-20.4, 20.9, 12), (20.4, 20.9, 12), 1.9, 18)
        for k, (dz, r, m) in enumerate(((-.7, .62, 'brass'), (.75, .8, 'hull'), (0, .3, 'red'))): y = 22.6 + (1.1 if k == 2 else 0); rohr(w, [(-24.4 - dz, 6.2, 12 + dz * 1.4), (-24.4 - dz, y, 12 + dz * 1.4), (24.8, y, 12 + dz * 1.4), (24.8, 12.4, 12 + dz * 1.4)], r, m, 14); [w.tube([(x, y, 12 + dz * 1.4), (x + .3, y, 12 + dz * 1.4)], r * 1.4, 'iron', 14) for x in (-14, -5, 5, 14)]
        rad(w, -9, 23.9, 12.6, .8); rad(w, 10, 24.1, 13.4, .7); steg(w, 0, 23.2, 13.6, 13.7, 4); [lampe(w, x, 19.6, 12, 'warm', 1.1) for x in (-12, -4, 4, 12)]; w.box(5.4, 1.5, .2, 0, 20.9, 10.9, 'ochre', .04); [w.at(-2 + k * 1.0, 20.9, 10.78, 0, 0, .5) and w.box(.3, 1.5, .05, 0, 0, 0, 'soot', 0) and w.pop() for k in range(5)]
    return w


def platten(kran, seed):
    """Plattenhof: Blechstapel und Regale zu beiden Seiten, darueber faehrt die Laufkatze mit einer Tafel am Haken."""
    w = Work(seed); R = w.r; buehne(w, -1); buehne(w, 1)
    for s_ in (-1, 1):
        for z in (1.2, 13.2):
            w.box(.95, 21.6, .8, s_ * 20.1, 9.6, z, 'iron', .07); [w.box(1.25, .22, 1.1, s_ * 20.1, y, z, 'steel', .04) for y in (-.7, 6, 13, 20)]; w.beam((s_ * 20.1, 12.5, z), (s_ * 20.1, 20, z + 5.4), .3, .3, 'iron', .04); w.beam((s_ * 20.1, 12.5, z), (s_ * 20.1, 20, z - 5.4), .3, .3, 'iron', .04) if z > 6 else None; w.beam((s_ * 20.6, 11, z), (s_ * 26.6, -.8, z), .3, .3, 'steel', .04)
        w.box(.9, 1.15, 24, s_ * 20.1, 20.9, 12, 'ochre', .06); w.box(1.2, .18, 24, s_ * 20.1, 21.5, 12, 'iron', .04); w.box(.2, .26, 24, s_ * 20.1, 21.7, 12, 'steel', .03)
        z = .9  # Regale: Tafeln stehen schraeg an Boecken, keine zwei gleich
        while z < 22:
            n = R.randrange(4, 8); L = min(R.uniform(3.6, 5.8), 23.6 - z); [w.beam((s_ * (22.4 + e * 2.4), -.8, z + L * u), (s_ * (22.7 + e * 1.1), 6.4, z + L * u), .24, .24, 'rust', .03) for e in (0, 1) for u in (.12, .88)]
            for k in range(n): h = R.uniform(4.4, 7.6); a = .13 + .012 * k; w.at(s_ * (22.6 + k * .42), -.75, z + L / 2 + R.uniform(-.3, .3), 0, 0, -s_ * a); w.box(.17, h, L - R.uniform(0, 1.3), 0, h / 2, 0, R.choice(('hull', 'rust', 'hull2', 'red', 'iron', 'teal', 'rust')), .03); w.pop()
            if R.random() < .6: w.at(s_ * 19.0, -.7, z + L * .5, 0, R.uniform(-.2, .2), 0); [w.box(1.5, .14, L * .6, R.uniform(-.1, .1), .1 + k * .17, R.uniform(-.15, .15), R.choice(('hull', 'iron', 'rust')), .02, ry=R.uniform(-.05, .05)) for k in range(R.randrange(3, 9))]; w.pop()
            z += L + .5
        lampe(w, s_ * 19.3, 8.6, 1.2, 'warm'); lampe(w, s_ * 19.3, 8.6, 13.2, 'cool')
    if kran:
        for dz in (-1.2, 1.2): w.box(41.4, 1.5, .55, 0, 22.8, 8 + dz, 'red', .06); w.box(41.4, .16, .9, 0, 23.6, 8 + dz, 'iron', .03); [w.box(.16, 1.4, .7, -19 + k * 3.8, 22.8, 8 + dz, 'iron', .02) for k in range(11)]
        for s_ in (-1, 1): w.box(1.3, 1.2, 4.4, s_ * 20.1, 22.4, 8, 'iron', .08); [w.lathe([(0, -.2), (.5, -.2), (.5, .2), (0, .2)], 'steel', 16).__setattr__('matrix_world', Matrix.Translation((s_ * 20.1, 21.95, 8 + e)) @ Matrix.Rotation(PI / 2, 4, 'Z')) for e in (-1.6, 1.6)]
        w.box(3.2, 1.5, 3.0, -4.4, 24.2, 8, 'hull2', .1); w.lathe([(0, -1.2), (.75, -1.2), (.75, 1.2), (0, 1.2)], 'steel', 22).matrix_world = Matrix.Translation((-4.4, 24.6, 8)) @ Matrix.Rotation(PI / 2, 4, 'X'); w.junk(-5.6, -3.2, 7, 9, 24.9, 6, ('iron', 'steel', 'ochre'), .8)
        w.at(-4.4, 17.6, 8, .02, .22, .03); w.box(8.2, .16, 5.0, 0, 0, 0, 'hull', .03); w.box(7.6, .14, 4.6, .2, -.18, .1, 'rust', .03); w.box(.4, .4, 5.4, -2.6, .3, 0, 'ochre', .05); w.box(.4, .4, 5.4, 2.6, .3, 0, 'ochre', .05); w.pop()
        for x in (-2.6, 2.6): [w.tube([(-4.4 + x * .97, 18.0, 8 + e), (-4.4 + x * .3, 21.7, 8 + e * .3)], .06, 'steel', 6) for e in (-2.2, 2.2)]
        w.box(1.6, .5, .8, -4.4, 21.8, 8, 'red', .06); w.box(2.8, 2.3, 2.4, 12.6, 21.2, 8, 'hull', .12); w.box(2.9, 1.0, 1.9, 12.6, 21.5, 8, 'warm', .04); w.box(3.0, .16, 2.6, 12.6, 22.5, 8, 'iron', .04)
    return w


# ---------------------------------------------------------------- Arena: Aquaedukt, Steinbruch, Gerberschlucht
def aquaedukt(bogen, seed):
    """Ueber der Strasse laeuft das Wasser weiter: links eine Arkade mit Rinne, rechts Schoepfbecken, jedes zweite Feld ein Querbogen."""
    w = Work(seed); R = w.r
    for z in (0, 8, 16): z += 4; w.box(2.1, 1.2, 2.1, -21.3, -.8, z, 'stone', .16); w.lathe([(.98, 0), (.86, .5), (.8, 4), (.76, 7.4), (1.05, 7.9), (1.2, 8.3), (0, 8.3)], 'plaster', 22, mod=lambda a, i: 1 + .025 * math.sin(a * 9)).matrix_world = Matrix.Translation((-21.3, -.3, z))
    for z in (-4, 4, 12, 20):  # Keilsteine der Arkade, an den Feldgrenzen halb
        for i in range(11):
            t = (i + .5) / 11 * PI; y, q = 8.0 + 3.1 * math.sin(t), z + 4 - 3.5 * math.cos(t)
            if 0 <= q <= 24: w.box(1.7, 1.05, 1.1, -21.3, y, q, 'stone' if i % 2 else 'clay', .1, rx=t - PI / 2)
    w.box(2.0, 1.5, 24, -21.3, 12.4, 12, 'clay', .1); w.box(3.0, .4, 24, -21.3, 13.3, 12, 'stone', .1); [w.box(.45, 1.3, 24, -21.3 + e, 14.0, 12, 'plaster', .09) for e in (-1.2, 1.2)]; w.box(1.9, .1, 24, -21.3, 14.05, 12, 'teal', 0)
    for k in range(6): z = 2 + k * 4; w.box(.7, .55, .7, -19.6, 13.2, z, 'stone', .08); w.lathe([(0, .2), (.16, .24), (.3, -.1), (.26, -.12), (0, .1)], 'brass', 12).matrix_world = Matrix.Translation((-19.5, 12.7, z))
    for k, z in enumerate((5, 18.6)):  # Schoepfbecken mit Stufen, darin steht Wasser
        w.lathe([(2.5, -.9), (2.65, .1), (2.45, .75), (2.05, .8), (1.95, .1), (0, -.1)], 'plaster', 34, mod=lambda a, i: 1 + .02 * math.sin(a * 7)).matrix_world = Matrix.Translation((21.6, .1, z)); w.lathe([(2.0, .5), (0, .5)], 'teal', 30).matrix_world = Matrix.Translation((21.6, .1, z)); w.lathe([(3.4, -.9), (3.4, -.35), (2.5, -.35)], 'stone', 34).matrix_world = Matrix.Translation((21.6, .1, z))
        for j in range(3): gassen.krug(w, 19.6 + R.uniform(-.3, .3), -.3, z + 2.4 + j * .8, R.uniform(.8, 1.3), R.choice(('clay', 'brass', 'plaster')))
    for k in range(5): z = 1.6 + k * 5.2; w.box(1.0, 3.6, 1.0, 19.9, .9, z, 'plaster', .14, top=.8); w.lathe([(0, .9), (.42, .7), (.5, .3), (.3, .1), (0, .1)], 'warm' if k % 2 else 'brass', 14).matrix_world = Matrix.Translation((19.9, 2.6, z))
    if bogen:
        for s_ in (-1, 1):
            w.box(4.6, 18.6, 5.4, s_ * 22.2, 8.3, 12, 'clay', .2, top=.86); w.box(5.3, .7, 6.2, s_ * 22.0, 17.4, 12, 'stone', .14); w.box(5.4, 1.4, 6.4, s_ * 22.2, -.4, 12, 'stone', .2)
            for c in range(14): w.box(1.1, 1.0, R.uniform(1.5, 2.6), s_ * (19.9 + .05 * c), .8 + c * 1.18, 12 + R.uniform(-1.5, 1.5), 'stone' if c % 3 else 'plaster', .1)
            w.box(.4, 4.4, 1.9, s_ * 19.8, 8.6, 12, 'soot', .06); w.box(.3, 3.4, 1.2, s_ * 19.7, 8.6, 12, 'warm', .04); [w.box(.6, .5, 3.0, s_ * 19.7, y, 12, 'stone', .08) for y in (5.9, 11.3)]
        E = [(-20.6 * math.cos(t), 17.4 + 6.4 * math.sin(t)) for t in (k / 400 * PI for k in range(401))]; S = [0.0]  # Keilsteine gleich lang entlang des Bogens
        for a, b in zip(E, E[1:]): S.append(S[-1] + math.dist(a, b))
        for i in range(27):
            k = min(range(401), key=lambda j: abs(S[j] - S[-1] * (i + .5) / 27)); a, b = E[max(0, k - 2)], E[min(400, k + 2)]; w.box(S[-1] / 27 - .05, 1.7 if i != 13 else 2.4, 4.6, E[k][0], E[k][1] + .5, 12, 'stone' if i % 2 else 'plaster', .12, rz=math.atan2(b[1] - a[1], b[0] - a[0]))
        for x in (-19, -16.4, -13.8, -11.2, 11.2, 13.8, 16.4, 19): y = 18.4 + 6.4 * math.sqrt(1 - (x / 20.6) ** 2); w.box(1.1, 25.2 - y + .8, 3.9, x, (25.2 + y) / 2 - .4, 12, 'clay', .1); w.box(1.5, .4, 4.3, x, 24.8, 12, 'stone', .07)  # die Rinne steht auf kurzen Pfeilern
        w.box(43, 1.5, 4.8, 0, 25.6, 12, 'clay', .12); w.box(44, .45, 5.6, 0, 26.5, 12, 'stone', .1); [w.box(44, 1.2, .5, 0, 27.2, 12 + e, 'plaster', .1) for e in (-2.2, 2.2)]
        for k in range(9): x = -18 + k * 4.5; w.box(1.4, 1.2, .35, x, 25.6, 9.5, 'stone', .08); w.lathe([(0, 1.6), (.5, 1.1), (.6, .5), (.35, 0), (0, 0)], 'plaster', 12).matrix_world = Matrix.Translation((x, 27.6, 9.8))
        [lampe(w, x, 22.4 - abs(x) * .12, 12, 'warm', .8) for x in (-8, 0, 8)]
    return w


def saege(seil, seed):
    """Steinbruch: Bloecke mit Saegeschnitten, dazwischen spannt sich das Schneidseil ueber die Strasse."""
    w = Work(seed); R = w.r
    for s_ in (-1, 1):
        z = .4
        while z < 22.5:  # Blockreihen, jeder in Scheiben zersaegt, eine davon halb herausgezogen
            L, B, H = min(R.uniform(3.4, 6.2), 23.8 - z), R.uniform(3.2, 4.6), R.uniform(2.4, 5.6); n = R.randrange(3, 6); x = 19.4 + B / 2 + R.uniform(0, .9); aus = R.randrange(n)
            for k in range(n): bruchstein(w, B + (.7 if k == aus else 0) - R.uniform(0, .3), H * (1 if k != aus else .84) + R.uniform(-.12, .12), L / n - .13, s_ * (x - (.45 if k == aus else 0)), -1.6, z + (k + .5) * L / n, 'stone' if (k + int(z)) % 4 else 'clay', R.uniform(-.02, .02), s_)
            if R.random() < .55: bruchstein(w, B * R.uniform(.5, .8), R.uniform(.9, 1.8), L * R.uniform(.35, .6), s_ * x, H - 1.55, z + L / 2, 'clay', R.uniform(-.5, .5), s_); [w.box(.12, .1, L * .5, s_ * (x + e), H - 1.52, z + L / 2, 'rust', .02) for e in (-.7, .7)]
            for _ in range(5): bruchstein(w, R.uniform(.4, 1.2), R.uniform(.3, .8), R.uniform(.4, 1.3), s_ * (x - B / 2 - R.uniform(.2, .8)), -.95, z + R.uniform(0, L), 'stone', R.uniform(0, 3), s_)
            if R.random() < .6: [w.box(.3, .5, .3, s_ * (x - B / 2 + .1), y, z + L * .5, 'iron', .04) for y in (0, 1)]
            z += L + R.uniform(.5, 1.3)
        [gassen.kiste(w, s_ * 19.0, -.6, zz, .9, .7, 1.1, R.choice(('ochre', 'hull2', 'rust')), R.uniform(-.4, .4)) for zz in (7.5, 19.5)]
    if seil:
        for s_ in (-1, 1):
            gitter(w, (s_ * 20.4, -2.5, 12), (s_ * 20.4, 21.5, 12), 2.2, 9, 'ochre' if s_ > 0 else 'rust', .2); w.beam((s_ * 21, 17, 12), (s_ * 27, -3, 12), .36, .36, 'iron', .04)
            w.lathe([(1.75, -.3), (2.25, -.36), (2.4, -.1), (2.4, .1), (2.25, .36), (1.75, .3)], 'steel', 36).matrix_world = Matrix.Translation((s_ * 20.4, 19.3, 10.4)) @ Matrix.Rotation(PI / 2, 4, 'X'); [w.beam((s_ * 20.4, 19.3, 10.4), (s_ * 20.4 + 1.9 * math.cos(a), 19.3 + 1.9 * math.sin(a), 10.4), .2, .2, 'red', .02) for a in (k * PI / 4 for k in range(8))]; w.lathe([(0, -.6), (.42, -.6), (.42, .6), (0, .6)], 'iron', 16).matrix_world = Matrix.Translation((s_ * 20.4, 19.3, 10.4)) @ Matrix.Rotation(PI / 2, 4, 'X')
            w.box(2.8, 2.2, 2.4, s_ * 21.6, 22.6, 12, 'hull2', .1); w.junk(s_ * 21.6 - 1.2, s_ * 21.6 + 1.2, 11, 13, 23.7, 5, ('iron', 'steel', 'ochre'), .8); leiter(w, s_ * 19.2, -1, 18, 12.6); lampe(w, s_ * 18.9, 14.8, 12, 'warm', 1.0)
        for y, sag in ((21.65, .5), (16.95, .2)): w.rope((-20.4, y, 10.4), (20.4, y, 10.4), sag, .07, 'steel', 20)
        [w.tube([(x - .12, 21.65 - .5 * (1 - (x / 20.4) ** 2), 10.4), (x + .12, 21.65 - .5 * (1 - (x / 20.4) ** 2), 10.4)], .14, 'brass', 8) for x in (k * 1.6 - 18.4 for k in range(24))]
        w.tube([(-20.4, 20.8, 12.6), (-8, 20.2, 12.6), (8, 20.2, 12.6), (20.4, 20.8, 12.6)], .16, 'rubber', 8)
    return w


def gerber(quer, seed):
    """Gerberschlucht: gefaerbte Bahnen trocknen am Weg und ueber dem Weg, darunter stehen die Faerbebecken."""
    w = Work(seed); R = w.r; F = ('cloth', 'ochre', 'teal', 'cloth2', 'red')
    for s_ in (-1, 1):
        for z in (1.5, 9.5, 17.5): w.tube([(s_ * 20.0, -2.4, z), (s_ * 20.3, 8, z), (s_ * 20.9, 16.5, z)], [.28, .23, .16], 'rust', 9); w.beam((s_ * 20.4, 9, z), (s_ * 23.6, -2, z), .22, .22, 'rust', .03); w.box(1.1, .7, 1.1, s_ * 20.0, -.9, z, 'stone', .12)
        for y in (15.8, 10.6): w.tube([(s_ * (20.2 + y * .04), y, 0), (s_ * (20.2 + y * .04), y - .15, 12), (s_ * (20.2 + y * .04), y, 24)], .12, 'rust', 7, False)
        for k in range(5):  # lange Bahnen, vom Wind leicht hinausgedrueckt
            z, b, H, f = .8 + k * 4.7, R.uniform(3.2, 4.2), R.uniform(9.5, 14.4), F[(k + seed + (s_ > 0) * 2) % 5]; h0 = 15.8; s = R.uniform(0, 40)
            gassen.tuch(w, [[(s_ * (20.85 + .55 * v * math.sin(v * 5 + s) + .22 * math.sin(u * 9 + s + v * 3)), h0 - H * v + .1 * math.sin(u * 7 + s), z + b * u) for u in (i / 9 for i in range(10))] for v in (j / 14 for j in range(15))], f, .02); [w.box(.3, .34, .14, s_ * 20.85, h0 + .05, z + b * u, 'clay', .02) for u in (.05, .5, .95)]
        for k in range(3):  # Becken im Boden
            z, r = 3.6 + k * 8 + R.uniform(-.8, .8), R.uniform(1.5, 2.1); w.at(s_ * (23.6 + R.uniform(-.4, .8)), -.6, z); w.lathe([(r + .5, -1.2), (r + .55, .5), (r + .3, .75), (r, .7), (r - .05, .1), (0, 0)], 'plaster', 28, mod=lambda a, i: 1 + .03 * math.sin(a * 5 + k)); w.lathe([(r, .46), (0, .46)], F[(k + seed) % 5], 26); w.tube([(r * .4, .3, 0), (r * .9, 2.2, .5)], .06, 'rust', 6); w.pop()
        [gassen.sack(w, s_ * 18.9, -.6, z, 1.2, 'cloth2') for z in (6.5, 14.2)]; lampe(w, s_ * 20.0, 7.6, 9.5, 'warm')
    if quer:
        for z in (6, 15):
            for s_ in (-1, 1): w.tube([(s_ * 19.6, -2.4, z), (s_ * 19.8, 12, z), (s_ * 19.9, 22.6, z)], [.42, .34, .22], 'rust', 10); w.box(1.5, 1.0, 1.5, s_ * 19.6, -.8, z, 'stone', .14); w.rope((s_ * 19.9, 22.4, z), (s_ * 27, 2, z + 1), .8, .06, 'cloth2', 8)
            y = lambda x: 21.6 - 1.0 * (1 - (x / 19.9) ** 2); w.rope((-19.9, 21.6, z), (19.9, 21.6, z), 1.0, .08, 'cloth2', 22); x = -17.6
            while x < 15.6:
                b = R.uniform(2.6, 3.9); H = R.uniform(2.4, 4.0); s = R.uniform(0, 30); f = R.choice(F); gassen.tuch(w, [[(x + b * u, y(x + b * u) - H * v, z + .35 * v * math.sin(u * 6 + s) + .3 * v * v) for u in (i / 8 for i in range(9))] for v in (j / 7 for j in range(8))], f, .02); x += b + R.uniform(.3, 1.4)
    return w


# ---------------------------------------------------------------- Duenenpass: Sturmsteg, Windbruecke, Rostklamm, Duenenkehle
def sturm(s_, seed):
    """Windschild: gekruemmte Masten mit verstellbaren Klingen lehnen sich gegen den Sturm ueber die halbe Bahn."""
    w = Work(seed); R = w.r; L = [(19.4, -1.2), (21.0, 5), (20.9, 11), (18.6, 16.6), (14.2, 20.6), (8.6, 22.6)]
    P = lambda t: (lambda i, f: (L[i][0] + (L[i + 1][0] - L[i][0]) * f, L[i][1] + (L[i + 1][1] - L[i][1]) * f))(min(4, int(t * 5)), t * 5 - min(4, int(t * 5)))
    for k in range(4):
        z = 1.5 + k * 7; pts = [(s_ * P(i / 14)[0], P(i / 14)[1], z) for i in range(15)]; w.tube(pts, [.46 - .26 * i / 14 for i in range(15)], 'red', 11); w.tube([(p[0] + s_ * 1.0 * (1 - i / 16), p[1] + .25 * i / 14, z) for i, p in enumerate(pts)], .12, 'steel', 7); [w.beam(pts[i], (pts[i][0] + s_ * 1.0 * (1 - i / 16), pts[i][1] + .25 * i / 14, z), .1, None, 'steel', .01) for i in range(1, 14, 2)]
        w.box(1.8, .8, 1.8, s_ * 19.6, -1.1, z, 'iron', .1); w.lathe([(0, .5), (.7, .4), (.75, 0), (0, 0)], 'brass', 14).matrix_world = Matrix.Translation((s_ * 19.6, -.7, z))
    for j in range(9):
        t = .1 + j * .096; x, y = P(t); u = P(min(1, t + .02)); a = math.atan2(u[1] - y, u[0] - x)
        for k in range(3):
            if R.random() < .12: continue
            z = 5 + k * 7; kipp = R.uniform(.35, .7); w.at(s_ * (x - .3), y, z, R.uniform(-.02, .02), 0, (a - kipp) if s_ > 0 else PI - a + kipp); w.box(1.75, .09, 6.5, 0, 0, 0, R.choice(('hull', 'red', 'ochre', 'hull2', 'rust')), .03); w.box(.16, .2, 6.5, -.8, 0, 0, 'iron', .03); w.box(.1, .3, 6.3, .6, .1, 0, 'steel', .02); w.pop()
    for z in (5, 19): w.tube([(-s_ * 19.6, -1.2, z), (-s_ * 20.0, 10, z), (-s_ * 20.3, 21.2, z)], [.34, .28, .18], 'iron', 9); w.rope((-s_ * 20.3, 21, z), (s_ * 8.8, 22.5, z + .5), 1.3, .07, 'steel', 14); w.rope((-s_ * 20.3, 21, z), (-s_ * 27, -1, z), .4, .06, 'steel', 8); w.box(1.4, .9, 1.4, -s_ * 19.6, -1, z, 'iron', .08); lampe(w, -s_ * 19.6, 11.4, z, 'cool')
    [lampe(w, s_ * 17.6, 16.6, 1.5 + k * 7, 'warm', .5) for k in range(4)]; return w


def segel(seed):
    """Windbruecke: zwei schraege Masten, von denen Seile zur Bahn faechern, dazwischen zerschlissene Segel."""
    w = Work(seed); R = w.r
    for s_ in (-1, 1):
        w.tube([(s_ * 19.8, -1.6, 12), (s_ * 21.0, 14, 12), (s_ * 23.4, 33, 12)], [.75, .58, .26], 'hull', 14); w.tube([(s_ * 19.8, 6, 12), (s_ * 20.9, 13.5, 12)], .82, 'red', 14); w.box(2.6, 1.5, 3.4, s_ * 19.8, -1.0, 12, 'iron', .12)
        kopf = lambda y: (s_ * (21.0 + (y - 14) * .126), y, 12)
        for k in range(1, 7):
            for e in (-1, 1): z = 12 + e * (k * 1.95 + .2); w.rope(kopf(13 + k * 3.1), (s_ * 18.6, .2, z), .12, .07, 'steel', 6); w.box(.5, .5, .5, s_ * 18.6, .2, z, 'iron', .06)
        for e in (-1, 1):  # Segel zwischen zweitem und fuenftem Seil, Unterkante gerissen
            f = 'cloth' if (s_ * e > 0) else 'cloth2'; s = R.uniform(0, 30); A, B = V(kopf(28.5)), V(kopf(19.2)); C, D = V((s_ * 18.7, 2.0, 12 + e * 10)), V((s_ * 18.7, 2.0, 12 + e * 4.2)); rows = []
            for v in (j / 15 for j in range(16)):
                a, b = A.lerp(C, v * .94), B.lerp(D, v * .94); rows.append([tuple(a.lerp(b, u) + V((s_ * (.9 * math.sin(PI * u) * math.sin(PI * min(1, v * 1.1)) + .12 * math.sin(v * 17 + s)), -.9 * (v > .99) * abs(math.sin(u * 13 + s)), 0))) for u in (i / 9 for i in range(10))])
            gassen.tuch(w, rows, f, .025)
        w.lathe([(0, 1.0), (.5, .7), (.6, 0), (0, -.1)], 'brass', 14).matrix_world = Matrix.Translation((s_ * 23.4, 33, 12)); w.box(.5, .3, .5, s_ * 23.4, 34.1, 12, 'alarm', .05); lampe(w, s_ * 20.0, 10.6, 12, 'warm', .9); leiter(w, s_ * 19.4, 0, 12, 12.7, s_ * 1.0)
        w.at(s_ * 23.4, 30.4, 12, .3 * s_, 0, 0); w.lathe([(0, -.4), (.35, -.35), (.35, .35), (0, .4)], 'iron', 12); [w.at(0, 0, 0, 0, a, 0) and w.slab([(.3, -.3), (3.4, -.12), (3.7, .1), (.3, .34)], .08, 'hull', .02) and w.pop() for a in (0, 2.09, 4.19)]; w.pop()
    w.rope((-22.6, 27, 12), (22.6, 27, 12), 1.9, .08, 'steel', 20)
    for k in range(13): x = -18 + k * 3; y = 27 - 1.9 * (1 - (x / 22.6) ** 2); gassen.tuch(w, [[(x - .5 * (1 - v) + i * .5 * (1 - v) * .98, y - 2.6 * v, 12 + .25 * v * math.sin(k * 2.1 + v * 4)) for i in range(3)] for v in (j / 5 * .97 for j in range(6))], ('cloth', 'ochre', 'cloth2', 'teal')[k % 4], .02)
    return w


def rostkran(kran, seed):
    """Rostklamm: gepresste Wuerfel als Waende, darueber der Magnet mit seiner Last."""
    w = Work(seed); R = w.r; F = ('rust', 'hull2', 'rust', 'iron', 'red', 'iron', 'hull', 'rust', 'soot', 'hull2', 'ochre', 'teal')
    for s_ in (-1, 1):
        z = .3
        while z < 23:
            b = R.uniform(2.1, 3.0); n = R.randrange(2, 6); x = 20.0 + b / 2
            for k in range(n):
                for tief in range(2 if k < 2 else 1):
                    w.at(s_ * (x + tief * (b + .15) + R.uniform(-.2, .25)), -1.3 + k * 1.95 + .95, z + b / 2, 0, R.uniform(-.07, .07), R.uniform(-.03, .03)); f = R.choice(F); w.box(b, 1.86, b - .1, 0, 0, 0, f, .16)
                    for _ in range(7): w.box(R.uniform(.25, 1.1), R.uniform(.12, .5), R.uniform(.25, .9), -s_ * b / 2, R.uniform(-.7, .7), R.uniform(-b * .38, b * .38), R.choice(F + ('steel',)), .05, rx=R.uniform(-.6, .6), rz=R.uniform(-.5, .5))
                    w.pop()
            z += b + R.uniform(.1, .5)
        [w.tube([(s_ * 19.2, -1.5, zz), (s_ * 19.0, 2.6, zz), (s_ * (18.8), 3.2, zz)], .16, 'iron', 8) for zz in (4, 12, 20)]; [w.box(.24, .8, 7.6, s_ * 19.0, 1.6, zz, 'ochre' if zz < 10 else 'rust', .04) for zz in (8, 16)]
    if kran:
        for s_ in (-1, 1): gitter(w, (s_ * 20.2, -2, 12), (s_ * 20.2, 23, 12), 2.0, 10, 'rust', .2); w.box(3.0, 2.0, 3.2, s_ * 20.2, 24, 12, 'hull2', .1); leiter(w, s_ * 19.0, -1, 20, 12.7)
        w.box(42, .3, .5, 0, 23.4, 11.4, 'iron', .04); w.box(42, .3, .5, 0, 23.4, 12.6, 'iron', .04); [w.beam((-20 + k * 2, 23.4, 11.4), (-18 + k * 2, 23.4, 12.6), .14, .14, 'steel', .02) for k in range(20)]
        w.box(2.4, 1.0, 2.2, 5, 23.9, 12, 'ochre', .08); [w.tube([(5 + e, 23.4, 12), (5 + e * 1.6, 20.0, 12)], .06, 'steel', 6) for e in (-.6, .6)]; w.lathe([(0, 1.1), (.7, 1.1), (.9, .7), (2.0, .55), (2.15, .1), (2.0, 0), (0, 0)], 'iron', 32).matrix_world = Matrix.Translation((5, 18.9, 12))
        for _ in range(26): a, r = R.uniform(0, 2 * PI), R.uniform(0, 1.8); w.box(R.uniform(.3, 1.9), R.uniform(.1, .6), R.uniform(.3, 1.3), 5 + r * math.cos(a), 18.8 - R.uniform(0, 1.7), 12 + r * math.sin(a), R.choice(F + ('steel',)), .04, rx=R.uniform(-1, 1), ry=R.uniform(0, 3), rz=R.uniform(-1, 1))
        [lampe(w, x, 23.0, 12, 'warm', 1.0) for x in (-14, -7, 0, 13)]
    return w


def rechen(s_, seed):
    """Duenenkehle: Sandrechen, die den Hang festhalten, geflochtene Netze zwischen gebogenen Rippen, dahinter staut sich der Sand."""
    w = Work(seed); R = w.r; L = [(19.7, -2.6), (21.8, 4), (22.2, 9.5), (20.6, 14.4), (17.2, 18.0), (12.6, 20.0)]; rip = []
    for k in range(7):
        z = .6 + k * 3.8; h = R.uniform(.78, 1.0); p = [(s_ * x, -2.6 + (y + 2.6) * h, z + .25 * math.sin(i + k)) for i, (x, y) in enumerate(L if h > .86 else L[:5])]; w.tube(p, [.34 - .05 * i for i in range(len(p))], 'rust' if k % 2 else 'hull2', 9); rip.append(p); w.box(1.3, .8, 1.0, s_ * 19.8, -1.2, z, 'stone', .12)
    for a, b in zip(rip, rip[1:]):
        for i in range(1, 5):
            for t in (0, .33, .66):
                if R.random() < .16: continue
                j = min(i, len(a) - 2, len(b) - 2); p, q = V(a[j]).lerp(V(a[j + 1]), t), V(b[j]).lerp(V(b[j + 1]), t); w.rope(p, q, R.uniform(.05, .3), .05, 'cloth2' if (i + int(t * 3)) % 2 else 'rubber', 5)
        if R.random() < .55: i = R.randrange(1, 3); gassen.tuch(w, [[tuple(V(a[i]).lerp(V(b[i]), u).lerp(V(a[i + 1]).lerp(V(b[i + 1]), u), v) + V((s_ * .25 * math.sin(PI * u), -.2 * math.sin(PI * u), 0))) for u in (k / 5 for k in range(6))] for v in (k / 4 for k in range(5))], R.choice(('cloth', 'cloth2', 'ochre')), .02)
    # (der Sand dahinter gehoert dem Gelaende, wallDrifts.ts: ein eigener Haufen lag bleich vor dem roten Sand des Duenenpasses)
    for z in (2.6, 9.4, 17.2): w.at(s_ * 20.9, -.6, z, 0, .3 * s_, 0); w.box(1.5, 1.0, 2.6, 0, 0, 0, 'rust', .06); w.box(1.6, .14, 2.7, 0, .5, 0, 'iron', .03); [w.box(.1, .7, .1, -s_ * .78, 0, e, 'steel', .02) for e in (-.9, 0, .9)]; w.pop()
    for z in (4, 13, 20): w.box(.7, 3.2, .7, -s_ * 19.6, .1, z, 'rust', .08, top=.8); lampe(w, -s_ * 19.6, 1.9, z, 'warm', .4)
    lampe(w, s_ * 20.2, 12.2, 12, 'cool', .6); return w


def ladefeld():
    """Ladefeld in der Fahrbahn, 8 m lang (z 0 .. 8): Rahmen, Gitterroste, eingelassene Spulen, am Rand Masten mit Isolatoren. Ersetzt die gemalte Leuchtflaeche."""
    w = Work(601); R = w.r
    for z in (.35, 7.65): w.box(25.6, .62, .7, 0, .02, z, 'iron', .1); w.box(25.2, .1, .42, 0, .36, z, 'ochre', .03); [w.box(.5, .12, .44, -12 + k * 1.6, .37, z, 'soot', .02) for k in range(16) if k % 2]
    for x in (-12.6, 12.6): w.box(.7, .62, 8, x, .02, 4, 'iron', .1)
    for k in range(9): x = -11.2 + k * 2.8; w.box(.34, .5, 6.8, x, .06, 4, 'hull2', .05); [w.box(.16, .07, .16, x, .34, z, 'steel', .02) for z in (1.2, 2.9, 5.1, 6.8)]
    for k in range(8):  # Felder: Roste und Spulen im Wechsel, in den Fugen schmale Leuchtstaebe
        x = -9.8 + k * 2.8; w.box(2.4, .1, 6.7, x, -.12, 4, 'soot', 0)
        if k % 2:
            for i in range(17): w.box(2.42, .16, .09, x, .2, .95 + i * .382, 'steel' if i % 4 else 'iron', .01)
            [w.box(.09, .1, 6.6, x + e, .13, 4, 'iron', .01) for e in (-.7, 0, .7)]
        else:
            for z in (2.35, 5.65):
                for q, m in ((1.08, 'brass'), (.78, 'brass'), (.46, 'iron')): w.lathe([(q - .13, .02), (q - .13, .24), (q, .3), (q + .13, .24), (q + .13, .02)], m, 30).matrix_world = Matrix.Translation((x, 0, z))
                w.lathe([(.3, .16), (0, .2)], 'cool', 20).matrix_world = Matrix.Translation((x, 0, z)); [w.box(.12, .08, .5, x + 1.0 * math.cos(a), .27, z + 1.0 * math.sin(a), 'steel', .01, ry=-a) for a in (.4, 2.5, 4.6)]
            w.box(1.9, .12, .3, x, .22, 4, 'iron', .02)
        for z in (.86, 7.14): w.box(1.7, .08, .1, x, .24, z, 'cool', 0)
    for s_ in (-1, 1):
        for z in (1.4, 6.6):
            w.box(1.5, .9, 1.5, s_ * 18.6, .1, z, 'hull2', .1); w.lathe([(.0, 4.5), (.34, 4.4), (.42, 4.1), (.3, 3.9), (.2, 3.8)] + [q for i in range(7) for q in ((.52, 3.62 - i * .4), (.5, 3.52 - i * .4), (.22, 3.46 - i * .4))] + [(.3, .9), (.4, .5)], 'plaster', 22).matrix_world = Matrix.Translation((s_ * 18.6, 0, z)); w.lathe([(0, 5.15), (.5, 4.95), (.62, 4.6), (.5, 4.35), (0, 4.3)], 'brass', 20).matrix_world = Matrix.Translation((s_ * 18.6, 0, z)); w.lathe([(.44, 3.86), (.5, 3.86), (.5, 3.96), (.44, 3.96)], 'cool', 20).matrix_world = Matrix.Translation((s_ * 18.6, 0, z))
        w.rope((s_ * 18.6, 4.8, 1.4), (s_ * 18.6, 4.8, 6.6), .5, .05, 'steel', 9); w.box(1.3, 1.7, 2.0, s_ * 19.0, .6, 4, 'hull', .09); w.box(.08, .7, 1.2, s_ * 18.32, .9, 4, 'cool', .01); w.junk(s_ * 19.0 - .5, s_ * 19.0 + .5, 3.2, 4.8, 1.42, 5, ('iron', 'steel', 'ochre'), .5)
        for k in range(3): w.tube([(s_ * 12.8, .12, 2.4 + k * 1.5), (s_ * 14.6, .06, 2.6 + k * 1.35), (s_ * 16.6, .05, 2.9 + k * 1.1), (s_ * 18.4, .3, 3.2 + k * .8)], .12, 'rubber', 8)
    return w


# ---------------------------------------------------------------- die aelteren Nebenwege
def band(w, a, b, breit, y0=0):
    """Foerderband zwischen zwei Punkten in der yz-Ebene bei x: Rahmen, Rollen, Gurt mit Erz."""
    a, b = V(a), V(b); L = (b - a).length; ang = math.atan2(b.y - a.y, b.z - a.z); w.at(a.x, a.y, a.z, -ang, 0, 0)
    for e in (-1, 1): w.box(.18, .7, L, e * breit / 2, -.35, L / 2, 'ochre', .03); w.box(.14, .14, L, e * (breit / 2 + .3), .75, L / 2, 'steel', .02)
    n = int(L / 1.1); [w.tube([(-breit / 2, -.12, .4 + i * 1.1), (breit / 2, -.12, .4 + i * 1.1)], .13, 'steel', 7) for i in range(n)]; w.box(breit - .3, .09, L, 0, .06, L / 2, 'rubber', .02); w.box(breit - .3, .07, L, 0, -.62, L / 2, 'rubber', .02)
    for i in range(int(L * 1.5)): k = w.r.uniform(.25, .62); w.box(k * 1.5, k, k * 1.3, w.r.uniform(-.55, .55) * breit * .6, .1 + k * .4, w.r.uniform(.3, L - .3), w.r.choice(('rust', 'stone', 'clay', 'iron')), .08, rx=w.r.uniform(-1, 1), ry=w.r.uniform(0, 3))
    w.pop()


def foerder(turm, seed):
    """Foerderbruecke: links laeuft das Band, rechts stehen die Trichter, der Uebergabeturm quert die Strasse."""
    w = Work(seed); R = w.r
    for z in (2, 10, 18): w.beam((-17.2, -1.4, z), (-26.6, -1.4, z), .4, .6, 'iron', .05); w.beam((-17.6, -5, z), (-25, -1.7, z), .32, .32, 'steel', .04); gitter(w, (-22.6, -1.2, z), (-22.6, 5.6, z), 1.5, 3); w.box(3.6, .4, .5, -22.6, 5.8, z, 'iron', .05)
    band(w, (-22.6, 6.6, 0), (-22.6, 6.6, 24), 2.3); [w.box(3.1, .08, 2.1, -22.6, 8.7, 1.2 + k * 2.4, 'hull2' if k % 3 else 'rust', .03, rx=.05 * (-1) ** k) for k in range(10) if R.random() > .2]; [w.beam((-22.6 + e * 1.5, 6.4, z), (-22.6 + e * 1.5, 8.7, z), .12, None, 'iron', .02) for e in (-1, 1) for z in (1, 7, 13, 19)]; steg(w, -20.4, 5.7, 0, 24, 1.1, -1)
    for z in (6, 17.5):  # Trichter
        [w.beam((17.2, -1.4, z + e), (28, -1.4, z + e), .4, .6, 'iron', .05) for e in (-2.6, 2.6)]; w.lathe([(3.5, 9.6), (3.6, 9.3), (3.5, 6.2), (.95, 2.4), (.85, 1.2), (.62, 1.2), (.7, 2.4), (3.25, 6.3), (3.25, 9.6)], R.choice(('hull', 'rust', 'ochre')), 8, bevel=.04).matrix_world = Matrix.Translation((23.4, 0, z)) @ Matrix.Rotation(PI / 8, 4, 'Y')
        for a in (k * PI / 2 + PI / 4 for k in range(4)): w.beam((23.4 + 3.4 * math.cos(a), 7, z + 3.4 * math.sin(a)), (23.4 + 3.7 * math.cos(a), -1.2, z + 3.7 * math.sin(a)), .34, .34, 'iron', .04)
        for _ in range(26): k = R.uniform(.4, 1.0); a, q = R.uniform(0, 2 * PI), R.uniform(0, 2.6); w.box(k * 1.3, k, k, 23.4 + q * math.cos(a), 9.1 + .9 * (1 - q / 2.6), z + q * math.sin(a), R.choice(('rust', 'stone', 'iron', 'clay')), .1, rx=R.uniform(-1, 1), ry=R.uniform(0, 3))
        w.box(1.7, .9, 1.7, 23.4, .7, z, 'iron', .08); rad(w, 22.2, 1.2, z, .5, PI / 2); lampe(w, 20.4, 5.2, z, 'warm'); leiter(w, 19.8, -.8, 9.2, z + .2, 0)
    if turm:
        for s_ in (-1, 1): gitter(w, (s_ * 19.9, -1.6, 12), (s_ * 19.9, 25.5, 12), 2.4, 11, 'rust' if s_ < 0 else 'iron', .2); w.box(3.4, 3.2, 3.6, s_ * 20.4, 25.8, 12, 'hull2', .1); w.box(3.9, .3, 4.2, s_ * 20.4, 27.6, 12, 'rust', .05)
        w.at(-19, 21.6, 12, 0, PI / 2, 0); band(w, (0, 0, 0), (0, 2.2, 38), 2.2); w.pop(); [w.beam((-19 + k * 3.8, 19.9 + k * .22, 12 + e), (-15.2 + k * 3.8, 20.1 + k * .22, 12 + e), .3, .4, 'iron', .04) for k in range(10) for e in (-1.3, 1.3)]; [w.beam((-19 + k * 3.8, 19.9 + k * .22, 12 + (1.3 if k % 2 else -1.3)), (-15.2 + k * 3.8, 21.3 + k * .22, 12 + (1.3 if k % 2 else -1.3)), .16, None, 'steel', .02) for k in range(10)]
        w.box(1.8, 6, 1.8, 20.4, 20.5, 14.6, 'hull', .08, rz=.12); [lampe(w, x, 19.5 + (x + 19) * .057, 12, 'warm', 1.0) for x in (-11, 0, 11)]
    return w


def markt(quer, seed):
    """Marktbruecke: Staende auf Kragplatten zu beiden Seiten, Sonnentuecher, Waren, Laternen."""
    w = Work(seed); R = w.r; F = ('cloth', 'teal', 'ochre', 'cloth2', 'red')
    for s_ in (-1, 1):
        w.box(8.4, .5, 24, s_ * 22.6, -.9, 12, 'stone', .1); [w.beam((s_ * 18, -4.6, z), (s_ * 25.6, -1.2, z), .7, .9, 'clay', .12) for z in (2, 8, 14, 20)]; w.box(.5, .9, 24, s_ * 26.6, -.3, 12, 'plaster', .1)
        z = .5
        while z < 21:  # ein Stand je 5 bis 7 m, keiner wie sein Nachbar
            L = min(R.uniform(4.4, 6.6), 23.6 - z); f = R.choice(F); m = z + L / 2; h = R.uniform(3.3, 4.6)
            for zz in (z + .3, z + L - .3): w.tube([(s_ * 19.6, -.7, zz), (s_ * 19.55, h - .7, zz)], .11, 'rust', 7); w.tube([(s_ * 25.6, -.7, zz), (s_ * 25.6, h + .9, zz)], .13, 'rust', 7)
            gassen.tuch(w, [[(s_ * (19.0 + 6.8 * u), h - .7 + 1.7 * u - .5 * math.sin(PI * u) + .12 * math.sin(v * 9 + z), z + L * v) for u in (i / 8 for i in range(9))] for v in (j / 8 for j in range(9))], f, .03); gassen.tuch(w, [[(s_ * 19.0, h - .7 - .55 * v - .12 * abs(math.sin(u * PI * 5)) * v, z + L * u) for u in (i / 20 for i in range(21))] for v in (0, .5, 1)], R.choice(F), .02)
            w.box(1.2, 1.0, L - 1.2, s_ * 20.5, -.2, m, 'rust', .06); w.box(1.5, .12, L - .9, s_ * 20.5, .36, m, 'clay', .03)
            for k in range(int(L * 1.7)):
                x, zz, q = s_ * (20.5 + R.uniform(-.5, .5)), z + .7 + R.random() * (L - 1.4), R.random()
                if q < .35: gassen.krug(w, x, .42, zz, R.uniform(.45, .8), R.choice(('clay', 'brass', 'teal', 'plaster')))
                elif q < .7: w.box(R.uniform(.3, .7), R.uniform(.2, .5), R.uniform(.3, .7), x, .62, zz, R.choice(('steel', 'ochre', 'hull', 'red', 'iron')), .05, ry=R.uniform(0, 3))
                else: w.lathe([(0, 0), (.4, .02), (.5, .26), (.44, .28), (.3, .12), (0, .1)], R.choice(('brass', 'clay')), 14).matrix_world = Matrix.Translation((x, .42, zz))
            for k in range(3): gassen.kiste(w, s_ * (23.4 + R.uniform(-.6, 1.4)), -.6, z + .8 + R.random() * (L - 1.6), R.uniform(.8, 1.4), R.uniform(.6, 1.2), R.uniform(.7, 1.2), R.choice(('ochre', 'rust', 'hull2', 'teal')), R.uniform(-.5, .5))
            for k in range(4): zz = z + .8 + k * (L - 1.6) / 3; w.tube([(s_ * 24.9, h + .1, zz), (s_ * 24.9, h - .6 - .3 * (k % 2), zz)], .02, 'rubber', 5); w.box(.5, .9, .12, s_ * 24.9, h - 1.1 - .3 * (k % 2), zz, R.choice(F), .03)
            w.lathe([(0, .34), (.17, .28), (.2, 0), (.14, -.2), (0, -.24)], 'warm', 10).matrix_world = Matrix.Translation((s_ * 20.6, h - 1.0, m)); z += L + R.uniform(.2, .9)
    if quer:
        M = [(s_, z) for s_ in (-1, 1) for z in (1.5, 12, 22.5)]
        for s_, z in M: w.tube([(s_ * 18.9, -1, z), (s_ * 19.4, 12, z), (s_ * 20.3, 24.5, z)], [.36, .3, .18], 'hull', 10); w.box(1.2, 1.2, 1.2, s_ * 18.9, -.5, z, 'stone', .14); w.lathe([(0, .6), (.3, .4), (.34, 0), (0, -.1)], 'brass', 10).matrix_world = Matrix.Translation((s_ * 20.3, 24.5, z)); w.rope((s_ * 20.2, 24, z), (s_ * 26.6, -.2, z), .4, .05, 'cloth2', 7)
        for k, (z0, z1, x0, x1) in enumerate(((2, 11.6, -19, -3.6), (3, 12.4, -1.5, 18.6), (12.6, 22, -18.6, 1.0), (12.2, 21.6, 3.2, 19))):
            f = F[(k * 2 + seed) % 5]; H = 23.4 - .8 * (k % 2); gassen.tuch(w, [[(x0 + (x1 - x0) * u, H - 2.6 * math.sin(PI * u) * (.55 + .45 * math.sin(PI * v)) - .7 * math.sin(PI * v) + .8 * ((u - .5) * (v - .5)) * 4, z0 + (z1 - z0) * v - .5 * math.sin(PI * u)) for u in (i / 14 for i in range(15))] for v in (j / 9 for j in range(10))], f, .03)
        for z in (1.8, 12, 22.2):
            w.rope((-20.2, 24, z), (20.2, 24, z), 2.2, .06, 'cloth2', 18)
            for k in range(7): x = -15 + k * 5; y = 24 - 2.2 * (1 - (x / 20.2) ** 2); w.tube([(x, y, z), (x, y - .8, z)], .03, 'rubber', 5); w.lathe([(0, .42), (.24, .34), (.32, 0), (.22, -.3), (0, -.36)], 'warm' if k % 2 else 'brass', 12).matrix_world = Matrix.Translation((x, y - 1.2, z))
    return w


def windung(w, c, R0, r0, um, dreh, mat, kipp=(0, 0, 0), n=90, a0=0, rippen=11):
    """Versteinertes Schneckengehaeuse: Spirale, deren Roehre mitwaechst, mit Rippen. um = Umlaeufe."""
    w.at(*c, *kipp); pts, rr = [], []
    for i in range(n + 1): t = i / n; a = a0 + dreh * t * um * 2 * PI; q = R0 * math.exp(-1.35 * t * um * .62); r = r0 * math.exp(-1.35 * t * um * .62) * (1 + .1 * math.sin(t * um * 2 * PI * rippen)); pts.append((q * math.cos(a), q * math.sin(a), .25 * math.sin(t * 9) * r0 * .3)); rr.append(r)
    w.tube(pts, rr, mat, 18); w.pop()


def muschel(bogen, seed):
    """Muschelschlucht: aus den Waenden gewitterte Riesengehaeuse und Saeulen von Seelilien, einmal spannt sich ein halber Umgang ueber die Strasse."""
    w = Work(seed); R = w.r
    for s_ in (-1, 1):
        k0 = (s_ > 0) == (seed % 2 > 0); big = 9.2 if k0 else 6.4; z = 9 if k0 else 15; windung(w, (s_ * (21.8 + big * .18), big * .8 - 1.2, z), big, big * .4, 2.9, s_, 'brass', (R.uniform(-.1, .1), s_ * (PI / 2 - .32), R.uniform(-.2, .2)), 150, R.uniform(0, 6), 13); windung(w, (s_ * 20.6, 1.5, z + (10 if k0 else -10)), 3.1, 1.25, 2.4, -s_, 'dark', (-.5, s_ * .9, .3), 90, 1.1); windung(w, (s_ * 19.6, .5, z + (6.5 if k0 else 6)), 1.5, .62, 2.3, s_, 'brass', (-1.1, s_ * .4, .2), 70, 2.2)
        for _ in range(5):  # Seelilienstiele: gestapelte Scheiben, schraeg abgebrochen
            x, z, h, r = s_ * R.uniform(20.0, 24.5), R.uniform(1, 23), R.uniform(2.2, 9.5), R.uniform(.34, .62); n = int(h / .42); w.at(x, -1.2, z, R.uniform(-.25, .25), 0, R.uniform(-.32, .1) * s_); w.lathe([q for i in range(n) for q in ((r * (1.16 if i % 4 == 0 else 1), i * .42), (r * (1.2 if i % 4 == 0 else 1.05), i * .42 + .2), (r * .86, i * .42 + .38))] + [(0, n * .42 + .1)], 'stone' if R.random() < .5 else 'plaster', 14, mod=lambda a, i: 1 + .05 * math.cos(a * 5)); w.pop()
        for _ in range(9): q = R.uniform(.5, 1.7); bruchstein(w, q * 1.4, q, q * 1.2, s_ * R.uniform(19.4, 25), -1.2, R.uniform(.5, 23.5), 'stone' if R.random() < .6 else 'clay', R.uniform(0, 3), s_)
        for _ in range(6): w.at(s_ * R.uniform(19.3, 22), -.5, R.uniform(1, 23), R.uniform(-.6, .6), R.uniform(0, 3), R.uniform(-.5, .5)); q = R.uniform(.6, 1.4); w.lathe([(0, .5 * q), (.5 * q, .42 * q), (.95 * q, .1 * q), (1.0 * q, 0), (.9 * q, .02 * q), (.4 * q, .32 * q), (0, .38 * q)], 'plaster', 26, mod=lambda a, i: 1 + .07 * math.cos(a * 13)); w.pop()
    if bogen:
        # Die Beine stehen bis 15 m Hoehe neben der Fahrbahn, erst darueber schliesst sich der Bogen
        n = 60; P = [(math.copysign(24.4 * abs(math.cos(a)) ** .5, math.cos(a)), -2 + 25.4 * math.sin(a), 12 + 2.2 * math.sin(a * 1.5)) for a in (PI * (.02 + .96 * i / n) for i in range(n + 1))]; w.tube(P, [(3.1 - 1.5 * i / n) * (1 + .085 * math.sin(i * 1.75)) for i in range(n + 1)], 'brass', 26)
        for i in range(4, n - 2, 5): r = 3.1 - 1.5 * i / n; p = V(P[i]); t = (V(P[i + 1]) - p).normalized(); w.tube([p - t * .3, p + t * .3], r * 1.15, 'dark', 26)  # Kammernaehte
        for s_ in (-1, 1): [bruchstein(w, R.uniform(1.4, 3.2), R.uniform(1.2, 3.0), R.uniform(1.4, 3), s_ * R.uniform(20.4, 25.5), -1.6, 12 + R.uniform(-5, 5), 'stone', R.uniform(0, 3), s_) for _ in range(6)]
        [w.tube([(x, 22.0 - abs(x) * .12, 12.6), (x + .1, 20.4 - abs(x) * .12, 12.6)], .03, 'rubber', 5) and w.lathe([(0, .4), (.26, .3), (.3, 0), (0, -.3)], 'warm', 10).__setattr__('matrix_world', Matrix.Translation((x, 20.0 - abs(x) * .12, 12.6))) for x in (-8, 2, 9)]
    return w


def klang(quer, seed):
    """Klangschlucht: Windroehren in Rahmen am Weg, ueber der Strasse haengen Glocken am Traeger. Der Sturm spielt darauf."""
    w = Work(seed); R = w.r
    for s_ in (-1, 1):
        for q in range(2):
            z0 = 1.2 + q * 12 + R.uniform(0, 1.5); L = R.uniform(7.4, 9.2); H = R.uniform(10.5, 14); n = R.randrange(9, 13); zug = R.random() < .5
            for z in (z0, z0 + L): w.beam((s_ * 21.4, -2.2, z), (s_ * 20.7, H + .8, z), .5, .6, 'rust', .08); w.beam((s_ * 24.4, -2, z), (s_ * 21.0, H * .62, z), .3, .3, 'rust', .05); w.box(1.5, .8, 1.5, s_ * 21.4, -1.0, z, 'stone', .14)
            w.beam((s_ * 20.7, H + .5, z0 - .8), (s_ * 20.7, H + .5, z0 + L + .8), .6, .55, 'rust', .08); w.beam((s_ * 21.1, H * .3, z0), (s_ * 21.1, H * .3, z0 + L), .28, .28, 'iron', .04)
            for k in range(n): u = (k + .5) / n; l = H * (.34 + .52 * (u if zug else 1 - u)); z = z0 + .3 + u * (L - .6); r = .2 + .13 * (u if zug else 1 - u); m = R.choice(('brass', 'steel', 'brass', 'hull')); w.tube([(s_ * 20.7, H + .3, z), (s_ * 20.75, H - .5, z)], .035, 'rubber', 5); w.tube([(s_ * 20.75, H - .5, z), (s_ * (20.75 + R.uniform(-.12, .12)), H - .5 - l, z + R.uniform(-.1, .1))], r, m, 12); w.tube([(s_ * 20.75, H - .72, z), (s_ * 20.75, H - .88, z)], r * 1.18, 'iron', 12)
            w.lathe([(0, .7), (.62, .6), (.7, .1), (0, 0)], 'iron', 16).matrix_world = Matrix.Translation((s_ * 20.4, H * .3 + .3, z0 + L / 2)); lampe(w, s_ * 20.5, H * .55, z0, 'cool' if q else 'warm')
    if quer:
        for s_ in (-1, 1): w.tube([(s_ * 19.9, -2.4, 12), (s_ * 20.4, 12, 12), (s_ * 19.0, 25.5, 12)], [.8, .66, .42], 'rust', 12); w.beam((s_ * 20.2, 17, 12), (s_ * 13.6, 25.2, 12), .5, .5, 'rust', .06); w.box(2.6, 1.4, 2.8, s_ * 19.9, -1, 12, 'stone', .18)
        w.beam((-22.5, 25.8, 12), (22.5, 25.8, 12), .95, 1.2, 'rust', .1); [w.box(1.15, .18, 1.4, x, 25.8, 12, 'iron', .04) for x in range(-20, 21, 5)]
        for x, k in ((-13, 1.0), (-8.2, .72), (-3.6, 1.35), (2.4, .9), (7.2, 1.15), (12.6, .78)): y = 25.0 - .9; h = 2.9 * k; w.tube([(x, 25.4, 12), (x, y, 12)], .07, 'steel', 6); w.at(x, y - h, 12, R.uniform(-.14, .14), 0, R.uniform(-.1, .1)); w.lathe([(0, h), (.34 * k, h * .985), (.62 * k, h * .9), (.78 * k, h * .66), (.95 * k, h * .34), (1.32 * k, h * .06), (1.42 * k, 0), (1.3 * k, 0), (.84 * k, h * .34), (.6 * k, h * .8), (0, h * .86)], 'brass' if k != .9 else 'steel', 30); w.lathe([(.99 * k, h * .3), (1.04 * k, h * .3), (1.02 * k, h * .38), (.95 * k, h * .38)], 'iron', 30); w.tube([(0, h * .8, 0), (.1, .1, 0)], .06, 'iron', 6); w.lathe([(0, .3), (.2, .2), (.2, -.1), (0, -.2)], 'iron', 10); w.pop()
    return w


def krugkeller(seed):
    """Krugkeller: in Stein gefasste Nischen mit mannshohen Vorratskruegen, bleibt neben der Fahrbahn."""
    w = Work(seed); R = w.r
    for s_ in (-1, 1):
        for z in (0, 12): w.box(1.5, 9.2, 1.9, s_ * 19.2, 3.6, z + 1.0, 'clay', .16, top=.86); w.box(2.0, .7, 2.5, s_ * 19.0, 8.2, z + 1.0, 'stone', .12); w.box(1.9, 1.1, 2.4, s_ * 19.0, -.6, z + 1.0, 'stone', .14); lampe(w, s_ * 18.2, 5.6, z + 1.0, 'warm', .5)
        w.box(2.2, .8, 24, s_ * 19.6, -.7, 12, 'stone', .12)
        for z in (3.4, 5.7, 8.1, 10.5, 15.2, 17.8, 20.3, 22.6):
            k = R.uniform(1.0, 1.45); f = R.choice(('clay', 'clay', 'plaster', 'stone', 'rust')); w.lathe([(0, 0), (.55 * k, .02), (1.02 * k, .9 * k), (1.08 * k, 1.7 * k), (.8 * k, 2.55 * k), (.44 * k, 2.95 * k), (.46 * k, 3.2 * k), (.62 * k, 3.3 * k), (.4 * k, 3.34 * k), (.34 * k, 2.9 * k), (0, 2.8 * k)], f, 26, mod=lambda a, i: 1 + .012 * math.sin(a * 3 + z)).matrix_world = Matrix.Translation((s_ * (19.6 + R.uniform(-.1, .3)), -.35, z)); w.lathe([(1.07 * k, 1.5 * k), (1.13 * k, 1.56 * k), (1.13 * k, 1.7 * k), (1.08 * k, 1.76 * k)], R.choice(('teal', 'red', 'ochre', 'iron')), 26).matrix_world = Matrix.Translation((s_ * 19.6, -.35, z))
            if R.random() < .6: gassen.krug(w, s_ * 18.4, -.3, z + R.uniform(.9, 1.3), R.uniform(.7, 1.2), R.choice(('clay', 'brass', 'plaster')))
        rohr(w, [(s_ * 19.9, 6.6, 0), (s_ * 19.9, 6.6, 24)], .24, 'brass', 10, 5); [w.tube([(s_ * 19.8, 6.5, z), (s_ * 19.4, 5.0, z)], .07, 'brass', 7) for z in (4.6, 9.3, 16.5, 21.4)]
    return w


def sturmkeller(seed):
    """Sturmkeller: Schutztueren in Stahlrahmen, Luftschaechte, Schlafnischen, bleibt neben der Fahrbahn."""
    w = Work(seed); R = w.r
    for s_ in (-1, 1):
        for z in (.6, 8.6, 16.6): w.box(1.1, 9.6, 1.0, s_ * 19.3, 3.7, z, 'red' if s_ > 0 else 'iron', .1); w.box(1.5, .5, 1.5, s_ * 19.2, 8.2, z, 'iron', .06); w.box(1.4, .7, 1.4, s_ * 19.2, -.7, z, 'iron', .06); [w.box(.12, .26, .26, s_ * 18.72, y, z, 'steel', .05) for y in (1, 3, 5, 7)]
        for z, art in ((4.6, R.randrange(3)), (12.6, R.randrange(3)), (20.4, R.randrange(3))):
            if art == 0:  # runde Schutztuer
                w.lathe([(0, .5), (.5, .46), (2.4, .4), (2.7, .2), (2.7, 0), (0, 0)], 'hull', 40).matrix_world = Matrix.Translation((s_ * 19.9, 2.4, z)) @ Matrix.Rotation(s_ * PI / 2, 4, 'Z'); w.lathe([(2.75, -.2), (3.2, -.2), (3.2, .5), (2.75, .5)], 'ochre', 40).matrix_world = Matrix.Translation((s_ * 19.8, 2.4, z)) @ Matrix.Rotation(s_ * PI / 2, 4, 'Z'); rad(w, s_ * 19.2, 2.4, z, 1.0, PI / 2, 'red'); [w.box(.4, .34, 1.1, s_ * 19.25, 2.4 + 2.0 * math.sin(a), z + 2.0 * math.cos(a), 'steel', .05, rx=-a + PI / 2) for a in (k * PI / 3 + .3 for k in range(6))]
            elif art == 1:  # Schlafnischen mit Decken
                for y in (0, 2.3, 4.6): w.box(1.7, .16, 5.6, s_ * 19.7, y, z, 'iron', .04); w.box(1.4, .3, 5.0, s_ * 19.7, y + .22, z, R.choice(('cloth', 'cloth2', 'teal')), .12); gassen.sack(w, s_ * 19.6, y + .3, z - 2.0, .8, 'cloth2'); w.tube([(s_ * 18.9, y + .7, z - 2.6), (s_ * 18.9, y + .7, z + 1.4)], .05, 'steel', 6)
                leiter(w, s_ * 18.75, -.6, 6.4, z + 2.4)
            else:  # Luftschacht mit Lamellen
                w.box(1.6, 5.4, 5.4, s_ * 20.0, 2.6, z, 'hull2', .12); [w.box(.5, .1, 4.6, s_ * 19.15, .7 + k * .48, z, 'steel', .02, rz=s_ * .5) for k in range(9)]; w.box(.3, .5, 5.0, s_ * 19.15, 5.5, z, 'ochre', .05); lampe(w, s_ * 18.9, 6.3, z, 'cool', .8)
            lampe(w, s_ * 18.7, 7.0, z - 3.0, 'warm', .5)
        for y, r, m in ((7.2, .4, 'hull'), (6.2, .2, 'brass')): rohr(w, [(s_ * 20.1, y, 0), (s_ * 20.1, y, 24)], r, m, 11, 5)
    return w


def erzgang(seed):
    """Erzgang: Loren auf einem Gleis neben der Fahrbahn, Stempel, Adern mit Lampen, bleibt neben der Fahrbahn."""
    w = Work(seed); R = w.r
    for s_ in (-1, 1):
        for z in (1.2, 7.2, 13.2, 19.2): w.tube([(s_ * 18.9, -1.4, z), (s_ * 19.0, 4, z), (s_ * 19.4, 8.6, z)], [.42, .36, .3], 'rust', 9); w.beam((s_ * 18.9, 6, z), (s_ * 20.8, 8.8, z), .3, .3, 'rust', .05); w.box(1.2, .6, 1.2, s_ * 18.9, -.7, z, 'stone', .12); lampe(w, s_ * 18.4, 5.2, z + .5, 'warm', .4) if z in (1.2, 13.2) else None
        [w.box(1.7, .14, .34, s_ * 19.9, -.62, .5 + k * 1.1, 'rust', .03) for k in range(22)]; [w.box(.12, .22, 24, s_ * (19.9 + e), -.44, 12, 'steel', .02) for e in (-.55, .55)]
        z = 3.0 + (s_ > 0) * 3
        while z < 21:
            if R.random() < .8:
                w.at(s_ * 19.9, .25, z); w.slab([(-.62, -.3), (.62, -.3), (.95, 1.15), (-.95, 1.15)], 2.5, R.choice(('iron', 'rust', 'hull2')), .08); [w.box(1.95, .14, 2.6, 0, 1.12, 0, 'iron', .03)]; [w.lathe([(0, -.1), (.34, -.1), (.34, .1), (0, .1)], 'steel', 14).__setattr__('matrix_world', w.m[-1] @ Matrix.Translation((ex, -.42, ez)) @ Matrix.Rotation(PI / 2, 4, 'Z')) for ex in (-.6, .6) for ez in (-.8, .8)]
                for _ in range(16): k = R.uniform(.25, .55); w.box(k * 1.3, k, k, R.uniform(-.7, .7), 1.2 + R.uniform(0, .35), R.uniform(-1, 1), R.choice(('rust', 'brass', 'stone', 'iron')), .07, rx=R.uniform(-1, 1), ry=R.uniform(0, 3))
                w.pop()
            z += R.uniform(3.4, 5.5)
        rohr(w, [(s_ * 20.2, 7.4, 0), (s_ * 20.2, 7.4, 24)], .32, 'rubber', 10, 6)
    return w


def quer(s_, x, y, z): return Matrix.Translation((s_ * x, y, z)) @ Matrix.Rotation(s_ * PI / 2, 4, 'Z')   # Drehteil, dessen Achse von der Wand zur Strasse zeigt


def rohrgang(geblaese, seed):
    """Rohrgang (Abkuerzung auf Boonta): Pumpwerk im Fels. Dicke Leitungen auf Sattelstuecken, Schieber, Messtafeln, Kabelpritsche, Pumpen oder ein Geblaese."""
    w = Work(seed); R = w.r
    for s_ in (-1, 1):
        w.box(2.4, .7, 24, s_ * 19.0, -.55, 12, 'stone', .1); w.box(.34, .5, 24, s_ * 17.75, -.1, 12, 'iron', .05); [w.box(.36, .52, 1.1, s_ * 17.75, -.1, z, 'ochre', .05) for z in (3, 9, 15, 21)]
        # Hauptleitung: Schuesse mit Flanschen und Schrauben, auf Sattelstuecken
        for y, x, r, m, sch in ((1.35, 19.2, .78, 'hull2', 6), (3.15, 19.6, .46, 'rust', 8), (4.35, 19.75, .24, 'brass', 7)):
            w.tube([(s_ * x, y, -.1), (s_ * x, y, 24.1)], r, m, 22)
            for i in range(sch):
                z = (i + .5) * 24 / sch; w.tube([(s_ * x, y, z - .16), (s_ * x, y, z + .16)], r * 1.24, 'iron', 22); w.tube([(s_ * x, y, z - .025), (s_ * x, y, z + .025)], r * 1.27, 'rubber', 22)
                if r > .4: [w.box(.09, .09, .44, s_ * x + r * 1.12 * math.cos(a), y + r * 1.12 * math.sin(a), z, 'steel', .02) for a in (k * PI / 6 for k in range(12))]
        for z in (1.6, 7.6, 13.6, 19.6): w.box(1.7, .9, .5, s_ * 19.2, .1, z, 'iron', .07, top=.72); w.box(.36, 6.6, .4, s_ * 20.2, 2.9, z, 'iron', .05); [w.box(.9, .16, .3, s_ * 19.9, y, z, 'iron', .03) for y in (2.55, 4.0)]
        # Kabelpritsche und Leuchten
        w.box(.9, .08, 24, s_ * 19.7, 5.55, 12, 'steel', .02); [w.box(.06, .2, 24, s_ * (19.7 + e), 5.62, 12, 'steel', .02) for e in (-.45, .45)]
        for k in range(7): x = 19.36 + k * .115; w.tube([(s_ * (x + .02 * math.sin(z * .9 + k)), 5.68 + .03 * math.sin(z * 1.3 + k * 2), z) for z in range(0, 25, 2)], R.uniform(.035, .062), R.choice(('rubber', 'rubber', 'red', 'teal')), 7)
        for z in (4.6, 12.6, 20.6): w.beam((s_ * 20.3, 7.0, z), (s_ * 18.5, 6.75, z), .14, .14, 'iron', .02); lampe(w, s_ * 18.5, 6.5, z, 'cool' if geblaese else 'warm', .7)
        # Abgang mit Schieber und Handrad
        for z in ((5.2, 16.8) if s_ > 0 else (10.6,)):
            rohr(w, [(s_ * 19.2, 1.9, z), (s_ * 18.75, 3.3, z), (s_ * 18.75, 5.0, z), (s_ * 20.4, 5.0, z)], .3, 'red', 14, 0); w.lathe([(0, -.55), (.5, -.55), (.56, -.4), (.56, .4), (.5, .55), (0, .55)], 'iron', 24).matrix_world = Matrix.Translation((s_ * 18.75, 3.9, z)); rad(w, s_ * 18.05, 3.9, z, .62, PI / 2, 'ochre')
        # Messtafel
        z = 13.0 if s_ > 0 else 4.4; w.box(.5, 2.3, 2.9, s_ * 18.65, 2.5, z, 'teal', .08); w.box(.12, 2.6, 3.2, s_ * 18.94, 2.5, z, 'iron', .05)
        for i in range(6): w.lathe([(0, 0), (.3, 0), (.34, .05), (.34, .12), (.28, .1), (0, .1)], 'steel', 22).matrix_world = quer(-s_, -18.4, 2.05 + .9 * (i // 3), z - .9 + .9 * (i % 3)); w.box(.03, .3, .035, s_ * 18.27, 2.12 + .9 * (i // 3), z - .9 + .9 * (i % 3), 'red', .005, rx=R.uniform(-1.2, 1.2))
        [w.box(.1, .16, .16, s_ * 18.36, 1.55, z - 1.1 + k * .36, m, .02) for k, m in enumerate(('warm', 'red', 'cool', 'warm', 'ochre', 'steel', 'warm'))]
        if geblaese == (s_ > 0):  # grosses Geblaese hinter Gitter
            z = 9.4; w.lathe([(2.2, -.9), (2.75, -.9), (2.9, -.6), (2.9, .5), (2.62, .72), (2.3, .72), (2.2, .4)], 'hull', 48).matrix_world = quer(-s_, -19.6, 3.4, z); w.lathe([(0, .5), (.42, .46), (.62, .2), (.62, -.6), (0, -.6)], 'red', 28).matrix_world = quer(-s_, -19.6, 3.4, z)
            for k in range(9):
                a = k * 2 * PI / 9; w.at(s_ * 19.6, 3.4, z, a, 0, 0); w.box(.1, 1.7, .95, 0, 1.35, 0, 'steel', .03, ry=.62 * s_, top=.7); w.pop()
            for r in (.8, 1.35, 1.9): w.tube([(s_ * 18.86, 3.4 + r * math.sin(a), z + r * math.cos(a)) for a in (k * PI / 18 for k in range(37))], .035, 'steel', 6, False)
            [w.beam((s_ * 18.86, 3.4 + .5 * math.sin(a), z + .5 * math.cos(a)), (s_ * 18.86, 3.4 + 2.5 * math.sin(a), z + 2.5 * math.cos(a)), .05, .05, 'steel', .01) for a in (k * PI / 6 for k in range(12))]
        else:  # Pumpensatz auf Rahmen
            for z in ((15.4, 20.0) if s_ < 0 else (8.8,)):
                w.box(1.5, .3, 3.6, s_ * 18.8, -.05, z, 'iron', .06); w.tube([(s_ * 18.8, .95, z - 1.5), (s_ * 18.8, .95, z + .2)], .62, 'teal', 26); [w.box(.09, 1.5, 1.4, s_ * 18.8 + .66 * math.cos(a), .95 + .66 * math.sin(a), z - .65, 'teal', .01, rz=a - PI / 2) if False else w.beam((s_ * 18.8 + .6 * math.cos(a), .95 + .6 * math.sin(a), z - 1.35), (s_ * 18.8 + .6 * math.cos(a), .95 + .6 * math.sin(a), z + .05), .16, .05, 'teal', .01) for a in (k * PI / 10 for k in range(20))]
                w.tube([(s_ * 18.8, .95, z + .2), (s_ * 18.8, .95, z + .75)], .2, 'steel', 16); w.lathe([(0, -.34), (.7, -.34), (.95, -.18), (.95, .18), (.7, .34), (0, .34)], 'hull', 30).matrix_world = Matrix.Translation((s_ * 18.8, .95, z + 1.05)) @ Matrix.Rotation(PI / 2, 4, 'X'); rohr(w, [(s_ * 18.8, 1.5, z + 1.05), (s_ * 18.8, 2.5, z + 1.05), (s_ * 19.6, 2.9, z + 1.05)], .22, 'brass', 12, 0)
    return w


def zahnrad(w, s_, x, y, z, r, b, zaehne, mat='iron', speichen=6, phase=0.0):
    """Zahnrad flach vor der Wand: Kranz, einzeln gefraeste Zaehne, Nabe, Speichen."""
    w.lathe([(r * .82, -b / 2), (r * .97, -b / 2), (r * .97, b / 2), (r * .82, b / 2)], mat, max(36, zaehne * 2)).matrix_world = quer(-s_, -x, y, z); w.lathe([(0, -b * .8), (r * .2, -b * .8), (r * .22, -b * .5), (r * .22, b * .5), (r * .2, b * .8), (0, b * .8)], 'steel', 26).matrix_world = quer(-s_, -x, y, z)
    for k in range(zaehne):
        a = phase + k * 2 * PI / zaehne; w.at(s_ * x, y, z, a, 0, 0); w.box(b * .94, r * .15, 2 * PI * r / zaehne * .52, 0, r * 1.03, 0, mat, .02, top=.66); w.pop()
    for k in range(speichen): a = phase + k * 2 * PI / speichen; w.at(s_ * x, y, z, a, 0, 0); w.box(b * .5, r * .64, r * .13, 0, r * .52, 0, mat, .04, top=.72); w.pop()


def muehlgang(pochwerk, seed):
    """Muehlgang (Abkuerzung auf der Arena): stillgelegtes Mahlwerk. Zahnraeder an der Wand, Laufsteine, Riemen, oder ein Pochwerk mit Eisenstempeln."""
    w = Work(seed); R = w.r
    for s_ in (-1, 1):
        w.box(2.6, .8, 24, s_ * 19.2, -.6, 12, 'stone', .12)
        for z in (.8, 8.8, 16.8): w.box(.62, 8.4, .7, s_ * 19.9, 3.4, z, 'rust', .07); w.box(1.1, .5, 1.1, s_ * 19.8, 7.7, z, 'iron', .06); w.box(1.1, .7, 1.2, s_ * 19.8, -.3, z, 'iron', .07); [w.box(.7, .2, .78, s_ * 19.9, y, z, 'iron', .03) for y in (1.6, 4.6)]; lampe(w, s_ * 18.9, 6.6, z + .9, 'warm', .55)
        w.beam((s_ * 19.9, 7.5, -.1), (s_ * 19.9, 7.5, 24.1), .5, .6, 'rust', .07)
        if pochwerk == (s_ > 0):  # Pochwerk: Nockenwelle hebt schwere Stempel ueber Steintroegen
            w.tube([(s_ * 19.2, 4.9, .4), (s_ * 19.2, 4.9, 23.6)], .3, 'steel', 18); zahnrad(w, s_, 18.55, 4.9, 12.6, 1.75, .4, 26, 'iron', 6, .05); zahnrad(w, s_, 18.55, 2.35, 13.9, .98, .4, 15, 'brass', 5, .12)
            for i in range(9):
                z = 2.0 + i * 1.12 if i < 5 else 11.9 + i * 1.12
                if abs(z - 12.8) < 2.3 or z > 23: continue
                h = .9 * R.random(); w.box(.42, 5.4, .46, s_ * 18.85, 3.9 + h, z, 'rust', .05); w.box(.66, 1.3, .72, s_ * 18.85, .95 + h, z, 'iron', .07); w.box(.7, .2, .76, s_ * 18.85, 1.7 + h, z, 'steel', .03); w.lathe([(0, -.2), (.34, -.2), (.34, .2), (0, .2)], 'brass', 16).matrix_world = Matrix.Translation((s_ * 19.2, 4.9, z)) @ Matrix.Rotation(PI / 2, 4, 'X'); w.at(s_ * 19.2, 4.9, z, 0, 0, i * 1.1); w.box(.95, .22, .3, .3, 0, 0, 'steel', .04); w.pop()
                w.box(1.35, .95, 1.0, s_ * 18.85, -.05, z, 'stone', .09); w.box(.95, .1, .68, s_ * 18.85, .42, z, 'soot', .02)
        else:  # Raederzug und Laufsteine
            for x, y, z, r, b, n, m in ((18.7, 3.5, 6.2, 2.5, .46, 34, 'iron'), (18.7, 5.6, 9.36, 1.24, .46, 17, 'brass'), (19.4, 5.6, 9.36, .8, .3, 12, 'steel')): zahnrad(w, s_, x, y, z, r, b, n, m, 6 if r > 1 else 4, .09 * n % .2)
            for y, z in ((3.5, 6.2), (5.6, 9.36)): w.tube([(s_ * 18.1, y, z), (s_ * 20.6, y, z)], .2, 'steel', 16); w.box(.5, .9, .9, s_ * 19.7, y, z, 'iron', .07)
            # Flachriemen zur Scheibe des Mahlgangs
            for e in (-1, 1): w.beam((s_ * 19.4, 5.6 + .78 * (1 if e > 0 else -.55), 9.6), (s_ * 19.4, 4.3 + 1.1 * (1 if e > 0 else -.9), 17.6), .46, .05, 'rubber', .01)
            w.lathe([(0, -.3), (.95, -.3), (1.12, -.26), (1.12, .26), (.95, .3), (0, .3)], 'rust', 34).matrix_world = quer(-s_, -19.4, 4.3, 18.0); w.tube([(s_ * 18.3, 4.3, 18.0), (s_ * 20.5, 4.3, 18.0)], .17, 'steel', 14)
            for z, r, kipp in ((13.6, 1.55, .16), (19.4, 1.5, .0), (22.2, 1.35, .2)):  # Laufsteine mit Schaerfe und Eisenreif
                w.lathe([(.24, -.26), (r * .96, -.26), (r, -.2), (r, .2), (r * .96, .26), (.24, .26)], 'stone', 44, mod=lambda a, i: 1 + .012 * math.sin(a * 7)).matrix_world = Matrix.Translation((s_ * (18.75 + kipp), r - .22, z)) @ Matrix.Rotation(s_ * (PI / 2 - kipp), 4, 'Z'); w.lathe([(r * 1.0, -.13), (r * 1.03, -.13), (r * 1.03, .13), (r * 1.0, .13)], 'iron', 44).matrix_world = Matrix.Translation((s_ * (18.75 + kipp), r - .22, z)) @ Matrix.Rotation(s_ * (PI / 2 - kipp), 4, 'Z')
                [w.beam(tuple(Matrix.Translation((s_ * (18.75 + kipp), r - .22, z)) @ Matrix.Rotation(s_ * (PI / 2 - kipp), 4, 'Z') @ V((.3 * math.cos(a), .27, .3 * math.sin(a)))), tuple(Matrix.Translation((s_ * (18.75 + kipp), r - .22, z)) @ Matrix.Rotation(s_ * (PI / 2 - kipp), 4, 'Z') @ V((r * .93 * math.cos(a + .3), .27, r * .93 * math.sin(a + .3)))), .05, .05, 'soot', 0) for a in (k * PI / 7 for k in range(14))]
            for _ in range(7): gassen.sack(w, s_ * R.uniform(18.0, 18.7), -.2, R.uniform(10.4, 12.2), R.uniform(.8, 1.15), R.choice(('cloth2', 'cloth2', 'clay')))
        w.tube([(s_ * 20.4, 6.4, 0), (s_ * 20.4, 6.4, 24)], .16, 'brass', 10)
    return w


KIT = {'rohr_a': lambda: rohrgang(False, 771), 'rohr_b': lambda: rohrgang(True, 772), 'muehl_a': lambda: muehlgang(False, 781), 'muehl_b': lambda: muehlgang(True, 782), 'ladefeld': ladefeld, 'foerder_a': lambda: foerder(False, 701), 'foerder_b': lambda: foerder(True, 702), 'markt_a': lambda: markt(False, 711), 'markt_b': lambda: markt(True, 712), 'markt_c': lambda: markt(False, 713), 'muschel_a': lambda: muschel(False, 721), 'muschel_b': lambda: muschel(True, 722), 'muschel_c': lambda: muschel(False, 724),
       'klang_a': lambda: klang(False, 731), 'klang_b': lambda: klang(True, 732), 'krug_a': lambda: krugkeller(741), 'krug_b': lambda: krugkeller(742), 'keller_a': lambda: sturmkeller(751), 'keller_b': lambda: sturmkeller(752), 'erz_a': lambda: erzgang(761), 'erz_b': lambda: erzgang(762),
       'kiel_a': lambda: kiel(False, 501), 'kiel_b': lambda: kiel(True, 502), 'kiel_c': lambda: kiel(False, 503), 'tank_a': lambda: tank(False, 511), 'tank_b': lambda: tank(True, 512), 'platten_a': lambda: platten(False, 521), 'platten_b': lambda: platten(True, 522),
       'aqua_a': lambda: aquaedukt(False, 531), 'aqua_b': lambda: aquaedukt(True, 532), 'saege_a': lambda: saege(False, 541), 'saege_b': lambda: saege(True, 542), 'gerber_a': lambda: gerber(False, 551), 'gerber_b': lambda: gerber(True, 552),
       'sturm_a': lambda: sturm(-1, 561), 'sturm_b': lambda: sturm(1, 562), 'segel': lambda: segel(571), 'rost_a': lambda: rostkran(False, 581), 'rost_b': lambda: rostkran(True, 582), 'rechen_a': lambda: rechen(-1, 591), 'rechen_b': lambda: rechen(1, 592)}
