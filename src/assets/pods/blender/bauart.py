# The four engines of plan step 3ZC, fifth draft (issue 32, 29.12.2026): slim hubs, new mouths, and the open technology of bausatz.py on every engine.
# Since the fourth draft: Every engine is a machine of its own and shows it: behind the painted collar
# its parts lie bare, heavy single bodies in front of a closed core, nothing one can look through and one open row of blades at most. The third draft
# was nothing but wheels, the second had pistons. Own designs, the form follows from the way of the air.
#
#   Widder W-3    one compressor feeds three fat burner tubes side by side, each with an exhaust of its own
#   Nautil IX     centrifugal compressor, nine elbows, nine slim cans round a hot core, one great exhaust in a ring of nine small ones
#   Kestrel VX-9  shock cone, one bare stage, a closed ribbed core with four bypass ducts, one long afterburner
#   Helix Q-7     closed reaction tube with coolant wound round it (podCells3.ts), coil stages and painted sashes in turn, one exhaust and four jets
#
# Blades, guide vanes and windings repeat round the axis, podCells3.ts makes them from one: here they would be half of the data.
#
# Runs in the namespace of triebwerk.py. Angles `a` are degrees from the top towards +x, seen from behind the nose.

P_ = lambda a, r, z: Vector((sin(rad(a)) * r, cos(rad(a)) * r, z))
S_ = lambda a: R('Z', -rad(a))   # y points outwards at that angle
P_and = lambda a, r, z: Matrix.Translation(P_(a, r, z))   # a place, z forward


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


def shell(a0, a1, r, z0, z1, key, th=0.020, r2=None, gap=0.19, alloy='own', cut=(), k=None, m=None, rim=0.0):
    """sheet bent round the engine (or round the z of `m`), riveted along its edge. `rim` = depth of a folded border below it"""
    put(arc(r, a0, a1, z0, z1, th, m, k, r2), key, alloy, 0.004 if Q else 0, cut=cut)
    r2 = r if r2 is None else r2
    q = lambda z: r + (r2 - r) * (z - z0) / (z1 - z0)
    if rim and Q:
        e, d = 0.012, math.degrees(0.012 / r)
        for za, zb in ((z0, z0 + e), (z1 - e, z1)):
            put(arc(q(za) - th + 0.001, a0, a1, za, zb, rim, m, k, q(zb) - th + 0.001), key, alloy)
        for aa, ab in ((a0, a0 + d), (a1 - d, a1)):
            put(arc(q(z0) - th + 0.001, aa, ab, z0, z1, rim, m, 1, q(z1) - th + 0.001), key, alloy)
    if not Q or not gap:
        return
    m = m or Matrix()
    da, nz, na = math.degrees(0.030 / r), max(1, round((z1 - z0) / gap)), max(1, round(rad(a1 - a0) * r / gap))
    for i in range(nz + 1):
        z = z0 + 0.028 + (z1 - z0 - 0.056) * i / nz
        for a in (a0 + da, a1 - da):
            stud(m @ S_(a) @ T(0, q(z), z), 0.0085)
    for i in range(1, na):
        a = a0 + da + (a1 - a0 - 2 * da) * i / na
        for z in (z0 + 0.028, z1 - 0.028):
            stud(m @ S_(a) @ T(0, q(z), z), 0.0085)


def along(a, r0, z0, r1, z1):
    """frame of a tube that lies at angle `a`: z runs down the tube, y looks away from the engine. Also its length"""
    A, B = P_(a, r0, z0), P_(a, r1, z1)
    z, x = (B - A).normalized(), P_(a + 90, 1, 0)
    y = z.cross(x)
    if y.dot(P_(a, 1, 0)) < 0:
        x, y = -x, -y
    M = Matrix((x, y, z)).transposed().to_4x4()
    M.translation = A
    return M, (B - A).length


def ribbed(r, z0, z1, k, h=0.014):
    """stations of a corrugated length, for a lathe profile that runs from z0 to z1"""
    out = []
    for i in range(k):
        a, d = z0 + (z1 - z0) * i / k, (z1 - z0) / k
        out += [(r, a), (r - h, a + d * 0.30), (r - h, a + d * 0.62), (r, a + d * 0.92)]
    return out


def holes(M, r, rows, half, n, size=0.017):
    """rows of round openings in the wall of a tube, on the side that looks out of the engine"""
    if Q:
        for j, z in enumerate(rows):
            for i in range(n):
                a = (i + 0.5 * (j % 2 + 0.5) - n / 2) / n * 2 * half
                put(rod(size, 0.012, M @ S_(a) @ T(0, r, z) @ TOY, by(6, 9, 14)), 'dark', 'graphite')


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
TUBES = (0, 120, 240)   # the three burners, the exhausts of podNozzleForms.ts (`battery`) stand behind them
BURNER_R, BURNER_AT = 0.400, 0.470   # radius of a burner tube, distance of its axis from the axis of the engine


def lobes(t, r, n):
    """outline between a circle of radius `r` (t = 0) and the hull of the three tubes (t = 1)"""
    P = []
    for i in range(n):
        w = i / n * 360
        q = max((BURNER_AT * cos(rad(w - a)) + math.sqrt(max(0, (BURNER_R + 0.028) ** 2 - (BURNER_AT * sin(rad(w - a))) ** 2))) if cos(rad(w - a)) > 0 else 0 for a in TUBES)
        P.append((w, r + (q - r) * t))
    return P


