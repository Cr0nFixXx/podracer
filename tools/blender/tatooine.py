# Bauwerke fuer Tatooine, in Blender modelliert (Remake 28.12.2026). Alles eigene Entwuerfe.
#
#   blender -b -P tools/blender/tatooine.py -- src/assets/kits/tatooine.json [--only rippe,bug] [--bild /ordner]
#
# Zwischenstand: Jedes fertige Stueck liegt als <json>.d/<name>.bin neben dem Ergebnis. Bricht ein Lauf ab, nimmt der naechste mit --only nur
# die fehlenden und setzt alles neu zusammen. Koordinaten wie im Spiel: x quer, y hoch, z entlang der Strecke, Meter.
# Danach immer: node tools/blender/pack.mjs src/assets/kits/tatooine.json (halb so gross, verlustfrei) und npm run build.
# Format je Stueck: gzip(Kopf, Ort uint16 x3, Normale int8 x3, Stoff/Kante/Verdeckung uint8 x3, Index uint16|uint32), base64 im JSON.
import base64, bmesh, bpy, gzip, json, math, os, random, struct, sys, time
from mathutils import Euler, Matrix, Vector
from mathutils.bvhtree import BVHTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # die Erzaehlorte (2KZI) holen sich Werkzeuge aus ando.py, oovo.py und malastare.py

PI, V = math.pi, Vector
# Name: Farbe, Rauheit, Art (0 Lack, 1 Metall, 2 Stein, 3 weich, 4 Licht, 6 Putz), Lichtkanal
MATS = [('hull', 0x8d8474, .58, 0, 0), ('hull2', 0x69645b, .64, 0, 0), ('red', 0x74402e, .62, 0, 0), ('teal', 0x4d6b64, .62, 0, 0), ('ochre', 0xa9844e, .64, 0, 0), ('iron', 0x4b4540, .56, 1, 0),
        ('steel', 0x807d77, .42, 1, 0), ('dark', 0x201e1c, .74, 1, 0), ('brass', 0x94703f, .4, 1, 0), ('rust', 0x683f2a, .8, 0, 0), ('clay', 0xa38462, .94, 6, 0), ('plaster', 0xc4ab87, .93, 6, 0),
        ('stone', 0x8f795c, .95, 2, 0), ('rubber', 0x1c1b1a, .82, 3, 0), ('cloth', 0x9d4a30, .92, 3, 0), ('cloth2', 0xc9b48c, .92, 3, 0), ('warm', 0xffb067, 1, 4, 0), ('cool', 0x86cfff, 1, 4, 0), ('alarm', 0xff3a1c, 1, 4, 2), ('soot', 0x2b2622, .9, 0, 0),
        # Stufenzeile (2KZC): Stampflehm in drei Toenen, Kalk, Kupfer blank und mit Gruenspan, Bohlen. Neue Stoffe nur hinten anfuegen, die Nummern stehen in den fertigen Teilen
        ('lehm', 0xb08a60, .95, 2, 0), ('lehm2', 0x93694a, .95, 2, 0), ('lehm3', 0xc9ab80, .95, 2, 0), ('kalk', 0xd8c9ab, .94, 2, 0), ('kupfer', 0x9b5d3a, .42, 1, 0), ('patina', 0x5e8372, .55, 1, 0), ('bohle', 0x5b3d29, .84, 0, 0)]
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


