# Block E (02.01.2027, issue 53): Dorn Manta. Built like block D, all designs are our own. Runs in the namespace of triebwerk.py, after block_d.py.
#   A flat ray. Ram air runs through two tube coolers as wide as a table, a slim turbine between them does the work. Four slats, each wider than a man is tall, lie across the whole back: when it brakes they
#   rise one after another, a wave runs from the shoulders to the stern.
MANTA = Skin((-4.30, 1.34, 0.36, 0.36, 5.0), (-3.70, 1.42, 0.435, 0.435, 4.0), (-2.40, 1.49, 0.49, 0.49, 3.1), (-0.40, 1.50, 0.51, 0.51, 2.7), (1.20, 1.47, 0.505, 0.505, 2.6), (2.60, 1.33, 0.455, 0.455, 2.7), (3.60, 1.13, 0.39, 0.39, 3.0), (4.30, 1.00, 0.335, 0.335, 3.4))
MA_Z = tuple(1.600 - 0.990 * i for i in range(4))     # hinges of the wave
MA_L = 1.040                                          # length of a slat
MA_BREIT = 1.300                                      # its half width


class Deck(Skin):
    """Back (up = 1) or belly (-1) of a flat body: the first coordinate of a place is its distance from the middle in metres, not an angle"""

    def __init__(self, base, up):
        self.base, self.up, self.st = base, up, base.st

    def high(self, x, z):
        w, u, l, n = self.base.row(z)
        return (u if self.up > 0 else l) * max(1e-4, 1 - min(0.9999, abs(x) / w) ** n) ** (1 / n)

    def r(self, a, z):
        return 180 / math.pi    # (so that `sheet` measures its width in metres)

    def n(self, a, z):
        e = 0.012
        dx, dz = (self.high(a + e, z) - self.high(a - e, z)) / (2 * e), (self.high(a, z + e) - self.high(a, z - e)) / (2 * e)
        return Vector((-dx, self.up, -dz)).normalized()

    def p(self, a, z, lift=0.0):
        q = Vector((a, self.up * self.high(a, z), z))
        return q + self.n(a, z) * lift if lift else q

    def frame(self, a, z, lift=0.0):
        y = self.n(a, z)
        f = (Vector((0, 0, 1)) - y * y.z).normalized()
        x = y.cross(f)
        p = self.p(a, z, lift)
        return Matrix(((x.x, y.x, f.x, p.x), (x.y, y.y, f.y, p.y), (x.z, y.z, f.z, p.z), (0, 0, 0, 1)))


class Grat(Deck):
    """the back with its spine: a soft ridge that grows out of the bow and sinks into the stern"""

    def high(self, x, z):
        t = lambda a, b: min(1.0, max(0.0, (z - a) / (b - a)))
        k = t(4.05, 3.10) * t(-3.70, -2.50)
        return super().high(x, z) + 0.050 * k * k * (3 - 2 * k) * math.exp(-(x / 0.150) ** 2)


RUECKEN, BAUCH, GLATT = Grat(MANTA, 1), Deck(MANTA, -1), Deck(MANTA, 1)


class Schuppe(Grat):
    """a slat swells towards its tail and lies on the next one"""

    def __init__(self, base, z1):
        super().__init__(base, 1)
        self.z1 = z1

    def high(self, x, z):
        t = min(1.0, max(0.0, (self.z1 - 0.10 - z) / (MA_L - 0.10)))
        return super().high(x, z) + 0.034 * t * t * (3 - 2 * t)


def reifen(prof, n, key, alloy='own', bev=0.0):
    """closed profile (depth under the skin, station) led once round the flat body"""
    m, v, f = len(prof), [], []
    for d, z in prof:
        v += [MANTA.p(360 * i / n, z, -d) for i in range(n)]
    for j in range(m):
        q = (j + 1) % m
        f += [(j * n + i, j * n + (i + 1) % n, q * n + (i + 1) % n, q * n + i) for i in range(n)]
    put(raw(v, f), key, alloy, bev)


