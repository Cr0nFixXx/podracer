# Arbeitsstand: Arena / Codex

Basis: `arena` bei `28ef4363a2cd65598a853a230207f0a635fafc5d`.
Arbeitszweig: `01a279d0-a348-7f10-b551-298310457dbd_Codex-02`.
Nur auf diesem Zweig fortsetzen. Keine Zugangsdaten in Dateien oder Remote-URLs.

## Wiederaufnahme

1. Branch auschecken, `git log -6 --oneline` und `git status -sb` pruefen.
2. `npm ci`, `HANDOFF.md` und die passenden `docs/regeln/` lesen.
3. Den ersten offenen Punkt bearbeiten. Nach jedem Teil: hier dokumentieren, gezielt committen und auf den Arbeitszweig pushen. Uebrige Dokumentation erst zum Abschluss.

## Fortschritt

- [x] Repository im Projektroot geklont, `HANDOFF.md` gelesen, Arbeitszweig von `arena` angelegt. Vorherigen Viewer separat gesichert. Die Ausgangsversion hat 19 Racer.
- [x] GPT-01 als ersten neuen Racer in die Spielarchitektur uebertragen: orange/weisse Gondeln, dunkle Axialverdichter mit blauem Lichtring, Kupferleitungen, Seitenfluegel, Pilotenkapsel und Energiebruecke.
- [x] Erster eigener Entwurf: Silex V3.
- [x] Nautil IX: zweiter eigener Entwurf mit eigener Bauform, Pilot und Schadensmodell.
- [ ] Zusaetzliche lackierbare Style-Teile im Hangar, inklusive KI, Profil und Pruefungen.
- [ ] Wetter, Wellen, Schaum, Gischt und physische Reaktion der Wasserflaechen; zaehe Lava mit Kruste; weichere Eisreflexion.
- [ ] Pruefungen, beide Builds, vollstaendige Dokumentation und letzter Push. Stand mit `git ls-remote origin "refs/heads/$(git branch --show-current)"` mit `git rev-parse HEAD` vergleichen.

## GPT-01

- GitHub-Startpunkt `0f71f29` bestaetigt. Vor Codeaenderungen: `npm ci` und kompletter `npm run check` erfolgreich (283 Unit-Checks, 19 Racer, 17 Strecken, Relay).
- `gpt01` ist Nr. 20. Port der Viewer-Geometrie in die native Spiel-Pipeline statt eines starren GLB: 25 Schaufeln je Seite, Kuehlrohre, emaillierte 01, Kapsel mit seitlichen Winden, Bruchteile in drei Stufen, eigener Pilot Iri Kaan. Neuprofile starten damit, vorhandene Auswahlen bleiben erhalten. CODEX-01 ist weiter ein separater Racer.
- Geprueft: Typecheck, gezielte Unit-Checks, neu vermessene Huelle, Pod-Audit, transparentes Werksbild aus dem echten Showroom. Ultra 80 432 Dreiecke ohne Teile, 96 248 mit Teilen.
- Naechster Punkt: zwei weitere neue Racer, danach Style-Teile. Wann ein Stand auf dem Server ist, zeigt der Vergleich von HEAD mit `git ls-remote`.

## Silex V3

- Vorheriger GitHub-Stand `a487df9` (GPT-01). Racer Nr. 21 `silex` ist fertig: violett/goldene Dreifachschienen um den freiliegenden Kern, geteilte Nase, Steuersegel und Pilot Zenn Vael. Ausgelegt auf Geschwindigkeit, kurze Bremsreserve.
- Messung und erneuter Audit: Ultra 69 988 Dreiecke, bis 85 036 mit Teilen. Cockpithoehe, Racer- und Bruchteil-Checks gruen. Werksportraet im Browser aus dem Spiel gerendert und angesehen.
- Naechster Schritt: zweiter neuer Entwurf mit hochkant stehenden Induktionsringen.

## Neustart nach Sandbox-Reset

- Den vorhandenen Viewer ausserhalb des Projektordners gesichert. `arena` direkt ins Root geklont, HANDOFF.md gelesen und die drei bestaetigten Sicherungscommits des unveraenderten Zweigs `_Codex` bis `5444aa4` per Fast-forward in den neuen Zweig geholt. `arena` selbst bleibt unveraendert.
- GPT-01 und Silex V3 inklusive Werksbildern sind wieder vorhanden. `npm ci`, Typpruefung, 283 Unit-Checks und der Audit aller 21 Racer bestanden. Der lange Streckenlauf muss beim Abschluss vollstaendig bestaetigt werden.
- Offen als Naechstes: Racer Nr. 22, danach die Style-Teile. Bei Reset direkt den Arbeitszweig oben klonen, keine fremden Arbeitszweige ersetzen.

## Nautil IX (Racer 22)

- `d430cd7` auf GitHub bestaetigt. Die Pruefung der Wiederherstellung hat auch alle 17 Strecken und den Relay-Test abgeschlossen.
- `nautil`, Pilotin Tala Ruun: je ein Paar senkrechter Feldringe mit Querachse, Stromschienen und rotem Leuchtkranz pro Gondel. Kurze Kapsel mit Bremskufen, Heckruder, eigene Fahrwerte, drei Schadensstufen, Fernmodell und Werksbild aus dem Spiel (1496 x 1056).
- Zuerst vier erwartete Fehler ohne den Racer. Danach alle Racer-, Cockpithoehen- und 11 Bruchteiltests, Typpruefung und kompletter Pod-Audit bestanden. Huelle, Form und Messwerte fuer Nautil erzeugt, alte Formen unveraendert. Ultra 91 096 Dreiecke, 107 296 mit Teilen, Fernmodell 692. Vorschau im Browser kontrolliert.
- Naechster Punkt: neue lackierbare Teile, Kanzeltoenungen, zweistellige Teile-IDs und Hangar-Tests.
