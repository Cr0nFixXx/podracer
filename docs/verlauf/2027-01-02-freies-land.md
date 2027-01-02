# Freies Land im Dschungel: was man sieht, ist auch da

2. Januar 2027, Agent 9E, Sitzungen 82 und 83. Anlass ist das Urteil des Auftraggebers zur Schwesterfassung ([Issue #39](https://github.com/Cr0nFixXx/podracer/issues/39)): „Ich soll schon an die Begrenzungen crashen können“, „einige Stellen nicht befahrbar“, „Häuschen oder Fahnen können kaputt gefahren werden“. Gilt für Dschungelfluss-Sprint und Kronendach-Ring.

## Ergebnis

| Rückmeldung | Jetzt |
|---|---|
| An die Begrenzungen crashen | Am Ende des offenen Landes steht eine feste Felsreihe statt eines unsichtbaren Feldes. Der Racer prallt auf und nimmt Schaden. |
| Häuschen und Fahnen | Häuser, Gestelle und Fahnen zerfallen in ihre eigenen Bretter. Sie stehen auf dem offenen Land, nie im Weg. |
| Stellen nicht befahrbar | Fels ragte in die Fläche, die man befliegen darf. Der Racer flog hindurch. Jetzt ist die Fläche frei. |

![Links vorher, rechts jetzt, drei Stellen am Dschungelfluss-Sprint](2027-01-02-freies-land/vorher_nachher.jpg)

![Haus und Gestell auf freiem Boden](2027-01-02-freies-land/haus_gestell.jpg)

## Gemessen

Blicke vom Straßenrand nach außen, 1,3 und 2,9 m über dem Boden. Gezählt wird, wo Fels mehr als 1 m vor der Grenze steht.

| Dschungelfluss-Sprint, laufende Welt auf der Grafikkarte | vorher | jetzt |
|---|---:|---:|
| Lichtungen (221 Blicke) | 47 % | 0 % |
| Flussufer (453 Blicke) | 23 % | 0 % |
| weiteste Stelle | 24,5 m | 0 m |

Der neue Modultest misst 484 Stellen auf dem Dschungelfluss-Sprint und 361 auf dem Kronendach-Ring: 0 Treffer.

## Vier Ursachen

1. **Halden:** Das Geröll am Wandfuß richtete sich nach dem Abstand zur Straße, nicht nach der Grenze.
2. **Lose Felsflächen**, die aus der Geländeform entstehen, kannten das offene Land gar nicht.
3. **Schräge Querschnitte** liefen aufeinander zu, ihr Geröll schloss sich über dem Land.
4. **Auslaufende Wandenden** tauchten nach hinten ab und kamen 60 m weiter in einer Lichtung wieder heraus.

Alle fragen jetzt `River.flown(x, z)`.

## Gegner

Die neuen Häuser lenkten einen Gegner ab: Er sah ein Hindernis voraus, verließ seine Linie um 2 m und streifte 400 m später den Keil einer Gabelung. Auf den letzten 720 m vor einer Gabelung steht deshalb keins mehr. Tempo mit je acht festen Startwerten: Dschungelfluss 121,3 auf 120,9 m/s (−0,3 %), Kronendach-Ring 118,5 auf 117,1 m/s (−1,2 %).

## Nicht geprüft

Geflogen ist es noch kein Mensch. Online und im Splitscreen sind Häuser und Fahnen nur in den Modultests geprüft.
