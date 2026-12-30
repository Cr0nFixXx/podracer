# Block B: nackter Unterbau, geschmiedete Karosserie

30.12.2026, Agent 7E, Schritt 3ZJ, [Issue 32](https://github.com/Cr0nFixXx/podracer/issues/32) (Auftrag vom 30.12. 22:23)

## Mit Karosserie und nackt

![Mit Karosserie und nackt](2026-12-30-karosserie/nackt.jpg)

| Pod | Look | Unterbau | Eigene Klappen |
|---|---|---|---|
| **Boreas B-8** | kantig, dicke Platten mit Graten | zwölf Kühler zwischen zwei Spanten, Ringbrenner, Kühlrippen am heißen Rohr | zwei je Flanke, um den Grat gefaltet |
| **Stiletto N-2** | Tarnkappe, wenige flache Facetten, gezackte Fugen | Nadeltriebwerk in vier Kastenträgern | oben mit dem Wind, unten dagegen |
| **Starling F-2** | glatt, lange Schalen mit geschwungenen Fugen | Brenner mit zehn gebogenen Kammern, gewickelter Kühler | drei spitze Federn je Flanke |
| **Cicada C-5** | schrottig, geflickt und geschweißt | zwei halbe Triebwerke, fünf verschiedene Kammern, Winkeleisen | zwei Flügeldecken, darunter zwei kleinere |

Alle vier sind eigene Entwürfe. Farben, Fahrwerte, Kollisionsformen und Gondeln sind unverändert.

## Treffer und Absturz

![Schaden](2026-12-30-karosserie/schaden.jpg)

Ein Blech reißt dort ab, wo der Rahmen unter ihm nachgibt. Ein Streifer (Stärke 3) löst keines. Die Bilder oben zeigen einen sehr harten Schlag (Stärke 34) bei 45 % Zustand:

| Pod | Abgerissene Bleche |
|---|---|
| Boreas | 5 von 16 |
| Stiletto | 7 von 16 |
| Starling | 7 von 14 (Schlag von vorn, beide Seiten) |
| Cicada | 4 von 14 |

Beim Knall fliegen alle übrigen ab, mit dem Tempo des Pods, rußig und mit blanken Kanten. Das Wrack bleibt nackt liegen.

## Klappen, volle Bremse

![Klappen](2026-12-30-karosserie/klappen.jpg)

## Im Rennen, Boonta, volle Bremse

![Rennen](2026-12-30-karosserie/rennen.jpg)

## WebGPU und WebGL2, jeweils nebeneinander

![Schnittstellen](2026-12-30-karosserie/webgl.jpg)

## Kosten

| Pod | „Hoch“ (Grenze 92.000) | „Ultra“ (Grenze 600.000) | Zeichenaufrufe |
|---|---:|---:|---:|
| Boreas | 74.890 | 453.680 | 56 |
| Stiletto | 60.202 | 346.694 | 55 |
| Starling | 69.474 | 426.280 | 61 |
| Cicada | 58.404 | 347.724 | 56 |

## Leistung: der Rückstand von gestern war ein Messfehler

| Paar | alt (`5caac55`) | neu (`51a0033`) |
|---|---:|---:|
| 1 | 116,5 ms | 119,5 ms |
| 2 | 104,7 ms | 108,9 ms |

Die Karte des Messrechners ist mit anderen Agenten geteilt. Ohne eigenen Lauf waren 11 bis 14 von 16 GB belegt. `paar26.sh` wartet jetzt auf eine freie Karte und schreibt den Speicher mit. Übrig bleiben 3 bis 4 %.

## Grenzen

- Riefen im Lack entstehen nur, wo der Rahmen nachgegeben hat. Ein Streifer ohne Delle zerkratzt noch nicht.
- Klappen fliegen beim Knall nicht ab, sie bleiben am Wrack oder verschwinden mit ihm.
- Ein Stil-Teil des Spielers bleibt stehen, wenn das Blech darunter abreißt.
- Die acht Racer aus Block A und den Mustern haben noch feste Hüllen.
