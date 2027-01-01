# Large flaps, one idea per racer (plan step 3ZZE, issue 53, 01.01.2027: larger, made for their pod, no two alike), and the sheets of the full cover a
# player can have bolted on („Vollverkleidung“, variant 4 of a slot, podTrim.ts). All designs are our own, every one follows from the machine under it:
#
#   Nautil    hood over two of the nine cans, a dome over either of them, a copper reflector inside
#   Helix     blade laid askew like the coolant round the tube, a cooling loop on its back
#   Kestrel   armour of three scales, each of them ends in a point
#   Aurora    wing of two elements, the air goes through the gap between them
#   Boreas    one great door per flank, louvred, the radiator sits on its inside
#   Stiletto  flat wedge with teeth along its free side
#
# Runs in the namespace of triebwerk.py, after all the other scripts: what it defines replaces the older flap of the same name.


class Wulst(Skin):
    """round skin with domes along it: (middle in degrees, half its width, height)"""

    def __init__(self, humps, *st):
        self.humps, self.st = humps, st

    def r(self, a, z):
        q = super().r(a, z)
        for m, h, up in self.humps:
            d = abs((a - m + 180) % 360 - 180)
            if d < h:
                q += up * cos(d / h * HALF) ** 2
        return q


def rund(*st):
    """round skin: stations (z, radius)"""
    return Skin(*((z, r, r, r, 2.0) for z, r in st))


def wellen(z, d, n):
    """border of `n` round lobes, `d` deep"""
    return lambda u: z + d * (1 - abs(sin(u * n * math.pi)))


def spitz(z, d):
    """border that comes to a point in its middle"""
    return lambda u: z + d * abs(2 * u - 1)


def eck(z, d, flat=0.60):
    """straight border with its two corners cut off, `d` deep (negative in front)"""
    return lambda u: z + d * max(0.0, abs(2 * u - 1) - flat) / (1 - flat)


def mirrored(w):
    return lambda t: -w(t), w


# ================================================================ Nautil IX: hoods over two cans each
HAUBE = Wulst(((-20, 17, 0.036), (20, 17, 0.036)), *((z, r, r, r, 2.0) for z, r in ((-1.12, 1.012), (0.0, 1.052), (0.60, 1.080), (1.12, 1.102))))


def haube(l, half, eyes, name):
    rear = 1.10 - l
    w = lambda t: half - 8.0 * max(0.0, (t - 0.72) / 0.28) ** 2 - 5.0 * max(0.0, (0.30 - t) / 0.30) ** 2

    def f():
        sheet(HAUBE, mirrored(w), (wellen(rear, 0.20, 2), bow(0.96, 0.14)), 'hull', th=0.016, grid=(8, 5), rim=0.034, bev=0.005, rivets=0.17, size=0.008)
        for s in SIDES:
            ply(HAUBE, side(s, 12.5, 27.5), (rear + 0.36, 0.50), 'hull2', th=0.010, grid=(2, 4), rivets=0.16)
            gill(HAUBE, s * 20, 0.735, 0.24, 0.26, by(4, 7, 7), 0.004)
            ply(HAUBE, side(s, 10.5, 29.5), (lambda u: rear + 0.030 + 0.085 * (2 * u - 1) ** 2, rear + 0.19), 'steel', 'titan', 0.007, grid=(by(2, 3, 3), 1))
            sheet(HAUBE, side(s, 9, 31), (rear + 0.30, 0.80), 'copper', 'burnt', th=0.005, lift=-0.040, grid=(3, 4), rim=0, bev=0)   # throws the heat of the can back
        ply(HAUBE, (-3.4, 3.4), (rear + 0.27, 1.02), 'steel', 'graphite', 0.018, grid=(2, 5), rivets=0.20)
        stiff(HAUBE, (-half * 0.92, half * 0.92), (rear + 0.18, 1.0), 3, 5, 0.016, 0.030)
    hinged(HAUBE, 0, 1.10, f, 0.52, eyes, 5, name)


