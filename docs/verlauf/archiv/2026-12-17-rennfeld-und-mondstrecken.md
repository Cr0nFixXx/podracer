# Arena: Rennfeld, Antriebe, Wetter und Mondstrecken

Arbeitszweig `01a279d0-a348-7f10-b551-298310457dbd_Codex-05`, aufgebaut auf dem Merge von PR #9 (`e025ec4`). Letzte Codefassung `343bd91`, Prüfungen `5e54dad` und `760155f`. Die ausgelieferte Arbeitskopie ohne Git-Daten wurde vor der Wiederherstellung mit `57e21e0` verglichen. Der neuere Zweig wurde im Projektstamm wiederhergestellt. [STATE.md](2026-12-17-state.md) dokumentiert die Sicherungen. Kein Merge auf `arena`.

## Erledigt

### Rennfeld und Antrieb

Der bisherige Abbruch ab 62 m erfasste auch Staub und Gischt. Stattdessen sinkt die Partikelmenge mit der Entfernung. Die Obergrenzen sind je nach Detail 156, 270 und 385 m. Die sichtbaren Strahlen im Fernmodell sind davon getrennt: Jeder Auslass hat eine eigene Maske, einen weichen Rand und einen auch von hinten erkennbaren Kern. Die Mindestabdeckung orientiert sich an Sichtfeld, Tiefe und Bildhöhe. Sie verlängert die Flamme nicht. Der Nahstrahl ist unter Boost kürzer, enthält wandernde Kompressionszonen und feinere Funken. Das Hitzeflimmern bricht die Kontur lokal auf.

Das Wasser reagiert auch jenseits des Nahfeldes auf fahrende Gegner. Zu den feinen Zellen kommt ein Feld mit 2 m Zellgröße, auf Ein 192² und auf Fein 256² Zellen. Beide Felder bekommen den Triebwerksdruck. Regenimpulse werden nur einmal eingespeist. `sampleWake` verwendet dieselben Übergangsgewichte wie der Wasser-Shader für Pegel und Schaum. Damit entspringt die Gischt entfernter Gegner der bewegten Oberfläche.

### Racer und Schäden

- Spinner und Schaufeln laufen auf einer gemeinsamen Welle. `shaftAdvance` begrenzt den optischen Drehschritt relativ zum Schaufelabstand. Im Hangar unter **Lack**: Werk, Spirale, Warnring, Komet, Turbine und Eiskern. Die Vorschau nutzt dieselbe Musterfunktion wie der Rotor. Die Wahl bleibt im Profil gespeichert.
- Die Motorgondeln stehen je nach Modell 4,4 bis 13,2 cm pro Seite weiter außen. Hüllen neu vermessen, Kollisionskreise beibehalten. Beim Lenken öffnen sich die inneren Klappen, beim Bremsen beide Seiten. Die Servos bewegen auch die zusammengefassten Nahmodelle der Gegner.
- Jede Motorbank und das Cockpit haben je 80 statt 48 Verformungspunkte mit Längsträgern und Torsion. Klappen und Cockpitmetalle verformen sich mit. Bei der zweiten Schadensstufe lösen sich an detaillierten Modellen zusätzlich äußere Lüftungsteile. Eine beschädigte Kopplung wird als instabil gemeldet, bleibt aber sichtbar. Die Ausfallmaske gilt für die jeweilige Düse, nicht für die Energiebrücke.
- Bei einem direkten Treffer auf ein festes Hindernis bleiben 5,5 % Rückstoß in Normalenrichtung. Die tangentiale Bewegung bleibt erhalten. Bei frontalen Kontakten zwischen zwei Racern ist der Gegenimpuls ebenfalls kleiner. Streifkontakte behalten ihre bisherige Wirkung.

### Licht und Ladezeit

Ein ortsfester, gewichteter Neunpunktfilter glättet die Sonnen- und Kaskadenschatten. Die Nahkaskade endet bei rund 102 m. Zwei wiederverwendbare Scheinwerfer folgen den Auslässen. In Tunneln übernehmen abwechselnd nahe Deckenlampen die beiden Lichtplätze. Lokale Schattenkarten gibt es ab Schattenstufe 2 mit je 512², ab Stufe 3 mit je 1024² Pixeln. Im Splitscreen erhält jeder Spieler einen Platz.

IndexedDB enthält auch fertig gepackte PBR-Fotos und prozedurale Texturen mit eingemischtem Fotodetail. Quelle, Aufbereitungslogik, Farbwelt, Stärke und Zielgröße trennen die Einträge. Fehlt ein Foto, ersetzt das vorläufige Material nicht die fertige Version im persistenten Speicher. Der Cache ist optional und auf 420 MiB begrenzt. `?nocache` umgeht ihn.

