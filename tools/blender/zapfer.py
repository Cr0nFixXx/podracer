# Die Zapfer auf Baroonda (Schritt 2OK, Issue #71, 02.01.2027). Alles eigene Entwuerfe, geladen von baroonda.py und canopy.py.
#
# Vorher standen hier Pfahlhaeuser mit Schalendach, Lampions auf Stelzen, Muehlraeder und eine Steinfigur: zu menschlich, zu viele Spitzdaecher. Jetzt melkt ein Volk, das man nicht sieht, den Wald:
# Seine Maschinen sind gewachsen wie Panzer von Kerbtieren, sie gehen auf Beinen, klammern sich an Staemme und pumpen Saft. Es gibt keine Tueren, Daecher, Leitern oder Gelaender.
# Dunkles Chitin, Sehnen, blanke Kolben, Tanks voll bernsteinfarbenem Saft. Licht kommt nur aus Spalten und Tanks. Am Fluss wird gefiltert, im Kronendach wird gezapft: kein Teil steht an beiden Strecken.
import math
import tatooine as T
from tatooine import Euler, Matrix, PI, V, Work
from ando import put
from druckwerk import C, S, hin, kolben, kranz, kurve, lerp, nut, platten, quer, rohr, umriss

# dieselben Namen wie in druckwerk.py, in den Farben dieser Welt: Kolben, Schlitze und Platten von dort passen dadurch hierher
STOFFE = [('tiefstahl', 0x24292a, .5, 1, 0), ('panzer', 0x3b4231, .5, 0, 0), ('panzer2', 0x272c23, .46, 0, 0), ('panzer3', 0x575843, .58, 0, 0), ('salzrand', 0x6f6b56, .8, 0, 0), ('korrosion', 0x4b3526, .86, 0, 0), ('keramik', 0x151913, .26, 0, 0), ('blank', 0x9a9c92, .3, 1, 0),
          ('sehne', 0x6b4232, .62, 3, 0), ('sporn', 0xa39b7d, .66, 0, 0), ('tiefenlicht', 0xb4e66c, 1, 4, 0), ('saft', 0xe0982a, 1, 4, 0), ('rotlicht', 0xff5a2a, 1, 4, 2), ('flutlicht', 0xe9f3c4, 1, 4, 0)]


# ---------------------------------------------------------------- Werkzeuge
def leib(w, pts, r, n=9, flach=.82, mats=('panzer', 'panzer2'), licht=None, dorn=0., ecken=22, spalt=1):
    """Gegliederter Panzer entlang einer Linie: jedes Glied schiebt sich unter das naechste. r(t) ist der Halbmesser, licht laesst jeden zweiten Spalt glimmen."""
    q = kurve(pts, 8); L = len(q) - 1
    def rahmen(t):
        i = min(L - 1, int(t * L)); p = q[i].lerp(q[i + 1], t * L - i); d = (q[min(L, i + 1)] - q[max(0, i - 1)]).normalized(); s = V((0, 1, 0)).cross(d); s = s.normalized() if s.length > .05 else V((0, 0, 1)); return p, s, d.cross(s).normalized()
    for k in range(n):
        a, b = k / n, (k + 1) / n; secs = []
        for f, g in ((-.02, .84), (.1, 1.0), (.62, 1.09), (1.02, 1.03), (1.12, .84)):
            t = min(1, max(0, lerp(a, b, f))); p, s, u = rahmen(t); R = max(.05, r(t)) * g; secs.append([p + s * C(c) * R + u * S(c) * R * flach * (1 if S(c) > 0 else .78) for c in (i / ecken * 2 * PI for i in range(ecken))])
        w.loft(secs, mats[k % len(mats)], 0, 0); p, s, u = rahmen(b); R = r(b)
        if licht and k % 2 == spalt and R > .5: [w.tube([p + s * C(c) * R * .99 + u * S(c) * R * .99 * flach for c in (lerp(c0, c1, j / 7) for j in range(8))], .09 + .03 * R, licht, 6) for c0, c1 in ((.25, 1.15), (1.99, 2.89))]
        if dorn: p, s, u = rahmen(lerp(a, b, .55)); R = r(lerp(a, b, .55)); top = p + u * R * 1.05 * flach; w.tube([top, top + u * dorn * .6, top + u * dorn], [.16 * R + .05, .09 * R + .03, .01], 'sporn', 6)


