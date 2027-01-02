# Teil 2: Strecken und Welten

**Nächste Aktion:** Nach Abnahme von Teil 1 mit Schritt 2A beginnen.

**Stand:** Plan fertig, noch nichts umgesetzt. Zeitklassen S/M/L/XL: siehe [Teil 1](PLAN.PART1.md).
**Aufbau:** Zuerst zehn Systeme für alle Welten (2A bis 2J), dann acht Planeten mit 17 Strecken (2K bis 2R).
**Weltvorgaben:** Farben, Licht, Formen und Orte je Planet stehen in [PLAN.WORLDS.md](PLAN.WORLDS.md).

## Regeln für jede Strecke

1. **Verlauf bleibt.** `pts`, `alts`, Breiten, Rampen, Set-Piece-Positionen und Kollisionslinien ändern sich nicht.
2. **Beweis je Schritt:** `layout:` und `tunnels:` aus `npm run check` stimmen mit der Tabelle unten überein. Rundentempo der KI bleibt innerhalb von 3 %.
3. **Optik vor Physik.** Neue Steine liegen außerhalb der Kollisionslinie oder sind reine Oberfläche. Was den Pod trifft, wird als `Obstacle` registriert.
4. **Lesbarkeit.** Nächste Kurve, Gabelung und Gefahr müssen bei 500 km/h in unter einer Sekunde erkennbar sein.
5. **Eine Strecke nach der anderen.** Bewerten nach dem Bogen aus 1A. Unter 24 von 30 Punkten folgt eine weitere Runde.

## Vergleichswerte der 17 Strecken

Gemessen am 24.12.2026 auf `ad92221`. Diese Zahlen dürfen sich nicht ändern.

| ID | Strecke | Länge | Kurven | Tunnel und Höhlen (m) | Offene Flächen |
|---|---|---:|---:|---|---:|
| `boonta` | Boonta-Kessel | 13,36 km | 23 | U230 · T284 · U232 · T360 · U232 | 1976 m |
| `mosespa` | Mos-Espa-Arena | 13,51 km | 20 | U262 · U234 · T384 · T286 | 3122 m |
| `dunepass` | Dünenpass-Sprint | 13,65 km | 19 | U230 · T374 · U230 · T380 | 2666 m |
| `frost` | Frostspalt-Ring | 15,02 km | 19 | U242 · T304 · T358 · T332 · H504 | 2316 m |
| `howler` | Heulerschlucht-Sprint | 14,79 km | 25 | T428 · U228 · T314 · T264 · H504 | 2318 m |
| `malastare` | Malastare-100-Sprint | 14,58 km | 27 | T680 · U232 · T278 · U242 · T290 · T276 | 1234 m |
| `methane` | Methan-Derby | 15,68 km | 29 | H1204 · U230 · T314 · T322 · U236 · T302 | 1196 m |
| `magma` | Magma-Inferno | 14,81 km | 22 | U294 · T348 · T392 · H944 | 2398 m |
| `ashfall` | Aschefall-Sprint | 14,77 km | 22 | T374 · H944 · U238 · U232 · T490 | 2088 m |
| `jungle` | Dschungelfluss-Sprint | 14,38 km | 18 | T262 · U242 · U238 · H484 · T540 · U232 | 1700 m |
| `canopy` | Kronendach-Ring | 15,63 km | 31 | T306 · U230 · T286 · U234 · H1184 | 1790 m |
| `aquilaris` | Aquilaris-Küstenlauf | 14,99 km | 3 | Seeröhre 1042 (30 m tief) | 2274 m |
| `reef` | Hufeisenriff-Sprint | 16,78 km | 20 | Seeröhre 1288 (41 m tief) | 2286 m |
| `oovo` | Oovo-IV-Gefängnis | 17,32 km | 17 | T520 · T422 · T292 · H746 · T316 | 2414 m |
| `executioner` | Henker-Sprint | 11,50 km | 15 | T324 · T474 · T320 · T280 · H746 | 2424 m |
| `crystal` | Kristallschlucht-Sprint | 16,07 km | 18 | T412 · T288 · T520 · H1184 · U246 · U276 · U232 | 1082 m |
| `prism` | Prismen-Ring | 16,38 km | 25 | T476 · U244 · H1304 · T330 · U230 | 1958 m |

