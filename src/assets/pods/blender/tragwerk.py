# Running gear and framework (plan step 3ZO, issue 32, 31.12.2026): what stood between and below the engines as plain boxes since the first version is forged now.
# Widder: a skid with two steel runners, a drilled belly plate and sprung legs. Ironclad: two lattice girders carry the upper engine and pass the intake of the lower
# one on both sides (the old beams went right through its mouth), cast armour skirts, a heat shield under the flame of the upper engine. Gabbro: a cast slide beam. All designs are our own.
#
# Runs in the namespace of triebwerk.py, after muster.py. Places: the Widder's skid in body space with the engine at x = 0 (its engine stands at z = 3), the girders
# in body space with x = 0 between the engines of one side, the heat shield round the axis of the lower engine, the skirt round its own middle.


def limb(a, b, s0, s1, key='steel', alloy='graphite'):
    """forged leg: chamfered box section, `s0`, `s1` = half depth (in flight direction) and half width at both ends, waisted in the middle"""
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    f = Vector((0, 0, 1))
    u = (f - d * f.dot(d)).normalized()
    s = d.cross(u)

    def row(p, w, t):
        if not Q:
            return [p + s * x + u * y for x, y in ((-t, -w), (t, -w), (t, w), (-t, w))]
        c = 0.36 * min(w, t)
        return [p + s * x + u * y for x, y in ((-t, -w + c), (-t + c, -w), (t - c, -w), (t, -w + c), (t, w - c), (t - c, w), (-t + c, w), (-t, w - c))]
    mid = ((s0[0] + s1[0]) * 0.42, (s0[1] + s1[1]) * 0.42)
    rows = [row(a, *s0), row(b, *s1)] if not Q else [row(a, *s0), row(a.lerp(b, 0.22), *mid), row(a.lerp(b, 0.74), *mid), row(b, *s1)]
    put(loft(rows), key, alloy)


def pin(x, y, z, l=0.115, r=0.021):
    """bolt across a joint, a nut on both ends"""
    bar((x - l / 2, y, z), (x + l / 2, y, z), r, 'chrome', 'polished')
    for s in SIDES if Q == 2 else ():
        put(lathe([(0, -0.009), (r * 1.7, -0.009), (r * 1.7, 0.009), (0, 0.009)], 6, T(x + s * l * 0.40, y, z) @ TOX), 'steel', 'titan')


# ================================================================ Widder W-3
RUN = ((0.62, -1.388), (0.73, -1.417), (1.05, -1.424), (1.70, -1.424), (2.34, -1.424), (2.56, -1.414), (2.73, -1.372), (2.85, -1.312), (2.92, -1.256))   # top of the runner: z, y


