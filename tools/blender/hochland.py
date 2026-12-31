# Was die Leute im Hochland von Ando Prime bauen (2LR, Sitzung 51, 29.12.2026): Bruecken, Pfeiler, Abzweigweiser, Lichtmasten, Strassenraender.
# Vorher standen dort der graue Traeger, die Leitplanke und die Pfeiltafeln, die jede Welt hatte. Alles eigene Entwuerfe, je Strecke eine Bauweise:
#   Frostspalt-Ring    Kragwerk: Balken stehen Lage um Lage weiter vor, bis sie sich treffen. Schiefer traegt sie, Kupferrohre halten die Bahn eisfrei
#   Heulerschlucht     Windharfe: gespannte Saiten unter der Bahn nehmen dem Sturm die Kraft, Klingen am Rand lassen ihn durch
# Wird von tatooine.py geladen (`bind`), Aufruf und Format wie dort. Masse wie in wegrand.py:
#   bruecke_*  24 m lang (z 0 .. 24), 17 m halbe Breite, Bahn bei y = 0, was weiter aussen als 14 m liegt, behaelt seine Groesse
#   pfeiler_*  24 m hoch, Oberkante bei y = 0      weiser_*  Pfeilmitte bei y = 9, zeigt nach +x      mast_*  21 m, schaut nach +z      rand_*  4 m
import math
from mathutils import Matrix, Vector as V

PI = math.pi


def bind(g):
    for k in ('Work', 'ngon', 'aufbau', 'wegrand'): globals()[k] = g[k]


def wehe(w, x, y, z0, z1, breit, hoch, seite=0.0, n=14):
    """Schneewehe laengs der Bahn: oben rund, an beiden Enden flach, nirgends gleich hoch."""
    secs = []
    for i in range(n + 1):
        t = i / n; z = z0 + (z1 - z0) * t; k = min(1, 5 * t, 5 * (1 - t)) ** .6 * w.r.uniform(.72, 1.1); b = breit * (.55 + .45 * k); h = max(.03, hoch * k); dx = seite * h * .5
        secs.append([(x + b * math.cos(a) * .5 + dx * math.sin(a), y + h * max(0, math.sin(a)) ** .8 - (.05 if math.sin(a) < -.01 else 0), z) for a in (q / 10 * PI for q in range(11))] + [(x - b * .3, y - .06, z), (x + b * .3, y - .06, z)])
    return w.loft(secs, 'snow', 0, 0)


def zapfen(w, x, y, z, l, r=.07, mat='eis'): return w.tube([(x, y, z), (x + w.r.uniform(-.02, .02), y - l * .45, z), (x + w.r.uniform(-.04, .04), y - l, z)], [r, r * .62, r * .06], mat, 7)


def balken(w, x, y, z0, z1, b=.62, h=.62, mat='timber', kappe=True):
    """Kantholz mit leicht unebener Flucht, die Enden in Kupfer gefasst."""
    w.box(b, h, z1 - z0, x + w.r.uniform(-.02, .02), y, (z0 + z1) / 2, mat, .07, rz=w.r.uniform(-.012, .012))
    if kappe: [w.box(b + .07, h + .07, .2, x, y, z, 'brass', .03) for z in (z0 + .1, z1 - .1)]


def schiefer(w, x, y, z, b, h, l, lagen, mat='slate'):
    """Trockenmauer aus Schieferplatten. y = Unterkante."""
    R = w.r; hh = h / lagen
    for i in range(lagen):
        n = max(1, round(l / R.uniform(1.0, 1.9))); at = z - l / 2
        for k in range(n):
            d = l / n; w.box(b * R.uniform(.9, 1.06), hh * R.uniform(.82, .96), d * R.uniform(.93, .99), x + R.uniform(-.05, .05) * b, y + hh * (i + .5), at + d * (k + .5), mat if R.random() < .74 else 'stone', .04, ry=R.uniform(-.03, .03))


# ================================================================ Frostspalt-Ring
def bruecke_frost():
    """Kragbruecke: vier Lagen Balken, jede ragt weiter vor als die darunter. In der Mitte treffen sie sich, die Bohlen liegen quer."""
    w = Work(811); R = w.r
    for x in (-14.6, -7.4, 0, 7.4, 14.6):
        for lage, (l, y) in enumerate(((4.6, -2.75), (7.4, -2.08), (10.0, -1.41))):
            for s_ in (0, 1): balken(w, x + (.0 if lage % 2 else .35), y, (24 - l) if s_ else 0, 24 if s_ else l)
        balken(w, x, -.74, 0, 24, .66, .66, 'timber2', False)
        for z in (3.9, 6.8, 9.3, 14.7, 17.2, 20.1): w.box(.82, .16, .5, x, -.35, z, 'brass', .03); w.tube([(x + .37, -1.6, z), (x + .37, -.4, z)], .045, 'steel', 6)
    for z, y in ((4.3, -2.4), (7.0, -1.74), (9.6, -1.07), (14.4, -1.07), (17.0, -1.74), (19.7, -2.4)): w.box(32.4, .36, .42, 0, y, z, 'timber2', .05)
    for s_ in (-1, 1):  # Streben aus der untersten Lage in die Mitte, je Seite
        for z0, z1 in ((.8, 8.6), (23.2, 15.4)): w.beam((s_ * 15.6, -3.0, z0), (s_ * 15.6, -.9, z1), .4, .4, 'timber', .05)
    z = .14; k = 0
    while z < 23.95:  # Bohlen, dreigeteilt mit versetzten Stoessen
        b = R.uniform(.5, .66); b = min(b, 24 - z); a, c = R.uniform(-7.5, -4.5), R.uniform(4.5, 7.5)
        for x0, x1 in ((-17.1, a), (a, c), (c, 17.1)): w.box(x1 - x0 - .05, .24, b - .05, (x0 + x1) / 2, -.2 + R.uniform(-.018, .018), z + b / 2, 'timber' if R.random() < .62 else 'timber2', .03)
        if k % 7 == 3: [w.box(.3, .05, b * .8, x, -.065, z + b / 2, 'brass', .015) for x in (-11, -3.4, 3.4, 11)]
        z += b; k += 1
    for s_ in (-1, 1):
        w.box(.7, .62, 24, s_ * 17.25, -.1, 12, 'timber2', .07); w.tube([(s_ * 16.5, -.95, 0), (s_ * 16.5, -.95, 24)], .27, 'brass', 14); w.tube([(s_ * 16.0, -1.28, 0), (s_ * 16.0, -1.28, 24)], .15, 'steel', 10)
        for z in (2, 6, 10, 14, 18, 22):  # Pfosten: Schieferfuss, Balken, Kopf aus gestapelten Scheiben
            schiefer(w, s_ * 17.3, .2, z, .74, .5, .74, 2); w.box(.4, 1.5, .4, s_ * 17.3, 1.35, z, 'timber', .05)
            w.lathe([(.0, 2.52), (.13, 2.5), (.17, 2.42), (.12, 2.34), (.27, 2.31), (.3, 2.24), (.24, 2.17), (.34, 2.14), (.36, 2.06), (.0, 2.05)], 'brass', 18).matrix_world = Matrix.Translation((s_ * 17.3, 0, z))
            w.lathe([(.29, -.12), (.42, -.12), (.42, .12), (.29, .12)], 'brass', 16).matrix_world = Matrix.Translation((s_ * 16.5, -.95, z)) @ Matrix.Rotation(PI / 2, 4, 'X')
            w.tube([(s_ * 16.5, -.95, z), (s_ * 17.0, -.75, z), (s_ * 17.62, -.4, z), (s_ * 17.62, 1.2, z), (s_ * 17.5, 1.5, z)], .06, 'brass', 7)
        for z in (4, 12, 20): w.box(.2, .5, .5, s_ * 17.12, 1.55, z, 'iron', .04); w.box(.16, .34, .34, s_ * 17.0, 1.55, z, 'warm', .02); w.beam((s_ * 17.3, 2.0, z - 2), (s_ * 17.2, 1.8, z), .06, .06, 'iron')
        for y, d in ((1.9, .16), (1.35, .12), (.8, .1)): [w.rope((s_ * 17.3, y, z0), (s_ * 17.3, y, z1), d * (z1 - z0) / 4, .04, 'rubber', 7) for z0, z1 in ((0, 2), (2, 6), (6, 10), (10, 14), (14, 18), (18, 22), (22, 24))]
        for z0, z1 in ((.3, 7.2), (6.4, 15.5), (15.0, 23.7)): wehe(w, s_ * 16.35, -.08, z0, z1, 1.7, R.uniform(.22, .5), s_ * .6)
        for i in range(15): zapfen(w, s_ * (17.25 + R.uniform(-.25, .3)), -.42, R.uniform(.4, 23.6), R.uniform(.3, 1.5), R.uniform(.04, .09))
        wehe(w, s_ * 15.0, -2.42, .2, 4.4, .6, .16); wehe(w, s_ * 15.0, -2.42, 19.6, 23.8, .6, .16)
    return w


def pfeiler_frost():
    """Drei Tuerme aus Schiefer, nach oben schlanker, mit Balkenlagen dazwischen und einem Riegel als Auflager."""
    w = Work(821); R = w.r
    for x in (-13.6, 0, 13.6):
        y = -24.0
        while y < -1.3:
            t = (y + 24) / 24; h = R.uniform(.9, 1.35); b, l = 5.4 - 1.9 * t, 6.2 - 2.2 * t
            if round((y + 24) * .55) % 6 == 5: [w.box(b + .5, .34, .42, x, y + .2, z, 'timber2', .05) for z in (-l / 2 + .3, l / 2 - .3)]; [w.box(.42, .34, l + .5, x + e * (b / 2 - .3), y + .2, 0, 'timber', .05) for e in (-1, 1)]; y += .4; continue
            n = 3; [w.box(b / 2 - .06, h * .97, l / n - .06, x + e * b / 4 + R.uniform(-.07, .07), y + h / 2, -l / 2 + l / n * (k + .5) + R.uniform(-.05, .05), 'slate' if R.random() < .7 else 'stone', .1, ry=R.uniform(-.025, .025)) for e in (-1, 1) for k in range(n)]; y += h
        w.box(4.6, .5, 5.2, x, -1.0, 0, 'timber2', .08); w.box(5.4, .5, 4.4, x, -.5, 0, 'timber', .08); [w.box(.5, .56, .5, x + e * 2.5, -.52, q * 2.0, 'brass', .04) for e in (-1, 1) for q in (-1, 1)]
        for i in range(9): zapfen(w, x + R.uniform(-2.5, 2.5), -1.2, R.choice((-1, 1)) * R.uniform(2.3, 2.6), R.uniform(.5, 2.4), R.uniform(.06, .12))
        for y0 in (-18.5, -11): w.at(x, y0, 0); wehe(w, 2.5 - (y0 + 24) * .04, 0, -2.6, 2.6, .7, .22); wehe(w, -2.5 + (y0 + 24) * .04, 0, -2.6, 2.6, .7, .22); w.pop()
    w.box(31.5, .7, 1.5, 0, -.25, 0, 'timber2', .1)
    for s_ in (-1, 1): w.beam((s_ * 11.6, -8.5, 0), (s_ * 2.0, -1.4, 0), .6, .7, 'timber', .06); w.beam((s_ * 2.0, -8.5, 0), (s_ * 11.4, -1.4, 0), .5, .6, 'timber2', .06); w.box(13.0, .7, .8, s_ * 6.8, -9.2, 0, 'timber', .08)
    w.tube([(-13.6, -5.2, 2.6), (13.6, -5.2, 2.6)], .3, 'brass', 14)
    return w


def weiser_frost():
    """Sieben Kupferklingen auf zwei Balken, jede laenger als die davor: Von weitem ein Pfeil, von nahem eine Jalousie, hinter der es glueht."""
    w = Work(831); R = w.r; schiefer(w, 0, -.5, 0, 3.4, 2.4, 3.0, 5); schiefer(w, .1, 1.7, 0, 2.3, 1.2, 2.1, 3)
    for e in (-1, 1): w.tube([(-.6, 1.5, e * .62), (-.4, 5.5, e * .5), (-.2, 11.6, e * .42)], [.27, .24, .19], 'timber', 9); [w.lathe([(.26, -.12), (.3, 0), (.26, .12)], 'brass', 14).__setattr__('matrix_world', Matrix.Translation((-.5 + y * .025, y, e * .53))) for y in (3.4, 6.2, 10.6)]
    w.box(11.6, .3, .34, .4, 9.0, 0, 'iron', .05)
    for i in range(7):
        x = -5.0 + i * 1.35; h = (1.5, 1.7, 1.85, 1.95, 2.0, 1.35, .62)[i] if i < 5 else (2.45, 1.25)[i - 5]
        for s_ in (-1, 1): w.at(x, 9.0, 0, 0, 0, s_ * -.42); w.box(.98, h, .2, 0, s_ * h / 2, 0, 'brass' if i % 3 else 'ochre', .05); w.box(.12, h * .9, .26, -.44, s_ * h / 2, 0, 'warm', .02); w.pop()
    w.tube([(4.6, 11.9, 0), (6.9, 9.0, 0), (4.6, 6.1, 0)], .17, 'brass', 10); w.lathe([(0, .36), (.3, .2), (.36, 0), (.3, -.2), (0, -.36)], 'warm', 18).matrix_world = Matrix.Translation((6.9, 9.0, 0))
    w.box(3.2, .24, 1.7, -.25, 11.75, 0, 'slate', .06); w.box(2.8, .4, 1.4, -.25, 12.05, 0, 'snow', .2); wehe(w, -1.2, 1.85, -1.2, 1.2, 1.0, .3); wehe(w, 1.3, 1.85, -1.2, 1.2, .9, .35)
    for i in range(6): zapfen(w, R.uniform(-1.6, 1.2), 11.62, R.choice((-1, 1)) * .8, R.uniform(.3, .9))
    return w


def mast_frost():
    """Dreibein aus Rundholz, oben ein Kranz mit drei Kupferschalen, darueber ein Dach gegen den Schnee."""
    w = Work(841); R = w.r
    for k in range(3): a = k * 2.0944 + .5; f = (2.5 * math.cos(a), 2.5 * math.sin(a)); w.tube([(f[0], -.6, f[1]), (f[0] * .55, 9, f[1] * .55), (f[0] * .16, 19.6, f[1] * .16)], [.33, .28, .2], 'timber', 11); w.at(f[0], -.5, f[1], 0, a, 0); schiefer(w, 0, 0, 0, 1.5, 1.5, 1.5, 3); w.pop()
    for y in (4.5, 9, 13.5): q = 2.5 * (1 - .042 * y) * .92; p = [(q * math.cos(k * 2.0944 + .5), y, q * math.sin(k * 2.0944 + .5)) for k in range(3)]; [w.beam(p[k], p[(k + 1) % 3], .22, .3, 'timber2', .04) for k in range(3)]; [w.lathe([(.36, -.1), (.42, 0), (.36, .1)], 'brass', 14).__setattr__('matrix_world', Matrix.Translation(q_)) for q_ in p]
    wegrand.ring(w, 1.5, .14, 0, 19.3, 0, 'brass')
    for x, d in ((-1.35, -.28), (0, 0), (1.35, .28)): w.at(x, 19.2, 1.0, 0, d, 0); wegrand.strahler(w, 0, 0, .2, .62, .62, 'cool', 9, 'brass'); w.pop()
    w.lathe([(0, 21.6), (.5, 21.35), (1.5, 20.75), (2.3, 20.35), (2.34, 20.2), (1.5, 20.42), (0, 20.7)], 'slate', 7, bevel=.03); w.lathe([(0, 22.0), (.6, 21.75), (1.5, 21.1), (2.2, 20.6), (2.3, 20.38), (1.5, 20.8), (0, 21.4)], 'snow', 14)
    w.tube([(.2, 0, -.1), (.3, 8, -.3), (.1, 16, -.2), (0, 19.2, 0)], .075, 'rubber', 7); [zapfen(w, 2.2 * math.cos(a), 20.25, 2.2 * math.sin(a), R.uniform(.3, 1.1)) for a in (R.uniform(0, 6.28) for _ in range(9))]
    return w


def rand_frost(licht, seed):
    """Trockenmauer aus Schiefer mit Schnee darauf, dahinter ein beheiztes Rohr. Jedes fuenfte Stueck traegt eine Laterne."""
    w = Work(seed); R = w.r; schiefer(w, .32, -.3, 0, .72, .98, 3.98, 4); wehe(w, .34, .64, -1.95, 1.95, .86, .26, -.4, 10); wehe(w, .86, -.12, -1.98, 1.98, .9, .42, .7, 10); w.tube([(.82, .3, -2), (.82, .3, 2)], .11, 'brass', 10)
    if licht: w.box(.5, 1.0, .5, .34, .75, 0, 'timber', .05); w.box(.66, .12, .66, .34, 1.27, 0, 'slate', .03); w.box(.4, .28, .4, .3, 1.06, 0, 'warm', .03); w.box(.58, .14, .58, .34, 1.35, 0, 'snow', .07)
    else: [w.box(.2, .3, .34, .3 + R.uniform(-.1, .1), .74, q, 'slate', .04, rz=R.uniform(-.3, .3)) for q in (-1.3, .4, 1.4)]
    return w


