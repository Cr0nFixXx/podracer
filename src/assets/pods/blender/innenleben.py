# More of what a bare engine shows (plan step 3ZZE, issue 53, 01.01.2027: „noch etwas mehr detaillierteres Innenleben“). One part per racer, `<name>_innen`:
# fuel, ignition, hydraulics and control, mounted in groups that belong together, with the lines between them. All designs are our own.
#
# Nothing is placed by hand here: a `Boden` takes the finished engine, finds its surface under every foot and the sheet or the flap above it. A group that
# finds no room at its place looks around it and is left out if there is none (the log says so). So nothing hangs in the air, sinks in or pokes through a sheet.
# Runs in the namespace of triebwerk.py, last of all.
I_PARTS = {}


class Boden:
    """the bare engine: where its surface is, and how much room there is above it"""

    def __init__(self, name, engine, sheets, limit):
        global ALLES
        self.name, self.limit, self.taken, self.left = name, limit, [], []
        ALLES = True
        try:
            for f in engine:
                f()
        finally:
            ALLES = False
        bare = [b for b in BENCH if not b[0].get('blech')]
        over = [b for b in BENCH if b[0].get('blech')]
        BENCH.clear()
        for f in sheets:
            f()
        over += BENCH
        BENCH.clear()
        bpy.context.view_layer.update()
        self.bare, self.over = self.tree(bare), self.tree(over)
        BENCH.extend((o, 'ghost', a) for o, k, a in bare if k != 'glow')   # (only takes light away)

    @staticmethod
    def tree(list_):
        dg, V, F = bpy.context.evaluated_depsgraph_get(), [], []
        for o, k, _ in list_:
            if k in ('glow', 'ghost'):
                continue
            me = o.evaluated_get(dg).to_mesh()
            at = len(V)
            V += [o.matrix_world @ v.co for v in me.vertices]
            F += [tuple(at + i for i in p.vertices) for p in me.polygons]
        return BVHTree.FromPolygons(V, F) if F else None

    def r(self, a, z):
        d = P_(a, 1, 0)
        hit = self.bare.ray_cast(P_(a, 1.9, z), -d)
        return None if hit[0] is None else hit[0].dot(d)

    def lid(self, a, z, r):
        d, top = P_(a, 1, 0), self.limit(a, z)
        hit = self.over.ray_cast(P_(a, r + 0.003, z), d, 1.2) if self.over else (None,)
        return min(top, hit[0].dot(d) - 0.012) if hit[0] is not None else top

    def field(self, a, z, w, l):
        """highest and lowest ground in a field (w across, l along), lowest lid above it"""
        hi, lo, lid = 0.0, 9.0, 9.0
        for u in (-0.5, -0.17, 0.17, 0.5):
            for v in (-0.5, -0.17, 0.17, 0.5):
                r = self.r(a, z + v * l)
                if r is None:
                    return None
                r = self.r(a + math.degrees(u * w / max(r, 0.2)), z + v * l)
                if r is None:
                    return None
                q = a + math.degrees(u * w / max(r, 0.2))
                hi, lo, lid = max(hi, r), min(lo, r), min(lid, self.lid(q, z + v * l, r))
        return hi, lo, lid

    def find(self, what, a, z, w, l, h, rough=0.055):
        """frame on the ground near (a, z) with room for w × h × l: x across, y out, z forward; second value = depth of its feet"""
        for da, dz in sorted(((i * 3.5, j * 0.06) for i in range(-4, 5) for j in range(-4, 5)), key=lambda q: abs(q[0]) / 3.5 + abs(q[1]) / 0.06):
            q, y = a + da, z + dz
            if any(abs((q - b + 180) % 360 - 180) * 0.0145 < (w + bw) / 2 + 0.012 and abs(y - c) < (l + bl) / 2 + 0.015 for b, c, bw, bl in self.taken):
                continue
            f = self.field(q, y, w, l)
            if f and f[0] - f[1] < rough and f[2] - f[0] > h:
                self.taken.append((q, y, w, l))
                return S_(q) @ T(0, f[0], y), f[0] - f[1] + 0.012, q, y, f[0]
        self.left.append('%s %d/%.1f' % (what, a, z))
        return None

    def path(self, pts, lift):
        """places (angle, station) as points that run `lift` above the ground, never through it"""
        out = []
        for (a0, z0), (a1, z1) in zip(pts, pts[1:]):
            n = max(by(1, 2, 2), round(max(abs(z1 - z0) / by(0.40, 0.18, 0.16), abs(a1 - a0) / by(16, 9, 9))))
            out += [(a0 + (a1 - a0) * i / n, z0 + (z1 - z0) * i / n) for i in range(n)]
        out.append(pts[-1])
        R_ = [max((self.r(a + d, z + e) or 0.0) for d in (-1.5, 0, 1.5) for e in (-0.03, 0, 0.03)) for a, z in out]
        R_ = [max(R_[max(0, i - 1)] * 0.5 + R_[min(len(R_) - 1, i + 1)] * 0.5, r) for i, r in enumerate(R_)]
        return [P_(a, r + lift, z) for (a, z), r in zip(out, R_)]

    def fits(self, pts, lift, r):
        """a line has room all the way under sheets and flaps"""
        for p in self.path(pts, lift):
            a, q = math.degrees(math.atan2(p.x, p.y)), math.hypot(p.x, p.y)
            if q + r > self.lid(a, p.z, q - lift):
                return False
        return True

    # ------------------------------------------------------------ lines
    def rohr(self, pts, r=0.013, key='steel', alloy='titan', clips=True):
        if not self.fits(pts, r + 0.012, r):
            self.left.append('Rohr %d/%.1f' % pts[0])
            return
        way_ = self.path(pts, r + 0.012)
        if not Q:
            put(snake(way_, lambda t: r, 4), key, alloy)
            return
        pipe(way_, r, key, alloy, bend=0.045, n=by(5, 7, 10))
        for i in range(1, len(way_) - 1, 2) if clips and Q else ():
            d = (way_[i + 1] - way_[i - 1]).normalized()
            put(rod(r * 1.45, 0.016, at(way_[i], d), 8), 'dark', 'graphite')
            o = Vector((way_[i].x, way_[i].y, 0)).normalized()
            put(box(0.018, r + 0.026, 0.018, S_(math.degrees(math.atan2(o.x, o.y))) @ T(0, math.hypot(way_[i].x, way_[i].y) - r * 0.5 - 0.012, way_[i].z)), 'steel', 'graphite')

    def kabel(self, pts, n=5, seed=0):
        if Q and self.fits(pts, 0.026, 0.024):
            loom(self.path(pts, 0.026), n, 0.0072, seed, 0.05, 0.14)

    # ------------------------------------------------------------ groups
    def pumpe(self, a, z, tone=('copper', 'burnt')):
        """fuel pump: finned motor, gear case, filter cup, two ports"""
        f = self.find('Pumpe', a, z, 0.17, 0.36, 0.125)
        if not f:
            return None
        m, d = f[0], f[1]
        put(box(0.135, 0.084, 0.100, m @ T(0, 0.052, 0.060), (0.86, 0.94)), 'steel', 'graphite', 0.007 if Q else 0)
        put(rod(0.040, 0.150, m @ T(0, 0.056, -0.066), by(8, 16, 24)), 'dark', 'graphite')
        for i in range(by(0, 6, 9)):
            put(hoop(0.041, 0.0052, m @ T(0, 0.056, -0.018 - i * (0.110 if Q == 1 else 0.108) / by(1, 5, 8)), by(8, 16, 24), 4), 'steel', 'titan')
        put(lathe([(0, 0), (0.030, 0), (0.030, 0.070), (0.022, 0.082), (0, 0.084)], by(8, 14, 20), m @ T(0.050, 0.052, 0.108)), *tone)
        put(rod(0.017, 0.040, m @ T(-0.042, 0.066, 0.124), by(6, 10, 14)), 'copper', 'brass')
        for x, y in ((-0.05, -0.110), (0.05, -0.110), (-0.05, 0.060), (0.05, 0.060)):
            put(box(0.030, d + 0.022, 0.030, m @ T(x, 0.010 - d / 2, y)), 'steel', 'graphite', 0.003 if Q else 0)
        for x in (-0.052, 0.052) if Q else ():
            for y in (0.030, 0.092):
                bolt(m @ T(x, 0.094, y) @ TOY, 0.0078, 0.008, 'chrome', 'polished')
        return f

    def flasche(self, a, z, l=0.34, key='hull2', alloy='own'):
        """pressure bottle in two straps, its valve in front"""
        f = self.find('Flasche', a, z, 0.13, l + 0.08, 0.122)
        if not f:
            return None
        m, d = f[0] @ T(0, 0.058, 0), f[1]
        r, h = 0.050, l / 2
        put(lathe([(0, -h), (r * 0.62, -h + 0.010), (r * 0.94, -h + 0.034), (r, -h + 0.060), (r, h - 0.070), (r * 0.90, h - 0.038), (r * 0.42, h - 0.010), (r * 0.34, h + 0.012), (0, h + 0.012)], by(9, 20, 30), m), key, alloy)
        for y in (-h * 0.48, h * 0.42):
            if Q:
                put(hoop(r + 0.002, 0.0050, m @ T(0, 0, y), by(9, 20, 30), 4), 'steel', 'polished')
            put(box(0.085, 0.022 + d, 0.030, m @ T(0, -0.058 + 0.008 - d / 2, y)), 'steel', 'graphite', 0.003 if Q else 0)
        put(box(0.030, 0.030, 0.036, m @ T(0, 0, h + 0.028)), 'copper', 'brass', 0.003 if Q else 0)
        if Q:
            put(rod(0.019, 0.010, m @ T(0, 0.026, h + 0.030) @ TOY, 12), 'dark', 'graphite')
        return f

    def stell(self, a, z, l=0.36, r=0.021):
        """actuator along the case: barrel, chrome rod, an eye at either end, its feed line"""
        f = self.find('Stellzylinder', a, z, 0.085, l, 0.070)
        if not f:
            return None
        m, d = f[0] @ T(0, 0.036, 0), f[1]
        put(rod(r, l * 0.54, m @ T(0, 0, -l * 0.17), by(7, 14, 20)), 'steel', 'graphite')
        put(rod(r * 1.16, 0.022, m @ T(0, 0, l * 0.095), by(7, 14, 20)), 'copper', 'brass')
        put(rod(r * 0.45, l * 0.36, m @ T(0, 0, l * 0.27), by(5, 10, 14)), 'chrome', 'polished')
        for y in (-l * 0.455, l * 0.455):
            put(box(0.052, 0.046 + d, 0.034, m @ T(0, -0.014 - d / 2, y), (0.66, 1)), 'steel', 'titan', 0.003 if Q else 0)
            put(rod(0.0085, 0.060, m @ T(0, 0, y) @ TOX, by(5, 8, 12)), 'chrome', 'polished')
        if Q:
            pipe([m @ Vector(p) for p in ((r, 0, -l * 0.36), (r + 0.016, 0.004, -l * 0.34), (r + 0.016, 0.004, l * 0.04), (r, 0, l * 0.06))], 0.0052, 'copper', 'own', bend=0.012, n=6)
        return f

    def zuendung(self, a, z, seed=0):
        """coil case with three leads, each of them ends on an igniter"""
        f = self.find('Zuendspule', a, z, 0.15, 0.16, 0.085)
        if not f:
            return None
        m, d = f[0], f[1]
        put(box(0.130, 0.054, 0.130, m @ T(0, 0.036, 0), (0.94, 0.94)), 'dark', 'graphite', 0.006 if Q else 0)
        put(box(0.096, 0.010, 0.090, m @ T(0, 0.066, 0)), 'hull2', bev=0.003 if Q else 0)
        for x in SIDES:
            put(box(0.018, 0.018 + d, 0.120, m @ T(x * 0.048, 0.004 - d / 2, 0)), 'steel', 'graphite')
        for i, da in enumerate((-13, 0, 13)):
            g = self.find('Zuender', f[2] + da, f[3] - 0.20 - 0.03 * (i % 2), 0.05, 0.05, 0.072, 0.03)
            if not g:
                continue
            k = g[0]
            put(rod(0.021, 0.024 + g[1], k @ T(0, 0.006 - g[1] / 2, 0) @ TOY, 6), 'copper', 'brass')
            put(lathe([(0, 0), (0.0120, 0), (0.0150, 0.008), (0.0105, 0.014), (0.0150, 0.022), (0.0105, 0.028), (0.0135, 0.036), (0, 0.038)], by(6, 12, 16), k @ T(0, 0.018, 0) @ TOY), 'steel', 'polished')
            put(rod(0.0125, 0.022, k @ T(0, 0.062, 0) @ TOY, by(6, 10, 14)), 'dark', 'own')
            if Q:
                p, q = m @ Vector(((i - 1) * 0.036, 0.040, -0.066)), k @ Vector((0, 0.072, 0))
                put(snake(way([p, p + (m.to_3x3() @ Vector((0, 0.010, -0.040))), q + (k.to_3x3() @ Vector((0, 0.018, 0.030))), q], 0.03, 4), lambda t: 0.0058, 6), 'copper' if i == 1 else 'dark', 'own')
        return f

    def regler(self, a, z, seed=0):
        """engine control: board in a ribbed case"""
        f = self.find('Regler', a, z, 0.24, 0.32, 0.085)
        if not f:
            return None
        board(0.22, 0.30, f[0] @ T(0, 0.016, 0), seed)
        stand(f[0] @ T(0, 0.016, 0), f[1] + 0.012, ((-0.08, -0.11), (0.08, -0.11), (-0.08, 0.11), (0.08, 0.11)))
        return f

    def ring(self, z, a0, a1, k, key='copper', alloy='own'):
        """fuel rail: a bent pipe over the case, with an injector under every joint"""
        pts = [(a0 + (a1 - a0) * i / 12, z) for i in range(13)]
        top = max((self.r(*p) or 0.0) for p in pts) + 0.040
        if any(top + 0.016 > self.lid(a, z, self.r(a, z) or 0) for a, _ in pts) or top - min((self.r(*p) or 0.0) for p in pts) > 0.11:
            self.left.append('Ring %.1f' % z)
            return
        n = by(6, 16, 24)
        put(tube([P_(a0 + (a1 - a0) * i / n, top, z) for i in range(n + 1)], 0.0125, None, by(5, 8, 10)), key, alloy)
        for i in range(k):
            a = a0 + (a1 - a0) * (i + 0.5) / k
            r = self.r(a, z) or top
            put(rod(0.0165, 0.032, S_(a) @ T(0, top, z) @ TOX, 6), 'copper', 'brass')
            put(rod(0.0085, top - r + 0.006, S_(a) @ T(0, (top + r) / 2, z) @ TOY, by(5, 8, 10)), 'steel', 'titan')
            put(rod(0.0175, 0.012, S_(a) @ T(0, r + 0.005, z) @ TOY, 6), 'steel', 'polished')

    def hydraulik(self, a, z, turn=1):
        """reservoir, two actuators beside it, the lines between them"""
        f = self.flasche(a, z, 0.30, 'steel', 'polished')
        g = [self.stell(a + turn * d, z + e, 0.34) for d, e in ((11, 0.02), (20, -0.05))]
        if f:
            for i, q in enumerate(g):
                if q:
                    self.rohr([(f[2], f[3] + 0.24), (q[2] - turn * 1.5, f[3] + 0.26 + 0.03 * i), (q[2], q[3] + 0.18)], 0.0085, 'steel', 'polished', False)

    def kraftstoff(self, a, z, turn=1, tone=('copper', 'burnt')):
        """pump, filter bottle and the line that leaves for the burner"""
        f = self.pumpe(a, z, tone)
        g = self.flasche(a + turn * 13, z + 0.02, 0.30)
        if f:
            self.rohr([(f[2] - turn * 2, f[3] + 0.20), (f[2] - turn * 3, f[3] + 0.40), (f[2] - turn * 9, f[3] + 0.62)], 0.0125, 'copper', 'own')
        if f and g:
            self.rohr([(g[2], g[3] + 0.25), (g[2] - turn * 5, g[3] + 0.31), (f[2] + turn * 3, f[3] + 0.22)], 0.0095, 'steel', 'polished', False)

    def steuerung(self, a, z, turn=1, seed=0):
        """control case and the loom that leaves it"""
        f = self.regler(a, z, seed)
        if f:
            self.kabel([(f[2], f[3] - 0.19), (f[2] + turn * 2, f[3] - 0.34), (f[2] + turn * 8, f[3] - 0.58), (f[2] + turn * 9, f[3] - 0.84)], 4, seed + 3)

    def leitungen(self, a, z0, z1, n=3, turn=1, step=2.6):
        """pipes side by side that change lanes half way"""
        for i in range(n):
            q = a + turn * i * step
            self.rohr([(q, z0 - 0.03 * i), (q, z0 + (z1 - z0) * 0.42), (q + turn * 7, z0 + (z1 - z0) * 0.58), (q + turn * 7, z1 - 0.03 * i)], 0.0115 if i % 2 else 0.0140, *(('steel', 'titan'), ('copper', 'own'), ('dark', 'graphite'))[i % 3])

    def karte(self):
        if Q:
            return
        Z = [z / 5 for z in range(-15, 13)]
        print('FREI', self.name, 'Raum in cm ueber dem nackten Kern, Kopf = Station\nFREI     ' + ''.join('%5.1f' % z for z in Z))
        for a in range(0, 181, 12):
            row = []
            for z in Z:
                f = self.field(a, z, 0.10, 0.12)
                row.append('    .' if not f else '%5.0f' % ((f[2] - f[0]) * 100) if f[0] - f[1] < 0.06 else '    x')
            print('FREI %4d' % a + ''.join(row))

    def done(self):
        n = sum(1 for b in BENCH if b[1] != 'ghost')
        print('INNEN', self.name, 'Stufe', Q, '|', n, 'Stuecke | ohne Platz:', ', '.join(self.left) or 'nichts')


