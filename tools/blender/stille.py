# Was auf Ilum steht (2RA und 2RB, Sitzung 75, 01.01.2027). Alles eigene Entwuerfe.
# Leitbild aus PLAN.WORLDS.md: ein Ort aus Eis, der keinen Besuch erwartet. Zwei Sprachen: uralte Hallen aus dunklem Stein, hohe schmale Schlitze,
# schlichte Pfeiler, eingelegte Kristallfugen, Tueren ohne Griffe. Und die Leute, die nur zu Besuch sind: Zelte mit Waermelicht, Masten, Bohrgestell,
# Lastschlitten, alles geflickt und halb verweht. Ein Frachter steckt seit langem im Gletscher.
# Vorderseite schaut nach +z, Boden bei y = 0. Aufruf ueber tatooine.py (`bind`).
import math

from mathutils import Matrix, Vector as V

from haft import fachwerk

PI = math.pi


def bind(g): globals()['Work'] = g['Work']


# ---------------------------------------------------------------- Handwerk
def wehe(w, x, z, rx, rz, h, y=0.0, mat='snow'):
    """Schneewehe mit unruhigem Rand."""
    a0, b0 = w.r.uniform(0, 6), w.r.uniform(0, 6)
    h *= .74; o = w.lathe([(0, h), (.16, h * .985), (.33, h * .92), (.5, h * .77), (.66, h * .55), (.8, h * .31), (.92, h * .11), (1.04, -.3), (1.06, -1.6)], mat, 30, mod=lambda a, i: 1 + .13 * math.sin(a * 2 + a0) + .07 * math.sin(a * 5 + b0 + i * .4))
    o.matrix_world = w.m[-1] @ Matrix.Translation((x, y, z)) @ Matrix.Diagonal((rx, 1, rz, 1)); return o


def pfeiler(w, x, z, b, h, t, n=5, y0=-1.6, zweit=.3):
    """Schlichter Pfeiler aus wenigen grossen Bloecken, zwischen ihnen eine Schattenfuge."""
    y = y0; H = h - y0
    for i in range(n):
        d = H * (.36 if i == 0 else .64 / (n - 1)); k = 1 - .03 * i
        w.box(b * k, d - .11, t * k, x + w.r.uniform(-.04, .04), y + d / 2, z, 'altstein2' if w.r.random() < zweit else 'altstein', .13, 0, w.r.uniform(-.012, .012), 0, .985); w.box(b * k * .92, .16, t * k * .92, x, y + d - .03, z, 'dark', 0); y += d


def fuge(w, x, y0, y1, z, b=.15):
    """Kristall, in den Stein eingelegt. Er leuchtet schwach."""
    w.box(b, y1 - y0, .12, x, (y0 + y1) / 2, z, 'fuge', 0); [w.box(.09, y1 - y0 + .2, .2, x + s * (b / 2 + .07), (y0 + y1) / 2, z, 'altstein2', .02) for s in (-1, 1)]


def truemmer(w, x, z, rx, rz, n, gross=1.6, mats=('altstein', 'altstein2')):
    for _ in range(n): a, k = w.r.uniform(0, 6.3), w.r.random() ** .6; s = w.r.uniform(.35, gross); w.box(s * w.r.uniform(.8, 1.5), s * .7, s, x + rx * k * math.cos(a), s * .18, z + rz * k * math.sin(a), w.r.choice(mats), .07, w.r.uniform(-.4, .4), a, w.r.uniform(-.4, .4))


def rohrzelt(w, L, B, H, mat, hell=True):
    """Zelt ueber Boegen, das Tuch haengt dazwischen durch. Eingang nach +z."""
    bogen = lambda z, k=1.0: [V((B / 2 * k * math.cos(a), H * k * math.sin(a) ** .82 if 0 < a < PI else -.1, z)) for a in (PI * q / 16 for q in range(17))]
    n = max(3, round(L / 1.6)); zs = [-L / 2 + L * i / (n * 2) for i in range(n * 2 + 1)]; w.loft([bogen(z, .95 if i % 2 else 1) for i, z in enumerate(zs)], mat, 0, 0); [w.tube(bogen(z, 1.015), .05, 'steel', 6) for z in zs[::2]]
    w.box(1.55, 1.95, .5, 0, .95, L / 2 + .2, 'polar2', .08); w.box(1.05, 1.55, .1, 0, .88, L / 2 + .47, 'warm' if hell else 'dark', 0); w.box(1.8, .16, .9, 0, 2.0, L / 2 + .3, 'polar', .04); w.tube([(.7, H * .8, -L / 2 + .8), (.7, H + .5, -L / 2 + .8), (.95, H + .7, -L / 2 + .8)], .1, 'dark', 8)
    for s in (-1, 1):
        if hell: [w.box(.07, .32, .72, s * B / 2 * .95, H * .44, z, 'warm', 0, 0, 0, s * .32) for z in zs[1:-1:2] if w.r.random() < .55]
        for z in zs[::2]: w.rope((s * B * .41, H * .7, z), (s * (B / 2 + 2.2), -.1, z + .4), .08, .022, 'rubber', 4); w.box(.09, .7, .09, s * (B / 2 + 2.2), .12, z + .4, 'ochre', 0, 0, 0, s * .5)
    wehe(w, -B / 2 - .4, -L * .12, 1.7, L * .46, H * .42)


