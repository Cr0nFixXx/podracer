# Arbeitsstand: Arena / Codex

Basis: `arena` bei `28ef4363a2cd65598a853a230207f0a635fafc5d`.
Arbeitszweig: `01a279d0-a348-7f10-b551-298310457dbd_Codex`.
Nur auf diesem Zweig fortsetzen. Keine Zugangsdaten in Dateien oder Remote-URLs.

## Wiederaufnahme

1. Branch auschecken, `git log -6 --oneline` und `git status -sb` pruefen.
2. `npm ci`, `HANDOFF.md` und die passenden `docs/regeln/` lesen.
3. Den ersten offenen Punkt bearbeiten. Nach jedem Teil: hier dokumentieren, gezielt committen und auf den Arbeitszweig pushen. Uebrige Dokumentation erst zum Abschluss.

## Fortschritt

- [x] Repository im Projektroot geklont, `HANDOFF.md` gelesen, Arbeitszweig von `arena` angelegt. Vorherigen Viewer separat gesichert. Die Ausgangsversion hat 19 Racer.
- [x] GPT-01 als ersten neuen Racer in die Spielarchitektur uebertragen: orange/weisse Gondeln, dunkle Axialverdichter mit blauem Lichtring, Kupferleitungen, Seitenfluegel, Pilotenkapsel und Energiebruecke.
- [ ] Zwei weitere eigenstaendige Racer mit eigenen Bauformen, Piloten und Schadensmodellen.
- [ ] Zusaetzliche lackierbare Style-Teile im Hangar, inklusive KI, Profil und Pruefungen.
- [ ] Wetter, Wellen, Schaum, Gischt und physische Reaktion der Wasserflaechen; zaehe Lava mit Kruste; weichere Eisreflexion.
- [ ] Pruefungen, beide Builds, vollstaendige Dokumentation und letzter Push. Remote-Stand immer mit `git ls-remote origin refs/heads/01a279d0-a348-7f10-b551-298310457dbd_Codex` verifizieren.
## GPT-01

- GitHub-Startpunkt `0f71f29` bestaetigt. Vor Codeaenderungen: `npm ci` und kompletter `npm run check` erfolgreich (283 Unit-Checks, 19 Racer, 17 Strecken, Relay).
- `gpt01` ist Nr. 20. Port der Viewer-Geometrie in die native Spiel-Pipeline statt eines starren GLB: 25 Schaufeln je Seite, Kuehlrohre, emaillierte 01, Kapsel mit seitlichen Winden, Bruchteile in drei Stufen, eigener Pilot Iri Kaan. Neuprofile starten damit, vorhandene Auswahlen bleiben erhalten. CODEX-01 ist weiter ein separater Racer.
- Geprueft: Typecheck, gezielte Unit-Checks, neu vermessene Huelle, Pod-Audit, transparentes Werksbild aus dem echten Showroom. Ultra 80 432 Dreiecke ohne Teile, 96 248 mit Teilen.
- Naechster Punkt: zwei weitere neue Racer, danach Style-Teile. Wann ein Stand auf dem Server ist, zeigt der Vergleich von HEAD mit `git ls-remote`.
