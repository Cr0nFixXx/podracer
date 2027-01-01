# Workbench of the Blender parts (gondel.py, triebwerk.py): solids, outlines, baking and packing. Those scripts run this file in their own
# namespace, so `Q`, the detail step, is one variable for the tools and the parts.
#
# Every part is a function that puts solids on the bench: real chamfers (bevel modifier), real bores (boolean modifier), aerofoil sections.
# It runs once per detail step (Q: 0 = „Hoch", 1 = Ultra, 2 = Extrem) and is packed for src/game/forge/cast.ts:
# corners with face-weighted normals, how sharp their edge is (wear) and how deep they sit (dirt), traced against the whole part.
import bpy, bmesh, sys, json, zlib, base64, math, time
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = ARGS[0] if ARGS else 'gondel.json'
ONLY = ARGS[ARGS.index('--only') + 1].split(',') if '--only' in ARGS else None
TAU, HALF = 2 * math.pi, math.pi / 2
sin, cos, rad = math.sin, math.cos, math.radians
Q = 1
COARSE = False   # fourth step, for a Gegner below „Ultra": like Q = 0, no chamfers, nothing smaller than a hand, round parts thinned out
ALLOY = dict(own=0, titan=1, brass=2, burnt=3, iron=4, anodised=5, polished=6, graphite=7)
SIDES = (-1, 1)


def by(a, b, c):
    """value for this detail step"""
    return (a, b, c)[Q]


# ---------------------------------------------------------------- bench
BENCH = []


def clear():
    BENCH.clear()
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for m in list(bpy.data.meshes):
        bpy.data.meshes.remove(m)


def T(x=0.0, y=0.0, z=0.0):
    return Matrix.Translation((x, y, z))


def R(axis, angle):
    return Matrix.Rotation(angle, 4, axis)


TOY = R('X', -HALF)   # a part built along z stands up along y
TOX = R('Y', HALF)    # … lies along x


def raw(verts, faces, m=None, worn=()):
    me = bpy.data.meshes.new('part')
    if m is not None:
        verts = [m @ Vector(v) for v in verts]
    me.from_pydata([tuple(v) for v in verts], [], faces)
    for i in worn:
        me.polygons[i].material_index = 1
    for n in ('flat', 'edge'):
        me.materials.append(bpy.data.materials.get(n) or bpy.data.materials.new(n))
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('part', me)
    bpy.context.scene.collection.objects.link(o)
    return o


# sheets that are bolted on and can tear off (podShell.ts): the sheet whose solids are laid down right now, and the one that is baked. None = the bare engine
INSIDE, BAKED = None, None
ALLES = False   # innenleben.py looks at the engine with its sheets on: everything is laid down, what belongs to a sheet is marked


class blech:
    """`with blech('widder_kragen1'):` what stands in here belongs to that sheet. The engine is baked without it, the sheet without the engine"""
    def __init__(self, name):
        self.name = name

    def __enter__(self):
        global INSIDE
        self.was, INSIDE = INSIDE, self.name

    def __exit__(self, *_):
        global INSIDE
        INSIDE = self.was


def allein(f, name):
    """the sheet `name` out of the engine `f`"""
    def g():
        global BAKED
        BAKED = name
        try:
            f()
        finally:
            BAKED = None
        assert BENCH, name + ': nothing on the bench'
    g.__name__, g.__doc__ = name, f.__doc__
    return g


def put(o, key, alloy='own', bev=0.0, segs=None, cut=(), limit=35):
    """key 'ghost' = only takes light away. Finishes a solid: bores first, then the chamfer runs round every edge, those of the bores included"""
    if INSIDE != BAKED and not ALLES:
        return o
    if INSIDE:
        o['blech'] = INSIDE
    if COARSE:
        bev, cut = 0, ()
        me = o.data.vertices
        P = np.array([v.co for v in me])
        if len(P) and (P.max(0) - P.min(0)).max() < 0.17 and key != 'glow':
            return o
    for c in cut:
        b = o.modifiers.new('bore', 'BOOLEAN')
        b.operation, b.solver, b.object = 'DIFFERENCE', 'EXACT', c
    if bev:
        v = o.modifiers.new('chamfer', 'BEVEL')
        v.width, v.segments, v.limit_method, v.angle_limit = bev, segs or by(1, 1, 2), 'ANGLE', rad(limit)
        v.material, v.use_clamp_overlap = 1, True
    BENCH.append((o, key, ALLOY[alloy]))
    return o