def bein(w, a, b, c, r=.5, kralle=True):
    """Bein mit zwei Gliedern: Huefte a, Knie b, Fuss c. Sehne und Kolben laufen mit."""
    a, b, c = V(a), V(b), V(c); m = a.lerp(b, .5) + V((0, r * .5, 0)); w.tube([a, m, b], [r * 1.25, r * 1.1, r * .8], 'panzer', 10); w.tube([b, b.lerp(c, .45), c], [r * .9, r * .72, r * .4], 'panzer2', 10)
    for p, q in ((a, 1.5), (b, 1.28)): put(w, w.lathe([(0, -r * q), (r * q * .8, -r * q * .6), (r * q, 0), (r * q * .8, r * q * .6), (0, r * q)], 'tiefstahl', 16), p)
    d = (b - a).normalized(); kolben(w, a + V((0, -r * 1.5, 0)) + d * r, b + V((0, -r * 1.1, 0)) - d * r * .6, r * .36); w.tube([b + V((0, r * .4, 0)), b.lerp(c, .4) + (c - a).normalized() * r * .7, b.lerp(c, .8)], r * .16, 'sehne', 6); w.tube([b, b + (b - a).normalized() * r * 1.6 + V((0, r * 1.5, 0))], [r * .5, .02], 'sporn', 7)
    if kralle: o = V((c.x - a.x, 0, c.z - a.z)).normalized(); s = V((-o.z, 0, o.x)); [w.tube([c + V((0, r, 0)), c + (o * C(k) + s * S(k)) * r * 2.2 + V((0, r * .5, 0)), c + (o * C(k) + s * S(k)) * r * 2.9 - V((0, r * 1.3, 0))], [r * .42, r * .34, .04], 'sporn', 7) for k in (-.8, .8, PI)]


def tank(w, p, d, r, l, rippen=5):
    """Safttank: ein glimmender Kern hinter Spangen, Kappen aus Chitin."""
    M = hin(d); L = l / 2; put(w, w.lathe([(0, -L), (r * .8, -L * .92), (r * .9, -L * .5), (r * .9, L * .5), (r * .8, L * .92), (0, L)], 'saft', 26), p, M); put(w, w.lathe([(0, -L - r * .6), (r * .7, -L - r * .4), (r * 1.08, -L * .84), (r * 1.0, -L * .7), (r * .88, -L * .72)], 'panzer2', 26), p, M); put(w, w.lathe([(r * .88, L * .72), (r * 1.0, L * .7), (r * 1.08, L * .84), (r * .7, L + r * .4), (0, L + r * .6)], 'panzer2', 26), p, M)
    for i in range(7): a = i * 2 * PI / 7; put(w, w.tube([(C(a) * r * 1.02, -L * .9, S(a) * r * 1.02), (C(a) * r * 1.14, 0, S(a) * r * 1.14), (C(a) * r * 1.02, L * .9, S(a) * r * 1.02)], r * .11, 'panzer', 7), p, M)
    for i in range(rippen): y = lerp(-L * .6, L * .6, i / max(1, rippen - 1)); put(w, w.lathe([(r * .9, y - .1), (r * 1.06, y - .06), (r * 1.06, y + .06), (r * .9, y + .1)], 'tiefstahl', 26), p, M)


def fuehler(w, p, d, l, n=2):
    p, d = V(p), V(d).normalized(); s = d.cross(V((0, 1, 0))); s = s.normalized() if s.length > .1 else V((1, 0, 0))
    for k in range(n): q = s * (1 if k % 2 else -1) * .3; w.tube([p + q * .6, p + q * 1.6 + d * l * .5 + V((0, l * .12, 0)), p + q * 3 + d * l * .8 + V((0, l * .5, 0))], [.13, .08, .015], 'sporn', 6)


