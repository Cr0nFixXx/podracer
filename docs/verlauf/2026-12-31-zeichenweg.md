# Zeichenweg: gemeinsame Werte nur einmal, keine weichen Detailwechsel nötig

31.12.2026, Schritt 4BD, Sitzung 62 (Agent 9D). [Stand](../../STATE.md) · Vorgaben: [Teil 4](../../PLAN.PART4.md), 4B · davor: [4BB](2026-12-30-verdeckung.md).

## Ergebnis

Von den drei offenen Punkten in 4B habe ich zuerst gemessen, ob sie sich lohnen. **Zwei lohnen sich nicht:** weiche Detailwechsel und die 120-m-Schattenkarte. Die Zeit liegt woanders: beim Prozessor, der jeden Zeichenaufruf vorbereitet. Dort ist jetzt ein Teil weg.

| Prozessorzeit je Bild (Ultra, 1280 x 720, im Flug) | vorher | nachher |
|---|---:|---:|
| Dschungelfluss-Sprint | 41,0 ms | **38,2 ms** (−7 %) |
| Boonta-Kessel | 22,1 ms | **21,2 ms** (−4 %) |

Median aus je 96 Bildern, alt und neu in derselben Sitzung im Wechsel, GPU-Sandbox. Auf der RTX 4090 nicht gemessen.

## Was die Messungen sagen

| Offener Punkt aus 4B | Messung | Entscheidung |
|---|---|---|
| Weiche Detailwechsel | Wechselt Fels oder Deko die Stufe, ändern sich nicht mehr Bildpunkte als zwischen zwei gleichen Aufnahmen (Boonta-Kessel 2 bis 4 ‰, Frostspalt-Ring 5 bis 8 ‰, Dschungelfluss 13 bis 22 ‰ bei 15 bis 18 ‰ Rauschen). Pflanzen blenden schon seit 2F punktweise über | nicht bauen, spart Shader und Ladezeit |
| 120-m-Schattenkarte unter Kronen | Ohne Neuzeichnen dieser Karte 83,6 statt 81,8 ms je Bild, also kein Gewinn. Alle drei Karten zusammen höchstens 13 ms | nicht anfassen |
| Nahe Pflanzen werfen Schatten aus der mittleren Stufe | Kein Unterschied zu sehen, 89,6 statt 90,5 ms | verworfen, die Dreiecke sind nicht der Engpass |
| Ferne Bauten zusammenfassen | Vier von 17 Strecken liegen über 1.500 Aufrufen je Bild | begonnen mit Brücken und Laternen, siehe unten |

Damit sind auch die 15 ms für die 120-m-Karte aus dem [Bericht zu 4BB](2026-12-30-verdeckung.md) überholt.

## Was geändert ist

Ruhende Objekte gehen seit 4BA einen kurzen Weg ([quickDraw.ts](../../src/game/render/quickDraw.ts)). Eine Ausnahme blieb: Das erste Objekt jedes Shaders ging in jedem Durchgang den langen Weg, um die Werte aufzufrischen, die alle teilen. Am Dschungelfluss waren das 316 von 1.306 Aufrufen.

1. **Nur noch das Gemeinsame:** Ruht das erste Objekt selbst, laufen nur die Knoten, die in diesem Durchgang noch niemand ausgeführt hat, danach die Puffer des Durchgangs.
2. **Durchgang im Durchgang:** Eine Schattenkarte mitten im Hauptbild lässt ihre eigene Kamera in den gemeinsamen Knoten zurück. Der Merker enthält deshalb die Nummer des Durchgangs und die Zahl aller bisherigen.
3. **Texturen werden jedes Mal verglichen**, auch auf dem kurzen Weg. Das ging vorher bis zu sieben Bilder zu spät.
4. **Unruhige Objekte:** Ändert ein ruhendes Objekt einen eigenen Wert, etwa eine pulsierende Lampe, findet das die volle Prüfung. Danach geht es wieder den langen Weg, wenn es das erste seines Shaders ist.

