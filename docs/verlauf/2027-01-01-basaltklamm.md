# Basaltklamm, Weitsprung der Heulerschlucht, Licht in der Grube

01.01.2027, Schritte 2NX, 2LZF, 2QE und 2PE, Sitzung 64 (Agent 9D). [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · davor: [Wandenden und Rinnenfels](2027-01-01-wandenden.md).

## Ergebnis

Links vorher, rechts jetzt: Basaltklamm auf Magma-Inferno, Wand am Aschefall-Sprint, Grube am Henker-Sprint.

![Vorher und nachher](2027-01-01-basaltklamm/vorher_nachher.jpg)

| Strecke | Vorher | Jetzt |
|---|---|---|
| Magma-Inferno, Aschefall-Sprint | Lange Wände als weiche, glatte Hänge | 173 und 159 Säulenreihen aus Basalt, je 13 bis 28 m breit, in eigenen Nischen |
| Heulerschlucht-Sprint | Zwei Sprünge über 44 und 48 m | Dazu ein Weitsprung über 118 m bei 62 % der Strecke |
| Henker-Sprint | Fahrbahn in der Grube schwarz | Lampenschein auf der Bahn, einzelne Lampen bleiben tot. Mittlere Helligkeit der Fahrbahn 15,7 → 25,7 und 19,1 → 48,9 (von 255) |
| Malastare-100-Sprint, Methan-Derby | Lichtflecken unter den Tunnellampen waren gebaut, aber unsichtbar | Sichtbar |
| Hufeisenriff-Sprint | Der Riffsteg brachte nur 1,8 s | 2,3 s, der Steg ist 29 m kürzer |

![Weitsprung der Heulerschlucht, Säulenreihe auf Magma-Inferno](2027-01-01-basaltklamm/spruenge.jpg)

## Der Weitsprung

Zwei frühere Versuche scheiterten: Bei 78 % halbierte sich das Pulverschneefeld, bei 37 % verschoben sich vier Tunnel. Neu ist [spruenge.ts](../../tools/ci/spruenge.ts): Es baut die Strecke für jede Stelle der Runde und meldet, was dabei verloren geht. Bei 62,4 % bleiben alle Tunnel und alle vier Nebenwege, nur 370 m Schneebelag fallen weg.

- **Lücke 118 m:** Die Strecke fällt hinter der Rampe ab. Mit 80 m/s fliegt der Racer 108 m, mit 110 m/s 123 m. Bei 114 m wäre der Sprung geschenkt, bei 124 m unmöglich. Beides hat der Modultest `jump:` gemeldet.
- **Nebenwege:** alle vier weiter 3,5 bis 4,5 s schneller, kein Wandkontakt.
- **Ein Abwurf fehlt der Strecke weiterhin.**

## Was es kostet

Radeon Pro VII, Ultra, 1080p, neue Felsen im Wechsel an und aus, an Ort und Stelle gemessen:

| Stelle | ohne | mit |
|---|---:|---:|
| Magma-Inferno, Basaltklamm | 32,6 ms | 34,2 ms |
| Aschefall-Sprint, Wand bei 31 % | 34,4 ms | 34,5 ms |
| Malastare-100-Sprint, Wandende | 46,5 ms | 46,6 ms |

Danach schalten die Säulen schon bei 55 % der üblichen Entfernung auf die gröbere Stufe. Das spart ein Drittel der Dreiecke (12,4 → 8,1 Mio. über alle Durchgänge), aber keine messbare Bildzeit: 34,8 → 36,5 ms, weiter rund 1,7 ms. Auf einer RTX 4090 ist nichts gemessen.

## Geprüft

Pflichtlauf auf `60ef095` und mit dem Riffsteg auf `bf416f6` bestanden: 587 Modultests, alle Strecken, Netztest. Säulen und Grube bei Tag und Nacht sowie auf WebGL2 als Standbild gesehen. Den Weitsprung hat ein Gegner im Prüflauf geflogen, noch kein Mensch.

## Wie es gebaut ist

- **Säulenreihen:** `wallSpurs`, `spurNiches` und `spurRocks` in `src/game/wallEnds.ts`. Die Wand tritt dort 5,6 m zurück, die Säulen stehen bis an die Kollisionslinie. Lavafälle weichen ihnen aus (`taken` in `waterfalls.ts`).
- **Boden der Säulen ist die Fahrbahn,** nicht das Land hinter der Wand. Sonst hält das Material sie für eingegraben und überzieht sie mit Bodenfarbe.
- **Grube:** `lampLight` in `src/game/courses/oovo.ts`, keine neuen Lichtquellen. Die Dreiecke der Lichtflecken (`pools`) zeigten nach unten, die Karte zeichnete sie nie. Behoben in `poolSkin`, deshalb leuchten sie jetzt auch auf Malastare. **Helligkeit messen statt schätzen:** Zwei Versuche sahen besser aus und waren es nicht.
