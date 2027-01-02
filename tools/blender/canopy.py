# Bauwerke am Kronendach-Ring, in Blender modelliert (Schritt 2OB, 29.12.2026). Alles eigene Entwuerfe.
#
#   blender -b -P tools/blender/canopy.py -- src/assets/kits/canopy.json [--only kernturm,windwurf] [--bild /ordner]
#
# Die Harzleute: Ein Sturm hat vor Generationen die groessten Baeume dieses Walds gebrochen. Seitdem zapfen sie die Stuempfe an, in denen das Harz weiter steigt,
# kochen es in Kupferkesseln und fuellen damit Lampen und Tanks. Sie wohnen in den getrockneten Huellen einer Riesenfrucht. Bernstein, Kupfer, Bruchholz und
# Baumpilze, kein behauener Stein: der gehoert an den Dschungelfluss (baroonda.py).
# Werkzeuge und Format wie in tatooine.py. Danach immer: node tools/blender/pack.mjs src/assets/kits/canopy.json und npm run build.
import base64, json, math, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import tatooine as T
import baroonda as B
from tatooine import Euler, Matrix, PI, V, Work, ngon
from ando import SIDE, UPX, bogen, gewoelbe, put
from baroonda import lamellen, lianen, moos, polster, ranke

# Neue Stoffe nur hinten anfuegen: Rinde, Splintholz, Kernholz, Harz (leuchtet), Fruchthuelle, Baumpilz oben und unten, Sinter, stilles Wasser
T.MATS += [('rinde', 0x4a3c30, .95, 0, 0), ('rinde2', 0x65543f, .94, 0, 0), ('splint', 0xb58a58, .86, 0, 0), ('kern', 0x7a4527, .84, 0, 0), ('harz', 0xff9126, 1, 4, 0), ('huelle', 0xb9783c, .74, 3, 0), ('huelle2', 0x96602f, .76, 3, 0), ('pilz', 0xb89468, .8, 0, 0), ('pilz2', 0xd9c7a2, .88, 0, 0), ('sinter', 0xc7b893, .62, 2, 0), ('becken', 0x24453f, .1, 1, 0)]
# Drei Stoffe kamen in baroonda.py erst spaeter dazu. Sie stehen hier am Ende, sonst zeigen die fertigen Teile dieses Bausatzes auf falsche Stoffe (2OE, 31.12.2026)
SPAET = [m for m in T.MATS if m[0] in ('teller', 'teller2', 'bluete')]; NEU = [m for m in T.MATS if m[0] in ('hut', 'hut2', 'stiel', 'lamelle') or m[1] == 0x5f8f84]; T.MATS[:] = [m for m in T.MATS if m not in SPAET + NEU] + SPAET + NEU; B.arten()
T.MI.update({m[0]: i for i, m in enumerate(T.MATS)})
MX = lambda rx=0, ry=0, rz=0: Euler((rx, ry, rz), 'YXZ').to_matrix().to_4x4()


def borke(seed, wurzeln, tief=.05, brett=.75, fall=5.2):
    """Verformung eines Stamms: Brettwurzeln am Fuss, darueber laengs gefurchte Rinde. Liefert mod(Winkel, Hoehe)."""
    R = __import__('random').Random(seed); arme = [(k * 2 * PI / wurzeln + R.uniform(-.2, .2), R.uniform(.7, 1.25), R.uniform(.13, .22)) for k in range(wurzeln)]; p = [R.uniform(0, 6) for _ in range(5)]
    def mod(a, y):
        w = 0
        for a0, s, b in arme: d = math.atan2(math.sin(a - a0), math.cos(a - a0)); w += s * math.exp(-(d / b) ** 2)
        lang = a * 21 + 1.6 * math.sin(y * .19 + p[0]) + .8 * math.sin(y * .47 + a * 3 + p[1]); furche = abs(math.sin(lang)) ** .6 * .62 + abs(math.sin(a * 47 + 1.1 * math.sin(y * .33 + p[2]))) * .38
        return 1 + brett * w * math.exp(-max(0, y) / fall) + tief * (furche - .62) + .045 * math.sin(a * 2 + p[3]) + .03 * math.sin(a * 3 + y * .12 + p[4])
    return mod


def stamm(w, r, y0, y1, seed, wurzeln=9, n=150, schritt=.9, mat='rinde', **k):
    ys = [y0 + (y1 - y0) * i / max(1, round((y1 - y0) / schritt)) for i in range(round((y1 - y0) / schritt) + 1)]; m = borke(seed, wurzeln, **k); w.lathe([(r(y), y) for y in ys], mat, n, mod=lambda a, i: m(a, ys[i])); return m


def splitter(w, r, y, m, n, lo, hi, dick=1.5):
    """Bruchkante: aufrechte Spaene, aussen Rinde, innen helles Holz, keiner gleich hoch."""
    R = w.r
    for k in range(n):
        a = k * 2 * PI / n + R.uniform(-.06, .06); b = 2 * PI / n * R.uniform(.52, .74); h = R.uniform(lo, hi) * (1 if k % 4 else 1.35); rr = r * m(a, y); neig = R.uniform(-.09, .05); secs = []
        for t, e in ((-.18, 1), (0, 1), (.4, .84), (.75, .5), (1, .1)): q = rr + neig * h * max(0, t) * 3; secs.append([(math.cos(a + u * b * e) * (q + d), y + h * t + .3 * h * u * t, math.sin(a + u * b * e) * (q + d)) for u, d in ((-1, .05), (-.33, .16), (.33, .16), (1, .05), (.6, -dick * (.3 + .7 * e)), (-.6, -dick * (.3 + .7 * e)))])
        w.loft(secs, ('splint', 'rinde2', 'splint', 'kern')[k % 4], 0, 0)


def baumpilz(w, r, dick, breit=PI * .92, seed=0, oben='pilz', saum=True):
    """Konsolenpilz, lokal am Ursprung nach +x gewachsen: Zuwachsringe obenauf, helle Unterseite, wulstiger Rand."""
    n = 26; ph = seed * 1.7; rand = lambda u: r * (.86 + .14 * math.cos(u * breit)) * (1 + .05 * math.sin(u * 9 + ph) + .03 * math.sin(u * 21 + ph * 2)); ring = lambda e, y: [(math.cos(u * breit) * rand(u) * e, y + .05 * dick * math.sin(u * 7 + ph), math.sin(u * breit) * rand(u) * e) for u in ((k / n - .5) * 1.0 for k in range(n + 1))]
    top = [ring(e, y * dick) for e, y in ((.04, .62), (.3, .6), (.34, .54), (.55, .5), (.59, .43), (.78, .37), (.82, .3), (.95, .17), (1, 0))]; unt = [ring(e, y * dick) for e, y in ((1, 0), (.97, -.12), (.7, -.34), (.35, -.62), (.04, -.86))]
    for g, m in ((top, oben), (unt, 'pilz2')):
        for a, b in zip(g, g[1:]): pass
        bm = __import__('bmesh').new(); v = [[bm.verts.new(p) for p in c] for c in g]
        for a, b in zip(v, v[1:]):
            for k in range(n): bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
        w.add(bm, m, 0)
    if saum: w.tube([V(p) + V((0, .02, 0)) for p in ring(.985, .02 * dick)], .07 * dick + .03, 'pilz2', 7)


def tropfen(w, x, y, z, k=1.0, seil=1.0):
    """Harzlampe: ein grosser Tropfen in einer Kupferkralle."""
    w.rope((x, y + seil + .42 * k, z), (x, y + .42 * k, z), 0, .03, 'rubber', 3); put(w, w.lathe([(0, .5), (.12, .44), (.2, .26), (.17, .2)], 'kupfer', 14), (x, y, z), Matrix.Scale(k, 4)); put(w, w.lathe([(.12, .28), (.25, .02), (.34, -.28), (.3, -.54), (.15, -.7), (0, -.74)], 'harz', 16), (x, y, z), Matrix.Scale(k, 4))
    for a in range(3): c, s = math.cos(a * 2.094), math.sin(a * 2.094); w.tube([(x + c * .2 * k, y + .22 * k, z + s * .2 * k), (x + c * .4 * k, y - .22 * k, z + s * .4 * k), (x + c * .24 * k, y - .64 * k, z + s * .24 * k)], .028 * k, 'kupfer', 5)


def gelaender(w, pts, h=1.15):
    pts = [V(p) for p in pts]
    for p in pts: w.tube([p, p + V((.03, h * .5, 0)), p + V((0, h, 0))], [.07, .055, .05], 'bleich', 6)
    for y in (.55, 1.0): [w.rope(a + V((0, h * y, 0)), b + V((0, h * y, 0)), .09, .032, 'wurzel2', 6) for a, b in zip(pts, pts[1:])]


def huelle(w, r, h, seed, offen=(0,), licht=(2, 5, 7), n=10):
    """Die getrocknete Huelle einer Frucht: Rippen, dazwischen eingefallene Haut mit Adern. Durch die duennen Felder scheint das Licht von innen. Fuss im Ursprung."""
    R = w.r; prof = lambda t: r * (math.sin(PI * min(1, .06 + .94 * t) ** .82) ** .78 + .05); lean = lambda t: .32 * r * math.sin(t * 2.2 + seed) * t
    q = lambda a, t, e=1.0: V((math.cos(a) * prof(t) * e + lean(t), h * t, math.sin(a) * prof(t) * e)); T1 = [i / 16 for i in range(17)]
    for k in range(n):
        a, b = k * 2 * PI / n, (k + 1) * 2 * PI / n; w.tube([q(a, t, 1.015) for t in T1], [.17 - .07 * t for t in T1], 'huelle2', 7)
        if k in offen: ts = [t for t in T1 if t >= .5]
        else: ts = T1
        def feld(e0, e1, mat, d): w.loft([[q(a + (b - a) * u, t, 1 - .1 * math.sin(PI * u) * math.sin(PI * t) - d) for u in (e0, e0 + (e1 - e0) * .33, e0 + (e1 - e0) * .67, e1)] + [q(a + (b - a) * u, t, 1 - .1 * math.sin(PI * u) * math.sin(PI * t) - d - .025) for u in (e1, e0 + (e1 - e0) * .5, e0)] for t in ts], mat, 0, 0)
        feld(0, 1, 'harz' if k in licht else ('huelle', 'huelle2')[k % 2], .03 if k in licht else 0)
        for u, t0 in ((.5, .08), (.26, .3), (.74, .3)): w.tube([q(a + (b - a) * (u + .06 * math.sin(t * 9 + k)), t, 1 - .1 * math.sin(PI * u) * math.sin(PI * t) + .008) for t in T1 if t >= max(t0, ts[0])], .045, 'huelle2', 5)
        for t in (.22, .36, .5, .64, .78):
            if t >= ts[0]: w.tube([q(a + (b - a) * u, t + .03 * math.sin(u * PI), 1 - .1 * math.sin(PI * u) * math.sin(PI * t) + .006) for u in (0, .25, .5, .75, 1)], .035, 'huelle2', 5)
    for k in range(n): a = (k + .5) * 2 * PI / n; w.tube([q(a, .02), q(a, .0) + V((math.cos(a) * .5, -.5, math.sin(a) * .5)), q(a, 0) + V((math.cos(a) * 1.2, -.75 - R.uniform(0, .3), math.sin(a) * 1.2))], [.12, .09, .02], 'huelle2', 6)
    return q