def nautil_kammer1():
    """Hood on the back."""
    haube(2.14, 39, ((-0.204, -0.105, -0.81), (0.204, -0.105, -0.81)), 'nautil_kammer1')


def nautil_kammer2():
    """Hood on the outer flank."""
    haube(1.98, 36.5, ((0, -0.105, -0.81),), 'nautil_kammer2')


def nautil_kammer3():
    """Hood on the inner flank, it ends before the coupling."""
    haube(1.58, 36.5, ((0, -0.105, -0.74),), 'nautil_kammer3')


# ================================================================ Helix Q-7: blades laid askew
BLATT = rund((-1.75, 1.020), (0.05, 1.042))


def helix_blatt():
    """Blade that leans the way the coolant winds: six slots cut along it, fences on its tip, a loop of the coolant on its back."""
    c = lambda t: 11.0 * (1 - t)
    lean = R('Y', math.atan2(rad(11.0) * 1.03, 1.6))

    def f():
        cut = [box(0.062, 0.4, 0.36, BLATT.frame(c((z + 1.6) / 1.6) + q, z) @ lean) for z in (-0.44, -0.98) for q in (-11.5, 0, 11.5)]
        sheet(BLATT, (lambda t: c(t) - 27.5 * (0.86 + 0.14 * t), lambda t: c(t) + 27.5 * (0.70 + 0.30 * t)), (lambda u: -1.62 + 0.28 * u, bow(-0.09, 0.09)), 'hull', th=0.016, grid=by((4, 3), (4, 3), (6, 5)), rim=0.030, bev=0.004, rivets=0.24, size=0.008, cut=cut if Q else cut[1:2] + cut[4:5])
        ply(BLATT, (lambda t: c(t) - 27.5 * (0.86 + 0.14 * t) + 1.4, lambda t: c(t) - 27.5 * (0.86 + 0.14 * t) + 6.2), (-1.50, -0.16), 'hull2', th=0.009, grid=(1, by(3, 3, 5)))
        ply(BLATT, (lambda t: c(t) - 20, lambda t: c(t) + 17), (-1.345, -1.265), 'steel', 'graphite', 0.014, grid=(by(2, 3, 5), 1))
        ply(BLATT, (-19, 19), (-0.215, -0.105), 'steel', 'graphite', 0.014, grid=(by(2, 2, 4), 1), rivets=0.16)
        for q in (-15, -4, 7):   # fences keep the air on the tip
            put(box(0.011, 0.060, 0.26, BLATT.frame(c(0.10) + q, -1.440 + 0.010 * (q + 15), 0.030) @ lean, (1, 0.72)), 'steel', 'polished', 0.002 if Q else 0)
        stiff(BLATT, (-20, 21), (-1.30, -0.06), 2, by(2, 4, 4), 0.016, 0.030)
        line = []
        for i, q in enumerate((-17, -6, 5, 16)):
            line += [BLATT.p(c((z + 1.6) / 1.6) + q, z, -0.056) for z in ((-0.24, -1.16) if i % 2 == 0 else (-1.16, -0.24))]
        pipe([BLATT.p(-17, -0.06, -0.050), *line, BLATT.p(16, -0.06, -0.050)], 0.0132, 'copper', 'own', bend=0.05, n=by(5, 6, 10))
    hinged(BLATT, 0, 0.0, f, 0.50, ((0, -0.065, -0.53),), 5, 'helix_blatt')


# ================================================================ Kestrel VX-9: armour of three scales
SCHUPPE = rund((-1.95, 0.935), (0.05, 0.964))


