# 3D-2b-3-4b: Messskripte (Bildzeit des Strahls im Spiel)

Kopien der Skripte vom GPU-Rechner (`/root`), ohne Zugangsdaten. Bericht: [3D-2b](../3D-2b.md), Abschnitt 3D-2b-3-4b. Rohwerte: `hauptbild.csv`.

- `drive.js`: Vorlage (`__CAM__`, `__REAR__`, `__HELD__`), fährt das Rennen 2,5 s mit Schub 1 und stellt Kamera und Rückblick ein (`g.paused = false`, `g.keys` ersetzen, `g.update` selbst aufrufen; `again` setzt die Racer zurück, `snap` nimmt das Bild wie es steht).
- `jets_4b_all.sh`: Bilder (`jets=0|2`) und die Hauptreihe mit `tools/harness/kosten.mjs` (GPU-Zeit je Durchgang, WebGPU). Maßgeblich ist der Durchgang „Hauptbild“, nicht „Gesamt“ und nicht die Summe.
- `jets_4b_exp.sh`, `jets_4b_exp2.sh`, `jets_4b_nojet.sh`, `jets_4b_diag.sh`, `diag.js`: Kontrollen (Netze entfernt, nur Held, nur Gegner, alte Flammen aus, Sichtbarkeit prüfen). `nojet` ist **ungültig** (siehe Bericht).
- `jets_4b_gl.sh`, `jets_4b_gl2.sh`, `measure_gl.js`, `measure_gl2.js`, `jets_4b_fps.sh`, `measure_fps.js`: WebGL2 und Bildfolge (nur Rauschband, keine belastbare GPU-Zeit).
- `analyse.py`, `make_tables.py`: Auswertung der JSON-Dateien von `kosten.mjs` (`JSON_OUT`).

Ablauf auf dem GPU-Rechner: Skripte und `drive.js` nach `/root` kopieren, `LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw bash /root/jets_4b_all.sh` im Hintergrund (rund 20 min, Karte nicht teilen).
