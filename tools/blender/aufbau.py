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
            for k in range(n): w.box(B + (.8 if k == aus else 0) - R.uniform(0, .2), H * (1 if k != aus else .86), L / n - .11, s_ * (x - (.5 if k == aus else 0)), H / 2 - 1.6, z + (k + .5) * L / n, 'stone' if k % 3 else 'clay', .09, ry=R.uniform(-.015, .015))
            if R.random() < .5: w.at(s_ * x, H - 1.6, z + L / 2, 0, R.uniform(-.4, .4), 0); w.box(B * .7, 1.5, L * .55, 0, .75, 0, 'clay', .12); w.pop()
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
    x0, x1 = (20.4, 29) if s_ > 0 else (-29, -20.4); gassen.wehe(w, x0, x1, 0, 24, 4.6, seed)
    for z in (4, 13, 20): w.box(.7, 3.2, .7, -s_ * 19.6, .1, z, 'rust', .08, top=.8); lampe(w, -s_ * 19.6, 1.9, z, 'warm', .4)
    lampe(w, s_ * 20.2, 12.2, 12, 'cool', .6); return w


KIT = {'kiel_a': lambda: kiel(False, 501), 'kiel_b': lambda: kiel(True, 502), 'kiel_c': lambda: kiel(False, 503), 'tank_a': lambda: tank(False, 511), 'tank_b': lambda: tank(True, 512), 'platten_a': lambda: platten(False, 521), 'platten_b': lambda: platten(True, 522),
       'aqua_a': lambda: aquaedukt(False, 531), 'aqua_b': lambda: aquaedukt(True, 532), 'saege_a': lambda: saege(False, 541), 'saege_b': lambda: saege(True, 542), 'gerber_a': lambda: gerber(False, 551), 'gerber_b': lambda: gerber(True, 552),
       'sturm_a': lambda: sturm(-1, 561), 'sturm_b': lambda: sturm(1, 562), 'segel': lambda: segel(571), 'rost_a': lambda: rostkran(False, 581), 'rost_b': lambda: rostkran(True, 582), 'rechen_a': lambda: rechen(-1, 591), 'rechen_b': lambda: rechen(1, 592)}
