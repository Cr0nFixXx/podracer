# Was am Strassenrand der Wueste steht (29.12.2026, Runde 8 zu Issue #33): Abzweigweiser, Lichtmasten, Randstuecke. Vorher standen dort die Pfeiltafel, der
# Flutlichtmast und die Leitplanke des Gefaengnismonds. Alles eigene Entwuerfe, je Strecke aus dem Stoff, von dem sie erzaehlt:
#   Boonta-Kessel  Teile des gestrandeten Erzfrachters      Arena  Kalkstein, Kupfer, Tuch      Duenenpass  gebogene Rippen, Segel, Seile
# Wird von tatooine.py geladen (`bind`), Aufruf und Format wie dort. Masse:
#   weiser_*  Fuss bei y = 0, Mitte des Pfeils bei y = 9, zeigt nach +x und ist von beiden Seiten lesbar (fuer links wird er umgedreht)
#   mast_*    21 m hoch, der Kopf schaut nach +z und nach unten
#   rand_*    4 m lang (z -2 .. 2), +x zeigt von der Strasse weg, hoechstens 1,4 m hoch
import math
from mathutils import Matrix, Vector as V

PI = math.pi


def bind(g):
    for k in ('Work', 'ngon', 'aufbau'): globals()[k] = g[k]


def put(o, x, y, z, rx=0.0, rz=0.0, ry=0.0): o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z'); return o


def ring(w, r, d, x, y, z, mat='iron', rx=PI / 2, rz=0.0, n=40): return put(w.lathe([(r - d, -d), (r, -d * 1.2), (r + d, -d), (r + d, d), (r, d * 1.2), (r - d, d), (r - d, -d)], mat, n), x, y, z, rx, rz)


def strahler(w, x, y, z, r, neig, licht='cool', rippen=9, blech='hull2'):
    """Lampe aus einem Triebwerkseinlauf: Topf, gekaemmte Kuehlrippen, Glas mit Kreuz davor. Schaut nach +z, um `neig` nach unten."""
    w.at(x, y, z, neig, 0, 0)
    put(w.lathe([(.0, -1.25 * r), (.34 * r, -1.2 * r), (.62 * r, -.8 * r), (.94 * r, -.2 * r), (1.04 * r, .18 * r), (1.1 * r, .2 * r), (1.1 * r, .32 * r), (.93 * r, .3 * r), (.86 * r, .04 * r)], blech, 34), 0, 0, 0, PI / 2).matrix_world = w.m[-1] @ Matrix.Rotation(PI / 2, 4, 'X')
    w.lathe([(.88 * r, .06 * r), (.5 * r, .13 * r), (0, .16 * r)], licht, 30).matrix_world = w.m[-1] @ Matrix.Rotation(PI / 2, 4, 'X')
    for k in range(rippen): a = k / rippen * 2 * PI; w.box(.05 * r, .22 * r, .8 * r, .88 * r * math.cos(a), .88 * r * math.sin(a), -.5 * r, 'iron', .01, rz=a - PI / 2)
    for a in (.4, .4 + PI / 2): w.beam((-1.04 * r * math.cos(a), -1.04 * r * math.sin(a), .34 * r), (1.04 * r * math.cos(a), 1.04 * r * math.sin(a), .34 * r), .06 * r, None, 'steel', .01)
    for e in (-1, 1): w.tube([(e * 1.12 * r, 0, -.1 * r), (e * 1.3 * r, .5 * r, -.3 * r), (e * .5 * r, 1.35 * r, -.4 * r), (0, 1.45 * r, -.4 * r)], .07 * r, 'iron', 8)
    w.pop()


def stein(w, b, h, l, x, y, z, mat='stone', ry=0.0, k=.42):
    """Rohblock wie an den Bruecken, aber fein genug fuer kleine Steine: gross gerechnet und verkleinert. y = Unterkante."""
    w.at(x, y, z, 0, ry, 0, k); aufbau.bruchstein(w, b / k, h / k, l / k, 0, 0, 0, mat); w.pop()


def halde(w, r, n, mat='stone', big=1.2):
    """Steine, die einen Fuss beschweren."""
    for k in range(n):
        a, q, s = k * 2.4 + w.r.uniform(-.3, .3), r * math.sqrt((k + .6) / n), big * w.r.uniform(.45, 1); stein(w, s * 1.2, s * .8, s, q * math.cos(a), -s * .34, q * math.sin(a), mat, w.r.uniform(0, 3))


