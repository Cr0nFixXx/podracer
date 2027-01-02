# Bodywork (plan step 3ZJ, issue 32, 30.12.2026): sheets that are bolted round a bare engine. The engine is finished without them; every sheet is a part of
# its own with a real thickness and a folded border, so it can be scratched, buckled and torn off (podShell.ts).
#
# A `Skin` is the outer form of a body, the sheets are cut out of it: `Skin` is round and smooth, `Facets` is flat between sharp ridges.
# Angles are degrees from the top towards +x, z runs forward. Runs in the namespace of triebwerk.py, after bauart.py.


class Skin:
    """stations from the stern to the bow: (z, half width, height above the axis, height below it, exponent)"""
    ridges, breaks = (), ()

    def __init__(self, *st):
        self.st = st

    def _seg(self, z):
        st = self.st
        z = min(max(z, st[0][0]), st[-1][0])
        i = 0
        while i < len(st) - 2 and z > st[i + 1][0]:
            i += 1
        return i, z

    def row(self, z):
        st = self.st
        i, z = self._seg(z)
        a, b = st[i], st[i + 1]
        h = b[0] - a[0]
        t = (z - a[0]) / h

        def slope(j, k):
            p, q = st[max(0, j - 1)], st[min(len(st) - 1, j + 1)]
            return (q[k] - p[k]) / (q[0] - p[0])
        return [(2 * t ** 3 - 3 * t * t + 1) * a[k] + (t ** 3 - 2 * t * t + t) * h * slope(i, k) + (3 * t * t - 2 * t ** 3) * b[k] + (t ** 3 - t * t) * h * slope(i + 1, k) for k in range(1, len(a))]

    def r(self, a, z):
        w, u, l, n = self.row(z)
        s, c = abs(sin(rad(a))), cos(rad(a))
        return ((s / w) ** n + (abs(c) / (u if c > 0 else l)) ** n) ** (-1 / n)

    def n(self, a, z):
        e, d = 0.5, 0.012
        u = P_(a + e, self.r(a + e, z), z) - P_(a - e, self.r(a - e, z), z)
        v = P_(a, self.r(a, z + d), z + d) - P_(a, self.r(a, z - d), z - d)
        q = v.cross(u).normalized()
        return q if q.dot(P_(a, 1, 0)) > 0 else -q

    def p(self, a, z, lift=0.0):
        q = P_(a, self.r(a, z), z)
        return q + self.n(a, z) * lift if lift else q

    def frame(self, a, z, lift=0.0):
        """a place on the skin: x across, y out of it, z forward"""
        y = self.n(a, z)
        k = Vector((0, 0, 1))
        f = (k - y * k.dot(y)).normalized()
        M = Matrix((y.cross(f), y, f)).transposed().to_4x4()
        M.translation = self.p(a, z, lift)
        return M


class Facets(Skin):
    """`ridges` of the right side in degrees, the left one is its mirror image; stations (z, radius of every ridge), straight between them"""

    def __init__(self, ridges, *st):
        self.half, self.st = ridges, st
        both = [s * a for a in ridges for s in SIDES]
        self.ridges = tuple(sorted(both + [360 + a for a in both if a < 0]))
        self.breaks = tuple(s[0] for s in st)

    def row(self, z):
        i, z = self._seg(z)
        a, b = self.st[i], self.st[i + 1]
        t = (z - a[0]) / (b[0] - a[0])
        return [a[k] + (b[k] - a[k]) * t for k in range(1, len(a))]

    def r(self, a, z):
        s, q = abs((a + 180) % 360 - 180), self.row(z)
        A, Q = [-self.half[0], *self.half, 360 - self.half[-1]], [q[0], *q, q[-1]]
        k = 0
        while k < len(A) - 2 and s > A[k + 1]:
            k += 1
        x, y = sin(rad(A[k])) * Q[k], cos(rad(A[k])) * Q[k]
        dx, dy = sin(rad(A[k + 1])) * Q[k + 1] - x, cos(rad(A[k + 1])) * Q[k + 1] - y
        return (x * dy - y * dx) / (sin(rad(s)) * dy - cos(rad(s)) * dx)


# ---------------------------------------------------------------- borders
def side(s, a0, a1):
    """the same stretch on the right (s = 1) or on the left flank"""
    return (a0, a1) if s > 0 else (-a1, -a0)


def flip(s, f):
    return f if s > 0 else (lambda u: f(1 - u))


def saw(z, d, n):
    """toothed border, `n` teeth `d` deep"""
    return lambda u: z + d * abs((u * n) % 1 * 2 - 1)


def bow(z, d):
    """border that swings out by `d` in its middle"""
    return lambda u: z + d * (1 - (2 * u - 1) ** 2)


