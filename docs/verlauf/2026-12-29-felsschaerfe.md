# Fels und Berge bleiben jetzt auch in der Ferne scharf

29.12.2026, Schritt 2LZC, Sitzung 47 (Agent 9D). [Stand](../../STATE.md) · [Regeln für Grafik](../regeln/grafik.md) · Anlass: Rückmeldung in Issue #37, „Die Fels/Bergtexturen sehen noch sehr unscharf aus“.

![Je Paar links vorher, rechts nachher, 100 %, Ultra](2026-12-29-felsschaerfe/vorher_nachher.jpg)

## Ursache

Das Felsfoto lag überall in derselben Größe, 19 m je Bild. Aus 200 m Abstand trifft ein Pixel mehr als zehn Bildpunkte davon, übrig blieb ihr Mittelwert. Ab 40 m blendete der Shader deshalb ganz auf weiches Rauschen um.

## Was neu ist

| Bereich | Umsetzung | Wo |
|---|---|---|
| Fels | Das Foto wächst mit der Entfernung, ein Pixel trifft immer etwa einen Bildpunkt. Aus der Nähe wird es feiner (4,75 m je Bild), am Gipfel gröber (bis 1,2 km) | `render/crag.ts` (neu) |
| Übergang | Zwei Größen lösen sich nach der Höhe des Reliefs ab. Fugen und Kanten bleiben dabei hart | `crag` |
| Relief | Licht auf Simsen und in Klüften bis 5 km, unter Schnee ausgeblendet | `terrainMaterial.ts` |
| Schnee | Liegt auf den Simsen des Reliefs statt auf Rauschflecken | `coldFace` in `render/glacier.ts` |

Gilt für beide Strecken auf Ando Prime und für die Kalkwände auf Baroonda. Keine zusätzliche Textur. In „Niedrig“ bleibt der alte Weg.

## Geprüft und nicht geprüft

- **Gesehen, GPU-Sandbox, Ultra:** sechs Blicke je Eisstrecke, vorher und nachher an derselben Stelle.
- **Pflichtprüfungen:** Tabelle CHECKS in [STATE.md](../../STATE.md).
- **Nicht gemessen:** Bildzeit. Je Felspixel sind es zwölf statt sechs Texturzugriffe, das gehört in 4C.
- **Nicht umgestellt:** Wüste, Malastare, Mustafar, Aquilaris, Oovo IV und Ilum. Ein Eintrag in `CRAGGY` (`world.ts`) schaltet es je Welt ein, danach Bilder prüfen.
