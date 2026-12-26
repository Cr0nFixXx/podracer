# Abnahme Teil 1: Grafikengine

26.12.2026, Sitzung 13. [Stand](../../STATE.md) · [Plan](../../PLAN.PART1.md) · [Regeln](../regeln/grafik.md)

## Ergebnis

1. **Teil 1 ist abgenommen.** Die Befunde B1 bis B3 sind auf keiner der 17 Strecken mehr sichtbar.
2. **Der Bewertungsbogen zeigt, was Teil 2 leisten muss:** 10 von 68 Ansichten erreichen die 24 Punkte. Es fehlt an Felsen, Übergängen und Requisiten, nicht am Licht.
3. Alle Pflichtprüfungen bestanden (425 Modultests, 17 Strecken), sechs Rundenfahrten auf WebGPU und WebGL2 ohne Shaderfehler.

| Befund der Ausgangslage | Beleg |
|---|---|
| B1 schwarze Konturlinien | In 68 Bildern keine. Verdeckung trifft nur das Umgebungslicht. |
| B2 flaches Licht, schwebende Objekte | Boden der Startansicht: 1,5 bis 4,8 Blendenstufen zwischen Licht und Schatten, Ziel 1,5. |
| B3 übersättigte Farben | Sättigung Startbild: Ilum 0,51 auf 0,31, Mustafar 0,69 auf 0,53, Boonta 0,33 auf 0,26. Leicht gestiegen: Malastare, Oovo IV. |

## Bewertung je Ansicht

Punkte von 30 nach dem Bogen in `PLAN.PART1.md`, vergeben nach Augenschein durch den Agenten. Die Schärfe ist gemessen (`tools/harness/messbogen.mjs`, Ziel 90 % des Demo-Bilds).

| Strecke | Start | Tempo | Cockpit | Landschaft | Schärfe Landschaft | Auffälligster Mangel |
|---|---:|---:|---:|---:|---:|---|
| `boonta` | 25 | 26 | 22 | 23 | 85 % | Fels vorn unscharf |
| `mosespa` | 25 | 24 | 22 | 22 | 69 % | Fels ohne Schichtung |
| `dunepass` | 24 | 23 | 22 | 23 | 88 % | Mittelstreifen auf Fels |
| `frost` | 23 | 21 | 21 | 19 | 71 % | Weiß ohne Zeichnung, Fels unscharf |
| `howler` | 23 | 21 | 21 | 17 | 96 % | Schneekante wie eine Platte, gerippte Schneehügel |
| `malastare` | 23 | 21 | 21 | 17 | 68 % | Tafelrückseite glatt, Masten leuchten flächig |
| `methane` | 24 | 24 | 21 | 16 | 89 % | Tafelrückseite glatt |
| `magma` | 23 | 23 | 20 | 22 | 146 % | Cockpit sehr dunkel |
| `ashfall` | 22 | 22 | 20 | 20 | 77 % | Hänge ohne Zeichnung |
| `jungle` | 23 | 21 | 21 | 19 | 138 % | Textur am Hang gestreckt |
| `canopy` | 22 | 22 | 21 | 19 | 116 % | Textur am Hang gestreckt |
| `aquilaris` | 24 | 23 | 22 | 19 | 62 % | Felskuppe wie Knete, gelbe Mittellinie |
| `reef` | 24 | 23 | 22 | 20 | 83 % | Felskuppe wie Knete, gelbe Mittellinie |
| `oovo` | 23 | 24 | 20 | 21 | 101 % | Cockpit sehr dunkel |
| `executioner` | 22 | 23 | 20 | 16 | 80 % | Felstextur stark gestreckt |
| `crystal` | 23 | 22 | 21 | 20 | 107 % | Bergkulisse wie ausgeschnitten |
| `prism` | 23 | 22 | 21 | 19 | 112 % | Bergkulisse wie ausgeschnitten |
| **Mittel** | 23.3 | 22.6 | 21.1 | 19.5 | | |

![Alle 17 Strecken, Ansicht Landschaft](2026-12-26-abnahme/landschaft.jpg)

## Was daraus folgt

| Mangel | Schritt |
|---|---|
| Bergkulisse wie ausgeschnitten, glatte Hänge | 2A |
| Unscharfe und gestreckte Felstexturen, gleiche Säulen | 2B |
| Gelbe Mittellinien, gerade Materialkanten | 2C |
| Glatte Tafelrückseiten, leuchtende Masten | 2G |
| Schneekante als Platte, Weiß ohne Zeichnung | 2L |
| Dunkles Cockpit bei Nacht | 3I |

## Alte Kette

`classic` bleibt vorerst als Schalter. Auf „Hoch“ war die neue Kette auf der Radeon Pro VII langsamer (26 gegen 46 Bilder je Sekunde). Ausgebaut wird sie im Optimierungsteil.
