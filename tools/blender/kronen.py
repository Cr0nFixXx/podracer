# Was die Baumleute am Kronendach-Ring bauen (2OB, Sitzung 62, 31.12.2026). Alles eigene Entwuerfe.
# Am Sprint leben sie vom Fluss: Paddel, Boote, Flechtwerk. Hier leben sie im Wald: Baumscheiben mit Jahresringen, Astgabeln, die tragen, Seil statt Nagel,
# und Licht aus Harz, das in Samenkapseln brennt. Masse wie in urwald.py, Aufruf ueber tatooine.py (`bind`).
import math
from mathutils import Vector as V

PI = math.pi


def bind(u):
    for k in ('Work', 'strang', 'wurzel', 'moos', 'laub', 'liane', 'geflecht', 'spirale', 'quader', 'boden', 'kurve'): globals()[k] = getattr(u, k)


# ---------------------------------------------------------------- Handwerk
def kapsel(w, x, y, z, k=1.0, seil=.8):
    """Harzlampe: fuenf Rippen einer Samenkapsel, dazwischen leuchtet das Harz."""
    if seil > 0: w.rope((x, y, z), (x, y - seil, z), 0, .035, 'cloth2', 3)
    w.at(x, y - seil - .7 * k, z, 0, w.r.uniform(0, 3), 0, k); w.lathe([(0, -.88), (.28, -.7), (.44, -.2), (.38, .3), (.15, .6), (0, .64)], 'warm', 14)
    for q in range(5): a = q * 1.2566; c, s = math.cos(a), math.sin(a); w.tube([(.03 * c, .74, .03 * s), (.4 * c, .38, .4 * s), (.55 * c, -.2, .55 * s), (.36 * c, -.8, .36 * s), (.05 * c, -1.08, .05 * s)], [.05, .09, .1, .07, .02], 'timber2', 6)
    w.lathe([(.05, .62), (.16, .66), (.1, .8), (0, .82)], 'brass', 10); w.pop()


def scheibe(w, x, y, z, r, achse='z', d=.18, mat='timber', farbe=None):
    """Baumscheibe: Rinde aussen, Jahresringe innen, manche mit einem gefaerbten Ring."""
    R = w.r; p = R.uniform(0, 6); wob = lambda a, i: 1 + .035 * math.sin(a * 3 + p) + .02 * math.sin(a * 7 - p); w.at(x, y, z, PI / 2 if achse == 'z' else 0, 0, PI / 2 if achse == 'x' else 0)
    w.lathe([(0, -d * .5), (r * .93, -d * .5), (r * .95, 0), (r * .93, d * .5), (0, d * .5)], mat, 26, mod=wob); w.lathe([(r * .92, -d * .56), (r, -d * .4), (r * 1.02, 0), (r, d * .4), (r * .92, d * .56)], 'timber2', 26, mod=wob)
    for q, k in enumerate((.3, .52, .73)): [w.lathe([(r * k - .02 * r, s * d * .5), (r * k, s * d * .57), (r * k + (.09 if q == 1 and farbe else .03) * r, s * d * .57), (r * k + (.11 if q == 1 and farbe else .05) * r, s * d * .5)], farbe if q == 1 and farbe else 'timber2', 26, mod=wob) for s in (-1, 1)]
    w.pop()


def bund(w, a, b, r, n=5, mat='cloth2'):
    """Seilbund um einen Stamm von a nach b."""
    a, b = V(a), V(b); d = (b - a).normalized(); x = d.cross(V((0, 0, 1)) if abs(d.z) < .9 else V((1, 0, 0))).normalized(); y = d.cross(x)
    for k in range(n): p = a.lerp(b, k / max(1, n - 1)); w.tube([tuple(p + (x * math.cos(t) + y * math.sin(t)) * r) for t in (q / 12 * 2 * PI for q in range(13))], .07, mat, 5, False)


def gabel(w, x, y0, y1, z, r, weit=1.0, seite=0):
    """Astgabel als Pfosten."""
    R = w.r; w.tube([(x, y0, z), (x + R.uniform(-.05, .05), (y0 + y1) / 2, z), (x, y1 - weit * .7, z)], [r * 1.1, r, r * .92], 'timber2', 9)
    for s in (-1, 1): d = V((s * weit * .6, 0, 0)) if seite else V((0, 0, s * weit * .6)); w.tube([(x, y1 - weit * .75, z), (x + d.x * .5, y1 - weit * .3, z + d.z * .5), (x + d.x, y1 + weit * .1, z + d.z)], [r * .85, r * .7, r * .45], 'timber2', 8)


def blatt(w, L, B, mat='ochre', d=.16):
    """Geschnitztes Riesenblatt, Spitze nach +x, Mitte bei 0."""
    top = [(-L * .5, .02 * B), (-L * .36, B * .3), (-L * .12, B * .48), (L * .12, B * .46), (L * .32, B * .28), (L * .5, 0)]; w.slab((top + [(x, -y) for x, y in reversed(top[:-1])])[::-1], d, mat, d * .3)
    for s in (-1, 1): w.tube([(x, s * y, 0) for x, y in top], d * .5, 'timber2', 7); [w.tube([(x0, 0, q * d * .56), (x0 + L * .13, s * B * .33 * (1 - abs(x0 / L) * .9), q * d * .56)], [d * .3, d * .14], 'timber2', 5) for x0 in (-L * .34, -L * .18, -L * .02, L * .14, L * .28) for q in (-1, 1)]
    w.tube([(-L * .62, 0, 0), (0, 0, 0), (L * .48, 0, 0)], [d * .8, d * .7, d * .3], 'timber2', 8)


def krone(w, x, y, z, r, n=26):
    """Blaetterdach ueber einem Stamm."""
    for q in range(n): a = q * 2.4; k = math.sqrt((q + .5) / n); laub(w, x + r * k * math.cos(a), y + r * .32 * (1 - k * k) + .12 * r * math.sin(q * 1.9), z + r * k * math.sin(a), r * w.r.uniform(.24, .36), 44, .8)


