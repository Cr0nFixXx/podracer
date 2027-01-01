# Block C (plan step 3ZC, issue 53, go of 01.01.2027): racers built from the inside out like block B. All designs are our own.
#
#   Vanta Rift     broken     two halves of a magnet with a cell of light between them, a jagged crack runs down either flank. Its sheets are shards whose
#                             broken edges fit into each other, four of them are the brakes: when they open, the crack gapes
#
# Runs in the namespace of triebwerk.py, after schwingen.py: it needs `part`, `both` (block_b.py) and `voll`, `fuss`.
C_FAR = {}


def line_(knots):
    """broken line through (place, value)"""
    def f(x):
        for (a, p), (b, q) in zip(knots, knots[1:]):
            if x <= b:
                return p + (q - p) * max(0.0, (x - a) / (b - a))
        return knots[-1][1]
    return f


def sector(a0, a1, r0, r1, z0, z1, key, alloy, bev=0.004, n=None):
    """block bent round the engine"""
    n = n or by(4, 8, 14)
    A = [rad(a0 + (a1 - a0) * i / n) for i in range(n + 1)]
    put(prism([(sin(a) * r1, cos(a) * r1) for a in A] + [(sin(a) * r0, cos(a) * r0) for a in reversed(A)], z0, z1), key, alloy, bev if Q else 0)


def arc(a0, a1, r, z, t, key, alloy, n=None, k=None):
    """round bar bent round the engine"""
    n = n or by(5, 9, 16)
    put(snake([P_(a0 + (a1 - a0) * i / n, r, z) for i in range(n + 1)], lambda _: t, k or by(4, 6, 8)), key, alloy)


def insulator(p, d, l, r, n=7, seg=12):
    """ribbed stack of white ceramic between two metal caps"""
    if COARSE:
        put(rod(r * 0.75, l, at(Vector(p) + Vector(d).normalized() * l / 2, d), 5), 'chrome', 'polished')
        return
    M, k = at(p, d), by(2, n, n)
    h, prof = l * 0.80 / k, [(0, l * 0.10), (r * 0.56, l * 0.10)]
    for i in range(k):
        z = l * 0.10 + i * h
        prof += [(r * 0.56, z + h * 0.10), (r, z + h * 0.32), (r, z + h * 0.56), (r * 0.56, z + h * 0.84)]
    put(lathe(prof + [(r * 0.56, l * 0.90), (0, l * 0.90)], by(6, seg, 20), M), 'chrome', 'polished')
    for z0, z1 in ((0, l * 0.12), (l * 0.88, l)):
        put(lathe([(0, z0), (r * 0.80, z0), (r * 0.80, z1), (0, z1)], by(5, 9, 16), M), 'steel', 'graphite')


# ================================================================ Vanta Rift: broken
VANTA = Facets((24, 66, 114, 156), (-2.56, 0.975, 0.965, 0.965, 0.975), (-0.95, 1.090, 1.075, 1.075, 1.090), (0.8, 1.150, 1.125, 1.125, 1.150), (1.74, 1.140, 1.115, 1.115, 1.140), (2.5, 1.095, 1.080, 1.080, 1.095), (3.24, 1.050, 1.045, 1.045, 1.050))
V_AT = (20, 62, 118, 160, 200, 242, 298, 340)
# where the shards of the bow and of the flaps broke apart: station over the angle from the top, the same on both flanks
_BRUCH = line_([(0, 1.60), (13, 1.86), (29, 1.56), (44, 1.90), (58, 1.62), (72, 1.82), (90, 1.66), (108, 1.84), (121, 1.58), (135, 1.90), (151, 1.56), (167, 1.84), (180, 1.60)])
# the crack in the flank: degrees beside 90 over the length of the cell
_ZACK = line_([(0, 0.0), (0.11, 4.5), (0.25, -3.5), (0.38, 4.0), (0.53, -4.5), (0.68, 3.5), (0.84, -3.0), (1, 1.5)])
CELL = (-0.93, 1.70)


# cracks of the hot barrel: one long one and two that branch off it, as (share of the length, degrees aside, half width in degrees)
RISSE = ([(0.00, 1.0, 0.3), (0.07, 5.5, 1.5), (0.18, -2.0, 2.3), (0.26, 3.0, 1.6), (0.42, -7.0, 2.6), (0.51, -0.5, 1.7), (0.63, -4.0, 2.1), (0.73, 6.0, 1.9), (0.87, 0.0, 1.2), (1.00, 3.5, 0.2)],
         [(0.42, -7.0, 1.6), (0.47, -14.0, 1.3), (0.57, -16.5, 0.9), (0.62, -23.0, 0.2)], [(0.73, 6.0, 1.3), (0.78, 13.0, 1.0), (0.88, 15.0, 0.7), (0.92, 21.0, 0.2)])