# ================================================================ Heulerschlucht
def bruecke_howler():
    """Windharfe: unter der Bahn ein flacher Bogen, von ihm steigen Saiten zur Bahn. Aussen Klingen, jede etwas anders gestellt."""
    w = Work(851); R = w.r; Y = lambda z: -1.3 - 3.5 * math.sin(z / 24 * PI) ** .85; n = 12; zs = [24 * i / n for i in range(n + 1)]
    for x in (-13.8, -4.7, 4.7, 13.8):
        w.tube([(x, Y(z), z) for z in zs], .34, 'iron', 12); w.box(.42, .62, 24, x, -.72, 12, 'iron', .06); w.box(.9, .12, 24, x, -.42, 12, 'steel', .03)
        for i in range(1, 24): z = i; w.tube([(x, -1.0, z), (x, Y(z), z + (.9 if i < 12 else -.9 if i > 12 else 0))], .035, 'steel', 5)
        for i in range(1, n): w.lathe([(.35, -.13), (.46, -.1), (.46, .1), (.35, .13)], 'rust' if i % 3 else 'teal', 14).matrix_world = Matrix.Translation((x, Y(zs[i]), zs[i])) @ Matrix.Rotation(PI / 2, 4, 'X')
    for i in range(0, n + 1, 2): z = min(23.8, max(.2, zs[i])); y = Y(zs[i]); w.tube([(-13.8, y, z), (13.8, y, z)], .2, 'iron', 9); w.box(33.6, .4, .34, 0, -.62, z, 'iron', .05); [w.beam((a, y, z), (b, -.8, z), .14, .14, 'steel', .02) for a, b in ((-13.8, -4.7), (4.7, -4.7), (-4.7, 4.7), (13.8, 4.7))]
    for i in range(8):  # Bahn: vernietete Platten, dazwischen Heizschienen
        x = -14.875 + i * 4.25
        for k in range(4): z = 3 + k * 6; w.box(4.05, .16, 5.86, x, -.15 + R.uniform(-.012, .012), z, R.choice(('steel', 'hull2', 'steel', 'iron')), .03); [w.box(.13, .05, .13, x + u, -.055, z + e, 'iron', .02) for u in (-1.85, -.6, .6, 1.85) for e in (-2.75, 2.75)]; [w.box(3.5, .03, .09, x, -.06, z - 2.1 + j * .7, 'iron', 0) for j in range(7)]
        if i: w.box(.12, .1, 24, x - 2.125, -.13, 12, 'warm' if i in (2, 4, 6) else 'iron', .02)
    for s_ in (-1, 1):
        w.box(.6, .7, 24, s_ * 17.2, -.2, 12, 'iron', .07); w.tube([(s_ * 17.45, 2.1, z) for z in (0, 6, 12, 18, 24)], .11, 'steel', 9); w.tube([(s_ * 17.3, .5, 0), (s_ * 17.3, .5, 24)], .08, 'steel', 8)
        for k in range(16):  # Klingen
            z = .75 + k * 1.5; w.at(s_ * 17.35, 1.25, z, 0, s_ * (.5 + R.uniform(-.14, .14)), s_ * -.1); w.slab([(-.42, -.95), (.42, -.95), (.34, .82), (.1, 1.12), (-.36, .7)], .07, R.choice(('teal', 'hull2', 'hull', 'rust', 'hull2')), .02); w.box(.05, 1.7, .11, -.38, 0, 0, 'iron', .01); w.pop()
        for z in (3, 9, 15, 21): w.tube([(s_ * 17.3, -.3, z), (s_ * 17.55, 2.2, z), (s_ * 17.2, 3.1, z)], [.13, .11, .07], 'iron', 9); w.lathe([(0, .16), (.15, .1), (.15, -.1), (0, -.16)], 'warm', 12).matrix_world = Matrix.Translation((s_ * 17.15, 3.12, z))
        for i in range(22): zapfen(w, s_ * (17.2 + R.uniform(-.25, .25)), -.5, R.uniform(.2, 23.8), R.uniform(.3, 1.9), R.uniform(.05, .11))
        for z0, z1 in ((.4, 9.5), (9.0, 14.6), (15.4, 23.6)): wehe(w, s_ * 16.5, -.08, z0, z1, 1.4, R.uniform(.14, .34), s_ * .8)
    return w


def pfeiler_howler():
    """Zwei gespreizte Fachwerkbeine, unten in gewachsenes Eis eingepackt, dazwischen Saiten, die im Wind singen."""
    w = Work(861); R = w.r
    for s_ in (-1, 1):
        X = lambda y: s_ * (10.6 - (y + 1) * .2); D = lambda y: 1.3 + (-y) * .085; c = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        for a, b in c: w.tube([(X(y) + a * D(y), y, b * D(y)) for y in (-24.5, -12, -1.2)], [.36, .3, .26], 'iron', 10)
        ys = [-24, -20.6, -17.4, -14.4, -11.6, -9, -6.6, -4.3, -1.5]
        for k, (y0, y1) in enumerate(zip(ys, ys[1:])):
            for i in range(4): (a, b), (d, e) = c[i], c[(i + 1) % 4]; w.beam((X(y0) + a * D(y0), y0, b * D(y0)), (X(y1) + d * D(y1), y1, e * D(y1)), .17, .17, 'steel', .02); w.beam((X(y1) + a * D(y1), y1, b * D(y1)), (X(y1) + d * D(y1), y1, e * D(y1)), .22, .22, 'iron' if k % 3 else 'teal', .03)
        prof = [(.2, -24.8), (5.2, -24.6), (4.7, -23), (4.2, -20.8), (3.5, -18.4), (2.9, -16.6), (2.5, -15.6), (1.6, -15.0), (.3, -14.8)]
        w.lathe(prof, 'eis', 40, mod=lambda a, i: 1 + .16 * math.sin(a * 3 + i * 1.7) + .09 * math.sin(a * 7 + i * 2.9) + .05 * math.sin(a * 13 - i)).matrix_world = Matrix.Translation((X(-20), 0, 0))
        for i in range(14): a = R.uniform(0, 6.28); y = R.choice((-14.6, -11.6, -9, -6.6)); zapfen(w, X(y) + 1.25 * D(y) * math.cos(a), y, 1.25 * D(y) * math.sin(a), R.uniform(.5, 2.6), R.uniform(.07, .14))
        w.box(4.4, .8, 4.0, X(-1), -.7, 0, 'iron', .1)
    for i in range(11): t = i / 10; w.tube([(-8.6 + 17.2 * t, -1.2, 0), (-6.2 + 12.4 * t, -13.0 + 4.2 * math.sin(t * PI), 0)], .045, 'steel', 6)
    w.tube([(-13.2, -13.4, 0), (-6.2, -13.0, 0), (0, -8.8, 0), (6.2, -13.0, 0), (13.2, -13.4, 0)], .3, 'iron', 10); w.box(29, .9, 2.2, 0, -.35, 0, 'iron', .1); [w.box(1.2, .3, 2.6, x, .05, 0, 'rust', .05) for x in (-13, -4.7, 4.7, 13)]
    return w


def weiser_howler():
    """Drei Windklingen hintereinander auf einem Drehgestell, die vordere am laengsten. Baender aus Segeltuch zeigen, wohin der Sturm drueckt."""
    w = Work(871); R = w.r; w.lathe([(0, -.6), (2.0, -.5), (1.9, .3), (1.2, .7), (.7, 1.0), (.62, 1.3)], 'iron', 22, bevel=.03); w.lathe([(1.9, -.6), (2.5, -.55), (2.2, .2), (1.4, .5), (1.0, .55)], 'eis', 26, mod=lambda a, i: 1 + .12 * math.sin(a * 4 + i))
    w.tube([(0, 1, 0), (0, 7.2, 0)], [.42, .3], 'iron', 14); w.lathe([(.5, 7.2), (.62, 7.35), (.62, 7.8), (.5, 7.95)], 'brass', 22); w.tube([(-5.6, 9, 0), (6.6, 9, 0)], .2, 'steel', 10); [w.tube([(0, 7.7, 0), (x, 8.9, 0)], .1, 'steel', 7) for x in (-2.4, 2.4)]
    for i, (x, h, m) in enumerate(((-3.9, 1.6, 'hull2'), (-.4, 2.0, 'teal'), (3.3, 2.5, 'rust'))):
        for s_ in (-1, 1):
            w.at(x, 9, 0); w.slab([(-1.5, 0), (1.7, 0), (.1, s_ * h), (-1.6, s_ * h)] if s_ > 0 else [(-1.6, s_ * h), (.1, s_ * h), (1.7, 0), (-1.5, 0)], .22, m, .05)
            for t in (.3, .62): w.box(.1, .1, .3, -1.5 + .2 * t, s_ * h * t, 0, 'iron', .02)
            w.beam((1.68, s_ * .06, 0), (.12, s_ * h, 0), .12, .3, 'warm', .02); w.pop()
    w.lathe([(0, .5), (.34, .2), (.4, -.1), (0, -.3)], 'warm', 16).matrix_world = Matrix.Translation((6.9, 9, 0)) @ Matrix.Rotation(-PI / 2, 4, 'Z')
    for k in range(4): y = 10.9 - k * .16; z0 = (-1) ** k * .2; w.tube([(-5.4, y - .9, z0), (-6.6, y - 1.0 + .2 * math.sin(k), z0 * 2.2), (-8.0, y - 1.25 - .15 * k, z0 * 1.2), (-9.3 - .3 * k, y - 1.3 + .1 * k, z0 * 3)], [.09, .13, .11, .03], 'cloth' if k % 2 else 'cloth2', 6)
    [zapfen(w, R.uniform(-5, 6), 8.8, R.uniform(-.1, .1), R.uniform(.3, 1.1)) for _ in range(9)]; return w


def mast_howler():
    """Gitterrohr mit Abspannung, oben ein offenes Horn, in dem der Sturm heult, darunter zwei Lampen."""
    w = Work(881); R = w.r; c = [(.7 * math.cos(k * 2.0944), .7 * math.sin(k * 2.0944)) for k in range(3)]
    for a, b in c: w.tube([(a * 1.3, -.6, b * 1.3), (a, 10, b), (a * .7, 19.8, b * .7)], .13, 'iron', 9)
    for i in range(13): y0, y1 = .2 + i * 1.5, 1.7 + i * 1.5; k0, k1 = 1.3 - y0 * .03, 1.3 - y1 * .03; [(w.beam((c[k][0] * k0, y0, c[k][1] * k0), (c[(k + 1) % 3][0] * k1, y1, c[(k + 1) % 3][1] * k1), .07, .07, 'steel', .01), w.beam((c[k][0] * k1, y1, c[k][1] * k1), (c[(k + 1) % 3][0] * k1, y1, c[(k + 1) % 3][1] * k1), .08, .08, 'steel', .01)) for k in range(3)]
    for k in range(3): a = k * 2.0944 + 1.05; w.tube([(0, 15.5, 0), (5.2 * math.cos(a), -.2, 5.2 * math.sin(a))], .035, 'steel', 5); w.box(.8, .7, .8, 5.2 * math.cos(a), -.1, 5.2 * math.sin(a), 'iron', .08)
    w.lathe([(.18, -1.9), (.24, -1.0), (.42, 0), (.85, .9), (1.5, 1.5), (1.56, 1.5), (.95, .8), (.52, -.05), (.32, -1.0), (.26, -1.9)], 'teal', 30).matrix_world = Matrix.Translation((0, 20.4, -.2)) @ Matrix.Rotation(PI / 2 + .12, 4, 'X'); w.lathe([(.86, .86), (.93, .9), (.93, .98), (.86, 1.0)], 'brass', 30).matrix_world = Matrix.Translation((0, 20.4, -.2)) @ Matrix.Rotation(PI / 2 + .12, 4, 'X')
    for x in (-1.0, 1.0): w.at(x, 18.6, .7, 0, x * .24, 0); wegrand.strahler(w, 0, 0, .2, .66, .62, 'cool', 9, 'hull2'); w.pop()
    w.box(2.8, .18, .5, 0, 18.0, .5, 'iron', .04); w.lathe([(.9, -.7), (1.5, -.6), (1.1, .9), (.75, 2.2), (.4, 2.6)], 'eis', 24, mod=lambda a, i: 1 + .15 * math.sin(a * 5 + i * 2)); [zapfen(w, R.uniform(-1.3, 1.3), 17.9, .5, R.uniform(.3, 1.4)) for _ in range(9)]; return w


def rand_howler(licht, seed):
    """Stuetzen aus Schienenstahl mit zwei Saiten und angewachsenem Eis. Jedes fuenfte Stueck traegt eine Heizlampe."""
    w = Work(seed); R = w.r
    for z in (-1.5, 0, 1.5): k = R.uniform(-.04, .16); w.tube([(.16, -.5, z), (.18 + k * .5, .5, z), (.2 + k, 1.24, z)], [.1, .09, .06], 'iron', 8); w.box(.26, .1, .26, .2 + k * .8, 1.05, z, 'rust', .03); w.lathe([(.06, .55), (.2, .3), (.38, -.05), (.44, -.3), (.1, -.35)], 'eis', 14, mod=lambda a, i: 1 + .2 * math.sin(a * 3 + i + z)).matrix_world = Matrix.Translation((.2, 0, z))
    for y in (.42, .78, 1.1): w.tube([(.2 + y * .07, y - .03 * abs(math.sin(q * 2.1)), q) for q in (-2, -1.5, -.75, 0, .75, 1.5, 2)], .032, 'steel', 6)
    wehe(w, .7, -.12, -1.98, 1.98, 1.1, .5, .8, 10); [zapfen(w, .24, .76, R.uniform(-1.9, 1.9), R.uniform(.12, .4), .03) for _ in range(7)]
    if licht: w.box(.34, .3, .8, .2, .72, .75, 'iron', .04); w.box(.1, .2, .66, .02, .72, .75, 'warm', .02); w.box(.4, .1, .86, .2, .92, .75, 'snow', .05)
    return w


# ================================================================ Tore, Joche, Kurventafeln (Sitzung 52, 30.12.2026)
# Vorher standen hier ein graues Gittertor mit Werbung, ein nacktes Rohr und eine schwarze Tafel, auf jeder Welt dieselben. Masse:
#   tor_*    lichte Weite 60 m (Innenkante der Tuerme bei x = +-30), Riegel zwischen y = 16,6 und 23, Fuesse bis y = -18
#   joch_*   halbe Ellipse: 30 m halbe Weite, 24,6 m Stich, Fuesse bis y = -10      kurve_*  15,6 m breit, Mitte bei y = 0, zeigt nach +x
#   portal_* Tunnelumriss mit 34 m halber Breite und 26 m Hoehe, von beiden Seiten gleich
def mauer(w, cx, cz, b, l, y0, h, lagen, neig=.06, lang=2.6, tief=1.0):
    """Vier Waende aus Bruchsteinlagen, nach oben eingezogen, dahinter ein voller Kern."""
    R = w.r; hh = h / lagen; w.box(b - tief * 1.3, h - .1, l - tief * 1.3, cx, y0 + h / 2 - .05, cz, 'slate', .02, top=1 - 2 * neig * h / max(b, l))
    for i in range(lagen):
        ein = neig * hh * (i + .5); y = y0 + hh * (i + .5)
        for s_ in (-1, 1):
            for laengs, weit, fest in ((False, b - 2 * ein, l - 2 * ein), (True, l - 2 * ein, b - 2 * ein)):
                n = max(2, round(weit / (lang * R.uniform(.82, 1.22)))); cut = [-.5] + [(k + R.uniform(-.24, .24)) / n - .5 for k in range(1, n)] + [.5]
                for p, q in zip(cut, cut[1:]):
                    d = (q - p) * weit - .05; m = (p + q) / 2 * weit; dick = tief * R.uniform(.85, 1.1); a = s_ * (fest / 2 - dick / 2 + R.uniform(-.09, .1)); M = 'stone' if R.random() < .2 else 'slate'; H = hh * R.uniform(.92, .99); t = R.uniform(-.014, .014)
                    if laengs: w.box(dick, H, d, cx + a, y, cz + m, M, .07, ry=t)
                    else: w.box(d, H, dick, cx + m, y, cz + a, M, .07, ry=t)


def fenster(w, x, y, z, b, h, seite, gitter=3):
    """Lichtschlitz mit Gewaende und Gitter. seite: 0 = +z, 1 = -z, 2 = +x, 3 = -x"""
    w.at(x, y, z, 0, (0, PI, PI / 2, -PI / 2)[seite], 0); w.box(b, h, .24, 0, 0, 0, 'warm', .02); [w.box(.34, h + .5, .6, e * (b / 2 + .17), 0, .1, 'timber2', .05) for e in (-1, 1)]
    w.box(b + 1.2, .4, .8, 0, h / 2 + .3, .18, 'timber', .06); w.box(b + .9, .3, .7, 0, -h / 2 - .2, .18, 'slate', .05); w.box(b + 1.1, .16, .7, 0, h / 2 + .57, .2, 'snow', .06)
    [w.box(.07, h, .1, -b / 2 + b * (k + 1) / (gitter + 1), 0, .19, 'iron', .01) for k in range(gitter)]; w.pop()


def traufe(w, cx, cz, b, l, y, aus=1.9):
    """Auskragendes Dach: Balkenkoepfe, darueber Kupfer, Schieferdeckel, Schnee. y = Oberkante der Mauer."""
    R = w.r
    for s_ in (-1, 1):
        n = max(3, round(b / 2.1)); [w.box(.42, .5, 2 * aus + .6, cx - b / 2 + b * (k + .5) / n, y + .25, cz + s_ * l / 2, 'timber', .05) for k in range(n)]
        n = max(3, round(l / 2.1)); [w.box(2 * aus + .6, .5, .42, cx + s_ * b / 2, y + .27, cz - l / 2 + l * (k + .5) / n, 'timber', .05) for k in range(n)]
    B, L = b + 2 * aus, l + 2 * aus; w.box(B, .32, L, cx, y + .66, cz, 'brass', .08); w.box(B - .5, .72, L - .5, cx, y + 1.14, cz, 'slate', .1, top=.93)
    for s_ in (-1, 1):
        for z0, z1 in ((-.5, -.12), (-.2, .24), (.16, .5)): wehe(w, cx + s_ * (B / 2 - 1.1), y + 1.46, cz + z0 * L * .97, cz + z1 * L * .97, 2.1, R.uniform(.35, .7), s_ * .2)
        w.at(cx, y + 1.46, cz, 0, PI / 2, 0); [wehe(w, s_ * (L / 2 - 1.1), 0, z0 * B * .97, z1 * B * .97, 2.1, R.uniform(.35, .7), s_ * .2) for z0, z1 in ((-.5, -.2), (-.27, .1), (.04, .33), (.27, .5))]; w.pop()
        for _ in range(int(B * .55)): zapfen(w, cx + R.uniform(-.48, .48) * B, y + .52, cz + s_ * (L / 2 - .05), R.uniform(.3, 1.7), R.uniform(.05, .11))
        for _ in range(int(L * .4)): zapfen(w, cx + s_ * (B / 2 - .05), y + .52, cz + R.uniform(-.48, .48) * L, R.uniform(.3, 1.5), R.uniform(.05, .11))