@part
def manta_kern():
    """Letterbox with its lip, eleven frames and eight stringers, a slim turbine down the middle, a tube cooler on either side, the box of the slot nozzle"""
    c, k = 40 if COARSE else by(56, 80, 112), by(12, 28, 44)
    reifen([(0.140, 4.080), (0.132, 4.220), (0.100, 4.305), (0.048, 4.318), (0.010, 4.255), (0.004, 4.100), (0.050, 4.060)], c, 'steel', 'polished')
    reifen([(0.140, 4.120), (0.160, 3.420), (0.182, 3.420), (0.164, 4.120)], c, 'steel', 'anodised')
    put(prism([tuple(MANTA.p(360 * i / c, 3.44, -0.10))[:2] for i in range(c)], 3.400, 3.440), 'dark', 'graphite')
    for s in SIDES:   # guide vanes in front of the coolers, a strip of light over them
        for i in range(by(5, 10, 14)):
            x = 0.400 + 0.540 * i / (by(5, 10, 14) - 1)
            put(box(0.014, 0.460, 0.210, T(s * x, 0, 3.560) @ R('Y', -s * 0.24)), 'steel', 'titan', 0.003 if Q == 2 else 0)
        for y in (-0.10, 0.10):
            put(box(0.620, 0.012, 0.100, T(s * 0.670, y, 3.580)), 'steel', 'graphite')
        put(box(0.560, 0.012, 0.016, T(s * 0.670, 0.228, 3.700)), 'glow')
    for z in (3.300, 2.460, *(h + 0.030 for h in MA_Z), -2.420, -3.180, -3.860):
        reifen([(0.040, z - 0.017), (0.040, z + 0.017), (0.112, z + 0.017), (0.112, z - 0.017)], by(28, 56, 80), 'steel', 'graphite', 0.003 if Q == 2 else 0)
    for D_ in (RUECKEN, BAUCH):
        for x in (-1.180, -0.420, 0.420, 1.180):
            f = lambda z, x=x: x * MANTA.row(z)[0] / 1.5
            n = by(5, 9, 14)
            rows = []
            for i in range(n + 1):
                z = 3.300 - 7.160 * i / n
                M = D_.frame(f(z), z, 0)
                rows.append([M @ Vector((e, d, 0)) for e, d in ((-0.024, -0.044), (0.024, -0.044), (0.018, -0.108), (-0.018, -0.108))])
            put(loft(rows), 'steel', 'iron', 0.003 if Q else 0)
    # turbine
    put(lathe([(0.268, 3.640), (0.290, 3.640), (0.300, 3.560), (0.300, 3.300), (0.268, 3.300)], k, None, True), 'steel', 'polished')
    put(lathe([(0, 3.380), (0.276, 3.380), (0.300, 3.240), (0.318, 2.400), (0.318, 1.240), (0.282, 1.080), (0.282, 0.060), (0.330, -0.160), (0.338, -1.260), (0.300, -1.460), (0.300, -2.360), (0.240, -2.620), (0, -2.620)], k), 'steel', 'titan')
    for i in range(by(5, 9, 9)):
        z = 3.060 - 0.205 * i * by(2, 1, 1)
        ring(0.290, 0.336, z - 0.013, z + 0.013, 'steel', 'graphite', k, 0.003)
    for z, r in ((1.160, 0.352), (-0.040, 0.352), (-1.360, 0.366), (-2.380, 0.344)):
        bolted(0.240, r, z, 0.044, 16, 'steel', 'graphite', None, k)
    for i in range(by(0, 10, 10)):
        a = i * 36 + 18
        put(rod(0.018, 0.060, S_(a) @ T(0, 0.346, -0.320) @ TOY, by(5, 8, 12)), 'copper', 'brass')
        pipe([P_(a, 0.372, -0.320), P_(a + 8, 0.392, -0.260), P_(a + 8, 0.376, -0.140)], 0.0085, 'copper', 'own')
    put(hoop(0.346 if COARSE else 0.376, 0.012, T(0, 0, -0.130), k, by(4, 6, 9)), 'copper', 'own')
    for i in range(by(2, 5, 5)):
        put(hoop(0.318, 0.016, T(0, 0, -1.560 - 0.150 * i * by(2, 1, 1)), k, by(4, 6, 9)), 'copper', 'burnt' if i % 2 else 'own')
    # two tube coolers: a pipe that runs to and fro in two layers, sheets through it, a header along either side
    for s in SIDES:
        for y, off in ((0.265, 0.0), (0.060, 0.090)):
            m, pts = by(9, 20, 20), []
            dz = 3.600 / (m - 1)
            for i in range(m):
                z = 1.480 - off - dz * i
                a, b = (0.500, 1.120) if i % 2 == 0 else (1.120, 0.500)
                pts += [Vector((s * a, y, z)), Vector((s * b, y, z))]
            put(tube(pts, 0.030 if Q else 0.036, None, by(5, 7, 12), min(0.080, dz * 0.44) if Q else None), 'copper', 'own')
        for i in range(by(0, 9, 14)):
            x = 0.560 + 0.500 * i / (by(2, 9, 14) - 1)
            put(box(0.005, 0.330, 3.720, T(s * x, 0.160, -0.330)), 'steel', 'titan')
        for x in (0.455, 1.175):
            put(snake([(s * x, 0.160, 1.640), (s * x, 0.160, 1.200), (s * x, 0.160, -1.900), (s * x, 0.160, -2.260)], lambda _: 0.040, by(6, 12, 18)), 'steel', 'polished')
            for z in (1.400, 0.200, -1.000, -2.100) if Q else ():
                put(box(0.110, 0.110, 0.036, T(s * x, 0.160, z)), 'dark', 'graphite', 0.004)
        for z in (2.380, 1.950):   # ram air bends down into the coolers
            put(box(0.640, 0.260, 0.030, T(s * 0.790, 0.040, z) @ R('X', -0.5)), 'steel', 'iron', 0.003 if Q == 2 else 0)
    put(box(2.560, 0.030, 5.700, T(0, -0.230, 0.300)), 'dark', 'graphite')
    for x in (-0.850, 0, 0.850):   # pressure tanks on the floor, two saddles and a valve each: what the open belly plate shows
        r, y = 0.075, -0.318
        put(lathe([(0, 1.340), (0.030, 1.336), (0.062, 1.300), (r, 1.230), (r, -1.630), (0.062, -1.700), (0.030, -1.736), (0, -1.740)], by(10, 20, 32), T(x, y, 0)), 'steel', 'titan' if x else 'polished')
        for z in (0.800, -0.200, -1.200):
            put(lathe([(r - 0.004, z + 0.030), (r + 0.010, z + 0.030), (r + 0.010, z - 0.030), (r - 0.004, z - 0.030)], by(10, 20, 32), T(x, y, 0), True), 'copper', 'brass')
            put(box(0.190, 0.060, 0.060, T(x, -0.258, z)), 'steel', 'graphite', 0.004 if Q else 0)
        put(rod(0.016, 0.120, T(x, y, 1.390), by(6, 10, 14)), 'copper', 'own')
        put(box(0.050, 0.050, 0.060, T(x, y, 1.440)), 'dark', 'graphite', 0.004 if Q else 0)
    for x in (-0.760, 0, 0.760):   # lift coils in the belly
        M = T(x, -0.300, -2.180) @ R('X', HALF)
        put(lathe([(0, 0), (0.250, 0), (0.250, 0.090), (0.216, 0.118), (0.196, 0.086), (0, 0.086)], by(12, 28, 40), M), 'dark', 'graphite')
        for r in (0.060, 0.105, 0.150) if Q else ():
            put(hoop(r, 0.016, M @ T(0, 0, 0.094), by(10, 22, 36), by(4, 6, 8)), 'copper', 'own')
    for s in SIDES:   # arm of the electrode, it stands on the header of the cooler
        put(box(0.070, 0.240, 0.140, T(s * 1.190, 0.070, 1.300)), 'steel', 'graphite', 0.006 if Q else 0)
        put(box(0.340, 0.090, 0.140, T(s * 1.320, -0.010, 1.300), (0.95, 0.8)), 'steel', 'graphite', 0.008 if Q else 0)
    put(box(0.180, 0.150, 0.460, T(0, 0.395, -3.060), (0.8, 0.94)), 'steel', 'graphite', 0.008 if Q else 0)   # foot of the tow eye, between two frames
    for z in (-2.900, -3.220):
        put(box(0.060, 0.300, 0.050, T(0, 0.230, z)), 'steel', 'titan', 0.004 if Q else 0)
    # slot nozzle
    for y in SIDES:
        put(box(2.500, 0.050, 0.720, T(0, y * 0.262, -3.960)), 'dark', 'graphite', 0.006 if Q else 0)
        put(box(0.070, 0.500, 0.720, T(y * 1.235, 0, -3.960)), 'dark', 'graphite', 0.006 if Q else 0)
        for i in range(by(4, 9, 11)):
            x = -1.080 + 2.160 * i / (by(4, 9, 11) - 1)
            put(box(0.030, 0.052, 0.560, T(x, y * 0.302, -3.940)), 'steel', 'graphite', 0.004 if Q == 2 else 0)
    put(box(2.420, 0.480, 0.040, T(0, 0, -3.640)), 'dark', 'graphite')
    for x in (-0.620, 0, 0.620):   # splitters in the slot, the middle one carries its plug
        put(box(0.036, 0.480, 0.640, T(x, 0, -3.960)), 'steel', 'titan', 0.006 if Q else 0)


