# Bodywork of the four samples (plan step 3ZM, issue 32, 31.12.2026) and of block A (3ZN). Widder, Nautil, Kestrel and Helix keep the form they were approved
# with, Cinder, Aurora, Gabbro and Ironclad the one of their last draft, but what is painted on them is bolted on now, sheet by sheet, and tears off like the bodywork of block B (podShell.ts). The solids stay where they were in bauart.py,
# inside `with blech('name')`: the engine is baked without them, every sheet without the engine. Here is what the sheets used to hide: the frame of the
# Widder's collar, the duct and the frames in the nose and the shoulder of the Kestrel. All designs are our own.
#
# Runs in the namespace of triebwerk.py, after karosserie.py.

# ================================================================ Widder W-3: the collar, square outside, a round duct inside
KRAGEN = Skin((2.30, 1.02, 0.96, 1.00, 4.76), (3.40, 1.02, 0.96, 1.00, 4.76))
KRAGEN_BLECHE = (('kragendach', -56, 56, 'hull'), ('kragen1', 57, 125, 'hull'), ('kragenboden', 126, 234, 'hull'), ('kragen2', -125, -57, 'hull'))


def widder_kragen():
    """A duct in a frame of its own: three bulkheads, stringers, in the corners pressure bottles, electronics and coolers. Four armoured plates close it."""
    c = by(24, 40, 72)
    out = [(1.02 * math.copysign(abs(cos(a)) ** 0.42, cos(a)), 0.98 * math.copysign(abs(sin(a)) ** 0.42, sin(a)) - 0.02) for a in (i / c * TAU for i in range(c))]
    inn = lambda r: [(cos(i / c * TAU) * r, sin(i / c * TAU) * r) for i in range(c)]
    ring(0.897, 0.919, 2.44, 3.20, 'steel', 'titan', c, 0.004)
    for z, t, k in ((2.458, 0.034, 0.970), (2.800, 0.022, 0.952), (3.142, 0.040, 0.970)):
        put(frame([(x * k, y * k) for x, y in out], inn(0.914), z - t / 2, z + t / 2), 'steel', 'graphite', 0.004 if Q else 0)
    for z in (2.56, 2.68, 2.92, 3.04) if Q else ():
        ring(0.915, 0.931, z - 0.008, z + 0.008, 'steel', 'graphite', c, 0.002)
    for a in (18, 72, 108, 162, 198, 252, 288, 342):
        put(box(0.034, 0.036, 0.70, S_(a) @ T(0, KRAGEN.r(a, 2.8) - 0.052, 2.80)), 'steel', 'graphite', 0.004 if Q else 0)
    for s in SIDES:
        for k_, (a, r, z0, z1) in enumerate(((46.5, 1.045, 2.50, 3.10), (133.5, 1.060, 2.50, 2.78), (133.5, 1.060, 2.82, 3.10))):
            p = P_(s * a, r, 0)
            put(lathe([(0, z0), (0.040, z0 + 0.010), (0.076, z0 + 0.055), (0.076, z1 - 0.055), (0.040, z1 - 0.010), (0, z1)], by(8, 18, 28), T(p.x, p.y, 0)), 'steel' if k_ else 'copper', 'titan' if k_ == 1 else 'own' if k_ else 'brass')
            for u in (0.25, 0.75):
                ring(0.072, 0.086, z0 + (z1 - z0) * u - 0.012, z0 + (z1 - z0) * u + 0.012, 'dark', 'graphite', by(8, 18, 28), 0, T(p.x, p.y, 0))
        board(0.17, 0.27, S_(s * 32) @ T(0, 0.958, 2.96), 41 + s)
        unit(0.15, 0.075, 0.26, S_(s * 32) @ T(0, 0.985, 2.62), 5)
        cooler(0.24, 0.060, 0.15, 12, S_(s * 61) @ T(0, 0.968, 2.62) @ R('Y', HALF), 'copper', 'burnt', 2)
        unit(0.16, 0.080, 0.24, S_(s * 119) @ T(0, 0.985, 2.97), 5)
        junction(S_(s * 119) @ T(0, 0.940, 2.62), 0.14, 0.075, 0.18)
        pipe([P_(s * 61, 0.965, 3.10), P_(s * 60, 1.000, 2.98), P_(s * 60, 1.000, 2.84), P_(s * 56, 0.970, 2.74)], 0.022, 'dark', 'own', [(1, 0.5)])
        pipe([P_(s * 148, 0.965, 2.50), P_(s * 148, 1.010, 2.66), P_(s * 146, 1.010, 2.92), P_(s * 148, 0.965, 3.10)], 0.022, 'dark', 'own', [(1, 0.2), (1, 0.8)])
        pipe([P_(s * 24, 0.950, 2.49), P_(s * 25, 0.985, 2.66), P_(s * 24, 0.985, 2.94), P_(s * 25, 0.950, 3.11)], 0.0165, 'dark', 'own', [(1, 0.2), (1, 0.8)])   # (bundled leads: wires one by one cost four times as much and lie below the plates)
        pipe([P_(s * 100, 0.950, 2.49), P_(s * 100, 0.962, 2.62), P_(s * 100, 0.962, 2.98), P_(s * 100, 0.950, 3.11)], 0.0140, 'copper', 'own', [(1, 0.2), (1, 0.8)])
    for name, a0, a1, key in KRAGEN_BLECHE:
        with blech('widder_' + name):
            wide = name in ('kragendach', 'kragenboden')
            sheet(KRAGEN, (a0, a1), (2.424, 3.172), key, th=0.020, grid=(14 if wide else 6, 2), rim=0.027, bev=0.006, rivets=0.16, size=0.0095)
            ply(KRAGEN, (a0 + 0.6, a1 - 0.6), (2.622, 2.738), 'hull2', th=0.014, grid=(14 if wide else 6, 1), rivets=0)
            m = (a0 + a1) / 2
            locks(KRAGEN, [(m + d, 2.52) for d in ((-44, -16, 16, 44) if wide else (-32, 32))] + [(m + d, 3.12) for d in ((-50, 50) if wide else (-32, 32))])   # (clear of the signs)


