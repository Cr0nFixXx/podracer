# Bauwerke am Dschungelfluss, in Blender modelliert (Schritt 2OA, 29.12.2026). Alles eigene Entwuerfe.
#
#   blender -b -P tools/blender/baroonda.py -- src/assets/kits/baroonda.json [--only quellturm,wurzeltor] [--bild /ordner]
#
# Die Flussleute: Vor langer Zeit haben sie aus Kalkquadern Tuerme gebaut, an denen das Wasser in einer Rinne herablief. Der Wald hat sie sich geholt.
# Heute wohnen ihre Nachfahren auf Pfaehlen daneben, unter Daechern aus Schalen, und lassen die Wurzeln wachsen, wohin sie Bruecken und Tore brauchen.
# Werkzeuge, Format und Zwischenstand wie in tatooine.py. Danach immer: node tools/blender/pack.mjs src/assets/kits/baroonda.json und npm run build.
import base64, json, math, os, random, sys, time
import bmesh
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import noise
import tatooine as T
import ando as A
from tatooine import Euler, Matrix, PI, V, Work, ngon
from ando import SIDE, UPX, bogen, flansch, gewoelbe, nieten, put, quer

# Neue Stoffe nur hinten anfuegen: Kalkquader, Moos, Wurzelholz, gebleichtes Holz, Schale, Bronze, Flechtwerk
T.MATS += [('quader', 0xa39a83, .92, 2, 0), ('quader2', 0x837b67, .93, 2, 0), ('moos', 0x55622d, .97, 6, 0), ('wurzel', 0x5f4b38, .88, 0, 0), ('wurzel2', 0x7c6850, .9, 0, 0), ('bleich', 0xa89a84, .9, 0, 0), ('schale', 0x8f5b38, .55, 0, 0), ('schale2', 0xb98a55, .5, 0, 0), ('bronze', 0x7d6238, .45, 1, 0), ('geflecht', 0xa58a5c, .92, 3, 0), ('teller', 0x4a7834, .42, 0, 0), ('teller2', 0x7a5a34, .5, 0, 0), ('bluete', 0xf0dadd, .55, 0, 0)]
# (2OI, 01.01.2027) Hut, Stiel und leuchtende Lamellen der Pilze. Art 4 mit Kanal 4: lebendes Licht, in den Falten dunkel
T.MATS += [('quelle', 0x5f8f84, .08, 0, 0)]  # Wasser der Uhr (2OE), Nummer 48: das fertige Teil zeigt darauf
T.MATS += [('hut', 0x7d4128, .56, 3, 0), ('hut2', 0xa46f3c, .52, 3, 0), ('stiel', 0xb3a587, .78, 3, 0), ('lamelle', 0x74e0c4, 1, 4, 4)]
# Art 8 ist Holz, 7 Moos, 2 im Wald Kalkstein. Bis 2OH liefen Holz, Wurzeln und Schalen als Lack (0), aus der Naehe mit Blechstoessen und Nieten
ARTEN = {'moos': 7, 'bohle': 8, 'wurzel': 8, 'wurzel2': 8, 'bleich': 8, 'rinde': 8, 'rinde2': 8, 'splint': 8, 'kern': 8, 'schale': 3, 'schale2': 3, 'teller': 3, 'teller2': 3, 'bluete': 3, 'horn': 3, 'horn2': 3, 'pilz': 3, 'pilz2': 3}
def arten(): T.MATS[:] = [(n, c, r, ARTEN.get(n, k), ch) for n, c, r, k, ch in T.MATS]
arten()
T.MI.update({m[0]: i for i, m in enumerate(T.MATS)})


def ranke(w, pts, r0, r1, mat='wurzel', n=9, wild=.0, knoten=.16):
    """Eine Wurzel laengs einer Linie: dick am Ansatz, knotig, nie ganz rund."""
    R = w.r; ph = R.uniform(0, 9); P = [V(p) + V((R.uniform(-wild, wild), R.uniform(-wild, wild), R.uniform(-wild, wild))) * (1 if 0 < i < len(pts) - 1 else 0) for i, p in enumerate(pts)]
    fine = []
    for i in range(len(P) - 1):  # Catmull-Rom, damit nichts knickt
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for k in range(3): t = k / 3; fine.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    fine.append(P[-1]); m = len(fine) - 1; rr = [(r0 + (r1 - r0) * (i / m) ** .8) * (1 + knoten * math.sin(i * 1.9 + ph) * math.sin(i * .73 + ph)) for i in range(m + 1)]
    if max(r0, r1) < .5: w.tube(fine, rr, mat, n)
    else: strang(w, fine, rr, mat, ph)


def strang(w, fine, rr, mat, ph):
    """Dicke Wurzel aus der Naehe (2OJ): laengs gefurcht, in sich gedreht, mit Wuelsten. Nirgends dicker als das runde Rohr, das hier vorher lag."""
    n = 30; m = len(fine) - 1; bm = bmesh.new(); g = []; vor = None
    for i, p in enumerate(fine):
        t = (fine[min(m, i + 1)] - fine[max(0, i - 1)]).normalized(); x = (vor - t * vor.dot(t)).normalized() if vor else (V((0, 1, 0)) if abs(t.y) < .9 else V((1, 0, 0))).cross(t).normalized(); vor = x; y = t.cross(x); row = []
        for k in range(n): a = 2 * PI * k / n + i * .11; q = rr[i] * (.914 + .05 * math.sin(a * 4 + ph) + .035 * math.sin(a * 7 + ph * 2 + i * .23) - .055 * abs(math.sin(a * 6 + ph * 3 + .5 * math.sin(i * .4)))); row.append(bm.verts.new(p + (x * math.cos(a) + y * math.sin(a)) * q))
        g.append(row)
    for a, b in zip(g, g[1:]):
        for k in range(n): bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    bm.faces.new(g[0]); bm.faces.new(g[-1]); return w.add(bm, mat, 0)


def quaderring(w, y, h, r, tief, a0, a1, seed, mat=('quader', 'quader2', 'quader'), fehlt=.0, breit=2.9, bis=11):
    """Eine Lage gebogener Quader zwischen zwei Winkeln, versetzt, mit offenen Fugen. Seit 2OJ mit buckliger Stirn, runden Kanten und abgeschlagenen Ecken. Was unter der Erde oder hoeher als `bis` liegt, bleibt einfach: So nah kommt niemand."""
    n = max(3, round((a1 - a0) * r / breit)); R = w.r; E = random.Random(round(y * 97 + r * 1013) + seed * 7919); einfach = y + h < .2 or y > bis
    for i in range(n):
        if R.random() < fehlt: continue
        g = .035 / max(1, r); p, q = a0 + (a1 - a0) * i / n + g, a0 + (a1 - a0) * (i + 1) / n - g; o = R.uniform(-.09, .13); secs = []
        if einfach:
            for yy, e in ((y + .03, 1), (y + h - .05, 1 - .006 * h)): secs.append([(math.cos(p + (q - p) * k / 3) * (r + o) * e, yy, math.sin(p + (q - p) * k / 3) * (r + o) * e) for k in range(4)] + [(math.cos(q - (q - p) * k / 3) * (r - tief), yy, math.sin(q - (q - p) * k / 3) * (r - tief)) for k in range(4)])
            w.loft(secs, mat[(i * 7 + seed) % len(mat)], 0, .09); continue
        L = (q - p) * r; ab = [(E.uniform(.15, .75), E.uniform(.15, .8), E.choice((0, .12, .22, .5)) * E.uniform(.5, 1)) for _ in range(4)]; ph = [E.uniform(0, 6) for _ in range(3)]
        for v in (0, .08, .36, .7, .92, 1):
            row = []
            for k in range(6):
                u = (0, .07, .33, .67, .93, 1)[k]; x, z = u * L, v * h; t = o + .035 * math.sin(x * 1.9 + ph[0]) * math.sin(z * 2.3 + ph[1]) + .018 * math.sin(x * 5.1 + z * 4.3 + ph[2]) - (.085 if u in (0, 1) else 0) - (.085 if v in (0, 1) else 0)
                for (lx, lz, dd), (cx, cz) in zip(ab, ((0, 0), (1, 0), (0, 1), (1, 1))): t -= dd * max(0, 1 - abs(x - cx * L) / (lx * min(1.6, L)) - abs(z - cz * h) / (lz * h))
                a = p + (q - p) * u; e = (r + t) * (1 - .006 * h * v); row.append((math.cos(a) * e, y + .03 + (h - .08) * v, math.sin(a) * e))
            secs.append(row + [(math.cos(q - (q - p) * k / 2) * (r - tief), y + .03 + (h - .08) * v, math.sin(q - (q - p) * k / 2) * (r - tief)) for k in range(3)])
        w.loft(secs, mat[(i * 7 + seed) % len(mat)], 0, .015)


def moos(w, x, y, z, rx, rz, h=.3, turn=0.0):
    w.r.uniform(0, 6); polster(w, x, y, z, rx, rz, h, random.Random(round((x * 31 + y * 7 + z * 17) * 1000)))


def stamm(w, pts, r0, r1, mat='bleich', n=26, seed=0):
    """Ein Stamm aus der Naehe (2OI): laengs gefurcht, verdreht, an beiden Enden in Splittern gebrochen."""
    R = w.r; P = [V(p) for p in pts]; fine = []; ph = R.uniform(0, 9); roh = [R.uniform(0, 1) for _ in range(n)]; split = [(roh[k - 1] + 2 * roh[k] + roh[(k + 1) % n]) / 4 for k in range(n)]
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for k in range(5): t = k / 5; fine.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    fine.append(P[-1]); m = len(fine) - 1; bm = bmesh.new(); g = []; vor = None
    for i, p in enumerate(fine):
        t = (fine[min(m, i + 1)] - fine[max(0, i - 1)]).normalized(); x = (vor - t * vor.dot(t)).normalized() if vor else (V((0, 1, 0)) if abs(t.y) < .9 else V((1, 0, 0))).cross(t).normalized(); vor = x; y = t.cross(x); f = i / m; r = (r0 + (r1 - r0) * f ** .8) * (1 + .09 * math.sin(i * 1.3 + ph)); row = []
        for k in range(n):
            a = 2 * PI * k / n + f * .9; q = r * (1 + .075 * math.sin(a * 5 + ph) + .05 * math.sin(a * 9 + ph * 2 + f * 3) + .03 * math.sin(a * 17 + f * 7)); ende = (1 if i == m else -1 if i == 0 else 0) * r * .3 * split[k]; row.append(bm.verts.new(p + (x * math.cos(a) + y * math.sin(a)) * q * (.9 if ende else 1) + t * ende))
        g.append(row)
    for a, b in zip(g, g[1:]):
        for k in range(n): bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    for row, d in ((g[0], 1), (g[-1], -1)):  # innen hohl gebrochen, kein flacher Deckel
        mitte = bm.verts.new(sum((v.co for v in row), V((0, 0, 0))) / n + (fine[1] - fine[0] if d > 0 else fine[-2] - fine[-1]).normalized() * r0 * .28)
        for k in range(n): bm.faces.new((row[k], row[(k + 1) % n], mitte))
    return w.add(bm, mat, 0)


def polster(w, x, y, z, rx, rz, h=.3, R=None):
    """Mooskissen: 26 Ecken rundum, bucklig, der Rand haengt ueber."""
    R = R or w.r; ph = R.uniform(0, 6); o = V((R.uniform(-9, 9), 3, R.uniform(-9, 9))); bm = bmesh.new(); g = []; n = 26
    for j in range(8):
        t = j / 7; e = max(0, math.cos(t * PI / 2)) ** .62; row = []
        for k in range(n):
            a = k * 2 * PI / n; q = e * (1 + .15 * math.sin(3 * a + ph) + .07 * math.sin(7 * a + ph * 2)); p = V((x + math.cos(a) * rx * q, y - .1 + (h + .1) * math.sin(t * PI / 2), z + math.sin(a) * rz * q)); row.append(bm.verts.new(p + V((0, h * .42 * noise.noise(p * 1.7 + o), 0)) * (1 if 0 < j < 7 else 0)))
        g.append(row)
    for a, b in zip(g, g[1:]):
        for k in range(n): bm.faces.new((a[k], b[k], b[(k + 1) % n], a[(k + 1) % n]))
    bm.faces.new(g[0]); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); return w.add(bm, 'moos', 0)


def schneiden(bm, co, no):
    """Alles vor der Ebene weg, die Bruchflaeche geschlossen."""
    r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-5, plane_co=co, plane_no=no, clear_outer=True); cut = [e for e in r['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]
    if len(cut) > 2: bmesh.ops.holes_fill(bm, edges=cut, sides=0)


def bruch(w, sx, sy, sz, x, y, z, mat='quader', rx=0, ry=0, rz=0, hiebe=4, tief=.22, roh=.03):
    """Ein Quader nach Jahrhunderten: Flaechen leicht bucklig, Ecken und Kanten schraeg abgeschlagen, jeder anders."""
    R = w.r; bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Diagonal((sx, sy, sz, 1))); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=2, use_grid_fill=True)
    o = V((R.uniform(-50, 50), R.uniform(-50, 50), R.uniform(-50, 50))); m = min(sx, sy, sz)
    for v in bm.verts: v.co += V(noise.noise_vector(v.co * .9 + o)) * roh * (1 + m)
    for _ in range(hiebe):
        no = V((R.uniform(-1, 1), R.uniform(-.45, 1), R.uniform(-1, 1))).normalized(); far = (abs(no.x) * sx + abs(no.y) * sy + abs(no.z) * sz) / 2; schneiden(bm, no * (far - R.uniform(.25, 1) * tief * m), no)
    return w.add(bm, mat, .02 + .018 * m, 1, .7, local=Matrix.Translation((x, y, z)) @ Euler((rx, ry, rz), 'YXZ').to_matrix().to_4x4())


def mauer(w, tief, breit, x, y0, lage, n, stein, loch=0.0):
    """Mauer quer zur x-Achse in Lagen: im Verband, jeder Stein gebrochen. loch: halbe Breite einer Oeffnung bis zur vorletzten Lage."""
    for k in range(n):
        E = random.Random(887 + k * 13); z = -breit / 2 + (0 if k % 2 else -.45 * stein)
        while z < breit / 2 - .2:
            b = stein * E.uniform(.8, 1.25); z0, z1 = max(z, -breit / 2), min(z + b, breit / 2); z += b
            if loch and k < n - 1:  # an der Oeffnung enden
                if z0 > -loch and z1 < loch: continue
                if z0 < -loch < z1: z1 = -loch
                elif z0 < loch < z1: z0 = loch
            if z1 - z0 > .25: bruch(w, tief, lage - .03, z1 - z0 - .04, x + E.uniform(-.05, .07), y0 + (k + .5) * lage, (z0 + z1) / 2, ('quader', 'quader2', 'quader')[E.randrange(3)], 0, 0, 0, 3, .14)


