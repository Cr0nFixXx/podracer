"""3C-2a: Welche Gelenkachse fuer die 90-Grad-Segmente des Cinder? Rechnet Varianten auf der echten Geometrie durch.

Aufruf (reines Python, kein Blender noetig):
    python3 tools/harness/pods_ring_hinge.py [Winkel_in_Grad ...]

Gelesen wird `src/assets/pods/cinder-segring.json` (feine Stufe, Segment 0 bei 45 Grad und seine beiden Nachbarn durch Symmetrie).
Alle Segmente bewegen sich gleich (Spiegelsymmetrie an den Fugen), deshalb genuegt Segment 0 und die Pruefung der Fugenebenen.

Koordinaten je Segment: n = radial nach aussen durch die Segmentmitte, t = tangential, z = Achse.
Die Gelenkachse ist eine Gerade in Richtung t im Punkt (nA, zA).

Masse (je Winkel und Variante, in mm):
  drift   groesste Verschiebung eines Punktes der Gelenkkante (soll ~0 sein, dort sitzt das Gelenk)
  dring   tiefstes Eindringen eines Punktes des Segments in die feste Wand (Wandstaerke `thick` unter der Flaechenfunktion,
          vor z0 und hinter z1); positiv = durchdringt
  kreuz   groesstes Ueberschreiten einer Fugenebene (Segment 0 darf die Ebenen y = 0 und x = 0 nicht kreuzen, sonst trifft es den Nachbarn)
  vorn/hinten  mittlere Anhebung der Vorder- und der Hinterkante ueber die Flaechenfunktion
  Bei E und F gibt es kein Gelenk: `drift` ist dort die Verschiebung der Hinterkante (Absicht).
"""
import base64
import json
import math
import os
import struct
import sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
D = json.load(open(os.path.join(ROOT, "src/assets/pods/cinder-segring.json")))
SURF = D["meta"]["surface"]
PR = D["meta"]["params"]
Z0, Z1, THICK = PR["z0"], PR["z1"], PR["thick"]
ALPHA = math.radians(PR["centers"][0])
SN, CS = math.sin(ALPHA), math.cos(ALPHA)


def rr(z):
    if z <= SURF[0][0]:
        return SURF[0][1]
    for (za, ra), (zb, rb) in zip(SURF, SURF[1:]):
        if z <= zb:
            return ra + (rb - ra) * (z - za) / (zb - za)
    return SURF[-1][1]


