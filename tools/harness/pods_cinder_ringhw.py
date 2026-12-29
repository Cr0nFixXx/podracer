"""Cinder CX-32, Schritt 3C-3b: die Hardware unter dem Segmentring, modelliert in Blender (nur Daten, noch nicht im Spiel).

Aufruf (auf den Render-Rechnern, headless):
    PYTHONDONTWRITEBYTECODE=1 blender -b --factory-startup -P tools/harness/pods_cinder_ringhw.py -- \
        --out src/assets/pods/cinder-ringhw.json [--preview /root/out/ringhw]

Teile (je Segment k = 0..3, Winkel 45/135/225/315 Grad; Koordinaten im Motorrahmen wie `cinder-segring.json`):
  bock{k}      Lagerboecke auf der Innenwand (statisch in der Huelle), je Segment vier (vorn und hinten, links und rechts)
  mount{k}     vier Lagerzapfen unter der Haut des Segments (drehen starr mit dem Segment um den Pol)
  lo{k}_{s}    unteres Lenkerglied (s = 0..3: vorn links, vorn rechts, hinten links, hinten rechts), dreht um den Bockpunkt B
  up{k}_{s}    oberes Lenkerglied, dreht um sein eigenes Zentrum C (siehe unten)
  vent{k}      Lamellenpaket (Ersatz fuer die Luefter und Lamellen der alten Tonnenpaneele), statisch
  strip        rote Fugenleiste in den vier Fugen auf der Innenwand, statisch
Werkstoffart in `mask.w` (Byte = Art * 16): 0 dunkel, 1 Stahl, 2 Chrom, 3 Kupfer, 4 Messing (wie `flapHardwareMaterial`), 5 rotes Leuchtband.

Mechanik. Alles liegt in der Ebene (z, h) senkrecht zur Tangente des Segments (h = Abstand entlang der Segmentmitte nach aussen, t = Tangente):
eine Drehung um die Tangentenachse bewegt nur (z, h), t bleibt. Das Segment dreht um den Pol (z 0,57, r 1,261) um den Winkel a (bis `A_MAX`).
Ein Lenker ist ein Zweigelenk B - K - S (B auf dem Bock, S unter dem Segment). Der Spiel-Code kennt nur starre Drehungen je Stueck
(`tagHardwarePiece`), also wird das Zweigelenk durch zwei starre Drehungen genaehert: das untere Glied dreht um B mit dem Faktor `g_l`,
das obere Glied um ein Zentrum C mit dem Faktor `g_u` (je mal dem Segmentwinkel). C und die Faktoren rechnet dieses Skript aus (Anpassung an den
echten Weg des Knies bei neun Winkeln) und schreibt sie samt den Restfehlern in die Metadaten; der Modultest rechnet sie nach.
Das obere Glied kann nicht starr mit dem Segment drehen: sein Knie wuerde mit dem Segment um die volle Hebung steigen (rund 150 mm), das untere
Glied (120 mm) kann dort nicht folgen.
"""
import argparse
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import pods_mesh_io as pio  # noqa: E402

# ------------------------------------------------------------------ Zahlen aus src/game/podSegRing.ts / podRing.ts (der Modultest vergleicht sie mit den Metadaten)
SURFACE = [(1.407, 1.113), (1.681, 1.290), (2.582, 1.311), (2.616, 1.211)]  # (z, r) Flaeche der Tonne
LINER = [(1.31, 1.064), (1.66, 1.166), (2.5, 1.2), (2.61, 1.246), (3.05, 1.227)]  # (z, r) dunkle Innenwand (3C-3a)
RING = {"z0": 1.56, "z1": 2.55, "gap": 0.004, "thick": 0.03, "centers": [45.0, 135.0, 225.0, 315.0], "rib": 0.004, "ribH": 0.04}
CROSS_RIBS = [1.84, 2.10, 2.36]
RING_GAIN = 0.11
SERVO_MAX = 1.05 * 1.06
A_MAX = RING_GAIN * SERVO_MAX

