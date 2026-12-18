# Arbeitsstand: Arena / Codex

Basis: `arena` bei `28ef4363a2cd65598a853a230207f0a635fafc5d`.
Arbeitszweig: `01a279d0-a348-7f10-b551-298310457dbd_Codex-05`.
Nur auf diesem Zweig fortsetzen. Keine Zugangsdaten in Dateien oder Remote-URLs.

## Auftrag: Rennfeld, Antriebe, Wetter und Mondstrecken

**Abschluss 2026-12-17:** [Bericht, Messungen und Grenzen](docs/verlauf/2026-12-17-rennfeld-und-mondstrecken.md). Letzte Codefassung `343bd91`. GitHub hat die Produktions- und Rendererproben `5e54dad` und `760155f` bestaetigt. Die Ergaenzungen nach dem ersten Abschluss enthalten den Detailkarten- und Himmelscache, die Ultra-Reichweite fuer Mondstaub und reproduzierbare Fernfeldproben.

1. Wiederaufnahme nach einem Reset: Spitze von `01a279d0-a348-7f10-b551-298310457dbd_Codex-05` ueber `git ls-remote` pruefen und diesen Branch laden. Nicht auf die aeltere Sandbox-Version zurueckgehen.
2. Verifiziert: 336 Unit-Checks, 22 Racer, 17 Strecken, Netzwerk, Offline-Datei und Web-Build. `HANDOFF.md` nennt die offenen Geraeteproben. Kein Merge auf `arena` oder `_Codex`.
3. Der letzte Commit aktualisiert nur die Doku. Die Notizen darunter beschreiben fruehere Sicherungen, keine weiteren offenen Codeaufgaben.

## Sicherungen (neueste zuerst)

### Rendererproben der Freigabefassung

- GitHub bestaetigt `5e54dad`. Der Spielcode ist unveraendert seit `343bd91`. Neu gebauter Harness, 800 x 450, Renderfaktor 0,77, Shaderdetail 2, Oberflaechendynamik Fein. Keine Fehler auf den beiden Software-Backends.
- Aquilaris, WebGPU, Quadra im Gewitter mit zwei Gegnern (`lead=98`): 133 m/s, Druck 0,995. Wieder 67 aktive Schaumabfragen jenseits 110 m, Abgas und Gischt bis 209 m, Fernfeld 256 x 256 und zwei lokale Schattenkarten 512 x 512. Methan-Derby bei Nacht im Gewitter, Nautil IX, WebGL2: keine Palmrosetten, vier Geradeaustafeln, kein sichtbares regelmaessiges Tropfenraster.
- Alle Code- und Testschritte fertig. Ausstehend: Abschlussdoku mit exakten Build- und Testdaten, GitHub-Endabgleich. Kein Hardware-Benchmark.

### Produktionspruefung `343bd91`

- GitHub bestaetigt `343bd91`. `npm run build:web` (89 Dateien, 20 059 220 Bytes), `npm run build` (`dist/index.html`, 25 939 384 Bytes), `npm run harness:build` und `npm run check` bestanden. Typen, 336 Unit-Checks, alle 22 Racer-Audits, 17 Strecken und Relay mit HTTP 200 gruen.
- Beide Ausgaben in Chromium gestartet, Einzeldatei offline ohne Netzwerk. Im Web-Build bei 1280 x 720: sechs Spinneroberflaechen, Nahansicht Eiskern an Quadra Lumber, Radiator und Helix montiert. Nach Neuladen waren `bomquad`, Teile 10 / 0 / 11 und Spinner 5 unveraendert. Duenenpass-Sprint gewaehlt. Keine Browserfehler.
- Rest: Abschluss der Rendererproben nach der Cache-Erweiterung, Abschlussdokumentation und verifizierter Push. Keine ungesicherten Codeaenderungen.

### Vorladen von Wolken und Makrostruktur

- `6b312a6` auf GitHub bestaetigt. Die gemeinsame 512er Wolkenkarte und die 256er Makrostruktur werden jetzt aus IndexedDB parallel zur Renderer-Initialisierung gelesen, vor dem Bau des Himmels und der Umgebungsreflexion. Beide behalten die bisherigen Filter. Keine Speicherung des Wetterzustands. Eigene Generator- und Groessenkennungen; defekte Eintraege werden einzeln neu erzeugt. `?nocache` bleibt funktionsfaehig.
- Der neue Groessentest schlug zuerst fuer 256 px fehl. Beide Cache-Tests, Sternatlas, Typen und `git diff --check` bestanden. Chromium mit Seitenwechsel im selben Profil, isoliert fuer die zwei Karten: 304 ms kalt, 7,1 und 16,6 ms warm (je zwei Treffer), nach fehlerhafter Wolkenkarte ein Treffer, mit Cache aus null Treffer. Identische Pruefsummen bei allen fuenf Aufrufen. Keine Aussage ueber die gesamte Rennladezeit.
- Kontrollfahrten am wiederhergestellten Ausgangsstand vor dieser reinen Cacheaenderung: Duenenpass vom Hauptweg und im Stollen frei. Aquilaris im Gewitter mit zwei Gegnern: Ausstoss, Gischt und aktive Schaumproben bis 209 m, zwei lokale Schattenkarten mit 512 px. Oovo IV: nur der Ringplanet, 11 Asteroiden, 5 Stations- und 9 Wrackinstanzen, bei 270 m Mondstaub und bei 271 m Abgas gemessen. Methan-Derby ohne Palmrosetten und ohne sichtbares Tropfenraster. WebGL2 und WebGPU ohne Shaderfehler bei reduzierter Last.
- Noch die neuen Produktionsbuilds und die vollstaendige Pruefung der geaenderten Fassung durchfuehren, dann die Abschlussdokumentation nachziehen.

### Abgleich mit `8401d7a`

- Auslieferung ohne Git-Daten vor dem Wechsel gegen `57e21e0` geprueft. Wir arbeiten direkt auf dem eigenen Zweig `_Codex-05`, inklusive PR #9 und aller bisherigen Sicherungen. `git ls-remote` und HEAD bestaetigen `8401d7a`. Keine Quellen von anderen Zweigen ersetzt.
- Vor weiteren Aenderungen: `HANDOFF.md`, Verlauf, Fachregeln und den aktiven Code gegen den Auftrag geprueft. `npm run harness:build`, `git diff --check` und `npm run check` bestanden: 335 Unit-Checks, 22 Racer-Audits, alle 17 Strecken und Relay HTTP 200. Die Fahrproben mit dem neuen `lead`-Parameter laufen.
- Noch offen: Beim Wiederladen entsteht vor dem Weltbau erneut die aufwendige Wolkenkarte. Wiederverwendung der statischen Himmelsdaten pruefen, die Fahrbilder auswerten und die beiden Produktionsbuilds sowie die Abschlussdoku auf dem neuesten Stand sichern.

### Wiederholbare Sichtpruefungen

- GitHub `900a37b` bestaetigt. `tools/harness/game.ts` waehlt fuer die Planetenansicht `n` einen offenen hohen Abschnitt statt des inzwischen ueberdachten Samples 300. Bei `plough_` setzt `?lead=284` die Startabstaende der Gegner in Metern. Ohne Parameter bleibt der bisherige Abstand von 22 Samples erhalten. Keine Aenderung an Fahrverhalten oder Streckenlayout.
- Typen und Harness bestanden. Oovo-IV-Gefaengnis unter WebGPU mit `n` und `plough_2566_0_93_1_1_0_1`, `lead=284`: elf Asteroiden in vier Formen, sechs Stationen, acht Wracks und 112 lose Platten in dieser Szene (reduzierte Detailstufe). Positive Staubemission bei 274 m und Abgas bei 276 m, keine Shaderfehler. Naechster Schritt: Produktionspruefungen und abschliessende Dokumentation.

### Fernstaub auf Oovo IV

- `765f2a3` auf GitHub verifiziert. Die separate Regolith-Daempfung beendete auf Ultra den sichtbaren Mondstaub bei 260 m, obwohl die uebrigen Effekte bis 385 m reichten. Ein neuer Test war bei 300 m zunaechst rot. Das Fernband verwendet jetzt dieselbe Ultra-Reichweite wie die Abgaspartikel. Die letzten 90 m laufen weich aus. Die mittlere Stufe bleibt unveraendert, unsichtbare Partikel werden ausgelassen.
- Acht Mondstaubtests, TypeScript, Harness und `git diff --check` bestanden. Reale Emissionsprobe in Chromium: Boonta mit drei Gegnern Ausstoss und Pistenstaub bei rund 154 m. Oovo-IV-Gefaengnis mit einem weiter vorgesetzten Gegner auf Regolith, Shaderdetail 2: positive Deckkraft 0,36 jenseits von 270 m, gemessene Mondstaubemission bis 276 m und Abgasemission bis 292 m, keine Shaderfehler. Die Reichweiten sind Emitterabstaende, keine garantierte Sichtweite durch Berge oder Kurven.
- Der alte Blick `n` des Test-Harness endet an der Tunneldecke, nicht am Himmel. Diesen Testblick und die Fernfeldprobe reproduzierbar machen. Danach Builds und Abschluss.

### Detailkarten dauerhaft wiederverwenden

- GitHub `6fe5775` bestaetigt. `texStore` liest zusaetzlich einzelne validierte 512er RGBA-Karten aus demselben 420-MiB-Budget. `restoreSurfaceTiles` startet parallel zur Erzeugung der Weltdaten. Die Kennung trennt Regionalrelief, Geroell, Kapillarwellen und Basalt nach Kartentyp, Groesse und Generatorfassung. Keine gespeicherten Live-Wellen, Bewegungen oder Schadensdaten. Bei fehlendem Speicher oder ungueltigen Bytes greift der bisherige Generator.
- Neue Cache-Probe, beide PBR-Tests, TypeScript, Harness und Diff-Check gruen. Vorher hatten beim zweiten Aufruf nur die sechs grossen Maps Treffer. Chromium ohne Worker, 512er Texturtest Aquilaris: 1844 ms kalt, 88 ms erneut mit 6 Sets und 3 Detailkarten, 1647 ms ohne Cache. Zusatzprobe Vulkan inkl. Wellen und Kruste: 2743 / 93 / 2234 ms, 5 Sets und 4 Karten. Identische Pruefsummen in allen drei Durchlaeufen pro Probe. Nur Zeiten fuer die Texturarbeit, nicht das ganze Rennen.
- Die Eingangsproben bestaetigen die freie Einfahrt im Duenenpass aus zwei Richtungen und einen rasterfreien Methansee bei Nacht. Aquilaris mit drei Gegnern bei Gewitter unter WebGPU: Fernfeld 256 x 256, 62 Schaumabfragen jenseits von 110 m, Ausstoss bis 149,5 m, zwei 512er Schattenkarten. Oovo IV hat im Test elf driftende Brocken und sechs Stationsinstanzen. Als Naechstes Staub und Lichtwirkung im aktuellen Bild sowie die Produktionsversion pruefen, danach Abschlussdoku und Push.

### Wiederaufnahme bei `aed9a89`

- Den Projektordner ohne Git-Daten gegen `57e21e0` geprueft, keine ungesicherten Aenderungen. Der neuere, auf GitHub bestaetigte Zweig `_Codex-05` enthaelt PR #9 und die in diesem Auftrag angeforderten Arbeiten. Arbeitsbaum und Git-Historie im Projektstamm wiederhergestellt. `HANDOFF.md`, Fachregeln und bisherigen Abschlussbericht gelesen.
- Vor einer weiteren Aenderung `npm run harness:build`, `git diff --check` und `npm run check` erfolgreich: 333 Unit-Checks, 22 Racer, 17 Strecken und Netzwerk mit HTTP 200. Vorhandene Codefassung unveraendert seit `17fbe56`.
- Noch zu pruefen: neue Fahrbilder mit echten Gegnern, Duenenpass, Methan, Lampen und Oovo. Der Cache speichert die grossen PBR-Sets, erzeugt nach einem Seitenwechsel aber die prozeduralen Oberflaechenkarten (Regionalrelief, Geroell, Wellen und Lava) neu. Diese unveraenderlichen Karten zusaetzlich wiederverwenden, mit kaltem Start und deaktiviertem Cache vergleichen. Dann Builds, Testlauf und Doku abschliessen. Aeltere Eintraege sind historisch.

### Wiederherstellung und Gegenprobe auf `11bedcd`

- Die Sandbox ohne Git-Historie war beim Stand `57e21e0`. Vor dem Wechsel alle Dateien gegen diese Version geprueft und den neueren eigenen Zweig `_Codex-05` (`11bedcd`) direkt im Projektstamm wiederhergestellt. Kein Ueberschreiben anderer Arbeitszweige. Aeltere Sicherungen und der bisherige Abschlussbericht bleiben als Verlauf erhalten.
- Den Code gegen die aktuelle Aufgabenliste abgeglichen. Die Rennfeld-, Antriebs-, Wetter- und Mondstrecken-Aenderungen ab PR #9 sind in diesem Zweig bereits enthalten. `npm run harness:build`, `npm run check` mit 333 Unit-Checks, 22 Racer-Audits, 17 Strecken und Relay HTTP 200 sowie `git diff --check` bestanden.
- Weiter: letzte Einfahrt, Fernwirkung, Licht, Methan und Oovo im neu gebauten Browser-Harness pruefen. Beim erneuten Laden den Ressourcenpfad kontrollieren, Restfehler beheben, Produktionspruefungen und Abschlussdoku sichern.

**Abgeschlossen am 2026-12-17.** [Abschlussbericht mit Aenderungen, Tests und Grenzen](docs/verlauf/2026-12-17-rennfeld-und-mondstrecken.md). Letzte Codefassung `17fbe56`, Freigabe `82ef252`. Nach Wiederherstellung erneut geprueft und als `3bb42db` und `52ad008` auf GitHub bestaetigt. Die Abschlussrevision enthaelt nur Dokumentation.

- [x] Fernstrahlen, Staub, zweites Wellenfeld und Gischt, Duenenpass, Spinner und Methanraster.
- [x] Schattenfilter, lokale Schattenlichter, fertige PBR- und Mischtexturen im Cache.
- [x] Lenk- und Bremsklappen, Motorabstand, Antriebe, Verformung und Teileverlust, Abprall und aktive Kopplung.
- [x] Wasser und Regen, Leittafeln, Vegetation, Oovo IV, Flugkorridore, Windstaub und Gelaende.
- [x] 333 Unit-Checks, 22 Pod-Audits, 17 Strecken, Netzwerk, beide Builds, UI- und Renderproben. Offene Hardwaretests stehen in `TODO.md`.

Die folgenden Sicherungen sind historische Zwischenstaende. Ihr jeweiliger naechster Schritt ist durch den Abschluss oben abgeloest.

Nach Reset nur die Spitze von `_Codex-05` laden. Zuerst diese Sicherungen und `HANDOFF.md` lesen. Zwischenstaende hier, danach Commit und Push auf diesen Zweig mit `git ls-remote` pruefen. Uebrige Doku erst zum Abschluss. Keine Aenderungen auf `arena` oder dem Sammelzweig.

## Sicherungen Codex-05

### Letzte Fahrproben der wiederhergestellten Fassung

- Sicherung `3bb42db` auf GitHub bestaetigt. Stichproben der Spielfassung `17fbe56` im frisch gebauten Harness (Chromium, Softwareadapter, 800 x 450, Renderfaktor 0,77). Alle vier Szenen ohne Shader- oder Browserfehler.
- Duenenpass-Sprint, WebGL2, GPT-01: von der Hauptstrecke `p5199_0_4_40` und im Abzweig `p24_0_4_55_2_0_1` freie Einfahrt, gestaffelte Leuchtboegen und keine den Weg versperrende Mesa. Methan-Derby, WebGL2, Quadra Lumber: Gewitter bei Nacht mit Linsentropfen, vier Geradeaustafeln, keine Palmrosetten.
- Aquilaris, WebGPU, Nautil IX, drei Gegner, Gewitter: 136 m/s, Druck 0,995, vier Geradeaustafeln, grobes Feld mit 256 x 256 Zellen, beide lokalen Schattenkarten 512 x 512. Entferntester Pod 147 m von der Kamera. Oovo-IV-Gefaengnis, WebGPU: elf Asteroiden, sechs Stations- und neun Wrackinstanzen in der Szene, nicht zugleich im Sichtfeld.
- Die Wiederholung bestaetigt den dokumentierten Stand. Keine weiteren Codeaenderungen erforderlich. Abschlussbericht und Fachregeln aktualisieren und mit finalem SHA-Abgleich pushen.

### Abschlussabgleich nach Reset bei `82ef252`

- Lokale Arbeitskopie ohne Git-Metadaten gegen den vorherigen Stand `57e21e0` geprueft, keine ungesicherten Aenderungen. Den neueren, auf GitHub bestaetigten Arbeitszweig `_Codex-05` mit PR #9 in den Projektstamm uebernommen. Seine Quellen sind identisch mit Code-Commit `17fbe56`. Weder den Sammelzweig noch `arena` veraendert. HANDOFF, Sicherungen und Fachregeln gelesen.
- Erneut bestanden: `npm run harness:build`, `npm run build:web` (89 Dateien, 20 057 976 Bytes), `npm run build` (`dist/index.html`, 25 938 105 Bytes), `npm run check` (Typen, 333 Unit-Checks, 22 Pod-Audits, alle 17 Strecken und Relay inklusive HTTP 200), `git diff --check`.
- Chromium: Einzeldatei offline und Web-Build mit GPT-01 gestartet. In der Rotoransicht der Quadra Lumber Eiskern gewaehlt, Radiator und Helix angebaut. Alle sechs Spinneroptionen vorhanden; `10:0:11` und `hub 5` nach Neuladen unveraendert. Duenenpass-Sprint eingestellt. Keine Browserfehler.
- Letzte Stichproben: Duenenpass, Aquilaris mit drei Gegnern, Methan-Derby und Oovo IV. Danach nur die Abschlussdokumentation und verifizierter Push. Alte Sicherungstexte darunter sind historisch.

### Freigabe von `17fbe56`

