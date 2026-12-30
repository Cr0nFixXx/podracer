# Block A of the roll-out (plan step 3ZC, issue 32, 29.12.2026): four more engines, each a machine of its own. Own designs, the form follows from the way of
# the air and of the forces. Runs in the namespace of triebwerk.py, after bauart.py.
#
#   Cinder CX-32   a stepped pressure case, bare burner in a truss, five shields hinged behind that open into the wind
#   Aurora XR-7    bypass engine: a slim core lies in a duct that is only half there, long blades like the air brakes of a glider
#   Gabbro TB-4    boring machine: cutter head, two gear stages, a cast gear block, eight thrust jacks, six pipes to six exhausts
#   Ironclad M-4   cast pressure vessels held by tie rods, armour only in front, two exhausts on top of each other. Four engines: half the triangles each


def sleeve(rings, key, alloy='own', bev=0.0):
    """thick wall through rings with the same number of corners, the last one meets the first"""
    c, m = len(rings[0]), len(rings)
    return put(raw([p for r in rings for p in r], [(k * c + i, k * c + (i + 1) % c, (k + 1) % m * c + (i + 1) % c, (k + 1) % m * c + i) for k in range(m) for i in range(c)]), key, alloy, bev if Q else 0)


def circle(r, z, c, lean=0.0):
    """ring of points; with `lean` its crown leads"""
    return [(sin(i / c * TAU) * r, cos(i / c * TAU) * r, z + lean * cos(i / c * TAU)) for i in range(c)]


def eight(r, c, k=0.0):
    """octagon with round corners (`k` = share of the circle in it), as `c` points round the axis"""
    out = []
    for i in range(c):
        a = i / c * TAU + 1e-4
        q = (a + TAU / 16) % (TAU / 8) - TAU / 16
        f = cos(TAU / 16) / cos(TAU / 16 - abs(q)) if False else 1 / cos(q) * cos(TAU / 16)
        out.append((sin(a) * r * (f * (1 - k) + k), cos(a) * r * (f * (1 - k) + k)))
    return out


def sheet_(r, st, th):
    """flap bent like the case under it: stations (z, width, height of its crown)"""
    k = by(3, 8, 12)
    def row(z, w, d):
        A = [(i / k - 0.5) * w / r for i in range(k + 1)]
        return [(sin(a) * r, cos(a) * r - r + d, z) for a in A] + [(sin(a) * (r - th), cos(a) * (r - th) - r + d, z) for a in reversed(A)]
    return loft([row(*s) for s in st])


def under(r, w, z0, z1, th, ribs, cross, eyes, knuckles=7, h=0.042):
    """what an open flap shows: hat ribs along, bent ribs across, knuckles on the hinge, a bracket for every ram"""
    sag = lambda x: r - math.sqrt(max(0.0, r * r - x * x))
    for x in ribs:
        put(box(0.030, h, abs(z1 - z0) * 0.90, T(x, -th - h * 0.42 - sag(x), (z0 + z1) / 2), (0.7, 1)), 'steel', 'graphite')
    n, half = by(2, cross, cross), math.degrees(w * 0.45 / r)
    for i in range(n):
        z = z0 + (z1 - z0) * (0.10 + 0.80 * i / (n - 1))
        put(arc(r - th + 0.002, -half, half, z - 0.011, z + 0.011, h * 0.72, T(0, -r, 0), by(2, 5, 8)), 'steel', 'graphite')
    k = by(3, knuckles, knuckles)
    for i in range(k):
        x = w * ((i + 0.5) / k - 0.5) * 0.94
        put(rod(0.023, w / k * 0.86, T(x, -0.014 - sag(x), 0) @ TOX, by(6, 10, 16)), 'steel' if i % 2 else 'dark', 'titan' if i % 2 else 'graphite')
    for x, z in eyes:
        for d in (-0.026, 0.026):
            put(box(0.011, 0.080, 0.085, T(x + d, -th - 0.030 - sag(x), z)), 'steel', 'titan')
        bar((x - 0.040, -th - 0.045 - sag(x), z), (x + 0.040, -th - 0.045 - sag(x), z), 0.011, 'chrome', 'polished', 6)


# ================================================================ Cinder CX-32
C_STEPS = ((2.24, 1.76, 0.985), (1.70, 1.26, 0.900), (1.20, 0.78, 0.815), (0.72, 0.28, 0.735))
C_FLAPS = (36, 90, 144, 216, 324)   # the shields, also in podCells3.ts


