# Engines of the racers with an architecture of their own and the sterns of their gondolas (plan step 3ZC, issue 32). All designs are our own.
#
#   blender -b -P src/assets/pods/blender/triebwerk.py -- src/assets/pods/blender/triebwerk.json [--only widder_motor]
#
#   Widder W-3    an open V-ten: finned barrels, bare valve gear, blower with scoop, stacks, a ram with curled horns
#   Nautil IX     a turbo scroll lying across the engine: chambers wound round an open double-entry wheel
#   Kestrel VX-9  a bird of prey: hooked beak, faceted shoulders, a bare waist with three turbine wheels, pinions as brakes
#   Helix Q-7     a skeleton: two spars wound round five free wheels, a spiral stair of leaves
#
# Space of an engine: x right, y up, z forward, metres, origin on its axis. What turns (wheels) is built in podCells3.ts.
# Space of a flap: origin on the hinge, x along the hinge, y away from the engine, z forward. A flap lies in z < 0.
# Space of a rudder: x along its post from the root outwards, y across, z forward.
import os
exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'werkbank.py')).read(), 'werkbank.py', 'exec'))


# ---------------------------------------------------------------- more solids
def loft(rows, m=None, worn=()):
    """solid through outlines with the same number of corners"""
    n = len(rows[0])
    v = [p for r in rows for p in r]
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(rows) - 1) for i in range(n)]
    return raw(v, f + [list(range(n))[::-1], list(range((len(rows) - 1) * n, len(rows) * n))], m, worn)


def snake(path, r, n=None, m=None):
    """round body along a path, `r` = radius at 0 … 1"""
    n = n or by(7, 12, 20)
    P = [Vector(p) for p in path]
    v, N = [], None
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        N = t.orthogonal().normalized() if N is None else (N - t * N.dot(t)).normalized()
        B, q = t.cross(N), r(i / (len(P) - 1))
        v.append([p + (N * cos(j / n * TAU) + B * sin(j / n * TAU)) * q for j in range(n)])
    return loft(v, m)


def slab(line, y0, y1, m=None, shrink=1.0):
    """plate lying in the skin: outline (x, distance behind the hinge), from height y0 to y1"""
    return prism(line, y0, y1, (m or Matrix()) @ TOY, shrink)


def arc(r, a0, a1, z0, z1, th, m=None, k=None, r2=None):
    """curved plate round the axis, angles in degrees from the top towards +x"""
    k = k or max(2, int(abs(a1 - a0) / by(24, 12, 6)))
    r2 = r if r2 is None else r2
    A = [rad(a0 + (a1 - a0) * i / k) for i in range(k + 1)]
    rows = [[(sin(a) * (q + d), cos(a) * (q + d), z) for a, d in [(a, 0) for a in A] + [(a, -th) for a in reversed(A)]] for q, z in ((r, z0), (r2, z1))]
    return loft(rows, m)


def facet(q, th, gap, lift=0.0):
    """armour plate on four or more corners, a joint wide `gap` left all round"""
    P = [Vector(p) for p in q]
    n = Vector()
    for i in range(len(P)):
        n += P[i].cross(P[(i + 1) % len(P)])
    n.normalize()
    I = []
    for i, p in enumerate(P):
        u, w = (P[i - 1] - p).normalized(), (P[(i + 1) % len(P)] - p).normalized()
        I.append(p + (u + w) * (gap / max(0.3, u.cross(w).length)))
    c = len(P)
    return raw([p + n * (lift - th) for p in I] + [p + n * lift for p in I], [list(range(c))[::-1], list(range(c, 2 * c))] + [(i, (i + 1) % c, c + (i + 1) % c, c + i) for i in range(c)])


def armour(rows, paint, th=0.035, gap=0.007, lift=0.0, skip=()):
    """faceted hull: one plate per side and bay, `paint(bay, side)` = key or None"""
    n = len(rows[0])
    for j in range(len(rows) - 1):
        for i in range(n):
            k = None if (j, i) in skip else paint(j, i)
            if k:
                a, b, c, d = rows[j][i], rows[j][(i + 1) % n], rows[j + 1][(i + 1) % n], rows[j + 1][i]
                put(facet((a, b, c, d), th, gap, lift), k, bev=0.006, segs=by(1, 1, 2))
                if Q == 2 and (i + j) % 2 == 0:
                    C = (Vector(a) + Vector(b) + Vector(c) + Vector(d)) / 4
                    nn = (Vector(c) - Vector(a)).cross(Vector(d) - Vector(b)).normalized()
                    for p in (a, b, c, d):
                        w = Vector(p).lerp(C, 0.16) + nn * lift
                        bolt(Matrix.Translation(w) @ nn.to_track_quat('Z', 'Y').to_matrix().to_4x4(), 0.009, 0.006)


def octagon(w, h, y, z, a=0.55, b=0.12):
    """cross section with a sharp ridge on both flanks"""
    return [(w, y + b * h, z), (w * a, y + h, z), (-w * a, y + h, z), (-w, y + b * h, z), (-w, y - b * h, z), (-w * a, y - h * 0.86, z), (w * a, y - h * 0.86, z), (w, y - b * h, z)]


def flange(r, z, t=0.05, h=0.05, key='steel', alloy='titan', bolts=(0, 14, 28), m=None, n=None):
    put(lathe([(r - 0.03, z - t / 2), (r + h, z - t / 2), (r + h, z + t / 2), (r - 0.03, z + t / 2)], n or by(16, 32, 56), m, True), key, alloy, 0.005 if Q else 0)
    for i in range(by(*bolts)):
        a = i / by(*bolts) * TAU
        bolt((m or Matrix()) @ T(cos(a) * (r + h * 0.45), sin(a) * (r + h * 0.45), z + t / 2), 0.012, 0.012, 'chrome', 'polished')


def spring(r, t, l, turns, m, key='chrome', alloy='polished'):
    k = by(5, 9, 16)
    put(snake([(cos(i / k * TAU) * r, sin(i / k * TAU) * r, i / (k * turns) * l) for i in range(int(k * turns) + 1)], lambda s: t, by(4, 5, 8), m), key, alloy)


def mouth(p, d, r, key='steel', alloy='burnt'):
    """open end of a pipe"""
    m = Matrix.Translation(p) @ Vector(d).to_track_quat('Z', 'Y').to_matrix().to_4x4()
    if Q:
        put(lathe([(r * 0.82, -0.03), (r * 1.12, -0.03), (r * 1.12, 0.012), (r * 0.82, 0.012)], by(8, 14, 24), m, True), key, alloy, 0.003 if Q == 2 else 0)
    put(lathe([(0, 0.0), (r * 0.84, 0.0), (r * 0.84, 0.004), (0, 0.004)], by(8, 14, 24), m), 'dark')


# ================================================================ Widder W-3
BANK = 42   # degrees between a bank and the upright
BORE = [1.72, 1.0, 0.28, -0.44, -1.16]


def bank_frame(s, z):
    return T(0, -0.24, z) @ R('Z', -s * rad(BANK))


