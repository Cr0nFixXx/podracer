# STATE.md
Part of the Skill: arena-wa-state

**Verlauf bis Sitzung 39:** [Archiv](docs/verlauf/archiv/2026-12-28-state-sitzungen-1-39.md) mit allen Prüfläufen, Dateien und Commits. Hier steht nur, was für die laufende Arbeit zählt.

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `Claude_proto` at `84508b66b61d7de0e613df77f262a3f314a51464`

**Session Branch:** `arena-dev-Part2-A_CLAUDE_9D`

**Last Successful Commit:** `dc299bece46e8bbe031049275ea100a3b2dd9a1e`

**Remote:** `origin`

**Pull Request:** Keiner. Nur der Sitzungsbranch ist für Pushes freigegeben, kein Merge.

## TASK DESCRIPTION

**Session Number:** 75

**Goal:** Grafik, Strecken, Pods und HUD in 103 Schritten auf das Niveau des Demo-Racers heben.

**Scope and exclusions:** Teil 1 ist abgenommen. Teil 2 läuft auf diesem Branch, Teil 3 machen zwei andere Agenten. Vorrang hat das Remake der Wüstenstrecken bis zum Go des Auftraggebers. IDs, Reihenfolgen und Fahrwerte bleiben. Verlauf und Breite der Wüstenstrecken dürfen sich ändern (Freigabe vom 28.12.2026). Neue Bauten, Tiere und Fahrer sind eigene Entwürfe.

**Acceptance criteria:** Jeder Schritt erfüllt die Abnahme in seiner Plandatei. Vergleichswerte der übrigen Strecken in [PLAN.PART2.md](PLAN.PART2.md) bleiben gleich.

