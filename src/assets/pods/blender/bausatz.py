# Small technology for the bare engines (plan step 3ZC, fifth draft, issue 32, 29.12.2026): open wiring, hoses, lamellae, cooling grilles, open
# electronics. Every piece is true to scale and stands where a mechanic would need it: cables run from box to box, hoses end in a fitting, grilles sit
# over what gets hot. Runs in the namespace of triebwerk.py, before bauart.py.
#
# A frame `m` lies on the surface: x across, y out of it, z forward. „Hoch" (Q = 0) keeps every piece with fewer blades and wires, a Gegner below
# „Ultra" (COARSE) only keeps what is as long as a forearm.
import random

TINT = (('dark', 'own'), ('copper', 'own'), ('dark', 'graphite'), ('hull2', 'own'), ('steel', 'graphite'), ('dark', 'own'), ('copper', 'brass'))


# ---------------------------------------------------------------- lines
def way(pts, bend, k):
    """points with their corners laid in arcs"""
    P = [Vector(p) for p in pts]
    out = [P[0]]
    for a, b, c in zip(P, P[1:], P[2:]):
        u, w = a - b, c - b
        d = min(bend, u.length * 0.48, w.length * 0.48)
        p, q = b + u.normalized() * d, b + w.normalized() * d
        out += [p * (1 - t) ** 2 + b * 2 * t * (1 - t) + q * t * t for t in (i / k for i in range(k + 1))]
    return out + [P[-1]]


def paces(path, step):
    """the same way in even steps"""
    L = [0.0]
    for a, b in zip(path, path[1:]):
        L.append(L[-1] + (b - a).length)
    n, out, j = max(2, round(L[-1] / step)), [], 0
    for i in range(n + 1):
        s = L[-1] * i / n
        while j < len(path) - 2 and L[j + 1] < s:
            j += 1
        d = L[j + 1] - L[j]
        out.append(path[j].lerp(path[j + 1], 0 if d < 1e-9 else min(1, max(0, (s - L[j]) / d))))
    return out, L[-1]


def loom(pts, n=6, r=0.0075, seed=0, bend=0.06, ties=0.16, tint=TINT, plugs=(True, True)):
    """open bundle of cables. Every wire keeps its place in it, between two ties they part a little, as real ones do"""
    if COARSE:
        return
    rnd = random.Random(seed * 131 + n)
    n = by(min(n, 3), n, n)
    r = by(r * 1.25, r, r)
    mid, length = paces(way(pts, bend, by(1, 3, 4)), by(0.24, 0.085, 0.05))
    k = max(1, round(length / ties))
    q = r / sin(math.pi / n) if n > 1 else 0
    F, N = [], None
    for i in range(len(mid)):
        t = (mid[min(i + 1, len(mid) - 1)] - mid[max(i - 1, 0)]).normalized()
        N = t.orthogonal().normalized() if N is None else (N - t * N.dot(t)).normalized()
        F.append((t, N, t.cross(N)))
    for i in range(n):
        a0, turn, loose = i / n * TAU, rnd.uniform(-1.2, 1.2), rnd.uniform(0.2, 1.0)
        path = []
        for j, (p, (t, u, v)) in enumerate(zip(mid, F)):
            s = j / (len(mid) - 1)
            a, w = a0 + turn * s, q * (1 + loose * abs(sin(math.pi * s * k)))
            path.append(p + (u * cos(a) + v * sin(a)) * w)
        put(snake(path, lambda t: r, by(3, 5, 7)), *tint[i % len(tint)])
    if not Q:
        return
    for i in range(1, k):
        x = i / k * (len(mid) - 1)
        j = min(int(x), len(mid) - 2)
        put(lathe([(q + r * 0.5, -0.006), (q + r + 0.004, -0.006), (q + r + 0.004, 0.006), (q + r * 0.5, 0.006)], 9, at(mid[j].lerp(mid[j + 1], x - j), F[j][0]), True), 'steel' if i % 3 == 0 else 'dark', 'graphite')
    for e, p, d in zip(plugs, (mid[0], mid[-1]), (F[0][0], -F[-1][0])):
        if e:
            put(lathe([(0, -0.030), (q + r + 0.007, -0.030), (q + r + 0.007, 0.004), (q + r + 0.003, 0.010), (q + r + 0.003, 0.030), (0, 0.030)], 10, at(p, d)), 'copper', 'brass')


