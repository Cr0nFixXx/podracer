# Leistung und Ladezeit

30.12.2026, Sitzungen 53 bis 55. [Stand](../../STATE.md) · [Rückmeldung des Auftraggebers in #33](https://github.com/Cr0nFixXx/podracer/issues/33)

Anlass: „unspielbar auf Ultra und Extrem“, 10 bis 15 Bilder pro Sekunde auf einer RTX 4090, dazu eine falsche FPS-Anzeige.

## Ergebnis

Alle Werte von der GPU-Sandbox (Radeon Pro VII, 860 von 1.700 MHz, Xeon). Sie ist deutlich langsamer als der Rechner des Auftraggebers.

| Boonta-Kessel, Ultra | Vorher | Jetzt |
|---|---:|---:|
| Dreiecke je Durchgang | 48,6 Mio. | 9,9 Mio. |
| Objekte je Bild | 1.700 bis 2.900 | 700 bis 920 |
| Prozessorzeit je Bild | 82 ms | 18 bis 24 ms |
| Bildzeit in voller Fahrt, 150 % Auflösung | nicht gemessen | 55 bis 69 ms |
| Bildzeit in voller Fahrt, 100 % Auflösung | nicht gemessen | 35 bis 48 ms |
| Ladezeit Boonta-Kessel | 214 s | 124 s |
| Ladezeit Dünenpass-Sprint | 187 s | 109 s |

## Was gebremst hat

1. **Zu viele Dreiecke:** Schwere Teile haben jetzt gröbere Fassungen, deren Fehler unter einem Bildpunkt bleibt (`meshLevels.ts`, `levelBake.ts`). Felsen außerhalb des Blickfelds werden nicht gezeichnet (`rockKit.ts`).
2. **Zu viele Einzelobjekte:** Three.js bereitet jedes Objekt in jedem Durchgang neu vor, 30 µs pro Stück. Was stillsteht und dasselbe Material hat, geht jetzt als eine Gruppe durch und liegt in wenigen großen Puffern (`render/herd.ts`, nur WebGPU).
3. **Zu viele Bildpunkte:** Ultra und Extrem rechneten mit 150 % Auflösung, auf einem 1440p-Bildschirm intern 3840 x 2160. Beide stehen jetzt auf 100 %, gespeicherte Profile bekommen das einmalig (`GFX_REV` 7). Der Regler geht weiter bis 150 %.
4. **FPS-Anzeige:** Sie konnte nie unter 20 fallen, weil sie die begrenzte Spielzeit zählte. Sie zählt jetzt echte Bildzeit.

## Ladezeit

| Schritt | Vorher | Jetzt | Wie |
|---|---:|---:|---|
| Felswände | rund 40 s | 0,01 s Wartezeit | Bis zu acht Worker bauen sie ab dem Klick auf das Rennen (`wallCrew.ts`, `wallWorker.ts`) |
| Felsen im Boden verankern | 45 s | rund 7 s | Höhenabfragen viermal so schnell (`roundOf`, `farOf` in `terrain.ts`), kleine Steine mit fünf statt 196 exakten Proben |
| Detailstufen | 32 s | 20 s | Die Worker rechnen die Stufen der Wände gleich mit |

Die Wände aus den Workern sind mit denen aus einem einzigen Durchlauf **bitgleich** (Prüfsumme über alle Ecken, Dreiecke, Steine und Fugen, Boonta und Frostspalt). Auch die schnellere Höhenabfrage liefert auf sieben Strecken an je 270.400 Punkten dieselbe Prüfsumme.

## Offen

- Bildrate und Ladezeit auf der RTX 4090. Das kann nur der Auftraggeber messen.
- Verbleibende Ladezeit auf Boonta: Texturen und Gelände 18 s, Strecke 13 s, Terrain 10 s, Streckendetails rund 20 s.
