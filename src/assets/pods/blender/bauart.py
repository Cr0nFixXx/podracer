# The four engines of plan step 3ZC, third draft (issue 32, 29.12.2026). They are turbines and look like it: a full drum, dense rows of blades,
# guide rings between them, nothing one can look through. The second draft had cylinders and manifolds. Own designs.
#
#   Widder W-3    two-spool turbine in an open frame: collar, bare compressor, pressure case with vane rings, burner, bare hot stages
#   Nautil IX     centrifugal compressor behind a wire cage, six bare axial stages inside nine swept ribs
#   Kestrel VX-9  shock cone in a faceted intake, five bare stages between two bulkheads
#   Helix Q-7     long drum with ten bare wheels in a girder, a wound coil ring round four of its guide rows
#
# Blades and guide vanes repeat up to 46 times round the axis, podCells3.ts makes them from one: here they would be half of the data.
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


def shell(a0, a1, r, z0, z1, key, th=0.020, r2=None, gap=0.19, alloy='own', cut=(), k=None):
    """sheet bent round the engine, riveted along its edge"""
    put(arc(r, a0, a1, z0, z1, th, k=k, r2=r2), key, alloy, 0.004 if Q else 0, cut=cut)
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
RAIL = (38, 142, 218, 322)   # the four longerons of the frame


