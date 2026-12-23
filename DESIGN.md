# DESIGN.md – Gestaltungsbild

Aktueller, widerspruchsfreier Stand (Code `492ae6d`, 2026-12-23). Technische Verträge und Konstanten stehen in `docs/regeln/`, Begriffe in [CONTEXT.md](CONTEXT.md), frühere/ersetzte Einträge und ausführliche Strecken-Beschreibungen in [docs/archiv/2026-12-23/DESIGN.md](docs/archiv/2026-12-23/DESIGN.md).

## 1. Leitbild

Episode-I-Racer: sonnenverbrannt, mechanisch, gewartet und abgenutzt – weit, plastisch und belebt. Offene Landschaften mit gestuften Horizont-Silhouetten, markante Schluchten, reagierende Tierwelt und unverwechselbare Racer-Silhouetten.

**Feste Don'ts:** kein Filmkorn, kein überstrahlender Bloom / keine Überbelichtung, keine Nummernschilder an Pods, keine blinkende weiße Mastleuchte über dem Cockpit. *(Bei Verbesserungen dürfen ältere Stilvorgaben frei weiterentwickelt werden, solange diese Don'ts halten.)*

## 2. Bedienoberfläche & HUD

- **Sprache & Stil:** Dunkelbraun/Schwarz, Glas-Panels, Amber-Akzent (`#ffb040`), Orbitron + Rajdhani, abgeschrägte Ecken. Keine Scrollbalken: alle Menüs liegen auf einer virtuellen Leinwand ≥ `1180 × 720` (`<Fit>`) mit einem einheitlichen Skalierungsfaktor; Kopfzeile oben, darunter drei Spalten (Mitte = Bühne für Karte oder Pod-Vorschau).
- **Hauptmenü:** Der gewählte Racer steht frei vor der Rennkulisse (Einlass, Energiebogen, Seile und Cockpit unverdeckt), unten rechts direkter Pod-Wechsel, gelbe Markierung für die aktive Aktion.
- **Listen & Menüs:** Streckenliste (17 Zeilen, 22 px, einzeilig, Farbstreifen Cyan = Rundkurs / Rosa = Sprint, Typ-Knöpfe + Planet-Auswahlfeld). Hangar-Racerliste (25 Zeilen, 19 px). Einstellungen mit Reitern „Grafik & Ton" und „Steuerung" (14 Aktions-Kacheln in 4 Reihen; Amber = aktiv, Rot = unbelegt); dieselben Grafik-Panels im Pausemenü. Ergebnisliste ab 9 Zeilen kompakt (bis 12 Zeilen ohne Verkleinern).
- **HUD (Bezug `1280 × 720`, je Ansicht skaliert `0,45–1,6`):**
  - **Schadensanzeige:** linke Box = im Bild linkes Triebwerk, rechte = rechtes; je 3 Lampen für 50 / 35 / 20 %.
  - **Fluglage:** runder Horizont in Cyan neben der Schadensanzeige (dreht mit Rolle, gelb ab 45°; Pfeile für Anheben/Neigen); darunter Slide-Balken (Cyan → Gelb bei bereitem Exit-Schub).
  - **Boost-Balken:** unter dem Tacho; Cyan → Amber → Rot, ab 80 % schraffiert, „MAX" rechts. Überziehen = weißer Ablaufbalken. Überhitzt = weiße Marke „BEREIT" bei 55 %. Boost-Ausfall = `BOOST DEFEKT` / `AUS`, voll schraffiert, darunter `REPARIEREN ≥ 45 %`. Klima-Hinweis ab 3 % unter dem Balken.
  - **Karte & Status:** gecachte Offscreen-Minimap (Brücken dunkel umrandet, Nebenstrecken violett, Abkürzungen bernstein, Höhlenabzweige cyan), darunter knappe Wetter- und Untergrundzeile (nur Text). Bei Rückansicht oben mittig `◀ RÜCKANSICHT ▶`. Unten rechts `FPS · WebGPU/WebGL2` (im Splitscreen nur Ansicht 1).
- **Splitscreen:** zwei vollständige Ansichten (übereinander oder nebeneinander, 2 px schwarze Trennlinie), „SPIELER 1" weiß / „SPIELER 2" gelb (`#ffd166`). Intro, Laden, Pause und Ergebnis bleiben bildschirmfüllend.
- **Online:** eigener Bildschirm „ONLINE" (Verbindung + Raum mit 4-Zeichen-Code); Host-Lobby im Rennen-Setup, Gast-Lobby dreispaltig mit „Bereit". Platzfarben: Weiß, Gelb (`#ffd166`), Türkis (`#7ee8ff`), Rosa (`#ff8fa3`).

