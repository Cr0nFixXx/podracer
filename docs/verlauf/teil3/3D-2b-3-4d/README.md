# 3D-2b-3-4d: Skripte (Schrittzahl nach Länge des Strahlstücks)

Kopien der Skripte vom CPU- und GPU-Rechner (`/root`), ohne Zugangsdaten. Bericht: [3D-2b](../3D-2b.md), Abschnitt 3D-2b-3-4d. Vorgänger: [3D-2b-3-4c](../3D-2b-3-4c/) (Messreihe, Ursache), [3D-2b-3-4b](../3D-2b-3-4b/) (`drive.js`).

- `mut4d.py` (CPU-Rechner): 27 echte Mutationen an `podJet.ts` und `render/exhaust.ts`; je Mutation eine Kopie des Baums, die Tests der Gruppe `3D-2b` müssen fehlschlagen. Rund 90 s. `python3 /root/mut4d.py [Name …]`.
- `steps_4d.sh` (GPU-Rechner): Bildprobe des Strahls, Vorher (`git archive <Commit>`, Standard `9535753`) gegen Nachher (Arbeitsbaum), WebGPU und WebGL2, Dämmerung, alle Triebwerke, Lauf und Boost, Montage und Verfolger, drei Racer; dazu mit `GROUND=1` der Tiefenzweig. Rund 15 min. Ausgabe `/root/steps_4d.log`, Bilder `/root/out/jet_s0d_*` und `jet_s1d_*` (`g0d`/`g1d` mit Boden).
- `steps_4d_cmp.py` (GPU-Rechner, ruft `steps_4d.sh` am Ende): Unterschied (Pixel über 8 von 255), Rauschmaß (Hochpass-Energie nachher / vorher, Grenze 1,05), Ausbrennen (höchstens 0,5 %). Exit 1 bei Überschreitung. **Kein 0-Pixel-Vergleich:** der Schrittabstand ändert sich absichtlich.
- `steps_4d_time.sh` (GPU-Rechner): Messreihe Hauptbild im Cockpit (`kosten.mjs`, WebGPU, Radeon Pro VII), `jets=0|1|2` je zweimal, 40 Bilder je Lauf, ungültige Läufe (keine Zeitstempel des Hauptbilds) bis zu zweimal wiederholt. Rund 10 min. Ziel: `jets=2` unter +1 ms gegen `jets=0` (vorher +2,06 ms, Rauschband 0,13 ms).

Ablauf: `steps_4d.sh` und `steps_4d_time.sh` **nie zugleich** und nie neben `gates.sh` auf der Karte (die Messung gehört der Karte). Maßgeblich ist der Durchgang „Hauptbild“, nicht „Gesamt“.
