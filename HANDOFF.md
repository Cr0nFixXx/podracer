# HANDOFF

## Nächster Schritt (zuerst lesen)

**Stand 2026-12-23 – Zweig `01a27797-6ac0-7995-9948-72b93020951f_gemini` (Basis `arena` @ `6ce5508`).** Live-Arbeitsstand: [STATE.md](STATE.md).

Nach `1fbb4bb` liegen auf diesem Zweig **11 Code-/Quittungs-Commits (`1A`–`3A`, bis `492ae6d`, letzter Code-Commit `930e5ab`, 2026-12-22)** sowie die **Doku-Aufräumung (`5A`/`5B`, 2026-12-23, nur `.md`)**:
- **Fertig & fokussiert geprüft (`1A`–`3A`):** echte 3D-Scheinwerfer und bündige Positionslichter für alle 25 Racer (`podLights.ts`, `lights.ts`), flackerfreie `sunShafts` + portalkontinuierlicher Tunnelnebel + Kamera-Vault-Clamp (`1B`), konservatives Horizon- und Tunnel-Portal-Occlusion-Culling (`culling.ts`, `2A`), Ultra-/Mehr-Gegner-Optimierungen inkl. 3-stufigem Gegner-LOD (`2B`) sowie Rückansicht (`V`/`B`, Gamepad `R3`, Kameramodus 6 `Rückansicht`, HUD-Badge, `3A`).
- **Doku-Aufräumung (`5A`/`5B`, 2026-12-23):** aktive Doku gegen den Code (`930e5ab`) geprüft, gekürzt und widerspruchsfrei gemacht (inkl. Zweitprüfung `5B`); Alt-Stände in [docs/archiv/2026-12-23/](docs/archiv/README.md) ausgelagert; sämtliche User-Testaufgaben sowie erledigte/veraltete Punkte aus [TODO.md](TODO.md) entfernt (37 offene Punkte). Protokoll: [2026-12-23-doku-aufraeumen.md](docs/verlauf/2026-12-23-doku-aufraeumen.md).
- **Noch offen vor dem Merge (in `STATE.md`):**
  1. **`4A`:** Chromium-Sichtprüfung (25-Pod-Scheinwerfer, Tunnel-/Bogen-Helligkeitsverlauf, Tunnelnebel, Culling-A/B-Pixel-Diff, Rückansicht, `pui.mjs` mit 14 Aktionen bei 720p) und WebGPU `check:gpu` (Oovo IV, Lava Ultra, Aquilaris).
  2. **`4B`:** voller `npm run check` auf `930e5ab` (bisher liefen für `1A`–`3A` nur `tsc`, `check:pods` und fokussierte Unit-Checks; beide Builds `dist/index.html` 27 006 047 B und `build/` 92 Dateien / 20 916 657 B sind am 2026-12-23 grün) sowie ggf. Abschlussprotokoll für `1A`–`3A` und optionales Neu-Rendern der 25 Showroom-WebPs (entstanden auf `5e3e4cf`, also vor den 3D-Scheinwerfergehäusen aus `1A`).
  3. **Danach (Nutzer):** Abnahme und Entscheidung über PR/Merge nach `arena`.

### Zuvor auf diesem Zweig abgeschlossen (voll geprüft)
- **2026-12-21 (`1fbb4bb`, Code/Assets `5e3e4cf`):** Welt-/Showroom-HDRIs, tieferes POM mit Selbstschatten, tunnel-persistente Regentropfen, sanfteres Hitzeflimmern, überarbeitete Pod-Texturen, gerundete Klappen, 6-DOF-Choreografie, 6 GPU-animierte Teilarten, größere abfallende Bleche, Boost-Ausfall, Rauchfahnen ab 78 % HP, treibende Zero-G-Asteroiden, 4-Silhouetten-Geröll, 25 neue Showroom-WebPs. `npm run check` grün (369 Unit-Checks, 25 Racer, 17 Strecken, `check:net` HTTP 200). [Protokoll](docs/verlauf/2026-12-21-grafik-pods-strecken.md).
- **2026-12-20 (`2b82879`, Code `e2b819e`):** 3 neue Racer (Varden IV, Helion S-8, Korsak M-6; 22 → 25) und vollständige Überarbeitung der prozeduralen Soundeffekte (23 Triebwerksstile, 25 Untergründe, 9 Biome inkl. Oovo-IV-Stationsklang). [Protokoll](docs/verlauf/2026-12-20-drei-racer-und-audio.md).

## Git-Stand

