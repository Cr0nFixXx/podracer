# Gabbro TB-4, second draft (plan step 3ZF, issue 32, 30.12.2026: „zu klobig, die Front ist nicht gut, mehr wie das Anfangsdesign, die Finne ist fehlerhaft,
# keine Gitter oder Streben vor den Einlässen“). Own design: a tunnel borer that learned to fly. Round and tapered instead of an octagon, the mouth is open from
# wall to wall. What cuts the rock sits outside, twelve discs in pockets on the shoulder of a cast lip. Two coats with a toothed parting between chalk and
# granite; behind them gears, a ribbed block and eight slim jacks lie bare under the four shovels. Runs in the namespace of triebwerk.py, after block_a.py.


def girth(z):
    """outer radius of the hull along the engine"""
    return 1.215 + 0.02614 * z + 0.001536 * z * z


def parting(a):
    """toothed line between the two coats, eight teeth"""
    u = (a / 45.0) % 1.0
    return 2.50 + 0.17 * (abs(u * 2 - 1) * 2 - 1)


def coat(a0, a1, zb, zf, key, th=0.045, alloy='own', lift=0.0, bev=0.006):
    """bent plate of real thickness that follows `girth`; `zb`, `zf` = its rear and front edge, numbers or functions of the angle"""
    step = by(11.25, 7.5, 3.75)
    A = [a0] + [step * i for i in range(int(math.floor(a0 / step)) + 1, int(math.ceil(a1 / step))) if step * i - a0 > step * 0.3 and a1 - step * i > step * 0.3] + [a1]
    b = zb if callable(zb) else (lambda a: zb)
    f = zf if callable(zf) else (lambda a: zf)
    k, m = len(A) - 1, by(1, 4, 7)
    V = [P_(a, girth(z) + lift - s * th, z) for s in (0, 1) for j in range(m + 1) for a in A for z in (b(a) + (f(a) - b(a)) * j / m,)]
    ix = lambda s, j, i: s * (m + 1) * (k + 1) + j * (k + 1) + i
    F = [q for j in range(m) for i in range(k) for q in ((ix(0, j, i), ix(0, j, i + 1), ix(0, j + 1, i + 1), ix(0, j + 1, i)), (ix(1, j, i), ix(1, j + 1, i), ix(1, j + 1, i + 1), ix(1, j, i + 1)))]
    F += [q for i in range(k) for q in ((ix(0, 0, i), ix(1, 0, i), ix(1, 0, i + 1), ix(0, 0, i + 1)), (ix(0, m, i), ix(0, m, i + 1), ix(1, m, i + 1), ix(1, m, i)))]
    F += [q for j in range(m) for q in ((ix(0, j, 0), ix(0, j + 1, 0), ix(1, j + 1, 0), ix(1, j, 0)), (ix(0, j, k), ix(1, j, k), ix(1, j + 1, k), ix(0, j + 1, k)))]
    return put(raw(V, F), key, alloy, bev if Q else 0)


def studs(a0, a1, z, step=7.5, r=0.0125, lift=0.0):
    """row of screws round the hull"""
    n = int(round((a1 - a0) / step)) if Q else 0
    for i in range(n):
        a = a0 + (i + 0.5) * (a1 - a0) / n
        bolt(S_(a) @ T(0, girth(z) + lift, z) @ TOY, r, r * 0.8, 'chrome', 'polished')


def gabbro_kopf():
    """Cutter ring: twelve discs in saddles on the outer shoulder of the lip, a scraper between every two. Nothing of it reaches into the mouth."""
    for i in range(12):
        M = S_(15 + 30 * i) @ T(0, 1.246, 3.690) @ R('X', rad(-36))
        put(box(0.215, 0.085, 0.235, M @ T(0, -0.022, 0), (0.82, 0.84)), 'steel', 'graphite', 0.010 if Q else 0)
        for d in SIDES:
            put(box(0.030, 0.105, 0.150, M @ T(d * 0.078, 0.038, 0), (1, 0.62)), 'steel', 'iron', 0.006 if Q else 0)
        put(lathe([(0.036, -0.036), (0.070, -0.032), (0.076, -0.018), (0.098, 0), (0.076, 0.018), (0.070, 0.032), (0.036, 0.036)], by(10, 20, 32), M @ T(0, 0.046, 0) @ TOX, True), 'steel', 'polished')
        put(rod(0.032, 0.200, M @ T(0, 0.046, 0) @ TOX, by(6, 12, 18)), 'dark', 'graphite')
        B = S_(30 * i) @ T(0, 1.232, 3.760) @ R('X', rad(-46))
        put(box(0.135, 0.050, 0.190, B, (0.80, 0.86)), 'steel', 'burnt', 0.008 if Q else 0)
        put(box(0.092, 0.030, 0.105, B @ T(0, 0.034, 0.052), (0.86, 0.5)), 'steel', 'polished', 0.005 if Q else 0)