# ================================================================ Kestrel VX-9: nose and shoulder, one sheet over each flank, one on the back, one below
def kestrel_blech(i):
    """sheet the facet `i` of the octagon belongs to: 1 = back, 5 = keel, 7 0 6 = right flank, 3 2 4 = left flank"""
    return {1: 'dach', 5: 'boden', 0: '1', 6: '1', 7: '1'}.get(i % 8, '2')


def kestrel_nase(edge):
    """Under the wedge plates: the duct with its frames, a rib along every ridge, bleed air, electronics and hoses between them. `edge(i, t, o)` = ridge of the nose"""
    def deep(i, t, d):   # a place on the ridge, pulled towards the axis by `d` metres
        p = edge(i, t, 0)
        f = 1 - d / math.hypot(p.x, p.y - 0.03)
        return Vector((p.x * f, (p.y - 0.03) * f + 0.03, p.z))

    def quad(i, t0, t1, f, u0=0.0, u1=1.0):   # four corners of a field of facet `i`
        A, B, C, D = f(i, t0), f(i + 1, t0), f(i + 1, t1), f(i, t1)
        return [A.lerp(B, u0), A.lerp(B, u1), D.lerp(C, u1), D.lerp(C, u0)]

    def spot(i, t, d, u=0.5):   # x across the facet, y out of it, z forward
        a, b, c_, d_ = quad(i, t - 0.1, t + 0.1, lambda k, v: deep(k, v, d))
        z_ = ((a + b) / 2 - (c_ + d_) / 2).normalized()
        y_ = (b - a).cross(z_).normalized()
        o = ((a + d_) / 2).lerp((b + c_) / 2, u)
        y_ = y_ if y_.dot(Vector((o.x, o.y, 0))) > 0 else -y_
        F = Matrix((y_.cross(z_), y_, z_)).transposed().to_4x4()
        F.translation = o
        return F
    rows = by((0.0, 1.0), (0.0, 0.5, 1.0), (0.0, 0.5, 1.0))
    for i in range(8):
        for a, b in zip(rows, rows[1:]):   # the duct, eight walls
            wall(quad(i, a, b, lambda k, v: edge(k, v, 0.98)), quad(i, a, b, lambda k, v: edge(k, v, 1.12)), 'steel', 'titan', 0)
        for t in (0.44, 0.74, 0.975):   # frames
            wall(quad(i, t - 0.013, t + 0.013, lambda k, v: deep(k, v, 0.034)), quad(i, t - 0.013, t + 0.013, lambda k, v: edge(k, v, 1.0)), 'steel', 'graphite', 0.003)
        bar(deep(i, 0.20, 0.036), deep(i, 0.985, 0.040), 0.0135, 'steel', 'graphite', by(4, 6, 9))
        for u in (0.33, 0.67) if Q else ():
            A, B = quad(i, 0.22, 0.97, lambda k, v: deep(k, v, 0.046), u, u)[0::2]
            bar(A, B, 0.0065, 'steel', 'titan', 5)
    for i, f, w, l in ((7, unit, 0.13, 0.17), (3, unit, 0.13, 0.17)):
        f(w, 0.050, l, spot(i, 0.86, 0.066), 5)
    for i, sd in ((1, 71), (0, 72), (2, 73)):
        board(0.20 if i == 1 else 0.16, 0.17, spot(i, 0.86, 0.092), sd)
    for i in (6, 4):
        junction(spot(i, 0.86, 0.092), 0.12, 0.055, 0.14)
    cooler(0.17, 0.050, 0.30, 16, spot(5, 0.86, 0.072) @ R('Y', HALF), 'copper', 'burnt', 2)
    for i, k_ in ((0, 0), (2, 1), (4, 2), (6, 3)):
        P = [spot(i, t, d, u).translation for t, d, u in ((0.47, 0.040, 0.25), (0.56, 0.046, 0.30), (0.66, 0.052, 0.55), (0.72, 0.052, 0.62))]
        hose(P, 0.017)
        loom([spot(i, t, d, 0.80).translation for t, d in ((0.47, 0.036), (0.56, 0.040), (0.66, 0.042), (0.72, 0.040))], 4, 0.0065, 80 + k_)


