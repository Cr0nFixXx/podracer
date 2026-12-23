# 23.12.2026: Cinder CX-32 und Dokumentation

Basis `Codex_dev` bei `c19a821`. Der Einbau des Racers und die spätere Doku-Bereinigung sind zwei getrennte Schritte. [Sitzungsprotokoll mit Prüfergebnissen](2026-12-23-cinder-state.md) · [Archivregister](archiv/README.md)

## 1A: Racer übernommen

`640f9e8` portiert das Modell des ursprünglichen Betrachters als **Cinder CX-32** mit Yara Venn. Das Spiel baut den Pod über die native Geometrie auf. Er belegt Platz 26 (`cinder`, Index 25), ersetzt also weder **CODEX-01** (`codex`, Index 16) noch dessen gespeicherte Teile. Beide lokalen Spieler haben getrennte Einstellungen.

| Merkmal | Nachweis |
|---|---|
| Zwei Axialverdichter mit je 32 Schaufeln, separater violetter Werksbinder | [Geometrie](../../src/game/cinder.ts), [Werksbild](../../src/assets/lineup/cinder.webp) |
| Fünf Bruchteile | [Schadensmodell](../../src/game/podDamage.ts): zwei Stellzylinder unter 50 %, zwei Leitflossen unter 35 %, Heckkühler unter 20 % |
| Werk, Spieler auf Geometriestufe 3 | 49 Meshes, 130.272 Dreiecke, [Referenzwerte](../../tools/ci/pods-baseline.json) |
| Werk, Gegner nah auf Stufe 3 / fern | 29 Meshes und 43.628 Dreiecke / 3 Meshes und 744 Dreiecke |

Der Beleg `b7c3bba` dokumentiert die Browserproben des ersten Schritts mit WebGPU und WebGL2, Profilen, Hangar und einer Fahrt auf Oovo IV. Das sind keine neuen Hardwaremessungen aus der Doku-Sitzung.

## 2A: Aktive Doku

Die [Anleitung](../../README.md) beschreibt die Bedienung, die [Übergabe](../../HANDOFF.md) die Wiederaufnahme und die [Fachregeln](../regeln/) die relevanten Codeverträge. Die alten Kapitel, Geräteaufträge und Git-Verläufe sind im [Archiv](archiv/README.md) nachschlagbar. `TODO.md` enthält keine persönlichen Testaufträge oder erledigten Checklisten mehr. Die HTML-Dateien in `.archiv/`, die Skills und der Spielcode wurden nicht verändert.

**Korrekturen gegenüber dem alten Handbuch:** Die Simulation rotiert über alle 26 Racer. Der Routenbenchmark behält seine getrennte Referenzwahl. Die Minikarte zeichnet bereits Abkürzungen. Das Profil Hoch enthält `surfaceSim: 1`. Im Splitscreen gelten für beide Ansichten `surfaceSim: 0` und `csm: false`. Die Düsen verengen sich unter Schub. Die Sperre bei Motorschaden und die thermische Sperre haben unterschiedliche Schwellen.

## Nachmessung der Strecken

Stand `b7c3bba`, Node 20.20.2. Vier **separate** Läufe mit `TRACK=<ID> SECS=150 SEED=1234567 node tools/ci/out/sim.mjs` nach `npm run check`. Die Tabelle zählt Einfahrten und vom Simulator registrierte Ausfahrten, nicht verschiedene Fahrer. Alle vier Läufe bestanden die Simulationsgrenzen.

| Kurs | Früher offener Punkt | Einfahrten / Ausfahrten |
|---|---|---:|
| `frost` | Seitenschlucht, Pfad 2 | 7 / 7 |
| `prism` | Prismenstollen, Pfad 3 | 3 / 3 |
| `canopy` | Kronenpfad, Pfad 1 | 6 / 6 |
| `reef` | Riffkanal, Pfad 2 | 7 / 7 |
| `reef` | Lagunenröhre, Pfad 3 | 3 / 3 |

Damit sind die alten Aufträge, genau diese Läufe nachzuholen, erledigt. Die vier Einzelstarts verwenden nicht den fortlaufenden Zufallsstrom des kompletten Prüflaufs. Die Zählung beweist weder Fehlerfreiheit bei anderen Startfeldern noch eine bestimmte Gewinnchance.

**Weiter offen:** `ONLY='alts: a rival sent' DEBUG=1 npm run check:unit` ergab bei `frost:2` 80 % Resttempo und bei `magma:2` 69 % mit einem Wandkontakt. An der Hochbahn `magma:3` änderte sich die vertikale Geschwindigkeit bei der Einfahrt um 60,9 m/s. Der Test ist grün, **weil** er die drei Ausnahmen ausdrücklich erwartet. Darum stehen sie weiter im [Backlog](../../TODO.md).

**Gezielte Abzweige:** [routes.ts](../../tools/ci/routes.ts) mit Offset 0 für `howler`, `jungle`, `frost`, `magma`, `oovo`, `executioner`, `canopy`, `prism`, `crystal`, `reef`, `methane`, `malastare`, `ashfall` und `mosespa`. Der Referenzgegner verfehlte fünf Höhlenabzweige (`howler:3`, `jungle:3`, `canopy:4`, `canopy:5`, `ashfall:4`). Beide Höhlenabzweige auf `crystal` befuhr er dagegen. Für die Hochbahn und Seitenschlucht von `jungle` betrug der Gewinn 1,3 bzw. 5,2 s, für den Riffsteg 1,8 s. Das liegt außerhalb des Entwurfsziels, aber innerhalb der CI-Grenzen. [Reproduktion](../regeln/tests.md)

Die Diagnosen ändern weder Fahrphysik noch Messgrenzen. Die verbindlichen Prüfungen, der jeweils geprüfte Git-Stand und eventuelle Einschränkungen stehen im [Sitzungsprotokoll](2026-12-23-cinder-state.md).