def cinder_motor():
    """Collar in five castings, a pressure case that steps down four times, the hinge frame of the shields, a burner that lies bare in a truss, a stern with
    corrugated heat shield."""
    c, f = by(18, 44, 72), by(14, 36, 60)
    put(lathe([(1.050, 2.60), (1.056, 3.06), (1.080, 3.24), (1.125, 3.315), (1.185, 3.320), (1.250, 3.25), (1.275, 3.12), (1.275, 3.03), (1.150, 3.03), (1.150, 2.60)], c, None, True), 'steel', 'graphite', 0.006 if Q else 0)
    ring(1.118, 1.170, 3.308, 3.332, 'steel', 'polished', c, 0.006)
    for i in range(5):
        a = 18 + 72 * i
        shell(a - 33, a + 33, 1.292, 2.58, 3.05, 'hull' if i % 2 == 0 else 'hull2', 0.045, 1.286, 0.15)
        shell(a - 31, a + 31, 1.314, 2.66, 2.94,   # (wide enough for the signs of both engines: they share this body, the signs are mirrored)
              'hull2' if i % 2 == 0 else 'hull', 0.016, 1.310, 0)
        put(box(0.100, 0.085, 0.50, S_(a + 36) @ T(0, 1.262, 2.80), (0.7, 0.94)), 'steel', 'graphite', 0.010 if Q else 0)
        for z in (2.64, 2.80, 2.96) if Q else ():
            bolt(S_(a + 36) @ T(0, 1.304, z) @ TOY, 0.017, 0.013, 'chrome', 'polished')
    for i in range(5):   # each casting reaches over the lip with a ramp, the edge between them stays free
        a = 18 + 72 * i
        put(loft([[P_(a + math.degrees(x / r), r, z) for x, r in ((-w, q), (w, q), (w, q + t), (-w, q + t))] for z, w, q, t in ((2.98, 0.42, 1.270, 0.070), (3.20, 0.40, 1.262, 0.086), (3.40, 0.31, 1.205, 0.084), (3.53, 0.20, 1.135, 0.052), (3.57, 0.16, 1.105, 0.022))]), 'hull2' if i % 2 == 0 else 'hull', bev=0.010 if Q else 0)
        put(loft([[P_(a + math.degrees(x / r), r, z) for x, r in ((-w, q), (w, q), (w, q + t), (-w, q + t))] for z, w, q, t in ((3.10, 0.10, 1.340, 0.026), (3.34, 0.085, 1.306, 0.030), (3.52, 0.060, 1.176, 0.026))]), 'steel', 'graphite', 0.006 if Q else 0)
        for x in (-0.31, 0.31) if Q else ():
            bolt(S_(a) @ T(x, 1.346 - x * x * 0.42, 3.12) @ TOY, 0.017, 0.013, 'chrome', 'polished')
    for i in range(10):   # swept guide vanes in the mouth, they give the fan its swirl
        a = i * 36
        put(loft([[P_(a + d, r, 3.02 + z) + S_(a + d) @ Vector((x, 0, 0)) for x, z in ((0, 0.115), (h, 0.03), (h * 0.7, -0.08), (0, -0.13), (-h * 0.7, -0.08), (-h, 0.03))] for r, h, d in ((0.40, 0.012, 0), (0.62, 0.014, 5), (0.86, 0.018, 12), (1.055, 0.024, 20))]), 'steel', 'graphite', 0.003 if Q else 0)
    ring(0.385, 0.415, 2.90, 3.14, 'steel', 'graphite', f, 0.005)
    comb(1.150, 1.245, 2.470, 2.585, 60, 0, t=0.007, alloy='graphite')
    put(lathe([(0.98, 2.34), (1.200, 2.34), (1.235, 2.38), (1.235, 2.45), (0.98, 2.45)], c, None, True), 'steel', 'graphite', 0.006 if Q else 0)
    for i in range(by(0, 30, 30)):
        bolt(P_and(i * 12 + 6, 1.185, 2.34) @ R('X', math.pi), 0.014, 0.012, 'chrome', 'polished')
    # pressure case: four steps, a bolted joint on each, cast ribs, bleed bosses
    prof = [(0, 2.26), (0.90, 2.26)]
    for z0, z1, r in C_STEPS:
        prof += [(r, z0), (r - 0.014, z1)]
    put(lathe(prof + [(0, 0.26)], c), 'steel', 'titan')
    for k, (z0, z1, r) in enumerate(C_STEPS):
        bolted(r - 0.05, r + 0.066, z1 - 0.030, 0.052, 30 - 3 * k, 'steel', 'graphite' if k % 2 else 'burnt', None, c)
        n = by(8, 24, 30)
        for i in range(n):
            put(box(0.014, 0.046, (z0 - z1) * 0.84, S_((i + 0.5) / n * 360) @ T(0, r + 0.012, (z0 + z1) / 2)), 'steel', 'graphite' if i % 6 else 'titan')
        for i in range(by(0, 5, 5)):
            m = S_(i * 72 + (54, 18, 54, 18)[k]) @ T(0, r + 0.020, (z0 + z1) / 2 + 0.06) @ TOY
            put(lathe([(0, 0), (0.062, 0), (0.062, 0.030), (0.040, 0.036), (0.040, 0.060), (0, 0.060)], by(6, 14, 20), m), 'copper' if k % 2 else 'steel', 'brass' if k % 2 else 'polished')
        ring(r - 0.03, r + 0.022, (z0 + z1) / 2 - 0.012, (z0 + z1) / 2 + 0.012, 'copper' if k == 1 else 'steel', 'own' if k == 1 else 'titan', c, 0.003)
    # hinge frame of the shields, it closes the view as well
    put(lathe([(0.30, 0.02), (1.165, 0.02), (1.205, 0.07), (1.205, 0.24), (1.165, 0.29), (0.30, 0.29)], c, None, True), 'steel', 'graphite', 0.007 if Q else 0)
    for a in C_FLAPS + (270,):   # (270: the outer shield of the left engine, flaps are mirrored, this body is not)
        for d in (-17, 0, 17):
            put(box(0.085, 0.080, 0.120, S_(a + d) @ T(0, 1.190, 0.290)), 'steel', 'titan', 0.007 if Q else 0)
    # burner and turbine lie bare
    put(lathe([(0, 0.06), (0.700, 0.06), (0.735, -0.02), (0.830, -0.10), (0.850, -0.20), (0.845, -0.50), (0.770, -0.64), (0.735, -0.70), (0, -0.70)], c), 'steel', 'burnt')
    put(lathe([(0, -0.68), (0.750, -0.68), (0.790, -0.78), (0.800, -1.16), (0.880, -1.32), (0, -1.34)], c), 'steel', 'own')
    for z, r in ((-0.665, 0.765), (-0.90, 0.798), (-1.04, 0.800), (-1.18, 0.808)):
        ring(r - 0.03, r + 0.030, z - 0.016, z + 0.016, 'steel', 'titan', c, 0.003)
    for d in range(0, 360, 72):
        holes(S_(d), 0.848, (-0.32, -0.43), 60, 9, 0.019)
    put(hoop(0.958, 0.017, T(0, 0, -0.085), c, by(5, 8, 12)), 'copper', 'own')
    n = by(6, 16, 18)
    for i in range(n):   # injectors, a pigtail from the fuel ring to each
        a = (i + 0.5) / n * 360
        put(box(0.080, 0.036, 0.100, S_(a) @ T(0, 0.858, -0.215)), 'steel', 'graphite', 0.004 if Q else 0)
        put(rod(0.020, 0.070, S_(a) @ T(0, 0.900, -0.215) @ TOY, by(5, 9, 14)), 'copper', 'brass')
        pipe([P_(a, 0.930, -0.215), P_(a, 0.965, -0.180), P_(a, 0.958, -0.090)], 0.0135, 'copper', 'own', (), 0.04)
    # truss: five pairs of struts take the thrust past the burner
    for i in range(5):
        a = 36 + 72 * i
        for s in SIDES:
            p, q = P_(a, 1.120, 0.03), P_(a + s * 36, 1.045, -1.33)
            bar(p, q, 0.026, 'steel', 'polished')
            for t in (0.07, 0.93):
                bar(p.lerp(q, t - 0.045), p.lerp(q, t + 0.045), 0.040, 'steel', 'graphite', by(5, 8, 12))
    put(lathe([(0.30, -1.32), (1.060, -1.32), (1.100, -1.37), (1.100, -1.48), (1.050, -1.54), (0.30, -1.54)], c, None, True), 'steel', 'graphite', 0.007 if Q else 0)
    for i in range(by(0, 28, 28)):
        bolt(P_and(i / 28 * 360, 1.062, -1.330), 0.013, 0.012, 'chrome', 'polished')
    # rams between the shields, a painted spine from frame to frame, keel with gear case
    for a in (63, 117, 243, 297):
        ram(P_(a, 1.120, 2.32), P_(a, 1.110, 0.34), 0.052, 0.60)
        put(box(0.120, 0.110, 0.130, S_(a) @ T(0, 1.110, 2.25)), 'steel', 'graphite', 0.008 if Q else 0)
        put(box(0.100, 0.100, 0.100, S_(a) @ T(0, 1.100, 0.38)), 'steel', 'graphite', 0.008 if Q else 0)
    shell(-9.5, 9.5, 1.112, -1.32, 0.02, 'hull', 0.022, 1.140, 0.17)
    shell(-8.5, 8.5, 1.150, 0.30, 2.34, 'hull2', 0.022, 1.205, 0.17)
    shell(262, 278, 1.140, 0.30, 2.34, 'hull', 0.022, 1.200, 0.17)
    put(box(0.36, 0.28, 1.36, T(0, -1.270, 1.02), (1.12, 1)), 'steel', 'graphite', 0.018 if Q else 0)
    for i in range(by(0, 10, 12)):
        put(box(0.33, 0.020, 0.014, T(0, -1.418, 0.48 + i * 1.08 / (by(2, 10, 12) - 1))), 'steel', 'graphite')
    for x, r, z, l in ((-0.09, 0.085, 0.34, -0.34), (0.10, 0.066, 0.34, -0.24), (0.0, 0.100, 1.70, 0.30)):
        put(lathe([(0, 0), (r, 0), (r, l * 0.62), (r * 0.72, l * 0.9), (r * 0.5, l), (0, l)], by(8, 18, 28), T(x, -1.300, z)), 'dark' if x < 0.05 else 'copper', 'graphite' if x < 0.05 else 'brass', 0.004 if Q else 0)
    # stern: painted jackets, corrugated heat shield, the ring the nozzle hangs on
    put(lathe([(0.30, -1.52), (0.985, -1.52), (0.985, -2.36), (0.900, -2.96), (0.860, -3.14), (0.70, -3.14), (0.70, -2.10), (0.30, -1.80)], c, None, True), 'dark', 'burnt')
    for i in range(10):
        a = i * 36 + 18
        shell(a - 17, a + 17, 1.000 if i % 2 else 1.018, -2.34, -1.58, ('hull', 'steel', 'hull2', 'hull', 'steel')[i % 5], 0.018, 1.018 if i % 2 else 1.030, 0.16, ('own', 'titan', 'own', 'own', 'burnt')[i % 5])
    put(lathe([(0.80, -2.42)] + ribbed(0.975, -2.44, -2.90, by(3, 8, 9), 0.024) + [(0.90, -2.92), (0.80, -2.92)], c, None, True), 'steel', 'burnt')
    bolted(0.90, 1.025, -2.395, 0.046, 28, 'steel', 'graphite', None, c)
    bolted(0.82, 0.955, -2.960, 0.046, 28, 'steel', 'titan', None, c)
    ring(0.80, 0.905, -3.12, -3.05, 'steel', 'graphite', c, 0.006)
    for s in SIDES:
        fin(S_(s * 37) @ T(0, 0.985, 0), 0.70, (-1.62, -2.42, -2.18, -2.46), (0.040, 0.016), 'hull2', 0.13)
        put(raw([S_(s * 143) @ Vector(p) for p in [(-0.030, 0.97, -1.62), (0.030, 0.97, -1.62), (0.030, 0.97, -2.42), (-0.030, 0.97, -2.42), (-0.010, 1.26, -2.02), (0.010, 1.26, -2.02), (0.014, 1.26, -2.40), (-0.014, 1.26, -2.40)]], HEXA), 'hull', bev=0.005 if Q else 0)


def cinder_technik():
    """Behind the steps, over the burner and on the stern: electronics, coolers, hoses, open cables, grilles."""
    put(rod(0.99, 0.50, T(0, 0, 2.00), 24), 'ghost')
    put(rod(0.86, 1.50, T(0, 0, 1.10), 24), 'ghost')
    put(rod(1.16, 0.26, T(0, 0, 0.155), 24), 'ghost')
    put(rod(0.82, 1.40, T(0, 0, -0.66), 24), 'ghost')
    put(rod(0.99, 0.90, T(0, 0, -1.95), 24), 'ghost')
    for s in SIDES:
        board(0.28, 0.40, S_(s * 108) @ T(0, 0.880, -0.98), 61 + s)
        for z in (-1.10, -0.86):
            put(box(0.060, 0.090, 0.040, S_(s * 108) @ T(0, 0.838, z), (1, 0.6)), 'steel', 'graphite')
        cooler(0.26, 0.085, 0.42, 26, S_(s * 72) @ T(0, 0.865, -0.94))
        louvre(0.30, 0.42, 10, S_(s * 54) @ T(0, 1.032, -1.94) @ R('X', rad(1)))
        louvre(0.30, 0.42, 10, S_(s * 126) @ T(0, 1.032, -1.94) @ R('X', rad(1)))
        grid(0.26, 0.22, 7, 6, S_(s * 90) @ T(0, 1.330, 2.80))
        junction(S_(s * 24) @ T(0, 1.200, 0.155) @ R('Y', HALF), 0.13, 0.070, 0.18)
        junction(S_(s * 163) @ T(0, 1.100, -1.43) @ R('Y', HALF), 0.11, 0.060, 0.16)
        valve(S_(s * 50) @ T(0, 0.990, -0.62), 0.028)
        loom([P_(s * 13, 1.180, 2.30), P_(s * 14, 1.130, 1.90), P_(s * 14, 1.085, 1.20), P_(s * 15, 1.090, 0.60), P_(s * 18, 1.215, 0.34), P_(s * 20, 1.240, 0.22)], 7, 0.0085, 63 + s)
        loom([P_(s * 24, 1.235, 0.05), P_(s * 27, 1.130, -0.12), P_(s * 34, 0.985, -0.40), P_(s * 52, 0.930, -0.66), P_(s * 72, 0.985, -0.70)], 6, 0.0080, 65 + s)
        loom([P_(s * 104, 0.950, -0.76), P_(s * 112, 1.010, -0.50), P_(s * 134, 1.030, -0.20), P_(s * 150, 1.215, 0.10)], 6, 0.0080, 67 + s)
        loom([P_(s * 108, 0.930, -1.22), P_(s * 110, 1.120, -1.40), P_(s * 108, 1.085, -1.62), P_(s * 107, 1.080, -2.30)], 5, 0.0080, 69 + s)
        hose([P_(s * 72, 0.960, -0.72), P_(s * 72, 1.060, -0.52), P_(s * 80, 1.080, -0.18), P_(s * 82, 1.180, 0.00)], 0.032)
        hose([P_(s * 66, 0.950, -1.18), P_(s * 64, 1.120, -1.36), P_(s * 66, 1.110, -1.56), P_(s * 68, 1.045, -1.72)], 0.028, 'copper', 'own')
        hose([P_(s * 126, 0.900, -0.60), P_(s * 130, 1.020, -0.70), P_(s * 146, 1.020, -0.96), P_(s * 152, 0.890, -1.06)], 0.026, 'steel', 'titan')
        hose([P_(s * 168, 1.180, 0.30), P_(s * 166, 1.000, 0.52), P_(s * 160, 0.980, 1.10), P_(s * 158, 1.060, 1.62)], 0.030)
        for k, a in enumerate((58, 61.5, 118.5, 122)):   # lines beside the rams
            pipe([P_(s * a, 1.080, 2.28), P_(s * a, 1.030, 1.72), P_(s * a, 0.965, 1.20), P_(s * a, 0.950, 0.40)], 0.012 + 0.004 * (k % 2), ('copper', 'dark')[k % 2], 'own', [(0, 0.4), (1, 0.5), (2, 0.5)])
    loom([P_(a, 1.060, -2.52) for a in range(-150, 151, 20)], 5, 0.0080, 71, 0.10)
    board(0.26, 0.34, S_(0) @ T(0, 1.040, -1.98), 73)
    louvre(0.32, 0.60, 14, T(0, -1.415, 1.02) @ R('Z', math.pi))


