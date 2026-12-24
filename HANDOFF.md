# Übergabe

**Zuerst [STATE.md](STATE.md) lesen, dann den aktuellen Schritt im Plan öffnen.** Dort stehen der geprüfte Commit, der offene Schritt und die nächste Aktion.

## Aktueller Auftrag

Grafik, Strecken, Pods und HUD werden in 103 Schritten erneuert. Fertig sind Vergleichswerkzeug (1A), Render-Gerüst (1B), zeitliche Kantenglättung (1C) und Messstand (4A). Die neue Kette ist im Spiel über Einstellungen → „Neue Grafik-Engine“ wählbar, Standard bleibt die alte. [Bericht](docs/verlauf/2026-12-24-render-kette.md)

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
| Ausgangspunkt | `Claude_proto` bei `55217dcb5afd8d506aed3e853c9d278e61e8f2cc` |
| Sitzungsbranch | `01a29e89-9cfb-7664-a29c-b39a8bc8556d_Claude_f8` |
| Andere Läufe | `01a29e8a-c14a-77e2-90fe-cdb958cdd2f5_Claude_01` (Planung), `…_Claude_10` (1A, bereits in `Claude_proto`), `…_Claude_15` und `…_Claude_4d` (eigene Läufe zur selben Aufgabe). Nicht vermischen, nicht überschreiben. |

Nur der Sitzungsbranch ist für Pushes freigegeben. Kein PR, kein Merge ohne neue Freigabe. Zugangsdaten nie in Dateien, Commits oder Git-Konfiguration ablegen. Die Hinweise auf `dev` und 13 Strecken im benutzergepflegten `CLAUDE.md` beschreiben nicht diesen Auftrag. [Git und Wiederaufnahme](docs/regeln/git-sandbox.md)

## Was erhalten bleiben muss

- Streckenverlauf, Kollisionsformen, Fahrwerte, IDs und Reihenfolgen. Vergleichswerte stehen in [Teil 2](PLAN.PART2.md).
- 26 Racer, 17 Strecken auf acht Planeten, neun Grafikthemen. **Cinder CX-32** (`cinder`) und **CODEX-01** (`codex`) sind getrennte Racer.
- Solo und online auf WebGPU und WebGL2, Splitscreen nur auf WebGPU. Höchstens zehn KI-Gegner, zwei lokale oder vier Online-Spieler.
- Für die Entwicklung `npm ci` und [die Prüfreihenfolge](docs/regeln/tests.md) verwenden. `npm run save` bleibt aus.

## Arbeiten in der Sandbox

1. Vor jedem langen Renderlauf committen und pushen. Am 24.12. fiel die Sandbox bei Testbildern wegen Speichermangel aus.
2. Nie zwei Renderläufe gleichzeitig starten (2 GB RAM, keine Grafikkarte). Den Offline-Build mit `GOMAXPROCS=1 NODE_OPTIONS=--max-old-space-size=900 npm run build` ausführen, sonst bricht er mit Exit 137 ab.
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
