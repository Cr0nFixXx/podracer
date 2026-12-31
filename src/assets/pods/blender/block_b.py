# Block B (plan step 3ZJ, issue 32, 30.12.2026): four racers built from the inside out. `*_kern` is the bare engine, finished without a single sheet,
# `*_technik` its wiring, hoses and electronics; the bodywork is bolted round it, sheet by sheet (karosserie.py). All designs are our own.
#
#   Boreas B-8     angular    a belt of twelve coolers between two frames, thick plates with milled edges on eight ridges
#   Stiletto N-2   stealth    needle jet in four longerons, few flat facets, a sharp chine on both flanks, toothed joints
#   Starling F-2   smooth     reverse-flow burner with ten bent cans, long shells with swinging joints, feathers as brakes
#   Cicada C-5     scrap      halves of two different engines welded together, patched with whatever was at hand
#
# Runs in the namespace of triebwerk.py, after karosserie.py.
B_PARTS = {}


def part(f):
    B_PARTS[f.__name__] = f
    return f


def both(f):
    """the same part for the right (…1) and for the left flank (…2)"""
    for s, t in ((1, '1'), (-1, '2')):
        g = (lambda s: lambda: f(s))(s)
        g.__name__, g.__doc__ = f.__name__ + t, f.__doc__
        B_PARTS[g.__name__] = g
    return f


# ================================================================ Boreas B-8: angular
BOREAS = Facets((30, 72, 112, 152), (-3.30, 0.98, 0.95, 0.92, 0.92), (-2.0, 1.07, 1.05, 1.00, 0.98), (0.3, 1.11, 1.08, 1.03, 1.00), (2.3, 1.10, 1.07, 1.02, 1.00), (3.5, 1.05, 1.02, 0.98, 0.97), (4.36, 0.98, 0.95, 0.92, 0.92))
B_AT = (30, 72, 112, 152, 208, 248, 288, 330)


@part
def boreas_kern():
    """Forged lip, a compressor with four rings of guide vane levers, the cold belt, an annular burner, a hot barrel under heat-sink fins. Four frames carry it all."""
    c = by(18, 44, 72)
    put(lathe([(0.800, 3.36), (0.800, 4.30), (0.812, 4.42), (0.842, 4.50), (0.880, 4.525), (0.918, 4.50), (0.940, 4.42), (0.940, 4.30), (0.905, 4.25), (0.872, 3.36)], c, None, True), 'steel', 'polished', 0.004 if Q else 0)
    for i in range(by(0, 32, 32)):
        bolt(P_and(i * 11.25, 0.905, 4.255) @ R('X', math.pi), 0.011, 0.009, 'chrome', 'polished')
    comb(0.868, 0.905, 3.44, 4.16, 48, 0, t=0.007, alloy='graphite')
    bolted(0.66, 0.955, 3.33, 0.058, 36, 'steel', 'graphite', None, c)
    put(lathe([(0, 3.30), (0.700, 3.30), (0.716, 3.16), (0.690, 3.02), (0.640, 2.72), (0.590, 2.42), (0.560, 2.10), (0, 2.10)], c), 'steel', 'titan')
    for i, (z, r) in enumerate(((3.05, 0.694), (2.82, 0.656), (2.59, 0.618), (2.36, 0.582))):
        ring(r - 0.02, r + 0.032, z - 0.015, z + 0.015, 'steel', 'burnt' if i % 2 else 'graphite', c, 0.003)
        comb(r + 0.01, r + 0.078, z - 0.062, z - 0.036, 30, 0, t=0.013, key='copper' if i % 2 else 'steel', alloy='brass' if i % 2 else 'polished')
        put(hoop(r + 0.080, 0.010, T(0, 0, z - 0.050), c, by(4, 6, 9)), 'steel', 'titan')
    bolted(0.50, 0.965, 2.06, 0.058, 32, 'steel', 'graphite', None, c)
    # cold belt: twelve coolers round a dark shaft, mains between them
    put(lathe([(0, 2.04), (0.500, 2.04), (0.520, 1.80), (0.520, -1.14), (0.500, -1.36), (0, -1.36)], c), 'dark', 'graphite')
    for k in range(6):
        a = 30 + 60 * k
        for j, z in enumerate((1.10, -0.42)):
            cooler(0.42, 0.235, 1.26, 18, S_(a) @ T(0, 0.525, z), 'copper' if (k + j) % 2 else 'steel', 'burnt' if (k + j) % 2 else 'titan', 3)
        put(rod(0.050, 0.40, S_(a) @ T(0, 0.655, 0.340) @ TOX, by(6, 12, 18)), 'copper', 'brass')
        put(box(0.46, 0.030, 0.050, S_(a) @ T(0, 0.795, 0.340)), 'steel', 'graphite', 0.004 if Q else 0)
        if not Q and not COARSE:   # („Hoch" has no pipe bends that join the two coolers of a row)
            put(box(0.12, 0.17, 0.28, S_(a) @ T(0, 0.715, 0.340)), 'steel', 'graphite')
        m = 60 * k
        pipe([P_(m, 0.56, 2.00), P_(m, 0.665, 1.86), P_(m, 0.665, -1.12), P_(m, 0.56, -1.32)], 0.046, 'copper' if k % 2 else 'steel', 'own' if k % 2 else 'polished', ((1, 0.12), (1, 0.5), (1, 0.88)), 0.12)
        for z in (1.62, 0.34, -0.94) if Q else ():
            bar(P_(m, 0.70, z), P_(m + 24, 0.70, z), 0.016, 'copper', 'brass', by(5, 7, 10))
    bolted(0.50, 0.950, -1.39, 0.058, 32, 'steel', 'graphite', None, c)
    # burner
    put(lathe([(0, -1.41), (0.660, -1.41), (0.738, -1.50), (0.768, -1.62), (0.768, -1.98), (0.722, -2.10), (0.690, -2.22), (0, -2.22)], c), 'steel', 'burnt')
    put(hoop(0.862, 0.019, T(0, 0, -1.54), c, by(5, 8, 12)), 'copper', 'own')
    n = by(7, 14, 16)
    for i in range(n):
        a = (i + 0.5) / n * 360
        put(box(0.084, 0.040, 0.110, S_(a) @ T(0, 0.782, -1.72)), 'steel', 'graphite', 0.004 if Q else 0)
        put(rod(0.021, 0.075, S_(a) @ T(0, 0.826, -1.72) @ TOY, by(5, 9, 14)), 'copper', 'brass')
        pipe([P_(a, 0.858, -1.72), P_(a, 0.892, -1.67), P_(a, 0.866, -1.56)], 0.0135, 'copper', 'own', (), 0.04)
        holes(S_(a + 180 / n), 0.769, (-1.80, -1.90), 6, 3, 0.014)
    bolted(0.60, 0.935, -2.28, 0.058, 30, 'steel', 'graphite', None, c)
    # hot barrel
    put(lathe([(0, -2.30), (0.780, -2.30), (0.800, -2.40), (0.792, -3.20), (0.772, -4.00), (0.765, -4.44), (0, -4.44)], c), 'steel', 'burnt')
    comb(0.785, 0.872, -3.16, -2.44, 46, 0, t=0.008, alloy='graphite')
    for z in (-3.26, -3.66, -4.06, -4.38):
        ring(0.74, 0.814, z - 0.020, z + 0.020, 'steel', 'graphite', c, 0.004)
    for z in (3.96, 3.33, 2.06, -1.39, -2.28):
        posts(BOREAS, B_AT, z, 0.93 if z < 3.9 else 0.90)
    posts(BOREAS, B_AT, -3.14, 0.86)


