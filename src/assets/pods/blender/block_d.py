# Block D (02.01.2027, issue 53: „mach den rest auch“): the racers that still had a closed body. Built like block C: an engine that is finished without a
# sheet, forged bodywork round it, large flaps with an idea of their own. All designs are our own, the form follows from the task and never from the name.
#
#   Khepra S6      jointed    a turbine in six ring casings, bellows of bronze between them: hot, it grows by a hand and nothing tears. Every casing blows bleed air
#                             into a collector on either flank. Two hoods span the back, under each of them a folded cooler of brass swings out behind them
#   Bastion R-4    squared     one fan, four slim turbines in a cast cross, held by five yokes. Flat armour with pressed pyramids, three gates as brakes
#
# Runs in the namespace of triebwerk.py, after block_c.py.
D_FAR = {}


# ================================================================ Khepra S6: jointed
KHEPRA = rund((-2.81, 0.87), (-2.0, 1.09), (-1.0, 1.23), (0.2, 1.25), (1.4, 1.178), (2.2, 1.058), (2.81, 0.975))
K_PITCH = 0.476
K_Z = tuple(1.662 - K_PITCH * i for i in range(6))    # middle of every casing
K_R = (0.700, 0.740, 0.770, 0.790, 0.800, 0.800)      # its radius
K_AT = 49                                             # middle of a hood, degrees from the top


class Sicken(Skin):
    """long pressed beads with flat lands between them, they run out before the borders"""

    def __init__(self, mid, half, n, up, z, *st):
        self.mid, self.half, self.n_, self.up, self.z, self.st = mid, half, n, up, z, st

    def r(self, a, z):
        q, d = super().r(a, z), (a - self.mid + 180) % 360 - 180
        if abs(d) < self.half:
            e = min(1.0, max(0.0, (z - self.z[0]) / 0.16), max(0.0, (self.z[1] - z) / 0.16))
            w = abs(((d / self.half + 1) / 2 * self.n_) % 1 - 0.5) * 2
            t = min(1.0, max(0.0, (0.86 - w) / 0.40))
            q += self.up * e * t * t * (3 - 2 * t)
        return q


def balg(r, z, c, n=3, l=0.076):
    """bellows between two casings"""
    if not Q:
        put(lathe([(r - 0.120, z - l / 2), (r - 0.050, z - l / 4), (r - 0.050, z + l / 4), (r - 0.120, z + l / 2)], c), 'copper', 'brass')
        return
    k = n
    prof = [(r - 0.150, z - l / 2)]
    for i in range(k):
        a = z - l / 2 + l * i / k
        prof += [(r - 0.100, a + l / k * 0.06), (r - 0.046, a + l / k * 0.36), (r - 0.046, a + l / k * 0.64), (r - 0.100, a + l / k * 0.94)]
    put(lathe(prof + [(r - 0.150, z + l / 2)], c, None, True), 'copper', 'brass')


