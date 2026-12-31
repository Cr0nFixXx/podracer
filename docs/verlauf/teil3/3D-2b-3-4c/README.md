# 3D-2b-3-4c: Messskripte (Ursache der Cockpit-Mehrkosten des Strahls)

Kopien der Skripte vom GPU-Rechner (`/root`), ohne Zugangsdaten. Bericht: [3D-2b](../3D-2b.md), Abschnitt 3D-2b-3-4c. Vorgänger: [3D-2b-3-4b](../3D-2b-3-4b/) (`drive.js` wird von dort benutzt).

- `hull_probe.js`: Geometrie, kein Zeitwert. Je Strahl: liegt die Kamera in der Hülle, welcher Anteil des Bildes (Raster 48 × 27) wird von der Hülle bedeckt, Skala, Abstand, `frustumCulled`.
- `reset_check.js`: wer zeigt die Netze wieder an? Versteckt sie mit und ohne `g.paused` und zählt nach 400 ms die sichtbaren.
- `jets_4c_probe.sh`: führt beides nacheinander aus (Cockpit, Verfolger, Rückblick; `live.mjs shot` zuerst, sonst ist `g` undefiniert). Rund 3 min.
- `jets_4c_all.sh`: Messreihe Hauptbild im Cockpit mit `kosten.mjs` (`jets=0|1|2`, Netze versteckt, alle / Held / Gegner auf Skala 1e-5, `TEILE=1`). Rund 12 min, die Karte darf niemand sonst nutzen.

Ablauf auf dem GPU-Rechner: die vier Dateien nach `/root` kopieren (`drive.js` liegt dort schon), erst `jets_4c_all.sh` **oder** `jets_4c_probe.sh` im Hintergrund starten (nie beide zugleich), Ergebnis in `/root/jets4c_all.log`, `/root/jets4c_probe.log` und `/root/out/jets4c/*.json`.

Maßgeblich ist der Durchgang „Hauptbild“ (dort werden die Strahlen gezeichnet), nicht „Gesamt“.