@part
def boreas_technik():
    """Pumps, valves and wiring of the coolant, in the two open windows of every flank."""
    for s in SIDES:
        board(0.30, 0.44, S_(s * 42) @ T(0, 0.800, 1.30), 11 + s)
        unit(0.24, 0.12, 0.34, S_(s * 42) @ T(0, 0.845, -0.62), 6)
        junction(S_(s * 141) @ T(0, 0.790, 1.42), 0.16, 0.08, 0.22)
        valve(S_(s * 141) @ T(0, 0.835, 0.30), 0.034)
        hose([P_(s * 141, 0.835, 1.24), P_(s * 141, 0.850, 0.80), P_(s * 141, 0.835, 0.42)], 0.030)
        hose([P_(s * 141, 0.835, 0.18), P_(s * 139, 0.860, -0.40), P_(s * 143, 0.80, -1.00), P_(s * 146, 0.72, -1.32)], 0.030, 'copper', 'own')
        loom([P_(s * 36, 0.82, 2.02), P_(s * 36, 0.862, 1.86), P_(s * 47, 0.880, 1.00), P_(s * 48, 0.886, 0.10), P_(s * 45, 0.870, -0.40)], 7, 0.0085, 3 + s)
        loom([P_(s * 40, 0.86, -0.82), P_(s * 38, 0.885, -1.05), P_(s * 36, 0.83, -1.34)], 6, 0.008, 9 + s)
        loom([P_(s * 146, 0.82, 1.98), P_(s * 147, 0.862, 1.76), P_(s * 144, 0.850, 1.56)], 5, 0.008, 14 + s)
        hose([P_(s * 34, 0.80, 3.24), P_(s * 38, 0.86, 2.90), P_(s * 46, 0.85, 2.40), P_(s * 48, 0.80, 2.12)], 0.028, 'hull2')
        pipe([P_(s * 92, 0.90, -1.34), P_(s * 92, 0.905, -1.80), P_(s * 90, 0.90, -2.24)], 0.022, 'steel', 'polished', ((0, 0.6),))
        for z in (-3.44, -3.86):
            unit(0.16, 0.07, 0.20, S_(s * 135) @ T(0, 0.835, z), 4)
    for a in (96, 180, 264):   # controls of the compressor, on the rings of its levers
        board(0.32, 0.46, S_(a) @ T(0, 0.772, 2.66), 80 + a)
        stand(S_(a) @ T(0, 0.772, 2.66), 0.050, ((-0.10, 0.11), (0.10, 0.11)))
        stand(S_(a) @ T(0, 0.772, 2.66), 0.080, ((0, -0.12),))
        loom([P_(a + 9, 0.80, 2.42), P_(a + 12, 0.835, 2.26), P_(a + 13, 0.80, 2.12)], 6, 0.008, 81 + a)
    for a in (0, 140, 222):
        cooler(0.26, 0.085, 0.34, 9, S_(a) @ T(0, 0.772, 2.74), 'steel', 'titan', 2)
        stand(S_(a) @ T(0, 0.772, 2.74), 0.050, ((-0.08, 0.03), (0.08, 0.03)))
        hose([P_(a, 0.85, 2.90), P_(a - 6, 0.88, 3.04), P_(a - 12, 0.84, 3.22)], 0.024, 'copper' if a else 'dark')


@part
def boreas_stirn():
    """crown of the bow"""
    sheet(BOREAS, (-29.3, 29.3), (2.16, 4.27), 'hull', th=0.020, grid=(4, 5), rim=0.046, bev=0.007, rivets=0.17, size=0.0095)
    ply(BOREAS, (-20, 20), (2.40, 3.02), 'hull2', th=0.012, rivets=0.13)
    gill(BOREAS, 0, 3.52, 0.42, 0.50, 8)
    locks(BOREAS, [(a, z) for a in (-25, 25) for z in (2.30, 3.20, 4.12)])


@both
def boreas_wange(s):
    """cheek of the bow, its rear edge is an arrow"""
    z0 = flip(s, lambda u: 2.42 + 0.34 * abs(u - 0.51) * 2)
    sheet(BOREAS, side(s, 30.7, 111.3), (z0, 4.27), 'hull', th=0.020, grid=(6, 5), rim=0.046, bev=0.007, rivets=0.17, size=0.0095)
    ply(BOREAS, side(s, 73.5, 104), (3.06, 3.92), 'hull2', th=0.012, rivets=0.15)
    gill(BOREAS, s * 50, 3.36, 0.40, 0.62, 9)
    ply(BOREAS, side(s, 40, 60), (3.80, 4.06), 'steel', 'graphite', 0.010, rivets=0.10)
    locks(BOREAS, [(s * a, z) for a in (35, 107) for z in (2.95, 3.55, 4.13)])


@part
def boreas_kinn():
    """keel of the bow"""
    sheet(BOREAS, (112.7, 247.3), (2.16, 4.27), 'hull2', th=0.020, grid=(6, 5), rim=0.046, bev=0.007, rivets=0.17, size=0.0095)
    for s in SIDES:
        ply(BOREAS, (180 + s * 22 - 9, 180 + s * 22 + 9), (2.50, 3.90), 'steel', 'graphite', 0.014, rivets=0.16)
    gill(BOREAS, 180, 3.10, 0.30, 0.80, 10)


@part
def boreas_ruecken():
    """back plate over the cold belt, the coolant mains ride on it"""
    sheet(BOREAS, (-27.5, 27.5), (-1.30, 2.10), 'hull', th=0.020, grid=(4, 6), rim=0.046, bev=0.007, rivets=0.18, size=0.0095)
    for s in SIDES:
        ply(BOREAS, side(s, 17.5, 23.5), (-1.10, 1.90), 'hull2', th=0.012, grid=(1, 6), rivets=0.22)
    ply(BOREAS, (-10, 10), (0.55, 1.62), 'steel', 'graphite', 0.010, rivets=0.14)
    gill(BOREAS, 0, -0.52, 0.30, 0.72, 10)


@part
def boreas_kiel():
    sheet(BOREAS, (152.5, 207.5), (-1.30, 2.10), 'hull2', th=0.020, grid=(4, 6), rim=0.046, bev=0.007, rivets=0.18, size=0.0095)
    for z in (-0.95, 0.40, 1.75):
        ply(BOREAS, (162, 198), (z - 0.09, z + 0.09), 'steel', 'graphite', 0.016, rivets=0.12)


@both
def boreas_heck(s):
    """stern plate round the hot section, hot air leaves through two gills"""
    z1 = flip(s, lambda u: -1.52 - 0.30 * abs(u - 0.5) * 2)
    sheet(BOREAS, side(s, 28.0, 152.0), (-3.27, z1), 'hull', th=0.020, grid=(8, 4), rim=0.046, bev=0.007, rivets=0.17, size=0.0095)
    gill(BOREAS, s * 51, -2.50, 0.42, 0.78, 10)
    gill(BOREAS, s * 131, -2.50, 0.40, 0.78, 10)
    ply(BOREAS, side(s, 75, 109), (-3.02, -2.16), 'hull2', th=0.012, rivets=0.14)
    ply(BOREAS, side(s, 77, 107), (-2.08, -1.78), 'hull2', th=0.010, rivets=0.12)


@both
def boreas_klappe(s):
    """upper brake flap, bent along the ridge"""
    def f():
        a = side(s, 54.6, 89.4)
        sheet(BOREAS, a, (-0.12, 2.30), 'hull', th=0.018, grid=(4, 5), rim=0.040, bev=0.006, rivets=0.17, size=0.009)
        for q in (63.2, 81.0):
            gill(BOREAS, s * q, 1.34, 0.22, 0.84, 11)
        ply(BOREAS, side(s, 58.5, 85.5), (0.12, 0.62), 'hull2', th=0.011, rivets=0.13)
        ply(BOREAS, a, (-0.115, 0.005), 'steel', 'graphite', 0.012, grid=(4, 1))
        stiff(BOREAS, a, (-0.12, 2.30), 3, 5, 0.018, 0.044)
    hinged(BOREAS, s * 72, 2.30, f, 0.52, ((0, -0.100, -1.06),), 5, 'boreas_klappe')


@both
def boreas_unterklappe(s):
    """lower brake flap"""
    def f():
        a = side(s, 94.6, 129.4)
        sheet(BOREAS, a, (0.10, 2.30), 'hull2', th=0.018, grid=(4, 5), rim=0.040, bev=0.006, rivets=0.17, size=0.009)
        for q in (103.4, 121.0):
            gill(BOREAS, s * q, 1.40, 0.22, 0.74, 10)
        ply(BOREAS, side(s, 98.5, 125.5), (0.34, 0.80), 'hull', th=0.011, rivets=0.13)
        ply(BOREAS, a, (0.105, 0.225), 'steel', 'graphite', 0.012, grid=(4, 1))
        stiff(BOREAS, a, (0.10, 2.30), 3, 5, 0.018, 0.044)
    hinged(BOREAS, s * 112, 2.30, f, 0.50, ((0, -0.100, -1.00),), 5, 'boreas_unterklappe')


