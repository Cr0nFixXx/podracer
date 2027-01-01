# Block C (plan step 3ZC, issue 53, go of 01.01.2027): racers built from the inside out like block B. All designs are our own.
#
#   Vanta Rift     broken     two halves of a magnet with a cell of light between them, a jagged crack runs down either flank. Its sheets are shards whose
#                             broken edges fit into each other, four of them are the brakes: when they open, the crack gapes
#   CODEX-01       bound      a book: blocks of thin leaves between bands of brass round a short core, a smooth binding with fittings and clasps. Three
#                             leaves lie on each other on either shoulder and fan out one after another
#   GPT-01         cold       a cold vessel in a basket of bent cooler tubes, like a transformer. Four doors of corrugated sheet, evaporator coils inside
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
    sheet(VANTA, side(s, 74.6, 113.2), (flip(s, lambda u: -2.36 - 0.17 * u), -0.975), 'hull2', th=0.018, grid=(4, 5), rim=0.044, bev=0.006, rivets=0.16, size=0.009)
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
        a, L = side(s, 25.5, 73.5), 0.004
        sheet(VANTA, a, (lambda u: -2.42 + 0.26 * abs((u * 2) % 1 * 2 - 1), -0.985), 'hull', th=0.016, lift=L, grid=(8, 5), rim=0.040, bev=0.005, rivets=0.18, size=0.008)
        ply(VANTA, side(s, 31, 68), (flip(s, lambda u: -1.98 + 0.28 * u), flip(s, lambda u: -1.30 + 0.12 * u)), 'hull2', th=0.011, lift=L + 0.011, grid=(4, 2), rivets=0.17)
        stiff(VANTA, side(s, 27, 72), (-2.10, -1.02), 3, 5, 0.016, 0.038, L)
    hinged(VANTA, s * 49.5, -0.985, f, 0.62, ((0, -0.078, -0.60),), 5, 'vanta_lenk')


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

# ================================================================ CODEX-01: bound
CODEX = rund((-3.05, 0.70), (-2.30, 0.875), (-1.56, 1.020), (-0.44, 1.140), (0.80, 1.238), (2.00, 1.258), (2.94, 1.195))
BUND = (1.975, 1.165, 0.355, -0.455)   # bands of the binding
DREH = 1.965   # hinge line of the leaves


@part
def codex_kern():
    """Two open rows of blades in a wide mouth, a short core between blocks of leaves, bands of brass hold them like the back of a book, a wide burner."""
    c = by(20, 46, 76)
    put(lathe([(1.032, 2.24), (1.032, 2.96), (1.046, 3.06), (1.080, 3.125), (1.122, 3.125), (1.160, 3.06), (1.166, 2.93), (1.112, 2.89), (1.072, 2.24)], c, None, True), 'steel', 'polished', 0.004 if Q else 0)
    for z in (2.70, 2.46):
        ring(1.062, 1.124, z - 0.015, z + 0.015, 'copper', 'brass', c, 0.003)
    comb(1.066, 1.116, 2.50, 2.66, 52, 0, t=0.008, alloy='graphite')
    bolted(0.66, 1.130, 2.22, 0.062, 40, 'steel', 'graphite', None, c)
    put(lathe([(0, 2.19), (0.800, 2.19), (0.845, 2.05), (0.800, 1.60), (0.752, 0.90), (0.735, 0.20), (0.760, -0.48), (0, -0.48)], c), 'steel', 'titan')
    # blocks of leaves: high on the flanks, where they are open to the air, low over the keel
    for i, (z1, z0) in enumerate(zip(BUND, BUND[1:])):
        for s in SIDES:
            a = (62, 119) if s > 0 else (241, 298)
            comb(0.742, 1.082 - 0.010 * i, z0 + 0.050, z1 - 0.050, by(48, 42, 42), 0, a[0], a[1], t=0.0085, key='copper' if i == 1 else 'steel', alloy='own' if i == 1 else 'titan' if i else 'polished')
            a = (123, 170) if s > 0 else (190, 237)
            comb(0.742, 0.960, z0 + 0.060, z1 - 0.060, by(28, 24, 24), 0, a[0], a[1], t=0.009, key='steel', alloy='burnt')
            put(box(0.085, 0.016, z1 - z0 - 0.07, S_(s * (84 + 5 * i)) @ T(0, 1.088 - 0.010 * i, (z0 + z1) / 2)), 'hull2', 'own')   # (marker ribbon)
    for i, z in enumerate(BUND):
        r = (1.105, 1.100, 1.090, 1.080)[i]
        ring(0.70, r, z - 0.030, z + 0.030, 'copper', 'brass', c, 0.006)
        ring(0.72, r + 0.010, z - 0.011, z + 0.011, 'steel', 'graphite', c, 0.002)
        for a in range(0, 360, by(45, 15, 15)):
            if Q:
                bolt(S_(a + 7.5) @ T(0, r - 0.030, z + 0.030), 0.013, 0.010, 'chrome', 'polished')
    # back of the book: a keel the bands are riveted to
    put(box(0.300, 0.150, 2.58, T(0, -0.995, 0.76), (1.0, 1.0)), 'steel', 'graphite', 0.010 if Q else 0)
    for z in BUND:
        put(box(0.350, 0.060, 0.110, T(0, -1.072, z)), 'copper', 'brass', 0.010 if Q else 0)
    # mains under the back sheet
    for x, r, key, alloy in ((-0.115, 0.040, 'steel', 'polished'), (0.0, 0.052, 'copper', 'own'), (0.115, 0.040, 'steel', 'titan')):
        pipe([(x, 0.80, 2.14), (x, 0.965, 1.84), (x, 0.965, -0.28), (x, 0.86, -0.52)], r, key, alloy, ((1, 0.2), (1, 0.8)) if Q else (), 0.14)
    for z in (1.57, 0.76, -0.05):
        put(box(0.36, 0.20, 0.050, T(0, 0.855, z)), 'steel', 'graphite', 0.004 if Q else 0)
    # burner
    put(lathe([(0, -0.49), (0.880, -0.49), (0.935, -0.60), (0.950, -0.84), (0.915, -1.14), (0.820, -1.44), (0, -1.44)], c), 'steel', 'burnt')
    put(hoop(1.020, 0.019, T(0, 0, -0.580), c, by(5, 8, 12)), 'copper', 'own')
    n = by(7, 14, 14)
    for i in range(n):
        a = (i + 0.5) / n * 360
        put(box(0.090, 0.040, 0.120, S_(a) @ T(0, 0.960, -0.80)), 'steel', 'graphite')
        put(rod(0.021, 0.070, S_(a) @ T(0, 1.005, -0.80) @ TOY, by(5, 9, 14)), 'copper', 'brass')
        if Q:
            pipe([P_(a, 1.030, -0.80), P_(a, 1.052, -0.72), P_(a, 1.026, -0.60)], 0.0135, 'copper', 'own', (), 0.04, 6)
        else:
            bar(P_(a, 1.010, -0.80), P_(a, 1.020, -0.58), 0.014, 'copper', 'own', 4)
        holes(S_(a + 180 / n), 0.930, (-1.00, -1.12), 6, 3, 0.014)
    bolted(0.60, 0.985, -1.50, 0.058, 34, 'steel', 'graphite', None, c)
    put(box(0.200, 0.150, 0.420, T(0, 0.955, -1.06), (0.80, 0.85)), 'steel', 'graphite', 0.006 if Q else 0)   # pylon of the tow lug
    # hot barrel
    put(lathe([(0, -1.53), (0.800, -1.53), (0.842, -1.66), (0.815, -2.16), (0.680, -2.66), (0.650, -3.06), (0, -3.06)], c), 'steel', 'burnt')
    comb(0.825, 0.905, -2.06, -1.64, 50, 0, t=0.008, alloy='graphite')
    for z, r in ((-2.14, 0.845), (-2.48, 0.765), (-2.92, 0.690)):
        ring(0.60, r, z - 0.020, z + 0.020, 'copper' if z == -2.48 else 'steel', 'burnt' if z == -2.48 else 'graphite', c, 0.004)
    posts(CODEX, (20, 70, 110, 160, 200, 250, 290, 340), 2.22, 1.125)
    for z in (1.975, 0.355, -0.455):
        posts(CODEX, (-11, 11, 126, 150, 210, 234), z, 1.085)
    posts(CODEX, (20, 62, 118, 160, 200, 242, 298, 340), -1.50, 0.980)


