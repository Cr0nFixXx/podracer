# The four engines of plan step 3ZC, second draft (issue 32, 29.12.2026). The first one drew the names: horns for the Widder, a shell for the
# Nautil, a beak for the Kestrel, a spiral for the Helix, and looked like a cartoon. Here every shape follows from what the part does. Own designs.
#
#   Widder W-3    V-ten with two turbochargers in the valley between the banks, a welded crash cage in front
#   Nautil IX     centrifugal compressor behind a wire cage, nine combustion cans in the open
#   Kestrel VX-9  raked two-dimensional intake with a movable ramp, three bare turbine stages between tie rods
#   Helix Q-7     lattice girder with five bare stages, a wound coil ring round four of them
#
# Runs in the namespace of triebwerk.py. Angles `a` are degrees from the top towards +x, seen from behind the nose.

P_ = lambda a, r, z: Vector((sin(rad(a)) * r, cos(rad(a)) * r, z))
S_ = lambda a: R('Z', -rad(a))   # y points outwards at that angle


# ---------------------------------------------------------------- small parts, true to scale
def at(p, d):
    return Matrix.Translation(Vector(p)) @ Vector(d).to_track_quat('Z', 'Y').to_matrix().to_4x4()


def bar(a, b, r, key='steel', alloy='graphite', n=None, r2=None):
    a, b = Vector(a), Vector(b)
    return put(rod(r, (b - a).length, at((a + b) / 2, b - a), n or by(5, 8, 12), r2), key, alloy)


def band(p, d, r, w=0.030, key='dark', alloy='graphite'):
    """hose clamp with its screw"""
    if Q:
        m = at(p, d)
        put(lathe([(r * 0.96, -w / 2), (r + 0.009, -w / 2), (r + 0.009, w / 2), (r * 0.96, w / 2)], by(6, 10, 16), m, True), key, alloy)
        put(box(0.024, 0.036, w * 0.8, m @ T(0, r + 0.020, 0)), 'steel', 'titan')


def pipe(pts, r, key='steel', alloy='titan', bands=(), bend=None, n=None):
    if not Q and r < 0.0135:   # („Hoch" does without the thin lines)
        return
    put(tube(pts, r, None, n, bend), key, alloy)
    for i, t in bands:
        a, b = Vector(pts[i]), Vector(pts[i + 1])
        band(a.lerp(b, t), b - a, r)


def stud(m, r=0.010):
    """rivet, y of `m` looks out of the sheet"""
    if Q:
        put(box(2 * r, r * 0.9, 2 * r, m @ T(0, r * 0.4, 0), (0.55, 0.55)), 'steel', 'titan')


def ring(r0, r1, z0, z1, key='steel', alloy='graphite', n=None, bev=0.004, m=None):
    return put(lathe([(r0, z0), (r1, z0), (r1, z1), (r0, z1)], n or by(16, 40, 64), m, True), key, alloy, bev if Q else 0)


def bolted(r0, r1, z, t, count, key='steel', alloy='graphite', m=None, n=None):
    """flange with its bolts"""
    ring(r0, r1, z - t / 2, z + t / 2, key, alloy, n, 0.004, m)
    k = by(0, count, count)
    for i in range(k):
        a = (i + 0.5) / k * TAU
        q = (r0 + r1) / 2 + (r1 - r0) * 0.16
        bolt((m or Matrix()) @ T(cos(a) * q, sin(a) * q, z + t / 2), 0.0105, 0.010, 'chrome', 'polished')


def shell(a0, a1, r, z0, z1, key, th=0.020, r2=None, gap=0.19, alloy='own', cut=()):
    """sheet bent round the engine, riveted along its edge"""
    put(arc(r, a0, a1, z0, z1, th, r2=r2), key, alloy, 0.004 if Q else 0, cut=cut)
    if not Q or not gap:
        return
    r2 = r if r2 is None else r2
    q = lambda z: r + (r2 - r) * (z - z0) / (z1 - z0)
    da, nz, na = math.degrees(0.030 / r), max(1, round((z1 - z0) / gap)), max(1, round(rad(a1 - a0) * r / gap))
    for i in range(nz + 1):
        z = z0 + 0.028 + (z1 - z0 - 0.056) * i / nz
        for a in (a0 + da, a1 - da):
            stud(S_(a) @ T(0, q(z), z), 0.0085)
    for i in range(1, na):
        a = a0 + da + (a1 - a0 - 2 * da) * i / na
        for z in (z0 + 0.028, z1 - 0.028):
            stud(S_(a) @ T(0, q(z), z), 0.0085)


def ram(a, b, r=0.024, t=0.56):
    """hydraulic cylinder between two eyes"""
    a, b = Vector(a), Vector(b)
    c = a.lerp(b, t)
    bar(a, c, r, 'dark', 'graphite')
    bar(c, b, r * 0.5, 'chrome', 'polished')
    band(c - (b - a) * 0.02, b - a, r, 0.026, 'steel', 'titan')


def unit(w, h, d, m, fins=5, key='dark', alloy='graphite'):
    """control box: cooling fins, two plugs with their looms, y looks out"""
    put(box(w, h, d, m, (0.94, 0.96)), key, alloy, 0.008 if Q else 0)
    for i in range(by(0, fins, fins + 2)):
        put(box(w * 0.80, 0.020, 0.010, m @ T(0, h / 2 + 0.008, d * (i / (by(1, fins, fins + 2) - 1) - 0.5) * 0.7)), 'steel', 'graphite')
    if Q:
        for x in (-w * 0.26, w * 0.26):
            put(rod(0.017, 0.050, m @ T(x, 0, d / 2 + 0.02), 8), 'copper', 'brass')
            put(tube([m @ Vector((x, 0, d / 2 + 0.04)), m @ Vector((x, -0.01, d / 2 + 0.10)), m @ Vector((x * 0.4, -h * 0.7, d / 2 + 0.13))], 0.011, None, 6), 'dark')


def drill(xs, zs, r, m=None):
    """round lightening holes through a flap: across, behind the hinge"""
    return [rod(r, 0.5, (m or Matrix()) @ T(x, 0, -z) @ TOY, by(6, 10, 16)) for z in zs for x in xs]


def slots(xs, zs, w, l, m=None):
    return [box(w, 0.5, l, (m or Matrix()) @ T(x, 0, -z)) for z in zs for x in xs]


def brake(l, w0, w1, key, key2, cut, eyes, sag=0.0, ribs=(-0.3, 0.3), cross=5, edge=0.07, stripe=(0.80, 0.90)):
    """Dive brake: a drilled sheet on hat ribs, knuckles at the hinge, a bracket for every ram, a scraped trailing edge.
    `ribs`, `eyes` = places across as a share of the width and as (x, z)"""
    m = R('X', -math.atan2(sag, l))
    line = [(-w0 / 2, 0.0), (w0 / 2, 0.0), (w0 * 0.51, l * 0.10), (w1 / 2, l * 0.90), (w1 / 2 - 0.05, l), (0.05 - w1 / 2, l), (-w1 / 2, l * 0.90), (-w0 * 0.51, l * 0.10)]
    put(slab(line, -0.020, 0.0, m), key, bev=0.004 if Q else 0, cut=cut(m))
    w = lambda z: w0 + (w1 - w0) * z / l
    if stripe:
        a, b = stripe[0] * l, stripe[1] * l
        put(slab([(-w(a) / 2 + 0.012, a), (w(a) / 2 - 0.012, a), (w(b) / 2 - 0.012, b), (-w(b) / 2 + 0.012, b)], 0.0, 0.005, m), key2)
    put(slab([(-w1 / 2 + 0.05, l - edge * 0.35), (w1 / 2 - 0.05, l - edge * 0.35), (w1 / 2 - 0.06, l + 0.012), (0.06 - w1 / 2, l + 0.012)], -0.026, 0.006, m), 'steel', 'polished')
    for x in ribs:
        put(box(0.030, 0.040, l * 0.88, m @ T(x * (w0 + w1) / 2, -0.039, -l * 0.48), (0.7, 1)), 'steel', 'graphite')
    for i in range(by(2, cross, cross)):
        z = l * (0.12 + 0.76 * i / (by(2, cross, cross) - 1))
        put(box(w(z) * 0.90, 0.028, 0.022, m @ T(0, -0.034, -z)), 'steel', 'graphite')
    k = by(3, 7, 7)
    for i in range(k):
        put(rod(0.021, w0 / k * 0.92, T(w0 * ((i + 0.5) / k - 0.5), -0.012, 0) @ TOX, by(6, 10, 16)), 'steel' if i % 2 else 'dark', 'titan' if i % 2 else 'graphite')
    for x, z in eyes:
        for d in (-0.024, 0.024):
            put(box(0.010, 0.070, 0.075, m @ T(x + d, -0.050, -z)), 'steel', 'titan')
        bar(m @ Vector((x - 0.036, -0.062, -z)), m @ Vector((x + 0.036, -0.062, -z)), 0.010, 'chrome', 'polished', 6)
    if Q:
        nz = max(3, round(l / 0.20))
        for i in range(nz + 1):
            z = 0.05 + (l * 0.88 - 0.05) * i / nz
            for s in SIDES:
                stud(m @ T(s * (w(z) / 2 - 0.020), 0, -z), 0.0075)