def schuppe(l, half, eyes, name):
    w = lambda t: half * (0.70 + 0.30 * min(1.0, t * 1.9))

    def f():
        sheet(SCHUPPE, mirrored(w), (spitz(-l, 0.24), 0.0), 'hull2', th=0.014, grid=by((4, 3), (4, 3), (6, 5)), rim=0.030, bev=0.004)
        for i, (end, in_) in enumerate(((0.70, 1.6), (0.37, 3.2))):   # each scale lies on the one behind it
            a, lift = half - in_, 0.014 * (i + 1)
            sheet(SCHUPPE, (-a, a), (spitz(-l * end, 0.20), -0.050), 'hull', th=0.014, lift=lift, grid=by((4, 1), (4, 2), (6, 3)), rim=0, bev=0.004, rivets=0.22, size=0.0075)
            ply(SCHUPPE, (-a + 0.8, a - 0.8), (spitz(-l * end + 0.012, 0.19), spitz(-l * end + 0.050, 0.19)), 'steel', 'titan', 0.005, lift + 0.005, grid=(by(2, 4, 6), 1), bev=0)
            if Q:
                gill(SCHUPPE, 0, -l * (0.535 if i == 0 else 0.20), 0.30, 0.15 if i == 0 else 0.17, 4, lift)
            else:
                put(box(0.28, 0.010, 0.14, SCHUPPE.frame(0, -l * (0.535 if i == 0 else 0.20), lift)), 'dark', 'graphite')
        ply(SCHUPPE, (-half + 1.0, half - 1.0), (-0.052, -0.006), 'steel', 'graphite', 0.034, 0.034, grid=(by(2, 2, 4), 1))
        for s in SIDES if Q else ():   # the points of the last scale
            put(box(0.016, 0.014, l * 0.17, SCHUPPE.frame(s * half * 0.34, -l * 0.835, 0.006) @ R('Y', s * 0.16), (0.7, 0.9)), 'steel', 'burnt', 0.002 if Q else 0)
        stiff(SCHUPPE, (-half * 0.80, half * 0.80), (-l * 0.86, -0.04), 2, by(2, 5, 6), 0.014, 0.032)
    hinged(SCHUPPE, 0, 0.0, f, 0.50, eyes, 5, name)


def kestrel_feder1():
    """Long one in the middle of the flank, it lies on its neighbours and opens first."""
    schuppe(1.76, 22.0, ((0, -0.130, -0.73),), 'kestrel_feder1')


def kestrel_feder2():
    schuppe(1.54, 20.5, ((0, -0.130, -0.73),), 'kestrel_feder2')


# ================================================================ Aurora XR-7: wing of two elements
SPALT = rund((-2.45, 1.122), (-1.5, 1.140), (0.05, 1.152))


def aurora_klinge():
    """Main blade and a vane behind it, hung on three arms: open, the air goes through the gap and stays on the vane."""
    w = lambda t: 19.5 - 3.0 * max(0.0, (t - 0.80) / 0.20) ** 2
    v = lambda t: 19.5 - 3.6 * max(0.0, (0.55 - t) / 0.55) ** 2

    def f():
        sheet(SPALT, mirrored(w), (eck(-1.66, 0.05, 0.70), bow(-0.07, 0.07)), 'hull', th=0.015, grid=(5, 5), rim=0.030, bev=0.004, rivets=0.20, size=0.008)
        ply(SPALT, (-17.6, 17.6), (-1.56, -1.18), 'hull2', th=0.007, grid=(4, 2))
        for q in (-9.2, 9.2):
            gill(SPALT, q, -0.64, 0.25, 0.72, by(6, 13, 13), 0.002)
        ply(SPALT, (-1.5, 1.5), (-1.10, -0.16), 'steel', 'graphite', 0.014, grid=(1, 4), rivets=0.18)
        sheet(SPALT, mirrored(v), (eck(-2.34, 0.10, 0.50), -1.60), 'hull2', th=0.014, lift=0.040, grid=(5, 3), rim=0.022, bev=0.005)
        ply(SPALT, (-13.5, 13.5), (-2.31, -2.235), 'steel', 'polished', 0.007, 0.047, grid=(4, 1))
        for q in (-13, 0, 13):   # arms of the vane
            put(box(0.030, 0.052, 0.30, SPALT.frame(q, -1.650, 0.010), (0.6, 0.8)), 'steel', 'graphite', 0.004 if Q else 0)
            put(box(0.044, 0.014, 0.110, SPALT.frame(q, -1.800, 0.046), (0.8, 0.8)), 'steel', 'titan', 0.003 if Q else 0)
        stiff(SPALT, (-16.5, 16.5), (-1.60, -0.05), 2, 6, 0.015, 0.032)
    hinged(SPALT, 0, 0.0, f, 0.50, ((0, -0.075, -0.92),), 5, 'aurora_klinge')


