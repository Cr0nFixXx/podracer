# Zerbrechliches: Hindernisse, Geländer, Trümmer

26.12.2026, Schritt 2H. [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md)

## Ergebnis

1. **Neun Objektarten statt Streifenkiste mit Leuchtkugel:** Frachtstapel, Fässer, Rohrbündel, Holzstapel, Bojen, Eisblöcke, Kristallgruppe, Felsbrocken und Geländer. Jede Welt hat ihre eigene Fracht. Dazu Kanister und Poller, die schon der Fahrtwind umwirft, und ein Warnkranz an den festen Säulen.
2. **Jedes Objekt besteht von Anfang an aus seinen Teilen** (12 bis 25). Beim Treffer wird nichts ausgetauscht, die Teile beginnen sich zu bewegen und bleiben bis zum Rennende liegen.
3. **Online liegt auf jedem Rechner derselbe Haufen.** Übertragen wird nur der Treffer, gerechnet wird überall gleich.
4. **Fahrverlust unverändert:** `physics.ts` ist nicht angefasst. Gemessen im laufenden Spiel: 105,5 auf 97,6 m/s.

![Vorher: dieselbe Kiste auf jedem Planeten](2026-12-26-zerbrechliches/vorher.jpg)
![Je Zeile: heil, 0,3 s nach dem Treffer, in Ruhe](2026-12-26-zerbrechliches/bruch.jpg)
![Geländer nach einem harten Streifschuss](2026-12-26-zerbrechliches/gelaender.jpg)

## Aufbau (`src/game/breakage/`)

| Datei | Aufgabe |
|---|---|
| `motion.ts` | Bewegung der Teile, ohne Three.js. Fester Schritt von 1/90 s ab dem Treffer, nur Grundrechenarten und Wurzel |
| `shapes.ts` | Objektarten, Zellteilung für Fels, Eis und Kristall, Auflagepunkte je Teil |
| `skin.ts` | Ein Material für alles. Die Lage jedes Teils kommt aus einer Textur, eine Objektart ist ein Zeichenaufruf |
| `index.ts` | Verteilung, Treffer, Fahrtwind, Druckwelle, Feuer, Dampf |

Nachrichten (`net/protocol.ts`, `TrackEvent`): `brk` (Treffer), `wav` (Wind oder Druckwelle), `set` (Set-Piece stürzt ein, der Gastgeber entscheidet). Jede wird beim Empfang geprüft.

## Messwerte

| | |
|---|---|
| Ruhe nach dem Treffer | meist 3 bis 4,5 s, spätestens 15 s |
| Reichweite in der Ebene | 24 bis 64 m, am Hang weiter |
| Rechenzeit eines ganzen Haufens | 4 bis 28 ms, verteilt auf seine Laufzeit |
| Dreiecke je Objekt, höchste Stufe | 6.000 bis 20.000 |
| Texturen des Materials | 11 von 16 |

## Zwei Fehler, die erst der zweite Blick zeigte

- **Verschiedene Grafikstufen, verschiedene Haufen:** Der Fels hatte auf niedriger Stufe weniger Teile. Der Relay-Test sah es nicht, weil beide Rechner dieselbe Stufe hatten. Jetzt bewegt jede Stufe dieselben Körper, und der Test nutzt Stufe 1 gegen Stufe 3.
- **Fels auf der Spitze:** Brocken lagen als Quader auf. Jetzt tragen ihre eigenen äußersten Punkte.

## Offen

- Teile stoßen nicht aneinander, sie können sich überlappen.
- Eigene Aufschlagtöne je Werkstoff fehlen, es gibt den bisherigen Bruchton.
