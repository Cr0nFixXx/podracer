# Was an den Strassen von Malastare und Mustafar steht (2S, Sitzung 78, 01.01.2027). Alles eigene Entwuerfe.
# Leitbilder aus PLAN.WORLDS.md. Malastare: eine Raffinerie, die ueber ihre Landschaft hinausgewuchert ist, runde Druckkoerper mit Flanschen, Leitern und
# Stegen in glaubwuerdiger Groesse, Schwefel setzt sich ueberall an. Mustafar: ein Werk, das ohne Menschen laeuft, gebrannte Keramik gegen die Hitze,
# schwere Gestelle, Glut nur dort, wo gearbeitet wird.
# Vorderseite schaut nach +z, Boden bei y = 0. Jedes Teil bringt sein Fundament mit, das 5,5 m in den Boden reicht. Aufruf ueber tatooine.py (`bind`).
import math

from mathutils import Matrix, Vector as V

from haft import fachwerk

PI = math.pi


def bind(g): globals()['Work'] = g['Work']


# ---------------------------------------------------------------- Handwerk
def sockel(w, b, t, x=0, z=0, h=.45, mat='stone'):
    w.box(b, 5.5 + h, t, x, (h - 5.5) / 2, z, mat, .16); w.box(b + .44, .22, t + .44, x, h - .36, z, 'soot', .05)
    for sx in (-1, 1):
        for sz in (-1, 1): w.box(.34, .2, .34, x + sx * (b / 2 - .4), h + .08, z + sz * (t / 2 - .4), 'iron', .04)


def reif(w, r, y, h=.16, d=.14, mat='iron', n=44): w.lathe([(r - .06, y), (r + d, y), (r + d, y + h), (r - .06, y + h)], mat, n)


def flansch(w, r, y, n=18, mat='steel'):
    reif(w, r, y - .09, .1, .2, mat); reif(w, r, y + .03, .1, .2, mat)
    for k in range(n): a = 2 * PI * k / n; w.box(.07, .3, .07, (r + .12) * math.cos(a), y + .02, (r + .12) * math.sin(a), 'iron', 0, 0, -a)


def rohr(w, pts, r, mat='steel', bieg=None, n=10, fl=True):
    """Leitung mit runden Boegen, an langen Strecken sitzen Flansche."""
    P = [V(p) for p in pts]; k = bieg or r * 3.2; out = [P[0]]
    for a, b, c in zip(P, P[1:], P[2:]):
        d0, d1 = (b - a), (c - b); l0, l1 = min(k, d0.length * .48), min(k, d1.length * .48); p0, p1 = b - d0.normalized() * l0, b + d1.normalized() * l1
        for t in (0, .2, .4, .6, .8, 1): out.append(p0 * (1 - t) ** 2 + b * 2 * t * (1 - t) + p1 * t * t)
    out.append(P[-1]); w.tube(out, r, mat, n)
    if fl:
        for a, b in zip(P, P[1:]):
            d = b - a; l = d.length
            if l > r * 9: d.normalize(); [w.tube([a + d * (l * t - .05), a + d * (l * t + .05)], r * 1.42, 'iron', n) for t in ((.5,) if l < r * 24 else (.28, .72))]


def leiter(w, x, z, y0, y1, ry=0, korb=True):
    w.at(x, 0, z, 0, ry); [w.tube([(s * .24, y0, 0), (s * .24, y1 + 1.0, 0)], .028, 'steel', 6) for s in (-1, 1)]
    for k in range(int((y1 - y0) / .32)): w.tube([(-.24, y0 + .3 + k * .32, 0), (.24, y0 + .3 + k * .32, 0)], .018, 'steel', 5)
    if korb:
        for k in range(max(1, int((y1 - y0 - 2.2) / 1.1))): y = y0 + 2.3 + k * 1.1; w.tube([(.36 * math.cos(a), y, .36 * math.sin(a) + .3) for a in (PI * q / 8 - .2 for q in range(10))], .02, 'iron', 5)
    w.pop()


def buehne(w, r0, r1, y, a0=0, a1=2 * PI, n=26):
    """Umlaufender Steg mit Gelaender und Streben."""
    w.lathe([(r0, y), (r1, y), (r1, y + .09), (r0, y + .09), (r0, y)], 'iron', n, a0, a1); m = max(5, round((a1 - a0) * r1 / 1.3)); bow = lambda r, h: [(r * math.cos(a0 + (a1 - a0) * i / 30), y + h, r * math.sin(a0 + (a1 - a0) * i / 30)) for i in range(31)]
    for h in (.55, 1.08): w.tube(bow(r1 - .05, h), .028, 'sperr', 6)
    for i in range(m + 1):
        a = a0 + (a1 - a0) * i / m; c, s = math.cos(a), math.sin(a); w.tube([(c * (r1 - .05), y, s * (r1 - .05)), (c * (r1 - .05), y + 1.1, s * (r1 - .05))], .03, 'sperr', 6); i % 2 or w.beam((c * r1 * .97, y, s * r1 * .97), (c * r0, y - .85, s * r0), .07, .07, 'iron', 0)


def rad(w, x, y, z, r, rx=PI / 2, ry=0, mat='signal'):
    """Handrad auf einer Spindel, Achse nach vorn."""
    w.at(x, y, z, 0, ry); w.tube([(r * math.cos(a), r * math.sin(a), .22) for a in (2 * PI * q / 20 for q in range(21))], r * .1, mat, 7); [w.tube([(0, 0, .22), (r * math.cos(a), r * math.sin(a), .22)], r * .065, mat, 5) for a in (q * 2 * PI / 5 for q in range(5))]; w.tube([(0, 0, -.3), (0, 0, .3)], r * .15, 'steel', 8); w.pop()


def halde(w, x, z, rx, rz, h, mat='schwefel', y=0.0, n=46):
    """Aufgeschuetteter Haufen mit Rinnen und unruhigem Fuss."""
    a0, b0 = w.r.uniform(0, 6), w.r.uniform(0, 6); o = w.lathe([(0, h), (.07, h * .99), (.2, h * .9), (.36, h * .72), (.52, h * .5), (.68, h * .3), (.82, h * .14), (.94, h * .04), (1.06, -.5), (1.1, -2.2)], mat, n, mod=lambda a, i: 1 + .1 * math.sin(a * 2 + a0) + .06 * math.sin(a * 5 + b0 + i * .5) + .035 * math.sin(a * 13 + a0 * 2))
    o.matrix_world = w.m[-1] @ Matrix.Translation((x, y, z)) @ Matrix.Diagonal((rx, 1, rz, 1)); return o


def zapfen(w, x, y, z, l, r, mat='schwefel'):
    """Erstarrter Tropfen, der nach unten spitz ausläuft."""
    k = w.r.uniform(-.1, .1); w.tube([(x + k * t * t, y - l * t, z + k * .6 * t) for t in (0, .2, .45, .7, .9, 1)], [r, r * .86, r * .6, r * .36, r * .15, .012], mat, 8)


def strahler(w, x, y, z, ry=0, mat='warm'): w.at(x, y, z, .35, ry); w.box(.5, .34, .26, 0, 0, 0, 'dark', .04); w.box(.42, .26, .05, 0, 0, .14, mat, 0); w.pop()