@part
def codex_technik():
    """In the two bays under the leaves: drivers, coolers and looms, laid out in columns like a page."""
    for s in SIDES:
        for i, z in enumerate((1.57, 0.76, -0.05)):
            r = (0.800, 0.755, 0.745)[i]
            board(0.25, 0.50, S_(s * 29) @ T(0, r + 0.055, z), 91 + i + s)
            stand(S_(s * 29) @ T(0, r + 0.055, z), 0.065, ((-0.08, 0.17), (0.08, 0.17), (-0.08, -0.17), (0.08, -0.17)))
            if i == 1:
                unit(0.24, 0.110, 0.44, S_(s * 49) @ T(0, r + 0.055, z), 7)
                stand(S_(s * 49) @ T(0, r + 0.010, z), 0.050, ((-0.08, 0.13), (0.08, 0.13), (0, -0.14)))
            else:
                cooler(0.24, 0.100, 0.52, 13, S_(s * 49) @ T(0, r - 0.005, z), 'copper' if i else 'steel', 'burnt' if i else 'titan', 2)
        loom([P_(s * 29, 0.905, 1.28), P_(s * 33, 0.985, 1.16), P_(s * 30, 0.880, 1.04)], 6, 0.008, 95 + s)
        loom([P_(s * 29, 0.870, 0.48), P_(s * 33, 0.975, 0.36), P_(s * 30, 0.865, 0.24)], 6, 0.008, 97 + s)
        hose([P_(s * 49, 0.880, 1.26), P_(s * 45, 0.990, 1.17), P_(s * 49, 0.880, 1.02)], 0.027)
        hose([P_(s * 49, 0.870, 0.50), P_(s * 53, 0.985, 0.36), P_(s * 49, 0.865, 0.24)], 0.027, 'copper', 'own')
        for a in (38, 142):
            pipe([P_(s * a, 1.00, -0.50), P_(s * a, 1.045, -0.66), P_(s * a, 1.000, -1.20), P_(s * a, 0.930, -1.46)], 0.024, 'steel', 'polished', ((1, 0.5),) if Q else (), 0.08)
        if Q:
            junction(S_(s * 62) @ T(0, 0.930, -1.10), 0.14, 0.066, 0.18)
            junction(S_(s * 120) @ T(0, 0.930, -1.10), 0.14, 0.066, 0.18)
        unit(0.17, 0.070, 0.20, S_(s * 66) @ T(0, 0.800, -2.30), 4)


