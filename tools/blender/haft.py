# Was auf Oovo IV steht (2Q, Sitzung 71, 31.12.2026). Alles eigene Entwuerfe.
# Leitbild aus PLAN.WORLDS.md: ein Mond, der Gefangene aufbewahrt. Grundform ist die Wabenzelle: sechseckig, ein Sehschlitz, eine Klappe, sonst nichts.
# Daraus sind Tuerme und Terrassen gestapelt, alles andere ist Technik: Schleusen unter Saecken voll Mondstaub, Andockarme, Seilbahn, Erzgreifer.
# Kaltes Blech, wenige warme Lichter. Das Gefaengnis ('h') steht unter Strom, der Henker-Sprint ('e') verfaellt: Teile fehlen, Kabel haengen.
# Vorderseite schaut nach +z, Boden bei y = 0. Aufruf ueber tatooine.py (`bind`).
import math

from mathutils import Matrix, Vector as V

from gezeiten import bogen, setze

PI = math.pi; S3 = math.sqrt(3)


def bind(g):
    globals()['Work'] = g['Work']; globals()['MI'] = g['MI']


# ---------------------------------------------------------------- Handwerk
def wabe(w, r, licht=None, rahmen='mond', tief=.34):
    """Eine Zelle, Blick nach +z: Rahmen, Sehschlitz mit Blende, Klappe, manchmal ein Kasten."""
    w.at(0, 0, 0, PI / 2); w.lathe([(r * .99, -.5), (r * .99, .1), (r * .93, .24), (r * .83, .24), (r * .77, -tief + .04), (r * .77, -tief)], rahmen, 6); w.lathe([(r * .78, -tief), (0, -tief)], 'mond2', 6); w.pop()
    w.box(r * 1.0, r * .2, .1, 0, r * .2, -tief + .04, licht or 'dark', 0); w.box(r * 1.04, .09, .2, 0, r * .36, -tief + .1, 'mond3', 0); w.box(r * .34, r * .2, .08, r * .28, -r * .32, -tief + .04, 'dark', 0)
    if w.r.random() < .3: w.box(r * .36, r * .3, .2, -r * .28, -r * .3, -tief + .1, w.r.choice(('mond3', 'sperr', 'mond')), .02)


def zelle(w, r, warm=.09, kalt=.3):
    q = w.r.random(); wabe(w, r, 'warm' if q < warm else 'cool' if q < warm + kalt else None, 'mond' if w.r.random() < .8 else 'mond3')


def trommel(w, R, y0, reihen, n, leer=None, warm=.09):
    """Ring aus Waben um eine Trommel. Ergebnis: Hoehe der Oberkante."""
    r = 2 * PI * R / (1.5 * n); h = S3 * r; H = h * (reihen + .5)
    w.lathe([(R * .9, y0 - .7), (R * .99, y0 - .5), (R * .99, y0 - .05), (R * .955, y0), (R * .955, y0 + H), (R * .99, y0 + H + .05), (R * .99, y0 + H + .5), (R * .9, y0 + H + .7)], 'mond2', n * 2)
    for k in range(n):
        a = 2 * PI * k / n
        for i in range(reihen):
            if leer and leer(k, i): continue
            w.at(R * math.sin(a), y0 + h * (i + .5 + (.5 if k % 2 else 0)), R * math.cos(a), 0, a); zelle(w, r, warm); w.pop()
    return y0 + H


def gelaender(w, pts, h=1.1, mat='mond3'):
    [w.tube([p + V((0, k, 0)) for p in map(V, pts)], .045, mat, 5) for k in (h, h * .55)]; [w.tube([p, V(p) + V((0, h, 0))], .05, mat, 5) for p in pts]


