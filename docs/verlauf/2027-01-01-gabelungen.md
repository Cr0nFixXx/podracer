# Geschlossene Gabelungen, Heulhorn mit Innenwand, Bau in kleinen Dateien

01.01.2027, Schritte 2NZ und 4CJ, Sitzung 68 (Agent 9D). [Stand](../../STATE.md) · Anlass: Reste aus [2NY](2027-01-01-halbe-berge.md) (Issues #33, #48) und Issue #65.

## Ergebnis

![Vorher links, nachher rechts](2027-01-01-gabelungen/vorher_nachher.jpg)

Bildpunkte je 100 Ansichten, an denen man durch eine fehlende Fläche hindurchsieht (640 x 360, Ultra):

| Strecke | dahinter Himmel | dahinter fernes Land | größte Stelle |
|---|---:|---:|---|
| Heulerschlucht-Sprint | 100 → **10** | 4.633 → **527** | Naturboden 19.668 → Naturboden 1.613 |
| Hufeisenriff-Sprint | 74 → **45** | 839 → **284** | Naturboden 3.460 → Naturboden 1.367 |
| Magma-Inferno | 3.103 → **27** | 1.778 → **55** | Schmelzrinne 9.804 → Naturboden 75 |
| Kristallschlucht-Sprint | 8 → **8** | 165 → **15** | Naturboden 244 → Naturboden 95 |
| Mos-Espa-Arena | 157 → **157** | 1.262 → **451** | Naturboden 3.042 → Weiser 1.203 |
| Henker-Sprint | 616 → **0** | 1.041 → **282** | Naturboden 3.823 → Naturboden 907 |
| Aquilaris-Küstenlauf | 978 → **12** | 258 → **30** | kreidegrat 505 → Mesh [ohne Namen, 62472 Ecken] 51 |
| **Zusammen** | 988 → **38** | 1.401 → **230** | |

Umgerechnet auf 100 Ansichten, weil Magma-Inferno und Henker-Sprint vorher alle 50 m und nachher alle 100 m abgetastet wurden. Nicht mitgezählt sind drei geprüfte Fehlalarme: `nearGround`, `snowDeck` (im Spielbild geschlossen) und der Posten ohne Namen (Dunkel vor Dunkel).

## Ursachen und Änderungen

1. **An offenen Gabelungen hatte Naturboden keine Unterseite.** Die Böschung fehlt dort absichtlich, sie stünde quer über der Einmündung. Liegt die andere Bahn tiefer, sah man durch Schnee, Sand oder Fels der höheren hindurch. Neu in [roadBelly.ts](../../src/game/roadBelly.ts): zwei Flanken und ein Bauch aus dem Fels der Strecke, 85 cm dick, bis zur Außenkante der Randstreifen. Er folgt dem Boden an sechs Punkten, sonst käme er aus der Fahrbahn, wo ein Streifen zur Wand hin ansteigt. Gleiches Material wie die Böschung, deshalb ohne eigenen Zeichenaufruf.
2. **Das Heulhorn war ein hohles Rohr ohne Innenwand.** In Blender bestand es aus drei offenen Häuten, deren Flächen sich nach außen drehten. Jetzt ist es ein geschlossener Körper. Die Schallschlitze saßen auf einer gespiegelten Matrix und waren umgestülpt, man sah sie nie.
3. **Offene Schalen sind beidseitig:** Kreidegrat, Kreidenadel, Schalenhaus, Schieferzahn, Grubenzahn, Schaufelrad, Krantor, Schmelzrinne, Rührwerk, Hebewerk (`OPEN_PARTS` in [buildings/index.ts](../../src/game/buildings/index.ts)).
4. **`npm run build` schreibt viele kleine Dateien (4CJ).** Bis dahin war `dist/index.html` eine einzige Datei von 93,6 MiB. Der Host des Auftraggebers lässt so große Dateien still weg (#57, #64), die Vorschau dieses Branches hätte dort kein Rennen gestartet. Jetzt: 200 Dateien, 87,3 MiB, größte 4,0 MiB, 26 s in der Sandbox mit 2 GB. Der Bau warnt, bevor die Grenze von rund 119 MiB erreicht ist ([hostLimit.mjs](../../tools/hostLimit.mjs)).

## Aus Issue #65 nicht übernommen

Der Packer von Agent 7E (`kitPack`). Meine Bausätze liegen seit 2KY schon in einem eigenen vorgepackten Format („2:“), das er nicht kennt und unverändert ließe. Zusammen sind sie 58 MB groß, nicht 133.

## Offen

1. Wegweiser der Mos-Espa-Arena: eine Ansicht, 0,5 % des Bildes. Blasenturm am Methan-Derby: 0,1 %.
2. Randstreifen am Hufeisenriff und auf der Heulerschlucht: je eine Ansicht unter 0,8 %.
3. Gespiegelte Matrizen können auch in anderen Blender-Teilen stecken. Gesucht ist nur nach demselben Muster, ohne Treffer.