@part
def codex_kufe():
    """Runner under the mouth, drawn at the top: a forged beam on two feet, a scraped steel edge."""
    k = by(5, 10, 18)
    rows = []
    for i in range(k + 1):
        t = i / k
        z, w, h = 1.98 + 1.10 * t, 0.085 * (0.55 + 0.45 * sin(math.pi * min(1, 0.15 + t * 0.9))), 0.050 * (1 - 0.35 * t)
        y = 1.305 - 0.055 * t * t
        rows.append([(x * w, y + q * h, z) for x, q in ((-1, -0.5), (1, -0.5), (1, 0.2), (0.45, 0.8), (-0.45, 0.8), (-1, 0.2))])
    put(loft(rows), 'hull2', 'own', 0.005 if Q else 0)
    put(snake([Vector((0, r[3][1] + 0.006, r[3][2])) for r in rows], lambda _: 0.016, by(4, 6, 8)), 'steel', 'iron')
    for z in (2.18, 2.80):
        put(box(0.110, 0.190, 0.120, T(0, 1.200, z), (0.8, 0.8)), 'steel', 'graphite', 0.005 if Q else 0)   # (down to the lip)
        for x in SIDES if Q else ():
            bolt(T(x * 0.056, 1.240, z) @ R('Y', x * HALF), 0.016, 0.012, 'chrome', 'polished')


def ecken(a, z0, z1, lift):
    """fittings of brass on the corners of a sheet, as (angles, stations)"""
    for q in a:
        for z in (z0, z1):
            ply(CODEX, q, z, 'copper', 'brass', 0.009, lift + 0.009, grid=(1, 1), rivets=0.09)


@both
def codex_bug(s):
    """half of the cowl round the mouth"""
    sheet(CODEX, side(s, 0.6, 179.4), (1.99, lambda u: 2.90), 'hull', th=0.018, grid=by((10, 2), (11, 3), (11, 3)), rim=0.046, bev=0.007, rivets=0.18, size=0.009)
    ply(CODEX, side(s, 24, 96), (2.10, flip(s, lambda u: 2.66 - 0.30 * u)), 'hull2', th=0.011, grid=(6, 2), rivets=0.17)
    gill(CODEX, s * 152, 2.44, 0.34, 0.50, 8)
    locks(CODEX, [(s * a, z) for a in (8, 60, 108, 172) for z in (2.05, 2.84)])


@part
def codex_ruecken():
    """back of the binding between the two fans, raised where a band runs under it"""
    sheet(CODEX, (-15.4, 15.4), (-0.425, 1.955), 'hull2', th=0.018, grid=(4, 7), rim=0.042, bev=0.006, rivets=0.18, size=0.009)
    for z in BUND[1:3]:
        sheet(CODEX, (-15.2, 15.2), (z - 0.050, z + 0.050), 'copper', 'brass', th=0.016, lift=0.016, grid=(4, 1), rim=0, bev=0.006)
    ecken(((-15.0, -10.2), (10.2, 15.0)), (-0.415, -0.20), (1.73, 1.945), 0.0)


@part
def codex_bauch():
    """cover of the belly"""
    sheet(CODEX, (121, 239), (-0.425, 1.955), 'hull', th=0.018, grid=(12, 6), rim=0.046, bev=0.007, rivets=0.18, size=0.009)
    ply(CODEX, (150, 210), (0.48, 1.04), 'hull2', th=0.011, grid=(5, 2), rivets=0.17)
    for s in SIDES:
        gill(CODEX, 180 + s * 40, 1.56, 0.34, 0.46, 8), gill(CODEX, 180 + s * 40, -0.04, 0.34, 0.46, 8)
    ecken(((121.4, 127), (233, 238.6)), (-0.415, -0.16), (1.69, 1.945), 0.0)


@both
def codex_schliesse(s):
    """two clasps that reach from the belly over the open edge of the leaves"""
    for z in (1.57, -0.05):
        sheet(CODEX, side(s, 82.0, 119.4), (z - 0.105, z + 0.105), 'hull2', th=0.016, grid=(4, 2), rim=0.030, bev=0.006, rivets=0.0)
        ply(CODEX, side(s, 82.4, 90), (z - 0.088, z + 0.088), 'copper', 'brass', 0.014, 0.014, grid=(1, 1), rivets=0.07)
        put(rod(0.024, 0.26, CODEX.frame(s * 92.5, z, 0.014), by(6, 12, 18)), 'steel', 'polished')
    sheet(CODEX, side(s, 114.5, 119.6), (-0.30, 1.83), 'hull2', th=0.014, lift=-0.002, grid=(1, 6), rim=0.030, bev=0.004)
    for z in (1.57, -0.05):
        put(box(0.10, 0.09, 0.09, CODEX.frame(s * 84.5, z, -0.060)), 'steel', 'graphite')


@part
def codex_heck():
    """upper stern, the tow lug stands on it"""
    sheet(CODEX, (-68.4, 68.4), (bow(-1.53, 0.10), -0.465), 'hull', th=0.018, grid=(12, 4), rim=0.046, bev=0.007, rivets=0.18, size=0.009)
    for s in SIDES:
        gill(CODEX, s * 44, -0.98, 0.34, 0.42, 7)
    ecken(((-68, -62), (62, 68)), (-1.50, -1.28), (-0.70, -0.475), 0.0)


@part
def codex_heckboden():
    sheet(CODEX, (111.6, 248.4), (bow(-1.53, 0.10), -0.465), 'hull2', th=0.018, grid=(12, 4), rim=0.046, bev=0.007, rivets=0.18, size=0.009)
    gill(CODEX, 180, -0.98, 0.50, 0.42, 7)