T = Tunnel, U = Unterführung, H = Höhle.

---

# Systeme für alle Welten

### 2A Gelände-Unterbau und Erosion · XL

**Ergebnis:** Landschaft mit glaubwürdigen Rinnen, Schwemmfächern und Hängen statt glatter Hügel.

1. Erosion im Worker auf das Höhenfeld aus `makeTerrainField` rechnen: Wasser, Hangrutschung, Wind je Welt. Der Bereich der Fahrbahn bleibt gesperrt.
2. Nebenprodukte speichern: Abfluss, Ablagerung, Krümmung, Neigung. Diese Karten steuern Material, Streu und Bewuchs.
3. Kameranahe Verfeinerung auf 0,5 m Maschenweite als Ringe um die Kamera, Übergang ohne Risse.
4. Fernland: Gebirgsketten mit eigener Silhouette je Planet statt `addSkyline` mit Einheitszacken.
5. Ergebnis in `texStore.ts` zwischenspeichern, Schlüssel aus Strecke, Welt und Version.

**Dateien:** `terrain.ts`, neu `terrainErosion.ts` (ohne Three.js, damit die Node-Prüfung läuft), `courseView.ts`.
**Abnahme:** `stats` der Node-Simulation unverändert. Ladezeit steigt beim ersten Start um höchstens 6 s, danach um höchstens 1 s.

### 2B Felsbaukasten · L

**Ergebnis:** Jede Welt hat eigene Gesteinsformen. Keine Säule steht zweimal gleich im Bild.

1. Je Welt mindestens acht Grundformen aus Verschneidung, Schichtung und Bruchflächen, dazu Drehung, Skalierung und Verformung je Exemplar.
2. Triplanare 4K-Scans mit Schichtrichtung entlang der Formation, keine gestreckten Texturen.
3. Drei Detailstufen plus Fernbild. Nah bis 40.000 Dreiecke je Großform.
4. Füße in Schutt und Sand einbetten, Kontaktstreifen mit Ablagerung.
5. `rockGeo`, `spireGeometry`, `mesaGeometry` und `outcropGeometry` ablösen. Die sichtbare Felsreihe folgt weiter `borderRocks.ts`.

**Abnahme:** Automatischer Test: auf 300 m Sichtachse höchstens zwei Exemplare derselben Form innerhalb von 15° Drehung.

### 2C Übergänge und Streckenrelief · L

**Ergebnis:** Die Strecke liegt in der Landschaft, nicht darauf.

1. Fahrbahnrand auflösen: Spurrillen, verdichtete Mitte, lose Schulter, überwehte und ausgebrochene Kanten. Mischung über Höhe statt über Linie.
2. Relief auf der Fahrbahn: grobes Gestein, Platten, Risse und Furchen als Parallax und feine Verschiebung bis 12 cm.
3. Regionswechsel über 40 bis 120 m mit Zwischenzonen, gesteuert durch die Karten aus 2A.
4. Startplatz-Markierungen als abgenutzte Einsätze im Boden, je Welt eigenes Material. **Gelbe Mittellinien und Fahrbahnstriche entfallen überall.**
5. Physik: Relief erzeugt nur eine kleine Schwebeunruhe (Teil 3, 3F). Der Bodenabstand folgt weiter `roadSurfaceAt`.

**Dateien:** `roadBed.ts`, `trackMesh.ts`, `trackDetail.ts`, `surfaces.ts` (nur Optik).
**Abnahme:** Auf zehn zufälligen Randstellen je Strecke keine gerade Materialkante länger als 6 m.

### 2D Streu und Erzählorte · L

**Ergebnis:** Jedes Trümmerstück hat einen Grund, dort zu liegen.

