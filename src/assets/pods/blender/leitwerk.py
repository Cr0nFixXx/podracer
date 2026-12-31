# Tails of the gondolas (plan step 3ZR, 31.12.2026): what the player looks at from behind during a whole race. They were outlines pulled to one thickness.
# The outlines stay (podCockpits.ts, the envelope of the racer hangs on them), the parts are now built the way a tail is built: a section, a hard nose, bays
# with real joints, a rudder on its hinges, a bolted root. All designs are our own.
#
#   Starling F-2   smooth     aerofoil section, rudder in two halves with a horn and a trim tab, winglets with ailerons, brake feathers with ribs
#   Stiletto N-2   stealth    flat facets, toothed joint, the upper half turns as a whole on one pivot
#   Kestrel VX-9   armour     flat facets, bolted plates on the bays, a hardened tip, the servo in the open
#   Nautil IX      duct       a float with a round section, skate below, flanges on its two axles; fins with a crossbar as a wing
#   Helix Q-7      lattice    nose, spar and ribs stand open, bored skins sit deeper between them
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


def bay(F, H, u0, u1, c0, c1, nu, nc, m=None, via=()):
    """closed body between two places of the span and two of the chord. `c0` and `c1` may be functions of the span (toothed joints), `via` = places of
    the chord that need a corner (a ridge)"""
    f0, f1 = [q if callable(q) else (lambda u, q=q: q) for q in (c0, c1)]
    nose = not callable(c0) and c0 <= 0
    v, f = [], []
    for j in range(nu + 1):
        u = u0 + (u1 - u0) * j / nu
        a, b = f0(u), f1(u)
        row = [a + (b - a) * ((1 - cos(i / nc * HALF)) if nose else i / nc) for i in range(nc + 1)]
        row = sorted(row + [q for q in via if a + 0.01 < q < b - 0.01])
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
        put(box(0.262, 0.020, 0.0075, M @ T(0.232, 0, 0.0465)), 'steel', 'titan', 0.002 if Q else 0)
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
        put(box(0.046, 0.0075, 0.300, T(0, y * 0.0295, 0)), 'steel', 'graphite', 0.0015 if Q else 0)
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
    put(box(0.034, 0.075, 0.078, T(-0.006, 0.50, -0.002), (0.9, 0.95)), 'dark', 'graphite', 0.003 if Q else 0)   # clamp that holds the cable
    if Q:
        put(tube([(0.0, 0.06, -0.036), (-0.006, 0.5, -0.040), (-0.025, 1.0, -0.040)], 0.0075, n=by(5, 5, 12), bend=0.05), 'copper')