@both
def manta_lappen(s):
    """Lobe beside the mouth, as rays have them: it reaches 0.8 m ahead, bends inwards and leads the air into the letterbox. Bare leading edge, three stiffeners inside"""
    way = [(1.100, 0.000, 3.240, 0.200, 0.036), (1.110, -0.005, 3.860, 0.265, 0.062), (1.100, -0.015, 4.300, 0.262, 0.064), (1.045, -0.035, 4.680, 0.205, 0.050), (0.950, -0.065, 4.960, 0.130, 0.034), (0.840, -0.100, 5.120, 0.050, 0.016)]
    n, m = by(3, 5, 8), by(10, 22, 36)
    at = [Vector((s * x, y, z)) for x, y, z, _, _ in way]

    def spot(t):
        i = min(len(way) - 2, int(t))
        f = t - i
        g = lambda k: (lambda a, b, c, d: 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3))(*(way[min(len(way) - 1, max(0, i + q))][k] for q in (-1, 0, 1, 2)))
        return Vector((s * g(0), g(1), g(2))), g(3), g(4)

    def row(t, h_=1.0, w_=1.0, off=0.0):
        p, h, w = spot(t)
        f = (spot(min(4.999, t + 0.05))[0] - spot(max(0.0, t - 0.05))[0]).normalized()
        x = Vector((0, 1, 0)).cross(f).normalized()
        u = f.cross(x)
        return [p + u * (math.sin(TAU * i / m) * h * h_) + x * (math.cos(TAU * i / m) * abs(math.cos(TAU * i / m)) ** 0.25 * w * w_ + off) for i in range(m)]
    T_ = [4.999 * i / (n * 5) for i in range(n * 5 + 1)]
    put(loft([row(t) for t in T_]), 'dark', 'graphite', 0)
    put(snake([spot(t)[0] + Vector((0, 1, 0)) * spot(t)[1] * 0.985 for t in T_[1:]], lambda t: 0.014 - 0.007 * t, by(4, 7, 11)), 'steel', 'polished')
    put(snake([spot(t)[0] - Vector((0, 1, 0)) * spot(t)[1] * 0.985 for t in T_[1:]], lambda t: 0.014 - 0.007 * t, by(4, 7, 11)), 'steel', 'polished')
    for t in (1.2, 2.0, 2.8) if Q else ():   # ribs on the inside, a seam light between them
        a = row(t, 0.90, 1.10)
        put(tube([a[int(m * q) % m] for q in (((0.34, 0.42, 0.50, 0.58, 0.66)) if s > 0 else (0.16, 0.08, 0.0, 0.92, 0.84))], 0.011, None, by(4, 6, 9)), 'steel', 'graphite')
    put(box(0.020, 0.018, 0.620, T(s * 1.172, -0.006, 4.020) @ R('Y', s * 0.01)), 'glow')