# ---------------------------------------------------------------- Boonta-Kessel: aus dem Wrack
def weiser_boonta():
    """Ein Leitwerk des Frachters auf zwei Rumpfspanten. Der Pfeil ist die Flosse selbst, Licht faellt durch herausgeschnittene Keile."""
    w = Work(701); R = w.r
    ring(w, 2.5, .34, -.4, .25, 0, 'iron', .22, .12); ring(w, 1.7, .22, -.4, .62, 0, 'rust', .22, .12); w.junk(-2.6, 2.4, -1.6, 1.6, .1, 9, ('iron', 'rust', 'hull2', 'steel'), 1.0)
    for e in (-1, 1):  # die Spanten, unten gespreizt
        p = [(-2.0, -.6, e * 1.5), (-1.7, 2.4, e * 1.25), (-1.0, 5.2, e * .95), (-.2, 7.6, e * .72), (.2, 9.6, e * .62)]; q = [(x + .75 - i * .1, y, z) for i, (x, y, z) in enumerate(p)]; w.tube(p, .15, 'iron', 9); w.tube(q, .19, 'iron', 9)
        for i in range(4): w.web(p[i], q[i], q[i + 1], p[i + 1], .1, .2, 'hull2' if i % 2 else 'rust')
    for y, x in ((1.6, -1.5), (3.9, -1.05), (6.4, -.35)): w.beam((x, y, -1.3), (x, y, 1.3), .16, .26, 'steel', .02)
    w.tube([(-1.6, 1.2, -1.3), (-.6, 5.6, .9)], .06, 'steel', 6); w.tube([(-1.6, 1.2, 1.3), (-.6, 5.6, -.9)], .06, 'steel', 6)
    # die Flosse: Wurzel links, Spitze rechts, von beiden Seiten gleich
    secs = []
    for x, h, t, c in ((-6.6, 1.5, .34, 9.5), (-5.9, 1.95, .5, 9.35), (-3.6, 1.98, .56, 9.15), (-.8, 1.7, .5, 9.05), (2.2, 1.34, .4, 9.0), (4.7, .92, .28, 9.0), (6.4, .5, .18, 9.0), (7.3, .16, .08, 9.0)): secs.append([(x - .55 * (y - c) * 0, y, z) for y, z in ngon(h, t, 14, 2.5, PI / 14, c, 0)])
    w.loft(secs, 'hull', .9, .03, tints=('hull', 'hull2', 'ochre'), gap=.07, deep=.05)
    for x, h, s_ in ((-4.6, 1.25, .34), (-2.4, 1.18, .36), (-.2, 1.02, .38), (2.0, .8, .4)):  # Lichtkeile, durch das Blech geschnitten
        for e in (-1, 1): w.slab([(x, 0), (x + s_, 0), (x + s_ - h * .62, e * h), (x - h * .62, e * h)][::e], 1.12 - .06 * (x + 5), 'warm', 0, Matrix.Translation((0, 9.1, 0))); w.slab([(x - .1, -.02 * e), (x, -.02 * e), (x - h * .66, e * h * 1.05), (x - .1 - h * .66, e * h * 1.05)][::e], 1.2 - .06 * (x + 5), 'iron', .01, Matrix.Translation((0, 9.1, 0)))
    w.tube([(-6.4, 11.1, 0), (-3.4, 11.25, 0), (0, 10.75, 0), (3.6, 10.15, 0), (6.9, 9.35, 0)], .09, 'steel', 7); [w.box(.34, .16, .2, x, y, 0, 'warm', .02) for x, y in ((-5, 11.32), (-1.7, 11.14), (1.8, 10.6), (5.2, 9.9))]
    # abgerissener Holm, Gegengewicht an der Kette, Abspannung
    for k in range(4): w.tube([(-6.5, 8.6 + k * .52, .1 * (k % 2)), (-7.2 - R.uniform(0, .5), 8.5 + k * .55, .16)], .05, 'steel', 5)
    w.rope((-5.6, 7.5, 0), (-5.7, 4.0, .1), 0, .05, 'steel', 4); ring(w, .72, .16, -5.7, 3.2, .1, 'brass', PI / 2, .3, 26); put(w.lathe([(0, -.3), (.42, -.3), (.42, .3), (0, .3)], 'iron', 18), -5.7, 3.2, .1, PI / 2)
    for a, b in (((-5.8, 8.6, 0), (-6.4, .1, -3.4)), ((4.4, 8.4, 0), (4.6, .1, 3.0))): w.rope(a, b, .25, .045, 'steel', 8); w.box(.5, .7, .5, b[0], .05, b[2], 'iron', .05, .3)
    w.tube([(-.5, 7.9, .7), (-1.4, 6.0, 1.2), (-1.9, 3.4, 1.5), (-2.6, .5, 1.9), (-3.6, .1, 2.6)], .07, 'rubber', 7); w.box(.9, 1.2, .6, -1.5, 3.1, 1.75, 'red', .05); w.box(.5, .34, .06, -1.5, 3.3, 2.07, 'cool', .01); return w


