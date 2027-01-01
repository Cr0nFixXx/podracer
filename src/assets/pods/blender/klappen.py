# Air brake flaps to swap (plan step 3ZZN, issue 53, 01.01.2027: „die austauschbaren Klappen sehen noch nicht gut aus, besonders Siebblech und Lamellen“).
# Three own designs, modelled flat: hinge at z = 0, the free end at z = -L, y outwards. The game draws them over the flap they replace, its outline, length and
# curve (podTrim.ts, drape.ts). One pattern for all flaps would be pulled out of shape (they are 0.35 to 5.1 times as long as they are wide), so every design
# is cut in four sizes and lays itself out by real measures: a comb stays a comb. Every one carries a deep beam across 45 % of its length: there the rams end.
#
#   sieb     honeycomb grille: a painted frame with swept windows, behind it a dark core whose bars are small roofs. Seen from behind the core is the whole flap
#   lamelle  swept gills: thin sheets bent like a V, each of them lies over the next one, a linkage on their back turns them
#   kralle   scythe blades: hollow ground, with a ridge, cutting edges of steel, drawn together like a claw
#
# Runs in the namespace of triebwerk.py, after gabbro.py.
ZUSCHNITT = dict(breit=(2.20, 1.20), kurz=(1.30, 1.80), mitte=(1.00, 2.10), lang=(0.66, 2.70))   # width, length (podTrim.ts: SIZES)
BEAM = 0.45


# ---------------------------------------------------------------- outlines lying on the flap: (x, distance from the hinge)
def weich(P, r, k=None):
    """outline with its corners laid in an arc"""
    k, out, n = k or by(1, 3, 5), [], len(P)
    for i in range(n):
        a, b, c = Vector(P[i - 1]), Vector(P[i]), Vector(P[(i + 1) % n])
        u, w = a - b, c - b
        d = min(r, u.length * 0.46, w.length * 0.46)
        p, q = b + u.normalized() * d, b + w.normalized() * d
        out += [tuple(p * (1 - t) ** 2 + b * 2 * t * (1 - t) + q * t * t) for t in (j / k for j in range(k + 1))]
    return out


def enger(P, d):
    """outline moved inwards by `d`, negative: outwards"""
    n = len(P)
    s = 1 if sum(P[i - 1][0] * P[i][1] - P[i][0] * P[i - 1][1] for i in range(n)) > 0 else -1
    L = []
    for i in range(n):
        (x0, y0), (x1, y1) = P[i], P[(i + 1) % n]
        l = math.hypot(x1 - x0, y1 - y0)
        L.append((x0 - (y1 - y0) / l * s * d, y0 + (x1 - x0) / l * s * d, (x1 - x0) / l, (y1 - y0) / l))
    out = []
    for i in range(n):
        x0, y0, a0, b0 = L[i - 1]
        x1, y1, a1, b1 = L[i]
        den = a0 * b1 - b0 * a1
        t = ((x1 - x0) * b1 - (y1 - y0) * a1) / den if abs(den) > 1e-6 else 0
        out.append((x0 + a0 * t, y0 + b0 * t) if abs(den) > 1e-6 else (x1, y1))
    return out


def liegt(P, y0, y1, shrink=1.0):
    """slab lying on the flap between two heights"""
    return prism(P, y0, y1, TOY, shrink)


def rand(P, d, y0, y1):
    """upright border along an outline, `d` wide, inwards. Not in the distance: thinned out it collapses into spikes"""
    if not COARSE:
        put(frame(P, enger(P, d), y0, y1, TOY), 'steel', 'graphite', 0.003 if Q else 0)


def scharnier(w, pins=0.16):
    """hinge line: a polished shaft, knuckles in turn of the flap and of the body, lugs that run out onto the flap"""
    k = max(3, int(round(w / (pins * by(1.7, 1, 1))))) | 1
    put(rod(0.016, w * 0.97, T(0, -0.012, 0) @ TOX, by(6, 10, 16)), 'chrome', 'polished')
    for i in range(k):
        x, b = w * ((i + 0.5) / k - 0.5) * 0.97, w / k * 0.80
        if i % 2:
            put(lathe([(0, -b / 2), (0.030, -b / 2), (0.034, -b / 2 + 0.006), (0.034, b / 2 - 0.006), (0.030, b / 2), (0, b / 2)], by(6, 10, 16), T(x, -0.012, 0) @ TOX), 'dark', 'graphite')
        else:
            put(box(b, 0.040, 0.150, T(x, -0.016, -0.058), (0.90, 0.94)), 'steel', 'titan', 0.007 if Q else 0)
            if Q:
                bolt(T(x, 0.004, -0.098) @ TOY, 0.013, 0.010, 'chrome', 'polished')