def lampe(w, x, z, h=3.4):
    w.tube([(x, -.6, z), (x, h, z), (x + .5, h + .25, z)], .05, 'steel', 6); w.box(.34, .4, .34, x + .55, h + .02, z, 'warm', .05); w.box(.44, .1, .44, x + .55, h + .27, z, 'iron', .03); w.slab([(0, 0), (1.5, -.22), (0, -.5)], .03, 'zelt', 0, Matrix.Translation((x + .04, h - .5, z)))


def kisten(w, n, x0, x1, z0, z1):
    for _ in range(n): b, h, t = w.r.uniform(.7, 1.5), w.r.uniform(.5, .95), w.r.uniform(.7, 1.3); x, z = w.r.uniform(x0, x1), w.r.uniform(z0, z1); ry = w.r.uniform(-.5, .5); w.at(x, 0, z, 0, ry); w.box(b, h, t, 0, h / 2, 0, w.r.choice(('polar', 'polar2', 'ochre', 'zelt')), .05); w.box(b * 1.03, .07, t * 1.03, 0, h * .72, 0, 'iron', .01); w.box(b * .9, .1, t * .9, 0, h + .04, 0, 'snow', .05); w.pop()


# ---------------------------------------------------------------- die Hallen der Stille
def hallentor():
    """Vorbau der Hallen: Pfeiler in Stufen, dahinter Eis, in der Mitte eine Tuer ohne Griff. Links hat der Wind sie halb begraben."""
    w = Work(4101); w.box(52, 5, 14, 0, -1.2, -1.5, 'altstein', .3); w.box(45, 33, 6, 0, 14.5, -6.4, 'altstein', .6, 0, 0, 0, .9)
    for s in (-1, 1):
        for i in range(5):
            x = s * (5.7 + i * 3.8); h = 27.5 - i * 2.9 + (1.3 if i % 2 else 0); pfeiler(w, x, 0, 2.5, h, 3.4); w.box(3.5, 1.5, 4.3, x, h + .55, -.1, 'altstein2', .2, 0, 0, 0, .9)
            if i < 4: xs = x + s * 1.9; w.box(1.3, h - 4, .2, xs, (h - 4) / 2 + 1.2, -2.5, 'tiefeis', 0); i % 2 == 0 and fuge(w, xs, 1.8, h * .62, -2.3, .12); w.box(1.4, 1.6, 2.6, xs, h - 2.3, -1.2, 'altstein', .1)
        w.box(3.5, 17.2, .9, s * 1.79, 9.4, -1.2, 'altstein2', .06); [w.box(.07, 15.4, .1, s * (.95 + k * .85), 9.3, -.74, 'dark', 0) for k in range(3)]
    fuge(w, 0, 1.4, 17.6, -.72, .13); w.box(9.4, 6.6, 4.6, 0, 21.4, -.2, 'altstein', .3, 0, 0, 0, .92); w.box(6.6, 8.5, 3.9, 0, 28.6, -1, 'altstein2', .3, 0, 0, 0, .66); w.box(.9, 6.2, .3, 0, 28.0, .86, 'dark', 0); fuge(w, 0, 25.4, 30.6, 1.0, .2)
    for i in range(8): w.box(15 + i * 1.7, .6, 1.6, 0, 1.15 - i * .42, 3.1 + i * 1.35, 'altstein2' if i % 2 else 'altstein', .07)
    wehe(w, -17, 4.5, 14, 9, 10.5); wehe(w, -8, 7, 9, 7, 4.6); wehe(w, 19, 5, 11, 8, 5); wehe(w, 6, 12, 11, 5, 1.0); truemmer(w, 19, 8, 6, 3, 14); return w


def wachpfeiler(seed, h, bruch):
    """Wegpfeiler. Der zweite ist gebrochen, seine obere Haelfte liegt daneben."""
    w = Work(seed); pfeiler(w, 0, 0, 2.9, h * (.5 if bruch else 1), 2.5, 3 if bruch else 5); fuge(w, 0, 1.1, h * (.44 if bruch else .92), 1.3, .14); w.box(4.4, 1.2, 4.0, 0, -.1, 0, 'altstein', .15)
    if bruch: w.at(4.3, 1.0, 1.8, .06, .5, PI / 2 - .12); [w.box(2.6 - q * .1, h * .22, 2.3, 0, -h * .12 + q * h * .24, 0, 'altstein2' if q else 'altstein', .14) for q in range(2)]; w.box(.14, h * .4, .12, 0, h * .02, 1.18, 'fuge', 0); w.pop(); truemmer(w, 1.6, 1.4, 3, 2, 9, .9)
    wehe(w, -1.3, 1.2, 3.2, 2.5, 1.9); return w