# ---------------------------------------------------------------- Malastare: Schwefelwerke
def kolonne():
    """Trennkolonne mit Nebenturm, Waermetauscher, Stegen und Leitungen."""
    w = Work(5101); sockel(w, 13, 9.5); w.at(-2.9, 0, -.4)
    w.lathe([(2.25, .4), (2.25, .75), (2.02, .8), (2.02, 3.6), (1.62, 4.9), (1.62, 15.6), (1.3, 16.8), (1.3, 21.8), (1.1, 22.7), (.45, 23.3), (.3, 23.4), (.3, 23.9)], 'creme', 48); [flansch(w, r, y) for r, y in ((1.62, 7.1), (1.62, 11.9), (1.3, 17.6))]; [reif(w, 1.62, 5.6 + k * 1.72, .1, .05, 'creme') for k in range(6)]
    buehne(w, 1.66, 2.85, 6.2, .2, 4.9); buehne(w, 1.66, 2.75, 12.6, -1.2, 3.4); buehne(w, 1.34, 2.5, 18.4); leiter(w, 1.95, 1.4, .5, 6.2, .6); leiter(w, .2, 2.05, 6.3, 12.6, 0); leiter(w, -1.7, .9, 12.7, 18.4, -1.1)
    for k in range(9): a = .5 + k * .66; w.at(0, 2.3, 0, 0, -a); w.box(.06, 1.3, .7, 2.05, 0, 0, 'rust' if k % 3 == 0 else 'creme', .02); w.pop()
    halde(w, 1.2, 1.6, 1.9, 1.4, .8, 'schwefel2', .4); w.pop(); w.at(3.6, 0, -1.6)
    w.lathe([(1.5, .4), (1.32, .8), (1.32, 13.2), (1.05, 14.3), (.4, 14.9), (.25, 15.6)], 'rost2', 40); [reif(w, 1.32, 2.4 + k * 2.35, .2, .12, 'oliv') for k in range(5)]; flansch(w, 1.32, 8.2, 16); buehne(w, 1.36, 2.4, 9.6, -.4, 4.2); leiter(w, 1.5, .6, .5, 9.6, 1.1); w.pop()
    w.at(.6, 2.1, 2.7, 0, 0, PI / 2); w.lathe([(.01, -4.4), (.7, -4.3), (1.0, -3.9), (1.0, 3.9), (.7, 4.3), (.01, 4.4)], 'oliv', 36, bevel=.03); [reif(w, 1.0, y, .16, .1, 'steel', 36) for y in (-3.6, -1.2, 1.2, 3.4)]; w.pop()
    for x in (-2.2, 3.4): w.box(.5, 1.5, 1.7, x, 1.0, 2.7, 'stone', .08)
    rohr(w, [(-2.9, 23.8, -.4), (-2.9, 25.2, -.4), (1.4, 25.2, -.4), (1.4, 16.5, -.4), (3.6, 16.5, -1.6), (3.6, 15.4, -1.6)], .3, 'creme'); rohr(w, [(-1.2, 9.2, -.2), (.9, 9.2, .4), (.9, 4.2, .9), (.9, 3.0, 2.6)], .22, 'rost2'); rohr(w, [(4.6, 5.2, -.9), (5.7, 5.2, -.2), (5.7, 1.0, 1.2), (5.7, 1.0, 4.6)], .2, 'steel'); rohr(w, [(4.9, 2.1, 2.7), (5.9, 2.1, 2.7), (5.9, .9, 2.7), (6.9, .9, 2.7), (6.9, -1, 2.7)], .24, 'oliv'); rohr(w, [(-4.9, 1.6, -.4), (-5.8, 1.6, 1.4), (-5.8, 1.6, 4.4), (-5.8, -1, 4.4)], .26, 'rost2')
    for k in range(4): rohr(w, [(-5.9 + k * .34, .75, -4.2), (-5.9 + k * .34, .75, 3.0 + k * .3), (-4.4 + k * 1.4, .75, 3.9 + k * .06), (-4.4 + k * 1.4, 1.5, 3.9)], .09, ('steel', 'brass', 'oliv', 'steel')[k], n=8)
    rad(w, .9, 5.4, 1.1, .42); rad(w, 5.7, 3.0, .7, .36); rad(w, -5.8, 1.6, 2.9, .5); w.box(1.5, 1.9, .5, 3.7, 1.4, 4.2, 'hull2', .05); w.box(1.1, .6, .06, 3.7, 1.8, 4.47, 'dark', 0); [w.lathe([(.01, 0), (.13, 0), (.13, .05), (.01, .05)], 'glaze3', 16).matrix_world.__setattr__('translation', V((3.35 + q * .34, 1.3, 4.5))) for q in range(3)]
    [strahler(w, x, y, z, ry) for x, y, z, ry in ((-.6, 7.4, 1.9, .5), (-4.6, 13.8, 1.6, -.7), (5.5, 10.9, -.4, .9))]; w.box(.3, .3, .3, -2.9, 25.7, -.4, 'alarm', .08); halde(w, 5.6, 3.9, 1.6, 1.2, .9, 'schwefel', .2); return w


def gasglocke():
    """Gasglocke: haengt in einem Fuehrungsgeruest und steigt mit dem Druck."""
    w = Work(5111); w.lathe([(8.5, -5.5), (8.5, .5), (7.9, .55), (7.9, 3.4), (7.7, 3.5), (7.5, 3.4), (7.5, .6)], 'rost2', 64, bevel=.03); [reif(w, 7.9, y, .2, .16, 'iron', 64) for y in (1.1, 2.2, 3.15)]
    for k in range(32): a = 2 * PI * k / 32; w.at(0, 0, 0, 0, a); w.box(.14, 2.8, .1, 0, 1.95, 7.97, 'rust' if k % 5 == 0 else 'rost2', .02); w.pop()
    w.lathe([(7.3, 1), (7.3, 8.6), (7.0, 9.0), (5.6, 9.9), (3.4, 10.6), (1.1, 10.9), (.6, 11.0), (.6, 11.7), (.01, 11.8)], 'oliv', 64, mod=lambda a, i: 1 + (.004 * math.sin(a * 24) if 1 < i < 6 else 0)); [reif(w, 7.3, y, .14, .09, 'creme', 64) for y in (4.1, 5.8, 7.5, 8.4)]
    for k in range(24): a = 2 * PI * k / 24; c, s = math.cos(a), math.sin(a); w.tube([(c * r, y, s * r) for r, y in ((7.02, 9.05), (5.64, 9.96), (3.42, 10.66), (1.14, 10.96))], .045, 'creme', 5)
    for k in range(10):
        a = 2 * PI * k / 10 + .16; c, s = math.cos(a), math.sin(a); fachwerk(w, (c * 9.0, -1.2, s * 9.0), (c * 9.0, 14.2, s * 9.0), .62, 10, 'iron', .05, .7); w.box(1.2, .9, 1.2, c * 9.0, 0, s * 9.0, 'stone', .08, 0, -a); w.at(c * 8.35, 8.7, s * 8.35, 0, -a); w.box(.5, .3, .26, .1, 0, 0, 'sperr', .04); w.lathe([(.01, -.06), (.24, -.06), (.24, .06), (.01, .06)], 'steel', 18); w.pop()
    for y in (7.0, 14.0): P = [(9.0 * math.cos(2 * PI * q / 40), y, 9.0 * math.sin(2 * PI * q / 40)) for q in range(41)]; w.tube(P, .13, 'iron', 8); w.tube([(x, y - .5, z) for x, y, z in P], .07, 'iron', 6)
    for k in range(20):
        for y0, y1 in ((7.0, 13.5),):
            if k % 2 == 0: a, b = 2 * PI * k / 20 + .16, 2 * PI * (k + 2) / 20 + .16; w.rope((9 * math.cos(a), y0, 9 * math.sin(a)), (9 * math.cos(b), y1, 9 * math.sin(b)), 0, .035, 'steel', 2); w.rope((9 * math.cos(b), y0, 9 * math.sin(b)), (9 * math.cos(a), y1, 9 * math.sin(a)), 0, .035, 'steel', 2)
    for k in range(26): a = .9 + k * .055; w.at(0, 0, 0, 0, a); w.box(.3, .05, 1.0, 0, .55 + k * .118, 8.5, 'iron', .01); w.pop()
    w.tube([(9.0 * math.sin(.9 + k * .055), 1.5 + k * .118, 9.0 * math.cos(.9 + k * .055)) for k in range(26)], .03, 'sperr', 6)
    rohr(w, [(-4.2, 1.6, 7.2), (-4.2, 1.6, 10.4), (-9.4, 1.6, 10.4), (-9.4, -2, 10.4)], .5, 'creme'); rad(w, -4.2, 1.6, 10.7, .62); w.lathe([(.34, 11.6), (.34, 13.4), (.5, 13.5), (.5, 13.8), (.01, 14.1)], 'steel', 16); w.box(.34, .34, .34, 9.0 * math.cos(.16), 14.6, 9.0 * math.sin(.16), 'alarm', .08)
    halde(w, 3.5, 8.6, 2.6, 1.5, 1.2, 'schwefel'); halde(w, -7.4, 4.6, 1.6, 2.4, .9, 'schwefel2'); [strahler(w, 8.7 * math.cos(a), 3.9, 8.7 * math.sin(a), PI / 2 - a) for a in (1.1, 2.0)]; return w