def mast_boonta():
    """Bohrgestaenge als Mast, oben drei Triebwerkseinlaeufe als Lampen."""
    w = Work(711); halde(w, 2.1, 7, 'stone', 1.1); w.lathe([(1.5, -.8), (1.5, .5), (1.2, .75), (.7, .85)], 'hull2', 12, bevel=.05)
    prof = [];
    for k in range(6): y = .8 + k * 3.1; prof += [(.34, y), (.34, y + 2.62), (.5, y + 2.7), (.5, y + 3.0), (.34, y + 3.08)]
    w.lathe(prof, 'rust', 22); [w.lathe([(.36, 2.2 + k * 3.1), (.37, 2.2 + k * 3.1), (.37, 2.6 + k * 3.1), (.36, 2.6 + k * 3.1)], 'ochre', 22) for k in range(0, 6, 2)]
    aufbau.leiter(w, -.62, .8, 18.0, 0)
    for k in range(3): a = k * 2.1 + .5; w.rope((.3 * math.cos(a), 16.4, .3 * math.sin(a)), (6.2 * math.cos(a), 0, 6.2 * math.sin(a)), .5, .045, 'steel', 12); w.box(.6, .9, .6, 6.2 * math.cos(a), 0, 6.2 * math.sin(a), 'iron', .06, .3, a)
    w.lathe([(.4, 18.1), (1.5, 18.1), (1.55, 18.2), (1.5, 18.32), (.4, 18.32)], 'iron', 26); [w.tube([(1.45 * math.cos(a), 18.3, 1.45 * math.sin(a)), (1.45 * math.cos(a), 19.35, 1.45 * math.sin(a))], .04, 'steel', 5) for a in (k / 9 * 2 * PI for k in range(9))]; ring(w, 1.46, .05, 0, 19.36, 0, 'steel', 0, 0, 30)
    w.beam((-2.4, 20.2, .3), (2.4, 20.2, .3), .34, .5, 'iron', .05); w.tube([(0, 18.4, 0), (0, 20.9, 0)], .26, 'iron', 10); w.tube([(0, 21, 0), (0, 23.8, -.2)], .05, 'steel', 5)
    for x, r, n in ((-1.75, .86, .62), (0, 1.02, .5), (1.75, .86, .62)): strahler(w, x, 20.3, .95, r, n)
    w.tube([(-.5, 18.6, .2), (-.8, 19.6, .3), (-1.7, 20.0, .1)], .07, 'rubber', 6); w.tube([(.45, 1.2, .3), (.44, 9, .3), (.44, 17.9, .3)], .06, 'rubber', 6); w.box(.8, 1.4, .5, 0, 2.3, .62, 'hull', .05); w.box(.4, .3, .05, 0, 2.6, .9, 'cool', .01); return w