def rudder_blade(h, c0, c1, key, t=0.030, sweep=0.05):
    """Rudder: wedge on a torque tube with three bearings, a scraped edge, a small balance horn"""
    hexa = [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
    a, b = 0.03, h
    put(raw([(a, -t, 0), (a, t, 0), (b, t * 0.55, 0), (b, -t * 0.55, 0), (a, -0.008, -c0 * 0.90), (a, 0.008, -c0 * 0.90), (b, 0.006, -c1 * 0.90 - sweep), (b, -0.006, -c1 * 0.90 - sweep)], hexa), key, bev=0.004 if Q else 0)
    put(raw([(a, -0.008, -c0 * 0.90), (a, 0.008, -c0 * 0.90), (b, 0.006, -c1 * 0.90 - sweep), (b, -0.006, -c1 * 0.90 - sweep), (a, -0.004, -c0), (a, 0.004, -c0), (b, 0.004, -c1 - sweep), (b, -0.004, -c1 - sweep)], hexa), 'steel', 'polished')
    put(box(0.035, t * 1.9, c1 * 0.95, T(b + 0.010, 0, -c1 * 0.42 - sweep * 0.5)), 'steel', 'graphite', 0.004 if Q else 0)
    put(rod(0.020, h, T(h / 2, 0, 0.004) @ TOX, by(6, 10, 16)), 'steel', 'polished')
    for x in (0.10, 0.50, 0.90) if Q else ():
        put(rod(0.032, 0.045, T(x * h, 0, 0.004) @ TOX, by(6, 12, 18)), 'dark', 'graphite')


HEXA = [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]


def fin(m, h, z, t, key, foot=0.10):
    """Fixed fin, y outwards: `z` = root front, root back, tip front, tip back · `t` = half thickness at root and tip"""
    put(raw([m @ Vector(p) for p in [(-t[0], 0, z[0]), (t[0], 0, z[0]), (t[0], 0, z[1]), (-t[0], 0, z[1]), (-t[1], h, z[2]), (t[1], h, z[2]), (t[1], h, z[3]), (-t[1], h, z[3])]], HEXA), key, bev=0.005)
    put(box(foot, 0.050, abs(z[1] - z[0]) + 0.08, m @ T(0, 0.012, (z[0] + z[1]) / 2)), 'steel', 'graphite', 0.008 if Q else 0)
    if Q:
        for i in range(5):
            u = (i + 0.5) / 5
            for s in SIDES:
                bolt(m @ T(s * foot * 0.40, 0.037, z[0] + (z[1] - z[0]) * u) @ TOY, 0.009, 0.007)


# ================================================================ Widder W-3
def widder_lader():
    """Two turbochargers in the hot valley between the banks, a ribbed plenum under them, a runner to every barrel."""
    pr = [(0.25, 0.46), (0.30, 0.60), (0.27, 0.82), (0.20, 0.90), (-0.20, 0.90), (-0.27, 0.82), (-0.30, 0.60), (-0.25, 0.46)]
    put(prism(pr, -0.80, 1.96), 'steel', 'graphite', 0.014)
    k = by(6, 13, 15)
    for i in range(k):
        z = -0.72 + 2.6 * i / (k - 1)
        put(prism([(x * 1.05, 0.68 + (y - 0.68) * 1.09) for x, y in pr], z - 0.012, z + 0.012), 'steel', 'graphite', 0.004 if Q else 0)
    for z in (-0.82, 1.98):
        put(prism([(x * 1.12, 0.68 + (y - 0.68) * 1.14) for x, y in pr], z - 0.022, z + 0.022), 'steel', 'titan', 0.006 if Q else 0)
    pipe([(0, 0.68, 1.98), (0, 0.68, 2.20), (0, 0.62, 2.44)], 0.125, 'dark', 'graphite', [(0, 0.5)], 0.2, by(7, 14, 22))
    for s in SIDES:
        for i, z in enumerate(BORE):
            a = bank_frame(s, z) @ Vector((-s * 0.24, 0.97, 0.0))
            z0 = max(z, -0.68)
            pipe([(s * 0.22, 0.64, z0), (s * 0.34, 0.66, z0 + (z - z0) * 0.5), a], 0.056, 'steel', 'titan' if i % 2 else 'own', [(1, 0.35)])
        c = Vector((s * 0.30, 1.20, 0.0))
        # compressor: scroll, bell mouth, seven blades and the nut
        put(hoop(0.140, 0.066, T(c.x, c.y, 1.10), by(10, 22, 36), by(6, 10, 14)), 'steel', 'own')
        put(lathe([(0, 1.02), (0.17, 1.02), (0.17, 1.06), (0.09, 1.10), (0, 1.10)], by(10, 22, 36), T(c.x, c.y, 0)), 'steel', 'graphite')
        put(lathe([(0.092, 1.12), (0.112, 1.12), (0.108, 1.24), (0.142, 1.34), (0.134, 1.36), (0.094, 1.25)], by(10, 24, 40), T(c.x, c.y, 0), True), 'steel', 'polished')
        put(lathe([(0, 1.13), (0.034, 1.13), (0.030, 1.24), (0.012, 1.28), (0, 1.28)], by(6, 12, 18), T(c.x, c.y, 0)), 'chrome', 'polished')
        for i in range(by(0, 9, 11)):
            put(blade(0.030, 0.090, (0.05, 0.06), (0.5, 1.0), 0.05, T(c.x, c.y, 1.19) @ R('Z', i / by(1, 9, 11) * TAU)), 'steel', 'titan')
        # bearing case with its oil lines, V-band, turbine scroll gone blue with heat
        put(lathe([(0, 0.80), (0.075, 0.80), (0.085, 0.86), (0.062, 0.91), (0.085, 0.97), (0.10, 1.03), (0, 1.03)], by(8, 16, 26), T(c.x, c.y, 0)), 'dark', 'graphite')
        pipe([(c.x, c.y + 0.07, 0.91), (c.x, c.y + 0.16, 0.91), (c.x - s * 0.14, c.y + 0.15, 0.86), (c.x - s * 0.20, 0.92, 0.80)], 0.013, 'copper', 'own')
        put(hoop(0.128, 0.062, T(c.x, c.y, 0.72), by(10, 22, 36), by(6, 10, 14)), 'steel', 'burnt')
        ring(0.10, 0.155, 0.785, 0.815, 'steel', 'titan', by(10, 20, 32), 0.003, T(c.x, c.y, 0))
        put(lathe([(0, 0.64), (0.115, 0.64), (0.125, 0.70), (0, 0.72)], by(8, 18, 30), T(c.x, c.y, 0)), 'steel', 'burnt')
        # waste pipe back and up, wrapped where it passes the plenum
        w = [(c.x, c.y, 0.68), (c.x, c.y + 0.02, 0.30), (s * 0.36, 1.23, -0.12), (s * 0.46, 1.36, -0.50)]
        pipe(w, 0.086, 'steel', 'burnt', [(1, 0.15), (1, 0.85)], 0.2, by(7, 14, 22))
        mouth(Vector(w[-1]), Vector(w[-1]) - Vector(w[-2]), 0.086)
        for i in range(by(0, 9, 12)):   # heat wrap
            t = i / by(1, 9, 12)
            band(Vector(w[0]).lerp(Vector(w[1]), 0.12 + t * 0.8), Vector(w[1]) - Vector(w[0]), 0.084, 0.022, 'dark', 'burnt')
        # feed from the stacks, charge pipe down into the plenum, blow-off valve
        pipe([(s * 0.66, 0.92, 0.74), (s * 0.56, 1.08, 0.73), (c.x + s * 0.13, c.y - 0.02, 0.72)], 0.055, 'steel', 'burnt', (), 0.10)
        pipe([(c.x + s * 0.13, c.y - 0.05, 1.10), (s * 0.54, 1.02, 1.24), (s * 0.44, 0.84, 1.56), (s * 0.20, 0.76, 1.70)], 0.060, 'steel', 'titan', [(1, 0.18), (1, 0.82)], 0.16, by(6, 12, 20))
        put(lathe([(0, 0), (0.040, 0), (0.044, 0.05), (0.030, 0.07), (0.046, 0.09), (0.046, 0.13), (0, 0.14)], by(7, 14, 22), at((s * 0.50, 0.95, 1.40), (s * 0.7, 0.7, 0.1))), 'copper', 'brass')
        for z in (0.86, 1.00):   # cradle
            put(box(0.040, 0.24, 0.030, T(c.x - s * 0.02, 1.00, z), (0.7, 1)), 'steel', 'graphite', 0.004 if Q else 0)
        # crash dampers from the collar into the crankcase
        ram((s * 0.86, 0.02, 2.44), (s * 0.60, -0.10, 1.84), 0.040, 0.5)
    unit(0.30, 0.09, 0.30, T(0, 0.985, 1.62), 5)
    unit(0.22, 0.07, 0.22, T(0, 0.970, -0.50), 4)
    pipe([(0.05, 1.0, 1.42), (0.05, 0.99, 0.6), (-0.04, 0.97, -0.2), (-0.04, 0.96, -0.38)], 0.018, 'dark', 'own', [(0, 0.3), (0, 0.7), (1, 0.4)])
    pipe([(-0.03, 1.0, 1.42), (-0.03, 0.98, 0.5), (0.05, 0.96, -0.3)], 0.011, 'copper', 'brass')


def widder_ramme():
    """Crash cage: bent and welded pipe on four posts, gussets, a skid plate with a scraped edge, two shackles."""
    for y, x, d, r in ((-0.58, 0.96, 0.0, 0.078), (0.44, 0.88, -0.10, 0.058)):
        pts = [(-x, y * 0.94, 3.24 + d), (-x * 0.98, y, 3.56 + d), (-x * 0.60, y * 1.02, 3.88 + d), (x * 0.60, y * 1.02, 3.88 + d), (x * 0.98, y, 3.56 + d), (x, y * 0.94, 3.24 + d)]
        pipe(pts, r, 'steel', 'graphite', (), 0.22, by(6, 12, 18))
        for s in SIDES:
            put(rod(r * 1.7, 0.05, T(s * x, y * 0.94, 3.26 + d), by(8, 16, 26)), 'steel', 'graphite', 0.006 if Q else 0)
    for x in (-0.50, -0.17, 0.17, 0.50):
        bar((x, -0.55, 3.88), (x * 0.94, 0.43, 3.78), 0.036, 'steel', 'graphite')
        if Q:
            for y, z, u in ((-0.49, 3.87, 1), (0.37, 3.785, -1)):
                put(prism([(0, 0), (0.10 * u, 0), (0, 0.10 * u)], -0.006, 0.006, T(x, y, z - 0.02) @ R('Y', HALF) @ R('Z', HALF)), 'steel', 'graphite')
    for s in SIDES:
        bar((s * 0.74, -0.58, 3.74), (s * 0.88, 0.02, 3.40), 0.030, 'steel', 'graphite')
        bar((s * 0.88, 0.02, 3.40), (s * 0.76, 0.44, 3.62), 0.030, 'steel', 'graphite')
        put(hoop(0.058, 0.017, T(s * 0.40, -0.66, 3.955) @ R('Y', HALF), by(10, 18, 28), by(5, 7, 10)), 'copper', 'brass')
        put(box(0.09, 0.09, 0.06, T(s * 0.40, -0.60, 3.93)), 'steel', 'graphite', 0.006 if Q else 0)
        put(tube([(s * 0.78, -0.96, 3.24), (s * 0.70, -1.02, 2.6), (s * 0.42, -0.98, 1.9)], 0.042), 'steel', 'graphite')
    sk = [(-0.66, 3.86), (-0.92, 3.72), (-1.06, 3.38), (-1.08, 2.78), (-1.105, 2.78), (-1.085, 3.39), (-0.94, 3.745), (-0.675, 3.89)]
    put(loft([[(x, y, z) for y, z in sk] for x in (-0.80, -0.27, 0.27, 0.80)]), 'hull2', bev=0.005 if Q else 0)
    put(loft([[(x, y, z) for y, z in ((-0.64, 3.855), (-0.735, 3.815), (-0.75, 3.845), (-0.645, 3.89))] for x in (-0.82, 0.82)]), 'steel', 'polished')
    for x in by((-0.6, 0, 0.6), (-0.74, -0.44, -0.15, 0.15, 0.44, 0.74), (-0.74, -0.44, -0.15, 0.15, 0.44, 0.74)):
        put(box(0.035, 0.030, 0.62, T(x, -1.095, 3.08)), 'steel', 'graphite', 0.004 if Q else 0)
        for z, y in ((3.56, -1.01), (3.30, -1.09), (2.86, -1.105)) if Q else ():
            stud(T(x + 0.07, y, z) @ R('X', math.pi if z < 3.5 else rad(118)), 0.013)


# ================================================================ Nautil IX
CANS = [20 + 40 * i for i in range(9)]   # the gaps lie at 0, 40, 80 …: lids and tie rods use them


def nautil_motor():
    """Centrifugal compressor behind a wire cage. Nine elbows turn the air into nine cans that hang free between two flanges."""
    n = by(18, 44, 72)
    put(lathe([(0, -1.62), (0.40, -1.62), (0.33, -0.7), (0.27, 0.8), (0.36, 1.55), (0, 1.55)], by(10, 20, 32)), 'dark', 'graphite')
    for z, r in ((-1.1, 0.365), (-0.6, 0.325), (-0.1, 0.305), (0.4, 0.29), (0.9, 0.285)) if Q else ():
        ring(r - 0.02, r + 0.030, z - 0.014, z + 0.014, 'steel', 'graphite', by(10, 20, 32), 0.003)
    # compressor case: a split casting with ribs on both faces
    put(lathe([(0.30, 1.50), (0.62, 1.54), (0.92, 1.72), (0.985, 1.84), (0.99, 2.13), (0.945, 2.26), (0.74, 2.38), (0.66, 2.42), (0.60, 2.34), (0.30, 2.24)], n, None, True), 'steel', 'graphite', 0.006 if Q else 0)
    bolted(0.96, 1.060, 1.985, 0.055, 27, 'steel', 'titan', None, n)
    ring(0.965, 1.022, 1.925, 1.953, 'steel', 'graphite', n)
    for i in range(by(9, 27, 36)):
        a = i / by(9, 27, 36) * 360
        put(box(0.014, 0.25, 0.050, S_(a) @ T(0, 0.845, 2.325) @ R('X', rad(-30)), (1, 0.6)), 'steel', 'graphite')
        if i % 3 == 1 or not Q:
            put(box(0.016, 0.30, 0.055, S_(a) @ T(0, 0.775, 1.605) @ R('X', rad(30)), (1, 0.6)), 'steel', 'graphite')
    for i in range(6):   # painted face, one field left bare
        if i != 4:
            shell(i * 60 + 4, i * 60 + 56, 0.968, 2.262, 2.372, 'hull2' if i == 1 else 'hull', 0.016, 0.780, 0.15)
    shell(-52, 52, 1.004, 1.74, 1.915, 'hull', 0.016, 1.004, 0.16)
    shell(128, 232, 1.004, 1.74, 1.915, 'hull2', 0.016, 1.004, 0.16)
    # mouth: rolled lip on eight ribs, wire cage behind it, the air comes from the front and from all sides
    put(lathe([(0.665, 2.95), (0.690, 3.05), (0.745, 3.09), (0.800, 3.055), (0.815, 2.96), (0.79, 2.90), (0.70, 2.90)], n, None, True), 'steel', 'titan')
    ring(0.775, 0.826, 2.79, 2.885, 'hull', 'own', n)
    for i in range(8):
        put(box(0.026, 0.050, 0.50, S_(i * 45 + 22.5) @ T(0, 0.775, 2.62) @ R('X', rad(-5)), (0.6, 1)), 'steel', 'graphite', 0.004 if Q else 0)
    for i in range(by(16, 48, 64)):
        a = i / by(16, 48, 64) * 360
        bar(P_(a, 0.752, 2.40), P_(a, 0.798, 2.82), by(0.010, 0.0055, 0.005), 'steel', 'titan', by(3, 4, 6))
    for z, r in ((2.48, 0.762), (2.58, 0.773), (2.68, 0.784)):
        put(hoop(r, 0.0075, T(0, 0, z), n, by(3, 5, 8)), 'steel', 'titan')
    for a in (60, 180, 300):
        bar(P_(a, 0.10, 2.90), P_(a, 0.70, 2.98), 0.020, 'steel', 'graphite', None, 0.028)
    put(lathe([(0.0, 2.80), (0.12, 2.80), (0.13, 2.93), (0.08, 3.00), (0, 3.02)], by(8, 20, 32)), 'steel', 'graphite', 0.004 if Q else 0)
    # nine elbows, nine cans
    for i, a in enumerate(CANS):
        pipe([P_(a, 0.80, 1.66), P_(a, 0.965, 1.47), P_(a, 0.915, 1.20), P_(a, 0.70, 0.96)], 0.108, 'steel', 'own' if i % 2 else 'titan', (), 0.24, by(7, 14, 22))
        A, B = P_(a, 0.690, 1.02), P_(a, 0.565, -1.52)
        m, L = at(A, B - A), (B - A).length
        prof = [(0, 0), (0.085, 0.0), (0.130, 0.045), (0.158, 0.15), (0.160, 0.34)]
        k = by(1, 5, 7)
        for j in range(k):
            z = 0.46 + j * 0.92 / k
            prof += [(0.160, z), (0.149, z + 0.030), (0.149, z + 0.062), (0.160, z + 0.092)]
        put(lathe(prof + [(0.162, 1.46), (0.146, 1.76), (0.118, 2.14), (0.112, L), (0, L)], by(9, 20, 32), m), 'steel', ('burnt', 'titan', 'own')[i % 3])
        bolted(0.150, 0.192, 0.34, 0.030, 8, 'steel', 'graphite', m, by(9, 20, 32))
        bolted(0.150, 0.190, 1.46, 0.028, 8, 'steel', 'graphite', m, by(9, 20, 32))
        ring(0.105, 0.150, L - 0.05, L, 'steel', 'graphite', by(9, 18, 30), 0.003, m)
        bar(P_(a + 12, 0.655, 0.44), P_(a + 28, 0.655, 0.44), 0.036, 'steel', 'burnt')   # cross-lighting tube
        bar(P_(a + 13, 0.660, 0.44), P_(a + 16, 0.657, 0.44), 0.047, 'steel', 'graphite')
        pipe([P_(a, 0.905, 0.80), P_(a, 0.895, 0.74), P_(a, 0.835, 0.68)], 0.010, 'copper', 'own')
        if i % 3 == 0:   # igniter and its lead
            put(rod(0.020, 0.10, at(P_(a - 6, 0.86, 0.50), P_(a - 6, 1, 0)), by(5, 8, 12)), 'copper', 'brass')
            pipe([P_(a - 6, 0.91, 0.50), P_(a - 6, 0.94, 0.42), P_(a - 18, 0.86, 0.30), P_(a - 20, 0.72, 0.10)], 0.0095, 'dark')
    put(hoop(0.905, 0.017, T(0, 0, 0.80), n, by(4, 7, 10)), 'copper', 'own')
    put(hoop(0.822, 0.011, T(0, 0, -0.34), n, by(4, 6, 8)), 'steel', 'titan')
    for a in (40, 160, 200, 320):   # tie rods with turnbuckles
        p, q = P_(a, 0.955, 1.70), P_(a, 0.735, -1.52)
        bar(p, q, 0.016, 'steel', 'polished')
        bar(p.lerp(q, 0.45), p.lerp(q, 0.55), 0.030, 'steel', 'graphite', 6)
    # turbine case, stern: stepped barrel, painted sheets, the comb that carries the rudder
    put(lathe([(0.30, -1.50), (0.690, -1.50), (0.730, -1.58), (0.725, -1.80), (0.670, -1.92), (0.655, -2.18), (0.30, -2.18)], n, None, True), 'steel', 'burnt', 0.006 if Q else 0)
    bolted(0.66, 0.765, -1.535, 0.050, 27, 'steel', 'graphite', None, n)
    for z in (-1.68, -1.76):
        ring(0.70, 0.752, z - 0.011, z + 0.011, 'steel', 'titan', n, 0.003)
    put(lathe([(0.30, -2.16), (0.70, -2.16), (0.70, -2.42), (0.66, -2.46), (0.66, -2.74), (0.62, -2.78), (0.62, -3.02), (0.58, -3.06), (0.58, -3.24), (0.48, -3.24), (0.48, -2.3), (0.30, -2.3)], n, None, True), 'steel', 'titan', 0.006 if Q else 0)
    for z, r in ((-2.18, 0.70), (-2.76, 0.65), (-3.20, 0.58)):
        bolted(r - 0.03, r + 0.045, z, 0.045, 18, 'steel', 'graphite', None, n)
    for a in range(0, 360, 60):
        shell(a + 4, a + 56, 0.735, -2.68, -2.26, 'hull2' if a in (60, 240) else 'hull', 0.018, None, 0.14)
    put(plate([(z - 1.30, y) for z, y in [(-0.55, 0.58), (-0.95, 1.10), (-1.22, 1.34), (-1.36, 1.38), (-1.36, 0.58)]], 0.05, 0), 'hull', bev=0.007)
    for s in SIDES:
        fin(S_(s * 90) @ T(0, 0.60, 0), 0.60, (-2.0, -2.62, -2.38, -2.62), (0.035, 0.016), 'hull2', 0.12)
        put(lathe([(0, -0.34), (0.05, -0.33), (0.082, -0.26), (0.082, 0.26), (0.05, 0.33), (0, 0.34)], by(8, 16, 26), Matrix.Translation(P_(s * 148, 0.84, -1.84))), 'copper', 'brass')
        for z in (-2.00, -1.68):
            ring(0.080, 0.094, -0.014, 0.014, 'dark', 'graphite', by(8, 16, 26), 0, Matrix.Translation(P_(s * 148, 0.84, z)))
        pipe([P_(s * 148, 0.84, -1.52), P_(s * 148, 0.90, -1.38), P_(s * 160, 0.88, -0.6), P_(s * 163, 0.92, 0.6), P_(s * 165, 0.98, 1.60)], 0.017, 'copper', 'own', [(2, 0.2), (2, 0.8)])
    # gear case with starter and two pumps under the compressor
    put(box(0.52, 0.17, 0.46, T(0, -1.075, 1.80), (1.14, 1)), 'steel', 'graphite', 0.016)
    for x, r, l in ((-0.16, 0.075, 0.34), (0.15, 0.062, 0.26)):
        put(lathe([(0, 0), (r, 0), (r, -l * 0.7), (r * 0.7, -l), (0, -l)], by(8, 16, 26), T(x, -1.09, 1.57)), 'dark', 'graphite', 0.004 if Q else 0)
        put(lathe([(0, 0), (r * 0.8, 0), (r * 0.8, 0.10), (0, 0.12)], by(8, 16, 26), T(x, -1.09, 2.03)), 'copper', 'brass')
    for i in range(by(0, 6, 7)):
        put(box(0.46, 0.022, 0.012, T(0, -1.170, 1.62 + i * 0.06)), 'steel', 'graphite')
    pipe([(0.16, -1.09, 1.36), (0.20, -1.03, 1.18), (0.26, -0.98, 0.7), (0.24, -0.94, 0.40)], 0.022, 'steel', 'titan', [(1, 0.4)])
    pipe([(-0.18, -1.09, 1.28), (-0.22, -1.03, 1.10), (-0.26, -0.98, 0.7), (-0.24, -0.94, 0.40)], 0.022, 'dark', 'own', [(1, 0.4)])
    unit(0.26, 0.09, 0.30, S_(36) @ T(0, 1.045, 1.82), 5)


def nautil_kuehler():
    """Oil cooler under the cans: one core between two tanks, on one side of the keel."""
    put(box(0.34, 0.05, 1.30, T(0, -0.885, -0.28)), 'dark', 'graphite', 0.006 if Q else 0)
    k = by(10, 34, 52)
    for i in range(k):
        put(box(0.32, 0.17, by(0.018, 0.008, 0.007), T(0, -0.995, 0.33 - i * 1.22 / (k - 1))), 'copper', 'burnt' if i % 5 else 'own')
    for y in (-0.945, -1.045):
        put(rod(0.016, 1.28, T(0.06, y, -0.28), by(5, 8, 12)), 'steel', 'titan')
    for z in (0.375, -0.935):
        put(box(0.35, 0.235, 0.075, T(0, -0.99, z)), 'steel', 'graphite', 0.010 if Q else 0)
    for x in (-0.165, 0.165):
        put(box(0.012, 0.055, 1.30, T(x, -1.085, -0.28)), 'steel', 'titan')
    for z in (0.20, -0.72):
        put(box(0.05, 0.16, 0.05, T(0.02, -0.80, z), (0.7, 1)), 'steel', 'graphite')


def nautil_kammer1():
    """Lid on the back: two rows of round holes."""
    brake(1.95, 0.64, 0.50, 'hull', 'hull2', lambda m: drill((-0.15, 0.15), by((0.5, 0.9, 1.3), (0.34, 0.58, 0.82, 1.06, 1.30, 1.54), (0.34, 0.58, 0.82, 1.06, 1.30, 1.54)), 0.062, m), [(-0.17, 0.74), (0.17, 0.74)], 0.115, (-0.40, 0.0, 0.40))


def nautil_kammer2():
    """Lid on the outer flank: long slots."""
    brake(1.80, 0.58, 0.42, 'hull2', 'hull', lambda m: slots((-0.13, 0.0, 0.13), by((0.7, 1.2), (0.44, 0.84, 1.24), (0.44, 0.84, 1.24)), 0.052, 0.28, m), [(0.0, 0.74)], 0.105, (-0.38, 0.38))


def nautil_kammer3():
    """Lid on the inner flank: solid sheet with pressed louvres, shorter, it stays 20 cm clear of the binder."""
    brake(1.58, 0.58, 0.44, 'hull', 'hull2', lambda m: (), [(0.0, 0.74)], 0.092, (-0.38, 0.38), stripe=None)
    m = R('X', -math.atan2(0.092, 1.58))
    for i in range(by(4, 10, 10)):
        z = 0.28 + i * 0.98 / (by(4, 10, 10) - 1)
        put(box(0.30, 0.020, 0.060, m @ T(0, 0.012, -z) @ R('X', rad(-16)), (1, 0.4)), 'steel' if i % 2 else 'dark', 'graphite')


def nautil_lenk():
    """Steering flap over the turbine case: a bent sheet with three rows of slots."""
    k = by(3, 7, 10)
    win = [box(0.044, 0.5, 0.20, T(x, 0, -z)) for x in (-0.13, 0.0, 0.13) for z in (0.24, 0.52, 0.78)] if Q else ()
    put(loft([[(sin(a) * 0.76, cos(a) * 0.76 - 0.76 + d - 0.02 * (z / 0.98), -z) for a, d in [(rad(-20 + 40 * i / k), 0) for i in range(k + 1)] + [(rad(20 - 40 * i / k), -0.018) for i in range(k + 1)]] for z in (0.0, 0.98)]), 'hull', bev=0.004 if Q else 0, cut=win)
    for x in (-0.20, 0.20):
        put(box(0.024, 0.036, 0.86, T(x, -0.070, -0.47)), 'steel', 'graphite')
    put(box(0.44, 0.030, 0.026, T(0, -0.048, -0.93)), 'steel', 'polished')
    for i in range(by(3, 5, 5)):
        put(rod(0.020, 0.090, T((i / (by(3, 5, 5) - 1) - 0.5) * 0.40, -0.030, 0) @ TOX, by(6, 10, 16)), 'steel' if i % 2 else 'dark', 'graphite')


def nautil_ruder():
    rudder_blade(0.78, 0.42, 0.24, 'hull2', 0.024)


# ================================================================ Kestrel VX-9
KS = ((0.98, 0.92, 0.01, 1.12), (1.05, 0.99, 0.02, 1.48), (1.07, 1.00, 0.03, 1.94), (1.04, 0.96, 0.03, 2.32))   # stations of the shoulder, also in podCells3.ts


def wall(o, i, key, alloy='own', bev=0.005):
    """wedge plate: four corners outside, the same four inside"""
    return put(raw(list(o) + list(i), HEXA), key, alloy, bev if Q else 0)


def kestrel_motor():
    c = by(18, 44, 72)
    # intake: eight wedge plates close from the shoulder to a knife-thin ring, a shock cone stands in it on four struts. It runs forward with the speed
    front = []
    for x, y, _ in octagon(1.04, 0.96, 0.0, 0):
        a = math.atan2(x, y)
        front.append(Vector((sin(a) * 0.765, cos(a) * 0.765 + 0.02, 3.10 + 0.13 * cos(a))))
    rear = [Vector(p) for p in octagon(*KS[3])]
    def edge(i, t, o):
        p = front[i % 8].lerp(rear[i % 8], t)
        g = (1 + 0.045 * sin(math.pi * t)) * (1 - o * (0.013 + 0.095 * min(1, t * 1.5)))
        return Vector((p.x * g, (p.y - 0.03) * g + 0.03, p.z))
    cuts = by((0.0, 1.0), (0.0, 0.17, 0.60, 1.0), (0.0, 0.17, 0.60, 1.0))
    for j, (a, b) in enumerate(zip(cuts, cuts[1:])):
        a, b = a + (0.005 if j else 0), b - 0.005
        for i in range(8):
            q = lambda o: [edge(i, a, o).lerp(edge(i + 1, a, o), 0.006), edge(i, a, o).lerp(edge(i + 1, a, o), 0.994), edge(i, b, o).lerp(edge(i + 1, b, o), 0.994), edge(i, b, o).lerp(edge(i + 1, b, o), 0.006)]
            wall(q(0), q(1), 'steel' if j == 0 and Q else 'hull2' if i in (3, 7) or (j == 1 and i in (4, 5, 6)) else 'hull', 'titan' if j == 0 and Q else 'own')
            if Q and j:
                A, B, C, D = q(0)
                n_ = (B - A).cross(D - A).normalized()
                f = n_.to_track_quat('Y', 'Z').to_matrix().to_4x4()
                l = max(2, round((B - A).length / 0.15))
                for k in range(l):
                    for u, v, w in ((A, B, D), (D, C, A)):
                        p = u.lerp(v, (k + 0.5) / l)
                        stud(Matrix.Translation(p + (w - u).normalized() * 0.030) @ f, 0.0095)
    for i in range(8):
        bar(edge(i, 0, 0.5), edge(i + 1, 0, 0.5), 0.0085, 'steel', 'polished', by(4, 6, 8))
    n = by(14, 40, 60)
    put(lathe([(0, 3.86), (0.012, 3.845), (0.050, 3.70), (0.105, 3.52), (0, 3.52)], n), 'steel', 'polished')
    put(lathe([(0, 3.515), (0.106, 3.515), (0.235, 3.20), (0, 3.20)], n), 'steel', 'graphite', 0.003 if Q else 0)
    put(lathe([(0, 3.190), (0.238, 3.190), (0.345, 2.945), (0, 2.945)], n), 'hull2', bev=0.003 if Q else 0)
    put(lathe([(0, 2.935), (0.349, 2.935), (0.392, 2.82), (0.400, 2.70), (0.375, 2.52), (0.300, 2.33), (0, 2.33)], n), 'steel', 'titan', 0.003 if Q else 0)
    for i in range(by(0, 24, 30)):   # bleed slots round the widest place
        put(box(0.020, 0.010, 0.075, S_(i / by(1, 24, 30) * 360) @ T(0, 0.398, 2.765)), 'dark')
    for i in range(by(0, 12, 16)):
        stud(S_(i / by(1, 12, 16) * 360) @ T(0, 0.224, 3.222) @ R('X', rad(-22)), 0.007)
    bar((0, 0, 3.84), (0, 0, 3.875), 0.006, 'copper', 'brass', 6)
    for a in (45, 135, 225, 315):   # struts, their feet under small covers on the shoulder
        put(loft([[P_(a, r, 2.60 + z) + S_(a) @ Vector((x, 0, 0)) for x, z in ((0, 0.15), (h, 0.03), (h * 0.7, -0.08), (0, -0.16), (-h * 0.7, -0.08), (-h, 0.03))] for r, h in ((0.36, 0.022), (0.86, 0.030))]), 'steel', 'graphite', 0.003 if Q else 0)
    for i, a in enumerate((22, 68, 112, 158, 202, 248, 292, 338)):   # bypass doors behind the lip, every second one ajar
        k = 6 if a in (68, 112, 248, 292) else 1
        A, B = edge(0, 0.30, 0), edge(0, 0.62, 0)
        r0, r1 = 0.835, 0.925
        m = S_(a) @ T(0, r0 + 0.012, 2.80) @ R('X', rad(17 if i % 2 else 5))
        put(box(0.19, 0.014, 0.24, m @ T(0, 0.012, -0.10)), 'dark' if i % 2 else 'steel', 'graphite', 0.003 if Q else 0)
        if Q:
            for d in (-0.07, 0.07):
                put(rod(0.012, 0.05, m @ T(d, 0.022, 0.02) @ TOX, 7), 'steel', 'titan')
    for a in (33, 147, 213, 327):   # strakes along the edges of the shoulder
        put(raw([S_(a) @ Vector(p) for p in [(-0.012, 0.86, 2.86), (0.012, 0.86, 2.86), (0.014, 0.96, 1.30), (-0.014, 0.96, 1.30), (-0.004, 0.90, 2.80), (0.004, 0.90, 2.80), (0.006, 1.16, 1.42), (-0.006, 1.16, 1.42)]], HEXA), 'hull2', bev=0.003 if Q else 0)
    O8 = [(x * 0.94, y * 0.94) for x, y, _ in octagon(*KS[3])]
    def reach(t):   # how far the shoulder is away in that direction
        best = 9.0
        for (x0, y0), (x1, y1) in zip(O8, O8[1:] + O8[:1]):
            det = cos(t) * (y0 - y1) + sin(t) * (x1 - x0)
            if abs(det) > 1e-9:
                q = (x0 * (y0 - y1) + y0 * (x1 - x0)) / det
                u = (cos(t) * q - x0) / (x1 - x0) if abs(x1 - x0) > abs(y1 - y0) else (sin(t) * q - y0) / (y1 - y0)
                if q > 0 and -1e-6 <= u <= 1 + 1e-6:
                    best = min(best, q)
        return max(best, 0.884)
    put(frame([(cos(i / c * TAU) * reach(i / c * TAU), sin(i / c * TAU) * reach(i / c * TAU)) for i in range(c)], [(cos(i / c * TAU) * 0.872, sin(i / c * TAU) * 0.872) for i in range(c)], 2.16, 2.30), 'dark', 'graphite')
    ring(0.872, 0.895, 1.20, 2.16, 'dark', 'graphite', c, 0)
    # shoulder: eight flat plates a bay, joints left open, hatches
    armour([octagon(*k) for k in KS], lambda j, i: 'hull2' if (j, i) in ((0, 1), (0, 0), (0, 2), (2, 4), (2, 6)) else 'hull', 0.030, 0.006, 0.010)
    for s in SIDES:
        put(box(0.018, 0.20, 0.30, T(s * 1.052, 0.0, 1.72)), 'steel', 'graphite', 0.004 if Q else 0)
        for i in range(by(0, 5, 5)):
            put(box(0.022, 0.018, 0.24, T(s * 1.064, -0.07 + i * 0.035, 1.72) @ R('Z', s * 0.5)), 'dark', 'graphite')
    # bare waist: a shaft and three stages between two bulkheads, six tie beams, half shrouds that hold a burst wheel
    put(lathe([(0.10, -1.24), (0.17, -1.24), (0.14, 0.9), (0.10, 0.9)], by(10, 18, 30), None, True), 'chrome', 'polished')
    put(lathe([(0.12, 0.96), (0.84, 0.96), (0.86, 1.02), (0.86, 1.12), (0.12, 1.12)], c, None, True), 'steel', 'graphite', 0.006 if Q else 0)
    put(lathe([(0.12, -1.30), (0.70, -1.30), (0.78, -1.24), (0.78, -1.16), (0.12, -1.16)], c, None, True), 'steel', 'graphite', 0.006 if Q else 0)
    for i in range(by(0, 18, 24)):
        a = i / by(1, 18, 24) * 360
        bolt(Matrix.Translation(P_(a, 0.80, 0.96)) @ R('X', math.pi), 0.014, 0.012, 'chrome', 'polished')
    for a in (30, 90, 150, 210, 270, 330):
        put(loft([[P_(a, 0.80, 0.98) + S_(a) @ Vector((x, y, 0)) for x, y in ((-0.045, -0.035), (0.045, -0.035), (0.026, 0.035), (-0.026, 0.035))], [P_(a, 0.72, -1.20) + S_(a) @ Vector((x, y, 0)) for x, y in ((-0.040, -0.035), (0.040, -0.035), (0.024, 0.035), (-0.024, 0.035))]]), 'steel', 'graphite', 0.004 if Q else 0)
    for z, r in ((0.32, 0.66), (-0.28, 0.61), (-0.88, 0.57)):
        ring(r, r + 0.045, z - 0.085, z + 0.085, 'steel', 'titan', c, 0.004)
        ring(r + 0.02, r + 0.080, z - 0.012, z + 0.012, 'steel', 'graphite', c, 0.003)
        put(lathe([(0.14, -0.060), (0.22, -0.045), (0.22, 0.045), (0.14, 0.060)], by(10, 20, 32), T(0, 0, z - 0.30), True), 'dark', 'graphite')
        for a in (0, 60, 120, 180, 240, 300):   # guide vane carriers
            bar(P_(a, 0.20, z - 0.30), P_(a, r + 0.02, z - 0.24), 0.015, 'steel', 'titan')
        for i in range(by(0, 14, 18)):
            stud(S_(i / by(1, 14, 18) * 360) @ T(0, r + 0.045, z + 0.055), 0.010)
    for k, a in enumerate((8, 20, 46, 172, 186, 200, 316, 340)):   # fuel, oil and air along the waist
        rr = 0.012 + 0.006 * (k % 3)
        pipe([P_(a, 0.86, 0.94), P_(a, 0.80, 0.70), P_(a + 5, 0.755, 0.05), P_(a - 3, 0.715, -0.60), P_(a, 0.73, -1.16)], rr, ('copper', 'dark', 'steel')[k % 3], ('own', 'own', 'titan')[k % 3], [(1, 0.5), (2, 0.5)])
    unit(0.24, 0.10, 0.34, S_(0) @ T(0, 0.80, -0.62), 6)
    unit(0.18, 0.08, 0.24, S_(-32) @ T(0, 0.83, 0.52), 4)
    put(box(0.34, 0.16, 0.44, T(0, -0.82, 0.46), (1.1, 1)), 'steel', 'graphite', 0.014)   # gear case, starter, pump
    put(lathe([(0, 0), (0.085, 0), (0.085, -0.26), (0.05, -0.32), (0, -0.32)], by(8, 18, 28), T(-0.08, -0.84, 0.24)), 'dark', 'graphite', 0.004 if Q else 0)
    put(lathe([(0, 0), (0.055, 0), (0.055, -0.20), (0, -0.22)], by(8, 14, 22), T(0.10, -0.84, 0.24)), 'copper', 'brass')
    # afterburner: heat shield in overlapping shingles, manifolds, cylinders of the nozzle, two canted fins
    put(lathe([(0.12, -1.30), (0.70, -1.30), (0.78, -1.42), (0.82, -1.70), (0.82, -3.36), (0.70, -3.36), (0.70, -1.7), (0.12, -1.42)], c, None, True), 'dark', 'burnt')
    m = by(6, 10, 12)
    for j, (z0, z1) in enumerate(((-1.92, -1.44), (-2.40, -1.90), (-2.88, -2.38), (-3.32, -2.86))):
        for i in range(m):
            a = (i + 0.5 * (j % 2)) / m * 360
            p = j < 2 and (i % 5 in (0, 1) if j else i % 5 in (1, 2))
            shell(a + 1.2, a + 360 / m - 1.2, 0.892 - 0.004 * j, z0, z1, 'hull' if p else 'steel', 0.012, 0.868 - 0.004 * j, 0.30 if Q else 0, 'own' if p else ('burnt', 'titan', 'burnt', 'burnt')[(i + j) % 4])
    for z in (-1.40, -2.90, -3.32):
        bolted(0.82, 0.915, z, 0.040, 24, 'steel', 'graphite', None, c)
    put(hoop(0.930, 0.016, T(0, 0, -2.02), c, by(4, 7, 10)), 'copper', 'own')
    for i in range(by(4, 10, 12)):
        a = (i + 0.5) / by(4, 10, 12) * 360
        pipe([P_(a, 0.930, -2.02), P_(a, 0.945, -2.10), P_(a, 0.90, -2.18)], 0.009, 'copper', 'own')
    for s in SIDES:
        fin(S_(s * 36) @ T(0, 0.86, 0), 0.72, (-1.42, -2.22, -2.00, -2.24), (0.034, 0.014), 'hull2', 0.13)
        put(lathe([(0, -0.30), (0.05, -0.29), (0.074, -0.22), (0.074, 0.22), (0.05, 0.29), (0, 0.30)], by(8, 16, 26), Matrix.Translation(P_(s * 152, 0.985, -1.90))), 'copper', 'brass')
        for z in (-2.04, -1.76):
            put(box(0.17, 0.045, 0.026, S_(s * 152) @ T(0, 0.93, z)), 'dark', 'graphite')
        pipe([P_(s * 152, 0.985, -1.60), P_(s * 152, 0.95, -1.40), P_(s * 156, 0.86, -1.10), P_(s * 156, 0.82, -0.2), P_(s * 160, 0.88, 0.3)], 0.016, 'copper', 'own', [(2, 0.4)])
    for i in range(by(4, 7, 9)):   # keel rail with lightening holes
        put(box(0.050, 0.10, 0.20, T(0, -0.955, -1.60 - i * 1.5 / (by(4, 7, 9) - 1))), 'steel', 'graphite', 0.004 if Q else 0)
    put(box(0.10, 0.035, 1.80, T(0, -1.010, -2.35)), 'steel', 'graphite', 0.006 if Q else 0)


def kestrel_kieme():
    """Bleed door on the shoulder: dumps the boundary layer of the intake."""
    put(box(0.050, 0.44, 0.62, T(1.060, -0.40, 1.94) @ R('Z', rad(-24))), 'hull2', bev=0.007 if Q else 0)
    for i in range(by(3, 7, 9)):
        z = 1.72 + i * 0.46 / (by(3, 7, 9) - 1)
        put(box(0.028, 0.34, 0.040, T(1.086, -0.412, z) @ R('Z', rad(-24)) @ R('Y', rad(38))), 'steel' if i % 2 else 'dark', 'graphite')
    for y, z in ((-0.23, 1.67), (-0.23, 2.21), (-0.57, 1.67), (-0.57, 2.21)) if Q else ():
        stud(T(1.082 + (y + 0.40) * 0.44, y, z) @ R('Z', rad(-24) - HALF), 0.012)


def spring_leaf(l, w0, w1, key, key2, zs):
    brake(l, w0, w1, key, key2, lambda m: drill((0.0,), zs, 0.058, m), [(0.0, 0.62)], 0.12 * l, (-0.34, 0.34), 6, 0.07, (0.84, 0.93))


def kestrel_feder1():
    """Long leaf on the flank: one row of holes, thinning towards its end."""
    spring_leaf(2.10, 0.42, 0.24, 'hull', 'hull2', by((0.9, 1.4), (0.36, 0.86, 1.08, 1.30, 1.52, 1.70), (0.36, 0.86, 1.08, 1.30, 1.52, 1.70)))


def kestrel_feder2():
    spring_leaf(1.82, 0.40, 0.24, 'hull2', 'hull', by((0.9, 1.3), (0.36, 0.86, 1.06, 1.26, 1.44), (0.36, 0.86, 1.06, 1.26, 1.44)))


def kestrel_canard():
    """Trimming vane on the shoulder."""
    put(raw([(0.02, -0.024, 0.16), (0.02, 0.024, 0.16), (0.02, 0.012, -0.30), (0.02, -0.012, -0.30), (0.50, -0.010, -0.06), (0.50, 0.010, -0.06), (0.50, 0.006, -0.28), (0.50, -0.006, -0.28)], HEXA), 'hull2', bev=0.004 if Q else 0)
    put(raw([(0.02, -0.013, -0.30), (0.02, 0.013, -0.30), (0.02, 0.004, -0.34), (0.02, -0.004, -0.34), (0.50, -0.007, -0.28), (0.50, 0.007, -0.28), (0.50, 0.003, -0.31), (0.50, -0.003, -0.31)], HEXA), 'steel', 'polished')
    put(box(0.030, 0.034, 0.30, T(0.51, 0, -0.17)), 'steel', 'graphite', 0.004 if Q else 0)
    put(rod(0.050, 0.05, T(0.015, 0, 0) @ TOX, by(8, 16, 26)), 'steel', 'graphite', 0.004 if Q else 0)


def kestrel_ruder():
    rudder_blade(0.74, 0.40, 0.24, 'hull', 0.024)


# ================================================================ Helix Q-7
BAY = (3.36, 2.18, 1.08, -0.02, -1.12, -2.16)   # frames of the girder, also HOOP in podCells3.ts
STAGE = ((1.63, 0.79), (0.53, 0.77), (-0.57, 0.75), (-1.62, 0.72))


def helix_motor():
    """Four longerons and six frames. Every bay holds one bare wheel, a coil ring brakes or drives it. Nothing else than wire holds the bays true."""
    c = by(13, 40, 64)
    for a in (0, 90, 180, 270):
        bar(P_(a, 0.915, -2.24), P_(a, 0.915, 3.44), 0.036, 'steel', 'graphite', by(6, 12, 18))
        put(box(0.030, 0.075, 5.60, S_(a) @ T(0, 0.868, 0.60)), 'steel', 'graphite')
        for z in BAY:
            put(box(0.13, 0.12, 0.11, S_(a) @ T(0, 0.905, z)), 'steel', 'graphite', 0.008 if Q else 0)
            for s in SIDES if Q else ():
                bolt(S_(a) @ T(s * 0.036, 0.966, z) @ TOY, 0.013, 0.010, 'chrome', 'polished')
        for i in range(by(0, 13, 16)):   # lacing between tube and web
            z = 3.2 - 5.2 * i / (by(2, 13, 16) - 1)
            put(box(0.012, 0.060, 0.012, S_(a) @ T(0, 0.90, z) @ R('X', rad(40 if i % 2 else -40))), 'steel', 'graphite')
    for i, z in enumerate(BAY):
        ring(0.845, 0.885, z - 0.030, z + 0.030, 'steel', 'titan' if i % 2 else 'graphite', c, 0.004)
        put(lathe([(0.070, -0.10), (0.125, -0.10), (0.155, -0.05), (0.155, 0.05), (0.125, 0.10), (0.070, 0.10)], by(7, 24, 36), T(0, 0, z), True), 'steel', 'graphite', 0.005 if Q else 0)
        for a in (45, 135, 225, 315):   # bearing arms, flat to the wind
            put(loft([[P_(a, r, z) + S_(a) @ Vector((x * h, 0, k)) for x, k in ((-1, 0.0), (0, 0.060), (1, 0.0), (0, -0.060))] for r, h in ((0.13, 0.026), (0.50, 0.016), (0.86, 0.022))]), 'steel', 'titan', 0.003 if Q else 0)
        if i:   # crossed wire with turnbuckles in the bays above and below, open flanks
            for a, b in ((0, 90), (90, 180), (180, 270), (270, 360)):
                p, q = P_(a, 0.90, BAY[i - 1] - 0.05), P_(b, 0.90, z + 0.05)
                if (i + a // 90) % 2:
                    p, q = P_(b, 0.90, BAY[i - 1] - 0.05), P_(a, 0.90, z + 0.05)
                bar(p, q, 0.0085, 'steel', 'polished', by(4, 5, 8))
                if Q:
                    bar(p.lerp(q, 0.62), p.lerp(q, 0.72), 0.018, 'copper', 'brass', 6)
    # coil rings: laminated core, wound packs, two bus bars
    for k, (z, r) in enumerate(STAGE):
        ring(r + 0.012, r + 0.050, z - 0.070, z + 0.070, 'dark', 'graphite', c, 0.003)
        m = by(8, 20, 24)
        for i in range(m):
            a = (i + 0.5) / m * 360
            if min(abs((a + 45) % 90 - 45), 99) < 7:
                continue
            f = S_(a) @ T(0, r + 0.052, z)
            put(box(0.120, 0.030, 0.176, f), 'copper', 'burnt' if (i + k) % 4 == 0 else 'own', 0.008 if Q else 0)
            if Q:
                put(box(0.070, 0.046, 0.110, f), 'dark', 'graphite')
        for d in (-0.105, 0.105) if Q else ():
            put(hoop(r + 0.030, 0.0095, T(0, 0, z + d), c, by(4, 6, 8)), 'copper', 'own')
    for a, r in ((82, 0.013), (98, 0.018), (262, 0.013), (278, 0.018), (8, 0.012), (352, 0.016)):   # leads and coolant along the longerons
        pipe([P_(a, 0.93, 3.30), P_(a, 0.93, 1.2), P_(a, 0.925, -0.8), P_(a, 0.90, -2.12)], r, 'copper' if r < 0.0135 else 'dark', 'own', [(0, 0.2), (0, 0.55), (0, 0.9), (1, 0.35), (1, 0.7), (2, 0.3), (2, 0.8)])
    unit(0.20, 0.09, 0.42, S_(12) @ T(0, 0.99, 2.72), 6)
    unit(0.17, 0.08, 0.30, S_(-12) @ T(0, 0.985, -0.56), 5)
    unit(0.18, 0.08, 0.30, S_(168) @ T(0, 0.985, 0.52), 5)
    # burst shields: painted sheet round one side of two stages, cut away where the leaves stand
    for a0, a1, z0, z1, key in ((64, 86, 0.98, 2.10, 'hull'), (94, 116, 0.98, 2.10, 'hull'), (-86, -64, -1.04, -0.10, 'hull2'), (-116, -94, -1.04, -0.10, 'hull2')):
        shell(a0, a1, 0.985, z0, z1, key, 0.014, None, 0.17)
    # mouth: bell on four posts, painted band, a wire guard
    put(lathe([(0.70, 4.06), (0.72, 4.20), (0.775, 4.27), (0.835, 4.22), (0.850, 4.10), (0.83, 4.00), (0.74, 4.00)], c, None, True), 'steel', 'titan')
    ring(0.815, 0.868, 3.84, 3.985, 'hull', 'own', c)
    ring(0.780, 0.835, 3.60, 3.835, 'steel', 'graphite', c)
    bolted(0.80, 0.900, 3.575, 0.045, 24, 'steel', 'titan', None, c)
    for a in (0, 90, 180, 270):
        put(loft([[P_(a, r, z) + S_(a) @ Vector((x, y, 0)) for x, y in ((-w, -0.02), (w, -0.02), (w * 0.6, 0.03), (-w * 0.6, 0.03))] for r, z, w in ((0.905, 3.36, 0.055), (0.86, 3.60, 0.045))]), 'steel', 'graphite', 0.004 if Q else 0)
    for i in range(by(8, 16, 24)):
        a = i / by(8, 16, 24) * 360
        bar(P_(a, 0.13, 3.96), P_(a, 0.74, 4.02), 0.0065, 'steel', 'titan', by(3, 5, 6))
    for r in (0.34, 0.54) if Q else ():
        put(hoop(r, 0.0075, T(0, 0, 3.94 + r * 0.10), c, by(3, 5, 8)), 'steel', 'titan')
    ring(0.115, 0.150, 3.90, 4.00, 'steel', 'graphite', by(10, 24, 36))
    # stern: thrust plate, a burner between cooling discs, manifold, barrel
    put(lathe([(0.10, -2.12), (0.86, -2.12), (0.90, -2.17), (0.885, -2.24), (0.58, -2.36), (0.10, -2.36)], c, None, True), 'steel', 'graphite', 0.006 if Q else 0)
    put(lathe([(0.40, -2.3), (0.55, -2.3), (0.50, -2.9), (0.55, -3.4), (0.52, -4.24), (0.42, -4.24), (0.42, -2.5)], c, None, True), 'steel', 'burnt')
    for i in range(by(5, 11, 15)):
        z = -2.44 - i * 0.62 / (by(5, 11, 15) - 1)
        put(lathe([(0.48, -0.0065), (0.665 - 0.012 * i * 11 / by(5, 11, 15), -0.0065), (0.665 - 0.012 * i * 11 / by(5, 11, 15), 0.0065), (0.48, 0.0065)], c, T(0, 0, z), True), 'steel', 'burnt' if i % 3 else 'titan')
    for a in range(0, 360, 60):
        pipe([P_(a + 15, 0.60, -2.30), P_(a + 15, 0.70, -2.42), P_(a + 15, 0.66, -3.05), P_(a + 15, 0.575, -3.20), P_(a + 15, 0.575, -4.02)], 0.020, 'copper' if a % 120 else 'steel', 'own' if a % 120 else 'titan', [(1, 0.5), (3, 0.5)])
    put(hoop(0.600, 0.022, T(0, 0, -3.30), c, by(5, 7, 10)), 'copper', 'own')
    for z, r in ((-3.12, 0.52), (-3.72, 0.53), (-4.18, 0.51)):
        bolted(r - 0.02, r + 0.065, z, 0.038, 18, 'steel', 'graphite', None, c)
    for a in (45, 165, 285):
        shell(a - 22, a + 22, 0.610, -4.06, -3.80, 'hull2', 0.012, None, 0.15)
    for a, h in ((0, 0.70), (180, 0.52), (90, 0.56), (270, 0.56)):   # cross of fins
        put(raw([S_(a) @ T(0, 0.56, -2.62) @ Vector(p) for p in [(-0.035, 0, 0.06), (0.035, 0, 0.06), (0.035, 0, -0.60), (-0.035, 0, -0.60), (-0.010, h, -0.34), (0.010, h, -0.34), (0.017, h, -0.60), (-0.017, h, -0.60)]], HEXA), 'hull' if a % 180 == 0 else 'hull2', bev=0.005)


def helix_blatt():
    """Leaf over a frame: wide, slotted, with a fence at its end that keeps the air on it."""
    brake(1.14, 0.58, 0.48, 'hull', 'hull2', lambda m: slots((-0.14, 0.0, 0.14), by((0.40, 0.70), (0.26, 0.44, 0.62, 0.80), (0.26, 0.44, 0.62, 0.80)), 0.080, 0.11, m), [(0.0, 0.46)], 0.02, (-0.40, 0.0, 0.40), 5, 0.05, (0.79, 0.89))
    put(box(0.45, 0.075, 0.012, T(0, 0.026, -1.125)), 'steel', 'graphite', 0.003 if Q else 0)


def helix_ruder():
    rudder_blade(0.68, 0.33, 0.20, 'hull2', 0.020)


# ================================================================ sterns of three gondolas (the Widder keeps the one of triebwerk.py)
def jet(x, y, r, z0, z1):
    """small trim nozzle: barrel, ring, dark throat"""
    m = T(x, y, 0)
    put(lathe([(r * 0.82, z0), (r * 1.05, z0), (r * 1.08, (z0 + z1) / 2), (r, z1), (r * 0.86, z1), (r * 0.80, z1 + 0.05)], by(10, 24, 36), m, True), 'steel', 'burnt', 0.003 if Q else 0)
    bolted(r * 1.0, r * 1.26, z0 - (z0 - z1) * 0.30, 0.022, 10, 'steel', 'graphite', m, by(10, 24, 36))
    put(lathe([(0, z1 + 0.06), (r * 0.82, z1 + 0.06), (r * 0.82, z1 + 0.07), (0, z1 + 0.07)], by(10, 20, 30), m), 'glow')


def nautil_heck():
    """Bulkhead with an air cooler, a bank of bottles over it, one jet beside the middle."""
    n = by(14, 32, 48)
    put(lathe([(0, 0.02), (0.40, 0.02), (0.40, -0.03), (0.33, -0.09), (0, -0.09)], n, T(0, 0.0, 0) @ Matrix.Diagonal((1, 0.72, 1, 1))), 'steel', 'graphite', 0.006 if Q else 0)
    put(box(0.40, 0.17, 0.06, T(-0.04, -0.055, -0.11)), 'dark', 'graphite', 0.006 if Q else 0)
    for i in range(by(6, 17, 21)):
        put(box(0.009, 0.150, 0.050, T(-0.225 + i * 0.37 / (by(6, 17, 21) - 1), -0.055, -0.150)), 'copper', 'burnt' if i % 4 else 'own')
    for y in (-0.145, 0.035):
        put(box(0.42, 0.022, 0.070, T(-0.04, y, -0.150)), 'steel', 'graphite', 0.004 if Q else 0)
    for i, x in enumerate((-0.17, 0.0, 0.17)):
        put(lathe([(0, 0.0), (0.040, -0.012), (0.056, -0.05), (0.056, -0.27), (0.040, -0.31), (0.014, -0.33), (0.014, -0.36), (0, -0.36)], by(8, 18, 28), T(x, 0.130, -0.05)), 'copper' if i != 1 else 'steel', 'brass' if i != 1 else 'titan')
        for z in (-0.14, -0.30):
            ring(0.054, 0.064, z - 0.010, z + 0.010, 'dark', 'graphite', by(8, 18, 28), 0, T(x, 0.130, 0))
    pipe([(-0.17, 0.130, -0.40), (-0.17, 0.10, -0.45), (0.17, 0.10, -0.45), (0.17, 0.130, -0.40)], 0.010, 'copper')
    jet(0.225, -0.060, 0.070, -0.06, -0.34)
    pipe([(0.10, 0.02, -0.17), (0.12, 0.045, -0.24), (0.215, 0.030, -0.22)], 0.014, 'steel', 'titan')
    for s in SIDES:
        bar((s * 0.30, -0.10, -0.04), (s * 0.10, -0.18, -0.20), 0.012, 'steel', 'graphite')


def helix_heck():
    """Boom: three rods and rings, a dish and a lamp at its end."""
    O = Opening(0.246, 0.245, 0.184, 4)
    c = by(20, 36, 64)
    put(frame(O.line(-0.012, c), O.line(0.05, c), -0.05, 0.03), 'steel', 'graphite', 0.008)
    put(prism(O.line(0.045, c), -0.03, 0.01), 'dark', 'graphite')
    unit(0.17, 0.06, 0.12, T(0, 0.10, -0.06) @ R('X', -HALF), 4)
    q = lambda t: 0.150 * (1 - 0.62 * t)
    for a in (0, 120, 240):
        bar(P_(a, q(0), -0.02) + Vector((0, 0.03, 0)), P_(a, q(1), -0.98) + Vector((0, 0.03, 0)), 0.012, 'steel', 'graphite')
        for i in range(by(2, 5, 6)):
            t0, t1 = i / by(2, 5, 6), (i + 1) / by(2, 5, 6)
            bar(P_(a, q(t0), -0.02 - 0.96 * t0) + Vector((0, 0.03, 0)), P_(a + 120, q(t1), -0.02 - 0.96 * t1) + Vector((0, 0.03, 0)), 0.006, 'steel', 'titan', by(4, 5, 8))
    for t in (0.0, 0.34, 0.68, 1.0):
        ring(q(t) - 0.006, q(t) + 0.016, -0.032 - 0.96 * t, -0.008 - 0.96 * t, 'steel', 'titan', by(12, 28, 44), 0.003, T(0, 0.03, 0))
    put(lathe([(0, -1.00), (0.050, -1.00), (0.058, -1.05), (0.030, -1.12), (0, -1.13)], by(8, 18, 28), T(0, 0.03, 0)), 'copper', 'brass')
    pipe([(0.05, 0.05, -0.02), (0.03, 0.04, -0.5), (0.0, 0.03, -0.98)], 0.011, 'copper')
    for s in SIDES:
        jet(s * 0.150, -0.075, 0.050, -0.03, -0.22)


def kestrel_heck():
    """Two flat trim jets under a split shelf, cooler core between them."""
    put(box(0.74, 0.30, 0.05, T(0, 0.10, 0.02)), 'steel', 'graphite', 0.010)
    for s in SIDES:
        put(raw([(s * 0.03, 0.300, 0.05), (s * 0.44, 0.285, 0.05), (s * 0.44, 0.267, 0.05), (s * 0.03, 0.280, 0.05), (s * 0.03, 0.330, -0.72), (s * 0.30, 0.322, -0.62), (s * 0.30, 0.310, -0.62), (s * 0.03, 0.316, -0.72)], HEXA), 'hull' if s < 0 else 'hull2', bev=0.004 if Q else 0)
        put(raw([(s * 0.03, 0.332, -0.70), (s * 0.30, 0.324, -0.60), (s * 0.30, 0.308, -0.60), (s * 0.03, 0.314, -0.70), (s * 0.035, 0.327, -0.74), (s * 0.295, 0.319, -0.64), (s * 0.295, 0.314, -0.64), (s * 0.035, 0.320, -0.74)], HEXA), 'steel', 'polished')
        for x in (0.10, 0.30):
            bar((s * x, 0.262, 0.0), (s * x * 0.92, 0.296, -0.50), 0.011, 'steel', 'graphite')
        jet(s * 0.225, 0.085, 0.095, 0.0, -0.36)
        ram((s * 0.115, 0.180, -0.02), (s * 0.12, 0.300, -0.36), 0.015)
        put(box(0.05, 0.20, 0.20, T(s * 0.375, 0.08, -0.08)), 'dark', 'graphite', 0.006 if Q else 0)
    for i in range(by(4, 9, 12)):
        put(box(0.14, 0.008, 0.12, T(0, -0.02 + i * 0.17 / (by(4, 9, 12) - 1), -0.06)), 'copper', 'burnt' if i % 3 else 'own')
    pipe([(-0.10, 0.20, 0.0), (-0.09, 0.21, -0.16), (0.09, 0.21, -0.16), (0.10, 0.20, 0.0)], 0.012, 'copper')
