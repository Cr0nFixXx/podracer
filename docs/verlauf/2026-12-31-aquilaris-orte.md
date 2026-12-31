# Aquilaris: vier neue Erzählorte an Ufer und Wasser

31.12.2026, Schritt 2PC, Sitzung 59 (Agent 9D). [Stand](../../STATE.md) · davor: [Ilum, Oovo IV und Mustafar](2026-12-31-ilum-oovo-mustafar-orte.md).

## Ergebnis

Vier neue Bauteile aus Blender, jedes dreimal, keines auf beiden Strecken. Eigene Entwürfe in den Stoffen, die es auf der jeweiligen Strecke schon gab.

![Zwölf Orte aus Fahrersicht](2026-12-31-aquilaris-orte/orte.jpg)

| Strecke | Ort | Geschichte | Dreiecke |
|---|---|---|---:|
| Aquilaris-Küstenlauf | Schneckenhof | Gehäuse von 17 m, vom Sturm an Land geworfen. Eine Familie hat eine Wand in die Mündung gezogen und wohnt darin | 49.700 |
| Aquilaris-Küstenlauf | Bergefloß | Im Tretrad laufen zwei Leute und heben die Glocke, an Deck liegen Funde aus der versunkenen Stadt. Schwimmt, wo das Wasser tief genug ist | 24.900 |
| Hufeisenriff-Sprint | Korallenschule | An Bögen hängen junge Korallen, bis sie groß genug für das Riff sind, in der Mitte der Mutterstock | 68.900 |
| Hufeisenriff-Sprint | Tauchboot | Auf das Riff gelaufen und gebrochen. Das Heck gehört schon der Koralle, vorn lagern die Gärtner ihr Werkzeug | 39.300 |

## Was geändert ist

1. **Bauteile** in [aquilaris.py](../../tools/blender/aquilaris.py), Bausatz `aquilaris.json` 8,7 statt 7,1 MB. Alte Teile und Stoffe unverändert.
2. **Zwölf Standorte** in `extra` von [aquilaris.ts](../../src/game/courses/aquilaris.ts), dort, wo vorher im Umkreis von 26 bis 130 m nichts stand.

## Wie geprüft

Alle zwölf Orte aus der Nähe angesehen (GPU-Sandbox, Ultra, WebGPU, Tag), Modultest `Aquilaris: towers …` erweitert (jeder Ort mindestens dreimal, keiner in einer Fahrbahn, keiner auf beiden Strecken), Pflichtlauf siehe [Stand](../../STATE.md).

## Offen

1. Die Physik kennt die Orte nicht, sie stehen außerhalb der Streckengrenze.
2. Sturm, Nacht und WebGL2 nicht angesehen.
3. **Bildrate:** Hufeisenriff-Sprint 58,9 → 60,3 ms je Bild, längstes Einzelbild 100 → 100 ms (Ultra, 1920 x 1080, GPU-Sandbox, je ein Lauf, alt `1184966` gegen neu). Küstenlauf und Ladezeit sind nicht gemessen.