@both
def boreas_lenk(s):
    """steering flap behind the stern plate"""
    def f():
        a = side(s, 73.5, 110.5)
        sheet(BOREAS, a, (-4.16, -3.32), 'hull2', th=0.016, grid=(3, 3), rim=0.036, bev=0.006, rivets=0.13, size=0.0085)
        gill(BOREAS, s * 92, -3.70, 0.34, 0.40, 6)
        stiff(BOREAS, a, (-4.16, -3.32), 2, 3, 0.016, 0.034)
    hinged(BOREAS, s * 92, -3.32, f, 0.50, ((0, -0.080, -0.42),), 5, 'boreas_lenk')


@part
def boreas_ruder():
    paddle(0.50, 0.46, 0.34, 0.026, 'hull2', 0.05, 2)


# ================================================================ Stiletto N-2: stealth
STILETTO = Facets((30, 90, 150), (-3.30, 0.500, 0.520, 0.485), (-1.8, 0.556, 0.620, 0.540), (0.4, 0.590, 0.676, 0.572), (2.2, 0.580, 0.664, 0.565), (3.2, 0.562, 0.612, 0.548), (3.84, 0.538, 0.545, 0.525))
S_AT = (30, 90, 150, 210, 270, 330)
SLIM = Matrix.Diagonal((0.915, 0.915, 1, 1))   # the engine was drawn for a rounder body


@part
def stiletto_kern():
    """Needle jet: seven rows in a slim case, a short hot burner, a long ribbed jet pipe. Four box beams from the lip to the stern take the thrust."""
    c = by(16, 36, 60)
    put(lathe([(0.392, 3.26), (0.392, 3.74), (0.402, 3.90), (0.426, 3.962), (0.450, 3.93), (0.466, 3.82), (0.466, 3.66), (0.436, 3.26)], c, None, True), 'steel', 'graphite', 0.003 if Q else 0)
    for z, r in ((3.34, 0.468), (3.58, 0.482)):
        ring(0.42, r, z - 0.010, z + 0.010, 'steel', 'titan', c, 0.002)
    for i in range(by(5, 10, 10)):
        put(box(0.048, 0.020, 0.150, S_(i * 360 / by(5, 10, 10) + 12) @ T(0, 0.462, 3.46)), 'steel' if i % 2 else 'copper', 'burnt' if i % 2 else 'brass', 0.002 if Q else 0)
    bolted(0.34, 0.486, 3.22, 0.044, 24, 'steel', 'titan', None, c)
    put(lathe([(0, 3.20), (0.374, 3.20), (0.380, 3.02), (0.354, 2.36), (0.326, 1.70), (0.310, 1.16), (0, 1.16)], c), 'steel', 'titan')
    for i in range(7):
        z = 3.04 - 0.27 * i
        r = 0.382 - 0.0105 * i
        ring(r - 0.02, r + 0.022, z - 0.011, z + 0.011, 'steel', 'graphite' if i % 2 else 'burnt', c, 0.002)
        comb(r + 0.005, r + 0.052, z - 0.050, z - 0.030, 22, 0, t=0.010, key='steel' if i % 2 else 'copper', alloy='polished' if i % 2 else 'brass')
    for a in (38, 142, 218, 322):
        put(box(0.036, 0.052, 5.30, S_(a) @ T(0, 0.490, 0.56)), 'steel', 'titan', 0.004 if Q else 0)
        for i in range(by(0, 11, 11)):
            put(rod(0.012, 0.040, S_(a) @ T(0, 0.490, 2.96 - 0.48 * i) @ TOX, 8), 'dark', 'graphite')
    for z in (2.32, 1.16, 0.10, -0.96, -2.00):
        ring(0.30, 0.512, z - 0.016, z + 0.016, 'steel', 'graphite', c, 0.003)
    put(lathe([(0, 1.12), (0.300, 1.12), (0.402, 0.98), (0.430, 0.82), (0.430, -0.06), (0.396, -0.26), (0.350, -0.38), (0, -0.38)], c), 'steel', 'burnt')
    put(hoop(0.478, 0.012, T(0, 0, 0.90), c, by(4, 7, 10)), 'copper', 'own')
    n = by(5, 10, 12)
    for i in range(n):
        a = (i + 0.5) / n * 360
        put(rod(0.016, 0.055, S_(a) @ T(0, 0.450, 0.72) @ TOY, by(5, 8, 12)), 'copper', 'brass')
        pipe([P_(a, 0.470, 0.72), P_(a, 0.492, 0.78), P_(a, 0.480, 0.89)], 0.0135, 'copper', 'own', (), 0.03)
        holes(S_(a + 180 / n), 0.431, (0.50, 0.30, 0.10), 8, 2, 0.013)
    put(lathe([(0, -0.40), (0.372, -0.40), (0.392, -0.56), (0.392, -1.10), (0.418, -1.32), (0, -1.32)], c), 'steel', 'own')
    for z in (-0.62, -0.80, -1.10):
        ring(0.37, 0.418, z - 0.014, z + 0.014, 'steel', 'titan', c, 0.003)
    k = by(8, 15, 15)
    put(lathe([(0, -1.34), (0.418, -1.34)] + ribbed(0.424, -1.40, -3.40, k, 0.016) + [(0.436, -3.46), (0.430, -3.92), (0, -3.92)], c), 'steel', 'burnt')
    for z in (-2.50, -3.02, -3.52):
        ring(0.40, 0.458, z - 0.014, z + 0.014, 'steel', 'graphite', c, 0.003)
    for o in list(bpy.data.objects):
        o.data.transform(SLIM)
    for z in (2.32, 1.16, 0.10, -0.96, -2.00):
        posts(STILETTO, S_AT, z, 0.462, 0.034)
    posts(STILETTO, S_AT, 3.60, 0.425, 0.030)
    posts(STILETTO, S_AT, -3.02, 0.414, 0.030)
    n = by(24, 48, 72)   # flat face between the round lip and the facets
    A = [360 * i / n for i in range(n)]
    put(frame([tuple(STILETTO.p(a, 3.80))[:2] for a in A], [(sin(rad(a)) * 0.420, cos(rad(a)) * 0.420) for a in A], 3.755, 3.775), 'steel', 'graphite', 0.002 if Q else 0)