def widder_motor():
    """Ten barrels in two banks on an open crankcase, blower between them, a stack for every barrel."""
    n = by(8, 18, 34)
    case = lambda w, h: [(w * 0.62, -0.28 - h), (w, -0.28 - h * 0.45), (w, -0.28 + h * 0.4), (w * 0.62, -0.28 + h), (-w * 0.62, -0.28 + h), (-w, -0.28 + h * 0.4), (-w, -0.28 - h * 0.45), (-w * 0.62, -0.28 - h)]
    put(prism(case(0.56, 0.50), -1.56, 2.36), 'hull2', bev=0.02)
    for i in range(6):
        z = 2.08 - i * 0.72
        put(prism(case(0.63, 0.565), z - 0.035, z + 0.035), 'steel', 'graphite', 0.012 if Q else 0)
        for s in SIDES if i < 5 else ():   # covers of the big ends, ribs that run out to them
            C = T(s * 0.555, -0.28, z - 0.36) @ R('Y', s * HALF)
            put(lathe([(0, 0.0), (0.225, 0.0), (0.225, 0.035), (0.17, 0.05), (0.15, 0.03), (0, 0.03)], by(8, 24, 44), C), 'steel', 'graphite' if i % 2 else 'titan', 0.004 if Q else 0)
            for k in range(by(0, 6, 8)):
                a = (k + 0.5) / by(1, 6, 8) * TAU
                bolt(C @ T(cos(a) * 0.195, sin(a) * 0.195, 0.042), 0.014, 0.012, 'chrome', 'polished')
            for a in (45, 135, 225, 315) if Q else ():
                put(box(0.026, 0.13, 0.045, C @ R('Z', rad(a)) @ T(0, 0.285, 0.0)), 'steel', 'graphite', 0.004)
        for s in SIDES if Q else ():
            for y in (-0.52, -0.06):
                bolt(T(s * 0.632, y, z) @ TOX @ R('Y', 0 if s > 0 else math.pi), 0.024, 0.018, 'chrome', 'polished')
    # sump with cooling ribs, drain
    put(prism([(0.36, -0.74), (0.30, -1.06), (-0.30, -1.06), (-0.36, -0.74)], -1.3, 2.0), 'steel', 'graphite', 0.02)
    for i in range(by(7, 13, 22)):
        z = -1.2 + i * 3.1 / (by(7, 13, 22) - 1)
        put(box(0.80, 0.24, 0.022, T(0, -0.96, z), (0.8, 1)), 'dark', 'graphite')
    for s in SIDES:
        for i, z in enumerate(BORE):
            B = bank_frame(s, z)
            k = by(3, 8, 11)
            p = [(0, 0.34), (0.232, 0.34)]
            for j in range(k):
                h = 0.43 + j * 0.56 / k
                p += [(0.232, h), (0.312, h + 0.006), (0.312, h + 0.024), (0.232, h + 0.032)]
            put(lathe(p + [(0.232, 1.0), (0, 1.0)], n, B @ TOY), 'steel', 'burnt' if i % 2 else 'own')
            put(box(0.60, 0.17, 0.62, B @ T(0, 1.08, 0), (0.9, 0.94)), 'steel', 'graphite', 0.016)
            # valve gear in the open: springs, retainers, the stand of the rocker, push rods
            for v in SIDES:
                if not Q:
                    put(rod(0.05, 0.10, B @ T(0, 1.215, v * 0.185) @ TOY, 6), 'chrome')
                    continue
                spring(0.052, 0.011, 0.10, by(2, 3.5, 5), B @ T(0.0, 1.165, v * 0.185) @ TOY)
                put(rod(0.062, 0.022, B @ T(0, 1.272, v * 0.185) @ TOY, by(7, 12, 20)), 'chrome', 'polished')
            put(box(0.20, 0.13, 0.075, B @ T(0, 1.225, 0), (0.6, 0.8)), 'dark', 'graphite', 0.008 if Q else 0)
            put(rod(0.024, 0.34, B @ T(0, 1.285, 0) @ TOX, by(6, 10, 16)), 'chrome', 'polished')
            put(tube([B @ Vector((-s * 0.27, 0.42, 0.12)), B @ Vector((-s * 0.27, 1.16, 0.12))], 0.017, None, by(5, 7, 10)), 'chrome', 'polished')
            # stack: out of the head, back along the flank and up
            a = B @ Vector((s * 0.29, 1.05, 0))
            pts = [a, Vector((s * 1.13, 0.25, z - 0.05)), Vector((s * 1.27, 0.33, z - 0.36)), Vector((s * 1.33, 0.60, z - 0.60))]
            put(tube(pts, 0.088, None, by(6, 11, 18), 0.22), 'steel', 'burnt' if i % 2 == 0 else 'titan')
            mouth(pts[-1], pts[-1] - pts[-2], 0.088)
            if Q:
                put(lathe([(0.10, -0.02), (0.145, -0.02), (0.145, 0.02), (0.10, 0.02)], by(8, 12, 20), Matrix.Translation(a) @ (pts[1] - a).to_track_quat('Z', 'Y').to_matrix().to_4x4(), True), 'steel', 'graphite', 0.004 if Q == 2 else 0)
        # painted flank rail that ties the heads together, plug leads
        for i, z in enumerate(BORE[:-1]):
            put(box(0.055, 0.15, 0.66, bank_frame(s, z - 0.36) @ T(s * 0.325, 1.09, 0), (1, 0.94)), 'hull2' if i % 2 else 'hull', bev=0.01)
        if Q:
            put(tube([bank_frame(s, 1.95) @ Vector((-s * 0.33, 1.02, 0)), bank_frame(s, -1.4) @ Vector((-s * 0.33, 1.02, 0))], 0.02), 'copper')
            for z in BORE:
                put(tube([bank_frame(s, z) @ Vector((-s * 0.33, 1.02, 0)), bank_frame(s, z) @ Vector((-s * 0.31, 1.14, 0.02)), bank_frame(s, z) @ Vector((-s * 0.2, 1.17, 0.02))], 0.013), 'copper', 'brass')
        # machinery behind the ram shields: timing gears, pumps, two accumulators, lines
        X = T(s * 0.60, 0, 0) @ R('Y', s * HALF)
        for (z, y, r) in ((1.22, -0.36, 0.24), (0.80, -0.30, 0.17), (0.40, -0.40, 0.21)):
            G = T(s * 0.62, y, z) @ R('Y', s * HALF)
            t = by(10, 18, 30)
            line = []
            for i in range(t):
                for d, q in ((0, 0.88), (0.25, 1.0), (0.5, 1.0), (0.75, 0.88)) if Q else ((0, 0.9), (0.5, 1.0)):
                    line.append((cos((i + d) / t * TAU) * r * q, sin((i + d) / t * TAU) * r * q))
            put(prism(line, 0, 0.075, G), 'steel' if r != 0.17 else 'copper', 'titan' if r != 0.17 else 'brass', 0.003 if Q == 2 else 0)
            put(rod(r * 0.34, 0.13, G @ T(0, 0, 0.05), by(8, 14, 24)), 'dark')
        for y in (-0.70, -0.44):
            put(lathe([(0, -0.50), (0.05, -0.49), (0.092, -0.43), (0.092, 0.43), (0.05, 0.49), (0, 0.50)], by(8, 16, 30), T(s * 0.74, y, -0.62)), 'copper', 'brass')
            for z in (-0.88, -0.36):
                put(lathe([(0.088, -0.02), (0.102, -0.02), (0.102, 0.02), (0.088, 0.02)], by(8, 16, 30), T(s * 0.74, y, z), True), 'dark')
        put(tube([(s * 0.74, -0.44, -0.12), (s * 0.78, -0.30, 0.05), (s * 0.70, -0.10, 0.6), (s * 0.66, -0.08, 1.7)], 0.024), 'copper')
        put(tube([(s * 0.74, -0.70, -0.12), (s * 0.80, -0.74, 0.3), (s * 0.70, -0.72, 1.3), (s * 0.60, -0.5, 1.75)], 0.030), 'steel')
    # blower: two lobes in a ribbed case, painted, scoop with three throttle plates
    lobe = []
    for c, a0 in ((0.17, -90), (-0.17, 90)):
        k = by(5, 9, 16)
        lobe += [(c + cos(rad(a0 + 180 * i / k)) * 0.205, 0.70 + sin(rad(a0 + 180 * i / k)) * 0.205) for i in range(k + 1)]
    put(prism(lobe, -0.62, 1.02), 'hull', bev=0.014)
    for i in range(by(4, 7, 9)):
        z = -0.52 + i * 1.44 / (by(4, 7, 9) - 1)
        put(prism([(x * 1.07, 0.70 + (y - 0.70) * 1.13) for x, y in lobe], z - 0.017, z + 0.017), 'steel', 'graphite', 0.005 if Q else 0)
    put(prism([(x * 1.1, 0.70 + (y - 0.70) * 1.18) for x, y in lobe], 1.02, 1.09), 'steel', 'graphite', 0.012)
    if Q:
        for c in (0.17, -0.17):
            put(lathe([(0, 0), (0.105, 0), (0.12, 0.03), (0.12, 0.10), (0.05, 0.12), (0, 0.12)], by(9, 20, 36), T(c, 0.70, 1.09)), 'chrome', 'polished', 0.004)
        put(prism([(cos(a) * 0.125 + (0.17 if cos(a) > 0 else -0.17), 0.70 + sin(a) * 0.125) for a in (i / 24 * TAU for i in range(24))], 1.115, 1.165), 'dark')
    neck = lambda w, y0, y1, z: [(w, y0, z), (w, y1 - 0.09, z), (w * 0.8, y1, z), (-w * 0.8, y1, z), (-w, y1 - 0.09, z), (-w, y0, z)]
    put(loft([neck(0.20, 0.88, 1.10, -0.60), neck(0.27, 0.88, 1.36, -0.10), neck(0.33, 0.96, 1.56, 0.55), neck(0.36, 1.06, 1.64, 1.10)]), 'hull', bev=0.016)
    front = neck(0.36, 1.06, 1.64, 0)
    big = [(x * 1.07, 1.35 + (y - 1.35) * 1.12) for x, y, _ in front]
    small = [(x * 0.88, 1.35 + (y - 1.35) * 0.82) for x, y, _ in front]
    put(frame(big, small, 1.05, 1.24), 'steel', 'graphite', 0.012)
    put(prism([(x * 0.93, 1.35 + (y - 1.35) * 0.9) for x, y, _ in front], 1.09, 1.105), 'dark')
    for x in (-0.205, 0, 0.205):
        put(lathe([(0.082, 0), (0.10, 0), (0.10, 0.09), (0.082, 0.09)], by(10, 20, 34), T(x, 1.35, 1.11), True), 'chrome', 'polished')
        put(rod(0.082, 0.008, T(x, 1.35, 1.16) @ R('X', rad(52)), by(10, 20, 34)), 'copper', 'brass')
    put(rod(0.012, 0.62, T(0, 1.35, 1.16) @ TOX, 6), 'steel')
    # ram housing: an armoured collar, square outside, round inside
    c = by(24, 40, 72)
    out = [(1.02 * math.copysign(abs(cos(a)) ** 0.42, cos(a)), 0.98 * math.copysign(abs(sin(a)) ** 0.42, sin(a)) - 0.02) for a in (i / c * TAU for i in range(c))]
    inn = lambda r: [(cos(i / c * TAU) * r, sin(i / c * TAU) * r) for i in range(c)]
    put(frame(out, inn(0.905), 2.42, 3.30), 'hull', bev=0.018)
    put(frame([(x * 1.035, y * 1.035) for x, y in out], inn(0.90), 3.18, 3.36), 'steel', 'graphite', 0.02, by(1, 2, 3))
    put(frame([(x * 1.02, y * 1.02) for x, y in out], [(x * 0.97, y * 0.97) for x, y in out], 2.62, 2.74), 'hull2', bev=0.006 if Q else 0)
    for i in range(by(0, 12, 20)):
        k = int(i / by(1, 12, 20) * c)
        bolt(T(out[k][0] * 0.965, out[k][1] * 0.965, 3.36), 0.026, 0.02, 'chrome', 'polished')
    put(lathe([(0.90, 2.30), (1.0, 2.30), (1.0, 2.46), (0.90, 2.46)], by(16, 36, 60), None, True), 'dark')
    for i in range(8):
        a = (i + 0.5) / 8 * TAU
        put(box(0.09, 0.34, 0.30, R('Z', a) @ T(0, 0.76, 2.30)), 'steel', 'graphite', 0.012 if Q else 0)
    # horns: out of the collar, back, down and forward again
    for s in SIDES:
        k = by(20, 46, 96)
        path = []
        for i in range(k + 1):
            t = i / k
            a, q = rad(72 + 352 * t), 0.72 - 0.40 * t
            path.append((s * (0.76 + 0.60 * t ** 0.8), 0.40 + sin(a) * q, 2.62 - (-cos(a)) * q * 0.98 - 0.02))
        path = [(x, y, z) for x, y, z in path]
        ridge = lambda t: (0.185 * (1 - t) ** 0.72 + 0.028) * (1 + (0.075 * abs(sin(t * 46)) if Q else 0))
        put(snake(path, ridge, by(7, 12, 20)), 'steel', 'titan')
        put(lathe([(0.17, -0.05), (0.235, -0.05), (0.235, 0.07), (0.17, 0.07)], by(9, 18, 30), Matrix.Translation(path[0]) @ (Vector(path[2]) - Vector(path[0])).to_track_quat('Z', 'Y').to_matrix().to_4x4(), True), 'dark', 'graphite', 0.008 if Q else 0)
    # stern: bell housing, a bare turbine stage behind six posts, ribbed barrel
    put(lathe([(0.0, -1.70), (0.86, -1.70), (0.90, -1.62), (0.66, -1.50), (0, -1.50)], by(16, 36, 60)), 'steel', 'graphite', 0.01)
    flange(0.86, -1.72, 0.06, 0.05, 'steel', 'graphite')
    for i in range(6):
        a = (i + 0.5) / 6 * TAU
        put(box(0.10, 0.06, 0.52, R('Z', a) @ T(0, 0.86, -1.98)), 'steel', 'graphite', 0.01 if Q else 0)
    put(lathe([(0.30, -2.30), (0.90, -2.30), (0.88, -2.7), (0.80, -3.38), (0.70, -3.38), (0.70, -2.42), (0.30, -2.42)], by(18, 40, 70), None, True), 'steel', 'titan', 0.008 if Q else 0)
    for z, r in ((-2.30, 0.885), (-2.78, 0.875), (-3.34, 0.80)):
        flange(r, z, 0.055, 0.05)
    for i in range(by(6, 12, 20)):
        a = i / by(6, 12, 20) * TAU
        put(box(0.022, 0.07, 0.42, R('Z', a) @ T(0, 0.90, -2.54)), 'dark', 'graphite')
    for a in (30, 90, 150, 210, 270, 330):
        put(arc(0.915, a - 22, a + 22, -3.26, -2.88, 0.022, r2=0.945), 'hull' if a % 180 == 90 else 'hull2', bev=0.006)
    # two fins on the shoulder of the stern, their rudders hang behind them
    for s in SIDES:
        M = T(s * 0.50, 0.74, -2.10) @ R('Z', -s * rad(14))
        put(prism([(0, 0), (0.62, -0.42), (0.78, -0.44), (0.78, -0.72), (0, -0.72)], -0.032, 0.032, M @ R('Y', HALF) @ R('Z', HALF) @ Matrix.Diagonal((1, 1, 1, 1))) if False else raw(
            [M @ Vector(p) for p in [(-0.045, 0, 0.10), (0.045, 0, 0.10), (0.045, 0, -0.66), (-0.045, 0, -0.66), (-0.012, 0.86, -0.46), (0.012, 0.86, -0.46), (0.022, 0.86, -0.66), (-0.022, 0.86, -0.66)]],
            [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]), 'hull', bev=0.008)
        put(box(0.16, 0.07, 0.9, M @ T(0, 0.02, -0.34)), 'dark', 'graphite', 0.012)


def widder_kipp():
    """rocker, turns about its shaft: x along the shaft, z along the engine"""
    put(prism([(-0.235, -0.030), (-0.10, -0.045), (0.10, -0.045), (0.235, -0.030), (0.235, 0.004), (0.07, 0.045), (-0.07, 0.045), (-0.235, 0.004)], -0.032, 0.032, R('Y', -HALF)), 'steel', 'titan', 0.006 if Q else 0)
    put(rod(0.042, 0.10, TOX, by(8, 14, 24)), 'dark')
    for v in SIDES:
        put(rod(0.018, 0.05, T(0, -0.02, v * 0.19) @ TOY, 6), 'chrome')