@part
def khepra_kern():
    """Lip of brass, six ring casings on bellows, the belts the sheets and the rams stand on, a collector on either flank, ten burner cans, a finned barrel."""
    c = by(16, 44, 72)
    put(lathe([(0.868, 1.96), (0.868, 2.58), (0.880, 2.70), (0.912, 2.765), (0.948, 2.765), (0.976, 2.70), (0.980, 2.605), (0.934, 2.565), (0.905, 1.96)], c, None, True), 'copper', 'brass', 0.004 if Q else 0)
    for z in (2.44, 2.22):
        ring(0.896, 0.946, z - 0.014, z + 0.014, 'steel', 'graphite', c, 0.003)
    comb(0.900, 0.940, 2.25, 2.41, by(18, 42, 42), 0, t=0.008, alloy='graphite')
    bolted(0.46, 0.950, 1.945, 0.060, 34, 'steel', 'graphite', None, c)
    # the casings
    for i, (zc, r) in enumerate(zip(K_Z, K_R)):
        z0, z1 = zc - 0.200, zc + 0.200
        put(lathe([(0.40, z0), (r - 0.090, z0), (r - 0.022, z0 + 0.026), (r, z0 + 0.075), (r, z1 - 0.075), (r - 0.022, z1 - 0.026), (r - 0.090, z1), (0.40, z1)], c, None, bool(Q)), 'steel', 'titan' if i % 2 else 'iron')
        ring(r - 0.010, r + 0.030, zc - 0.046, zc + 0.046, 'steel', 'graphite', c, 0.005)
        for z in (z0 + 0.058, z1 - 0.058) if Q else ():
            ring(r - 0.010, r + 0.014, z - 0.012, z + 0.012, 'steel', 'polished', c, 0.003)
        for k in range(by(0, 30, 30)):
            bolt(S_((k + 0.5) * 12) @ T(0, r + 0.030, zc) @ TOY, 0.0105, 0.010, 'chrome', 'polished')
        balg(r, zc - K_PITCH / 2, c)
        for k in range(by(4, 8, 8)):   # links across the joint, they carry the pull the bellows cannot
            M = S_((k + 0.5) * 360 / by(4, 8, 8) + 9) @ T(0, r + 0.006, zc - K_PITCH / 2)
            put(box(0.040, 0.026, 0.190, M, (0.8, 0.9)), 'steel', 'graphite', 0.004 if Q else 0)
            for e in SIDES if Q else ():
                put(rod(0.014, 0.040, M @ T(0, 0.008, e * 0.070) @ TOY, by(6, 9, 14)), 'chrome', 'polished')
    # feet of the rams: two per hood on the fourth casing, one per cooler on the third
    for s in SIDES:
        for a, zc, r in ((K_AT - 33, K_Z[3], K_R[3]), (K_AT + 33, K_Z[3], K_R[3]), (K_AT, K_Z[2], K_R[2])):
            M = S_(s * a) @ T(0, r + 0.050, zc)
            put(box(0.120, 0.060, 0.110, M, (0.8, 0.9)), 'steel', 'graphite', 0.005 if Q else 0)
            for x in SIDES if Q else ():
                put(box(0.012, 0.070, 0.070, M @ T(x * 0.032, 0.046, 0)), 'steel', 'titan', 0.002 if Q == 2 else 0)
    # bleed air: a valve on every casing, an elbow, a duct that grows towards the burner
    for s in SIDES:
        path = [P_(s * 112, 0.905, 1.50), P_(s * 112, 0.935, 1.30), P_(s * 112, 0.935, 0.40), P_(s * 112, 0.930, -0.50), P_(s * 112, 0.905, -0.92), P_(s * 112, 0.830, -1.14)]
        k = by(6, 12, 20)
        fine = way(path, 0.16, by(2, 4, 6)) if k else path
        put(snake(fine, lambda t: 0.058 + 0.044 * min(1, t * 1.15), by(7, 12, 18)), 'steel', 'polished')
        for i in range(1, 6):
            z, r = K_Z[i] + 0.105, K_R[i]
            put(rod(0.060, 0.030, S_(s * 96) @ T(0, r + 0.012, z) @ TOY, by(6, 12, 18)), 'steel', 'graphite', 0.003 if Q == 2 else 0)
            put(tube([P_(s * 96, r, z), P_(s * 96, r + 0.135, z), P_(s * 105, 0.960, z - 0.085), P_(s * 111, 0.930, z - 0.170)], 0.040, None, by(4, 9, 14), by(0.02, 0.055, 0.055)), 'copper', 'brass')
            if Q:
                put(rod(0.024, 0.060, S_(s * 90) @ T(0, r + 0.050, z) @ TOX, 9), 'dark', 'graphite')   # its actuator
                put(hoop(0.047, 0.009, at(P_(s * 105, 0.960, z - 0.085), P_(s * 111, 0.930, z - 0.170) - P_(s * 96, r + 0.135, z)), 14, 6), 'steel', 'titan')
        for z in (1.42, 0.90, -0.02, -0.56) if Q else ():   # clamps on the duct
            put(box(0.030, 0.150, 0.030, S_(s * 112) @ T(0, 0.835, z)), 'steel', 'graphite')
    # burner: ten cans between two flanges
    bolted(0.44, 0.935, -1.010, 0.056, 32, 'steel', 'graphite', None, c)
    put(lathe([(0.40, -1.04), (0.640, -1.04), (0.640, -1.76), (0.40, -1.76)], by(12, 28, 44), None, True), 'steel', 'burnt')
    for i in range(10):
        a = i * 36 + 18
        M = S_(a) @ T(0, 0.795, -1.755)
        put(lathe([(0, 0), (0.118, 0), (0.132, 0.060), (0.132, 0.440), (0.108, 0.560), (0.060, 0.640), (0, 0.655)], by(7, 14, 22), M), 'steel', 'burnt')
        for z in (0.100, 0.270, 0.430) if Q else ():
            put(lathe([(0.130, z - 0.012), (0.143, z - 0.012), (0.143, z + 0.012), (0.130, z + 0.012)], by(7, 14, 22), M, True), 'steel', 'graphite', 0.002)
        holes(M, 0.128, (0.160, 0.210), 46, 4, 0.013)
        put(rod(0.020, 0.090, S_(a) @ T(0, 0.945, -1.300) @ TOY, by(5, 9, 14)), 'copper', 'brass')
        if Q:
            pipe([P_(a, 0.985, -1.300), P_(a + 3, 1.010, -1.240), P_(a + 3, 1.005, -1.130)], 0.011, 'copper', 'own')
    put(hoop(1.005, 0.018, T(0, 0, -1.125), c, by(4, 7, 10)), 'copper', 'own')
    for i in range(by(5, 10, 10)):
        put(box(0.030, 0.110, 0.034, S_(i * 360 / by(5, 10, 10)) @ T(0, 0.945, -1.095)), 'steel', 'graphite')
    put(box(0.200, 0.300, 0.300, T(0, 0.990, -1.400), (0.75, 0.85)), 'steel', 'graphite', 0.006 if Q else 0)   # pylon of the tow lug
    bolted(0.44, 0.965, -1.790, 0.058, 34, 'steel', 'graphite', None, c)
    # hot barrel
    put(lathe([(0, -1.82), (0.860, -1.82), (0.900, -1.93), (0.882, -2.22), (0.838, -2.55), (0.812, -2.78), (0, -2.78)], c), 'steel', 'burnt')
    comb(0.880, 0.950, -2.16, -1.95, by(20, 46, 46), 0, t=0.008, alloy='graphite')
    for z, r in ((-1.90, 0.935), (-2.33, 0.905), (-2.71, 0.852)):
        ring(0.60, r, z - 0.020, z + 0.020, 'steel', 'graphite', c, 0.004)
    # what the sheets are bolted to
    posts(KHEPRA, (20, 70, 110, 160, 200, 250, 290, 340), 1.945, 0.940)
    posts(KHEPRA, (30, 78, 122, 160, 200, 238, 282, 330), K_Z[0], 0.720)
    posts(KHEPRA, (-3.5, 3.5), K_Z[1], 0.760, 0.040), posts(KHEPRA, (-3.5, 3.5), K_Z[3], 0.810, 0.040), posts(KHEPRA, (-3.5, 3.5), K_Z[5], 0.820, 0.040)
    for z, r in ((K_Z[2], K_R[2]), (K_Z[5], K_R[5])):
        posts(KHEPRA, (98, 126, 234, 262), z, r + 0.020, 0.040)
    for i in (1, 3, 5):
        posts(KHEPRA, (142, 180, 218), K_Z[i], K_R[i] + 0.020)
    for z, r in ((-1.010, 0.925), (-1.790, 0.955)):
        posts(KHEPRA, (20, 54, 126, 160, 200, 234, 306, 340), z, r)


