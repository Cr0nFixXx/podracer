# TODO

Offene Entwicklungsarbeit, nach Thema geordnet. Die [Messungen zu den Strecken](docs/verlauf/2026-12-23-cinder-und-doku.md) trennen reproduzierte Probleme von früheren Einzelbeobachtungen.

## Grafik-Upgrade

- [ ] **103 Schritte in vier Teilen:** Reihenfolge, Abnahme und Zeiten stehen in [PLAN.PART1.md](PLAN.PART1.md) bis [PLAN.PART4.md](PLAN.PART4.md), der Fortschritt in [STATE.md](STATE.md). Diese Liste enthält nur Arbeit außerhalb des Plans oder solche, die der Plan ausdrücklich aufgreift.


## Eingabe und Menü

- [ ] **Gamepad im Einzelrennen:** Das zuletzt aktiv benutzte Gerät statt des ersten erkannten Pads berücksichtigen. Beim Verlust des aktiven Pads pausieren, beim Abziehen eines unbenutzten Pads nicht. Die feste Zuordnung im Splitscreen und die laufende Online-Simulation erhalten. [Game.readInput](src/game/Game.ts) · [Geräteverteilung](src/game/session.ts)
- [ ] **Kamera im Splitscreen:** Die Aktion im Pausemenü einer Ansicht zuordnen oder je Spieler anbieten. Der einzige Aufruf von `cycleCamera()` dort unterscheidet die beiden Ansichten nicht. [Pausemenü](src/ui/RaceView.tsx)
- [ ] **Ergebnisnavigation:** „Hauptmenü“ führt lokal in die Rennvorbereitung. Beschriftung oder Ziel korrigieren, ohne die Rückkehr zur Online-Lobby zu ändern. [Ergebnis](src/ui/RaceView.tsx) · [Ziel](src/App.tsx)
- [ ] **Menüautomation:** Die Prüfpfade in [pui.mjs](tools/harness/pui.mjs) und [ppad.mjs](tools/harness/ppad.mjs) um die zweite Sitzwahl, Gerätetausch, Trennhinweis und die volle Ergebnisliste ergänzen.

## Gegner und Strecken

- [ ] **Einfahrt in Nebenstrecken:** `frost:2` und `magma:2` ohne Wandkontakt und mit mindestens 85 % des Anfahrtempos durchfahren lassen. Erst dann aus `ENTRY_TODO` in den [Unit-Tests](tools/ci/unit.ts) entfernen.
- [ ] **Höhensprung an der Hochbahn:** Den Übergang `magma:3` so angleichen, dass die vertikale Geschwindigkeitsänderung bei Ein- und Ausfahrt höchstens 15 m/s pro Messschritt beträgt. Die Ausnahme `KICK_TODO` danach streichen. [Streckenbau](src/game/trackBuilder.ts)
- [ ] **Höhlenabzweige:** Die Zielwahl in [aiInputs](src/game/physics.ts) für `howler:3`, `jungle:3`, `canopy:4/5` und `ashfall:4` verbessern. `entryAlt` greift nur bei `br.alt`. Erfolg ist die tatsächliche Durchfahrt, nicht allein das Erreichen der Mündung am Ende.
- [ ] **Zeitgewinn:** Hochbahn und Seitenschlucht von `jungle` sowie den Riffsteg von `reef` näher an das Entwurfsziel von 2 bis 5 Sekunden bringen. Die strengeren Entwurfswerte nicht mit den [CI-Grenzen](docs/regeln/strecken.md) verwechseln.
- [ ] **Sprünge:** Für `boonta`, `dunepass`, `magma` und `howler` fehlen im ursprünglichen Schluchtenauftrag noch die längeren Lücken, ein Weitsprung und ein Abwurf. Streckenführung und freie Landungen zusammen planen. [TrackDef](src/game/data.ts)

## Kollision und Darstellung