def rohrknoten():
    """Verteiler: fuenf Leitungen, Schieber mit Handraedern, ein Abblaserohr."""
    w = Work(5121); sockel(w, 13.5, 7.4); mats = ('creme', 'rost2', 'oliv', 'creme', 'steel')
    for k in range(5):
        z = -2.6 + k * 1.28; y = 1.5 + (k % 2) * .5; r = .34 - .03 * (k % 3); up = 3.2 + .5 * ((k * 2) % 3); rohr(w, [(-8.2, -1.5, z), (-7.2, y, z), (-2.0 + k * .7, y, z), (-2.0 + k * .7, up, z), (2.2 + k * .5, up, z), (2.2 + k * .5, y, z), (7.2, y, z), (8.2, -1.5, z)], r, mats[k], n=14); [w.box(.5, y - .2, .36, x, (y - .2) / 2 + .1, z, 'stone', .05) for x in (-5.4, 5.2)]
        for x in (-4.3, 4.4): w.lathe([(.01, 0), (r * 1.8, 0), (r * 1.8, .5), (.01, .5)], 'iron', 20).matrix_world = w.m[-1] @ Matrix.Translation((x + .25, y, z)) @ Matrix.Rotation(PI / 2, 4, 'Z'); w.box(r * 1.5, r * 2.6, r * 1.5, x, y + r * 1.7, z, 'oliv', .05); w.at(x, y + r * 3.2, z, -PI / 2); rad(w, 0, 0, 0, .44 - .04 * k); w.pop()
    w.lathe([(.7, .4), (.55, .7), (.42, 1.0), (.42, 8.6), (.6, 8.7), (.6, 9.3), (.42, 9.35)], 'rost2', 24).matrix_world.__setattr__('translation', V((.6, 0, 2.9))); w.at(.6, 0, 2.9); [reif(w, .42, y, .16, .12, 'iron', 24) for y in (3.0, 5.8)]; w.pop(); [w.rope((.6, 8.2, 2.9), p, 0, .025, 'steel', 2) for p in ((-3.4, .4, 3.4), (4.4, .4, 3.4), (.6, .4, -3.3))]
    w.at(-4.6, .45, 3.1); w.box(2.0, 2.2, .3, 0, 1.3, 0, 'hull2', .05); [w.lathe([(.01, 0), (.24, 0), (.24, .07), (.01, .07)], 'glaze3', 20).matrix_world.__setattr__('translation', V((-4.6 + x, .45 + y, 3.27))) for x, y in ((-.6, 1.9), (0, 1.9), (.6, 1.9), (-.3, 1.2), (.35, 1.2))]; w.box(.2, .2, .1, .8, .6, .18, 'alarm', .02); w.pop()
    for k in range(7): zapfen(w, w.r.uniform(-1, 3), w.r.uniform(2.9, 3.9), w.r.uniform(-2.6, 2.6), w.r.uniform(.5, 1.3), .09)
    halde(w, 2.4, 1.8, 2.2, 1.6, 1.0, 'schwefel', .3); halde(w, -3.2, -1.4, 1.7, 1.2, .6, 'schwefel2', .3); [strahler(w, x, 4.6, 3.0) for x in (-1.9, 3.4)]; return w


def wippe():
    """Foerderpumpe: zwei gegenlaeufige Wippen auf einem Bock, Gewichte als Scheiben."""
    w = Work(5131); sockel(w, 11, 7)
    for s, tilt in ((-1, .2), (1, -.17)):
        z = s * 1.9; [w.beam((x, .4, z + q * .9), (0, 6.1, z + q * .34), .34, .26, 'oliv') for x in (-2.0, 2.0) for q in (-1, 1)]; [w.beam((-1.35, 2.3, z + q * .72), (1.35, 2.3, z + q * .72), .18, .14, 'iron') for q in (-1, 1)]; w.tube([(0, 6.2, z - .8), (0, 6.2, z + .8)], .26, 'steel', 14)
        w.at(0, 6.35, z, 0, 0, tilt); w.slab([(-4.3, -.2), (-3.6, .45), (0, .85), (3.6, .5), (4.5, .2), (4.5, -.25), (0, -.5), (-3.6, -.55)], .5, 'sperr', .05); w.box(7.2, .12, .74, 0, .55, 0, 'iron', .03, 0, 0, 0)
        arc = [(4.5 + 1.1 * math.cos(a) * .55, 2.1 * math.sin(a)) for a in (-.95 + 1.9 * i / 12 for i in range(13))]; w.slab([(4.1, 1.5), (4.1, -1.5)] + arc, .62, 'rost2', .05); w.tube([(x + .06, y, 0) for x, y in arc], .05, 'steel', 6); [w.lathe([(.01, -.34), (1.25, -.34), (1.25, .34), (.01, .34)], 'iron', 30, bevel=.05).matrix_world.__setattr__('translation', w.m[-1] @ V((-4.5, 0, 0)))]; w.pop()
        cx = 4.5 + .6; y1 = 6.35 + 4.9 * math.sin(tilt) - 1.0; w.tube([(cx, y1 + .8, z), (cx, .9, z)], .05, 'steel', 6); w.lathe([(.5, .3), (.5, .8), (.28, .9), (.28, 1.7), (.4, 1.75), (.4, 2.0), (.1, 2.05)], 'brass', 20).matrix_world.__setattr__('translation', V((cx, 0, z))); rohr(w, [(cx, 1.3, z), (cx, 1.3, z + s * 1.5), (cx - 1.8, .8, z + s * 1.5), (cx - 4, .8, z + s * 1.5)], .13, 'steel', n=8); w.tube([(-4.2, 6.35 - 4.2 * math.sin(tilt), z), (-3.4, 2.0, z * .55)], .11, 'steel', 8)
    w.box(3.0, 1.9, 2.6, -3.5, 1.4, 0, 'hull2', .1); [w.box(2.4, .07, .1, -3.5, 1.0 + k * .2, 1.33, 'dark', 0) for k in range(5)]; w.lathe([(.01, -.5), (1.1, -.5), (1.1, .5), (.01, .5)], 'iron', 30, bevel=.06).matrix_world = w.m[-1] @ Matrix.Translation((-3.4, 2.2, 0)) @ Matrix.Rotation(PI / 2, 4, 'X'); w.lathe([(.22, 2.3), (.22, 3.9), (.3, 4.0), (.3, 4.3), (.2, 4.3)], 'rust', 14).matrix_world.__setattr__('translation', V((-4.5, 0, -.9)))
    halde(w, 3.8, 0, 1.5, 2.6, .7, 'schwefel2', .3); strahler(w, 0, 7.2, 2.5); w.box(.26, .26, .26, 0, 7.5, 0, 'alarm', .06); return w