@part
def manta_kinn():
    """Lower lip: a wing that bends up to the lobes, held by four brackets. It keeps the air under the bow out of the intake"""
    n, m = by(8, 20, 32), by(8, 16, 24)
    rows = []
    for i in range(n + 1):
        u = -1 + 2 * i / n
        c, y, z = 0.560 - 0.230 * abs(u) ** 2.4, -0.475 + 0.200 * abs(u) ** 3.0, 4.330 - 0.260 * u * u
        rows.append([Vector((u * 1.070, y + 0.026 * math.sin(TAU * k / m) * (0.55 + 0.45 * math.cos(TAU * k / m)), z + c * 0.5 * (math.cos(TAU * k / m) - 1) + 0.060)) for k in range(m)])
    put(loft(rows), 'dark', 'graphite', 0)
    put(snake([(r[0] + Vector((0, 0, 0.002))) for r in rows], lambda t: 0.011, by(4, 6, 9)), 'steel', 'polished')
    for x in (-0.620, -0.210, 0.210, 0.620):
        y = -0.475 + 0.200 * abs(x / 1.07) ** 3.0
        put(box(0.018, 0.150, 0.260, T(x, y + 0.075, 4.090) @ R('X', 0.10)), 'steel', 'titan', 0.004 if Q else 0)


