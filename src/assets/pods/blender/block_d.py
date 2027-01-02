# Block D (02.01.2027, issue 53: „mach den rest auch“): the racers that still had a closed body. Built like block C: an engine that is finished without a
# sheet, forged bodywork round it, large flaps with an idea of their own. All designs are our own, the form follows from the task and never from the name.
#
#   Khepra S6      jointed    a turbine in six ring casings, bellows of bronze between them: hot, it grows by a hand and nothing tears. Every casing blows bleed air
#                             into a collector on either flank. Two hoods span the back, under each of them a folded cooler of brass swings out behind them
#   Bastion R-4    squared     one fan, four slim turbines in a cast cross, held by five yokes. Flat armour with pressed pyramids, three gates as brakes
#   Silex V3       three-sided a slender turbine between three linear motors that reach two metres out in front of its mouth. Three flat sails, plates of copper on their
#                              inside: they brake by the wind and by the currents the field of the rails drives through the copper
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


# ================================================================ Silex V3: three-sided
#   Three rails of stator packs pull the air in and throw it into a slim axial turbine. The body between them is a rounded triangle: a flat face opens as one flap, and
#   every corner carries a rail. Banks of capacitors and chokes under the flaps feed the packs.
class Dreikant(Skin):
    """rounded triangle: flat faces at 60, 180 and 300 degrees, corners on top and at 120 to both sides.
    Stations: (z, distance of a face from the axis, radius of the round form, share of the triangle)"""

    def r(self, a, z):
        h, q, t = self.row(z)
        s = sum(max(0.0, cos(rad(a - f))) ** 1.61 for f in (60, 180, 300))
        return q * (1 - t) + h * s ** (-1 / 1.61) * t


SILEX = Dreikant((-4.40, 0.545, 0.640, 0.0), (-3.75, 0.600, 0.700, 0.25), (-2.50, 0.735, 0.800, 0.85), (-1.46, 0.800, 0.860, 1.0), (0.20, 0.825, 0.900, 1.0), (1.60, 0.825, 0.900, 1.0), (2.42, 0.800, 0.862, 0.12))
SX_RAIL = rund((-1.75, 1.130), (-1.20, 1.225), (0.40, 1.335), (2.40, 1.385), (3.80, 1.315), (4.46, 1.200))   # back of a rail
SX_JOCH = (1.420, 0.100, -1.300, -2.360)               # the frames everything stands on
SX_FACE, SX_ECKE = (60, 180, 300), (0, 120, 240)


def sx_spant(z, k, ri, d, alloy):
    """three-sided frame between the turbine and the skin"""
    n = by(24, 48, 84)
    A = [360 * i / n for i in range(n)]
    put(frame([tuple(SILEX.p(a, z) * k)[:2] for a in A], [(sin(rad(a)) * ri, cos(rad(a)) * ri) for a in A], z - d, z + d), 'steel', alloy, 0.007 if Q else 0)
    for a in SX_ECKE:   # a shoe on every corner takes the foot of a rail
        put(box(0.250, 0.110, 2 * d + 0.070, S_(a) @ T(0, SILEX.r(a, z) * k - 0.020, z), (0.82, 0.9)), 'steel', 'graphite', 0.007 if Q else 0)
        for x in (-0.085, 0.085) if Q else ():
            bolt(S_(a) @ T(x, SILEX.r(a, z) * k + 0.034, z) @ TOY, 0.019, 0.016, 'chrome', 'polished')


@part
def silex_kern():
    """A polished lip, a funnel, a slender stepped compressor, the burner, a turbine and a long barrel. Four three-sided frames, three longerons in the corners."""
    c = by(16, 40, 64)
    put(lathe([(0.722, 2.300), (0.722, 2.36), (0.736, 2.455), (0.782, 2.520), (0.832, 2.515), (0.860, 2.440), (0.852, 2.385), (0.806, 2.350), (0.790, 2.300)], c, None, True), 'chrome', 'polished')
    put(lathe([(0.722, 1.95), (0.722, 2.310), (0.780, 2.310), (0.766, 1.95)], c, None, True), 'steel', 'titan')
    for z in (2.045, 2.130, 2.215) if Q else ():
        ring(0.760, 0.792, z - 0.011, z + 0.011, 'steel', 'graphite', c, 0.003)
    comb(0.768, 0.806, 2.235, 2.300, by(0, 36, 36), 0, t=0.012, alloy='graphite') if Q else None
    bolted(0.46, 0.792, 1.945, 0.060, 30, 'steel', 'graphite', None, c)
    put(lathe([(0, 1.93), (0.745, 1.93), (0.735, 1.86), (0.640, 1.70), (0.545, 1.56), (0.505, 1.46), (0, 1.46)], c), 'steel', 'titan')
    comb(0.600, 0.742, 1.640, 1.900, by(18, 36, 36), 0, t=0.010, alloy='graphite')
    put(lathe([(0, 1.50), (0.500, 1.50), (0.500, 0.98), (0.482, 0.94), (0.482, 0.46), (0.466, 0.42), (0.466, 0.00), (0, 0.00)], c), 'steel', 'iron')
    for j in range(by(3, 7, 7)):   # casings of the compressor, the spindles of its vanes look out of every second one
        z = 1.30 - j * by(0.54, 0.18, 0.18)
        r = 0.500 if z > 0.96 else 0.482 if z > 0.44 else 0.466
        ring(r - 0.010, r + 0.028, z - 0.024, z + 0.024, 'steel', 'graphite' if j % 2 else 'titan', c, 0.004)
        for k in range(by(0, 18, 24)) if j % 2 == 0 else ():
            bolt(S_((k + 0.5) * 360 / by(1, 18, 24)) @ T(0, r + 0.028, z) @ TOY, 0.0105, 0.014, 'chrome', 'polished')
    put(lathe([(0, 0.04), (0.500, 0.04), (0.530, -0.04), (0.530, -1.06), (0.505, -1.18), (0, -1.18)], c), 'steel', 'burnt')
    for z in (-0.32, -0.54, -0.76, -0.98) if Q else ():
        ring(0.522, 0.548, z - 0.016, z + 0.016, 'steel', 'graphite', c, 0.003)
    for k in range(by(6, 12, 12)):
        put(rod(0.021, 0.120, S_((k + 0.5) * 360 / by(6, 12, 12)) @ T(0, 0.572, -0.12) @ TOY, by(5, 9, 14)), 'copper', 'brass')
    put(hoop(0.604, 0.016, T(0, 0, -0.12), c, by(4, 6, 9)), 'copper', 'own')
    put(lathe([(0, -1.12), (0.560, -1.12), (0.600, -1.24), (0.612, -1.90), (0.642, -2.44), (0.642, -2.54), (0, -2.54)], c), 'steel', 'titan')
    for z in (-1.58, -1.84, -2.10):
        ring(0.596, 0.658, z - 0.022, z + 0.022, 'steel', 'graphite', c, 0.004)
    put(lathe([(0, -2.46), (0.660, -2.46), (0.672, -2.60), (0.645, -3.40), (0.610, -4.10), (0.596, -4.42), (0, -4.42)], c), 'steel', 'burnt')
    for z, r in ((-2.58, 0.722), (-3.16, 0.700), (-3.64, 0.678), (-3.90, 0.658), (-4.14, 0.642), (-4.35, 0.628)):
        ring(0.50, r, z - 0.024, z + 0.024, 'steel', 'graphite', c, 0.004)
    comb(0.600, 0.664, -4.12, -3.92, by(18, 30, 30), 0, t=0.012, alloy='titan')
    for z, k, ri, alloy in zip(SX_JOCH, (0.80, 0.80, 0.80, 0.84), (0.46, 0.45, 0.50, 0.60), ('iron', 'titan', 'iron', 'titan')):
        sx_spant(z, k, ri, 0.050, alloy)
    for a in SX_ECKE:
        for (z0, k0), (z1, k1) in (((SX_JOCH[0], 0.74), (SX_JOCH[2], 0.74)), ((SX_JOCH[2], 0.74), (SX_JOCH[3], 0.78))):
            bar(P_(a, SILEX.r(a, z0) * k0, z0), P_(a, SILEX.r(a, z1) * k1, z1), 0.034, 'steel', 'titan')
    put(box(0.500, 0.420, 0.420, T(0, 0.790, -2.120), (0.42, 0.85)), 'steel', 'graphite', 0.008 if Q else 0)   # pylon of the tow lug
    for f in SX_FACE:   # guide rods of the field, inside the three rings and clear of them: a rail has to come off without taking them along
        line = [P_(f, 0.832, 2.455), P_(f, 0.905, 2.700), P_(f, SX_RAIL.r(0, 2.95) - 0.400, 2.950), P_(f, SX_RAIL.r(0, 3.50) - 0.400, 3.500), P_(f, SX_RAIL.r(0, 4.05) - 0.400, 4.050), P_(f, 0.840, 4.330)]
        put(snake(line, lambda t: 0.020 - 0.008 * t, by(4, 7, 10)), 'steel', 'graphite')
        put(rod(0.022, 0.050, T(*line[-1]), by(5, 9, 14)), 'chrome', 'polished')
        put(rod(0.034, 0.060, at(line[0], line[1] - line[0]), by(5, 9, 14)), 'steel', 'titan')
    posts(SILEX, (22, 60, 98, 142, 180, 218, 262, 300, 338), 2.000, 0.740, 0.050)
    for z, r0 in ((-2.58, 0.700), (-3.64, 0.660)):
        posts(SILEX, (20, 60, 100, 140, 180, 220, 260, 300, 340), z, r0, 0.044)
    for z in (SX_JOCH[2] - 0.20, SX_JOCH[3]):
        posts(SILEX, (146, 180, 214), z, 0.620, 0.050)


def sx_bank(f, z, seed):
    """three capacitors side by side on two saddles, a bar of copper joins them"""
    if COARSE:
        put(box(0.600, 0.170, 0.780, S_(f) @ T(0, 0.588, z)), 'steel', 'polished')
        return
    for z0 in (-0.24, 0.24):
        put(box(0.620, 0.060, 0.070, S_(f) @ T(0, 0.500, z + z0), (0.96, 0.8)), 'steel', 'graphite', 0.004 if Q else 0)
    for i, x in enumerate((-0.212, 0.0, 0.212)):
        M = S_(f) @ T(x, 0.588, z)
        put(lathe([(0, -0.400), (0.066, -0.400), (0.088, -0.374), (0.088, 0.350), (0.066, 0.376), (0, 0.376)], by(7, 14, 22), M), 'hull2' if i == 1 else 'steel', 'own' if i == 1 else 'polished')
        for q in (-0.24, 0.24):
            put(lathe([(0.084, q - 0.020), (0.100, q - 0.020), (0.100, q + 0.020), (0.084, q + 0.020)], by(7, 14, 22), M, True), 'steel', 'graphite')
        if Q:
            insulator(M @ Vector((0, 0, 0.370)), S_(f) @ Vector((0, 0, 1)), 0.110, 0.036, 4, 10)
            bolt(S_(f) @ T(x, 0.606, z + 0.488) @ TOY, 0.017, 0.014, 'chrome', 'polished')
    put(box(0.520, 0.028, 0.050, S_(f) @ T(0, 0.590, z + 0.486)), 'copper', 'own', 0.003 if Q else 0)
    for s in SIDES:   # to the packs of the rails on both sides
        pipe([P_(f + s * 24, 0.640, z + 0.486), P_(f + s * 34, 0.720, z + 0.500), P_(f + s * 46, 0.800, z + 0.560), P_(f + s * 53, 0.830, z + 0.630)], 0.020, 'copper', 'own', ((1, 0.5),) if Q else (), 0.05)


def sx_drossel(f, z, seed):
    """choke: a winding of bare copper between two cheeks, its control box beside it"""
    if COARSE:
        put(box(0.260, 0.220, 0.660, S_(f) @ T(-0.130, 0.600, z)), 'copper')
        put(box(0.230, 0.110, 0.500, S_(f) @ T(0.190, 0.600, z)), 'dark', 'graphite')
        return
    for z0 in (-0.33, 0.33):
        put(box(0.300, 0.110, 0.050, S_(f) @ T(-0.130, 0.520, z + z0), (0.9, 0.9)), 'steel', 'graphite', 0.004 if Q else 0)
        put(rod(0.140, 0.032, S_(f) @ T(-0.130, 0.604, z + z0), by(8, 18, 28)), 'dark', 'graphite', 0.003 if Q else 0)
    put(lathe([(0, -0.325)] + ribbed(0.120, -0.325, 0.325, by(3, 14, 18), 0.024) + [(0, 0.325)], by(7, 16, 24), S_(f) @ T(-0.130, 0.604, z)), 'copper', 'own')
    M = S_(f) @ T(0.190, 0.600, z)
    if seed % 2:
        board(0.240, 0.520, M, 400 + seed)
        stand(M, 0.100, ((-0.08, 0.20), (0.08, 0.20), (-0.08, -0.20), (0.08, -0.20)))
    else:
        unit(0.230, 0.110, 0.500, M, 9)
        stand(M @ T(0, -0.045, 0), 0.090, ((-0.07, 0.18), (0.07, 0.18), (0, -0.18)))
    loom([S_(f) @ Vector((0.19, 0.625, z + 0.26)), S_(f) @ Vector((0.10, 0.660, z + 0.40)), S_(f) @ Vector((-0.10, 0.640, z + 0.42)), S_(f) @ Vector((-0.13, 0.560, z + 0.34))], by(3, 7, 7), 0.0085, 410 + seed)
    for s in SIDES:
        pipe([P_(f + s * 20, 0.600, z - 0.300), P_(f + s * 32, 0.700, z - 0.320), P_(f + s * 46, 0.800, z - 0.380), P_(f + s * 53, 0.825, z - 0.470)], 0.020, 'copper', 'own', ((1, 0.5),) if Q else (), 0.05)


@part
def silex_technik():
    """Under every flap a bank of capacitors and a choke with its controls; in the corners the coolant of the rails, round the turbine boxes and lines."""
    for i, f in enumerate(SX_FACE):
        for j, z in enumerate((0.730, -0.640)):
            (sx_bank if (i + j) % 2 == 0 else sx_drossel)(f, z, i * 3 + j)
        M = S_(f) @ T(0, 0.672, -1.960)
        unit(0.300, 0.060, 0.300, M, 6)
        for s in SIDES if not COARSE else ():
            pipe([P_(f + s * 26, 0.560, -1.14), P_(f + s * 26, 0.690, -1.24), P_(f + s * 26, 0.700, -2.20), P_(f + s * 26, 0.655, -2.34)], 0.017, 'steel' if s > 0 else 'copper', 'polished' if s > 0 else 'own', ((1, 0.2), (1, 0.6)) if Q else (), 0.05)
    for i, a in enumerate(SX_ECKE):
        for s in SIDES if not COARSE else (1,):
            pipe([P_(a + s * 11, 0.600, 1.300), P_(a + s * 11, 0.760, 1.220), P_(a + s * 11, 0.760, 0.260), P_(a + s * 11, 0.640, 0.180)], 0.022, 'steel', 'titan', ((1, 0.25), (1, 0.75)) if Q else (), 0.06)
            pipe([P_(a + s * 11, 0.580, 0.000), P_(a + s * 11, 0.760, -0.080), P_(a + s * 11, 0.760, -1.060), P_(a + s * 11, 0.600, -1.160)], 0.022, 'copper', 'own', ((1, 0.25), (1, 0.75)) if Q else (), 0.06)
        loom([P_(a + 4, 0.510, 1.180), P_(a + 5, 0.640, 1.060), P_(a + 4, 0.640, 0.420), P_(a + 4, 0.500, 0.300)], by(3, 7, 7), 0.0085, 431 + i)


