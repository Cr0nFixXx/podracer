# Tatooine, fünfte Runde: Fels aus Blender

29.12.2026, Schritt 2KR, Sitzung 41. [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · [Remake](2026-12-28-tatooine-remake.md) · [dritte Runde](2026-12-28-tatooine-runde3.md)

**Das Go des Auftraggebers zu Tatooine steht aus.** Neue Regel vom 29.12.: modelliert wird immer in Blender.

## Ergebnis

![Links vorher, rechts nachher, dieselben Stellen. Radeon Pro VII, mittags](2026-12-29-tatooine-fels/vorher_nachher.jpg)

| Stelle | vorher | jetzt |
|---|---|---|
| Arena, Höhle bei 54 bis 56 % | glatte Röhre, Foto einer Steinmauer | gebrochener Fels mit Bänken, Nischen, Schutt. Die Arena holt ihre Kühlluft aus dem Berg: geflickte Leitung, Felsanker, Schwenklampen, Verteiler |
| Boonta, zwei Tunnel bei 18 und 40 % | dieselbe Röhre | vom Wasser geschliffene Klamm. Wer den Frachter ausschlachtet, lagert hier: Lichterketten, Erzbehälter, Schrottseilbahn |
| Felstürme, Boonta und Dünenpass | gestapelte Scheiben | acht gebrochene Pfeiler mit Schuttfuß |
| Kahle Hänge neben der Piste | glatte Rampe | gestufte Felsrippen, 28 bis 56 m lang |
| Tiefer Sand | wirkte flach gesehen wie Fell | Windrippeln quer zum Wind |

## Wie es gebaut ist

`tools/blender/fels.py` beschreibt Gestein als **Volumen**, nicht als Haut: Bänke verschiedener Härte, senkrechte Klüfte, daraus Blöcke. Ein Hohlraum oder die Verwitterung nimmt ganze Blöcke weg. Daraus entsteht ein Netz, Blender dünnt es aus, misst die Verdeckung und backt das Licht der Lampen mit Schatten in die Ecken.

| Teil | Dreiecke nah | Datei im Spiel |
|---|---:|---|
| Felsgang der Arena, 72 m | 241.700 | `src/game/courses/gallery.ts` |
| Klamm unter Boonta, 72 m | 131.000 | ebenda |
| Einbauten `stollen`, `lager` | 45.500, 28.100 | `src/game/kits.ts` |
| Acht Nadeln, vier Stufen | 51.000 bis 63.000 | `src/game/rockKit.ts` |
| Drei Felsrippen, drei Stufen | 30.000 bis 35.000 | `src/game/outcrops.ts` |

Alle Formen sind eigene Entwürfe. Verlauf, Breite und Kollision sind unverändert, alles hier ist reine Optik.

## Was dabei auffiel

- **Rechts, oben, vorwärts ist ein linkshändiges System.** Beim Umlegen entlang der Straße kehrt sich jedes Dreieck um. Der erste Einbau zeigte nur schwarze Fetzen vor der alten Röhre.
- **Der neue Test `caves` fand Planen über der Piste:** 2,5 m über dem Rand in 6 m Höhe. Der Test `outcrops` fand eine Rippe, die an einer Geländekante in der Luft hing.
- **Kluftrichtungen verteilen.** Liegen sie zufällig parallel, läuft eine Nadel bis an den Rand des Volumens und wird dort gerade abgeschnitten.
- **Größe:** `fels.json` wurde verlustfrei von 15,2 auf 10,1 MB gepackt (Nachbarschaft, Differenzen, getrennte Bytes). Die Einzeldatei wächst trotzdem um rund 10 MB. Weiteres gehört in 4D.
