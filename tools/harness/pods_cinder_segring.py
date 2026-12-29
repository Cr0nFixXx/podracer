"""Cinder CX-32, Schritt 3C-1: der Segmentring (vier Bogensegmente der Triebwerkstonne), modelliert in Blender.

Aufruf (auf den Render-Rechnern, headless):
    blender -b --factory-startup -P tools/harness/pods_cinder_segring.py -- \
        --out src/assets/pods/cinder-segring.json [--preview /root/out/segring]

Die Flaechenfunktion ist dieselbe wie die der Tonne in `src/game/cinder.ts`
(`prof([[1.113,1.407],[1.29,1.681],[1.311,2.582],[1.211,2.616]])`, ein Polygonzug (r, z), hier als (z, r)).
`src/game/podSegRing.ts` fuehrt dieselben Zahlen; der Modultest vergleicht sie mit den Metadaten der Datei.

Winkel: phi = 0 zeigt nach +y, wachsend nach +x (wie `at()` im Spiel): P = (r sin phi, r cos phi, z).
Die vier Segmente sitzen bei 45, 135, 225 und 315 Grad. Die Fuge ist ueberall `gap` breit (entlang der Flaeche gemessen),
auch in Umfangsrichtung zwischen Segment und festem Rumpf bleibt sie `gap`.
"""
import argparse
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import pods_mesh_io as pio  # noqa: E402

# ---------------------------------------------------------------- Parameter (muessen mit src/game/podSegRing.ts uebereinstimmen)
SURFACE = [(1.407, 1.113), (1.681, 1.290), (2.582, 1.311), (2.616, 1.211)]  # (z, r)
PARAMS = {
    "z0": 1.56,       # Vorderkante der Segmente
    "z1": 2.55,       # Hinterkante
    "gap": 0.004,     # Fuge in m
    "thick": 0.030,   # Wandstaerke
    "corner": 0.012,  # Eckenradius
    "edge": 0.0016,   # Fase der Aussenkante
    "centers": [45.0, 135.0, 225.0, 315.0],
    "rib": 0.004,     # Rippenstaerke
    "ribH": 0.040,    # Rippenhoehe unter der Innenflaeche
}
KNEE = SURFACE[1][0]

LODS = {
    "fine": dict(ds=0.070, dz=0.060, cluster=[0, 0.003, 0.006, 0.009, 0.012], bevel_seg=2, ribs=True, rib_step=0.04, rib_ang=0.04),
    "mid": dict(ds=0.180, dz=0.150, cluster=[0, 0.006, 0.012], bevel_seg=1, ribs=True, rib_step=0.12, rib_ang=0.12),
    "coarse": dict(ds=0.400, dz=0.350, cluster=[0, 0.012], bevel_seg=1, ribs=False, rib_step=0.2, rib_ang=0.2),
}


def ring_r(z):
    pts = SURFACE
    if z <= pts[0][0]:
        return pts[0][1]
    for (za, ra), (zb, rb) in zip(pts, pts[1:]):
        if z <= zb:
            return ra + (rb - ra) * (z - za) / (zb - za)
    return pts[-1][1]


def prof_len(z):
    """Bogenlaenge entlang des Profils ab der Vorderkante (fuer die V-Koordinate der UV)."""
    s, zp = 0.0, PARAMS["z0"]
    zs = sorted(set([PARAMS["z0"], KNEE, z]))
    for a, b in zip(zs, zs[1:]):
        if b > z + 1e-12:
            break
        s += math.hypot(b - a, ring_r(b) - ring_r(a))
        zp = b
    return s


def theta_half(z):
    return math.pi / 4 - (PARAMS["gap"] / 2) / ring_r(z)


def P(theta, r, z):
    return Vector((r * math.sin(theta), r * math.cos(theta), z))


def lines(lo, hi, ds, cluster, extra=()):
    left = [lo + e for e in cluster]
    right = [hi - e for e in cluster][::-1]
    a, b = left[-1], right[0]
    n = max(1, int(round((b - a) / ds)))
    pts = left + [a + (b - a) * i / n for i in range(1, n)] + right
    out = []
    for x in sorted(pts + list(extra)):
        if out and x - out[-1] < 0.0012:
            if x in extra:
                out[-1] = x
            continue
        out.append(x)
    return out


def smoothstep(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def round_corner(s, z, hw, z0, z1, c):
    """Quadrat -> Kreisviertel in den Ecken (Rechteck bleibt Rechteck, Ecke wird Radius c)."""
    cx = max(-hw + c, min(hw - c, s))
    cz = max(z0 + c, min(z1 - c, z))
    dx, dz = s - cx, z - cz
    t = max(abs(dx), abs(dz))
    n2 = math.hypot(dx, dz)
    if t > 0 and n2 > 0:
        k = t / n2
        dx, dz = dx * k, dz * k
    return cx + dx, cz + dz


def new_object(name, bm):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.update()
    return ob


def activate(ob):
    bpy.context.view_layer.update()
    for o in bpy.data.objects:
        if o is not ob:
            try:
                o.select_set(False)
            except RuntimeError:
                pass
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)


