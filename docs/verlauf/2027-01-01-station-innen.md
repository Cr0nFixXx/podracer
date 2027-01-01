# Oovo-IV-Gefängnis: die Strecke führt durch die Station

01.01.2027, Schritt 2QF, Sitzung 70 (Agent 9D). [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · Anlass: Rückmeldung des Auftraggebers in Issue #60 zur Fassung von Agent 9E, sie galt für diese Fassung genauso: „Ein Großteil der Strecke soll durch die futuristische Gefängnisstation laufen.“

## Ergebnis

![Je Paar links vorher, rechts jetzt, gleiche Stelle und Blickrichtung](2027-01-01-station-innen/vorher_nachher.jpg)

| Anteil der Runde | Vorher | Jetzt |
|---|---:|---:|
| In der Station (Hallen, Gänge, Schwerelosigkeitsröhren, Zellenhof) | rund 25 % | **66,9 %** |
| Davon in Fels geschnittene Stollen | 8,6 % | 0 % |

Draußen ist man nur noch an Start und Ziel, Sprüngen, Kreuzungen, Gabelungen und einer engen Kehre. In Fels bleibt allein die Erzkaverne.

**Alles eigene Entwürfe.** Die Hallen folgen dem vorhandenen Verlauf dieser Strecke, nachgebaut ist keine bekannte Strecke.

## Was man sieht

| Halle | Was dort geschieht | Licht |
|---|---|---|
| Zellentrakt | fünf Reihen sechseckiger Kapseln, zwei Laufgänge, verglaste Kanzel der Wachen mit Scheinwerfern | warm |
| Kapselhafen | sechseckige Schotte, an denen Kapseln andocken, einige offen mit Blick auf den Mond, rote Warnlichter, Kapseln fahren am Kran | kühl |
| Luftwerk | Säulen mit Algen, von denen der Block atmet | hell, leicht grün |
| Umwälzwerk | Hauptleitungen, Verdichter, Ventile | bernstein |

Dazu Schotte mit der Blocknummer an jedem Hallenende, Oberlichter zum Sternenhimmel, Leitungen unter dem Dach und eine Außenhülle mit Rippen, Fensterbändern und Kühlfächern. Die vier Felsstollen sind jetzt Gänge mit sechseckigen Platten.

![Kehre mit Ausblick, Luftwerk, Kapselhafen, Halle von außen, Dach, Einfahrt](2027-01-01-station-innen/orte.jpg)

![Die neuen Bauteile, die Kranbahn kam danach dazu](2027-01-01-station-innen/teile.jpg)

## Wie es gebaut ist

1. **Plan:** `TrackDef.halls` nennt Rundenanteil und Art. [stationHalls.ts](../../src/game/stationHalls.ts) schneidet selbst auf, wo die Bahn springt, abzweigt, zu eng biegt oder ein anderer Weg durch den Raum läuft. Ergebnis: 27 Hallen, 7.280 m.
2. **Wände:** Module von 16 m aus Blender ([oovo.py](../../tools/blender/oovo.py)). Ihre Matrix biegt sie an die Bahn, ein Bogen verdeckt jede Fuge. Dach, Boden und Außenhülle entstehen an denselben Stationen.
3. **Boden:** In Hallen liegt Deck statt Mondstaub, Felsrand und Staubwehen entfallen. **Verlauf, Breite und Fahrwerte sind unverändert**, nur der Untergrund hat dort jetzt die Haftung des Decks.
4. **Licht:** Die Sonne erreicht die Hallen nur durch offene Schotte und Oberlichter. Die Lampen stecken im Stoff der Wände, dazu Lichtflecken auf der Bahn.
5. **Decke:** fest, 27,6 m über dem Wandfuß.
6. **Innenraum:** `Sample.hall` markiert die Hallen. Das Spiel gibt dort Hall wie im Tunnel, Staub und Regen bleiben draußen (`underRoof` in [trackBuilder.ts](../../src/game/trackBuilder.ts)).

## Bildzeit

Ultra, 1280 x 720, Radeon Pro VII, beide Stände nacheinander, Median aus 38 Bildern. Gemessen vor den fahrenden Kränen und Warnlichtern:

| Stelle | Vorher | Jetzt |
|---|---:|---:|
| Zellentrakt (1290) | 56,5 ms | **39,6 ms** |
| Umwälzwerk (2950) | 43,0 ms | 42,8 ms |
| Kapselhafen (3200) | 44,3 ms | 41,6 ms |
| Luftwerk (8150) | 40,1 ms | 41,8 ms |
| Gang (240) | 37,3 ms | 33,5 ms |
| Zellentrakt (6690) | 51,3 ms | **32,2 ms** |

Die Hallen verdecken die Landschaft dahinter.

## Unterwegs gefunden

- **Nebenweg 4 lief bei 5270 durch das Dach einer Halle.** Ein neuer Modultest hat es gemeldet, die Planung prüft jetzt alle Wege.
- **Gestauchte Wände:** In der engsten Kehre wären Module auf 18 % geschrumpft. Dort endet die Halle.
- **Dach durchstoßen:** Der Fuß der Kühlfächer hing in die Halle. Sie stehen jetzt nach ihrer echten Unterkante.
- **Weniger Bauten draußen:** Von 24 Zellentürmen stehen noch 9, für mehr ist kein Platz. Die Mindestzahlen im Test sind angepasst.

## Geprüft und nicht geprüft

- **Pflichtprüfungen:** Tabelle CHECKS in [STATE.md](../../STATE.md). Drei neue Modultests (`Oovo IV: … (2QF)`).
- **Gesehen:** rund 40 Standbilder bei Tag, drei mit der Einstellung Nacht und Sturm, alle auf der GPU-Sandbox in Ultra.
- **Eine ganze Runde im fertigen Spiel** mit Autopilot (`runde.mjs`, Ultra, 1280 x 720, Radeon Pro VII): 113,3 s, keine Meldung, kein Shader während der Fahrt gebaut, längstes Bild 100 ms, im Mittel 29 Bilder/s. Gleichzeitig liefen die Pflichtprüfungen, allein ist es schneller.
- **Splitscreen** im Umwälzwerk (Hoch, 1280 x 720): 60,5 ms je Bild, kein Shader neu gebaut.
- **Noch kein Mensch** ist die Strecke geflogen. Urteil des Auftraggebers: Issue #67.
- **Nicht geprüft:** eine RTX 4090, der Klang in den Hallen mit dem Ohr.
- Der **Henker-Sprint** ist unverändert. Er führt durch den Tagebau.