- **Remote:** `origin` = `https://github.com/Cr0nFixXx/podracer.git` (öffentlich; Pushes nur mit Token per `http.extraheader`, nie im Repo oder in `.git/config` speichern).
- **Aktiver Zweig:** `01a27797-6ac0-7995-9948-72b93020951f_gemini` (auf GitHub aus `_gemini-02` bei `2b82879` übernommen), Basis `arena` @ `6ce5508b470debe992e94c7e947ed4678d27004b` (enthält PR #14 `strecken-neu` → `map-rework` und PR #17 `map-rework` → `arena`). Kein PR geöffnet, kein Merge nach `arena`.
- **Sammelzweige:** `main` (`3625c99`), `dev` (`07c4fa6`), `arena` (`6ce5508`), `arena_dev` (`5645538`). Niemals direkt auf `main` oder die Basis pushen; nach jedem Commit `git gc --prune=now` (128-MB-Sandbox-Limit, siehe [git-sandbox.md](docs/regeln/git-sandbox.md)).
- **Historische Handoffs & alte Branch-Stände (2026-11-21 bis 2026-12-21):** [docs/archiv/2026-12-23/HANDOFF.md](docs/archiv/2026-12-23/HANDOFF.md).

## Vorgaben des Nutzers, die weiter gelten

- **Grundregeln:** [CLAUDE.md](CLAUDE.md) (Ausgabestil `i-have-adhd`, kein Filmkorn, kein übertriebener Bloom/Überstrahlung, keine Nummernschilder an Pods, keine weiße Blinkleuchte über dem Cockpit, `package.json`/`vite.config.ts` nicht von Hand ändern, `.archiv/` nicht anfassen, keine Ticket-Skills).
- **Gestaltungsfreiheit (2026-12-21):** Alte Designvorgaben aus der Doku binden bei Verbesserungen nicht; die Grund-Don'ts oben bleiben bestehen.
- **Checkpoints:** Skill [`.skills/arena-wa-state/SKILL.md`](.skills/arena-wa-state/SKILL.md) mit `STATE.md` und `checkpoint.py` für mehrstufige Git-Arbeit.
- **Keine User-Testaufgaben in `TODO.md` (2026-12-23):** dort stehen nur offene technische Punkte, Features und Entscheidungen.
- **Prüfungen/Doku (2026-12-08):** sofern Subagenten verfügbar sind, Checks/Doku an Opus-Subagenten auslagern, Entwurf und Spielcode in der Hauptsitzung.

## Wo was steht

| Datei / Ordner | Inhalt |
|---|---|
| `STATE.md` | Live-Checkpoint des laufenden Auftrags (`arena-wa-state`) |
| `HANDOFF.md` | Nächster Schritt, Git-Stand, Wegweiser (diese Datei) |
| `TODO.md` | Nur offene technische Punkte, Features und Entscheidungen (keine User-Tests) |
| `CLAUDE.md` | Agenten-Handbuch und Wegweiser zu den Fachregeln |
| `docs/regeln/` | Aktuelle, widerspruchsfreie Regeln nach Thema |
| `DESIGN.md` | Aktuelles Gestaltungsbild nach Thema |
| `README.md` | Spielanleitung für Spieler und Prüfbefehle für Entwickler |
| `CONTEXT.md`, `docs/adr/` | Glossar und grundlegende Architekturentscheidungen |
| `docs/verlauf/` | Ein Protokoll je Aufgabe/Sitzung ([Index](docs/verlauf/README.md)) |
| `docs/archiv/` | Ausgelagerte Alt-Stände der Doku ([Index](docs/archiv/README.md)) |

## Letzte Protokolle

- 2026-12-23: [Doku aufgeräumt, gegen Code geprüft und Alt-Stände archiviert](docs/verlauf/2026-12-23-doku-aufraeumen.md)
- 2026-12-21: [Grafik-, Pod-, Schadens- und Strecken-Upgrade + 25 neue Werksbilder](docs/verlauf/2026-12-21-grafik-pods-strecken.md)
- 2026-12-20: [Drei neue Racer (25 gesamt) und überarbeitete Soundeffekte](docs/verlauf/2026-12-20-drei-racer-und-audio.md)
- 2026-12-19: [Vulkanwelt, Controller, Pod-Schäden und Oovo IV](docs/verlauf/2026-12-19-vulkanwelt-oovo.md)
- 2026-12-12/19: [Sechs Strecken neu entworfen](docs/verlauf/2026-12-12-strecken-neu.md)
- Vollständige Liste (ab Session 8): [docs/verlauf/README.md](docs/verlauf/README.md)