def kestrel_schulter(reach):
    """Between the liner and the armour of the shoulder: two more frames, a stringer behind every ridge, coolers on the flanks, wiring and bottles in the corners"""
    c = by(18, 44, 72)
    for k, z in ((KS[2], 1.90), (KS[2], 1.99)):
        O = [(x * 0.955, y * 0.955) for x, y, _ in octagon(*k)]
        put(frame([(cos(i / c * TAU) * reach(i / c * TAU, O), sin(i / c * TAU) * reach(i / c * TAU, O)) for i in range(c)], [(cos(i / c * TAU) * 0.890, sin(i / c * TAU) * 0.890) for i in range(c)], z - 0.012, z + 0.012), 'steel', 'graphite', 0.003 if Q else 0)
    for x, y, _ in octagon(0.985, 0.925, 0.025, 0):
        put(box(0.040, 0.028, 0.70, T(x, y, 1.82) @ R('Z', -math.atan2(x, y))), 'steel', 'graphite', 0.003 if Q else 0)
    for z in (1.56, 1.68, 1.80, 2.08) if Q else ():
        ring(0.888, 0.905, z - 0.007, z + 0.007, 'steel', 'titan', c, 0)
    for s in SIDES:
        cooler(0.30, 0.055, 0.20, 16, S_(s * 90) @ T(0, 0.930, 1.68) @ R('Y', HALF), 'copper', 'burnt', 2)
        board(0.17, 0.26, S_(s * 60) @ T(0, 0.908, 1.68), 90 + s)
        unit(0.16, 0.060, 0.26, S_(s * 118) @ T(0, 0.925, 1.68), 5)
        put(lathe([(0, -0.17), (0.034, -0.16), (0.045, -0.12), (0.045, 0.12), (0.034, 0.16), (0, 0.17)], by(8, 16, 26), Matrix.Translation(P_(s * 40, 0.945, 1.70))), 'copper', 'brass')
        for z in (1.60, 1.80):
            ring(0.043, 0.055, z - 0.010, z + 0.010, 'dark', 'graphite', by(8, 16, 26), 0, Matrix.Translation(P_(s * 40, 0.945, 0)))
        hose([P_(s * 74, 0.905, 1.50), P_(s * 74, 0.942, 1.60), P_(s * 74, 0.942, 1.78), P_(s * 74, 0.905, 1.88)], 0.020)
        hose([P_(s * 104, 0.905, 1.50), P_(s * 104, 0.942, 1.60), P_(s * 104, 0.942, 1.78), P_(s * 104, 0.905, 1.88)], 0.020)
        loom([P_(s * 48, 0.908, 2.02), P_(s * 60, 0.935, 2.07), P_(s * 90, 0.945, 2.07), P_(s * 120, 0.935, 2.07), P_(s * 132, 0.908, 2.02)], 5, 0.0070, 94 + s)