def findling(w, secs, mat, x0, n=56):
    """Runder Kalkblock (2OJ): zwischen den Schnitten weich gefuehrt, bucklig, mit waagerechten Meisselbaendern und ein paar Ausbruechen."""
    E = random.Random(round(secs[0][0] * 1000)); m = len(secs) - 1; rows = []; ph = V((E.uniform(-9, 9), E.uniform(-9, 9), E.uniform(-9, 9))); aus = [(E.uniform(0, 2 * PI), E.uniform(.1, .9), E.uniform(.2, .5), E.uniform(.1, .28)) for _ in range(5)]; bm = bmesh.new()
    for j in range(m * 5 + 1):
        u = j / 5; i = min(m - 1, int(u)); t = u - i; a, b, c, d = secs[max(0, i - 1)], secs[i], secs[i + 1], secs[min(m, i + 2)]; y, rx, rz = (.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3) for q in range(3)); row = []; v = j / (m * 5)
        for k, (x, z) in enumerate(ngon(rx, rz, n, 2.6)):
            p = V((x, y, z)); e = 1 + .03 * noise.noise(p * .8 + ph) + .012 * noise.noise(p * 2.7 + ph) - .012 * (j % 5 == 2)
            for wo, hoch, b2, tief in aus: e -= tief * .5 * max(0, 1 - (abs((2 * PI * k / n - wo + PI) % (2 * PI) - PI) / b2) ** 2) * max(0, 1 - abs(v - hoch) / .16)
            row.append(bm.verts.new((x * e + x0, y, z * e)))
        rows.append(row)
    for a, b in zip(rows, rows[1:]):
        for k in range(n): bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    bm.faces.new(rows[0]); bm.faces.new(rows[-1]); return w.add(bm, mat, .05, 1, .9)


def kranz(w, y, h, r, tief, a0, a1, mat=('quader', 'quader2', 'quader'), breit=2.0, fehlt=.0, hiebe=3, tritt=0.0):
    """Eine Lage solcher Steine auf einem Bogen, jeder mit eigenem Mass und Stoss. tritt: in der Mitte ausgetretene Stufen."""
    R = w.r; a = a0; i = R.randrange(3)
    while a < a1 - .3 * breit / r:
        b = min(breit * R.uniform(.72, 1.28), (a1 - a) * r); q = a + b / r / 2; o = R.uniform(-.06, .1); i += 1; a += b / r
        if R.random() >= fehlt: bruch(w, tief, h - .03, b - .04, math.cos(q) * (r - tief / 2 + o), y + h / 2 - tritt * math.exp(-(math.sin(q) * r / 2.6) ** 2), math.sin(q) * (r - tief / 2 + o), mat[i % len(mat)], 0, -q, 0, hiebe, .2)


def trommel(w, r, h, m, mat='quader', hiebe=4, welle=False, schnitt=None):
    """Trommel einer Wassersaeule: neun ausgewaschene Rinnen ringsum, zurueckgesetzte Lagerfugen, ausgebrochene Kanten. schnitt: Neigung einer Bruchflaeche."""
    R = w.r; n = 72; H = (0, .03, .06, .14, .28, .42, .56, .7, .84, .93, .965, 1); ph = R.uniform(0, 9); weg = [(R.uniform(0, 2 * PI), R.choice((0, 1)), R.uniform(.16, .55), R.uniform(.07, .24)) for _ in range(hiebe)]; bm = bmesh.new(); g = []
    for t in H:
        row = []
        for k in range(n):
            a = 2 * PI * k / n; c = abs(a * 9 / (2 * PI) % 1 - .5) * 2; q = 1 - .062 * (1 - c * c) * (1 if .1 < t < .9 else .25) + .012 * math.sin(a * 2 + ph) + .008 * math.sin(a * 5 + t * 4 + ph) - (.05 if t in (0, 1) else 0)
            for wo, kante, b, d in weg: q -= d * max(0, 1 - ((abs((a - wo + PI) % (2 * PI) - PI)) / b) ** 2) * max(0, 1 - abs(t - kante) / .36)
            row.append(bm.verts.new((math.cos(a) * r * q, t * h, math.sin(a) * r * q)))
        g.append(row)
    for a, b in zip(g, g[1:]):
        for k in range(n): bm.faces.new((a[k], b[k], b[(k + 1) % n], a[(k + 1) % n]))
    bm.faces.new(g[0]); bm.faces.new(g[-1])
    if schnitt: schneiden(bm, V((0, h * .55, 0)), V((math.sin(schnitt), math.cos(schnitt), .2)).normalized())
    w.add(bm, mat, .02, 1, .9, local=m)
    if welle: w.m.append(w.m[-1] @ m); [w.tube([(math.cos(a) * r * .985, h * (.5 + y) + .13 * h * math.sin(a * 6 + y * 9), math.sin(a) * r * .985) for a in (k * 2 * PI / 60 for k in range(61))], .05, 'quader2', 5) for y in (-.13, .13)]; w.pop()


def lamellen(w, q, t, r, mat, blaetter, f, oben, tief=.15, ecken=24):
    """Unterseite eines Huts: die Decke aus Fleisch und freie Lamellen darunter, jede zweite kuerzer. oben(u): Hoehe der Decke bei u mal r."""
    R = w.r; decke = [(u, oben(u)) for u in (.1, .3, .55, .78, .92)]; put(w, w.lathe([(a * r, b * r) for a, b in decke + [(.92, oben(.92) + .05), (.1, oben(.1) + .1)] + decke[:1]], mat, ecken, mod=lambda a, i: f(a)), q, t); bm = bmesh.new()
    for k in range(blaetter):
        a = k * 2 * PI / blaetter + R.uniform(-.03, .03); c, s = math.cos(a), math.sin(a); g = []; von = .14 if k % 2 == 0 else .46
        for j in range(6): u = von + (.93 - von) * j / 5; y0 = oben(u) + .01; lang = tief * math.sin(min(1, .12 + .9 * (j / 5)) * PI) ** .7 + .012; d = .011; e = r * u * f(a); g.append([bm.verts.new(V((c * e - s * d * r * m, r * y, s * e + c * d * r * m))) for m, y in ((-1, y0), (1, y0), (0, y0 - lang))])
        for x, y in zip(g, g[1:]):
            for m in range(3): bm.faces.new((x[m], y[m], y[(m + 1) % 3], x[(m + 1) % 3]))
        bm.faces.new(g[0]); bm.faces.new(g[-1])
    put(w, w.add(bm, mat, 0), q, t)


def pilzhut(w, q, t, r, mat, blaetter=30):
    """Hut eines Leuchtpilzes: gewellter, eingerollter Saum, Warzen, darunter Lamellen. Das Licht sitzt im Fleisch dahinter."""
    R = w.r; ph = R.uniform(0, 6); f = lambda a: 1 + .034 * math.sin(a * 5 + ph) + .016 * math.sin(a * 11 + ph * 2); prof = [(.9, -.12), (.965, -.13), (1.0, -.09), (1.0, -.02), (.95, .08), (.85, .19), (.69, .31), (.5, .4), (.28, .455), (.1, .48), (0, .485)]
    put(w, w.lathe([(a * r, b * r) for a, b in prof], mat, 32, mod=lambda a, i: f(a)), q, t); lamellen(w, q, t, r, 'lamelle', blaetter, f, lambda u: .08 * math.sin(min(1, (u - .1) / .82 * 1.3) * PI / 2) - .17 * max(0, (u - .1) / .82 - .55) ** 1.4)
    for k in range(int(7 + r * 7)):
        a = k * 2.4 + ph; u = .2 + .68 * ((k * .618) % 1); y = .485 * max(0, 1 - u * u) ** .72; g = r * R.uniform(.03, .062); put(w, w.lathe([(g, -g * .5), (g * .72, g * .5), (0, g * .75)], 'stiel', 6), q + t.to_3x3() @ V((math.cos(a) * u * r, y * r, math.sin(a) * u * r)), t)


def spirale(w, m, r, t=.16, windungen=2.6, mat='quader2', dick=.3):
    """Das Zeichen der Flussleute: eine Wasserlinie, die sich einrollt. Erhaben auf einer Flaeche (lokal x/y)."""
    n = 54; pts = [V((math.cos(a) * r * q, math.sin(a) * r * q, 0)) for q, a in (((1 - i / n) ** .85 * .94 + .06, i / n * windungen * 2 * PI) for i in range(n + 1))]; w.m.append(w.m[-1] @ m); w.tube(pts, [dick * (.45 + .55 * (1 - i / n)) for i in range(n + 1)], mat, 8); w.pop()


def ampel(w, x, y, z, k=1.0, seil=1.2):
    """Haengelicht aus einer Samenkapsel."""
    w.rope((x, y + seil * k, z), (x, y + .5 * k, z), 0, .03 * k, 'rubber', 3); put(w, w.lathe([(.05, .5), (.16, .44), (.3, .28), (.35, .05), (.3, -.02)], 'bronze', 14), (x, y, z), Matrix.Scale(k, 4)); put(w, w.lathe([(.27, .04), (.33, -.12), (.31, -.38), (.17, -.62), (0, -.7)], 'warm', 14), (x, y, z), Matrix.Scale(k, 4))
    for a in range(4): c, s = math.cos(a * PI / 2) * .34 * k, math.sin(a * PI / 2) * .34 * k; w.tube([(x + c, y, z + s), (x + c * 1.06, y - .32 * k, z + s * 1.06), (x + c * .3, y - .78 * k, z + s * .3)], .03 * k, 'bronze', 5)


def lianen(w, a, b, n, lo, hi):
    a, b = V(a), V(b); R = w.r
    for _ in range(n):
        p = a.lerp(b, R.random()) + V((R.uniform(-.3, .3), 0, R.uniform(-.5, .5))); h = R.uniform(lo, hi); s = R.uniform(-.5, .5); w.tube([p, p + V((s * .3, -h * .4, s * .2)), p + V((s * .1, -h * .75, s * .5)), p + V((s * .6, -h, s * .3))], [.07, .05, .04, .015], ('wurzel', 'moos', 'wurzel2')[_ % 3], 5)
        if _ % 3 == 0: moos(w, p.x + s * .2, p.y - h * .55, p.z + s * .3, .3, .22, .5)


def quellturm():
    """Quellturm, 50 m: runder Quaderbau, um den eine Wasserrinne dreimal herumlaeuft, oben ein offener Kranz. Wurzeln haben ihn umarmt, in den Nischen brennt wieder Licht."""
    w = Work(1201); R = w.r; H = 2.15; radius = lambda y: 14.2 - 7.4 * max(0, y / 44) ** .82 if y > 0 else 14.2 + .1 * -y
    for k in range(-4, 20):
        y = k * H; r = radius(y); a0 = .37 * k; quaderring(w, y, H, r, 2.6, a0, a0 + 2 * PI, k, fehlt=max(0, k - 16) * .16)
    w.lathe([(11.4, -9), (11.4, 0), (9.2, 14), (6.6, 28), (4.4, 40)], 'quader2', 40)
    n = 152; rinne = lambda i: (i / n * 3.05 * 2 * PI + .5, 1.2 + 38.5 * (i / n) ** .93)  # die Rinne: Kragsteine, Boden, Wange
    for i in range(n):
        a, y = rinne(i); b, y2 = rinne(i + .94); r = radius(y); tief = 2.5 - .9 * i / n
        if i in (57, 58, 59, 103, 104): continue
        w.loft([[(math.cos(q) * e, yy, math.sin(q) * e) for q, e in ((a, r - .6), (b, r - .6), (b, r + tief), (a, r + tief))] for yy in ((y + y2) / 2 - .62, (y + y2) / 2)], ('quader', 'quader2')[i % 2], 0, .07)
        w.loft([[(math.cos(q) * e, yy, math.sin(q) * e) for q, e in ((a, r + tief - .5), (b, r + tief - .5), (b, r + tief), (a, r + tief))] for yy in ((y + y2) / 2 - .02, (y + y2) / 2 + .78 + .1 * (i % 3))], ('quader2', 'quader')[i % 2], 0, .06)
        if i % 4 == 0: c, s = math.cos(a), math.sin(a); w.loft([[(c * (r + d) - s * z, yy, s * (r + d) + c * z) for d, z in ((-.5, -.5), (e, -.42), (e, .42), (-.5, .5))] for yy, e in ((y - 2.5, .3), (y - 1.4, tief * .55), (y - .6, tief * .92))], 'quader', 0, .08)
        if i % 9 == 4: moos(w, math.cos(a) * (r + tief * .5), (y + y2) / 2 + .05, math.sin(a) * (r + tief * .5), 1.1, .9, .35)
    for k, (a, y) in enumerate(((.1, 5.4), (.75, 11.2), (-.6, 15.0), (.25, 20.4), (2.0, 9), (3.4, 14), (4.6, 7), (-.2, 28.5), (1.1, 25), (2.9, 24.5))):  # Nischen mit Licht
        r = radius(y); w.at(math.cos(a) * r, y, math.sin(a) * r, 0, -a, 0); w.box(1.0, 3.3, 2.6, .1, 0, 0, 'quader2', .14); w.box(.5, 2.3, 1.5, .5, -.1, 0, 'dark', .08); w.box(.3, 1.9, 1.1, .68, -.1, 0, 'warm', .06); w.box(1.5, .5, 3.1, .3, 1.85, 0, 'quader', .12); [w.beam((.9, -1.05, z), (.9, .9, z), .09, .09, 'bronze', .02) for z in (-.32, 0, .32)]; moos(w, .7, 2.05, 0, .8, 1.3, .3); w.pop()
    w.at(14.4, 0, 0); w.box(3.0, 9.0, 8.0, -.8, 1.4, 0, 'quader2', .22, top=.9); mauer(w, 3.3, 8.4, -.55, -3.1, 1.25, 7, 2.1, loch=2.1); w.box(1.6, 6.0, 4.0, .05, 1.9, 0, 'dark', .1); [bruch(w, 1.1, 6.1, .85, .95, 1.9, s * 2.35, 'quader2', 0, 0, 0, 4, .2) for s in (-1, 1)]; [w.beam((1.02, -1.0, z), (1.02, 4.7, z), .1, .1, 'bronze', .02) for z in (-1.5, -.9, -.3, .3, .9, 1.5)]; [w.beam((1.06, yy, -1.9), (1.06, yy, 1.9), .12, .12, 'bronze', .02) for yy in (.2, 2.2, 4.1)]; bruch(w, 3.8, 1.3, 9.2, -.4, 6.3, 0, 'quader2', 0, 0, 0, 5, .3); spirale(w, Matrix.Translation((1.35, 8.9, 0)) @ Euler((0, PI / 2, 0)).to_matrix().to_4x4(), 2.0, dick=.28); bruch(w, 2.6, 4.6, 5.0, -.3, 8.9, 0, 'quader', 0, 0, 0, 7, .25)
    for i in range(7):  # Stufen aus je drei, vier Steinen, in der Mitte ausgetreten
        L = 7.4 + i * .8; z = -L / 2; E = random.Random(311 + i)
        while z < L / 2 - .4: b = min(E.uniform(1.6, 2.9), L / 2 - z); bruch(w, 1.5, 1.0, b - .04, 1.6 + i * 1.25, -.2 - i * .72 - .1 * math.exp(-((z + b / 2) / 1.8) ** 2), z + b / 2, ('quader', 'quader2')[E.randrange(2)], 0, 0, 0, 3, .16); z += b
    for s in (-1, 1): ampel(w, 2.4, 3.6, s * 2.7, 1.7, 1.5); w.beam((.4, 6.0, s * 2.7), (2.9, 6.2, s * 2.7), .2, .2, 'bronze', .04)
    w.pop()
    for k in range(13):  # Kranz aus Zinken, an denen das Wasser austrat
        a = k * 2 * PI / 13; h = 7.5 * (1 if k not in (3, 4, 9) else .42); r = radius(42) - .3; c, s = math.cos(a), math.sin(a); w.loft([[(c * (r + d) - s * z, yy, s * (r + d) + c * z) for d, z in ngon(.8 * e, 1.0 * e, 10, 3)] for yy, r, e in ((42, r, 1), (42 + h * .5, r + .9, .86), (42 + h * .85, r + .5, .62), (42 + h, r - .4, .34))], ('quader', 'quader2')[k % 2], 0, .08)
    for k in range(12):  # Wurzeln vom Kranz bis in den Boden
        a = R.uniform(0, 2 * PI); pts = []; y = R.uniform(30, 45)
        while y > -5: r = radius(y) + (.5 if y > 1 else 1.6); pts.append((math.cos(a) * r, y, math.sin(a) * r)); a += R.uniform(-.16, .2); y -= R.uniform(3, 5)
        ranke(w, pts, .28, .95 * R.uniform(.7, 1.25), ('wurzel', 'wurzel2')[k % 2], 10, .3)
    for k in range(26): a = R.uniform(0, 2 * PI); y = R.uniform(6, 41); r = radius(y) + 1.6; lianen(w, (math.cos(a) * r, y, math.sin(a) * r), (math.cos(a + .2) * r, y, math.sin(a + .2) * r), 3, 2.5, 9)
    for k in range(9): a = R.uniform(.5, 5.8); d = R.uniform(17, 23); bruch(w, R.uniform(1.6, 3), R.uniform(1.2, 2.2), R.uniform(1.6, 3), math.cos(a) * d, R.uniform(-.5, .4), math.sin(a) * d, ('quader', 'quader2')[k % 2], R.uniform(-.3, .3), R.uniform(0, 3), R.uniform(-.3, .3), 7, .45, .05)
    return w


