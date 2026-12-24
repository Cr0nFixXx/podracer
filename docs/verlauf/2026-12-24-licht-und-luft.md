# Neue Render-Kette, Teil 2: Himmel, Luft, Farbe, Kamera

24.12.2026 · Branch `01a29e89-9cfb-7664-a29c-b39a8bc8556d_Claude_1e` · Basis `3c051c4` (`Claude_proto`) · Schritte 1D, 1E (Abnahme), 1F, 1G, 1N, 1M

Alles gilt nur für die neue Kette (Einstellungen → „Neue Grafik-Engine“). `classic` zeichnet wie zuvor. Einzige Ausnahme: Das weiche Kamerawackeln ersetzt das Ruckeln in beiden Ketten.

## Ergebnis

- **Foto-Himmel (1F).** 27 Himmel von Poly Haven (CC0), zusammen 2,8 MB. Jede Welt hat einen für jede Tageszeit und jedes starke Wetter. Der Himmel dreht sich so, dass seine Sonne dort steht, wo das Licht herkommt. Wechsel blenden über, die Spiegelungen werden dabei neu gebacken.
- **Belichtung (1F).** Ein Messpunkt folgt der mittleren Bildhelligkeit und gleicht 42 % des Unterschieds aus, höchstens 0,75 Blenden heller und 0,7 dunkler. Nachts höchstens 0,3 heller, damit Nacht Nacht bleibt.
- **Luft (1G).** Jeder Sehstrahl läuft durch die Schattenkästen. Schächte entstehen nur dort, wo etwas Schatten wirft. Der Dunst nimmt die Farbe an, die der Himmel in dieser Richtung hat. Düsen leuchten im Dunst.
- **Farbe (1N).** Tonkurve AgX, ACES oder Neutral, dazu Helligkeit, Kontrast und Sättigung. Jede Welt hat eine kleine eigene Korrektur.
- **Kamera (1M).** Wackeln getrennt nach Treffer, Fahrbahn, Schub, Böe und Bodenwelle. Kopfträgheit im Cockpit, Federung im Verfolger. Bewegungsunschärfe folgt den Vektoren je Bildpunkt, der eigene Pod bleibt scharf. Tiefenschärfe bei TV-Kamera, Orbit und Einflug.
- **Fernkulisse (1G).** Die Bergketten am Horizont stehen im Dunst des Fotos. Vorher trugen sie die Farben des gemalten Himmels und leuchteten auf `magma` rot vor grauen Wolken.
- **Wolkenschatten (1E, Punkt 4).** Ihre Stärke kommt aus der gemessenen Wolkigkeit des Fotos. Klarer Himmel wirft keine.

## Entscheidungen

| Thema | Gewählt | Grund |
|---|---|---|
| Größe der Himmel | 4096 × 1088, nur die obere Hälfte | 8K gehört in die nachladbare HQ-Klasse von 1I. Unter dem Horizont zeigt die Spiegelung den Boden der Welt. |
| Farbe des Dunstes | sieben Farbwerte je Himmel statt einer Textur | Die Bodenmaterialien nutzen fast alle 16 Texturen, die WebGPU je Stufe erlaubt. |
| Dunst selbst | bleibt im Nebelknoten der Materialien | Rauch, Glas und Partikel behalten ihn. Das Volumen fügt nur Sonnenlicht und Lampen hinzu. |
| Sonne | eine je Himmel | Es gibt eine Lichtquelle. Eine zweite Scheibe hätte keinen Schatten. |
| Alte Lichtkarten | bleiben | `classic` und der Hangar brauchen sie bis 1P. |

## Messwerte

Software-Renderer, Prüfseite mit `fast`, 960 × 540 bei Skalierung 0,7.

| Messung | Wert |
|---|---|
| Lichthöhe gegen Sonne im Foto, 8 Welten × 5 Stunden × 7 Wetterlagen | höchstens 0,01° Abweichung |
| Größter Helligkeitssprung beim Überblenden, 16 Zeitachsen | unter 0,3 EV je 0,1 s |
| Kamera bei Wackeln 0 und Neigung 0 | in allen sechs Kanälen exakt 0 |
| Pipelines nach dem Aufwärmen, `next` | 206 auf WebGPU, 191 auf WebGL2 |
| Texturen je Shader-Stufe, `magma` | 12 von 16 vor 1F, danach nicht erneut gezählt, aber keine Grenzmeldung |
| Ausgebrannte Pixel in vier Aufnahmen | höchstens 0,007 % (Grenze 0,5 %) |
| Einzeldatei `dist/index.html` | 34,8 MB, vorher 31,1 MB |

## Fehler auf dem Weg

- Der Dunst war anfangs so hell wie der Himmel und fraß die Kulisse unter der Sonne auf. Er ist jetzt 26 % dunkler.
- `cut()` löste sich nach 1M in jedem Bild selbst aus. Kantenglättung und Bewegungsunschärfe waren damit wirkungslos, sichtbar an Treppen am Starttor. Die Prüfseite zeigt den Zustand mit `__podracer.post.fresh`.
- Acht neue Regler fehlten im Standardprofil. Der Test „Speichern und Laden“ hat es gemeldet.

## Offen

- Der Hangar hat keine Tiefenschärfe, er läuft bis 1P ohne die neue Kette.
- Örtliche Nebelkörper aus 1G (Tunnelmünder, Methan, Gischt) fehlen. Senken und treibende Bänke sind da.
- Schattenauflösung am Pod: 4,4 mm statt 2 mm auf Ultra. 2 mm bräuchten eine eigene Karte und damit die 16. Textur.
- Kosten auf einer echten Grafikkarte sind ungemessen. Dafür den Messlauf mit beiden Ketten starten.

## Nicht geprüft

- Wirkung der Verdeckung auf besonnte Flächen (1D), Chromkugel (1F), Lichtschächte im Bild (1G) und scharfer Pod bei 110 m/s (1M). Der Software-Renderer schaffte diese Ansichten nicht im Zeitlimit.
- Wechsel zwischen zwei Himmeln im laufenden Rennen. Belegt ist nur die Rechnung dahinter.
- Bilder der übrigen 15 Strecken, Splitscreen und Bildraten.