@part
def khepra_technik():
    """Controls and bottles under the belly, in the two gaps between collector and keel; lines to the coolers on the back."""
    for s in SIDES:
        for i, (z, kind) in enumerate(((1.18, 0), (0.47, 1), (-0.25, 0), (-0.72, 1))):
            M = S_(s * 152) @ T(0, 0.895, z)
            if kind:
                unit(0.24, 0.110, 0.34, M, 7)
                stand(M @ T(0, -0.045, 0), 0.050, ((-0.08, 0.10), (0.08, 0.10), (0, -0.11)))
            else:
                board(0.25, 0.44, M, 211 + i + s)
                stand(M, 0.085, ((-0.08, 0.16), (0.08, 0.16), (-0.08, -0.16), (0.08, -0.16)))
        loom([P_(s * 152, 0.950, 0.96), P_(s * 155, 0.990, 0.82), P_(s * 152, 0.945, 0.64)], 6, 0.008, 215 + s)
        loom([P_(s * 149, 0.945, 0.30), P_(s * 146, 0.985, 0.14), P_(s * 149, 0.945, -0.04)], 7, 0.0075, 221 + s)
        pipe([P_(s * 165, 0.880, 1.50), P_(s * 165, 0.945, 1.36), P_(s * 165, 0.945, -0.70), P_(s * 165, 0.930, -0.98)], 0.021, 'copper' if s > 0 else 'steel', 'own' if s > 0 else 'polished', ((1, 0.1), (1, 0.37), (1, 0.64), (1, 0.9)) if Q else (), 0.07)
        # feed and return of the cooler
        for a, key, alloy in ((K_AT - 11, 'copper', 'own'), (K_AT + 11, 'steel', 'polished')):
            hose([P_(s * a, 0.760, 1.185), P_(s * a, 0.900, 1.250), P_(s * a, 0.965, 1.330)], 0.019, key, alloy)
            put(rod(0.032, 0.040, S_(s * a) @ T(0, 0.775, 1.185) @ TOY, by(5, 9, 14)), 'copper', 'brass')
        pipe([P_(s * 24, 0.850, -1.00), P_(s * 24, 0.890, -0.86), P_(s * 24, 0.880, 1.30), P_(s * 24, 0.800, 1.48)], 0.018, 'steel', 'titan', ((1, 0.15), (1, 0.5), (1, 0.85)) if Q else (), 0.06)
        unit(0.17, 0.070, 0.20, S_(s * 66) @ T(0, 0.905, -2.26), 4)
        # cables along the back, grilles over the joints, a second loom beside the keel
        loom([P_(s * 13, 0.840, 1.40), P_(s * 13, 0.900, 1.24), P_(s * 14, 0.900, 0.30), P_(s * 13, 0.900, -0.66), P_(s * 13, 0.860, -0.90)], by(2, 7, 7), 0.0095, 241 + s)
        for z in (0.95, -0.49, -0.02)[:by(2, 3, 3)]:
            louvre(0.200, 0.190, by(4, 9, 9), S_(s * 132) @ T(0, 0.846, z), 'steel', 'titan')
        loom([P_(s * 171, 0.900, 1.42), P_(s * 171, 0.945, 1.24), P_(s * 172, 0.945, 0.10), P_(s * 171, 0.930, -0.70), P_(s * 171, 0.890, -0.92)], by(2, 6, 6), 0.0090, 251 + s)
        if Q:
            hose([P_(s * 140, 0.840, 1.42), P_(s * 140, 0.930, 1.30), P_(s * 138, 0.930, 0.72), P_(s * 140, 0.850, 0.58)], 0.022, 'dark', 'own')
    cooler(0.300, 0.080, 0.400, by(9, 17, 19), S_(180) @ T(0, 0.900, 0.355))   # of the oil, on the keel
    junction(S_(180) @ T(0, 0.865, 0.80), 0.16, 0.080, 0.22)
    junction(S_(180) @ T(0, 0.875, -0.08), 0.14, 0.072, 0.20)
    loom([P_(178, 0.930, 0.66), P_(182, 0.960, 0.36), P_(178, 0.925, 0.06)], 6, 0.008, 231)


@part
def khepra_buegel():
    """Bumper for the lower flank of the bow, drawn at the top: a bent rail with a strip to wear off, two struts through the sheets into the engine"""
    path = way([(0, 1.215, 0.66), (0, 1.350, 0.86), (0, 1.395, 1.50), (0, 1.365, 2.16), (0, 1.235, 2.74), (0, 1.075, 3.02)], 0.22, by(2, 5, 8))
    put(snake(path, lambda t: 0.050 - 0.012 * max(0, t - 0.8) * 5, by(6, 10, 16)), 'dark', 'graphite')
    strip = [Vector((0, p[1] + 0.046, p[2] + 0.012 * max(0, p[2] - 2.1))) for p in path]
    rows = []
    for p in strip[1:-1]:
        rows.append([p + Vector((x, y, 0)) for x, y in ((-0.032, -0.010), (0.032, -0.010), (0.026, 0.014), (-0.026, 0.014))])
    put(loft(rows), 'steel', 'polished', 0.003 if Q else 0)
    for (y0, z0), (y1, z1) in (((0.765, K_Z[1]), (1.380, 1.27)), ((0.930, 2.10), (1.365, 2.14))):
        bar((0, y0, z0), (0, y1, z1), 0.030, 'steel', 'titan')
        r = KHEPRA.r(0, (z0 + z1) / 2)
        put(lathe([(0.034, -0.020), (0.062, -0.020), (0.056, 0.022), (0.034, 0.022)], by(6, 12, 18), T(0, r + 0.006, z0 + (z1 - z0) * (r - y0) / (y1 - y0)) @ TOY, True), 'dark', 'graphite')
        put(box(0.100, 0.040, 0.100, T(0, y0, z0)), 'steel', 'graphite', 0.004 if Q else 0)
        put(box(0.080, 0.050, 0.090, T(0, y1 - 0.012, z1)), 'steel', 'graphite', 0.004 if Q else 0)
    put(box(0.110, 0.070, 0.180, T(0, 1.205, 0.70), (0.8, 0.8)), 'steel', 'graphite', 0.006 if Q else 0)
    k = by(3, 6, 9)   # painted shoe over its foot, the first thing to go
    rows = []
    for i in range(k + 1):
        t = i / k
        z, y = 0.560 + 0.500 * t, 1.262 + 0.158 * (1 - (1 - t) ** 2)
        w = 0.082 - 0.020 * t
        rows.append([(-w, y - 0.060, z), (-w * 0.72, y, z), (w * 0.72, y, z), (w, y - 0.060, z), (w * 0.80, y - 0.066, z), (w * 0.60, y - 0.016, z), (-w * 0.60, y - 0.016, z), (-w * 0.80, y - 0.066, z)])
    put(loft(rows), 'hull2', 'own', 0.004 if Q else 0)
    bar((0, 0.800, K_Z[2]), (0, 1.190, 0.705), 0.026, 'steel', 'titan')


