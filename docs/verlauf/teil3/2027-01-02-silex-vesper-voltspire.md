# Silex V3, Vesper K-6 und Voltspire neu (3ZZR, 3ZZS, 3ZZT, 02.01.2027)

Racer drei bis fünf aus dem Go vom 01.01., 19:34 Uhr (Issue 53). **Links vorher, rechts jetzt.** Unterste Reihe: links ohne Bleche und mit offenen Klappen, rechts die einfache Fassung als Gegner. Alles eigene Entwürfe, der alte steht jeweils als „Klassik“ unter Hangar → Racer → „Teile“ → „Look“.

## Silex V3: dreiseitig

![Silex](2027-01-02-silex-vesper-voltspire/silex.jpg)

1. **Form:** ein gerundetes Dreieck. Auf jeder Kante sitzt eine Schiene mit 17 Statorpaketen, jede trägt vor dem Einlauf ihr Drittel von drei Feldringen.
2. **Klappen:** drei Segel, je 1,49 × 2,98 m, jedes eine ganze Seite des Körpers. Innen drei Platten aus geripptem Kupfer zwischen Eisenrippen (Wirbelstrombremse).
3. **Technik:** unter den Segeln Kondensatorbänke und Drosselspulen, Sammelschienen aus Kupfer führen zu den Schienen.
4. **Düse:** neue Form `delta`, drei breite Lamellen, der Auslass ist ein Dreieck.

## Vesper K-6: flache Linse

![Vesper](2027-01-02-silex-vesper-voltspire/vesper.jpg)

1. **Form:** breiter als hoch, die Lippe weicht an den Flanken zurück, dort wachsen die beiden Sicheln heraus.
2. **Klappen:** vier Blätter auf dem Rücken, je rund 0,67 m breit und 2,6 bis 3,3 m lang. Sie öffnen gestaffelt wie ein Fächer, das äußere am weitesten, innen mit gesteppter goldener Hitzeschild-Folie. Dazu eine Bauchklappe, 2,04 × 3,31 m.
3. **Technik:** zwei Feldspulen von 2,5 m Länge in den Schultern, mit Porzellanscheiben und grünem Licht dazwischen.
4. **Düse:** neue Form `gimbal`, zehn Lamellen hinter einem Kugelgelenk mit vier Zylindern.

## Voltspire: Säule unter Hochspannung

![Voltspire](2027-01-02-silex-vesper-voltspire/voltspire.jpg)

1. **Triebwerk:** elf Koronaringe aus Kupfer und Porzellan um einen Kern aus Plasma, dahinter ein Brennerrohr mit offenen Kühlrippen.
2. **Klappen:** vier Gitterflossen, je 1,12 × 3,32 m. Geschlossen sind sie das Schutzgitter vor dem Plasmafenster: Rauten aus Blech in beiden Farben, zwölf bleiben als Fenster offen. Das frühere Schachbrett ist so geblieben, und der Racer ist nicht „zu offen“ (früherer Hinweis des Auftraggebers, ein Test hält ihn fest).
3. **Düse:** `delta` mit vier Lamellen, kurz und weit, der Auslass ist ein Quadrat.

## Dreiecke

| Racer | „Hoch“ | „Ultra“ | „Ultra“ mit allen Teilen | Gegner mittlere Stufe |
|---|---|---|---|---|
| Silex V3 | 85.514 | 525.818 | rund 578.000 | 18.552 |
| Vesper K-6 | 86.994 | 535.572 | rund 586.000 | 19.014 |
| Voltspire | 89.350 | 493.960 | rund 544.000 | 22.460 |

Grenze mit eigener Bauart: 96.000 auf „Hoch“, 600.000 auf „Ultra“. Die Bildrate ist noch nicht gemessen.

## Im selben Zug behoben

- **Bastion (`08c2370` nicht bestanden):** Die Zellform im Plan hatte scharfe Ecken, der Körper ist abgefast. Abstand bis 20 cm, jetzt höchstens 13 cm.
- **Schilder auf nicht runden Körpern** standen an einer Ecke bis 4 cm ab: `signOn` nimmt Normale und Krümmung der Haut.
- **Haltepunkte in der Panzerung:** Bei Bastion, Silex und Voltspire lagen Füße von Anbauteilen innerhalb des kantigen Körpers, sie sitzen jetzt auf der Haut.
- **Rückenfinnen des Silex** standen auf der Lenkklappe, sie sitzen jetzt dahinter auf dem Mantel.

## Gelernt

Neue Regeln unter „Körper, die nicht rund sind“ in [pods.md](../../regeln/pods.md).
