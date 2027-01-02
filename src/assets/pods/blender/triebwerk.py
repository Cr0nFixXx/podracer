# Engines of the racers with an architecture of their own and the sterns of their gondolas (plan step 3ZC, issue 32). All designs are our own.
#
#   blender -b -P src/assets/pods/blender/triebwerk.py -- src/assets/kits/triebwerk.json [--only widder_motor]
#
#   The flaps, rudders and the stern of the Widder W-3 stand here, the engines of the four samples in bauart.py, those of block A in block_a.py
#
# Space of an engine: x right, y up, z forward, metres, origin on its axis. What turns (wheels) is built in podCells3.ts.
# Space of a flap: origin on the hinge, x along the hinge, y away from the engine, z forward. A flap lies in z < 0.
# Space of a rudder: x along its post from the root outwards, y across, z forward.
import os
exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'werkbank.py')).read(), 'werkbank.py', 'exec'))


# ---------------------------------------------------------------- more solids
def loft(rows, m=None, worn=()):
    """solid through outlines with the same number of corners"""
    n = len(rows[0])
    v = [p for r in rows for p in r]
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(rows) - 1) for i in range(n)]
    return raw(v, f + [list(range(n))[::-1], list(range((len(rows) - 1) * n, len(rows) * n))], m, worn)


def snake(path, r, n=None, m=None):
    """round body along a path, `r` = radius at 0 … 1"""
    n = n or by(7, 12, 20)
    P = [Vector(p) for p in path]
    v, N = [], None
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        N = t.orthogonal().normalized() if N is None else (N - t * N.dot(t)).normalized()
        B, q = t.cross(N), r(i / (len(P) - 1))
        v.append([p + (N * cos(j / n * TAU) + B * sin(j / n * TAU)) * q for j in range(n)])
    return loft(v, m)


def slab(line, y0, y1, m=None, shrink=1.0):
    """plate lying in the skin: outline (x, distance behind the hinge), from height y0 to y1"""
    return prism(line, y0, y1, (m or Matrix()) @ TOY, shrink)


def arc(r, a0, a1, z0, z1, th, m=None, k=None, r2=None):
    """curved plate round the axis, angles in degrees from the top towards +x"""
    k = k or max(2, int(abs(a1 - a0) / by(24, 12, 6)))
    r2 = r if r2 is None else r2
    A = [rad(a0 + (a1 - a0) * i / k) for i in range(k + 1)]
    rows = [[(sin(a) * (q + d), cos(a) * (q + d), z) for a, d in [(a, 0) for a in A] + [(a, -th) for a in reversed(A)]] for q, z in ((r, z0), (r2, z1))]
    return loft(rows, m)


def facet(q, th, gap, lift=0.0):
    """armour plate on four or more corners, a joint wide `gap` left all round"""
    P = [Vector(p) for p in q]
    n = Vector()
    for i in range(len(P)):
        n += P[i].cross(P[(i + 1) % len(P)])
    n.normalize()
    I = []
    for i, p in enumerate(P):
        u, w = (P[i - 1] - p).normalized(), (P[(i + 1) % len(P)] - p).normalized()
        I.append(p + (u + w) * (gap / max(0.3, u.cross(w).length)))
    c = len(P)
    return raw([p + n * (lift - th) for p in I] + [p + n * lift for p in I], [list(range(c))[::-1], list(range(c, 2 * c))] + [(i, (i + 1) % c, c + (i + 1) % c, c + i) for i in range(c)])


def armour(rows, paint, th=0.035, gap=0.007, lift=0.0, skip=()):
    """faceted hull: one plate per side and bay, `paint(bay, side)` = key or None"""
    n = len(rows[0])
    for j in range(len(rows) - 1):
        for i in range(n):
            k = None if (j, i) in skip else paint(j, i)
            if k:
                a, b, c, d = rows[j][i], rows[j][(i + 1) % n], rows[j + 1][(i + 1) % n], rows[j + 1][i]
                put(facet((a, b, c, d), th, gap, lift), k, bev=0.006, segs=by(1, 1, 2))
                if Q == 2 and (i + j) % 2 == 0:
                    C = (Vector(a) + Vector(b) + Vector(c) + Vector(d)) / 4
                    nn = (Vector(c) - Vector(a)).cross(Vector(d) - Vector(b)).normalized()
                    for p in (a, b, c, d):
                        w = Vector(p).lerp(C, 0.16) + nn * lift
                        bolt(Matrix.Translation(w) @ nn.to_track_quat('Z', 'Y').to_matrix().to_4x4(), 0.009, 0.006)