def hose(pts, r=0.026, key='dark', alloy='own', fit=('copper', 'brass'), bend=None, rib=0.74):
    """corrugated hose between two crimped fittings"""
    if COARSE:
        return
    path, _ = paces(way(pts, bend or r * 5, by(2, 4, 6)), by(r * 4.5, r * rib, r * rib * 0.8))
    k = len(path) - 1
    put(snake(path, (lambda t: r) if not Q else (lambda t: r * (1 - 0.14 * (round(t * k) % 2))), by(5, 8, 14)), key, alloy)
    for p, d in ((path[0], path[1] - path[0]), (path[-1], path[-2] - path[-1])) if Q else ():
        m = at(p, d)
        put(lathe([(0, -r * 0.8), (r * 1.28, -r * 0.8), (r * 1.28, r * 0.5), (0, r * 0.5)], 6, m), *fit)
        put(lathe([(r * 0.9, r * 0.5), (r * 1.14, r * 0.5), (r * 1.14, r * 1.9), (r * 0.9, r * 1.9)], 12, m, True), 'steel', 'titan')


def valve(m, r=0.026):
    """shut-off valve with its drive on top, the pipe runs along z"""
    if COARSE:
        return
    put(lathe([(0, -r * 3.2), (r * 1.5, -r * 3.2), (r * 1.5, -r * 2.4), (r, -r * 2.3), (r * 1.4, -r), (r * 1.4, r), (r, r * 2.3), (r * 1.5, r * 2.4), (r * 1.5, r * 3.2), (0, r * 3.2)], by(6, 12, 18), m), 'copper', 'brass')
    put(rod(r * 0.5, r * 2.6, m @ T(0, r * 2.2, 0) @ TOY, by(4, 8, 12)), 'chrome', 'polished')
    put(box(r * 2.6, r * 2.2, r * 3.6, m @ T(0, r * 4.3, 0)), 'dark', 'graphite', 0.004 if Q else 0)
    if Q:
        put(box(r * 1.8, r * 0.3, r * 2.4, m @ T(0, r * 5.5, 0)), 'hull2')


# ---------------------------------------------------------------- lamellae and grilles
def casing(w, l, m, h=0.030, t=0.016, key='steel', alloy='graphite'):
    """rim round a field"""
    for s in SIDES:
        put(box(t, h, l, m @ T(s * (w - t) / 2, h / 2, 0)), key, alloy, 0.003 if Q else 0)
        put(box(w - 2 * t, h, t, m @ T(0, h / 2, s * (l - t) / 2)), key, alloy, 0.003 if Q else 0)