def widder_kufe():
    """Two runners with worn shoes, three cross members, a drilled plate between them that carries the coil of the ground clamp. Forged legs and four spring struts
    hang it from clamps round the two lower burner tubes."""
    if COARSE:   # a rival some way off: runners, legs, plate
        for s in SIDES:
            put(loft([[(s * 0.46 + x, y + h, z) for x, h in ((-0.060, -0.028), (0.060, -0.028), (0.030, 0.050), (-0.030, 0.050))] for z, y in (RUN[0], RUN[2], RUN[5], RUN[8])]), 'steel', 'graphite')
            for z, foot in ((2.24, 2.44), (1.48, 1.12)):
                limb((s * 0.407, -0.640, z), (s * 0.46, -1.350, foot), (0.062, 0.040), (0.042, 0.030))
        put(box(0.77, 0.024, 1.60, T(0, -1.361, 1.70)), 'hull2')
        put(box(0.94, 0.044, 0.050, T(0, -1.392, 1.72)), 'steel', 'titan')
        return
    path = [RUN[i] for i in by((0, 1, 4, 6, 8), range(9), range(9))]
    for s in SIDES:
        rows = []
        for i, (z, y) in enumerate(path):
            a, b = path[max(0, i - 1)], path[min(len(path) - 1, i + 1)]
            n = Vector((0, b[0] - a[0], a[1] - b[1])).normalized()   # out of the runner, upwards
            sec = ((-0.060, -0.028), (0.060, -0.028), (0.060, 0), (0.012, 0), (0.012, 0.052), (-0.012, 0.052), (-0.012, 0), (-0.060, 0)) if not Q else \
                  ((-0.060, -0.028), (0.060, -0.028), (0.060, 0), (0.011, 0), (0.011, 0.044), (0.027, 0.044), (0.027, 0.056), (-0.027, 0.056), (-0.027, 0.044), (-0.011, 0.044), (-0.011, 0), (-0.060, 0))
            rows.append([Vector((s * 0.46 + x, y, z)) + n * h for x, h in sec])
        put(loft(rows), 'steel', 'graphite', 0.0035 if Q == 2 else 0)
        for i in range(by(0, 5, 5)):   # shoes, one by one replaceable
            put(box(0.106, 0.012, 0.296, T(s * 0.46, -1.454, 0.94 + i * 0.318)), 'steel', 'polished', 0.003 if Q == 2 else 0)
            for z in (-0.105, 0.105) if i in (0, 4) else ():
                bolt(T(s * 0.46 + s * 0.037, -1.424, 0.94 + i * 0.318 + z) @ TOY, 0.010, 0.009, 'chrome', 'polished')
        # clamps round the burner tube, legs and struts
        A = s * 120
        M = P_and(A, BURNER_AT, 3) @ S_(A)
        x, y = sin(rad(A)) * BURNER_AT, cos(rad(A)) * BURNER_AT - 0.452
        for z, foot, lean in ((2.24, 2.44, 1.78), (1.48, 1.12, 1.70)):
            put(arc(0.446, 18, 90, z - 3 - 0.048, z - 3 + 0.048, 0.040, M if s > 0 else M @ Matrix.Scale(-1, 4, (1, 0, 0))), 'steel', 'graphite', 0.005 if Q == 2 else 0)   # (low on the tube: the shields swing beside it)
            put(box(0.100, 0.110, 0.120, T(x, y - 0.018, z), (0.72, 0.84)), 'steel', 'iron', 0.008 if Q else 0)
            limb((x, y - 0.050, z), (s * 0.46, -1.350, foot), (0.052, 0.027), (0.036, 0.020))
            for w in SIDES if Q else ():   # fork on the runner
                put(box(0.013, 0.092, 0.110, T(s * 0.46 + w * 0.030, -1.345, foot), (1, 0.62)), 'steel', 'titan', 0.003 if Q == 2 else 0)
            pin(x, y - 0.058, z, 0.130)
            pin(s * 0.46, -1.338, foot, 0.092, 0.017)
            # spring strut: cylinder above, polished rod below, a gaiter over the joint
            p, q = Vector((x - s * 0.052, y - 0.045, z)), Vector((s * 0.425, -1.345, lean))
            ram(p, q, 0.027, 0.55)
            if Q:
                c, d = p.lerp(q, 0.60), q - p
                put(lathe([(0.016, -0.050)] + [(0.034 if i % 2 else 0.025, -0.045 + i * 0.018) for i in range(6)] + [(0.016, 0.050)], by(6, 9, 16), at(c, d), True), 'dark')
    for z in (1.05, 1.72, 2.36):
        bar((-0.46, -1.392, z), (0.46, -1.392, z), 0.021, 'steel', 'titan')
        for s in SIDES if Q else ():
            put(rod(0.032, 0.040, T(s * 0.385, -1.392, z) @ TOX, 10), 'steel', 'graphite')
    for a, b in ((1, -1), (-1, 1)):   # crossed stays between the front legs
        bar((a * 0.39, -0.755, 2.265), (b * 0.445, -1.300, 2.420), 0.0135, 'steel', 'polished', by(4, 6, 10))
    # plate with lightening holes, its front turned up into a ramp (no chamfer: round the small bores it left splinters that turned over)
    F = T(0, 0, 2.50)
    line = [(-0.30, 0), (0.30, 0), (0.392, 0.13), (0.392, 1.44), (0.27, 1.60), (-0.27, 1.60), (-0.392, 1.44), (-0.392, 0.13)]
    put(slab(line, -1.372, -1.351, F), 'hull2', cut=drill((-0.27, 0.27), (0.34, 0.80, 1.26), 0.070, T(0, -1.36, 2.50)) if Q else ())
    wall([(-0.300, -1.373, 2.498), (0.300, -1.373, 2.498), (0.235, -1.272, 2.815), (-0.235, -1.272, 2.815)], [(-0.300, -1.351, 2.504), (0.300, -1.351, 2.504), (0.235, -1.250, 2.808), (-0.235, -1.250, 2.808)], 'hull2', bev=0.005)
    put(box(0.115, 0.046, 1.42, T(0, -1.330, 1.70), (0.62, 0.97)), 'steel', 'graphite', 0.006 if Q else 0)
    for x in (-0.150, 0.150) if Q else ():
        put(box(0.014, 0.036, 1.36, T(x, -1.334, 1.70), (1, 0.98)), 'steel', 'graphite')
    if Q:   # coil of the ground clamp and its lead
        put(lathe([(0, 0), (0.118, 0), (0.118, 0.030), (0.100, 0.052), (0.052, 0.058), (0.046, 0.074), (0, 0.074)], by(10, 20, 32), T(0, -1.308, 1.92) @ TOY), 'copper', 'own', 0.004 if Q == 2 else 0)
        unit(0.150, 0.056, 0.200, T(0, -1.284, 1.38), 4)
        pipe([(0.000, -1.240, 1.92), (0.030, -1.080, 1.90), (0.200, -0.900, 2.00), (0.300, -0.660, 2.14)], 0.018, 'dark', 'own', [(1, 0.5)], 0.10, by(5, 8, 12))