# ================================================================ block A: what lies under their bodywork
def cinder_kragen(c):
    """Between the bearing ring and the five castings: hoops, control boxes, boards and coolers in turn, a hose and a loom behind each casting"""
    for z in (2.655, 2.825, 2.995):
        ring(1.146, 1.170, z - 0.010, z + 0.010, 'steel', 'graphite', c, 0.002)
    for i in range(0 if COARSE else 5):
        a = 18 + 72 * i
        unit(0.15, 0.056, 0.24, S_(a - 21) @ T(0, 1.182, 2.80), 5)
        if i % 2:
            cooler(0.26, 0.046, 0.17, 13, S_(a + 21) @ T(0, 1.160, 2.80) @ R('Y', HALF), 'copper', 'burnt', 2)
        else:
            board(0.17, 0.27, S_(a + 21) @ T(0, 1.158, 2.80), 20 + i)
        hose([P_(a - 6, 1.165, 2.63), P_(a - 6, 1.196, 2.73), P_(a + 6, 1.196, 2.88), P_(a + 6, 1.165, 2.985)], 0.021)
        loom([P_(a - 31, 1.170, 2.93), P_(a - 12, 1.215, 2.945), P_(a + 12, 1.215, 2.945), P_(a + 31, 1.170, 2.93)], 4, 0.0070, 30 + i)


def aurora_gehaeuse(rad_):
    """Under the four quarters of the nacelle: frames where two sheets meet, hoops on the fan case, coolers behind, electronics and hoses in the middle, pipes in front"""
    for i, a in enumerate(() if COARSE else (45, 135, 225, 315)):
        for z in (1.745, 2.41, 3.29, 4.045):
            put(arc(rad_(z) - 0.037, a - 37, a + 37, z - 0.012, z + 0.012, rad_(z) - 0.037 - 0.978), 'steel', 'graphite', 0.002 if Q else 0)
        for z in (1.92, 2.24, 2.62, 3.08, 3.52, 3.78):
            put(arc(1.004, a - 38, a + 38, z - 0.008, z + 0.008, 0.024), 'steel', 'titan')
        for d in (-34, 34):
            put(box(0.030, 0.034, 2.26, S_(a + d) @ T(0, 1.000, 2.90)), 'steel', 'graphite', 0.003 if Q else 0)
        cooler(0.34, 0.050, 0.30, 17, S_(a - 13) @ T(0, 1.004, 2.08) @ R('Y', HALF), 'copper', 'burnt', 2)
        unit(0.20, 0.060, 0.30, S_(a + 17) @ T(0, 1.036, 2.08), 5)
        if i in (0, 3):   # (the upper quarters: what the camera sees)
            board(0.23, 0.33, S_(a - 14) @ T(0, 1.002, 2.86), 50 + i)
            pipe([P_(a + 27, 1.005, 2.46), P_(a + 27, 1.036, 2.58), P_(a + 27, 1.036, 3.10), P_(a + 25, 1.005, 3.24)], 0.020, 'copper', 'own', [(1, 0.3), (1, 0.7)])
            pipe([P_(a - 30, 1.005, 3.40), P_(a - 8, 1.022, 3.44), P_(a + 8, 1.022, 3.44), P_(a + 30, 1.005, 3.40)], 0.016, 'dark')
        else:
            cooler(0.30, 0.050, 0.42, 14, S_(a - 14) @ T(0, 1.004, 2.86) @ R('Y', HALF), 'steel', 'titan', 2)
        unit(0.16, 0.056, 0.24, S_(a + 18) @ T(0, 1.032, 2.72), 5)
        for d, r in ((-5, 0.0140), (3, 0.0170)):
            pipe([P_(a + d, 1.000, 3.33), P_(a + d, 1.016, 3.42), P_(a + d, 1.012, 3.92), P_(a + d, 0.990, 4.01)], r, 'copper' if d else 'steel', 'own' if d else 'titan', [(1, 0.3), (1, 0.7)])