- Code-Commit auf GitHub bestaetigt. `npm run check` mit Exit 0: Typen, 333 Unit-Checks, 22 Racer-Audits, alle 17 Strecken und Relay HTTP 200 bestanden. `npm run harness:build`, `npm run build:web` (89 Dateien, 20 057 976 Bytes), `npm run build` (25 938 105 Bytes) und `git diff --check` gruen. Der erste Einzeldateibau wurde unter Speicherlast beendet; Wiederholung separat mit begrenztem Node-Heap und zwei Go-Threads erfolgreich.
- Standalone-Datei offline, Web-Build mit Chromium bei 1280 x 720. GPT-01 als Startauswahl. Quadra Lumber, alle sechs Spinneroptionen, Komet in der direkten Rotoransicht, danach Orbit und Kuehlrohre gewaehlt. Nach Neuladen exakt dieselbe Kombination. Duenenpass im Setup ausgewaehlt. Keine Browserfehler.
- WebGL2: Duenenpass 5199 und Pfad 2 bei 24 und 85 kontrolliert, Stolleneingang frei und Leuchtboegen sichtbar. Boonta mit drei Gegnern: Ausstoss bis 141 m, Staub bis 140 m erfasst. Methansee nachts bei Gewitter mit Linse, vier Geradeaustafeln, keine Palmrosetten. WebGPU: Oovo-IV-Gefaengnis mit elf Brocken, sechs Stationen, neun Wracks. Aquilaris nach Gischtkorrektur erneut unter WebGPU geprueft. Alle mit reduzierter Aufloesung und ohne Shaderfehler, keine Hardware-FPS.
- Texturmessung ueber drei Seitenaufrufe im gleichen Chromium-Profil, sechs Sets zu 512 px. Ohne Worker: 2386 ms kalt, 96 und 61 ms mit je sechs IndexedDB-Treffern. Pruefsummen von Farbdaten, Normalen und vorhandener Emission identisch. Einzelmessung der Texturarbeit, keine Zeit fuer den ganzen Rennstart.
- Jetzt ausschliesslich Doku finalisieren und den Abschlusscommit mit GitHub vergleichen. Alle Spielaufgaben des aktuellen Auftrags sind im Zweig.

### Hoehe und Schaum am entfernten Gischtemitter

- Ausgangsstand `d47162c` auf GitHub bestaetigt. `waterDeck.sampleWake` ueberblendet die simulierte Hoehe und den Schaum beider Wellenfelder mit denselben Fensterrand- und Entfernungsgewichten wie die Darstellung. `Game.podWake` nutzt das Ergebnis fuer den Austrittspunkt, den Druck und die Luftbeimischung. Ein wiederverwendetes Ergebnis, keine GPU-Ruecklesung. Die reine Nahfeldprobe lieferte bisher ausserhalb ihres Fensters immer null.
- Neuer Test fuer beide Dynamikstufen zuerst rot (fehlende Abfrage), dann gruen: voller Nahanteil, stetiger Uebergang, Fernanteil und keine Altwerte hinter beiden Feldern. In der WebGPU-Probe auf Aquilaris bei Gewitter mit Nautil IX und drei Gegnern 72 Gischtabfragen mit Schaum jenseits von 110 m. Hoechster Schaumanteil dort 0,753, maximale absolute Auslenkung 0,191 m. Fernster Gegner am Ende 139 m entfernt. Beide lokalen Schattenkarten 512 px aktiv. Keine Shaderfehler. `git diff --check` und Harness-Build bestanden.
- Das erste kombinierte Zeitfenster fuer Wasser- und Typpruefung war waehrend mehrerer Softwaregrafikproben zu kurz. Isolierte neue Probe erfolgreich. Gesamtlauf und beide Builds sind separat angesetzt. Danach Profil, Offline-Start, Gesamtbericht und verifizierter letzter Push. Uebrige Codeaufgaben sind enthalten.

### Abgleich der aktuellen Rennfassung bei `6ff195b`

- Der Arbeitsbaum ohne Git-Historie entsprach `57e21e0`. Vor dem Wechsel gegen diese Revision geprueft. Den neueren eigenen Zweig `_Codex-05` mit allen Zwischenstaenden direkt im Projektstamm wiederhergestellt. `git ls-remote` bestaetigt `6ff195b`, PR #9 ist im Zweig enthalten. Keine Aenderung an `arena` oder dem Sammelzweig.
- `HANDOFF.md`, `STATE.md`, Fachregeln und Implementierung geprueft. `npm run harness:build` und `npm run check` erfolgreich: Typen, 332 Unit-Checks, 22 Racer, alle 17 Strecken, Netzwerk inklusive HTTP 200.
- Bei der Endkontrolle fehlt der Anschluss des Gischtemitters an das Fernfeld: Die GPU liest beide Felder, `Game.podWake` liest nur `world.water.field`. Bei mehr als 100 m liegt die Oberflaeche der Gegner ausserhalb dieses Fensters. Naechster Schritt: Spritzhoehe und Schaum der Gischt aus beiden Fenstern mit demselben Uebergang ablesen. Dann Endproben, Builds, Projektdoku und letzter Push. Die Eintraege darunter sind historische Zwischenstaende.

### Fernstrahlen von hinten

- Portalstand `37b423f` verifiziert. Das Ausblenden der Kegelspitze war von der Seite korrekt, erzeugte genau von hinten jedoch ein dunkles Zentrum. In kleinen Renderzielen konnten beide Duesen zwischen den Pixelmitten verschwinden.
- `podAssembly.ts` speichert pro Auslass den radialen Versatz zur eigenen Achse im bestehenden Attribut. `distantExhaust` gibt zu kleinen Kegelraendern eine begrenzte Mindestabdeckung aus Sichtfeld, Tiefe und tatsaechlicher Viewporthoehe; die Spitze wird nicht verschoben. Von hinten wird der heisse Kern sichtbar, von der Seite bleibt das Ende weich. Keine zusaetzliche Geometrie, keine zusaetzlichen Draws und keine laengere Boostflamme. Die Ausfallmaske pro Motor und die Kopplung bleiben getrennt.
- Der neue Test war zuerst am Aurora rot. Beide `exhaust:`-Pruefungen, Typen, Harness und Diff-Check gruen. Kontrollbilder (Aquilaris, 720 x 405, intern 547 px breit, 78 Grad): aktive gegen abgeschaltete Duesen bei 96 / 173 / 243 m in Fahrtrichtung unterschieden sich unter WebGL2 vor dem Filter in 14 / 16 / 0, danach in 22 / 46 / 23 Pixeln. WebGPU danach 23 / 48 / 23. Messung in getrennten Bildausschnitten bei unveraenderter Kamerapose, mindestens 12 Helligkeitsstufen in einem Kanal. Beide Renderer ohne Shaderfehler.
- Naechster Schritt: letzte Funktions- und Bildproben, Produktionsbuilds, Gesamtlauf und Doku. Keine offenen Codepunkte aus dem Abgleich bei `e7a310a`.

### Duenenpass: Orientierung an der letzten Abzweigung

- `6525491` auf GitHub bestaetigt. Die Mesa stand seit `5bfc970` nicht mehr im Weg. Mit Geometrie 3 und Detail 1,6 war die stark beleuchtete Kurvenaussenwand aus dem Anflug aber praktisch nicht vom Fels neben dem Portal zu unterscheiden. Nur der Stollen in der Mesa bekommt nun weniger Umgebungslicht, neun nach hinten gestaffelte Boegen, paarige Lichtleisten und sechs mit der Rennzeit laufende Wegweiser an der Aussenseite. Alle Stuetzen ausserhalb der Fahrbahnbreite. Keine neuen Kollisionskoerper oder Aenderungen am Streckenverlauf.
- Vergleich WebGL2 (Hauptweg 5199, Nebenstrecke 2 bei 24/55/85), WebGPU bei Daemmerung am Portal. Neue Sichtprobe im Browser bei Geometrie 2: 255 Querstrahlen auf dem befahrbaren Innenstreifen von Pfad 2 bei 12 bis 180 in 1,5 / 4 / 7,8 m Hoehe, keine Treffer. Alle fuenf `terrain:`-Checks, Typpruefung, Harness und Diff-Check gruen.
- Als Naechstes die Darstellung direkt von hinten: Bei fixer Kameralage und 547 Pixeln Renderbreite hat das Abschalten der Duesen am fernsten der drei Testgegner keinen Pixel geaendert (243 m in Fahrtrichtung). Am LOD-Mesh selbst waren die Kegel vorhanden. Danach Produktions- und Fahrpruefung, Doku, abschliessender Push.

### Wiederaufnahme und Fernmodellpruefung bei `e7a310a`

- Gelieferter Arbeitsbaum ohne `.git` war identisch mit `57e21e0`. `_Codex-05` aus GitHub in den Projektstamm geholt, Vorgeschichte und Spitze `e7a310a` verifiziert. Alle Codeaenderungen bis `5113d3a` sind enthalten. `HANDOFF.md`, Fachregeln und bestehende Sicherungen gelesen. Kein Merge nach `arena`.
- Frisch ausgefuehrt: `npm ci`, `npm run harness:build` und `npm run check` gruen mit Typen, 330 Unit-Checks, allen 22 Racern, 17 Strecken und Relay HTTP 200. Die Fernmodelle haben markierte, aber schmale offene Strahlkegel (kleinster Basisradius 0,23 m). Der Blick genau in die Duese trifft die ausgeblendete Kegelspitze. Auf kleinen Renderzielen droht dort ein Aussetzer.
- Offen: letzte Stolleneinfahrt am Duenenpass aus dem Anflug lesbarer machen, Deckung der Fernstrahlen verbessern und pruefen. Dann Abschlussproben, beide Builds und Doku. Alte Zwischeneintraege weiter unten sind historisch.

### Endkontrolle ab `91dbfd8`

- Die gelieferte Arbeitskopie ohne Git-Daten mit `57e21e0` verglichen (identisch, keine ungesicherten Quellen). Den eigenen Branch `_Codex-05` auf GitHub gefunden und im Projektstamm wiederhergestellt. `git ls-remote` bestaetigt `91dbfd8`, letzter Code darin `5113d3a`. Alle unten protokollierten Teilaufgaben sind enthalten. Kein Eingriff in `arena` oder den Sammelzweig.
- Erneut `npm ci`, `npm run harness:build` und `npm run check` erfolgreich: Typen, 330 Unit-Checks, 22 Racer, alle 17 Strecken, Relay HTTP 200. `HANDOFF.md`, Fachregeln und die Sicherungen gelesen. Referenzbundle fuer den direkten Bildvergleich ausserhalb des Repos aufbewahrt.
- Noch offen: Einfahrt der letzten Nebenstrecke des Duenenpass-Sprints aus der Anflugperspektive lesbarer machen, Fernstrahlen bei kleinem Bild pruefen. Danach Produktions-, Browser- und Fahrtests, vollstaendige Doku und abschliessender Push.

### Cache, Licht und Streckenbilder

- `5113d3a` bestaetigt. Browserprobe mit den echten Bildquellen und IndexedDB (Sand, Schlamm, Basalt, Kies, Eis und Lava, je 512 px ohne Worker): erster Aufruf 1461 ms, danach 73,3 und 57,7 ms mit je sechs Treffern und identischen Pruefsummen der Farb- und Normaldaten. Das sind nur die sechs Textursaetze, keine Rennladezeiten.
- WebGL2: Methansee nachts bei Gewitter mit unregelmaessigen Tropfen und vier Geradeausmarken. Auf Oovo IV am Gefaengnis elf Brocken, sechs Stationen, acht Wracks, auf dem Henker-Sprint unter WebGPU neun Brocken, fuenf Stationen, drei Wracks. Szenenzaehlung bei reduziertem Detail. Im Himmel nur der modellierte Ringplanet. Sichtproben an Hauptweg und Einfahrt des Duenenpass-Stollens (Hauptweg 5199, Pfad 2 bei 24, Geometrie 3) ohne blockierenden Mesa-Fuss. Keine Shaderfehler.
- Noch verbessern: Aus der Anflugperspektive wirkt die beleuchtete Kurvenwand im Stollen trotz freier Durchfahrt wie eine rote Sperre. Fahrtrichtung und Tiefe direkt im Portal lesbarer machen. Im Rennfeld die direkt von hinten gesehenen Abgasstrahlen auf kleine Bildschirmgroesse pruefen. Danach Endpruefung und Abschlussdokumentation.

### Bewegliche Lenk- und Bremsklappen auch an Gegnern

- GitHub `8fe473e` bestaetigt. Zuerst fehlgeschlagener Test: im zusammengefassten Nahmodell der Gegner gab es keine Scharnierdaten. Jetzt speichert das Rumpfmesh je Blatt die Scharnierachse und den vorzeichenbehafteten Ausschlag. Der gemeinsame Shader dreht Position und Normale nach der Federung und Verformung. Feste Teile bleiben unbewegt. Keine zusaetzlichen Meshes oder Draws. Spieler und Gegner verwenden denselben zeitbasierten Servoantrieb, auch bei Wechseln der Detailstufe.
- Typpruefung, beide `servos:`-Tests bei 30/60/144 Hz, Harness und Diff-Check gruen. Fahrprobe mit drei Gegnern auf Boonta (WebGL2) und Aquilaris (WebGPU): nach 0,4 s Lenken innen etwa 0,59 rad, nach Gegenlenken Seiten getauscht, bei voller Luftbremse beide Seiten etwa 1,05 rad. Cockpitwinkel immer 0. Bei der ersten Browserprobe wurde der kleine Restwinkel nach vorheriger KI-Lenkung faelschlich als Fehler gewertet. Pruefung auf zeitabhaengiges Abklingen statt sofortiges Springen auf null bestaetigt. Keine Shaderfehler.
- Die Fernproben zeigen Staub und Ausstoss bis 140 m, die drei Gegner im Gewitter bei 46/92/136 m mit getrennten Fernstrahlen und Schaumspitzen 0,855/0,764/0,802 im Grobfeld. Boonta: zwei 512er Schattenkarten an den Auslaessen, im Tunnel 22/23 m ueber dem Pod. Aquilaris: 1024er lokale Karten. Reduzierte Sonnenkarten und Renderaufloesung fuer Softwareadapter.
- Offen: die restlichen Streckenbilder und Cachemessung auswerten, den optischen Eindruck einer geschlossenen Felswand am befahrbaren Duenenpass-Stollen abklaeren. Danach Gesamtpruefung, Abschlussdoku, Push.

### Spinner, Teile und Energiesicherung im Produktionsspiel

- GitHub bestaetigt `294f9b5`. `dist/index.html` offline und `build/` ueber HTTP mit GPT-01 gestartet. Im Produktionshangar 22 Racer und sechs Spinner sichtbar. Eiskern in der echten Rotor-Nahansicht geprueft. Nach Wechsel zum Teile-Reiter und Neuladen blieben Radiator, Wabe, Helix, Opal und Eiskern zusammen erhalten (`gpt01|10:10:11|0000000|11|hub 5`). Bei 5 Prozent Zustand der Quadra mit Komet blieben beide Energiebruecken sichtbar. Alle sechs Spinner im Hochformat erreichbar. Keine Browserfehler.
- Im Codeabgleich noch eine Luecke gefunden: die neuen Lenk- und Bremsklappen bewegen sich beim Spieler, die Nahmodelle der Gegner enthalten aber statisch zusammengefasste Klappen. Diese auf denselben Servoantrieb umstellen, ohne die Zahl der Draws zu erhoehen. Parallel laufende Fahrproben betreffen den Stand vor dieser Ergaenzung. Danach Code erneut pruefen, Gesamtdoku und letzter Push.

### Abgleich der Spielfassung bei `b549caa`

- Die Arbeitskopie ohne Git-Metadaten stimmte vor dem Wechsel mit `57e21e0` ueberein. Nur die eigene Fortsetzung `_Codex-05` wiederhergestellt. `git ls-remote` bestaetigt `b549caa`. `HANDOFF.md`, Fachregeln und Zwischenstaende geprueft; alle bisherigen Codeaenderungen bis `553c97c` sind enthalten. Kein Merge, keine Aenderung an `arena`.
- Unabhaengiger Lauf in der frischen Umgebung bestanden: `npm run check` mit 328 Unit-Checks, 22 Racer-Audits, 17 Strecken und Relay HTTP 200. `npm run harness:build`, `npm run build:web` (89 Dateien), `npm run build` (25 934 713 Bytes) erfolgreich.
- Die offenen Abschlussproben laufen mit den gebauten Versionen: Werk / Spinner / Anbauteile nach Neuladen, Schaden, Fernwirkung und Licht im Rennen, letzte Duenenpass-Zufahrt, Mondstrecken und Methan. Anschliessend nur noch bestaetigte Restfehler, Gesamtdoku und Push auf den Zweig oben.

### Wiederherstellung und Produktionslauf ab `553c97c`

- Vor dem Wechsel den ausgelieferten Stand ohne Git-Daten vollstaendig mit `57e21e0` verglichen. Keine lokalen Quellaenderungen. Aktuelle eigene Fortsetzung `_Codex-05` vom Server im Projektstamm wiederhergestellt, `553c97c` per `git ls-remote` bestaetigt. `HANDOFF.md`, Fachregeln und Sicherungen gelesen. Kein Merge nach `arena` oder in den Sammelzweig.
- Auf diesem Stand `npm run check` erfolgreich: 328 Unit-Checks, Typen, 22 Pod-Audits, alle 17 Strecken, Relay HTTP 200. `npm run harness:build`, `npm run build:web` (89 Dateien, 20 054 602 Bytes) und `npm run build` (25 934 713 Bytes) bestanden. Beide Einstiege starten mit GPT-01.
- Offen: Spinner und Teile in der Produktionsfassung nach Neuladen kontrollieren, letzte Rennproben auswerten, Dokumentation und finaler Push. Die technischen Zwischenstaende einschliesslich des Fotocaches sind auf dem Zweig vorhanden.

### Fertige Mischtexturen und erweiterte Stollenprobe

- Vorherige Sicherung `75541d2` auf GitHub bestaetigt. Letzte Duenenpass-Abzweigung bei Geometrie 3, Detail 1,6: Eingang und Inneres mit Kamera auf 24/55/85 von Pfad 2 kontrolliert. Die rote Flaeche aus der Ferne ist die Kurvenaussenwand. 2666 Querstrahlen auf Hauptweg 5130 bis 5319 und ganzem Pfad 2: keine Mesa im Weg. Alle 30 Treffer liegen an den fuenf vorgesehenen Hindernissen (Samples 281, 404, 540, 751, 866; seitlich +/-6,5 m). Keine zusaetzliche Sperre an der Abzweigung.
- Bei wiederholtem Start wurden Fotodetails auf prozeduralen Sets trotz Cache-Treffer erneut pixelweise eingemischt. Jetzt gehen die fertigen Farb-, Hoehen- und Normaldaten in IndexedDB. Ein kurzer Fingerabdruck aus Bild, Aufbereitungslogik und Staerke trennt sie von alten Karten und photolosen Ersatztexturen. Keine doppelten Kopien pro Neuberechnung.
- Chromium, 512 px, Sand, Basalt, Schlamm und PBR-Kies, drei Warmstarts vor/nach: 119/112/119 ms gegen 44/44/56 ms. Vier Cache-Treffer pro Durchgang, zuvor drei Detaildurchlaeufe, jetzt null. Alle vier Pruefsummen ueber die vollstaendigen Farb- und Normalmaps identisch. Nur die Texturvorbereitung, keine Gesamt-Ladezeiten. Beide `packed photos:`-Checks, TypeScript und Diff-Check gruen.
- Naechster Schritt: Produktionslauf auf diesem Stand, Hangar und Offline-Start, Abschlussdokumentation und finaler Push.

