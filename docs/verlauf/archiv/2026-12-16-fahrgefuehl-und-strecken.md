# Arena: Fahrgefühl, Cockpit, Modelle und Strecken

Arbeitszweig `01a279d0-a348-7f10-b551-298310457dbd_Codex-04`. Grundlage ist der über PR #8 integrierte Stand von `_Codex-03`. Der Arbeitszweig wurde aus GitHub wiederhergestellt, ohne die alte lokale Kopie über die neueren Commits zu schreiben. [STATE.md](2026-12-17-state.md) enthält die Sicherungen. Es gab keinen Push auf `arena`.

## Erledigt

### Kabel und Sitz

Die Seile folgen den beiden Motorbänken und der Bewegung der Cockpitwinden. Ein flacher Sattel ersetzt den hohen Stützpfosten. Schlauch, Dichtung und Schelle sitzen am Antrieb. In der Innenansicht übernimmt `seatCamera` Position und Orientierung aus dem aktuellen Sitzrahmen, ohne eine zweite zufällige Verschiebung. Das Pendeln des Cockpits und der geschwindigkeitsabhängige Blickwinkel bleiben erhalten.

Bei der Endkontrolle blieb die Mitte der Winde zwar fest, die Außenkante der Hülse stimmte aber nicht mit der vergrößerten Aufnahme überein. Der erweiterte Test am Aurora meldete zuerst 0,130574 m Versatz bei 3,2-facher Ansichtsvergrößerung. Das ist ein Fehler im Darstellungsraum, nicht der Fahrphysik. `socketFrame` übergibt jetzt die vollständige Transformation. Durch die [projektive Gewichtung](../../adr/0003-cockpit-camera-enlarges-the-cockpit.md) bleiben die Seilpunkte auf den richtigen Blickstrahlen. Die Motorenden werden nicht mit dem Cockpit vergrößert. Bei 936 einzeln nachgerechneten Posen der Hauptseile betrug der größte Rechenfehler weniger als 1e-12 m. Das ist ein Geometrietest, keine Aussage zur Genauigkeit eines Bildschirmpixels.

### Modelle und Tuning

| Racer | Änderung | Dreiecke Ultra ab Werk / maximal im Teile-Audit |
|---|---|---:|
| Quadra Lumber | Vier freischwebende Motoren, eigene Hubphasen der oberen Gondeln, zwei getrennte Energiebrücken als X. Seile, Rotoren und Auslässe folgen den Gondeln. | 135 462 / 165 558 |
| Nautil IX | Keine seitlichen Räder mehr. Axiallüfter, offene Wellen und Kolbenbänke, Schläuche, Kühlleitungen, Leitkiele und flacher Bug. Neuer Sitz und freie Sicht auf beide Sättel. Kühlbank, Bremskufe und Heckruder sind Bruchteile. | 92 828 / 108 644 |
| GPT-01 | Neue Motoraufnahmen und schlankere Profile. | 80 416 / 96 232 |

An Flügeln, Finnen und Klappen nimmt der Querschnitt zur freien Kante hin ab. Tragende Kästen bleiben massiv. Die gemessenen Hüllen und Auditwerte sowie die drei Werksbilder sind im Repo. Die vorhandenen Modell- und Teile-IDs bleiben gültig.

### Federung und Nachbrenner

- Ortsfeste Unebenheiten, Tempo und Haftung verändern die Hubbewegung. Die Triebwerke federn versetzt. Schutzabstände, Sprungregeln und Kollisionshüllen bleiben verbindlich.
- Bei Fahrereingaben folgt der Zusatzschub dem Druck: nach 0,1 / 0,3 s etwa 55 / 97 % beim Einschalten aus dem Ruhezustand und 61 / 9 % nach dem Ausschalten aus Volllast. Die Anzeige misst weiter Hitze. Reparatur, Überhitzung und Ausfall unterbrechen den Schub sofort.
- Klang, Nachbrenner, Blickwinkel und Spuren reagieren auf den Druck. `bindExhaust` hält Partikel und Hitzeflimmern an den bewegten Düsen. Die autonome Streckenplanung behält ihre bisherigen Boostfenster für Einfahrten und Sprünge. Online wird der sichtbare Druck aus dem gepufferten Zustand abgeleitet.

### Materialien und Wasser

Versetzte Blechstöße, unregelmäßige Polsterbahnen, diagonal versetztes Carbon und schmale Leuchtleisten auf Oovo IV ersetzen besonders nachts sichtbare Raster. Kleine Bodendetails werden mit wachsender Entfernung gefiltert. Das ist kein Weichzeichner über dem gesamten Bild.