def widder_pflug():
    """Ram prow of the gondola (3ZZC). Two ploughshares meet at a forged stem: curved mouldboards that throw sand aside, cutting edges in bolted lengths, ribs and a cross
    tube behind, hooked tines below. The striped beam on top comes from podCockpits.ts. Origin: middle of the gondola, `z0` of the design; the V points along +z."""
    D, N, L = Vector((0.9137, 0, -0.4064)), Vector((0.4064, 0, 0.9137)), 1.505   # along a share, out of its face, its length

    def at(s, t, o, y):
        """`t` metres from the stem, `o` before the face. At the stem both shares end in the middle plane."""
        p = D * (-o * 0.4448 if t is None else t) + N * o
        return Vector((s * p.x, y, 0.150 + p.z))
    face = by(((0.088, -0.400), (0.012, -0.265), (0.004, -0.120), (0.046, -0.020)),
              ((0.092, -0.400), (0.040, -0.335), (0.010, -0.250), (0.002, -0.150), (0.018, -0.070), (0.050, -0.015)),
              ((0.094, -0.400), (0.060, -0.365), (0.032, -0.318), (0.013, -0.262), (0.003, -0.200), (0.003, -0.140), (0.012, -0.090), (0.030, -0.045), (0.052, -0.012)))
    for s in SIDES:
        rows = []
        for t, lift in by(((None, 0), (0.50, 0), (1.10, 0.010), (L, 0.095)), ((None, 0), (0.42, 0), (0.86, 0.004), (1.24, 0.030), (L, 0.095)), ((None, 0), (0.30, 0), (0.62, 0), (0.92, 0.006), (1.20, 0.024), (1.40, 0.060), (L, 0.100))):
            up = lambda y: y + lift * (y + 0.015) / -0.385   # the lower edge rises towards the tip
            rows.append([at(s, t, o, up(y)) for o, y in face] + [at(s, t, o - 0.026, up(y)) for o, y in reversed(face)])
        put(loft(rows), 'steel', 'graphite', 0.004 if Q else 0)
        # cutting edge: one bar, from „Ultra\" on three lengths with a gap of 8 mm, so that a worn one can be changed
        n = by(1, 3, 3)
        for i in range(n):
            a, b = 0.045 + i * 1.30 / n, 0.045 + (i + 1) * 1.30 / n - (0.008 if Q else 0)
            r = [[at(s, t, o, y + max(0, t - 1.05) * 0.10) for o, y in ((0.074, -0.428), (0.120, -0.436), (0.104, -0.352), (0.072, -0.356))] for t in (a, b)]
            put(loft(r), 'steel', 'iron', 0.005 if Q else 0)
            for t in ((a + 0.07, b - 0.07) if Q == 2 else ()):
                c = at(s, t, 0.108, -0.388 + max(0, t - 1.05) * 0.10)
                bolt(Matrix.Translation(c) @ Vector((s * N.x, 0.10, N.z)).to_track_quat('Z', 'Y').to_matrix().to_4x4(), 0.015, 0.012, 'chrome', 'polished')
        # behind the share: cross tube and ribs
        put(tube([at(s, 0.06, -0.070, -0.205), at(s, 1.36, -0.070, -0.195)], 0.032), 'steel', 'titan')
        for t in by((0.52, 1.10), (0.30, 0.74, 1.18), (0.24, 0.56, 0.88, 1.20)):
            line = ((-0.012, -0.385), (-0.012, -0.040), (-0.060, -0.050), (-0.112, -0.170), (-0.100, -0.245))
            put(loft([[at(s, t + w, o, y + max(0, t - 1.05) * 0.10 * (y < -0.3)) for o, y in line] for w in (-0.011, 0.011)]), 'steel', 'graphite', 0.003 if Q == 2 else 0)
        # hooked tines: from the back of the share under its edge, forwards and down
        for i in range(4):
            x = 0.20 + i * 0.295
            z = 0.150 - x * 0.4448
            way = by(((-0.345, -0.045, 0.024, 0.030), (-0.452, 0.085, 0.021, 0.024), (-0.470, 0.235, 0.008, 0.008)),
                     ((-0.330, -0.060, 0.025, 0.032), (-0.428, 0.010, 0.023, 0.029), (-0.466, 0.110, 0.019, 0.022), (-0.462, 0.245, 0.007, 0.007)),
                     ((-0.322, -0.066, 0.026, 0.033), (-0.392, -0.030, 0.025, 0.031), (-0.440, 0.025, 0.023, 0.028), (-0.465, 0.095, 0.020, 0.023), (-0.472, 0.170, 0.015, 0.016), (-0.460, 0.248, 0.006, 0.006)))
            rows = []
            for j, (y, dz, w, h) in enumerate(way):
                q0, q1 = way[max(0, j - 1)], way[min(len(way) - 1, j + 1)]
                u = Vector((0, q1[1] - q0[1], q0[0] - q1[0])).normalized()   # out of the tine, upwards
                c = Vector((s * x, y, z + dz))
                ring = ((-1, -1), (1, -1), (1, 1), (-1, 1)) if not Q else ((-1, -0.5), (-0.5, -1), (0.5, -1), (1, -0.5), (1, 0.5), (0.5, 1), (-0.5, 1), (-1, 0.5))
                rows.append([c + Vector((a * w, 0, 0)) + u * b * h for a, b in ring])
            put(loft(rows), 'steel', 'iron')
    # stem: a wedge that leans forwards at its foot, with a collar on top
    ring = by(((-0.058, 0.015), (0.058, 0.015), (0.080, 0.128), (0.024, 0.222), (-0.024, 0.222), (-0.080, 0.128)),
              ((-0.050, 0.010), (0.050, 0.010), (0.066, 0.030), (0.084, 0.118), (0.076, 0.146), (0.026, 0.216), (0, 0.228), (-0.026, 0.216), (-0.076, 0.146), (-0.084, 0.118), (-0.066, 0.030)),
              ((-0.050, 0.010), (0.050, 0.010), (0.066, 0.030), (0.084, 0.118), (0.076, 0.146), (0.026, 0.216), (0, 0.228), (-0.026, 0.216), (-0.076, 0.146), (-0.084, 0.118), (-0.066, 0.030)))
    foot = by(((-0.462, 0.90, 0.050), (-0.300, 1.0, 0.016), (0.135, 0.94, -0.006)), ((-0.466, 0.84, 0.054), (-0.400, 1.0, 0.040), (-0.250, 1.0, 0.010), (0.105, 1.0, -0.004), (0.140, 0.82, -0.004)), ((-0.466, 0.84, 0.054), (-0.400, 1.0, 0.040), (-0.250, 1.0, 0.010), (0.105, 1.0, -0.004), (0.140, 0.82, -0.004)))
    put(loft([[Vector((x * k, y, 0.115 + (z - 0.115) * k + dz)) for x, z in ring] for y, k, dz in foot]), 'steel', 'graphite', 0.006 if Q else 0)
    for s in SIDES if Q else ():
        for y in (-0.330, -0.120):
            bolt(Matrix.Translation((s * 0.052, y, 0.183 + (0.022 if y < -0.3 else 0.004))) @ Vector((s * 0.82, 0, 0.58)).to_track_quat('Z', 'Y').to_matrix().to_4x4(), 0.017, 0.014, 'chrome', 'polished')