def schlitzwand():
    """Frei stehende Mauer mit Schlitzen, ein Ende ist eingestuerzt, in der Mitte ein offener Durchgang."""
    w = Work(4121); hs = [11.6, 11.4, 11.7, 11.5, 11.4, 11.6, 7.6, 4.1]
    for i, h in enumerate(hs):
        x = -13.2 + i * 3.8; pfeiler(w, x, 0, 2.5, h, 2.3, 3)
        if i < 7 and i != 3: k = min(h, hs[i + 1]); w.box(1.35, k - 2.0, .16, x + 1.9, (k - 2.0) / 2 + .3, -.5, 'tiefeis', 0); i in (1, 5) and fuge(w, x + 1.9, 1.2, k - 2.8, -.36, .1)
    w.box(20.6, 1.5, 3.0, -4.6, 12.3, 0, 'altstein2', .2); w.box(6.0, 1.1, 2.6, -1.9, 10.7, 0, 'altstein', .14); w.box(33, 1.6, 4.6, 0, -.5, 0, 'altstein', .2); truemmer(w, 12, 1.5, 6, 4, 26, 1.9); wehe(w, -9, 2, 9, 3.6, 4.6); wehe(w, 7, -2.4, 8, 3, 3.6); return w


def windpfeifen():
    """Elf Steinroehren. Streicht der Wind darueber, singen sie."""
    w = Work(4131); w.box(18, 2.4, 4.6, 0, -.3, 0, 'altstein', .3, 0, 0, 0, .95)
    for i in range(11):
        h = 4.0 + 10.5 * math.sin(PI * (i + 1.4) / 13.4) ** 1.5; w.at(-7.2 + i * 1.44, .8, .7 * math.cos(i * .75), w.r.uniform(-.015, .015), 0, w.r.uniform(-.015, .015)); w.lathe([(.66, 0), (.62, h * .1), (.58, h), (.42, h + .03), (.4, h - 1.3)], 'altstein' if i % 3 else 'altstein2', 18, bevel=.02)
        w.box(.62, .55, .4, 0, h * .2 + .6, .46, 'dark', .03); w.box(.84, .18, .5, 0, h * .2 + .97, .5, 'altstein2', .03); [w.lathe([(.6, y), (.68, y), (.68, y + .16), (.6, y + .16)], 'kristallring', 18) for y in (h * .66,)]; w.pop()
    wehe(w, -6.5, 1.8, 5, 2.6, 2.3); wehe(w, 7, 2, 4, 2.2, 1.5); return w


# ---------------------------------------------------------------- wer nur zu Besuch ist
def zeltlager():
    w = Work(4141); w.at(-6, 0, -1.4, 0, .32); rohrzelt(w, 9.6, 4.8, 3.0, 'zelt'); w.pop(); w.at(5.6, 0, -3.0, 0, -.5); rohrzelt(w, 7.4, 4.2, 2.7, 'zelt2'); w.pop(); w.at(7.4, 0, 6.4, 0, -1.2); rohrzelt(w, 5.0, 3.4, 2.2, 'zelt', False); w.pop()
    kisten(w, 12, -2.5, 2.4, .5, 6); [w.lathe([(.42, 0), (.44, .1), (.42, .5), (.44, .55), (.42, 1.0), (0, 1.02)], 'ochre' if q % 2 else 'zelt', 16).matrix_world.__setattr__('translation', V((-1.2 + q * 1.02, 0, -3.4 + (q % 2) * .6))) for q in range(4)]
    for q in range(3): a = q * 2 * PI / 3; w.tube([(-.6 + 1.1 * math.cos(a), 0, 8 + 1.1 * math.sin(a)), (-.6, 2.0, 8)], .045, 'iron', 6)
    w.tube([(-.6, 2.0, 8), (-.6, 1.25, 8)], .02, 'iron', 5); w.at(-.6, .72, 8); w.lathe([(0, 0), (.34, .02), (.46, .2), (.44, .44), (.3, .56), (.12, .6), (0, .66)], 'brass', 18); w.pop(); [lampe(w, x, z) for x, z in ((-1.8, 6.4), (3.2, -6), (-10, 4.6))]; wehe(w, -10.5, -4, 5, 3, 1.5); return w