# ---------------------------------------------------------------- solids
def box(w, h, d, m=None, top=(1, 1)):
    x, y, z = w / 2, h / 2, d / 2
    a, b = top
    v = [(-x, -y, -z), (x, -y, -z), (x, -y, z), (-x, -y, z), (-x * a, y, -z * b), (x * a, y, -z * b), (x * a, y, z * b), (-x * a, y, z * b)]
    return raw(v, [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], m)


def lathe(prof, n, m=None, closed=False, worn=()):
    """turned round z. `prof` = (radius, z). Ends on the axis become poles, `closed` = a ring, `worn` = numbers of the bright strips"""
    v, f, rows = [], [], []
    for r, z in prof:
        if r < 1e-6:
            rows.append([len(v)] * n)
            v.append((0, 0, z))
        else:
            rows.append(list(range(len(v), len(v) + n)))
            v += [(cos(i / n * TAU) * r, sin(i / n * TAU) * r, z) for i in range(n)]
    pairs = list(zip(rows, rows[1:])) + ([(rows[-1], rows[0])] if closed else [])
    for a, b in pairs:
        for i in range(n):
            j = (i + 1) % n
            q = [a[i], a[j], b[j], b[i]]
            q = [x for k, x in enumerate(q) if x not in q[:k]]
            if len(q) > 2:
                f.append(q)
    if not closed:
        for e in (rows[0], rows[-1]):
            if e[0] != e[-1]:
                f.append(list(e))
    return raw(v, f, m, worn=[k * n + i for k in worn for i in range(n)])


def rod(r, l, m=None, n=None, r2=None):
    n = n or by(8, 12, 22)
    return lathe([(0, -l / 2), (r, -l / 2), (r if r2 is None else r2, l / 2), (0, l / 2)], n, m)


def hoop(r, t, m=None, n=None, k=None):
    """ring of round wire, lying across z"""
    k = k or by(5, 7, 12)
    return lathe([(r + cos(i / k * TAU) * t, sin(i / k * TAU) * t) for i in range(k)], n or by(12, 24, 40), m, True)