1. Platzierung nach Ursache: Schutt am Hangfuß, Treibgut an Wasserlinien, Ersatzteile an Lagern, Splitter hinter Absturzstellen.
2. **Absturzstellen:** Schleifspur, Brandfleck, Splitterfächer, Rumpfteil. Aus eigenen Racer-Modellen über `wreckage.ts` und `softBody.ts` erzeugt.
3. Je Strecke fünf bis acht Erzählorte (Listen unten), sichtbar aus Fahrersicht für mindestens eine Sekunde.
4. Dichte in drei Ringen: Kamera, Mitte, Ferne. Häufung statt Gleichverteilung.
5. Bewuchs, Moos und Verwehung überwachsen alles, was lange liegt.

**Dateien:** `world.ts` (`scatterDecor`, `shoulderScree`), `ambience.ts`, `landmarks.ts`, neu `storyPlaces.ts`.
**Abnahme:** Kein Abschnitt länger als 400 m ohne Blickfang.

### 2E Fluide · XL

**Ergebnis:** Wasser, Lava und Methan bewegen sich glaubhaft und reagieren auf Pods.

1. **Ozean:** Tessendorf-FFT mit drei Kaskaden (250 m, 40 m, 8 m) auf WebGPU-Compute.
2. **Kopplung:** `WaveField` bleibt für Kielwasser und Mulden unter dem Pod und wird auf den Ozean addiert. Fahrphysik unverändert.
3. **Optik:** Brechung, Tiefenfarbe, Streulicht in Wellenkämmen, Schaum aus der Faltung, Lichtnetze am Grund, nasse Uferlinie.
4. **Flüsse und Fälle:** Strömungskarten aus dem Abfluss (2A), Gischt an Hindernissen, `waterfalls.ts` mit Partikeln und Nebel.
5. **Lava und Methan:** `lavaField.ts` mit treibenden Krustenplatten, Aufbrüchen, Blasen und Fontänen. Methan mit Gasschleiern, Stichflammen und Reif am Ufer.

**Dateien:** `waterField.ts`, `waterDeck.ts`, `lavaField.ts`, `lavaDeck.ts`, `terrainMaterial.ts`, neu `ocean/`.
**Abnahme:** Kein sichtbares Kachelmuster aus 60 m Höhe. Ozean auf der RTX 4090 unter 1,0 ms (dein Test).

### 2F Vegetation · L

**Ergebnis:** Pflanzen mit durchscheinenden Blättern, Wind und natürlicher Verteilung.

**Vorgabe des Auftraggebers (26.12.2026):** Auf Tatooine und Mustafar wächst nichts, auch keine Flechten, dürren Zweige oder Kakteen. Gilt ebenso für 2K und 2N.

1. Je Klimazone vier bis acht Arten mit Wuchsformen: Baum, Strauch, Farn, Moos, Ranke, Flechte.
2. Blattlicht von hinten, Windzonen mit Böen aus `weather.ts`, Abwind der Pods biegt Halme.
3. Räumliche Fernbilder statt flacher Karten, weicher Wechsel.
4. Rückeroberung: Efeu, Moos und Wurzeln wachsen auf Bauten, geführt durch Neigung, Nässe und Alter.
5. Schneelast auf Ästen für Ando Prime, Abrieseln bei Vorbeiflug.

**Dateien:** `foliage.ts`, `groundCover.ts`, `decorGeo.ts`.
**Abnahme:** 120.000 sichtbare Pflanzen auf Ultra ohne Einbruch unter das Budget aus 4A.

### 2G Architekturbaukasten und Startanlagen · XL

**Ergebnis:** Jeder Planet hat eine eigene, futuristische Bausprache. Kein Tor kommt zweimal vor.

