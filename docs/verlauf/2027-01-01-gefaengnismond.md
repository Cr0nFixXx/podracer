# Gefängnismond: Schritt 2Q

1. Januar 2027, Agent 9E. Strecken: Oovo-IV-Gefängnis (`oovo`) und Henker-Sprint (`executioner`). Verlauf, Breite, Kollision und Fahrwerte sind unverändert.

![Links vorher, rechts jetzt](2027-01-01-gefaengnismond/vorher_nachher.jpg)

## Was neu ist

| Bereich | vorher | jetzt |
|---|---|---|
| Röhren ohne Schwerkraft | glatter, halb durchsichtiger Schlauch mit 24 Flächen, fast schwarz, blaue Striche | Druckgalerie aus gewölbten Stahlplatten, Spanten mit Klammern, Schotte, zwei Fensterbänder, Lampenreihen (`courses/moonTube.ts`) |
| Höhlen | oranger Sandstein, blauer Boden | graues Mondgestein, Boden aus Mondstaub |
| Fahrbahn der Station | Pflastermuster | Stahldeck aus Platten mit Zurrpunkten, Luken, Rosten und rutschfestem Profil |
| Himmel | violetter Sternennebel | schwarz, harte Sterne, Ringplanet, Asteroidengürtel |
| Tore | grelle Farbflächen, Schachbrett in Gelb und Schwarz | Drucktüren mit Riegelnabe und Verriegelungsstangen, gegliederte Signallampen, Lichtkegel |
| Landschaft | Kisten und Masten | 24 eigene Bauteile aus Blender (`tools/blender/haft.py`), verteilt von `courses/moon.ts` |

![Eigene Bauteile](2027-01-01-gefaengnismond/bauteile.jpg)

## Beim Durchsehen gefunden und behoben

1. **Felsbrocken hing wie eine Haut in der Röhre.** Die Kamera hinter dem Racer flog durch Brocken, denen er gerade ausgewichen war, und schnitt sie auf. Jetzt lösen sie sich vor der Kamera auf (`setPieces.ts`).
2. **Brocken sahen aus wie runde, violette Klumpen.** Jetzt haben sie Bruchflächen und neutrales Licht (`decorGeo.ts`).
3. **Schatten und Höhlenböden waren marineblau.** Die gebackene Umgebung des Mondes ist 4,5-mal so blau wie rot. Sie wird jetzt neutral gerechnet, bei gleicher Helligkeit. Gemessen am selben Höhlenboden: 23/24/28 statt 12/19/34 (`sky.ts`).
4. **Querfugen im Deck** flackerten bei 120 m/s als Streifen vorbei. Quer zur Straße sind die Platten jetzt bündig verschweißt.

## Offener Fels

`tools/harness/loch.ts` meldet im Mittel 0,17 % (`oovo`) und 0,09 % (`executioner`) des Bildes. Der höchste Wert steht auf dem Nebenweg 4 von `oovo` (7,5 % bei 12 %). An den vier schlechtesten Stellen zeigt das Bild trotzdem geschlossenen Fels: Hinter der Höhlenwand liegt eine zweite, nicht gezeichnete Rückseite. Das Werkzeug zählt sie mit.

## Nicht geprüft

- Alle Bilder stammen von der Radeon Pro VII, auf einer RTX 4090 ist nichts nachgesehen.
- Die Deckenlampen werfen noch leicht bläuliches Licht auf den Boden. Die Farbe steht in `raceLights.ts` (Teil 3) und ist dort angefragt.