# ------------------------------------------------------------------ Entwurfswerte der Hardware
U = 0.10                    # Stationen bei +-0,10 des halben Segmentwinkels (zwischen den Laengsrippen bei +-0,42)
T_OFF = 0.0045              # unteres Glied bei t_s - 4,5 mm, oberes bei t_s + 4,5 mm
BAR_W, BAR_TH = 0.008, 0.012
EYE_R, PIN_R = 0.010, 0.0035
CLEAR_B = 0.018             # Zapfenhoehe ueber der Wand (B): Platte 8 mm + 2 mm Luft + Auge
CLEAR_S = 0.026             # Zapfenabstand unter der Haut (S): wie B, dazu 8 mm, weil die Lasche in Schieberichtung ueber das Nennauge hinausragt
STATIONS = [  # Name, z des Bockzapfens, Laenge in z bis zum Knie (nur Entwurf), Seite, Kniehoehe als Anteil des Raums
    ("fl", 1.690, 0.125, -1, 0.3),
    ("fr", 1.690, 0.125, +1, 0.3),
    ("rl", 2.150, 0.170, -1, 0.3),
    ("rr", 2.150, 0.170, +1, 0.3),
]
VENT = {"z": 1.97, "len": 0.196, "half_t": 0.12, "h": 0.030}
STRIP = {"z0": 1.62, "z1": 2.50, "w": 0.012, "th": 0.005}
KIND = {"dark": 0, "steel": 1, "chrome": 2, "copper": 3, "brass": 4, "red": 5}
KIND_SCALE = 16

LODS = {
    "fine": dict(segs=16, bevel=1, bolts=True, heads=True, slats=7, eyes=True, cheeks=True, mount=True, vent=True),
    "mid": dict(segs=10, bevel=0, bolts=False, heads=True, slats=5, eyes=True, cheeks=True, mount=True, vent=True),
    "coarse": dict(segs=6, bevel=0, bolts=False, heads=False, slats=0, eyes=False, cheeks=False, mount=False, vent=False),
}


def interp(pts, z):
    if z <= pts[0][0]:
        return pts[0][1]
    for (za, ra), (zb, rb) in zip(pts, pts[1:]):
        if z <= zb:
            return ra + (rb - ra) * (z - za) / (zb - za)
    return pts[-1][1]


def ring_r(z):
    return interp(SURFACE, z)


def liner_r(z):
    return interp(LINER, z)


def h_liner(z, t):
    return math.sqrt(max(liner_r(z) ** 2 - t * t, 0.0))


def h_in(z, t):
    return math.sqrt(max((ring_r(z) - RING["thick"]) ** 2 - t * t, 0.0))


def theta_half(z):
    return math.pi / 4 - (RING["gap"] / 2) / ring_r(z)


POLE = (RING["z0"] - (RING["z1"] - RING["z0"]), (ring_r(RING["z0"]) + ring_r(RING["z1"])) / 2)  # (z, h) des Pols


# ------------------------------------------------------------------ Mechanik in der Ebene (z, h)
def rot(p, c, a):
    ca, sa = math.cos(a), math.sin(a)
    dz, dh = p[0] - c[0], p[1] - c[1]
    return (c[0] + dz * ca - dh * sa, c[1] + dz * sa + dh * ca)


def dist(a, b):
    return math.hypot(a[0] - b[0], a[1] - b[1])


def ang(v):
    return math.atan2(v[1], v[0])


def wrap(a):
    return (a + math.pi) % (2 * math.pi) - math.pi


def knee(B, L1, S, L2, prev):
    d = dist(B, S)
    if d > L1 + L2 - 1e-9 or d < abs(L1 - L2) + 1e-9:
        raise ValueError("Lenker erreicht den Hub nicht: Abstand %.4f, Laengen %.4f + %.4f" % (d, L1, L2))
    a = (L1 * L1 - L2 * L2 + d * d) / (2 * d)
    h = math.sqrt(max(L1 * L1 - a * a, 0.0))
    ex = ((S[0] - B[0]) / d, (S[1] - B[1]) / d)
    px, py = B[0] + a * ex[0], B[1] + a * ex[1]
    c1 = (px - h * ex[1], py + h * ex[0])
    c2 = (px + h * ex[1], py - h * ex[0])
    return c1 if dist(c1, prev) < dist(c2, prev) else c2


