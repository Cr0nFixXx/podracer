# RENDER.STATE.md

Handoff für die externe Render-Sandbox. Gilt für alle folgenden Sitzungen, bis sie hier geändert wird.
Diese Datei enthält keine Zugangsdaten. Passwörter nie hier ablegen.

## Sandbox

| Feld | Wert |
|---|---|
| Name | `arena-sandbox-pve02` |
| Host | `connect0.k-obs.com`, Port `22811`, Benutzer `root` |
| System | Debian 13, 10 Kerne, 24 GB RAM, **keine GPU** |
| Zugang | SSH mit Passwort (vom Auftraggeber geliefert) |

## Einrichtungsstand

| Datum (UTC) | Stand | Ergebnis |
|---|---|---|
| 2026-12-25 | Anmeldung mit zwei Passwortformen (Platzhalter `<DEINE-HEX-ID>` durch `B4` und `Claude_B4` ersetzt) | `Authentication failed`. Keine Einrichtung möglich. |

**Stand: nicht eingerichtet, nicht erreichbar.** Es wurde nichts auf dem Server verändert. `/root/RENDER.STATE.md` existiert dort noch nicht.

## Nächste Aktion

1. Auftraggeber bestätigt das exakte Passwort oder stellt einen SSH-Schlüssel bereit.
2. Anmeldung prüfen: `ssh -p 22811 root@connect0.k-obs.com` (Host-Key-Warnungen ignorieren).
3. Einrichten, sobald die Anmeldung klappt:
   - `apt update`, dann `git`, `nodejs` (LTS, 20 oder neuer), `npm`, `python3`, `python3-pip`
   - Chromium und Systembibliotheken für Playwright (`npx playwright install --with-deps chromium`)
   - Projekt flach klonen (`--depth 5`), `.git` prüfen, `npm ci`
   - Diese Datei nach `/root/RENDER.STATE.md` kopieren und den Eintrag „Einrichtungsstand“ ergänzen.

## Arbeitsregeln

- Render-Proben laufen nur hier, nicht auf der Workstation.
- Ohne GPU gilt: keine Bildraten-Aussagen, nur Bilder, Pipeline-Zählung und Meldungen.
- Immer nur ein schwerer Lauf gleichzeitig (10 Kerne, 24 GB RAM).
- Performance-Tests und Optimierungen kommen erst in Teil 3 (Vorgabe des Auftraggebers).
- Bildproben ablegen unter `User_Uploads/Bildproben/<Datum>/` und in der eigenen Branch committen.