def rand_boonta(licht, seed):
    """Rumpfbleche an kurzen Spanten, nach aussen gelehnt, geflickt."""
    w = Work(seed); R = w.r
    for z in (-1.9, .0, 1.9): p = [(.05, -.45, z), (.12, .35, z), (.34, .9, z), (.72, 1.26, z)]; w.tube(p, .07, 'iron', 7); w.tube([(x + .26, y - .03, z) for x, y, _ in p], .06, 'iron', 7); [w.beam(a, (a[0] + .26, a[1] - .03, a[2]), .05, .09, 'iron', .01) for a in p[1:]]
    z = -2.0
    while z < 1.9:
        L = min(R.uniform(.9, 1.7), 2.0 - z); m = R.choice(('hull', 'hull', 'hull2', 'rust', 'ochre')); d = R.uniform(-.03, .03)
        for (x0, y0), (x1, y1) in (((-.02, -.2), (.06, .42)), ((.06, .46), (.3, .93)), ((.31, .95), (.7, 1.28 + R.uniform(-.12, .04)))): aufbau.feld(w, [(x0 + d, y0, z + .02), (x1 + d, y1, z + .02), (x1 + d, y1, z + L - .03), (x0 + d, y0, z + L - .03)], .035, m, .008)
        for k in range(int(L / .22)): w.box(.03, .035, .035, .03 + d, .3, z + .14 + k * .22, 'steel', .006); w.box(.03, .035, .035, .23 + d, .84, z + .14 + k * .22, 'steel', .006)
        z += L
    w.tube([(.74, 1.3, -2), (.76, 1.32, 0), (.74, 1.29, 2)], .055, 'steel', 7); w.junk(.4, 1.1, -1.7, 1.7, -.15, 4, ('rust', 'iron', 'hull2'), .5)
    if licht: w.box(.16, .34, .7, .02, .62, .95, 'iron', .02, rz=-.42); w.box(.05, .2, .54, -.07, .6, .95, 'warm', .01, rz=-.42); w.tube([(.3, .5, .95), (.5, .2, .6), (.6, -.2, .2)], .03, 'rubber', 5)
    return w


# ---------------------------------------------------------------- Mos-Espa-Arena: Kalkstein, Kupfer, Tuch
def weiser_mosespa():
    """Steinerner Pfeil auf zwei Pfeilern, Kupferband im Stein, darunter Tuchbahnen und Oellampen."""
    w = Work(721); R = w.r; P = [(-6.6, -1.75), (-5.2, 0), (-6.6, 1.75), (2.9, 1.75), (2.9, 2.75), (7.2, 0), (2.9, -2.75), (2.9, -1.75)]
    for x in (-3.7, 1.7):
        stein(w, 2.7, .9, 2.5, x, -.35, 0); stein(w, 2.1, .7, 1.95, x + .05, .54, 0, 'plaster', .05); y = 1.23
        while y < 7.0: h = R.uniform(.75, 1.15); b = 1.35 - (y - 1.2) * .05; stein(w, b * R.uniform(.96, 1.05), h, b * .95, x + R.uniform(-.04, .04), y, 0, 'stone' if R.random() < .3 else 'plaster', R.uniform(-.05, .05)); y += h + .015
        for y in (2.9, 5.4): w.box(1.5, .14, 1.42, x, y, 0, 'brass', .03)
    k = lambda f, dx=0: [(x * f + dx, y * f) for x, y in P]; M = Matrix.Translation((0, 9, 0))
    w.slab(P, 1.25, 'plaster', .09, M); w.slab(k(.93, .02), 1.4, 'stone', .05, M); w.slab(k(.8, .05), 1.5, 'brass', .03, M); w.slab(k(.68, .08), 1.56, 'dark', .01, M)
    for x in (-3.6, -1.9, -.2, 1.5, 3.2):  # Licht hinter dem Kupfer: Kerben, die zur Spitze laufen
        for e in (-1, 1): w.slab([(x, 0), (x + .3, 0), (x + .3 - .62, e * .92), (x - .62, e * .92)][::e], 1.62, 'warm', 0, M)
    for x, y in ((-5.7, 1.4), (-5.7, -1.4), (2.3, 1.4), (2.3, -1.4), (3.4, 2.05), (3.4, -2.05), (6.3, 0)): put(w.lathe([(0, -.84), (.16, -.84), (.2, -.78), (.2, .78), (.16, .84), (0, .84)], 'iron', 12), x, 9 + y, 0, PI / 2)
    # Tuch zwischen den Pfeilern, Lampen, Seile
    for i, (x, m) in enumerate(((-2.55, 'cloth'), (-1.35, 'cloth2'), (-.15, 'cloth'))):
        L = 2.6 + .7 * (i % 2); n = 9; s = [V((x, 7.05 - L * t, .22 * math.sin(t * 4 + i) * t)) for t in (j / n for j in range(n + 1))]
        for a, b in zip(s, s[1:]): aufbau.feld(w, [(a.x - .52, a.y, a.z), (a.x + .52, a.y, a.z + .06 * math.sin(a.y * 3)), (b.x + .52, b.y, b.z + .06 * math.sin(b.y * 3)), (b.x - .52, b.y, b.z)], .03, m, 0)
        w.box(1.12, .07, .07, x, 7.05 - L, s[-1].z, 'brass', .01)
    w.beam((-3.6, 7.12, 0), (1.6, 7.12, 0), .12, .2, 'iron', .02)
    for x in (-6.0, 4.6): w.rope((x, 7.5, 0), (x, 6.2, 0), 0, .035, 'steel', 3); w.lathe([(0, 5.35), (.34, 5.45), (.5, 5.8), (.42, 6.1), (.3, 6.2)], 'clay', 22).matrix_world = Matrix.Translation((x, 0, 0)); w.lathe([(.36, 6.0), (.2, 6.12), (0, 6.16)], 'warm', 16).matrix_world = Matrix.Translation((x, 0, 0))
    halde(w, 3.4, 8, 'stone', .7); return w


