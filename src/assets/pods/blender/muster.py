# Bodywork of the four samples (plan step 3ZM, issue 32, 31.12.2026): Widder, Nautil, Kestrel and Helix keep the form they were approved with, but what is
# painted on them is bolted on now, sheet by sheet, and tears off like the bodywork of block B (podShell.ts). The solids stay where they were in bauart.py,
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
        hose([P_(s * 61, 0.965, 3.10), P_(s * 60, 1.000, 2.98), P_(s * 60, 1.000, 2.84), P_(s * 56, 0.970, 2.74)], 0.024)
        pipe([P_(s * 148, 0.965, 2.50), P_(s * 148, 1.010, 2.66), P_(s * 146, 1.010, 2.92), P_(s * 148, 0.965, 3.10)], 0.022, 'dark', 'own', [(1, 0.2), (1, 0.8)])
        loom([P_(s * 24, 0.950, 2.49), P_(s * 25, 0.985, 2.66), P_(s * 24, 0.985, 2.94), P_(s * 25, 0.950, 3.11)], 5, 0.0075, 60 + s)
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


# ================================================================ which sheets there are
MUSTER = {
    widder_motor: ['widder_' + n for n in ('kragendach', 'kragen1', 'kragen2', 'kragenboden', 'rohr1', 'rohr2', 'rohr3', 'rohr4', 'rohr5', 'schuerze1', 'schuerze2')],
    nautil_motor: ['nautil_' + n for n in ('gesicht1', 'gesicht2', 'guertel', 'bauch', 'haube1', 'haube2', 'mantel1', 'mantel2', 'rohrblech1', 'rohrblech2', 'rohrblech3')],
    kestrel_motor: ['kestrel_' + n for n in ('nasedach', 'nase1', 'nase2', 'naseboden', 'schulterdach', 'schulter1', 'schulter2', 'schulterboden', 'ruecken')],
    helix_motor: ['helix_' + n for n in ('binde1', 'binde2', 'binde3', 'binde4', 'binde5', 'binde6', 'schild1', 'schild2', 'maul1', 'maul2')],
}
M_PARTS = {n: allein(f, n) for f, names in MUSTER.items() for n in names}
# triangles of the coarse step for a Gegner below „Ultra"
M_FAR = {n: 90 if 'rohr' in n or 'maul' in n else 120 for n in M_PARTS}