def um(f, angles):
    """a part that stands round the axis several times"""
    def g():
        for a in angles:
            was = len(BENCH)
            f()
            for o, _, _ in BENCH[was:]:
                o.data.transform(S_(a))
    return g


def innen(name, engine, sheets, limit):
    def reg(f):
        def g():
            if COARSE:
                put(box(0.2, 0.02, 0.2, T(0, 0.3, 0)), 'dark', 'graphite')
                return
            b = Boden(name, engine, sheets, limit)
            if os.environ.get('FREI'):   # map of the room above the bare engine, for whoever plans a group
                b.karte()
            f(b)
            b.done()
        g.__name__, g.__doc__ = name + '_innen', f.__doc__
        I_PARTS[name + '_innen'] = g
        return f
    return reg


def block_b_sheets(name):
    return [f for n, f in B_PARTS.items() if n.startswith(name + '_') and not any(w in n for w in ('_kern', '_technik', 'klappe', 'lenk', 'ruder', 'feder', 'decke', 'flosse'))]


HOOD = lambda a, z: 0.985 if -1.05 < z < 1.12 else 0.715 if abs(abs((a + 180) % 360 - 180) - 90) < 27 and -2.3 < z < -1.05 else 0.90 if z < -1.05 else 1.125


@innen('nautil', [nautil_motor, nautil_technik, um(nautil_rohr, [20 + 40 * i for i in range(9)])], [], HOOD)
def _(b):
    """Fuel rail round the hot core, a pump and its filter on either shoulder, ignition over the cans, actuators on the turbine."""
    b.pumpe(0, -1.20), b.flasche(0, 0.80, 0.26), b.flasche(0, 1.45, 0.24, 'copper', 'burnt')
    for s in SIDES:
        b.kraftstoff(s * 26, -1.80, s)
        b.hydraulik(s * 142, -1.80, s)
        b.zuendung(s * 120, -1.16, 3)
        b.flasche(s * 120, 1.20, 0.24, 'steel', 'polished')
        b.stell(s * 24, 0.10, 0.34), b.stell(s * 144, 0.06, 0.34), b.stell(s * 96, 0.06, 0.34), b.stell(s * 144, -0.66, 0.26)
        b.leitungen(s * 168, -1.95, -1.45, 2, -s)
        b.ring(-1.52, 6 if s > 0 else -50, 50 if s > 0 else -6, 4), b.ring(-1.52, 130 if s > 0 else -176, 176 if s > 0 else -130, 4)
        b.ring(1.40, 8 if s > 0 else -176, 176 if s > 0 else -8, 9)
    b.regler(180, -1.60, 21)