# ---------------------------------------------------------------- Strassenraum
def bruecke_canopy():
    """Zwei liegende Riesenstaemme tragen die Bahn, quer darauf gespaltene Hoelzer, alles mit Seil gebunden. Gelaender aus Astgabeln und Netz."""
    w = Work(1301); R = w.r
    for x in (-13.4, -4.6, 4.6, 13.4): w.tube([(x, -2.35 - .12 * math.cos(z / 24 * 2 * PI), z) for z in range(0, 25, 2)], [1.42 + .1 * math.sin(z / 24 * 2 * PI + x) for z in range(0, 25, 2)], 'timber2', 16); [bund(w, (x, -2.35, z - .3), (x, -2.35, z + .3), 1.56, 5) for z in (5, 12, 19)]
    for k in range(21): z = .58 + k * 1.142; w.tube([(-16.9 + R.uniform(-.3, .1), -.6, z), (0, -.62, z), (16.9 + R.uniform(-.1, .3), -.6, z)], .34, 'timber', 9)
    z = .02
    while z < 23.9: b = min(R.uniform(.78, 1.06), 24 - z); [w.box(x1 - x0 - .05, .2, b - .05, (x0 + x1) / 2, -.12 + R.uniform(-.014, .014), z + b / 2, 'timber' if R.random() < .7 else 'timber2', .045) for m in (R.uniform(-2.8, 2.8),) for x0, x1 in ((-16.7, m), (m, 16.7))]; z += b
    for x in (-12, -6, 6, 12): w.tube([(x + .05 * math.sin(q * 2), .02, q) for q in range(0, 25, 2)], .07, 'cloth2', 5)
    for s in (-1, 1):
        for k in range(6):
            z = 2 + k * 4; gabel(w, s * 17.1, -.9, 1.75, z, .2, .7); scheibe(w, s * 17.42, .55, z, .62, 'x', .16, 'timber', ('red', 'ochre', 'teal')[k % 3]); bund(w, (s * 17.1, -.25, z), (s * 17.1, .05, z), .25, 4)
            for q in range(5): a, b = z - 2 + q * .8, z - 2 + (q + 1) * .8; w.rope((s * 17.1, .1, a), (s * 17.1, 1.4, b), .02, .03, 'cloth2', 3); w.rope((s * 17.1, 1.4, a), (s * 17.1, .1, b), .02, .03, 'cloth2', 3)
        for y in (.1, 1.42): w.tube([(s * 17.1, y + .05 * math.cos(z / 4 * 2 * PI), z) for z in range(0, 25, 1)], .065, 'cloth2', 6)
        for z in (6, 18): wurzel(w, (s * 17.1, 1.6, z), (s * 17.0, 4.0, z), .15, .1); wurzel(w, (s * 17.0, 4.0, z), (s * 15.7, 4.5, z), .1, .05); kapsel(w, s * 15.8, 4.5, z, .62, .3)
        [liane(w, s * (17.0 + R.uniform(-.3, .5)), -.9, R.uniform(.4, 23.6), R.uniform(1, 4.5), .035, R.random() > .3) for _ in range(18)]; [moos(w, s * (14.4 + R.uniform(-.9, .9)), -.98, R.uniform(.6, 23.4), R.uniform(.5, 1.0), .35) for _ in range(9)]
    return w


def pfeiler_canopy():
    """Ein Riesenbaum, der sich gabelt. Um den Stamm laeuft ein Steg, auf dem jemand wohnt."""
    w = Work(1311); R = w.r; w.tube([(0, -25, 0), (.3, -20, .1), (-.1, -15, 0), (0, -11.4, 0)], [4.6, 3.5, 3.1, 3.3], 'timber2', 20)
    for q in range(9): a = q / 9 * 2 * PI + .2; strang(w, [((7.4 + R.uniform(-.8, 1.2)) * math.cos(a), -25.4, (6.6 + R.uniform(-.6, .8)) * math.sin(a)), (3.7 * math.cos(a + .2), -21, 3.6 * math.sin(a + .2)), (3.1 * math.cos(a + .5), -14, 3.0 * math.sin(a + .5)), (2.9 * math.cos(a + .7), -10.5, 2.8 * math.sin(a + .7))], .95, 3, .7, m=18, spitz=.5)
    for s in (-1, 1):
        w.tube([(0, -12.2, 0), (s * 3.6, -9.4, .2), (s * 8.4, -6.0, .1), (s * 13.2, -3.4, 0)], [2.9, 2.3, 1.7, 1.25], 'timber2', 16); w.tube([(s * 6.6, -7.2, 0), (s * 5.4, -5.0, 0), (s * 4.7, -3.2, 0)], [1.2, 1.0, .9], 'timber2', 13); strang(w, [(0, -13, 1.9), (s * 5, -8.2, 1.7), (s * 11, -4.4, 1.1), (s * 13.6, -2.6, .6)], .7, 3, 1.0, m=20, spitz=.5)
        [laub(w, s * R.uniform(5, 13), R.uniform(-9.5, -6), R.uniform(1.6, 3.4) * R.choice((-1, 1)), R.uniform(1.0, 1.7), 40, .6) for _ in range(7)]
    for z in (-1.1, 1.1): w.tube([(-16, -.95, z), (16, -.95, z)], .36, 'timber', 10)
    ring = [(5.6 * math.cos(a), -16.2, 5.4 * math.sin(a)) for a in (i / 16 * 2 * PI for i in range(17))]; w.lathe([(3.0, -16.4), (5.6, -16.4), (5.6, -16.12), (3.0, -16.12)], 'timber', 32); w.tube([(x, y + 1.2, z) for x, y, z in ring], .07, 'cloth2', 6, False)
    for x, y, z in ring[:-1]: w.tube([(x, y - .1, z), (x, y + 1.3, z)], .09, 'timber2', 6); w.beam((x * .98, -16.4, z * .98), (x * .56, -19.0, z * .56), .18, .22, 'timber2', .03)
    for a in (.4, 2.2, 4.1, 5.4): kapsel(w, 5.4 * math.cos(a), -13.2, 5.2 * math.sin(a), .8, .9); wurzel(w, (3.0 * math.cos(a), -12.2, 3.0 * math.sin(a)), (5.4 * math.cos(a), -13.2, 5.2 * math.sin(a)), .2, .08)
    w.at(0, -16.1, 4.3); w.lathe([(1.5, 0), (1.5, 1.9), (0, 1.9)], 'reed', 18); w.lathe([(2.0, 1.75), (1.1, 2.7), (.2, 3.4), (0, 3.4)], 'timber2', 18); w.box(.8, 1.4, .2, 0, .7, 1.42, 'warm', .03); w.pop()
    [liane(w, R.uniform(-13, 13), R.uniform(-6, -3), R.uniform(-1.4, 1.4), R.uniform(3, 10), .05) for _ in range(30)]; [moos(w, 3.3 * math.cos(a), R.uniform(-24, -17), 3.2 * math.sin(a), R.uniform(.6, 1.2), .5) for a in (q * .7 for q in range(18))]; return w


