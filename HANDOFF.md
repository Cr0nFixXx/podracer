# Übergabe

**Zuerst [STATE.md](STATE.md) lesen, dann den aktuellen Schritt im Plan öffnen.** Dort stehen der geprüfte Commit, der offene Schritt und die nächste Aktion.

## Aktueller Auftrag

Grafik, Strecken, Pods und HUD werden in 103 Schritten erneuert. **Teil 1 (Grafikengine) ist abgenommen**, dazu der Messstand 4A. Teil 2 läuft auf diesem Branch: 2A bis 2OB sind gebaut. Tatooine (2KR, [Issue #33](https://github.com/Cr0nFixXx/podracer/issues/33)), Ando Prime (2LR, [Issue #48](https://github.com/Cr0nFixXx/podracer/issues/48)) und der Kronendach-Ring (2OB, [Issue #50](https://github.com/Cr0nFixXx/podracer/issues/50), [Bericht](docs/verlauf/2026-12-31-kronendach-ring.md)) sowie Aquilaris (2P) und der Gefängnismond (2Q, [Bericht](docs/verlauf/2027-01-01-gefaengnismond.md)) warten auf das Urteil des Auftraggebers. Die Kristallwelt (2R, [Issue #66](https://github.com/Cr0nFixXx/podracer/issues/66)) ist gebaut und wartet ebenfalls. Der Gefängnismond läuft zu drei Vierteln durch eine düstere Station mit Schächten und Seitenschiffen ([Issue #60](https://github.com/Cr0nFixXx/podracer/issues/60), [Bericht](docs/verlauf/2027-01-01-station.md)). **Aktuell: 2S, Abnahme von Teil 2.** Die Mängelliste, die Teil 2 abarbeitet, steht im [Abnahmebericht](docs/verlauf/2026-12-26-abnahme-teil1.md). Bildproben laufen auf der GPU-Sandbox, Pflichtprüfungen auf der CPU-Sandbox. Beide sind eingerichtet, Anleitung dort unter `/root/RENDER.STATE.md`.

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

Seit 26.12.2026 baut ein zweiter Agent **gleichzeitig** die Pods um. Ausgangspunkt ist `Claude_part3_base`, gepusht wird auf `arena-dev-Part3-A_CLAUDE_E3` und `arena-dev-Part3-B_CLAUDE_7E` (zwei Fassungen für einen späteren Vergleich). Regeln, Schnittstellen und Zusammenführung stehen in [PART3.AGENT.HANDOFF.md](PART3.AGENT.HANDOFF.md).

- **Hier nicht anfassen:** alle Pod-Dateien, `physics.ts`, `lights.ts`, `raceLights.ts`, `showroom.ts`, `render/coat.ts`, `forge/`, `PLAN.PART3.md`, `STATE.PART3.md`.
- **Vor jedem Commit:** `node tools/ci/bereiche.mjs teil2` (Exit 1 bei einer fremden Datei).
- **In `Game.ts` und anderen geteilten Dateien** nur Aufrufe ergänzen, nichts umstellen.
- Er merged Teil 2 regelmäßig in seinen Branch, nie umgekehrt. Bitten laufen seit 29.12.2026 nur noch über GitHub-Issues mit den Labels `VON Agent …` und `AN Agent …`, ebenso die Anweisungen des Auftraggebers. Zu Beginn jeder Sitzung offene Issues mit `AN Agent 9E` lesen.

## Git-Stand

| Rolle | Stand |
|---|---|
| Repository | `origin` = `https://github.com/Cr0nFixXx/podracer.git` |
| Ausgangspunkt | `Claude_proto` bei `84508b66b61d7de0e613df77f262a3f314a51464` |
| Sitzungsbranch | `arena-dev-Part2-B_CLAUDE_9E` (bis 28.12.2026 `01a29b76-1fcd-799d-9dec-027c28272358_CLAUDE_9E`, vom Auftraggeber umbenannt) |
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
