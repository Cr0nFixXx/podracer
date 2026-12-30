# Bildrate: was hinter einer Wand steht, wird nicht gezeichnet

30.12.2026, Schritt 4BB, Sitzung 54 (Agent 9D). [Stand](../../STATE.md) · Vorgaben: [Teil 4](../../PLAN.PART4.md), 4B Punkte 1 und 3 · davor: [4BA](2026-12-30-bildrate.md).

## Ergebnis

Messlauf in voller Fahrt, Ultra, 1920 x 1080, 15 s, vorher und nachher direkt nacheinander auf der GPU-Sandbox (Radeon Pro VII):

| | Boonta-Kessel vorher (`61a921a`) | nachher (`e281a05`) | Dschungelfluss vorher | nachher |
|---|---:|---:|---:|---:|
| **Bildzeit** | 65,0 ms | **62,3 ms** | 88,2 ms | **77,8 ms** |
| Zeichnen, Prozessor | 40,7 ms | 32,6 ms | 45,6 ms | 41,8 ms |
| Ganzes Bild, Karte | 65,4 ms | 63,0 ms | 87,8 ms | 77,4 ms |
| Bilder/s, 1-%-Wert | 7,1 | 6,1 | 6,8 | 5,9 |
| Längstes Bild | 300 ms | 417 ms | 283 ms | 267 ms |

**Der Gewinn ist kleiner, als die Zwischenwerte im Stand versprachen.** Auf dieser Karte bremst in 1080p das Schattieren der Bildpunkte, nicht mehr die Menge an Dreiecken. Auf einer schnellen Karte zählt eher die Prozessorzeit, dort sind es 20 und 8 % weniger. Auf der RTX 4090 ist nichts gemessen.

**Die Ruckler sind nicht besser geworden, ihre Ursache ist jetzt gemessen** ([ruck.js](../../tools/harness/ruck.js), 600 Bilder im Flug): Three.js schreibt den Shadertext eines Objekts erst, wenn es zum ersten Mal gezeichnet wird. Am Dschungelfluss kamen 47 Objekte in einem Bild dazu, das kostete 369 von 446 ms, am Boonta-Kessel zwei Objekte 74 von 112 ms. Neu gebaute Pipelines sind es kaum, in der Prüfseite 0 und 4. Die Verdeckungsprüfung kostet 0,5 ms je Bild, eine neu gezeichnete ferne Karte rund 5 ms in jedem zehnten Bild.

An einer festen Stelle (720p, `chase_2400`): Aufrufe 1.112 → 883 und 1.948 → 1.453, Dreiecke 38,6 → 25,1 Mio. und 65,3 → 36,6 Mio. Das Ziel aus dem Plan, höchstens 1.500 Aufrufe auf Ultra, ist auf beiden Strecken erreicht. **Extrem** kostet an derselben Stelle so viel wie Ultra (46,9 gegen 47,9 ms, gemessen vor diesem Umbau).

## Ursachen

| Befund | Zahl |
|---|---|
| Landschaft hinter Wänden wurde in Vorpass und Hauptbild gezeichnet | 247 von 458 Aufrufen am Boonta-Kessel, 318 von 592 am Dschungelfluss, mit 16 m Sicherheitszugabe gemessen |
| Die kleine Schattenkarte um den Racer enthielt alles, was in ihre 18 m fällt. Baumkronen überdeckten sie dutzendfach | 19 von 96 ms am Dschungelfluss |
| Die ferne Schattenkarte (1.400 m) wurde jedes zweite Bild vollständig neu gezeichnet | 10,3 ms am Dschungelfluss, 2,9 ms am Boonta-Kessel |
| Alle Höhlenwände einer Strecke waren ein einziges Netz | 1,3 Mio. Dreiecke in jedem Durchgang |

## Was geändert ist