def traeger(w, l, lugs):
    """beam across the flap that takes the rams, with a clevis at every place a ram may end"""
    z = -l * BEAM
    put(box(w * 0.93, 0.060, 0.150, T(0, -0.076, z), (0.985, 0.70)), 'steel', 'graphite', 0.010 if Q else 0)
    put(box(w * 0.90, 0.016, 0.060, T(0, -0.114, z), (0.99, 0.80)), 'steel', 'titan', 0.005 if Q else 0)
    for x in lugs:
        put(box(0.060, 0.046, 0.110, T(x * w, -0.128, z), (0.80, 0.80)), 'dark', 'graphite', 0.008 if Q else 0)
        if Q:
            put(rod(0.012, 0.084, T(x * w, -0.136, z) @ TOX, by(6, 8, 14)), 'chrome', 'polished')


def holm_(x, q0, q1, h=0.058, top=-0.030):
    """upright rib along the flap, with bores. Every bore sits in a ring of quads of its own: cut out with a boolean the sheet falls into long splinters, and
    those turn inside out once the flap is bent"""
    if COARSE:
        return
    if not Q:
        put(box(0.014, h, q1 - q0, T(x, top - h / 2, -(q0 + q1) / 2)), 'steel', 'titan')
        return
    n, r = max(1, int(round((q1 - q0) / 0.22))), h * 0.30
    mark = [(1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0), (-1, -1), (0, -1), (1, -1)]
    V, F, d = [], [], (q1 - q0) / n / 2
    for i in range(n):
        m, o = q0 + d * (2 * i + 1), len(V)
        for s in SIDES:
            V += [(x + s * 0.006, top - h / 2 + g * h / 2, -(m + f * d)) for f, g in mark]
            V += [(x + s * 0.006, top - h / 2 + sin(j * TAU / 8) * r, -(m + cos(j * TAU / 8) * r)) for j in range(8)]
        for j in range(8):
            k = (j + 1) % 8
            F += [(o + j, o + k, o + 8 + k, o + 8 + j), (o + 16 + k, o + 16 + j, o + 24 + j, o + 24 + k), (o + 8 + j, o + 8 + k, o + 24 + k, o + 24 + j)]
            f, g = mark[j], mark[k]
            if f[1] == g[1] or (i == 0 and f[0] == g[0] == -1) or (i == n - 1 and f[0] == g[0] == 1):
                F.append((o + k, o + j, o + 16 + j, o + 16 + k))
    put(raw(V, F), 'steel', 'titan')


LUGS = (-0.36, -0.12, 0.12, 0.36)


# ================================================================ honeycomb grille
def waben(P, w, s, y, th, share):
    """honeycomb over an outline: cells `w` wide, stretched along the flow. The ridge of every bar runs along the border of its cells, its two flanks fall away to
    the hole, above and below: a lozenge, no flat sheet. Neighbours share their corners, so the grille is one closed piece"""
    fine = by(1, 1, 2)
    xs, qs = [p[0] for p in P], [p[1] for p in P]
    V, F, at = [], [], {}

    def v(x, h, q):
        k = (round(x, 4), round(h, 4), round(q, 4))
        if k not in at:
            at[k] = len(V)
            V.append((x, h, -q))
        return at[k]
    rows = int((max(qs) - min(qs)) / (1.5 * s)) + 2
    cols = int((max(xs) - min(xs)) / w) + 2
    mx, mq = (max(xs) + min(xs)) / 2, (max(qs) + min(qs)) / 2
    for j in range(-rows, rows + 1):
        for i in range(-cols, cols + 1):
            cx, cq = mx + (i + (j % 2) / 2) * w, mq + j * 1.5 * s
            if not (min(xs) + w * 0.5 <= cx <= max(xs) - w * 0.5 and min(qs) + s <= cq <= max(qs) - s):
                continue
            rim = [(0, s), (w / 2, s / 2), (w / 2, -s / 2), (0, -s), (-w / 2, -s / 2), (-w / 2, s / 2)]
            if fine == 2:
                rim = [q for a, b in zip(rim, rim[1:] + rim[:1]) for q in (a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2))]
            g, n = share(cx, cq), len(rim)
            hole = []
            for a, b in rim:
                l = math.hypot(a / (w / 2), b / s) if fine == 2 else 1
                f = g / (l ** 0.55) * (0.93 if fine == 2 else 1)
                hole.append((a * f, b * f))
            A = [v(cx + a, y, cq + b) for a, b in rim]
            B = [v(cx + a, y - th * 0.5, cq + b) for a, b in hole]
            E = [v(cx + a, y - th, cq + b) for a, b in rim]
            for q in range(n):
                r = (q + 1) % n
                F += [(A[q], A[r], B[r], B[q]), (B[q], B[r], E[r], E[q])]
    return raw(V, F)


