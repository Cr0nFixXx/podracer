# Bauwerke fuer Tatooine, in Blender modelliert (Remake 28.12.2026). Alles eigene Entwuerfe.
#
#   blender -b -P tools/blender/tatooine.py -- src/assets/kits/tatooine.json [--only rippe,bug] [--bild /ordner]
#
# Zwischenstand: Jedes fertige Stueck liegt als <json>.d/<name>.bin neben dem Ergebnis. Bricht ein Lauf ab, nimmt der naechste mit --only nur
# die fehlenden und setzt alles neu zusammen. Koordinaten wie im Spiel: x quer, y hoch, z entlang der Strecke, Meter.
# Format je Stueck: gzip(Kopf, Ort uint16 x3, Normale int8 x3, Stoff/Kante/Verdeckung uint8 x3, Index uint16|uint32), base64 im JSON.
import base64, bmesh, bpy, gzip, json, math, os, random, struct, sys, time
from mathutils import Euler, Matrix, Vector
from mathutils.bvhtree import BVHTree

PI, V = math.pi, Vector
# Name: Farbe, Rauheit, Art (0 Lack, 1 Metall, 2 Stein, 3 weich, 4 Licht, 6 Putz), Lichtkanal
MATS = [('hull', 0x8d8474, .58, 0, 0), ('hull2', 0x69645b, .64, 0, 0), ('red', 0x74402e, .62, 0, 0), ('teal', 0x4d6b64, .62, 0, 0), ('ochre', 0xa9844e, .64, 0, 0), ('iron', 0x4b4540, .56, 1, 0),
        ('steel', 0x807d77, .42, 1, 0), ('dark', 0x201e1c, .74, 1, 0), ('brass', 0x94703f, .4, 1, 0), ('rust', 0x683f2a, .8, 0, 0), ('clay', 0xa38462, .94, 6, 0), ('plaster', 0xc4ab87, .93, 6, 0),
        ('stone', 0x8f795c, .95, 2, 0), ('rubber', 0x1c1b1a, .82, 3, 0), ('cloth', 0x9d4a30, .92, 3, 0), ('cloth2', 0xc9b48c, .92, 3, 0), ('warm', 0xffb067, 1, 4, 0), ('cool', 0x86cfff, 1, 4, 0), ('alarm', 0xff3a1c, 1, 4, 2), ('soot', 0x2b2622, .9, 0, 0), ('sand', 0xc4a373, .98, 2, 0),
        ('salt', 0xe9e2d2, .34, 0, 0), ('glaze', 0x2f6f78, .22, 0, 0), ('glaze2', 0xb8862f, .24, 0, 0), ('glaze3', 0xe4dcc6, .24, 0, 0), ('basalt', 0x3a3c40, .82, 2, 0),
        ('snow', 0xf0f4f8, .94, 3, 0), ('slate', 0x67625c, .9, 2, 0), ('timber', 0x6b4a33, .84, 3, 0), ('timber2', 0x4e3526, .86, 3, 0), ('eis', 0xbcdcea, .2, 0, 0),  # Ando Prime (hochland.py). Nur hinten anhaengen: Die Stuecke im Bausatz zaehlen die Zeilen
        ('root', 0x57432f, .9, 3, 0), ('cane', 0xb59a62, .78, 3, 0), ('reed', 0x8d7c50, .92, 3, 0), ('moss', 0x4f6a2c, .96, 0, 0), ('lime', 0xa39c88, .92, 2, 0), ('lime2', 0x857f6e, .94, 2, 0), ('indigo', 0x2d4470, .88, 3, 0),  # Baroonda (urwald.py)
        ('kalk', 0xd8d1bf, .8, 2, 0), ('kalk2', 0xb0a996, .88, 2, 0), ('perl', 0xcfd9d3, .22, 0, 0), ('gruenspan', 0x5a7f76, .5, 1, 0), ('koralle', 0xc5654a, .6, 0, 0), ('segeltuch', 0xe2dac5, .92, 3, 0), ('segel3', 0x2b7d86, .88, 3, 0), ('tang', 0x3a5231, .84, 0, 0), ('glasgruen', 0x7fbfbb, .12, 0, 0),  # Aquilaris (gezeiten.py)
        ('polar', 0xb3b1a6, .58, 0, 0), ('polar2', 0x4c5860, .6, 0, 0),  # Ando Prime ohne Holz (polar.py)
        ('mond', 0x7d8389, .5, 1, 0), ('mond2', 0x474d55, .58, 1, 0), ('mond3', 0xacb0b2, .44, 0, 0), ('sperr', 0xbd8428, .58, 0, 0), ('regolith', 0x605e5a, .97, 2, 0), ('solar', 0x15233e, .16, 0, 0),
        ('firn', 0xdbe6ee, .88, 3, 0), ('tiefeis', 0x3f7895, .13, 0, 0), ('altstein', 0x7b858f, .88, 2, 0), ('altstein2', 0x9aa3ab, .9, 2, 0), ('fuge', 0x93c9e0, 1, 4, 0), ('kristallring', 0xcfe9f5, .1, 0, 0), ('zelt', 0xa8502c, .88, 3, 0), ('zelt2', 0xcfc2a6, .9, 3, 0),
        ('schwefel', 0xc4a134, .93, 2, 0), ('schwefel2', 0x96762d, .95, 2, 0), ('creme', 0xaea78c, .52, 0, 0), ('oliv', 0x67664c, .56, 0, 0), ('rost2', 0x7a4a33, .72, 0, 0), ('keramik', 0x6b625a, .6, 2, 0), ('keramik2', 0x433e3a, .66, 2, 0), ('russ', 0x312e2c, .62, 1, 0), ('schlacke', 0x24211f, .9, 2, 0), ('signal', 0xb4571f, .56, 0, 0), ('glut', 0xff7a24, 1, 4, 3)]  # Malastare und Mustafar (werke.py)  # Ilum (stille.py)  # Oovo IV (haft.py)
MI = {m[0]: i for i, m in enumerate(MATS)}


class Work:
    """Sammelt Teile. Jedes Teil bekommt gefaste Kanten, bevor es ins Ganze wandert."""
    def __init__(s, seed):
        s.r = random.Random(seed); s.objs = []; s.m = [Matrix()]

    def at(s, x=0, y=0, z=0, rx=0, ry=0, rz=0, k=1.0):
        s.m.append(s.m[-1] @ Matrix.Translation((x, y, z)) @ Euler((rx, ry, rz), 'YXZ').to_matrix().to_4x4() @ Matrix.Scale(k, 4)); return s

    def pop(s): s.m.pop(); return s

    def add(s, bm, mat, bevel=.06, seg=1, angle=.6, local=None):
        me = bpy.data.meshes.new('t'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if mat is not None:
            for f in bm.faces: f.material_index = MI[mat]
        for f in bm.faces: f.smooth = True
        bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(o)
        if bevel > 0:
            b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = angle; b.use_clamp_overlap = True; b.harden_normals = False
        o.matrix_world = s.m[-1] @ (local or Matrix()); s.objs.append(o); return o

    # ------------------------------------------------ Grundformen
    def box(s, w, h, d, x=0, y=0, z=0, mat='hull', bevel=.06, rx=0, ry=0, rz=0, top=1.0):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Diagonal((w, h, d, 1)))
        if top != 1.0:
            for v in bm.verts:
                if v.co.y > 0: v.co.x *= top; v.co.z *= top
        return s.add(bm, mat, min(bevel, .3 * min(w, h, d)), local=Matrix.Translation((x, y, z)) @ Euler((rx, ry, rz), 'YXZ').to_matrix().to_4x4())

    def beam(s, a, b, w, h=None, mat='iron', bevel=.05):
        a, b = V(a), V(b); d = b - a; l = d.length
        if l < 1e-4: return None
        z = d / l; x = (V((0, 1, 0)) if abs(z.y) < .95 else V((1, 0, 0))).cross(z).normalized(); y = z.cross(x); m = Matrix((x, y, z)).transposed().to_4x4(); m.translation = (a + b) / 2
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Diagonal((w, h or w, l, 1))); return s.add(bm, mat, min(bevel, .3 * min(w, h or w)), local=m)

    def tube(s, pts, r, mat='steel', n=8, close=True):
        pts = [V(p) for p in pts]; bm = bmesh.new(); rings = []; up = V((0, 1, 0)); prev = None
        for i, p in enumerate(pts):
            t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); x = (prev - t * prev.dot(t)).normalized() if prev else (up if abs(t.y) < .9 else V((1, 0, 0))).cross(t).normalized(); prev = x; y = t.cross(x)
            rr = r[i] if isinstance(r, (list, tuple)) else r; rings.append([bm.verts.new(p + (x * math.cos(a) + y * math.sin(a)) * rr) for a in (k / n * 2 * PI for k in range(n))])
        for a, b in zip(rings, rings[1:]):
            for k in range(n): bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
        if close: bm.faces.new(rings[0]); bm.faces.new(rings[-1])
        return s.add(bm, mat, 0)

    def rope(s, a, b, sag, r=.05, mat='rubber', n=9):
        a, b = V(a), V(b); return s.tube([a.lerp(b, t) - V((0, sag * 4 * t * (1 - t), 0)) for t in (i / n for i in range(n + 1))], r, mat, 5)

    def lathe(s, prof, mat='plaster', n=40, a0=0, a1=2 * PI, bevel=0, mod=None, mats=None):
        """Drehkoerper um y. prof = [(Radius, Hoehe)], mod(Winkel, i) verformt den Radius."""
        bm = bmesh.new(); full = abs(a1 - a0 - 2 * PI) < 1e-6; cols = n if full else n + 1; g = []
        for i, (r, y) in enumerate(prof): g.append([bm.verts.new((math.cos(a) * r * (mod(a, i) if mod else 1), y, math.sin(a) * r * (mod(a, i) if mod else 1))) for a in (a0 + (a1 - a0) * k / n for k in range(cols))])
        for i in range(len(prof) - 1):
            for k in range(n):
                f = bm.faces.new((g[i][k], g[i + 1][k], g[i + 1][(k + 1) % cols], g[i][(k + 1) % cols]))
                if mats: f.material_index = MI[mats[i]]
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); return s.add(bm, None if mats else mat, bevel)

    def loft(s, secs, mat='hull', plate=0, bevel=.05, caps=(True, True), tints=('hull', 'hull', 'hull2'), gap=.1, deep=.09, skip=0):
        """Haut ueber geschlossene Querschnitte. plate > 0: einzelne Platten mit Fugen, manche versenkt, manche aufgesetzt, manche weg (skip)."""
        bm = bmesh.new(); n = len(secs[0]); g = [[bm.verts.new(V(p)) for p in c] for c in secs]; skin = []
        for a, b in zip(g, g[1:]):
            for k in range(n):
                try: skin.append(bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k])))
                except ValueError: pass
        ends = [bm.faces.new(c) for c, on in ((g[0], caps[0]), (g[-1], caps[1])) if on]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        for f in bm.faces: f.material_index = MI[mat]
        if plate:
            faces = [f for f in skin if f.calc_area() > .6]; s.r.shuffle(faces); lost = set(faces[:int(len(faces) * skip)])
            for f in faces:  # Grundton fast ueberall, der zweite Ton in Feldern, Farbe nur als Einzelstueck
                c = f.calc_center_median(); k = math.sin(c.x * .11 + 1.7) + math.sin(c.z * .083 + c.y * .13) + s.r.uniform(-.5, .5); f.material_index = MI[tints[0] if k > -.55 else s.r.choice(tints[1:]) if s.r.random() < .16 else tints[1 if tints[1] != tints[0] else min(2, len(tints) - 1)]]
            for lo, hi, d in ((0, .72, -deep), (.72, .92, deep * .8), (.92, 1, -deep * 3)):
                part = [f for f in faces[int(len(faces) * lo):int(len(faces) * hi)] if f not in lost]
                if part:
                    bmesh.ops.inset_individual(bm, faces=part, thickness=gap * .5, depth=0); bmesh.ops.inset_individual(bm, faces=part, thickness=gap * .5, depth=d)
            if lost:
                rim = bmesh.ops.inset_individual(bm, faces=list(lost), thickness=gap * 2.2, depth=0); inner = list(lost); bmesh.ops.inset_individual(bm, faces=inner, thickness=.02, depth=-1.6)
                for f in inner: f.material_index = MI['soot']
        return s.add(bm, None, bevel)

    def slab(s, poly, t, mat='iron', bevel=.05, m=None):
        """Platte aus einem Vieleck in der xy-Ebene, Dicke t in z."""
        bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, -t / 2)) for x, y in poly]); e = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, 0, t), verts=[q for q in e['geom'] if isinstance(q, bmesh.types.BMVert)])
        return s.add(bm, mat, bevel, local=m or Matrix())

    def web(s, a, b, c, d, t, rim, mat='iron'):
        """Steg mit Erleichterungsoeffnung zwischen vier Punkten."""
        bm = bmesh.new(); f = bm.faces.new([bm.verts.new(V(p)) for p in (a, b, c, d)]); bm.normal_update(); nrm = f.normal.copy(); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=False)
        fs = bm.faces[:]; bmesh.ops.inset_region(bm, faces=fs, thickness=rim, use_even_offset=True); bmesh.ops.delete(bm, geom=fs, context='FACES'); r = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:]); bmesh.ops.translate(bm, vec=nrm * t, verts=[q for q in r['geom'] if isinstance(q, bmesh.types.BMVert)])
        bmesh.ops.translate(bm, vec=nrm * (-t / 2), verts=bm.verts); return s.add(bm, mat, .04)

    def junk(s, x0, x1, z0, z1, y, n, mats=('steel', 'iron', 'hull2', 'ochre', 'teal'), big=1.6, face='y'):
        """Kleinteile auf einer Flaeche: Kaesten, Deckel, Rohrstuecke."""
        for _ in range(n):
            x, z, w, d, h = s.r.uniform(x0, x1), s.r.uniform(z0, z1), s.r.uniform(.3, big), s.r.uniform(.3, big), s.r.uniform(.12, .55) * big * .6; m = s.r.choice(mats)
            if face == 'y': s.box(w, h, d, x, y + h / 2, z, m, .05)
            else: s.box(h, w, d, y + h / 2 * (1 if face == '+x' else -1), x, z, m, .05)


def ngon(rx, ry, n, power=2.0, turn=0.0, cx=0.0, cy=0.0, flat=None):
    out = []
    for k in range(n):
        a = k / n * 2 * PI + turn; c, q = math.cos(a), math.sin(a); r = (abs(c) ** power + abs(q) ** power) ** (-1 / power); y = q * r * ry
        out.append((c * r * rx + cx, (max(y, flat) if flat is not None else y) + cy))
    return out