1. Baukasten nach `reference/pod-demo/src/engine/geo.ts`: Platten mit Fasen, Träger, Rohre, Lüfter, Kuppeln, Masten, Seile, Leuchten.
2. Verschachtelte Verkleidung in drei Größen, damit Bauten aus 5 m und aus 500 m Entfernung Details zeigen.
3. **Acht Startanlagen** ersetzen `addStartArea`: Form, Material und Lichtsprache je Planet, Boxenplatz mit Werkzeug, Kabeln und Teams.
4. Tunnel, Brücken, Hochbahnen und Set-Pieces (Bogen, Tor, Rotor, Rollfels, Eisfall, Brücke) je Welt neu verkleiden. Maße und Kollision bleiben.
5. Beschilderung in eigener Schrift mit erfundenen Marken. Vorhandene Banner mit fremden Namen werden ersetzt.

**Dateien:** neu `buildings/` (`forge/` gehört seit 26.12.2026 Teil 3), `world.ts`, `setPieces.ts`, `landmarks.ts`, `props.ts`, `scifi.ts`, `mechProps.ts`.
**Abnahme:** Startbilder aller acht Planeten nebeneinander: jeder Planet ist ohne Himmel erkennbar.

### 2H Zerstörbare Objekte · L

**Ergebnis:** Kisten, Masten, Geländer, Eis und Kristalle brechen sichtbar und liegen danach da.

1. Vorgebrochene Teile je Objektart, Auslösung über das vorhandene `breakable`.
2. Bruchstücke mit Schwerpunkt, Drehung, Rollreibung, Staub und Ton. Bis 400 aktive Stücke, danach ruhend.
3. Gefäße platzen: Fässer brennen, Rohre dampfen, Kristalle splittern in Licht.
4. Welle eines Boosts oder einer Explosion wirft lose Teile um.
5. Online: Ereignisse mit Strecken-ID und Zeit übertragen (`src/net/protocol.ts`). Schließt den offenen Punkt „Online-Synchronisation" in `TODO.md`.

**Abnahme:** Gleiche Trümmerlage auf zwei Rechnern im Relay-Test. Fahrverlust je Treffer wie heute.

### 2I Spuren und Ablagerung · M

**Ergebnis:** Schnee, Sand, Asche und Mondstaub merken sich jeden Vorbeiflug.

1. Furchen mit eigenem Relief, Randwulst und Schatten statt reiner Tönung.
2. Schneedecke behält ihre Fahrwirkung (`SnowField`), Tiefe optisch bis 60 cm.
3. Wind verfüllt Spuren je Welt unterschiedlich schnell.
4. Entfällt: Weltstaub auf den Pods übernimmt Teil 3 (3B, Punkt 4).

**Abnahme:** Prüfungen `snow:` und `sand:` in `tools/ci/unit.ts` unverändert grün.

### 2J Leben · M

**Ergebnis:** Die Welt wirkt bewohnt, ohne die Fahrt zu stören.

1. Eigene Tierarten ersetzen die heutigen Vorlagen in `wildlife.ts`: je Welt zwei bis vier Arten mit eigenem Namen.
2. Zuschauer in Gruppen an Lagern, Tribünen und Klippen, mit Fahnen, Lampen und Reaktion auf Überholer.
3. Verkehr am Himmel in Schichten: Lastschiffe, Drohnen, Kamerasonden mit eigenen Formen.
4. Flucht vor dem Feld: Schwärme heben ab, Herden weichen aus.

**Abnahme:** Kein Tier und kein Fahrzeug berührt die Kollisionslinie.

---

# Planeten und Strecken

Jeder Planet beginnt mit dem **Weltsatz** (Material, Fels, Bauten, Licht nach [PLAN.WORLDS.md](PLAN.WORLDS.md)). Danach folgt jede Strecke als eigener Schritt.

**Ablauf je Strecke, immer gleich:**

1. Gelände erodieren, Fels setzen, Übergänge prüfen.
2. Startanlage, Tunnel, Brücken und Set-Pieces verkleiden.
3. Erzählorte einbauen.
4. Drei Lichtstimmungen und jedes erlaubte Wetter ansehen.
5. Vier Ansichten bewerten, nachbessern, bis der Bogen bestanden ist.

### 2K Tatooine: Weltsatz · L