@part
def manta_technik():
    """Boards and boxes before the wave, looms and lines on the turbine, valves between the coolers"""
    for s in SIDES:
        for i, z in enumerate((-1.780, -2.300, -2.820)):
            unit(0.260, 0.100, 0.300, T(s * 0.400, -0.150, z), 5)
        for z in (-2.620, -3.060):
            board(0.300, 0.340, T(s * 0.820, 0.120, z), 531 + s, 0.050)
            stand(T(s * 0.820, 0.090, z), 0.290, ((-0.11, 0.12), (0.11, 0.12), (-0.11, -0.12), (0.11, -0.12)))
        for i, (key, al, r) in enumerate((('copper', 'brass', 0.016), ('steel', 'polished', 0.013), ('copper', 'own', 0.011))):
            x, y = 1.262 + 0.030 * i, 0.060 - 0.045 * i
            pipe([Vector((s * 1.175, 0.120, 1.560 - 0.05 * i)), Vector((s * x, y, 1.480 - 0.05 * i)), Vector((s * x, y, -2.120)), Vector((s * (x - 0.16), y, -2.420)), Vector((s * (x - 0.34), 0.020, -2.560 - 0.04 * i))], r, key, al, ((1, 0.2), (1, 0.5), (1, 0.8)) if Q else (), 0.07)
        loom([Vector((s * 0.300, 0.180, -2.420)), Vector((s * 0.420, 0.210, -2.700)), Vector((s * 0.560, 0.170, -3.000)), Vector((s * 0.700, 0.160, -3.080))], by(4, 6, 8), 0.0090, 541 + s)
    for s in SIDES:
        board(0.300, 0.440, T(s * 0.640, 0.215, 2.980), 501 + s, 0.050)
        stand(T(s * 0.640, 0.185, 2.980), 0.200, ((-0.11, 0.17), (0.11, 0.17), (-0.11, -0.17), (0.11, -0.17)))
        for z, h in ((2.180, 0.300), (1.820, 0.240)):
            unit(0.300, 0.110, h, T(s * 0.760, 0.290, z), 5)
            stand(T(s * 0.760, 0.235, z), 0.180, ((-0.10, 0.07), (0.10, -0.07)))
        for i, (key, al, r) in enumerate((('copper', 'own', 0.017), ('steel', 'polished', 0.014), ('steel', 'titan', 0.012))):
            a = 30 + 17 * i
            pipe([P_(s * a, 0.335, 2.560), P_(s * a, 0.372, 2.440), P_(s * a, 0.372, 1.240), P_(s * a, 0.390, 1.080), P_(s * a, 0.390, 0.060), P_(s * a, 0.380, -0.060)], r, key, al, ((1, 0.3), (1, 0.7), (3, 0.5)) if Q else (), 0.06)
        loom([P_(s * 14, 0.350, 2.900), P_(s * 12, 0.372, 2.200), P_(s * 14, 0.366, 1.500), P_(s * 12, 0.356, 0.900)], by(3, 6, 8), 0.0090, 511 + s)
        loom([P_(s * 20, 0.372, -1.500), P_(s * 22, 0.360, -1.900), P_(s * 20, 0.350, -2.300)], by(3, 5, 7), 0.0085, 515 + s)
        for i, z in enumerate((0.900, -0.300, -1.500)):
            pipe([Vector((s * 0.455, 0.200, z)), Vector((s * 0.420, 0.300, z)), Vector((s * 0.300, 0.330, z - 0.060)), P_(s * 30, 0.330, z - 0.160)], 0.020, 'copper', 'brass', (), 0.07)
            valve(T(s * 0.455, 0.215, z + 0.200), 0.030) if Q else None
        hose([Vector((s * 1.175, 0.190, 1.560)), Vector((s * 1.150, 0.300, 1.700)), Vector((s * 1.000, 0.300, 1.820)), Vector((s * 0.900, 0.290, 1.840))], 0.026, 'dark', 'own')


# ---------------------------------------------------------------- bodywork
WEIT = lambda z: MANTA.row(z)[0]
KANTE = 0.900     # where back and belly end and the flank begins, share of the half width


def ma_tafel(D_, t0, t1, z0, z1, key, grid, rim=0.036, **kw):
    """sheet on back or belly, its long borders run along with the outline"""
    Z = lambda v: z0 + (z1 - z0) * v
    sheet(D_, (lambda v: t0 * WEIT(Z(v)), lambda v: t1 * WEIT(Z(v))), (z0, z1), key, th=0.018, grid=grid, rim=rim, bev=0.006, rivets=0.22, size=0.009, **kw)


@both
def manta_bug(s):
    """shoulder plate with a grille over the boards"""
    t = (0.130, KANTE) if s > 0 else (-KANTE, -0.130)
    ma_tafel(RUECKEN, *t, 1.668, 4.030, 'hull2', by((5, 5), (8, 9), (11, 14)))
    gill(RUECKEN, s * 0.620, 2.960, 0.420, 0.620, by(4, 11, 11), 0.0, 40, 'dark', 'graphite')
    ply(RUECKEN, (lambda v: s * 0.700 - 0.420, lambda v: s * 0.700 + 0.420), (1.740, 1.880), 'hull', th=0.009, lift=0.030 if COARSE else None, grid=(5, 1), rivets=0.20)


@part
def manta_grat():
    """spine of the bow"""
    ma_tafel(RUECKEN, -0.120, 0.120, 1.668, 4.030, 'hull', by((5, 5), (8, 10), (12, 14)), lift=0.006)
    for i in range(by(2, 5, 5)):
        z = 2.000 + 0.380 * i * by(2, 1, 1)
        put(box(0.060, 0.010, 0.170, RUECKEN.frame(0, z, 0.014)), 'steel', 'polished', 0.003 if Q else 0)


@part
def manta_kehle():
    """belly of the bow"""
    for s in SIDES:
        t = (0.010, KANTE) if s > 0 else (-KANTE, -0.010)
        ma_tafel(BAUCH, *t, 0.500, 4.030, 'hull', by((5, 6), (7, 10), (9, 14)), rim=0.024)
        gill(BAUCH, s * 0.520, 2.500, 0.360, 0.800, by(4, 11, 11), -0.006, 40, 'dark', 'graphite')


@both
def manta_flanke(s):
    """rounded edge of the body in one piece, a slot of light in it"""
    w = lambda z: math.degrees(math.atan2(KANTE * 1.012 * WEIT(z), RUECKEN.high(KANTE * 1.012 * WEIT(z), z)))
    for z0, z1, key in ((1.668, 4.030, 'hull'), (-2.400, 1.656, 'hull'), (-3.880, -2.412, 'hull')):
        Z = lambda v, z0=z0, z1=z1: z0 + (z1 - z0) * v
        lo, hi = (lambda v: w(Z(v))), (lambda v: 180 - w(Z(v)))
        sheet(MANTA, (lo, hi) if s > 0 else ((lambda v: -hi(v)), (lambda v: -lo(v))), (z0, z1), key, th=0.018, grid=by((6, 5), (10, 8), (12, 12)), rim=0.036, bev=0.006, rivets=0.24, size=0.009)
    put(box(0.014, 0.022, 2.600, T(s * 1.498, 0, -0.700)), 'glow')


