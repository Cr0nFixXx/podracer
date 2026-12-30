# Malastare und Mustafar: vier Strecken, vier Handschriften

30.12.2026, Schritte 2MR und 2NR, Sitzung 52 (Agent 9D). [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · Vorgaben: [Teil 2](../../PLAN.PART2.md), [Welten](../../PLAN.WORLDS.md).

![Je Paar links vorher, rechts nachher, gleiche Stelle und Blickrichtung. Von oben: Malastare-100, Methan-Derby, Magma-Inferno, Aschefall-Sprint](2026-12-30-malastare-mustafar/vorher_nachher.jpg)

## Was vorher störte

Die vier Strecken waren die letzten ohne eigenen Bausatz. Alle liefen über leere Flächen zwischen denselben Pilzfelsen, Reifenbögen und Röhren. Je zwei Strecken einer Welt sahen gleich aus.

## Die Idee

- **Malastare-100-Sprint, das Siedewerk:** Eine Anlage kocht Salz und Schwefel aus dem Boden und ist über ihr Land hinausgewachsen. Bauchige Kessel in Mennige und Bitumen, Flansche, Rohrbündel, dunkler Fels mit ausgewaschenen Rinnen.
- **Methan-Derby, die Gasstecher:** Leute fangen aufsteigendes Gas in Häuten. Sie wohnen unter Lehmglocken, an Masten hängen Blasen in Netzen. Schlammkegel, Salzkruste, Gipsblätter.
- **Magma-Inferno, das Gusswerk:** Maschinen gießen seit Jahrzehnten Ringstücke, niemand sieht zu. Helle Keramik mit kobaltblauer Glasur gegen schwarzen Säulenbasalt.
- **Aschefall-Sprint, die Pegelwärter:** Sie messen seit Generationen, wie hoch die Asche steht. Steht sie zu hoch, bauen sie obenauf ein neues Stockwerk. Tuff, steile Dächer, Filtersegel, schwarzes Glas.

Alle Formen, Namen und Farben sind eigene Entwürfe. Kein Teil steht an zwei Strecken, zwei Modultests prüfen das.

## Was neu ist

| Bereich | Umsetzung | Wo |
|---|---|---|
| 56 Bauteile | 14 je Strecke, gepackt 15,2 MB | `tools/blender/malastare.py`, `mustafar.py` |
| Orte | 434 bis 503 Bauten und Felsen je Strecke, davon 138 bis 168 lange Felswände | `courses/malastare.ts`, `courses/mustafar.ts` |
| Brücken und Ränder | Rohrbündel in Ringspanten, Reifen mit gespannten Häuten, Keramiksegmente, gemauerte Tuffbögen | `emberBridges.ts` |
| Bahn des Derbys | rissiger Lehm mit Salzgraten und nassem Schlamm. Vorher derselbe Belag wie am 100-Sprint | `render/saltDeck.ts` |
| Farben je Strecke | Derby heller Lehm, Aschefall-Sprint Tuff und Asche | `surfaces.ts` (`COURSE_TONES`) |
| Tunnelrippen, Lampen, Abzweigweiser | je Strecke eigene | Baukästen |
| Bewuchs | trockene Büschel statt olivgrünem Rasen, am Derby fast nichts | `flora/species.ts` |
| Entfernt | Pilzfelsen, Reifenbögen, Masten, Werbetafeln, Leitplanken aus Stahl | `data.ts`, `courses/oovo.ts` (`dressed`) |

Die Orte aus 2MA bis 2NB (Druckschleuse, Gaskaverne, Lavaröhre, Kratersee) bleiben. Neue Bauten halten Abstand (`avoid` im Plan). Raffinerie und Automatenwerke stehen nur noch am 100-Sprint und an Magma-Inferno.

![Oben Nacht an Magma-Inferno und Methan-Derby, unten WebGL2 an Malastare-100 und Aschefall-Sprint](2026-12-30-malastare-mustafar/orte.jpg)

![Alle Bauteile, oben Malastare, unten Mustafar](2026-12-30-malastare-mustafar/teile.jpg)

## Gabelungen

| Strecke | Nebenwege | Neu |
|---|---|---|
| Magma-Inferno | 4 statt 2 | Schlucht und Hochbahn nebeneinander, dort laufen **drei Wege** gleichzeitig |
| Aschefall-Sprint | 4 statt 2 | zweite Schlucht, zweite Hochbahn |
| Malastare-100, Methan-Derby | 3 wie vorher | keine. Zwei Suchläufe fanden keinen weiteren Weg, den ein Gegner sicher fliegt |

Alle Nebenwege sind jetzt 34 statt 26 m breit. Ausnahme ist die Nordklamm des Derbys: Breiter verliert die Gaskaverne ihren Seitenarm.

## Unterwegs gefunden

- **Wände drehen der Bahn auch die Rückseite zu.** Eine flache Rückseite zeigt gezogene Streifen. `wand` in `malastare.py` formt jetzt beide Seiten.
- **Die Pilzfelsen kamen aus der Deko-Liste der Welt** (`spires`), nicht aus dem Felsbaukasten.
- **Ein Stoffname war doppelt:** `reif` ist auf Ando Prime Raureif. Der neue Stoff heißt `reifen`.
- **Lichtlöcher der Lavaröhre** rückten zusammen, weil der neue Weg die Röhre verkürzt. Sie halten jetzt 88 m Abstand.

## Geprüft und nicht geprüft

- **Pflichtprüfungen:** Tabelle CHECKS in [STATE.md](../../STATE.md). Drei neue Modultests (`Malastare:`, `Mustafar:`, `bridges: all four`), zwei an die neuen Wege angepasst.
- **Gesehen, GPU-Sandbox, Ultra:** zwölf Blicke je Strecke, sechs Bauten je Strecke aus der Nähe, Nacht an zwei Strecken, WebGL2 an zwei Strecken ohne Fehlermeldung.
- **Nicht gesehen:** eine ganze Runde in Bewegung, Splitscreen, Gewitter, Aschesturm und Abendlicht mit den neuen Bauten, die neuen Nebenwege von innen.

## Offen

- Malastare hat weiter keine Mehrfachgabelung.
- Beide Welten haben je Strecke noch dieselbe Startanlage.
- Bildrate und Ladezeit sind nicht gemessen, das gehört in Teil 4.