# ---------------------------------------------------------------- bodywork
@part
def khepra_schild():
    """upper half of the cowl"""
    sheet(KHEPRA, (-97.6, 97.6), (1.515, lambda u: 2.560), 'hull2', th=0.018, grid=by((10, 3), (11, 4), (11, 4)), rim=0.040, bev=0.007, rivets=0.17, size=0.009)
    ply(KHEPRA, (-40, 40), (lambda u: 1.640 + 0.16 * abs(2 * u - 1), lambda u: 2.330 + 0.12 * abs(2 * u - 1)), 'hull', th=0.011, lift=0.034 if COARSE else None, grid=(8, 3), rivets=0.16)
    for s in SIDES:
        gill(KHEPRA, s * 82, 1.98, 0.30, 0.52, by(5, 9, 9))
    locks(KHEPRA, [(s * a, z) for s in SIDES for a in (10, 50, 92) for z in (1.57, 2.50)])


@part
def khepra_kinn():
    """lower half of the cowl"""
    sheet(KHEPRA, (100.4, 259.6), (1.515, lambda u: 2.560), 'hull', th=0.018, grid=by((9, 3), (10, 4), (10, 4)), rim=0.040, bev=0.007, rivets=0.17, size=0.009)
    gill(KHEPRA, 180, 2.00, 0.60, 0.52, by(5, 9, 9))
    for s in SIDES:
        ply(KHEPRA, side(s, 204, 224), (1.66, 2.42), 'hull2', th=0.011, grid=(3, 3), rivets=0.16)


@part
def khepra_grat():
    """back between the hoods, a rail for the crew's hooks on it"""
    sheet(KHEPRA, (-6.5, 6.5), (-0.965, 1.480), 'hull', th=0.018, grid=(3, 7), rim=0.042, bev=0.006, rivets=0.19, size=0.009)
    for i in range(by(3, 6, 6)):
        z = -0.72 + 1.98 * i / (by(3, 6, 6) - 1)
        put(box(0.050, 0.046, 0.060, KHEPRA.frame(0, z, 0.022), (0.7, 0.8)), 'steel', 'graphite', 0.003 if Q else 0)
    put(snake([KHEPRA.p(0, -0.80 + 2.14 * i / by(4, 8, 12), 0.054) for i in range(by(4, 8, 12) + 1)], lambda _: 0.014, by(5, 8, 12)), 'steel', 'polished')


@both
def khepra_flanke(s):
    """flank over the collector: five grilles in frames of brass, one for every valve"""
    sheet(KHEPRA, side(s, 92.6, 131.8), (-0.965, 1.480), 'hull', th=0.018, grid=(5, 7), rim=0.042, bev=0.006, rivets=0.19, size=0.009)
    for i in range(1, 6):
        louvre(0.400, 0.230, by(3, 6, 6), KHEPRA.frame(s * 112, K_Z[i] - 0.01, 0.0), 'steel', 'titan', 40, ('copper', 'brass'))


def bauch(i):
    """third of the belly, every one laps over the next"""
    z1 = 1.480 - 0.822 * i
    sheet(KHEPRA, (134.4, 225.6), (lambda u: z1 - 0.800 + 0.05 * abs(2 * u - 1) ** 2, z1), 'hull' if i == 1 else 'hull2', th=0.018, grid=(9, 3), rim=0.042, bev=0.006, rivets=0.19, size=0.009)
    ply(KHEPRA, (136.4, 223.6), (lambda u: z1 - 0.785 + 0.05 * abs(2 * u - 1) ** 2, lambda u: z1 - 0.640 + 0.05 * abs(2 * u - 1) ** 2), 'hull2' if i == 1 else 'hull', th=0.011, grid=(9, 1), rivets=0.20)
    for s in SIDES:
        gill(KHEPRA, 180 + s * 22, z1 - 0.34, 0.34, 0.30, by(4, 7, 7))


for _i in range(3):
    _f = (lambda i: lambda: bauch(i))(_i)
    _f.__name__ = 'khepra_bauch%d' % (_i + 1)
    part(_f)


@part
def khepra_heck():
    """upper stern, the tow lug stands on it"""
    sheet(KHEPRA, (-60.4, 60.4), (-1.830, -1.005), 'hull2', th=0.018, grid=(12, 4), rim=0.046, bev=0.007, rivets=0.18, size=0.009)
    for s in SIDES:
        gill(KHEPRA, s * 36, -1.42, 0.38, 0.38, by(4, 7, 7))


@part
def khepra_heckboden():
    sheet(KHEPRA, (119.6, 240.4), (-1.830, -1.005), 'hull', th=0.018, grid=(12, 4), rim=0.046, bev=0.007, rivets=0.18, size=0.009)
    gill(KHEPRA, 180, -1.42, 0.52, 0.38, by(4, 7, 7))


