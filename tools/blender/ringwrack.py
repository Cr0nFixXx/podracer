# Der gefallene Ring am Hufeisenriff (Schritt 2PK, Issue #71, 02.01.2027). Alles eigene Entwuerfe, geladen von aquilaris.py.
#
# Ein bewohnter Ring ist aus der Umlaufbahn gestuerzt und im flachen Meer zerbrochen. Das Hufeisen, dem die Strecke folgt, ist sein Rest: Rumpfstuecke stehen hochkant im Riff,
# ein Joch spannt sich noch ueber die Bahn, Kuehlwaende, Leitungen und der Kern liegen verstreut. Die Haut ist vom Eintritt verbrannt, innen sieht man Decks und Spanten.
# In wenigen Zellen brennt noch Notlicht, den Fuss hat sich das Riff geholt. Werkzeuge aus druckwerk.py.
import math, random
from mathutils import noise
import tatooine as T
from tatooine import Euler, Matrix, PI, V, Work
from ando import bogen, gewoelbe, put
from druckwerk import C, S, hin, lerp, kessel, kleinkram, kolben, kranz, kurve, nut, platten, quer, rohr, taster, umriss

HAUT, BRAND = ('ringhaut', 'ringhaut', 'ringhaut2', 'ringhaut2', 'kachel'), ('kachel', 'kachel', 'brand', 'ringhaut2')
BRUCH = ('tiefstahl', 'ringhaut2', 'bronze', 'kachel', 'korrosion')


def riff(w, x, z, r, h, seed=0, tief=-10, mat='riff', n=46):
    """Riffkalk, der am Wrack hochgewachsen ist: Baenke, die verschieden weit vorstehen, Kluefte, Poren."""
    p = seed * 1.7; zahl = max(10, int((h + 2) / .36)); Q = random.Random(int(seed * 97 + r * 31)); prof = [(r * 1.12, tief), (r * 1.07, -2.4)]; vor, y1 = 0., -9.
    for i in range(zahl):
        t = i / zahl; y = -1.6 + (h + 1.6) * t
        if y > y1: vor, y1 = Q.uniform(-.09, .08), y + Q.uniform(.5, 1.3)
        prof.append((r * (.14 + .9 * (1 - t ** 2.3) ** .6) * (1 + vor), y))
    prof.append((0, h)); kl = [(Q.uniform(0, 6.28), Q.uniform(.07, .14), Q.uniform(.08, .2)) for _ in range(5)]
    def form(a, i): y = prof[i][1]; q = 1 + .12 * S(a * 2 + p + y * .2) + .06 * S(a * 5 - p) + .2 * noise.noise(V((C(a) * 1.5 + p, y * .3, S(a) * 1.5))) + .09 * noise.noise(V((C(a) * r * .8 + p, y * .8, S(a) * r * .8))); return q - sum(d * math.exp(-(math.atan2(S(a - b), C(a - b)) / e) ** 2) for b, e, d in kl)
    w.at(x, 0, z); w.lathe(prof, mat, max(n, int(r * 9)), mod=form); w.pop()


def kabel(w, p, n, lang, streu=.8, y0=None):
    """Gerissene Leitungen, die aus einem Bruch haengen."""
    R = w.r; p = V(p)
    for _ in range(n): a = R.uniform(0, 6.28); l = lang * R.uniform(.35, 1); q = [p + V((R.uniform(-streu, streu), 0, R.uniform(-streu, streu)))]; q += [q[0] + V((C(a) * .5 * t, -l * t, S(a) * .5 * t + .3 * S(t * 5 + a))) for t in (.3, .65, 1)]; w.tube(kurve(q, 3), R.uniform(.05, .13), ('rubber', 'bronze', 'rubber')[_ % 3], 5)


def riss(w, pts, lang, mat='tiefstahl', dick=.2):
    """Aufgebogene Rippen an einer Bruchkante: pts = [(Punkt, Richtung)]."""
    for p, d in pts: R = w.r; l = lang * R.uniform(.3, 1); p, d = V(p), V(d).normalized(); q = V((R.uniform(-1, 1), R.uniform(-.6, .6), R.uniform(-1, 1))) * .32; w.tube([p - d * .6, p + d * l * .5 + q * l * .25, p + d * l + q * l], [dick, dick * .9, dick * .5], mat, 6)


def decks(w, x0, x1, z, ys, tiefe, licht=.25, lang=None):
    """Aufgeschnittene Stockwerke: Boden, Zwischenwaende, manches Licht. Offene Seite nach +x."""
    R = w.r
    for k, y in enumerate(ys):
        xe = x1(y) + R.uniform(-1.1, .7); xa = x0(y); b = z(y); w.box(xe - xa, .34, b * 2, (xa + xe) / 2, y, 0, 'ringhaut2' if k % 3 else 'kachel', .05); h = (ys[k + 1] - y) if k + 1 < len(ys) else 0
        for c in (range(-2, 3) if h > 2 else ()):
            if R.random() < .72: q = xa + (xe - xa) * R.uniform(.45, .95); w.box(q - xa, h - .5, .16, (xa + q) / 2, y + h / 2, c / 2.5 * b + R.uniform(-.3, .3), R.choice(BRUCH[:4]), .03)
            if R.random() < licht: w.box(.14, .2, b * .24, xa + .9, y + h * .72, (c + .5) / 2.5 * b * .92, 'notlicht' if R.random() < .7 else 'tiefenlicht', .02)
            if R.random() < .6: w.box(R.uniform(.5, 1.5), R.uniform(.5, 1.3), R.uniform(.5, 1.4), lerp(xa + .8, xe - .6, R.random()), y + .7, (c + R.uniform(.2, .7)) / 2.5 * b * .9, R.choice(BRUCH), .06)