def octagon(w, h, y, z, a=0.55, b=0.12):
    """cross section with a sharp ridge on both flanks"""
    return [(w, y + b * h, z), (w * a, y + h, z), (-w * a, y + h, z), (-w, y + b * h, z), (-w, y - b * h, z), (-w * a, y - h * 0.86, z), (w * a, y - h * 0.86, z), (w, y - b * h, z)]


def flange(r, z, t=0.05, h=0.05, key='steel', alloy='titan', bolts=(0, 14, 28), m=None, n=None):
    put(lathe([(r - 0.03, z - t / 2), (r + h, z - t / 2), (r + h, z + t / 2), (r - 0.03, z + t / 2)], n or by(16, 32, 56), m, True), key, alloy, 0.005 if Q else 0)
    for i in range(by(*bolts)):
        a = i / by(*bolts) * TAU
        bolt((m or Matrix()) @ T(cos(a) * (r + h * 0.45), sin(a) * (r + h * 0.45), z + t / 2), 0.012, 0.012, 'chrome', 'polished')


def mouth(p, d, r, key='steel', alloy='burnt'):
    """open end of a pipe"""
    m = Matrix.Translation(p) @ Vector(d).to_track_quat('Z', 'Y').to_matrix().to_4x4()
    if Q:
        put(lathe([(r * 0.82, -0.03), (r * 1.12, -0.03), (r * 1.12, 0.012), (r * 0.82, 0.012)], by(8, 14, 24), m, True), key, alloy, 0.003 if Q == 2 else 0)
    put(lathe([(0, 0.0), (r * 0.84, 0.0), (r * 0.84, 0.004), (0, 0.004)], by(8, 14, 24), m), 'dark')


# ================================================================ flaps and rudders of the Widder W-3 (its engine: bauart.py)
def widder_schild():
    """Ram shield, hinged in front: two layers of plate, a frame of ribs, vents, a worn striking edge."""
    L = [(-0.42, 0.0), (0.44, 0.0), (0.56, 0.42), (0.52, 1.62), (0.24, 1.86), (-0.28, 1.62), (-0.46, 0.80)]
    put(slab(L, -0.05, 0.0), 'hull', bev=0.012)
    in1 = [(-0.33, 0.12), (0.36, 0.12), (0.44, 0.48), (0.42, 0.98), (-0.36, 0.86)]
    put(slab(in1, 0.0, 0.030), 'hull2', bev=0.010)
    put(slab([(-0.35, 0.96), (0.42, 1.08), (0.41, 1.54), (0.20, 1.72), (-0.21, 1.52)], 0.0, 0.026), 'hull', bev=0.010)
    for i in range(by(4, 7, 7)):   # slanted armour lamellae on the front field
        z = 0.20 + i * 0.68 / (by(4, 7, 7) - 1)
        put(box(0.64 + 0.10 * z, 0.014, 0.074, T(0.02, 0.046, -z) @ R('X', rad(20)) @ R('Y', rad(-4))), 'steel' if i % 3 == 1 else 'hull', 'graphite', 0.003 if Q else 0)
    for i in range(by(0, 5, 5)):
        put(slab([(-0.16, 1.14 + i * 0.075), (0.24, 1.20 + i * 0.075), (0.24, 1.235 + i * 0.075), (-0.16, 1.175 + i * 0.075)], 0.020, 0.040), 'dark', bev=0.003 if Q == 2 else 0)
    put(slab([(0.50, 1.66), (0.24, 1.90), (-0.30, 1.655), (-0.27, 1.58), (0.235, 1.80), (0.48, 1.60)], -0.058, 0.012), 'steel', 'graphite', 0.008 if Q else 0)
    for x in (-0.24, 0.10, 0.40):
        put(box(0.035, 0.07, 1.30, T(x, -0.082, -0.76)), 'steel', 'graphite', 0.006 if Q else 0)
    for z in (0.20, 0.62, 1.04, 1.42):
        put(box(0.80, 0.055, 0.03, T(0.03, -0.076, -z)), 'steel', 'graphite', 0.005 if Q else 0)
    for x in (-0.30, 0.02, 0.34):
        put(rod(0.032, 0.17, T(x, -0.03, 0) @ TOX, by(7, 12, 22)), 'steel', 'polished')
    for x, z in ((-0.36, 0.06), (0.38, 0.06), (0.48, 0.55), (0.47, 1.2), (-0.38, 0.72), (-0.30, 1.3)) if Q else ():
        bolt(T(x, 0.0, -z) @ TOY, 0.022, 0.012)


