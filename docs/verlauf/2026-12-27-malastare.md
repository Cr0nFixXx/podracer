# Malastare: Weltsatz

27.12.2026, Schritt 2M. [Stand](../../STATE.md) · [Vorgaben je Planet](../../PLAN.WORLDS.md) · [Regeln für die Umwelt](../regeln/umwelt.md)

## Ergebnis

1. **Aus der grünen Heide wurde Raffinerieland.** 38 Anlagen am Malastare-100-Sprint, 46 am Methan-Derby: Kolonnen, Kugeltanks mit Wendeltreppe, Fackeln auf Gittermasten, Verdichterhallen. Rohrtrassen auf Böcken verbinden Nachbarn.
2. **Neue Piste:** Mineralkruste mit Salz und Schwefel, Ölflecken, Reihen aus Stahlplatten, Gitterroste quer und neben den Spuren. Keine gemalten Linien mehr.
3. **Öliger Fels, verkrusteter Boden** in den Farben der Vorgabe, Schwefel auf den Felskanten, Ölfilme laufen die Wände hinab.
4. **Gewitter dunkelgrün-grau** statt giftgrün. Bei jedem Blitz fängt Gas über den Senken Feuer, eine Front läuft hindurch und erlischt nach gut drei Sekunden.
5. **Natriumlicht** statt Giftgrün an Leitplanken, Lampen und in Höhlen. Kräftiges Grün bleibt dem Methan vorbehalten.

![Start bei Tag, Kolonnen, Kugeltanks am Abend, Fackel bei Nacht, brennendes Gas im Gewitter, Radeon Pro VII](2026-12-27-malastare/orte.jpg)

Alle Anlagen sind eigene Entwürfe und reine Kulisse. Streckenverlauf, Kollision, Untergründe und Fahrwerte sind unverändert.

## Aufbau

| Datei | Inhalt |
|---|---|
| `src/game/refineryLand.ts` | Plätze (`refinerySites`), vier Anlagen, Rohrtrassen, Flammen, Schein, Gasfahnen |
| `src/game/render/refineryGround.ts` | Pistenmaterial (`refineryPan`), Ölfilm (`oilFilm`), beide ohne eigene Textur |
| `src/game/materials.ts`, `terrainMaterial.ts` | Schalter `pan` und `oily` |
| `src/game/world.ts` (`strike`), `Game.ts` | Blitz zündet das Gas |

## Offen

- **2MA und 2MB:** Orte der beiden Strecken (Druckschleuse, Hauptsammler, Gaskaverne, Arbeitersiedlung).
- Die klassische Kette zeigt die Anlagen nicht, sie entfällt mit 1P.

## Abnahme

- Zwei neue Modultests: Abstand und Vielfalt der Anlagen auf beiden Strecken, Gas brennt nur nach einem Blitz, kein Giftgrün auf Fels, Boden und Licht.
- Texturzählung mit fünf neuen Materialien: Gelände 14 von 16.
- Bildproben beider Strecken bei Tag, Abend, Nacht und Gewitter auf der GPU-Sandbox ohne Meldung.
- Bildzeit am Methan-Derby an drei Stellen, zwei Durchgänge im Wechsel: vorher 95 / 83 / 67 und 82 / 85 / 39 ms, jetzt 49 / 51 / 55 und 56 / 60 / 44 ms. Kein Anstieg erkennbar, die Streuung ist groß.