def sieb(W, L):
    hx, k = W / 2, 0.20
    border, tip, root = 0.070 + 0.018 * W, 0.115, 0.165
    cut = min(0.16, W * 0.17)
    out = [(-hx, 0.045), (hx, 0.045), (hx, L - cut * 0.80), (hx - cut, L), (-hx + cut, L), (-hx, L - cut * 0.80)]
    cols = {0.66: 1, 2.20: 4}.get(W, 2)
    post = 0.064
    cw = (W - 2 * border - (cols - 1) * post) / cols
    bay = W if cols < 4 else W / 2   # a wide flap carries two arrows side by side
    sweep = lambda x: k * abs((x + hx) % bay - bay / 2) if cols < 4 else k * 1.3 * abs(abs(x) - W / 4)
    top = sweep(hx - border)
    q = L * BEAM
    bands = [(root, q - 0.070 - top * 0.5)]
    a, b = q + 0.070 - top * 0.5, L - tip - top
    n = max(1, int(round((b - a) / 0.62)))
    for i in range(n):
        bands.append((a + (b - a + post) * i / n, a + (b - a + post) * (i + 1) / n - post))
    wins = []
    for c in range(cols):
        x0 = -hx + border + c * (cw + post)
        for a, b in bands:
            if b - a < 0.10:
                continue
            xs = [x0, x0 + cw] if cols > 1 else [x0, 0.0, x0 + cw]
            wins.append([(x, a + sweep(x)) for x in xs] + [(x, b + sweep(x)) for x in reversed(xs)])
    soft = [weich(w, 0.034) for w in wins]
    put(liegt(weich(out, 0.03, by(1, 2, 3)), -0.012, 0.012), 'hull', bev=by(0, 0.006, 0.006), cut=[liegt(w, -0.05, 0.05) for w in soft])
    # core: one piece under the whole frame, its holes grow towards the middle of the flap
    grow = lambda x, z: 0.80 - 0.16 * (abs(x) / hx) ** 2 - 0.12 * abs(2 * z / L - 1) ** 2
    w = by(0.160, 0.106, 0.106)
    if not COARSE:
        put(waben(enger(out, 0.016), w, w * 0.80, -0.013, 0.026, grow), 'steel', 'graphite')
    for w0, w1 in zip(wins, soft):
        if Q:   # bezel of bare metal round every window
            o, i = weich(enger(w0, -0.013), 0.044), weich(enger(w0, 0.002), 0.032)
            put(frame(o, i, 0.006, 0.019, TOY), 'steel', 'titan')
    # the band over the beam carries the second colour, so does the free end
    for s in range(2 if cols == 4 else 1):
        mid = 0.0 if cols < 4 else (s * 2 - 1) * W / 4
        h = bay / 2 - (border * 0.4 if cols < 4 else border * 0.55)
        q0 = q - top * 0.5
        put(liegt([(mid - h, q0 - 0.026 + sweep(mid - h)), (mid, q0 - 0.026), (mid + h, q0 - 0.026 + sweep(mid + h)), (mid + h, q0 + 0.026 + sweep(mid + h)), (mid, q0 + 0.026), (mid - h, q0 + 0.026 + sweep(mid - h))], 0.008, 0.0165), 'hull2', bev=0.003 if Q else 0)
    put(liegt([(-hx * 0.80, L - 0.058), (hx * 0.80, L - 0.058), (hx - cut * 1.02, L + 0.012), (-hx + cut * 1.02, L + 0.012)], -0.020, 0.021), 'steel', 'burnt', 0.005 if Q else 0)
    # from behind: a deep border, ribs with bores along the posts, a cooling line, the beam
    rand(enger(out, 0.008), 0.016, -0.066, -0.010)
    posts = [-hx + border + c * (cw + post) - post / 2 for c in range(1, cols)] or [-hx + border * 0.72, hx - border * 0.72]
    for x in posts:
        holm_(x, 0.12, L - 0.10)
    if Q:
        for s in SIDES:
            x = s * (hx - border * 0.60)
            put(tube([(x, -0.050, -0.16), (x, -0.050, -q + 0.13), (x - s * 0.040, -0.052, -q + 0.10), (x - s * 0.040, -0.120, -q), (x - s * 0.040, -0.052, -q - 0.10), (x, -0.050, -q - 0.13), (x, -0.050, -L + 0.20), (x - s * 0.09, -0.050, -L + 0.13)], 0.0095), 'copper', 'burnt')
        step = 0.17
        for s in SIDES:
            m = int((L - 0.34) / step)
            for i in range(m + 1):
                bolt(T(s * (hx - border * 0.40), 0.011, -(0.13 + (L - 0.34) * i / m)) @ TOY, 0.0105, 0.0075, 'chrome', 'polished')
    scharnier(W)
    traeger(W, L, LUGS)