def wurzeltor():
    """Tor der Flussleute, eine Haelfte: fuenf lebende Wurzelstraenge, ueber Jahrzehnte zu einem Bogen geflochten, der 30 m weit ueber die Bahn greift. Darunter haengen Lichter."""
    w = Work(1223); R = w.r
    for k, (r, y, h) in enumerate(((6.4, -8, 8.6), (5.4, .5, 1.5), (4.5, 1.9, 1.3))): quaderring(w, y, h, r, r - .6, .3 * k, .3 * k + 2 * PI, k, breit=3.2)
    moos(w, 1.2, 3.2, 1.5, 2.4, 1.8, .4); line = bogen((0, 2.4, 0), (-9, 15, 0), (-3, 33, 0), (12, 33.5, 0), 15) + bogen((12, 33.5, 0), (20, 33.6, 0), (27, 30, 0), (33, 23.5, 0), 11)[1:]; N = len(line) - 1
    for k in range(5):
        pts = []
        for i, p in enumerate(line): q = i / N; d = (line[min(N, i + 1)] - line[max(0, i - 1)]).normalized(); u = V((0, 0, 1)).cross(d).normalized(); a = k * 2 * PI / 5 + q * 7.5; r = 1.75 * (1 - q) ** .7 + .32; pts.append(p + u * math.cos(a) * r + V((0, 0, 1)) * math.sin(a) * r * 1.25)
        ranke(w, pts, 1.22, .2, ('wurzel', 'wurzel2', 'wurzel')[k % 3], 13, .1, .1)
        a = k * 2 * PI / 5; ranke(w, [pts[0], (math.cos(a) * 4.4, 3.2, math.sin(a) * 4.4), (math.cos(a + .2) * 7.4, .8, math.sin(a + .2) * 7.4), (math.cos(a + .3) * 11, -2.4, math.sin(a + .3) * 11)], 1.15, .35, 'wurzel', 11, .2)
    for i in range(2, N - 1, 3):  # Bronzeschellen halten die Straenge
        p = line[i]; q = i / N; d = (line[i + 1] - line[i - 1]).normalized(); r = 1.75 * (1 - q) ** .7 + .32 + 1.1 * (1 - q) + .28; put(w, w.lathe([(r, -.3), (r * 1.06, -.24), (r * 1.06, .24), (r, .3)], 'bronze', 26), p, V((0, 1, 0)).rotation_difference(d).to_matrix().to_4x4() @ Matrix.Diagonal((1, 1, 1.18, 1)))
    for i in range(14, N): ampel(w, line[i].x, line[i].y - 3.0 - 1.5 * math.sin(i * 1.7) ** 2, (.7 if i % 2 else -.7), 1.5, 1.4)
    lianen(w, line[9] + V((0, -1.5, 0)), line[15] + V((0, -1.2, 0)), 24, 3, 9.5); lianen(w, line[15] + V((0, -1, 0)), line[N] + V((0, -.4, 0)), 22, 1.5, 4.2)
    for i in (5, 8, 11, 14, 17, 20): moos(w, line[i].x - .2, line[i].y + 1.5 * (1 - i / N) + .7, 0, 1.7, 1.5, .6)
    w.at(4.4, 3.2, 0, 0, 0, -.06); bruch(w, .7, 6.5, 3.1, 0, 2.6, 0, 'quader', 0, 0, 0, 8, .8, .03); spirale(w, Matrix.Translation((.4, 3.9, 0)) @ Euler((0, PI / 2, 0)).to_matrix().to_4x4(), 1.15, dick=.2); w.pop()
    w.junk(-4, 4, 4.4, 5.6, 1.9, 6, ('quader', 'quader2', 'bronze'), 1.2); return w


def quellwaechter():
    """Quellwaechter, 13 m: ein hockender Koerper aus drei runden Kalkbloecken, statt eines Gesichts die eingerollte Wasserlinie, aus der ein Baumbart waechst. In den Haenden eine Schale mit Licht."""
    w = Work(1249); R = w.r; form = lambda rx, rz, pw=2.6: ngon(rx, rz, 30, pw)
    quaderring(w, -8, 8.4, 5.4, 4.6, 0, 2 * PI, 1, breit=3.4); quaderring(w, .4, 1.0, 4.7, 4, .4, .4 + 2 * PI, 2, breit=3)
    for secs, m in (([(1.3, 3.6, 4.1), (2.4, 4.0, 4.5), (4.3, 3.8, 4.2), (5.6, 3.0, 3.4)], 'quader'), ([(5.3, 2.9, 3.3), (6.4, 3.0, 3.6), (7.6, 2.7, 3.2), (8.3, 2.1, 2.5)], 'quader2'), ([(8.1, 2.0, 2.3), (9.0, 2.6, 2.7), (11.0, 2.8, 2.8), (12.4, 2.2, 2.3), (13.0, 1.0, 1.2)], 'quader')): findling(w, secs, m, -.3)
    spirale(w, Matrix.Translation((2.45, 10.6, 0)) @ Euler((0, PI / 2, 0)).to_matrix().to_4x4(), 1.95, .2, 3.1, 'quader2', .3)
    for s in (-1, 1):
        w.loft(quer(bogen((.4, 7.2, s * 3.1), (2.2, 6.2, s * 4.6), (4.4, 4.6, s * 3.6), (5.0, 4.3, s * 1.5), 9), lambda q: 1.0 - .35 * q, lambda q: 1.1 - .4 * q, 14, 2.4, V((1, 0, 0))), 'quader', 0, .08); w.loft([[(2.4 + x, y, s * 2.6 + z) for x, z in form(a, b)] for y, a, b in ((1.2, 2.1, 1.4), (2.0, 2.2, 1.5), (3.0, 1.6, 1.1), (3.4, .7, .5))], 'quader2', 0, .1); ranke(w, [(-.6, 12.4, s * 1.4), (-1.8, 9.4, s * 3.0), (-1.4, 5.4, s * 4.3), (-2.6, 1.6, s * 4.8), (-4.4, -2, s * 6.4)], .3, .62, 'wurzel', 9, .25)
    put(w, w.lathe([(.4, 0), (1.5, .25), (2.0, .95), (1.86, .95), (1.4, .5), (0, .42)], 'bronze', 34), (5.2, 4.4, 0)); put(w, w.lathe([(1.5, .55), (1.2, .85), (.5, 1.0), (0, 1.02)], 'warm', 22), (5.2, 4.4, 0))
    for k in range(17): z = -1.7 + 3.4 * k / 16; h = 3.2 - 1.5 * abs(z) + R.uniform(-.4, .5); w.tube([(2.35, 9.2, z), (2.75, 8.3, z * 1.04), (2.85, 9.2 - h, z * .9)], [.17, .12, .03], ('moos', 'wurzel2')[k % 3 == 0], 6)
    moos(w, -.4, 12.95, 0, 1.6, 1.7, .5); moos(w, -1.6, 8.1, 1.5, 1.5, 1.2, .4); moos(w, 1.6, 3.35, -2.5, .9, .7, .25); moos(w, -2, 1.5, -3, 1.6, 1.1, .3); lianen(w, (-1.4, 12.2, -1.6), (-1.6, 12.0, 1.8), 9, 2, 6); return w


def pfahlhaus():
    """Pfahlhaus, 15 m: Plattform auf krummen Pfaehlen, runder Raum aus Flechtwand, darueber ein Dach aus ueberlappenden Schalen. Steg, Leiter, Wasserfaesser, Empfaenger."""
    w = Work(1277); R = w.r; Y = 5.6
    for k in range(9): a = k * 2 * PI / 9; c, s = math.cos(a), math.sin(a); ranke(w, [(c * 6.6 * 1.16, -8, s * 6.0 * 1.16), (c * 6.6 * 1.02, -1, s * 6.0), (c * 6.0, 3, s * 5.6), (c * 5.9, Y - .2, s * 5.4)], .42, .33, 'bleich', 10, .12, .07); b = a + 2 * PI / 9; w.beam((c * 6.5, .4, s * 5.9), (math.cos(b) * 5.9, Y - .8, math.sin(b) * 5.4), .17, .17, 'bohle', .03); put(w, w.lathe([(.46, 0), (.5, .1), (.5, .34), (.46, .44)], 'bronze', 14), (c * 6.0, 2.6, s * 5.6))
    for i in range(27): x = -7.3 + .56 * i; L = math.sqrt(max(0, 1 - (x / 7.9) ** 2)) * 7.0 + R.uniform(-.25, .3); w.box(.5, .2, 2 * L, x, Y, R.uniform(-.1, .1), ('bohle', 'bleich', 'wurzel2')[i % 3], .03)
    for x in (-4.4, 0, 4.4): w.beam((x, Y - .32, -6.1), (x, Y - .32, 6.1), .4, .42, 'bohle', .05)
    prof = lambda a, y: (4.3 * (1 + .03 * math.cos(a * 9))) * (1 + .1 * math.sin(PI * y)); n = 26
    for i in range(n):  # Flechtwand in Feldern, dazwischen Rippen und Fenster
        a, b = i * 2 * PI / n, (i + 1) * 2 * PI / n; offen = i in (0, 25); licht = i in (4, 5, 9, 14, 20, 21)
        if not offen: w.loft([[(math.cos(q) * r, Y + .1 + 3.7 * t, math.sin(q) * r) for q, r in ((a, prof(a, t)), (b, prof(b, t)), (b, prof(b, t) - .22), (a, prof(a, t) - .22))] for t in (0, .35, .7, 1)], 'geflecht' if not licht else 'bohle', 0, 0)
        if licht: m = (a + b) / 2; w.box(.12, 1.5, .74, math.cos(m) * 4.68, Y + 2.1, math.sin(m) * 4.68, 'warm', .03, 0, -m); [w.beam((math.cos(m) * 4.78 - math.sin(m) * z, Y + 1.3, math.sin(m) * 4.78 + math.cos(m) * z), (math.cos(m) * 4.78 - math.sin(m) * z, Y + 2.9, math.sin(m) * 4.78 + math.cos(m) * z), .06, .06, 'bronze', .01) for z in (-.22, 0, .22)]
        w.tube([(math.cos(a) * (prof(a, t) + .08), Y + .1 + 3.8 * t, math.sin(a) * (prof(a, t) + .08)) for t in (0, .3, .6, 1)], .1, 'bleich', 7)
    for y in (.5, 1.4, 2.9, 3.7): w.tube([(math.cos(a) * (prof(a, y / 3.8) + .16), Y + y, math.sin(a) * (prof(a, y / 3.8) + .16)) for a in (i * 2 * PI / 40 for i in range(3, 38))], .055, 'wurzel2', 6)
    for ring, (r0, y0, r1, y1, m) in enumerate(((6.6, 3.5, 3.4, 6.3, 17), (4.6, 5.4, 1.7, 8.0, 13), (2.6, 7.2, .3, 9.3, 9))):  # Schalendach, jede Schale gewoelbt und etwas verdreht
        for k in range(m):
            a = (k + .5 * ring) * 2 * PI / m; wide = r0 * 2 * PI / m * .66; w.at(0, Y, 0, 0, -a + R.uniform(-.03, .03), 0); secs = []
            for t in (0, .12, .35, .65, .9, 1): r, y = r0 + (r1 - r0) * t, y0 + (y1 - y0) * t ** .82; b = wide * (.62 + .5 * math.sin(PI * min(1, t * .8 + .24))) * (1 - .55 * t); secs.append([(r, y + .3 * (1 - (u / 4) ** 2) + d, b * u / 4) for u in range(-4, 5) for d in (0,)] + [(r - .06, y + .3 * (1 - (u / 4) ** 2) - .13, b * u / 4) for u in range(4, -5, -1)])
            w.loft(secs, ('schale', 'schale2', 'schale')[(k + ring) % 3], 0, 0); w.pop()
    put(w, w.lathe([(.5, 0), (.62, .2), (.4, .6), (.14, 1.1), (.1, 3.1), (0, 3.2)], 'bronze', 16), (0, Y + 9.1, 0)); put(w, w.lathe([(0, 0), (1.0, .22), (1.5, .66), (1.4, .68), (.9, .34), (0, .14)], 'hull2', 26), (.2, Y + 11.4, 0), Euler((0, 0, -1.0)).to_matrix().to_4x4())
    for k in range(17): a = .55 + k * (2 * PI - 1.1) / 16; c, s = math.cos(a) * 7.2, math.sin(a) * 6.6; w.beam((c, Y, s), (c, Y + 1.15, s), .13, .13, 'bleich', .02); b = a + (2 * PI - 1.1) / 16; [w.rope((c, Y + h, s), (math.cos(b) * 7.2, Y + h, math.sin(b) * 6.6), .08, .04, 'wurzel2', 5) for h in (.6, 1.05) if k < 16]
    for i in range(11): w.box(.42, .16, 2.3, 7.7 + i * .5, Y - .1 - i * .44, 0, ('bohle', 'bleich')[i % 2], .03)
    for s in (-1.1, 1.1): w.beam((7.4, Y, s), (12.9, Y - 4.9, s), .2, .24, 'bohle', .04); ampel(w, 6.4, Y + 2.9, s * 2.5, 1.2, .8); w.beam((4.4, Y + 3.7, s * 2.3), (6.7, Y + 3.8, s * 2.5), .12, .12, 'bleich', .02)
    for x, z, h in ((-5.6, 3.0, 1.5), (-5.0, 4.2, 1.2), (-6.4, 1.9, 1.1)): put(w, w.lathe([(.55, 0), (.7, .25 * h), (.7, .75 * h), (.55, h), (.48, h), (.46, h - .12), (0, h - .12)], 'bohle', 18), (x, Y + .1, z)); [put(w, w.lathe([(.71, 0), (.73, .03), (.73, .1), (.71, .13)], 'bronze', 18), (x, Y + .1 + h * q, z)) for q in (.22, .68)]
    w.junk(-3, 2, -6.2, -5.0, Y + .1, 6, ('bohle', 'teal', 'bronze'), .8); lianen(w, (-5, Y - .3, -5), (5, Y - .3, -5.6), 9, 1, 3.6); lianen(w, (-6, Y - .3, 3.6), (3, Y - .3, 6), 9, 1, 3.6); return w