def widder_motor():
    """Two-spool turbine in an open frame: three bare compressor stages behind the collar, a split pressure case with two rings that turn
    its guide vanes (their arms are levers, podCells3.ts), the burner under its fuel ring, two hot stages in the open."""
    c = by(16, 44, 72)
    f = by(12, 36, 60)
    # cold end: drum with seal teeth, the rings of two guide rows (the vanes themselves: `guides`, podCells3.ts)
    put(lathe([(0, 2.26), (0.38, 2.26), (0.450, 1.98), (0.520, 1.44), (0.572, 0.92), (0.590, 0.68), (0, 0.68)], f), 'dark', 'graphite')
    for z, r in ((1.84, 0.470), (1.56, 0.506), (1.32, 0.535), (1.05, 0.562)) if Q else ():
        ring(r - 0.03, r + 0.014, z - 0.010, z + 0.010, 'steel', 'graphite', f, 0)
    for z, r1 in ((1.70, 0.900), (1.18, 0.875)):
        ring(r1 - 0.010, r1 + 0.040, z - 0.085, z + 0.085, 'steel', 'graphite', c, 0.005)
        for d in (-0.078, 0.078) if Q else ():
            ring(r1 + 0.034, r1 + 0.070, z + d - 0.011, z + d + 0.011, 'steel', 'titan', c, 0.003)
        for i in range(by(0, 20, 26)):
            stud(S_((i + 0.5) / by(1, 20, 26) * 360) @ T(0, r1 + 0.040, z), 0.011)
    # pressure case, split along both flanks; the rings on its back turn the vanes inside
    put(lathe([(0.55, 0.74), (0.850, 0.74), (0.850, 0.67), (0.800, 0.63), (0.782, 0.30), (0.775, 0.06), (0.840, 0.02), (0.840, -0.05), (0.55, -0.05)], c, None, True), 'steel', 'titan', 0.006 if Q else 0)
    bolted(0.80, 0.905, 0.715, 0.048, 30, 'steel', 'graphite', None, c)
    for a in (90, 270):
        put(box(0.060, 0.085, 0.58, S_(a) @ T(0, 0.812, 0.345)), 'steel', 'graphite', 0.005 if Q else 0)
        for i in range(by(0, 6, 7)):
            for s in SIDES:
                bolt(S_(a) @ T(s * 0.030, 0.826, 0.12 + i * 0.46 / (by(1, 6, 7) - 1)) @ R('Y', s * HALF), 0.0105, 0.010, 'chrome', 'polished')
    for z, r in ((0.52, 0.872), (0.25, 0.862)):
        ring(r, r + 0.030, z - 0.020, z + 0.020, 'copper', 'brass', c, 0.004)
        for i in range(by(4, 8, 8)):
            put(box(0.050, 0.060, 0.075, S_((i + 0.5) / by(4, 8, 8) * 360) @ T(0, r - 0.030, z)), 'steel', 'graphite', 0.004 if Q else 0)
    for a in (70, 290):   # the two jacks of those rings
        ram(P_(a, 0.90, 0.40), P_(a + (14 if a < 180 else -14), 0.90, 0.40), 0.024)
    for z in (0.40, 0.14) if Q else ():
        ring(0.770, 0.806, z - 0.008, z + 0.008, 'steel', 'graphite', c, 0)
    # burner: a swollen case under its fuel ring, a foot and a pigtail for every nozzle, two igniters
    put(lathe([(0.60, -0.02), (0.840, -0.04), (0.890, -0.14), (0.895, -0.50), (0.842, -0.64), (0.842, -0.74), (0.60, -0.74)], c, None, True), 'steel', 'burnt', 0.007 if Q else 0)
    bolted(0.80, 0.908, -0.015, 0.046, 30, 'steel', 'graphite', None, c)
    bolted(0.80, 0.905, -0.715, 0.046, 30, 'steel', 'graphite', None, c)
    for z in (-0.32, -0.44) if Q else ():
        ring(0.885, 0.912, z - 0.013, z + 0.013, 'steel', 'burnt', c, 0.003)
    k = by(7, 14, 18)
    for i in range(k):
        a = (i + 0.5) / k * 360
        put(box(0.085, 0.030, 0.110, S_(a) @ T(0, 0.905, -0.205)), 'steel', 'graphite', 0.004 if Q else 0)
        put(rod(0.021, 0.080, S_(a) @ T(0, 0.950, -0.205) @ TOY, by(5, 9, 14)), 'steel', 'titan')
        pipe([P_(a, 0.985, -0.205), P_(a, 1.010, -0.150), P_(a, 0.995, -0.075)], 0.0135, 'copper', 'own', (), 0.05)
        for s in SIDES if Q else ():
            bolt(S_(a) @ T(s * 0.031, 0.920, -0.170) @ TOY, 0.008, 0.008, 'chrome', 'polished')
    put(hoop(0.992, 0.018, T(0, 0, -0.070), c, by(5, 7, 10)), 'copper', 'own')
    for a in (114, 246):
        put(lathe([(0, 0), (0.030, 0), (0.030, 0.05), (0.020, 0.06), (0.020, 0.13), (0, 0.14)], by(6, 12, 18), at(P_(a, 0.89, -0.40), P_(a, 1, 0))), 'copper', 'brass')
        pipe([P_(a, 1.02, -0.40), P_(a, 1.045, -0.30), P_(a - 8, 0.99, 0.02), P_(a - 10, 0.93, 0.60)], 0.0135, 'dark', 'own', [(1, 0.5)])
    # hot end: guide vanes and rings gone blue, the wheels between them are bare
    put(lathe([(0, -0.72), (0.52, -0.72), (0.535, -0.82), (0.530, -1.46), (0.50, -1.52), (0, -1.52)], f), 'steel', 'burnt')
    for z, r1 in ((-0.845, 0.800), (-1.225, 0.785)):
        ring(r1 - 0.010, r1 + 0.034, z - 0.066, z + 0.066, 'steel', 'burnt', c, 0.004)
        if Q:
            ring(r1 + 0.028, r1 + 0.062, z - 0.010, z + 0.010, 'steel', 'titan', c, 0.003)
    # frame: four longerons with lightening holes, a foot on every ring, cap strips
    for a in RAIL:
        st = ((2.38, 0.985, 0.054, 0.070), (0.72, 0.985, 0.054, 0.070), (-0.72, 0.975, 0.050, 0.064), (-1.62, 0.930, 0.044, 0.056))
        holes = [rod(0.036, 0.5, S_(a) @ T(0, 0.982 if z > -0.7 else 0.955, z) @ TOX, by(6, 12, 18)) for z in (2.10, 1.94, 1.52, 1.36, 0.96, 0.80, 0.42, 0.26, -0.30, -0.46, -0.95, -1.10, -1.34)] if Q else ()
        put(loft([[P_(a, r, z) + S_(a) @ Vector((x, y, 0)) for x, y in ((-w, -h), (w, -h), (w * 0.8, h), (-w * 0.8, h))] for z, r, w, h in st]), 'hull2', bev=0.007 if Q else 0, cut=holes)
        if Q:
            put(loft([[P_(a, r, z) + S_(a) @ Vector((x, y, 0)) for x, y in ((-w * 1.25, h - 0.002), (w * 1.25, h - 0.002), (w * 1.1, h + 0.012), (-w * 1.1, h + 0.012))] for z, r, w, h in st]), 'steel', 'graphite', 0.003 if Q else 0)
        for z, r in ((1.70, 0.930), (1.18, 0.905), (0.715, 0.900), (-0.015, 0.900), (-0.715, 0.895), (-1.225, 0.815)):
            put(box(0.130, max(0.05, 0.945 - r) + 0.03, 0.072, S_(a) @ T(0, (r + 0.935) / 2, z)), 'steel', 'graphite', 0.006 if Q else 0)
            for s in SIDES if Q else ():
                bolt(S_(a) @ T(s * 0.052, 0.952 if r > 0.85 else 0.93, z) @ TOY, 0.0115, 0.010, 'chrome', 'polished')
    # what drives it all: gear case with starter, pumps and oil tank under the keel, bottles behind the shields, control boxes on the back
    put(box(0.56, 0.17, 0.92, T(0, -0.965, 0.32), (1.16, 1)), 'steel', 'graphite', 0.018)
    for i in range(by(0, 9, 11)):
        put(box(0.50, 0.022, 0.014, T(0, -1.058, -0.08 + i * 0.80 / (by(2, 9, 11) - 1))), 'steel', 'graphite')
    for x, r, z, l in ((-0.16, 0.090, 0.78, 0.34), (0.15, 0.072, 0.78, 0.24), (-0.14, 0.066, -0.14, -0.26), (0.13, 0.084, -0.14, -0.32)):
        put(lathe([(0, 0), (r, 0), (r, l * 0.62), (r * 0.72, l * 0.9), (r * 0.5, l), (0, l)], by(8, 18, 28), T(x, -0.965, z)), 'copper' if x > 0.14 else 'dark', 'brass' if x > 0.14 else 'graphite', 0.004 if Q else 0)
    for s in SIDES:
        for a, z0, z1 in ((121, 0.98, 0.20), (121, 0.08, -0.64)):
            p = P_(s * a, 0.962, 0)
            put(lathe([(0, z1), (0.035, z1 + 0.012), (0.068, z1 + 0.07), (0.068, z0 - 0.07), (0.035, z0 - 0.012), (0, z0)], by(8, 18, 28), T(p.x, p.y, 0)), 'copper' if z0 < 0.5 else 'steel', 'brass' if z0 < 0.5 else 'own')
            for q in (0.22, 0.78):
                ring(0.064, 0.078, z1 + (z0 - z1) * q - 0.014, z1 + (z0 - z1) * q + 0.014, 'dark', 'graphite', by(8, 18, 28), 0, T(p.x, p.y, 0))
        for k, a in enumerate((52, 60, 106)):   # fuel, oil and air along the frame
            r = 0.014 + 0.005 * k
            pipe([P_(s * a, 0.955, 2.32), P_(s * a, 0.985, 2.0), P_(s * a, 0.985, 0.95), P_(s * (a + 3), 0.965, 0.10), P_(s * (a + 3), 0.950, -0.90), P_(s * a, 0.90, -1.60)], r, ('copper', 'dark', 'steel')[k], ('own', 'own', 'titan')[k], [(1, 0.2), (1, 0.7), (3, 0.3), (3, 0.8)])
        pipe([P_(s * 154, 0.80, 0.40), P_(s * 154, 0.95, 0.34), P_(s * 154, 0.965, -0.10), P_(s * 156, 0.945, -1.10), P_(s * 156, 0.86, -1.62)], 0.050, 'steel', 'titan', [(1, 0.4), (2, 0.2), (2, 0.8)], 0.12, by(6, 14, 22))   # bleed air for the stern
    unit(0.30, 0.09, 0.36, T(0, 0.950, 0.36), 6)
    unit(0.22, 0.08, 0.26, T(0, 0.985, -0.46), 5)
    pipe([(0.06, 0.965, 0.14), (0.06, 1.00, 0.0), (0.05, 1.00, -0.30)], 0.014, 'dark', 'own', [(1, 0.4)])
    # collar: armoured, square outside, round inside
    c = by(24, 40, 72)
    out = [(1.02 * math.copysign(abs(cos(a)) ** 0.42, cos(a)), 0.98 * math.copysign(abs(sin(a)) ** 0.42, sin(a)) - 0.02) for a in (i / c * TAU for i in range(c))]
    inn = lambda r: [(cos(i / c * TAU) * r, sin(i / c * TAU) * r) for i in range(c)]
    put(frame(out, inn(0.905), 2.42, 3.30), 'hull', bev=0.018)
    put(frame([(x * 1.035, y * 1.035) for x, y in out], inn(0.90), 3.18, 3.36), 'steel', 'graphite', 0.02, by(1, 2, 3))
    put(frame([(x * 1.02, y * 1.02) for x, y in out], [(x * 0.97, y * 0.97) for x, y in out], 2.62, 2.74), 'hull2', bev=0.006 if Q else 0)
    for i in range(by(0, 12, 20)):
        k = int(i / by(1, 12, 20) * c)
        bolt(T(out[k][0] * 0.965, out[k][1] * 0.965, 3.36), 0.026, 0.02, 'chrome', 'polished')
    put(lathe([(0.900, 2.10), (0.935, 2.10), (0.945, 2.26), (1.0, 2.29), (1.0, 2.46), (0.900, 2.46)], c, None, True), 'steel', 'graphite', 0.005 if Q else 0)
    for i in range(8):
        put(box(0.060, 0.50, 0.20, R('Z', (i + 0.5) / 8 * TAU) @ T(0, 0.65, 2.32), (0.6, 1)), 'steel', 'graphite', 0.010 if Q else 0)
    # stern: bulkhead, one more bare stage behind six posts, ribbed barrel
    put(lathe([(0.0, -1.70), (0.86, -1.70), (0.90, -1.62), (0.86, -1.54), (0, -1.50)], by(16, 36, 60)), 'steel', 'graphite', 0.01)
    flange(0.86, -1.72, 0.06, 0.05, 'steel', 'graphite')
    put(lathe([(0, -1.68), (0.35, -1.68), (0.37, -2.32), (0, -2.32)], f), 'steel', 'burnt')
    for i in range(6):
        put(box(0.10, 0.06, 0.52, R('Z', (i + 0.5) / 6 * TAU) @ T(0, 0.86, -1.98)), 'steel', 'graphite', 0.01 if Q else 0)
    put(lathe([(0.30, -2.30), (0.90, -2.30), (0.88, -2.7), (0.83, -3.40), (0.72, -3.40), (0.72, -2.42), (0.30, -2.42)], by(18, 40, 70), None, True), 'steel', 'titan', 0.008 if Q else 0)
    for z, r in ((-2.30, 0.885), (-2.78, 0.875), (-3.34, 0.825)):
        flange(r, z, 0.055, 0.05)
    for i in range(by(6, 12, 20)):
        put(box(0.022, 0.07, 0.42, R('Z', i / by(6, 12, 20) * TAU) @ T(0, 0.90, -2.54)), 'dark', 'graphite')
    for a in (30, 90, 150, 210, 270, 330):
        put(arc(0.915, a - 22, a + 22, -3.26, -2.88, 0.022, r2=0.945), 'hull' if a % 180 == 90 else 'hull2', bev=0.006)
    for s in SIDES:   # two fins on the shoulder of the stern, their rudders hang behind them
        M = T(s * 0.50, 0.74, -2.10) @ R('Z', -s * rad(14))
        put(raw([M @ Vector(p) for p in [(-0.045, 0, 0.10), (0.045, 0, 0.10), (0.045, 0, -0.66), (-0.045, 0, -0.66), (-0.012, 0.86, -0.46), (0.012, 0.86, -0.46), (0.022, 0.86, -0.66), (-0.022, 0.86, -0.66)]], HEXA), 'hull', bev=0.008)
        put(box(0.16, 0.07, 0.9, M @ T(0, 0.02, -0.34)), 'dark', 'graphite', 0.012)