### Fahrprobe: Rennfeld, Licht und Mondkurse

- `1deed7d` auf GitHub bestaetigt. Im kompilierten Harness bei 800 x 450 mit reduzierten Einstellungen geprueft. Boonta mit drei Gegnern und Boost unter WebGL2: Ausstoss und Staub bis 137 m gemessen. Zwei aktive lokale 512er Schattenkarten an den Antrieben, im Tunnel bei Sample 852 an den Deckenlampen etwa 22 m ueber dem Pod.
- Aquilaris bei Gewitter mit WebGPU, Linseneffekt, Kaskaden und Dynamik Fein: alle drei entfernten Modelle mit Strahl, Ausstoss und Gischt bis 137 m. Bei Abstaenden 45/92/134 m Hoechstwerte des Schaums im groben Feld von 0,834/0,699/0,892 im Umkreis von 10 m je Gegner. Zwei aktive 1024er Schattenkarten. Testweise reduzierte Sonnenkarten, keine Messung der Hardware-Bildrate.
- Oovo IV unter WebGL2: zwei aktive lokale Schattenkarten im Tunnel, 11 Brocken in der Szene, sechs Stationen und neun Wracks. Henker-Sprint unter WebGPU: neun Brocken, fuenf Stationen und drei Wracks. Szenenzaehlung mit reduzierten Details, nicht alle Objekte gleichzeitig im Bild. Auch die Methan- und Duenenpass-Proben liefen ohne Shaderfehler.
- Weiter: verbleibende Sichtpruefung und Endkontrolle von Profil, Cache und beiden Builds. Zum Abschluss die uebrige Doku schreiben, verifiziert auf `_Codex-05` pushen.

### Abgleich der Rennfassung `78c6f16`

- Projektlieferung ohne Git-Daten vor dem Wechsel gegen `57e21e0` verglichen. Der Baum war unveraendert. PR #9 liegt in `e025ec4`, die eigene Arbeit bis `78c6f16` in `_Codex-05`. Diesen Zweig im Projektstamm wiederhergestellt und mit `git ls-remote` bestaetigt. Keine Aenderungen auf `arena` oder dem Sammelzweig.
- `HANDOFF.md`, die Sicherungen und Fachregeln gelesen. `npm run check` erfolgreich: TypeScript, 327 Unit-Checks, Audit aller 22 Racer, 17 Strecken und Relay (HTTP 200). `npm run harness:build` bestanden. Die Codeaenderungen aus den vorigen Sicherungen sind vorhanden.
- Noch zu pruefen: Fernwirkungen mit mehreren Gegnern, beleuchteter Tunnel und beide Oovo-Kurse auf dem aktuellen Stand. Danach beide Produktionsbuilds, Dokumentation, letzter Commit und SHA-Vergleich.

### Spinnerauswahl und Fahrproben

- `2826ccf` auf GitHub bestaetigt. Die sechs Spinner standen im Reiter Lack bislang als reine Beschriftungen, und der Einlass-Fokus war nur im Reiter Teile aktiv. Jetzt haben die fuenf Texturen eine Miniatur aus derselben Musterfunktion wie das 3D-Material. Bei Auswahl zeigt die Kamera die echte bewegte Achse aus der Naehe. Nah- und Gesamtansicht sind umschaltbar; der Pilot hat weiterhin seine eigene Nahansicht.
- Chromium mit GPT-01: alle sechs Ziele in 1280 x 720 und 800 x 1000 erreichbar. Keine unerreichbaren Gamepad-Ziele im Portraet. Eiskern mit Helix nach Neuladen wiederhergestellt. Quadra Lumber mit Komet bei 5 Prozent Restzustand: Energiebruecken weiterhin an. Typpruefung, beide Rotor- und alle fuenf Strukturtests sowie Diff-Check bestanden.
- Nebenzweig der letzten Duenenpass-Gabelung unter WebGL2 mit Geometrie 3, Detail 1,6, Proben `p5199_0_4_40` und `p24_0_4_55_2_0_1` ohne blockierenden Mesa-Fuss. Aquilaris mit drei Gegnern, Gewitter, WebGPU und Fein unter Boost ohne Shaderfehler (135 m/s). Naechster Schritt: letzte Fern-, Licht- und Mondproben und Produktionslauf. Doku erst dann vervollstaendigen.

### Methanregen und Linsenspritzer

- Wiederaufnahme `3dfd032` von GitHub bestaetigt. Neben dem bereits korrigierten Methanfilm gab es ein Bildschirmraster: je ein Tropfen in einer Zelle und 30 feste Strahlen im Fahrtwind. `visor.ts` erzeugt beim ersten Bedarf zwei wiederverwendete, mip-gefilterte Brechungsfelder mit unregelmaessigen Tropfen, kleineren Satelliten und auslaufenden Spuren. Der vorhandene Kamera-Pass liest sie nach Alter, Schwerkraft und Fahrtwind. Der Fahrtkorridor bleibt besser erkennbar. Die Kamera behaelt ihre Gischt, den gruenen Methanton, Tunnelausblendung und den Schalter fuer Linseneffekte. Kein neuer Vollbildpass oder Upload pro Frame.
- Vorher/Nachher bei `chase_952_0_10` auf dem Methan-Derby, Gewitter, WebGL2, je gegen dasselbe Bild ohne Visierregen. Normierter Rasteranteil bei 10,8 Perioden je Bildhoehe (Fenster +/- 0,25): horizontal 0,409 auf 0,090, vertikal 0,451 auf 0,063. Anteil merklich veraenderter Pixel 4,14 auf 5,83 Prozent. Die Tropfen wurden also nicht einfach entfernt. `chase_952_0_125` und WebGPU mit Nautil IX bei 135 m/s unter Boost ohne Shaderfehler.
- Neue Linsenprobe, alle sechs `lens:`-Checks, Typpruefung, Harness-Build und `git diff --check` gruen. Als Naechstes: Hangar- und Rennfeldkontrolle, letzte Integrationschecks, beide Builds, Doku und finaler Push.

### Kontrolllauf ab `d998def`

- Die gelieferte Arbeitskopie ohne `.git` war mit `57e21e0` identisch. Im Projektstamm die Historie und den aktuellen Arbeitszweig `_Codex-05` von GitHub wiederhergestellt. `git ls-remote` bestaetigt `d998def`. Keine lokalen Quelldateien verworfen, keine Aenderungen am Sammelzweig oder `arena`. `HANDOFF.md`, `STATE.md` und Fachregeln gelesen.
- Vor neuen Aenderungen `npm run check` und `npm run harness:build` gruen: 326 Unit-Checks, 22 Racer, 17 Strecken, Relay HTTP 200. Die bisherigen Arbeiten an Duenenpass, Antrieben, Fernwirkungen, Physik, Oberflaechen und Oovo IV sind enthalten.
- Referenz unter WebGL2 im Methan-Derby bei Gewitter: `chase_952_0_10`, dasselbe Bild mit nur dem Linsentropfenwert auf null, dann `chase_952_0_125`. Ohne Shaderfehler. Naechster Schritt: Visier ohne Zell- und Speichenmuster, danach letzte Integrationspruefungen, Builds und Doku.

### Schlusspruefung ab `e12e7e9`

- Die lokale Lieferung ohne Git-Daten entsprach unveraendert `57e21e0`. Den eigenen Nachfolger `_Codex-05` im Projektstamm wiederhergestellt, Spitze `e12e7e9` mit GitHub verglichen. `HANDOFF.md`, Fachregeln und Sicherungen geprueft. Der Stand enthaelt die bisherigen Aenderungen an Rennfeld, Luftbremsen, Rotoren, Schaden, Licht und Cache sowie den Strecken inklusive der korrigierten letzten Duenenpass-Gabelung.
- Ausgangspruefung vor weiteren Eingriffen: `npm run check` (326 Unit-Checks, Typen, Audit der 22 Racer, alle 17 Strecken, Relay HTTP 200) und `npm run harness:build` erfolgreich. Unveraendertes Referenzbundle fuer Vorher/Nachher ausserhalb des Arbeitsbaums gesichert.
- Naechster Schritt: regelmaessige Tropfenmuster auf dem Visier im Methanregen beseitigen. Danach Renn- und Hangarkontrolle, Produktionspruefung, Doku und abschliessender Push. Keine Aenderungen an `arena`.

### Duenenpass: letzte Stollenzufahrt

- `c385c16` auf GitHub bestaetigt. Die Mesa selbst war durch `5bfc970` bereits von der Piste entfernt. Im schraegen Anflug `p24_0_4_55_2_0_1` endete der Sand trotzdem in einer Treppenkante. `forkSoil` vergleicht nun den Abstand zur durchgehenden Hauptfahrbahn, interpoliert ihre Querneigung und laesst Sand auf der steinigen Nebenstrecke weich auslaufen. Der zusaetzliche Auftrag nutzt das vorhandene Mischmaterial. Keine Aenderung der Streckenpunkte, Fahrphysik oder der Tunnelhuelle.
- Der neue Hoehentest deckte im ersten Entwurf ein Anheben tieferer Abzweige auf. Jetzt nur Abtrag, keine Erhoehung durch die Anpassung. Alle vier `terrain:`-Checks, Typpruefung und `git diff --check` bestanden. WebGL2, Geometrie 3, Detail 1,6: Hauptweg 5160 bis 5258 und Pfad 2 von 0 bis 107. 414 Querstrahlen (1,5 und 4 m), kein Treffer in 800 Gruppen inkl. Mesa, Terrain und Tunnelwand. Durchfahrt, Belag und Galerie im Bild kontrolliert.
- Naechster Punkt: Visierregen. Im eingefrorenen Gewitterbild auf dem Methansee verschwindet das gruene Punktmuster bei Abschalten nur der Linsentropfen. Die Wellen und die Reaktion des Wassers dabei nicht abschalten. Anschliessend Kontrollfahrten und Doku.
### Schlussrunde ab `49a23f8`

- Die Arbeitskopie ohne Git-Historie entsprach `57e21e0`. Nach Pruefung den bereits weiterentwickelten eigenen Zweig `_Codex-05` bis `49a23f8` in den Projektstamm geholt und die SHA gegen GitHub geprueft. Keine Aenderung an `arena` oder am Sammelzweig. Alle frueheren Arbeitspakete bis `209c250` enthalten. Keine Neuentwicklung auf dem alten Stand.
- `HANDOFF.md` und Fachregeln gelesen. `npm run harness:build` und `npm run check` auf der gelieferten Spitze bestanden: 324 Unit-Checks, TypeScript, 22 Racer, 17 Strecken, Relay HTTP 200. Referenzbundle fuer reproduzierbare Vorher-/Nachher-Proben ausserhalb des Arbeitsbaums gespeichert.
- Letzte offene Punkte: sichtbarer Belagwechsel am Duenenpass (Hauptweg 5188, Stollenpfad 2), regelmaessige Muster auf dem Methansee bei Regen, abschliessende Fahr- und Profilpruefungen, Builds und Gesamtdokumentation.

### Wiederaufnahme der letzten Bildkontrolle bei `3c24f8d`

- Der lokale Arbeitsbaum ohne Git entsprach exakt `57e21e0`, keine eigenen ungesicherten Dateien. Die neuere GitHub-Spitze von `_Codex-05` im Projektstamm wiederhergestellt, mit `git ls-remote` verglichen und `HANDOFF.md` sowie Fachregeln gelesen. Keine Ruecknahme der vorhandenen Arbeit, kein Push auf `arena` oder den Sammelzweig.
- Vor dem Eingriff: `npm run check` mit 324 Unit-Checks, Typen, 22 Racern, 17 Strecken und Relay (HTTP 200) erfolgreich. `npm run harness:build` gruen. Die zuletzt offenen Punkte in diesem Zweig sind die sichtbare Gabelungsnaht beim Duenenpass und das Punktmuster bei Methanregen, danach Abschlusspruefungen und Doku.

### Rennfeld und Stollenzufahrt nach `209c250`

- GitHub bestaetigt `209c250`. Duenenpass mit Geometrie 3, Detail 1,6: 414 Querstrahlen ueber den befahrbaren Innenbereich (Hauptstrecke 5160 bis 5258 und Stollenpfad 2 von 0 bis 107, 1,5 und 4 m hoch). Kein Treffer in den 74 Mesa-Gruppen, auch zusammen mit Terrain, Fels, Hoehle und Tunnelwand kein Treffer in 798 Gruppen. Vier Kameras inkl. `p24_0_4_55_2_0_1` und `p58_0_4_42_2_0_1` bestaetigen die Durchfahrt. In der schraegen Ansicht ist noch eine gezackte Materialgrenze zwischen den beiden Pisten zu sehen.
- Drei Gegner im kompilierten Harness: Boonta im Sandsturm unter WebGL2 mit Ausstoss- und Staubemission bis 156 m. Aquilaris im Gewitter mit SSR, Linse, Shaderdetail 2 und Dynamik Fein unter WebGPU: aktive Fernstrahlen und Gischt bis ca. 150 m; rund 0,32 m Wellenhub und 0,78 Schaum im Bereich des Gegners bei 148 m. Oovo IV in der Roehre und an der Station (sechs Stationen, acht Wracks, 112 Platten bei Testdetails) ohne Shaderfehler. Methan-Derby bei Nacht ohne Palmen. Reduzierte Bild- und Texturaufloesung. Ein externer Testfilter wurde zuerst am falschen Harness-Abschnitt angesetzt; nach Korrektur alle genannten Proben gruen, im Spiel kein solcher Eingriff.
- Noch die Naht an der Abzweigung und das sichtbare Punktmuster bei Methanregen klaeren. Danach Endtests, Abschlussdokumentation und Push.

### Fahrbahn- und Gelaendeuebergaenge

- `521da8a` verifiziert. Gemeinsame, hoehenabhaengige Mischfunktion mit begrenztem Kontrast und voller Deckung an den Enden. Sand, lose Erde, Strassenschultern und Wechsel zwischen Passagen laufen jetzt ueber die Breite des vorhandenen Streifens aus. Die feinste Struktur klingt unterhalb der Pixelaufloesung ab. Kies- und Beckengewichte nutzen die vorhandene Randzeile benachbarter Gelaendekacheln. An Gabelungen werden nur die Materialgewichte weicher, die Hoehe und die Kollisionsbahn aendern sich nicht.
- Ufer und Geroell laufen unregelmaessiger aus. Fels hat eine zusaetzliche Projektion fuer flache Kanten, die Auflage auf Eisbaendern beruecksichtigt die Hoehe. Verdeckter Beckenboden glaenzt und leuchtet nicht mehr durch Gestein. Keine neue Texturbindung oder Renderstufe.
- Test `terrain: split` reproduzierte zuerst die harte Grenze. Jetzt beide Terrain-Tests, Typen, Harness und Diff-Check gruen. WebGL2-Vergleich mit festen Kameras auf Boonta und Dschungelfluss: weichere Raender, keine Shaderfehler. Bei `p107_0_8_31_0_0_-2` sank das 95. Perzentil des Helligkeitssprungs benachbarter Zeilen im Uebergang von 2,45 auf 1,00 (8 Bit, einzelne Stichprobe). WebGPU mit Parallax und SSR auf Frostspalt `p110_0_4_42` und am Eissee `chase_3860_0_58` bestanden.
- Weiter mit der Kontrolle des Duenenpasses, Rennfeld und der uebrigen Spielpfade sowie beiden Builds und Doku. Zwischenstaende weiter nur hier sichern.

### Abgleich mit `68a3627`

- Lieferstand ohne Git-Metadaten vor dem Wechsel mit `57e21e0` verglichen: unveraendert. Die neuere eigene GitHub-Spitze `68a3627` von `_Codex-05` einschliesslich aller bisherigen Rennfeld-, Licht-, Modell-, Wetter-, Mond- und Bodenarbeiten im Projektstamm wiederhergestellt. `arena` und Sammelzweig nicht angefasst. `HANDOFF.md`, diese Sicherungen und die Fachregeln gelesen.
- Eingangslauf `npm run check`: Typen, 323 Unit-Checks, 22 Racer, alle 17 Strecken und Relay HTTP 200 bestanden. Harness gebaut, Eingangsbundle fuer Vergleichsfahrten gesichert.
- Zuerst die Uebergaenge zwischen Untergruenden, Schultern und Gelaendeschichten verbessern. Dann die Ferneffekte realer Gegner, Duenenpass und uebrige Aenderungen im Browser kontrollieren und beide Builds sowie Abschlussdoku sichern. Die folgenden Eintraege sind historisch.

### Wiederaufnahme am 17.12. bei `172fe29`

- Den abgegebenen Arbeitsbaum ohne Git-Historie gegen `57e21e0` geprueft (identisch), danach den eigenen neueren Zweig `_Codex-05` mit der auf GitHub bestaetigten Spitze `172fe29` ins Projektroot zurueckgeholt. `HANDOFF.md`, Sicherungen und Fachregeln gelesen. Keine neuen Aenderungen am Sammelzweig oder an `arena`.
- `npm run harness:build` und der unabhaengige Eingangslauf von `npm run check` erfolgreich: Typen, 323 Unit-Checks, Audit der 22 Racer, alle 17 Strecken und Relay mit HTTP 200. Eingangsbundle fuer Vergleichsbilder gesichert. Die folgenden Eintraege sind die vorhandenen Arbeitsschritte, keine neu zu implementierenden Auftraege.
- Offen: weichere Uebergaenge von Fahrbahn und Gelaendeschichten, erneute Sicht- und Funktionsproben (insbesondere Duenenpass und Gegner in der Ferne), Builds und Schlussdoku.

### Untergrund, Parallax und Schutt

