# Tails of the gondolas (plan step 3ZR, 31.12.2026): what the player looks at from behind during a whole race. They were outlines pulled to one thickness.
# The outlines stay (podCockpits.ts, the envelope of the racer hangs on them), the parts are now built the way a tail is built: a section, a hard nose, bays
# with real joints, a rudder on its hinges, a bolted root. All designs are our own.
#
#   Starling F-2   smooth     aerofoil section, rudder in two halves with a horn and a trim tab, winglets with ailerons, brake feathers with ribs
#   Stiletto N-2   stealth    flat facets, toothed joint, the upper half turns as a whole on one pivot
#   all gondolas              lift unit below the hull (hub_*)
#
# A fin stands in the plane x = 0: y along the span, z forward. Runs in the namespace of triebwerk.py, after karosserie.py.
L_PARTS = {}


def tail(f):
    L_PARTS[f.__name__] = f
    return f


def plan(front, rear):
    """planform: leading and trailing edge as (place along the span, z, y). Gives (z, y) for a place along the span and along the chord"""
    def edge(E, u):
        for a, b in zip(E, E[1:]):
            if u <= b[0] or b is E[-1]:
                t = (u - a[0]) / (b[0] - a[0])
                return a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t
    return lambda u, c: tuple(p + (q - p) * c for p, q in zip(edge(front, u), edge(rear, u)))


def section(c):
    """half the height of an aerofoil, 0.5 at its thickest"""
    c = min(max(c, 0), 1)
    return 5 * (0.2969 * math.sqrt(c) - 0.126 * c - 0.3516 * c * c + 0.2843 * c ** 3 - 0.0985 * c ** 4)


def bay(F, H, u0, u1, c0, c1, nu, nc, m=None):
    """closed body between two places of the span and two of the chord. `c0` and `c1` may be functions of the span (toothed joints)"""
    f0, f1 = [q if callable(q) else (lambda u, q=q: q) for q in (c0, c1)]
    nose = not callable(c0) and c0 <= 0
    v, f = [], []
    for j in range(nu + 1):
        u = u0 + (u1 - u0) * j / nu
        a, b = f0(u), f1(u)
        row = [a + (b - a) * ((1 - cos(i / nc * HALF)) if nose else i / nc) for i in range(nc + 1)]
        ring_ = [(c, 1) for c in reversed(row)] + [(c, -1) for c in (row[1:] if nose else row)]
        for c, s in ring_:
            z, y = F(u, c)
            v.append((0.0 if nose and c <= 0 else s * max(0.0030, H(u, c)), y, z))
    k = len(ring_)
    for j in range(nu):
        f += [(j * k + i, j * k + (i + 1) % k, (j + 1) * k + (i + 1) % k, (j + 1) * k + i) for i in range(k)]
    return raw(v, f + [list(range(k))[::-1], list(range(nu * k, nu * k + k))], m)


def flank(F, H, s, u, c, lift=0.0, m=None):
    """a place on the flank `s` of a fin: x along the span, y out of it, z forward"""
    z, y = F(u, c)
    M = Matrix(((0, -s, 0), (s, 0, 0), (0, 0, 1))).transposed().to_4x4()
    M.translation = (s * (H(u, c) + lift), y, z)
    return (m or Matrix()) @ M


def spot3(F, u, c, m=None):
    z, y = F(u, c)
    return (m or Matrix()) @ Vector((0, y, z))


def rows(F, H, U, c0, c1, n, r=0.0055, m=None):
    """rivets along the ribs, on both flanks"""
    for u in U if Q else ():
        for s in SIDES:
            for i in range(n):
                stud(flank(F, H, s, u, c0 + (c1 - c0) * i / (n - 1), -0.0008, m), r)


def hinges(F, c, U, r, m=None, l=0.062):
    """torque tube of a rudder with its bearings"""
    a, b = spot3(F, U[0] - 0.05, c, m), spot3(F, min(0.985, U[-1] + 0.05), c, m)
    put(rod(r, (b - a).length, at((a + b) / 2, b - a), by(6, 10, 18)), 'dark', 'graphite')
    for u in U if Q else ():
        put(rod(r * 1.62, l, at(spot3(F, u, c, m), b - a), by(6, 12, 20)), 'steel', 'polished', 0.003)


def wicks(F, U, m=None):
    """static dischargers at the trailing edge"""
    for u in U if Q else ():
        p = spot3(F, u, 1.0, m)
        put(rod(0.0024, 0.085, T(p.x, p.y, p.z - 0.036), 5), 'dark', 'graphite')