def tor_frost():
    """Kragtor: Aus zwei ungleichen Tuermen waechst Balkenlage um Balkenlage ueber die Bahn, bis sie sich in der Mitte treffen. Darunter haengt ein Heizkamm."""
    w = Work(901); R = w.r
    for s_, top in ((-1, 27.0), (1, 23.6)):
        mauer(w, s_ * 33.4, 0, 6.6, 7.6, -18, 18 + 16.2, 21, .022, 2.4); mauer(w, s_ * 33.8, 0, 5.2, 6.0, 22.6, top - 22.6 + 1.2, 3 if top > 25 else 2, .03, 2.0); traufe(w, s_ * 33.8, 0, 4.6, 5.4, top + 1.2, 1.2)
        for k, (y, bis) in enumerate(((17.1, 24.5), (18.35, 18.6), (19.6, 12.6), (20.85, 6.4), (22.1, .05))):
            for z in (-1.75, 0, 1.75): w.box(37.0 - bis, .98, .92, s_ * (37.0 + bis) / 2, y + R.uniform(-.03, .03), z, 'timber' if (k + round(z)) % 2 else 'timber2', .09); w.box(.26, 1.1, 1.04, s_ * (bis + .16), y, z, 'brass', .03)
            for x in range(int(bis) + 2, 30, 4): w.box(.7, .26, 5.0, s_ * x, y + .62, 0, 'timber2', .04)
        w.tube([(s_ * 36.0, -8, 4.3), (s_ * 36.0, 15.5, 4.1), (s_ * 34.5, 17.6, 3.2), (s_ * 30.5, 18.2, 2.8), (s_ * 16, 20.9, 2.8), (s_ * 2, 23.0, 2.8), (0, 23.1, 2.8)], .36, 'brass', 13); fenster(w, s_ * 33.4, 6.5, 3.52, 1.1, 3.4, 0, 2); fenster(w, s_ * 33.4, 6.5, -3.52, 1.1, 3.4, 1, 2); fenster(w, s_ * 30.3, 9.5, 0, 1.0, 2.6, 3 if s_ > 0 else 2, 2)
        for y in (-4, 2, 8, 13): w.at(s_ * 36.0, y, 4.2); w.lathe([(.38, -.16), (.52, -.16), (.52, .16), (.38, .16)], 'brass', 16); w.pop()
        w.at(0, 22.72, 0, 0, PI / 2, 0); [wehe(w, z, 0, s_ * 1.0 if s_ > 0 else -29, s_ * 29 if s_ > 0 else -1.0, 1.9, .5) for z in (-1.3, 1.2)]; w.pop()
    for k in range(13):  # Heizkamm
        x = -21 + k * 3.5; y = 17.0 + (21 - abs(x)) * .16; w.tube([(x, 22.6, 2.75), (x, y + .5, 2.75), (x, y, 2.2), (x, y, -2.2), (x, y + .5, -2.75), (x, 22.6, -2.75)], .13, 'brass', 8); w.box(.26, .16, 3.4, x, y - .05, 0, 'warm', .03)
    for x in (-4.4, 0, 4.4): w.at(x, 18.9 if x else 18.3, 3.0); w.tube([(0, 0, 0), (0, 3.4, -.2)], .05, 'iron', 6); w.lathe([(.0, -1.0), (.5, -.86), (.72, -.2), (.72, .3), (.4, .8), (.0, .95)], 'warm', 18); [w.beam((.78 * math.cos(q), -.9, .78 * math.sin(q)), (.78 * math.cos(q), .8, .78 * math.sin(q)), .08, .08, 'brass', .01) for q in (i * 1.0472 for i in range(6))]; w.lathe([(.95, .78), (.6, 1.15), (.1, 1.4), (0, 1.4)], 'brass', 20); w.pop()
    for _ in range(46): zapfen(w, R.uniform(-29, 29), 21.55, R.choice((-2.2, 2.2, 0)), R.uniform(.4, 2.2), R.uniform(.06, .13))
    return w


def tor_howler():
    """Hoernertor: zwei schraege Boecke aus Fachwerk, zwischen ihnen ein Traeger voller Klingen. Oben fangen zwei Hoerner den Wind und heulen."""
    w = Work(902); R = w.r
    for s_ in (-1, 1):
        X = lambda y: s_ * (31.0 + (22 - y) * .11); c = [(-1.1, -1.9), (1.1, -1.9), (1.1, 1.9), (-1.1, 1.9)]; ys = [-18, -14, -10, -6, -2, 2, 5.6, 9, 12.2, 15.2, 18, 20.6, 23]; D = lambda y: 1 + (22 - y) * .022
        for a, b in c: w.tube([(X(y) + a * D(y), y, b * D(y)) for y in ys], .3, 'iron', 10)
        for y0, y1 in zip(ys, ys[1:]):
            for k in range(4): a, b = c[k], c[(k + 1) % 4]; w.beam((X(y0) + a[0] * D(y0), y0, a[1] * D(y0)), (X(y1) + b[0] * D(y1), y1, b[1] * D(y1)), .15, .15, 'steel', .02); w.beam((X(y1) + a[0] * D(y1), y1, a[1] * D(y1)), (X(y1) + b[0] * D(y1), y1, b[1] * D(y1)), .2, .2, 'iron', .02)
        w.at(X(-5), -5, 0); w.lathe([(5.4, -9), (4.6, -4), (3.9, 0), (3.3, 3.4), (2.7, 6), (2.2, 7.6), (1.2, 8.4)], 'eis', 30, mod=lambda a, i: 1 + .13 * math.sin(a * 4 + i * 1.3) + .06 * math.sin(a * 9 + i)); w.pop()
        w.at(X(23) - s_ * .6, 25.4, 0, .1, s_ * .5, 0); w.box(2.6, .5, 3.6, 0, -2.3, 0, 'iron', .08); w.tube([(0, -2.2, .6), (0, -.4, .4)], .24, 'iron', 9)
        w.at(0, 0, 0, PI / 2, 0, 0); w.lathe([(.34, -4.6), (.46, -2.4), (.8, -.4), (1.5, 1.5), (2.7, 3.0), (3.5, 3.6), (3.58, 3.56), (2.8, 2.86), (1.62, 1.35), (.94, -.5), (.6, -2.4), (.48, -4.6)], 'teal' if s_ < 0 else 'rust', 40); w.lathe([(3.48, 3.5), (3.66, 3.5), (3.7, 3.72), (3.5, 3.74)], 'brass', 40); [w.lathe([(r, y - .1), (r + .13, y - .1), (r + .13, y + .1), (r, y + .1)], 'iron', 26) for r, y in ((.5, -2.6), (.86, -.5))]; w.pop(); w.pop()
    Z = [(-31, 17.6), (-24, 17.05), (-16, 16.8), (-8, 16.7), (0, 16.66), (8, 16.7), (16, 16.8), (24, 17.05), (31, 17.6)]
    for z in (-1.4, 1.4): w.tube([(x, y, z) for x, y in Z], .26, 'iron', 10); w.tube([(x, y + 4.7 - abs(x) * .03, z * .8) for x, y in Z], .22, 'iron', 10)
    n = 30
    for k in range(n):
        x0, x1 = -30 + 60 * k / n, -30 + 60 * (k + 1) / n; lo = lambda x: 16.66 + .94 * (abs(x) / 31) ** 2; hi = lambda x: lo(x) + 4.7 - abs(x) * .03
        for z in (-1.4, 1.4): w.beam((x0, lo(x0) if k % 2 else hi(x0), z if k % 2 else z * .8), (x1, hi(x1) if k % 2 else lo(x1), z * .8 if k % 2 else z), .13, .13, 'steel', .02)
        w.beam((x0, lo(x0), -1.4), (x0, lo(x0), 1.4), .16, .16, 'iron', .02)
        x = (x0 + x1) / 2; w.at(x, lo(x) + 2.4, 0, 0, R.uniform(.35, .95), R.uniform(-.05, .05)); w.slab([(-.62, -1.9), (.5, -1.75), (.66, 1.3), (.2, 1.95), (-.5, 1.6)], .09, R.choice(('teal', 'hull2', 'hull', 'rust', 'hull2', 'teal')), .02); w.box(.08, 3.8, .16, -.56, 0, 0, 'iron', .01); w.pop()
    for x in (-22, -11, 0, 11, 22): w.box(1.5, .3, .5, x, 16.62, 0, 'iron', .04); w.box(1.2, .1, .34, x, 16.46, 0, 'warm', .02)
    for _ in range(40): x = R.uniform(-29, 29); zapfen(w, x, 16.6 + .94 * (abs(x) / 31) ** 2, R.choice((-1.4, 1.4)), R.uniform(.3, 1.4), R.uniform(.05, .1))
    w.at(0, 21.35, 0, 0, PI / 2, 0); [wehe(w, z, 0, a, b, .8, .26) for z in (-1.1, 1.1) for a, b in ((-26, -9), (-10, 8), (7, 26))]; w.pop(); return w


def _ellipse(a, r, z=0): return (r * math.cos(a), r * .82 * math.sin(a), z)


def _normal(a): return math.atan2(math.sin(a) / .82, math.cos(a))


def joch_frost():
    """Rippenjoch: Keile aus Schiefer und Holz reiten auf einem Kupferrohr, das die Bahn darunter eisfrei haelt."""
    w = Work(911); R = w.r; bahn = lambda r, z: [(r, -10, z), (r, -4, z)] + [_ellipse(PI * k / 60, r, z) for k in range(61)] + [(-r, -4, z), (-r, -10, z)]
    w.tube(bahn(30.4, 0), .44, 'brass', 14); [w.tube(bahn(30.95, z), .2, 'steel', 9) for z in (-.95, .95)]; n = 46
    for k in range(n):
        a = PI * (k + .5) / n; holz = k % 2; l = R.uniform(1.5, 1.9) + (1.1 if k % 6 == 3 else 0); x, y, _ = _ellipse(a, 31.0 + l / 2); w.at(x, y, 0, 0, 0, _normal(a))
        w.box(l, .92 if holz else 1.12, 2.3 if holz else 2.05, 0, 0, 0, ('timber' if k % 4 == 1 else 'timber2') if holz else ('slate' if R.random() < .75 else 'stone'), .09, rz=R.uniform(-.03, .03))
        if holz: w.box(.26, 1.02, 2.4, l / 2 - .14, 0, 0, 'brass', .03)
        if math.sin(a) > .55: w.box(.3, 1.1, 2.3, l / 2 + .12, 0, 0, 'snow', .12)
        if k % 6 == 3: [w.box(.14, .8, .3, -l / 2 - .5, 0, z, 'warm', .02) for z in (-.62, .62)]
        w.pop()
    for s_ in (-1, 1): schiefer(w, s_ * 31.5, -10, 0, 3.4, 12.4, 3.8, 9); w.box(4.2, .5, 4.6, s_ * 31.5, 2.6, 0, 'timber2', .08); wehe(w, s_ * 33.0, 2.8, -2.2, 2.2, 1.4, .5)
    for _ in range(38): a = R.uniform(.5, PI - .5); x, y, _z = _ellipse(a, 30.0); zapfen(w, x, y, R.uniform(-.7, .7), R.uniform(.3, 1.8), R.uniform(.05, .12))
    return w


def joch_howler():
    """Windkamm: ein Bogen aus drei Rohren, aussen stehen Klingen wie die Federn eines Vogels, jede etwas anders gedreht."""
    w = Work(912); R = w.r; bahn = lambda r, z: [(r, -10, z), (r, -4, z)] + [_ellipse(PI * k / 60, r, z) for k in range(61)] + [(-r, -4, z), (-r, -10, z)]
    [w.tube(bahn(30.35, z), .23, 'iron', 10) for z in (-.95, .95)]; w.tube(bahn(32.2, 0), .27, 'iron', 10); n = 48
    for k in range(n):
        a, b = PI * k / n, PI * (k + 1) / n
        for z in (-.95, .95): w.beam(_ellipse(a, 30.35 if k % 2 else 32.2, z if k % 2 else 0), _ellipse(b, 32.2 if k % 2 else 30.35, 0 if k % 2 else z), .12, .12, 'steel', .02)
        w.beam(_ellipse(a, 30.35, -.95), _ellipse(a, 30.35, .95), .13, .13, 'steel', .02); m = (a + b) / 2; x, y, _ = _ellipse(m, 32.4); L = 1.6 + 1.7 * math.sin(m) ** 2 + R.uniform(-.2, .3)
        w.at(x, y, 0, R.uniform(.35, .95), 0, _normal(m)); w.slab([(0, -.62), (L * .7, -.46), (L, .05), (L * .55, .6), (0, .5)], .08, R.choice(('teal', 'hull2', 'hull', 'rust', 'hull2')), .02); w.box(L * .96, .1, .16, L * .48, -.42, 0, 'iron', .01); w.pop()
        if k % 8 == 4: x, y, _ = _ellipse(a, 30.0); w.at(x, y, 0); w.lathe([(0, -.3), (.24, -.16), (.24, .16), (0, .3)], 'warm', 12); w.pop()
    for s_ in (-1, 1): w.box(3.4, 1.4, 3.6, s_ * 31.2, -.2, 0, 'iron', .12); w.at(s_ * 31.2, -2, 0); w.lathe([(3.6, -8), (3.1, -3), (2.6, 0), (2.1, 2.2), (1.5, 3.4)], 'eis', 24, mod=lambda a, i: 1 + .15 * math.sin(a * 4 + i * 1.7)); w.pop()
    for _ in range(30): a = R.uniform(.45, PI - .45); x, y, _z = _ellipse(a, 30.1); zapfen(w, x, y, R.choice((-.95, .95)), R.uniform(.3, 1.3), R.uniform(.04, .09))
    return w


def kurve_frost():
    """Fuenf Winkel aus Kupferklingen zwischen zwei Schieferpfeilern: von weitem Pfeile, von nahem eine Jalousie vor der Glut."""
    w = Work(921); R = w.r
    for x in (-7.0, 7.4): schiefer(w, x, -9.5, 0, 1.5, 7.4, 1.8, 7); w.box(.5, 5.2, .5, x, .2, 0, 'timber', .06); w.box(1.3, .3, 1.3, x, 2.9, 0, 'slate', .06); w.box(1.1, .3, 1.1, x, 3.18, 0, 'snow', .13)
    for y in (-2.1, 2.25): w.box(14.6, .32, .42, .2, y, 0, 'timber2', .05)
    w.box(14.4, .16, .14, .2, 0, 0, 'iron', .02)
    for i in range(5):
        x = -5.6 + i * 2.6
        for s_ in (-1, 1): w.slab([(x - 1.0, s_ * 1.82), (x + .1, s_ * 1.82), (x + 1.75, 0), (x + .65, 0)], .18, 'brass' if (i * 2 + (s_ > 0)) % 5 else 'ochre', .04); w.beam((x + .18, s_ * 1.8, 0), (x + 1.82, s_ * .05, 0), .15, .4, 'warm', .02); [w.box(.1, .1, .3, x - .3 + t * 1.1, s_ * (1.7 - 1.5 * t), 0, 'iron', .02) for t in (.2, .6)]
    w.at(0, 2.42, 0, 0, PI / 2, 0); [wehe(w, 0, 0, a, b, .8, .3) for a, b in ((-6.6, -1.2), (-1.8, 3.4), (2.6, 6.8))]; w.pop(); [zapfen(w, R.uniform(-6.6, 7), 2.1, R.uniform(-.15, .15), R.uniform(.2, .7), .05) for _ in range(16)]; return w


def kurve_howler():
    """Vier Klingen am gespannten Seil, die vorderste am groessten. Der Wind darf durch, der Blick nicht."""
    w = Work(922); R = w.r
    for x in (-7.2, 7.4): w.tube([(x * 1.02, -9.5, 0), (x, -2, 0), (x * .985, 3.3, 0)], [.3, .24, .15], 'iron', 10); w.at(x * 1.01, -6.4, 0); w.lathe([(1.7, -3), (1.35, -.5), (.95, 1.2), (.5, 2.4)], 'eis', 16, mod=lambda a, i: 1 + .16 * math.sin(a * 3 + i)); w.pop(); w.box(.6, .3, .6, x * .99, 2.2, 0, 'rust', .04)
    for y in (-2.0, 0, 2.1): w.tube([(-7.2, y, 0), (0, y - .06, 0), (7.4, y, 0)], .07, 'steel', 7)
    for i, m in enumerate(('hull2', 'teal', 'hull', 'rust')):
        x = -5.2 + i * 3.2; h = 1.7 + i * .14
        for s_ in (-1, 1): w.slab([(x - 1.35, s_ * h), (x + .1, s_ * h), (x + 2.0, 0), (x + .55, 0)], .14, m, .03); w.beam((x + .16, s_ * h, 0), (x + 2.06, s_ * .05, 0), .13, .36, 'warm', .02); w.beam((x - .6, s_ * h, -.1), (x + 1.2, s_ * .05, -.1), .09, .1, 'iron', .01)
    [zapfen(w, R.uniform(-6.6, 7), R.choice((-2.0, 2.1)), 0, R.uniform(.2, .8), .05) for _ in range(20)]; return w


def _bogen(n, W=34.0, H=26.0):
    """n Stuecke gleicher Laenge auf dem Umriss eines Tunnels (|x/W|^3 + |y/H|^3 = 1): Mitte, Richtung nach aussen, Laenge."""
    P = []
    for k in range(1201): a = PI * k / 1200; c, q = math.cos(a), math.sin(a); P.append(V((W * math.copysign(abs(c) ** (2 / 3), c), H * abs(q) ** (2 / 3), 0)))
    L = [0]
    for a, b in zip(P, P[1:]): L.append(L[-1] + (b - a).length)
    def at(l):
        k = min(1199, max(0, next((j for j in range(1201) if L[j] >= l), 1200) - 1)); return P[k].lerp(P[k + 1], min(1, max(0, (l - L[k]) / max(1e-6, L[k + 1] - L[k]))))
    out = []
    for k in range(n): l0, l1 = L[-1] * k / n, L[-1] * (k + 1) / n; a, b, m = at(l0), at(l1), at((l0 + l1) / 2); t = (b - a).normalized(); nn = V((t.y, -t.x, 0)); nn = nn if nn.dot(m) > 0 else -nn; out.append((m, math.atan2(nn.y, nn.x), (b - a).length))
    return out


