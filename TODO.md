# TODO

Offene Entwicklungsarbeit, nach Thema geordnet. Die [Messungen zu den Strecken](docs/verlauf/2026-12-23-cinder-und-doku.md) trennen reproduzierte Probleme von früheren Einzelbeobachtungen.

## Grafik-Upgrade

- [ ] **Skriptspeicher nach vielen Strecken:** steigt je neuer Strecke um rund 7 MB (39 → 68 MB nach fünf). Suchen mit `tools/harness/halter.mjs`. [Bericht](docs/verlauf/2027-01-01-speicher.md)
- [ ] **103 Schritte in vier Teilen:** Reihenfolge, Abnahme und Zeiten stehen in [PLAN.PART1.md](PLAN.PART1.md) bis [PLAN.PART4.md](PLAN.PART4.md), der Fortschritt in [STATE.md](STATE.md). Diese Liste enthält nur Arbeit außerhalb des Plans oder solche, die der Plan ausdrücklich aufgreift.


## Eingabe und Menü

- [ ] **Gamepad im Einzelrennen:** Das zuletzt aktiv benutzte Gerät statt des ersten erkannten Pads berücksichtigen. Beim Verlust des aktiven Pads pausieren, beim Abziehen eines unbenutzten Pads nicht. Die feste Zuordnung im Splitscreen und die laufende Online-Simulation erhalten. [Game.readInput](src/game/Game.ts) · [Geräteverteilung](src/game/session.ts)
- [ ] **Kamera im Splitscreen:** Die Aktion im Pausemenü einer Ansicht zuordnen oder je Spieler anbieten. Der einzige Aufruf von `cycleCamera()` dort unterscheidet die beiden Ansichten nicht. [Pausemenü](src/ui/RaceView.tsx)
- [ ] **Ergebnisnavigation:** „Hauptmenü“ führt lokal in die Rennvorbereitung. Beschriftung oder Ziel korrigieren, ohne die Rückkehr zur Online-Lobby zu ändern. [Ergebnis](src/ui/RaceView.tsx) · [Ziel](src/App.tsx)
- [ ] **Menüautomation:** Die Prüfpfade in [pui.mjs](tools/harness/pui.mjs) und [ppad.mjs](tools/harness/ppad.mjs) um die zweite Sitzwahl, Gerätetausch, Trennhinweis und die volle Ergebnisliste ergänzen.

## Gegner und Strecken