## 3. Racer (25 Pods)

Leitidee: **Jeder Racer ist an Triebwerk und Cockpit schon als Silhouette erkennbar** und wirkt wie gewartete Technik statt glatter Plastik.

### Überblick aller 25 Racer

| Racer | Triebwerks-/Gesamtcharakter | Cockpit / Erkennungszeichen |
|---|---|---|
| Aurora XR-7 | klassische Doppelturbinen mit Flügelplatten | schlanker Renn-Tropfen, Rundum-Scheibe, Kreisel-Stabilisator |
| Vrak Splitter-X | schwere Split-Turbinen, Kühllamellen, harte Nase | gepanzerter Kriegsschlitten, Überrollkäfig, Stoßzähne |
| Tenroc 6-Fach | sechs Triebwerke (2 × 3) | lange Spindel, Glaskuppel, 6-armiger Kabelverteiler |
| Quadra Lumber | vier frei schwebende Gondeln, Blitz-X | fliegende Untertasse mit Glaskuppel, Lichtring am Bauch |
| Hollo Needle | extrem schlanke Nadelturbinen | Wurfpfeil, lange Nasensonde, liegender Pilot |
| Tyr Vespa | Klingenflügel-Turbinen | offener Wespen-Scooter mit Lenker und Stachel |
| Beerak Fireflare | hitzefeste Turbinen mit Radiatoren/Kühlschleifen | Kühler-Cockpit mit Kiemen, Kupferleitungen, Tanks |
| Pagali Ironclad | schwere Tandem-Vierfachturbinen, Panzerschürzen | genieteter Panzerturm mit offener Luke |
| Mak Starling | schlanke Schwingen-Turbinen | Vogel-Silhouette, Schnabel, lange Rückenfinne |
| Mandrel Ram | wuchtige Turbinen mit Rammringen | Planierraupe, V-Rammbug mit Warnstreifen, Käfig |
| Tarn Cyclone | kurze Rümpfe, offene 5-Blatt-Rotoren im Schutzring | robuste Wanne, Überrollbügel, Doppel-Leitwerksträger |
| Lyss Halo-9 | schlanker Kern im großen Ringflügel (Blitz Ring–Ring) | Glastropfen im flachen Lichtring, Chrombogen |
| Dorn Manta | flache Platten, Briefschlitz-Einlass, Schlitzdüse | flacher Pfeilschlitten, Deltaflächen, Doppelleitwerk |
| Quill Voltspire | Reaktor-Käfig mit Plasmaspule, drei Energiebögen | Glaskugel im Reifenkäfig, hoher Entladungsmast |
| Kestrel VX-9 | gelbe Einlassglocken, zweistufiger Verdichter | zwei nach außen geneigte Hecksegel, Diffusor |
| Vanta Rift | weißrote Plasmaklauen um violette Induktionszellen | schwebende Ringgondel, Hilfsbogen |
| CODEX-01 | orange Doppelturbinen (`compressor`), Einlasskufen | eigenständiges Cockpit (nicht identisch mit GPT-01) |
| Vesper K-6 | Sichelflügel-Turbinen (`scythe`), Feldbrücke | schlanke Gondel mit Leitfühlern |
| Bastion R-4 | kantige Doppelschächte (`stack`), Prallschürzen | gepanzerte Gondel mit Heckleitwerk |
| GPT-01 | orange-weiße Kryoturbinen, blaue Ringe, Kupferkühler | Kapsel mit seitlichen Winden |
| Silex V3 | violett-gold, drei offene Induktionsschienen | geteiltes Cockpit mit Steuersegeln |
| Nautil IX | türkis, offene Kolbenbänke, Kupferleitungen, Kiele | flache Nase, außen liegende Winden, freie Sicht |
| **Varden IV** *(Start)* | schieferblau-bernstein, 3 Ansaugschaufeln, offene Brennkammer | gepanzertes Oovo-IV-Cockpit, Überrollkäfig, Heckstabilisator |
| Helion S-8 | karmesin-gold, Doppel-Venturi, Doppelhelix-Spulen, 2 Brücken | schlankes Cockpit, Kuppelhaube, Heckring |
| Korsak M-6 | oliv-rostorange, geteilte Rammkiefer, 6-fach-Revolver | kantiges Cockpit, Seitenausleger, Heckbügel |