@part
def stiletto_technik():
    """Flat boxes and thin lines between the beams, there is no room for more."""
    for s in SIDES:
        board(0.17, 0.42, S_(s * 90) @ T(0, 0.462, -0.44), 21 + s, 0.040)
        stand(S_(s * 90) @ T(0, 0.462, -0.44), 0.076, ((0.045, -0.15), (-0.045, 0.16)))
        unit(0.13, 0.060, 0.26, S_(s * 90) @ T(0, 0.475, 1.62), 5)
        stand(S_(s * 90) @ T(0, 0.450, 1.62), 0.130, ((0, 0.07), (0, -0.08)))
        for a in (64, 118):
            stand(S_(s * a) @ T(0, 0.440, 1.40), 0.100, ((0, 0.02),))
        junction(S_(s * 64) @ T(0, 0.440, 1.40), 0.11, 0.050, 0.15)
        junction(S_(s * 118) @ T(0, 0.440, 1.40), 0.11, 0.050, 0.15)
        loom([P_(s * 64, 0.465, 1.30), P_(s * 66, 0.492, 0.98), P_(s * 72, 0.500, 0.40), P_(s * 80, 0.495, -0.16)], 6, 0.0068, 31 + s)
        loom([P_(s * 118, 0.465, 1.30), P_(s * 114, 0.492, 0.96), P_(s * 108, 0.500, 0.30), P_(s * 100, 0.495, -0.16)], 5, 0.0068, 33 + s)
        loom([P_(s * 90, 0.500, -0.70), P_(s * 84, 0.500, -1.10), P_(s * 70, 0.480, -1.70)], 5, 0.0065, 35 + s)
        hose([P_(s * 20, 0.44, 1.10), P_(s * 18, 0.500, 0.90), P_(s * 16, 0.505, 0.0), P_(s * 20, 0.44, -0.42)], 0.020, 'copper')
        hose([P_(s * 162, 0.44, 1.10), P_(s * 163, 0.505, 0.85), P_(s * 164, 0.505, -0.1), P_(s * 160, 0.44, -0.46)], 0.020)
        pipe([P_(s * 112, 0.47, -1.02), P_(s * 114, 0.488, -1.40), P_(s * 114, 0.480, -2.50)], 0.014, 'steel', 'polished', ((1, 0.4),))
    for a in (0, 180):
        for z in (2.70, 1.88):
            board(0.17, 0.40, S_(a) @ T(0, 0.432, z), 110 + a + int(z * 10), 0.036)
            stand(S_(a) @ T(0, 0.432, z), 0.046 if z > 2 else 0.076, ((-0.04, 0.07), (0.04, 0.07)))
        loom([P_(a + 8, 0.455, 1.66), P_(a + 10, 0.480, 1.30), P_(a + 9, 0.470, 0.98)], 5, 0.0068, 113 + a)
    for s in SIDES:
        cooler(0.13, 0.045, 0.36, 10, S_(s * 60) @ T(0, 0.420, -0.84), 'copper', 'burnt', 2)
        cooler(0.13, 0.045, 0.36, 10, S_(s * 122) @ T(0, 0.420, -0.84), 'steel', 'titan', 2)
    for o in list(bpy.data.objects):
        o.data.transform(SLIM)


@part
def stiletto_nase():
    """upper half of the bow, toothed towards the flaps"""
    sheet(STILETTO, (-89.2, 89.2), (saw(1.70, 0.24, 4), 3.80), 'hull', th=0.012, grid=(8, 4), rim=0.030, bev=0.0035)
    for s in SIDES:
        ply(STILETTO, side(s, 40, 78), (2.36, 3.18), 'hull2', th=0.006)
        locks(STILETTO, [(s * a, z) for a in (20, 60, 82) for z in (2.10, 3.66)], 0, 0.012)


@part
def stiletto_kinn():
    sheet(STILETTO, (90.8, 269.2), (saw(1.70, 0.24, 4), 3.80), 'hull2', th=0.012, grid=(8, 4), rim=0.030, bev=0.0035)
    gill(STILETTO, 180, 2.86, 0.26, 0.60, 9)
    for s in SIDES:
        locks(STILETTO, [(180 + s * a, z) for a in (20, 60, 82) for z in (2.10, 3.66)], 0, 0.012)


@part
def stiletto_ruecken():
    """narrow back between the upper flaps"""
    sheet(STILETTO, (-9.5, 9.5), (-1.06, 1.64), 'hull2', th=0.012, grid=(2, 6), rim=0.028, bev=0.0035)
    gill(STILETTO, 0, 0.70, 0.11, 0.80, 12)


@part
def stiletto_kiel():
    sheet(STILETTO, (170.5, 189.5), (-1.06, 1.64), 'hull2', th=0.012, grid=(2, 6), rim=0.028, bev=0.0035)


@both
def stiletto_flanke(s):
    """chine of the flank, one long sharp edge"""
    sheet(STILETTO, side(s, 57.5, 122.5), (saw(-1.84, 0.16, 2), 1.62), 'hull', th=0.012, grid=(4, 6), rim=0.028, bev=0.003)
    ply(STILETTO, side(s, 63, 86), (-1.30, -0.20), 'hull2', th=0.006)
    ply(STILETTO, side(s, 94, 117), (-0.60, 0.90), 'steel', 'graphite', 0.005)
    locks(STILETTO, [(s * a, z) for a in (61, 119) for z in (-1.42, -0.3, 0.6, 1.45)], 0, 0.011)


@part
def stiletto_heck():
    """upper stern"""
    sheet(STILETTO, (-57, 57), (saw(-3.40, 0.20, 3), saw(-1.36, 0.24, 3)), 'hull', th=0.012, grid=(6, 4), rim=0.028, bev=0.0035)
    for s in SIDES:
        gill(STILETTO, s * 44, -2.30, 0.17, 0.62, 9)


@part
def stiletto_heckboden():
    sheet(STILETTO, (123, 237), (saw(-3.40, 0.20, 3), saw(-1.36, 0.24, 3)), 'hull2', th=0.012, grid=(6, 4), rim=0.028, bev=0.0035)
    gill(STILETTO, 180, -2.30, 0.22, 0.60, 9)


@both
def stiletto_klappe(s):
    """upper brake flap over a ridge, two teeth at its end"""
    def f():
        a = side(s, 10.5, 56.5)
        sheet(STILETTO, a, (saw(-1.08, 0.26, 2), 1.60), 'hull', th=0.012, grid=(4, 5), rim=0.028, bev=0.0035)
        ply(STILETTO, side(s, 35, 52), (0.10, 1.20), 'hull2', th=0.006)
        ply(STILETTO, side(s, 13, 26), (-0.36, 0.66), 'hull2', th=0.006)
        stiff(STILETTO, a, (-0.84, 1.60), 3, 5, 0.012, 0.030)
    hinged(STILETTO, s * 30, 1.60, f, 0.34, ((0, -0.072, -0.92),), 5, 'stiletto_klappe')


@both
def stiletto_unterklappe(s):
    """lower brake flap, hinged behind: it opens into the wind like a scoop"""
    def f():
        a = side(s, 123.5, 169.5)
        sheet(STILETTO, a, (-1.06, saw(1.36, 0.24, 2)), 'hull2', th=0.012, grid=(4, 5), rim=0.028, bev=0.0035)
        ply(STILETTO, side(s, 128, 145), (-0.60, 0.70), 'hull', th=0.006)
        stiff(STILETTO, a, (-1.06, 1.36), 3, 5, 0.012, 0.030)
    hinged(STILETTO, s * 150, -1.06, f, 0.34, ((0, -0.072, 0.92),), 5, 'stiletto_unterklappe')


@both
def stiletto_lenk(s):
    """the chine goes on as a steering flap"""
    def f():
        a = side(s, 59, 121)
        sheet(STILETTO, a, (saw(-2.98, 0.18, 2), -1.94), 'hull2', th=0.012, grid=(4, 3), rim=0.026, bev=0.003)
        stiff(STILETTO, a, (-2.80, -1.94), 2, 3, 0.012, 0.026)
    hinged(STILETTO, s * 90, -1.94, f, 0.36, ((0, -0.062, -0.44),), 5, 'stiletto_lenk')


@part
def stiletto_ruder():
    paddle(0.40, 0.42, 0.20, 0.018, 'hull2', 0.16, 0)


# ================================================================ Starling F-2: smooth
STARLING = Skin((-4.25, 0.560, 0.560, 0.560, 2.0), (-3.4, 0.622, 0.620, 0.620, 2.0), (-1.8, 0.724, 0.720, 0.720, 2.0), (0.0, 0.785, 0.776, 0.776, 2.05), (1.6, 0.790, 0.786, 0.786, 2.1), (3.0, 0.724, 0.732, 0.732, 2.15), (4.02, 0.622, 0.646, 0.646, 2.2))
E_AT = (0, 45, 90, 135, 180, 225, 270, 315)