# ================================================================ Boonta-Kessel: der gestrandete Erzfrachter "Morgenlast"
def rippe(broken=False, seed=3):
    """Ein Hauptspant des Frachters, frei stehend. Die Strecke fuehrt hindurch: licht 37 m zu jeder Seite, 33 m hoch."""
    w = Work(seed); R = w.r; pts = [(-41, -9), (-44, 6), (-41, 21), (-30, 34), (-11, 40), (11, 39.4), (29, 33), (40, 20), (43, 5), (40, -9)]; D = 3.6; skip = {4, 5} if broken else set()
    for i, (a, b) in enumerate(zip(pts, pts[1:])):
        if i in skip: continue
        a, b = V((*a, 0)), V((*b, 0)); d = (b - a).normalized(); inn = V((d.y, -d.x, 0)); L = (b - a).length; T = 4.6 + (.7 if 2 < i < 6 else 0)
        for off, wd in ((0, D), (T, D * .8)):
            w.beam(a - d * .4 + inn * off, b + d * .4 + inn * off, .62, wd, 'iron', .1)
            w.beam(a + inn * (off + (.42 if off else -.42)), b + inn * (off + (.42 if off else -.42)), .22, wd * .55, 'rust', .05)
        n = max(2, round(L / 5.2))
        for k in range(n):
            p, q = a + d * L * k / n, a + d * L * (k + 1) / n; w.web(p + inn * .3, q + inn * .3, q + inn * (T - .3), p + inn * (T - .3), .34, 1.05, 'hull2' if (i + k) % 3 else 'rust')
            for z in (-.95, .95): w.beam(p + inn * .3 + V((0, 0, z)), p + inn * (T - .3) + V((0, 0, z)), .16, 1.5, 'iron', .03)
        w.box(1.5, 1.5, D + 1.1, *(a + inn * .2), 'iron', .16, rz=math.atan2(d.y, d.x))
        for s in (-1, 1):  # Laengstraeger, an beiden Seiten abgerissen
            l = R.uniform(2.5, 11 if i not in (0, 8) else 4); p = a + inn * R.uniform(.5, 3.6); e = p + V((R.uniform(-.5, .5), R.uniform(-1.4, .3), s * (D / 2 + l))); w.beam(p + V((0, 0, s * D * .4)), e, .85, .6, R.choice(('iron', 'rust')), .07); w.box(.5, 1.3, .16, e.x, e.y, e.z, 'rust', .03, rz=R.uniform(-.8, .8), rx=R.uniform(-.5, .5))
    for i in (1, 2, 6, 7) + (() if broken else (3, 4)):  # Haut, die noch haengt
        a, b = V((*pts[i], 0)), V((*pts[i + 1], 0)); d = b - a; out = V((-d.y, d.x, 0)).normalized() * 1.0
        for s in (-1, 1):
            if R.random() < .3: continue
            l = R.uniform(5, 13); q = [a + out + V((0, 0, s * 1.6)), b + out + V((0, 0, s * 1.6)), b + out * R.uniform(.6, 1.6) + V((0, 0, s * (1.6 + l * R.uniform(.5, 1)))), a + out * R.uniform(.6, 1.8) + V((0, 0, s * (1.6 + l)))]
            m = 4; k = 3; sec = lambda o: [[(q[0].lerp(q[1], u / m)).lerp(q[3].lerp(q[2], u / m), v / k) + o for u in range(m + 1)] for v in range(k + 1)]; up, lo = sec(out * .22), sec(V()); w.loft([x + list(reversed(y)) for x, y in zip(up, lo)], 'hull', 1, .04, tints=('hull', 'hull', 'hull2', 'red'), gap=.12, deep=.06)
    for _ in range(9 if not broken else 5):
        x = R.uniform(-28, 28); y = 38 - abs(x) * .28 - (0 if not broken else 14 * (abs(x) < 13)); z = R.uniform(-1.6, 1.6); l = R.uniform(2, 8)
        if broken and abs(x) < 14: continue
        w.tube([(x, y, z), (x + .2, y - l * .5, z + .15), (x + R.uniform(-.7, .7), y - l, z)], R.uniform(.05, .13), 'rubber', 6)
    if broken:
        w.at(8, -1.5, 9, .3, .5, .24); w.beam((-14, 0, 0), (9, 0, 0), .62, D, 'iron', .1); w.beam((-14, 4.6, 0), (9, 4.6, 0), .62, D * .8, 'iron', .1)
        for k in range(4): w.web((-14 + k * 5.7, .3, 0), (-8.3 + k * 5.7, .3, 0), (-8.3 + k * 5.7, 4.3, 0), (-14 + k * 5.7, 4.3, 0), .34, 1.05, 'rust')
        w.pop()
    return w


def bug():
    """Bugsektion, 132 m, hinten aufgerissen. Liegt mit dem Kiel im Sand."""
    w = Work(11); R = w.r; secs = []; N = 20; Z = [0, 5, 12, 20, 29, 38, 47, 56, 65, 74, 83, 92, 101, 110, 118, 125]
    for i, z in enumerate(Z):
        t = z / 125; f = min(1, (z + 3) / 58) ** .62; rx = 3 + 22 * f + 2 * math.sin(t * 5); ry = 2.6 + 15 * f; c = ngon(rx, ry, N, 2.6, PI / N, 0, 12 + 3.4 * (1 - f)); ragged = i > len(Z) - 3
        secs.append([(x, y, z + (R.uniform(-5, 6) if ragged else 0)) for x, y in c])
    w.loft(secs, 'hull', 1, .06, (True, False), ('hull', 'hull', 'hull', 'hull2', 'hull2', 'red'), .16, .12, .05)
    for i, z in enumerate((98, 104, 110, 116, 122)):  # Spanten und Decks im Riss
        ring = ngon(24, 16.4, 16, 2.6, PI / 16, 0, 12)
        for a, b in zip(ring, ring[1:] + ring[:1]):
            if R.random() < .82: w.beam((*a, z), (*b, z), 1, .7, 'iron', .08)
        for y in (4.5, 10.5, 16.5): w.box(46 - abs(y - 11) * 1.4, .32, 6.4, R.uniform(-1, 1), y, z + 1, R.choice(('hull2', 'soot', 'rust')), .06, rx=R.uniform(-.05, .05), rz=R.uniform(-.03, .03))
        for x in (-15, -5, 6, 16):
            if R.random() < .8: w.box(.34, 5.8, 6, x + R.uniform(-1, 1), R.choice((7.5, 13.5)), z, 'soot', .05)
    for x, y in ((-18, 6), (13, 9), (-7, 15), (19, 14), (3, 5)): w.tube([(x, y, 118), (x + R.uniform(-1, 1), y - .6, 127), (x + R.uniform(-3, 3), y - 4, 133)], R.uniform(.2, .5), 'rust', 7)
    w.at(0, 27, 52, 0, 0, 0)  # Brueckenaufbau
    w.loft([[(x * k, y, z * k2 + dz) for x, z in ngon(9, 13, 14, 3.2, PI / 14)] for y, k, k2, dz in ((-2, 1.12, 1.1, 0), (2.2, 1, 1, 0), (5.4, .86, .8, 1.5), (8.6, .74, .62, 3), (9.6, .6, .5, 3.4))], 'hull', 1, .05, tints=('hull', 'hull2', 'hull'), gap=.12)
    for i in range(9): a = -1.25 + i * .31; w.box(1.7, 1.1, .3, math.sin(a) * 7.1, 6.9, 3 - math.cos(a) * 8.2, 'dark', .05, ry=-a, rx=-.2)
    w.beam((3, 9, 5), (3.6, 21, 6), .5, .5, 'steel'); w.beam((3.2, 14, 5.4), (7.4, 15.6, 5.8), .22, .22, 'steel'); w.lathe([(0, 21), (.5, 21.4), (0, 22)], 'alarm', 8); w.pop()
    for s in (-1, 1):
        w.at(s * 19, 10, 74, 0, 0, s * -.35); w.loft([[(x, y, z) for x, y in ngon(4.6 * k, 3.4 * k, 12, 2.5, PI / 12)] for z, k in ((-19, .55), (-15, .92), (-4, 1), (9, 1), (15, .86), (17, .6))], 'hull2', 1, .05, tints=('hull2', 'hull', 'ochre'), gap=.12); w.pop()
        for z in range(18, 92, 9): w.box(.5, 1.0, 5.4, s * (12 + min(1, z / 58) * 11.4), 19.8, z, 'dark', .06, rz=s * -.75)
    w.junk(-9, 9, 26, 40, 26.6, 16, big=2.6); w.junk(-10, 10, 66, 94, 27.6, 26, big=3.2); return w


def bell(w, r0, r1, h, wall=.5, ribs=48, dark='soot'):
    """Duesenglocke, Oeffnung nach +y: Kuehlrohre aussen, Ringe, Lippe."""
    prof = [(r0 + (r1 - r0) * (t ** .62), h * t) for t in (i / 14 for i in range(15))]; w.lathe(prof, 'steel', ribs * 2, mod=lambda a, i: 1 + .012 * math.cos(a * ribs)); w.lathe([(max(.1, r - wall), y) for r, y in prof], dark, 40)
    w.lathe([(r1 - wall, h), (r1 - wall, h + .3), (r1 + .3, h + .3), (r1 + .3, h - .4), (r1, h - .4)], 'iron', 48, bevel=.05)
    for t in (.12, .3, .5, .72): r = r0 + (r1 - r0) * t ** .62; w.lathe([(r - .1, h * t - .34), (r + .42, h * t - .3), (r + .42, h * t + .3), (r - .1, h * t + .34)], 'rust', 48, bevel=.05)
    w.lathe([(0, -r0 * .9), (r0 * .8, -r0 * .9), (r0 * 1.15, -r0 * .3), (r0, 0)], 'iron', 24, bevel=.06)
    for k in range(6): a = k / 6 * 2 * PI; w.tube([(math.cos(a) * r0 * 1.2, -r0 * .5, math.sin(a) * r0 * 1.2), (math.cos(a) * r0 * 1.9, h * .1, math.sin(a) * r0 * 1.9), (math.cos(a) * (r0 + (r1 - r0) * .48 + .5), h * .3, math.sin(a) * (r0 + (r1 - r0) * .48 + .5))], .26, 'brass', 7)


def heck():
    """Hecksektion mit drei Glocken. Achse z, Duesen nach -z."""
    w = Work(17); R = w.r; secs = []
    for i, z in enumerate((0, 6, 14, 22, 30, 38, 46, 54, 61, 67)): f = 1 - .16 * max(0, 1 - z / 20); secs.append([(x, y, z + (R.uniform(-4, 5) if i > 7 else 0)) for x, y in ngon(27 * f, 17 * f, 22, 2.8, PI / 22, 0, 13)])
    w.loft(secs, 'hull', 1, .06, (True, False), ('hull', 'hull', 'hull2', 'hull2', 'red', 'rust'), .16, .13, .06)
    for x, y, k in ((-16, 13, 1), (16, 13, 1), (0, 17.5, 1.16)): w.at(x, y, 1, -PI / 2, 0, 0, k); bell(w, 3, 8, 13); w.pop()
    for s in (-1, 1): w.at(s * 26, 18, 16, 0, 0, s * -.55); w.loft([[(x, y, z * k + 6 * (1 - k)) for x, z in ngon(1.1 * k, 13, 12, 2)] for y, k in ((-2, 1), (4, .94), (10, .8), (16, .6), (19, .42))], 'hull2', 1, .05, tints=('hull2', 'hull', 'red'), gap=.12); w.pop()
    for z in (52, 57, 62, 66):
        ring = ngon(26, 16, 16, 2.8, PI / 16, 0, 13)
        for a, b in zip(ring, ring[1:] + ring[:1]):
            if R.random() < .8: w.beam((*a, z), (*b, z), 1, .7, 'iron', .08)
        for y in (6, 13, 20): w.box(44 - abs(y - 13) * 1.6, .32, 4.8, 0, y, z, R.choice(('soot', 'hull2', 'rust')), .06, rx=R.uniform(-.06, .06))
    w.junk(-16, 16, 8, 46, 29.8, 34, big=3); return w


def glocke(): w = Work(23); w.at(0, 2.4, 0); bell(w, 2.7, 8.2, 15.5); w.pop(); return w


def schrott():
    """Schrotthang, 26 m breit, zur Haelfte im Sand."""
    w = Work(29); R = w.r
    for _ in range(46):
        a, d = R.uniform(0, 2 * PI), 12 * R.random() ** .7; x, z = math.cos(a) * d, math.sin(a) * d * .7; y = 4.2 * (1 - d / 13) * R.uniform(.5, 1); w.at(x, y, z, R.uniform(-.7, .7), R.uniform(0, 6), R.uniform(-.7, .7)); k = R.random()
        if k < .34: l = R.uniform(2, 6); w.box(l, .16, R.uniform(1.5, 3.5), mat=R.choice(('hull', 'hull2', 'red', 'teal', 'rust')), bevel=.04); w.beam((-l / 2, -.2, 0), (l / 2, -.2, 0), .22, .3, 'iron')
        elif k < .55: w.tube([(0, 0, -3), (0, .1, 0), (R.uniform(-.8, .8), 0, R.uniform(2, 4))], R.uniform(.2, .6), R.choice(('rust', 'steel', 'brass')), 10)
        elif k < .75: w.lathe([(R.uniform(.7, 1.6), 0), (1.8, 1.2), (1.9, 2.4), (1.5, 2.5), (1.3, 1.2)], R.choice(('steel', 'rust')), 18, bevel=.04)
        else: w.box(R.uniform(1, 2.6), R.uniform(.8, 1.8), R.uniform(1, 2.6), mat=R.choice(('ochre', 'hull2', 'iron')), bevel=.08); w.junk(-.8, .8, -.8, .8, .5, 3, big=.7)
        w.pop()
    for a, k in ((-4, .5), (5, .42)): w.at(a, 1, a * .4, 1.1, a, .3, k); bell(w, 2.7, 8.2, 13); w.pop()
    return w


# ================================================================ Mos-Espa-Arena: die Stadt
def dome(w, r, h, base=2.2, fins=0, mat='plaster', eye=True, n=44):
    w.lathe([(r * 1.05, -2.5), (r * 1.05, base * .7), (r, base)] + [(r * math.cos(t * PI / 2) ** .84, base + h * math.sin(t * PI / 2)) for t in (i / 11 for i in range(1, 11))] + [(r * .16, base + h * .995), (0, base + h)], mat, n)
    w.lathe([(r * 1.05, base * .62), (r * 1.13, base * .66), (r * 1.13, base * .95), (r * 1.01, base * 1.02)], 'clay', n, bevel=.06)
    for k in range(fins):
        a = k / fins * 2 * PI; pts = [(r * 1.0, base - 1.2)] + [(r * math.cos(t * PI / 2) ** .84 + .5 - .25 * t, base + h * math.sin(t * PI / 2)) for t in (0, .18, .36, .54, .7)] + [(r * .42, base + h * .84), (r * .7, base + h * .3), (r * .86, base - 1.2)]
        w.at(0, 0, 0, 0, a, 0).slab(pts, .5, 'clay', .08); w.pop()
    if eye: w.lathe([(r * .24, base + h * .93), (r * .27, base + h * 1.05), (r * .2, base + h * 1.08), (r * .17, base + h * .98), (0, base + h * .96)], 'steel', 20, bevel=.05)


def kuppel_a():
    """Wohnhof aus drei verwachsenen Kuppeln."""
    w = Work(31); R = w.r; dome(w, 9.5, 7.6, 2.6, 7); w.at(11.5, 0, 5.5); dome(w, 5.6, 5.2, 2, 0, 'clay'); w.pop(); w.at(8, 0, -8.6); dome(w, 4.2, 4.4, 1.7, 5); w.pop(); w.at(-10.4, 0, -4, 0, 0, 0); dome(w, 4.8, 3.6, 3.4, 0, 'plaster', False); w.pop()
    for a, r, y in ((.5, 9.2, 4.6), (1.3, 9, 5), (2.5, 9.1, 4.8), (3.6, 9.2, 4.6), (4.6, 9.1, 4.9), (5.5, 9, 5)): w.at(math.cos(a) * r, y, math.sin(a) * r, 0, -a, .28); w.box(.9, 1.5, .8, 0, 0, 0, 'clay', .1); w.box(.3, 1.05, .42, .42, 0, 0, 'warm', .02); w.pop()
    w.at(0, 0, 10.2); w.slab([(-2.4, -2), (-2.4, 3), (-1.6, 4.3), (0, 4.9), (1.6, 4.3), (2.4, 3), (2.4, -2)], 3.6, 'clay', .14); w.slab([(-1.35, -1.9), (-1.35, 2.4), (-.8, 3.2), (0, 3.5), (.8, 3.2), (1.35, 2.4), (1.35, -1.9)], 3.9, 'dark', .04); w.box(.24, 2.1, .1, 1.75, 1.7, 1.86, 'warm', .02); w.pop()
    w.tube([(-9, 0, 5.5), (-9, 4.6, 5.5), (-7.6, 6, 4.6)], .28, 'brass'); w.tube([(10, 0, -3), (10, 5, -3), (8.2, 6.4, -2.4)], .22, 'steel'); w.at(4, 10, -1.5); w.box(2.2, 1.1, 1.6, mat='steel'); w.tube([(0, .4, 0), (0, 5.4, 0)], .07, 'steel', 6); w.beam((-1, 3.6, 0), (1, 3.9, 0), .08, .08, 'steel'); w.lathe([(0, 5.4), (.18, 5.6), (0, 5.8)], 'alarm', 6); w.pop()
    for i in range(12): w.box(1.8, .34, .9, -13.8 + i * .42, .2 + i * .36, 2.6 - i * .62, 'stone', .05, ry=.6)
    w.junk(-15, -11, 4, 9, 0, 7, ('ochre', 'teal', 'clay'), 1.4); return w


