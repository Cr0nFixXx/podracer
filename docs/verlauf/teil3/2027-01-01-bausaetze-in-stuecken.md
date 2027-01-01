# 3ZZ: Bausätze kommen in Stücken, Rennen starten auch auf fremden Webhosts

**Anlass:** [Issue 57](https://github.com/Cr0nFixXx/podracer/issues/57), Auftraggeber, 01.01.2027: Kein Rennen startet, Meldung `Bausatz nicht geladen (404): …/assets/fels-2d87c65921.json`.

## Ursache

| Datei im Bau | Größe |
|---|---:|
| `fels` | 48,8 MB |
| `tatooine` | 45,9 MB |
| `gezeiten` | 12,3 MB |
| `baumleute` | 11,0 MB |
| `triebwerk` | 9,5 MB |
| `kalk` | 6,1 MB |

- Die Datei entsteht beim Bau, und das Spiel fragt genau diesen Namen an. Ein falscher Name ist ausgeschlossen.
- Viele Webhosts nehmen zu große Dateien nicht an. Bei Cloudflare Pages ist bei 25 MiB Schluss. `fels` und `tatooine` liegen darüber.
- Welchen Host der Auftraggeber benutzt, ist nicht bekannt. Dafür spricht, dass `triebwerk` (9,5 MB) dort ankommt: Die Pods im Menü brauchen es.

## Lösung

- `tools/kitAssets.mjs` teilt jeden Bausatz beim Bau in Stücke von höchstens 4 MiB (`KIT_PART`).
- `src/game/kitFile.ts` lädt alle Stücke gleichzeitig und setzt sie zusammen. Fehlt eines, nennt die Meldung genau dieses.
- Die Quelldateien in `src/assets/kits/` bleiben, wie sie sind.

Beide Dateien gehören Teil 2. Der Auftraggeber hat den Fehler Teil 3 zugewiesen, Agent 9E ist per Issue informiert.

## Geprüft

- Zwei neue Tests `Bausatz:` in `unitPods.ts`. Gegenprobe mit altem Bau und Lader: beide rot.
- Webhost mit Grenze von 25 MiB nachgestellt (`/root/bin/host57.mjs`, GPU-Maschine): Der alte Bau zeigt die Meldung aus dem Issue, der neue fährt das Rennen auf `boonta` ohne Meldung.
- `gates.sh` für `a862b6e`: bestanden, 627 Modultests.