def bruch(a, off):
    """border along the break, for a sheet that spans the angles `a`"""
    return lambda u: _BRUCH(abs((a[0] + (a[1] - a[0]) * u + 180) % 360 - 180)) + off


@part
def vanta_kern():
    """Open induction stage, a short compressor, the cell between its two yokes, a ring of capacitors, a cracked hot barrel."""
    c = by(18, 44, 72)
    put(lathe([(0.862, 2.46), (0.862, 3.28), (0.874, 3.39), (0.902, 3.452), (0.930, 3.43), (0.946, 3.34), (0.946, 3.18), (0.912, 3.14), (0.896, 2.46)], c, None, True), 'steel', 'anodised', 0.004 if Q else 0)
    for z in (3.02, 2.76):
        ring(0.885, 0.932, z - 0.014, z + 0.014, 'steel', 'titan', c, 0.003)
    comb(0.890, 0.926, 2.80, 2.98, 40, 0, t=0.008, alloy='graphite')
    # ring that charges the air before the fan takes it, between the claws and off the hull
    put(hoop(0.912, 0.024, T(0, 0, 3.795), c, by(5, 8, 12)), 'copper', 'own')
    put(hoop(0.888, 0.009, T(0, 0, 3.795), c, by(3, 5, 8)), 'glow')
    for a in (0, 90, 180, 270):
        insulator(P_(a, 0.912, 3.43), (0, 0, 1), 0.350, 0.046, 5, 10)
    n = by(24, 48, 72)   # flat face between the round lip and the facets
    A = [360 * i / n for i in range(n)]
    put(frame([tuple(VANTA.p(a, 3.20))[:2] for a in A], [(sin(rad(a)) * 0.936, cos(rad(a)) * 0.936) for a in A], 3.168, 3.190), 'steel', 'graphite', 0.002 if Q else 0)
    bolted(0.56, 0.945, 2.46, 0.060, 36, 'steel', 'graphite', None, c)
    # compressor, its vanes are turned by two rings
    put(lathe([(0, 2.44), (0.765, 2.44), (0.775, 2.30), (0.735, 2.08), (0.700, 1.80), (0, 1.80)], c), 'steel', 'titan')
    for i, (z, r) in enumerate(((2.30, 0.776), (2.04, 0.732))):
        ring(r - 0.02, r + 0.034, z - 0.015, z + 0.015, 'steel', 'burnt' if i else 'graphite', c, 0.003)
        comb(r + 0.008, r + 0.078, z - 0.062, z - 0.036, 32, 0, t=0.013, key='copper' if i else 'steel', alloy='brass' if i else 'polished')
        put(hoop(r + 0.080, 0.010, T(0, 0, z - 0.050), c, by(4, 6, 9)), 'steel', 'titan')
    bolted(0.45, 0.980, 1.77, 0.066, 36, 'steel', 'graphite', None, c)
    # the cell: a column of light in rings of ceramic
    put(lathe([(0, 1.73), (0.500, 1.73), (0.500, -0.95), (0, -0.95)], c), 'glow')
    for i in range(by(5, 9, 9)):
        z = CELL[0] + 0.10 + (CELL[1] - CELL[0] - 0.20) * i / (by(5, 9, 9) - 1)
        put(lathe([(0.498, z - 0.030), (0.540, z - 0.022), (0.540, z + 0.022), (0.498, z + 0.030)], c, None, True), 'chrome', 'polished')
    # two yokes of stacked iron, copper wound into their gaps, pole shoes along the crack
    for m in (0, 180):
        for i in range(5):
            z0 = CELL[0] + 0.05 + 0.525 * i
            k = by(1, 3, 5)
            for j in range(k):
                w = 0.35 / k
                sector(m - 67, m + 67, 0.555, 0.775, z0 + w * j + (0.007 if k > 1 else 0), z0 + w * (j + 1) - (0.007 if k > 1 else 0), 'steel', 'graphite' if (i + j) % 2 else 'iron', 0.004 if j in (0, k - 1) and Q == 2 else 0, by(5, 10, 16))
            if i < 4:
                sector(m - 64, m + 64, 0.555, 0.640, z0 + 0.36, z0 + 0.515, 'dark', 'graphite', 0)
                for q, r in enumerate(by((0.70,), (0.665, 0.705, 0.745), (0.660, 0.692, 0.724, 0.756))):
                    for d in by((0.437,), (0.400, 0.475), (0.385, 0.437, 0.490)):
                        arc(m - 65, m + 65, r, z0 + d, by(0.045, 0.019, 0.0155), 'copper', 'burnt' if q % 2 else 'own', by(5, 10, 18), by(4, 5, 7))
        for a in (-34, 0, 34):   # tie rods through the stack
            put(box(0.052, 0.030, CELL[1] - CELL[0] - 0.02, S_(m + a) @ T(0, 0.788, sum(CELL) / 2)), 'steel', 'graphite', 0.004 if Q else 0)
            for i in range(by(0, 5, 5)):
                bolt(S_(m + a) @ T(0, 0.803, CELL[0] + 0.22 + 0.525 * i) @ TOY, 0.017, 0.012, 'chrome', 'polished')
    for s in SIDES:
        for e in SIDES:   # shoes: their edge follows the crack
            k = by(7, 14, 28)
            rows = []
            for i in range(k + 1):
                t = i / k
                z = CELL[0] + 0.02 + (CELL[1] - CELL[0] - 0.04) * t
                a = 90 + _ZACK(t) + e * 7.6
                b = 90 + e * 24
                rows.append([P_(s * b, 0.560, z), P_(s * b, 0.800, z), P_(s * (a + e * 3.0), 0.800, z), P_(s * a, 0.740, z), P_(s * (a + e * 1.5), 0.560, z)])
            put(loft(rows), 'dark', 'iron', 0.003 if Q == 2 else 0)
            put(snake([(r[3] + r[2]) / 2 for r in rows], lambda _: 0.0085, by(3, 4, 6)), 'steel', 'polished')
        k = by(7, 14, 28)
        rows = []
        for i in range(k + 1):   # what shines between them
            t, q = i / k, 1 if 0 < i < k else 0.5
            z = CELL[0] + 0.03 + (CELL[1] - CELL[0] - 0.06) * t
            rows.append([P_(s * (90 + _ZACK(t) + d * q), r, z) for d, r in ((-5.6, 0.53), (-3.9, 0.715), (3.9, 0.715), (5.6, 0.53))])
        put(loft(rows), 'glow')
        for z in (1.36, 0.72, -0.08, -0.66):   # the halves push each other apart: ceramic across the crack
            insulator((s * 0.845, -0.235, z), (0, 1, 0), 0.47, 0.050)
            for e in SIDES:
                put(box(0.090, 0.050, 0.120, T(s * 0.815, e * 0.250, z)), 'steel', 'graphite', 0.004 if Q else 0)
    bolted(0.45, 0.955, -0.96, 0.066, 36, 'steel', 'graphite', None, c)
    # where the light is gathered again: ten capacitors round a waist
    put(lathe([(0, -0.98), (0.620, -0.98), (0.655, -1.16), (0.600, -1.60), (0.560, -2.02), (0.625, -2.44), (0, -2.44)], c), 'steel', 'burnt')
    n = by(6, 10, 10)
    for i in range(n):
        a = (i + 0.5) / n * 360
        M = S_(a) @ T(0, 0.735, -1.10) @ R('X', math.pi)
        put(lathe([(0, 0), (0.060, 0), (0.088, 0.030), (0.092, 0.060), (0.092, 0.50), (0.088, 0.53), (0.060, 0.56), (0, 0.56)], by(7, 14, 22), M), 'copper' if i % 2 else 'steel', 'own' if i % 2 else 'titan')
        for z in (0.13, 0.43) if Q else ():
            put(lathe([(0.091, z - 0.014), (0.101, z - 0.014), (0.101, z + 0.014), (0.091, z + 0.014)], by(7, 14, 22), M, True), 'dark', 'graphite', 0.002)
        put(box(0.070, 0.20, 0.050, S_(a) @ T(0, 0.655, -1.16)), 'steel', 'graphite', 0.003 if Q else 0)
        put(box(0.060, 0.22, 0.046, S_(a) @ T(0, 0.660, -1.56)), 'steel', 'graphite', 0.003 if Q else 0)
        if Q:
            pipe([P_(a, 0.735, -1.64), P_(a, 0.745, -1.74), P_(a + 9, 0.730, -1.88), P_(a + 9, 0.640, -1.98)], 0.021, 'copper', 'brass', (), 0.05, 7)
            insulator(P_(a, 0.735, -1.10), (0, 0, 1), 0.13, 0.040, 2, 8)
        else:
            bar(P_(a, 0.735, -1.64), P_(a + 9, 0.630, -1.98), 0.021, 'copper', 'brass', 5)
            put(rod(0.034, 0.14, T(*P_(a, 0.735, -1.035)), 6), 'chrome', 'polished')
    for r, z in ((0.668, -1.98), (0.690, -2.14)):
        put(hoop(r, 0.021, T(0, 0, z), c, by(5, 8, 12)), 'copper', 'burnt')
    for i in range(by(5, 20, 20)):
        put(box(0.030, 0.110, 0.030, S_((i + 0.5) * 360 / by(5, 20, 20)) @ T(0, 0.625, -2.14)), 'steel', 'graphite')
    # pylon of the tow lug: the pull goes into the waist, not into a sheet
    put(box(0.170, 0.300, 0.400, T(0, 0.755, -1.62), (0.72, 0.80)), 'steel', 'graphite', 0.006 if Q else 0)
    for s in SIDES:
        bar((s * 0.20, 0.57, -1.30), (s * 0.055, 0.885, -1.52), 0.019, 'steel', 'titan', by(5, 9, 14))
        bar((s * 0.20, 0.55, -1.94), (s * 0.055, 0.885, -1.74), 0.019, 'steel', 'titan', by(5, 9, 14))
    bolted(0.56, 0.860, -2.47, 0.060, 32, 'steel', 'graphite', None, c)
    # hot barrel, four cracks glow in it
    put(lathe([(0, -2.49), (0.735, -2.49), (0.765, -2.60), (0.760, -3.10), (0.725, -3.66), (0.668, -4.03), (0, -4.03)], c), 'steel', 'burnt')
    wall_ = line_([(-4.03, 0.668), (-3.66, 0.725), (-3.10, 0.760), (-2.60, 0.765)])
    for m in (45, 135, 225, 315):
        comb(0.756, 0.838, -2.98, -2.58, by(6, 13, 13), 0, m - 78, m - 12, t=0.008, alloy='graphite')
        f = 1 if m in (45, 225) else -1
        for way_ in RISSE:
            for w, up, key, alloy in ((2.1, 0.016, 'dark', 'iron'), (1.0, 0.019, 'glow', 'own')):
                if not Q and key == 'dark' and way_ is not RISSE[0]:
                    continue
                rows = []
                for t, d, q in way_:
                    z, a = -2.60 - 1.30 * t, m + f * d
                    q = q * w + (0.9 if w > 2 else 0)
                    rows.append([P_(a - q, wall_(z) - 0.02, z), P_(a - q, wall_(z) + up, z), P_(a + q, wall_(z) + up, z), P_(a + q, wall_(z) - 0.02, z)])
                put(loft(rows), key, alloy)
    for z in (-3.20, -3.52, -3.90):
        ring(0.64, wall_(z) + 0.030, z - 0.019, z + 0.019, 'steel', 'graphite', c, 0.004)
    # what the sheets are bolted to
    for z, r in ((2.46, 0.940), (1.77, 0.975)):   # (in front they rest on the face of the lip)
        posts(VANTA, V_AT + (90, 270), z, r)
    posts(VANTA, (20, 86, 104, 118, 160, 200, 242, 256, 274, 340), -0.96, 0.95)
    posts(VANTA, V_AT + (90, 270), -2.47, 0.855)
    for z in () if COARSE else (1.30, 0.30, -0.70):
        posts(VANTA, (0, 77, 103, 180, 257, 283), z, 0.795, 0.038)