def portal_frost():
    """Tunnelmund: Keilsteine aus Schiefer, jeder fuenfte ein Balkenkopf, davor das Heizrohr, das die Kante eisfrei haelt. Oben liegt ein Sims gegen Lawinen."""
    w = Work(945); R = w.r; teile = _bogen(58); rohr = [m + V((math.cos(a), math.sin(a), 0)) * .55 for m, a, _ in _bogen(90)]
    for z in (-2.9, 2.9): w.tube([(rohr[0].x, -5, z)] + [(p.x, p.y, z) for p in rohr] + [(rohr[-1].x, -5, z)], .36, 'brass', 12)
    for k, (m, a, l) in enumerate(teile):
        holz = k % 5 == 2; d = R.uniform(5.2, 6.3) + (1.5 if holz else 0); r = R.uniform(3.0, 4.3) + (1.0 if holz else 0); w.at(m.x, m.y, 0, 0, 0, a)
        w.box(r, l * (.72 if holz else .985), d, .9 + r / 2, 0, R.uniform(-.12, .12), ('timber' if k % 2 else 'timber2') if holz else ('stone' if R.random() < .22 else 'slate'), .13, rz=R.uniform(-.02, .02))
        if holz: [w.box(r + .1, l * .78, .3, .9 + r / 2, 0, z, 'brass', .03) for z in (-d / 2 + .2, d / 2 - .2)]; [w.box(.7, .34, .2, 2.0, 0, z, 'warm', .02) for z in (-d / 2 - .06, d / 2 + .06)]
        if math.sin(a) > .62: w.box(1.1, l * 1.03, 8.4, r + 1.3, 0, 0, 'slate', .12, rz=R.uniform(-.03, .03)); w.box(.55, l * 1.0, 8.0, r + 2.05, 0, 0, 'snow', .22)
        w.pop()
        if math.sin(a) > .62: [zapfen(w, m.x + math.cos(a) * (r + .6) + R.uniform(-.8, .8), m.y + math.sin(a) * (r + .75), z * 4.1, R.uniform(.5, 2.4), R.uniform(.06, .14)) for z in (-1, 1) for _ in range(2)]
    for s_ in (-1, 1): schiefer(w, s_ * 37.0, -5.5, 0, 4.6, 7.6, 6.6, 5); [wehe(w, s_ * 38.5, .9, z0, z1, 3.4, 1.0, s_ * -.3) for z0, z1 in ((-5.4, -.6), (.4, 5.6))]
    return w


def portal_howler():
    """Tunnelmund als Trichter: zwei Lagen Blech greifen uebereinander wie Schuppen und druecken den Wind in den Berg. Unten hat das Eis sie schon."""
    w = Work(946); R = w.r; fein = _bogen(90)
    for r, z, d in ((.45, -2.6, .3), (.45, 2.6, .3), (3.6, -3.4, .22), (3.6, 3.4, .22), (.4, 0, .22)):
        p = [m + V((math.cos(a), math.sin(a), 0)) * r for m, a, _ in fein]; w.tube([(p[0].x, -5, z)] + [(q.x, q.y, z) for q in p] + [(p[-1].x, -5, z)], d, 'iron', 9)
    for k, (m, a, l) in enumerate(_bogen(46)):
        w.at(m.x, m.y, 0, 0, 0, a)
        for z in (-1, 1): w.box(.18, .16, 6.8, 3.6, l / 2, 0, 'steel', .02) if z > 0 else None; w.beam((.45, -l / 2, z * 2.6), (3.6, -l / 2, z * 3.4), .15, .15, 'iron', .02)
        for z in (-1, 1): w.box(3.9, l * 1.14, .14, 2.5, 0, z * (2.75 + .1 * (k % 2)), R.choice(('hull2', 'teal', 'hull', 'rust', 'hull2', 'hull')), .03, ry=z * -.2, rz=R.uniform(-.03, .03)); [w.box(.12, .12, .3, .9 + 2.9 * u, l * .42, z * (2.75 + .22 * u), 'iron', .02) for u in (.05, .5, .95)]
        w.box(.12, l * .98, 5.4, .2, 0, 0, 'hull2', .02)
        if k % 6 == 3: [w.box(.5, .9, .22, 1.2, 0, z * 3.05, 'warm', .03) for z in (-1, 1)]
        w.pop()
    for s_ in (-1, 1): w.at(s_ * 36.4, -3, 0); w.lathe([(6.2, -3), (5.6, 0), (4.4, 4.2), (3.2, 7.6), (1.9, 10.2), (.5, 11.6)], 'eis', 32, mod=lambda a, i: 1 + .13 * math.sin(a * 5 + i * 1.3) + .07 * math.sin(a * 11 + i)); w.pop(); wehe(w, s_ * 40.0, -.6, -6.5, 6.0, 5.2, 1.5, s_ * -.2)
    for _ in range(60):
        m, a, _l = R.choice(fein)
        if math.sin(a) > .5: zapfen(w, m.x + math.cos(a) * .3, m.y + math.sin(a) * .3, R.choice((-2.6, 2.6, 0)), R.uniform(.5, 2.8), R.uniform(.06, .15))
    return w


# ================================================================ Bauten im Hochland
def tempel():
    """Heizkloster: vier Stufen aus Schiefer, jede mit auskragendem Dach. Kupferrohre tragen die Waerme aus dem Berg nach oben, oben glueht die Glocke."""
    w = Work(931); R = w.r; stufen = ((0, 46, 34, -7, 14, 9, 3.2, 1.3, 1.4), (-3, 32, 21, 8.3, 9.4, 7, 2.6, 1.0, 2.1), (-4.5, 20, 13, 19.2, 8, 6, 2.2, 1.0, 2.0), (-5, 9.6, 8.6, 28.7, 8.2, 7, 1.7, .8, 1.7))
    for z, b, l, y, h, n, lang, tief, aus in stufen: mauer(w, 0, z, b, l, y, h, n, .055, lang, tief); traufe(w, 0, z, b - 2 * .055 * h, l - 2 * .055 * h, y + h, aus)
    for x in (-18.5, -13.5, 13.5, 18.5): fenster(w, x, 2.2, 16.6, 1.3, 3.6, 0)
    for x in (-13, -8.6, -4.2, 4.2, 8.6, 13): fenster(w, x, 12.8, 7.3, 1.2, 4.6, 0)
    for x in (-7, -2.4, 2.4, 7): fenster(w, x, 23.2, 1.8, 1.0, 3.8, 0, 2)
    for s_, e in ((2, 1), (3, -1)):
        for z in (-9, -4.5, 0, 4.5): fenster(w, e * 15.75, 12.8, z, 1.1, 4.2, s_)
        for z in (-11, -4, 3, 10): fenster(w, e * 22.6, 2.2, z, 1.2, 3.4, s_)
    fenster(w, 0, 32.6, -.95, 2.2, 3.6, 0, 4); w.at(0, 38.6, -5); w.lathe([(3.0, 0), (3.2, .5), (2.7, 1.1), (2.3, 2.7), (1.5, 4.0), (.6, 4.9), (.26, 6.8), (0, 7.0)], 'brass', 34, bevel=.03); [w.lathe([(r, y), (r + .12, y + .06), (r + .12, y + .34), (r, y + .4)], 'warm', 34) for r, y in ((2.5, 1.4), (2.14, 2.5))]; w.pop()
    for k in range(15): w.box(9.4, .56, 1.7, 0, 7.6 - k * .56, 17.6 + k * 1.1, 'slate' if k % 3 else 'stone', .06)  # Treppe
    for s_ in (-1, 1):
        for k in range(5): mauer(w, s_ * 5.9, 18.8 + k * 3.3, 2.2, 3.3, -3, 10.6 - k * 1.86, 6 - k, .0, 1.4, .7) if k < 4 else None
        w.tube([(s_ * 5.9, 9.0, 17.4), (s_ * 5.9, 8.8, 18.6), (s_ * 5.9, 1.4, 32.6), (s_ * 5.9, -1.5, 33.4)], .16, 'brass', 9)
        for x, r in ((19.6, .62), (17.6, .4)): w.tube([(s_ * x, -4, 18.1), (s_ * x, 6.6, 17.9), (s_ * x * .97, 9.4, 16.2), (s_ * x * .82, 10.4, 9.4), (s_ * x * .82, 17.4, 8.9), (s_ * x * .8, 19.6, 7.0), (s_ * x * .57, 20.6, 3.2), (s_ * x * .57, 27.2, 2.7), (s_ * x * .5, 29.6, .6), (s_ * x * .29, 30.4, -.4), (s_ * x * .29, 38.0, -.6)], r, 'brass', 13)
        w.at(s_ * 11.4, 0, 22.4); w.lathe([(2.5, -3), (2.7, -.1), (2.7, .4), (2.2, .8), (2.2, 5.2), (2.7, 5.5), (2.7, 6.0), (1.4, 7.1), (.4, 7.7), (0, 7.8)], 'brass', 32, bevel=.03); w.lathe([(2.22, 2.2), (2.34, 2.3), (2.34, 3.5), (2.22, 3.6)], 'warm', 32); [w.beam((2.44 * math.cos(q), .8, 2.44 * math.sin(q)), (2.44 * math.cos(q), 5.2, 2.44 * math.sin(q)), .16, .2, 'iron', .02) for q in (i * .5236 for i in range(12))]; w.pop()
        for x in (6.4, 10.8): w.box(1.5, 7.6, .08, s_ * x, 13.0, 7.62, 'cloth' if x < 8 else 'cloth2', .01)
        for x, y, z, h in ((21.6, 9.4, 14.6, 4.0), (14.8, 20.4, 5.2, 3.2)): w.tube([(s_ * x, y, z), (s_ * x, y + h, z)], .5, 'brass', 12); w.at(s_ * x, y + h, z); w.lathe([(.5, 0), (.95, .3), (.95, .55), (.2, 1.1), (0, 1.1)], 'brass', 18); w.pop()
    return w


def schrein():
    """Wegmal: Schieferscheiben, die jeder Reisende um eine weitere erhoeht hat, in der Nische brennt ein Licht. Drei Leinen halten es im Sturm."""
    w = Work(941); R = w.r; y = -1.2; r = 3.1; k = 0
    while r > .62:
        h = R.uniform(.34, .6); w.at(R.uniform(-.09, .09), y, R.uniform(-.09, .09), R.uniform(-.02, .02), R.uniform(0, 6.28), 0); w.lathe([(0, 0), (r * .96, 0), (r, h * .3), (r * .97, h * .95), (0, h)], 'slate' if R.random() < .7 else 'stone', 17, bevel=.04, mod=lambda a, i, p=R.uniform(0, 6): 1 + .07 * math.sin(a * 3 + p) + .05 * math.sin(a * 7 + p * 2)); w.pop(); y += h * .97; r *= R.uniform(.86, .95) if k > 3 else .97; k += 1
        if k in (5, 9): w.at(0, y - .1, 0); w.lathe([(r * 1.0, 0), (r * 1.1, .05), (r * 1.1, .24), (r * 1.0, .3)], 'brass', 26); w.pop()
    w.box(1.3, 1.5, .5, 0, 1.0, 2.75, 'timber2', .06); w.box(.9, 1.1, .5, 0, 1.0, 2.86, 'warm', .04); w.box(1.9, .22, 1.1, 0, 1.9, 2.8, 'slate', .05); w.box(1.7, .2, .95, 0, 2.08, 2.8, 'snow', .08); w.tube([(0, y - .1, 0), (0, y + 2.4, 0)], [.13, .07], 'brass', 9); w.at(0, y + 1.6, 0); w.lathe([(0, -.35), (.42, 0), (0, .5)], 'brass', 16); w.pop(); w.at(0, y - .06, 0); w.lathe([(.86, -.02), (.8, .16), (.4, .3), (0, .34)], 'snow', 18); w.pop()
    for q in (.5, 2.6, 4.7):
        a = V((0, y + 1.0, 0)); b = V((7.6 * math.cos(q), -.6, 7.6 * math.sin(q))); w.rope(a, b, .5, .035, 'rubber', 10); w.box(.5, .7, .5, b.x, -.3, b.z, 'timber2', .05)
        for i in range(1, 9): t = i / 9.6; p = a.lerp(b, t); w.at(p.x, p.y - 2.0 * t * (1 - t) - .03, p.z, 0, -q + R.uniform(-.25, .25), R.uniform(-.2, .2)); w.slab([(-.34, 0), (.34, 0), (.28, -1.0), (0, -.76), (-.28, -1.0)], .03, ('cloth', 'teal', 'cloth2', 'ochre', 'red')[i % 5], 0); w.pop()
    [wehe(w, x, -.25, z0, z1, 2.0, .55) for x, z0, z1 in ((-3.0, -2.6, 2.4), (2.9, -3.0, 1.6))]; return w


def warte():
    """Schutzwarte: ein halb vergrabener Tonnenbau aus Huellblech. Drinnen ist Licht, das Rohr auf dem Ruecken haelt ihn schneefrei, eine Seite ist trotzdem verweht."""
    w = Work(951); R = w.r; q = [(5.0 * math.cos(a), 4.6 * math.sin(a) ** .82) for a in (k / 16 * PI for k in range(17))]; w.loft([[(x * k, y * k - .1, z) for x, y in q] + [(-5.0 * k, -1.6, z), (5.0 * k, -1.6, z)] for z, k in ((-7, .97), (-5, 1), (-2.5, 1), (0, 1), (2.5, 1), (5, 1), (7, .97))], 'hull', 1, .05, (True, True), ('hull', 'hull2', 'rust', 'teal'))
    for z in (-7.1, -3.6, 0, 3.6, 7.1): w.tube([(x * 1.03, y * 1.03 - .1, z) for x, y in q], .17, 'iron', 8)
    w.box(3.6, 3.3, .7, 0, 1.4, 7.2, 'iron', .1); w.box(2.5, 2.6, .5, 0, 1.2, 7.42, 'hull2', .06); [w.box(.16, 2.6, .2, x, 1.2, 7.66, 'warm', .02) for x in (-1.42, 1.42)]; w.box(4.6, .3, 2.2, 0, 3.3, 8.0, 'hull2', .06, rx=.09); w.box(4.4, .34, 2.0, 0, 3.6, 7.9, 'snow', .14, rx=.09); [w.box(1.0, .8, .3, x, 2.6, 7.12, 'warm', .04) for x in (-3.1, 3.1)]
    w.tube([(-1.2, 4.6, -6.6), (-1.2, 4.75, 0), (-1.2, 4.6, 6.4)], .3, 'brass', 12); w.tube([(-1.2, 4.6, -6.6), (-1.6, 6.8, -6.6)], .3, 'brass', 12); w.at(-1.6, 6.8, -6.6); w.lathe([(.3, 0), (.7, .2), (.7, .42), (.1, .8), (0, .8)], 'brass', 16); w.pop()
    w.tube([(3.0, 3.4, -4.6), (3.1, 9.6, -4.6)], [.12, .06], 'steel', 8); w.at(3.1, 9.0, -4.6, .5, .6, 0); w.lathe([(0, 0), (.6, .1), (1.0, .36), (1.04, .34), (.62, .04), (0, -.06)], 'hull2', 22); w.pop(); w.box(.2, .2, .2, 3.1, 9.7, -4.6, 'alarm', .03)
    for x, z, a in ((5.6, 4.8, .3), (6.4, 3.0, 1.1), (5.9, 5.3, .7)): w.box(1.4, 1.1, 1.1, x, .2, z, R.choice(('ochre', 'teal', 'hull2')), .08, ry=a); w.box(1.45, .14, 1.15, x, .82, z, 'snow', .06, ry=a)
    [wehe(w, x, y, z0, z1, b, h, s_) for x, y, z0, z1, b, h, s_ in ((-5.4, -.5, -7.4, 6.2, 5.2, 2.9, -.3), (1.9, 3.9, -6.6, 5.6, 3.6, .8, .2), (4.9, -.5, -7.2, 1.6, 3.0, 1.2, .3), (0, -.6, 8.6, 12.5, 3.4, .5, 0))]; [zapfen(w, R.uniform(-2.1, 2.1), 3.2, 9.0, R.uniform(.2, .8), .05) for _ in range(9)]; return w


def leinen():
    """Bänderleinen zwischen drei Masten: farbige Tuecher, die im Wind stehen und zeigen, wo unter dem Schnee der Weg liegt."""
    w = Work(961); R = w.r; M = ((-15, 10.5), (0, 13.0), (15, 9.6))
    for z, h in M: schiefer(w, 0, -1.4, z, 1.9, 2.0, 1.9, 4); w.tube([(0, -.6, z), (R.uniform(-.1, .1), h * .5, z), (R.uniform(-.25, .25), h, z)], [.24, .2, .13], 'timber', 10); w.at(0, h, z); w.lathe([(0, -.3), (.34, -.1), (.2, .3), (.05, .9), (0, .9)], 'brass', 14); w.pop(); [w.rope((0, h * .86, z), (e * 5.2, -.7, z + f), .25, .03, 'rubber', 6) for e in (-1, 1) for f in (-1.6, 1.6)]
    for (z0, h0), (z1, h1) in zip(M, M[1:]):
        for lage, sag in ((.95, 1.6), (.72, 1.9), (.5, 1.7)):
            a, b = V((0, h0 * lage, z0)), V((0, h1 * lage, z1)); w.rope(a, b, sag, .035, 'rubber', 14); n = 13
            for i in range(1, n): t = i / n; p = a.lerp(b, t); w.at(p.x, p.y - sag * 4 * t * (1 - t) - .02, p.z, R.uniform(.1, .5), PI / 2 + R.uniform(-.2, .2), R.uniform(-.1, .1)); L = R.uniform(1.2, 1.7); w.slab([(-.42, 0), (.42, 0), (.36, -L), (0, -L * .76), (-.36, -L)], .03, ('red', 'cloth', 'teal', 'cloth2', 'ochre')[(i + int(lage * 10)) % 5], 0); w.pop()
    [wehe(w, R.uniform(-.8, .8), -.3, z - 2.2, z + 2.4, 3.2, .7) for z, _h in M]; return w