def schwefelberg():
    """Halde unter einem Foerderband, das aus dem Nichts zu kommen scheint."""
    w = Work(5141); halde(w, 3.4, .4, 8.2, 7.2, 6.6, 'schwefel', n=72); halde(w, -3.2, 3.6, 4.2, 3.4, 2.6, 'schwefel'); halde(w, 8.6, 4.2, 3.2, 2.6, 1.7, 'schwefel2'); A, B = V((-14.5, 1.2, -1.6)), V((3.4, 9.6, 0.2)); d = (B - A).normalized()
    for s in (-1, 1): fachwerk(w, A + V((0, 0, s * .75)), B + V((0, 0, s * .75)), .7, 15, 'oliv', .05, .7)
    w.beam(A + V((0, .52, 0)), B + V((0, .52, 0)), 1.1, .07, 'rubber', 0); [w.tube([A.lerp(B, t) + V((0, .42, -.7)), A.lerp(B, t) + V((0, .42, .7))], .1, 'steel', 8) for t in (k / 16 for k in range(17))]; [w.tube([p + V((0, .45, -.8)), p + V((0, .45, .8))], .42, 'iron', 18) for p in (A, B)]
    for t, sp in ((.34, 1.3), (.72, 1.6)):
        p = A.lerp(B, t); [w.beam((p.x + q * .5, -3, p.z + s * sp * 1.5), (p.x, p.y - .3, p.z + s * .75), .2, .2, 'rost2') for s in (-1, 1) for q in (-1, 1)]; w.beam((p.x, p.y * .45, p.z - sp), (p.x, p.y * .45, p.z + sp), .13, .13, 'iron')
    w.slab([(-.9, .9), (.9, .9), (.5, -.9), (-.5, -.9)], 1.5, 'rost2', .05, Matrix.Translation((4.4, 8.6, .2))); w.box(3.4, 3.0, 3.2, -15.6, .6, -1.6, 'oliv', .12); w.box(2.2, 1.1, 2.2, -15.6, 2.6, -1.6, 'rost2', .08, 0, 0, 0, 1.5); [w.box(2.6, .08, .1, -15.6, .3 + k * .22, .03, 'dark', 0) for k in range(6)]; w.box(1.0, 1.9, .1, -16.6, .1, .04, 'creme', .03)
    for k in range(18): a = w.r.uniform(0, 6.3); q = w.r.uniform(.8, 1.15); s = w.r.uniform(.25, .9); w.box(s * 1.2, s, s, 3.4 + 8 * q * math.cos(a), s * .2, .4 + 7 * q * math.sin(a), w.r.choice(('schwefel', 'schwefel2')), .05, a, a * 2, a)
    leiter(w, -14.0, .3, -1, 2.0, .2, False); [strahler(w, p.x, p.y + 1.5, p.z + .9) for p in (A.lerp(B, .5), B)]; w.box(.3, .3, .3, B.x, B.y + 1.3, B.z, 'alarm', .07); return w


def druckkapsel():
    """Wohnkapsel der Arbeiter auf Stelzen. Draussen haengen noch die Schutzanzuege."""
    w = Work(5151); [sockel(w, 2.0, 4.6, x, 0, .3) for x in (-4.0, 4.0)]
    for x in (-4.0, 4.0): w.slab([(-2.5, .2), (2.5, .2), (2.2, 2.4), (1.4, 1.9), (0, 1.55), (-1.4, 1.9), (-2.2, 2.4)], .5, 'oliv', .05, Matrix.Translation((x, 0, 0)) @ Matrix.Rotation(PI / 2, 4, 'Y'))
    w.at(0, 3.9, 0, 0, 0, PI / 2); w.lathe([(.01, -7.0), (.9, -6.85), (1.8, -6.2), (2.35, -5.1), (2.45, -4.4), (2.45, 4.4), (2.35, 5.1), (1.8, 6.2), (.9, 6.85), (.01, 7.0)], 'creme', 48); [reif(w, 2.45, y, .22, .1, 'rost2', 48) for y in (-4.5, -1.6, 1.4, 4.3)]; w.pop()
    for k in range(5):
        x = -3.4 + k * 1.5
        if k == 2: continue
        w.at(x, 4.5, 2.32, -.26); w.lathe([(.01, 0), (.5, 0), (.5, .16), (.36, .2), (.36, .1), (.01, .1)], 'steel', 26).matrix_world = w.m[-1] @ Matrix.Rotation(PI / 2, 4, 'X'); w.lathe([(.01, .11), (.35, .11), (.35, .13), (.01, .13)], 'warm' if k != 3 else 'dark', 22).matrix_world = w.m[-1] @ Matrix.Rotation(PI / 2, 4, 'X'); w.pop()
    w.box(1.9, 2.5, .9, -.4, 3.7, 2.35, 'rost2', .14); w.at(-.4, 3.7, 2.85); w.lathe([(.01, 0), (.78, 0), (.82, .1), (.7, .16), (.01, .18)], 'oliv', 30).matrix_world = w.m[-1] @ Matrix.Rotation(PI / 2, 4, 'X'); w.pop(); rad(w, -.4, 3.7, 3.0, .42); w.box(4.2, .1, 1.5, -.1, 2.35, 3.2, 'iron', .02)
    [w.tube([(x, 2.4, 3.9), (x, 3.45, 3.9)], .03, 'sperr', 6) for x in (-2.1, -1.1, .9, 1.9)]; [w.tube([(-2.1, y, 3.9), (-1.1, y, 3.9)], .03, 'sperr', 6) for y in (2.95, 3.45)]; [w.tube([(.9, y, 3.9), (1.9, y, 3.9)], .03, 'sperr', 6) for y in (2.95, 3.45)]; [w.box(1.5, .07, .34, -.1, 2.1 - k * .32, 4.1 + k * .34, 'iron', .01) for k in range(6)]; [w.beam((-.1 + s * .8, 2.3, 3.9), (-.1 + s * .8, .1, 6.0), .08, .2, 'iron', 0) for s in (-1, 1)]
    # Haken mit drei Anzuegen, einer ist heruntergefallen
    w.tube([(2.6, 3.9, 2.9), (5.9, 3.9, 2.6)], .05, 'steel', 8); [w.tube([(x, 3.9, z - .5), (x, 3.9, z)], .05, 'steel', 6) for x, z in ((2.6, 2.9), (5.9, 2.6))]
    def anzug(x, y, z, lean=0, lie=False):
        w.at(x, y, z, PI / 2 if lie else 0, lean, 0 if lie else lean * .3); w.lathe([(.05, 0), (.24, .05), (.27, .35), (.3, .62), (.2, .74), (.16, .8)], 'sperr', 16); w.lathe([(.01, .78), (.2, .82), (.22, .98), (.14, 1.1), (.01, 1.13)], 'glaze3', 16); w.box(.26, .12, .1, 0, .97, .17, 'dark', .03)
        [w.tube([(s * .25, .66, 0), (s * .36, .3, .05), (s * .33, -.02, .1)], [.1, .085, .07], 'sperr', 8) for s in (-1, 1)]; [w.tube([(s * .11, .05, 0), (s * .13, -.4, .03), (s * .12, -.82, .0)], [.12, .1, .09], 'sperr', 8) for s in (-1, 1)]; [w.box(.17, .1, .28, s * .12, -.9, .05, 'rubber', .03) for s in (-1, 1)]; w.box(.3, .42, .16, 0, .42, -.27, 'hull2', .04); w.pop()
    for k, x in enumerate((3.0, 3.8, 5.3)): anzug(x, 2.72, 2.85 - k * .1, (-.1, .12, .06)[k])
    anzug(4.7, .32, 4.4, .8, True); w.tube([(-5.0, 6.2, -.4), (-5.0, 8.6, -.4)], .05, 'steel', 6); w.lathe([(.01, 0), (.5, .12), (.62, .3), (.56, .3), (.01, .1)], 'creme', 24).matrix_world = w.m[-1] @ Matrix.Translation((-5.0, 8.3, -.2)) @ Matrix.Rotation(1.1, 4, 'X'); rohr(w, [(5.0, 6.1, 0), (5.0, 7.3, 0), (6.9, 7.3, 0), (6.9, -1, 0)], .18, 'rost2'); [w.lathe([(.01, 0), (.4, 0), (.42, .1), (.4, 1.1), (.01, 1.12)], m, 18).matrix_world.__setattr__('translation', V((x, .0, z))) for x, z, m in ((-3.0, 3.2, 'oliv'), (-3.9, 3.6, 'rost2'), (-2.4, 4.0, 'sperr'))]
    halde(w, -5.4, 2.4, 1.9, 1.4, .7, 'schwefel2'); strahler(w, 1.5, 6.5, 2.0); return w


