# 3D-2b-3-5-0: Messung und Plan der Abnahme (Ausbrennen im Spiel, Fall Schaden)

Kein Spielcode. Gemessen am 31.12.2026 auf dem GPU-Rechner (Radeon Pro VII, WebGPU) mit dem Code von `aa69a354bae814befce0633f16de0e0343b44c1b` (der Code von `6b02945` ist derselbe, die Quittung ändert nur Dokumente).

| Datei | Inhalt |
|---|---|
| `ausbrennen_spiel.py`, `ausbrennen_spiel.txt` | Ausbrennen (alle drei Kanäle ≥ 250) in den 32 Spielaufnahmen von `../3D-2b-3-3c-1/jets_3c1.sh`, ganzes Bild und unterer Teil (ab 30 % Höhe). Exit richtet sich nach dem strengen Maß (ganzes Bild): **Exit 1** |
| `ausbrennen_karte.py` | Karte der Pixel ≥ 250 (magenta), Bild `../img/3D-2b-3-5a-ausbrennen-karte-verfolger.jpg` |
| `jets_5a.sh`, `bildprobe_5a.log` | Paarprobe im Spiel: `ultra`, `jets=0` gegen `jets=2`, je zwei Starts, dazu der Fall Schaden (`hpL` = `hpR` = 10, Verfolger und Cockpit) |
| `ausbrennen_paar.py`, `ausbrennen_paar.txt` | Auswertung der Paarprobe (Zusatz durch den Strahl) |
| `ausbrennen_karte_paar.py` | Karte zur Paarprobe, Bild `../img/3D-2b-3-5a-paar-ultra-karte.jpg`; Fall Schaden: `../img/3D-2b-3-5b-schaden-verfolger-cockpit.jpg` |

**Ein erster Lauf von `jets_5a.sh` war ungültig** (der Schritt `live.mjs shot boonta start` fehlte, das Spiel war nicht geladen, `g` war `undefined`, die sechs Bilder waren leere 6-kB-Dateien); er wurde nicht ausgewertet, das Skript ergänzt und neu gefahren. Das Log hier gehört zum gültigen Lauf.

## 3D-2b-3-5a: das echte Paar (Sitzung 27, dreiunddreißigste Fortsetzung)

Ergebnis und Begründung: [3D-2b](../3D-2b.md), Abschnitt 3D-2b-3-5a. Der Spielerpod ist je Start derselbe (Aurora), die Abweichung der Paarprobe kam von `g.paused = false` (Echtzeitschleife).

| Datei | Inhalt |
|---|---|
| `pod_probe_5a.sh`, `pod_probe_5a.log` | welcher Pod ist der Spielerpod je Start (4 Starts, `pod=cinder` zur Gegenprobe) |
| `jets_5a2.sh`, `bildprobe_5a2.log` | **das gültige Paar**: ein Start je Stufe (`medium`, `high`, `ultra`, `extreme`), pausiert, Strahl an (`setEnabled(true)`) gegen aus (`setEnabled(false)`), Verfolger, Cockpit, Rückblick; auf dem GPU-Rechner `bash /root/jets_5a2.sh` |
| `ausbrennen_paar2.py`, `ausbrennen_paar2.txt` | Auswertung: Zusatz durch den Strahl, geänderte Pixel, Exit 1 bei Zusatz über 0,5 oder fehlender Hälfte oder identischem Paar; Aufruf `python3 ausbrennen_paar2.py <Ordner mit Bildern> [Ordner für Differenzkarten]` |
| `steps_5b_time.sh` | Messreihe der Bildzeit im Verfolger (3D-2b-3-5b), Kopie von `../3D-2b-3-4e/steps_4e_time.sh` mit Kamera 0; Aufruf auf dem GPU-Rechner `LEVELS="high ultra" bash /root/steps_5b_time.sh` (vorher `ps` und `top`: Rechner leer) |
| `steps_5b_time.log`, `steps_5b_cmp.txt`, `json_5b/` | Ergebnis von 3D-2b-3-5b: `high` +0,745 ms (Budget höchstens +0,9 erfüllt), `ultra` im Rauschen; Mittel und Streuung in `steps_5b_cmp.txt`, Rohwerte je Lauf in `json_5b/` |

Die Bilder (rund 20 Stück je Lauf) bleiben auf dem GPU-Rechner (`/root/out/jets5a2/`); im Repo liegen zwei Montagen unter `../img/3D-2b-3-5a-paar-ultra-*-an-aus-diff.jpg`.