### Materialien, Bewegung, Licht & Cockpit
- **Texturen & PBR:** Servicebleche, Dichtungen, mehrstufiger Lackabrieb (Klarlack → Farbe → Grundierung → Metall), Hull-Parallax, Panel-Variation, Anlassfarben, 8 sekundäre PBR-Sets (gebürstetes/gegossenes Metall, Kupfer, Carbon-Köper, Warnstreifen, Geflecht, Leder, Stoff) plus Haut- (Normal/Roughness) und Cockpit-Innenraum-Maps sowie 512-px-Spinner (6 Muster, nur auf der Kappe).
- **Klappen & Mechanik:** Gebogene Lenk-/Bremsklappen schmiegen sich an die Triebwerksrundung an (schlanke Außen-Strakes, Querrippen nur innen) und reagieren mit Überschwingen, Flankendifferenz und Anlegen beim Boost. 3D-überlappende Düsenblätter öffnen beim Boost mit 2-Achsen-Schubvektor. Sechs GPU-animierte Teilarten (gegenläufige Turbinen, Hubkolben, Kühlkiemen, Klappenzylinder, Boost-Schürze, Trimmklappen) + 6-DOF-Gondelchoreografie mit fest verankerten Seilen (flacher Motorsattel ↔ Winde) und Energiebrücken.
- **Energiebrücke:** haardünner heller Kern plus vier unabhängig wandernde, flackernde Bögen; bleibt auch bei geschwächter Kopplung (`instabil`) sichtbar.
- **Scheinwerfer:** je Racer passend auf der festen Außenhaut sitzende 3D-Gehäuse (5 Bauformen: `projector`, `twin`, `caged`, `bar`, `slit`) mit Mehrfach-Optik, dezentem Vorwärts-Glanz, 32-m-Lichtkegeln in Pod-Tönung (nah zur Kamera ausgeblendet, damit die Rückansicht nicht überstrahlt) und bündigen rot/grünen Positionslichtern. Aktiv bei Dämmerung, Nacht und in Tunneln (auch tagsüber).
- **Cockpit & Sicht:** Gondel reitet über der Triebwerkslinie (Boden ≥ untere Achse, Auge ≥ 0,25 m über Oberkante). In der **Cockpit**-Kamera sind Armaturenbrett (3 Warnlampen: Boost, Hitze, Schaden), Rahmen und Hände sichtbar, Kopf/Rumpf ausgeblendet; **Motorhaube** bietet den freien Blick ohne Cockpit. Der Pilot folgt der Lenkung mit Blick und Oberkörper.
- **Hitzeglühen:** startet ab ~28 % Hitze an der Düse, wandert nach vorn und strahlt am stärksten aus Fugen/Gittern in Glut-Orange über dunklem Thermo-Oxid (kein Pastellrosa auf blauen Rümpfen, kein flächiges Weiß). Klappen bleiben im Fahrtwind kühl (`heatK = 0,14`).

### Tuning- & Style-Teile
| Tuning-Wert | Platz | Stufe 2–3 | Stufe 4–5 |
|---|---|---|---|
| Höchstgeschw. | Düse | Düsenkragen + Kupferring | Nachbrennerring + Kühlrippen + 2. Glühring |
| Beschleunigung | Einlasslippe | 4 Stauhutzen | + 2 Kompressorhutzen mit Kupferleitung |
| Kühlung | Rumpfheck | Kühlrippenring | + Schulter-Radiatoren mit Leitung |
| Wendigkeit | Einlass / Düse | 2 Canards | + 4 Steuerflächen mit Stellstangen |
| Traktion | Bauch | langer Repulsor-Streifen | + 4 Ausleger-Pads |
| Luftbremse | Bremsklappen | größere Klappen | + konzentrisches 2. Klappenblatt (12 mm) |
| Reparatur | Flanken / Sattel | Panzer-Doppler | + Reparatureinheit mit Gelenkarm |

Gehäuse von Anbauteilen sind ab Werk Metall (Flächen/Finnen in Sekundärfarbe) und optional in Farbe 1, Farbe 2 oder eigener Farbe lackierbar; Rippen, Leitungen, Gitter und Leuchten bleiben Technik. Flache Triebwerke (Manta) nutzen flache Varianten. Style-Teile: je 12 Optionen für Finnen, Einlass, Düse, Kanzel (Gegner tragen ausgeloste Style-Teile, keine Tuning-Teile).

