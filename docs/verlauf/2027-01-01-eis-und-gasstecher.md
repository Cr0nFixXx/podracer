# Gletschereis mit Lagen und Klüften, Methan-Derby ohne leere Strecken

01.01.2027, Schritte 2LZG und 2MX, Sitzung 71 (Agent 9D). [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · Anlass: eigene Durchsicht aller 17 Strecken, je acht Blicke in Ultra. Die zwei schwächsten Stellen sind behoben, die übrigen stehen in [TODO](../../TODO.md).

## Eis auf Ando Prime und Ilum (2LZG)

![Links vorher, rechts jetzt: Galerie, Gletscherwand, Höhle des Frostspalt-Rings](2027-01-01-eis-und-gasstecher/eis_vorher_nachher.jpg)

**Was störte:** Der Auftraggeber nannte die Tunnel in #37 „zu einfach“ und die Bergtexturen „unscharf“. Die Formen waren danach neu, der Stoff nicht: weiche Wolken aus Rauschen, die feinste Struktur über einen Meter groß. Auf der Gletscherwand lag dazu das Relief von Fels, sie sah aus wie bemalter Putz.

**Jetzt** (`oldIce` in [glacier.ts](../../src/game/render/glacier.ts)):

1. **Lagen:** Ein Gletscher ist ein Stapel gefalteter Winter, klares blaues Eis und luftige weiße Schichten in drei Breiten.
2. **Klüfte:** Drei Scharen ebener Bruchflächen. Jede ist auf einer Seite scharf und verliert sich auf der anderen, das gibt Tiefe.
3. **Schmutzlinien** zwischen manchen Jahren, Luftblasen aus der Nähe.
4. **Schmelzmulden in drei Größen,** ihr Grund liegt dunkler als der Rand.
5. **Eisrelief statt Felsrelief** auf den Gletscherwänden ([terrainMaterial.ts](../../src/game/terrainMaterial.ts)).

Alle Kanten sind höchstens so breit wie ein Bildpunkt, deshalb bleibt das Eis aus 2 m und aus 200 m scharf. Keine neue Textur. Nachts leuchtet das Eis nur noch mit 42 % des Tageswerts, sonst wurde der Tunnel weiß.

| Ultra, 1280 x 720, Radeon Pro VII | Vorher | Jetzt |
|---|---:|---:|
| Galerie (450) | 50,8 ms | 50,5 ms |
| Gletscherwand (5106) | 49,9 ms | 50,4 ms |
| Höhle (6060) | 53,8 ms | 54,0 ms |

Gilt für beide Strecken von Ando Prime und die Eishöhlen des Prismen-Rings.

## Methan-Derby (2MX)

![Links vorher, rechts jetzt, gleiche Stelle und Blickrichtung](2027-01-01-eis-und-gasstecher/derby_vorher_nachher.jpg)

**Was störte:** Vier von acht Blicken zeigten nur Fahrbahn und grauen Himmel. Die 136 Schlammwände bestanden sichtbar aus Kästen.

**Neu, alles eigene Entwürfe zu unseren Gasstechern, modelliert in Blender** ([malastare.py](../../tools/blender/malastare.py)):

| Ort | Anzahl | Was dort geschieht |
|---|---:|---|
| Blasenherde | 12 | Gasblasen stehen an Seilen über dem Land. Eine hat sich losgerissen und hebt ihren Schlitten, eine hängt leer am Mast und wird geflickt |
| Schlammdom | 5 | Ein Berg quillt aus dem Boden. Oben brodelt der Kessel, über den zweiten Schlot ist eine Lehmhaube gestülpt, ein Steg führt hinauf |
| Salzrippe | 10 | Der Druck unter der Kruste hat zwei Platten gegeneinander geschoben, Messstangen warnen vor dem Gas |
| Trockengestelle | 9 | Frisch gegerbte Gashäute im Rahmen, eine ist gerissen, davor Bottiche mit Gerbe |

![Schlammdom mit Steg, Blasenherde, Salzrippe, Trockengestelle, Blasenherde am Damm, Salzrippe an der Bahn](2027-01-01-eis-und-gasstecher/derby_orte.jpg)

**Schlammwand und Schlammkegel sind neu:** breite Zungen über weichen Bänken, dazwischen freigelegtes Gestein, große Farbzonen statt Flickenmuster.

### Unterwegs gefunden

- **Zweimal unsichtbar gebaut.** Die Bahn liegt auf einem Damm, das Land daneben 10 bis 30 m tiefer, und am Rand stehen fünf Meter Fels. Der erste Plan stand hinter der Kante. Der zweite richtete sich nach der Landhöhe in der Mitte des Ortes, das Spiel setzt den Fuß aber nach dem tiefsten Punkt ringsum: Drei Salzrippen blieben verdeckt. Jetzt rechnen Spiel, Messskript und Modultest mit derselben Funktion (`footOf`), und jeder der 36 Orte ragt mindestens 8 m über die Bahn. [malorte.ts](../../tools/ci/malorte.ts) nennt freie Plätze.
- **Kästen in Felswänden** entstehen, wenn eine Kante im Modell schmaler ist als eine Masche des Netzes.
- **Ziegelmuster** entsteht, wenn der Stoff je Fläche von ihrer Neigung abhängt.

| Ultra, 1280 x 720, Radeon Pro VII | Vorher | Jetzt |
|---|---:|---:|
| Nach dem Start (410) | 41,3 ms | 42,9 ms |
| Damm (4300) | 69,8 ms | 69,1 ms |
| Schlammwand (5490) | 38,1 ms | 39,9 ms |

Der Bausatz der Welt ist von 8,4 auf 9,9 MB gewachsen. Verlauf, Breite, Fahrwerte und Kollision sind auf beiden Strecken unverändert.

## Geprüft und nicht geprüft

- **Pflichtprüfungen:** Tabelle CHECKS in [STATE.md](../../STATE.md). Ein neuer Modultest (`Methan-Derby: the four big places …`).
- **Gesehen:** rund 60 Standbilder bei Tag, sieben bei Nacht (nur Eis), alle auf der GPU-Sandbox in Ultra.
- **Nicht geprüft:** eine ganze Runde in Bewegung, das Derby bei Nacht und im Gewitter, Splitscreen, eine RTX 4090.