def ringsaeule():
    """Ringsaeule, 50 m: ein Stueck des Rings, hochkant im Riff. Hinten die verbrannte Haut, zur Bahn hin aufgerissen: dreizehn Decks uebereinander, in manchen brennt noch Notlicht."""
    w = Work(7201); R = w.r; H = 47; ax = lambda y: -3.4 + 5.2 * max(0, y / H) ** 1.9; zb = lambda y: 5.6 - 1.1 * max(0, y / H); X0 = lambda y: ax(y) - 3.6; X1 = lambda y: ax(y) + 3.0 - 1.4 * max(0, y / H)
    zug = lambda y: [(X1(y), -zb(y)), (X0(y) + 2.2, -zb(y) - .5), (X0(y) - .2, -zb(y) * .62), (X0(y) - .9, 0), (X0(y) - .2, zb(y) * .62), (X0(y) + 2.2, zb(y) + .5), (X1(y), zb(y))]
    w.loft([[V((a, y, b)) for a, b in zug(y)] + [V((a, y, b)) for a, b in ((X1(y) - .2, zb(y) - .5), (X0(y) + 2.3, zb(y) - .1), (X0(y) + .4, 0), (X0(y) + 2.3, -zb(y) + .1), (X1(y) - .2, -zb(y) + .5))] for y in (-12 + 58 * i / 22 for i in range(23))], 'tiefstahl', 0, 0)
    platten(w, lambda u, v: (lambda y, e: (e[0], y, e[1]))(lerp(-5, H - 1, v), umriss(zug(lerp(-5, H - 1, v)), False)(u)), 12, 21, HAUT, .22, .08, .07, .3); platten(w, lambda u, v: (lambda y, e: (e[0], y, e[1]))(lerp(4, H - 6, v), umriss(zug(lerp(4, H - 6, v)), False)(lerp(.3, .7, u))), 5, 9, BRAND, .2, .12, .45, .2, 1, 1, .04, 0)
    decks(w, lambda y: X0(y) + .8, X1, lambda y: zb(y) - .4, [1.5 + 3.45 * i for i in range(13)], 6)
    for sd in (-1, 1): w.tube([(X1(y) - .1, y, sd * (zb(y) - .1)) for y in (-10 + 58 * i / 24 for i in range(25))], .42, 'bronze', 8); rohr(w, [(X1(y) - .9, y, sd * (zb(y) - 1.1)) for y in (-4, 8, 20, 32, 43)], .3, 'tiefstahl', 3.4, 8, 4)
    riss(w, [((a, H - 1, b), (.25, 1, .1 * b)) for a, b in zug(H - 1)] + [((lerp(X0(H), X1(H), q), H - 1.5, s * zb(H) * .5), (.3, 1, s * .2)) for q in (.3, .6, .9) for s in (-1, 1)], 7); kabel(w, (X1(H) - .6, H - 1.5, 2), 7, 9); kabel(w, (X1(28) + .2, 28, -3), 5, 7); kabel(w, (X1(15) + .1, 15, 3), 4, 5)
    taster(w, X0(H) + 1, H - 1, -1, 6); riff(w, -2, -3.6, 7.4, 4.6, 1); riff(w, .6, 4.6, 6.4, 3.2, 2); riff(w, 4.2, -.6, 4.2, 1.8, 3); riff(w, -7.4, 2.6, 4.6, 6.4, 4); return w


def ringjoch():
    """Ringjoch quer ueber der Bahn: der letzte Spant, der noch steht. Links traegt er seine Haut, rechts ist er bis auf Laengstraeger und Rippen abgebrannt. Halbe Weite 41, darunter 25 m frei."""
    w = Work(7203); R = w.r; pts = bogen((-45, -16, 0), (-49, 26, 0), (-22, 37, 0), (2, 35.5, 0), 40)[:-1] + bogen((2, 35.5, 0), (24, 34, 0), (48, 25, 0), (45, -16, 0), 40); N = len(pts) - 1; pr = ((-.95, -.55), (-.35, -1.05), (.6, -.9), (1.0, 0), (.6, .9), (-.35, 1.05), (-.95, .55))
    dn = []
    for i, p in enumerate(pts): d = (pts[min(N, i + 1)] - pts[max(0, i - 1)]).normalized(); dn.append((p, d, V((-d.y, d.x, 0)), 3.5 + 2.4 * (abs(i / N - .5) * 2) ** 2))
    Q = lambda i, q=1.0: [(p + n * a * r * q + V((0, 0, b * r * q * 1.05))) for p, d, n, r in (dn[i],) for a, b in pr]; ganz = int(N * .62)
    w.loft([Q(i, .93) for i in range(ganz + 1)], 'tiefstahl', 0, 0); platten(w, lambda u, v: (lambda f: V(umriss([tuple(p) for p in Q(int(f))])(u)).lerp(V(umriss([tuple(p) for p in Q(min(N, int(f) + 1))])(u)), f - int(f)))(v * (ganz - .001)), 14, int(ganz * .62), HAUT, .24, .09, .08, .25)
    for i in range(4, N + 1, 3):
        a, b = Q(i, 1.05 if i < ganz else .96), Q(i, .78); w.loft([[q + dn[i][1] * s for q in a] for s in (-.3, .3)], 'ringhaut2' if i < ganz else 'korrosion', 0, .05) if i < ganz else [w.beam(a[k], a[(k + 1) % 7], .5, .46, 'korrosion' if k % 2 else 'tiefstahl', .05) for k in range(7)]
    for k in range(7): w.tube([Q(i, .94)[k] for i in range(ganz - 2, N + 1)], .3, 'tiefstahl', 7)
    for k, o in enumerate(((.2, .3), (-.2, -.25), (.1, -.5))): w.tube([dn[i][0] + dn[i][2] * o[0] * dn[i][3] + V((0, 0, o[1] * dn[i][3])) for i in range(ganz - 3, N + 1, 2)], (.6, .45, .3)[k], ('bronze', 'tiefstahl', 'rubber')[k], 10)
    platten(w, lambda u, v: (lambda i: V(umriss([tuple(p) for p in Q(i)])(u)))(int(lerp(ganz + 2, N - 1, v))), 7, 12, BRAND, .2, .12, .74, .1)
    for i, k in ((ganz + 1, 4), (ganz + 6, 2), (ganz - 9, 2), (int(N * .3), 3)): p, d, n, r = dn[i]; s = -1 if n.y > 0 else 1; kabel(w, p + n * s * r * .9, k, max(1.5, p.y - r - 26.2), 1.4)
    for i in (int(N * .14), int(N * .24), int(N * .36), int(N * .47)):
        p, d, n, r = dn[i]; s = -1 if (n.y > 0) == (p.y > 20) else 1
        for z in (-1, 1): nut(w, p + V((0, 0, z * r * 1.14)) - d * 1.7, p + V((0, 0, z * r * 1.14)) + d * 1.7, .36, 'notlicht')
    for x in (-45, 45): riff(w, x - 1, -4, 7.6, 5.5, x); riff(w, x + 2, 5, 6.4, 3.8, x + 1); riff(w, x * 1.07, 1, 6.6, 8, x + 2)
    return w