def blatt(s, l, lift, key, th, name, lines=0, eye=0.0):
    """One leaf of the fan, rounded like a page. All three turn round the same line"""
    a, z0 = side(s, 17.0, 80.0), DREH - l

    def f():
        edge = lambda u: z0 + 0.26 * abs(2 * u - 1) ** 5
        sheet(CODEX, a, (edge, DREH - 0.005), key, 'own' if key.startswith('hull') else 'titan', th=th, lift=lift, grid=by((5, 5), (8, 7), (8, 7)), rim=0.026 if lift > -0.03 else 0.020, bev=0.0045, rivets=0.20 if not lines else 0.0, size=0.008)
        if not lines:   # the cover: a frame, fittings on its corners
            ply(CODEX, side(s, 24, 73), (z0 + 0.42, DREH - 0.30), 'hull2', th=0.010, lift=lift + 0.010, grid=(5, 4), rivets=0.20)
            for q in ((18, 26), (71, 79)):
                ply(CODEX, side(s, *q), (z0 + 0.27, z0 + 0.52), 'copper', 'brass', 0.010, lift + 0.010, grid=(1, 1), rivets=0.10)
                ply(CODEX, side(s, *q), (DREH - 0.24, DREH - 0.02), 'copper', 'brass', 0.010, lift + 0.010, grid=(1, 1), rivets=0.10)
            stiff(CODEX, side(s, 20, 77), (z0 + 0.34, DREH - 0.08), 3, by(2, 5, 5), th, 0.016, lift)
        elif lines > 50:   # the last leaf is bare metal in a painted frame
            ply(CODEX, side(s, 23, 74), (z0 + 0.34, DREH - 0.12), 'steel', 'titan', th=0.006, lift=lift + 0.006, grid=by((4, 3), (6, 4), (6, 4)))
        if lines and not COARSE:   # slits like lines of writing
            r = np.random.RandomState(lines)
            n = by(5, 11, 11)
            for i in range(n):
                z, w = z0 + 0.42 + (l - 0.72) * i / (n - 1), 0.0 if i % 4 else 6.0
                q = 28 + w, 72 - (14 * r.rand() if i % 4 == 3 else 2 * r.rand())
                ply(CODEX, side(s, *q), (z - 0.018, z + 0.018), 'dark', 'graphite', 0.004, lift + (0.009 if lines > 50 else 0.003), grid=(3, 1), bev=0)
    f()
    M = (Matrix.Translation(P_(s * 48, CODEX.r(0, DREH) - 0.014, DREH)) @ S_(s * 48)).inverted()
    for o in list(bpy.data.objects):
        o.data.transform(M)
    # its own knuckles on the common line
    for i in range(by(2, 4, 4)):
        x = ((i + 0.5) / by(2, 4, 4) - 0.5) * 1.20 + (-0.075, 0.0, 0.075)[0 if not lines else 1 if lines < 50 else 2]
        put(rod(0.021, 0.068, T(x, -0.016, 0) @ TOX, by(6, 10, 16)), 'copper' if not lines else 'steel', 'brass' if not lines else 'titan')
        put(box(0.060, 0.010, 0.090, T(x, lift - 0.004, -0.050)), 'steel', 'graphite')
    for q in (-0.027, 0.027):
        put(box(0.011, 0.085, 0.085, T(eye + q, lift - 0.065, -1.06)), 'steel', 'titan')
    bar((eye - 0.042, lift - 0.078, -1.06), (eye + 0.042, lift - 0.078, -1.06), 0.011, 'chrome', 'polished', 6)
    if Q == 1:
        print('HINGE', name, s * 48, [round(v, 3) for v in P_(s * 48, CODEX.r(0, DREH) - 0.014, DREH)])


@both
def codex_deckel(s):
    blatt(s, 2.06, 0.006, 'hull', 0.016, 'codex_deckel', 0, 0.0)


@both
def codex_blatt(s):
    blatt(s, 2.20, -0.034, 'hull2', 0.011, 'codex_blatt', 7, -0.20)


@both
def codex_seite(s):
    blatt(s, 2.34, -0.066, 'hull', 0.011, 'codex_seite', 77, 0.20)


@both
def codex_lenk(s):
    """steering flap on the flank of the stern, rounded like the leaves"""
    def f():
        a, L = side(s, 69.5, 110.5), 0.004
        sheet(CODEX, a, (lambda u: -1.52 + 0.18 * abs(2 * u - 1) ** 4, -0.480), 'hull', th=0.016, lift=L, grid=(6, 4), rim=0.040, bev=0.005, rivets=0.17, size=0.008)
        ply(CODEX, side(s, 75, 105), (-1.24, -0.66), 'hull2', th=0.011, lift=L + 0.011, grid=(4, 2), rivets=0.16)
        stiff(CODEX, side(s, 71, 109), (-1.34, -0.52), 3, 4, 0.016, 0.036, L)
    hinged(CODEX, s * 90, -0.480, f, 0.60, ((0, -0.076, -0.46),), 5, 'codex_lenk')


@part
def codex_ruder():
    paddle(0.46, 0.46, 0.24, 0.022, 'hull', 0.12, 2)


CODEX_ROHR = rund((-2.84, 0.790), (-2.30, 0.905), (-1.60, 0.965))


