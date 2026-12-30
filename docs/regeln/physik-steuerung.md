# Flugphysik, KI und Eingaben

Stand 23.12.2026. [Simulation](../../src/game/physics.ts) · [Rennablauf](../../src/game/Game.ts) · [Streckenbau](strecken.md) · [ältere Messreihen](../verlauf/archiv/handbuch/regeln/physik-steuerung.md)

## Ein Zeitschritt für das Feld

`Game` akkumuliert Zeit und integriert lokale Pods mit `h = 1/120 s`. Eingaben, Kollisionen und die gemeinsame Welt nicht ein zweites Mal für eine weitere Kamera ausführen. Den Fahrzustand von rein optischer Artikulation trennen. Die Lastverteilung aus `driveLoad.ts` steuert Darstellung und Ton, nicht die Kollisionshülle.

`podCollision()` liefert die Kreise für seitliche Kontakte. `podEnvelope()` beschreibt den Abstand zum Boden sowie die separat gemessene Hülle für Decken. Die Hülle gilt unabhängig vom gerade montierten Satz. Der Pod dreht um `bodyZ`, nicht um die Mitte der Kollisionskreise. [Modellprüfung](pods.md)

## Boden, Gewölbe und Sprünge

1. Den Boden unter den einzelnen Enden, Motorseiten und dem Cockpit abtasten. `roadSurfaceAt` berücksichtigt Wölbung und Rand. Ein gemeinsames Maximum vorn und hinten hebt den Pod an Steigungen falsch an. `HOVER` ist die nominelle Schwebehöhe von 2,85 m, nicht die Unterkante des Sichtmodells.
2. Beim Portaleintritt `upper` einmal aus der lokalen Öffnung und der seitlichen Position bestimmen. Auf dem Deck die Deckhöhe als Boden verwenden. Eine Unterwasserröhre (`tun === 2`) hat keinen solchen Deckwechsel. Einen von außen über das Dach fliegenden Pod nicht durch die Decke drücken.
3. Am Ende von `stepPod` die tatsächliche Pose einschließlich Rollen, Nicken, Motorfederung und Cockpitschwingung durch `hullWorld` abbilden. `vaultOver` wertet die Schale über den jeweiligen Eckpunkten aus. Nur im Flug unter einem Dach, ohne Lücke und unterhalb des Decks nach unten korrigieren, maximal `45 * dt` Meter. Auf den Repulsoren hat der Bodenschutz Vorrang.
4. Bei Überkopfbauten nur Ecken unter dem Bauwerk für Ober- und Unterkante verwenden. Bei Bögen folgt die seitliche Höhe derzeit der gepolsterten Ellipse an der Pod-Mitte. Nach der Korrektur die Pose nicht aus einem veralteten Punktsatz lesen.
5. Rampen geben Geschwindigkeit mit, der Flug hängt von Tempo und Fluglage ab. Die Klippenregel gilt an der Gegenseite weiter Lücken, nicht bei jedem Abwurf. Eine normale Landung ist kein Absturz. In Zero-G führt eine Feder zur Röhrenachse. Kollisionsort und KI-Vorhalt für wandernde Asteroiden aus derselben Rennzeit berechnen.

## Neben der Strecke (30.12.2026, 2OD)

- **Zwei Sichten auf dieselbe Strecke:** Menschen fliegen in `Game.open` (`openView`), Gegner in `Game.td`. Beide haben dieselben Stützstellen, nur Wände, Boden und Hindernisse neben der Piste unterscheiden sich. `aiInputs` nie die offene Sicht geben, sonst weichen Gegner ins Land aus.
- `frameAt` liefert neben der Fahrbahn die Höhe des Landes, sobald der Weg eine `apron` hat. Nach jedem Schritt folgt für Menschen `guide`: Es lenkt vor dem Ende des Landes zurück und bremst.
- Was der Racer unter sich hat (Gischt, Ton, Wellen, HUD), kommt aus `groundUnder(this.open, p)`, nicht aus `samples[p.idx]`.

## Fahrzustände