def leck():
    """Geborstene Hauptleitung. Was austrat, ist zu einer Kaskade erstarrt."""
    w = Work(5161); R = 1.55
    for x in (-9.2, -5.0, 5.0, 9.2): sockel(w, 1.5, 4.0, x, 0, .5); w.slab([(-1.9, .4), (1.9, .4), (1.7, 2.1), (1.0, 1.5), (0, 1.25), (-1.0, 1.5), (-1.7, 2.1)], .6, 'stone', .06, Matrix.Translation((x, 0, 0)) @ Matrix.Rotation(PI / 2, 4, 'Y'))
    for s in (-1, 1):
        w.at(0, 2.8, 0, 0, 0, PI / 2); w.lathe([(R, s * 2.5), (R, s * 11.4), (R - .12, s * 11.4), (R - .12, s * 2.5)], 'creme' if s < 0 else 'rost2', 48); [flansch(w, R, s * y, 24) for y in (4.0, 7.2, 10.6)]; w.pop(); rohr(w, [(s * 11.3, 2.8, 0), (s * 13.2, 2.8, 0), (s * 13.2, -3, 0)], R * .98, 'creme' if s < 0 else 'rost2', n=30, fl=False)
        for k in range(13):  # aufgerissene Raender
            a = 2 * PI * k / 13 + w.r.uniform(-.15, .15); l = w.r.uniform(.5, 1.5); o = w.r.uniform(.1, .75) * (1.3 if math.sin(a) > 0 else .5); c, q = math.cos(a), math.sin(a); t = .3; w.slab([(-.34, 0), (.34, 0), (.1 + w.r.uniform(-.1, .1), l)], .07, 'rost2' if k % 3 else 'rust', .01, Matrix.Translation((s * 2.5, 2.8 + q * R, c * R)) @ Matrix.Rotation(PI / 2 - a, 4, 'X') @ Matrix.Rotation(s * -(PI / 2 - o * t * 3), 4, 'Z'))
    halde(w, .2, .9, 4.6, 4.2, 2.5, 'schwefel', n=64); halde(w, -1.0, 3.8, 3.2, 3.0, 1.1, 'schwefel'); halde(w, 2.8, 2.6, 2.0, 2.4, .9, 'schwefel2')
    for k in range(40): a = w.r.uniform(-.3, PI + .3); s = w.r.choice((-1, 1)); zapfen(w, s * w.r.uniform(1.6, 2.7), 2.8 + R * .9 * math.sin(a) - .1, R * math.cos(a) * 1.02, w.r.uniform(.5, 2.3), w.r.uniform(.07, .2), 'schwefel' if k % 4 else 'schwefel2')
    for k in range(9): h = w.r.uniform(.6, 2.2); x, z = w.r.uniform(-2, 2.2), w.r.uniform(-.4, 2.4); w.tube([(x, 1.2, z), (x + .05, 1.2 + h * .6, z), (x, 1.2 + h, z)], [.34, .16, .03], 'schwefel', 9)
    [w.tube([(x, -.4, 6.3), (x, 1.1, 6.3)], .05, 'sperr', 6) for x in (-5, -1.8, 1.6, 5)]; [w.rope((a, .95, 6.3), (b, .95, 6.3), .16, .03, 'alarm' if False else 'signal', 7) for a, b in ((-5, -1.8), (-1.8, 1.6), (1.6, 5))]; w.box(1.5, 1.0, .06, 3.3, 1.5, 6.3, 'sperr', .02); leiter(w, -6.9, 1.7, 0, 4.2, 0, False); return w