- `2430a44` auf GitHub verifiziert. Zusaetzliche gebrochene Querrippen und Mulden ueber die gemeinsame Funktion fuer Gitter, Schwebefederung und Spuren. Laengs dichter auf offenem Naturgrund, quer je nach Geometriedetail 14/22/32 Basissegmente. Gerollte, flache Splitter jetzt auch teilweise auf der Fahrlinie sowie an geeigneten Pisten und Duenen. Instanzen ohne Kollision, dunklere Basis, andere Groessenverteilung. Geroell liegt auf dem geneigten Dreieck. Eigene hoehenverschobene Mineraltextur, staerkeres POM auf unversiegeltem Boden.
- Der neue Profiltest war zunaechst rot. Mittlere quadratische Kruemmungsamplitude (Wurzel, 2 m Abstand im Erdprofil) von 0,01861 auf 0,04965 m. Nach der ersten Fassung zwei Spurpunkte unter der Sollhoehe: negative Mulden auf lockeren Boeden laufen nun vor der 14-cm-Grenze aus. Keine Toleranz gelockert. Drei Boden-, sieben Spur-, sechs Sand-, zwei Federungs- und Windtest sowie Typecheck und Diff-Check bestanden.
- WebGL2 Dschungelfluss, reduzierte Einstellungen, `p192_0_2_39` und `p198_19_1.8_17` ohne Shaderfehler. 6919 statt 3566 kleine Steine in der gesamten Szene, nicht gleichzeitig sichtbar. Weiter mit Materialgrenzen und abschliessenden Kontrollen.

### Boeen auf der Piste

- `5b48cbc` auf GitHub bestaetigt. Im Nahbereich die flachen Sandzeichnungen durch einzelne Partikelgruppen mit Pausen ersetzt. `DustFront` startet an einer geneigten Stelle der Strecke, getrennt pro Ansicht. Groessere Partikel steigen mit unterschiedlicher Geschwindigkeit auf, waehrend bodennahe neben ihnen verwehen. Die Wetterdecke bei Staub erzeugt nur am Boeengipfel noch einzelne hoehere Wolken. Fernspur deutlich reduziert, Schneefegen separat beibehalten.
- Eigener Zufallsstrom und zeitbasierte Abstaende. Kein Aufwirbeln ueber Seen, Eis, Deck, Mondstaub oder unter Tunneldecken. Windprobe bei 30/60/144 Hz auf ebener Referenz, zwei Schneefegen-Checks, Typen und Diff-Check bestanden. WebGL2-Vergleich auf Boonta `plough_228_0_77_1.55` im Sandsturm: die hellen flaechigen Pinselstriche sind verschwunden. Den Endstand mit dem neuen Boden noch einmal pruefen.
- Weiter: Relief, kleine nicht kollidierende Steine und Schutt, anschliessend Materialuebergaenge und Endpruefungen.

### Abgleich und Eingangstest ab `6c5b5c8`

- Lokale Sandbox ohne Git-Metadaten gegen den vollstaendigen Baum von `57e21e0` geprueft. Die unveraenderte Kopie mit der verifizierten Spitze `6c5b5c8` von `_Codex-05` wiedervereinigt. `HANDOFF.md`, Fachregeln und gesicherte Schritte gelesen. Keine Aenderung am Sammelzweig und an `arena`.
- `npm run check` einschliesslich Typen, 321 Unit-Checks, 22 Racer, 17 Strecken und Relay HTTP 200 erfolgreich. Harness gebaut, Referenzbundle fuer dieselben Testkameras gesichert. Rennfeld, Antrieb, Schatten, Cache, Wetter, Schilder, Verkehr und Mondkurse bereits in diesem Zweig vorhanden.
- Naechste Schritte: selektive Boeen ueber losem Grund, Relief/Geroell, Uebergaenge, Kontrollfahrten und beide Builds. Nur hier den Zwischenstand notieren und nach jedem Schritt den Push pruefen.

### Wiederaufnahme bei 3f26335

- Arbeitsbaum ohne Git gegen `57e21e0` verglichen und den eigenen Branch `_Codex-05` im Projektstamm wiederhergestellt. Die entfernte Spitze `3f26335` enthaelt die unten protokollierten Spielaenderungen inklusive der Stationen auf beiden Mondkursen. Weder `arena` noch der Sammelzweig wurden veraendert.
- `HANDOFF.md`, Sicherungen und Fachregeln geprueft. Aktueller Harness gebaut und Referenzfassung zum Bildvergleich gesichert. Typen und 321 Unit-Checks vor den Aenderungen bestanden. Vollstaendigen Lauf einschliesslich aller Strecken auch nach den Aenderungen pruefen.
- Offen: vereinzelte aufsteigende Staubboeen statt flacher Streifen, staerkeres Bodenprofil mit kleinem Geroell sowie bessere Materialuebergaenge. Danach Kontrollfahrten, beide Builds und Abschlussdokumentation.

### Oovo IV: Startschleusen und Wrackfelder

- `eb34eaa` verifiziert. Beide Oovo-Kurse tragen nun Ringstationen mit Schleuse, Leuchtsegmenten, Antennen und Solarkollektoren sowie abgestuerzte Schlepper mit offenen Streben und Triebwerken. Truemmerplatten liegen einzeln auf der tatsaechlichen Gelaendehoehe. Stationen und Wracks werden gegen alle Fahrwege und belegte Standorte geprueft und fuer den Luftverkehr reserviert. Maximal fuenf instanzierte Zeichnungen fuer die Anlagen inklusive Truemmer.
- Drei Mondtests sowie Typen und Harness bestanden. In der Testszene auf dem Gefaengniskurs sechs Stationen, zehn Wracks und 140 Platten; auf dem Henker-Sprint fuenf Stationen und vier Wracks. WebGL2 und WebGPU ohne Shaderfehler. Nahbilder der Anlagen und Bild der uebrigen Mondlandschaft kontrolliert.
- Als Naechstes: flache Windschleier sparsamer und in raeumlichen Schueben, dann Fahrbahnrelief und Uebergaenge. Danach Abschlusspruefungen und Dokumentation.

### Oovo IV: Einschlagfelder

- Vorherige Sicherung `36a2b08` verifiziert. Zwei ueberlagerte Einschlagfelder erzeugen asymmetrische Krater, abgestufte Haenge, Auswurfsaeume und in grossen Becken eine zentrale Erhebung. Die Verformung setzt erst neben der Piste ein. Die Metallboeden und -waende behalten ihre eigenen Materialien.
- Eigene periodische Regolithstruktur aus Staub, Splittern und 330 kleinen Einschlaegen. Gemeinsamer Profilquerschnitt mit der Geometrie, vorhandener Detail-Sampler und Mipmaps statt zusaetzlicher Texturbindung. Die erste Probe meldete noch die allgemeine Kiesnormalmap. Nun beide `lunar:`-Tests, Terrain-Test, Typen, Harness und Diff-Check gruen. Krater aus der Hoehe und Ansicht 1050 unter WebGL2 ohne Shaderfehler geprueft.
- Weiter: Mondstationen und teilversunkene Wracks abseits aller Fahrlinien, danach Boden und Boeen.

### Oovo IV: Himmel und Asteroiden

- `4a5dc8b` auf GitHub bestaetigt. Der Eingangslauf hat einschliesslich 17 Strecken und Relay (HTTP 200) bestanden. Die flache zusaetzliche Scheibe samt Strichen im Himmel ist entfernt. Der beleuchtete Ringplanet in `world.ts` bleibt erhalten.
- Vier Asteroidenformen mit Bruchflaechen und Erzadern, unterschiedlichem Taumeln und Drift auf drei Achsen. Das Gefaengnis hat elf, der Henker-Sprint neun Brocken, Radien gemessen 2,60 bis 4,31 m. Renderer, Kollision und KI nutzen `zgRockAt` mit Rennzeit. Die Aufteilung in vier instanzierte Gruppen aendert weder die Anzahl noch die Startabstaende.
- Neue Groessenprobe schlug zunaechst in Roehre 0 fehl. Jetzt neun `zerog:`-Tests inklusive Modellradius, Deckabstand, Seitenwand und KI, Typpruefung und Harness gruen. WebGL2 Aufnahmen 455/464 und WebGPU 551/1050 ohne Shaderfehler. Weiter: Krater, Stationen und Wracks.

### Abgleich mit `d67d6f2`

- Das gelieferte Projekt ohne Git-Daten entsprach `57e21e0`. Unveraenderten Inhalt vor dem Wechsel geprueft, den eigenen Folgebranch `_Codex-05` im Root wiederhergestellt und entfernte Spitze `d67d6f2` bestaetigt. `HANDOFF.md`, Fachregeln und Sicherungen gelesen. Nichts in den Sammelzweig oder `arena` uebertragen.
- Die Aenderungen bis `fbddb1d` sind vorhanden: Duenenpass, Fernwirkungen, Spinner, Mechanik, Schaden, Wasser, Wetter, Spiegelung, Cache, Schatten, Vegetation, Leitsystem und Flugrouten. Eingangspruefung: Harness, Typen, 317 Unit-Checks und Audit aller 22 Racer gruen. Die bisherige Fassung des Spiel-Harness fuer Bildvergleiche gesichert.
- Naechster Punkt: vier Roehren auf Oovo IV mit eindeutig geformten groesseren Asteroiden und laufzeitabhaengiger Drift; zweite Planetenscheibe entfernen. Danach Krater und Stationen, Staub, Pisten und Uebergaenge. Nach jedem Schritt hier dokumentieren und Push verifizieren.

### Fortsetzung der Mond- und Bodenrunde

- Arbeitskopie ohne Git-Metadaten mit `57e21e0` verglichen, den neueren eigenen Zweig `_Codex-05` aus GitHub in den Projektstamm geholt und Remote-Spitze `fbddb1d` bestaetigt. `HANDOFF.md`, die Fachregeln und dieses Protokoll gelesen. Der Zweig enthaelt die unten gesicherten Korrekturen bis einschliesslich Flugverkehr. Keine Uebernahme aus einem fremden Zweig. `arena` bleibt unveraendert.
- `npm run harness:build` und die 317 Unit-Checks des Ausgangsstands gruen. Ausgangsbilder fuer Oovo IV und den Duenenpass mit festem Seed vorbereitet. In Oovo ist die zweite Scheibe im Himmelsmaterial unabhaengig vom Ringplaneten aus `world.ts`; alle Asteroiden nutzen dasselbe Kugelmesh.
- Offen: Asteroiden und Himmel, Krater und Mondstationen, aufbrechende Bodenboeen, plastischere Pisten und natuerliche Uebergaenge. Dann Kontrollfahrten, beide Builds und abschliessende Doku. Weiter nur auf `_Codex-05`.

### Luftverkehr

- GitHub `eb548d6` bestaetigt. Das fliegende Segelschiff samt Modell entfernt, die Wasserfahrzeuge bleiben. Auf den Verkehrswelten hoechstens 24 Flugobjekte einschliesslich Zuschauerboxen und Tafeln, statt bisher bis 133 bei voller Detaildichte. Keine zusaetzlichen Zufallskreise mehr. Andere Welten eine kleine Faehre bzw. auf Oovo zwei Patrouillen.
- Feste Korridore ab Streckenstationen, lange Geraden und stetige Umkehrboegen, Versatz nach Flugplan, Hoehenstaffelung und Abstand zu Landschaft und Nebenstrecken. Vier aktualisierte Flugtests auf allen Strecken inkl. Trennung, Hoehen, Ausrichtung und Modellbudget bestanden. Typen und Harness gruen. Weiter: Asteroiden und Mondlandschaft.

### Vegetation

- `f2559f9` verifiziert. Faecherpalmen nur auf Aquilaris und Dschungelmond, auch niedrige Palmrosetten auf Malastare entfernt. Die dortigen Schilf-, Gras-, Pilz- und Buschgruppen bleiben erhalten.
- Mehrstufige runde Kronenkerne, mehr Blattzweige auch im Fernmodell, weiche Normalen am Riesenbaum, gerippte Kiefernetagen und organische Straeucher mit gewelltem Umriss statt harter Facetten. Drei Hain-Tests inkl. Geometriebudget und Biomen, Typpruefung und Diff-Check gruen. Methan-Derby bei Regen nachts mit aktiven SSR und Linse unter WebGL2: keine Palmeninstanzen, keine Shaderfehler. Weiter mit Flugverkehr.

### Leitsystem ueber offenen Passagen

- `e925de1` bestaetigt. Auch die Tunnelprobe mit GPT-01 unter einer echten Deckenleuchte (Dschungelfluss 460) hat zwei lokale Schattenkarten ohne Shaderfehler erzeugt.
- Die 9,35 m breite Vierertafel ist durch sechs animierte Pfeile auf 15,6 x 3,58 m ersetzt. Auf Seen und Plateaus eigene, weiter aussen stehende Sockel. Kalte Vorwaertspfeile auf Geraden, gelbes Lauflicht in Kurvenrichtung. Pruefung zuerst rot auf Boonta, jetzt gruen fuer alle 17 Strecken inkl. geschuetzter Abschnitte und Abstaende.
- Typen und Harness gruen. Aquilaris in WebGL2 mit Quadra und drei Gegnern, Gischt und Spiegelungen: 15 Tafeln, davon vier Geradeausmarken; Bild der See-Einfahrt kontrolliert. Naechster Schritt: weichere Pflanzen und keine Palmen auf Malastare.

### Schatten und lokale Beleuchtung

- GitHub `1bebb2c` bestaetigt; Ausgangslauf auch mit 17 Strecken und Relay gruen. Sonnenlicht mit ortsfestem gewichteten Neunpunkt-PCF statt pixelweise gedrehtem Muster, erste Ultra-Kaskade dichter am Fahrer, weniger Normalenversatz nahe der Kamera. Der Filter bleibt beim Klonen der Kaskaden erhalten.
- `RaceLights` haelt zwei echte, farbige Spots fuer die bewegten Duesen. An der Tunneldecke wechseln sie auf die vorhandenen alternierenden Deckenleuchten. Tote Antriebe leuchten nicht. Ab Schattenstufe 2 zwei Schattenkarten (512 bzw. 1024), je ein Licht pro Fahrer im Splitscreen. Keine neue Licht- oder Materialvariante beim Tunneldurchflug.
- Neuer Test zunaechst ohne Pool fehlgeschlagen, dann vier Schattentests, Typen und Harness gruen. Dschungel nachts unter WebGL2 und Aquilaris mit Boost, Shaderdetail 2 und Kaskaden unter WebGPU mit zwei aktiven lokalen Schattenkarten ohne Shaderfehler. Reduzierte Aufloesung und verkleinerte Sonnenkarten im Browser, kein Hardware-Benchmark.

### Wiederaufnahme der Licht- und Mondrunde

- `3f1d0ca` auf GitHub bestaetigt. Lokalen Lieferstand ohne `.git` gegen `57e21e0` geprueft, dann den bereits weiterentwickelten eigenen Zweig `_Codex-05` im Root wiederhergestellt. `HANDOFF.md`, Fachregeln und die Sicherungen unten gelesen. Die bisherigen Arbeiten am Rennfeld, Duenenpass, Methan, Cockpit, Schaden und Texturcache sind enthalten.
- Harness gebaut, 315 Unit-Checks und alle 22 Pod-Audits vor weiteren Aenderungen bestanden. Kontrollfahrten fuer Dschungel und Oovo vorbereitet. Naechster Schritt: weichere Schatten, begrenzter Pool dynamischer Lichtquellen an bewegten Auslaessen und Tunnelleuchten. Danach Landschaft, Leittafeln, Flugkorridore, Oovo IV und Abschluss.

### Wiederaufnahme und Texturcache

- Ausgangsstand `b069242` auf GitHub bestaetigt. Der lokale Baum ohne Git entsprach `57e21e0`. PR #9 ist im eigenen Folgebranch `_Codex-05` enthalten. Kein Ueberschreiben des Sammelzweigs. `HANDOFF.md` und Sicherungen gelesen. Eingangslauf: 314 Unit-Checks, 22 Racer, 17 Strecken und Netzwerk HTTP 200 gruen. Duenenpass, Fernwirkungen, Spinner, Klappen, Schaden, Wasser und Abgas sind bereits im Branch.
- IndexedDB speichert jetzt auch die fertig gepackten, nach Welt eingefärbten PBR-Sets. Hash aus Ressourcen und Packlogik, separate Eintraege nach Palette, Zielgroesse und Farbstaerke. Keine dauerhafte Uebernahme von Ersatzmaterial bei fehlgeschlagenem Fotoload. Vier echte Sets (Kies, Erde, Sand, Lava, 1024 px) in Chromium neu geladen: zuvor 0 Treffer / 492 ms, jetzt 4 Treffer / 90 ms, gleiche Stichproben inklusive Emission. Nur die Texturzeit, kein gesamter Rennstart. Schluesseltest und Typen gruen.
- Weiter: Schatten und Licht, dann Strecken, Vegetation, Luftverkehr und Oovo IV. Abschlussdoku erst am Ende.

### Verformung und Abprall

- Auf GitHub bestaetigter Ausgangsstand: `b271645`. Drei Kaefige mit je 80 statt 48 Punkten und nachgiebigen Laengstraegern, Torsion, mitverformte Bremsblaetter und Cockpitmetalle. Aeussere Serviceklappen fallen mit der zweiten Stufe bei hoher Detailqualitaet ab. Koppelfehler melden Instabilitaet, die Energiebruecke bleibt sichtbar. Frontal normaler Reststoss 5,5 Prozent an festen Hindernissen; Streifverhalten bleibt. Typen, 5 Struktur-, 11 Bruchteil-, 3 Ramm- und 4 Schadenstests sowie 22 Racer-Audits bestanden.

### Antriebe, Spinner, Steuerung

- Auf GitHub bestaetigter Ausgangsstand: `f4602ea`. Spinner und Schaufeln gemeinsam unterhalb der optischen Ruecklaufgrenze. Im Hangar unter Lack Werk und fuenf generierte Spinnertexturen inklusive Profil, Vorschau und beschaedigtem Rotor. Gedaempfte Lenkklappen innen, beidseitige Bremse. Gondeln je Seite 4,4 bis 13,2 cm weiter aussen innerhalb der bestehenden Spieltoleranzen, ohne Aenderung der Kollisionskreise. HULL=write und Audit 22 Racer, Dreh-, Sitz-, Abgas- und Kabelpruefungen bestanden.

### Sturm und Seen

- Auf GitHub bestaetigter Ausgangsstand: `1d6f3e4`. Gedrehte, verformte Methanfilme statt Leuchten des fein gekachelten Wirbelfeldes. Regentropfen in zwei Massstaeben auf Wasser, bei Regen auch auf Naturpisten und nassem Deck. Hoehere anhaltende Sturmwellen mit langsamerem Aufbau, staerkere Linsenspritzer, vormultiplizierter Neunpunktfilter fuer gespiegelte Pods auf Wasser und Eis. Methan-Derby bei Regen mit SSR und Linse unter WebGL2 ohne Shaderfehler. Typen, 5 Linsentests und Duenungstest gruen.

### Fernes Rennfeld und Abgas

