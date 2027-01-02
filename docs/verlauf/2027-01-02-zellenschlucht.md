# Zellenschlucht und Gittergalerien: keine Röhren mehr in der Gefängnisstation

02.01.2027, Schritt 2QH, Sitzung 72 (Agent 9D). [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · Anlass: Issue #67, „Das sieht noch zu freundlich aus. mehr düstere atmosphere. Die Strukturen sind zu tunnelhaft.“ 2QG hatte die Hallen geöffnet, Gänge und Röhren dazwischen waren noch Röhren.

![Links vorher, rechts jetzt, gleiche Stelle und Blickrichtung](2027-01-02-zellenschlucht/vorher_nachher.jpg)

| Vorher | Jetzt |
|---|---|
| Zwei Gitterröhren, zusammen 2,2 km | **Zellenschlucht:** Die Bahn schwebt zwischen zwei Zellenblöcken, 64 m hoch, oben offen. Einzelne Feldpylone statt Ringe, Gefangenenbrücken hoch darüber, Aufzugstürme brechen die Linie, einige Blöcke enden und geben den Blick auf den Mond frei |
| Vier Gewölbegänge, zusammen 1,5 km | **Gittergalerie:** eine Seite Isolationszellen, die andere schwere Stäbe mit dem Mond dahinter. Trägerrost statt Gewölbe. Zwei von sieben Modulen der Wand öffnen sich zu einem Schacht mit Zellenblock, darüber hängt ein Fangnetz |
| Offene Tunnelenden | Tor mit hochgezogenem Fallgitter |
| Gleichmäßiges Lampenlicht | Suchscheinwerfer wandern von den Türmen über die Bahn, einzelne kalte Lampen, pulsierendes Rot |
| Heller, spiegelnder Belag | Ein Drittel dunkler und matter, Hallenlampen noch einmal halbiert |

![Tor, Gitterschatten, Schlucht, Rückseite, von oben, Halle](2027-01-02-zellenschlucht/orte.jpg)

**Alles eigene Entwürfe**, elf neue Bauteile aus Blender ([oovo.py](../../tools/blender/oovo.py)), gesetzt von [cellWard.ts](../../src/game/cellWard.ts). Verlauf, Breite, Fahrwerte und Kollision sind unverändert: Das Haltefeld und die Wände der Gänge halten die Racer wie bisher, alles Neue steht außerhalb davon. Das Deck auf den Galerien bleibt befahrbar.

## Bildzeit

Ultra, 1280 x 720, Radeon Pro VII, ohne Nebenlast nacheinander gemessen.

| Stelle | Vorher | Jetzt |
|---|---:|---:|
| Schlucht 560 | 46,1 ms | 31,1 ms |
| Schlucht 760 | 33,9 ms | 28,5 ms |
| Schlucht 4060 | 46,3 ms | 39,8 ms |
| Einfahrt 3868 | 45,7 ms | 36,9 ms |
| Galerie 230 | 32,4 ms | 39,4 ms |
| Galerie 2450 | 33,1 ms | 34,0 ms |
| Galerie 2780 | 30,7 ms | 34,3 ms |
| Galerie 5700 | 30,7 ms | 33,8 ms |

Die Galerien kosten mehr, weil man jetzt hinaussieht. Die langsamste der acht Stellen braucht 39,8 statt 46,3 ms.

## Unterwegs gefunden

- **Sonnenseite vertauscht:** x läuft mit dem Sinus des Sonnenazimuts, z mit dem Kosinus (`environment.ts`).
- **Rückseiten zuerst als Schachbrett:** Glatte Flächen in drei Grautönen sahen von anderen Streckenteilen aus wie Karton. Jetzt ein eigenes Bauteil mit Rippen, Feldern und Rohren (`blockruecken`).

- **Leeres Land hinter den Blöcken:** Der erste Stand hielt die ganze Schlucht frei, auch weit dahinter. Jetzt nur noch die Standflächen, Zacken und Findlinge sind zurück.

## Geprüft und nicht geprüft

- **Pflichtprüfungen:** Tabelle CHECKS in [STATE.md](../../STATE.md). Zwei neue Modultests (`Oovo IV: the tubes of the prison are canyons …`, `Oovo IV: canyon and galleries are built whole …`). Ein alter Test zählt jetzt drei statt acht freistehende Wabentürme, weil die Blöcke deren Plätze einnehmen.
- **Gesehen:** rund 50 Standbilder, alle bei Tag in Ultra, dazu die ganze Runde in 16 Blicken.
- **Nacht, Sturm, Splitscreen:** je ein bis drei Blicke, Bahn lesbar, im Splitscreen keine neu gebauten Shader (77,4 ms je Bild, Hoch).
- **Ganze Runde im fertigen Spiel:** Drei Versuche ohne Ergebnis, auch mit 255 s Limit, ohne Fehlermeldung. Ob nur die Last auf dem gemeinsamen Rechner schuld ist oder der Autopilot im fertigen Spiel hängt, ist nicht geklärt. In der Rennsimulation der Pflichtprüfung kommen alle Strecken ins Ziel.
- **Nicht geprüft:** eine RTX 4090. Geflogen ist sie noch kein Mensch.