Wasser behält lange Wellen und reagiert weiter auf Wind, Regen und Schub. Kurze Wellen werden nach ihrer sichtbaren Pixelgröße gedämpft. Regenringe laufen vor dem Zellrand aus, die feine Blasenstruktur sitzt im Schaum. Die Grundflächen von Meer und Lava sind lokal horizontal wie die bewegten Felder. Dadurch wird die Normale nicht ein zweites Mal gedreht. Schaum und Sprühnebel lassen mehr Wasserfarbe durch.

### Strecke und Himmel

1. `turnGuides` wertet 52 m Straßenverlauf aus. Vier gelbe Pfeile leuchten nacheinander in Kurvenrichtung. Tafeln stehen außen, außerhalb von Abzweigen und geschützten Streckenstücken. Die Hinweise an Gabelungen bleiben separat.
2. `bedHeight` prägt Rinnen und flache Rippen in geeignete Fahrbahnen. Federung und Fahrspuren nutzen dieselbe Höhe. `roadChips` setzt Steinchen direkt auf die Dreiecke. Diese Steine erzeugen keine zusätzlichen Kollisionen. Rampen, Tunnel, Brücken, Reparaturstreifen und Seeübergänge bleiben frei.
3. Fächerpalmen, Lianen, Unterwuchs und gestaffelte Schirmkronen mit Brettwurzeln ergänzen den Wald. Regional gefärbte, verkippte Felsgruppen, Basaltsäulen, Schiefer und Erosionskanten unterscheiden die Welten. Nah- und Fernmodelle teilen Standorte und Silhouetten.
4. Zwei Wolkenschichten, Gegenlicht, Dämmerungsfarben und tiefe Dunstschleier folgen der Wetterentwicklung. Der Nachthimmel nutzt einen gefilterten Sternatlas und eine Mondoberfläche mit gekrümmter Lichtgrenze.

## Geprüft

Letzte Codefassung `ded4eea`, Prüfsicherungen `c6dab95` und `9a3e08c`. Der nachfolgende Abschlusscommit enthält nur Dokumentation.

- `npm run check`: TypeScript, 310 Unit-Checks, Audit aller 22 Racer, Physiksimulation aller 17 Strecken und Netzwerk-Relay mit HTTP 200 bestanden. `npm run harness:build` und `git diff --check` bestanden.
- `npm run build:web`: 89 Dateien, 20 035 028 Bytes. Im Browser bei 1280 x 720: erstes Profil mit GPT-01, Quadra und Nautil ausgewählt, am Nautil Orbit / Visier / Kühlrohre / Opal nach Neuladen wiederhergestellt, Dschungelfluss-Sprint gewählt.
- `npm run build`: `dist/index.html`, 25 915 098 Bytes. Start im Offline-Browser mit GPT-01 ohne Fehler.

Stichproben im kompilierten Renn-Harness mit Chromium, Softwareadapter, 800 x 450, Renderfaktor 0,82, reduzierter Geometrie- und Texturauflösung, SSR ein, Oberflächendynamik Fein. Keine Shaderfehler in diesen Proben.

| Strecke / Backend | Probe | Beobachtung |
|---|---|---|
| Aquilaris, WebGL2 | Quadra, klar, `plough_1108_0_112_1_0_0_1` | 138 m/s, Druck 0,995, getrennte Gondeln und Gischt |
| Dschungelfluss, WebGPU | Nautil, Tag, `p198_0_4.5_30`, `chase_293_0_72` | Straßenprofil, Waldsaum und beide Antriebe aus dem Sitz sichtbar |
| Boonta, WebGL2 | GPT-01, klare Nacht, `r` | Nachtmaterialien, Sterne und Licht an der Piste |
| Dschungelfluss, WebGL2 | selbe Kamera bei 0 und +0,54 s | Unterschiedliche Pfeilphasen. 13 Links- und 27 Rechtstafeln, 2785 Geröll- und 3107 Unterwuchsinstanzen in der Szene, nicht alle zugleich im Bild |
| Aquilaris, WebGPU | GPT-01, Gewitter, `plough_1108_0_100_1_0_0_1` | 135 m/s, Druck 0,995, unruhigeres Wasser und sichtbare Gischt |

Bei den ersten drei Proben zusätzlich jeweils 96 Lenkschritte bei 60 Hz mit Richtungs- und Kamerawechsel: Augenversatz 0, Richtungsabweichung unter 1e-12 im Sitzrahmen. Die 60 Hz sind der Zeitschritt der Simulation, keine gemessene Bildrate.

## Nicht geprüft

Bildzeiten auf einer echten Gaming-GPU, vollständige Rennen mit physischen Controllern, subjektive Abstimmung von Ton und Federung sowie Mehrrechnerbetrieb. Die offenen Geräteproben stehen in [TODO.md](handbuch/aufgaben.md).