# ---------------------------------------------------------------- flaps
@both
def khepra_haube(s):
    """Hood over half the back: four long beads, a chevron in the second colour, a lattice of ribs on its inside"""
    a, l1 = side(s, 7.6, 90.4), 1.474
    tail = lambda u: -0.975 + 0.34 * abs(2 * u - 1) ** 3

    def f():
        W = Sicken(s * K_AT, 36.5, 4, 0.022, (-0.66, 1.16), *KHEPRA.st)
        sheet(W, a, (tail, l1), 'hull2', th=0.016, grid=by((16, 5), (16, 5), (16, 5)), rim=0.040, bev=0.004, rivets=0.20, size=0.0085)
        sheet(KHEPRA, side(s, 15, 83), (lambda u: 0.30 - 0.50 * abs(2 * u - 1), lambda u: 0.72 - 0.50 * abs(2 * u - 1)), 'hull', th=0.012, lift=0.062 if COARSE else 0.036, grid=(8, 2), rim=0, bev=0.003, rivets=0.19)
        gill(KHEPRA, s * K_AT, 1.30, 0.86, 0.17, by(3, 4, 4), 0.004)
        locks(KHEPRA, [(s * q, z) for q in (12, 86) for z in (1.36, 0.55, -0.35)], 0.002)
        stiff(KHEPRA, side(s, 9, 89), (-0.74, 1.40), 3, 5, 0.018, 0.036)
        if Q:
            for i in range(4):   # lattice
                z = 1.02 - 0.43 * i
                for q0, q1 in ((19, 41), (41, 19), (57, 79), (79, 57)):
                    k = 4
                    put(snake([KHEPRA.p(s * (q0 + (q1 - q0) * j / k), z - 0.38 * j / k, -0.034) for j in range(k + 1)], lambda _: 0.0095, 5), 'steel', 'titan')
    hinged(KHEPRA, s * K_AT, l1, f, 1.30, tuple((x, -0.170, -1.060) for x in (-0.645, 0.645)), 9, 'khepra_haube')


K_KUEHL = rund((-0.95, 1.062), (0.30, 1.066), (1.36, 1.030))


@both
def khepra_kuehler(s):
    """Folded cooler under a hood: one sheet of brass in pleats that open towards the rear, a pipe round it, three ribs hold it"""
    l1, l0 = 1.318, -0.840
    wide = lambda t: 13.0 + 14.0 * t ** 0.8

    def f():
        n, k = by(8, 15, 20), by(2, 4, 7)
        rows = []
        for j in range(k + 1):
            t = j / k
            z, w, d = l1 - 0.040 - (l1 - l0 - 0.060) * t, wide(t), 0.022 + 0.030 * t
            q = K_KUEHL.r(0, z)
            out = [P_(s * K_AT - w + w * i / n, q + (d if i % 2 else -d), z) for i in range(2 * n + 1)]
            rows.append(out + [P_(s * K_AT - w + w * i / n, q + (d if i % 2 else -d) - 0.008, z) for i in range(2 * n, -1, -1)])
        put(loft(rows), 'copper', 'brass')
        m = by(4, 8, 12)
        for e in SIDES:   # the pipe along both borders
            put(snake([P_(s * K_AT + e * (wide(i / m) + 1.2), K_KUEHL.r(0, l1 - (l1 - l0) * i / m) - 0.004, l1 - 0.020 - (l1 - l0 - 0.040) * i / m) for i in range(m + 1)], lambda _: 0.020, by(5, 8, 12)), 'copper', 'own')
        for z, t in ((0.86, 0.212), (0.18, 0.527), (-0.52, 0.852)):
            w = wide(t)
            sector(s * K_AT - w, s * K_AT + w, K_KUEHL.r(0, z) - 0.082, K_KUEHL.r(0, z) - 0.052, z - 0.016, z + 0.016, 'steel', 'graphite', 0.002 if Q else 0, by(4, 8, 12))
        w = wide(1.0) + 1.2
        sector(s * K_AT - w, s * K_AT + w, K_KUEHL.r(0, l0) - 0.034, K_KUEHL.r(0, l0) + 0.026, l0, l0 + 0.075, 'hull', 'own', 0.006 if Q else 0, by(5, 10, 16))
        sector(s * K_AT - 15, s * K_AT + 15, K_KUEHL.r(0, l1) - 0.034, K_KUEHL.r(0, l1) + 0.016, l1 - 0.090, l1, 'hull2', 'own', 0.005 if Q else 0, by(4, 8, 12))
        put(box(0.070, 0.050, 0.420, S_(s * K_AT) @ T(0, K_KUEHL.r(0, 1.05) - 0.066, 1.080)), 'steel', 'graphite', 0.004 if Q else 0)
    hinged(K_KUEHL, s * K_AT, l1, f, 0.50, ((0, -0.116, -0.420),), 5, 'khepra_kuehler')


@both
def khepra_lenk(s):
    """steering flap on the flank of the stern"""
    def f():
        a = side(s, 62.0, 118.0)
        W = Sicken(s * 90, 24, 3, 0.018, (-1.72, -1.12), *KHEPRA.st)
        sheet(W, a, (lambda u: -1.828 + 0.10 * abs(2 * u - 1) ** 3, -1.022), 'hull2', th=0.015, grid=by((12, 3), (12, 4), (12, 4)), rim=0.038, bev=0.003, rivets=0.18, size=0.008)
        stiff(KHEPRA, side(s, 64, 116), (-1.72, -1.06), 3, 3, 0.016, 0.034)
    hinged(KHEPRA, s * 90, -1.022, f, 0.74, ((0, -0.080, -0.400),), 5, 'khepra_lenk')


@part
def khepra_ruder():
    paddle(0.42, 0.42, 0.28, 0.022, 'hull', 0.08, 2)


