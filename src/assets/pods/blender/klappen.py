# Air brake flaps to swap (plan step 3ZH, issue 32, 30.12.2026: „Klappen können gegen 3 weitere Varianten getauscht werden“). Own designs, one of each for all
# racers: modelled flat, KW wide and KL long, hinge at z = 0, y outwards. The game brings them to the width, the length and the curve of the flap they replace
# (podTrim.ts), so nothing here is a true circle that would show the stretch. Every one carries a deep beam across the middle: there the rams of all racers end.
# Runs in the namespace of triebwerk.py, after gabbro.py.
KW, KL = 0.90, 1.80


def perforated(x0, x1, z0, z1, nx, nz, th, share=0.36):
    """plate full of round holes: every cell is a ring of quads between its square and its hole, no boolean needed"""
    m = by(1, 1, 2)
    hx, hz = (x1 - x0) / nx / 2, (z1 - z0) / nz / 2
    mark = [(1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1), (0, -1), (1, -1)]
    rim = [(a[0] + (b[0] - a[0]) * t / m, a[1] + (b[1] - a[1]) * t / m) for a, b in zip(mark, mark[1:] + mark[:1]) for t in range(m)]
    k, rad_ = len(rim), 2 * min(hx, hz) * share
    V, F = [], []
    for i in range(nx):
        for j in range(nz):
            cx, cz, o = x0 + hx * (2 * i + 1), z0 + hz * (2 * j + 1), len(V)
            hole = [(cx + cos(q / k * TAU) * rad_, cz + sin(q / k * TAU) * rad_) for q in range(k)]
            V += [(cx + a * hx, 0.0, cz + b * hz) for a, b in rim] + [(x, 0.0, z) for x, z in hole] + [(cx + a * hx, -th, cz + b * hz) for a, b in rim] + [(x, -th, z) for x, z in hole]
            for q in range(k):
                n = (q + 1) % k
                F += [(o + q, o + n, o + k + n, o + k + q), (o + 2 * k + q, o + 3 * k + q, o + 3 * k + n, o + 2 * k + n), (o + k + q, o + k + n, o + 3 * k + n, o + 3 * k + q)]
    return raw(V, F)


def carrier(w, beam=True):
    """hinge with its knuckles and the beam across the middle that takes the rams"""
    k = by(3, 7, 7)
    put(rod(0.017, w * 0.96, T(0, -0.012, 0) @ TOX, by(6, 10, 14)), 'chrome', 'polished')
    for i in range(k):
        put(box(w / k * 0.80, 0.052, 0.058, T(w * ((i + 0.5) / k - 0.5), -0.014, -0.004), (0.96, 0.7)), 'steel' if i % 2 else 'dark', 'titan' if i % 2 else 'graphite', 0.008 if Q else 0)
    if beam:
        put(box(w * 0.94, 0.074, 0.200, T(0, -0.078, -0.810), (0.98, 0.72)), 'steel', 'graphite', 0.010 if Q else 0)
        for x in (-0.36, -0.12, 0.12, 0.36):
            put(box(0.062, 0.050, 0.120, T(x * w, -0.128, -0.810), (0.8, 0.8)), 'dark', 'graphite', 0.008 if Q else 0)


def klappe_sieb():
    """Dive brake: a plate full of holes in a painted frame, the air is torn into small jets instead of one great swirl."""
    put(perforated(-0.395, 0.395, -1.700, -0.105, by(3, 5, 5), by(6, 10, 10), 0.020), 'steel', 'titan')
    for s in SIDES:
        put(box(0.076, 0.046, 1.74, T(s * 0.412, -0.010, -0.90), (0.84, 0.99)), 'hull', bev=0.008 if Q else 0)
        put(box(0.030, 0.062, 1.56, T(s * 0.136, -0.046, -0.90), (0.6, 0.98)), 'steel', 'graphite', 0.005 if Q else 0)
        for z in (-0.26, -0.58, -1.06, -1.38, -1.64) if Q else ():
            bolt(T(s * 0.412, 0.013, z) @ TOY, 0.015, 0.011, 'chrome', 'polished')
    put(box(0.90, 0.046, 0.110, T(0, -0.010, -0.080), (0.97, 0.84)), 'hull', bev=0.008 if Q else 0)
    put(box(0.90, 0.050, 0.120, T(0, -0.010, -1.735), (0.97, 0.80)), 'hull2', bev=0.010 if Q else 0)
    for x in (-0.27, 0.0, 0.27):   # rubbing strips on the free edge
        put(box(0.150, 0.020, 0.070, T(x, 0.020, -1.735), (0.9, 0.8)), 'steel', 'burnt', 0.005 if Q else 0)
    carrier(0.90)