@part
def silex_schiene():
    """One rail, drawn on top: a painted girder, a yoke of laminated iron, seventeen teeth with their windings, three feet; in front of the mouth it carries its third of three field rings."""
    R_ = lambda z: SX_RAIL.r(0, z)
    wide = line_(((-1.75, 0.090), (-1.20, 0.150), (0.20, 0.175), (2.60, 0.160), (3.80, 0.110), (4.46, 0.050)))
    k = by(7, 16, 28)
    rows = []
    for i in range(k + 1):
        z = -1.75 + 6.21 * i / k
        w, r = wide(z), R_(z)
        rows.append([(-w, r - 0.074, z), (-w * 0.66, r - 0.010, z), (-w * 0.30, r, z), (w * 0.30, r, z), (w * 0.66, r - 0.010, z), (w, r - 0.074, z), (w * 0.84, r - 0.102, z), (-w * 0.84, r - 0.102, z)])
    put(loft(rows), 'hull', 'own', 0.005 if Q else 0)
    rows = []   # stripe along its back
    for i in range(k + 1):
        z = -1.30 + 4.60 * i / k
        w, r = wide(z) * 0.24, R_(z)
        rows.append([(-w, r - 0.006, z), (-w * 0.8, r + 0.009, z), (w * 0.8, r + 0.009, z), (w, r - 0.006, z)])
    put(loft(rows), 'hull2', 'own', 0.002 if Q else 0)
    rows = []
    for i in range(k + 1):
        z = -1.42 + 5.62 * i / k
        r = R_(z)
        rows.append([(-0.072, r - 0.160, z), (-0.072, r - 0.092, z), (0.072, r - 0.092, z), (0.072, r - 0.160, z)])
    put(loft(rows), 'steel', 'graphite')
    n = by(6, 17, 17)
    for i in range(n):   # stator packs: an iron tooth in a winding of copper
        z = -0.56 + 3.10 * i / (n - 1)
        M = T(0, R_(z) - 0.190, z) @ R('X', -math.atan((R_(z + 0.05) - R_(z - 0.05)) / 0.1))
        put(box(0.212, 0.068, 0.140 if Q else 0.300, M, (0.94, 0.94)), 'copper', 'own' if i % 4 else 'burnt', 0.020 if Q else 0, by(1, 2, 2))
        put(box(0.118, 0.110, 0.070, M @ T(0, -0.012, 0)), 'steel', 'iron', 0.004 if Q == 2 else 0)
    for s in SIDES:   # coolant along both sides of the yoke
        pipe([(s * 0.098, R_(z) - 0.128, z) for z in [-1.30 + 4.0 * i / by(4, 8, 14) for i in range(by(4, 8, 14) + 1)]], 0.015, 'steel' if s > 0 else 'copper', 'polished' if s > 0 else 'own')
    for z, k_ in zip(SX_JOCH[:3], (0.80, 0.80, 0.80)):   # feet, through the sheet on the corner down to the frames
        y0, y1 = SILEX.r(0, z) * k_ - 0.030, R_(z) - 0.120
        put(box(0.150, y1 - y0, 0.210, T(0, (y0 + y1) / 2, z), (0.86, 0.86)), 'steel', 'titan', 0.008 if Q else 0)
        put(box(0.220, 0.030, 0.290, SILEX.frame(0, z, 0.012), (0.90, 0.92)), 'steel', 'graphite', 0.005 if Q else 0)
        for x in SIDES if Q else ():
            for q in SIDES:
                bolt(SILEX.frame(0, z, 0.027) @ T(x * 0.090, 0, q * 0.120) @ TOY, 0.013, 0.012, 'chrome', 'polished')
    for i, z in enumerate((2.95, 3.50, 4.05)):   # a third of every field ring
        r = R_(z) - 0.270
        arc(-58, 58, r, z, 0.044, 'steel', 'graphite', by(6, 16, 26), by(4, 6, 10))
        m = by(4, 9, 9)
        for j in range(m):
            a = (j - (m - 1) / 2) * by(28, 12.3, 12.3)
            arc(a - by(12, 5.25, 5.25), a + by(12, 5.25, 5.25), r, z, 0.060, 'copper', 'burnt' if (i + 2 * j) % 7 == 3 else 'own', by(2, 3, 4), by(5, 8, 12))
        if Q:
            arc(-55, 55, r - 0.064, z, 0.010, 'glow', 'own', 20, 5)
        for s in SIDES:   # ceramic ends, a hand of air to the next third
            put(rod(0.064, 0.040, at(P_(s * 57.2, r, z), P_(s * 57.2 + 90, 1, 0)), by(5, 12, 18)), 'chrome', 'polished', 0.006 if Q else 0)
        put(box(0.130, 0.190, 0.120, T(0, r + 0.085, z), (0.80, 0.80)), 'steel', 'graphite', 0.006 if Q else 0)
        for s in SIDES if Q else ():   # two stays keep the ring from ringing
            bar((s * 0.050, r + 0.150, z - 0.020), P_(s * 22, r + 0.020, z), 0.013, 'steel', 'titan')
    put(loft([[(-0.050, R_(4.40) - 0.100, 4.40), (-0.040, R_(4.40) - 0.004, 4.40), (0.040, R_(4.40) - 0.004, 4.40), (0.050, R_(4.40) - 0.100, 4.40)], [(-0.016, 1.118, 4.545), (-0.014, 1.140, 4.545), (0.014, 1.140, 4.545), (0.016, 1.118, 4.545)]]), 'steel', 'polished', 0.003 if Q else 0)


# ---------------------------------------------------------------- bodywork
def sx_bug(f):
    """third of the cowl: in front it is round like the mouth, behind it three-sided like the body"""
    sheet(SILEX, (f - 59.2, f + 59.2), (1.655, 2.405), 'hull', th=0.018, grid=by((8, 3), (12, 4), (12, 5)), rim=0.042, bev=0.006, rivets=0.17, size=0.0085)
    ply(SILEX, (f - 57, f + 57), (2.315, 2.385), 'hull2', th=0.010, lift=0.030 if COARSE else None, grid=(10, 1), rivets=0.20)
    if f == 180:
        gill(SILEX, 198, 1.90, 0.30, 0.26, by(4, 7, 7)), gill(SILEX, 162, 1.90, 0.30, 0.26, by(4, 7, 7))
    else:
        gill(SILEX, f - 8 if f < 180 else f + 8, 1.84, 0.34, 0.20, by(3, 6, 6))
    locks(SILEX, [(f + d, z) for d in (-54, 0, 54) for z in (1.70,)])


def sx_grat(a):
    """long strip under a rail, from the cowl to the stern"""
    sheet(SILEX, (a - 13.6, a + 13.6), (-2.465, 1.605), 'hull2', th=0.018, grid=by((3, 7), (4, 11), (4, 13)), rim=0.044, bev=0.006, rivets=0.19, size=0.0085)
    for z in (-0.60, 0.76) if Q else ():
        gill(SILEX, a, z, 0.22, 0.46, 9)


def sx_mantel(f):
    """third of the jacket round the barrel, its rear border is drawn out to a tongue"""
    sheet(SILEX, (f - 58.6, f + 58.6), (lambda u: -3.740 + 0.300 * abs(2 * u - 1) ** 1.7, lambda u: -2.505), 'hull', th=0.018, grid=by((8, 3), (12, 5), (14, 6)), rim=0.042, bev=0.006, rivets=0.18, size=0.0085)
    ply(SILEX, (f - 26, f + 26), (lambda u: -3.66 + 0.10 * abs(2 * u - 1), lambda u: -3.50 + 0.10 * abs(2 * u - 1)), 'hull2', th=0.010, lift=0.030 if COARSE else None, grid=(6, 1), rivets=0.18)
    gill(SILEX, f, -2.94, 0.36, 0.44, by(5, 9, 9))


for _n, _F, _A in (('bug', sx_bug, SX_FACE), ('grat', sx_grat, SX_ECKE), ('mantel', sx_mantel, SX_FACE)):
    for _i, _a in enumerate(_A):
        _f = (lambda F, a: lambda: F(a))(_F, _a)
        _f.__name__ = 'silex_%s%d' % (_n, _i + 1)
        part(_f)


@part
def silex_boden():
    sheet(SILEX, (134.9, 225.1), (-2.465, -1.462), 'hull', th=0.018, grid=by((6, 3), (9, 4), (10, 5)), rim=0.044, bev=0.006, rivets=0.19, size=0.0085)
    for s in SIDES:
        gill(SILEX, 180 + s * 19, -1.96, 0.34, 0.46, by(5, 9, 9))


# ---------------------------------------------------------------- flaps
@part
def silex_segel():
    """Sail: one whole face of the body, 1.5 by 3 m, drawn at 60 degrees and used on all three. Field lines are pressed into its paint; inside three plates of finned copper between iron ribs."""
    a0, a1, l0, l1 = 14.7, 105.3, -1.400, 1.585
    tail = lambda u: l0 + 0.150 * abs(2 * u - 1) ** 5

    def f():
        sheet(SILEX, (a0, a1), (tail, l1), 'hull', th=0.020, grid=by((10, 4), (14, 6), (14, 8)), rim=0.052, bev=0.006, rivets=0.20, size=0.0085)
        ply(SILEX, (19, 101), (lambda u: 1.190 + 0.10 * abs(2 * u - 1), 1.500), 'hull2', th=0.012, lift=0.034 if COARSE else None, grid=(10, 1), rivets=0.18)
        ply(SILEX, (21, 99), (lambda u: -1.190 + 0.34 * abs(2 * u - 1), lambda u: -0.880 + 0.34 * abs(2 * u - 1)), 'hull2', th=0.012, lift=0.034 if COARSE else None, grid=(10, 1), rivets=0.18)
        for s in SIDES if Q else ():   # two layers beside a channel that grows wider towards the end
            inner, outer = (lambda v, s=s: 60 + s * (17.0 - 9.0 * v)), (lambda v, s=s: 60 + s * (37.0 - 2.0 * v))
            sheet(SILEX, (inner, outer) if s > 0 else (outer, inner), (lambda u, s=s: -0.640 + 0.26 * (u if s < 0 else 1 - u), lambda u, s=s: 1.060 - 0.10 * (u if s > 0 else 1 - u)), 'hull', th=0.012, lift=0.012, grid=(4, 7), rim=0, bev=0.004, rivets=0.20, size=0.0075)
            for j in range(3):   # drain slots in each of them
                put(box(0.150, 0.010, 0.020, SILEX.frame(60 + s * 26, 0.640 - 0.060 * j, 0.016)), 'dark', 'graphite')
        gill(SILEX, 60, 0.260, 0.26, 0.90, by(7, 16, 16), 0.0, 40, 'steel', 'graphite')
        locks(SILEX, [(d, z) for d in (18, 102) for z in (1.06, 0.30, -0.46, -1.14)], 0.001)
        stiff(SILEX, (18, 102), (-1.300, 1.500), 4, 6, 0.020, 0.046)
        for i in range(3):   # finned plates: the field drives a current through them that holds the racer back
            a = 39 + 21 * i
            put(box(0.214, 0.012, 2.300, SILEX.frame(a, 0.080, -0.030)), 'copper', 'own', 0.002 if Q == 2 else 0)
            for j in range(by(5, 18, 26)):
                z = 1.150 - 2.140 * j / (by(5, 18, 26) - 1)
                put(box(0.196, 0.034, 0.012 if Q else 0.05, SILEX.frame(a, z, -0.050)), 'copper', 'burnt' if j % 5 == 2 else 'own')
    hinged(SILEX, 60, l1, f, 1.400, ((-0.505, -0.100, -1.050), (0.505, -0.100, -1.050)), 9, 'silex_segel')


@part
def silex_lenk():
    """Steering flap behind a sail"""
    def f():
        sheet(SILEX, (17.0, 103.0), (lambda u: -2.462 + 0.10 * abs(2 * u - 1) ** 4, lambda u: -1.470), 'hull2', th=0.018, grid=by((8, 2), (12, 4), (14, 4)), rim=0.044, bev=0.005, rivets=0.19, size=0.0085)
        ply(SILEX, (22, 98), (lambda u: -2.345 + 0.06 * abs(2 * u - 1), lambda u: -2.165 + 0.06 * abs(2 * u - 1)), 'hull', th=0.010, lift=0.030 if COARSE else None, grid=(9, 1), rivets=0.18)
        gill(SILEX, 60, -1.840, 0.74, 0.30, by(3, 7, 7), 0.0, 40, 'steel', 'graphite')
        locks(SILEX, [(d, -1.540) for d in (26, 60, 94)], 0.001)
        stiff(SILEX, (20, 100), (-2.400, -1.540), 3, 4, 0.018, 0.040)
    hinged(SILEX, 60, -1.470, f, 1.050, ((0, -0.092, -0.440),), 7, 'silex_lenk')


@part
def silex_ruder():
    paddle(0.60, 0.66, 0.36, 0.030, 'hull', 0.16, 0)
    for t in (0.30, 0.55) if Q else ():   # two beads stiffen it
        put(box(0.020, 0.052 - 0.020 * t, 0.300, T(0.60 * t + 0.06, 0, -0.16 * t - 0.290)), 'hull2', 'own', 0.004)


B_FAR.update(silex_kern=1500, silex_technik=420, silex_schiene=300, silex_segel=170, silex_lenk=80, silex_ruder=40, silex_boden=60, **{'silex_%s%d' % (n, i + 1): q for n, q in (('bug', 90), ('grat', 60), ('mantel', 90)) for i in range(3)})


# ================================================================ Vesper K-6: a flat lens
#   The racer that changes its line fastest and stands heat worst. A slim two-shaft turbine lies in a body wider than it is high, two long field coils beside it in the
#   shoulders. Four blades cover the back: they open like a fan, each one wider than the one before, and wear a shield of golden foil on their inside.
VESPER = Skin((-3.72, 0.590, 0.590, 0.590, 2.0), (-2.66, 0.740, 0.710, 0.710, 2.0), (-1.92, 0.900, 0.790, 0.790, 1.88), (-0.30, 1.010, 0.850, 0.850, 1.80), (1.30, 1.035, 0.865, 0.865, 1.80), (2.60, 0.950, 0.845, 0.845, 1.88), (3.62, 0.800, 0.790, 0.790, 2.0))
VE_JOCH = (1.300, -0.060, -1.920)
VE_Z1 = 1.420                                          # hinges of the fan
VE_BLATT = ((-79.5, -40.5, -1.180), (-39.5, -0.6, -1.420), (0.6, 39.5, -1.660), (40.5, 79.5, -1.880))   # from, to, tail: every blade a hand longer


def lager(S, a, z):
    """frame of a hinge that follows the skin and not the radius: on a flat body the two differ by up to 15 degrees"""
    n = S.n(a, z)
    return Matrix.Translation(S.p(a, z, -0.014)) @ S_(math.degrees(math.atan2(n.x, n.y)))


def hinged_on(S, a, z, build, w, eyes=(), knuckles=5, name=''):
    """`hinged` for a flat body"""
    build()
    F = lager(S, a, z)
    M = F.inverted()
    for o in list(bpy.data.objects):
        o.data.transform(M)
    k = by(3, knuckles, knuckles)
    for i in range(k):
        put(rod(0.021, w / k * 0.84, T(w * ((i + 0.5) / k - 0.5) * 0.92, -0.016, 0) @ TOX, by(6, 10, 16)), 'steel' if i % 2 else 'dark', 'titan' if i % 2 else 'graphite')
    for x, y, d in eyes:
        for q in (-0.027, 0.027):
            put(box(0.011, 0.085, 0.085, T(x + q, y + 0.010, d)), 'steel', 'titan', 0.002 if Q == 2 else 0)
        bar((x - 0.042, y, d), (x + 0.042, y, d), 0.011, 'chrome', 'polished', 6)
    if Q == 1:
        h, n = F.translation, S.n(a, z)
        print('HINGE', name, round(math.degrees(math.atan2(n.x, n.y)), 2), [round(c, 4) for c in h])


def oval(S, z, k, ri, d, alloy):
    """frame between the turbine and the skin"""
    n = by(20, 44, 72)
    A = [360 * i / n for i in range(n)]
    put(frame([tuple(S.p(a, z) * k)[:2] for a in A], [(sin(rad(a)) * ri, cos(rad(a)) * ri) for a in A], z - d, z + d), 'steel', alloy, 0.007 if Q else 0)


