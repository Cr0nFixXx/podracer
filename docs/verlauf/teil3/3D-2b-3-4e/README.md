# 3D-2b-3-4e: Schritte außerhalb von 2,4 Plume-Radien überspringen (Experiment, Beleg)

Stand: Sitzung 27, dreißigste Fortsetzung. **Kein Spielcode in diesem Ordner.** Der Patch ist ein ungesicherter Arbeitsbaum-Rest der unterbrochenen Sitzung, gefunden auf dem GPU-Rechner (`/root/podracer`, `git diff` gegen `cb41be4`, Änderung vom 31.12. 14:47 UTC). Er ist **nicht** eingebaut und **nicht** bildgeprüft. Er dient als Beleg für Plan und Entscheidung in [3D-2b](../3D-2b.md), Abschnitt 3D-2b-3-3c-0.

| Datei | Inhalt |
|---|---|
| `exhaust_4e_experiment.patch` | der Patch gegen `src/game/render/exhaust.ts` auf `cb41be4`: `If(r < 2,4 · rz)` um den Dichteblock der Schleife (Rauschen, Mantel, Kern, Zellen, Dämpfung) |
| `steps_4e_time.sh` | die Messreihe (Kopie von `steps_4d_time.sh`: `kosten.mjs`, Hauptbild ×4, Cockpit, 40 Bilder je Lauf, `jets=0\|2`, je zweimal) |
| `messreihe_experiment.log` | Rohwerte dieses Laufs (31.12. 14:48 bis 14:51 UTC, GPU-Rechner, WebGPU, Radeon Pro VII) |

## Ergebnis des Probelaufs (Hauptbild ×4, ms)

| Fall | Läufe | Mittel | gegen `jets=0` | 3D-2b-3-4d (ohne Patch) |
|---|---|---|---|---|
| `jets=0` | 6,44; 6,21 | 6,33 | – | 6,26 |
| `jets=2` mit Patch | 7,08; 7,15 | 7,12 | **+0,79** (Paare +0,64 und +0,94) | **+0,99** |

`jets=0` streut zwischen den Läufen um 0,23 ms, das Rauschband des Hauptbilds ist 0,13 ms: der Gewinn von rund 0,2 ms liegt **an der Grenze des Rauschens**, passt aber zur Schätzung (15 bis 25 % der verbleibenden Schrittkosten). Maßgeblich ist die Messung nach dem sauberen Bau (3D-2b-3-4e) auf dem gepushten Stand.

Wiederherstellen des Experiments: `git apply docs/verlauf/teil3/3D-2b-3-4e/exhaust_4e_experiment.patch` auf `cb41be4`.

## Der saubere Bau (Checkpoint `b8fe155243c9d72a717ef9047450b46962831499`)

Der Patch ist als Schritt 3D-2b-3-4e eingebaut (`JET_SHAPE.skipK`, CPU-Zwillinge `jetSkipped` und `jetBeyondSkip`, zwei Tests, 20 Mutationen). Ergebnis auf dem gepushten Stand, Bericht [3D-2b](../3D-2b.md), Abschnitt 3D-2b-3-4e:

| Datei | Inhalt |
|---|---|
| `mut4e.py` | 20 Mutationen (CPU-Rechner, `python3 /root/mut4e.py`, rund 70 s): alle erschlagen |
| `steps_4e_time.sh` | die Messreihe (nach dem Bau des Spielbündels: `node tools/harness/build.mjs game`; `kosten.mjs` baut nicht selbst) |
| `messreihe.log`, `json/` | Rohwerte der Messreihe auf `b8fe155`: `jets=0` 6,52 / 6,45, `jets=2` 7,32 / 7,24, **+0,80 ms** (vorher +0,99) |
| `bildprobe.log`, `steps_4e_cmp.txt` | Bildprobe `steps_4d.sh cb41be4`: 36 Paare, WebGPU und WebGL2, **Unterschied überall exakt 0**, Ausbrennen höchstens 0,130 % |

`gates.sh` auf `b8fe155`: BESTANDEN, 553 Modultests.