# ================================================================ swept gills
def winkel(sec, xs, sweep, q, worn=()):
    """section (distance, height) drawn across the flap along a broken line"""
    c, n = len(sec), len(xs)
    V = [(x, y, -(q + d + sweep(x))) for x in xs for d, y in sec]
    F = [list(range(c)), list(range((n - 1) * c, n * c))[::-1]]
    bright = []
    for j in range(n - 1):
        for i in range(c):
            if i in worn:
                bright.append(len(F))
            F.append((j * c + i, j * c + (i + 1) % c, (j + 1) * c + (i + 1) % c, (j + 1) * c + i))
    return raw(V, F, worn=bright if Q else ())


def blattlinie(mid, t):
    """closed section round a middle line"""
    up, low = [], []
    for i, (d, y) in enumerate(mid):
        a, b = Vector(mid[max(0, i - 1)]), Vector(mid[min(len(mid) - 1, i + 1)])
        u = (b - a).normalized()
        g = t / 2 * (0.55 if i in (0, len(mid) - 1) else 1)
        up.append((d - u.y * g, y + u.x * g))
        low.append((d + u.y * g, y - u.x * g))
    return up + low[::-1]


def lamelle(W, L):
    hx, rail = W / 2, 0.058
    bays = 2 if W > 1.6 else 1
    bw = W / bays
    k = min(0.62, 0.40 * L / bw)
    sweep = lambda x: k * abs((x + hx - 1e-9) % bw - bw / 2)
    cut = min(0.14, W * 0.15)
    deep, root, tip = k * bw / 2, 0.135, cut * 0.8 + 0.060
    xs = [-hx + bw / 2 * i for i in range(2 * bays + 1)]
    xs = [max(-hx + rail * 0.8, min(hx - rail * 0.8, x)) for x in xs]
    edge = lambda q: [(x, q + sweep(x)) for x in xs]
    # root and free end are solid, their inner borders follow the sweep
    put(liegt([(-hx, 0.045), (hx, 0.045), (hx, root + deep)] + [(x, q) for x, q in edge(root)][::-1][1:-1] + [(-hx, root + deep)], -0.014, 0.014), 'hull', bev=0.006 if Q else 0)
    end = L - tip - deep
    put(liegt([(-hx, L - cut * 0.8), (-hx, end + deep)] + edge(end)[1:-1] + [(hx, end + deep), (hx, L - cut * 0.8), (hx - cut, L), (-hx + cut, L)], -0.014, 0.014), 'hull', bev=0.006 if Q else 0)
    put(liegt([(-hx * 0.78, L - 0.050), (hx * 0.78, L - 0.050), (hx - cut * 1.02, L + 0.012), (-hx + cut * 1.02, L + 0.012)], -0.022, 0.023), 'steel', 'burnt', 0.005 if Q else 0)
    for s in SIDES:
        put(box(rail, 0.058, L - 0.14, T(s * (hx - rail / 2), -0.016, -(L - 0.05) / 2 - 0.01), (0.74, 0.99)), 'hull', bev=0.009 if Q else 0)
    # the gills: painted on both sides, the rear border is ground bright. None reaches over the next one: from behind the light falls through the slots
    n = max(3, int(round((end - root) / by(0.250, 0.212, 0.212))))
    p = (end - root) / n
    mid = [(0.05 * p, -0.076), (0.18 * p, -0.068), (0.52 * p, -0.027), (0.85 * p, 0.0110), (0.96 * p, 0.0155)]
    sec = blattlinie(mid, 0.013)
    for i in range(n):
        q = root + p * i
        put(winkel(sec, xs, sweep, q, worn=(len(mid) - 2, len(mid) - 1, len(mid))), 'hull2' if i >= n - 2 else 'hull')
        if Q:
            for s in SIDES:
                x = s * (hx - rail * 1.55)
                bolt(T(x, -0.001, -(q + 0.71 * p + sweep(x))) @ TOY @ R('X', rad(20)), 0.0135, 0.0095, 'chrome', 'polished')
    # a slim ridge over the tip of every arrow holds them down
    for b in range(bays):
        m = -hx + bw * (b + 0.5)
        put(liegt([(m - 0.048, root - 0.050), (m, root - 0.090), (m + 0.048, root - 0.050), (m + 0.030, end + 0.060), (m, end + 0.130), (m - 0.030, end + 0.060)], 0.004, 0.030), 'hull2', bev=0.007 if Q else 0)
        for i in range(0, n + 1, 2) if Q else ():
            bolt(T(m, 0.029, -(root + p * i * 0.98)) @ TOY, 0.0105, 0.008, 'chrome', 'polished')
        # linkage: two push rods, a crank on every gill, one drive
        for s in SIDES:
            x = m + s * bw * 0.235
            a, e = root + sweep(x), end + sweep(x)
            put(rod(0.0165, e - a + 0.05, T(x, -0.122, -(a + e) / 2), by(5, 8, 14)), 'chrome', 'polished')
            for i in range(n) if Q else ():
                put(box(0.046, 0.074, 0.060, T(x, -0.092, -(a + p * (i + 0.24))), (0.9, 0.55)), 'dark', 'graphite', 0.006)
                put(rod(0.011, 0.070, T(x, -0.122, -(a + p * (i + 0.24))) @ TOX, 8), 'steel', 'brass')
            put(rod(0.033, 0.260, T(x, -0.122, -(a + 0.05)), by(6, 12, 18)), 'steel', 'titan')
            put(rod(0.037, 0.030, T(x, -0.122, -(a + 0.17)), by(6, 12, 18)), 'steel', 'brass')
            # deep hat rail the gills turn on, with the bored rib of the frame outside of it
            r = m + s * bw * 0.385
            put(box(0.052, 0.050, L - 0.34, T(r, -0.092, -(L + 0.02) / 2), (1.25, 0.99)), 'dark', 'graphite', 0.008 if Q else 0)
    if Q:
        for s in SIDES:
            x = s * (hx - rail * 0.95)
            put(tube([(x, -0.052, -0.15), (x, -0.052, -L * BEAM + 0.12), (x - s * 0.03, -0.118, -L * BEAM), (x, -0.052, -L * BEAM - 0.12), (x, -0.052, -L + 0.18)], 0.009), 'copper', 'burnt')
    rand([(-hx + 0.006, 0.06), (hx - 0.006, 0.06), (hx - 0.006, L - cut), (hx - cut, L - 0.008), (-hx + cut, L - 0.008), (-hx + 0.006, L - cut)], 0.014, -0.062, -0.012)
    scharnier(W)
    traeger(W, L, LUGS)