def make_skin(k, lod):
    p, L = PARAMS, LODS[lod]
    alpha = math.radians(p["centers"][k])
    z0, z1, c = p["z0"], p["z1"], p["corner"]
    hw0 = ring_r(0.5 * (z0 + z1)) * math.pi / 4 - p["gap"] / 2
    S = lines(-hw0, hw0, L["ds"], L["cluster"])
    Z = lines(z0, z1, L["dz"], L["cluster"], extra=[KNEE])
    bm = bmesh.new()
    V = []
    for s in S:
        col = []
        for z in Z:
            sm, zm = round_corner(s, z, hw0, z0, z1, c)
            th = alpha + (sm / hw0) * theta_half(zm)
            col.append(bm.verts.new(P(th, ring_r(zm), zm)))
        V.append(col)
    for i in range(len(S) - 1):
        for j in range(len(Z) - 1):
            bm.faces.new((V[i][j], V[i][j + 1], V[i + 1][j + 1], V[i + 1][j]))
    bm.normal_update()
    bm.faces.ensure_lookup_table()
    # nach aussen?
    f = bm.faces[len(bm.faces) // 2]
    ctr = f.calc_center_median()
    if f.normal.dot(Vector((ctr.x, ctr.y, 0)).normalized()) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    ob = new_object("skin%d_%s" % (k, lod), bm)
    activate(ob)
    m = ob.modifiers.new("Solid", "SOLIDIFY")
    m.thickness = p["thick"]
    m.offset = -1
    m.use_even_offset = True
    m.use_rim = True
    bpy.ops.object.modifier_apply(modifier=m.name)
    b = ob.modifiers.new("Bevel", "BEVEL")
    b.width = p["edge"]
    b.segments = L["bevel_seg"]
    b.limit_method = "ANGLE"
    b.angle_limit = math.radians(40)
    b.profile = 0.6
    bpy.ops.object.modifier_apply(modifier=b.name)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(25))
    return ob


def loft_box(bm, rings):
    vs = [[bm.verts.new(q) for q in ring] for ring in rings]
    for a, b in zip(vs, vs[1:]):
        for i in range(4):
            bm.faces.new((a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]))
    bm.faces.new(vs[0])
    bm.faces.new(list(reversed(vs[-1])))


def make_ribs(k, lod):
    p, L = PARAMS, LODS[lod]
    if not L["ribs"]:
        return None
    alpha = math.radians(p["centers"][k])
    w2 = p["rib"] / 2
    bm = bmesh.new()

    def r_in(z):
        return ring_r(z) - p["thick"]

    def rtop(z):
        return r_in(z) + 0.002

    def rbot(z):
        return r_in(z) - p["ribH"]

    # Laengsrippen
    zs = lines(1.62, 2.50, L["rib_step"], [0], extra=[KNEE])
    for u in (-0.42, 0.42):
        rings = []
        for z in zs:
            th = alpha + u * theta_half(z)
            dw = w2 / r_in(z)
            rings.append([P(th - dw, rtop(z), z), P(th + dw, rtop(z), z), P(th + dw, rbot(z), z), P(th - dw, rbot(z), z)])
        loft_box(bm, rings)
    # Querrippen
    for zc in (1.84, 2.10, 2.36):
        n = max(3, int(round(2 * 0.90 * theta_half(zc) * ring_r(zc) / L["rib_ang"])))
        rings = []
        for j in range(n + 1):
            th = alpha + (-0.90 + 1.80 * j / n) * theta_half(zc)
            rings.append([P(th, rtop(zc - w2), zc - w2), P(th, rtop(zc + w2), zc + w2), P(th, rbot(zc + w2), zc + w2), P(th, rbot(zc - w2), zc - w2)])
        loft_box(bm, rings)
    # jede Rippe einzeln orientieren (Insel fuer Insel)
    bm.normal_update()
    bm.faces.ensure_lookup_table()
    bm.faces.index_update()
    islands = []
    seen = set()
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
    return new_object("ribs%d_%s" % (k, lod), bm)


def part_attrs(k, material):
    alpha = math.radians(PARAMS["centers"][k])
    z0, z1 = PARAMS["z0"], PARAMS["z1"]

    def fn(p, n):
        r = math.hypot(p.x, p.y)
        th = math.atan2(p.x, p.y)
        d = ((th - alpha + math.pi) % (2 * math.pi)) - math.pi
        z = p.z
        rs = ring_r(z)
        s_m = rs * d
        hw = rs * theta_half(z)
        d_edge = max(0.0, min(hw - abs(s_m), z - z0, z1 - z))
        depth = max(0.0, rs - r)
        edge = 0.0 if material else 1.0 - smoothstep(0.0, 0.010, d_edge)
        recess = smoothstep(0.004, PARAMS["thick"], depth)
        return (s_m, prof_len(z)), (edge, recess, 0.0, float(material))

    return fn