1. **Verdeckungsprüfung auf der Karte** ([behind.ts](../../src/game/render/behind.ts)): Nach dem Vorpass zählt die Karte für einen Kasten um jedes ruhende Objekt, ob ein Bildpunkt davon sichtbar wäre. Wer zweimal nacheinander leer ausgeht, fällt aus dem Bild, sein Schatten bleibt. Die Antwort ist ein bis drei Bilder alt, deshalb ist der Kasten größer als das Objekt, mit Abstand und Tempo mehr. Nur WebGPU, WebGL2 zeichnet wie bisher.
2. **Eigene Schattenkarte für den Racer** ([cascades.ts](../../src/game/render/cascades.ts)): Sie enthält nur noch ihn selbst. Alle anderen Schatten liest der Shader dort aus der 120-m-Karte dazu.
3. **Ferne Schatten bleiben stehen:** Die Karte wird neu gezeichnet, wenn der Racer 48 m weiter ist. Gegner und Bewegtes kommen jedes zweite Bild über eine Kopie davon.
4. **Eigene Liste für Lampen** ([sight.ts](../../src/game/sight.ts)): Eine Lampe mit 14 m Reichweite bekommt nur noch, was in ihrem Licht steht.
5. **Große Netze in Abschnitten** ([pieces.ts](../../src/game/render/pieces.ts)): Gleiche Eckpunkte, eigene Grenzen, mindestens 40.000 Dreiecke je Stück.

## Ist wirklich nichts zu sehen?

| Strecke, Ansicht | PSNR | Punkte über 8 Stufen |
|---|---:|---:|
| Boonta-Kessel, Start | 42,9 dB | 0,62 % |
| Boonta-Kessel, `chase_600` und `chase_2400` | 53,8 und 43,4 dB | 0,04 und 0,52 % |
| Dschungelfluss, vier Ansichten bei gleicher Shaderzeit | 36,2 bis 47,3 dB | höchstens 1,06 % |

Ohne angehaltene Shaderzeit weicht der Dschungelfluss viel stärker ab, weil Wolkenschatten weiterziehen: Mit unverändertem Code schwankt der Hang rechts zwischen 72 und 93 von 255.

**Im Flug** ([spaet.js](../../tools/harness/spaet.js), Autopilot, Ultra): Nach jedem Bild fragt die Probe, ob der genaue Kasten eines ausgeblendeten Objekts gerade doch sichtbar wäre. Das ist eine Obergrenze, der Kasten ist größer als das Objekt.

| Strecke, Tempo | Ausgeblendet im Mittel | Bilder mit einem zu späten Objekt |
|---|---:|---|
| Boonta-Kessel, 448 km/h, 60 Bilder/s | 146 | 0 von 420 |
| Dschungelfluss, 393 km/h, 60 Bilder/s | 296 | 1 von 420, für ein Bild, 300 m entfernt |
| Boonta-Kessel, 431 km/h, 20 Bilder/s | 89 | 0 von 200 |
| Dschungelfluss, 468 km/h, 20 Bilder/s | 43 | 1 von 200, für ein Bild, 700 bis 1.000 m entfernt |

## Was dabei schiefging

- **Ein Teil des Racer-Schattens fehlte** im ersten Stand (`d37d5ef`). Die kleine Karte lag um den Punkt, den die Physik steuert, das Modell reicht aber bis 21,5 m davon weg. Sie liegt jetzt um die Mitte des gezeichneten Modells, ein Test prüft jede Lage.
- **Zwei meiner Proben waren wertlos:** Die Schattenkarten werden im Simulationsschritt angefordert, nicht beim Zeichnen. Wer in der Prüfseite Schattenwerfer abschaltet, muss vor jedem Bild `sunShadow.update` aufrufen.
- **Zerlegen nach fester Zellgröße** machte aus dem Netz der Berge 1.450 Stücke. Die Zelle wächst jetzt, bis genug Dreiecke hineinpassen.

## Offen

1. **In Bewegung nur gemessen, nicht mit dem Auge gesehen,** und nur auf zwei von 17 Strecken.
2. **Ruckler während der Fahrt** durch Shadertexte, die erst beim ersten Zeichnen entstehen (4C, Punkt 4). Begonnen in 4CA ([everyKind.ts](../../src/game/render/everyKind.ts)): Von jeder Art wird schon beim Aufwärmen ein Objekt gezeichnet. Das längste Bild am Dschungelfluss sinkt damit von 446 auf 135 ms, gemessen neben laufender Prüfung. Was das an Ladezeit kostet, ist nicht gemessen.
3. **Die 120-m-Schattenkarte** kostet am Dschungelfluss weiter rund 15 ms, die Kronen decken sie mehrfach zu.
4. **Pflanzen und Felsfelder** nimmt die Verdeckungsprüfung nicht mit, sie sind ein Objekt je Art.
5. Ferne Bauten zusammenfassen und weiche Detailwechsel (4B, Punkte 2 und 4).