def cinder_schild():
    """Shield of the ruff. It hangs on its rear edge, the free one looks into the wind: cast plate, a stack of slats, a scraped striking edge."""
    r = 1.20
    put(sheet_(r, ((0.02, 0.70, 0.0), (0.42, 0.84, 0.012), (1.50, 0.98, 0.050), (1.86, 0.86, 0.062), (1.98, 0.62, 0.064)), 0.034), 'hull', bev=0.008 if Q else 0)
    put(sheet_(r + 0.02, ((0.10, 0.50, 0.024), (0.60, 0.62, 0.040), (0.72, 0.56, 0.046)), 0.024), 'hull2', bev=0.006 if Q else 0)
    k = by(4, 8, 8)
    for i in range(k):   # slats, each over the next
        z = 0.82 + i * 0.62 / (k - 1)
        put(arc(r + 0.045, -13.5, 13.5, z - 0.036, z + 0.036, 0.012, T(0, -r + 0.028, 0) @ R('X', rad(-5)), by(2, 6, 10)), 'steel' if i % 4 == 2 else 'hull', 'graphite', 0.003 if Q == 2 else 0)
    for s in SIDES:
        put(box(0.050, 0.030, 0.80, T(s * 0.335, 0.004, 1.13) @ R('Z', -s * rad(16))), 'hull2', bev=0.005 if Q else 0)
    put(sheet_(r + 0.006, ((1.84, 0.88, 0.068), (1.975, 0.64, 0.070), (2.005, 0.60, 0.066)), 0.048), 'steel', 'polished', 0.006 if Q else 0)
    under(r, 0.84, 0.06, 1.86, 0.034, (-0.28, 0.0, 0.28), 6, ((-0.16, 0.98), (0.16, 0.98)))
    if Q:
        for z in (0.10, 0.34, 0.62, 1.52, 1.74):
            for s in SIDES:
                bolt(T(s * (0.30 + 0.08 * min(1, z)), -0.030 + 0.03 * z, z) @ R('Z', -s * rad(15)) @ TOY, 0.013, 0.009)


def cinder_lenk():
    """Steering flap on the flank of the stern: a split plate with a slot down its middle."""
    r = 1.05
    for s in SIDES:
        put(loft([[(s * x, math.sqrt(r * r - x * x) - r + d, -z) for x, d in ((0.030, 0), (w * 0.5, 0), (w, 0), (w, -0.026), (w * 0.5, -0.026), (0.030, -0.026))] for z, w in ((0.0, 0.29), (0.20, 0.33), (0.70, 0.28), (0.84, 0.18))]), 'hull2' if s > 0 else 'hull', bev=0.004 if Q else 0)
    for i in range(by(2, 5, 5)):
        put(box(0.40, 0.018, 0.034, T(0, 0.004, -0.16 - i * 0.13) @ R('X', rad(-22))), 'steel', 'graphite')
    under(r, 0.56, -0.05, -0.78, 0.026, (-0.17, 0.17), 4, ((0.0, -0.42),), 5, 0.034)


def cinder_ruder():
    rudder_blade(0.72, 0.40, 0.25, 'hull', 0.030, 0.07)


# ================================================================ Aurora XR-7
A_CORE = ((1.62, 0.700), (1.30, 0.610), (0.10, 0.575), (-0.10, 0.590), (-0.34, 0.665), (-0.92, 0.665), (-1.14, 0.590), (-1.90, 0.560), (-2.20, 0.640))


