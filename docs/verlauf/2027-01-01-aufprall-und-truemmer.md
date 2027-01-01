# Dschungelfluss-Sprint: Aufprall, offenes Land, Trümmer (2OH)

01.01.2027, Agent 9D, Sitzung 65. Anlass: Issue #39, Rückmeldung vom 01.01.2027, 03:16: „Das ist leider nicht gut umgesetzt. Ich soll schon an die Begrenzungen crashen können. Leider bleiben trotzdem einige Stellen nicht befahrbar. Hindernisse wie kleine Häuschen oder Fahnen die in dieser Zone liegen können kaputt gefahren werden.“ Vorgänger: [freies Land (2OD)](2026-12-30-freies-land.md).

![Haus vor, während und nach dem Durchflug](2027-01-01-aufprall-und-truemmer/haus.jpg)

## Ursachen

| Rückmeldung | Ursache |
|---|---|
| Kein Aufprall | `guide` drehte den Racer vor jeder Grenze weg. Darüber lag ein unsichtbares Feld, weil das Land höher steht als die Fahrbahn. |
| Gesperrte Stellen | Steinbelag galt pauschal als gebaut: 11 % der Strecke, daneben im Mittel 70 m flaches Land. Gemessen wurde nur bis 92 m, und jedes Dorf beendete das Land 10 m vor dem ersten Haus. |
| Nichts geht kaputt | Häuser waren feste Kreise, Fahnen und Laternen reine Bilder. |

## Was sich geändert hat

| | Vorher | Jetzt |
|---|---|---|
| Offene Ränder links und rechts | 48 und 38 % | 64 und 52 % |
| Breite im Mittel | 18 und 14 m | 49 und 33 m, höchstens 140 m |
| Grenze | Lenkhilfe und Feld | Aufprall mit Schaden, in der Richtung, die die Grenze dort wirklich hat. Über 11 m Höhe wird man nur abgelenkt, dort steht nichts mehr |
| Grenze ohne sichtbaren Grund | unsichtbar | Felsen aus dem Gestein der Welt |
| Pfahlhäuser, Lichtmasten, Laternen, Stege, Boote, Wasserräder, Pilze, Treibholz | fest oder ohne Wirkung | 709 Stück, zerfallen ab 137 km/h in ihre eigenen Bretter |
| Fahnen | Bilder | rund 200 Wegfahnen, kippen und zerreißen ohne Schaden am Racer |
| Türme, Ruinen, Werft, Wasseruhr | Land endete davor | feste Körper, man fliegt bis an die Mauer |
| Zuschauer | auch auf offenem Land | nur noch auf geschlossenem |

![Felsen am Ende des Landes](2027-01-01-aufprall-und-truemmer/grenze.jpg)

## Wie es gebaut ist

1. `openLand.ts` misst wie bisher, legt das Ende des Landes aber zusätzlich als Linie in die Welt (`Apron.line`). `looseEnds` nennt die Stellen, an denen dahinter nichts ansteigt, dort stellt `world.ts` Felsen auf.
2. `landEdge.ts` hält jeden Kreis der Racer-Hülle gegen diese Linie. Schaden wie an der Streckenwand, frontal bis 40 statt 28. Die Wände der Physik stehen 12 m dahinter. `physics.ts` ist unverändert.
3. `breakage/kitBreak.ts` zerlegt ein Bauteil einmal je Art: Dreiecke, die sich eine Ecke teilen, gehören zusammen, Nachbarn werden zu höchstens 38 Stücken gebündelt. Flug wie bei Kisten (`motion.ts`), online gleich auf allen Rechnern. Liegt alles still, wird daraus wieder ein Netz.
4. Gegner fliegen weiter die alte Strecke.

## Bildrate

Ultra, 1920 x 1080, Radeon Pro VII, je ein Lauf von 15 s im fertigen Spiel: 13,5 → 13,4 Bilder/s im Mittel, längstes Bild 650 → 117 ms. Vorher ist `36c53a3`.

## Unterwegs gefunden

- **Böschung als Schanze:** An einem Hang stieg der Racer mit 59 m/s und flog 60 m hoch. Auf Land steigt er jetzt mit höchstens 11 m/s.
- **Falsche Seite in engen Kurven:** Dort laufen die Querlinien der Strecke zusammen, innen und außen waren vertauscht, der Racer klebte fest. Die Grenzlinie sagt es jetzt selbst.
- **In die Ecke gedreht:** Im Stand kann ein Racer nicht wenden. Wer langsam an der Grenze lehnt, wird zum Ausgang gedreht.

## Nicht geprüft

- Kein Mensch ist es geflogen. Die Flüge der Tests zeigen, dass niemand hängen bleibt, nicht, ob sich der Aufprall gut anfühlt.
- Leuchtpilze sehen aus nächster Nähe schlicht aus (glatte, helle Unterseite). Bisher kam niemand so dicht heran.
- Online und Splitscreen nutzen denselben Weg, sind aber nicht eigens gefahren.
- Die übrigen 16 Strecken sind unverändert.
