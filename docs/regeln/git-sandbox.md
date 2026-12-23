# Git und Wiederaufnahme

Stand 23.12.2026. **Zuerst [STATE.md](../../STATE.md) und [HANDOFF.md](../../HANDOFF.md) mit Git abgleichen.** Sie nennen Basis, Sitzungsbranch und Freigabe. Frühere Anweisungen für `dev`, `arena` oder einen anderen Arbeitszweig sind keine Freigabe für den aktuellen Auftrag.

## Vor der Arbeit

```sh
git rev-parse --show-toplevel
git status -sb
git diff --stat
git diff --cached --stat
git log -5 --oneline
git remote
```

1. Lokale Änderungen und fremde Einträge im Index erhalten. Bei fehlender Arbeitskopie zuerst den Remote-Zweig mit der zugehörigen `STATE.md` identifizieren. Eine ähnliche Sitzungsnummer allein reicht nicht.
2. Bei funktionierendem Remote `git fetch --no-tags origin` ausführen. Basis und bestätigte Sitzung getrennt vergleichen. Liegt die Sitzung bereits vor, nur diese fortsetzen. Nicht automatisch einen anderen Entwicklungszweig einmischen.
3. Vor einer Wiederaufnahme `git rev-list --left-right --count HEAD...@{upstream}` prüfen. `0 0` bedeutet Gleichstand nach dem Abruf. Nur bei sauberem, ausschließlich zurückliegendem Stand per Fast-Forward aufholen. Bei Abweichungen die Commits einzeln prüfen, nie mit Force oder Reset auflösen.
4. Im [Checkpoint-Verfahren](../../.skills/arena-wa-state/SKILL.md) die Sitzungsnummer einmal pro echter Wiederaufnahme erhöhen. Vorher `THIS` der letzten Fassung mit `git log -1 --format=%H -- STATE.md` auflösen. Einen bereits bestätigten Schritt nicht erneut implementieren.

## Commit und Veröffentlichung

`npm run save` ist abgeschaltet. Nur beabsichtigte Pfade einschließlich der aktualisierten `STATE.md` vormerken. Kein pauschales `git add -A`. Abhängigkeiten, Ergebnisse in `dist/`, `build/` und `tools/*/out/`, Browserprofile und Sicherungskopien gehören nicht in den Commit. Zugangsdaten gehören weder in Dateien, URLs, Ausgaben noch in Committexte.

| Zeitpunkt | Nachweis |
|---|---|
| Vor dem Commit | `git diff --cached --check`, Pfade und Inhalt prüfen. Den Zustand mit dem [Guard](../../.skills/arena-wa-state/scripts/checkpoint.py) im Modus `staged` validieren. |
| Nach dem Commit | Gemäß Sandbox-Regel `git gc --prune=now`, nur wenn kein anderer Prozess in dieses Git-Verzeichnis schreibt. `git count-objects -vH` und `.git/refs/.keep` kontrollieren. |
| Nach einem erlaubten Push | `verify` vergleicht den vollständigen Server-SHA mit dem lokalen `HEAD`. Ein Tracking-Ref allein beweist keinen erfolgreichen Push. Bei Fehlern vor jedem neuen Versuch den Serverstand prüfen. |
| Abnahme | Auf dem sauberen veröffentlichten Commit die [erforderlichen Prüfungen](tests.md) ausführen. Den überprüften SHA und die Ergebnisse im Beleg festhalten. Keinen Commit nachträglich umschreiben, um seinen eigenen SHA einzutragen. |

Commit, Push, PR und Merge sind getrennte Berechtigungen. Bei fehlender Bestätigung des Pushs den lokalen Stand benennen, nicht als gesichert melden. [Genaue Befehle und Fehlerfälle](../../.skills/arena-wa-state/references/operations.md)

## Nach einem Sandbox-Reset

- **Git funktioniert:** Fehlendes `origin` oder eine verlorene lokale Konfiguration prüfen. Im normalen Klon sorgt `touch .git/refs/.keep` dafür, dass das Verzeichnis nach dem Packen nicht leer ist. Bei einem Worktree ist `.git` eine Verweisdatei, kein Ordner.
- **Nur `refs` fehlt:** Vorhandene `HEAD`, `objects` und `packed-refs` erhalten. Im normalen Klon die Verzeichnisse `mkdir -p .git/refs/heads .git/refs/tags` wiederherstellen und `git rev-parse HEAD` prüfen. Keine intakten Objekte ersetzen.
- **Git fehlt oder ist nicht lesbar:** Den Arbeitsbaum sichern. In ein leeres separates Verzeichnis klonen und den richtigen Sitzungsbranch vergleichen. [restore-git.sh](../../tools/restore-git.sh) kann die Konfiguration und fehlende Refs reparieren, verwendet beim Ersatzklon aber fest `dev`. Es wählt **nicht** den Sitzungsbranch und ist kein Ersatz für unveröffentlichte Commits.
- **Abhängigkeiten fehlen:** `npm ci` aus dem Lockfile. Vor den Browserproben `npm run harness:build`. Im 2-GB-Arbeitsbereich Browser, Typprüfung, Simulation und Produktionsbuild nacheinander ausführen. Bei Bedarf `GOMAXPROCS=2 npm run build` bei gestopptem Dev-Server.

Die angegebene Grenze für den gespeicherten Arbeitsbereich liegt bei 128 MiB, nicht bei der freien Plattenkapazität. Keine weiteren Git-Kopien im Projekt ablegen. Die fremden HTML-Dateien in `.archiv/` sind weder Spiel noch Doku-Archiv. [Historische Speicherdiagnose](../verlauf/archiv/handbuch/regeln/git-sandbox.md)