@part
def vesper_kern():
    """A lip that draws back at the flanks, a funnel, a slim compressor, the burner, a turbine, a short barrel. Three oval frames carry the coils, the fan and the sheets."""
    c = by(16, 40, 64)
    prof = [(0.672, -0.340), (0.672, -0.100), (0.692, -0.020), (0.730, 0.022), (0.764, 0.006), (None, -0.070), (None, -0.130), (0.742, -0.150), (0.716, -0.340)]
    v, n = [], c
    for r, dz in prof:
        for i in range(n):
            a = 360 * i / n
            v.append(P_(a, VESPER.r(a, 3.60) - 0.004 if r is None else r, 3.740 + dz - 0.120 * sin(rad(a)) ** 2 * (1 + dz / 0.340)))
    m = len(prof)
    put(raw(v, [(j * n + i, j * n + (i + 1) % n, ((j + 1) % m) * n + (i + 1) % n, ((j + 1) % m) * n + i) for j in range(m) for i in range(n)]), 'copper', 'brass')
    put(lathe([(0.672, 2.84), (0.672, 3.42), (0.724, 3.42), (0.716, 2.84)], c, None, True), 'steel', 'titan')
    for z in (2.98, 3.10, 3.22, 3.34) if Q else ():
        ring(0.712, 0.740, z - 0.013, z + 0.013, 'steel', 'graphite', c, 0.003)
    bolted(0.42, 0.752, 2.850, 0.060, 28, 'steel', 'graphite', None, c)
    put(lathe([(0, 2.84), (0.700, 2.84), (0.690, 2.76), (0.570, 2.58), (0.500, 2.44), (0.470, 2.28), (0.430, 2.12), (0, 2.12)], c), 'steel', 'titan')
    comb(0.520, 0.690, 2.560, 2.820, by(14, 28, 28), 0, t=0.010, alloy='graphite')
    put(lathe([(0, 2.18), (0.422, 2.18), (0.406, 1.60), (0.386, 0.90), (0.372, 0.40), (0, 0.40)], c), 'steel', 'iron')
    for j in range(by(3, 8, 8)):
        z = 2.02 - j * by(0.68, 0.205, 0.205)
        r = 0.422 - (2.18 - z) * 0.028
        ring(r - 0.012, r + 0.026, z - 0.022, z + 0.022, 'steel', 'graphite' if j % 2 else 'titan', c, 0.004)
        for k in range(by(0, 16, 20)) if j % 2 == 0 else ():
            bolt(S_((k + 0.5) * 360 / by(1, 16, 20)) @ T(0, r + 0.026, z) @ TOY, 0.0105, 0.014, 'chrome', 'polished')
    put(lathe([(0, 0.46), (0.380, 0.46), (0.462, 0.34), (0.474, -0.56), (0.430, -0.70), (0, -0.70)], c), 'steel', 'burnt')
    for z in (0.10, -0.10, -0.30, -0.50) if Q else ():
        ring(0.462, 0.490, z - 0.015, z + 0.015, 'steel', 'graphite', c, 0.003)
    for k in range(by(5, 10, 10)):
        put(rod(0.020, 0.110, S_((k + 0.5) * 360 / by(5, 10, 10)) @ T(0, 0.505, 0.26) @ TOY, by(5, 9, 14)), 'copper', 'brass')
    put(hoop(0.536, 0.015, T(0, 0, 0.26), c, by(4, 6, 9)), 'copper', 'own')
    put(lathe([(0, -0.66), (0.470, -0.66), (0.516, -0.80), (0.540, -1.50), (0.596, -2.30), (0.616, -2.64), (0, -2.64)], c), 'steel', 'titan')
    for z, r in ((-0.96, 0.560), (-1.20, 0.570), (-1.44, 0.580), (-2.10, 0.622), (-2.40, 0.642)):
        ring(0.50, r, z - 0.022, z + 0.022, 'steel', 'graphite', c, 0.004)
    put(lathe([(0, -2.58), (0.640, -2.58), (0.634, -3.10), (0.600, -3.50), (0.580, -3.72), (0, -3.72)], c), 'steel', 'burnt')
    for z, r in ((-2.72, 0.690), (-3.06, 0.672), (-3.36, 0.648), (-3.54, 0.630), (-3.68, 0.612)):
        ring(0.48, r, z - 0.020, z + 0.020, 'steel', 'graphite', c, 0.004)
    comb(0.590, 0.640, -3.66, -3.56, by(16, 28, 28), 0, t=0.012, alloy='titan')
    for z, k, ri, alloy in zip(VE_JOCH, (0.800, 0.800, 0.830), (0.36, 0.43, 0.54), ('iron', 'titan', 'iron')):
        oval(VESPER, z, k, ri, 0.048, alloy)
    for a in (90, 270, 24, 336, 156, 204):   # longerons
        for z0, z1 in ((1.30, -0.06), (-0.06, -1.92)):
            bar(P_(a, VESPER.r(a, z0) * 0.765, z0), P_(a, VESPER.r(a, z1) * (0.765 if z1 > -1 else 0.795), z1), 0.030, 'steel', 'titan')
    for a in (40, 90, 140, 220, 270, 320):   # from the front frame to the case of the fan
        bar(P_(a, VESPER.r(a, 1.30) * 0.745, 1.30), P_(a, 0.690, 2.84), 0.026, 'steel', 'graphite')
    put(box(0.190, 0.240, 0.340, T(0, 0.660, -2.220), (0.80, 0.85)), 'steel', 'graphite', 0.008 if Q else 0)   # pylon of the tow lug
    posts(VESPER, (20, 70, 110, 160, 200, 250, 290, 340), 3.220, 0.720, 0.048)
    posts(VESPER, (20, 70, 110, 160, 200, 250, 290, 340), 2.700, 0.640, 0.048)
    posts(VESPER, (20, 64, 116, 160, 200, 244, 296, 340), 1.560, 0.392, 0.048)   # (down to the case of the compressor: nothing stands between it and the sheets here)
    for z, r0 in ((-2.74, 0.650), (-3.36, 0.620)):
        posts(VESPER, (30, 90, 150, 210, 270, 330), z, r0, 0.042)
    posts(VESPER, (20, 90, 150, 210, 270, 340), -2.560, 0.600, 0.044)
    posts(VESPER, (150, 180, 210), -2.010, 0.560, 0.048)


@part
def vesper_technik():
    """Two field coils of two and a half metres in the shoulders, on ceramic discs; a cooler over the core, controls and bottles in the belly."""
    for s in SIDES:
        x, y = s * 0.590, 0.290
        M = T(x, y, 0)
        n = by(8, 18, 28)
        for i in range(5):
            z = 0.840 - 0.530 * i
            put(lathe([(0, z - 0.225)] + ribbed(0.134, z - 0.225, z + 0.225, by(2, 8, 11), 0.022) + [(0, z + 0.225)], n, M), 'copper', 'own' if i % 2 == 0 else 'burnt')
        for i in range(6):   # ceramic between the windings, a ring of light beside it
            z = 1.105 - 0.530 * i
            put(lathe([(0, z - 0.030), (0.158, z - 0.030), (0.176, z - 0.014), (0.176, z + 0.014), (0.158, z + 0.030), (0, z + 0.030)], n, M), 'chrome', 'polished')
            if Q and 0 < i < 5:
                put(hoop(0.148, 0.010, M @ T(0, 0, z - 0.046), n, 5), 'glow')
        put(rod(0.060, 2.820, M @ T(0, 0, -0.220), by(6, 10, 16)), 'steel', 'graphite')
        for z in (1.105, -0.220, -1.545):   # saddles, from the longeron under it to the disc
            put(box(0.090, 0.300, 0.050, M @ S_(math.degrees(math.atan2(x, y))) @ T(0, -0.180, z), (0.8, 0.9)), 'steel', 'graphite', 0.004 if Q else 0)
        for z, d in ((1.18, 1), (-1.62, -1)):
            pipe([(x, y, z - 0.02 * d), (x, y, z + 0.06 * d), (x * 0.90, y * 0.80, z + 0.13 * d), (x * 0.62, y * 0.50, z + 0.12 * d)], 0.026, 'copper', 'own', bend=0.05)
        # below the coil: bottles, boxes, lines
        for i, z in enumerate((0.640, -0.560)):
            M2 = S_(s * 128) @ T(0, 0.640, z)
            if (i + (s > 0)) % 2:
                board(0.260, 0.560, M2, 511 + i)
                stand(M2, 0.170, ((-0.08, 0.20), (0.08, 0.20), (-0.08, -0.20), (0.08, -0.20)))
            else:
                unit(0.250, 0.130, 0.520, M2, 9)
                stand(M2 @ T(0, -0.050, 0), 0.130, ((-0.07, 0.18), (0.07, 0.18), (0, -0.18)))
        loom([P_(s * 122, 0.640, 0.300), P_(s * 119, 0.720, 0.140), P_(s * 122, 0.640, -0.260)], by(3, 7, 7), 0.009, 521 + s)
        if COARSE:
            continue
        pipe([P_(s * 104, 0.420, 1.160), P_(s * 104, 0.640, 1.060), P_(s * 104, 0.640, -1.640), P_(s * 104, 0.560, -1.760)], 0.024, 'steel', 'polished', ((1, 0.12), (1, 0.38), (1, 0.64), (1, 0.9)) if Q else (), 0.07)
        pipe([P_(s * 149, 0.400, 1.160), P_(s * 149, 0.600, 1.060), P_(s * 149, 0.620, -1.640), P_(s * 149, 0.560, -1.760)], 0.020, 'copper', 'own', ((1, 0.12), (1, 0.38), (1, 0.64), (1, 0.9)) if Q else (), 0.07)
        pipe([P_(s * 30, 0.560, -1.700), P_(s * 30, 0.690, -1.780), P_(s * 30, 0.670, -2.440), P_(s * 30, 0.615, -2.540)], 0.018, 'steel', 'polished', ((1, 0.3), (1, 0.7)) if Q else (), 0.05)
    for z in (0.700, -0.700):   # coolers on the back of the core, heat pipes run to both coils
        M = T(0, 0.560, z)
        cooler(0.400, 0.100, 0.620, by(9, 17, 21), M)
        stand(M, 0.120, ((-0.11, 0.22), (0.11, 0.22), (-0.11, -0.22), (0.11, -0.22)))
        for s in SIDES if not COARSE else ():
            for q in (-0.16, 0.0, 0.16) if Q else (0.0,):
                pipe([(s * 0.150, 0.600, z + q), (s * 0.260, 0.640, z + q), (s * 0.400, 0.540, z + q), (s * 0.480, 0.420, z + q)], 0.014 if Q else 0.020, 'steel', 'polished', bend=0.06)
    for z in (0.480, -0.420):   # accumulators along the keel
        M = S_(180) @ T(0, 0.610, z)
        put(lathe([(0, -0.360), (0.062, -0.360), (0.096, -0.320), (0.096, 0.300), (0.062, 0.340), (0, 0.340)], by(8, 16, 24), M), 'hull2')
        for q in (-0.20, 0.18):
            put(lathe([(0.092, q - 0.018), (0.108, q - 0.018), (0.108, q + 0.018), (0.092, q + 0.018)], by(8, 16, 24), M, True), 'steel', 'graphite')
            put(box(0.110, 0.140, 0.040, S_(180) @ T(0, 0.480, z + q)), 'steel', 'graphite', 0.003 if Q else 0)
    loom([P_(184, 0.440, 1.180), P_(186, 0.600, 1.060), P_(190, 0.640, 0.060), P_(186, 0.600, -0.980), P_(184, 0.560, -1.120)], by(2, 7, 7), 0.0085, 531)


@both
def vesper_sichel(s):
    """Crescent at the flank of the bow: a flat blade that grows out of the lip and points forward, a worn edge, its light in the root"""
    st = [(0.80, 3.34, 1.72, 0.070), (0.98, 3.40, 1.96, 0.066), (1.12, 3.58, 2.46, 0.052), (1.205, 3.88, 3.06, 0.036), (1.250, 4.20, 3.66, 0.022), (1.268, 4.52, 4.28, 0.015)]

    def section(x, zf, zb, t, lift=0.0):
        c = zf - zb
        return [(s * x, 0, zf), (s * x, t + lift, zf - 0.24 * c), (s * x, t * 0.86 + lift, zf - 0.62 * c), (s * x, 0, zb), (s * x, -t * 0.86 - lift, zf - 0.62 * c), (s * x, -t - lift, zf - 0.24 * c)]
    put(loft([section(*q) for q in st]), 'hull', 'own', 0.003 if Q else 0)
    for d in SIDES if Q else ():   # second layer, above and below
        rows = []
        for x, zf, zb, t in st[1:5]:
            c, y = zf - zb, d * (t + 0.008)
            rows.append([(s * x, y * 0.72, zf - 0.17 * c), (s * x, y, zf - 0.26 * c), (s * x, y * 0.88, zf - 0.56 * c), (s * x, y * 0.60, zf - 0.56 * c)])
        put(loft(rows), 'hull2', 'own', 0.002)
    edge = [Vector((s * x, 0, zf + 0.004)) for x, zf, zb, t in st]
    put(snake(edge, lambda t: 0.017 - 0.011 * t, by(4, 6, 8)), 'steel', 'polished')
    for z in (2.06, 2.60, 3.14):   # bolted to the case of the fan
        put(box(0.300, 0.090, 0.120, T(s * 0.820, 0, z), (0.9, 0.9)), 'steel', 'graphite', 0.005 if Q else 0)
        for y in SIDES if Q else ():
            bolt(T(s * 0.965, y * 0.050, z) @ (TOY if y > 0 else R('X', HALF)), 0.016, 0.014, 'chrome', 'polished')
    bar((s * 0.600, 0, 2.30), (s * 0.780, 0, 2.10), 0.034, 'steel', 'titan')
    bar((s * 0.700, 0, 2.86), (s * 0.780, 0, 2.62), 0.034, 'steel', 'titan')


# ---------------------------------------------------------------- bodywork
def ve_blech(name, a, z, key, grid, extra=None):
    def f():
        sheet(VESPER, a, z, key, th=0.018, grid=grid, rim=0.042, bev=0.006, rivets=0.18, size=0.0085)
        if extra:
            extra()
    f.__name__ = 'vesper_' + name
    part(f)


def _ve_nase(m):
    def f():
        ply(VESPER, (m - 84.5, m + 84.5), (2.690, 2.830), 'hull', th=0.010, lift=0.030 if COARSE else None, grid=(15, 1), rivets=0.18)
        for s in SIDES:
            gill(VESPER, m + s * 46, 3.24, 0.30, 0.22, by(3, 6, 6), 0.0, 40, 'steel', 'graphite')
    return f


def _ve_schulter(m):
    def f():
        ply(VESPER, (m - 84.5, m + 84.5), (2.440, 2.540), 'hull2', th=0.010, lift=0.030 if COARSE else None, grid=(15, 1), rivets=0.18)
        for s in SIDES if Q else ():   # second layer on either shoulder, in the same paint
            ply(VESPER, (m + s * 48 - 27, m + s * 48 + 27), (1.580, 2.330), 'hull', th=0.011, grid=(6, 4), rivets=0.17)
        gill(VESPER, m, 1.960, 0.42, 0.44, by(4, 9, 9), 0.0, 40, 'steel', 'graphite')
        locks(VESPER, [(m + d, z) for d in (-72, -22, 22, 72) for z in (1.50, 2.52)])
    return f


for _i, _m in enumerate((0, 180)):
    ve_blech('nase%d' % (_i + 1), (_m - 86.5, _m + 86.5), (2.620, lambda u: 3.585 - 0.115 * sin(math.pi * u + HALF) ** 2), 'hull2', by((12, 3), (16, 4), (18, 5)), _ve_nase(_m))
    ve_blech('schulter%d' % (_i + 1), (_m - 86.5, _m + 86.5), (1.445, 2.590), 'hull', by((12, 3), (16, 5), (18, 5)), _ve_schulter(_m))
for _i, _s in enumerate((1, -1)):
    ve_blech('flanke%d' % (_i + 1), side(_s, 80.7, 98.9), (-1.900, 1.420), 'hull2', by((3, 7), (4, 9), (5, 11)))
ve_blech('ruecken', (-31, 31), (-2.655, -1.925), 'hull', by((5, 3), (7, 4), (7, 4)))
ve_blech('kiel', (97, 263), (-2.655, -1.925), 'hull', by((10, 3), (14, 4), (14, 4)), lambda: [gill(VESPER, 180 + d, -2.290, 0.40, 0.36, by(4, 8, 8), 0.0, 40, 'steel', 'graphite') for d in (-38, 38)])
for _i, _m in enumerate((90, 270)):
    ve_blech('mantel%d' % (_i + 1), (_m - 89, _m + 89), (lambda u: -3.470 + 0.10 * abs((u * 6) % 1 * 2 - 1), lambda u: -2.690), 'hull2', by((12, 3), (18, 4), (24, 4)), (lambda m: lambda: ply(VESPER, (m - 80, m + 80), (-3.06, -2.92), 'hull', th=0.010, lift=0.030 if COARSE else None, grid=(14, 1), rivets=0.18))(_m))


# ---------------------------------------------------------------- flaps
def blatt_v(i):
    """Blade of the fan: a folded crest along its middle, its tail cut at a slant, foil in quilted fields on its inside"""
    a0, a1, l0 = VE_BLATT[i]
    m = (a0 + a1) / 2
    tail = lambda u: l0 + 0.230 * (1 - u)

    def f():
        sheet(VESPER, (a0, a1), (tail, VE_Z1), 'hull' if i % 2 else 'hull2', th=0.018, grid=by((4, 5), (6, 15), (7, 20)), rim=0.046, bev=0.006, rivets=0.20, size=0.0085)
        w = (a1 - a0)
        key2 = 'hull2' if i % 2 else 'hull'
        row = lambda v: lambda u: tail(0.12 + 0.76 * u) + v * (VE_Z1 - tail(0.12 + 0.76 * u))   # along the grid of the blade, a finger inside it: no point of the sheet below is half covered
        ply(VESPER, (a0 + w * 0.12, a1 - w * 0.12), (row(0.905), row(0.962)), key2, th=0.011, lift=0.032 if COARSE else None, grid=(4, 1), rivets=0.16)
        ply(VESPER, (a0 + w * 0.12, a1 - w * 0.12), (row(0.038), row(0.128)), key2, th=0.011, lift=0.032 if COARSE else None, grid=(4, 1), rivets=0.16)
        for q in (-0.19, 0.19) if Q else ():   # crest: two slim layers, a channel between them
            ply(VESPER, (m + w * (q - 0.115), m + w * (q + 0.115)), (l0 + 0.720, 1.060), 'hull' if i % 2 else 'hull2', th=0.011, grid=(2, 7), rivets=0.22)
        gill(VESPER, m, 0.500, 0.085, 0.800, by(4, 14, 14), 0.0, 40, 'steel', 'graphite')
        stiff(VESPER, (a0 + w * 0.06, a1 - w * 0.06), (l0 + 0.260, 1.360), 3, 6, 0.018, 0.040)
        if Q:   # foil between the ribs, quilted
            for b0, b1 in ((0.255, 0.465), (0.535, 0.745)):
                sheet(VESPER, (a0 + w * b0, a1 - w * (1 - b1)), (l0 + 0.300, 1.260), 'copper', 'brass', th=0.006, lift=-0.026, grid=(2, 8), rim=0, bev=0, rivets=0)
                for j in range(12):
                    z = l0 + 0.380 + (0.820 - l0) * j / 11
                    put(box(rad(w * 0.20) * VESPER.r(m, z), 0.012, 0.014, VESPER.frame(a0 + w * (b0 + b1) / 2, z, -0.036)), 'copper', 'brass')
    hinged_on(VESPER, m, VE_Z1, f, rad(a1 - a0) * VESPER.r(m, VE_Z1) * 0.90, ((0, -0.092, -0.940),), 5, 'vesper_blatt%d' % (i + 1))