# ================================================================ Starling F-2
@tail
def starling_finne():
    """Dorsal fin: three bays on a spar behind a steel nose, the rudder in two halves with a horn at the tip, a trim tab below, louvres for the servo."""
    F = plan([(0, 1.25, 0.0), (1, 0.50, 1.12)], [(0, 0.0, 0.0), (1, 0.10, 1.18)])
    H = lambda u, c: section(c) * (0.108 - 0.056 * u)
    nc = by(3, 7, 12)
    put(bay(F, H, 0.030, 0.985, 0, 0.056, by(2, 4, 8), by(2, 3, 6)), 'steel', 'anodised')
    for u0, u1, c1, key in ((0.0, 0.335, 0.652, 'hull2'), (0.343, 0.660, 0.652, 'hull2'), (0.668, 0.846, 0.652, 'hull'), (0.854, 0.985, 0.488, 'hull2')):
        put(bay(F, H, u0, u1, 0.061, c1, by(1, 2, 4), nc), key, bev=0.0035 if Q else 0)
    put(bay(F, lambda u, c: H(u, c) * 0.72, 0.984, 1.0, 0.02, 0.98, 1, nc), 'dark', 'graphite', 0.002 if Q else 0)
    # rudder: lower half with a tab, upper half with the horn that balances it
    nr = by(2, 3, 6)
    put(bay(F, H, 0.045, 0.500, 0.684, 0.900, by(1, 2, 4), nr), 'hull', bev=0.003 if Q else 0)
    for u0, u1, key, alloy in ((0.045, 0.150, 'hull', 'own'), (0.158, 0.392, 'steel', 'titan'), (0.400, 0.500, 'hull', 'own')):
        put(bay(F, H, u0, u1, 0.906, 1.0, 1, by(1, 2, 3)), key, alloy, 0.002 if Q else 0)
    put(bay(F, H, 0.509, 0.847, 0.684, 1.0, by(1, 2, 4), nr), 'hull', bev=0.003 if Q else 0)
    put(bay(F, H, 0.848, 0.982, 0.502, 1.0, by(1, 2, 3), by(2, 4, 8)), 'hull2', bev=0.003 if Q else 0)
    hinges(F, 0.668, (0.10, 0.31, 0.56, 0.79), 0.0105)
    rows(F, H, (0.020, 0.316, 0.361, 0.642, 0.686, 0.828), 0.11, 0.62, by(2, 9, 14))
    rows(F, H, (0.063, 0.484, 0.526, 0.830), 0.71, 0.88, by(2, 4, 6), 0.0045)
    for s in SIDES:
        louvre(0.155, 0.250, 6, flank(F, H, s, 0.160, 0.36, -0.010), 'steel', 'titan', 38)
        M = flank(F, H, s, 0.500, 0.36, 0.0)
        put(box(0.165, 0.007, 0.190, M), 'hull', bev=0.003 if Q else 0)
        for x in SIDES if Q else ():
            for z in SIDES:
                bolt(M @ T(x * 0.066, 0.0035, z * 0.078) @ R('X', -HALF), 0.0062, key='chrome', alloy='polished')
        # clamp of the root
        line = [(-1.140, -0.010), (-1.060, 0.078), (-0.930, 0.116), (-0.300, 0.116), (-0.170, 0.070), (-0.120, -0.010)]
        put(prism(line, -0.007, 0.007, T(s * 0.0610, 0, 0) @ R('Y', HALF)), 'dark', 'graphite', 0.004 if Q else 0)
        for z in by((), (0.36, 0.56, 0.76, 0.92), (0.33, 0.48, 0.63, 0.78, 0.93)):
            bolt(T(s * 0.0680, 0.086, z) @ R('Y', s * HALF), 0.0105, key='chrome', alloy='polished')
    # servo of the rudder on the right flank: its rod goes to a lever behind the hinge line
    a, b = flank(F, H, 1, 0.105, 0.60, 0.030).translation, flank(F, H, 1, 0.105, 0.775, 0.036).translation
    unit(0.062, 0.046, 0.120, flank(F, H, 1, 0.105, 0.555, 0.018), 3)
    if Q:
        ram(a, b, 0.0095, 0.5)
        put(box(0.014, 0.060, 0.026, T(b.x - 0.026, b.y, b.z)), 'steel', 'polished', 0.003)
        put(tube([flank(F, H, 1, 0.02, 0.44, 0.012).translation, flank(F, H, 1, 0.075, 0.46, 0.022).translation, flank(F, H, 1, 0.105, 0.50, 0.030).translation], 0.0062, bend=0.03), 'copper')
    # position lamp on the tip, wicks along the rudder
    n = by(8, 14, 28)
    put(lathe([(0, -0.150), (0.012, -0.146), (0.0185, -0.120), (0.0200, 0.030), (0.0120, 0.120), (0, 0.138)], n, T(0, 1.186, 0.190)), 'hull')
    put(lathe([(0, -0.158), (0.0100, -0.156), (0.0145, -0.146), (0.0145, -0.142), (0, -0.142)], n, T(0, 1.186, 0.190)), 'glow')
    wicks(F, (0.58, 0.70, 0.82, 0.94))