@innen('kestrel', [kestrel_motor, kestrel_technik], [], lambda a, z: 0.885 if -1.10 < z < 0.75 else 1.02)
def _(b):
    """In the waist under the scales: fuel and ignition; round the afterburner its rail, actuators and the lines that feed them."""
    for s in SIDES:
        b.kraftstoff(s * 74, -0.42, s)
        b.zuendung(s * 106, 0.20, 5)
        b.hydraulik(s * 62, -1.95, s)
        b.steuerung(s * 118, -1.86, s, 31 + s)
        b.stell(s * 112, -0.62), b.stell(s * 96, -0.66), b.stell(s * 54, 0.30)
        b.leitungen(s * 84, -3.0, -2.0, 3, s)
        b.ring(-2.44, 12 if s > 0 else -88, 88 if s > 0 else -12, 7)
        b.ring(-0.96, 52 if s > 0 else -128, 128 if s > 0 else -52, 6, 'steel', 'titan')


@innen('cinder', [cinder_motor, cinder_technik], [], lambda a, z: 1.13 if 0.3 < z < 2.35 else 1.20 if z > -1.5 else 1.03)
def _(b):
    """Round the burner and the turbine behind it."""
    for s in SIDES:
        b.kraftstoff(s * 30, -0.95, s)
        b.hydraulik(s * 166, -0.90, -s)
        b.zuendung(s * 92, -0.34, 7)
        b.steuerung(s * 146, -0.45, s, 41 + s)
        b.stell(s * 54, -0.98), b.stell(s * 108, -0.98)
        for a, k in ((36, 'steel'), (84, 'copper'), (108, 'steel'), (146, 'hull2')):   # accumulators between the frames of the case
            b.flasche(s * a, 1.50, 0.17, k, 'burnt' if k == 'copper' else 'own' if k == 'hull2' else 'polished')
        b.ring(-1.36, 8 if s > 0 else -176, 176 if s > 0 else -8, 11)
        b.ring(1.02, 26 if s > 0 else -154, 154 if s > 0 else -26, 9, 'steel', 'titan')