def solve_station(name, zb, L, side, kfrac=0.5):
    th = theta_half(zb)
    t_s = ring_r(zb) * math.sin(side * U * th)
    t_l, t_u = t_s - T_OFF, t_s + T_OFF
    B = (zb, h_liner(zb, t_l) + CLEAR_B)
    S0 = (zb, h_in(zb, t_u) - CLEAR_S)
    zk = zb + L
    K0 = (zk, h_liner(zk, t_s) + kfrac * (h_in(zk, t_s) - h_liner(zk, t_s)))
    L1, L2 = dist(B, K0), dist(S0, K0)
    AS = [A_MAX * i / 8 for i in range(9)]
    Ss = [rot(S0, POLE, a) for a in AS]
    Ks = [K0]
    for S in Ss[1:]:
        Ks.append(knee(B, L1, S, L2, Ks[-1]))
    # unteres Glied: ein Faktor g_l, Drehung um B
    g0 = wrap(ang((Ks[-1][0] - B[0], Ks[-1][1] - B[1])) - ang((K0[0] - B[0], K0[1] - B[1]))) / A_MAX

    def err_l(g):
        return max(dist(rot(K0, B, g * a), k) for a, k in zip(AS, Ks))

    g_l = min((g0 * (0.6 + 0.8 * i / 800) for i in range(801)), key=err_l)
    # oberes Glied: Zentrum C und Faktor g_u; S und K sollen dem echten Weg folgen
    psi = wrap(ang((Ks[-1][0] - Ss[-1][0], Ks[-1][1] - Ss[-1][1])) - ang((K0[0] - S0[0], K0[1] - S0[1])))
    c, s = math.cos(psi), math.sin(psi)
    # (I - R) C = S1 - R S0
    rx, ry = Ss[-1][0] - (c * S0[0] - s * S0[1]), Ss[-1][1] - (s * S0[0] + c * S0[1])
    m00, m01, m10, m11 = 1 - c, s, -s, 1 - c
    det = m00 * m11 - m01 * m10
    C = ((m11 * rx - m01 * ry) / det, (-m10 * rx + m00 * ry) / det)

    Kl = [rot(K0, B, g_l * a) for a in AS]  # der Weg, den das untere Glied wirklich nimmt: nur die Luecke zwischen den Augen ist sichtbar

    def cost(p):
        cz, ch, g = p
        return max(max(dist(rot(S0, (cz, ch), g * a), S), dist(rot(K0, (cz, ch), g * a), K)) for a, S, K in zip(AS, Ss, Kl))

    p = [C[0], C[1], psi / A_MAX]
    best = cost(p)
    step = [0.02, 0.02, 0.4]
    for _ in range(600):
        improved = False
        for i in range(3):
            for sg in (-1, 1):
                q = list(p)
                q[i] += sg * step[i]
                v = cost(q)
                if v < best - 1e-12:
                    p, best, improved = q, v, True
        if not improved:
            step = [x * 0.7 for x in step]
            if step[0] < 1e-7:
                break
    C, g_u = (p[0], p[1]), p[2]
    gaps = [dist(Kl[i], rot(K0, C, g_u * a)) for i, a in enumerate(AS)]
    s_err = [dist(rot(S0, C, g_u * a), S) for a, S in zip(AS, Ss)]

    def lug(points, nominal):
        """Lasche (Stadion) im Rahmen des oberen Glieds (Pose a = 0): enthaelt jeden wahren Zapfenort. points: wahre Orte der Zapfen in Weltkoordinaten (z, h) je Winkel."""
        us = []
        for a, P in zip(AS, points):
            q = rot(P, C, -g_u * a)  # Weltpunkt zurueck in den Rahmen des Glieds
            us.append((q[0] - nominal[0], q[1] - nominal[1]))
        mx, my = sum(u[0] for u in us) / len(us), sum(u[1] for u in us) / len(us)
        cxx = sum((u[0] - mx) ** 2 for u in us)
        cyy = sum((u[1] - my) ** 2 for u in us)
        cxy = sum((u[0] - mx) * (u[1] - my) for u in us)
        th = 0.5 * math.atan2(2 * cxy, cxx - cyy)
        ax = (math.cos(th), math.sin(th))
        pe = (-ax[1], ax[0])
        ps = [u[0] * ax[0] + u[1] * ax[1] for u in us]
        qs = [u[0] * pe[0] + u[1] * pe[1] for u in us]
        pc, qc = (max(ps) + min(ps)) / 2, (max(qs) + min(qs)) / 2
        half = (max(ps) - min(ps)) / 2 + 0.0015
        spread = (max(qs) - min(qs)) / 2
        return {
            "c": [ax[0] * pc + pe[0] * qc, ax[1] * pc + pe[1] * qc],  # Mitte der Lasche, Versatz von der Nennlage (z, h)
            "axis": [ax[0], ax[1]],
            "half": half,
            "radius": max(EYE_R, spread + PIN_R + 0.003),
            "spread": spread,
            "path": [list(u) for u in us],
        }

    lugS = lug(Ss, S0)
    lugK = lug(Kl, K0)
    return {
        "name": name, "side": side, "t": t_s, "t_low": t_l, "t_up": t_u,
        "B": B, "S0": S0, "K0": K0, "L1": L1, "L2": L2,
        "lower": {"hinge": [t_l, B[1], B[0]], "ratio": g_l, "kneeErr": err_l(g_l)},
        "upper": {"hinge": [t_u, C[1], C[0]], "ratio": g_u, "kneeErr": max(dist(rot(K0, C, g_u * a), k) for a, k in zip(AS, Ks)), "sErr": max(s_err), "lugS": lugS, "lugK": lugK},
        "gapMax": max(gaps), "gaps": gaps, "kneeTrue": [list(k) for k in Ks], "aSamples": AS,
        "kneeRise": Ks[-1][1] - K0[1], "sRise": Ss[-1][1] - S0[1],
    }


