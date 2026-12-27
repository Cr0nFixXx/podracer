# Heulerschlucht-Sprint: Orte der Strecke

27.12.2026, Schritt 2LB. [Stand](../../STATE.md) · [Weltsatz Ando Prime](2026-12-27-ando-prime.md) · [Regeln für die Umwelt](../regeln/umwelt.md)

## Ergebnis

1. **Felszähne im Wind:** Wo die Piste quer zum Wind liegt, stehen durchbohrte Schieferzähne. Der Wind reißt Schneefahnen von ihren Kanten und fegt Schnee über die Piste. In ihrer Nähe hört man ihn heulen.
2. **Eiszungen** hängen an den engen Stellen mit Eisfall von den Wänden.
3. **Seilbahn an der Hochbahn:** Masten unter Raureif, durchhängende Seile, pendelnde Kabinen, nachts einige beleuchtet.
4. **Verlassene Kristallmine:** Holz- und Metallverbau, Loren, Gerüste, vernagelte Seitenstollen, alte Grubenlampen, jede dritte tot. 14 Drusen aus bernsteinfarbenem Kristall beleuchten Eis und Piste.
5. **Ziel am Pass:** Hinter der Ziellinie fällt das Land ab, darunter liegt ein Wolkenmeer, aus dem Felsen ragen. Schutzhütte, Windharfe, Stangen mit Lampen.

![Felszähne bei Tag und Nacht, Seilbahn, Schlucht mit Eisbogen, Kristallmine, Ziel am Pass bei Nacht, Radeon Pro VII](2026-12-27-heulerschlucht/orte.jpg)

Alle Bauten und Formen sind eigene Entwürfe und reine Kulisse. Streckenverlauf, Kollision und Fahrwerte sind unverändert.

## Fehler, die dabei auffielen

- **Drusen klebten als dunkle Flecken an der Wand.** Sie saßen auf einer angenommenen Rundung, die Eiswand ist aber rau. Jetzt wachsen sie aus der gezeichneten Wand, gemessen auf 1 bis 17 cm.
- **Lichtschein mit Zacken:** Ein eigenes Raster schnitt die raue Wand. Er nutzt jetzt ihre Eckpunkte.
- **Harte Lichtkante auf der Piste:** Die gezeichnete Piste ist in der Mitte rund 20 cm höher als am Rand, das Licht lag flach darunter.
- **Eiszapfen aller Höhlen** waren Kegel mit sechs Seiten. Sie haben jetzt Wuchsringe und eine leichte Neigung.

## Regeln

- Was an einer Höhlenwand sitzt, holt seine Lage über `seatOf` in `courses/howler.ts`. Grundlage sind `swell` und `arc` aus `Input`, dieselben Werte wie beim Bau der Wand.
- Flächen auf der Piste folgen der Wölbung: `(1 - e²) * 0,2 m`, `e` = Abstand zur Mitte geteilt durch die halbe Breite.

## Abnahme

- Vier neue Modultests: Abstand aller Teile zu Haupt- und Seitenstrecke, Lage von Zähnen und Masten, Land hinter dem Ziel, Drusen wachsen zur Piste hin.
- Bildproben auf der GPU-Sandbox bei Tag und Nacht ohne Meldung.
- Bildzeit an drei Orten nicht höher als vor dem Schritt (64,7 / 73,5 / 52,5 ms vorher, 64,7 / 37,8 / 39,5 ms jetzt, Einzelmessung mit Streuung).