def mast_mosespa():
    """Steinfuss, darauf ein Paar gebogener Traeger wie der Hals eines Krans, daran ein Kranz aus Tonlampen."""
    w = Work(731); y = -.6
    for h, b in ((1.1, 2.9), (1.0, 2.4), (.95, 2.0), (.95, 1.75), (.9, 1.55)): stein(w, b, h, b, 0, y, 0, 'plaster' if b < 2.5 else 'stone', w.r.uniform(-.08, .08)); y += h + .02
    A = [(0, 4.0, -.2), (0, 9.5, -.75), (0, 14.6, -.6), (0, 18.4, .5), (0, 20.6, 2.5), (0, 20.9, 4.4)]
    for e in (-1, 1): w.tube([(e * (.62 - i * .08), y0, z0) for i, (_, y0, z0) in enumerate(A)], .17, 'iron', 10)
    for i in range(15): t = i / 14 * 4.6; j = min(4, int(t)); f = t - j; a = V(A[j]).lerp(V(A[j + 1]), f); b = .62 - t * .08; w.beam((-b, a.y, a.z), (b, a.y, a.z), .1, .16, 'brass' if i % 3 == 0 else 'steel', .02)
    [w.tube([(e * .6, 4.2 + k * 3.4, -.3 - .1 * k), (-e * .52, 7.4 + k * 3.3, -.55 - .04 * k)], .05, 'steel', 5) for k in range(4) for e in (-1, 1)]
    ring(w, 1.5, .1, 0, 19.3, 3.6, 'brass', .25, 0, 36); [w.rope((0, 20.75, 3.5), (1.45 * math.cos(a), 19.35 - .35 * math.sin(a), 3.6 + 1.42 * math.sin(a)), 0, .03, 'steel', 3) for a in (k / 6 * 2 * PI for k in range(6))]
    for k in range(6):
        a = k / 6 * 2 * PI; x, y1, z = 1.45 * math.cos(a), 18.5 - .35 * math.sin(a), 3.6 + 1.42 * math.sin(a); w.rope((x, y1 + .8, z), (x, y1 + .4, z), 0, .03, 'steel', 2)
        w.lathe([(.12, .45), (.42, .38), (.6, .05), (.56, -.24), (.5, -.3)], 'clay', 24).matrix_world = Matrix.Translation((x, y1, z)); w.lathe([(.5, -.2), (.3, -.32), (0, -.36)], 'warm', 20).matrix_world = Matrix.Translation((x, y1, z))
    strahler(w, 0, 19.7, 5.0, .7, .7, 'warm', 7, 'brass'); w.tube([(.3, 4.2, .1), (.5, 10, -.5), (.35, 16, -.2), (.2, 20.2, 2.2), (0, 20.6, 4.2)], .05, 'rubber', 6); w.box(.7, 1.2, .5, 0, 2.7, 1.0, 'brass', .05); return w


