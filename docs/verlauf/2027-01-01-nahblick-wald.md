# Waldstrecken aus der Nähe: Holz, Kalkstein, Pilze

01.01.2027, Schritte 2OI und 2OJ, Sitzung 67 (Agent 9D). [Stand](../../STATE.md) · Anlass: Seit [2OH](2027-01-01-aufprall-und-truemmer.md) fliegt man auf dem Dschungelfluss-Sprint bis auf zwei Meter an Häuser, Ruinen und Pilze heran. Gebaut war vieles für die Ferne.

## Ergebnis

![Vorher links, nachher rechts](2027-01-01-nahblick-wald/vorher_nachher.jpg)

| Aus der Nähe | Vorher | Jetzt |
|---|---|---|
| Pfähle, Planken, Wurzeln, Stämme | Blechstöße und Nieten | Maserung längs jedes einzelnen Holzes, Risse, Äste, grau verwittert |
| Türme, Tore, Ruinen | Rauputz mit Pickeln | Kalkstein in Schichten, mit Poren, Meißelspuren, Flechten |
| Moos | glatte grüne Fläche, auf Kissen teils Ziegelfugen | Polster mit Struktur, auch auf Stein und Holz |
| Leuchtpilze | weiße, überstrahlte Scheibe unter dem Hut | freie Lamellen, die von innen leuchten, in den Falten dunkel |
| Stufenruine | Kisten und glatte Trommeln | Brunnenhaus mit gebrochenen Quadern, zwei Wassersäulen, eine davon gefallen |

Gilt für beide Waldstrecken, weil Dschungelfluss-Sprint und Kronendach-Ring denselben Gebäude-Shader nutzen. Alle Formen sind eigene Entwürfe.

## Ursache

Jede Ecke eines Bauteils trägt eine Stoffart. Holz, Wurzeln, Schalen und Pilze standen auf 0, das ist **lackiertes Blech**. Seit 2KV bekommt diese Art aus der Nähe Blechstöße und Nieten. Stein (2) und Moos (6) liefen als **Wüstenputz**. Aus der Ferne fiel beides nicht auf.

## Wie es gebaut ist

1. **Stoffe in der Waldwelt** ([skin.ts](../../src/game/buildings/skin.ts), `forestStuff`): 2 ist Kalkstein, 7 Moos, 8 Holz. Keine neue Textur. Ein Bildpunkt ist immer nur einer davon, deshalb teilen sich alle drei vier Texturzugriffe.
2. **Maserung** ([kits.ts](../../src/game/kits.ts), `grainOf`): Ecken am selben Ort gehören zum selben Holz. Die Richtung, in die sie am weitesten streuen, ist die Faser. Jedes Stück bekommt einen eigenen Ton, Hirnholz keine Faser.
3. **Lebendes Licht:** Lampenart 4, Kanal 4. Die Helligkeit folgt der gemessenen Verdeckung.
4. **Bauteile** ([baroonda.py](../../tools/blender/baroonda.py)): Leuchtpilze, Stufenruine und Treibholz neu, Linse der Bootswerft mit Blende. Neue Werkzeuge `bruch` (Quader mit abgeschlagenen Ecken), `kranz`, `trommel`, `stamm`, `polster`, `lamellen`. Am Kronendach-Ring haben die Schirmpilze eigene, unbeleuchtete Lamellen.

## Bildzeit

Ultra, 1920 x 1080, Radeon Pro VII, beide Stände gleichzeitig geladen und je 45 Bilder im Wechsel, sechs Paare je Blick: Ruine +1,2 ms, Dorf −0,7 ms, Pilze −0,8 ms, aus der Fahrt +0,3 ms (Median der Paare). Das liegt im Rauschen, auf der Karte lief zugleich eine andere Sitzung. Der erste Entwurf mit acht Texturzugriffen kostete aus der Nähe rund 5 ms.

## Nachtrag 2OJ: Steine an Quellturm, Wurzeltor und Quellwächter

![Vorher links, nachher rechts](2027-01-01-nahblick-wald/steine.jpg)

Die drei Bauten standen nach 2OI im richtigen Stoff, aber noch aus glatten, gleichförmigen Quadern.

1. **`quaderring`:** jeder Stein mit buckliger Stirn, runden Kanten und abgeschlagenen Ecken. Unter der Erde und höher als 11 m bleiben die Steine einfach.
2. **Quellturm:** Portal aus einzelnen Lagen mit Gewände und Gitter statt eines Blocks, Stufen in der Mitte ausgetreten.
3. **Dicke Wurzeln** (`strang`) längs gefurcht und verdreht, nirgends dicker als vorher.
4. **Quellwächter** aus drei bearbeiteten Findlingen (`findling`).
5. **Jede alte Stelle bleibt:** Alles Neue würfelt aus eigenen Folgen. Umrisse, Aufprallkreise und Durchfahrt am Tor sind gleich.

| Bauteil | Dreiecke vorher | nachher |
|---|---:|---:|
| Quellturm | 82.382 | 147.528 |
| Wurzeltor (eine Hälfte) | 24.978 | 50.508 |
| Quellwächter | 7.776 | 18.392 |
| Stufenruine | 16.570 | 73.626 |
| Leuchtpilze | 4.634 | 32.280 |

Bildzeit gegen den Stand vor 2OI, im Wechsel gemessen: vor dem Quellturm −1,4 ms (Median aus 6 Paaren).

## Geprüft

- 43 gezielte Modultests, darunter zwei neue (`kits: wood is laid on …`, `kits: what grew …`), Typprüfung, Texturgrenzen aller Welten.
- Blicke alt gegen neu auf beiden Strecken bei Tag, auf dem Dschungelfluss-Sprint auch bei Nacht. Alles auf WebGPU in Ultra.

## Nicht geprüft

- Kein Mensch ist es geflogen. Sturm, Splitscreen und die Stufe „Hoch“ sind nicht angesehen.
- Andere Welten nutzen für die Bohlen im Grundbestand weiter Art 0. Ob dort irgendwo Holz steht, ist nicht gesucht.
