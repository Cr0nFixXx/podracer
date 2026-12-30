# Deko, die man sieht, glatte Grate, befahrbare Lichtungen

31.12.2026, Sitzung 61, Schritte 2LR und 2OA. [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · Anlass: [Issue #48](https://github.com/Cr0nFixXx/podracer/issues/48), [Issue #33](https://github.com/Cr0nFixXx/podracer/issues/33), [Issue #39](https://github.com/Cr0nFixXx/podracer/issues/39)

## Ergebnis

![Links vorher, rechts jetzt. Oben Frostspalt-Ring bei 47 %, unten bei 86 %](2026-12-31-deko-grate-lichtungen/fels_vorher_nachher.jpg)

| Rückmeldung | Ursache | Jetzt |
|---|---|---|
| Felsen halb durchsichtig (#48, #33) | Reihen einer Wand ohne Platz zogen die Schichten der Nachbarn bis 40 m nach hinten, dazwischen standen Splitter | Die Wand sinkt zu solchen Stellen hin ab (`048928a`) |
| Beim Nachsehen gefunden: Kamm aus Zacken auf Berggraten | Jede Zelle des Geländenetzes war gleich geteilt. Lief ein Grat schräg dazu, lag zwischen je zwei Eckpunkten eine Kerbe | Steile Zellen werden entlang des Grats geteilt (`rimCell`) |
| Es fehlen Deko-Assets (#48) | Sieben Bauteile fehlten wirklich. Dazu standen viele Bauten hinter Bodenwellen von bis zu 5 m Höhe | Sieben neue Bauteile, 221 und 228 Bauten je Strecke. Wellen neben der Straße bleiben unter der Blicklinie des Fahrers |
| Weißer Schimmer vor dem Pod (#33) | Luftspiegelung aus Schritt 2K | entfernt (`048928a`) |
| Neben der Strecke fliegen (#39) | Die Grenze saß am Fahrbahnrand | Dschungelfluss-Sprint: 4,9 km Fluss und 2,9 km Lichtungen sind offen |

## Lichtungen

`River.glades` in [riverCourse.ts](../../src/game/riverCourse.ts) sind Flussläufe ohne Wasser. Track-Builder, Felswände, Gelände und Pflanzen kennen sie dadurch schon.

- Offen ist das Land dort, wo der Plan der Schlucht ein Tal, ein Becken oder Terrassen vorsieht ([cuts.ts](../../src/game/cuts.ts)), keine andere Straße nah ist und niemand wohnt. Schluchten bleiben Schluchten.
- Die Grenze läuft bis kurz vor den Felsfuß und kommt mit 17 Grad zur Straße zurück.
- Der Boden folgt der Straßenkante, eine Handbreit tiefer. Beim ersten Bau galt er auch unter der Fahrbahn und kam in geneigten Kurven mitten durch die Straße. Der Test `glades:` prüft das jetzt, `canyons` hatte es ebenfalls gemeldet.

## Offen

- Die Lichtungen gibt es bisher nur am Dschungelfluss-Sprint. Gefällt es dem Auftraggeber, folgen die übrigen Strecken.
- Auf einer RTX 4090 ist nichts davon gemessen.
