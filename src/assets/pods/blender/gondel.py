# Parts of the racers, modelled in Blender (plan step 3ZB): sterns of the gondolas, machinery under the flaps. All designs are our own.
#
#   blender -b -P src/assets/pods/blender/gondel.py -- src/assets/pods/blender/gondel.json [--only cinder_heck]
#
# Every part is a function that puts solids on the bench: real chamfers (bevel modifier), real bores (boolean modifier), aerofoil sections.
# It runs once per detail step (Q: 0 = „Hoch", 1 = Ultra, 2 = Extrem) and is packed for src/game/forge/cast.ts:
# corners with face-weighted normals, how sharp their edge is (wear) and how deep they sit (dirt), traced against the whole part.
# Space of a part: x right, y up, z forward (into the pod), metres. The rear plane of a tail is z = 0.
# Machinery: x across the bay, y = distance from the axis of the engine, z along it from the middle of the bay.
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


def put(o, key, alloy='own', bev=0.0, segs=None, cut=(), limit=35):
    """key 'ghost' = only takes light away. Finishes a solid: bores first, then the chamfer runs round every edge, those of the bores included"""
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


# ---------------------------------------------------------------- Cinder CX-32
def cinder_heck():
    """Stern: adjustable guide vanes in front of a tube-and-fin cooler, forged spine with the push rod, light bar on a splitter, diffuser below."""
    O = Opening(0.655, 0.2997, 0.4119, 3.2)
    c = by(30, 52, 100)
    put(frame(O.line(0.004, c), O.line(0.064, c), -0.010, 0.070), 'steel', 'graphite', 0.009, by(1, 2, 3))
    put(frame(O.line(0.062, c), O.line(0.071, c), -0.003, 0.052), 'chrome', 'polished', 0.0025 if Q == 2 else 0)
    put(frame(O.line(0.069, c), O.line(0.080, c), 0.045, 0.42), 'dark')
    put(prism(O.line(0.071, c), 0.40, 0.42), 'dark')
    if Q:
        for z in by((), (0.25,), (0.215, 0.30)):
            put(frame(O.line(0.078, c), O.line(0.090, c), z, z + 0.014), 'dark', bev=0.003 if Q == 2 else 0)
        for x, y in O.along(0.034, by(0, 16, 26), 0.5):
            bolt(T(x, y, -0.010) @ R('Y', math.pi), 0.0105, key='chrome', alloy='polished')

    # cooler: tubes through fins, a header tank at both ends
    lo, n = -0.10, by(11, 23, 48)
    for i in range(n):
        x = (i - (n - 1) / 2) / (n - 1) * 1.0
        hi = O.height(x, True, 0.092)
        put(box(by(0.007, 0.004, 0.0028), hi - lo, 0.055, T(x, (hi + lo) / 2, 0.33)), 'steel', 'burnt')
    for y in by((-0.02, 0.10), (-0.06, 0.0, 0.06, 0.12, 0.18), (-0.07, -0.025, 0.02, 0.065, 0.11, 0.155, 0.195)):
        w = O.half(y, 0.10)
        put(rod(0.0105, 2 * w, T(0, y, 0.302) @ TOX, by(5, 7, 14)), 'copper')
    for s in SIDES:
        put(lathe([(0, -0.115), (0.024, -0.112), (0.037, -0.095), (0.037, 0.085), (0.024, 0.102), (0, 0.105)], by(8, 14, 28), T(s * 0.522, 0.03, 0.27) @ TOY), 'steel', 'anodised', 0.003 if Q == 2 else 0)
        if Q:
            put(tube([(s * 0.522, 0.075, 0.24), (s * 0.522, 0.075, 0.185), (s * 0.47, 0.115, 0.185), (s * 0.45, 0.13, 0.39)], 0.014, bend=0.035), 'rubber')
            put(rod(0.019, 0.022, T(s * 0.522, 0.075, 0.225), by(6, 10, 20)), 'copper', 'brass', 0.002)

    # guide vanes: hinged in two side plates, moved together by the rod in the spine
    ys = (0.200, 0.110, 0.020, -0.070)
    for y in ys:
        w = O.half(y, 0.098)
        for s in SIDES:
            put(slat(s * 0.046, s * w, 0.142, T(0, y, 0.108) @ R('X', rad(15))), 'steel')
            if Q:
                put(rod(0.011, 0.034, T(s * (w + 0.008), y, 0.106) @ TOX, by(6, 8, 14)), 'chrome', 'polished')
    side = [(0.026, -0.118), (0.040, 0.232), (0.170, 0.236), (0.232, 0.120), (0.240, -0.118)]
    for s in SIDES:
        bores = [rod(r, 0.2, T(s * 0.034, y, z) @ TOX, by(8, 10, 28)) for r, y, z in ((0.026, 0.155, 0.118), (0.029, 0.065, 0.125), (0.026, -0.025, 0.128))] if Q else []
        put(plate(side, 0.013, s * 0.034), 'steel', 'iron', 0.0035, cut=bores)
        bores = [rod(r, 0.2, T(s * 0.315, y, z) @ TOX, by(8, 12, 24)) for r, y, z in ((0.022, 0.155, 0.12), (0.024, 0.065, 0.125), (0.022, -0.025, 0.125))] if Q == 2 else []
        put(plate([(0.046, -0.118), (0.052, 0.205), (0.160, 0.208), (0.205, 0.10), (0.210, -0.118)], 0.009, s * 0.315), 'steel', 'iron', 0.002, cut=bores)
    put(rod(0.0095, 0.335, T(0, 0.052, 0.050) @ TOY), 'chrome', 'polished')
    for y in ys:
        put(box(0.040, 0.030, 0.040, T(0, y, 0.054)), 'copper', 'brass', 0.004)
        if Q:
            put(rod(0.0085, 0.106, T(0, y, 0.104) @ TOX, by(6, 8, 14)), 'chrome', 'polished')
            put(box(0.014, 0.018, 0.060, T(0, y, 0.080)), 'steel', bev=0.002)

    # splitter with the light bar on its edge
    w = O.half(-0.135, 0.075)
    slots = [prism([(sx * 0.085 + cos(a) * 0.026 * (1 if abs(cos(a)) > 0 else 0) + math.copysign(0.05, cos(a)), sin(a) * 0.026) for a in (rad(i * 360 / by(1, 8, 16) + 180 / by(1, 8, 16)) for i in range(by(1, 8, 16)))], -0.1, 0.1, T(s * 0.20, -0.135, 0.165) @ R('X', HALF)) for s in SIDES for sx in SIDES] if Q else []
    put(prism([(-w + 0.012, 0.010), (w - 0.012, 0.010), (w, 0.06), (w, 0.30), (-w, 0.30), (-w, 0.06)], -0.008, 0.008, T(0, -0.135, 0) @ R('X', HALF)), 'steel', 'anodised', 0.003, cut=slots)
    put(box(0.900, 0.040, 0.034, T(0, -0.135, 0.012)), 'dark', bev=0.006, segs=by(1, 2, 3))
    c = by(1, 6, 10)
    for i in range(c):
        l = 0.84 / c
        put(box(l - (0.010 if c > 1 else 0), 0.014, 0.008, T((i - (c - 1) / 2) * l, -0.135, -0.0055)), 'glow')

    # diffuser
    for s in SIDES:
        for x in by((0.13, 0.29), (0.105, 0.210, 0.315), (0.105, 0.210, 0.315)):
            f = -O.height(x, False, 0.079)
            put(plate([(0.055, -0.145), (0.012, f + 0.055), (0.018, f), (0.34, f), (0.34, -0.145)], 0.010, s * x), 'carbon', bev=0.002 if Q else 0)
            if Q:
                a = math.atan2(0.043, -0.145 - f - 0.055)
                put(box(0.016, math.hypot(0.043, -0.145 - f - 0.055) - 0.012, 0.007, T(s * x, (-0.145 + f + 0.055) / 2, 0.031) @ R('X', a)), 'steel', 'anodised', 0.002)
        # drain pipe, burnt blue at the mouth
        n, m = by(12, 20, 40), T(s * 0.425, -0.222, 0)
        put(lathe([(0.049, -0.002), (0.052, 0.004), (0.052, 0.23), (0.040, 0.23), (0.040, 0.004), (0.043, -0.002)], n, m, True), 'steel', 'burnt')
        put(rod(0.041, 0.01, m @ T(0, 0, 0.16), n), 'dark')
        if Q:
            put(lathe([(0.052, 0.082), (0.058, 0.084), (0.058, 0.104), (0.052, 0.106)], n, m, True), 'chrome', 'polished', 0.002)
            put(box(0.018, 0.022, 0.020, m @ T(0, 0.062, 0.094)), 'chrome', 'polished', 0.003)
            for i in range(3):
                put(box(0.004, 0.072, 0.03, m @ R('Z', i * math.pi / 3) @ T(0, 0, 0.05)), 'steel', 'burnt')

    # actuator of the vanes, its two hoses, tow eye
    m = T(0, -0.190, 0.055) @ TOY
    put(lathe([(0, -0.044), (0.027, -0.044), (0.031, -0.038), (0.031, -0.020), (0.026, -0.016), (0.026, 0.012), (0.031, 0.016), (0.031, 0.032), (0.020, 0.040), (0, 0.040)], by(8, 14, 30), m), 'copper', 'brass')
    if Q:
        put(lathe([(0, 0.038), (0.021, 0.038), (0.021, 0.054), (0, 0.054)], 6, m), 'steel', bev=0.0015)
        for s in SIDES:
            put(tube([(s * 0.028, -0.206, 0.055), (s * 0.058, -0.206, 0.062), (s * 0.058, -0.196, 0.13), (s * 0.050, -0.180, 0.40)], 0.0085, bend=0.022), 'rubber')
            put(rod(0.0125, 0.018, T(s * 0.036, -0.206, 0.056) @ TOX, 6), 'copper', 'brass')
    f = -O.height(0, False, 0.080)
    put(box(0.074, 0.020, 0.060, T(0, f + 0.012, 0.045)), 'steel', 'iron', 0.004)
    put(hoop(0.027, 0.0082, T(0, f + 0.044, 0.022), by(10, 18, 34)), 'steel')


