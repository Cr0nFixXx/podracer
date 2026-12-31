# Was die Flussleute von Baroonda bauen (2OA, Sitzung 58, 30.12.2026). Vorher standen am Dschungelfluss-Sprint Traeger, Rohre und Pfeiltafeln, die jede
# Welt hatte. Alles eigene Entwuerfe, eine Bauweise: Sie lassen Wurzeln wachsen, wo sie etwas brauchen, flechten mit Rohr, was dazwischen offen bleibt,
# decken mit Kielen alter Boote und haengen ausgehoehlte Kuerbisse als Lampen auf. Darunter liegt Aelteres: Quader aus Kalk mit eingeschlagenen Spiralen.
# Wird von tatooine.py geladen (`bind`), Aufruf und Format wie dort. Masse der Streckenteile wie in hochland.py und wegrand.py.
import bmesh, math
from mathutils import Matrix, Vector as V

PI = math.pi


def bind(g):
    for k in ('Work', 'ngon'): globals()[k] = g[k]


# ---------------------------------------------------------------- Handwerk
def kurve(pts, m):
    """Glatte Linie durch die Punkte, m Stuecke."""
    P = [V(p) for p in pts]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; out = []; n = len(P) - 3
    for i in range(m + 1):
        t = i / m * n; k = min(n - 1, int(t)); f = t - k; a, b, c, d = P[k:k + 4]
        out.append(.5 * ((2 * b) + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3))
    return out


def strang(w, pts, r, k=4, turn=1.3, mat='root', m=26, dick=.62, spitz=.5, n=9):
    """Wurzeln, die sich umeinander gedreht haben. r = Halbmesser des ganzen Buendels am Anfang, `spitz` = Anteil am Ende."""
    P = kurve(pts, m); R = w.r; ph = R.uniform(0, 6.28)
    for q in range(k):
        line = []; rad = []; a0 = ph + q / k * 2 * PI; own = R.uniform(.8, 1.18)
        for i, p in enumerate(P):
            t = i / m; tan = (P[min(m, i + 1)] - P[max(0, i - 1)]).normalized(); up = V((0, 0, 1)) if abs(tan.z) < .9 else V((1, 0, 0)); x = tan.cross(up).normalized(); y = tan.cross(x); rr = r * (1 + (spitz - 1) * t); a = a0 + turn * 2 * PI * t + .35 * math.sin(t * 9 + q)
            line.append(tuple(p + (x * math.cos(a) + y * math.sin(a)) * rr * .52 * (1 + .16 * math.sin(t * 17 + q * 2.1)))); rad.append(max(.02, rr * dick * own * (1 + .14 * math.sin(t * 23 + q * 1.7))))
        w.tube(line, rad, mat if q % 3 else 'timber2', n)


def wurzel(w, a, b, r0, r1, krumm=.5, mat='root', m=9, n=8):
    """Eine einzelne Wurzel, die ihren Weg sucht."""
    a, b = V(a), V(b); L = (b - a).length; R = w.r; P = [a.lerp(b, i / m) + V([R.uniform(-1, 1) * krumm * L * .09 * math.sin(i / m * PI) for _ in range(3)]) for i in range(m + 1)]
    return w.tube([tuple(p) for p in P], [(r0 + (r1 - r0) * i / m) * R.uniform(.88, 1.14) for i in range(m + 1)], mat, n)


def moos(w, x, y, z, r, flach=.42, mat='moss'):
    """Polster: sitzt auf, was darunter liegt."""
    s = w.r.uniform(0, 9); return setattr(w.lathe([(.02, flach * r), (r * .5, flach * r * .9), (r * .86, flach * r * .5), (r, 0), (r * .8, -flach * r * .35), (.02, -flach * r * .4)], mat, 16, mod=lambda a, i: 1 + .16 * math.sin(a * 3 + s + i) + .1 * math.sin(a * 5 - s)), 'matrix_world', w.m[-1] @ Matrix.Translation((x, y, z)))


def laub(w, x, y, z, r, n=46, gross=.5, mat='moss'):
    """Buschel aus Blaettern, jedes ein gewoelbter Koerper. Aussen dicht, innen leer, die Spitzen haengen."""
    R = w.r; bm = bmesh.new()
    for _ in range(n):
        a, c = R.uniform(0, 2 * PI), R.uniform(-.45, 1); u = math.sqrt(max(0, 1 - c * c)); d = V((u * math.cos(a), c * .72, u * math.sin(a))); o = d * r * R.uniform(.62, 1.04); g = gross * R.uniform(.7, 1.35)
        run = (d * .7 + V((R.uniform(-.5, .5), -.55, R.uniform(-.5, .5)))).normalized(); side = run.cross(V((0, 1, 0)) if abs(run.y) < .95 else V((1, 0, 0))).normalized(); up = side.cross(run)
        v = [bm.verts.new(V((x, y, z)) + o + run * l * g + side * b * g + up * h * g) for l, b, h in ((0, 0, 0), (.55, .3, .02), (.55, -.3, .02), (1.35, 0, -.16), (.6, 0, .13), (.6, 0, .05))]
        for f in ((0, 1, 4), (1, 3, 4), (3, 2, 4), (2, 0, 4), (1, 0, 5), (3, 1, 5), (2, 3, 5), (0, 2, 5)): bm.faces.new([v[k] for k in f])
    return w.add(bm, mat, 0)


def liane(w, x, y, z, l, r=.035, laub=True):
    """Haengt herab und traegt ein paar Blaetter."""
    R = w.r; sway = [(x + .12 * l * math.sin(i * .9 + x) * i / 8 * .3, y - l * i / 8, z + .1 * l * math.sin(i * 1.3 + z) * i / 8 * .3) for i in range(9)]; w.tube(sway, [r * (1 - .6 * i / 8) for i in range(9)], 'root', 5)
    if laub:
        for i in range(2, 9, 2 if l > 4 else 3):
            p = sway[i]; b = R.uniform(.16, .34); w.at(*p, R.uniform(-.5, .5), R.uniform(0, 6.28), R.uniform(-.9, -.3)); w.slab([(0, -.03), (b * .5, -b * .32), (b * 1.5, 0), (b * .5, b * .32), (0, .03)], .012, 'moss', 0); w.pop()