def aurora_gerippe():
    """What stays of the back and the keel without their sheets: bows from longeron to longeron, stringers, wiring, the foot of the tow lug"""
    for z in (1.00, -0.56, -1.78) if COARSE else (1.36, 1.00, 0.62, 0.24, -0.16, -0.56, -0.98, -1.38, -1.78, -2.12):
        put(arc(1.083, -48, 48, z - 0.014, z + 0.014, 0.032), 'steel', 'graphite', 0.003 if Q else 0)
        if z < 1.2:
            put(arc(1.080, 140, 220, z - 0.014, z + 0.014, 0.032), 'steel', 'graphite', 0.003 if Q else 0)
    for a in (-30, -10, 10, 30, 165, 195):
        put(box(0.028, 0.026, 3.56, S_(a) @ T(0, 1.062, -0.36)), 'steel', 'titan', 0.002 if Q else 0)
    put(box(0.10, 0.075, 0.20, S_(0) @ T(0, 1.082, -1.75)), 'steel', 'graphite', 0.004 if Q else 0)
    for s in SIDES:
        for d, q in ((18, 0.015), (21, 0.019), (24, 0.015)):   # (pipes, a loom of this length costs four times as much)
            pipe([P_(s * d, 1.045, 1.30), P_(s * d, 1.040, 0.20), P_(s * d, 1.040, -1.00), P_(s * d, 1.045, -2.10)], q, 'dark' if q < 0.018 else 'copper')
        pipe([P_(s * 38, 1.045, 1.40), P_(s * 38, 1.040, 0.10), P_(s * 38, 1.040, -1.20), P_(s * 38, 1.045, -2.15)], 0.019, 'copper', 'own', [(0, 0.4), (1, 0.4), (2, 0.5)])
        pipe([P_(180 + s * 27, 1.045, 1.00), P_(180 + s * 27, 1.040, 0.00), P_(180 + s * 27, 1.045, -2.10)], 0.021, 'steel', 'titan', [(0, 0.5), (1, 0.3), (1, 0.7)])
    unit(0.26, 0.070, 0.30, T(0, 1.036, 0.44), 6)
    unit(0.22, 0.070, 0.26, T(0, 1.036, -1.18), 5)


def aurora_heckringe(c):
    """cooling hoops on the hot barrel under the long stern sheets"""
    if COARSE:
        return
    for i in range(by(2, 6, 6)):
        z = -2.42 - i * 0.74 / (by(2, 6, 6) - 1)
        r = 1.060 - 0.02326 * (-2.24 - z)
        ring(r - 0.03, r + 0.009, z - 0.013, z + 0.013, 'steel', 'burnt' if i % 3 else 'titan', c, 0.002)
    for i in range(by(2, 4, 4)):
        z = -3.41 - i * 0.56 / (by(2, 4, 4) - 1)
        r = 1.040 - 0.11 * (-3.10 - z)
        ring(r - 0.03, r + 0.009, z - 0.013, z + 0.013, 'steel', 'burnt', c, 0.002)


def gabbro_bett():
    """Under the coats of the tunnel borer: five frames, stringers, and in every quarter coolers, electronics, a control box, hose and wiring"""
    c = by(28, 56, 88)
    for z in (1.530, 2.020, 2.500, 2.920, 3.320) if Q else ():
        ring(1.140, girth(z) - 0.050, z - 0.013, z + 0.013, 'steel', 'graphite', c, 0.003)
    for k_ in range(8):
        put(box(0.036, 0.050, 1.78, S_(45 * k_) @ T(0, 1.180, 2.42)), 'steel', 'iron', 0.004 if Q else 0)
    for i in range(0 if COARSE else 4):
        a = 45 + 90 * i
        cooler(0.38, 0.040, 0.34, by(8, 18, 18), S_(a - 20) @ T(0, 1.156, 1.775) @ R('Y', HALF), 'copper', 'burnt', 2)
        unit(0.24, 0.048, 0.32, S_(a + 21) @ T(0, 1.182, 1.775), 6)
        if Q:
            pipe([P_(a - 32, 1.160, 2.05), P_(a - 32, 1.200, 2.17), P_(a - 12, 1.200, 2.34), P_(a - 12, 1.160, 2.47)], 0.024, 'copper', 'own')
        if i in (0, 3) and Q:   # (the upper quarters: what the camera sees)
            hose([P_(a + 10, 1.160, 2.06), P_(a + 10, 1.200, 2.17), P_(a + 32, 1.200, 2.34), P_(a + 32, 1.160, 2.46)], 0.024)
            board(0.26, 0.30, S_(a - 18) @ T(0, 1.168, 2.71), 30 + i)
        else:
            cooler(0.30, 0.060, 0.36, by(7, 14, 14), S_(a - 18) @ T(0, 1.170, 2.71) @ R('Y', HALF), 'steel', 'titan', 2)
        unit(0.22, 0.062, 0.28, S_(a + 20) @ T(0, 1.206, 2.71), 5)
        for d in (-24, 24) if Q else ():
            pipe([P_(a + d, 1.165, 2.95), P_(a + d, 1.200, 3.02), P_(a + d, 1.204, 3.20), P_(a + d, 1.170, 3.29)], 0.020, 'copper' if d > 0 else 'steel', 'own' if d > 0 else 'titan')


