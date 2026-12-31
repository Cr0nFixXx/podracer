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
