# Was das Gezeitenvolk auf Aquilaris baut (2P, Sitzung 66, 31.12.2026). Alles eigene Entwuerfe.
# Leitbild aus PLAN.WORLDS.md: eine Stadt, die mit den Gezeiten atmet. Schwimmkoerper sind Schalen mit Rippen, Daecher sind Segelflossen, Waende sind
# Muschelkalk ueber Rippen aus Gruenspan, Licht brennt in Glasperlen im Netz. Der Kuestenlauf ('k') baut hell und gewoelbt, das Riff ('r') aus Pfaehlen,
# Tau und dunklem Riffstein. Was schwimmt, hat die Wasserlinie bei y = 0. Masse wie in kronen.py, Aufruf ueber tatooine.py (`bind`).
import math

import bmesh
from mathutils import Matrix, Vector as V

PI = math.pi
SEGEL = (('koralle', 'segeltuch', 'segeltuch'), ('segel3', 'segeltuch', 'segel3', 'segeltuch', 'segeltuch'), ('segeltuch', 'segeltuch', 'koralle', 'segel3'))


def bind(g):
    globals()['Work'] = g['Work']; globals()['MI'] = g['MI']


# ---------------------------------------------------------------- Handwerk
def setze(o, wo):
    """Rueckt ein fertiges Teil an seinen Platz: Ort oder ganze Matrix, Ergebnis ist das Teil."""
    if isinstance(wo, Matrix): o.matrix_world = wo
    else: o.matrix_world.translation = wo
    return o


def haut(w, P, d=.08, mat='segeltuch', streifen=None):
    """Duenne Haut ueber einem Gitter von Punkten P[u][v], beidseitig, mit Rand. streifen: Stoff je Bahn in u."""
    P = [[V(p) for p in r] for r in P]; U, W = len(P), len(P[0]); bm = bmesh.new(); g = [[], []]
    for i in range(U):
        for s in (0, 1): g[s].append([])
        for j in range(W):
            a = P[min(i + 1, U - 1)][j] - P[max(i - 1, 0)][j]; b = P[i][min(j + 1, W - 1)] - P[i][max(j - 1, 0)]; n = a.cross(b); n = n.normalized() if n.length > 1e-6 else V((0, 1, 0))
            for s in (0, 1): g[s][i].append(bm.verts.new(P[i][j] + n * d * (.5 - s)))
    m = lambda i: MI[streifen[i % len(streifen)] if streifen else mat]
    for s in (0, 1):
        for i in range(U - 1):
            for j in range(W - 1): f = bm.faces.new((g[s][i][j], g[s][i + 1][j], g[s][i + 1][j + 1], g[s][i][j + 1])); f.material_index = m(i)
    for i in range(U - 1):
        for j in (0, W - 1): f = bm.faces.new((g[0][i][j], g[0][i + 1][j], g[1][i + 1][j], g[1][i][j])); f.material_index = m(i)
    for j in range(W - 1):
        for i in (0, U - 1): f = bm.faces.new((g[0][i][j], g[0][i][j + 1], g[1][i][j + 1], g[1][i][j])); f.material_index = m(min(i, U - 2))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); return w.add(bm, None, 0)


def schale(w, R, H, n=24, mat='kalk', rand='perl'):
    """Schwimmkoerper: eine Schalenhaelfte, Rippen laufen vom Boden zum Rand. Rand bei y = 0."""
    mod = lambda a, i: 1 + (.05 * abs(math.sin(a * n / 2)) * min(1, i / 4) if i > 0 else 0); m = n * 6
    w.lathe([(0, -H), (R * .3, -H * .985), (R * .57, -H * .86), (R * .79, -H * .6), (R * .93, -H * .26), (R, 0), (R * 1.03, .22), (R * 1.0, .46), (R * .94, .4), (R * .9, .05)], mat, m, mod=mod)
    for k, y in ((.975, -.16), (.9, -.36), (.8, -.56)): w.lathe([(R * k, -H * abs(y) - .05), (R * k + .1, -H * abs(y) + .03), (R * k + .02, -H * abs(y) + .13)], 'kalk2', m, mod=lambda a, i: 1 + .05 * abs(math.sin(a * n / 2)))
    w.lathe([(R * 1.0, .4), (R * 1.03, .5), (R * .985, .6), (R * .94, .5), (R * .955, .4)], rand, m, mod=lambda a, i: 1 + .05 * abs(math.sin(a * n / 2)))
    for q in range(n * 2): a = q * PI / n + w.r.uniform(-.05, .05); w.tube([(R * 1.02 * math.cos(a), -1.0, R * 1.02 * math.sin(a)), (R * 1.03 * math.cos(a + .02), -1.6, R * 1.03 * math.sin(a + .02)), (R * 1.0 * math.cos(a + .05), -2.0 - w.r.uniform(0, 1), R * 1.0 * math.sin(a + .05))], [.09, .07, .02], 'tang', 5)


def deck(w, r, y, mat='timber', breit=.74, dick=.15):
    z = -r + breit * .5
    while z < r: l = 2 * math.sqrt(max(.01, r * r - z * z)); w.box(l - .08, dick, breit - .05, w.r.uniform(-.03, .03), y + w.r.uniform(-.012, .012), z, mat if w.r.random() < .75 else 'timber2', .03); z += breit