- [ ] **Höhlenabzweige:** Die Zielwahl in [aiInputs](src/game/physics.ts) für `howler:3`, `jungle:3`, `canopy:4/5` und `ashfall:4` verbessern. `entryAlt` greift nur bei `br.alt`. Erfolg ist die tatsächliche Durchfahrt, nicht allein das Erreichen der Mündung am Ende.
- [ ] **Schwächste Stellen aus der Durchsicht vom 01.01.2027** (17 Strecken, je acht Blicke in Ultra), die leeren Abschnitte am Küstenlauf und die glatten Riffwände sind erledigt (2PF, 2PG). Als Nächstes: eine neue Durchsicht aller 17 Strecken. Bögen neu erzeugen: `/root/bin/s71/rundum.sh <kürzel> "<anteile>"`.
- [ ] **Hindernistor der übrigen Welten:** Außer in der Wüste und auf Aquilaris steht überall noch dasselbe Plattentor (`buildGate` in `setPieces.ts`). Vorlage für eigene Tore: [tideGate.ts](src/game/tideGate.ts) (2PG).
- [ ] **Ruckler am Aquilaris-Küstenlauf:** 22 Shader entstehen erst während der Fahrt, das längste Bild steht rund 0,7 s (Ultra, GPU-Sandbox, 02.01.2027, im Stand davor genauso). Das Gefängnis hat keinen einzigen. Erst mit `runde.mjs aquilaris 125` nachstellen, dann mit `ruck.js` die Objekte nennen lassen und in das Aufwärmen aufnehmen ([Game.ts](src/game/Game.ts), `showEveryKind`).
- [ ] **Ungeklärt: Blech vor der Kamera.** Bei 500 am Küstenlauf ragte in einem von rund 40 Bildern eine schräge Platte ins Bild. Zweimal nachgesehen (`/root/bin/s73/nah73.js`), nie wieder da, also etwas Bewegliches. Die Flieger sind es nicht, sie halten mindestens 59 m über der Bahn.
- [ ] **Sprünge:** Für `boonta` und `dunepass` fehlen im ursprünglichen Schluchtenauftrag noch die längeren Lücken, ein Weitsprung und ein Abwurf. Beide sind freigegeben (Issue #34), deshalb nur nach Rückfrage. Ein Abwurf passt auf `howler` nicht: 36 Stellen gebaut, jede kostet einen Tunnel, Nebenweg oder Belag (`spruenge.ts howler abwurf`, 01.01.2027). [TrackDef](src/game/data.ts)

## Kollision und Darstellung

- [ ] **Hüllenaudit:** Den Vergleich mit der gemessenen Hülle um die vereinfachten Gegner-Cockpits und die ausgeschwenkten Bremsklappen erweitern. [Pod-Audit](tools/ci/pods.ts)
- [ ] **Tunnelfreigang:** Für den Messerflug dicht an der Wand eine Lösung finden, die den Bodenschutz nicht aushebelt. Rippen, Portalrahmen und das sichtbare Felsprofil gegen die analytische Schale abgrenzen. [Gewölbe und Bodenschutz](docs/regeln/physik-steuerung.md)
- [ ] **Bögen:** Die gepolsterte Bogenhöhe an der Pod-Mitte durch eine seitliche Abfrage je relevanter Hüllenecke ersetzen, falls sich dabei die tatsächlichen Bogenprofile konsistent nachbilden lassen. [Kontaktmodell](src/game/physics.ts)
- [ ] **Weitere Bauteile der Waldstrecken aus der Nähe:** Pfahlhaus, Schöpfwerk, Wasseruhr und die Teile des Kronendach-Rings haben seit 2OI den richtigen Stoff, aber noch die Formen von 2OA und 2OB. Nächste Aktion: `/root/bin/s67/teile.sh baroonda wasseruhr`, das nutzt die neuen Steine ohne weitere Änderung.
- [ ] **Fernstufe für schwere Bauteile:** Quellturm (148.000 Dreiecke) und Stufenruine (74.000) werden bis 3.200 und 1.500 m unverändert gezeichnet. Eine einfache Fassung ab etwa 250 m gehört in 4B.
- [ ] **Freies Land auf den übrigen 16 Strecken:** erst nach dem Go zu Issue #39. Stücke mit `tools/ci/seitenland.ts <strecke> liste` suchen, in `TrackDef.free` eintragen. Je Strecke eine Liste zerbrechlicher und fester Bauten wie `FRAGILE` und `BODY` in `baroonda.ts`, sonst endet das Land vor jedem Bau (`courseBlocks`).
- [ ] **Reste halber Flächen (2NZ):** Wegweiser der Mos-Espa-Arena (eine Ansicht, 0,5 % des Bildes), Blasenturm am Methan-Derby (0,1 %), Randstreifen an je einer Stelle von Hufeisenriff und Heulerschlucht. [Bericht](docs/verlauf/2027-01-01-gabelungen.md)
- [ ] **Streckennetz:** Die früher gemeldete Lücke an Deckgabelungen am aktuellen Netz eingrenzen, bei Bestätigung die Deckfläche schließen. Die Abwurfkante des Kronendach-Rings ist seit 2OB gemauert, angesehen am 01.01.2027. [Streckenmesh](src/game/trackMesh.ts)

## Mehrspieler und Betrieb

- [ ] **Stockender Host:** Die Gegner-Simulation gegen längere Renderpausen des Hosts absichern. `SnapBuffer` extrapoliert maximal 250 ms. [Netzmodell](docs/adr/0004-splitscreen-und-online.md)
- [ ] **Splitscreen:** Doppelte Zeichenarbeit pro Ansicht reduzieren. Für Kaskaden und dynamische Oberflächen ist eine getrennte Zustandsverwaltung nötig, bevor die Sperren in `Game.splitGfx` entfallen können.
- [ ] **Webbetrieb:** Für öffentliches Hosting die Bereitstellung des statischen Builds und eines TLS-gesicherten WebSocket-Endpunkts festlegen. [Relay](server/relay.mjs)
- [ ] **Baugröße:** `dist/` hat 87,3 MiB, der Host nimmt rund 119 (`npm run build` warnt ab 108). Ein Packer wie bei Agent 7E (#65) müsste zuerst das Format „2:“ lernen.
- [ ] **Ladezeit:** Seit 4CB rund halbiert, das Ziel (unter 12 s auf dem Zielrechner) ist nicht nachgemessen. Größte Posten seit 4CF: Shadertexte schreiben (7 bis 10 s auf der Sandbox), Texturen (7 bis 8 s), Strecke und Schluchten (5 bis 8 s), Racer bauen (4 s). [Bericht](docs/verlauf/2026-12-30-ladezeit.md)

## Optionen ohne Umsetzungsbeschluss

- [ ] Über eine Cup-Serie mit vier Rennen und Gesamtwertung sowie ein Zeitfahren mit gespeichertem Rundengeist entscheiden.
- [ ] Gefahren und Set-Pieces auf der Minikarte kennzeichnen. Die Pfade einschließlich Abkürzungen werden bereits gezeichnet.
- [ ] Unabhängige Buchten links und rechts statt gemeinsamer Fahrbahnbreite entwerfen. Die Auswirkung auf Boden, Schnee, Kollisionsgrenze und KI-Linie gehört zum Entwurf.
- [ ] Modellabhängige Dampf- und Ölstrahlen an Kühlern ergänzen. Vorhandener Schadensrauch ist ein eigener Effekt.
- [ ] Über Wiederverbindung, späteren Beitritt und lokale Sitzplätze im Online-Rennen entscheiden. Die Zuständigkeit für verbindliche Rennergebnisse dabei klären.