def galerie(w, R, y, breit=1.5, n=22):
    w.lathe([(R - .4, y - .5), (R + breit * .5, y - .3), (R + breit, y - .1), (R + breit, y + .12), (R - .4, y + .12)], 'mond', n * 2); gelaender(w, bogen(R + breit - .12, 0, 2 * PI, y + .1, n))
    for k in range(n // 2): a = k * 4 * PI / n; w.beam((R * math.cos(a), y - 1.7, R * math.sin(a)), ((R + breit) * math.cos(a), y - .15, (R + breit) * math.sin(a)), .14, .3, 'mond2', .02)


def fachwerk(w, a, b, br, n, mat='mond2', r=.09, br2=None):
    """Gittertraeger mit vier Gurten von a nach b."""
    a, b = V(a), V(b); d = b - a; z = d.normalized(); x = (V((0, 1, 0)) if abs(z.y) < .9 else V((1, 0, 0))).cross(z).normalized(); y = z.cross(x); br2 = br2 or br
    e = lambda t, i: a + d * t + (x * (1 if i in (0, 3) else -1) + y * (1 if i < 2 else -1)) * (br + (br2 - br) * t) / 2
    [w.tube([e(0, i), e(1, i)], r * 1.6, mat, 7) for i in range(4)]
    for k in range(n):
        for i in range(4): j = (i + 1) % 4; w.tube([e(k / n, i), e((k + 1) / n, j)] if k % 2 else [e(k / n, j), e((k + 1) / n, i)], r * .8, mat, 5); w.tube([e((k + 1) / n, i), e((k + 1) / n, j)], r * .8, mat, 5)


def saecke(w, x0, x1, z, y0, reihen, tief=1.1):
    """Mauer aus Saecken voll Mondstaub, laeuft nach oben zurueck."""
    for i in range(reihen):
        x = x0 + (.5 if i % 2 else 0)
        while x < x1 - .4: l = w.r.uniform(.95, 1.35); w.box(l, .5, tief, x + l / 2, y0 + .24 + i * .44, z - i * .12, 'regolith', .2, w.r.uniform(-.06, .06), w.r.uniform(-.08, .08), w.r.uniform(-.05, .05)); x += l * .97


def tafel(w, b, h, n):
    """Nummernschild ohne Schrift: Felder zaehlen von links nach rechts."""
    w.box(b, h, .14, 0, 0, 0, 'mond2', .03); [w.box(b * .13, h * .62, .1, -b * .4 + i * b * .16, 0, .08, 'sperr' if i < n else 'dark', .01) for i in range(6)]


# ---------------------------------------------------------------- Bauten
def wabenturm(seed, R0, bau):
    """Zellenturm: Trommeln aus Waben, jede schmaler als die darunter, dazwischen Umgaenge. Hinten ein Schacht."""
    w = Work(seed); R = w.r; w.lathe([(R0 * 1.55, -6), (R0 * 1.4, 0), (R0 * 1.2, 2.2), (R0 * 1.14, 4.2), (R0 * 1.02, 4.9)], 'mond2', 12, bevel=.08); y = 5.6
    for q in range(6): a = q * PI / 3 + .3; c, s = math.sin(a), math.cos(a); w.beam((R0 * 1.75 * c, -4, R0 * 1.75 * s), (R0 * 1.06 * c, 10, R0 * 1.06 * s), 1.1, 1.7, 'mond', .14); w.box(2.6, 1.2, 2.6, R0 * 1.7 * c, -.2, R0 * 1.7 * s, 'mond2', .12, 0, a)
    for m, (k, reihen, n) in enumerate(bau): y = trommel(w, R0 * k, y, reihen, n); galerie(w, R0 * k - .2, y + .8, 1.5 + .5 * (m == 0)); y += 1.7
    Rk = R0 * bau[-1][0]; w.lathe([(Rk * .9, y - 1), (Rk * .82, y + 1.8), (Rk * .5, y + 2.6), (Rk * .42, y + 4.6), (Rk * .9, y + 5.6), (Rk * .95, y + 7.2), (Rk * .5, y + 8.0), (0, y + 8.2)], 'mond', 24, bevel=.05); [w.box(.12, .34, Rk * .26, Rk * .95 * math.cos(q * PI / 8), y + 6.4, Rk * .95 * math.sin(q * PI / 8), 'cool' if q % 5 else 'warm', 0, 0, -q * PI / 8) for q in range(16)]
    [w.tube([(x, y + 7.6, z), (x, y + 7.6 + h, z)], [.12, .03], 'mond3', 6) for x, z, h in ((-1.2, .4, 9), (.9, -.8, 6.4), (.3, 1.3, 4.2))]; setze(w.lathe([(0, -.3), (.3, -.1), (.3, .2), (0, .42)], 'alarm', 12), V((-1.2, y + 16.8, .4)))
    top = y; w.box(3.4, top - 2, 2.6, 0, top / 2, -R0 * 1.12, 'mond2', .1); [w.box(3.7, .3, 2.9, 0, q * 3.0 + 2, -R0 * 1.12, 'mond', .04) for q in range(int(top / 3))]; [w.tube([(s * 2.3, 0, -R0 * 1.08), (s * 2.3, top + 1, -R0 * .95)], .24, 'mond3', 8) for s in (-1, 1)]
    for a in (-.75, .75): # Kuehlrippen neben dem Schacht
        for q in range(7): t = PI + a + q * .07 * (1 if a > 0 else -1); w.beam((R0 * 1.0 * math.sin(t), 9, R0 * 1.0 * math.cos(t)), (R0 * 1.0 * math.sin(t), top * .62, R0 * 1.0 * math.cos(t)), .09, 2.6, 'mond3', .01)
    w.at(0, 7.4, R0 * 1.06, -.1); w.box(6.2, 4.4, 1.6, 0, 0, 0, 'mond', .16); w.box(4.2, 3.2, .4, 0, -.2, .75, 'dark', .05); [w.box(.34, 3.2, .3, x, -.2, .98, 'mond3', .03) for x in (-1.5, -.5, .5, 1.5)]; w.box(5.4, .24, .3, 0, 1.75, .86, 'alarm', .02); w.pop()
    for q in range(5): w.at(R.uniform(-2, 2) + (-1) ** q * R0, R.uniform(-.2, .3), R0 * 1.45 + R.uniform(-1, 2), 0, R.uniform(0, 3)); w.box(1.6, 1.1, 1.2, 0, .5, 0, R.choice(('mond3', 'sperr', 'mond')), .08); w.pop()
    return w


def wabenwand():
    """Zellentrakt am Hang: drei Terrassen aus Waben, davor Laufstege und Treppen."""
    w = Work(3011); r = 1.5; h = S3 * r; y = .8
    for m, (z, reihen, n) in enumerate(((0, 3, 15), (-4.4, 3, 13), (-8.8, 2, 9))):
        H = h * (reihen + .5) + 1.0; B = n * 2.25; w.box(B + 1.6, H + 1.2, 5.2, 0, y + H / 2 - .5, z - 2.75, 'mond2', .16)
        for k in range(n):
            for i in range(reihen): w.at((k - (n - 1) / 2) * 2.25, y + .3 + h * (i + .5 + (.5 if k % 2 else 0)), z); zelle(w, r, .1); w.pop()
        y += H; w.box(B + 2.6, .3, 5.4, 0, y + .15, z - 2.1, 'mond', .06); gelaender(w, [(x * (B + 2.2) / 2, y + .3, z + .5) for x in (-1, -.8, -.6, -.4, -.2, 0, .2, .4, .6, .8, 1)]); [w.beam((x * (B / 2 + .9), y - H, z + .5), (x * (B / 2 + .9), y, z + .5), .5, .8, 'mond', .06) for x in (-1, 1)]
        [w.box(w.r.uniform(1, 2.4), w.r.uniform(.8, 1.8), 1.4, w.r.uniform(-B / 2, B / 2), y + 1.0, z - 3.2, w.r.choice(('mond3', 'mond', 'mond2')), .08) for _ in range(5)]; y += .4
    for s in (-1, 1): w.slab([(0, -5), (7, -5), (4.4, 2), (3.4, 11), (1.2, 19), (0, 19)], 1.6, 'mond2', .12, Matrix.Translation((s * 18.6, 0, -8)) @ Matrix.Rotation(-PI / 2, 4, 'Y'))
    fachwerk(w, (0, y - 1, -10), (0, y + 13, -10), 2.2, 6, br2=1.0); setze(w.lathe([(0, -.4), (.4, -.1), (.4, .3), (0, .6)], 'alarm', 12), V((0, y + 13.4, -10))); w.at(-9, y + 1.2, -7.4); tafel(w, 7, 2.4, 3); w.pop()
    for s in (-1, 1): [w.box(1.5, .14, .42, s * 12, .8 + q * .3, 6.2 - q * .42, 'mond3', .02) for q in range(14)]
    return w


def schleuse():
    """Druckschleuse, halb im Boden und mit Saecken gegen Strahlung zugedeckt. Rundes Schott mit Riegeln."""
    w = Work(3021); w.at(0, 1.6, -8, PI / 2); w.lathe([(0, -7), (4.0, -7), (5, -6), (5, 5.4), (5.7, 5.7), (5.7, 7.6), (5.2, 8.0), (4.4, 7.9), (4.25, 6.4), (0, 6.4)], 'mond', 44); [w.lathe([(5, y - .3), (5.24, y - .2), (5.24, y + .2), (5, y + .3)], 'mond2', 44) for y in (-4.5, -2, .5, 3)]
    w.lathe([(4.2, 6.42), (4.2, 6.7), (3.7, 6.95), (1.5, 7.2), (1.2, 7.5), (0, 7.55)], 'mond3', 44, bevel=.03)
    for q in range(12): a = q * PI / 6; w.box(.34, .34, 1.5, 0, 0, 0, 'sperr', .05).matrix_world = w.m[-1] @ Matrix.Rotation(a, 4, 'Y') @ Matrix.Translation((3.3, 7.0, 0)) @ Matrix.Rotation(PI / 2, 4, 'Y')
    w.pop(); [w.box(3.4, .22, .7, 0, -.55 + q * .16, 2.2 - q * .7, 'mond3', .03) for q in range(4)]
    for s in (-1, 1): saecke(w, -7.4, 1.0, 0, -.6, 0); w.at(s * 6.2, 0, -7, 0, s * PI / 2); saecke(w, -7, 7, 0, -.8, 7, 1.5); w.pop(); w.at(s * 6.6, 0, .6, 0, -s * .5); saecke(w, -2.4, 2.4, 0, -.8, 6, 1.3); w.pop()
    for z in range(-14, -2, 3): [w.box(2.0, .55, 2.7, x, 6.65 - abs(x) * .16, z, 'regolith', .22, 0, w.r.uniform(-.1, .1), -x * .07) for x in (-3.2, -1.1, 1.1, 3.2)]
    for s in (-1, 1): w.tube([(s * 4.6, -1, 1.2), (s * 4.6, 6.6, 1.2), (s * 3.8, 7.2, 1.6)], .16, 'mond2', 7); w.box(1.1, .5, .7, s * 3.5, 7.1, 1.8, 'mond', .06); w.box(.9, .3, .1, s * 3.5, 7.0, 2.18, 'warm', 0)
    w.at(0, 8.4, -.6); tafel(w, 5.4, 1.9, 2); w.pop(); w.tube([(2.6, 6.2, -9), (2.6, 10.5, -9), (3.4, 11.2, -9)], .3, 'mond3', 9); return w


def andockarm():
    """Andockarm: Pfeiler, 28 m Ausleger, am Ende eine Klaue aus drei Fingern um einen Dichtring. Schlaeuche haengen durch."""
    w = Work(3031); R = w.r; w.lathe([(4.2, -5), (3.8, 0), (2.8, 1.4), (2.2, 5), (2.0, 15), (2.7, 16.2), (2.7, 19), (1.8, 19.8), (0, 20)], 'mond', 16, bevel=.06); [w.lathe([(2.3, y), (2.5, y + .12), (2.5, y + .5), (2.3, y + .62)], 'mond2', 16) for y in (4, 8, 12)]
    fachwerk(w, (-9, 17.6, 0), (21, 17.6, 0), 2.6, 15); w.box(5.4, 3.0, 3.4, -9.6, 17.4, 0, 'mond2', .16); w.box(4.4, 2.6, 3.2, 4.6, 17.6, 0, 'mond3', .14); w.box(2.2, .9, .2, 4.6, 18.0, 1.65, 'cool', .02)
    w.at(23.4, 17.6, 0, 0, 0, -PI / 2); w.lathe([(1.4, -3), (2.2, -2.2), (2.6, -.6), (3.4, .1), (3.4, 1.0), (2.8, 1.2), (2.7, .3), (0, .3)], 'mond', 32, bevel=.03); w.lathe([(2.72, 1.18), (3.3, 1.02), (3.3, 1.3), (2.8, 1.44)], 'rubber', 32)
    for q in range(3): a = q * 2 * PI / 3 + .5; c, s = math.cos(a), math.sin(a); w.beam((3.1 * c, -.8, 3.1 * s), (5.0 * c, 2.0, 5.0 * s), .8, 1.1, 'sperr', .1); w.beam((5.0 * c, 1.8, 5.0 * s), (3.9 * c, 5.0, 3.9 * s), .6, .9, 'mond2', .1); w.tube([(2.9 * c, -2.2, 2.9 * s), (4.6 * c, 1.0, 4.6 * s)], .2, 'steel', 8)
    w.pop(); [w.rope((-6 + q * 9, 16.2, z), (3 + q * 9, 16.2, z), R.uniform(1.2, 2.4), .11, 'rubber', 11) for q in range(3) for z in (-.7, 0, .8)]; [w.tube([(x, 17.6 - 1.3, 1.3), (x, 17.6 - 2.1, 1.3)], .06, 'mond3', 5) for x in range(-6, 21, 3)]
    [setze(w.lathe([(0, -.22), (.24, -.05), (.24, .16), (0, .3)], 'alarm', 10), V(p)) for p in ((21.4, 19.4, 0), (-12, 19.2, 0))]; w.at(0, 9.8, 2.3); tafel(w, 3.4, 1.4, 4); w.pop(); w.box(7, 1.4, 6, 0, -.3, 0, 'mond2', .2); return w


def kabelmast():
    """Stuetze der Seilbahn mit Umlenkrollen und einer haengenden Transportzelle."""
    w = Work(3041); [fachwerk(w, (s * 4.6, -4, 0), (s * 1.0, 25, 0), 1.9, 13, br2=.9) for s in (-1, 1)]; [w.box(3.6, 1.6, 3.6, s * 4.6, -.4, 0, 'mond2', .2) for s in (-1, 1)]; [fachwerk(w, (-3.4 + q * .8, 8 + q * 7, 0), (3.4 - q * .8, 8 + q * 7, 0), .8, 4, r=.06) for q in range(2)]
    w.box(15, 1.3, 1.7, 0, 25.6, 0, 'mond', .14); w.box(4.6, 2.2, 2.6, 0, 27.0, 0, 'mond2', .14)
    for s in (-1, 1):
        for z in (-1.5, 1.5): w.at(s * 6.4, 25.4, z, 0, 0, 0); w.at(0, 0, 0, 0, 0, PI / 2); w.lathe([(0, -.3), (1.0, -.3), (1.25, -.22), (1.0, 0), (1.25, .22), (1.0, .3), (0, .3)], 'steel', 26); w.pop(); w.pop()
        w.tube([(s * 6.4, 26.4, -5.6), (s * 6.4, 26.45, 0), (s * 6.4, 26.4, 5.6)], .09, 'steel', 6); [w.box(.5, .4, .7, s * 6.4, 26.4, z, 'mond2', .06) for z in (-5.6, 5.6)]
    w.at(6.4, 25.4, 3.6); w.beam((0, .7, -.9), (0, .7, .9), .5, .4, 'sperr', .05); w.tube([(0, .5, 0), (0, -2.4, 0)], .16, 'mond3', 8); w.at(0, -4.7, 0); w.box(3.0, 3.4, 4.4, 0, 0, 0, 'mond', .3); w.box(3.3, .4, 4.7, 0, 1.75, 0, 'mond2', .1); w.box(3.3, .4, 4.7, 0, -1.75, 0, 'mond2', .1)
    for s in (-1, 1): w.box(.12, .5, 3.0, s * 1.52, .5, 0, 'warm', 0); [w.box(.2, 1.0, .1, s * 1.58, .5, z, 'mond2', 0) for z in (-1, -.35, .35, 1)]
    w.pop(); w.pop(); setze(w.lathe([(0, -.3), (.3, -.1), (.3, .2), (0, .4)], 'alarm', 12), V((0, 28.6, 0))); return w


def erzgreifer():
    """Bruecke ueber einem Trichter, darunter ein Greifer mit sechs Schalen. Ringsum Erz."""
    w = Work(3051); R = w.r
    for s in (-1, 1): [fachwerk(w, (s * 9, -3, z), (s * 8, 15, z * .8), 1.5, 9) for z in (-4.5, 4.5)]; w.box(2.4, 1.3, 13, s * 9, -.2, 0, 'mond2', .2)
    [fachwerk(w, (-11.5, 16, z), (11.5, 16, z), 1.6, 14) for z in (-3.4, 3.4)]; w.box(5.4, 2.6, 8.6, 1.6, 17.6, 0, 'mond', .2); w.box(3.4, .8, .12, 1.6, 18.0, 4.32, 'warm', 0); [w.at(1.6 + s * 2.2, 16.2, z, PI / 2) or w.lathe([(0, -.25), (.7, -.25), (.7, .25), (0, .25)], 'steel', 20) and w.pop() for s in (-1, 1) for z in (-3.4, 3.4)]
    [w.tube([(1.6 + x, 16.4, z), (1.6 + x * .6, 9.4, z * .6)], .07, 'steel', 6) for x in (-.8, .8) for z in (-.8, .8)]; w.lathe([(0, 9.8), (1.4, 9.7), (1.7, 9.0), (1.3, 8.2), (.6, 7.8), (0, 7.7)], 'sperr', 24, bevel=.04).matrix_world.translation.x += 1.6
    for q in range(6): a = q * PI / 3; w.at(1.6, 8.6, 0, 0, a); w.tube([(1.2, 0, 0), (3.0, -.7, 0), (3.3, -2.6, 0), (2.1, -4.4, 0), (.7, -5.0, 0)], [.42, .5, .46, .34, .1], 'mond2', 9); w.beam((.8, .5, 0), (2.9, -1.0, 0), .16, .16, 'steel', .02); w.pop()
    w.lathe([(3.0, -1), (3.4, 1.2), (5.8, 4.4), (6.1, 4.5), (6.1, 5.1), (5.6, 5.1), (3.0, 1.4)], 'mond', 6, bevel=.08).matrix_world.translation.x -= 3.2; [w.box(w.r.uniform(.5, 1.5), w.r.uniform(.4, 1.1), w.r.uniform(.5, 1.4), -3.2 + 3.6 * math.cos(a) * k, 3.9 + (1 - k) * 1.6, 3.6 * math.sin(a) * k, 'basalt', .22, a, a * 2, a) for a, k in ((R.uniform(0, 6.3), R.random() ** .5) for _ in range(46))]
    for _ in range(60): a, k = R.uniform(0, 6.3), 6.5 + 5 * R.random() ** 2; s = R.uniform(.3, 1.3); w.box(s, s * .7, s * .9, k * math.cos(a) * 1.1, .1, k * math.sin(a), 'basalt', .25 * s, a, a * 3, a)
    return w


def tankbund():
    """Fuenf Kugeltanks im Rahmen: Atemluft, streng bewacht."""
    w = Work(3061)
    for i, (x, z, r) in enumerate(((-6.4, 0, 3.4), (0, -1.2, 3.8), (6.6, 0, 3.4), (-3.2, 5.2, 2.5), (3.6, 5.2, 2.5))):
        y = r + 1.7; w.at(x, y, z); w.lathe([(r * math.sin(t), -r * math.cos(t)) for t in (q / 18 * PI for q in range(19))], 'mond3', 36); [w.lathe([(r * 1.005 * math.cos(b), r * math.sin(b) - .1), (r * 1.02 * math.cos(b), r * math.sin(b)), (r * 1.005 * math.cos(b), r * math.sin(b) + .1)], 'mond2', 36) for b in (-.7, 0, .7)]
        [w.tube([(r * .98 * c, -.1, r * .98 * s), (r * 1.12 * c, -r - 1.9, r * 1.12 * s)], .2, 'mond2', 8) for c, s in ((math.cos(q * PI / 3), math.sin(q * PI / 3)) for q in range(6))]; w.lathe([(0, r + .5), (.6, r + .5), (.7, r + .1), (.7, r - .4)], 'mond', 16); w.box(1.6, .5, .1, 0, .6, r * 1.0, 'sperr' if i % 2 else 'alarm', .02, -.16); w.pop()
        w.tube([(x, y + r + .4, z), (x, y + r + 1.2, z), (x * .6, 10.6, z * .6 + 1), (0, 10.6, 1)], .16, 'steel', 7)
    w.box(20, .8, 14, 0, -.5, 2, 'mond2', .16); gelaender(w, [(x, 0, 9.0) for x in range(-10, 11, 2)]); w.tube([(0, 10.6, 1), (0, 10.6, 7.5), (0, 1.4, 7.8), (0, .6, 9.6)], .3, 'mond', 9); w.at(0, 3.4, 8.2); tafel(w, 3.4, 1.3, 5); w.pop(); return w


def solarfaecher():
    """Sonnenfaecher: elf Blaetter auf einer Nabe, der Sonne nachgefuehrt. Ein Blatt ist weg."""
    w = Work(3071); w.lathe([(2.6, -4), (2.2, 0), (1.1, 1.2), (.8, 7.4), (1.3, 8.2), (0, 8.6)], 'mond', 14, bevel=.05); w.at(0, 9.0, 0, -.62)
    w.at(0, 0, 0, PI / 2); w.lathe([(0, -.9), (1.3, -.8), (1.5, 0), (1.2, .7), (0, .9)], 'mond2', 24, bevel=.03); w.pop()
    for q in range(11):
        if q == 7: continue
        w.at(0, 0, 0, 0, 0, -1.32 + q * .264); w.beam((0, 1, -.2), (0, 14.4, -.2), .2, .34, 'mond3', .02); P = [(-.5, 2.2), (.5, 2.2), (1.72, 13.9), (1.2, 14.6), (-1.2, 14.6), (-1.72, 13.9)]; w.slab(P, .12, 'solar', .02); [w.beam((P[i][0], P[i][1], 0), (P[(i + 1) % 6][0], P[(i + 1) % 6][1], 0), .1, .2, 'mond', 0) for i in range(6)]
        [w.box(1.0 + 2.44 * (y - 2.2) / 11.7, .05, .04, 0, y, .08, 'mond3', 0) for y in range(3, 14)]; w.pop()
    w.pop(); w.box(3.0, 1.5, 2.2, 2.6, .5, .6, 'mond3', .12); w.rope((1.2, 1.4, .4), (.6, 6.4, .4), .9, .1, 'rubber'); return w


def strahlerwand():
    """Waermestrahler: glimmende Rippen auf einem Bock, davor Rohre."""
    w = Work(3081); [fachwerk(w, (x, -3, 1.2), (x, 9.5, -.6), 1.0, 7, r=.07) for x in (-8, 0, 8)]; [w.box(17.6, .5, 1.0, 0, y, -.1, 'mond2', .08) for y in (2.2, 9.8)]
    [w.box(.13, 7.2, 2.0, -8.2 + q * .42, 6, -.1, 'mond3' if q % 5 else 'mond', .01) for q in range(40)]; [w.box(.16, 5.6, .06, -8 + q * 1.68, 6, .96, 'alarm', 0) for q in range(10) if q not in (3, 7)]
    [w.tube([(-9.4, y, .9), (9.4, y, .9)], .22, 'steel', 8) for y in (2.9, 9.2)]; [w.tube([(s * 9.4, 2.9, .9), (s * 9.9, 2.4, .9), (s * 9.9, -.4, 1.4)], .22, 'steel', 8) for s in (-1, 1)]; return w


def bohrwurm():
    """Schuerffahrzeug, von einem Einschlag halbiert: Bohrkopf vorn, Heck steht drei Meter weiter schief."""
    w = Work(3091); R = w.r; sec = lambda z, k=1.0, dx=0, dy=0: [V((2.7 * k * math.cos(a) * (1 if abs(math.cos(a)) < .8 else .94) + dx, 3.2 + 2.3 * k * math.sin(a) + dy, z)) for a in (q / 18 * 2 * PI for q in range(18))]
    w.at(-1.0, 0, 4.4, .05, .1, .06); w.loft([sec(z, k) for z, k in ((4.6, .82), (3.8, .97), (1, 1), (-1.4, 1), (-2.6, .96))], 'mond', 1, .04, (True, False), ('sperr', 'mond', 'mond2')); w.lathe([(1.9, 0), (2.1, -.1), (2.1, -2.3), (1.6, -2.5)], 'soot', 20).matrix_world = w.m[-1] @ Matrix.Translation((0, 3.2, -2.4)) @ Matrix.Rotation(PI / 2, 4, 'X')
    w.at(0, 3.0, 5.0, PI / 2); w.lathe([(3.2, -.4), (3.5, .2), (3.0, .9), (1.7, 2.2), (.5, 3.4), (0, 3.6)], 'mond2', 30, mod=lambda a, i: 1 + .07 * math.sin(a * 6 + i * .9)); [w.box(.3, .9, .5, 0, 0, 0, 'steel', .05).__setattr__('matrix_world', w.m[-1] @ Matrix.Rotation(q * .9, 4, 'Y') @ Matrix.Translation((3.2 - q * .17, .4 + q * .19, 0))) for q in range(17)]; w.pop()
    raeder = lambda: [(w.at(s * 2.9, 1.3, z, 0, 0, PI / 2), w.lathe([(0, -.5), (.9, -.55), (1.3, -.5), (1.42, 0), (1.3, .5), (.9, .55), (0, .5)], 'rubber', 20, mod=lambda a, i: 1 + (.05 if i in (2, 3, 4) else 0) * math.cos(a * 10)), w.lathe([(0, -.62), (.6, -.62), (.7, 0), (.6, .62), (0, .62)], 'mond3', 10), w.pop()) for s in (-1, 1) for z in (-1.4, 1.8)]
    raeder(); w.box(3.0, 1.0, .1, 0, 4.6, 4.0, 'dark', .02, -.3); w.pop(); w.at(1.2, -.3, -5.4, -.16, -.24, -.16); w.loft([sec(z, k) for z, k in ((2.4, .97), (1, 1), (-2.8, 1), (-4.0, .86))], 'mond', 1, .04, (False, True), ('sperr', 'mond', 'mond2')); raeder(); w.junk(-1.8, 1.8, -2.6, .6, 5.4, 12, ('mond', 'mond2', 'mond3', 'sperr'), 1.3); w.tube([(1.4, 5.2, -2.6), (1.4, 7.4, -2.8), (1.9, 8.0, -3.2)], .26, 'mond2', 9); w.pop()
    for _ in range(26): a = R.uniform(0, 6.3); s = -1 if R.random() < .5 else 1; z = 1.5 if s > 0 else -2.6; p = V((2.2 * math.cos(a), 3.0 + 1.9 * math.sin(a), z)); w.tube([p, p + V((R.uniform(-.5, .5), R.uniform(-.6, .6), -s * R.uniform(.5, 1.8))), p + V((R.uniform(-.9, .9), R.uniform(-1.6, .3), -s * R.uniform(1.0, 2.6)))], [.1, .08, .03], R.choice(('soot', 'mond2', 'rubber', 'rust')), 5)
    for _ in range(40): a, k = R.uniform(0, 6.3), R.uniform(1.0, 7); s = R.uniform(.2, .9); w.box(s, s * .2, s * .7, k * math.cos(a), .06, -.6 + k * math.sin(a) * .8, R.choice(('mond', 'soot', 'sperr', 'basalt')), .02, R.uniform(-.5, .5), a, R.uniform(-.5, .5))
    return w


def transporter():
    """Mittelstueck eines Gefangenentransporters, aufgerissen: Spanten, Sitzreihen, offene Schleuse."""
    w = Work(3101); R = w.r; w.at(0, 1.2, 0, .04, .2, .22); ring = lambda z, k=1.0: [V((4.6 * k * math.cos(a), 3.6 + 3.5 * k * math.sin(a), z)) for a in (q / 26 * 2 * PI for q in range(26))]
    w.loft([ring(z) for z in (-9, -6.6, -4.2, -1.8, .6)], 'mond', 1, .05, (False, False), ('mond3', 'mond', 'mond2'), skip=.13); w.loft([ring(z, .93) for z in (-9, -4, .6)], 'soot', caps=(False, False))
    for z in (-9, -6.6, -4.2, -1.8, .6, 3.0, 5.4, 7.8): t = 1 if z < 1 else max(.35, 1 - (z - 1) * .11); w.tube([V((4.5 * math.cos(a), 3.6 + 3.4 * math.sin(a), z + R.uniform(-.15, .15))) for a in (-PI / 2 - .4 + q / 20 * 2 * PI * t for q in range(21))], .2, 'mond2', 7)
    w.box(6.4, .3, 17.5, 0, 1.4, -.6, 'mond2', .06); [(w.box(.9, .16, .9, x, 2.0, z, 'cloth', .05), w.box(.9, 1.1, .16, x, 2.6, z + .42, 'cloth', .05), w.box(.08, .6, .7, x + .5, 2.4, z, 'mond3', 0)) for x in (-2.6, -1.4, 1.4, 2.6) for z in (-7, -5, -3, -1, 1, 3) if R.random() < .8]
    w.at(-4.6, 3.4, -3, 0, -PI / 2); w.at(0, 0, 0, PI / 2); w.lathe([(1.6, -.2), (1.9, .2), (2.2, .3), (2.2, .7), (1.7, .8), (1.6, .2)], 'sperr', 28); w.pop(); w.at(2.2, 0, .5, 0, -1.9); w.at(0, 0, 0, PI / 2); w.lathe([(0, -.12), (1.5, -.12), (1.7, .06), (1.2, .2), (0, .26)], 'mond3', 28).matrix_world.translation += V((-1.6, 0, 0)); w.pop(); w.pop(); w.pop(); w.pop()
    for _ in range(34): a = R.uniform(-1.2, 1.2); k = R.uniform(8, 17); s = R.uniform(.4, 2.0); w.box(s, .08, s * .6, k * math.sin(a) * .8, .1 + R.random() * .3, k * math.cos(a), R.choice(('mond3', 'mond', 'mond2', 'cloth', 'soot')), .01, R.uniform(-.6, .6), R.uniform(0, 6), R.uniform(-.6, .6))
    return w


def streugut():
    """Was aus Block 12 gesogen wurde: Pritschen, Tabletts, Spinde."""
    w = Work(3111); R = w.r
    for q in range(6): w.at(R.uniform(-6, 6), .2, R.uniform(-5, 5), R.uniform(-.3, .3), R.uniform(0, 6), R.uniform(-.4, .4)); w.box(2.1, .14, .9, 0, .5, 0, 'mond3', .03); w.box(2.0, .16, .8, 0, .64, 0, 'cloth2' if q % 2 else 'cloth', .06); [w.box(.1, .5, .1, x, .22, z, 'mond2', 0) for x in (-.95, .95) for z in (-.38, .38)]; w.pop()
    for q in range(4): w.at(R.uniform(-7, 7), .1, R.uniform(-6, 6), R.choice((0, 1.5)), R.uniform(0, 6), R.uniform(-.2, .2)); w.box(.9, 2.0, .6, 0, .7, 0, R.choice(('mond', 'sperr')), .05); w.box(.8, .9, .05, 0, 1.1, .32, 'mond2', .01); w.box(.8, .8, .05, .4, .2, .5, 'mond2', .01, 0, 1.1); w.pop()
    [w.box(.5, .05, .36, R.uniform(-8, 8), .05 + R.random() * .1, R.uniform(-7, 7), 'mond3', .02, R.uniform(-.4, .4), R.uniform(0, 6), R.uniform(-.4, .4)) for _ in range(26)]; [w.lathe([(0, 0), (.12, .02), (.16, .16), (.14, .17), (.1, .05), (0, .04)], 'mond3', 12).__getattribute__('matrix_world').__setattr__('translation', V((R.uniform(-7, 7), .02, R.uniform(-6, 6)))) for _ in range(12)]
    return w


def prallwand():
    """Schutzwand gegen Einschlaege: drei Felder, Streben nach hinten, Krater in der Haut."""
    w = Work(3121); R = w.r
    for x in (-5.2, 0, 5.2): w.box(5.0, 6.2, .5, x, 2.9, 0, 'mond', .1, -.09); [w.box(.34, 5.6, .5, x + d, 2.9, .3, 'mond2', .04, -.09) for d in (-1.6, 0, 1.6)]; w.beam((x, 5.2, -.6), (x, -.6, -4.4), .5, .6, 'mond2', .06); w.box(2, .8, 1.8, x, -.1, -4.2, 'mond2', .1)
    w.box(16.6, .5, 1.0, 0, 6.1, -.55, 'sperr', .08); w.box(16.6, .9, 1.6, 0, -.2, .1, 'mond2', .1); [(w.at(x, 1 + R.random() * 4, .5, PI / 2 - .09), w.lathe([(.7, 0), (.5, .14), (.3, .02), (0, -.1)], 'soot', 12, mod=lambda a, i: 1 + .2 * math.sin(a * 5 + i)), w.pop()) for x in (-6, -3.8, 1.2, 4.6, 6.4)]; w.at(-5.2, 4.2, .75, -.09); tafel(w, 3.4, 1.3, 2); w.pop(); return w


def parabol():
    w = Work(3131); w.lathe([(3.0, -4), (2.6, 0), (1.5, 1), (1.2, 6.4), (1.9, 7.2), (0, 7.4)], 'mond', 14, bevel=.05); w.at(0, 10.4, 0, -.7); [w.beam((s * 1.5, -3.4, -.4), (s * 1.7, 0, -.6), .5, .9, 'mond2', .08) for s in (-1, 1)]
    w.at(0, 0, 0, PI / 2); w.lathe([(0, -.2), (1.5, -.05), (3, .4), (4.5, 1.15), (6, 2.2), (6.9, 3.0), (7.0, 2.8), (6, 1.9), (4.5, .85), (3, .1), (1.5, -.35), (0, -.5)], 'mond3', 48); [w.beam((1.2 * math.cos(a), -.7, 1.2 * math.sin(a)), (6.4 * math.cos(a), 2.1, 6.4 * math.sin(a)), .12, .5, 'mond2', .01) for a in (q * PI / 8 for q in range(16))]; w.lathe([(0, -2), (1.4, -1.9), (1.4, -.6), (0, -.5)], 'mond2', 16)
    [w.tube([(4.6 * math.cos(a), 1.2, 4.6 * math.sin(a)), (0, 7.2, 0)], .09, 'mond2', 6) for a in (.5, 2.6, 4.7)]; w.lathe([(0, 6.6), (.5, 6.8), (.5, 7.6), (0, 7.8)], 'mond', 12); w.pop(); w.pop(); w.box(3.4, 2.0, 2.4, 3.2, .6, .4, 'mond3', .14); w.box(1.4, .3, .1, 3.2, 1.0, 1.64, 'cool', 0); return w


def wachnadel():
    """Wachnadel: Dreibein, eine Kabine, die einseitig auskragt, darunter der Schlitz des Scheinwerfers."""
    w = Work(3141); [w.tube([(7.0 * math.cos(a), -4, 7.0 * math.sin(a)), (2.6 * math.cos(a), 13, 2.6 * math.sin(a)), (.9 * math.cos(a), 26, .9 * math.sin(a))], [.75, .55, .42], 'mond2', 10) for a in (PI / 2, PI / 2 + 2.1, PI / 2 - 2.1)]; w.lathe([(1.0, 0), (.9, 26), (1.4, 27)], 'mond', 10)
    [w.lathe([(k, y - .2), (k + .3, y), (k, y + .2)], 'mond3', 20) for k, y in ((3.9, 8.6), (2.2, 15.4))]; w.at(0, 28.4, 1.6); sec = lambda y, k: [V((3.9 * k * math.cos(a), y, 2.2 + 5.4 * k * math.sin(a) - 1.2)) for a in (q / 8 * 2 * PI + PI / 8 for q in range(8))]
    w.loft([sec(y, k) for y, k in ((-1.8, .55), (-.6, .92), (0, 1), (2.4, 1.06), (3.1, .98), (3.6, .6))], 'mond', bevel=.1); w.loft([sec(y, k * 1.012) for y, k in ((.8, 1.02), (1.9, 1.045))], 'cool', caps=(False, False), bevel=0); [w.beam(V(sec(.7, 1.03)[q]), V(sec(2.0, 1.06)[q]), .3, .3, 'mond2', .02) for q in range(8)]
    w.box(3.2, .5, .3, 0, -.9, 6.0, 'warm', .02, .4); w.tube([(-1, 3.4, 0), (-1, 9, 0)], [.1, .03], 'mond3', 6); setze(w.lathe([(0, -.25), (.26, -.05), (.26, .2), (0, .36)], 'alarm', 12), V((1.2, 32.4, .6))); w.pop(); return w


# ---------------------------------------------------------------- Teile der Strecken ('h' Gefaengnis, 'e' Henker-Sprint)
def joch(kind):
    """Bogen ueber der Bahn, 30,9 x 25,6 m, Fuesse bis -10: Kaesten aus Blech, zwischen ihnen Leuchtbaender. Beim Henker fehlen Kaesten."""
    w = Work(3201 if kind == 'h' else 3202); n = 26; E = lambda a, d=0, z=0: V(((30.9 + d) * math.cos(a), (25.6 + d) * math.sin(a), z)); rot = lambda a: math.atan2(math.sin(a) / 25.6, math.cos(a) / 30.9)
    for i in range(n):
        a = PI * (i + .5) / n; p = E(a, .9); weg = kind == 'e' and i in (5, 6, 12, 19); w.at(p.x, p.y, 0, 0, 0, rot(a))
        if not weg: w.box(1.7, 3.0, 2.4, 0, 0, 0, 'mond' if i % 4 else 'mond3', .16); w.box(1.9, .5, 2.7, 0, -1.55, 0, 'mond2', .08); (i % 3 == 1) and w.box(.12, 2.0, .7, -.9, 0, 0, 'warm' if kind == 'h' else 'alarm', 0); (i % 5 == 2) and w.box(.6, 1.2, 1.4, 1.1, 0, 0, 'sperr', .06)
        w.pop()
    [w.tube([E(PI * q / 60, .9 + d, z) for q in range(61)], .16, 'mond2', 7) for d, z in ((-.6, -1.0), (-.6, 1.0), (.8, 0))]; [w.lathe([(3.4, -10), (3.0, -3), (2.4, 0), (1.9, .6)], 'mond2', 8, bevel=.1).matrix_world.__setattr__('translation', V((s * 31.6, 0, 0))) for s in (-1, 1)]
    if kind == 'e': [w.rope(E(PI * (i + .5) / n, 0, z), E(PI * (i + 1.6) / n, 0, z), 2.4, .08, 'rubber', 9) for i in (4, 6, 12, 18) for z in (-.6, .5)]
    return w


def portal(kind):
    """Tunnelmund 34 x 26 m: Druckkragen aus Segmenten, Riegel ringsum, Warnfeuer."""
    w = Work(3211 if kind == 'h' else 3212); R = w.r; W, H = 34.0, 26.0; n = 24; E = lambda a, k: ((W + k) * math.cos(a), (H + k) * math.sin(a)); rot = lambda a: math.atan2(math.sin(a) / H, math.cos(a) / W)
    for i in range(n):
        a = PI * (i + .5) / n; x, y = E(a, 2.6); schief = R.uniform(-.05, .05) if kind == 'e' else 0; w.at(x, y, 0, 0, schief, rot(a)); w.box(5.0, 2 * PI * 31 / n / 2 * .96, 3.4, 0, 0, 0, 'mond' if i % 3 else 'mond3', .22); w.box(1.2, 1.4, .8, -1.5, 0, 1.9, 'mond2', .1); (kind == 'h' or R.random() < .55) and w.box(.8, 2.4, .5, 1.4, 0, 1.85, 'sperr' if i % 2 else 'mond2', .06); w.pop()
    [w.tube([(*E(PI * q / 60, k), z) for q in range(61)], r, 'mond2', 9) for k, r, z in ((.25, .36, 1.7), (5.2, .3, 1.4))]; [(w.box(3.6, 9, 4.4, s * (W + 6.4), 0, 0, 'mond2', .25), w.box(3.9, .8, 4.7, s * (W + 6.4), 4.7, 0, 'mond', .1), w.box(1.0, .5, .3, s * (W + 6.4), 3.4, 2.3, 'alarm', .03)) for s in (-1, 1)]
    [setze(w.lathe([(.7, -.2), (.7, .2), (.4, .7), (0, .8)], 'alarm' if kind == 'e' else 'warm', 16), Matrix.Translation((*E(a, 2.6), 1.75)) @ Matrix.Rotation(PI / 2, 4, 'X')) for a in (.5, .86, 1.22, PI / 2, PI - 1.22, PI - .86, PI - .5)]; return w


def rippe(kind):
    """Ausbau der Tunnel, Umriss wie `portal`: Kastenspant mit Kabeltrassen."""
    w = Work(3221 if kind == 'h' else 3222); W, H = 34.0, 26.0; n = 18; E = lambda a, k: ((W + k) * math.cos(a), (H + k) * math.sin(a))
    for i in range(n): a = PI * (i + .5) / n; x, y = E(a, -.7); w.at(x, y, 0, 0, 0, math.atan2(math.sin(a) / H, math.cos(a) / W)); w.box(1.1, 2 * PI * 30 / n / 2 * 1.01, 1.5, 0, 0, 0, 'mond2', .1); w.box(.3, 2.0, 1.9, -.6, 0, 0, 'mond' if i % 2 else 'mond3', .05); w.pop()
    [w.tube([(*E(PI * i / 40, -1.45), z) for i in range(41)], .1, 'rubber', 6) for z in (-.55, 0, .55)]; [w.box(2.4, 3.4, 2.6, s * (W - 1.0), .2, 0, 'mond2', .16) for s in (-1, 1)]; hell = ((.6, 'cool'), (PI / 2, 'cool'), (PI - .6, 'cool')) if kind == 'h' else ((1.0, 'alarm'), (PI - .7, 'warm'))
    [(w.at(*E(a, -1.5), 0, 0, 0, math.atan2(math.sin(a) / H, math.cos(a) / W)), w.box(.3, 2.6, .8, 0, 0, 0, 'mond', .05), w.box(.1, 2.2, .5, -.2, 0, 0, m, 0), w.pop()) for a, m in hell]; return w


def kurve(kind):
    """Richtungstafel vor engen Kurven: Pfeile aus Leuchtstaeben in einem Rahmen."""
    w = Work(3231 if kind == 'h' else 3232); [w.beam((x, -7.6, -.4), (x, 2.6, -.4), .5, .6, 'mond2', .05) for x in (-6.6, 0, 6.6)]; w.box(15.4, 4.6, .3, 0, 0, -.1, 'mond2', .1); [w.box(15.8, .34, .6, 0, y, 0, 'mond', .05) for y in (-2.3, 2.3)]; [w.box(.34, 4.6, .6, x, 0, 0, 'mond', .05) for x in (-7.8, 7.8)]
    for i in range(5):
        if kind == 'e' and i == 3: continue
        for s in (-1, 1): w.beam((-5.9 + i * 2.7, s * 1.7, .16), (-4.6 + i * 2.7, 0, .16), .42, .16, 'warm' if kind == 'h' else 'alarm', .02)
    return w


ALLES = {'wabenturm_a': lambda: wabenturm(3001, 7.0, ((1, 6, 20), (.88, 5, 18), (.74, 3, 16))), 'wabenturm_b': lambda: wabenturm(3002, 5.6, ((1, 4, 16), (.84, 3, 14))), 'wabenwand': wabenwand, 'schleuse': schleuse, 'andockarm': andockarm, 'kabelmast': kabelmast, 'erzgreifer': erzgreifer,
         'tankbund': tankbund, 'solarfaecher': solarfaecher, 'strahlerwand': strahlerwand, 'bohrwurm': bohrwurm, 'transporter': transporter, 'streugut': streugut, 'prallwand': prallwand, 'parabol': parabol, 'wachnadel': wachnadel}
for _n, _k in (('oovo', 'h'), ('executioner', 'e')): ALLES.update({f'joch_{_n}': lambda k=_k: joch(k), f'portal_{_n}': lambda k=_k: portal(k), f'rippe_{_n}': lambda k=_k: rippe(k), f'kurve_{_n}': lambda k=_k: kurve(k)})