def kernbohrer():
    """Eiskernbohrer: ein Dreibein, das ein Rohr in den Gletscher treibt, daneben liegen die Kerne sortiert in ihrer Lade."""
    w = Work(971); R = w.r; top = V((0, 17.5, 0))
    for k in range(3):
        q = k * 2.0944 + .4; f = V((5.6 * math.cos(q), -.8, 5.6 * math.sin(q))); w.tube([f, f.lerp(top, .5), top], [.34, .3, .2], 'iron', 10); w.at(f.x, 0, f.z); w.lathe([(1.2, -1.2), (1.1, 0), (.7, .3), (.3, .5)], 'iron', 18); w.pop()
        g = V((5.6 * math.cos(q + 2.0944), -.8, 5.6 * math.sin(q + 2.0944)))
        for t in (.25, .5, .74): w.tube([f.lerp(top, t), g.lerp(top, t)], .11, 'steel', 7)
        for t0, t1 in ((.02, .25), (.25, .5), (.5, .74)): w.beam(f.lerp(top, t0), g.lerp(top, t1), .1, .1, 'steel', .01)
    w.tube([(0, -2, 0), (0, 16.2, 0)], .3, 'steel', 14); [(w.at(0, y, 0), w.lathe([(.3, -.2), (.44, -.2), (.44, .2), (.3, .2)], 'brass', 16), w.pop()) for y in (2, 5, 8, 11)]; w.at(0, 12.6, 0); w.lathe([(.4, -1.4), (1.1, -1.3), (1.25, -.6), (1.25, .8), (.9, 1.4), (.4, 1.6)], 'teal', 26, bevel=.03); [w.box(.3, 1.6, .4, 1.3 * math.cos(a), 0, 1.3 * math.sin(a), 'iron', .03, ry=-a) for a in (i * 1.0472 for i in range(6))]; w.pop(); w.box(1.6, .5, 1.6, 0, 17.6, 0, 'iron', .06); w.box(.3, .3, .3, 0, 18.1, 0, 'alarm', .04)
    w.at(0, -.2, 0); w.lathe([(2.2, -.6), (2.1, .3), (1.2, .7), (.5, .8)], 'eis', 24, mod=lambda a, i: 1 + .1 * math.sin(a * 5 + i)); w.pop()
    w.at(9.4, 0, 2.4, 0, .25, 0); w.box(4.6, 3.3, 3.4, 0, 1.2, 0, 'hull', .12); w.box(4.9, .3, 3.8, 0, 3.0, 0, 'hull2', .06); w.box(1.9, 1.1, .2, -.6, 1.7, 1.75, 'warm', .03); w.box(1.0, 2.2, .2, 1.4, .9, 1.75, 'rust', .04); w.junk(-1.8, 1.8, -1.3, 1.1, 3.1, 7); wehe(w, .4, 3.1, -1.8, 1.7, 3.2, .5); wehe(w, -2.6, -.5, -1.9, 1.9, 1.6, 1.0, -.3); w.tube([(-2.3, 2.4, -1.0), (-5.0, 3.4, -1.6), (-8.6, 11.8, -2.2)], .13, 'rubber', 8); w.pop()
    w.at(-8.6, 0, -1.6, 0, -.35, 0); [w.box(.35, 1.3, 5.6, x, .3, 0, 'timber2', .05) for x in (-2.2, 0, 2.2)]
    for r_ in range(3):
        for k in range(6 - r_): z = -2.2 + k * .82 + r_ * .41; w.tube([(-2.9 + R.uniform(-.2, .2), 1.25 + r_ * .68, z), (2.9 + R.uniform(-.3, .2), 1.25 + r_ * .68, z)], .36, 'eis', 14); w.box(.3, .8, .8, R.uniform(-1.8, 1.8), 1.25 + r_ * .68, z, 'brass', .06)
    wehe(w, 0, 3.0, -1.2, 1.4, 4.4, .3); w.pop(); return w


def schlitten():
    """Lastschlitten: Kufen fuer den Fall, dass das Schwebefeld ausfaellt. Es ist ausgefallen."""
    w = Work(981); R = w.r; w.loft([[(x * k, y0 + o, z), (x * k, y0 + .55 + o, z), (-x * k, y0 + .55 + o, z), (-x * k, y0 + o, z)] for z, k, o, x, y0 in ((-5.4, .9, 0, 2.3, .7), (-4, 1, 0, 2.3, .7), (0, 1, 0, 2.3, .7), (3.4, 1, 0, 2.3, .7), (4.8, .92, .25, 2.3, .7), (6.0, .7, .9, 2.3, .7))], 'hull2', 1, .04, (True, True), ('hull2', 'hull', 'rust'))
    for s_ in (-1, 1): w.tube([(s_ * 1.9, -.1, -5.6), (s_ * 1.9, -.15, 3.6), (s_ * 1.9, .1, 5.2), (s_ * 1.75, 1.2, 6.5)], .15, 'steel', 9); [w.beam((s_ * 1.9, -.1, z), (s_ * 1.7, .8, z), .14, .2, 'iron', .02) for z in (-4.6, -1.6, 1.4, 4.0)]; w.box(.3, .9, 8.6, s_ * 2.2, 1.7, -.8, 'iron', .04); [w.at(s_ * 1.3, .55, z).lathe([(0, 0), (.75, 0), (.8, -.24), (.5, -.3), (0, -.3)], 'brass', 20) for z in (-3.4, 2.4)]; [w.pop() for _ in range(2)]
    for x, y, z, b, h, l, m, a in ((-1.0, 2.0, -3.4, 1.9, 1.6, 2.2, 'ochre', .04), (1.0, 1.8, -3.2, 1.7, 1.2, 1.9, 'teal', -.06), (0, 2.2, -.4, 3.4, 1.9, 2.6, 'timber', .02), (-.5, 3.7, -.6, 2.0, 1.1, 1.9, 'hull', .2), (.9, 1.8, 2.2, 1.5, 1.2, 1.7, 'red', -.1)): w.box(b, h, l, x, y, z, m, .08, ry=a); w.box(b + .06, .12, .2, x, y, z, 'iron', .02, ry=a)
    for z in (-3.2, -.4, 2.0): w.tube([(-2.3, 1.4, z), (-1.9, 3.0, z), (-.6, 4.2 if z == -.4 else 3.0, z), (.9, 3.9 if z == -.4 else 2.7, z), (2.0, 2.6, z), (2.3, 1.4, z)], .05, 'rubber', 6)
    w.box(2.0, 1.3, 1.1, 0, 2.0, 4.2, 'hull', .1); w.box(1.5, .5, .1, 0, 2.2, 4.8, 'cool', .02); w.tube([(0, 1.3, 6.2), (0, 1.0, 8.6), (0, .2, 10.4)], .11, 'steel', 8); [wehe(w, x, y, z0, z1, b, h, q) for x, y, z0, z1, b, h, q in ((-2.8, -.4, -6.2, 5.4, 3.2, 1.9, .5), (.4, 3.1, -1.6, .9, 3.2, .4, 0), (1.6, -.4, -5.8, 6.8, 2.6, .8, -.2), (0, 2.6, -4.4, -2.2, 3.4, .35, 0))]; return w


def kreisel():
    """Fuss des Windkreisels: ein Dreibein im Eis mit Getriebe und Heizleitung."""
    w = Work(991); R = w.r; w.lathe([(3.4, -2.4), (2.9, -.4), (2.3, .5), (1.5, 1.1), (.8, 1.3)], 'eis', 26, mod=lambda a, i: 1 + .13 * math.sin(a * 4 + i * 1.4)); w.tube([(0, 0, 0), (0, 7.4, 0)], [.5, .36], 'iron', 14)
    for k in range(3): q = k * 2.0944; w.tube([(3.0 * math.cos(q), -1, 3.0 * math.sin(q)), (1.2 * math.cos(q), 3.6, 1.2 * math.sin(q)), (.3 * math.cos(q), 6.4, .3 * math.sin(q))], [.26, .22, .16], 'iron', 9)
    w.at(0, 7.4, 0); w.lathe([(.4, -.7), (1.0, -.6), (1.1, 0), (.9, .5), (.4, .7)], 'brass', 26, bevel=.03); w.pop(); w.box(1.2, 1.5, .9, 1.4, 1.9, 0, 'hull2', .07); w.box(.6, .2, .1, 1.4, 2.2, .48, 'warm', .02); w.tube([(1.4, 1.4, .3), (3.6, .1, 1.4), (6.4, -.5, 2.0)], .16, 'brass', 9); wehe(w, -1.9, -.3, -2.6, 2.4, 2.6, .8, .3); return w


def kreisellauf():
    """Laeufer des Windkreisels: drei gewundene Klingen um eine Achse. Steht auf y = 0 und dreht sich um y."""
    w = Work(992); H = 11.0; n = 22; w.tube([(0, 0, 0), (0, H + .6, 0)], .22, 'steel', 12)
    for k in range(3):
        secs = []
        for i in range(n + 1):
            t = i / n; a = k * 2.0944 + t * 2.2; r = 2.9 * math.sin(PI * (.12 + .76 * t)) ** .7; c, s_ = math.cos(a), math.sin(a); wide = .85 * math.sin(PI * (.1 + .8 * t)) ** .5; tx, tz = -s_, c; secs.append([(c * (r + o) + tx * u, .4 + t * (H - .4), s_ * (r + o) + tz * u) for u, o in ((-wide, .05), (0, .13), (wide, .03), (wide, -.03), (0, .03), (-wide, -.03))])
        w.loft(secs, ('teal', 'hull2', 'rust')[k], 0, 0); [w.tube([(0, y, 0), (r * math.cos(a), y, r * math.sin(a))], .08, 'iron', 7) for y, r, a in ((.4 + t * (H - .4), 2.9 * math.sin(PI * (.12 + .76 * t)) ** .7, k * 2.0944 + t * 2.2) for t in (.18, .5, .82))]
    for y in (.6, H * .5, H): w.at(0, y, 0); w.lathe([(.22, -.2), (.46, -.16), (.46, .16), (.22, .2)], 'brass', 18); w.pop()
    w.at(0, H + .6, 0); w.lathe([(.3, 0), (.2, .4), (0, .5)], 'warm', 12); w.pop(); return w


# ---------------------------------------------------------------- Zweite Reihe (Sitzung 59, Issue #48: "Es fehlen ein paar Deko Assets"). Womit die Leute hier leben:
# Wasser aus Eis, Vorrat, Waerme, ein Platz fuer die Nacht. Eigene Entwuerfe wie oben, Schiefer, Holz und Kupfer.
def spiegelkessel():
    """Schmelze: neun hohle Kupferspiegel werfen die Sonne auf einen Kessel, das Wasser laeuft in ein Becken aus Schiefer."""
    w = Work(1011); R = w.r; w.lathe([(0, -1.4), (4.6, -1.4), (4.3, .1), (3.7, .42), (0, .5)], 'slate', 46, bevel=.05, mod=lambda a, i: 1 + .035 * math.sin(a * 5) + .02 * math.sin(a * 13 + i))
    for k in range(4):
        a = k * PI / 2 + .5; w.tube([(2.5 * math.cos(a), .2, 2.5 * math.sin(a)), (1.9 * math.cos(a), 2.4, 1.9 * math.sin(a)), (1.72 * math.cos(a), 4.3, 1.72 * math.sin(a))], [.2, .17, .14], 'iron', 10)
    w.at(0, 3.1, 0); w.lathe([(0, -.5), (.9, -.42), (1.62, .1), (1.86, .9), (1.8, 1.7), (1.5, 2.3), (.95, 2.72), (.5, 2.9), (.46, 3.5), (.7, 3.62), (.7, 3.78), (0, 3.95)], 'brass', 52, bevel=.02); [w.lathe([(r, y - .1), (r + .1, y - .06), (r + .1, y + .1), (r, y + .14)], 'iron', 40) for r, y in ((1.8, .7), (1.76, 1.8))]; w.lathe([(1.66, .16), (1.8, .22), (1.86, .52), (1.8, .56)], 'warm', 40)
    for k in range(18): q = k / 18 * 2 * PI; w.box(.09, .09, .09, 1.93 * math.cos(q), .7, 1.93 * math.sin(q), 'steel', .02, ry=-q)
    w.pop()
    for k in range(9):
        a = k / 9 * 2 * PI + .22; x, z = 9.6 * math.cos(a), 9.6 * math.sin(a); ry = math.atan2(-math.cos(a), -math.sin(a)); schiefer(w, x, -1.0, z, 1.5, 1.5, 1.5, 4); w.tube([(x, .4, z), (x, 2.5, z)], .13, 'iron', 9)
        w.at(x, 3.0, z, 0, ry, 0); [w.tube([(e * 2.42, 0, 0), (e * 2.3, -.75, 0), (0, -.95, 0)], .075, 'iron', 7) for e in (-1, 1)]; w.at(0, 0, 0, .86 + R.uniform(-.1, .1), 0, 0); w.lathe([(0, -.42), (.9, -.36), (1.7, -.12), (2.24, .24), (2.4, .4), (2.44, .34), (2.28, .14), (1.74, -.22), (.9, -.46), (0, -.52)], 'brass', 48, bevel=0)
        for q in range(6): c = q / 6 * 2 * PI; w.beam((.3 * math.cos(c), -.56, .3 * math.sin(c)), (2.3 * math.cos(c), .16, 2.3 * math.sin(c)), .07, .1, 'iron', .01)
        w.pop(); w.pop(); wehe(w, x + .9 * math.cos(a), -.35, z - 1.7, z + 1.7, 2.2, .7)
    w.tube([(1.5, 3.0, 0), (3.2, 2.8, .4), (5.2, 1.7, 1.6), (6.1, 1.0, 2.2)], [.16, .15, .14, .12], 'brass', 11); w.at(7.1, 0, 2.8); w.lathe([(0, -.9), (2.1, -.9), (2.05, .75), (1.75, .8), (1.7, .42), (0, .4)], 'stone', 34, bevel=.05, mod=lambda a, i: 1 + .05 * math.sin(a * 6 + i * .3)); w.lathe([(0, .43), (1.72, .45)], 'eis', 30); w.pop()
    for k in range(7): a = R.uniform(0, 6.28); w.box(1.2, .8, .9, 5.6 * math.cos(a), .1, 5.6 * math.sin(a), 'eis', .1, ry=R.uniform(0, 3))
    return w


def eisernte():
    """Eisernte: ein Saegerad im Bock schneidet den See in Bloecke, der Greifer hebt sie auf Kufen."""
    w = Work(1021); R = w.r
    for x in (-1.5, 1.5):
        for e in (-1, 1): w.beam((x * 1.5, -.7, e * 3.5), (x, 5.4, e * .18), .42, .42, 'timber', .06)
        w.beam((x * 1.32, 1.6, -2.35), (x * 1.32, 1.6, 2.35), .3, .34, 'timber2', .05); w.box(.7, .8, .8, x, 5.3, 0, 'iron', .08)
    w.tube([(-2.1, 5.3, 0), (2.4, 5.3, 0)], .17, 'steel', 14); Z = 52; rad = lambda k: 3.75 if k % 2 else 3.32
    w.at(0, 5.3, 0, 0, PI / 2, 0); w.slab([(rad(k) * math.cos(k / Z * 2 * PI + (.05 if k % 2 else 0)), rad(k) * math.sin(k / Z * 2 * PI + (.05 if k % 2 else 0))) for k in range(Z)], .1, 'steel', .012); w.pop()
    w.at(0, 5.3, 0, 0, 0, PI / 2); w.lathe([(.18, -.3), (.95, -.26), (.95, -.08), (1.3, -.06), (1.3, .06), (.95, .08), (.95, .26), (.18, .3)], 'brass', 36, bevel=.01); w.pop()
    w.at(4.6, 0, -2.6, 0, .2, 0); w.box(2.6, 2.3, 2.9, 0, .9, 0, 'hull', .12); w.box(2.8, .26, 3.1, 0, 2.2, 0, 'hull2', .06); w.box(.12, .7, 1.7, -1.34, 1.1, 0, 'warm', .03); w.tube([(.6, 2.2, .7), (.6, 3.9, .7), (.9, 4.4, .7)], .17, 'brass', 12); w.junk(-.9, .3, -1.1, .3, 2.34, 6); wehe(w, .7, 2.3, -1.4, 0, 1.8, .4); w.pop()
    w.at(2.4, 5.3, 0, 0, 0, PI / 2); w.lathe([(.17, -.16), (.8, -.14), (.72, 0), (.8, .14), (.17, .16)], 'timber2', 30); w.pop(); w.at(3.3, 1.6, -2.4, 0, 0, PI / 2); w.lathe([(.1, -.16), (.42, -.14), (.36, 0), (.42, .14), (.1, .16)], 'iron', 24); w.pop()
    [w.tube([(2.4, 5.3 + e * .74, e * .2), (3.3, 1.6 + e * .38, -2.4)], .05, 'rubber', 7) for e in (-1, 1)]
    def block(x, y, z, a=0.0): w.box(1.55 + R.uniform(-.08, .08), 1.1, 2.1 + R.uniform(-.15, .15), x, y, z, 'eis', .13, ry=a + R.uniform(-.04, .04)); w.box(1.4, .1, 1.9, x, y + .56, z, 'snow', .05, ry=a)
    w.at(-8.2, 0, 1.0, 0, .32, 0)
    for x in (-2.0, 0, 2.0): w.tube([(x, .55, 4.3), (x, .12, 3.7), (x, 0, 3), (x, 0, -3.6)], .16, 'timber2', 9)
    for z in (-3, -.6, 1.8): w.beam((-2.7, .28, z), (2.7, .28, z), .26, .22, 'timber', .04)
    for z in (-2.4, 0, 2.4): [block(x, .95, z) for x in (-1.75, 0, 1.75)]; [block(x, 2.12, z) for x in (-.9, .85)] if z < 2 else None
    block(0, 3.28, -1.3); [w.rope((-2.7, .5, z), (2.7, .5, z), -2.6 if z else -3.2, .045, 'rubber', 16) for z in (-2.4, 0)]; w.pop()
    w.tube([(-3.4, -.9, -4.2), (-3.4, 4.5, -4.2), (-3.3, 8.6, -4.0)], [.36, .32, .26], 'timber', 13); w.tube([(-3.3, 8.2, -4.0), (-5.6, 9.2, -2.2), (-8.4, 9.0, -.4)], [.22, .2, .14], 'timber', 11); w.beam((-3.35, 5.2, -4.1), (-5.7, 8.8, -2.2), .2, .2, 'timber2', .03); w.rope((-3.3, 8.7, -4.0), (-8.4, 9.05, -.4), -.5, .04, 'rubber', 8); w.tube([(-8.4, 9.0, -.4), (-8.4, 6.9, -.4)], .05, 'rubber', 6)
    [w.tube([(-8.4, 6.9, -.4), (-8.4 + e * .95, 6.3, -.4), (-8.4 + e * 1.0, 5.5, -.4), (-8.4 + e * .78, 5.1, -.4)], [.1, .09, .08, .04], 'iron', 9) for e in (-1, 1)]; w.at(-8.4, 0, -.4); block(0, 5.4, 0, .1); w.pop(); [zapfen(w, -8.4 + R.uniform(-.7, .7), 4.86, -.4 + R.uniform(-.9, .9), R.uniform(.2, .6), .05) for _ in range(6)]
    for x, z in ((1.6, 5.4), (3.6, 4.2), (-.6, 6.6), (5.2, 5.8)): block(x, .4, z, R.uniform(-.7, .7))
    [wehe(w, x, -.4, z0, z1, b, h) for x, z0, z1, b, h in ((-3.4, -6.4, -2.6, 2.6, .9), (2.3, -4.6, -1.0, 2.2, .7), (-11.4, -2.6, 4.0, 2.4, 1.0), (2.0, 2.6, 6.6, 3.0, .5))]; return w