@innen('ironclad', [ironclad_motor, ironclad_technik], [], lambda a, z: 1.16 if -0.3 < z < 1.4 else 1.08)
def _(b):
    """Between the vessels and over the turbine."""
    for s in SIDES:
        b.pumpe(s * 36, -0.50, ('steel', 'iron')), b.stell(s * 14, -0.50), b.stell(s * 52, -0.50), b.stell(s * 84, 0.95, 0.30)
        b.flasche(s * 84, -1.62, 0.30, 'steel', 'polished'), b.stell(s * 100, -1.60)
        b.stell(s * 132, -0.50), b.stell(s * 146, -0.50), b.zuendung(s * 140, 1.10, 33)
        b.leitungen(s * 12, 0.55, 1.18, 2, s)
        b.stell(s * 168, -1.50)


@innen('widder', [widder_motor, widder_technik, um(widder_brenner, [0, 120, 240])], [], lambda a, z: 0.985)
def _(b):
    """In the gaps between the burner tubes and on the turbine."""
    for s in SIDES:
        b.pumpe(s * 24, -0.30), b.stell(s * 10, -0.46)
        b.zuendung(s * 90, -0.02, 9)
        b.stell(s * 72, -2.32), b.stell(s * 96, -2.32), b.stell(s * 156, -2.32), b.stell(s * 108, -2.30, 0.30)
        b.ring(-2.06, 64 if s > 0 else -112, 112 if s > 0 else -64, 5)