def widder_motor():
    """One bare stage behind the collar, a split pressure case with two rings that turn its vanes (their arms are levers, podCells3.ts), a cast manifold
    that parts the air, three fat burner tubes down to the stern. Tanks, pumps and lines lie in the valleys between them."""
    c = by(16, 44, 72)
    f = by(12, 36, 60)
    put(lathe([(0, 2.26), (0.38, 2.26), (0.450, 2.04), (0.500, 1.88), (0, 1.88)], f), 'steel', 'titan')
    # pressure case, split along both flanks; the rings on its back turn the vanes inside
    put(lathe([(0.45, 1.90), (0.850, 1.90), (0.850, 1.83), (0.800, 1.79), (0.782, 1.46), (0.775, 1.22), (0.840, 1.18), (0.840, 1.11), (0.45, 1.11)], c, None, True), 'steel', 'titan', 0.006 if Q else 0)
    bolted(0.80, 0.905, 1.875, 0.048, 30, 'steel', 'graphite', None, c)
    for a in (90, 270):
        put(box(0.060, 0.085, 0.58, S_(a) @ T(0, 0.812, 1.505)), 'steel', 'graphite', 0.005 if Q else 0)
        for i in range(by(0, 6, 7)):
            for s in SIDES:
                bolt(S_(a) @ T(s * 0.030, 0.826, 1.28 + i * 0.46 / (by(1, 6, 7) - 1)) @ R('Y', s * HALF), 0.0105, 0.010, 'chrome', 'polished')
    for z, r in ((1.68, 0.872), (1.41, 0.862)):
        ring(r, r + 0.030, z - 0.020, z + 0.020, 'copper', 'brass', c, 0.004)
        for i in range(by(4, 8, 8)):
            put(box(0.050, 0.060, 0.075, S_((i + 0.5) / by(4, 8, 8) * 360) @ T(0, r - 0.030, z)), 'steel', 'graphite', 0.004 if Q else 0)
    for a in (70, 290):   # the two jacks of those rings
        ram(P_(a, 0.90, 1.56), P_(a + (14 if a < 180 else -14), 0.90, 1.56), 0.024)
    for z in (1.56, 1.30) if Q else ():
        ring(0.770, 0.806, z - 0.008, z + 0.008, 'steel', 'graphite', c, 0)
    # manifold: round in front, three lobes behind, stiffened by webs
    k = by(18, 60, 96)
    put(loft([[P_(w, r, z) for w, r in lobes(t, q, k)] for z, t, q in ((1.12, 0.0, 0.845), (1.03, 0.0, 0.860), (0.92, 0.22, 0.860), (0.80, 0.62, 0.850), (0.70, 0.94, 0.850), (0.63, 1.0, 0.85))]), 'steel', 'graphite')
    bolted(0.80, 0.900, 1.095, 0.046, 30, 'steel', 'titan', None, c)
    for a in TUBES:
        for d in (-34, 0, 34) if Q else ():
            put(loft([[P_(a + d * q, r, z) + S_(a + d * q) @ Vector((x, y, 0)) for x, y in ((-0.011, -0.03), (0.011, -0.03), (0.008, 0.026), (-0.008, 0.026))] for r, z, q in ((0.862, 1.04, 1.0), (0.862, 0.90, 0.92), (0.868 - abs(d) * 0.0022, 0.72, 0.84))]), 'steel', 'graphite', 0.002)
    for a in TUBES:   # the burner tubes themselves are `widder_brenner`, here they only take light away
        put(rod(BURNER_R - 0.01, 2.5, P_and(a, BURNER_AT, -0.64), 16), 'ghost')
    # paint: jackets over parts of the tubes, the third one stays bare
    for n_, (i, z0, z1, d0, d1, key) in enumerate(((0, 0.13, 0.50, -66, 66, 'hull'), (0, -1.80, -1.22, -70, 70, 'hull2'), (1, -0.86, -0.36, -44, 74, 'hull2'), (1, 0.13, 0.50, -60, 80, 'hull'), (2, -1.80, -1.22, -80, 64, 'hull'))):
        a = TUBES[i]
        with blech('widder_rohr%d' % (n_ + 1)):
            shell(a + d0, a + d1, BURNER_R + 0.026, z0, z1, key, 0.015, None, 0.17, m=Matrix.Translation(P_(a, BURNER_AT, 0)))
    # valleys: a drilled arm from the collar to the stern in each, tanks and lines beside it
    for a in (60, 180, 300):
        st = ((2.38, 0.985, 0.054, 0.070), (1.10, 0.985, 0.052, 0.066), (0.52, 0.800, 0.050, 0.066), (-1.05, 0.760, 0.046, 0.062), (-1.95, 0.800, 0.044, 0.058))
        bore = [rod(0.036, 0.5, S_(a) @ T(0, 0.986, z) @ TOX, by(6, 12, 18)) for z in (2.14, 1.98, 1.82, 1.62, 1.46, 1.30)] + [rod(0.032, 0.5, S_(a) @ T(0, 0.795 - 0.024 * (0.52 - z), z) @ TOX, by(6, 12, 18)) for z in (0.36, 0.20, 0.04, -0.12, -0.28, -0.44, -0.60, -0.76, -0.92)] if Q else ()
        put(loft([[P_(a, r, z) + S_(a) @ Vector((x, y, 0)) for x, y in ((-w, -h), (w, -h), (w * 0.8, h), (-w * 0.8, h))] for z, r, w, h in st]), 'hull2' if a != 180 else 'steel', 'own' if a != 180 else 'graphite', bev=0.007 if Q else 0, cut=bore)
        for z, r in ((1.875, 0.930), (1.095, 0.930)):
            put(box(0.130, 0.080, 0.072, S_(a) @ T(0, r, z)), 'steel', 'graphite', 0.006 if Q else 0)
            for s in SIDES if Q else ():
                bolt(S_(a) @ T(s * 0.052, r + 0.040, z) @ TOY, 0.0115, 0.010, 'chrome', 'polished')
        for z in (0.40, -0.68, -1.50):   # saddles that take the two tubes beside it
            h = 0.130 if z > 0 else 0.050   # (the front one hung 5 cm under its beam until 3ZW)
            put(box(0.34, h, 0.075, S_(a) @ T(0, 0.640 + h / 2, z), (0.55, 1)), 'steel', 'graphite', 0.006 if Q else 0)
    for s in SIDES:
        for k_, (d, r, z0, z1, q) in enumerate(((-13, 0.735, 0.30, -0.46, 0.074), (13, 0.735, 0.02, -0.62, 0.062))):
            p = P_(s * 60 + d, r, 0)
            put(lathe([(0, z1), (q * 0.5, z1 + 0.012), (q, z1 + 0.07), (q, z0 - 0.07), (q * 0.5, z0 - 0.012), (0, z0)], by(8, 18, 28), T(p.x, p.y, 0)), 'copper' if k_ else 'steel', 'brass' if k_ else 'own')
            for u in (0.22, 0.78):
                ring(q * 0.94, q + 0.011, z1 + (z0 - z1) * u - 0.014, z1 + (z0 - z1) * u + 0.014, 'dark', 'graphite', by(8, 18, 28), 0, T(p.x, p.y, 0))
        for k_, d in enumerate((-9, 10, 15)):   # fuel, oil and air from the collar to the stern
            r = 0.015 + 0.005 * k_
            pipe([P_(s * 60 + d * 0.6, 0.960, 2.32), P_(s * 60 + d * 0.8, 0.985, 1.30), P_(s * 60 + d, 0.900, 0.86), P_(s * 60 + d, 0.835, 0.44), P_(s * 60 + d * 0.8, 0.810, -0.80), P_(s * 60 + d * 0.7, 0.840, -1.94)], r, ('copper', 'dark', 'steel')[k_], ('own', 'own', 'titan')[k_], [(0, 0.5), (1, 0.4), (3, 0.3), (3, 0.8), (4, 0.6)])
        unit(0.19, 0.09, 0.30, S_(s * 60 - 6) @ T(0, 0.700, -1.10), 5)
        pipe([P_(s * 30, 0.80, -1.34), P_(s * 42, 0.885, -1.34), P_(s * 78, 0.885, -1.34), P_(s * 90, 0.80, -1.34)], 0.046, 'steel', 'burnt', [(0, 0.5), (1, 0.5), (2, 0.5)], 0.10, by(6, 14, 22))   # balance pipe between two burners
        put(box(0.075, 0.070, 0.110, T(s * 0.24, 0.808, -0.62)), 'steel', 'graphite', 0.006 if Q else 0)   # feet of the rams of the neck plate
    # gear case with starter, pumps and oil tank, hung into the lower valley
    put(box(0.50, 0.40, 0.92, T(0, -0.800, 0.32), (1.10, 1)), 'steel', 'graphite', 0.018)
    for i in range(by(0, 9, 11)):
        put(box(0.46, 0.022, 0.014, T(0, -1.008, -0.08 + i * 0.80 / (by(2, 9, 11) - 1))), 'steel', 'graphite')
    for x, r, z, l in ((-0.15, 0.090, 0.78, 0.30), (0.14, 0.072, 0.78, 0.22), (-0.13, 0.066, -0.14, -0.26), (0.12, 0.084, -0.14, -0.32)):
        put(lathe([(0, 0), (r, 0), (r, l * 0.62), (r * 0.72, l * 0.9), (r * 0.5, l), (0, l)], by(8, 18, 28), T(x, -0.880, z)), 'copper' if x > 0.13 else 'dark', 'brass' if x > 0.13 else 'graphite', 0.004 if Q else 0)
    unit(0.26, 0.08, 0.30, T(0, 0.945, 1.50), 6)
    pipe([(0.06, 0.965, 1.32), (0.06, 1.00, 1.18), (0.05, 0.95, 0.80)], 0.014, 'dark', 'own', [(1, 0.4)])
    # collar: a duct in a frame, four armoured plates round it (muster.py)
    widder_kragen()
    c = by(24, 40, 72)
    out = [(1.02 * math.copysign(abs(cos(a)) ** 0.42, cos(a)), 0.98 * math.copysign(abs(sin(a)) ** 0.42, sin(a)) - 0.02) for a in (i / c * TAU for i in range(c))]
    inn = lambda r: [(cos(i / c * TAU) * r, sin(i / c * TAU) * r) for i in range(c)]
    put(frame([(x * 1.035, y * 1.035) for x, y in out], inn(0.90), 3.18, 3.36), 'steel', 'graphite', 0.02, by(1, 2, 3))
    for i in range(by(0, 12, 20)):
        k = int(i / by(1, 12, 20) * c)
        bolt(T(out[k][0] * 0.965, out[k][1] * 0.965, 3.36), 0.026, 0.02, 'chrome', 'polished')
    put(lathe([(0.900, 2.10), (0.935, 2.10), (0.945, 2.26), (1.0, 2.29), (1.0, 2.46), (0.900, 2.46)], c, None, True), 'steel', 'graphite', 0.005 if Q else 0)
    for i in range(8):
        put(box(0.060, 0.50, 0.20, R('Z', (i + 0.5) / 8 * TAU) @ T(0, 0.65, 2.32), (0.6, 1)), 'steel', 'graphite', 0.010 if Q else 0)
    # stern: thrust plate that takes the three tubes, ribbed barrel round their ends
    put(lathe([(0.0, -1.86), (0.84, -1.86), (0.90, -1.92), (0.90, -2.02), (0.86, -2.07), (0, -2.07)], by(16, 36, 60)), 'steel', 'graphite', 0.01)
    for i in range(by(0, 24, 30)):
        bolt(P_and(i / by(1, 24, 30) * 360, 0.872, -1.880), 0.013, 0.010, 'chrome', 'polished')
    put(lathe([(0.30, -2.05), (0.88, -2.05), (0.90, -2.30), (0.88, -2.7), (0.83, -3.40), (0.72, -3.40), (0.72, -2.42), (0.30, -2.42)], by(18, 40, 70), None, True), 'steel', 'titan', 0.008 if Q else 0)
    for z, r in ((-2.30, 0.885), (-2.78, 0.875), (-3.34, 0.825)):
        flange(r, z, 0.055, 0.05)
    for i in range(by(6, 12, 20)):
        put(box(0.022, 0.07, 0.42, R('Z', i / by(6, 12, 20) * TAU) @ T(0, 0.90, -2.54)), 'dark', 'graphite')
    for s in SIDES:   # three painted plates on two hoops, one set to each side
        with blech('widder_schuerze' + ('1' if s > 0 else '2')):
            for a in (30, 90, 150):
                put(arc(0.915, s * a - 22, s * a + 22, -3.26, -2.88, 0.022, r2=0.945), 'hull' if a == 90 else 'hull2', bev=0.006)
            for z, r in ((-3.20, 0.899), (-2.95, 0.919)):
                put(arc(r, *side(s, 9, 171), z - 0.014, z + 0.014, 0.012), 'steel', 'graphite', 0.002 if Q else 0)
    for s in SIDES:   # two fins on the shoulder of the stern, their rudders hang behind them
        M = T(s * 0.50, 0.74, -2.10) @ R('Z', -s * rad(14))
        put(raw([M @ Vector(p) for p in [(-0.045, 0, 0.10), (0.045, 0, 0.10), (0.045, 0, -0.66), (-0.045, 0, -0.66), (-0.012, 0.86, -0.46), (0.012, 0.86, -0.46), (0.022, 0.86, -0.66), (-0.022, 0.86, -0.66)]], HEXA), 'hull', bev=0.008)
        put(box(0.16, 0.07, 0.9, M @ T(0, 0.02, -0.34)), 'dark', 'graphite', 0.012)


def tub(i, d, z, h=0.0):
    """place on the skin of burner `i`, `d` degrees beside the direction it looks"""
    return P_and(TUBES[i], BURNER_AT, 0) @ S_(TUBES[i] + d) @ T(0, BURNER_R + 0.010 + h, z)