# ================================================================ am Fluss: gefiltert wird
def brutkapsel():
    """Brutkapsel, 15 m: zwei gegliederte Leiber auf sechs Beinen, darunter der Safttank, vorn ein Ruessel, der im Boden steckt. Hier wohnt, was den Fluss filtert."""
    w = Work(7301); leib(w, [(.6, 6.4, -6.6), (.8, 8.4, -2.4), (.6, 8.8, 2.0), (.2, 7.0, 6.4)], lambda t: .5 + 2.9 * S(PI * (.08 + .84 * t)) ** .8, 10, .84, ('panzer', 'panzer2', 'panzer'), 'tiefenlicht', 1.1); leib(w, [(-3.2, 5.8, -3.8), (-3.8, 7.2, 0), (-3.0, 6.0, 4.0)], lambda t: .4 + 1.7 * S(PI * (.1 + .8 * t)), 7, .9, ('panzer3', 'panzer'), None, .6)
    for k, (a, l) in enumerate(((-.9, 7.4), (0.05, 7.0), (.95, 7.4), (2.3, 7.2), (3.2, 7.0), (4.0, 7.2))): u = V((C(a), 0, S(a))); bein(w, u * 2.4 + V((0, 6.0, 0)), u * 5.2 + V((0, 7.8 + .5 * (k % 2), 0)), u * l + V((0, -6.5, 0)), .46)
    tank(w, (.6, 4.6, -.4), (0, 0, 1), 1.25, 4.6); rohr(w, [(.5, 6.8, 6.0), (1.2, 7.4, 7.6), (2.2, 5.0, 8.0), (2.4, 1.5, 7.2), (2.4, -5, 7.0)], .34, 'sehne', 1.2, 10, 7, 'tiefstahl'); rohr(w, [(-1.0, 4.4, -2.0), (-2.4, 4.0, -3.4), (-3.2, 5.0, -3.4)], .22, 'sehne', 0, 8); fuehler(w, (.6, 7.0, -6.6), (0, .2, -1), 3.2); nut(w, (3.3, 7.3, -1.6), (3.3, 7.5, 1.6), .2, 'saft'); return w


