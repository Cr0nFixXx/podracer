"""Cinder CX-32, Schritt 3C-4c-1: Rechenwerkzeug fuer den Hub des Segmentrings (kein Blender, kein Spielcode).

Frage (Issue #38): Der Ring oeffnet mit RING_GAIN 0,11 aus der Spielkamera nur 3,6 bis 7,2 Pixel, der Auftraggeber sieht keinen Unterschied.
Was verlangt ein groesserer Hub von der Mechanik aus `pods_cinder_ringhw.py` (Zweigelenk-Lenker B - K - S, Langloch-Laschen)?

Das Skript laedt den vorhandenen Loeser (`solve_station`) unveraendert, ersetzt nur `bpy`, `bmesh` und `mathutils` durch Attrappen und ruft `main()` nicht auf.
Es setzt `A_MAX` und die Gliedlaenge `L` je Station und meldet, ob der Lenker den Hub erreicht und wie gross Restfehler und Laschen werden.

Aufruf:
    python3 tools/harness/pods_ring_reach.py                 # Tabelle fuer mehrere RING_GAIN
    python3 tools/harness/pods_ring_reach.py --gain 0.33     # eine Zeile je Station mit allen Zahlen
    python3 tools/harness/pods_ring_reach.py --json out.json # Rohdaten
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


def reach(ns, gain, name, zb, L0, side, kfrac, margin=0.02):
    """Kleinste Laenge L >= 0,05 (Schritt 5 mm), bei der der Loeser den Hub schafft und `L1 + L2` mindestens `margin` ueber dem groessten Abstand B-S liegt."""
    ns["A_MAX"] = gain * ns["SERVO_MAX"]
    L = 0.05
    while L < 0.60:
        try:
            r = ns["solve_station"](name, zb, L, side, kfrac)
            B, S0, pole = r["B"], r["S0"], ns["POLE"]
            dmax = max(ns["dist"](B, ns["rot"](S0, pole, ns["A_MAX"] * i / 8)) for i in range(9))
            if r["L1"] + r["L2"] >= dmax + margin:
                r["dmax"] = dmax
                r["L"] = L
                return r
        except ValueError:
            pass
        L += 0.005
    return None


STRUT_R = 0.015   # Zylinderradius (m)
STRUT_CLEAR = 0.030  # Abstand der Zapfen von Wand und Haut (Zylinderradius und Beschlag)
# Kandidaten: (Name, z Fuss an der Wand, z Anker unter der Haut, U (Lage in t als Anteil des halben Segmentwinkels), Seite)
STRUTS = [
    ("A vorn->hinten", 1.64, 2.46, 0.28, +1),
    ("B hinten->vorn", 2.46, 1.74, 0.28, -1),
]


def strut(ns, gain, name, zb, zs, u, side):
    """Schraeg liegender Zylinder (Haubenstuetze): Fuss B auf der Wand, Anker S0 unter der Haut. Rechnet Laenge zu / offen, Hub und Abstaende (m)."""
    ns["A_MAX"] = gain * ns["SERVO_MAX"]
    dist, rot, pole = ns["dist"], ns["rot"], ns["POLE"]
    t = ns["ring_r"](zb) * math.sin(side * u * ns["theta_half"](zb))
    B = (zb, ns["h_liner"](zb, t) + STRUT_CLEAR)
    S0 = (zs, ns["h_in"](zs, t) - STRUT_CLEAR)
    S1 = rot(S0, pole, ns["A_MAX"])
    clear_w = clear_s = clear_w_open = 9.0
    for i in range(101):
        f = i / 100
        z, h = B[0] + (S0[0] - B[0]) * f, B[1] + (S0[1] - B[1]) * f
        clear_w, clear_s = min(clear_w, h - ns["h_liner"](z, t)), min(clear_s, ns["h_in"](z, t) - h)
        z, h = B[0] + (S1[0] - B[0]) * f, B[1] + (S1[1] - B[1]) * f
        clear_w_open = min(clear_w_open, h - ns["h_liner"](z, t))
    lens = [dist(B, rot(S0, pole, ns["A_MAX"] * i / 8)) for i in range(9)]
    d0 = dist(B, S0)
    return {"name": name, "gain": gain, "t": t, "B": B, "S0": S0, "closed": d0, "open": max(lens), "stroke": max(lens) - d0, "ratio": max(lens) / d0,
            "clearWall": clear_w - STRUT_R, "clearSkin": clear_s - STRUT_R, "clearWallOpen": clear_w_open - STRUT_R,
            "tiltClosed": math.degrees(math.atan2(S0[1] - B[1], S0[0] - B[0])), "tiltOpen": math.degrees(math.atan2(S1[1] - B[1], S1[0] - B[0]))}


def main_struts(ns, gains):
    print("Schraeg liegende Zylinder (Radius %.0f mm, Zapfen %.0f mm von Wand und Haut); Abstand = Rohrwand zu Wand / Haut\n" % (STRUT_R * 1000, STRUT_CLEAR * 1000))
    for g in gains:
        for (n, zb, zs, u, sd) in STRUTS:
            r = strut(ns, g, n, zb, zs, u, sd)
            print("g %.2f %-15s t %+.3f | zu %4.0f mm  offen %4.0f mm  Hub %3.0f mm (x%.2f) | frei Wand %2.0f  Haut %2.0f mm, offen Wand %2.0f mm | Neigung zu %5.1f  offen %5.1f Grad" % (
                g, n, r["t"], r["closed"] * 1000, r["open"] * 1000, r["stroke"] * 1000, r["ratio"], r["clearWall"] * 1000, r["clearSkin"] * 1000, r["clearWallOpen"] * 1000, r["tiltClosed"], r["tiltOpen"]))
        print()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--gain", type=float, default=None)
    ap.add_argument("--json", default=None)
    ap.add_argument("--struts", action="store_true", help="schraeg liegende Zylinder statt Zweigelenk-Lenker rechnen")
    args = ap.parse_args()
    ns = load()
    if args.struts:
        main_struts(ns, [args.gain] if args.gain else [0.22, 0.33, 0.44])
        return
    gains = [args.gain] if args.gain else [0.11, 0.165, 0.22, 0.275, 0.33, 0.44]
    out = []
    print("Spielkamera: %.0f Pixel je Meter (Messung 3C-4c-0). Hub = Kante bei vollem Servo.\n" % PX_PER_M)
    print("%-6s %-8s | %-12s | %-34s | %s" % ("GAIN", "a_max", "Hub vorn/hinten (px)", "Station: L  | Reichweite | Klaffen | Knie unten/oben | Zapfen S | Lasche S/K halb (mm)", ""))
    for g in gains:
        a, h0, h1 = edge_hubs(ns, g)
        head = "%-6.3f %-8.4f | %5.0f / %-5.0f | " % (g, a, h0 * 1000 * PX_PER_M / 1000, h1 * 1000 * PX_PER_M / 1000)
        rows = []
        for (name, zb, L0, side, kfrac) in ns["STATIONS"]:
            r = reach(ns, g, name, zb, L0, side, kfrac)
            if r is None:
                rows.append("%s: KEINE Loesung" % name)
                out.append({"gain": g, "station": name, "ok": False})
                continue
            rows.append(
                "%s L %3.0f mm (heute %3.0f) | d %3.0f / L1+L2 %3.0f | Klaffen %4.1f | Knie %4.1f/%4.1f | S %4.1f | Lasche %4.1f/%4.1f | Knie z %.3f"
                % (name, r["L"] * 1000, L0 * 1000, r["dmax"] * 1000, (r["L1"] + r["L2"]) * 1000, r["gapMax"] * 1000, r["lower"]["kneeErr"] * 1000, r["upper"]["kneeErr"] * 1000,
                   r["upper"]["sErr"] * 1000, r["upper"]["lugS"]["half"] * 1000, r["upper"]["lugK"]["half"] * 1000, r["K0"][0])
            )
            out.append({"gain": g, "station": name, "ok": True, "L": r["L"], "dmax": r["dmax"], "gapMax": r["gapMax"], "kneeLower": r["lower"]["kneeErr"], "kneeUpper": r["upper"]["kneeErr"],
                        "sErr": r["upper"]["sErr"], "lugS": r["upper"]["lugS"]["half"], "lugK": r["upper"]["lugK"]["half"], "kneeZ": r["K0"][0], "sRise": r["sRise"], "kneeRise": r["kneeRise"]})
        print(head + rows[0])
        for r in rows[1:]:
            print(" " * len(head) + r)
        print()
    if args.json:
        json.dump(out, open(args.json, "w"), indent=1)


if __name__ == "__main__":
    main()