def kuppelzelt():
    """Messzelt: zwoelf Bahnen ueber einer Kuppel, daneben ein Heizgeraet."""
    w = Work(4151); R0 = 5.2; p = [(R0 * math.cos(t), R0 * .8 * math.sin(t)) for t in (PI / 2 * i / 7 for i in range(8))]; w.lathe([(R0 * 1.01, -1)] + p, 'zelt2', 12); [w.tube([(r * 1.012 * math.cos(a), y * 1.012, r * 1.012 * math.sin(a)) for r, y in p], .055, 'steel', 6) for a in (q * PI / 6 for q in range(12))]
    [w.tube([(r * 1.012 * math.cos(q * PI / 6), y * 1.012, r * 1.012 * math.sin(q * PI / 6)) for q in range(13)], .045, 'steel', 6) for r, y in (p[2], p[4])]; w.at(0, 0, R0 + .9); rohrzelt(w, 3.0, 2.5, 2.1, 'zelt'); w.pop(); w.at(0, R0 * .8, 0); w.tube([(0, 0, 0), (0, 2.6, 0)], .07, 'steel', 7); w.at(0, 2.5, 0, -.9); w.lathe([(0, 0), (.6, .1), (1.1, .42), (1.16, .42), (.62, .05), (0, -.07)], 'polar', 24); w.pop(); w.pop()
    w.at(7.4, 0, 1.6, 0, -.6); w.box(2.2, 1.5, 1.5, 0, .9, 0, 'ochre', .1); [w.tube([(-.8, .5 + q * .2, .8), (.8, .5 + q * .2, .8)], .05, 'warm', 6) for q in range(5)]; w.tube([(-1, 1, 0), (-2.2, .5, -.2), (-2.9, .9, -.4)], .3, 'rubber', 10); w.pop(); kisten(w, 6, -8.5, -6, -2, 3); [w.box(.08, .5, 1.1, 0, 1.9, 0, 'warm', 0) for _ in range(0)]; wehe(w, -4.6, -2.6, 4, 4, 2.4); lampe(w, 4.2, 6.6); return w


def lagermast():
    """Wettermast mit Schalenkreuz, Windsack, Funk und Abspannung."""
    w = Work(4161); fachwerk(w, (0, -1.4, 0), (0, 17.5, 0), 1.2, 13, 'steel', .045, .7); w.box(2.6, .8, 2.6, 0, -.1, 0, 'firn', .15); w.box(2.3, .16, 2.3, 0, 11.6, 0, 'iron', .04); w.tube([(-2.6, 17.4, 0), (2.6, 17.4, 0)], .07, 'steel', 7); w.tube([(0, 17.4, 0), (0, 20.6, 0)], .05, 'steel', 6)
    for q in range(3): a = q * 2 * PI / 3; w.tube([(-2.6, 18.1, 0), (-2.6 + .9 * math.cos(a), 18.1, .9 * math.sin(a))], .03, 'steel', 5); w.at(-2.6 + .95 * math.cos(a), 18.1, .95 * math.sin(a), 0, -a, 0); w.at(0, 0, 0, PI / 2); w.lathe([(0, -.2), (.2, -.12), (.27, .08), (.24, .08), (.17, -.08), (0, -.14)], 'polar', 14); w.pop(); w.pop()
    w.at(2.6, 17.6, 0, 0, .7, -PI / 2 - .25); w.lathe([(.5, 0), (.46, .7), (.38, 1.5), (.3, 2.3), (.22, 3.0), (.2, 2.95), (.44, 0)], 'zelt', 16); w.pop(); w.slab([(-1.1, 0), (1.1, 0), (.9, 1.7), (-.9, 1.7)], .07, 'solar', .01, Matrix.Translation((0, 12.0, 1.2)) @ Matrix.Rotation(-.5, 4, 'X'))
    for a in (.7, 2.3, 3.9, 5.4): w.rope((.3 * math.cos(a), 15.5, .3 * math.sin(a)), (8.4 * math.cos(a), -.2, 8.4 * math.sin(a)), .5, .03, 'rubber', 7); w.box(.9, .5, .6, 8.4 * math.cos(a), 0, 8.4 * math.sin(a), 'firn', .08, 0, -a)
    [w.box(.3, .34, .3, s * .8, 6.4, .7, 'warm', .04) for s in (-1, 1)]; w.lathe([(0, 20.5), (.16, 20.6), (.16, 20.8), (0, 20.9)], 'alarm', 10); w.at(2.4, 0, 1.8, 0, .4); w.box(1.5, 1.8, .9, 0, .9, 0, 'polar', .08); w.box(1.1, .4, .05, 0, 1.3, .47, 'cool', 0); w.pop(); kisten(w, 4, -3.4, -2, .4, 3); wehe(w, .6, -2.6, 3.4, 2, 1.1); return w


