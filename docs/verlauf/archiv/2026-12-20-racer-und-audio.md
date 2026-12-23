# Drei Racer und räumlicher Rennsound

**Ausprobieren:** Unter **Hangar & Tuning** einen der drei letzten Racer wählen. **Triebwerk testen** spielt 4,2 Sekunden Leerlauf, Beschleunigung, Boost und Druckabbau. Der Test übernimmt die Schadensvorschau, aber nicht die Fahrzeugwahl. Erst **Diesen Pod fahren** ändert das Profil.

## Stand

Basis `arena` bei `6ce5508`. Die auf GitHub gesicherten Schritte für genau diesen Auftrag wurden bis zum geprüften Stand `2044278` wieder aufgenommen: VORTEX-09 zuerst (`7580b69`), danach Khepra und Helix (`b34af2f`, Korrektur `53720ff`). Der neue Zweig `01a27797-6ac0-7995-9948-72b93020951f_Codex-02` enthält diese Historie, den Ton (`146e4ac`) und die Prüfungen (`6fa6f5c`). Kein direkter Push oder Merge nach `arena` oder `dev`. Siehe [STATE.md](2026-12-20-codex-02-state.md).

## Racer

| VORTEX-09 | Khepra S6 | Helix Q-7 |
| --- | --- | --- |
| ![Vortex mit Verdichtern](../../../src/assets/lineup/vortex.webp) | ![Khepra mit Panzerschalen](../../../src/assets/lineup/khepra.webp) | ![Helix mit Feldspulen](../../../src/assets/lineup/helix.webp) |
| Ryn Korda, Mensch | Siva Rekk, Brakkan | Eko Saan, Synth |
| Schneller Antritt, zwei 28-Blatt-Verdichter. | Kurze Radialpumpen, viel Traktion, gepanzerte Front. | Offene Induktionswicklungen, zwei Lichtbögen, hohes Endtempo. |
| Druckleitung, Seitenleitwerk, Ladeluftkühler. | Stoßhorn, Schulterpanzer, Bremsfächer. | Gleitspitze, Feldspule, Speicherzelle. |

Die drei Modelle nutzen die Spielgeometrie mit drehenden Rotoren, Steuerklappen, Kabelaufnahmen, Tuning, Pilotensicht, Bruchteilen und Fernansicht. Die Bilder zeigen die Werkslackierung. Beim Vortex trennt `binderTint` den violetten Bogen vom orangefarbenen Glühen. Eine eigene Leuchtfarbe überschreibt beides.

**Grund der neuen Messwerte:** Drei neue Rümpfe mit eigenen Bruchstellen brauchen eigene Kollisionskreise, Hüllen und Detailstufen. Die Messwerte stammen aus dem Pod-Audit, nicht aus einer Erhöhung der Limits. `statsAll()` im Browser stimmt mit allen 25 Zeilen überein. Ein Vergleich mit `origin/arena` zeigt unveränderte Daten der bisherigen 22 Modelle in `pods-baseline.json`, `pods-shapes.json` und `podHulls.json` sowie unveränderte Budgetreferenzen.

| Modell | Spieler 1 | Spieler 2 | Spieler 3 (Ultra) | Gegner 2 | Gegner 3 | Fernmodell |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| VORTEX-09 | 39/27322 | 41/43742 | 43/111204 | 29/14170 | 33/41984 | 3/640 |
| Khepra S6 | 39/25398 | 41/39538 | 43/83680 | 29/12848 | 33/37780 | 3/428 |
| Helix Q-7 | 38/30294 | 40/48642 | 42/126116 | 29/16848 | 32/46884 | 3/1030 |

Zahlen: Meshes/Dreiecke je Detailstufe, ohne Anbauteile. Mit Anbauteilen höchstens 127708, 101720 und 142620 Dreiecke auf Ultra. An der Hülle stehen jeweils 0,00 m über; die größte ungenutzte Ausdehnung beträgt 0,03 m. Khepras erste Panzerung unterschritt mit 0,882 die bestehende Grenze 0,9. Die Korrektur betrifft nur dieses Modell.