def rand_mosespa(licht, seed):
    """Niedrige Mauer aus Kalksteinquadern mit Eisenklammern, davor angewehter Sand in den Fugen."""
    w = Work(seed); R = w.r; z = -2.0
    while z < 1.85:
        L = min(R.uniform(.7, 1.35), 2.0 - z); h = R.uniform(.72, 1.0); m = 'plaster' if R.random() < .7 else 'stone'; stein(w, .62, h, L - .04, .3, -.22, z + L / 2, m, R.uniform(-.05, .05))
        if R.random() < .62: h2 = R.uniform(.3, .44); stein(w, .56, h2, (L - .1) * R.uniform(.7, 1), .3 + R.uniform(-.04, .04), h - .215, z + L / 2, 'plaster', R.uniform(-.12, .12))
        if z > -1.9: w.box(.05, .09, .42, -.02, h * .55 - .1, z, 'iron', .01); w.box(.34, .05, .34, .3, min(h, .8) - .2, z, 'iron', .01)
        z += L
    if licht: w.lathe([(.0, 1.0), (.17, 1.02), (.26, 1.14), (.22, 1.27), (.15, 1.31)], 'clay', 18).matrix_world = Matrix.Translation((.3, .02, .7)); w.lathe([(.18, 1.23), (0, 1.3)], 'warm', 14).matrix_world = Matrix.Translation((.3, .02, .7)); w.box(.4, .08, .4, .3, .98, .7, 'brass', .02)
    halde_x = [(.75, -1.3), (.9, .3), (.8, 1.5)]; [stein(w, .34, .24, .4, x, -.1, q, 'stone', x * 7) for x, q in halde_x]; return w


# ---------------------------------------------------------------- Duenenpass: Rippen, Segel, Seile
def rippe_(w, pts, r0, r1, mat='hull2'):
    """Gebogene Rippe, unten dick, oben duenn, mit Baendern."""
    p = [V(q) for q in pts]; n = len(p) - 1
    for i, (a, b) in enumerate(zip(p, p[1:])): r = r0 + (r1 - r0) * i / n; w.tube([a, a.lerp(b, .5), b], r, mat, 11); d = (b - a).normalized(); w.tube([a - d * .1, a + d * .1], r * 1.32, 'brass' if i % 2 else 'iron', 11)


