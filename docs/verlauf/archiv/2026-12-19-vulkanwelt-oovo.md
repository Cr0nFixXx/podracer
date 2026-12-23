# Vulkanwelt, Fahrzeugschäden und Oovo IV

**Probefahrt:** Im Hangar mit dem rechten Stick drehen. Mit der Quadra Lumber
auf Magma-Inferno bei Nacht boosten und danach auf Oovo IV durch Block 07 fliegen.
Für das Flimmern an den Auslässen die Linseneffekte einschalten.

![Oben: Anfahrt auf Block 07 und Durchfahrt im Gefangenentransfer von Block 12. Unten: Boost über Lava bei Nacht und Bodenprofil auf dem Dschungelmond.](2026-12-19-vulkanwelt-oovo.jpg)

Vier Aufnahmen aus dem kompilierten Spiel-Harness. Jede Ansicht hat 800 x 450
Pixel. Die Anlage auf dem Rundkurs und der Gefangenentransfer auf dem Sprint
sind befahrbare, eigens für diese Kurse modellierte Streckenabschnitte.

## Stand und Wiederaufnahme

`01a279d0-a348-7f10-b551-298310457dbd_Codex-07` wurde auf `69991cb` des
Zweigs `_Codex-06` begonnen. Nach PR #11 enthält der Zielzweig `_Codex` bei
`45a008b` denselben Git-Baum. Die Basis in [STATE.md](2026-12-19-vulkanwelt-state.md) bleibt
der ursprüngliche Startpunkt. Kein direkter Push oder Merge auf die Basis.

Die letzte Auslieferung ohne Git-Daten wurde zuerst mit `69991cb` verglichen.
Auf GitHub war bereits `a2fb9ca` mit dem offenen Schritt 4A vorhanden. Genau
diese Revision wurde wiederhergestellt und geprüft. Die Implementierung musste
nicht wiederholt werden. `dc401a5` sichert die Ergebnisse von 4A. Danach folgte
nur die Abschlussdokumentation. Für weitere Sitzungen die Branchspitze und den
PR prüfen, nicht den alten Stand aus der Sandbox zurückschreiben.

## Erledigt

### Vulkanwelt und Licht

- Die Kombination aus Leuchttextur, Kaskaden und lokalen Schattenlichtern
  benötigte auf dem Vulkanboden 17 Texturbindungen bei einem Limit von 16.
  Kies und Kruste nutzen jetzt die Basalt-Normalen mit. Farbe und Emission
  bleiben getrennt. Weder die Schatten noch das Gelände wurden abgeschaltet.
- Die weiße Blitzleuchte über dem Cockpit entfiel. Zwei Frontlampen und
  die beiden farbigen Positionslichter bleiben erhalten. Die Sternenkarte
  und die Warnleuchten der Strecke sind davon unabhängig.

### Racer

- `orbitStick` liest die Achsen 2 und 3 eines Standard-Gamepads. Innerhalb der
  radialen Totzone von 18 % bleibt die Ansicht stehen. Das erste echte Signal
  schaltet vom Werksbild auf das Live-Modell. Die Menüauswahl bleibt bei
  Steuerkreuz und linkem Stick. Die 22 Werksbilder wurden neu gerendert.
- Jeder Racer hat größere, unterschiedlich montierte Steuerblätter mit
  eigenen Profilen und Scharnieren. Die Gondeln stehen modellabhängig weiter
  außen. Beim Pagali Ironclad musste die obere Tandembank enger bleiben, damit
  sie unter der Kurvendecke im Magma-Inferno nicht anschlägt. Keine gelockerte
  Kollisionsgrenze. Alle 391 424 aufrechten Tunnelposen bestanden den Test.
- Drei Käfige mit je 12 x 12 Punkten arbeiten bei 120 Hz. Biegeverbindungen,
  diagonale Torsionsstreben und lokale Ermüdung verteilen einen Treffer. Die
  Verkleidung erhält passend zur Verformung aktualisierte Normalen.
- `fragmentSource` merkt sich die ursprünglichen Indexbereiche und liest die
  verformten Positionen beim Abtrennen. `Wreckage` lässt die Teile taumeln,
  abprallen und in der Neigung der Piste zur Ruhe kommen. Bis zu 96 Teile
  bleiben im Rennen; ruhende werden zuerst ersetzt. Keine neuen Hindernisse.
  Über Flüssigkeit, Abgrund oder in Schwerelosigkeit endet ihre Lebensdauer.
- Strahlen haben einen sichtbaren heißen Kern, unregelmäßige Druckzellen und
  feine Funken. Die Brechung folgt der projizierten Achse jeder Düse, mit bis
  zu sechs Auslässen am eigenen Pod und je zwei an zwei nahen Gegnern. Kein
  globales Aufhellen und keine Verlängerung der Boostfahne als Ersatz.

### Strecken