## Ton

Die 25 Antriebe kombinieren Wellenform, Ansauggeräusch, Schaufelton, Spulen und Pulsation nach Bauart. Die Bänke werden getrennt gepannt, verstimmt und bei Schaden unruhig. Der Sound reagiert auf Schubdruck, Abschaltung, Reparatur, Luftbremse, Drift, Rolle und Schwerelosigkeit. Die Gegner nutzen ihre Antriebsdaten und die radiale Relativgeschwindigkeit. Der Wechsel des nächsten Gegners erzeugt keinen künstlichen Geschwindigkeitssprung mehr.

Treffer, Landung, Abreißen, Plasma, Explosion, Fallgitter, Eisbruch und Felssturz haben getrennte Hüllkurven. Start, Runde, Ziel und Warnungen bleiben ohne Echo hörbar. Untergrund, Wind, Regen, Donner, Geysire, Rotoren, Ketten und Tiere ergänzen die Szene. Die zweite lokale Ansicht spielt kein zweites Weltgeräusch. Kurze Menübestätigungen laufen nur außerhalb des Rennens. Die Synthese benötigt keine Downloads.

## Geprüft

1. `npm run build:web`, `npm run check`, `npm run build`: TypeScript, 363 Unit-Prüfungen, 25 Racer, 17 Strecken, Relay HTTP 200. Die Einzeldatei hat 27389287 Bytes. Der erste Versuch mit laufendem Entwicklungsserver wurde beim Einbetten beendet. Nach Stoppen des Servers gelang derselbe Build ohne Codeänderung.
2. Chromium mit `dist/index.html` über `file:` und dem statisch ausgelieferten Ordner `build/`: alle drei Motortests, Wechsel und Abbruch, Auswahl und Neuladen, Stummschaltung, 25 Einträge. Kein Überlauf bei 1280 × 720, 1366 × 768, 810 × 980 und 390 × 844. Zwei lokale Spielstände behalten ihre getrennten Lackierungen und Tuningwerte.
3. `npm run harness:build`, `tools/harness/out/game.html`, `await soundProbe(24000)` und `await soundProbe(48000)`: je 60 Fälle plus zeitgesteuerte Vorschau. Spitzenwert bei gleichzeitigem Boost, Gewitter, Treffern und Warnsignal 0,732 bzw. 0,688. Stumm, zweite Welt und reiner Spielermotor im Intro: 0. Sieben Alarmstufen geprüft, am oberen Ende 12 Pulse pro Sekunde und 1153 Hz gemessen.
4. Oovo IV: `game.html?webgl&nophoto&pod=vortex&tex=256&rs=0.24&sd=0&vol=0` und entsprechend `khepra`. Für Helix `pod=helix` und `webgl` entfernen. `await track(6, 'plough_2566_0_97_1_1_0_1')` fährt mit einem Gegner und Boost. WebGL2 für Vortex und Khepra, WebGPU für Helix. Schubdruck jeweils 0,995. Offline-Pause und Tastendruck: Kontext angehalten, Gain 0. Fortsetzen: Gain 0,55. Stumm: Messwert 0. Nach Freigabe: Kontext geschlossen. Alle sechs Kameras durchgeschaltet. Der Testseite fehlte zuvor das Icon; die HTML-Seite ist jetzt eigenständig und die Konsole fehlerfrei.

## Grenzen

Software-Rendering und gemessene Audiopuffer sind keine Aussage über Hardware-FPS oder subjektiven Klang. Keine vollständige Runde von Hand, kein Hörtest mit zwei lokalen Spielern, keine echte LAN-Partie. Offene Hörprobe: [TODO](handbuch/aufgaben.md), Abschnitte 1 und 12.