Wüste, Ödland, Plateaus, Salzpfannen. Zwei Sonnen mit doppeltem Schattenwurf, Luftspiegelung über heißem Boden, Staubteufel. Ersetzt orangefarbene Säulen durch geschichteten, abgeschliffenen Sandstein.

#### 2KA Boonta-Kessel · L

- Start im Talkessel: Zeltdächer, Funkmasten und Tribüne aus Wrackteilen.
- Drei Unterführungen als halb eingestürzte Karawanengänge mit Lichtlöchern.
- Bogen bei 41 %: vom Wind durchbohrte Felswand, Sand rieselt.
- Rollfels bei 64 %: Bergsturzhang mit Fangnetzen und zerquetschtem Lastgleiter.
- Rotor bei 95 %: alte Bewässerungsturbine, die Staub in die Bahn zieht.

#### 2KB Mos-Espa-Arena · L

- Größte offene Fläche (3122 m): Salzpfanne mit Trockenrissen, Luftspiegelung und einem Schrottfeld aus ausgeschlachteten Rumpfschalen.
- Arena als in den Fels gegrabenes Halbrund mit Stoffsegeln und Rängen.
- Hochbahn: Förderbrücke einer stillgelegten Feuchtigkeitsfarm.
- Tor bei 30 %: Schleuse eines Schrottplatzes mit Magnetkran.
- Brücke bei 96 %: Zieleinfahrt über ausgetrocknetem Flussbett.

#### 2KC Dünenpass-Sprint · L

- Rote Tafelberge: dunkler Sandstein mit Eisenadern, Farben gedämpft (Rückstand B3).
- Dünen mit Kämmen, Rippeln und Sandfahnen, 2666 m offen.
- Rollfels bei 20 % und 86 %: Steinschlag aus überhängender Wand.
- Rotor bei 43 %: Windfänger-Turm, Sandschleier im Schatten.
- Ziel an einem Grat mit Blick auf beide Sonnen am Horizont.

### 2L Ando Prime: Weltsatz · L

Hochgebirge, Pulverschnee, blaues Gletschereis, Steintempel. Ersetzt die blaue Plastikfläche durch Schneedecke mit Tiefe, Windkruste und Eis mit Einschlüssen.

#### 2LA Frostspalt-Ring · L

- Start auf Gletscherterrasse vor gestuftem Bergkloster mit Gebetsseilen aus Metallplättchen.
- Eisfälle bei 11 % und 47 %: Risse kündigen an, Brocken zerbersten.
- Höhle (504 m): durchscheinendes Eis, eingefrorene Ausrüstung, Schmelzwasser.
- Drei Tunnel als verschneite Galerien mit Lawinenschutz.
- Seitenschlucht: enge Spalte mit Eisbrücken und blauem Tiefenlicht.

#### 2LB Heulerschlucht-Sprint · L

- Wind pfeift durch Felszähne, Schneefahnen quer zur Strecke.
- Eisfälle bei 20 % und 60 % in engster Schlucht.
- Hochbahn: Seilbahntrasse mit vereisten Gondeln.
- Stollen: verlassene Kristallmine mit Holz- und Metallverbau.
- Ziel am Pass, Wolkenmeer darunter.

### 2M Malastare: Weltsatz · L

Ölige Felsen, Methanseen, Raffinerien, dichter grüner Dunst. Asphalt mit gelber Linie entfällt, dafür verkrusteter Industrieboden und Gitterroste.

#### 2MA Malastare-100-Sprint · L

- Tor bei 7 %: Druckschleuse der ersten Raffinerie.
- Tunnel 680 m: Hauptsammler mit Rohrbündeln, Lecks und Notlicht.
- Raffineriebrücke, Förderstollen, Sumpfklamm als drei klar verschiedene Wege.
- Rotor bei 51 %: Abluftventilator, zieht Methanschleier an.
- Brücke bei 95 %: Pipelinebrücke über brennendem See.

#### 2MB Methan-Derby · L