def weiser_canopy():
    """Drei geschnitzte Riesenblaetter an einem Stamm zeigen den Weg."""
    w = Work(1321); R = w.r; w.tube([(0, -.9, 0), (.1, 4, 0), (-.05, 9, 0), (.05, 13.2, 0)], [.62, .5, .42, .26], 'timber2', 12); [wurzel(w, (0, 1.2, 0), (2.4 * math.cos(a), -.6, 2.2 * math.sin(a)), .36, .16) for a in (0, 1.2, 2.5, 3.8, 5.0)]
    for i, (y, L, m) in enumerate(((11.3, 10.0, 'ochre'), (9.0, 13.2, 'red'), (6.8, 9.4, 'ochre'))): [(w.at(1.6 - i * .3, y, z, 0, 0, (.07, 0, -.07)[i]), blatt(w, L, 2.5, m, .18), w.pop()) for z in (-.56, .56)]; bund(w, (0, y - .3, 0), (0, y + .3, 0), .62, 6)
    kapsel(w, 5.6, 11.4, .55, .8, .4); kapsel(w, -3.4, 8.8, .55, .7, .5); scheibe(w, 0, 13.3, 0, 1.0, 'y', .24, 'timber', 'teal'); [moos(w, 1.6 * math.cos(a), .1, 1.5 * math.sin(a), R.uniform(.5, .9), .5) for a in (0, 1.5, 3, 4.6)]; [liane(w, R.uniform(-2, 4), 12.0, R.uniform(-.4, .4), R.uniform(1, 3)) for _ in range(6)]; return w


def mast_canopy():
    """Ein junger Stamm, oben zum Reif gebogen, darin haengt das Licht. Schaut nach +z."""
    w = Work(1331); R = w.r; w.tube([(0, -.9, -1.0), (.1, 7, -1.2), (0, 14, -.6), (0, 17.4, .6)], [.52, .42, .33, .27], 'timber2', 12); c = V((0, 19.0, 2.6)); w.tube([(2.3 * math.cos(a), 19.0 + 2.3 * math.sin(a), 2.6 - .5 * math.sin(a)) for a in (q / 26 * 2 * PI - PI / 2 for q in range(27))], .2, 'root', 9); w.tube([(0, 17.4, .6), (0, 16.6, 2.0), (0, 16.7, 3.1)], [.27, .24, .2], 'timber2', 9)
    for q in range(8): a = q / 8 * 2 * PI; w.rope((0, 19.0, 2.6), (2.25 * math.cos(a), 19 + 2.25 * math.sin(a), 2.6 - .5 * math.sin(a)), 0, .035, 'cloth2', 3)
    w.at(0, 19.4, 2.7); kapsel(w, 0, 0, 0, 1.35, 0); w.pop(); [kapsel(w, x, y, 2.6, .66, .5) for x, y in ((-1.95, 17.9), (1.95, 17.9), (0, 16.8))]
    for y, r in ((3.2, .9), (4.4, .75), (5.4, .6)): scheibe(w, .05, y, -1.1, r, 'y', .2, 'timber', ('red', 'ochre', 'teal')[int(y) % 3])
    [wurzel(w, (0, 1.0, -1), (2.0 * math.cos(a), -.7, -1 + 1.9 * math.sin(a)), .3, .14) for a in (.3, 1.6, 2.9, 4.2, 5.4)]; [w.tube([(0, 14.6, -.6), (x, .4, z)], .035, 'cloth2', 5) for x, z in ((-3.4, 1.4), (3.4, 1.4))]; [laub(w, x, 14.4 + abs(x) * .6, -1.0, .8, 34, .42) for x in (-.7, .7)]; return w


def rand_canopy(licht, seed):
    """Vier Meter Rand: Baumstuempfe, dazwischen zwei Seile mit kleinen Scheiben."""
    w = Work(seed); R = w.r
    for z in (-1.9, 0, 1.9): h = R.uniform(.9, 1.2); w.lathe([(.34, -.5), (.27, .1), (.25, h * .7), (.27, h)], 'timber2', 12, mod=lambda a, i, p=z: 1 + .08 * math.sin(a * 4 + p)).matrix_world.translation = V((.2, 0, z)); w.at(.2, h, z, R.uniform(-.1, .1), 0, R.uniform(-.1, .1)); scheibe(w, 0, 0, 0, .33, 'y', .09); w.pop(); bund(w, (.2, h * .55, z), (.2, h * .72, z), .29, 3)
    for y in (.42, .78): [w.rope((.2, y, a), (.2, y, a + 1.9), .13, .045, 'cloth2', 7) for a in (-1.9, 0)]
    for z in (-1.3, -.6, .6, 1.3): scheibe(w, .22, .3, z, R.uniform(.13, .2), 'x', .05, 'timber', R.choice(('red', 'ochre', 'teal'))); w.rope((.2, .68, z), (.21, .45, z), 0, .02, 'cloth2', 2)
    [moos(w, .1 + R.uniform(-.25, .3), .02, R.uniform(-1.9, 1.9), R.uniform(.18, .4), .5) for _ in range(6)]
    if licht: wurzel(w, (.2, .9, 0), (.15, 2.5, .05), .1, .06); wurzel(w, (.15, 2.5, .05), (-.4, 2.85, .05), .06, .03); kapsel(w, -.4, 2.85, .05, .42, .14)
    return w