def eisbohrer():
    """Dreibein ueber einem Bohrloch. Im Gestell daneben liegen die Kerne: Jahrtausende in Meterstuecken."""
    w = Work(4171)
    for q in range(3): a = q * 2 * PI / 3 + .5; c, s = math.cos(a), math.sin(a); w.beam((4.4 * c, -.8, 4.4 * s), (.3 * c, 12, .3 * s), .36, .42, 'ochre', .05); w.box(1.3, .4, 1.3, 4.4 * c, -.1, 4.4 * s, 'iron', .06); w.beam((3.3 * c, 2.4, 3.3 * s), (3.3 * math.cos(a + 2 * PI / 3), 2.4, 3.3 * math.sin(a + 2 * PI / 3)), .16, .16, 'steel', .02)
    w.lathe([(0, 11.6), (.8, 11.7), (.9, 12.2), (.6, 12.7), (0, 12.9)], 'polar2', 18); w.tube([(0, 11.7, 0), (0, -1.5, 0)], .13, 'steel', 9); w.lathe([(.3, 1.2), (.42, 1.3), (.42, 2.5), (.3, 2.6)], 'polar', 16); w.box(1.5, 1.2, 1.1, 1.5, 1.9, 0, 'polar', .08); w.lathe([(1.5, -.3), (1.9, .1), (1.5, .35), (.5, .4)], 'eis', 20)
    w.at(7.4, 0, 1.2, 0, .3)
    for z in (-1.9, 1.9): [w.box(.14, 2.6, .14, x, 1.1, z, 'iron', .02) for x in (-1.3, 1.3)]; [w.box(2.8, .12, .16, 0, y, z, 'iron', .02) for y in (.5, 1.2, 1.9)]
    for k, y in enumerate((.72, 1.42, 2.12)):
        for q in range(5):
            if w.r.random() < .85: w.at(-1.0 + q * .5, y, w.r.uniform(-.2, .2), PI / 2); w.lathe([(0, -2.4), (.19, -2.4), (.19, 2.4), (0, 2.4)], 'eis', 12); [w.lathe([(.195, a), (.2, a), (.2, a + .05), (.195, a + .05)], 'dark', 12) for a in (w.r.uniform(-2, 2) for _ in range(3))]; w.pop()
    w.pop(); w.at(-6.6, 0, 1.4, 0, -.4); w.box(2.8, 1.7, 1.6, 0, 1.0, 0, 'zelt', .1); w.box(2.9, .3, 1.7, 0, 1.9, 0, 'polar2', .06); w.tube([(.9, 1.9, 0), (.9, 3.0, 0), (1.2, 3.2, 0)], .12, 'dark', 8); w.box(1.4, .5, .05, -.3, 1.1, .82, 'warm', 0); w.pop(); w.rope((-5.4, 1.2, 1.2), (1.5, 1.9, .5), .9, .06, 'rubber', 9)
    truemmer(w, .5, 3.4, 4, 2.4, 30, .5, ('eis', 'firn', 'tiefeis')); kisten(w, 5, 3, 6, -5, -2.5); lampe(w, -3, 4.6); wehe(w, -5, -3, 4, 2.6, 1.4); return w


def firnmauer():
    """Windschutz aus gesaegten Firnbloecken, im Bogen gesetzt. Die Krone broeckelt."""
    w = Work(4181)
    for row in range(5):
        for i in range(17):
            a = -.72 + 1.44 * (i + .5 * (row % 2)) / 17
            if (row == 4 and w.r.random() < .55) or (row > 1 and i > 14) or (row == 3 and w.r.random() < .12): continue
            w.box(1.5, .78, .95, 17 * math.sin(a), .2 + row * .79, 17 * (1 - math.cos(a)), 'firn' if w.r.random() < .78 else 'eis', .09, 0, a + w.r.uniform(-.04, .04))
    truemmer(w, 10, 5.5, 3, 2, 9, .9, ('firn', 'eis')); wehe(w, -4, -1.6, 9, 2.4, 2.3); lampe(w, 3, 3.2); kisten(w, 5, -4, 2, 1.6, 4); return w


def lastschlitten():
    """Schlepper auf Kufen mit gezurrter Ladung, eine Kufe ist eingesunken."""
    w = Work(4191); w.at(0, .2, 0, .05, 0, .1)
    for s in (-1, 1): w.tube([(s * 1.7, 1.5, 7.0), (s * 1.7, .7, 6.5), (s * 1.7, .18, 5.4), (s * 1.7, 0, 3.6), (s * 1.7, 0, -5.2)], .2, 'steel', 9); [w.beam((s * 1.7, .1, z), (s * 1.3, 1.1, z), .2, .2, 'iron', .03) for z in (-4.2, -1.4, 1.4, 4.2)]
    w.box(3.7, .3, 10.4, 0, 1.2, -.2, 'polar2', .08); w.box(3.2, 1.9, 2.6, 0, 2.3, 3.6, 'polar', .22); w.box(2.7, .8, .1, 0, 2.6, 4.92, 'dark', .02); w.box(.5, .3, .1, -1.0, 1.7, 4.95, 'warm', .02); w.box(.5, .3, .1, 1.0, 1.7, 4.95, 'warm', .02)
    for z in (-4.4, -2.9, -1.4, .2, 1.5): [w.box(w.r.uniform(1.2, 1.6), h, 1.25, x, 1.35 + h / 2, z, w.r.choice(('zelt', 'ochre', 'polar', 'zelt2')), .07, 0, w.r.uniform(-.06, .06)) for x in (-.85, .85) for h in (w.r.uniform(.8, 1.7),)]
    [w.rope((-1.8, 1.4, z), (1.8, 1.4, z), -1.9, .04, 'rubber', 11) for z in (-3.7, -2.1, -.6, .9)]; w.at(0, 2.2, -5.7); w.at(0, 0, 0, PI / 2); w.lathe([(1.2, -.3), (1.35, -.3), (1.35, .3), (1.2, .3)], 'polar', 28); w.pop(); [w.beam((0, 0, 0), (1.15 * math.cos(q * 1.047), 1.15 * math.sin(q * 1.047), 0), .22, .05, 'iron', .01) for q in range(6)]; w.pop()
    w.pop(); wehe(w, -2.2, -1, 2.4, 5.4, 1.5); wehe(w, 1.8, -5.6, 3, 2.2, 1.1); return w