def schoepfwerk():
    """Schoepfwerk, Gestell: zwei Boecke aus krummem Holz tragen die Achse, daneben Kasten mit Generator, Rinne und Fass. Das Rad (schoepfrad) dreht sich eigenstaendig bei y = 6.5."""
    w = Work(1301); R = w.r
    for s in (-1, 1):
        for x in (-5.6, 5.6): ranke(w, [(x, -8, s * 3.4), (x * .78, -.5, s * 3.1), (x * .4, 3.6, s * 2.7), (0, 7.4, s * 2.5)], .52, .34, 'bleich', 11, .1, .06)
        for y, x in ((1.0, 4.3), (3.4, 2.5)): w.beam((-x, y, s * 3.0), (x, y, s * 3.0), .26, .3, 'bohle', .05)
        put(w, w.lathe([(.3, -.5), (.95, -.5), (.95, .5), (.3, .5)], 'bronze', 28), (0, 6.5, s * 2.6), UPX); nieten(w, (-.5, 7.1, s * 3.1), (.5, 7.1, s * 3.1), 3, .1)
    w.box(3.2, 3.0, 2.6, 1.4, 6.2, 4.7, 'hull2', .14); w.box(2.6, .3, 2.9, 1.4, 7.9, 4.7, 'schale', .08); [w.box(.12, .3, 2.0, 3.02, 5.4 + .5 * i, 4.7, 'iron', .03) for i in range(4)]; w.box(.1, .5, .8, 3.05, 7.2, 4.7, 'warm', .02); w.tube([(1.4, 4.7, 5.4), (1.6, 2, 6.0), (3.4, -.4, 6.4), (6, -2.2, 6.2)], .2, 'rubber', 10); w.beam((0, 4.6, 3.6), (0, 4.6, 6.2), .3, .3, 'bohle', .05); w.beam((2.8, 4.6, 3.6), (2.8, 4.6, 6.2), .3, .3, 'bohle', .05); [w.beam((x, -5, 5.9), (x, 4.5, 5.9), .34, .34, 'bleich', .06) for x in (0, 2.8)]
    for i in range(12): x = -2.5 - i * 1.05; w.box(1.0, .16, 1.5, x, 12.4 - .09 * i, -1.6, 'bohle', .03); [w.box(1.0, .6, .14, x, 12.7 - .09 * i, -1.6 + q * .72, ('bohle', 'bleich')[i % 2], .03) for q in (-1, 1)]
    for x in (-4.4, -9.4, -14): w.beam((x, -8, -2.5), (x * .99, 12.0, -1.8), .34, .34, 'bleich', .06); w.beam((x, -8, -.7), (x * .99, 12.0, -1.4), .34, .34, 'bleich', .06); w.beam((x, 5, -2.2), (x, 5, -1.0), .16, .2, 'bohle', .03)
    ampel(w, 3.4, 5.2, 3.6, 1.3, 1.0); lianen(w, (-3, 12.1, -1.6), (-13, 11.3, -1.6), 16, .8, 4.0); moos(w, 1.4, 8.05, 4.7, 1.2, 1.2, .25); return w


def schoepfrad():
    """Das Rad dazu, 13 m, Achse laengs z, Mitte im Ursprung: zwei Reifen, zwoelf Speichen, 24 Schalen als Eimer."""
    w = Work(1303); r = 6.4
    for z in (-1.15, 1.15):
        put(w, w.lathe([(r - .5, -.12), (r, -.12), (r, .12), (r - .5, .12), (r - .5, -.12)], 'bohle', 72), (0, 0, z), UPX); put(w, w.lathe([(r + .01, -.05), (r + .06, -.05), (r + .06, .05), (r + .01, .05)], 'bronze', 72), (0, 0, z), UPX); put(w, w.lathe([(3.3, -.09), (3.55, -.09), (3.55, .09), (3.3, .09), (3.3, -.09)], 'bleich', 48), (0, 0, z), UPX)
        for k in range(12): a = k * PI / 6; w.beam((math.cos(a) * .7, math.sin(a) * .7, z * 1.05), (math.cos(a) * (r - .3), math.sin(a) * (r - .3), z), .24, .2, ('bleich', 'bohle')[k % 2], .04)
    put(w, w.lathe([(0, -2.9), (.42, -2.9), (.42, -1.5), (.95, -1.4), (.95, 1.4), (.42, 1.5), (.42, 2.9), (0, 2.9)], 'bronze', 26), (0, 0, 0), UPX)
    for k in range(24):
        a = k * PI / 12; c, s = math.cos(a), math.sin(a); m = Matrix(((c, -s, 0, c * (r - .1)), (s, c, 0, s * (r - .1)), (0, 0, 1, 0), (0, 0, 0, 1)))
        w.m.append(w.m[-1] @ m); w.loft([[(-.35 + 1.15 * math.sin(q) * e, -.5 + .95 * (1 - math.cos(q)) * e, z) for q in (0, .5, 1.0, 1.5)] + [(-.35 + 1.05 * math.sin(q) * e - .06, -.4 + .9 * (1 - math.cos(q)) * e, z) for q in (1.5, 1.0, .5, 0)] for z, e in ((-1.3, 1), (-.4, 1.06), (.4, 1.06), (1.3, 1))], ('schale', 'schale2')[k % 2], 0, 0); w.pop()
        if k % 3 == 0: moos(w, c * (r + .5), s * (r + .5), 0, .4, .7, .25)
    return w