def saftturm():
    """Saftturm, 55 m: drei gegliederte Schlaeuche winden sich umeinander in die Hoehe, in ihrer Mitte steht der Saft. Oben faechert er ihn durch fuenf Filterblaetter, an den Flanken haengen die Tanks."""
    w = Work(7303); R = w.r; H = 47; w.loft([quer(36, r, r, y, 0, 0, 0, lambda a: 1 + .13 * C(a * 6)) for r, y in ((12.6, -12), (11.4, -1), (9.4, 2.4), (7.0, 5.0), (5.2, 6.4))], 'panzer2', 0, 0); platten(w, lambda u, v: (lambda a, r, y: (C(a) * r * (1 + .13 * C(a * 6)), y, S(a) * r * (1 + .13 * C(a * 6))))(u * 2 * PI, lerp(11.6, 5.6, v ** .8), lerp(-3, 6.2, v)), 30, 5, ('panzer', 'panzer', 'panzer2', 'panzer3'), .22, .07, .03, .2, 2, 1)
    w.lathe([(1.7, 4), (1.7, H - 1), (0, H)], 'saft', 22)
    for k in range(3): f = lambda t, k=k: k * 2 * PI / 3 + t * 4.4; rad = lambda t: lerp(5.0, 2.5, t ** .7) + .5 * S(t * 9 + k); leib(w, [(C(f(t)) * rad(t), lerp(3.5, H, t), S(f(t)) * rad(t)) for t in (i / 13 for i in range(14))], lambda t: lerp(2.5, 1.15, t) * (1 + .1 * S(t * 21 + k)), 19, 1.0, (('panzer', 'panzer2'), ('panzer2', 'panzer3'), ('panzer', 'panzer3'))[k], 'tiefenlicht' if k == 0 else None, 0, 18)
    for y, r in ((12, 7.2), (24, 6.2), (36, 5.2)): kranz(w, r, y, 1.3, 1.1, 'tiefstahl', 54, lambda a: 1 + .07 * C(a * 9)); [w.tube([(C(a) * r, y, S(a) * r), (C(a) * (r + 1.4), y + .8, S(a) * (r + 1.4)), (C(a) * (r + 1.1), y + 2.6, S(a) * (r + 1.1))], [.34, .24, .03], 'sporn', 7) for a in (i * 2 * PI / 9 + y for i in range(9))]
    for a, y, l in ((.2, 17, 7), (2.4, 21, 6), (4.3, 28, 6.4), (1.3, 33, 5)): u = V((C(a), 0, S(a))); tank(w, u * 8.4 + V((0, y, 0)), (0, 1, 0), 1.9, l, 6); [rohr(w, [u * 3.4 + V((0, y + s * l * .3, 0)), u * 5.6 + V((0, y + s * l * .72, 0)), u * 8.4 + V((0, y + s * (l * .5 + 1.1), 0))], .42, 'sehne', 0, 9) for s in (-1, 1)]
    for k in range(5):
        a = k * 2 * PI / 5 + .3; h = 8.5 + 2.5 * (k % 2); w.at(0, H - 2.5, 0, 0, -a, 0); blatt = lambda u, v: (1.6 + 6.4 * v ** 1.25 - 1.6 * (2 * u - 1) ** 2 * v, h * v * (1 - .22 * v), (u - .5) * (1.2 + 6.2 * S(PI * min(1, v * .62 + .12)))); platten(w, blatt, 7, 8, ('panzer3', 'panzer', 'panzer3'), .16, .16, .0, 0, 1, 1, .03, 1); [w.tube([blatt(u, j / 10) for j in range(11)], [.3 - .02 * j for j in range(11)], 'tiefstahl', 7) for u in (.03, .5, .97)]; w.pop()
    for k in range(6): a = k * PI / 3 + .5; u = V((C(a), 0, S(a))); bein(w, u * 7.2 + V((0, 5.4, 0)), u * 11.6 + V((0, 8.4, 0)), u * 14.2 + V((0, -7, 0)), .8)
    nut(w, (11.3, .6, -2.4), (11.3, .6, 2.4), .3, 'saft'); return w


def resonator():
    """Resonator, 15 m: ein aufgebrochener Ring aus Horn, in dem eine Linse haengt. Er summt, wenn im Wald Saft steigt. Steht an der Bahn, ersetzt die Steinfiguren."""
    w = Work(7305); w.loft([quer(9, r, r * .86, y, .2) for r, y in ((5.6, -7), (5.0, -.4), (4.2, 1.0), (2.9, 1.9), (2.2, 2.3))], 'panzer2', 0, .1); [bein(w, (C(a) * 2.6, 1.8, S(a) * 2.6), (C(a) * 4.6, 3.1, S(a) * 4.6), (C(a) * 5.6, -4, S(a) * 5.6), .36) for a in (.6, 2.4, 3.9, 5.6)]
    leib(w, [(0, 8.4 + 5.2 * S(a), 5.0 * C(a)) for a in (-1.35 + i * 5.0 / 13 for i in range(14))], lambda t: .55 + .95 * S(PI * min(1, t * .9 + .1)), 15, .8, ('panzer3', 'panzer'), 'tiefenlicht', 1.3, 16)
    w.at(0, 8.4, 0, 0, 0, PI / 2); w.lathe([(0, -.5), (1.5, -.42), (2.2, 0), (1.5, .42), (0, .5)], 'keramik', 40); w.lathe([(2.1, -.2), (2.5, -.12), (2.5, .12), (2.1, .2)], 'blank', 40); w.lathe([(.5, .48), (.7, .5), (.7, .56), (.5, .56)], 'saft', 24); w.lathe([(.5, -.48), (.7, -.5), (.7, -.56), (.5, -.56)], 'saft', 24); w.pop(); [w.tube([(0, 8.4 + 2.4 * S(a), 2.4 * C(a)), (0, 8.4 + 4.6 * S(a), 4.4 * C(a))], .12, 'sehne', 6) for a in (-.6, .7, 1.9, 3.1)]
    rohr(w, [(-.4, 2.2, 1.0), (-1.2, 3.4, 2.4), (-.6, 4.4, 2.8)], .26, 'sehne', 0, 8); return w


