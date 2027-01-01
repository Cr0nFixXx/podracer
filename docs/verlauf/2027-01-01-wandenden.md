# Wandenden und Rinnenfels: Fels statt glatter Keile

01.01.2027, Schritte 2NW und 2MW, Sitzung 64 (Agent 9D). [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · davor: [Magma-Inferno: Weitsprung und Abwurf](2026-12-31-weitspruenge.md).

## Ergebnis

Links vorher, rechts jetzt, gleiche Stelle und Blickrichtung: Magma-Inferno, Aschefall-Sprint, Malastare-100-Sprint.

![Vorher und nachher](2027-01-01-wandenden/vorher_nachher.jpg)

| Mangel | Jetzt |
|---|---|
| Jede Felswand außerhalb der Schluchtstrecken endete als glatter Keil mit in die Länge gezogener Textur: 142 Stellen auf zehn Strecken, auch an jeder Gabelung | Die Wand bricht in eine Felsreihe auf. Vorn liegen Brocken und Geröll, dahinter Türme bis auf Wandhöhe, eine zweite Reihe verdeckt die Rückseite |
| Die Rinnenwand auf Malastare hing wie ein Vorhang, am Fuß stand eine Treppe aus Kästen | V-förmige Rinnen, harte Bänke, Schuttfächer, gebrochener Kamm |
| Der Rinnenberg war ein gleichmäßiger Kegel | Rest eines Höhenrückens, 44 m lang, auf beiden Seiten zerrinnt |

Betroffen: Magma-Inferno, Aschefall-Sprint, Malastare-100-Sprint, Methan-Derby und je beide Strecken von Aquilaris, Ilum und Oovo IV.

![Aquilaris, Ilum, Malastare](2027-01-01-wandenden/weitere.jpg)

## Wie es gebaut ist

| Teil | Datei |
|---|---|
| Findet Wandenden, setzt die Felsreihe (reine Daten) | `src/game/wallEnds.ts` |
| Sitz im Boden, Platz zwischen zwei Straßen, Hindernis für Abzweigweiser | `src/game/world.ts` (`addWallEnds`) |
| Wandblech zieht sich am Ende hinter die Felsen zurück | `src/game/world.ts` (`fades`) |
| Rinnenwand und Rinnenberg | `tools/blender/malastare.py` (`rinnen`, `bank`) |

- **Gestein je Welt:** Die Türme kommen aus dem Felsbaukasten (`rockField.ts`): Basaltsäulen auf Mustafar, geschichtete Stapel auf Malastare, Kristallnadeln auf Ilum. Pilzfelsen und Felstore sind ausgenommen, sie sehen nicht nach Wand aus.
- **Kollision unverändert:** Die Physik liest weiter nur `hL` und `hR`. Kein Fels steht weiter als 25 cm vor der Kollisionslinie.
- **Dreiecke:** Rinnenwand 95.972 → 76.600. Rinnenberg 31.668.

## Geprüft

Pflichtlauf auf `046724b` bestanden: 586 Modultests, alle Strecken, Netztest. Gesehen am Tag auf fünf Strecken, bei Nacht auf Magma-Inferno und Malastare, auf WebGL2 auf Magma-Inferno und Aquilaris. Aus der Fahrt heraus hat sie noch kein Mensch gesehen.

## Was dabei auffiel

- **Wände, die an einer Sprungkante in voller Höhe aufhören,** zählen nicht als auslaufendes Ende und sehen aus wie zuvor.
- **Zeitgewinn der Nebenwege, nebenbei gemessen:** Dschungelfluss 2,9 / 5,3 / 3,4 s, Hufeisenriff 1,8 / 4,1 / 3,9 / 2,4 / 5,0 s. Nur der Riffsteg lag unter dem Entwurfsziel von 2 s, seit 2PE bringt er 2,3 s.
