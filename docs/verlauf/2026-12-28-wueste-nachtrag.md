# Wüstenstrecken: Nachtrag 26122807

28.12.2026, Schritte 2KS bis 2KY, Sitzungen 38 und 39 (Agent 9D). [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · [Schluchtlandschaft](2026-12-28-tatooine-remake.md)

**Gesehen und nachgebessert:** Die ersten Bilder (Sitzung 39) zeigten vier Mängel, die kein Test gefunden hatte. Sie sind behoben, siehe [Nachbesserung](#nachbesserung-nach-den-bildproben). **Das Go des Auftraggebers steht aus.**

![Links vorher (2433ac7), rechts nachher. Brückenwege der drei Strecken, Gabelung am Dünenpass, Lehmbrücke, Frachterwrack](2026-12-28-wueste-nachtrag/vorher_nachher.jpg)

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

## Nachbesserung nach den Bildproben

| Mangel im Bild | Ursache | Lösung |
|---|---|---|
| Aus dem Cockpit alle drei Brücken gleich: Asphalt, Leitplanke, Leuchtstreifen | Belag und Schiene kamen für alle Welten aus derselben Stelle | Je Strecke eigener Belag und Rand auf 34 km Kante: Schiffsbleche mit Spanten, Lehm, gebrochener Fels ([desertDeck.ts](../../src/game/desertDeck.ts)) |
| Brückenwege in glatten Gräben | Das Gelände wurde neben jeder Brücke mit 50 Grad abgeschrägt, Wände gab es dort nicht | Schlucht mit Felswand wie an jeder anderen Straße |
| Zacken an Gabelungen | Grat zwischen zwei Straßen schmaler als eine Netzzelle, aber sofort 60 m hoch | Der Fels steigt erst mit dem Platz an und wird zum Sporn |
| Splitter in den Wänden | Dreiecke des groben Geländes reichten durch die feine Wand | Das Land beginnt eine Zelle weiter hinten (`landBack`), der Deckel der Wand überbrückt den Spalt |

Dazu: breite Lehmpfeiler statt runder Pfosten, Felskante statt Stahlkasten an den Sprunglücken, eigene Tunnelböden, runde Ecken an Seitentälern. Das **Frachterwrack** (Bug und Heck) hat doppelt so feine Querschnitte, Gurte, Luken, Rohrbündel, Lüfter, Fensterband und aufgerissene Bleche.

**Seitenschluchten (2KY):** Alle zehn Nebenstrecken wurden abgefahren. Die drei Schluchtwege waren so breit wie die Hauptstrecke, aber leer. Jetzt hat jeder etwas, das es sonst nirgends gibt ([gorgeMarks.ts](../../src/game/gorgeMarks.ts)):

| Strecke | Wahrzeichen | Anzahl |
|---|---|---:|
| Boonta-Kessel | Kielgasse: Spanten des zerbrochenen Kiels als Bogenreihen, einzelne Platten hängen noch | 7 Gruppen |
| Arena | Seilstege der Stadt mit Laternen und Tüchern, Türen im Fels | 9 |
| Dünenpass | Klangrohre der Sturmwacht: Bronzerohre an einem Joch zwischen den Wänden | 6 |

![Kielgasse, Seilsteg, Klangrohre, Arena bei Nacht mit den neuen Randlampen](2026-12-28-wueste-nachtrag/seitenschluchten.jpg)

**Nacht:** Mit den Schienen war auch ihr Leuchtstreifen weg, der Rand war kaum lesbar. Alle 28 bis 30 m sitzt jetzt eine Lampe im Rand.

**Bildzeit im Boonta-Kessel** (Radeon Pro VII, 1280 × 720, Mittel aus zwei Runden, Millisekunden, vorher `2433ac7`, nachher `dc7e23f`):

| Stelle | vorher | nachher |
|---|---:|---:|
| Start | 65,7 | 66,9 |
| 11 % | 51,8 | 54,4 |
| 36 % | 44,4 | 45,2 |
| 49 % | 54,1 | 56,0 |
| 82 % | 60,0 | 61,5 |

Im Mittel 56,8 statt 55,2 ms. Zwei Runden desselben Stands liegen bis zu 14 ms auseinander, der Unterschied ist also nicht messbar. Eine erste Messung vor den Wahrzeichen zeigte 47,7 statt 52,5 ms, im selben Rauschen.

## Geprüft und nicht geprüft

- **Grün, lokal:** rund 70 Modultests der betroffenen Gruppen, Flugsimulation aller Strecken ohne Havarie, Texturgrenze (14 und 15 von 16), `npm run build`.
- **Grün, CPU-Sandbox:** `gates.sh` auf `2433ac7` (509 Modultests), danach auf `dc7e23f` mit allen Nachbesserungen (512 Modultests, alle Strecken, beide Bauten).
- **Gesehen, GPU-Sandbox:** 54 Stellen aus Fahrersicht über alle drei Runden, dazu Gabelungen, Brücken von der Seite und Wrack. Kein schwebender Fels, 0 Shaderfehler.
- **Bau:** Das feine Wrack vergrößerte die Einzeldatei auf 37 MB, `npm run build` brach mit Speichermangel ab (`de39c2a`, auf der kleinen Maschine auch noch `ef55c22` mit 36 MB). Jetzt packt [pack.mjs](../../tools/blender/pack.mjs) den Bausatz verlustfrei auf gut die Hälfte: 3,4 MB mit dem neuen Wrack, vorher 4,7 MB ohne. Die Einzeldatei ist mit 33,7 MB kleiner als vor der Sitzung (34,9 MB), der Bau läuft auch mit 2 GB Speicher.
- **Offen:** Fernstufen (4B). Die Rumpfbrücken des Boonta-Kessels haben zusammen 291.000 Dreiecke, der neue Rand rund 180.000, das Heck 93.000, der Bug 98.000. Unter einer Felsbrücke am Dünenpass steht von der Seite gesehen noch ein einzelner spitzer Kegel im Gelände.