# ---------------------------------------------------------------- sheets
def sheet(S, a, z, key='hull', alloy='own', th=0.014, lift=0.0, grid=(4, 6), rim=0.032, bev=0.005, rivets=0.0, inset=0.024, size=0.0075, cut=()):
    """Forged sheet on the skin `S`. `a` and `z` are pairs of numbers or functions (0 … 1 along the other border). `rim` = depth of the folded border,
    0 = a flat plate, for a second layer. `rivets` = their distance."""
    fa = [v if callable(v) else (lambda t, v=v: v) for v in a]
    fz = [v if callable(v) else (lambda t, v=v: v) for v in z]
    k = by(1, 2, 3)

    def lines(n, lo, hi, extra):
        L = [i / n for i in range(n + 1)]
        for e in extra:
            t = (e - lo) / (hi - lo)
            if 0.001 < t < 0.999:
                near = min(range(len(L)), key=lambda i: abs(L[i] - t))
                if 0 < near < n and abs(L[near] - t) < 0.45 / n:   # (`n` is the border: with a coarse grid the second ridge used to take its place)
                    L[near] = t
                else:
                    L.append(t)
        return sorted(L)
    U = lines(grid[0] * k, a[0], a[1], S.ridges) if not any(map(callable, a)) else [i / (grid[0] * k) for i in range(grid[0] * k + 1)]
    W = lines(grid[1] * k, z[0], z[1], S.breaks) if not any(map(callable, z)) else [i / (grid[1] * k) for i in range(grid[1] * k + 1)]
    am, zm = (fa[0](0.5) + fa[1](0.5)) / 2, (fz[0](0.5) + fz[1](0.5)) / 2
    wide, long = rad(fa[1](0.5) - fa[0](0.5)) * S.r(am, zm), fz[1](0.5) - fz[0](0.5)
    eu, ev = th / wide, th / long

    def spot(u, v):
        return fa[0](v) + (fa[1](v) - fa[0](v)) * u, fz[0](u) + (fz[1](u) - fz[0](u)) * v
    keep = lambda t, e: min(max(t, e), 1 - e)
    nu, nw = len(U), len(W)
    v = [S.p(*spot(u, w), lift) for w in W for u in U] + [S.p(*spot(keep(u, eu), keep(w, ev)), lift - th) for w in W for u in U]
    N = nu * nw
    f = [(j * nu + i, j * nu + i + 1, (j + 1) * nu + i + 1, (j + 1) * nu + i) for j in range(nw - 1) for i in range(nu - 1)]
    f += [tuple(N + i for i in reversed(q)) for q in f]
    loop = [(i, 0) for i in range(nu)] + [(nu - 1, j) for j in range(1, nw)] + [(i, nw - 1) for i in range(nu - 2, -1, -1)] + [(0, j) for j in range(nw - 2, 0, -1)]
    I = [j * nu + i for i, j in loop]
    m = len(I)
    if rim > th * 1.2:
        v += [S.p(*spot(U[i], W[j]), lift - rim) for i, j in loop] + [S.p(*spot(keep(U[i], eu), keep(W[j], ev)), lift - rim) for i, j in loop]
        for q in range(m):
            t = (q + 1) % m
            f += [(I[q], 2 * N + q, 2 * N + t, I[t]), (2 * N + q, 2 * N + m + q, 2 * N + m + t, 2 * N + t), (2 * N + m + q, N + I[q], N + I[t], 2 * N + m + t)]
    else:
        f += [(I[q], N + I[q], N + I[(q + 1) % m], I[(q + 1) % m]) for q in range(m)]
    put(raw(v, f), key, alloy, bev if Q else 0, by(1, 1, 2), cut)
    if rivets and Q:
        iu, iv = inset / wide, inset / long
        for t in range(max(2, round(wide / rivets)) + 1):
            u = iu + (1 - 2 * iu) * t / max(2, round(wide / rivets))
            for w in (iv, 1 - iv):
                stud(S.frame(*spot(u, w), lift), size)
        for t in range(1, max(2, round(long / rivets))):
            w = iv + (1 - 2 * iv) * t / max(2, round(long / rivets))
            for u in (iu, 1 - iu):
                stud(S.frame(*spot(u, w), lift), size)


def ply(S, a, z, key='hull2', alloy='own', th=0.008, lift=None, grid=(3, 3), rivets=0.0, bev=0.003):
    """second layer on a sheet"""
    sheet(S, a, z, key, alloy, th, th if lift is None else lift, grid, 0, bev, rivets, 0.020, 0.006)


def locks(S, spots, lift=0.0, r=0.017):
    """quarter-turn fasteners"""
    for a, z in spots if Q else ():
        m = S.frame(a, z, lift)
        put(rod(r, 0.007, m @ T(0, 0.002, 0) @ TOY, by(8, 10, 16)), 'dark', 'graphite')
        put(box(r * 1.5, 0.004, r * 0.36, m @ T(0, 0.007, 0) @ R('Y', a * 0.37 + z * 5)), 'steel', 'polished')


def gill(S, a, z, w, l, n, lift=0.0, tilt=40, key='steel', alloy='titan'):
    louvre(w, l, n, S.frame(a, z, lift), key, alloy, tilt)