def _halber_baum(w, X, s):
    """Hohler Riesenstamm der Startanlage mit Tuer, Wendeltreppe und Krone."""
    R = w.r; rippe = lambda a, i: 1 + .1 * math.sin(a * 6 + i * .5) + .05 * math.sin(a * 11 - i); w.at(X, 0, 0); w.lathe([(7.4, -18), (5.4, -9), (4.5, 0), (4.0, 8), (3.7, 16), (3.9, 23), (5.0, 27)], 'timber2', 36, mod=rippe); w.pop()
    for q in range(9):
        a = q / 9 * 2 * PI + .15; x0 = 9.6 * math.cos(a)
        if x0 * s < -5.2: x0 = -5.2 * s
        strang(w, [(X + x0, -18, 8.6 * math.sin(a)), (X + 5.4 * math.cos(a), -8, 5.2 * math.sin(a)), (X + 4.5 * math.cos(a + .2), 1, 4.4 * math.sin(a + .2)), (X + 4.0 * math.cos(a + .4), 9, 3.9 * math.sin(a + .4))], 1.0, 3, .5, m=18, spitz=.3)
    w.box(2.5, 4.2, .5, X, 2.4, 4.5, 'soot', .2); w.box(2.0, 3.6, .3, X, 2.3, 4.66, 'warm', .1); [w.box(.3, 4.6, .5, X + d, 2.5, 4.8, 'timber', .08) for d in (-1.35, 1.35)]; w.box(3.6, .4, .7, X, 4.9, 4.85, 'timber', .1); scheibe(w, X, 6.0, 4.7, .95, 'z', .24, 'timber', 'red')
    n = 34
    for k in range(n): a = 1.2 + k * .3; y = -.4 + k * .46; c, d = math.cos(a), math.sin(a); r = 4.5 - y * .05; w.at(X + (r + .7) * c, y, (r + .7) * d, 0, -a, 0); w.box(1.9, .18, .74, 0, 0, 0, 'timber', .04); w.pop(); w.tube([(X + (r + 1.5) * c, y, (r + 1.5) * d), (X + (r + 1.5) * c, y + 1.15, (r + 1.5) * d)], .06, 'timber2', 5)
    w.tube([(X + (6.0 - (-.4 + k * .46) * .05) * math.cos(1.2 + k * .3), .8 + k * .46, (6.0 - (-.4 + k * .46) * .05) * math.sin(1.2 + k * .3)) for k in range(n)], .07, 'cloth2', 6)
    w.at(X, 15.6, 0); w.lathe([(3.6, 0), (7.0, 0), (7.0, .32), (3.6, .32)], 'timber', 30); ring = [(6.8 * math.cos(a), .3, 6.8 * math.sin(a)) for a in (i / 18 * 2 * PI for i in range(19))]; [w.tube([(x, y, z), (x, y + 1.2, z)], .08, 'timber2', 6) for x, y, z in ring[:-1]]; w.tube([(x, y + 1.2, z) for x, y, z in ring], .07, 'cloth2', 6, False); [w.beam((x, 0, z), (x * .56, -3.0, z * .56), .22, .26, 'timber2', .04) for x, y, z in ring[:-1:2]]; w.pop()
    [kapsel(w, X + 6.6 * math.cos(a), 15.5, 6.6 * math.sin(a), 1.0, .7) for a in (.5, 1.7, 2.9, 4.2, 5.5)]; [liane(w, X + 4.4 * math.cos(a), R.uniform(12, 24), 4.4 * math.sin(a), R.uniform(3, 10), .05) for a in (R.uniform(0, 6.28) for _ in range(22))]; [moos(w, X + (5.0 - y * .1) * math.cos(a), y, (5.0 - y * .1) * math.sin(a), R.uniform(.6, 1.4), .5) for a, y in ((R.uniform(0, 6.28), R.uniform(-15, 5)) for _ in range(18))]; krone(w, X + s * 1.5, 30, 0, 12.5, 40)


def tor_canopy():
    """Startanlage: zwei hohle Riesen, dazwischen ein geflochtener Bogen, an dem neun grosse Baumscheiben haengen."""
    w = Work(1341); R = w.r; [_halber_baum(w, 34.6 * s, s) for s in (-1, 1)]; hoch = lambda x: 20.4 + 4.6 * (1 - (x / 31.5) ** 2)
    for z in (-1.3, 0, 1.3): strang(w, [(x, hoch(x) + (.5 if z == 0 else 0), z * (1 - .3 * (1 - (x / 31.5) ** 2))) for x in range(-31, 32, 6)] + [(31.4, hoch(31.4), z)], .72, 4, 4.2, m=56, spitz=1)
    for k in range(17): x = -28.8 + k * 3.6; bund(w, (x - .4, hoch(x), 0), (x + .4, hoch(x), 0), 1.5, 4)
    w.tube([(-31, 18.9, 0), (0, 18.4, 0), (31, 18.9, 0)], .2, 'cloth2', 8); w.tube([(-31, 17.1, 0), (0, 16.95, 0), (31, 17.1, 0)], .16, 'cloth2', 8)
    for k in range(9): x = -25.6 + k * 6.4; r = 1.5 if k % 2 else 2.1; scheibe(w, x, 19.6 if k % 2 else 19.9, 0, r, 'z', .42, 'timber', ('red', 'ochre', 'teal')[k % 3]); w.rope((x, hoch(x) - .6, 0), (x, 19.9 + r * .8, 0), 0, .08, 'cloth2', 3); w.rope((x, 19.6 - r * .8, 0), (x, 17.1, 0), 0, .06, 'cloth2', 3)
    [kapsel(w, -28.8 + k * 6.4, 18.8, 0, 1.05, .1) for k in range(10)]; [laub(w, x, hoch(x) + 1.0, R.uniform(-1, 1), R.uniform(.9, 1.6), 40, .5) for x in (R.uniform(-30, 30) for _ in range(16))]; [liane(w, x, hoch(x) - .6, R.uniform(-1.3, 1.3), R.uniform(1, 3.2), .045) for x in (R.uniform(-30, 30) for _ in range(34))]; return w