def fackel():
    """Fackelturm: drei Beine, ein Gasrohr, oben brennt es."""
    w = Work(5171); H = 30; top = [(.7 * math.cos(a), H, .7 * math.sin(a)) for a in (q * 2 * PI / 3 + PI / 6 for q in range(3))]; foot = [(5.0 * math.cos(a), 0, 5.0 * math.sin(a)) for a in (q * 2 * PI / 3 + PI / 6 for q in range(3))]
    for f, t in zip(foot, top): sockel(w, 2.0, 2.0, f[0], f[2], .6); w.tube([V(f).lerp(V(t), k) for k in (0, .5, 1)], .2, 'rost2', 10)
    for k in range(9):
        a, b = k / 9, (k + 1) / 9; P = lambda i, s: V(foot[i % 3]).lerp(V(top[i % 3]), s)
        for i in range(3): w.tube([P(i, b), P(i + 1, b)], .085, 'iron', 6); w.tube([P(i, a), P(i + 1, b)], .055, 'iron', 6); w.tube([P(i + 1, a), P(i, b)], .055, 'iron', 6)
    w.lathe([(1.3, -3), (1.3, .7), (.95, 1.0), (.95, 4.2), (.6, 5.2), (.6, H + 1.4), (.8, H + 1.5), (.8, H + 2.5), (1.15, H + 3.0), (1.15, H + 4.1), (1.0, H + 4.1), (1.0, H + 3.2)], 'creme', 28); w.lathe([(.01, H + 3.3), (.98, H + 3.3)], 'glut', 24); [flansch(w, .6, y, 12) for y in (9, 15, 21, 27)]
    w.lathe([(1.5, H + 2.2), (2.1, H + 4.5), (2.0, H + 4.5), (1.4, H + 2.2)], 'rust', 26); [w.beam((1.1 * math.cos(a), H + 2.4, 1.1 * math.sin(a)), (1.8 * math.cos(a), H + 3.4, 1.8 * math.sin(a)), .1, .1, 'iron', 0) for a in (q * PI / 3 for q in range(6))]
    buehne(w, .7, 2.3, H - .4); buehne(w, .66, 2.9, 14.6, .3, 5.6); leiter(w, .75, .65, 5, 14.5, .9); leiter(w, -.3, .9, 14.8, H - .6, -.3); rohr(w, [(1.2, 2.2, 0), (4.0, 2.2, 1.2), (4.0, 2.2, 6.2), (4.0, -2, 6.2)], .42, 'creme'); rad(w, 4.0, 2.2, 6.6, .55); w.box(2.2, 1.9, 1.6, -3.0, .9, 3.6, 'oliv', .1); halde(w, -.6, 2.2, 2.4, 1.6, .8, 'schwefel'); [w.box(.3, .3, .3, x, y, z, 'alarm', .07) for x, y, z in ((2.3, H + .8, 0), (-2.0, H + .8, 1.1), (2.6, 16.0, 1.0))]; return w


# ---------------------------------------------------------------- Mustafar: Schmelze ohne Menschen
def tiegelkran():
    """Giesskran: ein Tiegel haengt gekippt in einem schweren Bock, unten stehen die Formen."""
    w = Work(5201)
    for s in (-1, 1):
        sockel(w, 2.8, 8.4, s * 6.6, 0, .5, 'basalt'); [w.beam((s * 6.6, .4, q * 3.4), (s * 6.0, 11.6, q * .9), .9, .7, 'russ', .08) for q in (-1, 1)]; [w.beam((s * 6.5, y, -3.4 + y * .2), (s * 6.5, y, 3.4 - y * .2), .5, .5, 'iron') for y in (3.4, 7.6)]; w.beam((s * 6.45, 3.4, -2.6), (s * 6.2, 7.6, 1.8), .34, .34, 'iron')
        for r in range(4):
            for c in range(3): w.r.random() > .12 and w.box(.2, 1.5, 1.5 - r * .18, s * (7.25 - r * .16), 1.5 + r * 1.75, (c - 1) * (1.6 - r * .18), ('keramik2', 'keramik2', 'keramik', 'keramik')[r], .05, 0, 0, s * .06)
    for z in (-.95, .95): w.box(15.4, 1.5, .5, 0, 12.1, z, 'russ', .08); [w.box(.12, 1.7, .62, -7 + k * 1.4, 12.1, z, 'iron', .02) for k in range(11)]
    w.box(15.8, .2, 2.7, 0, 13.0, 0, 'iron', .04); w.box(3.6, 1.7, 2.9, -1.0, 13.9, 0, 'signal', .12); [w.box(2.9, .07, .1, -1.0, 13.4 + k * .2, 1.48, 'dark', 0) for k in range(6)]; [w.tube([(-1.0 + x, 14.4, -1.7), (-1.0 + x, 14.4, 1.7)], .5, 'iron', 22) for x in (-1.0, 1.0)]
    [w.tube([(-1.0 + x, 13.2, z), (-.75 + x * .9, 8.3, z * 1.25)], .09, 'steel', 7) for x in (-1.1, 1.1) for z in (-.5, .5)]; w.box(3.5, .7, .7, -.8, 8.2, 0, 'russ', .08)
    w.at(-.8, 6.4, 0, 0, 0, -.42); [w.beam((q * 2.15, 1.6, 0), (q * 2.15, -.3, 0), .42, .3, 'iron') for q in (-1, 1)]; w.lathe([(.01, -2.3), (1.15, -2.25), (1.55, -1.8), (1.95, .9), (2.05, 1.2), (2.05, 1.5), (1.75, 1.5), (1.7, .95), (.01, .95)], 'keramik2', 44, bevel=.02); [reif(w, r, y, .24, .12, 'iron', 44) for r, y in ((1.68, -1.0), (1.86, .2))]; w.lathe([(.01, .98), (1.68, .98)], 'glut', 36); w.box(.9, .3, .7, 1.95, 1.3, 0, 'keramik2', .05, 0, 0, .2); w.box(.9, .08, .4, 2.0, 1.48, 0, 'glut', 0, 0, 0, .2); [w.tube([(s * 1.9, .1, 0), (s * 2.5, .1, 0)], .3, 'steel', 14) for s in (-1, 1)]; w.pop()
    w.tube([(1.6, 6.3, 0), (1.95, 5.2, 0), (2.05, 3.6, 0), (2.05, 1.5, 0)], [.16, .12, .1, .13], 'glut', 9)
    for k in range(5): x = -4.6 + k * 2.25; w.box(1.9, 1.3, 2.7, x, .6, 0, 'keramik2', .1, 0, 0, 0, .94); w.box(1.4, .1, 2.1, x, 1.27, 0, 'glut' if k in (2, 3) else 'schlacke', .02); w.box(2.0, .2, 2.8, x, .1, 0, 'iron', .03)
    for k in range(14): zapfen(w, 2 + w.r.uniform(-1.5, 1.5), 1.2, 1.4 + w.r.uniform(-.1, .2), w.r.uniform(.3, .9), .09, 'schlacke')
    halde(w, 2.4, 2.6, 2.6, 1.6, .8, 'schlacke'); [strahler(w, x, 11.2, 1.3) for x in (-5, 5)]; [w.box(.34, .34, .34, x, 13.4, 0, 'alarm', .08) for x in (-7.4, 7.4)]; leiter(w, -7.7, 0, .4, 12.9, -PI / 2); return w