def haut(w, sec, z0, z1, belts, stringers, n, low=1.2, windows=()):
    """Einzelteile auf einer Rumpfhaut (2KX). sec(z) = (rx, ry, cy, Potenz). Gurte, Laengsstringer, Luken, Rohrbuendel, Luefter, Fenster, lose Bleche.
    Alles sitzt auf der Haut und folgt ihrer Neigung, unter `low` Metern Hoehe steht nichts."""
    R = w.r
    def on(a, z, out=0.0):
        rx, ry, cy, pw = sec(z); c, q = math.cos(a), math.sin(a); r = (abs(c) ** pw + abs(q) ** pw) ** (-1 / pw); x, y = c * r * rx, q * r * ry
        nn = V((math.copysign(abs(x / rx) ** (pw - 1) / rx, x), math.copysign(abs(y / ry) ** (pw - 1) / ry, y), 0)).normalized(); return V((x, y + cy, z)) + nn * out, nn
    def seat(a, z, out=0.0, spin=0.0):
        p, y = on(a, z, out); q, _ = on(a, z + 1, out); t = (q - p).normalized(); x = y.cross(t).normalized(); t = x.cross(y); m = Matrix((x, y, t)).transposed().to_4x4(); m.translation = p; w.m.append(w.m[-1] @ m @ Euler((0, spin, 0)).to_matrix().to_4x4())
    ok = lambda a, z: on(a, z)[0].y > low
    def free():
        while True:
            a, z = R.uniform(0, 2 * PI), R.uniform(z0 + 2, z1 - 2)
            if ok(a, z) and on(a, z)[0].y > low + 1.5: return a, z
    # Gurte um den Rumpf, je Feld ein Stueck, einzelne fehlen
    for z in belts:
        for k in range(56):
            a, b = k / 56 * 2 * PI, (k + 1) / 56 * 2 * PI
            if ok(a, z) and ok(b, z) and R.random() > .05: w.beam(on(a, z, .1)[0], on(b, z, .1)[0], .34, .95, 'hull2' if R.random() < .8 else 'rust', 0)
        for k in range(0, 56, 4):
            a = (k + .5) / 56 * 2 * PI
            if ok(a, z): seat(a, z, .28); w.box(.26, .12, .26, mat='steel', bevel=0); w.pop()
    # Stringer: flache Rippen in Laengsrichtung, von Gurt zu Gurt
    zz = sorted([z0, z1, *belts])
    for a in stringers:
        for p, q in zip(zz, zz[1:]):
            m = max(2, int((q - p) / 5)); pts = [p + .5 + (q - p - 1) * i / m for i in range(m + 1)]
            if R.random() < .9:
                for u, v in zip(pts, pts[1:]):
                    if ok(a, u) and ok(a, v): w.beam(on(a, u, .1)[0], on(a, v, .1)[0], .3, .34, 'hull2', 0)
    for i in range(n):
        a, z = free(); kind = R.random(); spin = R.choice((0, 0, 0, PI / 2)) + R.uniform(-.02, .02)
        seat(a, z, 0, spin)
        if kind < .3:  # Luke mit Rahmen, Riegeln und Griff
            x, d = R.uniform(1.3, 2.7), R.uniform(1.2, 2.5); w.box(x + .4, .2, d + .4, 0, .06, 0, 'iron', .06); w.box(x, .16, d, 0, .18, 0, R.choice(('hull', 'hull', 'hull2', 'ochre', 'red')), .05); w.box(.12, .14, d * .5, x * .32, .3, 0, 'steel', 0)
            for s in (-1, 1): w.box(.34, .16, .2, s * x * .36, .28, -d * .5 - .02, 'steel', 0)
        elif kind < .5:  # Luefter: Rahmen mit Lamellen ueber einem dunklen Schacht
            x, d = R.uniform(1.6, 3.4), R.uniform(1.4, 2.4); m = max(4, int(d / .3)); w.box(x, .08, d, 0, .05, 0, 'dark', .02)
            for s in (-1, 1): w.box(.18, .34, d + .3, s * (x / 2 + .06), .12, 0, 'iron', .04); w.box(x + .3, .34, .18, 0, .12, s * (d / 2 + .06), 'iron', .04)
            for k in range(m): w.box(x, .05, d / m * .8, 0, .2, (k + .5) / m * d - d / 2, 'hull2' if k % 5 else 'rust', 0, rx=-.55)
        elif kind < .68: w.junk(-1.5, 1.5, -1.5, 1.5, .0, 5, ('steel', 'iron', 'hull2', 'ochre'), .9); w.tube([(-1.4, .0, -.6), (-1.3, .45, -.5), (0, .5, -.4), (1.2, .45, -.7), (1.3, .0, -.8)], .1, 'rubber', 6)
        elif kind < .8:  # aufgesetztes Flickblech mit Nietreihe
            x, d = R.uniform(2, 4.2), R.uniform(1.6, 3.4); w.box(x, .14, d, 0, .08, 0, R.choice(('rust', 'red', 'teal', 'ochre', 'hull2')), .04, ry=R.uniform(-.12, .12))
            for k in range(int(x / .55)): w.box(.12, .08, .12, -x / 2 + .3 + k * .55, .18, d / 2 - .16, 'steel', 0); w.box(.12, .08, .12, -x / 2 + .3 + k * .55, .18, -d / 2 + .16, 'steel', 0)
        elif kind < .9: w.lathe([(0, .5), (.42, .5), (.5, .42), (.55, .1), (.9, .06), (.9, -.1)], 'steel', 14); w.lathe([(.98, -.1), (.98, .14), (1.2, .14), (1.2, -.1)], 'iron', 16)
        else: w.box(.5, 1.1, 1.8, 0, .4, 0, 'hull2', .12, top=.6); w.beam((0, .9, .4), (R.uniform(-.4, .4), R.uniform(1.8, 3), .5), .1, .1, 'steel', .02)
        w.pop()
    # Rohrbuendel: folgen der Haut ueber mehrere Felder, von Schellen gehalten
    for i in range(max(2, n // 14)):
        a, z = free(); l = R.uniform(12, 26); e = min(z1 - 1, z + l); pipes = R.randint(2, 4)
        for k in range(pipes):
            b = a + (k - pipes / 2) * .035; pts = [on(b, z + (e - z) * t / 8, .3 + .05 * (k % 2))[0] for t in range(9) if ok(b, z + (e - z) * t / 8)]
            if len(pts) > 2: w.tube([on(b, z - .3, -.4)[0], *pts, on(b, e + .3, -.4)[0]], .13 + .05 * (k % 3), ('brass', 'steel', 'rust', 'rubber')[(i + k) % 4], 8)
        for t in range(1, 8, 2):
            q = z + (e - z) * t / 8
            if ok(a, q): seat(a, q, .3); w.box(pipes * .9 + .6, .2, .3, -.4, .22, 0, 'iron', .04); w.pop()
    for a, y0, y1, step in windows:  # Fensterband: dunkle Scheiben in einem Rahmen
        z = y0
        while z < y1:
            if R.random() < .88: seat(a, z, 0); w.box(1.5, .22, step * .72, 0, .06, 0, 'iron', .05); w.box(1.05, .12, step * .52, 0, .16, 0, 'dark' if R.random() < .93 else 'warm', .03); w.pop()
            z += step


def bug():
    """Bugsektion, 132 m, hinten aufgerissen. Liegt mit dem Kiel im Sand."""
    w = Work(11); R = w.r; secs = []; N = 40; Z = [0, 2.5, 5, 8.5, 12, 16, 20, 24.5, 29, 33.5, 38, 42.5, 47, 51.5, 56, 60.5, 65, 69.5, 74, 78.5, 83, 87.5, 92, 96.5, 101, 105.5, 110, 118, 125]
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
    def sec(z): f = min(1, (z + 3) / 58) ** .62; return 3 + 22 * f + 2 * math.sin(z / 25), 2.6 + 15 * f, 12 + 3.4 * (1 - f), 2.6
    haut(w, sec, 8, 108, (17, 33, 49, 64, 79, 94, 107), (.12, .5, 1.05, 2.09, 2.64, 3.02), 58, 2, ((.32, 24, 100, 2.6), (PI - .32, 24, 100, 2.6)))
    for i in range(26):  # aufgerissene Bleche am Riss, nach aussen gebogen
        a = R.uniform(-.1, PI + .1); rx, ry, cy, _ = sec(112); x, y = math.cos(a) * rx * 1.02, math.sin(a) * ry * 1.02 + cy; w.at(x, y, R.uniform(112, 123), 0, 0, a - PI / 2); l = R.uniform(2, 5.5); w.box(R.uniform(1.4, 3.6), .13, l, 0, .3, l * .3, R.choice(('hull', 'hull2', 'rust', 'hull2')), .04, rx=R.uniform(-.75, -.2), rz=R.uniform(-.2, .2)); w.pop()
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
    for i, z in enumerate((0, 3, 6, 10, 14, 18, 22, 26, 30, 34, 38, 42, 46, 50, 54, 61, 67)): f = 1 - .16 * max(0, 1 - z / 20); secs.append([(x, y, z + (R.uniform(-4, 5) if i > 14 else 0)) for x, y in ngon(27 * f, 17 * f, 44, 2.8, PI / 44, 0, 13)])
    w.loft(secs, 'hull', 1, .06, (True, False), ('hull', 'hull', 'hull2', 'hull2', 'red', 'rust'), .16, .13, .06)
    for x, y, k in ((-16, 13, 1), (16, 13, 1), (0, 17.5, 1.16)): w.at(x, y, 1, -PI / 2, 0, 0, k); bell(w, 3, 8, 13); w.pop()
    for s in (-1, 1): w.at(s * 26, 18, 16, 0, 0, s * -.55); w.loft([[(x, y, z * k + 6 * (1 - k)) for x, z in ngon(1.1 * k, 13, 12, 2)] for y, k in ((-2, 1), (4, .94), (10, .8), (16, .6), (19, .42))], 'hull2', 1, .05, tints=('hull2', 'hull', 'red'), gap=.12); w.pop()
    for z in (52, 57, 62, 66):
        ring = ngon(26, 16, 16, 2.8, PI / 16, 0, 13)
        for a, b in zip(ring, ring[1:] + ring[:1]):
            if R.random() < .8: w.beam((*a, z), (*b, z), 1, .7, 'iron', .08)
        for y in (6, 13, 20): w.box(44 - abs(y - 13) * 1.6, .32, 4.8, 0, y, z, R.choice(('soot', 'hull2', 'rust')), .06, rx=R.uniform(-.06, .06))
    def sec(z): f = 1 - .16 * max(0, 1 - z / 20); return 27 * f, 17 * f, 13, 2.8
    haut(w, sec, 2, 54, (5, 16, 28, 40, 52), (.1, .42, .9, 1.35, 1.8, 2.24, 2.72, 3.04, 3.5, 4.1, 4.71, 5.32, 5.92), 74, -4.2, ((.3, 9, 48, 2.4), (PI - .3, 9, 48, 2.4)))
    for i in range(34):  # aufgerissene Bleche und Kabel am Riss
        a = R.uniform(0, 2 * PI); rx, ry, cy, _ = sec(58); x, y = math.cos(a) * rx * 1.02, math.sin(a) * ry * 1.02 + cy; w.at(x, y, R.uniform(55, 65), 0, 0, a - PI / 2); l = R.uniform(2, 5.5); w.box(R.uniform(1.4, 3.6), .13, l, 0, .3, l * .3, R.choice(('hull', 'hull2', 'rust', 'hull2')), .04, rx=R.uniform(-.75, -.2), rz=R.uniform(-.2, .2)); w.pop()
        if i % 3 == 0: w.tube([(x * .9, y * .9 + 1.3, 58), (x * .92, y * .9 + 1, 66), (x * .9 + R.uniform(-1, 1), y * .9 - 1.2, 69 + R.uniform(0, 3))], R.uniform(.09, .2), R.choice(('rubber', 'brass', 'rust')), 6)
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
    w = Work(73); R = w.r; A = 60
    w.box(3, .5, 24, 1.4, .2, 12, 'stone', .12); w.box(3, .5, 24, A - 1.4, .2, 12, 'stone', .12)
    for z in (0, 8, 16):
        w.box(A, .7, 1.5, A / 2, .3, z + 1, 'clay', .18); w.box(A, .5, .8, A / 2, .8, z + 1, 'plaster', .12)
        for x0, sg in ((3.4, 1), (A - 3.4, -1)):  # Nischen mit Laeden und Lampen
            for a, b, h, m in ((0, 7, .55, 'plaster'),): w.box(.7, .8, 6.2, x0 + sg * 8, .3, z + 5, 'clay', .14); w.box(7.6, .7, .7, x0 + sg * 4, .3, z + 2.1, 'plaster', .12); w.box(7.6, .7, .7, x0 + sg * 4, .3, z + 7.9, 'plaster', .12)
            w.box(5.6, .16, 4.6, x0 + sg * 3.8, -.02, z + 5, 'soot' if R.random() < .4 else 'teal', .04); w.box(1.1, .34, 3.4, x0 + sg * 1.2, .5, z + 5, 'ochre', .06); w.box(.3, .3, 2.6, x0 + sg * 6.6, .42, z + 5, 'warm', .03)
            if R.random() < .7: w.box(3, .12, 5, x0 + sg * 7.2, 1.5, z + 5, R.choice(('cloth', 'cloth2')), .02, rz=sg * .5)
        for x in (19, 24, 30, 36, 41): w.box(1.4, .5, 5.6, x, .16, z + 5, 'clay' if x % 2 else 'plaster', .14)
        w.lathe([(0, 1.9), (.7, 1.8), (.8, 1.5), (.5, 1.2), (0, 1.2)], 'warm', 12).matrix_world = Matrix.Translation((30, 0, z + 5)); w.tube([(30, .3, z + 5), (30, 1.3, z + 5)], .06, 'iron', 6)
        w.rope((15, .8, z + 5), (45, .8, z + 5.4), -1.1, .05)
    for x, r in ((11.6, .24), (12.3, .16), (48.6, .22)): w.tube([(x, .5, 0), (x, .5, 24)], r, 'brass', 8, False)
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


# ================================================================ Arena: die Stufenzeile (2KZC, 28.12.2026)
# Eigener Entwurf: Haeuser aus Stampflehm in sichtbaren Lagen, auf hohem Steinsockel, zur Strasse mit schraegen Strebepfeilern und Laeden hinter
# Lattenwerk, jede Etage springt zurueck und traegt eine Terrasse. Tonnendaecher aus Kupfer, schraege Windhauben, Gestelle, die Wasser aus der Luft
# holen. Rundum gebaut und geschlossen, 21 m tief. Strasse bei x < 0, die Zeile laeuft in z, y = 0 ist die Kante der Piste, der Sockel reicht 9 m tiefer.
def lagen(w, x0, x1, z0, z1, y0, y1, lean=.0, step=.62, tone=None):
    """Baukoerper aus Stampflehm: jede Lage ein eigener Ring mit weicher Kante, kein Ton zweimal gleich hoch."""
    y, cx, cz, rx, rz = y0, (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2
    while y < y1 - .08:
        h = min(y1 - y, step * w.r.uniform(.72, 1.28)); h = y1 - y if y1 - y - h < .3 else h; q = 1 - lean * (y - y0) / max(.1, y1 - y0); b = w.r.uniform(.0, .045)
        ring = lambda e, yy: [(cx + px, yy, cz + pz) for px, pz in ngon(rx * q + e, rz * q + e, 48, 26)]
        w.loft([ring(b - .03, y), ring(b, y + .035), ring(b + .012, y + h * .5), ring(b, y + h - .035), ring(b - .03, y + h)], tone or w.r.choice(('lehm', 'lehm', 'lehm3', 'lehm2', 'lehm', 'lehm3')), 0, 0); y += h


def oeffnung(w, breit, hoch, art, licht=None):
    """Fenster oder Tuer in einer Wand mit Blick nach -x, Mitte bei (0, 0, 0): Laibung, Sturz, Laden aus Latten oder Blatt."""
    R = w.r; w.box(.5, hoch + .5, breit + .5, .12, 0, 0, 'kalk', .1); w.box(.4, hoch, breit, -.06, 0, 0, licht or ('warm' if R.random() < .4 else 'soot'), .02); w.box(.6, .3, breit + .9, -.1, hoch / 2 + .3, 0, 'bohle', .06)
    if art == 'latten':
        n = max(3, int(hoch / .2))
        for i in range(n): w.box(.05, .15, breit - .1, -.27, -hoch / 2 + (i + .5) * hoch / n, 0, 'bohle', .015, rz=.62)
        for e in (-1, 0, 1): w.box(.09, hoch, .1, -.3, 0, e * (breit / 2 - .05), 'bohle', .02)
    elif art == 'kreuz':
        for e in (-.25, .25): w.box(.1, hoch, .08, -.24, 0, e * breit, 'bohle', .02)
        w.box(.1, .08, breit, -.24, hoch * .12, 0, 'bohle', .02)
    elif art == 'laden':
        for e in (-1, 1):
            w.at(-.2, 0, e * (breit / 2 + .06), 0, -e * R.uniform(.5, 1.5)); w.box(.09, hoch, breit * .48, 0, 0, e * breit * .24, R.choice(('patina', 'red', 'ochre', 'bohle')), .03); w.box(.05, .1, breit * .44, -.07, hoch * .28, e * breit * .24, 'iron', .02); w.box(.05, .1, breit * .44, -.07, -hoch * .28, e * breit * .24, 'iron', .02); w.pop()
    elif art == 'tuer':
        t = R.choice(('patina', 'red', 'ochre', 'bohle')); w.box(.16, hoch - .1, breit - .16, -.2, -.05, 0, t, .05)
        for i in range(4): w.box(.06, .12, breit - .4, -.3, -hoch / 2 + .5 + i * (hoch - .9) / 3, 0, 'iron', .03)
        for e in (-1, 1): w.box(.07, hoch - .3, .1, -.3, -.05, e * (breit / 2 - .24), 'iron', .02)
        w.box(.08, .5, .16, -.32, 0, breit * .28, 'brass', .03); w.box(.06, .16, breit * .5, -.3, hoch * .33, 0, 'warm', .02)


def tonne(w, x0, x1, z0, z1, y, h, m='kupfer'):
    """Tonnendach mit Stehfalzen, laeuft in z."""
    cx, rx = (x0 + x1) / 2, (x1 - x0) / 2 + .35; bow = lambda z, e: [(cx + (rx + e) * math.cos(t), y + (h + e) * math.sin(t), z) for t in (PI - i / 18 * PI for i in range(19))]; n = max(4, round((z1 - z0) / 1.05))
    w.loft([bow(z0 - .4 + (z1 - z0 + .8) * i / (n * 2), 0) + [(x1 + .3, y - .28, z0 - .4 + (z1 - z0 + .8) * i / (n * 2)), (x0 - .3, y - .28, z0 - .4 + (z1 - z0 + .8) * i / (n * 2))] for i in range(n * 2 + 1)], m, 0, .02)
    for i in range(n + 1): w.tube(bow(z0 - .4 + (z1 - z0 + .8) * i / n, .05), .07, m, 6)
    for e in (x0 - .3, x1 + .3): w.beam((e, y - .15, z0 - .5), (e, y - .15, z1 + .5), .26, .3, 'bohle')
    w.box(1.1, .6, (z1 - z0) * .6, cx, y + h + .22, (z0 + z1) / 2, 'patina', .1)
    for i in range(int((z1 - z0) * .6 / .7)): w.box(1.3, .08, .1, cx, y + h + .3, z0 + (z1 - z0) * .2 + .35 + i * .7, 'iron', .02)
    for e in (z0 - .1, z1 + .1): w.lathe([(0, -.1), (.55, -.1), (.62, 0), (.55, .1), (0, .1)], 'steel', 16).matrix_world = w.m[-1] @ Matrix.Translation((cx, y + h * .5, e)) @ Euler((PI / 2, 0, 0)).to_matrix().to_4x4()


def windhaube(w, x, z, y, h, ry=0):
    """Schacht mit schraegem Maul: faengt den Wind und drueckt ihn ins Haus."""
    lagen(w, x - 1.25, x + 1.25, z - 1.1, z + 1.1, y - .6, y + h, .06, .8); w.at(x, y + h, z, 0, ry); prof = [(-1.5, -.1), (1.45, -.1), (1.6, 1.0), (.9, 2.5), (-1.7, 3.3), (-1.75, 3.0), (-1.45, 2.8)]
    w.loft([[(px, py, e) for px, py in prof] for e in (-1.25, -1.12, 1.12, 1.25)], 'kupfer', 0, .05); w.box(.3, 2.3, 2, -1.45, 1.45, 0, 'soot', .02)
    for i in range(7): w.box(.5, .06, 2.1, -1.62, .5 + i * .34, 0, 'patina', .02, rz=.55)
    for e in (-1, 1): w.beam((-1.6, .1, e * 1.16), (-1.72, 3.1, e * 1.16), .12, .12, 'iron', .02)
    w.pop()


def wasserfalle(w, x, y, z, ry=0, n=9):
    """Gestell mit schraegen Blechen und Rinne: daran schlaegt sich nachts das Wasser nieder."""
    w.at(x, y, z, 0, ry); [w.beam((e * 1.7, 0, d), (e * 1.7, 2.9, d * .5), .12, .12, 'iron', .02) for e in (-1, 1) for d in (-.9, .9)]
    for i in range(n): w.box(3.3, .04, .42, 0, .55 + i * .26, .1 - i * .05, 'steel' if i % 3 else 'patina', .01, rx=.7)
    w.tube([(-1.9, .32, -.35), (1.9, .24, -.35)], .11, 'brass', 7); w.tube([(1.9, .24, -.35), (2.1, .1, -.35), (2.1, -.6, -.35)], .07, 'brass', 6); w.pop()


def treppe(w, x, y0, y1, z0, z1, breit=1.6):
    """Freie Treppe an einer Wand, in z ansteigend, mit Gelaender."""
    n = max(4, round((y1 - y0) / .27)); dz = (z1 - z0) / n
    for i in range(n): yy = y0 + (y1 - y0) * (i + 1) / n; w.box(breit, .22, abs(dz) + .08, x, yy - .11, z0 + dz * (i + .5), 'stone', .03); w.box(breit * .8, yy - y0 + .1, abs(dz) + .02, x, (y0 + yy) / 2 - .16, z0 + dz * (i + .5), 'lehm2', 0)
    for i in range(0, n, 4): w.beam((x - breit / 2 + .06, y0 + (y1 - y0) * (i + 1) / n, z0 + dz * (i + .5)), (x - breit / 2 + .06, y0 + (y1 - y0) * (i + 1) / n + 1.05, z0 + dz * (i + .5)), .07, .07, 'iron', .01)
    w.tube([(x - breit / 2 + .06, y0 + (y1 - y0) / n + 1.05, z0 + dz * .5), (x - breit / 2 + .06, y1 + 1.05, z1 - dz * .5)], .045, 'iron', 5)


def tuch(w, x0, y0, x1, y1, z0, z1, m, sag=.35):
    """Sonnentuch zwischen Hauswand (x1, y1) und Stangen (x0, y0), haengt durch und ist am Rand gebogt."""
    n, k = 9, 7; top = [[(x0 + (x1 - x0) * i / (k - 1), y0 + (y1 - y0) * i / (k - 1) - sag * math.sin(PI * i / (k - 1)) * (.55 + .45 * math.cos((j / (n - 1) - .5) * 5)), z0 + (z1 - z0) * j / (n - 1)) for i in range(k)] for j in range(n)]
    w.loft([r + [(p[0], p[1] - .05, p[2]) for p in reversed(r)] for r in top], m, 0, 0)
    for z in (z0 + .1, z1 - .1): w.tube([(x0, -.2 + .9, z), (x0, y0 + .15, z)], .06, 'bohle', 6)


def laden(w, z, art):
    """Ein Feld der Strassenseite, 7 m breit: Laden, Werkstatt oder Lager hinter den Pfeilern."""
    R = w.r; X = 3.2
    if art == 0:
        w.at(X, 2.75, z - 1.9); oeffnung(w, 1.7, 3.2, 'tuer', 'soot'); w.pop(); w.at(X, 3, z + 1.25); oeffnung(w, 3, 2.2, 'latten'); w.pop(); w.box(1, .9, 3.4, X - .8, 1.35, z + 1.25, 'bohle', .06); w.box(1.2, .1, 3.7, X - .8, 1.85, z + 1.25, 'lehm3', .03); w.junk(X - 1.2, X - .5, z - .2, z + 2.6, 1.9, 9, ('kupfer', 'patina', 'red', 'ochre', 'brass', 'kalk'), .55)
    elif art == 1:
        w.box(.5, 4.2, 5.4, X + .05, 3, z, 'iron', .08)
        for i in range(11): w.box(.2, .33, 5, X - .22, 1.12 + i * .36, z, 'steel' if i % 4 else 'patina', .06)
        w.box(.5, .5, 5.6, X - .3, 5.2, z, 'iron', .1); w.tube([(X - .5, 5.2, z - 2.9), (X - .5, 5.2, z + 2.9)], .2, 'steel', 9); w.box(.1, .7, .5, X - .35, 2.6, z + 2.95, 'ochre', .04); [w.lathe([(.05, 0), (.42, .02), (.44, .18), (.4, .55), (.4, .62), (.44, .98), (.42, 1.14), (.05, 1.15)], m, 16).__setattr__('matrix_world', w.m[-1] @ Matrix.Translation((X - 1.1 - .3 * q, .95, z - 2.2 + q * .95))) for q, m in enumerate(R.sample(('patina', 'red', 'ochre', 'steel', 'rust'), 3))]
    else:
        w.box(.5, 4.4, 6, X + .1, 3.1, z, 'lehm2', .06)
        for i in range(4): w.box(.95, .09, 5.6, X - .5, 1.5 + i * .98, z, 'bohle', .03); w.junk(X - .85, X - .2, z - 2.6, z + 2.6, 1.55 + i * .98, 9, ('kupfer', 'patina', 'red', 'ochre', 'kalk', 'steel', 'rust'), .6)
        for e in (-2.8, -.95, .95, 2.8): w.box(1, 4.3, .12, X - .5, 3.1, z + e, 'bohle', .03)
    w.lathe([(0, .42), (.2, .34), (.24, .05), (.16, -.12), (0, -.14)], 'warm', 12).matrix_world = w.m[-1] @ Matrix.Translation((1.2, 5.2, z)); w.beam((1.2, 5.6, z), (1.2, 6.4, z), .05, .05, 'iron', 0)


def sockel(w, L, tief=21):
    for k in range(5): w.box(tief + .5 - k * .22, 2.1, L + (.0 if k else .1), .55 + tief / 2, -8.1 + k * 2.0, L / 2, 'stone' if k % 2 else 'lehm2', .14)
    w.box(tief - .2, .98, L - .02, .75 + tief / 2, .52, L / 2, 'stone', .1)
    for z in [1.6 + i * 2.05 for i in range(int((L - 1) / 2.05))]: w.box(.4, .5, 1.75, .5, w.r.uniform(-.2, .3), z, 'stone', .1)


def stufenhaus(w, z0, L, etagen, dach, laeden):
    """Ein Haus der Zeile von z0 bis z0 + L."""
    R = w.r; w.at(0, 0, z0); n = max(1, round(L / 8)); f = L / n; lagen(w, 3.3, 20.6, .25, L - .25, .9, 6.3)
    for i in range(n + 1):
        z = min(L - .85, max(.85, i * f)); w.box(3.1, 1.1, 1.9, 1.95, 1.3, z, 'stone', .12, top=.94); w.box(2.7, 4.9, 1.55, 2.05, 3.9, z, 'kalk', .16, top=.7); w.box(2.3, .42, 1.7, 2.1, 6.2, z, 'bohle', .06)
    for i in range(n): laden(w, (i + .5) * f, laeden[i % len(laeden)]); (R.random() < .8) and tuch(w, .15, 4.5, 3.0, 5.7, (i + .5) * f - 2.7, (i + .5) * f + 2.7, R.choice(('cloth', 'cloth2', 'teal', 'cloth')))
    w.beam((1.1, 6.62, .1), (1.1, 6.62, L - .1), .5, .5, 'bohle'); w.beam((2.6, 6.62, .1), (2.6, 6.62, L - .1), .4, .5, 'bohle'); [w.beam((.35, 6.98, z), (3.2, 6.98, z), .22, .24, 'bohle', .04) for z in [.5 + i * 1.18 for i in range(int((L - .6) / 1.18) + 1)]]
    w.box(20.2, .42, L - .1, 10.6, 7.28, L / 2, 'stone', .08)
    # erste Terrasse: Bruestung mit Wasserspeiern, Teppiche, Laube
    for i in range(n): w.box(.5, 1.15, f - 1.0, .85, 8.0, (i + .5) * f, 'lehm3', .14); w.box(.72, .2, f - .8, .85, 8.62, (i + .5) * f, 'kalk', .06); w.box(1.3, .2, .3, .2, 7.5, (i + .2) * f, 'stone', .05)
    for i in range(n): (R.random() < .7) and w.box(.07, 1.5, R.uniform(1, 1.9), .52, 7.98, (i + R.uniform(.3, .7)) * f, R.choice(('cloth', 'teal', 'cloth2', 'red')), .02)
    a, b = .8 + R.uniform(0, .5), L - .8 - R.uniform(0, .5); lagen(w, 6.3, 19.6, a, b, 7.45, 11.9); m = int((b - a) / 2.7)
    for i in range(m): w.at(6.25, 9.5 if i % 3 else 9.1, a + (i + .5) * (b - a) / m); oeffnung(w, 1.25, 2.0 if i % 3 else 2.9, ('latten', 'laden', 'tuer', 'latten', 'kreuz')[(i * 2 + etagen) % 5] if i % 3 else 'tuer'); w.pop()
    zl = R.uniform(1.2, L - 7.4); [w.beam((2.4, 7.4, zl + e), (2.4, 10.3, zl + e), .18, .18, 'bohle', .03) for e in (0, 2.9, 5.8)]; w.beam((2.4, 10.4, zl - .3), (2.4, 10.4, zl + 6.1), .2, .24, 'bohle'); [w.beam((2.1, 10.6, zl + q * .42), (6.4, 10.9, zl + q * .42), .09, .13, 'bohle', .02) for q in range(15)]; w.box(1.3, .5, 2.4, 4, 7.75, zl + 2.9, 'bohle', .08); w.box(1.1, .18, 2.2, 4, 8.08, zl + 2.9, 'cloth2', .06)
    y = 11.9; w.box(13.7, .34, b - a + .5, 12.9, y + .1, (a + b) / 2, 'stone', .08)
    if etagen > 2:
        [w.box(.4, .8, (b - a) * .46, 6.5, y + .6, a + (b - a) * q, 'lehm3', .1) for q in (.25, .75)]; c, d = (a + 1.2, a + (b - a) * .62) if R.random() < .5 else (a + (b - a) * .36, b - 1.2); lagen(w, 9.4, 18.6, c, d, y + .2, y + 4.4); k = max(2, int((d - c) / 2.9))
        for i in range(k): w.at(9.35, y + 2.2, c + (i + .5) * (d - c) / k); oeffnung(w, 1.2, 1.9, ('latten', 'kreuz', 'laden')[i % 3]); w.pop()
        for q in (-1, 1): z = a + 1.6 if c > a + 2 else b - 1.6; wasserfalle(w, 12 + q * 2.6, y + .3, z + (1.8 if c > a + 2 else -1.8), PI / 2 * R.choice((-1, 1)))
        a, b, y = c, d, y + 4.4; w.box(9.7, .3, b - a + .5, 14, y + .1, (a + b) / 2, 'stone', .06); X0, X1 = 9.6, 18.4
    else: X0, X1 = 7.4, 18.6
    if dach == 'tonne': h = (X1 - X0) * .3; w.box(X1 - X0, 1.2, b - a - .3, (X0 + X1) / 2, y + .7, (a + b) / 2, 'kalk', .08); tonne(w, X0, X1, a + .2, b - .2, y + 1.3, h, R.choice(('kupfer', 'patina')))
    else:
        for z, r in ((a + .3, 0), (b - .3, 0)): w.box(X1 - X0, .9, .45, (X0 + X1) / 2, y + .6, z, 'lehm3', .1)
        w.box(.45, .9, b - a, X0 + .1, y + .6, (a + b) / 2, 'lehm3', .1); w.junk(X0 + 1, X1 - 1, a + 1, b - 1, y + .25, 9, ('steel', 'patina', 'ochre', 'hull2', 'kupfer'), 1.5); wasserfalle(w, (X0 + X1) / 2, y + .25, b - 2.6, .3)
    windhaube(w, 17.2, R.uniform(a + 2, b - 2), y - 1 if dach == 'tonne' else y, R.uniform(3.6, 5.4), R.choice((0, PI / 2, -PI / 2)))
    # Rueckseite: Fenster, Rohre, Treppe zur Terrasse
    for i in range(n * 2): w.at(20.65, R.uniform(3, 4), (i + .5) * L / (n * 2), 0, PI); oeffnung(w, 1.1, 1.6, R.choice(('latten', 'kreuz', 'laden'))); w.pop()
    for i in range(n): w.at(19.65, 9.6, (i + .5) * f, 0, PI); oeffnung(w, 1.2, 1.9, 'latten'); w.pop(); z = (i + .12) * f; w.tube([(20.85, .9, z), (20.85, 6.7, z), (20.2, 7.7, z), (19.85, 7.9, z), (19.85, 11.4, z)], .13, R.choice(('brass', 'kupfer', 'steel')), 7)
    t = R.uniform(2.2, 4.2); w.tube([(3.6, y + 1, L * .5), (3.6, y + 1 + t, L * .5)] if etagen < 0 else [(X1 - .8, y + 1, a + 1), (X1 - .8, y + 6 + t, a + 1)], [.09, .04], 'iron', 6); [w.beam((X1 - 1.7 + q * .2, y + 4.4 + t + q * .5, a + 1), (X1 + .1 - q * .2, y + 4.4 + t + q * .5, a + 1), .05, .05, 'steel', 0) for q in range(3)]; w.pop()


def zeile_a(): w = Work(211); sockel(w, 24); stufenhaus(w, 0, 15.6, 3, 'tonne', (0, 1)); stufenhaus(w, 15.7, 8.3, 2, 'flach', (2,)); return w
def zeile_b(): w = Work(223); sockel(w, 24); stufenhaus(w, 0, 8.2, 2, 'tonne', (1,)); stufenhaus(w, 8.3, 15.7, 3, 'flach', (2, 0)); return w


def zeile_c():
    """Mit Gasse: zwischen zwei Haeusern steigt eine Treppe zur zweiten Reihe, darueber ein Brueckenzimmer."""
    w = Work(237); R = w.r; sockel(w, 24); stufenhaus(w, 0, 8.9, 3, 'flach', (0,)); stufenhaus(w, 15.1, 8.9, 2, 'tonne', (1,))
    for i in range(24): x = 1.4 + i * .78; w.box(.9, .32, 6, x, .95 + i * .262, 12, 'stone', .05); w.box(.8, .3 + i * .262, 5.9, x, .8 + i * .131, 12, 'lehm2', 0)
    lagen(w, 7.2, 13.4, 8.4, 15.6, 9.4, 13.2); w.box(6.8, .5, 7.4, 10.3, 9.2, 12, 'bohle', .08); [w.beam((7 + q * 1.3, 8.95, 8.6), (7 + q * 1.3, 8.95, 15.4), .26, .34, 'bohle') for q in range(6)]; w.at(7.15, 11.3, 12); oeffnung(w, 3.2, 1.9, 'latten', 'warm'); w.pop(); tonne(w, 7.4, 13.2, 8.6, 15.4, 13.3, 1.7, 'patina')
    for q in range(4): w.rope((2.5 + q * 4.2, 7.6 + .4 * q, 8.6), (3 + q * 4.2, 7.9 + .4 * q, 15.4), .5, .035); [w.box(.05, R.uniform(.7, 1.3), R.uniform(.5, .9), 2.8 + q * 4.2, 6.9 + .4 * q, 9.6 + 1.5 * k, R.choice(('cloth', 'cloth2', 'teal', 'red', 'kalk')), .01) for k in range(4) if R.random() < .75]
    [w.lathe([(0, .4), (.2, .32), (.22, .04), (0, -.12)], 'warm', 10).__setattr__('matrix_world', Matrix.Translation((x, y, z))) for x, y, z in ((2, 5.4, 9.4), (6.5, 6.6, 14.6), (15, 8.6, 9.5))]; return w


def kopf():
    """Kopfende einer Zeile, 10 m: der Sockel laeuft in Stufen aus, darauf die Zisterne mit ihrem Rad."""
    w = Work(251); R = w.r; lagen(w, .7, 21, 0, 4.2, -9, 5.2, .02); lagen(w, 2, 19.5, 3.6, 7.4, -9, 2.9, .04); lagen(w, 4, 17.6, 6.8, 9.8, -9, .9, .08); w.box(20.6, .3, 4.4, 10.8, 5.3, 2.1, 'stone', .08); w.box(17.8, .28, 3.9, 10.7, 3, 5.5, 'stone', .08); treppe(w, 1.7, .2, 5.3, 9.6, 1.2, 1.7)
    cx, cz, r = 11, 2.2, 3.1; w.lathe([(r * .98, 5.4), (r, 5.6)] + [(r + (.05 if i % 2 else 0), 5.8 + i * .5) for i in range(15)] + [(r * .97, 13), (r * .6, 14.1), (r * .22, 14.5), (r * .2, 15.1), (0, 15.2)], 'lehm3', 40)
    for h in (6.6, 8.4, 10.2, 12): w.lathe([(r + .02, h), (r + .16, h + .04), (r + .16, h + .3), (r + .02, h + .34)], 'kupfer', 40)
    w.tube([(cx - r - .35, .5, cz), (cx - r - .35, 12.6, cz), (cx - r * .4, 13.9, cz)], .2, 'brass', 9)
    for o in w.objs[-6:]: o.matrix_world = Matrix.Translation((cx, 0, cz)) @ o.matrix_world if o is not w.objs[-1] else o.matrix_world
    w.at(5.4, 7.7, 1.4, 0, .5); w.lathe([(1.7, -.12), (1.85, -.08), (1.85, .08), (1.7, .12), (1.62, 0), (1.7, -.12)], 'iron', 28).matrix_world = w.m[-1] @ Euler((PI / 2, 0, 0)).to_matrix().to_4x4(); [w.beam((0, 0, 0), (1.7 * math.cos(q / 8 * 2 * PI), 1.7 * math.sin(q / 8 * 2 * PI), 0), .1, .1, 'steel', .01) for q in range(8)]; w.beam((0, 0, -.4), (0, 0, 1.4), .3, .3, 'iron'); w.box(.6, 2.6, .6, 0, -1.2, 1.1, 'iron', .06); w.pop()
    for q in range(5): w.box(.5, .9, .5, 2 + q * 3.9, 5.8, 4.05, 'lehm3', .08)
    w.beam((1.6, 6.3, 4.05), (18.4, 6.3, 4.05), .28, .24, 'kalk'); wasserfalle(w, 16.5, 5.45, 2.1, .2); w.junk(5, 16, 4.4, 7, 3.15, 9, ('patina', 'ochre', 'steel', 'kupfer', 'red'), 1.2); return w


def hof(seed):
    """Haus der zweiten Reihe, rund 32 x 26 m: drei Stufen um einen Hof, eigene Daecher, von allen Seiten fertig. Ersetzt den alten Stadtblock."""
    w = Work(seed); R = w.r
    for k in range(4): w.box(33 - k * .5, 2.2, 27 - k * .5, 0, -6.4 + k * 2.1, 0, 'stone' if k % 2 else 'lehm2', .16)
    lagen(w, -15.5, 15.5, -12.5, 12.5, .8, 6.6); w.box(31.8, .4, 25.8, 0, 6.8, 0, 'stone', .08); s = R.choice((-1, 1)); lagen(w, -13.8, 3.5, -11 if s > 0 else -3.2, 3.2 if s > 0 else 11, 7, 11.8); lagen(w, 4.4, 14, -10.6, 10.6, 7, 10.6); lagen(w, -11.6, -2.4, -9.4 * s - 3.2 if s > 0 else 1.2, 1.2 if s < 0 and False else (-9.4 * s + 9.6 if s > 0 else 9.4), 12, 15.8)
    for X, Z, dx, dz, W in ((-15.55, 0, 0, 1, 25), (15.55, 0, 0, 1, 25), (0, -12.55, 1, 0, 31), (0, 12.55, 1, 0, 31)):
        n = int(W / 3.6); ry = 0 if X < 0 else PI if X > 0 else (-PI / 2 if Z < 0 else PI / 2)
        for i in range(n):
            t = (i + .5) / n * W - W / 2; tief = i == n // 2; w.at(X + dx * t, 2.6 if tief else 3.6 + .5 * (i % 2), Z + dz * t, 0, ry); oeffnung(w, 1.8 if tief else 1.2, 3.3 if tief else 1.9, 'tuer' if tief else ('latten', 'laden', 'kreuz', 'latten')[(i + seed) % 4]); w.pop()
        for i in range(n // 2 + 1): t = i / (n // 2) * (W - 2) - W / 2 + 1; w.box(2.2 if dz else 1.3, 6, 1.3 if dz else 2.2, X * 1.03 + dx * t, 3.4, Z * 1.035 + dz * t, 'kalk', .14, top=.66)
    for X, Z, dx, dz, W, y in ((-13.85, (-3.9 if s > 0 else 3.9), 0, 1, 13, 9.3), (14.05, 0, 0, 1, 20, 9), (4.35, 0, 0, 1, 9, 9), (-5, (-11.05 if s > 0 else 11.05), 1, 0, 16, 9.3)):
        n = int(W / 3.1); ry = 0 if dz and (X < 0 or X == 4.35) else PI if dz else (-PI / 2 if Z < 0 else PI / 2)
        for i in range(n): t = (i + .5) / n * W - W / 2; w.at(X + dx * t, y, Z + dz * t, 0, ry); oeffnung(w, 1.25, 1.95, ('latten', 'laden', 'kreuz')[(i + seed) % 3]); w.pop()
    for (x0, z0, x1, z1) in ((-15.2, -12.2, 15.2, -12.2), (-15.2, 12.2, 15.2, 12.2), (-15.2, -12.2, -15.2, 12.2), (15.2, -12.2, 15.2, 12.2)):
        L = math.hypot(x1 - x0, z1 - z0); n = int(L / 5)
        for i in range(n): a, b = (i + .08) / n, (i + .92) / n; w.beam((x0 + (x1 - x0) * a, 7.5, z0 + (z1 - z0) * a), (x0 + (x1 - x0) * b, 7.5, z0 + (z1 - z0) * b), .45, 1.0, 'lehm3', .1)
    tonne(w, 4.8, 13.6, -10.2, 10.2, 11.2, 2.9, 'kupfer' if seed % 2 else 'patina'); w.box(8.6, .8, 20.6, 9.2, 10.9, 0, 'kalk', .06); zc = -8 if s > 0 else 5.4; tonne(w, -11.3, -2.7, zc - 3.6 if s > 0 else 1.6, zc + 3.6 if s > 0 else 9, 16, 2.4, 'patina' if seed % 2 else 'kupfer')
    windhaube(w, 1.4, -5 * s, 11.6, 5, 0); windhaube(w, -12.2, 1.2 * s, 11.8, 4, PI / 2); [wasserfalle(w, -9 + q * 4.6, 7.05, 8.2 * s, .1 * q) for q in range(3)]; treppe(w, 2.6, 7, 11.8, 9.8 * s, 2.6 * s, 1.7); w.junk(-12, 2, 5 * s if s > 0 else -10, 10 if s > 0 else -5, 7.05, 14, ('patina', 'ochre', 'steel', 'kupfer', 'red', 'bohle'), 1.6); tuch(w, -14.4, 9.4, -8, 10.4, 4.4 * s if s > 0 else -11, 11 if s > 0 else -4.4, R.choice(('cloth', 'teal')), .5)
    w.tube([(12.6, 13, -8.6), (12.6, 23, -8.6)], [.14, .05], 'iron', 7); [w.beam((11.6 + q * .2, 18.5 + q * 1.2, -8.6), (13.6 - q * .2, 18.5 + q * 1.2, -8.6), .07, .07, 'steel', 0) for q in range(4)]; w.lathe([(0, 0), (.22, .2), (0, .5)], 'alarm', 8).matrix_world = Matrix.Translation((12.6, 23, -8.6)); return w


# ------------------------------------------------ Abzweigweiser (2KZF)
# Vorn ist +z, der Ursprung liegt am Boden unter der Mitte, die Mitte der Pfeile 6,5 m hoch. Pfeile zeigen nach +x, das Spiel spiegelt das Stueck, wenn der
# Weg nach links abgeht. Die Fuesse reichen 9 m in den Boden. Je Strecke eine Bauart, keine Schilder: Man liest die Form, das Licht kommt aus ihr.
def schenkel(x, y, b, h, k, s, t, q):
    """Punkt auf einem Pfeilschenkel: t laeuft vom hinteren Ende zur Spitze, q quer ueber die Breite k."""
    return (x - b / 2 + (b - k) * t + k * q, y + s * h / 2 * (1 - t))


def weiser_boonta():
    """Rippenweiser, 15 m breit: zwei Rippen des Frachters als Pfosten, dazwischen drei Pfeilfedern aus Rumpfblech an Ketten."""
    w = Work(307); R = w.r; n = 16; T = [i / n for i in range(n + 1)]
    for s in (-1, 1):
        inn = [V((s * (6.3 + 1.7 * math.sin(t * PI * .72) - 2.6 * t * t), -9 + 20.5 * t, -.4 + .8 * t * t)) for t in T]; out = [p + V((s * (1.25 - .35 * t), 0, 0)) for p, t in zip(inn, T)]
        for i in range(n):
            w.web(inn[i], out[i], out[i + 1], inn[i + 1], .14, .2, 'iron'); w.beam(inn[i], inn[i + 1], .62, .13, 'hull2', .03); w.beam(out[i], out[i + 1], .62, .13, 'iron', .03)
            if i > 5: [w.lathe([(.085, 0), (.085, .05), (.05, .085), (0, .09)], 'steel', 8).__setattr__('matrix_world', Matrix.Translation(inn[i].lerp(out[i], q) + V((0, .1, .08))) @ Euler((PI / 2, 0, 0)).to_matrix().to_4x4()) for q in (.1, .9)]
        # alte Aussenhaut haengt noch an der Rippe
        for i, m in ((7, 'hull'), (9, 'red'), (11, 'hull2'), (12, 'teal')): a, c = out[i], out[i + 2]; w.slab([(0, 0), (s * R.uniform(1.1, 1.9), R.uniform(-.3, .3)), (s * R.uniform(.9, 1.7), c.y - a.y - R.uniform(0, .5)), (0, c.y - a.y)], .07, m, .02, Matrix.Translation(a + V((0, 0, .2))) @ Euler((0, s * R.uniform(-.25, .12), 0)).to_matrix().to_4x4())
        w.loft([[(s * 7.4 + x, y, z) for x, z in ngon(q * 1.25, q, 14, 3)] for y, q in ((-6, 2.6), (.4, 2.4), (.9, 2.1), (1.15, 1.7))], 'stone', 0, .16)
        for k in range(5): a = k * 1.26 + s; w.box(R.uniform(.7, 1.5), R.uniform(.4, .9), R.uniform(.7, 1.4), s * 7.4 + math.cos(a) * 2.7, .2, math.sin(a) * 2.3, R.choice(('stone', 'rust', 'hull2')), .12, R.uniform(-.3, .3), a, R.uniform(-.3, .3))
        w.lathe([(.16, 0), (.2, .1), (.2, .42), (.12, .55), (0, .6)], 'alarm', 14).matrix_world = Matrix.Translation(inn[-1] + V((s * .4, .15, 0))); w.rope(inn[-1] + V((s * .5, 0, 0)), (s * 12.6, -1, -2.6), .5, .045, 'steel', 14)
    for y, z, r in ((10.9, .1, .2), (10.2, .45, .11), (6.5, -.55, .24), (3.1, -.35, .13)): x = 6.4 if y > 9 else 7.5; w.tube([(-x, y, z), (-x / 3, y - .05, z), (x / 3, y + .04, z), (x, y, z)], r, 'steel', 14); [w.lathe([(r * 1.5, -.16), (r * 1.7, -.1), (r * 1.7, .1), (r * 1.5, .16)], 'brass', 16).__setattr__('matrix_world', Matrix.Translation((q, y, z)) @ Euler((0, 0, PI / 2)).to_matrix().to_4x4()) for q in (-x * .62, 0, x * .62)]
    for i, (x, m, m2) in enumerate(((-3.9, 'hull', 'hull2'), (.1, 'red', 'hull'), (4.1, 'ochre', 'hull2'))):
        w.at(x, 6.5 + R.uniform(-.12, .12), .16, rz=R.uniform(-.035, .035), rx=R.uniform(-.05, .02)); b, h, k = 3.9, 5.4, 1.75
        for s in (-1, 1):
            p = lambda t, q: schenkel(0, 0, b, h, k, s, t, q)
            for a, c, mm in ((0, .33, m), (.345, .655, m2 if (i + s) % 2 else m), (.67, 1, m)):  # drei Bleche je Schenkel, ueberlappt und genietet
                w.slab([p(a, 0), p(a, 1), p(c, 1), p(c, 0)], .16, mm, .035, Matrix.Translation((0, 0, .02 * (a > .3) + .02 * (a > .6))))
                for t in (a + .035, c - .035):
                    for q in (.08, .24, .76, .92): X, Y = p(t, q); w.lathe([(.062, 0), (.062, .03), (.035, .06), (0, .066)], 'steel', 8).matrix_world = w.m[-1] @ Matrix.Translation((X, Y, .11)) @ Euler((PI / 2, 0, 0)).to_matrix().to_4x4()
            w.slab([p(.09, .36), p(.09, .64), p(.94, .64), p(.94, .36)], .08, 'soot', .02, Matrix.Translation((0, 0, .1))); w.slab([p(.12, .4), p(.12, .6), p(.92, .6), p(.92, .4)], .07, 'warm', .01, Matrix.Translation((0, 0, .15)))
            for t in (.2, .5, .8): w.beam((*p(t, .3), .19), (*p(t, .7), .19), .09, .07, 'iron', .02)
            w.beam((*p(.06, .5), -.1), (*p(.96, .5), -.1), .2, .24, 'iron', .04); X, Y = p(.04, .5); w.pop(); [w.rope((x + X + e, 6.5 + Y * .98, .1), (x + X + e * 2.2, 10.85 if s > 0 else 3.1, .1), .04, .045, 'steel', 5) for e in (-.3, .3)]; w.at(x, 6.5, .16)
        w.pop()
    w.at(5.9, 1.4, 1.5, ry=.5); w.box(1.7, 1.2, 1.1, mat='ochre', bevel=.08); w.junk(-.7, .7, -.4, .4, .6, 5, big=.5); w.pop(); w.tube([(5.6, 2, 1.4), (6.6, 3.4, .6), (6.9, 5.4, -.2), (6.2, 6.5, -.5)], .07, 'rubber', 8)
    for k in range(6): x = -5.4 + 2.1 * k; w.box(.05, R.uniform(1, 2.2), R.uniform(.35, .6), x, 9.7 - R.uniform(0, .3), .45, R.choice(('cloth', 'cloth2', 'red')), .01, rz=R.uniform(-.12, .12))
    return w


def weiser_mosespa():
    """Lamellenweiser, 15 m breit: zwei Pfeiler aus Stampflehm unter einem Tonnendach, dazwischen Lamellen aus Bronze, die drei Pfeile bilden. Licht faellt durch."""
    w = Work(331); R = w.r
    for s in (-1, 1):
        y, k = -9, 0
        while y < 10.2:  # Lagen, jede anders dick und ein wenig versetzt
            h = R.uniform(.34, .72) if y > -1 else 2.2; t = max(0, min(1, (y + 1) / 11)); w.box(2.7 - .8 * t + R.uniform(-.05, .05), h + .02, 3 - .9 * t + R.uniform(-.05, .05), s * 7.1 + R.uniform(-.03, .03), y + h / 2, 0, ('lehm', 'lehm2', 'lehm', 'lehm3')[k % 4], .07); y += h; k += 1
        w.box(3.5, 1.3, 3.8, s * 7.1, .1, 0, 'stone', .16); w.box(3.1, .4, 3.4, s * 7.1, .95, 0, 'kalk', .1); w.box(2.5, .3, 2.7, s * 7.1, 10.3, 0, 'kalk', .07)
        for e in (-1, 1): w.box(.6, 5.4, .55, s * 7.1 + e * 1.15, 2.6, 1.5, 'lehm3', .1, rx=-.09, top=.62)  # Strebepfeiler
        for q in range(5): w.beam((s * 7.1 - .95 + q * .47, 8.4, -1.4), (s * 7.1 - .95 + q * .47, 8.4, 1.62), .15, .17, 'bohle', .03)
        w.rope((s * 5.4, 9.8, 1.2), (s * 5.4, 8.3, 1.2), 0, .02, 'iron', 2); w.at(s * 5.4, 7.75, 1.2); w.lathe([(.05, .62), (.2, .5), (.27, .42), (.27, .36)], 'kupfer', 18); w.lathe([(.2, .36), (.24, .1), (.2, -.2)], 'warm', 18); w.lathe([(.27, -.2), (.27, -.28), (.1, -.4), (0, -.42)], 'kupfer', 18); [w.beam((math.cos(a) * .25, .4, math.sin(a) * .25), (math.cos(a) * .25, -.24, math.sin(a) * .25), .03, .03, 'patina', .008) for a in (i * PI / 3 for i in range(6))]; w.pop()
    # Dach: Kupferbahnen mit Falz auf Boegen
    for i in range(23):
        x = -8.7 + i * .79; w.tube([(x, 10.5 + 1.35 * math.sin(a), -1.75 * math.cos(a)) for a in (PI * q / 12 for q in range(13))], .05, 'patina', 6)
        if i < 22: bm = bmesh.new(); v = [[bm.verts.new((x + e, 10.5 + 1.31 * math.sin(a), -1.71 * math.cos(a))) for a in (PI * q / 14 for q in range(15))] for e in (.02, .77)]; [bm.faces.new((v[0][q], v[1][q], v[1][q + 1], v[0][q + 1])) for q in range(14)]; w.add(bm, 'patina' if R.random() < .7 else 'kupfer', 0)
    for z in (-1.6, 1.6): w.beam((-8.7, 10.45, z), (8.7, 10.45, z), .24, .3, 'bohle', .04)
    for y in (3.3, 9.7): w.beam((-6, y, 0), (6, y, 0), .34, .42, 'kupfer', .05); [w.box(.5, .56, .5, x, y, 0, 'patina', .05) for x in (-5.7, -1.9, 1.9, 5.7)]
    # drei Pfeile: jede Zeile eine Lamelle, nach vorn geneigt, Laenge und Lage geben die Spitze
    for i in range(3):
        x0 = -3.9 + i * 3.95; rows = 17
        for r in range(rows):
            v = (r / (rows - 1)) * 2 - 1; t = 1 - abs(v); y = 6.5 + v * 2.85; a = x0 - 1.95 + 2.05 * t; w.box(1.85, .055, .42, a + .92, y, .22, 'kupfer' if (r + i) % 5 else 'brass', .015, rx=.55)
            for e in (.08, 1.77): w.box(.07, .3, .3, a + e, y, .16, 'patina', .015)
        for s in (-1, 1):
            p = lambda t, q: schenkel(x0, 6.5, 3.9, 5.7, 1.85, s, t, q); w.slab([p(.03, .06), p(.03, .94), p(.985, .94), p(.985, .06)], .05, 'warm', .01, Matrix.Translation((0, 0, -.12))); w.beam((*p(0, 0), -.02), (*p(1, 0), -.02), .12, .36, 'patina', .02); w.beam((*p(0, 1), -.02), (*p(1, 1), -.02), .12, .36, 'patina', .02)
        for x in (x0 - 1.0, x0 + .9): w.beam((x, 3.3, -.3), (x, 9.7, -.3), .13, .16, 'kupfer', .02)
    for x, k in ((-5, 1), (-4.1, .72), (4.9, .85)): w.at(x, 0, 1.5, k=k); w.lathe([(.34, 0), (.62, .5), (.7, .95), (.5, 1.4), (.3, 1.55), (.36, 1.7), (.27, 1.68), (.22, 1.5)], 'clay', 30); w.pop()
    for i in range(3): w.box(9.6 - i * .9, .3, 3.4 - i * .7, 0, .15 + i * .3, 0, ('stone', 'kalk', 'lehm3')[i], .08)
    return w


def weiser_dunepass():
    """Sturmweiser, 16 m breit: Gittermast auf gestapelten Bloecken, quer daran ein Holm mit drei Paaren gepfeilter Fluegel. Hinten faengt ein Segel den Wind."""
    w = Work(353); R = w.r
    for i, (y, q) in enumerate(((-7, 3.3), (-2.6, 3.1), (.5, 2.9), (1.7, 2.3), (2.7, 1.8))): h = (4.4, 3.1, 1.2, 1, .8)[i]; w.loft([[(x, yy, z) for x, z in ngon(q * e, q * e, 9, 2.6, i * .37 + PI / 9)] for yy, e in ((y, 1), (y + h * .86, .98), (y + h, .9))], 'stone' if i % 2 else 'lehm2', 0, .14)
    feet = [V((math.cos(a) * 1.15, 3.3, math.sin(a) * 1.15)) for a in (PI / 2 + k * 2 * PI / 3 for k in range(3))]; tops = [V((math.cos(a) * .42, 11.6, math.sin(a) * .42)) for a in (PI / 2 + .9 + k * 2 * PI / 3 for k in range(3))]; N = 9
    at = lambda k, t: feet[k % 3].lerp(tops[k % 3], t)
    for k in range(3):
        w.tube([at(k, i / 12) for i in range(13)], .13, 'iron', 12)
        for i in range(N): w.tube([at(k, i / N), at(k + 1, (i + 1) / N)], .055, 'steel', 8); w.tube([at(k, (i + 1) / N), at(k + 1, (i + 1) / N)], .05, 'steel', 8); w.lathe([(.19, -.09), (.21, 0), (.19, .09)], 'iron', 12).matrix_world = Matrix.Translation(at(k, (i + 1) / N))
    w.lathe([(.9, 5.9), (1.05, 6.05), (1.05, 6.95), (.9, 7.1)], 'iron', 40); w.lathe([(1.12, 6.3), (1.16, 6.36), (1.16, 6.64), (1.12, 6.7)], 'brass', 40); [w.box(.16, .2, .1, math.cos(a) * 1.08, 6.86, math.sin(a) * 1.08, 'steel', .02, ry=-a) for a in (i * PI / 9 for i in range(18))]
    w.tube([(x, 6.5, .75 + .012 * x * x) for x in (-7.4 + .925 * i for i in range(17))], [.2 + .1 * math.sin(PI * i / 16) for i in range(17)], 'hull', 18)
    for x in (-6.6, -4.4, -2.2, 0, 2.2, 4.4, 6.6): z = .75 + .012 * x * x; w.lathe([(.36, -.14), (.4, -.08), (.4, .08), (.36, .14)], 'steel', 20).matrix_world = Matrix.Translation((x, 6.5, z)) @ Euler((0, 0, PI / 2)).to_matrix().to_4x4()
    for i, (x0, m) in enumerate(((-4.3, 'ochre'), (-.2, 'hull'), (3.9, 'red'))):
        for s in (-1, 1):  # Fluegel: Wurzel vorn am Holm, Spitze zurueck und nach aussen, Profil mit runder Nase
            secs = []; M = 11
            for j in range(M):
                t = j / (M - 1); cx, cy = x0 + 1.75 - 3.3 * t - .5 * t * t, s * (.25 + 2.75 * t); ch, th = 1.9 - .85 * t, .3 - .2 * t; z0 = .95 + .35 * t * t; ring = []
                for q in range(18): a = q / 18 * 2 * PI; c = math.cos(a); ring.append((cx + c * ch / 2, 6.5 + cy, z0 + math.sin(a) * th * .5 * (1.25 - .55 * c)))
                secs.append(ring)
            w.loft(secs, m, 0, 0); edge = [V((x0 + 1.75 - 3.3 * t - .5 * t * t + (1.9 - .85 * t) * .16, 6.5 + s * (.25 + 2.75 * t), 1.0 + .35 * t * t + (.3 - .2 * t) * .56)) for t in (k / 10 for k in range(11))]; w.tube(edge, .085, 'warm', 8)
            for t in (.22, .5, .78): c = V((x0 + 1.75 - 3.3 * t - .5 * t * t, 6.5 + s * (.25 + 2.75 * t), .95 + .35 * t * t)); ch = 1.9 - .85 * t; w.beam(c + V((-ch * .5, 0, .13)), c + V((ch * .5, 0, .16)), .09, .12, 'iron', .02)
            w.tube([(x0 - .9, 6.5, .8), (x0 - 1.5, 6.5 + s * 1.6, .55), (x0 - 1.7, 6.5 + s * 2.5, .95)], .05, 'steel', 8)
        w.lathe([(0, -.45), (.24, -.3), (.36, 0), (.34, .5), (0, .95)], 'iron', 20).matrix_world = Matrix.Translation((x0 + 1.5, 6.5, .9)) @ Euler((0, 0, -PI / 2)).to_matrix().to_4x4()
    # Windmesser, Segel, Abspannung, Sandbleche
    w.tube([(0, 11.4, 0), (0, 13.4, 0)], .09, 'steel', 10); [(w.tube([(0, 13.1, 0), (math.cos(a) * 1.1, 13.1, math.sin(a) * 1.1)], .035, 'steel', 6), w.lathe([(0, -.24), (.17, -.17), (.24, 0), (.21, 0), (.14, -.13), (0, -.2)], 'brass', 16).__setattr__('matrix_world', Matrix.Translation((math.cos(a) * 1.1, 13.1, math.sin(a) * 1.1)) @ Euler((PI / 2, -a, 0)).to_matrix().to_4x4())) for a in (k * 2 * PI / 3 for k in range(3))]
    w.lathe([(.13, 13.4), (.18, 13.5), (.18, 13.8), (.1, 13.95), (0, 14)], 'alarm', 14)
    for i in range(7): w.slab([(0, 0), (.62, .05), (.62, 2.9 - i * .24), (0, 2.75 - i * .24)], .035, ('cloth', 'cloth2')[i % 2], .008, Matrix.Translation((-7.4 + i * .1, 6.7 + i * .02, .9 - i * .5)) @ Euler((0, PI / 2 + .12 * math.sin(i * 1.7), .04)).to_matrix().to_4x4())
    w.beam((-7.4, 6.6, 1.2), (-6.7, 6.7, -2.9), .1, .1, 'bohle', .02); w.beam((-7.4, 9.7, 1.2), (-6.7, 8.2, -2.9), .08, .08, 'bohle', .02)
    for x, z in ((-7.2, -4.5), (7.2, -4.5), (0, 6.2)): w.rope((x * .06, 11.4, z * .06), (x, -.6, z), .35, .04, 'steel', 16); w.box(.9, 1.4, .9, x, -.2, z, 'stone', .14, ry=x)
    for k in range(5): a = -.5 + k * .55; w.slab([(-.8, 0), (.8, 0), (.65, 1.9), (-.65, 1.9)], .07, ('hull2', 'rust', 'ochre')[k % 3], .02, Matrix.Translation((math.cos(a) * 3.4, .1, math.sin(a) * 3.4)) @ Euler((-.32, PI / 2 - a, 0), 'YXZ').to_matrix().to_4x4())
    w.box(1.3, 1.7, .8, 1.6, 4.2, 1.1, 'teal', .08); w.tube([(1.6, 5, 1.1), (1.4, 5.8, 1.3), (.8, 6.3, 1)], .06, 'rubber', 8); w.junk(1.1, 2.1, .8, 1.4, 5.05, 4, big=.4); return w


# ---------------------------------------------------------------- Erzaehlorte auf leerem Land (2KZI, 31.12.2026). Innen zeigt +x zur Bahn, `ort` dreht das auf +z wie bei den uebrigen Teilen
def ort(seed): w = Work(seed); w.at(0, 0, 0, 0, -PI / 2, 0); return w


def tisch(w, seed, rx=15, rz=18):
    """Felstisch unter dem Ort, im Spiel drei Meter hoch (`sink: -3` in tatooine.ts): sonst verdecken ihn die Felskanten der Schlucht."""
    from mustafar import podest
    podest(w, rx, rz, 8, seed, ('stone', 'lehm2'), 'lehm3', -.6)


def duene(w, x, z, lx, lz, h, seed):
    """Angewehter Sand: flacher Haufen mit Rippeln, geschlossener Koerper."""
    from malastare import haufen
    return haufen(w, x, z, lx, lz, h, 'lehm3', seed, 34, 3.4, .4, .16)


def krug(w, x, y, z, h, m='clay', t=0., n=22):
    from ando import put
    put(w, w.lathe([(0, 0), (h * .17, 0), (h * .3, h * .22), (h * .34, h * .48), (h * .26, h * .74), (h * .13, h * .86), (h * .14, h * .96), (h * .19, h), (h * .11, h), (0, h * .9)], m, n, mod=lambda a, i: 1 + .012 * math.sin(3 * a + i)), (x, y, z), Euler((0, x, t)).to_matrix().to_4x4())


def dachsegel(w, a, b, c, d, sack, m, seed=1, masten=True):
    """Sonnensegel zwischen vier Punkten, geflickt, an Masten und Leinen."""
    from oovo import haut as stoff
    from mathutils import noise
    a, b, c, d = V(a), V(b), V(c), V(d); f = lambda u, v: (lambda p: p - V((0, sack * 16 * u * (1 - u) * v * (1 - v) + .12 * noise.noise(p * .8 + V((seed, 0, 0))), 0)))(a.lerp(b, u).lerp(d.lerp(c, u), v)); stoff(w, f, 26, 20, m, .06); [w.tube([f(i / 14, q) for i in range(15)], .05, 'cloth2', 5) for q in (0, 1)]; [w.tube([f(q, i / 14) for i in range(15)], .05, 'cloth2', 5) for q in (0, 1)]
    if masten:
        for p, q in ((a, c), (b, d), (c, a), (d, b)): o = (p - q).normalized(); w.tube([(p.x, -2.4, p.z), p + V((0, .35, 0))], .11, 'bohle', 8); w.rope(p, (p.x + o.x * 2.6, -.1, p.z + o.z * 2.6), .05, .03, 'cloth2', 5)


def zerlegeplatz():
    """Zerlegeplatz: ein Stueck aus dem Rumpf des Erzfrachters, auf Boecke gelegt. Platte fuer Platte wird es geschnitten, sortiert und verkauft. Eine haengt gerade am Kran."""
    from ando import bogen, put, quer
    from oovo import hin
    w = ort(261); R = w.r; tisch(w, 261); r = 5.6; bog = lambda z, a0, a1: [(math.cos(a) * r, 6.0 + math.sin(a) * r, z) for a in (a0 + (a1 - a0) * i / 22 for i in range(23))] + [(math.cos(a) * (r - .34), 6.0 + math.sin(a) * (r - .34), z) for a in (a1 - (a1 - a0) * i / 22 for i in range(23))]
    w.at(-3.2, 0, -1.6, 0, .08, .05); w.loft([bog(z, 1.0 + (.5 if z > 4 else .12 * math.sin(z * 2)), 4.55 - (.35 if z < -5 else 0)) for z in (-8.4 + i * 1.4 for i in range(13))], 'hull', 1, .05, tints=('hull', 'hull2', 'red'), gap=.1, deep=.07, skip=.1)
    for i in range(7): z = -7.8 + i * 2.6; w.tube([(math.cos(a) * (r - .62), 6.0 + math.sin(a) * (r - .62), z) for a in (.72 + 3.9 * q / 26 for q in range(27))], .2, 'iron', 7); [w.beam((math.cos(a) * (r - .3), 6 + math.sin(a) * (r - .3), z), (math.cos(a) * (r - .9), 6 + math.sin(a) * (r - .9), z), .16, .5, 'rust', .03) for a in (1.2, 1.9, 2.6, 3.3, 4.0)]
    for a in (1.35, 2.1, 2.85, 3.6): w.tube([(math.cos(a) * (r - .8), 6 + math.sin(a) * (r - .8), z) for z in (-8.6, -3, 3, 8.8)], .13, 'steel' if a < 2.5 else 'brass', 7)
    for z in (-6.4, 0, 6.0): w.beam((-3.8, -2.4, z), (-3.2, 2.2, z), .5, .6, 'rust', .06); w.beam((.8, -2.4, z), (.2, 1.2, z), .5, .6, 'rust', .06); w.beam((-5.0, .5, z), (2.2, .2, z), .5, .5, 'iron', .06); w.beam((-4.6, 2.0, z), (-1.2, .9, z), .4, .5, 'bohle', .05)
    for z in (-8.5, -2.2, 3.6): a = R.uniform(1.05, 1.4); [w.box(.1, .1, .5, math.cos(a + k * .06) * (r + .02), 6 + math.sin(a + k * .06) * (r + .02), z + k * .5, 'warm', .01) for k in range(3)]
    w.pop()
    # Kran mit Platte am Haken
    gitterm = lambda a, b, s, n, m: [(w.beam(p, q, .12, .12, m, .02), w.beam(p, V(a).lerp(V(b), (i + 1) / n) + (o2 if k % 2 else o1), .07, .07, m, .01)) for i in range(n) for k, (o1, o2) in enumerate(zip(E, E[1:] + E[:1])) for p, q in ((V(a).lerp(V(b), i / n) + o1, V(a).lerp(V(b), (i + 1) / n) + o1),)]
    E = [V((s, 0, t)) for s, t in ((.5, .5), (-.5, .5), (-.5, -.5), (.5, -.5))]; gitterm((-7.4, -2, 9.4), (-7.4, 13.4, 9.4), .5, 13, 'rust'); w.box(2.6, 1.2, 2.6, -7.4, .1, 9.4, 'lehm2', .12); E = [V((s, t, s)) * .36 for s, t in ((1, 1), (-1, 1), (-1, -1), (1, -1))]; gitterm((-7.4, 13.2, 9.4), (3.6, 15.2, 4.4), .4, 12, 'rust'); w.rope((-7.4, 15.6, 9.4), (3.4, 15.4, 4.5), -.1, .05, 'iron', 6); w.beam((-7.4, 13.0, 9.4), (-7.4, 15.8, 9.4), .3, .3, 'rust', .04); w.box(1.6, 1.2, 1.3, -9.0, 13.2, 10.2, 'iron', .1)
    w.tube([(3.5, 14.9, 4.5), (3.6, 9.4, 4.5)], .05, 'iron', 5); w.box(.5, .7, .4, 3.6, 9.2, 4.5, 'ochre', .08); w.at(3.7, 6.2, 4.5, .1, .5, .16); w.box(.26, 3.0, 4.4, 0, 0, 0, 'red', .06); [w.box(.12, .16, 4.2, .16, y, 0, 'iron', .02) for y in (-1.1, 0, 1.1)]; w.pop(); [w.rope((3.6, 8.9, 4.5), (3.7, 7.6, 4.5 + q * 1.6), 0, .04, 'iron', 3) for q in (-1, 1)]
    # sortierte Stapel, Rippen, Faesser, Karren
    for x, z, m, n in ((5.6, -6.4, 'hull', 9), (5.4, -2.4, 'hull2', 6), (8.4, -4.6, 'red', 5), (8.2, -8.2, 'teal', 4)):
        [w.box(2.5, .17, 3.1, x + R.uniform(-.14, .14), .1 + i * .24, z + R.uniform(-.14, .14), m if R.random() < .85 else 'rust', .03, ry=R.uniform(-.06, .06)) for i in range(n)]; [w.beam((x - 1.4, -.1, z + q), (x + 1.4, -.1, z + q), .2, .24, 'bohle', .02) for q in (-1, 1)]
    for i in range(6): w.tube([(5.0 + i * .5 + math.cos(a) * 2.6, .3 + i * .1 + .1 * math.sin(a * 2), 8.6 + math.sin(a) * 2.6) for a in (2.0 + 2.3 * q / 12 for q in range(13))], .15, 'iron' if i % 2 else 'rust', 6)
    for x, z, m in ((3.4, -10.2, 'ochre'), (4.6, -10.8, 'rust'), (3.0, -11.6, 'teal'), (9.6, .4, 'rust')): put(w, w.lathe([(0, 0), (.62, 0), (.66, .06), (.62, .5), (.66, .56), (.62, 1.1), (.66, 1.6), (.6, 1.66), (.56, 1.5), (0, 1.5)], m, 24), (x, -.1, z)); w.junk(x - .4, x + .4, z - .4, z + .4, 1.4, 4, big=.5)
    w.at(8.4, .2, 3.4, 0, .5, 0); w.box(2.6, .2, 1.7, 0, .95, 0, 'bohle', .04); [put(w, w.lathe([(0, -.12), (.2, -.16), (.24, 0), (.7, -.05), (.78, 0), (.7, .05), (.24, .06), (.2, .16), (0, .12)], 'iron', 26), (a, .72, q), hin((0, 0, 1))) for a in (-.8, .8) for q in (-1, 1)]; [w.beam((1.3, 1.0, q * .5), (3.0, .5, q * .4), .1, .1, 'bohle', .02) for q in (-1, 1)]; w.junk(-1, 1, -.6, .6, 1.05, 9, big=.9); w.pop()
    dachsegel(w, (4.2, 4.3, -13.6), (9.6, 3.6, -13.0), (9.2, 3.5, -9.0), (4.0, 4.4, -9.4), .5, 'cloth', 3); w.box(3.0, .14, 1.0, 6.6, 1.0, -11.8, 'bohle', .03); [w.box(.14, 1.0, .9, 6.6 + q * 1.3, .5, -11.8, 'bohle', .02) for q in (-1, 1)]; [krug(w, 5.8 + i * .7, 1.08, -11.8 + .2 * (i % 2), .5 + .1 * i) for i in range(3)]
    duene(w, -7.6, -6, 6, 8, 1.6, 5); duene(w, 1, 12, 7, 4.4, .9, 9); return w


def tiefbrunnen():
    """Tiefbrunnen: der Ring aus einem Triebwerk des Frachters dreht jetzt eine Kette aus Behaeltern, neunzig Meter tief. Ein alter Pumpenmotor treibt ihn an. Unter dem Segel warten die Kanister auf ihre Leute."""
    from ando import put, quer
    from oovo import hin
    from mathutils import noise
    w = ort(263); R = w.r; tisch(w, 263); rau = lambda a, i: 1 + .03 * noise.noise(V((math.cos(a) * 2, math.sin(a) * 2, i))) + .012 * math.sin(a * 22 + i)
    put(w, w.lathe([(3.5, -4), (3.5, 1.7), (3.8, 1.9), (4.7, 1.9), (5.0, 1.6), (5.1, .9), (6.0, .85), (6.2, .5), (6.3, -.1), (7.6, -.15), (7.8, -.5), (8.0, -3.4)], 'stone', 96, mod=rau, mats=('dark', 'stone', 'lehm3', 'stone', 'lehm2', 'stone', 'lehm3', 'stone', 'lehm3', 'stone', 'lehm2')), (-1.4, 0, 0)); put(w, w.lathe([(0, .2), (3.6, .2)], 'dark', 40), (-1.4, 0, 0))
    for k in range(30): a = k / 30 * 2 * PI; w.box(.5, .7, .84, -1.4 + math.cos(a) * 4.9, 1.5, math.sin(a) * 4.9, ('stone', 'lehm2', 'lehm3')[k % 3], .1, ry=-a)
    # Pfeiler und Rad, Scheibe zur Bahn
    for q in (-1, 1): w.loft([[(-1.4 + q * 2.2 + x * k, y, z * k * 1.0) for x, z in ngon(.95, 1.9, 22, 5)] for y, k in ((-2, 1.2), (1, 1.12), (4, 1.0), (7.4, .86), (8.0, .95), (8.3, .9))], 'lehm', 1, .06, tints=('lehm', 'lehm2', 'lehm3'), gap=.08, deep=.05)
    c = V((-1.4, 8.6, 0)); r = 4.4; put(w, w.lathe([(0, -3.2), (.5, -3.2), (.56, -1), (.8, -.8), (.8, .8), (.56, 1), (.5, 3.2), (0, 3.2)], 'steel', 30), c, hin((1, 0, 0)))
    put(w, w.lathe([(r - .7, -.8), (r + .1, -.95), (r + .28, -.7), (r + .28, .7), (r + .1, .95), (r - .7, .8), (r - .85, .3), (r - .85, -.3), (r - .7, -.8)], 'hull2', 96, mod=lambda a, i: 1 - (.02 * (math.sin(28 * a) > .4) if i in (2, 3) else 0), mats=('hull', 'red', 'hull2', 'red', 'hull', 'iron', 'dark', 'iron')), c, hin((1, 0, 0)))
    for k in range(22): a = k / 22 * 2 * PI; u = V((0, math.sin(a), math.cos(a))); t = V((0, math.cos(a), -math.sin(a))); w.loft([[c + u * d + t * (.05 * q + (d - 2) * .12) + V((x + .22 * q, 0, 0)) for x, q in ((-.34, -.5), (.34, -.5), (.34, .5), (-.34, .5))] for d in (.8, 1.8, 2.8, 3.7)], 'steel' if k % 7 else 'rust', 0, .02)
    for k in range(12): a = k / 12 * 2 * PI + .13; p = c + V((.98, math.sin(a) * r, math.cos(a) * r)); w.box(.14, .5, .7, p.x, p.y, p.z, 'iron', .03, rx=-a)
    for q in (-1, 1):
        [w.tube([(-1.4 + s, 8.6, q * 4.75), (-1.4 + s, .3, q * 3.1)], .06, 'iron', 5) for s in (-.5, .5)]
        for i in range(6): y, z = 7.2 - i * 1.25, q * (4.6 - .23 * i); put(w, w.lathe([(0, -.5), (.42, -.5), (.46, -.4), (.42, 0), (.46, .4), (.42, .5), (.2, .54), (0, .54)], ('hull', 'ochre', 'hull2')[i % 3], 20), (-1.4, y, z)); w.box(1.2, .1, .1, -1.4, y + .45, z, 'iron', .02)
    # Rinne zum Becken
    for i in range(7): w.box(1.35, .16, 1.0, 1.6 + i * 1.05, 6.0 - i * .52, 2.9 + i * .1, 'kalk', .03, rz=-.46); [w.box(1.35, .5, .16, 1.6 + i * 1.05, 6.2 - i * .52, 2.9 + i * .1 + q * .5, 'kalk', .03, rz=-.46) for q in (-1, 1)]
    for x, y in ((3.4, 5.0), (6.6, 3.4)): w.beam((x, -2, 3.1), (x, y - .1, 3.1), .4, .5, 'lehm2', .05)
    put(w, w.lathe([(0, .5), (2.0, .5), (2.1, 1.5), (2.5, 1.6), (2.6, 1.3), (2.7, -2.4)], 'kalk', 60, mod=rau, mats=('dark', 'kalk', 'kalk', 'kalk', 'lehm3')), (9.2, 0, 3.4)); put(w, w.lathe([(0, 1.2), (2.08, 1.2)], 'steel', 40), (9.2, 0, 3.4))
    # Pumpenmotor auf Schlitten: Zylinder mit Kuehlrippen, Riementrieb zum Rad, Auspuff, Schaltkasten
    g = V((-1.2, 0, -11.4)); [w.beam(g + V((-2.6, .1, q)), g + V((3.4, .1, q)), .5, .5, 'rust', .06) for q in (-1.4, 1.4)]; put(w, w.lathe([(0, -2.6), (1.0, -2.6), (1.5, -2.2), (1.7, -1.8), (1.7, 1.6), (1.4, 2.1), (.6, 2.3), (0, 2.3)], 'hull', 44), g + V((.2, 2.2, 0)), hin((1, 0, 0))); [put(w, w.lathe([(1.68, -.06), (2.05, -.05), (2.05, .05), (1.68, .06)], 'iron', 44), g + V((-1.5 + i * .34, 2.2, 0)), hin((1, 0, 0))) for i in range(10)]
    [w.beam(g + V((x, .3, q * 1.3)), g + V((x, 1.6, q * .9)), .3, .4, 'iron', .04) for x in (-1.6, 1.6) for q in (-1, 1)]; put(w, w.lathe([(0, -.3), (1.3, -.3), (1.36, -.2), (1.2, 0), (1.36, .2), (1.3, .3), (0, .3)], 'steel', 40), g + V((3.0, 2.2, 0)), hin((1, 0, 0))); [w.tube([g + V((3.0, 2.2 + q * 1.24, 0)), V((1.0, 8.6 + q * 1.1, -.2))], .11, 'rubber', 7) for q in (-1, 1)]; put(w, w.lathe([(0, -.24), (1.1, -.24), (1.16, 0), (1.1, .24), (0, .24)], 'steel', 36), (1.0, 8.6, 0), hin((1, 0, 0)))
    [w.tube([g + V((x, 3.6, .3)), g + V((x, 5.2, .5)), g + V((x - .3, 6.2 + .5 * i, .9))], [.24, .24, .3], 'soot', 12) for i, x in enumerate((-1.2, -.4))]; w.box(1.0, 1.7, 1.2, g.x + 3.0, 1.1, g.z + 3.0, 'ochre', .08); w.box(.08, .9, .8, g.x + 3.52, 1.3, g.z + 3.0, 'dark', .02); [w.box(.06, .12, .12, g.x + 3.58, 1.55 - .26 * (i // 3), g.z + 2.76 + .24 * (i % 3), m, .01) for i, m in enumerate(('cool', 'cool', 'alarm', 'dark', 'cool', 'warm'))]; w.junk(g.x - 1.6, g.x + 1.2, g.z - .5, g.z + .7, 3.8, 8, big=.8); w.rope(g + V((3.0, .6, 2.4)), g + V((1.0, 1.0, 1.4)), .3, .07, 'rubber', 8)
    for i in range(24): x, z = 6.4 + (i % 4) * 1.05 + R.uniform(-.15, .15), -7.8 + (i // 4) * 1.1 + R.uniform(-.15, .15); (krug(w, x, -.05, z, R.uniform(1.0, 1.4), ('clay', 'plaster')[i % 2]) if i % 5 == 0 else (w.box(.62, 1.05, .4, x, .5, z, ('teal', 'ochre', 'hull2', 'red')[(i * 7) % 4], .07, ry=R.uniform(-.4, .4)), w.box(.3, .14, .12, x, 1.1, z, 'iron', .02)))
    dachsegel(w, (4.4, 5.0, -9.6), (11.2, 3.6, -9.2), (11.2, 3.5, -1.4), (4.6, 5.0, -1.2), .8, 'cloth2', 5); dachsegel(w, (-9.6, 6.4, -4), (-4.8, 8.2, -4.6), (-4.8, 8.2, 4.6), (-9.8, 6.2, 4), .7, 'cloth', 8); duene(w, -8, 8, 6, 7, 1.4, 11); return w


def flaschenofen(w, x, z, h, r, seed, glut=True):
    """Flaschenofen aus Stampflehm: Bauch, Hals, Tritthoelzer, oben verrusst, unten das Feuerloch zur Bahn."""
    from ando import put
    from mathutils import noise
    prof = [(r * 1.12, -2.6), (r * 1.12, .4), (r * 1.02, .6), (r, h * .16), (r * .98, h * .3), (r * .86, h * .45), (r * .64, h * .6), (r * .44, h * .74), (r * .33, h * .87), (r * .33, h * .95), (r * .4, h), (r * .3, h), (r * .24, h * .9)]
    put(w, w.lathe(prof, 'lehm', 72, mod=lambda a, i: 1 + .035 * noise.noise(V((math.cos(a) * 2, math.sin(a) * 2, i + seed))) + .012 * math.sin(a * 9 + i), mats=('lehm2', 'lehm3', 'lehm', 'lehm', 'lehm', 'lehm2', 'lehm', 'lehm2', 'soot', 'soot', 'soot', 'dark')), (x, 0, z)); [w.tube([(x + math.cos(a) * r * k, y, z + math.sin(a) * r * k) for a in (q / 40 * 2 * PI for q in range(41))], .11, 'cloth2', 6) for y, k in ((h * .3, 1.0), (h * .52, .78))]
    for i in range(17): a = i * 1.1 + seed; t = .2 + .042 * i; k = 1.0 if t < .3 else 1.0 - (t - .3) * 1.55; p = V((x + math.cos(a) * r * k, h * t, z + math.sin(a) * r * k)); w.tube([p - V((math.cos(a), 0, math.sin(a))) * .4, p + V((math.cos(a), .1, math.sin(a))) * .75], .1, 'bohle', 6)
    w.box(1.5, 3.0, 2.8, x + r * .92, 1.3, z, 'lehm2', .16); w.slab([(-.8, 0), (.8, 0), (.8, 1.2), (.5, 1.8), (0, 2.0), (-.5, 1.8), (-.8, 1.2)], .3, 'warm' if glut else 'dark', .02, Matrix.Translation((x + r * .92 + .74, .2, z)) @ Euler((0, PI / 2, 0)).to_matrix().to_4x4()); w.box(.3, .3, 2.4, x + r * .92 + .8, 2.5, z, 'stone', .06)


def tonwerk():
    """Tonwerk: zwei Flaschenoefen, einer brennt, einer kuehlt ab. Aus dem rissigen Boden der Arena werden hier Kruege und Ziegel. Die Fehlbraende liegen auf einem Haufen."""
    from ando import put
    from mathutils import noise
    w = ort(271); R = w.r; tisch(w, 271, 14, 19); flaschenofen(w, -4.6, -6.0, 14.5, 4.6, 1); flaschenofen(w, -5.4, 5.8, 11.5, 3.9, 5, False)
    # Trockengestelle
    for x, z, n in ((4.6, -9.4, 0), (4.8, -4.6, 1)):
        for q in (-2.0, 2.0): [w.beam((x + s * .7, -1.6, z + q), (x + s * .6, 4.6, z + q), .16, .16, 'bohle', .02) for s in (-1, 1)]
        for l in range(4):
            y = .5 + l * 1.15; w.box(1.7, .1, 4.5, x, y, z, 'bohle', .02)
            for i in range(6): (krug(w, x + R.uniform(-.3, .3), y + .05, z - 1.8 + i * .72, R.uniform(.55, .9), ('clay', 'lehm2', 'plaster')[(i + l) % 3], 0, 16) if n else w.box(.9, .22, .5, x + R.uniform(-.1, .1), y + .16, z - 1.8 + i * .72, 'lehm2' if i % 3 else 'lehm', .04))
    dachsegel(w, (2.6, 5.6, -12.2), (7.4, 4.7, -12.2), (7.4, 4.7, -2.0), (2.6, 5.6, -2.0), .6, 'cloth2', 11)
    # Ziegelstapel mit Luftspalten
    for x, z, a, b, h in ((5.0, 3.4, 5, 4, 7), (8.6, 1.2, 4, 3, 4), (8.4, 7.6, 3, 3, 5)):
        for l in range(h):
            for i in range(a):
                for j in range(b):
                    if l == h - 1 and R.random() < .45: continue
                    w.box(.82 if l % 2 else .4, .3, .4 if l % 2 else .82, x + (i - a / 2) * .5, .1 + l * .33, z + (j - b / 2) * .95, ('clay', 'lehm2', 'red', 'clay')[(i * 3 + j + l) % 4], .04, ry=R.uniform(-.05, .05))
    # Tongrube, Drehscheibe, grosse Vorratskruege, Fehlbraende
    put(w, w.lathe([(0, -.2), (2.8, -.15), (3.2, .3), (3.7, .75), (4.4, .5), (5.2, -.1), (5.6, -2.4)], 'lehm3', 64, mod=lambda a, i: 1 + .08 * noise.noise(V((math.cos(a) * 1.6, math.sin(a) * 1.6, 4))), mats=('lehm2', 'lehm2', 'lehm3', 'lehm', 'lehm3', 'lehm3')), (4.0, 0, 11.6)); [w.beam((4.0 + math.cos(a) * 3.6, .3, 11.6 + math.sin(a) * 3.6), (4.2 + math.cos(a) * 2.7, 2.2, 11.6 + math.sin(a) * 2.7), .08, .08, 'bohle', .01) for a in (.4, .7)]
    put(w, w.lathe([(0, 0), (.9, 0), (.95, .12), (.9, .24), (.2, .26), (.18, .9), (.7, .95), (.7, 1.08), (0, 1.1)], 'stone', 36), (8.6, 0, -1.8)); krug(w, 8.6, 1.08, -1.8, .7, 'lehm2')
    for x, z, h, m in ((.4, -1.0, 3.2, 'clay'), (-.6, 1.2, 2.7, 'plaster'), (1.2, .6, 2.2, 'red'), (.2, 9.0, 2.6, 'clay')): krug(w, x, -.1, z, h, m, 0, 34)
    for i in range(34): a = R.uniform(0, 6.28); d = R.uniform(0, 2.6) ** .9; q = R.uniform(.2, .55); p = (8.8 + math.cos(a) * d, .05 + max(0, 1.3 - d * .5) * R.random(), -7.4 + math.sin(a) * d); put(w, w.lathe([(q, 0), (q * 1.3, q * .7), (q * 1.1, q * 1.3)], ('clay', 'lehm2', 'plaster', 'red')[i % 4], 12, R.uniform(0, 3), R.uniform(3.6, 5.6)), p, Euler((R.uniform(-1.4, 1.4), R.uniform(0, 3), R.uniform(-1.4, 1.4))).to_matrix().to_4x4())
    w.tube([(9.8, -1.6, 4.6), (9.8, 5.0, 4.6)], .09, 'bohle', 7); w.box(.5, .6, .5, 9.8, 4.7, 4.6, 'brass', .06); w.box(.1, .4, .34, 10.08, 4.7, 4.6, 'warm', .02); duene(w, -9.4, 0, 5, 10, 2.0, 3)
    from oovo import hin
    for x, z, h, rr in ((-4.6, -6.0, 14.5, 4.6), (-5.4, 5.8, 11.5, 3.9)):  # Ringleitung und Brenner
        w.tube([(x + math.cos(a) * rr * 1.2, 1.2, z + math.sin(a) * rr * 1.2) for a in (.5 + 5.3 * i / 40 for i in range(41))], .26, 'iron', 10); [(w.tube([(x + math.cos(a) * rr * 1.2, 1.2, z + math.sin(a) * rr * 1.2), (x + math.cos(a) * rr * 1.16, 2.2, z + math.sin(a) * rr * 1.16), (x + math.cos(a) * rr * .96, 2.6, z + math.sin(a) * rr * .96)], .14, 'kupfer', 8), put(w, w.lathe([(.1, -.2), (.3, -.16), (.3, .16), (.1, .2)], 'brass', 14), (x + math.cos(a) * rr * 1.18, 1.7, z + math.sin(a) * rr * 1.18))) for a in (.9, 1.7, 4.6, 5.4)]; put(w, w.lathe([(rr * .4, -.2), (rr * .5, -.16), (rr * .5, .16), (rr * .4, .2)], 'iron', 36), (x, h * .93, z))
    b = V((-.6, 1.5, -1.6)); put(w, w.lathe([(0, -.7), (1.3, -.7), (1.6, -.4), (1.6, .4), (1.3, .7), (.8, .74), (.7, .4), (0, .4)], 'steel', 44, mats=('hull2', 'hull2', 'hull', 'hull2', 'hull2', 'iron', 'dark')), b, hin((1, 0, 0))); [w.box(.1, .3, 1.1, b.x + .5, b.y + math.sin(a) * .4, b.z + math.cos(a) * .4, 'steel', .02, rx=-a) for a in (k * PI / 3 for k in range(6))]; w.tube([b + V((0, .8, -1.2)), b + V((-1.0, .6, -2.2)), b + V((-1.4, -.2, -2.6))], .34, 'iron', 12); w.tube([b + V((0, .9, 1.0)), b + V((-1.0, .4, 3.0)), b + V((-1.6, -.3, 4.4))], .34, 'iron', 12); w.box(1.6, .5, 2.2, b.x, .1, b.z, 'rust', .06)
    w.box(.8, 1.6, .9, 1.6, .8, -3.4, 'ochre', .07); w.box(.06, .7, .6, 2.02, 1.1, -3.4, 'dark', .02); [w.box(.05, .1, .1, 2.06, 1.3 - .22 * (i // 2), -3.52 + .24 * (i % 2), m, .01) for i, m in enumerate(('warm', 'cool', 'cool', 'alarm'))]
    [w.beam((.2, .05, q), (7.4, .05, q), .14, .16, 'iron', .02) for q in (-7.0, -5.8)]; w.box(2.0, .24, 1.7, 1.6, .5, -6.4, 'hull2', .05); [krug(w, 1.0 + .6 * (i % 3), .62, -6.8 + .8 * (i // 3), .8, ('clay', 'red')[i % 2], 0, 16) for i in range(6)]; [w.box(.3, .3, .16, 1.6 + a, .24, -6.4 + q, 'iron', .04) for a in (-.7, .7) for q in (-.6, .6)]; return w


def windorgel():
    """Windorgel: fuenfzehn Tonpfeifen auf einem Huegel. Wenn der Sturm kommt, hoert man sie bis in die Arena. Drei sind zerbrochen, eine liegt noch da, wo sie fiel."""
    from ando import bogen, put
    from oovo import haut as stoff
    from mathutils import noise
    w = ort(277); R = w.r; tisch(w, 277, 15, 16); rau = lambda a, i: 1 + .05 * noise.noise(V((math.cos(a) * 1.8, math.sin(a) * 1.8, i * .4)))
    put(w, w.lathe([(12.6, -3.2), (12.0, -.4), (10.6, .4), (10.4, 1.0), (8.6, 1.1), (8.3, 1.9), (6.6, 2.0), (6.3, 2.7), (0, 2.9)], 'stone', 96, mod=rau, mats=('lehm3', 'lehm3', 'stone', 'lehm3', 'stone', 'lehm3', 'stone', 'lehm3')), (-1.6, 0, 0))
    def pfeife(x, y, z, h, r, m, bruch=0, turn=None):
        o = turn or Matrix(); T0 = Matrix.Translation((x, y, z)) @ o; prof = [(r * 1.25, 0), (r * 1.3, .3), (r * 1.02, .5), (r, h * .5), (r * .97, h - .5)] + ([(r * 1.0, h - .3), (r * 1.22, h - .1), (r * 1.22, h + .1), (r * .84, h + .1), (r * .8, h - 1.4)] if not bruch else [(r * .98, h), (r * .8, h - .1), (r * .8, h - 1.2)])
        put(w, w.lathe(prof, m, 34, mod=lambda a, i: 1 + .012 * math.sin(a * 2 + x)), (x, y, z), o); [put(w, w.lathe([(r * 1.0, -.1), (r * 1.09, -.07), (r * 1.09, .07), (r * 1.0, .1)], 'kupfer', 30), T0 @ V((0, q * h, 0)), o) for q in ((.3, .62) if not bruch else (.5,))]
        w.m.append(w.m[-1] @ T0); w.box(.3, .46, r * 1.25, r * .92, 1.5, 0, 'dark', .02); w.box(.34, .16, r * 1.5, r * .98, 1.84, 0, 'lehm3', .03, rz=-.4)
        if bruch: [w.box(r * .3, R.uniform(.2, .9), r * .34, math.cos(a) * r * .9, h, math.sin(a) * r * .9, m, .03, ry=-a) for a in (k / 9 * 2 * PI for k in range(9)) if R.random() < .7]
        w.m.pop()
    for i in range(15):
        t = i / 14; a = -1.95 + 3.9 * t; h = 5.0 + 9.0 * math.sin(PI * t) ** 1.3; k = i in (3, 10); pfeife(-1.6 - math.cos(a) * 3.4 + .6, 2.6, math.sin(a) * 7.0, h * (.45 if k else 1), .52 + .3 * math.sin(PI * t), ('clay', 'lehm2', 'plaster', 'clay', 'lehm')[i % 5], k)
    w.tube([V((-1.6 - math.cos(a) * 3.4 + 1.7, 3.0, math.sin(a) * 7.2)) for a in (-1.9 + 3.8 * i / 24 for i in range(25))], .34, 'kupfer', 12)
    pfeife(7.2, .7, 5.0, 8.4, .66, 'plaster', 1, Euler((1.35, .5, .12), 'YXZ').to_matrix().to_4x4()); [w.box(R.uniform(.3, .9), .14, R.uniform(.3, .8), 7 + R.uniform(-2.4, 2.4), .45, 9 + R.uniform(-3, 3), 'plaster', .04, R.uniform(-.5, .5), R.uniform(0, 3), R.uniform(-.5, .5)) for _ in range(12)]
    # Windfang aus Tuch, speist den Balg
    c = V((-9.6, 8.6, 0)); f = lambda u, v: V((c.x - 2.2 + 6.4 * u, c.y - 4.6 * u ** 1.4 + math.sin(v * 2 * PI) * (3.6 * (1 - u) ** 1.2 + .7) + .12 * noise.noise(V((u * 5, v * 6, 2))), math.cos(v * 2 * PI) * (4.2 * (1 - u) ** 1.2 + .7))); stoff(w, f, 24, 40, 'cloth', .07); w.tube([f(0, k / 40) for k in range(41)], .14, 'bohle', 7); [w.tube([(f(0, v).x, -2.6, f(0, v).z * 1.15), f(0, v)], .15, 'bohle', 8) for v in (.02, .48, .25)]; w.tube(bogen(f(1, 0), (-4.4, 3.4, 0), (-4.0, 2.6, 0), (-3.0, 3.0, 0), 10), .6, 'cloth2', 12)
    # Huette des Stimmers, Leiter, Wimpel
    w.at(5.4, .5, -6.4, 0, .3, 0); dome(w, 2.4, 2.6, 1.6, 0, 'plaster', False, 40); w.slab([(.75 * math.cos(a), 1.1 * math.sin(a)) for a in (k / 22 * 2 * PI for k in range(22))], .3, 'bohle', .04, Matrix.Translation((2.3, .6, 0)) @ Euler((0, PI / 2, 0)).to_matrix().to_4x4()); w.pop(); [krug(w, 7.8 + .3 * i, .45, -3.6 + i * .8, .8 + .2 * (i % 2)) for i in range(3)]
    for q in (-.3, .3): w.beam((4.6, .6, 1.6 + q), (.2, 9.0, 1.4 + q), .1, .12, 'bohle', .02)
    [w.beam((4.6 - 4.4 * t, .6 + 8.4 * t, 1.3 - .2 * t), (4.6 - 4.4 * t, .6 + 8.4 * t, 1.9 - .2 * t), .07, .07, 'bohle', .01) for t in (i / 14 for i in range(1, 14))]
    for z0, z1 in ((-7.4, 0), (0, 7.4)): a, b = V((-3.4, 10 if z0 else 16.4, z0)), V((-3.4, 10 if z1 else 16.4, z1)); w.rope(a, b, .8, .04, 'cloth2', 12); [w.slab([(-.3, 0), (.3, 0), (0, -.9)], .04, ('cloth', 'cloth2', 'teal')[k % 3], 0, Matrix.Translation(a.lerp(b, k / 9) - V((0, 3.2 * (k / 9) * (1 - k / 9) + .1, 0))) @ Euler((0, PI / 2 + R.uniform(-.5, .5), 0)).to_matrix().to_4x4()) for k in range(1, 9)]
    return w


def sturmbunker():
    """Sturmbunker: hier wartet die Sturmwache des Passes, bis der Himmel wieder klar ist. Die Glocke steht draussen, das Seil fuehrt hinein. Auf der Windseite liegt der Sand schon bis zum Dach."""
    from ando import bogen, put
    from oovo import hin
    from mathutils import noise
    w = ort(281); R = w.r; tisch(w, 281, 15, 17); put(w, w.lathe([(9.0, -3.6), (8.8, .2), (8.4, 1.4), (7.4, 2.9), (5.8, 4.2), (3.8, 5.1), (2.0, 5.5), (0, 5.6)], 'lehm', 96, mod=lambda a, i: 1 + .02 * noise.noise(V((math.cos(a) * 3, math.sin(a) * 3, i))) + .012 * math.sin(a * 24), mats=('lehm2', 'lehm', 'lehm', 'lehm3', 'lehm', 'lehm3', 'lehm')), (-2.0, 0, 0))
    for k in range(10):
        a = k / 10 * 2 * PI + .31; w.loft([[(-2 + math.cos(a) * d - math.sin(a) * s, y, math.sin(a) * d + math.cos(a) * s) for d, y, s in ((d0 + 1.5, -3, .75), (d0 + .9, yy * .55, .6), (d0 - .1, yy, .5), (d0 - .1, yy, -.5), (d0 + .9, yy * .55, -.6), (d0 + 1.5, -3, -.75))] for d0, yy in ((8.4, 1.6),)] * 1 + [[(-2 + math.cos(a) * d - math.sin(a) * s, y, math.sin(a) * d + math.cos(a) * s) for d, y, s in ((8.2, -3, .7), (7.8, 1.9, .55), (6.6, 3.5, .45), (6.6, 3.5, -.45), (7.8, 1.9, -.55), (8.2, -3, -.7))]], 'lehm2', 0, .1)
    # Eingang: Rampe, Wangen, schwere Tuer
    for q in (-1, 1): w.loft([[(x, y, q * z) for y, z in ((-3, 1.7), (h, 1.7), (h, 2.7), (-3, 2.9))] for x, h in ((4.0, 3.9), (6.4, 3.5), (8.6, 2.3), (10.6, .8))], 'lehm3', 0, .1)
    w.box(3.4, .7, 5.6, 5.4, 4.0, 0, 'lehm2', .14, rz=-.1); w.slab([(-1.6, -.4), (1.6, -.4), (1.6, 2.2), (1.0, 3.2), (-1.0, 3.2), (-1.6, 2.2)], .4, 'iron', .08, Matrix.Translation((6.0, .2, 0)) @ Euler((0, PI / 2, 0)).to_matrix().to_4x4()); [w.box(.18, .2, 2.9, 6.28, y, 0, 'rust', .03) for y in (.5, 1.5, 2.5)]; put(w, w.lathe([(.5, -.07), (.62, 0), (.5, .07), (.42, 0), (.5, -.07)], 'brass', 26), (6.5, 1.6, 0), hin((1, 0, 0))); [w.beam((6.45, 1.6 - .5 * math.cos(a), -.5 * math.sin(a)), (6.45, 1.6 + .5 * math.cos(a), .5 * math.sin(a)), .08, .08, 'brass', .01) for a in (0, 1.05, 2.1)]; w.box(.3, .3, .7, 6.5, 3.55, 0, 'warm', .05)
    for a, y in ((-.95, 3.2), (.95, 3.2), (-1.5, 3.1), (1.5, 3.1)): p = V((-2 + math.cos(a) * 7.2, y, math.sin(a) * 7.2)); put(w, w.lathe([(.4, -.3), (.62, -.2), (.62, .1), (.44, .2), (.4, -.02)], 'iron', 20), p, hin((math.cos(a), .4, math.sin(a)))); put(w, w.lathe([(0, .02), (.42, 0)], 'warm' if a > 0 else 'dark', 16), p, hin((math.cos(a), .4, math.sin(a))))
    # Sehrohr, Windmesser, Masten mit Sturmzeichen
    w.tube([(-2, 5, 0), (-2, 10.4, 0), (-1.6, 10.9, 0), (-1.0, 10.9, 0)], .24, 'iron', 12); w.box(.5, .7, .7, -.9, 10.9, 0, 'hull2', .08); w.box(.08, .4, .44, -.62, 10.9, 0, 'cool', .02); [w.tube([(-2, 10.2, 0), (-2 + math.cos(a) * .9, 10.3, math.sin(a) * .9)], .05, 'steel', 5) for a in (2.2, 4.3)]
    w.tube([(-4.4, 4.4, -3.4), (-4.4, 14.6, -3.4)], .15, 'iron', 9); [w.rope((-4.4, 13.8, -3.4), (-4.4 + math.cos(a) * 6.4, 1.2, -3.4 + math.sin(a) * 6.4), .15, .035, 'iron', 6) for a in (.3, 2.4, 4.5)]
    for k, (y, m) in enumerate(((13.2, 'cloth'), (11.4, 'cloth2'), (9.6, 'cloth'))): put(w, w.lathe([(0, .75), (.62, 0), (0, -.75)], m, 18), (-4.4, y, -2.7)); w.beam((-4.4, y, -3.4), (-4.4, y, -2.6), .05, .05, 'iron', 0)
    put(w, w.lathe([(0, .5), (.28, .4), (.34, 0), (.2, -.2), (0, -.2)], 'alarm', 14), (-4.4, 14.9, -3.4))
    # Glocke im Bock
    for q in (-1, 1): w.beam((6.0, -2, 9.4 + q * 2.4), (6.6, 6.4, 9.4 + q * 1.5), .42, .42, 'bohle', .05); w.beam((8.4, -2, 9.4 + q * 2.2), (6.9, 6.2, 9.4 + q * 1.5), .3, .3, 'bohle', .04)
    w.beam((6.7, 6.5, 7.2), (6.7, 6.5, 11.6), .46, .5, 'bohle', .06); put(w, w.lathe([(1.35, -2.5), (1.5, -2.5), (1.42, -2.1), (1.1, -1.3), (.92, -.5), (.8, -.1), (.4, .14), (0, .2)], 'brass', 48), (6.7, 5.8, 9.4)); [put(w, w.lathe([(1.12, -.06), (1.2, 0), (1.12, .06)], 'brass', 44), (6.7, y, 9.4)) for y in (4.5, 4.2)]; w.tube([(6.7, 5.4, 9.4), (6.75, 3.0, 9.5)], .08, 'iron', 6); put(w, w.lathe([(0, .3), (.3, 0), (0, -.3)], 'iron', 14), (6.75, 2.9, 9.5)); w.rope((6.75, 2.8, 9.5), (6.4, 3.6, 2.4), .5, .05, 'cloth2', 12)
    # Sandsaecke, Kanister, Leine zur Bahn
    for l in range(3):
        for i in range(9 - l): a = -.62 - .17 * i - .08 * l; put(w, w.lathe([(0, -.34), (.3, -.3), (.42, 0), (.3, .3), (0, .34)], 'cloth2', 12), (-2 + math.cos(a) * 12.2, .2 + l * .5, math.sin(a) * 12.2), Matrix.Rotation(-a, 4, 'Y') @ Euler((PI / 2, 0, 0)).to_matrix().to_4x4() @ Matrix.Diagonal((1, 1.5, .72, 1)))
    for x, z, m in ((8.6, 4.4, 'teal'), (9.3, 5.0, 'ochre'), (8.4, 5.5, 'rust')): w.box(.8, 1.2, .5, x, .5, z, m, .08, ry=.3); w.box(.3, .16, .1, x, 1.2, z, 'iron', .02)
    for i in range(5): x = 9 + i * .2; z = -9.4 + i * 1.4; w.tube([(x, -1.5, z), (x, 2.6, z)], .06, 'iron', 6); w.slab([(0, 0), (.9, -.12), (.9, -.5), (0, -.6)], .04, 'cloth', 0, Matrix.Translation((x, 2.5, z)) @ Euler((0, .4, 0)).to_matrix().to_4x4())
    duene(w, -9.4, 2, 7.6, 11, 4.6, 7); duene(w, -4.6, -9.6, 8.6, 5.4, 3.0, 13); duene(w, 4, 13, 6.6, 3.8, 1.1, 17); return w


def walzenrad(w, x, y, z, r, b, m='rust', n=22):
    """Walzenrad fuer losen Sand: geschlossene Trommel mit schraegen Stollen, Radkappe mit Schrauben. Achse x."""
    from ando import put
    from oovo import hin
    put(w, w.lathe([(0, -b * .4), (r * .3, -b * .44), (r * .36, -b * .3), (r * .7, -b * .26), (r * .8, -b * .5), (r * .93, -b * .52), (r * .95, -b * .4), (r * .95, b * .4), (r * .93, b * .52), (r * .8, b * .5), (r * .7, b * .26), (r * .36, b * .3), (r * .3, b * .44), (0, b * .4)], 'iron', 56, mats=('ochre', 'iron', 'hull2', 'iron', m, 'iron', 'dark', 'iron', m, 'iron', 'hull2', 'iron', 'ochre')), (x, y, z), hin((1, 0, 0)))
    for k in range(n): a = k / n * 2 * PI; [w.box(b * .5, r * .09, r * .11, x + q * b * .24, y + math.sin(a + q * .1) * r * .97, z + math.cos(a + q * .1) * r * .97, 'iron', .02, rx=-a, ry=0) for q in (-1, 1)]
    for k in range(8): a = k / 8 * 2 * PI; [w.box(b * .06, r * .07, r * .07, x + q * b * .3, y + math.sin(a) * r * .52, z + math.cos(a) * r * .52, 'brass', .01) for q in (-1, 1)]


def sandzug():
    """Sandzug: eine Zugmaschine mit zwei Anhaengern, im Sturm vom Pass abgekommen. Der letzte Wagen kippte und verlor seine Ladung. An der Stange weht noch das Zeichen fuer Hilfe."""
    from ando import bogen, put, quer
    from oovo import haut as stoff, hin
    from mathutils import noise
    w = ort(283); R = w.r
    def wagen(z, dx, ry, rz, y, kopf=False):
        w.at(dx, y, z, 0, ry, rz)
        for q in (-1, 1): [walzenrad(w, q * 2.9, 1.9, a, 1.9, 1.15) for a in ((-2.7, 2.7) if not kopf else (-2.9, 2.5))]; w.beam((q * 1.7, 2.5, -4.6), (q * 1.7, 2.5, 4.6), .34, .5, 'iron', .05)
        [w.beam((-2.9, 1.95, a), (2.9, 1.95, a), .3, .3, 'iron', .04) for a in (-2.7, 2.7)]; [w.beam((-1.7, 2.5, a), (1.7, 2.5, a), .26, .4, 'iron', .04) for a in (-4.4, -1.5, 1.5, 4.4)]
        if kopf:
            sek = lambda a, b, u, o: [(x * b, u + (o - u) * t, a) for x, t in ((-1, .12), (-1, .7), (-.8, 1), (.8, 1), (1, .7), (1, .12), (.86, 0), (-.86, 0))]; w.loft([sek(a, b, u, o) for a, b, u, o in ((-4.8, 1.9, 2.6, 4.2), (-4.4, 2.2, 2.5, 4.8), (-.6, 2.3, 2.5, 5.0), (-.4, 2.3, 2.5, 6.4), (2.6, 2.2, 2.5, 6.5), (3.6, 2.1, 2.5, 5.0), (5.0, 1.7, 2.6, 4.2))], 'ochre', 1, .07, tints=('ochre', 'rust', 'hull2'), gap=.09, deep=.06, skip=.03)
            w.box(3.3, .9, .1, 0, 5.5, 3.32, 'dark', .03, rx=.6); [w.box(.1, .9, 1.7, q * 2.26, 5.6, 1.2, 'dark', .03) for q in (-1, 1)]; w.at(2.3, 4.2, 2.6, 0, -1.1, 0); w.box(.14, 2.6, 1.6, 0, 0, -.8, 'ochre', .05); w.pop(); w.box(.1, 2.5, 1.5, 2.2, 4.1, 1.8, 'dark', .02); [w.tube([(q * 1.2, 4.8, -2.4), (q * 1.2, 7.4, -2.5), (q * 1.3, 7.9, -2.9)], .2, 'iron', 10) for q in (-1, 1)]; [w.box(.5, .46, .2, q * 1.2, 3.6, 5.0, 'warm' if q > 0 else 'dark', .05) for q in (-1, 1)]; w.junk(-1.6, 1.6, -4.2, -1.0, 4.9, 9, big=.9); [w.box(3.6, .12, .22, 0, 3.0 + i * .34, 5.0 - .1 * i, 'iron', .02) for i in range(4)]
        else: w.box(4.6, .24, 9.4, 0, 2.85, 0, 'bohle', .05); [w.beam((q * 2.2, 2.9, a), (q * 2.2, 4.6, a), .16, .2, 'rust', .03) for q in (-1, 1) for a in (-4.4, -1.5, 1.5, 4.4)]; [w.box(.12, .5, 9.2, q * 2.24, y0, 0, ('hull2', 'ochre')[i], .03) for q in (-1, 1) for i, y0 in enumerate((3.3, 4.0))]
        return w
    wagen(9.8, .4, .16, -.05, -.4, True); [w.pop()]
    wagen(-1.2, 0, -.05, .03, -.5); w.loft([[(math.cos(a) * 2.05 * k, 4.95 + math.sin(a) * 2.05 * k, z) for a in (q / 34 * 2 * PI for q in range(34))] for z, k in ((-4.7, .3), (-4.55, .62), (-4.1, .88), (-3.4, 1), (-1.7, 1), (0, 1), (1.7, 1), (3.4, 1), (4.1, .88), (4.55, .62), (4.7, .3))], 'hull', 1, .05, tints=('hull', 'hull2', 'rust'), gap=.08, deep=.05, skip=.03)
    for z in (-3.3, -1.1, 1.1, 3.3): w.tube([(math.cos(a) * 2.12, 4.95 + math.sin(a) * 2.12, z) for a in (q / 40 * 2 * PI for q in range(41))], .11, 'iron', 7); [w.beam((q * 1.7, 2.9, z), (q * 1.5, 3.9, z), .34, .4, 'rust', .04) for q in (-1, 1)]
    w.box(.1, 1.0, 5.6, 2.08, 5.0, 0, 'red', .02); [w.box(.12, .5, .5, 2.11, 5.0, z, 'cloth2', .02, rx=PI / 4) for z in (-1.9, 0, 1.9)]; put(w, w.lathe([(0, .5), (.55, .5), (.7, .36), (.7, 0), (.9, -.1), (.9, -.3)], 'brass', 26), (0, 7.1, -.2)); [w.tube([(q * .5, 7.05, 1.4), (q * .5, 7.7, 1.4), (q * .5, 7.7, 2.6), (q * 1.9, 5.6, 3.9), (q * 2.1, 3.4, 4.3)], .13, 'steel', 8) for q in (-1, 1)]; [w.beam((-2.0 + .3 * i, 7.0 - .1 * abs(i - 2), 3.0), (-2.0 + .3 * i, 7.0, -3.0), .05, .05, 'iron', 0) for i in (5, 8)]; w.box(.8, 1.1, .5, 2.2, 3.5, -3.8, 'iron', .06); [w.box(.06, .12, .12, 2.62, 3.8 - .24 * i, -3.8 + .12, m, .01) for i, m in enumerate(('alarm', 'dark', 'cool'))]; [w.beam((2.35, 3.0 + .34 * i, 2.6), (2.35, 3.0 + .34 * i, 3.2), .06, .06, 'steel', .01) for i in range(11)]
    stoff(w, lambda u, v: (math.cos(.3 + 2.2 * u) * (2.3 + .1 * noise.noise(V((u * 6, v * 6, 1)))), 4.95 + math.sin(.3 + 2.2 * u) * 2.35 - (.9 * (u - .5) ** 2), -4.8 + (2.4 + .7 * noise.noise(V((u * 5, 3, 1)))) * v), 26, 20, 'cloth', .06); w.pop()
    wagen(-13.0, -.4, .3, .62, -.6); [w.box(1.3, 1.1, 1.2, -1.2, 3.5 + .3 * i, -3 + i * 1.8, ('bohle', 'teal', 'hull2')[i % 3], .06, R.uniform(-.2, .2), R.uniform(-.3, .3)) for i in range(4)]; w.pop()
    for a, b in (((.3, 2.0, 4.6), (.1, 2.0, 3.4)), ((-.1, 2.0, -6.0), (-.6, 2.6, -8.2))): w.beam(a, b, .3, .3, 'iron', .05)
    # verlorene Ladung, Huelle der Plane, Notzeichen
    for i in range(15):
        x, z = 4.6 + R.uniform(0, 5.6), -13 + R.uniform(-4, 6.4); m = ('bohle', 'teal', 'red', 'hull2')[i % 4]
        if i % 3: w.box(R.uniform(.8, 1.5), R.uniform(.7, 1.1), R.uniform(.8, 1.4), x, .3, z, m, .07, R.uniform(-.5, .5), R.uniform(0, 3), R.uniform(-.5, .5))
        else: put(w, w.lathe([(0, -.9), (.5, -.9), (.56, -.8), (.52, 0), (.56, .8), (.5, .9), (0, .9)], ('ochre', 'rust', 'patina')[(i // 3) % 3], 22), (x, .4, z), Euler((1.5, R.uniform(0, 3), .1)).to_matrix().to_4x4())
    stoff(w, lambda u, v: (5.4 + 4.6 * u, .5 + .5 * abs(noise.noise(V((u * 4, v * 4, 9)))) + .3 * math.sin(PI * u), -4.4 + 5 * v + .6 * noise.noise(V((u * 2, v * 3, 5)))), 24, 24, 'cloth', .06); w.tube([(3.6, -1.6, 5.4), (3.8, 10.6, 5.2)], .12, 'steel', 8); f = lambda u, v: (3.8 + .5 * math.sin(u * 5) * u, 10.4 - 2.2 * v - .7 * u * u, 5.3 + 3.4 * u + .1 * math.sin(v * 5)); stoff(w, f, 20, 12, 'red', .05); [w.rope((3.8, 9.6, 5.2), (3.7 + math.cos(a) * 3.4, .1, 5.3 + math.sin(a) * 3.4), .1, .03, 'cloth2', 5) for a in (0, 2.1, 4.2)]
    duene(w, -5.0, -13, 7.6, 8.6, 3.4, 19); duene(w, -5.4, 0, 6.0, 8, 2.0, 23); duene(w, -4.2, 11, 5.6, 6.4, 1.5, 27); duene(w, 3.4, -8, 4, 4.4, .8, 31); return w


KIT = {'weiser_boonta': weiser_boonta, 'weiser_mosespa': weiser_mosespa, 'weiser_dunepass': weiser_dunepass, 'block_a': lambda: hof(90), 'block_b': lambda: hof(97), 'zeile_a': zeile_a, 'zeile_b': zeile_b, 'zeile_c': zeile_c, 'kopf': kopf, 'tor_boonta': tor_boonta, 'tor_mosespa': tor_mosespa, 'tor_dunepass': tor_dunepass, 'rippe': rippe, 'rippe2': lambda: rippe(True, 5), 'bug': bug, 'heck': heck, 'glocke': glocke, 'schrott': schrott, 'kuppel_a': kuppel_a, 'kuppel_b': kuppel_b, 'turm': turm, 'tribuene': tribuene, 'klipper': klipper, 'nebelharfe': nebelharfe, 'segel_a': lambda: segel(31, ('cloth2', 'cloth', 'cloth2', 'ochre')), 'segel_b': lambda: segel(38, ('teal', 'cloth2', 'cloth', 'cloth2')), 'klammrad': klammrad, 'relief_sturm': relief_sturm, 'klammarm': klammarm, 'pylon': pylon, 'pflug': pflug, 'poller': poller, 'relief_rumpf': relief_rumpf, 'relief_stadt': relief_stadt,
       'zerlegeplatz': zerlegeplatz, 'tiefbrunnen': tiefbrunnen, 'tonwerk': tonwerk, 'windorgel': windorgel, 'sturmbunker': sturmbunker, 'sandzug': sandzug}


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


if __name__ == '__main__':  # (2SB: eigener Rang neben der Startanlage, nur beim eigenen Lauf: andere Welten laden diese Datei mit)
    import raenge
    KIT.update({f.__name__: f for f in raenge.teile('tatooine')})

if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; out = a[0]; only = [n for n in a[a.index('--only') + 1].split(',') if n] if '--only' in a else list(KIT); pics = a[a.index('--bild') + 1] if '--bild' in a else None; store = out + '.d'; os.makedirs(store, exist_ok=True)
    for name in only:
        t = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); w = KIT[name](); bpy.context.view_layer.update(); z, nv, nt = finish(name, w); open(f'{store}/{name}.bin', 'wb').write(z); print(f'{name:12} {nv:6} Ecken {nt:6} Dreiecke {len(z) // 1024:5} kB {time.time() - t:5.1f} s', flush=True)
        if pics: os.makedirs(pics, exist_ok=True); picture(f'{pics}/{name}.jpg')
    old = json.load(open(out))['parts'] if os.path.exists(out) else {}  # was schon im Ergebnis steht, bleibt
    done = {n: base64.b64encode(open(f'{store}/{n}.bin', 'rb').read()).decode() if os.path.exists(f'{store}/{n}.bin') else old[n] for n in KIT if os.path.exists(f'{store}/{n}.bin') or n in old}
    json.dump({'mats': [[f'{c:06x}', r, k, ch] for _, c, r, k, ch in MATS], 'parts': done}, open(out, 'w'), separators=(',', ':')); print(f'{len(done)} von {len(KIT)} Stuecken, {os.path.getsize(out) // 1024} kB', flush=True)
