"""Gemeinsamer Exporter der Blender-Modelle des Teils 3 (Pods).

Liest ein ausgewertetes Blender-Netz (alle Modifier angewendet) und schreibt es als quantisierte Daten
("podmesh/1"), die `src/game/podMesh.ts` ohne Blender und ohne Browser lädt (Node-Prüfung und Spiel).

Koordinaten werden unverändert übernommen (Motorrahmen des Spiels: z entlang der Achse, Winkel ab +y nach +x).
Es gibt keine Achsenumrechnung. Einheiten sind Meter.

Format je Teil (alle Felder Base64 von little-endian Arrays):
  pos  Int16  x3   Position, quantisiert in die Hüllbox:  p = center + q / 32767 * half
  nrm  Int8   x3   Normale, q / 127
  uv   Int16  x2   UV in Metern, q / 2048 (das Spiel teilt durch TILE)
  msk  Uint8  x4   Maske RGBA = Kante, Vertiefung, Hitze, Werkstoff (0 = Lack, 1 = Innenstahl)
  idx  Uint16 x3   Dreiecke
"""
import base64
import hashlib
import json
import math
import os
import struct
import sys

import bpy
import bmesh


def sha256_files(paths):
    h = hashlib.sha256()
    for p in paths:
        with open(p, "rb") as f:
            h.update(f.read())
    return h.hexdigest()


def b64(fmt, values):
    return base64.b64encode(struct.pack("<%d%s" % (len(values), fmt), *values)).decode("ascii")


def evaluated_triangles(obj, attr_fn):
    """Wertet das Objekt (mit Modifiern) aus und liefert eindeutige Ecken und Dreiecke.

    attr_fn(position Vector, normal Vector) -> (uv(2), mask(4)); wird je eindeutiger Ecke einmal aufgerufen.
    """
    dg = bpy.context.evaluated_depsgraph_get()
    ev = obj.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.triangulate(bm, faces=bm.faces[:], quad_method="BEAUTY", ngon_method="BEAUTY")
    bm.to_mesh(me)
    bm.free()
    me.calc_loop_triangles()
    normals = me.corner_normals
    verts, keys, tris = [], {}, []
    for lt in me.loop_triangles:
        tri = []
        for li in lt.loops:
            vi = me.loops[li].vertex_index
            p = me.vertices[vi].co
            n = normals[li].vector
            key = (vi, round(n.x, 3), round(n.y, 3), round(n.z, 3))
            ix = keys.get(key)
            if ix is None:
                ix = len(verts)
                keys[key] = ix
                uv, msk = attr_fn(p.copy(), n.copy())
                verts.append((p.x, p.y, p.z, n.x, n.y, n.z, uv[0], uv[1], msk[0], msk[1], msk[2], msk[3]))
            tri.append(ix)
        tris.append(tuple(tri))
    bpy.data.meshes.remove(me)
    return verts, tris


def encode_part(part_id, lod, verts, tris):
    xs = [v[0] for v in verts]
    ys = [v[1] for v in verts]
    zs = [v[2] for v in verts]
    c = [(max(a) + min(a)) / 2 for a in (xs, ys, zs)]
    h = [max((max(a) - min(a)) / 2, 1e-6) for a in (xs, ys, zs)]
    pos, nrm, uv, msk = [], [], [], []
    for v in verts:
        for k in range(3):
            pos.append(int(round((v[k] - c[k]) / h[k] * 32767)))
        l = math.sqrt(v[3] ** 2 + v[4] ** 2 + v[5] ** 2) or 1.0
        for k in range(3):
            nrm.append(int(round(max(-1.0, min(1.0, v[3 + k] / l)) * 127)))
        uv.append(int(round(max(-15.99, min(15.99, v[6])) * 2048)))
        uv.append(int(round(max(-15.99, min(15.99, v[7])) * 2048)))
        for k in range(4):
            msk.append(int(round(max(0.0, min(1.0, v[8 + k])) * 255)))
    idx = [i for t in tris for i in t]
    assert len(verts) < 65536, "zu viele Ecken fuer Uint16: %d" % len(verts)
    return {
        "id": part_id,
        "lod": lod,
        "n": len(verts),
        "tris": len(tris),
        "center": [round(x, 7) for x in c],
        "half": [round(x, 7) for x in h],
        "pos": b64("h", pos),
        "nrm": b64("b", nrm),
        "uv": b64("h", uv),
        "msk": b64("B", msk),
        "idx": b64("H", idx),
    }


def write_podmesh(path, meta, parts):
    meta = dict(meta)
    meta["blender"] = bpy.app.version_string
    doc = {"format": "podmesh/1", "meta": meta, "parts": parts}
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(doc, f, separators=(",", ":"))
        f.write("\n")
    return os.path.getsize(path)


def solid_report(obj_or_bm):
    """Zaehlt offene und nicht-mannigfaltige Kanten eines bmesh (0/0 = wasserdicht)."""
    bm = obj_or_bm
    open_e = sum(1 for e in bm.edges if len(e.link_faces) == 1)
    bad_e = sum(1 for e in bm.edges if len(e.link_faces) > 2)
    return open_e, bad_e


def argv_after_dashes():
    return sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