def geflecht(w, b, h, nx, ny, mat='cane', dick=.05, bogen=0.0):
    """Flechtwerk in der XY-Ebene, Mitte unten bei 0. Jede zweite Reihe geht anders herum um die Stangen. `bogen` woelbt es nach +z."""
    R = w.r; Z = lambda x: bogen * (1 - (2 * x / b) ** 2)
    for i in range(nx + 1): x = -b / 2 + b * i / nx; w.tube([(x + R.uniform(-.02, .02), -.05, Z(x)), (x, h * .5, Z(x)), (x + R.uniform(-.03, .03), h + R.uniform(.02, .16), Z(x))], dick * 1.15, 'timber', 6)
    for j in range(ny):
        y = (j + .5) * h / ny; line = []
        for i in range(nx * 2 + 1): x = -b / 2 + b * i / nx / 2; line.append((x, y + R.uniform(-.012, .012), Z(x) + (0 if i % 2 else (1 if (i // 2 + j) % 2 else -1) * dick * 1.7)))
        w.tube(line, dick * R.uniform(.8, 1.15), mat if (j * 7 + 3) % 5 else 'reed', 5)


def lampe(w, x, y, z, r=.42, seil=.8):
    """Kuerbis mit Rippen, innen brennt Oel. y = Aufhaengung."""
    w.tube([(x, y, z), (x, y - seil, z)], .03, 'cloth2', 5); c = y - seil - r * 1.1
    for prof, mat, k in ([(.02, .95), (.3, .98), (.55, .8), (.62, .62)], 'reed', 1), ([(.6, .64), (.9, .3), (1, -.1), (.86, -.55), (.5, -.86)], 'warm', .965), ([(.52, -.84), (.3, -.98), (.02, -1.02)], 'reed', 1):
        w.lathe([(a * r * k, b * r) for a, b in prof], mat, 20, mod=lambda a, i: 1 + .05 * math.cos(a * 8)).matrix_world = w.m[-1] @ Matrix.Translation((x, c, z))
    for q in range(8): a = q * PI / 4; w.tube([(x + math.cos(a) * r * u, c + r * v, z + math.sin(a) * r * u) for u, v in ((.6, .66), (.95, .3), (1.05, -.1), (.9, -.56), (.5, -.88))], r * .045, 'root', 5)


def spirale(w, x, y, z, R, rund=2.6, mat='lime2', r=.1, sinn=1):
    """Relief in der XY-Ebene: eine Spirale, die nach innen duenner wird."""
    n = int(26 * rund); w.tube([(x + sinn * R * (1 - .93 * i / n) * math.cos(i / n * rund * 2 * PI), y + R * (1 - .93 * i / n) * math.sin(i / n * rund * 2 * PI), z) for i in range(n + 1)], [r * (1 - .55 * i / n) for i in range(n + 1)], mat, 7)


def quader(w, x, y, z, b, h, d, mat='lime', schief=.02, moosig=.3):
    R = w.r; w.box(b * R.uniform(.965, .995), h * R.uniform(.96, .99), d * R.uniform(.965, .995), x, y + h / 2, z, mat if R.random() > .2 else 'lime2', min(.14, h * .12), R.uniform(-schief, schief) * .5, R.uniform(-schief, schief), R.uniform(-schief, schief) * .5)
    if R.random() < moosig: moos(w, x + R.uniform(-.3, .3) * b, y + h, z + R.uniform(-.3, .3) * d, min(b, d) * R.uniform(.24, .46), .2)


def kiel(w, L, B, H, mat='reed', firste='timber2', n=16):
    """Dach wie ein umgedrehtes Boot: laengs geschwungen, an beiden Enden hochgezogen. Traufe bei y = 0, Laenge in z."""
    secs = []
    for i in range(n + 1):
        t = i / n * 2 - 1; z = t * L / 2; k = (1 - abs(t) ** 2.6) ** .6 if abs(t) < 1 else 0; b = max(.06, B / 2 * k); rise = H * (.62 + .38 * k) + .42 * H * abs(t) ** 3; e = .30 * H * abs(t) ** 3
        secs.append([(b * u, e + (rise - e) * (1 - abs(u) ** 1.55), z) for u in (q / 9 for q in range(-9, 10))] + [(b * u, e - .12 + (rise - e) * (1 - abs(u) ** 1.55) * .9, z) for u in (q / 9 for q in range(9, -10, -1))])
    w.loft(secs, mat, 0, 0); R = w.r
    for j in range(5):  # Lagen aus Schilf, jede steht ueber die naechste
        u = .24 + .18 * j
        for s_ in (-1, 1): w.tube([(s_ * p[9][0] + s_ * u * abs(p[18][0]), p[0][1] + (p[9][1] - p[0][1]) * (1 - u ** 1.55) + .05, p[9][2]) for p in secs[1:-1]], .06, 'cane', 5)
    w.tube([(0, s[9][1] + .06, s[9][2]) for s in secs], .13, firste, 8)
    for i in range(1, n, 2): s = secs[i]; w.tube([(s[q][0], s[q][1] + .05, s[q][2]) for q in range(0, 19, 3)], .045, 'timber', 5)


def boden(w, x0, x1, z0, z1, y, laengs=True, mat='timber', b=.42):
    """Gespaltene Staemme, keiner so lang wie der andere."""
    R = w.r; n = max(1, round(((x1 - x0) if laengs else (z1 - z0)) / b)); d = ((x1 - x0) if laengs else (z1 - z0)) / n
    for i in range(n):
        m = mat if R.random() > .25 else 'timber2'; o = [R.uniform(-.16, .16) for _ in range(2)]
        if laengs: x = x0 + (i + .5) * d; w.tube([(x, y - d * .3, z0 + o[0]), (x + R.uniform(-.02, .02), y - d * .3, (z0 + z1) / 2), (x, y - d * .3, z1 + o[1])], d * .5, m, 8)
        else: z = z0 + (i + .5) * d; w.tube([(x0 + o[0], y - d * .3, z), ((x0 + x1) / 2, y - d * .3, z + R.uniform(-.02, .02)), (x1 + o[1], y - d * .3, z)], d * .5, m, 8)


# ================================================================ Streckenteile
def bruecke_jungle():
    """Zwei gedrehte Wurzelboegen tragen die Bahn, dazwischen haengen Matten. Aussen ein Gelaender, das weiterwaechst."""
    w = Work(1101); R = w.r
    for x in (-14.4, -5, 5, 14.4): strang(w, [(x, -3.9, -.2), (x + R.uniform(-.3, .3), -2.3, 6), (x, -1.7, 12), (x + R.uniform(-.3, .3), -2.3, 18), (x, -3.9, 24.2)], 1.0, 5, 1.7, m=34, spitz=1)
    for z in range(1, 24, 2): w.tube([(-16.6, -.62, z + R.uniform(-.1, .1)), (0, -.74, z), (16.6, -.62, z + R.uniform(-.1, .1))], .27, 'timber2', 9); [wurzel(w, (x, -2.2, z), (x + R.uniform(-1.6, 1.6), -.7, z + R.uniform(-.8, .8)), .2, .1) for x in (-14.4, -5, 5, 14.4)]
    boden(w, -16.6, 16.6, 0, 24, -.02, True, 'timber', .62)
    for z in (4, 12, 20): w.tube([(-16.4, .02, z), (0, .06, z), (16.4, .02, z)], .1, 'cloth2', 6)
    for s_ in (-1, 1):
        strang(w, [(s_ * 17.0, -.3, 0), (s_ * 17.2, .1, 8), (s_ * 17.0, -.1, 16), (s_ * 17.1, -.3, 24)], .5, 3, 1.4, m=24, spitz=1)
        for k in range(6):
            z = 2 + k * 4; w.at(s_ * 17.35, .2, z, 0, PI / 2 * s_, 0); geflecht(w, 3.4, 1.25, 7, 7, bogen=-.12); w.pop(); strang(w, [(s_ * 17.2, -.4, z - 2), (s_ * 17.5, 1.1, z - 2), (s_ * 17.2, 2.1 + R.uniform(-.2, .5), z - 1.8)], .2, 2, .7, m=10)
        w.tube([(s_ * 17.4 + .07 * math.sin(z), 1.62 + .1 * math.sin(z * .8), z) for z in range(0, 25, 2)], .13, 'root', 8)
        for z in (6, 18): wurzel(w, (s_ * 17.2, 1.6, z), (s_ * 16.9, 3.6, z), .13, .07); wurzel(w, (s_ * 16.9, 3.6, z), (s_ * 16.0, 3.9, z), .07, .04); lampe(w, s_ * 16.1, 3.9, z, .4, .3)
        for _ in range(26): liane(w, s_ * (17.2 + R.uniform(-.5, .5)), -.5, R.uniform(.3, 23.7), R.uniform(1.2, 6.5), .035, R.random() > .35)
        for _ in range(9): moos(w, s_ * (16.7 + R.uniform(0, .6)), .12, R.uniform(.5, 23.5), R.uniform(.3, .7), .3)
    return w


def pfeiler_jungle():
    """Ein Rest alten Mauerwerks, um den zwei Wuergefeigen gewachsen sind. Oben teilen sie sich und nehmen die Bahn auf."""
    w = Work(1111); R = w.r
    for s_ in (-1, 1):
        cx = s_ * 9.6
        for k in range(9):
            b = 6.2 - k * .42; y = -24.8 + k * 1.75
            for i in range(2):
                for j in range(2): quader(w, cx + (i - .5) * b * .5, y, (j - .5) * b * .46, b * .5, 1.72, b * .46, 'lime', .03, .25 if k > 5 else .1)
        spirale(w, cx, -17.4, 2.3, 1.2, 2.5, r=.16); spirale(w, cx, -17.4, -2.3, 1.2, 2.5, r=.16)
        for q in range(7):
            a = q / 7 * 2 * PI + .3; r0 = 5.2 + R.uniform(-.6, .9); strang(w, [(cx + math.cos(a) * r0, -25, math.sin(a) * r0), (cx + math.cos(a + .3) * 3.3, -19, math.sin(a + .3) * 3.1), (cx + math.cos(a + .7) * 2.3, -11.5, math.sin(a + .7) * 2.1), (cx + math.cos(a + 1.0) * 1.7, -6, math.sin(a + 1.0) * 1.6), (cx + math.cos(a + 1.2) * (3.4 + q % 3), -.9, math.sin(a + 1.2) * 1.5)], .74, 3, .9, m=24, spitz=.55)
        for _ in range(16): a = R.uniform(0, 6.28); liane(w, cx + 2.6 * math.cos(a), -5.5 - R.uniform(0, 3), 2.4 * math.sin(a), R.uniform(2, 9), .05)
        for _ in range(12): a = R.uniform(0, 6.28); y = R.uniform(-22, -8); moos(w, cx + (2.7 - (y + 8) * .06) * math.cos(a), y, (2.6 - (y + 8) * .06) * math.sin(a), R.uniform(.5, 1.1), .5)
    strang(w, [(-13, -1.4, 0), (-4, -2.4, .3), (4, -2.2, -.3), (13, -1.4, 0)], .8, 4, 1.8, m=30, spitz=1); w.tube([(-16, -.55, -1.1), (16, -.55, -1.1)], .3, 'timber2', 9); w.tube([(-16, -.55, 1.1), (16, -.55, 1.1)], .3, 'timber2', 9)
    return w


def paddel(w, L, B, mat='indigo', dick=.16, kante='cane'):
    """Paddelblatt, Spitze nach +x, Mitte bei 0."""
    top = [(-L * .5, B * .16), (-L * .12, B * .2), (L * .02, B * .42), (L * .2, B * .5), (L * .36, B * .42), (L * .5, 0)]; poly = top + [(x, -y) for x, y in reversed(top[:-1])]; w.slab(poly[::-1], dick, mat, dick * .3)
    for s_ in (-1, 1): w.tube([(x, s_ * y, 0) for x, y in top], dick * .55, kante, 7)
    w.tube([(-L * .5, 0, 0), (L * .44, 0, 0)], dick * .62, 'timber', 8)
    for s_ in (-1, 1): spirale(w, L * .2, 0, s_ * dick * .56, B * .3, 2.2, 'glaze3', dick * .26, 1)


def weiser_jungle():
    """Drei lange Paddel, uebereinander gebunden, zeigen den Weg. So markieren die Flussleute, wo man abbiegt."""
    w = Work(1121); R = w.r
    for q in range(5): a = q * 1.257; strang(w, [(2.5 * math.cos(a), -.8, 2.2 * math.sin(a)), (.9 * math.cos(a), .9, .8 * math.sin(a)), (.4 * math.cos(a + .8), 4.4, .4 * math.sin(a + .8)), (.26 * math.cos(a + 1.6), 11.2, .26 * math.sin(a + 1.6))], .36, 2, .8, m=20, spitz=.5)
    for i, (y, L, m) in enumerate(((11.0, 10.4, 'indigo'), (9.0, 13.0, 'glaze'), (7.1, 9.6, 'indigo'))): w.at(.8 - i * .25, y, .42, 0, 0, (.05, 0, -.06)[i]); paddel(w, L, 2.3, m); w.pop(); w.at(.8 - i * .25, y, -.42, 0, 0, (.05, 0, -.06)[i]); paddel(w, L, 2.3, m); w.pop()
    for y in (7.1, 9, 11): [w.tube([(.5 * math.cos(a), y + .1 * k - .1, .62 * math.sin(a)) for a in (q / 10 * 2 * PI for q in range(11))], .07, 'cloth2', 5) for k in range(4)]
    lampe(w, 6.6, 9.9, 0, .5, .4); lampe(w, -4.6, 8.4, 0, .42, .5); [liane(w, R.uniform(-3, 4), 11.6, R.uniform(-.3, .3), R.uniform(1, 3)) for _ in range(6)]; [moos(w, 2 * math.cos(a), .1, 1.8 * math.sin(a), R.uniform(.5, .9), .5) for a in (0, 1.3, 2.6, 4, 5.2)]
    return w


def mast_jungle():
    """Ein Riesenhalm, vom Gewicht seiner Lampen gebogen. Schaut nach +z."""
    w = Work(1131); R = w.r; P = kurve([(0, -.8, -1.2), (0, 7, -1.5), (0, 14, -.9), (0, 19.2, .9), (0, 20.8, 3.2), (0, 20.2, 5.4)], 26)
    w.tube([tuple(p) for p in P], [.42 - .3 * i / 26 for i in range(27)], 'cane', 12)
    for i in range(1, 25): p = P[i]; r = .42 - .3 * i / 26; t = (P[i + 1] - P[i - 1]).normalized(); w.lathe([(r * .9, -.07), (r * 1.14, 0), (r * .9, .07)], 'reed', 14).matrix_world = Matrix.Translation(p) @ V((0, 1, 0)).rotation_difference(t).to_matrix().to_4x4()
    for q in range(5): a = q * 1.257 + .4; strang(w, [(2.1 * math.cos(a), -.9, -1.2 + 2.0 * math.sin(a)), (.8 * math.cos(a), .7, -1.2 + .8 * math.sin(a)), (.42 * math.cos(a + .9), 3.4, -1.3 + .42 * math.sin(a + .9))], .3, 2, .7, m=12, spitz=.5)
    for x, (y, z), r in ((0, (20.2, 5.3), .72), (-.95, (20.6, 3.9), .6), (.95, (20.6, 3.9), .6), (0, (20.4, 2.6), .5)): lampe(w, x, y, z, r, 1.1 if x == 0 else .7)
    w.tube([(-1.1, 20.7, 3.9), (1.1, 20.7, 3.9)], .06, 'timber', 6); [w.tube([(0, 14.5, -.8), (x, 2.2, 1.9)], .03, 'cloth2', 5) for x in (-2.4, 2.4)]
    for i in range(9): y = 8.2 - i * .55; w.at(0, y, -1.35, 0, i * .7, 0); w.slab([(.3, 0), (1.5, .16), (1.5, -.24), (.3, -.16)], .02, ('indigo', 'cloth2', 'cloth')[i % 3], 0); w.pop()
    return w


def rand_jungle(licht, seed):
    """Vier Meter Uferzaun: Pfosten aus Wurzelholz, dazwischen Flechtwerk, nie ganz gerade."""
    w = Work(seed); R = w.r
    for z in (-1.9, 0, 1.9): strang(w, [(.1, -.5, z), (.22 + R.uniform(-.06, .06), .5, z), (.16 + R.uniform(-.1, .1), 1.3 + R.uniform(-.1, .24), z + R.uniform(-.1, .1))], .16, 2, .8, m=9, spitz=.7, n=7)
    for z in (-.95, .95): w.at(.2, .05, z, 0, PI / 2, R.uniform(-.03, .03)); geflecht(w, 1.82, .95 + R.uniform(-.08, .1), 6, 6, dick=.036, bogen=R.uniform(-.08, .08)); w.pop()
    w.tube([(.2 + .05 * math.sin(q * 3), 1.12 + .05 * math.sin(q * 2.2 + seed), q) for q in (-2, -1.3, -.6, 0, .6, 1.3, 2)], .06, 'root', 7); [moos(w, .1 + R.uniform(-.2, .3), .02, R.uniform(-1.8, 1.8), R.uniform(.18, .4), .5) for _ in range(5)]
    for _ in range(6): x, z = R.uniform(-.3, .5), R.uniform(-1.9, 1.9); [w.tube([(x, -.1, z), (x + math.cos(a) * .25, .5, z + math.sin(a) * .25), (x + math.cos(a) * .7, .62, z + math.sin(a) * .7)], [.02, .016, .005], 'moss', 4) for a in (q * 1.05 + z for q in range(6))]
    if licht: wurzel(w, (.2, 1.2, 0), (.1, 2.5, .1), .08, .05); wurzel(w, (.1, 2.5, .1), (-.35, 2.7, .1), .05, .03); lampe(w, -.33, 2.7, .1, .27, .22)
    return w


def tor_jungle():
    """Startanlage: zwei Riesenfeigen mit Plattformen, dazwischen ein Langboot als Riegel, kieloben, voller Lampen."""
    w = Work(1141); R = w.r
    for s_ in (-1, 1):
        X = 34.6 * s_
        for q in range(9): a = q / 9 * 2 * PI + .2; r0 = 6.8 + R.uniform(-.8, 1.4); strang(w, [(X + (r0 * math.cos(a) if r0 * math.cos(a) * s_ > -3.6 else -3.6 * s_), -18, r0 * math.sin(a)), (X + 2.8 * math.cos(a + .25), -6, 3.4 * math.sin(a + .25)), (X + 2.3 * math.cos(a + .6), 6, 2.6 * math.sin(a + .6)), (X + 2.0 * math.cos(a + 1.0), 16, 2.2 * math.sin(a + 1.0)), (X + (3.4 + 3.2 * (q % 3)) * math.cos(a + 1.3), 27 + 2.4 * (q % 4), (3.4 + 2.6 * (q % 2)) * math.sin(a + 1.3))], 1.25, 4, 1.1, m=30, spitz=.42)
        for y, b in ((7.4, 3.9), (13.6, 3.4)):
            ring = [(X + s_ * .4 + b * 1.12 * math.cos(a), y, b * 1.35 * math.sin(a)) for a in (i / 18 * 2 * PI for i in range(19))]; w.tube(ring, .2, 'root', 8); w.tube([(x, yy + 1.15, z) for x, yy, z in ring], .09, 'cane', 7); boden(w, X + s_ * .4 - b * .98, X + s_ * .4 + b * .98, -b * 1.1, b * 1.1, y + .16, False, 'timber', .36)
            for i in range(0, 18, 1): x, yy, z = ring[i]; w.tube([(x, yy, z), (x, yy + 1.2, z)], .06, 'timber', 6); [w.tube([(ring[i][0], y + h, ring[i][2]), (ring[i + 1][0], y + h, ring[i + 1][2])], .035, 'reed', 5) for h in (.3, .55, .8)]
            for a in (.5, 1.9, 3.4, 5.0): lampe(w, X + s_ * .4 + b * 1.1 * math.cos(a), y - .1, b * 1.3 * math.sin(a), .5, .5)
        w.at(X + s_ * .4, 15.6, 0); kiel(w, 11.5, 8.6, 3.0); w.pop()
        for _ in range(26): a = R.uniform(0, 6.28); liane(w, X + 3.1 * math.cos(a), R.uniform(12, 24), 3.6 * math.sin(a), R.uniform(3, 11), .05)
        for _ in range(18): a = R.uniform(0, 6.28); y = R.uniform(-16, 6); moos(w, X + (2.9 - y * .09) * math.cos(a), y, (3.5 - y * .11) * math.sin(a), R.uniform(.6, 1.3), .5)
        for q in range(46): a = q * 2.4; r = 11.5 * math.sqrt((q + .5) / 46); laub(w, X + s_ * 1.2 + r * math.cos(a), 32.0 - r * r * .03 + 1.6 * math.sin(q * 1.9), r * .9 * math.sin(a), R.uniform(1.8, 2.9), 62, .74)
    # das Langboot: Spanten, Planken, Kiel oben. Unterkante 16,8
    secs = []; n = 26
    for i in range(n + 1): t = i / n * 2 - 1; x = t * 33; k = (1 - abs(t) ** 5) ** .7 if abs(t) < 1 else 0; b = .35 + 1.75 * k; y0 = 17.3 + .8 * t * t; h = 2.6 + 1.5 * abs(t) ** 4; secs.append([(x, y0 + h * (1 - abs(u) ** 1.8), b * u) for u in (q / 6 for q in range(-6, 7))] + [(x, y0 + (h - .22) * (1 - abs(u) ** 1.8) - .02, b * .92 * u) for u in (q / 6 for q in range(6, -7, -1))])
    w.loft(secs, 'timber', 0, 0)
    for j in (1, 2, 3, 4, 5): [w.tube([(s[q][0], s[q][1] + .03, s[q][2] * 1.02) for s in secs], .07, 'timber2' if j % 2 else 'cane', 6) for q in (6 - j, 6 + j)]
    w.tube([(s[6][0], s[6][1] + .1, 0) for s in secs], .24, 'indigo', 9)
    for i in range(1, n, 2): s = secs[i]; w.tube([(p[0], p[1] - .14, p[2] * .94) for p in s[:13]], .1, 'timber2', 6)
    for i in range(3, n - 2, 2): lampe(w, secs[i][6][0], secs[i][6][1] - 2.0, 0, .62 if i % 4 == 1 else .5, .35)
    for i in range(2, n - 1): x = secs[i][6][0]; w.at(x, 17.2 + .8 * (x / 33) ** 2, 1.9 if i % 2 else -1.9, 0, 0, 0); w.slab([(-.8, 0), (.8, 0), (.55, -1.5 - .4 * (i % 3)), (0, -1.9 - .4 * (i % 3)), (-.55, -1.5 - .4 * (i % 3))], .03, ('indigo', 'cloth2', 'glaze', 'cloth')[i % 4], 0); w.pop()
    return w


def joch_jungle():
    """Ein Bogen aus fuenf lebenden Straengen ueber der Bahn, unten Pratzen, oben Lampen."""
    w = Work(1151); R = w.r; B = lambda a, dr=0, z=0: ((30.9 + dr) * math.cos(a), (25.6 + dr) * math.sin(a), z); A = [PI * i / 14 for i in range(15)]
    for q in range(3): strang(w, [(B(0)[0] + .4, -10, (q - 1) * 1.6)] + [B(a, .25 * math.sin(a * 5 + q), (q - 1) * 1.1 * (.5 + .5 * abs(math.cos(a)))) for a in A] + [(-B(0)[0] - .4, -10, (q - 1) * 1.6)], .8, 4, 5.4, m=84, spitz=1)
    for s_ in (-1, 1):
        for q in range(6): a = -1.3 + q * .52; wurzel(w, (s_ * 30.9, 4.6, 0), (s_ * (31.6 + 4.6 * math.cos(a)), -10, 5.2 * math.sin(a)), .62, .3, .8, m=11)
        for _ in range(7): moos(w, s_ * R.uniform(30.3, 32.4), R.uniform(-5, 9), R.uniform(-1.4, 1.4), R.uniform(.6, 1.2), .5)
    for i in range(2, 13): x, y, _ = B(A[i], .7); moos(w, x, y, R.uniform(-.8, .8), R.uniform(.7, 1.4), .4)
    for i in range(1, 27): a = PI * (.1 + .8 * i / 27); x, y, _ = B(a, -.7); liane(w, x, y, R.uniform(-1.3, 1.3), R.uniform(.8, 3.2) * (1 + .6 * abs(math.cos(a))), .045)
    for i in range(26): a = PI * (.05 + .9 * R.random()); x, y, _ = B(a, .5); laub(w, x, y, R.uniform(-1, 1), R.uniform(.6, 1.2), 26, .42)
    for a in (.62, .98, 1.32, 1.82, 2.16, 2.52): x, y, _ = B(a, -.8); lampe(w, x, y, 0, .58, .5)
    return w


def kurve_jungle():
    """Kurventafel: sechs Paddel an einem Seil, dicht hintereinander, alle zeigen nach +x."""
    w = Work(1161); R = w.r
    for x in (-7.2, 0, 7.2): strang(w, [(x, -7.6, -.5), (x + R.uniform(-.2, .2), -2, -.4), (x, 2.7, -.35)], .34, 3, 1.1, m=16, spitz=.6)
    for y in (-1.35, 1.35): w.tube([(x, y + .08 * math.sin(x), -.2) for x in (-7.8, -4, 0, 4, 7.8)], .1, 'root', 8)
    for i in range(6): x = -6.4 + i * 2.55; [(w.at(x, s_ * .62, .12, 0, 0, -s_ * .72), paddel(w, 3.1, 1.15, 'glaze' if i % 2 else 'indigo', .12), w.pop()) for s_ in (-1, 1)]
    for x in (-7.2, 0, 7.2): lampe(w, x + .5, 2.6, .3, .36, .3)
    [liane(w, R.uniform(-7.5, 7.5), -1.4, -.2, R.uniform(.8, 2.6)) for _ in range(9)]; return w


def portal_jungle():
    """Tunnelmund: Quader mit Spiralen, von Wurzeln gehalten, die laengst dicker sind als die Fugen."""
    w = Work(1171); R = w.r; W, H = 34.0, 26.0; E = lambda a, k: ((W + k) * math.cos(a), (H + k) * math.sin(a))
    n = 27
    for ring, (k0, k1, d) in enumerate(((.5, 3.3, 3.4), (3.2, 5.6, 2.6))):
        for i in range(n):
            a = PI * (i + .5) / n; x, y = E(a, (k0 + k1) / 2); nx, ny = math.cos(a) / W, math.sin(a) / H; rot = math.atan2(ny, nx); L = PI * (W + H) / 2 / n * (1.06 + ring * .1)
            w.at(x, y, 0, 0, 0, rot); w.box((k1 - k0) * R.uniform(.92, 1.04), L * .97, d * R.uniform(.94, 1.05), 0, 0, 0, 'lime' if R.random() > .25 else 'lime2', .16, R.uniform(-.02, .02), R.uniform(-.03, .03), 0)
            if ring == 0 and i % 3 == 1: [spirale(w, 0, 0, z, 1.02, 2.4, r=.13, sinn=1 if i % 2 else -1) for z in (-1.76, 1.76)]
            w.pop()
    for s_ in (-1, 1):
        for k in range(5): quader(w, s_ * (W + 2.6), -11 + k * 2.2, 0, 6.6 - k * .3, 2.16, 4.6 - k * .2, 'lime', .02, .2)
        for q in range(5): a0 = .15 + q * .2; x0, y0 = E(a0 if s_ > 0 else PI - a0, 6.0); strang(w, [(x0, y0 + 2.4, R.uniform(-1, 1)), (s_ * (W + 5.6 - q * .5), 13 - q * 1.5, 1.9 * (-1) ** q), (s_ * (W + 2.6 + q * .7), 4, 2.4 * (-1) ** q), (s_ * (W + 3 + q * 1.1), -9, 2.8 * (-1) ** q)], .62, 3, 1.1, m=26, spitz=.7)
    for i in range(1, 6): a = PI * i / 6; x, y = E(a, 6.2); wurzel(w, (x - 5, y + .3, .5), (x + 5, y + .4, -.4), .5, .3, .7)
    for i in range(44): a = PI * (.06 + .88 * R.random()); x, y = E(a, .2); liane(w, x, y, R.uniform(-1.9, 1.9), R.uniform(.7, 2.4) + 2.4 * abs(math.cos(a)), .05)
    for _ in range(34): a = PI * R.random(); x, y = E(a, 5.7); moos(w, x, y, R.uniform(-1.6, 1.6), R.uniform(.6, 1.5), .4)
    for a in (.5, .86, PI - .86, PI - .5): x, y = E(a, .3); [lampe(w, x, y, z, .6, .4) for z in (-2.1, 2.1)]
    return w


def rippe_jungle():
    """Ausbau der Tunnel: drei Wurzeln laufen dem Gewoelbe nach, unten stehen sie auf Quadern mit Spiralen. Kalebassen brennen, von oben haengt ein Vorhang. Umriss wie `portal_*`."""
    w = Work(1251); R = w.r; W, H = 34.0, 26.0; E = lambda a, k: ((W + k) * math.cos(a), (H + k) * math.sin(a)); n = 16
    for q in range(3): strang(w, [(E(0, -1.4)[0], -2.5, (q - 1) * .9)] + [(*E(PI * i / n, -1.1 + .3 * math.sin(i * 1.7 + q)), (q - 1) * .8 + .4 * math.sin(i * 2.1 + q)) for i in range(n + 1)] + [(-E(0, -1.4)[0], -2.5, (q - 1) * .9)], .62, 3, 6.2, m=92, spitz=1)
    for s_ in (-1, 1):
        for k in range(4): quader(w, s_ * (W - 1.3 - k * .12), -2.4 + k * 1.9, 0, 3.0 - k * .3, 1.86, 3.2 - k * .3, 'lime', .02, .3)
        w.at(s_ * (W - 2.98), 2.5, 0, 0, -s_ * PI / 2, 0); spirale(w, 0, 0, 0, .8, 2.5, r=.11, sinn=s_); w.pop()
        for q in range(5): a = .1 + q * .14; x0, y0 = E(a if s_ > 0 else PI - a, -1.0); wurzel(w, (x0, y0 + 2, .6 * (-1) ** q), (s_ * (W - 1.2 - .5 * q), -1.5, 2.6 * (-1) ** q), .34, .16, .8, m=10)
        for _ in range(8): moos(w, s_ * (W - 1.4 + R.uniform(-1.2, .6)), R.uniform(4.6, 5.6), R.uniform(-1.3, 1.3), R.uniform(.5, .95), .4)
    for i in range(40): a = PI * (.14 + .72 * R.random()); x, y = E(a, -1.6); liane(w, x, y, R.uniform(-1.4, 1.4), R.uniform(.8, 2.6) + 2.6 * abs(math.cos(a)), .045)
    for i in range(16): a = PI * (.08 + .84 * R.random()); x, y = E(a, -1.3); laub(w, x, y, R.uniform(-1, 1), R.uniform(.5, .95), 20, .36)
    for a in (.42, .74, PI - .74, PI - .42): x, y = E(a, -1.7); lampe(w, x, y, 0, .62, .5)
    return w


# ================================================================ Bauten am Fluss
def pfahlhaus(seed, gross):
    """Wohnhaus auf Pfaehlen ueber dem Wasser: Flechtwand, Kieldach, Veranda, Leiter ins Wasser. y = 0 ist die Wasserlinie."""
    w = Work(seed); R = w.r; b, l = (4.6, 6.4) if gross else (3.5, 4.8); f = 3.0
    for x in (-b, 0, b):
        for z in (-l, -l / 3, l / 3, l): wurzel(w, (x * 1.06 + R.uniform(-.3, .3), -6, z * 1.04), (x, f, z), .3, .2, .4)
    for x in (-b, 0, b): w.tube([(x, f - .1, -l - .7), (x, f - .1, l + .7)], .2, 'timber2', 8)
    boden(w, -b - 1.5, b + 1.5, -l - .8, l + 2.4, f + .3, False, 'timber', .34)
    for s_ in (-1, 1): w.at(s_ * (b - .2), f + .3, -.6, 0, s_ * PI / 2, 0); geflecht(w, l * 1.72, 2.5, 16, 15, bogen=.12); w.pop()
    w.at(0, f + .3, -l * .97 - .4, 0, PI, 0); geflecht(w, b * 1.86, 2.6, 13, 15, bogen=.1); w.pop()
    for s_ in (-1, 1): w.at(s_ * b * .62, f + .3, l * .72); geflecht(w, b * .72, 2.5, 6, 15); w.pop()
    w.box(b * .5, 2.3, .06, 0, f + 1.35, l * .66, 'dark', 0); w.at(b * .2, f + 2.5, l * .76); w.slab([(-b * .26, 0), (b * .1, 0), (0, -1.9), (-b * .3, -2.0)], .03, 'indigo', 0); w.pop()
    for x in (-b * .96, b * .96):
        for z in (-l * .97 - .4, -.4, l * .72): strang(w, [(x, f, z), (x, f + 1.4, z), (x * .98, f + 3.2, z)], .19, 2, .8, m=8, spitz=.9, n=7)
    w.at(0, f + 2.7, -.2); kiel(w, l * 2.75, b * 2.95, 3.3 if gross else 2.7); w.pop()
    for s_ in (-1, 1): lampe(w, s_ * b * .9, f + 3.1, l * 1.05, .36, .4)
    w.tube([(x * (b + 1.4), f + 1.2, z) for x, z in ((-1, l * .8), (-1, l + 2.3), (-.3, l + 2.3))], .07, 'root', 6); w.tube([(x * (b + 1.4), f + 1.2, z) for x, z in ((1, l * .8), (1, l + 2.3), (.3, l + 2.3))], .07, 'root', 6); [w.tube([(x * (b + 1.4), f + .3, z), (x * (b + 1.4), f + 1.25, z)], .06, 'timber', 6) for x in (-1, 1) for z in (l * .8, l * 1.1, l + 2.3)]
    for x in (-.45, .45): w.tube([(x, f + .4, l + 2.5), (x, -2.4, l + 3.6)], .08, 'timber', 6)
    for i in range(9): t = i / 9; w.tube([(-.55, f + .2 - 5 * t, l + 2.54 + t), (.55, f + .2 - 5 * t, l + 2.54 + t)], .05, 'cane', 6)
    for i in range(3 + 2 * gross): x = -b - 1.1; z = -l + 1.2 + i * 1.7; w.lathe([(.05, 0), (.34, .04), (.46, .4), (.36, .74), (.2, .86), (.26, .98)], ('clay', 'glaze', 'clay', 'glaze3')[i % 4], 20).matrix_world = w.m[-1] @ Matrix.Translation((x, f + .4, z))
    w.rope((b + .6, f + 2.4, -l), (b + .6, f + 2.4, l * .7), .3, .025, 'cloth2'); [(w.at(b + .6, f + 2.36 - .26 * math.sin((i + 1) / 7 * PI), -l + (i + 1) * l * 1.7 / 7), w.slab([(-.02, 0), (.02, 0), (.02, -.8 - .2 * (i % 2)), (-.02, -.8 - .2 * (i % 2))], .7, ('cloth', 'indigo', 'cloth2')[i % 3], 0), w.pop()) for i in range(6)]
    [liane(w, R.uniform(-b, b) * 1.3, f + 2.4 + R.uniform(0, .5), s_ * (l * 1.1), R.uniform(.5, 1.6), .025) for s_ in (-1, 1) for _ in range(5)]; return w


def hebenetz():
    """Senknetz: ein Ausleger aus Halmen mit Gegengewichten aus Kalk hebt ein geschirmtes Netz aus dem Fluss. y = 0 ist die Wasserlinie."""
    w = Work(1201); R = w.r
    for s_ in (-1, 1): strang(w, [(s_ * 2.6, -5, -2), (s_ * 2.2, 2, -1.6), (s_ * .7, 7.4, 0)], .3, 3, 1, m=16, spitz=.7); wurzel(w, (s_ * 2.2, 2, -1.6), (s_ * 2.4, -5, 2.6), .22, .16)
    w.tube([(-2.6, 2.2, -1.7), (2.6, 2.2, -1.7)], .16, 'timber2', 7); boden(w, -2.4, 2.4, -5.8, 1.2, 2.5, False, 'timber', .32); w.tube([(-1.2, 7.3, 0), (1.2, 7.3, 0)], .2, 'timber2', 8)
    tip = V((0, 12.4, 12.6)); w.tube([(0, 5.6, -6.2), (0, 7.4, 0), (0, 10.4, 7), tuple(tip)], [.24, .22, .15, .08], 'cane', 9)
    for x in (-.5, .5): w.tube([(x * 2.4, 5.2, -6), (x, 7.6, 0), (x * .3, 11.8, 11.4)], .09, 'cane', 7)
    for i in range(4): w.rope((-.6 + i * .4, 5.5, -6.1), (-.6 + i * .4, 3.6 - .3 * (i % 2), -6.1), 0, .03, 'cloth2'); quader(w, -.6 + i * .4, 2.8 - .3 * (i % 2), -6.1, .5, .8, .7, 'lime', .1, 0)
    ends = [tip + V((a, -6.6, b)) for a, b in ((-5.2, -4.6), (5.2, -4.6), (5.2, 4.6), (-5.2, 4.6))]
    for e in ends: w.tube([tuple(tip), tuple(tip.lerp(e, .5) + V((0, .9, 0))), tuple(e)], [.08, .06, .035], 'cane', 6)
    m = 13; G = [[ends[0].lerp(ends[1], i / m).lerp(ends[3].lerp(ends[2], i / m), j / m) - V((0, 2.6 * math.sin(i / m * PI) * math.sin(j / m * PI), 0)) for j in range(m + 1)] for i in range(m + 1)]
    for i in range(m + 1): w.tube([tuple(G[i][j]) for j in range(m + 1)], .022, 'cloth2', 4); w.tube([tuple(G[j][i]) for j in range(m + 1)], .022, 'cloth2', 4)
    lampe(w, 0, 12.2, 12.4, .4, 1.1); lampe(w, 1.9, 4.6, .8, .3, .2); wurzel(w, (2.3, 2.4, .9), (1.9, 4.7, .8), .08, .05); return w


def boot():
    """Auslegerboot, am Ufer festgemacht. y = 0 ist die Wasserlinie."""
    w = Work(1211); R = w.r; secs = []; n = 18
    for i in range(n + 1): t = i / n * 2 - 1; z = t * 5.6; k = (1 - abs(t) ** 2.8) ** .8 if abs(t) < 1 else 0; b = .05 + .72 * k; top = .55 + 1.25 * abs(t) ** 3.4; low = -.42 + .9 * abs(t) ** 4; secs.append([(b * u, low + (top - low) * abs(u) ** 2.2, z) for u in (q / 7 for q in range(-7, 8))] + [(b * .88 * u, low + .1 + (top - low - .1) * abs(u) ** 2.2, z) for u in (q / 7 for q in range(7, -8, -1))])
    w.loft(secs, 'timber', 0, 0); [w.tube([(s[q][0] * 1.03, s[q][1] + .02, s[q][2]) for s in secs], .055, 'indigo', 6) for q in (0, 14)]
    for z in (-2.2, 2.2): w.tube([(-.8, .62, z), (1.4, .95, z), (3.0, .5, z), (3.2, .06, z)], .06, 'cane', 7)
    w.tube([(3.2, .22, -4.4), (3.2, .0, -3.4), (3.2, -.02, 0), (3.2, .0, 3.4), (3.2, .22, 4.4)], [.06, .17, .19, .17, .06], 'timber2', 9); [w.box(1.1, .06, .34, 0, .3, z, 'timber2', .02) for z in (-3, -.9, 1.1, 3)]
    for z in (-1.9, 2.1): w.lathe([(.05, 0), (.26, .03), (.3, .3), (.05, .34)], 'cane', 16).matrix_world = Matrix.Translation((R.uniform(-.1, .1), .02, z))
    w.at(.2, .52, -.4, 0, 1.45, .06); paddel(w, 3.4, .42, 'glaze', .05); w.pop(); w.tube([(0, 1.5, 4.6), (.1, 2.2, 5.0), (0, 2.4, 5.5)], [.07, .05, .03], 'root', 6); lampe(w, 0, 2.4, 5.4, .24, .12); return w


def stufenbau():
    """Alter Stufenbau aus Kalkquadern: fuenf Absaetze, eine Treppe in der Mitte, grosse Spiralen, oben ein Baum aus Wurzeln, der ihn haelt."""
    w = Work(1221); R = w.r; y = -3.0; b, d = 26.0, 20.0; hs = (4.2, 3.6, 3.2, 2.8, 2.6)
    for k, h in enumerate(hs):
        nx, nz, ny = max(3, round(b / 3.1)), max(3, round(d / 3.1)), 2
        w.box(b - 2.4, h, d - 2.4, 0, y + h / 2, 0, 'lime2', .1)
        for j in range(ny):
            for i in range(nx):
                for s_ in (-1, 1):
                    if R.random() < .05 + .04 * k: continue
                    quader(w, (i + .5) / nx * b - b / 2 + (.5 if j else 0) * .5, y + j * h / ny, s_ * (d / 2 - .7), b / nx, h / ny, 1.5, 'lime', .02, .12 if j else 0)
            for i in range(nz):
                for s_ in (-1, 1):
                    if R.random() < .05 + .04 * k: continue
                    quader(w, s_ * (b / 2 - .7), y + j * h / ny, (i + .5) / nz * d - d / 2, 1.5, h / ny, d / nz, 'lime', .02, .12 if j else 0)
        for x in (-b * .34, b * .34): [spirale(w, x, y + h * .52, s_ * (d / 2 + .06), h * .36, 2.8, 'lime2', .17, 1 if x > 0 else -1) for s_ in (-1, 1)]
        for _ in range(16 - 2 * k): a = R.choice((-1, 1)); moos(w, R.uniform(-.48, .48) * b, y + h, a * (d / 2 - R.uniform(.3, 1.8)), R.uniform(.5, 1.4), .3)
        for _ in range(11): x = R.uniform(-.48, .48) * b; liane(w, x, y + h + .1, d / 2 + .15, R.uniform(.8, h * .9), .045)
        y += h; b -= 4.7; d -= 3.8
    n = 30; y0, z0, y1, z1 = -3.0, 14.6, y - .2, 1.6
    for i in range(n): t = i / n; quader(w, R.uniform(-.05, .05), y0 + (y1 - y0) * t, z0 + (z1 - z0) * t - .6, 5.4, (y1 - y0) / n * 1.9, 1.5, 'lime', .015, .16)
    for s_ in (-1, 1):
        for i in range(9): t = i / 9; quader(w, s_ * 3.4, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t - .3, 1.3, 2.6, 1.9, 'lime2', .02, .3)
        w.lathe([(.1, 0), (1.3, .1), (1.5, 1.0), (1.2, 2.1), (.5, 2.7), (.05, 2.8)], 'lime', 30, mod=lambda a, i: 1 + .05 * math.sin(a * 6)).matrix_world = Matrix.Translation((s_ * 4.2, -1.0, 15.6)); spirale(w, s_ * 4.2, .3, 17.05, .85, 2.4, r=.13)
    for q in range(11): a = q / 11 * 2 * PI; strang(w, [(1.2 * math.cos(a), y + 7, 1.0 * math.sin(a)), (2.4 * math.cos(a + .3), y + 1.2, 2.0 * math.sin(a + .3)), (5.6 * math.cos(a + .4), y - 3.0, 4.6 * math.sin(a + .4)), (9.4 * math.cos(a + .5), y - 8.6, 7.6 * math.sin(a + .5)), (13.0 * math.cos(a + .55), y - 15.5, 10.4 * math.sin(a + .55))], .85, 3, 1.2, m=30, spitz=.4)
    for q in range(7): a = q / 7 * 2 * PI; strang(w, [(.8 * math.cos(a), y + 6, .8 * math.sin(a)), (1.6 * math.cos(a), y + 11, 1.6 * math.sin(a)), (5.2 * math.cos(a + .3), y + 15 + q % 3, 5.2 * math.sin(a + .3)), (9 * math.cos(a + .4), y + 16.5 + q % 2, 9 * math.sin(a + .4))], .6, 3, 1, m=22, spitz=.25)
    for q in range(64): a = q * 2.4; r = 10.2 * math.sqrt((q + .5) / 64); laub(w, r * math.cos(a), y + 17.2 - r * r * .022 + 1.1 * math.sin(q * 1.7), r * math.sin(a), R.uniform(1.5, 2.5), 58, .62)
    return w


def wendelstein():
    """Rest einer steinernen Wendel, die einmal um eine Quelle lief: aufsteigende Quader, je hoeher, desto mehr fehlen."""
    w = Work(1231); R = w.r; n = 62
    for i in range(n):
        t = i / n; a = t * 2 * PI * 1.75; r = 7.4 - 3.0 * t; h = 1.2 + 9.4 * t
        if t > .55 and R.random() < (t - .5) * .9: continue
        w.at(r * math.cos(a), 0, r * math.sin(a), 0, -a, 0); k = max(1, round(h / 1.5)); [quader(w, R.uniform(-.05, .05), -2.4 + (h + 2.4) * j / k, 0, 1.9 - .5 * t, (h + 2.4) / k, 1.34 - .4 * t, 'lime', .03, .5 if j == k - 1 else .05) for j in range(k)]
        if i % 9 == 4: w.at(1.02 - .25 * t, h * .45, 0, 0, PI / 2, 0); spirale(w, 0, 0, 0, .62, 2.2, r=.09); w.pop()
        w.pop()
    for q in range(6): a = q * 1.05; wurzel(w, (5.8 * math.cos(a), 5.5 * (q % 2) + 2.5, 5.8 * math.sin(a)), (9.6 * math.cos(a + .4), -2.4, 9.6 * math.sin(a + .4)), .5, .22, .9, m=11)
    w.lathe([(.1, .1), (3.0, .05), (3.3, .5), (3.7, .55), (3.8, -.6), (.1, -1.6)], 'lime2', 44, mod=lambda a, i: 1 + .02 * math.sin(a * 9)); w.lathe([(.05, .3), (2.9, .3)], 'glaze', 40); [moos(w, 3.5 * math.cos(a), .5, 3.5 * math.sin(a), R.uniform(.5, .9), .4) for a in (.3, 1.4, 2.9, 4.1, 5.4)]
    [liane(w, (6.4 - 1.5 * R.random()) * math.cos(a), R.uniform(5, 8), 5.6 * math.sin(a), R.uniform(1.5, 5)) for a in (R.uniform(2, 9) for _ in range(20))]; return w


def steg():
    """Landesteg am Ufer, 14 m lang in z: Bohlen auf Wurzelpfaehlen, Netze zum Trocknen, Koerbe. y = 0 ist die Wasserlinie."""
    w = Work(1241); R = w.r; boden(w, -1.8, 1.8, -7, 7, 1.5, False, 'timber', .34)
    for x in (-1.7, 1.7):
        w.tube([(x, 1.2, -7.1), (x, 1.25, 0), (x, 1.2, 7.1)], .15, 'timber2', 7)
        for z in (-6.4, -2.2, 2.2, 6.4): wurzel(w, (x * 1.1, -4, z), (x, 2.5 + R.uniform(-.3, .8), z), .2, .13)
    for z0 in (-6.4, -2.2):
        w.rope((1.7, 2.9, z0), (1.7, 2.9, z0 + 4.2), .25, .03, 'cloth2')
        for i in range(12): t = i / 11; y = 2.9 - .25 * math.sin(t * PI); w.tube([(1.7, y, z0 + 4.2 * t), (1.78, y - .6, z0 + 4.2 * t + .05), (1.7, y - 1.1 - .2 * math.sin(i), z0 + 4.2 * t)], .014, 'cloth2', 4)
        for j in range(5): w.tube([(1.74, 2.6 - j * .22 - .25 * math.sin(i / 10 * PI), z0 + 4.2 * i / 10) for i in range(11)], .013, 'cloth2', 4)
    for i in range(7): w.lathe([(.05, 0), (.3, .02), (.4, .34), (.34, .56), (.37, .6), (.3, .56), (.05, .1)], 'cane' if i % 3 else 'clay', 20, mod=lambda a, k: 1 + .02 * math.sin(a * 16)).matrix_world = Matrix.Translation((R.uniform(-1.2, .9), 1.52, -5.6 + i * 1.7))
    for z in (-6.4, 6.4): wurzel(w, (-1.7, 2.6, z), (-1.6, 4.2, z), .1, .06); lampe(w, -1.5, 4.2, z, .36, .25)
    return w


ALLES = {'bruecke_jungle': bruecke_jungle, 'pfeiler_jungle': pfeiler_jungle, 'weiser_jungle': weiser_jungle, 'mast_jungle': mast_jungle, 'rand_jungle_a': lambda: rand_jungle(False, 1135), 'rand_jungle_b': lambda: rand_jungle(True, 1136), 'tor_jungle': tor_jungle,
         'joch_jungle': joch_jungle, 'kurve_jungle': kurve_jungle, 'portal_jungle': portal_jungle, 'rippe_jungle': rippe_jungle, 'pfahlhaus_a': lambda: pfahlhaus(1191, True), 'pfahlhaus_b': lambda: pfahlhaus(1192, False), 'hebenetz': hebenetz, 'boot': boot, 'stufenbau': stufenbau, 'wendelstein': wendelstein, 'steg': steg}