# ---------------------------------------------------------------- full cover of the stern
K_ROHR = rund((-2.72, 0.930), (-2.30, 0.985), (-1.86, 1.020))


def _khepra_mantel(s):
    """half a jacket of three rings round the hot barrel, every one laps over the next"""
    for i, (z0, z1) in enumerate(((-2.700, -2.400), (-2.430, -2.120), (-2.150, -1.865))):
        sheet(K_ROHR, side(s, 2, 178), (z0, z1), 'hull' if i == 1 else 'hull2', th=0.013, lift=0.018 * i, grid=by((20, 1), (18, 1), (18, 1)), rim=0.030, bev=0.003, rivets=0.20, size=0.007)
    for a in (16, 58, 122, 164):
        for z in (-1.96, -2.56):
            fuss(K_ROHR, (s * a,), z, 0.90 if z > -2 else 0.835)


for _s, _t in ((1, '1'), (-1, '2')):
    voll('khepra_voll_mantel' + _t)((lambda s: lambda: _khepra_mantel(s))(_s))

D_FAR.update(khepra_kern=2500, khepra_technik=240, khepra_buegel=70, khepra_schild=130, khepra_kinn=90, khepra_grat=50, khepra_flanke1=70, khepra_flanke2=70, khepra_bauch1=60, khepra_bauch2=60, khepra_bauch3=60,
             khepra_heck=70, khepra_heckboden=70, khepra_haube1=260, khepra_haube2=260, khepra_kuehler1=130, khepra_kuehler2=130, khepra_lenk1=90, khepra_lenk2=90, khepra_ruder=40)
B_FAR.update(D_FAR)


# ================================================================ Bastion R-4: four shafts in a cast frame 
#   One fan feeds four slim turbines that stand in a square. A cross of cast iron parts them, five yokes hold them together. Flat armour all round, pyramids pressed
#   into it keep it from drumming. Three gates, 1.6 by 3 m, are its brakes.
_E1, _E2 = 35.6, 54.4                                  # the edges of a chamfered corner, degrees from the top
_BQ = lambda k: (1.476 * k,) * 4
BASTION = Facets((_E1, _E2, 180 - _E2, 180 - _E1), (-4.00, *_BQ(0.815)), (-3.40, *_BQ(0.925)), (-2.40, *_BQ(0.980)), (0.0, *_BQ(1.0)), (2.20, *_BQ(1.0)), (3.40, *_BQ(0.985)), (4.00, *_BQ(0.955)))
B_SCH = tuple((x * 0.470, y * 0.470) for y in (1, -1) for x in (1, -1))   # axes of the shafts
B_JOCH = (2.420, 1.240, -0.060, -1.360, -2.520)        # the yokes


def quadrat(k, z=0.0):
    """outline of the body at a station, `k` = its share of it"""
    A = [_E1, _E2, 180 - _E2, 180 - _E1, 180 + _E1, 180 + _E2, 360 - _E2, 360 - _E1]
    return [(sin(rad(a)) * BASTION.r(a, z) * k, cos(rad(a)) * BASTION.r(a, z) * k) for a in A]


def pyramide(S, a, z, w, l, h, key, lift=0.0):
    """pyramid pressed into a flat plate, its tip is cut off"""
    put(box(w, h, l, S.frame(a, z, lift + h / 2 + 0.001), (0.30, 0.42)), key, 'own', 0.006 if Q else 0)