def weld(path, r=0.009, lumps=0.016):
    """bead of a hand weld along points"""
    if not Q:
        return
    q, L = paces([Vector(p) for p in path], lumps)
    put(snake(q, lambda t: r * (0.82 + 0.30 * abs(sin(t * L / lumps * 1.7))), by(4, 5, 7)), 'steel', 'burnt')


def posts(S, A, z, r0, w=0.046):
    """what the sheets are bolted to: a bracket from the engine up to the skin, with a pad"""
    for a in A:
        r1 = S.r(a, z) - 0.034
        if r1 - r0 > 0.03:
            put(box(w, r1 - r0, w * 0.7, S_(a) @ T(0, (r0 + r1) / 2, z), (0.66, 0.9)), 'steel', 'graphite', 0.003 if Q else 0)
        put(box(w * 2.3, 0.010, w * 1.9, S.frame(a, z, -0.036)), 'steel', 'titan', 0.002 if Q == 2 else 0)
        for x in SIDES if Q else ():
            stud(S.frame(a, z, -0.031) @ T(x * w * 0.85, 0, 0), 0.0075)


# ---------------------------------------------------------------- flaps cut out of the same skin
def stiff(S, a, z, n, m, th=0.014, h=0.040, lift=0.0):
    """what an open flap shows: hat ribs along it, ribs across"""
    k = by(1, 3, 5)
    for i in range(n):
        aa = a[0] + (a[1] - a[0]) * (i + 0.5) / n
        rows = []
        for j in range(k + 1):
            M = S.frame(aa, z[0] + (z[1] - z[0]) * (0.06 + 0.88 * j / k), lift - th)
            rows.append([M @ Vector((x, y, 0)) for x, y in ((-0.020, 0.002), (0.020, 0.002), (0.012, -h), (-0.012, -h))])
        put(loft(rows), 'steel', 'graphite', 0.003 if Q else 0)
    k = by(3, 6, 9)
    for j in range(by(2, m, m)):
        zz = z[0] + (z[1] - z[0]) * (0.10 + 0.80 * j / (by(2, m, m) - 1))
        rows = []
        for i in range(k + 1):
            M = S.frame(a[0] + (a[1] - a[0]) * (0.05 + 0.90 * i / k), zz, lift - th)
            rows.append([M @ Vector((0, y, d)) for y, d in ((0.002, -0.012), (0.002, 0.012), (-h * 0.72, 0.008), (-h * 0.72, -0.008))])
        put(loft(rows), 'steel', 'graphite', 0.002 if Q == 2 else 0)


def hinged(S, a, z, build, w, eyes=(), knuckles=5, name=''):
    """A flap: `build` cuts it out of the skin in engine space, then it is carried into the frame of its hinge at angle `a`, station `z`."""
    build()
    h = P_(a, S.r(a, z) - 0.014, z)
    M = (Matrix.Translation(h) @ S_(a)).inverted()
    for o in list(bpy.data.objects):
        o.data.transform(M)
    k = by(3, knuckles, knuckles)
    for i in range(k):
        x = w * ((i + 0.5) / k - 0.5) * 0.92
        put(rod(0.021, w / k * 0.84, T(x, -0.016, 0) @ TOX, by(6, 10, 16)), 'steel' if i % 2 else 'dark', 'titan' if i % 2 else 'graphite')
    for x, y, d in eyes:
        for q in (-0.027, 0.027):
            put(box(0.011, 0.085, 0.085, T(x + q, y + 0.010, d)), 'steel', 'titan', 0.002 if Q == 2 else 0)
        bar((x - 0.042, y, d), (x + 0.042, y, d), 0.011, 'chrome', 'polished', 6)
    if Q == 1:
        print('HINGE', name, a, [round(c, 3) for c in h])


def paddle(L, c0, c1, th, key='hull2', sweep=0.0, holes_=0):
    """rudder on its torque tube: x along the post, it lies in z < 0"""
    v = [(0, -th, 0), (0, th, 0), (L, th * 0.6, -sweep), (L, -th * 0.6, -sweep), (0, -0.005, -c0), (0, 0.005, -c0), (L, 0.004, -sweep - c1), (L, -0.004, -sweep - c1)]
    cut = [rod(min(c0, c1) * 0.16, 0.3, T(L * (i + 0.7) / (holes_ + 0.4), 0, -sweep * (i + 0.7) / (holes_ + 0.4) - (c0 + c1) * 0.23) @ TOY, by(6, 10, 16)) for i in range(holes_)] if Q else ()
    put(raw(v, [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]), key, bev=0.004, cut=cut)
    d = Vector((L, 0, -sweep))
    put(rod(th * 0.95, d.length * 1.02, at(d / 2, d), by(7, 12, 20)), 'steel', 'polished')
    for t in (0.12, 0.5, 0.88) if Q else ():
        put(rod(th * 1.5, 0.05, at(d * t, d), by(7, 12, 18)), 'steel', 'graphite')
    put(box(L * 0.9, th * 0.5, 0.02, T(L / 2, 0, -sweep / 2 - (c0 + c1) * 0.47) @ R('Y', math.atan2(sweep + c1 - c0, L))), 'steel', 'titan')