def aurora_motor():
    """A long nacelle with a slanted lip, behind it the duct opens on both flanks: only its back, its keel and four longerons go on, the slim core lies in the
    air between them. Stern in long sheets, two nozzles inside each other."""
    c, f = by(20, 48, 80), by(14, 36, 60)
    lip = 0.20
    sleeve([circle(0.925, 4.05, c), circle(0.918, 4.28, c, lip * 0.9), circle(0.935, 4.40, c, lip), circle(0.965, 4.445, c, lip), circle(1.000, 4.40, c, lip), circle(1.022, 4.26, c, lip * 0.9), circle(1.030, 4.13, c, lip * 0.5), circle(0.99, 4.05, c)], 'steel', 'graphite')
    sleeve([circle(0.950, 4.425, c, lip), circle(0.965, 4.462, c, lip), circle(0.985, 4.430, c, lip), circle(0.966, 4.410, c, lip)], 'steel', 'polished')
    for i in range(by(0, 36, 40)):   # rivets of the de-icing band
        a = i / by(1, 36, 40) * 360
        stud(S_(a) @ T(0, 1.029, 4.17 + lip * 0.55 * cos(rad(a))), 0.0085)
    for a in (45, 135, 225, 315):   # swept struts carry the front bearing
        put(loft([[P_(a + d, r, 3.40 + z) + S_(a + d) @ Vector((x, 0, 0)) for x, z in ((0, 0.13), (h, 0.03), (h * 0.7, -0.08), (0, -0.14), (-h * 0.7, -0.08), (-h, 0.03))] for r, h, d in ((0.30, 0.013, 0), (0.62, 0.016, 7), (0.925, 0.024, 16))]), 'steel', 'graphite', 0.003 if Q else 0)
    put(lathe([(0.915, 1.66), (0.935, 4.08), (0.98, 4.08), (0.99, 1.66)], c, None, True), 'steel', 'graphite')
    rad_ = lambda z: 1.128 - 0.0135 * max(0, z - 1.6) ** 2 if z > 1.6 else 1.128
    for j, (z0, z1) in enumerate(((3.30, 4.09), (2.42, 3.28), (1.72, 2.40))):
        for i, a in enumerate((45, 135, 225, 315)):
            key = 'hull2' if (j == 0 and i in (0, 3)) or (j == 2 and i in (1, 2)) else 'hull'
            shell(a - 38.5, a + 38.5, rad_(z0), z0, z1, key, 0.026, rad_(z1), 0.17)
    for a in (0, 90, 180, 270):   # channels between the quarters: conduits under clamps
        put(box(0.215, 0.024, 2.36, S_(a) @ T(0, 1.035, 2.90)), 'dark', 'graphite')
        for x, r, key, al in ((-0.070, 0.017, 'copper', 'own'), (-0.024, 0.014, 'steel', 'polished'), (0.022, 0.018, 'dark', 'own'), (0.068, 0.013, 'copper', 'brass')):
            pipe([S_(a) @ Vector((x, 1.070, 1.74)), S_(a) @ Vector((x, 1.066, 2.9)), S_(a) @ Vector((x, 1.030, 4.02))], r, key, al)
        for i in range(by(2, 6, 7)):
            put(box(0.205, 0.022, 0.034, S_(a) @ T(0, 1.094 - 0.010 * i, 1.90 + i * 1.95 / (by(2, 6, 7) - 1))), 'steel', 'graphite', 0.003 if Q else 0)
    for z in (1.66, -2.28):
        put(lathe([(0.96, z - 0.05), (1.125, z - 0.05), (1.150, z - 0.02), (1.150, z + 0.02), (1.125, z + 0.05), (0.96, z + 0.05)], c, None, True), 'steel', 'graphite', 0.005 if Q else 0)
        for i in range(by(0, 32, 36)):
            bolt(P_and(i / by(1, 32, 36) * 360, 1.095, z - 0.05) @ R('X', math.pi), 0.011, 0.010, 'chrome', 'polished')
    # core: fan case, ribbed compressor, burner, turbine; it closes the view
    put(lathe([(0, 1.64)] + [(r, z) for z, r in A_CORE] + [(0, -2.22)], c), 'steel', 'titan')
    put(lathe([(0.50, 1.70), (0.945, 1.70), (0.945, 1.60), (0.720, 1.52), (0.50, 1.52)], c, None, True), 'steel', 'graphite', 0.004 if Q else 0)
    for i in range(by(4, 11, 13)):
        z = 1.22 - i * 1.06 / (by(4, 11, 13) - 1)
        ring(0.55, 0.640 - 0.030 * (1.22 - z), z - 0.010, z + 0.010, 'steel', 'graphite' if i % 3 else 'polished', c, 0.002)
    for i in range(by(0, 16, 20)):
        put(box(0.012, 0.030, 1.08, S_(i / by(1, 16, 20) * 360) @ T(0, 0.606, 0.68) @ R('X', rad(1.5))), 'steel', 'graphite')
    put(lathe([(0.40, -0.16), (0.640, -0.18), (0.694, -0.32), (0.694, -0.92), (0.640, -1.04), (0.40, -1.06)], c, None, True), 'steel', 'burnt', 0.005 if Q else 0)
    for z, r in ((-0.12, 0.60), (-1.10, 0.61), (-2.14, 0.62)):
        bolted(r - 0.04, r + 0.065, z, 0.040, 26, 'steel', 'graphite', None, c)
    for z in (-1.26, -1.40, -1.54, -1.68, -1.82):
        ring(0.54, 0.606, z - 0.012, z + 0.012, 'steel', 'burnt', c, 0.002)
    for d in range(0, 360, 60):
        holes(S_(d), 0.692, (-0.52, -0.64, -0.76), 48, 7, 0.016)
    put(hoop(0.768, 0.014, T(0, 0, -0.24), c, by(5, 7, 10)), 'copper', 'own')
    n = by(6, 14, 16)
    for i in range(n):
        a = (i + 0.5) / n * 360
        put(box(0.060, 0.030, 0.085, S_(a) @ T(0, 0.703, -0.36)), 'steel', 'graphite', 0.003 if Q else 0)
        pipe([P_(a, 0.720, -0.36), P_(a, 0.764, -0.33), P_(a, 0.768, -0.24)], 0.0135, 'copper', 'brass', (), 0.03)
    # what is left of the duct: back, keel, longerons, swept struts from the core to them
    for z0, z1, key in ((0.58, 1.60, 'hull'), (-0.86, 0.56, 'hull2'), (-2.22, -0.88, 'hull')):
        shell(-46, 46, 1.118, z0, z1, key, 0.026, 1.128, 0.18)
    shell(142, 218, 1.112, -2.22, 0.00, 'hull', 0.026, 1.124, 0.18)
    shell(142, 218, 1.124, 0.02, 1.60, 'hull2', 0.026, 1.128, 0.18)
    for a in (50, 138, 222, 310):
        put(loft([[P_(a, 1.075, z) + S_(a) @ Vector((x, y, 0)) for x, y in ((-0.032, -0.050), (0.032, -0.050), (0.032, 0.042), (-0.032, 0.042))] for z in (1.62, -2.24)]), 'steel', 'graphite', 0.005 if Q else 0, cut=[rod(0.026, 0.5, S_(a) @ T(0, 1.066, z) @ TOX, by(6, 10, 16)) for z in (1.3, 1.05, 0.8, 0.55, 0.3, 0.05, -0.2, -0.45, -0.7, -0.95, -1.2, -1.45, -1.7, -1.95)] if Q else ())
    for z, r0 in ((1.30, 0.60), (0.02, 0.57), (-1.98, 0.57)):
        for a in (50, 138, 222, 310):
            put(loft([[P_(a, r, z + d) + S_(a) @ Vector((x, 0, 0)) for x, d in ((0, 0.12), (h, 0.03), (h * 0.7, -0.07), (0, -0.13), (-h * 0.7, -0.07), (-h, 0.03))] for r, h, d in ((r0, 0.016, 0), (1.05, 0.022, 0))]), 'steel', 'polished', 0.003 if Q else 0)
    for s in SIDES:   # root of the wing: a cast saddle on three spars that stand on the core
        for z in (-0.78, 0.02, 0.82):
            put(loft([[(s * x, -0.045 + y, z + d) for y, d in ((-h, -0.055), (h, -0.055), (h, 0.055), (-h, 0.055))] for x, h in ((0.54, 0.085), (0.80, 0.055), (1.06, 0.080))]), 'steel', 'graphite', 0.007 if Q else 0, cut=[rod(0.030, 0.6, T(s * x, -0.045, z)) for x in (0.72, 0.84, 0.95)] if Q else ())
        put(box(0.085, 0.190, 3.86, T(s * 1.062, -0.085, -0.31)), 'steel', 'graphite', 0.010 if Q else 0)
        put(box(0.120, 0.022, 3.86, T(s * 1.062, 0.018, -0.31)), 'steel', 'titan', 0.004 if Q else 0)
        for i in range(by(0, 15, 15)):
            bolt(T(s * 1.062, 0.029, -2.10 + i * 0.255) @ TOY, 0.013, 0.010, 'chrome', 'polished')
        put(lathe([(0, 0.62), (0.045, 0.60), (0.082, 0.50), (0.082, -0.50), (0.045, -0.60), (0, -0.62)], by(8, 18, 28), P_and(s * 124, 0.850, 0.55)), 'steel', 'own')
        for z in (0.20, 0.90):
            ring(0.078, 0.094, -0.014, 0.014, 'dark', 'graphite', by(8, 18, 28), 0, P_and(s * 124, 0.850, z))
        put(lathe([(0, 0.36), (0.045, 0.34), (0.072, 0.26), (0.072, -0.26), (0.045, -0.34), (0, -0.36)], by(8, 18, 28), P_and(s * 62, 0.830, -0.50)), 'copper', 'brass')
    # stern: long sheets with bare joints, a comb of cooling slots, the ring of the nozzle
    put(lathe([(0.30, -2.24), (1.060, -2.24), (1.040, -3.10), (0.930, -4.10), (0.890, -4.44), (0.76, -4.44), (0.76, -2.80), (0.30, -2.50)], c, None, True), 'dark', 'burnt')
    for i in range(6):
        a = i * 60
        shell(a - 28.6, a + 28.6, 1.062, -3.22, -2.36, 'hull' if i % 3 else 'hull2', 0.018, 1.092, 0.18)
        shell(a + 1.4, a + 58.6, 0.968, -4.02, -3.36, 'steel' if i % 2 else 'hull2' if i == 2 else 'hull', 0.016, 1.046, 0.18, 'titan' if i % 2 else 'own')
    comb(0.985, 1.070, -3.352, -3.230, 72, 0, t=0.006, alloy='titan')
    bolted(0.86, 0.985, -4.060, 0.044, 32, 'steel', 'graphite', None, c)
    for z in (-4.18, -4.28):
        ring(0.84, 0.935, z - 0.014, z + 0.014, 'steel', 'burnt', c, 0.003)
    ring(0.80, 0.925, -4.42, -4.35, 'steel', 'graphite', c, 0.005)
    for s in SIDES:
        fin(S_(s * 34) @ T(0, 1.000, 0), 0.96, (-2.86, -3.655, -3.44, -3.655), (0.032, 0.012), 'hull', 0.11)


def aurora_technik():
    """In the open duct beside the core and on the nacelle: electronics, coolers, long cables, hoses, grilles."""
    put(rod(0.66, 3.80, T(0, 0, -0.30), 24), 'ghost')
    put(rod(1.06, 0.90, T(0, 0, -2.78), 24), 'ghost')
    put(arc(1.10, -46, 46, -2.2, 1.6, 0.03), 'ghost')
    put(arc(1.10, 142, 218, -2.2, 1.6, 0.03), 'ghost')
    for s in SIDES:
        board(0.27, 0.42, S_(s * 72) @ T(0, 0.690, 0.72), 81 + s)
        board(0.24, 0.32, S_(s * 118) @ T(0, 0.665, -1.52), 83 + s)
        cooler(0.24, 0.085, 0.56, 32, S_(s * 100) @ T(0, 0.660, 0.62))
        cooler(0.22, 0.075, 0.36, 22, S_(s * 70) @ T(0, 0.640, -1.52), 'steel', 'titan')
        louvre(0.30, 0.44, 11, S_(s * 60) @ T(0, 1.100, -2.80) @ R('X', rad(2)))
        louvre(0.34, 0.40, 10, S_(s * 128) @ T(0, 1.120, 2.05))
        louvre(0.26, 0.50, 12, S_(s * 24) @ T(0, 1.128, -1.55))
        grid(0.24, 0.30, 7, 9, S_(s * 116) @ T(0, 1.100, -2.80) @ R('X', rad(2)))
        junction(S_(s * 86) @ T(0, 0.735, -0.60), 0.13, 0.070, 0.18)
        junction(S_(s * 45) @ T(0, 1.128, 2.06), 0.15, 0.060, 0.20)
        valve(S_(s * 112) @ T(0, 0.800, -0.12), 0.028)
        loom([P_(s * 78, 0.990, 1.58), P_(s * 80, 0.905, 1.40), P_(s * 82, 0.800, 1.10), P_(s * 84, 0.760, 0.40), P_(s * 86, 0.800, -0.30), P_(s * 86, 0.800, -0.48)], 7, 0.0085, 85 + s)
        loom([P_(s * 86, 0.790, -0.72), P_(s * 90, 0.770, -1.00), P_(s * 100, 0.720, -1.30), P_(s * 114, 0.720, -1.34)], 6, 0.0080, 87 + s)
        loom([P_(s * 118, 0.720, -1.70), P_(s * 114, 0.780, -1.90), P_(s * 104, 1.000, -2.14), P_(s * 100, 1.175, -2.28), P_(s * 100, 1.125, -2.46), P_(s * 100, 1.110, -3.10)], 5, 0.0080, 89 + s)
        loom([P_(s * 72, 0.760, 0.46), P_(s * 68, 0.830, 0.24), P_(s * 60, 0.870, 0.02), P_(s * 56, 0.850, -0.16)], 5, 0.0075, 91 + s)
        hose([P_(s * 100, 0.735, 0.94), P_(s * 102, 0.830, 1.12), P_(s * 108, 0.900, 1.34), P_(s * 108, 0.960, 1.56)], 0.032)
        hose([P_(s * 100, 0.720, 0.30), P_(s * 104, 0.830, 0.16), P_(s * 110, 0.840, 0.02)], 0.028, 'copper', 'own')
        hose([P_(s * 70, 0.710, -1.30), P_(s * 66, 0.830, -1.12), P_(s * 62, 0.900, -0.96), P_(s * 62, 0.870, -0.86)], 0.028)
        hose([P_(s * 128, 0.760, -0.42), P_(s * 130, 0.900, -0.54), P_(s * 130, 0.900, -1.10), P_(s * 126, 0.660, -1.24)], 0.030, 'steel', 'titan')
        for k, a in enumerate((92, 95.5, 99)):   # fuel, oil and air along the core
            pipe([P_(s * a, 0.940, 1.56), P_(s * a, 0.790, 1.22), P_(s * a, 0.770, 0.92), P_(s * (a + 26), 0.700, 0.10), P_(s * (a + 26), 0.760, -0.90), P_(s * (a + 20), 0.690, -2.05)], 0.013 + 0.003 * k, ('copper', 'dark', 'steel')[k], ('own', 'own', 'titan')[k], [(0, 0.6), (2, 0.4), (3, 0.5), (4, 0.5)])
    board(0.30, 0.44, S_(0) @ T(0, 1.090, -2.86), 93)
    loom([P_(a, 1.020, -4.14) for a in range(-150, 151, 20)], 4, 0.0075, 95, 0.10)


