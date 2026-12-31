# Wüste: sechs neue Erzählorte an den drei Strecken

31.12.2026, Schritt 2KZI, Sitzung 59 (Agent 9D). [Stand](../../STATE.md) · davor: [Aquilaris](2026-12-31-aquilaris-orte.md).

## Ergebnis

Sechs neue Bauteile aus Blender an 13 Stellen, keines auf zwei Strecken. Eigene Entwürfe in den Stoffen, die es dort schon gab.

![Zwölf der 13 Orte aus Fahrersicht](2026-12-31-wueste-orte/orte.jpg)

| Strecke | Ort | Geschichte | Stellen | Dreiecke |
|---|---|---|---:|---:|
| Boonta-Kessel | Zerlegeplatz | Rumpfstück des Erzfrachters auf Böcken, es wird in Platten geschnitten und sortiert verkauft | 2 | 64.100 |
| Boonta-Kessel | Tiefbrunnen | Der Ring aus einem Triebwerk dreht eine Kette aus Behältern, ein alter Pumpenmotor treibt ihn an | 2 | 43.600 |
| Mos-Espa-Arena | Tonwerk | Zwei Flaschenöfen mit Gebläse und Ringleitung, Trockengestelle, ein Haufen Fehlbrände | 2 | 48.000 |
| Mos-Espa-Arena | Windorgel | Fünfzehn Tonpfeifen, die im Sturm klingen. Zwei sind zerbrochen, eine liegt daneben | 1 | 35.000 |
| Dünenpass-Sprint | Sturmbunker | Kuppel der Sturmwache, halb verweht, die Glocke steht draußen | 3 | 21.700 |
| Dünenpass-Sprint | Sandzug | Zugmaschine mit Drucktank und Anhänger, vom Pass abgekommen, der letzte Wagen kippte | 3 | 81.600 |

## Was geändert ist

1. **Bauteile** in [tatooine.py](../../tools/blender/tatooine.py), Bausatz `tatooine.json` 5,9 statt 4,2 MB. Alte Teile und Stoffe unverändert.
2. **Standorte** in `landOf` von [tatooine.ts](../../src/game/courses/tatooine.ts), am Ende jeder Strecke. Alles, was vorher dort stand, bleibt an seinem Platz.
3. **Felstisch:** Bis auf den Sandzug steht jeder Ort auf einem eigenen, drei Meter hohen Tisch aus Fels. Ohne ihn verdeckten die Felskanten der Schlucht die Hälfte.

## Unterwegs behoben

- Sandzug und Tiefbrunnen sahen im ersten Entwurf nach Planwagen und Mühle aus. Der Zug fährt jetzt auf Walzenrädern, der Brunnen läuft über Triebwerksring und Motor.
- Von 18 geplanten Stellen fielen fünf weg: vier lagen hinter Felswänden, an einer war kein Platz.

## Wie geprüft

Alle 13 Orte aus der Nähe angesehen (GPU-Sandbox, Ultra, WebGPU, Tag). Neuer Modultest `desert: each of the six places …`, dazu die 24 Modultests zur Wüste. Pflichtlauf siehe [Stand](../../STATE.md).

## Offen

1. Das Tonwerk bei 38 % der Arena steht im Schatten weit weg und ist nur schwach zu sehen.
2. Die Physik kennt die Orte nicht, sie stehen außerhalb der Streckengrenze.
3. Sandsturm, Nacht und WebGL2 nicht angesehen.
4. **Bildrate:** Dünenpass-Sprint 57,9 → 57,8 ms je Bild, längstes Einzelbild 100 → 117 ms (Ultra, 1920 x 1080, GPU-Sandbox, je ein Lauf, alt `1184966` gegen neu). Die beiden anderen Strecken und die Ladezeit sind nicht gemessen.
