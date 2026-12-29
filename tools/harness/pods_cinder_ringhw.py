"""Cinder CX-32, Schritt 3C-3b / 3C-4c-2b: die Hardware unter dem Segmentring, modelliert in Blender.

Aufruf (auf den Render-Rechnern, headless):
    PYTHONDONTWRITEBYTECODE=1 blender -b --factory-startup -P tools/harness/pods_cinder_ringhw.py -- \
        --out src/assets/pods/cinder-ringhw.json [--preview /root/out/ringhw]

Teile (je Segment k = 0..3, Winkel 45/135/225/315 Grad; Koordinaten im Motorrahmen wie `cinder-segring.json`):
  bock{k}      zwei Lagerboecke auf der Innenwand (statisch in der Huelle), je Zylinder eine Gabel am FUSS (Zapfen 30 / 20 mm ueber der Wand)
  mount{k}     zwei Lager am ANKER, je eine Gabel unter der Unterkante einer Querrippe des Segments (dreht starr mit dem Segment um den Pol)
  vent{k}      Lamellenpaket (Ersatz fuer die Luefter und Lamellen der alten Tonnenpaneele), statisch
  strip        rote Fugenleiste in den vier Fugen auf der Innenwand, statisch
Werkstoffart in `mask.w` (Byte = Art * 16): 0 dunkel, 1 Stahl, 2 Chrom, 3 Kupfer, 4 Messing (wie `flapHardwareMaterial`), 5 rotes Leuchtband.

3C-4c-2b: Die Zweigelenk-Lenker (`lo*`, `up*`) und ihre Langloch-Laschen aus 3C-3b sind entfernt. Im Spiel sitzen an ihrer Stelle zwei schraeg
liegende, exakt teleskopierende Zylinder je Segment (`src/game/podRingStrut.ts`, Bau in `podFlaps.ts`); dieses Skript baut nur noch ihre Lager.
Fuss und Anker rechnet `strut_points` mit denselben Formeln wie `ringStrutPoints` in podRingStrut.ts (der Modultest vergleicht beide).
Alles liegt in der Ebene (z, h) senkrecht zur Tangente des Segments (h = Abstand entlang der Segmentmitte nach aussen, t = Tangente): eine Drehung um die
Tangentenachse bewegt nur (z, h), t bleibt. Das Segment dreht um den Pol (z 0,57, r 1,261) um den Winkel a (bis `A_MAX`).
Jede Gabel hat ein Auge (Zylinder um die Zapfenachse), das das offene Rohrende des Zylinders abdeckt: am Fuss fuer das Rohr (15 mm), am Anker fuer die Stange (8,1 mm).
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
RING_GAIN = 0.33
SERVO_MAX = 1.05 * 1.06
A_MAX = RING_GAIN * SERVO_MAX

# ------------------------------------------------------------------ Entwurfswerte der Hardware
PIN_R = 0.0035
STRUT_RADIUS = 0.015        # Rohr des Zylinders (Stange 0,54 mal): wie STRUT_RADIUS in podRingStrut.ts
STRUT_UNDER = 0.02          # Anker 20 mm unter der Unterkante der Querrippe (Mitte des Zapfens): wie STRUT_UNDER in podRingStrut.ts
STRUTS = [  # Name, Seite in t, U (Anteil des halben Segmentwinkels, zwischen Laengsrippen bei 0,42 und Lamellenpaket), z des Fusses, Zapfenhoehe ueber der Wand, z der Querrippe am Anker
    ("a", +1, 0.28, 1.64, 0.03, 2.36),
    ("b", -1, 0.28, 2.46, 0.02, 1.84),
]
FOOT = {"eyeR": 0.0165, "eyeLen": 0.032}    # Auge am Fuss: deckt das Rohrende (Radius 15 mm)
ANCH = {"eyeR": 0.0095, "eyeLen": 0.018}    # Auge am Anker: deckt die Stange (Radius 8,1 mm)
CHEEK_TH = 0.005
PLATE = (0.050, 0.008, 0.052)               # Platte: t, Dicke, z
VENT = {"z": 1.97, "len": 0.196, "half_t": 0.12, "h": 0.030}
STRIP = {"z0": 1.62, "z1": 2.50, "w": 0.012, "th": 0.005}
KIND = {"dark": 0, "steel": 1, "chrome": 2, "copper": 3, "brass": 4, "red": 5}
KIND_SCALE = 16

LODS = {
    "fine": dict(segs=16, bevel=1, bolts=True, heads=True, slats=7, eyes=True, cheeks=True, mount=True, vent=True),
    "mid": dict(segs=8, bevel=0, bolts=False, heads=False, slats=3, eyes=True, cheeks=True, mount=True, vent=True),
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


def wall_normal(surf, t, h, z):
    """Einheitsnormale (nach aussen) der Rotationsflaeche r = surf(z) an der Stelle (t, h, z): Gradient (t / r, h / r, -surf'(z)).
    Die Steigung wird ueber +-18 mm gebildet (der Fuss A liegt vor dem Knick der Innenwand bei z 1,66, dort steigt sie um 16 Grad)."""
    r = math.hypot(t, h)
    d = 0.018
    s = (surf(z + d) - surf(z - d)) / (2 * d)
    return Vector((t / r, h / r, -s)).normalized()


def clevis(bm, t, z, h_plate, h_pin, up, lod, eye_r, eye_len, surf):
    """Gabel auf einer Platte: Platte (8 mm) in der Flaeche `surf` (liegt auf der Wand bzw. unter der Rippe, nach ihrer Normalen ausgerichtet), zwei Wangen links und
    rechts des Auges, Auge (Zylinder um die Zapfenachse) fuer das offene Rohrende, Zapfen durch Wangen und Auge.
    h_plate: Mitte der Platte, h_pin: Hoehe des Zapfens, up: +1 Wangen nach oben (Bock), -1 nach unten (Lager am Segment)."""
    L = LODS[lod]
    n = wall_normal(surf, t, h_plate, z)
    ex = (EX - n * EX.dot(n)).normalized()
    ez = ex.cross(n)
    C = V3(t, h_plate, z)
    box(bm, C, ex, n, PLATE)
    if not L["cheeks"]:
        return
    P = V3(t, h_pin, z)
    v_p, u_p = (P - C).dot(n), (P - C).dot(ez)
    cheek_c = eye_len / 2 + CHEEK_TH / 2 + 0.001   # Wange 1 mm neben dem Auge
    zw = 2 * eye_r + 0.004
    v0, v1 = up * 0.003, v_p + up * eye_r         # Wange von 1 mm in der Platte bis zur Oberkante des Auges, in der Plattenebene ausgerichtet
    for sg in (-1, 1):
        box(bm, C + ex * (sg * cheek_c) + n * ((v0 + v1) / 2) + ez * u_p, ex, n, (CHEEK_TH, abs(v1 - v0), zw))
    cyl(bm, P, "t", eye_r, eye_len, L["segs"])
    cyl(bm, P, "t", PIN_R, eye_len + 2 * (CHEEK_TH + 0.002), L["segs"])
    if L["bolts"]:
        for dz in (-0.0225, 0.0225):
            for dt in (-0.0215, 0.0215):
                # Schraubenkopf sitzt auf der sichtbaren Seite der Platte (Bock: aussen, Lager: innen), ausserhalb der Wangen, nicht in der Platte
                cyl(bm, C + ex * dt + ez * dz + n * (up * 0.004), "h", 0.0030, 0.0060, 6)


def strut_points(s):
    """Fuss auf der Wand und Anker unter der Rippe eines Zylinders, im Rahmen des Segments: dieselben Formeln wie `ringStrutPoints` (podRingStrut.ts)."""
    name, side, u, z_foot, lift, z_rib = s
    t = ring_r(z_foot) * math.sin(side * u * theta_half(z_foot))
    return {
        "name": name, "side": side, "u": u, "t": t, "zFoot": z_foot, "footLift": lift, "zRib": z_rib,
        "foot": (z_foot, h_liner(z_foot, t) + lift),
        "anchor": (z_rib, h_in(z_rib, t) - RING["ribH"] - STRUT_UNDER),
    }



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
def build_bock(k, sp, lod):
    bm = bmesh.new()
    for s in sp:
        z = s["zFoot"]
        clevis(bm, s["t"], z, h_liner(z, s["t"]) + 0.002, s["foot"][1], +1, lod, FOOT["eyeR"], FOOT["eyeLen"], liner_r)
    return finish(bm, seg_matrix(k), "bock%d_%s" % (k, lod), lod, KIND["dark"], 0.45)


def build_mount(k, sp, lod):
    bm = bmesh.new()
    for s in sp:
        z = s["zRib"]
        clevis(bm, s["t"], z, h_in(z, s["t"]) - RING["ribH"] - 0.002, s["anchor"][1], -1, lod, ANCH["eyeR"], ANCH["eyeLen"], lambda zz: ring_r(zz) - RING["thick"] - RING["ribH"])
    return finish(bm, seg_matrix(k), "mount%d_%s" % (k, lod), lod, KIND["dark"], 0.25)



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
    zs = sorted(set([STRIP["z0"] + (STRIP["z1"] - STRIP["z0"]) * i / (30 if lod == "fine" else 8 if lod == "mid" else 4) for i in range(31)] + [1.66, 2.50]))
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

    sp = [strut_points(s) for s in STRUTS]
    print("Pol (z, h): %.4f %.4f, A_MAX %.5f rad" % (POLE[0], POLE[1], A_MAX))
    for s in sp:
        print("Zylinder %s: t %+.4f  Fuss (z %.3f, h %.4f)  Anker (z %.3f, h %.4f)  Laenge zu %.1f mm, offen %.1f mm" % (
            s["name"], s["t"], s["foot"][0], s["foot"][1], s["anchor"][0], s["anchor"][1], dist(s["foot"], s["anchor"]) * 1000,
            dist(s["foot"], rot(s["anchor"], POLE, A_MAX)) * 1000))

    parts, stats = [], []
    for lod in args.lods.split(","):
        for k in range(4):
            made = [build_bock(k, sp, lod)]
            if LODS[lod]["mount"]:
                made.append(build_mount(k, sp, lod))
            if LODS[lod]["vent"]:
                made.append(build_vent(k, lod))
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
        "step": "3C-4c-2b",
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
        "design": {"pinR": PIN_R, "strutRadius": STRUT_RADIUS, "strutUnder": STRUT_UNDER, "foot": FOOT, "anchor": ANCH, "cheekTh": CHEEK_TH, "plate": list(PLATE), "vent": VENT, "strip": STRIP},
        "struts": sp,
    }
    size = pio.write_podmesh(args.out, meta, parts)
    print("geschrieben:", args.out, size, "Bytes")
    if args.preview:
        preview(args.preview, sp)



def preview(dirpath, sp):
    """Zwei Bilder (Cycles, CPU): Hardware und Zylinder unter Segment 0, zu und voll offen (Lager mit dem Segment um den Pol gedreht, Zylinder von Fuss zu Anker wie im Spiel)."""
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

    strut_obs = []

    def strut_cyl(p0, p1, r, mt):
        d = p1 - p0
        bm2 = bmesh.new()
        c = bmesh.ops.create_cone(bm2, cap_ends=True, cap_tris=False, segments=24, radius1=r, radius2=r, depth=d.length)
        bmesh.ops.transform(bm2, matrix=Matrix.Translation((p0 + p1) / 2) @ Vector((0, 0, 1)).rotation_difference(d).to_matrix().to_4x4(), verts=c["verts"])
        me2 = bpy.data.meshes.new("strut")
        bm2.to_mesh(me2)
        bm2.free()
        o2 = bpy.data.objects.new("strut", me2)
        bpy.context.collection.objects.link(o2)
        o2.data.materials.append(mt)
        for f in o2.data.polygons:
            f.use_smooth = True
        strut_obs.append(o2)

    def struts(frac):
        for o2 in strut_obs:
            bpy.data.objects.remove(o2)
        strut_obs.clear()
        a = frac * A_MAX
        for s in sp:
            F, A1 = s["foot"], rot(s["anchor"], POLE, a)
            pF, pA = hinge_world((s["t"], F[1], F[0]), 0), hinge_world((s["t"], A1[1], A1[0]), 0)
            strut_cyl(pF + (pA - pF) * 0.0, pF + (pA - pF) * 0.62, STRUT_RADIUS, kinds[0])
            strut_cyl(pF + (pA - pF) * 0.12, pF + (pA - pF) * 1.0, STRUT_RADIUS * 0.54, kinds[1])

    def pose(frac):
        for ob in bpy.data.objects:
            ob.matrix_world = Matrix.Identity(4)
        struts(frac)
        if frac == 0:
            return
        a = frac * A_MAX
        axis = Vector((math.cos(a0), -math.sin(a0), 0))
        pole = Vector((POLE[1] * math.sin(a0), POLE[1] * math.cos(a0), POLE[0]))

        def about(ob, c, ang_):
            ob.matrix_world = Matrix.Translation(c) @ Matrix.Rotation(-ang_, 4, axis) @ Matrix.Translation(-c) @ ob.matrix_world

        about(skin, pole, a)
        for ob in bpy.data.objects:
            if ob.name.startswith("mount0"):
                about(ob, pole, a)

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