def vorratshaus():
    """Vorratshaus: steht auf Pilzen aus Stein, damit kein Schnee und kein Tier hineinkommt. Blockbau, das Dach aus Schieferplatten."""
    w = Work(1031); R = w.r; B, L, y0 = 6.6, 7.4, 2.05
    for x in (-2.7, 2.7):
        for z in (-3.0, 0, 3.0): w.at(x, 0, z, 0, R.uniform(0, 6), 0); w.lathe([(0, -1.6), (.72, -1.6), (.5, .4), (.38, 1.12), (0, 1.12)], 'stone', 22, bevel=.03, mod=lambda a, i, p=R.uniform(0, 6): 1 + .07 * math.sin(a * 4 + p) + .04 * math.sin(a * 9 + i)); w.lathe([(0, 1.1), (1.12, 1.12), (1.2, 1.26), (1.02, 1.48), (0, 1.6)], 'slate', 26, bevel=.03, mod=lambda a, i, p=R.uniform(0, 6): 1 + .06 * math.sin(a * 3 + p)); w.pop()
    for x in (-2.7, 0, 2.7): balken(w, x, y0 - .22, -L / 2 - .7, L / 2 + .7, .4, .42)
    for k in range(13): w.box(B + .5, .13, .54, 0, y0 + .06, -L / 2 + .27 + k * .57, 'timber2', .03, ry=R.uniform(-.008, .008))
    n = 9; r = .27
    for k in range(n):
        y = y0 + .36 + k * .5
        for e in (-1, 1):
            w.tube([(e * B / 2 + R.uniform(-.03, .03), y, -L / 2 - R.uniform(.5, .8)), (e * B / 2, y, 0), (e * B / 2 + R.uniform(-.03, .03), y, L / 2 + R.uniform(.5, .8))], [r * R.uniform(.92, 1.06)] * 3, ('timber', 'timber2')[k % 3 == 1], 14)
            if e < 0 or not 0 < k < 6: w.tube([(-B / 2 - R.uniform(.5, .8), y + .25, e * L / 2), (B / 2 + R.uniform(.5, .8), y + .25, e * L / 2)], r * R.uniform(.94, 1.04), ('timber', 'timber2')[k % 4 == 2], 14)
            else: [w.tube([(s * (B / 2 + R.uniform(.5, .8)), y + .25, L / 2), (s * .95, y + .25, L / 2)], r, 'timber', 14) for s in (-1, 1)]
    yt = y0 + .36 + n * .5; H = 3.1
    for k in range(6): t = k / 6; [w.tube([(-(B / 2 + .3) * (1 - t), yt + .1 + t * H, e * L / 2), ((B / 2 + .3) * (1 - t), yt + .1 + t * H, e * L / 2)], r * .95, 'timber', 12) for e in (-1, 1)]
    al = math.atan2(H, B / 2 + .3)
    for e in (-1, 1):
        for i in range(10):
            for j in range(12):
                t = i / 10; x = e * (B / 2 + 1.25) * (1 - t); y = yt - .62 + t * (H + .86) + .05 * (j % 2); w.box(.98, .085, .86 + R.uniform(-.04, .04), x, y, -L / 2 - 1.0 + j * .86 + R.uniform(-.03, .03), 'slate' if R.random() < .8 else 'stone', .02, rz=-e * (al - .1) + R.uniform(-.03, .03), ry=R.uniform(-.04, .04))
        secs = []
        for q in range(12): z = -L / 2 - .95 + q * .83; k = R.uniform(.8, 1.15); secs.append([(e * (B / 2 + 1.05) * (1 - t) + e * .04, yt - .5 + t * (H + .86) + .1 + .34 * k * math.sin(PI * min(1, .12 + t * .95)) ** .6 * f, z) for t, f in [(u / 8, 1) for u in range(9)] + [(1, 0), (0, 0)]])
        w.loft(secs, 'snow', 0, 0)
        for _ in range(15): zapfen(w, e * (B / 2 + 1.5), yt - .7, R.uniform(-L / 2 - .8, L / 2 + .8), R.uniform(.25, 1.1), .06)
    w.box(1.7, 2.5, .2, 0, y0 + 1.5, L / 2 - .1, 'timber2', .04); [w.box(1.72, .13, .1, 0, y0 + y, L / 2 + .04, 'brass', .02) for y in (.7, 1.5, 2.3)]; w.at(.55, y0 + 1.45, L / 2 + .08, PI / 2, 0, 0); w.lathe([(.1, 0), (.18, .03), (.18, .08), (.1, .11)], 'iron', 18); w.pop()
    w.box(.42, .6, .42, 1.6, y0 + 2.6, L / 2 + .5, 'warm', .05); w.box(.6, .1, .6, 1.6, y0 + 2.95, L / 2 + .5, 'iron', .03); w.beam((1.6, y0 + 3.15, L / 2), (1.6, y0 + 3.15, L / 2 + .75), .09, .12, 'iron', .02)
    for x in (-.55, .55): w.beam((x, -.6, L / 2 + 2.7), (x, y0 + .3, L / 2 + .75), .13, .2, 'timber2', .03)
    for k in range(7): t = (k + .6) / 7.4; w.beam((-.6, -.6 + t * (y0 + .9), L / 2 + 2.7 - t * 1.95), (.6, -.6 + t * (y0 + .9), L / 2 + 2.7 - t * 1.95), .1, .1, 'timber', .02)
    for x, y, z in ((-2.2, .3, 4.9), (-3.3, .25, 5.3), (-2.7, 1.2, 5.05)): w.box(1.05, .9, 1.05, x, y, z, R.choice(('timber', 'ochre', 'hull2')), .05, ry=R.uniform(-.4, .4))
    [wehe(w, x, -.5, z0, z1, b, h, s_) for x, z0, z1, b, h, s_ in ((-4.2, -4.6, 4.2, 2.8, 1.2, -.3), (4.3, -4.0, 3.0, 2.2, .7, .2), (0, 6.4, 8.4, 3.4, .4, 0))]; return w


def windofen():
    """Windofen: Rundbau aus Schiefer fuer Leute, die der Sturm ueberrascht. Die kupferne Haube dreht sich in den Wind, drinnen brennt immer etwas."""
    w = Work(1041); R = w.r
    for k in range(17):
        y = -.8 + k * .42; t = max(0, (k - 8) / 9); r = 3.7 * math.sqrt(max(.03, 1 - t * t * .86)); m = max(9, int(r * 7.2)); o = R.uniform(0, 1)
        for i in range(m):
            a = (i + o) / m * 2 * PI; d = abs((a - PI / 2 + PI) % (2 * PI) - PI)
            if d * r < 1.0 and 1 < k < 8: continue
            w.box(2 * PI * r / m * R.uniform(.9, 1.04), .4 + R.uniform(-.03, .05), .95 + R.uniform(-.1, .2), r * math.cos(a), y + R.uniform(-.02, .02), r * math.sin(a), 'slate' if R.random() < .75 else 'stone', .05, ry=PI / 2 - a + R.uniform(-.06, .06), rx=R.uniform(-.03, .03))
    w.box(3.1, .42, 1.6, 0, 2.62, 3.75, 'slate', .07); w.box(3.0, .24, 1.45, 0, 2.94, 3.8, 'snow', .1); w.box(1.9, 2.2, .3, 0, 1.0, 2.6, 'warm', .05); [w.beam((x, -.3, 3.95), (x, 2.45, 3.95), .24, .3, 'timber2', .04) for x in (-1.15, 1.15)]
    for k in range(5): w.box(.1, 1.9, .08, -.7 + k * .35, .95, 3.0, 'iron', .02)
    w.at(0, 5.9, 0); w.lathe([(1.5, -.5), (1.42, .1), (1.0, .4), (.86, 1.4), (.98, 1.44), (.98, 1.66), (.82, 1.7)], 'brass', 40, bevel=.015); w.pop()
    w.at(0, 0, 0, 0, .7, 0); w.tube([(0, 7.4, 0), (0, 8.3, .05), (0, 9.05, .5), (0, 9.4, 1.35), (0, 9.42, 2.3)], [.74, .76, .84, 1.02, 1.42], 'brass', 34); [(w.at(0, 9.42, z, PI / 2, 0, 0), w.lathe([(r, -.07), (r + .12, -.05), (r + .12, .07), (r, .09)], 'iron', 34), w.pop()) for z, r in ((2.25, 1.38), (1.5, 1.08))]
    w.at(0, 9.3, -1.5, 0, PI / 2, 0); w.slab([(-1.5, .75), (0, .3), (.7, .2), (.7, -.2), (0, -.3), (-1.5, -.75), (-1.1, 0)], .05, 'teal', .01); w.pop(); w.tube([(0, 9.3, -.2), (0, 9.3, -1.6)], .07, 'iron', 8); w.pop()
    for r_ in range(4):
        for k in range(8 - r_): w.at(-5.0 + R.uniform(-.05, .05), .1 + r_ * .4, .6 - 1.8 + k * .46 + r_ * .23, 0, 0, PI / 2); w.lathe([(0, -.95), (.21, -.94), (.22, 0), (.21, .94), (0, .95)], 'timber', 11); w.pop()
    wehe(w, -5.0, 1.55, -1.3, 2.0, 2.2, .4); w.box(2.6, .3, .8, 3.0, .35, 4.4, 'timber', .06, ry=-.6); [w.box(.5, .7, .6, x, -.05, z, 'stone', .08) for x, z in ((2.2, 4.9), (3.8, 3.9))]
    [wehe(w, x, -.5, z0, z1, b, h, s_) for x, z0, z1, b, h, s_ in ((-4.0, -4.4, 1.0, 3.0, 1.9, -.4), (3.9, -3.6, 1.4, 2.6, 1.1, .3), (0, 4.8, 8.0, 3.2, .4, 0))]; return w


def balancesteine():
    """Balancesteine: drei Stapel aus langen Platten, die nur auf einem Punkt liegen. Wer sie sieht, weiss, dass die Bahn hier noch traegt."""
    w = Work(1051); R = w.r
    for x, z, hoch, dreh in ((0, 0, 9, .3), (4.6, -2.0, 6, 1.5), (-3.9, 2.6, 7, 2.4)):
        y = -1.1; schiefer(w, x, y, z, 2.6, 1.7, 2.4, 4); y += 1.62
        for k in range(hoch):
            h = R.uniform(.34, .62); f = 1 - k / hoch * .5; a = dreh + k * 1.13 + R.uniform(-.3, .3)
            if k % 2: w.at(x + R.uniform(-.06, .06), y, z + R.uniform(-.06, .06), R.uniform(-.03, .03), a, R.uniform(-.03, .03)); w.lathe([(0, 0), (.5 * f, .02), (.68 * f, h * .5), (.52 * f, h * .98), (0, h)], 'stone', 20, bevel=.03, mod=lambda q, i, p=R.uniform(0, 6): 1 + .12 * math.sin(q * 2 + p) + .06 * math.sin(q * 5 + p)); w.pop()
            else: w.box(R.uniform(2.6, 3.7) * f, h, R.uniform(.9, 1.3) * f, x + R.uniform(-.12, .12), y + h / 2, z + R.uniform(-.12, .12), 'slate', .09, ry=a, rx=R.uniform(-.025, .025), rz=R.uniform(-.025, .025)); w.box(1.5 * f, .13, .7 * f, x, y + h + .04, z, 'snow', .06, ry=a) if R.random() < .7 else None
            y += h * .98
        w.tube([(x, y - .1, z), (x + .05, y + 1.5, z), (x + .3, y + 2.3, z + .2)], [.08, .06, .03], 'brass', 8); w.at(x + .3, y + 2.2, z + .2, 0, dreh, 0); w.slab([(0, .24), (1.5, .1), (1.1, 0), (1.5, -.1), (0, -.24)], .04, ('red', 'teal', 'ochre')[int(z) % 3], .01); w.pop()
    [wehe(w, x, -.5, z0, z1, b, h) for x, z0, z1, b, h in ((-1.6, -2.8, 2.4, 2.8, .9), (5.6, -4.4, .6, 2.2, .7), (-5.2, .6, 5.0, 2.2, .7))]; return w


def kufenlager():
    """Lager fuer eine Nacht: hochgestellte Schlittenkufen sind die Rippen der Zelte, davor steht eine Feuerschale."""
    w = Work(1061); R = w.r
    for cx, cz, ry, lang, k in ((-4.4, -1.0, .35, 7.2, 1.0), (4.6, .6, -.5, 5.4, .84)):
        w.at(cx, 0, cz, 0, ry, 0, k); n = 6; q = [(3.0 * math.cos(a) * (1 - .1 * math.sin(a)), 3.7 * math.sin(a) ** .82) for a in (i / 18 * PI for i in range(19))]; secs = []
        for i in range(n * 4 + 1):
            t = i / (n * 4); z = -lang / 2 + t * lang; d = .1 * (1 - math.cos(i / 4 * 2 * PI)); e = 1 - .22 * max(0, -t + .12) / .12; secs.append([(x * e * (1 - d * .55), y * e * (1 - d * .5) - .1, z) for x, y in q])
        w.loft(secs, 'cloth', 0, 0, (True, False)); w.loft([[(x * .965, y * .965 - .1, z) for x, y, z in s_] for s_ in secs], 'cloth2', 0, 0, (False, False))
        for i in range(n + 1): z = -lang / 2 + i / n * lang; w.tube([(x * 1.03, y * 1.03 - .1, z) for x, y in q], .1, 'timber2', 9); [w.tube([(e_ * 3.08, .1, z), (e_ * 3.5, -.4, z)], .07, 'timber2', 7) for e_ in (-1, 1)]
        for a in (.6, 1.57, 2.54): w.tube([(3.12 * math.cos(a), 3.84 * math.sin(a) ** .82 - .08, z) for z in (-lang / 2 - .3, 0, lang / 2 + .5)], .07, 'timber', 8)
        w.box(1.0, .7, .8, .5, .35, -.9, 'warm', .1); w.box(4.4, .2, lang * .8, 0, .02, 0, 'ochre', .05); [w.box(.95, .5, 2.2, x, .3, -.7, m, .2) for x, m in ((-1.6, 'red'), (1.75, 'teal'))]
        wehe(w, -3.2, -.4, -lang / 2 - .6, lang / 2 - .4, 2.4, 1.5, -.3); wehe(w, 3.2, -.4, -lang / 2, lang / 2, 1.8, .9, .3); w.pop()
    w.at(.2, 0, 5.2); w.lathe([(0, .5), (.6, .52), (1.15, .82), (1.3, 1.1), (1.22, 1.12), (1.0, .9), (.5, .68), (0, .64)], 'iron', 34, bevel=.01); w.lathe([(0, .82), (.7, .86), (.98, .98), (.6, 1.12), (0, 1.26)], 'warm', 22, mod=lambda a, i: 1 + .12 * math.sin(a * 5 + i)); [w.tube([(1.0 * math.cos(a), .7, 1.0 * math.sin(a)), (1.35 * math.cos(a), -.5, 1.35 * math.sin(a))], .07, 'iron', 7) for a in (.4, 2.5, 4.6)]; w.pop()
    for a in (.2, 1.5, 2.7, 4.4): w.at(.2 + 3.0 * math.cos(a), 0, 5.2 + 2.6 * math.sin(a), 0, -a + PI / 2, 0); w.tube([(-1.1, .25, 0), (1.1, .25, 0)], .3, 'timber', 13); w.box(1.7, .1, .5, 0, .55, 0, 'snow', .05); w.pop()
    for x, z, h in ((-1.0, 1.6, 5.6), (8.4, 4.2, 4.8), (-8.6, 3.8, 5.2)): w.tube([(x, -.8, z), (x, h - 1, z), (x + .25, h - .25, z), (x + .95, h, z)], [.12, .11, .1, .06], 'timber2', 9); w.tube([(x + .95, h, z), (x + .95, h - .5, z)], .03, 'rubber', 6); w.at(x + .95, h - 1.0, z); w.lathe([(0, 0), (.26, .06), (.34, .28), (.26, .46), (0, .52)], 'warm', 18); w.lathe([(.36, .44), (.12, .66), (0, .7)], 'iron', 18); w.pop()
    w.rope((-1.0, 4.4, 1.6), (8.4, 3.8, 4.2), .8, .03, 'rubber', 14); w.rope((-1.0, 4.4, 1.6), (-8.6, 4.2, 3.8), .7, .03, 'rubber', 14)
    for i in range(7): t = (i + 1) / 8; w.at(-1.0 + 9.4 * t, 4.4 - .6 * t - 3.2 * t * (1 - t) - .02, 1.6 + 2.6 * t, 0, -.27, 0); w.slab([(-.35, 0), (.35, 0), (.3, -1.1), (-.3, -1.0)], .03, ('ochre', 'cloth2', 'red')[i % 3], .005); w.pop()
    for x, z, a in ((-9.2, .6, .4), (-8.9, 1.9, 1.2), (9.2, .8, .2), (3.4, 7.2, .8)): w.box(1.2, .95, 1.0, x, .3, z, R.choice(('timber', 'ochre', 'hull2')), .06, ry=a); w.box(1.2, .12, 1.0, x, .82, z, 'snow', .05, ry=a)
    return w