def _codex_mantel(s):
    """half a binding round the hot barrel"""
    sheet(CODEX_ROHR, side(s, 2, 178), (-2.80, -1.62), 'hull', th=0.015, grid=(12, 5), rim=0.034, bev=0.006, rivets=0.18, size=0.008)
    for a in (16, 58, 122, 164):
        for z in (-1.74, -2.48):
            fuss(CODEX_ROHR, (s * a,), z, 0.80)
    ply(CODEX_ROHR, side(s, 30, 150), (-2.34, -2.22), 'copper', 'brass', th=0.011, grid=(8, 1), rivets=0.16)
    gill(CODEX_ROHR, s * 60, -1.94, 0.34, 0.34, 6), gill(CODEX_ROHR, s * 120, -1.94, 0.34, 0.34, 6)


def _codex_schnitt(s):
    """doors over the open edge of the leaves, between the clasps"""
    for z0, z1, key in ((0.100, 1.420, 'hull'), (1.715, 1.945, 'hull2'), (-0.415, -0.195, 'hull2')):
        sheet(CODEX, side(s, 82.2, 113.6), (z0, z1), key, th=0.014, lift=-0.001, grid=(3, 3), rim=0.030, bev=0.005, rivets=0.16 if z1 - z0 > 1 else 0.0, size=0.008)
    for z in (0.16, 1.36):
        fuss(CODEX, (s * 90, s * 106), z, 1.10)
    gill(CODEX, s * 98, 0.76, 0.40, 0.80, 11)


for _s, _t in ((1, '1'), (-1, '2')):
    voll('codex_voll_mantel' + _t)((lambda s: lambda: _codex_mantel(s))(_s))
    voll('codex_voll_schnitt' + _t)((lambda s: lambda: _codex_schnitt(s))(_s))

C_FAR.update(codex_kern=2400, codex_technik=260, codex_kufe=60, codex_bug1=90, codex_bug2=90, codex_ruecken=70, codex_bauch=90, codex_schliesse1=70, codex_schliesse2=70, codex_heck=80, codex_heckboden=70, codex_deckel1=130, codex_deckel2=130,
             codex_blatt1=90, codex_blatt2=90, codex_seite1=90, codex_seite2=90, codex_lenk1=80, codex_lenk2=80, codex_ruder=40)
# ================================================================ GPT-01: cold
GPT = rund((-2.88, 0.74), (-2.20, 0.975), (-1.64, 1.085), (-0.76, 1.200), (0.60, 1.262), (1.86, 1.262), (2.78, 1.195))
TUER = (14.5, 75.5, 104.5, 165.5)   # borders of the doors, degrees from the top


class Welle(Skin):
    """corrugated: `n` ridges between two angles, they run out towards both ends"""

    def __init__(self, mid, half, n, up, z, *st):
        self.mid, self.half, self.n_, self.up, self.z, self.st = mid, half, n, up, z, st

    def r(self, a, z):
        q, d = super().r(a, z), (a - self.mid + 180) % 360 - 180
        if abs(d) < self.half:
            e = min(1.0, max(0.0, (z - self.z[0]) / 0.22), max(0.0, (self.z[1] - z) / 0.22))
            q += self.up * e * abs(sin(math.pi * self.n_ * (d / self.half + 1) / 2)) ** 0.85
        return q