def gabbro_lauf(c):
    """cooling hoops and two lines on the hot barrel behind every jacket of the stern"""
    for z in (-1.98, -2.40, -3.05, -3.35) if Q else ():
        ring(1.020, 1.062, z - 0.013, z + 0.013, 'steel', 'burnt', c, 0.002)
    for i in range(4 if Q else 0):
        for d in (13,):
            pipe([P_(45 + 90 * i + d, 1.050, -1.76), P_(45 + 90 * i + d, 1.082, -1.88), P_(45 + 90 * i + d, 1.082, -2.58), P_(45 + 90 * i + d, 1.050, -2.68)], 0.020, 'copper' if d > 0 else 'steel', 'own' if d > 0 else 'titan', [(1, 0.3), (1, 0.7)])


def ironclad_bett(c):
    """hoops and bolts of the mouth casting under the armour, the foot of the tow lug"""
    for z in (1.64, 1.80, 1.96, 2.12):
        ring(1.080, 1.114, z - 0.016, z + 0.016, 'steel', 'graphite', c, 0.003)
    put(box(0.12, 0.10, 0.20, T(0, 0.942, -1.58)), 'steel', 'graphite', 0.006 if Q else 0)


# ================================================================ which sheets there are
MUSTER = {
    widder_motor: ['widder_' + n for n in ('kragendach', 'kragen1', 'kragen2', 'kragenboden', 'rohr1', 'rohr2', 'rohr3', 'rohr4', 'rohr5', 'schuerze1', 'schuerze2')],
    nautil_motor: ['nautil_' + n for n in ('gesicht1', 'gesicht2', 'guertel', 'bauch', 'haube1', 'haube2', 'mantel1', 'mantel2', 'rohrblech1', 'rohrblech2', 'rohrblech3')],
    kestrel_motor: ['kestrel_' + n for n in ('nasedach', 'nase1', 'nase2', 'naseboden', 'schulterdach', 'schulter1', 'schulter2', 'schulterboden', 'ruecken')],
    helix_motor: ['helix_' + n for n in ('binde1', 'binde2', 'binde3', 'binde4', 'binde5', 'binde6', 'schild1', 'schild2', 'maul1', 'maul2')],
    cinder_motor: ['cinder_' + n for n in ('guss1', 'guss2', 'guss3', 'guss4', 'guss5', 'ruecken1', 'ruecken2', 'flanke', 'mantel1', 'mantel2')],
    aurora_motor: ['aurora_' + n for n in ('bug1', 'bug2', 'viertel1', 'viertel2', 'viertel3', 'viertel4', 'ruecken1', 'ruecken2', 'kiel', 'heck1', 'heck2')],
    gabbro_motor: ['gabbro_' + n for n in ('stirn1', 'stirn2', 'mantel1', 'mantel2', 'mantel3', 'mantel4', 'heck1', 'heck2', 'heck3', 'heck4')],
    ironclad_motor: ['ironclad_' + n for n in ('panzer1', 'panzer2', 'panzer3', 'panzer4', 'panzer5', 'panzer6', 'rohr1', 'rohr2', 'ring1', 'ring2')],
}
M_PARTS = {n: allein(f, n) for f, names in MUSTER.items() for n in names}
# triangles of the coarse step for a Gegner below „Ultra"
M_FAR = {n: 90 if 'rohr' in n or 'maul' in n else 120 for n in M_PARTS}