@part
def vanta_technik():
    """Drivers of the magnet on both yokes, controls of the compressor, mains from the capacitors."""
    for s in SIDES:
        for m, k in ((0, 1), (180, -1)):
            a = m + s * k * 17
            board(0.27, 0.46, S_(a) @ T(0, 0.812, 0.98), 41 + s + m)
            stand(S_(a) @ T(0, 0.812, 0.98), 0.060, ((-0.09, 0.15), (0.09, 0.15), (-0.09, -0.15), (0.09, -0.15)))
            unit(0.22, 0.10, 0.34, S_(a) @ T(0, 0.845, 0.02), 6)
            stand(S_(a) @ T(0, 0.800, 0.02), 0.050, ((-0.07, 0.10), (0.07, 0.10), (0.0, -0.11)))
            loom([P_(a, 0.845, 0.72), P_(a + 3, 0.872, 0.46), P_(a, 0.860, 0.22)], 6, 0.008, 43 + s + m)
            loom([P_(a, 0.850, -0.18), P_(a + 4, 0.872, -0.44), P_(a + 2, 0.850, -0.70), P_(a + 2, 0.800, -0.92)], 6, 0.008, 45 + s + m)
            b = m + s * k * 51
            junction(S_(b) @ T(0, 0.778, 1.24), 0.16, 0.075, 0.21)
            cooler(0.24, 0.085, 0.50, 12, S_(b) @ T(0, 0.780, 0.42), 'copper' if k > 0 else 'steel', 'burnt' if k > 0 else 'titan', 2)
            hose([P_(b, 0.825, 1.12), P_(b + 4 * s, 0.872, 0.92), P_(b, 0.840, 0.72)], 0.026)
            hose([P_(b, 0.835, 0.12), P_(b - 4 * s, 0.872, -0.20), P_(b, 0.850, -0.56), P_(b, 0.790, -0.88)], 0.026, 'copper', 'own')
        for a in (40, 140):
            pipe([P_(s * a, 0.90, -0.98), P_(s * a, 0.885, -1.24), P_(s * a, 0.860, -1.90), P_(s * a, 0.800, -2.42)], 0.024, 'steel', 'polished', ((0, 0.5), (1, 0.5)), 0.08)
            if Q and a == 40:   # (under the sheets of the bow)
                board(0.26, 0.38, S_(s * a) @ T(0, 0.805, 2.15), 51 + s + a)
                stand(S_(s * a) @ T(0, 0.805, 2.15), 0.060, ((-0.08, 0.13), (0.08, 0.13)))
                stand(S_(s * a) @ T(0, 0.805, 2.15), 0.105, ((0, -0.15),))
                loom([P_(s * a, 0.845, 1.97), P_(s * (a + 6), 0.868, 1.88), P_(s * (a + 6), 0.835, 1.80)], 5, 0.008, 53 + s + a)
        if Q:
            valve(S_(s * 74) @ T(0, 0.815, 2.14), 0.032)
            hose([P_(s * 74, 0.815, 2.42), P_(s * 74, 0.815, 2.24)], 0.028, 'copper')
            hose([P_(s * 74, 0.815, 2.04), P_(s * 78, 0.870, 1.92), P_(s * 80, 0.850, 1.81)], 0.028)
        for a in (69, 111):
            unit(0.15, 0.065, 0.19, S_(s * a) @ T(0, 0.760, -3.36), 4)