# ------------------------------------------------------------------ Bausteine (lokaler Rahmen: x = t Tangente, y = h nach aussen, z = z)
def box(bm, center, ex, ey, size):
    ez = ex.cross(ey)
    r = bmesh.ops.create_cube(bm, size=1.0)
    lay = bm.edges.layers.float.get("bevel_weight_edge") or bm.edges.layers.float.new("bevel_weight_edge")
    for e in {e for v in r["verts"] for e in v.link_edges}:
        e[lay] = 1.0
    rot_m = Matrix(((ex.x, ey.x, ez.x, 0), (ex.y, ey.y, ez.y, 0), (ex.z, ey.z, ez.z, 0), (0, 0, 0, 1)))
    M = Matrix.Translation(center) @ rot_m @ Matrix.Diagonal(Vector((size[0], size[1], size[2], 1)))
    bmesh.ops.transform(bm, matrix=M, verts=r["verts"])


def cyl(bm, center, axis, radius, length, segs):
    """Zylinder; axis 't' (x), 'h' (y) oder 'z'."""
    r = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=radius, radius2=radius, depth=length)
    R = {"t": Matrix.Rotation(math.radians(90), 4, "Y"), "h": Matrix.Rotation(math.radians(-90), 4, "X"), "z": Matrix.Identity(4)}[axis]
    bmesh.ops.transform(bm, matrix=Matrix.Translation(center) @ R, verts=r["verts"])


def V3(t, h, z):
    return Vector((t, h, z))


EX = Vector((1, 0, 0))


def stadium(bm, t, c, axis, half, radius, lod):
    """Lasche (Stadion): Quader zwischen zwei Augen entlang `axis` (z, h)."""
    ey = Vector((0, axis[1], axis[0]))
    box(bm, V3(t, c[1], c[0]), EX, ey, (BAR_W, max(2 * half, 1e-4), 2 * radius))
    if LODS[lod]["eyes"]:
        for sg in (-1, 1):
            cyl(bm, V3(t, c[1] + sg * half * axis[1], c[0] + sg * half * axis[0]), "t", radius, BAR_W, LODS[lod]["segs"])


def bar(bm, t, p0, p1, lod):
    """Lenkerglied zwischen den Zapfen p0 und p1 (z, h) bei Tangentenlage t."""
    dz, dh = p1[0] - p0[0], p1[1] - p0[1]
    l = math.hypot(dz, dh)
    ey = Vector((0, dh / l, dz / l))
    box(bm, V3(t, (p0[1] + p1[1]) / 2, (p0[0] + p1[0]) / 2), EX, ey, (BAR_W, l, BAR_TH))
    if LODS[lod]["eyes"]:
        for p in (p0, p1):
            cyl(bm, V3(t, p[1], p[0]), "t", EYE_R, BAR_W, LODS[lod]["segs"])


def block_with_cheeks(bm, t, z, h_plate, h_pin, up, lod):
    """Platte (8 mm) mit zwei Wangen und Zapfen. h_plate: Mitte der Platte, h_pin: Hoehe des Zapfens, up: +1 Wangen nach oben (Bock), -1 nach unten (Lager am Segment).
    Die Platte liegt auf der gewoelbten Flaeche: Die Station liegt neben der Segmentmitte, dort ist die Flaeche um atan(t / h) (rund 5 Grad) gekippt."""
    L = LODS[lod]
    th = math.atan2(t, h_plate)
    ex, ey = Vector((math.cos(th), -math.sin(th), 0)), Vector((math.sin(th), math.cos(th), 0))
    box(bm, V3(t, h_plate, z), ex, ey, (0.050, 0.008, 0.052))
    if not L["cheeks"]:
        return
    for sg in (-1, 1):
        h_far = h_pin + up * 0.012
        h_near = h_plate + up * 0.004
        box(bm, V3(t + sg * 0.0095, (h_far + h_near) / 2, z), EX, Vector((0, 1, 0)), (0.005, abs(h_far - h_near), 0.026))
    cyl(bm, V3(t, h_pin, z), "t", PIN_R, 0.026, L["segs"])
    if L["bolts"]:
        for dz in (-0.020, 0.020):
            for dt in (-0.019, 0.019):
                # Schraubenkopf sitzt auf der sichtbaren Seite der Platte (Bock: aussen, Lager: innen), nicht in der Platte
                cyl(bm, V3(t + dt * ex.x + up * 0.004 * ey.x, h_plate + dt * ex.y + up * 0.004 * ey.y, z + dz), "h", 0.0040, 0.0060, 6)


