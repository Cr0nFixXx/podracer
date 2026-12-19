# Streckentexturen und Reflexionen (2026-12-14)

## Auftrag
Die Wiederholungen der Streckentexturen verdecken und die Strecken abwechslungsreicher machen. Spiegelungen waren unscharf und wirkten wie Glitzern.

## Änderungen

### Weniger sichtbare Kacheln
- Boden- und Straßenmaterialien lesen dasselbe PBR-Set zweimal: einmal normal, einmal gedreht in einem abweichenden Maßstab. Das Muster wiederholt sich dadurch nicht mehr im quadratischen Raster; es kostet keine zusätzlichen Texture-Bindings.
- Die Grund-UV wird mit der vorhandenen Makrotextur leicht verzerrt. Damit laufen Kanten und Steine nicht mehr parallel durch die ganze Fläche.
- Ein großer, weicher Kontrast- und Farbtonshift variiert trockene und mineralreiche Böden. Dazu kommen verriebene, matte Bereiche mit anderer Rauheit.
- Mit der Mikrotextur erhöhte sich die Nahdetailstufe von Straßen und Landschaften. Die Boden-Geometrie nutzt ebenfalls zwei Skalen für Farbe und Normale.
- Texturproben und Kachelmaße pro Untergrund bleiben unverändert; vorhandene Streckenlayouts und Kollisionen ändern sich nicht.

### Schärfere, ruhigere Reflexionen
- SSR nur noch für Flächen mit niedriger Rauheit: Pfützen, Eis, poliertes Metall. Rauher Sand und Kies werden schon in der Reflexionsmaske verworfen und können nicht mehr glitzern.
- Höhere Ray-Qualität, größere Reflexionsintensität und ein engeres Rand-Ausblenden. Die Distanzmaske verhindert das vorherige weiche Auslaufen im Fernbereich.
- Glitzerkörner sind deutlich sparsamer, kleiner und nur bis 24 m sichtbar. Die Mindestrauheit steigt von 0.3 auf 0.44. Auf Schnee entfällt ein Teil der spiegelnden Spitzen.
- Pfützen sind etwas klarer (Rauheit 0.055 statt 0.07).

## Geprüft
- `npm run check`: 276 Unit-Prüfungen, Audit aller 16 Pods, Simulation aller 17 Strecken und Online-Check grün.
- Boonta-Kessel im Harness mit WebGL 2, Ultra-Shader, Dynamik und SSR: Shader kompilieren ohne Konsolenfehler (227 Programme), Szene gerendert. Ein zweiter Lauf mit einer Nahaufnahme der Strecke kompilierte ebenfalls ohne Fehler.
- Zusätzlich nachgezogen: Der rotierende zweite Satz nutzt bei Straßen und Landschaft dieselben Helligkeits-, Farbton- und Rauheitsänderungen; spiegelnde Leitplanken, Kerben und Träger bleiben die einzigen glänzenden Streckenteile außer nassem Grund und Eis.
- Keine Spielregeln, Kollisionen oder Streckendaten geändert.

## Nicht geprüft
- Bildrate und Reflexionsschärfe auf echter GPU. Die Sandbox rendert per SwiftShader.
- Sichtprüfung aller 17 Streckenwelten.

## Git
- Der Sandbox wurde zwischen den Sitzungen ohne Git-Metadaten zurückgesetzt. Dateien und Spielstand sind vollständig, die vorherigen lokalen Commits sind in dieser Umgebung jedoch nicht vorhanden. Kein Push.
