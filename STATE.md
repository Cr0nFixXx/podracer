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
- [ ] GPT-01 als ersten neuen Racer in die Spielarchitektur uebertragen: orange/weisse Gondeln, dunkle Axialverdichter mit blauem Lichtring, Kupferleitungen, Seitenfluegel, Pilotenkapsel und Energiebruecke.
- [ ] Zwei weitere eigenstaendige Racer mit eigenen Bauformen, Piloten und Schadensmodellen.
- [ ] Zusaetzliche lackierbare Style-Teile im Hangar, inklusive KI, Profil und Pruefungen.
- [ ] Wetter, Wellen, Schaum, Gischt und physische Reaktion der Wasserflaechen; zaehe Lava mit Kruste; weichere Eisreflexion.
- [ ] Pruefungen, beide Builds, vollstaendige Dokumentation und letzter Push. Remote-Stand immer mit `git ls-remote origin refs/heads/01a279d0-a348-7f10-b551-298310457dbd_Codex` verifizieren.