def kuppel_b():
    """Markthalle: grosse Kuppel mit Schattenrippen und Lichtband."""
    w = Work(37); r = 17; w.lathe([(r + 2.4, -3), (r + 2.4, 3.2), (r + 1.2, 3.8), (r + .2, 3.8), (r + .2, 8.6), (r + 1.4, 8.8), (r + 1.4, 9.8), (r, 10)] + [(r * math.cos(t * PI / 2) ** .8, 10 + 13 * math.sin(t * PI / 2)) for t in (i / 12 for i in range(1, 12))] + [(1.8, 23), (0, 23.05)], 'plaster', 60)
    for k in range(20):
        a = k / 20 * 2 * PI; w.at(0, 0, 0, 0, a); w.slab([(r + 3.6, -3), (r + 3.6, 3), (r + 2.2, 9.6), (r + 1.4, 13.4), (r * .86, 18.6), (r * .52, 22.7), (r * .3, 24), (r * .3, 22.8), (r * .7, 17.4), (r, 9), (r, -3)], .62, 'clay' if k % 2 else 'plaster', .1)
        w.at(r + .24, 6.2, 0); w.pop(); w.pop(); a += PI / 20; w.at(math.cos(a) * (r + .2), 6.2, math.sin(a) * (r + .2), 0, -a); w.box(.5, 3.4, 3.6, 0, 0, 0, 'dark', .08); w.box(.2, 2.5, 2.7, .28, 0, 0, 'warm' if k % 3 else 'soot', .02); w.box(.5, .24, 3.2, .36, .3, 0, 'clay', .04); w.pop()
    w.lathe([(3.4, 22.6), (4, 23.6), (4, 26), (3.2, 26.8), (2.4, 26.4), (2.2, 24), (0, 23.8)], 'steel', 24, bevel=.08)
    for k in range(4): a = k * PI / 2 + .4; w.tube([(math.cos(a) * 3, 26, math.sin(a) * 3), (math.cos(a) * 3.4, 33, math.sin(a) * 3.4)], [.28, .08], 'steel', 7)
    w.at(0, 0, r + 2.4); w.slab([(-5, -3), (-5, 5), (-3.4, 8), (0, 9.4), (3.4, 8), (5, 5), (5, -3)], 4.4, 'clay', .2); w.slab([(-3.2, -2.9), (-3.2, 4), (-2, 6), (0, 6.8), (2, 6), (3.2, 4), (3.2, -2.9)], 4.8, 'dark', .05); w.pop()
    for s in (-1, 1): w.at(s * 24, 0, 6); w.lathe([(3.4, -3), (3.2, 9), (2.6, 13), (3, 15), (2.5, 15), (2.2, 12)], 'clay', 24); w.lathe([(3.3, 8), (3.7, 8.2), (3.7, 9), (3.3, 9.2)], 'steel', 24, bevel=.05); w.tube([(-s * 3, 4, 0), (-s * 6, 4, 0), (-s * 6.6, 7, 0)], .5, 'brass', 10); w.pop()
    return w


def turm():
    """Lotsenturm mit Landeteller."""
    w = Work(41); w.loft([[(x, y, z) for x, z in ngon(r, r, 12, 2.4, PI / 12)] for y, r in ((-4, 6.4), (6, 5.2), (16, 4.3), (26, 3.7), (35, 3.5), (38, 4.6), (40, 6))], 'plaster', 0, .12)
    for k in range(4): a = k * PI / 2 + PI / 4; w.at(0, 0, 0, 0, a); w.slab([(4.6, -4), (9.4, -4), (7.6, 6), (5.6, 20), (4.4, 33), (3.4, 33), (3.6, 10)], 1.1, 'clay', .12); w.pop()
    w.lathe([(5, 38), (8, 40), (14.6, 41.6), (15.4, 42), (15.4, 42.7), (14.8, 42.9), (0, 42.9)], None, 48, mats=['clay', 'steel', 'iron', 'ochre', 'steel', 'hull2'], bevel=.06)
    for k in range(16): a = k / 16 * 2 * PI; w.at(0, 0, 0, 0, a); w.slab([(4.4, 37), (15, 41.7), (15, 41.2), (6, 36)], .3, 'iron', .04); w.pop(); w.box(.4, .3, .4, math.cos(a) * 14.7, 43, math.sin(a) * 14.7, 'cool' if k % 2 else 'alarm', .04)
    w.at(-6.6, 42.9, -3); w.lathe([(3.4, 0), (3.6, 2.4), (4.4, 3), (4.4, 5.2), (3.2, 6), (0, 6.2)], None, 20, mats=['plaster', 'steel', 'dark', 'steel', 'hull'], bevel=.07); w.lathe([(4.46, 3.6), (4.5, 3.7), (4.5, 4.4), (4.46, 4.5)], 'warm', 20); w.tube([(0, 6, 0), (.2, 21, 0)], [.24, .07], 'steel', 7)
    for y in (9, 12, 15): w.beam((-1.6, y, 0), (1.6, y + .2, 0), .1, .1, 'steel')
    w.lathe([(0, 21), (.24, 21.3), (0, 21.7)], 'alarm', 8); w.pop(); w.junk(2, 11, -5, 7, 42.9, 9, ('ochre', 'teal', 'steel'), 1.8)
    for y in (4, 12, 20, 28): w.box(1, 1.7, .5, 0, y, 5.9 - y * .075, 'clay', .08); w.box(.5, 1.1, .3, 0, y, 6.2 - y * .075, 'warm', .02)
    return w


def tribuene():
    """Rang der Arena, 32 m breit, Sonnensegel an gebogenen Masten. Blick nach -z."""
    w = Work(43); W = 32
    for i in range(9): w.box(W, 1.25 + (3 if i == 0 else 0), 2.3, 0, i * 1.15 - (1.5 if i == 0 else 0), i * 2.2, 'plaster' if i % 2 else 'clay', .1); w.box(W - 2, .16, .6, 0, i * 1.15 + .78, i * 2.2 - .5, 'ochre' if i % 3 else 'teal', .04)
    w.box(W + 1.6, 16, 1.6, 0, 5.4, 20.4, 'plaster', .16); w.box(W + 1.6, .8, 2.4, 0, 13.6, 20.4, 'clay', .12)
    for s in (-1, 1): w.slab([(-2, -3), (19.6, -3), (19.6, 13), (17, 13), (-2, 1.6)], 1.3, 'plaster', .14, Matrix.Translation((s * (W / 2 + .6), 0, 0)) @ Euler((0, -PI / 2, 0)).to_matrix().to_4x4())
    for k in range(5):
        x = -W / 2 + k * W / 4; p = [(x, 6 + 13 * t ** .6, 21.6 - 27 * t ** 1.5) for t in (i / 9 for i in range(10))]; w.tube([(x, -2, 21.4)] + p, [.62, .6] + [.56 - .042 * i for i in range(9)], 'steel', 9)
        if k < 4:
            for t in (.34, .68): z = 21.6 - 27 * t ** 1.5; y = 6 + 13 * t ** .6; w.rope((x, y, z), (x + W / 4, y, z), .5, .05)
            secs = []
            for i in range(8): t = .14 + i / 7 * .82; y = 6 + 13 * t ** .6; z = 21.6 - 27 * t ** 1.5; row = [(x + .3 + (W / 4 - .6) * u / 6, y - .25 - 1.1 * math.sin(u / 6 * PI) * (.6 + .4 * math.sin(i * .8)), z) for u in range(7)]; secs.append(row + [(a, b - .07, c) for a, b, c in reversed(row)])
            w.loft(secs, 'cloth' if k % 2 else 'cloth2', 0, 0)
    for k in range(5): w.box(2.2, 4.6, .3, -12 + k * 6, 9.6, 21.4, 'dark', .06)
    return w


def klipper():
    """Gelandeter Kassenklipper, 36 m: Pfeilrumpf, zwei Triebwerke, Rampe offen."""
    w = Work(47); w.at(0, 3.6, 0); w.loft([[(x, y, z) for x, y in ngon(rx, ry, 18, 2.3, PI / 18, 0, cy, -ry * .72)] for z, rx, ry, cy in ((-17, .8, .7, .4), (-14, 2.4, 1.4, .5), (-9, 4.6, 2.2, .7), (-3, 7.4, 2.7, .9), (4, 9.6, 2.9, 1), (10, 10.2, 2.8, 1), (14, 9, 2.4, 1), (16, 7, 1.8, 1))], 'hull', 1, .04, tints=('hull', 'hull', 'hull2', 'teal', 'ochre'), gap=.09, deep=.07)
    w.loft([[(x, y, z) for x, y in ngon(rx, ry, 12, 2, PI / 12, 0, 2)] for z, rx, ry in ((-13, .4, .3), (-11, 1.5, 1.2), (-8, 2, 1.7), (-5, 1.7, 1.5), (-3, .8, .7))], 'dark', 0, 0)
    for s in (-1, 1):
        w.at(s * 7.4, 2.6, 7); w.loft([[(x, y, z) for x, y in ngon(r, r, 16)] for z, r in ((-9, 1.6), (-8, 2.1), (-1, 2.3), (6, 2.1), (9, 1.7))], 'hull2', 1, .04, (False, False), ('hull2', 'steel', 'red'), .08, .06); w.at(0, 0, 8.6, PI / 2); bell(w, 1.0, 1.7, 2.2, .18, 20); w.pop(); w.lathe([(1.5, 0), (.2, .8), (0, .9)], 'dark', 16).matrix_world = w.m[-1] @ Matrix.Translation((0, 0, -8.8)) @ Euler((PI / 2, 0, 0)).to_matrix().to_4x4(); w.pop()
        for z in (-6, 9): w.beam((s * 4.6, -.6, z), (s * 5.8, -3.3, z), .4, .5, 'steel'); w.beam((s * 3.4, -.8, z), (s * 5.6, -2.6, z), .16, .16, 'brass'); w.box(1.7, .3, 2.2, s * 5.9, -3.5, z, 'iron', .08)
    w.beam((0, -.9, 12), (0, -3.6, 18.6), 4.4, .24, 'steel', .05)
    for s in (-1, 1): w.beam((s * 1.8, .2, 14.6), (s * 1.8, -2, 16.6), .12, .12, 'iron')
    w.junk(-5, 5, 0, 11, 3.8, 18, ('steel', 'iron', 'hull2'), 1.2); w.pop()
    for x, z in ((5, 17), (6.6, 18.4), (4.4, 19.6), (-4.6, 18)): w.box(1.4, 1.1, 1.8, x, .4, z, w.r.choice(('ochre', 'teal', 'red')), .08, ry=w.r.random())
    return w


def nebelharfe():
    """Nebelharfe, 19 m: ein gebogener Rahmen mit Saiten, an denen sich nachts die Feuchte absetzt. Unten Rinne, Filter und Tank."""
    w = Work(53); bow = [(0, -1.8, 0), (.1, 2.4, 0), (.7, 6.4, 0), (2, 10.4, 0), (4.2, 14, 0), (7.4, 16.8, 0), (11.4, 18.3, 0)]
    w.tube(bow, [.78, .7, .6, .5, .4, .3, .16], 'hull', 12); w.tube([(x + .5, y - .75, .42) for x, y, _ in bow[1:6]], .12, 'brass', 7)
    for (x, y, _), k in zip(bow[1:6], (1.05, .92, .8, .66, .52)): w.lathe([(k, -.22), (k + .12, 0), (k, .22)], 'iron', 14, bevel=.03).matrix_world = Matrix.Translation((x, y, 0)) @ Euler((0, 0, -.12 - y * .045)).to_matrix().to_4x4()
    high = lambda x: next((a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) for a, b in zip(bow[1:], bow[2:]) if a[0] <= x <= b[0]), 18.2)
    w.box(11.8, .5, 1.7, 6.2, 2.1, 0, 'teal', .08); w.box(11.2, .3, 1.1, 6.2, 2.45, 0, 'dark', .03)
    for i in range(27):
        x = .95 + i * .39
        for z in (-.42, .42): w.tube([(x, 2.4, z), (x + .04, high(x) - .2, z * .3)], .035, 'steel', 4)
    for x in (3.4, 7.2, 11): w.beam((x, 2, 0), (x + .5, -1.4, 0), .34, .5, 'iron', .04)
    w.at(-2.7, 0, 1.4); w.lathe([(1.5, -1.2), (1.5, 2.2), (1.25, 2.7), (.5, 2.95), (.5, 3.3), (0, 3.35)], 'ochre', 22, bevel=.06); w.lathe([(1.58, .3), (1.64, .5), (1.58, .7)], 'iron', 22); w.pop()
    w.tube([(.9, 2, .6), (-.5, 1.7, 1), (-1.5, 1.6, 1.3)], .2, 'brass', 8); w.box(2.6, 1, 2.6, 0, -.3, 0, 'stone', .2, top=.84)
    for z in (-6.4, 6.4): w.rope((7.4, 16.6, 0), (5.2, -.6, z), .5, .05); w.box(.9, .7, .9, 5.2, -.2, z, 'stone', .12)
    w.lathe([(0, 18.3), (.2, 18.5), (0, 18.8)], 'cool', 8).matrix_world = Matrix.Translation((11.5, 0, 0)); return w