- Höhle 1204 m: Gaskaverne mit leuchtenden Bläschenteppichen und Tropfsteinen aus Kohlenwasserstoff.
- Pipeline-Trasse mit dampfenden Ventilen, Nordklamm, Pumpstollen.
- Methanregen mit grünlichem Film, Blitze zünden Gasfahnen in der Ferne.
- Verlassene Arbeitersiedlung am See, halb versunken.
- Zuschauer in Druckkapseln entlang der Start-Ziel-Geraden.

### 2N Mustafar: Weltsatz · L

Basalt, Obsidian, Asche, fließende Lava. Die roten Strichlinien weichen gebrochenen Krustenplatten mit Glut aus der Tiefe.

#### 2NA Magma-Inferno · L

- Start auf erkalteter Lavaterrasse, Hitzeschilde und Kühltürme.
- Rotor bei 36 %, Tor bei 44 %: Anlagen eines Schmelzwerks, automatisch betrieben.
- Rollfels bei 50 %: glühende Bombe aus dem Krater mit Rauchspur.
- Höhle 944 m: Lavaröhre mit Tropfen, Glasböden, Lichtpuls.
- Erdstöße: Risse öffnen sich neben der Strecke, Kamera bebt.

#### 2NB Aschefall-Sprint · L

- Durchgehender Ascheregen, Sicht in Wellen, Pods werden grau.
- Höhle 944 m und Tunnel 490 m als Gegensatz: heiß und offen, kalt und eng.
- Bogen bei 52 %: Obsidianbrücke, spiegelnd und scharfkantig.
- Automatenwerk am Horizont, Fließbänder und Kräne arbeiten sichtbar weiter.
- Ziel in alter Kraterschüssel mit Lavasee.

### 2O Baroonda: Weltsatz · L

Urwald in drei Höhenstufen, Sumpf, Ruinen, Strand. Die grüne Wand wird zu Riesenbäumen, Lianen, Farnen und Lichtlöchern.

#### 2OA Dschungelfluss-Sprint · L

- Start am Flussstrand vor überwachsener Stufenpyramide.
- Fluss begleitet die Strecke: Stromschnellen, Treibholz, Nebel am Morgen.
- Rollfels bei 8 % und 77 %: entwurzelter Stamm und Ruinenquader.
- Höhle 484 m: versunkener Tempelgang mit Wurzelvorhang und Leuchtpilzen.
- Von Ranken überwucherte Racer am Ufer.

#### 2OB Kronendach-Ring · L

- Kronenpfad durch Astgabeln, Wurzelstollen, Farnklamm.
- Höhle 1184 m: Kalksteindom mit Einsturztrichter, Lichtsäule und Regenvorhang.
- Bogen bei 24 %: Steinkopf eines vergessenen Volkes, halb im Sumpf.
- Tropenregen zieht durch, danach dampft der Wald.
- Schwärme fliegender Tiere steigen vor dem Feld auf.

### 2P Aquilaris: Weltsatz · L

Offener Ozean, Klippen, schwimmende Stadt, Riffe. Die Landstraße verschwindet: Fahrbahn aus Pontons, Wellenbrechern und nassem Riffstein.

#### 2PA Aquilaris-Küstenlauf · L

- Start im Hafenbecken der schwimmenden Stadt, Decks heben sich mit dem Seegang.
- Seeröhre 1042 m: Glasröhre durch die versunkene Stadt mit Fischschwärmen und Lichtnetzen.
- Brücke bei 33 %: Wellen schlagen durch die Träger, Gischt auf der Linse.
- Rotor bei 62 %: Gezeitenkraftwerk.
- Zieltor bei 95 %: Flutschott, Wasser fällt ab.

#### 2PB Hufeisenriff-Sprint · L

- Riffsteg, Riffkanal, Lagunenröhre mit drei Wasserfarben.
- Seeröhre 1288 m in 41 m Tiefe: Kuppelhalle, Leuchttiere, Wrack eines Frachters.
- Brandungsarena in der Hufeisenbucht mit Rängen auf Pfählen.
- Brücke bei 29 %, Rotor bei 90 % im Sprühnebel.
- Gewitterfront zieht über das Meer heran.