# ================================================================ Boreas B-8: one great door per flank
@both
def boreas_klappe(s):
    """Door over the coolers: louvres outside, a radiator with its two headers on the inside."""
    def f():
        a = side(s, 54.6, 129.4)
        sheet(BOREAS, a, (eck(-0.12, 0.34, 0.66), eck(2.30, -0.20, 0.62)), 'hull', th=0.018, grid=(7, 5), rim=0.040, bev=0.006, rivets=0.18, size=0.009)
        louvre(0.56, 0.96, by(8, 15, 15), BOREAS.frame(s * 92, 1.30, 0.002), 'steel', 'graphite', 38)
        for q in (63.2, 121.0):
            gill(BOREAS, s * q, 1.20, 0.20, 0.70, by(5, 9, 9))
        ply(BOREAS, side(s, 75.5, 108.5), (0.16, 0.66), 'hull2', th=0.012, grid=(3, 2), rivets=0.15)
        ply(BOREAS, side(s, 58.5, 69.5), (0.24, 0.70), 'hull2', th=0.010, grid=(1, 2), rivets=0.15)
        ply(BOREAS, side(s, 114.5, 125.5), (0.24, 0.70), 'hull2', th=0.010, grid=(1, 2), rivets=0.15)
        ply(BOREAS, side(s, 70, 114), (-0.115, -0.020), 'steel', 'graphite', 0.014, grid=(4, 1))
        M = BOREAS.frame(s * 92, 1.10, -0.064) @ R('Z', math.pi)
        cooler(0.60, 0.062, 1.20, by(12, 30, 34), M, 'copper', 'burnt', 2)
        stiff(BOREAS, a, (0.02, 2.16), 4, 5, 0.018, 0.040)
    hinged(BOREAS, s * 92, 2.30, f, 0.62, ((-0.20, -0.100, -1.06), (0.20, -0.100, -1.06)), 5, 'boreas_klappe')


# ================================================================ Stiletto N-2: wedges with teeth
def zahn(S, s, a, out, z, l, lift, key='hull2'):
    """tooth on the long side of a flap: it stands out by `out` degrees"""
    tip = lambda t: a + out * (1 - abs(2 * t - 1))
    root = a - math.copysign(1.6, out)
    b = (root, tip) if out > 0 else (tip, root)
    neg = lambda q: (lambda t: -q(t)) if callable(q) else -q
    sheet(S, b if s > 0 else (neg(b[1]), neg(b[0])), (z, z + l), key, th=0.010, lift=lift, grid=(2, 2), rim=0, bev=0.002)