@part
def starling_kern():
    """Short compressor, a burner whose ten cans turn the air round on the spot, a bare turbine, a jet pipe in a wound cooler. Three frames."""
    c = by(18, 40, 68)
    put(lathe([(0.500, 3.36), (0.500, 3.92), (0.510, 4.08), (0.534, 4.165), (0.564, 4.185), (0.594, 4.150), (0.612, 4.04), (0.612, 3.90), (0.576, 3.36)], c, None, True), 'steel', 'polished', 0.003 if Q else 0)
    for z, r in ((3.45, 0.596), (3.76, 0.612)):   # case of the fan: two hoops, pads and a line between them
        ring(0.57, r, z - 0.012, z + 0.012, 'steel', 'graphite', c, 0.003)
    put(hoop(0.602, 0.010, T(0, 0, 3.655), c, by(4, 7, 10)), 'copper', 'own')
    for i in range(by(6, 12, 12)):
        a = i * 360 / by(6, 12, 12) + 15
        put(box(0.070, 0.024, 0.150 if i % 3 else 0.210, S_(a) @ T(0, 0.596, 3.585)), 'steel' if i % 3 else 'dark', 'burnt' if i % 2 else 'graphite', 0.003 if Q else 0)
        put(rod(0.010, 0.030, S_(a + 9) @ T(0, 0.602, 3.655) @ TOY, 8), 'copper', 'brass')
    comb(0.600, 0.626, 3.80, 3.88, 40, 0, t=0.006, alloy='titan')
    bolted(0.40, 0.630, 3.31, 0.046, 28, 'steel', 'titan', None, c)
    put(lathe([(0, 3.29), (0.470, 3.29), (0.492, 3.10), (0.468, 2.70), (0.432, 2.30), (0.410, 1.92), (0, 1.92)], c), 'steel', 'titan')
    for i, (z, r) in enumerate(((3.04, 0.488), (2.78, 0.473), (2.52, 0.452), (2.26, 0.428))):
        ring(r - 0.02, r + 0.024, z - 0.012, z + 0.012, 'steel', 'burnt' if i == 1 else 'graphite', c, 0.003)
        comb(r + 0.006, r + 0.060, z - 0.056, z - 0.034, 26, 0, t=0.011, key='steel', alloy='polished' if i % 2 else 'titan')
    bolted(0.36, 0.700, 1.86, 0.046, 28, 'steel', 'titan', None, c)
    put(lathe([(0, 1.83), (0.400, 1.83), (0.500, 1.70), (0.548, 1.50), (0.556, 0.90), (0.556, 0.34), (0.525, 0.10), (0.450, -0.06), (0, -0.06)], c), 'steel', 'burnt')
    for z in (1.36, 0.86, 0.36):
        ring(0.53, 0.578, z - 0.013, z + 0.013, 'steel', 'graphite', c, 0.003)
    n = by(5, 10, 10)
    for i in range(n):
        a = (i + 0.5) / n * 360
        way_ = way([P_(a, 0.44, -0.10), P_(a, 0.655, -0.19), P_(a, 0.662, 0.20), P_(a, 0.655, 1.26), P_(a, 0.49, 1.60)], 0.17, by(2, 5, 8))
        q, L = paces(way_, by(0.30, 0.075, 0.045))
        put(snake(q, lambda t: 0.060 + 0.026 * sin(math.pi * min(1, max(0, t))) ** 0.6, by(6, 12, 18)), 'steel', 'titan' if i % 2 else 'burnt')
        for z in (0.12, 0.96):
            band(P_(a, 0.661, z), (0, 0, 1), 0.087, 0.026, 'steel', 'graphite')
        put(rod(0.014, 0.060, S_(a) @ T(0, 0.752, 0.70) @ TOY, by(4, 8, 12)), 'copper', 'brass')
        pipe([P_(a, 0.770, 0.70), P_(a + 7, 0.758, 0.78), P_(a + 18, 0.700, 0.80)], 0.0135, 'copper', 'own', (), 0.04)
    put(hoop(0.700, 0.014, T(0, 0, 0.80), c, by(4, 7, 10)), 'copper', 'own')
    bolted(0.36, 0.690, -0.44, 0.046, 28, 'steel', 'titan', None, c)
    put(lathe([(0, -0.47), (0.520, -0.47), (0.548, -0.62), (0.534, -1.16), (0.560, -1.36), (0, -1.36)], c), 'steel', 'own')
    for z in (-0.70, -0.92, -1.14):
        ring(0.51, 0.572, z - 0.013, z + 0.013, 'steel', 'titan', c, 0.003)
    for i in range(by(0, 18, 18)):
        put(box(0.030, 0.034, 0.120, S_(i * 20 + 6) @ T(0, 0.560, -0.81)), 'copper', 'burnt')
    bolted(0.42, 0.676, -1.44, 0.046, 28, 'steel', 'titan', None, c)
    put(lathe([(0, -1.46), (0.505, -1.46), (0.526, -1.66), (0.520, -2.80), (0.506, -3.60), (0.500, -4.16), (0, -4.16)], c), 'steel', 'burnt')
    for k in range(3):   # cooler wound round the pipe
        path = [P_(120 * k + 620 * t, 0.543 - 0.014 * t, -1.72 - 1.74 * t) for t in (i / by(26, 90, 150) for i in range(by(27, 91, 151)))]
        put(snake(path, lambda t: 0.017, by(4, 6, 9)), 'copper' if k else 'steel', 'own' if k else 'polished')
    for z in (-3.56, -3.94):
        ring(0.48, 0.542, z - 0.016, z + 0.016, 'steel', 'graphite', c, 0.003)
    for z in (3.82, 3.31, 1.86, -0.44, -1.44):
        posts(STARLING, E_AT, z, 0.60 if z > 3.6 else 0.62, 0.040)
    posts(STARLING, E_AT[1::2], -3.52, 0.53, 0.040)


@part
def starling_technik():
    for s in SIDES:
        board(0.20, 0.34, S_(s * 90) @ T(0, 0.585, 2.58), 41 + s, 0.044)
        unit(0.16, 0.074, 0.26, S_(s * 52) @ T(0, 0.560, 2.60), 5)
        junction(S_(s * 128) @ T(0, 0.520, 2.56), 0.13, 0.060, 0.18)
        stand(S_(s * 90) @ T(0, 0.585, 2.58), 0.115, ((-0.05, -0.06), (0.05, -0.06)))
        stand(S_(s * 52) @ T(0, 0.523, 2.60), 0.052, ((0, -0.08),))
        stand(S_(s * 128) @ T(0, 0.520, 2.56), 0.050, ((0, -0.04),))
        loom([P_(s * 86, 0.60, 2.36), P_(s * 84, 0.655, 2.02), P_(s * 81, 0.700, 1.66), P_(s * 81, 0.690, 1.20), P_(s * 81, 0.664, 0.30), P_(s * 78, 0.66, -0.36)], 7, 0.0072, 43 + s)
        loom([P_(s * 126, 0.57, 2.42), P_(s * 124, 0.655, 2.04), P_(s * 126, 0.700, 1.62), P_(s * 126, 0.660, 0.40), P_(s * 126, 0.66, -0.36)], 6, 0.0072, 46 + s)
        loom([P_(s * 78, 0.66, -0.468), P_(s * 74, 0.640, -0.80), P_(s * 72, 0.65, -1.38)], 6, 0.0070, 48 + s)
        hose([P_(s * 24, 0.46, 2.96), P_(s * 26, 0.590, 2.60), P_(s * 30, 0.620, 2.10), P_(s * 27, 0.600, 1.78), P_(s * 27, 0.560, 1.60)], 0.026)
        hose([P_(s * 152, 0.62, -0.50), P_(s * 150, 0.632, -0.86), P_(s * 148, 0.61, -1.38)], 0.026, 'copper', 'own')
        valve(S_(s * 158) @ T(0, 0.560, 2.30), 0.026)
        unit(0.15, 0.070, 0.22, S_(s * 60) @ T(0, 0.600, -0.96), 5)
    for a in (12, 180, 348):
        board(0.21, 0.36, S_(a) @ T(0, 0.565 if a == 180 else 0.555, 2.72), 90 + a, 0.044)
        stand(S_(a) @ T(0, 0.555, 2.72), 0.064, ((-0.06, 0.06), (0.06, 0.06)))
        loom([P_(a + 9, 0.585, 2.52), P_(a + 13, 0.655, 2.14), P_(a + 14, 0.690, 1.92)], 6, 0.0072, 91 + a)
    for a in (110, 250, 180):   # beside the turbine
        cooler(0.20, 0.060, 0.40, 10, S_(a) @ T(0, 0.578, -0.92), 'copper', 'burnt', 2)


def wave(z, d, k=1.0):
    return lambda u: z + d * cos(TAU * u * k)