@part
def gpt_kern():
    """Two rows of blades, a polished cold vessel, round it a basket of bent tubes between two headers, a short burner and a finned barrel."""
    c = by(20, 46, 76)
    put(lathe([(1.030, 2.02), (1.030, 2.78), (1.046, 2.89), (1.082, 2.955), (1.124, 2.955), (1.160, 2.89), (1.166, 2.76), (1.112, 2.72), (1.070, 2.02)], c, None, True), 'steel', 'anodised', 0.004 if Q else 0)
    for z in (2.52, 2.28):
        ring(1.060, 1.120, z - 0.015, z + 0.015, 'steel', 'polished', c, 0.003)
    comb(1.064, 1.112, 2.32, 2.48, 48, 0, t=0.008, alloy='graphite')
    bolted(0.58, 1.125, 2.00, 0.062, 40, 'steel', 'graphite', None, c)
    put(lathe([(0, 1.97), (0.700, 1.97), (0.795, 1.88), (0.835, 1.64), (0.835, -0.42), (0.795, -0.64), (0.700, -0.73), (0, -0.73)], c), 'steel', 'polished')
    for z in (1.30, 0.60, -0.10):   # straps of the vessel
        ring(0.820, 0.866, z - 0.034, z + 0.034, 'steel', 'graphite', c, 0.004)
        for s in SIDES if Q else ():
            put(box(0.090, 0.070, 0.050, S_(s * 90) @ T(0, 0.885, z)), 'steel', 'titan', 0.004)
            put(rod(0.011, 0.16, S_(s * 90) @ T(0, 0.895, z) @ TOX, 8), 'chrome', 'polished')
    # the basket
    for z in (1.755, -0.565):
        put(hoop(0.925, 0.046, T(0, 0, z), c, by(5, 8, 12)), 'copper', 'own')
        for i in range(by(6, 12, 12)):
            put(box(0.060, 0.110, 0.050, S_(i * 360 / by(6, 12, 12) + 15) @ T(0, 0.850, z)), 'steel', 'graphite')
    n = by(24, 48, 48)
    for i in range(n):
        a = (i + 0.5) * 360 / n
        m = abs((a + 180) % 360 - 180)
        if m < 11 or m > 169 or abs(m - 45) < by(9, 11, 11) or abs(m - 135) < by(9, 11, 11):   # (room for the mains and for four bays)
            continue
        put(tube([P_(a, 0.930, 1.755), P_(a, 1.095, 1.600), P_(a, 1.105, -0.410), P_(a, 0.930, -0.565)], by(0.034, 0.029, 0.029), None, by(4, 7, 11), by(0.02, 0.085, 0.085)), 'steel' if i % 6 else 'copper', 'titan' if i % 6 else 'brass')
    for z in (1.18, 0.595, 0.01):   # hoops that keep the tubes apart
        for a0, a1 in ((12, 33), (57, 123), (147, 168), (192, 213), (237, 303), (327, 348)):
            sector(a0, a1, 1.118, 1.134, z - 0.022, z + 0.022, 'steel', 'graphite', 0, by(2, 6, 10))
    for a in (34.5, 55.5, 124.5, 145.5, 214.5, 235.5, 304.5, 325.5):   # posts of the bays, the hoops and the sheets hang on them
        put(box(0.030, 0.300, 0.060, S_(a) @ T(0, 0.980, 1.18)), 'steel', 'graphite')
        put(box(0.030, 0.300, 0.060, S_(a) @ T(0, 0.980, 0.01)), 'steel', 'graphite')
    # mains on the back, a beam below
    for x, r, key, alloy in ((-0.090, 0.050, 'steel', 'polished'), (0.090, 0.050, 'copper', 'own')):
        pipe([(x, 0.78, 1.90), (x, 0.985, 1.70), (x, 0.985, -0.50), (x, 0.80, -0.70)], r, key, alloy, ((1, 0.15), (1, 0.5), (1, 0.85)) if Q else (), 0.12)
    for z in (1.30, 0.60, -0.10):
        put(box(0.300, 0.140, 0.060, T(0, 0.915, z)), 'steel', 'graphite', 0.004 if Q else 0)
    put(box(0.240, 0.240, 2.30, T(0, -0.960, 0.60)), 'steel', 'graphite', 0.010 if Q else 0)
    bolted(0.52, 1.090, -0.79, 0.060, 36, 'steel', 'graphite', None, c)
    # a ring of bad conductors parts the cold vessel from the burner and holds the two together
    ring(0.58, 0.735, -0.800, -0.690, 'steel', 'titan', c, 0.004)
    for i in range(by(0, 12, 12)):
        put(rod(0.014, 0.170, S_(i * 30 + 15) @ T(0, 0.772, -0.745), 8), 'chrome', 'polished')
    # burner
    put(lathe([(0, -0.82), (0.860, -0.82), (0.925, -0.92), (0.940, -1.16), (0.890, -1.42), (0.810, -1.60), (0, -1.60)], c), 'steel', 'burnt')
    put(hoop(1.010, 0.019, T(0, 0, -0.915), c, by(5, 8, 12)), 'copper', 'own')
    n = by(7, 14, 14)
    for i in range(n):
        a = (i + 0.5) / n * 360
        put(box(0.090, 0.040, 0.120, S_(a) @ T(0, 0.950, -1.10)), 'steel', 'graphite')
        put(rod(0.021, 0.070, S_(a) @ T(0, 0.995, -1.10) @ TOY, by(5, 9, 14)), 'copper', 'brass')
        bar(P_(a, 1.005, -1.10), P_(a, 1.010, -0.92), 0.013, 'copper', 'own', by(4, 6, 8))
        holes(S_(a + 180 / n), 0.918, (-1.28, -1.38), 6, 3, 0.014)
    put(box(0.200, 0.150, 0.420, T(0, 0.945, -1.22), (0.80, 0.85)), 'steel', 'graphite', 0.006 if Q else 0)   # pylon of the tow lug
    bolted(0.58, 0.985, -1.66, 0.058, 34, 'steel', 'graphite', None, c)
    # hot barrel
    put(lathe([(0, -1.69), (0.800, -1.69), (0.845, -1.81), (0.820, -2.18), (0.715, -2.56), (0.685, -2.88), (0, -2.88)], c), 'steel', 'burnt')
    comb(0.826, 0.912, -2.12, -1.79, 46, 0, t=0.008, alloy='graphite')
    for z, r in ((-2.20, 0.850), (-2.46, 0.780), (-2.80, 0.725)):
        ring(0.60, r, z - 0.020, z + 0.020, 'steel', 'graphite', c, 0.004)
    posts(GPT, (20, 70, 110, 160, 200, 250, 290, 340), 2.00, 1.120)
    for z in (1.66, 0.60, -0.46) if not COARSE else ():
        posts(GPT, (-6, 6, 80, 100, 174, 186, 260, 280), z, 1.075 if z != 0.60 else 1.120, 0.040)
    posts(GPT, (20, 54, 126, 160, 200, 234, 306, 340), -0.79, 1.085)
    posts(GPT, (20, 54, 126, 160, 200, 234, 306, 340), -1.66, 0.980)


