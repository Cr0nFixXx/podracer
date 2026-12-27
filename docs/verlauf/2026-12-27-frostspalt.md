# Frostspalt-Ring: Orte der Strecke

27.12.2026, Schritt 2LA. [Stand](../../STATE.md) · [Weltsatz Ando Prime](2026-12-27-ando-prime.md) · [Regeln für die Umwelt](../regeln/umwelt.md)

## Ergebnis

1. **Kloster voraus am Start:** fünf Terrassen vor einem Schiefersporn, Hallen mit Schneelast, Seilaufzug, Heizrohre. Vom Turm laufen Seile mit Metallplättchen in den Vorhof, sie schwingen im Wind und blinken.
2. **Drei Lawinengalerien** statt glatter Eisröhren: Pfosten aus Stein, Holzrippen, Lampen. Eine Seite ist zum Hang offen, dort fällt Schneelicht herein. Darüber stehen Schneerechen.
3. **Eisfälle warnen vor:** Risse laufen durch den Bogen, Krümel rieseln, aufschlagende Brocken zerspringen. Wann er fällt und wo die Brocken liegen, ist unverändert.
4. **Höhle:** drei Stellen mit dünnem Eis, durch das Tageslicht fällt, vier eingefrorene Ausrüstungen (Schlitten, Bohrgestell, Vorräte, Schneekriecher), Schmelzwasser an den Wänden, Tropfen.
5. **Seitenspalte:** Eisbrücken von Rand zu Rand mit Zapfen, blaues Licht am Fuß der Wände.

![Kloster bei Tag und Nacht, Galerie, Höhle, Seitenspalte bei Nacht, Eisfall kurz vor dem Bruch, Radeon Pro VII](2026-12-27-frostspalt/orte.jpg)

Alle Bauten und Geräte sind eigene Entwürfe und reine Kulisse. Streckenverlauf, Kollision und Fahrwerte sind unverändert.

## Fehler, die dabei auffielen

- **Schluchtwand im Tunnel:** In zwei der drei Tunnel stand die Felswand der Schlucht noch zwischen Fahrbahn und Tunnelwand. Auf Ando Prime endet sie jetzt kurz hinter dem Portal.
- **Zwei rote Modultests aus 2L:** Der Test der Staubspur verlangte eine feste Startgröße, er misst jetzt an der Spur selbst. Das Himmelsbild `snow_day` wurde nicht mehr verwendet und ist entfernt.

## Regeln

- Bauten in Tunneln brauchen eigenes Licht. `glowOf` rechnet Lampen und Tageslicht je Eckpunkt aus, `gallerySkin` zeichnet es.
- `DAYLIGHT` in `render/glacier.ts` ist das Tageslicht hinter dünnem Eis und Öffnungen, das Spiel setzt es.
- Die tiefste Stelle einer Eisbrücke liegt mindestens 15 m über der Fahrbahn.

## Abnahme

- Drei neue Modultests: Abstand aller Teile zu Haupt- und Seitenstrecke, Lage des Klosters, Vorwarnung und Splitter am Eisfall.
- Neun neue Materialien in der Texturprüfung, alle unter der Grenze.
- Bildproben bei Tag, Schneefall und Nacht ohne Meldung.