`765f2a3` ergänzt die regionalen Detailkarten, Mineralstruktur, Kapillarwellen und Basaltschollen. `343bd91` lädt die Wolkenkarte (512 × 512) und die Makrostruktur (256 × 256) bereits parallel zur Renderer-Initialisierung. Damit profitieren der Himmel und die erste Umgebungsreflexion vom Cache. Gespeichert werden nur statische Kartendaten. Die animierte Beleuchtung, Wellen, Schaum und Wetter bleiben live.

### Wetter und Fahrbahn

- Der Methanfilm verwendet gegeneinander verdrehte und verzerrte Strukturen. Ein zweites Raster kam vom Visier. Zwei wiederverwendete, gefilterte Texturen für Tropfen und Laufspuren ersetzen das starre Bildschirmraster. Regen trifft See und Fahrbahn. Gischt gelangt stärker auf die Kamera, besonders hinter einem anderen Racer.
- Die Bugwelle ist kräftiger. Anhaltender Sturm baut höhere Wellen auf, ohne den ruhigen Zustand gleichermaßen anzuheben. Der separate Seespiegel filtert Farbe und Deckung gemeinsam mit neun Abtastungen auf Wasser und Eis. Die zusätzliche Glättung der Umgebung über SSR bleibt eisgebunden. Keine globale Unschärfe.
- **Dünenpass-Sprint:** Der Fuß eines Tafelbergs war breiter als die angenommene Stellfläche. Der größte tatsächliche Radius bestimmt jetzt die Freigabe. Der Abzweig zum letzten Stollen berücksichtigt die durchgehende Straßenneigung und trägt nur Material ab. Zur Orientierung dienen gestaffelte Leuchtbögen, seitliche Lichtpaare und laufende Wegweiser.
- Auf Naturpisten wechseln sich kurze Rippen, Mulden und unterschiedlich dichte Schuttfelder ab. Der Boden verwendet Parallax- und Mineralstruktur sowie höhenabhängige Übergänge zwischen Fahrbahn, Schultern und Gelände. Die kleinen Splitter sind nicht kollidierbar. `DustFront` setzt versetzte Partikelgruppen an der geneigten Piste frei, mit Pausen und wechselnder Höhe.

### Landschaft und Oovo IV

Die großen Leittafeln tragen sechs laufende Pfeile. Auf Seen und Plateaus zeigen sie geradeaus oder zur nächsten Kurve. Malastare hat keine Palmen oder Palmrosetten mehr. Glattere Kronen, mehr Blattzweige und organischere Sträucher erhalten ihre Form beim Wechsel der Detailstufe.

Auf den beiden Mondkursen gibt es gestaffelte Krater, Auswurfränder, eine eigene Regolithstruktur, Ringstationen, Schleusen, Antennen, Solarkollektoren und Schlepperwracks mit verstreuten Platten. Die zweite flache Planetenscheibe ist entfernt, der räumliche Ringplanet bleibt. Vier Asteroidenformen taumeln und driften auf drei Achsen. Rendering, Kollision und Gegnerplanung verwenden `zgRockAt` und dieselbe Rennzeit.

Flugverkehr nutzt feste, höhengestaffelte Korridore mit geraden Abschnitten und Umkehrbögen. Auf Verkehrswelten ist das Kontingent von `flyerPlan` auf 24 inklusive Holo-Tafeln und Zuschauerlogen begrenzt. Fliegende Segelbarken entfallen. Wasserfahrzeuge und Sonnensegel der Rennlager sind davon unabhängig.

## Prüfungen

### Letzter Stand

1. `npm run check` mit 336 Unit-Checks, Typprüfung, Audit aller 22 Racer, 17 Strecken und Relay (HTTP 200) bestanden. `npm run harness:build` und `git diff --check` bestanden.
2. `npm run build:web`: 89 Dateien mit 20 059 220 Bytes. `npm run build`: 25 939 384 Bytes. Offline-Start in Chromium ohne Netzwerk. Im Web-Build bei 1280 × 720 sechs Spinneroptionen und die Eiskern-Nahansicht geprüft. Quadra Lumber, Radiator, Helix und Eiskern nach Neuladen identisch, Dünenpass-Sprint gewählt.
3. Isolierter Test der beiden neuen Karten mit Seitenwechsel: 304 ms beim ersten Aufruf, 7,1 und 16,6 ms bei zwei Treffern. Ein auf ein Byte gekürzter Wolkeneintrag führte zu genau einem Treffer und korrekter Neuberechnung der Wolken. Mit deaktiviertem Cache null Treffer. Alle fünf Aufrufe lieferten dieselben Prüfsummen. Keine Messung der kompletten Ladezeit.