def widder_leit():
    """Arm of a guide vane: x along its spindle, outwards, z along the engine. The ring takes it by the pin at its end."""
    if Q:
        put(rod(0.017, 0.085, T(0.040, 0, 0) @ TOX, by(5, 9, 14)), 'steel', 'polished')
    put(raw([(0.070, -0.019, 0.022), (0.070, 0.019, 0.022), (0.070, 0.010, -0.098), (0.070, -0.010, -0.098), (0.084, -0.019, 0.022), (0.084, 0.019, 0.022), (0.084, 0.010, -0.098), (0.084, -0.010, -0.098)], HEXA), 'steel', 'titan', 0.003 if Q else 0)
    if Q:
        put(rod(0.007, 0.034, T(0.080, 0, -0.088) @ TOX, 7), 'copper', 'brass')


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
CANS = [20 + 40 * i for i in range(9)]   # places of the ribs, the gaps between them lie at 0, 40, 80 …: the lids stand over three of them


def nautil_motor():
    """Centrifugal compressor behind a wire cage, six bare axial stages behind it, nine swept ribs carry the load round them."""
    n = by(18, 44, 72)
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
    put(lathe([(0.55, 1.58), (0.84, 1.55), (0.872, 1.48), (0.866, 1.33), (0.838, 1.31), (0.50, 1.34)], n, None, True), 'steel', 'titan', 0.005 if Q else 0)
    ring(0.862, 0.900, 1.395, 1.425, 'steel', 'graphite', n, 0.003)
    # behind it a full drum: bare wheels (podCells3.ts) and guide rings in turn, a labyrinth between them
    f = by(14, 36, 60)
    put(lathe([(0, 1.56), (0.38, 1.56), (0.450, 1.22), (0.466, 0.70), (0.452, 0.10), (0.424, -0.60), (0.400, -1.20), (0.39, -1.52), (0, -1.52)], f), 'dark', 'graphite')
    for j, (z, r1) in enumerate(((0.93, 0.832), (0.47, 0.806), (0.01, 0.776), (-0.45, 0.742), (-0.91, 0.706))):
        ring(r1 - 0.008, r1 + 0.024, z - 0.058, z + 0.058, 'steel', 'graphite' if j < 3 else 'burnt', n, 0.004)
        if Q:
            ring(r1 + 0.020, r1 + 0.046, z - 0.009, z + 0.009, 'steel', 'titan', n, 0.002)
        for i in range(by(0, 18, 24)):
            stud(S_((i + 0.5) / by(1, 18, 24) * 360) @ T(0, r1 + 0.024, z + 0.036), 0.0085)
    # nine ribs run from flange to flange and sweep with the air, a foot on every guide ring
    k = by(5, 9, 13)
    for i, a in enumerate(CANS):
        rows, cap = [], []
        for j in range(k):
            t = j / (k - 1)
            g, r = a - 7 + 14 * t * t * (3 - 2 * t), 0.918 - 0.150 * t + 0.020 * sin(math.pi * t)
            M = S_(g)
            rows.append([P_(g, r, 1.66 - 3.16 * t) + M @ Vector((x, y, 0)) for x, y in ((-0.030, -0.046), (0.030, -0.046), (0.021, 0.034), (-0.021, 0.034))])
            cap.append([P_(g, r, 1.66 - 3.16 * t) + M @ Vector((x, y, 0)) for x, y in ((-0.032, 0.032), (0.032, 0.032), (0.028, 0.045), (-0.028, 0.045))])
        put(loft(rows), 'steel', 'graphite', 0.004 if Q else 0)
        put(loft(cap), 'hull2' if i % 3 == 0 else 'steel', 'own' if i % 3 == 0 else 'titan', 0.003 if Q else 0)
        for z, r in ((0.93, 0.856), (0.47, 0.830), (0.01, 0.800), (-0.45, 0.766), (-0.91, 0.730)):
            t = (1.66 - z) / 3.16
            g = a - 7 + 14 * t * t * (3 - 2 * t)
            put(box(0.085, 0.040, 0.060, S_(g) @ T(0, r + 0.004, z)), 'steel', 'graphite', 0.004 if Q else 0)
            for s in SIDES if Q else ():
                bolt(S_(g) @ T(s * 0.034, r + 0.022, z) @ TOY, 0.008, 0.008, 'chrome', 'polished')
    for k_, a in enumerate((33, 147, 213, 327)):   # oil and fuel along the ribs
        pipe([P_(a, 0.93, 1.70), P_(a - 4, 0.905, 1.30), P_(a - 2, 0.880, 0.40), P_(a + 3, 0.830, -0.70), P_(a + 5, 0.775, -1.50)], 0.013 + 0.004 * (k_ % 2), ('copper', 'dark')[k_ % 2], 'own', [(1, 0.4), (2, 0.2), (2, 0.8)])
    put(hoop(0.800, 0.014, T(0, 0, -1.36), n, by(4, 7, 10)), 'copper', 'own')   # fuel ring in front of the last stage
    for i in range(by(6, 12, 15)):
        a = (i + 0.5) / by(6, 12, 15) * 360
        pipe([P_(a, 0.800, -1.36), P_(a, 0.790, -1.44), P_(a, 0.735, -1.50)], 0.0135, 'copper', 'own', (), 0.04)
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
    for a, h in ((58, 0.66), (302, 0.66), (180, 0.44)):   # three fins, the back stays free for the tow line
        fin(S_(a) @ T(0, 0.64, 0), h, (-1.88, -2.62, -2.36, -2.62), (0.036, 0.015), 'hull' if a != 180 else 'hull2', 0.12)
    for s in SIDES:
        put(lathe([(0, -0.34), (0.05, -0.33), (0.082, -0.26), (0.082, 0.26), (0.05, 0.33), (0, 0.34)], by(8, 16, 26), Matrix.Translation(P_(s * 148, 0.84, -1.84))), 'copper', 'brass')
        for z in (-2.00, -1.68):
            ring(0.080, 0.094, -0.014, 0.014, 'dark', 'graphite', by(8, 16, 26), 0, Matrix.Translation(P_(s * 148, 0.84, z)))
        pipe([P_(s * 148, 0.84, -1.52), P_(s * 148, 0.90, -1.38), P_(s * 160, 0.89, -0.6), P_(s * 163, 0.945, 0.6), P_(s * 165, 0.98, 1.60)], 0.017, 'copper', 'own', [(2, 0.2), (2, 0.8)])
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
    """Oil cooler under the ribs: one core between two tanks, on one side of the keel."""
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
    # waist: a full drum between two bulkheads, five bare wheels (podCells3.ts) and a guide ring behind each, six tie beams carry the load past them
    f = by(14, 36, 60)
    put(lathe([(0, 0.98), (0.442, 0.98), (0.436, 0.40), (0.416, -0.40), (0.392, -1.18), (0, -1.18)], f), 'dark', 'graphite')
    put(lathe([(0.12, 0.96), (0.84, 0.96), (0.86, 1.02), (0.86, 1.12), (0.12, 1.12)], c, None, True), 'steel', 'graphite', 0.006 if Q else 0)
    put(lathe([(0.12, -1.30), (0.70, -1.30), (0.78, -1.24), (0.78, -1.16), (0.12, -1.16)], c, None, True), 'steel', 'graphite', 0.006 if Q else 0)
    for i in range(by(0, 18, 24)):
        a = i / by(1, 18, 24) * 360
        bolt(Matrix.Translation(P_(a, 0.80, 0.96)) @ R('X', math.pi), 0.014, 0.012, 'chrome', 'polished')
    for a in (30, 90, 150, 210, 270, 330):
        put(loft([[P_(a, 0.80, 0.98) + S_(a) @ Vector((x, y, 0)) for x, y in ((-0.045, -0.035), (0.045, -0.035), (0.026, 0.035), (-0.026, 0.035))], [P_(a, 0.72, -1.20) + S_(a) @ Vector((x, y, 0)) for x, y in ((-0.040, -0.035), (0.040, -0.035), (0.024, 0.035), (-0.024, 0.035))]]), 'steel', 'graphite', 0.004 if Q else 0)
    for j, (z, r1) in enumerate(((0.57, 0.735), (0.19, 0.705), (-0.19, 0.675), (-0.57, 0.645), (-0.95, 0.615))):
        ring(r1 - 0.008, r1 + 0.026, z - 0.050, z + 0.050, 'steel', 'titan' if j < 3 else 'burnt', c, 0.004)
        if Q:
            ring(r1 + 0.022, r1 + 0.052, z - 0.009, z + 0.009, 'steel', 'graphite', c, 0.002)
        for i in range(by(0, 18, 22)):
            stud(S_(i / by(1, 18, 22) * 360) @ T(0, r1 + 0.026, z + 0.030), 0.009)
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
    """Four longerons and six frames round a full drum. Two bare wheels turn in every bay (podCells3.ts), the guide row between them sits in a coil ring."""
    c = by(13, 40, 64)
    put(lathe([(0, 3.06), (0.528, 3.06), (0.545, 2.60), (0.545, 0.60), (0.528, -1.00), (0.510, -2.16), (0, -2.16)], by(14, 36, 60)), 'dark', 'graphite')
    for z in (2.18, 1.08, -0.02, -1.12) if Q else ():
        for d in (-0.045, 0.0, 0.045):
            ring(0.50, 0.560, z + d - 0.008, z + d + 0.008, 'steel', 'graphite', by(14, 36, 60), 0)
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
        # the frame is a guide row as well: four strong arms carry the drum, thin vanes stand between them (podCells3.ts)
        for a in (45, 135, 225, 315):
            put(loft([[P_(a, r, z) + S_(a) @ Vector((x * h, 0, k)) for x, k in ((-1, 0.0), (0, 0.075), (1, 0.0), (0, -0.075))] for r, h in ((0.50, 0.034), (0.68, 0.024), (0.86, 0.030))]), 'steel', 'titan', 0.003 if Q else 0)
        if i and Q:   # crossed wire with turnbuckles in the bays above and below, open flanks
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
    # burst shields: painted sheet on both flanks of one bay, they carry the name
    for a0, a1, key in ((64, 86, 'hull'), (94, 116, 'hull2'), (-86, -64, 'hull'), (-116, -94, 'hull2')):
        shell(a0, a1, 0.985, 0.98, 2.10, key, 0.014, None, 0.17, k=by(2, 6, 8))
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
    for a in (45, 135, 225, 315):   # fins as an X, the back stays free for the tow line
        h = 0.64 if a in (45, 315) else 0.50
        put(raw([S_(a) @ T(0, 0.56, -2.62) @ Vector(p) for p in [(-0.035, 0, 0.06), (0.035, 0, 0.06), (0.035, 0, -0.60), (-0.035, 0, -0.60), (-0.010, h, -0.34), (0.010, h, -0.34), (0.017, h, -0.60), (-0.017, h, -0.60)]], HEXA), 'hull' if a in (45, 315) else 'hull2', bev=0.005)
    for x in (-0.062, 0.062):   # saddle of the tow lug, bolted to the thrust plate
        put(plate([(-2.14, 0.62), (-2.14, 0.925), (-2.52, 0.925), (-2.52, 0.87), (-2.36, 0.62)], 0.020, x), 'steel', 'graphite', 0.004 if Q else 0)
    put(box(0.19, 0.030, 0.40, T(0, 0.932, -2.34)), 'steel', 'graphite', 0.006 if Q else 0)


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
