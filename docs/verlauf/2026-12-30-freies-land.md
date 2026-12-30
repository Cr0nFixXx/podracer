# Dschungelfluss-Sprint: freies Fliegen neben der Strecke (2OD)

30.12.2026, Agent 9D, Sitzung 56. Anlass: Issue #39, Rückmeldung vom 30.12.2026, 21:01: „Nicht alle Bereiche können befahren werden, außerdem haben die Nebenbereiche und Buchten unsichtbare Begrenzungen. Der komplette Bereich (so weit wie realistisch) neben der Strecke soll auch befahren werden können.“

![Flug über Land, Ufer und Sumpf](2026-12-30-freies-land/flug.jpg)

## Ursache

Die Grenze der Physik saß fast überall am Fahrbahnrand, auch wo offenes Land zu sehen war. Neben der Fahrbahn kannte die Physik keinen Boden.

## Was sich geändert hat

| Vorher | Jetzt |
|---|---|
| Rand aus Fels an jeder natürlichen Stelle | an 49 offenen Stücken läuft die Piste weich ins Land aus |
| Grenze am Fahrbahnrand | Grenze dort, wo etwas steht: Wand, Hang über 40 Grad, Abbruch, Dorf, andere Straße. Bis 92 m weit |
| kein Boden neben der Piste | Boden und Wasser werden je Stelle am gezeichneten Land gemessen |
| Aufprall an der Grenze | der Racer wird vorher sanft zurückgelenkt |
| Bäume und Felsen ohne Wirkung | Stämme, große Felsen und Pfahlhäuser sind fest |

![Rand vorher und nachher](2026-12-30-freies-land/rand.jpg)

## Zahlen

- **Offen:** links 48 %, rechts 38 % der Strecke, ab 20 m Tiefe 32 % und 26 %. Der Rest sind vor allem Tunnel, Schluchtwände, Brücken und Kunstbelag. Rund die Hälfte des offenen Landes ist Wasser.
- **Hindernisse auf gerader Linie:** vorher 35 je Kilometer, jetzt rund 2. Große Bäume stehen auf offenem Land nur noch in Inseln, Farne und dünne Palmen überall.
- **Test mit 49 Ausflügen:** je offenem Stück einmal mit vollem Einschlag hinaus und zurück. Kein Sturz, höchstens zwei Stöße draußen auf dem Land.

- **Bildrate, Ultra 1080p, Radeon Pro VII:** 12,6 → 13,2 Bilder/s im Mittel, längstes Bild 150 → 117 ms. Vorher ist `f387e72`, je ein Lauf von 15 s auf der Piste. Kein Verlust.
- **Ladezeit:** 53,8 → 56,1 s, je ein Lauf.
- **WebGL2:** zwei Ansichten ohne Fehler gezeichnet.

## Wie es gebaut ist

1. `TrackDef.free` nennt die offenen Stücke, gefunden mit `tools/ci/seitenland.ts`. Strecke, Worker und Tests lesen dieselbe Liste.
2. `src/game/openLand.ts` misst Reichweite, Boden und Wasser, wenn die Welt steht.
3. Nur Menschen fliegen in dieser offenen Sicht (`openView`). **Die Gegner behalten die alte Strecke** und können ihre Linie nicht verlassen. `physics.ts` ist unverändert.
4. `guide` lenkt zurück und bremst auf Land. Innen in Kurven bremst es so stark, dass Abkürzen nichts bringt (geprüft an 15 Kurven, höchstens 2,5 % Vorteil).

## Nicht geprüft

- Kein Mensch ist es geflogen. Die Bilder und Tests zeigen einzelne Stellen, nicht das Fahrgefühl.
- Online und Splitscreen nutzen denselben Weg, wurden aber nicht eigens gefahren.
- Die übrigen 16 Strecken sind unverändert. Sie folgen nach dem Urteil des Auftraggebers.
