#!/usr/bin/env python3
"""3D-2b-3-4c: Auswertung von jets4c_all.log (Ausgabe von tools/harness/kosten.mjs, eine Zeile `Hauptbild` je Lauf).

Aufruf: python3 analyse_4c.py jets4c_all.log
Gibt eine Markdown-Tabelle aus: Hauptbild je Variante, Differenz gegen j0_base und j2_base (Rauschband laut 3D-2b-3-4b: 0,13 ms),
dazu Dreiecke und Aufrufe (muessen je Lauf > 0 sein, sonst ist der Lauf ungueltig) und, falls vorhanden, den TEILE-Block.
"""
import re
import sys

text = open(sys.argv[1], encoding="utf-8").read()
runs, cur = [], None
for line in text.splitlines():
    m = re.match(r"^##### (\S+) jets=(\d)", line)
    if m:
        cur = {"tag": m.group(1), "jets": int(m.group(2)), "haupt": None, "tris": None, "calls": None, "fehler": False, "teile": []}
        runs.append(cur)
        continue
    if cur is None:
        continue
    if line.startswith("FEHLER"):
        cur["fehler"] = True
    m = re.match(r"^Gesamt\s+([\d,]+) ms · ([\d.]+) Mio\. Dreiecke · (\d+) Aufrufe", line)
    if m:
        cur["tris"], cur["calls"] = float(m.group(2)), int(m.group(3))
    m = re.match(r"^\s*([\d,]+) ms\s+Hauptbild(?: ×(\d+))?\s", line)
    if m and cur["haupt"] is None:
        cur["haupt"] = float(m.group(1).replace(",", "."))
    m = re.match(r"^\s*([\d,]+) ms\s+(.+?)\s+(\d+) Objekte\s+(\d+) Tsd\. Dreiecke", line)
    if m:
        cur["teile"].append((float(m.group(1).replace(",", ".")), m.group(2).strip(), int(m.group(3)), int(m.group(4))))

by = {r["tag"]: r for r in runs}
j0 = [r["haupt"] for r in runs if r["tag"].startswith("j0_base") and r["haupt"] is not None]
j2 = [r["haupt"] for r in runs if (r["tag"].startswith("j2_base") or r["tag"].startswith("j2_teile")) and r["haupt"] is not None]  # j2_teile misst vorab ebenfalls das ganze Bild ohne Eingriff
b0 = sum(j0) / len(j0) if j0 else None
b2 = sum(j2) / len(j2) if j2 else None


def d(v, b):
    return "–" if v is None or b is None else f"{v - b:+.2f}".replace(".", ",")


print(f"Basis `jets=0` (Mittel aus {len(j0)}): {b0:.2f} ms · Basis `jets=2` (Mittel aus {len(j2)}): {b2:.2f} ms\n".replace(".", ",") if b0 and b2 else "Basis fehlt\n")
print("| Lauf | `jets` | Hauptbild ms | gegen `jets=0` | gegen `jets=2` | Mio. Dreiecke | Aufrufe | gültig |")
print("|---|---|---|---|---|---|---|---|")
for r in runs:
    ok = (not r["fehler"]) and r["haupt"] is not None and (r["calls"] or 0) > 0
    h = "–" if r["haupt"] is None else f"{r['haupt']:.2f}".replace(".", ",")
    print(f"| `{r['tag']}` | {r['jets']} | {h} | {d(r['haupt'], b0)} | {d(r['haupt'], b2)} | {r['tris'] if r['tris'] is not None else '–'} | {r['calls'] if r['calls'] is not None else '–'} | {'ja' if ok else 'NEIN (Fehler oder 0 Aufrufe)'} |")

for r in runs:
    if r["teile"]:
        print(f"\nTEILE-Block `{r['tag']}` (Zeit, die das Bild ohne dieses Material schneller wird; > 0,12 ms):")
        for ms, name, n, k in sorted(r["teile"], reverse=True)[:12]:
            print(f"- {ms:.2f} ms  {name}  ({n} Objekte, {k} Tsd. Dreiecke)".replace(".", ","))