def finish(bm, W, name, lod, kind, recess=0.35):
    bmesh.ops.transform(bm, matrix=W, verts=bm.verts)
    bm.normal_update()
    bm.faces.ensure_lookup_table()
    bm.faces.index_update()
    islands, seen = [], set()
    for f in bm.faces:
        if f.index in seen:
            continue
        stack, isl = [f], []
        seen.add(f.index)
        while stack:
            g = stack.pop()
            isl.append(g)
            for e in g.edges:
                for h in e.link_faces:
                    if h.index not in seen:
                        seen.add(h.index)
                        stack.append(h)
        islands.append(isl)
    for isl in islands:
        vol = 0.0
        for g in isl:
            c = g.calc_center_median()
            vol += c.dot(g.normal) * g.calc_area() / 3
        if vol < 0:
            bmesh.ops.reverse_faces(bm, faces=isl)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.update()
    for o in bpy.data.objects:
        if o is not ob:
            try:
                o.select_set(False)
            except RuntimeError:
                pass
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    L = LODS[lod]
    if L["bevel"]:
        b = ob.modifiers.new("Bevel", "BEVEL")
        b.width = 0.0008
        b.segments = L["bevel"]
        b.limit_method = "WEIGHT"
        b.profile = 0.6
        bpy.ops.object.modifier_apply(modifier=b.name)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(30))
    ob["kind"] = kind
    ob["recess"] = recess
    return ob


def seg_matrix(k):
    a = math.radians(RING["centers"][k])
    c, s = math.cos(a), math.sin(a)
    return Matrix(((c, s, 0, 0), (-s, c, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1)))  # (t, h, z) -> (x, y, z): x = c t + s h, y = -s t + c h