def schneezaun():
    """Schneezaun, 24 m: schraege Latten bremsen den Wind, dahinter legt sich der Schnee ab statt auf die Bahn. Einige sind gebrochen."""
    w = Work(1071); R = w.r
    for k in range(9): z = -12 + k * 3; w.beam((0, -1.1, z), (.5, 4.1, z + R.uniform(-.1, .1)), .24, .26, 'timber', .04); w.beam((-2.3, -.8, z), (.34, 2.6, z), .15, .18, 'timber2', .03); schiefer(w, -2.3, -.8, z, .9, .7, .9, 2)
    for i in range(9):
        y = .55 + i * .4
        for k in range(8):
            z = -10.5 + k * 3; q = R.random(); x = .12 + y * .098
            if q < .07: continue
            w.box(.07, .27, 3.0 + R.uniform(-.1, .25), x + .15, y + R.uniform(-.03, .03), z + R.uniform(-.05, .05), 'timber' if q < .7 else 'timber2', .015, rx=R.uniform(-.014, .014) if q > .13 else R.choice((-.13, .16)), rz=-.1)
            if R.random() < .3: w.box(.1, .07, R.uniform(.8, 2.4), x + .17, y + .17, z, 'snow', .03)
    [zapfen(w, .3 + R.uniform(-.05, .1), R.uniform(.9, 3.9), R.uniform(-11.6, 11.6), R.uniform(.12, .42), .035) for _ in range(34)]
    for z0, z1, b, h, x in ((-12.4, -2.0, 6.2, 2.0, 4.0), (-4.6, 7.0, 7.4, 2.5, 4.4), (4.0, 12.6, 5.8, 1.8, 3.8)): wehe(w, x, -.6, z0, z1, b, h, .35)
    wehe(w, -1.2, -.6, -11.8, 11.8, 2.6, .8, -.2); return w


# ---------------------------------------------------------------- dritte Reihe (Sitzung 62, Issue #48): womit die Leute an der Strasse arbeiten
def _pfosten(w, x, z, y0, y1, d=.44, mat='timber'): w.beam((x, y0, z), (x + w.r.uniform(-.05, .05), y1, z + w.r.uniform(-.05, .05)), d, d, mat, .06); w.box(d + .12, .3, d + .12, x, y1 - .2, z, 'brass', .04)


def _bohlen(w, x0, x1, z0, z1, y, mat='timber2', dick=.16, rx=0.0):
    """Bohlenlage quer zu z, jede Bohle etwas anders lang."""
    n = max(2, round((z1 - z0) / .6)); d = (z1 - z0) / n
    for k in range(n): a, b = w.r.uniform(-.22, .1), w.r.uniform(-.1, .22); z = z0 + (k + .5) * d; w.box(x1 - x0 + b - a, dick, d - .05, (x0 + x1 + a + b) / 2, y - math.tan(rx) * (z - (z0 + z1) / 2), z, mat if w.r.random() < .7 else 'timber', .03, rx=rx)


def eisstapel():
    """Eislager: gesaegte Bloecke aus dem See, in Stufen gesetzt, Tuch dazwischen, damit sie nicht zusammenfrieren. Das Bohlendach haelt die Sonne ab."""
    w = Work(1081); R = w.r; schiefer(w, 0, -1.3, 0, 12.4, 1.5, 8.6, 3)
    for lage in range(5):
        y = .26 + lage * 1.07; n = 7 - lage
        for i in range(n):
            for k in range(4):
                if lage > 1 and R.random() < .13: continue
                w.box(1.4 * R.uniform(.95, 1.03), .98, 1.68 * R.uniform(.95, 1.03), -4.9 + i * 1.5 + lage * .1 + R.uniform(-.05, .05), y + .49, -2.75 + k * 1.82 + R.uniform(-.07, .07), 'eis', .09, ry=R.uniform(-.05, .05))
        if lage < 4: w.box((n - 1) * 1.5 + .9, .05, 7.1, -4.9 + (n - 2) * .75 + .2, y + 1.02, 0, 'cloth2', .01); [w.at(-4.9 + q * 1.5, y + 1.0, 3.62, .06, 0, 0) and (w.slab([(-.5, 0), (.5, 0), (.44, -R.uniform(.35, .7)), (-.42, -R.uniform(.3, .6))], .03, 'cloth2', 0), w.pop()) for q in range(n - 1)]
    for x in (-6.1, 0, 6.1): _pfosten(w, x, -4.0, -.6, 6.2); _pfosten(w, x, 4.0, -.6, 7.5)
    for z, y in ((-4.0, 6.3), (4.0, 7.6)): w.beam((-6.9, y, z), (6.9, y, z), .4, .5, 'timber', .06)
    for x in (-6.4, -3.2, 0, 3.2, 6.4): w.beam((x, 6.46, -4.9), (x, 7.9, 5.1), .26, .34, 'timber2', .04)
    _bohlen(w, -7.2, 7.2, -5.1, 5.3, 7.42, rx=-.144); w.at(0, 7.72, 0, -.144, 0, 0); w.box(14.0, .42, 9.9, 0, 0, 0, 'snow', .2); w.pop()
    for x in (2.7, 4.1): w.beam((x, 3.6, 2.4), (x, -.5, 9.4), .2, .3, 'timber', .04)
    [w.box(1.8, .12, .2, 3.4, 3.5 - k * .58, 2.6 + k * .99, 'timber2', .02, rx=.53) for k in range(7)]; w.box(1.36, .96, 1.6, 3.4, 1.62, 6.9, 'eis', .08, rx=.53)
    w.rope((-3.4, 7.3, 4.1), (-3.4, 4.4, 4.3), 0, .05, 'rubber', 4); [w.tube([(-3.4, 4.4, 4.3), (-3.4 + s * .55, 3.9, 4.3), (-3.4 + s * .62, 3.2, 4.3), (-3.4 + s * .2, 2.75, 4.3)], [.07, .08, .07, .03], 'iron', 7) for s in (-1, 1)]
    [zapfen(w, R.uniform(-7, 7), 7.9, 5.3, R.uniform(.25, 1.1), .06) for _ in range(26)]; [wehe(w, x, -.5, z0, z1, b, h, s) for x, z0, z1, b, h, s in ((-7.0, -4.6, 4.6, 3.6, 1.7, -.3), (6.9, -5.0, 2.4, 3.0, 1.2, .3))]; return w


def seilwinde():
    """Seilwinde: zwei Boecke aus Rundholz, dazwischen die Trommel. Damit ziehen sie Schlitten herauf, die der Sturm von der Bahn gedrueckt hat."""
    w = Work(1091); R = w.r; schiefer(w, 0, -1.4, 0, 9.4, 1.6, 7.4, 3)
    for x in (-3.0, 3.0):
        for z in (-3.1, 3.1): w.tube([(x * 1.2, -.2, z), (x * 1.08, 3.4, z * .47), (x, 7.4, z * -.06)], [.34, .3, .24], 'timber', 12); w.at(x * 1.2, .1, z); w.lathe([(.36, 0), (.5, .04), (.5, .4), (.36, .44)], 'brass', 14); w.pop()
        w.beam((x * 1.14, 1.5, -2.6), (x * 1.14, 1.5, 2.6), .3, .36, 'timber2', .05); w.at(x, 6.7, 0); w.lathe([(.42, -.4), (.56, -.36), (.56, .3), (.42, .34)], 'brass', 16); w.pop()
    w.beam((-3.9, 7.2, 0), (3.9, 7.2, 0), .5, .56, 'timber', .07); w.box(7.6, .26, .9, 0, 7.6, 0, 'snow', .11)
    w.at(0, 3.9, 0, 0, 0, PI / 2); w.lathe([(0, -3.7), (.24, -3.7), (.24, -2.3), (1.75, -2.24), (1.8, -1.98), (.95, -1.92), (.95, 1.92), (1.8, 1.98), (1.75, 2.24), (.24, 2.3), (.24, 3.7), (0, 3.7)], 'timber2', 34, bevel=.03)
    [(w.at(0, y, 0), w.lathe([(1.76, -.05), (1.88, -.03), (1.88, .03), (1.76, .05)], 'iron', 34), w.pop()) for y in (-2.1, 2.1)]
    for k in range(18): y = -1.78 + k * .209; w.tube([(math.cos(a) * 1.07, y + a / (2 * PI) * .209, math.sin(a) * 1.07) for a in (q / 22 * 2 * PI for q in range(23))], .1, 'cloth2', 6, False)
    w.pop()
    for s in (-1, 1):  # Speichenrad, an dem vier Leute drehen
        w.at(s * 3.6, 3.9, 0, 0, 0, PI / 2); w.lathe([(1.62, -.09), (1.8, -.07), (1.8, .07), (1.62, .09)], 'timber', 30); w.pop()
        for k in range(8): a = k * PI / 4 + .2; w.tube([(s * 3.6, 3.9, 0), (s * 3.6, 3.9 + math.cos(a) * 2.35, math.sin(a) * 2.35)], [.1, .07], 'timber', 7)
    w.tube([(.8, 4.95, .1), (.9, 4.3, 3.6), (1.1, 1.2, 9.2), (1.2, -.35, 12.4)], .1, 'cloth2', 7); w.beam((1.2, -1.4, 12.9), (1.2, 1.4, 12.2), .4, .4, 'timber', .05); w.at(1.2, .3, 12.4); w.lathe([(.32, -.2), (.42, -.1), (.42, .1), (.32, .2)], 'brass', 14); w.pop()
    for x, z, k in ((-4.9, 2.9, 1.0), (-5.6, .9, .8), (5.4, -2.2, .9)): w.at(x, -.1, z, .06, R.uniform(0, 3), .05, k); [w.lathe([(r, y - .11), (r + .12, y), (r, y + .11), (r - .12, y)], 'cloth2', 26) for y, r in ((.12, .95), (.34, .9), (.56, .96), (.78, .84))]; w.pop()
    [zapfen(w, R.uniform(-3.6, 3.6), 6.95, R.uniform(-.2, .2), R.uniform(.2, .8), .05) for _ in range(11)]; [wehe(w, x, -.5, z0, z1, b, h, s) for x, z0, z1, b, h, s in ((-5.0, -4.6, 1.0, 3.2, 1.3, -.3), (4.9, -.8, 4.4, 2.6, .8, .3))]; return w


def klangtor():
    """Klangtor: sieben Kupferrohre haengen zwischen zwei Schieferpfeilern. Dreht der Wind, hoert man es durch die ganze Schlucht."""
    w = Work(1101); R = w.r
    for x in (-6.0, 6.0): schiefer(w, x, -1.4, 0, 2.7, 9.8, 2.9, 17); w.box(3.4, .46, 3.6, x, 8.6, 0, 'slate', .07); w.box(3.2, .3, 3.4, x, 8.95, 0, 'snow', .13); w.box(.9, 1.0, .4, x, 3.6, 1.42, 'warm', .04); w.box(1.5, .24, .9, x, 4.3, 1.6, 'slate', .05)
    for y, l, z in ((9.3, 17.4, -.85), (9.3, 17.4, .85), (11.9, 14.6, 0)): w.beam((-l / 2, y, z), (l / 2, y, z), .5, .62, 'timber', .07); [w.box(.3, .74, .62, s * (l / 2 - .2), y, z, 'brass', .05) for s in (-1, 1)]
    for x in (-5.4, -1.8, 1.8, 5.4): w.beam((x, 9.5, 0), (x * .94, 11.7, 0), .4, .4, 'timber2', .05)
    for s in (-1, 1): w.at(0, 12.5, s * 1.35, s * .5, 0, 0); _bohlen(w, -8.4, 8.4, -1.5, 1.5, 0, 'timber2', .14); w.box(16.4, .3, 2.7, 0, .2, 0, 'snow', .13); w.pop()
    for k in range(7):
        x = -3.9 + k * 1.3; l = 2.6 + 3.9 * math.sin((k + .7) / 7.4 * PI) ** 1.4; s = R.uniform(-.05, .05); w.rope((x, 9.05, 0), (x, 8.2, 0), 0, .045, 'rubber', 3)
        w.at(x, 8.2, 0, R.uniform(-.03, .03), R.uniform(0, 3), s); w.lathe([(.0, 0), (.12, 0), (.36, -.16), (.38, -.3), (.34, -.34), (.34, -l + .3), (.4, -l + .1), (.42, -l), (.3, -l)], 'brass', 22, bevel=.01); w.at(0, -l * .5, 0); w.lathe([(.35, -.1), (.4, -.08), (.4, .08), (.35, .1)], 'iron', 22); w.pop(); w.pop()
    w.rope((-6.4, 5.4, 0), (6.4, 5.4, 0), .5, .05, 'rubber', 10)
    for k in range(6): x = -3.25 + k * 1.3; w.rope((x, 9.1, .1), (x, 5.2, .1), 0, .03, 'rubber', 3); w.at(x, 5.0, .1, PI / 2 + R.uniform(-.1, .1), 0, 0); w.lathe([(0, -.13), (.36, -.09), (.4, 0), (.36, .09), (0, .13)], 'stone', 16); w.pop(); L = R.uniform(1.0, 1.5); w.at(x, 4.6, .1, 0, R.uniform(-.4, .4), 0); w.slab([(-.3, 0), (.3, 0), (.24, -L), (0, -L * .8), (-.24, -L)], .03, ('teal', 'red', 'ochre')[k % 3], 0); w.pop()
    w.box(9.0, .34, 3.4, 0, -.12, .6, 'slate', .07); [zapfen(w, R.uniform(-8.2, 8.2), 11.75, R.choice((-2.6, 2.6)), R.uniform(.2, .9), .05) for _ in range(22)]; [wehe(w, x, -.5, z0, z1, 3.0, h, s) for x, z0, z1, h, s in ((-7.9, -3.0, 2.8, 1.8, -.3), (7.9, -2.4, 3.0, 1.2, .3))]; return w


def eissegler():
    """Eissegler: ein schmaler Rumpf auf drei Kufen, das Segel gerefft. Er wartet auf Wind."""
    w = Work(1111); R = w.r; secs = []
    for i in range(23):
        t = i / 22; z = -5.6 + 11.6 * t; b = 1.15 * math.sin(PI * min(1, .1 + t * .93)) ** .62 * (1 - .35 * t); h = .95 * (1 - .3 * t); y = 1.25 + .5 * max(0, t - .7) ** 1.4 * 3; secs.append([(b * math.cos(a), y + (h * .55 if math.sin(a) > 0 else h) * math.sin(a), z) for a in (q / 20 * 2 * PI for q in range(20))])
    w.loft(secs, 'timber', 0, 0); [w.loft([[(x * 1.03, y * 1.0 + (y - 1.3) * .03, z + d) for x, y, z in secs[i]] for d in (-.09, .09)], 'brass', 0, .01) for i in (4, 9, 14, 18)]
    w.box(1.3, .5, 2.3, 0, 1.75, -1.9, 'timber2', .1); w.box(1.0, .22, 1.9, 0, 1.98, -1.9, 'cloth', .08); w.box(1.1, .7, .2, 0, 2.2, -3.0, 'timber', .06, rx=-.25)
    w.beam((-5.2, 1.35, .7), (5.2, 1.35, .7), .34, .26, 'timber2', .05); w.beam((-3.4, 1.5, -.7), (3.4, 1.5, -.7), .22, .2, 'timber2', .04)
    for x, z in ((-5.0, .7), (5.0, .7), (0, 5.0)):
        w.beam((x, 1.35, z), (x, .3, z), .3, .5, 'timber', .05); w.tube([(x, .62, z + 2.0), (x, .24, z + 1.6), (x, .06, z + .9), (x, .05, z - 1.3), (x, .16, z - 1.7)], [.05, .08, .1, .1, .05], 'steel', 8); w.box(.2, .3, 2.6, x, .3, z, 'timber2', .04)
    w.tube([(0, 1.5, .5), (0, 7.2, .3), (.05, 13.4, -.2)], [.2, .17, .08], 'timber', 12); w.tube([(0, 2.75, .35), (0, 2.6, -5.9)], [.12, .09], 'timber', 9)
    q = [(0, 2.95 - k * .012, .1 - k * .43) for k in range(15)]; w.tube(q, [.16 + .2 * math.sin(PI * k / 14) + R.uniform(-.03, .03) for k in range(15)], 'cloth', 14); [(w.at(0, 2.92 - k * .012, -.2 - k * .43, PI / 2, 0, 0), w.lathe([(.36, -.04), (.41, 0), (.36, .04)], 'rubber', 14), w.pop()) for k in range(1, 13, 2)]
    w.tube([(.02, 13.0, -.15), (.18, 8.0, .2), (.22, 3.4, .35)], [.14, .24, .3], 'cloth', 12); [w.rope((0, y, 0), p, .12, .03, 'steel', 8) for y, p in ((12.6, (-5.0, 1.6, .7)), (12.6, (5.0, 1.6, .7)), (12.6, (0, 1.95, 5.9)), (12.2, (0, 2.5, -5.9)))]
    w.at(.05, 13.3, -.2, 0, .5, 0); w.slab([(0, .28), (1.9, .12), (1.45, 0), (1.9, -.14), (0, -.26)], .04, 'red', .01); w.pop(); w.beam((-5.6, -.9, -2.0), (-5.6, 1.3, -2.0), .26, .26, 'timber2', .04); w.rope((-5.0, 1.2, .4), (-5.6, 1.0, -2.0), .3, .04, 'rubber', 6)
    w.box(.9, .16, 2.4, 0, 1.92, 2.6, 'snow', .07); [wehe(w, x, -.35, z0, z1, b, h, s) for x, z0, z1, b, h, s in ((-5.0, -1.6, 2.6, 1.8, .55, -.2), (5.1, -1.8, 2.2, 1.8, .5, .2), (.4, -5.8, 3.4, 3.4, .8, .2))]; return w