# ================================================================ Kestrel VX-9
@tail
def kestrel_segel():
    """Sail of the gondola: facets with their ridge at a third of the chord, bays with armour plates screwed on, a dark band, a tip of hardened steel. The
    servo stands on the outer flank (+x), louvres on the inner one."""
    F = plan([(0, -0.346, 0.104), (1, -1.965, 1.251)], [(0, -1.950, 0.092), (1, -2.531, 1.293)])
    G = 0.34
    H = lambda u, c: (0.059 - 0.030 * u) * (c / G if c < G else (1 - c) / (1 - G)) + 0.0022
    e = 0.004 if Q else 0
    put(bay(F, H, 0.015, 0.900, 0, 0.040, by(1, 2, 4), 2), 'steel', 'titan')
    for u0, u1, key in ((0.0, 0.235, 'hull'), (0.242, 0.505, 'hull'), (0.512, 0.598, 'hull'), (0.605, 0.800, 'hull2'), (0.807, 0.900, 'hull')):
        put(bay(F, H, u0, u1, 0.045, 0.715, 1, 1, via=(G,)), key, bev=e)
    for u0, u1, key in ((0.050, 0.500, 'hull'), (0.510, 0.600, 'hull'), (0.605, 0.800, 'hull2'), (0.807, 0.900, 'hull')):
        put(bay(F, H, u0, u1, 0.738, 1.0, 1, 1), key, bev=0.003 if Q else 0)
    put(bay(F, lambda u, c: H(u, c) + 0.0035, 0.907, 1.0, 0.0, 1.0, 1, by(2, 3, 4), via=(G,)), 'steel', 'polished', 0.003 if Q else 0)
    hinges(F, 0.7265, (0.12, 0.36, 0.58, 0.76), 0.0115)
    # armour plates: bodies a little thicker than the fin, so that both flanks carry one
    up = lambda u, c: H(u, c) + 0.0070
    for u0, u1, c0, c1 in ((0.040, 0.205, 0.085, 0.310), (0.275, 0.470, 0.090, 0.310), (0.275, 0.470, 0.370, 0.680)):
        put(bay(F, up, u0, u1, c0, c1, 1, 1), 'hull', bev=0.003 if Q else 0)
        for s in SIDES if Q else ():
            for u in (u0 + 0.022, u1 - 0.022):
                for c in (c0 + 0.028, c1 - 0.028):
                    bolt(flank(F, up, s, u, c) @ R('X', -HALF), 0.0092, key='chrome', alloy='polished')
    rows(F, H, (0.018, 0.218, 0.262, 0.488, 0.622, 0.784, 0.823, 0.885), 0.09, 0.69, by(2, 9, 14), 0.0056)
    louvre(0.150, 0.330, 7, flank(F, H, -1, 0.120, 0.530, -0.010), 'steel', 'titan', 38)
    a, b = flank(F, H, 1, 0.115, 0.575, 0.030).translation, flank(F, H, 1, 0.115, 0.800, 0.038).translation
    unit(0.080, 0.052, 0.170, flank(F, H, 1, 0.115, 0.520, 0.020), 4)
    if Q:
        ram(a, b, 0.0120, 0.5)
        put(box(0.016, 0.075, 0.032, T(b.x - 0.028, b.y, b.z)), 'steel', 'polished', 0.003)
        put(tube([flank(F, H, 1, 0.030, 0.42, 0.014).translation, flank(F, H, 1, 0.080, 0.44, 0.026).translation, flank(F, H, 1, 0.112, 0.475, 0.032).translation], 0.0075, bend=0.03), 'copper')
    put(box(0.034, 0.040, 0.150, T(0, 1.286, -2.455), (0.7, 0.9)), 'dark', 'graphite', 0.005 if Q else 0)
    put(box(0.020, 0.018, 0.100, T(0, 1.312, -2.460)), 'glow')
    put(box(0.026, 0.028, 0.012, T(0, 1.286, -2.534)), 'glow')
    for s in SIDES:
        put(prism([(0.420, 0.070), (0.560, 0.196), (0.720, 0.232), (1.720, 0.232), (1.860, 0.190), (1.950, 0.070)], -0.008, 0.008, T(s * 0.0680, 0, 0) @ R('Y', HALF)), 'dark', 'graphite', 0.004 if Q else 0)
        for z in by((), (-0.76, -0.98, -1.20, -1.42, -1.64), (-0.74, -0.92, -1.10, -1.28, -1.46, -1.64)):
            bolt(T(s * 0.0762, 0.196, z) @ R('Y', s * HALF), 0.0120, key='chrome', alloy='polished')
    wicks(F, (0.62, 0.74, 0.86))