def eisfrachter():
    """Ein Frachter steckt im Gletscher: flacher Rumpf mit drei Rueckenspanten, hinter dem Bug gebrochen, das Heck bis zum Deck im Eis."""
    w = Work(4201); R = w.r; w.at(0, 3.6, 0, -.14, .1, .27)
    def quer(z, k=1.0):
        t = (z + 25) / 50; b = 7.0 * max(.12, math.sin(PI * min(1, .1 + t * .8))) ** .6 * k; return [V((b * math.cos(a) * (1 if math.sin(a) > 0 else .82), b * (.6 * math.sin(a) ** .8 if math.sin(a) > 0 else .34 * math.sin(a)), z)) for a in (2 * PI * (q + .5) / 22 for q in range(22))]
    w.loft([quer(z) for z in (-25, -21, -17, -13, -9, -5, -1, 3)], 'polar', 1, .05, (True, False), ('polar', 'polar2', 'zelt'), skip=.05); w.loft([quer(z, .9) for z in (-20, -9, 3)], 'dark', 0, 0, (False, False))
    for z, t in ((4.6, 1), (6.4, .82), (8.2, .6), (10.0, .38)): w.tube([p for i, p in enumerate(quer(z, .97)) if i < 22 * t], .22, 'iron', 7)
    for z in (-15, -8, -1): w.tube([(-5.4, 2.4, z), (-3.4, 5.6, z), (0, 6.6, z), (3.4, 5.6, z), (5.4, 2.4, z)], .42, 'polar2', 9); w.box(1.2, 1.0, 1.2, 0, 6.9, z, 'ochre', .1)
    w.tube([(0, 6.7, -17), (0, 6.7, 2)], .3, 'iron', 8); [w.box(.12, .62, 1.9, s * 6.3, 1.7, z, 'dark', .02, 0, 0, s * -.35) for s in (-1, 1) for z in (-18, -14, -10, -6, -2)]; w.at(0, .8, -25.3, PI / 2); w.lathe([(1.5, -.4), (2.4, -.5), (2.7, .3), (2.2, .5), (1.4, .3)], 'iron', 30); w.pop()
    w.at(2.6, -3.1, 4.6, .15, -.34, -.24); w.loft([quer(z, .92) for z in (11, 15, 19, 22, 24.5)], 'polar', 1, .05, (False, True), ('polar', 'polar2', 'ochre')); w.pop(); w.pop()
    for _ in range(46): a = R.choice((-1, 1)); s = R.uniform(1.2, 4.2); w.box(s, s * R.uniform(.6, 1.2), s * R.uniform(.7, 1.3), a * R.uniform(5.5, 10), R.uniform(-.4, 1.6), R.uniform(-28, 12), R.choice(('eis', 'eis', 'tiefeis', 'firn')), .2, R.uniform(-.5, .5), R.uniform(0, 6), R.uniform(-.5, .5))
    wehe(w, -8, -16, 7, 13, 4.6); wehe(w, 9, -8, 6, 11, 3.6); wehe(w, 2, 13, 11, 6, 2.4); truemmer(w, 2, 22, 13, 5, 26, 1.3, ('polar', 'polar2', 'iron', 'eis')); return w


