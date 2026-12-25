# Spiegelungen (1J)

25.12.2026, Sitzung 10. [Stand](../../STATE.md) · [Plan](../../PLAN.PART1.md) · [Regeln](../regeln/grafik.md)

## Ergebnis

1. **Spiegelungen sind Teil des Materials.** Die Strahlen laufen vor dem Hauptbild durch das vorige, an die neue Lage gerückte Bild. Jede Fläche antwortet mit ihrer eigenen Stärke, Farbe und Rauheit ([mirror.ts](../../src/game/render/mirror.ts)). Die alte Kette legte sie über das fertige Bild.
2. **Im Tunnel spiegelt sich der Tunnel:** Wände, Boden, Lampenreihe und durch die Öffnung der Himmel ([room.ts](../../src/game/render/room.ts)). Der Raum wird aus dem Streckenverlauf berechnet, mit Kurve und Steigung. Er kostet keine Textur, und die Lampen wandern beim Durchfahren über die Hülle.
3. **Seen** behalten ihre eigene Spiegelebene.
4. **Güte und Auflösung** der Spiegelungen sind getrennt einstellbar (`reflQuality`, `reflRes`).

## Abnahme

`node tools/harness/spiegel.mjs`, rund eine Minute, WebGPU und WebGL2 mit gleichen Werten:

| Messung | Wert | Grenze |
|---|---:|---:|
| Himmel in einer Chromkugel im Tunnel | 0,6 % | 4 % |
| Himmelslicht auf trockenem Fels im Tunnel | 0,1 % | 6 % |
| Trockener Fels vor roter Leuchtwand, mit gegen ohne Spiegelung | 0,0 | 1,5 |
| Nasser Boden vor roter Leuchtwand, mit gegen ohne Spiegelung | 115 | mindestens 12 |

![Links im Tunnel, rechts ohne Raum, Himmel magenta](2026-12-25-spiegelungen/kugeln.jpg)
![Tunnel auf boonta](2026-12-25-spiegelungen/tunnel_boonta.jpg)
![Regen auf malastare](2026-12-25-spiegelungen/regen_malastare.jpg)
![See auf jungle](2026-12-25-spiegelungen/see_jungle.jpg)
![Eis auf frost](2026-12-25-spiegelungen/eis_frost.jpg)

## Gefundener Fehler

Geänderte Raumwerte kamen bei Materialien ohne eigene Nodes nicht an. Polierte Teile der Pods hätten den Raum behalten, in dem sie zuerst gezeichnet wurden. Three.js erneuert Werte je Objekt nur, wenn das Material selbst Nodes hat. Werte für `scene.environmentNode` und andere szenenweite Nodes gehören deshalb in die `renderGroup`.

## Grenzen

- Der Raum ist ein Kasten, der Kurve und Steigung folgt. Gewölbe und Felsnischen sind darin nicht abgebildet.
- Spiegelungen im Bild zeigen nur, was im Bild ist. Dahinter tritt die Umgebung ein.