for _i in range(4):
    _f = (lambda i: lambda: blatt_v(i))(_i)
    _f.__name__ = 'vesper_blatt%d' % (_i + 1)
    part(_f)


@part
def vesper_bauch():
    """Belly flap, as wide as the body: it dips only a little and holds the nose down"""
    def f():
        sheet(VESPER, (100.0, 260.0), (lambda u: -1.890 + 0.160 * abs(2 * u - 1) ** 3, VE_Z1), 'hull2', th=0.018, grid=by((10, 5), (16, 8), (18, 10)), rim=0.046, bev=0.006, rivets=0.20, size=0.0085)
        for s in SIDES:
            gill(VESPER, 180 + s * 30, 0.400, 0.34, 0.90, by(5, 12, 12), 0.0, 40, 'steel', 'graphite')
            ply(VESPER, (180 + s * 30 - 22, 180 + s * 30 + 22), (-1.420, -0.420), 'hull', th=0.011, lift=0.032 if COARSE else None, grid=(4, 4), rivets=0.18)
        stiff(VESPER, (104, 256), (-1.660, 1.360), 5, 6, 0.018, 0.040)
    hinged_on(VESPER, 180, VE_Z1, f, 1.300, ((-0.430, -0.110, -0.940), (0.430, -0.110, -0.940)), 7, 'vesper_bauch')


@both
def vesper_lenk(s):
    def f():
        a = side(s, 33.0, 95.0)
        sheet(VESPER, a, (-2.650, -1.935), 'hull2', th=0.018, grid=by((5, 2), (8, 3), (8, 3)), rim=0.042, bev=0.005, rivets=0.19, size=0.0085)
        gill(VESPER, s * 64, -2.230, 0.52, 0.30, by(3, 7, 7), 0.0, 40, 'steel', 'graphite')
        stiff(VESPER, side(s, 37, 91), (-2.600, -1.990), 3, 3, 0.018, 0.038)
    hinged_on(VESPER, s * 64, -1.935, f, 0.760, ((0, -0.096, -0.330),), 5, 'vesper_lenk%d' % (1 if s > 0 else 2))


@part
def vesper_ruder():
    paddle(0.50, 0.54, 0.28, 0.027, 'hull', 0.17, 0)
    for t in (0.30, 0.55) if Q else ():
        put(box(0.018, 0.048 - 0.018 * t, 0.240, T(0.50 * t + 0.05, 0, -0.17 * t - 0.240)), 'hull2', 'own', 0.004)


B_FAR.update(vesper_kern=1400, vesper_technik=420, vesper_sichel1=60, vesper_sichel2=60, vesper_bauch=130, vesper_lenk1=70, vesper_lenk2=70, vesper_ruder=40, vesper_ruecken=40, vesper_kiel=80,
             **{'vesper_%s%d' % (n, i + 1): q for n, q, k in (('nase', 110, 2), ('schulter', 110, 2), ('flanke', 30, 2), ('mantel', 110, 2), ('blatt', 90, 4)) for i in range(k)})


# ================================================================ Voltspire: a column under high voltage
#   It tears away from the line and shrugs off heat, so nothing is hidden: a stack of corona rings and porcelain round a core of plasma, like the column of a test field.
#   The guard in front of that window is at the same time its brake: four grid fins, 1.1 by 3.3 m, a lattice of diamonds with twelve windows in each.
VOLT = rund((-3.50, 0.720), (-2.70, 0.890), (-1.70, 0.990), (0.0, 1.020), (1.70, 1.000), (2.80, 0.970), (3.40, 0.915))
VO_Z1, VO_Z0 = 1.620, -1.700
VO_HALF = 33.5                                         # of a grid fin, degrees
VO_RING = tuple(1.440 - 0.290 * i for i in range(11))  # corona rings


def zacken(a):
    """seam between bow and shoulder: eight teeth round the body"""
    return 2.500 + 0.085 * (abs(((a / 45.0) % 1) * 2 - 1) * 2 - 1)


@part
def volt_kern():
    """Lip, duct, funnel, a front and a rear bulkhead; between them porcelain discs and corona rings round a glowing core, held by four girders and a belt; a turbine, a barrel with cooling fins."""
    c = by(16, 40, 64)
    put(lathe([(0.778, 3.080), (0.778, 3.260), (0.792, 3.375), (0.836, 3.440), (0.884, 3.432), (0.916, 3.360), (0.908, 3.300), (0.856, 3.250), (0.842, 3.080)], c, None, True), 'chrome', 'polished')
    put(lathe([(0.778, 2.560), (0.778, 3.090), (0.850, 3.090), (0.836, 2.560)], c, None, True), 'steel', 'titan')
    for z in (2.70, 2.82, 2.94, 3.06) if Q else ():
        ring(0.826, 0.866, z - 0.013, z + 0.013, 'steel', 'graphite', c, 0.003)
    bolted(0.50, 0.868, 2.560, 0.060, 30, 'steel', 'graphite', None, c)
    put(lathe([(0, 2.55), (0.800, 2.55), (0.790, 2.46), (0.680, 2.26), (0.620, 2.08), (0.600, 1.78), (0, 1.78)], c), 'steel', 'titan')
    comb(0.640, 0.790, 2.240, 2.520, by(16, 32, 32), 0, t=0.010, alloy='graphite')
    for z in (2.00, 1.88) if Q else ():
        ring(0.596, 0.640, z - 0.018, z + 0.018, 'steel', 'graphite', c, 0.003)
    # the column
    put(lathe([(0, 1.66), (0.630, 1.66), (0.630, -1.74), (0, -1.74)], by(14, 28, 44)), 'glow')
    for z in VO_RING:
        if not Q:   # („Hoch“: ring and disc in one turned body)
            put(lathe([(0.420, z - 0.030), (0.650, z - 0.022), (0.740, z), (0.650, z + 0.022), (0.420, z + 0.030)], 14), 'copper', 'own' if round(z * 100) % 2 else 'burnt')
            continue
        put(hoop(0.694, 0.050 if Q else 0.058, T(0, 0, z), c, by(5, 9, 14)), 'copper', 'own' if round(z * 100) % 2 else 'burnt')
        put(lathe([(0.600, z - 0.040), (0.660, z - 0.034), (0.700, z - 0.018), (0.700, z + 0.018), (0.660, z + 0.034), (0.600, z + 0.040)], c, None, True), 'steel', 'graphite')
    for z in [(a + b) / 2 for a, b in zip(VO_RING, VO_RING[1:])] if Q else ():   # slim rib of porcelain between two discs
        put(lathe([(0.600, z - 0.030), (0.672, z - 0.014), (0.672, z + 0.014), (0.600, z + 0.030)], c, None, True), 'chrome', 'polished')
    for z, d in ((1.690, 1), (-1.760, -1)):   # bulkheads
        put(lathe([(0, z - 0.040), (0.880, z - 0.040), (0.900, z - 0.022), (0.900, z + 0.022), (0.880, z + 0.040), (0, z + 0.040)], c), 'steel', 'iron', 0.004 if Q else 0)
        bolted(0.600, 0.700, z + 0.050 * d, 0.030, 20, 'steel', 'graphite', None, c)
    for i, a in enumerate((0, 90, 180, 270)):   # girders with lightening holes
        cut = [rod(0.055, 0.3, S_(a) @ T(0, 0.845, z) @ TOX, by(8, 12, 18)) for z in (-1.30, -0.90, -0.50, 0.70, 1.10)] if Q else ()
        put(box(0.050, 0.170, 3.440, S_(a) @ T(0, 0.845, -0.035)), 'steel', 'titan', 0.004 if Q else 0, None, cut)
        put(box(0.150, 0.030, 3.440, S_(a) @ T(0, 0.925, -0.035)), 'steel', 'titan', 0.004 if Q else 0)
        for z in VO_RING[::by(5, 2, 2)]:   # porcelain feet between girder and column
            insulator(P_(a, 0.765, z), -P_(a, 1, 0), 0.090, 0.038, 3, 10) if Q else put(rod(0.030, 0.10, S_(a) @ T(0, 0.735, z) @ TOY, 6), 'chrome', 'polished')
    ring(0.780, 0.850, 0.120, 0.240, 'steel', 'iron', c, 0.005)   # belt the rams of the fins stand on
    for s in (45, 135, 225, 315):
        for q in (-20, 20):
            put(box(0.100, 0.060, 0.110, S_(s + q) @ T(0, 0.845, 0.180), (0.8, 0.9)), 'steel', 'graphite', 0.004 if Q else 0)
    # turbine and barrel
    put(lathe([(0, -1.74), (0.680, -1.74), (0.740, -1.90), (0.752, -2.30), (0.730, -2.46), (0, -2.46)], c), 'steel', 'titan')
    for z in (-2.02, -2.20, -2.38):
        ring(0.700, 0.782, z - 0.020, z + 0.020, 'steel', 'graphite', c, 0.004)
    put(lathe([(0, -2.42), (0.730, -2.42), (0.720, -2.90), (0.672, -3.30), (0.650, -3.44), (0, -3.44)], c), 'steel', 'burnt')
    for i in range(by(4, 9, 9)):   # fins that carry the heat off
        z = -2.560 - by(0.190, 0.076, 0.076) * i
        r = 0.862 - 0.014 * abs(i * by(2.2, 1, 1) - 3) - 0.06 * max(0, -z - 2.9)
        ring(0.66, r, z - 0.010, z + 0.010, 'steel', 'titan' if i % 2 else 'graphite', c, 0.003)
    for z, r in ((-3.26, 0.722), (-3.38, 0.700)):
        ring(0.60, r, z - 0.018, z + 0.018, 'steel', 'graphite', c, 0.004)
    put(box(0.200, 0.240, 0.380, T(0, 0.820, -2.080), (0.80, 0.85)), 'steel', 'graphite', 0.008 if Q else 0)   # pylon of the tow lug
    put(box(0.120, 0.210, 0.120, T(0, 0.930, 2.800), (0.60, 0.60)), 'steel', 'graphite', 0.006 if Q else 0)   # foot of the discharge mast (podLayouts.ts), through the sheet
    posts(VOLT, (22, 68, 112, 158, 202, 248, 292, 338), 2.960, 0.840, 0.050)
    posts(VOLT, (22, 68, 112, 158, 202, 248, 292, 338), 2.140, 0.620, 0.050)
    posts(VOLT, (40, 320, 140, 180, 220), -2.200, 0.740, 0.050)


@part
def volt_technik():
    """Behind the girders: a transformer for every arc on both flanks, boards and looms over the spine and along the keel, bars of copper from ring to ring."""
    for s in SIDES:
        for i, z in enumerate((1.000, -0.300, -1.600 + 0.16)):
            M = S_(s * 90) @ T(0, 0.800, z)
            for e in SIDES:   # two coils beside the girder
                C_ = M @ T(e * 0.110, 0.035, 0)
                n = by(6, 14, 22)
                put(lathe([(0, -0.150)] + ribbed(0.062, -0.150, 0.150, by(2, 6, 9), 0.014) + [(0, 0.150)], n, C_), 'copper', 'own' if e > 0 else 'burnt')
                for q in SIDES:
                    put(rod(0.074, 0.018, C_ @ T(0, 0, q * 0.158), n), 'dark', 'graphite')
            put(box(0.330, 0.024, 0.380, M @ T(0, -0.046, 0)), 'steel', 'graphite', 0.003 if Q else 0)
            if Q:
                put(hoop(0.066, 0.008, M @ T(0.110, 0.035, 0), 14, 5), 'glow')
        for z0, z1 in ((0.780, -0.080), (-0.520, -1.220)) if Q else ():
            loom([P_(s * 97, 0.800, z0), P_(s * 99, 0.860, z0 - 0.10), P_(s * 99, 0.860, z1 + 0.10), P_(s * 97, 0.800, z1)], by(2, 7, 7), 0.0085, 601 + s)
            pipe([P_(s * 83, 0.790, z0), P_(s * 81, 0.860, z0 - 0.08), P_(s * 81, 0.860, z1 + 0.08), P_(s * 83, 0.790, z1)], 0.017, 'copper', 'own', ((1, 0.3), (1, 0.7)) if Q else (), 0.05)
    for a in (0, 180):
        for i, z in enumerate((1.060, 0.420, -0.420, -1.120)):
            for e in SIDES:
                M = S_(a + e * 9.0) @ T(0, 0.800, z)
                if (i + (e > 0) + (a > 0)) % 2:
                    board(0.170, 0.440, M, 620 + i * 3 + e)
                else:
                    unit(0.160, 0.080, 0.400, M, 7)
                put(box(0.140, 0.100, 0.060, M @ T(0, -0.060, 0.12)), 'steel', 'graphite', 0.003 if Q else 0)
                put(box(0.140, 0.100, 0.060, M @ T(0, -0.060, -0.12)), 'steel', 'graphite', 0.003 if Q else 0)
        if Q:
            for e in SIDES:
                loom([P_(a + e * 9, 0.800, 1.300), P_(a + e * 11, 0.860, 1.370), P_(a + e * 9, 0.820, 1.480), P_(a + e * 7, 0.740, 1.620)], by(2, 6, 6), 0.0085, 640 + e)
                hose([P_(a + e * 10, 0.800, 0.180), P_(a + e * 13, 0.870, 0.060), P_(a + e * 13, 0.870, -0.080), P_(a + e * 10, 0.800, -0.200)], 0.020, 'dark', 'own')
    for a in (45, 135, 225, 315) if Q else ():   # bars of copper step from ring to ring
        for i in range(0, 10, 2):
            z0, z1 = VO_RING[i], VO_RING[i + 1]
            put(tube([P_(a, 0.745, z0), P_(a, 0.790, z0 - 0.03), P_(a, 0.790, z1 + 0.03), P_(a, 0.745, z1)], 0.015, None, by(5, 8, 12), 0.03), 'copper', 'own')


# ---------------------------------------------------------------- bodywork
def vo_blech(name, a, z, key, grid, extra=None):
    def f():
        sheet(VOLT, a, z, key, th=0.018, grid=grid, rim=0.042, bev=0.006, rivets=0.18, size=0.0085)
        if extra:
            extra()
    f.__name__ = 'volt_' + name
    part(f)


for _i, _m in enumerate((0, 90, 180, 270)):
    ve = (lambda m: (lambda u: zacken(m - 44.4 + 88.8 * u) + 0.010))(_m)
    vo_blech('bug%d' % (_i + 1), (_m - 44.4, _m + 44.4), (ve, lambda u: 3.345), 'hull' if _i % 2 == 0 else 'hull2', by((8, 2), (8, 4), (8, 4)),
             (lambda m, key2: lambda: [ply(VOLT, (m - 42, m + 42), (3.190, 3.285), key2, th=0.010, lift=0.030 if COARSE else None, grid=(8, 1), rivets=0.18), gill(VOLT, m + 29, 2.900, 0.20, 0.34, by(3, 7, 7), 0.0, 40, 'steel', 'graphite')])(_m, 'hull2' if _i % 2 == 0 else 'hull'))
for _i, _m in enumerate((90, 270)):
    vz = (lambda m: (lambda u: zacken(m - 89.2 + 178.4 * u) - 0.010))(_m)
    vo_blech('schulter%d' % (_i + 1), (_m - 89.2, _m + 89.2), (1.740, vz), 'hull2', by((16, 2), (16, 4), (16, 4)),
             (lambda m: lambda: [ply(VOLT, (m + d - 9.5, m + d + 9.5), (1.800, 2.060) if k % 2 else (2.080, 2.340), 'hull', th=0.010, lift=0.030 if COARSE else None, grid=(2, 2), rivets=0.13) for k, d in enumerate((-71, -50, -29, 29, 50, 71))] + [louvre(0.34, 0.46, by(4, 9, 9), VOLT.frame(m, 2.060, 0.0), 'steel', 'graphite')])(_m))