def solid_check(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bm = bmesh.new()
    bm.from_mesh(me)
    o, b = pio.solid_report(bm)
    vol = bm.calc_volume(signed=True)
    bm.free()
    bpy.data.meshes.remove(me)
    return o, b, vol


def attrs(kind, recess):
    def fn(p, n):
        return (0.7 * (p.x + p.y), p.z), (0.0, recess, 0.0, kind * KIND_SCALE / 255.0)

    return fn


# ------------------------------------------------------------------ Teile je Segment
def build_bock(k, st, lod):
    bm = bmesh.new()
    for s in st:
        z = s["B"][0]
        block_with_cheeks(bm, s["t_low"], z, h_liner(z, s["t_low"]) + 0.002, s["B"][1], +1, lod)
    return finish(bm, seg_matrix(k), "bock%d_%s" % (k, lod), lod, KIND["dark"], 0.45)


def build_mount(k, st, lod):
    bm = bmesh.new()
    for s in st:
        z = s["S0"][0]
        block_with_cheeks(bm, s["t_up"], z, h_in(z, s["t_up"]) - 0.002, s["S0"][1], -1, lod)
    return finish(bm, seg_matrix(k), "mount%d_%s" % (k, lod), lod, KIND["dark"], 0.25)


def build_lower(k, s, i, lod):
    bm = bmesh.new()
    bar(bm, s["t_low"], s["B"], s["K0"], lod)
    # Kniebolzen durch beide Glieder, Koepfe aussen
    segs = LODS[lod]["segs"]
    cyl(bm, V3(s["t"], s["K0"][1], s["K0"][0]), "t", PIN_R, 0.0200, segs)
    if LODS[lod]["heads"]:
        for sg in (-1, 1):
            cyl(bm, V3(s["t"] + sg * 0.01125, s["K0"][1], s["K0"][0]), "t", 0.0055, 0.0025, segs)
    return finish(bm, seg_matrix(k), "lo%d_%d_%s" % (k, i, lod), lod, KIND["steel"], 0.35)


def build_upper(k, s, i, lod):
    bm = bmesh.new()
    u = s["upper"]
    cS = (s["S0"][0] + u["lugS"]["c"][0], s["S0"][1] + u["lugS"]["c"][1])
    cK = (s["K0"][0] + u["lugK"]["c"][0], s["K0"][1] + u["lugK"]["c"][1])
    bar_p0 = (cS[0], cS[1])
    bar_p1 = (cK[0], cK[1])
    dz, dh = bar_p1[0] - bar_p0[0], bar_p1[1] - bar_p0[1]
    l = math.hypot(dz, dh)
    ey = Vector((0, dh / l, dz / l))
    box(bm, V3(s["t_up"], (bar_p0[1] + bar_p1[1]) / 2, (bar_p0[0] + bar_p1[0]) / 2), EX, ey, (BAR_W, l, BAR_TH))
    stadium(bm, s["t_up"], cS, u["lugS"]["axis"], u["lugS"]["half"], u["lugS"]["radius"], lod)
    stadium(bm, s["t_up"], cK, u["lugK"]["axis"], u["lugK"]["half"], u["lugK"]["radius"], lod)
    return finish(bm, seg_matrix(k), "up%d_%d_%s" % (k, i, lod), lod, KIND["steel"], 0.3)


def build_vent(k, lod):
    L = LODS[lod]
    bm = bmesh.new()
    z0, half, hh = VENT["z"], VENT["half_t"], VENT["h"]
    zlen = VENT["len"] / 2
    h_low = h_liner(z0, half) - 0.002
    h_mid = h_low + (h_liner(z0, 0.0) + hh - h_low) / 2
    h_top = h_liner(z0, 0.0) + hh
    for sg in (-1, 1):
        box(bm, V3(0.0, h_mid, z0 + sg * (zlen - 0.002)), EX, Vector((0, 1, 0)), (2 * half, h_top - h_low, 0.004))
        box(bm, V3(sg * (half - 0.002), h_mid, z0), EX, Vector((0, 1, 0)), (0.004, h_top - h_low, 2 * zlen - 0.008))
    n = L["slats"]
    tilt = math.radians(35)
    ey = Vector((0, math.cos(tilt), math.sin(tilt)))
    for i in range(n):
        zc = z0 - zlen + 0.020 + (2 * zlen - 0.040) * i / max(1, n - 1)
        box(bm, V3(0.0, h_liner(z0, 0.0) + 0.016, zc), EX, ey, (2 * half - 0.008, 0.030, 0.003))
    # die Wand steigt nach hinten an (2,3 Grad, Profil 3C-3a): das Paket sitzt um dieses Gefaelle gekippt, nicht waagerecht
    psi = math.atan2(liner_r(z0 + zlen) - liner_r(z0 - zlen), 2 * zlen)
    c = Vector((0.0, h_low, z0))
    bmesh.ops.transform(bm, matrix=Matrix.Translation(c) @ Matrix.Rotation(-psi, 4, "X") @ Matrix.Translation(-c), verts=bm.verts)
    return finish(bm, seg_matrix(k), "vent%d_%s" % (k, lod), lod, KIND["steel"], 0.5)


def build_strip(lod):
    """Vier rote Leisten in den Fugen bei 0, 90, 180, 270 Grad, der Innenwand folgend (Querschnittsring entlang z)."""
    bm = bmesh.new()
    zs = sorted(set([STRIP["z0"] + (STRIP["z1"] - STRIP["z0"]) * i / (30 if lod == "fine" else 12 if lod == "mid" else 4) for i in range(31)] + [1.66, 2.50]))
    zs = [z for z in zs if STRIP["z0"] - 1e-9 <= z <= STRIP["z1"] + 1e-9]
    w2 = STRIP["w"] / 2
    for j in range(4):
        beta = math.radians(90 * j)
        c, s = math.cos(beta), math.sin(beta)

        def P(t, h, z):
            return Vector((c * t + s * h, -s * t + c * h, z))

        rings = []
        for z in zs:
            h0 = liner_r(z)
            rings.append([bm.verts.new(P(-w2, h0 - 0.001, z)), bm.verts.new(P(w2, h0 - 0.001, z)), bm.verts.new(P(w2, h0 + STRIP["th"], z)), bm.verts.new(P(-w2, h0 + STRIP["th"], z))])
        for a, b in zip(rings, rings[1:]):
            for i in range(4):
                bm.faces.new((a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]))
        bm.faces.new(rings[0])
        bm.faces.new(list(reversed(rings[-1])))
    return finish(bm, Matrix.Identity(4), "strip_%s" % lod, lod, KIND["red"], 0.0)