### 2Q Oovo IV: Weltsatz · L

Luftloser Mond, hartes Licht, tiefschwarze Schatten, Gefängnisstation. Die Straße mit Fahrbahnstrichen wird zu Regolithpiste und Stationsdeck. Kein Dunst, nur aufgeworfener Staub in Wurfbahnen.

#### 2QA Oovo-IV-Gefängnis · L

- Block 07: Zellentürme mit Suchscheinwerfern, Sichtfenstern und Andockarmen.
- Erzkaverne 746 m: Förderkübel, Staub in Lichtkegeln, geborstene Pfeiler.
- Schwerelosröhren mit Trümmerdrift und Verformung der Wände bei Treffern.
- Tore bei 38 % und 72 %: Sicherheitsschotts mit Warnlicht.
- Asteroidengürtel als klares Band am Himmel, Einschläge am Horizont.

#### 2NZA Kühlstollen und Vulkane · S

- **Umfang:** Auskleidung des Kühlstollens am Aschefall-Sprint, Form der Vulkane auf Mustafar und Malastare.
- **Abnahme:** Kein Folienmuster, kein gleichmäßiger Kegel, Fuß weiter im Land.
- **Ergebnis:** [Bericht](docs/verlauf/2027-01-02-kuehlstollen-vulkane.md)

#### 2QH Zellenschlucht und Gittergalerien · L

Rückmeldung aus Issue #67 („zu freundlich“, „zu tunnelhaft“), zweiter Teil: Röhren und Gänge zwischen den Hallen.

- **Umfang:** Beide Gitterröhren werden Schluchten zwischen Zellenblöcken, die vier Gänge Galerien mit offener Gitterseite. Tore, Brücken, Pylone, Suchscheinwerfer, dunkler Belag.
- **Abnahme:** Kein geschlossener Querschnitt mehr zwischen den Hallen, Verlauf und Kollision gleich, langsamste Stelle nicht langsamer als vorher, Urteil des Auftraggebers in #67.
- **Ergebnis:** [Bericht](docs/verlauf/2027-01-02-zellenschlucht.md)

#### 2QG Gefängnisstation düster und offen · M

Geliefert am 01.01.2027, Rückmeldung aus Issue #67. [Bericht](docs/verlauf/2027-01-01-station-duester.md)

#### 2RD Prismen-Ring: Quarzsäulen · S

Geliefert am 01.01.2027. [Bericht](docs/verlauf/2027-01-01-station-duester.md)

#### 2LZG Eis mit Lagen und Klüften · M

Geliefert am 01.01.2027. Gewölbe und Gletscherwände auf Ando Prime, Eishöhlen auf Ilum. [Bericht](docs/verlauf/2027-01-01-eis-und-gasstecher.md)

#### 2MX Methan-Derby ohne leere Strecken · M

Geliefert am 01.01.2027. Vier große Orte an 36 Stellen, Schlammwände neu. [Bericht](docs/verlauf/2027-01-01-eis-und-gasstecher.md)

#### 2QF Oovo-IV-Gefängnis führt durch die Station · L

