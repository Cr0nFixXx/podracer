# Malastare: vier neue Erzählorte neben den Strecken

31.12.2026, Schritt 2MT, Sitzung 58 (Agent 9D). [Stand](../../STATE.md) · davor: [Malastare und Mustafar](2026-12-30-malastare-mustafar.md).

## Ergebnis

Neben beiden Strecken war das Land stellenweise leer, gefunden auf der Rundfahrt über alle 17 Strecken. Jetzt stehen dort vier neue Bauteile aus Blender, jedes dreimal, keines auf beiden Strecken. Eigene Entwürfe in den Stoffen, die es auf der jeweiligen Strecke schon gab.

![Vier Orte aus Fahrersicht](2026-12-31-malastare-orte/orte.jpg)

| Strecke | Ort | Geschichte | Dreiecke |
|---|---|---|---:|
| Malastare-100-Sprint | Siedepfannen | Aufgegebene Pfannenreihe, übergelaufen und versalzt, das Dach halb eingestürzt. Eine steht im Methansee | 25.600 |
| Malastare-100-Sprint | Schlackekipper | Kippwagen vom Gleis gesprungen, die Schlacke lief aus und erstarrte kurz vor der Piste | 32.000 |
| Methan-Derby | Salzernter | Erntemaschine mit Schältrommel und Förderband, im Salz eingesunken, obenauf wohnt jemand in einem Zelt aus Häuten | 51.300 |
| Methan-Derby | Blasenwrack | Abgestürzter Gasfänger: Spanten, Hautfetzen, zerbrochener Korb, Fangtrichter | 67.700 |

## Was geändert ist

1. **Bauteile** in [malastare.py](../../tools/blender/malastare.py) (`schlackekipper`, `siedepfannen`, `salzernter`, `blasenwrack`), Bausatz `malastare.json` 7,6 statt 6,5 MB.
2. **Standorte** in [malastare.ts](../../src/game/courses/malastare.ts), `extra`. Im ersten Versuch standen die Teile bis zu 5 m unter der Piste und waren kaum zu sehen. [eben.ts](../../tools/ci/eben.ts) nennt jetzt die Abschnitte, an denen das Land auf Pistenhöhe liegt.
3. **Freie Sicht:** Um jeden Ort bleibt mehr Platz frei, vorher schoben sich an drei von zwölf Stellen Felswände davor.

## Wie geprüft

Alle zwölf Orte aus der Anfahrt angesehen (GPU-Sandbox, Ultra, WebGPU), Modultest `Malastare: kettles …` (kein Bauteil in einer Fahrbahn, keines auf beiden Strecken), Pflichtlauf.

## Offen

1. Die Physik kennt die Orte nicht, sie stehen außerhalb der Streckengrenze.
2. Methansturm nicht angesehen. Nacht (Salzernter, Blasenwrack) und WebGL2 (Schlackekipper) sind gesehen.