def collect(ob):
    return pio.evaluated_triangles(ob, attrs(ob["kind"], ob["recess"]))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--preview", default=None)
    ap.add_argument("--lods", default="fine,mid,coarse")
    args = ap.parse_args(pio.argv_after_dashes())
    bpy.ops.wm.read_factory_settings(use_empty=True)

    stations = [solve_station(*s) for s in STATIONS]
    print("Pol (z, h): %.4f %.4f, A_MAX %.5f rad" % (POLE[0], POLE[1], A_MAX))
    for s in stations:
        print(
            "Station %s: t %.4f  B (%.3f %.3f)  S0 (%.3f %.3f)  K0 (%.3f %.3f)  L1 %.4f L2 %.4f | Hub S %.1f mm, Knie steigt %.1f mm | unten g %.3f (Knie %.1f mm) | "
            "oben g %.3f C (%.3f %.3f) (Knie %.1f mm, Zapfen S %.1f mm) | Klaffen %.1f mm"
            % (s["name"], s["t"], s["B"][0], s["B"][1], s["S0"][0], s["S0"][1], s["K0"][0], s["K0"][1], s["L1"], s["L2"], s["sRise"] * 1000, s["kneeRise"] * 1000,
               s["lower"]["ratio"], s["lower"]["kneeErr"] * 1000, s["upper"]["ratio"], s["upper"]["hinge"][2], s["upper"]["hinge"][1], s["upper"]["kneeErr"] * 1000,
               s["upper"]["sErr"] * 1000, s["gapMax"] * 1000)
        )

    parts, stats = [], []
    for lod in args.lods.split(","):
        for k in range(4):
            made = [build_bock(k, stations, lod)]
            if LODS[lod]["mount"]:
                made.append(build_mount(k, stations, lod))
            if LODS[lod]["vent"]:
                made.append(build_vent(k, lod))
            for i, s in enumerate(stations):
                made.append(build_lower(k, s, i, lod))
                made.append(build_upper(k, s, i, lod))
            for ob in made:
                o, b, vol = solid_check(ob)
                assert o == 0 and b == 0, "%s nicht wasserdicht: offen %d, mehrfach %d" % (ob.name, o, b)
                assert vol > 0, "%s innen nach aussen (Volumen %.8f)" % (ob.name, vol)
                v, t = collect(ob)
                pid = ob.name.rsplit("_%s" % lod, 1)[0]
                parts.append(pio.encode_part(pid, lod, v, t))
                stats.append((lod, pid, len(v), len(t), vol))
                if not (args.preview and lod == "fine"):
                    bpy.data.objects.remove(ob)
        st = build_strip(lod)
        o, b, vol = solid_check(st)
        assert o == 0 and b == 0, "Fugenleiste nicht wasserdicht"
        v, t = collect(st)
        parts.append(pio.encode_part("strip", lod, v, t))
        stats.append((lod, "strip", len(v), len(t), vol))
        if not (args.preview and lod == "fine"):
            bpy.data.objects.remove(st)
    for lod in args.lods.split(","):
        tr = sum(s[3] for s in stats if s[0] == lod)
        vx = sum(s[2] for s in stats if s[0] == lod)
        print("SUMME %-6s %d Teile, %d Ecken, %d Dreiecke" % (lod, sum(1 for s in stats if s[0] == lod), vx, tr))
    meta = {
        "name": "cinder-ringhw",
        "step": "3C-3b",
        "script": pio.sha256_files([os.path.abspath(__file__), os.path.join(HERE, "pods_mesh_io.py")]),
        "surface": [list(p) for p in SURFACE],
        "liner": [list(p) for p in LINER],
        "ring": RING,
        "crossRibs": CROSS_RIBS,
        "kind": KIND,
        "kindScale": KIND_SCALE,
        "pole": {"z": POLE[0], "h": POLE[1]},
        "ringGain": RING_GAIN,
        "servoMax": SERVO_MAX,
        "aMax": A_MAX,
        "lods": LODS,
        "design": {"u": U, "tOff": T_OFF, "barW": BAR_W, "barTh": BAR_TH, "eyeR": EYE_R, "pinR": PIN_R, "clearB": CLEAR_B, "clearS": CLEAR_S, "vent": VENT, "strip": STRIP},
        "stations": stations,
    }
    size = pio.write_podmesh(args.out, meta, parts)
    print("geschrieben:", args.out, size, "Bytes")
    if args.preview:
        preview(args.preview, stations)