**Required checks:** npm run check, harness:build, build:web, check:net. Dazu Bildproben auf der GPU-Sandbox. Kein Einzeldatei-Bau mehr (Issue #42, 30.12.2026).

## TODO PROGRESS LIST

1. [x] *Teil 1: Grafikengine*
   - [x] *1A: Messlatte und Vergleichswerkzeug*
   - [x] *1B: Three.js r188 und neues Render-Gerüst*
   - [x] *1C: Vorpass, Bewegungsvektoren, zeitliche Kantenglättung*
   - [x] *1D: Verdeckung, Kontaktschatten, Streulicht*
   - [x] *1E: Schatten*
   - [x] *1F: HDRI-Himmel, Umgebungslicht, Belichtung*
   - [x] *1G: Volumetrische Luft*
   - [x] *1H: Material-Kern*
   - [x] *1I: Texturen in zwei Güteklassen*
   - [x] *1J: Reflexionen*
   - [x] *1K: Partikel 2.0*
   - [x] *1L: Wetter 2.0*
   - [x] *1M: Kamera, Wackeln, Bewegungsunschärfe*
   - [x] *1N: Farbe und Ausgabe*
   - [x] *1O: Grafikeinstellungen*
   - [x] *1P: Abnahme Teil 1*
2. [ ] *Teil 2: Strecken und Welten*
   - [x] *2A: Gelände-Unterbau und Erosion*
   - [x] *2B: Felsbaukasten*
   - [x] *2C: Übergänge und Streckenrelief*
   - [x] *2D: Streu und Erzählorte*
   - [x] *2E: Fluide*
   - [x] *2F: Vegetation*
   - [x] *2G: Architekturbaukasten und Startanlagen*
   - [x] *2H: Zerstörbare Objekte*
   - [x] *2I: Spuren und Ablagerung*
   - [x] *2J: Leben*
   - [x] *2K: Tatooine: Weltsatz*
   - [x] *2KA: Boonta-Kessel*
   - [x] *2KB: Mos-Espa-Arena*
   - [x] *2KC: Dünenpass-Sprint*
   - [x] *2L: Ando Prime: Weltsatz*
   - [x] *2LA: Frostspalt-Ring*
   - [x] *2LB: Heulerschlucht-Sprint*
   - [x] *2M: Malastare: Weltsatz*
   - [x] *2MA: Malastare-100-Sprint*
   - [x] *2MB: Methan-Derby*
   - [x] *2N: Mustafar: Weltsatz*
   - [x] *2NA: Magma-Inferno*
   - [x] *2NB: Aschefall-Sprint*
   - [x] *2KR: Tatooine neu: Schluchtlandschaft, eigene Bausätze je Strecke (Go am 29.12.2026 in Issue #34)*
   - [x] *2KS: Wüste, Nachtrag 26122807: Land ohne Löcher, Berge ganz auf dem Boden*
   - [x] *2KT: Wüste, Nachtrag: Gabelungen mit drei und vier Wegen, Nebenstrecken so breit wie die Hauptstrecke*
   - [x] *2KU: Wüste, Nachtrag: Brücken in eigener Bauart je Strecke*
   - [x] *2KV: Wüste, Nachtrag: feinere Texturstufe, mehr Details an Wracks und Bauten*
   - [x] *2KW: Wüste, Nachbesserung nach Bildern: eigener Belag und Rand je Strecke, Felswände an Brückenwegen, Sporne statt Zacken, keine Splitter*
   - [x] *2KX: Wüste, Frachterwrack im Detail*
   - [x] *2KY: Wüste, eigene Wahrzeichen je Seitenschlucht, Randlampen für die Nacht*
   - [x] *2KZ: Wüste, Nachtrag 26122822: jeder Berg und jeder Bau steht ganz auf dem Boden, gemessen an der fertigen Szene*
   - [x] *2KZA: Wüste: Wandenden und glatte Quader neben der Piste*
   - [x] *2KZB: Wüste: Schottentore in eigener Bauart statt Kachelmuster quer über der Strecke*
   - [x] *2KZC: Wüste: Häuserzeilen fertig gebaut und in Hang und Piste eingebunden*
   - [x] *2KZD: Wüste, eigene Durchsicht: Schluchtwände ohne Zinnen, Vorhangfalten und schräge Lappen, Absätze folgen den Gesteinsschichten*
   - [x] *2KZE: Wüste: Boden der Arena ohne Grünstich, Sandrippel ohne Fell*
   - [x] *2KZF: Wüste: eigene Kurvenweiser je Strecke aus Blender statt moderner Pfeiltafeln*
   - [x] *2KZG: Boonta-Kessel: Wand mit gezogener Textur quer über der Strecke (Issue #35)*
   - [x] *2KZH: Wüste: weißer Schimmer vor dem Racer entfernt (Issue #33), Felswände auf zerrissene Flächen gemessen*
   - [x] *2LR: Ando Prime neu: Gletscherlandschaft statt glatter Hänge, je Strecke ein eigener Plan (Go vom 29.12.2026 in Issue #34)*
   - [x] *2LS: Ando Prime: eigene Bauteile je Strecke aus Blender*
   - [x] *2LT: Ando Prime: Gabelungen, gleichwertige Nebenstrecken, eigene Abkürzungen (beide Strecken)*
   - [x] *2LU: Ando Prime: Brücken in eigener Bauart*
   - [x] *2LV: Ando Prime: eigene Tunnel je Strecke, Belag und Ränder, Fachwerktore ersetzen*
   - [x] *2LW: Ando Prime, Issue #37: Hochgebirge statt Schluchten, Gipfel direkt hinter der Strecke, dunkler Fels, mehr Bäume*
   - [x] *2LX: Ando Prime, Issue #37: Tunnel und Höhlen neu, je Strecke anders*
   - [x] *2LY: Ando Prime, Issue #37: Bergtempel, Schreine, Wächter, Fahnen, offene Kessel mit Erzählorten*
   - [x] *2LZ: Ando Prime, Issue #37: Eisfälle am Streckenrand entfernt, altes Land im Browserspeicher (Heulerschlucht)*
   - [x] *2LZA: Ando Prime, Issue #37, Nachtrag: Pulverschnee feiner und realistischer*
   - [x] *2LZB: Ando Prime: Gletscherwände als gebrochenes Eis, keine Kabine am Seil*
   - [x] *2LZC: Ando Prime, Issue #37: Fels- und Bergtexturen scharf bis zum Gipfel*
   - [x] *2O: Baroonda: Weltsatz*
   - [x] *2OA: Dschungelfluss-Sprint*
   - [x] *2OB: Kronendach-Ring*
   - [x] *2OC: Dschungelfluss-Sprint, Issue #39: Buchten, Flug über dem Fluss, Wellen und Gischt nach Tempo, Regenwald*
   - [x] *2P: Aquilaris: Weltsatz*
   - [x] *2PA: Aquilaris-Küstenlauf*
   - [x] *2PB: Hufeisenriff-Sprint*
   - [x] *2Q: Oovo IV: Weltsatz*
   - [x] *2QA: Oovo-IV-Gefängnis*
   - [x] *2QB: Henker-Sprint*
   - [x] *2R: Ilum: Weltsatz*
   - [x] *2RA: Kristallschlucht-Sprint*
   - [x] *2RB: Prismen-Ring*
   - [x] *2MR: Malastare neu: eigener Plan und eigene Bauteile je Strecke, Gabelungen*
   - [x] *2NR: Mustafar neu: eigener Plan und eigene Bauteile je Strecke, Gabelungen*
   - [x] *2MS: Malastare-100-Sprint: Stahlbelag ohne Fliesenmuster*
   - [x] *2QC: Oovo IV, beide Strecken: Fahrbahn im Schatten lesbar*
   - [x] *2MT: Malastare, beide Strecken: vier Erzählorte aus Blender auf leerem Land*
   - [x] *2RC: Ilum, beide Strecken: vier Erzählorte aus Blender auf leerem Land*
   - [x] *2QD: Oovo IV, beide Strecken: vier Erzählorte aus Blender auf leerem Land*
   - [x] *2NS: Mustafar, beide Strecken: vier Erzählorte aus Blender auf eigenen Sockeln*
   - [x] *2PC: Aquilaris, beide Strecken: vier Erzählorte aus Blender an Ufer und Wasser*
   - [x] *2KZI: Wüste, alle drei Strecken: sechs Erzählorte aus Blender*
   - [x] *2LZD: Ando Prime, beide Strecken: vier Erzählorte aus Blender*
   - [x] *2OE: Baroonda, beide Strecken: vier Erzählorte aus Blender*
   - [x] *2OF: neue Orte auf Ando Prime und Baroonda mit mehr Technik (Rückmeldung in Issue #48: Holzhäuser passen nicht)*
   - [x] *2LZE: Ando Prime ohne Holz: Stollen, Galerien, Förderturm, Harfe, Schutzstation, Brückenträger aus Stahl, Horn und Druckhülle (Rückmeldung in Issue #48)*
   - [x] *2OG: Dschungelfluss-Sprint und Kronendach-Ring: Fahrbahn bei Nacht lesbar*
   - [x] *2NT: Aschefall-Sprint: Aschehauben statt Giebeldächer, Glasbogen mit echter Geometrie, Bandwerk ohne Schachbrett*
   - [x] *2PD: Aquilaris: Tunnel in einem Riffrücken statt im Stahlkasten*
   - [x] *2MU: Malastare-100-Sprint: Tor und Haube ohne Flickenteppich*
   - [x] *2NU: Magma-Inferno: Hochbahn und Galerie ohne Stoß und ohne Wandkontakt an der Gabelung*
   - [x] *2MV: Malastare, beide Strecken: je eine Gabelung mit drei Wegen, drei neue Hochbahnen mit eigenem Gesicht*
   - [x] *2NV: Magma-Inferno: Weitsprung über 114 m und Abwurf auf der langen Geraden unter der Hochbahn*
   - [x] *2NW: Wandenden auf zehn Strecken: Felsreihen statt glatter Keile mit gezogener Textur*
   - [x] *2MW: Malastare: Rinnenwand und Rinnenberg neu geformt, keine Falten und keine Kastentreppe mehr*
   - [x] *2NX: Basaltklamm: Säulenreihen in den langen Wänden von Magma-Inferno und Aschefall-Sprint*
   - [x] *2LZF: Heulerschlucht: Weitsprung über 118 m ohne verlorenen Tunnel oder Nebenweg*
   - [x] *2QE: Henker-Sprint: Lampenschein in der Grube, Lichtflecken auf Malastare sichtbar*
   - [x] *2QF: Oovo-IV-Gefängnis: zwei Drittel der Runde führen durch die Station (Rückmeldung in Issue #60, „weiter“ am 02.01.2027 in Issue #67)*
   - [x] *2NZA: Mustafar: Kühlstollen aus Basaltplatten, Vulkane mit abgerutschter Flanke und Nebenschlot*
   - [x] *2QH: Oovo-IV-Gefängnis: Zellenschlucht statt Gitterröhren, Gittergalerien statt Gewölbegängen („weiter“ am 02.01.2027 in Issue #67)*
   - [x] *2QG: Oovo-IV-Gefängnis: Hallen dunkel und nach oben offen, Zellenschächte statt Gewölbe („weiter“ am 02.01.2027 in Issue #67)*
   - [x] *2RD: Prismen-Ring: Quarzsäulen mit Fugen, Bruchköpfen und Schnee statt glatter Prismen*
   - [x] *2LZG: Ando Prime und Ilum: Eis aus gefalteten Lagen und Klüften statt weicher Wolken, Eisrelief auf den Gletscherwänden*
   - [x] *2MX: Methan-Derby: vier große Orte an 36 Stellen für die leeren Abschnitte, Schlammwände ohne Kästen*
   - [x] *2PE: Hufeisenriff-Sprint: Riffsteg bringt 2,3 statt 1,8 s*
   - [x] *2PF: Aquilaris, beide Strecken: fünf große Orte aus Blender an 32 Stellen für die leeren Abschnitte, freie Sicht davor*
   - [x] *2PG: Aquilaris: eigene Hindernistore je Strecke, Riffwand und Riffbogen aus gebankten Lagen statt glatter Blöcke*
   - [x] *2PH: Aquilaris: Schluchtwände in Gesteinsbänken statt glatter Flächen*
   - [x] *2NZB: Mustafar: düster und bedrohlich – Rauchdecke, Aschesäulen, Blitze, dunkler Tuff (Rückmeldung vom 02.01.2027 in Issue #43)*
   - [ ] *2PJ: Küstenlauf: Druckwerke statt Muschelhäuser, düstere See (Issue #71)*
   - [ ] *2PK: Hufeisenriff: der gefallene Ring statt bunter Korallen (Issue #71)*
   - [ ] *2SB: eigene Ränge statt der alten Kastentribüne an elf Strecken (Issue #71)*
   - [ ] *2OK: Baroonda: gewachsene Technik statt Hütten und Spitzdächern (Issue #71)*
   - [ ] *2SC: Sprungschluchten im Gelände verankert, weiter und tiefer (Issue #71)*
   - [x] *2NY: Halbe und schwebende Berge auf allen 17 Strecken gesucht (Issues #33, #48): Vulkane mit Fuß im Gelände, Brücken, Wachturm, Fahrbahn und Steilwände beidseitig*
   - [x] *2OD: Dschungelfluss-Sprint, Issue #39 (30.12.2026, 21:01): Land, Buchten und Fluss neben der Strecke frei befliegbar, keine unsichtbaren Grenzen (geht vor)*
   - [x] *2OH: Dschungelfluss-Sprint, Issue #39 (01.01.2027, 03:16): an den Begrenzungen wirklich aufprallen, keine gesperrten Stellen mehr, Häuschen, Masten und Fahnen zerbrechen (geht vor)*
   - [x] *2OI: Waldstrecken aus der Nähe: Holz, Kalkstein, Moos und Pilze mit eigenen Stoffen statt Blech und Putz, Leuchtpilze, Stufenruine und Treibholz neu*
   - [x] *2NZ: Gabelungen auf Naturboden haben eine Unterseite, Heulhorn mit Innenwand, offene Schalen beidseitig (Reste aus 2NY, Issues #33, #48)*
   - [x] *2OJ: Quellturm, Wurzeltor und Quellwächter aus gebrochenen Steinen und gefurchten Wurzeln, Silhouette und Durchfahrt unverändert (Sitzung 67)*
   - [x] *2SA: Eigene Startanlage für Heulerschlucht-Sprint, Kronendach-Ring, Methan-Derby und Aschefall-Sprint (heute je Planet geteilt)*
   - [x] *2S: Abnahme Teil 2 (Urteil des Auftraggebers zu Issue #39 und #43 steht aus)*
3. [ ] *Teil 3: Pods, Cockpits, Fahrer, Schaden* (zweiter Agent, Fortschritt nur in [STATE.PART3.md](STATE.PART3.md) auf dessen Branch)
4. [ ] *Teil 4: Optimierung und HUD*
   - [x] *4A: Messstand*
   - [ ] *4B: Geometrie und Sichtbarkeit*
   - [x] *4BA: Bildrate ohne sichtbare Verluste (Issue #33): je Durchgang nur zeichnen, was dort gebraucht wird, gemeinsame Puffer, kurzer Zeichenweg, ehrliche FPS-Anzeige*
   - [x] *4BB: Verdeckte Landschaft auslassen, eigene Schattenkarte für den Racer, ferne Schatten zwischenspeichern, große Netze in Abschnitten*
   - [x] *4BC: Löcher in Bergen: zerschnittene Netze behielten die alte Streifenliste*
   - [x] *4BD: gemeinsame Werte nur einmal je Durchgang auffrischen, Brückenteile und Laternen zusammenfassen, weiche Detailwechsel gemessen und verworfen*
   - [ ] *4C: Shader und Ladezeit*
   - [x] *4CA: Shadertexte schon beim Aufwärmen schreiben, gegen Ruckler in der Fahrt*
   - [x] *4CB: Ladezeit halbieren: Fels neben der Strecke im Worker, Rauschen merken, Gegner mit aufwärmen*
   - [x] *4CC: Aufwärmen in Häppchen mit ehrlichem Ladebalken, gleiche Shadertexte teilen, Texturen zusammen bestellen*
   - [x] *4CD: Neustart ohne neues Laden (41 s → 3 bis 5 s auf der Sandbox)*
   - [x] *4CE: Gelände in einem eigenen Worker*
   - [x] *4CF: Schluchtwände auf mehrere Worker verteilt, Gelände auch auf den sieben Schluchtstrecken im Worker*
   - [x] *4CG: Bausätze als eigene Dateien in Stücken bis 4 MiB statt in einem Skript von 58 MB (Ursache von Issue #57, auch in diesem Branch)*
   - [x] *4CH: Nur noch WebGPU: kein Rückfall auf WebGL2, höhere Grenzen der Karte, Hinweisseite (Issue #46, #63)*
   - [x] *4D: Speicher: ein beendetes Rennen wird losgelassen, Obergrenzen je Stufe eingehalten*
   - [x] *4E: Dynamische Auflösung: Regler auf Ziel-Bildrate mit Beweis im direkten Wechsel, TAAU unter 100 %, Standard an*
   - [ ] *4F: Splitscreen und Online*
   - [x] *4CJ: `npm run build` schreibt viele kleine Dateien nach `dist/` statt einer von 93,6 MiB, mit Prüfung der Hostgrenze (Issue #65)*
   - [x] *4CK: Seespiegel nach der Bildkette aufwärmen, kein Shader mehr während der Fahrt am Aquilaris-Küstenlauf*
   - [x] *4CI: weniger verschiedene Shader: gemessen und verworfen (57 von 459 Texten ließen sich zusammenlegen, rund 1 s von 45 s Ladezeit)*
   - [x] *4FA: Splitscreen baute in jedem Bild 130 Shader neu (Issue #62)*
   - [ ] *4G: Fahrdaten*
   - [ ] *4H: Rennen und Strecke*
   - [ ] *4I: Modi, Cockpit, Zugänglichkeit*
   - [ ] *4J: Grafikmenü und Benchmark*
   - [ ] *4K: Endabnahme*


## Regeln (Nachträge):**

- Nutze zur Modellierung immer Blender (auf den externen Render Sandboxes).
- Bildproben und Prüfungen nur noch auf den beiden externen Render Sandboxes. Zugang steht im Chat, nie im Projekt.
- Für Agent 9D entfällt die Rücksprache mit den Agenten von Teil 3. Nur die Strecken weiterentwickeln wie vorgesehen.

*Avoid:*
- low-poly or blocky geometry
- simplistic procedural-looking assets
- stretched textures
- repetitive assets
- flat lighting
- cartoon-like materials
- clean or stylised props
- random clutter placement
- oversized or undersized objects
- generic non-futuristic Star Wars architectures/assets
- empty spaces with no storytelling
- “good enough” first-pass quality


## DETAILS

### CURRENT PART/STEP

**Step:** 2PJ

**Status:** `PENDING_CHECKS`

**Auftrag:** Issue #71 vom 02.01.2027 (Auftraggeber): Bauten technischer, weniger menschlich, große Strukturen statt vieler Kleinteile. Aquilaris zu kitschig und hell, Baroonda mit Holzhütten und Spitzdächern, alte Low-Poly-Tribünen, Sprungschluchten wie ausgehoben.

**2PJ, 2PK:** Sitzung 75 (Agent 9D). Alle Muschelhäuser, Segel, Korallen und Lichterketten auf Aquilaris sind weg. Küstenlauf: die Druckwerke, Maschinen eines Volks der Tiefsee (`tools/blender/druckwerk.py`, 15 Teile). Hufeisenriff: ein abgestürzter Ring aus der Umlaufbahn (`tools/blender/ringwrack.py`, 16 Teile). Dazu geschlossene Wolkendecke, schwarzer Sand, dunkles Wasser, Panzerplatten statt Planken, Kastenträger statt Bogenviadukt. Alles eigene Entwürfe. Verlauf, Breite und Kollision unverändert.

**2SB:** Sitzung 75. Die Tribüne aus Kästen an elf Strecken ist durch neun eigene Ränge ersetzt (`tools/blender/raenge.py`), die Sitzplätze sind dieselben.

**4CK:** Sitzung 74 (Agent 9D). Am Küstenlauf stand ein Bild 0,7 s, weil der See 22 Shader eines gespiegelten Pods erst beim ersten Überflug baute. Der Spiegel wird jetzt nach der Bildkette aufgewärmt, 22 → 0. [Bericht](docs/verlauf/2027-01-02-ruckler-kuestenlauf.md)

**2NZB:** Sitzung 74 (Agent 9D). Der Auftraggeber schreibt am 02.01. um 04:56 in #43: „Mustafar muss eine viel mehr düstere und bedrohliche atmosphäre kriegen“. Sitzung 73 hatte den Kommentar übersehen. Statt des Abendhimmels hängt jetzt eine Decke aus Rauch über beiden Strecken (`smokeDeck.ts`), aus den Kratern steigen Aschesäulen mit Glut in den Falten, Blitzen und Glutbrocken (`eruptions.ts`), fünf weitere stehen hinter dem Horizont. Licht je Tageszeit in `UNDER_SMOKE`, Dunst dunkler, Tuff und Höhlen am Aschefall-Sprint abgedunkelt. Verlauf, Kollision, Haftung und Triebwerkshitze sind unverändert. Offen: Splitscreen, ganze Runde. [Bericht](docs/verlauf/2027-01-02-mustafar-duester.md)

**2PH:** Sitzung 73 (Agent 9D). Die Schluchtwände beider Aquilaris-Strecken waren glatt geschwollene Flächen und sahen neben Wasserfällen wie Kissen aus. Jetzt liegen sie in Bänken von rund zwei Metern mit Klüften (`reefWall.ts`), die Wand hat 47 statt 23 Reihen. Sie weicht nur von der Bahn zurück, auf Flughöhe um weniger als 0,9 m. Kollision unverändert. Bildzeit in Einzelläufen 0 bis 3 ms mehr.

**2PF, 2PG:** Sitzung 73 (Agent 9D). Auf einem Zehntel beider Aquilaris-Strecken ragte voraus nichts über die Bahn. Neu sind Flutorgel (6), Hebewiege (7) und Rippenwerft (4) am Küstenlauf, Lichtreuse (8) und Atemschwämme (7) am Hufeisenriff, eigene Entwürfe aus Blender. Vor jedem bleibt die Strecke 60 bis 190 m frei von Klippen (`open` im Plan). Das flache Plattentor ist je Strecke durch ein eigenes ersetzt (`tideGate.ts`), Maße und Takt sind gleich. Riffwand und Riffbogen sind rundum gebankt, der Ton folgt den Lagen. Bildzeit im Wechsel mit und ohne die neuen Orte: höchstens rund 1 ms. Offen: Sturm, Splitscreen, ganze Runde auf Aquilaris. [Bericht](docs/verlauf/2027-01-02-aquilaris-grosse-orte.md)

**2QH, Nachtrag:** Die ganze Runde auf `oovo` ist belegt (113,3 s, keine Meldung). Der Testlauf rechnet je Bild 1/60 s, drei Zeitlimits lagen unter der echten Dauer. `runde.mjs` leitet sein Limit jetzt aus der Fahrzeit ab.

**2NZA:** Sitzung 72 (Agent 9D). Kühlstollen am Aschefall-Sprint mit Basaltplatten statt Alufolien-Reif, Vulkane mit abgerutschter Flanke, Nebenschlot, schiefem Rand und Schultern. Der Testläufer wartet jetzt auf asynchrone Tests: Vier Tests waren bisher nie wirklich geprüft, einer davon fand ein Kabel unter der Galeriedecke. [Bericht](docs/verlauf/2027-01-02-kuehlstollen-vulkane.md)

**2QH:** Sitzung 72 (Agent 9D). Zweiter Teil der Rückmeldung aus #67 („zu freundlich“, „zu tunnelhaft“). Die zwei Gitterröhren (2,2 km) sind Schluchten zwischen 64 m hohen Zellenblöcken, oben offen. Die vier Gänge (1,5 km) sind Galerien: eine Seite Isolationszellen, die andere Stäbe mit dem Mond dahinter, Nischen mit Fangnetz, Tore mit Fallgitter. Suchscheinwerfer, dunklerer und matterer Belag, Hallenlampen halbiert, mehr Schächte in Hafen und Umwälzwerk. Elf Bauteile aus Blender, eigene Entwürfe (`cellWard.ts`). Verlauf und Kollision unverändert. Langsamste Stelle 46,3 → 39,8 ms, Galerien 1 bis 7 ms teurer. Offen: Nacht, Sturm, Splitscreen. [Bericht](docs/verlauf/2027-01-02-zellenschlucht.md)

**2QG:** Sitzung 71 (Agent 9D). Der Auftraggeber schreibt am 01.01. um 19:36 in #67: „Das sieht noch zu freundlich aus. mehr düstere atmosphere. Die Strukturen sind zu tunnelhaft.“ Über 64 % der Hallenlänge ersetzt ein Trägerrost auf der festen Decke das Gewölbe, darüber steigt ein Schacht mit drei weiteren Zellengalerien auf. Lampen auf ein Viertel, dunkler Stahl, rote Warnlichter, einzelne Lichtkegel. Bildzeit an vier Stellen 1 bis 5 ms besser. Offen: die Gänge und Röhren zwischen den Hallen. **2RD:** Quarzsäulen des Prismen-Rings neu geformt. [Bericht](docs/verlauf/2027-01-01-station-duester.md)

**2LZG, 2MX:** Sitzung 71 (Agent 9D). Alle 17 Strecken mit je acht Blicken in Ultra angesehen, die zwei schwächsten Stellen behoben. **Eis:** Gewölbe und Gletscherwände zeigen gefaltete Lagen, Klüfte mit Tiefe, Schmutzlinien und Schmelzmulden in drei Größen statt weicher Wolken, die Wand trägt Eisrelief statt Felsrelief. Bildzeit gleich (50,8 → 50,5, 49,9 → 50,4, 53,8 → 54,0 ms). **Methan-Derby:** vier von acht Blicken waren leer. Neu sind Blasenherde (12), Schlammdom (5), Salzrippe (10) und Trockengestelle (9), eigene Entwürfe aus Blender, dazu die Schlammwände ohne Kästen. Zwei Pläne standen teils unsichtbar hinter Damm und Felsrand. Jetzt ragt jeder Ort mindestens 8 m über die Bahn, Spiel, `malorte.ts` und Test rechnen mit `footOf`. Bildzeit höchstens 1,8 ms mehr. [Bericht](docs/verlauf/2027-01-01-eis-und-gasstecher.md)

**2QF:** Sitzung 70 (Agent 9D). Der Auftraggeber schreibt am 01.01. in #60 zur Fassung von 9E: Ein Großteil der Strecke soll durch die Gefängnisstation laufen. In dieser Fassung lag nur rund ein Viertel der Runde unter Dach, vier Stollen und die Höhle waren in Fels geschnitten. Jetzt 66,9 %: 27 Hallen in vier Arten (`stationHalls.ts`), die vier Stollen sind Gänge der Station, Fels bleibt nur in der Erzkaverne. Elf neue Bauteile aus Blender, eigene Entwürfe. Verlauf, Breite und Fahrwerte sind unverändert, in den Hallen liegt Deck statt Staub. [Bericht](docs/verlauf/2027-01-01-station-innen.md)

**4D:** Sitzung 69 (Agent 9D). Nach einem Rennen blieb fast alles davon im Arbeitsspeicher: 585 MB Datenfelder nach dem Boonta-Kessel, 921 MB nach der zweiten Strecke, in Ultra bis 1,5 GB. Gehalten haben es der Testzugang `window.__podracer` und rund 15 Stellen in Three.js. Jetzt zerfällt die Szene nach dem Abbau (`render/letGo.ts`), Bausätze bleiben für zwei Welten, gestapelte Bodentexturen liegen nicht mehr doppelt: 214 und 362 MB, danach kein Wachstum. Der Grafikspeicher war schon vorher nach jedem Rennen frei. Ultra braucht 2,2 von 6 GB, Extrem 2,3 von 10 GB, deshalb keine komprimierten Texturen. Nebenbei behoben: falsche Tribüne in der Wüste nach einem Rennen am Riff. [Bericht](docs/verlauf/2027-01-01-speicher.md)

**4E, Nachtrag:** Sitzung 69. Der Regler vergleicht im direkten Wechsel (klein, scharf, klein, scharf, klein), jedes scharfe Fenster nur mit seinen Nachbarn, und misst weiter, bis der Unterschied größer ist als der Messfehler. Keine Größe ohne Beweis. Abnahme erfüllt, Standard an.

**4E:** Sitzung 68 (Agent 9D). Verfehlt die Karte die Ziel-Bildrate, geben Partikel, Nebelschritte und Spiegelungen nach, zuletzt die innere Auflösung bis 50 % (TAAU). Der Regler greift nur ein, wenn die Karte bremst, nicht der Prozessor. Bei 100 % bleibt TRAA. **Standard aus:** In der Gegenprobe mit bremsendem Prozessor ging er trotzdem auf 50 %. Boonta-Kessel, Ultra, 1080p: 73,8 → 56,6 ms (75 %) → 43,2 ms (50 %). [Bericht](docs/verlauf/2027-01-01-dynamische-aufloesung.md)

**2NZ:** Sitzung 68 (Agent 9D). An offenen Gabelungen fehlt die Böschung absichtlich, Naturboden hatte dort deshalb keine Unterseite. Von der tieferen Bahn sah man durch Schnee und Sand hindurch, auf der Heulerschlucht auf 8,5 % des Bildes. Neu: `roadBelly.ts`, Flanken und Bauch aus dem Fels der Strecke. Heulhorn in Blender als geschlossener Körper, zehn offene Schalen beidseitig (`OPEN_PARTS`). Sieben Strecken vorher und nachher gemessen, je 100 Ansichten: Himmel 988 → 38, fernes Land 1.401 → 230 Bildpunkte. [Bericht](docs/verlauf/2027-01-01-gabelungen.md)

**4CJ:** Sitzung 68 (Agent 9D). `npm run build` schrieb eine Seite von 93,6 MiB. Der Host des Auftraggebers lässt so große Dateien still weg (#57, #64), die Vorschau dieses Branches hätte kein Rennen gestartet. Jetzt 200 Dateien, 87,3 MiB, größte 4,0 MiB. Der Packer aus #65 bringt hier nichts, meine Bausätze sind seit 2KY eigen vorgepackt.

**2OJ:** Sitzung 67 (Agent 9D), abgenommen auf `a7b87b0`. Die drei großen Steinbauten am Dschungelfluss-Sprint bekommen Steine, die man aus der Nähe ansehen kann. Nur Geometrie in `tools/blender/baroonda.py` und `baroonda.json`, kein Spielcode. [Bericht](docs/verlauf/2027-01-01-nahblick-wald.md)

**2OI:** Sitzung 67 (Agent 9D), gleichzeitig mit Sitzung 66. Seit 2OH fliegt man auf dem Dschungelfluss-Sprint bis auf zwei Meter an alles heran. Dort trug jedes Holz Blechstöße und Nieten, Stein sah aus wie Rauputz, unter den Leuchtpilzen hing eine weiße Scheibe. **Ursache:** Gewachsenes stand im Bausatz auf Stoffart 0 (Lack). **Jetzt:** Issues lesen (#43: Urteil zu Mustafar, #39). Dann eine neue Durchsicht aller 17 Strecken nach [TODO.md](TODO.md) und die schwächsten Stellen beheben. Erst danach 4F oder 4G. Offen aus 2NZB: Splitscreen und der Aschefall-Sprint als ganze Strecke.

**2NY:** Sitzung 66 (Agent 9D). Der Auftraggeber meldet seit dem 30.12. viermal halbe, durchsichtige Berge (#33, #48). Bisher gab es dazu nur 68 Stichproben. Neu: `tools/harness/rueckseiten.ts` fährt jede Bahn ab, drei Blicke alle 50 bis 100 m, und meldet jede Stelle, an der man durch eine einseitige Fläche den Himmel oder fernes Land sieht. 11.721 Ansichten auf 17 Strecken. **Größter Fund:** Die Vulkane auf Mustafar und Malastare waren unten offene Kegel, deren Kante über fallendem Land hoch in der Luft hing, sichtbar in 175 von 753 Ansichten auf Magma-Inferno. Neu gebaut in `volcano.ts`, der Fuß folgt dem Land. Brücken, der Wachturm auf Oovo IV, Fahrbahn und Steilwände sind beidseitig. Alle 17 Strecken nachgemessen: Bildpunkte mit Himmel hinter einer fehlenden Fläche 352.736 → 39.766, Bildzeit unverändert. Die vermuteten abgeschnittenen Wände waren ein Felsturm und eine Böschung. [Bericht](docs/verlauf/2027-01-01-halbe-berge.md)

**4CH:** Sitzung 66 (Agent 9D). Der Auftraggeber setzt ganz auf WebGPU (#46, 01.01.2027), Anleitung von Agent 9E in #63. Übernommen ist `f91edb6`: Jeder Renderer entsteht über `openRenderer` (`render/gpu.ts`), ohne WebGPU erscheint eine Hinweisseite. Dazu meine eigenen Reste: `behind.ts`, Staub und ferne Schattenkarte fragen nicht mehr nach dem Backend, die Prüfseiten ebenso. `showroom.ts` und `PodPreview.tsx` gehören Teil 3 und bleiben.

**4FA:** Der Fehler aus #62 steckte auch hier: 2.450 ms je Bild im Splitscreen (Hoch, 720p, Boonta-Kessel, Radeon Pro VII). Beide Ansichten teilten sich die Ablage von Three.js und verwarfen sich gegenseitig die Shader. Mit der Korrektur aus `2864ee3` sind es 61 ms, das Bild ist gleich.

**4CG:** Sitzung 65 (Agent 9D). Der Web-Bau hatte eine Skriptdatei von 57,9 MB, daran scheitern Webhosts (Issue #57, #58). Jeder Bausatz ist jetzt eine eigene Datei in Stücken bis 4 MiB und lädt erst mit seiner Welt. Die zwei Dateien dazu sind dieselben wie in den anderen Branches.

**2OH:** Sitzung 65 (Agent 9D). Rückmeldung vom 01.01.2027 in #39: „nicht gut umgesetzt“, man soll an den Begrenzungen crashen können, einige Stellen sind weiter gesperrt, Häuschen und Fahnen sollen kaputtgehen. **Ursachen:** `guide` drehte den Racer vor jeder Grenze weg, darüber lag ein unsichtbares Feld. Steinbelag galt pauschal als geschlossen (11 % der Strecke, daneben im Mittel 70 m flaches Land), die Messung endete bei 92 m. **Jetzt:** `landEdge.ts` lässt den Racer an der Grenzlinie mit ihrer wirklichen Richtung aufprallen, ohne Lenkhilfe. Offen sind 58 statt 43 % der Ränder, im Mittel 41 statt 16 m. Wo nichts steht, stehen Felsen (`looseEnds`). 700 Häuser, Lichtmasten, Laternen, Boote, Stege und Räder zerfallen in ihre eigenen Bretter (`breakage/kitBreak.ts`), 200 Wegfahnen kippen und zerreißen. Türme und Ruinen sind feste Körper, man fliegt bis an die Mauer.

**2PE:** Sitzung 64 (Agent 9D). Der Riffsteg war der einzige Nebenweg unter dem Entwurfsziel von 2 s. Gestrafft: 1.331 → 1.302 m, 1,8 → 2,3 s, alle übrigen Wege unverändert. 38 gezielte Modultests grün.

**2NX:** Sitzung 64 (Agent 9D). Die Basaltklamm von Magma-Inferno war zwei weiche Hänge. Jetzt 173 Säulenreihen dort und 159 am Aschefall-Sprint, je 13 bis 28 m breit, in eigenen Nischen der Wand (`wallSpurs` in `wallEnds.ts`). Bildzeit in der Klamm 32,6 → 34,2 ms (Ultra, 1080p, Radeon Pro VII). [Bericht](docs/verlauf/2027-01-01-basaltklamm.md)

**2LZF:** Neues Werkzeug `tools/ci/spruenge.ts` baut jede Stelle der Runde und nennt, was ein Sprung verdrängt. Heulerschlucht: Weitsprung bei 62,4 %, alle Tunnel und Nebenwege bleiben. Lücke 118 m, weil die Strecke dahinter abfällt. Ein Abwurf fehlt weiter.

**2QE:** Die Fahrbahn in der Grube des Henker-Sprints war schwarz. Ursache beim Beheben gefunden: Lichtflecken (`pools`) zeigten mit der Rückseite nach oben und wurden nie gezeichnet, auch nicht auf Malastare und im Methan-Derby, wo sie seit 2MA gebaut sind. Helligkeit der Fahrbahn 15,7 → 25,7 und 19,1 → 48,9.

**2NW:** Sitzung 64 (Agent 9D). Rundfahrt über alle 17 Strecken (68 Blicke, Ultra): keine Löcher, nichts schwebt. Auffälligster Mangel: Jede Felswand außerhalb der Schluchtstrecken endete als glatter Keil mit in die Länge gezogener Textur, 142 Stellen auf zehn Strecken, auch an jeder Gabelung. Das war auch die „Felsnase“ aus `TODO.md`. Jetzt bricht die Wand dort in eine Felsreihe auf, die mit der Wandhöhe wächst (`wallEnds.ts`), mit zweiter Reihe dahinter und Geröll vor der Spitze. Das Gestein ist das der jeweiligen Welt, neue Zeichenaufrufe nur für die Turmformen. [Bericht](docs/verlauf/2027-01-01-wandenden.md)

**2MW:** Die Rinnenwand sah aus wie ein Vorhang und hatte am Fuß eine Treppe aus Kästen, der Rinnenberg war ein gleichmäßiger Kegel. Beide neu in Blender (`rinnen` und `bank` in `malastare.py`): V-Rinnen, harte Bänke, Schuttfächer, gebrochener Kamm. Rinnenwand 95.972 → 76.600 Dreiecke.

**2NV:** Sitzung 63 (Agent 9D). Offener Punkt aus dem Schluchtenauftrag (`TODO.md`). Magma-Inferno: Weitsprung bei 69 % der Runde, 310 m hinter der Lücke ein Abwurf. Alle vier Nebenwege und alle Tunnel bleiben. Der Weitsprung in der Heulerschlucht ist zurückgenommen: Pflichtlauf auf `3e1c925` rot, er halbierte das Pulverschneefeld. [Bericht](docs/verlauf/2026-12-31-weitspruenge.md)

**2MV:** Sitzung 63 (Agent 9D). Erster Pflichtlauf auf `9736ba0` rot: Der Test `tunnels: a long tunnel with a wanted place` baut zur Probe einen Tunnel auf freie Bahn, die neue Gabelung am Methan-Derby belegt das letzte freie Stück. Der Test baut jetzt mit den ersten drei Nebenwegen, die Prüfung selbst ist gleich. Der Auftraggeber wünscht Gabelungen mit drei und mehr gleichwertigen Wegen, Malastare hatte als einzige Welt keine. Zwei frühere Suchläufe fanden nichts, weil `gabeln.ts` bei jedem Versuch auch die vorhandenen Nebenwege nach strengeren Regeln prüfte und deshalb jeden Weg verwarf. Behoben, dazu `bei`, `nah`, `wild`, `je`, `ziel`, `hug`, `plus` und die Liste der Ausschlussgründe. Methan-Derby: dritter Weg an der Nordklamm (Pfad 4, 3.158 statt 3.680 m, 4,3 s schneller). Malastare-100-Sprint: neue Gabelung vor dem Ziel (Pfad 4: 1,8 s, Pfad 5: 5,3 s schneller). Jede der drei Hochbahnen hat eigene Bauten aus Blender (`courses/byways.ts`): Gasblasen an Winden, Destillierkolonnen, tropfende Laugenleitung mit Sinter. Der Malastare-100 hat dadurch drei statt vier Standardtunnel.

**2NU:** Sitzung 62 (Agent 9D). An der Hochbahn von Magma-Inferno sprang der Racer beim Wechsel in die Höhe (73 m/s in einem Bild), an der Galerie berührten Gegner die Wand. Neu: `hug` in `TrackDef.alts`, die Galerie mit neuer Ausfahrt. Die Ausnahmelisten der Tests sind leer. [Bericht](docs/verlauf/2026-12-31-magma-gabelungen.md)

**4BD:** abgenommen auf `bc9e7b8`. Sitzung 62 (Agent 9D). Die drei offenen Punkte aus 4B zuerst gemessen: Weiche Detailwechsel und die 120-m-Schattenkarte lohnen sich nicht. Der Engpass ist der Prozessor. Gemeinsame Werte werden jetzt nur einmal je Durchgang aufgefrischt (`quickDraw.ts`), das spart am Dschungelfluss 7 % und am Boonta-Kessel 4 % Prozessorzeit je Bild. Brückenteile und Laternen sind zusammengefasst (`pieces.ts`). Alle 17 Strecken ohne Meldung der Karte. Ziel 1.500 Aufrufe je Bild: 13 von 17 erreicht. [Bericht](docs/verlauf/2026-12-31-zeichenweg.md)

**2PD und 2MU:** abgenommen auf `aceab35`. Sitzung 61 (Agent 9D). Rundfahrt über alle 17 Strecken (68 Blicke, Ultra): keine Löcher, nichts schwebt. Zwei Mängel gefunden und behoben: Der Tunnel des Hufeisenriff-Sprints lag in einem nackten Stahlkasten auf dem Strand, Tor und Haube des Malastare-100-Sprints sahen aus wie Flickwerk. [Bericht](docs/verlauf/2026-12-31-ohne-holz.md)

**2OG und 2NT:** Sitzung 61 (Agent 9D). Durchsicht der neuen Orte bei Nacht, im Sturm und auf WebGL2 (90 Blicke): keine Fehler an den Orten, aber zwei andere Mängel. Auf beiden Waldstrecken war die Fahrbahn bei Nacht schwarz, sie hat jetzt eigenes Fülllicht. Auf dem Aschefall-Sprint standen Häuser mit Giebeldach, ein Glasbogen aus 3,5 m langen Kanten und eine Fassade wie ein Schachbrett, alle drei sind neu. [Bericht](docs/verlauf/2026-12-31-ohne-holz.md)

**2LZE:** Sitzung 61 (Agent 9D). Auf den beiden Eisstrecken standen noch eine Blockhütte, ein Förderturm und eine Windharfe aus Balken, der Stollen war mit Baumstämmen abgestützt, Galerien und Brücken hatten Holzträger. Das widersprach der Rückmeldung in #48. Jetzt Hydraulikstempel, geschraubte Stahlbögen, Stahlfachwerk, Horn und eine Druckhülle auf Kufen, alles eigene Entwürfe in `courses/iceTech.ts`. Standorte wie zuvor, nur die Schutzstation steht 8 m weiter von der Bahn, weil die Hütte im Boxengebäude steckte.

**4BC:** Bergflanken fehlten je nach Blickrichtung, man sah den Himmel durch (Issues #33, #48). Ursache war das Zerschneiden großer Netze aus 4BB, der erste Abschnitt behielt die alte Streifenliste aus `courseView.ts`. Behoben, Test dazu. [Bericht](docs/verlauf/2026-12-31-loecher-im-berg.md)

**2OF:** Der Auftraggeber schrieb am 31.12. in #48 an Agent 9E, dass Holzhäuser nicht ins Setting passen. Deshalb Druckkapseln statt Holzfässer am Wärmebad, Metalldecks, Nähbrücke, Hilfsdüsen am Eissegler, Schwebeantrieb in der Bootswerft, Schalltrichter am Trommelstamm, Wachstumslicht im Pilzgarten.

**2LZD und 2OE:** Sitzung 60 (Agent 9D). Rundfahrt über die vier Strecken von Ando Prime und Baroonda (48 Blicke), acht neue Bauteile aus Blender an 24 freien Stellen: Wärmebad, Lawinenkeil, Segelmacherei, Eissegler, Bootswerft, Wasseruhr, Trommelstamm, Pilzgarten. Neues Werkzeug `tools/ci/plaetze.ts`, neuer Test gegen falsche Stoffnummern in allen Bausätzen. [Bericht](docs/verlauf/2026-12-31-ando-baroonda-orte.md)

**2KZI:** Sechs neue Bauteile aus Blender an 13 Stellen der drei Wüstenstrecken, bis auf den Sandzug auf eigenen Felstischen. [Bericht](docs/verlauf/2026-12-31-wueste-orte.md)

**2PC:** Vier neue Bauteile aus Blender an zwölf Orten auf Aquilaris: Schneckenhof, Bergefloß, Korallenschule, Tauchboot. [Bericht](docs/verlauf/2026-12-31-aquilaris-orte.md)

**2RC, 2QD, 2NS:** Sitzung 59 (Agent 9D). Zweite Rundfahrt über 15 Strecken (90 Blicke): keine Löcher, keine schwebenden Hänge, aber leere Stellen auf Ilum, Oovo IV und Mustafar. Dort stehen jetzt zwölf neue Bauteile aus Blender an 36 Orten, eigene Entwürfe. Auf Mustafar auf eigenen Felssockeln, weil das Land dort 12 bis 28 m unter der Bahn liegt. [Bericht](docs/verlauf/2026-12-31-ilum-oovo-mustafar-orte.md)

**2MT:** Vier neue Bauteile aus Blender, eigene Entwürfe, je dreimal auf ebenem Land neben den beiden Strecken von Malastare: Siedepfannen, Schlackekipper, Salzernter, Blasenwrack. [Bericht](docs/verlauf/2026-12-31-malastare-orte.md)

**2MS und 2QC:** Rundfahrt über alle 17 Strecken (68 Blicke aus Fahrersicht, Ultra). Keine Löcher und keine schwebenden Hänge gefunden, dafür zwei Mängel, beide behoben: Der Stahlbelag des Malastare-100-Sprints sah aus wie bunte Fliesen (`refineryGround.ts`), und auf beiden Strecken von Oovo IV war die Fahrbahn im Schatten schwarz (`data.ts`, Licht des Riesenplaneten). [Bericht](docs/verlauf/2026-12-31-stahlbelag-mondlicht.md)

**4CF:** Sitzung 58 (Agent 9D). Mehrere Worker bauen je einen Anteil der Schluchtwände (`dealWalls` und `share` in `canyon.ts`), der erste sammelt sie ein und macht Rand, Felsfuß und Bündelung (`landFirst` in `landWork.ts`). Die Helfer sprechen direkt mit ihm. Fällt einer aus, baut er dessen Anteil selbst. Zahl der Worker: ein Drittel der Kerne, höchstens vier. Ab drei Workern entsteht auch das Gelände nebenher. In Node, Ultra, drei Worker: Boonta-Kessel 26,3 → 12,0 s, Dschungelfluss 21,1 → 10,9 s, Heulerschlucht 20,7 → 10,2 s, Zahl für Zahl gleich. Im Browser (GPU-Sandbox, Ultra, alt und neu im Wechsel): Boonta-Kessel 44,3 → 41,5 s, Dschungelfluss 53,0 → 48,6 s, Frostspalt-Ring 49,5 → 44,8 s, Warten auf den Fels 0 ms. Dritter Satz Marken für den Ladebalken.

**2KZH:** Der Auftraggeber meldete an Agent 9E (Issue #33) einen weißen Schimmer vor dem Racer und offene Felsflächen. Der Schimmer ist die Luftspiegelung aus 2K, sie steckte auch hier und ist entfernt. Zerrissene Wände gibt es in dieser Fassung praktisch nicht: 0 bis 238 m² je Strecke (`tools/ci/splitter.ts`).

**4CE:** Auf den zehn Strecken ohne Felsrand baut ein Worker die Geländefelder (`groundOrder` in `landWork.ts`), Bit für Bit gleich mit der Seite. Magma-Inferno 47,1 → 39,7 s, Hufeisenriff 47,0 → 43,1 s (zusammen mit 4CC). Auf den sieben Strecken mit Felsrand bleibt alles wie zuvor: Beide Worker zugleich machten den Boonta-Kessel langsamer (55,0 statt rund 46 s), der Worker für den Fels ist dort der Engpass (21 bis 26 s). [Bericht](docs/verlauf/2026-12-31-gelaende-worker.md)

**4CD:** „Neustart“ und „Nochmal“ behalten die geladene Strecke, nur das Rennen beginnt neu (`Game.again`, `again.ts`). Boonta-Kessel 41,3 → 3,1 s. Zurückgesetzt werden Hindernisse, Bruchstücke, Geländer, Bögen, Spuren und Trümmer, alles andere läuft nach der Uhr weiter. Geänderte Grafik, Messlauf, Online und Fehler laden wie bisher neu. [Bericht](docs/verlauf/2026-12-31-neustart.md)

**4CC:** Sitzung 57 (Agent 9D), Plan 4C, Punkte 1 bis 3. Der Vorpass baut seine Shader in Häppchen (`compilePass` in `render/chain.ts`), Three.js wartet dabei nicht mehr nach jedem Shader auf ein Bild. Gleiche Shadertexte werden geteilt (`render/shareText.ts`). Alle Texturen der Welt werden zusammen bestellt. Der Ladebalken folgt der gemessenen Zeit (`loadShare.ts`), größte Abweichung 3,3 statt rund 26 %. Ladezeit auf der GPU-Sandbox: Boonta-Kessel 49,2 → 46,9 s, Dschungelfluss 57,5 → 55,1 s. [Bericht](docs/verlauf/2026-12-31-aufwaermen.md)

**2SA:** Heulerschlucht-Sprint, Kronendach-Ring, Methan-Derby und Aschefall-Sprint haben je eine eigene Startanlage (`buildings/start.ts`). [Bericht](docs/verlauf/2026-12-30-startanlagen.md)

**2OD:** Sitzung 56 (Agent 9D), Issue #39. Neben der Piste des Dschungelfluss-Sprints ist das Land an 49 Stücken frei befliegbar, bis 92 m weit, Wasser eingeschlossen. Gemessen wird am gezeichneten Land (`openLand.ts`), die Grenze steht dort, wo etwas steht. Vor dem Ende lenkt `guide` zurück. Nur Menschen fliegen in dieser Sicht, die Gegner behalten die alte Strecke, `physics.ts` ist unverändert. Große Bäume und Felsen stehen auf offenem Land nur noch in Inseln (vorher 35 Hindernisse je Kilometer, jetzt 2). [Bericht](docs/verlauf/2026-12-30-freies-land.md)

**4CB:** Sitzung 55 (Agent 9D). Das Laden lief fast nur auf dem Hauptthread. Gemessen am Boonta-Kessel: 36 s für Wände, Rand und Felsfuß, 15 s in `Math.sin` für das Rauschen, 10 s für eine einzelne Straßentextur. Jetzt baut ein Worker den Fels neben der Strecke (`landWork.ts`, `landWorker.ts`), während die Seite alles andere macht. Das Rauschen merkt sich seine Gitterpunkte (`lattice.ts`), offene Kanten und Brücken werden über Zahlenlisten gesucht (`landSeal.ts`, `terrain.ts`). Das Ergebnis ist bitgleich mit vorher. **Ohne Worker** (alter Browser, Einzeldatei) rechnet die Seite wie bisher selbst.

Sitzung 54 (Agent 9D). Zu #39, #43 und #45 liegt noch kein Urteil vor, #46 (WebGL2) ist beantwortet, dort wird auf ein „Go“ gewartet. Plan 4B, Punkte 1 und 3.

**Befund:** Hinter Wänden wurde mitgezeichnet: 247 von 458 Aufrufen am Boonta-Kessel, 318 von 592 am Dschungelfluss. Am Fluss kosteten allein die beiden kleinen Schattenkarten 34 von 96 ms, weil Baumkronen die 18 m breite Karte des Racers dutzendfach überdeckten. Die ferne Schattenkarte wurde jedes zweite Bild vollständig neu gezeichnet.

**Geändert:** Verdeckungsprüfung auf der Karte (`render/behind.ts`, nur WebGPU), kleine Schattenkarte nur noch mit dem eigenen Racer, ferne Karte bleibt 48 m lang stehen und Bewegtes kommt darüber (`render/cascades.ts`), eigene Liste für Lampen (`sight.ts`), große Netze in Abschnitten (`render/pieces.ts`).

**Ergebnis im Flug, Ultra 1080p:** Boonta-Kessel 65,0 → 62,3 ms, Dschungelfluss 88,2 → 77,8 ms. Ruckler unverändert. [Bericht](docs/verlauf/2026-12-30-verdeckung.md)

### NEXT STEP

**2OK:** Baroonda, beide Strecken: Hütten, Spitzdächer, Mühlräder und Steinfigur durch gewachsene Technik ersetzen (`tools/blender/zapfer.py`). Danach **2SC:** Sprungschluchten in das Gelände einbinden und verlängern. Dann Pflichtlauf, Bildproben, Antwort in Issue #71.

**Jetzt:** Pflichtprüfungen für 2NZB (`/root/bin/s74/gates.sh <SHA>` auf der CPU-Sandbox), danach Nachricht in Issue #43. Dann Issues lesen und die 22 Shader suchen, die am Aquilaris-Küstenlauf erst während der Fahrt entstehen (längstes Bild 0,7 s): `/root/bin/s74/runde74.sh aquilaris 125` auf der GPU-Sandbox, dazu `tools/harness/ruck.js`. Danach eine neue Durchsicht aller 17 Strecken nach [TODO.md](TODO.md). Erst danach 4F oder 4G.

0. **Issues lesen, sie gehen vor.** Offen beim Auftraggeber: #39 (freies Land neben dem Dschungelfluss-Sprint, 2OH) und #43 (elf Strecken). Bei „Go“ zu #39 die übrigen 16 Strecken öffnen, eine Welt je Schritt: `seitenland.ts <strecke> liste`, `inv.js` (was steht dort), dann `FRAGILE` und `BODY` je Bausatz.
2. **4F, Splitscreen und Online**, oder **4G, Fahrdaten im HUD** ([PLAN.PART4.md](PLAN.PART4.md)).
3. **Kleine Reste** in [TODO.md](TODO.md). „Weniger verschiedene Shader“ ist gemessen und verworfen (4CI). Von 4B sind drei Strecken über 1.500 Aufrufen je Bild offen (Kronendach-Ring, Oovo-IV-Gefängnis, Heulerschlucht), nächster Kandidat ist der Felsrand (`landRim`).
1. **Mehrere Sitzungen als 9D sind möglich.** Vor jedem Push `git fetch`, dann zusammenführen. Auf den Sandboxes eigener Klon und eigene Ports je Sitzung (`/root/s<Nummer>`, `RENDER.STATE.md`). 2OJ von Sitzung 67 ist abgenommen, `baroonda.py` ist frei.
4. **Für neue offene Strecken:** `tools/ci/seitenland.ts <strecke> liste`, eintragen, Bauten prüfen, dann `orte.js` und `staemme.js` auf der GPU-Sandbox (`/root/bin/s56`).
5. **Rest von 4C:** Die Shadertexte sind mit 7 bis 10 s der größte Rest der Ladezeit, 254 der 548 am Boonta-Kessel sind wirklich verschieden. Zeichnen im Stand kostet den Prozessor am Boonta-Kessel nur noch 13 ms je Bild (GPU-Sandbox, 720p, `cpu.sh`), der Rest der Bildzeit ist dort die Karte.

**Rückmeldungen kommen über GitHub Issues**, zu Beginn jeder Sitzung lesen, auch die Nachträge in den Kommentaren.

**Die Sandboxes erreichen `github.com` seit dem Abend des 29.12. wieder:** dort `git fetch origin arena-dev-Part2-A_CLAUDE_9D` im Klon `/root/w9d`, `gates9d.sh` holt den Commit dann von dort. Klappt das nicht, ein Git-Bundle über SSH übertragen. SSH ohne ControlMaster und mit `ServerAliveInterval` benutzen, eine geteilte Verbindung blieb am 29.12. hängen.

**Arbeitsweise auf den Render-Sandboxes:** eigener Klon `/root/w9d`, geänderte Dateien per tar übertragen und mit `git hash-object` vergleichen. Bilder: `/root/bin/w9d.sh`, Code in der fertigen Szene: `/root/bin/l9d.sh`, Tests: `/root/bin/t9d.sh`, Bildzeit: `/root/bin/kost9d.sh`. `/root/work` gehört früheren Sitzungen.

**Teil 3** läuft zweimal, als späterer A/B-Vergleich: `arena-dev-Part3-A_CLAUDE_E3` und `arena-dev-Part3-B_CLAUDE_7E`. Dort nichts ändern, Rücksprache entfällt. Vor jedem Commit prüfen, dass keine Datei von Teil 3 dabei ist (`node tools/ci/bereiche.mjs wem <Dateien>`).

#### Neue Anweisungen vom User

**Entfällt.** Siehe ab jetzt "Issues" Funktion von Github.

**Archivierter ursprünglicher Verlauf:**
```
**NEU - WICHTIG:** Die neuen Strecken wirken noch zu sehr wie gezeichnet (Besonders die strecken begrenzung durch felsen/steine - bessere dynamische übergänge oder kaschiertere begrenzungen) und haben noch zu viel ähnlichkeit untereinander und zur ursprünglichen Original Strecke. Es wirkt alles noch etwas plastisch wie gesetzt. Auch Texturen gehen noch besser. Strecken teilen sich zu viele gleiche Bausteine (nur anders texturiert) zb. Tunnel/Höhlen oder Bögen über der Strecke.
Du darfst ALLES umändern/verändern, es soll nur die grobe richtung der Route/Streckenkarte erhalten bleiben. Auch leichte Abweichungen sind erlaubt. Breiten/form und Verlauf darf grundsätzlich frei überarbeitet werden. Kein Remaster, sondern eher ein komplettes Remake der Original Strecke mit viel besserer Landschaft/Szenerie, Assets wie Tunnel, Deko und Grafikqualität. Mach dein eigenes Design/Entwurf. Achte dabei immer darauf ein futuristisches Star Wars nahes Designsetting beizubehalten! - zB. die Gondel bei "Ando Prime" passt überhaupt nicht zum setting. 
Rendere dir die komplette Strecke inklusive assets, falls hilfreich/nötig mit hilfe von Blender (headless) auf der GPU Sandbox (musst du dir selber einrichten. Inklusive checkpoint funktion, falls du unterbrochen wirst. Ähnlich der `STATE.md` methode.).
Falls nötig korrigiere und überarbeite auch noch Grafikengine-Parts aus Teil 1.
Mach erstmal nur Tatooine und ich gebe dir mein Go ob dass mein Vorstellungen entspricht.


*Nachtrag:* Auf Tatooine eine richtige Canyon Landschaft:

 **Tatooine (Wüstenplanet):**
		- Gestein, Sand
		- Trocken, Heiß
		- Canyons
		- Ödland
		- Dystopisch
		- Sanddünen, Felsplateaus
---

*Nachtrag (26122807):* auf Tatooine schweben noch viele Berge, Felsen und Hänge neben der Strecke und sind nicht richtig mit dem boden verbunden, es gibt ein paar Grafikfehler beim abfahren.
Anregungen:
- Eine noch Detailiertere Texturstufe
- Füge noch etwas mehr details hinzu, zB bei den Wracks und Bauten.
- Brücken müssen im entsprechenden, an die strecke angepassten Design sein. (Aktuell zu Asphalt/Straßen-ähnlich, passt nicht)
- Bessere Alternativ und Abkürzungs Routen:
	- Strecken sollen mehr gabelungen (3er, 4er, oder mehr) haben mit alternativ routen die an einen späteren punkt wieder zusammen führen. Alterntiv routen sollen den normalen gleichwertig über sein. (aktuell schmaler als normale routen und oft generell uninteressanter gestaltet).
	- Abkürzungen sollen individuell gestaltetwerden
Ansonsten geht es in die richtige Richtung, weiter so.

---

*Neuer Nachtrag (26122822):* Nutze immer High-Poly Renderings/Assets. Du brauchst keine dateigröße zu optimieren bzw dreiecksanzahl zu reduzieren. Performance Optimierungen sind erst in Part 4 vorgesehen.

Auf allen Tatoonine Strecken sind noch berge an den streckenseiten die nicht komplett auf dem boden stehen.
Bei "Boonta-Kessel" gibt es einen grafikfehler nach dem offenen plataue. (Textur/Geometrie quer über die strecke)
Die Häuschenreihen am streckenrand wirken nur halb fertig und sollten mehr in die szenerie integriert werden. 
```


### LAST CHANGES

#### FILES

- `tools/blender/druckwerk.py`, `ringwrack.py` (neu), `aquilaris.py` (nur noch Felsen), `src/assets/kits/aquilaris.json`, `courses/aquilaris.ts`, `forkMarks.ts`: neue Bauten beider Meeresstrecken (2PJ, 2PK).
- `src/game/environment.ts` (`UNDER_CLOUD`), `skies.ts`, `data.ts`, `surfaces.ts`, `terrainMaterial.ts`, `render/quayDeck.ts`, `tideBridges.ts`, `landmarks.ts`, `ambience.ts`, `flora/species.ts`, `world.ts`: Licht, Sand, Wasser, Fahrbahn, Brücken, keine Leuchttürme, Strandposten und Sträucher mehr (2PJ, 2PK).
- `tools/blender/raenge.py` (neu), sieben Bausätze, `buildings/start.ts`, `buildings/index.ts`: neun Ränge, Startanlagen von Aquilaris neu (2SB).
- `tools/ci/unit.ts`: Tests zu Aquilaris auf die neuen Teile umgestellt, zwei Tests zum Küstenposten entfernt.
- `src/game/Game.ts` (Aufruf von `mirror.warmup` an zwei Stellen verschoben), `tools/harness/spaet.js` (neu), Bericht, `docs/regeln/grafik.md`, `TODO.md`: 4CK.
- `src/game/render/smokeDeck.ts`, `src/game/eruptions.ts` (neu), `render/skyPhotos.ts`, `sky.ts`, `environment.ts`, `atmosphere.ts`, `weather.ts`, `world.ts`, `ashRain.ts`, `surfaces.ts`, `Game.ts` (nur Aufrufe), `src/assets/kits/mustafar.json` und `tools/blender/mustafar.py` (nur Farben), `tools/ci/unit.ts` (zwei neue Tests), Bericht, `docs/regeln/umwelt.md`, `TODO.md`, `HANDOFF.md`: 2NZB.
- `src/game/reefWall.ts` (neu), `world.ts` (ein Aufruf, Reihenzahl), `tools/ci/unit.ts` (ein neuer Test), Bericht, `docs/regeln/strecken.md`, `TODO.md`, `HANDOFF.md`: 2PH.
- `tools/blender/aquilaris.py`, `src/assets/kits/aquilaris.json` (fünf neue Teile, `riffwand`, `riffbogen`), `src/game/courses/aquilaris.ts` (Plan, `open`, `PLINTH`, `LIFT`, `FAR`), `tools/ci/unit.ts` (ein neuer Test): 2PF.
- `src/game/tideGate.ts` (neu), `setPieces.ts` (Auswahl des Tors), `desertGate.ts` und `tideBridges.ts` (nur Exporte), `tools/ci/unit.ts` (ein neuer Test): 2PG.
- `tools/harness/runde.mjs`, `docs/regeln/tests.md`: Zeitlimit aus der Fahrzeit, Stand bei Abbruch. `docs/verlauf/2027-01-02-aquilaris-grosse-orte.md` mit zwei Bögen, `docs/regeln/strecken.md`, `TODO.md`, `HANDOFF.md`.
- `src/game/render/lavaGround.ts` (`coldLining`), `volcano.ts`, `world.ts`, `tools/ci/shaderlimits.ts`: 2NZA. `tools/ci/unit.ts` (`test` wartet), `tools/blender/oovo.py`, `oovo.json` (kürzeres Kabel), `docs/regeln/tests.md`: Nachbesserung zu 2QH.
- `src/game/cellWard.ts` (neu), `stationHalls.ts` (Exporte, `LAMP`, `SHAFTS`, Gangleitungen entfernt), `world.ts` (Gänge ohne Gewölbe und Erdwall, keine Gitterröhre), `courses/oovo.ts`, `courses/aquilaris.ts` (keine Spanten dort), `render/moonDeck.ts` (Belag dunkler und matter), `tools/blender/oovo.py`, `src/assets/kits/oovo.json` (elf Teile), `tools/ci/unit.ts` (zwei neue Tests): 2QH.
- `docs/verlauf/2027-01-02-zellenschlucht.md` mit zwei Bögen, `docs/regeln/strecken.md`, `PLAN.PART2.md`, `TODO.md`, `HANDOFF.md`: 2QH.
- `src/game/stationHalls.ts` (`shaftsOf`, `shaft`, `alarms`, `beams`, `LAMP`, `hallPools`), `world.ts` (Licht der Gänge), `tools/ci/unit.ts` (ein neuer Test): 2QG. `tools/blender/ilum.py` (`saeule`, `saeulenwand`), `src/assets/kits/ilum.json`: 2RD. `docs/verlauf/2027-01-01-station-duester.md` mit drei Bögen.
- `src/game/render/glacier.ts` (`oldIce`, `glacierVault`, `coldFace`), `terrainMaterial.ts` (Relief der Eiswände): 2LZG.
- `tools/blender/malastare.py` (sechs Teile), `src/assets/kits/malastare.json`, `src/game/courses/malastare.ts` (Plan, `LIFT`, `FAR`), `courses/aquilaris.ts` (`footOf`), `tools/ci/malorte.ts` (neu), `tools/ci/unit.ts` (ein neuer Test): 2MX.
- `docs/verlauf/2027-01-01-eis-und-gasstecher.md` mit drei Bögen, `docs/regeln/strecken.md`, `TODO.md` (Rangliste der Schwachstellen), `PLAN.PART2.md`, `HANDOFF.md`: 2LZG, 2MX.
- `src/game/stationHalls.ts` (neu), `data.ts` (`halls`), `trackBuilder.ts` (Deck in Hallen, `hall`, `underRoof`), `Game.ts` (fünf Abfragen), `courses/oovo.ts`, `courses/aquilaris.ts` (`swept`), `roadBank.ts` (`bare`), `world.ts`, `render/moonDeck.ts` (`liningSkin`), `tools/blender/oovo.py`, `src/assets/kits/oovo.json` (elf Teile), `tools/ci/unit.ts` (drei neue Tests, ein angepasster): 2QF.
- `README.md`, `DESIGN.md`, `PLAN.PART2.md`, `docs/regeln/strecken.md`, `docs/verlauf/2027-01-01-station-innen.md`: 2QF.
- `src/game/render/dynRes.ts` (`compare`, `savedBy`, `scale`), `Game.ts` (Anzeige), `tools/ci/unit.ts` (ein neuer Test): 4E, Beweis im direkten Wechsel.
- `src/game/render/letGo.ts` (neu), `Game.ts` (zwei Aufrufe), `src/ui/RaceView.tsx`, `src/game/kits.ts` (`shelves`, `kitsKept`), `textures.ts` (`stackSets`), `bench.ts` (`cardMB`), `settings.ts` (`dynRes` an), `tools/harness/wechsel.mjs`, `halter.mjs` (neu), `tools/ci/unit.ts` (drei neue Tests): 4D.
- `src/game/render/dynRes.ts` (neu), `render/pipeline.ts` (TAAU, `ease`, `small`), `render/airVolume.ts` (Schrittzahl als Wert), `render/mirror.ts` (`share`), `render/chain.ts`, `settings.ts` (`dynRes`, `fpsGoal`), `Game.ts` (`govern`, `easeAll`), `src/ui/GfxPanels.tsx`, `tools/ci/unit.ts` (zwei neue Tests): 4E.
- `src/game/roadBelly.ts` (neu), `world.ts` (ein Aufruf, `open` in den Häuten), `src/game/buildings/index.ts` (`OPEN_PARTS`, `skinFor`), `courses/shared.ts`, `aquilaris.ts`, `ando.ts`, `tools/blender/ando.py` (`heulhorn`), `src/assets/kits/ando.json`, `tools/ci/unit.ts` (ein neuer Test): 2NZ.
- `tools/build.mjs`, `tools/hostLimit.mjs` (neu), `tools/ci/unit.ts` (ein neuer Test): 4CJ.
- `src/game/buildings/skin.ts` (`forestStuff`), `src/game/kits.ts` (`grainOf`), `tools/blender/baroonda.py`, `canopy.py`, `src/assets/kits/baroonda.json`, `canopy.json`, `tools/ci/unit.ts` (zwei neue Tests): 2OI.
- `src/game/volcano.ts` (neu), `landmarks.ts` (`volcano`), `world.ts` (`openSkin`, beidseitige Fahrbahn und Steilwände), `tools/ci/unit.ts` (ein neuer Test), `tools/harness/rueckseiten.ts` (neu), `game.ts` (ein Import): 2NY.
- `tools/harness/shadertexte.mjs` (neu): 4CI.
- `src/game/render/gpu.ts`, `src/ui/NoGpu.tsx`, `docs/adr/0005-nur-webgpu.md` (alle aus `f91edb6`), `Game.ts` (Aufrufe), `render/behind.ts`, `session.ts`, `settings.ts`, `src/main.tsx`, `src/ui/GfxPanels.tsx`, `screens.tsx`, `tools/harness/` (`game.ts` mit Schalter `split`, `bauten.ts`, `fauna.ts`, `flora.ts`, `spiegel.ts`, `spiegel.mjs`, `neustart.mjs`, `runde.mjs`), `tools/ci/unit.ts` (ein neuer Test): 4CH.
- `src/game/render/pipeline.ts`, `render/grade.ts` (`shared`), `Game.ts`, `tools/ci/unit.ts` (ein neuer Test): 4FA.
- `tools/kitAssets.mjs`, `src/game/kitFile.ts` (beide unverändert aus `arena-dev-Part2-B_CLAUDE_9E`), `src/game/kits.ts`, `vite.web.config.ts`: 4CG.
- `src/game/landEdge.ts`, `breakage/kitBreak.ts` (neu), `openLand.ts` (`landDrag` statt `guide`, `looseEnds`, `landMarks`, `landUnder`), `breakage/index.ts`, `breakage/shapes.ts` (`fahne`), `courses/baroonda.ts` (`FRAGILE`, `BODY`), `courses/index.ts` (`courseBlocks`), `ambience.ts`, `world.ts`, `Game.ts` (ein Aufruf), `data.ts` (`free`), `groundCover.ts` (Baumstamm), `tools/ci/seitenland.ts`, `unit.ts`: 2OH.
- `src/game/data.ts` (erster Nebenweg von `reef`): 2PE.
- `src/game/wallEnds.ts` (`wallSpurs`, `spurNiches`, `spurRocks`), `world.ts`, `waterfalls.ts` (`taken`), `tools/ci/unit.ts` (ein neuer Test, zehn statt acht Strecken): 2NX.
- `src/game/data.ts` (`ramps` und Text von `howler`), `tools/ci/spruenge.ts` (neu): 2LZF.
- `src/game/courses/oovo.ts` (`lampLight`), `render/plumes.ts` (`poolSkin` beidseitig), `world.ts` (Grubenfels heller): 2QE.
- `src/game/wallEnds.ts` (neu), `world.ts` (`addWallEnds`, Wandblech am Ende), `tools/ci/unit.ts` (zwei neue Tests): 2NW.
- `tools/blender/malastare.py` (`bank`, `rinnen`, `rinnenwand`, `rinnenberg`, `kamm` in `wand`), `src/assets/kits/malastare.json`: 2MW.
- `src/game/data.ts` (`ramps`, `drops`, Text von `magma`), `tools/ci/unit.ts` (Aufbau eines Tests), `TODO.md`, `docs/regeln/strecken.md`: 2NV.
- `src/game/courses/byways.ts` (neu), `malastare.ts`, `src/game/data.ts` (drei Nebenwege, `tunnels` und Texte von `malastare` und `methane`), `tools/blender/malastare.py` (sechs Teile), `src/assets/kits/malastare.json`, `tools/ci/gabeln.ts`, `tools/ci/unit.ts` (ein neuer Test, vier angepasst): 2MV.
- `src/game/trackBuilder.ts` (`hug`), `data.ts` (`AltDef.hug`, zwei Nebenwege von `magma`), `tools/ci/unit.ts` (Ausnahmelisten leer): 2NU.
- `src/game/render/quickDraw.ts` (`refresh`), `render/pieces.ts` (`gather`, `gatherCopies`), `world.ts` (Brücken), `courses/canopy.ts` (Laternen), `tools/harness/sprung.js` (neu), `tools/ci/unit.ts` (zwei neue Tests): 4BD.
- `src/game/world.ts` (`reefFlank`, `reef` in `buildTunnel`), `src/game/buildings/pieces.ts` (`plates`), `src/game/courses/pipeworks.ts` (`LINING`): 2PD und 2MU.
- `src/game/environment.ts` (Nacht der Welt `jungle`, `own`), `src/game/render/obsidian.ts` (`scar`, `glassArch`), `src/game/beltWorks.ts` (`tiled`), `tools/blender/mustafar.py` (`dach`), `src/assets/kits/mustafar.json` (sieben Teile, ein Stoff), `tools/ci/unit.ts` (zwei neue Tests), `docs/regeln/strecken.md`, `umwelt.md`, `docs/verlauf/2026-12-31-ohne-holz.md`: 2OG und 2NT.
- `src/game/courses/iceTech.ts` (neu), `howler.ts` (`minework`, `windingTower`, `windHarp`, `spotsOf`), `frost.ts` (`gallery`, Kloster), `src/game/buildings/pieces.ts` (Bauart der Eiswelt), `tools/ci/unit.ts` (zwei Netznamen): Stahl, Horn und Druckhülle statt Holz (2LZE).
- `src/game/trackMesh.ts` (`cut`), `render/pieces.ts`, `courseView.ts`, `tools/ci/unit.ts` (ein neuer Test): Löcher in Bergen (4BC).
- `tools/blender/ando.py`, `baroonda.py`, `canopy.py`, `src/assets/kits/ando.json`, `baroonda.json`, `canopy.json`, `src/game/courses/ando.ts` (`STORIES`, `isStory`, `storyFloor`), `baroonda.ts`, `canopy.ts`, `tools/ci/plaetze.ts` (neu), `unit.ts` (zwei neue Tests): Erzählorte auf Ando Prime und Baroonda (2LZD, 2OE).
- `tools/blender/tatooine.py`, `src/assets/kits/tatooine.json`, `src/game/courses/tatooine.ts` (`landOf`, `settleLand`), `tools/ci/unit.ts` (ein neuer Test): Erzählorte der Wüste (2KZI).
- `tools/blender/aquilaris.py`, `src/assets/kits/aquilaris.json`, `src/game/courses/aquilaris.ts`, `tools/ci/unit.ts` (ein Test erweitert): Erzählorte auf Aquilaris (2PC).
- `tools/blender/ilum.py`, `oovo.py`, `mustafar.py`, `src/assets/kits/ilum.json`, `oovo.json`, `mustafar.json`, `src/game/courses/ilum.ts`, `oovo.ts`, `mustafar.ts`, `tools/ci/eben.ts` (`tief=`), `unit.ts` (drei Tests erweitert): Erzählorte (2RC, 2QD, 2NS).
- `tools/blender/malastare.py`, `src/assets/kits/malastare.json`, `src/game/courses/malastare.ts`, `tools/ci/eben.ts` (neu): Erzählorte auf Malastare (2MT).
- `src/game/render/refineryGround.ts`, `data.ts` (Licht der Welt `oovo`): Stahlbelag und Licht im Schatten (2MS, 2QC).
- `src/game/loadShare.ts` (`BESIDE`), `canyon.ts` (`dealWalls`, `share`, `WALL_GRID`), `landWork.ts` (`landFirst`, `wallOrder`, `joinWalls`, `landCrew`), `landWorker.ts`, `Game.ts` (ein Aufruf), `tools/ci/unit.ts` (ein neuer, ein geänderter Test): Wände auf mehrere Worker verteilt (4CF).
- `src/game/render/hotLand.ts`, `atmosphere.ts`, `tools/ci/splitter.ts` (neu), `unit.ts`: Luftspiegelung entfernt, Messung zerrissener Wände (2KZH).
- `src/game/landWork.ts`, `landWorker.ts`, `terrain.ts` (`terrainLeaves`, `buildTerrain`), `world.ts`, `Game.ts` (ein Aufruf), `loadShare.ts`, `tools/ci/unit.ts` (ein Test): Gelände im Worker (4CE).
- `src/game/again.ts` (neu), `Game.ts` (`again`), `playerView.ts`, `world.ts` (`restart`), `breakage/index.ts`, `breakage/motion.ts`, `setPieces.ts`, `iceBreak.ts`, `trackDetail.ts`, `groundTracks.ts`, `debris.ts`, `src/ui/RaceView.tsx`, `tools/ci/unit.ts` (zwei Tests), `tools/harness/neustart.mjs` (neu): Neustart ohne neues Laden (4CD).
- `src/game/render/shareText.ts`, `loadShare.ts` (neu), `render/chain.ts`, `render/pipeline.ts`, `render/prepass.ts`, `post.ts`, `textures.ts`, `world.ts`, `Game.ts` (Aufrufe), `src/ui/RaceView.tsx` (Balken), `tools/ci/unit.ts` (drei Tests), `tools/harness/game.ts` (`loadSteps`), `ladeprofil.mjs` (Leerlauf): Aufwärmen und Ladebalken (4CC).
- `src/game/buildings/start.ts` (vier Anlagen, `OWN`), `tools/ci/unit.ts`: eigene Startanlagen (2SA).
- `src/game/openLand.ts`, `tools/ci/seitenland.ts` (neu), `trackBuilder.ts` (`apron`, `freeL`/`freeR`), `data.ts` (`free`), `world.ts`, `courses/index.ts` (`courseSolids`), `flora/index.ts` (`trunks`), `waterField.ts`, `Game.ts` (Aufrufe), Randbauten (`desertDeck.ts`, `trackDetail.ts`, `scifi.ts`, `props.ts`, `mechProps.ts`), `unit.ts` (sechs Tests), `tools/harness/game.ts`: freies Land neben der Strecke (2OD).
- `src/game/landWork.ts`, `landWorker.ts`, `lattice.ts` (neu), `landSeal.ts`, `terrain.ts`, `canyon.ts`, `landRim.ts`, `world.ts`, `textures.ts`, `texCore.ts`, `texWorker.ts`, `main.tsx`, `render/everyKind.ts`, `Game.ts` (zwei Aufrufe): Ladezeit (4CB).
- `tools/ci/gleich.ts`, `tools/harness/ladeprofil.mjs` (neu), `unit.ts` (vier Tests), `tools/harness/build.mjs`, `game.ts`: Vergleich alt gegen neu, `?landcheck` (4CB).
- `src/game/render/everyKind.ts` (neu), `Game.ts` (zwei Aufrufe), `tools/ci/unit.ts`: Shadertexte vor dem Start (4CA).
- `src/game/render/behind.ts`, `render/pieces.ts` (neu), `render/cascades.ts`, `render/pipeline.ts`, `sight.ts`, `rockKit.ts`, `flora/stand.ts`, `sunShadow.ts`, `world.ts`, `Game.ts` (zwei Aufrufe): Verdeckung, eigene Schattenkarte, ferner Schattenspeicher, große Netze in Abschnitten (4BB).
- `tools/ci/unit.ts`: vier neue Tests, `sight:` erweitert. `tools/harness/spaet.js`, `verdeckt.js` (neu): Proben zur Verdeckung (4BB).
- `src/game/sight.ts`, `render/shared.ts`, `render/quickDraw.ts`, `frameMeter.ts` (neu), `rockKit.ts`, `flora/stand.ts`, `flora/index.ts`, `render/cascades.ts`, `render/mirror.ts`, `world.ts`, `Game.ts`: Bildrate ohne sichtbare Verluste (4BA).
- 46 Dateien unter `src/game/`: `uniform` kommt aus `render/shared.ts` statt aus `three/tsl` (4BA).
- `tools/harness/runde.mjs`: Messlauf aus dem Mehrdatei-Bau (`build/`). `tools/ci/unit.ts`: zwei Tests (4BA).
- `tools/blender/malastare.py`, `mustafar.py`, `src/assets/kits/malastare.json`, `mustafar.json`, `src/game/courses/malastare.ts`, `mustafar.ts`, `emberBridges.ts`, `render/saltDeck.ts` (alle neu), `courses/aquilaris.ts` (`avoid`), `courses/oovo.ts` (`dressed`), `courses/index.ts` (`planned`), `courses/ashfall.ts` (Abstand der Lichtlöcher), `data.ts` (Nebenwege, Deko), `flora/species.ts`, `flora/index.ts`, `flora/climb.ts`, `forkMarks.ts`, `kits.ts`, `landmarks.ts`, `materials.ts`, `prison.ts` (Lichtmast), `surfaces.ts`, `world.ts`, `tools/ci/unit.ts`, `shaderlimits.ts`: Malastare und Mustafar neu (2MR, 2NR). Die Breiten der Nebenwege weichen seitdem von den Vergleichswerten in PLAN.PART2 ab.
- `tools/build.mjs`: Bausätze am Bündler vorbei. `src/game/data.ts`: kürzerer Anlauf an zwei Sprüngen auf Ilum. `src/game/ambience.ts`: keine Lampenleine über 33 m (2R, Sitzung 52).
- `tools/blender/ilum.py`, `src/assets/kits/ilum.json`, `src/game/courses/ilum.ts`, `ilumBridges.ts`, `render/ilumDeck.ts` (alle neu), `courses/aquilaris.ts` (`bare`), `courses/index.ts`, `courses/oovo.ts` (`dressed`), `data.ts` (Thema, Breiten, Gabelungen, Schluchten), `buildings/start.ts` (`lightworks`), `world.ts`, `sky.ts`, `skies.ts`, `environment.ts`, `atmosphere.ts`, `render/localFog.ts`, `surfaces.ts`, `terrainMaterial.ts`, `groundOptions.ts`, `groundCover.ts`, `materials.ts`, `texCore.ts`, `flora/species.ts`, `ambience.ts`, `breakage/shapes.ts`, `forkMarks.ts`, `kits.ts`, `landmarks.ts`, `props.ts`, `trackDetail.ts`, `tools/ci/unit.ts`, `shaderlimits.ts`: Ilum neu (2R, 2RA, 2RB). Die Breiten beider Strecken weichen seitdem von den Vergleichswerten in PLAN.PART2 ab.

- `src/game/riverRun.ts` (neu), `river.ts`, `trackBuilder.ts`, `data.ts`, `surfaces.ts` (`river`), `canyon.ts`, `terrain.ts`, `world.ts`, `courses/baroonda.ts`: befliegbare Flussläufe und Buchten (2OC).
- `src/game/waterField.ts`, `particles.ts`, `Game.ts` (ein Aufruf): Wellen, Schaum und Gischt nach Tempo (2OC). `flora/species.ts`, `flora/index.ts`, `atmosphere.ts`, `render/localFog.ts`: Regenwald (2OC).
- `tools/blender/baroonda.py`, `src/assets/kits/baroonda.json`: drei neue Teile. `tools/harness/game.ts`: Fahrprobe auch auf Flusswegen (2OC).
- `tools/blender/oovo.py`, `src/assets/kits/oovo.json`, `src/game/courses/oovo.ts`, `moonBridges.ts`, `render/moonDeck.ts` (alle neu), `courses/aquilaris.ts` (`PLANS`, `snug`, `keep`), `courses/index.ts`, `data.ts` (Breiten, Gabelungen, `tunnels.keep`), `trackBuilder.ts`, `detention.ts`, `prison.ts` (Turm aus dem Bausatz), `landmarks.ts`, `props.ts`, `scifi.ts`, `trackDetail.ts`, `forkMarks.ts`, `kits.ts`, `materials.ts`, `groundOptions.ts`, `surfaces.ts`, `terrainMaterial.ts`, `terrainErosion.ts`, `texCore.ts`, `sky.ts`, `render/look.ts`, `world.ts`, `buildings/start.ts`, `tools/ci/unit.ts`, `shaderlimits.ts`: Oovo IV neu (2Q, 2QA, 2QB). Die Breiten beider Strecken weichen seitdem von den Vergleichswerten in PLAN.PART2 ab.
- `tools/blender/aquilaris.py`, `src/assets/kits/aquilaris.json`, `src/game/courses/aquilaris.ts`, `tideBridges.ts`, `render/quayDeck.ts` (alle neu), `data.ts`, `surfaces.ts` (`courseId`), `groundOptions.ts`, `materials.ts`, `scifi.ts` (`oceanWindowMaterial`), `kits.ts`, `world.ts`, `courses/index.ts`, `forkMarks.ts`, `props.ts`, `trackDetail.ts`, `prison.ts`, `tools/ci/unit.ts`, `shaderlimits.ts`: Aquilaris neu (2P, 2PA, 2PB). Die Breiten beider Strecken weichen seitdem von den Vergleichswerten in PLAN.PART2 ab.
- `src/game/courses/canopy.ts`, `canyon.ts`, `data.ts`, `courses/baroonda.ts` (`sightLines`): Kalkdom kürzer und frei von den Überführungen, Lichtschacht (2OB, Sitzung 48).
- `src/game/courses/canopy.ts`, `trunkBridges.ts`, `render/heartwood.ts`, `tools/blender/canopy.py`, `src/assets/kits/canopy.json` (alle neu), `data.ts`, `canyon.ts`, `terrain.ts`, `iceVaults.ts`, `kits.ts`, `world.ts`, `courses/baroonda.ts` (`onRing`, `onForest`, `sightLines`), `courses/index.ts`, `ambience.ts`, `forkMarks.ts`, `setPieces.ts`, `props.ts`, `trackDetail.ts`, `storySites.ts`, `waterfalls.ts`, `flora/index.ts`, `tools/ci/unit.ts`, `shaderlimits.ts`: Kronendach-Ring neu (2OB).
- `src/game/render/crag.ts` (neu), `render/glacier.ts`, `terrainMaterial.ts`, `world.ts` (`CRAGGY`), `tools/ci/shaderlimits.ts`: Fels bleibt in jeder Entfernung scharf (2LZC).
- `src/game/river.ts`, `riverBridges.ts`, `courses/baroonda.ts`, `tools/blender/baroonda.py`, `src/assets/kits/baroonda.json` (alle neu), `canyon.ts`, `terrain.ts`, `iceVaults.ts`, `flora/index.ts`, `kits.ts`, `world.ts`, `data.ts`, `forkMarks.ts`, `props.ts`, `trackDetail.ts`, `storySites.ts`, `courses/index.ts`, `courses/shared.ts`, `breakage/shapes.ts`, `render/localFog.ts`: `ambience.ts`, `breakage/index.ts`, `waterfalls.ts`, `tools/ci/unit.ts`: Dschungelfluss-Sprint neu (2OA).
- `src/game/duneSand.ts`, `materials.ts`, `groundOptions.ts`: Rippelsand auf der Fahrbahn der Dünen (2KZE).
- `src/game/data.ts`, `snowField.ts`, `tools/ci/gabeln.ts`: Gabelungen der Heulerschlucht (2LT).
- `tools/blender/ando.py`, `src/assets/kits/ando.json`, `forkMarks.ts`, `turnGuides.ts`, `props.ts`, `trackDetail.ts`, `world.ts`, `courses/ando.ts`: eigene Weiser, Mindestabstand der Bauten (2LV).
- `src/game/render/glacier.ts`, `storyPlaces.ts`: Gletschereis, Fahnenleine (2LZB).
- `src/game/render/freshSnow.ts` (neu), `snowDeck.ts`, `textures.ts`, `groundSampling.ts`, `materials.ts`, `groundOptions.ts`, `tools/ci/unit.ts`: feiner Pulverschnee, ein Test neu, einer berichtigt (2LZA).
- `src/game/canyon.ts`, `terrain.ts`, `terrainErosion.ts`, `render/glacier.ts` (`coldFace`, `hangingIce`), `terrainMaterial.ts`, `world.ts`, `data.ts` (kürzere Klammen), `landmarks.ts`: Hochgebirge auf Ando Prime, Wände mit eigenem Material (2LW).
- `src/game/iceVaults.ts` (neu), `world.ts`, `courses/frost.ts`: feine Tunnelwände, Licht im Relief, keine Stahlbögen mehr (2LX).
- `tools/blender/ando.py`, `src/assets/kits/ando.json`, `courses/ando.ts`: 21 neue Bauteile, je Strecke eigene, Lichterwege, Fahnenleinen (2LX, 2LY). `storySites.ts`: Lawine oder Nische bekommt auf dem Eis zuerst einen Platz (2LY). `waterfalls.ts`: keine Eisfälle auf Ando Prime, `terrain.ts` (`landFacts`): Schluchtversion im Speicherschlüssel (2LZ).
- `tools/ci/unit.ts`: Tests `high mountains`, `a refined vault`, `what the browser keeps`. `tools/build.mjs`: Build ohne ungenutzte Quellkarte.
- `src/game/canyon.ts` (Pläne `frost`, `howler`), `render/glacier.ts` (`coldWall`), `terrainMaterial.ts`, `world.ts`: Landschaft und Wände von Ando Prime (2LR).
- `tools/blender/ando.py`, `src/assets/kits/ando.json`, `src/game/kits.ts`, `courses/ando.ts` (neu), `frost.ts`, `howler.ts`, `index.ts`, `storySites.ts`, `ambience.ts`, `props.ts`: neun Bauteile und ihre Plätze, Gondeln und Steinringe entfernt (2LS).
- `src/game/data.ts`: Gabelung mit drei Wegen am Frostspalt-Ring, Eisfall bei 0,092 (2LT). `src/game/iceBridges.ts` (neu): Brücken (2LU).
- Hilfsskripte auf den Render-Sandboxes: `/root/bin/ap9d.sh` (beide Eisstrecken), `apb9d.sh` (eigene Ansichten), `lu9d.sh` (Code in Ultra), `kitbau9d.sh` (Bauteile nebeneinander).
- `src/game/nearGround.ts`, `nearRelief.ts` (`WRAP_HALF`, `wrapped`), `tools/ci/unit.ts` (Test `near ground: the window wraps`): Index der Bodenringe exakt (2KZG).
- `src/game/strata.ts` (neu), `canyon.ts`, `landRim.ts`, `terrain.ts`, `terrainMaterial.ts`, `world.ts`, `tools/ci/nackt.ts` (neu), `unit.ts`: Schluchtwände aus Gesteinsschichten statt Sinusrillen, Messung steiler Hänge ohne Wand (2KZD). `surfaces.ts`: Bodenfarbe der Arena (2KZE). `forkMarks.ts` (neu), `prison.ts`, `tools/blender/tatooine.py`, `src/assets/kits/tatooine.json`: Abzweigweiser je Strecke (2KZF).
- `src/game/offRoad.ts`, `underRock.ts`, `townGround.ts`, `desertGate.ts` (neu), `buildings/pieces.ts`, `tools/harness/schweb.js`, `frei.js` (neu), `tools/ci/unit.ts` (Test `desert lanes`), `landRim.ts`, `canyon.ts`, `world.ts`, `setPieces.ts`, `courses/tatooine.ts`: Nachtrag 26122822 (2KZ bis 2KZC).
- `tools/blender/tatooine.py`, `src/assets/kits/tatooine.json`: Stufenzeile, Kopfende, Hofhäuser, sieben neue Stoffe (2KZC).
- `tools/blender/pack.mjs` (neu), `src/game/kits.ts`: Bausatz verlustfrei gepackt, 3,4 MB (2KY).
- `src/game/gorgeMarks.ts` (neu), `courses/tatooine.ts`, `desertDeck.ts`: Wahrzeichen der Seitenschluchten, Randlampen (2KY).
- `src/game/desertDeck.ts` (neu), `world.ts`, `trackDetail.ts`: Belag, Rand und Felskanten der drei Wüstenstrecken statt Asphalt, Stahlschiene und Stahlkasten (2KW).
- `src/game/canyon.ts`, `terrain.ts`: Wände auch neben Brücken, `landBack`, Sporne zwischen zwei Straßen, runde Ecken, auslaufende Felsbänke (2KW). `desertBridges.ts`: Lehmpfeiler. `ambience.ts`: Ausgucke 37 m hinter der Piste.
- `tools/blender/tatooine.py`, `src/assets/kits/tatooine.json`: Bug und Heck mit Einzelteilen (2KX).
- `src/game/landSeal.ts`, `desertBridges.ts`, `desertDetail.ts`, `shortcutLining.ts` (neu), `canyon.ts`, `landRim.ts`, `world.ts`, `terrainMaterial.ts`, `buildings/skin.ts`, `courses/tatooine.ts`, `turnGuides.ts`: Nachtrag 26122807 (2KS bis 2KV).
- `src/game/data.ts`: neue Nebenstrecken der drei Wüstenstrecken, `trackBuilder.ts`: Meldung nennt Stelle und Merkmal (2KT).
- `tools/build.mjs` (neu), `package.json`: `npm run build` läuft wieder mit 2 GB (2KR).
- `src/game/data.ts`: Arena und Dünenpass schmaler, Freigabe des Auftraggebers vom 28.12.2026. Vergleichswerte der Breite in PLAN.PART2 gelten für diese beiden nicht mehr (2KR).
- `src/game/canyon.ts` (neu), `terrain.ts`, `landRim.ts` (neu), `world.ts`: Plateau, Schnitt je Strecke und Seite, feines Wandnetz, naher Rand (2KR).
- `tools/blender/tatooine.py`, `src/assets/kits/tatooine.json`, `src/game/kits.ts`, `courses/tatooine.ts` (alle neu): 29 Bauteile und ihre Orte (2KR).
- `src/game/surfaces.ts`, `Game.ts` (ein Aufruf), `storySites.ts`: Farben je Strecke, Wahrzeichen als Blickfang (2KR).

#### COMPLETED STEPS

- **4CK:** Seespiegel nach der Bildkette aufgewärmt. Beleg: Pflichtprüfungen und ganze Runde auf `dc299bece46e8bbe031049275ea100a3b2dd9a1e`, [Bericht](docs/verlauf/2027-01-02-ruckler-kuestenlauf.md).
- **2NZB:** Mustafar düster und bedrohlich. Beleg: Pflichtprüfungen auf `873fc8d653c7fcd2c89549e97bd28e586420d47a`, [Bericht](docs/verlauf/2027-01-02-mustafar-duester.md).
- **2PH:** Schluchtwände auf Aquilaris in Gesteinsbänken. Beleg: Pflichtprüfungen und ganze Runde auf `0a485a712246e07342b7100e0f5bc1078370559a`, [Bericht](docs/verlauf/2027-01-02-aquilaris-grosse-orte.md).
- **2PF, 2PG:** Fünf große Orte an 32 Stellen auf Aquilaris, eigene Hindernistore, gebankter Riffkalk. Dazu ganze Runde im Gefängnis belegt (2QH). Beleg: Pflichtprüfungen auf `db063fedd3e370b47597a10e063ebdb18a660f33`, [Bericht](docs/verlauf/2027-01-02-aquilaris-grosse-orte.md).
- **2QH, 2NZA** (dazu 2QG, 2RD, 2LZG, 2MX): Gefängnis ohne Röhren, Kühlstollen und Vulkane. Beleg: Pflichtprüfungen auf `0f4caf21a77ac705ed0c40cbf56f8152ebbc4cb5`, [Bericht 2QH](docs/verlauf/2027-01-02-zellenschlucht.md), [Bericht 2NZA](docs/verlauf/2027-01-02-kuehlstollen-vulkane.md).
- **2QF:** Gefängnisstrecke führt zu 66,9 % durch die Station. Beleg: Pflichtprüfungen, ganze Runde und Splitscreen auf `1864437db4cee10da7bfa5f96492f2e492d8ddc7`, [Bericht](docs/verlauf/2027-01-01-station-innen.md).
- **4D, 4E:** Beendetes Rennen wird losgelassen (585 → 214 MB im Menü), Regler beweist seinen Gewinn und ist Standard. Beleg: Pflichtprüfungen und fünf Streckenwechsel auf `0cc3f49bf1fa01c347fc64971e4562d548e7400a`, [Speicher](docs/verlauf/2027-01-01-speicher.md), [Regler](docs/verlauf/2027-01-01-dynamische-aufloesung.md).
- **2NZ, 4CJ:** Gabelungen geschlossen, Heulhorn mit Innenwand, `dist/` in kleinen Dateien. Beleg: Pflichtprüfungen auf `9d6f1d73162cee42f4bf5280fe492b115fdfb76f`, [Bericht](docs/verlauf/2027-01-01-gabelungen.md).
- **2OJ:** Quellturm, Wurzeltor und Quellwächter aus gebrochenen Steinen. Beleg: Pflichtprüfungen auf `a7b87b0b6a9a475861ab9f1b919fccd8764ec0fd`, [Bericht](docs/verlauf/2027-01-01-nahblick-wald.md).
- **2OI:** Waldstrecken aus der Nähe. Beleg: Pflichtprüfungen auf `5e591600d7ac3dca2d7fd9f55f82da67b7e660c9`, [Bericht](docs/verlauf/2027-01-01-nahblick-wald.md).
- **2NY:** halbe und schwebende Berge auf allen 17 Strecken gesucht und behoben. Beleg: Pflichtprüfungen auf `7b507c962439a82cde1ca3702fcaef2c318d4343`, [Bericht](docs/verlauf/2027-01-01-halbe-berge.md).
- **4CH, 4FA:** nur noch WebGPU, Splitscreen 2.451 → 61 ms je Bild. Beleg: Pflichtprüfungen auf `6885e14e5ce0db0f29f1084604465293d3b43470`.
- **4CI:** Shadertexte am Boonta-Kessel verglichen: 459 Texte, ohne Zahlen und Nummern noch 402 verschieden. Zusammenlegen lohnt nicht. Beleg: `tools/harness/shadertexte.mjs`.
- **2OH:** Dschungelfluss-Sprint: echter Aufprall, 58 statt 43 % offene Ränder, Häuser und Fahnen zerbrechen. Beleg: Pflichtprüfungen auf `d645ecbf8c807aea771f0cc089a8ef6336d2cc89`, [Bericht](docs/verlauf/2027-01-01-aufprall-und-truemmer.md).
- **4CG:** Bausätze im Web-Bau als eigene Dateien bis 4 MiB, größte Datei 57,9 → 4,0 MB. Beleg: Pflichtprüfungen auf `ea57fa194b3800b2eb292dd64590b451fc520a1f`, Messlauf im fertigen Spiel.
- **2PE:** Riffsteg des Hufeisenriff-Sprints 2,3 statt 1,8 s. Beleg: Pflichtprüfungen auf `bf416f663204fffc1e1ad9860ac9845492f039c4`, [Bericht](docs/verlauf/2027-01-01-basaltklamm.md).
- **2NX, 2LZF, 2QE:** Säulenreihen, Weitsprung der Heulerschlucht, Licht in der Grube. Beleg: Pflichtprüfungen auf `60ef095572250dc2e59ee609a8e0a65f813e6322`, [Bericht](docs/verlauf/2027-01-01-basaltklamm.md).
- **2NW, 2MW:** Felsreihen an allen Wandenden, Rinnenwand und Rinnenberg neu. Beleg: Pflichtprüfungen auf `046724b56739c00dbc2f25f89a770509fe9636cf`, [Bericht](docs/verlauf/2027-01-01-wandenden.md).
- **2MV, 2NV:** Gabelungen mit drei Wegen auf beiden Strecken von Malastare, Weitsprung und Abwurf auf Magma-Inferno. Beleg: Pflichtprüfungen auf `a67ece165128ed14a05fe5302c7164fee544866f`, Berichte [Gabelungen](docs/verlauf/2026-12-31-malastare-gabelungen.md) und [Weitsprung](docs/verlauf/2026-12-31-weitspruenge.md).
- **2OG, 2NT:** Waldnacht lesbar, Aschefall-Sprint nachgebessert. Beleg: Pflichtprüfungen auf `c93ac0ed34e8685decc370b5cac0471f8676be0d`, [Bericht](docs/verlauf/2026-12-31-ohne-holz.md).
- **2LZE:** Ando Prime ohne Holz. Beleg: Pflichtprüfungen auf `89857014fc2b7b03b27efac3b8b8c83d58543328`, [Bericht](docs/verlauf/2026-12-31-ohne-holz.md).
- **4BC, 2OF:** Löcher in Bergen geschlossen, neue Orte auf Ando Prime und Baroonda mit mehr Technik. Beleg: Pflichtprüfungen auf `e4a26cec9e3003e591b298c56ce879334cbb4e75`, Berichte [Löcher](docs/verlauf/2026-12-31-loecher-im-berg.md) und [Orte](docs/verlauf/2026-12-31-ando-baroonda-orte.md).
- **2LZD, 2OE:** acht Erzählorte auf Ando Prime und Baroonda. Beleg: Pflichtprüfungen auf `433e7281b580ac7c6ee1adf3c78ddc435bcda04b`, [Bericht](docs/verlauf/2026-12-31-ando-baroonda-orte.md).
- **2PC, 2KZI:** vier Erzählorte auf Aquilaris, sechs an den Wüstenstrecken. Beleg: Pflichtprüfungen auf `8716492bf5ab0abaf29aabda4fb035b9ea4a317e`, Berichte [Aquilaris](docs/verlauf/2026-12-31-aquilaris-orte.md) und [Wüste](docs/verlauf/2026-12-31-wueste-orte.md).
- **2RC, 2QD, 2NS:** zwölf Erzählorte auf Ilum, Oovo IV und Mustafar. Beleg: Pflichtprüfungen auf `b04cbac823124f22d78a0b63cbe5246a09cb1ba8`, [Bericht](docs/verlauf/2026-12-31-ilum-oovo-mustafar-orte.md).
- **2MT:** vier Erzählorte auf Malastare. Beleg: Pflichtprüfungen auf `7221a27b64b495fcb5c0887da645f1f3691f93ed`, [Bericht](docs/verlauf/2026-12-31-malastare-orte.md).
- **2MS, 2QC:** Stahlbelag auf Malastare, Licht im Schatten auf Oovo IV. Beleg: Pflichtprüfungen auf `765f236a0995d1954654e2f78b3a8c767db26629`, [Bericht](docs/verlauf/2026-12-31-stahlbelag-mondlicht.md).
- **4CF, 2KZH:** Fels in mehreren Workern, kein weißer Schimmer mehr. Beleg: Pflichtprüfungen auf `e28d57760903a3fa73b0e4053d167509e1fc3359`, [Bericht](docs/verlauf/2026-12-31-fels-worker.md).
- **4CE:** Gelände im Worker auf den zehn Strecken ohne Felsrand. Beleg: Pflichtprüfungen auf `cb53874c845d06b24a09072a29a60210220dce5f`, [Bericht](docs/verlauf/2026-12-31-gelaende-worker.md).
- **4CB:** Ladezeit rund halbiert, Ruckler in der Fahrt. Beleg: Pflichtprüfungen auf `378842771c86927f010945f2711a2af597b865e6`, [Bericht](docs/verlauf/2026-12-30-ladezeit.md).
- **4CA:** Shadertexte vor dem Start. Beleg: Pflichtprüfungen auf `829e9bc345a84b606916ad5bd25a9ad82348cf0f`, [Bericht](docs/verlauf/2026-12-30-verdeckung.md).
- **4BB:** Verdeckung und Schatten. Beleg: Pflichtprüfungen auf `e281a054d967558a39851df328d33ac3dc979403`, [Bericht](docs/verlauf/2026-12-30-verdeckung.md).
- **2Q, 2QA, 2QB:** Oovo IV mit beiden Strecken. Beleg: Pflichtprüfungen auf `97610f856f1f450e8435e3eaee4c001dc9a28fca`, [Bericht](docs/verlauf/2026-12-29-oovo.md).
- **2P, 2PA, 2PB:** Aquilaris mit beiden Strecken. Beleg: Pflichtprüfungen auf `ec2b52ee582d932d7b4f0ceee5e8440650519aa7`, [Bericht](docs/verlauf/2026-12-29-aquilaris.md).
- **2OB:** Kronendach-Ring. Beleg: Pflichtprüfungen auf `ba13a1cff05d61e8e93c41a4628f1f0b489710c8`, [Bericht](docs/verlauf/2026-12-29-kronendach.md).
- **2LZC:** Fels und Berge scharf in jeder Entfernung (Issue #37). Beleg: Pflichtprüfungen auf `69cd09564034ab67cbaf94c381bd28136dc3d421`, [Bericht](docs/verlauf/2026-12-29-felsschaerfe.md).
- **2OA:** Dschungelfluss-Sprint. Beleg: Pflichtprüfungen auf `ec332b1b59d7d4e7bed533aae554f8fdbfd1406e`, [Bericht](docs/verlauf/2026-12-29-dschungelfluss.md).
- **2KS bis 2KY:** Nachtrag zur Wüste mit Nachbesserung nach Bildern, Frachterwrack, Wahrzeichen der Seitenschluchten. Beleg: Pflichtprüfungen auf `dc7e23f8574e507cf834d0699fb0184f532b9022`, [Bericht](docs/verlauf/2026-12-28-wueste-nachtrag.md).
- **2O:** Weltsatz Baroonda. Beleg: Prüfläufe auf `0c55ae7264c2cc4878672249d8cd10fa744f0830`, [Bericht](docs/verlauf/2026-12-28-baroonda.md).
- **2NB:** Aschefall-Sprint. Beleg: Prüfläufe auf `e305e11df90c5d5bad188fe2e3e8e21242d16714`, [Bericht](docs/verlauf/2026-12-27-aschefall-sprint.md).
- **2NA:** Magma-Inferno. Beleg: Pflichtprüfungen auf `91471bb`, Bildproben Tag und Nacht.
- **2N:** Weltsatz Mustafar. Beleg: Prüfläufe auf `49254e78cd9b249630112a83098ac3081a50e8fc`, [Bericht](docs/verlauf/2026-12-27-mustafar.md).
- **2MB:** Orte des Methan-Derbys, kein Fels über höheren Straßen. Beleg: Prüfläufe auf `e9ba7cfb295fa672f51febc148bbb92fc77a130b`, [Bericht](docs/verlauf/2026-12-27-methan-derby.md).
- **2MA:** Orte des Malastare-100-Sprints. Beleg: Prüfläufe auf `14c2b8fc3d60e8ca682eb9cbee93f40bf51acca6`, [Bericht](docs/verlauf/2026-12-27-malastare-100.md).
- **2M:** Weltsatz Malastare. Beleg: Prüfläufe auf `eebb3f130d08207192b6b4a80789e9dcfdb15b47`, [Bericht](docs/verlauf/2026-12-27-malastare.md).
- **2LB:** Orte des Heulerschlucht-Sprints. Beleg: Prüfläufe auf `7d4c1fbd17a975bd8510092b18d0a13c557d2b06`, [Bericht](docs/verlauf/2026-12-27-heulerschlucht.md).
- **2L, 2LA:** Weltsatz Ando Prime und Orte des Frostspalt-Rings. Beleg: Prüfläufe auf `e58e4f4c2dafe52cf68b3cdd2715bb50c039afc0`, [Bericht 2L](docs/verlauf/2026-12-27-ando-prime.md), [Bericht 2LA](docs/verlauf/2026-12-27-frostspalt.md).
- **2F, Nachbesserung:** Tatooine und Mustafar ohne Vegetation. Beleg: Prüfläufe auf `04f68eba00420d3a15eb9e7e4eaf0dbef60fc46e`.
- **2I:** Furchen als Gräben je Boden, Spur im Schnee, Verfüllung je Welt. Beleg: Prüfläufe auf `95822ee56594ad96abf2f62ca671916f3249ca93`, [Bericht](docs/verlauf/2026-12-26-spuren.md).
- **2H:** Zerbrechliche Objekte, Geländer, Druckwelle, gleiche Trümmerlage online. Beleg: Prüfläufe auf `caed6d816327fee6b41e9a38d3d4b4abbef74908`, [Bericht](docs/verlauf/2026-12-26-zerbrechliches.md).
- **2G:** Baukasten, acht Startanlagen, Bausprache je Planet, erfundene Marken. Beleg: Prüfläufe auf `a8b40a4d690e8e73b0b062d8e3c54f8f1e602d54`, [Bericht](docs/verlauf/2026-12-26-bauten.md).
- **2F:** 19 Pflanzenarten, Wind, Schneelast, Bewuchs auf Bauten. Beleg: Prüfläufe auf `4b111dc`, Zählung und [Bericht](docs/verlauf/2026-12-26-vegetation.md).
- **2E:** Meer, Lava, Methan, Bäche, Fälle. Beleg: Prüfläufe auf `ae7731c4f7ee1f9c369b815f26dd1056d1699b1b`, [Bericht](docs/verlauf/2026-12-26-fluide.md).
- **2D:** Erzählorte und Streu nach Ursache, kein Abschnitt über 400 m ohne Blickfang. Beleg: Prüfläufe auf `f4e0146`, Lückenmessung im Spiel, [Bericht](docs/verlauf/2026-12-26-orte-und-meer.md).
- **2C:** Übergänge und Streckenrelief, 170 von 170 Randstellen ohne gerade Kante über 6 m. Beleg: Prüfläufe auf `7543519`, [Bericht](docs/verlauf/2026-12-26-uebergaenge.md).
- **2B:** Felsbaukasten mit 24 Formen je Welt, Vielfalt-Regel. Beleg: Prüfläufe auf `ef543a9`, [Bericht](docs/verlauf/2026-12-26-felsen.md).
- **1P:** Abnahme Teil 1. Beleg: Prüfläufe, 68 Ansichten und sechs Rundenfahrten auf `bbf2931`.
- **1O:** Stufe „Extrem“, 14 Regler, sechs Reiter. Beleg: Prüfläufe auf `c5b0d02`, Wirkung je Regler im Bild gemessen.
- **1H:** Material-Kern für alle 25 Untergründe, Gelände, Fels und Höhlen. Beleg: Bilder aus Wüste, Eis und Regen mit 0 Fehlern, Prüfläufe auf `ecd6564`, keine Datei mit Fahrwerten geändert.
- **1G:** Luftvolumen, Dunst in Himmelsfarbe. Beleg: 0,17 ms auf der RTX 4090, Stand `a1efca3`. Örtliche Nebelkörper laufen in 1L mit.
- **1N:** Tonkurve, Farbkorrektur je Welt, Regler. Beleg: Messung an vier Aufnahmen, Prüfläufe auf `17dc98a`.
- **1E:** Drei Schattenkästen in einer Textur. Beleg: Prüfläufe auf `73eb6fb`.
- **1C:** Vorpass mit Bewegungsvektoren, TRAA, RCAS. Beleg: Prüfläufe auf `6381969`.
- **4A:** Messstand. Beleg: Prüflauf und zwei Messläufe auf `25d91d5`.
- **1B:** Three.js r188, Umschalter `engine`, neue Kette mit Vorpass. Beleg: Prüfläufe auf `21a93ea`.
- **1A:** `node tools/harness/ref.mjs <strecke>` liefert Bogen und JSON ohne Handarbeit. Beleg: Lauf auf `boonta` mit Exit 0, 184 Pipelines, höchstens 14 Texturen je Stufe.

### CHECKS

Je erledigtem Schritt ein Beleg, die Läufe zu 2KR bis 2KY vollständig.

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2027-01-02 | 2PJ, 2PK, 2SB | `THIS` | `gates.sh` auf der CPU-Sandbox | PENDING | Läuft. Vorab lokal: sechs gezielte Modultests zu Aquilaris und Bausätzen grün, `tsc` ohne Fehler. |
| 2027-01-02T17:21Z | 2NZB, 4CK | `dc299bece46e8bbe031049275ea100a3b2dd9a1e` | `runde.mjs magma 125 webgpu ultra next`, 1280 x 720, ganze Runde im fertigen Spiel (GPU-Sandbox) | PASS | 108,6 s, keine Meldung, 0 Shader während der Fahrt, längstes Bild 150,0 ms, 24,2 Bilder/s. |
| 2027-01-02T17:14Z | 4CK | `dc299bece46e8bbe031049275ea100a3b2dd9a1e` | `s74/gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 614 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2027-01-02T17:12Z | 4CK | `dc299bece46e8bbe031049275ea100a3b2dd9a1e` | `runde.mjs aquilaris 125 webgpu ultra next`, 1280 x 720, ganze Runde im fertigen Spiel (GPU-Sandbox) | PASS | 88,9 s, keine Meldung, 0 Shader während der Fahrt (vorher 22), längstes Bild 150 ms (vorher 767 ms), 23,1 Bilder/s. |
| 2027-01-02T17:02Z | 4CK | Arbeitsbaum | `spaet.js` auf `aquilaris` und `reef`, Ultra, 720p (GPU-Sandbox) | PASS | 0 und 0 neue Shader in 760 und 840 Bildern, vorher 22 in einem Bild (474 ms). |
| 2027-01-02T17:03Z | 2NZB | `873fc8d653c7fcd2c89549e97bd28e586420d47a` | `s74/gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 614 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2027-01-02T16:54Z | 2NZB | Arbeitsbaum | Acht Blicke alt gegen neu aus der Verfolgerkamera, Ultra, 720p, dazu Abend, Nacht und Aschesturm (GPU-Sandbox) | PASS | Bilder angesehen. Bildzeit −5,4 bis +2,5 ms, unter fremder Last. |
| 2027-01-02T06:39Z | 2PH | `0f4caf21a77ac705ed0c40cbf56f8152ebbc4cb5` | `runde.mjs aquilaris 125` auf dem alten Bau zum Vergleich (GPU-Sandbox) | PASS | 90,8 s, 22 Pipelines während der Fahrt, längstes Bild 733 ms, 22,6 Bilder/s: Der Ruckler ist älter als 2PF. |
| 2027-01-02T06:33Z | 2PF, 2PG, 2PH | `0a485a712246e07342b7100e0f5bc1078370559a` | `s73/gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 612 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2027-01-02T06:32Z | 2PF, 2PG, 2PH | `0a485a712246e07342b7100e0f5bc1078370559a` | `runde.mjs aquilaris 125 webgpu ultra next`, 1280 x 720, ganze Runde im fertigen Spiel (GPU-Sandbox) | PASS | 88,9 s, keine Meldung, 21,6 Bilder/s. 22 Pipelines während der Fahrt, längstes Bild 767 ms. |
| 2027-01-02T06:25Z | 2PF, 2PG, 2PH | `0a485a712246e07342b7100e0f5bc1078370559a` | `npm run build` im Arbeitsordner | PASS | 201 Dateien, 95,0 MiB, größte 4,0 MiB. |
| 2027-01-02T06:23Z | 2PH | Arbeitsbaum | Wände alt gegen neu an vier Stellen, Ultra, 720p, je ein Lauf (GPU-Sandbox) | PASS | 42,5 → 43,8, 39,4 → 42,4, 55,2 → 54,6, 45,0 → 44,8 ms, Bilder angesehen. |
| 2027-01-02T06:23Z | 2PF, 2PG | `db063fedd3e370b47597a10e063ebdb18a660f33` | `s73/gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 611 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2027-01-02T06:03Z | 2PF | Arbeitsbaum | `wechsel73.sh`: Bildzeit mit und ohne die neuen Orte, viermal im Wechsel, Ultra, 720p (GPU-Sandbox) | PASS | Küstenlauf 51,0 → 51,1, 47,1 → 46,9, 44,1 → 45,1, 41,2 → 41,2 ms. Hufeisenriff 65,4 → 66,0, 43,8 → 43,7, 60,6 → 61,7, 56,6 → 56,7, 59,6 → 60,6 ms. Einzelläufe alt gegen neu schwankten durch fremde Last um bis zu 31 ms. |
| 2027-01-02T05:57Z | 2PF, 2PG | Arbeitsbaum | `s73/t73.sh`: Aquilaris, gate, kits (CPU-Sandbox) | PASS | 9, 9 und 7 Modultests, darunter beide neuen. |
| 2027-01-02T05:39Z | 2QH | `0f4caf21a77ac705ed0c40cbf56f8152ebbc4cb5` | `runde.mjs oovo 130 webgpu ultra next`, 1280 x 720, ganze Runde im fertigen Spiel (GPU-Sandbox) | PASS | 113,3 s, keine Meldung, 0 Pipelines während der Fahrt, 28,3 Bilder/s, Laufzeit 317 s. |
| 2027-01-02T05:31Z | 2QH | `0f4caf21a77ac705ed0c40cbf56f8152ebbc4cb5` | dasselbe mit 150 s Rennen und 390 s Zeitlimit | FAIL | Kein Ergebnis. Ursache: ein Schritt von 1/60 s je Bild, bei 22 Bildern/s dauert der Lauf über 400 s. Der Autopilot fuhr dabei mit 126 bis 216 m/s. |
| 2027-01-02T04:51Z | 2QH, 2NZA | `0f4caf21a77ac705ed0c40cbf56f8152ebbc4cb5` | `runde.mjs oovo 150 webgpu ultra next`, ganze Runde im fertigen Spiel (GPU-Sandbox) | FAIL | Kein Ergebnis im Zeitlimit von 150 s, keine Meldung. Drei Versuche ohne Ergebnis, auch mit 255 s Limit, ohne Fehlermeldung. Ob nur die Last auf dem gemeinsamen Rechner schuld ist oder der Autopilot im fertigen Spiel hängt, ist nicht geklärt. In der Rennsimulation der Pflichtprüfung kommen alle Strecken ins Ziel. |
| 2027-01-02T04:47Z | 2QH, 2NZA, 2QG, 2RD, 2LZG, 2MX | `0f4caf21a77ac705ed0c40cbf56f8152ebbc4cb5` | `s72/gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 609 Modultests mit wartendem Testläufer, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2027-01-02T04:32Z | 2QH, 2NZA | Arbeitsbaum | `s72/t72.sh` mit wartendem Testläufer: alle vier asynchronen Tests, Oovo IV, Mustafar, Vulkane (CPU-Sandbox) | PASS | Erst danach committet. |
| 2027-01-02T04:26Z | 2QH | `d7a506930f6b89dc1614faaafa6f2edd33d11511` | `s72/gates.sh` auf der CPU-Sandbox | FAIL | Testgruppe 2 von 8 abgestürzt: Kabel der Galeriedecke 2,5 m unter der festen Decke. Der Läufer wartete nicht auf asynchrone Tests, deshalb in Einzelläufen vorher grün. Netztest neben Bildproben in der Zeitgrenze, einzeln grün. |
| 2027-01-02T04:14Z | 2QH | Arbeitsbaum | Nacht, Sturm und Splitscreen in Ultra bzw. Hoch (GPU-Sandbox) | PASS | Sechs Bilder angesehen, Splitscreen in der Schlucht 77,4 ms je Bild, 0 Shader neu gebaut. |
| 2027-01-02T04:02Z | 2QH | `0310250b7f30352a6acff9a99ec47180744c37da` | `s72/gates.sh` auf der CPU-Sandbox | FAIL | Ein Modultest von 608: zu wenige Bauten neben der Bahn. Ursache: Der Ausschluss der Schlucht räumte auch das Land hinter den Blöcken leer. Behoben, drei Notlager versetzt, Mindestzahlen nach Zählung. |
| 2027-01-02T03:52Z | 2QH | Arbeitsbaum | `s72/t72.sh`: sieben Modultests zu Oovo IV (CPU-Sandbox) | PASS | Sechs grün, darunter beide neuen. Der siebte zählte acht freistehende Wabentürme, jetzt stehen dort Blöcke: Mindestzahl auf drei gesetzt. |
| 2027-01-02T03:48Z | 2QH | Arbeitsbaum | `parallel.mjs` auf einem Zwischenstand (CPU-Sandbox) | FAIL | 607 von 608 Modultests, Strecken, Pods und Netz grün, derselbe Zähler. |
| 2027-01-01T20:47Z | 2LZG, 2MX, 2QG, 2RD | `93b78361409a04444762804f09c8056096c885b9` | `s71_gates.sh` auf der CPU-Sandbox | FAIL | 607 von 607 Modultests, alle Strecken, beide Bauten grün. Der Netztest lief neben anderen Läufen in seine 40 s, einzeln danach grün (3 s). Wird mit 2QH wiederholt. |
| 2027-01-01T20:43Z | 2QG, 2RD | Arbeitsbaum | `t71.sh`: Oovo IV, Ilum, kits, Baroonda, Methan-Derby (CPU-Sandbox) | PASS | 22 Modultests, darunter der neue zu den Schächten. |
| 2027-01-01T20:30Z | 2LZG, 2MX | `3ac17755186c12f5b0b5cb9ae036ea88ff382fc7` | `s71_gates.sh` auf der CPU-Sandbox | FAIL | Ein Modultest von 606: der neue zum Methan-Derby zählte die Gaskaverne als offene Strecke (1.264 m ohne Wahrzeichen). Test misst jetzt nur offene Strecke. Übrige drei Prüfungen grün. |
| 2027-01-01T20:13Z | 2MX | Arbeitsbaum | `t71.sh`, acht Gruppen verwandter Modultests (CPU-Sandbox) | FAIL | Sieben grün, der neue Test lud den Bausatz nicht. Behoben. |
| 2027-01-01T20:04Z | 2MX | Arbeitsbaum | Erster Blick auf die neuen Orte (GPU-Sandbox) | FAIL | Kaum etwas zu sehen: Land 10 bis 30 m unter der Bahn. Plan nach Landhöhe neu verteilt. |
| 2027-01-01T18:24Z | 2QF | `1864437db4cee10da7bfa5f96492f2e492d8ddc7` | `s70_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 605 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2027-01-01T18:28Z | 2QF | `1864437db4cee10da7bfa5f96492f2e492d8ddc7` | `split70.sh`, Splitscreen im Umwälzwerk, Hoch, 1280 x 720 (GPU-Sandbox) | PASS | Zwei Ansichten, 60,5 ms je Bild, 0 Shader neu gebaut, Bild angesehen. |
| 2027-01-01T18:20Z | 2QF | `1864437db4cee10da7bfa5f96492f2e492d8ddc7` | `runde.mjs oovo 130 webgpu ultra next`, ganze Runde im fertigen Spiel (GPU-Sandbox) | PASS | 113,3 s, keine Meldung, 0 Pipelines während der Fahrt, längstes Bild 100 ms, 29 Bilder/s neben dem Pflichtlauf. |
| 2027-01-01T18:05Z | 2QF | `825aaeb63566288325a7277210d39049086c4973` | `s70_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 605 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2027-01-01T17:50Z | 2QF | Arbeitsbaum | `parallel.mjs` (CPU-Sandbox) | FAIL | Zwei neue Tests: Nebenweg 4 lief bei 5270 durch ein Hallendach, Decke 20 cm zu niedrig. Beides behoben. |
| 2027-01-01T15:24Z | 4D, 4E | `0cc3f49bf1fa01c347fc64971e4562d548e7400a` | `s69_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 602 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2027-01-01T15:33Z | 4D | `0cc3f49bf1fa01c347fc64971e4562d548e7400a` | `wechsel.mjs`, fünf Streckenwechsel im fertigen Spiel (GPU-Sandbox) | PASS | Datenfelder im Menü 214 → 360 → 372 → 440 → 435 → 360 MB, Grafikspeicher jedes Mal frei. Skriptspeicher 39 → 68 MB. |
| 2027-01-01T15:37Z | 4D | `0cc3f49bf1fa01c347fc64971e4562d548e7400a` | Gegentest im fertigen Spiel: Rennen, Neustart, Hauptmenü, Hangar, nächstes Rennen (GPU-Sandbox) | PASS | Keine Meldung in der Konsole, Bilder angesehen. Abbruch mitten im Laden nicht geprüft. |
| 2027-01-01T15:04Z | 4D | Arbeitsbaum | Erster Lauf „nachher“ (GPU-Sandbox) | FAIL | Maß das alte Spiel, der Bau war wegen Speichermangel abgebrochen. Die Kette prüft jetzt den Inhalt des Baus. |
| 2027-01-01T15:08Z | 4E | Arbeitsbaum | Regler im fertigen Spiel, 2560 x 1440, Ziel 30 (GPU-Sandbox) | PASS | 63,3 → 38,7 ms, Streuung 14 %, hilft nach rund 15 s. Zwischenstand davor: erst nach 50 s, Streuung 22 %. |
| 2027-01-01T15:15Z | 4D | Arbeitsbaum | `wechsel.mjs`: Boonta-Kessel, Heulerschlucht, Boonta-Kessel im fertigen Spiel, danach `halter.mjs` (GPU-Sandbox) | PASS | Im Menü 214 → 362 → 364 MB Datenfelder (vorher 585 → 921 → 887), keine Fehlermeldung, kein Halter des alten Rennens übrig. |
| 2027-01-01T14:52Z | 4E, 4D | `2d352a5eb8ed188ce9ceb17508387c58597535bd` | `s69_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 600 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2027-01-01T14:33Z | 4E | Arbeitsbaum | Neuer Modultest am alten und am neuen Regler (CPU-Sandbox), dazu 400 Zufallsläufe je Fall | PASS | Alter Regler fällt durch (bis 100 % der Zeit unscharf). Neuer Regler: 0 von 400 unnötig klein, 395 von 400 helfen einer Karte am Limit. |
| 2027-01-01T14:45Z | 4E | Arbeitsbaum | Regler im fertigen Spiel, Hoch, Ziel 30, je 60 s: 640 x 360 und 1080p (GPU-Sandbox) | PASS | 640 x 360: durchgehend 100 % (22,1 gegen 22,4 ms). 1080p: 38,8 → 33,5 ms, Streuung 12 % (Abnahme unter 15 %). Keine Fehlermeldung. |
| 2027-01-01T14:59Z | 4D | `a2ce9dbe7a98fb6ee7abf34bab851fb361e9b2c2` | Fertiges Spiel, fünf Streckenwechsel über das Menü, 1080p (GPU-Sandbox) | PASS (Messung) | Grafikspeicher nach jedem Rennen 177 bis 186 MB, keine Textur und kein Puffer übrig. Arbeitsspeicher im Menü 585 → 921 → 887 → 859 MB Datenfelder. |
| 2027-01-01T07:59Z | 4E | `950166ac7ab7438bc9afaaf01d7a8b8894f28771` | `s68_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 598 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2027-01-01T07:58Z | 4E | `31486ccc6ec07bda75a1c066fb440b3ac36a34a7` | Regler im fertigen Spiel, 1080p, Ziel 30, zweiter Durchgang (GPU-Sandbox) | FAIL | 42,2 → 38,7 ms, Streuung 25 % (Abnahme unter 15 %). Der erste Durchgang war durch wechselnde Last verfälscht. |
| 2027-01-01T07:49Z | 4E | `31486ccc6ec07bda75a1c066fb440b3ac36a34a7` | Zweite Gegenprobe im fertigen Spiel, 640 x 360 (GPU-Sandbox) | FAIL | Regler bleibt bei 50 % und gewinnt nur 12 % (37,8 → 33,4 ms). Deshalb Standard aus, offener Punkt in `TODO.md`. |
| 2027-01-01T07:43Z | 4E | `605c88e59bcb0e81f0199de562d97ac51ddc19cf` | Gegenprobe im fertigen Spiel, 640 x 360 (GPU-Sandbox) | FAIL | Regler ging auf 50 % ohne Gewinn (34,6 gegen 48,8 ms). Pflichtlauf deshalb abgebrochen, behoben mit dem nächsten Commit. |
| 2027-01-01T07:37Z | 4E | Arbeitsbaum | Regler im fertigen Spiel aus `dist/` (GPU-Sandbox, Boonta-Kessel, Hoch, 1080p, Ziel 30), dazu Bildzeit im Wechsel auf drei Strecken | PASS | 86,9 → 34,5 ms je Bild, Streuung 13 % (Abnahme unter 15 %), keine Fehlermeldung. |
| 2027-01-01T07:33Z | 4E | Arbeitsbaum | `node tools/ci/parallel.mjs` auf der CPU-Sandbox | PASS | 598 von 598 Modultests, alle Strecken, Netztest, 495 s. |
| 2027-01-01T07:28Z | 4E | Arbeitsbaum | Bildvergleich TRAA gegen TAAU (GPU-Sandbox, Ultra) | PASS | Erster Entwurf mit eigener Weiche ergab ein leeres Bild (7,58 dB), danach bei 100 % im Ausschnitt gleich. |
| 2027-01-01T07:23Z | 2NZ, 4CJ | `9d6f1d73162cee42f4bf5280fe492b115fdfb76f` | `s68_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 596 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2027-01-01T07:13Z | 4CJ | `9d6f1d73162cee42f4bf5280fe492b115fdfb76f` | Fertiges Spiel aus `dist/` auf der GPU-Sandbox: Menü, Heulerschlucht-Sprint laden, acht Sekunden fliegen; dazu einmal ohne WebGPU | PASS | Geladen in 43 s, keine Fehlermeldung, keine fehlende Datei. |
| 2027-01-01T07:14Z | 2OJ | `a7b87b0b6a9a475861ab9f1b919fccd8764ec0fd` | `s67_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 596 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2027-01-01T07:10Z | 2OJ | Arbeitsbaum | 37 gezielte Modultests (`kits:`, `stories:`, `Dschungelfluss`, `Baroonda`, `breakage`), vier Blicke alt gegen neu, Bildzeit im Wechsel (Ultra, 1080p) | PASS | Silhouette gleich. Vor dem Quellturm −1,4 ms, Median aus sechs Paaren. |
| 2027-01-01T07:10Z | 2NZ, 4CJ | `9d6f1d73162cee42f4bf5280fe492b115fdfb76f` | `s68_gates.sh` auf der CPU-Sandbox | PENDING | |
| 2027-01-01T07:04Z | 2NZ | Arbeitsbaum | `node tools/ci/parallel.mjs` auf der CPU-Sandbox | PASS | 596 von 596 Modultests, alle Strecken, Pods, Typprüfung, Netztest, 495 s. |
| 2027-01-01T07:03Z | 2NZ | Arbeitsbaum | Suche auf sieben Strecken vorher und nachher (GPU-Sandbox, Ultra, 5.007 Ansichten) | PASS | Je 100 Ansichten: Himmel 988 → 38, fernes Land 1.401 → 230 Bildpunkte. |
| 2027-01-01T06:36Z | 4CJ | Arbeitsbaum | `npm run build` in der Agenten-Sandbox (2 GB) | PASS | 200 Dateien, 87,3 MiB, größte 4,0 MiB, 26 s. |
| 2027-01-01T06:53Z | 2OI | `5e591600d7ac3dca2d7fd9f55f82da67b7e660c9` | `s67_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 594 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2027-01-01T06:34Z | 2OI | Arbeitsbaum | Bildzeit, beide Stände gleichzeitig geladen, je 45 Bilder im Wechsel, sechs Paare je Blick (GPU-Sandbox, Ultra, 1080p) | PASS | Median der Paare: Ruine +1,2 ms, Dorf −0,7, Pilze −0,8, Fahrt +0,3. Erster Entwurf mit acht Texturzugriffen: rund +5 ms, deshalb geändert. |
| 2027-01-01T06:22Z | 2OI | Arbeitsbaum | Typprüfung, 43 gezielte Modultests, `shaderlimits` (CPU-Sandbox), Blicke alt gegen neu auf zwei Strecken, Nacht in Stichproben (GPU-Sandbox, Ultra) | PASS | Kein Nietenmuster mehr auf Holz, aus der Fahrt unverändert. |
| 2027-01-01T06:22Z | 4CH, 2NY | `2fa1900aa72f37e66e35464e83052aa9896b4843` | Fertiges Spiel aus `build/` auf der GPU-Sandbox: Menü, Magma-Inferno laden, sieben Sekunden fahren; dazu einmal ohne WebGPU (`/root/bin/s66/start.mjs`) | PASS | Geladen in 29 s, keine Fehlermeldung, keine fehlende Datei. Ohne WebGPU erscheint die Hinweisseite. |
| 2027-01-01T06:18Z | 2NY | `7b507c962439a82cde1ca3702fcaef2c318d4343` | Suche auf den übrigen acht Strecken (GPU-Sandbox, Ultra, 5.433 Ansichten) | PASS | Himmel 21.473 → 11.548, fernes Land 237.379 → 68.427 Bildpunkte. |
| 2027-01-01T06:12Z | 2NY | `7b507c962439a82cde1ca3702fcaef2c318d4343` | `s66_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 592 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2027-01-01T06:05Z | 2NY | `7b507c962439a82cde1ca3702fcaef2c318d4343` | `npm run build` in der Agenten-Sandbox (2 GB) | PASS | 68 s. `build:web` bricht dort am Speicher ab, auf der CPU-Sandbox läuft es. |
| 2027-01-01T05:59Z | 2NY | Arbeitsbaum | Suche auf neun Strecken vorher und nachher, Bildzeit im Wechsel auf zwei Strecken, drei Bilder aus dem fertigen Code (GPU-Sandbox, Ultra) | PASS | Himmel 331.263 → 28.218, fernes Land 1.154.541 → 63.835 Bildpunkte. Boonta-Kessel 60,6 → 60,5 ms. |
| 2027-01-01T05:41Z | 2NY | Arbeitsbaum | Suche auf 17 Strecken (GPU-Sandbox, Ultra), vier Bilder nachher, Modultest `volcano` | PASS | Vulkan steht auf dem Land, Test fand eine Naht im Rauschen (behoben). Nachmessung offen. |
| 2027-01-01T05:14Z | 4CH, 4FA | `6885e14e5ce0db0f29f1084604465293d3b43470` | `s66_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 591 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2027-01-01T05:05Z | 4FA | Arbeitsbaum | Splitscreen Boonta-Kessel, zwölf Bilder, vorher und nachher (GPU-Sandbox, Hoch, 720p) | PASS | Prozessorzeit je Bild 2.451 → 61 ms, Bild beider Ansichten angesehen und gleich. |
| 2027-01-01T05:04Z | 4CH, 4FA | Arbeitsbaum | Modultests `splitscreen`, `graphics card`, `behind`, `hidden`, `settings`, `profile` (CPU-Sandbox), `tsc` | PASS | 49 Tests. |
| 2027-01-01T04:37Z | 2OH, 4CG | `d645ecbf8c807aea771f0cc089a8ef6336d2cc89` | `npm run build` (Einzeldatei, Agenten-Sandbox mit 2 GB) | PASS | 85 s, neun Bausätze in der Seite. |
| 2027-01-01T04:35Z | 2OH | `d645ecbf8c807aea771f0cc089a8ef6336d2cc89` | `npm run check:net` einzeln, viermal; `harness:build`, `build:web` | PASS | Je 3 bis 4 s, 0 geänderte Dateien. Damit ist jede Pflichtprüfung auf diesem Commit grün. |
| 2027-01-01T04:34Z | 2OH | `d645ecbf8c807aea771f0cc089a8ef6336d2cc89` | `parallel.mjs` im Pflichtlauf (CPU-Sandbox) | FAIL | 589 von 589 Modultests, alle Strecken, Pods und Typprüfung grün. Nur der Netztest riss seine 40 s, Last der Maschine über 20. |
| 2027-01-01T04:26Z | 2OH | Arbeitsbaum | Zwölf Bilder (GPU-Sandbox, Ultra, zehn bei Tag, zwei bei Nacht), Haus zerbrochen, danach Neustart der Welt, Messlauf alt gegen neu | PASS | Nach dem Neustart stehen alle 709 Dinge wieder. Bildrate 13,5 → 13,4, längstes Bild 650 → 117 ms (je ein Lauf). |
| 2027-01-01T04:22Z | 2OH, 4CG | `ea57fa194b3800b2eb292dd64590b451fc520a1f` | `s65_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 589 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2027-01-01T04:13Z | 4CG | Arbeitsbaum | `build:web` auf der GPU-Sandbox, Stücke gegen Quelle verglichen, Messlauf Dschungelfluss im fertigen Spiel (Ultra, 1080p, WebGPU) | PASS | Größte Datei 57,9 → 4,0 MB, neun Bausätze Byte für Byte gleich, 13,4 Bilder/s, keine Meldung. |
| 2027-01-01T04:12Z | 2OH | Arbeitsbaum | `rock rows` (3), `Baroonda: ruins`, `Dschungelfluss` (17) | PASS | Ein 10 m langer Rest Felsrand ohne sichtbaren Fels gefunden und geöffnet. Mindestzahlen der Felsrand-Steine nur für `jungle` gesenkt, weil dort jetzt Land offen ist. |
| 2027-01-01T04:03Z | 2OH | `2536357380772a8dd5430dafc240c9a98a5d03de` | `s65_gates.sh` auf der CPU-Sandbox | FAIL | 585 von 587 Modultests grün. Rot: `Baroonda: ruins …` (308 statt 400 Steine) und `rock rows: the row is closed` (283 Stützstellen). |
| 2027-01-01T03:58Z | 2OH | Arbeitsbaum | Typprüfung, 9 gezielte Modultests, 26 Ausflüge mit vollem Aufprall, 24 Blicke (GPU-Sandbox, Ultra, Tag), Haus in vier Stufen zerbrochen | PASS | Kein Racer bleibt hängen, keine Lenkhilfe, kein Feld. Drei Fehler unterwegs gefunden: Böschung als Schanze, falsche Seite in engen Kurven, Nase in die Ecke gedreht. |
| 2027-01-01T03:08Z | 2PE | `bf416f663204fffc1e1ad9860ac9845492f039c4` | `s64_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 587 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2027-01-01T02:58Z | 2PE, 2NX, 2QE | Arbeitsbaum | 38 gezielte Modultests, Säulen und Grube bei Nacht und auf WebGL2, Bildzeit in der Klamm nach der Ersparnis (GPU-Sandbox, Ultra) | PASS | Dreiecke 12,4 → 8,1 Mio., Bildzeit unverändert rund 1,7 ms. |
| 2027-01-01T02:55Z | 2NX, 2LZF, 2QE | `60ef095572250dc2e59ee609a8e0a65f813e6322` | `s64_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 587 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2027-01-01T02:46Z | 2NX, 2LZF, 2QE | Arbeitsbaum | Typprüfung, rund 95 gezielte Modultests, vier Nebenwege geflogen, 22 Blicke und Bildzeit auf der GPU-Sandbox (Ultra) | PASS | Kein Wandkontakt, Nebenwege 3,5 bis 4,5 s schneller. Helligkeit der Grube gemessen, zwei Fehlversuche dadurch erkannt. |
| 2027-01-01T02:14Z | 2NW, 2MW | `046724b56739c00dbc2f25f89a770509fe9636cf` | `s64_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 586 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2027-01-01T02:04Z | 2NW, 2MW | Arbeitsbaum | Typprüfung, Modultests `wall ends:` (2) und `rock rows:` (3), 25 Blicke auf fünf Strecken (GPU-Sandbox, Ultra, Tag) | PASS | Jedes Wandende hat eine geschlossene Felsreihe, kein Fels ragt in die Bahn. |
| 2026-12-31T22:42Z | 2MV | Arbeitsbaum | Bildzeit auf den neuen Bahnen mit und ohne ihre Bauten im Wechsel, Nacht, Sturm und WebGL2 in Stichproben (GPU-Sandbox, Ultra) | PASS | Ballonallee 45,7 → 48,9 ms, Laugenleitung 49,2 → 50,8, Kolonnen 50,7 → 51,2. Erste Messung verworfen: Die Kamera stand am Start. |
| 2026-12-31T22:41Z | 2MV, 2NV | `a67ece165128ed14a05fe5302c7164fee544866f` | `s63_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 584 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2026-12-31T22:27Z | 2MV, 2NV | `3e1c925f6c737cbd71371a05e139bacfd65a83e3` | `s63_gates.sh` auf der CPU-Sandbox | FAIL | Strecken, Pods, Netztest und beide Builds grün, der Tunneltest aus 2MV auch. 1 von 584 rot: `snow: fresh powder holds a pod`, 0,908 statt 0,85 bis 0,90. Ursache: Der Weitsprung der Heulerschlucht lag im Pulverschneefeld (924 → 490 m). Zurückgenommen. |
| 2026-12-31T22:12Z | 2NV | Arbeitsbaum | 20 Varianten gebaut und geflogen, 20 gezielte Modultests (Sprünge, Abwürfe, Tunnel, Nebenwege, Mustafar, Heulerschlucht), neun Blicke auf der GPU-Sandbox (Ultra, Tag), Typprüfung | PASS | Acht Nebenwege 2,7 bis 4,5 s schneller, kein Wandkontakt, Tunnel unverändert. |
| 2026-12-31T22:06Z | 2MV | `9736ba0a013adde09d7fbbfa28383c00b33c213f` | `s63_gates.sh` auf der CPU-Sandbox | FAIL | Strecken, Pods, Netztest und beide Builds grün, 1 von 584 Modultests rot: `tunnels: a long tunnel with a wanted place`, „no track with 520 m of plain road“. Ursache im Aufbau des Tests, siehe 2MV. |
| 2026-12-31T21:58Z | 2MV | Arbeitsbaum | 28 gezielte Modultests (Malastare, Methan-Derby, Nebenwege, Tunnel), alle neun Nebenwege beider Strecken von einem Gegner geflogen, acht Querungen gemessen, 25 Blicke auf der GPU-Sandbox (Ultra, Tag und Nacht), Typprüfung | PASS | Kein Wandkontakt, keine Havarie, mindestens 32,8 m Luft an jeder Querung. Erster Stand: `cave:` rot, der vierte Standardtunnel passt nicht mehr, `n: 3`. |
| 2026-12-31T17:39Z | 2NU | `27a3470d290d328e00034c3b386a330c7e44f1f1` | `s62_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 583 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2026-12-31T17:30Z | 2NU | Arbeitsbaum | 48 gezielte Modultests zu Nebenwegen, Gabelungen, Tunneln und Mustafar, je drei Blicke vorher und nachher (GPU-Sandbox, Ultra, Tag), Typprüfung | PASS | Stoß 73,0 → 6,9 m/s, Einfahrt 70 → 97 %, keine Wandberührung. |
| 2026-12-31T17:27Z | 4BD | `bc9e7b826d5dfac377fa99d1eb36b17a0eed7707` | `s62_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 583 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2026-12-31T17:15Z | 4BD | Arbeitsbaum | Alle 17 Strecken in Ultra an je drei Stellen: Meldungen, Bild gegen den langen Weg, Aufrufe (GPU-Sandbox), zwei Strecken auf WebGL2, gezielte Modultests, Typprüfung | PASS | 0 Meldungen, Unterschied überall unter dem Rauschen. Erster Stand verworfen: Die Kantenglättung tauscht Texturen, 2.000 Meldungen. |
| 2026-12-31T16:27Z | 2PD, 2MU | `aceab35569bbc63ccbdd00606181bd87d1edf4ce` | `s62_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 581 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2026-12-31T15:06Z | 2PD, 2MU | Arbeitsbaum | Rundfahrt mit 68 Blicken, danach acht Blicke auf Riff, Küstenlauf und Tor (GPU-Sandbox, Ultra), 44 gezielte Modultests, Typprüfung | PASS | Portal ist eine Felsnase, Flanke ohne gestreckte Textur, Tor in einem Ton. |
| 2026-12-31T15:05Z | 2OG, 2NT | `c93ac0ed34e8685decc370b5cac0471f8676be0d` | `s61_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 581 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2026-12-31T14:49Z | 2OG, 2NT | Arbeitsbaum | Acht Blicke der Verfolgerkamera bei Nacht und sechs auf dem Aschefall-Sprint, vorher und nachher (GPU-Sandbox, Ultra), rund 20 gezielte Modultests, zwei neue, 25 Bauteile gegen `HEAD` | PASS | Fahrbahn überall zu lesen, alte Teile unverändert. |
| 2026-12-31T14:49Z | 2MT bis 2OF | `e4a26cec9e3003e591b298c56ce879334cbb4e75` | Je zwei neue Orte auf 15 Strecken im Sturm und auf WebGL2 (GPU-Sandbox, Ultra) | PASS | Alle zu erkennen, keine Meldung. |
| 2026-12-31T14:43Z | 2LZE | `89857014fc2b7b03b27efac3b8b8c83d58543328` | `s61_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 579 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2026-12-31T14:30Z | 2LZE | Arbeitsbaum | Zwölf Blicke vorher und nachher, acht aus der Nähe (GPU-Sandbox, Ultra, Tag), 17 gezielte Modultests, Typprüfung | PASS | Kein Holz mehr zu sehen. Unterwegs behoben: Stempel standen kopfüber im Boden (`turn` wächst entlang −z), Galeriebögen ragten 0,3 m über die Bahnkante. |
| 2026-12-31T14:22Z | 2MT bis 2OF | `e4a26cec9e3003e591b298c56ce879334cbb4e75` | Je zwei neue Orte auf 15 Strecken bei Nacht (GPU-Sandbox, Ultra) | PASS | Alle zu erkennen. Auffällig: Fahrbahn auf beiden Waldstrecken schwarz, daraus wird 2OG. |
| 2026-12-31T06:55Z | 4BC, 2OF | `e4a26cec9e3003e591b298c56ce879334cbb4e75` | `s60_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 579 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2026-12-31T06:45Z | 4BC | Arbeitsbaum | Modultest `view: a land that was cut` ohne und mit Korrektur, je 22 Blicke zur Seite auf `howler` und `frost` vorher und nachher | PASS | Ohne 1.184 fehlende Ecken, mit 0. Das Loch bei 2240 ist zu. |
| 2026-12-31T06:15Z | 2LZD, 2OE | `433e7281b580ac7c6ee1adf3c78ddc435bcda04b` | `s60_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 578 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2026-12-31T06:15Z | 2LZD, 2OE | Arbeitsbaum | Alle 24 Orte aus Nähe und Anfahrt (GPU-Sandbox, Ultra, Tag), 35 gezielte Modultests, Typprüfung, alte Bauteile und Stoffe gegen `c43670c` | PASS | Alle zu sehen, keiner in einer Fahrbahn, alte Teile unverändert. |
| 2026-12-31T05:24Z | 2NS, 2PC, 2KZI | `8716492bf5ab0abaf29aabda4fb035b9ea4a317e` | Messlauf Ultra 1080p gegen `1184966` im Wechsel, je 15 s, GPU-Sandbox | PASS | Magma-Inferno 50,2 → 49,2 ms, Hufeisenriff 58,9 → 60,3 ms, Dünenpass 57,9 → 57,8 ms je Bild. Je ein Lauf, Ladezeit nicht gemessen. |
| 2026-12-31T05:11Z | 2KZI, 2PC | `8716492bf5ab0abaf29aabda4fb035b9ea4a317e` | `s59_gates.sh` auf der CPU-Sandbox, ohne Last daneben | PASS | Vier von vier, 576 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2026-12-31T05:03Z | 2KZI | Arbeitsbaum | Alle 13 Orte aus der Nähe (GPU-Sandbox, Ultra, Tag), 24 Modultests zur Wüste, ein neuer, Typprüfung | PASS | Keiner in einer Fahrbahn, alle zu sehen, alte Bauteile unverändert. |
| 2026-12-31T04:54Z | 2PC | `b1ddbbed05e7a9232a9f076fee79de1a756982be` | `s59_gates.sh` auf der CPU-Sandbox | FAIL | 575 Modultests und alle Strecken grün, `net` im Parallellauf nach 40 s abgebrochen (Blender lief auf demselben Rechner), einzeln danach grün. Wird mit dem nächsten Commit wiederholt. |
| 2026-12-31T04:45Z | 2PC | Arbeitsbaum | Alle zwölf Orte aus der Nähe (GPU-Sandbox, Ultra, Tag), Modultests `Aquilaris: towers`, `Aquilaris: a fork`, `Aquilaris, Oovo IV` | PASS | Keiner in einer Fahrbahn, Flöße schwimmen, alte Bauteile unverändert. |
| 2026-12-31T04:41Z | 2RC, 2QD, 2NS | `b04cbac823124f22d78a0b63cbe5246a09cb1ba8` | `s59_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 575 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2026-12-31T04:32Z | 2RC, 2QD, 2NS | Arbeitsbaum | Alle 36 Orte aus Anfahrt und Nähe (GPU-Sandbox, Ultra, Tag), Modultests `Ilum: towers`, `Oovo IV: cell towers`, `Mustafar: casting towers`, Typprüfung, alte Bauteile und Stoffe gegen den letzten Commit | PASS | Alle Orte gesetzt, keiner in einer Fahrbahn, alte Teile unverändert. |
| 2026-12-31T00:46Z | 4CE | `e023d00b16bbf2bc4476bc76a3fe7f88d5e7d68f` | Laden auf Boonta-Kessel mit beiden Workern | FAIL | 55,0 s, 15,0 s Warten auf den Fels. Gelände-Worker dort abgeschaltet. |
| 2026-12-31T02:49Z | 2MT | `7221a27b64b495fcb5c0887da645f1f3691f93ed` | `s58_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 575 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2026-12-31T02:42Z | 2MS, 2QC, 2MT | `7221a27b64b495fcb5c0887da645f1f3691f93ed` | WebGL2: Malastare-100-Sprint und Oovo-IV-Gefängnis, Nacht: Methan-Derby (GPU-Sandbox) | PASS | Belag, Bauteile und Licht wie auf WebGPU, keine Fehlermeldung. |
| 2026-12-31T02:38Z | 2MT | Arbeitsbaum | Alle zwölf Orte aus der Anfahrt (GPU-Sandbox, Ultra), Modultest `Malastare: kettles` | PASS | Alle sichtbar, keiner in einer Fahrbahn. |
| 2026-12-31T02:35Z | 2MS, 2QC | `765f236a0995d1954654e2f78b3a8c767db26629` | `s58_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 575 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2026-12-31T02:24Z | 2MS, 2QC | Arbeitsbaum | Bilder alt gegen neu an sechs Stellen (GPU-Sandbox, Ultra), Typprüfung | PASS | Fliesenmuster weg, Fahrbahn im Schatten erkennbar. WebGL2 nicht angesehen. |
| 2026-12-31T02:11Z | 4CF, 2KZH | `e28d57760903a3fa73b0e4053d167509e1fc3359` | Rundfahrt über alle 17 Strecken, je vier Blicke aus Fahrersicht (GPU-Sandbox, Ultra) | PASS | Keine Löcher, keine schwebenden Hänge, kein Schimmer. Zwei andere Mängel gefunden (2MS, 2QC). |
| 2026-12-31T02:11Z | 4CF, 2KZH | `e28d57760903a3fa73b0e4053d167509e1fc3359` | `s58_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 575 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2026-12-31T02:02Z | 4CF | `6ffbbda61bb43d548a5e3cdd0d5157e32dcbcfd4` | Ladezeit alt (`cb53874`) gegen neu im Wechsel, drei Strecken, GPU-Sandbox | PASS | 44,3 → 41,5 s, 53,0 → 48,6 s, 49,5 → 44,8 s. Ladebalken bis 8,3 % daneben, Marken danach angepasst. |
| 2026-12-31T01:55Z | 4CF | Arbeitsbaum | Prüfsummen: ein Worker gegen drei (Ultra, Node), alter gegen neuen Stand, Modultests `land:` | PASS | Boonta-Kessel, Dschungelfluss, Heulerschlucht gleich, `gleich.ts` auf Boonta-Kessel und Frostspalt-Ring gleich. |
| 2026-12-31T01:43Z | 2KZH | Arbeitsbaum | `splitter.ts` auf sieben Strecken | PASS | 238, 11, 0, 0, 113, 26 und 233 m² (Boonta, Arena, Dünenpass, Frostspalt, Heulerschlucht, Dschungelfluss, Kronendach). |
| 2026-12-31T00:55Z | 4CE | `cb53874c845d06b24a09072a29a60210220dce5f` | `s57_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 574 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2026-12-31T00:39Z | 4CE | Arbeitsbaum | Laden alt gegen neu auf zwei Strecken, `?landcheck` bei Nacht auf sechs Strecken (GPU-Sandbox, Ultra), Modultest `land: the squares` | PASS | 47,1 → 39,7 s und 47,0 → 43,1 s, Gelände überall gleich. |
| 2026-12-31T00:35Z | 4CD | `17f60a631048a9b92c5a0b681cd80efa7083de9d` | `s57_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 573 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2026-12-31T00:30Z | 4CD | `17f60a631048a9b92c5a0b681cd80efa7083de9d` | Dschungelfluss-Sprint, Welt vor dem Rennen gegen Welt nach Schaden und Neustart | PASS | Null abweichende Netze. Die beiden Netze vom ersten Lauf waren ein Fehler im Vergleich (Matrix vor dem nächsten Bild gelesen). |
| 2026-12-31T00:24Z | 4CD | `b55c60c0a100ee45c6e6114acb3397542e004218` | Knopf „Neustart“ im fertigen Spiel (`tools/harness/neustart.mjs`) | PASS | Boonta-Kessel WebGPU 3,2 und 3,1 s, Frostspalt-Ring WebGL2 5,0 und 3,6 s, Rennen läuft danach. |
| 2026-12-31T00:21Z | 4CD | Arbeitsbaum | Welt vor dem Rennen gegen Welt nach Rennen mit Schaden und Neustart, je Netz (GPU-Sandbox, Ultra) | PASS | Boonta-Kessel, Frostspalt-Ring, Dschungelfluss, Magma-Inferno, Hufeisenriff, Heulerschlucht: Daten und Bruchstücke gleich, 2,9 bis 4,6 s. |
| 2026-12-31T00:12Z | 4CD | Arbeitsbaum | Modultests `next race`, Typprüfung | PASS | Zwei neue Tests, einer über alle 17 Strecken. |
| 2026-12-31T00:11Z | 4CC | `56a38158135523878a1f63dbdb088b64e0470993` | `s57_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 571 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2026-12-31T00:00Z | 4CC | Arbeitsbaum | Laden alt gegen neu im Wechsel, zwei Strecken, 600 Bilder im Flug, Bild alt gegen neu auf WebGPU und WebGL2 (GPU-Sandbox, Ultra) | PASS | 49,2 → 46,9 s und 57,5 → 55,1 s, Balken höchstens 3,3 % neben der Zeit, Unterschiede nur bei ausgelosten Gegnern. |
| 2026-12-30T23:48Z | 4CC | Arbeitsbaum | Modultests `shader texts`, `loading bar`, `warm-up`, Typprüfung | PASS | Vier Tests, davon drei neu. |
| 2026-12-30T23:18Z | 2OD, 2SA | `28a01c9740faa40b1f3afff1d6dac4db147cbbe7` | Startanlagen bei Nacht (WebGPU), Dschungelfluss-Sprint auf WebGL2 | PASS | Sechs Bilder, keine Fehler im Protokoll. |
| 2026-12-30T23:16Z | 2OD | `28a01c9740faa40b1f3afff1d6dac4db147cbbe7` | Messlauf im fertigen Spiel, Ultra 1080p, 15 s, gegen `f387e72` | PASS | Mittel 12,6 → 13,2 Bilder/s, längstes Bild 150 → 117 ms, keine Pipeline in der Fahrt. |
| 2026-12-30T23:08Z | 2OD, 2SA | `28a01c9740faa40b1f3afff1d6dac4db147cbbe7` | `s56_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 568 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2026-12-30T23:02Z | 2OD, 2SA | `28a01c9740faa40b1f3afff1d6dac4db147cbbe7` | `npm run build` lokal (2 GB) | PASS | `dist/index.html` und `dist/landWorker-*.js`, 32 s. |
| 2026-12-30T22:58Z | 2SA | Arbeitsbaum | Bilder auf der GPU-Sandbox, Ultra, vier Strecken alt und neu, Modultest `start areas` | PASS | 15 verschiedene Anlagen, Balken und freie Fahrbahn wie verlangt. |
| 2026-12-30T22:48Z | 2OD | `438a456cfd15f08a6c413a16c4a5bbfe952b4f12` | `s56_gates.sh` auf der CPU-Sandbox | FAIL | Zwei alte Tests zu Felsrändern (`open sections`) kannten offenes Land nicht. Rennsimulation, Typen, Netz und beide Bauten grün. Tests angepasst. |
| 2026-12-30T22:44Z | 2OD | Arbeitsbaum | Modultests `Dschungelfluss`, 15 Stück, lokal | PASS | Darunter 49 Ausflüge über Land ohne Sturz, 15 Kurven ohne Vorteil durch Abkürzen. |
| 2026-12-30T22:38Z | 2OD | Arbeitsbaum | Bilder auf der GPU-Sandbox, Ultra, 20 Stellen alt und neu | PASS | Land, Ufer, Sumpf und Pfahlhäuser stimmen mit der Physik überein. Ladezeit 56,1 s gegen 53,8 s. |
| 2026-12-30T21:44Z | 4CB | `378842771c86927f010945f2711a2af597b865e6` | Messlauf im fertigen Spiel, Ultra 1080p, 15 s, gegen `aeb2421` | PASS | Längstes Bild 300 → 117 ms (Boonta-Kessel) und 267 → 117 ms (Dschungelfluss). 1-%-Wert 6,6 → 9,5 und 7,1 → 9,8. Mittel gleich (15,7 → 15,3 und 12,9 → 13,0). Keine Pipeline in der Fahrt, vorher je 14. |
| 2026-12-30T21:33Z | 4CB | `378842771c86927f010945f2711a2af597b865e6` | `s55_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 562 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2026-12-30T21:28Z | 4CB | `378842771c86927f010945f2711a2af597b865e6` | `npm run build` lokal (2 GB) | PASS | `dist/index.html` und `dist/landWorker-*.js`, 34 s. |
| 2026-12-30T21:25Z | 4CB | Arbeitsbaum | Ladezeit mit verteilten Texturen, Ultra, ohne Nebenlast | PASS | Boonta-Kessel 44,5 s, Dschungelfluss 54,7 s. Texturen Byte für Byte gleich. |
| 2026-12-30T21:23Z | 4CB | `25655ded6192f280aae681ee28cdee00a4081915` | `s55_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 561 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2026-12-30T21:14Z | 4CB | Arbeitsbaum | `ruck.js`, je 600 Bilder im Flug, Ultra, ohne Nebenlast | PASS | Boonta-Kessel: 0 langsame Bilder, längstes 54 ms (vorher 140). Dschungelfluss: 2, längstes 88 ms (vorher 133). Ladezeit unverändert 50,0 und 61,1 s. |
| 2026-12-30T21:09Z | 4CB | Arbeitsbaum | Startbild Boonta-Kessel alt gegen neu | PASS | Unterschiede nur bei Gegnern, Schatten, Lichtflecken. |
| 2026-12-30T21:01Z | 4CB | Arbeitsbaum | `?landcheck` im Browser, Ultra, alle sieben Strecken mit Schluchtplan | PASS | Worker und Seite bitgleich: Netze, Steine, Wandprofile. |
| 2026-12-30T20:53Z | 4CB | Arbeitsbaum | Ladezeit in der Prüfseite, Ultra, GPU-Sandbox, ohne Nebenlast | PASS | Boonta-Kessel 96,7 → 48,6 s, Dschungelfluss 106,9 → 58,4 s. Auf den Worker wartet die Seite 0 ms. |
| 2026-12-30T20:49Z | 4CB | Arbeitsbaum | `tools/ci/gleich.ts`, alt gegen neu: boonta, jungle, frost, dunepass | PASS | Alle Prüfsummen gleich. |
| 2026-12-30T20:25Z | 4CA | `829e9bc345a84b606916ad5bd25a9ad82348cf0f` | `s55_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 558 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2026-12-30T20:33Z | 4CA | `829e9bc345a84b606916ad5bd25a9ad82348cf0f` | `ruck.js`, je 600 Bilder im Flug, Ladezeit dazu, ohne Nebenlast | PASS | Dschungelfluss 446 → 133 ms, 7 langsame Bilder. Boonta-Kessel unverändert 140 ms, 4 langsame Bilder: Gegner hinter dem Spieler, mit 4CB behoben. Ladezeit 96,7 gegen 97,7 s. |
| 2026-12-30T16:16Z | 4CA | Arbeitsbaum | `parallel.mjs`, `build:web`, `check:net` auf der CPU-Sandbox, `npm run build` lokal | PASS | 558 Modultests, alle Strecken, Netztest. |
| 2026-12-30T16:16Z | 4CA | Arbeitsbaum | `ruck.js` am Dschungelfluss, 600 Bilder im Flug, neben laufender Prüfung | PASS | Längstes Bild 446 → 135 ms. Boonta-Kessel nicht gemessen. |
| 2026-12-30T15:58Z | 4BB | `e281a054d967558a39851df328d33ac3dc979403` | Probe im Flug (`spaet.js`): kommt Verdecktes zu spät zurück? Boonta-Kessel und Dschungelfluss, je 420 Bilder bei 60 und 200 bei 20 Bildern/s | PASS | 0, 1, 0 und 1 Bild mit einem zu späten Objekt, jeweils ein Bild lang. |
| 2026-12-30T15:55Z | 4BB | `e281a054d967558a39851df328d33ac3dc979403` | Messlauf Ultra 1920 x 1080, 15 s, gegen `61a921a`, direkt nacheinander | PASS | Boonta-Kessel 65,0 → 62,3 ms, Dschungelfluss 88,2 → 77,8 ms, gleicher Zielpunkt, keine Meldungen. 1-%-Wert 7,1 → 6,1 und 6,8 → 5,9. |
| 2026-12-30T15:43Z | 4BB | `e281a054d967558a39851df328d33ac3dc979403` | `s54_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 557 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2026-12-30T15:42Z | 4BB | `e281a054d967558a39851df328d33ac3dc979403` | Bilder alt gegen neu, Ultra: Boonta-Kessel drei Ansichten, Dschungelfluss vier bei gleicher Shaderzeit | PASS | 36 bis 54 dB, höchstens 1,06 % der Punkte über 8 Stufen. |
| 2026-12-30T15:40Z | 4BB | Arbeitsbaum | `npm run build` (nur für die Vorschau-Umgebung, keine Pflichtprüfung) | PASS | Eine Datei mit 77 MB, 25 s. |
| 2026-12-30T15:47Z | 4BB | `d37d5ef9e96ea4cc91ab1afce1a0c612461f7fb8` | Bilder alt gegen neu, fünf Ansichten, Ultra (GPU-Sandbox) | FAIL | Am Start des Boonta-Kessels fehlte ein Teil des Racer-Schattens: Die kleine Karte lag um den Physikpunkt, das Modell reicht bis 21,5 m davon weg. Karte liegt jetzt um die Mitte des Modells. |
| 2026-12-30T15:45Z | 4BB | `d37d5ef9e96ea4cc91ab1afce1a0c612461f7fb8` | `s54_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 557 Modultests, alle Strecken, Netztest, 0 geänderte Dateien. |
| 2026-12-30T04:40Z | 2S | `1e84b745b1e8a40cc391991b8c678c1268f3ff61` | je Planet eine ganze Runde mit dem Autopiloten auf WebGPU, Stufe Hoch (`runden3.sh`) | PASS | Acht von acht, kein Absturz, keine Meldung, [Bilder](docs/verlauf/2026-12-30-abnahme-teil2.md). |
| 2026-12-30T04:42Z | 2S | `1e84b745b1e8a40cc391991b8c678c1268f3ff61` | WebGL2, 12 s: `mosespa`, `howler`, `canopy`, `oovo` | PASS | Keine Fehler. Bilder über `gl.sh` angesehen, Heulerschlucht gegen `5f6be6b` verglichen: 53 dB. |
| 2026-12-30T04:34Z | 4BA | `344a9524bf4df9eee92a1860b71904b9af57fe72` | Modultest `uniforms: a value`, Typprüfung; sonst nur Dokumente | PASS | Neuer Wächtertest. |
| 2026-12-30T04:32Z | 4BA | `1e84b745b1e8a40cc391991b8c678c1268f3ff61` | Messlauf Ultra 1920 x 1080 auf der GPU-Sandbox gegen `5f6be6b` | PASS | Boonta-Kessel 168,8 → 65,0 ms, Dschungelfluss 176,6 → 94,2 ms, keine Meldungen. |
| 2026-12-30T04:27Z | 4BA | `1e84b745b1e8a40cc391991b8c678c1268f3ff61` | `s53_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 552 Modultests, 17 Strecken, Netztest, 0 geänderte Dateien. |
| 2026-12-30T04:16Z | 4BA | Arbeitsbaum | Modultests einzeln (`graphics:`, `visibility:`, `settings:`, `profile:`, `bench:`, `sight:`, `frame meter`) | PASS | 25 Tests. |
| 2026-12-30T04:12Z | 4BA | `e46a45fb581bc0eb4239317e678482e5f3b49f29` | `s53_gates.sh` auf der CPU-Sandbox | PASS | Vier von vier, 552 Modultests, 17 Strecken, Netztest, 0 geänderte Dateien. |
| 2026-12-30T04:00Z | 4BA | Arbeitsbaum | Messlauf Ultra 1920 x 1080, 15 s, GPU-Sandbox, `5f6be6b` gegen Arbeitsbaum ohne `quickDraw` | PASS | Boonta-Kessel 168,8 → 108,6 ms je Bild, gleicher Zielpunkt. |
| 2026-12-30T03:50Z | 4BA | Arbeitsbaum | Bilder alt gegen neu, fünf Ansichten, Ultra | PASS | 39 bis 45 dB. Am Start 23 dB, weil andere Gegner gelost werden, Landschaft deckungsgleich. |
| 2026-12-30T03:05Z | 2MR, 2NR, 2S | `d60d91cac901b8a1088ad7b24999baf6105415c9` | `s52_gates.sh` auf der CPU-Sandbox | PASS | Fünf von fünf, 550 Modultests, 17 Strecken, Netztest, Einzeldatei 72 MB im ersten Lauf, 0 geänderte Dateien. |
| 2026-12-30T02:55Z | 2S | Arbeitsbaum | Kontaktbogen: 17 Strecken mit je vier Blicken in Ultra auf der GPU-Sandbox | PASS | [Abnahme Teil 2](docs/verlauf/2026-12-30-abnahme-teil2.md). |
| 2026-12-30T02:45Z | 2MR, 2NR | `59adcdf1eb23203927f95c476f8c60624fecba72` | `s52_gates.sh` auf der CPU-Sandbox | PASS | Fünf von fünf, 550 Modultests, 17 Strecken, Netztest, Einzeldatei 73 MB im ersten Lauf, 0 geänderte Dateien. |
| 2026-12-30T02:45Z | 2MR, 2NR | Arbeitsbaum | Modultests einzeln (`Malastare:`, `Mustafar:`, `bridges:`, `prison`, `alts:`, `ambience: Mustafar`, `plants:`, `Aschefall`, `Magma`, `Methan`, `litter: every`, `cave:`, `drops:`), Bildbögen Ultra, Nacht, WebGL2 | PASS | Drei neue Tests. |
| 2026-12-30T02:27Z | 2MR, 2NR | Arbeitsbaum | `node tools/ci/parallel.mjs` auf der CPU-Sandbox | FAIL | 17 Strecken, Pods und Netztest grün. Zwei Modultests: ein Lichtmast an der neuen Dreiergabelung ohne Platz (behoben), weniger Spratzkegel rechts am Aschefall-Sprint, weil dort zwei Wege abgehen (Erwartung angepasst). |
| 2026-12-30T01:56Z | 2R, 2RA, 2RB | `f4ba95029134cc0bd9c2d9432aa7356d153abceb` | `s52_gates.sh` auf der CPU-Sandbox | PASS | Fünf von fünf, 547 Modultests, 17 Strecken, Netztest, Einzeldatei 58 MB im ersten Lauf, 0 geänderte Dateien. |
| 2026-12-30T01:46Z | 2R, 2RA, 2RB | Arbeitsbaum | `npm run build` in der Agenten-Sandbox (2 GB), dazu Modultests einzeln (`drops:`, `ambience: every track`, `alts:`, `Ilum:`, `roads:`, `jumps`) | PASS | Bau in 24 s im ersten Lauf, sieben Bausätze byteweise gleich. |
| 2026-12-30T01:39Z | 2R, 2RA, 2RB | `8fb78b52e0b7a52d61acad91e1b41435a5f9d661` | `s51_gates.sh` auf der CPU-Sandbox | FAIL | Zwei Modultests (`ambience: every track`, `drops:`), `npm run build` ohne Speicher. |
| 2026-12-30T01:28Z | 2R, 2RA, 2RB | Arbeitsbaum | Bildproben auf der GPU-Sandbox, Ultra | PASS | Zwölf Blicke je Strecke vorher und nachher, Starts, Wahrzeichen, Blizzard, Nacht, eine Ansicht WebGL2. |
| 2026-12-30T01:20Z | 2R, 2RA, 2RB | Arbeitsbaum | Modultests einzeln (`Ilum:`, `alts:`, `roads:`, `lanes`, `gates`, `tunnel`, `start`, `methane`, `ambience: Ilum`, `plants:`) | PASS | Zwei neue Tests. Unterwegs rot: ein Weg am See, eine Hochbahn über der Klamm, ein Linsenhaus 10 cm zu nah, alle behoben. |
| 2026-12-30T01:09Z | 2OC | `fe7ad67c92c6693e622c31ad4699451b47277239` | `s50_gates.sh` auf der CPU-Sandbox | PASS | Fünf von fünf, 545 Modultests, 17 Strecken, Netztest, 0 geänderte Dateien. |
| 2026-12-30T00:59Z | 2OC | Arbeitsbaum | betroffene Modultests einzeln (`Dschungelfluss:`, `alts:`, `water:`, `open sections:`, `prison:`, `story places:`, `Baroonda:`, `Kronendach-Ring:`, `lens:`, `plants:`) | PASS | Fünf neue Tests zum befliegbaren Fluss und zu den Wellen. |
| 2026-12-30T00:50Z | 2OC | `4b8ad11d57d89d81b9b8b07d2a27f366dd7dec6f` | `node tools/ci/parallel.mjs` auf der CPU-Sandbox | FAIL | 17 Strecken und Netztest grün, 13 Modultests rot: Flussstücke wurden als Nebenstrecken gezählt, ein Lauf nahm einer Gabelung den Weiser. Lauf gestrichen, Tests unterscheiden jetzt. |
| 2026-12-30T00:36Z | 2OC | Arbeitsbaum | Rechenprobe: Pods fliegen auf jeden der sieben Flussläufe und zurück, vorwärts und rückwärts | PASS | 21 Flüge, kein Sturz, kein Wandkontakt, größte Stufe 0,72 m, kein Land über der Flugbahn. |
| 2026-12-29T23:28Z | 2Q, 2QA, 2QB | `97610f856f1f450e8435e3eaee4c001dc9a28fca` | gates9d.sh auf der CPU-Sandbox | PASS | Fünf von fünf, 541 Modultests, 17 Strecken, Netztest. |
| 2026-12-29T23:18Z | 2Q, 2QA, 2QB | Arbeitsbaum | sechzehn Modultests einzeln (`Oovo IV:`, `detention:`, `prison`, `start areas`, `litter: every`, `materials: no material`) | PASS | Nach dem Verschieben der Wracks in der Grube. |
| 2026-12-29T23:15Z | 2Q, 2QA, 2QB | Arbeitsbaum | `node tools/ci/parallel.mjs` auf der CPU-Sandbox | PASS | 541 von 541 Modultests, 17 Strecken, Netztest. |
| 2026-12-29T23:06Z | 2Q, 2QA, 2QB | Arbeitsbaum | `node tools/ci/parallel.mjs` auf der CPU-Sandbox | FAIL | Zwei Modultests: vierter Stollen der Grube ohne Platz, Hochbrücke am Zellenhof. Hof versetzt, Sperrzonen gesetzt. |
| 2026-12-29T22:59Z | 2Q, 2QA, 2QB | Arbeitsbaum | Typprüfung, acht Modultests einzeln (`Oovo IV:`, `Aquilaris:`, `zerog:`, `detention:`, `alts:`), Bildbögen Ultra | PASS | Zellenhof danach mit Sperrzone für Stollen berichtigt. |
| 2026-12-29T22:52Z | 2Q, 2QA, 2QB | Arbeitsbaum | `node tools/ci/parallel.mjs` | FAIL | Sechs Modultests: Felsbrocken zu groß für schmalere Röhren, Zellenhof von Stollen und Gabelung getroffen, zwei Tests zählten Nebenwege fest ab. |
| 2026-12-29T21:45Z | 2P, 2PA, 2PB | `ec2b52ee582d932d7b4f0ceee5e8440650519aa7` | gates9d.sh auf der CPU-Sandbox | PASS | 539 von 539 Modultests, 17 Strecken, Netztest, harness:build, build:web, build. Alle Exit 0, 0 geänderte Dateien. |
| 2026-12-29T21:33Z | 2P, 2PA, 2PB | Arbeitsbaum | Typprüfung, `Aquilaris:` einzeln, 16 Blicke je Strecke in Ultra | PASS | 3 von 3 Modultests, keine Shader-Meldung. |
| 2026-12-29T21:35Z | 2P, 2PA, 2PB | `b2bc7cd99f23f3215aba34a6cc16177d6d78c08e` | gates9d.sh auf der CPU-Sandbox | PASS | 539 von 539 Modultests, 17 Strecken, Netztest, harness:build, build:web, build. Alle Exit 0, 0 geänderte Dateien. |
| 2026-12-29T21:30Z | 2P, 2PA, 2PB | Arbeitsbaum | Typprüfung, betroffene Modultests einzeln (`Aquilaris:`, `erosion: the road`, `litter: every`, `alts: a rival`, `materials: no material`), Bildbögen Ultra bei Tag und Nacht, drei Blicke mit WebGL2 | PASS | 16 Blicke je Strecke, keine Shader-Meldung. |
| 2026-12-29T21:19Z | 2P, 2PA, 2PB | Arbeitsbaum | `node tools/ci/parallel.mjs` | FAIL | Vier Modultests: Bogen an einer Verbreiterung (behoben), Vorsprung von genau 1,0 s an der Gabelung mit vier Wegen (Regel der Wüste übernommen), Meeresboden neben einem Weg über Wasser und 4 cm am Treibholz (Prüfung begründet angepasst). Netztest in der Zeitgrenze, nebenher liefen Bildproben. |
| 2026-12-29T20:48Z | 2OB | `ba13a1cff05d61e8e93c41a4628f1f0b489710c8` | gates9d.sh auf der CPU-Sandbox | PASS | 536 von 536 Modultests, 17 Strecken, Netztest, harness:build, build:web, build. Alle Exit 0, 0 geänderte Dateien. |
| 2026-12-29T20:37Z | 2OB | Arbeitsbaum | Typprüfung, Bildbogen Ultra mit zwölf Blicken (GPU-Sandbox) | PASS | Kernholz-Stollen, Kalkdom mit Lichtschacht, Farnklamm, Kronenpfad gesehen. |
| 2026-12-29T20:36Z | 2OB | `81ef3fe636fc97558774894cecfc8bf036e33863` | gates9d.sh auf der CPU-Sandbox | SKIP | Abgebrochen, der Stand war durch ungesicherte Änderungen überholt. |
| 2026-12-29T20:02Z | 2OB | Arbeitsbaum | betroffene Modultests einzeln (`Kronendach-Ring:`, `ambience`, `alts:`, `forks:`, `gorge`, `overhead`, `materials: no material`) | PASS | Eine Regel angepasst: Der Ring darf wie die Heulerschlucht mehr als drei Nebenstrecken haben. |
| 2026-12-29T19:52Z | 2OB | Arbeitsbaum | `node tools/ci/parallel.mjs` | FAIL | Zwei Modultests: Ausgucke und Einbaumplätze galten für das alte Land. Ausgucke im Test begründet ausgenommen, den Dörfern Platz gelassen. |
| 2026-12-29T19:36Z | 2LZC | `69cd09564034ab67cbaf94c381bd28136dc3d421` | gates9d.sh auf der CPU-Sandbox | PASS | 531 von 531 Modultests, 17 Strecken, Netztest, harness:build, build:web, build. Alle Exit 0, 0 geänderte Dateien. |
| 2026-12-29T19:17Z | 2LZC | Arbeitsbaum | Typprüfung, Bildprobe Ultra auf der GPU-Sandbox | PASS | Sechs Blicke je Eisstrecke, vorher und nachher. |
| 2026-12-29T18:42Z | 2OA | `ec332b1b59d7d4e7bed533aae554f8fdbfd1406e` | gates9d.sh auf der CPU-Sandbox | PASS | 531 von 531 Modultests, 17 Strecken, Netztest, harness:build, build:web, build. Alle Exit 0, 0 geänderte Dateien. |
| 2026-12-29T18:33Z | 2OA | Arbeitsbaum | betroffene Modultests einzeln (`Dschungelfluss`, `canyons`, `arch`, `overhead`, `strata`, `materials: no material`), Bildprobe Bogen und Wandende | PASS | 20 Prüfungen, dazu Typprüfung. |
| 2026-12-29T18:30Z | 2OA | `2df2251ba7dfacb337e8ce16e93ad4baa624a962` | gates9d.sh auf der CPU-Sandbox | PASS | 530 von 530 Modultests, 17 Strecken, Netztest, harness:build, build:web, build. Alle Exit 0, 0 geänderte Dateien. |
| 2026-12-29T18:18Z | 2OA | Arbeitsbaum | betroffene Modultests einzeln (`Dschungelfluss: its bridges`, `Dschungelfluss: what stands`, `breakage`, `rail`, `desert edges`, `materials: no material`) | PASS | 18 Prüfungen nach dem Tausch der Leitplanken, dazu Typprüfung. |
| 2026-12-29T18:16Z | 2OA | Arbeitsbaum | `node tools/ci/parallel.mjs` | PASS | 530 von 530 Modultests, 17 Strecken, Netztest, 458 s. Vor dem Tausch der Leitplanken. |
| 2026-12-29T17:56Z | 2OA | Arbeitsbaum | `node tools/ci/parallel.mjs` | FAIL | Zwei Modultests: Ausgucke und Flusspunkte der Erosionskarte. Beide galten für das alte Land, angepasst und im Test begründet. |
| 2026-12-29T18:10Z | 2OA | Arbeitsbaum | Bildproben auf der GPU-Sandbox: Tag, Nacht, Regen, WebGL2 | PASS | 16 Stellen vorher und nachher, rund 60 weitere. |
| 2026-12-29T18:00Z | 2OA | Arbeitsbaum | Typprüfung, `npm run build`, Bildproben auf der GPU-Sandbox | PASS | Einzeldatei 41,9 MB. Zwischenstand, Pflichtlauf folgt. |
| 2026-12-29T17:25Z | 2KZE | `04237b9318a4bc411ab22e10f2636964f76a3121` | Bildprobe Dünenpass, Ultra, Cockpithöhe | PASS | Rippelsand mit Korn, kein Fell. |
| 2026-12-29T16:51Z | 2KZE | `04237b9318a4bc411ab22e10f2636964f76a3121` | gates9d.sh auf der CPU-Sandbox | PASS | 525 von 525 Modultests, 17 Strecken, harness:build, build:web, build. Der Netztest riss im Parallellauf die Grenze von 40 s, einzeln im selben Lauf Exit 0. 0 geänderte Dateien. |
| 2026-12-29T16:51Z | 2LT bis 2LZB | `69bd4f4b0b66c24cb3f0c2871eb315c3e05a9276` | Bildproben auf der GPU-Sandbox: WebGL2, Schneesturm, Nacht | PASS | 12 Blicke, keine Meldungen außer Leistungshinweisen des Treibers. |
| 2026-12-29T16:39Z | 2LT, 2LV, 2LZB | `69bd4f4b0b66c24cb3f0c2871eb315c3e05a9276` | gates9d.sh auf der CPU-Sandbox | PASS | 524 von 524 Modultests, 17 Strecken, Netztest, harness:build, build:web, build. Alle Exit 0, 0 geänderte Dateien. |
| 2026-12-29T16:39Z | 2LT, 2LV, 2LZB | Arbeitsbaum | betroffene Modultests einzeln (`Ando Prime`, `Heulerschlucht`, `Frostspalt`, `alts:`, `snow:`, `story`, `materials: no material`) | PASS | 35 Prüfungen, dazu Typprüfung. |
| 2026-12-29T16:24Z | 2LT, 2LV | Arbeitsbaum | `node tools/ci/parallel.mjs` | FAIL | Zwei Modultests: Pulverfeld von 30 Stützstellen in einer Mündung, höchstens drei Nebenstrecken. Danach noch: Brücken nur 4 bis 6 % kürzer. Behoben mit Mindestlänge und anderen Wegen. |
| 2026-12-29T15:52Z | 2LW-2LZA | `f2b7f3137b6702895b9de4685ac0d308726dc5ce` | gates.sh auf der CPU-Sandbox | PASS | 522 von 522 Modultests, 17 Strecken, Netztest, harness:build, build:web, build. Alle Exit 0, 0 geänderte Dateien. 464 s. |
| 2026-12-29T15:52Z | 2LZA | Arbeitsbaum | acht betroffene Modultests einzeln (`snow:`, `finer snow`, `materials: no material`, `Heulerschlucht: fangs`, `furrow`, `surface`, `glint`, `textures`) | PASS | 27 Prüfungen, dazu Typprüfung. Zu `glint` gibt es keinen Test. |
| 2026-12-29T14:33Z | 2LW-2LZ | `2d16834042031bcbeec66ce8520a9a5a8bc81c1c` | gates.sh auf der CPU-Sandbox | SKIP | Nicht gelaufen, abgelöst durch den Lauf auf dem nächsten Commit. |
| 2026-12-29T14:28Z | 2LX | Arbeitsbaum | `npm run build` in der Agenten-Sandbox (2 GB), vorher und nachher | PASS | Vorher Abbruch an der Speichergrenze und zweiter Anlauf, 79 s. Jetzt 24 s ohne Neustart, Ergebnis byteweise gleich. |
| 2026-12-29T14:23Z | 2LW-2LZ | `449f11a85d2c928a7168e4a6247145b7c86c7adf` | gates.sh auf der CPU-Sandbox | FAIL | 1 Modultest: `Heulerschlucht: fangs, mine and pass`, „Eiszunge is missing“. Die übrigen vier Prüfungen Exit 0. Der Test war veraltet, siehe 2LZA. |
| 2026-12-29T14:20Z | 2LW-2LZ | `e1dec216156d906ead528cdfcde8eb514453df24` | gates.sh auf der CPU-Sandbox | FAIL | 521 von 522 Modultests, die übrigen vier Prüfungen Exit 0. `erosion: the road`: höchste Kette am Frostspalt-Ring 719 m, erlaubt waren 620 m für alle Welten. Eis hat jetzt 900 m, die Werte an Bahn und Seen sind in Ordnung. |
| 2026-12-29T14:02Z | 2LW-2LZ | Arbeitsbaum | acht betroffene Modultests einzeln | PASS | Seitenschlucht, Lawine und Nische, Bauten je Strecke, Tunnelwand, Speicherschlüssel, Mündungen, Brückenwände. |
| 2026-12-29T14:01Z | 2LW-2LZ | Arbeitsbaum | `node tools/ci/parallel.mjs` | FAIL | 519 von 522. Seitenschlucht: Gegner kam ohne die Klamm davor zu schnell an, Klamm wieder in alter Länge. Heulerschlucht ohne Lawine und Nische, wird jetzt zuerst gesucht. Gipfel im Mittel 125 m, angehoben. |
| 2026-12-29T13:46Z | 2LW-2LZ | Arbeitsbaum | `node tools/ci/parallel.mjs` | FAIL | 515 von 518. Beide Strecken teilten sich sechs Bauteile, dazu Seitenschlucht und Lawine wie oben. |
| 2026-12-29T05:49Z | 2LS | `97356b7315ff6361ed87fdce8cb0fba347f1255b` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 518 Modultests, alle Strecken, Relay, HTTP 200, Arbeitsbaum unverändert. |
| 2026-12-29T05:48Z | 2LS | Arbeitsbaum | Kluftnester gezählt und über den Fahrbahnen gemessen, sieben betroffene Modultests | PASS | Sechs Nester, keines über einer Bahn. Mit dem festen Abstand aus `4986e58` stand gar keines mehr. |
| 2026-12-29T05:43Z | 2LS | `4986e58219a2960efcfbf33fa800e3f7b1c7bed3` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 518 Modultests, alle Strecken, Relay, HTTP 200, Arbeitsbaum unverändert. |
| 2026-12-29T05:40Z | 2LS | Arbeitsbaum | Höhe aller neuen Bauten über allen Fahrbahnen, gemessen in der fertigen Szene (Ultra) | PASS | Tore ab 15,2 m, Hörner ab 31 m, Gleiter ab 48 m. Kein Nest über einer Bahn. |
| 2026-12-29T05:32Z | 2LS | `b51c1ebe1a9a87a1cdf8a7023f14ffa1a9a8db20` | dieselbe Messung | FAIL | Ein Kluftnest ragte bei Sample 792 in den Fahrbahnrand. Behoben mit fester Mindestbreite, siehe oben. |
| 2026-12-29T05:37Z | 2LR-2LU | `b51c1ebe1a9a87a1cdf8a7023f14ffa1a9a8db20` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 518 Modultests, alle Strecken, Relay, HTTP 200, Arbeitsbaum unverändert. |
| 2026-12-29T05:32Z | 2LR-2LU | Arbeitsbaum | `ONLY=` für sieben betroffene Testgruppen auf der CPU-Sandbox | PASS | 19 Modultests: Schnee, Erzählorte, Eiswelt, Frostspalt-Ring, Heulerschlucht, Ando Prime, Gabelungen. |
| 2026-12-29T05:24Z | 2LR-2LU | Arbeitsbaum | Volllauf `parallel.mjs` auf der CPU-Sandbox | FAIL | 513 von 517 Modultests, alle Strecken, Pod-Audit und Relay grün. Vier rot: Eisfall im Pulverschneefeld, Lücke ohne Blickfang, Lawine, Klareis am Pistenrand. Behoben. |
| 2026-12-29T05:22Z | 2LR-2LU | Arbeitsbaum | Bildproben in Ultra: 12 bis 16 Blicke je Strecke in vier Runden, dazu Bauten aus der Nähe, Brücken, Nacht | PASS | 0 Shaderfehler. |
| 2026-12-29T04:41Z | 2KZG | `a7dbb8e24d999f912bad5460d047d62c43a7b505` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 517 Modultests, alle Strecken, Relay, HTTP 200, Arbeitsbaum unverändert. |
| 2026-12-29T04:29Z | 2KZG | Arbeitsbaum | Bildproben in Ultra, sechs Blicke bei Sample 6.440 bis 6.510, vorher und nachher | PASS | Vorher Wand auf fünf von neun Blicken, nachher auf keinem. Stufe 2 war nie betroffen. |
| 2026-12-29T04:33Z | 2KZG | Arbeitsbaum | `ONLY="near ground"`, neuer Test für Fenster von 20 bis 160 Ecken | PASS | Alle Ecken am richtigen Platz. Ohne `WRAP_HALF` findet der Test über 100 falsche Linien. |
| 2026-12-29T03:37Z | 2KZD-2KZF | `0d1b108b03d572a6c66a6b27a908985993c5fec8` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 516 Modultests, alle Strecken, Relay, HTTP 200, Arbeitsbaum unverändert. |
| 2026-12-29T03:28Z | 2KZD | Arbeitsbaum | Bildproben in Ultra (Geometriestufe 3): neun Blicke, dazu neun bei Nacht und im Sandsturm in Stufe 2 | PASS | Felsspitze der Arena-Gabelung geschlossen, Weiser nachts lesbar. |
| 2026-12-29T03:15Z | 2KZD-2KZF | `997985df6e98425e092f45c72b6347015e84d32d` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 516 Modultests, alle Strecken, Relay, HTTP 200, Arbeitsbaum unverändert. |
| 2026-12-29T03:05Z | 2KZF | Arbeitsbaum | `ONLY="fork marks"`: Standort, Sicht und Wandkrone | PASS | 8 Weiser, alle aus drei Entfernungen frei. Grobes Land über der Krone an 3 bis 4 % der Stellen, vorher 17 % (Boonta-Kessel). |
| 2026-12-29T03:05Z | 2KZD, 2KZE | Arbeitsbaum | Bildproben: 18 Blicke auf drei Strecken, dazu alle Weiser aus 110 und 45 m | PASS | Keine Meldungen im Browser. |
| 2026-12-28T23:22Z | 2KZ | Arbeitsbaum | `npm run build` in der Agenten-Sandbox (2 GB), dazu ein erzwungener Abbruch mit `BUILD_HEAP=350` | PASS | Vorher brach einer von drei Läufen an der Speichergrenze ab. Jetzt folgt ein neuer Lauf, beide Proben Exit 0. |
| 2026-12-28T23:16Z | 2KZ-2KZC | `08187e61e396ef07d8f2c6de3a6cbf13e1a0cba5` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 513 Modultests, alle Strecken, Relay, HTTP 200, Arbeitsbaum unverändert. |
| 2026-12-28T23:12Z | 2KZA | Arbeitsbaum | `ONLY="desert lanes" npm run check:unit` | PASS | Neuer Test: Brücken und Ränder lassen jede Fahrbahn frei, auch an Mündungen. Weist den Fehler ohne `cutBuilt` nach. |
| 2026-12-28T23:09Z | 2KZ-2KZC | `8fad73a16d0254cae7513e22c26a1664ebd93a32` | gates.sh auf der CPU-Sandbox | FAIL | 512 Modultests, alle Strecken, harness, web, build und `check:net` einzeln grün. Im Parallellauf riss nur `net` die Grenze von 40 s unter Last. Wiederholung auf dem nächsten Commit. |
| 2026-12-28T23:01Z | 2KZ-2KZC | Arbeitsbaum | Bildproben: 40 Blicke je Strecke, Mündungen, Einfahrten, Tore, Quartier Tag und Nacht | PASS | [Vergleich](docs/verlauf/2026-12-28-wueste-nachtrag-2/vorher_nachher.jpg). 0 Seitenfehler. |
| 2026-12-28T22:58Z | 2KZA | Arbeitsbaum | `frei.js`: Fahrbahnen aller Wege, drei Strecken | PASS | Kein Gelände, keine Brücke. Übrig: gewollte Hindernisse, Rand der Startanlage der Arena bei Sample 72 (Bestand). |
| 2026-12-28T22:58Z | 2KZC | Arbeitsbaum | `npm run build` in der Agenten-Sandbox (2 GB) | PASS | 34,3 MB, 24 s. |
| 2026-12-28T22:50Z | 2KZA | Arbeitsbaum | `frei.js` und Bild bei Sample 5.608 | FAIL | Felsvorhang vor sieben Tunneleinfahrten (`sealLand` schloss die Stirn der neuen Felsdecke), Brückenteile an sieben Mündungen. Beides behoben. |
| 2026-12-28T22:28Z | 2KZA | Arbeitsbaum | Bild der Arena bei Sample 1.928 | FAIL | Splitter in der Wand neben einer Brücke. Behoben durch Sattel je Querschnitt. |
| 2026-12-28T22:33Z | 2KZ-2KZC | Arbeitsbaum | Modultests canyons, desert, bridges, terrain, gate, story places, ambience, intro | PASS | Rund 90 Tests grün. |
| 2026-12-28T22:16Z | 2KZ | Arbeitsbaum | Messung an der fertigen Szene, drei Strecken, rund 6.400 Körper | PASS | Kein Tafelberg, kein Haus, kein Wrack hängt. Vorher am Dünenpass 32 von 131, bis 129 m. |
| 2026-12-28T21:08Z | 2KW-2KY | `dc7e23f8574e507cf834d0699fb0184f532b9022` | Bildzeit Boonta-Kessel gegen `2433ac7`, fünf Stellen, zwei Runden | PASS | 56,8 statt 55,2 ms, Streuung bis 14 ms: kein messbarer Unterschied. Ersetzt die Messung vor 2KY. |
| 2026-12-28T20:55Z | 2KW-2KY | `dc7e23f8574e507cf834d0699fb0184f532b9022` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 512 Modultests, alle Strecken, Relay, HTTP 200, Arbeitsbaum unverändert. |
| 2026-12-28T20:55Z | 2KY | Arbeitsbaum | `npm run build` in der Agenten-Sandbox mit 2 GB, Teile im Browser und in Node ausgepackt | PASS | 33,7 MB, Exit 0. Jedes Teil Byte für Byte gleich, 0 fehlerhafte Ecken. |
| 2026-12-28T20:48Z | 2KW-2KY | `ef55c223b4f8e1b203c0b16bf54a42e674a3abbf` | gates.sh auf der CPU-Sandbox | SKIP | Nach vier Minuten abgebrochen, weil `npm run build` in der Agenten-Sandbox (2 GB, Node 20) auf diesem Stand scheiterte. Ersetzt durch den nächsten Commit. |
| 2026-12-28T20:48Z | 2KY | Arbeitsbaum | `npm run build`, dazu Modultests gorge marks, desert, canyons, ambience, story places, overheads, `check:net` | PASS | 36,0 MB, Exit 0, 16 Modultests grün. |
| 2026-12-28T20:48Z | 2KY | Arbeitsbaum | Volllauf auf der CPU-Sandbox | FAIL | `gorge marks`: Spanten der Kielgasse bis 0,7 m über dem Pistenrand, behoben. `net`: Zeitüberschreitung unter Last durch Bildproben, einzeln grün. |
| 2026-12-28T20:48Z | 2KY | Arbeitsbaum | Bildproben: zehn Nebenstrecken, Wahrzeichen aus der Nähe, Nacht auf drei Strecken, Sandsturm am Dünenpass | PASS | Joch der Klangrohre hing links frei, behoben. |
| 2026-12-28T20:28Z | 2KW, 2KX | `de39c2a9271713ae1d03e7f9394f83011a55f0cf` | gates.sh auf der CPU-Sandbox | FAIL | 511 Modultests, Strecken, harness, web und net grün. `npm run build` Exit 1: Speichergrenze 1.100 MB, Einzeldatei 37 MB. Wrack verkleinert, siehe 2KY. |
| 2026-12-28T20:28Z | 2KW, 2KX | Arbeitsbaum | `node tools/ci/parallel.mjs` auf der CPU-Sandbox | PASS | 511 Modultests, Pod-Audit, alle Strecken, Relay, 291 s. |
| 2026-12-28T20:28Z | 2KW, 2KX | Arbeitsbaum | Bildproben auf der GPU-Sandbox: 18 Stellen je Runde aus Fahrersicht, Gabelungen, Brücken, Wrack | PASS | Kein schwebender Fels, 0 Shaderfehler. [Bericht](docs/verlauf/2026-12-28-wueste-nachtrag.md) |
| 2026-12-28T20:28Z | 2KW, 2KX | Arbeitsbaum | Bildzeit Boonta-Kessel gegen `2433ac7`, fünf Stellen, zwei Runden | PASS | Im Mittel 47,7 statt 52,5 ms. |
| 2026-12-28T20:28Z | 2KW | Arbeitsbaum | erster Volllauf | FAIL | `ambience`: keine Ausgucke im Boonta-Kessel, das Plateau beginnt 8 m weiter hinten. Abstand 37 statt 28 m. Davor `canyons`: 7 Punkte eines Felsfußes auf einer Straße, zwei weitere Prüfpunkte je Wand. |
| 2026-12-28T20:28Z | 2KS-2KV | `2433ac7f5358ae7262d63553e891ee3dc38c9abe` | Bildproben auf der GPU-Sandbox, 36 Stellen | FAIL | Asphalt und Leitplanken auf allen Brücken, glatte Gräben, Zacken an Gabelungen, Splitter in Wänden. Behoben in 2KW. |
| 2026-12-28T20:28Z | 2KS-2KV | `2433ac7f5358ae7262d63553e891ee3dc38c9abe` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 509 Modultests, alle Strecken, Relay, HTTP 200, Arbeitsbaum unverändert. |
| 2026-12-28T07:57Z | 2KS-2KV | `34d0b8b971e1e5c495e8e761638f2a3072d1a03a` und `turnGuides.ts` | lokal: `ONLY=` für alts, forks, bridges, canyons, desert, story places, intro, open sections, terrain, walls, shortcut | PASS | Rund 70 Modultests, zwei Geländetests nach Korrektur im zweiten Lauf. |
| 2026-12-28T07:57Z | 2KS-2KV | `34d0b8b971e1e5c495e8e761638f2a3072d1a03a` | lokal: `sim.mjs`, `shaderlimits.mjs` (desert, mesa), `npm run build` | PASS | Keine Havarie, 14 und 15 von 16 Texturen, eine Datei mit 34,9 MB. |
| 2026-12-28T07:57Z | 2KS-2KV | `42b1cee` | lokal: `npm run check` | BLOCKED | Nach rund zehn Minuten wegen Speichermangel beendet (Exit 137), kein Ergebnis. Auf der CPU-Sandbox wiederholen. |
| 2026-12-28T05:12Z | 2KR, 2O | `0c55ae7264c2cc4878672249d8cd10fa744f0830` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 505 Modultests, alle Strecken, Relay, HTTP 200, Arbeitsbaum unverändert. |
| 2026-12-28T05:10Z | 2KR, 2O | Arbeitsbaum | `node tools/ci/parallel.mjs` auf der CPU-Sandbox | PASS | 505 Modultests, Pod-Audit, alle Strecken, Relay, 290 s. |
| 2026-12-28T04:58Z | 2KR, 2O | `99563660837f421da5accc898c43db2e641fad12` | gates.sh, dazu die vollständige Fehlerliste | FAIL | Fünf Tests: `overheads`, `jump`, `alts` (schmalere Piste), Dünen des Dünenpasses, Ausgucke. Boonta-Kessel wieder in alter Breite, Stollen der Arena mit 22 statt 17, Schwelle der Dünen 34 m, Masten 28 m hinter dem Rand. |
| 2026-12-28T04:40Z | 2KR, 2O | `abaa1934b39310a067dc66416d1f474d6240c603` | gates.sh auf der CPU-Sandbox | FAIL | `plants: nothing grows`: Der Test kannte die Hängeliane an Bäumen nicht (`hang`, aus 2O). Test ergänzt, übrige vier Prüfungen Exit 0. |
| 2026-12-28T04:33Z | 2KR | Arbeitsbaum | Bildzeit Boonta-Kessel, fünf Stellen, gegen `3057374` (Radeon Pro VII, 1280 x 720) | PASS | 9 bis 22 % mehr in Runde 1, Runde 2 mit Fremdlast nicht gewertet. |
| 2026-12-28T04:38Z | 2KR | Arbeitsbaum | Bildproben der drei Strecken: 47 Stellen am Tag, Einführungsflug, Nacht (Arena), Abend (Dünenpass), Sandsturm (Boonta-Kessel, Dünenpass) | PASS | 0 Fehler. [Bericht](docs/verlauf/2026-12-28-tatooine-remake.md) |
| 2026-12-28T04:17Z | 2KR | `ba3a55dea87a341fd510e51154f150bbcbb26fd9` | gates.sh auf der CPU-Sandbox | FAIL | `story places`: leere Strecken von 412 bis 1.290 m, Wahrzeichen waren dem Test unbekannt. Behoben in `abaa193`. |
| 2026-12-28T04:06Z | 2KR | `c05d93bbe42c8b409341252c1437f1d45acba94a` | gates.sh auf der CPU-Sandbox | FAIL | `forks`: Schuttfuß hob das Gelände über die Piste. Behoben in `ba3a55d`. `plants` grün. |
| 2026-12-28T00:46Z | 2O | Arbeitsbaum | Bildproben jungle und canopy: Tag, Morgennebel, Nacht (WebGPU, Radeon Pro VII) | PASS | 18 Bilder, 0 Meldungen. [Bericht](docs/verlauf/2026-12-28-baroonda.md) |
| 2026-12-27T23:39Z | 2NB | `e305e11df90c5d5bad188fe2e3e8e21242d16714` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 502 Modultests, alle Strecken, Relay, HTTP 200, Arbeitsbaum unverändert. |
| 2026-12-27T21:58Z | 2NA | `91471bbc12965e2753f6912d6ef62a038d701f2c` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 498 Modultests, alle Strecken, Relay, HTTP 200, Arbeitsbaum unverändert. |
| 2026-12-27T21:29Z | Teil 3 | Merge `49254e7` in `b5e6148`, nicht veröffentlicht | Fünf Pflichtprüfungen auf der CPU-Sandbox | PASS | 556 Modultests, 334 s. |
| 2026-12-27T20:06Z | 2N | `49254e78cd9b249630112a83098ac3081a50e8fc` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 495 Modultests, 17 Strecken, Relay, HTTP 200, 0 geänderte Dateien. |
| 2026-12-27T18:34Z | 2MB | `e9ba7cfb295fa672f51febc148bbb92fc77a130b` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 493 Modultests, 17 Strecken, Relay, HTTP 200, 0 geänderte Dateien. |
| 2026-12-27T16:09Z | 2MA | `14c2b8fc3d60e8ca682eb9cbee93f40bf51acca6` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 487 Modultests, 17 Strecken, Relay, HTTP 200. |
| 2026-12-27T15:17Z | 2M | `eebb3f130d08207192b6b4a80789e9dcfdb15b47` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 483 Modultests, 17 Strecken, Relay, HTTP 200. |
| 2026-12-27T15:07Z | 2LB | `7d4c1fbd17a975bd8510092b18d0a13c557d2b06` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 481 Modultests, 17 Strecken, Relay, HTTP 200. |
| 2026-12-27T14:46Z | 2L | `a40ed55b8accf107062b77622303f4b24d0b2473` | Staub bei Nacht, boonta, 64 m/s (Bitte von Agent 1) | PASS | Ausgefranste, matte Schwaden, keine runden Bällchen. |
| 2026-12-27T05:30Z | 2L, 2LA | `e58e4f4c2dafe52cf68b3cdd2715bb50c039afc0` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 477 Modultests, 17 Strecken, Relay, HTTP 200. |
| 2026-12-27T06:00Z | 2LA | `e58e4f4c2dafe52cf68b3cdd2715bb50c039afc0` | Bildproben frost, Tag, Schneefall, Nacht, WebGPU auf der Radeon Pro VII, `sh=3&tex=1024&aa=smaa` | PASS | 0 Meldungen. Kloster, Galerien, Höhle, Seitenspalte, Eisfall in drei Stufen. [Bericht](docs/verlauf/2026-12-27-frostspalt.md) |
| 2026-12-27T03:50Z | 2KC | `b3a6894a86ff384fd920150c8a2fa01dc8bfd6a6` | gates.sh auf der CPU-Sandbox | PASS | parallel.mjs 260 s, 471 Modultests, 17 Strecken, Relay, HTTP 200, alle Exit 0, 0 geänderte Dateien. |
| 2026-12-27T02:27Z | 2KB | `e9532c74e46c2efaa533c4e601f96654eb3a7515` | gates.sh auf der CPU-Sandbox | PASS | parallel.mjs 268 s, 17 Strecken, Relay, HTTP 200, alle Exit 0, 0 geänderte Dateien. |
| 2026-12-27T02:14Z | 2KA | `9ab011e685c17f05cd698c175405b45eb44ac743` | gates.sh auf der CPU-Sandbox | PASS | 466 Modultests, 17 Strecken, Relay, HTTP 200, alle Exit 0. |
| 2026-12-27T01:21Z | 2K | `27ede01394ffaee6e506d8dcc5bf10e4624e2961` | gates.sh auf der CPU-Sandbox | PASS | 464 Modultests, 17 Strecken, Relay, HTTP 200, alle Exit 0, 0 geänderte Dateien. |
| 2026-12-27T01:13Z | 2K | `27ede01394ffaee6e506d8dcc5bf10e4624e2961` | vielewelt.sh: drei Strecken mittags, dazu Abend, Nacht, Sandsturm, WebGL2, `sh=2&tex=1024&rs=1&aa=smaa`, Radeon Pro VII | PASS | 0 Shader- und Konsolenfehler. |
| 2026-12-27T01:08Z | 2K | `27ede01394ffaee6e506d8dcc5bf10e4624e2961` | anaus.sh: Pod auf boonta mit und ohne Nebensonne | PASS | Zweiter Schatten sichtbar. Nebensonne 1,54 gegen Hauptsonne 3,87, Winkel 9°. |
| 2026-12-27T00:58Z | 2J | `bed17d81db29ac73fea76d95cf1ba898c605e265` | parallel.mjs auf dem Baum dieses Commits (dazu nur die Prüfskripte), harness:build, build:web, check:net, build | PASS | 461 Modultests, 26 Modelle, 17 Strecken, HTTP 200, 258 s. |
| 2026-12-27T00:04Z | 2F | `04f68eba00420d3a15eb9e7e4eaf0dbef60fc46e` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 456 Modultests, 17 Strecken, HTTP 200, 718 s. |
| 2026-12-26T22:48Z | 2A | `e77f56b808dc744415be98c99a4d25f526a2efa9` | gates.sh auf der CPU-Sandbox, Werte der Simulation gegen `95822ee` | PASS | Alle fünf Exit 0: 455 Modultests, 17 Strecken, HTTP 200, 717 s. 164 Zeilen der Simulation gleich. |
| 2026-12-26T22:15Z | 2I | `95822ee56594ad96abf2f62ca671916f3249ca93` | gates.sh auf der CPU-Sandbox: npm run check, harness:build, build:web, check:net, build | PASS | Alle Exit 0: 451 Modultests, 17 Strecken, HTTP 200, 658 s. |
| 2026-12-26T21:20Z | 2H | `caed6d816327fee6b41e9a38d3d4b4abbef74908` | gates.sh auf der CPU-Sandbox: npm run check, harness:build, build:web, check:net, build | PASS | Alle Exit 0: 450 Modultests, 17 Strecken, gleiche Trümmerlage auf zwei Rechnern, HTTP 200, 662 s. |
| 2026-12-26T20:46Z | 2G | `a8b40a4d690e8e73b0b062d8e3c54f8f1e602d54` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 443 Modultests, 26 Modelle, 17 Strecken, Relay, HTTP 200. |
| 2026-12-26T15:21Z | 2E | `ae7731c4f7ee1f9c369b815f26dd1056d1699b1b` | gates.sh auf der CPU-Sandbox | PASS | Alle Exit 0: 439 Modultests, 26 Modelle, 17 Strecken, Relay, HTTP 200. |
| 2026-12-26T13:30Z | 2D | `14c2b8fc3d60e8ca682eb9cbee93f40bf51acca6` | Lückenmessung im Spiel: `jungle`, `canopy`, `aquilaris`, `howler` | PASS | 0 Abschnitte über 400 m. |
| 2026-12-26T12:26Z | 2C | `754351989bae7d2a59375bb064c493fb2585f390` | npm run check, harness:build, build:web, check:net, build (CPU-Sandbox) | PASS | Alle Exit 0: 432 Modultests, 17 Strecken, 26 Modelle, Relay, HTTP 200. |
| 2026-12-26T03:45Z | 2B | `ef543a92c22bde240d27451d27daca84fe3cbce6` | npm run check, harness:build, build:web, check:net, build (CPU-Sandbox) | PASS | Alle Exit 0: 430 Modultests, 17 Strecken, HTTP 200, 589 s. |
| 2026-12-26T02:06Z | 1P | `bbf2931efea89be5615d4e4e12c78167d96effed` | npm run check, harness:build, build:web, check:net, build (CPU-Sandbox, zwei Läufe) | PASS | Alle Exit 0: 425 Modultests, 17 Strecken, HTTP 200. |
| 2026-12-26T00:48Z | 1O | `c5b0d020c3868c7d1a4d13c7edda1c140b21f65d` | npm run check, harness:build, build:web, check:net, build (CPU-Sandbox) | PASS | Alle Exit 0: 422 Modultests, 17 Strecken, HTTP 200, 372 s. |
| 2026-12-26T00:32Z | 1L | `c62906e7865419e689c153a59d4efa622ba807f1` | npm run check, harness:build, build:web, check:net, build (CPU-Sandbox) | PASS | Alle Exit 0: 420 Modultests, 17 Strecken, HTTP 200. |
| 2026-12-25T23:17Z | 1K | `de7f963ea41de77a12a61fd8079008969a744640` | npm run check, harness:build, build:web, check:net, build (Render-Sandbox) | PASS | Alle Exit 0: 416 Modultests, 17 Strecken, HTTP 200. |
| 2026-12-25T22:58Z | 1J | `d7fc2fae60d867a4d4a4ec66560342d968a94d57` | npm run check, harness:build, build:web, check:net, build (Render-Sandbox) | PASS | Alle Exit 0: 415 Modultests, 17 Strecken, Relay, HTTP 200. |
| 2026-12-25T22:34Z | 1I | `982b0149b52d29656120fad713f2626af1e257a1` | npm run check, harness:build, build:web, check:net, build (Render-Sandbox) | PASS | Alle Exit 0: 414 Modultests, 17 Strecken, Relay, HTTP 200. |
| 2026-12-25T21:28Z | 1H | `e51f41c` | npm run proben 1H, RTX 4090, 2560 x 1440 (Auftraggeber) | PASS | Material-Kern 0,22 ms (Richtwert 1,0 ms). Ganzes Bild 23,5 ms: Vorpass 6,3, Hauptbild mit Schatten 13,2, Rest 4,1. |
| 2026-12-25T16:40Z | 1G | `a1efca349cc118ce59846650a24c008bf5099e64` | npm run proben 1G auf der RTX 4090 des Auftraggebers, 2560 x 1440, 320 Messungen | PASS | Luft 0,17 ms (Strahlen allein 0,17, Unterschied des ganzen Bilds 0,10), Grenze 1,2 ms. Ganzes Bild 20,8 ms. [Werte](User_Uploads/Bildproben/26122517/proben.json) |
| 2026-12-25T16:42Z | 1F | `a0f9938084a290757ff59b75f08f23b1a55a9050` | proben.mjs 1F --nur zeiten --software --rs 0.2, ganzer Tag | PASS | Überblendung 0,04 EV in 0,5 s, Grenze 0,3 EV. |
| 2026-12-25T16:09Z | 1M | `7f80819949b86ab35f837cde0da512b2e7583b6a` | proben.mjs 1M --software --rs 0.35 | PASS | Eigener Pod behält 97 % seiner Kanten bei 500 km/h, Boden in Fahrtrichtung 46 %. |
| 2026-12-25T15:54Z | 1D | `7f80819949b86ab35f837cde0da512b2e7583b6a` | proben.mjs 1D --software --rs 0.35 | PASS | Flächen in der Sonne 1,56 %, im Schatten 5,9 %. |
| 2026-12-24T19:50Z | 1N | `348e95503778cb63b2ec6545d3b3f79c413ae12d` | npm run check im sauberen Checkout | PASS | 407 Modultests, 26 Modelle, 17 Strecken, Relay, Exit 0. Streckenwerte gleich `73eb6fb`. |
| 2026-12-24T18:35Z | 1E | `73eb6fb1a9a32523cf9308d6815bc43e032f3eb8` | npm run check im sauberen Checkout (Baum gleich `3c051c4`) | PASS | 17 Strecken, 26 Modelle, Relay, Exit 0. Gilt auch für 1D. |
| 2026-12-24T17:04Z | 1C | `6381969006100b15a44300ba851eb7bb844fedb4` | Prüfseite boonta, `engine=next` mit TRAA auf WebGL2, Startplatz | PASS | 202 Pipelines, keine Konsolen- oder Shadermeldung. |
| 2026-12-24T16:44Z | 4A | `25d91d54ca64038a50282bb2f3420c7e4000021e` | Zwei Messläufe hintereinander im Browser (`next`, WebGPU, 0,1 s) | PASS | Zielpunkte 206,0 und 205,2 m. GPU gesamt 3440 und 3361 ms, 2,3 % Abweichung auf dem Software-Renderer. Keine Pipeline nachgebaut. |
| 2026-12-24T16:15Z | 1B | `21a93eaefad6b00751e1cddebad369f4ae102d4b` | Alte gegen neue Kette auf r188, `engine=classic`, Startplatz | PASS | 97,9 % der Pixel gleich, Rest höchstens 1 von 255. `next` gegen `classic`: höchstens 8, Mittel 0,11. |
| 2026-12-24T09:00Z | 1A | `d6451fc3f7ee0275eaa54b4a8c0c641776ae2584` | node tools/harness/ref.mjs boonta in sauberem Klon | PASS | Vier Ansichten in einem Lauf, Exit 0, 0 Meldungen, 767 s. |

## PROBLEMS/LIMITS

- **Bildrate, noch offen (30.12.2026):** keine Verdeckungsprüfung, ferne Schattenkarte jedes zweite Bild vollständig neu, 17 Pipelines entstehen am Boonta-Kessel erst in der Fahrt (Ruckler bis 0,3 s), Extrem nicht gemessen. Reihenfolge im [Bericht](docs/verlauf/2026-12-30-bildrate.md).
- **Arbeitsordner zu groß (30.12.2026):** 116 MB ohne `.git`, 97 MB `.git` bei einem Commit. Nach einem Neustart fehlt `.git`: flach klonen, in ein eigenes Verzeichnis, dann vergleichen.
- **Erledigt: zwei Sitzungen als 9D (30.12.2026):** Seit 01:40 UTC arbeitet nur noch Sitzung 52. Eine zweite Sitzung arbeitete ab etwa 00:26 UTC in `/root/w9d` ebenfalls an Issue #39 (`riverBay.ts`). Sitzung 50 ist nach `/root/s50` umgezogen (Skripte `/root/bin/s50_*.sh`, Ports ab 5351, Pflichtlauf `/root/gate50`). Nächste Aktion: Der Auftraggeber entscheidet, welche Fassung gilt. Vor jedem Push `git fetch` und zusammenführen, nie mit Force.
- **Oovo IV, noch offen (29.12.2026):** Keine Schattenseite und kein Sonnensturm, die Tageszeit auf dem Mond ist fest. WebGL2 und Splitscreen nicht angesehen, Startanlage des Hufeisenriffs nicht im Bild geprüft. Nächste Aktion: `w9d.sh rs 5301 reef start` auf der GPU-Sandbox.
- **Aquilaris, noch offen (29.12.2026, ergänzt 02.01.2027):** Leere Abschnitte gefüllt (2PF). Sturm, Seenebel und Abend sind nicht angesehen. Nächste Aktion: `WX=storm /root/bin/rund9d.sh st 5301 aquilaris 8 7494` auf der GPU-Sandbox.
- **Guard blockiert (29.12.2026):** `checkpoint.py staged` meldet „Restore the template headings in order“, weil der Auftraggeber eigene Überschriften in `STATE.md` ergänzt hat. Die Punkte des Guards von Hand prüfen.
- **Dschungelfluss, noch offen (29.12.2026):** Die Piste ist sehr breit und nimmt aus Fahrersicht viel Bild ein. Schmaler hieße Gabelungen neu suchen (`gabeln.ts`, 5 min je Bereich) und neu fliegen. Der Auftraggeber ist im Issue gefragt.
- **SSH mit geteilter Verbindung (29.12.2026):** `ControlMaster` blieb nach einem Abbruch hängen, danach kam rund fünf Minuten keine Verbindung zustande. Jeden Befehl einzeln verbinden, mit `timeout` und `ServerAliveInterval=5`.
- **Felsspitzen in Geometriestufe 2 (29.12.2026):** Die Wand um die Spitze einer Gabelung entsteht dort nur im Boonta-Kessel, in Ultra auf allen drei Strecken. Nächste Aktion: `Nase`-Meldungen in Stufe 2 lesen, die Enden der Nebenwege liegen dort weiter auseinander.
- **Bildprüfstand:** Ohne `ultra` in der Adresse gilt Geometriestufe 2. Für Abnahmebilder immer `ultra&engine=next&…`.
- **Rechenzeit der Wände (29.12.2026):** beim Laden rund 40 % mehr als vor 2KZD (Node, CPU-Sandbox). Im Browser nicht gemessen, gehört in 4B und 4C.
- **SSH bricht nach längeren Läufen ab:** Verbindung neu aufbauen, kurze Abfragen statt langer Warteschleifen.
- **Erledigt: kleiner Spalt in der Wandkrone (31.12.2026):** Boonta-Kessel bei 50 % der Runde, in drei Blicken in Ultra nicht mehr zu sehen.
- **Unterseite der Hochbahn bei Nacht (28.12.2026):** spiegelt den Sternenhimmel heller als der Himmel selbst, gesehen auf der Arena bei 15 %. Älterer Code, gilt für alle Strecken mit Hochbahn. Nächste Aktion: Rauheit und Umgebungslicht des Unterseiten-Materials in `buildBridges` prüfen.
- **Sättel neben Brücken (28.12.2026):** von oben gesehen noch breite, glatte Schrägen, etwa Arena bei Sample 964 und 1.928. Aus Fahrersicht unauffällig. Nächste Aktion: Oberseite in `canyonWalls` (Deckel, `roof`) mit Schutt und Stufen versehen.
- **Netztest unter Last:** `net` kann im Parallellauf die Grenze von 40 s reißen, wenn die anderen Agenten rechnen. Dann den Lauf wiederholen.
- **Zwei Sandboxes, ein Befehl im Hintergrund:** `cd … && tar xzf - && … &` bekommt keine Daten, die Übertragung bricht still ab. Erst entpacken, dann starten, danach `git hash-object` vergleichen. `pkill -f <Skript>` über ssh beendet auch die eigene Sitzung.
- **`.git` klein halten:** Ein voller Klon hat 116 MB, nach dem letzten Neustart fehlte der Ordner. Flach klonen (`--depth 12 --single-branch`).
- **Messung auf der GPU-Sandbox:** Die Karte bleibt unter Last bei 860 von 1.700 MHz, absolute Zeiten sind etwa doppelt so hoch wie möglich. „GPU Gesamt“ im Messlauf reicht vom ersten bis zum letzten Durchgang und enthält die Zeit, in der die Karte auf den Prozessor wartet. Engpass ist der Prozessor (Zeichenbefehle), nicht die Karte.
- **Texturbudget:** Gelände 12 von 16 bei Ultra mit SSGI und zwei Schattenlampen. Boden und Fels liegen zusätzlich als Einzeltexturen im Speicher, weil andere Materialien sie noch einzeln lesen: 21 MB bei 1K, 85 MB bei 2K (gerechnet). Entfällt, wenn 1H auch Piste und Fels umstellt.
- **Bildzeit auf der RTX 4090:** 20,8 ms je Bild bei 2560 x 1440 (neue Kette, Volumetrik 3, Schatten 3, 1K-Texturen), rund 48 Bilder je Sekunde. Ziel für Ultra sind 8,3 ms ([Teil 4](PLAN.PART4.md)). Die Luft ist nicht die Ursache. Aufschlüsselung mit dem Messlauf in 4B und 4C.
- **1C:** Bei bewegter Kamera meldet mindestens ein Bildpunkt eine Geschwindigkeit von 72.333 Bildpunkten. TRAA verwirft ihn. Vor der Bewegungsunschärfe (1M) die Stelle suchen und den Wert begrenzen.
- Die Sandbox hat 2 GB RAM und keine Grafikkarte. Bildraten sind hier nicht messbar.
- `npm run build` braucht seit den Foto-Himmeln 1.000 MB Heap. Das Skript setzt 1.100 MB, `.npmrc` dazu einen Kurzzeitspeicher von 1 MB. Mit 4 MB brach einer von zwei Läufen ab. Der große Check wird dadurch langsamer, Aufruf in `docs/regeln/tests.md`. Ohne Auslagerungsspeicher beendete das System am 24.12. einen Lauf mit 1.300 MB.

## COMMITS

- **`THIS`:** 2PJ, 2PK, 2SB: Aquilaris neu (Druckwerke, gefallener Ring, düstere See), neun Ränge statt Kastentribünen.
- `95999733a0928176dc2eda19d7bea6ce430bc214`: 4CK: Quittung (nur Dokumente).
- **`dc299bece46e8bbe031049275ea100a3b2dd9a1e`:** 4CK: Seespiegel nach der Bildkette aufwärmen. 2NZB: Quittung.
- **`873fc8d653c7fcd2c89549e97bd28e586420d47a`:** 2NZB: Mustafar düster und bedrohlich: Rauchdecke, Aschesäulen, Blitze, dunkler Tuff.
- `535e009caf762131394a19b1ea1f8866888ca7a1`: 2PH: Quittung, Urteil zu Issue #67 (nur Dokumente).
- **`0a485a712246e07342b7100e0f5bc1078370559a`:** 2PH: Schluchtwände auf Aquilaris in Gesteinsbänken.
- `549f8953d108eb43174eb1faa9e7ca7deb93a532`: 2PF, 2PG: Quittung (nur Dokumente).
- **`db063fedd3e370b47597a10e063ebdb18a660f33`:** 2PF, 2PG: große Orte, eigene Tore und gebankter Riffkalk auf Aquilaris; `runde.mjs` mit richtigem Zeitlimit, ganze Runde im Gefängnis belegt.
- `853c4441fdecd7daad7fb9a43eff72993d68f90e`: 2QH: Stand der ganzen Runde im fertigen Spiel nachgetragen (nur Dokumente).
- `8a05f35cf86bec6a7fc665919d83826847a01e29`: 2QH, 2NZA: Quittung (nur Dokumente).
- `0f4caf21a77ac705ed0c40cbf56f8152ebbc4cb5`: 2NZA: Kühlstollen und Vulkane; 2QH: Kabel der Galeriedecke gekürzt; Testläufer wartet auf asynchrone Tests.
- `d7a506930f6b89dc1614faaafa6f2edd33d11511`: 2QH: Land hinter den Blöcken nicht mehr leer, Notlager an offenen Stellen; Test zählt die Standflächen der Blöcke mit.
- `0310250b7f30352a6acff9a99ec47180744c37da`: 2QH: Zellenschlucht und Gittergalerien statt Röhren und Gängen (Issue #67), Suchscheinwerfer, dunkler Belag; Bericht, Regeln.
- `93b78361409a04444762804f09c8056096c885b9`: 2QG: Station düster und nach oben offen (Issue #67); 2RD: Quarzsäulen; 2MX: Test misst offene Strecke; Bericht, Regeln.
- `3ac17755186c12f5b0b5cb9ae036ea88ff382fc7`: 2LZG: Eis mit Lagen und Klüften; 2MX: Methan-Derby mit 36 großen Orten, Schlammwände neu, ein Modultest, Bericht, Regeln.
- `fc2c20c1ac7590ad6f4c5203cb949ff1dee75f50`: 2QF: Quittung, Runde und Splitscreen im Bericht, Issue #67. Nur Dokumente.
- **`1864437db4cee10da7bfa5f96492f2e492d8ddc7`:** 2QF: Kapseln fahren am Kran, Warnlichter, Raumklang und kein Staub in den Hallen, Kühlfächer auf dem Dach.
- **`825aaeb63566288325a7277210d39049086c4973`:** 2QF: Oovo-IV-Gefängnis führt zu zwei Dritteln durch die Station.
- `abfb3e8cd8207adf3783b36acc95981061f6c7e7`: 4D, 4E: Quittung, Abnahme im Bericht. Nur Dokumente.
- **`0cc3f49bf1fa01c347fc64971e4562d548e7400a`:** 4D: beendetes Rennen wird losgelassen, Kartenspeicher im Messstand; 4E: Standard an; Berichte, Plan, Übergabe.
- `2d352a5eb8ed188ce9ceb17508387c58597535bd`: 4E: Regler beweist seinen Gewinn im direkten Wechsel; 4D: Bausätze je Welt, zwei bleiben im Speicher.
- `a2ce9dbe7a98fb6ee7abf34bab851fb361e9b2c2`: 4E: Quittung, Messung im Bericht berichtigt. Nur Dokumente.
- **`950166ac7ab7438bc9afaaf01d7a8b8894f28771`:** 4E: Dynamische Auflösung ausgeschaltet ausgeliefert.
- `31486ccc6ec07bda75a1c066fb440b3ac36a34a7`: 4E: kleinere Auflösung muss sich beweisen, sonst volle Schärfe.
- **`605c88e59bcb0e81f0199de562d97ac51ddc19cf`:** 4E: Dynamische Auflösung; 2NZ, 4CJ: Quittung.
- `738269738f54fabe98ac3e96ec741310018ca38e`: 2OJ: Quittung (Sitzung 67). Nur Dokumente.
- `a7b87b0b6a9a475861ab9f1b919fccd8764ec0fd`: 2OJ: Steine an Quellturm, Wurzeltor und Quellwächter, Bericht (Sitzung 67).
- `9d6f1d73162cee42f4bf5280fe492b115fdfb76f`: 2NZ: Unterseite an Gabelungen, Heulhorn, offene Schalen; 4CJ: `dist/` in kleinen Dateien; 2OI: Quittung.
- `2f6f1ed71ee63891bc21113fa81e6fa39c9de434`: 2OI: Quittung (Sitzung 67). Nur Dokumente.
- `5e591600d7ac3dca2d7fd9f55f82da67b7e660c9`: 2OI: Holz, Kalkstein, Moos und Pilze der Waldstrecken aus der Nähe, Stufenruine neu, zwei Tests, Bericht, Regeln.
- `b4eac73a32f79b0cc8bac1a2b3b3d78639c85635`: 2NY: Start des fertigen Spiels geprüft, Issue #65 eingetragen. Nur Dokumente.
- **`2fa1900aa72f37e66e35464e83052aa9896b4843`:** 2NY: Quittung. Nur Dokumente.
- **`7b507c962439a82cde1ca3702fcaef2c318d4343`:** 2NY: Fahrbahn und Steilwände beidseitig, Berichte, Regeln, Übergabe gekürzt.
- **`4edbb465b2fb169bcaa0ffba6f410f33bd07b4d4`:** 2NY, Zwischenstand: Suche nach halben Bergen, Vulkane mit Fuß im Gelände; 4CH, 4FA: Quittung; 4CI: gemessen.
- **`6885e14e5ce0db0f29f1084604465293d3b43470`:** 4CH: nur noch WebGPU (Issue #63); 4FA: Splitscreen ohne Shader-Neubau (Issue #62).
- **`9f1e131a4dcad31bf5fa81ff65bc52081358084c`:** 2OH: Quittung. Nur Dokumente.
- **`d645ecbf8c807aea771f0cc089a8ef6336d2cc89`:** 2OH: kein Aufprall hoch in der Luft, Bilder, Zahlen im Bericht berichtigt; 4CG: Quittung.
- **`ea57fa194b3800b2eb292dd64590b451fc520a1f`:** 2OH: Reste von Felsrand öffnen, Mindestzahlen dreier Tests; 4CG: Bausätze als eigene Dateien.
- **`2536357380772a8dd5430dafc240c9a98a5d03de`:** 2OH: Dschungelfluss-Sprint, echter Aufprall am Ende des Landes, mehr offenes Land, Häuser und Fahnen zerbrechen. Zwei Modultests rot.
- `36c53a39a87735be11b00d1c40d81861f7d542d1`: 2PE: Quittung. Nur Dokumente.
- **`bf416f663204fffc1e1ad9860ac9845492f039c4`:** 2PE: Riffsteg gestrafft; 2NX, 2LZF, 2QE: Quittung.
- **`60ef095572250dc2e59ee609a8e0a65f813e6322`:** 2NX: Säulenreihen der Basaltklamm; 2LZF: Weitsprung der Heulerschlucht; 2QE: Licht in der Grube; 2NW, 2MW: Quittung, Berichte.
- **`046724b56739c00dbc2f25f89a770509fe9636cf`:** 2NW: Felsreihen an allen Wandenden; 2MW: Rinnenwand und Rinnenberg neu.
- `0b11d0e3db82d2290b26d0f1f1ebb7b8cad7c459`: 2MV, 2NV: Quittung. Nur Dokumente.
- **`a67ece165128ed14a05fe5302c7164fee544866f`:** 2NV: Weitsprung der Heulerschlucht zurückgenommen, Berichte berichtigt.
- **`3e1c925f6c737cbd71371a05e139bacfd65a83e3`:** 2NV: Weitsprung auf Magma-Inferno und in der Heulerschlucht; 2MV: Aufbau eines Tests, Bericht, Regeln. Ein Modultest rot.
- **`9736ba0a013adde09d7fbbfa28383c00b33c213f`:** 2MV: Gabelungen mit drei Wegen auf beiden Strecken von Malastare. Ein Modultest rot.
- `26d9a56c40f3757014dcc2db58178079514d90cf`: 2NU: Quittung. Nur Dokumente.
- **`27a3470d290d328e00034c3b386a330c7e44f1f1`:** 2NU: zwei Gabelungen von Magma-Inferno; 4BD: Quittung.
- **`bc9e7b826d5dfac377fa99d1eb36b17a0eed7707`:** 4BD: gemeinsame Werte nur einmal je Durchgang, Brückenteile und Laternen zusammengefasst; 2PD, 2MU: Quittung.
- **`aceab35569bbc63ccbdd00606181bd87d1edf4ce`:** 2PD: Riffrücken über den Meerestunneln; 2MU: Platten auf Malastare in einem Ton; 2OG, 2NT: Quittung.
- **`c93ac0ed34e8685decc370b5cac0471f8676be0d`:** 2OG: Waldstrecken bei Nacht lesbar; 2NT: Aschefall-Sprint nachgebessert; 2LZE: Quittung.
- **`89857014fc2b7b03b27efac3b8b8c83d58543328`:** 2LZE: Ando Prime ohne Holz; 4BC, 2OF: Quittung.
- **`e4a26cec9e3003e591b298c56ce879334cbb4e75`:** 2OF: neue Orte mit mehr Technik; davor im selben Push 4BC: Löcher in Bergen behoben.
- **`433e7281b580ac7c6ee1adf3c78ddc435bcda04b`:** 2LZD, 2OE: acht Erzählorte auf Ando Prime und Baroonda, Test gegen falsche Stoffnummern.
- `c43670c707afbfc071d1a6f0613fa360366fe504`: Bildrate nach 2RC bis 2KZI gemessen. Nur Dokumente.
- `4ce34f8a96b5a22d02f050b0767023a89a96c71d`: 2KZI, 2PC: Quittung. Nur Dokumente.
- **`8716492bf5ab0abaf29aabda4fb035b9ea4a317e`:** 2KZI: sechs Erzählorte an den Wüstenstrecken.
- `b1ddbbed05e7a9232a9f076fee79de1a756982be`: 2PC: vier Erzählorte auf Aquilaris; 2RC, 2QD, 2NS: Quittung. Netztest im Pflichtlauf unter Last abgebrochen.
- **`b04cbac823124f22d78a0b63cbe5246a09cb1ba8`:** 2RC, 2QD, 2NS: zwölf Erzählorte auf Ilum, Oovo IV und Mustafar.
- `1184966d53624431355746136b7eae660c023db3`: 2MT: Quittung. Nur Dokumente.
- **`7221a27b64b495fcb5c0887da645f1f3691f93ed`:** 2MT: vier Erzählorte auf Malastare; 2MS, 2QC: Quittung.
- **`765f236a0995d1954654e2f78b3a8c767db26629`:** 2MS: Stahlbelag Malastare; 2QC: Licht im Schatten auf Oovo IV; 4CF, 2KZH: Quittung und Bericht.
- **`e28d57760903a3fa73b0e4053d167509e1fc3359`:** 4CF: Marken des Ladebalkens für den neuen Ablauf.
- `6ffbbda61bb43d548a5e3cdd0d5157e32dcbcfd4`: 4CF: Schluchtwände auf mehrere Worker verteilt; 2KZH: Luftspiegelung entfernt; 4CE: Quittung.
- **`cb53874c845d06b24a09072a29a60210220dce5f`:** 4CE: Gelände-Worker nur auf Strecken ohne Felsrand, zwei Sätze Marken für den Ladebalken.
- `e023d00b16bbf2bc4476bc76a3fe7f88d5e7d68f`: 4CE: Gelände im Worker; 4CD: Quittung. Machte den Boonta-Kessel langsamer.
- **`17f60a631048a9b92c5a0b681cd80efa7083de9d`:** 4CD: `wreckage.ts` (Teil 3) wieder unverändert, Aufräumen der Trümmer in `again.ts`.
- `b55c60c0a100ee45c6e6114acb3397542e004218`: 4CD: Neustart ohne neues Laden; 4CC: Quittung. Änderte versehentlich `wreckage.ts` (Teil 3).
- **`56a38158135523878a1f63dbdb088b64e0470993`:** 4CC: Aufwärmen in Häppchen, geteilte Shadertexte, ehrlicher Ladebalken.
- `0ce85dc8e79f0b7131c9476652fbe19b770c672a`: Issue #42: Einzeldatei-Bau aus `tools/harness/gates.sh` genommen. Kein Spielcode.
- `8bd0b15f1b8b264f639912d27a4495eacbb36472`: 2OD, 2SA: Messlauf, Nacht und WebGL2. Nur Dokumente.
- `8035593b7bfe16ae67662d25cd3d0e96a2e1c7a4`: 2OD, 2SA: Quittung. Nur Dokumente.
- **`28a01c9740faa40b1f3afff1d6dac4db147cbbe7`:** 2SA: vier eigene Startanlagen. 2OD: zwei alte Tests kennen offenes Land.
- `438a456cfd15f08a6c413a16c4a5bbfe952b4f12`: 2OD: Land, Ufer und Sumpf neben dem Dschungelfluss-Sprint frei befliegbar.
- `f387e7283d6d1e215a7c1daf971b268f7a39b0ac`: 2OD angelegt (Rückmeldung in #39). Nur Dokumente.
- `b0bdf08fc22dcc926ec40a8e6e186dafb22b9c0c`: 4CB: Messlauf im fertigen Spiel. Nur Dokumente.
- `84f2416ecd168bbd7a0bba16e4dd0ba1c8ffab11`: 4CB: Quittung, 2SA angelegt. Nur Dokumente.
- **`378842771c86927f010945f2711a2af597b865e6`:** 4CB: große Texturen auf mehrere Worker verteilt, Regeln, Übergabe.
- **`25655ded6192f280aae681ee28cdee00a4081915`:** 4CB: alle Teile der Gegner beim Aufwärmen, Bericht.
- `9e6df53784206487b5d32f94c04a9fc4b7969202`: 4CB: Fels neben der Strecke im Worker, Rauschen gemerkt, einzelne Textur im Worker. 4CA: Gegner mit aufwärmen.
- **`829e9bc345a84b606916ad5bd25a9ad82348cf0f`:** 4CA: von jeder Art ein Objekt schon beim Aufwärmen zeichnen, gegen Ruckler in der Fahrt.
- **`aeb24217c337d90fe262745acedf6f9233fccef8`:** 4C: Ursache der Ruckler gemessen, Bericht berichtigt. Kein Spielcode.
- **`8480255d8eceead26c1f5d9b7f08030c895e8293`:** 4BB: Quittung mit Messwerten, Bericht, Regeln, Proben im Repo. Kein Spielcode.
- **`e281a054d967558a39851df328d33ac3dc979403`:** 4BB: kleine Schattenkarte um die Mitte des gezeichneten Racers, Test dazu.
- `d37d5ef9e96ea4cc91ab1afce1a0c612461f7fb8`: 4BB: verdeckte Landschaft auslassen, eigene Schattenkarte für den Racer, ferner Schattenspeicher, große Netze in Abschnitten.
- **`61a921a58e436c74a893dac6ff3781bb9b1d5712`:** 2S: Abnahme abgeschlossen, WebGL2-Bilder. Nur Dokumente.
- **`f9f32f7f6f5ab308f69de312040dac6032afe788`:** 2S: ganze Runde je Planet, Abnahmebericht. Nur Dokumente.
- **`344a9524bf4df9eee92a1860b71904b9af57fe72`:** 4BA: Wächtertest für gemeinsame Werte, Messwerte im Bericht, Speicherbudget.
- **`1e84b745b1e8a40cc391991b8c678c1268f3ff61`:** 4BA: Ultra und Extrem nativ statt 150 %, halbe Strahlen auf trockenem Land, größere Bodenblöcke, Rundenzeiten im Messbericht, Bericht und Regeln.
- **`e46a45fb581bc0eb4239317e678482e5f3b49f29`:** 4BA: Felsen und Pflanzen je Durchgang ausgesiebt, gemeinsame Puffer, kurzer Zeichenweg, FPS-Anzeige.
- **`5f6be6bf5ce93402fcdd977c8554a4426f234ced`:** Issue #42: Einzeldatei-Bau aus den Pflichtprüfungen genommen. Nur Dokumente.
- **`04d06916f2a3bd9f071702c2ad6c3e8348f8e5a5`:** 2S: Quittung, Bogen mit allen 17 Strecken, Eigennamen in `CONTEXT.md`. Nur Dokumente.
- **`d60d91cac901b8a1088ad7b24999baf6105415c9`:** 2S: Kontaktbogen aller Strecken; 2MR, 2NR: sechs Bauteile nachgebessert, Quittung.
- **`59adcdf1eb23203927f95c476f8c60624fecba72`:** 2MR, 2NR: Malastare und Mustafar neu, Bericht, Regeln, Übergabe; 2R: Quittung.
- **`f4ba95029134cc0bd9c2d9432aa7356d153abceb`:** 2R, 2RA, 2RB: Sprünge und Lampenleinen auf Ilum, Einzeldatei-Bau ohne Speichermangel; 2OC: Quittung.
- **`8fb78b52e0b7a52d61acad91e1b41435a5f9d661`** (Sitzung 51): 2R, 2RA, 2RB: Ilum fertig gebaut, Bericht, Regeln, Übergabe.
- **`61d4ef6cca32b2074dd9876bf99cc379a2d8e050`:** 2R, 2RA, 2RB: Ilum neu, Zwischenstand.
- **`fe7ad67c92c6693e622c31ad4699451b47277239`:** 2OC: fünf neue Tests, Flugbahn frei von Deko, Palmen am Ufer, klarere Luft, aufgerissenes Kielwasser, Bericht.
- **`4b8ad11d57d89d81b9b8b07d2a27f366dd7dec6f`:** 2OC: befliegbare Flussläufe mit Buchten, Wellen und Gischt nach Tempo, Regenwald (Zwischenstand); 2Q, 2QA, 2QB: Quittung.
- **`97610f856f1f450e8435e3eaee4c001dc9a28fca`:** 2Q, 2QA, 2QB: Zellenhof versetzt, Sperrzonen für Stollen, mehr Wracks in der Grube, Bericht, Regeln, Übergabe.
- **`bc5a2f7c96b4e768f0e4bfbad576f098daad9d98`:** 2Q, 2QA, 2QB: Oovo IV neu, Zwischenstand; 2PB: Startanlage des Hufeisenriffs; 2P: Quittung.
- **`ec2b52ee582d932d7b4f0ceee5e8440650519aa7`:** 2P, 2PA, 2PB: Randklippen und Riffköpfe, Berichte zu Kronendach-Ring und Aquilaris, Regeln, Übergabe.
- **`b2bc7cd99f23f3215aba34a6cc16177d6d78c08e`:** 2P, 2PA, 2PB: Aquilaris neu, beide Strecken mit eigenem Bausatz, Belag, Brücken, Röhren und Gabelungen; 2OB: Quittung.
- **`ba13a1cff05d61e8e93c41a4628f1f0b489710c8`:** 2OB: Kalkdom zwischen den Überführungen, Lichtschacht und Regen, schnellere Sichtlinien (aus den Render-Sandboxes gesichert).
- **`81ef3fe636fc97558774894cecfc8bf036e33863`:** 2OB: Kronendach-Ring neu, Zwischenstand; 2LZC: Quittung.
- **`69cd09564034ab67cbaf94c381bd28136dc3d421`:** 2LZC: Fels und Berge scharf in jeder Entfernung (Issue #37), 2OA: Quittung.
- **`ec332b1b59d7d4e7bed533aae554f8fdbfd1406e`:** 2OA: Feinschliff, Bogen aus Keilsteinen, Felswände laufen aus.
- **`2df2251ba7dfacb337e8ce16e93ad4baa624a962`:** 2OA: Dschungelfluss-Sprint fertig gebaut, Tests, Bericht und Regeln.
- **`7a84fab117d6bfaebe7960b778ad9c20a7ead6b2`:** 2KZE: Quittung, 2OA: Zwischenstand Dschungelfluss-Sprint.
- **`04237b9318a4bc411ab22e10f2636964f76a3121`:** 2KZE: Rippelsand statt Fell auf den Dünen der Wüstenstrecken
- **`69bd4f4b0b66c24cb3f0c2871eb315c3e05a9276`:** 2LT, 2LV, 2LZB: zwei Gabelungen, eigene Weiser, gebrochenes Gletschereis (Issue #37)
- **`f2b7f3137b6702895b9de4685ac0d308726dc5ce`:** 2LZA: Pulverschnee feiner, Test zur Eiszunge berichtigt (Issue #37)
- **`2d16834042031bcbeec66ce8520a9a5a8bc81c1c`:** 2LW bis 2LZ: Bericht mit Bildern, Einzeldatei-Build ohne Quellkarte (Issue #36).
- **`449f11a85d2c928a7168e4a6247145b7c86c7adf`:** 2LZ: ungenutzte Importe entfernt.
- **`6cfc6bbab20841009a899bb45e03cd99b42ac952`:** 2LW bis 2LZ: Eiszungen entfernt, kühles Licht im Schiefer, gebrochener Klammrand, Grenze der Erosion, Regeln. Typprüfung rot (zwei Importe), behoben im nächsten Commit.
- **`e1dec216156d906ead528cdfcde8eb514453df24`:** 2LW bis 2LZ: Hochgebirge, eigene Bauart je Strecke, drei neue Tests.
- **`edbafb3b77ad7df9db469cf0d6e9dde7e47467ac`:** 2LW bis 2LZ: Zwischenstand, Hochgebirge, Bauteile, Tunnelwände.
- **`0290c14fa63c4e3d00a6995891ac689d31f773f3`:** 2LS: Quittung.
- **`97356b7315ff6361ed87fdce8cb0fba347f1255b`:** 2LS: Kluftnester in passender Größe.
- **`4986e58219a2960efcfbf33fa800e3f7b1c7bed3`:** 2LS: Kluftnester mit Abstand zur Bahn, Bericht, Regeln, Übergabe.
- **`b51c1ebe1a9a87a1cdf8a7023f14ffa1a9a8db20`:** 2LR bis 2LU: Ando Prime neu, Landschaft, Bauten, Gabelung, Brücken.
- **`a7dbb8e24d999f912bad5460d047d62c43a7b505`:** 2KZG: Wand quer über dem Boonta-Kessel (Issue #35), Test.
- **`073bd240fb353d58c0ac84bbf9c662f884a75b47`:** 2KZD, 2KZF: Quittung.
- **`0d1b108b03d572a6c66a6b27a908985993c5fec8`:** 2KZD: Wand um die Felsspitze jeder Gabelung, Bericht und Regeln.
- **`997985df6e98425e092f45c72b6347015e84d32d`:** 2KZD bis 2KZF: Wandkrone, Schutt, Felsprojektion, Standort der Weiser.
- **`03935ed7af4b97052aad386dbd57851acbb50704`:** 2KZD bis 2KZF: Zwischenstand aus Sitzung 41 gesichert.
- **`5b5eb243e3defd0a0bfa264302065251edfd0eac`:** 2KZD bis 2KZF: Durchsicht und Plan.
- **`592d0ed3fa182a1ced529aa037c71110cf77cc68`:** Regeln des Auftraggebers zu Modellierung und Issues.
- **`e6b26a9bc163960acd2ccd3b5a4a9aed73ef7879`:** Bau startet bei Speichermangel neu (`tools/build.mjs`).
- **`3eb0ea52480276577b69683565ff529096936f05`:** 2KZ bis 2KZC: Quittung.
- **`08187e61e396ef07d8f2c6de3a6cbf13e1a0cba5`:** 2KZA: Regressionstest `desert lanes`.
- **`8fad73a16d0254cae7513e22c26a1664ebd93a32`:** 2KZA bis 2KZC: freie Fahrbahn an Mündungen, Sättel, Schwenkschranke, Bericht und Regeln.
- **`f5733243fba0018bff295c4baf36d0706c5ffa00`:** 2KZ bis 2KZC: Berge und Bauten auf dem Boden, Wandenden, Tore, Häuserzeilen.
- **`6be9dd817b02c061205fdb36505df6d1a0a5d445`:** 2KZ: Stand aufgeräumt, Messung und Plan zum Nachtrag 26122822.
- **`70f0b92b45f1b546c4730a246bc786f7852a6042`:** 2KS bis 2KY: Quittung.
- **`dc7e23f8574e507cf834d0699fb0184f532b9022`:** 2KY: Bausatz verlustfrei gepackt, feines Wrack zurück.
- **`ef55c223b4f8e1b203c0b16bf54a42e674a3abbf`:** 2KY: Wahrzeichen der Seitenschluchten, Randlampen, Wrack sparsamer.
- **`de39c2a9271713ae1d03e7f9394f83011a55f0cf`:** 2KW, 2KX: Belag und Ränder je Strecke, Felswände an Brückenwegen, Sporne, keine Splitter, Frachterwrack im Detail.
- **`2433ac7f5358ae7262d63553e891ee3dc38c9abe`:** 2KS bis 2KV: Bericht, Regeln, Stand, Kurventafeln.
- **`34d0b8b`:** 2KV: Innenraum je Abkürzung.
- **`dcb881a`:** 2KT bis 2KV: Gabelungen, Brücken je Strecke, Nahstufe, Ausstattung.
- **`9ef5ffa`:** 2KS: Felsfuß an jeder offenen Kante.
- **`aa54d38`:** 2KR und 2O: Quittung.
- **`0c55ae7264c2cc4878672249d8cd10fa744f0830`:** 2KR: Breite des Boonta-Kessels zurück, Stolleneinfahrt, Dünen, Ausgucke, Bau mit weniger Speicher.
- **`99563660837f421da5accc898c43db2e641fad12`:** 2KR: Bericht, Regeln, Übergabe, Stand.
- **`abaa1934b39310a067dc66416d1f474d6240c603`:** 2KR: Sturmstollen, Wahrzeichen aus der Streckenführung, Landeplatz am Abgrund, Wände je 300 m zusammengefasst, Test `canyons`.
- **`ba3a55dea87a341fd510e51154f150bbcbb26fd9`:** 2KR: Gesteinsfarben je Strecke, Wrackriegel, Schattenmarkt, Klammräder, Nebelharfe.
- **`c05d93bbe42c8b409341252c1437f1d45acba94a`:** 2KR: Schluchtlandschaft, Pflanzentest behoben.
- **`1ad39c180f33fc7630b238e015d488feeda1c955`:** 2KR: Zwischenstand aus der GPU-Sandbox gesichert.
- **`15b5e225b5100d77c93854403f6f88c3732e3d4e`:** 2O: Weltsatz Baroonda.
- **`3057374`:** 2O: Zwischenstand aus der GPU-Sandbox gesichert.
- Ältere Commits: [Archiv](docs/verlauf/archiv/2026-12-28-state-sitzungen-1-39.md) und `git log`.