@both
def starling_bug(s):
    """half shell of the bow; the joint towards the feathers swings"""
    sheet(STARLING, side(s, 1.2, 178.8), (flip(s, wave(1.70, 0.17)), 4.00), 'hull', th=0.011, grid=(8, 6), rim=0.030, bev=0.004)
    ply(STARLING, (flip(s, lambda t: s * (38 + 10 * t)) if s > 0 else (lambda t: -(56 + 4 * t)), (lambda t: 56 + 4 * t) if s > 0 else (lambda t: -(38 + 10 * t))), (2.30, 3.76), 'hull2', th=0.006, grid=(2, 6))
    gill(STARLING, s * 136, 2.80, 0.20, 0.62, 11, tilt=52)
    locks(STARLING, [(s * a, z) for a in (12, 70, 112, 168) for z in (2.10, 3.10, 3.84)], 0, 0.013)


@part
def starling_ruecken():
    """back, a long drop"""
    sheet(STARLING, (lambda t: -(12 + 17 * t), lambda t: 12 + 17 * t), (-2.70, bow(1.36, 0.16)), 'hull', th=0.011, grid=(4, 8), rim=0.028, bev=0.004)
    ply(STARLING, (lambda t: -(3 + 6 * t), lambda t: 3 + 6 * t), (-2.30, 1.10), 'hull2', th=0.007, grid=(2, 8))
    locks(STARLING, [(q, z) for q in (-15, 15) for z in (-1.2, 0.1, 1.2)], 0, 0.012)


@part
def starling_bauch():
    sheet(STARLING, (lambda t: 180 - (16 + 14 * t), lambda t: 180 + (16 + 14 * t)), (-1.86, bow(1.36, 0.16)), 'hull2', th=0.011, grid=(4, 7), rim=0.028, bev=0.004)
    gill(STARLING, 180, 0.50, 0.24, 0.70, 12, tilt=52)


@both
def starling_heck(s):
    """stern shell, pulled in towards the nozzle"""
    sheet(STARLING, side(s, 21, 157), (-3.74, flip(s, bow(-1.60, -0.24))), 'hull', th=0.011, grid=(7, 6), rim=0.030, bev=0.004)
    ply(STARLING, (lambda t: s * 90 - (8 + 7 * t), lambda t: s * 90 + (8 + 7 * t)), (-3.50, -2.06), 'hull2', th=0.006, grid=(3, 5))
    gill(STARLING, s * 46, -2.56, 0.22, 0.60, 10, tilt=52)
    locks(STARLING, [(s * a, z) for a in (28, 150) for z in (-3.5, -2.8, -2.05)], 0, 0.012)


@part
def starling_kragen():
    """collar over the end of the jet pipe"""
    for a0 in (-20, 160):
        sheet(STARLING, (a0 - 36, a0 + 76), (-4.16, -3.79), 'hull2', th=0.011, grid=(6, 2), rim=0.026, bev=0.004, rivets=0.12)


@part
def starling_feder():
    """brake feather: pointed, a quill along its middle, barbs milled into it"""
    w = lambda t: 0.13 + 0.87 * sin(min(1.0, t * 1.75) * HALF)
    A = (lambda t: 90 - 17.4 * w(t), lambda t: 90 + 17.4 * w(t))

    def f():
        sheet(STARLING, A, (-1.40, 1.42), 'hull', th=0.011, grid=(4, 8), rim=0.026, bev=0.0035)
        # the quill: a dark foot riveted to the feather, a narrow ridge on it (polished all over it only mirrored the sky and looked like a strip of paper)
        ply(STARLING, (lambda t: 90 - 2.2 - 1.2 * t, lambda t: 90 + 2.2 + 1.2 * t), (-1.22, 1.30), 'steel', 'graphite', 0.007, grid=(1, 8))
        ply(STARLING, (lambda t: 90 - 0.75 - 0.45 * t, lambda t: 90 + 0.75 + 0.45 * t), (-1.17, 1.27), 'steel', 'titan', 0.021, grid=(1, 8))
        for i in range(by(3, 7, 7)):   # barbs, swept back from the quill
            z = -0.44 + i * 1.62 / (by(3, 7, 7) - 1)
            for q in SIDES:
                ply(STARLING, (94.0, 104.6) if q > 0 else (75.4, 86.0), (flip(q, lambda u: z - 0.010 - 0.17 * u), flip(q, lambda u: z + 0.010 - 0.17 * u)), 'hull', th=0.006, grid=(3, 1), bev=0.002)
        tip = lambda t: 17.4 * w(0.016 + 0.17 * t) - 1.1
        ply(STARLING, (lambda t: 90 - tip(t), lambda t: 90 + tip(t)), (-1.355, -0.875), 'hull2', th=0.005, grid=(3, 3), bev=0.002)
        stiff(STARLING, (75.5, 104.5), (-0.70, 1.42), 2, 5, 0.011, 0.030)
    hinged(STARLING, 90, 1.42, f, 0.36, ((0, -0.074, -1.02),), 5, 'starling_feder')


@part
def starling_lenk():
    """petal on the cheek of the bow, lies on the shell"""
    w = lambda t: 0.30 + 0.70 * sin(min(1.0, t * 1.6) * HALF)

    def f():
        sheet(STARLING, (lambda t: 90 - 17 * w(t), lambda t: 90 + 17 * w(t)), (2.26, 3.12), 'hull2', th=0.012, lift=0.030, grid=(4, 4), rim=0.022, bev=0.004)
        ply(STARLING, (lambda t: 90 - 6 * w(t), lambda t: 90 + 6 * w(t)), (2.44, 2.98), 'hull', th=0.006, lift=0.036, grid=(2, 3))
        stiff(STARLING, (78, 102), (2.40, 3.12), 2, 2, 0.012, 0.012, 0.030)
    hinged(STARLING, 90, 3.12, f, 0.34, (), 5, 'starling_lenk')


@part
def starling_ruder():
    paddle(0.44, 0.40, 0.18, 0.018, 'hull2', 0.20, 0)


# ================================================================ Cicada C-5: scrap
CICADA = Skin((-3.0, 0.560, 0.545, 0.545, 2.0), (-2.3, 0.684, 0.665, 0.665, 2.0), (-1.3, 0.822, 0.812, 0.812, 2.0), (-0.2, 0.850, 0.860, 0.860, 2.0), (0.9, 0.770, 0.790, 0.790, 2.0), (1.55, 0.704, 0.722, 0.722, 2.0), (2.2, 0.730, 0.746, 0.746, 2.1), (2.80, 0.720, 0.736, 0.736, 2.2))
R_AT = (0, 45, 90, 135, 180, 225, 270, 315)


def torn(z, d, seed):
    """border cut by hand: wavy and never straight"""
    rnd = random.Random(seed)
    p = [rnd.uniform(-1, 1) for _ in range(7)]
    return lambda u: z + d * (p[0] * (u - 0.5) * 2 + 0.45 * p[1] * sin(u * 7.1 + p[2] * 3) + 0.25 * p[3] * sin(u * 17 + p[4] * 3))


def round_weld(r, z, seed):
    rnd = random.Random(seed)
    weld([P_(i * 12, r + rnd.uniform(-0.004, 0.004), z + rnd.uniform(-0.006, 0.006)) for i in range(31)], 0.011, 0.020)