def schmelzturm():
    """Schmelzturm: oben schaufeln sie Schnee in den Kupferkessel, unten brennt das Feuer. Das warme Rohr laeuft zur Strasse und haelt sie offen."""
    w = Work(1121); R = w.r; schiefer(w, 0, -1.4, 0, 8.2, 1.6, 8.2, 3)
    for x in (-1, 1):
        for z in (-1, 1): w.beam((x * 3.5, 0, z * 3.5), (x * 2.7, 8.2, z * 2.7), .5, .5, 'timber', .07); w.box(.74, .5, .74, x * 3.46, .4, z * 3.46, 'brass', .05)
    for a, b in (((-3.4, 1.0, 3.4), (2.85, 7.0, 2.85)), ((3.4, 1.0, 3.4), (-2.85, 7.0, 2.85)), ((-3.4, 1.0, -3.4), (2.85, 7.0, -2.85)), ((3.4, 1.0, -3.4), (-2.85, 7.0, -2.85)), ((-3.4, 1.0, -3.4), (-2.85, 7.0, 2.85)), ((3.4, 1.0, -3.4), (2.85, 7.0, 2.85))): w.beam(a, b, .22, .26, 'timber2', .04)
    [w.beam((-4.0, 8.2, z), (4.0, 8.2, z), .4, .46, 'timber', .06) for z in (-2.7, 0, 2.7)]; _bohlen(w, -4.3, 4.3, -4.0, 4.0, 8.52, 'timber', .15)
    for x, z in ((-4.1, -3.8), (-4.1, 3.8), (4.1, -3.8), (4.1, 3.8), (0, -3.9), (-4.1, 0), (4.1, 0)): w.beam((x, 8.4, z), (x, 9.8, z), .16, .16, 'timber2', .03)
    for y in (9.2, 9.75): w.tube([(4.1, y, 3.8), (4.1, y, -3.8), (-4.1, y, -3.8), (-4.1, y, 3.8)], .07, 'timber2', 7)
    w.at(0, 8.6, 0); w.lathe([(0, .1), (1.3, .12), (2.2, .62), (2.62, 1.6), (2.72, 2.7), (2.92, 2.76), (2.92, 2.96), (2.7, 3.0), (2.5, 2.7), (2.4, 2.2)], 'brass', 44, bevel=.02); [(w.at(0, y, 0), w.lathe([(r, -.06), (r + .1, -.05), (r + .1, .05), (r, .06)], 'iron', 44), w.pop()) for y, r in ((1.15, 2.44), (2.1, 2.68))]; w.lathe([(2.5, 2.3), (1.9, 2.75), (1.1, 3.25), (.4, 3.5), (0, 3.52)], 'snow', 30, mod=lambda a, i: 1 + .06 * math.sin(a * 3 + i)); w.pop()
    w.box(3.0, 2.6, 2.8, 0, 1.4, 0, 'iron', .14); [w.box(3.12, .16, 2.92, 0, y, 0, 'brass', .03) for y in (.6, 2.3)]; w.box(1.3, 1.1, .3, 0, 1.2, 1.42, 'warm', .06); [w.box(.09, 1.1, .1, x, 1.2, 1.6, 'iron', .02) for x in (-.45, -.15, .15, .45)]
    w.tube([(.5, 2.6, -.4), (.5, 6.2, -.4), (.6, 7.6, -1.6), (2.0, 8.6, -3.2), (2.4, 9.6, -3.5), (2.4, 14.2, -3.5)], [.5, .48, .46, .42, .4, .38], 'iron', 16); w.at(2.4, 14.2, -3.5); w.lathe([(.4, 0), (.52, .03), (.52, .2), (.4, .24)], 'brass', 16); w.lathe([(0, .95), (.8, .6), (.84, .5), (0, .7)], 'iron', 18); w.pop()
    w.tube([(-1.6, 9.0, 1.4), (-1.9, 8.2, 2.4), (-2.0, 4.0, 3.6), (-2.0, .7, 4.3), (-2.0, .35, 6.0), (-2.2, .15, 11.5)], .26, 'brass', 14); [(w.at(-2.0 - max(0, z - 6) * .036, .3 - max(0, z - 6) * .03, z, PI / 2, 0, 0), w.lathe([(.27, -.12), (.38, -.1), (.38, .1), (.27, .12)], 'iron', 14), w.pop()) for z in (5.2, 7.2, 9.2, 11.2)]
    for s in (-.4, .4): w.beam((3.4 + s, -.2, 6.0), (2.0 + s, 8.7, 3.9), .14, .18, 'timber2', .03)
    [w.box(.86, .09, .14, 3.4 - k * .094, .4 + k * .56, 5.86 - k * .132, 'timber', .02) for k in range(15)]; w.tube([(4.9, -.1, 3.2), (4.2, 2.4, 2.9)], .06, 'timber', 7); w.box(.7, .06, .9, 4.95, .1, 3.3, 'steel', .02, rx=.2, rz=.3)
    [zapfen(w, R.uniform(-4.2, 4.2), 8.4, R.choice((-4.0, 4.0)), R.uniform(.3, 1.5), .07) for _ in range(30)]; [wehe(w, x, -.5, z0, z1, b, h, s) for x, z0, z1, b, h, s in ((-5.2, -4.6, 3.0, 3.6, 1.7, -.3), (5.0, -4.4, 1.4, 3.0, 1.1, .3))]; return w


def plattenkran():
    """Plattenkran: ein Mast mit Ausleger setzt Schieferplatten auf die Schlitten. Eine haengt noch am Haken, der Rest liegt auf Lagern bereit."""
    w = Work(1131); R = w.r; schiefer(w, -3.4, -1.4, 0, 4.4, 2.6, 4.4, 5)
    w.tube([(-3.4, 1.0, 0), (-3.4, 6.0, 0), (-3.4, 12.2, 0)], [.42, .38, .26], 'timber', 14); [(w.at(-3.4, y, 0), w.lathe([(.4, -.16), (.56, -.12), (.56, .12), (.4, .16)], 'brass', 18), w.pop()) for y in (1.4, 3.2, 8.4, 11.7)]
    w.beam((-3.0, 3.2, 0), (5.4, 10.4, 0), .42, .52, 'timber', .06); w.beam((-3.4, 3.2, 0), (-8.0, 5.0, 0), .38, .46, 'timber', .06); w.box(2.4, 1.9, 2.6, -7.9, 4.0, 0, 'timber2', .08); [w.box(R.uniform(.7, 1.1), .7, R.uniform(.7, 1.1), -7.9 + R.uniform(-.7, .7), 5.1 + R.uniform(-.1, .2), R.uniform(-.8, .8), 'stone', .12, ry=R.uniform(0, 3)) for _ in range(6)]
    for a, b in (((-3.4, 11.8, 0), (5.2, 10.4, 0)), ((-3.4, 11.8, 0), (-7.8, 5.1, 0)), ((-3.4, 11.4, 0), (-6.4, -.6, -6.2)), ((-3.4, 11.4, 0), (-6.4, -.6, 6.2))): w.rope(a, b, .18, .055, 'steel', 8)
    w.at(5.3, 10.1, 0, 0, 0, 0); w.at(0, 0, 0, PI / 2, 0, 0); w.lathe([(0, -.16), (.5, -.16), (.5, -.1), (.36, -.05), (.36, .05), (.5, .1), (.5, .16), (0, .16)], 'iron', 22); w.pop(); w.pop()
    w.rope((5.3, 9.7, 0), (5.3, 6.4, 0), 0, .06, 'steel', 4); w.tube([(5.3, 6.4, 0), (5.3, 6.0, 0), (5.55, 5.8, 0), (5.45, 5.55, 0), (5.15, 5.65, 0)], .08, 'iron', 7); w.at(5.3, 3.9, 0, .04, .5, -.05); w.box(3.4, .3, 2.2, 0, 0, 0, 'slate', .06); [w.rope((x, .1, z), (0, 1.75, 0), 0, .04, 'rubber', 4) for x in (-1.4, 1.4) for z in (-.9, .9)]; w.box(3.0, .1, 1.9, 0, .2, 0, 'snow', .05); w.pop()
    for x, z, n, a in ((1.4, 2.8, 9, .1), (4.9, 3.4, 6, -.25), (1.9, -3.2, 12, .3), (6.0, -2.4, 4, .05)):
        w.at(x, -.35, z, 0, a, 0); [w.box(.3, .3, 2.5, s * 1.1, .1, 0, 'timber2', .04) for s in (-1, 1)]; y = .28
        for k in range(n): h = R.uniform(.2, .32); w.box(R.uniform(2.9, 3.4), h * .93, R.uniform(1.9, 2.3), R.uniform(-.1, .1), y + h / 2, R.uniform(-.1, .1), 'slate' if R.random() < .8 else 'stone', .04, ry=R.uniform(-.05, .05)); y += h
        w.box(2.9, .24, 1.9, 0, y + .1, 0, 'snow', .1); w.pop()
    [zapfen(w, -3.0 + t * 8.2, 2.95 + t * 7.0, 0, R.uniform(.2, .7), .05) for t in (R.uniform(.05, .95) for _ in range(12))]; [wehe(w, x, -.5, z0, z1, b, h, s) for x, z0, z1, b, h, s in ((-5.8, -3.6, 3.2, 3.0, 1.2, -.3), (3.4, -5.4, 5.4, 3.0, .5, 0), (7.8, -3.4, 2.6, 2.2, .7, .3))]; return w


def holzmiete():
    """Holzmiete: runde Stapel aus Scheiten, unten Schiefer, oben eine Haube aus Bohlen und Schnee. Der Vorrat eines Winters."""
    w = Work(1141); R = w.r
    for cx, cz, r, n in ((0, 0, 2.9, 13), (6.1, -1.0, 2.2, 9), (-5.4, 1.5, 1.9, 6)):
        w.at(cx, 0, cz); w.lathe([(0, -1.4), (r + .5, -1.4), (r + .5, -.1), (r + .3, .06), (0, .06)], 'slate', 26, bevel=.05, mod=lambda a, i: 1 + .04 * math.sin(a * 5)); y = .06
        for k in range(n):
            q = r * (1 - .03 * max(0, k - n * .55) ** 1.35); m = max(12, int(q * 2 * PI / .37)); o = R.random()
            for i in range(m): a = (i + o) / m * 2 * PI; d = R.uniform(-.09, .1); w.box(.34 * R.uniform(.82, 1.04), .3 * R.uniform(.84, 1.06), 1.15, (q - .5 + d) * math.cos(a), y + .16, (q - .5 + d) * math.sin(a), 'timber' if R.random() < .62 else 'timber2', .045, ry=PI / 2 - a + R.uniform(-.05, .05), rz=R.uniform(-.2, .2))
            y += .315
        for i in range(15): a = i / 15 * 2 * PI; w.at(0, y - .1, 0, 0, -a, 0); w.beam((0, 1.25, 0), (q + .55, -.12, 0), .1, .62, 'timber2', .02); w.pop()
        w.lathe([(q + .42, y - .02), (q * .8, y + .42), (q * .42, y + 1.0), (.3, y + 1.42), (0, y + 1.46)], 'snow', 26, mod=lambda a, i, p=R.uniform(0, 6): 1 + .05 * math.sin(a * 3 + p)); [zapfen(w, (q + .5) * math.cos(a), y - .06, (q + .5) * math.sin(a), R.uniform(.15, .6), .045) for a in (R.uniform(0, 6.28) for _ in range(10))]; w.pop()
    w.at(2.7, 0, 3.4, 0, .5, 0); w.lathe([(0, -.4), (.72, -.4), (.76, 0), (.72, .72), (0, .74)], 'timber', 20, bevel=.03); w.tube([(-.1, .7, 0), (.9, 1.75, .2)], .06, 'timber2', 7); w.box(.16, .5, .42, -.06, .86, 0, 'steel', .03, rz=.5); w.pop(); [w.box(.3, .28, 1.1, R.uniform(1.0, 4.6), .0, R.uniform(3.0, 5.0), 'timber', .04, ry=R.uniform(0, 3), rx=R.uniform(-.2, .2)) for _ in range(12)]
    [wehe(w, x, -.5, z0, z1, b, h, s) for x, z0, z1, b, h, s in ((-2.9, -4.0, 1.0, 3.0, 1.5, -.3), (3.4, -4.0, .6, 2.8, 1.0, .2), (8.4, -3.0, 1.6, 2.2, .9, .3))]; return w


def leitfeuer():
    """Leitfeuer: ein Korb voll Glut auf drei Beinen, dahinter ein Spiegelblech. Bei Schneeboeen sieht man es weiter als jede Lampe."""
    w = Work(1151); R = w.r; w.lathe([(0, -1.4), (3.6, -1.4), (3.6, -.2), (3.3, .06), (0, .06)], 'slate', 22, bevel=.06, mod=lambda a, i: 1 + .05 * math.sin(a * 4 + 1))
    for k in range(3): a = k / 3 * 2 * PI + .52; w.tube([(3.0 * math.cos(a), -.1, 3.0 * math.sin(a)), (1.75 * math.cos(a), 5.2, 1.75 * math.sin(a)), (1.2 * math.cos(a), 9.4, 1.2 * math.sin(a))], [.26, .22, .16], 'timber', 11); w.at(3.0 * math.cos(a), .1, 3.0 * math.sin(a)); w.lathe([(.28, 0), (.42, .04), (.42, .5), (.28, .54)], 'brass', 14); w.pop()
    [(w.at(0, y, 0), w.lathe([(r, -.08), (r + .14, -.06), (r + .14, .06), (r, .08)], 'iron', 30), w.pop()) for y, r in ((3.2, 2.2), (6.4, 1.62), (9.2, 1.2))]
    for k in range(16): a = k / 16 * 2 * PI; w.tube([(.5 * math.cos(a), 9.1, .5 * math.sin(a)), (1.1 * math.cos(a), 9.5, 1.1 * math.sin(a)), (1.45 * math.cos(a), 10.5, 1.45 * math.sin(a)), (1.62 * math.cos(a), 11.2, 1.62 * math.sin(a))], .06, 'iron', 6)
    [(w.at(0, y, 0), w.lathe([(r, -.05), (r + .1, 0), (r, .05)], 'iron', 30), w.pop()) for y, r in ((9.9, 1.22), (10.6, 1.44), (11.2, 1.58))]; w.lathe([(0, 9.2), (.9, 9.3), (1.25, 10.0), (1.4, 10.7), (.9, 11.15), (.3, 11.5), (0, 11.55)], 'warm', 20, mod=lambda a, i: 1 + .1 * math.sin(a * 5 + i * 2)); [w.box(.26, .24, 1.7, R.uniform(-.7, .7), 11.0 + R.uniform(-.1, .4), R.uniform(-.7, .7), 'timber2', .04, ry=R.uniform(0, 3), rx=R.uniform(-.5, .5)) for _ in range(9)]
    w.at(0, 11.4, -1.9, 1.25, 0, 0); w.lathe([(0, -.3), (1.2, -.18), (2.2, .16), (2.7, .5), (2.78, .46), (2.24, .06), (1.2, -.3), (0, -.42)], 'steel', 40); w.pop(); w.beam((0, 9.3, -1.15), (0, 11.6, -2.3), .16, .22, 'iron', .03)
    w.beam((-1.3, -.2, 3.2), (-.5, 9.0, 1.5), .12, .16, 'timber2', .03); w.beam((-.6, -.2, 3.4), (.1, 9.0, 1.6), .12, .16, 'timber2', .03); [w.box(.8, .08, .12, -.95 + k * .055, .4 + k * .6, 3.2 - k * .125, 'timber', .02) for k in range(15)]
    for r_ in range(3):
        for k in range(6 - r_): w.at(3.9, .0 + r_ * .38, -1.2 + k * .46 + r_ * .23, 0, 0, PI / 2); w.lathe([(0, -.8), (.2, -.79), (.21, 0), (.2, .79), (0, .8)], 'timber', 10); w.pop()
    wehe(w, 3.9, 1.05, -1.5, 1.6, 1.9, .34); [wehe(w, x, -.5, z0, z1, b, h, s) for x, z0, z1, b, h, s in ((-3.4, -3.0, 2.0, 2.8, 1.2, -.3), (1.0, -5.0, -1.6, 3.2, .9, .2))]; return w


KIT = {'bruecke_frost': bruecke_frost, 'pfeiler_frost': pfeiler_frost, 'weiser_frost': weiser_frost, 'mast_frost': mast_frost, 'rand_frost_a': lambda: rand_frost(False, 845), 'rand_frost_b': lambda: rand_frost(True, 846),
       'bruecke_howler': bruecke_howler, 'pfeiler_howler': pfeiler_howler, 'weiser_howler': weiser_howler, 'mast_howler': mast_howler, 'rand_howler_a': lambda: rand_howler(False, 885), 'rand_howler_b': lambda: rand_howler(True, 886),
       'tor_frost': tor_frost, 'tor_howler': tor_howler, 'joch_frost': joch_frost, 'joch_howler': joch_howler, 'kurve_frost': kurve_frost, 'kurve_howler': kurve_howler, 'portal_frost': portal_frost, 'portal_howler': portal_howler,
       'tempel': tempel, 'schrein': schrein, 'warte': warte, 'leinen': leinen, 'kernbohrer': kernbohrer, 'schlitten': schlitten, 'kreisel': kreisel, 'kreisellauf': kreisellauf,
       'spiegelkessel': spiegelkessel, 'eisernte': eisernte, 'vorratshaus': vorratshaus, 'windofen': windofen, 'balancesteine': balancesteine, 'kufenlager': kufenlager, 'schneezaun': schneezaun,
       'eisstapel': eisstapel, 'seilwinde': seilwinde, 'klangtor': klangtor, 'eissegler': eissegler, 'schmelzturm': schmelzturm, 'plattenkran': plattenkran, 'holzmiete': holzmiete, 'leitfeuer': leitfeuer}
