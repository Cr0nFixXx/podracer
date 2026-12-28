# Aschefall-Sprint: Orte der Strecke

27.12.2026, Schritt 2NB. [Stand](../../STATE.md) · [Weltsatz Mustafar](2026-12-27-mustafar.md) · [Regeln für die Umwelt](../regeln/umwelt.md)

## Ergebnis

1. **Ascheregen bei jedem Wetter:** große graue Flocken, alle 46 s eine Welle, die die Sicht verkürzt, dazwischen klare Phasen. Hohe Aschefahnen ziehen übers Land und kündigen die Welle an. Die Racer starten in ihren Farben und werden in einer Minute grau.
2. **Aschedecke auf Land, Piste und Fels:** Die Piste war fast schwarz und bei Tempo schlecht lesbar. Asche liegt jetzt dick an den Rändern, in der Mitte weht das Feld sie in Streifen frei. Felsen tragen sie auf Stufen und Köpfen.
3. **Höhle (944 m), der Herd:** Schmelze läuft als dunkle Schollen mit glühenden Rissen die Wände hinab und sammelt sich in Rinnen am Rand. Durch vier Löcher in der Decke fällt Tageslicht mit Asche.
4. **Tunnel (490 m), der Kältestrang:** bereifter Fels, drei weiße Rohre je Seite, kaltes Licht, Dampf aus Leckstellen.
5. **Obsidianbogen bei 52 %:** scharfkantig und spiegelnd.
6. **Bandwerk am Horizont, drei Stück:** Gießturm, Förderband mit glühenden Blöcken, Presse mit einem Schlag alle 5,6 s, zwei Kräne, drei Schlote. Alles läuft nach der Weltuhr weiter.
7. **Ziel im alten Krater:** Kraterrand bis über 30 m hoch, Lavasee auf beiden Seiten der Piste.

![Start bei Tag und Nacht, Höhle, Kältestrang, Hochebene, Bandwerk bei Nacht, Obsidianbogen, Krater mit Ziel, Radeon Pro VII](2026-12-27-aschefall/orte.jpg)

Alle Anlagen sind eigene Entwürfe und reine Kulisse. Streckenverlauf, Kollision und Fahrwerte sind unverändert.

## Gefunden und behoben

- **Vulkanrauch leuchtete nachts weiß:** `smoke.ts` rechnete mit festen Tagesfarben. Der Rauch folgt jetzt dem Tageslicht, über Kratern glüht er von unten rot. Gilt für alle Strecken mit Rauchsäulen.
- **Ausgefranste weiße Flecken an der Höhlendecke:** Der glasige Fels spiegelte den Himmel von draußen. Behoben für diese Höhle und die Lavaröhre von Magma-Inferno.
- **Schwarze Bergkämme schwebten über dem Dunst:** Die Fernkulisse kannte den dichten Dunst dieser Strecke nicht (`SkyPhotos.thick`).
- **Schmelzfälle wie Holzmaserung:** Bei 3 m/s verschmierte die zeitliche Glättung alles Feine zu Fasern. Jetzt 0,55 bis 1,3 m/s mit großen Schollen.
- **Ein Bandwerk stand quer über der Nebenstrecke.** Es steht jetzt 108 m neben jeder Straße. Der Test prüft feste und bewegte Teile gegen alle Strecken, nicht nur gegen die Hauptstrecke.
- **Reif am Deckenrohr ragte bis 30 cm in den freien Fahrraum.** Das prüft jetzt ein Test.

## Aufbau

| Datei | Inhalt |
|---|---|
| `src/game/courses/ashfall.ts` | Herd, Kältestrang, Krater (`ashfallLand`), Plätze der Werke |
| `src/game/ashRain.ts` | Welle (`ashWave`), Dunst, Aschefahnen |
| `src/game/beltWorks.ts` | Bandwerk mit Kränen (`armAt`) und Presse (`ramAt`) |
| `src/game/render/obsidian.ts` | Glas des Bogens |
| `src/game/render/lavaGround.ts` | Aschedecke: Schalter `ASHEN`, `ashRoad`, `ashTop`. Auf Magma-Inferno 0. |

## Abnahme

- Vier Modultests für die Strecke. Texturprüfung Mustafar mit Asche auf allen Belägen: höchstens 13 von 16.
- Bildproben auf WebGPU bei Tag, Nacht und Aschesturm, auf WebGL2 bei Tag: 0 Meldungen.