def ringwand():
    """Ringwand, 74 m lang, bis 25 m: ein Rumpfstueck auf der Seite, halb im Riff versunken. Zwei Risse laufen quer durch, dort sieht man Spanten und Decks. Beide Seiten sind Schauseiten."""
    w = Work(7205); R = w.r; L = 36; top = lambda z: 19 + 4.4 * C(z * .052) - .1 * abs(z) - (5.5 if z > 22 else 0) * min(1, (z - 22) / 5 if z > 22 else 0); bx = lambda z: 2.6 * S(z * .045); off = lambda z: -19 < z < -11 or 9 < z < 15.5
    zug = lambda z: (lambda h, c: [(c - 7.6, -12), (c - 7.9, h * .22), (c - 6.9, h * .58), (c - 4.4, h * .86), (c - 1.4, h), (c + 1.8, h * .99), (c + 4.8, h * .84), (c + 7.2, h * .55), (c + 8.0, h * .2), (c + 7.6, -12)])(top(z), bx(z))
    for z0, z1 in ((-L, -19), (-11, 9), (15.5, L)): w.loft([[V((a, b, z)) for a, b in zug(z)] for z in (lerp(z0, z1, i / 8) for i in range(9))], 'tiefstahl', 0, 0); platten(w, lambda u, v: (lambda z: (lambda e: (e[0], e[1], z))(umriss(zug(z), False)(lerp(.07, .93, u))))(lerp(z0, z1, v)), 16, max(5, int((z1 - z0) / 2.6)), HAUT, .24, .09, .08, .3)
    i = 0; z = -L
    while z <= L: p = zug(z); g = umriss(p, False); q = off(z); [w.beam((*g(k / 18), z), (*g((k + 1) / 18), z), .7, .9 if q else 1.3, 'korrosion' if q else 'ringhaut2', .06) for k in range(18)] if q or i % 2 == 0 else None; i += 1; z += 2.4 if off(z + 1) else 4.0
    for k in range(2, 8): w.tube([(zug(z)[k][0] * 1.0, zug(z)[k][1] - .3, z) for z in (-L + i * 2 for i in range(L + 1))], .24, 'tiefstahl', 7)
    for z0, z1 in ((-19, -11), (9, 15.5)):
        for y in (1.5, 5.2, 8.9, 12.6): w.box(11.5 - y * .25, .34, z1 - z0 + 1, bx((z0 + z1) / 2), y, (z0 + z1) / 2, 'ringhaut2', .05); [w.box(.2, 3.2, R.uniform(1.4, 3.4), bx(z0) + x, y + 1.8, lerp(z0 + 1.5, z1 - 1.5, R.random()), R.choice(BRUCH[:4]), .03) for x in (-4, -1.6, 1.4, 4) if R.random() < .7]; [w.box(.16, .22, 1.8, bx(z0) + sd * (5.2 - y * .1), y + 2.7, lerp(z0 + 2, z1 - 2, R.random()), 'notlicht', .02) for sd in (-1, 1) if R.random() < .6]
        rohr(w, [(bx(z0) - 2, 11, z0 - 1), (bx(z0) - 1, 10, (z0 + z1) / 2), (bx(z0) - 2, 11, z1 + 1)], .7, 'bronze', 2.4, 12); rohr(w, [(bx(z0) + 3, 7.4, z0 - 1), (bx(z0) + 3.6, 6.2, (z0 + z1) / 2), (bx(z0) + 3, 7.4, z1 + 1)], .5, 'tiefstahl', 2.4, 10); kabel(w, (bx(z0) + 5, 14, (z0 + z1) / 2), 6, 7, 2.2); kabel(w, (bx(z0) - 5, 14, (z0 + z1) / 2), 6, 7, 2.2)
    for a, b in ((-33, -22), (-8, 6), (18, 31)): [(lambda P: [w.beam(P[i], P[i + 1], .9, .3, 'scheibe', .04) for i in range(5)] + [w.beam(P[j].lerp(P[j + 1], .2), P[j].lerp(P[j + 1], .7), .4, .4, 'notlicht', .02) for j in (R.randrange(5),)])([V((umriss(zug(z), False)(.5 + sd * .29)[0] + sd * .28, umriss(zug(z), False)(.5 + sd * .29)[1], z)) for z in (lerp(a, b, i / 5) for i in range(6))]) for sd in (-1, 1)]
    for z, h in ((-27, 5), (-3, 7), (3, 4)): w.slab([(-1.6, 0), (1.6, 0), (.5, h), (-.7, h * .9)], .5, 'kachel', .06, Matrix.Translation((bx(z), top(z) - .3, z)) @ Euler((0, PI / 2, 0)).to_matrix().to_4x4()); kleinkram(w, bx(z) - 1.6, bx(z) + 1.6, z + 2, z + 6, top(z + 4) - .2, 7, 1.6)
    riss(w, [((*umriss(zug(L), False)(k / 11), L), (0, .1, 1)) for k in range(1, 11)], 5); riss(w, [((*umriss(zug(-L), False)(k / 11), -L), (0, .1, -1)) for k in range(1, 11)], 5)
    for k, (x, z, r, h) in enumerate(((7.4, -30, 6.5, 7), (8.4, -12, 6, 4.5), (8.2, 3, 7, 6.5), (7.4, 17, 6.4, 8.5), (6.4, 31, 7, 6), (-7.4, -26, 7, 8), (-8.2, -7, 6.6, 5), (-8, 11, 7, 7), (-6.4, 28, 7.4, 8), (0, 37, 7, 7), (0, -37, 7, 8))): riff(w, x, z, r, h, k + 3)
    return w


