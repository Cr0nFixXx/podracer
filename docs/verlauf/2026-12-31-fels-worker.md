# Der Fels entsteht in mehreren Workern

31.12.2026, Schritte 4CF und 2KZH, Sitzung 58 (Agent 9D). [Stand](../../STATE.md) · Vorgaben: [Teil 4](../../PLAN.PART4.md), 4C · davor: [Gelände-Worker](2026-12-31-gelaende-worker.md).

## Ergebnis

Erster Start auf der GPU-Sandbox (Xeon, 10 Kerne, Radeon Pro VII), Ultra, alt (`cb53874`) und neu im Wechsel.

| Strecke | Vorher | Nachher |
|---|---:|---:|
| Boonta-Kessel | 44,3 s | **41,5 s** |
| Dschungelfluss-Sprint | 53,0 s | **48,6 s** |
| Frostspalt-Ring | 49,5 s | **44,8 s** |

Rechnet nebenan etwas anderes mit, wird der Abstand größer: Boonta-Kessel 50,9 gegen 42,1 s, die alte Fassung wartete dabei 7,2 s auf den Fels, die neue gar nicht.

**Weißer Schimmer vor dem Racer (Issue #33):** entfernt. Es war die Luftspiegelung aus Schritt 2K. Links alt, rechts neu, Startgerade des Boonta-Kessels.

![Startgerade alt und neu](2026-12-31-fels-worker/schimmer.jpg)

## Was geändert ist

1. **Jedes Stück Schluchtwand hat eine Nummer** ([canyon.ts](../../src/game/canyon.ts), `dealWalls`, `share`). Die Stücke werden nach geschätzter Größe auf die Worker verteilt.
2. **Ein Worker sammelt** ([landWork.ts](../../src/game/landWork.ts), `landFirst`): Er baut den Rand und seinen Anteil, nimmt die übrigen Wände direkt von den Helfern an und setzt den Felsfuß darunter. Fällt ein Helfer aus, baut er dessen Anteil selbst.
3. **Zahl der Worker:** ein Drittel der Kerne, höchstens vier (`landCrew`). Ab drei entsteht auch das Gelände nebenher (`groundBeside`), das spart der Seite 5 bis 7 s. In 4CE ging das auf den Schluchtstrecken noch nicht, weil der einzelne Worker für den Fels dadurch langsamer wurde.
4. **Der Ladebalken** hat für diesen Ablauf eigene Marken ([loadShare.ts](../../src/game/loadShare.ts)).
5. **Keine Luftspiegelung mehr** ([hotLand.ts](../../src/game/render/hotLand.ts), [atmosphere.ts](../../src/game/atmosphere.ts)).

## Wie geprüft

| Prüfung | Ergebnis |
|---|---|
| Ein Worker gegen drei, Ultra, in Node: Boonta-Kessel, Dschungelfluss, Heulerschlucht | Netze, Steine und Wandprofile Zahl für Zahl gleich, 26,3 → 12,0 s, 21,1 → 10,9 s, 20,7 → 10,2 s |
| Alter gegen neuen Stand (`gleich.ts`): Boonta-Kessel, Frostspalt-Ring | gleich |
| Neuer Modultest: zwei, drei und vier Worker, einmal mit ausgefallenem Helfer | gleich |
| Zerrissene Felsflächen (`tools/ci/splitter.ts`), sieben Strecken | 0 bis 238 m² je Strecke, höchstens 0,1 von 1.000 m² Wand |

Der Auftraggeber hatte in Issue #33 auch offene Felsflächen gemeldet, an der Fassung von Agent 9E. Die Messung folgt dessen Verfahren. In dieser Fassung ist an den Wänden nichts zu reparieren.

## Offen

1. **Auf der RTX 4090 nicht gemessen.**
2. **Der Felsfuß** braucht alle Wände zugleich und bleibt mit 4 bis 5 s in einem Worker. Die Seite wartet darauf nicht.
3. **Größte Posten beim Laden** sind jetzt Shadertexte (7 bis 10 s), Texturen (7 bis 8 s), Strecke und Schluchten (5 bis 8 s) und die Racer (4 s).