# ================================================================ Arena: Schattenmarkt
def segel(seed, tints):
    """Sonnensegel zwischen zwei Felswaenden: 44 x 13 m, aus Bahnen genaeht, geflickt, eingerissen. Zugseile reichen bis in den Fels."""
    w = Work(seed); R = w.r; W, D, NX, NZ = 22, 13, 26, 11; ph = R.uniform(0, 6)
    def at(u, v): return V((u * W * (1 - .1 * (1 - abs(2 * v - 1) ** 1.6) * abs(u) ** 6), -3.6 * (1 - abs(u) ** 1.8) - .9 * math.sin(v * PI) * (1 - u * u) + .2 * math.sin(u * 8 + ph + v * 2.4) + .12 * math.sin(v * 13 + u * 5), (v - .5) * D * (1 - .13 * (1 - abs(u) ** 1.5))))
    bm = bmesh.new(); g = [[bm.verts.new(at(i / NX * 2 - 1, j / NZ)) for j in range(NZ + 1)] for i in range(NX + 1)]; torn = {(R.randrange(3, NX - 3), R.choice((0, NZ - 1))) for _ in range(5)}; torn |= {(i + 1, j) for i, j in list(torn)[:3]}; patch = {(R.randrange(1, NX - 2), R.randrange(1, NZ - 1)): R.choice(tints) for _ in range(9)}
    for i in range(NX):
        for j in range(NZ):
            if (i, j) in torn: continue
            f = bm.faces.new((g[i][j], g[i][j + 1], g[i + 1][j + 1], g[i + 1][j])); f.material_index = MI[patch.get((i, j)) or tints[(i // 4 + seed) % len(tints)]]
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.07); w.add(bm, None, 0)
    for v in (0, 1): w.tube([at(i / 20 * 2 - 1, v) + V((0, .05, 0)) for i in range(21)], .09, 'rubber', 6)
    for i in range(0, NX + 1, 4): u = i / NX * 2 - 1; w.tube([at(u, j / 8) + V((0, .07, 0)) for j in range(9)], .06, 'cloth2', 5)
    for s in (-1, 1):
        for v, z in ((0, -9), (.5, 0), (1, 9)): a = at(s, v); w.rope(a, (s * W * 1.42, a.y + R.uniform(2.4, 6), z + R.uniform(-1, 1)), .35, .075); w.lathe([(.24, -.12), (.34, 0), (.24, .12)], 'steel', 10).matrix_world = Matrix.Translation(a)
    for u in (-.62, -.2, .24, .66): p = at(u, R.choice((0, 1))); w.tube([p, p - V((0, 1.5, 0))], .03, 'rubber', 4); w.lathe([(0, -2.5), (.34, -2.3), (.42, -1.9), (.3, -1.55), (0, -1.45)], 'warm', 10).matrix_world = Matrix.Translation(p); w.lathe([(.44, -1.56), (.5, -1.5), (.14, -1.3)], 'iron', 10).matrix_world = Matrix.Translation(p)
    return w


# ================================================================ Duenenpass: Sturmwacht
def klinge(w, s, line, wide, deep, tints=('hull2', 'hull2', 'hull', 'ochre')):
    """Eine Klinge aus Panzersegmenten. line = [(y, Massstab, x, z)], jedes Segment mit eigener Fuge."""
    form = [(-1, -.12), (-.62, -.72), (0, -1), (.7, -.7), (1, 0), (.7, .7), (0, 1), (-.62, .72), (-1, .12)]; at = lambda y: next(((l0, l1, (y - l0[0]) / (l1[0] - l0[0])) for l0, l1 in zip(line, line[1:]) if y <= l1[0]), (line[-2], line[-1], 1)); y = line[0][0]; n = 0
    while y < line[-1][0] - .5:
        h = min(w.r.uniform(4.6, 8.2), line[-1][0] - y); sec = []
        for yy, e in ((y, .94), (y + .35, 1), (y + h - .5, 1), (y + h - .12, .94)):
            l0, l1, t = at(yy); k, dx, dz = (l0[i] + (l1[i] - l0[i]) * t for i in (1, 2, 3)); sec.append([(s * (dx + x * wide * k * e), yy, z * deep * k * e + dz) for x, z in form])
        w.loft(sec, 'dark' if n % 7 == 6 else w.r.choice(tints[:3]), 0, .09)
        l0, l1, t = at(y + h * .5); k, dx, dz = (l0[i] + (l1[i] - l0[i]) * t for i in (1, 2, 3))
        if n % 2: w.box(.5, h * .5, 1.1 * k * deep, s * (dx + wide * k * .84), y + h * .5, dz, w.r.choice(('steel', 'hull', 'ochre')), .12)
        if n % 3 == 1: w.box(.16, h * .62, .5, s * (dx + wide * k * 1.0), y + h * .5, dz + deep * k * .1, 'cool', .03)
        y += h; n += 1


def pylon():
    """Sturmpylon, 82 m: zwei Klingen, dazwischen Feldspulen, die den Sandsturm von der Rinne fernhalten."""
    w = Work(59)
    for s in (-1, 1):
        klinge(w, s, [(-8, 1.5, 7.6, 0), (4, 1.24, 6.8, 0), (16, 1, 5.7, .4), (30, .86, 4.9, 1.2), (46, .7, 4.3, 2.6), (60, .55, 3.9, 4.4), (72, .4, 3.7, 6.6), (82, .16, 3.6, 9)], 2.5, 7.6)
        for y, x in ((22, 5.2), (43, 4.4), (63, 3.8)): w.box(2.6, 2.2, 5.4 - y * .04, s * (x - 1.6), y, 1 + y * y * .0012, 'iron', .2)
    for i in range(11): y = 9 + i * 5.6; t = y / 81; dx = 6.2 - 2.6 * t; z = .6 + 6 * t * t; w.beam((-dx, y, z), (dx, y, z), .8 - .3 * t, 2.4 - 1.2 * t, 'iron', .08); w.box(2 * dx - 3.4 + 1.4 * t, .34, 1.2 - .5 * t, 0, y - .6, z, 'cool', .03)
    w.loft([[(x, y, z) for x, z in ngon(q, q * 1.12, 10, 3.4, PI / 10)] for y, q in ((-9, 15), (1, 14), (2.2, 13), (2.8, 11.6))], 'stone', 0, .25)
    for k in range(4): a = k * PI / 2 + PI / 4; w.beam((math.cos(a) * 15.5, -2, math.sin(a) * 15.5), (math.cos(a) * 7.4, 13, math.sin(a) * 7.4), 1.3, 2, 'hull', .14); w.box(4, 3.4, 4, math.cos(a) * 14.6, 1, math.sin(a) * 14.6, 'stone', .3, ry=-a)
    w.tube([(9, 2, 3), (11, 6, 4), (8.4, 11, 2.6)], .55, 'brass', 10); w.tube([(-9, 2, -3), (-11.6, 7, -2), (-7.8, 13, -1)], .55, 'brass', 10); w.junk(-9, 9, 8, 12, 2.8, 10, ('steel', 'ochre', 'iron'), 2.4)
    for s in (-1, 1): w.lathe([(0, 82), (.4, 82.6), (0, 83.4)], 'alarm', 8).matrix_world = Matrix.Translation((s * 3.6, 0, 9))
    return w


def ecke(rx, rz, a, power=5.0):
    """Punkt und Richtung auf einem Rechteck mit runden Ecken."""
    c, q = math.cos(a), math.sin(a); r = (abs(c / rx) ** power + abs(q / rz) ** power) ** (-1 / power); x, z = c * r, q * r; n = V((math.copysign(abs(x / rx) ** (power - 1) / rx, x), 0, math.copysign(abs(z / rz) ** (power - 1) / rz, z))).normalized(); return x, z, n


def block(seed):
    """Stadtblock, rund 60 x 46 m: vier Terrassen, Kuppeln, Aussentreppen, Windfaenger, Segel."""
    w = Work(seed); R = w.r; y, rx, rz, cx, cz = 0, R.uniform(27, 31), R.uniform(20, 24), 0, 0
    for lvl in range(4):
        h = R.uniform(6.2, 8.4) + (1.6 if lvl == 0 else 0); m = 'clay' if (lvl + seed) % 3 == 0 else 'plaster'; ring = lambda k, yy: [(cx + ecke(rx * k, rz * k, a / 36 * 2 * PI)[0], yy, cz + ecke(rx * k, rz * k, a / 36 * 2 * PI)[1]) for a in range(36)]
        w.loft([ring(1.05 if lvl == 0 else 1.012, y - (7 if lvl == 0 else .5)), ring(1.0, y + 1.2), ring(.975, y + h - .7), ring(1.02, y + h - .55), ring(1.02, y + h + .55), ring(.985, y + h + .6), ring(.98, y + h - .02)], m, 0, .1)
        per = 4 * (rx + rz); n = int(per / 5.4)
        for k in range(n):
            a = (k + .5) / n * 2 * PI + .1 * lvl; x, z, d = ecke(rx * .99, rz * .99, a); q = R.random()
            if abs(math.sin(a * 2)) > .985: continue
            w.at(cx + x, y + h * R.uniform(.46, .58), cz + z, 0, math.atan2(d.x, d.z))
            if q < .62: w.box(1.9, 2.7, .7, 0, 0, 0, 'clay' if m == 'plaster' else 'plaster', .14); w.box(1.05, 1.9, .3, 0, 0, .34, 'warm' if R.random() < .42 else 'dark', .02); w.box(2.1, .22, .9, 0, 1.4, .4, 'stone', .05)
            elif q < .76: w.box(3.6, .3, 2, 0, -1.6, 1, 'stone', .08); w.box(3.6, .8, .14, 0, -1.1, 1.95, 'iron', .04); w.box(1.5, 2.8, .4, 0, 0, .1, 'dark', .05)
            elif q < .86 and lvl < 2: w.at(0, .9, 2.0, .42); w.box(4.4, .1, 4, 0, 0, 0, R.choice(('cloth', 'cloth2', 'teal')), .02); w.pop(); [w.beam((e * 2, -3.4, 3.6), (e * 2, .1, 3.7), .13, .13, 'iron', .02) for e in (-1, 1)]
            else: w.box(1.4, 1.8, 1, 0, .2, .4, 'steel', .1); w.tube([(.4, -.8, .5), (.4, -h * .45, .5)], .14, 'brass', 6)
            w.pop()
        for k in range(3 if lvl else 5): a = R.uniform(0, 6.28); x, z, d = ecke(rx * .8, rz * .8, a); w.at(cx + x, y + h, cz + z, 0, a); w.box(R.uniform(1.6, 3), R.uniform(.9, 2), R.uniform(1.6, 3), 0, .7, 0, R.choice(('steel', 'ochre', 'teal', 'hull2')), .1); w.pop()
        y += h; nx, nz = rx * R.uniform(.62, .78), rz * R.uniform(.6, .78); mx, mz = cx + (rx - nx) * R.uniform(-.8, .8), cz + (rz - nz) * R.uniform(-.8, .5)
        if lvl in (1, 2): w.at(cx - (mx - cx) * 1.1 + R.uniform(-3, 3), y - .4, cz - (mz - cz) * 1.4 + 2); dome(w, R.uniform(4.6, 6.4), R.uniform(4, 5.6), 1.6, R.choice((0, 6, 8)), R.choice(('plaster', 'clay')), True, 32); w.pop()
        rx, rz, cx, cz = nx, nz, mx, mz
    w.at(cx, y - .5, cz); dome(w, min(rx, rz) * .82, min(rx, rz) * .74, 1.8, 9, 'plaster', True, 40); w.pop()
    for k in range(3): x = cx + (k - 1) * 3.2 - 6; w.box(1.5, 9, 3, x, y + 2, cz - rz * .5, 'clay', .2, top=.9); w.box(1.9, .5, 3.4, x, y + 6.7, cz - rz * .5, 'stone', .1); w.box(1.1, 2.2, 3.1, x, y + 4.8, cz - rz * .5, 'dark', .04)
    w.tube([(cx + rx * .6, y - 1, cz), (cx + rx * .6, y + 15, cz)], [.3, .1], 'steel', 7); w.lathe([(0, 0), (.3, .3), (0, .7)], 'alarm', 6).matrix_world = Matrix.Translation((cx + rx * .6, y + 15, cz)); w.beam((cx + rx * .6 - 2, y + 10, cz), (cx + rx * .6 + 2, y + 10.4, cz), .12, .12, 'steel'); return w


def arkade(seed):
    """Bogengang am Streckenrand, ein Joch von 24 m. Strasse bei x < 0, die Zeile laeuft in z."""
    w = Work(seed); R = w.r; turn = Euler((0, -PI / 2, 0)).to_matrix().to_4x4()
    arc = [(3 - 2.15 * math.cos(t), 4.6 + 2.5 * math.sin(t)) for t in (i / 8 * PI for i in range(9))]
    for k in range(4):
        z = k * 6; w.at(0, 0, z); w.slab([(0, -6), (0, 9.6), (6, 9.6), (6, -6), (5.15, -6)] + list(reversed(arc)) + [(.85, -6)], 1.3, 'plaster' if seed % 2 else 'clay', .12, Matrix.Translation((.65, 0, 0)) @ turn)
        w.box(1.9, 5.4, 1.5, .5, 2, 0, 'clay' if seed % 2 else 'plaster', .16, top=.9); w.box(2.2, .5, 1.9, .5, 4.7, 0, 'stone', .1)
        w.box(.6, 6, 5, 5.2, 2.6, 3, 'dark' if R.random() < .5 else 'stone', .05); w.box(.4, 2.6, 1.4, 4.8, 1.2, 1.6, 'soot', .04); w.box(.3, .5, 1.6, 4.7, 4, 3.6, 'warm', .03)
        if R.random() < .75: w.box(1.5, 1, 3.4, 2.6, .5, 3, R.choice(('ochre', 'teal', 'stone')), .08); w.junk(2, 3.2, 1.8, 4.2, 1, 4, ('ochre', 'teal', 'red', 'steel', 'brass'), .7)
        if R.random() < .7: w.at(-1.2, 5.5, 3, 0, 0, .3); w.box(3.6, .09, 4.6, 0, 0, 0, R.choice(('cloth', 'cloth2', 'cloth', 'teal')), .02); w.pop(); w.beam((-2.7, 5, 1), (.4, 6.6, 1), .1, .1, 'iron', .02); w.beam((-2.7, 5, 5), (.4, 6.6, 5), .1, .1, 'iron', .02)
        w.lathe([(0, .5), (.28, .35), (.3, 0), (0, -.1)], 'warm', 10).matrix_world = Matrix.Translation((-.5, 6.9, z)); w.beam((-.5, 7.4, z), (.3, 7.6, z), .08, .08, 'iron', .01)
        w.pop()
    w.box(8, .8, 24, 4.2, 9.9, 12, 'stone', .12); w.box(6.6, 1.6, 24, 4.2, -3, 12, 'stone', 0)
    for k in range(3):
        z = 4 + k * 8 + R.uniform(-.8, .8); h = R.uniform(4, 8.4); q = R.uniform(4.6, 7.4); w.box(R.uniform(4.6, 6), h, q, 4.8, 10.3 + h / 2, z, R.choice(('plaster', 'clay', 'plaster')), .28, top=.95); w.box(5.4, .5, q + .5, 4.8, 10.3 + h, z, 'stone', .1)
        for e in (-1, 1): w.at(2.0, 10.3 + h * .52, z + e * q * .24); w.box(.5, 2, 1.3, 0, 0, 0, 'clay', .1); w.box(.3, 1.4, .8, -.2, 0, 0, 'warm' if R.random() < .5 else 'dark', .02); w.pop()
        if R.random() < .5: w.at(4.8, 10.2 + h, z); dome(w, q * .42, q * .36, .6, R.choice((0, 5)), 'plaster', True, 22); w.pop()
        else: w.junk(3, 6.4, z - q * .3, z + q * .3, 10.5 + h, 4, ('steel', 'iron', 'ochre'), 1.5); w.tube([(4, 10 + h, z), (4.1, 15 + h, z)], .06, 'steel', 5)
    w.tube([(-.4, 8.7, 0), (-.4, 8.7, 24)], .2, 'brass', 7, False); w.tube([(-.4, 8.2, 0), (-.4, 8.2, 24)], .13, 'rubber', 6, False); return w


def klammrad():
    """Klammrad, 24 m: senkrechter Rotor mit drei verdrehten Blaettern. Dreht sich um y im Wind, der durch die Klamm zieht."""
    w = Work(71); w.tube([(0, 0, 0), (0, 24, 0)], .5, 'steel', 14); turn = lambda k, y: k * 2 * PI / 3 + y * .062
    for k in range(3):
        secs = []
        for i in range(15):
            y = .8 + i * 1.6; a = turn(k, y); r = 6.3 - 1.1 * (abs(i - 7) / 7) ** 2; c, q = math.cos(a), math.sin(a); e = 1 - .35 * (abs(i - 7) / 7) ** 3
            secs.append([(c * (r + n) - q * t * e, y, q * (r + n) + c * t * e) for t, n in ((-1.7, 0), (-1, .24), (.1, .34), (1.1, .2), (1.7, 0), (1.1, -.12), (.1, -.18), (-1, -.12))])
        w.loft(secs, 'red', 1, .03, tints=('red', 'red', 'hull', 'hull2'), gap=.06, deep=.035)
        for y in (2.6, 12, 21.4): a = turn(k, y); w.beam((0, y, 0), (math.cos(a) * 6.2, y, math.sin(a) * 6.2), 1, .24, 'iron', .05)
    for y in (2.6, 12, 21.4): w.lathe([(.5, y - .9), (1.15, y - .6), (1.15, y + .6), (.5, y + .9)], 'dark', 18, bevel=.05)
    return w


def klammarm():
    """Ausleger des Klammrads: steckt mit der Wurzel im Fels (x < 0) und haelt den Rotor bei x = 13 zwischen zwei Lagern."""
    w = Work(73); R = w.r
    for y in (-.6, 25.2):
        for s in (-1, 1): w.beam((-7, y, s * 3), (13, y, s * .7), .62, 1, 'iron', .08); w.beam((-7, y + (2.6 if y > 0 else -2.6), s * 2.6), (11, y + (.6 if y > 0 else -.6), s * .6), .4, .5, 'rust', .05)
        for i in range(8): x = -5.6 + i * 2.35; d = 3 - (x + 7) / 20 * 2.3; w.beam((x, y, -d), (x + 2.35, y, d - .27), .22, .3, 'iron', .03); w.beam((x, y, -d), (x, y, d), .24, .34, 'steel', .03)
        w.lathe([(1.7, y - .5), (1.9, y - .3), (1.9, y + .3), (1.7, y + .5), (.6, y + .5), (.6, y - .5), (1.7, y - .5)], 'steel', 26, bevel=.05).matrix_world = Matrix.Translation((13, 0, 0))
        w.box(3, 7, 9, -4.6, y, 0, 'stone', .3); w.junk(-1.5, 6, -1.4, 1.4, y + .5, 5, big=1)
    w.at(9.4, -2.7, 0); w.box(5.4, 3.2, 3.2, 0, 0, 0, 'teal', .22); w.box(.3, 2, 2.2, 2.8, 0, 0, 'dark', .05)
    for i in range(6): w.box(.18, 2.6, 3.5, -2 + i * .75, 0, 0, 'hull2', .03)
    w.pop(); w.tube([(6.7, -3, 0), (3, -4.4, .6), (-1, -3.6, 1), (-6, -4, 1.2)], .3, 'rubber', 8)
    for s in (-1, 1): w.rope((-6, 35, s * 3.4), (12.6, 25.9, s * .6), .4, .09); w.beam((-6.4, 1, s * 2.4), (-6.4, 24.4, s * 2.4), .5, .7, 'iron', .06)
    for x in (13, 5): w.lathe([(0, 26), (.3, 26.3), (.3, 26.8), (0, 27)], 'alarm' if x > 9 else 'warm', 9).matrix_world = Matrix.Translation((x, 0, 0))
    return w


def pflug():
    """Duenenpflug, 58 m: Sandernter mit zwei Schaufelraedern, seit Jahren stehen geblieben."""
    w = Work(61); R = w.r; w.at(0, 6.4, 0); w.loft([[(x, y, z) for x, y in ngon(rx, ry, 18, 3.4, PI / 18, 0, cy)] for z, rx, ry, cy in ((-20, 7, 4.6, 5.4), (-16, 8.6, 6, 6), (-6, 9, 6.8, 6.6), (6, 9, 6.8, 6.6), (16, 8.4, 5.8, 6), (22, 7, 4.4, 5))], 'ochre', 1, .06, tints=('ochre', 'ochre', 'hull2', 'rust', 'hull'), gap=.14, deep=.1, skip=.05)
    for z in (-10, -2, 6, 14): w.box(13, 1.4, 4.6, 0, 13.4, z, 'hull2', .1); w.box(4, 1.2, 2.2, R.uniform(-3, 3), 14.6, z, 'steel', .08)
    for x in (-4.4, 4.4): w.tube([(x, 13, 16), (x, 22, 16.5), (x * 1.1, 24, 18)], .9, 'rust', 14)
    w.at(0, 9.8, -19, -.12); w.box(9, 4.2, 5, 0, 0, 0, 'hull', .22, top=.86)
    for i in range(5): w.box(1.3, 1.3, .3, -3.2 + i * 1.6, .7, -2.5, 'warm' if i in (1, 2) else 'dark', .04)
    w.pop(); w.pop()
    for s in (-1, 1):  # Schaufelraeder und Ausleger
        w.beam((s * 5, 10, -18), (s * 6.4, 7.4, -30), 1.5, 2.2, 'iron', .12); w.beam((s * 2.8, 10, -18), (s * 3.6, 7.4, -30), 1.1, 1.6, 'iron', .1); w.at(s * 5, 7.2, -31, 0, 0, PI / 2)
        w.lathe([(6.2, -.9), (6.8, -.9), (6.8, .9), (6.2, .9), (6.2, -.9)], 'iron', 36, bevel=.06); w.lathe([(0, -1.2), (1.5, -1.2), (1.5, 1.2), (0, 1.2)], 'steel', 20, bevel=.08)
        for k in range(12):
            a = k / 12 * 2 * PI; c, q = math.cos(a), math.sin(a); w.beam((c * 1.3, 0, q * 1.3), (c * 6.3, 0, q * 6.3), .3, .5, 'rust'); w.at(c * 7.1, 0, q * 7.1, 0, -a); w.box(1.7, 2.6, .2, 0, 0, .7, 'steel', .04); w.box(.2, 2.6, 1.5, -.75, 0, 0, 'steel', .04)
            for y in (-1.25, 1.25): w.box(1.6, .16, 1.4, 0, y, 0, 'rust', .03)
            w.pop()
        w.pop()
        for z in (-9, 9):  # Raupen
            w.at(s * 9.6, 2.6, z); prof = [(-6.4, .2), (-5.4, -2.4), (5.4, -2.4), (6.4, .2), (5.2, 2.4), (-5.2, 2.4)]; turn = Euler((0, PI / 2, 0)).to_matrix().to_4x4(); w.slab(prof, 3.4, 'dark', .2, turn)
            for a, b in zip(prof, prof[1:] + prof[:1]):
                n = max(2, round(math.dist(a, b) / 1.15))
                for k in range(n): t = (k + .5) / n; x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t; w.at(0, 0, 0, 0, PI / 2); w.box(.86, .34, 3.9, x, y, 0, 'iron', .06, rz=math.atan2(b[1] - a[1], b[0] - a[0])); w.pop()
            w.box(2.4, 3, 6, -s * 2.2, 2.2, 0, 'hull2', .14); w.pop()
    w.beam((0, 13, 20), (0, 19, 44), 2.6, 1.2, 'rust', .1)
    for k in range(8): w.beam((-1.6, 13.4 + k * .75, 21.6 + k * 3), (1.6, 13.4 + k * .75, 21.6 + k * 3), .3, .9, 'iron')
    w.box(4.2, 3, 4, 0, 19.4, 45, 'ochre', .16); w.junk(-7, 7, -14, 14, 19.4, 16, big=1.8); return w


def poller():
    """Streckenmarke: gekippter Pfosten mit Lichtschlitz, halb zugeweht."""
    w = Work(67); w.box(.9, 1.6, .9, 0, 0, 0, 'stone', .14, top=.8); w.loft([[(x, y, z) for x, z in ngon(.34 * k, .5 * k, 8, 2.6, PI / 8)] for y, k in ((.6, 1), (2.6, .86), (4.6, .7), (5.1, .5))], 'hull2', 0, .05); w.box(.12, 1.7, .4, .28, 3.5, 0, 'warm', .02); w.box(.12, 1.7, .4, -.28, 3.5, 0, 'warm', .02); w.tube([(0, 1.2, .5), (.3, .4, 1), (.2, -.6, 1.8)], .07, 'rubber', 6); return w


# ================================================================ Tunnelauskleidungen: abgewickelt. x = Bogenlaenge 0 … 1 mal 60 m, y = in den Raum hinein, z = 0 … 24 m
def relief_rumpf():
    w = Work(71); R = w.r; A = 60
    for z in (0, 8, 16):
        w.box(A, .2, 1.7, A / 2, 1.28, z + 4, 'iron', .05); w.box(A, .18, 1.2, A / 2, .06, z + 4, 'rust', .04); w.box(A, 1.2, .26, A / 2, .68, z + 4, 'hull2', .04)
        for x in range(2, A, 4): w.box(.16, 1.1, 1.3, x + R.uniform(-.3, .3), .66, z + 4, 'iron', .03)
    for i in range(12):
        x0 = i * 5 + .2
        for z in (0, 8, 16):
            for zz, d in ((z + .1, 2.9), (z + 5, 2.9)):
                if R.random() < .1: w.box(4.4, .1, d, x0 + 2.4, -.2, zz + d / 2, 'soot', 0); continue
                m = R.choice(('hull', 'hull2', 'hull', 'red', 'teal' if i % 5 == 0 else 'hull2')); w.box(4.6, .22, d, x0 + 2.4, R.uniform(.04, .16), zz + d / 2, m, .06, rz=R.uniform(-.01, .01))
                if R.random() < .5: w.box(R.uniform(.8, 2.6), .2, R.uniform(.6, 1.8), x0 + R.uniform(1.5, 3.4), .3, zz + d / 2, R.choice(('steel', 'hull2', 'iron')), .04)
    for x, r, m in ((4.2, .34, 'brass'), (5.2, .22, 'steel'), (6, .3, 'rust'), (54.6, .3, 'steel'), (55.8, .42, 'brass'), (22, .16, 'rubber'), (22.6, .2, 'rubber'), (23.2, .14, 'rubber'), (39, .22, 'steel')): w.tube([(x, .72, 0), (x, .72, 24)], r, m, 9, False)
    for x in (13, 47): w.box(.6, .24, 24, x, .5, 12, 'iron', .04); w.box(.3, .12, 22, x, .68, 12, 'warm', .02)
    for z in (4.1, 12.3, 20.2): w.box(2.4, .5, .7, 30 + R.uniform(-4, 4), 1.5, z, 'steel', .08); w.box(1.8, .1, .4, 30, 1.8, z, 'cool', .02)
    for _ in range(7): x, z = R.uniform(14, 46), R.uniform(1, 22); w.tube([(x, .7, z), (x + .6, R.uniform(1.6, 3), z + .6), (x + R.uniform(-1, 1.6), .7, z + R.uniform(1, 2.4))], .07, 'rubber', 5)
    return w


def relief_stadt():
    """Bewohnter Tunnel der Arena: Werkstattbuchten zwischen gemauerten Boegen. Rolltore aus Lamellen, offene Regale mit Behaeltern, Lueftergitter, Leitungsbuendel, geflickte Tuecher. Keine grosse Flaeche bleibt glatt."""
    w = Work(73); R = w.r; A = 60; w.box(A, .1, 24, A / 2, -.62, 12, 'soot', 0)
    def shutter(x0, x1, z0, z1, up):  # Rolltor, `up` = wie weit es offen steht (Anteil)
        n = 15; d = (x1 - x0) / n
        for k in range(n):
            if (k + .5) / n < up: continue
            w.box(d * .86, .13, z1 - z0 - .3, x0 + (k + .5) * d, -.06 + R.uniform(-.015, .015), (z0 + z1) / 2, 'rust' if R.random() < .13 else 'hull2' if k % 5 else 'iron', .035, rz=.17)
        for z in (z0, z1): w.box(x1 - x0, .34, .2, (x0 + x1) / 2, .04, z, 'iron', .05)
        w.box(.34, .4, z1 - z0, x0 + (x1 - x0) * up, .06, (z0 + z1) / 2, 'ochre', .06)
    def shelves(x0, x1, z0, z1):  # Regal in der offenen Bucht: Kisten, Flaschen, Rollen
        for k in range(4):
            x = x0 + (k + .3) * (x1 - x0) / 4; w.box(.1, .52, z1 - z0 - .4, x, -.3, (z0 + z1) / 2, 'iron', .02); z = z0 + .4
            while z < z1 - .5:
                g = R.uniform(.34, .8); q = R.random()
                if q < .5: w.box(R.uniform(.45, 1), .42, g, x + .6, -.26, z + g / 2, R.choice(('hull2', 'rust', 'ochre', 'iron', 'steel')), .05, ry=R.uniform(-.09, .09))
                elif q < .8: w.tube([(x + .12, -.24, z + g / 2), (x + R.uniform(.7, 1.05), -.24, z + g / 2)], g * .32, R.choice(('steel', 'brass', 'rust')), 10)
                z += g + R.uniform(.05, .22)
    def grille(x, z, r):  # runder Luefter mit Schaufeln
        w.at(x, -.1, z); w.lathe([(r, 0), (r * 1.12, .12), (r * 1.12, .4), (r * .96, .48), (r * .9, .3), (r * .9, 0)], 'steel', 26, bevel=.03); w.lathe([(0, .34), (r * .2, .3), (r * .24, 0)], 'dark', 12, bevel=.02)
        for k in range(8): a = k / 8 * 2 * PI; w.box(r * .66, .05, r * .3, math.cos(a) * r * .54, .12, math.sin(a) * r * .54, 'hull2', .015, rx=.55, ry=-a)
        w.pop()
    for x, sg in ((1.4, 1), (A - 1.4, -1)):  # Sockel aus versetzten Bloecken, mit Schmutzrinne
        for i in range(12): d = R.uniform(1.75, 1.98); w.box(2.9 + R.uniform(-.1, .16), .62, d, x, .18 + R.uniform(-.03, .05), 1 + i * 2, 'stone' if i % 3 else 'clay', .13)
        w.box(.34, .3, 24, x + sg * 1.86, .2, 12, 'iron', .05)
    for bay, z in enumerate((0, 8, 16)):
        # gemauerter Bogen: Quader mit Fugen, darauf ein genietetes Zugband
        for i in range(20): w.box(2.78, .92 + R.uniform(-.05, .07), 1.66 + R.uniform(-.06, .05), 1.5 + i * 3, .34, z + 1, 'clay' if (i * 7 + bay) % 5 else 'stone', .15, rz=R.uniform(-.012, .012))
        w.box(A, .14, .62, A / 2, .92, z + 1, 'iron', .05)
        for i in range(30): w.lathe([(0, .12), (.07, .11), (.1, .04), (.1, 0)], 'steel', 7).matrix_world = Matrix.Translation((1 + i * 2, .98, z + 1 + (.2 if i % 2 else -.2)))
        for k, (x0, sg) in enumerate(((3.6, 1), (A - 3.6, -1))):  # Buchten links und rechts
            lo, hi = (x0 + .4, x0 + 8.4) if sg > 0 else (x0 - 8.4, x0 - .4); kind = (bay * 2 + k) % 3
            if kind == 0: shutter(lo, hi, z + 2.4, z + 7.6, R.choice((0, .3, .45)));
            if kind == 0: shelves(lo, lo + 3.4, z + 2.7, z + 7.3)
            if kind == 1:
                shelves(lo, hi, z + 2.6, z + 7.4)
                for q in range(7): w.rope((lo + .3, .34, z + 2.7 + q * .74), (hi - .2, .3, z + 2.7 + q * .74 + R.uniform(-.2, .2)), .12, .03)
            if kind == 2:
                for q in range(4):
                    for v in range(3): w.box(1.84, .2 + R.uniform(0, .1), 1.6, lo + 1 + q * 2, R.uniform(-.2, .04), z + 3.35 + v * 1.68, R.choice(('hull2', 'iron', 'hull2', 'rust', 'hull')), .07, rz=R.uniform(-.02, .02)); w.lathe([(0, .06), (.08, .05), (.08, 0)], 'steel', 6).matrix_world = Matrix.Translation((lo + .3 + q * 2, .1, z + 2.7 + v * 1.68))
                grille((lo + hi) / 2, z + 5, 1.35)
            # Rahmen der Bucht, Lampe ueber dem Eingang, Tuch auf Stangen
            for zz in (z + 2.05, z + 7.95): w.box(8.6, .74, .5, (lo + hi) / 2, .22, zz, 'plaster', .13); w.box(8.2, .16, .22, (lo + hi) / 2, .64, zz, 'rust', .04)
            top = hi if sg > 0 else lo; w.box(.6, .8, 6.2, top, .26, z + 5, 'clay', .14); w.box(.2, .22, 2.3, top - sg * .5, .52, z + 5, 'warm', .03); w.box(.36, .16, 2.7, top - sg * .5, .42, z + 5, 'iron', .04)
            if R.random() < .75:
                m = R.choice(('cloth', 'cloth2')); u0 = top - sg * .1; zs = [z + 2.4 + i * .58 for i in range(10)]
                for i in range(9):  # geflicktes Tuch: Bahnen mit Durchhang, am Saum ausgefranst
                    zq = (zs[i] + zs[i + 1]) / 2; sag = .34 * math.sin(PI * (i + .5) / 9); w.box(2.7 + R.uniform(-.25, .1), .035, .57, u0 - sg * 1.3, .98 - sag + .06 * math.sin(i * 2.3), zq, m if i % 4 else 'cloth2' if m == 'cloth' else 'cloth', .01, rz=sg * (.5 + .05 * math.sin(i * 1.7)))
                for zz in (z + 2.4, z + 7.6): w.tube([(u0, .3, zz), (u0 - sg * 2.6, 1.62, zz)], .045, 'iron', 6)
        # Gewoelbe: Ziegelrippen mit Putzresten, Kabelbahn und Lampen im Scheitel
        for x in range(14, 47, 2):
            for q in range(3):
                if R.random() < .06: continue
                w.box(1.8 + R.uniform(-.08, .1), .34 + R.uniform(-.06, .1), 1.9 + R.uniform(-.08, .06), x + (.6 if q % 2 else 0), -.12, z + 3 + q * 2, R.choice(('clay', 'clay', 'stone', 'plaster')), .1, rz=R.uniform(-.015, .015), rx=R.uniform(-.015, .015))
        w.box(1.5, .1, 7.6, 30, .52, z + 4, 'iron', .03)
        for x, r, m in ((29.5, .09, 'rubber'), (29.8, .12, 'rubber'), (30.2, .07, 'brass'), (30.5, .1, 'rubber')): w.tube([(x, .64, z), (x + R.uniform(-.06, .06), .62, z + 4), (x, .64, z + 8)], r, m, 7, False)
        w.at(30, .5, z + 5.2); w.lathe([(0, 1.5), (.5, 1.46), (.62, 1.24), (.56, .98), (0, .96)], 'warm', 18); w.lathe([(.7, 1.52), (.78, 1.2), (.6, .8), (.2, .6), (0, .58)], 'iron', 18, bevel=.02); w.pop()
        for a in (.4, 1.9, 3.5, 5): w.box(.05, .66, .05, 30 + math.cos(a) * .7, 1.7, z + 5.2 + math.sin(a) * .7, 'iron', .01)
        w.rope((14.5, .9, z + 4.4), (28.5, .7, z + 5), -.8, .05); w.rope((31.5, .7, z + 5), (45.5, .9, z + 4.6), -.9, .04); w.rope((13, .8, z + 6.4), (47, .8, z + 3.6), -1.3, .035)
    for x, r, m in ((12.7, .2, 'rust'), (13.3, .13, 'brass'), (13.7, .09, 'steel'), (46.5, .24, 'steel'), (47.2, .14, 'rust')):
        w.tube([(x, .62, 0), (x, .62, 24)], r, m, 9, False)
        for z in range(2, 24, 4): w.lathe([(r * 1.35, -.16), (r * 1.5, -.1), (r * 1.5, .1), (r * 1.35, .16)], 'iron', 10).matrix_world = Matrix.Translation((x, .62, z)) @ Matrix.Rotation(PI / 2, 4, 'X')
    return w


def relief_sturm():
    """Sturmstollen des Duenenpasses: schraege Lamellen wie Kiemen zwischen keilfoermigen Druckspanten, Lueftertrommeln im Scheitel, Sandkaesten am Fuss."""
    w = Work(79); R = w.r; A = 60; w.box(A, .1, 24, A / 2, -.34, 12, 'soot', 0)
    for z in (0, 12):
        w.box(A, .5, 2.7, A / 2, .06, z + 1.2, 'dark', .1); w.box(A, .95, 1.15, A / 2, .62, z + 1.2, 'red', .2)
        for i, x in enumerate(range(3, A, 6)): w.box(1.5, .55, 3.1, x, .78, z + 1.2, 'steel' if i % 3 else 'ochre', .14); w.lathe([(0, 1.24), (.2, 1.22), (.24, 1.08), (.3, 1.02)], 'dark', 8).matrix_world = Matrix.Translation((x, 0, z + .3))
        for i in range(10):
            x0 = 3.2 + i * 5.95; m = R.choice(('hull2', 'iron', 'hull2', 'hull')); w.box(.42, .72, 9.2, x0 + 2.97, .22, z + 7.2, 'iron', .07)
            for j in range(7):
                if R.random() < .05: continue
                w.box(5.35, .13, 1.55, x0, .16, z + 3.4 + j * 1.26, m if R.random() < .86 else R.choice(('rust', 'ochre', 'hull')), .045, rx=-.5 + R.uniform(-.06, .06))
        for x in (15, 45): w.box(5.2, .2, .36, x, 1.12, z + 2.35, 'cool', .03); w.box(6, .34, .7, x, .92, z + 2.4, 'iron', .06)
        w.at(30, .3, z + 7.2); w.lathe([(2.7, 0), (2.9, .3), (2.9, .9), (2.6, 1.15), (2.3, 1), (2.3, 0)], 'steel', 30, bevel=.05); w.lathe([(0, 1), (.5, .95), (.62, .5), (.62, 0)], 'dark', 14, bevel=.04)
        for k in range(9): a = k / 9 * 2 * PI; w.box(1.75, .07, .62, math.cos(a) * 1.4, .5, math.sin(a) * 1.4, 'brass' if k == 0 else 'hull2', .02, rx=.5, ry=-a)
        w.pop()
    for x, s in ((1.7, 1), (A - 1.7, -1)):
        w.box(3.4, .8, 24, x, .1, 12, 'stone', .2)
        for i in range(8): w.box(2.3, .62, 2.3, x + s * .2, .72, 1.6 + i * 3 + R.uniform(-.2, .2), R.choice(('ochre', 'clay', 'ochre')), .16, ry=R.uniform(-.07, .07))
        for q, r in ((5.4, .3), (6.3, .19)): w.tube([(x + s * (q - 1.7), .95, 0), (x + s * (q - 1.7), .95, 24)], r, 'rust' if r > .2 else 'steel', 9, False)
    return w


# ================================================================ Starttore. Halbbreite der Fahrbahn 38 m, Balken zwischen 15,8 und 21,3 m
def tor_boonta():
    """Kieltor: zwei aufgestellte Triebwerksglocken, darueber der Kieltraeger des Frachters."""
    w = Work(81); R = w.r
    for s in (-1, 1):
        w.at(s * 50, 0, 0); w.lathe([(12, -6), (11.4, .8), (10.6, 1.6), (0, 1.8)], 'stone', 14, bevel=.2); w.at(0, 24.6, 0, PI, 0, 0, 1.18); bell(w, 3, 8, 16); w.pop()
        for k in range(8): a = k / 8 * 2 * PI + .2; w.beam((math.cos(a) * 10.4, 1, math.sin(a) * 10.4), (math.cos(a) * 9.6, 4.6, math.sin(a) * 9.6), .7, 1.2, 'iron', .08)
        w.lathe([(3.2, 26), (4.6, 26.6), (4.6, 28.4), (3.4, 29), (0, 29.2)], 'iron', 20, bevel=.12); w.tube([(0, 29, 0), (s * .6, 44, 0)], [.42, .16], 'steel', 8); w.lathe([(0, 44), (.4, 44.5), (0, 45)], 'alarm', 8)
        for z in (-1, 1): w.rope((s * .5, 42, 0), (-s * 30, 21.6, z * 2), 1.2, .1, 'iron')
        w.pop()
    n = 16; y = lambda x: 18.4 + 1.5 * (1 - (x / 46) ** 2)
    for i in range(n):
        a, b = -46 + i * 92 / n, -46 + (i + 1) * 92 / n
        for z in (-1.8, 1.8): w.beam((a, y(a) + 1.5, z * .8), (b, y(b) + 1.5, z * .8), .5, .6, 'iron', .06); w.beam((a, y(a) - 1.9, z), (b, y(b) - 1.9, z), .6, .7, 'iron', .06); w.web((a, y(a) - 1.7, z), (b, y(b) - 1.7, z), (b, y(b) + 1.3, z * .8), (a, y(a) + 1.3, z * .8), .2, .72, 'hull2' if i % 3 else 'rust')
        w.beam((a, y(a) - 1.9, -1.8), (a, y(a) - 1.9, 1.8), .4, .5, 'iron')
        if R.random() < .62: w.at((a + b) / 2, y((a + b) / 2) + .1, -2.15, .06, 0, R.uniform(-.03, .03)); w.box(92 / n - .4, R.uniform(1.8, 3.2), .16, 0, 0, 0, R.choice(('hull', 'hull', 'hull2', 'red')), .05); w.pop()
        if R.random() < .5: l = R.uniform(1.5, 3.5); w.at(a + 2, y(a) + 1.8 + l / 2, 0); w.slab([(-1.2, -l / 2), (1.2, -l / 2), (.5, l / 2), (-.2, l / 2)], .3, 'hull2', .05); w.pop()
    return w


def tor_mosespa():
    """Basartor: zwei Kuppelbastionen, dazwischen eine bewohnte Bruecke mit Bogengang und Sonnensegeln."""
    w = Work(83); R = w.r
    for s in (-1, 1):
        w.at(s * 51, 0, 0); w.loft([[(x, y, z) for x, z in ngon(r, r * .92, 20, 2.8, PI / 20)] for y, r in ((-6, 12), (2, 10.8), (10, 9.6), (18, 8.8), (22, 9))], 'plaster', 0, .2); w.at(0, 21, 0, 0, 0, 0, 1); dome(w, 8.8, 7, 1.6, 9); w.pop()
        for k in range(9): a = k / 9 * 2 * PI; w.at(0, 0, 0, 0, a); w.slab([(8.2, -5), (13.4, -5), (11.8, 4), (10, 16), (8, 20)], 1.1, 'clay', .14); w.pop()
        for yy in (6, 12, 17):
            for a in (.7, 2.1, 3.5, 5): r = 10.3 - yy * .09; w.at(math.cos(a) * r, yy, math.sin(a) * r, 0, -a); w.box(.7, 2, 1.3, 0, 0, 0, 'clay', .1); w.box(.3, 1.4, .7, .3, 0, 0, 'warm' if R.random() < .6 else 'soot', .02); w.pop()
        w.pop()
    w.box(86, 2.2, 7, 0, 17, 0, 'clay', .3); w.box(86, .5, 8, 0, 18.3, 0, 'plaster', .1)
    for i in range(17):
        x = -40 + i * 5
        for z in (-3.1, 3.1): w.box(.9, 3.6, .9, x, 20.3, z, 'plaster', .14, top=.86)
        w.at(x, 15.4, 0); w.slab([(-2.4, .6), (2.4, .6), (1.6, -.3), (0, -.7), (-1.6, -.3)], 6.4, 'clay', .1); w.pop()
        if i < 16 and i % 3 != 2: secs = [[(x + .5 + 4 * u / 4, 22.1 - .5 * math.sin(u / 4 * PI) - abs(z) * .12, z) for u in range(5)] + [(x + .5 + 4 * (4 - u) / 4, 22.03 - .5 * math.sin((4 - u) / 4 * PI) - abs(z) * .12, z) for u in range(5)] for z in (-4.6, -2, 0, 2, 4.6)]; w.loft(secs, R.choice(('cloth', 'cloth2', 'cloth2')), 0, 0)
        if i % 2: w.lathe([(0, 14.4), (.5, 14.1), (.6, 13.5), (.35, 13), (0, 13)], 'warm', 10).matrix_world = Matrix.Translation((x, 0, -3.4)); w.tube([(x, 15.8, -3.4), (x, 14.3, -3.4)], .05, 'iron', 5)
    w.box(84, .3, .4, 0, 21.9, -3.1, 'clay', .06); w.box(84, .3, .4, 0, 21.9, 3.1, 'clay', .06); return w


def tor_dunepass():
    """Sturmtor: zwei gekruemmte Klingen aus Panzersegmenten, ein schmaler Steg, darunter die Feldspulen."""
    w = Work(87)
    for s in (-1, 1):
        klinge(w, s, [(-8, 1.6, 54, 0), (0, 1.42, 52.4, 0), (8, 1.2, 49.8, 0), (16, 1, 46.6, 0), (22, .86, 43.8, 0), (30, .66, 41, 0), (38, .36, 39.6, 0), (43, .12, 39.8, 0)], 2.7, 7)
        w.loft([[(s * 53 + x, y, z) for x, z in ngon(q, q * 1.2, 10, 3.4, PI / 10)] for y, q in ((-8, 9.4), (.8, 8.6), (1.8, 7.6), (2.2, 6.8))], 'stone', 0, .24); w.lathe([(0, 42.8), (.4, 43.4), (0, 44)], 'alarm', 8).matrix_world = Matrix.Translation((s * 39.8, 0, 0)); w.tube([(s * 56, 1, 4), (s * 57.4, 8, 5), (s * 50, 14, 3)], .5, 'brass', 10)
        w.beam((s * 62, -1, 0), (s * 51, 12, 0), 1.6, 2.6, 'hull', .14)
    for z in (-1.5, 1.5): w.beam((-46, 19.8, z), (46, 19.8, z), .7, 1.1, 'iron', .1)
    w.box(90, .34, 3, 0, 20.4, 0, 'hull2', .06)
    for i in range(19): x = -45 + i * 5; w.box(.5, 1.9, 3.7, x, 19.5, 0, 'iron', .08); w.box(3.4, .4, .9, x + 2.5, 18.7, 0, 'cool' if i < 18 else 'iron', .04)
    return w


# ---------------------------------------------------------------- Der Sturmfeger: ein Balken, der quer ueber die Piste kehrt (Hindernis aller drei Strecken)
def feger():
    """Ein Arm, 20 m lang, entlang x, Mitte in 1,9 m Hoehe (hier y = 0). Fachwerk mit verbeulten Prallblechen, unten Gummilappen, aussen ein Gusskopf."""
    w = Work(301); R = w.r; L = 19.4; ch = [(y, z) for y in (-.92, .92) for z in (-.46, .46)]
    for y, z in ch: w.tube([(1.5, y, z), (L - .5, y, z)], .115, 'iron', 9)
    n = 13; xs = [1.7 + (L - 2.4) * i / n for i in range(n + 1)]
    for i, x in enumerate(xs):
        for z in (-.46, .46): w.tube([(x, -.92, z), (x, .92, z)], .06, 'steel', 7)
        for y in (-.92, .92): w.tube([(x, y, -.46), (x, y, .46)], .05, 'steel', 6)
        for y, z in ch: w.box(.3, .3, .05, x, y, z * 1.24, 'iron', .02)
        if i < n:
            for z in (-.46, .46): a, b = (-.92, .92) if i % 2 else (.92, -.92); w.tube([(x, a, z), (xs[i + 1], b, z)], .05, 'steel', 6)
            w.tube([(x, .92, -.46), (xs[i + 1], .92, .46)], .04, 'steel', 6)
    for z in (-1, 1):  # Prallbleche, einige fehlen, keines sitzt noch gerade
        for i in range(8):
            if (i + z) % 5 == 3 or R.random() < .1: continue
            x = 2.9 + i * 2.05; m = R.choice(('hull', 'hull2', 'ochre', 'rust', 'hull', 'iron')); w.at(x, R.uniform(-.08, .08), z * .6, R.uniform(-.05, .05), R.uniform(-.035, .035), R.uniform(-.04, .04))
            w.box(1.94, 1.5 + R.uniform(-.2, .16), .055, 0, 0, 0, m, .02); w.box(1.8, .1, .1, 0, .42, z * .05, m, .03); w.box(1.8, .1, .1, 0, -.4, z * .05, m, .03)
            for u in (-.84, .84):
                for v in (-.58, 0, .58): w.box(.1, .1, .06, u, v, z * .05, 'steel', .025)
            w.pop()
    for i in range(17): x = 2.3 + i * .98; w.box(.92, .66 + R.uniform(-.1, .1), .045, x, -1.3, R.uniform(-.05, .05), 'rubber', .01, rx=R.uniform(-.14, .14), rz=R.uniform(-.03, .03)); w.box(.9, .1, .14, x, -1.0, 0, 'iron', .02)
    pts = [(1.6, 1.12, .2)] + [(1.6 + i * 1.5, 1.1 + (.1 if i % 2 else 0), .2 + .05 * math.sin(i)) for i in range(1, 12)] + [(L - .6, 1.25, .2)]; w.tube(pts, .06, 'rubber', 7); w.tube([(p[0], p[1] - .02, p[2] - .16) for p in pts], .04, 'brass', 6)
    for i in range(1, 12, 2): w.box(.12, .22, .5, 1.6 + i * 1.5, 1.1, .12, 'iron', .02)
    w.rope((.5, 5.0, .12), (12.2, .98, .3), .16, .045, 'steel', 10); w.rope((.5, 5.0, -.12), (12.2, .98, -.3), .16, .045, 'steel', 10); w.box(.4, .3, .9, 12.2, 1.0, 0, 'iron', .04)
    # der Kopf: Guss, Panzerbleche mit Warnstreifen, Pratzen fuer die Lampe
    w.box(1.15, 2.95, 1.5, L, 0, 0, 'iron', .2); w.box(.5, 2.3, 1.1, L - .78, 0, 0, 'dark', .08)
    for z in (-1, 1):
        w.box(1.24, 2.5, .09, L, 0, z * .79, 'ochre', .03)
        for i in range(-2, 3): w.box(1.52, .22, .03, L, i * .56, z * .85, 'soot', .005, rz=.55 * z)
        for u in (-.5, .5):
            for v in (-1.1, 1.1): w.box(.13, .13, .08, L + u, v, z * .86, 'steel', .03)
    w.box(.12, 2.5, 1.3, L + .6, 0, 0, 'hull2', .04)
    for i in range(3): w.box(.1, .5, 1.1, L + .68, -.8 + i * .8, 0, 'rust', .03)
    for a in range(4): t = a / 4 * 2 * PI + .4; w.tube([(L - .35 + .42 * math.cos(t), 1.45, .42 * math.sin(t)), (L - .35 + .42 * math.cos(t), 2.5, .42 * math.sin(t)), (L - .35, 2.62, 0)], .035, 'steel', 6)
    return w


def fegernabe():
    """Was sich mitdreht: Trommel mit Zahnkranz, Mast fuer die Spannseile. Mitte in 1,9 m Hoehe."""
    w = Work(307); w.lathe([(0, .62), (1.05, .6), (1.2, .5), (1.72, .46), (1.86, .34), (1.86, -.5), (1.72, -.62), (0, -.62)], 'hull2', 48, bevel=.02); w.lathe([(1.86, .2), (1.93, .18), (1.93, .02), (1.86, 0)], 'ochre', 48)
    for i in range(52): t = i / 52 * 2 * PI; w.box(.16, .24, .13, 1.95 * math.cos(t), -.36, 1.95 * math.sin(t), 'steel', .02, ry=-t)
    for i in range(16): t = i / 16 * 2 * PI + .1; w.box(.16, .1, .16, 1.46 * math.cos(t), .5, 1.46 * math.sin(t), 'steel', .03)
    w.lathe([(0, 5.15), (.2, 5.12), (.26, 4.9), (.26, 1.3), (.42, .9), (.5, .55), (0, .55)], 'iron', 22)
    for y in (1.9, 2.5, 3.1): w.lathe([(.25, y - .07), (.33, y - .06), (.33, y + .06), (.25, y + .07)], 'brass', 22)
    for i in range(4): t = i / 4 * 2 * PI + .8; w.beam((.3 * math.cos(t), 2.2, .3 * math.sin(t)), (1.3 * math.cos(t), .55, 1.3 * math.sin(t)), .1, .22, 'iron', .02); w.box(.5, .42, .7, 1.0 * math.cos(t + .8), .75, 1.0 * math.sin(t + .8), ('teal', 'red', 'hull', 'ochre')[i], .06, ry=-t); w.tube([(.9 * math.cos(t + .8), 1.0, .9 * math.sin(t + .8)), (.5 * math.cos(t + .7), 1.5, .5 * math.sin(t + .7)), (.2, 1.9, 0)], .05, 'rubber', 7)
    return w


def fegerfuss():
    """Was steht: Sockel, Antrieb, ueber dem Balken ein dreibeiniger Signalmast bis 7,7 m, damit man das Hindernis von weitem sieht."""
    w = Work(311); R = w.r; w.lathe([(0, 1.2), (1.7, 1.2), (2.05, 1.08), (2.5, .5), (2.85, .12), (2.95, -2.6), (0, -2.6)], 'stone', 44, mod=None)
    for i in range(12): t = i / 12 * 2 * PI; w.box(.5, .1, .3, 2.12 * math.cos(t), .98, 2.12 * math.sin(t), 'iron', .03, ry=-t, rz=-.7); w.box(.13, .16, .13, 2.16 * math.cos(t), 1.04, 2.16 * math.sin(t), 'steel', .03)
    for a in range(3):  # Getriebemotoren am Zahnkranz
        t = a / 3 * 2 * PI + .5; w.at(2.42 * math.cos(t), 0, 2.42 * math.sin(t), 0, -t, 0); w.lathe([(0, 1.86), (.26, 1.84), (.33, 1.7), (.33, .8), (.4, .74), (.4, .5), (0, .5)], ('ochre', 'teal', 'hull')[a], 20); w.lathe([(.14, 1.7), (.24, 1.68), (.24, 1.42), (.14, 1.4)], 'steel', 14)
        for i in range(7): w.lathe([(.33, .92 + i * .1), (.39, .91 + i * .1), (.39, .95 + i * .1), (.33, .96 + i * .1)], 'iron', 16)
        w.pop()
    for a in range(3): t = a / 3 * 2 * PI + 1.2; w.tube([(2.3 * math.cos(t), .9, 2.3 * math.sin(t)), (2.9 * math.cos(t), .4, 2.9 * math.sin(t)), (3.6 * math.cos(t + .1), -.05, 3.6 * math.sin(t + .1)), (5.2 * math.cos(t + .3), -.3, 5.2 * math.sin(t + .3))], .1, 'rubber', 8)
    # Kopf des Signalmasts, er sitzt auf der Achse
    w.lathe([(0, 7.75), (.18, 7.72), (.2, 7.05), (0, 7.05)], 'iron', 14); w.lathe([(.2, 7.35), (.95, 7.2), (1.0, 7.1), (.95, 7.02), (.2, 7.05)], 'hull2', 26)
    for a in range(6): t = a / 6 * 2 * PI; w.box(.3, .42, .16, .86 * math.cos(t), 6.72, .86 * math.sin(t), 'alarm' if a % 2 else 'warm', .05, ry=PI / 2 - t); w.box(.4, .1, .3, .84 * math.cos(t), 6.98, .84 * math.sin(t), 'iron', .03, ry=PI / 2 - t)
    for a in range(3): t = a / 3 * 2 * PI; w.at(.5 * math.cos(t), 7.55, .5 * math.sin(t), 0, -t, -PI / 2 + .1); w.lathe([(0, 0), (.08, .02), (.1, .2), (.3, .62), (.26, .6), (.06, .2)], 'brass', 16); w.pop()
    return w


# ---------------------------------------------------------------- Bruecken: je Strecke eine eigene Bauweise (Issue #33, 29.12.2026)
# Ein Feld ist 24 m lang (z 0 .. 24) und fuer 17 m halbe Breite gezeichnet, die Fahrbahn liegt bei y = 0. Im Spiel wird es an die Strasse gebogen
# und auf ihre Breite gebracht (src/game/bridgework.ts): was weiter als 14 m aussen liegt, behaelt seine Masse, die Mitte dehnt sich.
BW = 17
def bruecke_boonta():
    """Aus dem Frachter gerettet: sein Kiel als Traeger, Rumpfplatten als Belag, Ketten und Schotttueren als Bruestung."""
    w = Work(401); R = w.r
    for x in (-10.4, 10.4):  # zwei Kieltraeger mit ausgestanzten Stegen
        for y, h in ((-1.55, .5), (-5.2, .62)): w.box(1.7, h, 24, x, y, 12, 'iron', .08)
        for k in range(8):
            z = .1 + k * 3; w.web((x - .2, -5, z), (x - .2, -5, z + 2.8), (x - .2, -1.7, z + 2.8), (x - .2, -1.7, z), .36, .62, 'hull2' if k % 3 else 'rust')
            for e in (-.62, .62): w.box(.2, 3.2, .5, x + e, -3.4, z + 1.4, 'iron', .04)
            if R.random() < .4: w.box(.12, 1.5, 2.1, x + (.8 if x > 0 else -.8), -3.3, z + 1.5, R.choice(('hull', 'ochre', 'rust')), .03, rx=R.uniform(-.06, .06))
    for k in range(6):  # Spanten quer, an den Enden hochgebogen: so sassen sie im Schiff
        z = 2 + k * 4; w.tube([(-19.2, 1.9, z), (-18.7, -.9, z), (-17, -2.0, z), (-10, -2.3, z), (10, -2.3, z), (17, -2.0, z), (18.7, -.9, z), (19.2, 1.9, z)], .34, 'iron', 9); w.box(35, .3, .7, 0, -1.72, z, 'rust', .05)
        for x in (-6, -2, 2, 6): w.beam((x, -2.1, z), (x + (2 if k % 2 else -2), -4.9, z), .22, .22, 'steel', .03)
        w.tube([(-10.4, -5.1, z), (10.4, -5.1, z)], .2, 'steel', 7)
    for k in range(5): z = k * 4 + 2; w.beam((-10.2, -5.1, z), (10.2, -5.1, z + 4), .16, .16, 'steel', .02); w.beam((10.2, -5.1, z), (-10.2, -5.1, z + 4), .16, .16, 'steel', .02)
    x = -16.8  # Belag aus Rumpfplatten: verschieden breit, geflickt, die Raender aufgebogen
    while x < 16.4:
        b = min(R.uniform(2.6, 4.6), 16.8 - x); z = -R.uniform(0, 3)
        while z < 24:
            l = R.uniform(3.4, 7.6); a, e = max(0, z), min(24, z + l)
            if e - a > .5: w.box(b - .09, .16, e - a - .09, x + b / 2, -.12 - R.uniform(0, .05), (a + e) / 2, R.choice(('hull', 'hull2', 'hull', 'rust', 'iron', 'hull')), .035, rz=R.uniform(-.004, .004))
            for q in (a + .3, e - .3):
                if e - a > 1.4: [w.box(.13, .06, .13, x + .25 + (b - .5) * i / 5, -.03, q, 'steel', .02) for i in range(6)]
            z += l
        x += b
    for s_ in (-1, 1):
        w.box(.9, .5, 24, s_ * 17.4, .12, 12, 'iron', .08)
        for k in range(8):
            z = 1.5 + k * 3; h = R.uniform(1.5, 2.3); w.box(.32, h, .42, s_ * 17.5, .3 + h / 2, z, 'iron', .05); w.box(.5, .16, .6, s_ * 17.5, .3 + h, z, 'rust', .04)
            if R.random() < .55: w.at(s_ * 17.62, 1.15, z + 1.5, 0, 0, s_ * R.uniform(-.1, .02)); w.box(.14, R.uniform(1.1, 1.7), 2.6, 0, 0, 0, R.choice(('hull', 'ochre', 'teal', 'red', 'hull2')), .03); w.box(.1, .1, 2.6, -s_ * .1, .3, 0, 'iron', .02); w.pop()
            else: [w.rope((s_ * 17.5, yy, z), (s_ * 17.5, yy, z + 3), .3, .07, 'steel', 7) for yy in (1.0, 1.6)]
        for k in range(3): z = 4 + k * 8; w.beam((s_ * 17.6, .4, z), (s_ * 18.3, 5.2, z), .24, .24, 'iron', .03); w.box(.7, .5, .7, s_ * 18.2, 5.3, z, 'steel', .08); w.box(.45, .16, .45, s_ * 18.1, 5.02, z, 'warm', .02)
        w.tube([(s_ * 18.5, -1.2, 0), (s_ * 18.6, -1.3, 8), (s_ * 18.5, -1.2, 16), (s_ * 18.5, -1.2, 24)], .3, 'brass', 9, False); w.tube([(s_ * 18.0, -1.7, 0), (s_ * 18.0, -1.7, 24)], .14, 'rubber', 7, False)
    return w


def bruecke_mosespa():
    """Wasserleitung der Stadt aus Kalkstein: ein Bogen je Feld, die Strasse obenauf, in den Pfeilerkoepfen Nischen mit Licht."""
    w = Work(402); R = w.r; turn = Euler((0, -PI / 2, 0)).to_matrix().to_4x4()
    arc = [(12 - 9.4 * math.cos(t), -9.4 + 6.6 * math.sin(t)) for t in (i / 14 * PI for i in range(15))]
    for s_ in (-1, 1):  # die beiden Schauseiten, davor der Bogenkranz aus einzelnen Keilsteinen
        w.slab([(0, -1.1), (24, -1.1), (24, -12.5), (21.4, -12.5)] + [(z, y) for z, y in reversed(arc)] + [(2.6, -12.5), (0, -12.5)], 1.5, 'clay', .1, Matrix.Translation((s_ * 16.2, 0, 0)) @ turn)
        for i in range(15):
            t = (i + .5) / 15 * PI; z, y = 12 - 10.1 * math.cos(t), -9.4 + 7.3 * math.sin(t); w.box(1.9 + (.3 if i == 7 else 0), 1.7, 1.75, s_ * 16.35, y, z, 'stone', .13, rx=-(t - PI / 2) * -1)
        for c in range(9):  # Quader der Pfeilerkoepfe
            for e in (0, 24): w.box(2.3, 1.18, R.uniform(3.9, 4.7), s_ * 16.3, -12 + c * 1.24, e + (1 if e == 0 else -1) * R.uniform(.9, 1.3), 'stone' if (c + (e > 0)) % 3 else 'clay', .12)
        w.box(2.9, .7, 24, s_ * 16.9, -1.3, 12, 'stone', .16); w.box(1.1, 1.35, 24, s_ * 17.6, .5, 12, 'plaster', .14); w.box(1.7, .34, 24, s_ * 17.6, 1.32, 12, 'stone', .1)
        for k in range(6): z = 2 + k * 4; w.at(s_ * 17.6, 1.5, z); w.box(1.3, 1.25, 1.3, 0, .5, 0, 'stone', .16, top=.84); w.lathe([(0, 1.9), (.5, 1.62), (.62, 1.2), (.4, 1.08), (0, 1.08)], 'warm' if k % 3 == 1 else 'plaster', 12); w.pop()
        for k in range(12): w.box(.8, .8, .55, s_ * 17.55, -1.95, 1 + k * 2, 'stone', .1)
        w.tube([(s_ * 18.6, -2.7, 0), (s_ * 18.6, -2.7, 24)], .34, 'brass', 9, False); [w.box(.9, .3, .3, s_ * 18.3, -2.7, 2 + k * 5, 'iron', .04) for k in range(5)]
        w.at(s_ * 17.45, -6.4, 0); w.box(.5, 3.4, 1.7, 0, 0, 0, 'plaster', .1); w.box(.3, 2.4, 1.0, s_ * .2, 0, 0, 'warm', .04); w.pop()
    n = 12; ring = lambda x: [(x, -9.4 + 6.7 * math.sin(i / n * PI), 12 - 9.5 * math.cos(i / n * PI)) for i in range(n + 1)] + [(x, -9.4 + 7.6 * math.sin((n - i) / n * PI), 12 - 10.4 * math.cos((n - i) / n * PI)) for i in range(n + 1)]
    w.loft([ring(x) for x in (-15.6, -7.8, 0, 7.8, 15.6)], 'stone', 0, .05); w.box(31.6, 9.6, 4.6, 0, -7.8, 1, 'clay', .1); w.box(31.6, 9.6, 4.6, 0, -7.8, 23, 'clay', .1); w.box(31.6, 1.3, 24, 0, -1.55, 12, 'clay', .05)
    z = 0; row = 0  # Pflaster: grosse, ausgefahrene Platten, in den Spuren tiefer und heller
    while z < 24 - .05:
        d = min(R.uniform(1.5, 2.3), 24 - z); x = -16.9 - R.uniform(0, 1.4) * (row % 2)
        while x < 16.9:
            b = R.uniform(1.7, 3.4); a, e = max(-16.95, x), min(16.95, x + b); m = (a + e) / 2; worn = .035 * max(math.exp(-((abs(m) - 6) / 2.2) ** 2), 0)
            if e - a > .35: w.box(e - a - .07, .3, d - .07, m, -.2 - worn - R.uniform(0, .025), z + d / 2, 'plaster' if R.random() < .3 else 'stone' if R.random() < .6 else 'clay', .05, rz=R.uniform(-.004, .004), rx=R.uniform(-.004, .004))
            x += b
        z += d; row += 1
    return w


def bruecke_dunepass():
    """Sturmsteg: ein stehender Bogen aus Klingenblechen zu beiden Seiten, daran haengt die Bahn aus Gitterrosten. Der Wind geht hindurch."""
    w = Work(403); R = w.r; Y = lambda z: 1.2 + 6.4 * math.sin(z / 24 * PI) ** .8
    for s_ in (-1, 1):
        n = 12; zs = [24 * i / n for i in range(n + 1)]
        for off, r in ((0, .42), (1.25, .3)): w.tube([(s_ * (18.0 + off * .5), Y(z) + off, z) for z in zs], r, 'red' if off == 0 else 'iron', 9, False)
        for i in range(n):
            a, b = zs[i], zs[i + 1]; w.beam((s_ * 18.0, Y(a), a), (s_ * 18.6, Y(b) + 1.25, b), .14, .14, 'steel', .02)
            if i % 3 != 1: w.at(s_ * 18.75, (Y(a) + Y(b)) / 2 + .7, (a + b) / 2, -math.atan2(Y(b) - Y(a), b - a), 0, s_ * -.2); w.box(.09, 1.7, 1.75, 0, 0, 0, R.choice(('red', 'red', 'ochre', 'hull2')), .03); w.box(.05, .16, 1.8, s_ * .07, .5, 0, 'iron', .01); w.pop()
        for i in range(1, n): z = zs[i]; w.tube([(s_ * 18.0, Y(z), z), (s_ * 17.6, -.6, z)], .075, 'steel', 6); w.lathe([(0, .34), (.2, .2), (.2, -.2), (0, -.34)], 'brass', 8).matrix_world = Matrix.Translation((s_ * 17.75, .55, z))
        w.box(.8, 1.15, 24, s_ * 17.4, -.75, 12, 'iron', .08); w.box(1.2, .2, 24, s_ * 17.4, -.12, 12, 'red', .05); w.box(1.2, .2, 24, s_ * 17.4, -1.36, 12, 'red', .05)
        for k in range(9): z = 1.4 + k * 2.65; w.box(.22, 1.5, .3, s_ * 17.15, .7, z, 'iron', .04)  # Windleitbleche statt eines Gelaenders, jedes etwas anders gestellt
        for k in range(9): z = 1.4 + k * 2.65; w.at(s_ * 17.15, .95, z + 1.3, 0, s_ * R.uniform(.25, .5), 0); w.box(.07, 1.1, 1.7, 0, 0, 0, R.choice(('red', 'hull', 'ochre')), .02); w.pop()
        for z in (4, 20): w.tube([(s_ * 18.3, Y(z), z), (s_ * 18.4, Y(z) + 4.6, z)], .09, 'steel', 6); w.box(.5, .3, .9, s_ * 18.2, Y(z) + 4.7, z, 'iron', .05); w.box(.3, .1, .7, s_ * 18.1, Y(z) + 4.52, z, 'cool', .01)
    for k in range(9):  # Quertraeger, nach unten gewoelbt wie ein Rippenbogen
        z = 1.33 + k * 2.67; pts = [(x, -1.1 - 1.9 * (1 - (x / 17.2) ** 2), z) for x in (-17.2, -13, -8, -3, 3, 8, 13, 17.2)]; w.tube(pts, .24, 'iron', 8); w.tube([(x, -.7, z) for x in (-17.2, 17.2)], .2, 'steel', 7)
        for x in (-13, -8, -3, 3, 8, 13): w.tube([(x, -.7, z), (x, -1.1 - 1.9 * (1 - (x / 17.2) ** 2), z)], .1, 'steel', 6)
    for x in (-12, -4, 4, 12): w.box(.34, .55, 24, x, -.62, 12, 'iron', .05)
    for i in range(10):  # Fahrbahn: Felder aus Riffelblech und Gitterrost im Wechsel, dazwischen Schwellen
        x = -15.3 + i * 3.4
        for k in range(4):
            z = 3 + k * 6; m = 'steel' if (i + k) % 3 else 'hull2'
            if (i * 3 + k) % 4: w.box(3.24, .14, 5.8, x, -.16 - R.uniform(0, .02), z, m, .03); [w.box(.07, .03, 5.4, x - 1.35 + j * .45, -.08, z, 'iron', 0) for j in range(7)]
            else: [w.box(.07, .2, 5.8, x - 1.55 + j * .155, -.18, z, 'iron', 0) for j in range(21)]; [w.box(3.2, .1, .07, x, -.2, z - 2.7 + j * .9, 'iron', 0) for j in range(7)]
            for e in (-2.75, 2.75): [w.box(.16, .05, .16, x + u, -.06, z + e, 'brass', .02) for u in (-1.4, 0, 1.4)]
    return w


def pfeiler_boonta():
    """Stuetze aus zwei Triebwerkshaelften, 24 m hoch (y -24 .. 0), im Spiel nach unten verlaengert."""
    w = Work(411); R = w.r
    for s_ in (-1, 1):
        w.lathe([(3.6, -24), (3.2, -20), (2.7, -19.4), (2.7, -13), (3.1, -12.6), (3.1, -11.6), (2.5, -11.2), (2.3, -4), (2.8, -3), (3.4, -.6), (3.4, 0)], 'hull', 32, 0, 2 * PI, .06, lambda a, i: 1 + .02 * math.sin(a * 12)).matrix_world = Matrix.Translation((s_ * 6.4, 0, 0))
        for k in range(10): a = k / 10 * 2 * PI; w.at(s_ * 6.4, 0, 0, 0, a); w.box(.34, 6.2, .3, 2.75, -16.2, 0, 'iron', .04); w.box(.3, 6.8, .26, 2.42, -7.6, 0, 'rust', .04); w.pop()
        for k in range(4): a = R.uniform(0, 6.28); w.at(s_ * 6.4, R.uniform(-18, -5), 0, 0, a); w.box(.3, 1.6, 1.9, 2.75, 0, 0, R.choice(('ochre', 'teal', 'rust', 'hull2')), .05); w.pop()
        w.tube([(s_ * 9.4, -24, .8), (s_ * 9.2, -14, 1.2), (s_ * 9, -4, .9), (s_ * 9, 0, .5)], .22, 'brass', 8)
    for y in (-18.4, -10.4, -2.4): w.box(9, 1.0, 1.6, 0, y, 0, 'iron', .1)
    w.beam((-4, -18, 0), (4, -11, 0), .6, .6, 'rust'); w.beam((4, -18, 0), (-4, -11, 0), .6, .6, 'rust'); w.beam((-4, -10, 0), (4, -3, 0), .6, .6, 'iron'); w.beam((4, -10, 0), (-4, -3, 0), .6, .6, 'iron'); w.box(22, 1.5, 5.4, 0, .1, 0, 'iron', .16); return w


def pfeiler_mosespa():
    """Pfeiler der Wasserleitung: Kalkquader auf breitem Fuss, 24 m hoch."""
    w = Work(412); R = w.r; y = -24
    while y < -.4:
        h = min(R.uniform(1.05, 1.5), -y); t = (y + 24) / 24; X, Z = 16.4 - t * .9, 3.6 - t * .8; n = 9
        for i in range(n):
            a, b = -X + 2 * X * i / n + (R.uniform(-.5, .5) if 0 < i else 0), -X + 2 * X * (i + 1) / n
            for z in (-1, 1): w.box(b - a - .05, h - .05, Z, (a + b) / 2, y + h / 2, z * Z / 2, 'stone' if R.random() < .55 else 'clay', .12)
        y += h
    for x in (-15.2, 15.2): w.loft([[(x + px, yy, pz) for px, pz in ngon(r, r, 14, 2.6)] for yy, r in ((-24, 4.4), (-18, 3.6), (-4, 3.2), (-1, 3.9), (0, 3.9))], 'clay', 0, .14); w.box(8.4, .7, 8.4, x, -.2, 0, 'stone', .14)
    for x in (-8, 0, 8): w.at(x, -8, 3.2); w.box(2.2, 4.6, .6, 0, 0, 0, 'plaster', .12); w.box(1.4, 3.6, .4, 0, 0, .2, 'dark', .05); w.pop()
    return w


def pfeiler_dunepass():
    """Drei gespreizte Rohrbeine mit Windspoilern, 24 m hoch."""
    w = Work(413); R = w.r
    for s_ in (-1, 1):
        for z in (-3.4, 3.4): w.tube([(s_ * 14.4, -24, z * 1.5), (s_ * 12.4, -12, z * 1.1), (s_ * 11, 0, z * .5)], [.95, .8, .62], 'iron', 14)
        for k in range(6): y = -21 + k * 3.6; t = (y + 24) / 24; x = s_ * (14.4 - 3.4 * t); z = 5.1 - 3.4 * t; w.beam((x, y, -z), (x, y + 1.8, z), .26, .26, 'steel', .03); w.beam((x, y, z), (x, y + 1.8, -z), .26, .26, 'steel', .03)
        for k in range(5): y = -20 + k * 4; t = (y + 24) / 24; w.at(s_ * (15.6 - 3.4 * t), y, 0, 0, 0, s_ * -.14); w.box(.12, 2.9, 4.4 - 1.6 * t, 0, 0, 0, 'red' if k % 2 else 'ochre', .04); w.pop()
        w.lathe([(2.6, -25), (2.4, -23.4), (1.5, -22.6), (1.1, -22)], 'stone', 20, 0, 2 * PI, .06).matrix_world = Matrix.Translation((s_ * 14.4, 0, 0))
    for y in (-16, -8): w.tube([(-12.6, y, 0), (12.6, y, 0)], .34, 'red', 10); w.beam((-12.4, y, 0), (0, y + 7.4, 0), .3, .3, 'steel'); w.beam((12.4, y, 0), (0, y + 7.4, 0), .3, .3, 'steel')
    w.box(25, 1.2, 4.6, 0, -.1, 0, 'iron', .14); return w


KIT = {'bruecke_boonta': bruecke_boonta, 'bruecke_mosespa': bruecke_mosespa, 'bruecke_dunepass': bruecke_dunepass, 'pfeiler_boonta': pfeiler_boonta, 'pfeiler_mosespa': pfeiler_mosespa, 'pfeiler_dunepass': pfeiler_dunepass, 'feger': feger, 'fegernabe': fegernabe, 'fegerfuss': fegerfuss, 'block_a': lambda: block(90), 'block_b': lambda: block(97), 'arkade_a': lambda: arkade(101), 'arkade_b': lambda: arkade(104), 'tor_boonta': tor_boonta, 'tor_mosespa': tor_mosespa, 'tor_dunepass': tor_dunepass, 'rippe': rippe, 'rippe2': lambda: rippe(True, 5), 'bug': bug, 'heck': heck, 'glocke': glocke, 'schrott': schrott, 'kuppel_a': kuppel_a, 'kuppel_b': kuppel_b, 'turm': turm, 'tribuene': tribuene, 'klipper': klipper, 'nebelharfe': nebelharfe, 'segel_a': lambda: segel(31, ('cloth2', 'cloth', 'cloth2', 'ochre')), 'segel_b': lambda: segel(38, ('teal', 'cloth2', 'cloth', 'cloth2')), 'klammrad': klammrad, 'relief_sturm': relief_sturm, 'klammarm': klammarm, 'pylon': pylon, 'pflug': pflug, 'poller': poller, 'relief_rumpf': relief_rumpf, 'relief_stadt': relief_stadt}

def rock_store(): return os.path.join(os.path.dirname(os.path.abspath(sys.argv[sys.argv.index('--') + 1])), 'fels.json.d')
def stollen(): import fels; return fels.technik(rock_store())
def lager(): import fels; return fels.lager(rock_store())
def wasserhaus(): import fels; return fels.wasserhaus(rock_store())
def salzwerk(): import fels; return fels.salzwerk(rock_store())


sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); KIT['stollen'] = stollen; KIT['lager'] = lager; KIT['wasserhaus'] = wasserhaus; KIT['salzwerk'] = salzwerk; KIT.update({n: (lambda f=n: __import__('fels').gaenge.FIT[f](rock_store())) for n in ('bohrring', 'stempel', 'windlicht', 'steinlicht', 'kruglicht', 'klammern', 'drusen', 'saalgut', 'pflasterwerk', 'kachelwerk', 'riffgut', 'firnlicht', 'stufenlicht', 'klemmlicht', 'zapfenlicht', 'domgut', 'wurzelgut', 'spuelgut')}); import gassen; gassen.bind(globals()); KIT.update(gassen.KIT); import aufbau; aufbau.bind(globals()); KIT.update(aufbau.KIT); import wegrand; wegrand.bind(globals()); KIT.update(wegrand.KIT); import hochland; hochland.bind(globals()); KIT.update(hochland.KIT)  # Einbauten der Hoehlen, brauchen deren Netz: erst fels.py laufen lassen


import urwald; urwald.bind(globals()); KIT.update(urwald.ALLES)  # Dschungelfluss-Sprint (2OA)
import kronen; kronen.bind(urwald); KIT.update(kronen.ALLES)  # Kronendach-Ring (2OB)
import gezeiten; gezeiten.bind(globals()); KIT.update(gezeiten.ALLES)  # Aquilaris (2P)
import polar; polar.bind(globals()); KIT.update(polar.ALLES)  # Ando Prime ohne Holz (nach hochland, ersetzt drei seiner Teile)
import haft; haft.bind(globals()); KIT.update(haft.ALLES)  # Oovo IV (2Q)
import stille; stille.bind(globals()); KIT.update(stille.ALLES)  # Ilum (2R)
import werke; werke.bind(globals()); KIT.update(werke.ALLES)  # Malastare und Mustafar (2S)
KIT.update({n: (lambda f=n: __import__('fels').gaenge.saele.kalk.AUSSEN[f]()) for n in ('doline', 'lichtgarten')})  # Einsturztrichter der grossen Hoehle


def finish(name, w):
    """Zusammenfassen, Kanten und Verdeckung messen, packen."""
    if name.startswith('relief'):  # lange Teile unterteilen: im Spiel wird das Relief um den Tunnelbogen gelegt
        for o in w.objs:
            bm = bmesh.new(); bm.from_mesh(o.data); m = o.matrix_world; inv = m.inverted(); xs = [(m @ v.co).x for v in bm.verts]
            for k in range(math.ceil(min(xs) / 1.5), math.floor(max(xs) / 1.5) + 1): bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=inv @ V((k * 1.5 + .001, 0, 0)), plane_no=(inv.to_3x3() @ V((1, 0, 0))).normalized())
            bm.to_mesh(o.data); bm.free()
        bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get(); P, N, T, tris = [], [], [], []; F = []
    for o in w.objs:
        e = o.evaluated_get(dg); me = e.to_mesh(); me.transform(o.matrix_world); me.set_sharp_from_angle(angle=math.radians(38)); me.calc_loop_triangles(); cn = me.corner_normals; base = len(F)
        conv = [0.0] * len(me.vertices); fn = [p.normal.copy() for p in me.polygons]; fc = [p.center.copy() for p in me.polygons]; ef = {}
        for p in me.polygons:
            for k in p.edge_keys: ef.setdefault(k, []).append(p.index)
        for (a, b), fs in ef.items():
            if len(fs) == 2:
                d = fn[fs[0]].dot(fn[fs[1]])
                if d < .9 and (fc[fs[1]] - fc[fs[0]]).dot(fn[fs[0]]) < 0:
                    q = min(1, (1 - d) * 1.6); conv[a] = max(conv[a], q); conv[b] = max(conv[b], q)
        for t in me.loop_triangles:
            c = []
            for l, v in zip(t.loops, t.vertices): c.append((tuple(me.vertices[v].co), tuple(cn[l].vector), t.material_index, conv[v]))
            F.append(c)
        e.to_mesh_clear()
    # gemeinsame Ecken
    seen, ps, ns, ms, idx = {}, [], [], [], []
    for c in F:
        for p, n, m, e in c:
            k = (round(p[0], 3), round(p[1], 3), round(p[2], 3), round(n[0], 1), round(n[1], 1), round(n[2], 1), m); i = seen.get(k)
            if i is None: i = seen[k] = len(ps); ps.append(p); ns.append(n); ms.append([m, e, 0])
            else: ms[i][1] = max(ms[i][1], e)
            idx.append(i)
    # Verdeckung: Strahlen in die Halbkugel, der Boden zaehlt mit
    flat = name.startswith('relief'); poly = [idx[i:i + 3] for i in range(0, len(idx), 3)]; pts = [V(p) for p in ps]; size = max(max(p[a] for p in ps) - min(p[a] for p in ps) for a in range(3)); g = len(pts); G = size * 3
    tree = BVHTree.FromPolygons(pts + ([] if flat else [V((-G, 0, -G)), V((G, 0, -G)), V((G, 0, G)), V((-G, 0, G))]), poly + ([] if flat else [(g, g + 1, g + 2), (g, g + 2, g + 3)])); rnd = random.Random(1); far = min(14, max(2.5, size * .14)); dirs = []
    while len(dirs) < 26:
        d = V((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1)))
        if .05 < d.length < 1: dirs.append(d.normalized())
    for i, (p, n) in enumerate(zip(pts, ns)):
        n = V(n); o = p + n * .03; s = t = 0.0
        for d in dirs:
            c = d.dot(n); d2 = d if c > 0 else -d; c = abs(c); t += c; h = tree.ray_cast(o, d2, far)
            if h[0] is not None: s += c * (1 - (h[3] / far) ** .7)
        ms[i][2] = s / t
    lo = [min(p[a] for p in ps) for a in range(3)]; hi = [max(p[a] for p in ps) for a in range(3)]; sp = [max(1e-6, hi[a] - lo[a]) for a in range(3)]; big = len(ps) > 65535; q = lambda v: max(0, min(255, round(v * 255)))
    raw = struct.pack('<2I6f', len(ps), len(idx), *lo, *sp) + b''.join(struct.pack('<3H', *(round((p[a] - lo[a]) / sp[a] * 65535) for a in range(3))) for p in ps) + b''.join(struct.pack('<3b', *(max(-127, min(127, round(c * 127))) for c in n)) for n in ns) + bytes(b for m, e, a in ms for b in (m, q(e), q(a)))
    raw += b'\0' * (-len(raw) % 4) + struct.pack('<%d%s' % (len(idx), 'I' if big else 'H'), *idx); return gzip.compress(raw, 9), len(ps), len(idx) // 3