- Auf GitHub bestaetigter Ausgangsstand: `5bfc970`. Fruehausstieg nach 62 m entfernt. Dosierte Gischt und Staub nach Shaderdetail bis 156/270/385 m, doppelseitige animierte Fernduesen mit Ausfallmaske. Zweites gedampftes Wellenfeld mit 2 m Zellen (512 m auf Fein), ohne doppelte Regenarbeit. Hoehere Bugwellen bei Fahrt. Kuerzere Flammen und Kernfunken, wandernde Kompressionszellen und gebrochenes Hitzeflimmern. 17 Wasser-Tests, Drucktest und Typen gruen. Aquilaris mit drei Gegnern unter WebGL2 bis 154 m, 1288 entfernte Schaumzellen, keine Shaderfehler.

### Duenenpass frei

- Auf GitHub bestaetigter Ausgangsstand: `751f9ab`. Vorher: Mesa-Fuss an der letzten Stollenzufahrt durchquerte die Hauptfahrbahn bei 5217 bis 5238 (10 Treffer). Der gemessene groesste XZ-Radius aller vertices ersetzt die Annahme 1.65. Hochaufgeloeste Geometrie, Kamera auf 5175 und 5203, gleiche 298 Querstrahlen an Hauptweg und Pfad 2 nachher ohne Treffer. Beide Geologietests gruen. Weiter mit Ferneffekten und Abgas.

### Wiederaufnahme und Diagnose

- Auf GitHub bestaetigter Ausgangsstand: `13dd1cc`. Lieferstand 57e21e0 gegen die Arbeitskopie verglichen. Zweig nach PR 9 im Root wiederhergestellt. npm run check: 310 Unit-Checks, 22 Racer, 17 Strecken, HTTP 200. Letzter Duenenpass-Abzweig: Pfad 2 bei Sample 5188. Terrain-Messung mit neun Kombinationen von Geometrie und Sichtweite unter der Fahrbahn, daher auch die zusaetzlichen Aufbauten pruefen. Gegner verlieren bei rund 62 m fast alle Effekte durch einen gemeinsamen Fruehausstieg. Naechster Schritt: Einfahrt und Ferneffekte.

### Ausgangspunkt

- Lokaler Stand ohne Git gegen `57e21e0` geprueft. PR #9 ist in `e025ec4` enthalten, gleicher Dateibaum. Neuer Arbeitszweig `_Codex-05` von diesem Merge. Regeln gelesen, Harness gebaut, Eingangslauf gestartet.
- Reihenfolge: Duenenpass und Fernwirkung der Gegner, Spinner und Steuerung, Schaden und Ausstoss, Fluessigkeiten und Spiegelungen, Schatten und Cache, Landschaft und Leitsystem, Oovo und Flugverkehr, Abschlusspruefung. Die Eintraege des frueheren Auftrags unten sind historisch.

## Archiv Codex-04: Fahrgefuehl, Strecken und Modelle

**Abgeschlossen am 2026-12-16.** [Aenderungen, Messungen und Grenzen](docs/verlauf/2026-12-16-fahrgefuehl-und-strecken.md). Letzte Codeaenderung `ded4eea`. Gepruefte Zwischenstaende `c6dab95` und `9a3e08c` auf GitHub bestaetigt. Der Abschlusscommit enthaelt nur Dokumentation.

1. Nach einem Reset die Spitze von `01a279d0-a348-7f10-b551-298310457dbd_Codex-04` mit `git ls-remote` pruefen. Nicht den alten Stand von `_Codex-03` oder `arena` neu einspielen.
2. `HANDOFF.md` und den Abschlussbericht lesen. Zum Wiederaufbau `npm ci`, `npm run build:web`, `npm run build`, `npm run check`. Browser-Harness: `npm run harness:build`.
3. Offen sind manuelle Geraeteproben in `TODO.md`, keine weiteren Codeaufgaben aus diesem Auftrag. Bei Folgeauftraegen weiter zuerst hier dokumentieren, dann committen, pushen und die entfernte SHA pruefen.

## Chronologische Sicherungen (neueste zuerst)

Die folgenden Eintraege beschreiben Zwischenstaende. Ihr damaliger naechster Schritt ist durch den Abschluss oben abgeloest.

### Freigabepruefung

- GitHub hat `c6dab95` bestaetigt. `npm run check` auf der letzten Codefassung `ded4eea`: Typen, alle 310 Unit-Checks, alle 22 Pod-Audits, 17 Streckensimulationen und Relay inkl. HTTP 200 bestanden. Beide Builds und der Start von `dist/index.html` im Offline-Browser sind gruen.
- Web-Build bei 1280 x 720: neues Profil GPT-01, alle 22 Racer vorhanden. Wechsel zu Quadra Lumber und Nautil IX, 12 Optionen je Steckplatz. Orbit, Visier, Kuehlrohre und Opal (11:9:10, Glas 11) am Nautil nach Neuladen erhalten. Dschungelfluss-Sprint im Rennmenue gewaehlt.
- WebGL2 auf Dschungelfluss, `p198_0_4.5_30`: 13 Links- und 27 Rechtstafeln, 2785 Geroell- und 3107 Unterwuchsinstanzen in der Szene bei reduzierter Detailstufe. Pfeilphasen mit 0,54 s Abstand im Bild verglichen. WebGPU Aquilaris mit GPT-01 im Gewitter, 135 m/s und Druck 0,995. Keine Shaderfehler.
- Alle technischen Teilaufgaben abgeschlossen. Verbleibend: Abschlussdoku, Commit und Push mit SHA-Vergleich. Kein Merge nach `arena`.

### Schlussfahrt und Builds von `ded4eea`

- `git ls-remote` bestaetigt `ded4eea`. Endfassung der Huelsen und Seile mit dem vorherigen Bild verglichen. Auch GPT-01 bei Nacht auf Boonta mit 96 Fahrschritten und Wechsel zwischen Verfolger und Cockpit ohne Shaderfehler. In allen drei Fahrproben Augenversatz 0, Achsenabweichung < 1e-12. Bei der beschleunigten Quadra auf Aquilaris nach 0,7 s Boost Druck 0,995; Abfall nach dem Loslassen auf 0,571 nach 0,1 s. Ruhige offene Wasserflaeche und getrennte Triebwerke kontrolliert.
- Dschungelfluss: Kurvenpfeile an der Aussenseite, wechselndes Bodenprofil, Bewuchs und gestaffelte Kronen in der Tagprobe unter WebGPU kontrolliert. Boonta nachts mit Leuchtsignalen, Sternen und Gestein sowie Wasser auf Aquilaris unter WebGL2. Reduzierte Testeinstellungen, keine Hardware-FPS.
- `npm run build:web` (89 Dateien, 20 035 028 Bytes) und `npm run build` (25 915 098 Bytes) bestanden. Noch das Endergebnis von `npm run check`, Profil- und Offlineprobe, Vergleich der Leuchtrichtung und Gewitterbild kontrollieren. Dann die uebrige Doku zusammenfuehren und den Endstand pushen.

### Huelsen im Sitzrahmen

- Vorheriger Stand `dc8a647` auf GitHub bestaetigt. Den Kabeltest um die tatsaechlichen Punkte des linken und rechten Anschlussrings erweitert. Zuerst rot am Aurora mit 0,130574 m Abweichung bei Lenkeinschlag und Innenansicht mit Faktor 3,2. Der Mittelpunkt allein war kein ausreichender Test.
- `socketFrame` kombiniert Cockpitbewegung und vergroesserte Sitzansicht. Die Materialposition interpoliert in homogenen Koordinaten zum unvergroesserten Motoranschluss. Damit rotieren Huelse und Kabelrand mit der Winde, ohne den freien Seilverlauf durch die Ansichtsvergroesserung zu verziehen. Gewicht 0 ueber die gesamte Huelse, Gewicht 1 am Motorsattel. Keine zusaetzlichen Meshes, kein Absenken der Kamera-Nahgrenze.
- Typpruefung, neuer Kabeltest, Harness und `git diff --check` gruen. Separate Messung an 936 Posen (156 Hauptseile, drei Lenkstellungen, je zwei Ansichten) mit weniger als 1e-12 m Rechenabweichung. 96 Fahrschritte mit Lenk- und Kamerawechseln je Probe, Augenversatz 0: Quadra Lumber auf Aquilaris unter WebGL2 und Nautil IX auf dem Dschungelfluss unter WebGPU. Keine Shaderfehler.
- Weiter mit den letzten Bild- und Produktionspruefungen und der Doku. Keine aelteren Zweige neu einspielen.

### Endkontrolle des GitHub-Stands `56cf53c`

- Die ausgelieferte Arbeitskopie ohne Git-Daten entsprach `43bedc2`. Unveraenderte Quellen vor der Wiederherstellung verglichen, dann den eigenen Zweig `_Codex-04` aus GitHub geladen. `git ls-remote` bestaetigt `56cf53c`. Alle bisherigen Codeaenderungen bis `2517e21` darin enthalten. `HANDOFF.md`, dieses Arbeitsprotokoll und Fachregeln gelesen.
- Vor neuen Aenderungen: `npm run harness:build`, `npm run check` mit 310 Unit-Checks, 22 Racer-Audits, 17 Strecken und Relay (HTTP 200) gruen. Die Werksbilder zeigen vier getrennte Quadra-Motoren und die offenen Nautil-Baenke. Die Endgewichte der 156 Hauptseile ueber alle drei Spielerdetailstufen sind korrekt.
- Restfehler in der Kabelprobe: der Mittelpunkt der Aufnahme stimmt, aber die Huelse wird nur verschoben. Die Punkte des ersten Seilrings weichen bei Drehung und Vergroesserung in der Sitzansicht bis zu 0,131 m vom zugehoerigen Cockpitrahmen ab. Naechster Schritt: Ring selbst einschliesslich Drehung und Ansichtsskalierung festhalten, im Spiel testen und dokumentieren. Dann Abschlussdoku und letzter Push.

### Wiederaufnahme am letzten GitHub-Stand `a213487`

- Der ausgelieferte Stand ohne `.git` stimmte mit dem Baum von `43bedc2` ueberein. Vor dem Wechsel gegen diesen Baum geprueft: keine lokalen Aenderungen und keine zusaetzlichen Quelldateien. PR #8 ist bereits in `d7d7822` enthalten. Der eingerichtete Folgebranch `_Codex-04` auf GitHub ist neuer. Arbeitsbaum und Git-Historie auf `a213487` zurueckgeholt, `git ls-remote` und `git status -sb` bestaetigen denselben Stand. `arena` bleibt unberuehrt.
- `HANDOFF.md`, Fachregeln und die bestehenden Sicherungen geprueft. Code fuer Winden, Motorsaettel und Sitzkamera, Material- und Wasserfilter, Quadra und Nautil, Federung und Schubrampe sowie das Strecken- und Himmelspaket vorhanden. Harness neu gebaut, Werksbilder von GPT-01, Quadra und Nautil geprueft. Keine bereits vorhandene Aenderung neu eingebaut.
- Weiter mit erneuter Verifikation der auf GitHub vorhandenen Fassung und ausstehender Abschlussdokumentation. Aeltere Punkte unterhalb dieser Notiz sind chronologische Sicherungen, keine neuen Teilaufgaben.

### Gesamtpruefung von 2517e21

- Letzte Codeaenderung `2517e21` auf GitHub verifiziert. `npm run build:web` (89 Dateien, 20 035 064 Bytes), `npm run build` (25 915 131 Bytes) und `npm run check` mit Exit 0. 310 Unit-Checks, Typen, Audit aller 22 Racer, alle 17 Strecken und Relay mit HTTP 200 bestanden.
- Web-Build in Chromium (1365 x 768): frisches Profil mit GPT-01, Hangarwechsel zu Quadra und Nautil, Teile 9/10/11 mit Kanzel 10 nach Neuladen identisch, Rennen mit Dschungelfluss-Sprint und Startkamera Cockpit eingestellt. `dist/index.html` auch offline gestartet. Keine Browserfehler in diesen Proben. Keine Bildzeiten auf einer Hardware-GPU gemessen.
- Offen nur noch die Abschlussdokumentation und der verifizierte letzte Push. Keine weiteren Aenderungen an der getesteten Spiellogik geplant.

### Kronen ueber dem Waldsaum

- GitHub `29d6dc7` bestaetigt. Die sehr runden, nahezu glatten Kronen der Dschungel-Landmarken sind jetzt gestaffelte Schirme an einem gekruemmten, gerippten Stamm mit Brettwurzeln, neun verzweigten Aesten und Farbverlauf. Die bisherigen Standort- und Hoehenregeln sowie 42 Zufallsabrufe je Baum bleiben erhalten, damit sich nachfolgende Ruinen und Tiere nicht verschieben.
- Der neue Test stoppte den ersten Entwurf bei 2330 Dreiecken. Jetzt 2176 statt vormals 2264, eine statt zwei Materialgruppen. 110 zusaetzlich vermessene Baeume: groesster Radius 72,17 m bei 82 m reservierter Flaeche. Beide Baumtests, Geologie, Typen, Harness und Diff-Check gruen. WebGL2-Vorher/Nachher bei `p198_0_4.5_30` auf dem Dschungelfluss geprueft.
- Nur noch Abschlusspruefung, beide Builds, komplette Doku und verifizierter letzter Push. Die frueheren Zwischenstaende sind historisch.

### Kontrollfahrten ab bfcc315

- `bfcc315` auf GitHub bestaetigt. Im aktuellen Harness (800 x 450, Renderfaktor 0,82) auf Aquilaris die Quadra Lumber bei klarem Wetter mit WebGL2 und den Nautil IX im Gewitter mit WebGPU geprueft. Auf beiden nach 0,7 s Boost Druck 0,995. Die Wellen sind zusammenhaengend, die Gischt bleibt auf die Fahrspur beschraenkt. Bei langsamer Fahrt sind alle vier Quadra-Triebwerke einzeln zu sehen. Keine Shaderfehler.
- WebGPU-Nachtfahrt auf Boonta mit Quadra in Sitzansicht, 96 Lenkschritte samt Kamerawechsel: Versatz am Auge 0, Achsenabweichung < 1e-12. Querstreben fehlen, beide Blitzboegen bleiben getrennt. Geprueft: Profil-, Quadra-, Federungs-, Nachbrenner- und Auslass-Tests. In einer 60-Hz-Probe erreicht der Schub nach 0,1 s 55 Prozent, nach 0,3 s 97 Prozent. Beim Abschalten aus Volllast verbleiben 61 bzw. 9 Prozent.
- Dschungelfluss tagsueber (WebGL2, GPT-01) bei `p198_0_4.5_30` und `chase_293_0_72`: Leuchttafeln, Steine und Waldsaum sichtbar. Ueber dem Wald steht noch ein auffaellig kugelfoermiger Riesenbaum mit geradem Stamm. Diesen Landmarken-Typ ueberarbeiten, dann Abschlusspruefung, Doku und letzter Push.

### Cockpitmaterialien bei Nacht

- `174f3b7` auf GitHub geprueft. Im Inneren aller Cockpits die kontrastreichen Rauten samt Punktreihen durch unterschiedlich breite, abgenutzte Polsterbahnen ersetzt. Carbon ist ein durchgehendes, diagonal versetztes Gewebe mit geringerer Wiederholung ohne daruebergelegte Metallfugen. Anzeigen und Emissivtextur bleiben erhalten.
- Im Testbild der Polsterung (1024 x 604) gingen die hellen Punkte mit Rotwert >95 von 3809 auf 0 zurueck, die mittlere horizontale Differenz im Carbon von 2,20 auf 0,61. Beide Texturen vor/nach im Browser geprueft. WebGPU-Nachtfahrt Nautil IX (Oovo IV) mit 96 Lenk- und Kameraschritten: beide Gondeln sichtbar, Augenversatz 0, keine Shaderfehler. 16 Wasser-, zwei Nachtmaterialtests und Typen gruen.
- Naechster Schritt: Kontrollfahrten mit Wasser, Quadra und Streckendetails, Gesamtpruefung und Abschlussdoku.

### Nautil: freie Sicht aus dem Sitz

- `0e59877` auf GitHub bestaetigt. Unveraenderter Ausgangslauf: 308 Unit-Checks, 22 Racer, 17 Strecken und HTTP 200 gruen. Der neue Strahltest traf zuerst bereits bei Qualitaet 1 die Instrumententafel vor dem linken Auslass.
- Sitz inklusive Pilot und Hebeln hoeher und weiter vorn, Instrumente, Scheibe und Bug flacher, die beiden Winden mit ihren Leitungen weiter aussen. Keine kuenstliche Kameraverschiebung. Die Sicht auf beide Winden, Auslaesse und Motorsaettel ist auf drei Detailstufen bei abgesenkten, ruhenden und angehobenen Gondeln frei. Nur Nautils Cockpit-Huelle musste neu vermessen werden. Werksbild aus dem Showroom neu gerendert.
- 13 Cockpitpruefungen, Kabeltest, Typen, unveraenderte Dreieckszahlen und 22er Audit bestanden. Im Dschungelfluss unter WebGL2 sind nun beide Triebwerke sichtbar. 96 Fahrschritte mit Lenkwechsel und Umschalten der Kamera: Augenversatz 0, Richtungsfehler unter 1e-12. Keine Shaderfehler.
- Naechster Punkt: im Vergleichsbild sichtbare regelmaessige Punktreihen der Cockpitpolster und hart gekacheltes Carbon auflockern. Danach Kontrollfahrten und Abschlussdoku.

### Abgleich ab 8a744e1

- Den unveraenderten, lokal ausgelieferten Baum von `43bedc2` mit Git verglichen und den neueren eigenen Zweig `_Codex-04` bei `8a744e1` wiederhergestellt. Die Spitze wurde mit `git ls-remote` bestaetigt. Kein Merge und kein Wechsel auf eine aeltere Kopie. `HANDOFF.md` und die bisherigen Sicherungen gelesen.
- Werke, Test-Harness und Modellaufbau geprueft. Die Messung an Nautil IX trifft aus dem echten Auge bei allen drei Detailstufen die dunkle Instrumententraegerkante auf dem Weg zu den Auslaessen. Unter Last verdecken weitere Teile der Front die Sicht. Das ist von der bereits gesicherten Kabel- und Kamera-Korrektur unabhaengig.
- Naechster Schritt: Regressionstest und freie Sicht auf Anschluesse und Motoren beim Nautil, danach Kontrollfahrten, beide Builds, Gesamtpruefung, Abschlussdoku und letzter Push.

### Fortsetzung ab 58ab88e

