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


KIT = {'bruecke_frost': bruecke_frost, 'pfeiler_frost': pfeiler_frost, 'weiser_frost': weiser_frost, 'mast_frost': mast_frost, 'rand_frost_a': lambda: rand_frost(False, 845), 'rand_frost_b': lambda: rand_frost(True, 846),
       'bruecke_howler': bruecke_howler, 'pfeiler_howler': pfeiler_howler, 'weiser_howler': weiser_howler, 'mast_howler': mast_howler, 'rand_howler_a': lambda: rand_howler(False, 885), 'rand_howler_b': lambda: rand_howler(True, 886)}
