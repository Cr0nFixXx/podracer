# Pod-Schmiede: Vertex-Vertrag in zwei Stufen, vierte Detailstufe als neues Feld

Stand 26.12.2026, Teil 3, Schritt 3A.

## Ausgangslage

Die Pod-Schmiede (`src/game/forge/`, aus `reference/pod-demo/src/engine/geo.ts`) liefert je Vertex `position`, `normal`, `uv` (metrisch, 1 UV = 1 m) sowie `tint` und `mask` (Kante, Vertiefung, Hitze, Werkstoffart). Die heutigen Pod-Module (`podKit.ts` und alles darauf) liefern `position`, `normal`, `uv` (in Kacheln zu `TILE` = 2,4 m) und `aLiv` (Umfang, Länge, Livreemodus). Der Rumpfshader (`podMaterials.ts`) liest `aLiv`, nicht `mask`.

Ein `PartBuilder`-Eimer lässt sich nur zusammenführen, wenn alle Geometrien dieselben Attribute tragen. Ein Eimer mit abweichenden Attributen verschwindet beim Zusammenführen, das gilt als Fehler (`docs/regeln/pods.md`).

## Entscheidung

1. **Stufe 1 (3A, jetzt, rein additiv).** `forge/bridge.ts` (`legacyAttrs`) entfernt `tint`/`mask` und rechnet die UVs auf `TILE` um. `PartBuilder.addForge(key, geometry, matrix?, modus)` ruft sie auf und übergibt an `add`. Eine Schmiedegeometrie je `MatKey`, der Werkstoff kommt aus dem Eimer. Kein vorhandenes Modell ändert sich, das Audit bleibt bit-gleich.
2. **Stufe 2 (3B).** Sobald `hullMaterial` die Masken liest, tragen **alle** Geometrien eines Eimers `tint` und `mask` (Altteile mit neutralen Vorgaben), und `addForge` reicht sie durch. Bis dahin gehen Kanten-, Vertiefungs- und Hitzemasken nicht in den Rumpfshader ein.
3. **Vierte Detailstufe.** `settings.ts` ist geteilt: „Nur neue Felder ergänzen“. Die Spanne von `geometry` (1 bis 3) bleibt. Die Stufe kommt als **neues** Feld in einer eigenen Zeile, die Segmentzahl der Stufe 4 steht in `podAssembly.ts`. Das Feld entsteht erst mit Schritt 4 von 3A.

## Folgen

- Neue Bauteile (Platten mit Fase, Lamellen, Scharniere, Schrauben) sind sofort im bestehenden Aufbau nutzbar, auch innerhalb von `brk(id, …)`.
- Zwischen Stufe 1 und 2 sehen Schmiedeteile im Spiel noch nicht abgenutzter aus als Altteile. Das ist erwartet und kein Fehler der Geometrie.
- Beim Wechsel auf Stufe 2 muss jeder Eimer einheitlich umgestellt werden, sonst greift die Zusammenführung nicht. Der Test `pods: forge bridge …` deckt den heutigen Vertrag ab und wird dann angepasst.