def collect(objs):
    verts, tris = [], []
    for ob, k, material in objs:
        v, t = pio.evaluated_triangles(ob, part_attrs(k, material))
        off = len(verts)
        verts += v
        tris += [(a + off, b + off, c + off) for a, b, c in t]
    return verts, tris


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


def preview(dirpath, lod="fine"):
    """Zwei Bilder (Cycles, CPU): geschlossener Ring von aussen, Innenseite mit den Rippen."""
    os.makedirs(dirpath, exist_ok=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 40
    sc.cycles.use_denoising = False
    sc.render.resolution_x, sc.render.resolution_y = 1280, 720

    def mat(name, col, metal, rough):
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        b = m.node_tree.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = (*col, 1)
        b.inputs["Metallic"].default_value = metal
        b.inputs["Roughness"].default_value = rough
        return m

    mh = mat("hull", (0.62, 0.64, 0.67), 0.55, 0.32)
    mr = mat("rib", (0.08, 0.085, 0.09), 0.9, 0.45)
    mb = mat("barrel", (0.05, 0.05, 0.055), 0.8, 0.5)
    for ob in bpy.data.objects:
        ob.data.materials.clear()
        ob.data.materials.append(mr if ob.name.startswith("ribs") else mh)
    # Tonne dahinter (nur Vorschau)
    bm = bmesh.new()
    zs = [1.30 + i * 0.05 for i in range(30)]
    rows = [[bm.verts.new(P(2 * math.pi * j / 96, ring_r(z) - 0.06, z)) for j in range(96)] for z in zs]
    for i in range(len(zs) - 1):
        for j in range(96):
            bm.faces.new((rows[i][j], rows[i][(j + 1) % 96], rows[i + 1][(j + 1) % 96], rows[i + 1][j]))
    bm.normal_update()
    barrel = new_object("barrel", bm)
    barrel.data.materials.append(mb)
    bpy.context.scene.world = bpy.data.worlds.new("w")
    bpy.context.scene.world.use_nodes = True
    bg = bpy.context.scene.world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.55, 0.65, 0.80, 1)
    bg.inputs["Strength"].default_value = 0.9
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy = 4.5
    sun.rotation_euler = (math.radians(50), math.radians(10), math.radians(-35))
    bpy.context.collection.objects.link(sun)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.lens = 42
    bpy.context.collection.objects.link(cam)
    sc.camera = cam

    def look(loc, tgt, path):
        cam.location = Vector(loc)
        d = Vector(tgt) - cam.location
        cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = path
        bpy.ops.render.render(write_still=True)

    barrel.hide_render = False
    look((3.6, 3.0, 3.9), (0.0, 0.0, 2.05), os.path.join(dirpath, "outside.png"))
    barrel.hide_render = True
    for ob in bpy.data.objects:
        if ob.name.startswith("skin") and not ob.name.startswith("skin0"):
            ob.hide_render = True
    look((0.55, 0.25, 1.35), (0.9, 0.9, 2.15), os.path.join(dirpath, "inside.png"))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--preview", default=None)
    ap.add_argument("--lods", default="fine,mid,coarse")
    args = ap.parse_args(pio.argv_after_dashes())
    bpy.ops.wm.read_factory_settings(use_empty=True)

    parts = []
    stats = []
    for lod in args.lods.split(","):
        for k in range(4):
            sk = make_skin(k, lod)
            rb = make_ribs(k, lod)
            o, b, vol = solid_check(sk)
            assert o == 0 and b == 0, "Haut %d/%s nicht wasserdicht: offen %d, mehrfach %d" % (k, lod, o, b)
            assert vol > 0, "Haut %d/%s innen nach aussen (Volumen %.6f)" % (k, lod, vol)
            objs = [(sk, k, 0)] + ([(rb, k, 1)] if rb else [])
            verts, tris = collect(objs)
            parts.append(pio.encode_part("seg%d" % k, lod, verts, tris))
            stats.append((lod, k, len(verts), len(tris), vol))
            if args.preview and lod == "fine":
                pass  # Objekte bleiben fuer die Vorschau in der Szene
            elif True:
                bpy.data.objects.remove(sk)
                if rb:
                    bpy.data.objects.remove(rb)
    for s in stats:
        print("LOD %-6s Segment %d: %5d Ecken, %6d Dreiecke, Volumen der Haut %.5f m3" % s)
    for lod in args.lods.split(","):
        print("SUMME %-6s %d Dreiecke" % (lod, sum(s[3] for s in stats if s[0] == lod)))
    meta = {
        "name": "cinder-segring",
        "step": "3C-1",
        "script": pio.sha256_files([os.path.abspath(__file__), os.path.join(HERE, "pods_mesh_io.py")]),
        "surface": [list(p) for p in SURFACE],
        "params": PARAMS,
    }
    size = pio.write_podmesh(args.out, meta, parts)
    print("geschrieben:", args.out, size, "Bytes")
    if args.preview:
        preview(args.preview)


main()
