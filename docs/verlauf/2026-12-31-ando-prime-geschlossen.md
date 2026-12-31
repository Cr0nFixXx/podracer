# Ando Prime: geschlossener Fels, Druckmodule statt Holz

31.12.2026, Sitzungen 66 bis 70, Schritt 2LR. [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · Anlass: [Issue #48](https://github.com/Cr0nFixXx/podracer/issues/48), Kommentar vom 31.12.2026

**Das Urteil des Auftraggebers steht aus.**

## Ergebnis

![Links vorher, rechts jetzt, dieselben Stellen. Oben Frostspalt-Ring, unten Heulerschlucht-Sprint. Radeon Pro VII, Ultra](2026-12-31-ando-prime-geschlossen/vorher_nachher.jpg)

| Rückmeldung | Ursache | Jetzt |
|---|---|---|
| Fels noch immer fehlerhaft und teils durchsichtig | Fels wird nur von vorn gezeichnet. In den Höhlen schnitten sich Nebengang und große Halle gegenseitig frei, übrig blieb papierdünner, zerrissener Fels auf 130 m | Zwischen beiden steht eine geschlossene Wand mit Pfeilern an den Enden. An den Ausfahrten ist der Hallenfels von beiden Seiten gezeichnet |
| Holzhäuser passen nicht ins Sci-Fi-Setting | Kloster, Tore, Brücken und Galerien waren aus Balken und Kalkputz | Eigene Druckmodule: Rümpfe, Trommeltürme, Träger, Schalenplatten mit Reif in den Fugen |

![Druckmodule statt Holz: Tore am Frostspalt-Ring, Start und Turm der Heulerschlucht](2026-12-31-ando-prime-geschlossen/module.jpg)

## Gemessen statt geschätzt

`tools/harness/loch.ts` fährt jede Strecke mit allen Nebenwegen ab und zählt, wie viel des Bildes die **Rückseite** von etwas Festem zeigt. Genau das sieht man als durchsichtigen Fels.

| Anteil des Bildes mit offenem Fels | 31.12., 14:29 Uhr | jetzt |
|---|---:|---:|
| Frostspalt-Ring, Mittel | 2,43 % | 0,018 % |
| Heulerschlucht-Sprint, Mittel | 2,72 % | 0,011 % |
| schlechteste Stelle, Frostspalt-Ring | 94,8 % | 0,8 % |
| schlechteste Stelle, Heulerschlucht-Sprint | 90,6 % | 0,3 % |

Kein einziger Blick zeigt mehr als 1 % offenen Fels, am Nachmittag waren es 29 und 34. Das Werkzeug ist zwischen beiden Messungen unverändert. Jetzt sind es 405 und 354 Blicke statt 306 und 255.

## Wie die Wand entsteht

[caveWall.ts](../../src/game/caveWall.ts) teilt den Raum zwischen den beiden Straßen auf. In der Mitte steht eine Wand, der Gang bleibt auf seiner Seite, der Fels der Halle auf der anderen. Geschnitten wird dort nichts mehr. Offen ist sie nur, wo ein Racer wirklich durchkommt: an Gabelung und Einmündung.

An den äußeren Enden laufen beide Wände ineinander. Dort steht bis zu einer festen Stelle nur der Fels der Halle, ab da nur die Wand des Gangs, ein Pfeiler verdeckt den Übergang.

## Offen

- Bilder und Messung stammen von der Radeon Pro VII. Auf einer RTX 4090 ist nichts davon nachgesehen.
- Gemessen ist bei Tag und Standardwetter, nicht im Schneesturm.