def louvre(w, l, n, m, key='steel', alloy='titan', tilt=40, rim=('steel', 'graphite'), h=0.034):
    """cooling grille: slanted blades in a rim, one behind the other, dark between them"""
    put(box(w, 0.008, l, m @ T(0, 0.002, 0)), 'dark', 'graphite')
    if COARSE:
        return
    casing(w, l, m, h, 0.016, *rim)
    k = by(max(3, n * 2 // 3), n, n)
    d = (l - 0.032) / k
    for i in range(k):
        put(box(w - 0.032, by(0.006, 0.004, 0.004), d * 1.18, m @ T(0, h * 0.52, (i + 0.5 - k / 2) * d) @ R('X', rad(tilt))), key, alloy)
    for x in SIDES if Q else ():
        for z in SIDES:
            stud(m @ T(x * (w / 2 - 0.008), h, z * (l / 2 - 0.008)), 0.0055)


def grid(w, l, nx, nz, m, r=0.0032, key='steel', alloy='titan', rim=('steel', 'graphite')):
    """guard of crossed rods over a dark opening"""
    put(box(w, 0.006, l, m @ T(0, 0.002, 0)), 'dark', 'graphite')
    if COARSE:
        return
    casing(w, l, m, 0.026, 0.014, *rim)
    nx, nz, r = by((nx + 1) // 2, nx, nx), by((nz + 1) // 2, nz, nz), by(r * 1.5, r, r)
    for i in range(nx):
        put(box(2 * r, 2 * r, l - 0.028, m @ T(((i + 0.5) / nx - 0.5) * (w - 0.028), 0.015, 0)), key, alloy)
    for i in range(nz):
        put(box(w - 0.028, 2 * r, 2 * r, m @ T(0, 0.015 + r * 1.3, ((i + 0.5) / nz - 0.5) * (l - 0.028))), key, alloy)


def comb(r0, r1, z0, z1, n, tilt=0, a0=0, a1=360, t=0.006, key='steel', alloy='titan'):
    """lamellae standing round the engine like the teeth of a comb"""
    k = n // 3 if COARSE else by(n // 2, n, n)
    for i in range(k):
        put(box(t if Q else t * 1.7, r1 - r0, z1 - z0, S_(a0 + (a1 - a0) * (i + 0.5) / k) @ T(0, (r0 + r1) / 2, (z0 + z1) / 2) @ R('Z', rad(tilt))), key, alloy)


def cooler(w, h, l, n, m, key='copper', alloy='burnt', pipes=2):
    """heat exchanger: thin plates on pipes, their bends stand out at both ends"""
    if COARSE:
        put(box(w, h, l, m @ T(0, h / 2, 0)), key, alloy)
        return
    k = by(max(4, n // 3) - 1, n - 1, n - 1)   # one plate less pays for the tray
    put(box(w * 0.72, 0.022, l, m @ T(0, 0.007, 0)), 'steel', 'graphite')   # the plates stand in it (they hung free, one by one, until 3ZW)
    for i in range(k):
        put(box(w, h, by(0.014, 0.0045, 0.004), m @ T(0, h / 2 + 0.010, ((i + 0.5) / k - 0.5) * l)), key, alloy if i % 6 else 'own')
    for s in SIDES:
        put(box(w * 1.05, h * 1.14, 0.012, m @ T(0, h / 2 + 0.010, s * (l / 2 + 0.010))), 'steel', 'graphite', 0.003 if Q else 0)
    for j in range(pipes) if Q else ():
        x, d = w * ((j + 0.5) / pipes - 0.5), w * 0.2 / pipes
        for s in SIDES:
            y, z = h / 2 + 0.010, s * (l / 2 + 0.012)
            put(tube([m @ Vector((x - d, y, z)), m @ Vector((x - d, y, z + s * 0.045)), m @ Vector((x + d, y, z + s * 0.045)), m @ Vector((x + d, y, z))], min(0.011, h * 0.18), None, 7, 0.02), 'steel', 'titan')


# ---------------------------------------------------------------- what holds it (plan step 3ZW): the core is slimmer than the circle the boxes stand on
def stand(m, h, spots, w=0.034):
    """feet under a box, from its underside (y = 0 of `m`) `h` metres down to what carries it, `spots` = (x, z)"""
    if not COARSE:
        for x, z in spots:
            put(box(w, h + 0.012, w * 0.8, m @ T(x, 0.006 - h / 2, z)), 'steel', 'graphite', 0.003 if Q else 0)


def saddle(m, h, w, spots, leg=0.0):
    """beams across two cans, `h` metres under the box. `leg` = width of the web between beam and box"""
    if not COARSE:
        for z in spots:
            put(box(w, 0.030, 0.040, m @ T(0, -h, z)), 'steel', 'graphite', 0.004 if Q else 0)
            if leg:
                put(box(leg, h + 0.010, 0.024, m @ T(0, 0.005 - h / 2, z), (1, 1)), 'steel', 'graphite', 0.003 if Q else 0)


def clip(a, r0, r1, z, w=0.024):
    """bracket that holds a line at radius `r1` on what lies under it at `r0`"""
    if not COARSE:
        put(box(w, r1 - r0, 0.020, S_(a) @ T(0, (r0 + r1) / 2, z)), 'steel', 'graphite', 0.003 if Q else 0)


# ---------------------------------------------------------------- electronics
def board(w, l, m, seed=0, h=0.056):
    """open electronics bay: tray with a circuit board, heat sink, processors on bright legs, capacitors, coils, a terminal strip, signal lamps, a flat
    cable over the rim"""
    put(box(w, 0.012, l, m @ T(0, 0.006, 0)), 'steel', 'graphite')
    if COARSE:
        put(box(w * 0.9, h * 0.8, l * 0.9, m @ T(0, h * 0.45, 0)), 'dark', 'graphite')
        return
    casing(w, l, m, h, 0.011)
    rnd = random.Random(seed)
    W, L, y = w - 0.034, l - 0.034, 0.024
    put(box(W, 0.005, L, m @ T(0, y - 0.0025, 0)), 'dark', 'anodised')
    for i in range(by(0, 8, 9)):   # conductors
        z0, z1 = sorted((rnd.uniform(-0.46, 0.46) * L, rnd.uniform(-0.46, 0.46) * L))
        if z1 - z0 > 0.03:
            put(box(0.0035, 0.0014, z1 - z0, m @ T((i / 7 - 0.5) * W * 0.9, y + 0.0007, (z0 + z1) / 2)), 'copper', 'brass')
    k, a, b = by(4, 9, 11), W * 0.48, L * 0.34   # heat sink
    S = m @ T(-W * 0.23, y, L * 0.29)
    put(box(a, 0.006, b, S @ T(0, 0.003, 0)), 'steel', 'titan')
    for i in range(k):
        put(box(by(0.007, 0.0034, 0.003), 0.030, b, S @ T((i / (k - 1) - 0.5) * (a - 0.007), 0.020, 0)), 'steel', 'titan')
    c = by(2, 4, 4)
    for i in range(c):   # processors
        z, q = ((i + 0.5) / c - 0.5) * L * 0.9, rnd.uniform(0.030, 0.044)
        if Q:
            put(box(q * 1.35, 0.004, q * 0.8, m @ T(W * 0.24, y + 0.002, z)), 'chrome', 'polished')
        put(box(q, 0.012, q, m @ T(W * 0.24, y + 0.007, z)), 'dark', 'graphite')
    for i in range(by(0, 5, 5)):   # capacitors in a row, two coils behind them
        put(lathe([(0, 0), (0.0095, 0), (0.0095, 0.030), (0.007, 0.034), (0, 0.034)], 8, m @ T(-W * 0.42 + i * W * 0.105, y, L * 0.03) @ TOY), 'steel' if i % 2 else 'copper', 'anodised' if i % 2 else 'own')
    for x in (-W * 0.36, -W * 0.12):
        put(hoop(min(0.022, W * 0.09), 0.0075, m @ T(x, y + 0.009, -L * 0.15) @ TOY, by(7, 12, 18), by(3, 6, 8)), 'copper', 'own')
    e = by(3, 7, 8)
    for i in range(e):   # terminals
        put(box(W * 0.5 / e * 0.72, 0.018, 0.020, m @ T(-W * 0.45 + W * 0.5 * (i + 0.5) / e, y + 0.009, -L * 0.36)), 'copper', 'brass')
    for i in range(by(1, 3, 3)):
        put(box(0.009, 0.007, 0.009, m @ T(W * 0.44, y + 0.004, L * (0.40 - i * 0.07))), 'glow')
    if Q:   # flat cable: up from the terminals and over the rim
        p = [(-W * 0.10, y + 0.006, -L * 0.36), (-W * 0.10, y + 0.044, -L * 0.40), (-W * 0.10, h + 0.010, -l / 2 - 0.004), (-W * 0.10, h - 0.010, -l / 2 - 0.030), (-W * 0.10, 0.004, -l / 2 - 0.036)]
        put(loft([[m @ Vector((x + d, u + g, z)) for d, g in ((-0.030, 0), (0.030, 0), (0.030, 0.0025), (-0.030, 0.0025))] for x, u, z in p]), 'steel', 'graphite')


def junction(m, w=0.13, h=0.070, l=0.17):
    """junction box: lid with four screws, glands at both ends"""
    put(box(w, h, l, m @ T(0, h / 2, 0), (0.94, 0.96)), 'steel', 'graphite', 0.006 if Q else 0)
    if not Q or COARSE:
        return
    put(box(w * 0.80, 0.007, l * 0.80, m @ T(0, h + 0.002, 0)), 'hull2', bev=0.002)
    for x in SIDES:
        for z in SIDES:
            bolt(m @ T(x * w * 0.33, h + 0.005, z * l * 0.34) @ TOY, 0.0065, 0.005, 'chrome', 'polished')
        for q in (-0.28, 0.02, 0.30):
            put(lathe([(0, 0), (0.014, 0), (0.014, 0.012), (0.010, 0.016), (0.010, 0.030), (0, 0.030)], 6, m @ T(q * w, h * 0.5, x * l / 2) @ R('Y', 0 if x > 0 else math.pi)), 'copper', 'brass')


def grown(f, sx, sz):
    """the same flap, wider and longer (issue 32: „Die Lenk/Bremsklappen noch etwas größer“). Its thickness and its chamfers stay"""
    def g():
        f()
        for o in list(bpy.data.objects):
            o.data.transform(Matrix.Diagonal((sx, 1, sz, 1)))
    g.__name__, g.__doc__ = f.__name__, f.__doc__
    return g