def joch_canopy():
    """Zwei Staemme, ueber der Bahn zusammengebogen und verbunden. An den Buenden haengen Kapseln."""
    w = Work(1351); R = w.r; B = lambda a, dr=0, z=0: ((30.9 + dr) * math.cos(a), (25.6 + dr) * math.sin(a), z)
    for s in (-1, 1):
        A = [(PI * i / 24 if s > 0 else PI - PI * i / 24) for i in range(15)]; w.tube([(B(A[0])[0] + s * .3, -10, 0)] + [B(a, .22 * math.sin(a * 6 + s), .5 * s * (1 - i / 14)) for i, a in enumerate(A)], [1.5] + [1.25 - .055 * i for i in range(15)], 'timber2', 14); strang(w, [(B(A[0])[0] - s * .4, -10, 1.0)] + [B(a, -.5, .9 - .1 * i) for i, a in enumerate(A[:12])], .5, 3, 3.0, m=40, spitz=.5)
        for i in (2, 5, 8, 11): a = A[i]; p, q = B(a - .03 * s), B(a + .03 * s); bund(w, p, q, 1.25 - .05 * i, 6)
        for q in range(7): a = -1.4 + q * .47; wurzel(w, (s * 30.9, 4.0, 0), (s * (31.6 + 4.8 * math.cos(a)), -10, 5.4 * math.sin(a)), .7, .32, .8, m=11)
        [moos(w, s * R.uniform(30.2, 32.3), R.uniform(-5, 9), R.uniform(-1.3, 1.3), R.uniform(.6, 1.2), .5) for _ in range(8)]; scheibe(w, s * 29.5, 6.4, 0, 1.3, 'x', .3, 'timber', 'red' if s > 0 else 'teal')
    for a in (.5, .85, 1.2, PI / 2, PI - 1.2, PI - .85, PI - .5): x, y, _ = B(a, -.9); kapsel(w, x, y, 0, .95, .9)
    [laub(w, *B(a, .8, R.uniform(-.8, .8)), R.uniform(.8, 1.5), 40, .5) for a in (R.uniform(.5, PI - .5) for _ in range(18))]; [liane(w, *B(a, -.8, R.uniform(-.5, .5)), R.uniform(1, 3), .045) for a in (R.uniform(.4, PI - .4) for _ in range(26))]; return w


def kurve_canopy():
    """Kurventafel: fuenf geschnitzte Blaetter hintereinander, alle zeigen nach +x."""
    w = Work(1361); R = w.r
    for x in (-7.2, 0, 7.2): w.tube([(x, -7.6, -.4), (x + R.uniform(-.1, .1), -2, -.4), (x, 2.7, -.35)], [.36, .3, .24], 'timber2', 10); scheibe(w, x, 2.8, -.35, .42, 'y', .14)
    for y in (-1.5, 1.5): w.tube([(x, y + .06 * math.sin(x), -.2) for x in (-7.8, -4, 0, 4, 7.8)], .12, 'timber', 8)
    for i in range(5): x = -5.6 + i * 2.75; w.at(x, 0, .1); blatt(w, 3.5, 3.1, 'red' if i % 2 else 'ochre', .14); w.pop(); bund(w, (x - 1.2, 0, -.05), (x - .9, 0, -.05), .3, 3)
    [kapsel(w, x + .4, 2.6, .25, .5, .2) for x in (-7.2, 0, 7.2)]; return w


def portal_canopy():
    """Tunnelmund: gespaltene Staemme stehen wie Strahlen um das Loch, aussen halten sie Wurzeln."""
    w = Work(1371); R = w.r; W, H = 34.0, 26.0; E = lambda a, k: ((W + k) * math.cos(a), (H + k) * math.sin(a)); n = 58
    for i in range(n):
        a = PI * (i + .5) / n; l = R.uniform(2.6, 5.4); x, y = E(a, .5 + l / 2); rot = math.atan2(math.sin(a) / H, math.cos(a) / W); w.at(x, y, R.uniform(-.2, .3), 0, 0, rot); w.box(l, 1.62 * R.uniform(.86, 1.0), 2.5 * R.uniform(.8, 1.08), 0, 0, 0, 'timber' if R.random() < .6 else 'timber2', .16); w.pop()
    for k, r in ((1.5, .3), (3.0, .24)): [w.tube([(*E(PI * q / 40, k), z) for q in range(41)], r, 'cloth2', 8) for z in (1.5, -1.4)]
    for s in (-1, 1):
        for q in range(5): a = .06 + q * .16; x, y = E(a if s > 0 else PI - a, 4.6); strang(w, [(x, y, .4), (s * (W + 6.5 + q), max(-2, y - 7), 1.4), (s * (W + 7.5 + 1.2 * q), -4, 2.2 * (-1) ** q)], .8, 3, 1.0, m=18, spitz=.6)
        [moos(w, *E(a if s > 0 else PI - a, R.uniform(1, 5)), 1.3, R.uniform(.7, 1.4), .5) for a in (R.uniform(.05, 1.4) for _ in range(12))]; scheibe(w, *E(.34 if s > 0 else PI - .34, 2.2), 1.7, 1.9, 'z', .4, 'timber', 'teal' if s > 0 else 'red')
    [kapsel(w, *E(a, .2), 1.5, 1.1, .8) for a in (.62, .98, 1.32, PI - 1.32, PI - .98, PI - .62)]; [liane(w, *E(a, .3), R.uniform(-1, 1.6), R.uniform(1, 3.6), .05) for a in (R.uniform(.35, PI - .35) for _ in range(36))]; [laub(w, *E(a, 5.2), R.uniform(-1, 1), R.uniform(1.0, 1.8), 40, .55) for a in (R.uniform(.3, PI - .3) for _ in range(20))]; return w


def rippe_canopy():
    """Ausbau der Tunnel: ein gebogener Stamm auf zwei Stuempfen, daran Kapseln. Umriss wie `portal_*`."""
    w = Work(1381); R = w.r; W, H = 34.0, 26.0; E = lambda a, k: ((W + k) * math.cos(a), (H + k) * math.sin(a)); n = 24
    w.tube([(W - 1.2, -2.5, 0)] + [(*E(PI * i / n, -1.0 + .16 * math.sin(i * 1.9)), .2 * math.sin(i * 2.3)) for i in range(n + 1)] + [(-W + 1.2, -2.5, 0)], [.95] + [.8 - .12 * math.sin(PI * i / n) for i in range(n + 1)] + [.95], 'timber2', 12); strang(w, [(W - 1.6, -2.5, .7)] + [(*E(PI * i / n, -1.5), .5 * math.sin(i * .9)) for i in range(n + 1)] + [(-W + 1.6, -2.5, .7)], .34, 3, 7, m=80, spitz=1)
    for s in (-1, 1): w.at(s * (W - 1.5), -2.6, 0); w.lathe([(2.5, 0), (2.0, 1.4), (1.8, 3.2), (0, 3.25)], 'timber2', 20, mod=lambda a, i: 1 + .09 * math.sin(a * 5 + i)); scheibe(w, 0, 3.3, 0, 1.8, 'y', .2); w.pop(); scheibe(w, s * (W - 2.4), 4.6, 0, .9, 'x', .24, 'timber', 'ochre'); [moos(w, s * (W - 1.6 + R.uniform(-1, .6)), .8, R.uniform(-1.4, 1.4), R.uniform(.5, .9), .4) for _ in range(5)]
    for i in range(3, n - 2, 3): a = PI * i / n; bund(w, (*E(a - .012, -1.0), 0), (*E(a + .012, -1.0), 0), .86, 5)
    [kapsel(w, *E(a, -1.7), 0, .85, .5) for a in (.42, .78, 1.15, PI - 1.15, PI - .78, PI - .42)]; [liane(w, *E(PI * (.12 + .76 * R.random()), -1.6), R.uniform(-.8, .8), R.uniform(.8, 2.8), .045) for _ in range(30)]; return w