def gabbro_motor():
    """Lip, open duct, two coats, front frame, two gear stages with their planets, ribbed block, eight jacks, six pipes, stern with four jackets."""
    c = by(28, 56, 88)
    # lip: one casting, thick and round, the edge ground bright; behind it the duct
    put(lathe([(1.092, 3.36), (1.082, 3.58), (1.092, 3.76), (1.122, 3.865), (1.166, 3.902), (1.212, 3.880), (1.270, 3.760), (1.316, 3.600), (1.330, 3.470), (1.330, 3.392), (1.270, 3.360)], c, None, True), 'steel', 'iron')
    ring(1.126, 1.196, 3.884, 3.912, 'steel', 'polished', c, 0.010)
    put(lathe([(1.092, 2.40), (1.092, 3.40), (1.112, 3.40), (1.112, 2.40)], c, None, True), 'steel', 'titan')
    put(lathe([(1.105, 1.47), (1.146, 1.47), (1.168, 3.37), (1.105, 3.37)], c, None, True), 'dark', 'graphite')
    gabbro_bett()
    put(lathe([(0, 2.47), (1.100, 2.45), (1.100, 2.39), (0, 2.39)], c), 'dark', 'graphite')
    # coats: chalk in front, granite behind, their long joints staggered
    for i in range(4):
        a = 45 + 90 * i
        with blech('gabbro_stirn' + ('1' if i < 2 else '2')):
            coat(a - 44.6, a + 44.6, lambda q: parting(q) + 0.008, 3.350, 'hull2')
            studs(a - 44, a + 44, 3.290)
            if i % 2 == 0:
                for z in (2.84, 3.16):   # straps join the two coats of one side
                    coat(a + 45 - 5, a + 45 + 5, z - 0.05, z + 0.05, 'steel', 0.010, 'graphite', 0.010, 0.002)
        with blech('gabbro_mantel%d' % ((i - 1) % 4 + 1)):
            coat(a - 134.6, a - 45.4, 1.490, lambda q: parting(q) - 0.008, 'hull')
            studs(a - 134, a - 46, 1.550)
    for i in (0, 2, 3, 4, 5, 7):   # pads under the tips of the teeth take the thrust of the ring; the two places left out carry the signs
        with blech('gabbro_mantel%d' % (i // 2 + 1)):
            coat(45 * i + 22.5 - 7.0, 45 * i + 22.5 + 7.0, 1.700, 2.140, 'hull' if i % 2 else 'steel', 0.030, 'own' if i % 2 else 'iron', 0.016, 0.005)
            for z in (1.76, 2.08) if Q else ():
                for d in (-4.4, 4.4):
                    bolt(S_(45 * i + 22.5 + d) @ T(0, girth(z) + 0.018, z) @ TOY, 0.015, 0.012, 'chrome', 'polished')
    # front frame
    put(lathe([(0.50, 1.36), (1.140, 1.36), (1.176, 1.39), (1.176, 1.47), (1.140, 1.50), (0.50, 1.50)], c, None, True), 'steel', 'iron', 0.008 if Q else 0)
    for i in range(by(0, 30, 40)):
        bolt(P_and(i / by(1, 30, 40) * 360, 1.112, 1.360) @ R('X', math.pi), 0.016, 0.013, 'chrome', 'polished')
    # gears: toothed rings, five planets in their housings between them
    for z0, z1, r, teeth in ((1.32, 1.06, 0.990, 60), (0.46, 0.24, 0.900, 52)):
        put(lathe([(0.30, z0), (r, z0), (r, z1), (0.30, z1)], c, None, True), 'steel', 'graphite', 0.006 if Q else 0)
        k = teeth // 4 if COARSE else by(teeth // 2, teeth, teeth)
        for i in range(k):
            put(box(TAU * r / k * 0.56, 0.076, (z0 - z1) * 0.88, S_(i / k * 360) @ T(0, r + 0.030, (z0 + z1) / 2), (0.56, 1)), 'steel', 'polished' if teeth > 55 else 'titan')
    put(lathe([(0, 1.08), (0.790, 1.06), (0.830, 0.98), (0.830, 0.56), (0.790, 0.48), (0, 0.46)], c), 'steel', 'iron')
    for i in range(5):
        M = P_and(36 + i * 72, 0.705, 0.76)
        put(lathe([(0, 0.24), (0.110, 0.24), (0.205, 0.20), (0.226, 0.14), (0.226, -0.24), (0, -0.24)], by(12, 26, 40), M), 'steel', 'graphite', 0.007 if Q else 0)
        bolted(0.196, 0.262, -0.08, 0.044, 12, 'steel', 'titan', M, by(12, 26, 40))
        put(lathe([(0, 0.285), (0.062, 0.280), (0.080, 0.25), (0.080, 0.22), (0, 0.22)], by(8, 16, 24), M), 'copper', 'brass')
    # block: a casting full of fins, a painted cover on its back and under its belly
    put(lathe([(0, 0.27), (0.795, 0.25), (0.826, 0.17), (0.826, -0.52), (0.780, -0.62), (0, -0.64)], c), 'steel', 'iron', 0.010 if Q else 0)
    comb(0.815, 0.928, -0.50, 0.15, by(30, 72, 84), 0, t=0.011, alloy='graphite')
    for a in (0, 180):
        put(box(0.36, 0.055, 0.56, S_(a) @ T(0, 0.948, -0.17), (0.94, 0.95)), 'hull2', bev=0.010 if Q else 0)
        for x in (-0.145, 0.145) if Q else ():
            for z in (-0.40, -0.17, 0.06):
                bolt(S_(a) @ T(x, 0.974, z) @ TOY, 0.013, 0.010, 'chrome', 'polished')
    # jacks: two on each side of every open strip between the shovels
    for i, a in enumerate((-15, 15, 75, 105, 165, 195, 255, 285)):
        p, q = P_(a, 1.112, 1.40), P_(a, 1.082, -1.46)
        for z, r in ((1.33, 1.098), (-1.40, 1.075)):
            put(box(0.130, 0.120, 0.130, S_(a) @ T(0, r, z)), 'steel', 'graphite', 0.010 if Q else 0)
        bar(p.lerp(q, 0.03), p.lerp(q, 0.58), 0.050, 'dark' if i % 2 else 'steel', 'graphite' if i % 2 else 'own', by(8, 14, 22))
        bar(p.lerp(q, 0.56), p.lerp(q, 0.97), 0.029, 'chrome', 'polished', by(6, 12, 18))
        for t in (0.07, 0.31, 0.56):
            band(p.lerp(q, t), q - p, 0.051, 0.040, 'steel', 'titan')
        pipe([p.lerp(q, 0.08) + S_(a) @ Vector((0.062, 0.010, 0)), p.lerp(q, 0.12) + S_(a) @ Vector((0.084, 0.026, 0)), p.lerp(q, 0.48) + S_(a) @ Vector((0.084, 0.026, 0)), p.lerp(q, 0.54) + S_(a) @ Vector((0.062, 0.010, 0))], 0.0105, 'copper', 'own', [(1, 0.3), (1, 0.7)])
    # manifold and six pipes into the stern
    put(lathe([(0, -0.60), (0.740, -0.60), (0.780, -0.68), (0.560, -1.00), (0.460, -1.56), (0, -1.56)], c), 'steel', 'burnt')
    for i in range(6):
        a = 30 + 60 * i
        P = [P_(a, 0.560, -0.58), P_(a, 0.640, -0.82), P_(a, 0.800, -1.12), P_(a, 0.790, -1.60)]
        pipe(P, 0.196, 'steel', 'burnt' if i % 2 else 'titan', (), 0.26, by(9, 18, 28))
        for j, t in ((0, 0.7), (1, 0.5), (2, 0.45)):
            ring(0.186, 0.224, -0.018, 0.018, 'steel', 'graphite', by(9, 18, 28), 0.004, at(P[j].lerp(P[j + 1], t), P[j + 1] - P[j]))
    # rear frame, stern: hot barrel, four jackets, two bare pipes on each flank
    put(lathe([(0.40, -1.62), (1.128, -1.62), (1.168, -1.59), (1.168, -1.49), (1.128, -1.46), (0.40, -1.46)], c, None, True), 'steel', 'iron', 0.008 if Q else 0)
    put(lathe([(0.90, -3.95), (1.050, -3.95), (1.062, -3.80), (1.035, -1.60), (0.90, -1.60)], c, None, True), 'dark', 'burnt')
    for z, r in ((-1.70, 1.128), (-2.74, 1.120), (-3.55, 1.112), (-3.92, 1.128)):
        ring(1.030, r, z - 0.030, z + 0.030, 'steel', 'graphite', c, 0.006)
    gabbro_lauf(c)
    for i in range(4):
        a = 45 + 90 * i
        with blech('gabbro_heck%d' % (i + 1)):
            coat(a - 25, a + 25, -2.700, -1.745, 'hull2' if i % 2 else 'hull', 0.030)
            coat(a - 25, a + 25, -3.505, -2.780, 'hull' if i % 2 else 'hull2', 0.030)
            studs(a - 24, a + 24, -1.80, 8.0, 0.0115)
            studs(a - 24, a + 24, -3.45, 8.0, 0.0115)
        with blech('gabbro_heck%d' % (i + 1)):   # straps across the frame between them
            for d in (-15, 15):
                coat(a + d - 3, a + d + 3, -2.870, -2.610, 'steel', 0.010, 'graphite', 0.010, 0.002)
    for s in SIDES:
        for d in (-9.5, 9.5):
            pipe([P_(s * 90 + d, 0.930, -1.56), P_(s * 90 + d, 1.050, -1.86), P_(s * 90 + d, 1.050, -3.30), P_(s * 90 + d, 0.960, -3.56)], 0.088, 'steel', 'burnt' if d > 0 else 'titan', [(1, 0.12), (1, 0.5), (1, 0.88)], 0.20, by(8, 16, 24))
        fin(S_(s * 45) @ T(0, 1.140, 0), 0.52, (-1.96, -2.86, -2.34, -2.88), (0.050, 0.026), 'hull2', 0.16)


def gabbro_technik():
    """In the open strips and under the shovels: electronics, oil coolers, filters, open cables and hoses; grilles on the coats and the jackets."""
    put(rod(0.84, 1.70, T(0, 0, 0.32), 24), 'ghost')
    put(rod(1.10, 1.90, T(0, 0, 2.42), 24), 'ghost')
    put(rod(0.62, 1.00, T(0, 0, -1.08), 24), 'ghost')
    put(rod(1.03, 2.20, T(0, 0, -2.76), 24), 'ghost')
    for s in SIDES:
        board(0.29, 0.40, S_(s * 90) @ T(0, 0.905, 0.80), 101 + s)
        cooler(0.31, 0.095, 0.50, 26, S_(s * 90) @ T(0, 0.945, -0.16))
        cooler(0.28, 0.085, 0.42, 22, S_(s * 135) @ T(0, 0.925, 0.76), 'steel', 'titan')
        louvre(0.40, 0.50, 11, S_(s * 90) @ T(0, girth(1.90) - 0.012, 1.90) @ R('X', rad(-1.8)))
        louvre(0.38, 0.52, 11, S_(s * 135) @ T(0, girth(-2.22) - 0.004, -2.22) @ R('X', rad(-1.2)))
        grid(0.36, 0.40, 9, 9, S_(s * 135) @ T(0, girth(-3.14) - 0.004, -3.14))
        junction(S_(s * 45) @ T(0, 0.900, 0.78), 0.17, 0.085, 0.24)
        junction(S_(s * 45) @ T(0, 0.945, -0.16), 0.15, 0.075, 0.20)
        valve(S_(s * 45) @ T(0.20, 0.930, 0.34), 0.034)
        loom([P_(s * 45, 0.960, 0.64), P_(s * 48, 1.030, 0.50), P_(s * 48, 1.030, 0.12), P_(s * 45, 1.000, -0.04)], 7, 0.0092, 103 + s)
        loom([P_(s * 41, 0.960, 0.92), P_(s * 38, 1.050, 1.08), P_(s * 36, 1.060, 1.26), P_(s * 36, 1.090, 1.38)], 8, 0.0096, 105 + s)
        loom([P_(s * 83, 0.960, 0.58), P_(s * 80, 1.030, 0.44), P_(s * 79, 1.040, -0.30), P_(s * 80, 1.050, -0.90), P_(s * 82, 1.060, -1.46)], 6, 0.0092, 107 + s)
        hose([P_(s * 97, 0.960, 0.62), P_(s * 99, 1.040, 0.48), P_(s * 99, 1.040, 0.26), P_(s * 95, 0.990, 0.12)], 0.034)
        hose([P_(s * 86, 0.990, -0.44), P_(s * 85, 1.040, -0.62), P_(s * 95, 1.020, -0.96), P_(s * 100, 0.990, -1.44)], 0.034, 'steel', 'titan')
        hose([P_(s * 130, 0.960, 0.52), P_(s * 126, 1.040, 0.36), P_(s * 124, 1.030, -0.40), P_(s * 122, 0.900, -0.86)], 0.030, 'copper', 'own')
        hose([P_(s * 5, 0.985, 0.12), P_(s * 6, 1.040, 0.26), P_(s * 7, 1.030, 0.92), P_(s * 7, 1.080, 1.38)], 0.026)
        for d, z, r in ((8, 0.86, 0.080), (-8, 0.62, 0.068)):   # oil filters in the strip on the back
            put(lathe([(0, 0), (r, 0), (r, 0.12), (r * 0.72, 0.155), (r * 0.72, 0.19), (0, 0.19)], by(8, 20, 30), S_(s * d) @ T(0, 0.815, z) @ TOY), 'copper' if z > 0.7 else 'dark', 'brass' if z > 0.7 else 'graphite', 0.005 if Q else 0)
    loom([P_(a, 1.186, -1.540) for a in range(-150, 151, 15)], 6, 0.0088, 111, 0.10)
    louvre(0.34, 0.62, 13, S_(180) @ T(0, 1.075, -2.24))
    board(0.26, 0.34, S_(180) @ T(0, 0.905, 0.80), 109)


def gabbro_schaufel():
    """Shovel: a thick cast plate bent like the hull, with wear strips and five teeth, as on the bucket of a loader."""
    r = 1.30
    drop = lambda x: r - math.sqrt(max(0.0, r * r - x * x))
    put(sheet_(r, ((0.0, 0.84, 0.0), (-0.24, 0.94, 0.0), (-1.50, 0.98, -0.012), (-1.76, 0.90, -0.026)), 0.048), 'hull', bev=0.012 if Q else 0)
    for x in (-0.30, 0.0, 0.30):
        put(box(0.120, 0.032, 1.34, T(x, 0.004 - drop(x), -0.86) @ R('Z', -x / r), (0.8, 0.97)), 'hull2' if x else 'steel', 'own' if x else 'iron', 0.009 if Q else 0)
        for z in (0.30, 0.62, 0.94, 1.26) if Q else ():
            bolt(T(x, 0.019 - drop(x), -z) @ TOY, 0.018, 0.012)
    n = by(3, 5, 5)
    for i in range(n):
        x = 0.80 * ((i + 0.5) / n - 0.5)
        d = -0.052 - drop(x)
        put(box(0.110, 0.074, 0.150, T(x, d + 0.005, -1.76)), 'steel', 'graphite', 0.008 if Q else 0)
        put(raw([(x - 0.045, d - 0.028, -1.80), (x + 0.045, d - 0.028, -1.80), (x + 0.045, d + 0.034, -1.80), (x - 0.045, d + 0.034, -1.80), (x - 0.028, d - 0.017, -1.985), (x + 0.028, d - 0.017, -1.985), (x + 0.028, d - 0.004, -1.985), (x - 0.028, d - 0.004, -1.985)], HEXA), 'steel', 'polished', 0.005 if Q else 0)
    under(r, 0.84, -0.08, -1.66, 0.048, (-0.32, -0.11, 0.11, 0.32), 5, ((-0.24, -0.92), (0.24, -0.92)), 6, 0.052)


def gabbro_finne():
    """Fin on the back, foot at the origin, z forward: a spar with a steel edge, granite below and chalk above with the toothed parting of the hull, a lamp
    strip under the tip, a rudder on three hinges. (Until 30.12.2026 two rough slabs of different height stood here, with holes like eyes.)"""
    zf, zb, th = lambda y: 0.90 - 0.96 * y, lambda y: -0.36 - 0.38 * y, lambda y: 0.066 - 0.036 * y
    def row(y, dz=0.0):
        a, b, t = zf(y), zb(y), th(y)
        half = [(0.0, a), (t * 0.60, a - (a - b) * 0.07), (t, a - (a - b) * 0.30), (t * 0.84, a - (a - b) * 0.66), (t * 0.40, b)]
        return [(x, y + dz * (z - b), z) for x, z in half] + [(-x, y + dz * (z - b), z) for x, z in reversed(half[1:])]
    put(loft([row(y) for y in (0.040, 0.200, 0.360)] + [row(0.500, 0.10)]), 'hull', bev=0.004 if Q else 0)
    put(loft([row(0.516, 0.10), row(0.700), row(0.840), row(0.960)]), 'hull2', bev=0.004 if Q else 0)
    put(tube([(0, 0.030, zf(0.030) + 0.004), (0, 0.480, zf(0.480) + 0.004), (0, 0.965, zf(0.965) + 0.004)], 0.0155, None, by(5, 9, 14)), 'steel', 'polished')
    put(box(0.082, 0.026, zf(0.96) - zb(0.96) + 0.04, T(0, 0.972, (zf(0.96) + zb(0.96)) / 2), (0.7, 0.94)), 'steel', 'graphite', 0.006 if Q else 0)
    put(box(0.250, 0.075, 1.44, T(0, 0.004, 0.24), (0.66, 0.95)), 'steel', 'iron', 0.010 if Q else 0)
    for d in SIDES:
        for i in range(by(0, 7, 7)):
            bolt(T(d * 0.096, 0.026, -0.36 + i * 0.20) @ R('Z', -d * rad(48)) @ TOY, 0.015, 0.012, 'chrome', 'polished')
        put(box(0.012, 0.034, 0.30, T(d * (th(0.83) + 0.001), 0.83, -0.30)), 'dark', 'graphite', 0.003 if Q else 0)
        put(box(0.008, 0.018, 0.26, T(d * (th(0.83) + 0.008), 0.83, -0.30)), 'glow')
    # rudder
    t = lambda y: th(y) * 0.40
    put(loft([[(t(y), y, zb(y) - 0.022), (0.006, y, zb(y) - 0.30 + 0.06 * y), (-0.006, y, zb(y) - 0.30 + 0.06 * y), (-t(y), y, zb(y) - 0.022)] for y in (0.120, 0.500, 0.900)]), 'hull', bev=0.003 if Q else 0)
    bar((0, 0.080, zb(0.080) - 0.010), (0, 0.940, zb(0.940) - 0.010), 0.014, 'chrome', 'polished', by(6, 10, 14))
    for y in (0.180, 0.520, 0.850):
        bar((0, y - 0.030, zb(y - 0.030) - 0.010), (0, y + 0.030, zb(y + 0.030) - 0.010), 0.026, 'dark', 'graphite', by(6, 12, 18))
    ram((0.052, 0.110, -0.12), (0.034, 0.200, zb(0.20) - 0.080), 0.014, 0.55)
    pipe([(-0.050, 0.055, 0.30), (-0.074, 0.110, 0.18), (-0.066, 0.200, -0.10), (-0.044, 0.260, -0.36)], 0.0085, 'copper', 'own', [(1, 0.4)])