def saftkessel():
    """Saftkesselwerk, 27 m hoch, 36 m lang: drei grosse Tanks, von einer Maschine mit acht Beinen umklammert. Sie dickt ein, was die Tuerme liefern. Ein ganzer Betrieb in einem Stueck."""
    w = Work(7307); R = w.r; w.loft([quer(10, r * 1.0, r * 1.25, y, .3) for r, y in ((14.2, -10), (13.0, 0), (11.6, 1.6), (9.8, 2.4))], 'panzer2', 0, .1)
    for x, z, r, h in ((-1.0, -9.0, 3.9, 15), (-2.2, 0, 4.6, 20), (-.6, 9.2, 3.7, 13.5)): tank(w, (x, 2.6 + h / 2, z), (0, 1, 0), r, h - 3, 9); [rohr(w, [(x + C(a) * r, 2.2, z + S(a) * r), (x + C(a) * r * 1.35, h * .4, z + S(a) * r * 1.35), (x + C(a) * r * 1.16, h * .9, z + S(a) * r * 1.16)], .32, 'sehne', 2.6, 9) for a in (.5, 2.4, 4.4)]
    leib(w, [(.4, 19, -17), (-1.2, 23.5, -9), (-2.2, 26.0, 0), (-1.0, 22.4, 9), (.8, 17.6, 16.5)], lambda t: .8 + 2.6 * S(PI * (.06 + .88 * t)) ** .8, 15, .74, ('panzer', 'panzer2', 'panzer'), 'tiefenlicht', 1.8, 24)
    for k, z in enumerate((-12.4, -4.6, 4.6, 12.4)):
        y = 22.5 - .05 * z * z * .6
        for s in (-1, 1): bein(w, (s * 2.2 - .8, y, z * .9), (s * 8.6 - .6, y + 1.8 - .6 * (k % 2), z * 1.04), (s * 11.8, -3, z * 1.12), .95)
    for z, r in ((-9.0, .7), (0, .9), (9.2, .7)): rohr(w, [(-1.4, 20.5 - abs(z) * .22, z), (-.9, 18.6 - abs(z) * .2, z)], r, 'sehne', 0, 12)
    rohr(w, [(2.4, 5, -9), (6.4, 4.0, -6), (6.8, 4.0, 4), (3.2, 5, 9)], .75, 'tiefstahl', 2.2, 14); rohr(w, [(6.6, 4, -1), (9.6, 4.6, -1), (11.6, 2, -1), (12.2, -5, -1)], .7, 'sehne', 1.6, 12, 7, 'tiefstahl')
    for a, b in (((6.4, 2.2, -4), (3.4, 8.4, -2)), ((6.4, 2.2, 3), (3.4, 8.4, 2))): kolben(w, a, b, .46)
    fuehler(w, (.4, 19, -17), (0, .3, -1), 6); fuehler(w, (.8, 17.6, 16.5), (0, .2, 1), 4); w.junk(6, 11, -12, 12, 2.1, 16, ('tiefstahl', 'panzer3', 'panzer'), 1.8); nut(w, (12.3, .9, -6), (12.3, .9, 6), .3, 'saft'); return w