@part
def manta_heck():
    """deck of the stern behind the wave: two plates and the strip under the tow line, one more dark band in the rhythm of the slats"""
    ma_tafel(RUECKEN, -0.110, 0.110, -3.880, -2.440, 'hull', by((3, 4), (5, 8), (6, 10)), lift=0.006)
    for s in SIDES:
        t = (0.120, KANTE) if s > 0 else (-KANTE, -0.120)
        ma_tafel(RUECKEN, *t, -3.880, -2.440, 'hull2', by((5, 4), (8, 7), (11, 11)))
        ply(RUECKEN, (lambda v: s * 0.740 - 0.520, lambda v: s * 0.740 + 0.520), (-3.420, -3.270), 'hull', th=0.009, lift=0.032 if COARSE else None, grid=(5, 1), rivets=0.22)


@part
def manta_heckboden():
    for s in SIDES:
        t = (0.010, KANTE) if s > 0 else (-KANTE, -0.010)
        ma_tafel(BAUCH, *t, -3.880, -1.460, 'hull', by((5, 4), (7, 7), (9, 10)))


# ---------------------------------------------------------------- flaps
def welle(i):
    """Slat across the whole back, drawn out to a blunt point in the middle, two beads along it; inside ribs and a skin of copper that gives its heat to the wind"""
    z1 = MA_Z[i]

    def f():
        S = Schuppe(MANTA, z1)
        tail = lambda u: z1 - MA_L - 0.085 * (1 - abs(2 * u - 1)) ** 0.8
        half = lambda v: KANTE * WEIT(z1 - MA_L * (1 - v)) - 0.004
        sheet(S, (lambda v: -half(v), half), (tail, z1), 'hull2', th=0.016, grid=by((12, 3), (22, 6), (30, 9)), rim=0.034, bev=0.005, rivets=0.26, size=0.009)
        ply(S, (lambda v: -half(0.1) + 0.045, lambda v: half(0.1) - 0.045), (lambda u: tail(u) + 0.050, lambda u: tail(u) + 0.215), 'hull', th=0.009, lift=0.036 if COARSE else None, grid=by((12, 1), (22, 2), (30, 2)), rivets=0.24)
        for s in SIDES:
            gill(S, s * 0.690, z1 - 0.165, 0.940, 0.120, by(2, 3, 3), 0.0, 40, 'dark', 'graphite')
        stiff(S, (-1.220, 1.220), (z1 - MA_L + 0.050, z1 - 0.040), by(4, 7, 9), by(2, 3, 3), 0.016, 0.044)
        sheet(S, (-1.120, 1.120), (z1 - MA_L + 0.080, z1 - 0.090), 'copper', 'burnt', th=0.004, lift=-0.026, grid=by((6, 1), (10, 2), (16, 3)), rim=0, bev=0)
        locks(S, [(s * 1.230, z1 - d) for s in SIDES for d in (0.140, 0.560)], 0.0)
    y = GLATT.high(0.620, z1 - 0.620) - 0.100 - (GLATT.high(0, z1) - 0.014)
    hinged_on(MANTA, 0, z1, f, 2.460, tuple((s * 0.620, y, -0.620) for s in SIDES), 11, 'manta_welle%d' % (i + 1))
    if Q == 1:
        print('HINGE auge', round(y, 4))


for _i in range(3):   # (the fourth one steers as well: manta_lenk)
    _f = (lambda i: lambda: welle(i))(_i)
    _f.__name__, _f.__doc__ = 'manta_welle%d' % (_i + 1), welle.__doc__
    part(_f)


@part
def manta_bauch():
    """belly plate, drops like a keel"""
    def f():
        sheet(BAUCH, (-1.320, 1.320), (lambda u: -1.420 - 0.0 * u, 0.480), 'hull', th=0.018, grid=by((10, 4), (16, 7), (20, 10)), rim=0.038, bev=0.006, rivets=0.24, size=0.009)
        for s in SIDES:
            ply(BAUCH, (s * 0.700 - 0.480, s * 0.700 + 0.480), (-1.260, -0.980), 'hull2', th=0.010, lift=0.030 if COARSE else None, grid=(4, 2), rivets=0.20)
        stiff(BAUCH, (-1.240, 1.240), (-1.340, 0.420), 6, 4, 0.018, 0.044)
    hinged_on(MANTA, 180, 0.480, f, 2.400, ((-0.620, -0.100, -0.900), (0.620, -0.100, -0.900)), 9, 'manta_bauch')