def widder_nacken():
    """Neck plate over the hot stages: a fork of two blades."""
    L = [(-0.44, 0), (0.44, 0), (0.50, 0.34), (0.44, 1.10), (0.30, 1.22), (0.13, 1.02), (0.10, 0.62), (-0.10, 0.62), (-0.13, 1.02), (-0.30, 1.22), (-0.44, 1.10), (-0.50, 0.34)]
    put(slab(L, -0.045, 0.0), 'hull2', bev=0.011)
    for s in SIDES:
        put(slab([(s * 0.16, 0.14), (s * 0.38, 0.14), (s * 0.42, 0.36), (s * 0.37, 0.98), (s * 0.29, 1.05), (s * 0.20, 0.92)], 0.0, 0.026), 'hull', bev=0.009)
        put(box(0.03, 0.06, 0.92, T(s * 0.29, -0.074, -0.56)), 'steel', 'graphite', 0.005 if Q else 0)
        put(rod(0.03, 0.2, T(s * 0.28, -0.03, 0) @ TOX, by(7, 12, 22)), 'steel', 'polished')
    for z in (0.16, 0.44):
        put(box(0.82, 0.05, 0.028, T(0, -0.068, -z)), 'steel', 'graphite', 0.005 if Q else 0)


def widder_lenk():
    """Steering flap on the flank of the stern: a louvred plate."""
    put(slab([(-0.27, 0), (0.27, 0), (0.30, 0.20), (0.22, 0.86), (-0.22, 0.86), (-0.30, 0.20)], -0.032, 0.0), 'hull', bev=0.009)
    for i in range(by(3, 6, 8)):
        z = 0.20 + i * 0.52 / (by(3, 6, 8) - 1)
        put(box(0.36, 0.022, 0.045, T(0, 0.012, -z) @ R('X', rad(-24))), 'dark' if i % 2 else 'steel', 'graphite', 0.003 if Q == 2 else 0)
    for x in (-0.16, 0.16):
        put(box(0.026, 0.05, 0.66, T(x, -0.052, -0.42)), 'steel', 'graphite')
        put(rod(0.024, 0.15, T(x, -0.022, 0) @ TOX, by(7, 12, 22)), 'steel', 'polished')


def widder_ruder():
    """Rudder behind the fin: a wedge with a horn balance and a torque tube."""
    put(raw([(0.02, -0.030, 0), (0.02, 0.030, 0), (0.86, 0.020, 0), (0.86, -0.020, 0), (0.02, -0.007, -0.46), (0.02, 0.007, -0.46), (0.98, 0.006, -0.36), (0.98, -0.006, -0.36)],
            [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]), 'hull2', bev=0.005)
    put(raw([(0.86, -0.020, 0.06), (0.86, 0.020, 0.06), (0.96, 0.010, 0.02), (0.96, -0.010, 0.02), (0.86, -0.018, -0.30), (0.86, 0.018, -0.30), (1.0, 0.006, -0.34), (1.0, -0.006, -0.34)],
            [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]), 'steel', 'polished')
    put(rod(0.027, 0.90, T(0.45, 0, 0.0) @ TOX, by(7, 12, 22)), 'steel', 'polished')
    for x in (0.12, 0.44, 0.76) if Q else ():
        put(lathe([(0.026, -0.03), (0.040, -0.03), (0.040, 0.03), (0.026, 0.03)], by(7, 12, 22), T(x, 0, 0) @ TOX, True), 'dark')