# ================================================================ Nautil IX
@tail
def nautil_schwimmer():
    """Float beside the gondola: round in section, pointed at both ends, a skate below it, flanges where the two axles come through (z 0.476 and -0.872), its
    stern is a trim flap. Here the span runs along z and the chord from the keel to the crest; outer flank at +x."""
    F = plan([(0, 1.392, 0.053), (0.166, 0.873, -0.172), (1, -1.731, -0.220)], [(0, 1.392, 0.053), (0.600, -0.483, 0.262), (0.856, -1.282, 0.392), (1, -1.731, -0.220)])
    W = lambda u: 0.010 + 0.070 * min(1, u / 0.30) ** 0.7 * (1 if u < 0.80 else max(0.22, 1 - (u - 0.80) / 0.25))
    H = lambda u, c: W(u) * max(0.0, 1 - (2 * c - 1) ** 2) ** 0.62
    nc = by(4, 8, 14)
    e = 0.004 if Q else 0
    put(bay(F, H, 0.0, 0.160, 0.0, 1.0, by(2, 4, 8), nc), 'steel', 'anodised')
    for u0, u1, key in ((0.166, 0.380, 'hull'), (0.385, 0.600, 'hull'), (0.605, 0.728, 'hull'), (0.733, 0.856, 'hull2')):
        put(bay(F, H, u0, u1, 0.13, 1.0, by(1, 3, 6), nc), key, bev=e)
    put(bay(F, lambda u, c: H(u, c) * 1.03 + 0.002, 0.166, 0.975, 0.0, 0.122, by(2, 6, 12), by(2, 3, 5)), 'dark', 'graphite')
    put(bay(F, H, 0.868, 0.990, 0.13, 0.97, by(1, 3, 6), nc), 'hull', bev=0.003 if Q else 0)
    a, b = spot3(F, 0.862, 0.14), spot3(F, 0.862, 0.93)
    put(rod(0.0110, (b - a).length, at((a + b) / 2, b - a), by(6, 10, 18)), 'steel', 'polished')
    for t in (0.15, 0.5, 0.85) if Q else ():
        put(rod(0.0185, 0.060, at(a + (b - a) * t, b - a), by(6, 12, 20)), 'dark', 'graphite', 0.003)
    rows(F, H, (0.186, 0.364, 0.402, 0.584, 0.622, 0.712, 0.749, 0.841), 0.24, 0.90, by(2, 5, 8), 0.0058)
    # skate with its clamps and two lines of light
    put(box(0.050, 0.046, 2.360, T(0, -0.184, -0.361), (0.72, 0.99)), 'steel', 'graphite', 0.007 if Q else 0)
    put(box(0.032, 0.013, 2.300, T(0, -0.2135, -0.361)), 'steel', 'polished', 0.003 if Q else 0)
    for i in range(by(3, 7, 7)):
        z = 0.72 - i * 2.16 / by(2, 6, 6)
        put(box(0.092, 0.036, 0.056, T(0, -0.166, z)), 'dark', 'graphite', 0.005 if Q else 0)
        for s in SIDES if Q else ():
            bolt(T(s * 0.0465, -0.166, z) @ R('Y', s * HALF), 0.0092, key='chrome', alloy='polished')
    for s in SIDES:
        put(box(0.010, 0.013, 0.880, T(s * 0.0330, -0.1905, -0.840)), 'glow')
    # flanges of the axles
    for z in (0.476, -0.872):
        for s in SIDES:
            m = T(0, -0.008, z) @ R('Y', s * HALF)
            put(lathe([(0, 0.040), (0.150, 0.040), (0.150, 0.094), (0.118, 0.100), (0.104, 0.112), (0, 0.112)] if s > 0 else [(0.136, 0.040), (0.166, 0.040), (0.166, 0.092), (0.136, 0.092)], by(10, 26, 44), m, s < 0), 'steel', 'titan', 0.003 if Q else 0)
            for i in range(by(0, 8, 10)):
                q = i / by(1, 8, 10) * TAU
                bolt(m @ T(cos(q) * (0.132 if s > 0 else 0.151), sin(q) * (0.132 if s > 0 else 0.151), 0.096 if s > 0 else 0.092), 0.0085, key='chrome', alloy='polished')
        put(lathe([(0, 0.110), (0.050, 0.110), (0.042, 0.128), (0, 0.130)], by(6, 14, 26), T(0, -0.008, z) @ R('Y', HALF)), 'dark', 'graphite')
    louvre(0.130, 0.300, 7, flank(F, H, 1, 0.500, 0.52, -0.012), 'steel', 'titan', 38)
    M = flank(F, H, 1, 0.268, 0.56, 0.001)
    put(box(0.110, 0.009, 0.170, M), 'hull2', bev=0.003 if Q else 0)
    for x in SIDES if Q else ():
        for z in SIDES:
            bolt(M @ T(x * 0.040, 0.0045, z * 0.068) @ R('X', -HALF), 0.0066, key='chrome', alloy='polished')


@tail
def nautil_finne():
    """Fin of the gondola: aerofoil with a steel nose, two bays and a pale tip, rudder on three bearings."""
    F = plan([(0, -0.961, 0.339), (1, -1.719, 1.239)], [(0, -1.384, 0.208), (1, -1.952, 1.174)])
    H = lambda u, c: section(c) * (0.118 - 0.046 * u)
    nc = by(3, 7, 12)
    put(bay(F, H, 0.0, 0.985, 0, 0.075, by(2, 4, 8), by(2, 3, 6)), 'steel', 'anodised')
    for u0, u1, key in ((0.0, 0.355, 'hull'), (0.363, 0.700, 'hull'), (0.708, 0.985, 'hull2')):
        put(bay(F, H, u0, u1, 0.082, 0.655 if key == 'hull' else 1.0, by(1, 2, 4), nc), key, bev=0.0035 if Q else 0)
    put(bay(F, H, 0.0, 0.110, 0.670, 1.0, 1, by(2, 3, 5)), 'hull', bev=0.003 if Q else 0)
    put(bay(F, H, 0.120, 0.698, 0.690, 1.0, by(1, 2, 4), by(2, 3, 5)), 'hull2', bev=0.003 if Q else 0)
    put(bay(F, lambda u, c: H(u, c) * 0.8, 0.984, 1.0, 0.02, 0.98, 1, nc), 'dark', 'graphite', 0.002 if Q else 0)
    hinges(F, 0.6725, (0.20, 0.42, 0.62), 0.0095)
    rows(F, H, (0.022, 0.334, 0.384, 0.680, 0.730, 0.960), 0.13, 0.62, by(2, 6, 9), 0.0050)
    wicks(F, (0.76, 0.92))