for _n, _a in (('grat', 0), ('flanke1', 90), ('kiel', 180), ('flanke2', 270)):
    vo_blech(_n, (_a - 11.0, _a + 11.0), (-1.715, 1.630), 'hull', by((2, 6), (3, 10), (3, 12)), (lambda a: lambda: [ply(VOLT, (a - 8.5, a + 8.5), (z - 0.16, z + 0.16), 'hull2', th=0.010, lift=0.030 if COARSE else None, grid=(2, 1), rivets=0.14) for z in ((1.36, 0.36, -0.95) if a in (90, 270) else (1.20, 0.40, -0.40, -1.20))])(_a))
vo_blech('heck1', (-58, 58), (-2.440, -1.815), 'hull', by((8, 2), (10, 3), (12, 4)))
vo_blech('heck2', (122, 238), (-2.440, -1.815), 'hull', by((8, 2), (10, 3), (12, 4)), lambda: [gill(VOLT, 180 + d, -2.130, 0.36, 0.32, by(3, 7, 7), 0.0, 40, 'steel', 'graphite') for d in (-30, 30)])


# ---------------------------------------------------------------- flaps
def stab(S, a0, z0, a1, z1, lo, hi, t, n=2):
    """bar of a lattice: runs in the skin from one place to another, `lo` … `hi` deep, `t` thick"""
    P = [S.p(a0 + (a1 - a0) * i / n, z0 + (z1 - z0) * i / n) for i in range(n + 1)]
    rows = []
    for i, p in enumerate(P):
        a, z = a0 + (a1 - a0) * i / n, z0 + (z1 - z0) * i / n
        d = (P[min(i + 1, n)] - P[max(i - 1, 0)]).normalized()
        y = S.n(a, z)
        x = d.cross(y).normalized() * (t / 2)
        rows.append([p + y * lo - x, p + y * lo + x, p + y * hi + x, p + y * hi - x])
    if n == 1 and not Q:   # a bar between two others: nobody sees its ends
        v = [p for r in rows for p in r]
        return raw(v, [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)])
    return loft(rows)