@part
def cicada_kern():
    """The front half of a large old compressor, welded with a cone to the hot end of a small one. Five cans, none like the other, angle iron holds it together."""
    c = by(18, 40, 68)
    put(lathe([(0.598, 2.30), (0.598, 2.70), (0.612, 2.84), (0.644, 2.915), (0.678, 2.885), (0.700, 2.78), (0.700, 2.62), (0.656, 2.30)], c, None, True), 'steel', 'iron', 0.003 if Q else 0)
    bolted(0.48, 0.702, 2.26, 0.050, 26, 'steel', 'iron', None, c)
    put(lathe([(0, 2.24), (0.556, 2.24), (0.580, 2.08), (0.586, 1.24), (0.545, 1.04), (0, 1.04)], c), 'steel', 'iron')
    for i, (z, k, al) in enumerate(((2.02, 'steel', 'graphite'), (1.76, 'copper', 'brass'), (1.50, 'steel', 'burnt'), (1.24, 'steel', 'titan'))):
        ring(0.56, 0.618, z - 0.018, z + 0.018, k, al, c, 0.004)
        if i != 2:   # one row of levers was never found
            comb(0.590, 0.655, z - 0.066, z - 0.042, 24, 0, t=0.013, key='steel', alloy='iron' if i else 'polished')
    put(lathe([(0, 1.05), (0.540, 1.05), (0.418, 0.64), (0, 0.64)], c), 'steel', 'own')
    round_weld(0.546, 1.045, 1)
    round_weld(0.420, 0.640, 2)
    for a in (20, 110, 200, 290):
        put(box(0.012, 0.13, 0.36, S_(a) @ T(0, 0.525, 0.84) @ R('X', rad(16))), 'steel', 'iron', 0.002 if Q else 0)
    put(lathe([(0, 0.65), (0.410, 0.65), (0.416, 0.36), (0.398, -0.36), (0, -0.36)], c), 'steel', 'titan')
    for i, (a, r, l, k, al) in enumerate(((12, 0.115, 0.92, 'steel', 'titan'), (84, 0.095, 0.80, 'copper', 'burnt'), (150, 0.125, 0.96, 'steel', 'iron'), (222, 0.100, 0.84, 'steel', 'burnt'), (296, 0.110, 0.90, 'copper', 'brass'))):
        m = S_(a) @ T(0, 0.545, 0.10)
        put(lathe([(0, -l / 2), (r * 0.45, -l / 2), (r, -l * 0.34), (r, l * 0.30), (r * 0.55, l / 2), (0, l / 2)], by(8, 16, 24), m), k, al)
        for z in (-0.20, 0.06, 0.24)[:2 + i % 2]:
            band((m @ Vector((0, 0, z * l))), (0, 0, 1), r, 0.034, 'steel', ('graphite', 'polished')[i % 2])
        hose([P_(a, 0.545, 0.10 + l / 2), P_(a + 4, 0.575, 0.74), P_(a + 10, 0.60, 0.98), P_(a + 12, 0.585, 1.16)], 0.036 - 0.004 * (i % 3), ('dark', 'hull2', 'copper')[i % 3], 'own')
        pipe([P_(a, 0.545, 0.10 - l / 2), P_(a - 3, 0.560, -0.44), P_(a - 6, 0.50, -0.56)], 0.034, 'steel', 'burnt', (), 0.07)
    for a in (45, 135, 225, 315):   # angle iron, cut to length by eye
        z0, z1 = -1.62 - 0.07 * (a % 4), 2.22 - 0.05 * (a % 3)
        put(box(0.056, 0.010, z1 - z0, S_(a) @ T(0, 0.690, (z0 + z1) / 2)), 'steel', 'iron', 0.002 if Q else 0)
        put(box(0.010, 0.056, z1 - z0, S_(a) @ T(0.023, 0.664, (z0 + z1) / 2)), 'steel', 'iron', 0.002 if Q else 0)
        for z in (1.90, 0.90, -0.46, -1.44) if Q else ():
            bolt(S_(a) @ T(-0.010, 0.695, z) @ TOY, 0.014, 0.012, 'chrome' if (a + int(z * 10)) % 3 else 'steel', 'polished')
    for z, al in ((0.92, 'iron'), (-0.46, 'graphite'), (-1.44, 'iron')):
        ring(0.560 if z > 0 else 0.46, 0.700, z - 0.016, z + 0.016, 'steel', al, c, 0.003)
    for s in SIDES:   # seat of the blade wing
        put(box(0.090, 0.110, 1.56, T(s * 0.700, 0.02, 0.30)), 'steel', 'iron', 0.006 if Q else 0)   # (as long as the root of the wing)
        for z in (0.92, 0.24, -0.40):
            put(box(0.160, 0.060, 0.070, T(s * 0.640, 0.02, z)), 'steel', 'graphite', 0.004 if Q else 0)
    put(lathe([(0, -0.48), (0.500, -0.48), (0.545, -0.64), (0.530, -1.18), (0.560, -1.40), (0, -1.40)], c), 'steel', 'burnt')
    for z in (-0.70, -0.94, -1.20):
        ring(0.50, 0.572, z - 0.014, z + 0.014, 'steel', 'iron' if z > -0.9 else 'titan', c, 0.003)
    put(lathe([(0, -1.46), (0.500, -1.46)] + ribbed(0.512, -1.54, -2.30, by(4, 9, 9), 0.018) + [(0.500, -2.36), (0.470, -2.94), (0, -2.94)], c), 'steel', 'own')
    round_weld(0.503, -1.500, 3)
    for z, al in ((-1.92, 'graphite'), (-2.44, 'polished'), (-2.80, 'iron')):
        ring(0.45, 0.532, z - 0.020, z + 0.020, 'steel', al, c, 0.003)
    q, _ = paces(way([P_(170, 0.60, 1.44), P_(176, 0.690, 1.20), P_(184, 0.700, 0.40), P_(186, 0.690, -0.60), P_(180, 0.56, -1.06)], 0.18, by(2, 5, 8)), by(0.26, 0.06, 0.04))
    put(snake(q, lambda t: 0.066, by(6, 12, 18)), 'steel', 'titan')
    for z in (2.52, 1.24, 0.92, -0.46, -1.44):
        posts(CICADA, R_AT, z, 0.66, 0.042)
    posts(CICADA, R_AT, -2.44, 0.52, 0.042)


@part
def cicada_technik():
    """Wiring laid by hand: looms hang through, boxes of three makers"""
    for s in SIDES:
        board(0.22, 0.30, S_(s * 66) @ T(0, 0.640, 1.72), 61 + s, 0.048)
        unit(0.17, 0.080, 0.24, S_(s * 112) @ T(0, 0.640, 1.66), 4, 'hull2', 'own')
        junction(S_(s * 100) @ T(0, 0.600, -0.92), 0.14, 0.066, 0.18)
        loom([P_(s * 66, 0.66, 1.54), P_(s * 70, 0.720, 1.22), P_(s * 78, 0.735, 0.86), P_(s * 72, 0.760, 0.20), P_(s * 78, 0.740, -0.42), P_(s * 92, 0.66, -0.80)], 7, 0.0082, 63 + s, 0.09)
        loom([P_(s * 112, 0.68, 1.50), P_(s * 106, 0.728, 1.20), P_(s * 108, 0.742, 0.60), P_(s * 112, 0.760, -0.10), P_(s * 106, 0.70, -0.78)], 6, 0.0080, 67 + s, 0.09)
        loom([P_(s * 98, 0.66, -1.04), P_(s * 88, 0.655, -1.30), P_(s * 70, 0.66, -1.62), P_(s * 58, 0.56, -2.02)], 5, 0.0078, 71 + s, 0.08)
        hose([P_(s * 30, 0.60, 1.96), P_(s * 34, 0.700, 1.60), P_(s * 28, 0.720, 1.10), P_(s * 34, 0.735, 0.70), P_(s * 30, 0.66, 0.44)], 0.028, 'hull2' if s > 0 else 'dark')
    valve(S_(80) @ T(0, 0.500, -2.12), 0.026)
    unit(0.18, 0.070, 0.22, S_(262) @ T(0, 0.548, -2.10), 6, 'copper', 'burnt')
    hose([P_(80, 0.500, -2.03), P_(84, 0.610, -1.74), P_(96, 0.66, -1.46), P_(100, 0.62, -1.10)], 0.026)
    for a, w in ((24, 0.24), (188, 0.26), (322, 0.22)):
        board(w, 0.34, S_(a) @ T(0, 0.640, 1.74), 100 + a, 0.048)
        loom([P_(a + 9, 0.66, 1.54), P_(a + 15, 0.72, 1.20), P_(a + 12, 0.715, 0.96)], 6, 0.0080, 101 + a, 0.08)
    cooler(0.24, 0.080, 0.42, 10, S_(150) @ T(0, 0.572, -0.94), 'copper', 'brass', 2)
    cooler(0.20, 0.070, 0.36, 8, S_(214) @ T(0, 0.572, -0.92), 'steel', 'iron', 2)