## Was dabei schiefging

**Der erste Stand war falsch.** Die Kantenglättung tauscht in jedem Bild ihre zwei Verlaufstexturen, ihr Zeichenobjekt bewegt sich dabei nicht. Es galt als unverändert, behielt die alte Textur, und die Karte lehnte die Bilder ab: rund 2.000 Meldungen, 40 ‰ geänderte Bildpunkte. Punkt 3 und 4 oben sind die Folge daraus, dazu gehen Flächen über den ganzen Bildschirm immer den langen Weg. Der Fehler ist nie in einen Commit gelangt.

**Meine erste Messung der Detailwechsel zeigte Sprünge, die es nicht gab.** Laub und Wolken laufen auch bei angehaltener Shaderzeit weiter, der Vergleich mit einer älteren Aufnahme maß deren Weg. [sprung.js](../../tools/harness/sprung.js) vergleicht jetzt immer mit der Aufnahme direkt davor.

## Abnahme auf allen Strecken

Drei Stellen je Strecke im Flug, Ultra, 1280 x 720. Gezählt sind alle Durchgänge samt Schattenkarten. In allen 17 Strecken **0 Meldungen der Karte**, und das Bild weicht vom vollständig langen Weg überall weniger ab als zwei gleiche Aufnahmen voneinander. Auf WebGL2 gilt dasselbe für den Dschungelfluss-Sprint und das Oovo-IV-Gefängnis.

| Strecke | Aufrufe je Bild, höchster Wert | Ziel 1.500 |
|---|---:|---|
| Kronendach-Ring | 1.960 → 1.880, danach noch Laternen zusammengefasst | **verfehlt** |
| Oovo-IV-Gefängnis | 1.954 → 1.800 | **verfehlt** |
| Heulerschlucht-Sprint | 1.813 → 1.811 | **verfehlt** |
| Dünenpass-Sprint | 1.535 | knapp verfehlt |
| Malastare-100-Sprint | 1.428 | erreicht |
| Methan-Derby | 1.417 → 1.394 | erreicht |
| Prismen-Ring | 1.390 | erreicht |
| Kristallschlucht-Sprint | 1.198 | erreicht |
| Übrige neun Strecken | 645 bis 1.171 | erreicht |

**Brückenteile** ([pieces.ts](../../src/game/render/pieces.ts), `gather`): Eine Brücke bestand aus rund fünfzig Netzen mit demselben Material, die Mondbrücken allein kosteten 279 Aufrufe je Bild. Nachbarn liegen jetzt in einem Netz je 140 m. Bilder vorher und nachher: 48 bis 50 dB auf Oovo IV, 44 dB auf dem Methan-Derby. Auf Kronendach-Ring, Heulerschlucht und Dünenpass sind es 32 bis 38 dB. Dort ziehen Laub, Wolken und Schnee, wie stark zwei Aufnahmen desselben Stands abweichen, habe ich nicht gesondert gemessen.

**Laternen im Kronendach-Ring** (`gatherCopies`): 565 einzelne Netze, jetzt je Dorf und 90 m eines.

## Offen

1. **159 von 1.306 Aufrufen am Dschungelfluss sind die volle Prüfung in jedem achten Bild.** Seltener prüfen hieße, dass eine Lampe bis zu eine halbe Sekunde zu spät umschaltet.
2. **Drei Strecken bleiben deutlich über 1.500 Aufrufen.** Was dort noch einzeln steht, sind schwere Bauteile weit auseinander (Kraterwände, Felsränder, Seracs). Gemeinsam gezeichnet kämen mehr Dreiecke dazu, als Aufrufe wegfallen. Nächster Kandidat ist der Felsrand (`landRim`) mit 109 Netzen je Durchgang in der Heulerschlucht.
3. Splitscreen ist nicht angesehen.