@tail
def nautil_steg():
    """Crossbar between the two fins: a small wing with clamps at its ends and a slit of light at its rear edge."""
    put(slat(-0.735, 0.735, 0.340, T(), 0.135, 0.03), 'steel', 'titan')
    for x in (-0.700, -0.245, 0.245, 0.700):
        put(slat(x - 0.026, x + 0.026, 0.356, T(0, 0, 0.004), 0.190, 0.03), 'dark', 'graphite')
        for z in (0.060, -0.030) if Q else ():
            bolt(T(x, 0.0365 - (0.030 - z) * 0.03, z) @ R('X', -HALF), 0.0085, key='chrome', alloy='polished')
    put(box(0.300, 0.010, 0.012, T(0, 0.004, -0.168)), 'glow')


# ================================================================ Helix Q-7
@tail
def helix_finne():
    """Fin on the outrigger: nose, spar and four ribs stand open, bored skins sit deeper between them, the rudder hangs behind the spar."""
    F = plan([(0, -1.080, -0.012), (1, -1.976, 0.813)], [(0, -1.969, 0.064), (1, -2.207, 0.966)])
    H = lambda u, c: section(c * 0.92 + 0.06) * (0.128 - 0.066 * u)
    nc = by(2, 5, 9)
    beam = lambda u, c: H(u, c) + 0.004
    put(bay(F, beam, 0.0, 0.990, 0, 0.085, by(2, 4, 8), by(2, 3, 6)), 'steel', 'graphite')
    put(bay(F, beam, 0.0, 0.990, 0.640, 0.712, by(1, 3, 6), 1), 'steel', 'graphite', 0.003 if Q else 0)
    for u0, u1 in ((0.0, 0.040), (0.322, 0.362), (0.622, 0.660), (0.940, 0.990)):
        put(bay(F, beam, u0, u1, 0.090, 0.636, 1, nc), 'dark', 'graphite', 0.003 if Q else 0)
    bores = {0: ((0.12, 0.24), (0.12, 0.40), (0.12, 0.55), (0.25, 0.24), (0.25, 0.40), (0.25, 0.55)), 1: ((0.43, 0.24), (0.43, 0.40), (0.43, 0.55), (0.555, 0.40)), 2: ((0.74, 0.30), (0.74, 0.50), (0.86, 0.40))}
    for k, (u0, u1, r) in enumerate(((0.046, 0.316, 0.036), (0.368, 0.616, 0.032), (0.666, 0.934, 0.024))):
        cut = [rod(r, 0.4, T(0, F(u, c)[1], F(u, c)[0]) @ TOX, by(6, 12, 22)) for u, c in bores[k]] if Q else ()
        put(bay(F, lambda u, c: H(u, c) * 0.80, u0, u1, 0.092, 0.634, 1, nc), 'hull', cut=cut)   # (no chamfer: with the bores it turned faces over)
    # what the bores show
    put(bay(F, lambda u, c: H(u, c) * 0.34, 0.02, 0.96, 0.09, 0.64, 1, nc), 'dark', 'graphite')
    for u0, u1, key in ((0.060, 0.470, 'hull'), (0.480, 0.900, 'hull2')):
        put(bay(F, H, u0, u1, 0.742, 1.0, by(1, 2, 4), by(1, 3, 5)), key, bev=0.003 if Q else 0)
    hinges(F, 0.7270, (0.14, 0.40, 0.56, 0.82), 0.0090)
    rows(F, beam, (0.020, 0.342, 0.641, 0.965), 0.13, 0.60, by(2, 6, 9), 0.0052)
    if Q:   # cable along the spar
        put(tube([flank(F, beam, 1, u, 0.675, 0.006).translation for u in (0.03, 0.35, 0.65, 0.93)], 0.0065, bend=0.05), 'copper')
    z, y = F(1.0, 0.55)
    put(box(0.020, 0.022, 0.120, T(0, y + 0.004, z)), 'dark', 'graphite', 0.003 if Q else 0)
    put(box(0.012, 0.010, 0.080, T(0, y + 0.019, z)), 'glow')
    wicks(F, (0.62, 0.78))
