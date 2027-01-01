#!/usr/bin/env python3
"""3D-2b-3-5c: Auswertung der Rohwerte von webgl_5c.sh (ein JSON je Backend, Stufe, Kamera).

Aufruf:  python3 webgl_5c_auswerten.py <Ordner mit *_cam*.json>
Die Datei enthaelt das JSON-Ergebnis als String-Literal (so druckt `live.mjs eval`), daher zweimal laden.
Urteil je Methode: belastbar, wenn |mittlere gepaarte Differenz| > 3 * Standardfehler (sd / sqrt(Bloecke)), sonst nicht belastbar.
Exit 0, wenn alle Dateien gelesen wurden (das Urteil steht in der Ausgabe, es ist kein Fehlerzeichen).
"""
import glob, json, math, os, sys


def laden(pfad):
    text = open(pfad, encoding="utf-8").read().strip()
    # `live.mjs eval` haengt eine Fusszeile "[0.0 s, 3 Meldungen]" an (wie in kosten.mjs: ab dem letzten "\n[" abschneiden)
    if "\n[" in text:
        text = text[: text.rfind("\n[")].strip()
    erst = json.loads(text)
    return json.loads(erst) if isinstance(erst, str) else erst


def urteil(p):
    return "belastbar" if p["belastbar"] else "NICHT belastbar"


def main():
    ordner = sys.argv[1] if len(sys.argv) > 1 else "."
    dateien = sorted(glob.glob(os.path.join(ordner, "*_cam*.json")))
    if not dateien:
        print("keine *_cam*.json in", ordner)
        return 1
    kopf = "{:<7} {:<8} {:<5} | {:>8} {:>8} {:>9} | {:>9} {:>7} {:>6} {:>16} | {:>9} {:>7} {:>6} {:>16}"
    print(kopf.format("Backend", "Stufe", "Kam", "AN med", "AUS med", "Diff med", "A gep.", "SE", "z", "Urteil A", "B gep.", "SE", "z", "Urteil B"))
    for d in dateien:
        r = laden(d)
        if "fehler" in r:
            print(os.path.basename(d), "UNGUELTIG:", r["fehler"])
            continue
        a, b = r["A_einzelbild"], r["B_durchsatz"]
        ap, bp = a["gepaart_blockmedian"], b["gepaart"]
        kam = "Verf." if r["cam"] == 0 else "Cockp"
        print(kopf.format(r["backend"], r["preset"], kam,
                          "%.2f" % a["an"]["median"], "%.2f" % a["aus"]["median"], "%+.2f" % a["diff_der_mediane"],
                          "%+.3f" % ap["mittel"], "%.3f" % ap["se"], "%.1f" % ap["z"], urteil(ap),
                          "%+.3f" % bp["mittel"], "%.3f" % bp["se"], "%.1f" % bp["z"], urteil(bp)))
        print("        Streuung (ms): Einzelbild AN p10/p90 %.2f/%.2f, AUS %.2f/%.2f; sd der Blockdifferenzen A %.3f, B %.3f; Bloecke %d x %d Bilder, %s"
              % (a["an"]["p10"], a["an"]["p90"], a["aus"]["p10"], a["aus"]["p90"], ap["sd"], bp["sd"], r["blocks"], r["per"], r["reihenfolge"]))
        print("        Durchsatz B (ms/Bild): AN %.2f, AUS %.2f" % (b["an"]["median"], b["aus"]["median"]))
        c = r.get("C_cpu_render")
        if c:  # nur in Laeufen ab der zweiten Fassung des Skripts (CPU-Zeit von g.render ohne Warten auf die Karte)
            cp = c["gepaart"]
            print("        C CPU-Zeit g.render (ms): AN %.2f, AUS %.2f, gepaart %+.3f, SE %.3f, z %.1f, 95%%-Bereich [%+.2f, %+.2f] -> %s"
                  % (c["an"]["median"], c["aus"]["median"], cp["mittel"], cp["se"], cp["z"], cp["mittel"] - 1.96 * cp["se"], cp["mittel"] + 1.96 * cp["se"], urteil(cp)))
        print("        A gepaart 95%%-Bereich [%+.2f, %+.2f]" % (ap["mittel"] - 1.96 * ap["se"], ap["mittel"] + 1.96 * ap["se"]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