def aurora_klinge():
    """Air brake like on a glider: a long narrow blade, two rows of oval holes, its free end a comb."""
    r, l = 1.11, 2.30
    cut = [box(0.075, 0.5, 0.150, T(x, 0, -z)) for x in (-0.150, 0.0, 0.150) for z in by((0.6, 1.2, 1.7), (0.30, 0.52, 0.74, 0.96, 1.18, 1.40, 1.62, 1.84), (0.30, 0.52, 0.74, 0.96, 1.18, 1.40, 1.62, 1.84))]
    for m in cut if Q == 2 else ():
        m.modifiers.new('round', 'BEVEL').width = 0.03
    put(sheet_(r, ((0.0, 0.50, 0.0), (-0.25, 0.54, 0.0), (-2.00, 0.48, -0.036), (-2.12, 0.45, -0.040)), 0.020), 'hull', bev=0.004 if Q else 0, cut=cut)
    put(sheet_(r + 0.004, ((-0.05, 0.48, 0.006), (-0.17, 0.50, 0.006)), 0.012), 'hull2')
    n = by(5, 12, 12)
    for i in range(n):   # comb: air goes through it, the blade does not flutter
        x = 0.45 * ((i + 0.5) / n - 0.5)
        put(box(by(0.034, 0.020, 0.020), 0.022, 0.26, T(x, -0.050 - x * x * 0.45, -2.20) @ R('X', rad(1)), (0.8, 0.96)), 'steel', 'polished', 0.003 if Q == 2 else 0)
    put(box(0.46, 0.026, 0.030, T(0, -0.064, -2.115)), 'steel', 'graphite', 0.004 if Q else 0)
    under(r, 0.48, -0.06, -2.05, 0.020, (-0.075, 0.075), 9, ((0.0, -0.92),), 5, 0.036)


def aurora_lenk():
    """Steering flap behind the wing: a thin leaf with a raised spine."""
    r = 1.09
    put(sheet_(r, ((0.0, 0.44, 0.0), (-0.20, 0.50, 0.0), (-0.74, 0.40, -0.030), (-0.90, 0.24, -0.040)), 0.020), 'hull2', bev=0.004 if Q else 0)
    put(sheet_(r + 0.01, ((-0.06, 0.07, 0.014), (-0.80, 0.05, -0.020)), 0.016), 'hull', bev=0.003 if Q else 0)
    for s in SIDES:
        for i in range(by(2, 5, 5)):
            put(box(0.100, 0.012, 0.026, T(s * 0.115, 0.002 - 0.006 * i, -0.20 - i * 0.105) @ R('X', rad(-20))), 'dark', 'graphite')
    under(r, 0.42, -0.05, -0.82, 0.020, (-0.14, 0.14), 4, ((0.0, -0.44),), 5, 0.030)


def aurora_ruder():
    rudder_blade(0.96, 0.34, 0.20, 'hull2', 0.024, 0.16)


# ================================================================ Gabbro TB-4
def cutter(m, r):
    """disc cutter in its saddle, the edge stands proud"""
    put(lathe([(r * 0.40, -0.050), (r * 0.74, -0.044), (r * 0.80, -0.026), (r, 0), (r * 0.80, 0.026), (r * 0.74, 0.044), (r * 0.40, 0.050)], by(9, 20, 32), m @ TOX, True), 'steel', 'polished')
    put(rod(r * 0.44, 0.190, m @ TOX, by(6, 12, 18)), 'dark', 'graphite')
    if Q:
        for d in SIDES:
            put(rod(r * 0.24, 0.030, m @ T(d * 0.102, 0, 0) @ TOX, 6), 'chrome', 'polished')


def gabbro_kopf():
    """Cutter head: six cast spokes with three discs each, a bolted hub, scrapers on the rim. The air goes in between the spokes."""
    for i in range(6):
        a = 30 + 60 * i
        M = S_(a) @ T(0, 0.80, 3.66) @ R('X', rad(-8))
        put(box(0.27, 0.96, 0.22, M, (0.82, 0.90)), 'hull' if i % 2 else 'hull2', bev=0.016 if Q else 0)
        for d in SIDES:
            put(box(0.034, 0.92, 0.30, M @ T(d * 0.140, 0, 0.012)), 'steel', 'iron', 0.006 if Q else 0)
        for k, y in enumerate((-0.28, 0.03, 0.33)):
            if k != 1 or not COARSE:
                cutter(M @ T(0.030 if k == 1 else -0.030, y, 0.135), 0.122)
        for y in (-0.43, -0.12, 0.18, 0.45) if Q else ():
            for d in SIDES:
                bolt(M @ T(d * 0.088, y, 0.110), 0.017, 0.014, 'chrome', 'polished')
    put(lathe([(0, 3.92), (0.17, 3.92), (0.33, 3.86), (0.40, 3.76), (0.42, 3.50), (0.36, 3.42), (0, 3.42)], by(12, 30, 44)), 'steel', 'iron', 0.010 if Q else 0)
    for i in range(by(0, 12, 12)):
        bolt(P_and(i * 30, 0.300, 3.875), 0.022, 0.018, 'chrome', 'polished')
    for i in range(3):
        cutter(S_(i * 120) @ T(0, 0.120, 3.935), 0.075)


def gabbro_motor():
    """Shield ring, two gear stages with their planets, a cast gear block, eight thrust jacks round it, six fat pipes into the stern."""
    c = by(24, 48, 80)
    flat = lambda r, k=0.12: eight(r * 1.05, c, k)
    disc = lambda r: [(sin(i / c * TAU + 1e-4) * r, cos(i / c * TAU + 1e-4) * r) for i in range(c)]
    # shield: octagon outside, round inside, cast segments on its faces
    put(frame(flat(1.42), disc(1.215), 2.66, 3.52), 'steel', 'iron', 0.016 if Q else 0)
    put(frame(flat(1.46), disc(1.24), 3.38, 3.60), 'steel', 'graphite', 0.018 if Q else 0)
    for i in range(0 if COARSE else by(12, 24, 24)):   # scrapers
        put(box(0.150, 0.130, 0.180, S_((i + 0.5) / by(12, 24, 24) * 360) @ T(0, 1.340, 3.640) @ R('X', rad(-22)), (0.8, 0.7)), 'steel', 'burnt', 0.012 if Q else 0)
    for i in range(8):
        a = i * 45
        put(box(0.96, 0.060, 0.60, S_(a) @ T(0, 1.392, 3.03), (0.93, 0.92)), 'hull' if i % 2 else 'hull2', bev=0.014 if Q else 0)
        if i % 4 != 2:
            put(box(0.46, 0.040, 0.30, S_(a) @ T(0, 1.432, 3.03), (0.9, 0.9)), 'hull2' if i % 2 else 'steel', 'own' if i % 2 else 'iron', 0.010 if Q else 0)
        for x in (-0.41, 0.41) if Q else ():
            for z in (2.80, 3.03, 3.26):
                bolt(S_(a) @ T(x, 1.420, z) @ TOY, 0.020, 0.015, 'chrome', 'polished')
    # gear stages: toothed rings, five planets in their housings between them
    for z0, z1, r, teeth in ((2.60, 2.18, 1.150, 56), (1.94, 1.58, 1.010, 48)):
        put(lathe([(0.30, z0), (r, z0), (r, z1), (0.30, z1)], c, None, True), 'steel', 'graphite', 0.006 if Q else 0)
        k = teeth // 4 if COARSE else by(teeth // 2, teeth, teeth)
        for i in range(k):
            put(box(TAU * r / k * 0.56, 0.085, (z0 - z1) * 0.88, S_(i / k * 360) @ T(0, r + 0.034, (z0 + z1) / 2), (0.56, 1)), 'steel', 'polished' if teeth > 50 else 'titan')
    put(lathe([(0, 2.24), (1.020, 2.20), (1.045, 2.12), (1.045, 2.00), (1.000, 1.92), (0, 1.90)], c), 'steel', 'iron')
    put(lathe([(0, 1.62), (0.920, 1.60), (0.960, 1.50), (0.960, 1.30), (0.900, 1.20), (0, 1.18)], c), 'steel', 'iron')
    for i in range(5):
        a = 36 + i * 72
        M = P_and(a, 0.830, 1.40)
        put(lathe([(0, 0.24), (0.120, 0.24), (0.235, 0.20), (0.260, 0.14), (0.260, -0.34), (0, -0.34)], by(12, 28, 42), M), 'steel', 'graphite', 0.007 if Q else 0)
        bolted(0.225, 0.305, -0.12, 0.050, 12, 'steel', 'titan', M, by(12, 28, 42))
        put(lathe([(0, 0.29), (0.070, 0.285), (0.090, 0.25), (0.090, 0.22), (0, 0.22)], by(8, 16, 24), M), 'copper', 'brass')
    # gear block: a casting with ribs, covers and a sight glass; painted shoulders
    put(prism(eight(1.10, 8 * by(1, 3, 5), 0.0), -0.62, 1.22), 'steel', 'iron', 0.022 if Q else 0)
    for i in range(8):
        a = i * 45
        for x in (-0.30, 0.0, 0.30) if i % 2 else (-0.33, 0.33):
            put(box(0.050, 0.075, 1.66, S_(a) @ T(x, 1.030, 0.30)), 'steel', 'graphite', 0.007 if Q else 0)
        for z in () if COARSE else (-0.40, 0.30, 1.00):
            put(box(0.80, 0.060, 0.050, S_(a) @ T(0, 1.022, z)), 'steel', 'graphite', 0.007 if Q else 0)
    for a in (0, 180):
        put(box(0.74, 0.050, 1.10, S_(a) @ T(0, 1.090, 0.34), (0.95, 0.96)), 'hull2', bev=0.012 if Q else 0)
        for x in (-0.30, 0.30) if Q else ():
            for i in range(6):
                bolt(S_(a) @ T(x, 1.112, -0.12 + i * 0.184) @ TOY, 0.015, 0.012, 'chrome', 'polished')
    # thrust jacks from the shield to the rear frame
    for i in range(8):
        a = 22.5 + 45 * i
        p, q = P_(a, 1.330, 2.64), P_(a, 1.300, -1.50)
        for z in (2.56, -1.46):
            put(box(0.200, 0.170, 0.170, S_(a) @ T(0, 1.315, z)), 'steel', 'graphite', 0.012 if Q else 0)
        bar(p.lerp(q, 0.03), p.lerp(q, 0.58), 0.075, 'steel' if i % 2 else 'dark', 'own' if i % 2 else 'graphite', by(8, 16, 26))
        bar(p.lerp(q, 0.56), p.lerp(q, 0.97), 0.042, 'chrome', 'polished', by(6, 14, 22))
        for t in (0.06, 0.30, 0.56):
            band(p.lerp(q, t), q - p, 0.076, 0.050, 'steel', 'titan')
        pipe([p.lerp(q, 0.08) + S_(a) @ Vector((0.09, 0.02, 0)), p.lerp(q, 0.12) + S_(a) @ Vector((0.12, 0.05, 0)), p.lerp(q, 0.48) + S_(a) @ Vector((0.12, 0.05, 0)), p.lerp(q, 0.54) + S_(a) @ Vector((0.09, 0.02, 0))], 0.014, 'copper', 'own', [(1, 0.3), (1, 0.7)])
    # six pipes from the block to the six exhausts
    put(lathe([(0, -0.58), (0.86, -0.58), (0.90, -0.66), (0.62, -1.02), (0.50, -1.60), (0, -1.60)], c), 'steel', 'burnt')
    for i in range(6):
        a = 60 * i
        P = [P_(a, 0.640, -0.56), P_(a, 0.720, -0.82), P_(a, 0.900, -1.14), P_(a, 0.860, -1.62)]
        pipe(P, 0.235, 'steel', 'burnt' if i % 2 else 'titan', (), 0.28, by(9, 20, 30))
        for j, t in ((0, 0.7), (1, 0.5), (2, 0.45)):
            m = at(P[j].lerp(P[j + 1], t), P[j + 1] - P[j])
            ring(0.225, 0.268, -0.020, 0.020, 'steel', 'graphite', by(9, 20, 30), 0.004, m)
    # rear frame and stern: louvred cheeks on an octagon, thrust plate behind
    put(frame(flat(1.36), disc(0.40), -1.74, -1.54), 'steel', 'iron', 0.014 if Q else 0)
    put(frame(flat(1.22), disc(1.02), -3.92, -1.72), 'dark', 'burnt')
    for z in (-2.80, -3.86):
        put(frame(flat(1.285), disc(1.04), z - 0.045, z + 0.045), 'steel', 'graphite', 0.010 if Q else 0)
    for i in range(8):
        a = i * 45
        put(box(0.80, 0.040, 0.92, S_(a) @ T(0, 1.205, -2.28), (0.95, 0.96)), 'hull' if i % 2 else 'hull2', bev=0.010 if Q else 0)
        put(box(0.80, 0.036, 0.90, S_(a) @ T(0, 1.200, -3.34), (0.95, 0.96)), 'steel' if i % 2 else 'hull', 'burnt' if i % 2 else 'own', 0.010 if Q else 0)
        for x in (-0.35, 0.35) if Q else ():
            for z in (-1.92, -2.28, -2.64, -3.00, -3.34, -3.68):
                bolt(S_(a) @ T(x, 1.222, z) @ TOY, 0.015, 0.011, 'steel', 'titan')
    for s in SIDES:
        fin(S_(s * 45) @ T(0, 1.210, 0), 0.60, (-1.94, -2.86, -2.30, -2.88), (0.060, 0.030), 'hull2', 0.18)