# ================================================================ scythe blades
def klinge(x0, w, l, hook, inner, outer, top, low, rows, closed=True):
    """strip of a blade between two places across it (-1 … 1), heights as a function of the place. `hook` draws the point to one side"""
    V, F, c = [], [], len(top) + len(low)
    for j in range(rows + 1):
        t = j / rows
        t = t * (1 - 0.16 * t) / 0.84 if t < 1 else 1.0
        g = max(0.0, (t - 0.50) / 0.50)
        half = w / 2 * (0.90 + 0.10 * sin(math.pi * min(1, t / 0.62))) * max(0.018, 1 - g ** 1.9)
        side = hook * w * 0.62 * g ** 2
        q, drop, thin_ = 0.040 + (l - 0.040) * t, 0.042 * g ** 2, 1 - 0.55 * g
        for u, y in top + low:
            V.append((x0 + side + half * u, y * thin_ - drop, -q))
    for j in range(rows):
        for i in range(c):
            F.append((j * c + i, j * c + (i + 1) % c, (j + 1) * c + (i + 1) % c, (j + 1) * c + i))
    F += [list(range(c)), list(range(rows * c, rows * c + c))[::-1]]
    return raw(V, F)


def kralle(W, L):
    n = {2.20: 5, 0.66: 2}.get(W, 3)
    rows, w = by(7, 12, 18), W / n * 0.93
    for i in range(n):
        d = i - (n - 1) / 2
        x, far = W / n * d, abs(d) / max(1, (n - 1) / 2)
        l, hook = L * (1.0 - 0.10 * far * (n > 2)), -math.copysign(1, d) * min(1, abs(d)) if d else 0
        g = lambda u: 0.036 - 0.024 * abs(u) ** 0.62   # hollow ground: steep at the ridge, flat towards the edge
        us = by((-0.79, -0.30, 0, 0.30, 0.79), (-0.79, -0.52, -0.24, 0, 0.24, 0.52, 0.79), (-0.79, -0.60, -0.42, -0.26, -0.11, 0, 0.11, 0.26, 0.42, 0.60, 0.79))
        put(klinge(x, w, l, hook, 0, 1, [(u, g(u)) for u in us], [(0.79, -0.012), (0.0, -0.018), (-0.79, -0.012)], rows), 'hull2' if d == 0 and n > 2 else 'hull')
        for s in SIDES:   # cutting edge: bare steel, let into the sheet
            put(klinge(x, w, l * 1.004, hook, 0, 1, [(s * 0.785, g(0.785) + 0.002), (s * 0.88, 0.008)], [(s * 0.985, -0.003), (s * 0.785, -0.016)], rows), 'steel', 'titan')
        # shoe at the root, ridge bar, rib and cooling line on the back
        put(box(w * 0.84, 0.066, 0.150, T(x, -0.006, -0.112), (0.88, 0.80)), 'steel', 'titan', 0.010 if Q else 0)
        put(liegt([(x - 0.019, 0.205), (x + 0.019, 0.205), (x + 0.011, l * 0.50), (x, l * 0.545), (x - 0.011, l * 0.50)], 0.026, 0.046), 'steel', 'graphite', 0.004 if Q else 0)
        put(box(0.046, 0.062, l * 0.66, T(x, -0.046, -l * 0.385), (1, 0.985)), 'steel', 'graphite', 0.007 if Q else 0)
        if Q:
            for s in SIDES:
                bolt(T(x + s * w * 0.25, 0.026, -0.112) @ TOY, 0.0145, 0.010, 'chrome', 'polished')
                put(tube([(x + s * 0.042, -0.046, -0.14), (x + s * 0.042, -0.046, -l * 0.34), (x + s * 0.060, -0.030, -l * 0.52), (x + s * 0.016, -0.030, -l * 0.66)], 0.0075), 'copper', 'burnt')
                for t in (0.26, 0.36, 0.56, 0.66):
                    put(box(w * 0.30, 0.016, 0.026, T(x + s * w * 0.185, -0.024, -l * t) @ R('Y', s * 0.42)), 'steel', 'titan', 0.003)
    put(rod(0.034, W * 0.97, T(0, -0.014, -0.034) @ TOX, by(8, 14, 22)), 'steel', 'titan')
    for i in range(n + 1):
        x = max(-W * 0.485, min(W * 0.485, W / n * (i - n / 2)))
        put(lathe([(0.030, -0.024), (0.050, -0.024), (0.054, -0.018), (0.054, 0.018), (0.050, 0.024), (0.030, 0.024)], by(8, 14, 24), T(x, -0.014, -0.034) @ TOX, True), 'steel', 'brass')
    traeger(W, L, LUGS)


def _zuschnitt(f, art, groesse):
    def g():
        f(*ZUSCHNITT[groesse])
    g.__name__, g.__doc__ = f'klappe_{art}_{groesse}', f.__doc__
    return g


KLAPPEN = [_zuschnitt(f, a, s) for a, f in (('sieb', sieb), ('lamelle', lamelle), ('kralle', kralle)) for s in ZUSCHNITT]
for _f in KLAPPEN:
    globals()[_f.__name__] = _f