def pulsorgan():
    """Pulsorgan, 22 m: drei Blasebaelge aus Chitin pressen den Fluss durch ein Herz aus Glas. Von hier geht der Takt an alle Filter."""
    w = Work(7309); w.loft([quer(12, r, r, y, 0, 0, 0, lambda a: 1 + .1 * C(a * 3)) for r, y in ((12.6, -9), (11.4, 0), (10.0, 1.5), (7.6, 2.2))], 'panzer2', 0, .1)
    for k in range(3):
        a = k * 2 * PI / 3 + .5; u = V((C(a), 0, S(a))); w.at(*(u * 7.0 + V((0, 2, 0))), 0, 0, 0); h = (15, 12, 13.5)[k]; n = 11; prof = [(1.0, 0)]
        for i in range(n): y = .4 + h * i / n; prof += [(2.6, y), (1.75, y + h / n * .5)]
        prof += [(2.5, h + .4), (1.2, h + 1.2), (0, h + 1.4)]; w.lathe(prof, 'sehne', 30, mod=lambda b, i: 1 + .03 * S(b * 6 + i)); [w.lathe([(2.56, y - .16), (2.9, y - .1), (2.9, y + .1), (2.56, y + .16)], 'tiefstahl', 30) for y in (.4 + h * i / n for i in range(0, n, 2))]; [kolben(w, (C(b) * 3.2, 0, S(b) * 3.2), (C(b) * 3.0, h + .4, S(b) * 3.0), .34, .62) for b in (.3, 2.4, 4.5)]; kranz(w, 3.6, h + .5, .9, .9, 'panzer', 36); w.pop()
        rohr(w, [u * 7.0 + V((0, h + 3.2, 0)), u * 5.6 + V((0, h + 5.4, 0)), u * 2.6 + V((0, 16.5, 0)), u * 1.2 + V((0, 13.4, 0))], .8, 'panzer3', 2, 12)
    w.at(0, 10.4, 0); w.lathe([(0, -3.6), (1.6, -3.0), (2.7, -1.2), (2.9, .4), (2.2, 2.2), (1.0, 3.2), (0, 3.4)], 'saft', 34, mod=lambda a, i: 1 + .07 * C(a * 3 + i * .5)); [w.tube([(C(a) * .6, -4.0, S(a) * .6), (C(a + .3) * 2.5, -2.0, S(a + .3) * 2.5), (C(a + .7) * 3.16, .4, S(a + .7) * 3.16), (C(a + 1.1) * 2.2, 2.5, S(a + 1.1) * 2.2), (C(a + 1.3) * .5, 3.8, S(a + 1.3) * .5)], .22, 'panzer', 8) for a in (i * 2 * PI / 7 for i in range(7))]; w.pop(); w.tube([(0, 1.8, 0), (0, 6.6, 0)], [2.0, 1.1], 'panzer2', 14)
    for k in range(5): a = k * 2 * PI / 5 + 1.0; u = V((C(a), 0, S(a))); bein(w, u * 8.0 + V((0, 1.8, 0)), u * 11.2 + V((0, 4.2, 0)), u * 13.0 + V((0, -5.5, 0)), .6)
    nut(w, (11.0, .7, -2), (11.0, .7, 2), .28, 'saft'); return w


def filterwerk():
    """Filterwerk am Ufer: zwei gegliederte Backen halten das Laufrad (filterrad), dahinter Kiemen, durch die der Fluss geht."""
    w = Work(7311); w.loft([quer(8, r * 1.1, r, y, .39, -2.0) for r, y in ((8.6, -9), (7.8, 0), (6.8, 1.4), (5.0, 2.0))], 'panzer2', 0, .1)
    for s in (-1, 1): leib(w, [(-5.6, 1.0, s * 3.4), (-5.2, 5.6, s * 3.9), (-2.4, 9.0, s * 3.8), (1.0, 8.4, s * 3.4)], lambda t: lerp(1.9, .9, t), 9, .9, ('panzer', 'panzer2'), 'tiefenlicht' if s > 0 else None, .9, 18); kolben(w, (-7.2, .8, s * 2.2), (-4.6, 8.4, s * 2.6), .42); bein(w, (-5.4, 3.4, s * 4.4), (-4.4, 5.6, s * 7.4), (-4.0, -4, s * 8.8), .5)
    for i in range(7): w.slab([(-9.4, 0), (-6.0, .4), (-5.6, 6.6 - .2 * abs(i - 3)), (-8.0, 8.2 - .4 * abs(i - 3)), (-9.8, 4)], .26, ('panzer3', 'panzer')[i % 2], .04, Matrix.Translation((0, 0, -2.7 + i * .9)))
    tank(w, (-3.2, 3.4, 0), (0, 0, 1), 1.3, 4.0); rohr(w, [(-8.6, 7.6, 0), (-7.2, 10.4, 0), (-3.6, 11.0, 0), (-1.6, 9.0, 0)], .5, 'sehne', 1.8, 12, 7, 'tiefstahl'); return w