@part
def vanta_klaue():
    """One of the four claws, drawn at the top: a forged horn on a bracket in the gap between two sheets, painted outside, copper and emitters towards the
    stream of air it ionises."""
    path = [(1.095, 2.06), (1.135, 2.40), (1.180, 2.90), (1.208, 3.40), (1.190, 3.84), (1.120, 4.26), (1.010, 4.64), (0.835, 5.02)]
    k = by(7, 14, 28)

    def spot(t):
        x = t * (len(path) - 1)
        i = min(int(x), len(path) - 2)
        f = x - i
        p = [path[max(0, min(len(path) - 1, i + d))] for d in (-1, 0, 1, 2)]
        g = lambda j: 0.5 * (2 * p[1][j] + (p[2][j] - p[0][j]) * f + (2 * p[0][j] - 5 * p[1][j] + 4 * p[2][j] - p[3][j]) * f * f + (3 * p[1][j] - p[0][j] - 3 * p[2][j] + p[3][j]) * f ** 3)
        return Vector((0, g(0), g(1)))

    def frame_(t):
        d = (spot(min(1, t + 0.01)) - spot(max(0, t - 0.01))).normalized()
        return spot(t), Vector((0, d.z, -d.y))   # (out of the claw, away from the axis)
    w = lambda t: 0.235 * (0.55 + 0.45 * min(1, t / 0.16)) * (1 - max(0.0, (t - 0.16) / 0.84) ** 1.35) + 0.012
    h = lambda t: 0.062 * (1 - 0.78 * t) + 0.004
    rows = []
    for i in range(k + 1):
        t = i / k
        p, u = frame_(t)
        rows.append([p + Vector((x * w(t), 0, 0)) + u * y * h(t) for x, y in ((-1, 0.0), (-0.62, 0.72), (0, 1.0), (0.62, 0.72), (1, 0.0), (0.55, -0.60), (-0.55, -0.60))])
    put(loft(rows), 'hull', 'own', 0.004 if Q else 0)
    for s in SIDES:   # scraped cutting edges
        put(snake([(r[4] if s > 0 else r[0]) for r in rows], lambda t: 0.0095 * (1 - 0.5 * t), by(3, 5, 7)), 'steel', 'iron')
    over = []
    for i in range(k + 1):   # second skin on its back
        t = 0.05 + 0.60 * i / k
        p, u = frame_(t)
        over.append([p + Vector((x * w(t), 0, 0)) + u * (y * h(t) + e) for x, y, e in ((-0.40, 0.80, 0.0), (-0.34, 0.84, 0.014), (0, 1.0, 0.014), (0.34, 0.84, 0.014), (0.40, 0.80, 0.0))])
    put(loft(over), 'hull2', 'own', 0.002 if Q == 2 else 0)
    rail = []
    for i in range(k + 1):   # bus on the inside
        t = 0.10 + 0.80 * i / k
        p, u = frame_(t)
        rail.append(p - u * (h(t) * 0.60 + 0.016))
    put(snake(rail, lambda t: 0.021 * (1 - 0.55 * t), by(4, 7, 10)), 'copper', 'own')
    for i in range(0 if COARSE else by(3, 6, 8)):
        t = 0.16 + 0.72 * i / (by(3, 6, 8) - 1)
        p, u = frame_(t)
        q = p - u * (h(t) * 0.60)
        put(box(0.11 * (1 - 0.62 * t), 0.030, 0.034, at(q - u * 0.006, u) @ R('X', HALF)), 'steel', 'graphite', 0.003 if Q else 0)
        put(rod(0.018 * (1 - 0.40 * t), 0.036, at(q - u * 0.048, u), by(6, 10, 16)), 'glow')
    # bracket and its two legs in the gap, ceramic keeps the voltage off the hull
    put(box(0.110, 0.190, 0.300, T(0, 1.010, 2.34), (0.86, 0.94)), 'steel', 'graphite', 0.006 if Q else 0)
    for z in (2.24, 2.44) if Q else ():
        for s in SIDES:
            bolt(T(s * 0.056, 1.040, z) @ R('Y', s * HALF), 0.017, 0.012, 'chrome', 'polished')
    if not COARSE:
        insulator((0, 0.925, 3.04), (0, 0.24, 0.10), 0.245, 0.046, 4, 10)
    bar((0, 0.930, 2.62), (0, 1.145, 2.92), 0.020, 'steel', 'titan')
    if Q:
        hose([(0.040, 0.93, 2.56), (0.044, 1.02, 2.66), (0.026, 1.095, 2.78)], 0.018, 'copper')