# ================================================================ Ironclad M-4
LOWER, UPPER = T(0, -0.4, 0), T(0, 1.45, 6)   # axes of the two engines of one side


def ironclad_traeger():
    """The upper engine stands on two lattice girders. Each starts on a rail of the lower engine's armour, 30 degrees off its crown, passes the intake outside and
    ends on the end plate of the upper engine. The flame of the upper engine runs between them, clear of both."""
    if COARSE:
        for s in SIDES:
            a, b = LOWER @ P_(s * 30, 1.290, 1.92), UPPER @ P_(s * 132, 1.175, -1.02)
            for h in (0.060, -0.140):
                put(box(0.054, 0.054, (b - a).length, at((a + b) / 2 + Vector((0, h, 0)), b - a)), 'hull2')
            for t in (0.2, 0.4, 0.6, 0.8):
                put(box(0.030, 0.200, 0.030, at(a.lerp(b, t) - Vector((0, 0.040, 0)), b - a)), 'steel', 'titan')
        return
    for s in SIDES:
        a, b = LOWER @ P_(s * 30, 1.290, 1.92), UPPER @ P_(s * 132, 1.175, -1.02)
        up = Vector((0, 0.060, 0))
        n = by(4, 8, 8)
        # painted chords, the lower one hangs in a bow: 11 cm between them at the shoes, 25 in the middle
        top = [a.lerp(b, i / n) + up for i in range(n + 1)]
        low = [a.lerp(b, i / n) - Vector((0, 0.050 + 0.150 * sin(math.pi * min(1, i / n * 1.12)) ** 0.8 if i < n else 0.060, 0)) for i in range(n + 1)]
        bar(top[0], top[-1], 0.0265, 'hull2', 'own', by(5, 8, 12))
        put(tube([tuple(p) for p in low], 0.0265, None, by(5, 8, 12), 0.05), 'hull2')
        for i in range(n):   # posts and falling diagonals
            if 0 < i:
                bar(low[i], top[i], 0.0140, 'steel', 'titan', by(4, 6, 9))
            if 0 < i < n - 1 or not Q:
                bar(top[i], low[i + 1], 0.0125, 'steel', 'polished', by(3, 6, 9))
        for i in range(1, n) if Q else ():   # sleeves at the nodes
            for p in (top[i], low[i]):
                put(lathe([(0, -0.024), (0.034, -0.024), (0.034, 0.024), (0, 0.024)], 8, at(p, b - a)), 'steel', 'graphite')
        # shoes: below across the rail, above round the rim of the end plate, gussets into the girder
        put(box(0.150, 0.036, 0.640, LOWER @ S_(s * 30) @ T(0, 1.226, 1.84), (0.90, 0.96)), 'steel', 'iron', 0.006 if Q else 0)
        put(box(0.190, 0.060, 0.260, UPPER @ S_(s * 132) @ T(0, 1.146, -1.03), (0.84, 0.86)), 'steel', 'iron', 0.007 if Q else 0)
        for p, w in ((a.lerp(b, 0.020), 0.30), (a.lerp(b, 0.975), 0.26)):
            put(box(0.022, 0.186, w, at(p, b - a), (1, 0.66)), 'steel', 'graphite', 0.004 if Q else 0)
            for z in (-w * 0.30, w * 0.30) if Q else ():
                for y in (-0.045, 0.045):
                    bolt(at(p, b - a) @ T(s * 0.011, y, z) @ R('Y', s * HALF), 0.013, 0.010, 'chrome', 'polished')
        for x, z in ((-0.050, 1.57), (0.050, 1.57), (-0.050, 2.11), (0.050, 2.11)) if Q else ():
            bolt(LOWER @ S_(s * 30) @ T(x, 1.244, z) @ TOY, 0.017, 0.013, 'chrome', 'polished')
        # fuel and hydraulics climb along the girder on its outer side
        o = Vector((s * 0.050, 0, 0))
        for h, r, key, alloy in ((0.050, 0.0165, 'copper', 'own'), (0.018, 0.0215, 'dark', 'own')):
            q = [LOWER @ P_(s * (36.5 if h > 0.03 else 34.5), 1.262, 1.66), a.lerp(b, 0.06) + o + up * h * 16, a.lerp(b, 0.92) + o + up * h * 16, UPPER @ P_(s * (126 if h > 0 else 138), 1.120, -0.80)]
            pipe([tuple(v) for v in q], r, key, alloy, [(1, 0.12), (1, 0.50), (1, 0.88)], 0.10, by(5, 9, 14))


        junction(LOWER @ S_(s * 35.6) @ T(0, 1.232, 1.58), 0.115, 0.062, 0.150)   # the lines end here, beside the shoe


