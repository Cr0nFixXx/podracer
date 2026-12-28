# Magma-Inferno: Orte der Strecke

27.12.2026, Schritt 2NA. [Stand](../../STATE.md) · [Weltsatz Mustafar](2026-12-27-mustafar.md) · [Regeln für die Umwelt](../regeln/umwelt.md)

## Ergebnis

1. **Schmelzwerk in der Klamm:** Ein Antrieb auf einer Brücke dreht den Rotor (36 %), Gegengewichte an Ketten heben die Torflügel (44 %), dazwischen quert eine Rinne mit fließender Schmelze die Piste. Alles folgt der Rennuhr der Hindernisse.
2. **Lavaröhre (944 m):** dunkler Basalt mit glasigen Laufspuren. Glutadern in der Wand sind das Hauptlicht, alle 330 m läuft ein heller Puls durch. Dazu Tropfen am Rand, Glasflächen auf dem Boden und Basaltsäulen als Hindernisse.
3. **Lavaterrasse am Start:** 58 erkaltete Zungen, bis 40 m lang und mehrere Meter dick, stapeln sich zur Startbrücke hin. In manchen Stirnseiten steht noch Glut.
4. **Glühende Bombe (50 %):** Der Rollfels hat eine aufgerissene Schale und zieht Rauch hinter sich her.
5. **Erdstöße:** alle 53 s, erster nach 24 s. Neben der Piste öffnen sich Risse mit Glut, die Kamera bebt (Regler „Wackeln“ gilt).

![Terrasse, Lavaröhre bei Tag, Schmelzrinne, Tor mit Warnlicht, Bombe, Lavaröhre bei Nacht, Radeon Pro VII](2026-12-27-magma/orte.jpg)

Alle Anlagen sind eigene Entwürfe und reine Kulisse. Streckenverlauf, Kollision und Fahrwerte sind unverändert.

## Gefunden und behoben

- **Himmelslicht unter Fels:** Die Piste bekam in der Röhre blaues Licht vom Himmel. `tubeLight` nimmt es weg und legt Lampen- und Aderlicht auf die Farbkarte der Piste, bei Tag und Nacht gleich.
- **Rosa und gelbe Rechtecke an jedem Tor:** Die Warnfläche füllte das ganze Feld mit einer Farbe. Jetzt steht das Warnlicht oben im Staub und läuft nach unten aus. Gilt für alle Strecken mit Tor.
- **Terrasse unsichtbar:** erst zu flach (der Start ist hier eine 25 bis 37 m hohe Brücke), dann verkehrt herum gewickelt. Beides prüft jetzt ein Test.

## Aufbau

| Datei | Inhalt |
|---|---|
| `src/game/courses/magma.ts` | Schmelzwerk, Röhre, Terrasse, Bombe, Erdstöße (`quakeAt`), Licht der Röhre (`lightSheet`, `tubeLight`) |
| `src/game/render/lavaGround.ts` | Auskleidung der Röhre (`tubeLining`) |
| `src/game/setPieces.ts` | Torlicht (`warnLight`), Form des Rollfelsens (`boulderShape`) |
| `src/game/world.ts` | Basaltsäulen, Stein der Röhre, Beben für die Kamera (`quake`) |

## Abnahme

- Drei Modultests für die Strecke, neun neue Materialien in der Texturprüfung.
- Bildproben bei Tag und Nacht auf WebGPU und bei Tag auf WebGL2, 0 Meldungen.
