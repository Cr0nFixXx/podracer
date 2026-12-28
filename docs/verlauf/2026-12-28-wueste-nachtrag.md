# Wüstenstrecken: Nachtrag 26122807

28.12.2026, Schritte 2KS bis 2KV, Sitzung 38 (Agent 9D). [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · [Schluchtlandschaft](2026-12-28-tatooine-remake.md)

**Noch nicht gesehen:** Von diesem Stand gibt es kein Bild. Beide Render-Sandboxes haben die Anmeldung abgelehnt. Geprüft ist die Geometrie rechnerisch, nicht die Optik.

## Ergebnis

| Wunsch | Umsetzung |
|---|---|
| Berge, Felsen, Hänge schweben | Je Strecke endeten 125 bis 170 Stellen offen über dem Boden, bis 69 m hoch. Jetzt keine mehr |
| Mehr Gabelungen, gleichwertige Wege | Boonta-Kessel und Arena: eine Gabelung mit vier Wegen. Dünenpass: eine mit drei. Alle Wege 34 m breit statt 26 m |
| Brücken im Stil der Strecke | Drei eigene Bauarten statt des Stahlkastens mit Leuchtstreifen |
| Abkürzungen individuell | Rippengang aus Schiffsspanten (Boonta-Kessel), Lehmgang mit Lichtnischen (Arena). Der Dünenpass hat keine Abkürzung |
| Mehr Details, feinere Texturen | Nahstufe für Boden und Steilwände, Blechstöße und Nieten, Ausstattung an Wracks und Häusern |

## Neue Wege

Vorsprung eines Gegners gegenüber der Hauptstrecke, gemessen in der Simulation:

| Strecke | Wege | Vorsprung |
|---|---|---|
| Boonta-Kessel | Seitenschlucht, zwei Rumpfbrücken | 2,5 / 2,0 / 4,8 s |
| Arena | Außenschlucht (2,4 km), zwei Lehmbrücken, dazu der alte Stollen | 3,4 / 3,1 / 5,3 s |
| Dünenpass | Felsbrücke, Seitenschlucht, dazu der alte Stollen | 3,4 / 2,5 s |

Die früheren Hochbahnen und Seitenschluchten dieser drei Strecken sind ersetzt.

## Wie es gebaut ist

| Teil | Datei |
|---|---|
| Felsfuß an jeder offenen Kante | `src/game/landSeal.ts` |
| Auslaufende Wandenden, Schutt nie auf der Piste | `src/game/canyon.ts`, `src/game/landRim.ts` |
| Tafelberge mit dem ganzen Fuß auf dem Land | `src/game/world.ts` (`rocksOf`) |
| Brücken je Strecke | `src/game/desertBridges.ts` |
| Ausstattung, Abkürzungen | `src/game/desertDetail.ts`, `src/game/shortcutLining.ts` |
| Nahstufe, Bleche | `src/game/terrainMaterial.ts` (`finest`), `src/game/buildings/skin.ts` |
| Messung offener Kanten, Suche nach Gabelungen | `tools/ci/schweben.ts`, `tools/ci/gabeln.ts` |

## Was dabei auffiel

- **Tafelberge:** Bei bis zu 175 m Radius wurde der Boden nur im Umkreis von 16 m abgetastet. Neben einer Schlucht hing der halbe Berg in der Luft.
- **Doppelte Punkte an Mündungen** machen aus einer weiten Kurve einen Knick mit 22 m Radius. Der erste und letzte freie Punkt einer Nebenstrecke gehört schon zur Mündung.
- **Brücke über einer Einmündung:** Der Streckenbauer lehnt eine Gabelung ab, wenn eine andere Brücke dort die Hauptstrecke quert. Seine Meldung nennt jetzt Stelle und Merkmal.
- **Speicher:** Prüfung und Typprüfung gleichzeitig haben die 2-GB-Maschine für 15 Minuten lahmgelegt. Dort immer nur einen schweren Prozess starten.

## Geprüft und nicht geprüft

- **Grün, lokal:** rund 70 Modultests der betroffenen Gruppen, Flugsimulation aller Strecken ohne Havarie, Texturgrenze (14 und 15 von 16), `npm run build`.
- **Offen:** der vollständige Pflichtlauf (`gates.sh`), Bildproben, Bildzeit. Die Rumpfbrücken des Boonta-Kessels haben zusammen 287.000 Dreiecke und könnten eine Fernstufe brauchen (4B).