@innen('helix', [helix_motor, helix_technik], [], lambda a, z: 0.955 if z > -2.3 else 0.72)
def _(b):
    """In the open bays of the girder."""
    for s in SIDES:
        b.kraftstoff(s * 62, -1.55, s)
        b.stell(s * 30, 0.72), b.stell(s * 150, 0.72), b.stell(s * 118, -1.58)
        b.zuendung(s * 34, -1.60, 11)


@innen('aurora', [aurora_motor, aurora_technik], [], lambda a, z: 1.05 if z > -1.0 else 1.02)
def _(b):
    """On the slim core under the wings, and behind it."""
    for s in SIDES:
        b.kraftstoff(s * 74, 0.62, s)
        b.zuendung(s * 112, -0.30, 13)
        b.stell(s * 66, -0.55), b.stell(s * 120, 0.70)
        b.hydraulik(s * 60, -2.45, s)


@innen('gabbro', [gabbro_motor, gabbro_technik], [], lambda a, z: 1.13 if z < 1.0 else 1.18)
def _(b):
    """Between the jacks."""
    for s in SIDES:
        b.pumpe(s * 62, 0.30), b.stell(s * 80, -0.70), b.stell(s * 100, 0.40)
        b.zuendung(s * 120, 0.15, 15)


@innen('boreas', [boreas_kern, boreas_technik], block_b_sheets('boreas'), lambda a, z: 0.865 if 54 < abs((a + 180) % 360 - 180) < 130 and -0.1 < z < 2.3 else 0.99)
def _(b):
    """Under the doors pipes and valves between the coolers, on the turbine fuel, hydraulics and control."""
    for s in SIDES:
        b.kraftstoff(s * 30, -1.10, s)
        b.hydraulik(s * 60, -1.25, s)
        b.steuerung(s * 112, -1.20, s, 51 + s)
        b.zuendung(s * 44, -0.35, 17)
        b.stell(s * 28, -2.62), b.stell(s * 62, -2.64), b.stell(s * 118, -2.62)
        b.leitungen(s * 84, -1.9, -0.8, 3, s), b.leitungen(s * 138, 0.5, 1.9, 2, -s)
        b.ring(-2.05, 20 if s > 0 else -100, 100 if s > 0 else -20, 7)