@part
def bastion_kern():
    """A cast mouth, a bulkhead with four bells, four shafts of three sections each, the cross between them, yokes with their bolts, mains in the corners, one barrel."""
    c, k = by(18, 44, 72), by(10, 24, 40)
    put(lathe([(0.970, 2.98), (0.970, 3.80), (0.990, 3.94), (1.040, 4.010), (1.110, 4.010), (1.150, 3.930), (1.150, 3.800), (1.060, 3.740), (1.020, 2.98)], c, None, True), 'steel', 'iron', 0.006 if Q else 0)
    n = by(24, 48, 72)
    A = [360 * i / n for i in range(n)]
    put(frame([tuple(BASTION.p(a, 3.70) * 0.965)[:2] for a in A], [(sin(rad(a)) * 1.045, cos(rad(a)) * 1.045) for a in A], 3.640, 3.700), 'steel', 'iron', 0.004 if Q else 0)
    bolted(0.70, 1.070, 2.960, 0.070, 32, 'steel', 'graphite', None, c)
    put(prism(quadrat(0.860, 2.7), 2.660, 2.740), 'steel', 'iron', 0.008 if Q else 0)
    for i, (x, y) in enumerate(B_SCH):
        M = T(x, y, 0)
        put(lathe([(0.300, 2.740), (0.330, 2.800), (0.420, 2.860), (0.436, 2.880), (0.440, 2.850), (0.350, 2.780), (0.340, 2.740)], k, M, True), 'copper', 'brass')
        put(lathe([(0, 2.70), (0.345, 2.70), (0.372, 2.58), (0.372, 1.36), (0.350, 1.30), (0, 1.30)], k, M), 'steel', 'titan')
        for j in range(by(2, 5, 5)):   # casings of the compressor
            z = 2.52 - j * by(0.80, 0.27, 0.27)
            ring(0.366, 0.394, z - 0.030, z + 0.030, 'steel', 'graphite', k, 0.004, M)
        put(lathe([(0, 1.18), (0.335, 1.18), (0.376, 1.06), (0.376, 0.10), (0.340, -0.02), (0, -0.02)], k, M), 'steel', 'burnt')
        put(lathe([(0, -0.10), (0.340, -0.10), (0.362, -0.22), (0.350, -1.26), (0.325, -1.32), (0, -1.32)], k, M), 'steel', 'graphite')
        put(lathe([(0, -1.40), (0.325, -1.40), (0.345, -1.52), (0.330, -2.48), (0.318, -2.670), (0, -2.670)], k, M), 'steel', 'burnt')
        out = math.degrees(math.atan2(x, y))
        for j in range(by(3, 6, 6)):   # injectors on the side that looks out
            a = out + (j - (by(3, 6, 6) - 1) / 2) * by(50, 26, 26)
            put(rod(0.018, 0.100, M @ S_(a) @ T(0, 0.400, 0.90) @ TOY, by(5, 8, 12)), 'copper', 'brass')
        put(hoop(0.436, 0.014, T(x, y, 0.90), k, by(4, 6, 9)), 'copper', 'own')
        for z in (0.68, 0.46, 0.24) if Q else ():
            ring(0.370, 0.386, z - 0.012, z + 0.012, 'steel', 'graphite', k, 0.002, M)
        for z in (-0.46, -0.72, -0.98) if Q else ():
            ring(0.345, 0.372, z - 0.022, z + 0.022, 'steel', 'titan', k, 0.003, M)
        # a main in the corner behind every shaft
        s, t = (1 if x > 0 else -1), (1 if y > 0 else -1)
        pipe([(s * 0.62, t * 0.62, 2.60), (s * 0.835, t * 0.835, 2.44), (s * 0.835, t * 0.835, -2.30), (s * 0.60, t * 0.60, -2.50)], 0.068, 'steel', 'polished' if i % 2 else 'titan', ((1, 0.06), (1, 0.36), (1, 0.64), (1, 0.94)) if Q else (), 0.14)
    for w, h in ((0.075, 1.84), (1.84, 0.075)):   # the cross
        put(box(w, h, 5.34, T(0, 0, 0.0)), 'steel', 'iron', 0.010 if Q else 0)
    for i, z in enumerate(B_JOCH):
        d = 0.075 if i % 2 else 0.060
        put(frame(quadrat(0.905, z), quadrat(0.775, z), z - d, z + d), 'steel', 'iron', 0.008 if Q else 0)
        for a in (0, 90, 180, 270):   # lugs in the middle of every side, the cross is bolted to them
            put(box(0.34, 0.110, 2 * d + 0.030, S_(a) @ T(0, 0.985, z), (0.86, 0.9)), 'steel', 'graphite', 0.008 if Q else 0)
            for q in (-0.11, 0.11) if Q else ():
                bolt(S_(a) @ T(q, 1.040, z) @ TOY, 0.024, 0.020, 'chrome', 'polished')
        for a in (45, 135, 225, 315):
            put(box(0.24, 0.060, 2 * d + 0.020, S_(a) @ T(0, 1.315 * BASTION.r(45, z) / 1.457, z)), 'steel', 'graphite', 0.006 if Q else 0)
    put(box(0.240, 0.330, 0.360, T(0, 1.065, -2.015), (0.80, 0.85)), 'steel', 'graphite', 0.008 if Q else 0)   # pylon of the tow lug, on the cross
    # one barrel for all four
    put(prism(quadrat(0.840, -2.7), -2.740, -2.650), 'steel', 'iron', 0.008 if Q else 0)
    put(lathe([(0, -2.72), (0.985, -2.72), (1.020, -2.84), (0.990, -3.30), (0.930, -3.72), (0.890, -3.98), (0, -3.98)], c), 'steel', 'burnt')
    comb(0.985, 1.085, -3.26, -2.96, by(28, 44, 44), 0, t=0.014, alloy='iron')
    for z, r in ((-2.88, 1.065), (-3.40, 1.030), (-3.62, 0.995), (-3.88, 0.950)):   # (the ring main every engine gets lies on the third)
        ring(0.70, r, z - 0.030, z + 0.030, 'steel', 'graphite', c, 0.005)
    for z in (B_JOCH[0], B_JOCH[4]):
        posts(BASTION, (22, 68, 112, 158, 202, 248, 292, 338), z, 1.000, 0.060)


@part
def bastion_technik():
    """Controls in the valleys between the shafts: where two of them meet there is room for boxes, lines and a cooler."""
    for q, a in enumerate((0, 90, 180, 270)):
        for i, z in enumerate((1.84, 0.58, -0.72, -1.94)):
            M = S_(a) @ T(0, 0.845, z)
            if (i + q) % 3 == 0:
                board(0.30, 0.62, M, 311 + i * 7 + q)
            elif (i + q) % 3 == 1:
                unit(0.28, 0.130, 0.56, M, 9)
            else:
                cooler(0.30, 0.110, 0.52, by(9, 17, 19), M @ T(0, -0.03, 0))
            stand(M, 0.100, ((-0.09, 0.18), (0.09, 0.18), (-0.09, -0.18), (0.09, -0.18)))
        for z0, z1 in ((1.50, 0.92), (0.26, -0.40), (-1.06, -1.64)):
            loom([P_(a - 5, 0.880, z0), P_(a - 7, 0.930, (z0 + z1) / 2), P_(a - 5, 0.880, z1)], by(3, 7, 7), 0.0095, 331 + q)
            hose([P_(a + 6, 0.880, z0), P_(a + 8, 0.935, (z0 + z1) / 2), P_(a + 6, 0.880, z1)], 0.022, 'copper' if q % 2 else 'dark', 'own')