Rückmeldung des Auftraggebers vom 01.01.2027 (Issue #60, an Agent 9E, gilt für diese Fassung genauso): Ein Großteil der Strecke soll durch die Gefängnisstation laufen.

- Hallen entlang der Bahn in vier Arten, eigene Entwürfe aus Blender. Verlauf, Breite und Fahrwerte bleiben.
- Die vier Felsstollen werden Gänge der Station.
- Ausblick auf Mond und Planet an Sprüngen, Kreuzungen und Gabelungen.

**Abnahme:** Mindestens 65 % der Runde im Inneren. Kein anderer Weg und kein Racer trifft eine Wand. Jede Art auf einen Blick zu unterscheiden.

#### 2QB Henker-Sprint · L

- Block 12 im Verfall: aufgerissene Hülle, herausgesogene Einrichtung.
- Vier Tunnel mit wechselnder Notbeleuchtung, Dunkelabschnitte mit Scheinwerfer.
- Rotor bei 90 %: Lebenserhaltung, läuft unrund.
- Absturzfeld eines Gefangenentransporters neben der offenen Fläche.
- Sonnensturm: Polarlicht am Boden, Funken an Metallkanten.

### 2R Ilum: Weltsatz · XL

Größter Umbau: weg von Lila, hin zu Eiswüste, Gletscher und kaltem Licht. Kristalle leuchten selten und gezielt, nicht flächig. Regen und Gewitter entfallen für `crystal`, dafür kommen Schneefegen, Eisnebel und Blizzard (`environment.ts`, `sanitizeEnv`, Prüfungen in `tools/ci/unit.ts`).

#### 2RA Kristallschlucht-Sprint · L

- Start im Windschatten eines Gletscherbruchs, Schneefahnen über blankem Eis.
- Höhle 1184 m: Kristalldom mit gebrochenem Licht und Spiegelboden.
- Holenesh-Schlucht an der engsten Stelle, dazu Kehrenklamm, Kristallstollen und Schluchtbahn klar unterscheidbar.
- Bogen bei 5 %: Portal eines uralten Tempels, in den Fels geschlagen, eigener Entwurf.
- Blizzard nimmt die Sicht, Wegkristalle führen.

#### 2RB Prismen-Ring · L

- Höhle 1304 m: Gletscherspalte mit eingeschlossenen Kristalladern.
- Spiegelseen mit Rissmuster und Schnee am Ufer.
- Splitterklamm, Gratbahn, Prismenstollen.
- Tempelruine am Grat, halb zugeweht, Licht fällt nur zu einer Tageszeit ein.
- Polarlicht in der Nacht, sonst tiefes Blau.

---

### 2MR Malastare neu · 2NR Mustafar neu · XL

Ergänzt am 30.12.2026. Beide Welten waren vor der Vorgabe „Remake statt Remaster“ fertig und hatten als letzte keinen eigenen Bausatz.

1. Je Strecke ein eigener Plan mit 14 Bauteilen aus Blender, kein Teil an zwei Strecken.
2. Eigene Brücken, Ränder, Tunnelrippen, Lampen und Weiser. Keine Pilzfelsen, Reifenbögen und Werbetafeln mehr.
3. Nebenwege 17 m je Seite, Gabelungen mit drei Wegen, wo ein Gegner sie fliegt.

Bericht: [Malastare und Mustafar](docs/verlauf/2026-12-30-malastare-mustafar.md).

---

### 2S Abnahme Teil 2 · XL

1. Alle 17 Strecken mit je vier Ansichten nach Bogen, Ergebnis als Kontaktbogen ablegen.
2. `npm run check`: Vergleichswerte identisch, KI-Tempo innerhalb 3 %, keine neue Havarie.
3. Eine komplette Runde je Planet auf WebGPU.
4. Speicherbudget aus 1I nachmessen.
5. `docs/regeln/strecken.md`, `CONTEXT.md` (neue Eigennamen) und Verlauf aktualisieren.

**Summe Teil 2:** 29,9 Stunden (5 × XL, 29 × L, 2 × M).

## Anforderungen aus dem Auftrag

| Auftrag | Schritt |
|---|---|
| Neue Texturen, Formationen, Geländestrukturen, Tessellierung | 2A, 2B, 1I |
| Unebenheiten, Geröll, Schutt | 2C, 2D |
| Dynamische Übergänge, Erosion | 2A, 2C |
| Fluidphysik, FFT-Ozean | 2E |
| Zerstörbare Objekte | 2H |
| Rauch, Staub, Nebel, Partikel | 1G, 1K, 2E |
| HDRI je Welt und Uhrzeit | 1F, Weltsätze |
| Pfützen und nasse Flächen in Regenwelten | 1H, 1L, 2M, 2O, 2P |
| Bewuchs, Moos, Efeu, Rückeroberung | 2F, 2D |
| Wracks, Absturzstellen, Müll | 2D, je Strecke |
| Eigene futuristische Architektur | 2G |
| Schneespuren | 2I |
