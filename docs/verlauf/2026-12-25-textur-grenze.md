# Durchsichtiger Boden: die siebzehnte Textur

25.12.2026, Sitzung 7. [Stand](../../STATE.md) · [Regeln für Prüfungen](../regeln/tests.md) · [Vorheriger Bericht](2026-12-25-bildproben-und-boden.md)

## Ergebnis

1. **Ursache:** WebGPU erlaubt 16 Texturen je Shader-Stufe. Das Gelände band mit Farbstreuung (SSGI) 17. Ein Material über der Grenze wird nicht gezeichnet, man sieht den Dunst dahinter.
2. **Woher die 17 kommen:** 10 eigene Karten, Umgebung, Streutabelle, Sonnenschatten, Verdeckung, **zwei Schattenlampen des Rennens** (`raceLights.ts`, ab Schattenstufe 2) und Farbstreuung.
3. **Umfang:** 8 der 9 Welten waren betroffen, nicht nur boonta. Nur `lava` lag bei 16.
4. **Behoben:** Farbstreuung, Verdeckung und Kontaktschatten teilen sich eine Textur. Boden, Geröll, Senke und Fels sind Ebenen gemeinsamer Texturen.

| Gelände, Ultra mit SSGI | Texturen |
|---|---:|
| vorher | 17 |
| gemeinsame Textur für Licht und Verdeckung | 16 |
| dazu Bodenarten als Ebenen | 12 |

![Startplatz boonta mit SSGI und Sandsturm, Software-Renderer](2026-12-25-bildproben/boonta_start_ssgi_behoben.jpg)

## Warum frühere Prüfungen es nicht fanden

- `ultra` setzte in der Prüfseite `ssgi=1` wieder auf `false`.
- Die Prüfseite erzwang Schattenstufe 1. Dort werfen die beiden Lampen keine Schatten, es fehlten zwei Texturen in der Zählung.
- `limits` lud bei gleicher Strecke die Welt nicht neu und maß zweimal dasselbe.

Alle drei Punkte sind behoben. `tools/ci/shaderlimits.ts` zählt jetzt in `npm run check` jede Welt mit den teuersten Einstellungen, in 5 s und ohne Browser. Auf dem alten Stand schlägt die Prüfung an.

## Zweiter Fehler: Eis, Malastare, Ilum

Die neue Prüfung fand denselben Fehlertyp im Ausgangsstand `5556ebe`: Auf `ice`, `malastare` und `crystal` vergab der Geländeshader der neuen Kette einen Namen doppelt, auch ohne SSGI. WebGPU weist einen solchen Shader ab. Ursache war eine Zeile, die beim Bau der Normale die Steilheit aus `normalWorld` las. Sie nimmt jetzt die Normale der Geometrie. Auf einer Grafikkarte ist das noch nicht nachgesehen.

## Material-Kern: gebaut, ausgeschaltet

`render/surface.ts` enthält Bodenrelief mit Selbstschatten bis 25 m und eine Glanz-Kantenglättung. Die Bildprobe fand einen ungültigen Shader (Namen doppelt vergeben), der das Gelände erneut hätte verschwinden lassen. Behoben. Die Texturprüfung erkennt solche Shader jetzt in einer Sekunde. Eine fertige Bildprobe fehlt, der Speicher der Sandbox reichte nicht. Bis dahin nutzt das Spiel den Kern nicht.

## Build

`npm run build` brach zweimal mit Exit 137 ab, der Node-Prozess lag bei 1,32 GB. Mit `.npmrc` (`--max-semi-space-size=1`) liegt die Spitze bei 1,26 GB, zwei Läufe hintereinander bestanden. Mit 4 MB brach einer von zwei Läufen ab. Der große Check wird mit 1 MB deutlich langsamer, der Aufruf dafür steht in den [Regeln](../regeln/tests.md).