def widder_schild():
    """Ram shield, hinged in front: two layers of plate, a frame of ribs, vents, a worn striking edge."""
    L = [(-0.42, 0.0), (0.44, 0.0), (0.56, 0.42), (0.52, 1.62), (0.24, 1.86), (-0.28, 1.62), (-0.46, 0.80)]
    put(slab(L, -0.05, 0.0), 'hull', bev=0.012)
    in1 = [(-0.33, 0.12), (0.36, 0.12), (0.44, 0.48), (0.42, 0.98), (-0.36, 0.86)]
    put(slab(in1, 0.0, 0.030), 'hull2', bev=0.010)
    put(slab([(-0.35, 0.96), (0.42, 1.08), (0.41, 1.54), (0.20, 1.72), (-0.21, 1.52)], 0.0, 0.026), 'hull', bev=0.010)
    for i in range(by(0, 5, 5)):
        put(slab([(-0.16, 1.14 + i * 0.075), (0.24, 1.20 + i * 0.075), (0.24, 1.235 + i * 0.075), (-0.16, 1.175 + i * 0.075)], 0.020, 0.040), 'dark', bev=0.003 if Q == 2 else 0)
    put(slab([(0.50, 1.66), (0.24, 1.90), (-0.30, 1.655), (-0.27, 1.58), (0.235, 1.80), (0.48, 1.60)], -0.058, 0.012), 'steel', 'graphite', 0.008 if Q else 0)
    for x in (-0.24, 0.10, 0.40):
        put(box(0.035, 0.07, 1.30, T(x, -0.082, -0.76)), 'steel', 'graphite', 0.006 if Q else 0)
    for z in (0.20, 0.62, 1.04, 1.42):
        put(box(0.80, 0.055, 0.03, T(0.03, -0.076, -z)), 'steel', 'graphite', 0.005 if Q else 0)
    for x in (-0.30, 0.02, 0.34):
        put(rod(0.032, 0.17, T(x, -0.03, 0) @ TOX, by(7, 12, 22)), 'steel', 'polished')
    for x, z in ((-0.36, 0.06), (0.38, 0.06), (0.48, 0.55), (0.47, 1.2), (-0.38, 0.72), (-0.30, 1.3)) if Q else ():
        bolt(T(x, 0.0, -z) @ TOY, 0.022, 0.012)


def widder_nacken():
    """Neck plate over the blower drive: a fork of two blades."""
    L = [(-0.44, 0), (0.44, 0), (0.50, 0.34), (0.44, 1.10), (0.30, 1.22), (0.13, 1.02), (0.10, 0.62), (-0.10, 0.62), (-0.13, 1.02), (-0.30, 1.22), (-0.44, 1.10), (-0.50, 0.34)]
    put(slab(L, -0.045, 0.0), 'hull2', bev=0.011)
    for s in SIDES:
        put(slab([(s * 0.16, 0.14), (s * 0.38, 0.14), (s * 0.42, 0.36), (s * 0.37, 0.98), (s * 0.29, 1.05), (s * 0.20, 0.92)], 0.0, 0.026), 'hull', bev=0.009)
        put(box(0.03, 0.06, 0.92, T(s * 0.29, -0.074, -0.56)), 'steel', 'graphite', 0.005 if Q else 0)
        put(rod(0.03, 0.2, T(s * 0.28, -0.03, 0) @ TOX, by(7, 12, 22)), 'steel', 'polished')
    for z in (0.16, 0.44):
        put(box(0.82, 0.05, 0.028, T(0, -0.068, -z)), 'steel', 'graphite', 0.005 if Q else 0)


def widder_lenk():
    """Steering flap on the flank of the stern: a louvred plate."""
    put(slab([(-0.27, 0), (0.27, 0), (0.30, 0.20), (0.22, 0.86), (-0.22, 0.86), (-0.30, 0.20)], -0.032, 0.0), 'hull', bev=0.009)
    for i in range(by(3, 6, 8)):
        z = 0.20 + i * 0.52 / (by(3, 6, 8) - 1)
        put(box(0.36, 0.022, 0.045, T(0, 0.012, -z) @ R('X', rad(-24))), 'dark' if i % 2 else 'steel', 'graphite', 0.003 if Q == 2 else 0)
    for x in (-0.16, 0.16):
        put(box(0.026, 0.05, 0.66, T(x, -0.052, -0.42)), 'steel', 'graphite')
        put(rod(0.024, 0.15, T(x, -0.022, 0) @ TOX, by(7, 12, 22)), 'steel', 'polished')


def widder_ruder():
    """Rudder behind the fin: a wedge with a horn balance and a torque tube."""
    put(raw([(0.02, -0.030, 0), (0.02, 0.030, 0), (0.86, 0.020, 0), (0.86, -0.020, 0), (0.02, -0.007, -0.46), (0.02, 0.007, -0.46), (0.98, 0.006, -0.36), (0.98, -0.006, -0.36)],
            [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]), 'hull2', bev=0.005)
    put(raw([(0.86, -0.020, 0.06), (0.86, 0.020, 0.06), (0.96, 0.010, 0.02), (0.96, -0.010, 0.02), (0.86, -0.018, -0.30), (0.86, 0.018, -0.30), (1.0, 0.006, -0.34), (1.0, -0.006, -0.34)],
            [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]), 'steel', 'polished')
    put(rod(0.027, 0.90, T(0.45, 0, 0.0) @ TOX, by(7, 12, 22)), 'steel', 'polished')
    for x in (0.12, 0.44, 0.76) if Q else ():
        put(lathe([(0.026, -0.03), (0.040, -0.03), (0.040, 0.03), (0.026, 0.03)], by(7, 12, 22), T(x, 0, 0) @ TOX, True), 'dark')


def widder_ramme():
    """Ram: four forged teeth over a plough with a bolted cutting edge."""
    for i, x in enumerate((-0.60, -0.21, 0.21, 0.60)):
        d = 0.10 if i in (1, 2) else 0
        pts = [(x * 1.04, 0.86 - abs(x) * 0.2, 3.32), (x, 0.62, 3.52 + d), (x * 0.96, 0.0, 3.66 + d), (x, -0.52, 3.58 + d), (x, -0.80, 3.38)]
        put(tube(pts, 0.052, None, by(6, 10, 18), 0.25), 'steel', 'graphite')
        for y in (0.30, -0.26) if Q else ():
            put(lathe([(0.050, -0.03), (0.070, -0.03), (0.070, 0.03), (0.050, 0.03)], by(7, 12, 22), T(x * 0.97, y, 3.61 + d) @ TOY, True), 'dark')
    put(tube([(-0.70, 0.18, 3.62), (-0.2, 0.20, 3.77), (0.2, 0.20, 3.77), (0.70, 0.18, 3.62)], 0.036), 'steel', 'polished')
    pl = [(-0.62, 3.30), (-0.70, 3.66), (-1.02, 3.96), (-1.16, 3.92), (-1.02, 3.42), (-0.98, 3.20)]
    n = 7
    rows = []
    for i in range(n):
        x = -0.98 + 1.96 * i / (n - 1)
        q = (abs(x) / 0.98) ** 1.6 * 0.30
        rows.append([(x, y, z - q) for y, z in pl])
    put(loft(rows), 'hull2', bev=0.014)
    for i in range(by(5, 9, 9)):
        x = -0.88 + 1.76 * i / (by(5, 9, 9) - 1)
        q = (abs(x) / 0.98) ** 1.6 * 0.30
        put(box(0.13, 0.17, 0.05, T(x, -1.10, 3.95 - q) @ R('X', rad(-18)), (0.6, 0.5)), 'steel', 'polished', 0.006 if Q else 0)
    for s in SIDES:
        put(tube([(s * 0.80, -0.90, 3.25), (s * 0.72, -0.98, 2.6), (s * 0.44, -0.94, 1.9)], 0.045), 'steel', 'graphite')


# ================================================================ Nautil IX
YC, ZC = 0.30, 1.82
WHEEL = 0.60


def scroll(s):
    """middle of the scroll and its radius: s 0 … 1 once round (foot, back, crown, brow), then down the duct to the burners"""
    if s <= 1:
        a, q = s * TAU, 0.86 + 0.22 * s
        return Vector((0, YC - cos(a) * q, ZC - sin(a) * q)), 0.16 + 0.36 * s
    t = min(1, (s - 1) / 0.42)
    a, b, c, d = Vector((0, YC - 1.08, ZC)), Vector((0, YC - 1.08, ZC - 1.25)), Vector((0, 0, 0.15)), Vector((0, 0, -0.95))
    u = 1 - t
    return a * u ** 3 + b * 3 * u * u * t + c * 3 * u * t * t + d * t ** 3, 0.52 + 0.03 * sin(t * math.pi)


def ringed(s0, s1, h, th, n, k, a0=0.0, a1=TAU):
    """piece of the scroll's wall between two stations, `h` over the wall. A part of the way round when a0 … a1 is not a full turn (0 = away from the middle)"""
    full = a1 - a0 > 6.28
    c = n if full else n + 1
    rows = []
    for j in range(k + 1):
        s = s0 + (s1 - s0) * j / k
        p, q = scroll(s)
        t = (scroll(s + 0.004)[0] - scroll(max(0, s - 0.004))[0]).normalized()
        N = Vector((0, -t.z, t.y)) if True else None
        if N.dot(p - Vector((0, YC, ZC))) < 0:
            N = -N
        X = Vector((1, 0, 0))
        at = lambda a, r: p + (N * cos(a) + X * sin(a)) * r
        A = [a0 + (a1 - a0) * i / n for i in range(c)]
        rows.append(([at(a, q + h) for a in A], [at(a, q + h - th) for a in A]))
    if full:
        v, f, m = [], [], len(rows)
        for o, i in rows:
            v += o + i
        for j in range(m - 1):
            for i in range(c):
                e = (i + 1) % c
                f += [(j * 2 * c + i, j * 2 * c + e, (j + 1) * 2 * c + e, (j + 1) * 2 * c + i), (j * 2 * c + c + e, j * 2 * c + c + i, (j + 1) * 2 * c + c + i, (j + 1) * 2 * c + c + e)]
        for j in (0, m - 1):
            f += [(j * 2 * c + i, j * 2 * c + (i + 1) % c, j * 2 * c + c + (i + 1) % c, j * 2 * c + c + i) for i in range(c)]
        return raw(v, f)
    return loft([o + i[::-1] for o, i in rows])