@part
def volt_gitter():
    """Grid fin, drawn at 45 degrees and used four times: a deep frame, a lattice of diamonds four wide and nine long, closed by plates in both paints but for twelve windows"""
    a0, a1, l0, l1 = 45 - VO_HALF, 45 + VO_HALF, VO_Z0, VO_Z1
    nx, nz = (2, 4) if COARSE else (4, 9)

    def f():
        lo, hi, t = -0.100, -0.004, 0.016
        for a in (a0 + 0.9, a1 - 0.9):   # frame: both long sides, both ends
            put(stab(VOLT, a, l0, a, l1, lo - 0.012, 0.004, 0.034, by(3, 6, 8)), 'hull', 'own', 0.004 if Q else 0)
        for z in (l0 + 0.020, l1 - 0.020):
            put(stab(VOLT, a0 + 0.4, z, a1 - 0.4, z, lo - 0.012, 0.004, 0.040, by(4, 8, 14)), 'hull', 'own', 0.004 if Q else 0)
        da, dz = (a1 - a0 - 2.6) / nx, (l1 - l0 - 0.060) / nz
        A = lambda i: a0 + 1.3 + da * i
        Z = lambda j: l0 + 0.030 + dz * j
        for i in range(nx):
            for j in range(nz):
                q = ((i + 0.5, j), (i + 1, j + 0.5), (i + 0.5, j + 1), (i, j + 0.5))
                for k in range(0 if COARSE else 4):   # the four bars of this diamond
                    (u0, v0), (u1, v1) = q[k], q[(k + 1) % 4]
                    put(stab(VOLT, A(u0), Z(v0), A(u1), Z(v1), lo, hi, t, by(1, 1, 2)), 'steel', 'titan', 0.002 if Q == 2 else 0)
                C = (i + 0.5, j + 0.5)
                edge = [(C[0] + (u - C[0]) * 0.93, C[1] + (v - C[1]) * 0.93) for u, v in q]
                top = [VOLT.p(A(u), Z(v), -0.002) for u, v in edge]
                low = [VOLT.p(A(u), Z(v), -0.016) for u, v in edge]
                put(raw(low + top, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)][:6 if Q else 2]), 'hull' if (i + j) % 2 else 'hull2', 'own', 0.003 if Q else 0)
                if Q:
                    stud(VOLT.frame(A(C[0]), Z(C[1]), -0.002), 0.016)
        # the diamonds between them: closed along the border and in every second place, so only some windows stay open (the racer was „zu offen“ once before)
        for i in range(nx + 1):
            for j in range(nz + 1):
                rim = i in (0, nx) or j in (0, nz)
                if not rim and (i + j) % 2 == 0:
                    continue
                q = [(min(nx, max(0, i + u)), min(nz, max(0, j + v))) for u, v in ((0, -0.5), (0.5, 0), (0, 0.5), (-0.5, 0))]
                q = [p for k, p in enumerate(q) if p not in q[:k]]
                if (i in (0, nx)) and (j in (0, nz)):   # a corner: the quarter of a diamond
                    q = [(i, j)] + [p for p in q if p != (i, j)]
                if len(q) < 3:
                    continue
                if sum(q[k][0] * q[(k + 1) % len(q)][1] - q[(k + 1) % len(q)][0] * q[k][1] for k in range(len(q))) < 0:
                    q.reverse()
                n = len(q)
                top = [VOLT.p(A(u), Z(v), -0.014) for u, v in q]
                low = [VOLT.p(A(u), Z(v), -0.028) for u, v in q]
                put(raw(low + top, [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + ([(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)] if Q else [])), 'hull', 'own', 0.002 if Q else 0)
        for a in (45 - 20, 45 + 20):   # two beams the rams push against
            put(stab(VOLT, a, l0 + 0.300, a, l1 - 0.040, lo - 0.030, lo + 0.030, 0.040, by(3, 6, 8)), 'steel', 'graphite', 0.004 if Q else 0)
    hinged(VOLT, 45, l1, f, 1.000, ((-0.344, -0.208, -1.020), (0.344, -0.208, -1.020)), 7, 'volt_gitter')


@both
def volt_lenk(s):
    def f():
        sheet(VOLT, side(s, 61, 119), (-2.440, -1.825), 'hull2', th=0.018, grid=by((5, 2), (7, 3), (8, 3)), rim=0.042, bev=0.005, rivets=0.18, size=0.0085)
        ply(VOLT, side(s, 66, 114), (lambda u: -2.380 + 0.14 * abs(2 * u - 1), lambda u: -2.240 + 0.14 * abs(2 * u - 1)), 'hull', th=0.010, lift=0.030 if COARSE else None, grid=(8, 1), rivets=0.16)
        gill(VOLT, s * 90, -2.000, 0.46, 0.18, by(3, 5, 5), 0.0, 40, 'steel', 'graphite')
        stiff(VOLT, side(s, 64, 116), (-2.400, -1.880), 3, 3, 0.018, 0.038)
    hinged(VOLT, s * 90, -1.825, f, 0.780, ((0, -0.096, -0.300),), 5, 'volt_lenk%d' % (1 if s > 0 else 2))


@part
def volt_ruder():
    paddle(0.46, 0.52, 0.26, 0.027, 'hull', 0.15, 0)
    for t in (0.30, 0.55) if Q else ():
        put(box(0.018, 0.048 - 0.018 * t, 0.230, T(0.46 * t + 0.05, 0, -0.15 * t - 0.240)), 'hull2', 'own', 0.004)


B_FAR.update(volt_kern=1700, volt_technik=420, volt_gitter=700, volt_lenk1=70, volt_lenk2=70, volt_ruder=40, volt_grat=50, volt_kiel=50, volt_flanke1=50, volt_flanke2=50, volt_heck1=60, volt_heck2=60,
             **{'volt_bug%d' % (i + 1): 70 for i in range(4)}, volt_schulter1=130, volt_schulter2=130)


# ================================================================ Tarn Cyclone: a bell for the storm
#   An open rotor of more than three metres. A planet gear as wide as a barrel turns it, five cast arms lead its pull into the hoop and down the bell. What the rotor throws
#   back runs round a short hot core. Five scoops close the bell: they brake by the wind and by the storm of their own rotor, which five fields of turning vanes under them
#   throw forwards.
TARN = rund((-2.60, 0.90), (-1.90, 1.10), (-1.00, 1.25), (0.0, 1.41), (1.0, 1.66), (1.60, 1.755), (2.10, 1.775), (2.60, 1.740))
TC_ARM = (36, 108, 180, 252, 324)       # the cast arms, degrees from the top
TC_FELD = (0, 72, 144, 216, 288)        # a scoop, a field of vanes and a planet between two arms each
TC_Z0, TC_Z1, TC_HALF = -0.620, 1.335, 32.2     # tip, hinge and half width of a scoop
TC_RAM = 26                             # its rams stand so far beside its middle
TC_AUGE = (0.165, 0.300)                # their eyes: depth under the skin, station


def tc_saum(a, off=0.0):
    """lower border of the bell: drawn down to a tip in the middle of every scoop"""
    return TC_Z0 + 0.20 * min(1.0, abs((a + 36) % 72 - 36) / TC_HALF) ** 2.4 + off


def tc_gitter(a):
    """Field of turning vanes: a frame, two ribs along it, crescents across them. They take the wind of the rotor and throw it forwards"""
    w, z0, z1 = 21.5, -0.440, 1.235
    lo, hi = -0.188, -0.084
    for e in SIDES:
        put(stab(TARN, a + e * w, z0, a + e * w, z1, lo, hi, 0.024, by(3, 7, 12)), 'steel', 'graphite', 0.003 if Q else 0)
        put(stab(TARN, a + e * 7.2, z0, a + e * 7.2, z1, lo + 0.006, hi + 0.004, 0.014, by(3, 7, 12)), 'steel', 'titan', 0.002 if Q == 2 else 0)
    for z in (z0, z1):
        put(stab(TARN, a - w, z, a + w, z, lo, hi, 0.028, by(3, 7, 14)), 'steel', 'graphite', 0.003 if Q else 0)
    n, k, m = by(5, 12, 16), by(2, 5, 9), by(1, 2, 4)
    for j in range(n):
        z = z1 - 0.085 - (z1 - z0 - 0.150) * j / (n - 1)
        rows = []
        for i in range(k + 1):
            b = a - w + 2 * w * i / k
            q, up, down = TARN.r(b, z), [], []
            for h in range(m + 1):
                t = h / m
                d, th = 0.088 * t * t - 0.020 * t, 0.003 + 0.007 * sin(math.pi * t)
                up.append(P_(b, q + lo + 0.006 + (hi - lo - 0.010) * t, z + d + th)), down.append(P_(b, q + lo + 0.006 + (hi - lo - 0.010) * t, z + d - th))
            rows.append(up + down[::-1])
        put(loft(rows), 'copper', 'brass')


@part
def cyclone_kern():
    """Hoop round the rotor, five cast arms, the planet gear in their middle with its oil cooler, the fields of vanes, a short hot turbine with cooling tubes wound round it."""
    c, g, h = 28 if COARSE else by(48, 64, 96), by(16, 36, 56), by(20, 40, 60)   # (a ring of three and a half metres shows every corner)
    # the hoop: lip, duct, three frames, stringers
    put(lathe([(1.654, 2.280), (1.662, 2.420), (1.690, 2.520), (1.722, 2.532), (1.748, 2.470), (1.752, 2.345), (1.716, 2.318), (1.690, 2.280)], c, None, True), 'steel', 'polished')
    out = 1.664 if COARSE else 1.680   # (far off the sheets have few corners: what lies under them keeps its distance)
    put(lathe([(1.650, 1.375), (1.650, 2.300), (out, 2.300), (out, 1.375)], c, None, True), 'steel', 'anodised')
    for z in () if COARSE else (1.430, 1.860, 2.265):   # (under the sheets: half the corners will do on „Hoch")
        ring(1.672, 1.712, z - 0.020, z + 0.020, 'steel', 'graphite', by(24, 64, 96), 0.003)
    if not COARSE:
        comb(1.676, 1.706, 1.460, 2.240, by(20, 60, 60), 0, t=0.010, alloy='graphite')
    ring(1.560, 1.650 if COARSE else 1.688, 1.352, 1.398, 'steel', 'graphite', by(24, 64, 96), 0.005)   # what the scoops hang on
    for a in TC_ARM:
        put(slat(0.540, 1.664, 0.460, S_(a) @ R('Z', HALF) @ T(0, 0, 1.520), 0.17, 0.0), 'steel', 'iron')
        for r, k in ((0.630, 0.110), (1.628, 0.060)):
            put(box(0.170, k, 0.400, S_(a) @ T(0, r, 1.520), (0.7, 0.9) if r < 1 else (1, 1)), 'steel', 'graphite', 0.006 if Q else 0)
        # the arm runs down the bell, light holes in its web
        n, rows = by(3, 8, 14), []
        for i in range(n + 1):
            t = i / n
            z, w, d = 1.400 - 2.110 * t, 0.078 - 0.022 * t, 0.150 - 0.040 * t
            q = TARN.r(a, z) - 0.048
            rows.append([S_(a) @ Vector((x, y, z)) for x, y in ((-w, q - d), (w, q - d), (w, q), (-w, q))])
        put(loft(rows), 'steel', 'iron', 0.007 if Q else 0)
        for i in range(8) if Q else ():
            z = 1.180 - 0.220 * i - (0.06 if i > 4 else 0)
            put(rod(0.036 - 0.0012 * i, 0.162 - 0.005 * i, S_(a) @ T(0, TARN.r(a, z) - 0.116, z) @ TOX, by(6, 12, 18)), 'dark', 'graphite')
        # crossbeam for two rams, one of either scoop beside this arm
        sector(a - 11.6, a + 11.6, 1.082, 1.146, -0.015, 0.115, 'steel', 'graphite', 0.006, by(3, 6, 10))
        put(box(0.090, 0.170, 0.120, S_(a) @ T(0, 1.205, 0.050), (1.3, 1)), 'steel', 'graphite', 0.005 if Q else 0)
        for e in SIDES:
            for x in SIDES if Q else ():
                put(box(0.013, 0.076, 0.076, S_(a + e * (36 - TC_RAM)) @ T(x * 0.036, 1.172, 0.050)), 'steel', 'titan', 0.002 if Q == 2 else 0)
    # planet gear
    put(lathe([(0.300, 1.770), (0.450, 1.770), (0.520, 1.740), (0.560, 1.660), (0.585, 1.400), (0.700, 1.330), (0.765, 1.250), (0.765, 0.760), (0.690, 0.680), (0.600, 0.600), (0.570, 0.500), (0.300, 0.500)], g, None, True), 'steel', 'iron', 0.006 if Q else 0)
    bolted(0.560, 0.800, 1.345, 0.046, 24, 'steel', 'graphite', None, g), bolted(0.560, 0.790, 0.700, 0.046, 20, 'steel', 'graphite', None, g)
    for a in TC_FELD:
        M = S_(a) @ T(0, 0.655, 0.735)
        put(lathe([(0, 0), (0.150, 0), (0.192, 0.030), (0.205, 0.080), (0.205, 0.470), (0.190, 0.520), (0.140, 0.548), (0, 0.560)], by(8, 18, 28), M), 'steel', 'titan')
        for z in (0.120, 0.400) if Q else ():
            put(lathe([(0.196, z - 0.016), (0.222, z - 0.016), (0.222, z + 0.016), (0.196, z + 0.016)], by(8, 18, 28), M, True), 'steel', 'graphite', 0.003)
        for i in range(by(0, 5, 8)):   # lid over the bearing
            bolt(M @ R('Z', (i + 0.5) / by(1, 5, 8) * TAU) @ T(0.105, 0, 0.552), 0.011, 0.010, 'chrome', 'polished')
        put(rod(0.050, 0.060, M @ T(0, 0.215, 0.270) @ TOY, by(6, 10, 16)), 'copper', 'brass')
    # oil cooler behind it, then the smooth cowl of the core
    put(lathe([(0.300, 0.520), (0.585, 0.520), (0.585, 0.040), (0.300, 0.040)], g, None, True), 'steel', 'graphite')
    comb(0.570, 0.720, 0.095, 0.480, by(20, 60, 72), 0, t=0.007, key='copper', alloy='burnt')
    for z in (0.078, 0.292, 0.497):
        ring(0.560, 0.736, z - 0.014, z + 0.014, 'steel', 'titan', g, 0.003)
    put(lathe([(0.300, 0.070), (0.620, 0.070), (0.690, 0.000), (0.795, -0.240), (0.862, -0.520), (0.880, -0.740), (0.300, -0.740)], h, None, True), 'steel', 'anodised')
    for a in TC_FELD if Q else ():
        for z in (-0.16, -0.48):
            locks(rund((-0.740, 0.880), (-0.520, 0.862), (-0.240, 0.795), (0.0, 0.690)), [(a + d, z) for d in (-24, 0, 24)], 0.001)
    # rear frame: two rings, the wind leaves between them
    bolted(1.075, 1.232, -0.720, 0.070, 30, 'steel', 'graphite', None, by(32, 64, 96)), ring(0.800, 0.915, -0.760, -0.680, 'steel', 'graphite', h, 0.005)
    for i in range(by(10, 20, 20)):
        put(slat(0.900, 1.090, 0.150, S_((i + 0.5) * 360 / by(10, 20, 20)) @ R('Z', HALF) @ T(0, 0, -0.710), 0.13, 0.0), 'steel', 'titan')
    for a in TC_FELD:
        tc_gitter(a)
    # hot core: burner with its injectors, turbine in a coat of cooling tubes, barrel
    put(lathe([(0, -0.700), (0.880, -0.700), (0.930, -0.800), (0.975, -0.880), (0.985, -1.240), (0.930, -1.360), (0.860, -1.420), (0, -1.420)], h), 'steel', 'burnt')
    put(hoop(1.046, 0.017, T(0, 0, -0.950), h, by(4, 7, 10)), 'copper', 'own')
    for i in range(by(5, 15, 15)):
        a = (i + 0.5) * 360 / by(5, 15, 15)
        put(rod(0.027, 0.110, S_(a) @ T(0, 1.020, -1.060) @ TOY, by(5, 9, 14)), 'copper', 'brass')
        if Q:
            pipe([P_(a + 1, 1.046, -0.955), P_(a + 4, 1.088, -1.000), P_(a, 1.078, -1.060)], 0.0105, 'copper', 'own')
            put(box(0.024, 0.090, 0.032, S_(a + 12) @ T(0, 1.008, -0.950)), 'steel', 'graphite')
    holes(T(0, 0, 0), 0.983, (-1.180,), 180, 24, 0.014)
    bolted(0.800, 1.012, -1.395, 0.050, 24, 'steel', 'graphite', None, h)
    put(lathe([(0, -1.400), (0.880, -1.400), (0.905, -1.460), (0.905, -1.960), (0.870, -2.040), (0, -2.040)], h), 'steel', 'titan')
    for i in range(by(3, 6, 6)):
        put(hoop(0.930, 0.021, T(0, 0, -1.500 - 0.085 * i * by(2, 1, 1)), h, by(4, 7, 10)), 'copper', 'burnt' if i % 3 == 1 else 'own')
    for a in (45, 135, 225, 315):   # collectors of the cooling air
        put(snake([P_(a, 0.985, -1.440), P_(a, 0.990, -1.560), P_(a, 0.985, -1.860), P_(a, 0.965, -1.980)], lambda _: 0.030, by(5, 9, 14)), 'steel', 'polished')
        for z in (-1.500, -1.670, -1.925) if Q else ():
            put(box(0.090, 0.050, 0.040, S_(a) @ T(0, 0.958, z)), 'steel', 'graphite', 0.003)
    bolted(0.800, 0.985, -2.030, 0.052, 24, 'steel', 'graphite', None, h)
    put(lathe([(0, -2.030), (0.860, -2.030), (0.885, -2.120), (0.870, -2.300), (0.830, -2.480), (0.815, -2.560), (0, -2.560)], h), 'steel', 'burnt')
    comb(0.830, 0.918, -2.420, -2.200, by(20, 46, 46), 0, t=0.008, alloy='graphite')
    for z, r in ((-2.165, 0.926), (-2.500, 0.860)):
        ring(0.600, r, z - 0.018, z + 0.018, 'steel', 'graphite', h, 0.004)
    put(box(0.200, 0.250, 0.300, T(0, 1.090, -1.200), (0.75, 0.85)), 'steel', 'graphite', 0.006 if Q else 0)   # pylon of the tow lug
    # what the sheets are bolted to
    for z, r in ((1.430, 1.700), (2.262, 1.700)):
        posts(TARN, [a + d for a in TC_FELD for d in (-31, 0, 31)], z, r)
    for z in (1.220, 0.420, -0.380):
        posts(TARN, TC_ARM, z, TARN.r(0, z) - 0.050, 0.040)
    A = (18, 52, 72, 108, 128, 162, 198, 232, 252, 288, 308, 342)
    posts(TARN, A, -0.800, 1.205), posts(TARN, A[::2], -1.395, 1.000), posts(TARN, A, -2.030, 0.975)


@part
def cyclone_technik():
    """Oil, current and pressure: lines down every arm, pumps and control boxes on the gear, a ring of electronics and looms behind the rear frame."""
    for i, a in enumerate(TC_ARM):
        for e in SIDES:
            j = (i + (e > 0)) % 3
            Z = (1.320, 1.180, 0.700, 0.200, -0.300, -0.650)
            pipe([P_(a + e * 4.9, TARN.r(a, z) - 0.160 - (0.03 if z > 1.3 else 0), z) for z in Z], 0.0145 + 0.003 * j, *(('copper', 'own'), ('steel', 'polished'), ('steel', 'titan'))[j], ((1, 0.5), (2, 0.5), (3, 0.5), (4, 0.4)) if Q else (), 0.06)
            # lines to the bearing of the rotor, behind the cast vane
            pipe([P_(a + e * 3.2, 0.790, 1.290), P_(a + e * 3.2, 0.930, 1.235), P_(a + e * 2.2, 1.500, 1.235), P_(a + e * 2.2, 1.610, 1.330)], 0.015, 'copper' if e > 0 else 'steel', 'own' if e > 0 else 'polished', ((1, 0.2), (1, 0.6), (1, 0.95)) if Q else (), 0.05)
        loom([P_(a, TARN.r(a, z) - 0.240, z) for z in (1.300, 0.900, 0.520, 0.180)], by(2, 5, 7), 0.0105, 301 + i)
        loom([P_(a, TARN.r(a, z) - 0.212, z) for z in (-0.070, -0.360, -0.640)], by(2, 4, 6), 0.0095, 311 + i)
        M = S_(a) @ T(0, 0.822, 1.030)   # on the gear between two planets: a pump or a control box
        if i % 2:
            unit(0.190, 0.120, 0.300, M, 6)
        else:
            put(rod(0.082, 0.300, M, by(8, 14, 22)), 'steel', 'titan')
            for z in (-0.110, 0, 0.110) if Q else ():
                put(lathe([(0.078, z - 0.014), (0.096, z - 0.014), (0.096, z + 0.014), (0.078, z + 0.014)], by(8, 14, 22), M, True), 'steel', 'graphite', 0.002)
            put(rod(0.040, 0.070, M @ T(0, 0.090, -0.060) @ TOY, by(6, 9, 14)), 'copper', 'brass')
        hose([P_(a - 4.5, 0.850, 0.865), P_(a - 9, 0.900, 0.760), P_(a - 9, 0.870, 0.610), P_(a - 9, 0.735, 0.470)], 0.021, 'dark' if i % 2 else 'copper', 'own')
        pipe([P_(a + 4.5, 0.850, 0.865), P_(a + 9, 0.895, 0.760), P_(a + 9, 0.870, 0.610), P_(a + 9, 0.735, 0.470)], 0.016, 'steel', 'polished', (), 0.05)
    # behind the rear frame
    for s in SIDES:
        for i, (a, kind) in enumerate(((27, 1), (57, 0 if s > 0 else 1), (123, 1), (153, 1))):
            M = S_(s * a) @ T(0, 1.082, -1.235)
            if kind:
                unit(0.230, 0.076, 0.220, M, 5)
                stand(M @ T(0, -0.036, 0), 0.064, ((-0.08, 0.07), (0.08, 0.07), (0, -0.08)))
            else:
                board(0.240, 0.230, M, 321 + i + s, 0.050)
                stand(M, 0.100, ((-0.09, 0.08), (0.09, 0.08), (-0.09, -0.08), (0.09, -0.08)))
        for a0, a1, r, z in ((20, 52, 1.172, -0.850), (60, 84, 1.172, -0.850), (96, 120, 1.172, -0.850), (128, 168, 1.172, -0.850)):
            k = by(3, 4, 6)
            loom([P_(s * (a0 + (a1 - a0) * i / k), r - 0.020 * sin(math.pi * i / k), z) for i in range(k + 1)], by(2, 4, 6), 0.0095, 331 + int(a0) + s)
            for a in (a0, a1) if Q else ():
                put(junction_(S_(s * a) @ T(0, 1.155, -0.800)), 'dark', 'graphite', 0.004)
        pipe([P_(s * 74, 1.150, -0.790), P_(s * 74, 1.120, -1.000), P_(s * 70, 1.100, -1.300), P_(s * 70, 1.050, -1.480), P_(s * 70, 1.030, -1.950)], 0.018, 'steel', 'polished', ((1, 0.5), (3, 0.3), (3, 0.8)) if Q else (), 0.06)
        pipe([P_(s * 106, 1.150, -0.790), P_(s * 106, 1.125, -1.000), P_(s * 110, 1.100, -1.300), P_(s * 110, 1.050, -1.480), P_(s * 110, 1.030, -1.950)], 0.016, 'copper', 'own', ((1, 0.5), (3, 0.3), (3, 0.8)) if Q else (), 0.06)


def junction_(m):
    """foot a loom comes out of"""
    return box(0.070, 0.060, 0.070, m, (0.8, 0.9))


# ---------------------------------------------------------------- bodywork
def tc_reif(i):
    """fifth of the hoop: a band in the second colour along the lip, a grille for the air that cools the frame"""
    a, top = TC_FELD[i], i in (0, 2, 3)
    sheet(TARN, (a - 35.72, a + 35.72), (1.404, 2.238), 'hull' if top else 'hull2', th=0.020, grid=by((7, 1) if COARSE else (10, 2), (12, 3), (16, 5)), rim=0.040, bev=0.007, rivets=0.25, size=0.010)
    ply(TARN, (a - 34.0, a + 34.0), (2.070, 2.190), 'hull2' if top else 'hull', th=0.011, lift=0.036 if COARSE else None, grid=(12, 1), rivets=0.20)
    for e in SIDES:
        gill(TARN, a + e * 24, 1.560, 0.440, 0.150, by(3, 5, 5), 0.0, 40, 'steel', 'graphite')
        locks(TARN, [(a + e * 33.4, z) for z in (1.480, 1.760, 2.000)], 0.001)


def tc_arm(i):
    """cover of an arm, a rail on it"""
    a = TC_ARM[i]
    sheet(TARN, (a - 3.35, a + 3.35), (tc_saum(36, 0.004), 1.384), 'hull2' if i in (0, 2, 4) else 'hull', th=0.018, grid=(2, by(4, 9, 12)), rim=0.032, bev=0.006, rivets=0.21, size=0.0085, inset=0.020)
    k = by(3, 8, 12)
    put(snake([TARN.p(a, -0.300 + 1.560 * j / k, 0.050) for j in range(k + 1)], lambda _: 0.013, by(5, 8, 12)), 'steel', 'polished')
    for j in range(by(3, 5, 5)):
        put(box(0.046, 0.046, 0.060, TARN.frame(a, -0.250 + 1.460 * j / (by(3, 5, 5) - 1), 0.022), (0.7, 0.8)), 'steel', 'graphite', 0.003 if Q else 0)


for _i in range(5):
    for _n, _h in (('reif', tc_reif), ('arm', tc_arm)):
        _f = (lambda i, h: lambda: h(i))(_i, _h)
        _f.__name__, _f.__doc__ = 'cyclone_%s%d' % (_n, _i + 1), _h.__doc__
        part(_f)


def tc_heck(a, z0, key, grid):
    """sheet of the stern, its upper border follows the tips of the scoops"""
    sheet(TARN, a, (z0, lambda u: tc_saum(a[0] + (a[1] - a[0]) * u, -0.034)), key, th=0.018, grid=grid, rim=0.044, bev=0.006, rivets=0.19, size=0.009)


@part
def cyclone_heck():
    """upper stern, the tow lug stands on it"""
    tc_heck((-61.6, 61.6), -2.066, 'hull2', by((14, 3), (26, 5), (30, 6)))
    for s in SIDES:
        gill(TARN, s * 36, -1.520, 0.460, 0.460, by(4, 8, 8))
        ply(TARN, side(s, 15, 57), (-1.990, -1.880), 'hull', th=0.011, lift=0.034 if COARSE else None, grid=(6, 1), rivets=0.18)


@part
def cyclone_heckboden():
    tc_heck((118.4, 241.6), -2.066, 'hull', by((14, 3), (26, 5), (30, 6)))
    for s in SIDES:
        gill(TARN, 180 + s * 36, -1.560, 0.420, 0.380, by(4, 7, 7))


@both
def cyclone_flanke(s):
    """sheet round the foot of the electrode"""
    tc_heck(side(s, 62.3, 117.7), -1.206, 'hull', by((7, 1), (14, 3), (16, 3)))


# ---------------------------------------------------------------- flaps
class Hutze(Skin):
    """a hump that rises towards the tip and ends open: what the scoop swallows leaves there"""

    def __init__(self, mid, *st):
        self.mid, self.st = mid, st

    def r(self, a, z):
        q, d = super().r(a, z), (a - self.mid + 180) % 360 - 180
        t = (0.880 - z) / (0.880 - TC_Z0)
        if t > 0 and abs(d) < 13.5:
            e = min(1.0, t * 1.25)
            q += 0.135 * e * e * (3 - 2 * e) * cos(rad(d / 13.5 * 90)) ** 1.5
        return q


@part
def cyclone_blatt():
    """Scoop, drawn at the top and used five times: a hump along its middle, two blades in the second colour beside it; inside ribs and a lining with a hole for every finger's width"""
    def f():
        W = Hutze(0, *TARN.st)
        sheet(W, (-TC_HALF, TC_HALF), (lambda u: tc_saum(-TC_HALF + 2 * TC_HALF * u), TC_Z1), 'hull', th=0.018, grid=by((10, 5), (16, 8), (26, 14)), rim=0.046, bev=0.005, rivets=0.28, size=0.010)
        for s in SIDES:
            lo, hi = (lambda v, s=s: s * (16.0 + 1.5 * v)), (lambda v, s=s: s * (30.0 - 11.0 * max(0.0, 0.55 - v) ** 1.0))
            ply(TARN, (lo, hi) if s > 0 else (hi, lo), (-0.330, lambda u, s=s: 0.900 - 0.300 * (u if s > 0 else 1 - u)), 'hull2', th=0.011, lift=0.034 if COARSE else None, grid=(2, by(3, 5, 9)), rivets=0.28)
            gill(TARN, s * 15, 1.130, 0.600, 0.200, by(3, 4, 5), 0.002, 40, 'steel', 'graphite')
        locks(TARN, [(s * 30.6, z) for s in SIDES for z in (1.220, 0.300, -0.160)], 0.001)
        for i in range(by(0, 3, 3)):   # slots in the hump
            put(box(0.240 - 0.030 * i, 0.012, 0.026, W.frame(0, -0.140 - 0.075 * i, 0.016)), 'dark', 'graphite')
        stiff(TARN, (-29, 29), (-0.380, 1.280), 4, 4, 0.020, 0.052)
        sheet(TARN, (-22.0, 22.0), (-0.300, 1.160), 'dark', 'graphite', th=0.006, lift=-0.082, grid=by((5, 3), (6, 4), (12, 9)), rim=0, bev=0)
        nx, nz = by(0, 6, 13), by(0, 9, 24)
        for i in range(nx):
            for j in range(nz):
                put(box(0.030 if Q == 1 else 0.022, 0.005, 0.030 if Q == 1 else 0.022, TARN.frame(-19.5 + 39.0 * (i + 0.5 * (j % 2)) / nx, -0.240 + 1.340 * (j + 0.5) / nz, -0.0845)), 'steel', 'titan')
        for s in SIDES:   # block the ram pushes against
            put(box(0.100, TC_AUGE[0] - 0.060, 0.170, S_(s * TC_RAM) @ T(0, TARN.r(0, TC_AUGE[1]) - TC_AUGE[0] / 2 - 0.016, TC_AUGE[1]), (1.15, 1.15)), 'steel', 'graphite', 0.005 if Q else 0)
    r, r1 = TARN.r(0, TC_AUGE[1]) - TC_AUGE[0] - 0.010, TARN.r(0, TC_Z1) - 0.014
    x, y = r * sin(rad(TC_RAM)), r * cos(rad(TC_RAM)) - r1
    hinged(TARN, 0, TC_Z1, f, 1.640, tuple((e * x, y, TC_AUGE[1] - TC_Z1) for e in SIDES), 9, 'cyclone_blatt')
    if Q == 1:
        print('HINGE auge', round(x, 4), round(y, 4), round(TC_AUGE[1] - TC_Z1, 4))


@both
def cyclone_lenk(s):
    """steering flap behind the electrode"""
    def f():
        W = Sicken(s * 90, 22, 3, 0.018, (-1.930, -1.330), *TARN.st)
        sheet(W, side(s, 62.3, 117.7), (lambda u: -2.040 + 0.09 * abs(2 * u - 1) ** 3, -1.240), 'hull2', th=0.016, grid=by((8, 3), (13, 4), (14, 5)), rim=0.040, bev=0.004, rivets=0.18, size=0.0085)
        stiff(TARN, side(s, 65, 115), (-1.960, -1.300), 3, 3, 0.018, 0.038)
    hinged(TARN, s * 90, -1.240, f, 0.900, ((0, -0.092, -0.330),), 5, 'cyclone_lenk%d' % (1 if s > 0 else 2))


@part
def cyclone_ruder():
    paddle(0.42, 0.46, 0.28, 0.025, 'hull', 0.12, 1)
    for t in (0.28, 0.60) if Q else ():
        put(box(0.018, 0.046 - 0.016 * t, 0.230, T(0.42 * t + 0.03, 0, -0.12 * t - 0.230)), 'hull2', 'own', 0.004)


# ---------------------------------------------------------------- what stands on it
@part
def cyclone_finne():
    """Fin on the hoop: a strip of steel along its nose, a tip in the second colour, a rudder line with three hinges, a foot with eight bolts"""
    S4 = ((1.752, 1.470, 0.800, 0.115), (1.860, 1.432, 0.735, 0.108), (2.060, 1.345, 0.590, 0.098), (2.230, 1.250, 0.450, 0.086), (2.330, 1.180, 0.340, 0.070))
    n = by(4, 9, 14)

    def body(s, u0, u1, grow=0.0):
        rows = []
        for y, z, c, t in s:
            q = [(x, h) for x, h in foil(c, t, 0.0, n)]
            rows.append([Vector((h + (grow if h > 0 else -grow), y, z + min(c * u1, max(c * u0, c - x)))) for x, h in q])
        return loft(rows)
    put(body(S4[:4], 0.27, 0.93), 'hull'), put(body(S4[3:], 0.0, 1.0, 0.002), 'hull2')
    put(body(S4[:4], 0.0, 0.255), 'hull2'), put(body(S4[:4], 0.90, 1.0, 0.0035), 'steel', 'polished')
    put(box(0.150, 0.046, 0.900, T(0, 1.782, 1.870), (0.72, 0.94)), 'steel', 'graphite', 0.008 if Q else 0)
    for i in range(4) if Q else ():
        for s in SIDES:
            bolt(T(s * 0.056, 1.803, 1.520 + 0.230 * i) @ TOY, 0.0115, 0.009, 'chrome', 'polished')
    for t in (0.12, 0.50, 0.88) if Q else ():
        y, z, c, h = (S4[0][k] + (S4[3][k] - S4[0][k]) * t for k in range(4))
        put(rod(0.019, 0.075, T(0, y, z + c * 0.262) @ TOY, by(6, 10, 16)), 'steel', 'graphite')
        for s in SIDES:
            put(box(0.010, 0.026, 0.100, T(s * (c * h * 0.44), y, z + c * 0.262)), 'steel', 'titan', 0.002)
    put(rod(0.016, 0.050, T(0, 2.338, 1.330), by(6, 10, 16)), 'glow')


@part
def cyclone_kufe():
    """Two runners under the stern on sprung legs: the engine stands on them and on its hoop"""
    for s in SIDES:
        path = way([(s * 0.470, -1.600, -0.640), (s * 0.470, -1.775, -0.820), (s * 0.470, -1.790, -1.300), (s * 0.470, -1.775, -2.020), (s * 0.470, -1.690, -2.240)], 0.14, by(2, 4, 7))
        rows = []
        for p in path:
            rows.append([p + Vector((x, y, 0)) for x, y in ((-0.062, -0.014), (0.062, -0.014), (0.056, 0.014), (0.020, 0.022), (0.014, 0.052), (-0.014, 0.052), (-0.020, 0.022), (-0.056, 0.014))])
        put(loft(rows), 'steel', 'graphite', 0.003 if Q else 0)
        put(loft([[p + Vector((x, y, 0)) for x, y in ((-0.012, -0.036), (0.012, -0.036), (0.016, -0.010), (-0.016, -0.010))] for p in path]), 'steel', 'polished')
        for (x0, y0, z0), z1 in (((0.330, -1.010, -0.930), -1.060), ((0.315, -0.950, -1.420), -1.760)):
            a, b = Vector((s * x0, y0, z0)), Vector((s * 0.470, -1.750, z1))
            m = a.lerp(b, 0.56)
            bar(a, m, 0.040, 'steel', 'graphite'), bar(m, b, 0.024, 'chrome', 'polished')
            if Q:
                d = (b - a).normalized()
                for t in range(by(0, 5, 7)):
                    put(hoop(0.041, 0.0095, at(m + d * (0.030 + 0.044 * t), d), by(6, 9, 18), by(4, 4, 7)), 'copper', 'own')
                put(rod(0.050, 0.030, at(m, d), by(6, 12, 18)), 'steel', 'titan', 0.003)
            put(box(0.090, 0.060, 0.120, T(b[0], b[1] + 0.010, b[2])), 'steel', 'graphite', 0.005 if Q else 0)
            put(box(0.110, 0.080, 0.120, T(a[0], a[1], a[2])), 'steel', 'graphite', 0.005 if Q else 0)
    for z in (-1.060, -1.760):
        bar((-0.470, -1.745, z), (0.470, -1.745, z), 0.020, 'steel', 'titan')


B_FAR.update(cyclone_kern=2600, cyclone_technik=420, cyclone_blatt=260, cyclone_lenk1=70, cyclone_lenk2=70, cyclone_ruder=40, cyclone_heck=130, cyclone_heckboden=130, cyclone_flanke1=50, cyclone_flanke2=50,
             cyclone_finne=90, cyclone_kufe=130, **{'cyclone_reif%d' % (i + 1): 110 for i in range(5)}, **{'cyclone_arm%d' % (i + 1): 40 for i in range(5)})


# ================================================================ Lyss Halo-9: a needle in a coil
#   A slender engine carries a ring wing on four cast struts and a wheel of taut spokes. The ring is a coil of 24 packs of copper on a laminated yoke: the binder jumps from one
#   ring to the other. Its skin opens as a double blossom: four mirrored sails, and half a turn between them four smaller ones that follow a moment later.
HALO = rund((-3.75, 1.60), (-0.95, 1.62), (-0.20, 1.675), (0.60, 1.70), (1.15, 1.69), (1.55, 1.63), (3.75, 1.60))
HN = rund((-3.75, 0.39), (-3.00, 0.455), (-1.60, 0.50), (0.40, 0.50), (2.00, 0.495), (3.10, 0.47), (3.75, 0.43))     # the needle
HI = rund((-1.20, 1.560), (-0.38, 1.505), (0.40, 1.420), (0.95, 1.410), (1.56, 1.545))                               # inside of the ring
HA_STREBE = (45, 135, 225, 315)
HA_Z0, HA_Z1, HA_HALF = -1.100, 0.620, 42.6       # an outer sail
HA_I0, HA_I1, HA_IH = -1.060, -0.402, 41.0        # an inner one


@part
def halo_kern():
    """Ring wing: warm lip, inner wall, spars, the coil; struts and spokes; needle engine: compressor with the levers of its vanes, burner, turbine in cooling hoops, long barrel"""
    c, d, k = 32 if COARSE else by(44, 64, 96), by(22, 64, 96), by(14, 32, 48)
    put(lathe([(1.530, 1.380), (1.540, 1.500), (1.566, 1.553), (1.600, 1.553), (1.626, 1.490), (1.636, 1.392), (1.600, 1.366), (1.530, 1.366)], c, None, True), 'steel', 'polished')
    n = by(3, 8, 12)
    Z = [1.395 - 1.785 * i / n for i in range(n + 1)]
    put(lathe([(HI.r(0, z), z) for z in Z] + [(HI.r(0, z) + 0.022, z) for z in reversed(Z)], c, None, True), 'steel', 'anodised')
    for z, o in ((1.330, 0.046), (0.646, 0.040), (-0.362, 0.110)):
        ring(HI.r(0, z) + 0.008, HALO.r(0, z) - o, z - 0.021, z + 0.021, 'steel', 'graphite', c if z == 0.646 else d, 0.004)
    # the coil: yoke of lamellae, packs of flat copper round an iron foot, two bus bars
    put(lathe([(1.440, -0.300), (1.500, -0.300), (1.492, 0.560), (1.425, 0.560)], d, None, True), 'steel', 'graphite')
    for i in range(0 if COARSE else 24):
        M = S_(i * 15 + 7.5) @ T(0, 1.536, 0.130)
        if not Q:   # „Hoch": one block of copper with its iron foot showing
            put(box(0.326, 0.082, 0.720, M), 'copper', 'own'), put(box(0.130, 0.096, 0.500, M), 'steel', 'graphite')
            continue
        for x in SIDES:
            put(box(0.090, 0.082, 0.720, M @ T(x * 0.118, 0, 0)), 'copper', 'own', 0.014)
            put(box(0.326, 0.078, 0.095, M @ T(0, 0, x * 0.3125)), 'copper', 'own', 0.014 if Q == 2 else 0)
        put(box(0.130, 0.096, 0.500, M), 'steel', 'graphite', 0.006 if Q == 2 else 0)
        for z in (-0.190, 0.0, 0.190):
            put(box(0.338, 0.090, 0.030, M @ T(0, 0, z)), 'dark', 'graphite', 0.003 if Q == 2 else 0)
        stud(M @ T(0, 0.048, 0.095), 0.016), stud(M @ T(0, 0.048, -0.095), 0.016)
        for j in range(by(0, 0, 4)):   # the turns
            for x in SIDES:
                put(box(0.004, 0.006, 0.560, M @ T(x * (0.088 + 0.020 * j), 0.0415, 0)), 'copper', 'burnt')
    for z, al in ((0.580, 'brass'), (-0.322, 'own'))[:by(1, 2, 2)]:
        put(hoop(1.566, 0.017, T(0, 0, z), d, by(4, 5, 9)), 'copper', al)
    if COARSE:
        put(lathe([(1.490, -0.240), (1.580, -0.240), (1.580, 0.500), (1.480, 0.500)], c, None, True), 'copper', 'own')
    for s in SIDES:   # seat of the electrode
        put(box(0.140, 0.070, 0.660, S_(s * 90) @ T(0, 1.656, 1.000)), 'steel', 'titan', 0.006 if Q else 0)
        put(box(0.100, 0.190, 0.300, S_(s * 90) @ T(0, 1.530, 0.950)), 'steel', 'graphite', 0.005 if Q else 0)
    # struts, and spokes that cross like those of a wheel
    for a in HA_STREBE:
        put(slat(0.420, 1.440, 1.020, S_(a) @ R('Z', HALF) @ T(0, 0, 0.480), 0.112, 0.0), 'hull2')
        for r, h in ((0.500, 0.060), (1.400, 0.036)):
            put(box(0.190 if r < 1 else 0.240, h, 1.080, S_(a) @ T(0, r, 0.480), (0.72, 0.97) if r < 1 else (1, 1)), 'steel', 'graphite', 0.008 if Q else 0)
        for z in (0.780, 0.480, 0.180) if Q else ():
            for s in SIDES:
                put(box(0.006, 0.300, 0.026, S_(a) @ T(s * 0.0565, 0.960, z - 0.060)), 'dark', 'graphite')
    for z0, z1 in ((1.560, 1.160), (-0.100, -0.250)):
        m = 0 if COARSE else by(8, 16, 16)
        for i in range(m):
            a = i * 360 / m + (11.25 if z0 < 0 else 0)
            b = a + (33 if i % 2 else -33)
            bar(P_(a, 0.505, z0), P_(b, HI.r(0, z1) + 0.008, z1), 0.0095, 'steel', 'polished', by(5, 6, 9))
            if Q == 2:
                d = (P_(b, HI.r(0, z1), z1) - P_(a, 0.505, z0)).normalized()
                put(rod(0.017, 0.070, at(P_(a, 0.505, z0) + d * 0.060, d), by(5, 6, 8)), 'copper', 'brass')
        bolted(0.380, 0.528, z0, 0.052, 14, 'steel', 'graphite', None, k)
    # needle
    put(lathe([(0.366, 3.560), (0.370, 3.660), (0.388, 3.715), (0.408, 3.715), (0.424, 3.660), (0.428, 3.580), (0.400, 3.556)], k, None, True), 'steel', 'polished')
    put(lathe([(0.366, 3.580), (0.366, 3.020), (0.386, 3.020), (0.386, 3.580)], k, None, True), 'steel', 'anodised')
    put(lathe([(0, 3.040), (0.392, 3.040), (0.396, 2.900), (0.372, 1.560), (0, 1.560)], k), 'steel', 'titan')
    for i in range(by(4, 7, 7)):   # seven rows of vanes, each with its ring and its levers
        z, r = 2.900 - 0.192 * i * by(2, 1, 1), 0.396 - 0.0033 * i * by(2, 1, 1)
        ring(r - 0.014, r + 0.030, z - 0.013, z + 0.013, 'steel', 'graphite', k, 0.003)
        for j in range(by(0, 9, 20)):
            a = (j + 0.5 * (i % 2)) * 360 / by(1, 9, 20)
            put(box(0.011, 0.014, 0.062, S_(a) @ T(0, r + 0.022, z - 0.055) @ R('Y', 0.30)), 'copper', 'brass')
            put(rod(0.010, 0.036, S_(a) @ T(0, r + 0.014, z - 0.030) @ TOY, by(4, 5, 8)), 'steel', 'polished')
        if Q:
            put(hoop(r + 0.030, 0.0065, T(0, 0, z - 0.088), k, 5), 'steel', 'polished')
    put(lathe([(0, 1.570), (0.386, 1.570), (0.402, 1.480), (0.402, 0.020), (0.386, -0.090), (0, -0.090)], k), 'steel', 'iron')
    for z in (1.380, 0.480, 0.060):
        ring(0.390, 0.430, z - 0.016, z + 0.016, 'steel', 'graphite', k, 0.003)
    put(lathe([(0, -0.090), (0.386, -0.090), (0.440, -0.210), (0.448, -0.960), (0.420, -1.200), (0, -1.200)], k), 'steel', 'burnt')
    put(hoop(0.480, 0.010, T(0, 0, -0.300), k, by(4, 6, 9)), 'copper', 'own')
    for i in range(by(5, 12, 12)):
        a = (i + 0.5) * 360 / by(5, 12, 12)
        put(rod(0.017, 0.062, S_(a) @ T(0, 0.462, -0.400) @ TOY, by(5, 8, 12)), 'copper', 'brass')
        if Q:
            put(tube([P_(a + 2, 0.480, -0.304), P_(a + 6, 0.498, -0.345), P_(a, 0.496, -0.398)], 0.0065, None, 5, 0.03), 'copper', 'own')
            put(box(0.016, 0.050, 0.022, S_(a + 15) @ T(0, 0.460, -0.300)), 'steel', 'graphite')
    if Q == 2:
        holes(T(0, 0, 0), 0.447, (-0.720,), 180, 18, 0.011)
    bolted(0.340, 0.474, -1.215, 0.036, 12, 'steel', 'graphite', None, k)
    put(lathe([(0, -1.220), (0.412, -1.220), (0.424, -1.300), (0.424, -1.730), (0.400, -1.800), (0, -1.800)], k), 'steel', 'titan')
    for i in range(by(2, 4, 4)):
        put(hoop(0.436, 0.013, T(0, 0, -1.330 - 0.110 * i * by(3, 1, 1)), k, by(4, 6, 9)), 'copper', 'burnt' if i % 2 else 'own')
    for a in (0, 120, 240):
        put(snake([P_(a, 0.462, -1.270), P_(a, 0.466, -1.380), P_(a, 0.462, -1.640), P_(a, 0.452, -1.740)], lambda _: 0.016, by(5, 7, 12)), 'steel', 'polished')
    bolted(0.340, 0.470, -1.812, 0.036, 12, 'steel', 'graphite', None, k)
    put(lathe([(0, -1.800), (0.396, -1.800), (0.412, -1.900), (0.412, -2.620), (0.388, -3.200), (0.362, -3.700), (0, -3.700)], k), 'steel', 'burnt')
    comb(0.376, 0.424, -3.330, -2.780, by(16, 36, 36), 0, t=0.006, alloy='graphite')
    for z, r in ((-2.680, 0.440), (-3.430, 0.398), (-3.640, 0.384)):
        ring(0.300, r, z - 0.015, z + 0.015, 'steel', 'graphite', k, 0.003)
    put(box(0.130, 0.090, 0.260, T(0, 0.445, -2.200), (0.8, 0.9)), 'steel', 'graphite', 0.005 if Q else 0)   # pylon of the tow lug
    for a in HA_STREBE:   # feet of the inner rams
        put(box(0.100, 0.060, 0.090, S_(a) @ T(0, 1.462, -0.160)), 'steel', 'graphite', 0.004 if Q else 0)
        for x in SIDES if Q else ():
            put(box(0.011, 0.060, 0.056, S_(a) @ T(x * 0.027, 1.420, -0.160)), 'steel', 'titan')
    for a in (0, 90, 180, 270):   # feet of the outer rams, in the gaps of the coil
        for e in SIDES:
            put(box(0.060, 0.060, 0.090, S_(a + e * 15) @ T(0, 1.515, 0.420)), 'steel', 'graphite', 0.004 if Q else 0)
    # what the sheets are bolted to
    for z, r in ((3.020, 0.390), (2.240, 0.385), (1.640, 0.380), (1.400, 0.405), (0.060, 0.405)):
        posts(HN, (-20, 20, 90, 160, 200, 270)[::by(2, 1, 1)], z, r, 0.030)
    posts(HN, (62, 118, 242, 298), -0.180, 0.420, 0.030), posts(HN, (62, 118, 242, 298), -1.215, 0.470, 0.030), posts(HN, (62, 118, 242, 298), -1.700, 0.424, 0.030)
    for z, r in ((-1.930, 0.410), (-2.600, 0.410)):
        posts(HN, (-44, 0, 44, 136, 180, 224), z, r, 0.030)
    posts(HALO, [q + e for q in (47, 133, 227, 313) for e in (-34, 34)], 1.330, HALO.r(0, 1.33) - 0.050, 0.040)


@part
def halo_technik():
    """Capacitors and looms in the nose of the ring, lines down the struts, controls on the waist of the needle"""
    for i in range(16):
        a = i * 22.5 + 11.25
        M = S_(a) @ T(0, 1.560, 0.990)
        if COARSE:
            put(box(0.300, 0.120, 0.400, M), 'dark', 'graphite')
            continue
        if i % 2:
            unit(0.260, 0.100, 0.360, M, 4)
        else:
            for x in (-0.088, 0, 0.088):
                put(rod(0.042, 0.330, M @ T(x, 0, 0), by(6, 10, 18)), 'steel' if x else 'copper', 'titan' if x else 'brass')
                for z in (-0.172, 0.172) if Q else ():
                    put(rod(0.030, 0.022, M @ T(x, 0, z), by(6, 7, 14)), 'dark', 'graphite')
            put(box(0.290, 0.026, 0.060, M @ T(0, 0.040, 0)), 'steel', 'graphite', 0.003 if Q else 0)
        put(box(0.180, 0.110, 0.050, M @ T(0, -0.070, 0.090)), 'steel', 'graphite'), put(box(0.180, 0.110, 0.050, M @ T(0, -0.070, -0.090)), 'steel', 'graphite')
    for i in range(8):   # looms round the ring, in front of the coil and behind the lip
        a0 = i * 45 + 4
        loom([P_(a0 + 37 * j / 5, 1.555 + 0.008 * (j % 2), 0.728) for j in range(6)], by(3, 4, 6), 0.0100, 401 + i)
    for i, a in enumerate(HA_STREBE):
        for e, key, al in ((-1, 'copper', 'own'), (1, 'steel', 'polished')):
            pipe([P_(a + e * 9, 0.430, 1.200), P_(a + e * 8, 0.560, 1.110), P_(a + e * 2.4, 1.340, 1.040), P_(a + e * 2.4, 1.440, 1.120)], 0.0145, key, al, ((1, 0.25), (1, 0.6), (1, 0.9)) if Q else (), 0.06)
        loom([P_(a, 0.440, -0.170), P_(a, 0.560, -0.090), P_(a, 1.360, -0.070), P_(a, 1.440, -0.140)], by(2, 4, 6), 0.0095, 421 + i)
    for i, a in enumerate((0, 90, 180, 270)):   # waist of the needle, under the neck sheets
        M = S_(a) @ T(0, 0.428, 0.900)
        (unit(0.230, 0.050, 0.420, M, 7) if i != 2 else board(0.230, 0.420, M, 431 + i, 0.040))
        M = S_(a) @ T(0, 0.428, 0.270)
        unit(0.210, 0.050, 0.260, M, 4)
        for e in SIDES:
            pipe([P_(a + e * 30, 0.425, 1.470), P_(a + e * 30, 0.446, 1.340), P_(a + e * 30, 0.446, 0.120), P_(a + e * 30, 0.425, -0.030)], 0.0115, 'copper' if e > 0 else 'steel', 'own' if e > 0 else 'polished', ((1, 0.2), (1, 0.5), (1, 0.8)) if Q else (), 0.04)
    for s in SIDES:   # round the burner, in its open seams on the back and under the keel
        for a, key, al in ((16, 'copper', 'own'), (28, 'steel', 'polished'), (152, 'steel', 'titan'), (164, 'copper', 'brass')):
            pipe([P_(s * a, 0.430, -0.150), P_(s * a, 0.486, -0.240), P_(s * a, 0.486, -1.080), P_(s * (a + 4), 0.480, -1.180), P_(s * (a + 4), 0.470, -1.700)], 0.0125, key, al, ((1, 0.25), (1, 0.6), (1, 0.9), (3, 0.5)) if Q else (), 0.05)
        loom([P_(s * 40, 0.462, -0.500), P_(s * 41, 0.474, -0.740), P_(s * 40, 0.466, -1.060)], by(2, 3, 6), 0.0095, 461 + s)


# ---------------------------------------------------------------- bodywork
def ha_nase(i):
    """quarter of the nose"""
    a = i * 90
    sheet(HN, (a - 44.2, a + 44.2), (1.604, lambda u: 3.540 - 0.050 * abs(2 * u - 1)), 'hull' if i % 2 == 0 else 'hull2', th=0.013, grid=by((5, 3), (8, 8), (10, 12)), rim=0.026, bev=0.005, rivets=0.17, size=0.0065, inset=0.018)
    ply(HN, (a - 38, a + 38), (1.720, 1.830), 'hull2' if i % 2 == 0 else 'hull', th=0.008, lift=0.022 if COARSE else None, grid=(5, 1), rivets=0.14)
    if i % 2 == 0:
        gill(HN, a, 2.560, 0.300, 0.620, by(4, 11, 11), 0.0, 40, 'steel', 'graphite')
    locks(HN, [(a + e * 40.5, z) for e in SIDES for z in (1.980, 3.360)], 0.0, 0.012)


def ha_hals(i):
    """quarter of the neck, drawn in where the struts stand"""
    a, lo, hi = i * 90, -0.060, 1.512
    w = lambda v: 36.0 + 8.0 * min(1.0, max(0.0, (v - 0.68) / 0.10))
    sheet(HN, (lambda v: a - w(v), lambda v: a + w(v)), (lo, hi), 'hull2' if i % 2 == 0 else 'hull', th=0.013, grid=by((5, 5), (8, 10), (10, 18)), rim=0.026, bev=0.005, rivets=0.17, size=0.0065, inset=0.018)
    gill(HN, a, 0.130, 0.240, 0.260, by(3, 6, 6), 0.0, 40, 'steel', 'graphite')


for _i in range(4):
    for _n, _h in (('nase', ha_nase), ('hals', ha_hals)):
        _f = (lambda i, h: lambda: h(i))(_i, _h)
        _f.__name__, _f.__doc__ = 'halo_%s%d' % (_n, _i + 1), _h.__doc__
        part(_f)


@both
def halo_taille(s):
    """cover of the burner on a flank, its two seams on the back and under the keel stay open"""
    sheet(HN, side(s, 46, 134), (-1.770, -0.142), 'hull', th=0.013, grid=by((5, 5), (8, 9), (10, 12)), rim=0.026, bev=0.005, rivets=0.16, size=0.0065, inset=0.018)
    for z in (-0.520, -1.380):
        gill(HN, s * 90, z, 0.360, 0.420, by(4, 8, 8), 0.0, 40, 'steel', 'titan')
    ply(HN, side(s, 52, 128), (-1.010, -0.890), 'hull2', th=0.008, lift=0.022 if COARSE else None, grid=(5, 1), rivets=0.14)


@part
def halo_heck():
    """upper stern, the tow lug stands on it"""
    sheet(HN, (-59.0, 59.0), (-2.640, -1.850), 'hull2', th=0.013, grid=by((7, 3), (12, 5), (14, 6)), rim=0.026, bev=0.005, rivets=0.16, size=0.0065, inset=0.018)


@part
def halo_heckboden():
    sheet(HN, (121.0, 239.0), (-2.640, -1.850), 'hull', th=0.013, grid=by((7, 3), (12, 5), (14, 6)), rim=0.026, bev=0.005, rivets=0.16, size=0.0065, inset=0.018)
    gill(HN, 180, -2.230, 0.300, 0.420, by(3, 7, 7), 0.0, 40, 'steel', 'graphite')


@both
def halo_ringa(s):
    """upper segment of the ring: two bows in the other colour that run round with it"""
    sheet(HALO, side(s, 7.2, 86.2), (0.676, 1.352), 'hull2', th=0.018, grid=by((11, 2), (17, 5), (20, 6)), rim=0.040, bev=0.006, rivets=0.18, size=0.0085)
    for z0, z1 in ((0.770, 0.812), (0.850, 0.868)):
        ply(HALO, side(s, 9.5, 84), (z0, z1), 'hull', th=0.009, lift=0.030 if COARSE else None, grid=(14, 1))
    locks(HALO, [(s * a, z) for a in (9.2, 84.2) for z in (0.940, 1.270)], 0.0)
    gill(HALO, s * 68, 1.110, 0.420, 0.240, by(3, 6, 6), 0.0, 40, 'steel', 'graphite')


@both
def halo_ringb(s):
    """lower segment of the ring"""
    sheet(HALO, side(s, 93.8, 172.8), (0.676, 1.352), 'hull', th=0.018, grid=by((11, 2), (17, 5), (20, 6)), rim=0.040, bev=0.006, rivets=0.18, size=0.0085)
    for z0, z1 in ((0.770, 0.812), (0.850, 0.868)):
        ply(HALO, side(s, 96, 170.5), (z0, z1), 'hull2', th=0.009, lift=0.030 if COARSE else None, grid=(14, 1))
    for a in (112, 154):
        gill(HALO, s * a, 1.110, 0.420, 0.240, by(3, 6, 6), 0.0, 40, 'steel', 'graphite')


@part
def halo_scheitel():
    sheet(HALO, (-6.8, 6.8), (0.676, 1.352), 'hull', th=0.018, grid=(3, by(2, 4, 5)), rim=0.036, bev=0.006, rivets=0.16, size=0.0085)


@part
def halo_sohle():
    sheet(HALO, (173.2, 186.8), (0.676, 1.352), 'hull2', th=0.018, grid=(3, by(2, 4, 5)), rim=0.036, bev=0.006, rivets=0.16, size=0.0085)


# ---------------------------------------------------------------- flaps
def auge(S, a, z, deep, z1):
    """eye of a ram in the frame of a hinge that lies at the top: `deep` under the skin, `a` degrees beside the middle"""
    r = S.r(0, z) - deep
    return r * sin(rad(a)), r * cos(rad(a)) - (S.r(0, z1) - 0.014), z - z1


@part
def halo_segel():
    """Outer sail, drawn at the top and used four times: two bows in the second colour, a row of round ports that keeps it from fluttering; inside battens that spread like fingers, mirrors between them"""
    tail = lambda u: HA_Z0 + 0.300 * abs(2 * u - 1) ** 3.2
    n = 5 if COARSE else 9
    finger = lambda i, v: (2 * i / (n - 1) - 1) * (40.0 - 7.0 * v)     # angle of a batten, v = 0 at the tail … 1 at the hinge
    low = lambda i: tail(0.5 + finger(i, 0.1) / (2 * HA_HALF)) + 0.065

    def f():
        sheet(HALO, (-HA_HALF, HA_HALF), (tail, HA_Z1), 'hull', th=0.016, grid=by((14, 4), (20, 6), (30, 11)), rim=0.038, bev=0.005, rivets=0.36, size=0.010)
        ply(HALO, (-40, 40), (0.350, 0.500), 'hull2', th=0.010, lift=0.030 if COARSE else None, grid=(7 if COARSE else 14, 1), rivets=0.24)
        ply(HALO, (-34, 34), (lambda u: -0.985 + 0.36 * abs(2 * u - 1) ** 2, lambda u: -0.835 + 0.36 * abs(2 * u - 1) ** 2), 'hull2', th=0.010, lift=0.030 if COARSE else None, grid=(8 if COARSE else 14, 1), rivets=0.24)
        m = 0 if COARSE else by(7, 9, 11)
        for i in range(m):
            a = -30 + 60.0 * i / (m - 1)
            M = HALO.frame(a, -0.560 + 0.300 * (a / 30) ** 2, 0.006)
            put(lathe([(0.040, -0.004), (0.058, -0.004), (0.055, 0.009), (0.040, 0.009)], by(7, 10, 20), M @ TOY, True), 'steel', 'polished')
            put(rod(0.041, 0.008, M @ TOY, by(7, 10, 20)), 'dark', 'graphite')
        locks(HALO, [(e * 40.5, z) for e in SIDES for z in (0.200, -0.480)], 0.0)
        for i in range(n):
            put(stab(HALO, finger(i, 0.0), low(i), finger(i, 1.0), HA_Z1 - 0.045, -0.058, -0.012, 0.024, by(3, 5, 9)), 'steel', 'graphite', 0.003 if Q == 2 else 0)
        for i in range(n - 1):
            z0 = max(low(i), low(i + 1)) + 0.010
            sheet(HALO, (lambda v, i=i: finger(i, v) + 0.45, lambda v, i=i: finger(i + 1, v) - 0.45), (z0, HA_Z1 - 0.060), 'chrome', 'polished', th=0.004, lift=-0.036, grid=(by(1, 2, 3), by(2, 4, 8)), rim=0, bev=0)
        for z in (0.300, -0.120, -0.540) if Q else ():   # cords across the battens
            put(snake([HALO.p(-38 + 76 * j / by(6, 12, 18), z, -0.062) for j in range(by(6, 12, 18) + 1)], lambda _: 0.0065, by(4, 5, 7)), 'steel', 'polished')
        for e in SIDES:
            put(box(0.090, 0.070, 0.130, S_(e * 15) @ T(0, HALO.r(0, -0.440) - 0.052, -0.440)), 'steel', 'graphite', 0.004 if Q else 0)
    x, y, d = auge(HALO, 15, -0.440, 0.105, HA_Z1)
    hinged(HALO, 0, HA_Z1, f, 2.060, ((-x, y, d), (x, y, d)), 9, 'halo_segel')
    if Q == 1:
        print('HINGE auge', round(x, 4), round(y, 4), round(d, 4))


@part
def halo_blatt():
    """Inner sail, drawn at the top and used four times between the outer ones: it closes the ring from within"""
    tail = lambda u: HA_I0 + 0.170 * abs(2 * u - 1) ** 3

    def f():
        sheet(HI, (-HA_IH, HA_IH), (tail, HA_I1), 'hull2', th=0.014, grid=by((12, 2), (18, 3), (26, 5)), rim=0.030, bev=0.004, rivets=0.26, size=0.0085)
        for a in (-26, 0, 26):
            sheet(HI, (a - 10.5, a + 10.5), (lambda u, a=a: tail(0.5 + (a - 10.5 + 21 * u) / (2 * HA_IH)) + 0.110, -0.510), 'hull', th=0.009, lift=0.010, grid=by((4, 1), (5, 2), (5, 3)), rim=0, bev=0.003, rivets=0.15, size=0.006)
        stiff(HI, (-38, 38), (-0.960, -0.430), 5, 2, 0.014, 0.034)
        put(box(0.080, 0.050, 0.110, T(0, HI.r(0, -0.760) - 0.042, -0.760)), 'steel', 'graphite', 0.004 if Q else 0)
    x, y, d = auge(HI, 0, -0.760, 0.082, HA_I1)
    hinged(HI, 0, HA_I1, f, 1.840, ((0, y, d),), 11, 'halo_blatt')
    if Q == 1:
        print('HINGE auge', round(x, 4), round(y, 4), round(d, 4))


@both
def halo_lenk(s):
    """steering flap on the flank of the needle"""
    def f():
        sheet(HN, side(s, 60.5, 119.5), (lambda u: -2.630 + 0.08 * abs(2 * u - 1) ** 3, -1.850), 'hull2', th=0.013, grid=by((5, 3), (8, 5), (10, 6)), rim=0.028, bev=0.004, rivets=0.15, size=0.0065, inset=0.018)
        ply(HN, side(s, 66, 114), (-2.480, -2.380), 'hull', th=0.008, lift=0.022 if COARSE else None, grid=(4, 1), rivets=0.13)
        stiff(HN, side(s, 63, 117), (-2.560, -1.900), 2, 3, 0.014, 0.022)
    hinged(HN, s * 90, -1.850, f, 0.440, ((0, -0.050, -0.330),), 5, 'halo_lenk%d' % (1 if s > 0 else 2))


@part
def halo_ruder():
    paddle(0.40, 0.40, 0.24, 0.020, 'hull', 0.14, 1)


B_FAR.update(halo_kern=2000, halo_technik=420, halo_segel=480, halo_blatt=190, halo_lenk1=50, halo_lenk2=50, halo_ruder=40, halo_taille1=60, halo_taille2=60, halo_heck=50, halo_heckboden=50, halo_ringa1=90, halo_ringa2=90,
             halo_ringb1=90, halo_ringb2=90, halo_scheitel=24, halo_sohle=24, **{'halo_nase%d' % (i + 1): 50 for i in range(4)}, **{'halo_hals%d' % (i + 1): 60 for i in range(4)})