@tail
def starling_schwinge():
    """Winglet of the gondola, right side: a swept outer wing with an aileron, bracket at the root. x outwards, z forward."""
    m = R('Z', -HALF)
    F = plan([(0, 0.0, 0.0), (1, -0.62, 0.78)], [(0, -0.46, 0.0), (0.6, -0.86, 0.52), (1, -0.92, 0.86)])
    H = lambda u, c: section(c) * (0.070 - 0.040 * u)
    nc = by(3, 6, 10)
    put(bay(F, H, 0.02, 0.975, 0, 0.070, by(2, 4, 8), by(2, 3, 6), m), 'steel', 'anodised')
    for u0, u1, key in ((0.0, 0.290, 'hull2'), (0.300, 0.592, 'hull2'), (0.602, 0.975, 'hull2')):
        put(bay(F, H, u0, u1, 0.077, 0.700, by(1, 2, 4), nc, m), key, bev=0.0030 if Q else 0)
    put(bay(F, H, 0.03, 0.592, 0.710, 1.0, by(1, 2, 4), by(2, 3, 5), m), 'hull2', bev=0.0025 if Q else 0)
    put(bay(F, H, 0.602, 0.970, 0.732, 1.0, by(1, 2, 4), by(2, 3, 5), m), 'hull', bev=0.0025 if Q else 0)
    put(bay(F, lambda u, c: H(u, c) + 0.006, 0.974, 1.0, 0.0, 1.0, 1, nc, m), 'dark', 'graphite', 0.002 if Q else 0)
    hinges(F, 0.716, (0.66, 0.80, 0.92), 0.0070, m, 0.040)
    rows(F, H, (0.030, 0.272, 0.318, 0.574, 0.620, 0.950), 0.12, 0.67, by(2, 6, 9), 0.0046, m)
    louvre(0.105, 0.150, 5, flank(F, H, -1, 0.150, 0.42, -0.007, m), 'steel', 'titan', 38)
    # bracket at the root, its foot lies on the tub
    for s in SIDES:
        put(prism([(0.030, 0.0), (0.060, 0.110), (0.150, 0.140), (0.330, 0.140), (0.410, 0.080), (0.425, 0.0)], -0.006, 0.006, m @ T(s * 0.0395, 0, 0) @ R('Y', HALF)), 'dark', 'graphite', 0.003 if Q else 0)
        for z in by((), (-0.12, -0.23, -0.34), (-0.10, -0.18, -0.26, -0.34)):
            bolt(m @ T(s * 0.0455, 0.104, z) @ R('Y', s * HALF), 0.0088, key='chrome', alloy='polished')
    if Q:   # rod of the aileron under the wing
        a, b = flank(F, H, 1, 0.70, 0.52, 0.014, m).translation, flank(F, H, 1, 0.70, 0.80, 0.022, m).translation
        ram(a, b, 0.0070, 0.5)
        put(box(0.030, 0.030, 0.012, flank(F, H, 1, 0.70, 0.80, 0.010, m)), 'steel', 'polished', 0.002)
    wicks(F, (0.66, 0.78, 0.90), m)
    put(box(0.0085, 0.0085, 0.062, flank(F, H, -1, 0.988, 0.20, 0.0062, m)), 'glow')   # position lamp in the tip


