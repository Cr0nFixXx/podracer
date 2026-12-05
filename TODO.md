# TODO

Nur offene Punkte, nach Thema. Erledigtes steht im Verlauf: `docs/verlauf/`, je Sitzung unter „Erledigt".

## 1. Am echten Gerät prüfen (Nutzer) – in der Sandbox rendert nur Software
- [ ] **Auf echter GPU ansehen:** einen hohen Pod (Vrak Splitter-X) im Tunnel an die Decke fliegen – und in eine Sponsor-Brücke und einen Checkpoint-Bogen. Die echten Überkopf-Bauten entstehen erst mit der Welt; geprüft ist die Regel nur an einer künstlichen Brücke und einem künstlichen Bogen
- [ ] Teile-Kombinationen am Gaming-PC durchklicken (gesichtet sind 7; Maße und Dreiecke prüft das Audit an drei Sätzen je Pod)
- [ ] Cockpit-Innenansicht in einem Tunnel sichten (Regen und 90°-Rolle sind gesichtet)
- [ ] **Neu seit dem 2026-11-22 – ansehen:** (1) Brandmarken bei Dorn Manta, Lyss Halo-9, Tarn Cyclone: sitzen sie jetzt auf Flanke, Ring und Rotor-Reif? (2) Lyss Halo-9 mit verlorenen Ringsegmenten aus der Nähe: Schnittkanten sauber? (3) Start eines Rennens: kein Ruckler mehr im ersten Bild des Countdowns (Einstellung „Hoch" oder „Ultra", WebGPU)

## 2. Entscheidungen des Nutzers
- [ ] Entscheidung offen: `npm run save` endgültig entfernen oder wieder einschalten? (2026-11-22, Nutzer: vorerst **abgeschaltet lassen**)
- [ ] Soll der Web-Build (`npm run build:web` → `build/`) online gestellt werden – Vercel, GitHub Pages? Er ist gebaut und über einen lokalen Server getestet, aber nirgends hochgeladen
- [ ] **Gamepad geht mitten im Rennen aus** – entschieden am 2026-11-23: **JA, das Rennen pausiert** (nur wenn zuletzt mit dem Gamepad gesteuert wurde). Noch zu bauen; dazu: das Spiel nimmt immer das erste gemeldete Gamepad – das Gerät nehmen, das Eingaben liefert

## 3. Tunnel, Decke, Überkopf-Bauten
- [ ] Bögen (Checkpoint-Bögen, Felsbögen, einstürzender Bogen) werden an der seitlichen Position der Pod-Mitte gelesen, ihre Kollisionsform ist dafür gepolstert → Eckpunkt für Eckpunkt prüfen? Dafür müssten die Bogenformen neu vermessen werden
- [ ] Ein Pod, der auf seinen Repulsoren fährt, wird von der Decke nie heruntergedrückt: im Messerflug direkt neben der Tunnelwand kann die obere Flügelspitze im Fels stehen (gemessen: bis 4,16 m) → den Messerflug nahe der Wand begrenzen oder hinnehmen?
- [ ] Stahlrippen der Tunnel ragen bis 0,53 m unter die Schale, an der ein Pod stoppt (Portalrahmen bis 0,35 m) → die Schale in Tunneln mit Rippen um dieses Maß senken?
- [ ] Der Fels ist verrauscht: im oberen Gewölbe bis 0,35 m unter der gerechneten Schale, in der unteren Hälfte der Flanken ± 0,65 m (Höhlen ± 1,3 m) – ein Teil kann so weit im Fels stehen. Rauschen in die Schale einrechnen?
- [ ] Die Luftbrems-Klappen schwenken seitlich aus und sind nicht in der Hülle (zählt nur bei gerolltem Pod)
- [ ] Hülle der Gegner-Cockpits ist nicht gegen das Modell geprüft (die Triebwerksseiten sind es: höchstens 1,7 cm außerhalb)
- [ ] Langlauf `SECS=120`: vereinzelt „downward teleport" (schon vor Phase 3). Seit Phase 5 genauer: ein Respawn wird nicht mehr mitgezählt; übrig bleibt der Tunnel-Fall unten
- [ ] Tunnel-Logik: ein Pod kommt aus einem Sprung hoch über der Straße in den Tunnel und gilt als „im Tunnel" (Malastare, Sample 964). Seit dem Merge wird er nicht mehr umgesetzt, sondern sanft unter die Decke gedrückt (im 45-s-Lauf gemessen: 20,8 m über der Straße, 3 Bilder, 1,26 m). Offen ist nur noch, ob er dort nicht aufs Deck gehört: `p.upper` entscheidet mit Pod-Mitte + 1,2 m