def picture(path):
    """Kontrollbild mit Cycles."""
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.render.resolution_x, sc.render.resolution_y = 900, 560
    objs = [o for o in bpy.data.objects if o.type == 'MESH']; root = bpy.data.objects.new('r', None); bpy.context.collection.objects.link(root); lo, hi = V((1e9,) * 3), V((-1e9,) * 3)
    for o in objs:
        for c in o.bound_box: p = o.matrix_world @ V(c); lo = V(map(min, lo, p)); hi = V(map(max, hi, p))
        while len(o.data.materials) < len(MATS): o.data.materials.append(bpy.data.materials.get(MATS[len(o.data.materials)][0]) or mat(MATS[len(o.data.materials)]))
    turn = Euler((PI / 2, 0, 0)).to_matrix().to_4x4()
    for o in objs: o.matrix_world = turn @ o.matrix_world
    c = turn @ ((lo + hi) / 2); s = (hi - lo).length; cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(cam); cam.location = c + V((.62, -1, .34)) * s * .98; cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = 40; cam.data.clip_end = 5000; sc.camera = cam
    sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sun.data.energy = 4; sun.data.angle = .01; sun.rotation_euler = (.9, .2, .7); bpy.context.collection.objects.link(sun)
    wd = bpy.data.worlds.new('w'); wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = (.5, .6, .75, 1); wd.node_tree.nodes['Background'].inputs[1].default_value = .7; sc.world = wd
    fl = bpy.data.meshes.new('f'); fl.from_pydata([(-s * 4, -s * 4, 0), (s * 4, -s * 4, 0), (s * 4, s * 4, 0), (-s * 4, s * 4, 0)], [], [(0, 1, 2, 3)]); f = bpy.data.objects.new('f', fl); bpy.context.collection.objects.link(f); f.data.materials.append(mat(('sand', 0xc09a6c, .95, 2, 0))); sc.render.filepath = path; sc.render.image_settings.file_format = 'JPEG'; bpy.ops.render.render(write_still=True)