def rettungskapsel():
    """Rettungskapseln, 15 m breit: drei Stueck, abgeworfen und seither aneinandergekoppelt. Kantige Hitzeschilde, Kopplungsroehren, ein schmaler Lichtspalt je Kapsel."""
    w = Work(7207); R = w.r
    for k, (x, z, r, h, tx, tz) in enumerate(((1.6, -3.4, 3.1, 7.2, .1, .08), (-2.6, 2.0, 2.7, 6.2, -.1, .16), (3.0, 4.6, 2.3, 5.0, .16, -.1))):
        w.at(x, 1.4, z, tx, k * .9, tz); g = lambda q: [(C(a) * q, S(a) * q) for a in (i * PI / 4 for i in range(8))]; pr = ((r * .86, -1.6), (r * 1.06, -.4), (r, 1.2), (r * .8, h * .62), (r * .46, h * .92), (r * .3, h)); w.loft([[V((a, y, b)) for a, b in g(q)] for q, y in pr], 'kachel', 0, .08)
        rad = lambda y: next(lerp(a[0], b[0], (y - a[1]) / (b[1] - a[1])) for a, b in zip(pr, pr[1:]) if a[1] <= y <= b[1] + 1e-6); platten(w, lambda u, v: (lambda y: (lambda e: (e[0], y, e[1]))(umriss(g(rad(y)))(u)))(lerp(-.3, h * .9, v)), 8, 5, HAUT, .18, .08, .08, .3); w.loft([[V((a, y, b)) for a, b in g(q)] for q, y in ((r * 1.0, -.7), (r * 1.2, -.4), (r * 1.2, .1), (r * 1.0, .4))], 'bronze' if k else 'ringhaut2', 0, .06)
        nut(w, (r * .96 * C(.39), 2.1, r * .96 * S(.39) - .9), (r * .96 * C(.39), 2.1, r * .96 * S(.39) + .9), .24, 'notlicht'); w.lathe([(r * .3, h - .1), (r * .42, h), (r * .42, h + .5), (r * .24, h + .7), (0, h + .7)], 'tiefstahl', 20); taster(w, 0, h + .6, 0, 2.6, k == 0); w.pop()
    for a, b in (((1.2, 2.6, -1.6), (-1.6, 2.8, .8)), ((-1.2, 2.3, 3.2), (1.8, 2.1, 4.2))): rohr(w, [a, V(a).lerp(V(b), .5) + V((0, .5, 0)), b], .8, 'ringhaut2', 1.1, 12)
    riff(w, 0, 0, 6.6, 1.8, 2, -9); riff(w, 3.6, -5.2, 3.0, 2.2, 5, -8); riff(w, -4.6, 4.6, 3.0, 2.8, 7, -8); [kolben(w, (x, 1.6, z), (x * 1.7, -2.4, z * 1.6), .26) for x, z in ((4.0, -4.6), (4.6, 5.0), (-4.4, 2.2))]; return w


def radiator():
    """Kuehlwand, 14 m: drei Felder an einem Ausleger, das oberste beim Aufprall abgeknickt. Waermerohre quer, Rahmen, zerrissene Folie."""
    w = Work(7209); R = w.r; riff(w, 0, 0, 3.4, 1.8, 3, -7); w.tube([(0, -6, 0), (.1, 4, 0), (.3, 9.4, 0), (1.5, 13.4, .4)], [.5, .42, .34, .2], 'tiefstahl', 10)
    for k, (y, n, t) in enumerate(((1.6, 0, .0), (5.6, .06, .04), (9.6, .5, -.2))):
        w.at(.1 + .1 * k, y, 0, 0, .1 * k, -n); [w.beam(a, b, .24, .24, 'ringhaut2', .04) for a, b in (((.2, 0, -4.6), (.2, 0, 4.6)), ((.2, 3.6, -4.6), (.2, 3.6, 4.6)), ((.2, 0, -4.6), (.2, 3.6, -4.6)), ((.2, 0, 4.6), (.2, 3.6, 4.6)))]
        for i in range(8): z = -4.1 + i * 1.17; weg = R.random() < (.1 + .22 * k); w.box(.07, 3.3 if not weg else R.uniform(.8, 2.2), 1.02, .2 + R.uniform(-.06, .06), 1.8 if not weg else .9, z, ('kachel', 'ringhaut', 'folie_g')[(i + k) % 3], .01, 0, R.uniform(-.1, .1), R.uniform(-.06, .06) * (k + 1))
        for j in range(5): w.tube([(.34, .35 + j * .74, -4.5), (.34, .35 + j * .74, 4.5)], .07, 'bronze', 6)
        w.pop()
    kabel(w, (.9, 12.4, 1.5), 4, 4.5, 1.2); kolben(w, (-.4, 1.2, 0), (-.2, 6.2, 0), .24); return w


def leitungen():
    """Leitungsbuendel, 15 m: Hauptadern des Rings, aus dem Grund gerissen und nach oben gebogen, jede an einer anderen Stelle abgerissen."""
    w = Work(7211); R = w.r; riff(w, 0, 0, 4.0, 2.0, 6, -7)
    for k in range(11):
        a = k * 2.4; q = .45 + .28 * k ** .72; h = R.uniform(6, 15) * (1 - .03 * k); b = R.uniform(.6, 2.6); r = (.62, .4, .5, .3)[k % 4]; p = [(C(a) * q, -6, S(a) * q), (C(a) * q, 1.5, S(a) * q), (C(a) * (q + b * .3), h * .55, S(a) * (q + b * .3)), (C(a) * (q + b) + 1.2, h, S(a) * (q + b))]; rohr(w, p, r, ('ringhaut2', 'tiefstahl', 'bronze', 'kachel')[k % 4], 2.3, 12); e = V(p[-1]); d = (e - V(p[-2])).normalized(); put(w, w.lathe([(r * .72, -.4), (r * .72, .02), (r * 1.05, .04), (r * 1.0, -.3)], 'brand', 12), e, hin(d)); [w.tube(kurve([e - d * .3, e + d * R.uniform(.5, 1.2) + V((R.uniform(-.4, .4), .1, R.uniform(-.4, .4))), e + d * .6 + V((R.uniform(-.8, .8), -R.uniform(.5, 2), R.uniform(-.8, .8)))], 3), .05, 'rubber', 5) for _ in range(3)]
    for y in (2.4, 4.8): w.lathe([(2.0 + .1 * y, y - .3), (2.3 + .1 * y, y - .2), (2.3 + .1 * y, y + .2), (2.0 + .1 * y, y + .3), (2.0 + .1 * y, y - .3)], 'korrosion', 24, mod=lambda a, i: 1 + .05 * S(a * 3))
    return w