SKIRT = ((-0.50, -0.50), (-0.33, -0.70), (0.30, -0.70), (0.50, -0.44), (0.50, 0.48), (0.35, 0.70), (-0.29, 0.70), (-0.50, 0.52))   # z, y


def ironclad_schuerze():
    """Cast armour beside the nose: a thick rim round a sunken field, ribs, bolts as wide as a hand, a patch welded over an old hit. x points outwards, three brackets
    reach back to the rail of the engine."""
    if COARSE:
        put(plate(SKIRT, 0.070, 0.010), 'steel', 'iron')
        return
    put(plate(SKIRT, 0.040, 0.004), 'steel', 'iron', 0.008 if Q else 0)
    out = [(-z, y) for z, y in SKIRT]
    put(frame([(x * 0.992, y * 0.994) for x, y in out], [(x * 0.80, y * 0.855) for x, y in out], 0.020, 0.048, TOX), 'steel', 'graphite', 0.007 if Q else 0)
    for y in (-0.36, -0.08, 0.20):
        put(box(0.020, 0.046, 0.700, T(0.032, y, 0.0) @ R('X', rad(-7)), (1, 1)), 'steel', 'iron', 0.006 if Q else 0)
    if Q:
        for z, y in ((-0.445, -0.30), (-0.445, 0.30), (0.445, -0.24), (0.445, 0.26), (-0.18, 0.645), (0.20, 0.645), (-0.20, -0.645), (0.17, -0.645)):
            bolt(T(0.048, y, z) @ R('Y', HALF), 0.028, 0.021, 'steel', 'titan')
        m = T(0.030, 0.425, 0.045) @ R('X', rad(11))
        put(box(0.012, 0.215, 0.300, m), 'steel', 'burnt', 0.003)
        for y in (-0.085, 0.085):
            for z in (-0.125, 0.125):
                bolt(m @ T(0.006, y, z) @ R('Y', HALF), 0.011, 0.008, 'chrome', 'polished')
        put(tube([(0.034, 0.640, -0.045), (0.034, 0.755, -0.030), (0.034, 0.755, 0.030), (0.034, 0.640, 0.045)], 0.0145, None, by(5, 7, 12), 0.030), 'steel', 'titan')   # lifting eye
    for y, z in ((0.10, -0.24), (0.10, 0.24), (-0.36, 0.0)):
        put(box(0.170 if y > 0 else 0.120, 0.085, 0.080, T(-0.085 if y > 0 else -0.060, y, z), (1, 0.8)), 'steel', 'graphite', 0.006 if Q else 0)