## 4. Pods
- [ ] Dampf- / Ölstrahlen je Modell (Fireflare-Radiator, Kühlschleifen) – im Plan vorgesehen, nicht gebaut

## 5. Strecken & Optik
- [ ] **3D-Schnee – Feinschliff nach der Probefahrt** (seit 2026-11-23, löst die Schneedecke vom 2026-11-22 ab): Stärke und Farbe der Schneefahne, Schärfe der Grabenwände, Bildrate auf dem Feld, die Zahlen (frisch 86 % / Graben 99 % Höchsttempo) – alles nur in Software-Bildern gesehen. Offen: sollen auch normale Schnee-Abschnitte Schnee zum Pflügen bekommen (der Nutzer wählte nur die Pulverschnee-Felder)?
- [ ] **Büsche und Sträucher** der Bodendeckung sind einfarbige Klumpen (Farne, Gräser und Steine haben seit 2026-11-23 Textur – `groundCover.ts`, Regel in `docs/regeln/grafik.md`)
- [ ] **Tunnel und Höhlen – Rest:** die Felswände leuchten seit 2026-11-23 im Licht der Lampen, **Fahrbahn und Pods aber nicht** (Lavahöhle: die Fahrbahn bleibt schwarz); der **Oovo-Tunnel** ist fast schwarz (blaue Punkte, kaum Wandzeichnung – war schon vorher so). Nicht angesehen: Unterführungen, Höhlen von Frostspalt und Howler, Malastare, Methan, Executioner
- [ ] **Aquilaris – Stadtmauern:** die Oberkanten der Metallwände sind moosgrün getönt; von oben ist das ein breites grünes Kachelband. So gewollt? (Felsen, Felsreihen und steiles Gelände haben seit 2026-11-23 echten Fels)

## 6. Spieltiefe
- [ ] **Meisterschafts- / Cup-Modus:** 4-Rennen-Serien mit Gesamtpunkten und Siegerehrung
- [ ] **Geist-Fahrzeug (Time Trial):** beste eigene Runde als transparenter Holo-Pod speichern
- [ ] **Mini-Karte erweitern:** Abkürzungen, Gefahrenzonen und Set-Pieces als Symbole auf dem gecachten Minimap-Layer