def deckscheibe():
    """Deckstuecke, 16 m: zwei Platten aus dem Zwischendeck, schraeg im Riff. An der Bruchkante sieht man die Waben."""
    w = Work(7213); R = w.r; riff(w, 0, 0, 5.4, 2.0, 8, -7)
    for x, y, z, rx, rz, W, D in ((0, 5.2, -1.6, .28, .34, 12, 9), (2.4, 3.0, 4.2, -.34, -.16, 8, 7)):
        w.at(x, y, z, rx, .4, rz); w.box(W, .3, D, 0, .55, 0, 'ringhaut2', .05); w.box(W * .94, .2, D * .96, 0, -.5, 0, 'kachel', .05)
        for i in range(int(W / 1.0)): w.box(.1, 1.0, D * .94, -W / 2 + .6 + i, 0, 0, 'tiefstahl', .02)
        for j in range(int(D / 1.1)): w.box(W * .94, .95, .1, 0, 0, -D / 2 + .7 + j * 1.1, 'tiefstahl', .02)
        platten(w, lambda u, v: ((u - .5) * W, .72, (v - .5) * D), int(W / 1.8), int(D / 1.8), HAUT, .1, .07, .2, .2, sinn=-1); riss(w, [((W / 2 * s, R.uniform(-.3, .4), q * D), (s, .2, 0)) for s in (-1, 1) for q in (-.4, -.15, .1, .35)], 2.2, 'bronze', .12); kleinkram(w, -W * .3, W * .3, -D * .3, D * .3, .8, 6, 1.3); w.pop()
    w.tube([(1.2, -5, .2), (1.0, 2, 0), (.2, 5, -1.4)], [.7, .6, .5], 'tiefstahl', 12); kabel(w, (4.6, 6.4, -3), 4, 4, .8); return w


def tankkugel():
    """Drucktank, 18 m: eine Kugel aus dem Ring, beim Aufprall geplatzt. Im Riss steckt noch die innere Schale, ein Kranz von Ventilen haelt sie im Gestell."""
    w = Work(7215); R = w.r; r = 7.0; w.at(0, 7.6, 0, .16, 0, -.2); K = lambda a, b, q=1.0: V((C(a) * C(b) * r * q, S(b) * r * q, S(a) * C(b) * r * q)); offen = lambda p: (V(p) - V((5.6, 3.4, 1.0))).length < 4.2 + .7 * S(p[1] * 2.3 + p[2])
    w.lathe([(r * .93 * C(b), r * .93 * S(b)) for b in (-PI / 2 + i * PI / 22 for i in range(23))], 'brand', 48); platten(w, lambda u, v: K(u * 2 * PI, lerp(-1.35, 1.35, v)), 24, 13, HAUT, .26, .08, .05, .2, 2, 2, .04, 0, offen); w.lathe([(r * .88 * C(b), r * .88 * S(b)) for b in (-1.2 + i * 2.4 / 20 for i in range(21))], 'bronze', 40)
    kranz(w, r * 1.12, 0, 1.1, 1.3, 'ringhaut2', 60); [put(w, w.lathe([(.5, 0), (.62, .2), (.62, .8), (.3, 1.1), (0, 1.1)], ('bronze', 'tiefstahl')[k % 2], 16), (C(a) * r * 1.1, 0, S(a) * r * 1.1), hin((C(a), 0, S(a)))) for k, a in enumerate(i * PI / 8 for i in range(16))]; w.lathe([(1.5, r * .96), (1.9, r * 1.0), (1.9, r * 1.1), (1.0, r * 1.22), (0, r * 1.22)], 'tiefstahl', 30); rohr(w, [(0, r * 1.2, 0), (1, r * 1.6, 1), (3.4, r * 1.5, 3), (5.4, r * 1.0, 5)], .5, 'bronze', 1.8); riss(w, [(K(.18 + .55 * C(a), .5 + .55 * S(a), 1.0), K(.18, .5)) for a in (i * PI / 7 for i in range(14))], 1.6, 'ringhaut2', .14); w.pop()
    for a in (.6, 2.2, 3.9, 5.4): w.beam((C(a) * 9.4, -7, S(a) * 9.4), (C(a) * 6.9, 5.4, S(a) * 6.9), 1.0, 1.0, 'ringhaut2', .1); kolben(w, (C(a + .3) * 9, -1, S(a + .3) * 9), (C(a + .2) * 7.2, 7, S(a + .2) * 7.2), .4)
    riff(w, 1, 1, 8.6, 3.0, 9); riff(w, -6.5, 4, 4.4, 5.0, 11); riff(w, 4.4, -6.4, 4.2, 3.6, 12); nut(w, (4.9, 9.6, -1.4), (5.1, 9.9, 3.0), .3, 'notlicht'); return w


def notbake():
    """Leuchte am Riff, 5 m: eine Notbake aus dem Ring, in den Kalk gerammt. Dreikantiger Stab, oben ein Kaefig mit warmem Licht."""
    w = Work(7217); riff(w, 0, 0, .9, .6, 4, -2.8, 'riff', 18); w.loft([quer(3, r, r, y, .3, x) for r, y, x in ((.34, -1, 0), (.3, 1.4, -.08), (.24, 3.2, .06), (.2, 4.2, .5), (.16, 4.7, 1.1))], 'ringhaut2', 0, .03); w.at(1.35, 4.55, 0, 0, 0, -.25); w.box(.9, .5, .5, 0, 0, 0, 'notlicht', .05); [w.box(1.05, .1, .62, 0, y, 0, 'tiefstahl', .03) for y in (-.3, 0, .3)]; [w.box(.09, .62, .62, x, 0, 0, 'tiefstahl', .02) for x in (-.5, .5)]; w.pop(); w.tube([(-.2, .4, .2), (-.3, 2, .2), (.2, 3.8, .16), (.9, 4.5, .1)], .05, 'rubber', 5); return w


def weiser_reef():
    """Abzweigweiser am Riff, 12 m: drei Steuerflossen des Rings, in Fahrtrichtung (+x) aufgestellt, auf jeder eine Reihe Leuchtkeile."""
    w = Work(7219); riff(w, -1, 0, 3.0, 1.6, 5, -9); w.loft([quer(5, r, r, y, .2, x) for r, y, x in ((1.5, -4, -1), (1.2, 2, -1.1), (.9, 8, -1.3), (.5, 12.6, -1.4))], 'ringhaut2', 0, .08)
    for y, l, h in ((1.8, 5.6, 2.9), (5.1, 7.2, 3.0), (8.5, 8.8, 3.0)):
        w.slab([(-1.6, y - .1), (l * .55, y + .3), (l, y + h / 2), (l * .5, y + h - .2), (-1.6, y + h)], .5, 'kachel', .1); w.beam((-1.4, y + h / 2, 0), (l * .9, y + h / 2, 0), .9, .34, 'ringhaut2', .06)
        for q in (.18, .44, .7): x = l * q; b = h * (.42 - .22 * q); [(w.beam((x, y + h / 2 - b, z), (x + 1.0, y + h / 2, z), .3, .16, 'bernstein', .03), w.beam((x, y + h / 2 + b, z), (x + 1.0, y + h / 2, z), .3, .16, 'bernstein', .03)) for z in (-.36, .36)]
    kabel(w, (-1.2, 11, .4), 3, 4, .4); return w