# ---------------------------------------------------------------- was am Weg steht
def baumhaus(seed, gross):
    """Haus auf einem gekappten Stamm: runde Stube, Dach aus Blaettern, Leiter, ein Korb am Seil."""
    w = Work(seed); R = w.r; Y = 6.4 if gross else 4.6; r = 3.9 if gross else 3.1; w.tube([(0, -1.6, 0), (.15, 2, .1), (0, Y - .2, 0)], [2.0, 1.35, 1.5], 'timber2', 16); [wurzel(w, (0, 1.6, 0), (4.4 * math.cos(a), -1.2, 4.2 * math.sin(a)), .62, .24, .8) for a in (q * .9 for q in range(7))]
    w.at(0, Y, 0); w.lathe([(0, -.2), (r + 1.5, -.2), (r + 1.5, .08), (0, .08)], 'timber', 30); [w.beam(((r + 1.2) * math.cos(a), -.2, (r + 1.2) * math.sin(a)), (1.2 * math.cos(a), -2.6, 1.2 * math.sin(a)), .24, .28, 'timber2', .04) for a in (q / 8 * 2 * PI for q in range(8))]
    for q in range(26): a = q / 26 * 2 * PI + .06; [w.box(.92 * r / 3.9, 2.7, .2, r * math.cos(a), 1.4, r * math.sin(a), 'timber' if R.random() < .7 else 'timber2', .05, ry=PI / 2 - a) for _ in (0,) if abs((a - PI / 2 + PI) % (2 * PI) - PI) > .28]
    w.box(1.7, 2.2, .3, 0, 1.15, r - .5, 'warm', .05); [w.box(.2, 2.6, .3, x, 1.3, r + .05, 'timber2', .04) for x in (-1.0, 1.0)]; [w.box(.8, .8, .3, (r - .02) * math.cos(a), 1.7, (r - .02) * math.sin(a), 'warm', .05, ry=PI / 2 - a) for a in (.35, 2.8, 4.7)]
    for lage in range(4): k = 1 - lage * .24; y = 2.6 + lage * .95; [(w.at((r + .9) * k * .62 * math.cos(a), y + .5, (r + .9) * k * .62 * math.sin(a), 0, -a, -.62), blatt(w, 3.1 * (.7 + .3 * k), 2.0 * k + .5, 'moss' if (q + lage) % 3 else 'reed', .08), w.pop()) for q, a in ((q, (q + lage * .5) / 13 * 2 * PI) for q in range(13))]
    w.lathe([(.9, 5.7), (.5, 6.3), (.12, 7.3), (0, 7.3)], 'timber2', 12)
    for q in range(20): a = q / 20 * 2 * PI; w.tube([((r + 1.35) * math.cos(a), 0, (r + 1.35) * math.sin(a)), ((r + 1.35) * math.cos(a), 1.1, (r + 1.35) * math.sin(a))], .06, 'timber2', 5)
    [w.tube([((r + 1.35) * math.cos(a), y, (r + 1.35) * math.sin(a)) for a in (q / 24 * 2 * PI for q in range(25))], .05, 'cloth2', 5, False) for y in (.6, 1.1)]; [kapsel(w, (r + 1.3) * math.cos(a), 2.7, (r + 1.3) * math.sin(a), .72, .3) for a in (.9, 2.2, 3.9, 5.4)]; w.pop()
    for d in (-.35, .35): w.tube([(r + .4 + d, Y, r - .6), (r + 1.4 + d, -.5, r + 1.6)], .07, 'timber', 6)
    [w.tube([(r + .05 + k * .12, Y - .4 - k * .55, r - .5 + k * .2), (r + .75 + k * .12, Y - .4 - k * .55, r - .5 + k * .2)], .045, 'timber2', 5) for k in range(int(Y / .55))]; w.rope((-r - 1.2, Y, 1.0), (-r - 1.2, 1.4, 1.0), 0, .04, 'cloth2', 3); w.at(-r - 1.2, .7, 1.0); w.lathe([(0, -.4), (.55, -.38), (.72, .3), (.66, .34), (.5, -.3), (0, -.32)], 'reed', 14); w.pop(); krone(w, -1.2, Y + 9.0, -2.4, 3.6, 12) if gross else None; return w


