# 3D-2b-3-3c-1: Belege der Prüfung auf `aa69a354bae814befce0633f16de0e0343b44c1b`

Kein Spielcode in diesem Ordner (außer `mut3c1.py`, dem Mutationsskript des Einbaus). Die Prüfungen liefen am 31.12.2026 auf den beiden Render-Rechnern, die Quittung folgt in der zweiunddreißigsten Fortsetzung (die Ausgaben lagen unverändert auf den Rechnern).

| Datei | Inhalt |
|---|---|
| `gates_aa69a35.out` | Ausgabe von `bash tools/harness/gates.sh aa69a35…` auf dem CPU-Rechner (16:49 UTC): `BESTANDEN aa69a35`, 554 Modultests |
| `jets_3c1.sh` | das Probeskript der Bildprobe (GPU-Rechner, Radeon Pro VII): Spielstart je Stufe **ohne** `jets=`, Verfolger, Cockpit, Rückblick, WebGPU fünf Stufen, WebGL2 drei Stufen |
| `bildprobe.log` | Rohausgabe der Bildprobe (16:37 bis 16:44 UTC): je Lauf `podJets`, Zahl der `PodJets`-Objekte, Backend, sichtbare Strahlen |
| `mut3c1.py` | die 18 Mutationen des Einbaus (alle erschlagen) |

Bilder (klein, aus den 1280 × 720-Aufnahmen `/root/out/jets3c1/` montiert): `../img/3D-2b-3-3c-1-stufen-verfolger.jpg` (Niedrig, Mittel, Hoch im Verfolger; die drei Bilder stammen aus getrennten Spielstarts, andere Strecke und anderer Pod je Start, **kein Pixelvergleich**) und `../img/3D-2b-3-3c-1-hoch-cockpit-rueckblick.jpg`. Die Montagen wurden nachträglich gebaut: sie fehlten im Repo, obwohl Issue #54 sie verlinkt.