# ---------------------------------------------------------------- armour
def platte(a0, a1, z0, z1, key, key2, nx, nz, name_gap=()):
    """flat plate over one side with the halves of its corners, pyramids in rows"""
    # (the lines of the sheet run between the pyramids: a corner under one of them would be black and stain the web beside it)
    sheet(BASTION, (a0, a1), (z0, z1), key, th=0.026, grid=(by(2, 1, 1), by(nz, nz // 2, nz // 2)), rim=0.066, bev=0.008, rivets=0.24, size=0.013)
    m, w = (a0 + a1) / 2, 1.44 / nx
    for i in range(nx):
        for j in range(nz):
            if (i, j) in name_gap:
                continue
            x, z = (i + 0.5) * w - 0.72, z0 + (z1 - z0) * (j + 0.5) / nz
            pyramide(BASTION, m + math.degrees(math.atan2(x, 1.2)), z, w * 0.84, (z1 - z0) / nz * 0.80, 0.050, key2)


@part
def bastion_stirn():
    platte(-44.4, 44.4, 1.800, 3.620, 'hull2', 'hull', 2, 4, ((0, 3), (1, 3)))


@part
def bastion_kinn():
    platte(135.6, 224.4, 1.800, 3.620, 'hull2', 'hull', 2, 4, ((0, 3), (1, 3)))


@both
def bastion_wange(s):
    a = side(s, 45.6, 134.4)
    platte(a[0], a[1], 1.800, 3.620, 'hull2', 'hull', 2, 4, ((0 if s > 0 else 1, 2), (0 if s > 0 else 1, 3)))


@part
def bastion_boden():
    platte(144.8, 215.2, -1.290, 1.760, 'hull2', 'hull', 2, 4)


def ecke(i):
    """corner post between two gates"""
    a = (45, 135, 225, 315)[i]
    sheet(BASTION, (a - 9.2, a + 9.2), (-1.290, 1.760), 'hull', th=0.026, grid=(3, by(4, 6, 6)), rim=0.060, bev=0.008, rivets=0.24, size=0.013)
    for z in (1.40, 0.24, -0.92):
        put(box(0.200, 0.060, 0.300, BASTION.frame(a, z, 0.020), (0.72, 0.8)), 'steel', 'graphite', 0.008 if Q else 0)
        for q in (-0.10, 0.10) if Q else ():
            bolt(BASTION.frame(a, z + q, 0.050) @ TOY, 0.022, 0.016, 'chrome', 'polished')


for _i in range(4):
    _f = (lambda i: lambda: ecke(i))(_i)
    _f.__name__ = 'bastion_eck%d' % (_i + 1)
    part(_f)


@part
def bastion_heck():
    platte(-44.4, 44.4, -2.700, -1.330, 'hull', 'hull2', 2, 2)


@part
def bastion_heckboden():
    platte(135.6, 224.4, -2.700, -1.330, 'hull', 'hull2', 2, 2)


def tor(a, name, key, key2):
    """Gate: a thick plate with two rows of pyramids, deep ribs and two racks behind it"""
    a0, a1, l0, l1 = a - 35.2, a + 35.2, -1.270, 1.745

    def f():
        sheet(BASTION, (a0, a1), (l0, l1), key, th=0.030, grid=(by(2, 1, 1), by(4, 2, 2)), rim=0.085, bev=0.009, rivets=0.24, size=0.014)
        for i in range(2):
            for j in range(4):
                x, z = (i - 0.5) * 0.76, l1 - (l1 - l0) / 4 * (j + 0.5)
                pyramide(BASTION, a + math.degrees(math.atan2(x, 1.2)), z, 0.62, 0.61, 0.056, key2)
        for x in (-0.60, -0.20, 0.20, 0.60):   # ribs along, ribs across
            put(box(0.034, 0.090, 2.72, S_(a) @ T(x, 1.200 - 0.070, 0.235)), 'steel', 'iron', 0.005 if Q else 0)
        for j in range(by(4, 7, 7)):
            put(box(1.44, 0.070, 0.030, S_(a) @ T(0, 1.200 - 0.062, 1.50 - 2.52 * j / (by(4, 7, 7) - 1))), 'steel', 'iron', 0.004 if Q else 0)
        for x in (-0.40, 0.40):   # racks the gate is driven by
            put(box(0.060, 0.030, 2.30, S_(a) @ T(x, 1.200 - 0.110, 0.20)), 'steel', 'graphite', 0.004 if Q else 0)
            for j in range(by(0, 26, 26)):
                put(box(0.056, 0.024, 0.040, S_(a) @ T(x, 1.200 - 0.134, 1.30 - 0.088 * j), (1, 0.5)), 'steel', 'polished')
    hinged(BASTION, a, l1, f, 1.44, ((-0.52, -0.190, -1.66), (0.52, -0.190, -1.66)), 7, name)


@part
def bastion_tor1():
    tor(90, 'bastion_tor1', 'hull2', 'hull')


@part
def bastion_tor2():
    tor(-90, 'bastion_tor2', 'hull2', 'hull')


@part
def bastion_tor3():
    tor(0, 'bastion_tor3', 'hull2', 'hull')


@both
def bastion_lenk(s):
    def f():
        a = side(s, 46.0, 134.0)
        sheet(BASTION, a, (-2.690, -1.350), 'hull', th=0.024, grid=(by(2, 1, 1), 1), rim=0.060, bev=0.008, rivets=0.24, size=0.013)
        for i in range(2):
            pyramide(BASTION, s * 90 + math.degrees(math.atan2((i - 0.5) * 0.74, 1.2)), -2.02, 0.60, 0.96, 0.050, 'hull2')
        for x in (-0.50, 0.0, 0.50):
            put(box(0.030, 0.070, 1.14, S_(s * 90) @ T(x, 1.085, -2.02)), 'steel', 'iron', 0.004 if Q else 0)
    hinged(BASTION, s * 90, -1.350, f, 1.30, ((0, -0.150, -0.640),), 5, 'bastion_lenk')


@part
def bastion_ruder():
    paddle(0.52, 0.52, 0.34, 0.030, 'hull2', 0.10, 2)


B_FAR.update(bastion_kern=2600, bastion_technik=300, bastion_stirn=100, bastion_kinn=100, bastion_wange1=100, bastion_wange2=100, bastion_boden=110, bastion_eck1=40, bastion_eck2=40, bastion_eck3=40, bastion_eck4=40,
             bastion_heck=80, bastion_heckboden=80, bastion_tor1=190, bastion_tor2=190, bastion_tor3=190, bastion_lenk1=90, bastion_lenk2=90, bastion_ruder=40)