@tail
def starling_bremsfeder():
    """Brake feather at the stern, right side: bored sheet on ribs, hinge in front, ram inside. Middle = origin, outer face at +x, z forward."""
    line = [(-0.250, -0.146), (-0.080, -0.166), (0.205, -0.146), (0.244, -0.112), (0.250, 0.0), (0.244, 0.112), (0.205, 0.146), (-0.080, 0.166), (-0.250, 0.146)]
    M = R('Y', HALF)   # x of the outline = backwards, its depth = x
    cut = [rod(0.021, 0.2, T(0, y, z) @ TOX, by(6, 12, 20)) for z in (-0.175, -0.105, -0.035) for y in (-0.088, 0.0, 0.088)] if Q else ()
    put(prism(line, 0.006, 0.019, M), 'hull2', bev=0.004 if Q else 0, segs=by(1, 1, 2), cut=cut)
    put(prism([(-0.205, -0.120), (-0.075, -0.134), (-0.075, 0.134), (-0.205, 0.120)], 0.019, 0.025, M), 'hull', bev=0.002 if Q else 0)
    for y in (-0.132, -0.044, 0.044, 0.132):
        put(box(0.022, 0.012, 0.455, T(-0.005, y, 0.006), (0.7, 1)), 'steel', 'graphite', 0.002 if Q == 2 else 0)
    for z in by((0.10,), (0.180, 0.030, -0.140, -0.225), (0.180, 0.105, 0.030, -0.070, -0.140, -0.225)):
        put(box(0.018, 0.270, 0.012, T(-0.004, 0, z)), 'steel', 'graphite', 0.002 if Q == 2 else 0)
    put(rod(0.0120, 0.300, T(0.0, 0, 0.258) @ TOY, by(6, 12, 20)), 'steel', 'polished')
    for y in (-0.105, 0.0, 0.105):
        put(rod(0.0195, 0.046, T(0.0, y, 0.258) @ TOY, by(6, 12, 20)), 'dark', 'graphite', 0.003 if Q else 0)
        put(box(0.020, 0.040, 0.070, T(-0.006, y, 0.286)), 'steel', 'titan', 0.003 if Q else 0)
    if Q:
        ram(Vector((-0.018, 0, -0.020)), Vector((-0.110, 0, 0.215)), 0.0125, 0.55)
        put(box(0.026, 0.050, 0.036, T(-0.016, 0, -0.020)), 'steel', 'polished', 0.004)
        for z in (0.128, 0.088):
            for y in (-0.122, -0.061, 0.0, 0.061, 0.122):
                stud(T(0.0245, y, z) @ R('Z', -HALF), 0.0052)