- Die Sandbox war ohne Git-Metadaten wieder bei `43bedc2` (inzwischen ueber PR #8 zusammengefuehrt). Die Quellen vor dem Wechsel gesichert und mit dem alten Git-Baum verglichen. Der eigene Folgebranch `_Codex-04` ist im Projektstamm wiederhergestellt. Entfernte Spitze `58ab88e` und lokaler HEAD waren identisch. Keine fremde Auswahl ueberschrieben.
- `HANDOFF.md`, Regeln, Code, Werksbilder und Zwischenstaende geprueft. Die Aenderungen fuer Seile, Anschluesse, Profile, Quadra, Nautil, Hover, Boost, Materialien, Wasser, Himmel, Kurven, Boden und Vegetation sind enthalten. Vor weiteren Aenderungen: Harness-Build, Typen und 308 Unit-Tests gruen.
- Noch offen: Am Nautil treffen die Strahlen aus dem Auge zu beiden Auslaessen und Winden auf das Armaturenbrett oder den vorderen Rahmen. Auf allen drei Qualitaetsstufen reproduziert. Sitz und Bug darauf abstimmen, erneut messen und im Rennen pruefen. Dann Gesamtpruefung, beide Builds, Doku und verifizierter letzter Push. Fruehere Eintraege sind historisch.

### Streckenproben

- Kamerastand `81bbc57` auf GitHub bestaetigt. Im kompilierten Harness (800 x 450, Renderfaktor 0,82, reduzierte Detailstufe, SSR ein) die Kurvenpfeile bei 0 und 0,54 s verglichen. Boonta nachts mit GPT-01, WebGL2: 15 linke und 21 rechte Tafeln. Dschungelfluss tagsueber mit Nautil IX, WebGPU: 13 links und 27 rechts. Laufrichtung, Tag-/Nachthimmel, Bewuchs und Felsraender angesehen, beide Proben ohne Shaderfehler.
- In der Sitzansicht des Nautil IX ist die Verbindung stabil, aber die Oberkante der Instrumententafel verdeckt selbst die Oberseite der Triebwerke. Strahlprobe aus dem Pilotenauge bestaetigt den Treffer am dunklen Instrumententraeger. Vor der Abschlusspruefung die Sichtlinie dieses Cockpits verbessern. Keine Aenderung an den uebrigen Cockpits geplant.

### Sitzkamera und Lenkprobe

- `7c66c83` auf GitHub bestaetigt. Auch die WebGPU-Probe des Grundmeers (Aquilaris im Gewitter ohne dynamisches Wellenband, Nautil IX, 142 m/s) verlief ohne Shaderfehler.
- Seilenden und Cockpitaufnahmen waren im wiederhergestellten Stand bereits verbunden. Die Kamera hatte aber eine eigene zufaellige Translation und zielte bei Pendelbewegung am Cockpit vorbei. `seatCamera` uebernimmt jetzt Auge und Orientierung vom ungezoomten Cockpitrahmen. Es gibt keine zusaetzliche Zufallsverschiebung im Sitz. Federung, Cockpitpendel und der langsame FOV-Wechsel bleiben. Spiel und Pod-Harness teilen die gleiche Kamerafunktion.
- Der erweiterte Seiltest prueft beide Anker aller 22 Racer in einer gedrehten, verschobenen Hierarchie, mit Lenkanschlaegen und beiden Skalierungen. Typen, Test, Harness und Diff-Check bestanden. Browserprobe ueber 104 Schritte mit zwei Lenkwechseln und Kamerawechseln: Quadra auf Frostspalt mit WebGL2 vorher 0,01967 m Augenversatz und Richtungsdifferenz 0,198; jetzt 0 m und < 1e-12. Nautil im Dschungel mit WebGPU ebenfalls 0 m und < 1e-12. Maximaler Seilendfehler unter 0,000001 m. Boostdruck 0,995 nach 0,7 s, danach 0,568 / 0,185 / 0,004 bei 0,1 / 0,3 / 1 s.
- Naechster Punkt: Streckenproben mit Kurvenlicht, Builds, Gesamtpruefung, Abschlussdoku und Git-Abgleich.

### Gischt und Schaum bei Renntempo

- GitHub `5dc2df6` bestaetigt. Die Drucksimulation bleibt unveraendert. Das Material laesst durch dichte Schaumstreifen teilweise die Wasserfarbe durchscheinen. Brechende Kuppen, Neigung und die bestehenden gefilterten Wirbel steuern die Deckung, ohne offene Wasserstellen mit einem Zellraster zu ueberziehen. Kleinere, durchscheinende Spritzer statt grosser runder Wolken. Der feine Nebel bleibt laenger sichtbar als die schweren Tropfen.
- Neue Bedingung im Test fuer die Gischt vor der Aenderung rot, alle 16 Wassertests und Typen jetzt gruen. WebGL2 Aquilaris mit Quadra und aktivem Boost bei 146 m/s: Anteil ueber 83 Prozent Grauwert im gleichen Kielwasser-Ausschnitt (340 x 105 ab 230/345) von 17,8 auf 1,1 Prozent gesunken. Reflektierte Motoren zwischen den Spuren erkennbar. Harness ohne Shaderfehler, keine Hardware-FPS.
- Naechster Punkt: Die Cockpitprobe bestaetigt die Seilanker, zeigt aber noch knapp 2 cm zufaelligen Versatz des Auges bei Lastwechseln. Sitzperspektive stabilisieren, anschliessend Kontrollfahrten und Abschluss.

### Beleuchtung der Wasser- und Lavagrundflaeche

- GitHub `867c626` bestaetigt. Ausgangslauf einschliesslich aller 17 Strecken und Relay mit HTTP 200 gruen. Bei 140-146 m/s auf Aquilaris Seespiegel, SSR, Gischt und bewegtes Wellenband einzeln verglichen. Die graue Faerbung ist ohne Spiegelungen auf der Grundflaeche sichtbar: deren Mesh drehte die bereits in Welt-XZ berechneten Normalen nochmals um 90 Grad. Gleiches Problem beim Lavameer.
- `liquidPlane` legt die Ebene direkt horizontal in die Geometrie. Die Objektrotation bleibt neutral. Der Regressionstest verglich Basis und bewegte Flaeche: vorher Skalarprodukt nahe 0, danach 1. Alle 16 Wassertests gruen. WebGL2 bei `plough_1108_0_110_1.4_0_0_1` mit Quadra Lumber, Basis allein: Saettigung im gleichen Ausschnitt von 0,141 auf 0,595 (Wellenband 0,587). Keine Abweichung zum korrekt ausgerichteten Kontrollbild. Keine Aenderung an der Physik.
- Weiter: harte weisse Schaumstreifen und grosse runde Spruehflecken aus der schnellen Testfahrt auflockern, ohne Rauschen in offenes Wasser einzutragen. Anschliessend Kabel, Fahrgefuehl, Strecken und Abschluss pruefen.

### Wiederaufnahme bei c0963b8

- Der lokale Baum ohne Git-Metadaten stimmte mit `43bedc2` ueberein. Den Inhalt vor dem Wechsel verglichen. PR #8 liegt in `d7d7822`; der eigene Zweig `_Codex-04` auf GitHub lag bei `c0963b8`. Im Projektstamm ohne Verlust lokaler Arbeiten wiederhergestellt. `HANDOFF.md` und die Fachregeln gelesen.
- Im gesicherten Spiel vorhanden: doppelt verankerte Seile und flache Motorsaettel, schlankere Profile, vier schwebende Quadra-Turbinen, offener Nautil-Motor, Hover und Druckrampe, gefilterte Materialien, Himmel, Kurventafeln, Bodenerosion, Bewuchs und regionale Felsbaenke. Werksbilder der beiden Umbauten und GPT-01 angesehen. Harness-Build, Typen, 307 Unit-Checks und alle 22 Pod-Audits bestanden.
- Weiter: Aquilaris bei Tempo mit/ohne Spiegelung, Gischt und Wellenband vergleichen. Danach Cockpit und Strecken in Bewegung kontrollieren, beide Builds und Gesamtlauf, Abschlussdoku und letzter Push. Die Eintraege darunter sind historische Sicherungen.

### Fortsetzung bei f3c4420

- Die Sandbox war ohne Git-Metadaten auf `43bedc2`. Vor dem Wechsel den gesamten Arbeitsbaum gegen diesen Commit verglichen (keine lokalen Aenderungen). `_Codex-03` ist in PR #8 enthalten. Die aktuelle eigene Fortsetzung ist `_Codex-04` bei `f3c4420`, per `git ls-remote` bestaetigt und wieder im Root. Keine fremden Zweige geaendert.
- `HANDOFF.md`, Fachregeln und Verlauf geprueft. `npm ci`, Harness-Build, Typpruefung, alle 307 Unit-Checks und der Audit aller 22 Racer erfolgreich. Neue Werksansichten von GPT-01, Quadra Lumber und Nautil IX kontrolliert. Vorhandene Aenderungen an Kabelfuehrung, Modellen, Federung, Boost, Nachtmaterialien, Himmel, Leuchttafeln, Boden und Bewuchs nicht ueberschreiben.
- Weiter: graue Wasserstellen bei schneller Fahrt eingrenzen, Kabel und Wasser mit dem aktuellen Spiel nochmals pruefen, Gesamtlauf und Abschlussdoku. Historische Zwischenstaende darunter sind keine neuen Aufgaben.

### Gesamtlauf und Druckmessung

- GitHub `6044882` verifiziert. `npm run check`: 307 Unit-Checks, alle 22 Racer, 17 Strecken, Relay und HTTP 200 bestanden. Beide Builds erfolgreich. Einzeldatei offline und Web-Build gestartet. Im Hangar Quadra und Nautil geprueft, am Nautil Radiator, Klammer, Schubgabel und Tiefsee gewaehlt und nach Neuladen identisch wiedergefunden.
- Neuer Harness funktioniert: `boostSpool` bei Aquilaris mit Quadra Lumber (WebGL2) und Dschungelfluss mit Nautil IX (WebGPU) jeweils 0.995 nach 0.7 s Shift; nach Loslassen 0.568 / 0.185 / 0.004 nach 0.1 / 0.3 / 1.0 s. Tasten und Pause wiederhergestellt, keine Shaderfehler.
- Sichtpruefung: bei hohem Tempo auf Aquilaris in der WebGL2-Probe einzelne flache graue Stellen im Wasser gefunden. Vor dem Abschluss durch Vergleich der Spiegelungs- und Wasserpassagen eingrenzen. Zuletzt Doku und finaler Push.

### Browserproben und Eingabe im Testmodus

- `27c0cb1` auf GitHub bestaetigt. Stichproben ohne Shaderfehler: WebGPU Dschungelfluss bei Morgendaemmerung/Nebel (Nautil IX), Boonta nachts (Quadra Lumber); WebGL2 Aquilaris tagsueber mit SSR (GPT-01), Oovo-IV-Roehre nachts (Silex V3). Schwebende obere Triebwerke, Cockpit, Leuchttafeln, Wasser und dunkle Decks angesehen. Beide Produktionsbuilds bestanden.
- Die Testfahrt `plough_` meldete trotz gesetzter Shift-Taste `boostSpool=0`. Ursache war der pausierte Harness, der in `Game.update` alle Tasten neutralisierte. Das betrifft die Testaufnahme, nicht das fahrbare Spiel. Alte `plough_`-Bilder allein belegen deshalb keinen Boost.
- `driveFrame` gibt nur den synchronen Schritt frei und stellt Pause und Tasten auch bei Fehlern wieder her. Der Harness zeigt den Druck an. Doppelte Partikelemission in Schleifen entfernt. Die Typpruefung ist gruen. Noch offen: korrigierte Boostproben auf beiden Backends, Gesamtergebnis und Dokumentation.

### Nachbrenner und Druckwirkung

- GitHub hat `6529513` bestaetigt. Der neue Test `afterburner:` schlug zuerst fehl: noch eine Sekunde nach dem Loslassen war voller weisser Ausstoss moeglich. Jetzt steuert der Druck Haeufigkeit, Geschwindigkeit, Breite, Lebensdauer und Deckung des Kerns. Unterhalb der Schwelle bleibt nur die normale Abgasfarbe.
- Derselbe kontinuierliche Druck steuert Methanflammen, Gischt, Schmelze und Spuren im Sand. Online folgt die Darstellung fremder Racer der gepufferten Ventilstellung ohne Protokollaenderung. Hitze und Alarm folgen weiterhin der Taste, Abschaltung und Reparatur trennen den Schub sofort.
- Typen, `git diff --check`, der Kernstrahltest, 2 Federungs-, 15 Wasser- und 6 Sandtests bestanden. Naechster Schritt: Browser- und Abschlusspruefungen, beide Builds und Doku.

### Abgas an den schwebenden Motoren

- `2e70306` auf GitHub bestaetigt. Die Ausgangspruefung hat zusaetzlich alle 17 Strecken und den Relay-Test bestanden (HTTP 404 ohne Web-Build ist erlaubt).
- `bindExhaust` haelt die Austrittspunkte im Raum der bewegten Triebwerksbaenke. Partikel, Rauch, Funken und Hitzeflimmern folgen derselben Transformation einschliesslich Nickwinkel, Rolle und unabhaengiger Phase der oberen Quadra-Gondeln. Das starre Fernmodell liest keine veraltete Nahpose, ausgefallene Motoren erzeugen keinen Hitzeschleier.
- Typen, `git diff --check` und die neue Probe `exhaust:` fuer Spieler, Gegner, alle vier Duesen und Fernwechsel bestanden. Der erste gemeinsame Testlauf mit Browser erreichte das Zeitlimit; die Einzelprobe war gruen. WebGL2-Cockpit auf dem Frostspalt-Ring bei Lenkung links, Mitte, rechts: gemessene Abweichung der vier Partikelachsen von den Rotorzentren unter 1e-10 m. Keine Shaderfehler.
- Weiter: Kernstrahl beim Ein- und Ausschalten mit dem Druck regeln, Abschlusspruefungen und Doku.

### Wiederaufnahme bei 2d5a07c

- Die lokale Sandbox enthielt den Baum von `43bedc2` ohne Git-Daten. Vor dem Wechsel Dateien mit der Revision abgeglichen und ausserhalb des Projektordners gesichert. Der Nachfolger des PR-8-Merges liegt auf `_Codex-04`: `git ls-remote` und lokaler HEAD bestaetigen `2d5a07c`.
- `HANDOFF.md`, Fachregeln und bisherige Eintraege gelesen. Der Stand enthaelt Kabel- und Materialkorrektur, schlanke Profile, Quadra und Nautil, Federung und Boost, Himmel, Leuchttafeln, Bodenprofil, Vegetation und Felsen. `npm ci`, `npm run harness:build`, Typpruefung, 305 Unit-Checks und 22 Pod-Audits bestanden. Die Ausgangssimulation der 17 Strecken laeuft.
- Noch offen: die Partikel und das Hitzeflimmern aus den bewegten Duesenpositionen ableiten, den weissen Kernstrahl mit dem Boostdruck auslaufen lassen, Endproben, beide Builds und Abschlussdoku. Nur diesen Zweig fortsetzen.

### Wiederaufnahme bei 5ac5214

- Nach dem Reset war das Root ohne `.git`, der Inhalt exakt wie `43bedc2`. Dateien zuerst verglichen und ausserhalb des Projekts gesichert. Den auf GitHub bestaetigten Stand `5ac5214` von `_Codex-04` mitsamt Verlauf ins Root zurueckgeholt. `_Codex-03` ist in PR #8 enthalten. Kein Reset oder Merge auf dem Server.
- `npm ci`, Harness-Build, Typen, alle 305 Unit-Checks und Audit der 22 Racer am wiederhergestellten Stand bestanden. Die Werksansichten von Quadra, Nautil und GPT-01 zeigen die neuen Formen. Die 17 Strecken und Relay laufen als Teil des unveraenderten Ausgangstests.
- Restaufgaben der Durchsicht: Partikel der tatsaechlichen Gondellage nachfuehren; den weissen Booststrahl an den abklingenden Druck statt an den kleinsten positiven Restwert koppeln. Anschliessend finale Browser- und Buildproben und die Doku. Die aelteren Eintraege darunter beschreiben die bereits gesicherten Arbeiten.

### Luftperspektive und Nachthimmel

- `12cda1a` bestaetigt. Feine kuehle und warme Sternspuren in einem gemeinsamen 3072 x 1536 RG-Atlas mit Mipmaps statt der grossen Lichtflecken. Der Mond bekommt eine gekruemmte Lichtgrenze und Oberflaechendetails. Mehr Himmelsfarbe am Tag und Gegenschein in der Daemmerung. Farbige, windversetzte Dunstschichten nutzen die zwei vorhandenen Nebelabfragen und bleiben im Nahbereich aus. Keine Luftschicht im Weltraum.
- Neue Atlas-Probe zuerst rot (20 529 helle Texel von 2 097 152), jetzt gruen (3852 von 4 718 592, 9 MiB). Nachtwetter-, Volumetrie-, Typ- und Harnesspruefung bestanden. WebGPU nachts auf Boonta sowie WebGL2 bei Nebel und Morgendaemmerung auf dem Dschungelfluss mit Nautil IX ohne Shaderfehler. Das Dschungelbild enthaelt 2005 zusaetzliche Kronen und 4005 Unterwuchsinstanzen bei Testdetail 0,58.
- Bei der Durchsicht gefunden: Die oberen Gondeln der Quadra bewegen bereits ihre Abgasmeshes, der separate Partikelausstoss rechnet aber noch mit statischen Duese-Koordinaten. Diesen Restpunkt vor der Schlusspruefung korrigieren.

### Technische Texturen bei Nacht

- `6bbf746` auf GitHub bestaetigt. In der Oovo-IV-Probe leuchtete vorher jede Materialzelle auf. `computeTexture` nutzt jetzt zwei versetzte Serviceleisten mit geringem Streulicht. Auf Oovo IV, am Stadtdeck von Malastare und auf Metall sind Plattenbreiten, Laengen und Fugen gegeneinander versetzt. Niedrigere Kanten, entkoppelte Lueftungsschlitze, unveraenderte Richtungsmarkierungen. Der Quellhash invalidiert die bisherigen Texturen im Browsercache.
- Beide neuen Tests waren zunaechst rot (202 tiefe Texel quer in der ersten Reihe; Licht in 243 von 256 Zeilen). Beide und alle 15 Wassertests, Typen, Harness und Diff-Check gruen. WebGPU-Probe mit Quadra Lumber in der Oovo-IV-Roehre bei `chase_158_0_85`: durchgehende Orientierung statt Leuchtpunktraster, keine Shaderfehler. Ein wegen paralleler Softwaregrafik beendeter Diagnoselauf wurde erfolgreich wiederholt.
- Weiter: feinerer Nachthimmel und Luftperspektive, Abschlusspruefungen, Doku und finaler Push.

### Regionale Felsbaenke und Bruchkanten

- `a3d381a` auf GitHub bestaetigt. Der wiederhergestellte Ausgangsstand bestand auch den Audit aller 22 Racer, alle 17 Strecken und den Relay-Test (ohne Web-Build HTTP 404).
- `outcropGeometry` bildet je nach Welt andere, verkippte Bruchgruppen: ausgewitterte Kappen, kompakte Basaltsaeulen, Schiefer oder niedrige Kuestenstufen. Eigene Mineralfarben, abgedunkelte Fuesse, Flaechenprojektion und zugehoerige Fernmodelle. Zwei eigene Zufallsfolgen, Sektor-Culling und gepruefter Abstand zur Strecke. Schichtgrenzen auf den Felsen laufen versetzt entlang von Bruechen und werden bei kleiner Pixelabdeckung gefiltert. Auch Oovo IV hat eigene Schichten, technische Waende bleiben davon frei.
- Geometriepruefung fuer alle neun Landschaftsthemen: beide Seeds, gleiche Wiederholung, Grundflaeche < 1,5, normale Facetten, Fernwechsel < 0,065 Hoehendifferenz. Die erste Dschungelvariante ueberschritt das Budget; jetzt maximal 720 Dreiecke nah und 168 fern. Typen, Geologie, Palmen, beide Fahrbahntests und Harness bestanden. WebGL2-Nahbild auf Boonta nach Feinabstimmung, WebGPU-Probe der ersten Fassung auf Oovo IV, keine Shaderfehler.
- Weiter: Die Oovo-IV-Probe zeigt noch ein Raster blauer Lichtpunkte im Rohr und auf dem Metallboden. Anschliessend feinere Sterne und Luftperspektive, Endtests und Doku.

### Wiederaufnahme bei 01c447b

- Die Sandbox enthielt `43bedc2` ohne Git-Verzeichnis. Dateien mit der Revision verglichen, ausserhalb des Projekts gesichert und den eigenen Folgebranch `_Codex-04` im Projektstamm wiederhergestellt. `git ls-remote` bestaetigt `01c447b`. `arena` und der PR-8-Merge bleiben unveraendert.
- `npm ci` und `npm run harness:build` erfolgreich. Typen und alle 301 Unit-Checks bestanden, einschliesslich Kabelanker, Quadra, Fluegel, Federung, Boost, Wasser, Kurvenlichter, Vegetation und der vorher fehlerhaften Tunnelprobe. Die Simulation laeuft getrennt von den weiteren Codeaenderungen.
- Weiter: regionale Felsformationen und Bruchstruktur, Lichtstimmung und feinere Sterne, Browserproben und Abschluss. Dokumentation bis dahin nur hier.

### Wiederaufnahme bei 63e67af und Tunnelboden

- Git-Zweig `_Codex-04` auf GitHub geprueft. Der Arbeitsbaum ohne Git-Daten entsprach wieder `43bedc2`. Vor Wiederherstellung Kopie ausserhalb des Projekts gesichert, dann nur den geprueften Unterschied zum aktuellen Zweig uebernommen. Arbeitsbaum danach sauber. Die bisherigen Arbeiten an den Fahrzeugen, Materialien, Leuchttafeln, Boden und Vegetation sind enthalten.
- Ausgangspruefung: 300 Unit-Checks bestanden, 1 Fehler. Beim testweisen Oeffnen des Tunneldachs aenderte der neue Untergrund den Federweg um 4 cm, obwohl das Tunneldeck unveraendert blieb. `dryRoad` schuetzt jetzt den Tunneltyp unabhaengig von der Dachhoehe. Neue Probe fuer `tun` vor dem Fix rot, danach gruen. Keine Testtoleranz geaendert.
- Typen, Harness-Build, 2 Boden-, 1 Tunnel-, 1 Kabel-, 1 Quadra-, 2 Federungs-, 1 Vegetations-, 1 Kurven- und 15 Wassertests sowie `git diff --check` bestanden. Offen: regionale Felsen, Atmosphaere mit feineren Sternen, Gesamtpruefungen, beide Builds und Abschlussdoku.

### Vegetation

- `d2ed23e` auf GitHub bestaetigt. Zwischen Baumkronen und Farnen wachsen neue Faecherpalmen mit gefalteten Blaettern, Luftwurzeln, Lianen und einem passenden Fernmodell. Dichtere, farblich gestaffelte Waldsaeume auf Dschungelmond. Eigene Pflanzungen auch auf Aquilaris und Malastare. Bodenrosetten nach Biom gefaerbt, von kleinen alpinen Horsten bis zum grossen tropischen Unterwuchs. Wind bewegt die Wipfel, die Wurzeln bleiben fest. Eigene Seeds fuer die zusaetzlichen Gruppen.
- Geometrie-/Fernmodelltest, Typen, Harness und `git diff --check` gruen. Dschungelfluss mit Nautil IX unter WebGL2 und WebGPU geprueft. Bei Test-Detail 0,55 auf dem gesamten Kurs 1500 neue Palmen, 1901 zusaetzliche Kronenbaeume und 3797 Rosetten, jeweils mit Entfernungsausblendung. Kein Shaderfehler. Weiter: Gestein, Himmel und Luft, Endtests und Doku.

### Erosion, Fahrbahnen und Geroell

- `866520a` verifiziert. Dichtes lokales Gitter auf geeigneten Naturstreifen. Die Mulden und Rippen aus `roadBed.ts` steuern Fahrbahnhoehe, Fahrspuren und die Federung menschlicher Fahrer. Konservative Kollisionshuelle und KI-Linie bleiben unveraendert. Keine Auslenkung an Kanten, auf den Ladeplatten, Rampen, Spruengen, Abzweigen, in Tunneln oder auf fluessigen Flaechen.
- Eigene kachelbare 512er Mineraltextur mit Neigung, Einschluessen und freiliegenden Splittern. Filterung nach Pixelabdeckung. `roadChips.ts` setzt flache Splitter auf die tatsaechlichen Dreiecke der geneigten aeusseren Fahrbahn, mit eigenem Zufallsstrom und Sektor-Culling.
- Typcheck, Harness, je zwei Profil- und Federungstests, sieben Spur-, sechs Sand- und drei Sprungtests bestanden. Bilder mit reduzierter Aufloesung auf Dschungelfluss (WebGL2, 3741 Splitter) und Boonta (WebGPU, Geometrie 3, Fein mit Boost, 3762 Splitter), keine Shaderfehler. Weiter mit Vegetation, Gestein und Atmosphaere.

### Kurvenleuchten

- `e3ef190` auf GitHub bestaetigt. `turnGuides` bewertet die vorzeichenrichtige Kruemmung ueber 52 m und setzt Tafeln an die Aussenseite gut einsehbarer Kurven. Die bisherigen Tafeln fehlten an Felsreihen. Die neuen stehen auch darueber; Abzweige, Spruenge, Tunnel, Seen und Kreuzungen bleiben frei. Vier gelbe Pfeile laufen mit der Rennzeit in Kurvenrichtung. Keine spiegelverkehrten Instanzen oder zusaetzlichen Punktlichter.
- Geprueft: 463 Standorte mit Gelaendefreigabe auf den 17 Hauptkursen (6 bis 43 je Strecke), neuer Richtungstest, Typecheck und Harness-Build. Dschungelfluss tagsueber mit Nautil IX unter WebGL2, Boonta nachts unter WebGPU. Zwei Bildzustaende der Lichtsequenz verglichen. Der Nachthimmel zeigt zu grosse helle Sterne, beim Atmosphaerenpass nachjustieren.
- Weiter: Fahrbahnprofil, Geroell, Vegetation, Fels und Atmosphaere. Die bisherigen Sicherungen unten bleiben erhalten.

### Fortsetzung ab a8e2f48

- Nach dem Reset stimmte der lokale Baum mit `43bedc2` ueberein, ohne `.git`. Unveraenderte Dateien verglichen, Git-Verlauf wiederhergestellt und den neuesten Stand `a8e2f48` auf `origin/01a279d0-a348-7f10-b551-298310457dbd_Codex-04` uebernommen. Weiter ausschliesslich auf diesem Zweig. Die ersten Arbeiten sind damit nicht verloren.
- Bestaetigt: Kabel und Motoranschluesse, Material- und Wasserfilter, schlanke Profile, Quadra-Aufhaengung, Nautil-Neubau, Hover, Boost, KI-Abgleich und Himmel. `npm run harness:build` sowie `npm run check` vor weiteren Aenderungen gruen: 297 Unit-Checks, Audit aller 22 Racer, Simulation aller 17 Strecken, Relay (HTTP 200).
- Offen: Kurvenleuchten, Bodenrelief und Geroell, Vegetation und Gestein, Atmosphaere. Zuletzt Kontrollfahrten, beide Builds und Dokumentation. Fruehere Eintraege unten sind historisch.

### Fortsetzung ab 0e28ef4

- GitHub bestaetigt `_Codex-04` bei `0e28ef4`. Das Projekt enthielt lokal den vollstaendigen Baum von `43bedc2` ohne Git-Daten. Unveraenderten Inhalt mit Git verglichen, Kopie der betroffenen Dateien extern gesichert und nur die 30 Aenderungen vom eigenen Folgebranch wiederhergestellt. `arena` und die alten Zweige bleiben unveraendert.
- Vorhanden: separate Kabelanker und flache Saettel, ruhigere Materialien und Wasser, duenne Profile, vier frei schwebende Quadra-Triebwerke, Nautil mit offener Mechanik, menschliche Hover-/Boostkurven und neuer Himmel. Modellbilder, Aufhaengung und Profilcode geprueft. `npm run harness:build` bestanden. Vollstaendiger Ausgangstest laeuft separat.
- Weiter: animierte Kurvenleitschilder (bisher fast nur an Leitplanken), unregelmaessiger Boden, Vegetation und Gestein, Atmosphaere. Danach alle Tests, beide Builds und Abschlussdokumentation. Nach jedem Block `STATE.md` zuerst, gezielte Dateien committen, pushen und Zweigspitze pruefen.

Der alte Zweig `_Codex-03` wurde mit PR #8 in `_Codex` integriert. Der Git-Baum des Merge-Commits `d7d7822` ist identisch mit `43bedc2`. Nach dem Reset fehlte nur `.git`; Wiederherstellung ohne Ueberschreiben der Projektdateien. Eigener Folgebranch `_Codex-04` ab `d7d7822`. `HANDOFF.md` und die Fachregeln gelesen. Vor jeder weiteren Arbeit HEAD und den gleichnamigen GitHub-Zweig abgleichen.

1. Kabel in der Cockpitansicht und Anschluesse an den Gondeln.
2. Gitternetz auf Materialien und Rauschen auf Wasser.
3. Himmel, Kurvenleitschilder, Fahrbahndetails, Vegetation und Felsen.
4. Duennere Tragflaechen, Quadra Lumber, neuer Nautil IX, Hover und Boost.
5. Tests und beide Builds, Doku und letzter Push.

### 2026-12-16: Cockpit und Kabel

- Ausgangspunkt `0fd3ea6` vom eigenen Zweig auf GitHub bestaetigt. Der lokale Stand vor der Wiederaufnahme entsprach `43bedc2`, abgesehen von der fehlenden Git-Metadatenbank. Diese wiederhergestellt, ohne die Spielquellen zu ersetzen.
- Ursache: Nur die Translation des Cockpits erreichte die Kabel. Die Kamera las zusaetzlich die Pendelposition des vorigen Bildes. Jetzt werden die beiden Anker einschliesslich Rotation und ansichtsabhaengiger Skalierung um das Auge in den Koerperraum transformiert. Die Endringe bleiben starr. Niedrige Sattelgehaeuse mit Metallverschraubung ersetzen die Stelzen; nahe Gegner fuehren die Kabel mit den Motoren mit.
- Vorher: erster Ring am Aurora hatte Gewicht 0.002617 statt 0. Neue Kabelprobe mit Lenkanschlag und Kameraskalierung bei allen 22 Racern gruen. Geometrie und Huellen neu gemessen, alle 22 Audits gruen, keine andere Kollisionsform. Der ungedrosselte erste Gesamtlauf wurde beim parallelen Vite-Start vom Speicherlimit beendet. Abschlusslauf separat ausfuehren.
- Weiter: Texturfilter und Wasser, danach Modelle, Fahrgefuehl, Strecken und Abschluss.

### Texturen und ruhigeres Wasser

- Kabelstand `326b798` auf GitHub bestaetigt, zusaetzliche WebGL2-Cockpitprobe mit GPT-01 bei eingeschlagener Lenkung. Die Gitterwirkung wurde an den Quellen reduziert: keine mehrfach verkleinerten Randmarkierungen und Plattenfugen in den Normalen, versetzte und vorgefilterte Feinstruktur, Ausblenden unterhalb der Pixelgroesse. Den zweiten Satz Miniatur-Blechfugen am Pod entfernt, weniger Kunststoffglanz.
- Die kurzen Wasserwellen rollen spektral ab. Zellraender liegen nur im Schaum. Wellenbruch haengt vom Wind ab, Regenringe enden vor ihren Zellraendern. Die langen Wellen, Stroemung, SSR und Gischt bleiben erhalten. Neuer Test vorher rot (0.332), jetzt 0.044 und 0.081 fuer die beiden Achsen. 15 Wassertests gruen.
- Bildproben WebGL2: Nacht auf Boonta, Aquilaris bei klarem Wetter. Im gleichen 252x115-Ausschnitt fiel die mittlere absolute zweite Helligkeitsdifferenz von 3.905 auf 1.153. Aquilaris mit Gewitter und Boost in WebGPU ohne Shaderfehler. Naechster Schritt: Tragflaechen, Quadra Lumber und Nautil IX.

### Schlankere Fluegel und Tuning-Teile

- Vorheriger Stand `52d2d9e` auf GitHub bestaetigt. Gemeinsames duennes Fluegelprofil mit schmaler werdender Kante und kleiner Fase. An Tragflaechen, Rudern, Tuningteilen, Endplatten und Cockpitfluegeln eingesetzt. Radiatorrippen und Luftbremsen separat verschlankt. Gehaeuse bleiben tragend.
- Neue Dickenpruefung, beide Scharniertests, 22 Pod-Audits und Typecheck gruen. Huellen und Dreieckszahlen nachgemessen, Kollisionsformen und Budgets unveraendert. Weiter: Quadra Lumber ohne Geruest.

### Quadra Lumber

- Vorheriger Stand `b4d7a68` auf GitHub bestaetigt. Keine senkrechten Pfeiler und diagonalen Streben mehr. Beide oberen Gondeln haben unabhaengige Schwingphasen innerhalb der bestehenden Huelle, zusaetzlich zur Bewegung der unteren Gondeln. Rotoren, Klappen, Abgas, Seile und die X-Kopplung folgen der jeweiligen Aufhaengung. Die Schadensbaenke bleiben erhalten.
- Quadra-Test, Typcheck, kompletter 22er Audit mit nachgemessenen Huellen und neues transparentes Werksbild aus dem Showroom bestanden. Naechste Teilaufgabe: Nautil IX neu konstruieren.

### Nautil IX, offener Kuestenrenner

- Vorheriger Stand `980a60d` auf GitHub bestaetigt. Keine seitlichen Raeder oder Querachsen mehr. Offene Wellen, beidseitig vier Zylinder je Gondel, Gummischlaeuche, Kupfer, Leitkiele und ein axialer Verdichter. Neue offene Steuerkanzel, geteilter Bug, Kufen, Ueberrollbuegel, V-Leitwerk. Kuehlbank statt Feldring als Bruchteil, Fernmodell und Werksansicht neu, GPT-01-Werksbild ebenfalls aktualisiert.
- Alle 22 Modelle im Audit, vier Racer-Tests und Typen gruen. Ultra Nautil: 92 828 Dreiecke ab Werk, bis 108 644 mit Anbauten. Beide Bilder aus dem Showroom geprueft. Weiter: Hub und Boost.

### Federung und Nachbrenner

- Vorheriger Stand `f2253fe` auf GitHub bestaetigt. Geschwindigkeit, Grip und Position modulieren den schwingenden Schwebezustand. Versetzte Gondelimpulse und niedrigere Daempfung statt zufaelliger Kameraspruenge. Der Boost baut seinen Druck exponentiell auf und langsamer ab. Schub, Motorhub, Sichtfeld, Verfolgerabstand, Abgas und Audio folgen. Hitze, Alarm, Reparatur, Abschaltung und Respawn bleiben sofort wirksam.
- Zwei neue Federungs-/Drucktests und je drei Klima-, Lava- und Sprungtests bestanden. Audio-Harness auf analogen Druck umgestellt; Typcheck bestanden. Weiter: Tag-/Nachthimmel und Lichtsignale, Fahrbahn, Vegetation und Fels.

### Tages- und Nachthimmel

- Vorheriger Stand `6d2cc30` auf GitHub bestaetigt. Kontinuierlicher Tag-Nacht-Wechsel mit eigenem zweischichtigem Wolkenfeld, warmem Dunst bei tief stehender Sonne, Wolkenrandlicht und abgeschwaechten Sonnenscheiben. Die Nacht hat einen beschatteten Mond, eine galaktische Staubspur und weich gefilterte, auf der Himmelskugel verteilte Sterne statt quadratischer Zellen. Polarlicht und Oovo-IV-Planet bleiben erhalten.
- Typpruefung und Harness-Build bestanden. Sichtpruefung mit den neuen Leitschildern im naechsten Schritt.

### KI an Abzweigungen

- Vorheriger Stand `2f3624b` auf GitHub bestaetigt. Die erste Vollpruefung fand 83 statt mindestens 85 Prozent Eingangstempo in Mos Espa. Auch eine alleinige Ruecknahme der KI-Schubrampe reichte auf der Henker-Hochbahn nicht. Die KI nutzt jetzt ihre kalibrierten Hub- und Boostparameter, waehrend die sichtbare Druckkurve erhalten bleibt. Das dynamische Fahrgefuehl gilt fuer menschliche Fahrer. Alle Nebenstrecken im gezielten Eingangstest bestanden, keine Toleranz geaendert.

## Archiv: voriger Auftrag auf _Codex-03

**Abgeschlossen.** Letzter Code-Commit: `9bc378b`. Verifizierte Test-Sicherung: `a6f652c`.
Abschlussbericht: [Racer, Fluessigkeiten und Eis](docs/verlauf/2026-12-15-arena-finale.md).
Nach einem Reset den Arbeitszweig oben statt `arena` laden. Die Zwischenstaende unten sind historisch.

## Wiederaufnahme

1. Branch auschecken, `git log -6 --oneline` und `git status -sb` pruefen.
2. `npm ci`, `HANDOFF.md` und die passenden `docs/regeln/` lesen.
3. Den ersten offenen Punkt bearbeiten. Nach jedem Teil: hier dokumentieren, gezielt committen und auf den Arbeitszweig pushen. Uebrige Dokumentation erst zum Abschluss.

## Fortschritt

- [x] Repository im Projektroot geklont, `HANDOFF.md` gelesen, Arbeitszweig von `arena` angelegt. Vorherigen Viewer separat gesichert. Die Ausgangsversion hat 19 Racer.
- [x] GPT-01 als ersten neuen Racer in die Spielarchitektur uebertragen: orange/weisse Gondeln, dunkle Axialverdichter mit blauem Lichtring, Kupferleitungen, Seitenfluegel, Pilotenkapsel und Energiebruecke.
- [x] Erster eigener Entwurf: Silex V3.
- [x] Nautil IX: zweiter eigener Entwurf mit eigener Bauform, Pilot und Schadensmodell.
- [x] Zusaetzliche lackierbare Style-Teile im Hangar, inklusive KI, Profil und Pruefungen.
- [x] Wetter, Wellen, Schaum, Gischt und physische Reaktion der Wasserflaechen; zaehe Lava mit Kruste.
- [x] Drehpunkt der zweiten Luftbremsklappe korrigiert (Nautil IX und alle Doppelklappen).
- [x] Weichere Eisreflexion.
- [x] Pruefungen, beide Builds und vollstaendige Dokumentation. Den abschliessenden Push durch Vergleich von `git ls-remote origin "refs/heads/$(git branch --show-current)"` mit `git rev-parse HEAD` verifizieren.

## GPT-01

- GitHub-Startpunkt `0f71f29` bestaetigt. Vor Codeaenderungen: `npm ci` und kompletter `npm run check` erfolgreich (283 Unit-Checks, 19 Racer, 17 Strecken, Relay).
- `gpt01` ist Nr. 20. Port der Viewer-Geometrie in die native Spiel-Pipeline statt eines starren GLB: 25 Schaufeln je Seite, Kuehlrohre, emaillierte 01, Kapsel mit seitlichen Winden, Bruchteile in drei Stufen, eigener Pilot Iri Kaan. Neuprofile starten damit, vorhandene Auswahlen bleiben erhalten. CODEX-01 ist weiter ein separater Racer.
- Geprueft: Typecheck, gezielte Unit-Checks, neu vermessene Huelle, Pod-Audit, transparentes Werksbild aus dem echten Showroom. Ultra 80 432 Dreiecke ohne Teile, 96 248 mit Teilen.
- Naechster Punkt: zwei weitere neue Racer, danach Style-Teile. Wann ein Stand auf dem Server ist, zeigt der Vergleich von HEAD mit `git ls-remote`.

## Silex V3

- Vorheriger GitHub-Stand `a487df9` (GPT-01). Racer Nr. 21 `silex` ist fertig: violett/goldene Dreifachschienen um den freiliegenden Kern, geteilte Nase, Steuersegel und Pilot Zenn Vael. Ausgelegt auf Geschwindigkeit, kurze Bremsreserve.
- Messung und erneuter Audit: Ultra 69 988 Dreiecke, bis 85 036 mit Teilen. Cockpithoehe, Racer- und Bruchteil-Checks gruen. Werksportraet im Browser aus dem Spiel gerendert und angesehen.
- Naechster Schritt: zweiter neuer Entwurf mit hochkant stehenden Induktionsringen.

## Neustart nach Sandbox-Reset

- Den vorhandenen Viewer ausserhalb des Projektordners gesichert. `arena` direkt ins Root geklont, HANDOFF.md gelesen und die drei bestaetigten Sicherungscommits des unveraenderten Zweigs `_Codex` bis `5444aa4` per Fast-forward in den neuen Zweig geholt. `arena` selbst bleibt unveraendert.
- GPT-01 und Silex V3 inklusive Werksbildern sind wieder vorhanden. `npm ci`, Typpruefung, 283 Unit-Checks und der Audit aller 21 Racer bestanden. Der lange Streckenlauf muss beim Abschluss vollstaendig bestaetigt werden.
- Offen als Naechstes: Racer Nr. 22, danach die Style-Teile. Bei Reset direkt den Arbeitszweig oben klonen, keine fremden Arbeitszweige ersetzen.

## Nautil IX (Racer 22)

- `d430cd7` auf GitHub bestaetigt. Die Pruefung der Wiederherstellung hat auch alle 17 Strecken und den Relay-Test abgeschlossen.
- `nautil`, Pilotin Tala Ruun: je ein Paar senkrechter Feldringe mit Querachse, Stromschienen und rotem Leuchtkranz pro Gondel. Kurze Kapsel mit Bremskufen, Heckruder, eigene Fahrwerte, drei Schadensstufen, Fernmodell und Werksbild aus dem Spiel (1496 x 1056).
- Zuerst vier erwartete Fehler ohne den Racer. Danach alle Racer-, Cockpithoehen- und 11 Bruchteiltests, Typpruefung und kompletter Pod-Audit bestanden. Huelle, Form und Messwerte fuer Nautil erzeugt, alte Formen unveraendert. Ultra 91 096 Dreiecke, 107 296 mit Teilen, Fernmodell 692. Vorschau im Browser kontrolliert.
- Naechster Punkt: neue lackierbare Teile, Kanzeltoenungen, zweistellige Teile-IDs und Hangar-Tests.

## Hangar: Style-Teile

- Nautil-Sicherung `1fcc99e` auf GitHub verifiziert. Angehaengt sind Gleiter, Radiator, Orbit; Visier, Wabe, Klammer; Schubgabel, Kuehlrohre, Helix sowie Kupfer-, Tiefsee- und Opalglas. Alle 22 Racer mit runden und flachen Anschluessen unterstuetzt. Leistungswerte und alte IDs bleiben gleich.
- Test reproduzierte 50 Kollisionen in den kombinierten IDs. Getrennte zweistellige Werte fuer Cache und Vorschau, alte Kurzschreibweise erhalten. Alle 1728 Geometrie-IDs eindeutig. Profil, Online-Sitz, Gegner, Lackierung, Typen und alle Huelle-/Budgettests gruen; HULL=write wegen neuer Anbauten, keine Form- oder Werksmodell-Baseline veraendert.
- Browser: GPT-01 im Startmenue; Nautil mit Radiator, Visier, Helix, Opal und eigener Farbe im Hangar gespeichert. 22 Racer und 12 Optionen, kein Verkleinern oder Ueberlauf, alle Ziele der Pad-Navigation erreichbar bei 1280 x 720 und 800 x 1000.
- Naechster Punkt: Wasser und Wetter, dann Schmelze und Eis. Fuer Browserproben in dieser Sitzung steht Playwright ausserhalb des Repos.

## Wasser: Physik und Wetter

- Teile-Commit `3fc3f8d` auf GitHub bestaetigt. Die freie Wasseroberflaeche hat nun ein eigenes Zeitverhalten: Wind und Regen greifen schnell, die Duenung steigt und klingt langsamer ab. Druck, seitliche Verdraengung und Schaum haengen von Tempo, Boost und Hub jeder Gondel ab; beim Drift drehen beide Druckpunkte mit dem Chassis.
- Regen erzeugt volumenbilanzierte Impulse im lokalen Hoehenfeld statt nur Tropfen vor der Kamera. Wind versetzt Schaum und foerdert brechende Wellen. Auf trockenem Boden keine Regenarbeit. Die Rennphysik bleibt unabhaengig von Kamera und Grafikoptionen.
- Vorher fehlgeschlagener Regen-/Windtest ist gruen, alle 12 Wasser- und 2 Schmelze-Checks sowie Typpruefung und Harness-Build bestanden.
- Weiter mit eigenen Wellen-/Schaumtexturen, Shader, Wellengeometrie und Spritzwasser. Danach Lava und Eisfilter.

## Wasser: Darstellung

- Physik-Stand `84393bb` bestaetigt. Schnee-Normalmap entfernt: eigene nahtlose RGBA-Wellentextur (48 Richtungsanteile, Steigungen, Hoehe und Zellraender). Acht dispersive Schwellbaender mit spitzeren Kuppen, gegeneinander laufende Kapillarwellen, Blickwinkel, Schaumzellen, Regenringe, Wellenbruch und Lichtdurchlass. Lage und Normalen folgen derselben Phase.
- Auf beiden dynamischen Stufen heben und senken sich die Seeflaechen. Fein: 97 statt 57 Spalten ueber Wasser, Zwischenzeilen alle 1 m; am Rand laeuft der Hub aus. Ohne lokales Feld bleiben Wind und Regen im Material sichtbar.
- Typen, Texturtest, Harness-Build bestanden. Aquilaris im Browser: WebGL2 klar mit GPT-01 auf Fein und WebGPU Gewitter mit Nautil auf Stufe 1. Einzelbild mit sehr hellen Flaechen bei kleinem Renderziel, nicht wiederholt in den zwei Kontrollbildern ohne Kameraeffekte (SSR an/aus). Nach der Gischt nochmals pruefen.
- Weiter: Schwall, Tropfen und Nebel statt gleichfoermiger Strahlen, dann Schmelze und Eisfilter.

## Spritzwasser und Gischt

- Vorheriger Wasser-Shader `69ce123` verifiziert. Die See-Gischt nutzt den lokalen Pegel und Luftanteil, die Hub- und Sinkgeschwindigkeit sowie den Fahrtwind. Kurze Schwaelle, einzelne Tropfen auf Flugbahnen und langsam verwehender Spruehnebel bleiben seitlich der Kapsel. Staub und Funken beim Driften auf Fluessigkeit entfernt. Auch trockener Methansee spritzt; nasse Strasse bleibt separat.
- 14 Wassertests inklusive Partikelrichtungen und Lastabfall bestanden. Typcheck und erneutes Browserbild der Aquilaris-Verfolgung mit SSR, Linseneffekten und Gischt erfolgreich. Die hellen Flaechen im ersten Kontrollbild traten hier nicht auf. Bilder mit reduzierter Aufloesung, keine Hardware-FPS gemessen.
- Als Naechstes: Lavastrom, Temperatur, Kruste und Auswurf, anschliessend Reflexionen auf Eis.

## Lava: Stroemung und Aufbrechen

- Gischt-Commit `3ad9e12` auf GitHub verifiziert. Zusammentreffende Druckfronten, Temperaturunterschiede und der gerichtete Impuls schneller Triebwerke treiben die Schmelze. Die Aufbruchsflaeche wird mit der Schmelze verfrachtet; sie bleibt nach dem Glutmaximum offen und erstarrt unter Kompression schneller. Wind erhoeht den Waermeverlust.
- Ein gemeinsamer RGBA8-Upload bleibt erhalten (Hoehe, sichtbare Waerme, zwei Geschwindigkeiten). Verschieben und Spruenge des Feldes beziehen beide Krustenpuffer ein. Typpruefung und drei Schmelzetests gruen, inklusive Abkuehlung nach Wind, Wiedererstarrung, Uebertrag und Stabilitaet.
- Weiter: Verkrustung, Glutadern und Auswurf sichtbar machen, danach der Filter nur fuer Eis.

## Lavasee und Lavameer

- Vorherige Sicherung `58a3ef6` bestaetigt. Das Lavabild bleibt der Untergrund. Ein eigenes periodisches Relief fuer Basaltschollen bringt unterschiedlich dicke, gefaltete Schichten und Seilstrukturen. Zufuhr, Spreizung, Strudel und Abkuehlung entscheiden, welche Fugen gluehen. Die Oberflaeche verschiebt sich auch vertikal. Die Gondeln schleudern je nach Hitze erkaltende Brocken und kleinere Glutfunken aus.
- Vier Schmelze- und drei Lava-Tests sowie Typpruefung gruen. Magma-Inferno mit Silex V3 im Browser unter WebGL2 vor und nach Umbau, nach Abschwaechung der Fugen auch unter WebGPU ohne Shaderfehler. Keine Aenderung am Hitzeschild, Boostlimit oder an der festen Lavakruste der Strecke.
- Naechster Schritt: Eis gezielt filtern, SSR auf Metall und Wasser nicht weichzeichnen. Referenzbild Frostspalt-Ring mit GPT-01 vor dem Filter aufgenommen.

## Wiederaufnahme nach dem zweiten Reset

- `arena` direkt ins gesicherte Projektroot geklont. PR #7 hat `_Codex-02` (`25383bc`) bereits in `_Codex` (`f790910`) integriert. Beide Baeume sind identisch. Neuer Zweig `_Codex-03` per Fast-forward auf diesen Merge gesetzt. `arena` und die alten Zweige bleiben stehen.
- `HANDOFF.md` und die Fachregeln gelesen. `npm ci` und der Typecheck bestanden. Der erste vollstaendige Lauf von `npm run check` stoppt in den Unit-Checks: 289 gruen, 1 Fehler. Die aeussere Klappe von Nautil IX sitzt mit grosser Luftbremse 6 cm von ihrem Drehpunkt entfernt. Pod-Audit, Strecken und Relay dadurch noch nicht erreicht.
- Als Naechstes den Drehpunkt der Doppelklappe reparieren, dann nur die Reflexionen auf Eis filtern. Alle drei Racer, Style-Teile und beide Fluidsysteme sind im wiederhergestellten Stand vorhanden.

## Doppelklappen

- GitHub bestaetigt `61393fe`. Der zusaetzliche Test zeigt den gemeinsamen Drehpunkt schon am ersten Racer, der bestehende Test den Abstand am Nautil IX. Die zweite Klappe und ihr Stift haben jetzt eine eigene Achse an der Vorderkante. Der Versatz liegt im Drehpunkt statt in der rotierenden Geometrie. Der geschlossene Abstand bleibt 12 mm.
- Beide Treffermarken-Tests, der komplette Audit aller 22 Racer, Typecheck und `git diff --check` bestanden. Keine Toleranz, Fahrphysik oder Referenzdatei geaendert. Naechster Punkt: Eisfilter.

## Wiederaufnahme bei 4a51bcc

- Den separaten Viewer ausserhalb des Arbeitsbaums gesichert, `arena` erneut direkt ins Root geklont und `HANDOFF.md` gelesen. `git ls-remote` bestaetigt `4a51bcc` auf dem eigenen Zweig `_Codex-03`. Er enthaelt `arena`, die bisherigen Codex-Sicherungen einschliesslich PR #7 und die Klappenreparatur. Diesen Zweig fortsetzen, nichts auf `arena` schreiben.
- `npm ci`, `npm run harness:build` und `npm run check` vor der Aenderung erfolgreich: Typen, 291 Unit-Checks, 22 Racer einschliesslich GPT-01, Silex V3 und Nautil IX, 17 Strecken und Relay. HTTP 404 vor `build:web` ist der erwartete Fall ohne Web-Build.
- Offen: Reflexionen von Eis (Fahrbahn und Eissee) leicht glaetten, einschliesslich des separaten Pod-Spiegels. Danach Abschlusspruefung und Doku. Bei erneutem Reset diesen Zweig laden, nicht die alten Zwischenstaende erneut integrieren.

## Eisreflexionen

- Sicherung `7d9a1f4` auf GitHub bestaetigt. Gefrorene Oberflaechen tragen eine Kennung im vorhandenen Spiegelpuffer. Nur auf Eis nutzt der SSR-Filter die vier Nachbarstrahlen fuer eine weiche Kante. Auf dem Eissee werden zudem Farbe und Deckung der gespiegelten Pods und Baken gemeinsam gefiltert. Kein Vollbildfilter, keine neue Renderstufe, keine geringere Spiegelaufloesung. Diese Auswahl gilt auch nach dem Neuaufbau der Effekte im Pausenmenue.
- Neue Materialpruefung schlug vor der Aenderung auf Eis fehl und besteht jetzt. Typpruefung, Harness-Build, `git diff --check`, WebGL2 am Eissee und auf der Eispiste sowie WebGPU am Eissee bestanden. GPT-01, Frostspalt-Ring, `chase_3860_0_45`: Seespiegel 0,72; Bildvergleich zeigt weichere Baken und gespiegelte Steuerseile, Pod selbst unveraendert. Softwareadapter, reduzierte Testaufloesung. Aquilaris wird zusaetzlich mit fixierter Shaderzeit verglichen.
- Offen nur noch Abschlusspruefungen mit beiden Builds, komplette Doku und abschliessender Commit mit verifiziertem Push.

## Bildvergleich und Builds

- Eisfilter `9bc378b` auf GitHub bestaetigt. Vergleich gegen `4a51bcc` im kompilierten Spiel-Harness mit identischer Shaderzeit, Kamerafahrt, Profil und Zufallsfolge (WebGL2, Ausgabe 752 x 422). Geaenderte Pixel: Eissee 2109, Eispiste 949, Aquilaris mit Nautil IX 0. Der zentrale Pod-Ausschnitt blieb in beiden Eisproben pixelgleich. Ohne fixierte Zeit veraendert sich auch das Wasser zwischen Aufnahmen.
- `npm run build:web` (89 Dateien) und `npm run build` (`dist/index.html`, 25 658 114 Bytes) bestanden. Web-Vorschau liefert HTTP 200. Die generierten Dateien sind ignoriert und werden nicht committet.
- Zuletzt: Ergebnis von `npm run check` nach dem Filter, Produktionsmenue inklusive Laden der Teile sowie Stichproben unter Boost abwarten. Nur danach die uebrige Doku aktualisieren und abschliessend sichern.

## Abschlusspruefung

- `206c072` auf GitHub bestaetigt. `npm run check` nach beiden Builds: Exit 0, Typen und 292 Unit-Checks gruen, 22 Racer bestanden den Audit, alle 17 Strecken bestanden die Simulation, Relay mit HTTP 200. Offline-Start der Einzeldatei mit GPT-01 ohne Browserfehler.
- Browserprobe im Web-Build bei 1280 x 720: GPT-01, Silex V3, Nautil IX durchgeschaltet, alle 22 Racer und pro Steckplatz 12 Optionen plus vier Lackoptionen gefunden. Radiator, Wabe, Helix, Opal und Farbe 1 am Nautil nach Neuladen wiederhergestellt. Frostspalt-Ring im Setup gewaehlt.
- Harness auf Fein mit Boost: Silex V3 auf Magma-Inferno (WebGL2) und Nautil IX auf Aquilaris im Gewitter (WebGPU). Beide ohne Shaderfehler. Kein FPS-Benchmark auf echter Hardware.
- Alle Codeaufgaben und Pruefungen abgeschlossen. Letzter Schritt: Dokumentation zusammenfuehren und final pushen.

## Abschluss

- `a6f652c` auf GitHub bestaetigt. Stand, Bedienung, Teile-IDs, Wetterkopplung und Spiegelung in `HANDOFF.md`, `README.md`, `DESIGN.md`, den Fachregeln und dem Abschlussbericht dokumentiert. Offene Hardwareproben stehen in `TODO.md`.
- Kein Merge in `arena`. Die aktuelle Abschlussrevision ist die Spitze des Arbeitszweigs. Der letzte Commit enthaelt nur die Doku; der getestete Spielcode bleibt unveraendert.