def gabbro_technik():
    """Round the gear block and on the stern: electronics, oil coolers, armoured hoses, open cables, grilles."""
    put(rod(1.04, 1.84, T(0, 0, 0.30), 8), 'ghost')
    put(rod(1.02, 1.10, T(0, 0, 1.90), 24), 'ghost')
    put(rod(0.70, 1.10, T(0, 0, -1.10), 24), 'ghost')
    put(rod(1.16, 2.10, T(0, 0, -2.80), 8), 'ghost')
    for s in SIDES:
        board(0.34, 0.46, S_(s * 90) @ T(0, 1.070, 0.72), 101 + s)
        cooler(0.38, 0.100, 0.54, 30, S_(s * 90) @ T(0, 1.075, -0.02))
        cooler(0.32, 0.090, 0.44, 26, S_(s * 135) @ T(0, 1.070, 0.72), 'steel', 'titan')
        louvre(0.56, 0.52, 11, S_(s * 90) @ T(0, 1.224, -2.30))
        louvre(0.56, 0.52, 11, S_(s * 135) @ T(0, 1.224, -2.30))
        louvre(0.54, 0.48, 10, S_(s * 90) @ T(0, 1.218, -3.34))
        grid(0.50, 0.40, 11, 9, S_(s * 45) @ T(0, 1.218, -3.40))
        junction(S_(s * 45) @ T(0, 1.065, 0.76), 0.18, 0.090, 0.24)
        junction(S_(s * 45) @ T(0, 1.065, -0.10), 0.16, 0.080, 0.20)
        valve(S_(s * 45) @ T(0.22, 1.100, 0.30), 0.036)
        loom([P_(s * 45, 1.110, 0.62), P_(s * 48, 1.150, 0.44), P_(s * 48, 1.150, 0.20), P_(s * 45, 1.110, 0.02)], 7, 0.0095, 103 + s)
        loom([P_(s * 45, 1.120, 0.90), P_(s * 48, 1.170, 1.10), P_(s * 54, 1.150, 1.40), P_(s * 54, 1.230, 1.80), P_(s * 54, 1.300, 2.30), P_(s * 54, 1.330, 2.60)], 8, 0.0100, 105 + s)
        loom([P_(s * 80, 1.130, 0.48), P_(s * 74, 1.180, 0.30), P_(s * 72, 1.170, -0.30), P_(s * 72, 1.160, -0.66), P_(s * 72, 1.230, -1.20), P_(s * 72, 1.330, -1.50), P_(s * 72, 1.300, -1.86)], 6, 0.0095, 107 + s)
        hose([P_(s * 96, 1.120, 0.28), P_(s * 104, 1.220, 0.40), P_(s * 116, 1.200, 0.52), P_(s * 122, 1.120, 0.62)], 0.040)
        hose([P_(s * 84, 1.120, -0.32), P_(s * 82, 1.200, -0.56), P_(s * 96, 1.180, -0.90), P_(s * 106, 1.120, -1.10)], 0.040, 'steel', 'titan')
        hose([P_(s * 135, 1.120, 0.46), P_(s * 140, 1.240, 0.24), P_(s * 144, 1.230, -0.44), P_(s * 146, 1.130, -0.84)], 0.036, 'copper', 'own')
        hose([P_(s * 100, 1.130, 0.92), P_(s * 104, 1.230, 1.08), P_(s * 106, 1.150, 1.42), P_(s * 106, 1.060, 1.52)], 0.034)
        for z, r in ((1.10, 0.100), (0.74, 0.085)):   # oil filters on the shoulder of the block
            put(lathe([(0, 0), (r, 0), (r, 0.13), (r * 0.72, 0.17), (r * 0.72, 0.21), (0, 0.21)], by(8, 20, 30), S_(s * 22.5) @ T(0, 1.040, z) @ TOY), 'copper' if z > 1 else 'dark', 'brass' if z > 1 else 'graphite', 0.005 if Q else 0)
    board(0.36, 0.44, S_(0) @ T(0, 1.226, -2.30), 109)
    loom([P_(a, 1.340, -2.80) for a in range(-150, 151, 20)], 6, 0.0095, 111, 0.10)
    louvre(0.56, 0.60, 12, S_(180) @ T(0, 1.112, 0.34))


def gabbro_schaufel():
    """Shovel: a thick cast plate with wear strips and five teeth, as on the bucket of a loader."""
    r, l = 1.75, 1.92
    put(sheet_(r, ((0.0, 0.84, 0.0), (-0.24, 0.92, 0.0), (-1.50, 0.96, 0.0), (-1.76, 0.88, -0.010)), 0.055), 'hull', bev=0.014 if Q else 0)
    for x in (-0.30, 0.0, 0.30):
        put(box(0.130, 0.036, 1.34, T(x, 0.004, -0.86) @ R('Z', -x / r), (0.8, 0.97)), 'hull2' if x else 'steel', 'own' if x else 'iron', 0.010 if Q else 0)
        for z in (0.30, 0.62, 0.94, 1.26) if Q else ():
            bolt(T(x, 0.020 - x * x * 0.29, -z) @ TOY, 0.020, 0.013)
    n = by(3, 5, 5)
    for i in range(n):
        x = 0.80 * ((i + 0.5) / n - 0.5)
        d = -0.038 - x * x * 0.29
        put(box(0.115, 0.080, 0.150, T(x, d + 0.005, -1.76)), 'steel', 'graphite', 0.008 if Q else 0)
        put(raw([(x - 0.048, d - 0.030, -1.80), (x + 0.048, d - 0.030, -1.80), (x + 0.048, d + 0.036, -1.80), (x - 0.048, d + 0.036, -1.80), (x - 0.030, d - 0.018, -1.985), (x + 0.030, d - 0.018, -1.985), (x + 0.030, d - 0.004, -1.985), (x - 0.030, d - 0.004, -1.985)], HEXA), 'steel', 'polished', 0.005 if Q else 0)
    under(r, 0.86, -0.08, -1.66, 0.055, (-0.34, -0.12, 0.12, 0.34), 5, ((-0.24, -0.92), (0.24, -0.92)), 6, 0.070)


