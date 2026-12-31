# Stahlbelag auf Malastare, Licht im Schatten auf Oovo IV

31.12.2026, Schritte 2MS und 2QC, Sitzung 58 (Agent 9D). [Stand](../../STATE.md) · Vorgaben: [Teil 2](../../PLAN.PART2.md).

## Ergebnis

Links alt, rechts neu, gleiche Stelle und Blickrichtung. Oben zweimal Malastare-100-Sprint, darunter Oovo-IV-Gefängnis und Henker-Sprint.

![Vorher und nachher](2026-12-31-stahlbelag-mondlicht/vorher_nachher.jpg)

| Strecke | Vorher | Jetzt |
|---|---|---|
| Malastare-100-Sprint | Kleine Platten, jede mit eigenem Rostton, die Hälfte fehlte: rot, blau und beige wie Badfliesen, darüber Marmorschlieren | Lange Stahlplatten im Verband, alle aus demselben Stahl. Rost sitzt an den Kanten, Staub liegt in Flecken darüber, Laufspuren in Fahrtrichtung, aus der Nähe Riffelblech |
| Oovo-IV-Gefängnis, Henker-Sprint | Fahrbahn im Schatten schwarz | Der Riesenplanet am Himmel gibt ein schwaches, warmes Licht. Fahrbahn, Steine und Felswände sind auch im Schatten zu erkennen, der Himmel bleibt schwarz |

## Wie gefunden

Alle 17 Strecken in Ultra aus Fahrersicht, je vier Blicke an Stellen, die frühere Sitzungen nicht aufgenommen hatten. Löcher, schwebende Hänge oder Flächen quer über der Strecke waren in den 68 Bildern nicht zu sehen.

## Was geändert ist

1. **Belag** ([refineryGround.ts](../../src/game/render/refineryGround.ts), `PLATE`): Ob eine Platte liegt, entscheidet ihre Mitte, deshalb ist keine mehr angeschnitten. Zum Ende eines Abschnitts fehlen mehr. Rost, Staub und Abrieb laufen über die Fugen hinweg. Keine zusätzliche Textur.
2. **Korn:** zwei Lagen Rauschen, gegeneinander gedreht und verzogen. Eine Lage allein wiederholte sich alle 83 cm und sah gestrickt aus.
3. **Fülllicht** der Welt `oovo` in [data.ts](../../src/game/data.ts).

## Offen

1. **WebGL2 nicht angesehen.**
2. **Neben den Strecken auf Malastare** bleibt das Land stellenweise leer (Methan-Derby bei 31 %, Malastare-100-Sprint bei 31 %).
3. **Unterseite der Hochbahn bei Nacht** (Arena): In vier Blicken zwischen Sample 960 und 1.040 kam sie nicht ins Bild. Der Punkt bleibt offen.