def prism(line, z0, z1, m=None, shrink=1.0):
    n = len(line)
    v = [(x, y, z0) for x, y in line] + [(x * shrink, y * shrink, z1) for x, y in line]
    return raw(v, [list(range(n))[::-1], list(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], m)


def frame(outer, inner, z0, z1, m=None):
    n = len(outer)
    v = [(x, y, z0) for x, y in outer] + [(x, y, z1) for x, y in outer] + [(x, y, z0) for x, y in inner] + [(x, y, z1) for x, y in inner]
    f = []
    for i in range(n):
        j = (i + 1) % n
        f += [(i, j, n + j, n + i), (2 * n + j, 2 * n + i, 3 * n + i, 3 * n + j), (j, i, 2 * n + i, 2 * n + j), (n + i, n + j, 3 * n + j, 3 * n + i)]
    return raw(v, f, m)


def tube(pts, r, m=None, n=None, bend=None):
    """round line through points, corners laid in an arc"""
    n = n or by(5, 8, 14)
    k = by(2, 4, 8)
    P = [Vector(p) for p in pts]
    path = [P[0]]
    for a, b, c in zip(P, P[1:], P[2:]):
        u, w = (a - b), (c - b)
        d = min(bend or r * 4, u.length * 0.48, w.length * 0.48)
        p, q = b + u.normalized() * d, b + w.normalized() * d
        path += [p * (1 - t) ** 2 + b * 2 * t * (1 - t) + q * t * t for t in (i / k for i in range(k + 1))]
    path.append(P[-1])
    v, f, N = [], [], None
    for i, p in enumerate(path):
        t = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        if N is None:
            N = t.orthogonal().normalized()
        N = (N - t * N.dot(t)).normalized()
        B = t.cross(N)
        v += [p + (N * cos(j / n * TAU) + B * sin(j / n * TAU)) * r for j in range(n)]
    for i in range(len(path) - 1):
        for j in range(n):
            a, b = i * n + j, i * n + (j + 1) % n
            f.append((a, b, b + n, a + n))
    f += [list(range(n))[::-1], list(range(len(v) - n, len(v)))]
    return raw(v, f, m)


def foil(chord, thick, camber, n):
    """aerofoil section as (along the chord 0 … chord, height), once round, from the trailing edge"""
    half = [(1 - cos(math.pi * i / n)) / 2 for i in range(n + 1)]
    t = lambda x: 5 * thick * (0.2969 * math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1015 * x ** 4)
    c = lambda x: 4 * camber * x * (1 - x)
    up = [(x * chord, (c(x) + t(x) + 0.004) * chord) for x in reversed(half)]
    low = [(x * chord, (c(x) - t(x) - 0.004) * chord) for x in half[1:]]
    return up + low


def slat(x0, x1, chord, m, thick=0.14, camber=0.05):
    """guide vane across the opening, nose at +z; its two edges are worn bright"""
    n = by(3, 5, 12)
    s = foil(chord, thick, camber, n)
    c = len(s)
    v = [(x0, y, chord / 2 - z) for z, y in s] + [(x1, y, chord / 2 - z) for z, y in s]
    f = [list(range(c)), list(range(c, 2 * c))[::-1]] + [(i, (i + 1) % c, c + (i + 1) % c, c + i) for i in range(c)]
    return raw(v, f, m, worn=[2, c + 1, n + 1, n + 2] if Q else [])


def blade(r0, r1, chord, tw, thick, m, lean=0.0):
    """twisted vane from the hub to the wall, standing along x"""
    ns, nc = by(2, 4, 7), by(2, 4, 6)
    v, f = [], []
    for j in range(ns + 1):
        s = j / ns
        r, a, c = r0 + (r1 - r0) * s, tw[0] + (tw[1] - tw[0]) * s, chord[0] + (chord[1] - chord[0]) * s
        S = foil(c, thick, 0.06, nc)
        for x, y in S:
            x -= c * 0.45
            t, z = x * sin(a) + y * cos(a), x * cos(a) - y * sin(a)
            p = t / r + lean * s * s
            v.append((cos(p) * r, sin(p) * r, z))
    c = len(S)
    for j in range(ns):
        for i in range(c):
            a, b = j * c + i, j * c + (i + 1) % c
            f.append((a, b, b + c, a + c))
    f += [list(range(c))[::-1], list(range(ns * c, ns * c + c))]
    return raw(v, f, m)


def bolt(m, r, h=None, key='steel', alloy='own'):
    """hexagon head on a washer, looking along +z of `m`"""
    h = h or r * 0.75
    if Q == 2:
        put(lathe([(0, 0), (r * 1.45, 0), (r * 1.45, h * 0.22), (0, h * 0.22)], 14, m), key, alloy)
    put(lathe([(0, 0), (r, 0), (r, h * 0.8), (r * 0.82, h), (0, h)], 6, m), key, alloy)


# ---------------------------------------------------------------- outlines
class Opening:
    """superellipse of a stern: half width, height above and below the middle, exponent"""

    def __init__(self, w, top, low, n):
        self.w, self.t, self.b, self.n = w, top, low, n

    def line(self, inset, c):
        out = []
        for i in range(c):
            a = i / c * TAU + 1e-4
            x = self.w * math.copysign(abs(cos(a)) ** (2 / self.n), cos(a))
            h = self.t if sin(a) > 0 else self.b
            y = h * math.copysign(abs(sin(a)) ** (2 / self.n), sin(a))
            g = Vector((math.copysign(abs(x / self.w) ** (self.n - 1) / self.w, x), math.copysign(abs(y / h) ** (self.n - 1) / h, y))).normalized()
            out.append((x - g.x * inset, y - g.y * inset))
        return out

    def half(self, y, inset=0.0):
        """half width at a height"""
        h = (self.t if y > 0 else self.b) - inset
        return max(0.0, (self.w - inset) * (1 - min(1.0, abs(y) / h) ** self.n) ** (1 / self.n))

    def height(self, x, up, inset=0.0):
        h = (self.t if up else self.b) - inset
        return max(0.0, h * (1 - min(1.0, abs(x) / (self.w - inset)) ** self.n) ** (1 / self.n))

    def along(self, inset, c, start=0.0):
        """`c` places at equal distances round the line"""
        L = self.line(inset, 720)
        d = [0.0]
        for a, b in zip(L, L[1:] + L[:1]):
            d.append(d[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
        out, k = [], 0
        for i in range(c):
            s = ((i + start) / c % 1) * d[-1]
            k = next(j for j in range(720) if d[j + 1] >= s)
            out.append(L[k])
        return out


def round_rect(w, d, r, k):
    out = []
    for i, (sx, sz) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        out += [(sx * (w - r) + cos((i + j / k) * HALF) * r, sz * (d - r) + sin((i + j / k) * HALF) * r) for j in range(k + 1)]
    return out


def plate(line, t, x, m=None):
    """upright plate: outline in (z, y), thickness `t` across, middle at `x`"""
    return prism([(-z, y) for z, y in line], -t / 2, t / 2, (m or Matrix()) @ T(x, 0, 0) @ TOX)

# ---------------------------------------------------------------- packing
def harvest(o):
    """corners of a finished solid: place, face-weighted normal, on a chamfer or not; triangles"""
    me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    nv, np_, nl = len(me.vertices), len(me.polygons), len(me.loops)
    co, pn, pc = np.empty(nv * 3), np.empty(np_ * 3), np.empty(np_ * 3)
    pa, mi, ls, lt, lv = np.empty(np_), np.empty(np_, int), np.empty(np_, int), np.empty(np_, int), np.empty(nl, int)
    me.vertices.foreach_get('co', co)
    me.polygons.foreach_get('normal', pn), me.polygons.foreach_get('center', pc), me.polygons.foreach_get('area', pa)
    me.polygons.foreach_get('material_index', mi), me.polygons.foreach_get('loop_start', ls), me.polygons.foreach_get('loop_total', lt)
    me.loops.foreach_get('vertex_index', lv)
    me.calc_loop_triangles()
    n3 = len(me.loop_triangles)
    tv, tp = np.empty(n3 * 3, int), np.empty(n3, int)
    me.loop_triangles.foreach_get('vertices', tv), me.loop_triangles.foreach_get('polygon_index', tp)
    co, pn, pc = co.reshape(-1, 3), pn.reshape(-1, 3), pc.reshape(-1, 3)
    faces_at = [[] for _ in range(nv)]
    for p in range(np_):
        for v in lv[ls[p]:ls[p] + lt[p]]:
            faces_at[v].append(p)
    LIM, seen, P, N, E, where = math.cos(rad(50)), {}, [], [], [], {}
    for p in range(np_):
        a = pn[p]
        verts = lv[ls[p]:ls[p] + lt[p]]
        worn = 0
        if mi[p] == 1:   # a chamfer is worn bright, a fillet in a corner is not
            around = {q for v in verts for q in faces_at[v]}
            worn = 1 if sum(float(np.dot(pc[q] - pc[p], a)) for q in around) <= 1e-7 else 0
        for v in verts:
            s = np.zeros(3)
            for q in faces_at[v]:
                if float(np.dot(a, pn[q])) > LIM:
                    s += pn[q] * max(pa[q], 1e-10)
            l = np.linalg.norm(s)
            s = s / l if l > 0 else a
            k = (int(v), int(round(s[0] * 90)), int(round(s[1] * 90)), int(round(s[2] * 90)), worn)
            if k not in seen:
                seen[k] = len(P)
                P.append(co[v]), N.append(s), E.append(worn)
            where[(p, int(v))] = seen[k]
    I = [where[(int(tp[i // 3]), int(tv[i]))] for i in range(n3 * 3)]
    o.to_mesh_clear()
    return np.array(P), np.array(N), np.array(E, float), np.array(I, int)


def hollows(P, N, tree, rays):
    """share of the view a corner has lost to the parts around it"""
    reach, out = 0.20, np.empty(len(P))
    g = math.pi * (3 - math.sqrt(5))
    D = [(math.sqrt((i + 0.5) / rays) * cos(i * g), math.sqrt((i + 0.5) / rays) * sin(i * g), math.sqrt(1 - (i + 0.5) / rays)) for i in range(rays)]
    for i in range(len(P)):
        n = Vector(N[i])
        t = n.orthogonal().normalized()
        b, o, s = n.cross(t), Vector(P[i]) + n * 0.0016, 0.0
        for x, y, z in D:
            hit = tree.ray_cast(o, t * x + b * y + n * z, reach)
            if hit[3] is not None:
                s += (1 - hit[3] / reach) ** 0.6
        out[i] = s / rays
    return np.clip((out - 0.16) / 0.66, 0, 1)


def octa(N):
    n = N / np.abs(N).sum(1, keepdims=True)
    x, y = n[:, 0].copy(), n[:, 1].copy()
    m = n[:, 2] < 0
    x[m], y[m] = (1 - np.abs(n[m, 1])) * np.where(n[m, 0] >= 0, 1, -1), (1 - np.abs(n[m, 0])) * np.where(n[m, 1] >= 0, 1, -1)
    r = globals().get('ROUND', (1, 1, 1))[1]
    return np.clip(np.round(np.stack([x, y], 1) * 127 / r) * r, -(127 // r * r), 127 // r * r).astype(np.int8)


def planes(a, count):
    """steps from number to number, zigzag, sorted into byte planes: packs to roughly two thirds"""
    d = np.diff(a.astype(np.int64), prepend=0)
    z = np.where(d >= 0, d * 2, -d * 2 - 1).astype(np.uint32)
    return b''.join(((z >> (8 * i)) & 255).astype(np.uint8).tobytes() for i in range(count))


def thin(target):
    """collapses the round solids on the bench until the part is down to `target` triangles"""
    dg = bpy.context.evaluated_depsgraph_get()
    count = [sum(len(f.vertices) - 2 for f in o.evaluated_get(dg).data.polygons) for o, _, _ in BENCH]
    big = [i for i, c in enumerate(count) if c > 44]
    rest = sum(count) - sum(count[i] for i in big)
    if big and sum(count) > target:
        for i in big:
            BENCH[i][0].modifiers.new('thin', 'DECIMATE').ratio = max(0.16, min(1, (target - rest) / sum(count[i] for i in big)))


def bake(name):
    global Q, COARSE
    lods, lo, hi = [], np.full(3, 1e9), np.full(3, -1e9)
    for step in (0, 1, 2, 3) if name in globals().get('FAR', {}) else (0, 1, 2):
        if step == 2 and name in globals().get('SHARED', ()):   # „Extrem" takes the body of „Ultra"
            lods.append(None)
            continue
        Q, COARSE = step % 3, step == 3
        clear()
        PARTS[name]()
        bpy.context.view_layer.update()
        if COARSE:
            thin(FAR[name])
            bpy.context.view_layer.update()
        solids = [(harvest(o), k, a) for o, k, a in BENCH]
        verts, tris, at = [], [], 0
        for (P, N, E, I), k, a in solids:
            if k != 'glow':
                verts += [Vector(p) for p in P]
                tris += [tuple(int(v) + at for v in t) for t in I.reshape(-1, 3)]
                at += len(P)
            if k != 'ghost':
                lo, hi = np.minimum(lo, P.min(0)), np.maximum(hi, P.max(0))
        tree = BVHTree.FromPolygons(verts, tris)
        groups = {}
        for (P, N, E, I), k, a in solids:
            if k == 'ghost':
                continue
            g = groups.setdefault((k, a), [[], [], [], [], [], 0])
            H = np.zeros(len(P)) if k == 'glow' else hollows(P, N, tree, by(24, 32, 40))
            soil = globals().get('SOIL', {}).get(k, 0)   # grime a part of this script has everywhere, in patches
            if soil:
                patch = 0.5 + 0.30 * np.sin(P[:, 0] * 3.1 + 1.7 * np.sin(P[:, 2] * 2.3)) * np.sin(P[:, 1] * 2.7 + P[:, 2] * 1.9) + 0.20 * np.sin(P[:, 2] * 7.3 + P[:, 0] * 5.1)
                E, H = E * (1 - 0.5 * soil), np.clip(H * 1.15 + soil * 2 * patch, 0, 1)
            g[0].append(P), g[1].append(N), g[2].append(E * (1 - H)), g[3].append(H), g[4].append(I + g[5])
            g[5] += len(P)
        lods.append({k: [np.concatenate(x) for x in g[:5]] for k, g in groups.items()})
    size = np.maximum(hi - lo, 1e-6)
    out, total = [], []
    rp, _, ra = globals().get('ROUND', (1, 1, 1))   # coarser steps pack better: place, normal, wear and dirt
    for g in lods:
        if g is None:
            out.append(None)
            total.append('wie Ultra')
            continue
        head, blob = [], b''
        for (k, a), (P, N, E, H, I) in g.items():
            # splinters at the rim of a bore turn over when places are rounded: out with those under 12 square millimetres
            step = np.round((P - lo) / size * 65535 / rp) * rp / 65535 * size
            T3 = I.reshape(-1, 3)
            face = np.cross(step[T3[:, 1]] - step[T3[:, 0]], step[T3[:, 2]] - step[T3[:, 0]])
            against = np.einsum('ij,ij->i', face, N[T3[:, 0]] + N[T3[:, 1]] + N[T3[:, 2]]) < 0
            twice = np.linalg.norm(face, axis=1)
            longest = np.maximum(np.max([np.linalg.norm(step[T3[:, i]] - step[T3[:, (i + 1) % 3]], axis=1) for i in range(3)], axis=0), 1e-9)
            # … and long ones less than half a millimetre high, as the bores leave them along a bar (31.12.2026: 21 on the longerons of the Widder)
            I = T3[~(against & ((twice < 2.4e-5) | (twice / longest < 5e-4)))].reshape(-1)
            head.append([k, a, len(P), len(I)])
            blob += b''.join(planes(c, 3) for c in np.minimum(np.round((P - lo) / size * 65535 / rp) * rp, 65535 // rp * rp).T) + octa(N).T.tobytes()
            blob += b''.join(np.minimum(np.round(c * 255 / ra) * ra, 255).astype(np.uint8).tobytes() for c in (E, H))
            blob += planes(I, 3)
        out.append([head, base64.b64encode(zlib.compress(blob, 9)).decode()])
        total.append('%d Dreiecke, %d Ecken, %d KB' % (sum(h[3] for h in head) // 3, sum(h[2] for h in head), len(out[-1][1]) // 1024))
    print('TEIL', name, '|', ' · '.join(total), '|', 'x %.3f..%.3f y %.3f..%.3f z %.3f..%.3f' % (lo[0], hi[0], lo[1], hi[1], lo[2], hi[2]))
    return dict(box=[round(float(v), 6) for v in (*lo, *size)], lod=out)


def run():
    """bakes every part of `PARTS` (or the ones after --only) into the file"""
    t0 = time.time()
    try:
        FILE = json.load(open(OUT)) if ONLY else dict(parts={})
    except FileNotFoundError:
        FILE = dict(parts={})
    for name in PARTS:
        if not ONLY or name in ONLY:
            FILE['parts'][name] = bake(name)
    json.dump(FILE, open(OUT, 'w'), separators=(',', ':'))
    print('FERTIG %.1f s' % (time.time() - t0))