def rippenturm():
    """Kuehlturm aus gestapelten Rippen, zwischen ihnen steht die Hitze."""
    w = Work(5211); sockel(w, 9, 9, 0, 0, .5, 'basalt'); n = 15; R = lambda t: 3.9 - 1.9 * t + .9 * t * t
    for k in range(8): a = 2 * PI * k / 8 + .2; w.beam((4.0 * math.cos(a), .4, 4.0 * math.sin(a)), (3.2 * math.cos(a), 4.0, 3.2 * math.sin(a)), .5, .4, 'russ', .06)
    w.lathe([(2.1, 3.0), (2.1, 4.0), (1.5, 4.6), (1.2, 19.6), (1.5, 20.0), (1.5, 21.0), (1.1, 21.1), (1.05, 19.8)], 'schlacke', 36); w.lathe([(.01, 20.4), (1.1, 20.4)], 'glut', 26)
    for k in range(n):
        t = k / (n - 1); r = R(t); y = 4.3 + k * 1.02; m = 'keramik2' if k < 5 or k > 12 else 'keramik'; w.lathe([(1.1, y), (r, y + .14), (r + .1, y + .26), (r, y + .38), (1.1, y + .46)], m, 54, mod=lambda a, i, k=k: 1 + (.012 * math.sin(a * 27 + k) if 0 < i < 4 else 0)); w.lathe([(1.34, y + .5), (1.38, y + .74), (1.34, y + .98)], 'glut' if k in (1, 2, 4) else 'schlacke', 36)
        for q in range(6): a = 2 * PI * q / 6 + (k % 2) * .5; w.box(.3, .62, .3, (r - .5) * math.cos(a), y + .74, (r - .5) * math.sin(a), 'iron', .03, 0, -a)
    for a in (.5, 2.3, 4.4): c, s = math.cos(a), math.sin(a); rohr(w, [(c * 5.2, -1, s * 5.2), (c * 5.2, 3.2, s * 5.2), (c * 4.5, 5.0, s * 4.5), (c * 3.5, 14.6, s * 3.5), (c * 2.0, 16.4, s * 2.0)], .3, 'russ', n=12)
    buehne(w, 4.2, 5.6, 3.9, .7, 3.9); leiter(w, 2.2, 4.9, .4, 3.9, .3, False); w.box(2.6, 2.3, 1.6, -3.4, 1.4, 5.0, 'russ', .1); [w.box(2.0, .08, .1, -3.4, .8 + k * .24, 5.84, 'dark', 0) for k in range(6)]; w.box(.3, .2, .08, -2.5, 2.2, 5.84, 'signal', .02); rad(w, -1.4, 1.5, 5.5, .5); halde(w, 2.6, 3.4, 2.2, 1.7, .9, 'schlacke'); [w.box(.34, .34, .34, 1.7 * math.cos(a), 21.4, 1.7 * math.sin(a), 'alarm', .08) for a in (0, 2.1, 4.2)]; return w


def schlackezug():
    """Drei Schlackewagen auf einem Gleis, der letzte ist umgekippt."""
    w = Work(5221); w.box(23, 5.6, 4.6, 0, -2.6, 0, 'basalt', .2); [w.box(.5, .28, 3.4, -10.8 + k * 1.14, .3, 0, 'russ', .04) for k in range(20)]; [(w.box(23, .1, .5, 0, .48, s * 1.05, 'iron', .02), w.box(23, .22, .14, 0, .62, s * 1.05, 'iron', .02), w.box(23, .09, .24, 0, .76, s * 1.05, 'steel', .02)) for s in (-1, 1)]
    def topf(): w.lathe([(.01, .2), (1.0, .25), (1.35, .8), (1.75, 2.3), (1.85, 2.4), (1.85, 2.65), (1.6, 2.65), (1.55, 2.3), (.01, 2.25)], 'keramik2', 40, bevel=.02); [reif(w, r, y, .18, .12, 'iron', 40) for r, y in ((1.36, .95), (1.66, 1.9))]; w.lathe([(.01, 2.38), (.6, 2.4), (1.56, 2.3)], 'schlacke', 24, mod=lambda a, i: 1 + .05 * math.sin(a * 7)); [w.tube([(.2 * math.cos(a), 2.42, .2 * math.sin(a)), (.8 * math.cos(a + .3), 2.42, .8 * math.sin(a + .3)), (1.45 * math.cos(a + .1), 2.36, 1.45 * math.sin(a + .1))], .05, 'glut', 5) for a in (.3, 1.9, 3.1, 4.6, 5.5)]
    def wagen(voll=True):
        w.box(4.2, .4, 2.3, 0, 1.35, 0, 'russ', .06); [w.box(4.5, .5, .24, 0, 1.45, s * 1.15, 'iron', .04) for s in (-1, 1)]; [w.lathe([(.01, -.09), (.46, -.09), (.46, .04), (.52, .05), (.52, .1), (.01, .1)], 'steel', 26).matrix_world.__setattr__('translation', V((0, 0, 0))) or None for _ in ()]
        for x in (-1.3, 1.3):
            for s in (-1, 1): o = w.lathe([(.01, -.08), (.47, -.08), (.47, .05), (.54, .06), (.54, .11), (.01, .11)], 'steel', 26); o.matrix_world = w.m[-1] @ Matrix.Translation((x, 1.02 - .02, s * 1.05)) @ Matrix.Rotation(s * PI / 2, 4, 'X'); w.box(.5, .44, .2, x, 1.05, s * 1.3, 'russ', .04)
            w.tube([(x, 1.0, -1.2), (x, 1.0, 1.2)], .09, 'iron', 8)
        [w.beam((x, 1.5, s * .95), (x * .35, 3.2, s * 1.9), .24, .2, 'russ') for x in (-1.5, 1.5) for s in (-1, 1)]; [w.box(.34, .26, .7, x, 1.4, 0, 'iron', .04) for x in (-2.35, 2.35)]
        if voll: w.at(0, 1.35, 0); topf(); w.pop()
    w.at(-7.2, 0, 0); wagen(); w.pop(); w.at(-1.8, 0, 0); wagen(); w.pop(); w.at(4.1, 0, 0); wagen(False); w.pop()
    w.at(5.6, 1.35, 3.9, 1.15, .25, .1); topf(); w.pop(); halde(w, 6.0, 6.6, 3.0, 2.3, .7, 'schlacke'); [w.tube([(5.6 + x, .8, 5.4), (5.7 + x * 1.5, .5, 6.6), (6 + x * 2.2, .2, 8.0)], [.14, .09, .03], 'glut', 6) for x in (-.5, .1, .7)]; w.box(1.4, 1.2, 2.6, 11.2, 1.0, 0, 'signal', .1); [w.box(.1, .9, .34, 10.45, 1.0, -1 + k * .5, 'dark', 0) for k in range(5)]; w.tube([(-10.9, .7, 1.9), (-10.9, 3.4, 1.9)], .07, 'iron', 7); w.box(.5, .9, .3, -10.9, 3.5, 1.9, 'dark', .05); w.box(.24, .24, .06, -10.9, 3.7, 2.07, 'alarm', .02); return w


def schildwand():
    """Gewoelbte Wand aus Hitzeschilden auf Streben. Einige Kacheln fehlen, der Fuss ist verglast."""
    w = Work(5231); N = 9; A = 1.15; R = 19
    for c in range(N + 1):
        a = -A / 2 + A * c / N; x, z = R * math.sin(a), R * (1 - math.cos(a)) - 1.2; w.at(x, 0, z, 0, -a); w.box(.9, 6.2, 2.6, 0, -2.7, -1.1, 'basalt', .1); w.beam((0, .2, .1), (0, 9.2, -1.5), .36, .44, 'russ', .05); w.beam((0, .2, -3.4), (0, 7.0, -1.25), .3, .34, 'russ', .05); w.beam((0, 3.2, -.5), (0, 3.2, -2.5), .2, .2, 'iron'); w.pop()
    for c in range(N * 2):
        a = -A / 2 + A * (c + .5) / (N * 2); x, z = R * math.sin(a), R * (1 - math.cos(a)) - 1.2
        for r in range(7):
            if (c * 7 + r * 5) % 31 == 3 or w.r.random() < .03: continue
            t = r / 6; w.at(x, 0, z, 0, -a); m = 'keramik2' if r < 2 or w.r.random() < .12 else 'keramik'; w.box(1.13, 1.24, .26, w.r.uniform(-.02, .02), .95 + r * 1.3, .42 - t * 1.32 + w.r.uniform(-.03, .03), m, .05, -.17, 0, w.r.uniform(-.015, .015)); w.box(.16, .16, .2, 0, .95 + r * 1.3, .62 - t * 1.32, 'iron', .02, -.17); w.pop()
    for y, o in ((.5, .1), (4.6, -.75), (9.4, -1.55)): w.tube([(R * math.sin(a), y, R * (1 - math.cos(a)) - 1.2 + o) for a in (-A / 2 + A * k / 24 for k in range(25))], .14, 'iron', 8)
    for k in range(11): a = w.r.uniform(-A / 2, A / 2); halde(w, R * math.sin(a), R * (1 - math.cos(a)) + w.r.uniform(-.2, .8), w.r.uniform(.8, 1.9), w.r.uniform(.5, 1.0), w.r.uniform(.25, .7), 'schlacke', n=24)
    [w.tube([(R * math.sin(a), .22, R * (1 - math.cos(a)) + .1), (R * math.sin(a + .03), .18, R * (1 - math.cos(a)) + .9)], .05, 'glut', 5) for a in (-.4, -.1, .12, .37)]; w.box(.34, .34, .34, 0, 10.0, -2.6, 'alarm', .08); leiter(w, 3.4, -2.3, 0, 8.6, PI, False); return w


