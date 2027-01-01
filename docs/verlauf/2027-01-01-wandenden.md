# Felswände ohne abgeschnittene Enden

01.01.2027, Sitzungen 74 und 76. [Stand](../../STATE.md) · [Issue #48](https://github.com/Cr0nFixXx/podracer/issues/48)

## Ergebnis

Auf allen Strecken mit Felswänden sieht ein Fahrer statt 2.617 noch 82 freie Wandenden. Die offene Kante im Blick sank von 45,7 auf 0,6 km.

![Links vorher, rechts jetzt: die gemeldete Stelle auf dem Frostspalt-Ring](2027-01-01-wandenden/vorher_nachher.jpg)

| Strecke | freie Enden vorher | jetzt | Kante vorher | jetzt |
|---|---:|---:|---:|---:|
| Boonta-Kessel | 428 | 6 | 5.573 m | 66 m |
| Mos-Espa-Arena | 308 | 12 | 5.043 m | 77 m |
| Dünenpass-Sprint | 329 | 18 | 5.661 m | 112 m |
| Frostspalt-Ring | 354 | 12 | 7.216 m | 112 m |
| Heulerschlucht-Sprint | 363 | 12 | 8.242 m | 85 m |
| Dschungelfluss-Sprint | 412 | 15 | 7.346 m | 110 m |
| Kronendach-Ring | 423 | 7 | 6.646 m | 56 m |

Die beiden Kristallstrecken haben erst seit dieser Überarbeitung Wände aus dem Baukasten: 18 und 13 freie Enden. Die übrigen Strecken bauen ihre Wände anders und tauchen in der Messung nicht auf.

## Ursache

Ein Wandende tauchte nur dann in den Hang ab, wenn der näher als 30 m lag. Hohe Wände sind steiler als der Berg dahinter, oben liegt der Hang 50 bis 165 m zurück. Dort blieb die Schnittkante stehen, und man sah den halben Berg. Jetzt läuft jedes Ende als geschlossene Felsflanke bis in den Hang (`cliffFace.ts`).

## Messung

`tools/ci/enden.ts` fährt jede Strecke ab, sucht freie Kanten näher als 230 m und prüft mit Sehstrahlen, ob der Fahrer sie sieht. Verglichen sind `f91edb6` und `bdaf8c1` mit demselben Werkzeug auf der CPU-Sandbox. Die Liste nennt je Stelle eine Kamera für die Prüfseite. Bilder von der Radeon Pro VII, auf einer RTX 4090 nicht nachgesehen.