def seilmast():
    """Spannmast, 9 m: ein Dorn aus Horn in einer Klaue, an ihm laufen die Sehnen ueber die Bahn."""
    w = Work(7313); leib(w, [(0, -3, 0), (-.3, 2, 0), (-.1, 6, 0), (.7, 9.4, 0)], lambda t: lerp(.62, .2, t), 9, 1.0, ('panzer', 'panzer2'), None, .4, 12); [bein(w, (C(a) * .5, 1.6, S(a) * .5), (C(a) * 1.5, 2.3, S(a) * 1.5), (C(a) * 1.9, -2.6, S(a) * 1.9), .17) for a in (.4, 2.5, 4.6)]; put(w, w.lathe([(0, -.36), (.3, -.2), (.34, .1), (0, .4)], 'saft', 14), (.75, 8.7, 0)); return w


def flusslaterne():
    """Leuchte am Ufer, 4,6 m: ein Halm aus Chitin, unter seiner Spitze eine Saftblase."""
    w = Work(7315); leib(w, [(0, -2.4, 0), (-.2, 1, 0), (-.05, 2.9, 0), (.6, 4.1, 0), (1.4, 4.4, 0)], lambda t: lerp(.3, .1, t), 9, 1.0, ('panzer2', 'panzer3'), None, .26, 10); put(w, w.lathe([(0, -.5), (.24, -.32), (.3, 0), (.16, .3), (0, .36)], 'saft', 14), (1.35, 3.86, 0)); [w.tube([(1.35 + C(a) * .1, 4.3, S(a) * .1), (1.35 + C(a) * .36, 3.9, S(a) * .36), (1.35 + C(a) * .2, 3.4, S(a) * .2)], [.06, .05, .02], 'sporn', 5) for a in (0, 2.1, 4.2)]; return w


def flussboot():
    """Schoepfer, 11 m: ein flacher Laeufer, der ueber das Wasser schreitet und Algen abzieht. Vier Ausleger mit Kufen."""
    w = Work(7317); leib(w, [(0, 1.0, -5.4), (0, 1.9, -1.8), (0, 1.8, 2.0), (0, 1.0, 5.2)], lambda t: .2 + 1.25 * S(PI * (.07 + .86 * t)), 9, .6, ('panzer', 'panzer2', 'panzer3'), 'tiefenlicht', .5, 18); tank(w, (0, 2.5, -1.0), (0, 0, 1), .5, 2.2, 3); fuehler(w, (0, 1.2, 5.2), (0, .2, 1), 2)
    for z in (-2.6, 2.4): [(w.tube([(s * .9, 1.6, z), (s * 2.6, 2.3, z * 1.1), (s * 3.6, .3, z * 1.2)], [.24, .18, .12], 'panzer', 8), w.loft([[V((s * 3.6 + a, .1 + b, z * 1.2 + t * 1.5)) for a, b in ((-.3 * q, 0), (0, .24 * q), (.3 * q, 0), (0, -.22 * q))] for t, q in ((-1, .2), (-.5, 1), (.5, 1), (1, .15))], 'sporn', 0, .02)) for s in (-1, 1)]
    return w


# ================================================================ im Kronendach: gezapft wird
def kokon(w, r, h, seed=0, licht=(1, 3)):
    """Kokon statt Lampion: gegliederte Kapsel mit Spalten, steht auf y = 0. Ersetzt `huelle` in canopy.py."""
    leib(w, [(0, 0, 0), (.06 * r, h * .33, 0), (-.05 * r, h * .68, 0), (.08 * r, h, .05 * r)], lambda t: r * (.22 + .8 * S(PI * (.1 + .78 * t)) ** .75), 8, 1.0, ('panzer', 'panzer2', 'panzer3')[seed % 2:seed % 2 + 2], 'saft', .12 * r, 20); w.lathe([(r * .5, -.3), (r * .74, -.1), (r * .7, .5), (r * .4, .7)], 'tiefstahl', 20)


