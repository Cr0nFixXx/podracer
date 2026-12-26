# Übergänge: die Strecke liegt in der Landschaft

26.12.2026, Sitzung 15. [Stand](../../STATE.md) · [Plan 2C](../../PLAN.PART2.md) · [Regeln Strecken](../regeln/strecken.md)

## Ergebnis

1. **Fahrbahnrand:** 159 von 170 Randstellen haben keine gerade Materialkante über 6 m mehr. Auf den acht Strecken mit Ausgangsmessung waren es 26 von 80, jetzt 77 von 80.
2. **Gebaute Straßen** bekommen am Rand Boden aus der Landschaft: Er steigt die Böschung hoch und läuft in einzelnen Zungen auf das Deck.
3. **Regionswechsel** laufen über 40 bis 120 m statt einheitlich 30 m. Der neue Boden kommt in Inseln, nicht als Querlinie.
4. **Keine aufgemalten Striche mehr:** Mittellinien, Randlinien, Farbblöcke der Randsteine und Leuchtbänder im Boden sind entfernt. Startplätze sind abgenutzte Platten im Boden, die Warnpfeile vor Sprüngen einzelne Leuchten.

**Die Abnahme ist damit nicht vollständig erreicht.** Elf Stellen liegen darüber, siehe unten.

| Vorher | Nachher |
|---|---|
| ![Sechs Randstellen von oben, vorher](2026-12-26-uebergaenge/vorher.jpg) | ![Dieselben Stellen, nachher](2026-12-26-uebergaenge/nachher.jpg) |

Neutrales Licht, senkrecht von oben. Rot: Kante über 6 m, grün: darunter. Oben Boonta 1482, Aquilaris 2204 und 211, unten Malastare 1372, Oovo 5300, Eis 2426 (jeweils Streckenpunkt).

![Regionswechsel mit Spiellicht: Aquilaris, Boonta, Frostspalt, Dschungel](2026-12-26-uebergaenge/wechsel.jpg)

## Wie gemessen wird

`tools/harness/rand.mjs` nimmt je Strecke zehn feste Zufallsstellen auf. Sonne, Himmel und Dunst werden durch gleichmäßiges weißes Licht ersetzt, übrig bleibt die Farbe des Bodens. Eine Kante zählt, wenn sich die Flächen auf 1,3 m beiderseits unterscheiden **und** der Sprung auf wenigen Zentimetern passiert. Weiche Verläufe und Risse in einem Boden zählen nicht.

- Gesucht wird 8 m auf die Fahrbahn und 6 m ins Land, an Felswänden 2,6 m.
- Was unter einer Felsreihe liegt, zählt nicht, das sieht niemand.
- Brücken, Tunnel, Seen und Rampen sind ausgenommen.
- Findet das Werkzeug auf einer Strecke gar keine Kante, bricht es ab. Ein Rundungsfehler lieferte einmal überall 0 m.

## Offen

| Stelle | Länge | Ursache |
|---|---:|---|
| Henker-Sprint 27 rechts | 11,8 m | Startbereich, Zungen dort zu kurz |
| Aquilaris 5994, Mos Espa 5835, Hufeisenriff 6063 | 7,2 m | Innenkante des Randstreifens |
| Boonta 1482, Malastare 3488, Heulerschlucht 7234 | 6,7 m | Randstreifen und Wandfuß |
| Kristallschlucht 4196 und 3469, Prismen-Ring 6635, Heulerschlucht 6551 | 6,2 bis 6,7 m | Muster **innerhalb** eines Bodens (Kristallkanten, Eisadern), keine Grenze zweier Materialien |

## Bauweise

- `src/game/roadBank.ts`: Zungen und Böschung als Netz, eine Reihe je Meter. Reicht bis 26 m Höhenunterschied, darüber bleibt die Mauer sichtbar. Kollision, Federung und Ideallinie kennen es nicht.
- **Wandfuß:** springt bis 2,9 m zurück, nie nach vorn. In Flughöhe ist die Wand unverändert, die Kollisionsform passt weiter.
- **Schultern der Naturwege** klettern auf ansteigendes Gelände, statt darunter zu verschwinden.

**Abweichung vom Plan:** Die Zwischenzonen steuert ein Rauschfeld, nicht die Karten aus 2A. Punkt 2 (Relief auf der Fahrbahn) stammt aus 1H und `roadBed.ts` und ist hier nicht neu gemessen.