@both
def manta_lenk(s):
    """The last slat in two halves: they brake with the wave and steer, each towards its own side"""
    z1 = MA_Z[3]
    S = Schuppe(MANTA, z1)
    far = lambda v: KANTE * WEIT(z1 - MA_L * (1 - v)) - 0.004
    A = (lambda v: 0.010, far) if s > 0 else (lambda v: -far(v), lambda v: -0.010)
    end = lambda u: z1 - MA_L - 0.085 * (1 - (u if s > 0 else 1 - u)) ** 0.8
    sheet(S, A, (end, z1), 'hull2', th=0.016, grid=by((6, 3), (11, 6), (15, 9)), rim=0.034, bev=0.005, rivets=0.26, size=0.009)
    B = (lambda v: 0.055, lambda v: far(0.1) - 0.045) if s > 0 else (lambda v: -far(0.1) + 0.045, lambda v: -0.055)
    ply(S, B, (lambda u: end(u) + 0.050, lambda u: end(u) + 0.215), 'hull', th=0.009, lift=0.036 if COARSE else None, grid=by((6, 1), (11, 2), (15, 2)), rivets=0.24)
    gill(S, s * 0.690, z1 - 0.165, 0.940, 0.120, by(2, 3, 3), 0.0, 40, 'dark', 'graphite')
    a, b = sorted((s * 0.060, s * 1.240))
    stiff(S, (a, b), (z1 - MA_L + 0.050, z1 - 0.040), by(2, 4, 5), by(2, 3, 3), 0.016, 0.044)
    a, b = sorted((s * 0.100, s * 1.120))
    sheet(S, (a, b), (z1 - MA_L + 0.080, z1 - 0.090), 'copper', 'burnt', th=0.004, lift=-0.026, grid=by((3, 1), (5, 2), (8, 3)), rim=0, bev=0)
    locks(S, [(s * 1.230, z1 - d) for d in (0.140, 0.560)], 0.0)
    F = GLATT.frame(s * 0.670, z1, -0.014)   # (the game hangs a flap beside the middle in the frame of the skin there)
    h, M = F.translation.copy(), F.inverted()
    for o in list(bpy.data.objects):
        o.data.transform(M)
    for i in range(5):
        put(rod(0.021, 0.205, T(-0.480 + 0.240 * i, -0.016, 0) @ TOX, by(6, 10, 16)), 'steel' if i % 2 else 'dark', 'titan' if i % 2 else 'graphite')
    x, y, _ = M @ Vector((s * 0.620, GLATT.high(0.620, z1 - 0.620) - 0.100, z1 - 0.620))
    for q in (-0.027, 0.027):
        put(box(0.011, 0.085, 0.085, T(x + q, y + 0.010, -0.620)), 'steel', 'titan', 0.002 if Q == 2 else 0)
    bar((x - 0.042, y, -0.620), (x + 0.042, y, -0.620), 0.011, 'chrome', 'polished', 6)
    if Q == 1:
        n = GLATT.n(s * 0.670, z1)
        print('HINGE lenk', s, round(math.degrees(math.atan2(n.x, n.y)), 2), [round(c, 4) for c in h], 'auge', round(x, 4), round(y, 4))


@part
def manta_ruder():
    paddle(0.62, 0.40, 0.24, 0.022, 'hull2', 0.20, 1)


@both
def manta_schwinge(s):
    """Wing at the flank: it grows out of the edge over nearly three metres, bends down and ends in a blunt tip, as the body of a ray runs out. Bare leading edge, a spar seam, static wicks"""
    n, m = by(4, 10, 16), by(5, 11, 17)

    def row(t, lift=0.0, c0=0.0, c1=1.0):
        q = t * t
        x, y = 1.395 + 0.640 * t, -0.015 - 0.290 * t ** 1.7
        lead, tail = 0.520 - 2.620 * (1 - math.sqrt(max(0.0, 1 - 0.965 * q))) - 1.05 * t, -2.440 - 0.430 * t ** 1.3
        h = 0.082 * (1 - t) ** 1.2 + 0.016
        top, low = [], []
        for i in range(m):
            c = c0 + (c1 - c0) * 0.5 * (1 - math.cos(math.pi * i / (m - 1)))
            d = section(c) * h * 1.25 + 0.004
            z = lead + (tail - lead) * c
            top.append(Vector((s * x, y + d + lift, z))), low.append(Vector((s * x, y - d * 0.72 - lift, z)))
        return top + low[::-1]
    T_ = [i / n for i in range(n + 1)]
    put(loft([row(t) for t in T_]), 'hull2')
    put(loft([row(0.70 + 0.30 * t, 0.0025) for t in T_]), 'hull')
    put(loft([row(0.02 + 0.66 * t, 0.0035, 0.30, 0.335) for t in T_[::by(2, 2, 2)]]), 'hull')
    edge = [row(t)[0] + Vector((0, -0.004, 0.006)) for t in T_]
    put(snake(edge, lambda t: 0.015 - 0.006 * t, by(4, 6, 10)), 'steel', 'polished')
    for z in (-0.120, -1.020, -1.920):   # brackets on the keel beam
        put(box(0.180, 0.060, 0.130, T(s * 1.405, -0.012, z), (0.85, 0.85)), 'steel', 'graphite', 0.005 if Q else 0)
        for y in SIDES if Q else ():
            bolt(T(s * 1.460, -0.012 + y * 0.031, z) @ (TOY if y > 0 else R('X', HALF)), 0.013, 0.010, 'chrome', 'polished')
    for t in (0.30, 0.55, 0.80) if Q else ():
        r = row(t)
        p = r[m - 1]
        put(snake([p, p + Vector((s * 0.01, -0.004, -0.120))], lambda _: 0.0035, 4), 'dark', 'graphite')