def arr(fmt, s):
    b = base64.b64decode(s)
    return struct.unpack("<%d%s" % (len(b) // struct.calcsize(fmt), fmt), b)


def load():
    p = next(q for q in D["parts"] if q["lod"] == "fine" and q["id"] == "seg0")
    q = arr("h", p["pos"])
    c, h = p["center"], p["half"]
    m = arr("B", p["msk"])
    out = []
    for i in range(p["n"]):
        x = c[0] + q[i * 3] / 32767 * h[0]
        y = c[1] + q[i * 3 + 1] / 32767 * h[1]
        z = c[2] + q[i * 3 + 2] / 32767 * h[2]
        out.append((x * SN + y * CS, x * CS - y * SN, z, m[i * 4 + 3]))  # n, t, z, Werkstoff
    return out


def to_xy(n, t):
    return n * SN + t * CS, n * CS - t * SN


def rot(n, z, nA, zA, beta, front_hinge):
    """Drehung in der (n, z)-Ebene um die Achse (nA, zA); Vorderkante festhalten und hinten anheben, oder umgekehrt."""
    vn, vz = n - nA, z - zA
    c, s = math.cos(beta), math.sin(beta)
    if front_hinge:  # +z zeigt nach aussen
        return nA + vn * c + vz * s, zA - vn * s + vz * c
    return nA + vn * c - vz * s, zA + vn * s + vz * c  # -z zeigt nach aussen


def variants():
    r0, r1 = rr(Z0), rr(Z1)
    k = math.cos(math.pi / 4)
    return {
        "A Sehne vorn": dict(nA=r0 * k, zA=Z0, front=True, slide=0.0),
        "B Sehne hinten": dict(nA=r1 * k, zA=Z1, front=False, slide=0.0),
        "C Tangente vorn": dict(nA=r0, zA=Z0, front=True, slide=0.0),
        "D Tangente hinten": dict(nA=r1, zA=Z1, front=False, slide=0.0),
        "E Spreizen (radial)": dict(nA=r1, zA=Z1, front=False, slide=1.0, tilt=0.0),
        "F Spreizen + Kippen": dict(nA=r1, zA=Z1, front=False, slide=1.0, tilt=0.5),
    }


def pose(V, v, beta):
    """Pose der Variante bei Oeffnungswinkel beta. Spreizen: Weg d = Hebelarm 0,5 m mal sin(beta) radial, Kippen nach `tilt`."""
    out = []
    for n, t, z, mat in V:
        if v.get("slide"):
            tilt = beta * v.get("tilt", 0.0)
            n2, z2 = rot(n, z, v["nA"], v["zA"], tilt, v["front"]) if tilt else (n, z)
            n2 += v["slide"] * 0.5 * math.sin(beta)
        else:
            n2, z2 = rot(n, z, v["nA"], v["zA"], beta, v["front"])
        out.append((n2, t, z2, mat))
    return out


def measure(V, P, v):
    """drift: groesste Verschiebung der AUSSENHAUT-Punkte auf der Gelenkkante (ganze Kante, Mitte und Ecken);
    dring/kreuz wie oben; lf, lr: mittlere Anhebung der Vorder- und der Hinterkante (Aussenhaut) ueber die Flaechenfunktion."""
    outer = lambda n, t, z: math.hypot(n, t) >= rr(z) - 0.0035
    hinge = [i for i, (n, t, z, m) in enumerate(V) if m == 0 and abs(z - v["zA"]) < 0.004 and outer(n, t, z)]
    drift = max((math.dist(V[i][:3], P[i][:3]) for i in hinge), default=0.0)
    front = [i for i, (n, t, z, m) in enumerate(V) if m == 0 and abs(z - Z0) < 0.004 and outer(n, t, z)]
    rear = [i for i, (n, t, z, m) in enumerate(V) if m == 0 and abs(z - Z1) < 0.004 and outer(n, t, z)]
    rise = lambda idx: sum(math.hypot(P[i][0], P[i][1]) - rr(V[i][2]) for i in idx) / len(idx)
    pen = cross = 0.0
    for (n, t, z, m) in P:
        x, y = to_xy(n, t)
        rho = math.hypot(x, y)
        cross = max(cross, -y, -x)
        if z < Z0 or z > Z1:
            r = rr(z)
            if r - THICK < rho < r:
                pen = max(pen, min(r - rho, rho - (r - THICK)))
    return drift * 1000, pen * 1000, cross * 1000, rise(front) * 1000, rise(rear) * 1000


def main():
    betas = [float(a) for a in sys.argv[1:]] or [10.0, 20.0, 30.0]
    V = load()
    print("Segment 0 fein: %d Ecken. Fester Rumpf: Wand %.0f mm unter der Flaechenfunktion vor z=%.2f und hinter z=%.2f\n" % (len(V), THICK * 1000, Z0, Z1))
    print("%-22s %5s %9s %9s %9s %9s %9s" % ("Variante", "Grad", "drift mm", "dring mm", "kreuz mm", "vorn mm", "hinten mm"))
    for name, v in variants().items():
        for b in betas:
            P = pose(V, v, math.radians(b))
            d, p, c, lf, lr = measure(V, P, v)
            print("%-22s %5.0f %9.1f %9.1f %9.1f %9.1f %9.1f" % (name, b, d, p, c, lf, lr))
        print()


main()
