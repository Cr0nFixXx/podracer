# Übergabe

**Zuerst [STATE.md](STATE.md) lesen, dann den aktuellen Schritt im Plan öffnen.** Dort stehen der geprüfte Commit, der offene Schritt und die nächste Aktion.

## Aktueller Auftrag

Grafik, Strecken, Pods und HUD werden in 103 Schritten erneuert.

| Teil | Stand |
|---|---|
| 1 Grafikengine | abgenommen |
| 2 Strecken | alle 17 neu gebaut, [Abnahme 2S](docs/verlauf/2026-12-30-abnahme-teil2.md), Nacharbeit nach Rückmeldungen |
| 3 Pods | zwei andere Agenten, siehe unten |
| 4 Optimierung und HUD | begonnen: 4A bis 4E, dazu 4FA (Splitscreen) |

**Das Urteil des Auftraggebers fehlt zu:**

1. **Issue #39:** freies Land neben dem Dschungelfluss-Sprint (2OH). Bei „Go“ bekommen die übrigen 16 Strecken dasselbe.
2. **Issue #43:** elf neu gebaute Strecken. Zu Mustafar kam am 02.01.2027 „viel mehr düster und bedrohlich“, umgesetzt in 2NZB.

**Beantwortet:** Issue #67 (Gefängnisstrecke) am 02.01.2027 mit „geht in die richtige Richtung, weiter“. Stellschrauben, falls noch etwas kommt: `LAMP`, `SHAFTS` in `stationHalls.ts`, `CLEAR`, `BLOCK`, `niche` in `cellWard.ts`.

**Zuletzt (Sitzung 74):** Mustafar liegt unter einer Decke aus Rauch, mit Aschesäulen, Blitzen im Rauch und dunklem Tuff (2NZB), [Bericht](docs/verlauf/2027-01-02-mustafar-duester.md). Stellschrauben: `UNDER_SMOKE` und `ASH_SPARKS` in `environment.ts`, `DECK` und `GLOW` in `smokeDeck.ts`. Dazu stockt der Aquilaris-Küstenlauf am See nicht mehr (4CK), [Bericht](docs/verlauf/2027-01-02-ruckler-kuestenlauf.md).

**Davor (Sitzung 73):** Fünf große Orte an 32 Stellen füllen die leeren Abschnitte beider Aquilaris-Strecken (2PF), dazu eigene Hindernistore, gebankter Riffkalk statt glatter Blöcke (2PG) und Schluchtwände in Gesteinsbänken (2PH), [Bericht](docs/verlauf/2027-01-02-aquilaris-grosse-orte.md). Die ganze Runde im Gefängnis ist belegt: 113,3 s ohne Meldung, das Zeitlimit des Werkzeugs war zu kurz.

**Davor (Sitzung 72):** Die Röhren und Gänge zwischen den Hallen des Gefängnisses sind weg: Zellenschlucht und Gittergalerien (2QH), [Bericht](docs/verlauf/2027-01-02-zellenschlucht.md). Dazu Kühlstollen und Vulkane auf Mustafar (2NZA) und ein Testläufer, der auf asynchrone Tests wartet, [Bericht](docs/verlauf/2027-01-02-kuehlstollen-vulkane.md).

**Sitzung 71:** Rückmeldung aus #67 umgesetzt: Die Hallen des Gefängnisses sind dunkel und öffnen sich nach oben in Zellenschächte (2QG), dazu Quarzsäulen am Prismen-Ring (2RD), [Bericht](docs/verlauf/2027-01-01-station-duester.md). Davor alle 17 Strecken durchgesehen und die zwei schwächsten Stellen behoben: Gletschereis mit Lagen und Klüften (2LZG), Methan-Derby mit 36 großen Orten und neuen Schlammwänden (2MX), [Bericht](docs/verlauf/2027-01-01-eis-und-gasstecher.md). Die nächsten Schwachstellen stehen nach Rang in [TODO.md](TODO.md).