def waldkopf():
    """Der Kopf eines vergessenen Volkes: geschlossene Augen, eine Spirale auf der Stirn, ein Ring statt eines Mundes. Der Wald haelt ihn aufrecht."""
    w = Work(1411); R = w.r; w.at(0, -3.2, 0, -.12, 0, .09); secs = []
    for i in range(31): t = i / 30; y = 17.5 * t; b = (3.1 + 2.6 * math.sin(PI * min(1, t * .8 + .1)) ** .8) * (1 - max(0, t - .8) ** 2 * 9); d = b * (.92 + .1 * math.sin(t * PI)); secs.append([(b * abs(math.cos(a)) ** .8 * (1 if math.cos(a) > 0 else -1), y, (d + (.9 * math.exp(-((t - .5) / .16) ** 2) if math.sin(a) > .6 else 0)) * abs(math.sin(a)) ** .8 * (1 if math.sin(a) > 0 else -1)) for a in (q / 36 * 2 * PI for q in range(36))])
    w.loft(secs, 'lime', 0, 0); w.loft([[(x * k, y, 5.2 + (z0 * k)) for x, z0 in ((-.75, 0), (-.5, 1.1), (0, 1.5), (.5, 1.1), (.75, 0))] for y, k in ((6.4, 1.5), (7.2, 1.35), (9.0, .9), (11.2, .6), (12.2, .45))], 'lime', 0, .08)
    for s in (-1, 1): w.tube([(s * (1.0 + 2.9 * k), 10.2 - 1.0 * math.sin(PI * k) + .15 * k, 5.75 - 1.7 * k * k) for k in (q / 9 for q in range(10))], .26, 'lime2', 8); w.tube([(s * (.9 + 3.2 * k), 11.8 + .7 * math.sin(PI * k), 5.6 - 1.8 * k * k) for k in (q / 9 for q in range(10))], .4, 'lime', 8); w.at(s * 5.7, 9.2, .2, 0, 0, PI / 2); [w.lathe([(q, -.4), (q + .35, -.5 * s), (q + .5, .3), (q, .4)], 'lime2', 24) for q in (.7, 1.5, 2.3)]; w.pop()
    spirale(w, 0, 14.3, 5.0, 1.5, 3.0, 'lime2', .2); w.at(0, 4.2, 5.35, PI / 2, 0, 0); w.lathe([(.9, -.3), (1.5, -.2), (1.7, .2), (1.2, .5), (.85, .2)], 'lime2', 24); w.lathe([(0, .05), (.95, .05)], 'soot', 20); w.pop()
    for k in range(6): y = 1.4 + k * 2.8; w.tube([((3.6 + 2.5 * math.sin(PI * min(1, y / 17.5 * .8 + .1)) ** .8) * math.cos(a) * 1.005, y + .05 * math.sin(a * 5), (3.4 + 2.5 * math.sin(PI * min(1, y / 17.5 * .8 + .1)) ** .8) * math.sin(a) * 1.0) for a in (PI + q / 14 * PI for q in range(15))], .07, 'soot', 5)
    for q in range(8): a = 2.6 + q * .62; strang(w, [(1.6 * math.cos(a), 17.0, 1.6 * math.sin(a)), (5.0 * math.cos(a), 14.5, 4.8 * math.sin(a)), (6.2 * math.cos(a + .2), 8, 6.0 * math.sin(a + .2)), (6.6 * math.cos(a + .1), 2, 6.4 * math.sin(a + .1)), (9.4 * math.cos(a), .6, 9.0 * math.sin(a))], .62, 3, 1.0, m=26, spitz=.7)
    [moos(w, R.uniform(-3, 3), 17.0 - R.uniform(0, .5), R.uniform(-3, 2.4), R.uniform(1.0, 2.0), .45) for _ in range(9)]; [liane(w, 5.4 * math.cos(a), R.uniform(11, 15), 5.2 * math.sin(a), R.uniform(3, 8), .06) for a in (R.uniform(2.4, 7.0) for _ in range(20))]; w.pop(); krone(w, -2.4, 17.5, -3.4, 5.2, 16); [quader(w, x, -.8, z, b, 1.7, d, 'lime', .1, .3) for x, z, b, d in ((7.4, 5.2, 3.0, 2.2), (-7.0, 6.4, 2.2, 2.6), (4.4, 8.4, 1.8, 1.6))]; return w


def samenturm():
    """Darre: drei Geflechte uebereinander, auf denen Samen trocknen, darunter glueht Harz. Kapseln haengen zum Reifen."""
    w = Work(1421); R = w.r
    for q in range(3): a = q * 2.094 + .5; w.tube([(3.9 * math.cos(a), -1.0, 3.9 * math.sin(a)), (2.2 * math.cos(a), 5.5, 2.2 * math.sin(a)), (.4 * math.cos(a), 12.0, .4 * math.sin(a))], [.32, .26, .18], 'timber2', 10); bund(w, (.6 * math.cos(a), 11.2, .6 * math.sin(a)), (.4 * math.cos(a), 11.9, .4 * math.sin(a)), .36, 5)
    for y, r in ((3.0, 3.3), (5.6, 2.7), (8.0, 2.0)): w.at(0, y, 0); w.lathe([(0, 0), (r, .1), (r + .3, .5), (r + .16, .54), (r - .1, .2), (0, .12)], 'reed', 26); w.tube([((r + .24) * math.cos(a), .52, (r + .24) * math.sin(a)) for a in (q / 24 * 2 * PI for q in range(25))], .1, 'cane', 7, False); [(w.at(d * math.cos(a), .24, d * math.sin(a), R.uniform(-1, 1), a, 0), w.lathe([(0, -.32), (.2, -.12), (.22, .1), (0, .36)], ('ochre', 'red', 'timber')[q % 3], 9), w.pop()) for q, (a, d) in enumerate((q * 2.4, r * .84 * math.sqrt((q + .5) / 30)) for q in range(30))]; [kapsel(w, (r + .3) * math.cos(a), .3, (r + .3) * math.sin(a), .46, .5) for a in (q * 1.05 + y for q in range(6))]; w.pop()
    w.lathe([(0, -.6), (1.7, -.6), (1.9, .3), (1.6, .5), (1.4, .2), (0, .1)], 'lime', 20); w.lathe([(0, .2), (1.3, .24), (.8, .6), (0, .72)], 'warm', 16); scheibe(w, 0, 12.4, 0, 1.15, 'y', .2, 'timber', 'teal'); [(w.at(1.6 * math.cos(a), 12.2, 1.6 * math.sin(a), 0, -a, -.5), blatt(w, 3.2, 1.7, 'moss', .08), w.pop()) for a in (q / 8 * 2 * PI for q in range(8))]; [moos(w, 3.8 * math.cos(a), .05, 3.8 * math.sin(a), R.uniform(.5, .9), .5) for a in (.5, 2.6, 4.7)]; return w


