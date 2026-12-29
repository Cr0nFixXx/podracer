# Kronendach-Ring: Ein Wald aus gestürzten Riesen

29.12.2026, Schritt 2OB, Sitzungen 47 und 48 (Agent 9D). [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · Vorgaben: [Teil 2](../../PLAN.PART2.md), [Welten](../../PLAN.WORLDS.md).

![Je Paar links vorher, rechts nachher, gleiche Stelle und Blickrichtung](2026-12-29-kronendach/vorher_nachher.jpg)

## Die Idee

Der Dschungelfluss-Sprint folgt einem Fluss zwischen Kalkwänden. Der Ring läuft durch einen Wald, dessen größte Bäume ein Sturm gebrochen hat. In den Stümpfen steigt noch Harz. Die Harzleute zapfen es, kochen es in Kupferkesseln und füllen damit ihre Lampen. Sie wohnen in den getrockneten Hüllen einer Riesenfrucht. Kein Bauteil steht auch am Dschungelfluss.

## Was neu ist

| Bereich | Umsetzung | Wo |
|---|---|---|
| 14 Bauteile | Kernturm (52 m), Stämme quer über der Bahn, Lampionhäuser, Harzwerke, Steinköpfe, Weiser aus Baumpilzen | `tools/blender/canopy.py` |
| Landschaft | eigener Schnittplan: Lichtungen, Hohlwege, Kalkwände nur an den Klammen | `canyon.ts` (`PLANS.canopy`) |
| Stollen | führen durch vergrabene Riesenstämme, Wände aus Kernholz | `render/heartwood.ts` |
| Höhle | Kalkdom mit Einsturztrichtern, Lichtschacht und Regen. Jetzt 320 statt 640 m, dadurch frei von den beiden Überführungen | `courses/canopy.ts` |
| Brücken, Ränder | ganze Stämme mit Kupferbändern, gefällte Stämme statt Leitplanken | `trunkBridges.ts` |
| Wege | Gabelung mit drei Wegen. Nebenwege 34 statt 26 m, Bahn 54 statt 62 m breit | `data.ts` |

![Kernturm, Stamm über der Bahn, Lampionhaus, Harzwerk, Windbruch, Stumpf, Steinkopf, Weiser](2026-12-29-kronendach/teile.jpg)

## Unterwegs gefunden

- **Weißer Kegel im Lichtschacht:** Zehn durchsichtige Häute addierten jede für sich den Dunst. Was zum Bild addiert wird, braucht `fog = false`.
- **Langsamer Waldaufbau:** Die Prüfung auf freie Sicht läuft einige hunderttausend Mal. Ein Raster von 40 m kennt jetzt die wenigen Sichtachsen je Feld.
- **Ungesicherte Arbeit:** Die letzten Änderungen lagen nach dem Abbruch von Sitzung 47 nur auf den Render-Sandboxes. Gefunden mit `git status` in `/root/w9d`, verglichen per Hash, dann committet.

## Geprüft und nicht geprüft

- **Pflichtprüfungen:** grün auf `ba13a1c`, 536 von 536 Modultests, fünf davon neu (`Kronendach-Ring:`).
- **Gesehen:** zwölf Blicke bei Tag in Ultra, acht davon neben dem alten Stand.
- **Nicht gesehen:** Gewitter und Splitscreen, eine ganze Runde in Bewegung.
- **Nicht gemessen:** Bild- und Ladezeit, gehört in Teil 4.