def nautil_motor():
    """Chambers wound round an open wheel, both faces of it bare: the air enters from the flanks, leaves through the duct and burns in eight cans."""
    n = by(12, 24, 40)
    put(snake([scroll(i / by(26, 60, 110) * 1.42)[0] for i in range(by(26, 60, 110) + 1)], lambda t: scroll(t * 1.42)[1] - 0.035, n), 'dark')
    cut = [0.03, 0.10, 0.175, 0.255, 0.34, 0.43, 0.525, 0.625, 0.73, 0.84, 0.955, 1.075, 1.20, 1.32, 1.42]
    for i, (a, b) in enumerate(zip(cut, cut[1:])):
        put(ringed(a + 0.006, b - 0.006, 0.0, 0.03, n, by(2, 4, 8)), 'hull2' if i % 3 == 1 else 'hull', bev=0.007 if Q else 0)
        put(ringed(a - 0.007, a + 0.007, 0.030, 0.05, n, 1), 'copper', 'brass', 0.004 if Q else 0)
        if Q:   # a cast rib on the back of every chamber
            m = (a + b) / 2
            put(ringed(m - 0.006, m + 0.006, 0.014, 0.03, by(8, 12, 22), 1, -1.9, 1.9), 'hull2' if i % 3 != 1 else 'hull', bev=0.003 if Q == 2 else 0)
    X = lambda s, y=YC, z=ZC: T(0, y, z) @ R('Y', s * HALF)
    for s in SIDES:
        # wheel case: a ring of vanes, the bell mouth, a worn lip
        put(lathe([(0.62, 0.10), (0.80, 0.10), (0.80, 0.24), (0.70, 0.33), (0.62, 0.33)], by(18, 40, 72), X(s), True), 'steel', 'graphite', 0.010 if Q else 0)
        k = by(6, 12, 22)
        lip = [(0.63 + 0.12 * (1 - cos(i / k * math.pi)) / 2 * 1.0, 0.30 + 0.24 * sin(i / k * HALF)) for i in range(k + 1)]
        put(lathe(lip + [(0.79, 0.50), (0.76, 0.34)], by(18, 40, 72), X(s), True), 'chrome', 'polished')
        for i in range(by(0, 16, 30)):
            a = i / by(1, 16, 30) * TAU
            bolt(X(s) @ T(cos(a) * 0.745, sin(a) * 0.745, 0.30), 0.013, 0.012, 'chrome', 'polished')
        # bearing on three swept arms in front of the wheel
        for i in range(3):
            a = i / 3 * TAU + 0.5
            m = X(s) @ R('Z', a)
            put(raw([m @ Vector(p) for p in [(0.10, -0.045, 0.30), (0.10, 0.045, 0.30), (0.10, 0.045, 0.39), (0.10, -0.045, 0.39), (0.72, 0.14, 0.36), (0.72, 0.19, 0.36), (0.72, 0.19, 0.42), (0.72, 0.14, 0.42)]],
                    [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]), 'steel', 'graphite', 0.010 if Q else 0)
        put(lathe([(0, 0.26), (0.13, 0.26), (0.15, 0.30), (0.15, 0.40), (0.11, 0.47), (0.05, 0.50), (0, 0.50)], by(12, 24, 44), X(s)), 'copper', 'brass', 0.004)
        # ear: a collar round the back of the mouth that rams the air into the wheel
        k = by(10, 22, 44)
        rows = []
        for i in range(k + 1):
            t = i / k
            a = rad(-38 + 236 * t)
            w = 0.12 + 0.36 * sin(math.pi * min(1, t * 1.12)) ** 0.8
            r0 = 0.80
            q = lambda r, x: (s * x, YC - cos(a) * r, ZC - sin(a) * r)
            rows.append([q(r0, 0.30), q(r0 + 0.02, 0.50), q(r0 + 0.13, 0.50 + w), q(r0 + 0.165, 0.50 + w - 0.02), q(r0 + 0.062, 0.48), q(r0 + 0.045, 0.30)])
        put(loft(rows), 'hull', bev=0.006 if Q else 0)
        for t in by((), (0.2, 0.35, 0.5, 0.65, 0.8), (0.14, 0.26, 0.38, 0.5, 0.62, 0.74, 0.86)):
            a = rad(-38 + 236 * t)
            w = 0.12 + 0.36 * sin(math.pi * min(1, t * 1.12)) ** 0.8
            put(tube([(s * 0.42, YC - cos(a) * 0.86, ZC - sin(a) * 0.86), (s * (0.44 + w * 0.8), YC - cos(a) * 0.945, ZC - sin(a) * 0.945)], 0.016), 'steel', 'polished')
        # stays from the wheel case to the stern
        put(tube([(s * 0.40, 1.02, ZC - 0.47), (s * 0.60, 0.92, 0.3), (s * 0.55, 0.60, -1.2), (s * 0.44, 0.56, -2.15)], 0.045), 'steel', 'graphite')
        put(tube([(s * 0.40, 0.52, ZC - 0.90), (s * 0.60, 0.34, 0.0), (s * 0.60, 0.20, -1.0)], 0.036), 'steel', 'graphite')
        put(tube([(s * 0.30, 1.10, ZC - 0.52), (s * 0.36, 0.98, 0.1), (s * 0.30, 0.66, -0.9), (s * 0.30, 0.62, -1.3)], 0.026), 'copper')
    # brow: a small gear drive with the starter in front of the scroll
    put(box(0.34, 0.26, 0.20, T(0, -0.40, ZC + 1.13) @ R('X', rad(-35))), 'dark', 'graphite', 0.02)
    # eight cans between two manifolds, a cone inside
    flange(0.50, -0.96, 0.07, 0.10, 'steel', 'graphite')
    put(lathe([(0, -2.2), (0.30, -2.2), (0.40, -1.0), (0, -1.0)], by(12, 24, 40)), 'dark')
    for i in range(8):
        a = i / 8 * TAU
        m = R('Z', a) @ T(0, 0.56, -1.62)
        put(lathe([(0, -0.56), (0.07, -0.55), (0.125, -0.40), (0.14, -0.10), (0.14, 0.28), (0.10, 0.44), (0.05, 0.52), (0, 0.52)], by(8, 16, 30), m), 'steel', 'burnt' if i % 2 else 'titan')
        for z in (-0.18, 0.18):
            put(lathe([(0.136, -0.018), (0.156, -0.018), (0.156, 0.018), (0.136, 0.018)], by(8, 16, 30), m @ T(0, 0, z), True), 'steel', 'graphite')
        put(tube([m @ Vector((0, 0.10, 0.30)), m @ Vector((0, 0.17, 0.36)), m @ Vector((0.10, 0.17, 0.52)), m @ Vector((0.10, 0.06, 0.62))], 0.017), 'copper')
    for z, r in ((-1.02, 0.66), (-2.12, 0.62)):
        put(hoop(r, 0.034, T(0, 0, z), by(18, 40, 72), by(5, 8, 14)), 'copper', 'brass')
    # stern: stepped like a shell
    put(lathe([(0.30, -2.16), (0.70, -2.16), (0.70, -2.42), (0.66, -2.46), (0.66, -2.74), (0.62, -2.78), (0.62, -3.02), (0.58, -3.06), (0.58, -3.24), (0.48, -3.24), (0.48, -2.3), (0.30, -2.3)], by(18, 40, 72), None, True), 'steel', 'titan', 0.008 if Q else 0)
    for z, r in ((-2.18, 0.70), (-2.76, 0.65), (-3.20, 0.58)):
        flange(r, z, 0.045, 0.04, 'copper', 'brass')
    for a in range(0, 360, 60):
        put(arc(0.735, a + 4, a + 56, -2.68, -2.26, 0.02), 'hull2' if a % 120 else 'hull', bev=0.005)
    # comb on the back that carries the rudder, two stubs for the elevons
    fin = [(-0.55, 0.58), (-0.95, 1.10), (-1.22, 1.34), (-1.36, 1.38), (-1.36, 0.58)]
    put(plate([(z - 1.30, y) for z, y in fin], 0.05, 0), 'hull', bev=0.012)
    for s in SIDES:
        put(raw([(s * 0.60, -0.035, -2.0), (s * 0.60, 0.035, -2.0), (s * 0.60, 0.035, -2.62), (s * 0.60, -0.035, -2.62), (s * 1.20, -0.015, -2.40), (s * 1.20, 0.015, -2.40), (s * 1.20, 0.018, -2.62), (s * 1.20, -0.018, -2.62)],
                [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]), 'hull', bev=0.007)


def nautil_rad():
    """Double-entry wheel, turns about z: a thin web, swept blades and half blades on both faces."""
    n = by(16, 36, 64)
    put(lathe([(0, -0.24), (0.07, -0.24), (0.10, -0.15), (0.17, -0.055), (0.36, -0.018), (0.585, -0.010), (0.585, 0.010), (0.36, 0.018), (0.17, 0.055), (0.10, 0.15), (0.07, 0.24), (0, 0.24)], n), 'steel', 'polished')
    m, k = by(9, 12, 14), by(3, 6, 12)
    for f in SIDES:
        for i in range(2 * m if Q else m):
            half = Q and i % 2
            a0 = i / (2 * m if Q else m) * TAU + (0.12 if f > 0 else 0)
            r0 = 0.30 if half else 0.115
            rows = []
            for j in range(k + 1):
                t = j / k
                r_ = r0 + (0.585 - r0) * t
                u = (r_ - 0.115) / 0.47
                a = a0 - 0.85 * u ** 1.4
                h = 0.27 * (1 - u) ** 1.1 + 0.075
                w = 0.006 / r_ + 0.001
                lean = (0.42 * (1 - u) ** 2) * (1 if f > 0 else 1)
                rows.append([(cos(a - w) * r_, sin(a - w) * r_, f * 0.008), (cos(a + w) * r_, sin(a + w) * r_, f * 0.008), (cos(a + w + lean) * r_, sin(a + w + lean) * r_, f * h), (cos(a - w + lean) * r_, sin(a - w + lean) * r_, f * h)])
            put(loft(rows, worn=[4 * j + 2 for j in range(k)]), 'steel', 'polished')


def nautil_kuehler():
    """Cooler under the duct: a bank of fins between two headers, on one side of the keel."""
    put(box(0.34, 0.10, 1.9, T(0, -0.72, -0.95)), 'dark', 'graphite', 0.012)
    for z in (-0.30, -0.95, -1.62):
        put(box(0.07, 0.40, 0.07, T(0, -0.56, z), (0.7, 1)), 'steel', 'graphite', 0.010 if Q else 0)
    k = by(9, 24, 52)
    for i in range(k):
        put(box(0.33, 0.44, by(0.02, 0.012, 0.007), T(0, -1.0, -0.08 - i * 1.74 / (k - 1))), 'copper', 'burnt' if i % 4 else 'own')
    for y in (-0.90, -1.10):
        put(rod(0.032, 1.94, T(0, y, -0.95), by(6, 10, 16)), 'steel')
    put(box(0.36, 0.06, 1.94, T(0, -1.24, -0.95), (1.1, 1)), 'copper', 'brass', 0.012)
    for z in (0.03, -1.93):
        put(box(0.36, 0.56, 0.05, T(0, -0.98, z)), 'steel', 'graphite', 0.012)


def chamber(s0, s1):
    """Lid of a chamber, hinged at its leading edge: shell outside, a comb of ribs inside, a sickle cut into its free end."""
    p, q = scroll(s1)
    t = (scroll(s1 + 0.004)[0] - scroll(s1 - 0.004)[0]).normalized()
    N = Vector((0, -t.z, t.y))
    N = N if N.dot(p - Vector((0, YC, ZC))) > 0 else -N
    H = p + N * (q + 0.030)
    start = len(BENCH)
    put(ringed(s0, s1 - 0.004, 0.062, 0.030, by(6, 12, 22), by(4, 8, 14), -1.12, 1.12), 'hull', bev=0.007 if Q else 0)
    put(ringed(s0 + 0.012, s0 + 0.034, 0.072, 0.02, by(6, 12, 22), 1, -1.0, 1.0), 'hull2', bev=0.004 if Q else 0)
    put(ringed(s0 - 0.004, s0 + 0.007, 0.066, 0.044, by(6, 12, 22), 1, -1.14, 1.14), 'copper', 'brass', 0.003 if Q == 2 else 0)
    for i in range(by(2, 4, 5)):
        s = s0 + 0.02 + (s1 - s0 - 0.04) * i / (by(2, 4, 5) - 1)
        put(ringed(s - 0.0035, s + 0.0035, 0.034, 0.022, by(6, 12, 22), 1, -1.05, 1.05), 'steel', 'graphite')
    for a in (-0.7, 0, 0.7) if Q else ():
        put(ringed(s0 + 0.01, s1 - 0.015, 0.034, 0.022, 1, by(4, 8, 14), a - 0.035, a + 0.035), 'steel', 'graphite')
    for x in (-0.16, 0.16):
        put(rod(0.026, 0.18, Matrix.Translation(H + Vector((x, 0, 0))) @ TOX, by(7, 12, 22)), 'steel', 'polished')
    for o, _, _ in BENCH[start:]:
        o.matrix_world = Matrix.Translation(-H) @ o.matrix_world
        o.data.transform(o.matrix_world)
        o.matrix_world = Matrix()
    if Q == 0:
        print('SCHARNIER kammer %.3f..%.3f y %.4f z %.4f' % (s0, s1, H.y, H.z))


