# Gefängnisstation düster und offen, Quarzsäulen am Prismen-Ring

01.01.2027, Schritte 2QG und 2RD, Sitzung 71 (Agent 9D). [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · Anlass für 2QG: Issue #67, „Das sieht noch zu freundlich aus. mehr düstere atmosphere. Die Strukturen sind zu tunnelhaft.“

## Station (2QG)

![Links vorher, rechts jetzt: Zellentrakt, Umwälzwerk, Luftwerk, Einfahrt](2027-01-01-station-duester/station_vorher_nachher.jpg)

| Rückmeldung | Was sich geändert hat |
|---|---|
| zu tunnelhaft | Das Gewölbe ist über 64 % der Hallenlänge verschwunden. Dort liegt ein Rost aus geraden Trägern, darüber steigt ein Schacht auf, mehr als doppelt so hoch wie bisher, mit drei weiteren Galerien voller Zellen. Pfeiler stehen dort, wo vorher Bögen standen |
| zu tunnelhaft | Niedrige Abschnitte wechseln mit Schächten, in jeder Hallenart in einem eigenen Takt |
| zu freundlich | Lampen auf ein Viertel, dunkler Stahl statt heller Platten, Lichtflecken nur noch an jedem dritten Joch |
| düsterer | Rote Warnlichter an den Pfeilern und pulsierend auf der Bahn, Zellen hängen an Ketten im Schacht, durch schmale Dachschlitze fallen einzelne Lichtkegel |

![Blick in den Schacht, rechts der Wechsel von niedrig zu hoch](2027-01-01-station-duester/schacht.jpg)

**Alles eigener Entwurf** zu unserem Block 07. Verlauf, Breite, Fahrwerte und Kollision sind unverändert: Der Rost liegt genau auf der festen Decke (`td.overheads`), man prallt also gegen das, was man sieht. Kein Schacht steht dort, wo eine andere Bahn kreuzt (`shaftsOf` in [stationHalls.ts](../../src/game/stationHalls.ts)).

| Ultra, 1280 x 720, Radeon Pro VII | Vorher | Jetzt |
|---|---:|---:|
| Zellentrakt (1290) | 37,3 ms | 32,2 ms |
| Umwälzwerk (2950) | 43,0 ms | 40,0 ms |
| Luftwerk (8150) | 39,4 ms | 35,1 ms |
| Einfahrt (5887) | 30,4 ms | 29,5 ms |

**Noch offen:** Die vier gebauten Gänge und die Schwerelosigkeitsröhren zwischen den Hallen sind dunkler, aber weiter Röhren. Auf der Bahn liegt an offenen Schotten noch helles Sonnenlicht.

## Quarzsäulen am Prismen-Ring (2RD)

![Links vorher, rechts jetzt](2027-01-01-station-duester/saeulen_vorher_nachher.jpg)

Die Säulen waren glatte, gleich breite Sechsecke und sahen aus der Ferne wie Rohbauten aus. Jetzt haben sie fünf bis sieben ungleiche Seiten mit gebrochenen Ecken, versetzte Querfugen mit Schnee, schräg abgebrochene Köpfe und stehen dicht wie Orgelpfeifen, davor liegen gestürzte Stücke. Gilt für Säulenwand, Quarznadel und Splitter am Rand ([ilum.py](../../tools/blender/ilum.py)). Bildzeit 44,2 → 42,6 ms und 46,4 → 44,7 ms.

## Geprüft und nicht geprüft

- **Pflichtprüfungen:** Tabelle CHECKS in [STATE.md](../../STATE.md). Ein neuer Modultest (`Oovo IV: most of a hall is a shaft …`).
- **Gesehen:** 16 Standbilder der Station und 6 des Prismen-Rings, alle bei Tag in Ultra.
- **Nicht geprüft:** eine ganze Runde in Bewegung, Splitscreen, Sturm, eine RTX 4090. Geflogen ist sie noch kein Mensch.