# ================================================================ Stiletto N-2
@tail
def stiletto_finne():
    """Dorsal fin of the needle: flat facets with their ridge at two fifths of the chord. The lower half is fixed and lets hot air out through two slits, the
    upper half turns as a whole on a pivot; the joint between them is toothed."""
    F = plan([(0, 0.95, 0.0), (1, 0.40, 0.95)], [(0, 0.0, 0.0), (1, 0.08, 0.98)])
    H = lambda u, c: (0.047 - 0.022 * u) * (c / 0.40 if c < 0.40 else (1 - c) / 0.60) + 0.0022

    def facets(u0, u1, cs, key, alloy='own', nu=1, bev=0.003):
        """bodies that meet at the ridge: both flanks stay flat"""
        put(wedge(u0, u1, cs, nu), key, alloy, bev if Q else 0)

    def wedge(u0, u1, cs, nu):
        f0, f1 = [q if callable(q) else (lambda c, q=q: q) for q in (u0, u1)]
        v, f = [], []
        R_ = [(c, 1) for c in cs] + [(c, -1) for c in reversed(cs)]
        for j in range(nu + 1):
            for c, s in R_:
                u = f0(c) + (f1(c) - f0(c)) * j / nu
                z, y = F(u, c)
                v.append((s * H(u, c), y, z))
        k = len(R_)
        for j in range(nu):
            f += [(j * k + i, j * k + (i + 1) % k, (j + 1) * k + (i + 1) % k, (j + 1) * k + i) for i in range(k)]
        n = len(cs)                       # the two ends are cut into quads, so that a toothed end stays clean
        for j in (0, nu):
            f += [(j * k + i, j * k + i + 1, j * k + k - 2 - i, j * k + k - 1 - i) for i in range(n - 1)]
        return raw(v, f)
    teeth = 5
    C = sorted({0.075, 0.40, 1.0, *[0.075 + 0.925 * i / (2 * teeth) for i in range(2 * teeth + 1)]})
    zig = lambda base: (lambda c: base + 0.030 * abs(((c - 0.075) / 0.925 * teeth) % 1 * 2 - 1) + 0.055 * (1 - c))
    facets(0.0, zig(0.440), C, 'hull2')
    facets(zig(0.458), 0.955, C, 'hull2')
    facets(0.0, 0.955, (0.0, 0.066), 'steel', 'polished', 1, 0)        # one hard edge from the root to the tip
    facets(0.962, 1.0, (0.03, 0.40, 0.97), 'dark', 'graphite', 1, 0.002)
    # pivot of the moving half
    for s in SIDES:
        M = flank(F, H, s, 0.600, 0.40, 0.0)
        put(rod(0.052, 0.016, M @ TOY, by(10, 24, 40)), 'dark', 'graphite', 0.003 if Q else 0)
        put(rod(0.036, 0.024, M @ TOY, by(8, 20, 36)), 'steel', 'titan', 0.003 if Q else 0)
        for i in range(by(0, 6, 8)):
            a = i / by(1, 6, 8) * TAU
            bolt(M @ T(cos(a) * 0.0245, 0.012, sin(a) * 0.0245) @ R('X', -HALF), 0.0048, key='chrome', alloy='polished')
        # slits for the hot air, field of darts in front of them
        for c, l in ((0.52, 0.200), (0.62, 0.150)):
            W = flank(F, H, s, 0.185, c, 0.0)
            put(box(l, 0.010, 0.040, W @ R('Y', s * 0.24)), 'dark', 'graphite', 0.003 if Q else 0)
            for i in range(by(0, 5, 8)):
                put(box(0.006, 0.012, 0.036, W @ R('Y', s * 0.24) @ T((i - (by(1, 5, 8) - 1) / 2) * l * 0.84 / by(1, 5, 8), 0.002, 0) @ R('Z', 0.6)), 'steel', 'burnt')
        put(box(0.150, 0.006, 0.120, flank(F, H, s, 0.160, 0.285, 0.0) @ R('Y', s * 0.20), (0.82, 0.82)), 'steel', 'graphite', 0.002 if Q else 0)
        # studs along the edges of both halves
        for u, c0, c1 in ((0.045, 0.14, 0.92), (0.905, 0.16, 0.86)) if Q else ():
            for i in range(by(0, 9, 14)):
                stud(flank(F, H, s, u, c0 + (c1 - c0) * i / (by(2, 9, 14) - 1), -0.0008), 0.0046)
        # foot: a facetted shoe with four bolts
        put(prism([(-0.900, -0.010), (-0.800, 0.066), (-0.180, 0.066), (-0.090, -0.010)], -0.006, 0.006, T(s * 0.0545, 0, 0) @ R('Y', HALF)), 'dark', 'graphite', 0.003 if Q else 0)
        for z in by((), (0.26, 0.42, 0.58, 0.74), (0.23, 0.36, 0.49, 0.62, 0.75)):
            bolt(T(s * 0.0605, 0.040, z) @ R('Y', s * HALF), 0.0090, key='chrome', alloy='polished')
    if Q:   # what turns the upper half: a rod along the trailing edge of the fixed one
        a, b = flank(F, H, 1, 0.10, 0.86, 0.016).translation, flank(F, H, 1, 0.52, 0.80, 0.016).translation
        ram(a, b, 0.0085, 0.6)
        for p in (a, b):
            put(box(0.030, 0.030, 0.030, T(p.x - 0.008, p.y, p.z)), 'steel', 'graphite', 0.003)
    put(box(0.012, 0.016, 0.110, T(0, 0.972, 0.230)), 'glow')
    wicks(F, (0.62, 0.76, 0.90))


# ================================================================ lift unit under every gondola
# It was one black board that hung in the air below the hull. Three pieces now make an open carrier of any size (`belly` in podCockpits.ts): coils in their
# pans, rails link by link, corners that are strutted to the hull. The ground lies in -y. As wide, as long and as deep as the board was.
@tail
def hub_spule():
    """Lift coil in its pan, radius 0.40: copper windings under six bridges, a ring of light, heat sink round the wall."""
    m = R('X', HALF)      # turned along z, +z looks at the ground
    c = by(20, 26, 48)    # (step 0 is what a racer at its limit of triangles gets on „Ultra“, below that there is no carrier)
    put(lathe([(0.366, -0.028), (0.404, -0.028), (0.404, 0.044), (0.392, 0.052), (0.374, 0.052), (0.366, 0.044)], c, m, True), 'steel', 'graphite', 0.003 if Q == 2 else 0)
    put(lathe([(0, -0.020), (0.368, -0.020), (0.368, 0.010), (0.120, 0.010), (0.112, 0.026), (0, 0.026)], c, m), 'dark', 'graphite')
    for r in by((0.17, 0.27), (0.165, 0.228, 0.291), (0.145, 0.185, 0.225, 0.265, 0.305)):
        put(hoop(r, by(0.030, 0.0255, 0.0165), m @ T(0, 0, 0.020), by(16, 22, 44), by(4, 5, 10)), 'copper', 'own')
    put(hoop(0.342, 0.0075, m @ T(0, 0, 0.030), by(16, 24, 48), by(4, 4, 8)), 'glow')
    put(lathe([(0, 0.020), (0.098, 0.020), (0.092, 0.044), (0.060, 0.055), (0, 0.056)], by(8, 16, 30), m), 'steel', 'polished', 0.002 if Q else 0)
    for i in range(by(3, 6, 6)):
        M = m @ R('Z', (i + 0.25) / by(3, 6, 6) * TAU)
        put(box(0.262, 0.020, 0.0075, M @ T(0.232, 0, 0.0465)), 'steel', 'titan', 0.002 if Q == 2 else 0)
        if Q:
            bolt(M @ T(0.352, 0, 0.050), 0.0070, key='chrome', alloy='polished')
    for i in range(by(0, 14, 32)):
        a = i / by(1, 14, 32) * TAU
        put(box(0.020, 0.0055, 0.050, m @ R('Z', a) @ T(0.412, 0, 0.006)), 'steel', 'burnt')