def stufenruine():
    """Ruine eines Brunnenhauses, 24 m breit (2OI neu): ausgetretene Stufen im Viertelrund, oben der Quellmund, aus dem das Wasser einmal kam, zwei Wassersaeulen. Die rechte ist gefallen, ihr Gebaelk liegt zerbrochen davor, ein Baum hat die Mitte gesprengt."""
    w = Work(1321); R = w.r; w.at(-13, 0, 0); quaderring(w, -8, 8.1, 21, 4, -.62, .62, 0, breit=2.7)
    for k in range(5): kranz(w, -.45 + k * .95, 1.02, 21 - k * 1.9, 2.5, -.62 + .03 * k, .62 - .05 * k, breit=2.1, fehlt=.03 * k, hiebe=3 + k % 2, tritt=.13)
    for k in range(7): a0, a1 = -.62 + .06 * k * (k > 2), .52 - .16 * k; kranz(w, 4.25 + k * 1.5, 1.5, 11.2 + .06 * (k % 2), 1.5, a0, a1, breit=(2.2, 1.7)[k % 2], fehlt=.04 + .04 * k, hiebe=3 + k // 2)
    w.pop()
    for k in range(5):  # die Rinne ueber die Stufen, zwei Borde und darin Moos
        x = 7.05 - 1.9 * k; y = .52 + k * .95; [bruch(w, 1.85, .34, .3, x, y + .1, s * .66, 'quader2', 0, 0, 0, 2, .3, .02) for s in (-1, 1)]; polster(w, x, y - .06, 0, .9, .4, .12)
    M = Matrix.Translation((-1.72, 7.3, 0)) @ UPX; w.m.append(w.m[-1] @ M); w.lathe([(.5, -.35), (.56, .32), (.78, .5), (1.0, .36), (1.24, .46), (1.5, .3), (1.62, .08), (1.62, -.35), (.5, -.35)], 'quader', 56, mod=lambda a, i: 1 + (.02 * math.sin(a * 9) if i in (3, 4, 5, 6) else 0)); w.lathe([(.56, -.2), (.3, -.34), (0, -.36)], 'soot', 24); w.pop()
    bruch(w, 1.3, .5, 1.5, -1.1, 6.05, 0, 'quader2', 0, 0, -.16, 3, .25); [lianen(w, (-1.5, 5.9 + 3.2 * (s > 0), s * 1.2), (-1.5, 5.9 + 3.2 * (s > 0), s * 2.6), 4, 1.2, 3.2) for s in (-1, 1)]
    for s, n in ((-1, 7), (1, 4)):
        w.box(3.4, 7.6, 3.4, 5.4, -4.1, s * 7.2, 'quader2', .16); [bruch(w, e, .42, e, 5.4, y, s * 7.2, 'quader', 0, .02 * s, 0, 4, .25) for y, e in ((-.1, 3.5), (.24, 3.0))]
        for k in range(n): letzte = s > 0 and k == n - 1; trommel(w, 1.3 - .012 * k, 1.56, Matrix.Translation((5.4 + R.uniform(-.06, .06), .45 + k * 1.58, s * 7.2 + R.uniform(-.06, .06))) @ Matrix.Rotation(R.uniform(0, 3), 4, 'Y'), ('quader', 'quader2')[k % 2], 3 + 3 * (k == n - 1), k in (2, 5), .5 if letzte else None)
        polster(w, 5.4, .42, s * 7.2 + 1.3 * s, 1.5, .7, .3)
    bruch(w, 3.3, .6, 3.3, 5.4, 11.85, -7.2, 'quader2', 0, .05, 0, 5, .4); bruch(w, 2.5, 1.0, 2.6, 5.4, 12.6, -7.2, 'quader', 0, .03, 0, 4, .3); spirale(w, Matrix.Translation((6.68, 12.6, -7.2)) @ Euler((0, PI / 2, 0)).to_matrix().to_4x4(), .42, dick=.09); bruch(w, 1.5, 1.25, 4.6, 5.4, 13.72, -6.0, 'quader', .03, .03, 0, 7, .5, .05); polster(w, 5.4, 14.3, -6.9, .7, 1.2, .35)
    bruch(w, 1.5, 1.25, 4.4, 4.2, 2.55, 3.4, 'quader', .2, .5, .34, 7, .55, .06); bruch(w, 1.4, 1.2, 2.7, 7.3, .75, 5.3, 'quader2', -.12, 1.25, .2, 8, .6, .06)  # das Gebaelk, in zwei Stuecken
    for x, z, ry, k in ((8.4, 3.0, .4, 0), (9.6, -2.4, 1.3, 1), (6.6, 10.8, 2.2, 2)): trommel(w, 1.28, 1.56, Matrix.Translation((x, .55, z)) @ Euler((PI / 2, ry, .1)).to_matrix().to_4x4(), ('quader', 'quader2')[k % 2], 6, k == 0, (None, .6, None)[k]); polster(w, x - .3, 1.55, z + .5, .7, .6, .2)
    for k in range(26):  # Schutt liegt, wo etwas fehlt: unter dem rechten Wandende und um die zerbrochene Saeule, grosse Stuecke zuerst
        g = max(.34, 1.9 * (1 - k / 26) ** 1.5); o = ((.6, 7.0), (5.6, 8.6), (6.4, 5.6))[k % 3]; d = .8 + 3.0 * R.random() ** .7; a = R.uniform(0, 2 * PI); x, z = o[0] + math.cos(a) * d, o[1] + math.sin(a) * d * .8; y = max(0, min(4, (8 - math.hypot(x + 13, z) + 13) / 1.9)) * .95 * (x < 7.5) * (abs(z) < 10.5); bruch(w, g * R.uniform(.8, 1.4), g * R.uniform(.5, .9), g * R.uniform(.7, 1.2), x, y + g * .18, z, ('quader', 'quader2')[k % 2], R.uniform(-.5, .5), R.uniform(0, 3), R.uniform(-.5, .5), 6, .5, .05)
    stamm = [(-1.6, -3, 1), (-1.4, 4, 1.2), (-2.4, 10, 2), (-1.2, 16, 1), (-2.2, 21, 0)]; ranke(w, stamm, 1.7, .5, 'wurzel', 16, .2, .08)
    for k in range(9): a = k * 2 * PI / 9 + .2; ranke(w, [(-1.5 + math.cos(a), 6 - .3 * k % 3, 1.2 + math.sin(a)), (-1.5 + math.cos(a) * 4, 4.4, 1.2 + math.sin(a) * 4), (-1.5 + math.cos(a + .2) * 7.4, 1.2, 1.2 + math.sin(a + .2) * 7.4), (-1.5 + math.cos(a + .3) * 11, -2.5, 1.2 + math.sin(a + .3) * 11)], .8, .24, ('wurzel', 'wurzel2')[k % 2], 10, .4)
    for k in range(7): a = k * .9; ranke(w, [stamm[4], (-2.2 + math.cos(a) * 3, 24 + k % 3, math.sin(a) * 3), (-2.2 + math.cos(a) * 6.4, 25 + k % 2 * 2, math.sin(a) * 6.4)], .42, .1, 'wurzel', 8, .3); moos(w, -2.2 + math.cos(a) * 6, 25.2 + k % 2 * 2, math.sin(a) * 6, 2.9, 2.6, 1.5); lianen(w, (-2.2 + math.cos(a) * 4, 25, math.sin(a) * 4), (-2.2 + math.cos(a) * 6, 25, math.sin(a) * 6), 5, 3, 9)
    for k in range(15): a = -.55 + 1.05 * (k * .618 % 1); r = 21.1 - 1.9 * (k % 5); polster(w, -13 + math.cos(a) * (r - .6), .55 + k % 5 * .95, math.sin(a) * (r - .6), 1.1, .9, .2)
    return w


def treibholz():
    """Treibholz, 15 m (2OI neu): ein Wurzelteller mit gebleichtem Stamm, quer dazu fuenf kleinere, dazwischen Aeste, Schwemmgut und Moos."""
    w = Work(1361); R = w.r; stamm(w, [(-7, 1.0, 0), (-2, 1.5, .4), (3, 1.4, -.2), (7.6, 2.6, .5)], .95, .42, 'bleich', 34)
    for k in range(17): a = k * 2 * PI / 17; ranke(w, [(-6.4, 1.0 + math.sin(a) * .5, math.cos(a) * .5), (-7.5, 1 + math.sin(a) * 1.4, math.cos(a) * 1.4), (-8.0 - R.uniform(0, .9), 1 + math.sin(a + .3) * R.uniform(1.9, 2.5), math.cos(a + .3) * R.uniform(1.9, 2.5)), (-8.2 - R.uniform(.2, 1.6), 1 + math.sin(a + .5) * R.uniform(2.6, 3.6), math.cos(a + .5) * R.uniform(2.6, 3.6))], .36, .035, ('bleich', 'wurzel2')[k % 2], 12, .25, .12)
    for k in range(5): z = R.uniform(-3, 3); x = R.uniform(-4, 5); a = R.uniform(-.7, .7); L = R.uniform(3, 5.5); stamm(w, [(x - L, .3 + .3 * (k % 2), z - a * L), (x, .9 + .2 * k, z), (x + L, .4, z + a * L)], .36, .17, ('bleich', 'bohle', 'wurzel2')[k % 3], 20)
    for k in range(6): a = .5 + k * 1.3; x = -3 + 1.8 * k; ranke(w, [(x, 1.5, 0), (x + .5, 2.9, math.cos(a) * 1.1), (x + 1.3, 4.0, math.cos(a) * 1.9), (x + 1.6, 4.7, math.cos(a) * 2.9)], .2, .02, 'bleich', 10, .2, .14)
    for k in range(24): x = R.uniform(-6, 6); z = R.uniform(-3.4, 3.4); a = R.uniform(0, PI); L = R.uniform(.5, 1.7); y = R.uniform(.05, .5); w.tube([(x - math.cos(a) * L, y, z - math.sin(a) * L), (x, y + R.uniform(0, .3), z), (x + math.cos(a) * L, y + R.uniform(-.1, .3), z + math.sin(a) * L)], [.05, .065, .03], ('bleich', 'wurzel2', 'bohle')[k % 3], 7)
    polster(w, -1, 2.25, .3, 1.5, .7, .24); polster(w, 4, 1.75, -.2, 1.1, .5, .2); polster(w, -4.6, 1.95, .2, .8, .5, .2); return w


def uferwrack():
    """Ein Triebwerk, das der Fluss angespuelt hat, 13 m: offener Kranz aus sieben Rippen, gerissene Schale, Welle mit Schaufeln. Wurzeln halten es fest, im Lufteinlass brueten Voegel."""
    w = Work(1381); R = w.r; w.at(0, 1.7, 0, .12, .25, .16)
    for i, x in enumerate((-6, -4.2, -2.1, .2, 2.5, 4.4, 6)): r = (2.2, 2.7, 2.9, 2.8, 2.5, 2.0, 1.5)[i]; put(w, w.lathe([(r, -.14), (r + .16, -.14), (r + .16, .14), (r, .14), (r, -.14)], ('steel', 'iron')[i % 2], 40, 0, 2 * PI if i not in (2, 4) else 4.6), (x, 0, 0), SIDE)
    for k in range(9):  # Schalenreste zwischen den Rippen
        a = .4 + k * .62; x0, x1 = (-6, -2.1) if k % 3 else (-2.1, 4.4); r0, r1 = (2.36, 3.06) if k % 3 else (3.06, 2.16); n = 6; w.loft([[(x, math.cos(a + .5 * j / n) * r, math.sin(a + .5 * j / n) * r) for j in range(n + 1)] + [(x, math.cos(a + .5 * j / n) * (r - .09), math.sin(a + .5 * j / n) * (r - .09)) for j in range(n, -1, -1)] for x, r in ((x0, r0), ((x0 + x1) / 2, (r0 + r1) / 2 + .06), (x1 - R.uniform(0, .9), r1))], ('teal', 'ochre', 'hull')[k % 3], 0, .02)
    w.tube([(-6.4, 0, 0), (6.6, 0, 0)], .42, 'steel', 16)
    for x, r, n in ((-5.4, 2.2, 17), (-3.2, 2.4, 19), (3.4, 1.7, 15)):
        for k in range(n): a = k * 2 * PI / n; w.at(x, 0, 0, a, 0, 0); w.slab([(-.2, .4), (.2, .4), (.34, r), (-.02, r)], .05, 'steel', .01, Euler((0, .7, 0)).to_matrix().to_4x4()) if (k + n) % 6 else None; w.pop()
    for z, y in ((1.2, 2.4), (-1.6, 2.0)): w.tube([(-5.6, y, z), (-2, y + .7, z * 1.2), (1.6, y + .5, z * 1.3), (4.6, y - .2, z)], .13, 'kupfer', 9)
    w.pop()
    for k in range(9): x = -5.5 + k * 1.4; s = 1 if k % 2 else -1; ranke(w, [(x - 1, -1.6, s * 5), (x, .8, s * 3.4), (x + .5, 4.6, s * 1.3), (x + 1.3, 4.6, -s * 1.4), (x + 1.7, 1.2, -s * 3.6), (x + 2.2, -1.8, -s * 5.4)], .36, .2, ('wurzel', 'wurzel2')[k % 2], 9, .3)
    for k in range(6): moos(w, -5 + 2 * k, 4.7 - .2 * abs(k - 2), R.uniform(-.8, .8), 1.2, 1.0, .35)
    lianen(w, (-5, 4.4, 1.5), (5, 4.0, 1.4), 12, 1, 3); put(w, w.lathe([(.3, 0), (.95, .15), (1.1, .5), (.9, .42), (.4, .2), (0, .16)], 'geflecht', 20), (-6.9, 3.0, .4)); w.junk(-5, 6, 3.6, 5.2, -.4, 6, ('steel', 'teal', 'rust'), 1.1); return w


def wurzelbogen():
    """Gurt der Stollen am Fluss: vier Wurzelstraenge umschlingen das Gewoelbe, Bronzeklammern halten sie, in den Kehlen Lichter. Masse: halbe Breite 28, Hoehe 26."""
    w = Work(1409); R = w.r; g = gewoelbe(28, 26, 54); N = len(g) - 1
    for k in range(4): a0 = k * PI / 2; ranke(w, [p + n * (.62 + .5 * math.cos(a0 + i * .34)) + V((0, 0, .95 * math.sin(a0 + i * .34))) for i, (p, n) in enumerate(g)], .62 - .07 * k, .56, ('wurzel', 'wurzel2', 'wurzel')[k % 3], 11, .07, .13)
    for i in range(4, N - 3, 7): p, n = g[i]; d = (g[i + 1][0] - g[i - 1][0]).normalized(); put(w, w.lathe([(1.32, -.2), (1.42, -.14), (1.42, .14), (1.32, .2)], 'bronze', 24), p + n * .62, V((0, 1, 0)).rotation_difference(d).to_matrix().to_4x4())
    for i in (13, 20, 27, 34, 41): p, n = g[i]; ampel(w, p.x + n.x * .4, p.y - 2.6, 0, 1.6, 1.3)
    for s in (0, N):
        p = g[s][0]; w.box(4.2, 4.6, 5.0, p.x, -1.9, 0, 'quader2', .2); w.box(3.6, 1.2, 4.2, p.x, .9, 0, 'quader', .16); moos(w, p.x - math.copysign(.6, p.x), 1.5, .8, 1.2, 1.4, .3)
        for k in range(5): z = -1.8 + k * .9; ranke(w, [(p.x, 2.6, z * .5), (p.x - math.copysign(1.4, p.x), 1.4, z), (p.x - math.copysign(2.3, p.x), -.3, z * 1.5)], .5, .2, 'wurzel', 9, .15)
    for a, b in ((8, 17), (17, 26), (28, 37), (37, 46)): lianen(w, g[a][0], g[b][0], 9, .9, 3.4)
    return w


def kalksaeule():
    """Tropfsteinsaeule, 27 m: Wuchsringe, Fahnen und kleine Becken am Fuss."""
    w = Work(1423); R = w.r; prof = []; y = -2
    while y < 27: t = y / 27; r = 2.1 * (1 - .52 * math.sin(PI * max(0, min(1, t)))) + 1.5 * math.exp(-max(0, y) / 2.2) + 1.3 * math.exp(-(27 - y) / 2.6); prof.append((r * (1 + .07 * math.sin(y * 3.1) + .05 * math.sin(y * 1.3 + 2)), y)); y += .42
    w.lathe(prof, 'quader', 46, mod=lambda a, i: 1 + .09 * math.cos(a * 5 + i * .05) + .045 * math.cos(a * 13 - i * .08) + .025 * math.sin(a * 23))
    for k in range(15): a = k * 2 * PI / 15 + R.uniform(-.1, .1); r = R.uniform(2.3, 3.5); h = R.uniform(1.2, 4.6); put(w, w.lathe([(.5, -1), (.44, 0), (.36, h * .4), (.2, h * .8), (.05, h), (0, h + .04)], ('quader', 'quader2')[k % 2], 14, mod=lambda a, i: 1 + .08 * math.cos(a * 4 + i)), (math.cos(a) * r, 0, math.sin(a) * r))
    for k in range(21): a = R.uniform(0, 2 * PI); r = R.uniform(1.6, 3.4); h = R.uniform(1, 5.4); put(w, w.lathe([(.34, 1), (.3, 0), (.2, -h * .5), (.07, -h * .9), (0, -h)], 'quader', 11), (math.cos(a) * r, 25.8, math.sin(a) * r))
    return w


def tropffeld():
    """Feld aus Tropfsteinen fuer die Decke, haengt von y = 0 nach unten."""
    w = Work(1427); R = w.r
    for k in range(34): a = R.uniform(0, 2 * PI); d = 3.6 * math.sqrt(R.random()); h = R.uniform(1.0, 6.4) * (1 - .1 * d); r = .16 + h * .062; put(w, w.lathe([(r * 1.9, .9), (r * 1.25, .1), (r, -.3), (r * .72, -h * .4), (r * .4, -h * .75), (r * .12, -h * .97), (0, -h)], ('quader', 'quader2', 'quader')[k % 3], 13, mod=lambda a, i: 1 + .07 * math.cos(a * 3 + i * 1.3)), (math.cos(a) * d, 0, math.sin(a) * d))
    lianen(w, (-2.4, 0, -1), (2.4, 0, 1), 7, 2, 7); return w


def wurzelvorhang():
    """Wurzelvorhang an der Hoehlenwand, 9 m breit, haengt von y = 0 zwoelf Meter herab, +x zeigt in die Hoehle."""
    w = Work(1433); R = w.r
    for k in range(38):
        z = -4.5 + 9 * k / 37 + R.uniform(-.2, .2); h = (12 - 5.5 * abs(z / 4.5) ** 1.6) * R.uniform(.6, 1.05); x = R.uniform(-.5, .7); r = R.uniform(.05, .2) * (1.7 if k % 7 == 0 else 1)
        ranke(w, [(x - 1.4, .8, z * 1.05), (x, -.6, z), (x + .25 * math.sin(k), -h * .45, z + R.uniform(-.3, .3)), (x + .2 * math.cos(k), -h * .8, z + R.uniform(-.4, .4)), (x + .1, -h, z + R.uniform(-.3, .3))], r, .02, ('wurzel', 'wurzel2', 'wurzel', 'moos')[k % 4], 7, .08)
    for k in range(7): moos(w, -.3, .5 - .2 * abs(k - 3), -3.6 + 1.2 * k, .9, .9, .5)
    return w


def leuchtpilze():
    """Leuchtpilze, bis 2,7 m (2OI neu): elf Huete auf krummen Stielen mit Ring und Knolle, darunter Lamellen, dazwischen Brut. Ein geborstener Quader haelt sie."""
    w = Work(1439); R = w.r; bruch(w, 3.1, 1.9, 2.5, 0, -.5, 0, 'quader2', 0, .3, .05, 9, .5, .07); bruch(w, 1.3, .9, 1.1, 1.5, -.25, -1.0, 'quader', .2, 1.1, .15, 6, .4, .06); polster(w, -.1, .4, 0, 1.45, 1.1, .26); polster(w, 1.4, .1, -.9, .7, .6, .2); polster(w, -1.5, -.1, .8, .8, .7, .22)
    for k in range(11):
        a = k * 2.4; d = .3 + .17 * k; h = 2.5 - .17 * k + R.uniform(-.2, .2); r = .84 - .05 * k; x, z = math.cos(a) * d, math.sin(a) * d; q = V((x + R.uniform(-.3, .3), .5 + h, z + R.uniform(-.3, .3))); u = V((x, -.8 if k > 5 else .15, z)); o = V((R.uniform(-.22, .22), 0, R.uniform(-.22, .22))); t = Euler((R.uniform(-.2, .2), 0, R.uniform(-.2, .2))).to_matrix().to_4x4()
        mitte = lambda v: u.lerp(q, v) + o * math.sin(v * PI); dick = .155 - .0075 * k; w.tube([mitte(v / 10) for v in range(0, 11)], [dick * (1.55 - 1.15 * min(1, v / 3.5) + .1 * math.sin(v * 1.7 + k) + .3 * max(0, v / 10 - .8) * 5 * .6) for v in range(11)], 'stiel', 10); p = mitte(.74); b = dick
        put(w, w.lathe([(b * .2, .06), (b * .75, .01), (b * 1.35, -.05), (b * 1.85, -.14), (b * 1.76, -.16), (b * 1.15, -.1), (b * .5, -.07), (b * .2, -.05), (b * .2, .06)], 'stiel', 24, mod=lambda a, i: 1 + (.1 * math.sin(a * 7 + i * .4) if 2 <= i <= 5 else 0)), p, t); pilzhut(w, q, t, r, ('hut2', 'hut')[k % 2], 32 - k)
    for k in range(9): a = k * 1.9 + .6; d = .5 + .18 * k; h = R.uniform(.25, .6); r = R.uniform(.09, .17); q = V((math.cos(a) * d, .45 + h - .07 * k, math.sin(a) * d)); w.tube([(q.x + .05, q.y - h - .4, q.z), (q.x, q.y - h * .4, q.z + .03), q], [r * .45, r * .3, r * .28], 'stiel', 6); w.lathe([(r * .9, -.1 * r), (r, .05 * r), (r * .8, .4 * r), (r * .4, .66 * r), (0, .72 * r)], ('hut', 'hut2')[k % 2], 14).matrix_world = w.m[-1] @ Matrix.Translation(q); w.lathe([(.1 * r, 0), (r * .9, -.1 * r), (r * .9, .02 * r), (.1 * r, .1 * r), (.1 * r, 0)], 'lamelle', 14).matrix_world = w.m[-1] @ Matrix.Translation(q)
    return w


def seilmast():
    """Mast fuer Lichterleinen, 15 m: ein gewachsener Stamm mit Bronzeschuh und Gabel, an der Spitze eine Kapsel."""
    w = Work(1447); quaderring(w, -7, 7.6, 1.9, 1.7, 0, 2 * PI, 1, breit=2.2); ranke(w, [(0, -2, 0), (.2, 3, .1), (-.2, 7, 0), (.3, 11, -.1), (.8, 14.8, 0)], .5, .2, 'bleich', 13, .05, .07); ranke(w, [(.1, 10, 0), (-.7, 12.2, .2), (-1.2, 14.2, .1)], .24, .1, 'bleich', 9, .05); put(w, w.lathe([(.62, 0), (.68, .15), (.62, 1.2), (.56, 1.3)], 'bronze', 20), (0, .6, 0)); [put(w, w.lathe([(.42 - .02 * k, 0), (.47 - .02 * k, .05), (.47 - .02 * k, .22), (.42 - .02 * k, .27)], 'bronze', 16), (.1 * (k % 2), 4.6 + 2.6 * k, 0)) for k in range(4)]
    ampel(w, -1.2, 12.6, .1, 1.5, 1.1); w.beam((0, 2.4, 0), (1.3, 2.4, 0), .1, .3, 'bohle', .02); [w.beam((0, 1.6 + .55 * k, 0), (.75 if k % 2 else -.75, 1.64 + .55 * k, 0), .1, .1, 'bohle', .02) for k in range(14)]; lianen(w, (.4, 14.4, 0), (-.9, 13.6, 0), 6, 1.5, 5); moos(w, .4, .55, .6, 1.0, .8, .25); return w


def flusslaterne():
    """Wegleuchte, 3,6 m: gebogener Stab in einem Quader, daran eine Samenkapsel mit Licht."""
    w = Work(1451); w.box(1.2, 1.9, 1.1, 0, -.45, 0, 'quader', .12, top=.86); ranke(w, [(0, .2, 0), (-.25, 1.6, 0), (.05, 3.0, 0), (.8, 3.5, 0), (1.15, 3.2, 0)], .15, .06, 'bleich', 10, .02, .05); put(w, w.lathe([(.2, 0), (.24, .06), (.24, .3), (.2, .36)], 'bronze', 14), (-.03, .5, 0)); ampel(w, 1.12, 2.45, 0, 1.0, .75); moos(w, -.1, .45, .2, .45, .4, .16); lianen(w, (.1, 3.0, 0), (.8, 3.45, 0), 3, .4, 1.1); return w


def weiser_jungle():
    """Kurvenweiser am Dschungelfluss, 15 m breit, zeigt nach +x, Front +z, Fuss bis -9 m: acht Blattklingen aus Schale und Bronze an einem Wurzelstrang, jede folgt der Wasserlinie in die Kurve. Lichtadern laufen zur Spitze."""
    w = Work(1459); R = w.r; w.at(-5.6, 0, 0); quaderring(w, -9, 9.4, 2.7, 2.4, 0, 2 * PI, 1, breit=2.6); quaderring(w, .4, .9, 2.2, 1.9, .4, .4 + 2 * PI, 2, breit=2.3); moos(w, .7, 1.2, .8, 1.1, .9, .3); w.pop(); stamm = bogen((-5.7, .6, 0), (-7.6, 4.0, 0), (-6.8, 8.4, 0), (-3.2, 10.9, 0), 18)
    for k in range(3): ranke(w, [p + V((math.cos(k * 2.1 + i * .5), 0, math.sin(k * 2.1 + i * .5))) * .34 for i, p in enumerate(stamm)], .4, .2, ('wurzel', 'wurzel2', 'wurzel')[k], 11, .03, .08)
    for i in range(8):
        t = i / 7; p = stamm[int(2 + 15 * t)] + V((.2, 0, .12 * (i % 2) - .06)); L = 11.2 - 4.4 * abs(t - .42) ** 1.4 * 2.0; tip = V((min(7.5, p.x + L), p.y + .1 + 1.7 * (t - .3), 0)); line = bogen(p, p + V((L * .3, 1.0 - .9 * t, 0)), tip + V((-L * .3, .55 - .5 * t, 0)), tip, 16); secs = []
        for j, q in enumerate(line): u = j / 16; b = (.16 + .78 * math.sin(PI * min(1, u * 1.02 + .05)) ** .72) * (1 - .3 * u); d = .12 + .13 * math.sin(PI * u); n = V((-(line[min(16, j + 1)] - line[max(0, j - 1)]).y, (line[min(16, j + 1)] - line[max(0, j - 1)]).x, 0)).normalized(); secs.append([q + n * (b * s) + V((0, 0, z * d + .22 * (1 - s * s)))for s, z in ((-1, 0), (-.55, 1), (0, 1.5), (.55, 1), (1, 0), (.55, -1), (0, -1.2), (-.55, -1))])
        w.loft(secs, ('schale', 'schale2')[i % 2], 0, 0); w.tube([q + V((0, 0, .42)) for q in line], [.1 - .05 * j / 16 for j in range(17)], 'bronze', 8)
        for j in range(3, 15, 2): w.beam(line[j] + V((0, .04, .52)), line[j + 1] + V((0, .04, .5)), .2, .1, 'warm', .02)
        put(w, w.lathe([(0, .5), (.1, .34), (.17, 0), (.1, -.24)], 'warm', 12), tip, V((0, 1, 0)).rotation_difference((line[-1] - line[-3]).normalized()).to_matrix().to_4x4()); put(w, w.lathe([(.42, -.13), (.47, -.08), (.47, .08), (.42, .13)], 'bronze', 16), p, SIDE)
    lianen(w, stamm[12], stamm[18], 9, 1, 3.6); ampel(w, -7.3, 6.4, 0, 1.3, .9); [ranke(w, [(-5.6, 1.2, 0), (-5.6 + math.cos(a) * 2.8, .8, math.sin(a) * 2.6), (-5.6 + math.cos(a + .2) * 4.6, -2.5, math.sin(a + .2) * 4.2)], .42, .16, 'wurzel', 9, .15) for a in (.4, 1.7, 2.9, 4.1, 5.3)]; return w


def flussboot():
    """Auslegerboot, 9 m: Einbaum mit hochgezogenem Bug, Schwimmer an zwei gebogenen Armen, Dach aus Flechtwerk, Laterne am Bug. Bug +x, Wasserlinie y = 0."""
    w = Work(1489); R = w.r; secs = []; rand = ([], [])
    for i in range(17):
        t = i / 16; x = -4.3 + 8.8 * t; b = .64 * math.sin(PI * min(1, t * .95 + .025)) ** .55 + .03; kiel = -.44 + 2.9 * abs(t - .46) ** 2.6; bord = .4 + 2.6 * abs(t - .42) ** 2.4
        U = (-1, -.75, -.5, -.25, 0, .25, .5, .75, 1); schale = lambda k, r: [(x, k + (bord - k) * (1 - math.cos(u * PI / 2)), math.sin(u * PI / 2) * r) for u in U]
        secs.append(schale(kiel, b) + schale(kiel + .1, max(.012, b - .08))[::-1]); rand[0].append((x, bord + .02, -b)); rand[1].append((x, bord + .02, b))
    w.loft(secs, 'wurzel2', 0, 0); [w.tube(r, .05, 'bleich', 7) for r in rand]
    for x in (-2.7, -.9, 1.0, 2.6): w.box(.32, .07, 1.12, x, .3, 0, 'bohle', .02)
    ranke(w, [(-3.3, .2, 2.95), (-1.4, .02, 3.0), (1.2, .02, 3.0), (3.7, .42, 2.95)], .21, .11, 'bleich', 11, 0, .05)
    for x in (-1.7, 1.6):
        ranke(w, [(x, .5, -.72), (x + .05, .98, .5), (x, .92, 1.8), (x + .03, .2, 2.95)], .09, .06, 'bleich', 8, 0, .06)
        for z, y in ((.62, .92), (2.9, .24)): put(w, w.lathe([(.1, -.09), (.13, -.05), (.13, .05), (.1, .09)], 'wurzel', 10), (x, y, z), Euler((PI / 2, 0, 0)).to_matrix().to_4x4())
    for z in (1.0, 1.5, 2.1): w.rope((-1.7, .98 - .06 * z, z), (1.6, .98 - .06 * z, z), .06, .03, 'wurzel2', 5)
    for x in (-2.3, .5): [w.tube([(x, .35, s * .52), (x + .04, 1.2, s * .56), (x, 1.98, s * .62)], .045, 'bleich', 7) for s in (-1, 1)]
    dach = []
    for j in range(13): a = -1 + j / 6; z = a * 1.02; y = 2.0 + .42 * (1 - a * a); dach.append([(-2.75, y, z), (-.9, y + .05, z), (.95, y, z), (.95, y - .06, z), (-.9, y - .01, z), (-2.75, y - .06, z)])
    w.loft(dach, 'geflecht', 0, 0); [w.tube([(x, 2.0 + .42 * (1 - a * a) + .06, a * 1.04) for a in (-1 + k / 5 for k in range(11))], .04, 'bleich', 6) for x in (-2.7, -.9, .9)]
    ranke(w, [(3.7, 1.0, 0), (4.0, 1.9, 0), (4.35, 2.5, 0), (4.85, 2.45, 0)], .07, .035, 'bleich', 8, 0, .05); ampel(w, 4.85, 1.75, 0, .72, .8)
    for x, z, k in ((-3.3, 0, .9), (1.8, .12, 1.0), (2.1, -.3, .75)): put(w, w.lathe([(0, 0), (.27, 0), (.34, .16), (.33, .34), (.26, .42), (.23, .4), (.29, .3), (.24, .05), (0, .04)], 'geflecht', 16), (x, .02, z), Matrix.Scale(k, 4))
    w.beam((-1.2, .42, -.34), (3.1, .5, -.52), .06, .06, 'bohle', .01); w.box(.7, .03, .24, 3.4, .52, -.55, 'bohle', .01); return w


def landesteg():
    """Landesteg, 18 m: Bohlen auf krummen Pfaehlen, am Ende eine Plattform mit Koerben und zwei Laternen, ein Netz haengt zum Trocknen. Wasser bei +x, Land bei -x, Wasserlinie y = 0."""
    w = Work(1493); R = w.r
    for i in range(27): w.box(.45, .11, 2.4 + R.uniform(-.2, .3), -6.6 + .5 * i, 1.12 + .035 * math.sin(i * .9), R.uniform(-.08, .08), ('bohle', 'bleich', 'wurzel2')[(i * 5) % 3], .02)
    for i in range(9): w.box(.45, .11, 4.7 + R.uniform(-.2, .2), 6.9 + .5 * i, 1.13 + .03 * math.sin(i * 1.3), R.uniform(-.08, .08), ('bleich', 'bohle', 'wurzel2')[(i * 4) % 3], .02)
    for z in (-.85, .85): ranke(w, [(-6.9, .96, z), (0, .95, z * 1.05), (6, .98, z), (11.2, .96, z * 1.1)], .13, .11, 'bohle', 8, .02, .05)
    pf = [(x, s * (1.4 if x < 6.4 else 2.45), 1.7 + R.uniform(0, .75)) for x in (-5.2, -1.6, 2.0, 5.6, 7.2, 11.0) for s in (-1, 1)]
    for x, z, h in pf: ranke(w, [(x + R.uniform(-.2, .2), -6, z * 1.12), (x, -1.2, z * 1.03), (x + R.uniform(-.06, .06), h, z)], .17, .12, 'bleich', 9, .03, .07); moos(w, x, .06, z, .23, .23, .16)
    for a, b in zip(pf[0::2], pf[2::2]): w.rope((a[0], a[2] - .1, a[1]), (b[0], b[2] - .1, b[1]), .16, .04, 'wurzel2', 6)
    for x, z in ((5.6, 1.4), (11.0, -2.45)): ranke(w, [(x, 1.6, z), (x - .1, 2.7, z), (x + .3, 3.5, z), (x + 1.0, 3.45, z)], .1, .05, 'bleich', 9, 0, .05); ampel(w, x + 1.0, 2.7, z, .95, .8)
    for x, z, k in ((8.0, 1.5, 1.2), (8.9, 1.75, 1.0), (10.2, 1.2, 1.35), (7.6, -1.6, 1.1)): put(w, w.lathe([(0, 0), (.27, 0), (.36, .18), (.34, .4), (.25, .5), (.22, .48), (.29, .34), (.25, .05), (0, .04)], 'geflecht', 18), (x, 1.2, z), Matrix.Scale(k, 4))
    for x in (7.4, 10.6): ranke(w, [(x, 1.1, -2.2), (x + .05, 2.4, -2.25), (x, 3.3, -2.2)], .08, .05, 'bleich', 8, 0, .05)
    w.rope((7.4, 3.2, -2.2), (10.6, 3.2, -2.2), .25, .035, 'wurzel2', 6)
    for k in range(15): x = 7.5 + 3.0 * k / 14; y = 3.18 - .25 * math.sin(PI * k / 14); w.tube([(x, y, -2.2), (x + R.uniform(-.1, .1), y - .8, -2.2 + R.uniform(-.1, .1)), (x + R.uniform(-.15, .15), y - 1.55 - .2 * math.sin(k * 1.7), -2.2 + R.uniform(-.12, .12))], .014, 'wurzel2', 4)
    for q in range(5): w.tube([(7.5 + 3.0 * k / 8, 3.18 - .25 * math.sin(PI * k / 8) - .3 * (q + .6) + .03 * math.sin(k * 2 + q), -2.2 + .05 * math.sin(k + q * 2)) for k in range(9)], .012, 'wurzel2', 4)
    w.junk(8.2, 10.8, -.8, .6, 1.2, 4, ('bohle', 'teal', 'bronze'), .5); return w


def blattteller():
    """Schwimmende Blattteller, 11 m: elf runde Blaetter mit hochgestelltem Rand und Kerbe, Rippen, drei offene Blueten und zwei Knospen. Wasserlinie y = 0."""
    w = Work(1499); R = w.r
    for k, (x, z, r) in enumerate(((0, 0, 1.75), (3.3, .8, 1.4), (1.3, 3.1, 1.5), (-2.5, 2.3, 1.25), (-3.4, -.8, 1.6), (-.5, -3.2, 1.35), (2.7, -2.4, 1.15), (5.5, -.7, .95), (-5.4, 1.4, .85), (4.4, 3.2, .8), (-3.0, -3.6, .7))):
        a = k * 1.7; put(w, w.lathe([(0, .05), (r * .45, .042), (r * .9, .055), (r * .985, .12), (r, .25), (r + .035, .27), (r + .05, .12), (r * .96, -.015), (0, -.03)], ('teller', 'teller', 'teller2')[k % 3 if k > 5 else 0], 40, a + .12, a + 2 * PI - .12), (x, 0, z))
        for j in range(11): b = a + .3 + j * (2 * PI - .6) / 10; w.tube([(x + math.cos(b) * r * .06, .055, z + math.sin(b) * r * .06), (x + math.cos(b) * r * .5, .058, z + math.sin(b) * r * .5), (x + math.cos(b) * r * .95, .07, z + math.sin(b) * r * .95)], [.03, .022, .012], 'teller2', 5)
    for x, z, k in ((1.95, 1.5, 1.0), (-1.55, .75, .85), (-1.75, -2.35, 1.1)):
        for ring, (n, out, hoch) in enumerate(((11, .46, .26), (9, .33, .42), (6, .16, .5))):
            for j in range(n): b = j * 2 * PI / n + ring * .3; c, s = math.cos(b), math.sin(b); w.loft([[(x + (c * o * out - s * v * br) * k, (.1 + hoch * h) * k, z + (s * o * out + c * v * br) * k) for v in (-1, 0, 1)] + [(x + (c * o * out - s * v * br) * k, (.085 + hoch * h) * k, z + (s * o * out + c * v * br) * k) for v in (1, 0, -1)] for o, h, br in ((.12, 0, .03), (.45, .3, .085), (.8, .72, .075), (1, 1, .012))], 'bluete', 0, 0)
        put(w, w.lathe([(0, .1), (.09, .12), (.11, .22), (.05, .3), (0, .31)], 'schale2', 12), (x, .05, z), Matrix.Scale(k, 4))
    for x, z in ((4.35, -1.75), (-4.5, .6)): w.tube([(x, -.6, z), (x + .05, .1, z), (x + .08, .42, z)], .035, 'teller2', 6); put(w, w.lathe([(0, 0), (.1, .06), (.12, .2), (.06, .4), (0, .47)], 'bluete', 12), (x + .08, .4, z))
    return w


# ================================================================ Erzaehlorte (2OE, 31.12.2026): leere Stellen am Dschungelfluss. Eigene Entwuerfe.
def bootswerft():
    """Bootswerft der Flussleute: ein Rumpf auf der Helling, zur Bahn hin noch offen, darueber zwei Schalendaecher. Im Dampfkasten werden die Planken weich."""
    w = Work(1371); R = w.r; C, S = math.cos, math.sin; w.loft([[(x, y, z) for x, z in ngon(q * 12.6, q * 16.4, 36, 3.2, .05)] for y, q in ((-9, 1.12), (-.8, 1.03), (0, 1), (.16, .98))], 'quader2', 0, .12)
    for i in range(70): a = i * 2.399; q = (i / 70) ** .5; w.box(R.uniform(1.4, 2.3), .16, R.uniform(1.1, 1.7), C(a) * q * 11.2, .2, S(a) * q * 14.8, ('quader', 'quader2', 'quader')[i % 3], .05, 0, R.uniform(-.2, .2))
    [moos(w, C(a) * 11.4, .14, S(a) * 15.2, R.uniform(1, 2.4), R.uniform(.8, 1.8), .24, a) for a in (i * .78 for i in range(8))]
    for i in range(10): w.box(5.6, .55, .62, 1.2, .5, -10.6 + 2.35 * i, ('bohle', 'wurzel2')[i % 2], .06)
    for x in (-.7, 3.1): w.beam((x, .92, -12), (x, .92, 12.4), .46, .34, 'bleich', .05)
    K = lambda z: 1.5 + 4.2 * (abs(z) / 11.5) ** 4.2; B = lambda z: 3.4 * max(0, 1 - (abs(z) / 11.6) ** 2.7) ** .8; H = lambda z: 3.0 + .9 * (abs(z) / 11.5) ** 2 - .55 * (K(z) - 1.5); Q = lambda s, z: V((1.2 + (1 if s > 0 else -1) * B(z) * (1 - (1 - abs(s)) ** 2.1), K(z) + H(z) * abs(s) ** 1.8, z))
    bug = [(1.2, 8.9 + 1.5 * q * S(a), 10.9 + 1.5 * q * C(a)) for a, q in ((-.4 + i * .42, 1 - .042 * i) for i in range(18))]; w.tube([(1.2, K(z) - .12, z) for z in (-11.5 + i for i in range(23))] + [(1.2, K(11.5) + .2, 11.6), (1.2, 7.2, 12.3)] + bug, [.32] * 25 + [.3 - .014 * i for i in range(18)], 'wurzel2', 12); w.tube([(1.2, K(11.5), -11.5), (1.2, 7.0, -12.1), (1.2, 8.6, -12.0), (1.2, 9.4, -11.4)], [.32, .3, .26, .2], 'wurzel2', 12)
    for i in range(20): w.tube([Q(s / 8, -10 + i * 1.05) for s in range(-8, 9)], .13, 'bleich', 7)
    for side, n in ((-1, 8), (1, 3)):
        for j in range(n): t0, t1 = (j + .05) / 8.4 + .03, (j + .95) / 8.4 + .03; z0, z1 = (-10.4, 10.4) if side < 0 or j < 2 else (-10.4, 3.2); secs = []; o = V((side * .1, -.03, 0)); [secs.append([Q(side * t0, z) + o * 1.7, Q(side * t1, z) + o * 1.7, Q(side * t1, z) + o * .5, Q(side * t0, z) + o * .5]) for z in (z0 + (z1 - z0) * i / 26 for i in range(27))]; w.loft(secs, ('wurzel2', 'schale2', 'bleich')[(j * 2 + (side > 0)) % 3], 0, .015)
    [w.tube([Q(s, -10.4 + i * .8) for i in range(27)], .16, 'bohle', 8) for s in (-1, 1)]; [w.beam(Q(-.86, z), Q(.86, z), .5, .14, 'bleich', .03) for z in (-6.2, -1.2, 4.4)]
    for i, z in enumerate((-7.4, -2.6, 2.4, 7.2)): w.beam((5.6, .2, z), Q(.62, z) + V((.2, -.1, 0)), .24, .24, 'bohle', .03); w.beam((-3.2, .2, z), Q(-.62, z) + V((-.3, -.1, 0)), .24, .24, 'bohle', .03)
    w.at(4.6, 4.9, 6.2, rx=-.14, rz=.2); w.box(.16, .62, 8.6, 0, 0, 0, 'schale2', .02); [w.box(.5, .9, .24, .1, 0, z, 'bronze', .04) for z in (-3, 2.6)]; w.pop()  # die naechste Planke, schon in der Zwinge
    for x, z, y, r, t in ((-.6, -6.6, 12.2, 7.6, .08), (.8, 6.2, 11.0, 6.8, -.05)):  # Schalendaecher
        w.at(x, y, z, rz=t); f = lambda e: 2.6 * (1 - (e / r) ** 2.1); prof = [(0, 2.62)] + [(e, f(e)) for e in (r * q for q in (.2, .38, .55, .7, .83, .93, 1))] + [(r * .985, -.3)] + [(r * q, f(r * q) - .42) for q in (.86, .6, .3)] + [(0, 2.1)]
        w.lathe(prof, None, 110, mod=lambda a, i: 1 + .035 * abs(C(a * 5.5)) * min(1, i / 6), mats=('schale2', 'schale', 'schale2', 'schale', 'schale', 'schale2', 'schale', 'bronze', 'schale2', 'schale2', 'schale2', 'schale2')); [w.tube([(C(a) * r * q, f(r * q) + .1, S(a) * r * q) for q in (.12, .35, .58, .8, 1.02)], [.17, .15, .13, .11, .08], 'schale2', 7) for a in (k * PI / 5.5 for k in range(11))]; put(w, w.lathe([(.5, 0), (.62, .16), (.3, .5), (.16, 1.1), (0, 1.2)], 'bronze', 20), (0, 2.55, 0)); moos(w, -r * .4, 1.9, r * .2, 1.7, 1.3, .4); lianen(w, (-r * .8, .2, -r * .5), (-r * .8, .2, r * .5), 7, 1.0, 3.4); w.pop()
        for k in range(4): a = k * PI / 2 + .74; c, s = C(a) * r, S(a) * r; ranke(w, [(x + c * .84, -2, z + s * .84), (x + c * .93, 3.4, z + s * .9), (x + c * .86, 7.6, z + s * .86), (x + c * .62, y + 1.0, z + s * .62)], .46, .26); [ranke(w, [(x + c * .9, y - 4.2, z + s * .88), (x + c * .66 - s * e * .3, y - 1.4, z + s * .66 + c * e * .3), (x + c * .4 - s * e * .5, y + 1.4, z + s * .4 + c * e * .5)], .2, .1, 'wurzel2', 7) for e in (-1, 1)]; ampel(w, x + c * .78, y - 2.4, z + s * .78, 1.25, 1.4)
    w.at(-9.2, .2, -1, ry=.05); w.box(1.3, 1.2, 9.6, 0, 1.9, 1.4, 'bohle', .08); [w.box(1.46, 1.36, .22, 0, 1.9, z, 'bronze', .04) for z in (-2.8, .2, 3.4, 6.0)]; [w.beam((q, 0, z), (q * .6, 1.3, z), .22, .22, 'wurzel2', .03) for z in (-2, 2, 5.4) for q in (-.8, .8)]; w.lathe([(1.5, -.1), (1.6, .5), (1.4, .9)], 'quader2', 22).matrix_world = w.m[-1] @ Matrix.Translation((0, 0, -6)); put(w, w.lathe([(1.2, .7), (1.3, .75), (1.0, .8)], 'warm', 22), (0, 0, -6)); put(w, w.lathe([(0, .85), (1.1, .95), (1.5, 1.6), (1.44, 2.5), (.9, 3.2), (.36, 3.45), (.34, 4.0), (0, 4.0)], 'bronze', 32), (0, 0, -6)); w.tube([(0, 3.8, -6), (0, 4.5, -5.6), (0, 4.4, -4.4), (0, 3.0, -3.6), (0, 2.2, -3.4)], .2, 'bronze', 10); [w.box(.5, .12, 6 + k % 3, (k % 4) * .1 - .2, 2.62 + .14 * k, 1, ('bleich', 'schale2')[k % 2], .02, 0, .03 * (k - 2)) for k in range(4)]; w.pop()
    for k in range(16): w.box(.5, .15, 7.4 - .3 * (k % 3), 8.4 + .56 * (k % 4), .36 + .2 * (k // 4), -9.4 + .2 * h2(k), ('bleich', 'wurzel2', 'schale2')[k % 3], .02, 0, .16 + .02 * (h2(k + 5) - .5))
    w.at(8.8, 1.5, 9.4, ry=.2); w.loft([[(b * C(a), .1 + h * S(a) ** .9, z) for a in (i * PI / 14 for i in range(15))] for z, b, h in ((-4.9, .06, 1.1), (-4.2, .7, 1.25), (-2.4, 1.35, 1.35), (0, 1.55, 1.4), (2.4, 1.35, 1.35), (4.2, .7, 1.25), (4.9, .06, 1.1))], 'schale', 0, .03); w.tube([(0, 1.2 + .3 * (1 - (z / 5) ** 2), z) for z in (-5, -3.4, -1.7, 0, 1.7, 3.4, 5)], .13, 'bronze', 8); [(w.beam((-1.6, .06, z), (1.6, .06, z), .24, .24, 'bohle', .03), [w.beam((q * 1.3, 0, z), (q * 1.7, -1.6, z), .18, .18, 'bohle', .03) for q in (-1, 1)]) for z in (-2.6, 2.6)]; w.pop()
    for k in range(5): z = -1.2 + .7 * k; w.tube([(7.6, .1, z), (6.0, 4.6, z + .3)], .07, 'bleich', 6); w.slab([(-.05, 0), (.05, 0), (.3, .7), (.24, 1.5), (0, 1.75), (-.24, 1.5), (-.3, .7)], .07, ('schale2', 'bronze', 'schale')[k % 3], .02, Matrix.Translation((6.05, 4.4, z + .3)) @ Euler((.06, PI / 2, .33)).to_matrix().to_4x4())
    w.at(10.0, 1.95, -3.0, ry=.3)  # Schwebeantrieb auf dem Bock: Bronzespulen um einen hellen Kern, er kommt unter den Rumpf
    put(w, w.lathe([(.55, -1.25), (1.0, -1.2), (1.22, -.8), (1.22, .8), (1.0, 1.2), (.55, 1.25)], 'bronze', 40), (0, 0, 0), UPX); [put(w, w.lathe([(1.2, y - .2), (1.42, y - .12), (1.42, y + .12), (1.2, y + .2)], 'kupfer', 40), (0, 0, 0), UPX) for y in (-.65, 0, .65)]; [[put(w, o, (0, 0, q * 1.18), Matrix.Rotation(q * PI / 2, 4, 'X')) for o in (w.lathe([(.56, -.06), (.56, .0), (.4, .05), (.2, .08), (0, .09)], 'lamelle', 36), *[w.lathe([(e, .0), (e, .11), (e + .045, .13), (e + .07, .1), (e + .07, .0)], 'kupfer', 36) for e in (.13, .32, .5)], *[w.slab([(.12 * C(a + .5), .12 * S(a + .5)), (.56 * C(a), .56 * S(a)), (.56 * C(a + .42), .56 * S(a + .42))], .03, 'bronze', .008, Matrix.Translation((0, .07, 0)) @ Matrix.Rotation(-PI / 2, 4, 'X')) for a in (k * PI / 4 for k in range(8))])] for q in (-1, 1)]; [w.box(.16, .5, 2.2, C(a) * 1.3, S(a) * 1.3, 0, 'patina', .04, 0, 0, a + PI / 2) for a in (.5, 1.57, 2.64)]
    [(w.beam((-1.3, -1.5, z), (1.3, -1.5, z), .26, .26, 'bohle', .04), [w.beam((q * 1.0, -1.4, z), (q * .8, -.7, z), .2, .2, 'bohle', .03) for q in (-1, 1)]) for z in (-.8, .8)]; w.tube([(-1.2, .5, .6), (-2.4, .1, .9), (-3.6, -1.3, 1.2), (-5.0, -1.5, 1.6)], .09, 'rubber', 7); w.tube([(-1.2, .4, -.4), (-2.6, -.4, -.6), (-3.8, -1.5, -.2), (-5.0, -1.5, .6)], .07, 'kupfer', 7); w.pop()
    for x, z, t in ((6.6, 7.4, -.5), (5.9, -7.6, .5)): w.tube([(x, 0, z), (x, 3.0, z)], .09, 'bronze', 8); w.at(x, 3.2, z, ry=t); w.box(.5, .7, 1.1, 0, 0, 0, 'bronze', .08); w.box(.06, .5, .9, -.28, 0, 0, 'cool', .02); w.pop()  # Arbeitslicht
    for x, z, k in ((7.4, 3.6, 1), (8.6, 2.6, .8), (6.9, -5.2, .9)): put(w, w.lathe([(0, 0), (.6, 0), (.82, .5), (.7, 1.0), (.78, 1.08), (.62, 1.0), (.6, .7), (0, .7)], 'geflecht', 24, mod=lambda a, i: 1 + .02 * S(a * 24)), (x, .2, z), Matrix.Scale(k * 1.2, 4))
    return w


def h2(n): return (math.sin(n * 12.9898 + 4.1) * 43758.5453) % 1


def wasseruhr():
    """Wasseruhr der alten Flussleute: eine Rinne fuellt zwoelf Bronzeschalen, das Rad dreht sich um eine Schale je Stunde. Die Saeulen am Becken nennen den Pegel der grossen Fluten."""
    w = Work(1373); R = w.r; C, S = math.cos, math.sin; w.loft([[(x, y, z) for x, z in ngon(q * 13.4, q * 15.4, 34, 2.3, .06)] for y, q in ((-9, 1.12), (-.8, 1.03), (0, 1), (.14, .98))], 'quader2', 0, .12)
    for i in range(80): a = i * 2.399; q = .62 + .36 * (i / 80); w.box(R.uniform(1.4, 2.4), .16, R.uniform(1.1, 1.8), C(a) * q * 12.8, .2, S(a) * q * 14.6, ('quader', 'quader2', 'quader')[i % 3], .05, 0, -a)
    w.at(2.2, 0, 0); quaderring(w, .1, 1.2, 8.9, 1.5, 0, 2 * PI, 5, fehlt=.04, breit=2.2); quaderring(w, 1.3, .5, 9.1, 1.9, 0, 2 * PI, 9, ('quader', 'quader', 'quader2'), .06, 3.0); w.lathe([(7.7, -.4), (7.7, 1.0), (7.4, 1.0), (4, .98), (0, .98)], None, 60, mats=('quader2', 'quelle', 'quelle', 'quelle')); [put(w, w.lathe([(q, 0), (q + .14, .05), (q + .3, 0)], 'quelle', 44), (-1.4, .99, 0)) for q in (1.0, 2.1, 3.4)]
    for k in range(9): a = .5 + k * .68; put(w, w.lathe([(0, .12), (.9, .06), (1.0, .02), (.9, -.02)], 'teller', 20, mod=lambda b, i: 1 + .04 * S(b * 5 + i)), (C(a) * 6.2, 1.02, S(a) * 6.2), Matrix.Scale(.7 + .5 * h2(k), 4))
    w.pop()
    for q in (-1, 1):  # Lagerpfeiler
        w.loft([[(x, y, z + q * 7.4) for x, z in ngon(e * 2.0, e * 1.5, 16, 4.5, PI / 16)] for y, e in ((-6, 1.35), (0, 1.2), (1.6, 1.1), (4.6, 1.02), (7.6, .96), (10.6, .9), (12.2, .88))], 'quader', 1, .08, tints=('quader', 'quader2', 'quader'), gap=.09, deep=.07); w.loft([[(x, y, z + q * 7.4) for x, z in ngon(e * 2.0, e * 1.5, 20, 4.5, PI / 20)] for y, e in ((12.2, 1.0), (12.7, 1.18), (13.3, 1.2), (13.9, .8), (14.6, .35))], 'quader2', 0, .08); moos(w, 0, 13.4, q * 7.4, 1.7, 1.4, .35); spirale(w, Matrix.Translation((2.06, 5.0, q * 7.4)) @ Euler((0, PI / 2, 0)).to_matrix().to_4x4(), 1.05, .1, 2.4, 'bronze', .13); ranke(w, [(1.2, -1, q * 9.0), (1.9, 3.0, q * 8.7), (1.6, 7.2, q * 8.9), (.6, 11.4, q * 8.6), (-.4, 14.2, q * 7.9)], .34, .12); ranke(w, [(-1.6, -1, q * 9.2), (-1.8, 4.6, q * 8.8), (-.6, 9.6, q * 8.9), (.9, 13.6, q * 8.2)], .28, .1, 'wurzel2'); ampel(w, 2.6, 10.4, q * 6.2, 1.4, 1.2); w.beam((1.0, 11.9, q * 6.6), (2.7, 11.9, q * 6.1), .16, .16, 'bronze', .02)
        put(w, w.lathe([(.8, -.5), (.95, -.3), (.95, .3), (.8, .5)], 'bronze', 26), (0, 9.4, q * 5.9), UPX)
    ax, r = 9.4, 5.5; w.tube([(0, ax, -6.8), (0, ax, 6.8)], .36, 'bronze', 18); put(w, w.lathe([(0, -.9), (1.1, -.8), (1.5, -.3), (1.5, .3), (1.1, .8), (0, .9)], 'patina', 36), (0, ax, 0), A.NX); put(w, w.lathe([(1.0, .82), (.86, .98), (.3, 1.04), (0, 1.3)], 'bronze', 30), (0, ax, 0), A.NX)
    for x in (-.55, .55):
        for q, d in ((r, .2), (r - 1.0, .13)): w.tube([(x, ax + q * S(a), q * C(a)) for a in (i * 2 * PI / 64 for i in range(65))], d, 'bronze', 9)
        for k in range(12): a = k * PI / 6; b = a + .16; w.tube([(x * 1.6, ax + 1.2 * S(a), 1.2 * C(a)), (x * 1.2, ax + 3.2 * S(a + .05), 3.2 * C(a + .05)), (x, ax + r * S(b), r * C(b))], [.17, .13, .11], ('bronze', 'patina')[k % 2], 8)
    for k in range(12):  # Kippschalen: links voll, rechts leer
        a = k * PI / 6 + .16; y, z = ax + r * S(a), r * C(a); voll = C(a) > .2 and S(a) > -.95; t = -1.25 if (not voll and S(a) < -.3) else (.0 if voll else -.25); w.tube([(-.6, y, z), (.75, y, z)], .1, 'bronze', 8); w.at(1.55, y - .25, z, rz=t); put(w, w.lathe([(0, -.95), (.5, -.86), (.96, -.42), (1.16, .12), (1.22, .16), (1.08, .16), (.88, -.36), (.44, -.74), (0, -.8)], ('bronze', 'bronze', 'patina')[k % 3], 30), (0, 0, 0)); [w.tube([(1.1 * C(b), .1, 1.1 * S(b)), (.7 * C(b), .7, .7 * S(b)), (0, .95, 0)], .05, 'bronze', 5) for b in (.5, 2.6, 4.7)]
        if voll: put(w, w.lathe([(1.02, .0), (0, .02)], 'quelle', 24), (0, 0, 0))
        w.pop()
        if k in (9, 10): w.tube([(2.6, y - .6, z), (2.9, y - 1.6, z), (3.0, 1.0, z)], [.16, .12, .2], 'quelle', 8)
    # Zulauf: Rinne auf zwei Pfeilern, von Wurzeln gehalten
    U = [(-1.0, 0), (1.0, 0), (1.05, 1.0), (.7, 1.0), (.62, .34), (-.62, .34), (-.7, 1.0), (-1.05, 1.0)]; secs = [[(x, 16.0 - .03 * (x + 15) + v, 4.6 + u - .11 * (x + 15)) for u, v in U] for x in (-15 + i * 1.6 for i in range(11))]; w.loft(secs, 'quader', 1, .05, tints=('quader', 'quader2', 'quader'), gap=.07, deep=.05); w.loft([[(x, 16.4 - .03 * (x + 15) + v, 4.6 + u - .11 * (x + 15)) for u, v in ((-.6, 0), (.6, 0), (.6, .1), (-.6, .1))] for x in (-15, -7, 1.2)], 'quelle', 0, 0)
    for x, z in ((-13.4, 4.4), (-6.4, 3.6)): w.loft([[(x + a, y, z + b) for a, b in ngon(1.25 * e, 1.15 * e, 14, 4, PI / 14)] for y, e in ((-8, 1.5), (0, 1.3), (5, 1.12), (10, 1.02), (15.4, .95), (15.9, 1.25))], 'quader2', 1, .06, tints=('quader2', 'quader', 'quader2'), gap=.08, deep=.06); ranke(w, [(x + 1.4, -1, z - 1.6), (x + 1.5, 6, z - .4), (x - .2, 11, z + 1.4), (x - 1.2, 16.6, z + .8)], .4, .16); moos(w, x, 15.9, z + .9, 1.3, .9, .3)
    A.bahn(w, [[(1.3 + d, y, 2.35 + u) for d, y in ((0, 16.0), (.34, 15.6), (.5, 15.0), (.5, 14.6))] for u in (-.5, 0, .5)], 'quelle', .12); lianen(w, (-14, 15.9, 5.6), (0, 15.6, 4.0), 22, 1.2, 5.4); lianen(w, (-14, 15.9, 3.4), (0, 15.6, 2.0), 12, .8, 3.2)
    for k, (a, h) in enumerate(((.98, 2.6), (.6, 3.4), (-.42, 4.4), (-.86, 5.6), (-1.24, 6.9))):  # Pegelsaeulen
        x, z = 2.2 + C(a) * 10.6, S(a) * 11.4; w.box(1.0, h + 2, 1.0, x, h / 2 - 1, z, ('quader', 'quader2')[k % 2], .12, 0, -a, 0, .82); [w.box(1.1 - .02 * j, .12, 1.1 - .02 * j, x, .9 + .62 * j, z, 'bronze', .03, 0, -a) for j in range(int((h - .6) / .62))]; put(w, w.lathe([(.16, 0), (.34, .2), (.3, .52), (0, .66)], 'warm' if k > 2 else 'cool', 14), (x, h, z)); moos(w, x, .1, z, 1.1, 1.0, .2)
    for k in range(5): a = 2.2 + k * .42; w.box(2.0, .8, 1.0, 1.4 + C(a) * 10.8, .5, S(a) * 12.6, 'quader', .16, 0, PI / 2 - a)
    return w


KIT = {'quellturm': quellturm, 'wurzeltor': wurzeltor, 'quellwaechter': quellwaechter, 'pfahlhaus': pfahlhaus, 'schoepfwerk': schoepfwerk, 'schoepfrad': schoepfrad, 'stufenruine': stufenruine, 'treibholz': treibholz, 'uferwrack': uferwrack,
       'wurzelbogen': wurzelbogen, 'kalksaeule': kalksaeule, 'tropffeld': tropffeld, 'wurzelvorhang': wurzelvorhang, 'leuchtpilze': leuchtpilze, 'seilmast': seilmast, 'flusslaterne': flusslaterne, 'weiser_jungle': weiser_jungle,
       'flussboot': flussboot, 'landesteg': landesteg, 'blattteller': blattteller, 'bootswerft': bootswerft, 'wasseruhr': wasseruhr}

if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; out = a[0]; only = [n for n in a[a.index('--only') + 1].split(',') if n] if '--only' in a else list(KIT); pics = a[a.index('--bild') + 1] if '--bild' in a else None; store = out + '.d'; os.makedirs(store, exist_ok=True)
    for name in only:
        t = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); w = KIT[name](); bpy.context.view_layer.update(); z, nv, nt = T.finish(name, w); open(f'{store}/{name}.bin', 'wb').write(z); print(f'{name:12} {nv:6} Ecken {nt:6} Dreiecke {len(z) // 1024:5} kB {time.time() - t:5.1f} s', flush=True)
        if pics: os.makedirs(pics, exist_ok=True); T.picture(f'{pics}/{name}.jpg')
    old = json.load(open(out))['parts'] if os.path.exists(out) else {}
    done = {n: base64.b64encode(open(f'{store}/{n}.bin', 'rb').read()).decode() if os.path.exists(f'{store}/{n}.bin') else old[n] for n in KIT if os.path.exists(f'{store}/{n}.bin') or n in old}
    json.dump({'mats': [[f'{c:06x}', r, k, ch] for _, c, r, k, ch in T.MATS], 'parts': done}, open(out, 'w'), separators=(',', ':')); print(f'{len(done)} von {len(KIT)} Stuecken, {os.path.getsize(out) // 1024} kB', flush=True)