def cinder_glocke():
    """Hover bell: ribbed casting, liner, a crown of guide vanes deep inside with the glow between them. z = 0 at the lip."""
    n = by(16, 24, 56)
    ribs = []
    for i in range(by(0, 4, 5)):
        z = 0.078 + i * by(0, 0.053, 0.041)
        ribs += [(0.315, z), (0.341, z + 0.007), (0.341, z + 0.017), (0.315, z + 0.024)]
    put(lathe([(0, 0.300), (0.244, 0.300), (0.244, 0.200), (0.262, 0.100), (0.286, 0.020), (0.299, 0.002), (0.321, 0.0), (0.334, 0.012), (0.334, 0.046), (0.316, 0.062)] + ribs
              + [(0.316, 0.300), (0.317, 0.395), (0.338, 0.404), (0.338, 0.440), (0.311, 0.450), (0.300, 0.620), (0.268, 0.760), (0.200, 0.812), (0, 0.818)], n, worn=[11 + 4 * i for i in range(len(ribs) // 4)] + [12 + len(ribs)] if Q else ()), 'steel', 'graphite', 0.004 if Q == 2 else 0)
    put(hoop(0.311, 0.0125, T(0, 0, 0.004), n, by(5, 6, 12)), 'chrome', 'polished')
    put(lathe([(0.281, 0.026), (0.257, 0.102), (0.240, 0.292), (0.234, 0.292), (0.251, 0.100), (0.276, 0.024)], n, None, True), 'dark')
    put(lathe([(0.092, 0.262), (0.234, 0.262), (0.234, 0.272), (0.092, 0.272)], n, None, True), 'glow')
    put(hoop(0.272, 0.0065, T(0, 0, 0.046), n, by(4, 5, 10)), 'glow')
    c = by(7, 9, 13)
    for i in range(c):
        put(blade(0.062, 0.240, (0.085, 0.115), (rad(24), rad(52)), 0.11, R('Z', i / c * TAU) @ T(0, 0, 0.178), 0.12), 'steel', 'titan')
    put(lathe([(0, 0.050), (0.017, 0.052), (0.026, 0.074), (0.052, 0.112), (0.069, 0.160), (0.072, 0.280), (0, 0.280)], by(8, 16, 34)), 'copper', 'burnt')
    put(lathe([(0, 0.036), (0.014, 0.036), (0.017, 0.041), (0.017, 0.056), (0, 0.056)], 6), 'steel')
    if Q:
        for i in range(by(0, 8, 16)):
            a = (i + 0.5) / by(1, 8, 16) * TAU
            bolt(R('Z', a) @ T(0.3275, 0, 0.404) @ R('Y', math.pi), 0.0095)
        for i in range(by(0, 6, 12)):
            a = i / by(1, 6, 12) * TAU
            put(prism([(0, 0.445), (0.030, 0.445), (0.004, 0.600), (-0.012, 0.600)], -0.006, 0.006, R('Z', a) @ T(0.306, 0, 0) @ R('X', HALF)), 'steel', 'titan', 0.002 if Q == 2 else 0)
        for s in SIDES:
            put(tube([(s * 0.10, 0.318, 0.424), (s * 0.10, 0.338, 0.40), (s * 0.115, 0.328, 0.352), (s * 0.115, 0.319, 0.31)], 0.009, bend=0.018), 'copper')


def cinder_kuehler():
    """Cooler deck: cast frame, seven aerofoil slats on two rails, fins below, a lamp housing on each side. Middle of the old box = origin."""
    k = by(3, 5, 10)
    flat = R('X', HALF)   # outline (x, z) drawn flat, height along y
    up = lambda y: T(0, y, 0) @ flat
    outer, inner = round_rect(0.514, 0.512, 0.105, k), round_rect(0.452, 0.450, 0.075, k)
    put(frame(outer, inner, -0.180, 0.165, flat), 'dark', 'graphite', 0.010, by(1, 2, 3))
    lip = round_rect(0.520, 0.516, 0.110, k), round_rect(0.462, 0.460, 0.080, k)
    put(frame(lip[0], lip[1], -0.197, -0.177, flat), 'steel', 'graphite', 0.005, by(1, 1, 3))
    put(prism(inner, -0.136, -0.120, flat), 'dark')   # (the painted hull runs just below)
    for i in range(7):
        z = -0.366 + i * 0.122
        put(slat(-0.452, 0.452, 0.128, T(0, 0.170, z) @ R('X', rad(18)), 0.12, 0.06), 'steel')
    for s in SIDES:
        put(box(0.024, 0.034, 0.905, T(s * 0.175, 0.150, 0)), 'dark', 'iron', 0.004 if Q else 0)
        if Q:
            for i in range(7):
                put(box(0.040, 0.020, 0.052, T(s * 0.175, 0.182, -0.356 + i * 0.122) @ R('X', rad(18)), (0.8, 0.8)), 'chrome', 'polished', 0.003 if Q == 2 else 0)
    n = by(9, 20, 44)
    for i in range(n):
        put(box(by(0.008, 0.005, 0.0035), 0.020, 0.88, T((i - (n - 1) / 2) / (n - 1) * 0.86, 0.142, 0)), 'steel', 'burnt')
    if Q:
        ring = round_rect(0.491, 0.488, 0.095, 24)
        d = [0.0]
        for a, b in zip(ring, ring[1:] + ring[:1]):
            d.append(d[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
        c = by(0, 14, 24)
        for i in range(c):
            s = (i + 0.5) / c * d[-1]
            j = next(q for q in range(len(ring)) if d[q + 1] >= s)
            t = (s - d[j]) / max(1e-6, d[j + 1] - d[j])
            a, b = ring[j], ring[(j + 1) % len(ring)]
            bolt(T(a[0] + (b[0] - a[0]) * t, 0.197, a[1] + (b[1] - a[1]) * t) @ R('X', -HALF), 0.0095, key='chrome', alloy='polished')
        for s in SIDES:
            for i in range(6):
                put(box(0.016, 0.100, 0.018, T(s * 0.520, 0.100, -0.31 + i * 0.124), (0.6, 1)), 'dark', 'graphite', 0.003 if Q == 2 else 0)
    # lamp housings
    for s in SIDES:
        put(box(0.425, 0.062, 0.050, T(s * 0.287, 0.150, -0.502)), 'dark', bev=0.009, segs=by(1, 2, 3))
        c = by(1, 4, 5)
        for i in range(c):
            l = 0.385 / c
            put(box(l - (0.008 if c > 1 else 0), 0.026, 0.012, T(s * 0.287 + (i - (c - 1) / 2) * l, 0.150, -0.5275)), 'glow')


def cinder_schulter():
    """Shoulder that carries the hover bell: milled block, gills sunk into its rear slope, painted hatch on top, one line along its inner edge.
    Middle of the block across = origin, right side of the pod."""
    P, w = [(-0.193, 0.096), (-0.864, 0.550), (-1.796, 0.580), (-2.380, 0.2195), (-2.380, -0.051), (-1.696, -0.287), (-0.959, -0.430)], 0.447
    a = math.atan2(0.3605, 0.584)                      # slope of the back, falling to the rear
    slope = T(0, 0.400, -2.088) @ R('X', -a)           # y stands on it, z runs up along it
    pocket = [box(0.300, 0.110, 0.500, slope @ T(-0.030, 0, 0.010))] if Q else []
    put(plate(P, w, 0), 'dark', 'graphite', 0.016, by(1, 2, 3), cut=pocket)
    if Q:
        put(box(0.300, 0.006, 0.500, slope @ T(-0.030, -0.052, 0.010)), 'dark')
        for i in range(6):
            put(box(0.296, 0.009, 0.088, slope @ T(-0.030, -0.024, -0.188 + i * 0.079) @ R('X', rad(28))), 'steel', bev=0.0025 if Q == 2 else 0)
        for x in (-0.200, 0.140):
            for z in by((), (-0.19, 0.21), (-0.23, -0.01, 0.21)):
                bolt(slope @ T(x, 0.0005, z) @ R('X', -HALF), 0.0105, key='chrome', alloy='polished')
    top = T(0, 0.565, -1.330) @ R('X', math.atan2(0.030, 0.932))
    put(box(0.310, 0.022, 0.560, top @ T(-0.010, 0.006, 0)), 'hull2', bev=0.007, segs=by(1, 2, 3))
    if Q:
        for x in SIDES:
            for z in by((), (-0.235, 0.235), (-0.235, 0, 0.235)):
                bolt(top @ T(-0.010 + x * 0.128, 0.017, z) @ R('X', -HALF), 0.0080, key='chrome', alloy='polished')
        put(tube([(-0.010, 0.012, -0.075), (-0.010, 0.046, -0.075), (-0.010, 0.046, 0.075), (-0.010, 0.012, 0.075)], 0.0075, top, bend=0.022), 'steel')
        put(tube([(-0.236, 0.02, -2.36), (-0.236, 0.205, -2.330), (-0.236, 0.555, -1.770), (-0.236, 0.528, -0.900), (-0.236, 0.230, -0.460)], 0.0125, bend=0.09), 'copper')
        for z, y in by((), ((-2.05, 0.380), (-1.40, 0.545)), ((-2.18, 0.300), (-1.92, 0.462), (-1.55, 0.549), (-1.10, 0.535))):
            put(box(0.030, 0.040, 0.022, T(-0.232, y, z)), 'chrome', 'polished', 0.003 if Q == 2 else 0)


def cinder_flosse():
    """Fin: aerofoil blade with a steel nose, hinged rudder in the second colour, lamp boom at the tip, bolted root. In the plane x = 0."""
    lead = lambda y: -0.453 - (y - 0.339) / 0.366 * 0.582 if y < 0.705 else -1.035 - (y - 0.705) / 0.711 * 1.284
    tail = lambda y: -2.303 - (y - 0.32) / 1.127 * 0.381
    t = lambda x: 5 * (0.2969 * math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.0915 * x ** 4)

    def skin(a, b, y0, y1, ns, nc, m=None):
        v, f = [], []
        for j in range(ns + 1):
            y = y0 + (y1 - y0) * j / ns
            L, C, thick = lead(y), tail(y) - lead(y), 0.112 - 0.056 * (y - 0.32) / 1.127
            row = [a + (b - a) * (1 - cos(i / nc * HALF)) if a == 0 else a + (b - a) * i / nc for i in range(nc + 1)]
            ring = [(x, 1) for x in reversed(row)] + [(x, -1) for x in (row[1:] if a == 0 else row)]
            v += [(s * max(0.0035, t(x) * thick), y, L + C * x) for x, s in ring]
        c = len(ring)
        for j in range(ns):
            f += [(j * c + i, j * c + (i + 1) % c, (j + 1) * c + (i + 1) % c, (j + 1) * c + i) for i in range(c)]
        return raw(v, f + [list(range(c))[::-1], list(range(ns * c, ns * c + c))], m)
    ns, nc = by(3, 6, 14), by(3, 5, 12)
    put(skin(0, 0.045, 0.40, 1.395, ns, by(2, 3, 6)), 'steel', 'anodised')
    put(skin(0.049, 0.700, 0.36, 1.400, ns, nc), 'hull2', bev=0.004 if Q else 0)
    put(skin(0.716, 1.0, 0.52, 1.360, by(2, 4, 10), by(2, 3, 6)), 'hull', bev=0.003 if Q else 0)
    put(skin(0.704, 1.0, 0.33, 0.508, 1, by(2, 3, 5)), 'dark', 'iron', 0.003 if Q else 0)
    if Q:
        for y in (0.64, 0.94, 1.24):
            z = lead(y) + (tail(y) - lead(y)) * 0.708
            put(rod(0.017 if y < 1 else 0.013, 0.070, T(0, y, z) @ R('X', -HALF - 0.18), by(6, 8, 16)), 'chrome', 'polished')
    # boom with the position lamp
    n = by(8, 14, 32)
    put(lathe([(0, -0.255), (0.020, -0.250), (0.030, -0.225), (0.034, -0.120), (0.032, 0.080), (0.022, 0.200), (0.009, 0.262), (0, 0.270)], n, T(0, 1.418, -2.430)), 'hull')
    put(lathe([(0, -0.262), (0.017, -0.260), (0.0245, -0.250), (0.0245, -0.246), (0, -0.246)], n, T(0, 1.418, -2.430)), 'glow')
    # root: clamping plates on both faces
    for s in SIDES:
        put(prism([(1.02, 0.36), (1.18, 0.62), (1.32, 0.66), (2.16, 0.66), (2.26, 0.58), (2.26, 0.36)], -0.009, 0.009, T(s * 0.0665, 0, 0) @ R('Y', HALF)), 'dark', 'graphite', 0.005 if Q else 0)
        for z in by((), (-1.32, -1.72, -2.12), (-1.24, -1.46, -1.68, -1.90, -2.12)):
            bolt(T(s * 0.0755, 0.605, z) @ R('Y', s * HALF), 0.0125, key='chrome', alloy='polished')


def gear(n, r, h, m, bore=0.3):
    """spur wheel lying across y, a turned hub in its middle"""
    line = []
    for i in range(n):
        for f, q in ((0.0, 0.88), (0.22, 1.0), (0.50, 1.0), (0.72, 0.88)):
            a = (i + f) / n * TAU
            line.append((cos(a) * r * q, sin(a) * r * q))
    put(prism(line, -h / 2, h / 2, m @ TOY), 'copper', 'brass', 0.002 if Q == 2 else 0)
    if Q:
        put(lathe([(0, -h), (r * bore, -h), (r * bore, h * 0.9), (r * bore * 0.7, h * 1.2), (0, h * 1.2)], by(6, 10, 20), m @ TOY), 'steel')


def flange(m, r, n, l=0.034, key='steel', alloy='own'):
    """turned coupling along z with a ring of bolts"""
    put(lathe([(0, -l / 2), (r, -l / 2), (r, l / 2), (0, l / 2)], by(8, 14, 28), m), key, alloy, 0.003 if Q else 0)
    if Q:
        for i in range(n):
            a = (i + 0.5) / n * TAU
            bolt(m @ R('Z', a) @ T(r * 0.74, 0, l / 2), r * 0.115, key='chrome', alloy='polished')


def drum():
    """what the machinery stands on: takes light away, is not packed"""
    put(lathe([(0, -1.05), (0.765, -1.05), (0.765, 1.05), (0, 1.05)], 40), 'ghost')


def cinder_getriebe():
    """Accessory gearbox: split casting with an inspection window on the wheels, shaft to the feed pump, oil line back."""
    drum()
    top = T(0, 1.050, 0.62)
    hole = [rod(0.132, 0.24, T(-0.150, 1.050, 0.62) @ TOY, by(10, 18, 40))]
    put(box(0.690, 0.310, 0.640, T(0, 0.895, 0.62), (0.88, 0.91)), 'dark', 'graphite', 0.022, by(1, 2, 3), cut=hole)
    put(box(0.735, 0.024, 0.690, T(0, 0.880, 0.62)), 'steel', 'iron', 0.004 if Q else 0)
    put(lathe([(0.130, -0.004), (0.158, -0.004), (0.158, 0.014), (0.130, 0.014)], by(10, 18, 40), T(-0.150, 1.050, 0.62) @ TOY, True), 'chrome', 'polished', 0.003 if Q else 0)
    gear(by(8, 16, 24), 0.098, 0.030, T(-0.178, 0.998, 0.594))
    gear(by(6, 9, 13), 0.054, 0.034, T(-0.062, 0.998, 0.690), 0.4)
    for z, r in ((0.455, 0.088), (0.780, 0.105)):
        m = T(0.165, 1.050, z) @ TOY
        put(lathe([(0, -0.02), (r, -0.02), (r, 0.018), (r * 0.72, 0.026), (r * 0.66, 0.044), (0, 0.044)], by(8, 16, 34), m), 'steel', 'titan', 0.0025 if Q == 2 else 0)
        if Q:
            put(lathe([(0, 0.04), (0.021, 0.04), (0.021, 0.062), (0, 0.062)], 6, m), 'copper', 'brass')
            c = by(0, 6, 8)
            for i in range(c):
                bolt(m @ R('Z', (i + 0.5) / c * TAU) @ T(r * 0.86, 0, 0.018), 0.0105)
    if Q:
        for i in range(by(0, 8, 14)):
            a = (i + 0.5) / by(1, 8, 14) * TAU
            bolt(T(-0.150, 1.050, 0.62) @ TOY @ R('Z', a) @ T(0.144, 0, 0.014), 0.0085)
        for sx in SIDES:
            for z in by((), (0.36, 0.62, 0.88), (0.34, 0.48, 0.62, 0.76, 0.90)):
                bolt(T(sx * 0.352, 0.892, z) @ R('X', -HALF), 0.0125)
        for i in range(4):
            put(box(0.014, 0.034, 0.150, T(0.052 + i * 0.075, 1.040, 0.617), (0.7, 0.9)), 'dark', 'graphite', 0.003 if Q == 2 else 0)
    # shaft, couplings, bearing in the middle
    put(rod(0.029, 1.02, T(0, 0.985, -0.20)), 'chrome', 'polished')
    flange(T(0, 0.985, 0.262), 0.068, by(0, 6, 6))
    flange(T(0, 0.985, -0.610) @ R('Y', math.pi), 0.068, by(0, 6, 6))
    put(box(0.150, 0.230, 0.070, T(0, 0.895, -0.175), (0.72, 1)), 'dark', 'graphite', 0.012 if Q else 0, by(1, 2, 3))
    put(lathe([(0.030, -0.050), (0.050, -0.050), (0.050, 0.050), (0.030, 0.050)], by(8, 14, 28), T(0, 0.985, -0.175), True), 'copper', 'brass')
    # feed pump with its scroll
    m = T(0, 0.930, -0.830)
    put(lathe([(0, -0.130), (0.070, -0.130), (0.082, -0.090), (0.150, -0.070), (0.164, -0.040), (0.164, 0.040), (0.150, 0.070), (0.095, 0.085), (0.080, 0.165), (0.052, 0.180), (0, 0.180)], by(8, 20, 44), m), 'steel', 'titan')
    put(tube([(0.095, 0.985, -0.830), (0.235, 0.985, -0.830), (0.335, 0.900, -0.780), (0.335, 0.865, -0.55), (0.335, 0.865, 0.315)], 0.030, bend=0.10), 'copper')
    put(tube([(-0.100, 0.930, -0.860), (-0.300, 0.900, -0.860), (-0.335, 0.860, -0.74), (-0.335, 0.860, 0.315)], 0.019, bend=0.07), 'steel', 'titan')
    put(box(0.640, 0.080, 0.080, T(0, 0.775, -0.830), (0.9, 1)), 'dark', 'graphite', 0.010 if Q else 0)
    if Q:
        for i in range(8):
            bolt(m @ R('Z', (i + 0.5) / 8 * TAU) @ T(0.143, 0, 0.0625), 0.0105)
        for z in by((), (-0.45, 0.08), (-0.50, -0.20, 0.10)):
            put(hoop(0.032, 0.006, T(0.335, 0.865, z), by(6, 12, 24), by(4, 5, 8)), 'chrome', 'polished')
            put(box(0.030, 0.075, 0.026, T(0.335, 0.812, z)), 'dark', 'graphite')
        for i in range(3):
            put(tube([(-0.082 - i * 0.020, 0.880, -0.700), (-0.100 - i * 0.020, 0.920 - i * 0.012, -0.60), (-0.100 - i * 0.020, 0.920 - i * 0.012, 0.18), (-0.090 - i * 0.020, 0.900, 0.310)], 0.0082, bend=0.05), 'rubber')
        for z in (-0.42, 0.02):
            put(box(0.082, 0.026, 0.020, T(-0.120, 0.914, z)), 'dark', bev=0.003 if Q == 2 else 0)


def cinder_tauscher():
    """Plate cooler on four tie rods, twin pipes along the bay, manifold with two painted filter cans."""
    drum()
    for z in (0.315, 0.925):
        put(box(0.680, 0.290, 0.042, T(0, 0.920, z), (0.93, 1)), 'dark', 'graphite', 0.010, by(1, 2, 3))
    c = by(5, 13, 19)
    for i in range(c):
        z = 0.350 + 0.540 * (i + 0.5) / c
        put(box(0.610 if i % 2 else 0.575, 0.245 if i % 2 else 0.215, 0.540 / c * 0.42, T(0, 0.915, z), (0.95, 1)), 'copper' if i % 2 else 'steel', 'own' if i % 2 else 'titan', 0.003 if Q == 2 else 0)
    for sx in SIDES:
        for y in (0.812, 1.028):
            put(rod(0.0135, 0.720, T(sx * 0.302, y, 0.620), by(6, 8, 16)), 'chrome', 'polished')
            if Q:
                for z, a in ((0.946, 0), (0.294, math.pi)):
                    bolt(T(sx * 0.302, y, z) @ R('Y', a), 0.0215, 0.020)
        # pipes: out of the plate, along the middle of the bay, down into the manifold
        put(tube([(sx * 0.078, 0.985, 0.320), (sx * 0.078, 0.985, -0.640), (sx * 0.150, 0.930, -0.800)], 0.044, n=by(7, 12, 22), bend=0.10), 'copper')
        flange(T(sx * 0.078, 0.985, 0.272) @ R('Y', math.pi), 0.066, by(0, 5, 6), 0.026)
        if Q:
            for z in by((), (-0.10,), (0.05, -0.30)):
                put(lathe([(0.043, -0.017), (0.051, -0.017), (0.051, 0.017), (0.043, 0.017)], by(8, 14, 26), T(sx * 0.078, 0.985, z), True), 'chrome', 'polished', 0.002 if Q == 2 else 0)
    if Q:
        for z in by((), (-0.10,), (0.05, -0.30)):
            put(box(0.050, 0.030, 0.026, T(0, 1.018, z)), 'steel', bev=0.003 if Q == 2 else 0)
            bolt(T(0, 1.033, z) @ R('X', -HALF), 0.0095, key='chrome', alloy='polished')
            put(box(0.200, 0.115, 0.040, T(0, 0.880, z), (0.7, 1)), 'dark', 'graphite', 0.006 if Q == 2 else 0)
    put(box(0.620, 0.210, 0.250, T(0, 0.875, -0.850), (0.88, 0.86)), 'dark', 'graphite', 0.018, by(1, 2, 3))
    for sx in SIDES:
        m = T(sx * 0.170, 0.975, -0.865) @ TOY
        put(lathe([(0, 0), (0.092, 0), (0.092, 0.020), (0.080, 0.026), (0.080, 0.118), (0.066, 0.142), (0, 0.146)], by(10, 18, 40), m), 'hull')
        put(lathe([(0, 0.14), (0.026, 0.14), (0.026, 0.166), (0, 0.166)], 6, m), 'chrome', 'polished')
        if Q:
            put(lathe([(0.079, 0.050), (0.086, 0.052), (0.086, 0.066), (0.079, 0.068)], by(10, 18, 40), m, True), 'chrome', 'polished')
        # drain line and a sensor wire on the outer edge of the bay
        put(tube([(sx * 0.270, 0.850, -0.74), (sx * 0.335, 0.850, -0.68), (sx * 0.335, 0.850, 0.300)], 0.016, bend=0.05), 'steel', 'titan')
        if Q:
            put(tube([(sx * 0.170, 1.060, -0.775), (sx * 0.170, 0.985, -0.700), (sx * 0.142, 0.910, -0.62), (sx * 0.142, 0.900, 0.295)], 0.0075, bend=0.05), 'rubber')
            for z in (-0.40, 0.05):
                put(box(0.026, 0.060, 0.022, T(sx * 0.335, 0.815, z)), 'dark', 'graphite')
            for z in (-0.955, -0.745):
                bolt(T(sx * 0.045, 0.980, z) @ R('X', -HALF), 0.0120)


def cinder_speicher():
    """Two pressure bottles in cradles, valve block with four solenoids, a header tank across the rear."""
    drum()
    n = by(8, 18, 44)
    for sx in SIDES:
        m = T(sx * 0.172, 0.925, 0.625)
        put(lathe([(0, -0.330), (0.030, -0.326), (0.075, -0.306), (0.110, -0.268), (0.127, -0.212), (0.130, -0.150), (0.130, 0.170), (0.127, 0.225), (0.110, 0.276), (0.070, 0.312), (0, 0.326)], n, m), 'steel', 'titan')
        put(lathe([(0, -0.392), (0.022, -0.392), (0.022, -0.360), (0.038, -0.356), (0.038, -0.318), (0, -0.318)], by(6, 10, 20), m), 'copper', 'brass', 0.002 if Q == 2 else 0)
        for z in by((0.0,), (-0.155, 0.175), (-0.155, 0.175)):
            put(lathe([(0.129, -0.020), (0.136, -0.020), (0.136, 0.020), (0.129, 0.020)], n, m @ T(0, 0, z), True), 'chrome', 'polished', 0.002 if Q == 2 else 0)
            put(box(0.046, 0.034, 0.030, m @ T(0, 0.146, z)), 'dark', 'graphite', 0.004 if Q else 0)
            if Q:
                put(rod(0.0075, 0.066, m @ T(0, 0.150, z) @ TOX, 6), 'chrome', 'polished')
        # line from the neck into the valve block
        put(tube([(sx * 0.172, 0.925, 0.250), (sx * 0.172, 0.925, 0.170), (sx * 0.090, 0.960, 0.165), (sx * 0.080, 0.965, 0.080)], 0.0155, bend=0.04), 'copper')
    for z in (0.470, 0.800):
        put(box(0.660, 0.090, 0.056, T(0, 0.790, z), (0.94, 1)), 'dark', 'graphite', 0.008 if Q else 0)
    # valve block
    bores = [rod(0.016, 0.4, T(0, 0.975, z) @ TOX, by(6, 10, 20)) for z in (-0.30, -0.02)] if Q else []
    put(box(0.262, 0.135, 0.470, T(0, 0.950, -0.160)), 'steel', bev=0.008, segs=by(1, 1, 3), cut=bores)
    put(box(0.220, 0.130, 0.380, T(0, 0.830, -0.160)), 'dark', 'graphite')
    for sx in SIDES:
        for z in (-0.280, -0.050):
            m = T(sx * 0.062, 1.017, z) @ TOY
            put(lathe([(0, 0), (0.046, 0), (0.046, 0.014), (0.038, 0.018), (0.038, 0.088), (0.030, 0.096), (0, 0.096)] if Q else [(0, 0), (0.040, 0), (0.040, 0.094), (0, 0.094)], by(6, 14, 30), m), 'dark')
            if Q:
                put(lathe([(0, 0.092), (0.017, 0.092), (0.017, 0.112), (0, 0.112)], 6, m), 'copper', 'brass')
                put(box(0.030, 0.026, 0.040, m @ T(0, -0.044, 0.056)), 'dark', bev=0.003 if Q == 2 else 0)
                put(tube([(sx * 0.062, 1.073, z + 0.060), (sx * 0.062, 1.060, z + 0.100), (sx * 0.118, 0.990, z + 0.105), (sx * 0.150, 0.900, z + 0.080)], 0.0065, bend=0.03), 'rubber')
    if Q:
        for sx in SIDES:
            for z in (-0.372, 0.052):
                bolt(T(sx * 0.106, 1.0175, z) @ R('X', -HALF), 0.0115, key='chrome', alloy='polished')
    # header tank across, painted, three lines forward
    m = T(0, 0.915, -0.850) @ TOX
    put(lathe([(0, -0.312), (0.060, -0.306), (0.096, -0.276), (0.104, -0.236), (0.104, 0.236), (0.096, 0.276), (0.060, 0.306), (0, 0.312)], n, m), 'hull2')
    for x in (-0.19, 0.19):
        if Q:
            put(lathe([(0.103, -0.018), (0.110, -0.018), (0.110, 0.018), (0.103, 0.018)], n, m @ T(0, 0, x), True), 'chrome', 'polished', 0.002 if Q == 2 else 0)
        put(box(0.050, 0.130, 0.170, T(x, 0.800, -0.850)), 'dark', 'graphite', 0.008 if Q else 0)
    for x, k, a, r in ((-0.070, 'copper', 'own', 0.015), (0.0, 'steel', 'titan', 0.018), (0.070, 'copper', 'own', 0.015)):
        put(tube([(x, 0.965, -0.770), (x, 0.975, -0.690), (x * 0.9, 0.965, -0.600), (x * 0.9, 0.960, -0.390)], r, bend=0.05), k, a)
        if Q:
            put(rod(r * 1.6, 0.026, T(x * 0.9, 0.960, -0.408), 6), 'copper', 'brass')
    for sx in SIDES:
        put(tube([(sx * 0.290, 0.900, -0.790), (sx * 0.335, 0.860, -0.70), (sx * 0.335, 0.855, 0.420)], 0.017, bend=0.06), by('dark', 'rubber', 'rubber'))   # (rubber would cost „Hoch" a draw)
        if Q:
            for z in (-0.42, 0.06):
                put(box(0.030, 0.062, 0.024, T(sx * 0.335, 0.820, z)), 'dark', 'graphite')


PARTS = dict(cinder_heck=cinder_heck, cinder_glocke=cinder_glocke, cinder_kuehler=cinder_kuehler, cinder_schulter=cinder_schulter, cinder_flosse=cinder_flosse,
             cinder_getriebe=cinder_getriebe, cinder_tauscher=cinder_tauscher, cinder_speicher=cinder_speicher)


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
    return np.round(np.stack([x, y], 1) * 127).astype(np.int8)


def planes(a, count):
    """steps from number to number, zigzag, sorted into byte planes: packs to roughly two thirds"""
    d = np.diff(a.astype(np.int64), prepend=0)
    z = np.where(d >= 0, d * 2, -d * 2 - 1).astype(np.uint32)
    return b''.join(((z >> (8 * i)) & 255).astype(np.uint8).tobytes() for i in range(count))


def bake(name):
    global Q
    lods, lo, hi = [], np.full(3, 1e9), np.full(3, -1e9)
    for Q in (0, 1, 2):
        clear()
        PARTS[name]()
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
            g[0].append(P), g[1].append(N), g[2].append(E * (1 - H)), g[3].append(H), g[4].append(I + g[5])
            g[5] += len(P)
        lods.append({k: [np.concatenate(x) for x in g[:5]] for k, g in groups.items()})
    size = np.maximum(hi - lo, 1e-6)
    out, total = [], []
    for g in lods:
        head, blob = [], b''
        for (k, a), (P, N, E, H, I) in g.items():
            head.append([k, a, len(P), len(I)])
            blob += b''.join(planes(c, 3) for c in np.round((P - lo) / size * 65535).T) + octa(N).T.tobytes()
            blob += np.round(E * 255).astype(np.uint8).tobytes() + np.round(H * 255).astype(np.uint8).tobytes()
            blob += planes(I, 3)
        out.append([head, base64.b64encode(zlib.compress(blob, 9)).decode()])
        total.append('%d Dreiecke, %d Ecken, %d KB' % (sum(h[3] for h in head) // 3, sum(h[2] for h in head), len(out[-1][1]) // 1024))
    print('TEIL', name, '|', ' · '.join(total), '|', 'x %.3f..%.3f y %.3f..%.3f z %.3f..%.3f' % (lo[0], hi[0], lo[1], hi[1], lo[2], hi[2]))
    return dict(box=[round(float(v), 6) for v in (*lo, *size)], lod=out)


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