def weiser_dunepass():
    """Windfahne: ein Segel als Pfeil, im Lager auf einem vom Wind gebogenen Mast."""
    w = Work(741); R = w.r; halde(w, 2.6, 10, 'stone', 1.3)
    rippe_(w, [(-1.4, -.8, 0), (-1.75, 2.0, 0), (-1.55, 4.6, 0), (-.9, 6.6, 0), (0, 8.1, 0)], .42, .24); rippe_(w, [(-.2, -.6, 0), (-.75, 2.0, 0), (-.8, 4.5, 0), (-.45, 6.4, 0), (.15, 7.8, 0)], .26, .16)
    for y, a, b in ((1.4, -1.65, -.65), (3.3, -1.68, -.8), (5.2, -1.4, -.72), (6.7, -.86, -.4)): w.beam((a, y, 0), (b, y, 0), .14, .2, 'iron', .02)
    put(w.lathe([(0, 7.7), (.62, 7.75), (.66, 8.0), (.4, 8.1), (.4, 8.5), (.7, 8.56), (.74, 8.8), (0, 8.86)], 'brass', 28), .05, 0, 0); w.tube([(.05, 8.7, 0), (.05, 11.9, 0)], .11, 'iron', 9)
    # Rahmen des Segels: zwei Saiten zur Spitze, Querspanten, Tuch dazwischen
    T = V((7.3, 9.1, 0)); up = [V((-6.2, 11.5, 0)), V((-2.4, 11.0, 0)), V((1.6, 10.25, 0)), T]; lo = [V((-6.2, 6.9, 0)), V((-2.4, 7.35, 0)), V((1.6, 8.05, 0)), T]
    w.tube(up, .13, 'steel', 9); w.tube(lo, .13, 'steel', 9); w.tube([(-7.2, 9.15, 0), (7.6, 9.1, 0)], .12, 'iron', 9)
    n = 16
    def at(l, t): q = t * 3; i = min(2, int(q)); return l[i].lerp(l[i + 1], q - i)
    for i in range(n - 1):
        a, b = i / n, (i + 1) / n; m = 'cloth' if i in (2, 3, 7, 8, 12) else 'cloth2'
        for s_, l in ((1, up), (-1, lo)):
            for j in range(4):
                g = [(a, j / 4), (b, j / 4), (b, (j + 1) / 4), (a, (j + 1) / 4)]; q = []
                for t, v in g: p = V((at(l, t).x, 9.12, 0)).lerp(at(l, t), .04 + v * .93); bauch = .5 * math.sin(v * PI) * math.sin(min(1, t * 1.25) * PI) * (1 + .15 * math.sin(t * 40)); q.append((p.x, p.y, bauch * s_ + .05 * math.sin(t * 60 + v * 5)))
                aufbau.feld(w, q, .025, m, 0)
        if i % 3 == 0: w.tube([at(up, a), (at(up, a).x, 9.12, .3 * math.sin(a * PI)), at(lo, a)], .055, 'steel', 6)
    for x, r in ((-4.4, .5), (-1.6, .46), (1.1, .4), (3.6, .3), (5.6, .2)):  # Laternen auf der Achse, zur Spitze hin kleiner
        w.lathe([(r * .7, -r), (r, -r * .8), (r, r * .8), (r * .7, r)], 'iron', 8).matrix_world = Matrix.Translation((x, 9.12, 0)); w.lathe([(r * 1.04, -r * .55), (r * 1.1, 0), (r * 1.04, r * .55)], 'warm', 16).matrix_world = Matrix.Translation((x, 9.12, 0))
    for s_ in (-1, 1): aufbau.feld(w, [(-7.0, 9.2 + .1 * s_, 0), (-6.3, 9.2 + 2.2 * s_, 0), (-7.7, 9.2 + 2.7 * s_, .1), (-7.9, 9.2 + .7 * s_, .1)], .05, 'red', .01)
    for a, b in (((-1.6, 5.4, 0), (-4.9, 0, 2.6)), ((-1.6, 5.4, 0), (-4.6, 0, -2.8)), ((0, 7.4, 0), (3.6, 0, 1.4))): w.rope(a, b, .2, .045, 'steel', 9); stein(w, .8, .6, .8, b[0], -.22, b[2], 'stone', b[0])
    ring(w, .42, .07, -1.1, 4.9, .55, 'brass', 0, 0, 20); put(w.lathe([(.05, .55), (.2, .5), (.3, .2), (.42, -.12), (.44, -.18)], 'brass', 22), -1.1, 4.3, .55); return w


def mast_dunepass():
    """Drei Rippen, oben zusammengelegt, darin haengt ein Lampenkorb mit Sturmblenden."""
    w = Work(751); halde(w, 3.0, 6, 'stone', .9)
    for k in range(3): a = k * 2 * PI / 3 + .5; c, s = math.cos(a), math.sin(a); rippe_(w, [(3.0 * c, -.7, 3.0 * s), (2.7 * c, 5.0, 2.7 * s), (1.9 * c, 10.6, 1.9 * s), (1.15 * c, 15.4, 1.15 * s), (.75 * c, 19.0, .75 * s), (1.0 * c, 21.6, 1.0 * s), (1.6 * c, 23.0, 1.6 * s)], .3, .1); stein(w, 1.2, .8, 1.2, 3.0 * c, -.3, 3.0 * s, 'stone', a)
    for y, r in ((3.0, 2.72), (6.6, 2.35), (10.2, 1.85), (13.8, 1.3), (17.4, .85)): p = [(r * math.cos(k * 2 * PI / 3 + .5), y, r * math.sin(k * 2 * PI / 3 + .5)) for k in range(3)]; [w.beam(p[i], p[(i + 1) % 3], .12, .18, 'iron', .02) for i in range(3)]; ring(w, r * .52, .05, 0, y, 0, 'steel', 0, 0, 24)
    w.tube([(0, 17.4, 0), (0, 20.3, .7), (0, 21.0, 1.3)], .1, 'iron', 8)
    w.at(0, 19.7, 1.9, .3); w.lathe([(1.35, -1.0), (1.45, -.9), (1.45, .9), (1.35, 1.0)], 'iron', 26); [w.box(.1, 1.7, .5, 1.42 * math.cos(a), 0, 1.42 * math.sin(a), 'hull2', .02, ry=-a + .5) for a in (k / 14 * 2 * PI for k in range(14))]; w.lathe([(1.2, -.92), (.7, -1.08), (0, -1.14)], 'warm', 26); w.lathe([(0, 1.5), (.5, 1.35), (1.4, .98)], 'red', 26); w.pop()
    strahler(w, 0, 18.6, 2.5, .62, .75, 'cool', 7, 'steel')
    for k in range(5): a = k / 5; aufbau.feld(w, [(1.6 * math.cos(.5) - a * 2.6, 23.0 - .1 * a, 1.6 * math.sin(.5) + .3 * math.sin(a * 7)), (1.6 * math.cos(.5) - (a + .2) * 2.6, 23.0 - .1 * (a + .2), 1.6 * math.sin(.5) + .3 * math.sin((a + .2) * 7)), (1.6 * math.cos(.5) - (a + .2) * 2.6, 22.2 + .3 * a, 1.6 * math.sin(.5) + .3 * math.sin((a + .2) * 7 + .4)), (1.6 * math.cos(.5) - a * 2.6, 22.2 + .3 * a, 1.6 * math.sin(.5) + .3 * math.sin(a * 7 + .4))], .03, 'cloth', 0)
    w.tube([(.9, .4, 1.6), (1.0, 6, 1.4), (.6, 12, .8), (.2, 17.5, .3), (0, 20.2, .9)], .05, 'rubber', 6); return w