def ringspant():
    """Spant der Roehren am Riff: ein Spant des Rings mit Erleichterungsloechern, die halbe Verkleidung fehlt, Kabelbaeume laufen mit. Halbe Breite 28, Hoehe 26."""
    w = Work(7221); R = w.r; g = gewoelbe(28, 26, 64); N = len(g) - 1; w.loft([[p + n * q + V((0, 0, z)) for q, z in ((-.3, -1.1), (.2, -1.1), (.2, -.3), (1.1, -.3), (1.1, .3), (.2, .3), (.2, 1.1), (-.3, 1.1))] for p, n in g], 'ringhaut2', 0, 0)
    for i in range(3, N - 2, 4):
        p, n = g[i]; put(w, w.lathe([(.36, -.42), (.52, -.4), (.52, .4), (.36, .42), (.3, 0), (.36, -.42)], 'bronze', 16), p + n * .66, hin((0, 0, 1)))
        if R.random() < .55: q, m = g[i + 2]; w.beam(p + n * 1.15, q + m * 1.15, 1.9, .16, R.choice(('kachel', 'ringhaut', 'kachel')), .05)
    for z, r, m in ((-.72, .2, 'rubber'), (.7, .26, 'bronze'), (.34, .1, 'tiefstahl')): w.tube([p + n * (.46 + .05 * S(i * .9 + z * 9)) + V((0, 0, z)) for i, (p, n) in enumerate(g)], r, m, 7)
    for e in (0, N): p = g[e][0]; riff(w, p.x, 0, 2.6, 3.2, e, -3.4, 'riff', 26)
    for i in (11, N - 11): p, n = g[i]; d = (g[i + 1][0] - g[i - 1][0]).normalized(); w.beam(p + n * 1.15 - d * 1.2, p + n * 1.15 + d * 1.2, .5, .3, 'notlicht', .04)
    return w


def loge():
    """Loge, 34 m: ein Hangarmodul des Rings, zur Bahn hin offen, drinnen fuenf Stufen. Blickt nach +x. Plaetze: Stufe k bei x = 3.4 - 2.1 k, y = 6.2 + 1.2 k."""
    w = Work(7223); R = w.r; L = 17.5; pr = [(6.2, 4.4), (5.0, 2.2), (-5.5, 2.2), (-9.4, 6), (-9.8, 13.5), (-7.2, 18.6), (1.6, 20.4), (6.8, 19.4), (7.2, 18.2), (1.4, 18.6), (-6.6, 17), (-8.4, 13), (-8.2, 9.8)]
    for k in range(5): x, y = 3.4 - 2.1 * k, 5.6 + 1.2 * k; w.box(2.3, .5, L * 2 - 1, x, y, 0, ('ringhaut2', 'kachel')[k % 2], .06); w.box(.5, .42, L * 2 - 1.6, x - .5, y + .46, 0, 'tiefstahl', .08); w.beam((x + 1.16, y + .1, -L + 1.5), (x + 1.16, y + .1, L - 1.5), .1, .1, 'notlicht', .02) if k % 2 == 0 else None
    w.loft([[V((a, b, z)) for a, b in ((6.0, 4.6), (4.8, 2.4), (-5.4, 2.4), (-9.2, 6), (-9.6, 13.5), (-7.0, 18.4), (1.6, 20.2), (6.8, 19.2), (7.0, 18.4), (1.4, 18.8), (-6.4, 17.2), (-8.4, 13), (-8.2, 9.6), (-5.4, 9.4))] for z in (-L, L)], 'tiefstahl', 0, .1, (False, False))
    platten(w, lambda u, v: (*umriss([(6.1, 4.5), (4.9, 2.3), (-5.5, 2.3), (-9.4, 6), (-9.8, 13.5), (-7.2, 18.6), (1.6, 20.4), (6.9, 19.3)], False)(u), lerp(-L, L, v)), 14, 13, HAUT, .22, .08, .05, .3)
    for z in (-L, -L / 3, L / 3, L): w.loft([[V((a, b, z + d)) for a, b in ((6.8, 4.2), (5.2, 1.8), (-5.8, 1.8), (-10.0, 5.8), (-10.4, 13.6), (-7.6, 19.2), (1.6, 21), (7.4, 19.9), (7.4, 18), (1.4, 18.2), (-6.0, 16.6), (-7.9, 13), (-7.7, 9.4), (4.6, 5.2))] for d in (-.5, .5)], 'ringhaut2', 0, .08); [kolben(w, (x, 2.4, z), (x * 1.3, -8, z * 1.06), .6, .5) for x in (4.2, -6.4)]
    for z in (-11, 0, 11): nut(w, (4.4, 18.5, z - 3.4), (4.4, 18.5, z + 3.4), .34, 'notlicht'); taster(w, -3, 19.4, z + 3, 4 + abs(z) * .1, z == 0)
    riff(w, 2, -13, 6.4, 1.8, 2); riff(w, -5, 2, 7, 1.6, 4); riff(w, 1, 14, 6, 2.0, 6); riff(w, -8, -9, 5, 5, 8); kleinkram(w, -6, 1, -15, 15, 19.9, 20, 2.0); return w


def datenkern():
    """Datenkern, 27 m: das Gedaechtnis des Rings. Neun Tafeln stehen schief um einen Schacht, in ihren Fugen laufen noch Lichter, obwohl niemand mehr fragt."""
    w = Work(7225); R = w.r; riff(w, 0, 0, 15, 2.6, 3, -11, 'riff', 80); w.lathe([(9.6, .6), (9.4, 2.9), (8.2, 3.5), (3.0, 3.6), (2.6, 2.6), (0, 2.4)], 'kachel', 9); w.lathe([(2.7, 2.9), (0, 3.0)], 'tiefenlicht', 30)
    for k in range(9):
        a = k * 2 * PI / 9 + .1; h = (24, 19, 26, 15, 22, 27, 11, 20, 23)[k]; n = R.uniform(-.1, .16) if k != 6 else .62; w.at(C(a) * 6.9, 2.6, S(a) * 6.9, 0, -a, 0); w.at(0, 0, 0, 0, 0, -n); w.box(1.5, h, 3.9, 0, h / 2, 0, 'keramik', .1); platten(w, lambda u, v: (.78, v * (h - .6) + .3, (u - .5) * 3.7), 3, max(4, int(h / 2.1)), HAUT, .16, .11, .12, .5, sinn=0); platten(w, lambda u, v: (-.78, v * (h - .6) + .3, (.5 - u) * 3.7), 3, max(4, int(h / 2.1)), BRAND, .16, .11, .12, .5)
        for i in range(int(h / 2.4)):
            if R.random() < .62: y = 1.6 + i * 2.4; l = R.uniform(.5, 1.5); [w.box(.12, .1, l, sx * .98, y, R.uniform(-.9, .9), 'tiefenlicht', .01) for sx in (-1, 1)]
        w.box(1.9, .6, 4.3, 0, h, 0, 'ringhaut2', .1); w.box(1.9, .5, 4.3, 0, h * .46, 0, 'bronze', .08); taster(w, 0, h + .3, 0, 2.4, k in (2, 5)) if k % 2 else None; w.pop(); w.pop()
    for k in range(9): a = k * 2 * PI / 9 + .45; rohr(w, [(C(a) * 2.9, 3.2, S(a) * 2.9), (C(a) * 4.6, 5.4, S(a) * 4.6), (C(a) * 8.6, 4.8, S(a) * 8.6), (C(a) * 11.6, 1.0, S(a) * 11.6)], .34, ('bronze', 'tiefstahl')[k % 2], 2.2)
    for x, z, r, h in ((11, 6, 4, 4.4), (-12, 3, 4.6, 5), (3, -13, 4.4, 3.8)): riff(w, x, z, r, h, x)
    return w


