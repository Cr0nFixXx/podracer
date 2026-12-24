# Übergabe

**Zuerst [STATE.md](STATE.md) lesen.** Dort stehen der geprüfte Commit, der aktuelle Schritt und die nächste Aktion. Bei `PENDING_CHECKS` die Prüfung auf dem angegebenen Stand abschließen.

## Git-Stand

| Rolle | Stand |
|---|---|
| Repository | `origin` = `https://github.com/Cr0nFixXx/podracer.git` |
| Ausgangspunkt | `Codex_dev` bei `85da7bad32a8db46df6f98e60e23a78deeb8c966` nach PR #24 |
| Sitzungsbranch | `01a281b2-5732-7ad7-82f0-d192c29ff814_Codex_planeten` |
| Spiel | [Mustafar, Baroonda und Ilum](docs/verlauf/2026-12-23-planetennamen.md): nur Anzeigenamen, keine neuen Strecken oder IDs. |

Nur der Sitzungsbranch ist für Pushes freigegeben. Kein PR, kein Merge. Die alten Hinweise auf `dev` und 13 Strecken im benutzergepflegten `CLAUDE.md` beschreiben nicht diesen Auftrag. Die Simulation verwendet alle 17 Einträge aus `TRACKS`. [Git und Wiederaufnahme](docs/regeln/git-sandbox.md)

## Was erhalten bleiben muss

- **Cinder CX-32** (`cinder`, Yara Venn, `PODS[25]`) ist der eigenständige 26. Racer. **CODEX-01** (`codex`, Sena Ryde, `PODS[16]`) bleibt unverändert. Keine Umbenennung von IDs, keine Neuordnung der Auswahl oder der Style-Teile.
- 17 Strecken auf acht Planeten, neun Grafikthemen. Solo und online unterstützen WebGPU und WebGL2. Der lokale Splitscreen braucht WebGPU. Die Spielgrenzen bleiben bei zehn KI-Gegnern, zwei lokalen oder vier Online-Spielern.
- Für die Entwicklung `npm ci` und [die Prüfreihenfolge](docs/regeln/tests.md) verwenden. Ein sauberer Klon benötigt keinen restaurierten Build. `npm run save` bleibt aus.

## Wegweiser

| Gesucht | Einstieg |
|---|---|
| Spiel starten, Tasten, Hosting | [README](README.md) |
| Offene Arbeit | [TODO](TODO.md) mit Verweisen auf Code und Messungen |
| Sprache und Gestaltung | [Begriffe](CONTEXT.md), [Design](DESIGN.md), [Entscheidungen](docs/adr/) |
| Arbeiten am Projekt | [Agentenhandbuch](CLAUDE.md), [Fachregeln](docs/regeln/), [Checkpoint-Verfahren](.skills/arena-wa-state/SKILL.md) |
| Messungen und ältere Aufträge | [Verlauf](docs/verlauf/README.md), [Archiv](docs/verlauf/archiv/README.md) |

Neue Ergebnisse einmal im Verlauf festhalten. Hier nur den Einstieg ändern, keine chronologische Liste anhängen.