def bohrlafette():
    """Kernbohrer auf drei Beinen ueber einem Loch, aus dem es glimmt."""
    w = Work(5241); w.lathe([(3.1, -5), (3.1, .2), (2.3, .5), (1.2, .55), (1.0, .2), (1.0, -1.5)], 'schlacke', 40, mod=lambda a, i: 1 + .05 * math.sin(a * 5) + .03 * math.sin(a * 11)); w.lathe([(.01, -.5), (1.02, -.5)], 'glut', 26)
    for k in range(3): a = 2 * PI * k / 3 + PI / 2 + .3; c, s = math.cos(a), math.sin(a); sockel(w, 1.7, 1.7, c * 5.0, s * 5.0, .4, 'basalt'); w.beam((c * 5.0, .4, s * 5.0), (c * .9, 12.4, s * .9), .6, .46, 'signal', .06); w.beam((c * 3.6, 4.6, s * 3.6), (c * .8, 4.6, s * .8), .24, .24, 'iron'); w.tube([(c * 4.4, 1.0, s * 4.4), (c * 2.4, 6.6, s * 2.4)], .16, 'steel', 10); w.tube([(c * 3.5, 3.6, s * 3.5), (c * 2.4, 6.6, s * 2.4)], .24, 'iron', 12)
    w.lathe([(1.5, 11.6), (1.5, 12.9), (1.1, 13.1), (1.1, 14.6), (.5, 14.9), (.5, 15.6), (.01, 15.7)], 'russ', 32, bevel=.03); w.tube([(0, 13, 0), (0, -.3, 0)], .28, 'steel', 14)
    for k in range(26): y = .2 + k * .4; w.tube([(.28 * math.cos(y * 4), y, .28 * math.sin(y * 4)), (.46 * math.cos(y * 4 + .5), y + .1, .46 * math.sin(y * 4 + .5)), (.46 * math.cos(y * 4 + 1.2), y + .24, .46 * math.sin(y * 4 + 1.2)), (.28 * math.cos(y * 4 + 1.6), y + .36, .28 * math.sin(y * 4 + 1.6))], .05, 'iron', 6)
    w.box(2.2, 1.5, 1.8, 0, 7.6, 0, 'keramik2', .1); [w.tube([(s * .8, 8.3, 0), (s * .8, 11.8, 0)], .14, 'steel', 10) for s in (-1, 1)]
    for k, (x, z) in enumerate(((-5.6, 2.2), (-6.4, .2), (5.4, 3.0))): w.box(1.7, 1.5, 1.4, x, .6, z, ('russ', 'russ', 'signal')[k], .08); rohr(w, [(x, 1.3, z), (x * .8, 2.6, z * .9), (x * .3, 6.0, z * .3), (x * .12, 7.6, z * .1)], .11, 'rubber', 1.4, 8, False)
    w.at(4.0, 1.0, -3.2, 0, .7); w.tube([(-.8, 0, 0), (.8, 0, 0)], .8, 'iron', 24); [w.tube([(x, 0, 0), (x + .1, 0, 0)], 1.15, 'russ', 24) for x in (-.9, .8)]; w.pop(); [w.box(.5, .24 + .1 * k, 1.9, -3.6 + k * .62, .2, -4.4, 'schlacke' if k % 2 else 'basalt', .04) for k in range(7)]; halde(w, 2.3, 3.8, 1.9, 1.3, .7, 'schlacke'); strahler(w, 1.5, 11.0, 1.5, .5); w.box(.34, .34, .34, 0, 16.0, 0, 'alarm', .08); return w


def wachmast():
    """Messmast mit Hitzekragen, Kameras und Warnlicht."""
    w = Work(5251); sockel(w, 3.4, 3.4, 0, 0, .7, 'basalt'); w.lathe([(.95, .6), (.8, 1.0), (.5, 2.4), (.38, 15.0), (.5, 15.1), (.5, 15.9), (.2, 16.2), (.2, 17.6)], 'russ', 24)
    for k in range(7): y = 2.2 + k * 1.75; r = 1.35 - k * .09; w.lathe([(.4, y + .5), (r, y), (r + .05, y + .08), (.44, y + .62)], 'keramik' if k % 3 else 'keramik2', 30)
    for k, a in enumerate((.4, 2.5, 4.6)): c, s = math.cos(a), math.sin(a); w.beam((0, 15.5, 0), (c * 1.9, 15.9, s * 1.9), .16, .16, 'iron'); w.at(c * 2.0, 15.8, s * 2.0, .25, PI / 2 - a); w.box(.7, .62, 1.3, 0, 0, .2, 'russ', .08); w.tube([(0, 0, .8), (0, 0, 1.1)], .22, 'dark', 16); w.tube([(0, 0, 1.08), (0, 0, 1.11)], .16, 'signal' if k else 'cool', 14); w.box(.84, .07, 1.6, 0, .36, .25, 'keramik2', .02); w.pop()
    [w.rope((0, 14.6, 0), (7.4 * math.cos(a), .2, 7.4 * math.sin(a)), .25, .035, 'steel', 8) for a in (.9, 3.0, 5.1)]; [w.box(.7, 1.2, .7, 7.4 * math.cos(a), -.2, 7.4 * math.sin(a), 'basalt', .06) for a in (.9, 3.0, 5.1)]; w.box(1.3, 1.7, .8, 1.5, 1.5, 1.0, 'signal', .08, 0, .4); rohr(w, [(1.5, .9, 1.4), (2.6, .5, 2.2), (4.6, .2, 2.4)], .07, 'rubber', .8, 7, False); w.box(.4, .4, .4, 0, 17.8, 0, 'alarm', .1); halde(w, -1.6, 1.2, 1.3, 1.0, .5, 'schlacke'); return w


ALLES = {'kolonne': kolonne, 'gasglocke': gasglocke, 'rohrknoten': rohrknoten, 'wippe': wippe, 'schwefelberg': schwefelberg, 'druckkapsel': druckkapsel, 'leck': leck, 'fackel': fackel,
         'tiegelkran': tiegelkran, 'rippenturm': rippenturm, 'schlackezug': schlackezug, 'schildwand': schildwand, 'bohrlafette': bohrlafette, 'wachmast': wachmast}