@tail
def hub_glied():
    """One link of a rail, 0.30 long, outer face at +x: a bored web between two flanges, a cable in its clip on the inside."""
    cut = [rod(0.0165, 0.2, T(0, 0, z) @ TOX, by(6, 8, 18)) for z in (-0.075, 0.075)] if Q else ()
    put(box(0.011, 0.052, 0.300, T(0.012, 0, 0)), 'dark', 'graphite', cut=cut)
    for y in SIDES:
        put(box(0.046, 0.0075, 0.300, T(0, y * 0.0295, 0)), 'steel', 'graphite', 0.0015 if Q == 2 else 0)
    if Q:
        put(tube([(-0.008, 0.012, -0.150), (-0.008, 0.012, 0.150)], 0.0068, n=by(5, 5, 12)), 'copper')
        stud(T(0.0178, 0, 0) @ R('Z', -HALF), 0.0072)


@tail
def hub_ecke():
    """Corner of the carrier, end of a rail at its middle, +z points off the carrier, +x to the outside: cast knuckle, a wearing shoe below, the socket of the
    cross tube and the clevis of the strut."""
    put(box(0.062, 0.066, 0.092, T(0, 0, 0), (0.90, 0.94)), 'dark', 'graphite', 0.009 if Q else 0, by(1, 1, 3))
    for z in SIDES:
        put(box(0.034, 0.040, 0.011, T(-0.006, 0.050, z * 0.021 - 0.006), (0.7, 1)), 'dark', 'graphite', 0.002 if Q == 2 else 0)
    put(rod(0.0270, 0.048, T(-0.046, -0.002, 0) @ TOX, by(6, 10, 24)), 'steel', 'polished', 0.003 if Q == 2 else 0)
    put(prism([(-0.075, -0.045), (0.052, -0.045), (0.086, -0.022), (0.083, -0.014), (0.048, -0.034), (-0.075, -0.034)], -0.024, 0.024, R('Y', -HALF)), 'steel', 'polished', 0.002 if Q else 0)
    if Q:
        for y, z in ((0.014, 0.024), (0.014, -0.024), (-0.016, 0.0)):
            bolt(T(0.0305, y, z) @ R('Y', HALF), 0.0082, key='chrome', alloy='polished')
        put(rod(0.0085, 0.062, T(-0.006, 0.056, -0.006)), 'chrome', 'polished')


@tail
def hub_strebe():
    """Strut from the clevis of a corner up into the hull, one metre long and set to length by `belly`: a drop section with a cable clipped to its rear edge."""
    n = by(6, 8, 20)
    v, f = [], []
    for y, w, d in ((0.0, 0.0105, 0.022), (0.10, 0.0125, 0.032), (1.0, 0.0125, 0.032)):
        v += [(cos(i / n * TAU) * w - 0.10 * y * y * 0.25, y, sin(i / n * TAU) * d) for i in range(n)]
    for j in range(2):
        f += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)]
    put(raw(v, f + [list(range(n))[::-1], list(range(2 * n, 3 * n))]), 'steel', 'graphite')
    if Q:
        put(tube([(0.0, 0.06, -0.036), (-0.006, 0.5, -0.040), (-0.025, 1.0, -0.040)], 0.0075, n=by(5, 5, 12), bend=0.05), 'copper')