# ---------------------------------------------------------------- an der Bahn
def joch(kind):
    """Bogen ueber der Bahn, 30,9 x 25,6 m, Fuesse bis -10. 'g': Gittertraeger der Expedition, vereist. 's': Keilsteine mit Kristall in den Fugen."""
    w = Work(4301 if kind == 'g' else 4302); E = lambda a, d=0.0, z=0.0: V(((30.9 + d) * math.cos(a), (25.6 + d) * math.sin(a), z)); rot = lambda a: math.atan2(math.sin(a) / 25.6, math.cos(a) / 30.9)
    if kind == 's':
        n = 21
        for i in range(n): a = PI * (i + .5) / n; p = E(a, 1.5); w.at(p.x, p.y, 0, 0, 0, rot(a)); w.box(2.8 + .3 * (i % 2), PI * 28.6 / n * .965, 2.9, 0, 0, 0, 'altstein' if i % 3 else 'altstein2', .16); w.pop()
        for i in range(1, n): a = PI * i / n; p = E(a, 1.5); i % 3 == 0 and (w.at(p.x, p.y, 0, 0, 0, rot(a)), w.box(2.5, .16, 3.0, 0, 0, 0, 'fuge', 0), w.pop())
        for s in (-1, 1): w.box(5.4, 12, 5.0, s * 32.3, -4.6, 0, 'altstein', .25, 0, 0, 0, .9); w.box(5.8, .8, 5.4, s * 32.3, 1.6, 0, 'altstein2', .14)
        [wehe(w, x, 0, 3.2, 1.6, .9, E(math.acos(x / 32.4), 2.8).y - .3) for x in (-9, 0, 8)]; return w
    n = 30
    for d, z in ((0.3, -1), (0.3, 1), (2.1, -1), (2.1, 1)): w.tube([E(PI * q / 60, d, z) for q in range(61)], .13, 'steel', 7)
    for i in range(n): a, b = PI * i / n, PI * (i + 1) / n; [w.tube([E(a, .3 if i % 2 else 2.1, z), E(b, 2.1 if i % 2 else .3, z)], .07, 'iron', 5) for z in (-1, 1)]; w.tube([E(a, 2.1, -1), E(a, 2.1, 1)], .07, 'iron', 5); w.tube([E(a, .3, -1), E(b, .3, 1)], .06, 'iron', 5); i % 3 == 1 and w.box(.5, .5, .9, *E(a, -.1), 'warm', .05, 0, 0, rot(a))
    for s in (-1, 1): [w.box(4.6 - .4 * (k % 2), 1.9, 4.4, s * (32.2 + w.r.uniform(-.2, .2)), -9 + k * 1.95, 0, 'firn' if k % 3 else 'eis', .2, 0, w.r.uniform(-.1, .1)) for k in range(6)]; w.rope(E(PI / 2 - s * .1, 2.1), E(PI / 2 - s * 1.0, 2.1), 1.2, .05, 'rubber', 9)
    for q in range(9): a = .5 + q * .27; p = E(a, .2); w.slab([(-.55, 0), (.55, 0), (0, -1.9)], .03, ('zelt', 'zelt2', 'ochre')[q % 3], 0, Matrix.Translation(p))
    for q in range(34): a = w.r.uniform(.3, PI - .3); p = E(a, .2, w.r.uniform(-1, 1)); w.lathe([(.12, 0), (.07, -.6), (.01, -w.r.uniform(1.0, 2.4))], 'eis', 7).matrix_world.translation = p
    return w


def portal(kind):
    """Tunnelmund 34 x 26 m. 'g': Kragen aus Eisbloecken und Stahl. 's': Steinrahmen mit Schlitzen."""
    w = Work(4311 if kind == 'g' else 4312); W, H = 34.0, 26.0; n = 24 if kind == 'g' else 17; E = lambda a, k: ((W + k) * math.cos(a), (H + k) * math.sin(a)); rot = lambda a: math.atan2(math.sin(a) / H, math.cos(a) / W)
    for i in range(n):
        a = PI * (i + .5) / n; x, y = E(a, 2.8); w.at(x, y, 0, 0, w.r.uniform(-.04, .04), rot(a)); l = PI * 31 / n
        if kind == 'g': w.box(5.2 + w.r.uniform(-.6, .9), l * .97, 3.6 + w.r.uniform(-.4, .6), 0, 0, 0, w.r.choice(('eis', 'firn', 'tiefeis', 'eis')), .3)
        else: w.box(5.6, l * .965, 4.0, 0, 0, 0, 'altstein' if i % 3 else 'altstein2', .2); w.box(6.2, .5, 4.4, 0, l / 2, 0, 'altstein2', .1); i % 2 == 0 and w.box(3.4, .2, .14, 0, 0, 2.0, 'fuge', 0)
        w.pop()
    if kind == 'g': [w.tube([(*E(PI * q / 60, k), z) for q in range(61)], .2, 'steel', 7) for k, z in ((.1, 1.9), (5.4, 1.7))]; [w.box(.9, .7, .5, *E(a, .7), 2.3, 'warm', .06, 0, 0, rot(a)) for a in (.5, .95, PI / 2, PI - .95, PI - .5)]
    for s in (-1, 1): w.box(7.2, 15, 5.4, s * (W + 4.6), -3, 0, 'altstein' if kind == 's' else 'eis', .3, 0, 0, 0, .9); wehe(w, s * (W + 6), 3, 6, 4, 3.4)
    return w


def rippe(kind):
    """Ausbau der Tunnel, Umriss wie `portal`. 'g': duenner Stahlbogen mit Lampen. 's': Steinrippe mit Kristall im Scheitel."""
    w = Work(4321 if kind == 'g' else 4322); W, H = 34.0, 26.0; E = lambda a, k: ((W + k) * math.cos(a), (H + k) * math.sin(a)); rot = lambda a: math.atan2(math.sin(a) / H, math.cos(a) / W)
    if kind == 'g': [w.tube([(*E(PI * q / 54, k), z) for q in range(55)], .15, 'steel', 7) for k, z in ((-.3, -.5), (-.3, .5), (-1.2, 0))]; [w.tube([(*E(PI * q / 27, -.3), .5 if q % 2 else -.5), (*E(PI * (q + .5) / 27, -1.2), 0)], .06, 'iron', 5) for q in range(27)]; [w.box(.5, 1.6, .4, *E(a, -1.5), 0, 'warm', .05, 0, 0, rot(a)) for a in (.7, PI / 2, PI - .7)]; return w
    n = 15
    for i in range(n): a = PI * (i + .5) / n; x, y = E(a, -.8); w.at(x, y, 0, 0, 0, rot(a)); w.box(1.9, PI * 30 / n * .97, 1.8, 0, 0, 0, 'altstein' if i % 3 else 'altstein2', .13); i in (3, 7, 11) and w.box(.12, 3.0, .5, -1.0, 0, 0, 'fuge', 0); w.pop()
    return w