## 7. Performance, Build, Werkzeuge, Doku
- [ ] **Optionalen WebGPU-Job der GitHub-Action einmal starten** (auf GitHub: Actions → check → Run workflow, Häkchen „auch den WebGPU-Check laufen lassen"): er ist noch nie gelaufen. Schlägt er fehl, wird der Lauf nicht rot. Der Pflicht-Teil (`npm run check`, beide Builds) läuft seit dem 2026-11-22 bei jedem Push auf `dev`
- [ ] **Build-Größe:** die eine Datei (`dist/index.html`) bleibt 17,6 MB, weil die Fotosets als Text darin stecken; der Web-Build (`build/`) ist 13,1 MB und lädt Texturen erst je Strecke. Weiter möglich: WebP/AVIF oder 512-px-Sets für die Voreinstellung „Niedrig"
- [ ] Nur falls der Speicher wieder knapp wird: lokale Historie kürzen (`git fetch --depth 1`, rund 21 MB: die alte Text-Sicherung und die alten Harness-Bundles liegen nur noch in der Historie)
- [ ] **Harness:** WebGPU-Screenshots im headless Chrome reparieren (weiß; nur Konsolencheck möglich)
- [ ] **Regeln inhaltlich durchsehen** (`docs/regeln/`, `DESIGN.md`): beim Umbau am 2026-11-22 ist nur umsortiert worden. Ältere Regeln, denen eine jüngere widerspricht, stehen noch da → je Thema prüfen und streichen
- [ ] `tools/harness/shot.mjs` und `tools/harness/app.mjs` (Playwright) ruft nichts mehr auf, seit `run.sh` gelöscht ist – `pshot.mjs` / `papp.mjs` (Puppeteer) ersetzen sie. Löschen?

## 8. Vom Nutzer am 2026-11-22 bestellt – was davon noch offen ist
- [ ] **Textur- und Terrainübergänge – Rest.** Gebaut am 2026-11-23 ([Protokoll](docs/verlauf/2026-11-23-uebergaenge-felsreihen-buchten.md)): (1) Pistenrand ↔ Gelände (eine Naturpiste hat keinen sichtbaren Rand mehr), (2) weiche Wechsel der Untergründe und Verwehungen, (3) im Gelände: Felswände ohne gestreckte Textur, Kappen gehen ins Gelände über, steile Flächen sind durchgehend Fels (keine Felszähne), Aquilaris und Oovo IV haben echten Fels statt Wandplatten. **Offen:** die Ufer der Becken (Seen, Plateaus) · die Schwellen der übrigen Geländeschichten (Kies, Beckenboden) · Schnee auf Felsbändern nach Höhe · gemischter Boden zusammen mit Spiegelungen (SSR) nie gesehen
- [ ] **Offenere Abschnitte – Rest.** Gebaut: Felsgrenzen statt Leitplanken (2026-11-22), Reihen einzelner Felsen und **Buchten** – zwischen zwei Felsgrenzen öffnet und schließt sich die Piste um bis zu 18 m je Seite (2026-11-23). **Offen:** (1) beide Seiten öffnen sich gemeinsam – unabhängige Seiten brauchen `wallL` / `wallR` statt `hw` in Gegner-Linie, Fahrbahn-Netz, Gelände und Schneedecke (`docs/regeln/strecken.md` → „Bays"); (2) Seen und Plateaus haben weiter Baken mit Energiefeld; (3) über dem Fels drückt weiter das (aufblitzende) Energiefeld zurück – gewollt?; (4) die Kollision ist die glatte Linie, die Felsen ragen bis 0,25 m hinein und werfen keine Schatten; (5) alles nur in Software-Bildern und in der KI-Simulation geprüft – die Probefahrt steht aus

## 9. Vom Nutzer am 2026-11-23 bestellt (nach der Probefahrt) – was davon noch offen ist
Auftrag und Entscheidungen: [Protokoll](docs/verlauf/2026-11-23-nach-der-probefahrt.md). Reihenfolge: Fehler → Verbesserungen → Streckenanpassungen → TODO 2, 5, 8. Nach jedem fertigen Block wird gepusht.

**Fehler** – alle drei behoben (Protokoll), warten auf die Probefahrt des Nutzers

**Verbesserungen** – erledigt (Protokoll): kein Fallschaden bei normaler Landung · Plasma-Hitzeschild über Lava · über Lava nur extrem kurzer Boost · größere Schatten-Sichtweite (Schattenwand auf „Ultra" behoben – **bitte FPS auf „Ultra" prüfen**, die weite Schattenstufe arbeitet jetzt erst wirklich) · Wasserspritzer auf der Linse über Seen und Pfützen ohne Regen · Boost-Alarm (**bitte Lautstärke anhören**) · Reset-Taste (Rücktaste / Back) · Controller-Bedienung in allen Menüs (**bitte mit dem echten Gamepad prüfen**)

**Streckenanpassungen** (Entscheidungen im Protokoll)
- [x] Intro-Flug über die Strecke bis „Rennen starten" (nur vor dem ersten Start, nicht bei „Neustart" – eigene Festlegung)
- [x] 3D-Schnee: Wehen 1–3 m auf Pulverfeldern, Pflügen, Bugwelle, feine Partikel; frisch 86 % / Graben 99 %, Gegner suchen Gräben – **bitte in Bewegung prüfen** (Stärke der Schneefahne, Bildrate auf dem Feld)
- [x] Dezente Fahrspuren in Sand und Mondstaub (nur Optik) – zwei Streifen je Pod; Sand, Dünen, Strand, Asche: nach 40 s verweht; Mondstaub: bleiben
- [x] Malastare: Methanregen (brennbar, +12 % Hitze, grüne Flammen), Welt düsterer – **bitte ansehen:** ist „rund 30 % düsterer" bei klarem Wetter richtig?
- [x] Schwerelosigkeit: Feder zur Röhrenmitte, Nase folgt der Röhre; wenige treibende Brocken – **bitte ausprobieren:** fühlt sich das Gummiband richtig an (Stärke, Überschwingen)?
- [ ] Sprünge auf den sechs Schlucht-Strecken: Lücken 70–90 m, ein weiter Sprung (nur mit Boost), ein Abwurf
- [x] Untergründe „deutlich" (Eis 45 % Haftung …) – **bitte fahren:** Eissee (Frostspalt, Heuler-Schlucht), Schlamm, Dünen
- [x] Flug-Deko: Segelbarke, Zuschauer-Logen, Frachter, Wolkenwagen, Transporter, Holo-Werbetafeln statt Zeppelinen; 20 % weniger – **bitte ansehen:** Größe der Holo-Tafeln (25 m), Transporter statt zweitem Frachter über Aquilaris, wirken die Kreise natürlich?

**Zwischentest des Nutzers vom 2026-11-25** – alle elf Punkte gebaut ([Protokoll](docs/verlauf/2026-11-25-zwischentest.md)), offen ist nur die Probefahrt. **Bitte fahren** (Tabelle mit Stellschrauben im Protokoll unter „Nicht geprüft – bitte selbst fahren"):
- [ ] Rammen: Stärke recht (der Gerammte verliert bis 24, der Rammende ein Drittel davon)? HUD-Zeile „Treffer · Name · %", Rauch des Gegners
- [ ] Sprungweite (volles Tempo 89–126 m, Boost 99–159 m) und Intro-Flug (145 m/s)
- [ ] Flug-Deko: Menge am Himmel, Größe der Holo-Tafeln, Kreise und Flackern in Bewegung
- [ ] Bildrate mit den größeren Schatten- und Spiegelungs-Karten („Hoch", „Ultra")
- [ ] Röhrenboden auf Oovo IV, Spuren hinter dem Pod bei vollem Tempo, Kamera-Abstand, Teile-Lack an anderen Pods als der Aurora

## 10. „Next-Gen"-Grafik und Oovo IV (2026-12-05, Zweig `nextgen-g`) – was offen ist
Protokoll: [2026-12-05](docs/verlauf/2026-12-05-nextgen-grafik-oovo.md) (dort je Feature „Nicht geprüft").
- [ ] **Am Gaming-PC auf „Ultra" fahren** (auf dem Laptop gab es nur Standbilder): Bildrate mit Sonnenstrahlen, großen Partikel-Pools und weichen Kanten · Glitzern in Bewegung · Sonnenstrahlen in Bewegung (flimmert das Rauschen, schwillt der Schleier beim Ein- und Ausfahren in Schatten sichtbar an?). Stellschrauben: `sunShafts.ts` – `SHAFT_GLOW` (Stärke), `SHAFT_BEAM` (Anteil bei „halb im Schatten"), `SHAFT_SHADE` (Schattenkeile), `SHAFT_MAX` (Deckel); Schritte je Strahl in `post.ts`.
- [ ] Dynamische Spiegel-Sonde oder Planarspiegel für Wasser – bewusst nicht gebaut (zeichnet die Szene ein zweites Mal, greift in die Kaskaden-Schatten ein, auf dem Laptop nicht prüfbar).
- [ ] Harness, „Ultra", Boonta: die Sonde im Tunnel (`p1135_0_5_40`) kompiliert 6 Pipelines nach dem Laden nach – mit und ohne Sonnenstrahlen. Ob das auch im echten Rennen bei der ersten Tunneleinfahrt passiert (Ruckler), ist nicht untersucht.
- [ ] **Dynamischer Sand am Gaming-PC fahren** („Ultra"; Boonta und Dünenpass, Oovo IV für Mondstaub): sind die Furchen in Bewegung ruhig (kein Flimmern am Rand des Fensters, kein Sprung beim 8-m-Schritt), wirken die Sandschleier wie Wind oder wie ein Muster, das über den Boden rutscht? Stellschrauben: `sandField.ts` – `SAND_DEPTH`, `SAND_RIM`, `SAND_SPREAD`; `materials.ts` – `SAND_SHADE` (Helligkeit von Mulde und Wall), `SAND_PRESS` (wie stark die Mulde die Riffel glättet); `terrainMaterial.ts` – `DRIFT_TINT`, `DRIFT_EDGE`; Stärke der Schleier nach Wind in `Game.update` (`DRIFT.amount`). Nie gesehen: Sturm, Staubwetter, Dünen, Asche, Strand, ein volles Feld.
- [ ] Dynamischer Boden auf „Hoch": steht auf „Aus" (strenge Lesart von „niedrigere Stufen werden nicht langsamer"). Die Stufe „Ein" (0,5-m-Zellen, 65 KB Upload je Bild; CPU-Zeit nicht gemessen) wäre ein Kandidat – Entscheidung des Nutzers nach der Probefahrt.
- [ ] **Fluides Wasser am Gaming-PC fahren** („Ultra"; Aquilaris, Dschungelfluss, Methan-Derby, Kristallschlucht): laufen Dünung und Kielwasser in Bewegung ruhig (kein Flimmern in der Ferne, kein Sprung beim 8-m-Schritt des Fensters, keine Naht am Rand des feinen Bandes auf Aquilaris)? Wirkt der Schaum wie aufgewühltes Wasser? Stellschrauben: `waterField.ts` – `WAVE_DEPTH`, `WAVE_RIM`, `WAVE_RING` (wie schnell das Wasser nachschwingt), `WAVE_CALM`, `FOAM_FAST` / `FOAM_SLOW`, `FOAM_CORE`; `terrainMaterial.ts` – `SWELL_WAVES`, `WAKE_SLOPE`, `CREST_TINT`; `Game.update` – `SWELL.amp` nach Wind. Nie gesehen: Bewegung, Regen und Sturm, ein volles Feld, die Cockpit-Kamera.
- [ ] Fluides Wasser: ob beim ersten Flug über einen See Pipelines nachkompiliert werden (Ruckler), ist nicht gemessen.
- [ ] **Schnee am Gaming-PC fahren** („Ultra"; Frostspalt-Ring, Heulerschlucht-Sprint): wirkt der Schneefall in Bewegung dicht und fein – oder wie Regen, oder wie Schmutz vor hellem Himmel? Flimmern die fernen Tupfer? Ist das Schneefegen über Eis zu stark? Stellschrauben: `particles.ts` – `snowFlakes`, `SNOW_CAP`, `SNOW_SIZE`, `SNOW_NEAR_SHARE`, `SNOW_SHADE` (Ton der schattigen Flocken), `SNOW_SHUTTER` / `SNOW_STROKE` (Strichlänge), `snowDust` (Eiskristalle); `terrainMaterial.ts` – `DRIFT_SNOW`; `surfaces.ts` – `drift` je Untergrund. Nie gesehen: Bewegung, Nacht, voller Schneesturm, klares Wetter.
- [ ] **Oovo IV am Gaming-PC von Hand fahren** (beide Strecken sind neu, gefahren haben sie nur die Gegner der Simulation): findet und trifft man die Gabelungen bei 120 m/s? Ist die Hochbahn des Henker-Sprints fair (47 m hinab mit bis zu 12 % Gefälle; sie bringt dem Gegner 4,4–5,0 s – mehr als die drei anderen Nebenstrecken mit 1,8–3,4 s)? Sie zu verlängern oder enger zu führen wäre die Stellschraube. Sind die Pfeiler im Stollen zu gemein? Stellschrauben: `data.ts` – `alts` (Punkte, `hw`); `trackBuilder.ts` – `ALT_GRADE`, ein Hindernis je 450 m. Messen: `node tools/ci/out/routes.mjs oovo` / `executioner`.
- [ ] **Oovo IV, Wachtürme am Gaming-PC ansehen** (gesehen wurden nur Standbilder): schwenken die Suchscheinwerfer ruhig, stört der Lichtfleck auf dem eigenen Pod, sind es zu viele oder zu wenige Türme? Stellschrauben: `prison.ts` – `TOWER_STEP` (Abstand), `BEAM` (Kegel), `POOL` / `POOL_ADD` (Fleck), `SWING` / `LOCK_UP` / `LOCK_DOWN` (wie schnell ein Turm einen Pod fängt und loslässt), `SPOT_SPEED` (Streichen). Nicht gebaut: Ton (Alarm, Dröhnen der Station), Himmelsstrahler an den fünf großen Türmen der Skyline.
- [ ] **Oovo IV, Mondstaub am Gaming-PC ansehen** (gesehen wurden nur Standbilder): wirkt der Wirbel in Bewegung als Wirbel, ist der Staub fein genug, ist es zu viel oder zu wenig? Bildrate mit einem vollen Feld dicht beieinander: der Pool hat auf „Hoch" 7100 Plätze, auf „Ultra" 10 400; ist er voll, verschwinden die ältesten Partikel früher. Stellschrauben: `particles.ts` – `WHIRL_*` (Drehung, Weite, Spirale), `MOON_LIGHT` / `MOON_DULL` / `MOON_WISP` / `MOON_BODY` / `MOON_HAZE` (Töne), die Mengen und Größen in `moonDust`, `MOON_DUST_ROOM`, `MOON_WAKE_REACH` / `MOON_WAKE_FADE` (wie weit voraus ein Gegner noch Staub wirft). **Staub in der Luft der Bergwerke:** wirken die Striche bei 120 m/s wie Staub oder stören sie wie ein Funkenregen? Stellschrauben: `MINE_MOTES` (Menge), `MOON_MOTE` (Helligkeit), Größe und Lebensdauer in `Particles.mote`.
- [ ] **Staubfahnen der Gegner jenseits von 62 m auf den anderen Welten** – Entscheidung des Nutzers. Befund (2026-12-05): alles, was ein Gegner wirft, entsteht nur 16–62 m vor der Kamera (`emitScale` in `Game.updateVisuals`, gedacht für die Abgasflammen). Staub und Gischt waren für „bis 260 m" geschrieben und kamen dort nie an. Für Mondstaub ist das aufgehoben. Für Sand, Schnee, Asche und Gischt bräuchte es eine Menge, die mit dem Abstand ausdünnt, und Platz im Pool: auf „Niedrig" hat er 860 Plätze, eine Staubfahne hält dort rund 145 Partikel je Pod – fünf Gegner und der Spieler füllen ihn. Danach jede Welt neu ansehen.
- [ ] Oovo-IV-Gefängnis: die Abkürzung (714 m statt 988 m) bringt dem Gegner höchstens 0,6 s (vier Gegner: −0,1 … +0,6 s) – ein enger Knick, langsamste Stelle 29–53 m/s. Der Höhlenabzweig der Erzkaverne ist gleich lang wie die Hauptstrecke und kostet ihn 1,1–2,1 s; einer von vier geprüften Gegnern (Pod 7) verpasst die Einfahrt (für Spieler eine zweite Linie, kein Gewinn). Messen: `node tools/ci/out/routes.mjs oovo <Pod>`.
- [ ] Henker-Sprint: die Erzkaverne hat keinen Höhlenabzweig – jeder Kandidat hatte einen Knick (28 m Radius), der Gegner flog ihn nicht. Die Regel „kein Abzweig mit Kurve unter 45 m" (`tryCaveBranch`) gilt bisher nur auf Oovo IV: Magma, Kristall und Heuler haben so einen Abzweig; dort würde sie das Layout verschieben.
- [ ] Gabelung von einem gebauten Deck auf eine Nebenstrecke: im Zwickel zwischen beiden Decks fehlt auf bis zu etwa 7 m eine Bodenplatte (Optik: man sieht dort auf den Mond hinunter).
- [ ] Methan-Derby: die Abkürzung trifft nicht jeder Gegner (`node tools/ci/out/routes.mjs methane 2`: „DID NOT TAKE IT"; Pod 0 und 5 nehmen sie und gewinnen 1,4–1,6 s) – bestand schon vorher, fiel erst mit dem neuen Werkzeug auf.

## 11. Alle Strecken aufwendiger, vier neue Strecken (2026-12-05, Zweig `nextgen-g`) – was offen ist
Protokoll: [2026-12-05](docs/verlauf/2026-12-05-alle-strecken-aufwendiger.md) (dort je Welt „Nicht geprüft").
- [ ] **Noch zu bauen:** Ando Prime · Vulkanwelt (+ neuer Sprint) · Dschungelmond (+ neuer Rundkurs) · Aquilaris (+ neuer Sprint) · Kristallschluchten (+ neuer Rundkurs) · Malastare. Reihenfolge und Vorgehen: `HANDOFF.md`.
- [ ] **Tatooine am Gaming-PC von Hand fahren** (gefahren haben die drei neuen Layouts nur die Gegner der Simulation): findet man die Gabelungen bei 120 m/s – vor allem die direkt hinter einem Tunnel oder einer Brücke (Boonta: beide; Dünenpass: Stollen; Mos Espa: Stollen hinter der Grand-Prix-Brücke)? Ist der 70-m-Buckel der Mos-Espa-Hochbahn fair? Stellschrauben: die Punkte in `TrackDef.alts` (`src/game/data.ts`), neu suchen mit `tools/ci/altplan.ts`.
- [ ] Mos-Espa-Arena: die Abkürzung quer durch die innere Schleife bringt dem Gegner 3,8–4,7 s – so viel wie eine Nebenstrecke. Entscheidung des Nutzers nach der Probefahrt: lassen (sie ist eng) oder mit einem anderen Hinweis in `shortcuts` verlegen (Hinweis 14 ergab eine langsamere).
- [ ] **Rennlager und Ausgucke ansehen** (gesehen wurden nur Standbilder auf „Hoch"): wehen die Wimpel ruhig, wirken die Flammen, sind es zu viele oder zu wenige, stört etwas die Sicht auf die Strecke? Stellschrauben: `ambience.ts` – `CAMP_STEP` / `LOOK_STEP` (Abstand), `CAMP_MAST` / `RIM_MAST` (wie viel Mast über Fahrbahn und Wandkante ragt), `RIM_FLAG` (Wimpelgröße am Rand), `LAMP_DAY` / `GLOW_DAY` / `FLAME_DAY` (Helligkeit am Tag), `POOL` / `POOL_ADD` / `POOL_R` (Feuerschein am Boden).
- [ ] Rennlager stehen oft in einer Senke hinter der Felsreihe (das Gelände neben offener Fahrbahn liegt 1–13 m tiefer): von der Fahrbahn sieht man dann Masten, Wimpel, Lichterkette und Feuerkörbe, Zelte und Sonnensegel nur aus der Luft (Intro-Flug, Sprünge). Ebene Plätze auf Fahrbahnhöhe wären ein Eingriff ins Gelände (`terrain.ts`) – nicht gemacht.