@both
def stiletto_klappe(s):
    """upper wedge over a ridge, lies on the flank with its teeth"""
    def f():
        a, L = side(s, 4.5, 58.0), 0.024
        sheet(STILETTO, a, (saw(-1.24, 0.30, 3), 1.60), 'hull', th=0.012, lift=L, grid=(4, 5), rim=0.028, bev=0.0035)
        for i in range(4):
            zahn(STILETTO, s, 58.0, 8.5, -0.94 + i * 0.58, 0.54, L - 0.001)
        ply(STILETTO, side(s, 34, 54), (lambda u: -0.20 + 0.36 * (u if s > 0 else 1 - u), 1.30), 'hull2', 'own', 0.007, L + 0.007, grid=(2, 4))
        ply(STILETTO, side(s, 9, 26), (lambda u: -0.62 + 0.36 * (1 - u if s > 0 else u), 0.52), 'hull2', 'own', 0.007, L + 0.007, grid=(2, 4))
        for z in by((0.9,), (0.78, 0.92, 1.06), (0.78, 0.92, 1.06)):   # slanted gills in the flat facet
            ply(STILETTO, side(s, 10, 25), (lambda u: z + 0.10 * (u if s > 0 else 1 - u), lambda u: z + 0.045 + 0.10 * (u if s > 0 else 1 - u)), 'steel', 'graphite', 0.012, L + 0.010, grid=(2, 1))
        stiff(STILETTO, a, (-0.90, 1.58), 3, 6, 0.012, 0.030, L)
    hinged(STILETTO, s * 30, 1.60, f, 0.36, ((0, -0.072, -0.92),), 5, 'stiletto_klappe')


@both
def stiletto_unterklappe(s):
    """lower wedge, hinged behind: it opens into the wind like a scoop"""
    def f():
        a, L = side(s, 122.0, 175.5), 0.024
        sheet(STILETTO, a, (-1.06, lambda u: 1.50 - 0.28 * abs((u * 3) % 1 * 2 - 1)), 'hull2', th=0.012, lift=L, grid=(4, 5), rim=0.028, bev=0.0035)
        for i in range(4):
            zahn(STILETTO, s, 175.5 - 53.5, -8.5, -0.94 + i * 0.56, 0.52, L - 0.001, 'hull')
        ply(STILETTO, side(s, 127, 146), (-0.70, lambda u: 0.90 + 0.30 * (u if s > 0 else 1 - u)), 'hull', 'own', 0.007, L + 0.007, grid=(2, 4))
        ply(STILETTO, side(s, 154, 171), (-0.30, lambda u: 1.14 - 0.30 * (u if s > 0 else 1 - u)), 'hull', 'own', 0.007, L + 0.007, grid=(2, 4))
        stiff(STILETTO, a, (-1.04, 1.16), 3, 6, 0.012, 0.030, L)
    hinged(STILETTO, s * 150, -1.06, f, 0.36, ((0, -0.072, 0.92),), 5, 'stiletto_unterklappe')


# ================================================================ full cover of the Nautil
VOLL = rund((-2.40, 0.945), (-1.15, 1.010), (0.0, 1.052), (1.10, 1.108), (1.30, 1.136), (2.20, 1.136))
V_PARTS = {}


def fuss(S, A, z, r0):
    """feet of an extra sheet down to the engine; a Gegner below „Ultra“ is too far away to show them"""
    if not COARSE:
        posts(S, A, z, r0)


def voll(name):
    def reg(f):
        V_PARTS[name] = f
        f.__name__ = name
        return f
    return reg


def flanke(s):
    """between the hoods, over the free can: a window with louvres, a hatch"""
    sheet(VOLL, side(s, 41.5, 80.5), (lambda u: -1.04 + 0.16 * abs(2 * u - 1), 1.06), 'hull', th=0.015, grid=(5, 6), rim=0.045, bev=0.005, rivets=0.17, size=0.008)
    for z in (-0.78, 0.30):
        fuss(VOLL, (s * 48, s * 74), z, 0.74)
    ply(VOLL, side(s, 45.5, 76.5), (-0.62, 0.10), 'hull2', th=0.010, grid=(3, 2), rivets=0.15)
    gill(VOLL, s * 61, 0.50, 0.44, 0.46, by(6, 10, 10), 0.002)
    ply(VOLL, side(s, 53, 69), (-0.44, -0.10), 'hull', 'own', 0.008, 0.018, grid=(2, 1))
    locks(VOLL, [(s * q, z) for q in (55, 67) for z in (-0.40, -0.14)], 0.018)