@innen('stiletto', [stiletto_kern, stiletto_technik], block_b_sheets('stiletto'), lambda a, z: 0.535)
def _(b):
    """Thin lines and small actuators: there is little room under these facets."""
    for s in SIDES:
        b.stell(s * 24, -0.30, 0.30, 0.017), b.stell(s * 52, 0.46, 0.30, 0.017), b.stell(s * 136, -0.34, 0.30, 0.017), b.stell(s * 164, 0.60, 0.30, 0.017)
        b.zuendung(s * 40, 0.92, 19), b.zuendung(s * 144, 0.20, 23)
        b.pumpe(s * 128, -0.78), b.pumpe(s * 46, -0.74)
        b.leitungen(s * 12, -0.9, 1.3, 3, s, 3.6), b.leitungen(s * 150, -0.8, 1.2, 3, -s, 3.6)
        b.leitungen(s * 60, -2.9, -1.7, 3, s, 3.6)
        b.ring(-2.30, 12 if s > 0 else -168, 168 if s > 0 else -12, 9)
        b.ring(1.42, 12 if s > 0 else -60, 60 if s > 0 else -12, 4, 'steel', 'titan')


@innen('starling', [starling_kern, starling_technik], block_b_sheets('starling'), lambda a, z: 0.735)
def _(b):
    """Over the turned cans and along the jet pipe."""
    for s in SIDES:
        b.kraftstoff(s * 24, -0.60, s)
        b.zuendung(s * 60, 1.05, 25), b.zuendung(s * 118, 1.00, 27)
        b.hydraulik(s * 128, -0.72, -s)
        b.steuerung(s * 74, -0.70, s, 61 + s)
        b.stell(s * 40, -2.30, 0.32, 0.018), b.stell(s * 82, -2.34, 0.32, 0.018), b.stell(s * 138, -2.30, 0.32, 0.018)
        b.leitungen(s * 100, -2.9, -1.6, 3, s, 3.2)
        b.ring(-1.50, 10 if s > 0 else -170, 170 if s > 0 else -10, 10)


@innen('cicada', [cicada_kern, cicada_technik], block_b_sheets('cicada'), lambda a, z: 0.745 if z > -1.5 else 0.70)
def _(b):
    """Whatever was lying about: two pumps of different make, bottles, lines that cross the weld."""
    for s in SIDES:
        b.kraftstoff(s * 46, -0.50, s, ('steel', 'iron'))
        b.flasche(s * 120, 0.30, 0.40, 'copper', 'burnt')
        b.zuendung(s * 72, 0.55, 29)
        b.steuerung(s * 24, 0.30, s, 71 + s)
        b.stell(s * 100, -0.80), b.stell(s * 138, -0.72), b.stell(s * 56, -1.60)
        b.leitungen(s * 84, -1.3, 0.2, 3, s, 3.4), b.leitungen(s * 148, -0.9, 0.9, 2, -s, 3.4)
        b.ring(-1.86, 12 if s > 0 else -120, 120 if s > 0 else -12, 8)


