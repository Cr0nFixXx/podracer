"""Cinder CX-32, Schritt 3C-4c-1 / 3C-4c-2b: Rechenwerkzeug fuer den Hub des Segmentrings und die Zylinder darunter (kein Blender, kein Spielcode).

Frage (Issue #38): Der Ring oeffnet mit RING_GAIN 0,11 aus der Spielkamera nur 3,6 bis 7,2 Pixel. Was verlangt ein groesserer Hub von den schraeg liegenden
Zylindern (`podRingStrut.ts`), die die Zweigelenk-Lenker aus 3C-3b ersetzen? Seit 3C-4c-2b rechnet das Werkzeug mit den Fuss- und Ankerpunkten aus
`pods_cinder_ringhw.py` (`STRUTS`, `strut_points`: Fuss auf der Wand, Anker unter der Unterkante der Querrippe), also mit denselben Zahlen wie das Spiel.
(Der alte Loeser der Lenker, `solve_station`, ist mit 3C-4c-2b entfernt; seine Tabellen stehen im Bericht docs/verlauf/teil3/3C-4c-1.md.)

Das Skript laedt `pods_cinder_ringhw.py` ohne `main()` und mit Attrappen fuer `bpy`, `bmesh` und `mathutils`.

Aufruf:
    python3 tools/harness/pods_ring_reach.py                 # Tabelle fuer mehrere RING_GAIN
    python3 tools/harness/pods_ring_reach.py --gain 0.33     # nur dieses RING_GAIN
    python3 tools/harness/pods_ring_reach.py --json out.json # Rohdaten
(`--struts` bleibt als Name erhalten und tut dasselbe.)
"""
import argparse
import json
import math
import os
import sys
import types

HERE = os.path.dirname(os.path.abspath(__file__))
PX_PER_M = 30.0  # Spielkamera 75 Grad, 13,5 m hinter dem Pod (Messung 3C-4c-0)


class _Dummy:
    def __init__(self, *a, **k):
        pass

    def __getattr__(self, n):
        return _Dummy()

    def __call__(self, *a, **k):
        return _Dummy()


class _Stub(types.ModuleType):
    def __getattr__(self, n):
        if n.startswith("__"):
            raise AttributeError(n)
        return _Dummy


def load():
    for m in ("bpy", "bmesh", "mathutils", "bpy_extras"):
        sys.modules.setdefault(m, _Stub(m))
    path = os.path.join(HERE, "pods_cinder_ringhw.py")
    src = open(path, encoding="utf-8").read().rstrip()
    assert src.endswith("main()"), "Skript endet nicht mit main(): Aufbau geaendert, Werkzeug anpassen"
    src = src[: -len("main()")]
    ns = {"__file__": path, "__name__": "ringhw"}
    sys.path.insert(0, HERE)
    exec(compile(src, path, "exec"), ns)
    return ns


def edge_hubs(ns, gain):
    """Hub der beiden Segmentkanten (m) bei vollem Servo: Abstand zum Pol mal sin(a)."""
    a = gain * ns["SERVO_MAX"]
    z0, z1, zp = ns["RING"]["z0"], ns["RING"]["z1"], ns["POLE"][0]
    return a, (z0 - zp) * math.sin(a), (z1 - zp) * math.sin(a)


def strut(ns, gain, sp, steps=400):
    """Laenge zu / offen, Hub und Abstaende der Rohrwand (m) eines Zylinders, Formeln wie `strutClearance` in podRingStrut.ts."""
    a_open = gain * ns["SERVO_MAX"]
    dist, rot, pole, r = ns["dist"], ns["rot"], ns["POLE"], ns["STRUT_RADIUS"]
    h_liner, h_in, rib_h = ns["h_liner"], ns["h_in"], ns["RING"]["ribH"]
    t, F, A0 = sp["t"], sp["foot"], sp["anchor"]
    A1 = rot(A0, pole, a_open)
    wall = skin = rib = wall_open = 9.0
    for i in range(steps + 1):
        f = i / steps
        z, h = F[0] + (A0[0] - F[0]) * f, F[1] + (A0[1] - F[1]) * f
        wall, skin = min(wall, h - r - h_liner(z, t)), min(skin, h_in(z, t) - h - r)
        for rz in ns["CROSS_RIBS"]:
            if abs(rz - sp["zRib"]) < 1e-9:
                continue
            if abs(z - rz) < r:  # die Rippe ist 4 mm dick: der Rohrquerschnitt schneidet sie nur dicht an z = rz
                rib = min(rib, h_in(rz, t) - rib_h - (h + r))
        zz, hh = F[0] + (A1[0] - F[0]) * f, F[1] + (A1[1] - F[1]) * f
        wall_open = min(wall_open, hh - r - h_liner(zz, t))
    lens = [dist(F, rot(A0, pole, a_open * i / 8)) for i in range(9)]
    d0 = dist(F, A0)
    return {"name": sp["name"], "gain": gain, "t": t, "foot": F, "anchor": A0, "closed": d0, "open": max(lens), "stroke": max(lens) - d0, "ratio": max(lens) / d0,
            "clearWall": wall, "clearSkin": skin, "clearRib": rib, "clearWallOpen": wall_open,
            "tiltClosed": math.degrees(math.atan2(A0[1] - F[1], A0[0] - F[0])), "tiltOpen": math.degrees(math.atan2(A1[1] - F[1], A1[0] - F[0]))}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--gain", type=float, default=None)
    ap.add_argument("--json", default=None)
    ap.add_argument("--struts", action="store_true", help="(ohne Wirkung: seit 3C-4c-2b rechnet das Werkzeug nur noch die Zylinder)")
    args = ap.parse_args()
    ns = load()
    gains = [args.gain] if args.gain else [0.11, 0.22, 0.33, 0.44]
    sps = [ns["strut_points"](s) for s in ns["STRUTS"]]
    out = []
    print("Spielkamera: %.0f Pixel je Meter (Messung 3C-4c-0). Zylinderradius %.0f mm, Anker %.0f mm unter der Rippe; Abstand = Rohrwand zu Wand / Haut / Querrippe\n"
          % (PX_PER_M, ns["STRUT_RADIUS"] * 1000, ns["STRUT_UNDER"] * 1000))
    for g in gains:
        a, h0, h1 = edge_hubs(ns, g)
        print("RING_GAIN %.3f  a_max %.4f rad  Hub der Kanten vorn / hinten %.0f / %.0f Pixel" % (g, a, h0 * PX_PER_M, h1 * PX_PER_M))
        for sp in sps:
            r = strut(ns, g, sp)
            out.append(r)
            print("  %-2s t %+.3f | zu %4.0f mm  offen %4.0f mm  Hub %3.0f mm (x%.2f) | frei Wand %2.0f  Haut %2.0f  Rippe %2.0f mm, offen Wand %2.0f mm | Neigung zu %5.1f  offen %5.1f Grad" % (
                r["name"], r["t"], r["closed"] * 1000, r["open"] * 1000, r["stroke"] * 1000, r["ratio"], r["clearWall"] * 1000, r["clearSkin"] * 1000,
                r["clearRib"] * 1000, r["clearWallOpen"] * 1000, r["tiltClosed"], r["tiltOpen"]))
        print()
    if args.json:
        json.dump(out, open(args.json, "w"), indent=1)


if __name__ == "__main__":
    main()
