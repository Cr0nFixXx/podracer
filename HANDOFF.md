# Übergabe

**Zuerst [STATE.md](STATE.md) lesen, dann den aktuellen Schritt im Plan öffnen.** Dort stehen der geprüfte Commit, der offene Schritt und die nächste Aktion.

## Aktueller Auftrag

Grafik, Strecken, Pods und HUD werden in 103 Schritten erneuert. Abgenommen sind 1A bis 1N und der Messstand 4A. Die Abnahmepunkte misst `npm run proben` ([Regeln](docs/regeln/tests.md), [Bericht](docs/verlauf/2026-12-25-abnahme.md)). Der durchsichtige Boden mit SSGI ist behoben (17 statt 16 Texturen im Gelände, [Bericht 4](docs/verlauf/2026-12-25-textur-grenze.md)). Der Material-Kern (1H) ist eingeschaltet, für alle 25 Untergründe, Gelände, Fels und Höhlen ([Bericht 5](docs/verlauf/2026-12-25-material-kern.md)). Bildproben laufen auf der GPU-Sandbox, Pflichtprüfungen auf der CPU-Sandbox ([Regeln](docs/regeln/tests.md)). Wetter: [Bericht](docs/verlauf/2026-12-26-wetter.md). Die neue Kette ist im Spiel über Einstellungen → „Neue Grafik-Engine“ wählbar, Standard bleibt die alte. [Bericht 1](docs/verlauf/2026-12-24-render-kette.md), [Bericht 2](docs/verlauf/2026-12-24-licht-und-luft.md), [Bericht 3](docs/verlauf/2026-12-25-bildproben-und-boden.md)

| Datei | Inhalt |
|---|---|
| [PLAN.PART1.md](PLAN.PART1.md) | Grafikengine, Schritte 1A bis 1P |
| [PLAN.PART2.md](PLAN.PART2.md) | Zehn Systeme und 17 Strecken, Schritte 2A bis 2S |
| [PLAN.PART3.md](PLAN.PART3.md) | 26 Racer, Schaden, Cockpits, Fahrer, Schritte 3A bis 3O |
| [PLAN.PART4.md](PLAN.PART4.md) | Optimierung und HUD, Schritte 4A bis 4K |
| [PLAN.WORLDS.md](PLAN.WORLDS.md) | Verbindliche Vorgaben je Planet |
| [reference/pod-demo](reference/pod-demo/README.md) | Demo-Racer als Messlatte: Quelltext, sieben Bilder, Textur-Skript |

Die alten Gestaltungsvorgaben in [DESIGN.md](DESIGN.md) sind für diesen Auftrag aufgehoben und werden in Schritt 1P neu gefasst. Weiter gilt: kein Filmkorn, kein dominanter Bloom, Strecke bei Renntempo lesbar.

## Git-Stand

| Rolle | Stand |
|---|---|
| Repository | `origin` = `https://github.com/Cr0nFixXx/podracer.git` |
| Ausgangspunkt | `Claude_proto` bei `84508b66b61d7de0e613df77f262a3f314a51464` |
| Sitzungsbranch | `01a29b76-1fcd-799d-9dec-027c28272358_CLAUDE_9E` |
| Andere Läufe | `01a29e8a-c14a-77e2-90fe-cdb958cdd2f5_Claude_01` (Planung), `…_Claude_10`, `…_Claude_f8` und `…_Claude_e9` (1A bis 1E) sowie `…_Claude_1e` (1D bis 1N), alle bereits in `Claude_proto`, `…_Claude_15` und `…_Claude_4d` (eigene Läufe zur selben Aufgabe). Nicht vermischen, nicht überschreiben. |

Nur der Sitzungsbranch ist für Pushes freigegeben. Kein PR, kein Merge ohne neue Freigabe. Zugangsdaten nie in Dateien, Commits oder Git-Konfiguration ablegen. Die Hinweise auf `dev` und 13 Strecken im benutzergepflegten `CLAUDE.md` beschreiben nicht diesen Auftrag. [Git und Wiederaufnahme](docs/regeln/git-sandbox.md)

## Was erhalten bleiben muss

- **Alle Streckennamen** (Entscheidung des Auftraggebers, 25.12.2026).
- Streckenverlauf, Kollisionsformen, Fahrwerte, IDs und Reihenfolgen. Vergleichswerte stehen in [Teil 2](PLAN.PART2.md).
- 26 Racer, 17 Strecken auf acht Planeten, neun Grafikthemen. **Cinder CX-32** (`cinder`) und **CODEX-01** (`codex`) sind getrennte Racer.
- Solo und online auf WebGPU und WebGL2, Splitscreen nur auf WebGPU. Höchstens zehn KI-Gegner, zwei lokale oder vier Online-Spieler.
- Für die Entwicklung `npm ci` und [die Prüfreihenfolge](docs/regeln/tests.md) verwenden. `npm run save` bleibt aus.

## Arbeiten in der Sandbox

1. Vor jedem langen Renderlauf committen und pushen. Am 24.12. fiel die Sandbox bei Testbildern wegen Speichermangel aus.
2. Nie zwei Renderläufe gleichzeitig starten (2 GB RAM, keine Grafikkarte). `npm run build` setzt seine Speichergrenze selbst (1.100 MB), eine eigene Vorgabe ist nicht mehr nötig.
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