def widder_technik():
    """What was still missing between the burners, on the case and round the stern: electronics, coolers, grilles, open cables and hoses."""
    for a in TUBES:
        put(rod(BURNER_R, 2.5, P_and(a, BURNER_AT, -0.64), 16), 'ghost')
    put(rod(0.80, 0.80, T(0, 0, 1.50), 20), 'ghost')
    put(rod(0.88, 1.30, T(0, 0, -2.70), 20), 'ghost')
    for s in SIDES:
        k = 1 if s > 0 else 2
        louvre(0.32, 0.42, 10, T(s * 1.016, -0.02, 2.98) @ R('Z', -s * HALF))                                    # collar, between the two signs
        board(0.27, 0.42, tub(0, s * 60, -1.50, 0.022), 3 + s)
        cooler(0.24, 0.075, 0.46, 23, tub(k, -s * 30, -1.49, 0.022))
        louvre(0.30, 0.30, 8, tub(k, s * 22, -1.45, 0.022))
        junction(tub(0, s * 68, -0.96, 0.006), 0.15, 0.075, 0.19)
        valve(tub(k, -s * 52, 0.30, 0.050), 0.027)
        loom([P_(s * 10, 0.985, 1.42), P_(s * 20, 0.965, 1.32), P_(s * 46, 0.945, 1.29), P_(s * 62, 0.945, 1.46)], 6, 0.0075, 5 + s)
        loom([P_(s * 64, 0.905, 1.04), P_(s * 64, 0.900, 0.42), P_(s * 63, 0.878, -0.90), P_(s * 56, 0.900, -1.02)], 6, 0.0090, 9 + s)
        loom([P_(s * 52, 0.848, -0.93), P_(s * 47, 0.900, -1.12), P_(s * 41, 0.905, -1.26)], 5, 0.0075, 13 + s)
        loom([P_(s * 41, 0.890, -1.76), P_(s * 44, 0.955, -1.98), P_(s * 48, 0.965, -2.40), P_(s * 50, 0.965, -2.80)], 6, 0.0080, 17 + s)
        hose([P_(s * 42, 0.850, -0.16), P_(s * 50, 0.975, -0.18), P_(s * 70, 0.975, -0.36), P_(s * 80, 0.850, -0.40)], 0.032)
        hose([P_(s * 40, 0.855, -0.50), P_(s * 50, 0.965, -0.54), P_(s * 68, 0.965, -0.72), P_(s * 80, 0.850, -0.78)], 0.026, 'steel', 'titan')
        hose([P_(s * 74, 0.940, 1.02), P_(s * 72, 0.985, 0.80), P_(s * 76, 0.930, 0.46), P_(s * 84, 0.860, 0.30)], 0.030)
        louvre(0.30, 0.36, 9, S_(s * 45) @ T(0, 0.925, -2.54))
        louvre(0.30, 0.36, 9, S_(s * 138) @ T(0, 0.925, -2.54))
        hose([P_(s * 118, 0.88, -1.94), P_(s * 118, 1.00, -2.10), P_(s * 120, 0.99, -2.62), P_(s * 122, 0.93, -2.86)], 0.028, 'copper', 'own')
    louvre(0.40, 0.27, 7, tub(0, 0, 0.315, 0.022))
    louvre(0.34, 0.46, 11, T(0.06, 0.959, 2.96))
    board(0.32, 0.40, S_(0) @ T(0, 0.930, -2.50), 21)
    loom([P_(a, 0.968, -2.83) for a in range(-150, 151, 20)], 3, 0.0095, 23, 0.10)
    cooler(0.30, 0.080, 0.50, 23, S_(180) @ T(0, 0.880, -1.10), 'steel', 'titan')
    hose([P_(172, 0.900, -0.80), P_(168, 1.000, -0.66), P_(166, 1.010, -0.42), P_(170, 0.960, -0.24)], 0.030)


def widder_brenner():
    """One of the three burner tubes, drawn at the top (podCells3.ts turns it into its three places): ribbed air jacket, injector belt, burner with its
    holes, bellows, hot tube."""
    n = by(12, 30, 48)
    M = P_and(0, BURNER_AT, 0)
    q = lambda w, r, z: M @ P_(w, r, z)
    for a in (120, 240):
        put(rod(BURNER_R, 2.5, P_and(a, BURNER_AT, -0.64), 16), 'ghost')
    bolted(0.385, 0.452, 0.610, 0.046, 18, 'steel', 'titan', M, n)
    put(lathe([(0, 0.66), (BURNER_R, 0.66), (BURNER_R, 0.52)] + ribbed(BURNER_R + 0.010, 0.50, 0.10, by(2, 6, 8), 0.024) + [(BURNER_R, 0.08), (BURNER_R - 0.01, 0.0), (0, 0.0)], n, M), 'steel', 'titan')
    put(lathe([(0, 0.02), (BURNER_R - 0.012, 0.02), (BURNER_R + 0.006, -0.05), (BURNER_R + 0.010, -0.30), (BURNER_R + 0.004, -0.80), (BURNER_R - 0.022, -0.90), (0, -0.90)], n, M), 'steel', 'burnt')
    put(lathe([(0, -0.88), (BURNER_R - 0.02, -0.88)] + ribbed(BURNER_R - 0.004, -0.90, -1.16, by(1, 5, 6), 0.030) + [(BURNER_R - 0.02, -1.17), (0, -1.17)], n, M), 'steel', 'own')
    put(lathe([(0, -1.15), (BURNER_R - 0.014, -1.15), (BURNER_R - 0.018, -1.92), (0, -1.92)], n, M), 'steel', 'burnt')
    for z, w in ((-0.875, 0.040), (-1.185, 0.040), (-1.82, 0.050)):
        bolted(BURNER_R - 0.03, BURNER_R + 0.040, z, w, 18, 'steel', 'graphite', M, n)
    for z in (-1.42, -1.62):
        ring(BURNER_R - 0.03, BURNER_R + 0.006, z - 0.014, z + 0.014, 'steel', 'titan', n, 0.003, M)
    holes(M, BURNER_R + 0.006, (-0.52, -0.64, -0.76), 96, 9, 0.022)
    k = by(3, 6, 7)
    for j in range(k):   # injectors on their belt, a copper pigtail each
        w = (j / (k - 1) - 0.5) * 190
        put(box(0.090, 0.032, 0.105, M @ S_(w) @ T(0, BURNER_R + 0.018, -0.165)), 'steel', 'graphite', 0.004 if Q else 0)
        put(rod(0.022, 0.075, M @ S_(w) @ T(0, BURNER_R + 0.062, -0.165) @ TOY, by(5, 9, 14)), 'copper', 'brass')
        pipe([q(w, BURNER_R + 0.095, -0.165), q(w, BURNER_R + 0.118, -0.115), q(w, BURNER_R + 0.088, -0.045)], 0.0135, 'copper', 'own', (), 0.05)
        for s in SIDES if Q else ():
            bolt(M @ S_(w) @ T(s * 0.032, BURNER_R + 0.034, -0.128) @ TOY, 0.009, 0.008, 'chrome', 'polished')
    pipe([q(d, BURNER_R + 0.086, -0.040) for d in by((-100, -50, 0, 50, 100), range(-105, 106, 15), range(-105, 106, 10))], 0.018, 'copper', 'own', (), 0.01, by(4, 7, 10))


def widder_leit():
    """Arm of a guide vane: x along its spindle, outwards, z along the engine. The ring takes it by the pin at its end."""
    if Q:
        put(rod(0.017, 0.085, T(0.040, 0, 0) @ TOX, by(5, 9, 14)), 'steel', 'polished')
    put(raw([(0.070, -0.019, 0.022), (0.070, 0.019, 0.022), (0.070, 0.010, -0.098), (0.070, -0.010, -0.098), (0.084, -0.019, 0.022), (0.084, 0.019, 0.022), (0.084, 0.010, -0.098), (0.084, -0.010, -0.098)], HEXA), 'steel', 'titan', 0.003 if Q else 0)
    if Q:
        put(rod(0.007, 0.034, T(0.080, 0, -0.088) @ TOX, 7), 'copper', 'brass')


def widder_ramme():
    """Intake in front of the collar: the painted shroud grows towards the crown, so the upper lip leads by a third of a metre. A smooth duct runs from the
    square mouth to the round fan, nothing stands in it (issue 32, 30.12.2026: no bars in front of an intake). Under the chin a lamella cooler."""
    c = by(24, 40, 72)
    A = [i / c * TAU for i in range(c)]
    O = lambda k: [(1.02 * k * math.copysign(abs(cos(a)) ** 0.42, cos(a)), 0.98 * k * math.copysign(abs(sin(a)) ** 0.42, sin(a)) - 0.02) for a in A]
    lean = lambda y: 0.165 * (y + 1.0)
    ply = lambda L, z, k: [(x, y, z + k * lean(y)) for x, y in L]
    def skin(rings):   # closed band of quads through rings with the same number of corners
        v = [p for r in rings for p in r]
        m = len(rings)
        return raw(v, [(k * c + i, k * c + (i + 1) % c, (k + 1) % m * c + (i + 1) % c, (k + 1) % m * c + i) for k in range(m) for i in range(c)])
    round_ = lambda r: [(cos(a) * r, sin(a) * r) for a in A]
    put(skin([ply(O(1.012), 3.362, 0), ply(O(1.000), 3.490, 1), ply(O(0.930), 3.490, 1), ply(O(0.930), 3.362, 0)]), 'hull2', bev=0.008 if Q else 0)
    put(skin([ply(O(1.022), 3.376, 0.10), ply(O(1.018), 3.420, 0.45), ply(O(0.98), 3.420, 0.45), ply(O(0.98), 3.376, 0.10)]), 'hull', bev=0.004 if Q else 0)
    put(skin([ply(O(0.996), 3.488, 1), ply(O(0.972), 3.560, 1), ply(O(0.905), 3.548, 1), ply(O(0.892), 3.488, 1)]), 'steel', 'graphite', 0.016 if Q else 0, by(1, 2, 3))
    put(skin([ply(O(0.896), 3.500, 1), ply(O(0.880), 3.430, 0.5), ply(round_(0.893), 3.335, 0), ply(round_(0.905), 3.335, 0), ply(O(0.900), 3.430, 0.5), ply(O(0.915), 3.500, 1)]), 'steel', 'titan')
    for s in SIDES:
        for i in range(by(0, 5, 7)):   # bolts of the shroud, on its flat flanks
            bolt(T(s * 1.036, -0.62 + i * 1.20 / (by(2, 5, 7) - 1), 3.398) @ R('Y', s * HALF), 0.013, 0.010, 'chrome', 'polished')
        put(box(0.028, 0.150, 0.66, T(s * 0.665, -1.075, 2.96)), 'hull2', bev=0.005 if Q else 0)
        pipe([(s * 0.700, 0.975, 2.60), (s * 0.700, 0.995, 2.90), (s * 0.690, 1.000, 3.24), (s * 0.660, 0.985, 3.46)], 0.0160, 'dark', 'own', [(0, 0.5), (1, 0.5), (2, 0.4)])   # leads of the jacks and lamps
    cooler(0.54, 0.105, 1.26, 46, T(0, -1.000, 2.96) @ R('Z', math.pi) @ R('Y', HALF), 'steel', 'titan', 3)
    put(box(1.32, 0.020, 0.050, T(0, -1.142, 3.270)), 'steel', 'polished', 0.005 if Q else 0)
    put(box(1.32, 0.020, 0.050, T(0, -1.142, 2.660)), 'steel', 'graphite', 0.005 if Q else 0)


# ================================================================ Nautil IX
CANS = [20 + 40 * i for i in range(9)]   # places of the cans, the gaps between them lie at 0, 40, 80 …: the lids stand over three of them