def kragen(a0, a1):
    """quarter of the collar over the elbows"""
    sheet(VOLL, (a0, a1), (1.155, 2.165), 'hull', th=0.016, grid=(8, 3), rim=0.040, bev=0.006, rivets=0.15, size=0.009)
    ply(VOLL, (a0 + 3, a1 - 3), (1.90, 2.09), 'hull2', th=0.010, grid=(7, 1), rivets=0.18)
    m = (a0 + a1) / 2
    for q in (m - 17, m + 17):
        gill(VOLL, q, 1.50, 0.36, 0.36, by(5, 8, 8), 0.002)


def schurz(a0, a1):
    """half a skirt over the turbine, in front of the fins"""
    sheet(VOLL, (a0, a1), (lambda u: -2.26 + 0.14 * (1 - abs(2 * u - 1)), -1.18), 'hull2', th=0.014, grid=(9, 4), rim=0.045, bev=0.005, rivets=0.17, size=0.008)
    m, w = (a0 + a1) / 2, (a1 - a0) / 2
    for z in (-1.98, -1.36):
        fuss(VOLL, (m - w * 0.62, m, m + w * 0.62), z, 0.66)
    for s in SIDES:
        ply(VOLL, (m + s * w * 0.56 - 11, m + s * w * 0.56 + 11), (-1.98, -1.34), 'hull', th=0.010, grid=(2, 2), rivets=0.16)
    gill(VOLL, m, -1.62, 0.34, 0.50, by(6, 11, 11), 0.002)


voll('nautil_voll1')(lambda: flanke(1))
voll('nautil_voll2')(lambda: flanke(-1))
voll('nautil_voll3')(lambda: kragen(4, 78))
voll('nautil_voll4')(lambda: kragen(-78, -4))
voll('nautil_voll5')(lambda: kragen(84, 152))
voll('nautil_voll6')(lambda: kragen(-152, -84))
voll('nautil_voll7')(lambda: schurz(-61, 61))
voll('nautil_voll8')(lambda: schurz(119, 241))


# ================================================================ full cover of the Helix: shells that lean like the blades, in the bays between them
H_VOLL = rund((-2.30, 0.985), (-1.20, 1.034), (2.70, 1.050))


def drall(mid, half, z0, z1):
    """shell between two blades: both its sides run with the coolant"""
    c = lambda t: mid + 6.9 * (z1 - z0) * (0.5 - t)
    L = z1 - z0
    sheet(H_VOLL, (lambda t: c(t) - half, lambda t: c(t) + half), (z0, z1), 'hull', th=0.015, grid=(5, max(2, round(L * 3))), rim=0.040, bev=0.005, rivets=0.19, size=0.008)
    for q in SIDES:
        ply(H_VOLL, (lambda t: c(t) + q * (half - 4.5) - 2.4, lambda t: c(t) + q * (half - 4.5) + 2.4), (z0 + 0.06, z1 - 0.06), 'hull2', th=0.009, grid=(1, max(2, round(L * 3))))
    for z in (z0 + 0.16, z1 - 0.16):
        fuss(H_VOLL, (c((z - z0) / L) - half * 0.66, c((z - z0) / L) + half * 0.66), z, 0.72)
    lean = R('Y', rad(7.0))
    n = max(1, round(L / 0.62))
    for i in range(n):
        z = z0 + L * (i + 0.5) / n
        louvre(0.34, 0.30, by(5, 8, 8), H_VOLL.frame(c((z - z0) / L), z, 0.002) @ lean)


# Both banks share these sheets while the blades are mirrored: they lie where neither bank has a blade, and leave the emblem on the burst shields free
for i_, q_ in enumerate(((137, 21, 1.24, 2.54), (-137, 21, 1.24, 2.54), (136, 22, -2.24, -1.32), (-136, 22, -2.24, -1.32))):
    voll('helix_voll%d' % (i_ + 1))(lambda q=q_: drall(*q))

# ================================================================ full cover of the Kestrel: a back and a belly of stepped plates over the ducts
K_VOLL = rund((-1.10, 0.985), (0.10, 1.004), (0.70, 1.030))


