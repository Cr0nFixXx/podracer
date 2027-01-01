# 3ZZI: Die „Vollverkleidung“ schließt die Triebwerke wirklich

**Anlass:** Urteil des Auftraggebers in [Issue 53](https://github.com/Cr0nFixXx/podracer/issues/53) (01.01.2027, 02:20): „Die karosserieteile sind alle etwas klein oder decken zu wenig ab.“ 3ZZE hat darauf fünf Pods eine „Vollverkleidung“ gegeben. Wie viel sie abdeckt, war nie gemessen. Alle Teile sind eigene Entwürfe.

## Ergebnis

![Je Paar links vorher, rechts jetzt: Helix, Boreas, Kestrel, Gabbro, Widder, Ironclad](2027-01-01-vollverkleidung/vergleich.jpg)

Abgedeckt von Blechen und geschlossenen Klappen, alle drei Steckplätze auf „Vollverkleidung“:

| Pod | Vorher | Jetzt | Neue Bleche | Idee |
|---|---:|---:|---:|---|
| Helix | 44 % | 72 % | 9 | Bugschalen mit schrägen Fugen wie die Kühlleitung, spitze Verkleidungen auf den Holmen |
| Widder | 66 % | 88 % | 6 | Kehle mit Haken zwischen Kragen und Schilden, Panzer unter dem Bauch |
| Gabbro | 75 % | 91 % | 9 | Gürtel mit Bohrzähnen vor den Schaufeln, Gussblöcke dahinter, Kielplatte |
| Boreas | 73 % | 89 % | 7 | kantige Platten hinter und neben den großen Türen, ein Gitter je Fläche, Wanne unter dem Heck |
| Kestrel | 73 % | 86 % | 5 | Halskragen aus vier spitzen Schuppen, Brustplatte unter dem Bug |
| Ironclad | 61 % | 73 % | 4 | genietete Schürzen um das Heck, Platte unter dem Bett |

- **Gabbro, Boreas und Ironclad** hatten vorher gar keine „Vollverkleidung“.
- **Aurora, Stiletto, Starling und Cicada** bekommen keine: Sie sind schon ab Werk zu 87 bis 93 % geschlossen. Nautil (92 %) und Cinder (80 %) sind unverändert.
- **Ab Werk ändert sich kein Umriss.** Wer nichts wählt, fährt denselben Pod wie vorher.
- Die neuen Bleche zerkratzen, verbeulen und fliegen ab wie alle anderen.

## Gemessen statt geschätzt

Neu ist [`tools/ci/podsCover.ts`](../../../tools/ci/podsCover.ts). Es wickelt ein Triebwerk ab (Felder von 7,5° mal 10 cm) und nennt den geschlossenen Anteil. Mit `MAP=1` zeigt es, wie tief die Technik unter der Haut liegt. Daraus sind Lage und Radius jedes Blechs abgeleitet. Dasselbe Skript nennt jede Stelle, an der etwas durch ein Blech stößt: im ersten Entwurf an neun Blechen, jetzt an keinem.

Ein neuer Modultest hält beides fest. Er misst feiner und kommt deshalb auf etwas kleinere Werte (Helix 67 %). Seine Grenze ist 64 %, der alte Stand fällt dort mit 40 % durch.

## Nebenbei behoben

- **Ironclad, auch ab Werk:** Die Schatten neben den Rippen waren zu dunklen Flecken verwischt, weil das Blech zu wenige Punkte hatte. Kosten: 1.760 Dreiecke auf „Ultra“, 416 auf „Hoch“.

## Bildrate der großen Klappen auf „Ultra“ (nachgeholt aus 3ZZE)

Derselbe Messlauf auf `boonta` mit sieben Gegnern, 1280 × 720, Radeon Pro VII, alle vier Läufe am selben Zielpunkt. Die Karte ist mit anderen Agenten geteilt.

| Lauf | Stand | Bildzeit | GPU gesamt | Pods (CPU) | Speicher, Spitze |
|---|---|---:|---:|---:|---:|
| 1 | neu (`8a98945`) | 44,7 ms | 44,2 ms | 4,95 ms | 7,7 GB |
| 2 | alt (`6cacf66`) | 51,2 ms | 50,0 ms | 4,90 ms | 12,8 GB |
| 3 | neu | 48,4 ms | 46,7 ms | 5,04 ms | 10,7 GB |
| 4 | alt | 47,4 ms | 46,6 ms | 4,94 ms | 8,1 GB |

**Kein Rückschritt nachweisbar.** Die Läufe streuen stärker als jeder Unterschied zwischen den Ständen.

## Was du wissen solltest

- **Helix und Ironclad bleiben bei 72 und 73 %.** Beide Triebwerke teilen sich ihre Bleche, die Klappen sind aber gespiegelt. Ein Blech darf nur liegen, wo auf keiner Seite eine Klappe schwingt. Am Ironclad bleibt deshalb die innere Flanke offen.
- **Die Bildrate mit „Vollverkleidung“ ist nicht gemessen.** Sie kostet je Triebwerk bis zu 32.000 Dreiecke mehr auf „Ultra“ (Helix), aber keinen Zeichenaufruf.
