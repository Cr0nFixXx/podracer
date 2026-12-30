# Abnahme Teil 2

30.12.2026, Schritt 2S, Sitzung 52 (Agent 9D). [Stand](../../STATE.md) · Vorgaben: [Teil 2](../../PLAN.PART2.md).

![Alle 17 Strecken, je vier Blicke aus Fahrersicht, gleichmäßig über die Strecke verteilt, Ultra, Tag](2026-12-30-abnahme-teil2/strecken.jpg)

| Punkt aus 2S | Stand |
|---|---|
| Alle 17 Strecken mit je vier Ansichten | erledigt, Bogen oben |
| `npm run check` | grün auf `1e84b74`: 552 Modultests, 17 Strecken, Pods, Netztest |
| Ganze Runde je Planet auf WebGPU | erledigt auf `1e84b74`, acht von acht, siehe unten |
| Je Planet eine Strecke auf WebGL2 | erledigt: Mos-Espa-Arena, Heulerschlucht, Kronendach-Ring und Oovo-IV-Gefängnis, je 12 s ohne Fehler und je drei Bilder. Ilum, Aquilaris, Malastare-100 und Aschefall-Sprint waren schon gesehen |
| Speicherbudget aus 1I | gemessen, **überschritten**: Arbeitskopie 116 MB statt 50, `.git` bei einem einzigen Commit 97 MB statt 65. 45 MB davon sind Bausätze aus Blender. Der Auftraggeber hat Dateigrößen ausdrücklich freigegeben (28.12.2026). Folge: `.git` übersteht keinen Neustart der Agenten-Sandbox, nach jedem Schritt pushen |
| Regeln, Begriffe, Verlauf | erledigt |

Die Vergleichswerte in PLAN.PART2 gelten für die Breiten der umgebauten Strecken nicht mehr. Verlauf, Fahrwerte und Reihenfolge sind unverändert.

## Befliegbare Flüsse am Dschungelfluss-Sprint (2OC, Issue #39)

![Flussläufe aus Fahrersicht](2026-12-30-abnahme-teil2/fluss.jpg)

## Ganze Runden, je Planet eine

![Je Zeile eine Strecke, Bilder alle 13 s](2026-12-30-abnahme-teil2/runden.jpg)

Autopilot, Stufe Hoch, 960 x 540, Tag, klares Wetter, vier Simulationsschritte je Bild. Kein Absturz und keine Meldung auf allen acht Strecken.

| Strecke | Rundenzeit | Strecke | Rundenzeit |
|---|---:|---|---:|
| Boonta-Kessel | 112,0 s | Dschungelfluss-Sprint | 110,0 s |
| Frostspalt-Ring | 134,6 s | Aquilaris-Küstenlauf | 104,7 s |
| Malastare-100-Sprint | 107,1 s | Henker-Sprint | 79,0 s |
| Aschefall-Sprint | 102,3 s | Kristallschlucht-Sprint | 128,2 s |

Nicht geflogen: Nacht, Sturm und die Nebenstrecken.

## WebGL2

![Mos-Espa-Arena, Heulerschlucht, Kronendach-Ring, Oovo-IV-Gefängnis, Stufe Hoch](2026-12-30-abnahme-teil2/webgl2.jpg)

Der helle Keil auf dem Schnee der Heulerschlucht (zweite Reihe, Mitte) ist Sonne zwischen zwei Bergschatten. Der Stand vor der Beschleunigung (`5f6be6b`) zeigt an dieser Stelle dasselbe Bild: 53 dB auf WebGL2, 49,5 dB auf WebGPU.