def ironclad_flammblech():
    """Shield on the crown of the lower engine, where the flame of the upper one brushes along: thin heat-resistant sheet on its own two feet beside the armour,
    beaded lengthwise, a rolled front edge, a lip at the rear that lifts the hot air off the lids."""
    if COARSE:
        put(arc(1.268, -27, 27, 1.470, 2.660, 0.050, None, 3, 1.240), 'steel', 'burnt')
        return
    k = by(4, 9, 12)
    put(arc(1.268, -27, 27, 1.470, 2.660, 0.014, None, k, 1.240), 'steel', 'burnt', 0.002 if Q else 0)
    lean = R('X', math.atan(0.028 / 1.19))
    for a in by((-12, 12), (-20, -10, 0, 10, 20), (-20, -10, 0, 10, 20)):
        put(box(0.040, 0.016, 1.060, S_(a) @ T(0, 1.261, 2.060) @ lean, (0.55, 0.985)), 'steel', 'burnt', 0.003 if Q == 2 else 0)
    put(tube([P_(a, 1.234, 2.664) for a in by((-27, -9, 9, 27), range(-27, 28, 9), range(-27, 28, 6))], 0.0150, None, by(4, 7, 11), 0.02), 'steel', 'titan')
    put(arc(1.306, -27, 27, 1.446, 1.474, 0.046, None, k), 'steel', 'graphite', 0.003 if Q else 0)
    for s in SIDES:   # feet on the rails, beside the shoes of the girders
        put(arc(1.262, *side(s, 26.0, 28.6), 1.500, 2.240, 0.060), 'steel', 'graphite', 0.003 if Q else 0)
        for z in (1.62, 1.87, 2.12) if Q else ():
            bolt(S_(s * 25.4) @ T(0, 1.262, z) @ TOY, 0.012, 0.010, 'chrome', 'polished')