def nautil_motor():
    """Centrifugal compressor behind a wire cage. Nine elbows turn the air into nine cans that hang free between two flanges, a hot core closes the view."""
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
    for n_, fields, joints in (('1', (0, 1, 2), (60, 120)), ('2', (3, 5), ())):   # painted face, one field left bare: two halves, their fields hang on straps
        with blech('nautil_gesicht' + n_):
            for i in fields:
                shell(i * 60 + 4, i * 60 + 56, 0.968, 2.262, 2.372, 'hull2' if i == 1 else 'hull', 0.016, 0.780, 0.15)
            for a in joints:
                put(box(0.20, 0.010, 0.050, S_(a) @ T(0, 0.880, 2.322) @ R('X', rad(59.7))), 'steel', 'graphite', 0.002 if Q else 0)
            if not joints:
                put(arc(0.900, 232, 308, 2.311, 2.327, 0.012, r2=0.873), 'steel', 'graphite', 0.002 if Q else 0)
    with blech('nautil_guertel'):
        shell(-52, 52, 1.004, 1.74, 1.915, 'hull', 0.016, 1.004, 0.16)
    with blech('nautil_bauch'):
        shell(128, 232, 1.004, 1.74, 1.915, 'hull2', 0.016, 1.004, 0.16)
    # mouth: a slim lip, behind it a collar of slanted lamellae: the air comes from the front and between them. Nothing stands in it (issue 32)
    put(lathe([(0.708, 2.90), (0.712, 3.00), (0.728, 3.055), (0.752, 3.080), (0.778, 3.055), (0.792, 2.97), (0.782, 2.90)], n, None, True), 'steel', 'graphite')
    ring(0.738, 0.766, 3.060, 3.088, 'steel', 'polished', n, 0.006)
    ring(0.775, 0.826, 2.79, 2.885, 'hull', 'own', n)
    comb(0.742, 0.822, 2.415, 2.795, 60, 54)
    for z in (2.54, 2.67):
        ring(0.758, 0.806, z - 0.006, z + 0.006, 'steel', 'graphite', n, 0)
    for i in range(8):
        put(box(0.026, 0.050, 0.50, S_(i * 45 + 22.5) @ T(0, 0.775, 2.62) @ R('X', rad(-5)), (0.6, 1)), 'steel', 'graphite', 0.004 if Q else 0)
    # hot core: a quilted heat shield in hoops
    f = by(14, 36, 60)
    put(lathe([(0, 1.58), (0.60, 1.58), (0.56, 1.20), (0.475, 0.86), (0.455, 0.30), (0.440, -0.60), (0.420, -1.52), (0, -1.52)], f), 'steel', 'graphite')
    for i in range(by(4, 9, 11)):
        z = 0.72 - i * 2.10 / (by(4, 9, 11) - 1)
        ring(0.40, 0.482 - 0.026 * (0.72 - z) / 2.1, z - 0.016, z + 0.016, 'steel', 'burnt' if i % 3 else 'titan', f, 0.003)
    for i in range(by(0, 18, 27)):
        put(box(0.012, 0.022, 2.05, S_(i / by(1, 18, 27) * 360) @ T(0, 0.455, -0.34) @ R('X', rad(0.9))), 'steel', 'graphite')
    # nine elbows and cans are `nautil_rohr`, here they only take light away. Every third one wears paint, every third an igniter with its lead
    for i, a in enumerate(CANS):
        m, L = along(a, 0.690, 1.02, 0.565, -1.52)
        put(rod(0.150, L, m @ T(0, 0, L / 2), 12), 'ghost')
        if i % 3 == 1:
            with blech('nautil_rohrblech%d' % (i // 3 + 1)):
                shell(-78, 78, 0.176, 0.44, 1.38, 'hull' if i != 4 else 'hull2', 0.011, None, 0.19, m=m)
        if i % 3 == 0:
            put(rod(0.020, 0.10, at(P_(a - 6, 0.86, 0.50), P_(a - 6, 1, 0)), by(5, 8, 12)), 'copper', 'brass')
            pipe([P_(a - 6, 0.91, 0.50), P_(a - 6, 0.94, 0.42), P_(a - 18, 0.86, 0.30), P_(a - 20, 0.72, 0.10)], 0.0095, 'dark')
    put(hoop(0.905, 0.018, T(0, 0, 0.80), n, by(4, 7, 10)), 'copper', 'own')
    put(hoop(0.822, 0.013, T(0, 0, -0.34), n, by(4, 6, 8)), 'steel', 'titan')
    for a in (40, 160, 200, 320):   # tie rods with turnbuckles
        p, q = P_(a, 0.955, 1.70), P_(a, 0.735, -1.52)
        bar(p, q, 0.017, 'steel', 'polished')
        bar(p.lerp(q, 0.45), p.lerp(q, 0.55), 0.030, 'steel', 'graphite', 6)
    for a, r, z, w in ((80, 0.60, 0.30, 0.13), (280, 0.60, 0.10, 0.13), (240, 0.60, -0.55, 0.12), (120, 0.59, -0.70, 0.12)):   # what hangs in the gaps: valve blocks and a pump
        unit(w, 0.10, 0.30, S_(a) @ T(0, r, z), 5)
    for a in (0, 120, 240):   # feet of the rams under the lids
        put(box(0.30 if a == 0 else 0.12, 0.090, 0.110, S_(a) @ T(0, 0.485, 0.72)), 'steel', 'graphite', 0.006 if Q else 0)
    # hood over the hot ends: four painted sheets, between them the cans stay bare
    for n_, a0, a1, key in (('1', 8, 64, 'hull'), ('1', 116, 172, 'hull2'), ('2', 188, 244, 'hull'), ('2', 296, 352, 'hull2')):
        with blech('nautil_haube' + n_):
            shell(a0, a1, 0.752, -1.50, -1.00, key, 0.015, 0.792, 0.17)
            if key == 'hull':   # two straps hold the pair together
                for z, r in ((-1.40, 0.746), (-1.10, 0.770)):
                    put(arc(r, a0 + 50, a0 + 114, z - 0.013, z + 0.013, 0.010), 'steel', 'graphite', 0.002 if Q else 0)
    # turbine case, stern: stepped barrel, painted sheets, the comb that carries the rudder
    put(lathe([(0.30, -1.50), (0.690, -1.50), (0.730, -1.58), (0.725, -1.80), (0.670, -1.92), (0.655, -2.18), (0.30, -2.18)], n, None, True), 'steel', 'burnt', 0.006 if Q else 0)
    bolted(0.66, 0.765, -1.535, 0.050, 27, 'steel', 'graphite', None, n)
    for z in (-1.68, -1.76):
        ring(0.70, 0.752, z - 0.011, z + 0.011, 'steel', 'titan', n, 0.003)
    put(lathe([(0.30, -2.16), (0.70, -2.16), (0.70, -2.42), (0.66, -2.46), (0.66, -2.74), (0.62, -2.78), (0.62, -3.02), (0.58, -3.06), (0.58, -3.24), (0.48, -3.24), (0.48, -2.3), (0.30, -2.3)], n, None, True), 'steel', 'titan', 0.006 if Q else 0)
    for z, r in ((-2.18, 0.70), (-2.76, 0.65), (-3.20, 0.58)):
        bolted(r - 0.03, r + 0.045, z, 0.045, 18, 'steel', 'graphite', None, n)
    for a in range(0, 360, 60):
        with blech('nautil_mantel' + ('1' if a < 180 else '2')):
            shell(a + 4, a + 56, 0.735, -2.68, -2.26, 'hull2' if a in (60, 240) else 'hull', 0.018, None, 0.14)
            if a % 180 == 0:   # half a jacket: three plates on two hoops
                for z in (-2.63, -2.31):
                    put(arc(0.718, a + 5, a + 175, z - 0.013, z + 0.013, 0.010), 'steel', 'graphite', 0.002 if Q else 0)
    put(box(0.10, 0.046, 0.20, T(0, 0.720, -2.40)), 'steel', 'graphite', 0.003 if Q else 0)   # foot of the tow lug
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


def nautil_technik():
    """Between and over the cans: electronics, coolers, hoses and open cables, grilles in the hood."""
    for i, a in enumerate(CANS):
        m, L = along(a, 0.690, 1.02, 0.565, -1.52)
        put(rod(0.158, L, m @ T(0, 0, L / 2), 12), 'ghost')
    put(rod(0.99, 0.40, T(0, 0, 1.92), 24), 'ghost')
    put(rod(0.70, 0.60, T(0, 0, -2.46), 24), 'ghost')
    for s in SIDES:
        M = S_(s * 79) @ T(0, 0.875, 0.10)
        board(0.27, 0.40, M, 31 + s)
        for z in (-0.13, 0.13):
            put(box(0.050, 0.120, 0.030, M @ T(0, -0.055, z), (1, 0.6)), 'steel', 'graphite')
        saddle(M, 0.111, 0.50, (-0.13, 0.13))
        cooler(0.25, 0.080, 0.50, 28, S_(s * 42) @ T(0, 0.868, -0.38))
        saddle(S_(s * 42) @ T(0, 0.868, -0.38), 0.126, 0.50, (-0.16, 0.16), 0.15)
        louvre(0.27, 0.32, 8, S_(s * 36) @ T(0, 0.782, -1.25) @ R('X', rad(-4.5)))
        louvre(0.27, 0.32, 8, S_(s * 150) @ T(0, 0.782, -1.25) @ R('X', rad(-4.5)))
        louvre(0.36, 0.13, 4, S_(s * 27) @ T(0, 1.008, 1.828))
        junction(S_(s * 60) @ T(0, 0.892, 0.62), 0.14, 0.070, 0.18)
        stand(S_(s * 60) @ T(0, 0.892, 0.62), 0.074, ((-0.042, -0.03), (0.042, 0.03)))
        valve(S_(s * 24) @ T(0, 0.905, 0.72), 0.028)
        loom([P_(s * 62, 1.000, 1.66), P_(s * 62, 1.010, 1.34), P_(s * 61, 0.950, 0.94), P_(s * 60, 0.930, 0.76)], 7, 0.0080, 35 + s)
        loom([P_(s * 62, 0.930, 0.50), P_(s * 66, 0.925, 0.40), P_(s * 72, 0.925, 0.32)], 5, 0.0075, 39 + s)
        loom([P_(s * 78, 0.900, -0.12), P_(s * 72, 0.915, -0.36), P_(s * 64, 0.890, -0.80), P_(s * 60, 0.835, -1.30), P_(s * 60, 0.825, -1.56)], 6, 0.0080, 43 + s)
        hose([P_(s * 50, 0.990, 1.62), P_(s * 50, 1.060, 1.42), P_(s * 47, 1.030, 1.02), P_(s * 42, 0.930, 0.30), P_(s * 42, 0.915, -0.08)], 0.030)
        hose([P_(s * 42, 0.915, -0.68), P_(s * 44, 0.960, -0.84), P_(s * 52, 0.900, -0.98), P_(s * 58, 0.800, -1.02)], 0.026, 'steel', 'titan')
        hose([P_(s * 86, 0.860, 0.92), P_(s * 86, 0.985, 0.78), P_(s * 92, 0.985, 0.52), P_(s * 94, 0.860, 0.38)], 0.028)
        hose([P_(s * 66, 0.740, -1.92), P_(s * 66, 0.835, -2.04), P_(s * 72, 0.840, -2.72), P_(s * 76, 0.690, -2.92)], 0.026, 'copper', 'own')
        board(0.20, 0.24, S_(s * 118) @ T(0, 0.632, -2.90), 47 + s)
    loom([P_(a, 0.675, -3.02) for a in range(-160, 161, 20)], 4, 0.0070, 51, 0.08)
    comb(0.690, 0.748, -2.140, -1.960, 44, 0, t=0.007, alloy='burnt')


def nautil_rohr():
    """One elbow and its can, drawn at the top (podCells3.ts turns it into its nine places and tempers it): air from the compressor, swirler, burner in
    ribs, two rows of holes, hot end. A cross-lighting tube reaches to the next one."""
    put(rod(0.44, 3.0, T(0, 0, 0.0), 16), 'ghost')
    for g in (-40, 40):
        w, l = along(g, 0.690, 1.02, 0.565, -1.52)
        put(rod(0.155, l, w @ T(0, 0, l / 2), 12), 'ghost')
    pipe([P_(0, 0.80, 1.66), P_(0, 0.965, 1.47), P_(0, 0.915, 1.20), P_(0, 0.70, 0.96)], 0.108, 'steel', 'titan', (), 0.24, by(7, 13, 22))
    for r, z, d in ((0.880, 1.565, (0.62, -0.78)), (0.868, 1.140, (-0.62, -0.78))) if Q else ():   # weld and clamp
        band(P_(0, r, z), P_(0, d[0], 0) + Vector((0, 0, d[1])), 0.108, 0.032, 'steel', 'graphite')
    m, L = along(0, 0.690, 1.02, 0.565, -1.52)
    n, k = by(8, 19, 32), by(1, 5, 7)
    prof = [(0, 0), (0.085, 0.0), (0.130, 0.045), (0.158, 0.15), (0.160, 0.34)]
    for j in range(k):
        z = 0.46 + j * 0.92 / k
        prof += [(0.160, z), (0.149, z + 0.030), (0.149, z + 0.062), (0.160, z + 0.092)]
    put(lathe(prof + [(0.162, 1.46), (0.146, 1.76), (0.118, 2.14), (0.112, L), (0, L)], n, m), 'steel', 'burnt')
    bolted(0.150, 0.192, 0.34, 0.030, 8, 'steel', 'graphite', m, n)
    bolted(0.150, 0.190, 1.46, 0.028, 8, 'steel', 'graphite', m, n)
    ring(0.120, 0.158, 1.90, 1.93, 'steel', 'polished', n, 0.003, m)
    ring(0.105, 0.150, L - 0.05, L, 'steel', 'graphite', n, 0.003, m)
    holes(m, 0.1585, (0.20, 0.265), 80, 6, 0.014)
    holes(m, 0.1500, (1.58, 1.66), 80, 6, 0.013)
    bar(P_(12, 0.655, 0.44), P_(28, 0.655, 0.44), 0.036, 'steel', 'polished')
    bar(P_(13, 0.660, 0.44), P_(16, 0.657, 0.44), 0.047, 'steel', 'graphite')
    pipe([P_(0, 0.905, 0.80), P_(0, 0.895, 0.74), P_(0, 0.835, 0.68)], 0.0135, 'copper', 'own')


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
    # intake: eight wedge plates close from the shoulder to a knife-thin ring, a shock cone stands in it on the hub of the turbine, nothing crosses the mouth (issue 32). It runs forward with the speed
    front = []
    for x, y, _ in octagon(1.04, 0.96, 0.0, 0):
        a = math.atan2(x, y)
        front.append(Vector((sin(a) * 0.765, cos(a) * 0.765 + 0.02, 3.10 + 0.13 * cos(a))))
    rear = [Vector(p) for p in octagon(*KS[3])]
    def edge(i, t, o):
        p = front[i % 8].lerp(rear[i % 8], t)
        g = (1 + 0.045 * sin(math.pi * t)) * (1 - o * (0.013 + 0.095 * min(1, t * 1.5)))
        return Vector((p.x * g, (p.y - 0.03) * g + 0.03, p.z))
    kestrel_nase(edge)
    cuts = by((0.0, 0.17, 1.0), (0.0, 0.17, 0.60, 1.0), (0.0, 0.17, 0.60, 1.0))
    for j, (a, b) in enumerate(zip(cuts, cuts[1:])):
        a, b = a + (0.005 if j else 0), b - 0.005
        for i in range(8):
            q = lambda o: [edge(i, a, o).lerp(edge(i + 1, a, o), 0.006), edge(i, a, o).lerp(edge(i + 1, a, o), 0.994), edge(i, b, o).lerp(edge(i + 1, b, o), 0.994), edge(i, b, o).lerp(edge(i + 1, b, o), 0.006)]
            if j == 0:   # the lip stays on the duct
                wall(q(0), q(1), 'steel', 'titan')
                continue
            with blech('kestrel_nase' + kestrel_blech(i)):
                pull = lambda p, d: Vector((p.x * (1 - d / math.hypot(p.x, p.y - 0.03)), (p.y - 0.03) * (1 - d / math.hypot(p.x, p.y - 0.03)) + 0.03, p.z))
                A, B, C, D = q(0)
                wall(q(0), [pull(p, 0.017) for p in q(0)], 'hull2' if i in (3, 7) or (j == 1 and i in (4, 5, 6)) else 'hull')
                if not Q:
                    continue
                for P in ((A, B, B.lerp(C, 0.05), A.lerp(D, 0.05)), (D.lerp(A, 0.05), C.lerp(B, 0.05), C, D), (A, A.lerp(B, 0.03), D.lerp(C, 0.03), D), (B.lerp(A, 0.03), B, C, C.lerp(D, 0.03))):   # folded border
                    wall([pull(p, 0.016) for p in P], [pull(p, 0.030) for p in P], 'hull2' if i in (3, 7) else 'hull', bev=0)
                n_ = (B - A).cross(D - A).normalized()
                f = n_.to_track_quat('Y', 'Z').to_matrix().to_4x4()
                l = max(2, round((B - A).length / 0.15))
                for k in range(l):
                    for u, v, w in ((A, B, D), (D, C, A)):
                        p = u.lerp(v, (k + 0.5) / l)
                        stud(Matrix.Translation(p + (w - u).normalized() * 0.030) @ f, 0.0095)
    for i in range(8):
        bar(edge(i, 0, 0.5), edge(i + 1, 0, 0.5), 0.0085, 'steel', 'polished', by(4, 6, 8))
    for i, t0, t1, w, l in ((1, 0.22, 0.50, 0.44, 0.27), (0, 0.24, 0.50, 0.26, 0.25), (2, 0.24, 0.50, 0.26, 0.25), (5, 0.22, 0.50, 0.44, 0.27)):   # bleed grilles in the wedge plates
        a, b, c_, d = edge(i, t0, 0), edge(i + 1, t0, 0), edge(i + 1, t1, 0), edge(i, t1, 0)
        o, z_ = (a + b + c_ + d) / 4, ((a + b) / 2 - (c_ + d) / 2).normalized()
        y_ = (b - a).cross(z_).normalized()
        y_ = y_ if y_.dot(Vector((o.x, o.y, 0))) > 0 else -y_
        F = Matrix((y_.cross(z_), y_, z_)).transposed().to_4x4()
        F.translation = o + y_ * 0.004
        with blech('kestrel_nase' + kestrel_blech(i)):
            louvre(w, l, 7, F)
    n = by(14, 40, 60)
    put(lathe([(0, 3.66), (0.009, 3.648), (0.032, 3.54), (0.068, 3.40), (0, 3.40)], n), 'steel', 'polished')
    put(lathe([(0, 3.395), (0.069, 3.395), (0.146, 3.12), (0, 3.12)], n), 'steel', 'graphite', 0.003 if Q else 0)
    put(lathe([(0, 3.110), (0.149, 3.110), (0.206, 2.900), (0, 2.900)], n), 'hull2', bev=0.003 if Q else 0)
    put(lathe([(0, 2.890), (0.209, 2.890), (0.236, 2.77), (0.244, 2.64), (0.256, 2.50), (0.282, 2.33), (0, 2.33)], n), 'steel', 'titan', 0.003 if Q else 0)
    for i in range(by(0, 18, 24)):   # bleed slots round the widest place
        put(box(0.016, 0.010, 0.075, S_(i / by(1, 18, 24) * 360) @ T(0, 0.243, 2.690)), 'dark')
    for i in range(by(0, 10, 12)):
        stud(S_(i / by(1, 10, 12) * 360) @ T(0, 0.143, 3.142) @ R('X', rad(-16)), 0.006)
    bar((0, 0, 3.64), (0, 0, 3.690), 0.005, 'copper', 'brass', 6)
    for a in (0, 90, 180, 270):   # trimming lamellae along the walls
        comb(0.770, 0.850, 2.46, 2.84, 9, 0, a - 17, a + 17, 0.007)
    for i, a in enumerate((22, 68, 112, 158, 202, 248, 292, 338)):   # bypass doors behind the lip, every second one ajar
        k = 6 if a in (68, 112, 248, 292) else 1
        A, B = edge(0, 0.30, 0), edge(0, 0.62, 0)
        r0, r1 = 0.835, 0.925
        m = S_(a) @ T(0, r0 + 0.012, 2.80) @ R('X', rad(17 if i % 2 else 5))
        with blech('kestrel_nase' + ('dach' if a in (22, 338) else 'boden' if a in (158, 202) else '1' if a < 180 else '2')):
            put(box(0.19, 0.014, 0.24, m @ T(0, 0.012, -0.10)), 'dark' if i % 2 else 'steel', 'graphite', 0.003 if Q else 0)
            for d in (-0.07, 0.07) if Q else ():
                put(rod(0.012, 0.05, m @ T(d, 0.022, 0.02) @ TOX, 7), 'steel', 'titan')
    for a in (33, 147, 213, 327):   # strakes along the edges of the shoulder
        with blech('kestrel_schulter' + ('dach' if a in (33, 327) else 'boden')):
            put(raw([S_(a) @ Vector(p) for p in [(-0.012, 0.86, 2.86), (0.012, 0.86, 2.86), (0.014, 0.96, 1.52), (-0.014, 0.96, 1.52), (-0.004, 0.90, 2.80), (0.004, 0.90, 2.80), (0.006, 1.16, 1.62), (-0.006, 1.16, 1.62)]], HEXA), 'hull2', bev=0.0012 if Q else 0)
    def reach(t, O8=[(x * 0.94, y * 0.94) for x, y, _ in octagon(*KS[3])]):   # how far the shoulder is away in that direction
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
    O1 = [(x * 0.982, y * 0.982) for x, y, _ in octagon(*KS[1])]
    put(frame([(cos(i / c * TAU) * reach(i / c * TAU, O1), sin(i / c * TAU) * reach(i / c * TAU, O1)) for i in range(c)], [(cos(i / c * TAU) * 0.880, sin(i / c * TAU) * 0.880) for i in range(c)], 1.440, 1.470), 'steel', 'graphite', 0.004 if Q else 0)
    for z in (1.185, 1.385):
        ring(0.885, 0.940, z - 0.013, z + 0.013, 'steel', 'titan', c, 0.003)
    for i in range(by(12, 24, 24)):
        put(box(0.026, 0.040, 0.225, S_((i + 0.5) / by(12, 24, 24) * 360) @ T(0, 0.910, 1.285), (0.6, 1)), 'steel', 'graphite')
    for s in SIDES:
        unit(0.24, 0.085, 0.20, S_(s * 76) @ T(0, 0.965, 1.285), 5)
        unit(0.18, 0.085, 0.20, S_(s * 118) @ T(0, 0.960, 1.285), 4)
        put(lathe([(0, 0.17), (0.050, 0.16), (0.066, 0.11), (0.066, -0.11), (0.050, -0.16), (0, -0.17)], by(8, 16, 26), S_(s * 97) @ T(0, 0.975, 1.285) @ TOX), 'copper', 'brass')
        for x in (-0.08, 0.08):
            ring(0.062, 0.076, x - 0.012, x + 0.012, 'dark', 'graphite', by(8, 16, 26), 0, S_(s * 97) @ T(0, 0.975, 1.285) @ TOX)
    # shoulder: eight flat plates a bay, joints left open. Its rear bay is bare on both flanks: frames, stiffeners and boxes on the liner
    kestrel_schulter(reach)
    bare = [(0, i) for i in (0, 2, 3, 4, 6, 7)]
    for n_ in ('dach', 'boden', '1', '2'):
        with blech('kestrel_schulter' + n_):
            armour([octagon(*k) for k in KS], lambda j, i: 'hull2' if (j, i) in ((0, 1), (0, 5), (2, 4), (2, 6)) else 'hull', 0.024, 0.006, 0.010, bare + [(j, i) for j in range(3) for i in range(8) if kestrel_blech(i) != n_])
    for s in SIDES:
        with blech('kestrel_schulter' + ('1' if s > 0 else '2')):
            put(box(0.018, 0.20, 0.30, T(s * 1.052, 0.0, 1.72)), 'steel', 'graphite', 0.004 if Q else 0)
            for i in range(by(0, 5, 5)):
                put(box(0.022, 0.018, 0.24, T(s * 1.064, -0.07 + i * 0.035, 1.72) @ R('Z', s * 0.5)), 'dark', 'graphite')
    # waist: one bare stage behind the front bulkhead, then the core is shut: ribbed compressor case, swollen burner, turbine case gone blue
    f = by(14, 36, 60)
    put(lathe([(0, 0.98), (0.442, 0.98), (0.434, 0.48), (0, 0.48)], f), 'steel', 'titan')
    put(lathe([(0.12, 0.96), (0.84, 0.96), (0.86, 1.02), (0.86, 1.12), (0.12, 1.12)], c, None, True), 'steel', 'graphite', 0.006 if Q else 0)
    put(lathe([(0.12, -1.30), (0.70, -1.30), (0.78, -1.24), (0.78, -1.16), (0.12, -1.16)], c, None, True), 'steel', 'graphite', 0.006 if Q else 0)
    for i in range(by(0, 18, 24)):
        a = i / by(1, 18, 24) * 360
        bolt(Matrix.Translation(P_(a, 0.80, 0.96)) @ R('X', math.pi), 0.014, 0.012, 'chrome', 'polished')
    ring(0.727, 0.761, 0.52, 0.62, 'steel', 'titan', c, 0.004)
    ring(0.757, 0.787, 0.561, 0.579, 'steel', 'graphite', c, 0.002)
    put(lathe([(0.30, 0.50), (0.727, 0.50), (0.727, 0.45), (0.600, 0.40), (0.572, 0.10), (0.560, -0.08), (0.625, -0.11), (0.625, -0.155), (0.30, -0.155)], c, None, True), 'steel', 'titan', 0.006 if Q else 0)
    for i in range(by(2, 5, 6)):   # stiffening ribs, a web between them every thirty degrees
        z = 0.33 - i * 0.37 / (by(2, 5, 6) - 1)
        ring(0.55, 0.626 - 0.05 * (0.33 - z), z - 0.010, z + 0.010, 'steel', 'graphite', c, 0.002)
    for i in range(by(0, 12, 12)):
        put(box(0.014, 0.045, 0.42, S_(i * 30 + 15) @ T(0, 0.595, 0.145) @ R('X', rad(4))), 'steel', 'graphite')
    put(lathe([(0.30, -0.13), (0.600, -0.14), (0.655, -0.24), (0.660, -0.56), (0.605, -0.68), (0.605, -0.735), (0.30, -0.735)], c, None, True), 'steel', 'burnt', 0.007 if Q else 0)
    put(lathe([(0.30, -0.71), (0.600, -0.73), (0.565, -0.80), (0.550, -1.18), (0.30, -1.18)], c, None, True), 'steel', 'burnt', 0.006 if Q else 0)
    bolted(0.58, 0.680, -0.130, 0.046, 26, 'steel', 'graphite', None, c)
    bolted(0.56, 0.665, -0.708, 0.046, 26, 'steel', 'graphite', None, c)
    for z in (-0.88, -1.00, -1.12):
        ring(0.545, 0.592, z - 0.014, z + 0.014, 'steel', 'titan', c, 0.003)
    for d in range(0, 360, 90):
        holes(S_(d), 0.656, (-0.40, -0.50), 40, 6, 0.017)
    put(hoop(0.728, 0.014, T(0, 0, -0.27), c, by(5, 7, 10)), 'copper', 'own')   # fuel ring and its nozzles
    for i in range(by(6, 12, 14)):
        a = (i + 0.5) / by(6, 12, 14) * 360
        put(box(0.066, 0.030, 0.085, S_(a) @ T(0, 0.668, -0.325)), 'steel', 'graphite', 0.003 if Q else 0)
        pipe([P_(a, 0.690, -0.325), P_(a, 0.722, -0.315), P_(a, 0.728, -0.27)], 0.0135, 'copper', 'brass', (), 0.03)
    # four bypass ducts carry cold air past the core into the afterburner
    for i, a in enumerate((23, 157, 203, 337)):
        P = [P_(a, 0.955, 1.450), P_(a, 0.975, 1.02), P_(a, 0.745, 0.52), P_(a, 0.720, 0.05), P_(a, 0.735, -0.42), P_(a, 0.655, -0.92), P_(a, 0.630, -1.20)]
        pipe(P, 0.118, 'steel', 'titan' if i in (0, 3) else 'graphite', (), 0.20, by(7, 16, 24))
        for j, u in ((0, 0.12), (0, 0.62), (1, 0.55), (2, 0.45), (3, 0.5), (4, 0.35)):
            p, q = P[j], P[j + 1]
            m = at(p.lerp(q, u), q - p)
            ring(0.110, 0.137, -0.018, 0.018, 'steel', 'graphite' if j != 2 else 'burnt', by(8, 18, 26), 0.003, m)
            if Q:
                put(box(0.030, 0.045, 0.030, m @ T(0, 0.148, 0)), 'steel', 'polished')
    for a in (45, 135, 225, 315):   # beams that carry the load past the core
        put(loft([[P_(a, 0.80, 0.98) + S_(a) @ Vector((x, y, 0)) for x, y in ((-0.040, -0.035), (0.040, -0.035), (0.024, 0.035), (-0.024, 0.035))], [P_(a, 0.72, -1.20) + S_(a) @ Vector((x, y, 0)) for x, y in ((-0.036, -0.035), (0.036, -0.035), (0.022, 0.035), (-0.022, 0.035))]]), 'steel', 'graphite', 0.004 if Q else 0)
    # paint: a spine cover from the shoulder to the afterburner, a tray under the keel
    with blech('kestrel_ruecken'):
        shell(-10.5, 10.5, 0.800, -1.15, 0.95, 'hull', 0.020, 0.862, 0.17, rim=0.020)
        for z0, z1 in ((0.52, 0.74), (-0.90, -0.70)):
            shell(-10.5, 10.5, 0.868 - 0.0295 * (0.95 - z0), z0, z1, 'hull2', 0.012, 0.868 - 0.0295 * (0.95 - z1), 0)   # (thicker than two chamfers, a thinner one folds over)
        unit(0.20, 0.08, 0.30, S_(0) @ T(0, 0.868, -0.30), 6)
    for s in SIDES:   # under the leaves: valve block, oil cooler and a pump on the case, lines between them
        unit(0.17, 0.11, 0.26, S_(s * 76) @ T(0, 0.655, 0.20), 5)
        put(box(0.20, 0.105, 0.36, S_(s * 107) @ T(0, 0.652, 0.14)), 'steel', 'graphite', 0.006 if Q else 0)
        for i in range(by(4, 12, 16)):
            put(box(0.19, 0.050, 0.008, S_(s * 107) @ T(0, 0.720, 0.30 - i * 0.32 / (by(4, 12, 16) - 1))), 'copper', 'burnt' if i % 4 else 'own')
        put(lathe([(0, 0.17), (0.058, 0.16), (0.070, 0.10), (0.070, -0.10), (0.050, -0.16), (0, -0.17)], by(8, 16, 26), P_and(s * 92, 0.625, -0.94)), 'dark', 'graphite', 0.004 if Q else 0)
        put(lathe([(0, 0.05), (0.040, 0.045), (0.040, -0.045), (0, -0.05)], by(8, 14, 22), P_and(s * 92, 0.625, -0.72)), 'copper', 'brass')
        for k, a in enumerate((54, 66, 84, 98, 118, 128)):
            rr = 0.0135 + 0.004 * (k % 3)
            pipe([P_(s * a, 0.905, 1.40), P_(s * a, 0.905, 1.02), P_(s * a, 0.752, 0.64), P_(s * a, 0.692, 0.38), P_(s * (a + 2), 0.692, -0.62), P_(s * a, 0.640, -0.98), P_(s * a, 0.70, -1.18)], rr, ('copper', 'dark', 'steel')[k % 3], ('own', 'own', 'titan')[k % 3], [(0, 0.5), (3, 0.18), (3, 0.86), (4, 0.6)])
    put(box(0.34, 0.20, 0.44, T(0, -0.80, 0.40), (1.1, 1)), 'steel', 'graphite', 0.014)   # gear case, starter, pump
    put(lathe([(0, 0), (0.085, 0), (0.085, -0.26), (0.05, -0.32), (0, -0.32)], by(8, 18, 28), T(-0.08, -0.84, 0.19)), 'dark', 'graphite', 0.004 if Q else 0)
    put(lathe([(0, 0), (0.055, 0), (0.055, -0.20), (0, -0.22)], by(8, 14, 22), T(0.10, -0.84, 0.19)), 'copper', 'brass')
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


def kestrel_technik():
    """On the shoulder, over the ducts and round the afterburner: grilles, electronics, coolers, hoses and open cables."""
    for a in (23, 157, 203, 337):
        put(tube([P_(a, 0.975, 1.02), P_(a, 0.745, 0.52), P_(a, 0.735, -0.42), P_(a, 0.630, -1.20)], 0.118, None, 10, 0.2), 'ghost')
    put(rod(0.60, 1.7, T(0, 0, -0.35), 20), 'ghost')
    put(rod(0.885, 1.9, T(0, 0, -2.40), 24), 'ghost')
    for s in SIDES:
        louvre(0.32, 0.37, 9, T(s * 0.27, 1.030, 1.70) @ R('X', rad(-2.5)))
        grid(0.34, 0.34, 9, 9, T(s * 0.27, -0.848, 1.70) @ R('Z', math.pi))
        board(0.23, 0.42, S_(s * 34) @ T(0, 0.872, 0.08) @ R('X', rad(-3)), 61 + s)
        junction(S_(s * 33) @ T(0, 0.858, -0.52), 0.14, 0.070, 0.18)
        valve(S_(s * 142) @ T(0, 0.790, -0.10), 0.028)
        loom([P_(s * 32, 0.965, 0.98), P_(s * 32, 0.965, 0.72), P_(s * 33, 0.930, 0.44), P_(s * 33, 0.920, 0.31)], 7, 0.0080, 65 + s)
        loom([P_(s * 33, 0.900, -0.15), P_(s * 33, 0.905, -0.30), P_(s * 33, 0.898, -0.42)], 6, 0.0075, 69 + s)
        loom([P_(s * 33, 0.895, -0.63), P_(s * 33, 0.880, -0.90), P_(s * 30, 0.905, -1.36), P_(s * 24, 0.940, -1.56), P_(s * 12, 0.945, -1.62)], 6, 0.0080, 73 + s)
        hose([P_(s * 143, 0.800, 0.86), P_(s * 143, 0.900, 0.66), P_(s * 142, 0.850, 0.20), P_(s * 142, 0.800, 0.02)], 0.030)
        hose([P_(s * 142, 0.800, -0.22), P_(s * 142, 0.850, -0.40), P_(s * 141, 0.850, -0.96), P_(s * 140, 0.920, -1.40)], 0.030)
        hose([P_(s * 12, 0.885, 0.70), P_(s * 14, 0.955, 0.58), P_(s * 17, 0.950, 0.20), P_(s * 16, 0.880, 0.04)], 0.024, 'steel', 'titan')
        louvre(0.30, 0.38, 9, S_(s * 66) @ T(0, 0.892, -2.60))
        louvre(0.30, 0.38, 9, S_(s * 98) @ T(0, 0.892, -2.60))
        hose([P_(s * 82, 0.800, -1.24), P_(s * 82, 0.955, -1.46), P_(s * 82, 0.945, -2.10), P_(s * 82, 0.905, -2.32)], 0.028, 'copper', 'own')
        hose([P_(s * 17, 0.905, -2.60), P_(s * 17, 0.965, -2.72), P_(s * 26, 0.965, -2.96), P_(s * 34, 0.905, -3.02)], 0.024)
    board(0.28, 0.44, S_(0) @ T(0, 0.898, -1.76), 77)
    loom([P_(6, 0.950, -2.00), P_(10, 0.960, -2.24), P_(12, 0.945, -2.80), P_(14, 0.950, -3.08)], 6, 0.0080, 79)
    loom([P_(a, 0.942, -3.12) for a in range(-160, 161, 20)], 5, 0.0075, 81, 0.10)
    cooler(0.32, 0.090, 0.52, 28, S_(180) @ T(0, 0.780, -0.56), 'steel', 'titan')
    hose([(-0.08, -0.860, -0.12), (-0.12, -0.950, -0.18), (-0.20, -0.940, -0.70), (-0.20, -0.900, -1.30)], 0.030)


def kestrel_kieme():
    """Bleed door on the shoulder: dumps the boundary layer of the intake."""
    put(box(0.050, 0.44, 0.62, T(1.060, -0.40, 1.94) @ R('Z', rad(-24))), 'hull2', bev=0.007 if Q else 0)
    for z in (-0.19, 0.19):   # two pylons carry it on the lower facet of the shoulder (3ZW)
        put(box(0.150, 0.060, 0.050, T(1.060, -0.40, 1.94) @ R('Z', rad(-24)) @ T(-0.095, 0.05, z)), 'steel', 'graphite', 0.004 if Q else 0)
    for i in range(by(3, 7, 9)):
        z = 1.72 + i * 0.46 / (by(3, 7, 9) - 1)
        put(box(0.028, 0.34, 0.040, T(1.086, -0.412, z) @ R('Z', rad(-24)) @ R('Y', rad(38))), 'steel' if i % 2 else 'dark', 'graphite')
    for y, z in ((-0.23, 1.67), (-0.23, 2.21), (-0.57, 1.67), (-0.57, 2.21)) if Q else ():
        stud(T(1.082 + (y + 0.40) * 0.44, y, z) @ R('Z', rad(-24) - HALF), 0.012)


def spring_leaf(l, w0, w1, key, key2, zs):
    brake(l, w0, w1, key, key2, lambda m: drill((0.0,), zs, 0.058, m), [(0.0, 0.62)], 0.12 * l, (-0.34, 0.34), 6, 0.07, (0.84, 0.93))


def kestrel_feder1():
    """Long leaf on the flank: one row of holes, thinning towards its end."""
    spring_leaf(1.46, 0.42, 0.29, 'hull', 'hull2', by((0.34, 0.95), (0.34, 0.80, 0.97, 1.14), (0.34, 0.80, 0.97, 1.14)))


def kestrel_feder2():
    spring_leaf(1.24, 0.40, 0.29, 'hull2', 'hull', by((0.34, 0.86), (0.34, 0.80, 0.96), (0.34, 0.80, 0.96)))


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
STAGE = ((1.63, 0.80), (-0.57, 0.78))   # coil stages; the bays between them wear painted sashes


PITCH = -math.degrees(3.9) / 4.18   # degrees per metre aft of z = 2.09: sashes and coolant (podCells3.ts) wind side by side


def sash(a0, turn, half, r, z0, z1, key, th=0.015):
    """painted sheet that winds round the tube: half as wide as `half` degrees twice over, riveted along both edges"""
    n, k = by(4, 12, 18), by(3, 6, 9)
    g = lambda t: a0 + turn * t
    rows = []
    for j in range(n + 1):
        t = j / n
        A = [g(t) - half + 2 * half * i / k for i in range(k + 1)]
        rows.append([P_(a, r, z0 + (z1 - z0) * t) for a in A] + [P_(a, r - th, z0 + (z1 - z0) * t) for a in reversed(A)])
    put(loft(rows), key, 'own', 0.004 if Q else 0)
    for d in (half - 0.5, 0.5 - half) if Q else ():   # folded border along both edges
        put(loft([[P_(a0 + turn * j / n + d + e, r - th + f, z0 + (z1 - z0) * j / n) for e, f in ((-0.5, 0.001), (0.5, 0.001), (0.5, -0.022), (-0.5, -0.022))] for j in range(n + 1)]), key)
    m = max(2, round(abs(z1 - z0) / 0.13))
    for i in range(m + 1):
        t = 0.03 + 0.94 * i / m
        for s in SIDES:
            stud(S_(g(t) + s * (half - 2.4)) @ T(0, r, z0 + (z1 - z0) * t), 0.0085)


def helix_motor():
    """Two bare stages in front, behind them a closed reaction tube with coolant wound round it (podCells3.ts). Coil stages and painted sashes take turns in
    the four bays of a girder."""
    c = by(13, 40, 64)
    f = by(14, 36, 60)
    put(lathe([(0, 2.98), (0.298, 2.98), (0.330, 2.62), (0.450, 2.42), (0.545, 2.30), (0.545, 2.20), (0, 2.20)], f), 'steel', 'titan')
    # reaction tube: cold in front, gone blue behind, a flange at every frame, hoops between the windings
    put(lathe([(0.30, 2.20), (0.700, 2.20), (0.700, 2.13), (0.645, 2.08), (0.640, 0.02), (0.30, 0.02)], c, None, True), 'steel', 'titan', 0.005 if Q else 0)
    put(lathe([(0.30, 0.04), (0.640, 0.04), (0.632, -2.14), (0.30, -2.14)], c, None, True), 'steel', 'burnt', 0.005 if Q else 0)
    for z in (1.08, -0.02, -1.12):
        bolted(0.62, 0.690, z, 0.090, 24, 'steel', 'graphite', None, c)
    for z in (1.98, 1.28, 0.94, 0.72, 0.34, 0.12, -0.22, -0.92, -1.28, -1.52, -1.76, -2.00) if Q else ():
        ring(0.62, 0.655, z - 0.012, z + 0.012, 'steel', 'graphite' if z > 0 else 'titan', c, 0.002)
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
        # four strong arms carry the drum. The first frame has none: it stands in the mouth (issue 32: no bars in front of an intake)
        for a in (45, 135, 225, 315) if i else ():
            put(loft([[P_(a, r, z) + S_(a) @ Vector((x * h, 0, k)) for x, k in ((-1, 0.0), (0, 0.075), (1, 0.0), (0, -0.075))] for r, h in ((0.50 if i else 0.30, 0.034 if i else 0.020), (0.68, 0.024), (0.86, 0.030))]), 'steel', 'titan', 0.003 if Q else 0)
        for a in (22, 68, 112, 158, 202, 248, 292, 338) if i > 1 and Q else ():   # short posts between tube and frame
            put(box(0.040, 0.200, 0.036, S_(a) @ T(0, 0.752, z), (0.7, 1)), 'steel', 'graphite', 0.003)
    # coil stages: wound copper between two cheeks, eight clamps, a terminal; the bays between them wear sashes
    for k, (z, r) in enumerate(STAGE):
        put(lathe([(0.62, z - 0.29), (r + 0.026, z - 0.29)] + ribbed(r + 0.030, z - 0.285, z + 0.285, by(5, 15, 22), 0.013) + [(r + 0.026, z + 0.29), (0.62, z + 0.29)], c, None, True), 'copper', 'burnt' if k else 'own')
        for d in (-0.305, 0.305):
            ring(0.60, r + 0.056, z + d - 0.018, z + d + 0.018, 'steel', 'graphite', c, 0.004)
        for a in (22, 68, 112, 158, 202, 248, 292, 338):
            put(box(0.066, 0.034, 0.66, S_(a) @ T(0, r + 0.048, z)), 'steel', 'graphite', 0.005 if Q else 0)
            for d in (-0.29, 0.29) if Q else ():
                bolt(S_(a) @ T(0, r + 0.065, z + d) @ TOY, 0.014, 0.010, 'chrome', 'polished')
        for a in (135, 225):
            put(box(0.13, 0.060, 0.17, S_(a) @ T(0, r + 0.050, z + 0.10)), 'dark', 'graphite', 0.006 if Q else 0)
            for x in (-0.034, 0.034) if Q else ():
                put(rod(0.018, 0.05, S_(a) @ T(x, r + 0.098, z + 0.10) @ TOY, 9), 'copper', 'brass')
    for k_, (z0, z1, keys) in enumerate(((0.99, 0.07, ('hull', 'hull2', 'hull')), (-1.21, -2.07, ('hull2', 'hull', 'hull2')))):
        for i, key in enumerate(keys):
            with blech('helix_binde%d' % (k_ * 3 + i + 1)):
                sash(60 + i * 120 + PITCH * (2.09 - z0), PITCH * (z0 - z1), 39, 0.800, z0, z1, key)
    for a, r in ((82, 0.013), (98, 0.018), (262, 0.013), (278, 0.018), (8, 0.012), (352, 0.016)):   # leads and coolant along the longerons
        pipe([P_(a, 0.93, 3.30), P_(a, 0.93, 1.2), P_(a, 0.925, -0.8), P_(a, 0.90, -2.12)], r, 'copper' if r < 0.0135 else 'dark', 'own', [(0, 0.2), (0, 0.55), (0, 0.9), (1, 0.35), (1, 0.7), (2, 0.3), (2, 0.8)])
    unit(0.20, 0.09, 0.42, S_(12) @ T(0, 0.99, 2.72), 6)
    unit(0.17, 0.08, 0.30, S_(-12) @ T(0, 0.985, -0.56), 5)
    unit(0.18, 0.08, 0.30, S_(168) @ T(0, 0.985, 0.52), 5)
    for a, z, d, q in ((12, 2.72, -1, 0.13), (-12, -0.56, 1, 0.09), (168, 0.52, 1, 0.09)):   # their brackets reach over to the longeron
        for e in SIDES:
            put(box(0.24, 0.018, 0.046, S_(a) @ T(d * 0.09, 0.938, z + e * q)), 'steel', 'graphite', 0.003 if Q else 0)
    # burst shields: painted sheet on both flanks of one bay, they carry the name
    for a0, a1, key in ((64, 86, 'hull'), (94, 116, 'hull2'), (-86, -64, 'hull'), (-116, -94, 'hull2')):
        with blech('helix_schild' + ('1' if a0 > 0 else '2')):
            shell(a0, a1, 0.985, 0.98, 2.10, key, 0.014, None, 0.17, k=by(2, 6, 8), rim=0.022)
            for z in (1.12, 1.54, 1.96) if key == 'hull' else ():   # straps across the longeron
                put(box(0.21, 0.010, 0.046, S_(math.copysign(90, a0)) @ T(0, 0.989, z)), 'steel', 'graphite', 0.002 if Q else 0)
    # mouth: slim bell on four posts, painted band, a smooth duct down to the first wheel
    put(lathe([(0.814, 2.58), (0.802, 3.10), (0.782, 3.62), (0.796, 3.62), (0.818, 3.10), (0.830, 2.58)], c, None, True), 'steel', 'titan')
    put(lathe([(0.740, 4.00), (0.744, 4.14), (0.762, 4.225), (0.790, 4.255), (0.816, 4.225), (0.830, 4.12), (0.822, 4.00)], c, None, True), 'steel', 'graphite')
    ring(0.776, 0.804, 4.236, 4.268, 'steel', 'polished', c, 0.006)
    ring(0.815, 0.843, 3.84, 3.985, 'steel', 'graphite', c)
    for s in SIDES:
        with blech('helix_maul' + ('1' if s > 0 else '2')):
            shell(*side(s, 2, 178), 0.870, 3.838, 3.987, 'hull', 0.022, None, 0.17)
    ring(0.780, 0.835, 3.60, 3.835, 'steel', 'graphite', c)
    bolted(0.80, 0.900, 3.575, 0.045, 24, 'steel', 'titan', None, c)
    for a in (0, 90, 180, 270):
        put(loft([[P_(a, r, z) + S_(a) @ Vector((x, y, 0)) for x, y in ((-w, -0.02), (w, -0.02), (w * 0.6, 0.03), (-w * 0.6, 0.03))] for r, z, w in ((0.905, 3.36, 0.055), (0.86, 3.60, 0.045))]), 'steel', 'graphite', 0.004 if Q else 0)
    comb(0.832, 0.892, 3.625, 3.815, 56, 0, t=0.007)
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


def helix_technik():
    """In the bays of the girder and round the burner: electronics and coolers on both flanks, grilles, hoses from the coils, open cables."""
    put(rod(0.79, 4.2, T(0, 0, 0.0), 28), 'ghost')
    put(rod(0.56, 1.6, T(0, 0, -3.35), 20), 'ghost')
    for s in SIDES:
        for M, z in ((S_(s * 77) @ T(0, 0.850, 0.53), 0.13), (S_(s * 103) @ T(0, 0.850, 0.53), 0.15)):
            for d in (-z, z):
                put(box(0.050, 0.080, 0.030, M @ T(0, -0.034, d)), 'steel', 'graphite')
        board(0.27, 0.44, S_(s * 77) @ T(0, 0.850, 0.53), 91 + s)
        cooler(0.24, 0.085, 0.48, 28, S_(s * 103) @ T(0, 0.845, 0.53))
        louvre(0.30, 0.44, 11, S_(s * 77) @ T(0, 0.812, -1.64))
        louvre(0.26, 0.44, 11, S_(s * 103) @ T(0, 0.812, -1.64))
        junction(S_(s * 14) @ T(0, 0.905, 1.42), 0.14, 0.070, 0.20)
        stand(S_(s * 14) @ T(0, 0.905, 1.42), 0.068, ((-0.045, -0.06), (0.045, 0.06)))
        clip(s * 14, 0.878, 0.945, 1.08)
        clip(s * 14, 0.878, 0.935, -1.12)
        valve(S_(s * 165) @ T(0, 0.900, -0.34), 0.028)
        loom([P_(s * 85, 0.958, 3.26), P_(s * 85, 0.960, 2.30), P_(s * 84, 0.960, 1.20), P_(s * 80, 0.930, 0.82)], 7, 0.0080, 95 + s, 0.05, 0.2)
        loom([P_(s * 79, 0.900, 0.26), P_(s * 84, 0.955, 0.08), P_(s * 85, 0.955, -0.90), P_(s * 85, 0.950, -2.08)], 6, 0.0080, 99 + s)
        loom([P_(s * 14, 0.950, 1.31), P_(s * 14, 0.945, 0.80), P_(s * 13, 0.945, -0.05), P_(s * 14, 0.935, -1.05), P_(s * 14, 0.930, -2.06)], 5, 0.0075, 103 + s, 0.06, 0.22)
        for z, r in STAGE:   # from the terminals of the coils to the longeron under the keel and to the cheek of the coil
            hose([P_(s * 138, r + 0.098, z + 0.14), P_(s * 142, 1.010, z + 0.10), P_(s * 156, 0.990, z - 0.34), P_(s * 177, 0.945, z - 0.42)], 0.024)
            hose([P_(s * 132, r + 0.096, z + 0.04), P_(s * 124, 1.005, z - 0.02), P_(s * 114, 0.985, z - 0.24), P_(s * 108, r + 0.070, z - 0.31)], 0.022, 'copper', 'own')
        hose([P_(s * 104, 0.905, 0.26), P_(s * 108, 0.965, 0.14), P_(s * 116, 0.950, -0.10), P_(s * 120, 0.900, -0.22)], 0.026)
        board(0.20, 0.30, S_(s * 92) @ T(0, 0.612, -3.42), 107 + s)
        for a in (24, 66, 112, 158):
            hose([P_(s * a, 0.850, -2.20), P_(s * a, 0.880, -2.46), P_(s * (a + 6), 0.760, -2.96), P_(s * (a + 8), 0.622, -3.26)], 0.026, 'dark' if a % 4 else 'steel', 'own' if a % 4 else 'titan')
    cooler(0.30, 0.080, 0.60, 32, S_(180) @ T(0, 0.955, -1.64), 'steel', 'titan')
    loom([P_(a, 0.622, -3.62) for a in range(-160, 161, 20)], 4, 0.0070, 111, 0.08)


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