@part
def vanta_stirn():
    """crown of the bow, broken off towards the flaps"""
    a = (-42.2, 42.2)
    sheet(VANTA, a, (bruch(a, 0.014), 3.20), 'hull', th=0.018, grid=(10, 4), rim=0.044, bev=0.006, rivets=0.17, size=0.009)
    ply(VANTA, (lambda t: -19 + 9 * t, lambda t: 15 - 6 * t), (2.02, 3.02), 'hull2', th=0.011, grid=(2, 3), rivets=0.16)
    for s in SIDES:
        gill(VANTA, s * 32, 2.66, 0.20, 0.52, 8)
    locks(VANTA, [(a, z) for a in (-38, 38) for z in (2.10, 2.60, 3.06)])


@part
def vanta_kinn():
    """keel of the bow"""
    a = (137.8, 222.2)
    sheet(VANTA, a, (bruch(a, 0.014), 3.20), 'hull2', th=0.018, grid=(10, 4), rim=0.044, bev=0.006, rivets=0.17, size=0.009)
    gill(VANTA, 180, 2.58, 0.32, 0.72, 10)
    locks(VANTA, [(180 + a, z) for a in (-38, 38) for z in (2.10, 2.60, 3.06)])


@both
def vanta_wange(s):
    """cheek between the claws: two shards, one over the other"""
    a = side(s, 51.8, 128.2)
    sheet(VANTA, a, (bruch(a, 0.014), 3.20), 'hull', th=0.018, grid=(10, 4), rim=0.044, bev=0.006, rivets=0.17, size=0.009)
    ply(VANTA, side(s, 68, 112), (flip(s, lambda u: 1.98 + 0.20 * u), flip(s, lambda u: 2.24 + 0.16 * u)), 'hull2', th=0.011, grid=(4, 1), rivets=0.15)
    gill(VANTA, s * 90, 3.055, 0.46, 0.13, 3)
    locks(VANTA, [(s * q, z) for q in (56, 124) for z in (2.16, 2.62, 3.06)])


