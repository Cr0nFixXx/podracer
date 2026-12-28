# Pod-Schmiede: Vertex-Vertrag in zwei Stufen, vierte Detailstufe als neues Feld

Stand 26.12.2026, Teil 3, Schritt 3A.

## Ausgangslage

Die Pod-Schmiede (`src/game/forge/`, aus `reference/pod-demo/src/engine/geo.ts`) liefert je Vertex `position`, `normal`, `uv` (metrisch, 1 UV = 1 m) sowie `tint` und `mask` (Kante, Vertiefung, Hitze, Werkstoffart). Die heutigen Pod-Module (`podKit.ts` und alles darauf) liefern `position`, `normal`, `uv` (in Kacheln zu `TILE` = 2,4 m) und `aLiv` (Umfang, Länge, Livreemodus). Der Rumpfshader (`podMaterials.ts`) liest `aLiv`, nicht `mask`.

Ein `PartBuilder`-Eimer lässt sich nur zusammenführen, wenn alle Geometrien dieselben Attribute tragen. Ein Eimer mit abweichenden Attributen verschwindet beim Zusammenführen, das gilt als Fehler (`docs/regeln/pods.md`).

## Entscheidung

1. **Stufe 1 (3A, jetzt, rein additiv).** `forge/bridge.ts` (`legacyAttrs`) entfernt `tint`/`mask` und rechnet die UVs auf `TILE` um. `PartBuilder.addForge(key, geometry, matrix?, modus)` ruft sie auf und übergibt an `add`. Eine Schmiedegeometrie je `MatKey`, der Werkstoff kommt aus dem Eimer. Kein vorhandenes Modell ändert sich, das Audit bleibt bit-gleich.
2. **Stufe 2 (3B).** Sobald `hullMaterial` die Masken liest, tragen **alle** Geometrien eines Eimers `tint` und `mask` (Altteile mit neutralen Vorgaben), und `addForge` reicht sie durch. Bis dahin gehen Kanten-, Vertiefungs- und Hitzemasken nicht in den Rumpfshader ein.
3. **Vierte Detailstufe (umgesetzt in 3A-3).** `settings.ts` ist geteilt: „Nur neue Felder ergänzen“. Die Spanne von `geometry` (1 bis 3) bleibt. Die Stufe kommt als **neues** Feld `podGeoExtra` (0 oder 1; Niedrig, Mittel, Hoch 0, Ultra und Extrem 1), die Segmentzahl der Stufe 4 steht in `podAssembly.ts` (`segFor(4, false)` = 64). `podQuality(gfx)` ergibt 4, wenn `geometry` 3 ist und `podGeoExtra` 1. `GFX_REV` bleibt: ein als Ultra oder Extrem gespeichertes Profil ohne das Feld bekommt die Stufe in `sanitizeGfx` ohne Revisionssprung, so gibt es keinen Konflikt mit Teil 2.

   *Umsetzung.* Die Baugruppen haben für „Ultra“ feste Umfangszahlen (96, 72, 64 …), `seg` allein bringt auf Stufe 4 nur +7,5 % Dreiecke (Cinder). Darum skaliert `withTess` in `podKit.ts` die Umfangszahlen von `cyl`, `torus`, `tube`, `lathe` und `loft` mit seg/40, **nach Radius gewichtet**: Schrauben und Haarschläuche (unter 3 cm) behalten ihre Zahl, Gehäuse, Düsen und Ringe (ab 15 cm) bekommen den vollen Faktor, dazwischen linear. Die Mehrdreiecke landen dort, wo die Silhouette sie zeigt. Ein pauschaler Faktor hätte das 500.000-Budget gesprengt (`gasvaro` mit Anbausatz 604.642). Bis Stufe 3 ist der Faktor 1, `pods-baseline.json` bleibt bit-gleich.

   *Alternativen.* Alle rund 70 festen Zähler in zwölf Dateien einzeln auf `seg` umstellen: viel Streuung, und 3C bis 3MZ ersetzen große Teile dieser Baugruppen ohnehin durch Schmiedeteile. Gegner auf Stufe 4: nicht nötig, ihre Zusatzstufe ist die mittlere Stufe aus 3A-4.

## Folgen

- Neue Bauteile (Platten mit Fase, Lamellen, Scharniere, Schrauben) sind sofort im bestehenden Aufbau nutzbar, auch innerhalb von `brk(id, …)`.
- Zwischen Stufe 1 und 2 sehen Schmiedeteile im Spiel noch nicht abgenutzter aus als Altteile. Das ist erwartet und kein Fehler der Geometrie.
- Beim Wechsel auf Stufe 2 muss jeder Eimer einheitlich umgestellt werden, sonst greift die Zusammenführung nicht. Der Test `pods: forge bridge …` deckt den heutigen Vertrag ab und wird dann angepasst.

## Nachtrag 3B-1 (28.12.2026): Stufe 2 umgesetzt

Die Daten sind da, der Shader liest sie ab 3B-2. `PartBuilder` ergänzt jede Geometrie auf `aTint` und `aMask` (RGBA8, normalisiert), `addForge` reicht `tint` / `mask` unter diesen Namen durch (`forge/bridge.ts`, `contractAttrs`). Altteile tragen `aTint = (255, 255, 255, 0)` und `aMask = 0`; **Alpha 0 in `aTint` bedeutet „keine Schmiededaten“**, die Brücke hebt eine Schmiede-Rauheit von 0 auf 1. Die Mittelstufe der Gegner (`frozen`) trägt beide Attribute mit; `flapHardware` und `rams` (eigene Materialien) bleiben bei den vier alten Attributen, bis 3C sie neu baut. Kosten: 8 Byte CPU-Speicher je Vertex (größter Pod 2,70 MiB), keine Vertex-Puffer und keine Zeichenaufrufe, solange kein Shader die Attribute liest (Three.js bindet nur, was der Shader benutzt). Messung und Test: [3B-1](../verlauf/teil3/3B-1.md).