def schale(mid, half):
    sheet(K_VOLL, (mid - half, mid + half), (spitz(-1.06, 0.16), 0.64), 'hull2', th=0.015, grid=(7, 4), rim=0.040, bev=0.005, rivets=0.18, size=0.008)
    for z in (-0.72, 0.36):
        fuss(K_VOLL, (mid - half * 0.70, mid + half * 0.70), z, 0.72)
    for i, (z, a) in enumerate(((-0.52, 2.5), (-0.02, 5.0))):
        sheet(K_VOLL, (mid - half + a, mid + half - a), (spitz(z - 0.16, 0.14), 0.58), 'hull', th=0.014, lift=0.014 * (i + 1), grid=(6, 3), rim=0, bev=0.004, rivets=0.20)
    for q in SIDES:
        gill(K_VOLL, mid + q * half * 0.46, 0.30, 0.26, 0.30, by(4, 7, 7), 0.029)
        gill(K_VOLL, mid + q * half * 0.52, -0.40, 0.26, 0.18, by(3, 5, 5), 0.015)


voll('kestrel_voll1')(lambda: schale(0, 37))
voll('kestrel_voll2')(lambda: schale(180, 33))

# ================================================================ full cover of the Widder: armour between its shields
W_VOLL = Skin((-2.10, 1.070, 1.070, 1.070, 2.3), (-0.60, 1.085, 1.085, 1.085, 2.3), (1.90, 1.075, 1.075, 1.075, 2.4))