def rand_dunepass(tuch, seed):
    """Sandzaun: Latten aus Schrottrohr, schief gedrueckt, mit Seilen verbunden und mit Steinen beschwert."""
    w = Work(seed); R = w.r; z = -1.95; tops = []
    while z < 1.98:
        h, k = R.uniform(.85, 1.36), R.uniform(-.08, .3); m = R.choice(('iron', 'rust', 'hull2', 'steel')); b = R.uniform(.05, .085); w.tube([(.1, -.5, z), (.1 + k * .4, h * .5, z + R.uniform(-.04, .04)), (.1 + k, h, z + R.uniform(-.07, .07))], b, m, 7); tops.append((z, h, k)); z += R.uniform(.24, .44)
    for f in (.38, .78): w.tube([(.1 + k * f + .07, h * f * (1.0 / max(.85, h)), q) for q, h, k in tops], .028, 'steel', 5)
    for q, h, k in tops[::3]: w.box(.17, .1, .17, .1 + k * .78, .78, q, 'brass', .02)
    if tuch:
        n = 10
        for i in range(n): a, b = -1.6 + 3.1 * i / n, -1.6 + 3.1 * (i + 1) / n; q = lambda t: .16 + .07 * math.sin(t * 5); s = lambda t: .1 + .12 * abs(math.sin(t * 2.2)); aufbau.feld(w, [(q(a), s(a), a), (q(b), s(b), b), (q(b) + .12, .98, b), (q(a) + .12, .98, a)], .02, 'cloth2' if i % 4 else 'cloth', 0)
        w.lathe([(.05, .2), (.13, .17), (.13, -.14), (.05, -.18)], 'iron', 10).matrix_world = Matrix.Translation((.0, 1.06, 1.45)); w.lathe([(.135, .1), (.145, 0), (.135, -.1)], 'warm', 14).matrix_world = Matrix.Translation((.0, 1.06, 1.45))
    for q in (-1.5, -.3, .9, 1.7): stein(w, R.uniform(.35, .6), R.uniform(.24, .4), R.uniform(.35, .6), .38 + R.uniform(-.1, .25), -.12, q, 'stone', q)
    return w


KIT = {'weiser_boonta': weiser_boonta, 'weiser_mosespa': weiser_mosespa, 'weiser_dunepass': weiser_dunepass, 'mast_boonta': mast_boonta, 'mast_mosespa': mast_mosespa, 'mast_dunepass': mast_dunepass,
       'rand_boonta_a': lambda: rand_boonta(False, 761), 'rand_boonta_b': lambda: rand_boonta(True, 763), 'rand_mosespa_a': lambda: rand_mosespa(False, 771), 'rand_mosespa_b': lambda: rand_mosespa(True, 773),
       'rand_dunepass_a': lambda: rand_dunepass(False, 781), 'rand_dunepass_b': lambda: rand_dunepass(True, 783)}
