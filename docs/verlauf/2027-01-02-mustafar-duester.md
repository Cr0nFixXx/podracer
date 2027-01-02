# Mustafar: Rauchdecke, Ausbrüche, schwarzer Fels

02.01.2027, Schritt 2NZB, Sitzung 74 (Agent 9D). [Stand](../../STATE.md) · [Regeln für die Umwelt](../regeln/umwelt.md) · Anlass: Issue #43, 02.01., 04:56: „Mustafar muss eine viel mehr düstere und bedrohliche Atmosphäre kriegen“.

![Links vorher, rechts jetzt, gleiche Stelle aus der Verfolgerkamera](2027-01-02-mustafar-duester/vorher_nachher.jpg)

## Was zu freundlich war, was jetzt dort ist

| Vorher | Jetzt |
|---|---|
| Foto eines Abendhimmels mit weißen Schönwetterwolken hinter einem Graufilter | Geschlossene Decke aus Rauch, 690 m über der Piste. Sie hängt in der Welt, nicht an der Kuppel: Man fährt unter ihr durch |
| Goldene Sonne, goldener Dunst | Die Sonne ist ein matter Fleck, der Dunst dunkel und kühl, ohne Lichtbahnen |
| Dünne braune Rauchfahne je Vulkan | Aschesäule bis in die Decke, schwarze Ballen mit Glut in den Falten, kleine Blitze im Inneren, Glutbrocken auf Wurfbahnen |
| Ruhiger Horizont | Fünf weitere Säulen 3,3 bis 5,2 km hinter der Strecke, die auf allen Seiten brennen |
| Blitze nur im Aschesturm | Blitze in jedem Wetter, meist in der Säule, auf die man zufährt. Donner kommt später an |
| Heller Sandstein und warme Lampen am Aschefall-Sprint | Dunkler Tuff, der Herd ist ein Ofenschlund, der Kühlstollen liegt im Halbdunkel |

**Rot bleibt Licht, kein Filter.** Der größte Teil der Decke ist schwarz und grau, Orange gibt es nur über den Kratern. Alles sind eigene Entwürfe, ohne Bild oder Modell von außen.

## Wie es gebaut ist

| Teil | Datei |
|---|---|
| Rauchdecke, Glut der Krater, Blitz im Rauch, Aschevorhänge am Horizont | [smokeDeck.ts](../../src/game/render/smokeDeck.ts) (neu) |
| Aschesäulen, Glutbrocken, ferne Säulen | [eruptions.ts](../../src/game/eruptions.ts) (neu) |
| Licht je Tageszeit (`UNDER_SMOKE`), Stärke der Blitze (`ASH_SPARKS`) | [environment.ts](../../src/game/environment.ts) |
| Ort des Blitzes, Anziehung durch Säulen (`lures`) | [weather.ts](../../src/game/weather.ts) |
| Helligkeit des Dunstes | [atmosphere.ts](../../src/game/atmosphere.ts) |
| Farben von Tuff, Asche und Kacheln | [mustafar.json](../../src/assets/kits/mustafar.json) und [mustafar.py](../../tools/blender/mustafar.py), gleich in beiden |

**Unverändert:** Verlauf, Breite, Kollision, Haftung, Wind und Triebwerkshitze. Die Hitze wird berechnet, bevor das Licht abgesenkt wird. Der Test `under smoke` prüft das für vier Tageszeiten und drei Wetterlagen.

## Was dabei auffiel

- **Falten von Wolken sind schmal und dunkel.** Mit dem umgekehrten Rauschen sah die Asche aus wie Marmor. Richtig ist `abs(2n − 1)`: runde Ballen, dünne schwarze Nähte.
- **Dunst heller als der Himmel dahinter** macht aus Bergen blasses Papier. Wird der Himmel dunkler, muss `hazeLevel` mit.
- **Absolute Lampen werden mit der Belichtung heller.** Höhle und Kühlstollen brauchten deshalb weniger Lampenlicht.
- **Fallende Asche ist dunkler als der Rauch dahinter.** Mit der alten Farbe hingen die Ascheschleier da wie Lichtstrahlen.

## Bildzeit

Ultra, 1280 x 720, Radeon Pro VII, Verfolgerkamera, je Stelle dreimal 34 Bilder, mittlerer Wert. Auf dem Rechner liefen andere Arbeiten mit, kleine Unterschiede sagen nichts.

| Stelle | alt | neu |
|---|---:|---:|
| Magma-Inferno, Start (74) | 63,2 ms | 64,5 ms |
| Magma-Inferno 1851 | 48,2 ms | 42,8 ms |
| Magma-Inferno 3702 | 39,7 ms | 40,0 ms |
| Magma-Inferno 5627 | 46,3 ms | 46,1 ms |
| Aschefall-Sprint, Start (73) | 59,0 ms | 61,5 ms |
| Aschefall-Sprint 959 | 40,6 ms | 41,7 ms |
| Aschefall-Sprint 3691 | 47,5 ms | 46,8 ms |
| Aschefall-Sprint 5611 | 59,0 ms | 59,0 ms |

## Geprüft und nicht geprüft

- **Pflichtprüfungen:** Tabelle CHECKS in [STATE.md](../../STATE.md).
- **Gesehen:** beide Strecken in Ultra, 1280 x 720: Standardwetter an acht Stellen, dazu Abend, Nacht und Aschesturm an je zwei. Der Abend ist nach dem Anheben des Grundlichts noch einmal angesehen: lesbar, am dunkelsten bleibt Magma-Inferno bei 5627 (ohne Scheinwerfer aufgenommen).
- **Ganze Runde im fertigen Spiel:** Magma-Inferno mit Autopilot, 108,6 s, keine Meldung, 0 Shader während der Fahrt, längstes Bild 150,0 ms, 24,2 Bilder/s (Ultra, 720p). Der Aschefall-Sprint ist nicht als ganze Strecke gefahren.
- **Nicht geprüft:** Splitscreen, Online, ein Mensch am Steuer, eine RTX 4090. Standbilder zeigen die Bewegung von Rauch und Blitzen nicht.