### Schaden
- **Stufen 50 / 35 / 20 %:** modellspezifische Bruchteile plus große gebogene Karosseriebleche (50 % / 20 %) über dunklen Schotten, Stahlrippen und Kupferleitungen. Bis zu 128 Trümmerteile taumeln, prallen ab und bleiben auf festem Grund liegen (große Bleche werfen Schatten). Explosionen zerlegen den Pod in Platten seiner Erst- und Zweitfarbe.
- **Verformung & Marken:** 3 Käfige à 12 × 12 Punkte (Motorbänke + Cockpit) für Falten/Torsion; Brand-/Metall-Treffermarken exakt am Einschlagpunkt.
- **Rauch & Boost-Ausfall:** ab 78 % HP zweistufige Rauchfahne (heller Dunst → dunkler Ruß mit Flammenzungen, Spieler und Gegner bis 240 m); Gegner zeigen zusätzlich Ruß und schwächere/stotternde Flammen. Schwerer Schaden (`< 28 %` einzeln / `< 38 %` beide) sperrt den Boost bis `≥ 45 %` Reparatur oder Crash-Respawn.

## 4. Flug, Steuerung & Kamera

- **Fahrgefühl:** Schwebehöhe 2,85 m (min. 0,68 m Bodenfreiheit). Beim Lenken hebt sich physikalisch die äußere Gondel (+1,1 m, innen −0,22 m); optisch ergänzt `BankChoreo` die 6-DOF-Bewegung. Federung und Cockpit-Pendel (max. ±1,9 m, leicht unterdämpft) reagieren auf Bodenwellen. Boostdruck baut schneller auf (7,6/s) als ab (5,6/s).
- **Manöver:** progressiver Slide (`slideK`, Exit-Schub bis +7 m/s) · Anheben `↓` (+1,6 m, +13–24 % Sprungweite) · Neigen `↑` (−0,45 m, +Haftung, schnelle Landung) · 90°-Rolle `←`/`→` (Breite bis 22 %, mitgedrehte Achsen, **+45 %** Lenkwirkung über `↑`/`↓`).
- **Untergründe deutlich spürbar:** von voller Haftung (Deck/Fels) bis −55 % mit Nachrutschen (Eis) und −14 % Tempo (frischer Pulverschnee; im Graben −1 %). Zahlen in [README.md](README.md).
- **Schwerelosigkeit:** Gummiband-Feder zur Röhrenachse (70 % Radius seitlich/oben, unten festes Deck), Nase folgt der Röhre, 6 skulpturierte triplanare Asteroidentypen treiben entgegen (`−14 … −17 m/s` + Schub, 36 m Portal-Fade) samt Kleinstasteroiden (`zgDebris`).
- **Kameras (7):** Verfolger (12 m + Tempo, 4,1 m hoch, rollt nur 20 % der Pod-Rolle mit, bleibt auch beim Ausfahren im Tunnelgewölbe), Verfolger (fern), Cockpit, Motorhaube, TV-Kamera, Kino-Orbit, **Rückansicht** (auch per Halten auf `V`/`B`/`R3`, mit Boden-/Gewölbe-/Wand-Clamp und gedrehter Schattenbox).

## 5. Strecken & Bauwerke

Leitidee: **Der Boden erzählt den Planeten; Technik leuchtet schmal und bewegt sich.**

