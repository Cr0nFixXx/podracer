# Grafikeinstellungen (Schritt 1O)

26.12.2026, Sitzung 11. [Stand](../../STATE.md) · [Regeln Grafik](../regeln/grafik.md) · [Prüfungen](../regeln/tests.md)

## Ergebnis

- **Neue Stufe „Extrem“:** „Ultra“ plus Farbstreuung (SSGI), 48 statt 34 Nebelschritte und Schatten bis 945 m. Sie schaltet die neue Grafik-Engine ein.
- **Sechs Reiter** statt drei langer Spalten: Bild, Licht, Oberfläche, Luft & Effekte, Kamera, Welt & System. Punkte neben jeder Option zeigen die Kosten.
- **14 neue Regler:** Nachschärfen, weiche Schattenränder, Schattenreichweite, Tiefe des Bodens, Verwitterung, Pfützen, Texturklasse, Nebelschritte, Lichtschächte, örtlicher Nebel, Dunstdichte, Staub im Schatten, Hitzeflimmern, Tropfen und Reif auf der Linse.
- **Alte Profile** behalten ihr Aussehen (`GFX_REV` 5).

![Die sechs Reiter bei Stufe Extrem](2026-12-26-grafikmenue/menue.jpg)

## Abnahme

| Punkt | Beleg |
|---|---|
| Niedrig und Mittel nicht langsamer als vorher | Beide Stufen haben dieselben Werte wie vorher, die neuen Felder stehen auf dem bisherigen Verhalten. Modultest „graphics: an old save …“ |
| Gamepad erreicht jede Option | `tools/harness/menue.mjs`: auf allen sechs Reitern `unreachable()` leer |
| Jeder Regler wirkt | Bildvergleich im laufenden Bild auf der Radeon Pro VII, größte Änderung einer Kachel (64 x 36) |

| Regler | Szene | Änderung | Grundrauschen |
|---|---|---:|---:|
| Tiefe des Bodens 0 % | boonta, Landschaft | 26,6 | 7,0 |
| Dunstdichte 60 % / 140 % | boonta, Landschaft | 12,0 / 11,2 | 7,0 |
| Lichtschächte aus | boonta, Landschaft | 12,1 | 7,0 |
| Verwitterung aus | boonta, Landschaft | 10,0 | 7,0 |
| Örtlicher Nebel aus | jungle, Schlucht | 92,1 | 56,9 |
| Pfützen 0 % / 150 % | aquilaris, Regen | 28,2 / 20,0 | 7,0 |
| Weiche Schatten 250 % | boonta, Start | 19,3 | 7,2 |
| Nachschärfen 100 % | boonta, Start | 13,6 | 7,3 |

Nicht als Bild gemessen, weil sie erst mit dem nächsten Rennen gelten: Schattenreichweite, Texturklasse, Staub im Schatten. Hitzeflimmern braucht laufende Triebwerke.

TAAU steht im Plan bei 1O, gehört aber zur dynamischen Auflösung und kommt mit 4E.