@both
def manta_finne(s):
    """Twin fin of the stern, leaning outwards: bare nose, dark tip, a foot with bolts, bearings of the rudder"""
    M = T(s * 1.195, 0.300, 0) @ R('Z', -s * 0.20)
    S5 = ((0.000, -2.600, 1.390, 0.088), (0.240, -2.840, 1.170, 0.078), (0.540, -3.090, 0.950, 0.064), (0.820, -3.360, 0.700, 0.052), (1.000, -3.600, 0.470, 0.042), (1.070, -3.800, 0.270, 0.034))
    n = by(4, 9, 14)

    def body(q_, u0, u1, grow=0.0):
        rows = []
        for y, z, c, t in q_:
            rows.append([Vector((h + (grow if h > 0 else -grow), y, z - min(c * u1, max(c * u0, x)))) for x, h in foil(c, t, 0.0, n)])
        return loft(rows, M)
    put(body(S5[:5], 0.235, 1.0), 'hull2'), put(body(S5[4:], 0.0, 1.0, 0.002), 'hull')
    put(body(S5[:5], 0.0, 0.220), 'hull'), put(body(S5[:5], 0.0, 0.045, 0.004), 'steel', 'polished')
    put(box(0.170, 0.060, 1.300, M @ T(0, 0.022, -3.300), (0.66, 0.95)), 'steel', 'graphite', 0.008 if Q else 0)
    for i in range(5) if Q else ():
        for q in SIDES:
            bolt(M @ T(q * 0.060, 0.044, -2.800 - 0.250 * i) @ TOY, 0.0125, 0.010, 'chrome', 'polished')
    for y, z in ((0.380, -4.010), (0.860, -4.030)):
        put(rod(0.021, 0.080, M @ T(0, y, z) @ TOY, by(6, 10, 16)), 'steel', 'graphite')
    put(rod(0.017, 0.055, M @ T(0, 1.090, -3.930), by(6, 10, 16)), 'glow')


@part
def manta_schuerze():
    """Apron round the slot nozzle: six scallops above, six below, one on either side, a light slit in front of them. They ride on two cross beams"""
    for D_ in (GLATT, BAUCH):
        for i in range(6):
            x0, x1 = -1.150 + 2.300 * i / 6 + 0.006, -1.150 + 2.300 * (i + 1) / 6 - 0.006
            sheet(D_, (x0, x1), (lambda u: -4.395 - 0.120 * max(0.0, math.sin(math.pi * u)) ** 0.8, -3.905), 'hull', th=0.012, grid=by((3, 2), (6, 4), (9, 6)), rim=0.022, bev=0.004, rivets=0.15, size=0.008)
        for z in (-3.980, -4.240):
            y = D_.up * (D_.high(0.6, z) - 0.052)
            put(box(2.360, 0.056, 0.050, T(0, y, z)), 'steel', 'iron', 0.005 if Q else 0)
    for s in SIDES:
        a, b = sorted((s * 74, s * 106))
        sheet(MANTA, (a, b), (lambda u: -4.395 - 0.080 * max(0.0, math.sin(math.pi * u)) ** 0.8, -3.905), 'hull', th=0.012, grid=by((4, 2), (8, 4), (12, 6)), rim=0.022, bev=0.004, rivets=0.15, size=0.008)
    for i in range(by(0, 6, 6)):
        put(box(0.300, 0.012, 0.020, GLATT.frame(-0.958 + 0.383 * i, -3.893, 0.002)), 'glow')


B_FAR.update(manta_kern=2400, manta_technik=420, manta_bauch=150, manta_lenk1=260, manta_lenk2=260, manta_ruder=40, manta_schwinge1=130, manta_schwinge2=130, manta_finne1=110, manta_finne2=110, manta_schuerze=120, manta_bug1=130, manta_bug2=130, manta_grat=70, manta_lappen1=150, manta_lappen2=150, manta_kinn=110, manta_kehle=150, manta_flanke1=150, manta_flanke2=150, manta_heck=120, manta_heckboden=110,
             **{'manta_welle%d' % (i + 1): 420 for i in range(3)})
