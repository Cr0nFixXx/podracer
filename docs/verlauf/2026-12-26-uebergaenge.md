# Übergänge: die Strecke liegt in der Landschaft

26.12.2026, Sitzungen 15 und 16. [Stand](../../STATE.md) · [Plan 2C](../../PLAN.PART2.md) · [Regeln Strecken](../regeln/strecken.md)

## Ergebnis

1. **Fahrbahnrand:** **alle 170 Randstellen** auf 17 Strecken ohne gerade Materialkante über 6 m, die längste misst 5,6 m. Vor Schritt 2C waren es auf den acht Strecken mit Ausgangsmessung 26 von 80.
2. **Gebaute Straßen** bekommen am Rand Boden aus der Landschaft: Er steigt die Böschung hoch und läuft in einzelnen Zungen auf das Deck.
3. **Regionswechsel** laufen über 40 bis 120 m statt einheitlich 30 m. Der neue Boden kommt in Inseln, nicht als Querlinie.
4. **Keine aufgemalten Striche mehr:** Mittellinien, Randlinien, Farbblöcke der Randsteine und Leuchtbänder im Boden sind entfernt. Startplätze sind abgenutzte Platten im Boden, die Warnpfeile vor Sprüngen einzelne Leuchten.

| Vorher | Nachher |
|---|---|
| ![Sechs Randstellen von oben, vorher](2026-12-26-uebergaenge/vorher.jpg) | ![Dieselben Stellen, nachher](2026-12-26-uebergaenge/nachher.jpg) |

![Sechs Randstellen nach Sitzung 16: Aquilaris 347, Malastare 3488, Henker-Sprint 27, Boonta 1482, Hufeisenriff 6063, Heulerschlucht 7234](2026-12-26-uebergaenge/nachher2.jpg)

Neutrales Licht, senkrecht von oben. Rot: Kante über 6 m, grün: darunter. Oben Boonta 1482, Aquilaris 2204 und 211, unten Malastare 1372, Oovo 5300, Eis 2426 (jeweils Streckenpunkt).

![Regionswechsel mit Spiellicht: Aquilaris, Boonta, Frostspalt, Dschungel](2026-12-26-uebergaenge/wechsel.jpg)

## Wie gemessen wird

`tools/harness/rand.mjs` nimmt je Strecke zehn feste Zufallsstellen auf. Sonne, Himmel und Dunst werden durch gleichmäßiges weißes Licht ersetzt, übrig bleibt die Farbe des Bodens. Eine Kante zählt, wenn sich die Flächen auf 1,3 m beiderseits unterscheiden **und** der Sprung auf wenigen Zentimetern passiert. Weiche Verläufe und Risse in einem Boden zählen nicht.

- Gesucht wird 8 m auf die Fahrbahn und 6 m ins Land, an Felswänden 2,6 m.
- Was unter einer Felsreihe liegt, zählt nicht, das sieht niemand.
- Brücken, Tunnel, Seen und Rampen sind ausgenommen.
- Findet das Werkzeug auf einer Strecke gar keine Kante, bricht es ab. Ein Rundungsfehler lieferte einmal überall 0 m.

## Was in Sitzung 16 dazukam

| Ursache | Behebung |
|---|---|
| Zungen liefen bis 7,55 m statt höchstens 6,4 m, `npm run check` schlug an | Reichweite läuft weich gegen `REACH`, Test verlangt jetzt genau diese Grenze |
| Zungen ähnlicher Länge wuchsen zu einem geraden Band zusammen | Lange und kurze wechseln sich ab |
| Auf hohen Decks auf 60 % gekürzt (Henker-Sprint) | volle Länge, der Wulst hängt an der Deckseite herab |
| Randsteine endeten innen auf einer Linie | jeder Stein eigene Länge und Lage, Schlitzreihe im Deck abschnittsweise zugesandet |
| Werkzeug zählte helle und dunkle Flecken **innerhalb** eines Bodens | zweites Bild zeigt jeden Boden in einer eigenen Farbe, Zeilen mit gleichem Boden auf beiden Seiten zählen nicht |

Der letzte Punkt macht die Messung strenger im Sinn des Plans („Materialkante“), aber auch milder in der Zahl. Vergleichbar sind deshalb nur Läufe mit demselben Werkzeug. Das alte Werkzeug fand nach diesen Änderungen 5 statt 11 Stellen, darunter Linien quer durch die Kieszungen.

**Relief auf der Fahrbahn (Punkt 2):** 24 cm Höhenunterschied (18 cm Mulde bis 6 cm Buckel) auf 57 bis 72 % der Strecke, auf Eis, Oovo IV und den Heulerschluchten auf 30 bis 40 %. Gemessen an allen 17 Strecken mit `bedHeight`.

## Bauweise

- `src/game/roadBank.ts`: Zungen und Böschung als Netz, eine Reihe je Meter. Reicht bis 26 m Höhenunterschied, darüber bleibt die Mauer sichtbar. Kollision, Federung und Ideallinie kennen es nicht.
- **Wandfuß:** springt bis 2,9 m zurück, nie nach vorn. In Flughöhe ist die Wand unverändert, die Kollisionsform passt weiter.
- **Schultern der Naturwege** klettern auf ansteigendes Gelände, statt darunter zu verschwinden.

**Abweichung vom Plan:** Die Zwischenzonen steuert ein Rauschfeld, nicht die Karten aus 2A.