def hochsteg():
    """Hochsteg: zwei Staemme, dazwischen ein schwankender Weg aus Baumscheiben. Unten geht niemand gern."""
    w = Work(1431); R = w.r
    for z, h in ((-10.5, 13.5), (10.5, 12.0)):
        w.tube([(0, -1.4, z), (.2, 5, z), (0, h, z)], [1.5, 1.0, .72], 'timber2', 14); [wurzel(w, (0, 1.6, z), (3.6 * math.cos(a), -1.0, z + 3.4 * math.sin(a)), .55, .2) for a in (q * 1.05 for q in range(6))]; w.at(0, 7.6, z); w.lathe([(.9, 0), (2.7, 0), (2.7, .24), (.9, .24)], 'timber', 24); [w.tube([(2.55 * math.cos(a), .2, 2.55 * math.sin(a)), (2.55 * math.cos(a), 1.3, 2.55 * math.sin(a))], .06, 'timber2', 5) for a in (q / 12 * 2 * PI for q in range(12)) if abs(math.cos(a)) > .3]; w.pop(); [kapsel(w, x, 10.2, z, .8, .4) for x in (-1.9, 1.9)]; w.tube([(-2.0, 10.3, z), (2.0, 10.3, z)], .11, 'timber', 7); krone(w, 0, h + 1.6, z, 4.6, 14)
    y = lambda z: 7.7 - 1.5 * (1 - (z / 8) ** 2); n = 17
    for k in range(n): z = -7.9 + k * .9875; scheibe(w, R.uniform(-.06, .06), y(z), z, .56, 'y', .14)
    for x in (-.62, .62): w.tube([(x, y(z / 2) + .02, z / 2) for z in range(-16, 17)], .06, 'cloth2', 5); w.tube([(x * 1.5, y(z / 2) + 1.15, z / 2) for z in range(-16, 17)], .055, 'cloth2', 5); [w.rope((x, y(z), z), (x * 1.5, y(z) + 1.15, z), 0, .025, 'cloth2', 2) for z in (q * .9 - 7.65 for q in range(18))]
    [kapsel(w, .95, y(z) + 1.1, z, .5, .25) for z in (-5, 0, 5)]; w.rope((-1.4, 7.7, -10.0), (-3.0, -.4, -8.0), .2, .06, 'cloth2', 8); [w.tube([(-1.4 - k * .13, 7.2 - k * .62, -10.0 + k * .16), (-.7 - k * .13, 7.2 - k * .62, -9.8 + k * .16)], .05, 'timber', 5) for k in range(12)]; return w


def harzpresse():
    """Harzpresse: eine Schraube aus Hartholz drueckt Rinde aus, das Harz laeuft in Schalen und wird zu Licht."""
    w = Work(1441); R = w.r; w.lathe([(0, -1.2), (4.2, -1.2), (4.2, -.1), (3.9, .1), (0, .1)], 'lime', 24, mod=lambda a, i: 1 + .04 * math.sin(a * 5))
    for x in (-2.5, 2.5): w.tube([(x, 0, 0), (x * 1.02, 3.6, 0), (x, 7.0, 0)], [.5, .42, .4], 'timber2', 12); bund(w, (x, 5.6, 0), (x, 6.2, 0), .48, 5); wurzel(w, (x, 1.6, 0), (x * 1.5, -.4, 1.6), .3, .12); wurzel(w, (x, 1.6, 0), (x * 1.5, -.4, -1.6), .3, .12)
    w.tube([(-3.5, 6.2, 0), (3.5, 6.2, 0)], .62, 'timber2', 14); [scheibe(w, x, 6.2, 0, .66, 'x', .16, 'timber', 'red') for x in (-3.55, 3.55)]; w.tube([(0, 2.6, 0), (0, 9.4, 0)], .34, 'timber', 14); w.tube([(.36 * math.cos(q * .5), 3.0 + q * .055, .36 * math.sin(q * .5)) for q in range(112)], .07, 'timber2', 5); [w.tube([(0, 8.8, 0), (4.4 * math.cos(a), 8.5, 4.4 * math.sin(a))], [.2, .13], 'timber2', 9) for a in (.4, 2.5, 4.6)]
    scheibe(w, 0, 2.5, 0, 1.75, 'y', .5, 'timber', 'ochre'); w.lathe([(1.75, .2), (1.85, .3), (1.8, 1.9), (1.6, 1.95), (1.6, .3)], 'cane', 26); [w.tube([(1.84 * math.cos(a), y, 1.84 * math.sin(a)) for a in (q / 24 * 2 * PI for q in range(25))], .06, 'cloth2', 5, False) for y in (.6, 1.1, 1.6)]; w.lathe([(0, .3), (1.55, .3), (1.55, 2.2), (0, 2.24)], 'timber2', 20)
    for k, (a, r) in enumerate(((1.0, .8), (1.7, .95), (2.4, .7))): x, z = 3.1 * math.cos(a), 3.1 * math.sin(a); w.tube([(1.8 * math.cos(a), .75, 1.8 * math.sin(a)), (x * .92, .55, z * .92)], .1, 'cane', 7); w.at(x, .08, z); w.lathe([(0, 0), (r * .7, .04), (r, .42), (r * .92, .46), (r * .66, .16), (0, .14)], 'lime2', 18); w.lathe([(0, .3), (r * .84, .31)], 'warm', 16); w.pop()
    [kapsel(w, 4.2 * math.cos(a), 8.4, 4.2 * math.sin(a), .7, .5) for a in (.4, 2.5, 4.6)]; [w.box(.3, .26, 1.8, R.uniform(-3.4, -1.6), .1 + k * .24, R.uniform(-3.2, -2.4), 'timber2', .06, ry=R.uniform(0, 3)) for k in range(6)]; [moos(w, 4.0 * math.cos(a), .0, 4.0 * math.sin(a), R.uniform(.5, 1.0), .5) for a in (3.4, 4.4, 5.6)]; return w


ALLES = {'bruecke_canopy': bruecke_canopy, 'pfeiler_canopy': pfeiler_canopy, 'weiser_canopy': weiser_canopy, 'mast_canopy': mast_canopy, 'rand_canopy_a': lambda: rand_canopy(False, 1335), 'rand_canopy_b': lambda: rand_canopy(True, 1336), 'tor_canopy': tor_canopy,
         'joch_canopy': joch_canopy, 'kurve_canopy': kurve_canopy, 'portal_canopy': portal_canopy, 'rippe_canopy': rippe_canopy, 'baumhaus_a': lambda: baumhaus(1401, True), 'baumhaus_b': lambda: baumhaus(1402, False), 'waldkopf': waldkopf, 'samenturm': samenturm, 'hochsteg': hochsteg, 'harzpresse': harzpresse}