def nautil_kammer1():
    chamber(0.150, 0.300)


def nautil_kammer2():
    chamber(0.312, 0.465)


def nautil_kammer3():
    chamber(0.477, 0.640)


def nautil_lenk():
    """Steering flap over the cans: a curved shell with three windows."""
    k = by(3, 8, 14)
    win = [slab([(-0.15, 0.20 + i * 0.24), (0.15, 0.20 + i * 0.24), (0.13, 0.36 + i * 0.24), (-0.13, 0.36 + i * 0.24)], -0.2, 0.2) for i in range(3)] if Q else []
    put(loft([[(sin(a) * 0.74, cos(a) * 0.74 - 0.74 + d, -z) for a, d in [(rad(-26 + 52 * i / k), 0) for i in range(k + 1)] + [(rad(26 - 52 * i / k), -0.03) for i in range(k + 1)]] for z in (0.0, 0.98)]), 'hull2', bev=0.006 if Q else 0, cut=win)
    for x in (-0.24, 0.24):
        put(box(0.03, 0.045, 0.88, T(x, -0.085, -0.47)), 'steel', 'graphite')
    put(rod(0.026, 0.5, T(0, -0.03, 0) @ TOX, by(7, 12, 22)), 'copper', 'brass')


def nautil_ruder():
    """Rudder like the edge of a shell: a sickle, thin behind."""
    k = by(5, 10, 18)
    top = [(0.80 * i / k, 0.40 * (1 - (i / k) ** 2.2) + 0.03) for i in range(k + 1)]
    v = [(x, -0.022 * (1 - x * 0.6), 0) for x, _ in top] + [(x, 0.022 * (1 - x * 0.6), 0) for x, _ in top] + [(x, 0, -b) for x, b in top]
    c = k + 1
    f = [(i, i + 1, c + i + 1, c + i) for i in range(k)] + [(i + 1, i, 2 * c + i, 2 * c + i + 1) for i in range(k)] + [(c + i, c + i + 1, 2 * c + i + 1, 2 * c + i) for i in range(k)] + [(0, c, 2 * c), (k, 2 * c + k, c + k)]
    put(raw(v, f), 'hull2', bev=0.0035 if Q else 0)
    put(rod(0.022, 0.80, T(0.40, 0, 0) @ TOX, by(7, 12, 22)), 'copper', 'brass')


# ================================================================ Kestrel VX-9
def scale(q, th, gap, l0, l1):
    """armour scale: corners a, b behind and c, d in front, seen from outside; it stands `l0` proud behind and `l1` in front, like feathers"""
    P = [Vector(p) for p in q]
    n = (P[2] - P[0]).cross(P[3] - P[1]).normalized()
    m = sum(P, Vector()) / 4
    if n.dot(Vector((m.x, m.y, 0))) < 0:
        n = -n
    I = []
    for i, p in enumerate(P):
        u, w = (P[i - 1] - p).normalized(), (P[(i + 1) % 4] - p).normalized()
        I.append(p + (u + w) * (gap / max(0.3, u.cross(w).length)))
    L = (l0, l0, l1, l1)
    return raw([p + n * (h - th) for p, h in zip(I, L)] + [p + n * h for p, h in zip(I, L)], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]), n, m


def plumage(rows, paint, skip=(), th=0.030, up=0.030, plain=()):
    """hull of scales, every bay slips under the one before it"""
    n = len(rows[0])
    for j in range(len(rows) - 1):
        for i in range(n):
            k = None if (j, i) in skip else paint(j, i)
            if not k:
                continue
            a, b, c, d = rows[j][i], rows[j][(i + 1) % n], rows[j + 1][(i + 1) % n], rows[j + 1][i]
            wide = (Vector(b) - Vector(a)).length
            cuts = 2 if wide > 0.62 else 1   # a broad side carries two scales side by side
            for t in range(cuts):
                q = [Vector(a).lerp(Vector(b), t / cuts), Vector(a).lerp(Vector(b), (t + 1) / cuts), Vector(d).lerp(Vector(c), (t + 1) / cuts), Vector(d).lerp(Vector(c), t / cuts)]
                o, nn, m = scale(q, th, 0.006, up, 0.002)
                put(o, k, bev=0.006, segs=by(1, 1, 2))
                if Q and (j, i) not in plain:   # a stamped rib along the scale, a screw on both sides of it
                    e, f = (q[0] + q[1]) / 2, (q[2] + q[3]) / 2
                    M = Matrix.Translation(e.lerp(f, 0.42) + nn * (up * 0.62)) @ (f - e).to_track_quat('Z', 'Y').to_matrix().to_4x4()
                    side = (q[1] - q[0]).normalized()
                    put(raw([e.lerp(f, u) + side * w + nn * (up * (1 - u) + 0.002 * u + h) for u, w, h in ((0.12, -0.030, 0), (0.12, 0.030, 0), (0.80, 0.008, 0), (0.80, -0.008, 0), (0.14, -0.018, 0.014), (0.14, 0.018, 0.014), (0.78, 0.004, 0.006), (0.78, -0.004, 0.006))],
                            [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]), 'hull2' if k == 'hull' else 'hull')
                    for w in (0.3, 0.7):
                        p = q[0].lerp(q[1], w).lerp(q[3].lerp(q[2], w), 0.12) + nn * (up * 0.9)
                        bolt(Matrix.Translation(p) @ nn.to_track_quat('Z', 'Y').to_matrix().to_4x4(), 0.010, 0.006)