Zusätzliche Browserproben bei 800 × 450, Renderfaktor 0,77, Shaderdetail 2 und Dynamik „Fein“, reduzierter Geometrie- und Texturauflösung. WebGPU und WebGL2 auf Softwareadaptern, keine Shaderfehler. Emissionsabstände sind gemessene Stichproben, nicht die Ausblendgrenzen.

| Kurs | Probe | Befund |
|---|---|---|
| Dünenpass, WebGL2 | `p5199_0_4_40` und `p24_0_4_55_2_0_1` | Fahrbahn und Stolleneinfahrt frei |
| Aquilaris, WebGPU | Gewitter, `lead=98`, `plough_1108_0_105_1_2_0_1` | 133 m/s, Abgas und Gischt bei 209 m, 67 aktive Schaumproben über 110 m, Fernfeld 256², zwei Schattenkarten 512² |
| Methan-Derby, WebGL2 | Gewitter nachts, `chase_952_0_10` | Kein erkennbares Raster im Vergleichsbild, vier Geradeaustafeln und keine Palmrosetten |
| Oovo-IV-Gefängnis, WebGPU | `n` und `plough_2566_0_93_1_1_0_1`, `lead=284` | Nur der Ringplanet, elf Asteroiden, fünf Stationen, neun Wracks und 126 Platten in der Szene; Staub bei 270 m, Abgas bei 271 m |

Dünenpass und Oovo wurden mit `8401d7a` geprüft. Die Fahrproben auf Aquilaris und dem Methan-Derby wurden nach der reinen Cache-Erweiterung mit `343bd91` wiederholt. Der frühere 62-m-Abbruch ist entfernt. Der Regolith hat auf Shaderdetail 2 jetzt ebenfalls das Fernband bis 385 m, auf Detail 1 weiterhin 260 m.

### Vorherige Freigabe

Messungen von `17fbe56`, Sicherungen `3bb42db` und `52ad008`:

1. `npm run check`: TypeScript, **333 Unit-Checks, 22 Racer-Audits, 17 Strecken und Relay HTTP 200** bestanden. `npm run harness:build` und `git diff --check` erfolgreich.
2. `npm run build:web`: 89 Dateien, 20 057 976 Bytes. `npm run build`: 25 938 105 Bytes. Offline-Datei und Web-Build mit einem frischen Profil gestartet. Quadra Lumber mit Eiskern, Radiator und Helix ausgewählt. Nach Neuladen waren Racer und alle drei Optionen erhalten. Dünenpass-Sprint im Setup ausgewählt.
3. Im kompilierten Browser-Harness bei 800 × 450, Renderfaktor 0,77 und reduzierter Last mit Softwareadapter geprüft. Die nachstehenden Proben liefen ohne Shaderfehler. Instanzen sind Szenenzahlen, nicht gleichzeitig sichtbare Objekte.

| Kurs | Renderer und Probe | Ergebnis |
|---|---|---|
| Dünenpass | WebGL2, `p5199_0_4_40`, `p24_0_4_55_2_0_1` | Einfahrt vom Hauptweg und von Pfad 2 frei, Bögen sichtbar |
| Aquilaris | WebGPU, Gewitter, `plough_1108_0_105_1_3_0_1` | 136 m/s, drei Gegner, größter Abstand zur Kamera 147 m, Fernfeld 256², zwei lokale Schattenkarten 512² |
| Methan-Derby | WebGL2, Gewitter nachts, `chase_952_0_10` | unregelmäßige Linsentropfen, vier Geradeaustafeln, keine Palmrosetten |
| Oovo-IV-Gefängnis | WebGPU, `p455_0_5_52` | elf Brocken, sechs Stations- und neun Wrackinstanzen |

**Weitere Messungen aus dem gesicherten Arbeitsverlauf:** Auf identischer Codefassung sechs 512er Textursets im selben Chromium-Profil ohne Worker: 2386 ms beim ersten Lauf, dann 96 und 61 ms bei jeweils sechs Cache-Treffern und identischen Prüfsummen. Gemessen wurde die Texturarbeit, nicht der gesamte Rennstart. Der Fernstrahlvergleich bei 243 m ergab zuvor keine Änderung und danach 23 unterscheidbare Pixel beim Abschalten der Düsen. Die detaillierte Portalprobe fand mit 255 Querstrahlen keine blockierende Geometrie. Bei einer Aquilaris-Fahrt wurden 72 Gischtabfragen mit Schaum jenseits von 110 m gemessen.

## Grenzen

Die Freigabe ist kein Hardware-Benchmark. Komplette Rennen auf „Ultra“ mit mehreren Gegnern, Bildzeiten bei Wechseln der Schattenquellen, vollständige Ladezeiten, physische Gamepads und Betrieb zwischen mehreren Rechnern bleiben Geräteproben. Siehe [TODO.md](handbuch/aufgaben.md). Die gebauten Spielkopien sind keine versionierten Quellen.