| Zustand | Vertrag |
|---|---|
| Untergrund | `surfaceOf` für Spieler und Gegner verwenden. Haftung, Tempo und Wärmeeinfluss sind unabhängig von der Grafikstufe. Das gepflügte Profil des `SnowField` ist fahrwirksam, flache Spuren auf Sand und Mondstaub nicht. |
| Slide | Luftbremse, ausreichendes Vorwärtstempo, Lenkeinschlag über 0,2 im Betrag und Bodenkontakt. `slideK` glättet die Reaktion. Für den Schub beim Lösen müssen Dauer, Gas und Bodenkontakt stimmen. |
| Boost | Das Ventil `boosting` benötigt mehr als halben Schub und über 35 m/s Vorwärtsgeschwindigkeit. `boostSpool` beschreibt den verzögerten Druck. Reparatur, Überhitzung und Motordefekt sperren den Boost. |
| Hitze | Oberfläche und Klima multiplizieren die Heizrate und wirken umgekehrt auf die Kühlung. Am Limit kostet der Overdrive Zustand. Die Reserve läuft auf dem Lavasee dreimal so schnell ab. Die thermische Sperre fällt erst unter 55 % Hitze. |
| Schaden | [failure.ts](../../src/game/failure.ts): Unter 74 % beginnt der Rauch. Unter 20 % einer Bank verriegelt der Boost, erst ab 35 % auf **beiden** Seiten wird er wieder freigegeben. Nicht mit dem Verlust von Bruchteilen verwechseln. |
| Reset | `manualReset` und `tickRespawn` steuern Wartezeit und erneute Freigabe. Nach 0,8 s zurück an die letzte sichere Stelle. Hitze, Zustand und verlorene Teile erhalten. Nur der normale Respawn nach Ausfall stellt Bruchteile wieder her. |

Bei Kontakt die Normalgeschwindigkeit auflösen. Beide Partner dürfen nicht pauschal denselben Schaden erhalten: Beim eindeutigen Rammen trägt der Getroffene den größeren Anteil. Unverwundbarkeit, Abklingzeit, Panzerzone und betroffene Bank beachten. Das Ereignis für die Anzeige eines getroffenen Gegners nicht doppelt melden.

## Gegner und Abzweige

`aiInputs` wählt die Linie. `takesBranch` trifft die Entscheidung einmal reproduzierbar pro Nebenstrecke und Runde. Bei einer Abkürzung oder einem Höhlenabzweig gilt dagegen `takeShortcut`. `ai.route` überschreibt die Wahl für isolierte Routenmessungen. Das ist kein Beleg dafür, dass ein freies Feld dieselbe Route nimmt.

Das Vorhalteziel `entryAlt` gilt für `br.alt`, nicht automatisch für `isCave`. Eine verfehlte Mündung ist kein langsamer Durchlauf. Zeitvergleich nur bei tatsächlicher Durchfahrt. Ausnahmen für Einfahrten und Höhensprünge stehen in [unit.ts](../../tools/ci/unit.ts), die offenen Fälle in [TODO](../../TODO.md). Startspur und Untertauchverhalten nicht zusammen mit der Abzweigwahl ändern.

## Eingabe und Kameras

- [keymap.ts](../../src/game/keymap.ts) hält Aktionen, Vorlagen, gesperrte Tasten und Pad-Belegungen. Eine neue Aktion darf beim Laden keine alte Belegung übernehmen. Freie Zuordnung von Menüs und Fahrbefehlen unterscheiden. Analoge Achsen und Trigger nicht in reine Schalter verwandeln.
- Je lokaler Ansicht nur deren Tastatur oder zugewiesenes Pad auswerten. Im Einzelrennen wird das erste gefundene Pad verwendet. Im Splitscreen ist `Gamepad.index` fest; ein verlorenes zugewiesenes Pad löst eine Pause aus. Start auf der Druckflanke auswerten. Beim Rückwärtsfahren dem Heck entsprechend lenken.
- `rear` ist ein Haltebefehl, kein neuer Index in `CAMERA_NAMES`. Nur die eigene Ansicht übersteuern. Beim Loslassen, Fokusverlust, Pausieren oder Ausfall zurückkehren. Bei aktiver Rücksicht nicht weiterschalten. `clampChase` und `cameraShelter` prüfen die Kameraposition, nicht nur den Pilotensitz.

## Fremde Pods

Der Host rechnet seinen Pod und die Gegner. Ein Gast rechnet nur seinen eigenen Pod. `remote` weder lokal integrieren noch beschädigen, versetzen oder als lokalen Zieleinlauf melden. Beim Kontakt nur den jeweils lokalen Partner verändern. Empfangene Zustände steuern die Darstellung, auch bei Sprüngen oder Ausfällen. Die lokale Boostdruckkurve aus dem übertragenen Ventil ableiten.

[protocol.ts](../../src/net/protocol.ts) legt 30 Zustandsmeldungen pro Sekunde, 100 ms Interpolationsverzug und maximal 250 ms Extrapolation fest. Sprünge über 40 m nicht überblenden. Die Rennuhr wird über das Relay abgeglichen. Online läuft das Rennen auch im Pausemenü weiter. [ADR 0004](../adr/0004-splitscreen-und-online.md)