def kurve(kind):
    """Richtungstafel vor engen Kurven, 15,4 x 4,6 m."""
    w = Work(4331 if kind == 'g' else 4332); stein = kind == 's'
    if stein: [w.box(3.02, 4.9 + .25 * (q % 2), .8, -6.2 + q * 3.1, -.1, -.3, 'altstein' if q % 2 else 'altstein2', .1) for q in range(5)]; w.box(15.8, 7, 1.2, 0, -5.6, -.4, 'altstein', .2, 0, 0, 0, .95)
    else: [w.beam((x, -7.6, -.3), (x, 2.9, -.3), .3, .3, 'steel', .03) for x in (-7.2, 0, 7.2)]; w.box(15.0, 4.3, .08, 0, 0, -.1, 'zelt', 0); [w.tube([(-7.4, y, -.1), (7.4, y, -.1)], .09, 'steel', 7) for y in (-2.2, 2.2)]
    for i in range(5): [w.beam((-5.9 + i * 2.7, s * 1.6, .2), (-4.7 + i * 2.7, 0, .2), .4, .14, 'fuge' if stein else 'warm', .02) for s in (-1, 1)]
    return w


def tor():
    """Start und Ziel: zwei Gittermasten auf Sockeln aus Firnbloecken, dazwischen ein leichter Traeger mit Wimpeln. Morgen koennte alles wieder abgebaut sein."""
    w = Work(4341)
    for s in (-1, 1):
        for k in range(9): w.box(7.6 - .3 * k, 2.1, 7.2 - .3 * k, s * 33.6 + w.r.uniform(-.15, .15), -14.6 + k * 2.15, 0, 'firn' if k % 3 else 'eis', .24, 0, w.r.uniform(-.06, .06))
        [fachwerk(w, (s * 33.6 + x, 4, z), (s * 33.6 + x * .6, 25, z * .6), .9, 12, 'steel', .06, .7) for x in (-1.6, 1.6) for z in (-1.5, 1.5)]; w.box(4.6, .3, 4.4, s * 33.6, 14.0, 0, 'iron', .05); w.at(s * 33.6, 25.4, 0); w.box(3.0, .4, 3.0, 0, 0, 0, 'iron', .06); w.tube([(0, 0, 0), (0, 6, 0)], .08, 'steel', 7); w.slab([(0, 0), (3.6 * s, -.5), (0, -1.5)], .04, 'zelt', 0, Matrix.Translation((.05 * s, 5.8, 0))); w.pop()
        [w.rope((s * 33.6, 24, z), (s * 47, -6, z * 6), 1.0, .05, 'rubber', 8) for z in (-1.4, 1.4)]; w.box(2.2, 1.0, .3, s * 31.0, 9.4, 1.6, 'warm', .06); [w.box(1.6, .5, .3, s * 31.2, y, 1.6, 'warm', .04) for y in (6.2, 12)]; wehe(w, s * 36, 4, 6, 4, 3.2, -4)
    for z in (-1.5, 1.5): fachwerk(w, (-33, 20.3, z), (33, 20.3, z), 2.1, 34, 'steel', .07)
    for x in range(-28, 29, 7): w.box(.14, .14, 3.2, x, 19.2, 0, 'iron', .02); w.box(1.5, .5, .5, x, 18.9, 1.7, 'warm', .05)
    for q in range(23): w.slab([(-.6, 0), (.6, 0), (0, -2.1)], .03, ('zelt', 'zelt2', 'ochre')[q % 3], 0, Matrix.Translation((-26.4 + q * 2.4, 19.1, -1.7)))
    return w


ALLES = {'hallentor': hallentor, 'wachpfeiler_a': lambda: wachpfeiler(4111, 15, False), 'wachpfeiler_b': lambda: wachpfeiler(4112, 15, True), 'schlitzwand': schlitzwand, 'windpfeifen': windpfeifen, 'zeltlager': zeltlager, 'kuppelzelt': kuppelzelt,
         'lagermast': lagermast, 'eisbohrer': eisbohrer, 'firnmauer': firnmauer, 'lastschlitten': lastschlitten, 'eisfrachter': eisfrachter}
for _n, _k in (('crystal', 'g'), ('prism', 's')): ALLES.update({f'joch_{_n}': lambda k=_k: joch(k), f'portal_{_n}': lambda k=_k: portal(k), f'rippe_{_n}': lambda k=_k: rippe(k), f'kurve_{_n}': lambda k=_k: kurve(k)})
ALLES['tor_crystal'] = tor  # fuer beide Strecken