**Davor (Sitzung 70):** Das Oovo-IV-Gefängnis führt zu zwei Dritteln durch die Station statt daran vorbei (2QF, Rückmeldung in #60), [Bericht](docs/verlauf/2027-01-01-station-innen.md).

**Davor (Sitzung 69):** Ein beendetes Rennen wird losgelassen, im Menü 214 statt 585 MB (4D), [Bericht](docs/verlauf/2027-01-01-speicher.md). Die dynamische Auflösung beweist ihren Gewinn im direkten Wechsel und ist Standard (4E), [Bericht](docs/verlauf/2027-01-01-dynamische-aufloesung.md).

**Sitzung 68:** Gabelungen auf Naturboden haben eine Unterseite (2NZ), `npm run build` schreibt kleine Dateien für den Host (4CJ), [Bericht](docs/verlauf/2027-01-01-gabelungen.md). **Sitzung 67:** Holz, Kalkstein, Moos und Pilze der beiden Waldstrecken aus der Nähe (2OI), [Bericht](docs/verlauf/2027-01-01-nahblick-wald.md).

**Davor (Sitzung 66):** halbe und schwebende Berge auf allen 17 Strecken gesucht und behoben (2NY), [Bericht](docs/verlauf/2027-01-01-halbe-berge.md). Nur noch WebGPU und ein Splitscreen ohne Shader-Neubau (4CH, 4FA), [Bericht](docs/verlauf/2027-01-01-nur-webgpu.md).

**Als Nächstes:** Issues lesen, sie gehen vor. Dann eine neue Durchsicht aller 17 Strecken und die Schwachstellen aus [TODO.md](TODO.md) (Auftraggeber: erst einmal nur die Strecken). Danach 4F (Splitscreen und Online) oder 4G (Fahrdaten) in [PLAN.PART4.md](PLAN.PART4.md). Alle früheren Berichte stehen im [Verlauf](docs/verlauf/README.md).

| Datei | Inhalt |
|---|---|
| [PLAN.PART1.md](PLAN.PART1.md) | Grafikengine, Schritte 1A bis 1P |
| [PLAN.PART2.md](PLAN.PART2.md) | Zehn Systeme und 17 Strecken, Schritte 2A bis 2S |
| [PLAN.PART3.md](PLAN.PART3.md) | 26 Racer, Schaden, Cockpits, Fahrer, Schritte 3A bis 3O. **Macht ein zweiter Agent**, siehe unten |
| [PLAN.PART4.md](PLAN.PART4.md) | Optimierung und HUD, Schritte 4A bis 4K |
| [PLAN.WORLDS.md](PLAN.WORLDS.md) | Verbindliche Vorgaben je Planet |
| [reference/pod-demo](reference/pod-demo/README.md) | Demo-Racer als Messlatte: Quelltext, sieben Bilder, Textur-Skript |

Die alten Gestaltungsvorgaben in [DESIGN.md](DESIGN.md) sind für diesen Auftrag aufgehoben und werden in Schritt 1P neu gefasst. Weiter gilt: kein Filmkorn, kein dominanter Bloom, Strecke bei Renntempo lesbar.

## Zweiter Agent an Teil 3

Seit 26.12.2026 bauen zwei weitere Agenten **gleichzeitig** je eine Fassung der Pods (A/B-Vergleich): `arena-dev-Part3-A_CLAUDE_E3` und `arena-dev-Part3-B_CLAUDE_7E`. **Für Agent 9D entfällt jede Rücksprache mit ihnen** (Auftraggeber, 28.12.2026). Regeln, Schnittstellen und Zusammenführung stehen in [PART3.AGENT.HANDOFF.md](PART3.AGENT.HANDOFF.md).

- **Hier nicht anfassen:** alle Pod-Dateien, `physics.ts`, `lights.ts`, `raceLights.ts`, `showroom.ts`, `render/coat.ts`, `forge/`, `PLAN.PART3.md`, `STATE.PART3.md`.
- **Vor jedem Commit:** `node tools/ci/bereiche.mjs teil2` (Exit 1 bei einer fremden Datei).
- **In `Game.ts` und anderen geteilten Dateien** nur Aufrufe ergänzen, nichts umstellen.
- Er merged Teil 2 regelmäßig in seinen Branch, nie umgekehrt. Bitten von ihm stehen in seiner `STATE.PART3.md`.

## Git-Stand

| Rolle | Stand |
|---|---|
| Repository | `origin` = `https://github.com/Cr0nFixXx/podracer.git` |
| Ausgangspunkt | `Claude_proto` bei `84508b66b61d7de0e613df77f262a3f314a51464` |
| Sitzungsbranch | `arena-dev-Part2-A_CLAUDE_9D` (hieß bis 28.12.2026 `arena-dev-Part2-B_CLAUDE_9D`) |
| Andere Läufe | `01a29e8a-c14a-77e2-90fe-cdb958cdd2f5_Claude_01` (Planung), `…_Claude_10`, `…_Claude_f8` und `…_Claude_e9` (1A bis 1E) sowie `…_Claude_1e` (1D bis 1N), alle bereits in `Claude_proto`, `…_Claude_15` und `…_Claude_4d` (eigene Läufe zur selben Aufgabe). Nicht vermischen, nicht überschreiben. |

Nur der Sitzungsbranch ist für Pushes freigegeben (`Claude_part3_base` wurde am 26.12.2026 auf Wunsch des Auftraggebers einmalig angelegt). Kein PR, kein Merge ohne neue Freigabe. Zugangsdaten nie in Dateien, Commits oder Git-Konfiguration ablegen. Die Hinweise auf `dev` und 13 Strecken im benutzergepflegten `CLAUDE.md` beschreiben nicht diesen Auftrag. [Git und Wiederaufnahme](docs/regeln/git-sandbox.md)

## Was erhalten bleiben muss

- **Alle Streckennamen** (Entscheidung des Auftraggebers, 25.12.2026).
- **Keine Vegetation auf Tatooine und Mustafar** (Vorgabe des Auftraggebers, 26.12.2026). Ein Modultest wacht darüber.
- Streckenverlauf, Kollisionsformen, Fahrwerte, IDs und Reihenfolgen. Vergleichswerte stehen in [Teil 2](PLAN.PART2.md).
- 26 Racer, 17 Strecken auf acht Planeten, neun Grafikthemen. **Cinder CX-32** (`cinder`) und **CODEX-01** (`codex`) sind getrennte Racer.
- **Nur WebGPU, kein WebGL2** (Entscheidung des Auftraggebers, 01.01.2027, [0005](docs/adr/0005-nur-webgpu.md)). Höchstens zehn KI-Gegner, zwei lokale oder vier Online-Spieler.
- Für die Entwicklung `npm ci` und [die Prüfreihenfolge](docs/regeln/tests.md) verwenden. `npm run save` bleibt aus.

## Arbeiten in der Sandbox

1. Vor jedem langen Renderlauf committen und pushen. Am 24.12. fiel die Sandbox bei Testbildern wegen Speichermangel aus.
2. Nie zwei Renderläufe gleichzeitig starten (2 GB RAM, keine Grafikkarte). **Kein Einzeldatei-Bau mehr** (Issue #42): `npm run build` schreibt viele kleine Dateien nach `dist/`, `npm run build:web` dieselben nach `build/`. Das geht dem Hinweis auf eine Einzeldatei in `CLAUDE.md` vor.
3. Nach einem Neustart kann `.git` fehlen. Dann flach klonen (`--depth 5`), nur den Ordner `.git` übernehmen und mit `git status` vergleichen.

## Wegweiser

| Gesucht | Einstieg |
|---|---|
| Spiel starten, Tasten, Hosting | [README](README.md) |
| Offene Arbeit außerhalb des Plans | [TODO](TODO.md) |
| Sprache und Entscheidungen | [Begriffe](CONTEXT.md), [Entscheidungen](docs/adr/) |
| Arbeiten am Projekt | [Agentenhandbuch](CLAUDE.md), [Fachregeln](docs/regeln/), [Checkpoint-Verfahren](.skills/arena-wa-state/SKILL.md) |
| Messungen und ältere Aufträge | [Verlauf](docs/verlauf/README.md), [Archiv](docs/verlauf/archiv/README.md) |

Neue Ergebnisse einmal im Verlauf festhalten. Hier nur den Einstieg ändern, keine chronologische Liste anhängen.