def kernturm():
    """Kernturm, 52 m: der hohle Stumpf eines Riesen. Eine Zapfrinne aus Kupfer laeuft um ihn herum, auf Baumpilzen liegen Terrassen, oben kocht das Harz in einem Kessel."""
    w = Work(2203); R = w.r; r = lambda y: 9.4 - 2.6 * max(0, y / 42) ** .85; m = stamm(w, r, -9, 38, 5, 10, 170, .85, brett=.62, tief=.06); ob = 38
    w.lathe([(r(ob) - 1.5, ob + .2), (r(ob) - 1.7, ob - 4), (.1, ob - 4.6)], 'kern', 48); w.lathe([(r(ob) - 1.8, ob - 3.2), (.05, ob - 3.1)], 'harz', 40); splitter(w, r(ob), ob - .3, m, 30, 3.4, 9.5, 1.6)
    n = 170; wend = lambda i: (i / n * 3.4 * 2 * PI + .9, 4 + 32 * i / n); pts = []
    for i in range(n + 1): a, y = wend(i); e = r(y) * m(a, y) + .32; pts.append(V((math.cos(a) * e, y, math.sin(a) * e)))
    w.tube(pts, .19, 'kupfer', 9); w.tube([p + V((0, .42, 0)) for p in pts], .1, 'dark', 6)
    for i in range(6, n, 9): p = pts[i]; o = V((p.x, 0, p.z)).normalized(); put(w, w.lathe([(.1, -1.0), (.42, -.92), (.52, -.3), (.46, -.26), (.36, -.7), (0, -.74)], ('kupfer', 'patina')[i % 2], 16), p + o * .5); put(w, w.lathe([(.38, -.5), (0, -.46)], 'harz', 14), p + o * .5); w.tube([p + V((0, .3, 0)), p + o * .42 + V((0, .1, 0)), p + o * .5 + V((0, -.24, 0))], .06, 'kupfer', 6)
    for j, (a, y, rr) in enumerate(((.15, 9.5, 8.2), (1.35, 15.6, 6.6), (-1.1, 18.4, 7.2), (2.6, 12.5, 6.4), (.5, 25.2, 6.2), (-2.2, 26.5, 5.6), (3.5, 21, 5.4))):
        e = r(y) * m(a, y) - 1.0; w.at(math.cos(a) * e, y, math.sin(a) * e, 0, -a, 0); baumpilz(w, rr, 1.9, seed=j + 2); gelaender(w, [(math.cos(u) * (rr * .8 + 0), .5, math.sin(u) * rr * .8) for u in (q * .3 for q in range(-4, 5))])
        if j in (0, 2, 4): w.at(rr * .36, .85, (-1) ** j * rr * .18, 0, .4 * j, 0, .42); huelle(w, 3.4, 8.2, j, (0,), (1, 3, 6, 8)); w.pop()
        else: [w.box(.9, .8 + .3 * q, .9, rr * .3 + .5 * q, 1.1, -1.4 + 1.3 * q, ('bohle', 'kupfer', 'bleich')[q], .06, 0, .4 * q) for q in range(3)]; put(w, w.lathe([(.5, 0), (.6, .2), (.6, 1.0), (.5, 1.2), (0, 1.22)], 'kupfer', 18), (rr * .5, .8, 1.4))
        tropfen(w, rr * .82, -.9, 0, 1.5, .7); w.pop(); lianen(w, (math.cos(a) * (e + rr * .6), y - .6, math.sin(a) * (e + rr * .6)), (math.cos(a + .3) * (e + rr * .5), y - .6, math.sin(a + .3) * (e + rr * .5)), 5, 2, 7)
    for k, (a, y) in enumerate(((.55, 6.4), (-.6, 7.4), (-.35, 13.8), (.85, 20), (-.75, 24), (.1, 31), (2.0, 19), (2.9, 28), (4.1, 14), (4.5, 30), (1.4, 29.5))):  # runde Fenster
        e = r(y) * m(a, y); w.at(math.cos(a) * e, y, math.sin(a) * e, 0, -a, 0); q = SIDE @ Matrix(); put(w, w.lathe([(.98, -.2), (1.12, 0), (.98, .22), (.8, .2), (.8, -.2)], 'kupfer', 26), (.05, 0, 0), MX(0, 0, -PI / 2)); put(w, w.lathe([(.84, .02), (0, .04)], 'warm', 22), (.05, 0, 0), MX(0, 0, -PI / 2)); [w.beam((.12, -.8, 0), (.12, .8, 0), .09, .09, 'kupfer', .02), w.beam((.12, 0, -.8), (.12, 0, .8), .09, .09, 'kupfer', .02)]; w.pop()
    a = 0; e = r(2.5) * m(a, 2.5) + .2; w.at(e, 0, 0); w.lathe([(3.3, -.2), (3.5, .2), (3.2, .9)], 'kupfer', 26, -PI / 2, PI / 2); w.box(1.4, 5.2, 3.4, -.5, 2.4, 0, 'dark', .1); w.box(.9, 4.4, 2.4, .05, 2.2, 0, 'warm', .08)
    for s in (-1, 1): w.tube([(.7, -1, s * 1.9), (.8, 2.8, s * 1.9), (.7, 4.9, s * 1.2), (.7, 5.6, 0)], .3, 'kupfer', 10); tropfen(w, 1.9, 3.9, s * 2.8, 1.8, 1.1); w.tube([(.2, 5.1, s * 2.8), (1.9, 5.5, s * 2.8)], .1, 'kupfer', 7)
    for i in range(6): w.box(1.6, .7, 5.4 + .5 * i, 1.6 + 1.35 * i, -.5 - .55 * i, 0, ('splint', 'bleich')[i % 2], .1, 0, R.uniform(-.05, .05))
    w.pop(); w.at(0, ob + 1.4, 0)  # der Kessel ueber der Hoehlung
    for k in range(6): a = k * PI / 3 + .3; w.tube([(math.cos(a) * 5.6, -3, math.sin(a) * 5.6), (math.cos(a) * 4.6, 3.6, math.sin(a) * 4.6), (math.cos(a) * 2.9, 6.6, math.sin(a) * 2.9)], .28, 'patina', 9)
    w.lathe([(0, 1.6), (2.0, 1.9), (3.0, 3.1), (3.2, 4.8), (3.25, 5.0), (3.1, 6.4), (2.2, 8.1), (.9, 9.2), (.62, 10.2)], 'kupfer', 44); [w.lathe([(rr, y - .16), (rr + .16, y), (rr, y + .16)], 'patina', 44) for rr, y in ((3.1, 3.4), (3.24, 5), (2.9, 6.9))]
    w.tube(bogen((0, 10, 0), (0, 13.6, 0), (3.4, 14.6, 0), (6.0, 9.4, 0), 14) + [V((6.6, 5, .1)), V((6.9, 0, .2))], [.6 - .018 * i for i in range(17)], 'kupfer', 14); [tropfen(w, math.cos(a) * 3.9, 2.6, math.sin(a) * 3.9, 1.5, .8) for a in (1.2, 3.1, 4.9)]
    w.pop(); [moos(w, math.cos(a) * (r(1) * m(a, 1) - .5), 1.2 + .5 * R.random(), math.sin(a) * (r(1) * m(a, 1) - .5), 1.6, 1.1, .5) for a in (k * .52 for k in range(12))]; return w