def bergekrake():
    """Bergekrake, 22 m: eine Maschine, die den Ring zerlegt. Sechs gegliederte Arme klammern sich an ein Rumpfstueck, in der Mitte frisst die Trennscheibe."""
    w = Work(7227); R = w.r; riff(w, 0, 0, 14, 2.4, 5, -11, 'riff', 80); zg = lambda t: [(a * (1 - .2 * t * t), 2.0 + b * (1 - .18 * t * t)) for a, b in ((-7.4, -4), (-7, 3), (-4.6, 7), (0, 8.6), (4.6, 7), (7, 3), (7.4, -4))]; w.loft([[V((a, b, t * 11)) for a, b in zg(t)] for t in (-1, -.5, 0, .5, 1)], 'tiefstahl', 0, 0); platten(w, lambda u, v: (lambda t: (*umriss(zg(t), False)(u), t * 11))(v * 2 - 1), 12, 10, HAUT, .22, .09, .14, .3, 1, 1, .04, 0, lambda p: abs(p.z) < 2.2 and p.x > 1)
    w.at(.4, 15.2, 0, 0, .3, .06); w.lathe([(0, -2.2), (2.2, -2.0), (3.9, -.8), (4.3, .4), (3.4, 2.0), (1.6, 3.0), (0, 3.2)], 'panzer2', 6, bevel=.1); platten(w, lambda u, v: (C(u * 2 * PI) * lerp(4.3, 1.9, v), lerp(.5, 3.0, v), S(u * 2 * PI) * lerp(4.3, 1.9, v)), 12, 3, ('warnband', 'panzer', 'panzer2', 'panzer3'), .2, .08, 0, .2); nut(w, (3.9, .2, -1.3), (3.9, .2, 1.3), .4, 'rotlicht'); taster(w, -.6, 2.8, .4, 4.6); kleinkram(w, -2, 2, -2, 2, 2.6, 8, 1.2)
    for k in range(6):
        a = k * PI / 3 + .26; u = V((C(a), 0, S(a))); p = [u * 3.4 + V((0, .2, 0)), u * 8.2 + V((0, 3.6 + .6 * (k % 2), 0)), u * 11.0 + V((0, -4.0, 0)), u * (8.6 if k % 2 else 10.2) + V((0, -9.6, 0))]
        for i, (q, r) in enumerate(zip(p, p[1:])): w.beam(q, r, 1.5 - .34 * i, 1.1 - .24 * i, ('panzer', 'panzer3', 'tiefstahl')[i], .12); put(w, w.lathe([(0, -1.0), (1.0 - .16 * i, -.95), (1.1 - .16 * i, 0), (1.0 - .16 * i, .95), (0, 1.0)], 'bronze', 22), q, hin((-S(a), 0, C(a))))
        kolben(w, u * 4.4 + V((0, -1.4, 0)), u * 7.4 + V((0, 2.2, 0)), .3); [w.tube([p[3], p[3] + u * s * .9 + V((0, -1.0, 0)), p[3] + u * s * .5 + V((0, -2.2, 0))], [.3, .26, .08], 'tiefstahl', 7) for s in (-1, 1)]
    w.pop(); w.tube([(3.0, 13.4, 0), (5.4, 12.6, 0), (6.6, 9.8, 0)], [.7, .56, .5], 'tiefstahl', 12); w.at(6.9, 8.4, 0, PI / 2, 0, 0); w.lathe([(0, -.3), (2.5, -.26), (2.75, 0), (2.5, .26), (0, .3)], 'blank', 56, mod=lambda a, i: 1 + (.05 if i == 2 and C(a * 28) > 0 else 0)); w.lathe([(0, -.6), (.9, -.5), (.9, .5), (0, .6)], 'bronze', 24); w.pop(); put(w, w.lathe([(0, -.3), (.34, 0), (0, .3)], 'flutlicht', 10), (5.6, 6.1, 0))
    for k, (x, z, t) in enumerate(((10.4, 8, .3), (-11, -7, .9), (9.6, -9.6, 1.6))): w.at(x, 1.8, z, .1, t, .12); w.box(4.6, .4, 3.0, 0, .3, 0, 'ringhaut2', .06); w.box(4.0, .4, 2.6, .3, .9, .2, 'kachel', .06); w.box(4.4, .4, 2.8, -.2, 1.5, -.1, 'ringhaut', .06, 0, .1); w.pop()
    kabel(w, (-5, 9, 6), 5, 5, 1.5); return w


