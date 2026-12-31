# Ando Prime und Baroonda: acht neue Erzählorte an vier Strecken

31.12.2026, Schritte 2LZD, 2OE und 2OF, Sitzung 60 (Agent 9D). [Stand](../../STATE.md) · davor: [Wüste](2026-12-31-wueste-orte.md).

## Ergebnis

Acht neue Bauteile aus Blender an 24 Stellen, keines auf zwei Strecken. Alles eigene Entwürfe in den Stoffen, die es dort schon gab. Damit haben alle 17 Strecken eigene Erzählorte.

![Je Ort eine Stelle, aus der Nähe](2026-12-31-ando-baroonda-orte/orte.jpg)

| Strecke | Ort | Geschichte | Stellen | Dreiecke |
|---|---|---|---:|---:|
| Frostspalt-Ring | Wärmebad | Drei Schieferbecken übereinander, ein Kupferrohr bringt warmes Wasser aus der Tiefe. Zwei Druckkapseln als Umkleiden, Treppe zur Bahn | 2 | 39.300 |
| Frostspalt-Ring | Lawinenkeil | Ein steinerner Bug teilt jede Lawine, in seinem Schutz wohnt die Wache mit Suchlicht und Signalhorn | 3 | 37.100 |
| Heulerschlucht-Sprint | Segelmacherei | Unter Rippen aus Horn nähen sie die Segel der Schlucht, davor hängt ein neues im Spannrahmen. Ein Roboterarm auf Schienen setzt die Naht | 3 | 34.200 |
| Heulerschlucht-Sprint | Eissegler | Rennschlitten, von einer Böe umgeworfen. Aus dem Reservesegel steht ein Notzelt im Windschatten | 3 | 21.500 |
| Dschungelfluss-Sprint | Bootswerft | Ein Rumpf auf der Helling, zur Bahn hin noch offen, darüber zwei Schalendächer. Der Schwebeantrieb wartet auf dem Bock | 3 | 36.600 |
| Dschungelfluss-Sprint | Wasseruhr | Eine Rinne füllt zwölf Bronzeschalen, das Rad dreht sich. Fünf Säulen nennen den Pegel alter Fluten | 3 | 51.700 |
| Kronendach-Ring | Trommelstamm | Hohler Riese mit bespannten Aststümpfen, von hier trommeln die Harzleute Nachrichten durch den Wald, drei Schalltrichter tragen den Schlag über die Kronen | 3 | 38.400 |
| Kronendach-Ring | Pilzgarten | Zuchtstämme unter Schattengittern, die Ernte trocknet daneben, der Gärtner wohnt in einer Fruchthülle | 4 | 81.600 |

## Was geändert ist

1. **Bauteile** in [ando.py](../../tools/blender/ando.py), [baroonda.py](../../tools/blender/baroonda.py) und [canopy.py](../../tools/blender/canopy.py). Bausätze: Ando 5,4 → 6,3 MB, Baroonda 1,8 → 2,3 MB, Kronendach 2,4 → 3,0 MB. Alte Teile und Stoffe unverändert.
2. **Standorte** in `STORIES` von [ando.ts](../../src/game/courses/ando.ts), [baroonda.ts](../../src/game/courses/baroonda.ts) und [canopy.ts](../../src/game/courses/canopy.ts), am Ende jeder Strecke. Alles, was vorher dort stand, bleibt an seinem Platz.
3. **Platzsuche** als Werkzeug: [plaetze.ts](../../tools/ci/plaetze.ts) prüft Land, Fahrbahnen und vorhandene Bauten zugleich.
4. **Zwei neue Modultests:** Orte stehen frei und nur auf ihrer Strecke. Jedes Bauteil aller neun Bausätze zeigt nur auf Stoffe, die es dort gibt.

## Nachtrag 2OF: mehr Technik

Am 31.12. um 05:35 UTC schrieb der Auftraggeber in Issue #48 zur Fassung von Agent 9E, dass Holzhäuser nicht ins Setting passen. Das gilt auch für diese Orte. Holz ist auf Ando Prime ersetzt (Druckkapseln, Metalldecks, Stromspeicher, Hilfsdüsen), auf Baroonda kam Technik dazu (Schwebeantrieb, Arbeitslicht, Schalltrichter, Harzverstärker, Wachstumslicht).

## Unterwegs behoben

- **Ando Prime lud nicht mehr.** Zwei neue Teile holten sich mitten im Bau eine Funktion aus `malastare.py`. Das hängte gleichnamige Stoffe an, die Teile zeigten auf Nummern, die der Bausatz nicht hat. Der neue Stoff-Test findet das jetzt vor dem Spiel.
- **Kronendach-Bausatz:** Drei Stoffe kamen in `baroonda.py` erst nach dem letzten Bau dazu. `canopy.py` stellt sie ans Ende, sonst wären alle alten Teile verfärbt.
- **Bad und Eissegler waren nicht zu sehen.** Der Schneerand neben der Bahn ist ein eigenes Netz, bis fünf Meter hoch, das `heightAt` nicht kennt. Diese Orte haben jetzt eine eigene Anhebung (`up`), das Bad eine gemauerte Terrasse.
- **Eine Bootswerft versperrte freies Land** aus Issue #39 (Test `Dschungelfluss: the land beside the road is open`). Sie steht jetzt bei 63 % der Strecke, wo kein offenes Stück ist.

## Wie geprüft

Alle 24 Orte aus der Nähe und aus der Anfahrt angesehen (GPU-Sandbox, Ultra, WebGPU, Tag). 35 gezielte Modultests, darunter 15 zum Dschungelfluss. Pflichtlauf siehe [Stand](../../STATE.md).

## Offen

1. Die Physik kennt die Orte auf Ando Prime und am Kronendach-Ring nicht, sie stehen außerhalb der Streckengrenze. Am Dschungelfluss endet das freie Land davor.
2. Am Eissegler bei 68 % der Heulerschlucht sieht man aus der Anfahrt nur Mast und Segel.
3. Bildrate und Ladezeit sind mit den neuen Orten nicht gemessen.
