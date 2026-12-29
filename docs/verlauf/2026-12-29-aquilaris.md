# Aquilaris: Muschelkalk am Küstenlauf, Koralle am Hufeisenriff

29.12.2026, Schritte 2P, 2PA und 2PB, Sitzung 48 (Agent 9D). [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · Vorgaben: [Teil 2](../../PLAN.PART2.md), [Welten](../../PLAN.WORLDS.md).

![Je Paar links vorher, rechts nachher. Linke Hälfte Küstenlauf, rechte Hälfte Hufeisenriff, gleiche Stelle und Blickrichtung](2026-12-29-aquilaris/vorher_nachher.jpg)

## Was vorher störte

Beide Strecken liefen auf schwarzem Asphalt über flaches Land. Am Rand standen Leitplanken, Funkmasten, Werbetore und Steinringe, die es auf anderen Welten auch gab. Wände und Röhren waren aus Blech mit Warnstreifen.

## Die Idee

- **Küstenlauf, das Gezeitenvolk:** Es brennt Muschelkalk und zieht ihn über Rippen. Häuser unter Kammmuscheln schwimmen an Pfählen, Türme winden sich wie Schneckengehäuse, die Flut treibt die Räder. Dazwischen Kreide, vom Meer zu Nadeln, Graten und Toren gewaschen.
- **Hufeisenriff, die Korallengärtner:** Sie bauen nicht, sie lassen wachsen. Röhrentürme, Häuser und Bögen sind Koralle, geleuchtet wird mit Plankton.

Alle Formen sind eigene Entwürfe. Kein Teil steht an beiden Strecken, ein Modultest prüft das.

## Was neu ist

| Bereich | Umsetzung | Wo |
|---|---|---|
| 28 Bauteile | rund 1,07 Mio. Dreiecke, gepackt 7,1 MB | `tools/blender/aquilaris.py` |
| Orte | 353 Bauten am Küstenlauf, 622 am Riff, dazu Boote, Leuchten und Randklippen. Schwimmendes folgt dem Seegang | `courses/aquilaris.ts` |
| Bahn | Pontons aus Planken und Muschelkalk mit Kupferlippen, Kreideplatte, Riffkalk mit Korallenringen und Tümpeln, Rippelsand am Strand | `render/quayDeck.ts` |
| Seeröhren | rundum Glas zwischen Rippen. Draußen am Küstenlauf eine versunkene Stadt mit Licht, am Riff Tang und Korallenhügel | `scifi.ts` (`oceanWindowMaterial`) |
| Brücken, Ränder | Gewölbe aus Muschelkalk auf kelchförmigen Pfeilern, Stämme aus Koralle. Brüstung oder Korallenbank statt Leitplanke | `tideBridges.ts` |
| Breite | Bahn 50 statt 62 m, Nebenwege 34 statt 26 m | `data.ts` |

![Alle Bauteile, von links oben: Segelturm bis Korallenrippe](2026-12-29-aquilaris/teile.jpg)

## Gabelungen

Gesucht und von einem Gegner geflogen mit `gabeln.ts`:

| Strecke | Wege | Neu | Vorsprung gegenüber der Bahn |
|---|---|---|---|
| Küstenlauf, um die Lagune | 4 | Kreideklamm und Segelsteg, dazu die alte Seeröhre | 4,7 s und 1,0 s |
| Hufeisenriff, über das Kap | 3 | Schlucht und Hochsteg | 2,4 s und 5,0 s |

## Bei Nacht

![Oben Küstenlauf, unten Hufeisenriff](2026-12-29-aquilaris/nacht.jpg)

Das Bild entstand vor dem letzten Schliff: Die Flutlichtkegel sind inzwischen entfernt.

## Unterwegs gefunden

- **Waffel- und Tarnmuster:** Fels aus Sinuswellen sah wie Eierkarton aus, Koralle mit kräftigen Farbflecken wie Flecktarn. Jetzt echtes Rauschen mit Poren und ruhige Töne.
- **Korallen in der Bahn:** Der neue Test fand Röhrenkorallen 4 m neben der Kante. Seitdem zählt die Reichweite eines Teils, nicht nur sein Fuß.
- **Die Stadt im Wasser war zuerst unsichtbar,** sie stand hinter dem Sockel der Röhre. Ihr Grund hängt jetzt an der Augenhöhe.

## Geprüft und nicht geprüft

- **Pflichtprüfungen:** Tabelle CHECKS in [STATE.md](../../STATE.md). Drei neue Modultests (`Aquilaris:`).
- **Drei Prüfungen angepasst:** Der Meeresboden neben einem Weg über Wasser zählt nicht mehr als Straßengrund, Treibholz darf 5 cm abweichen, Wege der Vierergabelung müssen gleichwertig statt schneller sein.
- **Gesehen, GPU-Sandbox, Ultra:** 16 Blicke je Strecke vorher und nachher, acht je Strecke bei Nacht, drei mit WebGL2.
- **Ladezeit auf der GPU-Sandbox, je ein Lauf:** Küstenlauf 46 statt 55 s, Hufeisenriff 51 statt 54 s.
- **Nicht gesehen:** Sturm, Seenebel und Abend, Splitscreen, eine ganze Runde in Bewegung.
- **Nicht gemessen:** Bildrate, gehört in Teil 4.

## Offen

- Startanlage und Startbogen sind noch die aus Schritt 2G.
- Einzelne Abschnitte des Riffs bleiben offen, dort sieht man weit aufs Meer.