- `detention.ts` setzt die Gefängnisanlage aus 24 m langen Abschnitten zusammen.
  Auf dem Rundkurs liegen 18 Abschnitte ab Sample 1340 (Block 07, 432 m), auf dem
  Henker-Sprint elf ab Sample 3468 (Block 12, 264 m). Schleusen, Kontrollbrücken,
  fünf Zellenebenen, umlaufende Stege, Hof, Türme, Markierungen, Leuchten und
  Außenanlagen sind Teile der Szene. Die Decken nutzen die gemeinsame Liste der
  Überkopfhindernisse. Der vorhandene Kursverlauf blieb erhalten.
- Sechs Asteroidenprofile mit 3920, 10 580 oder 20 480 Dreiecken je nach
  Geometriestufe. Fels- und Regolithtexturen liegen im Objektraum. Die Brocken
  taumeln und driften quer, senkrecht und längs. Mittlerer Kollisionsdurchmesser:
  9,60 m im Rundkurs und 9,89 m im Sprint. Vorhersage und sichtbares Zentrum
  verwenden `zgRockAt`. Im Test wurde auch die Doppelform nachgeschärft.
- Blattfächer und verzweigte Silhouetten statt glatter grüner Kugeln. Auf
  Verkehrswelten steigt das Budget auf bis zu 42 Objekte einschließlich Tafeln
  und Logen. Kleinere Standorte haben vier bis vierzehn Schiffe. Mehrere feste
  Flugstraßen auf verschiedenen Höhen, keine Segelbarken.
- Kurze Windstufen, Rinnen, Gesteinsplatten, steilere Detailnormalen und ein
  zweiter Abtastschritt beim Parallax-Effekt geben den Pisten mehr Struktur.
  Zwei flache Geröllformen liegen auch in der Fahrlinie, ohne Kollisionen.
  Spuren und Bodenfedern teilen das Profil; Rampen, Tunnel und Seen bleiben frei.

## Prüfungen

`npm run harness:build`, `npm run build:web`, `npm run build` und `npm run check`
auf `a2fb9ca` bestanden. Web-Build: 89 Dateien mit 20 239 672 Bytes. Offline:
`dist/index.html` mit 26 174 409 Bytes. TypeScript, 347 Unit-Checks, 22 Racer,
17 Streckensimulationen und Netzwerk-Relay mit HTTP 200 bestanden.

Chromium mit Softwareadapter, Renderfaktor 0,78, kleine Texturen, reduzierte
Geometrie, Shaderdetail 2, SSR und Linseneffekte. Die Vulkanproben verwendeten
zwei Kaskaden sowie zwei lokale Schattenkarten mit 512 Pixeln. Keine Shaderfehler
in diesen Proben. Instanzzahlen gelten für die Szene, nicht nur den Bildausschnitt.

| Kurs und Backend | Probe | Ergebnis |
|---|---|---|
| Magma-Inferno, WebGPU | Nacht, `plough_990_0_92_0.88_0_0_1`, `p265_0_9_49` | Gelände sichtbar, Quadra bei 123 m/s, vier Flimmerachsen und vier feste Lichter |
| Aschefall-Sprint, WebGL2 | Tag, `p190_0_9_54` | Boden rechts und links der Piste sichtbar |
| Dschungelfluss-Sprint, WebGL2 | `p198_0_4.5_30`, `chase_293_0_49` | Sechs Transporter, 8837 Geröllinstanzen. Nach seitlichem Treffer am Aurora flogen acht Bauteile ab, alle ruhten nach zehn Sekunden und bewegten sich auch nach zwei weiteren Sekunden nicht. |
| Oovo-IV-Gefängnis, WebGPU | `p1280_0_7_85`, `p1410_0_6_78`, `w` | Einfahrt, Zellenhof und Röhre sichtbar. Elf Asteroiden. |
| Henker-Sprint, WebGL2 | `p3420_0_7_79`, `p3515_0_6_64`, `w` | Schleuse, Kontrollsteg und Röhre sichtbar. Neun Asteroiden. |

Alle 22 transparenten WebP-Werksbilder enthielten die volle Silhouette bei
1496 x 1056 Pixeln. Der Web-Build bei 1280 x 720 reagierte auf einen virtuellen
Standardcontroller in beide Richtungen. Fokus und Auswahl blieben gleich. Der
Bildunterschied im Modellfenster betrug 16,02 bzw. 18,51 von 255 und nach dem
Loslassen nur noch 0,03 bei reduzierter Bewegung. Die Auswahl Quadra Lumber mit
Eiskern blieb nach dem Neuladen bestehen. Die Einzeldatei startete offline mit
GPT-01.

## Grenzen

Kein Hardware-Benchmark und keine Messung mit physischem Controller. Kein
Mehrrechnertest. Offene Geräteproben: [TODO.md](handbuch/aufgaben.md), Abschnitt 1.