- **Rhythmus & Umriss:** Jede der 17 Strecken hat einen eigenen, verschlungenen Umriss (keine Bild-Figuren), 1–4 Selbstkreuzungen (Hohlkasten-Viadukte über freier Bahn oder Unterführungstunnel), 2–3 Nebenstrecken, überhöhte Kurven (bis ~21°; alles unter dem Deck folgt der Überhöhung), zwei weite offene Flächen (Seen oder Plateaus) und Wechsel zwischen Enge und Weite.
- **Naturboden & Grenzen:** Keine Leitplanken und keine harte Kante auf Naturboden – Reihen einzelner Felsen mit atmenden Buchten, weich auslaufende Schultern, 30-m-Übergänge, Verwehungen. Tieferes Fahrbahnrelief (`[−0,245, +0,155] m`) und 4 PBR-texturierte, kollisionsfreie Schutt-Silhouetten (Platte, Geröllstein, 4er-Gruppe, schattenwerfende Felsplatte; auch in natürlichen Höhlen).
- **Tunnel & Höhlen:** Superellipse-Gewölbe (Standard 27 m / Eis 30 m, Unterführung 26 / 28 m, oben befahrbar). Höhlen sind durchgehende Kammern (bis 45 m, ohne offene Lichtschächte) mit vereinten Gabelungen; auf Oovo IV als Bergwerk (Stahlbögen, Natriumlampen, außen Fels-Halde). Aquilaris: Unterwassertunnel 26 m, Seeröhren 21 m, Tiefseeröhre mit 38-m-Glaskuppel (+22 % Breite). Alle Tunnel/Höhlen tragen weichen, weltgefärbten, am Portal stetig auslaufenden Innennebel.
- **Leitsystem & Set-Pieces:** gelbe Kurvenleittafeln (6 laufende Pfeile), kühlblaue Geradeaus-Tafeln auf Seen/Plateaus, violette Pfeiltafeln + Flutlicht an Nebenstrecken, Licht-Leitstreifen (0,5 m, laufender Puls), Schwebe-Baken, Energieleitungen, kleine Mast-Holotafeln (`scifi.ts`) und große schwebende dunkle Werbetafeln (`25 × 14 m`, `flyers.ts`). 6 Set-Pieces: `rotor`, `gate` (3-spurige Panzerschleuse), `arch`, `icefall`, `boulder`, `bridge`. Trümmer sind deckend, kantig und schrumpfen beim Verschwinden.

### Welt-Atmosphäre (`ambience.ts` & `prison.ts`)

| Welt | Lager / Anlage | Streckenrand-Motiv & Licht (keine echten Lichter, ≤ 2,1) |
|---|---|---|
| Tatooine / Tafelberge | Rennlager (Rundzelte, Sonnensegel, Feuerschale), Ausgucke | Wimpelmasten (Segeltuch/Ocker/Rost/Indigo), warme Lichterketten |
| Ando Prime | Rennlager (Schneekuppeln mit warmem Türlicht), Ausgucke | gestreifte Schneestangen mit Lauflicht (bernstein L / seegrün R); Polarlicht nachts |
| Vulkanwelt | Vulkanwache jenseits des Lavagrabens (Schutzbunker, Gold-Hitzeschilde) | kalte Lichterketten, Glutkegel (7–28 m) mit Glutadern & Lavafontäne |
| Dschungelmond | Pfahldörfer (Pfahlhütten auf Stelzen, Einbaum), Ausgucke | Leuchtpilz-Büschel (jade/violett) mit aufsteigenden Leuchtsporen |
| Aquilaris | Küstenwache-Posten (Sonnensegel, Seezeichen, Boot; keine Ausgucke) | Leuchtbaken im Fahrwasser (rot/Tonne L, grün/Kegel R, Doppelblitz) |
| Kristallschluchten | Schürferlager (Bohrturm, Wohnkapseln, Kristallkisten), Ausgucke | gefasste Wegkristalle (violett/eisblau, Lichtwelle gegen das Rennen, Limette als Akzent) |
| Malastare | Pumpstationen (Fackelturm orange, Kugeltanks, Ventilkreuze) | blaue Gasfackeln; blaue Irrlichter auf Sumpf- und Methanseebecken; keine Palmen |
| Oovo IV | Gefängnisblöcke 07 (432 m) & 12 (264 m) mit triplanarer Beplankung | Wachtürme mit verfolgenden Suchscheinwerfern, Stationen, Wracks, 3D-Ringplanet |

## 6. Landschaft & Leben

- **Silhouette vor Textur:** kantige, nach Texturhöhe versetzte Felsbrocken, geschichtete Hoodoos und Tafelberge, HQ-Urwaldriesen mit gestaffelten Blattbüscheln/Wedeln (keine Kugel-Blobs), HQ-Schneekiefern, gerippte Saguaros mit Dornen, facettierte Eis-/Kristall-Cluster.
- **Gelände-Schichten:** Basisboden, Kies/Wadi (`aSplat.x`), flache Becken (`aSplat.y`), Kämme/Ufer (`aSplat.z`), Fels nach steilster Nachbarfläche (`aSplat.w`), weltspezifische Detail-Normalmaps (Mittel-/Nahbereich) und ziehende Wolkenschatten.
- **Leben & Verkehr:** fliehende Bantha-Herden, auffliegende Vogelschwärme, Langhals-Riesen, Sandkriecher, Gleiter, Lastkähne; gestaffelte feste Flugstraßen (Frachter, Wolkenwagen, Transporter, Zuschauer-Logen, Holo-Werbetafeln; bis 42 Objekte an Knoten, keine Segelbarken).

## 7. Umwelt, Grafik & Effekte