# ================================================================ Gabbro TB-4
def gabbro_kufe():
    """Slide beam of a tunnel borer: a cast box beam with both ends drawn up, hard shoes below it, three chisel teeth on its front, carried by saddles under the belly."""
    rows = []
    for z, y, w, h in ((0.60, -1.345, 0.080, 0.022), (0.80, -1.384, 0.150, 0.030), (2.94, -1.384, 0.150, 0.030), (3.14, -1.335, 0.100, 0.024)):
        rows.append([(x * w, y + t * h, z) for x, t in ((-0.86, -1), (0.86, -1), (1, -0.5), (1, 0.4), (0.62, 1), (-0.62, 1), (-1, 0.4), (-1, -0.5))])
    put(loft(rows), 'steel', 'iron', 0.004 if Q else 0)
    for i in range(by(0, 6, 6)):
        put(box(0.236, 0.010, 0.330, T(0, -1.4155, 0.985 + i * 0.354), (0.97, 0.985)), 'steel', 'polished')
    for x in (-0.095, 0, 0.095):
        put(box(0.056, 0.040, 0.150, T(x, -1.352, 3.150) @ R('X', rad(-16)), (0.62, 0.70)), 'steel', 'polished')
    for z in (1.0, 2.0, 3.0):   # saddles
        h = 0.170 if z == 3.0 else 0.345   # (the belly narrows towards the stern)
        put(box(0.250, h, 0.150, T(0, -1.365 + h / 2, z - 0.05), (0.72, 0.80) if z == 3.0 else (0.50, 0.66)), 'steel', 'graphite', 0.007 if Q else 0)
        for x in (-0.108, 0.108) if Q else ():
            put(box(0.016, 0.140, 0.180, T(x, -1.292, z - 0.05), (1, 0.66)), 'steel', 'titan')
            bolt(T(x * 0.86, -1.354, z + 0.055) @ TOY, 0.014, 0.011, 'chrome', 'polished')
    if Q:
        for x, r, key in ((0.050, 0.0190, 'copper'),):   # pressure line on its back
            pipe([(x * 2.2, -1.215, 0.78), (x, -1.338, 0.92), (x, -1.338, 1.42), (x * 2.4, -1.338, 1.62), (x * 2.4, -1.338, 2.40), (x * 1.6, -1.225, 2.62)], r, key, 'own', [(1, 0.5), (3, 0.3), (3, 0.8)], 0.07, by(5, 7, 12))


TRAG_PARTS = {f.__name__: f for f in (widder_kufe, widder_pflug, ironclad_traeger, ironclad_schuerze, ironclad_flammblech, gabbro_kufe)}
TRAG_FAR = dict(gabbro_kufe=70, widder_kufe=150, ironclad_traeger=120, ironclad_schuerze=40, ironclad_flammblech=60)