@part
def vanta_grat():
    """narrow ridge between the upper flaps, a cable duct on it"""
    a = (-4.0, 4.0)
    sheet(VANTA, a, (-0.925, bruch(a, -0.014)), 'hull2', th=0.016, grid=(2, 7), rim=0.040, bev=0.004)
    put(box(0.052, 0.030, 1.90, VANTA.frame(0, 0.28, 0.012)), 'steel', 'graphite', 0.006 if Q else 0)
    for i in range(by(0, 6, 6)):
        put(box(0.076, 0.012, 0.034, VANTA.frame(0, -0.56 + 0.34 * i, 0.028)), 'steel', 'titan', 0.003)


@part
def vanta_kiel():
    a = (176.0, 184.0)
    sheet(VANTA, a, (-0.925, bruch(a, -0.014)), 'hull2', th=0.016, grid=(2, 7), rim=0.040, bev=0.004)
    gill(VANTA, 180, 0.30, 0.10, 1.10, 14)


@both
def vanta_lippe(s):
    """the two lips of the crack, three bridges hold them apart"""
    z = (-0.925, lambda u: 1.655)
    up, low = (lambda t: 82.2 + _ZACK(t)), (lambda t: 97.8 + _ZACK(t))
    for a, key in (((72.4, up), 'hull'), ((low, 107.6), 'hull2')):
        f = [v if callable(v) else (lambda t, v=v: v) for v in a]
        sheet(VANTA, a if s > 0 else (lambda t: -f[1](t), lambda t: -f[0](t)), z, key, th=0.018, grid=(2, 14), rim=0.060, bev=0.005, rivets=0.0)
    for q in (0.24, 0.57, 0.86):
        m = 90 + _ZACK((q * 2.58) / 2.58)
        put(box(0.300, 0.016, 0.070, VANTA.frame(s * m, -0.925 + 2.58 * q, 0.006)), 'steel', 'graphite', 0.004 if Q else 0)
        for d in SIDES if Q else ():
            bolt(VANTA.frame(s * m, -0.925 + 2.58 * q, 0.014) @ T(d * 0.118, 0, 0) @ TOY, 0.015, 0.010, 'chrome', 'polished')