- [ ] **Hüllenaudit:** Den Vergleich mit der gemessenen Hülle um die vereinfachten Gegner-Cockpits und die ausgeschwenkten Bremsklappen erweitern. [Pod-Audit](tools/ci/pods.ts)
- [ ] **Tunnelfreigang:** Für den Messerflug dicht an der Wand eine Lösung finden, die den Bodenschutz nicht aushebelt. Rippen, Portalrahmen und das sichtbare Felsprofil gegen die analytische Schale abgrenzen. [Gewölbe und Bodenschutz](docs/regeln/physik-steuerung.md)
- [ ] **Bögen:** Die gepolsterte Bogenhöhe an der Pod-Mitte durch eine seitliche Abfrage je relevanter Hüllenecke ersetzen, falls sich dabei die tatsächlichen Bogenprofile konsistent nachbilden lassen. [Kontaktmodell](src/game/physics.ts)
- [ ] **Freies Land auf den übrigen 16 Strecken:** erst nach dem Go zu Issue #39. Stücke mit `tools/ci/seitenland.ts <strecke> liste` suchen, in `TrackDef.free` eintragen, Bauten der Strecke in `courseSolids` oder `coursePlaces` prüfen.
- [ ] **Startanlagen (2SA):** Heulerschlucht-Sprint, Kronendach-Ring, Methan-Derby und Aschefall-Sprint teilen sich die Startanlage mit der anderen Strecke ihres Planeten. Eigene Entwürfe in `src/game/buildings/start.ts`.
- [ ] **Streckennetz:** Die früher gemeldete Lücke an Deckgabelungen und die gestreckte Textur an der Abwurfkante des Kronendach-Rings am aktuellen Netz eingrenzen. Bei Bestätigung die Deckfläche schließen bzw. die UVs korrigieren. [Streckenmesh](src/game/trackMesh.ts)

## Mehrspieler und Betrieb

- [ ] **Stockender Host:** Die Gegner-Simulation gegen längere Renderpausen des Hosts absichern. `SnapBuffer` extrapoliert maximal 250 ms. [Netzmodell](docs/adr/0004-splitscreen-und-online.md)
- [ ] **Splitscreen:** Doppelte Zeichenarbeit pro Ansicht reduzieren. Für Kaskaden und dynamische Oberflächen ist eine getrennte Zustandsverwaltung nötig, bevor die Sperren in `Game.splitGfx` entfallen können.
- [ ] **Webbetrieb:** Für öffentliches Hosting die Bereitstellung des statischen Builds und eines TLS-gesicherten WebSocket-Endpunkts festlegen. [Relay](server/relay.mjs)
- [ ] **Ladezeit:** Seit 4CB rund halbiert, das Ziel (unter 12 s auf dem Zielrechner) ist nicht nachgemessen. Größte Posten danach: Shadertexte schreiben (7 bis 10 s auf der Sandbox), Racer bauen (4 s), Gelände (5 s). [Bericht](docs/verlauf/2026-12-30-ladezeit.md)

## Optionen ohne Umsetzungsbeschluss

- [ ] Über eine Cup-Serie mit vier Rennen und Gesamtwertung sowie ein Zeitfahren mit gespeichertem Rundengeist entscheiden.
- [ ] Gefahren und Set-Pieces auf der Minikarte kennzeichnen. Die Pfade einschließlich Abkürzungen werden bereits gezeichnet.
- [ ] Unabhängige Buchten links und rechts statt gemeinsamer Fahrbahnbreite entwerfen. Die Auswirkung auf Boden, Schnee, Kollisionsgrenze und KI-Linie gehört zum Entwurf.
- [ ] Modellabhängige Dampf- und Ölstrahlen an Kühlern ergänzen. Vorhandener Schadensrauch ist ein eigener Effekt.
- [ ] Über Wiederverbindung, späteren Beitritt und lokale Sitzplätze im Online-Rennen entscheiden. Die Zuständigkeit für verbindliche Rennergebnisse dabei klären.