@innen('vanta', [vanta_kern, vanta_technik], [f for n, f in B_PARTS.items() if n.startswith('vanta_') and not any(w in n for w in ('_kern', '_technik', 'scherbe', 'lenk', 'ruder', 'klaue'))], lambda a, z: 0.945 if z > -0.95 else 0.875)
def _(b):
    """Ignition of the cell on both yokes, coolant for the magnet, fuel behind the capacitors, actuators on the hot barrel."""
    for s in SIDES:
        b.zuendung(s * 34, 1.46, 31), b.zuendung(s * 146, 1.46, 33)
        b.pumpe(s * 62, -0.48), b.pumpe(s * 118, -0.48)
        b.flasche(s * 30, -0.56, 0.30), b.flasche(s * 150, -0.56, 0.30, 'copper', 'burnt')
        b.hydraulik(s * 128, 2.16, s)
        b.kraftstoff(s * 24, -1.84, s)
        b.steuerung(s * 158, -1.84, -s, 81 + s)
        b.stell(s * 20, -3.34), b.stell(s * 70, -3.02), b.stell(s * 110, -3.02), b.stell(s * 160, -3.34)
        b.leitungen(s * 10, -0.8, 1.5, 3, s), b.leitungen(s * 170, -0.8, 1.5, 3, -s)
        b.leitungen(s * 100, -2.3, -1.7, 2, s)
        b.ring(-3.70, 6 if s > 0 else -174, 174 if s > 0 else -6, 10)
        b.ring(1.90, 8 if s > 0 else -60, 60 if s > 0 else -8, 5, 'steel', 'titan')


@innen('codex', [codex_kern, codex_technik], [f for n, f in B_PARTS.items() if n.startswith('codex_') and not any(w in n for w in ('_kern', '_technik', 'deckel', 'blatt', 'seite', 'lenk', 'ruder', 'kufe'))], lambda a, z: 1.045 if z > -0.45 else 0.985)
def _(b):
    """Round the burner and along the keel; the bays under the leaves keep their columns."""
    for s in SIDES:
        b.kraftstoff(s * 24, -0.98, s)
        b.hydraulik(s * 142, -0.98, -s)
        b.zuendung(s * 80, -1.18, 35), b.zuendung(s * 104, -1.18, 37)
        b.stell(s * 20, -2.26), b.stell(s * 92, -2.30), b.stell(s * 128, -2.30), b.stell(s * 164, -2.26)
        b.flasche(s * 176, 1.57, 0.30), b.flasche(s * 176, -0.05, 0.30, 'copper', 'burnt')
        b.leitungen(s * 40, -0.2, 1.7, 3, s), b.leitungen(s * 58, -0.2, 1.7, 2, -s)
        b.ring(-2.62, 6 if s > 0 else -174, 174 if s > 0 else -6, 9)
        b.ring(-1.34, 10 if s > 0 else -170, 170 if s > 0 else -10, 10, 'steel', 'titan')


@innen('gpt', [gpt_kern, gpt_technik], [f for n, f in B_PARTS.items() if n.startswith('gpt_') and not any(w in n for w in ('_kern', '_technik', 'tuer', 'lenk', 'ruder', 'flosse'))], lambda a, z: 1.135 if z > -0.75 else 1.005)
def _(b):
    """Round the burner and on the barrel, where it is hot; the cold side keeps its tubes."""
    for s in SIDES:
        b.kraftstoff(s * 24, -1.20, s)
        b.hydraulik(s * 142, -1.20, -s)
        b.zuendung(s * 78, -1.34, 41), b.zuendung(s * 104, -1.34, 43)
        b.steuerung(s * 160, -1.20, s, 101 + s)
        b.stell(s * 20, -2.34), b.stell(s * 92, -2.34), b.stell(s * 128, -2.34), b.stell(s * 164, -2.34)
        b.ring(-2.66, 6 if s > 0 else -174, 174 if s > 0 else -6, 9)


@innen('vortex', [vortex_kern, vortex_technik], [f for n, f in B_PARTS.items() if n.startswith('vortex_') and not any(w in n for w in ('_kern', '_technik', 'sichel', 'lenk', 'ruder'))], lambda a, z: WIND.r(a, z) - 0.115 if z > -1.72 else 1.000)
def _(b):
    """Pumps and bottles on the case between the ducts, actuators on the barrel."""
    for a, z in ((105, 0.86), (70, -0.02), (200, 0.86), (160, -0.02))[:4 if Q else 2]:
        b.hydraulik(a, z, 1)
    for a, z in ((145, 0.86), (105, -0.02), (230, 0.86), (250, -0.02))[:4 if Q else 2]:
        b.flasche(a, z, 0.30)
    for a in (55, 145, 235, 325):
        b.stell(a, -2.36)
        if Q:
            b.stell(a + 45, -2.36)
    b.ring(-2.58, 6, 174, 9), b.ring(-2.58, -174, -6, 9)


@innen('khepra', [khepra_kern, khepra_technik], [f for n, f in B_PARTS.items() if n.startswith('khepra_') and not any(w in n for w in ('_kern', '_technik', '_buegel', 'haube', 'kuehler', 'lenk', 'ruder'))],
       lambda a, z: (1.000 if z < -1.84 else 0.960 if -0.95 < z < 1.40 and abs((a + 180) % 360 - 180) < 92 else KHEPRA.r(a, z) - 0.115))