@part
def vanta_heck():
    """back of the stern, the tow lug stands on it"""
    a = (-24.6, 24.6)
    sheet(VANTA, a, (lambda u: -2.53 + 0.17 * abs((u * 2) % 1 * 2 - 1), -0.975), 'hull', th=0.018, grid=(8, 5), rim=0.044, bev=0.006, rivets=0.17, size=0.009)
    for s in SIDES:
        gill(VANTA, s * 15, -2.16, 0.17, 0.30, 5)


@both
def vanta_hecklippe(s):
    """flank of the stern, the coupling electrode is bolted through it"""
    sheet(VANTA, side(s, 79.4, 113.2), (flip(s, lambda u: -2.36 - 0.17 * u), -0.975), 'hull2', th=0.018, grid=(4, 5), rim=0.044, bev=0.006, rivets=0.16, size=0.009)
    gill(VANTA, s * 98, -1.96, 0.30, 0.42, 7)


@part
def vanta_heckboden():
    """belly of the stern"""
    sheet(VANTA, (114.4, 245.6), (lambda u: -2.53 + 0.17 * abs((u * 4) % 1 * 2 - 1), -0.975), 'hull', th=0.018, grid=(12, 5), rim=0.044, bev=0.006, rivets=0.17, size=0.009)
    ply(VANTA, (160, 200), (-2.20, -1.30), 'hull2', th=0.011, grid=(4, 3), rivets=0.16)
    for s in SIDES:
        gill(VANTA, 180 + s * 44, -1.72, 0.30, 0.50, 8)


def scherbe(s, a0, a1, key, key2, name, at_):
    """A flap as large as the break allows: hinged behind, its point reaches into the bow. Two shards lie on it, copper throws the light back from inside."""
    def f():
        a, L = side(s, a0, a1), 0.006
        sheet(VANTA, a, (-0.925, bruch(a, -0.014)), key, th=0.018, lift=L, grid=by((6, 5), (8, 7), (8, 7)), rim=0.046, bev=0.006, rivets=0.19, size=0.009)
        g = lambda p, q: side(s, a0 + (a1 - a0) * p, a0 + (a1 - a0) * q)
        # shards: their seams run on into the crack of the bow
        ply(VANTA, g(0.09, 0.50), (flip(s, lambda u: -0.62 + 0.46 * u), flip(s, lambda u: 1.02 - 0.34 * u)), key2, th=0.012, lift=L + 0.012, grid=(3, 4), rivets=0.18)
        ply(VANTA, g(0.56, 0.91), (flip(s, lambda u: -0.20 - 0.40 * u), flip(s, lambda u: 0.50 + 0.66 * u)), key2, th=0.012, lift=L + 0.012, grid=(3, 4), rivets=0.18)
        for i in range(0 if COARSE else by(2, 4, 4)):   # slits along the seam between them
            z = -0.06 + 0.17 * i
            ply(VANTA, g(0.15 + 0.03 * i, 0.44), (flip(s, lambda u: z + 0.10 * u), flip(s, lambda u: z + 0.055 + 0.10 * u)), 'dark', 'graphite', 0.006, L + 0.018, grid=(2, 1))
        if not COARSE:
            sheet(VANTA, g(0.05, 0.95), (-0.80, 1.34), 'copper', 'own', th=0.005, lift=L - 0.024, grid=by((3, 2), (5, 4), (5, 4)), rim=0, bev=0)
        stiff(VANTA, g(0.03, 0.97), (-0.88, 1.40), 4, 7, 0.028, 0.044, L)
    hinged(VANTA, s * at_, -0.925, f, 0.86, ((-0.20, -0.088, 1.06), (0.20, -0.088, 1.06)), 7, name)