def panzer(a0, a1, z0, z1, slats):
    """thick plate with a raised field of armour slats"""
    L, m = z1 - z0, (a0 + a1) / 2
    w = a1 - a0
    for z in (z0 + L * 0.14, z0 + L * 0.50, z0 + L * 0.86):   # feet down to the engine: the plate stands clear of pipes and cables
        fuss(W_VOLL, (m - w * 0.36, m + w * 0.36), z, 0.76)
    sheet(W_VOLL, (a0, a1), (eck(z0, 0.10, 0.66), eck(z1, -0.10, 0.66)), 'hull', th=0.022, grid=(max(2, round(w / 11)), max(2, round(L * 2.4))), rim=0.045, bev=0.008, rivets=0.20, size=0.011)
    ply(W_VOLL, (a0 + w * 0.10, a1 - w * 0.10), (z0 + 0.16, z0 + L * 0.40), 'hull2', th=0.014, grid=(max(1, round(w / 16)), 2), rivets=0.18)
    for i in range(0 if COARSE else by(max(2, slats // 2), slats, slats)):
        z = z0 + L * 0.50 + (L * 0.40) * (i + 0.5) / by(max(2, slats // 2), slats, slats)
        ply(W_VOLL, (m - w * 0.36, m + w * 0.36), (z - 0.030, z + 0.030), 'steel' if i % 3 == 1 else 'hull', 'graphite' if i % 3 == 1 else 'own', 0.022, grid=(max(1, round(w / 14)), 1), bev=0.004)


voll('widder_voll1')(lambda: panzer(-41, 41, -0.72, 1.84, 8))
voll('widder_voll2')(lambda: panzer(45.5, 71, -0.74, 1.84, 7))
voll('widder_voll3')(lambda: panzer(-71, -45.5, -0.74, 1.84, 7))
voll('widder_voll4')(lambda: panzer(52, 128, -2.06, -0.14, 6))
voll('widder_voll5')(lambda: panzer(-128, -52, -2.06, -0.14, 6))

# ================================================================ full cover of the Cinder: four cast shells close the truss round the burner
C_VOLL = rund((-1.40, 1.262), (-0.60, 1.306), (0.0, 1.306))


def guss(a0, a1):
    """cast shell: a deep oval window with a grille, ribs that run out to its border"""
    m, w = (a0 + a1) / 2, a1 - a0
    sheet(C_VOLL, (a0, a1), (bow(-1.24, -0.12), -0.09), 'hull', th=0.020, grid=(8, 4), rim=0.045, bev=0.007, rivets=0.17, size=0.010)
    for z in (-1.10, -0.24):
        fuss(C_VOLL, (a0 + w * 0.16, a1 - w * 0.16), z, 0.80)
    ply(C_VOLL, (a0 + 4, a1 - 4), (-0.30, -0.15), 'hull2', th=0.014, grid=(7, 1), rivets=0.20)
    grid(0.62, 0.50, by(5, 11, 11), by(4, 9, 9), C_VOLL.frame(m, -0.66, 0.002))
    for q in (-0.36, 0.36):
        ply(C_VOLL, (m + q * w - 2.0, m + q * w + 2.0), (-1.14, -0.36), 'steel', 'iron', 0.026, grid=(1, 3), bev=0.006)


voll('cinder_voll1')(lambda: guss(4, 86))
voll('cinder_voll2')(lambda: guss(-86, -4))
voll('cinder_voll3')(lambda: guss(94, 168))
voll('cinder_voll4')(lambda: guss(-168, -94))

# ================================================================ Gabbro and Ironclad: larger bodywork from the factory on, between their flaps
G_VOLL = rund((-1.10, 1.222), (1.00, 1.252))


def brust(a0, a1):
    """rock plate of the Gabbro: thick, a ridge along its middle, lugs on its corners"""
    m, w = (a0 + a1) / 2, a1 - a0
    sheet(G_VOLL, (a0, a1), (eck(-1.02, 0.12, 0.50), eck(0.96, -0.12, 0.50)), 'hull', th=0.030, grid=(4, 4), rim=0.055, bev=0.012)
    ply(G_VOLL, (m - w * 0.14, m + w * 0.14), (-0.86, 0.80), 'hull2', th=0.022, grid=(1, 4), bev=0.008)
    for q in SIDES if Q else ():
        for z in (-0.74, -0.30, 0.14, 0.58):
            bolt(G_VOLL.frame(m + q * w * 0.34, z, 0.0) @ TOY, 0.019, 0.013)


voll('gabbro_voll1')(lambda: brust(71.5, 108.5))
voll('gabbro_voll2')(lambda: brust(-108.5, -71.5))
voll('gabbro_voll3')(lambda: brust(-18.5, 18.5))

E_VOLL = rund((-1.10, 1.172), (-0.34, 1.186), (-0.20, 1.222), (1.30, 1.222))


def kessel(a0, a1, z0, z1, n, key='hull'):
    """boiler plate of the Ironclad: two cross ribs, a row of rivets, one porthole cover"""
    m, w = (a0 + a1) / 2, a1 - a0
    sheet(E_VOLL, (a0, a1), (z0, z1), key, th=0.026, grid=(max(2, n // 2), 1) if COARSE else (n, 2), rim=0 if COARSE else 0.050, bev=0.010, rivets=0.20, size=0.012)
    for t in () if COARSE else (0.24, 0.76):   # (a Gegner below „Ultra“ is seen from further away)
        z = z0 + (z1 - z0) * t
        ply(E_VOLL, (a0 + 3, a1 - 3), (z - 0.035, z + 0.035), 'dark', 'graphite', 0.028, grid=(n, 1), bev=0.006)
    if Q:
        put(lathe([(0, 0), (0.130, 0), (0.130, 0.030), (0.088, 0.042), (0, 0.046)], by(8, 20, 30), E_VOLL.frame(m, (z0 + z1) / 2, 0.0) @ TOY), 'hull' if key == 'hull2' else 'hull2', bev=0.005)


voll('ironclad_voll1')(lambda: kessel(127, 233, -0.18, 1.26, 7))
voll('ironclad_voll2')(lambda: kessel(8, 80, -1.06, -0.35, 5, 'hull2'))   # (in the grey of the armour in front: a far Gegner keeps its share of both colours)
voll('ironclad_voll3')(lambda: kessel(-80, -8, -1.06, -0.35, 5, 'hull2'))