def gabbro_lenk():
    """Steering flap: a heavy grate of slats in a cast rim."""
    put(prism([(-0.34, 0), (0.34, 0), (0.36, 0.20), (0.32, 0.80), (0.22, 0.92), (-0.22, 0.92), (-0.32, 0.80), (-0.36, 0.20)], -0.050, 0.0, TOY), 'hull2', bev=0.010 if Q else 0, cut=[box(0.50, 0.5, 0.52, T(0, 0, -0.46))] if Q else ())
    for i in range(by(3, 6, 6)):
        put(box(0.52, 0.016, 0.115, T(0, -0.022, -0.24 - i * 0.44 / (by(3, 6, 6) - 1)) @ R('X', rad(-32))), 'steel', 'graphite', 0.003 if Q else 0)
    under(4.0, 0.62, -0.06, -0.84, 0.050, (-0.29, 0.29), 2, ((-0.29, -0.46), (0.29, -0.46)), 5, 0.050)


def gabbro_ruder():
    rudder_blade(0.60, 0.42, 0.34, 'hull', 0.050, 0.0)


def gabbro_heck():
    """Stern of its gondola: a winch in a cast frame. Drum with the rope on it, toothed wheel and brake at its ends, a hydraulic pack above, lamps and a hook
    below. (Until 29.12.2026 the tub ended in an empty black opening.)"""
    O = Opening(0.66, 0.36, 0.36, 4.5)
    c, n = by(24, 44, 80), by(10, 26, 40)
    put(frame(O.line(-0.024, c), O.line(0.070, c), -0.13, 0.03), 'steel', 'iron', 0.014)
    put(prism(O.line(0.066, c), -0.014, 0.0), 'dark', 'graphite')
    for x, y in ((-0.52, 0.30), (0.52, 0.30), (-0.52, -0.31), (0.52, -0.31), (0.0, 0.345), (0.0, -0.35)) if Q else ():
        bolt(T(x, y, -0.13) @ R('X', math.pi), 0.020, 0.016, 'chrome', 'polished')
    D = lambda x: T(x, -0.050, -0.190) @ TOX
    put(rod(0.108, 0.74, D(0), n), 'steel', 'graphite')
    k = by(7, 21, 27)
    for i in range(k):   # rope, two layers, the upper one ends where it leaves the drum
        x = -0.315 + 0.63 * i / (k - 1)
        put(hoop(0.124, 0.0165, D(x), n, by(4, 6, 9)), 'steel', 'titan' if i % 3 else 'own')
        if i < k * 0.62:
            put(hoop(0.152, 0.0165, D(x + 0.012), n, by(4, 6, 9)), 'steel', 'graphite' if i % 4 == 2 else 'titan')
    for s in SIDES:   # cheeks of the drum in their bearings
        put(lathe([(0, -0.016), (0.196, -0.016), (0.204, -0.008), (0.204, 0.008), (0.196, 0.016), (0, 0.016)], n, D(s * 0.350)), 'steel', 'iron', 0.004 if Q else 0)
        put(lathe([(0, -0.050), (0.066, -0.050), (0.074, -0.030), (0.074, 0.030), (0.050, 0.040), (0.050, 0.052), (0, 0.052)], by(8, 18, 28), D(s * 0.462)), 'dark', 'graphite', 0.004 if Q else 0)
        put(box(0.070, 0.26, 0.24, T(s * 0.462, -0.090, -0.120), (1, 0.7)), 'steel', 'graphite', 0.010 if Q else 0)
        for i in range(by(0, 6, 6)):
            bolt(D(s * 0.367) @ R('Z', i * TAU / 6) @ T(0.150, 0, 0) @ R('Y', 0 if s > 0 else math.pi), 0.013, 0.011, 'chrome', 'polished')
    for i in range(by(16, 32, 32)):   # toothed wheel on one side, brake shoe on the other
        put(box(0.026, 0.034, 0.022, D(0.392) @ R('Z', i / by(16, 32, 32) * TAU) @ T(0, 0.212, 0), (0.6, 1)), 'steel', 'polished')
    put(lathe([(0.10, -0.012), (0.200, -0.012), (0.200, 0.012), (0.10, 0.012)], n, D(0.392), True), 'steel', 'graphite')
    put(box(0.100, 0.115, 0.090, T(-0.385, 0.128, -0.205)), 'hull2', bev=0.010 if Q else 0)
    ram((-0.385, 0.165, -0.205), (-0.385, 0.265, -0.060), 0.022, 0.55)
    # hydraulic pack: cooler, two bottles, a valve block, hoses down to the motor of the drum
    cooler(0.34, 0.060, 0.150, 20, T(0.10, 0.200, -0.100) @ R('X', -HALF), 'copper', 'burnt', 2)
    for x in (-0.150, -0.235):
        put(lathe([(0, 0.10), (0.022, 0.095), (0.034, 0.07), (0.034, -0.07), (0.022, -0.095), (0, -0.10)], by(8, 16, 24), T(x, 0.215, -0.110) @ TOY), 'steel' if x < -0.2 else 'copper', 'own' if x < -0.2 else 'brass')
    hose([(0.28, 0.235, -0.150), (0.40, 0.245, -0.200), (0.500, 0.150, -0.235), (0.500, 0.020, -0.225)], 0.018)
    hose([(-0.150, 0.110, -0.110), (-0.170, 0.085, -0.230), (-0.300, 0.120, -0.290), (-0.440, 0.040, -0.265)], 0.015, 'steel', 'titan')
    # hook on its rail, two lamps in cages
    put(box(0.52, 0.045, 0.060, T(0, -0.318, -0.165)), 'steel', 'graphite', 0.006 if Q else 0)
    pipe([(0.0, -0.318, -0.195), (0.0, -0.330, -0.290), (0.0, -0.405, -0.310), (0.0, -0.430, -0.250), (0.0, -0.395, -0.225)], 0.019, 'copper', 'brass', (), 0.05, by(6, 12, 18))
    for s in SIDES:
        put(box(0.150, 0.062, 0.050, T(s * 0.400, -0.305, -0.150)), 'dark', 'graphite', 0.006 if Q else 0)
        put(box(0.120, 0.036, 0.014, T(s * 0.400, -0.305, -0.180)), 'glow')


