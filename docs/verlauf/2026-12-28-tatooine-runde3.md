# Tatooine, dritte Runde: Felswände als High-Poly

28.12.2026, Sitzung 39, Schritt 2KR. [Stand](../../STATE.md) · [erste Runde](2026-12-28-tatooine-remake.md) · [zweite Runde](2026-12-28-tatooine-runde2.md) · [Regeln für Strecken](../regeln/strecken.md)

**Anlass:** Nachtrag des Auftraggebers, immer High-Poly zu bauen, Optimierung erst in Teil 4. **Das Go zu Tatooine steht weiter aus.**

## Ergebnis

1. **Felswände mit echter Form.** Jede Gesteinsbank hat eigene Kanten, jedes Stockwerk eigene Klüfte, jeder Pfeiler eine eigene Höhe. Dazu Nischen in Hausgröße, Überhänge, Narben abgegangener Blöcke. Vorher hingen die Wände wie gleichmäßige Vorhänge.
2. **Auch ferne Wände.** Die Gegenseite eines Abgrunds und die Ränder der großen Kessel waren glatte Rampen des groben Geländes. Sie haben jetzt dasselbe Netz.
3. **Licht aus der Schlucht.** Besonnter Fels wirft Licht in den Schatten zurück. Vorher war heller Sand im Schatten blaugrün.
4. **Schutt aus dem Fels der Strecke.** Farbe je Strecke, vier- bis siebenmal so viele lose Blöcke, umgestürzte Pfeiler an Wandenden.
5. **Portale im gebrochenen Fels.** Um jede Tunnelöffnung der Wüste liegt Schichtfels mit Klüften statt einer glatten Trapezfläche.
6. **Kleineres:** Lehmputz ohne Tarnmuster, tiefer Sand ohne „Fell“, Felstürme statt Scheibenstapel.

![Je Zeile links vorher, rechts nachher, dieselben Stellen, Radeon Pro VII, mittags](2026-12-28-tatooine-runde3/vorher_nachher.jpg)

## Warum die alten Wände wie Vorhänge aussahen

Das Netz hatte alle 2 m einen Punkt, die Klüfte im Entwurf waren schmaler als 1 m. Beim Abtasten wurden daraus gleichmäßige Wellen. Mehr Punkte allein hätten nur feinere Wellen ergeben. Die Punkte folgen deshalb jetzt dem Gestein: Jede Reihe hat Punkte auf Unter- und Oberkante jeder Bank.

## Wo es steckt

| Teil | Datei |
|---|---|
| Bänke, Klüfte, Pfeiler, Nischen, Schuttfuß, Relief für Portale (`crag`) | `src/game/cliffFace.ts` |
| Schluchtplan, Breite der Pfeiler je Strecke (`joint`) | `src/game/canyon.ts` |
| Licht der Schluchtwände | `src/game/render/room.ts`, `World.gorge`, `Game.ts` |
| Felskragen der Portale | `buildTunnel` in `src/game/world.ts` |
| Schuttfarbe je Strecke (`gravel`) | `src/game/surfaces.ts` |

Verlauf, Kollision und Fahrwerte sind unverändert, alles Neue ist Optik.

## Was dabei auffiel

- **Zacken im Fels:** Wo Nischen tief sind, stachen die groben Dreiecke des Geländes hindurch, im Raster von 4,5 m. Das Gelände steigt jetzt 3,5 m weiter hinter der Wand an, und die Tiefe jeder Nische richtet sich nach seinem Verlauf.
- **Sprünge in Außenkurven:** Zwei Meter Piste sind dort am Fels bis zu vier Meter. Der Reihenabstand wird deshalb an der Wand gemessen, nicht an der Straße.
- **Ungenutzte Punkte:** In langen Stücken lag ein Drittel aller Punkte übereinander. Stücke von 150 statt 300 m und Normalen in Bytes senken den Speicher auf knapp ein Drittel der ersten Fassung.

## Aufwand

Dreiecke der Wände auf „Ultra“, gezählt mit `tools/ci/cliffstat.ts`:

| Strecke | vorher | nachher |
|---|---:|---:|
| Boonta-Kessel | 1,2 Mio. | 8,3 Mio. |
| Arena | 0,9 Mio. | 6,6 Mio. |
| Dünenpass | 0,9 Mio. | 5,5 Mio. |

MESSUNG
