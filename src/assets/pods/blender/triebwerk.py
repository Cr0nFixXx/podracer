# Engines of the racers with an architecture of their own and the sterns of their gondolas (plan step 3ZC, issue 32). All designs are our own.
#
#   blender -b -P src/assets/pods/blender/triebwerk.py -- src/assets/pods/blender/triebwerk.json [--only widder_motor]
#
#   Widder W-3 stands here, its turbochargers and the other three racers in bauart.py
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
    n = by(7, 18, 34)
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
            k = by(2, 8, 11)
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
                put(rod(0.050, 0.018, B @ T(0, 1.262, v * 0.185) @ TOY, by(7, 12, 20)), 'steel', 'graphite')
            put(box(0.20, 0.13, 0.075, B @ T(0, 1.225, 0), (0.6, 0.8)), 'dark', 'graphite', 0.008 if Q else 0)
            put(rod(0.020, 0.34, B @ T(0, 1.285, 0) @ TOX, by(6, 10, 16)), 'steel', 'graphite')
            put(tube([B @ Vector((-s * 0.27, 0.42, 0.12)), B @ Vector((-s * 0.27, 1.16, 0.12))], 0.017, None, by(5, 7, 10)), 'chrome', 'polished')
            # stack: out of the head, back along the flank and up
            a = B @ Vector((s * 0.29, 1.05, 0))
            pts = [a, Vector((s * 1.13, 0.25, z - 0.05)), Vector((s * 1.27, 0.33, z - 0.36)), Vector((s * 1.33, 0.60, z - 0.60))]
            put(tube(pts, 0.088, None, by(5, 11, 18), 0.22), 'steel', 'burnt' if i % 2 == 0 else 'titan')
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
    widder_lader()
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
    put(prism([(-0.215, -0.022), (-0.08, -0.036), (0.08, -0.036), (0.215, -0.022), (0.215, 0.002), (0.055, 0.032), (-0.055, 0.032), (-0.215, 0.002)], -0.021, 0.021, R('Y', -HALF)), 'steel', 'graphite', 0.004 if Q else 0)
    put(rod(0.032, 0.070, TOX, by(8, 14, 24)), 'dark')
    for v in SIDES:
        put(rod(0.013, 0.045, T(0, -0.016, v * 0.185) @ TOY, 6), 'steel', 'titan')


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


exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bauart.py')).read(), 'bauart.py', 'exec'))

PARTS = {f.__name__: f for f in (widder_motor, widder_kipp, widder_schild, widder_nacken, widder_lenk, widder_ruder, widder_ramme,
                                 nautil_motor, nautil_kuehler, nautil_kammer1, nautil_kammer2, nautil_kammer3, nautil_lenk, nautil_ruder,
                                 kestrel_motor, kestrel_kieme, kestrel_feder1, kestrel_feder2, kestrel_canard, kestrel_ruder,
                                 helix_motor, helix_blatt, helix_ruder, widder_heck, nautil_heck, helix_heck, kestrel_heck)}
# The single-file build has 1,100 MB of heap (tools/build.mjs), 4.4 MB of parts were too much for it: steps of a millimetre, and no
# step of their own for „Extrem" until the parts are out of the script
ROUND = (8, 2, 16)
SOIL = dict(steel=0.27, dark=0.18, copper=0.30, chrome=0.10, hull=0.10, hull2=0.12)
SHARED = tuple(PARTS)
# triangles of the fourth step
FAR = dict(widder_motor=4600, widder_ramme=420, widder_schild=130, widder_nacken=100, widder_lenk=60, widder_ruder=40, nautil_motor=4700, nautil_kuehler=140, nautil_kammer1=150, nautil_kammer2=150,
           nautil_kammer3=150, nautil_lenk=60, nautil_ruder=40, kestrel_motor=4900, kestrel_kieme=60, kestrel_feder1=110, kestrel_feder2=110, kestrel_canard=60, kestrel_ruder=40, helix_motor=2900, helix_blatt=90, helix_ruder=40)
run()
