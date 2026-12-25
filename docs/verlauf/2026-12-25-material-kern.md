# Material-Kern: Boden mit echter Tiefe

25.12.2026, Sitzung 9. [Stand](../../STATE.md) · [Plan 1H](../../PLAN.PART1.md) · [Regeln Grafik](../regeln/grafik.md)

## Ergebnis

Alle 25 Untergründe, das Gelände, Fels und Höhlen laufen in der neuen Kette über einen gemeinsamen Material-Kern (`src/game/render/surface.ts`). Er ist eingeschaltet, `core=0` zeigt in der Prüfseite den alten Boden.

| Baustein | Wirkung |
|---|---|
| Relief mit Selbstschatten | Steine, Risse und Mulden haben Tiefe und werfen Schatten, bis 25 m |
| Ruhiger Glanz | nasser Fels und Wasser flimmern bei Fahrt nicht mehr |
| Verdeckung in Vertiefungen | Ritzen spiegeln keinen Himmel |
| Laufspuren | dunkle, glattere Bahnen an steilem Fels |
| Nässe | poröser Boden dunkelt stark nach, dichter Stein kaum. Gelände wird im Regen so nass wie die Piste, mit Pfützen auf ebenen Flächen |

| Ohne (oben) und mit Relief (unten) | Startplatz boonta |
|---|---|
| ![Boden aus 1 m Höhe](2026-12-25-material-kern/relief_ohne_mit.jpg) | ![Startplatz](2026-12-25-material-kern/boonta_start.jpg) |

| Startplatz frost, Eis | Küstenwelt, trocken (oben) und im Regen (unten) |
|---|---|
| ![Eis](2026-12-25-material-kern/frost_start.jpg) | ![Pfütze im Gelände](2026-12-25-material-kern/regen_trocken_nass.jpg) |

## Zwei Befunde

1. **Das Relief war zu flach, weil die Höhenkarten kaum genutzt werden.** Lockerer Boden belegt nur 0,39 bis 0,56 des Bereichs, Geröll 0,46 bis 0,64. Aus 5 cm wurden 8 mm. `heightSpan` misst den genutzten Bereich je Textursatz beim Laden und spreizt ihn.
2. **Drei ungültige Shader sind vor dem Rendern aufgefallen.** `shaderlimits.ts` zeichnet jetzt jeden Untergrund fest und mit weichem Rand, dazu Piste, Fels und die fünf Flüssigkeiten. Ursache war jedes Mal dieselbe: ein Wert der Oberfläche fragte die fertige Normale ab, während sie noch entstand. Der Kern nimmt im Gelände nur noch die Normale der Geometrie.

## Abweichungen vom Plan

- **Schritte im Relief:** 10 im Gelände, 8 bis 16 auf Piste und Fels statt 8 bis 48. Das ganze Bild braucht auf der RTX 4090 schon 20,8 ms, das Ziel für Ultra sind 8,3 ms. Mehr Schritte erst nach 4B und 4C.
- **Kantenabrieb und Rost** gehören zu Metall und Lack und laufen in 3B.
- **Kosten auf der Grafikkarte** sind nicht gemessen, die Render-Sandbox hat keine. `npm run proben 1H` misst sie auf der RTX 4090 und zeigt dabei, welcher Durchgang die 20,8 ms je Bild braucht.

## Render-Sandbox

4 Kerne, 16 GB, keine Grafikkarte. Eine Sitzung mit 1K-Texturen und voller Güte braucht 5 bis 8 min bis zum ersten Bild, danach 1 bis 3 min je Bild. Auf der alten Sandbox brach dieselbe Probe dreimal wegen Speichermangel ab. [Einrichtung](../regeln/tests.md)