# ================================================================ sterns of the four gondolas (rear plane of the tub: z = 0, they stand out behind it)
def widder_heck():
    """Two cooling fans behind a guard in a cast frame, upright stacks on the corners, a small curled horn on both sides."""
    O = Opening(0.70, 0.36, 0.36, 4.2)
    c = by(24, 44, 80)
    put(frame(O.line(-0.015, c), O.line(0.075, c), -0.13, 0.03), 'steel', 'graphite', 0.014)
    put(prism(O.line(0.07, c), -0.012, 0.0), 'dark')
    for s in SIDES:
        F = T(s * 0.32, 0.0, -0.06)
        put(lathe([(0.225, -0.05), (0.262, -0.05), (0.262, 0.05), (0.225, 0.05)], by(14, 30, 52), F, True), 'steel', 'graphite', 0.005 if Q else 0)
        for i in range(by(6, 9, 9)):
            put(blade(0.05, 0.222, (0.09, 0.12), (0.9, 1.2), 0.10, F @ R('Z', i / by(6, 9, 9) * TAU)), 'copper', 'brass')
        put(lathe([(0, -0.045), (0.055, -0.035), (0.062, 0.03), (0, 0.03)], by(8, 18, 32), F), 'dark', 'graphite')
        for q in by((0.15,), (0.10, 0.165), (0.085, 0.13, 0.175)):
            put(hoop(q, 0.007, F @ T(0, 0, -0.062), by(12, 28, 48), by(4, 6, 10)), 'chrome')
        for i in range(4):
            put(rod(0.007, 0.46, F @ T(0, 0, -0.066) @ R('Z', i * math.pi / 4) @ TOX, 5), 'chrome')
        # stack: out of the frame, up, a flap on its mouth
        pts = [(s * 0.62, 0.18, -0.06), (s * 0.70, 0.22, -0.18), (s * 0.70, 0.60, -0.20), (s * 0.72, 0.86, -0.26)]
        put(tube(pts, 0.062, None, by(7, 12, 20), 0.12), 'steel', 'burnt')
        mouth(pts[-1], Vector(pts[-1]) - Vector(pts[-2]), 0.062)
        put(lathe([(0.066, -0.17), (0.092, -0.17), (0.092, 0.17), (0.066, 0.17)], by(8, 16, 28), T(s * 0.70, 0.45, -0.19) @ TOY, True), 'hull2', bev=0.005 if Q else 0)
        for i in range(by(0, 4, 5)):
            put(box(0.03, 0.045, 0.012, T(s * 0.70, 0.33 + i * 0.065, -0.284)), 'dark')
        k = by(14, 32, 64)
        path = []
        for i in range(k + 1):
            t = i / k
            a, q = rad(60 + 330 * t), 0.21 - 0.115 * t
            path.append((s * (0.74 + 0.24 * t), -0.10 + sin(a) * q, -0.16 + cos(a) * q))
        put(snake(path, lambda t: (0.066 * (1 - t) ** 0.7 + 0.010) * (1 + (0.07 * abs(sin(t * 40)) if Q else 0)), by(6, 10, 18)), 'steel', 'titan')


for script in ('bausatz.py', 'bauart.py', 'block_a.py', 'gabbro.py', 'klappen.py', 'karosserie.py', 'block_b.py', 'muster.py', 'tragwerk.py', 'leitwerk.py'):
    exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), script)).read(), script, 'exec'))

# fifth draft: wider and longer flaps
for name, sx, sz in (('widder_schild', 1.16, 1.06), ('widder_nacken', 1.14, 1.10), ('widder_lenk', 1.20, 1.12), ('widder_ruder', 1.14, 1.0), ('nautil_lenk', 1.20, 1.16)):
    globals()[name] = grown(globals()[name], sx, sz)