def scrap(a, z, key, alloy='own', lift=0.0, th=0.016, seed=0, grid=(5, 4), rivets=0.15, rim=0.026):
    """a sheet that was once something else: crooked borders, half of its rivets"""
    z0, z1 = z if isinstance(z, tuple) else (z, z)
    sheet(CICADA, a, (torn(z0, 0.050, seed), torn(z1, 0.040, seed + 1)), key, alloy, th, lift, grid, rim, 0.004, 0)
    rnd = random.Random(seed * 7 + 5)
    n = max(3, round(rad(a[1] - a[0]) * 0.75 / rivets))
    for zz in (z0 + 0.10, z1 - 0.10):
        for i in range(n + 1):
            if rnd.random() < 0.78:
                stud(CICADA.frame(a[0] + 2.4 + (a[1] - a[0] - 4.8) * i / n, zz + rnd.uniform(-0.012, 0.012), lift), 0.0095)


def patch(a, z, key, alloy='own', lift=0.0, seed=0):
    """riveted or welded on top of a hole"""
    ply(CICADA, a, (torn(z[0], 0.016, seed), torn(z[1], 0.016, seed + 3)), key, alloy, 0.008, lift + 0.010, (3, 3))
    if seed % 2:
        weld([CICADA.p(a[0] + (a[1] - a[0]) * i / 8, z[1] + 0.004, lift + 0.010) for i in range(9)] + [CICADA.p(a[1], z[1] + (z[0] - z[1]) * i / 6, lift + 0.010) for i in range(1, 7)], 0.008, 0.018)
    else:
        for x in (0.10, 0.5, 0.90):
            for y in (0.12, 0.88):
                stud(CICADA.frame(a[0] + (a[1] - a[0]) * x, z[0] + (z[1] - z[0]) * y, lift + 0.010), 0.0085)


@part
def cicada_bug():
    """largest sheet of the bow, still in its first paint"""
    scrap((-22, 84), (1.32, 2.76), 'hull', seed=1, grid=(6, 5))
    patch((36, 66), (2.02, 2.46), 'steel', 'iron', 0, 3)
    patch((-12, 8), (1.60, 1.92), 'hull2', 'own', 0, 4)


@part
def cicada_bugflicken():
    scrap((80, 196), (1.42, 2.72), 'hull2', lift=0.018, seed=11, grid=(6, 5))
    patch((112, 150), (1.74, 2.20), 'hull', 'own', 0.018, 13)
    gill(CICADA, 172, 2.10, 0.26, 0.60, 7, 0.018)


@part
def cicada_bugblech():
    """raw plate off a freighter"""
    scrap((199, 334), (1.36, 2.70), 'steel', 'iron', seed=21, grid=(6, 5))
    patch((228, 262), (1.96, 2.42), 'hull', 'own', 0, 23)
    patch((284, 313), (1.47, 1.98), 'hull2', 'own', 0, 24)   # (the name is painted here)
    patch((277, 295), (2.24, 2.49), 'hull', 'own', 0, 28)
    patch((316, 331), (2.02, 2.34), 'copper', 'burnt', 0, 26)
    for a in (260, 266, 272):
        ply(CICADA, (a - 1.4, a + 1.4), (1.52, 2.58), 'steel', 'graphite', 0.012, grid=(1, 4))


@part
def cicada_bauch():
    scrap((169, 191), (-1.24, 1.14), 'steel', 'titan', seed=31, grid=(2, 6))
    patch((172, 187), (-0.30, 0.24), 'hull2', 'own', 0, 33)


@part
def cicada_heck():
    """stern, two sheets that overlap"""
    scrap((-84, 98), (-2.66, -1.54), 'hull', seed=41, grid=(8, 4))
    patch((18, 52), (-2.40, -1.92), 'steel', 'iron', 0, 43)
    gill(CICADA, -32, -2.10, 0.26, 0.52, 6)


@part
def cicada_heckflicken():
    scrap((94, 280), (-2.58, -1.50), 'steel', 'iron', lift=0.018, seed=51, grid=(8, 4))
    patch((120, 158), (-2.30, -1.84), 'hull2', 'own', 0.018, 53)
    patch((206, 250), (-2.36, -1.80), 'hull', 'own', 0.018, 54)


@part
def cicada_ring():
    """hoop of three different strips at the end of the pipe"""
    for i, (a0, a1, k, al) in enumerate(((4, 122, 'hull2', 'own'), (126, 236, 'copper', 'burnt'), (240, 360, 'steel', 'titan'))):
        sheet(CICADA, (a0, a1), (-2.94, -2.70), k, al, 0.012, 0.004 * i, (5, 1), 0.024, 0.003, 0.11)


@both
def cicada_decke(s):
    """wing case, round behind, a brake flap; the left one has been mended"""
    def f():
        a = side(s, 4.5, 74)
        z0 = lambda u: -1.42 + 0.86 * (1 - math.sqrt(max(0.0, 1 - abs(2 * u - 1) ** 2.3)))
        sheet(CICADA, a, (z0, 0.98), 'hull', th=0.018, grid=(6, 6), rim=0.034, bev=0.005, rivets=0)
        ply(CICADA, side(s, 34, 41), (-1.10, 0.80), 'hull2', th=0.012, grid=(1, 6), rivets=0.22)
        if s > 0:
            patch((48, 68), (-0.36, 0.22), 'steel', 'iron', 0, 63)
        else:
            patch((-30, -10), (0.06, 0.60), 'hull2', 'own', 0, 65)
            patch((-68, -46), (-0.80, -0.36), 'copper', 'burnt', 0, 66)
        stiff(CICADA, a, (-0.70, 0.98), 4, 4, 0.018, 0.042)
    hinged(CICADA, s * 39, 0.98, f, 0.50, ((0, -0.092, -0.98),), 5, 'cicada_decke')


@both
def cicada_unterdecke(s):
    def f():
        a = side(s, 121, 166)
        z0 = lambda u: -1.20 + 0.52 * (1 - math.sqrt(max(0.0, 1 - abs(2 * u - 1) ** 2.3)))
        sheet(CICADA, a, (z0, 1.10), 'hull2' if s > 0 else 'hull', th=0.018, grid=(4, 5), rim=0.032, bev=0.005)
        patch(side(s, 130, 154), (0.02, 0.54), 'steel', 'titan' if s > 0 else 'iron', 0, 73 if s > 0 else 74)
        stiff(CICADA, a, (-0.74, 1.10), 3, 4, 0.018, 0.038)
    hinged(CICADA, s * 143.5, 1.10, f, 0.40, ((0, -0.086, -0.86),), 5, 'cicada_unterdecke')


@both
def cicada_lenk(s):
    """steering flap: a drilled plate from a gangway"""
    def f():
        a = side(s, 79, 115)
        sheet(CICADA, a, (-1.42, -0.62), 'hull2' if s > 0 else 'hull', th=0.014, grid=(3, 3), rim=0.028, bev=0.003)
        for i in range(3):
            for j in range(4) if Q else ():
                put(rod(0.026, 0.006, CICADA.frame(s * (86 + 11 * i), -1.24 + 0.17 * j, 0.002) @ TOY, by(6, 10, 16)), 'dark', 'graphite')
        ply(CICADA, a, (-0.80, -0.68), 'steel', 'iron', th=0.008, grid=(3, 1), rivets=0.09)
        ply(CICADA, side(s, 80, 114), (-1.40, -1.33), 'hull2' if s > 0 else 'hull', th=0.008, grid=(3, 1))
        stiff(CICADA, a, (-1.42, -0.62), 2, 3, 0.014, 0.030)
    hinged(CICADA, s * 97, -0.62, f, 0.42, ((0, -0.070, -0.40),), 5, 'cicada_lenk')


@part
def cicada_ruder():
    paddle(0.46, 0.40, 0.30, 0.020, 'hull2', 0.06, 0)
    put(box(0.20, 0.052, 0.13, T(0.20, 0, -0.14) @ R('Y', 0.2)), 'steel', 'iron', 0.002 if Q else 0)


# triangles of the coarse step for a Gegner below „Ultra"
B_FAR = {n: 1700 if n.endswith('_kern') else 280 if n.endswith('_technik') else 40 if '_ruder' in n else 90 for n in B_PARTS}
