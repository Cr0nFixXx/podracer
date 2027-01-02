# Aquilaris: große Orte, eigene Tore und gebankter Riffkalk

02.01.2027, Schritte 2PF, 2PG und 2PH, Sitzung 73 (Agent 9D). [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · davor: [Muschelkalk und Koralle](2026-12-29-aquilaris.md)

![Je Paar links vorher, rechts nachher, gleiche Stelle und Blickrichtung](2027-01-02-aquilaris-grosse-orte/vorher_nachher.jpg)

## Ergebnis

Auf beiden Strecken war der Blick voraus auf jedem zehnten Abschnitt leer. Jetzt stehen dort fünf neue Anlagen an 32 Stellen. Alle Formen, Namen und Farben sind eigene Entwürfe, kein Teil steht auf beiden Strecken.

| Strecke | Ort | Was dort geschieht | Höhe | Stellen |
|---|---|---|---:|---:|
| Aquilaris-Küstenlauf | **Flutorgel** | Die Brandung presst Luft in zwei Kessel, elf Hörner blasen den Überdruck ab | 38 m | 6 |
| Aquilaris-Küstenlauf | **Hebewiege** | Drei Schwingen heben einen Gleiter zur Reparatur aus dem Wasser | 31 m | 7 |
| Aquilaris-Küstenlauf | **Rippenwerft** | Werkstatt im Gerippe eines gestrandeten Riesen, auf dem Rückgrat läuft ein Kran | 17 m | 4 |
| Hufeisenriff-Sprint | **Lichtreuse** | Turm aus geflochtener Koralle, drinnen drei Kugeln voll Plankton | 35 m | 8 |
| Hufeisenriff-Sprint | **Atemschwämme** | Sechs begehbare Kelche, die Gärtner ernten darin Plankton | 30 m | 7 |

![Die neuen Teile aus Blender](2027-01-02-aquilaris-grosse-orte/teile.jpg)

## Was sonst neu ist

1. **Eigene Tore (2PG):** Das Hindernistor bestand auf Aquilaris noch aus den flachen Platten, die jede Welt benutzt. Küstenlauf: gerippte Läden aus Muschelkalk zwischen Schneckentürmen. Hufeisenriff: Korallengeflecht über Riffplatten. Maße, Takt und Kollision sind gleich ([tideGate.ts](../../src/game/tideGate.ts)).
2. **Riffwand und Riffbogen (2PG):** Die Wand hatte nur eine ausgeformte Seite, das Spiel dreht aber fast jede zweite um. Jetzt stehen Bänke verschieden weit vor, rundum, mit Klüften und Poren. Der Farbton folgt den Lagen. Die Flecken je Fläche sahen aus wie Tarnstoff.
3. **Freie Sicht:** Vor jedem großen Ort bleibt die Strecke 60 bis 190 m lang frei von Klippen (`open` im Plan). Die erste Rippenwerft stand hinter einer 40 m hohen Kreideklippe.

## Schluchtwände in Bänken (2PH)

![Je Paar links vorher, rechts nachher: Hufeisenriff bei 4698, 5705, 370 und 6900](2027-01-02-aquilaris-grosse-orte/waende.jpg)

Die Wände neben der Bahn waren glatt geschwollene Flächen. Jetzt liegen sie in Bänken von rund zwei Metern, weiche Lagen sind ausgewaschen, Klüfte laufen hindurch. Die Wand weicht dabei **nur zurück, nie näher an die Bahn**, und auf Flughöhe bleibt sie auf unter 0,9 m dort, wo man anstößt. Die Wasserfälle folgen den neuen Absätzen von selbst. Bildzeit in Einzelläufen: 42,5 → 43,8, 39,4 → 42,4, 55,2 → 54,6 und 45,0 → 44,8 ms.

## Nachgeholt: ganze Runde im Gefängnis (2QH, Issue #67)

Drei Läufe der Sitzung 72 endeten ohne Ergebnis. **Ursache war das Zeitlimit des Werkzeugs, nicht das Spiel:** Der Testlauf rechnet je Bild einen Schritt von 1/60 s. Bei 28 Bildern/s dauern 130 s Rennen fast fünf Minuten. `runde.mjs` leitet sein Limit jetzt aus der Fahrzeit ab und nennt bei einem Abbruch, wie weit der Racer kam.

**Ergebnis auf `0f4caf2`:** Runde in 113,3 s, keine Meldung, keine Pipeline während der Fahrt gebaut (Ultra, 1280 x 720, GPU-Sandbox).

## Bildzeit

**Die neuen Orte kosten höchstens rund 1 ms je Bild.** Gemessen in Ultra, 1280 x 720, GPU-Sandbox (Radeon Pro VII): in derselben Sitzung viermal im Wechsel ohne und mit den neuen Orten.

| Stelle | ohne | mit |
|---|---:|---:|
| Küstenlauf 449 | 41,2 ms | 41,2 ms |
| Küstenlauf 1350 | 51,0 ms | 51,1 ms |
| Küstenlauf 3180 | 47,1 ms | 46,9 ms |
| Küstenlauf 5230 | 44,1 ms | 45,1 ms |
| Hufeisenriff 1490 | 65,4 ms | 66,0 ms |
| Hufeisenriff 2990 | 43,8 ms | 43,7 ms |
| Hufeisenriff 4470 | 60,6 ms | 61,7 ms |
| Hufeisenriff 6796 | 56,6 ms | 56,7 ms |
| Hufeisenriff 7175 | 59,6 ms | 60,6 ms |

Riffwand und Tore sind darin auf beiden Seiten enthalten. Für sie gibt es nur Einzelläufe gegen den alten Stand: 57,4 → 58,0 ms bei 6796 und 53,1 → 57,7 ms am Tor bei 7175. Einzelläufe schwankten an dem Tag durch fremde Last um bis zu 31 ms, der zweite Wert ist deshalb nur ein Hinweis.

## Geprüft und nicht geprüft

- **Modultests:** drei neue. Jeder Ort ragt mindestens 14 m über die Bahn, keiner erreicht eine Fahrbahn, keine Klippe steht davor, höchstens 800 m offene Strecke ohne Wahrzeichen. Die Läden bleiben in ihrer Bucht, nichts am Tor hängt tiefer als am alten.
- **Pflichtprüfungen:** Tabelle CHECKS in [STATE.md](../../STATE.md).
- **Gesehen (GPU-Sandbox, Ultra):** rund 40 Blicke am Tag und sechs bei Nacht. Die Lichtreuse leuchtet nachts, nichts überstrahlt.
- **Ganze Runde am Küstenlauf** im fertigen Spiel mit Autopilot: 88,9 s, keine Meldung, 21,6 Bilder/s im Mittel (alter Stand 22,6, je ein Lauf). 22 Shader entstehen erst während der Fahrt, das längste Bild steht 767 ms. Im alten Stand war es genauso (22 und 733 ms).
- **Nicht geprüft:** Sturm, Splitscreen und eine ganze Runde am Hufeisenriff. Geflogen ist es noch kein Mensch.

## Offen

1. Die Physik kennt die neuen Orte nicht, sie stehen außerhalb der Streckengrenze. Beim freien Land (Issue #39) brauchen sie Körper.
2. Die 22 späten Shader am Küstenlauf, siehe [TODO](../../TODO.md).
3. Das allgemeine Plattentor steht noch auf den übrigen Welten mit Hindernistor.