def ringkern():
    """Ringkern, 37 m: der Antrieb. Fuenf Spulen um eine Saeule, von sechs aufgesprungenen Schalen umstellt. Er laeuft im Notbetrieb, das Wasser um ihn ist warm."""
    w = Work(7229); R = w.r; H = 34; riff(w, 0, 0, 11.6, 2.6, 7, -11, 'riff', 72); w.lathe([(6.6, .4), (6.4, 3.0), (5.2, 3.8), (2.2, 4.0)], 'kachel', 42); w.lathe([(1.3, 3.6), (1.3, H - 1), (0, H - .6)], 'reaktor', 26); [w.beam((C(a) * 1.75, 3.6, S(a) * 1.75), (C(a) * 1.75, H, S(a) * 1.75), .62, .5, 'tiefstahl', .06) for a in (k * PI / 3 for k in range(6))]
    for k in range(6):
        y = 6.4 + k * 5.0; r = 4.7 - .22 * k; kipp = .0 if k < 4 else .13 * (k - 3); w.at(0, y, 0, kipp, 0, kipp * .6); w.lathe([(r + C(b) * 1.05, S(b) * 1.0) for b in (i * PI / 7 for i in range(15))], 'bronze', 60); [w.tube([(C(a) * (r + C(b) * 1.16), S(b) * 1.12, S(a) * (r + C(b) * 1.16)) for b in (i * PI / 6 for i in range(13))], .13, ('tiefstahl', 'keramik')[j % 2], 5) for j, a in enumerate(i * PI / 12 for i in range(24))]; [w.beam((C(a) * 1.9, 0, S(a) * 1.9), (C(a) * (r - .8), 0, S(a) * (r - .8)), .5, .7, 'ringhaut2', .06) for a in (i * PI / 3 for i in range(6))]; w.pop()
    for k in range(6):
        a = k * PI / 3 + PI / 6; h = (37, 24, 33, 15, 30, 20)[k]; n = (.03, .22, .06, .5, .1, .3)[k]; w.at(C(a) * 7.0, 1.6, S(a) * 7.0, 0, -a, 0); w.at(0, 0, 0, 0, 0, -n); f = lambda u, v: (lerp(.0, -1.6, v ** 2) + .9 * C((u - .5) * 2.2) - .6, v * h, (u - .5) * lerp(6.2, 3.4, v)); w.loft([[V(f(u, v)) for u in (0, .25, .5, .75, 1)] + [V(f(u, v)) - V((.5, 0, 0)) for u in (1, .75, .5, .25, 0)] for v in (i / 12 for i in range(13))], 'brand', 0, 0); platten(w, f, 6, max(5, int(h / 2.2)), HAUT if k % 2 else BRAND, .22, .09, .07, .3); [w.tube([V(f(u, i / 10)) - V((.7, 0, 0)) for i in range(11)], .24, 'bronze', 7) for u in (.2, .8)]; riss(w, [(f(u, 1), (-.3, 1, u - .5)) for u in (.1, .3, .5, .7, .9)], 3); w.pop(); w.pop()
    for a in (.1, 2.2, 4.3): rohr(w, [(C(a) * 3.0, 4.4, S(a) * 3.0), (C(a) * 7.4, 6.2, S(a) * 7.4), (C(a) * 10.4, 4.0, S(a) * 10.4), (C(a) * 11.4, -3, S(a) * 11.4)], .8, 'tiefstahl', 2.6, 14)
    taster(w, 0, H, 0, 3.6); riff(w, 8.4, 5, 3.8, 4.2, 3); riff(w, -9, -3, 4.2, 5.4, 4); return w


def kuehlschacht():
    """Kuehlschaechte, 31 m: drei Hauptleitungen des Rings, weit wie eine Strasse, steil im Riff. In den Muendungen stehen Leitschaufeln, in der groessten dreht sich nichts mehr."""
    w = Work(7231); R = w.r; riff(w, 0, 0, 15.5, 2.4, 9, -11, 'riff', 84)
    for k, (x, z, r, h, nx, nz) in enumerate(((-1.6, -4.4, 5.0, 31, -.1, .07), (1.8, 7.0, 4.2, 22, .17, -.05), (-8.6, 6.0, 3.5, 25, .06, .15))):
        w.at(x, 0, z, nx, k * .5, -nz); w.lathe([(r, -10), (r, h - 1.4), (r * 1.12, h - .8), (r * 1.12, h), (r * .93, h), (r * .9, h - 7), (0, h - 7.4)], 'tiefstahl', 54); platten(w, lambda u, v: (C(u * 2 * PI) * r * 1.01, lerp(-3, h - 1.5, v), S(u * 2 * PI) * r * 1.01), 20, int(h / 2.5), HAUT if k != 1 else BRAND, .22, .08, .07, .3, 2, 1)
        for y in [4 + i * 6.2 for i in range(int((h - 6) / 6.2) + 1)]: kranz(w, r * 1.15, y, r * .17, 1.0, 'ringhaut2', 60)
        w.at(0, h - 2.4, 0); [w.slab([(.7, -.7), (r * .9, -.9), (r * .9, .9), (.7, .7)], .14, 'kachel', .02, Euler((0, a, 0)).to_matrix().to_4x4() @ Euler((.62, 0, 0)).to_matrix().to_4x4()) for a in (i * 2 * PI / 14 for i in range(14))]; w.lathe([(0, 1.6), (.7, 1.2), (1.05, .2), (1.05, -.9), (0, -1.0)], 'bronze', 26); w.pop(); w.lathe([(r * .9, h - 5.2), (r * .84, h - 5.1), (r * .84, h - 4.8), (r * .9, h - 4.7)], 'notlicht' if k else 'tiefenlicht', 48)
        for a in (.4, 2.6, 4.5): w.tube([(C(a) * r * 1.16, y, S(a) * r * 1.16) for y in (-6, h * .35, h - 2)], .3, 'bronze', 8)
        riss(w, [((C(a) * r, h - .2, S(a) * r), (C(a) * .3, 1, S(a) * .3)) for a in (i * .42 + k for i in range(6))], 2.6, 'ringhaut2', .18); w.pop()
    for a, b, r in (((-3, 12, .6), (2.4, 11, 3.8), 1.1), ((-5.4, 15, -1), (-8.4, 14.4, 3.2), .9), ((-5.4, 8, 6.6), (-1.6, 8.6, 7.0), .9)): rohr(w, [a, V(a).lerp(V(b), .5) + V((.3, .8, 0)), b], r, 'bronze', 1.8, 14)
    for a, b in (((6, 1, -8), (2.4, 12, -5.4)), ((8.4, 1, 9), (5.4, 11, 7.6)), ((-13, 1, 9), (-11.4, 12, 7))): kolben(w, a, b, .5)
    kabel(w, (3, 20, 9), 6, 8, 1.6); riff(w, 7.4, -7, 4.6, 5, 2); riff(w, -12, -2, 4.6, 6.4, 3); riff(w, 7.8, 9.8, 4, 3.6, 4); kleinkram(w, 5, 11, -3, 4, 1.4, 9, 2.0); return w


TEILE = (ringsaeule, ringjoch, ringwand, rettungskapsel, radiator, leitungen, deckscheibe, tankkugel, notbake, weiser_reef, ringspant, loge, datenkern, bergekrake, ringkern, kuehlschacht)