def bogen(r, a0, a1, y, n): return [(r * math.cos(a0 + (a1 - a0) * i / n), y, r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]


def gelaender(w, r, y, a0, a1, n, h=1.1, mat='gruenspan'):
    for x, _, z in bogen(r, a0, a1, y, n): w.tube([(x, y, z), (x * 1.012, y + h * .6, z * 1.012), (x * 1.0, y + h, z * 1.0)], [.07, .055, .05], mat, 6); setze(w.lathe([(0, .12), (.09, .06), (.07, -.04), (0, -.05)], 'perl', 10), w.m[-1] @ V((x, y + h + .06, z)))
    for k in (.45, .92): w.tube(bogen(r * 1.004, a0, a1, y + h * k, n * 3), .032, 'segeltuch', 5)


def perle(w, x, y, z, r=.36, mat='warm', seil=.6):
    """Lampe: Glaskugel in einem Netz, oben eine Kappe."""
    if seil > 0: w.rope((x, y, z), (x, y - seil, z), 0, .028, 'rubber', 2)
    w.at(x, y - seil - r * 1.15, z, 0, w.r.uniform(0, 3), 0, r); w.lathe([(0, -1), (.5, -.87), (.87, -.5), (1, 0), (.87, .5), (.5, .87), (0, 1)], mat, 18)
    for q in range(4): a = q * PI / 4; w.tube([(1.05 * math.sin(t) * math.cos(a), 1.05 * math.cos(t), 1.05 * math.sin(t) * math.sin(a)) for t in (i / 14 * 2 * PI for i in range(15))], .055, 'segeltuch', 4, False)
    for t in (-.45, .15): c = math.sqrt(1.1 - t * t); w.tube(bogen(c, 0, 2 * PI, t, 14), .05, 'segeltuch', 4, False)
    w.lathe([(.16, .9), (.42, .95), (.34, 1.16), (.1, 1.28), (0, 1.3)], 'gruenspan', 12); w.pop()


def rundfenster(w, r=.62, mat='warm'):
    """Rundes Fenster, schaut nach +z."""
    w.at(0, 0, 0, PI / 2); w.lathe([(0, -.08), (r, -.08), (r, .05), (0, .05)], mat, 22); w.lathe([(r * .96, -.1), (r * 1.3, -.1), (r * 1.34, .1), (r * 1.12, .2), (r * .96, .12)], 'gruenspan', 24); w.pop()
    for q in range(3): a = q * PI / 3; w.beam((-r * math.cos(a), -r * math.sin(a), .09), (r * math.cos(a), r * math.sin(a), .09), .05, .05, 'gruenspan', .01)


def an_wand(w, R, a, y): return w.at(R * math.cos(a), y, R * math.sin(a), 0, PI / 2 - a)


def flosse(w, r, y0, h, a0, a1, dreh=.5, sag=.35, bahn=0, rippen=4, spitz=.62, n=16, m=12):
    """Dachflosse: Segeltuch zwischen gebogenen Rippen, dreht sich nach oben zur Spitze."""
    P = [[(lambda a, t: V((r * (1 - t) ** spitz * math.cos(a + dreh * t), y0 + h * t ** 1.12 - sag * math.sin(PI * t), r * (1 - t) ** spitz * math.sin(a + dreh * t))))(a0 + (a1 - a0) * i / n, min(.985, j / m)) for j in range(m + 1)] for i in range(n + 1)]
    haut(w, P, .09, streifen=SEGEL[bahn])
    for i in range(0, n + 1, max(1, n // rippen)): w.tube([p + V((0, .06, 0)) for p in P[i]], [.13 - .08 * j / m for j in range(m + 1)], 'gruenspan', 7)
    w.tube([p[0] for p in P], .1, 'perl', 7); return P


def kahn(w, x, y, z, ry=0, k=1.0, mat='koralle'):
    """Kleines Boot, Bug nach +z."""
    w.at(x, y, z, 0, ry, 0, k); secs = []
    for i in range(17):
        t = -1 + i / 8; b = max(.05, 1.05 * (1 - t * t) ** .62); h = .5 + .5 * t * t; q = -.34 * (1 - t ** 4); secs.append([(x1, y1, t * 3.1) for x1, y1 in ((-b, h), (-b * .84, .08), (-b * .4, q * .8), (0, q), (b * .4, q * .8), (b * .84, .08), (b, h), (b * .86, h - .02), (b * .34, q * .45 + .06), (0, q * .5 + .06), (-b * .34, q * .45 + .06), (-b * .86, h - .02))])
    w.loft(secs, mat, bevel=0); [w.box(1.75 * (1 - (q / 3.4) ** 2) ** .5, .07, .34, 0, .36, q, 'timber', .02) for q in (-1.5, 0, 1.4)]; w.tube([(0, 1.0, -3.1), (0, 1.5, -3.35), (.1, 1.75, -3.1)], [.07, .06, .03], 'gruenspan', 6)
    for s in (-1, 1): w.beam((s * .3, .42, -1.2), (s * .75, .5, 1.6), .07, .07, 'timber', .01); w.tube([(s * max(.05, 1.07 * (1 - t * t) ** .62), .52 + .5 * t * t, t * 3.1) for t in (-1 + i / 10 for i in range(21))], .055, 'perl', 5)
    w.pop()


def kiste(w, x, y, z, s=1.0, ry=0, mat='timber'):
    w.at(x, y, z, 0, ry, 0, s); w.box(1, .8, .8, 0, .4, 0, mat, .02); [w.box(1.06, .1, .86, 0, h, 0, 'timber2', .02) for h in (.1, .7)]; [w.box(.1, .84, .86, q, .41, 0, 'timber2', .02) for q in (-.42, .42)]; w.pop()


def tonne(w, x, y, z, k=1.0, mat='segel3'):
    w.at(x, y, z, 0, 0, 0, k); w.lathe([(0, 0), (.36, 0), (.44, .3), (.46, .55), (.44, .8), (.36, 1.1), (.3, 1.06), (0, 1.04)], mat, 16); [w.lathe([(r, h - .04), (r + .035, h), (r, h + .04)], 'gruenspan', 16) for r, h in ((.41, .18), (.462, .55), (.41, .92))]; w.pop()


def ast(w, p, d, l, r, tief, mat):
    """Koralle: verzweigt sich."""
    p, d = V(p), V(d).normalized(); q = p + d * l; w.tube([p, p.lerp(q, .5) + V((w.r.uniform(-.1, .1), 0, w.r.uniform(-.1, .1))) * l, q], [r, r * .85, r * .72], mat, 7)
    if tief > 0: [ast(w, q, d + V((w.r.uniform(-.8, .8), w.r.uniform(.1, .5), w.r.uniform(-.8, .8))), l * w.r.uniform(.6, .85), r * .7, tief - 1, mat) for _ in range(3 if tief > 1 else 2)]


def netz(w, A, B, C, D, n, m, sag=.6, r=.024):
    """Netz zwischen vier Ecken A B (oben) und D C (unten), am oberen Rand Schwimmer aus Glas."""
    A, B, C, D = map(V, (A, B, C, D)); f = lambda u, v: A.lerp(B, u).lerp(D.lerp(C, u), v) - V((0, sag * 4 * u * (1 - u) * (1 - .4 * v), 0)); [w.tube([f(i / n, j / 9) for j in range(10)], r, 'segeltuch', 4) for i in range(n + 1)]; [w.tube([f(i / 12, j / m) for i in range(13)], r, 'segeltuch', 4) for j in range(m + 1)]
    for i in range(0, n + 1, 2): p = f(i / n, 0); setze(w.lathe([(0, -.2), (.14, -.14), (.2, 0), (.14, .14), (0, .2)], w.r.choice(('glasgruen', 'koralle', 'glasgruen')), 12), w.m[-1] @ p)


def klaue(w, x, y, z, k=1.0):
    """Wellenbrecher: ein Knoten mit vier stumpfen Armen."""
    R = w.r; w.at(x, y, z, R.uniform(0, 6), R.uniform(0, 6), R.uniform(0, 6), k); w.lathe([(0, -.8), (.62, -.55), (.8, 0), (.62, .55), (0, .8)], 'kalk2', 14)
    for d in ((1, 1, 1), (1, -1, -1), (-1, 1, -1), (-1, -1, 1)): d = V(d).normalized(); w.tube([d * .3, d * 1.35, d * 1.75], [.68, .52, .4], 'kalk2', 9)
    w.pop()


# ---------------------------------------------------------------- Stadt auf dem Wasser
def schalenhaus(seed, r):
    """Rundes Haus auf einer Schale: zwei Geschosse Muschelkalk, darueber drei Segelflossen, eine ueber der anderen."""
    w = Work(seed); R = w.r; b = r * .56; w.at(0, 1.25, 0); schale(w, r, r * .36, 22); w.pop(); deck(w, r * .93, 1.62)
    f = lambda a, i: 1 + .022 * math.cos(a * 16); w.lathe([(b * 1.06, 1.6), (b * 1.06, 2.1), (b, 2.3), (b * .98, 4.8), (b * 1.05, 5.2), (b * 1.08, 5.5), (b * .7, 5.6)], 'kalk', 96, mod=f)
    w.at(-r * .06, 5.5, -r * .08); w.lathe([(b * .74, 0), (b * .72, .4), (b * .7, 2.9), (b * .78, 3.2), (b * .8, 3.5), (0, 3.6)], 'kalk', 80, mod=f); gelaender(w, b * 1.02, .05, .2, 2 * PI - .2, 20, .95)
    for q in range(7): a = .4 + q * .82; an_wand(w, b * .71, a, 1.75); rundfenster(w, .46, 'warm' if R.random() < .6 else 'glaze'); w.pop()
    w.pop()
    for q in range(9):
        a = q / 9 * 2 * PI + .35
        if abs(a - PI / 2) < .3: continue
        an_wand(w, b * 1.0, a, 3.75); rundfenster(w, .66, 'warm' if R.random() < .62 else 'glaze'); w.pop()
    an_wand(w, b * 1.03, PI / 2, 1.65); w.box(1.7, 2.7, .3, 0, 1.35, 0, 'segel3', .1); w.box(1.25, 2.25, .12, 0, 1.2, .16, 'warm', .06); w.tube([(-1.05, 0, .1), (-1.02, 2.1, .16), (-.6, 2.95, .2), (0, 3.2, .22), (.6, 2.95, .2), (1.02, 2.1, .16), (1.05, 0, .1)], .15, 'perl', 9); w.pop()
    for n, (y, h, k, a0, br, bahn) in enumerate(((5.5, 4.2, 1.16, .5, 2.5, 0), (7.3, 4.6, 1.0, 2.7, 2.6, 1), (9.0, 5.2, .82, 4.7, 2.7, 0))): flosse(w, b * k, y, h, a0, a0 + br, .55, .5, bahn)
    w.tube([(-r * .06, 9, -r * .08), (0, 14.6, 0), (.1, 17.2, .1)], [.2, .14, .05], 'gruenspan', 9); haut(w, [[(.1 + 2.3 * u, 16.9 - .5 * v - .35 * u + .16 * math.sin(u * 6), .1 + .3 * math.sin(u * 5)) for v in (0, 1)] for u in (i / 9 for i in range(10))], .03, 'koralle'); perle(w, 0, 14.9, .5, .3, 'warm', .1)
    gelaender(w, r * .9, 1.7, PI / 2 + .35, PI / 2 + 2 * PI - .35, 34)
    for q in range(6): a = PI / 2 + .9 + q * .9; x, z = r * .84 * math.cos(a), r * .84 * math.sin(a); w.tube([(x, 1.6, z), (x * 1.02, 4.2, z * 1.02), (x * .94, 4.9, z * .94)], [.11, .09, .05], 'timber2', 7); perle(w, x * .92, 4.9, z * .92, .3, 'warm', .25); w.rope((x * .94, 4.9, z * .94), (b * .8 * math.cos(a), 6.4, b * .8 * math.sin(a)), .5, .025, 'rubber', 6)
    for i in range(5): w.box(2.4 - i * .1, .16, .55, 0, 1.35 - i * .38, r * .97 + i * .5, 'timber', .03)
    for s in (-1, 1): w.tube([(s * 1.4, -1.5, r * 1.12), (s * 1.42, 2.4, r * 1.14)], .17, 'timber2', 9); setze(w.lathe([(.2, 0), (.24, .1), (0, .3)], 'perl', 10), V((s * 1.42, 2.4, r * 1.14)))
    kahn(w, r * .66, .05, r * 1.02, .75, 1.0, 'segel3'); [(kiste(w, r * .72 * math.cos(a), 1.7, r * .72 * math.sin(a), R.uniform(.7, 1.05), R.uniform(0, 3)), tonne(w, r * .78 * math.cos(a + .16), 1.7, r * .78 * math.sin(a + .16), R.uniform(.8, 1.05), R.choice(('segel3', 'koralle', 'kalk2')))) for a in (R.uniform(2.2, 6.6) for _ in range(6))]
    netz(w, (-r * .86, 4.7, -r * .1), (-r * .6, 4.9, r * .62), (-r * .66, 1.75, r * .66), (-r * .9, 1.75, -r * .1), 12, 8, .5); return w


def turmschnecke():
    """Turm aus Kammern, die sich um einen Mast nach oben winden und kleiner werden. Aussen eine Treppe."""
    w = Work(2011); R = w.r; w.at(0, 1.2, 0); schale(w, 8.2, 3.0, 20, 'kalk2'); w.pop(); deck(w, 7.6, 1.56); w.tube([(0, 1.5, 0), (.1, 12, 0), (0, 25.5, 0)], [.62, .42, .1], 'gruenspan', 12)
    for q in range(12):
        a = q * .92; k = .9 ** q; rc = 3.35 * k; d = 2.75 * k; y = 3.4 + 18.4 * (1 - .9 ** q) / (1 - .9 ** 12); x, z = d * math.cos(a), d * math.sin(a); w.at(x, y, z, 0, -a, .16)
        w.lathe([(0, -rc * .82), (rc * .5, -rc * .76), (rc * .86, -rc * .46), (rc, 0), (rc * .9, rc * .42), (rc * .56, rc * .74), (0, rc * .84)], 'kalk' if q % 3 else 'perl', 60, mod=lambda t, i: 1 + .02 * math.cos(t * 15)); w.lathe([(rc * .99, -.12), (rc * 1.07, 0), (rc * .99, .12)], 'gruenspan', 48)
        for t in (-.7, 0, .7): an_wand(w, rc * .97, t, .28 * rc * (1 if t else -.05)); rundfenster(w, .21 * rc, 'warm' if R.random() < .7 else 'glaze'); w.pop()
        w.pop()
    for q in range(56): a = -.9 + q * .2; k = 1 - q / 56 * .74; rr = 6.35 * k + .3; y = 1.8 + q * .33; w.at(rr * math.cos(a), y, rr * math.sin(a), 0, -a); w.box(1.5 * k + .5, .1, .5, 0, 0, 0, 'timber', .02); w.tube([(.7 * k + .2, 0, 0), (.72 * k + .22, .95, 0)], .035, 'gruenspan', 5); w.pop()
    w.tube([((6.35 * (1 - q / 56 * .74) + .3 + .72 * (1 - q / 56 * .74) + .22) * math.cos(-.9 + q * .2), 2.72 + q * .33, (6.35 * (1 - q / 56 * .74) + .3 + .72 * (1 - q / 56 * .74) + .22) * math.sin(-.9 + q * .2)) for q in range(56)], .04, 'segeltuch', 5)
    w.lathe([(0, 24.6), (.8, 24.9), (1.0, 25.6), (.7, 26.3), (0, 27.0)], 'warm', 20); [w.tube([(1.12 * math.cos(a), 24.5, 1.12 * math.sin(a)), (1.25 * math.cos(a), 25.7, 1.25 * math.sin(a)), (.1 * math.cos(a), 28.2, .1 * math.sin(a))], [.08, .07, .04], 'gruenspan', 6) for a in (q * PI / 3 for q in range(6))]
    flosse(w, 5.4, 6.0, 3.4, 2.2, 4.4, .4, .4, 1); gelaender(w, 7.4, 1.62, .5, 2 * PI - .5, 28); kahn(w, 8.9, .05, -2.5, .2, .95, 'koralle'); [tonne(w, 6.2 * math.cos(a), 1.62, 6.2 * math.sin(a), .95, 'koralle' if a > 3 else 'segel3') for a in (2.4, 2.65, 3.6, 5.0)]; return w


def werfthalle():
    """Werft: neun Bogenrippen wie ein umgedrehtes Boot, dazwischen Kalkschalen und Segeltuch, vorn offen. Darin liegt ein Schiff auf Stapel."""
    w = Work(2021); R = w.r; X, H, Z = 11.5, 14.5, 17; w.box(27, 1.3, 38, 0, .75, 0, 'kalk2', .3); w.box(25.6, .2, 36.6, 0, 1.5, 0, 'timber', .05); [w.tube([(x, -.7, -19), (x, -.7, 19)], 1.15, 'gruenspan', 16) for x in (-11, -3.7, 3.7, 11)]
    E = lambda a, k=0: V(((X + k) * math.cos(a) * (1 + .1 * math.sin(a * 2) ** 2), 1.5 + (H + k) * math.sin(a) ** .82, 0))
    for i in range(9): z = -Z + i * Z / 4; w.tube([E(PI * q / 22) + V((0, 0, z)) for q in range(23)], [.5 - .2 * math.sin(PI * q / 22) for q in range(23)], 'gruenspan', 10); w.tube([E(PI * q / 22, .55) + V((0, 0, z)) for q in range(23)], .16, 'perl', 7)
    for i in range(8):
        z0 = -Z + i * Z / 4 + .3
        for q in range(7):
            if R.random() < .13 or (i == 7 and 1 < q < 5): continue
            a0, a1 = PI * q / 7 + .03, PI * (q + 1) / 7 - .03; haut(w, [[E(a0 + (a1 - a0) * u / 5, .12 + .5 * math.sin(PI * v / 6)) + V((0, 0, z0 + v / 6 * (Z / 4 - .6))) for v in range(7)] for u in range(6)], .14, 'kalk' if q in (0, 1, 5, 6) else ('segeltuch' if (i + q) % 3 else 'segel3'))
    w.tube([(0, 1.5 + H + .5, -Z - 1.5), (0, 1.5 + H + .8, 0), (0, 1.5 + H + 2.2, Z + 3.2)], [.4, .42, .2], 'gruenspan', 10); [perle(w, x, 11.5 - abs(x) * .3, z, .5, 'warm', 1.2) for x in (-4.5, 4.5) for z in (-12, -4, 4, 12)]
    w.at(0, 2.2, -1.5)
    for i in range(15):
        t = -1 + i / 7; b = 3.6 * (1 - t ** 2 * .92) ** .6; h = 2.8 + 1.5 * t * t; w.tube([(b * math.sin(u * PI / 2) * (1 if u > 0 else 1), .5 + (h) * abs(math.sin(u * PI / 2)) ** 2.2, t * 10.5) for u in (-1 + q / 7 for q in range(15))], .15, 'timber', 6)
        if i < 12: [haut(w, [[(s * b * math.sin(u) * 1.03, .5 + h * abs(math.sin(u)) ** 2.2, t * 10.5 + v * 1.5) for v in (0, .5, 1)] for u in (k0 + q * .1 for q in range(4))], .07, 'koralle' if n % 2 else 'timber') for s in (-1, 1) for n, k0 in enumerate((.12, .46, .8)) if R.random() < .84 - .05 * i]
    w.tube([(0, .4, -10.8), (0, .3, 0), (0, .5, 10.6), (0, 4.9, 11.6)], [.24, .26, .24, .16], 'timber2', 9); [w.box(6.5, .5, .6, 0, -.35, z, 'timber2', .05) for z in (-8, -4, 0, 4, 8)]; w.pop()
    for s in (-1, 1): w.box(3.0, 2.6, 5.4, s * 9.0, 2.9, -12.6, 'kalk', .12); w.box(.1, 1.5, 3.8, s * 7.46, 3.0, -12.6, 'warm', .02); w.tube([(s * 6.2, 1.6, -15), (s * 6.2, 1.6, 15)], .08, 'gruenspan', 6)
    w.beam((0, 12.4, -14), (0, 12.4, 15), .5, .8, 'iron'); w.rope((0, 12, 6), (0, 6.5, 6), 0, .05, 'rubber', 3); w.tube([(0, 6.5, 6), (.5, 5.9, 6), (.1, 5.3, 6), (-.4, 5.7, 6)], .11, 'iron', 7); w.box(8.5, .35, 13, 0, .2, 24.2, 'timber2', .05, rx=.17); [w.tube([(x, .9, 18.5), (x, -1.5, 31)], .16, 'iron', 7) for x in (-2.4, 2.4)]
    [kiste(w, R.choice((-1, 1)) * R.uniform(6.5, 10), 1.6, R.uniform(-7, 14), R.uniform(.8, 1.3), R.uniform(0, 3)) for _ in range(14)]; [tonne(w, R.choice((-1, 1)) * R.uniform(6.8, 10.4), 1.6, R.uniform(-7, 15), 1.0, R.choice(('segel3', 'koralle', 'kalk2'))) for _ in range(12)]; [w.tube([(s * 13.9, -2.5, z), (s * 13.9, 3.2, z)], .3, 'timber2', 10) for s in (-1, 1) for z in (-16, -5, 6, 17)]; return w


def segelturm():
    """Windturm: auf drei geschwungenen Kalkbeinen sitzt die Nabe, darauf dreht sich `segellauf`."""
    w = Work(2031); R = w.r; w.at(0, 1.1, 0); schale(w, 7.6, 2.9, 18); w.pop(); deck(w, 7.0, 1.45)
    for q in range(3):
        a = q * 2 * PI / 3 + PI / 2; c, s = math.cos(a), math.sin(a); w.tube([(6.4 * c, 1.0, 6.4 * s), (5.6 * c, 3.6, 5.6 * s), (3.4 * c, 7.0, 3.4 * s), (1.5 * c, 10.2, 1.5 * s), (1.1 * c, 12.0, 1.1 * s)], [1.05, .85, .68, .62, .7], 'kalk', 14); w.tube([(6.5 * c, 1.9, 6.5 * s), (5.0 * c, 5.2, 5.0 * s), (2.5 * c, 9.2, 2.5 * s)], .12, 'gruenspan', 7); perle(w, 4.6 * c, 4.6, 4.6 * s, .42, 'warm', .3)
    w.lathe([(1.1, 11.6), (1.9, 11.8), (2.0, 12.5), (1.5, 12.9), (0, 13.0)], 'gruenspan', 30); w.lathe([(2.5, 7.6), (3.1, 7.7), (3.1, 7.9), (2.4, 7.95)], 'timber', 36); gelaender(w, 3.0, 7.9, 0, 2 * PI, 16, 1.0)
    w.at(0, 1.5, -2.6); w.lathe([(2.3, 0), (2.2, 2.2), (1.7, 3.1), (0, 3.5)], 'kalk', 48, mod=lambda a, i: 1 + .025 * math.cos(a * 12)); [(an_wand(w, 2.2, a, 1.5), rundfenster(w, .42), w.pop()) for a in (.4, 1.57, 2.7, 4.2, 5.4)]; w.pop()
    gelaender(w, 6.8, 1.52, PI / 2 + .3, PI / 2 + 2 * PI - .3, 26); [tonne(w, 5.2 * math.cos(a), 1.52, 5.2 * math.sin(a), 1, 'koralle') for a in (.2, .45, 3.0)]; kahn(w, 8.2, .05, 1.0, 0, .9, 'segel3'); w.tube([(0, 12.6, 0), (0, 36.5, 0)], [.42, .2], 'gruenspan', 12); return w


def segellauf():
    """Laeufer des Windturms: fuenf Segelbahnen, um die Achse verdreht. Achse bei x = z = 0."""
    w = Work(2032); f = lambda t: 1.2 + 4.9 * math.sin(PI * min(1, .12 + t * .86)) ** .8
    for q in range(5):
        P = [[(lambda a, t, u: V(((.5 + (f(t) - .5) * u) * math.cos(a + .22 * u), 13.8 + 20.5 * t, (.5 + (f(t) - .5) * u) * math.sin(a + .22 * u))))(q * 2 * PI / 5 + 1.5 * t, t, u / 6) for t in (i / 18 for i in range(19))] for u in range(7)]; haut(w, P, .07, streifen=('segeltuch', 'segeltuch', 'segel3' if q % 2 else 'koralle', 'segeltuch', 'segeltuch', 'segeltuch')); w.tube(P[-1], .11, 'gruenspan', 7); [w.tube([P[u][j] for u in range(7)], [.1, .09, .08, .07, .06, .05, .04], 'gruenspan', 6) for j in (0, 5, 10, 14, 18)]
    for y in (13.6, 34.4): w.lathe([(.4, y - .25), (.95, y - .2), (1.0, y + .2), (.4, y + .3)], 'gruenspan', 24)
    [w.tube(bogen(f(t) + .05, 0, 2 * PI, 13.8 + 20.5 * t, 40), .08, 'perl', 6, False) for t in (.05, .5, .95)]; w.lathe([(0, 35.6), (.5, 35.9), (.6, 36.4), (0, 37.0)], 'alarm', 14); return w


def gezeitenrad():
    """Gezeitenwerk: zwei Kalkjoche im Wasser, dazwischen dreht sich `gezeitenlauf`, seitlich das Haus mit den Spulen."""
    w = Work(2041); R = w.r
    for s in (-1, 1):
        w.at(s * 4.6, 0, 0); w.lathe([(3.0, -5), (2.6, -1.5), (2.4, .4), (2.7, .9), (2.2, 1.3), (1.9, 1.35)], 'kalk2', 40, mod=lambda a, i: 1 + .04 * math.cos(a * 9)); [w.tube([(0, 1.0, z * 1.7), (0, 4.4, z * 1.35), (0, 8.4, z * .4)], [.72, .58, .6], 'kalk', 12) for z in (-1, 1)]; setze(w.lathe([(0, -.7), (1.1, -.7), (1.25, 0), (1.1, .7), (0, .7)], 'gruenspan', 26, bevel=0), w.m[-1] @ Matrix.Translation((0, 8.5, 0)) @ Matrix.Rotation(PI / 2, 4, 'Z')); w.pop()
    w.at(8.9, 0, 0); w.box(6.4, 1.0, 9.0, 0, .9, 0, 'kalk2', .2); w.lathe([(2.9, 1.3), (2.8, 5.2), (2.95, 5.6), (2.2, 6.6), (0, 7.2)], 'kalk', 60, mod=lambda a, i: 1 + .02 * math.cos(a * 14)); [(an_wand(w, 2.82, a, 3.6), rundfenster(w, .6), w.pop()) for a in (.5, 1.57, 2.6, 4.3, 5.4)]
    for i, z in enumerate((-3.4, 3.4)): w.at(0, 1.4, z); w.lathe([(.7, 0), (.72, 2.2), (.5, 2.5), (0, 2.6)], 'gruenspan', 20); [w.lathe([(.74, y), (.98, y + .08), (.98, y + .28), (.74, y + .36)], 'copper' if 'copper' in MI else 'brass', 24) for y in (.3, .85, 1.4)]; w.pop()
    w.pop(); w.tube([(8.9, 7.2, 0), (9.4, 9.6, 0), (12.4, 10.6, 0), (12.8, 4, 0), (12.8, -3, 0)], .28, 'gruenspan', 10); w.tube([(-6.8, 8.5, 0), (7.0, 8.5, 0)], .5, 'steel', 14); [perle(w, x, 7.0, z, .42, 'warm', .4) for x in (-4.6, 4.6) for z in (-1.2, 1.2)]
    return w


def gezeitenlauf():
    """Rad des Gezeitenwerks, Achse in x bei y = 0. Zwoelf Schaufeln wie Flossen."""
    w = Work(2042)
    for x in (-2.0, 2.0): [w.tube([(x, r * math.cos(a), r * math.sin(a)) for a in (i / 48 * 2 * PI for i in range(49))], k, 'gruenspan', 8, False) for r, k in ((7.2, .2), (4.3, .14))]; [w.beam((x, 0, 0), (x, 7.2 * math.cos(a), 7.2 * math.sin(a)), .2, .3, 'gruenspan', .04) for a in (q * PI / 6 for q in range(12))]
    w.tube([(-2.7, 0, 0), (2.7, 0, 0)], .85, 'gruenspan', 18)
    for q in range(12): a = q * PI / 6; haut(w, [[(x, r * math.cos(a + .35 * ((r - 4.6) / 3.4) ** 2), r * math.sin(a + .35 * ((r - 4.6) / 3.4) ** 2)) for r in (4.6, 5.4, 6.2, 7.0, 7.7, 8.2)] for x in (-2.1, -.7, .7, 2.1)], .14, 'koralle' if q % 3 == 0 else 'kalk')
    return w


def fischmarkt():
    """Markt auf drei Floessen: jedes unter einem gespannten Segel, dazwischen Gelenkstege. Koerbe, Waagen, Fische an der Leine."""
    w = Work(2051); R = w.r; F = ((0, 0, 6.6, 1), (-11.2, -3.6, 5.2, 0), (10.4, -4.4, 5.4, 2))
    for x, z, r, b in F:
        w.at(x, .85, z); schale(w, r, 1.7, 16, 'kalk2'); w.pop(); w.at(x, 0, z); deck(w, r * .93, 1.18); gelaender(w, r * .9, 1.25, PI / 2 + .6, PI / 2 + 2 * PI - .6, 18, 1.0); k = r * .66; H = (4.6, 7.4, 4.4, 7.0); C = [V((k * math.cos(PI / 4 + q * PI / 2), H[q], k * math.sin(PI / 4 + q * PI / 2))) for q in range(4)]
        [w.tube([(p.x * .98, 1.2, p.z * .98), (p.x * 1.03, p.y * .6, p.z * 1.03), p], [.15, .12, .08], 'timber2', 8) for p in C]; haut(w, [[C[0].lerp(C[1], u / 12).lerp(C[3].lerp(C[2], u / 12), v / 12) - V((0, .5 * math.sin(PI * u / 12) * math.sin(PI * v / 12), 0)) for v in range(13)] for u in range(13)], .06, streifen=SEGEL[b]); [perle(w, p.x * .9, p.y - .3, p.z * .9, .34, 'warm', .35) for p in C]
        for q in range(4):
            a = PI / 4 + q * PI / 2 + .75; w.at(r * .42 * math.cos(a), 1.26, r * .42 * math.sin(a), 0, -a); w.box(1.0, .1, 2.2, 0, .92, 0, 'timber', .02); [w.box(.09, .9, .09, sx * .42, .45, sz * .95, 'timber2', .01) for sx in (-1, 1) for sz in (-1, 1)]
            for i in range(3): z1 = -.72 + i * .72; setze(w.lathe([(.18, .97), (.3, 1.1), (.33, 1.24), (.28, 1.22), (0, 1.16)], 'segeltuch', 14), w.m[-1] @ Matrix.Translation((0, 0, z1))); [w.tube([(R.uniform(-.14, .14), 1.24 + j * .035, z1 - .22 + R.uniform(-.05, .05)), (R.uniform(-.1, .1), 1.3 + j * .035, z1), (R.uniform(-.14, .14), 1.25 + j * .035, z1 + .22)], [.02, .07, .015], ('steel', 'koralle', 'perl')[i], 6) for j in range(4)]
            w.pop()
        w.pop()
    for (x0, z0, r0, _), (x1, z1, r1, _) in ((F[0], F[1]), (F[0], F[2])):
        A, B = V((x0, 1.3, z0)), V((x1, 1.3, z1)); d = (B - A).normalized(); A += d * r0 * .9; B -= d * r1 * .9; s = d.cross(V((0, 1, 0))); [w.beam(A.lerp(B, i / 7) - s * .85 + V((0, .1 * math.sin(PI * i / 7), 0)), A.lerp(B, i / 7) + s * .85 + V((0, .1 * math.sin(PI * i / 7), 0)), .42, .1, 'timber', .02) for i in range(8)]; [w.tube([A + s * q * .9, A.lerp(B, .5) + s * q * .9 + V((0, .1, 0)), B + s * q * .9], .07, 'gruenspan', 6) for q in (-1, 1)]
    for q in range(2): A, B = V((-6 + q * 1.6, 5.2, -7.5)), V((5 + q, 5.0, -7.2)); w.rope(A, B, .7, .035, 'segeltuch', 12); [w.tube([A.lerp(B, t) - V((0, .7 * 4 * t * (1 - t) + .05, 0)), A.lerp(B, t) - V((0, .7 * 4 * t * (1 - t) + .55, 0)), A.lerp(B, t) - V((0, .7 * 4 * t * (1 - t) + 1.0, 0))], [.02, .13, .03], R.choice(('steel', 'perl', 'koralle')), 7) for t in ((i + .5) / 12 for i in range(12))]
    [w.tube([(x, -2, -7.6), (x, 5.6, -7.6)], .15, 'timber2', 8) for x in (-6.2, 6.2)]; kahn(w, 1.5, .05, 8.6, 1.4, 1.1, 'koralle'); kahn(w, -14.5, .05, 2.6, .5, .95, 'segel3'); [kiste(w, R.uniform(-3, 3), 1.25, R.uniform(-5, 4), R.uniform(.6, .9), R.uniform(0, 3)) for _ in range(6)]; [tonne(w, F[i % 3][0] + R.uniform(-3.4, 3.4), 1.25, F[i % 3][1] + R.uniform(-3.4, 3.4), R.uniform(.7, .95), R.choice(('segel3', 'koralle'))) for i in range(9)]; return w


def netzmast():
    """Drei Masten lehnen aneinander, daran trocknen Netze."""
    w = Work(2061); R = w.r; top = V((0, 12.4, 0)); foot = [V((5.0 * math.cos(a), -2.4, 5.0 * math.sin(a))) for a in (.4, 2.5, 4.6)]
    for p in foot: w.tube([p, p.lerp(top, .5) + V((0, 0, .2)), top + (top - p) * .1], [.26, .2, .1], 'timber2', 10); setze(w.lathe([(.5, -.5), (.62, 0), (.5, .5)], 'tang', 14), p.lerp(top, .16))
    w.tube(bogen(.42, 0, 2 * PI, 12.0, 14), .1, 'segeltuch', 6, False); w.tube(bogen(.44, 0, 2 * PI, 12.3, 14), .1, 'segeltuch', 6, False)
    for i in range(3): A, B = foot[i].lerp(top, .86), foot[(i + 1) % 3].lerp(top, .8); netz(w, A.lerp(foot[i], .05), B, foot[(i + 1) % 3].lerp(top, .3), foot[i].lerp(top, .26), 14, 12, 1.1)
    perle(w, 0, 11.6, 0, .5, 'warm', .8); haut(w, [[(.1 + 1.9 * u, 14.1 - .45 * v + .15 * math.sin(u * 7), .3 * math.sin(u * 5)) for v in (0, 1)] for u in (i / 8 for i in range(9))], .03, 'koralle'); return w


def boje():
    """Glockenboje, neigt sich im Seegang."""
    w = Work(2071); w.lathe([(0, -2.2), (.7, -2.0), (1.9, -.6), (2.1, .2), (1.8, .7), (.9, .95), (0, 1.0)], 'koralle', 36); w.lathe([(2.0, -.25), (2.22, .1), (2.02, .42)], 'rubber', 36); [w.tube([(1.5 * math.cos(a), .8, 1.5 * math.sin(a)), (1.05 * math.cos(a), 3.4, 1.05 * math.sin(a)), (.5 * math.cos(a), 5.6, .5 * math.sin(a))], [.11, .09, .08], 'gruenspan', 7) for a in (q * PI / 2 + .4 for q in range(4))]
    for r, y in ((1.22, 2.6), (.78, 4.4), (.52, 5.6)): w.tube(bogen(r, 0, 2 * PI, y, 24), .07, 'gruenspan', 6, False)
    w.lathe([(.05, 4.0), (.28, 3.9), (.4, 3.4), (.52, 2.9), (.7, 2.7), (.64, 2.66), (.44, 2.9), (0, 3.7)], 'brass', 26); w.tube([(0, 3.7, 0), (.05, 2.6, 0)], [.03, .1], 'iron', 7); w.lathe([(.5, 5.6), (.55, 5.8), (.4, 6.4), (.1, 6.7), (0, 6.7)], 'alarm', 18); w.lathe([(.12, 6.65), (.5, 6.75), (.1, 7.0), (.05, 7.8), (0, 7.8)], 'gruenspan', 14)
    [w.tube([(2.0 * math.cos(a), -.3, 2.0 * math.sin(a)), (2.05 * math.cos(a + .05), -1.2, 2.05 * math.sin(a + .05)), (1.8 * math.cos(a + .1), -2.2 - w.r.uniform(0, 1.4), 1.8 * math.sin(a + .1))], [.09, .07, .02], 'tang', 5) for a in (q * .31 for q in range(20))]; return w


def wellenbrecher(seed, licht):
    """24 m Mole aus Klauen, die sich ineinander haken, obenauf ein Laufsteg. Liegt laengs (z)."""
    w = Work(seed); R = w.r
    for row, (y, n, x, k) in enumerate(((-2.4, 9, 3.0, 1.75), (-.6, 9, 2.0, 1.6), (1.0, 8, .9, 1.45))): [klaue(w, s * (x + R.uniform(-.4, .4)), y + R.uniform(-.25, .25), -12 + 24 * (i + .5 + .25 * row % 1) / n, k * R.uniform(.9, 1.1)) for i in range(n) for s in (-1, 1)]
    for i in range(16): z = -11.6 + i * 1.55; w.box(2.2, .16, 1.42, R.uniform(-.04, .04), 3.15 + R.uniform(-.03, .03), z, 'timber' if i % 4 else 'timber2', .03)
    [w.tube([(x, 3.0, -12), (x, 3.0, 12)], .14, 'gruenspan', 8) for x in (-.8, .8)]; [w.tube([(1.0, 3.1, z), (1.06, 4.3, z)], .06, 'gruenspan', 6) for z in range(-11, 12, 3)]; w.tube([(1.05, 4.25 - .1 * abs(math.sin(z * PI / 3)), z - 11) for z in (i * .5 for i in range(45))], .035, 'segeltuch', 5); [setze(w.lathe([(.4, -.2), (.55, .1), (.35, .3)], 'tang', 10), V((R.uniform(-3.6, 3.6), -.1 + R.uniform(-.3, .2), R.uniform(-11.5, 11.5)))) for _ in range(26)]
    if licht: w.lathe([(1.3, 3.0), (1.1, 3.6), (.8, 6.6), (1.0, 7.0), (1.0, 7.2), (.6, 7.25)], 'koralle', 26); w.lathe([(.62, 7.2), (.7, 7.7), (.6, 8.5), (0, 8.6)], 'alarm', 20); w.lathe([(.95, 8.55), (.6, 9.0), (.1, 9.4), (0, 9.5)], 'gruenspan', 20); gelaender(w, .92, 7.2, 0, 2 * PI, 10, .7)
    return w


def gelenksteg():
    """Kette aus fuenf Pontons mit Gelenken, 32 m laengs (z). Gelaender auf einer Seite, Poller, Lampen."""
    w = Work(2091); R = w.r
    for i in range(5):
        z = -13 + i * 6.5; y = .75 + .1 * math.sin(i * 2.2); w.at(R.uniform(-.25, .25), y, z, .02 * math.sin(i * 1.7), .05 * math.sin(i * 2.6), .02 * math.cos(i * 2.1)); w.box(3.4, .42, 5.7, 0, .1, 0, 'kalk2', .12); [w.box(3.2, .1, .5, 0, .36, -2.5 + q * .56, 'timber', .02) for q in range(10)]; [w.tube([(x, -.45, -2.9), (x, -.45, 2.9)], .55, 'gruenspan', 14) for x in (-1.1, 1.1)]
        for q in range(4): w.tube([(1.55, .3, -2.4 + q * 1.6), (1.62, 1.4, -2.4 + q * 1.6)], .055, 'gruenspan', 6)
        w.rope((1.62, 1.35, -2.4), (1.62, 1.35, 2.4), .12, .035, 'segeltuch', 8); w.rope((1.6, .85, -2.4), (1.6, .85, 2.4), .1, .03, 'segeltuch', 8); [setze(w.lathe([(.2, .3), (.17, .7), (.28, .82), (.24, .95), (0, .98)], 'gruenspan', 12), w.m[-1] @ Matrix.Translation((-1.45, 0, q))) for q in (-2, 2)]
        [w.box(.5, .3, .9, x, -.05, 3.2, 'rubber', .08) for x in (-1, 1)]
        if i % 2 == 0: w.tube([(1.5, .3, 0), (1.62, 3.0, 0), (1.1, 3.7, 0), (.6, 3.6, 0)], [.1, .08, .06, .04], 'timber2', 7); perle(w, .6, 3.6, 0, .33, 'warm', .2)
        w.pop()
    [w.tube([(s * 2.25, -4, z), (s * 2.25, 2.6, z)], .2, 'timber2', 9) for s, z in ((-1, -9.7), (1, -3.2), (-1, 3.2), (1, 9.7))]; kahn(w, -3.6, .05, -5, .06, 1, 'koralle'); kahn(w, -3.4, .05, 6.5, -.05, .9, 'segel3'); tonne(w, .9, 1.1, -12, .9); kiste(w, -.8, 1.1, 12.4, .8, .3); return w


def hafenkran():
    """Kran wie ein gebogener Knochen: zwei Rippen tragen das Seil, hinten eine Schale voll Steine als Gegengewicht."""
    w = Work(2101); R = w.r; w.lathe([(4.6, -5), (4.2, -1), (3.9, 1.2), (4.2, 1.6), (3.3, 1.8), (2.6, 2.2), (2.2, 5.4), (2.6, 5.9), (0, 6.0)], 'kalk2', 60, mod=lambda a, i: 1 + .025 * math.cos(a * 12)); w.lathe([(2.7, 5.9), (3.0, 6.1), (3.0, 6.6), (2.6, 6.8), (0, 6.8)], 'gruenspan', 40); gelaender(w, 3.7, 1.75, .4, 2 * PI - .1, 16)
    w.at(0, 6.8, 0, 0, .35); w.box(3.6, 3.0, 4.2, 0, 1.6, -.6, 'kalk', .2); w.box(2.6, 1.3, .12, 0, 2.0, 1.55, 'warm', .03); w.box(.12, 1.2, 2.4, 1.86, 2.0, -.4, 'glaze', .03); B = lambda t, x, d=0: V((x * (1 - .7 * t), 3.0 + 15.5 * math.sin(t * 1.5) + d, -1.5 + 19.5 * t ** 1.25))
    for x in (-1.3, 1.3): w.tube([B(i / 16, x) for i in range(17)], [.52 - .3 * i / 16 for i in range(17)], 'koralle', 12); w.tube([B(i / 16, x * .6, 1.7 - 1.3 * i / 16) for i in range(17)], .15, 'gruenspan', 8)
    for i in range(1, 16): t = i / 16; w.beam(B(t, -1.3), B(t, 1.3), .14, .14, 'gruenspan', .02); w.beam(B(t, 1.3), B(min(1, t + 1 / 16), .78, 1.5 - 1.2 * t), .1, .1, 'gruenspan', .02); w.beam(B(t, -1.3), B(min(1, t + 1 / 16), -.78, 1.5 - 1.2 * t), .1, .1, 'gruenspan', .02)
    w.at(0, 3.4, -5.2); schale(w, 2.1, 1.7, 12, 'kalk'); [setze(w.lathe([(0, -.4), (.5, -.2), (.5, .2), (0, .4)], 'basalt', 9), w.m[-1] @ V((R.uniform(-1.1, 1.1), R.uniform(0, .5), R.uniform(-1.1, 1.1)))) for _ in range(9)]; w.pop(); [w.tube([(x, 3.0, -2.2), (x * 1.2, 3.8, -5.0)], .22, 'gruenspan', 8) for x in (-1.3, 1.3)]; e = B(1, 0); [w.rope(e + V((x, 0, 0)), (e.x + x, 4.2, e.z), 0, .05, 'rubber', 3) for x in (-.2, .2)]; w.rope(B(1, 0, .4), (0, 5.0, -5.0), .4, .06, 'rubber', 12)
    w.at(e.x, 1.6, e.z); [w.tube([(0, 2.6, 0), (1.3 * math.cos(a), 1.2, 1.3 * math.sin(a)), (1.1 * math.cos(a), 0, 1.1 * math.sin(a)), (0, -.5, 0)], .05, 'segeltuch', 5) for a in (q * .52 for q in range(12))]; [kiste(w, x, y, z, .85, x) for x, y, z in ((-.4, -.3, 0), (.45, -.3, .2), (0, .45, 0))]; w.pop(); perle(w, 0, 1.2, 2.4, .4, 'warm', .1); w.pop(); [w.tube([(3.9 * math.cos(a), -5, 3.9 * math.sin(a)), (4.3 * math.cos(a), 1.6, 4.3 * math.sin(a))], .24, 'timber2', 8) for a in (.6, 1.6, 2.6, 3.7, 4.7, 5.7)]; return w


def rangpfahl():
    """Tribuene auf Pfaehlen: zwoelf gebogene Sitzreihen, darueber drei Segelflossen an schraegen Masten. Blick nach +z."""
    w = Work(2111); R = w.r; r0 = 26
    P = lambda r, a, y: (r * math.sin(a), y, r0 + 7.5 - r * math.cos(a))
    for i in range(12):
        r = r0 + i * 1.12; y = 3.2 + i * .72; w.tube([P(r, -.52 + 1.04 * q / 20, y) for q in range(21)], .16, 'gruenspan', 6); haut(w, [[P(r + v * 1.05, -.52 + 1.04 * q / 24, y + .12) for v in (0, 1)] for q in range(25)], .14, 'timber' if i % 3 else 'timber2'); haut(w, [[P(r + .62 + v * .4, -.5 + 1.0 * q / 24, y + .56) for v in (0, 1)] for q in range(25)], .09, ('koralle', 'segel3', 'segeltuch')[i % 3]); [w.tube([P(r + .8, a, y + .1), P(r + .8, a, y + .54)], .05, 'gruenspan', 5) for a in (-.45 + .15 * q for q in range(7))]
    for q in range(7):
        a = -.5 + q / 6; w.beam(P(r0, a, 3.0), P(r0 + 13, a, 11.4), .3, .5, 'gruenspan', .05); [w.tube([P(r0 + d, a, -6), P(r0 + d, a, 3.0 + d * .645)], [.42, .34], 'kalk2' if n % 2 else 'timber2', 12) for n, d in enumerate((.6, 6.0, 12.4))]; w.beam(P(r0 + .6, a, -.4), P(r0 + 12.4, a, 8.2), .16, .16, 'gruenspan', .03); [setze(w.lathe([(.44, -.5), (.6, .1), (.44, .5)], 'tang', 12), V(P(r0 + d, a, -.2))) for d in (.6, 6.0, 12.4)]
    for q in range(3):
        a = -.34 + q * .34; T = V(P(r0 + 13.6, a, 21.5)); w.tube([P(r0 + 13, a, 10), P(r0 + 13.6, a, 16), T], [.4, .32, .16], 'kalk', 12); L, M = V(P(r0 - .5, a - .19, 13.0)), V(P(r0 - .5, a + .19, 13.0)); E = V(P(r0 + 13.4, a - .17, 15.2)); F = V(P(r0 + 13.4, a + .17, 15.2)); haut(w, [[E.lerp(F, u / 12).lerp(L.lerp(M, u / 12), v / 10) + V((0, 2.4 * math.sin(PI * u / 12) * (1 - v / 14) - 1.0 * math.sin(PI * v / 10), 0)) for v in range(11)] for u in range(13)], .07, streifen=SEGEL[q]); [w.rope(T, p, .3, .045, 'rubber', 8) for p in (L, M, E, F)]; perle(w, *P(r0 + 4, a, 14.6), .5, 'warm', 1.0)
    w.tube([P(r0 - .3, -.52 + 1.04 * q / 20, 4.3) for q in range(21)], .06, 'gruenspan', 6); [w.tube([P(r0 - .3, a, 3.2), P(r0 - .3, a, 4.3)], .05, 'gruenspan', 5) for a in (-.52 + 1.04 * q / 14 for q in range(15))]; return w


def kutter(seed, tuch):
    """Fangschiff mit zwei Ruempfen und einem Sichelsegel."""
    w = Work(seed); R = w.r
    for s in (-1, 1):
        secs = []
        for i in range(19): t = -1 + i / 9; b = max(.06, .95 * (1 - t * t) ** .55); h = 1.25 + 1.3 * max(0, t) ** 2.4 + .4 * max(0, -t) ** 2; secs.append([(s * 3.1 + x, y, t * 7.6 + .8 * max(0, t) ** 3) for x, y in ((-b, h), (-b * .92, .25), (-b * .45, -.85), (0, -1.1 * (1 - t ** 4)), (b * .45, -.85), (b * .92, .25), (b, h), (0, h + .08))])
        w.loft(secs, 'koralle' if tuch == 0 else 'segel3', bevel=0); w.tube([(s * 3.1 + s * max(.06, .98 * (1 - t * t) ** .55), 1.2 + 1.3 * max(0, t) ** 2.4 + .4 * max(0, -t) ** 2, t * 7.6 + .8 * max(0, t) ** 3) for t in (-1 + i / 12 for i in range(25))], .1, 'perl', 6)
    [w.box(6.6, .12, .6, 0, 1.42, -4.6 + q * .66, 'timber', .02) for q in range(14)]; [w.tube([(-3.1, 1.2, z), (0, 1.5, z), (3.1, 1.2, z)], .2, 'timber2', 8) for z in (-4.4, 0, 4.2)]; w.at(0, 1.45, -2.4); w.lathe([(1.7, 0), (1.75, 1.2), (1.3, 2.1), (0, 2.5)], 'kalk', 40, mod=lambda a, i: 1 + .03 * math.cos(a * 10)); [(an_wand(w, 1.72, a, 1.05), rundfenster(w, .36), w.pop()) for a in (.3, 1.57, 2.8, 4.7)]; w.pop()
    w.tube([(0, 1.4, 1.2), (.1, 8, .8), (0, 15.4, -.6)], [.24, .19, .08], 'timber2', 10); G = lambda t: V((0, 3.0 + 11.8 * t, 1.0 - 1.5 * t - .3 * t)); Hh = lambda t: V((2.2 * math.sin(PI * t) * .9, 2.6 + 9.6 * t + 1.4 * t * t, -6.8 * math.sin(PI * (.18 + .8 * t)) ** .8 - .5)); haut(w, [[G(u / 14).lerp(Hh(u / 14), v / 8) + V((1.3 * math.sin(PI * v / 8) * math.sin(PI * min(1, u / 14 + .08)), 0, 0)) for v in range(9)] for u in range(15)], .05, streifen=SEGEL[tuch]); w.tube([Hh(0), G(0)], .1, 'timber2', 7)
    [w.rope(V((0, 15.0, -.5)), p, .2, .035, 'rubber', 6) for p in ((-3.1, 1.6, 4), (3.1, 1.6, 4), (0, 1.6, 7.4), (-3.1, 1.5, -6), (3.1, 1.5, -6))]; netz(w, (-3.3, 3.8, -4.4), (3.3, 3.8, -4.4), (3.2, 1.6, -5.2), (-3.2, 1.6, -5.2), 12, 5, .4); [w.tube([(x, 1.4, -4.4), (x, 3.9, -4.4)], .08, 'timber2', 6) for x in (-3.3, 3.3)]; perle(w, 0, 4.9, -2.4, .34, 'warm', .3); [tonne(w, R.uniform(-2.2, 2.2), 1.48, R.uniform(1.4, 3.8), .8, R.choice(('segeltuch', 'segel3'))) for _ in range(5)]; kiste(w, 1.4, 1.48, .4, .9, .4); return w


def tauchkugel():
    """Gestrandetes Forschungsboot: Glaskugel in einem Ring, vier Trimmtanks, ein Greifarm. Liegt schief."""
    w = Work(2131); R = w.r; w.at(0, 2.3, 0, .14, 0, -.2); w.lathe([(0, -2.6), (1.4, -2.2), (2.3, -1.2), (2.6, 0), (2.3, 1.2), (1.4, 2.2), (0, 2.6)], 'glasgruen', 48); [w.tube([(2.66 * math.sin(t) * math.cos(a), 2.66 * math.cos(t), 2.66 * math.sin(t) * math.sin(a)) for t in (i / 40 * 2 * PI for i in range(41))], .1, 'gruenspan', 7, False) for a in (.3, 1.35, 2.4)]
    w.lathe([(2.5, -.5), (3.1, -.45), (3.2, 0), (3.1, .45), (2.5, .5)], 'koralle', 56); [w.lathe([(3.14, -.12), (3.3, 0), (3.14, .12)], 'perl', 14) for _ in (0,)]
    for q in range(4): a = PI / 4 + q * PI / 2; x, z = 3.3 * math.cos(a), 3.3 * math.sin(a); w.at(x, -1.0, z, PI / 2, 0, 0); w.lathe([(0, -2.3), (.55, -2.0), (.72, -1.2), (.72, 1.2), (.55, 2.0), (0, 2.3)], 'kalk' if q % 2 else 'koralle', 22); [w.lathe([(.73, y - .1), (.82, y), (.73, y + .1)], 'gruenspan', 22) for y in (-1.1, 1.1)]; w.pop(); w.beam((x * .8, -.4, z * .8), (x, -1.0, z), .3, .3, 'gruenspan')
    w.at(0, .2, -3.1, PI / 2); w.lathe([(1.0, -.5), (1.15, 0), (1.0, .5), (.88, .5), (.88, -.5)], 'gruenspan', 30); [w.box(.85, .05, .34, .45 * math.cos(a), 0, .45 * math.sin(a), 'steel', .01, ry=-a, rx=.6) for a in (q * 1.256 for q in range(5))]; w.pop(); J = [(1.4, -1.6, 2.4), (2.4, -1.2, 4.0), (1.7, -2.2, 5.4), (1.2, -2.7, 6.0)]; w.tube(J, [.24, .2, .16, .12], 'steel', 10); [setze(w.lathe([(0, -.32), (.3, -.18), (.3, .18), (0, .32)], 'iron', 14), w.m[-1] @ V(p)) for p in J[:3]]; [w.tube([J[3], (1.2 + s * .35, -2.9, 6.4), (1.2 + s * .1, -3.05, 6.75)], [.09, .07, .03], 'steel', 6) for s in (-1, 1)]
    w.box(1.3, .9, 1.1, 0, -.9, -.2, 'dark', .1); w.box(1.0, .5, .1, 0, -.35, .5, 'cool', .02); w.box(.9, 1.0, .8, 0, -.7, -1.0, 'leather' if 'leather' in MI else 'rubber', .1); w.lathe([(.7, 2.5), (.75, 2.9), (.5, 3.05), (0, 3.1)], 'gruenspan', 22); w.tube([(.3, 3.0, -.3), (.35, 5.2, -.5), (.3, 6.6, -.9)], [.06, .05, .02], 'steel', 6); w.pop(); [w.tube([(-1.5 - i, .4, 2 + i * .8), (-2.6 - i, .15, 3 + i), (-3.8 - i, .1, 2.4 + i)], [.12, .11, .1], 'rubber', 7) for i in range(2)]; [setze(w.lathe([(.5, -.1), (.8, .1), (.4, .35), (0, .4)], 'tang', 11), V((R.uniform(-4, 4), .1, R.uniform(-4, 5)))) for _ in range(14)]; return w


def kuppelrest(seed, bruch):
    """Haus der Stadt, die unterging: aufgebrochene Kuppel auf einem Saeulenring, in einigen Fenstern brennt noch Licht. Korallen, Tang."""
    w = Work(seed); R = w.r; r = 11.0; w.lathe([(r * 1.35, -1.5), (r * 1.33, .4), (r * 1.2, .9), (r * 1.18, 1.5), (0, 1.6)], 'kalk2', 80)
    for q in range(20):
        a = q / 20 * 2 * PI; h = 7.2 if not (bruch and q in (3, 4, 5, 11)) else R.uniform(1.2, 4); w.at(r * math.cos(a), 1.5, r * math.sin(a)); w.lathe([(.85, 0), (.8, .5), (.56, .8), (.5, h * .5), (.54, h - .7), (.8, h - .3), (.85, h)], 'kalk', 26, mod=lambda t, i: 1 + .035 * math.cos(t * 9)); w.pop()
        if h > 7 and q % 2: an_wand(w, r * .8, a, 4.2); w.box(1.9, 4.6, .3, 0, 0, 0, 'kalk2', .1); w.at(0, .4, .2); rundfenster(w, .72, 'warm' if R.random() < .5 else 'glaze'); w.pop(); w.pop()
    w.lathe([(r * .8, 8.6), (r * 1.1, 8.7), (r * 1.13, 9.4), (r * 1.02, 9.8), (r * .8, 9.8)], 'kalk', 90); lost = [(R.uniform(0, 2 * PI), R.uniform(.2, .9), R.uniform(.35, .7)) for _ in range(6 if bruch else 3)]
    for i in range(24):
        for j in range(7):
            a0, t0 = i / 24 * 2 * PI, j / 7
            if any(abs((a0 - la + PI) % (2 * PI) - PI) < lr and abs(t0 - lt) < lr * .5 for la, lt, lr in lost): continue
            D = lambda a, t: V((r * 1.0 * math.cos(t * PI / 2) * math.cos(a), 9.8 + r * .82 * math.sin(t * PI / 2), r * 1.0 * math.cos(t * PI / 2) * math.sin(a))); haut(w, [[D(a0 + (u / 3) * 2 * PI / 24 * .97, t0 + v / 3 / 7 * .97) for v in range(4)] for u in range(4)], .28, 'kalk' if (i + j) % 5 else 'perl')
    for i in range(12): a = i / 12 * 2 * PI; w.tube([(r * 1.03 * math.cos(t * PI / 2) * math.cos(a), 9.9 + r * .85 * math.sin(t * PI / 2), r * 1.03 * math.cos(t * PI / 2) * math.sin(a)) for t in (q / 10 * (1 if i % 3 else .55) for q in range(11))], .2, 'gruenspan', 8)
    [w.box(R.uniform(1, 3), R.uniform(.5, 1.2), R.uniform(1, 2.4), R.uniform(-1, 1) * r * 1.5, .5, R.uniform(-1, 1) * r * 1.5, R.choice(('kalk', 'kalk2')), .15, R.uniform(-.4, .4), R.uniform(0, 3), R.uniform(-.4, .4)) for _ in range(14)]
    for _ in range(18): a, d = R.uniform(0, 6.3), R.uniform(.85, 1.5) * r; ast(w, (d * math.cos(a), .8, d * math.sin(a)), (R.uniform(-.3, .3), 1, R.uniform(-.3, .3)), R.uniform(.7, 1.3), .16, 3, R.choice(('koralle', 'segel3', 'segeltuch')))
    for _ in range(40): a, d = R.uniform(0, 6.3), R.uniform(1.0, 1.6) * r; x, z, h = d * math.cos(a), d * math.sin(a), R.uniform(3, 9); w.tube([(x + .35 * math.sin(q * 1.1 + a), .4 + h * q / 7, z + .3 * math.cos(q * 1.3)) for q in range(8)], [.16, .17, .16, .14, .12, .1, .07, .02], 'tang', 5)
    w.lathe([(0, 2.4), (1.2, 2.8), (1.6, 3.9), (1.2, 5.0), (0, 5.4)], 'warm', 24); return w


def perlturm():
    """Leuchtturm: gedrehter Kalkschaft auf einem Felsfuss, oben eine Glasperle zwischen fuenf Krallen."""
    w = Work(2151); R = w.r; w.lathe([(6.8, -6), (6.2, -1.5), (5.6, 1.0), (5.0, 2.0), (3.6, 2.4), (3.2, 2.5)], 'basalt', 40, mod=lambda a, i: 1 + .09 * math.sin(a * 5 + i * 1.3) + .05 * math.sin(a * 11 - i)); prof = [(3.3 - 1.5 * t ** .8 + .25 * max(0, t - .86) * 7, 2.2 + 23 * t) for t in (i / 26 for i in range(27))]; w.lathe(prof, 'kalk', 90, mod=lambda a, i: 1 + .045 * math.cos(a * 7 + i * .19)); w.lathe([(2.2, 25.2), (3.2, 25.6), (3.25, 26.0), (2.0, 26.1)], 'gruenspan', 40); gelaender(w, 3.05, 26.0, 0, 2 * PI, 16, 1.0)
    w.lathe([(0, 26.6), (1.2, 26.9), (1.9, 27.8), (2.05, 28.7), (1.75, 29.8), (1.0, 30.6), (0, 30.8)], 'warm', 40); [w.tube([(2.2 * math.cos(a), 26.1, 2.2 * math.sin(a)), (2.6 * math.cos(a + .15), 28.0, 2.6 * math.sin(a + .15)), (2.1 * math.cos(a + .3), 30.4, 2.1 * math.sin(a + .3)), (.3 * math.cos(a + .5), 32.2, .3 * math.sin(a + .5))], [.26, .22, .16, .08], 'gruenspan', 9) for a in (q * 2 * PI / 5 for q in range(5))]; w.tube([(0, 32, 0), (0, 35, 0)], [.14, .03], 'gruenspan', 7)
    for q in range(60): a = q * .24; t = q / 60 * .92; rr = 3.3 - 1.5 * t ** .8 + .7; w.at(rr * math.cos(a), 2.6 + 23 * t, rr * math.sin(a), 0, -a); w.box(1.5, .14, .62, 0, 0, 0, 'kalk2', .03); w.tube([(.7, 0, 0), (.72, .9, 0)], .035, 'gruenspan', 5); w.pop()
    for q in range(7): a = q * 1.9 + .6; t = .1 + q * .115; an_wand(w, 3.3 - 1.5 * t ** .8, a, 2.6 + 23 * t); rundfenster(w, .42); w.pop()
    w.at(4.4, 1.8, 2.8); w.lathe([(2.1, 0), (2.0, 2.4), (0, 2.8)], 'kalk', 40, mod=lambda a, i: 1 + .03 * math.cos(a * 10)); flosse(w, 2.5, 2.2, 2.4, 0, 2 * PI, .5, .3, 0); an_wand(w, 2.05, 1.2, 1.4); rundfenster(w, .45); w.pop(); w.pop(); [ast(w, (6.2 * math.cos(a), -.6, 6.2 * math.sin(a)), (.4 * math.cos(a), 1, .4 * math.sin(a)), .8, .14, 2, 'koralle') for a in (.4, 1.8, 3.1, 4.4, 5.6)]; return w


# ---------------------------------------------------------------- Pfahlbauten am Hang. Die Bahn liegt oft 10 bis 25 m ueber dem Ufer: Plattform bei y = 0 auf Hoehe der Bahn, Beine bis -28
def beine(w, P, tief=-28, r=.34, mat='timber2', weit=1.22):
    """Pfaehle mit Kreuzen, unten breiter."""
    P = [V((x, 0, z)) for x, z in P]; f = lambda p, y: V((p.x * (1 + (weit - 1) * y / tief), y, p.z * (1 + (weit - 1) * y / tief)))
    for p in P: w.tube([f(p, -.2), f(p, tief * .5) + V((w.r.uniform(-.12, .12), 0, w.r.uniform(-.12, .12))), f(p, tief)], [r * .85, r, r * 1.15], mat, 10); [w.tube([f(p, y) + V((r * 1.12 * math.cos(t), .1 * k, r * 1.12 * math.sin(t))) for t in (i / 10 * 2 * PI for i in range(11))], .05, 'segeltuch', 5, False) for y in (-1.3, tief * .33) for k in range(4)]
    n = len(P)
    for i in range(n):
        a, b = P[i], P[(i + 1) % n]
        for q in range(4): y0, y1 = -1.2 - q * 6.6, -7.4 - q * 6.6; w.beam(f(a, y0), f(b, y1), .17, .17, 'timber', .02); w.beam(f(b, y0), f(a, y1), .17, .17, 'timber', .02); w.beam(f(a, y1), f(b, y1), .2, .2, 'timber2', .02)


def boden(w, X, Z, y=0, mat='timber'):
    """Plattform mit Dielen und Randbalken, Mitte bei 0."""
    z = -Z / 2
    while z < Z / 2 - .1: b = min(w.r.uniform(.5, .8), Z / 2 - z); w.box(X + w.r.uniform(-.1, .1), .13, b - .05, 0, y - .07 + w.r.uniform(-.012, .012), z + b / 2, mat if w.r.random() < .75 else 'timber2', .025); z += b
    [w.box(X, .34, .3, 0, y - .32, q * (Z / 2 - .2), 'timber2', .04) for q in (-1, 0, 1)]; [w.box(.3, .3, Z, q * (X / 2 - .3), y - .55, 0, 'timber2', .04) for q in (-1, 0, 1)]


def zaun(w, a, b, y, n, h=1.05):
    a, b = V((a[0], y, a[1])), V((b[0], y, b[1])); [w.tube([a.lerp(b, i / n), a.lerp(b, i / n) + V((0, h, 0))], .055, 'gruenspan', 6) for i in range(n + 1)]; [w.rope(a.lerp(b, i / n) + V((0, h * k, 0)), a.lerp(b, (i + 1) / n) + V((0, h * k, 0)), .05, .03, 'segeltuch', 4) for i in range(n) for k in (.5, .95)]


def hanghaus(seed, gross):
    """Wohnhaus am Hang: zwei ineinander geschobene Kalktrommeln, Flossendach, Terrasse zur Bahn, ein Boot in den Davits."""
    w = Work(seed); R = w.r; X, Z = (14.0, 10.5) if gross else (10.5, 9.5); beine(w, [(-X * .43, -Z * .4), (0, -Z * .42), (X * .43, -Z * .4), (X * .43, Z * .4), (0, Z * .42), (-X * .43, Z * .4)]); boden(w, X, Z)
    for n, (x, z, r, h, bahn) in enumerate(((-X * .16, -Z * .12, 3.5, 5.0 if gross else 4.0, 0), (X * .21, -Z * .16, 2.7, 3.7, 1))):
        w.at(x, 0, z); w.lathe([(r * 1.06, 0), (r * 1.05, .4), (r, .6), (r * .98, h - .5), (r * 1.06, h - .15), (r * 1.08, h + .1), (0, h + .2)], 'kalk', 72, mod=lambda a, i: 1 + .022 * math.cos(a * 13)); [w.tube(bogen(r * 1.03, 0, 2 * PI, y, 40), .07, 'gruenspan', 6, False) for y in (.65, h - .55)]
        for a in (.5, 1.1, 2.0, 2.65, 4.1, 5.2): an_wand(w, r * .99, a, h * .55); rundfenster(w, .5, 'warm' if R.random() < .7 else 'glaze'); w.pop()
        flosse(w, r * 1.35, h - .1, 3.0 if gross else 2.4, R.uniform(0, 6), R.uniform(0, 6) + 4.0, .5, .3, bahn); flosse(w, r * 1.15, h + .5, 2.9, 3.5, 6.6, .5, .3, 2); w.pop()
    w.box(1.4, 2.3, .3, -X * .16, 1.15, -Z * .12 + 3.5, 'segel3', .06); w.box(1.0, 1.9, .1, -X * .16, 1.02, -Z * .12 + 3.68, 'warm', .04)
    zaun(w, (-X / 2 + .2, Z / 2 - .25), (X / 2 - .2, Z / 2 - .25), 0, 9); zaun(w, (X / 2 - .2, Z / 2 - .25), (X / 2 - .2, -Z / 2 + .3), 0, 6); zaun(w, (-X / 2 + .2, Z / 2 - .25), (-X / 2 + .2, -Z / 2 + .3), 0, 6)
    A, B, C, D = V((-X * .1, 4.3, Z * .1)), V((X * .46, 3.6, Z * .1)), V((X * .47, 2.9, Z * .52)), V((-X * .12, 3.3, Z * .52)); haut(w, [[A.lerp(B, u / 10).lerp(D.lerp(C, u / 10), v / 8) - V((0, .4 * math.sin(PI * u / 10) * math.sin(PI * v / 8), 0)) for v in range(9)] for u in range(11)], .05, streifen=SEGEL[2 if gross else 0]); [w.tube([(p.x, 0, p.z), p], .08, 'timber2', 7) for p in (C, D)]; [perle(w, p.x, p.y, p.z - .3, .3, 'warm', .3) for p in (C, D)]
    for z in (-1.6, 1.6): w.tube([(-X / 2, .1, z), (-X / 2 - .9, 1.9, z), (-X / 2 - 2.0, 2.2, z)], [.11, .1, .07], 'gruenspan', 7); w.rope((-X / 2 - 1.9, 2.2, z), (-X / 2 - 1.9, .3, z), 0, .03, 'rubber', 2)
    kahn(w, -X / 2 - 1.9, -.3, 0, 0, .8, 'koralle' if gross else 'segel3'); [kiste(w, R.uniform(.5, X * .4), 0, R.uniform(Z * .16, Z * .36), R.uniform(.6, .95), R.uniform(0, 3)) for _ in range(4)]; [tonne(w, R.uniform(-X * .4, X * .42), 0, Z * .4, R.uniform(.7, .9), R.choice(('segel3', 'koralle', 'segeltuch'))) for _ in range(4)]
    w.tube([(X * .21, 3.6, -Z * .16), (X * .23, 7.4, -Z * .18)], [.16, .12], 'gruenspan', 8); w.box(1.6, .12, 1.0, X * .3, .75, Z * .22, 'timber', .02); [w.tube([(X * .3 + q * .6, 0, Z * .22), (X * .3 + q * .6, .7, Z * .22)], .06, 'timber2', 5) for q in (-1, 1)]; return w


def trockenwerk():
    """Tangtrockner: drei schraege Rahmen uebereinander, Tangbahnen und Fische haengen im Wind."""
    w = Work(2411); R = w.r; X, Z = 15.0, 6.0; beine(w, [(-6.4, -2.3), (0, -2.4), (6.4, -2.3), (6.4, 2.3), (0, 2.4), (-6.4, 2.3)]); boden(w, X, Z); zaun(w, (-7.2, 2.8), (7.2, 2.8), 0, 9)
    for x in (-6.4, -2.1, 2.1, 6.4): w.tube([(x, 0, -2.0), (x, 4.6, -.3), (x, 9.4, 1.5)], [.2, .17, .1], 'timber2', 9); w.tube([(x, 0, 2.0), (x, 4.2, .4), (x, 8.0, -1.0)], [.2, .16, .1], 'timber2', 9)
    for y, z in ((3.0, -.8), (5.2, 0), (7.2, .7), (9.0, 1.35), (4.4, .4), (6.4, -.35)):
        w.tube([(-7.2, y, z), (7.2, y, z)], .09, 'timber', 7); n = 30
        for i in range(n):
            x = -6.9 + 13.8 * (i + .5) / n
            if R.random() < .16: continue
            if y in (4.4, 6.4) and i % 3 == 0: w.tube([(x, y - .1, z), (x, y - .5, z), (x, y - 1.0, z)], [.02, .12, .03], R.choice(('steel', 'perl', 'koralle')), 6); continue
            l = R.uniform(1.1, 2.0); haut(w, [[(x + (u - .5) * .3, y - l * v / 5, z + .12 * math.sin(v * 1.3 + i) + .02 * u) for v in range(6)] for u in (0, 1)], .03, R.choice(('tang', 'tang', 'moss', 'koralle')))
    [perle(w, x, 8.7, 1.5, .34, 'warm', .3) for x in (-7.0, 7.0)]; w.at(-4.6, 0, 1.4); w.lathe([(0, 0), (1.0, 0), (1.25, .5), (1.3, 1.0), (1.2, 1.02), (1.1, .5), (0, .3)], 'segeltuch', 20); w.pop(); [kiste(w, R.uniform(-5, 6), 0, R.uniform(-1.5, 1.5), R.uniform(.7, 1.0), R.uniform(0, 3)) for _ in range(5)]; [tonne(w, R.uniform(-6, 6), 0, 2.2, .8, R.choice(('segel3', 'koralle'))) for _ in range(4)]; return w


def regenschale():
    """Zisterne: eine grosse Schale faengt den Regen, Ketten fuehren ihn in den Tank darunter."""
    w = Work(2421); R = w.r
    for q in range(3): a = q * 2 * PI / 3 + .5; c, s = math.cos(a), math.sin(a); w.tube([(6.6 * c, -28, 6.6 * s), (4.9 * c, -14, 4.9 * s), (3.4 * c, 0, 3.4 * s), (2.6 * c, 5.5, 2.6 * s), (3.4 * c, 9.8, 3.4 * s)], [1.1, .82, .62, .55, .62], 'kalk', 14)
    w.lathe([(2.2, -.4), (5.0, -.35), (5.1, -.1), (2.2, 0)], 'timber', 48); gelaender(w, 4.8, 0, 0, 2 * PI, 22, 1.0); w.at(0, 11.6, 0); schale(w, 6.0, 2.5, 20, 'kalk'); w.lathe([(0, -.4), (5.4, -.3)], 'glaze', 48); w.pop(); w.lathe([(1.9, 0), (2.0, .5), (1.95, 3.4), (2.1, 3.8), (1.2, 4.6), (0, 4.8)], 'gruenspan', 44); [w.lathe([(1.98, y), (2.12, y + .12), (1.98, y + .24)], 'perl', 44) for y in (.9, 2.6)]
    for q in range(8): a = q * PI / 4; [setze(w.lathe([(0, -.13), (.17, 0), (0, .13)], 'brass', 9), V((.7 * math.cos(a), 9.0 - i * .34, .7 * math.sin(a)))) for i in range(12)]
    w.tube([(1.9, .8, 0), (2.8, .6, 0), (3.0, -2, 0), (3.2, -28, 0)], .2, 'gruenspan', 8); [perle(w, 4.6 * math.cos(a), 9.8, 4.6 * math.sin(a), .4, 'warm', .6) for a in (1.55, 3.64, 5.73)]; [haut(w, [[(6.0 * math.cos(a) + .3 * v * math.cos(a), 11.7 - 2.0 * v / 5 + 0 * u, 6.0 * math.sin(a) + (u - .5) * .7) for v in range(6)] for u in (0, .5, 1)], .03, m) for a, m in ((0, 'koralle'), (2.1, 'segel3'), (4.2, 'koralle'))]; [tonne(w, 3.6 * math.cos(a), 0, 3.6 * math.sin(a), .85, 'koralle') for a in (.9, 1.15, 3.2)]; return w


def netzlift():
    """Aufzug vom Ufer: Gitterturm, oben ein Rad, an der Kette haengen Koerbe mit dem Fang."""
    w = Work(2431); R = w.r; beine(w, [(-2.6, -2.6), (2.6, -2.6), (2.6, 2.6), (-2.6, 2.6)], r=.3, weit=1.45); boden(w, 8.5, 8.5); [w.tube([(x, 0, z), (x * .62, 7, z * .62), (x * .5, 12.6, z * .5)], [.26, .22, .18], 'timber2', 9) for x in (-2.6, 2.6) for z in (-2.6, 2.6)]
    for q in range(4): y0, y1 = q * 3.1, q * 3.1 + 3.1; f = lambda y: 2.6 * (1 - .5 * y / 12.6); [(w.beam((-f(y0), y0, s * f(y0)), (f(y1), y1, s * f(y1)), .13, .13, 'timber', .02), w.beam((s * f(y0), y0, -f(y0)), (s * f(y1), y1, f(y1)), .13, .13, 'timber', .02)) for s in (-1, 1)]
    w.at(0, 13.4, 0); [w.tube([(x, 2.4 * math.cos(t), 2.4 * math.sin(t)) for t in (i / 30 * 2 * PI for i in range(31))], .14, 'gruenspan', 8, False) for x in (-.35, .35)]; [w.beam((0, 0, 0), (0, 2.4 * math.cos(a), 2.4 * math.sin(a)), .16, .16, 'gruenspan', .02) for a in (q * PI / 4 for q in range(8))]; w.tube([(-1.5, 0, 0), (1.5, 0, 0)], .24, 'steel', 12); w.pop()
    for z in (-2.45, 2.45):
        w.rope((0, 13.4, z), (0, -27, z), 0, .05, 'rubber', 4)
        for y in ((9.5, 3.4, -4, -11, -18) if z > 0 else (6.6, .8, -7.5, -15, -22)): w.at(0, y, z + (.9 if z > 0 else -.9)); w.lathe([(0, 0), (.7, .05), (.95, .6), (1.0, 1.1), (.9, 1.1), (.8, .6), (0, .35)], 'segeltuch', 18); [w.tube([(.9 * math.cos(a), 1.1, .9 * math.sin(a)), (0, 2.1, -(.9 if z > 0 else -.9) * .8)], .03, 'rubber', 4) for a in (0, 2.1, 4.2)]; [w.tube([(R.uniform(-.4, .4), 1.0, R.uniform(-.6, 0)), (R.uniform(-.3, .3), 1.2, 0), (R.uniform(-.4, .4), 1.05, R.uniform(.2, .6))], [.03, .12, .02], R.choice(('steel', 'perl', 'koralle')), 6) for _ in range(5)]; w.pop()
    w.at(2.2, 0, -1.6); w.lathe([(1.5, 0), (1.5, 2.4), (0, 2.7)], 'kalk', 40, mod=lambda a, i: 1 + .03 * math.cos(a * 9)); flosse(w, 1.9, 2.3, 1.9, .5, 5.2, .4, .2, 0); an_wand(w, 1.5, 1.4, 1.4); rundfenster(w, .4); w.pop(); w.pop(); zaun(w, (-4.1, 4.1), (4.1, 4.1), 0, 6); zaun(w, (-4.1, 4.1), (-4.1, -4.1), 0, 6); perle(w, 0, 16.6, 0, .55, 'warm', 0); [kiste(w, R.uniform(-3.6, -1), 0, R.uniform(-3, 3), .8, R.uniform(0, 3)) for _ in range(4)]; return w


def windorgel():
    """Nebelhoerner: sieben Muscheltrichter auf einem gebogenen Balken, der Wind blaest sie an."""
    w = Work(2441); R = w.r; beine(w, [(-4.6, -1.5), (4.6, -1.5), (4.6, 1.5), (-4.6, 1.5)], r=.32); boden(w, 11.5, 5); zaun(w, (-5.5, 2.3), (5.5, 2.3), 0, 7); G = lambda t: V((9.0 * (t - .5), 3.4 + 3.4 * math.sin(PI * t), -.6)); w.tube([G(i / 20) for i in range(21)], .26, 'gruenspan', 10); [w.tube([(x, 0, -.6), (x, 3.5, -.6)], .26, 'timber2', 9) for x in (-4.4, 4.4)]; [w.tube([(x, 0, -.6), G(t)], .14, 'timber', 7) for x, t in ((-2.2, .26), (2.2, .74), (0, .5))]
    for i in range(7): t = .05 + .9 * i / 6; k = .75 + .55 * math.sin(PI * t); p = G(t); w.at(p.x, p.y + .5 * k, p.z, PI / 2 - .18, (t - .5) * .7, 0, k); w.lathe([(.16, -1.5), (.24, -.9), (.36, -.1), (.62, .7), (1.05, 1.3), (1.5, 1.62), (1.56, 1.72), (1.4, 1.66), (.9, 1.22), (.5, .6), (.2, -.4), (0, -.5)], 'kalk' if i % 2 else 'perl', 48, mod=lambda a, j: 1 + (.06 * abs(math.sin(a * 6)) if 2 < j < 8 else 0)); [w.lathe([(r, y), (r + .08, y + .07), (r, y + .14)], 'gruenspan', 26) for r, y in ((.26, -.8), (.42, .1))]; w.pop()
    w.at(0, 0, -1.1); w.lathe([(1.0, 0), (1.2, .8), (1.1, 1.9), (0, 2.2)], 'koralle', 26); w.pop(); [w.tube([(0, 2.0, -1.1), (G(t).x * .6, 2.6, -1.0), G(t)], .09, 'rubber', 6) for t in (.05, .35, .65, .95)]; [perle(w, x, 4.6, .3, .34, 'warm', .5) for x in (-5.2, 5.2)]; [w.tube([(x, 0, .2), (x, 4.7, .3)], .07, 'timber2', 6) for x in (-5.2, 5.2)]; return w


def hochrang():
    """Kleine Tribuene am Hang: vier Reihen zur Bahn, darueber ein Segel."""
    w = Work(2451); R = w.r; X, Z = 16.0, 8.5; beine(w, [(-7, -3.4), (0, -3.6), (7, -3.4), (7, 3.4), (0, 3.6), (-7, 3.4)]); boden(w, X, Z); zaun(w, (-7.8, 4.0), (7.8, 4.0), 0, 10)
    for i in range(4): z, y = 2.2 - i * 1.5, .1 + i * .85; w.box(15, .16, 1.4, 0, y + .45, z - .2, 'timber', .03); w.box(15, .12, .55, 0, y + .95, z - .35, ('koralle', 'segel3', 'segeltuch')[i % 3], .03); [w.box(.18, y + .9, .18, x, (y + .9) / 2 - .05, z - .3, 'timber2', .02) for x in (-7, -3.5, 0, 3.5, 7)]
    M = [V((x, 8.6 + .9 * (x == 0), -3.8)) for x in (-7.4, 0, 7.4)]; Fv = [V((x, 5.6 + .5 * (x == 0), 3.6)) for x in (-7.6, 0, 7.6)]; [w.tube([(p.x, 0, p.z), p], [.18, .1], 'timber2', 9) for p in M]; [w.tube([(p.x, 0, 3.9), p], [.1, .07], 'timber2', 7) for p in Fv]
    for i in (0, 1): haut(w, [[M[i].lerp(M[i + 1], u / 10).lerp(Fv[i].lerp(Fv[i + 1], u / 10), v / 8) - V((0, .7 * math.sin(PI * u / 10) + .5 * math.sin(PI * v / 8), 0)) for v in range(9)] for u in range(11)], .05, streifen=SEGEL[i]); perle(w, 3.8 - 7.6 * i, 5.4, 1.5, .4, 'warm', .4)
    [haut(w, [[(x + (u - .5) * 1.1, 4.4 - 3.2 * v / 6, 4.25 + .08 * math.sin(v + x)) for v in range(7)] for u in (0, .5, 1)], .03, m) for x, m in ((-7.7, 'koralle'), (7.7, 'segel3'))]; return w


# ---------------------------------------------------------------- Strassenraum. k = Kuestenlauf (hell, gewoelbt), r = Hufeisenriff (Pfaehle, Tau, Riffstein)
def bruecke(kind):
    w = Work(2201 if kind == 'k' else 2202); R = w.r
    if kind == 'k':
        for i in range(8): z = 1.5 + i * 3; w.tube([(x, -.95 - 1.9 * math.cos(x / 17 * PI / 2) ** .8, z) for x in (-16.6 + q * 33.2 / 22 for q in range(23))], .42, 'kalk2', 10); [w.tube([(x, -.6, z), (x, -.95 - 1.9 * math.cos(x / 17 * PI / 2) ** .8, z)], .2, 'gruenspan', 8) for x in (-12, -8, -4, 0, 4, 8, 12)]
        for x in (-15.5, -8, 0, 8, 15.5): w.box(.7, .7, 24, x, -.62, 12, 'gruenspan', .08)
        for i in range(8):
            for q in range(5): x = -13.3 + q * 6.65; w.box(6.55, .3, 2.9, x, -.17 + R.uniform(-.012, .012), 1.5 + i * 3, 'kalk' if R.random() < .7 else 'kalk2', .06); (R.random() < .16) and w.lathe([(0, .0), (.62, .0), (.66, -.06), (.8, -.06), (.84, .03), (.62, .05), (0, .05)], 'gruenspan', 24)
        for s in (-1, 1):
            w.box(.9, .55, 24, s * 17.0, .05, 12, 'kalk2', .12); w.tube([(s * 17.35, 1.55 + .1 * math.cos(z * PI / 3), z) for z in (q * .5 for q in range(49))], .12, 'gruenspan', 8)
            for i in range(8): z = 1.5 + i * 3; haut(w, [[(s * (17.05 + .3 * v / 4 + .12 * math.sin(v)), .3 + 1.3 * v / 4 * (1 - .16 * abs(u - 3) / 3), z + (u - 3) * (.16 + .26 * v / 4)) for v in range(5)] for u in range(7)], .07, streifen=('koralle', 'segeltuch') if i % 2 else ('segel3', 'segeltuch')); (i % 4 == 1) and (w.tube([(s * 17.3, .2, z + 1.5), (s * 17.5, 3.4, z + 1.5), (s * 16.8, 4.4, z + 1.5), (s * 16.1, 4.3, z + 1.5)], [.12, .1, .07, .05], 'gruenspan', 7), perle(w, s * 16.1, 4.3, z + 1.5, .42, 'warm', .15))
            [w.tube([(s * 17.7, -1.6, z), (s * 17.72, .3, z)], .22, 'timber2', 8) for z in (.8, 5, 9, 13, 17, 21)]
    else:
        for x in (-14, -7, 0, 7, 14): w.tube([(x, -1.35, 0), (x + .1, -1.4, 12), (x, -1.35, 24)], .55, 'timber2', 14)
        [w.tube([(-17.2, -.62, z), (0, -.64, z), (17.2, -.62, z)], .3, 'timber', 9) for z in (.6 + i * 1.2 for i in range(20))]; z = 0
        while z < 23.9:
            b = min(R.uniform(1.0, 1.7), 24 - z); x = -16.8
            while x < 16.7: l = min(R.uniform(2.2, 4.6), 16.8 - x); w.box(l - .07, .26, b - .07, x + l / 2, -.14 + R.uniform(-.02, .02), z + b / 2, R.choice(('basalt', 'kalk2', 'timber', 'timber2', 'timber')), .05); x += l
            z += b
        for s in (-1, 1):
            for i in range(6): z = 2 + i * 4; w.tube([(s * 17.2, -2.0, z), (s * 17.3, 0, z), (s * 17.5, 2.0, z)], [.3, .26, .2], 'timber2', 9); [w.tube([(s * 17.36 + .3 * math.cos(t), y, z + .3 * math.sin(t)) for t in (q / 10 * 2 * PI for q in range(11))], .05, 'segeltuch', 5, False) for y in (.9, 1.0, 1.1, 1.7, 1.8)]; setze(w.lathe([(0, -.42), (.3, -.3), (.42, 0), (.3, .3), (0, .42)], 'glasgruen' if i % 2 else 'koralle', 16), V((s * 17.5, 2.35, z)))
            for y in (.55, 1.05, 1.75): w.tube([(s * 17.45, y - .22 * abs(math.sin((z - 2) * PI / 4)), z) for z in (q * .5 for q in range(49))], .07, 'segeltuch', 6)
            [perle(w, s * 17.1, 3.4, z, .4, 'warm', .1) or w.tube([(s * 17.5, 2.0, z), (s * 17.6, 3.3, z), (s * 17.1, 3.5, z)], [.1, .08, .05], 'timber2', 6) for z in (6, 18)]
    return w


def pfeiler(kind):
    w = Work(2211 if kind == 'k' else 2212); R = w.r
    if kind == 'k':
        w.lathe([(7.0, -26), (5.4, -23.5), (3.6, -19), (2.8, -13.5), (3.0, -9), (4.4, -5.4), (6.6, -3.4), (7.2, -2.9), (0, -2.8)], 'kalk', 80, mod=lambda a, i: 1 + .05 * math.cos(a * 11)); [w.tube([(s * 2.6, -8.5, 0), (s * 7.5, -4.9, 0), (s * 14.5, -2.9, 0)], [1.3, 1.05, .7], 'kalk', 14) for s in (-1, 1)]; w.box(32, .8, 2.6, 0, -2.5, 0, 'kalk2', .2); [w.lathe([(3.0 + abs(y + 13) * .16, y - .3), (3.35 + abs(y + 13) * .16, y), (3.0 + abs(y + 13) * .16, y + .3)], 'gruenspan', 60) for y in (-9.6, -16)]; [perle(w, 5.6 * math.cos(a), -5.4, 5.6 * math.sin(a), .55, 'warm', .5) for a in (.8, 2.3, 3.9, 5.5)]
        for _ in range(60): a, y = R.uniform(0, 6.3), R.uniform(-25, -17); rr = 2.9 + max(0, -y - 14) * .33; setze(w.lathe([(.28, 0), (.2, .16), (0, .24)], R.choice(('kalk2', 'perl', 'tang')), 9), Matrix.Translation((rr * math.cos(a), y, rr * math.sin(a))) @ V((math.cos(a), 0, math.sin(a))).to_track_quat('Y', 'Z').to_matrix().to_4x4())
    else:
        for q in range(8): x = -13.3 + q * 3.8; s = 1 if q % 2 else -1; w.tube([(x * 1.18, -26, s * 3.6), (x * 1.05, -12, s * 2.0), (x, -1.4, s * 1.0)], [.72, .6, .5], 'timber2', 12); [w.tube([(x * k + .7 * math.cos(t), y, s * zz + .7 * math.sin(t)) for t in (i / 12 * 2 * PI for i in range(13))], .08, 'segeltuch', 5, False) for k, y, zz in ((1.0, -2.6, 1.1), (1.0, -2.8, 1.12), (1.06, -12.5, 2.05), (1.06, -12.8, 2.1))]
        for a, b in ((-2.6, -13), (-13, -24)): [w.beam((x0, a, z), (x0 + 7.6, b, z * (1.4 if b < -20 else 1.15)), .34, .34, 'timber', .04) for x0 in (-13.5, -6, 1.5, 6.0) for z in (-1.6, 1.6)]
        [w.tube([(-16.5, y, z), (16.5, y, z)], .42, 'timber', 10) for y, z in ((-1.5, -1.2), (-1.5, 1.2), (-13, -2.4), (-13, 2.4))]; [setze(w.lathe([(1.5, -26.5), (1.3, -24), (.8, -22.6), (0, -22.4)], 'basalt', 14), V((-15.6 + q * 4.5, 0, 0))) for q in range(8)]; [perle(w, x, -2.4, 0, .5, 'warm', .8) for x in (-9, 9)]
    return w


def zeichen(w, L, B, mat, d=.18):
    """Tafel in Form eines Segelrochens, schwimmt nach +x."""
    top = [(-L * .5, 0), (-L * .2, .07 * B), (-L * .1, B * .22), (-L * .02, B * .5), (L * .1, B * .42), (L * .22, B * .2), (L * .4, B * .13), (L * .5, 0)]; w.slab((top + [(x, -y) for x, y in reversed(top[1:-1])])[::-1], d, mat, d * .3); [w.tube([(x, s * y, 0) for x, y in top], d * .45, 'perl', 7) for s in (-1, 1)]; w.tube([(-L * .5, 0, 0), (-L * .66, .1 * B, 0), (-L * .8, 0, 0)], [d * .5, d * .35, d * .1], 'gruenspan', 6); [setze(w.lathe([(0, -.1), (.16, -.06), (.16, .06), (0, .1)], 'warm', 12), w.m[-1] @ V((L * .3, y, d * .5))) for y in (-B * .06, B * .06)]


def weiser(kind):
    w = Work(2221 if kind == 'k' else 2222); R = w.r
    if kind == 'k': w.lathe([(1.5, -1), (1.1, .2), (.7, 1.0), (.55, 4), (.5, 9), (.42, 12.6), (.62, 13.0), (0, 13.3)], 'kalk', 40, mod=lambda a, i: 1 + .04 * math.cos(a * 8)); T = ((11.0, 10.5, 'segel3'), (8.4, 13, 'koralle'), (6.0, 9.5, 'segel3')); perle(w, 0, 14.6, 0, .75, 'warm', 0)
    else: [w.tube([(x, -1, z), (x * .4, 7, z * .4), (0, 13.4, 0)], [.36, .28, .2], 'timber2', 10) for x, z in ((-1.5, -1.2), (1.5, -1.0), (0, 1.7))]; T = ((10.8, 11, 'koralle'), (8.2, 13, 'segel3'), (5.9, 9.5, 'koralle')); perle(w, 0, 14.4, 0, .7, 'glasgruen', 0); [w.tube(bogen(.5, 0, 2 * PI, 12.4 + q * .12, 12), .07, 'segeltuch', 5, False) for q in range(5)]
    for i, (y, L, m) in enumerate(T): [(w.at(1.4 - i * .3, y, z, 0, 0, (.08, 0, -.06)[i]), zeichen(w, L, 3.4, m), w.pop()) for z in (-.62, .62)]
    [perle(w, x, y, 0, .42, 'warm', .4) for x, y in ((5.6, 10.2), (-3.6, 7.6))]; return w


def mast(kind):
    w = Work(2231 if kind == 'k' else 2232)
    if kind == 'k':
        C = [(0, -.9, -1), (0, 6, -1.3), (0, 13, -1.0), (0, 17.4, .2), (0, 19.4, 2.2), (0, 18.9, 3.9), (0, 17.6, 4.1)]; w.tube([V(C[min(6, i // 5)]).lerp(V(C[min(6, i // 5 + 1)]), i % 5 / 5) for i in range(31)], [.55 - .43 * i / 30 for i in range(31)], 'kalk', 14); setze(w.lathe([(1.3, -1), (1.0, .1), (.62, .7)], 'kalk2', 24), V((0, 0, -1))); [(perle(w, x, y, z, r, 'warm', .35)) for x, y, z, r in ((0, 17.7, 4.0, 1.05), (-1.0, 18.7, 3.3, .55), (1.0, 18.7, 3.3, .55))]; w.tube([(-1.1, 18.8, 3.3), (0, 19.2, 3.0), (1.1, 18.8, 3.3)], .08, 'gruenspan', 6)
        haut(w, [[(0, 9.6 + 5.6 * u / 8 + .1 * v, -1.25 - (2.6 * math.sin(PI * u / 8) ** .8) * v / 4) for v in range(5)] for u in range(9)], .07, streifen=SEGEL[0]); [setze(w.lathe([(.62, y), (.74, y + .12), (.6, y + .26)], 'gruenspan', 18), V((0, 0, -1.2))) for y in (2, 8.8, 15)]
    else:
        [w.tube([(x, -.9, z), (x * .45, 9, z * .4 + .2), (0, 17.8, 1.2)], [.4, .32, .2], 'timber2', 10) for x, z in ((-2.0, -1.4), (2.0, -1.4), (0, 1.0))]; [w.tube(bogen(.55, 0, 2 * PI, 16.4 + q * .13, 12), .07, 'segeltuch', 5, False) for q in range(6)]; w.tube([(0, 17.4, 1.0), (0, 18.9, 2.2), (0, 18.6, 3.6)], [.2, .16, .1], 'timber2', 8); perle(w, 0, 18.7, 3.5, 1.1, 'warm', .4); [perle(w, x, 13.2, 1.2, .5, 'warm', .7) for x in (-1.2, 1.2)]; w.tube([(-1.3, 13.3, 1.1), (1.3, 13.3, 1.1)], .09, 'timber', 6); netz(w, (-1.2, 10.4, -.6), (1.2, 10.4, -.6), (1.6, 4.2, -1.1), (-1.6, 4.2, -1.1), 7, 12, .2)
    return w


def rand(kind, licht, seed):
    w = Work(seed); R = w.r
    if kind == 'k':
        w.box(.5, .55, 3.96, .22, .1, 0, 'kalk2', .1)
        for z in (-1.5, -.5, .5, 1.5): haut(w, [[(.2 + .16 * math.sin(v * .8), .36 + .74 * v / 4 * (1 - .2 * abs(u - 4) / 4), z + (u - 4) * (.05 + .07 * v / 4)) for v in range(5)] for u in range(9)], .09, streifen=('kalk', 'perl'))
        w.tube([(.3, 1.14, -2), (.3, 1.14, 2)], .075, 'gruenspan', 7); [w.tube([(.24, .3, z), (.3, 1.14, z)], .06, 'gruenspan', 6) for z in (-1, 0, 1)]
    else:
        for z in (-1.9, 0, 1.9): h = R.uniform(.95, 1.25); w.tube([(.2, -.5, z), (.22, h, z + .02)], [.24, .2], 'timber2', 11); [w.tube([(.21 + .23 * math.cos(t), y, z + .23 * math.sin(t)) for t in (q / 10 * 2 * PI for q in range(11))], .035, 'segeltuch', 5, False) for y in (.62, .7, .78)]
        [w.rope((.2, y, a), (.2, y, a + 1.9), .12, .05, 'segeltuch', 7) for y in (.4, .85) for a in (-1.9, 0)]; [setze(w.lathe([(0, -.2), (.15, -.13), (.2, 0), (.15, .13), (0, .2)], m, 13), V((.24, .56, z))) for z, m in ((-1.25, 'glasgruen'), (-.7, 'koralle'), (.7, 'glasgruen'), (1.25, 'koralle'))]
    if licht: w.tube([(.25, .9, 0), (.3, 2.5, 0), (-.05, 3.0, 0), (-.4, 2.95, 0)], [.09, .07, .05, .035], 'gruenspan' if kind == 'k' else 'timber2', 7); perle(w, -.4, 2.95, 0, .28, 'warm', .1)
    return w


def joch(kind):
    """Bogen ueber der Bahn, Umriss wie joch_canopy: 30,9 x 25,6 m, Fuesse bis -10."""
    w = Work(2241 if kind == 'k' else 2242); R = w.r; B = lambda a, d=0, z=0: V(((30.9 + d) * math.cos(a), (25.6 + d) * math.sin(a), z)); n = 34
    if kind == 'k':
        for i in range(n):
            a = PI * (i + .5) / n; k = 1.25 - .5 * math.sin(a); p = B(a); w.at(p.x, p.y, 0, 0, 0, math.atan2(math.sin(a) / 25.6, math.cos(a) / 30.9)); setze(w.lathe([(k * .7, -1.18), (k * 1.05, -.9), (k * .82, 0), (k * 1.05, .9), (k * .7, 1.18)], 'kalk' if i % 4 else 'perl', 26), w.m[-1]); [w.tube([(k * .6, 0, s * .4), (k * 1.7, .3, s * 1.2), (k * 2.3, .9, s * 1.7)], [.3, .2, .06], 'kalk2', 8) for s in (-1, 1)]; w.pop()
        [setze(w.lathe([(3.4, -10), (2.6, -4), (1.9, -.6), (1.5, .2)], 'kalk2', 36, mod=lambda a, i: 1 + .05 * math.cos(a * 9)), V((s * 30.9, 0, 0))) for s in (-1, 1)]; [perle(w, *B(a, -1.2), .75, 'warm', 1.0 + 1.6 * math.sin(a)) for a in (.42, .7, .98, 1.27, PI / 2, PI - 1.27, PI - .98, PI - .7, PI - .42)]
    else:
        for s in (-1, 1): [w.tube([(s * 30.9, -10, z * 2.6), (s * 27.5, 8, z * 1.6), (s * 19, 21, z * .8), (-s * 3, 30.5, z * .3)], [.95, .8, .62, .3], 'timber2', 13) for z in (-1, 1)]; [w.beam((s * (30.9 - q * 1.1), -4 + q * 5.2, -2.1 + q * .33), (s * (30.0 - q * 1.7), -1 + q * 5.2, 2.0 - q * .33), .3, .3, 'timber', .04) for q in range(5)]; netz(w, (s * 24, 17, 0), (s * 11, 26.2, 0), (s * 14, 21.2, 0), (s * 25.8, 10.5, 0), 14, 8, .6, .035)
        [w.tube([(1.1 * math.cos(t), 28.4 + q * .16, .9 * math.sin(t)) for t in (i / 14 * 2 * PI for i in range(15))], .1, 'segeltuch', 5, False) for q in range(8)]; haut(w, [[V((-9 + 18 * u / 14, 27.4 - 3.4 * v / 6 * math.sin(PI * (.1 + .8 * u / 14)) - .4 * v / 6, .7 * math.sin(PI * v / 6))) for v in range(7)] for u in range(15)], .06, streifen=SEGEL[1]); [perle(w, x, y, 0, .7, 'warm', .9) for x, y in ((-20, 19.4), (-13, 24.2), (13, 24.2), (20, 19.4), (0, 23.4))]
    return w


def kurve(kind):
    w = Work(2251 if kind == 'k' else 2252)
    for x in (-7.2, 0, 7.2): w.tube([(x, -7.6, -.4), (x, 2.4, -.35)], [.36, .24], 'kalk' if kind == 'k' else 'timber2', 11); perle(w, x, 3.5, -.3, .42, 'warm', 0)
    [w.tube([(-7.8, y, -.2), (7.8, y, -.2)], .13, 'gruenspan' if kind == 'k' else 'timber', 8) for y in (-1.5, 1.5)]; [(w.at(-5.6 + i * 2.75, 0, .12), zeichen(w, 3.3, 3.3, ('koralle', 'segel3')[(i + (kind == 'r')) % 2], .15), w.pop()) for i in range(5)]; return w


def portal(kind):
    """Tunnelmund, Umriss 34 x 26 m."""
    w = Work(2261 if kind == 'k' else 2262); R = w.r; W, H = 34.0, 26.0; E = lambda a, k: ((W + k) * math.cos(a), (H + k) * math.sin(a)); rot = lambda a: math.atan2(math.sin(a) / H, math.cos(a) / W)
    if kind == 'k':
        n = 30
        for i in range(n): a = PI * (i + .5) / n; l = 5.4 + 1.8 * math.sin(a) + (.7 if i % 2 else 0); x, y = E(a, .3 + l / 2); w.at(x, y, 0, 0, 0, rot(a)); w.box(l, 2 * PI * 30 / n / 2 * .97, 3.0, 0, 0, 0, 'kalk' if i % 2 else 'kalk2', .28); w.tube([(-l / 2, 0, 1.6), (0, 0, 1.95), (l / 2, 0, 1.5)], [.34, .42, .16], 'perl' if i % 2 else 'kalk', 9); w.pop()
        [w.tube([(*E(PI * q / 60, k), z) for q in range(61)], r, 'gruenspan', 9) for k, r, z in ((.35, .34, 1.7), (3.4, .22, 1.95))]
        for s in (-1, 1): x = s * (W + 4.6); setze(w.lathe([(3.6, -5), (3.3, 0), (2.5, 6.0), (2.9, 7.2), (2.0, 7.8), (0, 7.9)], 'kalk', 48, mod=lambda a, i: 1 + .05 * math.cos(a * 10)), V((x, 0, .4))); w.at(x, 8.0, .4); perle(w, 0, 2.2, 0, 1.0, 'warm', 0); w.pop()
        [perle(w, *E(a, -.1), 1.9, .72, 'warm', .8) for a in (.5, .86, 1.22, PI / 2, PI - 1.22, PI - .86, PI - .5)]
    else:
        for i in range(54): a = PI * (i + .5) / 54; l = R.uniform(2.6, 5.6); x, y = E(a, .4 + l / 2); w.at(x, y, R.uniform(-.3, .4), 0, R.uniform(-.06, .06), rot(a) + R.uniform(-.05, .05)); w.box(l, 1.8 * R.uniform(.85, 1.05), 2.7 * R.uniform(.8, 1.15), 0, 0, 0, R.choice(('basalt', 'kalk2', 'basalt', 'lime2')), .3); w.pop()
        [w.tube([(s * (W + 1.2), -4, 1.9), (s * (W + 1.0), 7, 1.8), (s * (W - 1.6), 14.5, 1.7)], [.8, .7, .5], 'timber2', 12) for s in (-1, 1)]; [w.tube([(s * (W + 1.0) + .85 * math.cos(t), y, 1.8 + .85 * math.sin(t)) for t in (q / 12 * 2 * PI for q in range(13))], .1, 'segeltuch', 5, False) for s in (-1, 1) for y in (3.0, 3.25, 3.5, 6.0, 6.25)]
        w.tube([(*E(PI * q / 60, .2), 1.8) for q in range(61)], .24, 'segeltuch', 8); [ast(w, (*E(a, 3.5), 1.5), (math.cos(a), math.sin(a), 1.2), .9, .2, 3, R.choice(('koralle', 'segel3', 'segeltuch'))) for a in (R.uniform(.15, PI - .15) for _ in range(12))]; [perle(w, *E(a, 0), 2.0, .72, 'warm', .8) for a in (.55, .95, 1.35, PI - 1.35, PI - .95, PI - .55)]
        for _ in range(46): a = R.uniform(.25, PI - .25); x, y = E(a, .4); w.tube([(x, y, 1.6 + R.uniform(-.6, .6)), (x + .2, y - 1.0, 1.7), (x, y - R.uniform(1.4, 3.4), 1.6)], [.12, .1, .02], 'tang', 5)
    return w


def rippe(kind):
    """Ausbau der Roehre, Umriss wie `portal`."""
    w = Work(2271 if kind == 'k' else 2272); W, H = 34.0, 26.0; E = lambda a, k: ((W + k) * math.cos(a), (H + k) * math.sin(a)); m = 'gruenspan' if kind == 'k' else 'timber2'; w.tube([(W - 1, -2.5, 0)] + [(*E(PI * i / 30, -.8), 0) for i in range(31)] + [(-W + 1, -2.5, 0)], .62, m, 12)
    for s in (-1, 1): setze(w.lathe([(2.6, -2.6), (2.2, -1.2), (1.3, 1.4), (1.5, 2.2), (0, 2.4)], 'kalk' if kind == 'k' else 'basalt', 26, mod=lambda a, i: 1 + .05 * math.cos(a * 8)), V((s * (W - 1.2), 0, 0)))
    for i in range(1, 15): a = PI * i / 15; x, y = E(a, -.9); w.at(x, y, 0, 0, 0, math.atan2(math.sin(a) / H, math.cos(a) / W)); w.box(.9, 1.5, 1.7, 0, 0, 0, 'kalk' if kind == 'k' else 'timber', .16); w.pop()
    [w.tube([(*E(PI * i / 40, -1.5), z) for i in range(41)], .13, 'perl' if kind == 'k' else 'segeltuch', 6) for z in (-.8, .8)]; [perle(w, *E(a, -1.5), 0, .7, 'warm', .5) for a in (.5, .95, PI / 2, PI - .95, PI - .5)]; return w


def tor(kind):
    """Zeichen des Hafens an Start und Ziel: zwei Schalentuerme, dazwischen haengt eine Kette aus Perlen und Wimpeln. Masse wie tor_canopy."""
    w = Work(2281 if kind == 'k' else 2282); R = w.r; X = 30.0
    for s in (-1, 1):
        w.at(s * X, 0, 0); w.lathe([(4.6, -10), (4.2, -2), (3.6, .5), (2.7, 1.6)] + [(2.6 - .9 * t + .7 * max(0, t - .8) * 5 * (t > .8), 1.6 + 23 * t) for t in (i / 16 for i in range(17))], 'kalk' if kind == 'k' else 'basalt', 70, mod=lambda a, i: 1 + .05 * math.cos(a * 7 + i * .3)); w.at(0, 25.4, 0); schale(w, 3.4, 1.5, 14, 'perl' if kind == 'k' else 'kalk2'); w.pop(); perle(w, 0, 28.6, 0, 1.6, 'warm', 0); [flosse(w, 3.0, 11 - q * 3.6, 3.4, q * 1.7 + (0 if s > 0 else PI), q * 1.7 + 2.2 + (0 if s > 0 else PI), .3, .3, q % 3) for q in range(3)]
        for q in range(12): a = q * .7; t = q / 13; an_wand(w, 2.6 - .9 * t, a, 3 + 17 * t); rundfenster(w, .34); w.pop()
        w.pop()
    f = lambda t, d=0: V((-X + 2 * X * t, 25.2 - d - (2.4 + .3 * d) * 4 * t * (1 - t), 0)); [w.tube([f(i / 40, d) for i in range(41)], .13, 'segeltuch', 6) for d in (0, 1.6)]
    for i in range(1, 27):
        t = i / 27; p = f(t, 1.6)
        if i % 3 == 0: perle(w, p.x, p.y, 0, .62, 'warm', .4)
        else: haut(w, [[(p.x + (u - 3) * .24 * (1 - v / 7), p.y - .1 - 2.3 * v / 6, .16 * math.sin(v * 1.2 + i)) for v in range(7)] for u in range(7)], .05, ('koralle', 'segel3', 'segeltuch')[i % 3])
    return w


ALLES = {'schalenhaus_a': lambda: schalenhaus(2001, 11.0), 'schalenhaus_b': lambda: schalenhaus(2002, 8.4), 'turmschnecke': turmschnecke, 'werfthalle': werfthalle, 'segelturm': segelturm, 'segellauf': segellauf, 'gezeitenrad': gezeitenrad, 'gezeitenlauf': gezeitenlauf, 'fischmarkt': fischmarkt,
         'netzmast': netzmast, 'boje': boje, 'wellenbrecher_a': lambda: wellenbrecher(2081, False), 'wellenbrecher_b': lambda: wellenbrecher(2082, True), 'gelenksteg': gelenksteg, 'hafenkran': hafenkran, 'rangpfahl': rangpfahl, 'kutter_a': lambda: kutter(2121, 0), 'kutter_b': lambda: kutter(2122, 1), 'tauchkugel': tauchkugel,
         'kuppelrest_a': lambda: kuppelrest(2141, False), 'kuppelrest_b': lambda: kuppelrest(2142, True), 'perlturm': perlturm,
         'hanghaus_a': lambda: hanghaus(2401, True), 'hanghaus_b': lambda: hanghaus(2402, False), 'trockenwerk': trockenwerk, 'regenschale': regenschale, 'netzlift': netzlift, 'windorgel': windorgel, 'hochrang': hochrang}
for _n, _k in (('aquilaris', 'k'), ('reef', 'r')):
    ALLES.update({f'bruecke_{_n}': lambda k=_k: bruecke(k), f'pfeiler_{_n}': lambda k=_k: pfeiler(k), f'weiser_{_n}': lambda k=_k: weiser(k), f'mast_{_n}': lambda k=_k: mast(k), f'rand_{_n}_a': lambda k=_k: rand(k, False, 2301), f'rand_{_n}_b': lambda k=_k: rand(k, True, 2302),
                  f'joch_{_n}': lambda k=_k: joch(k), f'kurve_{_n}': lambda k=_k: kurve(k), f'portal_{_n}': lambda k=_k: portal(k), f'rippe_{_n}': lambda k=_k: rippe(k), f'tor_{_n}': lambda k=_k: tor(k)})