def windwurf():
    """Windwurf, 92 m: ein gestuerzter Riese liegt quer ueber der Bahn auf zwei Stuempfen. Obenauf ein Steg mit Haeusern, darunter Lampen. Bahn laeuft entlang z, 24 m Luft darunter."""
    w = Work(2207); R = w.r; Y = 29.5; L = 47
    for s in (-1, 1):
        w.at(s * 41, 0, 0); m = stamm(w, lambda y: 5.9 - .04 * max(0, y), -14, 25, 11 + s, 8, 110, 1.0, brett=.6, fall=4.6); splitter(w, 4.9, 24.6, m, 17, 2.0, 5.2, 1.2); w.lathe([(4.6, 24.9), (0, 24.6)], 'kern', 28); [moos(w, math.cos(a) * 5.2, .6, math.sin(a) * 5.2, 1.6, 1.2, .5) for a in (.3, 1.7, 3.2, 4.8)]; lianen(w, (-s * 4.6, 23, -3), (-s * 4.6, 23, 3), 9, 3, 13); w.pop()
    m = borke(31, 1, .06, 0); n = 104; bogen_y = lambda x: Y + 1.5 * math.cos(x / L * 1.45) - .9; rr = lambda x: 4.5 - .012 * (x + L) + .25 * math.sin(x * .11)
    w.loft([[(x, bogen_y(x) + math.cos(a) * rr(x) * m(a, x * 1.0), math.sin(a) * rr(x) * m(a, x)) for a in (k * 2 * PI / 84 for k in range(84))] for x in (-L + 2 * L * i / n for i in range(n + 1))], 'rinde', 0, 0, tints=('rinde',))
    w.at(L, bogen_y(L), 0, 0, 0, -PI / 2); splitter(w, rr(L), -.4, m, 22, 2.4, 7.5, 1.4); w.lathe([(rr(L) - 1.2, .2), (rr(L) - 1.5, -5), (0, -5.4)], 'kern', 36); w.pop()
    w.at(-L, bogen_y(-L), 0)  # der Wurzelteller steht auf
    put(w, w.lathe([(0, 1.2), (4.0, .9), (6.2, .2), (6.6, -.5), (4.2, -1.1), (0, -1.3)], 'soot', 34, mod=lambda a, i: 1 + .12 * math.sin(a * 5) + .07 * math.sin(a * 11)), (-.6, 0, 0), MX(0, 0, PI / 2))
    for k in range(26): a = k * 2 * PI / 26 + R.uniform(-.1, .1); l = R.uniform(6.5, 11.5); ranke(w, [(.4, math.cos(a) * 2.6, math.sin(a) * 2.6), (-1.0, math.cos(a) * 5.0, math.sin(a) * 5.0), (-1.6 + R.uniform(-1.2, 1), math.cos(a + .1) * l * .82, math.sin(a + .1) * l * .82), (-2.0 + R.uniform(-2.4, 1.4), math.cos(a + .2) * l, math.sin(a + .2) * l)], .62, .1, ('wurzel', 'wurzel2', 'rinde2')[k % 3], 9, .3)
    w.pop(); X = [-33 + 2.2 * i for i in range(31)]
    for i, x in enumerate(X): w.box(1.9, .16, 3.0, x, bogen_y(x) + rr(x) + .32, R.uniform(-.06, .06), ('bohle', 'bleich', 'splint')[i % 3], .03, 0, R.uniform(-.04, .04), 0)
    for s in (-1, 1): gelaender(w, [(x, bogen_y(x) + rr(x) + .3, s * 1.5) for x in X[::2]])
    for x, k, s in ((-22, 1.0, 0), (-3, .84, 3), (17, 1.08, 6)): w.at(x, bogen_y(x) + rr(x) + .5, 0, 0, PI / 2 if s != 3 else -PI / 2, 0, k); huelle(w, 3.2, 8.2, s, (0,), (1, 3, 6, 8)); w.pop()
    for x in range(-26, 30, 8): z = 2.6 * (-1) ** (x // 8); tropfen(w, x, bogen_y(x) - rr(x) - 2.6 + .5 * math.sin(x), z, 2.6, 2.2)
    for x in range(-34, 36, 5): lianen(w, (x - 2, bogen_y(x) - rr(x) * .7, -3), (x + 2, bogen_y(x) - rr(x) * .7, 3), 4, 1.5, 6.5); moos(w, x + R.uniform(-1, 1), bogen_y(x) + rr(x) * .94, R.uniform(-2.6, 2.6), 2.2, 1.0, .35)
    for j, (x, s) in enumerate(((-30, 1), (-12, -1), (8, 1), (26, -1), (33, 1))): w.at(x, bogen_y(x) - .6, s * rr(x) * .95, 0, -s * PI / 2, 0); baumpilz(w, 3.0 - .2 * j, 1.0, seed=j); w.pop()
    return w


def lampionhaus():
    """Lampionhaus, 17 m: Wohnhuelle auf einem Stelzfuss aus drei verwachsenen Staemmen, mit Rundsteg, Leiter und Kupferschlot."""
    w = Work(2213); R = w.r; Y = 6.2
    for k in range(3): a = k * 2.094 + .5; ranke(w, [(math.cos(a) * 4.6, -8, math.sin(a) * 4.6), (math.cos(a) * 3.4, -.5, math.sin(a) * 3.4), (math.cos(a + .5) * 1.5, 3.2, math.sin(a + .5) * 1.5), (math.cos(a + 1.0) * 2.2, Y - .4, math.sin(a + 1.0) * 2.2), (math.cos(a + 1.1) * 4.4, Y - .1, math.sin(a + 1.1) * 4.4)], .95, .3, ('rinde', 'rinde2', 'rinde')[k], 14, .1, .12)
    for i in range(30): a = i * 2 * PI / 30; w.loft([[(math.cos(a + u) * q, Y + y, math.sin(a + u) * q) for u, q in ((-.085, 2.2), (.085, 2.2), (.098, 5.7 + .2 * math.sin(i * 2.3)), (-.098, 5.7 + .2 * math.sin(i * 2.3)))] for y in (0, .17)], ('bohle', 'bleich', 'splint')[i % 3], 0, .03)
    [w.lathe([(q, Y - .5), (q + .22, Y - .42), (q + .22, Y - .04), (q, Y)], 'rinde2', 40) for q in (2.6, 4.9)]; gelaender(w, [(math.cos(a) * 5.4, Y + .16, math.sin(a) * 5.4) for a in (.42 + i * .34 for i in range(17))]); w.at(0, Y + .7, 0); huelle(w, 4.0, 9.6, 1, (0,), (2, 4, 7, 9)); w.pop()
    w.tube([(1.0, Y + 8, 1.6), (1.1, Y + 10.6, 1.8), (.7, Y + 11.6, 1.9)], .24, 'kupfer', 11); put(w, w.lathe([(.5, 0), (.56, .12), (.1, .56)], 'patina', 16), (.7, Y + 11.7, 1.9)); w.tube([(0, Y + 10.2, 0), (.5, Y + 11.4, .2), (1.6, Y + 12.2, .4), (2.6, Y + 11.6, .5)], [.2, .17, .12, .05], 'huelle2', 8); tropfen(w, 2.6, Y + 10.8, .5, 1.3, .5)
    for s in (-.42, .42): w.tube([(6.6, -1, s), (5.9, Y * .5, s), (5.6, Y + 1.0, s)], .075, 'bleich', 6)
    [w.beam((6.5 - .13 * i, .2 + .62 * i, -.45), (6.5 - .13 * i, .2 + .62 * i, .45), .07, .07, 'splint', .01) for i in range(10)]; [tropfen(w, math.cos(a) * 5.2, Y - 1.3, math.sin(a) * 5.2, 1.2, .8) for a in (1.0, 2.6, 4.2, 5.4)]
    for a, q in ((2.2, 0), (2.7, 1), (3.7, 2)): put(w, w.lathe([(.42, 0), (.5, .16), (.5, .8), (.42, .96), (0, .98)], ('kupfer', 'patina', 'bohle')[q], 16), (math.cos(a) * 4.8, Y + .17, math.sin(a) * 4.8))
    for k in range(5): moos(w, math.cos(k * 1.3) * 3.4, .1, math.sin(k * 1.3) * 3.4, 1.2, .9, .3)
    lianen(w, (-3, Y - .5, -4), (-3, Y - .5, 4), 8, 1.5, 4.5); return w


def harzwerk():
    """Harzwerk, 12 m: Siedekessel mit Schwanenhals, Kuehlschlange, drei Tanks voll Harz in Kupferkaefigen, Holzstapel und Kran. Die Schauseite blickt nach +x."""
    w = Work(2221); R = w.r
    for i in range(13): w.tube([(-7, .1, -8.4 + 1.4 * i), (0, .2, -8.4 + 1.4 * i), (7, .1, -8.4 + 1.4 * i)], .62, ('rinde', 'rinde2')[i % 2], 11)
    for x in (-6.4, 6.4): w.tube([(x, -3, -8.6), (x, -.6, -8.8), (x, -.5, 8.8), (x, -3, 8.6)], .7, 'rinde', 10)
    w.at(-1.6, .8, -3.4); w.lathe([(2.9, 0), (3.1, .4), (3.0, 2.2), (2.7, 2.5)], 'lehm2', 34, mod=lambda a, i: 1 + .025 * math.sin(a * 17)); w.box(1.2, 1.5, 1.7, 2.6, 1.1, 0, 'dark', .2); w.box(.6, 1.0, 1.2, 2.95, .95, 0, 'harz', .1); w.lathe([(2.4, 2.3), (2.75, 3.4), (2.7, 5.2), (2.2, 6.6), (1.2, 7.6), (.62, 8.0), (.55, 9.0)], 'kupfer', 44); [w.lathe([(q, y - .13), (q + .15, y), (q, y + .13)], 'patina', 44) for q, y in ((2.62, 3.0), (2.72, 5.3), (2.1, 6.75))]
    for a in range(18): c, s = math.cos(a * PI / 9), math.sin(a * PI / 9); put(w, w.lathe([(.1, 0), (.1, .06), (0, .12)], 'patina', 7), (c * 2.8, 4.3, s * 2.8), MX(0, 0, -PI / 2) @ Matrix())
    w.tube(bogen((0, 9, 0), (0, 12.2, 0), (0, 12.4, 4.6), (0, 8.6, 6.4), 16) + [V((0, 6.6, 6.7))], .42, 'kupfer', 13); w.pop()
    w.at(-1.6, .8, 3.3); w.lathe([(1.9, 0), (2.05, .3), (2.05, 5.0), (1.9, 5.3)], 'bohle', 30, mod=lambda a, i: 1 + .012 * math.sin(a * 30)); [w.lathe([(2.08, y), (2.16, y + .14), (2.08, y + .28)], 'patina', 30) for y in (.7, 2.6, 4.5)]; w.tube([(math.cos(a) * 1.35, 5.2 + .1 * a, math.sin(a) * 1.35) for a in (i * .4 for i in range(26))], .15, 'kupfer', 8); w.tube([(2.0, .9, 0), (3.2, .9, 0), (3.6, .3, .2)], .16, 'kupfer', 9); w.pop()
    for k, z in enumerate((-5.6, -1.2, 3.4)):  # Tanks
        h = 4.6 + .7 * (k % 2); w.at(4.6, .8, z); w.lathe([(1.35, 0), (1.5, .16), (1.5, .6), (1.3, .7)], 'kupfer', 30); w.lathe([(1.18, .6), (1.22, 1.0), (1.22, h - .4), (1.18, h)], 'harz', 30); w.lathe([(1.3, h - .1), (1.5, h), (1.5, h + .4), (.9, h + 1.0), (.3, h + 1.2), (.3, h + 1.7), (0, h + 1.72)], 'patina', 30)
        for a in range(8): c, s = math.cos(a * PI / 4) * 1.36, math.sin(a * PI / 4) * 1.36; w.tube([(c, .5, s), (c * 1.03, h * .5, s * 1.03), (c, h + .1, s)], .07, 'kupfer', 6)
        [w.lathe([(1.36, y - .06), (1.44, y), (1.36, y + .06)], 'kupfer', 30) for y in (h * .35, h * .68)]; w.tube([(0, h + 1.6, 0), (-1.4, h + 1.9, 0), (-3.0, h + .9, .2 * z)], .11, 'kupfer', 7); w.pop()
    for i in range(9): q = i % 4; w.at(-5.6 + 1.1 * (i // 4) * .5, 1.2 + .95 * (i // 4), 5.4 + q * .98 + .45 * (i // 4), PI / 2 * 0, 0, 0); w.tube([(-1.6, 0, 0), (0, .04, 0), (1.7, 0, 0)], .46, ('rinde2', 'rinde')[i % 2], 11); [put(w, w.lathe([(.42, .02), (0, .03)], 'splint', 12), (x, 0, 0), MX(0, 0, -PI / 2 if x > 0 else PI / 2)) for x in (-1.6, 1.7)]; w.pop()
    w.tube([(-5.8, .6, -7.4), (-5.6, 6, -7.4), (-5.2, 9.6, -7.2)], [.42, .34, .28], 'rinde2', 12); w.beam((-5.3, 9.4, -7.2), (3.6, 10.4, -7.0), .3, .3, 'bohle', .05); w.rope((-5.2, 9.9, -7.2), (1.8, 10.3, -7), .1, .05, 'rubber', 6); w.rope((3.2, 10.3, -7), (3.2, 5.6, -7), 0, .05, 'rubber', 4); put(w, w.lathe([(.5, 0), (.75, .2), (.8, 1.1), (.7, 1.15), (.62, .3), (0, .24)], 'kupfer', 18), (3.2, 4.3, -7))
    [tropfen(w, *p, 1.7, .6) for p in ((3.4, 8.7, -7), (6.2, 5.4, 1.1), (-4.4, 8.2, -7.1))]; [w.box(1.0, .9, 1.2, x, 1.2 + y, z, m, .06, 0, t) for x, y, z, m, t in ((2, 0, 7.2, 'bohle', .3), (3.2, 0, 7.6, 'bleich', -.2), (2.5, .92, 7.3, 'bohle', .7))]; return w


def windbruch():
    """Windbruch, 38 m: hohler Stamm am Boden, ein Ende zersplittert, am anderen der Wurzelteller. Moos und Baumpilze haben ihn uebernommen."""
    w = Work(2237); R = w.r; m = borke(41, 1, .07, 0); L = 17; rr = lambda x: 3.5 - .018 * (x + L) + .2 * math.sin(x * .23); yy = lambda x: 2.3 + .012 * (x + L)
    w.loft([[(x, yy(x) + math.cos(a) * rr(x) * m(a, x), .6 * math.sin(x * .1) + math.sin(a) * rr(x) * m(a, x)) for a in (k * 2 * PI / 78 for k in range(78))] for x in (-L + 2 * L * i / 44 for i in range(45))], 'rinde', 0, 0, tints=('rinde',)); w.at(L, yy(L), .6 * math.sin(L * .1), 0, 0, -PI / 2); splitter(w, rr(L), -.3, m, 18, 1.8, 6.2, 1.2); w.lathe([(rr(L) - .9, .2), (rr(L) - 1.1, -7), (0, -7.4)], 'kern', 32); w.pop(); w.at(-L, yy(-L), 0)
    put(w, w.lathe([(0, .9), (3.4, .7), (5.2, .1), (5.4, -.4), (3.4, -.9), (0, -1.0)], 'soot', 30, mod=lambda a, i: 1 + .13 * math.sin(a * 5 + 1) + .07 * math.sin(a * 12)), (-.5, .8, 0), MX(0, 0, PI / 2))
    for k in range(22): a = k * 2 * PI / 22 + R.uniform(-.1, .1); l = R.uniform(5, 9.2); ranke(w, [(.3, .8 + math.cos(a) * 2.2, math.sin(a) * 2.2), (-.8, .8 + math.cos(a) * 4.2, math.sin(a) * 4.2), (-1.4 + R.uniform(-1, .8), .8 + math.cos(a + .1) * l * .82, math.sin(a + .1) * l * .82), (-1.8 + R.uniform(-2, 1), .8 + math.cos(a + .2) * l, math.sin(a + .2) * l)], .5, .08, ('wurzel', 'wurzel2', 'rinde2')[k % 3], 8, .25)
    w.pop(); [moos(w, x + R.uniform(-.8, .8), yy(x) + rr(x) * .92, R.uniform(-1.9, 1.9), R.uniform(1.2, 2.4), R.uniform(.7, 1.3), .4) for x in range(-14, 16, 2)]
    for j in range(9): x = -13 + 3.2 * j; s = (-1) ** j; a = R.uniform(.7, 1.3); w.at(x, yy(x) + math.cos(a) * rr(x), s * math.sin(a) * rr(x) * .97, 0, -s * PI / 2, 0); baumpilz(w, R.uniform(1.0, 2.1), .7, seed=j, oben=('pilz', 'huelle')[j % 3 == 1]); w.pop()
    lianen(w, (-12, yy(0) + 1, 3.2), (13, yy(0) + 1, 3.2), 12, 1, 3); return w


def stumpf():
    """Stumpf, 26 m: ein Riese, vom Sturm gebrochen. Hohl, offen auf einer Seite, innen glimmt frisches Harz."""
    w = Work(2239); R = w.r; r = lambda y: 6.6 - .1 * max(0, y); m = stamm(w, r, -9, 18, 61, 9, 130, .85, brett=.7, tief=.07, fall=4.4); splitter(w, r(18), 17.7, m, 21, 2.6, 9, 1.4); w.lathe([(r(18) - 1.3, 18.2), (r(18) - 1.5, 13), (0, 12.6)], 'kern', 36)
    for k in range(7):  # Zapfstellen: blanke Kerben mit Harz und Becher
        a = -1.3 + .44 * k; y = 5.2 + 1.3 * (k % 3); e = r(y) * m(a, y); w.at(math.cos(a) * e, y, math.sin(a) * e, 0, -a, 0); [w.beam((.06, .2 + .5 * i, s * (.9 - .05 * i)), (.12, -.4 + .5 * i, 0), .12, .16, 'splint', .02) for i in range(4) for s in (-1, 1)]; w.tube([(.16, 1.6, 0), (.2, .2, 0), (.22, -.7, 0)], [.05, .09, .14], 'harz', 8); put(w, w.lathe([(.1, -.6), (.34, -.55), (.44, 0), (.38, 0), (.28, -.4), (0, -.42)], 'kupfer', 14), (.45, -.9, 0)); w.pop()
    for j, (a, y, q) in enumerate(((2.0, 6, 4.4), (2.5, 9.2, 3.4), (1.6, 11.8, 2.8), (3.4, 5, 3.6), (4.2, 10, 3.0), (-1.6, 13, 2.6))): e = r(y) * m(a, y) - .5; w.at(math.cos(a) * e, y, math.sin(a) * e, 0, -a, 0); baumpilz(w, q, 1.1, seed=j + 5); w.pop()
    [moos(w, math.cos(a) * (r(1) * m(a, 1) - .3), 1 + .4 * R.random(), math.sin(a) * (r(1) * m(a, 1) - .3), 1.7, 1.1, .5) for a in (k * .57 for k in range(11))]
    for k in range(5): a = 1.2 + k; lianen(w, (math.cos(a) * 6.2, 15, math.sin(a) * 6.2), (math.cos(a + .5) * 6.2, 15, math.sin(a + .5) * 6.2), 4, 3, 11)
    return w


def harzrippe():
    """Spant der Stollen: der Gang fuehrt durch einen liegenden Riesenstamm, Kupferbaender halten ihn offen, daran Harztropfen. Halbe Breite 28, Hoehe 26."""
    w = Work(2243); R = w.r; g = gewoelbe(28, 26, 60); N = len(g) - 1
    for d, b in ((-.75, .3), (.75, .3)): w.tube([p + n * .5 + V((0, 0, d)) for p, n in g], b, ('kupfer', 'patina')[d > 0], 9)
    w.loft([[p + n * q + V((0, 0, z)) for q, z in ((.1, -.8), (.52, -.8), (.52, .8), (.1, .8))] for p, n in g], 'patina', 0, .04)
    for i in range(3, N - 2, 3): p, n = g[i]; [put(w, w.lathe([(.17, 0), (.17, .1), (0, .2)], 'kupfer', 8), p + n * .52 + V((0, 0, z)), V((0, 1, 0)).rotation_difference(n).to_matrix().to_4x4()) for z in (-.36, .36)]
    for i in (9, 16, 23, 30, 37, 44, 51): p, n = g[i]; tropfen(w, p.x + n.x * .5, p.y + n.y * .5 - 1.7, 0, 2.3, .7)
    for s in (0, N): p = g[s][0]; k = -math.copysign(1, p.x); w.at(p.x, 0, 0); w.tube([(k * .2, -3, 0), (k * .5, 1.8, 0), (k * .3, 5.2, 0)], [1.7, 1.25, .6], 'rinde2', 14); [w.lathe([(1.45 - .12 * j, .3 + 1.5 * j), (1.6 - .12 * j, .45 + 1.5 * j), (1.45 - .12 * j, .6 + 1.5 * j)], 'kupfer', 20) for j in range(2)]; moos(w, k * .8, .1, .9, 1.1, .9, .3); w.pop()
    return w


def wurzelwerk():
    """Wurzelstollen: das Wurzelwerk eines Riesen haelt Decke und Waende. Straenge kommen aus der Kuppel, verzweigen sich und laufen in den Boden, in den Rissen steht Harz. Halbe Breite 28, Hoehe 26, 30 m lang."""
    w = Work(2311); R = w.r; g = gewoelbe(28, 26, 48); N = len(g) - 1
    for s in (-1, 1):
        for k in range(8):  # Hauptstraenge von der Kuppel bis unter den Boden
            z = -14 + 4 * k + R.uniform(-1.6, 1.6); i0 = N // 2 + s * R.randint(-3, 5); pts = []
            for q in range(9): i = max(0, min(N, i0 + round((((N if s > 0 else 0) - i0) * q / 8)))); p, n = g[i]; z += R.uniform(-1.7, 1.7); pts.append(p + n * (.25 + .35 * math.sin(q * 1.7 + k)) + V((0, 0, z)))
            pts.append(pts[-1] + V((-s * R.uniform(.2, 1.6), -2.6, R.uniform(-1, 1)))); ranke(w, pts, .5 + .3 * R.random(), .95 + .5 * R.random(), ('wurzel', 'rinde2', 'wurzel2')[k % 3], 12, .3, .2)
            if k % 3 == 1: w.tube([p + V((-s * .42, .1, .3)) for p in pts[2:7]], [.05, .12, .16, .12, .05], 'harz', 7)
            for _ in range(3): q = R.randint(2, 7); p = pts[q]; d = R.uniform(-1, 1); ranke(w, [p, p + V((-s * .4, -1.2, 1.8 * d)), p + V((-s * .3, -3.2, 3.4 * d)), p + V((-s * .1, -5.0 - 2 * R.random(), 4.2 * d))], .3, .07, ('wurzel2', 'wurzel')[_ % 2], 8, .35)
    for k in range(7): z = -13 + 4.3 * k; a, b = R.randint(9, 17), R.randint(31, 39); ranke(w, [g[i][0] + g[i][1] * (.5 + .5 * math.sin(i * .9 + k)) + V((0, 0, z + 2.2 * math.sin(i * .35 + k))) for i in range(a, b, 3)], .34, .24, ('wurzel', 'wurzel2')[k % 2], 10, .25)
    for k in range(9): i = R.randint(14, 34); p, n = g[i]; z = R.uniform(-13, 13); lianen(w, p + V((-1.5, 0, z)), p + V((1.5, 0, z + 2)), 4, 1.5, 5.0)
    [tropfen(w, g[i][0].x, g[i][0].y - 2.0, z, 1.7, 1.3) for i, z in ((14, -9), (34, -2), (18, 5), (31, 11))]; return w


def trichter():
    """Einsturztrichter in der Decke des Doms, 36 m weit: gebrochener Rand, Wurzeln und Lianen haengen herein. Ursprung in der Mitte der Oeffnung, Rand zeigt nach unten."""
    w = Work(2251); R = w.r; m = lambda a, i: 1 + .09 * math.sin(a * 3 + 1) + .06 * math.sin(a * 7 + i) + .035 * math.sin(a * 17 + i * 2.1); w.lathe([(19.5, -1.4), (17.6, -2.6), (15.8, -1.6), (15.2, 1.5), (14.6, 5), (13.2, 9), (12.6, 15)], 'quader2', 88, mod=m, bevel=0)
    for k in range(34): a = k * 2 * PI / 34 + R.uniform(-.07, .07); q = R.uniform(15.2, 18.8); s = R.uniform(1.4, 3.6); w.loft([[(math.cos(a) * q + x, y, math.sin(a) * q + z) for x, z in ngon(s * e, s * .8 * e, 9, 2.6, a)] for y, e in ((-1.0, 1), (-2.2 - .5 * s, .8), (-2.9 - .8 * s, .3))], ('quader2', 'quader', 'sinter')[k % 3], 0, .12)
    for k in range(30): a = R.uniform(0, 2 * PI); q = 15.6; h = R.uniform(5, 17); ranke(w, [(math.cos(a) * (q + 1), 4, math.sin(a) * (q + 1)), (math.cos(a) * (q - .6), -1, math.sin(a) * (q - .6)), (math.cos(a + .05) * (q - 1.6), -h * .55, math.sin(a + .05) * (q - 1.6)), (math.cos(a + .1) * (q - 1.2 - R.random()), -h, math.sin(a + .1) * (q - 1.2))], .34, .04, ('wurzel', 'wurzel2')[k % 2], 8, .4)
    for k in range(18): a = k * .35; lianen(w, (math.cos(a) * 15, -1.5, math.sin(a) * 15), (math.cos(a + .3) * 16, -1.5, math.sin(a + .3) * 16), 5, 2, 9); moos(w, math.cos(a) * 16.6, -2.4, math.sin(a) * 16.6, 2.0, 1.2, .5)
    return w


def sinterbecken():
    """Sinterterrassen, 15 m breit: fuenf Stufen flacher Becken, jedes mit gewelltem Rand und stillem Wasser."""
    w = Work(2269); R = w.r
    for k, (x, y, z, rx, rz) in enumerate(((0, 3.4, -1.2, 3.4, 2.8), (3.2, 2.5, .8, 3.0, 2.6), (-3.4, 2.2, .6, 3.2, 2.6), (.4, 1.4, 2.6, 4.2, 2.8), (5.6, 1.0, 2.8, 2.9, 2.3), (-5.6, .8, 2.7, 3.0, 2.3), (-1.8, .4, 4.7, 3.6, 2.1), (3.6, .3, 4.9, 3.0, 1.9))):
        ph = R.uniform(0, 6); q = lambda e, a: (1 + .1 * math.sin(a * 5 + ph) + .05 * math.sin(a * 11 + ph)) * e; ring = lambda e, yy: [(x + math.cos(a) * rx * q(e, a), yy + .06 * math.sin(a * 13 + ph), z + math.sin(a) * rz * q(e, a)) for a in (i * 2 * PI / 44 for i in range(44))]
        w.loft([ring(.5, y - 5), ring(.86, y - 1.4), ring(.98, y - .5), ring(1.04, y - .08), ring(1.02, y + .08), ring(.95, y + .06), ring(.92, y - .2), ring(.9, y - .24)], ('sinter', 'kalk')[k % 2], 0, 0, caps=(True, False)); w.loft([ring(.93, y - .1), ring(.93, y - .08)], 'becken', 0, 0)
        for i in range(16): a = R.uniform(0, PI); p = V(ring(1.0, y - .1)[int(a / (2 * PI) * 44)]); h = R.uniform(.5, 1.5); w.tube([p, p + V((0, -h * .5, .03)), p + V((0, -h, .02))], [.1, .07, .01], 'kalk', 6)
    [put(w, w.lathe([(.5, -.4), (.42, 1.0), (.3, 2.2), (.05, 3.2 + .8 * i)], 'sinter', 16, mod=lambda a, j: 1 + .08 * math.sin(a * 5 + j)), (-4 + 4.1 * i, 2.6 - i, -2.2)) for i in range(3)]; return w


def steinkopf():
    """Kopf eines vergessenen Volks, 19 m, halb versunken: aus einem Block geschliffen, drei Augenspalten uebereinander, Kragen aus Ringen, Moosbart. Ein Baum waechst aus der Stirn. Blick nach +x."""
    w = Work(2273); R = w.r; form = ((-7, 5.6, 5.8), (0, 5.9, 6.2), (3, 5.4, 5.6), (6, 5.9, 5.4), (9.5, 6.1, 5.2), (12.5, 5.6, 4.7), (15, 4.4, 3.8), (16.6, 2.6, 2.4)); w.at(0, 0, 0, 0, 0, .1)
    w.loft([[(x + .9 * math.sin(y * .16), y, z) for x, z in ngon(a, b, 40, 2.7)] for y, a, b in form], 'quader', 0, .2)
    for y, e in ((.2, 6.9), (1.5, 6.6), (2.7, 6.2)): w.loft([[(x + .3, y + q, z) for x, z in ngon(e * k, e * k * 1.02, 40, 2.6)] for q, k in ((0, .96), (.16, 1), (.8, 1), (.96, .96))], ('quader2', 'quader')[y > 1], 0, .06)
    for i, (y, b) in enumerate(((6.4, 3.6), (8.6, 3.9), (10.7, 3.4))): X = 5.4 + .9 * math.sin(y * .16) + .35 * i; [w.loft([[(X + d, y + q * h, s * z) for q, z in ((-.2, .5), (.5, .6), (.75, b * .6), (.3, b), (-.45, b * .7))] for d, h in ((-1.0, 1), (.62, 1), (.8, .8))], 'dark', 0, .05) for s in (-1, 1)]; [w.tube([(X + .75, y + .62, s * .4), (X + .72, y + .95, s * b * .5), (X + .4, y + .7, s * b * 1.02)], .24, 'quader2', 8) for s in (-1, 1)]
    w.loft([[(5.9 + d, y, z) for d, z in ((-1.4, -.9 * e), (.9 * e, -.45 * e), (.9 * e, .45 * e), (-1.4, .9 * e))] for y, e in ((3.6, 1.2), (6, 1.0), (9.5, .7), (12.4, .5))], 'quader2', 0, .12)
    for s in (-1, 1): put(w, w.lathe([(2.3, -.4), (2.5, 0), (2.3, .5), (1.5, .7), (1.4, .3), (.7, .3), (.6, .8), (0, .9)], 'quader2', 32), (-.4, 8.2, s * 5.1), MX(s * PI / 2))
    lianen(w, (6.4, 4.4, -3.4), (6.4, 4.4, 3.4), 26, 2, 5.5); [moos(w, 6.2 + R.uniform(-.4, .5), 3.6 + R.uniform(-.8, .8), R.uniform(-3, 3), .9, .8, .7) for _ in range(12)]; [moos(w, R.uniform(-3, 3), 15.4 + R.uniform(-.2, .6), R.uniform(-2.4, 2.4), 1.6, 1.3, .5) for _ in range(6)]
    ranke(w, [(.6, 14.6, 0), (1.0, 18, .3), (.2, 22, .8), (1.4, 26, .5)], 1.1, .3, 'rinde2', 13, .1); [ranke(w, [(1.0, 16.6, 0), (1 + math.cos(a) * 3.4, 15.6, math.sin(a) * 3.0), (1 + math.cos(a) * 5.6, 11.5, math.sin(a) * 5.0), (1 + math.cos(a + .2) * 6.4, 5, math.sin(a + .2) * 5.8), (1 + math.cos(a + .3) * 7.6, -2, math.sin(a + .3) * 7.0)], .5, .24, ('wurzel', 'wurzel2')[k % 2], 9, .25) for k, a in enumerate((.9, 1.9, 2.8, 3.7, 4.6, 5.5))]; [ranke(w, [(.5, 21.5, .7), (math.cos(a) * 2.6, 24, math.sin(a) * 2.6), (math.cos(a) * 5.4, 25.4 + math.sin(a * 2), math.sin(a) * 5.4)], .32, .06, 'rinde2', 8, .2) for a in (.4, 1.6, 2.9, 4.1, 5.3)]
    w.pop(); return w


def schirmpilze():
    """Schirmpilze, bis 5 m: warzige Huete mit hellen Lamellen, am Saum haengen Harztropfen, dazwischen junge Kugeln."""
    w = Work(2293); R = w.r; polster(w, 0, -.1, 0, 2.2, 1.8, .35)
    for k in range(9):
        a = k * 2.4; d = .25 + .27 * k; h = 5.0 - .48 * k + R.uniform(-.3, .3); r = 1.75 - .14 * k; q = V((math.cos(a) * d * 1.15 + R.uniform(-.3, .3), h, math.sin(a) * d * 1.15 + R.uniform(-.3, .3))); f = V((math.cos(a) * d * .8, -.4, math.sin(a) * d * .8)); w.tube([f, f.lerp(q, .35) + V((.12, 0, -.1)), f.lerp(q, .75), q], [.34 - .02 * k, .22 - .012 * k, .17 - .01 * k, .2 - .01 * k], 'pilz2', 12); t = MX(R.uniform(-.16, .16), 0, R.uniform(-.16, .16))
        put(w, w.lathe([(r * .97, -.24 * r), (r * 1.03, -.12 * r), (r * .98, .06 * r), (r * .8, .3 * r), (r * .5, .47 * r), (r * .2, .55 * r), (0, .56 * r)], ('huelle2', 'pilz', 'hut')[k % 3], 40, mod=lambda b, i: 1 + .025 * math.sin(b * 5 + k) + .012 * math.sin(b * 14)), q, t); lamellen(w, q, t, r, 'pilz2', 46 - 2 * k, lambda b: 1 + .025 * math.sin(b * 5 + k), lambda u: -.01 - .2 * max(0, (u - .1) / .86) ** 1.7, .13, 30)  # (2OI: freie Lamellen)
        for j in range(12): b = j * .5236 + k; e = r * R.uniform(.35, .82); y = .56 * r * (1 - (e / r) ** 2) ** .62; put(w, w.lathe([(.11 * r, -.03), (.09 * r, .05 * r), (0, .075 * r)], 'pilz2', 8), q + V((math.cos(b) * e, y - .02, math.sin(b) * e)))
        if k < 6: [put(w, w.lathe([(0, .1), (.07, 0), (.1, -.13), (.05, -.24), (0, -.27)], 'harz', 9), q + V((math.cos(b) * r * .98, -.3 * r, math.sin(b) * r * .98))) for b in (j * 1.047 + k for j in range(6))]
    for k in range(6): a = k * 1.05 + .4; put(w, w.lathe([(0, -.3), (.26, -.1), (.3, .12), (.2, .34), (0, .42)], ('pilz', 'huelle')[k % 2], 16), (math.cos(a) * 2.3, .15, math.sin(a) * 2.1), Matrix.Scale(.7 + .5 * R.random(), 4))
    return w


def harzlaterne():
    """Weglampe, 4 m: gebogener Stecken mit Harztropfen."""
    w = Work(2281); ranke(w, [(0, -1.5, 0), (.1, 1.4, .05), (-.1, 3.0, 0), (.4, 4.0, 0), (1.1, 3.9, 0)], .15, .06, 'bleich', 9, .02, .1); w.lathe([(.34, -.2), (.3, .2), (.18, .4)], 'kupfer', 14); tropfen(w, 1.08, 2.9, 0, 1.25, .5); return w


def weiser_canopy():
    """Abzweigweiser, 11 m: drei grosse Baumpilze an einem Stumpf, jeder waechst weiter in Fahrtrichtung (+x) als der darunter. Ihr Rand leuchtet."""
    w = Work(2287); R = w.r; m = stamm(w, lambda y: 1.5 - .05 * max(0, y), -6, 9.4, 77, 6, 64, .6, brett=.8, fall=1.6); splitter(w, 1.05, 9.2, m, 11, .7, 2.4, .5)
    for i, (y, l) in enumerate(((2.9, 4.2), (5.4, 5.6), (8.0, 7.2))):
        n = 22; kante = lambda u: (l * (1 - abs(u) ** 1.5), 1.7 * u); secs = [[(kante(u)[0] * e, y + h + .2 * e, kante(u)[1] * (1 - .1 * i) * (.6 + .4 * e)) for u in ((k / n - .5) * 2 for k in range(n + 1))] for e, h in ((.05, .5), (.4, .46), (.45, .38), (.72, .3), (.77, .22), (1, 0), (.96, -.14), (.5, -.42), (.05, -.62))]; bm = __import__('bmesh').new(); v = [[bm.verts.new(p) for p in c] for c in secs]
        for a, b in zip(v, v[1:]):
            for k in range(n): bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
        w.add(bm, ('pilz', 'huelle', 'pilz')[i], 0); w.tube([V(p) + V((.05, .02, 0)) for p in secs[5]], .13, 'harz', 8)
    [moos(w, math.cos(a) * 1.5, .4, math.sin(a) * 1.5, .8, .6, .3) for a in (.5, 2, 3.6, 5)]; lianen(w, (0, 7.5, -1), (0, 7.5, 1), 7, 1.5, 4); return w


# ================================================================ Erzaehlorte (2OE, 31.12.2026): leere Stellen am Kronendach-Ring. Eigene Entwuerfe.
def trommelstamm():
    """Trommelstamm: ein hohler Riese, dessen Aststuempfe mit Fruchthaut bespannt sind. Von hier trommeln die Harzleute Nachrichten durch den Wald."""
    w = Work(2411); R = w.r; C, S = math.cos, math.sin
    for i in range(25): z = -14.4 + 1.2 * i; w.tube([(-7.4 + .5 * S(i * 2.1), .05, z), (0, .16, z), (8.4 + .6 * S(i * 1.7), .05, z)], .6, ('rinde', 'rinde2', 'rinde')[i % 3], 10)
    [w.tube([(x, -5, -14.8), (x, -.7, -15), (x, -.6, 15), (x, -5, 14.8)], .72, 'rinde', 10) for x in (-6.0, 7.0)]; [moos(w, R.uniform(-7, 7), .5, z, R.uniform(.9, 2), R.uniform(.7, 1.4), .22) for z in (-12, -7, 3, 8, 13)]
    for z in (-8.4, -2.8, 2.8, 8.4):  # Boecke
        w.beam((-5.2, -.4, z), (1.6, 3.3, z), .7, .7, 'splint', .1); w.beam((2.8, -.4, z), (-4.0, 3.3, z), .7, .7, 'splint', .1); put(w, w.lathe([(.62, -.5), (.7, 0), (.62, .5)], 'kupfer', 16), (-1.2, 1.75, z), UPX)
    w.at(-1.2, 5.5, 0, PI / 2); m = borke(77, 7, .075, 0); ys = [-10.8 + .72 * i for i in range(31)]; rr = lambda y: 3.55 - .024 * (y + 11)
    w.lathe([(2.8, -10.0), (2.86, -11.3), (3.5, -11.35)] + [(rr(y), y) for y in ys] + [(2.9, 11.4), (2.36, 11.3), (2.3, 10.2)], None, 120, mod=lambda a, i: m(a, ys[i - 3]) if 2 < i < 34 else 1 + .015 * S(a * 9), mats=['kern', 'splint', 'rinde'] + ['rinde'] * 30 + ['rinde', 'splint', 'kern'])
    for y, q, k in ((-11.25, 2.92, 'huelle'), (11.3, 2.42, 'huelle2')):
        s = 1 if y > 0 else -1; w.lathe([(q + .55, y - s * 1.0), (q + .3, y - s * .1), (q, y + s * .02), (q * .5, y - s * .03), (0, y - s * .05)], k, 60, mod=lambda a, i: 1 + .012 * S(a * 24) * (i < 2)); w.lathe([(q + .42, y - s * .5 - .16), (q + .66, y - s * .5), (q + .42, y - s * .5 + .16)], 'kupfer', 60)
        for j in range(20): a = j * PI / 10; b = a + PI / 20; w.tube([(C(a) * (q + .66), y - s * .5, S(a) * (q + .66)), (C(b) * 3.78, y - s * 2.5, S(b) * 3.78), (C(a + PI / 10) * (q + .66), y - s * .5, S(a + PI / 10) * (q + .66))], .045, 'splint', 5)
        w.lathe([(3.66, y - s * 2.5 - .2), (3.9, y - s * 2.5), (3.66, y - s * 2.5 + .2)], 'kupfer', 60); w.lathe([(q * .34, y + s * .035), (q * .3, y + s * .04)], 'kern', 30)
    [w.lathe([(rr(y) + .06, y - .22), (rr(y) + .34, y), (rr(y) + .06, y + .22)], 'kupfer', 60) for y in (-3.0, 3.4)]; w.pop()
    for k, (z, r, h) in enumerate(((-7.0, 1.85, 6.6), (-2.9, 1.55, 6.3), (.7, 1.3, 6.0), (3.7, 1.08, 5.8), (6.3, .9, 5.5), (8.5, .74, 5.3))):  # Asttrommeln, gross bis klein
        w.at(-1.2, 5.5, z, 0, 0, -.72); mm = borke(80 + k, 5, .06, 0); w.lathe([(r * 1.5, 2.6), (r * 1.12, 3.6), (r, 4.5), (r * .98, h), (r * .86, h + .02), (r * .84, h - .4)], None, 44, mod=lambda a, i: mm(a, i) if i < 4 else 1, mats=('rinde2', 'rinde2', 'rinde2', 'splint', 'kern')); w.lathe([(r * 1.06, h - .34), (r * 1.03, h + .04), (r * .9, h + .1), (r * .45, h + .06), (0, h + .04)], ('huelle', 'huelle2')[k % 2], 40); w.lathe([(r * 1.02, h - .52), (r * 1.17, h - .4), (r * 1.02, h - .28)], 'kupfer', 40); w.lathe([(r * .34, h + .075), (r * .3, h + .08)], 'kern', 22)
        for j in range(9): a = j * .698; w.tube([(C(a) * r * 1.14, h - .42, S(a) * r * 1.14), (C(a + .2) * r * 1.12, h - 1.5, S(a + .2) * r * 1.12)], .035, 'splint', 5); put(w, w.lathe([(.07, 0), (.09, .16), (0, .2)], 'kern', 7), (C(a + .2) * r * 1.1, h - 1.6, S(a + .2) * r * 1.1))
        w.pop(); c = V((-1.2 + S(.72) * (h + .1), 5.5 + C(.72) * (h + .1), z)); e = V((S(.72), C(.72), 0)); g = V((7.2, 13.6, z + .1)); kopf = c + e * (1.0 + .5 * (k % 2)); w.tube([kopf, kopf.lerp(g, .5) + V((.2, -.1, 0)), g], [.12, .09, .1], 'splint', 8); put(w, w.lathe([(0, -.62), (.3, -.56), (.44, -.2), (.44, .2), (.3, .56), (0, .62)], ('kern', 'huelle2')[k % 2], 18), kopf, V((0, 1, 0)).rotation_difference(e).to_matrix().to_4x4() @ Matrix.Scale(.75 + .3 * r, 4)); w.rope(kopf.lerp(g, .55), (6.2, 3.6, z * .6), .3, .03, 'wurzel2', 7)
    # Galgen fuer die Schlaegel, Stand des Trommlers
    w.tube([(7.2, 13.7, -10.2), (7.3, 13.9, 0), (7.2, 13.7, 10.6)], [.4, .34, .3], 'rinde2', 12)
    for z in (-9.4, 9.8): w.tube([(8.8, -2, z), (8.0, 6, z), (7.2, 14.2, z)], [.46, .38, .3], 'rinde', 12); w.tube([(4.6, -2, z * 1.12), (6.0, 6, z * 1.06), (7.1, 13.6, z)], [.36, .3, .24], 'rinde2', 10); put(w, w.lathe([(.44, -.4), (.52, 0), (.44, .4)], 'kupfer', 14), (7.2, 13.6, z))
    w.box(3.0, .26, 9.0, 7.6, 3.1, 0, 'bohle', .06); [w.box(3.04, .05, .06, 7.6, 3.24, -4 + i, 'kern', 0) for i in range(9)]; [w.tube([(x, -1, z), (x, 3.0, z)], .2, 'rinde2', 9) for x in (6.4, 8.9) for z in (-4, 0, 4)]; gelaender(w, [(9.0, 3.2, -4.4 + 1.76 * i) for i in range(6)]); [w.tube([(9.6 + e, -.2, 5.0 + q), (9.0 + e, 3.6, 4.6 + q)], .08, 'bleich', 6) for e, q in ((0, -.4), (0, .4))]; [w.beam((9.6 - .55 * j / 6, .4 + .52 * j, 4.6 - .06 * j), (9.6 - .55 * j / 6, .4 + .52 * j, 5.4 - .06 * j), .08, .08, 'bleich', 0) for j in range(6)]
    # Schalltrichter auf dem Galgen, Verstaerker aus Harzroehren auf dem Stand: so traegt der Schlag bis ueber die Kronen
    for z, d in ((-8.6, V((.55, .22, -.8))), (.2, V((1, .3, 0))), (9.0, V((.55, .22, .8)))):
        q = V((0, 1, 0)).rotation_difference(d.normalized()).to_matrix().to_4x4(); put(w, w.lathe([(.2, -.5), (.34, -.4), (.3, .1), (.36, .7), (.62, 1.4), (1.1, 1.95), (1.32, 2.1), (1.26, 2.12), (.95, 1.8), (.5, 1.2), (.26, .5), (0, .4)], None, 34, mats=('patina', 'patina', 'kupfer', 'kupfer', 'kupfer', 'kupfer', 'patina', 'kern', 'kern', 'kern', 'kern')), (7.2, 14.7, z), q); w.beam((7.2, 13.9, z), (7.2, 14.6, z), .2, .2, 'kupfer', .03); w.rope((7.2, 14.4, z), (7.0, 4.6, 1.8 + z * .1), .5, .045, 'rubber', 10)
    w.at(6.9, 3.25, 2.6); w.box(1.0, .5, 2.4, 0, .25, 0, 'kern', .06); [(w.lathe([(.24, 0), (.26, .1), (.2, .16)], 'kupfer', 14).__setattr__('matrix_world', w.m[-1] @ Matrix.Translation((0, .5, q))), w.lathe([(.17, .1), (.19, .5), (.15, .95), (0, 1.1)], 'harz', 14).__setattr__('matrix_world', w.m[-1] @ Matrix.Translation((0, .5, q)))) for q in (-.85, -.28, .28, .85)]; w.pop()
    # Rammklotz fuer die grosse Trommel
    w.tube([(-1.2, 5.5, -16.6), (-1.2, 5.5, -14.6), (-1.2, 5.5, -12.2)], [.6, .66, .7], 'rinde2', 14); [put(w, w.lathe([(.66, -.18), (.78, 0), (.66, .18)], 'kupfer', 20), (-1.2, 5.5, z), UPX) for z in (-16.2, -12.6)]; [w.rope((-1.2, 6.1, z), (-1.2 + q, 11.2, z * .985), 0, .05, 'splint', 3) for z in (-15.8, -13.2) for q in (-.4, .4)]; w.beam((-1.2, 11.3, -17), (-1.2, 11.3, -12), .36, .36, 'splint', .06); [w.tube([(-1.2 + q * 4.0, -2, z), (-1.2 + q * .3, 11.5, z)], [.34, .22], 'rinde', 10) for z in (-16.4, -12.5) for q in (-1, 1)]
    for x, y, z, a, r, k in ((-4.6, 5.0, -5, PI, 1.5, 1), (-4.5, 6.6, -3.2, PI, 1.1, 2), (-4.6, 4.6, 5.6, PI, 1.7, 3), (1.9, 3.6, -9.6, .1, 1.2, 4), (1.7, 3.4, 9.0, -.1, 1.0, 5)): w.at(x, y, z, 0, a); baumpilz(w, r, r * .5, seed=k); w.pop()
    moos(w, -2.4, 8.7, -9, 1.6, 2.2, .35); moos(w, -2.8, 8.4, 7.6, 1.4, 1.8, .3); lianen(w, (-4.2, 6.4, -10), (-4.2, 6.4, 10), 14, 1.2, 4.2); [tropfen(w, 7.2, 11.6, z, 1.5, 1.6) for z in (-8.4, -5.0, -1.2, 2.2, 5.2, 7.9)]; [tropfen(w, *p, 1.4, .7) for p in ((-1.2, 10.0, -14.6), (6.4, 1.9, -4.4))]; return w


def pilzgarten():
    """Pilzgarten: Zuchtstaemme unter Schattengittern, daneben trocknet die Ernte. Der Gaertner wohnt in einer Fruchthuelle, sein Stolz sind die drei Riesen vorn."""
    w = Work(2417); R = w.r; C, S = math.cos, math.sin; w.loft([[(x, y, z) for x, z in ngon(q * 12.6, q * 16.2, 34, 2.6, .08)] for y, q in ((-9, 1.12), (-.7, 1.04), (0, 1), (.18, .96))], 'rinde2', 0, .12)
    for i in range(90): a = i * 2.399; q = (i / 90) ** .5; w.box(R.uniform(.5, 1.3), .08, R.uniform(.3, .7), C(a) * q * 11.4, .2, S(a) * q * 14.8, ('kern', 'rinde', 'splint', 'rinde2')[i % 4], .02, R.uniform(-.1, .1), a * 3)
    [moos(w, C(a) * 11.2, .1, S(a) * 14.6, R.uniform(1, 2.2), R.uniform(.8, 1.6), .26, a) for a in (i * .7 for i in range(9))]
    for n, x in enumerate((-6.0, -.4)):  # Zuchtstaemme, gegeneinander gelehnt
        w.tube([(x, 3.7, -13.4), (x, 3.9, -4), (x, 3.7, 5.4)], .24, 'splint', 9); [w.beam((x + q, -.5, z), (x - q * .12, 4.1, z), .22, .22, 'splint', .03) for z in (-13.2, 5.2) for q in (-1.4, 1.4)]
        for i in range(13):
            s = 1 if i % 2 else -1; z = -12.6 + 1.4 * i; a, b = V((x + s * 2.3, -.4, z)), V((x - s * .22, 4.7 + .3 * h2(i + n * 7), z + .15 * S(i))); w.tube([a, a.lerp(b, .5) + V((s * .06, .04, .05)), b], [.46, .42, .37], ('rinde', 'rinde2')[(i + n) % 2], 12); d = (b - a).normalized(); put(w, w.lathe([(.36, .02), (0, .05)], 'splint', 12), b, V((0, 1, 0)).rotation_difference(d).to_matrix().to_4x4())
            for j, t in enumerate((.26, .52, .76)):
                if h2(i * 3 + j + n * 50) < .22: continue
                r = .62 + .5 * h2(i * 5 + j + n * 31); p = a.lerp(b, t) + V((s * .34, .06, 0)); w.at(p.x, p.y, p.z + (.16 if j % 2 else -.12), 0, (0 if s > 0 else PI) + .5 * (h2(i + j * 9) - .5)); baumpilz(w, r, r * .5, seed=i + j, oben=('pilz', 'huelle2', 'pilz', 'kern')[(i + j * 2 + n) % 4], saum=False); w.pop()
    # Schattengitter mit Blattdecken
    P = [(x, z) for x in (-9.6, -3.2, 3.4) for z in (-14, -7.4, -.8, 5.8)]; dach = lambda x, z: 7.6 + .16 * (3.4 - x) * .6 + .1 * S(z * .5)
    for x, z in P: w.tube([(x, -2, z), (x + .15, 3.5, z), (x, dach(x, z) + .3, z)], [.32, .27, .22], ('rinde', 'rinde2')[int(z) % 2], 10)
    for x in (-9.6, -3.2, 3.4): w.tube([(x, dach(x, z), z) for z in (-15 + 2.2 * i for i in range(11))], .2, 'splint', 8)
    for i in range(16): z = -14.6 + 1.4 * i; w.tube([(x, dach(x, z) + .24, z) for x in (-10.8, -6.4, -3.2, .4, 4.8)], .11, 'splint', 6)
    for i in range(9): x = -10.4 + 1.85 * i; w.tube([(x, dach(x, z) + .38, z) for z in (-15, -8, -1, 6.8)], .08, 'bleich', 5)
    for n, (x, z, a, b) in enumerate(((-8.6, -12, 3.2, 3.4), (-4.4, -9.4, 3.8, 3.0), (-8.0, -4.4, 3.4, 3.8), (-3.0, -2.2, 3.4, 3.2), (.8, -12.2, 3.2, 2.8), (-7.6, 3.2, 3.6, 3.2), (1.0, 2.4, 3.0, 3.2), (.6, -6.2, 2.6, 2.4))): B.A.bahn(w, [[(x + a * u, dach(x + a * u, z) + .56 + .16 * S(u * 9 + v * 4 + n) - .5 * abs(u) ** 3, z + b * v * (1 - .3 * abs(u))) for u in (i / 6 - .5 for i in range(7))] for v in (j / 6 - .5 for j in range(7))], ('teller', 'moos')[n % 3 == 1], .07); w.tube([(x - a * .5, dach(x, z) + .66, z), (x, dach(x, z) + .74, z), (x + a * .5, dach(x, z) + .5, z)], .07, 'wurzel2', 5)
    for x in (-6.0, -.4):  # Wachstumslicht unter dem Gitter, Naehrleitung, Messstaebe
        w.tube([(x, 6.9, -13), (x, 6.9, 5)], .1, 'kupfer', 8); [(w.box(.22, .12, 3.0, x, 6.7, z, 'kupfer', .03), w.box(.12, .08, 2.8, x, 6.6, z, 'cool', .02)) for z in (-11.2, -7.6, -4.0, -.4, 3.2)]; [w.tube([(x + 1.6 * q, .1, z), (x + 1.6 * q, 1.5, z)], .04, 'steel', 5) for q in (-1, 1) for z in (-10, -5, 0, 4)]; [w.box(.2, .26, .14, x + 1.6, 1.6, z, 'hull2', .03) for z in (-10, -5, 0, 4)]; [w.box(.04, .08, .08, x + 1.72, 1.62, z, 'cool', 0) for z in (-10, -5, 0, 4)]
    # Riesen vorn: drei Schirme, an den Saeumen Harztropfen
    for k, (x, z, h, r) in enumerate(((8.6, -8.6, 6.0, 3.3), (6.8, -12.6, 4.2, 2.3), (10.0, -4.6, 3.3, 1.9))):
        q = V((x + .3, h, z)); w.tube([(x - .2, -.6, z), (x, h * .35, z + .1), (x + .2, h * .75, z), q], [.72 * r / 3, .44 * r / 3, .38 * r / 3, .5 * r / 3], 'pilz2', 18); t = MX(.06 * (k - 1), 0, -.08); put(w, w.lathe([(r * .97, -.22 * r), (r * 1.03, -.1 * r), (r * .97, .08 * r), (r * .78, .3 * r), (r * .48, .46 * r), (r * .2, .54 * r), (0, .55 * r)], ('huelle2', 'pilz', 'kern')[k], 64, mod=lambda b, i: 1 + .025 * S(b * 5 + k) + .012 * S(b * 14)), q, t); put(w, w.lathe([(.18 * r, -.02), (r * .5, -.06 * r), (r * .96, -.21 * r)], 'pilz2', 64, mod=lambda b, i: 1 + .02 * S(b * 32)), q, t); put(w, w.lathe([(.2 * r, -.3 * r), (.42 * r, -.36 * r), (.36 * r, -.3 * r), (.18 * r, -.2 * r)], 'pilz2', 40, mod=lambda b, i: 1 + .07 * S(b * 11)), q, t)
        for j in range(16): b = j * .3927 + k; e = r * R.uniform(.3, .84); y = .55 * r * (1 - (e / r) ** 2) ** .62; put(w, w.lathe([(.1 * r, -.03), (.08 * r, .05 * r), (0, .07 * r)], 'pilz2', 8), q + V((C(b) * e, y - .02, S(b) * e)))
        for j in range(11): b = j * .571 + k; put(w, w.lathe([(0, .2), (.07, .06), (.13, -.12), (.08, -.24), (0, -.27)], 'harz', 10), q + V((C(b) * r * .97, -.3 * r, S(b) * r * .97)))
    # Doerrgestell mit aufgefaedelten Scheiben, Huette, Koerbe
    for z in (8.2, 15.0): w.tube([(6.6, -1.4, z), (6.7, 4.6, z)], [.2, .15], 'rinde2', 9); w.beam((5.4, 0, z), (6.7, 3.6, z), .14, .14, 'splint', .02)
    for l in range(4):
        y = 1.5 + .95 * l; L = lambda t: V((6.65, y - .28 * 4 * t * (1 - t), 8.2 + 6.8 * t)); w.tube([L(i / 10) for i in range(11)], .03, 'wurzel2', 5)
        for i in range(13): p = L((i + .8) / 14); r = .26 + .16 * h2(i + l * 13); put(w, w.lathe([(0, -.06), (r, -.05), (r * 1.06, 0), (r, .05), (0, .06)], ('pilz2', 'pilz', 'pilz2', 'huelle')[(i + l) % 4], 12, mod=lambda b, j: 1 + .1 * abs(S(b))), p, UPX)
    w.at(-4.6, .4, 10.8, 0, .5); huelle(w, 3.5, 6.4, 31, offen=(9,), licht=(1, 4, 7)); w.tube([(-.9, 5.6, -.6), (-1.0, 7.4, -.7), (-1.0, 8.2, -.7)], .26, 'kupfer', 12); put(w, w.lathe([(.52, 0), (.46, .2), (0, .5)], 'kupfer', 14), (-1.0, 8.3, -.7)); w.box(2.2, .2, 2.4, 3.6, -.1, -2.2, 'bohle', .05, 0, .62); w.pop()
    for x, z, k in ((3.4, 9.4, 1.2), (4.4, 7.4, 1.0), (2.2, 7.8, .9), (8.6, 6.6, 1.1)):
        put(w, w.lathe([(0, 0), (.6, 0), (.84, .5), (.74, 1.0), (.82, 1.08), (.64, 1.0), (.62, .78), (0, .78)], 'geflecht', 24, mod=lambda a, i: 1 + .02 * S(a * 24)), (x, .2, z), Matrix.Scale(k, 4)); [put(w, w.lathe([(0, .02), (.2, .0), (.26, .06), (.16, .2), (0, .25)], ('pilz', 'huelle2')[j % 2], 9), (x + .36 * k * C(j * 1.26), .2 + .84 * k + .05 * (j % 3), z + .36 * k * S(j * 1.26))) for j in range(6)]
    w.at(9.4, 0, 2.2); w.lathe([(1.1, -1), (1.25, .4), (1.25, 2.0), (1.1, 2.3), (.98, 2.2), (.98, 1.9), (0, 1.9)], None, 34, mats=('bohle', 'bohle', 'bohle', 'splint', 'splint', 'becken')); [w.lathe([(1.24, y), (1.33, y + .1), (1.24, y + .2)], 'kupfer', 34) for y in (.5, 1.6)]; w.pop(); w.tube([(9.0, 2.6, 1.6), (4.0, 3.6, -.2), (-.4, 4.9, -3.0)], .16, 'splint', 9); [w.tube([(x, y, z), (x, y - .7, z)], [.05, .02], 'becken', 5) for x, y, z in ((6.4, 3.0, .6), (2.0, 4.0, -1.4))]
    [tropfen(w, x, dach(x, z) - .8, z, 1.35, .6) for x, z in ((-6.0, -11), (-6.0, -4), (-6.0, 3), (-.4, -9), (-.4, -2), (2.6, 4.4), (3.2, -13.4))]; return w


def h2(n): return (math.sin(n * 12.9898 + 4.1) * 43758.5453) % 1


KIT = {f.__name__: f for f in (kernturm, windwurf, lampionhaus, harzwerk, windbruch, stumpf, harzrippe, trichter, sinterbecken, steinkopf, harzlaterne, weiser_canopy, schirmpilze, wurzelwerk, trommelstamm, pilzgarten)}

if __name__ == '__main__':  # (2SB: eigener Rang neben der Startanlage, nur beim eigenen Lauf: andere Welten laden diese Datei mit)
    import raenge
    KIT.update({f.__name__: f for f in raenge.teile('canopy')})

if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; out = a[0]; only = [n for n in a[a.index('--only') + 1].split(',') if n] if '--only' in a else list(KIT); pics = a[a.index('--bild') + 1] if '--bild' in a else None; store = out + '.d'; os.makedirs(store, exist_ok=True)
    for name in only:
        t = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); w = KIT[name](); bpy.context.view_layer.update(); z, nv, nt = T.finish(name, w); open(f'{store}/{name}.bin', 'wb').write(z); print(f'{name:12} {nv:6} Ecken {nt:6} Dreiecke {len(z) // 1024:5} kB {time.time() - t:5.1f} s', flush=True)
        if pics: os.makedirs(pics, exist_ok=True); T.picture(f'{pics}/{name}.jpg')
    old = json.load(open(out))['parts'] if os.path.exists(out) else {}
    done = {n: base64.b64encode(open(f'{store}/{n}.bin', 'rb').read()).decode() if os.path.exists(f'{store}/{n}.bin') else old[n] for n in KIT if os.path.exists(f'{store}/{n}.bin') or n in old}
    json.dump({'mats': [[f'{c:06x}', r, k, ch] for _, c, r, k, ch in T.MATS], 'parts': done}, open(out, 'w'), separators=(',', ':')); print(f'{len(done)} von {len(KIT)} Stuecken, {os.path.getsize(out) // 1024} kB', flush=True)