def zapfkapsel():
    """Zapfkapsel, 16 m: ein Leib, hochkant auf fuenf Beinen, sein Bohrer steckt in der Wurzel. Seitlich drei Beutel voll Saft."""
    w = Work(7321); leib(w, [(.2, 4.2, 0), (-.6, 7.4, 0), (-.5, 11.0, 0), (.7, 14.6, 0), (2.4, 15.6, 0)], lambda t: .5 + 2.6 * S(PI * (.1 + .8 * t)) ** .85, 11, .96, ('panzer', 'panzer2', 'panzer'), 'saft', 1.0, 22); [bein(w, (C(a) * 2.0, 6.4, S(a) * 2.0), (C(a) * 4.9, 8.6 + .5 * (k % 2), S(a) * 4.9), (C(a) * 6.4, -6, S(a) * 6.4), .5) for k, a in enumerate((.3, 1.6, 2.8, 4.1, 5.4))]
    w.lathe([(0, -6), (.3, -5), (.7, 0), (1.1, 3.4), (1.5, 4.6)], 'blank', 18, mod=lambda a, i: 1 + .16 * C(a * 3 + i * 1.6)); [tank(w, (C(a) * 3.5, 9.6 - k, S(a) * 3.5), (.1, 1, 0), .85, 2.6, 3) for k, a in enumerate((.95, 2.2, 4.75))]; fuehler(w, (2.4, 15.6, 0), (1, .2, 0), 3); rohr(w, [(-1.2, 12.5, 2.0), (-3.4, 12, 3.0), (-4.4, 7, 3.4), (-4.8, 1, 3.6), (-5, -5, 3.6)], .26, 'sehne', 1.6, 8, 7, 'tiefstahl'); return w


def harzpresse():
    """Harzpresse, 15 m: drei Kolben druecken Harz durch Siebe in stehende Tanks, das Ganze sitzt auf einem gepanzerten Schlitten."""
    w = Work(7323); w.loft([[V((a, y, b)) for a, b in ((-7 * q, -9.4 * q), (5.6 * q, -9.4 * q), (7.6 * q, -6 * q), (7.6 * q, 6 * q), (5.6 * q, 9.4 * q), (-7 * q, 9.4 * q))] for q, y in ((1.06, -5), (1, 0), (.96, 1.1), (.88, 1.6))], 'panzer2', 0, .1)
    for z in (-6, 0, 6): tank(w, (4.0, 5.4, z), (0, 1, 0), 1.6, 5.6, 5); leib(w, [(-5.6, 1.2, z), (-6.2, 6.5, z), (-3.4, 10.8, z), (.8, 11.2, z), (3.4, 9.6, z)], lambda t: lerp(1.5, .75, t), 11, .9, ('panzer', 'panzer2'), 'tiefenlicht' if z == 0 else None, .8, 16); kolben(w, (-3.4, 1.8, z), (-2.4, 9.4, z), .55, .6); rohr(w, [(3.6, 9.6, z), (4.4, 9.4, z), (4.1, 8.0, z)], .5, 'sehne', 0, 10)
    rohr(w, [(1.2, 2.6, -8.4), (1.2, 3.6, -6), (1.2, 3.6, 6), (1.2, 2.6, 8.4)], .8, 'tiefstahl', 2.2, 14); [rohr(w, [(4.0, 2.6, z), (2.4, 2.4, z), (1.2, 3.4, z)], .3, 'sehne', 0, 8) for z in (-6, 0, 6)]; w.junk(-6, 5, -8.6, 8.6, 1.5, 18, ('tiefstahl', 'panzer3', 'panzer'), 1.5); [bein(w, (s * 5.4 - .4, 1.2, z), (s * 8.0, 2.6, z * 1.1), (s * 8.8, -4, z * 1.16), .5) for s in (-1, 1) for z in (-7, 7)]; nut(w, (7.5, .5, -5), (7.5, .5, 5), .24, 'saft'); return w


FLUSS = (brutkapsel, saftturm, resonator, saftkessel, pulsorgan, filterwerk, seilmast, flusslaterne, flussboot)
KRONE = (zapfkapsel, harzpresse)