def klappe_lamelle():
    """Shutter: slanted slats in a deep frame. Shut they lie flush, in the wind each of them is a small wing of its own."""
    n = by(5, 8, 8)
    for i in range(n):
        z = -0.215 - 1.390 * i / (n - 1)
        put(slat(-0.392, 0.392, 1.390 / (n - 1) * 0.98, T(0, -0.018, z) @ R('X', rad(17)), 0.13, 0.03), 'hull2' if i % 2 else 'hull')
        for s in SIDES if Q else ():
            put(rod(0.020, 0.030, T(s * 0.450, -0.018, z) @ TOX, by(6, 8, 12)), 'chrome', 'polished')
    for s in SIDES:
        put(box(0.056, 0.080, 1.76, T(s * 0.420, -0.022, -0.90), (0.76, 0.985)), 'steel', 'graphite', 0.009 if Q else 0)
        put(box(0.020, 0.016, 1.50, T(s * 0.420, 0.024, -0.90)), 'hull', bev=0.003 if Q else 0)
    put(box(0.90, 0.066, 0.090, T(0, -0.018, -0.070), (0.97, 0.8)), 'steel', 'graphite', 0.009 if Q else 0)
    put(box(0.90, 0.066, 0.100, T(0, -0.018, -1.745), (0.97, 0.76)), 'hull', bev=0.010 if Q else 0)
    if Q:   # the rod that ties the slats together
        put(rod(0.011, 1.44, T(0.0, -0.062, -0.91), by(5, 8, 12)), 'chrome', 'polished')
        for i in range(n):
            put(box(0.026, 0.040, 0.022, T(0.0, -0.046, -0.215 - 1.390 * i / (n - 1))), 'dark', 'graphite', 0.003)
    carrier(0.90)


def klappe_kralle():
    """Claw: three separate blades on one shaft, each with a steel edge and a hooked tip. The gaps let the air through and keep the pod calm."""
    for i, (x, w, l) in enumerate(((-0.302, 0.262, 1.62), (0.0, 0.290, 1.80), (0.302, 0.262, 1.62))):
        out = [(x - w * 0.46, 0.050), (x + w * 0.46, 0.050), (x + w * 0.50, 0.300), (x + w * 0.44, l * 0.62), (x + w * 0.20, l * 0.90), (x, l), (x - w * 0.20, l * 0.90), (x - w * 0.44, l * 0.62), (x - w * 0.50, 0.300)]
        put(slab(out, -0.030, 0.012, None, 0.93), 'hull2' if i == 1 else 'hull', bev=0.007 if Q else 0)
        tip = [(x + w * 0.225, l * 0.885), (x, l * 1.006), (x - w * 0.225, l * 0.885), (x - w * 0.10, l * 0.86), (x, l * 0.90), (x + w * 0.10, l * 0.86)]
        put(slab(tip, -0.040, 0.022, None, 0.90), 'steel', 'polished', 0.005 if Q else 0)
        put(box(0.040, 0.030, l * 0.62, T(x, 0.020, -l * 0.42), (0.5, 0.96)), 'steel', 'graphite', 0.006 if Q else 0)
        put(box(0.056, 0.066, l * 0.74, T(x, -0.058, -l * 0.44), (1, 0.98)), 'steel', 'graphite', 0.007 if Q else 0)
        for z in (-0.24, -0.62, -1.00) if Q else ():
            for d in SIDES:
                bolt(T(x + d * w * 0.30, 0.012, z) @ TOY, 0.014, 0.010, 'chrome', 'polished')
    put(rod(0.036, 0.88, T(0, -0.018, -0.040) @ TOX, by(8, 14, 20)), 'steel', 'titan')
    carrier(0.90)