@part
def gpt_technik():
    """Controls in the four bays of the basket, on the cold vessel."""
    for s in SIDES:
        for m in (45, 135):
            for i, z in enumerate((1.18, 0.25)):
                if i == (m > 90):
                    board(0.25, 0.56, S_(s * m) @ T(0, 0.900, z), 111 + i + s + m)
                    stand(S_(s * m) @ T(0, 0.900, z), 0.075, ((-0.08, 0.20), (0.08, 0.20), (-0.08, -0.20), (0.08, -0.20)))
                else:
                    unit(0.25, 0.120, 0.50, S_(s * m) @ T(0, 0.915, z), 8)
                    stand(S_(s * m) @ T(0, 0.870, z), 0.045, ((-0.08, 0.15), (0.08, 0.15), (0, -0.16)))
            loom([P_(s * m, 0.960, 0.86), P_(s * (m + 3), 1.010, 0.72), P_(s * m, 0.950, 0.56)], 6, 0.008, 115 + s + m)
            loom([P_(s * (m - 5), 0.950, 0.88), P_(s * (m - 8), 0.990, 0.72), P_(s * (m - 5), 0.940, 0.54)], 8, 0.0075, 131 + s + m)
            junction(S_(s * (m + 1)) @ T(0, 0.832, 0.715), 0.120, 0.066, 0.170)
            louvre(0.250, 0.250, by(7, 9, 9), S_(s * m) @ T(0, 0.836, -0.215))
            hose([P_(s * (m - 5), 0.930, 1.50), P_(s * (m - 5), 1.000, 1.62), P_(s * (m - 5), 0.960, 1.74)], 0.024, 'copper', 'own')
            hose([P_(s * (m + 5), 0.930, -0.06), P_(s * (m + 5), 1.010, -0.24), P_(s * (m + 5), 0.960, -0.54)], 0.024)
        for a in (38, 142):
            pipe([P_(s * a, 1.00, -0.82), P_(s * a, 1.040, -0.98), P_(s * a, 1.000, -1.40), P_(s * a, 0.930, -1.62)], 0.024, 'steel', 'polished', ((1, 0.5),) if Q else (), 0.08)
        unit(0.17, 0.070, 0.20, S_(s * 66) @ T(0, 0.800, -2.34), 4)


@part
def gpt_flosse():
    """Short fin on the flank, drawn at the top: a swept wedge on a foot, an end plate."""
    fin(T(0, 1.235, 0), 0.290, (1.32, -0.34, 0.66, -0.30), (0.036, 0.016), 'hull', 0.10)
    put(box(0.110, 0.016, 0.960, T(0, 1.528, 0.18), (0.8, 0.9)), 'hull2', 'own', 0.004 if Q else 0)


@part
def gpt_stirn():
    """upper half of the cowl"""
    sheet(GPT, (-88.6, 88.6), (1.885, lambda u: 2.73), 'hull', th=0.018, grid=by((10, 2), (11, 3), (11, 3)), rim=0.046, bev=0.007, rivets=0.18, size=0.009)
    ply(GPT, (-46, 46), (2.04, 2.58), 'hull2', th=0.011, grid=(8, 2), rivets=0.17)
    for s in SIDES:
        gill(GPT, s * 66, 2.32, 0.30, 0.50, 9)
    locks(GPT, [(s * a, z) for s in SIDES for a in (10, 52, 82) for z in (1.95, 2.67)])


@part
def gpt_kinn():
    """lower half of the cowl"""
    sheet(GPT, (91.4, 268.6), (1.885, lambda u: 2.73), 'hull2', th=0.018, grid=by((10, 2), (11, 3), (11, 3)), rim=0.046, bev=0.007, rivets=0.18, size=0.009)
    for s in SIDES:
        gill(GPT, 180 + s * 30, 2.32, 0.44, 0.50, 9)


@part
def gpt_grat():
    """back between the doors, a tray for cables on it"""
    sheet(GPT, (-12.6, 12.6), (-0.735, 1.850), 'hull2', th=0.018, grid=(4, 7), rim=0.042, bev=0.006, rivets=0.18, size=0.009)
    for s in SIDES:
        put(box(0.016, 0.040, 1.90, GPT.frame(s * 6.2, 0.56, 0.020)), 'steel', 'graphite', 0.003 if Q else 0)
    for i in range(by(0, 7, 7)):
        put(box(0.262, 0.010, 0.040, GPT.frame(0, -0.30 + 0.285 * i, 0.038)), 'steel', 'titan', 0.002)
    for k, (x, key, alloy) in enumerate(((-0.055, 'copper', 'own'), (0.0, 'dark', 'own'), (0.055, 'steel', 'polished'))):
        put(box(0.034, 0.024, 1.88, GPT.frame(0, 0.56, 0.014) @ T(x, 0, 0)), key, alloy)


@part
def gpt_kiel():
    sheet(GPT, (167.4, 192.6), (-0.735, 1.850), 'hull', th=0.018, grid=(4, 7), rim=0.042, bev=0.006, rivets=0.18, size=0.009)
    gill(GPT, 180, 0.58, 0.28, 1.40, 16)


@both
def gpt_flanke(s):
    """narrow flank, the fin is bolted to it"""
    sheet(GPT, side(s, 77.4, 102.6), (-0.735, 1.850), 'hull', th=0.018, grid=(4, 7), rim=0.042, bev=0.006, rivets=0.18, size=0.009)
    ply(GPT, side(s, 80.5, 99.5), (-0.46, 1.42), 'hull2', th=0.011, grid=(3, 4), rivets=0.16)


@part
def gpt_heck():
    """upper stern, the tow lug stands on it"""
    sheet(GPT, (-60.4, 60.4), (-1.70, -0.775), 'hull', th=0.018, grid=(12, 4), rim=0.046, bev=0.007, rivets=0.18, size=0.009)
    for s in SIDES:
        gill(GPT, s * 38, -1.22, 0.36, 0.40, 7)


@part
def gpt_heckboden():
    sheet(GPT, (119.6, 240.4), (-1.70, -0.775), 'hull2', th=0.018, grid=(12, 4), rim=0.046, bev=0.007, rivets=0.18, size=0.009)
    gill(GPT, 180, -1.22, 0.52, 0.40, 7)