# one idea per racer, larger once more (3ZZE)
exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'schwingen.py')).read(), 'schwingen.py', 'exec'))
# racers of block C, built like those of block B
exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'block_c.py')).read(), 'block_c.py', 'exec'))
# and those of block D
exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'block_d.py')).read(), 'block_d.py', 'exec'))
# the last three, two of them of their own build (block E)
exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'block_e.py')).read(), 'block_e.py', 'exec'))

PARTS = {f.__name__: f for f in (widder_motor, widder_technik, widder_brenner, widder_leit, widder_schild, widder_nacken, widder_lenk, widder_ruder, widder_ramme,
                                 nautil_motor, nautil_technik, nautil_rohr, nautil_kuehler, nautil_kammer1, nautil_kammer2, nautil_kammer3, nautil_lenk, nautil_ruder,
                                 kestrel_motor, kestrel_technik, kestrel_kieme, kestrel_feder1, kestrel_feder2, kestrel_canard, kestrel_ruder,
                                 helix_motor, helix_technik, helix_blatt, helix_ruder, widder_heck, nautil_heck, helix_heck, kestrel_heck,
                                 cinder_motor, cinder_technik, cinder_schild, cinder_lenk, cinder_ruder, aurora_motor, aurora_technik, aurora_klinge, aurora_lenk, aurora_ruder,
                                 gabbro_motor, gabbro_technik, gabbro_kopf, gabbro_schaufel, gabbro_finne, gabbro_lenk, gabbro_ruder, gabbro_heck, *KLAPPEN, ironclad_motor, ironclad_technik, ironclad_luke, ironclad_lenk, ironclad_ruder)}
# The single-file build has 1,100 MB of heap (tools/build.mjs), 4.4 MB of parts were too much for it: steps of a millimetre, and no
# step of their own for „Extrem" until the parts are out of the script
ROUND = (8, 2, 16)
SOIL = dict(steel=0.27, dark=0.18, copper=0.30, chrome=0.10, hull=0.10, hull2=0.12)
PARTS.update(B_PARTS)
PARTS.update(M_PARTS)
PARTS.update(TRAG_PARTS)
PARTS.update(L_PARTS)
PARTS.update(V_PARTS)
exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'innenleben.py')).read(), 'innenleben.py', 'exec'))
PARTS.update(I_PARTS)
SHARED = tuple(PARTS)
# triangles of the fourth step
FAR = dict(widder_technik=420, nautil_technik=420, kestrel_technik=420, helix_technik=420, widder_motor=2900, widder_brenner=560, widder_ramme=420, widder_schild=130, widder_nacken=100, widder_lenk=60, widder_ruder=40, nautil_motor=2700, nautil_rohr=190, nautil_kuehler=140, nautil_kammer1=150, nautil_kammer2=150,
           nautil_kammer3=150, nautil_lenk=60, nautil_ruder=40, kestrel_motor=4900, kestrel_kieme=60, kestrel_feder1=110, kestrel_feder2=110, kestrel_canard=60, kestrel_ruder=40, helix_motor=2900, helix_blatt=90, helix_ruder=40,
           cinder_motor=2900, cinder_technik=420, cinder_schild=130, cinder_lenk=60, cinder_ruder=40, aurora_motor=2900, aurora_technik=420, aurora_klinge=90, aurora_lenk=60, aurora_ruder=40,
           gabbro_motor=1900, gabbro_technik=300, gabbro_kopf=420, gabbro_schaufel=130, gabbro_finne=150, **{f.__name__: 150 for f in KLAPPEN}, gabbro_lenk=60, gabbro_ruder=40, ironclad_motor=1500, ironclad_technik=300, ironclad_luke=110, ironclad_lenk=50, ironclad_ruder=40)
FAR.update(B_FAR)
FAR.update(M_FAR)
FAR.update(TRAG_FAR)
FAR.update({n: 90 for n in V_PARTS}, helix_blatt=110, aurora_klinge=110, boreas_klappe1=130, boreas_klappe2=130, stiletto_klappe1=90, stiletto_klappe2=90, stiletto_unterklappe1=90, stiletto_unterklappe2=90)
run()
