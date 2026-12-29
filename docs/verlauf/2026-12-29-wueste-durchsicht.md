# Wüstenstrecken: eigene Durchsicht

29.12.2026, Schritte 2KZD bis 2KZF, Sitzungen 41 und 42 (Agent 9D). [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · [Vorheriger Nachtrag](2026-12-28-wueste-nachtrag-2.md)

**Das Go des Auftraggebers steht aus.** Die Mängel hier hat niemand gemeldet, sie fielen bei 120 Blicken auf `592d0ed` auf.

![Links vorher, rechts nachher: Boonta-Kessel Sample 2.545, Arena 5.386, Dünenpass 5.442 und die Wandkrone bei 496](2026-12-29-wueste-durchsicht/vorher_nachher.jpg)

## Ergebnis

| Mangel | Ursache | Umsetzung |
|---|---|---|
| Schluchtwände mit Zinnen und Vorhangfalten | Relief aus Sinuswellen, eine Rille alle neun Meter | Wände aus Gesteinsschichten, dieselben über die ganze Strecke: weiche bröckeln, harte stehen als Blöcke, Wasser öffnet Rinnen (`strata.ts`) |
| Schräge Lappen vor der nächsten Wand | Freie Wandenden sanken geradlinig ab | Enden brechen auf zwei Metern ab, hinter gebauten Wänden läuft der Fels weiter |
| Zahnreihe gegen den Himmel (Dünenpass) | Drei Dinge: Lücken von 9 m Breite in dicken Schichten, grobes Gelände hinter der Krone, Querschnitte in Außenkurven 5 bis 8 m auseinander | Breite, flache Lücken. Der feine Deckel liegt überall über dem groben Land. Zahl der Querschnitte nach dem echten Abstand |
| Glatte Schutthänge | Rampe aus sieben Punkten | Zungen, Rinnen und Blöcke in zwei Größen (`scree`), dazu lose Steine |
| Glattes Tuch an der Spitze einer Gabelung | Die Felsspitze zwischen zwei Wegen zeigt zu keiner der Straßen, also baute dort niemand eine Wand. Man fährt genau darauf zu | Eine eigene Wand läuft um die Spitze, von einem Wandende zum anderen (`nose` in `canyon.ts`) |
| Niedrige Wände wie gegossen | Relief unter 22 m Höhe fast auf null, Schichten dicker als die Wand | Eigene dünne Schichten und volles Relief |
| Verwaschener Fels auf 45-Grad-Hängen | Drei Projektionen lagen mit weichen Gewichten übereinander | Die Seite, zu der die Fläche zeigt, gewinnt. Fast senkrechte Flächen tragen keinen Kies mehr (nur Wüste) |
| Grüner Boden der Arena, Rippel wie Fell | gelber Kalk unter blauem Himmelslicht | Neue Bodenfarbe (`surfaces.ts`) |
| Blaue Pfeiltafeln | Tafeln des Gefängnismonds | Drei eigene Abzweigweiser aus Blender |

## Abzweigweiser

![Boonta-Kessel, Arena, Dünenpass](2026-12-29-wueste-durchsicht/weiser.jpg)

Eigene Entwürfe, keine Schilder: Man liest die Form, das Licht kommt aus ihr. Boonta-Kessel: Pfeilfedern aus Rumpfblech zwischen zwei Rippen des Frachters. Arena: Bronzelamellen unter einem Kupferdach zwischen Lehmpfeilern. Dünenpass: gepfeilte Flügel an einem Gittermast. Modell: `weiser_*` in `tools/blender/tatooine.py`.

Die erste Fassung war kaum zu sehen. Sie stand auf der Höhe des Geländes, der Fels am Pistenrand liegt mehrere Meter höher: Am Dünenpass schauten nur die Pfeilspitzen heraus. Jetzt fragt `forkPlaces` die gezeichnete Oberfläche (`drawnTops`), stellt den Weiser nie tiefer als die Piste und nimmt den Platz, den man aus 48, 80 und 112 m frei sieht. Passt es auf der Seite des Abzweigs nicht, steht er gegenüber. Acht Weiser, alle aus allen drei Entfernungen frei.

## Gabelungen

![Oben: Spitze der Arena-Gabelung vorher (Stufe 2) und nachher (Ultra). Unten: Weiser bei Nacht](2026-12-29-wueste-durchsicht/gabelung.jpg)

## Zahlen

| | vorher | nachher |
|---|---|---|
| Steile Hänge ohne feine Wand (`tools/ci/nackt.ts`) | 24 % (2.774 von 11.530) | 1,7 % (196 von 11.527) |
| Grobes Land über der Wandkrone, Boonta-Kessel | 17 % der Stellen | 4 % |
| Wände des Boonta-Kessels | 4,6 Mio. Dreiecke | 5,6 Mio. Dreiecke |
| Rechenzeit dieser Wände in Node, CPU-Sandbox | 19 s | 27 s |

Danach fielen überflüssige Brückenabfragen weg, an der Arena 21 statt 24 s (Agenten-Sandbox).

## Geprüft und nicht geprüft

- **Pflichtprüfungen:** siehe Tabelle CHECKS in [STATE.md](../../STATE.md).
- **Gesehen, GPU-Sandbox, Geometriestufe 2:** 18 Blicke auf allen drei Strecken, alle Gabelungen und jeder Weiser bei Tag, neun Blicke bei Nacht und im Sandsturm. **In Ultra (Stufe 3):** neun Blicke.
- **Nicht gesehen:** WebGL2.
- **Lücke:** In Stufe 2 entsteht die Wand um die Felsspitze nur im Boonta-Kessel, in Ultra auf allen drei Strecken.
- **Nicht gemessen:** Bildzeit und Ladezeit im Browser. Die Wände brauchen beim Laden mehr Rechenzeit als vorher, das gehört in 4B und 4C.