@both
def vanta_scherbe(s):
    scherbe(s, 4.9, 71.5, 'hull', 'hull2', 'vanta_scherbe', 38)


@both
def vanta_unterscherbe(s):
    scherbe(s, 108.5, 175.1, 'hull', 'hull2', 'vanta_unterscherbe', 142)


@both
def vanta_lenk(s):
    """steering flap on the shoulder of the stern, its rear edge is broken like all the others"""
    def f():
        a, L = side(s, 25.5, 78.5), 0.004
        sheet(VANTA, a, (lambda u: -2.42 + 0.26 * abs((u * 2) % 1 * 2 - 1), -0.985), 'hull', th=0.016, lift=L, grid=(8, 5), rim=0.040, bev=0.005, rivets=0.18, size=0.008)
        ply(VANTA, side(s, 31, 72), (flip(s, lambda u: -1.98 + 0.28 * u), flip(s, lambda u: -1.30 + 0.12 * u)), 'hull2', th=0.011, lift=L + 0.011, grid=(4, 2), rivets=0.17)
        stiff(VANTA, side(s, 27, 77), (-2.10, -1.02), 3, 5, 0.016, 0.038, L)
    hinged(VANTA, s * 52, -0.985, f, 0.66, ((0, -0.078, -0.60),), 5, 'vanta_lenk')


@part
def vanta_ruder():
    """splinter on a torque tube"""
    paddle(0.50, 0.50, 0.17, 0.021, 'hull2', 0.20, 2)


# ---------------------------------------------------------------- full cover
VANTA_ROHR = rund((-3.84, 0.800), (-3.30, 0.860), (-2.58, 0.890))


def _vanta_mantel(s):
    """half a shroud round the hot barrel, slit where its cracks glow"""
    for a0, a1 in ((3, 38), (52, 79), (101, 128), (142, 177)):   # (the service box sits in the gap on the flank)
        flank = a0 in (52, 101)
        sheet(VANTA_ROHR, side(s, a0, a1), (lambda u: -3.80 + 0.14 * abs((u * (1 if flank else 2)) % 1 * 2 - 1), -2.60), 'hull' if flank else 'hull2', th=0.015, grid=(4, 5), rim=0.032, bev=0.005, rivets=0.17, size=0.008)
        for z in (-2.72, -3.46):
            fuss(VANTA_ROHR, (s * (a0 + 6), s * (a1 - 6)), z, 0.755)
        if flank:
            gill(VANTA_ROHR, s * (a0 + a1) / 2, -3.06, 0.24, 0.50, 8)
    for z in (-2.66, -3.70):   # straps across the slits
        for m in (45, 135):
            sheet(VANTA_ROHR, side(s, m - 9, m + 9), (z - 0.030, z + 0.030), 'steel', 'graphite', th=0.010, lift=0.011, grid=(2, 1), rim=0, bev=0.003)


def _vanta_blende(s):
    """shutter over the crack: slats of dark ceramic, light comes out between them"""
    n = by(5, 9, 9)
    for i in range(n):
        t = (i + 0.5) / n
        z = -0.86 + 2.44 * t
        if abs(z - 0.30) < 1.00 / n + 0.10:   # (window for the electrode)
            continue
        m = 90 + _ZACK(t)
        sheet(VANTA, side(s, m - 8.5, m + 8.5), (z - 1.00 / n, z + 1.00 / n), 'hull2' if i % 2 else 'hull', th=0.012, lift=0.022, grid=(2, 1), rim=0, bev=0.004)
    for e in SIDES:
        k = by(6, 12, 24)
        put(snake([VANTA.p(s * (90 + _ZACK(i / k) + e * 7.0), -0.90 + 2.50 * i / k, 0.006) for i in range(k + 1)], lambda _: 0.010, by(4, 5, 7)), 'steel', 'graphite')


for _s, _t in ((1, '1'), (-1, '2')):
    voll('vanta_voll_mantel' + _t)((lambda s: lambda: _vanta_mantel(s))(_s))
    voll('vanta_voll_blende' + _t)((lambda s: lambda: _vanta_blende(s))(_s))

C_FAR.update(vanta_kern=2600, vanta_technik=260, vanta_klaue=170, vanta_stirn=70, vanta_kinn=70, vanta_wange1=70, vanta_wange2=70, vanta_grat=40, vanta_kiel=40, vanta_lippe1=110, vanta_lippe2=110, vanta_heck=60, vanta_hecklippe1=50, vanta_hecklippe2=50, vanta_heckboden=70,
             vanta_scherbe1=130, vanta_scherbe2=130, vanta_unterscherbe1=130, vanta_unterscherbe2=130, vanta_lenk1=70, vanta_lenk2=70, vanta_ruder=40)
B_FAR.update(C_FAR)