# ================================================================ Ironclad M-4
def ironclad_motor():
    """Armoured brow and cheeks round a deep mouth, two cast pressure vessels between end plates, held by eight tie rods; two barrels on top of each other."""
    c = by(14, 34, 56)
    put(lathe([(0.930, 1.56), (0.930, 2.20), (0.955, 2.36), (1.010, 2.42), (1.075, 2.40), (1.100, 2.30), (1.100, 1.56)], c, None, True), 'steel', 'iron', 0.008 if Q else 0)
    for i in range(by(0, 12, 12)):
        bolt(P_and(i * 30 + 15, 1.028, 2.410), 0.030, 0.022, 'steel', 'titan')
    # armour: six cast plates, the upper three reach forward as a brow
    for i, (a, w, z1, th) in enumerate(((0, 30, 2.62, 0.075), (60, 28, 2.50, 0.070), (300, 28, 2.50, 0.070), (120, 28, 2.30, 0.065), (240, 28, 2.30, 0.065), (180, 28, 2.22, 0.065))):
        shell(a - w, a + w, 1.205, 1.42, z1, 'hull' if i in (0, 3, 4) else 'hull2', th, 1.165 if i < 3 else 1.185, 0.155)
        put(box(0.62, 0.034, 0.11, S_(a) @ T(0, 1.196, 1.50), (0.96, 0.8)), 'steel', 'iron', 0.006 if Q else 0)
    for y, z, t in ((0.70, 2.31, 24), (0.44, 2.30, 17), (0.18, 2.29, 10)):   # visor: slanted slats of armour in the upper half of the mouth
        w = math.sqrt(0.945 ** 2 - y * y)
        put(box(2 * w, 0.046, 0.19, T(0, y, z) @ R('X', rad(t)), (1, 0.7)), 'steel', 'graphite', 0.012 if Q else 0)
        for s in SIDES if Q else ():
            put(rod(0.036, 0.06, T(s * (w - 0.02), y, z + 0.02) @ TOX, 10), 'steel', 'polished')
    for a in (30, 90, 150, 210, 270, 330):
        put(box(0.095, 0.085, 0.76, S_(a) @ T(0, 1.165, 1.86)), 'steel', 'graphite', 0.010 if Q else 0)
        for z in (1.56, 1.80, 2.04) if Q else ():
            bolt(S_(a) @ T(0, 1.206, z) @ TOY, 0.021, 0.016, 'chrome', 'polished')
    # vessels: domed ends, cast ribs, hand holes under bolted lids
    put(lathe([(0, 1.48), (0.80, 1.46), (0.94, 1.38), (0.985, 1.24), (0.985, 0.34), (0.94, 0.20), (0.80, 0.12), (0, 0.10)], c), 'steel', 'iron')
    put(lathe([(0, 0.12), (0.74, 0.08), (0.87, 0.00), (0.905, -0.12), (0.905, -0.74), (0.86, -0.88), (0.74, -0.96), (0, -0.98)], c), 'steel', 'burnt')
    for z, r, k in ((1.02, 0.985, 0), (0.56, 0.985, 1), (-0.28, 0.905, 1), (-0.60, 0.905, 0)):
        ring(r - 0.03, r + 0.034, z - 0.026, z + 0.026, 'steel', 'graphite' if k else 'titan', c, 0.006)
    n = by(8, 16, 16)
    for i in range(n):
        a = (i + 0.5) / n * 360
        put(box(0.030, 0.052, 0.98, S_(a) @ T(0, 0.992, 0.79)), 'steel', 'iron', 0.005 if Q == 2 else 0)
        if i % 2 or not Q:
            put(box(0.030, 0.048, 0.66, S_(a) @ T(0, 0.912, -0.43)), 'steel', 'graphite')
    for a, z, r in ((45, 0.79, 0.985), (135, 0.79, 0.985), (225, 0.79, 0.985), (315, 0.79, 0.985), (90, -0.44, 0.905), (270, -0.44, 0.905), (180, -0.44, 0.905)):
        m = S_(a) @ T(0, r + 0.015, z) @ TOY
        put(lathe([(0, 0), (0.165, 0), (0.165, 0.036), (0.120, 0.052), (0.050, 0.066), (0, 0.070)], by(8, 22, 34), m), 'steel', 'graphite', 0.005 if Q else 0)
        for i in range(by(0, 6, 6)):
            bolt(m @ T(cos(i * TAU / 6) * 0.136, sin(i * TAU / 6) * 0.136, 0.036), 0.016, 0.013, 'chrome', 'polished')
    bolted(0.86, 1.010, 0.110, 0.070, 24, 'steel', 'graphite', None, c)
    # end plates and tie rods
    put(lathe([(0.30, 1.40), (1.130, 1.40), (1.160, 1.44), (1.160, 1.50), (1.130, 1.54), (0.30, 1.54)], c, None, True), 'steel', 'iron', 0.008 if Q else 0)
    put(lathe([(0, -0.94), (1.090, -0.94), (1.125, -0.98), (1.125, -1.08), (1.090, -1.12), (0, -1.12)], c), 'steel', 'iron', 0.008 if Q else 0)
    for i in range(8):
        a = 22.5 + 45 * i
        bar(P_(a, 1.080, 1.40), P_(a, 1.050, -0.94), 0.032, 'steel', 'polished', by(5, 9, 14))
        for z in (1.375, -0.925, 0.22):
            put(lathe([(0, -0.030), (0.058, -0.030), (0.058, 0.030), (0, 0.030)], 6, P_and(a, 1.052 + 0.012 * (z + 0.94), z)), 'steel', 'titan', 0.005 if Q else 0)
    # stern: two barrels in a cast saddle, painted cheeks, steam lines
    for y in SIDES:
        m = T(0, y * 0.462, 0)
        put(lathe([(0, -1.08), (0.430, -1.08), (0.455, -1.16), (0.455, -1.70), (0.440, -2.42), (0.32, -2.42), (0.32, -1.9), (0, -1.8)], by(12, 28, 44), m), 'steel', 'burnt')
        for z in (-1.24, -1.62, -2.02, -2.36):
            ring(0.42, 0.488, z - 0.022, z + 0.022, 'steel', 'graphite' if z > -2 else 'titan', by(12, 28, 44), 0.005, m)
        for w in (y * 90 - 40, y * 90, y * 90 + 40):
            shell(w - 17 if y > 0 else w + 163, w + 17 if y > 0 else w + 197, 0.500, -1.98, -1.28, 'hull' if w % 90 else 'hull2', 0.024, 0.505, 0.15, m=m @ R('Z', rad(90) if y > 0 else rad(90)))
    put(box(1.30, 0.26, 1.18, T(0, 0, -1.72), (1, 1)), 'steel', 'iron', 0.024 if Q else 0)
    # thrust ring round both barrels, webs carry it
    put(lathe([(0.87, -2.04), (0.950, -2.04), (0.985, -2.09), (0.985, -2.38), (0.950, -2.45), (0.87, -2.45)], c, None, True), 'steel', 'iron', 0.010 if Q else 0)
    for i in range(by(0, 20, 20)):
        bolt(P_and(i * 18 + 9, 0.918, -2.04), 0.017, 0.014, 'chrome', 'polished')
    for i in range(4):
        shell(i * 90 + 14, i * 90 + 76, 1.000, -2.34, -2.12, 'hull' if i % 2 else 'hull2', 0.020, None, 0.15)
    for x in (-0.62, 0.62):
        for y in (-0.50, 0.50):
            put(box(0.050, 0.34, 0.34, T(x * 1.02, y * 1.05, -2.22) @ R('Z', math.atan2(-x, y)), (1, 0.8)), 'steel', 'graphite', 0.007 if Q else 0)
    for s in SIDES:
        put(box(0.075, 0.46, 0.98, T(s * 0.690, 0, -1.70), (1, 0.94)), 'hull', bev=0.014 if Q else 0)
        for y in (-0.17, 0.17) if Q else ():
            for z in (-1.32, -1.56, -1.80, -2.06):
                bolt(T(s * 0.728, y, z) @ R('Y', s * HALF), 0.018, 0.014, 'chrome', 'polished')
        pipe([P_(s * 108, 0.96, 0.40), P_(s * 108, 1.10, 0.20), P_(s * 108, 1.08, -0.70), P_(s * 106, 1.16, -1.03), P_(s * 104, 0.92, -1.36), P_(s * 106, 0.70, -1.50)], 0.048, 'steel', 'titan', [(1, 0.3), (1, 0.7)], 0.14, by(6, 12, 20))
        fin(S_(s * 38) @ T(0, 0.915, 0), 0.52, (-1.22, -1.86, -1.60, -1.90), (0.050, 0.026), 'hull2', 0.16)
        put(box(0.070, 0.42, 0.50, S_(s * 38) @ T(0, 0.74, -1.54), (0.7, 1)), 'steel', 'graphite', 0.008 if Q else 0)


def ironclad_technik():
    """Between the tie rods and on the stern: electronics, coolers, armoured hoses, open cables, grilles."""
    put(rod(0.98, 1.30, T(0, 0, 0.78), 20), 'ghost')
    put(rod(0.90, 1.00, T(0, 0, -0.42), 20), 'ghost')
    put(box(1.10, 1.70, 1.30, T(0, 0, -1.76)), 'ghost')
    for s in SIDES:
        board(0.27, 0.36, S_(s * 68) @ T(0, 0.965, -0.44), 121 + s)
        cooler(0.26, 0.090, 0.40, 22, S_(s * 112) @ T(0, 0.965, -0.44))
        louvre(0.34, 0.40, 8, T(s * 0.732, 0, -1.70) @ R('Z', -s * HALF))
        junction(S_(s * 90) @ T(0, 1.020, 0.80), 0.16, 0.080, 0.24)
        valve(S_(s * 90) @ T(0, 1.075, 0.34), 0.032)
        loom([P_(s * 90, 1.080, 0.96), P_(s * 86, 1.120, 1.16), P_(s * 84, 1.180, 1.34), P_(s * 84, 1.230, 1.48)], 6, 0.0095, 123 + s)
        loom([P_(s * 84, 1.070, 0.70), P_(s * 78, 1.100, 0.46), P_(s * 70, 1.050, 0.02), P_(s * 68, 1.010, -0.24)], 6, 0.0095, 125 + s)
        loom([P_(s * 68, 1.010, -0.66), P_(s * 66, 1.130, -0.90), P_(s * 64, 1.150, -1.10), P_(s * 60, 0.900, -1.36), P_(s * 56, 0.800, -1.60)], 5, 0.0090, 127 + s)
        hose([P_(s * 112, 1.010, -0.20), P_(s * 116, 1.130, -0.04), P_(s * 122, 1.150, 0.26), P_(s * 126, 1.060, 0.46)], 0.036)
        hose([P_(s * 112, 1.010, -0.70), P_(s * 114, 1.130, -0.90), P_(s * 116, 1.130, -1.12), P_(s * 112, 0.790, -1.34)], 0.034, 'copper', 'own')
    hose([P_(170, 0.980, 0.30), P_(168, 1.110, 0.12), P_(170, 1.110, -0.60), P_(174, 0.960, -0.84)], 0.034, 'steel', 'titan')
    louvre(0.36, 0.40, 9, S_(180) @ T(0, 1.008, 1.00))


def ironclad_luke():
    """Boiler door: a cast plate with a cross of ribs outside, two bolted portholes, a rim of rivets."""
    r = 1.18
    put(sheet_(r, ((0.0, 0.90, 0.0), (-0.12, 0.96, 0.0), (-1.46, 0.96, -0.020), (-1.60, 0.86, -0.030)), 0.060), 'hull', bev=0.014 if Q else 0)
    for z in (-0.30, -0.80, -1.30):
        put(arc(r + 0.034, -21, 21, z - 0.038, z + 0.038, 0.044, T(0, -r - 0.010, 0), by(3, 8, 12)), 'dark', 'graphite', 0.007 if Q else 0)
    put(box(0.095, 0.044, 1.30, T(0, 0.008, -0.80), (0.7, 0.98)), 'dark', 'graphite', 0.008 if Q else 0)
    for x, z in ((-0.23, -0.55), (0.23, -1.05)):
        a = x / r
        m = T(sin(a) * r, cos(a) * r - r, z) @ R('Z', -a) @ TOY
        put(lathe([(0, 0), (0.135, 0), (0.135, 0.032), (0.090, 0.044), (0, 0.048)], by(8, 20, 30), m), 'hull2', bev=0.005 if Q else 0)
        for i in range(by(0, 6, 6)):
            bolt(m @ T(cos(i * TAU / 6) * 0.110, sin(i * TAU / 6) * 0.110, 0.032), 0.013, 0.011, 'chrome', 'polished')
    if Q:
        for i in range(9):
            for s in SIDES:
                a = s * 0.445 / r
                stud(T(sin(a) * r, cos(a) * r - r, -0.10 - i * 0.170) @ R('Z', -a), 0.013)
    under(r, 0.90, -0.08, -1.50, 0.060, (-0.30, 0.30), 4, ((-0.22, -0.78), (0.22, -0.78)), 5, 0.056)


def ironclad_lenk():
    """Steering flap: a short cast plate with three slots."""
    put(prism([(-0.27, 0), (0.27, 0), (0.29, 0.16), (0.24, 0.62), (0.16, 0.70), (-0.16, 0.70), (-0.24, 0.62), (-0.29, 0.16)], -0.044, 0.0, TOY), 'hull2', bev=0.009 if Q else 0, cut=[box(0.34, 0.5, 0.070, T(0, 0, -z) @ R('X', rad(30))) for z in (0.20, 0.36, 0.52)] if Q else ())
    under(4.0, 0.50, -0.05, -0.62, 0.044, (-0.20, 0.20), 2, ((0.0, -0.36),), 4, 0.040)


def ironclad_ruder():
    rudder_blade(0.52, 0.38, 0.30, 'hull', 0.044, 0.0)