- **HDRIs & Materialien:** eigene lineare `HalfFloatType`-HDRIs für alle 9 Themes + beide Showroom-Bühnen (scharf in PMREM). 16 PBR-Fotosets liefern Struktur, die Weltpalette die Farbe. Tieferes POM mit weichem Sonnen-Selbstschatten, Höhlen-Triplanar-Parallax, Cavity-AO, Specular-AA; gedrehte Zweit-Maßstäbe nur auf Naturflächen.
- **Dynamische Oberflächen:** 3D-Sand-/Mondstaub-Furchen + Sandschleier/Schneefegen, zweistufiges Wasser-Wellenfeld (8 dispersive Bänder, Bugwellen, Schaum, Regenringe), aufreißende/abkühlende Lavaschollen (feste Kruste = Basalt mit Glutrissen, flüssige Lava = fließendes Foto-Set), 1–3 m 3D-Pulverschnee.
- **Wetter & Nacht:** zweischichtige Wolken (von unten beleuchtet), C¹-stetiger Höhennebel, feiner Sternenatlas, fraktale Blitze (erhellen Himmel/Umgebung, nie Vollbild-Weiß). Schlechtes Wetter bei Nacht ändert die Stimmung, nicht die Lesbarkeit (Helligkeits-Untergrenzen). Malastare ist ~30 % düsterer mit giftgrünem, brennbarem Methanregen.
- **PostFX:** 6-Paar-Multiskalen-AO (Fade 38–135 m, 0 MRT), Half-Res-Bloom (`threshold = 2,1`), flackerfreie volumetrische Sonnenstrahlen (18/24 Schritte, `SHAFT_MAX = 0,24`, ohne Mipmap-Mittelwert), 14-Tap-God-Rays, dezentes filmisches Grading (0 Grain), SSR + gefilterter Seespiegel (auf Eis weicher), sanftes Hitzeflimmern (`HEAT_HAZE_AMP = 0,00125`, 10 projizierte Segmente).
- **Linsentropfen:** kristallklare, brechende Tropfen mit dünnem TIR-Meniskus, Glanzpunkt und Kaustik (kein milchiger Schleier); im Tunnel entstehen keine neuen Tropfen, vorhandene haften und blasen über ~10–22 s ab (trockene Gischt ~4–6 s).
- **Staubfahnen & Partikel:** sonnenschattierte Schwaden (nie heller als ihre Eigenfarbe), feine Körner/Tropfen, dünner Schleier, weiche Tiefenkanten ab „Hoch", Funken als kurze Striche. Bodenfarbe je Untergrund (Gischt über Seen, Glut über Lava, feiner wirbelnder Mondstaub auf Oovo IV, keine Fahne auf Eis/Deck/Kristall).
- **Lichtquellen:** Sonne/Mond + Hemisphäre, ein lenkender `SpotLight`-Scheinwerfer je Spieler (nur bei Rennen mit Dunkelphase / `build.lights`; in reinen Tagestunneln leuchten nur die instanzierten Optiken und Lichtkegel) und zwei geteilte `RaceLights`-Spots (wechseln zwischen Düsen und Tunnellampen).

## 8. Audio

- **Schichten statt Lautstärke:** 23 eigene Stereo-Doppelturbinen-Profile (Lenk-Differenz, Verbrennungspuls, asymmetrische Sättigung, Schadens-Stottern), Sub-Bass, Whine, Düsenrauschen, Energiebrücke, Nachbrenner (Zündung/Ablass/Überhitzung/Boost-Ausfall), Luftbremse, Reparatur, 25 Untergründe, Cockpit- und Zero-G-Filter.
- **Raum, Welt & Signale:** Stereo-Faltungshall + Ping-Pong-Echo, 22-Hz-DC-Filter, Master-Kompressor, Soft-Limiter. 9 Biom-Klangbetten (inkl. Oovo-IV-Reaktordröhnen, stärker in Block 07/12, und fernem Zwei-Puls-Alarm), Gefahren/Tiere, Stereo-Doppler-Gegner + Vorbeiflug, Methanregen-Zischen, rollender Stereo-Donner, Boost-Alarm (2,6 → 12 Hz, 620 → 1157 Hz), geschichtete Treffer/Abrisse/Explosionen, Countdown-Hörner, Runden- und Ziel-Fanfaren.
- **Splitscreen:** jede Ansicht spielt den eigenen Pod; Welt, Wetter, Gegner, Countdown und Donner kommen nur aus Ansicht 1.
