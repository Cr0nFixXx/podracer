# Arena: vier neue Racer und neun Style-Teile

Ausgangspunkt: `origin/arena` auf `350ad09`. Auftrag: die bestehenden Pods detaillieren, vier eigenständige Modelle entwerfen und mehr optische Tuning-Teile anbieten.

## Erledigt

1. **14 bestehende Pods:** Befestigungen an den Seilankern, Wartungsklappen, Leitungen, gerippte Lüfter und Instrumentenleuchten. Ultra ergänzt Schrauben, Kabel, segmentierte Einlässe und Düsenbeschläge. Die Außenflügel der Aurora haben Deckel und Positionsleuchten, die beim Abreißen mitgehen. `podService.ts` ergänzt die Geometrie vor dem Einbrennen der Hitze-Koordinaten, keine neuen Shader.
2. **Vier neue Racer:** separate Triebwerksformen in `podEngines.ts`, eigene Anordnung, Cockpit, Pilot, Werte, Bruchteile mit 50/35/20-Prozent-Schwellen und Fernmodelle. Sirocco: Schaufeln und Doppelleitwerk. Vesper: offene Rotoren mit Leuchtringen und Sichelsegel. Kiln: Wabeneinlass und Kamine. Helix: vier versetzte Spulentriebwerke mit zwei Energiebögen.
3. **Teile:** je zwei neue Finnen-, Einlass- und Düsenvarianten sowie drei Aufbauten. `deck` ist optional, Werk = 0. Eigene Farbe, beide Spielerprofile, Vorschau, Gegner und Rennen verwenden die gleichen Anbaupunkte. Die optischen Teile ändern keine Leistungswerte. Die Anzahl der Kombinationen im Geometriecache ist begrenzt.
4. **Auswahl:** Hauptmenü mit Direktwahl, dem eigenen Racer vor einer offenen Box und den bisherigen Schriftarten aus lokalen Paketen. Das Startbild für den Sirocco ist ein Render des unveränderten Werksmodells, nur während der Shader-Initialisierung. Mit Software-WebGL rendert die Vorschau bei Änderungen, der Leerlauf schwebt per CSS. Die alte Auswahl bleibt in bestehenden Spielständen bestehen.

## Messungen

`HULL=write UPDATE=write NOTE=... npm run check:pods`: neue Modelle, die zusätzlichen Anbauten und die feinere Geometrie erfordern neue Dreieckszahlen und Hüllen für Tunnel und Überbauten. Alle bisherigen Kollisionskreise und Bodenklemmen stimmen mit `350ad09` überein. Das Audit prüft sechs statt drei Ausstattungen. Keine Budgetgrenze wurde angehoben. Die Details der neuen Teile sind auf der niedrigen Gegnerstufe reduziert, damit auch der Sechser im Budget bleibt.

| Racer | Werk Ultra: Meshes / Dreiecke | Mit Teilen: max. Dreiecke | Fernmodell: Dreiecke |
|---|---:|---:|---:|
| Vey Sirocco | 39 / 49 958 | 65 894 | 480 |
| Oryn Vesper | 40 / 48 962 | 64 898 | 492 |
| Karo Kiln | 42 / 48 092 | 64 028 | 612 |
| Dax Helix | 51 / 73 094 | 104 198 | 852 |

`ciRoster` behält den bisherigen Vergleichsfahrer jeder Gabelung: der bisherige Modulo über die Länge von `PODS` hätte in der Kristallmine einen anderen Fahrer verglichen (84 statt mindestens 85 Prozent Geschwindigkeit am Abzweig). Platz null rotiert wie auf dem Ausgangsstand durch die ersten 14, die restlichen zehn Plätze laufen über alle 18. Die Strecken, die KI im Spiel und die Testgrenzwerte sind unverändert.

## Geprüft

- `npm run harness:build` und `statsAll()` im Browser: alle 18 Zeilen der echten Modelle stimmen mit `tools/ci/pods-baseline.json` überein. Die 14 vorhandenen Pods haben in der Ultra-Stufe je 6 468 bis 18 308 zusätzliche Dreiecke. Die unveränderten Gegner-Budgets halten auch bei einer Mischung der jeweils aufwendigsten Teile pro Steckplatz.
- `npm run check`: TypeScript, 276 Unit-Checks, Geometrie aller 18 Pods, 17 Strecken und Relay-Test mit HTTP 200. `npm run build`: `dist/index.html`, 17 561 232 Bytes. `npm run build:web`: 62 Dateien. In der Sandbox große Prüf- und Buildläufe nacheinander ausführen, sonst reicht der Speicher nicht.
- Chromium mit Software-WebGL2: alle vier Modelle, neue Teile, eigene Farbe, gespeicherte Konfiguration nach Neuladen, separate Wahl von Spieler 2. Der getunte Helix ging aus der Offline-Datei auf Boonta mit einem Gegner bis zum Countdown. Hauptmenü in Quer- und Hochformat, Hangar bei 1180 × 720 und 1280 × 720: keine Notverkleinerung, keine unerreichbaren Bedienelemente laut `__padNav`.

## Nicht geprüft

Echte WebGPU-Grafikkarte, Ultra-Bildrate, physische Gamepads und gemeinsames Rennen auf getrennten Rechnern. Kein Push.