def _(b):
    """Fuel and ignition round the cans, pumps and bottles between the joints, actuators on the barrel."""
    for s in SIDES:
        b.kraftstoff(s * 30, -1.42, s)
        b.zuendung(s * 78, -1.50, 51), b.zuendung(s * 104, -1.50, 53)
        if Q:
            b.hydraulik(s * 142, -1.42, -s)
            b.flasche(s * 128, 0.95, 0.28), b.flasche(s * 128, 0.02, 0.28)
        b.stell(s * 20, -2.48), b.stell(s * 92, -2.48), b.stell(s * 128, -2.48), b.stell(s * 164, -2.48)
        b.ring(-2.62, 6 if s > 0 else -174, 174 if s > 0 else -6, 9)


@innen('bastion', [bastion_kern, bastion_technik], [f for n, f in B_PARTS.items() if n.startswith('bastion_') and not any(w in n for w in ('_kern', '_technik', 'tor', 'lenk', 'ruder'))], lambda a, z: 1.060 if z > -2.72 else 1.120)
def _(b):
    """Pumps, bottles and ignition on the shafts beside the valleys."""
    for a in (24, 66, 114, 156, 204, 246, 294, 336)[:8 if Q else 4]:
        b.flasche(a, -0.66, 0.30)
    for a in (30, 150, 210, 330)[:4 if Q else 2]:
        b.hydraulik(a, 1.84, 1), b.zuendung(a, 0.62, 61 + a)


@innen('silex', [silex_kern, silex_technik], [f for n, f in B_PARTS.items() if n.startswith('silex_') and not any(w in n for w in ('_kern', '_technik', '_schiene', 'segel', 'lenk', 'ruder'))], lambda a, z: SILEX.r(a, z) - (0.130 if -1.46 < z < 1.60 else 0.060))
def _(b):
    """Ignition beside the burner, pumps and actuators round the turbine and the barrel."""
    for a in (0, 120, 240):
        b.zuendung(a + 24, -0.30, 71 + a), b.stell(a + 60, -2.72), b.stell(a + 32, -2.72), b.stell(a + 88, -2.72)
        if Q:
            b.flasche(a + 36, -1.62, 0.26), b.flasche(a + 84, -1.62, 0.26)
    b.kraftstoff(150, -1.72, 1), b.kraftstoff(210, -1.72, -1)


@innen('vesper', [vesper_kern, vesper_technik], [f for n, f in B_PARTS.items() if n.startswith('vesper_') and not any(w in n for w in ('_kern', '_technik', '_sichel', 'blatt', 'bauch', 'lenk', 'ruder'))], lambda a, z: VESPER.r(a, z) - (0.130 if -1.90 < z < 1.42 else 0.060))
def _(b):
    """Ignition round the burner, pumps behind the fan, actuators on the turbine and the barrel."""
    for s in SIDES:
        b.zuendung(s * 84, 0.06, 81 + s), b.stell(s * 60, -2.86), b.stell(s * 120, -2.86), b.stell(s * 22, -1.60)
        b.kraftstoff(s * 64, 1.86, s), b.steuerung(s * 118, 1.90, s, 83)
        if Q:
            b.flasche(s * 150, -1.44, 0.28), b.hydraulik(s * 152, 1.90, -s)


@innen('halo', [halo_kern, halo_technik], [f for n, f in B_PARTS.items() if n.startswith('halo_') and not any(w in n for w in ('_kern', '_technik', 'segel', 'blatt', 'lenk', 'ruder'))], lambda a, z: 0.486 if z < 1.60 else 0.460)
def _(b):
    """Actuators on the barrel, a loom round its end."""
    for a in (30, 105, 210, 285):
        b.stell(a, -2.86)
    if Q:
        b.ring(-2.74, 6, 174, 5), b.ring(-2.74, -174, -6, 5)


@innen('cyclone', [cyclone_kern, cyclone_technik], [f for n, f in B_PARTS.items() if n.startswith('cyclone_') and not any(w in n for w in ('_kern', '_technik', 'blatt', 'lenk', 'ruder', 'finne', 'kufe'))], lambda a, z: TARN.r(a, z) - 0.060 if z < -0.80 else 0.40)
def _(b):
    """Fuel and ignition round the burner, actuators round the turbine."""
    for s in SIDES:
        b.kraftstoff(s * 42, -1.20, s), b.stell(s * 22, -1.72)
        if Q:
            b.steuerung(s * 138, -1.24, s, 73), b.stell(s * 92, -1.72), b.stell(s * 158, -1.72)


@innen('volt', [volt_kern, volt_technik], [f for n, f in B_PARTS.items() if n.startswith('volt_') and not any(w in n for w in ('_kern', '_technik', 'gitter', 'lenk', 'ruder'))], lambda a, z: VOLT.r(a, z) - 0.060 if z > 1.75 or z < -1.80 else 0.30)
def _(b):
    """Pumps and ignition behind the fan, actuators round the turbine."""
    for s in SIDES:
        b.kraftstoff(s * 52, 2.06, s), b.stell(s * 24, -2.12)
        if Q:
            b.zuendung(s * 88, 2.10, 91 + s), b.steuerung(s * 128, 2.06, s, 93), b.stell(s * 50, -2.12)
            b.flasche(s * 156, 2.06, 0.28), b.stell(s * 142, -2.12), b.stell(s * 166, -2.12)