def preview(dirpath, stations):
    """Zwei Bilder (Cycles, CPU): Hardware unter Segment 0, zu und voll offen (Stuecke um B, C und den Pol gedreht wie im Spiel)."""
    os.makedirs(dirpath, exist_ok=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 48
    sc.cycles.use_denoising = False
    sc.render.resolution_x, sc.render.resolution_y = 1280, 720

    def mat(name, col, metal, rough, emit=0.0):
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        b = m.node_tree.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = (*col, 1)
        b.inputs["Metallic"].default_value = metal
        b.inputs["Roughness"].default_value = rough
        if emit:
            b.inputs["Emission Color"].default_value = (*col, 1)
            b.inputs["Emission Strength"].default_value = emit
        return m

    kinds = {0: mat("dark", (0.05, 0.05, 0.055), 0.8, 0.5), 1: mat("steel", (0.62, 0.64, 0.67), 0.95, 0.3), 5: mat("red", (1.0, 0.04, 0.02), 0.0, 0.4, 6.0)}
    keep = [o for o in bpy.data.objects if o.name.endswith("_fine") and (o.name.endswith("0_fine") or o.name.startswith("strip") or "0_" in o.name)]
    for ob in bpy.data.objects:
        ob.data.materials.clear()
        ob.data.materials.append(kinds.get(ob["kind"], kinds[1]))
    # Wand (Lathe um z) und Segment-0-Haut als Platte
    bm = bmesh.new()
    zs = [1.40 + i * 0.05 for i in range(34)]
    rows = [[bm.verts.new(Vector((liner_r(z) * math.sin(2 * math.pi * j / 96), liner_r(z) * math.cos(2 * math.pi * j / 96), z))) for j in range(96)] for z in zs]
    for i in range(len(zs) - 1):
        for j in range(96):
            bm.faces.new((rows[i][j], rows[i][(j + 1) % 96], rows[i + 1][(j + 1) % 96], rows[i + 1][j]))
    bm.normal_update()
    me = bpy.data.meshes.new("wall")
    bm.to_mesh(me)
    bm.free()
    wall = bpy.data.objects.new("wall", me)
    bpy.context.collection.objects.link(wall)
    wall.data.materials.append(mat("wallm", (0.03, 0.03, 0.035), 0.7, 0.55))
    # Haut von Segment 0
    a0 = math.radians(RING["centers"][0])
    bm = bmesh.new()
    zl = [RING["z0"] + (RING["z1"] - RING["z0"]) * i / 20 for i in range(21)]
    cols = []
    for z in zl:
        th = theta_half(z)
        col = []
        for j in range(25):
            ph = a0 + (-1 + 2 * j / 24) * th
            r = ring_r(z) - RING["thick"]
            col.append(bm.verts.new(Vector((r * math.sin(ph), r * math.cos(ph), z))))
        cols.append(col)
    for i in range(len(zl) - 1):
        for j in range(24):
            bm.faces.new((cols[i][j], cols[i + 1][j], cols[i + 1][j + 1], cols[i][j + 1]))
    bm.normal_update()
    me = bpy.data.meshes.new("skin")
    bm.to_mesh(me)
    bm.free()
    skin = bpy.data.objects.new("skin", me)
    bpy.context.collection.objects.link(skin)
    skin.data.materials.append(mat("skinm", (0.55, 0.58, 0.62), 0.6, 0.35))
    # nur Segment 0 und sein Rahmen
    for ob in list(bpy.data.objects):
        if ob.name in ("wall", "skin", "strip_fine"):
            continue
        n = ob.name
        k = int("".join(ch for ch in n.split("_")[0] if ch.isdigit())[0:1] or "9")
        if k != 0:
            ob.hide_render = True
    world = bpy.context.scene.world = bpy.data.worlds.new("w")
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.6, 0.68, 0.8, 1)
    bg.inputs["Strength"].default_value = 0.8
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy = 4.0
    sun.rotation_euler = (math.radians(35), math.radians(15), math.radians(25))
    bpy.context.collection.objects.link(sun)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.lens = 40
    bpy.context.collection.objects.link(cam)
    sc.camera = cam

    def hinge_world(h3, k):
        t, h, z = h3
        a = math.radians(RING["centers"][k])
        c, s = math.cos(a), math.sin(a)
        return Vector((c * t + s * h, -s * t + c * h, z))

    def pose(frac):
        for ob in bpy.data.objects:
            ob.matrix_world = Matrix.Identity(4)
        if frac == 0:
            return
        a = frac * A_MAX
        axis = Vector((math.cos(a0), -math.sin(a0), 0))
        pole = Vector((POLE[1] * math.sin(a0), POLE[1] * math.cos(a0), POLE[0]))

        def about(ob, c, ang):
            ob.matrix_world = Matrix.Translation(c) @ Matrix.Rotation(-ang, 4, axis) @ Matrix.Translation(-c) @ ob.matrix_world

        about(skin, pole, a)
        for ob in bpy.data.objects:
            n = ob.name
            if n.startswith("mount0"):
                about(ob, pole, a)
            for i, s in enumerate(stations):
                if n.startswith("lo0_%d_" % i):
                    about(ob, hinge_world(s["lower"]["hinge"], 0), s["lower"]["ratio"] * a)
                if n.startswith("up0_%d_" % i):
                    about(ob, hinge_world(s["upper"]["hinge"], 0), s["upper"]["ratio"] * a)

    def look(loc, tgt, path):
        cam.location = Vector(loc)
        d = Vector(tgt) - cam.location
        cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = path
        bpy.ops.render.render(write_still=True)

    ctr = Vector((1.0 * math.sin(a0), 1.0 * math.cos(a0), 2.05))
    pose(0.0)
    skin.hide_render = True
    look((ctr.x + 0.9, ctr.y + 0.2, 2.05 + 0.55), (ctr.x * 1.0, ctr.y * 1.0, 2.0), os.path.join(dirpath, "closed.png"))
    pose(1.0)
    look((ctr.x + 0.9, ctr.y + 0.2, 2.05 + 0.55), (ctr.x * 1.0, ctr.y * 1.0, 2.0), os.path.join(dirpath, "open.png"))
    skin.hide_render = False
    pose(1.0)
    look((ctr.x + 1.3, ctr.y + 0.5, 2.9), (ctr.x * 0.8, ctr.y * 0.8, 2.0), os.path.join(dirpath, "open_skin.png"))


main()
