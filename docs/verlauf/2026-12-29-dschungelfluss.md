# Dschungelfluss-Sprint: Die Strecke folgt jetzt einem Fluss

29.12.2026, Schritt 2OA, Sitzung 46 (Agent 9D). [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · Vorgaben: [Teil 2](../../PLAN.PART2.md), [Welten](../../PLAN.WORLDS.md).

![Je Paar links vorher, rechts nachher, gleiche Stelle und Blickrichtung](2026-12-29-dschungelfluss/vorher_nachher.jpg)

## Was vorher störte

Zwei dichte grüne Hecken, dazwischen eine breite braune Piste. Vom Fluss, nach dem die Strecke heißt, war aus Fahrersicht nichts zu sehen. In den Tunneln hingen dieselben Stahlreifen wie auf anderen Strecken.

## Was neu ist

![Fluss am Tag und bei Nacht, Sumpfdorf, Aquädukt](2026-12-29-dschungelfluss/fluss.jpg)

| Bereich | Umsetzung | Wo |
|---|---|---|
| Fluss | 6,2 km Wasser in 27 Abschnitten, Ufer meist 2 bis 8 m neben der Piste. Er folgt dem Gefälle: ruhig und grün, weiß an den Stufen | `river.ts` |
| Landschaft | Karstschlucht mit eigenem Schnittplan, dahinter steile Kalkkegel | `canyon.ts` (`PLANS.jungle`, Art `R`), `terrain.ts` |
| Wald | Bäume in Gruppen statt als Hecke. Ufer, Engstellen und der Blick auf Bauten bleiben frei. 76 % der geprüften Stellen neben der Piste sind offen | `openGround` in `courses/baroonda.ts` |
| Tunnel und Höhle | Kalkwände mit Taschen und Rillen, Bögen aus Wurzeln, Tropfsteine, Säulen, Wurzelvorhänge, Leuchtpilze, zwei Wächter | `iceVaults.ts` (Stil `karst`), `courses/baroonda.ts` |
| Brücken und Ränder | Steinbögen auf überwachsenen Pfeilern, Trockenmauern mit Laternen statt Leitplanken aus Stahl | `riverBridges.ts` |

## 17 eigene Bauteile aus Blender

![Quellturm, Wurzeltor, Pfahlhaus, Schöpfrad, Quellwächter, Ruine, Uferwrack, Kurvenweiser](2026-12-29-dschungelfluss/teile.jpg)

Alles eigene Entwürfe, `tools/blender/baroonda.py`, zusammen 249.000 Dreiecke, gepackt 1,7 MB. Die Idee: Ein Flussvolk hat vor langer Zeit runde Türme aus Kalkquadern gebaut, an denen das Wasser in einer Rinne herablief. Der Wald hat sie überwachsen, die Nachfahren wohnen auf Pfählen daneben und lassen Wurzeln zu Toren und Bögen wachsen. Die alten Kastenhütten und Schirmpilze dieser Strecke sind durch dieselben Teile ersetzt. Der Kronendach-Ring ist unverändert.

## Gabelungen

| Ort (Sample) | Wege | Neu | Gegen die Hauptstrecke |
|---|---|---|---|
| 3850 bis 5010, hinter der Höhle | 3 | Seitenschlucht und Brücke | 1.752 statt 2.320 m (+5,8 s), 1.595 statt 1.800 m (+3,5 s) |
| 1530 bis 3050, erste Schleife | 2 | Aquädukt | rund 2.600 statt 3.040 m |

Alle Nebenwege sind 17 m zu jeder Seite breit, vorher 13 m. Gesucht und geflogen mit `gabeln.ts`. Dessen Abstandsregeln fanden hier keine Dreiergruppe, in einer Kopie mit weiteren Grenzen (Ausfahrten 60 bis 460 Samples auseinander) gab es welche.

## Unterwegs gefunden

- **Wasserfälle und ihre Randsteine hingen in der Luft,** weil sie auf der alten Kollisionshöhe begannen. Sie beginnen jetzt an der gezeichneten Felskante. Wo keine ist, gibt es keinen Fall.
- **Der Fluss fehlte zuerst auf vielen Abschnitten:** Einige Seiten waren schon von Nebenwegen belegt. Die Seiten sind jetzt nach gemessenem Platz verteilt.

## Geprüft und nicht geprüft

- **Pflichtprüfungen:** Tabelle CHECKS in [STATE.md](../../STATE.md). Fünf neue Modultests (`Dschungelfluss:`), zwei angepasst: Ausgucke gibt es auf dieser Strecke nicht mehr, dort stehen Türme und Wächter. Die Flusspunkte der Erosionskarte zählen nur Land außerhalb der Schlucht.
- **Gesehen, GPU-Sandbox, Ultra:** 16 Blicke vorher und nachher, rund 60 weitere. Tag, Nacht, Regen am Morgen, WebGL2.
- **Nicht gesehen:** Gewitter, Nebelwetter und Abend, Splitscreen, eine ganze Runde in Bewegung.
- **Nicht gemessen:** Bild- und Ladezeit, gehört in 4B und 4C.

## Offen

- **Der Steinbogen bei 41 %** (stürzt im Rennen ein) hat noch die alte, runde Form.
- **Die Piste ist weiter sehr breit** und nimmt aus Fahrersicht viel Bild ein. Schmaler ginge, dann müssen die Gabelungen neu gesucht werden.
- **Wandenden:** An einzelnen Stellen hört eine Felswand senkrecht auf, etwa links bei Sample 2760.