def tuer(s, a0, a1, key, key2, name):
    """Door of corrugated sheet in a flat border, two straps across its ridges, an evaporator coil on its inside"""
    m, l0 = (a0 + a1) / 2, -0.715

    def f():
        a = side(s, a0, a1)
        W = Welle(s * m, (a1 - a0) / 2 - 3.2, 6, 0.040, (-0.56, 1.70), *GPT.st)
        sheet(W, a, (lambda u: l0 + 0.13 * abs(2 * u - 1) ** 6, 1.838), key, th=0.014, lift=0.004, grid=by((14, 4), (14, 5), (14, 5)), rim=0.036, bev=0.003, rivets=0.21, size=0.008)
        for z in (1.36, 0.58, -0.20):
            sheet(GPT, side(s, a0 + 2.0, a1 - 2.0), (z - 0.060, z + 0.060), key2, th=0.014, lift=0.058, grid=(6, 1), rim=0, bev=0.004, rivets=0.0)
            for e in (a0 + 2.8, a1 - 2.8):
                put(box(0.050, 0.050, 0.100, GPT.frame(s * e, z, 0.030)), 'steel', 'graphite')
        if not COARSE:
            k, pts = by(5, 9, 9), []
            for i in range(k):   # coil, back and forth
                z = 1.56 - 2.02 * i / (k - 1)
                e = (a0 + 8, a1 - 8) if i % 2 else (a1 - 8, a0 + 8)
                for j in range(by(3, 5, 7)):
                    pts.append(GPT.p(s * (e[0] + (e[1] - e[0]) * j / (by(3, 5, 7) - 1)), z, -0.046))
            put(snake(pts, lambda _: 0.019, by(4, 6, 8)), 'copper', 'own')
        stiff(GPT, side(s, a0 + 2, a1 - 2), (-0.56, 1.78), 3, 4, 0.016, 0.034)
    hinged(GPT, s * m, 1.845, f, 0.94, ((-0.24, -0.084, -1.05), (0.24, -0.084, -1.05)), 7, name)


@both
def gpt_tuer(s):
    tuer(s, TUER[0], TUER[1], 'hull', 'hull2', 'gpt_tuer')


@both
def gpt_bodentuer(s):
    tuer(s, TUER[2], TUER[3], 'hull2', 'hull', 'gpt_bodentuer')


@both
def gpt_lenk(s):
    """steering flap on the flank of the stern, five short ridges in it"""
    def f():
        a = side(s, 62.0, 118.0)
        W = Welle(s * 90, 24, 5, 0.030, (-1.60, -0.86), *GPT.st)
        sheet(W, a, (lambda u: -1.70 + 0.10 * abs(2 * u - 1) ** 4, -0.795), 'hull', th=0.015, lift=0.003, grid=by((12, 3), (12, 4), (12, 4)), rim=0.038, bev=0.003, rivets=0.18, size=0.008)
        stiff(GPT, side(s, 64, 116), (-1.58, -0.84), 3, 3, 0.016, 0.034)
    hinged(GPT, s * 90, -0.795, f, 0.72, ((0, -0.078, -0.42),), 5, 'gpt_lenk')


@part
def gpt_ruder():
    paddle(0.44, 0.44, 0.26, 0.022, 'hull2', 0.10, 2)


GPT_ROHR = rund((-2.70, 0.830), (-2.30, 0.920), (-1.76, 0.985))


def _gpt_mantel(s):
    """half a corrugated jacket round the hot barrel"""
    W = Welle(s * 90, 80, 15, 0.022, (-2.66, -1.80), *GPT_ROHR.st)
    sheet(W, side(s, 2, 178), (-2.66, -1.78), 'hull', th=0.014, grid=by((30, 2), (30, 3), (30, 3)), rim=0.032, bev=0.003, rivets=0.0)
    for a in (16, 58, 122, 164):
        for z in (-1.90, -2.46):
            fuss(GPT_ROHR, (s * a,), z, 0.80)
    for z in (-1.90, -2.50):
        sheet(GPT_ROHR, side(s, 3, 177), (z - 0.035, z + 0.035), 'hull2', th=0.012, lift=0.036, grid=(10, 1), rim=0, bev=0.003)


for _s, _t in ((1, '1'), (-1, '2')):
    voll('gpt_voll_mantel' + _t)((lambda s: lambda: _gpt_mantel(s))(_s))

C_FAR.update(gpt_kern=2600, gpt_technik=240, gpt_flosse=50, gpt_stirn=90, gpt_kinn=90, gpt_grat=70, gpt_kiel=60, gpt_flanke1=60, gpt_flanke2=60, gpt_heck=70, gpt_heckboden=70, gpt_tuer1=170, gpt_tuer2=170, gpt_bodentuer1=170, gpt_bodentuer2=170, gpt_lenk1=90, gpt_lenk2=90, gpt_ruder=40)
C_FAR.update(vanta_kern=2600, vanta_technik=260, vanta_klaue=170, vanta_stirn=70, vanta_kinn=70, vanta_wange1=70, vanta_wange2=70, vanta_grat=40, vanta_kiel=40, vanta_lippe1=110, vanta_lippe2=110, vanta_heck=60, vanta_hecklippe1=50, vanta_hecklippe2=50, vanta_heckboden=70,
             vanta_scherbe1=130, vanta_scherbe2=130, vanta_unterscherbe1=130, vanta_unterscherbe2=130, vanta_lenk1=70, vanta_lenk2=70, vanta_ruder=40)
B_FAR.update(C_FAR)