def mat(m):
    x = bpy.data.materials.new(m[0]); x.use_nodes = True; b = x.node_tree.nodes['Principled BSDF']; lin = lambda c: (c / 255) ** 2.2; c = (lin(m[1] >> 16), lin(m[1] >> 8 & 255), lin(m[1] & 255), 1); b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = m[2]; b.inputs['Metallic'].default_value = .9 if m[3] == 1 else 0
    if m[3] == 4: b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = 5
    return x


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; out = a[0]; only = [n for n in a[a.index('--only') + 1].split(',') if n] if '--only' in a else list(KIT); pics = a[a.index('--bild') + 1] if '--bild' in a else None; store = out + '.d'; os.makedirs(store, exist_ok=True)
    for name in only:
        t = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); w = KIT[name](); bpy.context.view_layer.update(); z, nv, nt = finish(name, w); open(f'{store}/{name}.bin', 'wb').write(z); print(f'{name:12} {nv:6} Ecken {nt:6} Dreiecke {len(z) // 1024:5} kB {time.time() - t:5.1f} s', flush=True)
        if pics: os.makedirs(pics, exist_ok=True); picture(f'{pics}/{name}.jpg')
    old = json.load(open(out))['parts'] if os.path.exists(out) else {}  # was schon im Ergebnis steht, bleibt
    done = {n: base64.b64encode(open(f'{store}/{n}.bin', 'rb').read()).decode() if os.path.exists(f'{store}/{n}.bin') else old[n] for n in KIT if os.path.exists(f'{store}/{n}.bin') or n in old}
    json.dump({'mats': [[f'{c:06x}', r, k, ch] for _, c, r, k, ch in MATS], 'parts': done}, open(out, 'w'), separators=(',', ':')); print(f'{len(done)} von {len(KIT)} Stuecken, {os.path.getsize(out) // 1024} kB', flush=True)