def kestrel_motor():
    """Plumage of steel over shoulders and hips, windows in the flanks, a hooked beak with jaw cylinders, a bare waist, claws."""
    c = by(16, 32, 56)
    S = [octagon(0.88, 0.82, 0, 0.66), octagon(0.98, 0.93, 0.01, 1.05), octagon(1.05, 0.99, 0.02, 1.48), octagon(1.07, 1.0, 0.03, 1.94), octagon(1.04, 0.96, 0.03, 2.32), octagon(0.99, 0.91, 0.03, 2.64)]
    dark = lambda j, i: i in (3, 7) or (j == 0) or (i == 1 and j % 2 == 0)
    gone = [(1, 4), (2, 4), (1, 6), (2, 6)]
    plumage(S, lambda j, i: 'hull2' if dark(j, i) else 'hull', gone, plain=((2, 0), (2, 2), (3, 0), (3, 2)))   # (the plain ones carry the name, podCells3.ts)
    put(lathe([(0.80, 0.62), (0.83, 0.62), (0.89, 1.2), (0.89, 2.60), (0.86, 2.60), (0.86, 1.2), (0.80, 0.74)], c, None, True), 'dark')
    put(lathe([(0.86, 2.56), (0.95, 2.56), (0.95, 2.66), (0.90, 2.70), (0.86, 2.66)], c, None, True), 'steel', 'graphite', 0.006 if Q else 0)
    for k in (0, 1, 3, 4):
        z = S[k][0][2]
        out = [(x * 0.975, y * 0.975) for x, y, _ in S[k]]
        put(frame(out, [(x * 0.86, y * 0.86) for x, y in out], z - 0.026, z + 0.026), 'steel', 'graphite', 0.006 if Q else 0)
    # what the windows in the lower flanks show: a pump, two bottles, feed lines round the duct
    for s in SIDES:
        put(lathe([(0, -0.30), (0.055, -0.29), (0.085, -0.22), (0.085, 0.22), (0.055, 0.29), (0, 0.30)], by(8, 18, 32), T(s * 0.80, -0.56, 1.50)), 'copper', 'brass')
        put(lathe([(0, -0.30), (0.05, -0.29), (0.07, -0.22), (0.07, 0.22), (0.05, 0.29), (0, 0.30)], by(8, 18, 32), T(s * 0.66, -0.72, 1.46)), 'steel', 'titan')
        put(box(0.17, 0.14, 0.24, T(s * 0.90, -0.36, 1.28) @ R('Z', s * 0.5)), 'dark', 'graphite', 0.012 if Q else 0)
        for d, k in ((0.0, 'copper'), (0.055, 'steel')):
            put(tube([(s * (0.93 - d), -0.24 - d, 1.02), (s * (0.95 - d), -0.30 - d, 1.4), (s * (0.93 - d), -0.40 - d, 1.7), (s * (0.95 - d), -0.26 - d, 1.92)], 0.017), k)
    # beak: brow, ridge and cheeks, the hook in dark horn
    jaw = lambda z, w, y0, y1, r: [(w, y0, z), (w * 0.93, y0 + (y1 - y0) * 0.55, z), (w * r, y1, z), (-w * r, y1, z), (-w * 0.93, y0 + (y1 - y0) * 0.55, z), (-w, y0, z)]
    U = [jaw(2.62, 0.97, 0.34, 0.93, 0.46), jaw(2.86, 0.86, 0.33, 0.93, 0.38), jaw(3.10, 0.69, 0.27, 0.86, 0.30), jaw(3.32, 0.50, 0.18, 0.73, 0.26), jaw(3.52, 0.33, 0.06, 0.55, 0.24)]
    put(loft([[(x * 0.95, y * 0.985 + 0.004, z) for x, y, z in q] for q in U]), 'dark')
    armour(U, lambda j, i: 'hull2' if i in (2,) or (i in (1, 3) and j in (0, 3)) else 'hull' if i in (0, 1, 3, 4) else None, 0.026, 0.005, 0.012)
    put(loft([jaw(3.52, 0.345, 0.05, 0.57, 0.24), jaw(3.68, 0.235, -0.06, 0.40, 0.22), jaw(3.81, 0.135, -0.22, 0.18, 0.2), jaw(3.88, 0.060, -0.40, -0.08, 0.2), jaw(3.88, 0.012, -0.55, -0.40, 0.2)]), 'steel', 'graphite', 0.008)
    if Q:
        for s in SIDES:
            put(tube([(s * 0.30, 0.02, 3.55), (s * 0.20, -0.08, 3.70), (s * 0.11, -0.25, 3.82)], 0.011), 'chrome', 'polished')
            put(tube([(s * 0.36, 0.40, 3.40), (s * 0.30, 0.38, 3.52)], 0.030, None, by(5, 8, 14)), 'dark')   # nostril
    low = lambda z, w, y0, y1: [(w, y1, z), (w * 0.86, y0 + (y1 - y0) * 0.3, z), (w * 0.4, y0, z), (-w * 0.4, y0, z), (-w * 0.86, y0 + (y1 - y0) * 0.3, z), (-w, y1, z)]
    L = [low(2.60, 0.95, -0.86, -0.36), low(2.86, 0.80, -0.84, -0.40), low(3.10, 0.58, -0.76, -0.42), low(3.30, 0.34, -0.66, -0.43), low(3.44, 0.10, -0.54, -0.42)]
    put(loft([[(x * 0.96, y, z) for x, y, z in q] for q in L]), 'dark', 'own')
    armour(L, lambda j, i: 'hull2' if i == 2 or j == 3 else 'hull' if i != 5 else None, 0.024, 0.005, 0.010)
    for s in SIDES:
        for i in range(by(4, 7, 8)):   # teeth along both edges
            t = i / (by(4, 7, 8) - 1)
            x, y, z = (0.93 - 0.52 * t) * s, 0.33 - 0.22 * t ** 1.4, 2.70 + 0.70 * t
            put(raw([(x, y, z - 0.055), (x, y, z + 0.055), (x - s * 0.05, y, z), (x - s * 0.012, y - 0.15, z + 0.045)], [(0, 1, 2), (0, 3, 1), (1, 3, 2), (2, 3, 0)]), 'steel', 'titan')
            if i % 2 == 0:
                x, z = (0.88 - 0.55 * t) * s, 2.70 + 0.60 * t
                put(raw([(x, -0.40, z - 0.045), (x, -0.40, z + 0.045), (x - s * 0.045, -0.40, z), (x - s * 0.02, -0.30, z + 0.03)], [(0, 1, 2), (0, 3, 1), (1, 3, 2), (2, 3, 0)]), 'steel', 'titan')
        # brow over a narrow lit eye
        put(raw([(s * 1.02, 0.80, 2.50), (s * 0.80, 0.96, 2.52), (s * 0.55, 0.90, 3.12), (s * 0.80, 0.63, 3.12), (s * 0.97, 0.70, 2.50), (s * 0.80, 0.86, 2.52), (s * 0.53, 0.82, 3.10), (s * 0.76, 0.575, 3.10)],
                [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]), 'hull2', bev=0.012)
        eye = [Vector((s * 0.935, 0.60, 2.72)), Vector((s * 0.945, 0.66, 2.70)), Vector((s * 0.800, 0.585, 3.04)), Vector((s * 0.795, 0.545, 3.04))]
        put(raw(eye + [p + Vector((s * 0.022, 0.004, 0.008)) for p in eye], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]), 'glow')
        # jaw cylinders
        a, b = Vector((s * 1.0, 0.10, 2.40)), Vector((s * 0.80, -0.48, 2.98))
        m = Matrix.Translation(a) @ (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4()
        l = (b - a).length
        put(lathe([(0, 0), (0.048, 0), (0.048, l * 0.56), (0.030, l * 0.60), (0, l * 0.60)], by(8, 16, 28), m), 'dark', 'graphite', 0.004 if Q else 0)
        put(rod(0.021, l * 0.5, m @ T(0, 0, l * 0.75), by(6, 12, 22)), 'chrome', 'polished')
        for p in (a, b):
            put(rod(0.045, 0.10, Matrix.Translation(p) @ TOX, by(7, 14, 24)), 'steel', 'graphite')
        # crest: blades swept back beside the spine
        for i in range(4):
            z, h = 2.36 - i * 0.40, 0.23 - i * 0.022
            put(raw([(s * 0.50, 0.92, z), (s * 0.44, 0.95, z), (s * 0.44, 0.97, z - 0.36), (s * 0.50, 0.94, z - 0.36), (s * 0.475, 0.97 + h, z - 0.50), (s * 0.465, 0.97 + h, z - 0.50), (s * 0.465, 0.97 + h, z - 0.52), (s * 0.475, 0.97 + h, z - 0.52)],
                    [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]), 'hull2', bev=0.004 if Q else 0)
    # waist: four longerons with braces, stator rings, burner lines. The wheels between them turn (podCells3.ts)
    P = lambda a, r, z: Vector((sin(rad(a)) * r, cos(rad(a)) * r, z))
    ang = (28, 152, 208, 332)
    for i, a in enumerate(ang):
        p, q = P(a, 0.80, 0.70), P(a, 0.76, -1.20)
        m = Matrix.Translation((p + q) / 2) @ (p - q).to_track_quat('Z', 'Y').to_matrix().to_4x4()
        put(box(0.10, 0.12, (p - q).length, m), 'steel', 'graphite', 0.014 if Q else 0)
        b = ang[(i + 1) % 4]
        if i in (0, 2):
            for j in range(3):
                put(tube([P(a, 0.78, 0.62 - j * 0.60), P(b, 0.78, 0.02 - j * 0.60)], 0.020), 'steel')
    for z, q in ((0.02, 0.70), (-0.60, 0.64), (0.60, 0.74), (-1.14, 0.62)):
        put(lathe([(q - 0.035, z - 0.03), (q + 0.03, z - 0.03), (q + 0.03, z + 0.03), (q - 0.035, z + 0.03)], c, None, True), 'steel', 'burnt', 0.005 if Q else 0)
        for a in ang:
            put(box(0.05, 0.13, 0.05, R('Z', -rad(a)) @ T(0, q + 0.06, z)), 'dark', 'graphite')
    for k, a in enumerate((60, 90, 120, 240, 270, 300)):
        q = 0.72
        put(tube([P(a, 0.80, 0.68), P(a, q + 0.04, 0.45), P(a + 9, q, -0.10), P(a, q, -0.70), P(a, 0.72, -1.22)], 0.021), 'copper', 'own' if k % 2 else 'brass')
    put(lathe([(0.10, -1.2), (0.16, -1.2), (0.13, 0.7), (0.10, 0.7)], by(10, 18, 30), None, True), 'chrome', 'polished')
    put(lathe([(0.12, 0.60), (0.80, 0.60), (0.80, 0.66), (0.12, 0.66)], c, None, True), 'dark')
    # hips and stern
    H_ = [octagon(0.88, 0.79, 0, -2.56), octagon(0.96, 0.86, 0.01, -2.20), octagon(0.98, 0.88, 0.01, -1.84), octagon(0.92, 0.83, 0.0, -1.50), octagon(0.83, 0.75, 0.0, -1.20)]
    plumage(H_, lambda j, i: 'hull2' if i in (3, 7) or j == 3 or (i == 1 and j == 1) else 'hull', [(1, 4), (1, 6), (2, 4), (2, 6)])
    put(lathe([(0.12, -1.30), (0.70, -1.30), (0.76, -1.5), (0.80, -2.5), (0.80, -3.36), (0.70, -3.36), (0.70, -1.7), (0.12, -1.42)], c, None, True), 'dark')
    for s in SIDES:
        put(lathe([(0, -0.24), (0.05, -0.23), (0.075, -0.16), (0.075, 0.16), (0.05, 0.23), (0, 0.24)], by(8, 18, 32), T(s * 0.76, -0.50, -1.86)), 'copper', 'brass')
        put(tube([(s * 0.86, -0.22, -1.54), (s * 0.88, -0.30, -1.8), (s * 0.84, -0.36, -2.18)], 0.020), 'copper')
    put(lathe([(0.80, -3.30), (0.86, -3.30), (0.90, -2.56), (0.80, -2.56)], c, None, True), 'steel', 'burnt', 0.006 if Q else 0)
    for z, q in ((-2.64, 0.885), (-2.96, 0.872), (-3.30, 0.86)):
        flange(q, z, 0.045, 0.04)
    for i in range(by(6, 16, 16)):   # cylinders of the nozzle
        m = R('Z', i / by(6, 16, 16) * TAU)
        put(rod(0.026, 0.24, m @ T(0, 0.935, -2.80), by(6, 10, 18)), 'dark', 'graphite')
        put(rod(0.013, 0.16, m @ T(0, 0.935, -3.02), by(5, 8, 14)), 'chrome', 'polished')
    # claws: three talons under the hips on a forged foot
    put(box(0.56, 0.12, 0.46, T(0, -0.86, -1.72), (1.1, 1.1)), 'steel', 'graphite', 0.02)
    for x in (-0.24, 0, 0.24):
        q = [(x, -0.86, -1.62), (x * 1.25, -1.10, -1.34), (x * 1.5, -1.20, -0.98), (x * 1.55, -1.14, -0.62), (x * 1.5, -1.02, -0.42)]
        k = by(8, 16, 30)
        path = [sum((Vector(q[j]) * math.comb(4, j) * (i / k) ** j * (1 - i / k) ** (4 - j) for j in range(5)), Vector()) for i in range(k + 1)]
        put(snake(path, lambda t: 0.075 * (1 - t) ** 0.7 + 0.006, by(6, 10, 18)), 'steel', 'graphite')
        put(lathe([(0.05, -0.04), (0.10, -0.04), (0.10, 0.04), (0.05, 0.04)], by(7, 14, 24), Matrix.Translation(path[1]) @ (path[2] - path[0]).to_track_quat('Z', 'Y').to_matrix().to_4x4(), True), 'dark', 'graphite')
    # tail fins on the hips
    for s in SIDES:
        M = R('Z', -s * rad(36)) @ T(0, 0.80, -1.50)
        put(raw([M @ Vector(p) for p in [(-0.045, 0, 0.12), (0.045, 0, 0.12), (0.045, 0, -0.72), (-0.045, 0, -0.72), (-0.010, 0.74, -0.52), (0.010, 0.74, -0.52), (0.020, 0.74, -0.74), (-0.020, 0.74, -0.74)]],
                [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]), 'hull2', bev=0.007)
        put(box(0.15, 0.06, 0.92, M @ T(0, 0.02, -0.30)), 'steel', 'graphite', 0.010 if Q else 0)


def kestrel_kieme():
    """Gill on the shoulder: an angular scoop with three blades (right flank)."""
    R_ = [(0.0, 0.0), (0.0, 0.0)]
    for y0, y1 in ((-0.26, 0.26),):
        put(loft([[(1.07, y0, z), (1.07 + d, y0 + 0.03, z), (1.07 + d, y1 - 0.05, z), (1.07, y1, z), (1.0, y1, z), (1.0, y0, z)] for z, d in ((0.98, 0.012), (1.5, 0.15), (1.86, 0.235))]), 'hull', bev=0.010)
    put(frame([(1.05, -0.245), (1.315, -0.215), (1.315, 0.195), (1.05, 0.245)], [(1.08, -0.205), (1.285, -0.18), (1.285, 0.16), (1.08, 0.205)], 1.84, 1.92), 'steel', 'polished', 0.006 if Q else 0)
    put(prism([(1.08, -0.21), (1.29, -0.185), (1.29, 0.165), (1.08, 0.21)], 1.862, 1.868), 'dark')
    for y in (-0.10, 0.0, 0.10):
        put(box(0.23, 0.014, 0.10, T(1.18, y, 1.86)), 'steel', 'graphite')


def pinion(l, w):
    """Pinion: a bent shaft, a vane on both sides of it cut along the barbs, a dark tip, a comb of ribs below."""
    k = by(5, 10, 20)
    side = lambda t: w * (0.50 + 0.50 * sin(math.pi * min(1, 0.16 + t * 0.62)) ** 0.7) * (1 - max(0, (t - 0.70) / 0.30) ** 2.1) + 0.006
    bow = lambda t: 0.16 * w * t * t * l / 2      # it sweeps outwards …
    sag = lambda t: -0.055 * l * t * t            # … and follows the hips
    def vane(t0, t1, n, y0, y1, grow=1.0, e0=-0.40, e1=0.60):
        T_ = [t0 + (t1 - t0) * i / n for i in range(n + 1)]
        return loft([[(bow(t) + side(t) * e0 * grow, sag(t) + y0, -t * l), (bow(t) + side(t) * e1 * grow, sag(t) + y0, -t * l), (bow(t) + side(t) * e1 * grow, sag(t) + y1, -t * l), (bow(t) + side(t) * e0 * grow, sag(t) + y1, -t * l)] for t in T_])
    slots = []
    for i in range(by(0, 5, 7)):
        b = 0.22 + 0.44 * i / (by(1, 5, 7) - 1)
        for s, q in ((-1, 0.40), (1, 0.60)):
            e = side(b) * q
            slots.append(slab([(bow(b) + s * e * 0.40, b * l), (bow(b) + s * e * 1.4, b * l + e * 0.9), (bow(b) + s * e * 1.4, b * l + e * 0.9 + 0.022), (bow(b) + s * e * 0.40, b * l + 0.026)], -0.3, 0.3))
    put(vane(0.0, 0.76, k, -0.022, 0.0), 'hull', bev=0.005 if Q else 0, cut=slots)
    put(vane(0.745, 1.0, by(3, 6, 10), -0.027, 0.007, 1.03), 'hull2', bev=0.005 if Q else 0)
    put(vane(0.05, 0.30, by(2, 3, 6), 0.0, 0.014, 0.62), 'hull2', bev=0.004 if Q else 0)
    put(loft([[(bow(t) - 0.030 * (1 - 0.8 * t), sag(t) + 0.002, -t * l), (bow(t), sag(t) + 0.040 * (1 - 0.7 * t), -t * l), (bow(t) + 0.030 * (1 - 0.8 * t), sag(t) + 0.002, -t * l), (bow(t), sag(t) - 0.048 * (1 - 0.7 * t), -t * l)] for t in (0, 0.2, 0.4, 0.6, 0.8, 0.97)]), 'steel', 'titan')
    for i in range(by(2, 5, 8)):
        t = 0.10 + 0.60 * i / (by(2, 5, 8) - 1)
        put(box(side(t) * 0.90, 0.018, 0.022, T(bow(t) + side(t) * 0.10, sag(t) - 0.031, -t * l)), 'steel', 'graphite')
    put(rod(0.040, 0.24, T(0, -0.012, 0) @ TOX, by(7, 12, 22)), 'steel', 'graphite')
    put(box(0.13, 0.06, 0.18, T(0, 0.004, -0.07), (0.7, 0.8)), 'steel', 'graphite', 0.010 if Q else 0)


def kestrel_feder1():
    pinion(2.14, 0.56)


def kestrel_feder2():
    pinion(1.86, 0.52)


def kestrel_canard():
    """All-moving canard: a swept blade on a trunnion."""
    put(raw([(0.02, -0.032, 0.16), (0.02, 0.032, 0.16), (0.02, 0.026, -0.26), (0.02, -0.026, -0.26), (0.48, -0.010, -0.14), (0.48, 0.010, -0.14), (0.48, 0.008, -0.36), (0.48, -0.008, -0.36)],
            [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]), 'hull2', bev=0.006)
    put(lathe([(0, -0.02), (0.085, -0.02), (0.085, 0.02), (0.05, 0.045), (0, 0.045)], by(9, 18, 32), TOX), 'steel', 'polished', 0.004 if Q else 0)


def kestrel_ruder():
    put(raw([(0.03, -0.024, 0), (0.03, 0.024, 0), (0.74, 0.016, 0), (0.74, -0.016, 0), (0.03, -0.006, -0.40), (0.03, 0.006, -0.40), (0.90, 0.005, -0.34), (0.90, -0.005, -0.34)],
            [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]), 'hull', bev=0.005)
    put(rod(0.023, 0.76, T(0.38, 0, 0) @ TOX, by(7, 12, 22)), 'steel', 'polished')


# ================================================================ Helix Q-7
HZ0, HZ1, WIND = -2.10, 3.30, 1.12


def coil(z):
    """angle of the first spar at a station, degrees from the top towards +x"""
    return 90 + 360 * WIND * (HZ1 - z) / (HZ1 - HZ0)


def strand(a0, z0, z1, w, r0, r1, k):
    """beam wound round the axis: `w` degrees wide, from radius r0 to r1"""
    rows = []
    for i in range(k + 1):
        z = z0 + (z1 - z0) * i / k
        a = rad(coil(z) + a0)
        d = rad(w / 2)
        rows.append([(sin(a - d) * r0, cos(a - d) * r0, z), (sin(a - d) * r1, cos(a - d) * r1, z), (sin(a) * (r1 + 0.012), cos(a) * (r1 + 0.012), z), (sin(a + d) * r1, cos(a + d) * r1, z), (sin(a + d) * r0, cos(a + d) * r0, z)])
    return loft(rows)


def helix_motor():
    """Two spars wound round a bare shaft. Between them five wheels turn free, every bearing hangs on two swept arms."""
    c = by(16, 32, 56)
    for a0 in (0, 180):
        put(strand(a0, HZ0 - 0.05, HZ1 + 0.05, 13, 0.855, 0.915, by(24, 60, 120)), 'steel', 'graphite', 0.008 if Q else 0)
        m = 9
        for i in range(m):
            z0, z1 = HZ0 + (HZ1 - HZ0) * i / m + 0.012, HZ0 + (HZ1 - HZ0) * (i + 1) / m - 0.012
            put(strand(a0, z0, z1, 19, 0.918, 0.962, by(3, 7, 14)), 'hull2' if (i + (a0 > 0)) % 3 == 0 else 'hull', bev=0.007 if Q else 0)
        for d, r, k in ((-11.5, 0.026, 'copper'), (11.5, 0.020, 'chrome')):
            put(snake([(sin(rad(coil(z) + a0 + d)) * 0.93, cos(rad(coil(z) + a0 + d)) * 0.93, z) for z in (HZ0 + (HZ1 - HZ0) * i / by(20, 48, 100) for i in range(by(20, 48, 100) + 1))], lambda t, r=r: r, by(5, 7, 12)), k)
    # bearings: a housing on the shaft, two arms swept like propeller blades, a wound coil
    for i, z in enumerate((2.18, 1.08, -0.02, -1.12)):
        put(lathe([(0.075, -0.11), (0.15, -0.11), (0.19, -0.05), (0.19, 0.05), (0.15, 0.11), (0.075, 0.11)], by(12, 24, 40), T(0, 0, z), True), 'steel', 'graphite', 0.006 if Q else 0)
        put(hoop(0.205, 0.024, T(0, 0, z + 0.035), by(12, 26, 44), by(5, 7, 12)), 'copper')
        put(hoop(0.205, 0.024, T(0, 0, z - 0.035), by(12, 26, 44), by(5, 7, 12)), 'copper', 'burnt')
        for a0 in (0, 180):
            a = coil(z) + a0
            rows = []
            for j in range(by(3, 6, 12) + 1):
                t = j / by(3, 6, 12)
                r, b = 0.16 + 0.73 * t, rad(a - 34 * (1 - t) ** 1.6)
                w, h = 0.085 - 0.03 * sin(t * math.pi), 0.030
                e, u = Vector((sin(b), cos(b), 0)), Vector((cos(b), -sin(b), 0))
                rows.append([e * r + u * h + Vector((0, 0, z + w * 0.2)), e * r + Vector((0, 0, z + w)), e * r - u * h + Vector((0, 0, z + w * 0.2)), e * r + Vector((0, 0, z - w))])
            put(loft(rows), 'steel', 'titan', 0.004 if Q else 0)
        put(hoop(0.895, 0.016, T(0, 0, z), by(20, 44, 80), by(4, 6, 10)), 'steel')
    # mouth: a ring held off by three legs, a blade edge
    put(lathe([(0.66, 3.96), (0.70, 3.88), (0.80, 3.86), (0.84, 3.96), (0.82, 4.16), (0.74, 4.32), (0.68, 4.20)], by(20, 44, 80), None, True), 'hull', bev=0.006 if Q else 0)
    put(lathe([(0.735, 4.26), (0.765, 4.24), (0.752, 4.345)], by(20, 44, 80), None, True), 'steel', 'polished')
    put(lathe([(0.84, 3.34), (0.93, 3.34), (0.95, 3.26), (0.93, 3.18), (0.84, 3.18)], by(20, 44, 80), None, True), 'steel', 'graphite', 0.006 if Q else 0)
    for i in range(3):
        a = rad(i * 120 + 30)
        e, u = Vector((sin(a), cos(a), 0)), Vector((cos(a), -sin(a), 0))
        put(loft([[e * r + u * w + Vector((0, 0, z)), e * (r + h) + Vector((0, 0, z)), e * r - u * w + Vector((0, 0, z)), e * (r - h) + Vector((0, 0, z))] for r, w, h, z in ((0.90, 0.10, 0.03, 3.26), (0.90, 0.07, 0.035, 3.58), (0.80, 0.09, 0.03, 3.92))]), 'hull2', bev=0.006 if Q else 0)
    # three lances ahead of the mouth
    for i in range(3):
        a = rad(i * 120 + 90)
        put(snake([(sin(a) * r, cos(a) * r, z) for r, z in ((0.80, 3.98), (0.84, 4.24), (0.80, 4.5), (0.72, 4.72))], lambda t: 0.030 * (1 - t) + 0.004, by(5, 8, 14)), 'steel', 'polished')
    # stern: the coil round the burner, cooling discs, a waisted barrel
    put(lathe([(0.10, HZ0 + 0.02), (0.86, HZ0 + 0.02), (0.92, HZ0 - 0.04), (0.90, HZ0 - 0.12), (0.60, HZ0 - 0.26), (0.10, HZ0 - 0.26)], c, None, True), 'steel', 'graphite', 0.008 if Q else 0)
    put(lathe([(0.40, -2.3), (0.56, -2.3), (0.50, -2.9), (0.56, -3.4), (0.52, -4.24), (0.42, -4.24), (0.42, -2.5)], c, None, True), 'steel', 'titan')
    for i in range(by(5, 9, 14)):
        z = -2.44 - i * 0.62 / (by(5, 9, 14) - 1)
        put(lathe([(0.48, -0.008), (0.70 - 0.05 * sin(i), -0.008), (0.70 - 0.05 * sin(i), 0.008), (0.48, 0.008)], c, T(0, 0, z), True), 'steel', 'burnt' if i % 2 else 'own')
    for a in range(0, 360, 120):
        k = by(16, 34, 70)
        put(snake([(sin(rad(a + 300 * i / k)) * 0.60, cos(rad(a + 300 * i / k)) * 0.60, -3.16 - 0.94 * i / k) for i in range(k + 1)], lambda t: 0.036, by(5, 8, 14)), 'copper', 'burnt' if a else 'own')
    for z, r in ((-3.10, 0.54), (-4.16, 0.53)):
        flange(r, z, 0.05, 0.05)
    # cross of fins; rudders behind the upper and the lower, elevons behind the others
    for a, h in ((0, 0.70), (180, 0.52), (90, 0.56), (270, 0.56)):
        M = R('Z', -rad(a)) @ T(0, 0.56, -2.62)
        put(raw([M @ Vector(p) for p in [(-0.035, 0, 0.06), (0.035, 0, 0.06), (0.035, 0, -0.60), (-0.035, 0, -0.60), (-0.010, h, -0.34), (0.010, h, -0.34), (0.017, h, -0.60), (-0.017, h, -0.60)]],
                [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]), 'hull' if a % 180 == 0 else 'hull2', bev=0.006)


def helix_blatt():
    """Leaf of the stair: an open frame with slanting bars, so the wheel stays in sight."""
    w, l = 0.35, 0.93
    O = [(-w, 0), (w, 0), (w * 1.04, 0.12), (w * 0.80, l - 0.12), (w * 0.35, l), (-w * 0.80, l - 0.05), (-w * 1.04, 0.10)]
    c = Vector((sum(p[0] for p in O) / 7, sum(p[1] for p in O) / 7))
    I = [tuple(Vector(p).lerp(c, 0.20)) for p in O]
    n = len(O)
    bend = lambda x: 0.92 * (cos(x / 0.92) - 1)
    v = [(x, bend(x) + h, -b) for h in (0.0, -0.034) for x, b in O] + [(x, bend(x) + h, -b) for h in (0.0, -0.034) for x, b in I]
    f = []
    for i in range(n):
        j = (i + 1) % n
        f += [(i, j, 2 * n + j, 2 * n + i), (n + j, n + i, 3 * n + i, 3 * n + j), (j, i, n + i, n + j), (2 * n + i, 2 * n + j, 3 * n + j, 3 * n + i)]
    put(raw(v, f), 'hull', bev=0.007 if Q else 0)
    for i in range(4):
        b = 0.16 + i * 0.155
        put(box(0.52 - i * 0.03, 0.020, 0.045, T(0, bend(0.12) - 0.012, -b) @ R('Y', rad(16)) @ R('X', rad(-28))), 'hull2' if i % 2 else 'steel', 'own' if i % 2 else 'titan', 0.004 if Q else 0)
    for x in (-0.20, 0.20):
        put(box(0.024, 0.035, 0.64, T(x, bend(x) - 0.045, -0.40)), 'steel', 'graphite')
        put(rod(0.024, 0.14, T(x, bend(x) - 0.018, 0) @ TOX, by(7, 12, 22)), 'copper', 'brass')


def helix_ruder():
    put(raw([(0.02, -0.018, 0), (0.02, 0.018, 0), (0.68, 0.012, 0), (0.68, -0.012, 0), (0.02, -0.005, -0.34), (0.02, 0.005, -0.34), (0.80, 0.004, -0.26), (0.80, -0.004, -0.26)],
            [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]), 'hull2', bev=0.004)
    put(rod(0.019, 0.70, T(0.35, 0, 0) @ TOX, by(7, 12, 22)), 'copper', 'brass')


# ================================================================ sterns of the four gondolas (rear plane of the tub: z = 0, they stand out behind it)
def widder_heck():
    """Two cooling fans behind a guard in a cast frame, upright stacks on the corners, a small curled horn on both sides."""
    O = Opening(0.70, 0.36, 0.36, 4.2)
    c = by(24, 44, 80)
    put(frame(O.line(-0.015, c), O.line(0.075, c), -0.13, 0.03), 'steel', 'graphite', 0.014)
    put(prism(O.line(0.07, c), -0.012, 0.0), 'dark')
    for s in SIDES:
        F = T(s * 0.32, 0.0, -0.06)
        put(lathe([(0.225, -0.05), (0.262, -0.05), (0.262, 0.05), (0.225, 0.05)], by(14, 30, 52), F, True), 'steel', 'graphite', 0.005 if Q else 0)
        for i in range(by(6, 9, 9)):
            put(blade(0.05, 0.222, (0.09, 0.12), (0.9, 1.2), 0.10, F @ R('Z', i / by(6, 9, 9) * TAU)), 'copper', 'brass')
        put(lathe([(0, -0.045), (0.055, -0.035), (0.062, 0.03), (0, 0.03)], by(8, 18, 32), F), 'dark', 'graphite')
        for q in by((0.15,), (0.10, 0.165), (0.085, 0.13, 0.175)):
            put(hoop(q, 0.007, F @ T(0, 0, -0.062), by(12, 28, 48), by(4, 6, 10)), 'chrome')
        for i in range(4):
            put(rod(0.007, 0.46, F @ T(0, 0, -0.066) @ R('Z', i * math.pi / 4) @ TOX, 5), 'chrome')
        # stack: out of the frame, up, a flap on its mouth
        pts = [(s * 0.62, 0.18, -0.06), (s * 0.70, 0.22, -0.18), (s * 0.70, 0.60, -0.20), (s * 0.72, 0.86, -0.26)]
        put(tube(pts, 0.062, None, by(7, 12, 20), 0.12), 'steel', 'burnt')
        mouth(pts[-1], Vector(pts[-1]) - Vector(pts[-2]), 0.062)
        put(lathe([(0.066, -0.17), (0.092, -0.17), (0.092, 0.17), (0.066, 0.17)], by(8, 16, 28), T(s * 0.70, 0.45, -0.19) @ TOY, True), 'hull2', bev=0.005 if Q else 0)
        for i in range(by(0, 4, 5)):
            put(box(0.03, 0.045, 0.012, T(s * 0.70, 0.33 + i * 0.065, -0.284)), 'dark')
        k = by(14, 32, 64)
        path = []
        for i in range(k + 1):
            t = i / k
            a, q = rad(60 + 330 * t), 0.21 - 0.115 * t
            path.append((s * (0.74 + 0.24 * t), -0.10 + sin(a) * q, -0.16 + cos(a) * q))
        put(snake(path, lambda t: (0.066 * (1 - t) ** 0.7 + 0.010) * (1 + (0.07 * abs(sin(t * 40)) if Q else 0)), by(6, 10, 18)), 'steel', 'titan')


def nautil_heck():
    """The shell itself: a spiral of chambers over the stern, a small nozzle in its eye."""
    m = by(9, 15, 19)
    turns = 2.05
    P = lambda t: Vector((cos(-t * turns * TAU + 0.5) * (0.075 + 0.285 * t ** 1.35), sin(-t * turns * TAU + 0.5) * (0.075 + 0.285 * t ** 1.35) + 0.01, -0.03 - 0.075 * t))
    q = lambda t: 0.020 + 0.098 * t ** 1.15
    put(snake([P(i / by(30, 70, 140)) for i in range(by(30, 70, 140) + 1)], lambda t: q(t) - 0.006, by(7, 12, 20)), 'dark')
    for i in range(m):
        t0, t1 = (i / m) ** 0.85, ((i + 1) / m) ** 0.85
        g, k = 0.05 * (t1 - t0), by(3, 5, 9)
        put(snake([P(t0 + g + (t1 - t0 - 2 * g) * j / k) for j in range(k + 1)], lambda u, a=t0, b=t1: q(a + (b - a) * u), by(7, 12, 20)), 'hull2' if i % 2 else 'hull', bev=0.003 if Q else 0)
        if Q:
            d = (P(t1 + 0.002) - P(t1 - 0.002)).normalized()
            put(hoop(q(t1) + 0.002, 0.007, Matrix.Translation(P(t1)) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4(), by(8, 16, 26), by(4, 6, 10)), 'copper', 'brass')
    E_ = P(1.0)
    d = (P(1.0) - P(0.99)).normalized()
    mouth(E_, d, q(1.0), 'copper', 'brass')
    put(lathe([(0, -0.15), (0.030, -0.15), (0.044, -0.13), (0.050, -0.02), (0, -0.02)], by(8, 18, 30), T(0, 0.01, 0)), 'copper', 'brass', 0.003 if Q else 0)
    put(lathe([(0, -0.158), (0.026, -0.158), (0.026, -0.148), (0, -0.148)], by(8, 18, 30), T(0, 0.01, 0)), 'glow')
    for s in SIDES:   # two stays that hold it
        put(tube([(s * 0.44, -0.20, 0.02), (s * 0.40, -0.26, -0.10), (s * 0.20, -0.30, -0.12)], 0.022), 'steel', 'graphite')


def helix_heck():
    """Tail spike: two strands wound round a spindle, thinner to the end, a ring where they meet."""
    O = Opening(0.246, 0.245, 0.184, 4)
    c = by(20, 36, 64)
    put(frame(O.line(-0.012, c), O.line(0.05, c), -0.05, 0.03), 'steel', 'graphite', 0.010)
    put(lathe([(0, -1.02), (0.012, -0.98), (0.030, -0.5), (0.055, -0.06), (0.12, 0.0), (0, 0.0)], by(8, 16, 28), T(0, 0.03, 0)), 'chrome', 'polished')
    k = by(18, 44, 90)
    for a0 in (0, math.pi):
        W = lambda t: (0.165 * (1 - t) ** 0.8 + 0.018, a0 + t * 1.75 * TAU, -0.03 - 0.92 * t)
        rows = []
        for i in range(k + 1):
            t = i / k
            q, a, z = W(t)
            w, h = 0.30 * (1 - 0.5 * t), 0.030 * (1 - 0.6 * t) + 0.006
            rows.append([(cos(a - w) * q, sin(a - w) * q + 0.03, z), (cos(a + w) * q, sin(a + w) * q + 0.03, z), (cos(a + w) * (q + h), sin(a + w) * (q + h) + 0.03, z), (cos(a - w) * (q + h), sin(a - w) * (q + h) + 0.03, z)])
        put(loft(rows), 'hull' if a0 == 0 else 'hull2', bev=0.004 if Q else 0)
        put(snake([(cos(a + 0.45) * (q + 0.022), sin(a + 0.45) * (q + 0.022) + 0.03, z) for q, a, z in (W(i / k) for i in range(k + 1))], lambda t: 0.009, by(4, 6, 10)), 'copper')
    for z, q in ((-0.30, 0.150), (-0.62, 0.092)):
        put(lathe([(q - 0.012, z - 0.016), (q + 0.012, z - 0.016), (q + 0.012, z + 0.016), (q - 0.012, z + 0.016)], by(14, 30, 52), T(0, 0.03, 0), True), 'steel', 'titan', 0.003 if Q else 0)
        put(box(2 * q, 0.012, 0.02, T(0, 0.03, z)), 'steel', 'titan')
    put(lathe([(0.030, -0.99), (0.046, -0.99), (0.046, -0.95), (0.030, -0.95)], by(10, 20, 36), T(0, 0.03, 0), True), 'copper', 'brass')


def kestrel_heck():
    """Tail of the hawk: seven steel feathers fanned out over the two jets, the middle ones longest, a hinge bar in front of them."""
    k = by(3, 6, 11)
    order = [3, -3, 2, -2, 1, -1, 0]
    for n_, i in enumerate(order):
        a, l, w = rad(i * 12.5), 1.24 - 0.06 * abs(i) ** 1.35, 0.30
        M = T(i * 0.115, 0.335 - 0.016 * abs(i) + 0.007 * n_, 0.06) @ R('Y', a) @ R('X', rad(5))
        side = lambda t: w * (0.40 + 0.60 * min(1, t * 1.5) ** 0.8) / 2 * (1 - max(0, (t - 0.80) / 0.20) ** 2.4) + 0.004
        def vane(t0, t1, n, y0, y1, g=1.0):
            return loft([[(-side(t) * g, y0, -t * l), (side(t) * g, y0, -t * l), (side(t) * g, y1, -t * l), (-side(t) * g, y1, -t * l)] for t in (t0 + (t1 - t0) * j / n for j in range(n + 1))], M)
        put(vane(0.0, 0.68, k, -0.012, 0.0), 'hull', bev=0.003 if Q else 0)
        put(vane(0.67, 0.80, 1, -0.015, 0.004, 1.02), 'hull2', bev=0.003 if Q else 0)
        put(vane(0.79, 1.0, by(2, 4, 8), -0.012, 0.001), 'hull' if i % 2 else 'hull2', bev=0.003 if Q else 0)
        put(vane(0.10, 0.26, 1, 0.0, 0.010, 0.60), 'hull2', bev=0.003 if Q == 2 else 0)
        put(loft([[(-0.016 * (1 - 0.7 * t), 0.0, -t * l), (0, 0.024 * (1 - 0.6 * t), -t * l), (0.016 * (1 - 0.7 * t), 0.0, -t * l), (0, -0.028 * (1 - 0.6 * t), -t * l)] for t in (0, 0.5, 0.96)], M), 'steel', 'titan')
    put(rod(0.034, 0.92, T(0, 0.315, 0.05) @ TOX, by(7, 14, 24)), 'steel', 'graphite')
    for s in SIDES:
        put(box(0.07, 0.12, 0.16, T(s * 0.40, 0.27, 0.05)), 'steel', 'graphite', 0.010 if Q else 0)
        put(tube([(s * 0.20, 0.22, -0.02), (s * 0.22, 0.30, -0.26)], 0.020), 'chrome', 'polished')


PARTS = {f.__name__: f for f in (widder_motor, widder_kipp, widder_schild, widder_nacken, widder_lenk, widder_ruder, widder_ramme,
                                 nautil_motor, nautil_rad, nautil_kuehler, nautil_kammer1, nautil_kammer2, nautil_kammer3, nautil_lenk, nautil_ruder,
                                 kestrel_motor, kestrel_kieme, kestrel_feder1, kestrel_feder2, kestrel_canard, kestrel_ruder,
                                 helix_motor, helix_blatt, helix_ruder, widder_heck, nautil_heck, helix_heck, kestrel_heck)}
# The single-file build has 1,100 MB of heap (tools/build.mjs), 4.4 MB of parts were too much for it: steps of a millimetre, and the four
# bodies have no step of their own for „Extrem"
ROUND = (8, 2, 16)
SHARED = ('widder_motor', 'nautil_motor', 'kestrel_motor', 'helix_motor')
# triangles of the fourth step
FAR = dict(widder_motor=4600, widder_ramme=420, widder_schild=130, widder_nacken=100, widder_lenk=60, widder_ruder=40, nautil_motor=4700, nautil_rad=420, nautil_kuehler=140, nautil_kammer1=150, nautil_kammer2=150,
           nautil_kammer3=150, nautil_lenk=60, nautil_ruder=40, kestrel_motor=4900, kestrel_kieme=60, kestrel_feder1=110, kestrel_feder2=110, kestrel_canard=60, kestrel_ruder=40, helix_motor=2900, helix_blatt=90, helix_ruder=40)
run()
