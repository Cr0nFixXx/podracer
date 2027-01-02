# STATE.PART3.md
Part of the Skill: arena-wa-state. Statusdatei von Teil 3. `STATE.md` gehört Teil 2 und bleibt unberührt. Ältere Sitzungen: [Archiv bis Sitzung 15](docs/verlauf/teil3/STATE-bis-sitzung-15.md).

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `Claude_part3_base`, Commit `e9873cb917756afb024bbd5734285ddb1609b3ab`

**Session Branch:** `arena-dev-Part3-B_CLAUDE_7E` (bis 28.12.2026 `01a29e8b-7e1a-7703-97d1-4b155e417722_Part3_CLAUDE_7E`)

**Last Successful Commit:** `406c11f` (3ZZU Tarn Cyclone, 3ZZV Halo-9, 02.01. 18:25): beide Hälften der Pflichtprüfung an `61ef6cd` grün bis auf einen Test, dessen Regel veraltet war. Der betroffene Anteil (80 Modultests) an `406c11f` wiederholt und bestanden. Davor `9ae33a6` (3ZZQ Bastion, 3ZZR Silex, 3ZZS Vesper, 3ZZT Voltspire, 02.01. 07:19): volle Pflichtprüfung auf beide Maschinen verteilt, beide Hälften BESTANDEN, 641 Modultests, keine Ausnahme. Davor `4601d1c` (3ZZP Khepra S6, 02.01. 03:55): `gates.sh` am Stück grün, 641 Modultests, keine Ausnahme. Davor `1e68d22` (3ZZO VORTEX-09 mit Fenster im Hitzemantel, 02.01. 03:02): `gates.sh` am Stück grün, 641 Modultests, keine Ausnahme. Davor `18f74cb` (3ZZM GPT-01, 01.01. 19:15): `gates.sh` grün, 641 Modultests. Testteil 1/5 brach bei 3,6 GB ab und bestand in der Wiederholung allein. Davor `fea6b0b` (3ZZN austauschbare Klappen, 01.01. 18:05): `gates.sh` grün, 641 Modultests. Ein Testteil brach bei 4,3 GB ab und bestand in der Wiederholung allein. Davor `2b9cfb7` (3ZZK Vanta Rift und 3ZZL CODEX-01, 01.01. 15:42): `gates.sh` am Stück grün, 641 Modultests, keine Ausnahme. Davor `c9efcea` (3ZZI Vollverkleidung für sechs Racer und 3ZZJ Lagerböcke und Stützen, 01.01. 07:48): `gates.sh` am Stück grün, 641 Modultests, keine Ausnahme. Davor `e195e94` (3ZZG, Endung der gepackten Bausätze und schnelleres Packen, 01.01. 06:14): `gates.sh` am Stück grün, 638 Modultests, keine Ausnahme. Davor `8a7e263` (3ZZG Bausätze als Netze gepackt, Issue 64, und 3ZZH Merge von Teil 2 `4ec521d`, nur noch WebGPU, 01.01. 05:43): `gates.sh` am Stück grün, 638 Modultests, keine Ausnahme. Davor `8a98945` (3ZZE Große Klappen, Vollverkleidung, Innenleben und 3ZZF Lampenfarbe, 01.01. 04:40): `gates.sh` am Stück grün, 634 Modultests, keine Ausnahme. Davor `472139d` (3ZZC Rammbug des Widders und 3ZZD Merge von Teil 2 `f75a9b0`, 01.01. 02:44): `gates.sh` am Stück grün, 630 Modultests, keine Ausnahme. Davor `7bbe22b` (3ZZA Gondeln und 3ZZB Merge von Teil 2 `545e765`, 01.01. 02:10): `gates.sh` am Stück grün, 629 Modultests, keine Ausnahme. Davor `a862b6e` (3ZZ, Bausätze in Stücken, Issue 57, 01.01. 01:50): `gates.sh` am Stück grün, 627 Modultests, keine Ausnahme. Davor `6205641` (3ZY, Merge von Teil 2 `e42b102`, 31.12. 22:48): `gates.sh` am Stück grün, 625 Modultests, keine Ausnahme. Davor `ebcd17c` (3ZW und 3ZX, Halter und Sitze, 31.12. 22:37): `gates.sh` am Stück grün, 625 Modultests, keine Ausnahme. Davor `6f5b0d1` (3ZV, frei schwebende Anbauten, 31.12. 21:05): `gates.sh` am Stück grün, 624 Modultests, keine Ausnahme. Davor `c870e66` (3ZU, Tragwerk auf „Hoch“, 31.12. 20:46): `gates.sh` am Stück grün, 623 Modultests, keine Ausnahme. Davor `0dbb275` (3ZT, Merge von Teil 2 `7a0b78a`, 31.12. 20:09): `gates.sh` am Stück grün, 622 Modultests, keine Ausnahme. Davor `a1c336b` (3ZR und 3ZS, Leitwerke und Schwebewerk, 31.12.): `gates.sh` am Stück grün, 622 Modultests, keine Ausnahme. Davor `71d9937` (3ZQ, Lackalterung, 31.12. 15:44): `gates.sh` am Stück grün, 620 Modultests, keine Ausnahme. Davor `f281349` (3ZP, Klappen und Hangar, 31.12. 14:54): `gates.sh` am Stück grün, 619 Modultests, keine Ausnahme. Davor `a6781df` (3ZO, Kufen und Tragwerk, 31.12. 14:20): `gates.sh` am Stück grün, 617 Modultests, keine Ausnahme. Davor `ec6f836` (3ZM und 3ZN, abreißbare Bleche an acht weiteren Racern, dazu der Merge 3ZL, 31.12. 07:57): `gates.sh` am Stück grün, 616 Modultests, keine Ausnahme. Davor `f4e2af2` (3ZJ Gondelkratzer und 3ZK Merge, 31.12. 05:59), 614 Modultests, alle Strecken, Netz und Builds grün, die Modultests in zwei Hälften auf zwei Maschinen (Speicher, siehe PROBLEMS). Davor `94043d3` (Stil-Teile auf Blechen, 607 Modultests), `f39aeec` (Kratzer ohne Delle und Klappenflug, 606 Modultests), `d5126dc` (eigene Düsen, 603 Modultests), `e9af458` (3ZI, Merge mit Teil 2, 30.12. 22:41, 600 Modultests). Davor `51a0033` (3ZF, 3ZH und erster Teil von 3ZG, 30.12. 03:55): `gates.sh` ohne Einzeldatei-Build (Issue 42) grün, 598 Modultests, keine Ausnahme.

**Remote:** `origin`

**Pull Request:** Keiner. Nur der eigene Branch ist für Pushes freigegeben, kein Merge nach `Claude_proto`.

## TASK DESCRIPTION

**Session Number:** 44

**Goal:** 26 Pods, ihre Cockpits, Fahrer und Schäden auf das Niveau des Demo-Racers heben.

**Scope and exclusions:** [PLAN.PART3.md](PLAN.PART3.md), Grenze zu Teil 2 und Schnittstellen in [PART3.AGENT.HANDOFF.md](PART3.AGENT.HANDOFF.md). IDs, Reihenfolge, Fahrwerte und Kollisionsformen bleiben. Alle Formen und Fahrer sind eigene Entwürfe.

**Acceptance criteria:** Jeder Schritt erfüllt die Abnahme in seinem Plan. `node tools/ci/bereiche.mjs teil3` meldet keine fremde Datei.

**Required checks:** `bash tools/harness/gates.sh <commit>` (npm run check, harness:build, build:web, check:net, build), dazu Bildproben des betroffenen Racers auf WebGPU.

## TODO PROGRESS LIST

3. [ ] *Teil 3: Pods, Cockpits, Fahrer, Schaden*
   - [x] *3A: Pod-Schmiede*
   - [x] *3B: Lack, Metall, Alterung*
   - [x] *3C: Klappensystem (Urteil des Auftraggebers offen)*
   - [x] *3D: Triebwerk, Düse, Abgas, Hitze*
   - [x] *3E: Überlast und Funken*
   - [x] *3F: Schwebephysik*
   - [x] *3G: Schadensmodell*
   - [x] *3H: Crash und Explosion*
   - [x] *3I: Cockpits und Armaturen*
   - [x] *3J: Fahrer*
   - [x] *3K: Animationen*
   - [x] *3L: Tuning- und Style-Teile*
   - [x] *3M: alle 26 Racer (3MA bis 3MZ, abgenommen 28.12.)*
   - [x] *3N: Hangar und Vorschau*
   - [x] *3O: Abnahme Teil 3*
   - [x] *3P, 3U, 3V: Merges mit Teil 2 (`49254e7`, `de27c41`, `0c55ae7`)*
   - [x] *3Q: Zellen-Schmiede für das Remake (Vorlage FL-01 Firnläufer)*
   - [x] *3R: Cockpit-Rümpfe aus geschmiedeten Paneelen*
   - [x] *3S: Eigene Namen, Farben und Bugformen für Racer 1 bis 9*
   - [x] *3T: Beschriftung aller Racer, Klappen weiter offen*
   - [x] *3W: Cockpits ohne analoge Anzeigen (Urteil offen)*
   - [x] *3X: Eigenes Heck je Racer (Urteil offen)*
   - [x] *3Y: Eigene Düse je Racer (Urteil offen)*
   - [x] *3Z: Eigene Leine zwischen Triebwerk und Cockpit je Racer (Urteil offen)*
   - [x] *3ZA: Eigener Energie-Binder je Racer (Urteil offen)*
   - [ ] *3ZB: Gondel-Heck aus Blender (Cinder, Widder, Nautil, Helix und Gabbro fertig, offen: Dorn Manta, GPT-01, Bastion, jeweils mit ihrem Block)*
   - [x] *3ZD: Merge mit Teil 2 (`489fcf8`)*
   - [ ] *3ZC: Eigene Bauart je Racer, Issue 32 (fertig: Widder, Nautil, Kestrel, Helix. Block A: Cinder, Aurora, Gabbro, Ironclad geprüft, Urteil offen. Danach 18 Racer in Block B bis F)*
   - [x] *3ZF: Gabbro neu (rund, offener Einlauf, neue Finne), keine Streben mehr vor den Einlässen (Issue 32, 30.12. 02:16, Urteil offen)*
   - [x] *3ZG: Leistung der Pods auf Ultra und Extrem (Issue 32, 30.12. 02:06; der gemeldete Rückstand kam von fremder Last auf der geteilten Karte, übrig sind 3 bis 4 %)*
   - [x] *3ZH: Looks, Karosserieteile und Klappen zum Tauschen (Issue 32, 30.12. 02:30, Urteil offen; Looks für Stiletto, Boreas, Starling, Vanta, CODEX, GPT und VORTEX folgen mit ihrem Umbau)*
   - [x] *3ZI: Merge mit Teil 2 (`b67acfd`, letzter geprüfter Stand von Agent 9E)*
   - [x] *3ZK: Merge mit Teil 2 (`5ef6ebd`), Triebwerksdaten als eigene Datei, Bau mit 2 GB (Issue 49)*
   - [x] *3ZL: Merge mit Teil 2 (`8444465`, letzter geprüfter Stand von Agent 9E)*
   - [x] *3ZM: Abreißbare Bleche an den vier Mustern Widder, Nautil, Kestrel und Helix (Issue 32, 30.12. 22:23), Form unverändert*
   - [x] *3ZN: Abreißbare Bleche an Block A: Cinder, Aurora, Gabbro und Ironclad, Form unverändert*
   - [x] *3ZP: Hangar baut nach jeder Änderung neu, Klappen zum Tauschen passen zu jedem Pod (Issue 32, 31.12. 13:41)*
   - [x] *3ZQ: Lack altert an Kanten und Anströmseite statt in runden Flecken (alle zwölf umgebauten Racer)*
   - [x] *3ZR: Leitwerke von Starling und Stiletto und Schwebewerk aller Gondeln aus Blender, Sitz des Stiletto in der Kanzel*
   - [x] *3ZS: Leitwerke von Kestrel, Nautil und Helix aus Blender*
   - [x] *3ZO: Kufen, Träger und Schürzen aus Blender (Widder, Ironclad, Gabbro), Einlauf des Ironclad frei, neuer Test (Issue 32)*
   - [ ] *3ZJ: Nackter Unterbau und geschmiedete Karosserie, deren Bleche verkratzen, verbeulen und abfliegen (Issue 32, 30.12. 22:23), zuerst an Block B: Boreas, Stiletto, Starling, Cicada*
   - [x] *3ZE: Abgasstrahl an der Lippe jeder Düse, eigener Strahl je Racer (Issue 32, Nachtrag vom 29.12. 21:37, Urteil offen)*
   - [x] *3ZT: Merge mit Teil 2 (`7a0b78a`)*
   - [x] *3ZU: Tragwerk unter den Gondeln auch auf „Hoch“, Streben des Aurora*
   - [x] *3ZV: Frei schwebende Anbauten an Stiletto, Gabbro, Cicada und Boreas*
   - [x] *3ZW: Halter für alles, was in den offenen Triebwerken schwebte (alle zwölf umgebauten Racer)*
   - [x] *3ZX: Sitze der Piloten stehen auf dem Wannenboden*
   - [x] *3ZY: Merge mit Teil 2 (`e42b102`)*
   - [x] *3ZZ: Bausätze in Stücken, Rennen starten auch auf Webhosts mit Größengrenze (Issue 57)*
   - [x] *3ZZA: Nichts schwebt mehr in den Gondeln, Rammbug des Widders richtig herum*
   - [x] *3ZZB: Merge mit Teil 2 (`545e765`)*
   - [x] *3ZZC: Rammbug des Widders aus Blender*
   - [x] *3ZZD: Merge mit Teil 2 (`f75a9b0`), Riff doppelt so schnell*
   - [x] *3ZZH: Merge mit Teil 2 (`4ec521d`), nur noch WebGPU (Issues 46, 63)*
   - [x] *3ZZG: Bausätze als Netze gepackt, der Bau passt wieder auf den Host (Issue 64)*
   - [x] *3ZZF: Lampen sagen selbst, welche Farbe sie haben (Issue 61)*
   - [x] *3ZZN: Austauschbare Klappen neu entworfen: Wabengitter, Pfeillamellen, Krallen (Issue 53, 01.01. 17:09, Urteil offen)*
   - [ ] *3ZZW: Block E, Dorn Manta neu (Rochenform, Welle aus vier Querlamellen, zwei Rohrkühler, Issue 53). Danach offen: Sextant (Entwurf begonnen, siehe NEXT STEP), Quartett*
   - [x] *3ZZV: Block D, Halo-9 neu (Nadel in einer Ringspule, vier Spiegelsegel und vier innere, Düse im eigenen Ring, Issue 53). Danach offen: Manta, Sextant, Quartett*
   - [x] *3ZZU: Block D, Tarn Cyclone neu (Planetengetriebe, fünf Schaufeln über Umlenkgittern, Faltendüse, Issue 53)*
   - [x] *3ZZT: Block D, Voltspire neu (Hochspannungssäule, vier Gitterflossen, quadratische Düse, Issue 53). Danach offen: Tarn Cyclone, Halo-9, Manta, Sextant, Quartett*
   - [x] *3ZZS: Block D, Vesper K-6 neu (flache Linse, vier Fächerblätter, Düse im Kugelgelenk, Issue 53)*
   - [x] *3ZZR: Block D, Silex V3 neu (dreiseitig, drei Linearmotoren, drei Segel, Dreiecksdüse, Issue 53)*
   - [x] *3ZZQ: Block D, Bastion R-4 neu (vier Turbinen im Gusskreuz, drei Tore, Kragendüse, Issue 53)*
   - [x] *3ZZP: Block D, Khepra S6 neu (sechs Ringgehäuse auf Bronzebälgen, zwei Hauben mit Faltkühlern, Gliederdüse, Issue 53, 01.01. 19:34). Danach offen: Sextant, Quartett, Tarn Cyclone, Halo-9, Manta, Voltspire, Vesper, Silex*
   - [x] *3ZZO: VORTEX-09 neu (Axialturbine mit gewundenen Kanälen, sechs Sichelklappen, Irisdüse, Issue 53)*
   - [x] *3ZZM: GPT-01 neu (Kältemaschine, Issue 53, Urteil offen)*
   - [x] *3ZZL: CODEX-01 neu (gebundenes Buch, drei Blätter je Schulter, Issue 53)*
   - [x] *3ZZK: Block C, Vanta Rift neu (Riss, Scherben, vier große Klappen, Issue 53)*
   - [x] *3ZZJ: Keine schwebenden Klappen, wenn die Karosserie abgenommen ist (Issue 53, 01.01. 06:28), zuerst Nautil, dann alle Racer*
   - [x] *3ZZI: „Vollverkleidung“ schließt die Triebwerke wirklich: sechs Racer, gemessen (Issue 53, 01.01. 02:20)*
   - [x] *3ZZE: Große, eigene Klappen, mehr Karosserie mit „Vollverkleidung“, mehr Innenleben (Issue 53, 01.01. 02:20)*

## Regeln (Nachträge):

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

**Step:** 3ZZW

**Status:** `PENDING_CHECKS` für 3ZZW (Dorn Manta). 3ZZU und 3ZZV sind `VERIFIED` (`406c11f`).

- **Sitzung 44, 3ZZW, Dorn Manta im Spiel:** neue Datei `block_e.py`, 21 Teile. Linsenförmiger Körper statt Kasten, zwei Buglappen, drei Querlamellen je 2,6 × 1,04 m und eine geteilte, die auch lenkt, Bauchplatte, Schuppenschürze über der Schlitzdüse, Schwingen und Flossen aus Blender. Die Düsenform bleibt `vector2d`, sie gehört nur ihm. 69.260 Dreiecke auf „Hoch“, 534.226 auf „Ultra“. [Bericht](docs/verlauf/teil3/2027-01-02-manta.md)
- **Sitzung 44, Testregeln für flache Triebwerke:** Der Weg einer Klappe zählt dort als Höhe über der Mittelebene, die Schlitzdüse wird an ihren zwei Keilreihen gemessen, `SLIM` kennt den Manta (0,40 m). Nichts davon ändert die übrigen Racer.
- **Sitzung 44, Falle:** Klappe neben der Mitte eines flachen Körpers: `at` = Winkel der Haut (Blender druckt ihn), bei ungleichen Hälften `same: true`. `lag` nie an einer Lenkklappe. Messskripte auf der GPU-Maschine: `kipp7e.ts` (Schieflage), `fern7e.ts` (Blech neben der Haut), `teile7e.ts` (Dreiecke je Bauteil), alle in `/root/work/tools/ci/`.
- **Sitzung 44, aufgeräumt:** `podCells2.ts` enthält nur noch gemeinsame Kerne, die leere Racer-Tabelle `LATE` ist weg.

- **Sitzung 44, FAIL von `61ef6cd`:** `halo/1, flap 4: "halo_blatt"`. Die innere Segelreihe des Halo behält seit `61ef6cd` beim Klappentausch absichtlich ihre Form (Feld `own`), der Test verlangte noch für jede Klappe ein Ersatzteil. Jetzt gilt dort dieselbe Regel wie für Ruder (`unitPods.ts`), am Spiel ist nichts geändert.
- **Sitzung 44, Umgebung:** `.git` fehlte erneut, lokale Dateien unverändert auf `01cf535`. Vom Remote geholt. `sshpass` ließ sich wieder installieren.

- **Sitzung 43, FAIL von `bb83d9e`:** fünf Tests rot, alle an Tarn und Halo, Builds und die übrigen 636 grün. `Karosserie` (14 statt höchstens 13 Bleche, dazu kannte der Test nur eine Haut), `Lyss Halo-9` (erhabene Streifen auf den Ringsegmenten, 9 mm), `Klappen: one from the shelf` (180.352 Dreiecke, weil auch die innere Segelreihe ersetzt wurde), `Anbauteile` (Düsenverkleidung 7 rückte in den Klappenkranz, weil die Ruder am Düsenhals standen) und `Beschriftung` (Name auf einem Nietband). Behoben im Bauplan, neues Feld `own` an einer Klappe, zwei Testregeln um Ring plus Nadel erweitert.
- **Sitzung 43, Falle:** Ruder dürfen nicht bis an den Düsenhals reichen (Tarn: hinten höchstens z -2,30 bei Triebwerksende -2,60), sonst weichen wählbare Düsen nach hinten aus. Und sie müssen steiler als 45 Grad stehen, sonst zählen sie als Höhenruder.

- **Sitzung 43, 3ZZU, Tarn Cyclone im Spiel:** 23 Teile, fünf Schaufeln je 1,82 × 1,96 m (ein Körper, fünfmal), darunter Felder aus Umlenkschaufeln, neue Düse `falten`, Finne über dem äußeren Gussarm statt im Scheitel, Kufen und Finne aus Blender (`podLayouts.ts`, auch für „Klassik“). 93.966 Dreiecke auf „Hoch“, 597.098 auf „Ultra“.
- **Sitzung 43, 3ZZV, Halo-9 im Spiel:** 26 Teile, Ring als Spule aus 24 Paketen, vier Segel je 2,28 × 1,72 m und vier innere (`lag` 0,2), neue Düse `kranz`. 95.846 und 598.224 Dreiecke. [Bericht für beide](docs/verlauf/teil3/2027-01-02-tarn-halo.md)
- **Sitzung 43, Bildrate (`9ae33a6`, „Ultra“, `pods42.sh`, ein Lauf):** Aurora 43,9 ms, Voltspire 42,1, Vesper 42,4, Silex 41,8. Kein Racer langsamer als die Aurora.
- **Sitzung 43, Falle:** Blender liest aus `/root/bl/src`. `back7e.sh` backt sonst den alten Stand und meldet „0 Teile eingesetzt“. Neu: `/root/bin/back43.sh` gleicht vorher ab.
- **Sitzung 43, Falle:** Liegt eine Klappe im Scheitel, müssen `spineA` und `spineB` auf einen festen Streifen zeigen, sonst steht eine wählbare Finne auf der Klappe (`nozzle`, Anbauteile).
- **Sitzung 43, Falle:** Innere Klappen brauchen mindestens 35 cm Weg am freien Ende (`Eigene Bauart`), bei 0,66 m Länge also `gain` ab 0,76.
- **Sitzung 43, Umgebung:** `.git` fehlte erneut, vom Remote geholt. `sshpass` lässt sich nicht mehr installieren, `SSH_ASKPASS` mit `SSH_ASKPASS_REQUIRE=force` ersetzt es. Keine offenen Issues an 7E, 69 ohne Antwort.

- **Sitzung 42, FAIL von `3640d70`:** GPU-Hälfte rot, drei Tests, alle am Voltspire: `Voltspire: its engines are mostly closed` (früherer Hinweis des Auftraggebers „zu offen“, der Test kannte zudem nur Haut am Kern und keine Bleche), `Düsen` (Silex und Voltspire zu ähnlich, 0,31 statt mehr als 0,4) und `Lagerböcke` (`podHinges.json` nach der letzten Kernänderung nicht neu gemessen). Behoben: zwölf Fenster je Flosse statt jeder zweiten Raute, kurze weite Düse, neu gemessen. CPU-Hälfte: net, tsc, sim und pods grün, die Modultests liefen beim Abbruch noch.
- **Sitzung 42, Falle:** Nach jeder Änderung an `*_kern` auch die Lager neu messen (`vier_messen.sh`), `miss_p.sh` allein genügt nicht. Und nie per SSH Prozesse nach einem Muster beenden, das im eigenen Aufruf steht: Die Sitzung trifft sich selbst.
- **Sitzung 42, 3ZZT, Voltspire im Spiel:** 20 Teile, vier Gitterflossen je 1,12 × 3,32 m (ein Körper, viermal eingesetzt, zwölf Fenster je Flosse), Düse `delta` mit vier Lamellen, kurz und weit. 89.350 Dreiecke auf „Hoch“, 493.960 auf „Ultra“.
- **Sitzung 42, 3ZZS, Vesper K-6 im Spiel:** 23 Teile, vier Fächerblätter (gestaffelt über `lag` und `gain`), Bauchklappe, neue Düse `gimbal`. 86.994 und 535.572 Dreiecke. Breite 0,54 m über der Kollisionsform, Grenze 0,55.
- **Sitzung 42, 3ZZR, Silex V3 im Spiel:** 17 Teile, drei Segel je 1,49 × 2,98 m (ein Körper, dreimal), drei Schienen (ein Körper, Bruchteile `crest`, `spar±`), neue Düse `delta`. 85.514 und 525.818 Dreiecke. [Bericht für alle drei](docs/verlauf/teil3/2027-01-02-silex-vesper-voltspire.md)
- **Sitzung 42, Falle:** Berührt ein fester Teil des Kerns ein Bruchteil weit weg von dessen Fuß, sucht `Schaden: every part` die Naht dort und lässt einen Stumpf stehen. Die Führungsstäbe des Silex laufen deshalb mit Abstand innen an den Feldringen vorbei.
- **Sitzung 42, Falle:** Klappen zur Mitte hin höchstens bei 49 Grad gilt für den **Scharnierwinkel**. Auf einem flachen Körper ist das die Normale, nicht der Ort (`servos`).
- **Sitzung 42, Falle:** `r` in `kitPoints` muss außerhalb der Panzerung liegen. Liegt der Fuß eines Anbauteils darin, zählt es als schwebend (Grenze 6 % über alle Racer, der Bastion allein hatte 17 von 48).
- **Sitzung 42, Falle:** `convert` auf der GPU-Maschine schreibt kein AVIF, die Datei heißt nur so. Werksbilder mit `sharp` aus dem WebP kodieren (Qualität 58, 4:4:4).
- **Sitzung 42, Größe des Baus:** 109 von rund 119 MiB, die der Host annimmt (`npm run build` warnt). Fünf Racer fehlen noch, je rund 0,5 MiB. Vor dem nächsten Merge mit Teil 2 nachsehen.
- **Sitzung 42, neue Skripte (CPU-Maschine):** `/root/bin/vier_messen.sh <ausgabe> "<id> …" <Testgruppe> …` misst mehrere Racer parallel und fährt dann die Gruppen. In `/root/work/tools/ci/`: `abstand7e.ts` (Blech gegen Plan), `weg7e.ts` (Anbauteil im Klappenweg), `fuss7e.ts` (Anbauteile ohne Standfläche).

- **Sitzung 42, FAIL von `08c2370`:** CPU-Hälfte bestanden, GPU-Hälfte rot: `Karosserie: the engine is finished without a sheet …`, Stirnblech des Bastion 0,185 m neben der Haut. Ursache: Die Ecken des Bastion sind abgefast, die Zellform im Plan (`skin` in `podCells3.ts`) hatte scharfe Ecken und stand dort bis 0,201 m ab, in allen Detailstufen. Anbauteile hätten an den Ecken geschwebt. Behoben an der Form, nicht an der Testgrenze: jetzt höchstens 0,127 m. Neu gemessen, grün: `Karosserie`, `Anbauteile`, `Ohne Karosserie`, `Zellen`, `Beschriftung`, `Vollverkleidung`, `Eigene Bauart`, `nozzle`, dazu das Audit des Bastion.
- **Sitzung 42, Umgebung:** `.git` fehlte erneut, lokale Dateien unverändert auf `01cf535` (nur Dateirechte). Vom Remote geholt. Keine offenen Issues an 7E, Issue 53 ist geschlossen („mach den rest auch“). Alte Branch-Namen stehen nur noch als Herkunftsvermerk in den Dokumenten.

- **Sitzung 41, 3ZZQ, Bastion R-4 im Spiel:** 20 Teile aus Blender in `block_d.py`, neue Düse `kragen`, drei Tore je 1,68 × 3,0 m, Binder vorn am Bug statt am Heck, alter Entwurf als „Klassik“. 69.946 Dreiecke auf „Hoch“, 412.212 auf „Ultra“. Keine „Vollverkleidung“, er ist ab Werk geschlossen. [Bericht](docs/verlauf/teil3/2027-01-02-bastion.md)
- **Sitzung 41, Fehler in `karosserie.py` behoben:** `lines` ersetzte bei grobem Raster den Blechrand durch die zweite Knickkante. Alte Teile sind nicht neu gebacken.
- **Sitzung 41, Falle:** Der Kern muss ohne Bleche ein Stück sein (`Ohne Karosserie`, `Anbauten`). Schächte, Platten und Sockel überlappen lassen, das Schleppauge braucht einen eigenen Sockel im Kern.
- **Sitzung 41, Falle:** Ein Schild auf einem Blech, das beide Triebwerke gemeinsam nutzen (`kinn`), steht links gespiegelt. Den Platz auf beiden Seiten freihalten.

- **Sitzung 41, 3ZZP, Khepra S6 im Spiel:** 23 Teile aus Blender in der neuen Datei `block_d.py`, neue Düse `glieder` (drei Kränze), zwei Hauben je 1,66 × 2,45 m, darunter zwei Faltkühler, die 20 % später ausschwenken, Rammbügel statt Hörner, „Vollverkleidung“ am Heck, alter Entwurf als „Klassik“. 95.918 Dreiecke auf „Hoch“, 585.082 auf „Ultra“ (mit allen Teilen 637.866). [Bericht](docs/verlauf/teil3/2027-01-02-khepra.md)
- **Sitzung 41, Falle:** Eine Klappe ganz aus Metall bricht `flapShell` ab, sie braucht ein Teil mit `hull` oder `hull2`.
- **Sitzung 41, Falle:** Hauben zur Mitte hin höchstens bei 49 Grad, sonst meldet `servos` den Bereich des Binders. Die Serviceklappe (`vent`) muss 1,06 m lang sein (`refit`), `*_technik` mehr als 3.000 Dreiecke auf „Hoch“ und 20.000 auf „Ultra“ haben (`Eigene Bauart`).
- **Sitzung 41, Falle:** Nach `back7e.sh` liegt das Ergebnis nur auf der GPU-Maschine. Erst `triebwerk.json` von dort holen, dann zur CPU-Maschine, sonst misst man den alten Stand.

- **Sitzung 41, FAIL von `b730683`:** rot: `Vollverkleidung: bolted on everywhere …`. Die Druckleitungen über dem Heck des VORTEX tauchten 2,9 cm durch `vortex_voll_mantel2`. Der Mantel hat jetzt oben ein Fenster (±32 Grad, z bis -2,47), in dem die Leitungen liegen. Nur die zwei wählbaren Bleche sind neu gebacken, ab Werk ändert sich nichts. **Vor der Pflichtprüfung eines neuen Racers auch `Vollverkleidung` fahren.**
- **Sitzung 41, Urteil des Auftraggebers (Issue 53, 01.01. 19:34):** „ja sieht gut aus mach den rest auch“. Damit sind die zehn übrigen Pods freigegeben: Sextant, Quartett, Tarn Cyclone, Halo-9, Manta, Voltspire, Vesper, Bastion, Silex, Khepra.
- **Sitzung 41, Umgebung:** `.git` fehlte erneut, lokale Dateien unverändert auf `01cf535`. Vom Remote geholt. Keine neuen Issues an 7E, alte Branch-Namen stehen nur noch als Herkunftsvermerk in den Dokumenten.

- **Sitzung 40, 3ZZO, VORTEX-09 im Spiel:** 22 Teile aus Blender, neue Düse `drall` mit elf Lamellen, sechs Sichelklappen (1,17 × 2,2 m), die nacheinander öffnen, alter Entwurf als „Klassik“, „Vollverkleidung“ am Heck. 95.350 Dreiecke auf „Hoch“, 571.808 auf „Ultra“. [Bericht](docs/verlauf/teil3/2027-01-01-vortex.md)
- **Sitzung 40, 3ZZO, neue Felder:** `same` an einer Klappe (`cell.ts`, `podFlaps.ts`): gleicher Winkel auf beiden Triebwerken, nicht gespiegelt. `framed` im Bauplan (`podCellShop.ts`): eigene Spanten, `bones` entfällt.
- **Sitzung 40, 3ZZO, verworfen:** Der erste Kern hatte drei Spiralgehäuse und sah aus wie ein Turbolader (Issue 32, 29.12.: Turbinen, keine Motoren). Regel 0 in `pods.md` ergänzt.
- **Sitzung 40, Falle:** `B_FAR.update(C_FAR)` muss die letzte Zeile in `block_c.py` bleiben. Steht ein neuer Racer dahinter, fehlt seine Fernstufe und jeder Gegner fliegt mit dem vollen Modell.
- **Sitzung 40, Werksbilder:** 16 Hangarbilder neu (`src/assets/lineup`). Nach jedem Umbau eines Racers `werksbild.mjs` mitfahren, sonst zeigt der Hangar den alten Entwurf.
- **Sitzung 40, Falle:** `sheet(…, cut=…)` auf gewundenen Blechen hinterlässt umgestülpte Splitter. Kiemen aufsetzen statt ausschneiden.
- **Sitzung 40, Falle:** In den Bildvorlagen steht `G` für die Grafikstufe. `bogen.sh` ersetzt es nicht, `paar33.sh` schon.
- **Sitzung 40, Umgebung:** `.git` fehlte erneut, lokale Dateien unverändert auf `01cf535`. Vom Remote geholt. Keine neuen Issues an 7E, 61 ist erledigt.

- **Sitzung 39, FAIL von `b2b03aa`:** rot: FAIL Düsen: Die Düse `jet` mit 20 Lamellen war der des Cinder zu ähnlich. Jetzt 26. Mit 7 und 9 Lamellen und mit `lance` fällt der Test ebenfalls durch. **Vor der Pflichtprüfung eines neuen Racers auch `Düsen` fahren**, nicht nur `nozzle`.
- **Sitzung 39, 3ZZM, GPT-01 im Spiel:** 21 Teile aus Blender, neue Düse `jet` mit 26 Lamellen, alter Entwurf als „Klassik“, „Vollverkleidung“ am Heck. 87.618 Dreiecke auf „Hoch“, 445.910 auf „Ultra“. [Bericht](docs/verlauf/teil3/2027-01-01-gpt.md)
- **Sitzung 39, 3ZZM, offen:** Pumpen, Flaschen und Regler des Innenlebens finden am Brenner keinen Platz (`ohne Platz` in `/root/bl/z_<n>.log`). Anderer Ort oder kleinere Teile nötig.
- **Sitzung 39, Falle:** Nie zwei Testläufe in dieselbe Ergebnisdatei schreiben (`gruppen.sh` nutzt `<datei>.tmp`), sie wird unbrauchbar.
- **Sitzung 39, Urteil des Auftraggebers (Issue 53, 01.01. 17:09):** „sehr gut bin nur noch nicht mit den klappen zufrieden. die austauschbaren klappen sehen noch nicht gut aus, besonders Siebblech und Lamellen.“ Kam nach dem letzten Plan und geht deshalb vor GPT-01.
- **Sitzung 39, 3ZZN, austauschbare Klappen:** `klappen.py` neu. Wabengitter statt Siebblech, Pfeillamellen statt Lamellen, neue Krallen, je Bauart vier Zuschnitte. `cutFor` in `podTrim.ts` wählt den passenden. Vorher gab es eine Vorlage für Klappen, die 0,35- bis 5,1-mal so lang wie breit sind. [Bericht](docs/verlauf/teil3/2027-01-01-tauschklappen.md)
- **Sitzung 39, Falle:** Bohrungen in dünnen Stegen nie per Boolescher Operation, sie zerfallen in Splitter, die sich beim Biegen umstülpen. Ring aus Vierecken nehmen (`holm_`).
- **Sitzung 39, Umgebung:** `.git` fehlte erneut, lokale Dateien unverändert auf `01cf535`. Vom Remote geholt. Die Größengrenzen für `.git` und Sandbox sind vom Auftraggeber aufgehoben.

- **Sitzung 38, FAIL von `902e72f`:** fünf Modultests rot (`refit`, `servos`, `nozzle`, `Zellen`, `Beschriftung`), alle am Vanta. Ich hatte diese Gruppen vorher nicht gefahren. **Vor der Pflichtprüfung eines neuen Racers immer mitfahren: `refit`, `servos`, `nozzle`, `Zellen`, `Beschriftung`.** Behoben in `2b9cfb7`.
- **Sitzung 38, Bildrate auf „Ultra“:** kein Rückschritt im Standardrennen (43,48 ms alt und neu). Mit Vanta oder CODEX als eigenem Pod ist sie **nicht** gemessen, `lauf25.mjs` wählt keinen Pod.
- **Sitzung 38, 3ZZM, GPT-01:** Entwurf modelliert, gebacken und auf einer Kopie gerendert (`/root/gptw` auf der GPU-Maschine). Nicht im Spiel. Bauplan und offene Punkte im [Entwurf](docs/verlauf/teil3/2027-01-01-gpt-entwurf.md). Die Düse `lance` mit sechs Klappen passt nicht.
- **Sitzung 38, Falle:** `pgrep -f` im Stopp-Skript trifft die eigene SSH-Sitzung, sobald der gesuchte Name im Aufruf steht. Stoppen immer als eigener Aufruf (`halt38.sh`).
- **Sitzung 38, 3ZZL, CODEX-01:** 24 Teile aus Blender, Lamellenblöcke zwischen Messingbünden, drei Blätter je Schulter, Innenleben schon auf „Hoch“. Alter Entwurf als „Klassik“. [Bericht](docs/verlauf/teil3/2027-01-01-codex.md)
- **Sitzung 38, 3ZZK, Vanta Rift:** neuer Entwurf in `block_c.py`, 27 Teile aus Blender. Zwei Magnetjoche um eine Plasmazelle, gezackter Riss je Flanke, zwölf Scherben, vier Klappen je 1,20 × 2,62 m, Ionenring, bewegliche Düse. Der alte Entwurf liegt als „Klassik“ in `podClassics.ts`. [Bericht](docs/verlauf/teil3/2027-01-01-vanta.md)
- **Sitzung 38, 3ZZK, Grenzen gehalten:** erster Stand 123.286 Dreiecke auf „Hoch“ und 682.790 auf „Ultra“, jetzt 95.562 und 656.702. Wenig Luft nach oben, neue Teile am Vanta brauchen Einsparungen an anderer Stelle.
- **Sitzung 38, Umgebung:** `.git` fehlte erneut, lokale Dateien unverändert auf `01cf535`. Vom Remote geholt. Keine neuen Issues an 7E.

- **Sitzung 37, 3ZZJ, schwebende Klappen und Anbauten:** Klappen hingen nur an ihren Stellzylindern, 6 bis 63 cm über dem nackten Triebwerk. Neu `tools/ci/podsHinges.ts`, `podHinges.json`, `podPosts.json`, `bearings` in `podFlaps.ts`, `posts` in `podCellShop.ts`. [Bericht](docs/verlauf/teil3/2027-01-01-lager.md)
- **Sitzung 37, Pflichtprüfung von `bf111a3` abgebrochen:** nach 16 Minuten noch in den Modultests (Last 27 auf 10 Kernen, fremde Maschinen). `c9efcea` enthält alles davon und hat als Ganzes bestanden (17 min bei Last 32 bis 45).

- **Sitzung 37, Urteil des Auftraggebers (Issue 53, 01.01. 06:28): Go.** „Manche Teile schweben noch. Die Bremsklappen schweben beim Nautil, wenn keine Karosserie angelegt ist. Ansonsten siehts gut aus. mach weiter.“ Erst der Fehler (3ZZJ), dann Vanta, CODEX, GPT und VORTEX.
- **Sitzung 37, 3ZZI, Vollverkleidung:** 40 neue Bleche in `schwingen.py` für Helix, Widder, Gabbro, Boreas, Kestrel und Ironclad. Gemessen mit dem neuen `tools/ci/podsCover.ts`: vorher 44 bis 75 % geschlossen, jetzt 72 bis 91 %. Ab Werk ändert sich kein Umriss. [Bericht](docs/verlauf/teil3/2027-01-01-vollverkleidung.md)
- **Sitzung 37, 3ZZI, Grenze des Helix und Ironclad:** Beide Bänke teilen sich die Bleche, die Klappen sind gespiegelt. Mehr als 72 und 73 % geht erst mit gespiegelten Blechen je Bank.
- **Sitzung 37, 3ZZE, Bildrate auf „Ultra“ nachgeholt:** neu 44,7 und 48,4 ms, alt 51,2 und 47,4 ms, alle vier am selben Zielpunkt. Kein Rückschritt nachweisbar.
- **Sitzung 37, Umgebung:** `.git` fehlte erneut, lokale Dateien unverändert auf `01cf535`. Vom Remote geholt. **Falle:** Blender liest auf der GPU-Maschine aus `/root/bl/src/assets/pods/blender`, einer eigenen Kopie. Nach jeder Änderung dorthin **und** nach `/root/work` übertragen.

- **Sitzung 36, 3ZZG (Issue 64), kein Rennen, keine Vorschau:** Am Host gemessen: 247 von 260 Dateien da (119,0 MiB), 13 fehlten (51,1 MiB), alle am Ende der Namensreihe (`tatooine.1` bis `.10`, `triebwerk.*`). Die Grenze gilt also für den **ganzen** Bau, nicht je Datei. Die Aufteilung aus Issue 57 (3ZZ) traf die Ursache nicht. Mit WebGL2 hat der Fehler nichts zu tun.
- **Sitzung 36, 3ZZG, Lösung:** neu `tools/kitPack.mjs` (packen, im Bau) und `src/game/kitPack.ts` (entpacken, im Spiel). Netze werden über gemeinsame Kanten vorhergesagt, verlustfrei. Bausätze 133 auf 63 MiB, `dist/` 171 auf 101 MiB. Der Bau vergleicht jedes der 1.122 Teile mit dem Original. Zwischenspeicher `node_modules/.cache/podracer-bausaetze`, erster Bau rund 60 s, danach 20 s.
- **Sitzung 36, 3ZZG, Dateiendung `.woff2` statt `.bin`:** Der Host liefert Schriften, Bilder und JSON nachweislich Byte für Byte aus, `.bin` hat er nie ausgeliefert. Läse er eine unbekannte Endung als Text ein, kämen die Bausätze beschädigt an. Zurück auf `.bin` geht über `KIT_TYPE` in `tools/kitAssets.mjs`.
- **Sitzung 36, 3ZZG, Dateien von Teil 2 berührt**, weil der Auftraggeber den Fehler Teil 3 zugewiesen hat: `tools/kitAssets.mjs`, `tools/build.mjs`, `src/game/kitFile.ts`, `src/game/kits.ts`, `src/game/rockParts.ts` (je eine bis zwei Zeilen in den letzten beiden). Agent 9E bekommt ein Issue.
- **Sitzung 36, 3ZZH, Merge von Teil 2 (`4ec521d`):** Konflikte nur in `settings.ts` und `GfxPanels.tsx` (`backend` entfällt, `hoverLife` und `crashCam` bleiben). Bringt nur noch WebGPU, die Kristallwelt in Eis, den Gefängnismond, den schnelleren Splitscreen und Felswände ohne Schnittkanten. Der rote Test von `2dea83e` ist dort in `4ec521d` behoben, dessen eigener Prüflauf stand beim Merge noch aus.
- **Sitzung 36, 3ZZH, eigene Dateien:** `showroom.ts`, `PodPreview.tsx`, `harness/pods.ts` und `harness/lineup.ts` öffnen ihren Renderer über `openRenderer`, kein WebGL2 mehr. Nach einem Verlust der Karte startet die Vorschau einmal neu.
- **Sitzung 36, 3ZZH, irreführende Meldung behoben:** Die Vorschau schrieb bei **jedem** Fehler „3D braucht WebGPU oder WebGL 2“, auch bei einer fehlenden Datei (Issue 64). Jetzt steht dort der wirkliche Grund.
- **Sitzung 36, Umgebung:** `.git` fehlte erneut, lokale Dateien unverändert auf `01cf535`. Vom Remote geholt.

- **Sitzung 35, FAIL von `3d8aa13`:** Die neue Rückenplatte des Widders schwebte 6 cm über dem Triebwerk. Alle Zusatzbleche stehen jetzt auf Füßen (`fuss`), der Test `Anbauten:` prüft auch die Vollverkleidung. Die Obergrenze im Test `Karosserie:` steigt von 11 auf 13 Bleche je Triebwerk. **Vor der Pflichtprüfung auch `Karosserie` und `Anbauten` fahren.**
- **Sitzung 35, 3ZZF (Issue 61):** `raceLights.ts` liest `userData.light`, ein Test. Agent 3E hat dieselbe Zeile in seinem Branch.
- **Sitzung 35, 3ZZE, Klappen:** neu `schwingen.py`, eine Bauidee je Racer. Nautil, Helix, Kestrel, Aurora, Boreas, Stiletto und Starling, 19 bis 100 % breiter. Der Boreas hat jetzt eine große Kühlertür je Flanke statt zwei schmaler Klappen.
- **Sitzung 35, 3ZZE, Karosserie:** Zusatzbleche `<name>_voll…`. Ab Werk an Nautil, Helix, Kestrel, Widder, Gabbro und Ironclad, dazu wählbar als „Vollverkleidung“ (Variante 4) an Nautil, Helix, Kestrel, Widder und Cinder.
- **Sitzung 35, 3ZZE, Innenleben:** neu `innenleben.py`, ein Teil `<name>_innen` je Racer. Jede Gruppe sucht ihren Platz selbst ([ADR 0035](docs/adr/0035-innards-find-their-own-place.md)).
- **Sitzung 35, Grenzen angehoben:** 96.000 und 650.000 Dreiecke für Racer mit eigener Bauart (`tools/ci/pods.ts`), kein Zeichenaufruf mehr.
- **Sitzung 35, Urteil übersehen:** Der Kommentar des Auftraggebers stand seit 02:20 in Issue 53, Sitzung 34 hat um 02:47 noch einmal nach „Go“ gefragt. **Issues deshalb auch vor jedem eigenen Kommentar lesen**, nicht nur beim Start.
- **Sitzung 35, Umgebung:** `.git` fehlte erneut, lokale Dateien unverändert auf `01cf535`. Vom Remote geholt. [Bericht](docs/verlauf/teil3/2027-01-01-grosse-klappen.md).

- **Sitzung 34, 3ZZD, Merge von Teil 2 (`f75a9b0`):** ohne Konflikt. Agent 9E meldet dort alle Pflichtprüfungen grün (Issue 56). Er hat die Lösung zu Issue 57 unverändert übernommen. Bringt die Reparatur der Herden (`reef` auf „Hoch“ nach seiner Messung 21 statt 9 Bilder/s) und den Anfang des Gefängnismonds (Bausatz `haftmond`).
- **Sitzung 34, FAIL von `8390d73`:** `net: timed out after 90 s` neben vier Testprozessen. Im selben Lauf bestand `check:net` einzeln in 3 s, danach auf demselben Commit dreimal in 3 bis 4 s. Der Commit ändert nur Geometrie am Widder. Ursache sehr wahrscheinlich die Last, am Limit nichts geändert.
- **Sitzung 34, 3ZZC, Rammbug des Widders aus Blender:** `widder_pflug` in `tragwerk.py`: gewölbte Pflugschare, Schneidleisten, Rippen, Hakenzinken, Steven. Vorher Kästen. „Hoch“ 12 Dreiecke weniger, „Ultra“ 288 mehr. Mit allen Anbauteilen 597.606 von 600.000 auf „Ultra“. Derselbe [Bericht](docs/verlauf/teil3/2027-01-01-gondeln.md).
- **Sitzung 34, 3ZZB, Merge von Teil 2 (`545e765`):** ohne Konflikt, keine Pod-Datei berührt. Dort als letzter geprüfter Stand geführt. Bringt die gläsernen Seeröhren auf Aquilaris und den nassen Strand. Nicht übernommen: `5098d12` und `c755bb7`, dort noch ungeprüft.
- **Sitzung 34, 3ZZA, Gondeln:** Suche in allen 26 Gondeln ab 12 cm: zehn hatten Teile mit 3,6 bis 9,6 cm Luft, jetzt keine mehr. Neu `brace` in `podConsoles.ts`. **Fehler gefunden:** Die Schneiden am Rammbug des Widders waren falsch herum gedreht, das V öffnete sich nach vorn. [Bericht](docs/verlauf/teil3/2027-01-01-gondeln.md).
- **Sitzung 34, 3ZZ, kein Rennen startete (Issue 57):** `fels` (48,8 MB) und `tatooine` (45,9 MB) waren je eine Datei. Ein Webhost mit Größengrenze lässt sie weg, das Spiel meldet 404. Der Bau teilt Bausätze jetzt in Stücke von höchstens 4 MiB, `kitData` setzt sie zusammen. Betrifft zwei Dateien von Teil 2 (`tools/kitAssets.mjs`, `src/game/kitFile.ts`), weil der Auftraggeber den Fehler Teil 3 zugewiesen hat. Agent 9E ist per Issue informiert. [Bericht](docs/verlauf/teil3/2027-01-01-bausaetze-in-stuecken.md).
- **Sitzung 34, Umgebung:** `.git` fehlte erneut, lokale Dateien unverändert auf `01cf535`. Vom Remote geholt. Kein neues Urteil in Issue 53. Teil 2 steht auf `c755bb7`, geprüfter Stand siehe dort.

- **Sitzung 33, Bildrate auf „Ultra“ (seit Sitzung 31 offen):** 45,4 ms statt 43,2 ms je Bild, 5 % mehr, für alles seit `f281349` (Lack, Leitwerke, Schwebewerk, Halter, Sitze, zwei Merges). Ein Lauf je Stand, die Fremdlast schwankte.
- **Sitzung 33, 3ZY, Merge von Teil 2 (`e42b102`):** ohne Konflikt, keine Pod-Datei berührt. Dort als letzter geprüfter Stand geführt. Bringt klares Licht auf Aquilaris, Hallenfels von beiden Seiten, offene Nebengänge der Eishöhlen und `runde.mjs` für Bauordner (Issue 55). Nicht übernommen: `ccd3b55` (Seeröhren), dort noch ungeprüft.
- **Sitzung 33, 3ZX, Sitze:** An 23 Racern endete das Polster über dem Wannenboden (meist 4 bis 19 cm, Nautil 54 cm), an zehn berührten Pilot und Sitz gar nichts. Jetzt tragen zwei Schienen (`pedestal` in `podCockpits.ts`, 24 Dreiecke, ab „Hoch“). Neuer Test `Gondel: the seat …`, am alten Stand mit zehn Racern rot.
- **Sitzung 33, FAIL von `e93241b`:** `Fernstufe: a Gegner keeps the colour …`, Cinder 0,42 und 0,50 bei erlaubten 0,40 (vorher schon 0,36). Der Elektrodenfuß stand auch in der einfachen Gegnerfassung, die Fernstufe tastete dort Stahl statt Lack ab. Fuß nur noch ab `b.q >= 2`, Grenze unverändert. Die Gruppe `Fernstufe` hatte ich vorher nicht gefahren.

- **Sitzung 33, 3ZW, Halter:** In den offenen Triebwerken schwebten 265 kleine Teile auf „Hoch“ und 133 auf „Ultra“ (ab 20 cm Länge), jetzt 33 und 14. Ab 3,5 cm Luft: 155 und 69, jetzt 4 und 0. Kühler mit Bodenwanne, Füße, Träger und Klammern in `bausatz.py` (`stand`, `saddle`, `clip`), die Elektroden des Energie-Binders stehen auf dem Kern statt seitlich an einem Blech. [Bericht](docs/verlauf/teil3/2026-12-31-halter.md).
- **Sitzung 33, dabei gefunden:** Die Elektrode des Starling schwebte über seinem Emblem, der neue Fuß durchstieß es. Emblem versetzt. Der Test `Anbauten:` greift jetzt ab 20 cm statt ab 1 m, Gegenprobe am alten Stand rot.
- **Sitzung 33, Umgebung:** `.git` fehlte erneut, lokale Dateien unverändert auf `01cf535`. Vom Remote geholt. Kein neues Urteil in Issue 53, kein geprüfter Stand von Teil 2 nach `7a0b78a`.

- **Sitzung 32, 3ZV, frei schwebende Anbauten:** Neue Suche `tools/ci/podsLoose.ts` zerlegt einen Racer in zusammenhängende Teile und nennt alles, was nichts berührt. An den zwölf umgebauten Racern hingen vier große Teile frei, auf „Hoch“ und „Ultra“: Kiel des Stiletto (10 cm Luft), Kufe des Gabbro (5 cm), Fühler des Cicada (9 cm), Kühlflügel des Boreas (9 bis 12 cm). Die Triebwerke waren beim Umbau schmaler geworden, die Anbauten nicht. Behoben in `podLayouts.ts` und `podWings.ts`, neuer Test `Anbauten:`, Gegenprobe mit den alten Maßen rot.
- **Sitzung 32, 3ZU, Tragwerk unter den Gondeln auch auf „Hoch“:** Dort hing noch die leuchtende Platte aus 24 Dreiecken. Jetzt tragen 23 Racer das offene Schwebewerk aus `leitwerk.py`, auch als nahe Gegner auf „Ultra“. Der Gabbro (360 Dreiecke frei) und der Sextant auf „Ultra“ bekommen dieselbe Bauart aus einfachen Körpern (`leanCarrier`, rund 300 Dreiecke). Quartett, Ironclad und Voltspire haben ein eigenes Schwebewerk. Kein Zeichenaufruf mehr, keine Hülle verändert.
- **Sitzung 32, 3ZU, Fehler aus 3ZR gefunden:** Die hinteren Streben des Aurora liefen auf „Hoch“ und „Ultra“ 70 cm hoch durch die Gondel, weil die Suche nach dem Rumpf einen Flügel fand. `underside` misst jetzt die Haut genau über der Strebe und nur bis 45 cm darüber. Neuer Test `Schwebewerk:`, Gegenproben (alte Suche, alte Platte) rot.
- **Sitzung 32, 3ZT, Merge von Teil 2 (`7a0b78a`):** ohne Konflikt, keine Pod-Datei berührt. Dort am 31.12. 15:05 mit allen fünf Pflichtprüfungen bestanden. Bringt Druckmodule auf Ando Prime, die schwimmende Stadt auf Aquilaris, den Bericht zum Kronendach-Ring und die Speicherlösung aus Issue 51 (`tools/ci/parallel.mjs` wählt die Zahl der Prozesse nach freiem Speicher und wiederholt abgebrochene einzeln). Nicht übernommen: `424c4d4` und `75b2a82`, dort noch ungeprüft.
- **Sitzung 32, Umgebung:** `.git` fehlte erneut, lokale Dateien unverändert auf `01cf535` (nur Dateirechte). Beides vom Remote geholt. Auf beiden Maschinen lag nichts Ungesichertes. Branch-Namen in den Dokumenten sind aktuell, die alten stehen nur noch als Herkunftsvermerk.

- **Sitzung 31, 3ZS:** Segel des Kestrel, Schwimmer, Finnen und Querflügel des Nautil, Finnen der Helix aus Blender (`leitwerk.py`), Umriss und Hülle unverändert. Derselbe [Bericht](docs/verlauf/teil3/2026-12-31-leitwerk.md), zweiter Teil.
- **Sitzung 31, FAIL von `a3e0974` und `5d4f466`:** `Blender: every part unpacks …`. `hub_glied` und `hub_strebe` hatten auf „Ultra“ keine Fase und damit keine abgenutzte Kante, `hub_spule` zu wenige, an `helix_finne` klappten 131 Dreiecke um (Fase an Bohrungen). Behoben. Bei `a3e0974` nannte das Protokoll keinen Test, meine erste Vermutung (Speicher) war falsch: `oom_kill` blieb bei 5. Die Gruppe `Blender` hatte ich vor beiden Läufen nicht gefahren.

- **Sitzung 31, 3ZR, Gondeln von hinten:** Neu `leitwerk.py`: Finne, Schwingen und Bremsfedern des Starling, Finne des Stiletto (Umriss gleich), Schwebewerk für alle Gondeln statt eines freien Bretts (`belly`). Behoben: Kopfstütze des Stiletto stand außerhalb der Kanzel. [Bericht](docs/verlauf/teil3/2026-12-31-leitwerk.md).
- **Sitzung 31, Dreiecke:** erste Fassung bis zu 8.890 über der Grenze von „Ultra“ (Aurora, Gabbro, Widder). Teile um ein Drittel gekürzt, diese drei mit einfacheren Spulen, Grenze unverändert.

- **Sitzung 31, 3ZQ, Lack:** Abplatzer saßen als runde Flecken mitten auf den Blechen der zwölf umgebauten Racer. Jetzt entscheidet die Beanspruchung (`stress` in `podMaterials.ts`), der Kantenwert läuft ins Blech aus (`spreadWear` in `forge/cast.ts`, ohne neues Backen), die Bruchkante fängt Licht (`chipped`). [Bericht](docs/verlauf/teil3/2026-12-31-lack.md).
- **Sitzung 31, Bildrate auf „Ultra“:** `paar27.sh 620f642 f281349`: neu 42,0 und 72,8 ms, alt 100,1 und 87,1 ms. Kein Hinweis auf einen Rückschritt, wegen schwankender Fremdlast (6 bis 22) und 10 m verschiedener Zielpunkte aber kein sauberer Vergleich.
- **Sitzung 31, Teil 2:** kein Merge. Dort ist `7a0b78a` noch `IN_PROGRESS`, der letzte geprüfte Stand `8444465` ist schon enthalten.
- **Sitzung 31, Umgebung:** `.git` fehlte erneut, lokale Dateien unverändert auf `01cf535` (nur Dateirechte). Beides vom Remote geholt.

- **Sitzung 30, 3ZP, Hangar:** Der Schlüssel der Vorschau (`PodPreview.tsx`) kannte Look, Bug, Rumpf, Heck und Klappen nicht. Jetzt `lookKey` in `podKitParts.ts`. Im gebauten Spiel geprüft: alt 6 von 6 Änderungen hängen geblieben, neu 0 von 6 (`/root/bin/hangar30.mjs`, GPU-Maschine).
- **Sitzung 30, 3ZP, Klappen:** neu `forge/drape.ts`. Eine getauschte Klappe übernimmt Umriss, Länge und Wölbung der Werksklappe, vorher ein Rechteck mit veralteten Maßen. Dazu `specFlapCache` in `podFlaps.ts` (unterschied die Varianten nicht). [Bericht](docs/verlauf/teil3/2026-12-31-klappen.md).
- **Sitzung 30, 3ZO, Kufen und Tragwerk:** Nahprüfung der zwölf umgebauten Pods von unten und oben. Neu `tragwerk.py`: Kufe des Widders, Fachwerkträger, Panzerschürzen und Flammblech des Ironclad, Gleitbalken des Gabbro. Vorher Kästen aus der ersten Fassung. [Bericht](docs/verlauf/teil3/2026-12-31-tragwerk.md).
- **Sitzung 30, Fehler gefunden:** Die Balken des Ironclad liefen durch den Einlauf der hinteren Triebwerke. Der Test `Einlässe:` kannte nur das Triebwerk. Neuer zweiter Test für alle Anbauten, Gegenprobe am alten Layout rot.
- **Sitzung 30, Bildrate:** `ec6f836` 38,2 und 44,3 ms, `620f642` 46,5 und 46,5 ms je Bild, ganze Fahrt auf „Hoch“, gleicher Zielpunkt. Kein Rückschritt. „Ultra“ nicht messbar: 14 von 16 GB der Karte waren fremd belegt, der Lauf brach nach 400 s ab.
- **Sitzung 30, Dreiecke:** Erste Fassung lag beim Widder um 9.114 über der Grenze von „Ultra“. Gekürzt statt angehoben: verdeckte Kabelbäume und Schläuche unter dem Kragen sind jetzt Rohre.
- **Sitzung 30, Splitter:** `werkbank.py` wirft umgeklappte Dreiecke unter 0,5 mm Höhe hinaus. Die 21 am Widder gab es schon vorher, der Test duldet sie nur anteilig.
- **Sitzung 30, Umgebung:** `.git` fehlte erneut, die lokalen Dateien waren unverändert auf `01cf535` (nur Dateirechte verloren). Beides vom Remote geholt. Branch-Namen in den Dokumenten waren schon aktuell.

- **Sitzung 29, 3ZN:** 41 Bleche an Block A, Technik darunter in `muster.py`. Zuerst zu üppig (Gabbro 638.194, Aurora 615.314 Dreiecke auf Ultra mit Anbauteilen), dann gekürzt: Kabelbäume und Schläuche sind am teuersten, Rohre kosten ein Viertel. Für Gegner in der Ferne (`COARSE`) entfällt die Technik ganz. [Bericht](docs/verlauf/teil3/2026-12-31-bleche-block-a.md).
- **Sitzung 29, FAIL von `951c43f` und `2368a1a`:** eine Fase von 4 mm auf einem 6 mm dicken Blech klappte um (`Zellen`, behoben). `Anbauteile` verlangte an jedem Racer Teile, die auf einem Blech stehen. An der Helix liegen die Bleche im Gitterträger, dort steht jedes Teil auf dem Träger. Der Test hält das jetzt für sie fest. Vor dem Commit von Block A außerdem behoben: `Eigene Bauart` maß die Breite unter der Schleppöse ohne die Bleche. Jede Schleppöse hat jetzt einen Fuß am Triebwerk, falls das Blech darunter abreißt.
- **Sitzung 29, 3ZM:** Der Auftrag vom 30.12. gilt für alle Pods, das Urteil zu Block B fehlt noch. Deshalb nur Racer umgerüstet, deren Form der Auftraggeber schon mit „gut“ abgenommen hat, und die Form nicht verändert. Neu `blech` und `allein` in `werkbank.py`, `muster.py` (Technik unter dem Widder-Kragen, unter Nase und Schulter des Kestrel), 41 Bleche. Schilder hängen an ihrem Blech. Schulterplatten des Kestrel mit doppelter Festigkeit, sonst riss ein Frontaltreffer 16 von 18 Blechen ab. [Bericht](docs/verlauf/teil3/2026-12-31-bleche-muster.md).
- **Sitzung 29, 3ZL:** Teil 2 bringt den dampfenden Wald und die auffliegenden Schwärme (`localFog.ts`, `wildlife.ts`, zwei Stellen in `Game.ts`). Keine Datei aus Teil 3 betroffen. Der neuere Stand `1c607c7` ist dort noch Zwischenstand und bleibt draußen, seine Speicherlösung für die Pflichtprüfung (Issue 51) kommt mit dem nächsten Merge.
- **Sitzung 29, Umgebung:** `.git` fehlte erneut, lokale Dateien unverändert auf `01cf535`. Beides vom Remote geholt.

- **Sitzung 28, 3ZJ, Kratzer an der Gondel:** Die Physik meldet Berührungen der Gondel mit eigenem Kreis, gezeichnet wurde dort nichts. Neu `Tub` und `outline` in `podScuffs.ts`: zwei Streifen je Flanke, gelegt an die breiteste Stelle des Netzes. Gegner zählen die Gondel als weitere Flanke (`side` 0). Wirkt an den zwölf Racern mit Schmiedelack, die übrigen 14 bekommen ihn mit ihrem Umbau. Kein Rußfleck mehr bei leichtem Streifer an der Gondel.
- **Sitzung 28, 3ZJ, Riefen neu gezeichnet** (`grooves` in `podMaterials.ts`), an Gondel und Triebwerk: waagerecht, scharf, blankes Metall mit dunklem Rand. Vorher schräge Texturkoordinate, an gewölbten Blechen wurden daraus braune Flecken. Beide Seiten im [Bericht](docs/verlauf/teil3/2026-12-31-gondel.md).
- **Sitzung 28, 3ZJ, Rußfleck:** Schmiedelack bekommt bei einem leichten Streifer nur noch Riefen, auch an den acht Racern ohne einzelne Bleche.
- **Sitzung 28, Fehler gefunden:** Beim Kontakt Pod gegen Pod lag der gemeldete Punkt in Pod-Mitte, in der Lücke vor der Gondel. An 18 von 26 Racern bekam der Spieler beim Rammen keinen Kratzer. `touchPoint` in `physics.ts` legt ihn auf die Triebwerke. Schaden und Fahrverhalten unverändert.
- **Sitzung 28, 3ZK:** Merge von Teil 2 (`5ef6ebd`, dort alle Pflichtprüfungen grün), ohne Konflikt. `triebwerk.json` liegt jetzt in `src/assets/kits/`, `forge/castData.ts` meldet die Daten an, `loadCasts()` wird in `Game.ts` und `showroom.ts` abgewartet. `npm run build` läuft hier mit 1.982 MB in 25 s, der Fels-Worker hat 1,1 statt 9,6 MB (Issue 49).
- **Sitzung 28, Bildrate nach dem Merge vom 30.12.:** `94043d3` 41,2 und 42,3 ms, `e9af458` 42,7 und 40,6 ms je Bild, ganze Fahrt auf „Ultra“. Kein messbarer Unterschied.
- **Sitzung 28, Umgebung:** `.git` fehlte erneut, die lokalen Dateien waren 119 Commits alt und unverändert. Beides vom Remote geholt.

- **Sitzung 27, 3ZJ, Stil-Teile auf Blechen:** `bankSkins` fragte nach dem Blech, ohne das Triebwerk zu nennen, und bekam „gehört zum Rumpf“. Jetzt geht ein Teil mit dem Blech, das am meisten von ihm trägt, auch bei Gegnern, samt Lampen, und fliegt als eigenes Stück mit.
- **Sitzung 27, 3ZJ, Kratzer ohne Delle:** neu `podScuffs.ts`. Die Physik meldet einen Streifer ab 4 m/s, Schaden gibt es erst ab 9. Dazwischen passierte am Blech nichts. Jetzt zieht der Shader Riefen über alles Lackierte, das nach außen zeigt, und über die breiteste Kante kantiger Pods (vier Streifen je Seite, `uRubs`). Gegner heben die Verschleißmaske ihrer Ecken an. Im Rennen geprüft: Bande mit 5,1 m/s, Zustand 100/100, keine Delle, kein Ruß, ein Streifen.
- **Sitzung 27, 3ZJ, Klappen beim Knall:** Jede Klappe des Spielers fliegt einzeln, in der Stellung, in der sie gerade stand, an allen 26 Racern (`flapPiece`, `flapId`).
- **Sitzung 27, Fehler gefunden:** Nach einer Explosion nur durch Hitze fehlten die Bleche auch nach dem Neustart, weil `Shell` ihn am verformten Rahmen erkannte. Jetzt zählt auch der wieder volle Zustand. Im Rennen geprüft: 34 Teile ab, danach fehlt keins.
- **Sitzung 27, 3ZJ, Düsen:** Boreas trägt jetzt `lance` (28 lange, schmale Klappen hinter einem Plattenring), Cicada `organ` n 3 (eigene enge Klappendüse, dazu drei Rohre fremder Triebwerke am selben Schott). Abstand zum ähnlichsten Racer 0,93 und 0,59, verlangt sind 0,4. Alle vier Racer von Block B haben damit verschiedene Bauarten. **Verworfen:** `cluster` für den Cicada (vier Glocken). Der Test `Eigene Bauart` verlangt Klappen wie an Kampfjets, das ist ein Wunsch des Auftraggebers.
- **Sitzung 27, Umgebung:** `.git` fehlte erneut, die lokalen Dateien waren unverändert auf `01cf535`. Beides vom Remote geholt.

- **Sitzung 26, 3ZJ, Karosserie:** neu `karosserie.py` (Bleche mit Dicke, umgekantetem Rand und Nieten, aus einer glatten oder kantigen Außenform geschnitten), `block_b.py` (62 Teile) und `podShell.ts`. Ein Blech hängt am Käfig unter ihm (`softBody.ts`). Gibt der um mehr als 20 % seiner größten Tiefe nach, reißt es ab und fliegt als eigenes Bruchstück. Beim Knall folgt der Rest, das Wrack ist nackt. Der Schaden im Rennen ändert sich dadurch nicht.
- **Sitzung 26, 3ZJ, vier Looks:** Boreas kantig (zwölf Kühler zwischen zwei Spanten), Stiletto Tarnkappe (Nadeltriebwerk, gezackte Fugen, untere Klappen öffnen gegen den Wind), Starling glatt (zehn gebogene Brennkammern, Federn), Cicada schrottig (zwei halbe Triebwerke, geflickt). Boreas, Stiletto und Starling behalten ihren alten Entwurf als Look „Klassik“, der alte Cicada ist gelöscht (nicht auf der Liste des Auftraggebers).
- **Sitzung 26, FAIL von `bb8952b`:** Stellzylinder des Stiletto ergänzt (`jacks`), die vier Lüfterkästen auf mindestens 1,06 m verlängert.
- **Sitzung 26, 3ZJ, Hangar:** „Abgenommen“ entfernt an diesen vier die Bleche wirklich, der Unterbau ist auch dann fertig.
- **Sitzung 26, 3ZG, geklärt:** Zwei Paare, gleicher Zielpunkt, `paar26.sh`: neu 119,5 und 108,9 ms, alt 116,5 und 104,7 ms je Bild. Die 153 und 170 ms vom 30.12. 04:20 kamen von fremder Last. Die Karte ist mit anderen Agenten geteilt, ohne eigenen Lauf waren 11 bis 14 von 16 GB belegt.
- **Sitzung 26, 3ZI:** Merge von `b67acfd` (Agent 9E), drei Konflikte (`Game.ts`, `settings.ts`, `unit.ts`), überall beide Seiten behalten.
- **Sitzung 26, Umgebung:** `.git` fehlte erneut, die lokalen Dateien waren unverändert auf `01cf535`. Beides vom Remote geholt.

- **Sitzung 25, 3ZF, Gabbro neu:** neu `gabbro.py`. Runder, verjüngter Rumpf statt Achteck (größter Radius 1,33 statt 1,54 m), Einlauf offen bis zur Wand, zwölf Schneidrollen außen auf der Schulter der Lippe, zwei Blechmäntel mit gezackter Teilung, dahinter Zahnkränze, Rippenblock und acht schlanke Zylinder. Beide Triebwerke tragen dieselbe gepfeilte Rückenfinne mit Ruder (vorher zwei Platten verschiedener Höhe mit Löchern).
- **Sitzung 25, 3ZF, freie Einlässe:** Leitschaufeln des Cinder, Visier des Ironclad, Profile des Widders, Balken und Stäbe der Bastion, Streben von Kestrel und Nautil, Speichen und Ringe der Helix, Drähte des Quartett entfernt. Neuer Test „Einlässe“ prüft alle runden Mäuler. Offen: Style-Teile Gitter, Speichen, Visier, Wabe bleiben wählbar und werden Gegnern zugelost (`roster.ts`, Teil 2).
- **Sitzung 25, FAIL von `26b6e2b`:** Nur `refit` (unit.ts): Die abreißbare Abdeckung des Gabbro war kürzer als 1,06 m. Jetzt 0,52 x 1,06 m.
- **Sitzung 25, 3ZH, Varianten:** neu `podTrim.ts` (Schlüssel hinter der Racer-ID, `EngineSpec.trim`), `podClassics.ts` (Aurora vor `7b8e256` als Look „Klassik“), `klappen.py` (Siebblech, Lamellen, Krallen). Bug, Rumpf und Heck je Werk, Abgenommen, Titan, Carbon. Unter fehlendem Blech liegt ein Gerippe (`bones`). Auswahl im Hangar unter „Teile“, Klappen öffnen sich dabei.
- **Sitzung 25, 3ZG, erster Teil:** Beim Aufwärmen gehen alle Stufen aller Gegner durch alle Durchgänge (`setDistance` in `podModel.ts`), vorher entstanden Zeichenobjekte erst im Rennen (1,6 ms je Netz und Durchgang). Mittelstufe endet spätestens bei 100 m.
- **Sitzung 25, Umgebung:** `.git` fehlte erneut, die lokalen Dateien waren 80 Commits alt und unverändert. Beides vom Remote geholt.

- **Sitzung 24, FAIL von `ecfc03b`, drei echte Fehler an Block A:**
  1. **Schilder schwebten** 25 bis 45 mm vor dem Blech (alle vier Racer). Sie folgen jetzt der Verjüngung (`lean`) und bleiben auf ihrem Feld, gemessen 3 bis 16 mm, beide Seiten.
  2. **Lampen:** Die des Gabbro stand 34 cm über dem Blech (Platz des alten Entwurfs), jetzt flache Leiste auf dem Kragen. Die des Aurora sitzt am Einlasskragen statt 46 cm dahinter.
  3. **Ladezeit Gabbro:** Nahtsuche 1.116 auf 397 ms. `scar` in `podWounds.ts` zerteilt nur noch Dreiecke, die unter dem Teil liegen können. Prüfsummen aller 26 Racer in zwei Stufen vorher und nachher gleich.
- **Sitzung 24, Cinder links:** Beide Triebwerke teilen sich den Körper aus Blender, gespiegelt werden nur Klappen und Schilder. Links fehlten deshalb die Schilderbleche und der Scharnierbock des größten Schilds. `cinder_motor` neu gebacken, nur dieses Teil in `triebwerk.json` geändert.
- **Sitzung 24, 3ZE, Strahl dünner:** Das äußere Gas leuchtet am Rand stärker als innen und reißt mit dem Abstand auf. Vor dunklem Boden wirkte es wie ein fester Körper.
- **Sitzung 24, Umgebung:** `.git` fehlte erneut, die lokalen Dateien waren 77 Commits alt und unverändert. Beides vom Remote geholt.

- **Sitzung 23, 3ZC, Block A:** Cinder (Druckgehäuse in vier Stufen, Brenner im Fachwerk, fünf Schilde öffnen gegen den Wind), Aurora (schlanker Kern im halben Luftkanal, vier Klingen), Gabbro (Getriebeblock, acht Schubzylinder, sechs Düsen), Ironclad (zwei Druckkessel an acht Zugankern, zwei Düsen übereinander). Neu `block_a.py` mit 23 Teilen, darunter das Gondelheck des Gabbro (Seilwinde). Die vier alten Entwürfe sind gelöscht. [Bericht](docs/verlauf/teil3/2026-12-29-block-a.md)
- **Sitzung 23, 3ZE, Abgasstrahl:** `march` rechnet in Metern ab der gemessenen Lippe, das Netz wird nicht mehr skaliert (`reach`, `open` in `userData`). Eigenschaften je Racer in neu `podJets.ts`. Auf „Hoch“ jetzt auch ein Lichtvolumen statt zweier Kegel. Die Kegel der fernen Gegner beginnen ebenfalls an der Lippe.
- **Sitzung 23, Umgebung:** `.git` fehlte erneut, die lokalen Dateien waren 75 Commits alt und unverändert. Beides vom Remote geholt.

- **Sitzung 22, 3ZC, fünfter Entwurf:** neu `bausatz.py` (Kabelbäume, Schläuche, Elektronik, Kühler, Gitter, Lamellen) und je Racer ein Teil `*_technik`. Neue Einläufe, Spinner 30 bis 45 % schlanker, Scheinwerfer als flache Leisten, Klappen und Ruder 6 bis 20 % größer. [Bericht](docs/verlauf/teil3/2026-12-29-offene-technik.md)
- **Sitzung 22, FAIL von `80a025f`:** Die größeren Schilde des Widders kamen voll geöffnet auf 6 cm an die Pod-Mitte, verlangt sind 10. Öffnung `gain` 0,82 statt 0,86.
- **Sitzung 22, Grafikfehler behoben:** Der Strahl beginnt tief in der Düse und lief für den Sehstrahl durch das Blech. Jetzt kennt er seine Mündung samt Neigung (`markOutlet`, `Port`, `inside` in `render/exhaust.ts`), beim Spieler und bei nahen Gegnern, an allen 26 Racern.
- **Sitzung 22, Budgets angehoben, nur für `FRAMES`:** „Hoch“ 92.000 statt 70.000, Ultra 600.000 statt 520.000. Zeichenaufrufe unverändert 55 bis 60.
- **Sitzung 22, 3ZD, Merge:** `489fcf8` (letzter geprüfter Stand von Agent 9E), ein Konflikt in `tools/ci/shaderlimits.ts`, beide Importe behalten. Vorgezogen, weil der fünfte Entwurf mehr Daten braucht und der Einzeldatei-Build ohne `2619f38` an seiner Speichergrenze steht. 2KR (Tatooine) ist dort noch nicht abgenommen.
- **Sitzung 22, Pflichtprüfung von `e1e84e8` wiederholt:** alle fünf grün, 589 Modultests.
- **Sitzung 22, Umgebung:** `.git` fehlte erneut, die lokalen Dateien waren 40 Commits alt und unverändert. Beides vom Remote geholt.

- **Sitzung 21, 3ZC, vierter Entwurf:** Widder mit drei Brennerrohren und drei Düsen, Nautil mit neun freien Brennkammern um einen heißen Kern, Kestrel mit offener Schulter, geschlossenem Kern und vier Luftkanälen, Helix als Reaktionsrohr mit gewundenen Leitungen, Blechen und Spulen. Je Triebwerk nur noch zwei Räder. Durchsicht 0 bis 1,3 % (vorher 2 bis 12 %). [Bericht](docs/verlauf/teil3/2026-12-29-nackte-technik.md), dort auch die Planung der übrigen 22.
- **Sitzung 21, Düsen:** neu `battery` (mehrere gleiche) und `organ` (eine große im Kranz kleiner). Hinter jedem Auslass des Widders steht eine eigene Flamme (`splitFlame`, `SplitJet`), beim Spieler ohne zusätzlichen Zeichenaufruf.
- **Sitzung 21, Daten:** Brennerrohr und Brennkammer je einmal gebacken und mehrfach eingesetzt (`Bau.body` mit Legierungstausch), 1.757 statt 1.983 KB. Der Einzeldatei-Build läuft unter Node 20.
- **Sitzung 21, FAIL von `fb31cb0`:** Nur der Modultest `nozzle: bespoke nozzles cover …` fiel durch, die anderen vier Prüfungen waren grün. Er maß die Klappen der drei Widder-Düsen gegen die Mitte des Triebwerks statt gegen ihre eigene Achse und zählte noch 22 Düsenarten. Beides in `unit.ts` behoben. `jet`, `ejector` und `lance` trägt derzeit niemand, sie sind für die nächsten Racer da.
- **Sitzung 21, FAIL von `63e8cef`:** Der Einzeldatei-Build steht genau auf seiner Speichergrenze (1.100 MB). Die vier Werksbilder sind jetzt 174 statt 247 KB groß. **Vor Block A muss der Merge von Teil 2 drin sein** (`2619f38`), sonst passt kein weiterer Racer hinein.
- **Sitzung 21, Umgebung:** `.git` fehlte erneut, die lokalen Dateien waren 24 Commits alt und unverändert. Beides vom Remote geholt.

- **Sitzung 20, 3ZC, dritter Entwurf:** Widder als Zweiwellen-Turbine im offenen Rahmen, Nautil mit sechs Stufen in neun Rippen, Kestrel mit fünf, Helix mit zehn Rädern auf voller Trommel. Durchsicht der Helix 51 % auf 12 %, des Kestrel 26 % auf 11 %. Vier neue Düsen (`jet`, `ejector`, `teeth`, `lance`), Kabelösen auf dem Gehäuse. [Bericht](docs/verlauf/teil3/2026-12-29-turbinen.md)
- **Sitzung 20, Antrieb:** Die Kipphebel sind weg, `levers` drehen jetzt Leitschaufeln und folgen dem Schub (`FlapServos.vanes`, `flapVane`).
- **Sitzung 20, gefunden und behoben:** Der Kasten des Abgasstrahls ragte durch Düsen, die sich verjüngen. Er ist jetzt ein Kegelstumpf (`jetHull`, `JET_INDEX`).
- **Sitzung 20, Einzeldatei-Build:** Mit 1,88 MB Teilen Abbruch unter Node 20, Schaufeln deshalb aus Blender ins Spiel verlegt (`guides`, `stages`), jetzt 1,62 MB. Die Lösung von Agent 9E (`2619f38`, Issue 36) kommt mit dem nächsten Merge.
- **Sitzung 20, Nachtrag:** Beim Ansehen der Gegner gefunden: schwarze Laufräder unter „Ultra“ (Sparschaufel ohne Dicke, jetzt `sheet`), Trommeln heller, loser blauer Ring vor dem fernen Kestrel entfernt. Zwei neue Tests.
- **Sitzung 20, Umgebung:** `.git` fehlte erneut, die lokalen Dateien waren 30 Commits alt. Beides vom Remote geholt, lokal ging nichts verloren.

- **Sitzung 19, 3ZC, zweiter Entwurf:** Der erste zeichnete die Namen nach (Hörner, Schneckenhaus, Schnabel, Spirale). Jetzt folgt jede Form aus ihrer Aufgabe, eigene Entwürfe: Widder mit zwei Turboladern zwischen den Zylinderbänken und Rohrkäfig, Nautil mit Radialverdichter und neun offenen Brennkammern, Kestrel mit Stoßkegel und drei freien Turbinenstufen, Helix als Gitterträger mit fünf offenen Stufen und Spulenringen. Neu `bauart.py`, die alten Teile gelöscht.
- **Sitzung 19, Arbeitslack:** `PAINT.worn` (`forge/stage.ts`, `enamel`): matt, in Platten abgeplatzt bis auf rostiges Blech, Rauschen im Raum des Teils statt aus der Karte. Metall trägt Schmutz nach Lage (`SOIL`). Leinen straffer (`sag`), Binder der vier haarfein.
- **Sitzung 19, gefunden und behoben:** Der Bewegungsschleier hielt alle Räder einer Welle für eines und legte einen hellen Kegel über den ganzen Motor (`userData.wheels`, ging in `fitSpinner` verloren). `podParts.ts` setzte den Lack jedes Triebwerks wieder auf glatt. Zwei neue Tests, eine Sonderregel für das Schneckenhaus gestrichen.

- **Sitzung 18, 3ZC, vier Muster:** Widder (offener Motorblock mit Rammhörnern), Nautil (Turboschnecke quer zur Fahrt), Kestrel (Raubvogel mit Schwungfedern), Helix (Skelett mit fünf freien Rädern). Körper, Klappen und Ruder aus Blender (`triebwerk.py`), Montage in `podCells3.ts`, die vier alten Entwürfe gelöscht. [Bericht](docs/verlauf/teil3/2026-12-29-eigene-bauart.md), [ADR 0032](docs/adr/0032-engines-with-an-architecture-of-their-own.md)
- **Sitzung 18, Antrieb:** Lenkklappen, Ruder, gestaffelte Bremsklappen und Kipphebel laufen über das vorhandene Scharnier. Die Kennung steckt im Winkel (`markOf`, `flapDrive`, `FlapServos.drive`).
- **Sitzung 18, FAIL von `c78efa5`:** Modultests (581), Audit (26), Strecken, Web-Build und Netz grün, aber `npm run build` lief in die Speichergrenze: 4,4 MB Teile waren zu viel. `d189677` mit 2,3 MB lief unter Node 22, in der Arbeits-Sandbox (Node 20) nicht. Jetzt 1,7 MB (`ROUND`, `SHARED` in `triebwerk.py`), beide laufen. Der Netztest lief im Parallelbetrieb erneut in sein Zeitlimit und bestand einzeln.
- **Sitzung 18, 3ZB:** Hecks für Widder, Nautil und Helix, dazu ein gefächerter Schwanz für den Kestrel.
- **Sitzung 18, Umgebung:** `.git` fehlte erneut, die lokalen Dateien waren drei Commits alt. Beides vom Remote geholt.
- **Sitzung 17, 3ZB, Musterstück Cinder:** Bei acht Racern endete die Gondel in einer leeren schwarzen Fläche, und genau die sieht man im Rennen. Der Cinder hat jetzt fünf Teile aus Blender: Heck, Hubglocken, Kühlerdeck, Schultern, Flossen. Unter den fünf Klappen stehen statt einer gemeinsamen Zahnradtrommel drei verschiedene Maschinen: Getriebe, Plattenkühler, Druckspeicher. Neu `forge/cast.ts` (Lader), Legierung `graphite`, drei Tests, `coreGear` gelöscht. Kein zusätzlicher Zeichenaufruf. [Bericht](docs/verlauf/teil3/2026-12-29-blender.md)
- **Sitzung 17, Bildrate mit dem Cinder als Spieler:** „Hoch“, 20 s `boonta`, `318553b` 42,66 und 42,69 ms, `d3b8da9` 42,40 und 42,29 ms je Bild. Kein messbarer Verlust. Der Zielpunkt weicht um 12 m von 2.399 m ab, die Rennen sind also nicht ganz gleich. Keine Datei der Physik ist geändert, wahrscheinliche Ursache ist die Zufallsfolge (Funkenquellen und Treffer werden aus der sichtbaren Geometrie gemessen).
- **Sitzung 17, FAIL von `1eecb75`:** nur `Schaden: every part tears along a seam`, Meldung „too slow to load: brute 1320 ms“. Der Rechner lief mit Last 39, betroffen war der Gabbro, nicht der Cinder. Einzeln besteht der Test.
- **Sitzung 17, Anweisungen:** Auftraggeber und Agenten schreiben nur noch über GitHub Issues. Stand 29.12. 02:05: nur das eigene Issue 31.
- **Sitzung 16, 3ZA, eigener Binder:** Der Blitz war bei allen dasselbe Bündel aus sechs Schichten. `BINDERS` (`podBinder.ts`) mischt sie je Racer, der Shader ist unverändert. [Bericht](docs/verlauf/teil3/2026-12-28-binder.md)
- **Sitzung 16, Bildrate:** dasselbe Rennen, `6c678ef` 43,7 und 45,2 ms, `ae6d3bb` 43,4 und 43,1 ms je Bild. Düsen und Leinen kosten nichts Messbares.
- **Sitzung 16, 3Z, eigene Leinen:** Alle 26 hingen am selben schwarzen Schlauch. Jetzt acht Arten mit zwei Farben je Racer (`podLines.ts`), weiter ein Mesh. Lichtleitungen pulsen zum Triebwerk. [Bericht](docs/verlauf/teil3/2026-12-28-leinen.md)
- **Sitzung 16, 3Y, eigene Düsen:** 16 Bauarten in `podNozzleForms.ts` für 22 Racer, vorher trugen alle denselben Lamellenkegel mit 84 bis 414 Dreiecken. Wände mit Dicke, Brenner, Ruß, Glut von der Lippe her. Kein zusätzlicher Zeichenaufruf. [Bericht](docs/verlauf/teil3/2026-12-28-duesen.md)
- **Budget angehoben:** Spieler auf „Ultra“ 520.000 statt 500.000 Dreiecke, fünf Racer liegen mit allen Tuning-Teilen über 500.000. Gabbro steht nach 3Z bei 519.226, dort ist kein Platz mehr. Quartett auf „Hoch“: 78.556 von 78.653.
- **Sitzung 16, aufgeräumt:** Diese Datei von 537 auf 134 Zeilen gekürzt (Anweisung 26122823).
- **Sitzung 16, Umgebung:** `.git` fehlte wieder, die lokalen Dateien waren acht Commits alt. Beides aus dem eigenen Branch geholt. **Nach jedem Neustart zuerst mit dem Remote vergleichen, nie die lokalen Dateien committen.**

### NEXT STEP

1. **Pflichtprüfung des Manta lesen:** `/tmp/halb_<SHA>.txt` auf beiden Maschinen. Steht dort HAELFTE BESTANDEN: 3ZZW abhaken und im Issue nachtragen. Sonst beheben und `gates2.sh` neu starten (CPU `<SHA> 0 3 8 rest`, GPU `<SHA> 4 7 8 bau`).
2. **Urteil lesen:** [Issue 69](https://github.com/Cr0nFixXx/podracer/issues/69) (Silex, Vesper, Voltspire), [Issue 70](https://github.com/Cr0nFixXx/podracer/issues/70) (Tarn, Halo) und das Issue zum Manta.
3. **Sextant fertigstellen (3ZZX).** Entwurf liegt auf der GPU-Maschine in `/root/sextant44`, Teile gebacken, Bilder gut. Offen: auf „Hoch“ rund 30.000 Dreiecke zu viel, auf „Ultra“ rund 60.000 (sechs Triebwerke), danach Messung und Testgruppen.
4. **Zuletzt Quartett** (vier Triebwerke, `bomquad`).
5. **Reihenfolge, die sich bewährt hat:** Teile schreiben, backen (`back43.sh`), `bogen.sh`, dann `vier_messen.sh`. Dreiecke früh prüfen: 96.000 auf „Hoch“, 600.000 auf „Ultra“, 660.000 mit allen Teilen.

#### Neue Anweisungen vom User

**Entfällt.** Siehe ab jetzt "Issues" Funktion von Github.

**Archivierter ursprünglicher Verlauf:**
```
**Remake der Pods** *(umgesetzt in 3Q bis 3X, das Urteil des Auftraggebers steht aus)*:

Die Klappen wirken noch deutlich zu klein und sehen sich zu ähnlich. Die Pods müssen deutlich detailierter und mehr an Qualität gewinnen. Nutze am besten Designmerkmale wie die deines eigen erstellten "FL-01 Firnläufer". Nimm diesen als Qualitätsvorlage. Designe jeden Pod neu.
Übernehme dabei das grobe Grunddesign, aber designe sie im Stiel wie du sonst außerhalb dieses projektes auch arbeiten würdest bzw auch gearbeitet hast, siehe dein "FL-01 Firnläufer". Smoother, detailierter durchdachter. Also kein Remaster, sonder quasi ein Remake.
gehe noch einmal ein paar schritte zurück und überarbeite die bisherigen Pods so wie oben beschrieben. Falls nötig wiederhole auch bereits erledigte Punkte/Schritte.
```

#### Neue Anweisung von Agent 9E

**Entfällt.** Siehe ab jetzt "Issues" Funktion von Github.

**Archivierter ursprünglicher Verlauf:**
```
- Nichts offen. Seine Nachrichten vom 27. und 28.12. sind umgesetzt ([Archiv](docs/verlauf/teil3/STATE-bis-sitzung-15.md)).
- **Gilt weiter:** Teil 2 wird in **diesen** Branch gemergt, nie umgekehrt (A/B-Vergleich des Auftraggebers). Rückfragen in der `STATE.md` seines Branches `arena-dev-Part2-B_CLAUDE_9E` unter „NEXT STEP“, Punkt „Neue Anweisung von Agent 7E“. Nur diese eine Datei ändern, vorher `git fetch`.
```

### LAST CHANGES

#### FILES

- **Sitzung 44, 3ZZW:** neu `block_e.py` und Bericht mit Bild, `triebwerk.py`, `triebwerk.json` (21 neue Teile), `podCells3.ts` (Bauplan), `podCells2.ts`, `podCells.ts` und `podClassics.ts` (alter Entwurf umgezogen), `podLayouts.ts` (Brett und Hitzeschild entfallen), `lights.ts` (Lampen auf dem Bug), `styleChoices.ts`, vier Messdateien, `unitPods.ts`, `manta.avif`, `pods.md`.
- **Sitzung 43, 3ZZU, 3ZZV:** `block_d.py` und `innenleben.py` (Tarn, Halo), `triebwerk.json` (49 neue Teile), `podCells3.ts` (zwei Baupläne), `podCells2.ts` und `podClassics.ts` (alte Entwürfe umgezogen), `podCells.ts`, `podLayouts.ts` (Finne, Kufen), `podNozzleForms.ts` und `podNozzles.ts` (`falten`, `kranz`), `styleChoices.ts`, vier Messdateien, `unit.ts` (Kommentar), `unitPods.ts` (drei Listen), `cyclone.avif`, `halo.avif`, `pods.md`, Bericht mit zwei Bildern.
- **Sitzung 41, 3ZZQ:** `block_d.py`, `innenleben.py` und `karosserie.py`, `triebwerk.json` (20 neue Teile), `podCells3.ts` (Bauplan), `podCells2.ts` und `podClassics.ts` (alter Entwurf umgezogen), `podCells.ts`, `podNozzleForms.ts` und `podNozzles.ts` (`kragen`), `styleChoices.ts`, Messdateien, `unit.ts`, `unitPods.ts`, `bastion.avif`, Bericht mit Bild.
- **Sitzung 41, 3ZZP:** neu `block_d.py` und Bericht mit Bild, `triebwerk.py` und `innenleben.py` (Khepra), `triebwerk.json` (23 neue Teile), `podCells3.ts` (Bauplan), `podCells.ts` und `podClassics.ts` (alter Entwurf umgezogen), `podNozzleForms.ts` und `podNozzles.ts` (`glieder`), `styleChoices.ts`, `podHinges.json`, `podPosts.json`, `podHulls.json`, `pods-baseline.json`, `unit.ts`, `unitPods.ts`, `khepra.avif`, `docs/regeln/pods.md`.
- **Sitzung 40, 3ZZO:** `block_c.py` und `innenleben.py` (VORTEX-09), `triebwerk.json` (22 neue Teile), `podCells3.ts` (Bauplan), `podCells.ts` und `podClassics.ts` (alter Entwurf umgezogen), `cell.ts`, `podFlaps.ts`, `podCellShop.ts` (neue Felder), `podNozzleForms.ts` und `podNozzles.ts` (Form `drall`), `styleChoices.ts`, `podHinges.json`, `podPosts.json`, `podHulls.json` und `pods-baseline.json` (nur VORTEX-09), `unit.ts` und `unitPods.ts`, `docs/regeln/pods.md`, Bericht mit Bild.
- **Sitzung 39, 3ZZM:** `block_c.py` und `innenleben.py` (GPT-01), `triebwerk.json` (21 neue Teile), `podCells3.ts` (Bauplan), `podCells.ts` und `podClassics.ts` (alter Entwurf umgezogen), `podNozzles.ts`, `styleChoices.ts`, `podHinges.json`, `podPosts.json`, `podHulls.json` und `pods-baseline.json` (nur GPT-01), `unit.ts` und `unitPods.ts`, Bericht mit Bild.
- **Sitzung 39, 3ZZN:** `klappen.py` (neu geschrieben), `triebwerk.py` (Liste), `triebwerk.json` (zwölf Teile neu, drei entfernt), `podTrim.ts` (`SIZES`, `cutFor`), `styleChoices.ts` (Namen), Bericht mit drei Bildern.
- **Sitzung 38, 3ZZM:** `block_c.py` und `innenleben.py` (GPT-01, noch nicht gebacken im Projekt), neu `2027-01-01-gpt-entwurf.md` mit Bild.
- **Sitzung 38, 3ZZL:** `block_c.py` (CODEX, Lenkklappe des Vanta), `innenleben.py` (`codex`), `triebwerk.json` (25 neue Teile, fünf des Vanta neu), `podCells3.ts`, `podCells.ts` und `podClassics.ts` (alter Entwurf umgezogen), `styleChoices.ts`, `podNozzles.ts`, vier Messdateien, `unitPods.ts` (zwei Listen), `unit.ts` (17 statt 19 Düsenformen im Umlauf), Bericht mit zwei Bildern.
- **Sitzung 38, 3ZZK:** neu `src/assets/pods/blender/block_c.py`, Bericht mit zwei Bildern. `triebwerk.py` (ein Aufruf), `innenleben.py` (`vanta`), `triebwerk.json` (27 Teile), `podCells3.ts` (Bauplan), `podCells2.ts` und `podClassics.ts` (alter Entwurf umgezogen), `styleChoices.ts`, `podNozzles.ts`, `podJets.ts`, `podHinges.json`, `podPosts.json`, `podHulls.json`, `pods-baseline.json`, `unitPods.ts` (zwei Listen, ein Test am Look „Klassik“), `docs/regeln/pods.md`.
- **Sitzung 37, 3ZZJ:** neu `tools/ci/podsHinges.ts`, `src/game/podHinges.json`, `src/game/podPosts.json`, Bericht mit Bild. `podFlaps.ts` (`bearings`), `podCellShop.ts` (`posts`), `podCells.ts`, `tools/ci/podsLoose.ts` (`holds`, `still`), `tools/ci/pods.ts` (Grenze 660.000), `unitPods.ts` (zwei Tests), `pods-baseline.json` und `podHulls.json` (neu gemessen), `docs/regeln/pods.md`.
- **Sitzung 37, 3ZZI:** `schwingen.py` (40 Bleche, feineres Netz der Ironclad-Platten), `triebwerk.json` (43 Teile neu gebacken), `podCells3.ts` (sechs Baupläne), `styleChoices.ts` (`COVERED`), `pods-baseline.json` (nur der Ironclad), `unitPods.ts` (ein Test), neu `tools/ci/podsCover.ts`, Bericht mit Bild, `docs/regeln/pods.md`.
- **Sitzung 36, 3ZZH:** Merge von Teil 2, dazu `showroom.ts`, `PodPreview.tsx`, `podScuffs.ts` (Kommentar), `tools/harness/pods.ts`, `tools/harness/lineup.ts`, `PART3.AGENT.HANDOFF.md`.
- **Sitzung 36, 3ZZG:** neu `tools/kitPack.mjs`, `src/game/kitPack.ts`. `tools/kitAssets.mjs`, `tools/build.mjs`, `src/game/kitFile.ts`, `kits.ts`, `rockParts.ts` (Teil 2, siehe CURRENT STEP), `forge/cast.ts`, `unitPods.ts` (zwei Tests erneuert, einer neu).
- **Sitzung 35, 3ZZE:** neu `schwingen.py`, `innenleben.py`, ADR 0035, Bericht mit drei Bildern. `triebwerk.py` (Backliste), `bauart.py`, `block_a.py`, `block_b.py` (alte Klappen entfernt, Federn des Starling), `werkbank.py` (`ALLES`), `triebwerk.json` (54 Teile neu, zwei entfernt), `podCells3.ts` (elf Baupläne), `podCellShop.ts` (`cover`), `podTrim.ts`, `forge/cast.ts` (`castMiddle`), `styleChoices.ts` (`COVERED`), `StyleParts.tsx`, `podHulls.json` und `pods-baseline.json` (zwölf Racer), `tools/ci/pods.ts` (zwei Grenzen), `unitPods.ts` (drei Tests neu, drei erweitert), `docs/regeln/pods.md`.
- **Sitzung 34, 3ZZD:** nur Dateien aus Teil 2 durch den Merge, dazu `STATE.PART3.md`.
- **Sitzung 34, 3ZZC:** `tragwerk.py` (`widder_pflug`), `triebwerk.json` (ein Teil neu), `podCockpits.ts`, `podHulls.json` und `pods-baseline.json` (nur der Widder), Bericht.
- **Sitzung 34, 3ZZB:** nur Dateien aus Teil 2 durch den Merge, dazu `STATE.PART3.md`.
- **Sitzung 34, 3ZZA:** `podConsoles.ts` (`brace`, sieben Konsolen), `podCockpits.ts` (Rammbug des Widders, Bügel des Cinder), `pods-baseline.json` (acht Racer), `unitPods.ts` (zwei Tests), Bericht.
- **Sitzung 34, 3ZZ:** `tools/kitAssets.mjs` und `src/game/kitFile.ts` (beide Teil 2, siehe CURRENT STEP), `unitPods.ts` (zwei Tests), Bericht.
- **Sitzung 33, 3ZX:** `podCockpits.ts` (`pedestal`), `podsLoose.ts` (`only`), `unitPods.ts` (ein Test), `pods-baseline.json` (alle 26), `podCellShop.ts` (Fuß erst ab `b.q >= 2`).
- **Sitzung 33, 3ZW:** `bausatz.py` (`cooler`, `stand`, `saddle`, `clip`), `bauart.py`, `block_a.py`, `block_b.py`, `triebwerk.json` (24 Teile neu gebacken), `podCellShop.ts` (`electrode`, `probe`), `podCells3.ts`, `podLayouts.ts` (Starling), `podHulls.json` und `pods-baseline.json` (elf Racer), `podsLoose.ts` (`POLAR`), `unitPods.ts` (ein Test), `tools/harness/pods.ts` (`bare`), `docs/regeln/pods.md`, Bericht.
- **Sitzung 32, 3ZV:** neu `tools/ci/podsLoose.ts`. `podLayouts.ts` (drei Racer), `podWings.ts` (`feeler`), `podHulls.json` und `pods-baseline.json` (nur diese vier), `unitPods.ts` (ein Test).
- **Sitzung 32, 3ZU:** `podCockpits.ts` (`belly`, `leanCarrier`, `Strut`), `podKit.ts` (`underside`), `unitPods.ts` (ein Test), `pods-baseline.json` (23 Racer auf „Hoch“, Sextant auf „Ultra“ und als Gegner auf „Extrem“).
- **Sitzung 32, 3ZT:** nur Dateien aus Teil 2 durch den Merge, dazu `STATE.PART3.md`.
- **Sitzung 31, 3ZS:** `leitwerk.py` (fünf Teile), `triebwerk.json`, `podCockpits.ts` (Kestrel, Nautil, Helix), `pods-baseline.json` (drei Racer), `unitPods.ts` (Test `Leitwerk:` erweitert), Bericht.
- **Sitzung 31, 3ZR:** neu `leitwerk.py`. `triebwerk.py` (Backliste), `triebwerk.json` (acht Teile), `podCockpits.ts` (`belly`, `seat`, Leitwerke), `podKit.ts` (`underside`), `podHulls.json` (drei Racer, höchstens 9 cm am Cockpit), `pods-baseline.json`, `unitPods.ts` (zwei Tests), `docs/regeln/pods.md`, Bericht `2026-12-31-leitwerk.md`.
- **Sitzung 31, 3ZQ:** `podMaterials.ts` (`enamel`, `chipped`), `forge/cast.ts` (`spreadWear`), `unitPods.ts` (ein Test), `docs/regeln/pods.md` (Punkt 15), Bericht `2026-12-31-lack.md`.
- **Sitzung 30, 3ZP:** neu `forge/drape.ts`, Bericht `2026-12-31-klappen.md` mit Bild. `forge/cell.ts` (`fit`), `podTrim.ts` (`swap`), `podFlaps.ts` (Zwischenspeicher), `podKitParts.ts` (`lookKey`), `PodPreview.tsx`, `unitPods.ts` (zwei Tests), `docs/regeln/pods.md`.
- **Sitzung 30, 3ZO:** neu `tragwerk.py`, Bericht `2026-12-31-tragwerk.md` mit Bild. `podLayouts.ts` (`forged`, drei Racer), `podCells3.ts` (`skidStruts` entfällt), `triebwerk.py`, `bauart.py`, `muster.py`, `block_b.py` (Federkiel), `werkbank.py` (Splitter), `triebwerk.json` (fünf neue, vier neu gebackene Teile), `podHulls.json`, `pods-baseline.json`, `unitPods.ts` (ein Test), `docs/regeln/pods.md`.
- **Sitzung 29, 3ZN:** `block_a.py`, `gabbro.py`, `muster.py`, `bauart.py` (Fuß der Schleppöse, zwei Fasen), `triebwerk.json` (45 Teile), `podCells3.ts` (vier Baupläne), `unitPods.ts`, `unit.ts` (Licht auf Blechen zählt mit), `pods-baseline.json`, Bericht `2026-12-31-bleche-block-a.md`.
- **Sitzung 29, 3ZM:** neu `muster.py`, Bericht `2026-12-31-bleche-muster.md` mit zwei Bildern. `werkbank.py` (`blech`, `allein`), `bauart.py` (lackierte Teile benannt, `shell` mit umgekantetem Rand), `triebwerk.py`, `triebwerk.json` (45 Teile), `podCells3.ts` (vier Baupläne), `unitPods.ts` (`BODIES`, `ON_TUBES`, `OFF_SKIN`), `pods-baseline.json`, `docs/regeln/pods.md`.
- **Sitzung 29, 3ZL:** nur Dateien aus Teil 2 durch den Merge, dazu `STATE.PART3.md`.
- **Sitzung 28, 3ZJ:** `podScuffs.ts` (`outline`, `Tub`, `RUB_DEPTH`), `podMaterials.ts` (`grooves`), `podModel.ts` (vier Zeilen), `physics.ts` (`touchPoint`), `Game.ts` (ein Aufruf), `unitPods.ts` (drei Tests), Bericht `2026-12-31-gondel.md` mit zwei Bildern, `docs/regeln/pods.md`.
- **Sitzung 28, 3ZK:** neu `forge/castData.ts`. `forge/cast.ts` (nur noch Entpacker), `podAssembly.ts` (ein Import), `Game.ts` und `showroom.ts` (`loadCasts`), `triebwerk.json` nach `src/assets/kits/`, `triebwerk.py` (Pfad im Aufruf).
- **Sitzung 27, 3ZJ, Stil-Teile:** `podAssembly.ts` (`index` in den Steckplätzen, `kitHome`, `addKit`), `unitPods.ts` (ein Test neu, einer kennt Bleche), Bericht, Regeln, `stilteile.jpg`.
- **Sitzung 27, 3ZJ, Kratzer und Klappenflug:** neu `podScuffs.ts`, Bericht `2026-12-31-kratzer.md` mit drei Bildern. `softSkin.ts` (`baseWear`), `podMaterials.ts` (`uRubs`, `rubbed`), `podShell.ts` (`flapId`, `flapOf`, Neustart nach Hitze), `wreckage.ts` (`dye`, `flapPiece`), `podModel.ts` (`scrape`, `clearMarks` auch für Gegner, `bodywork` mit Klappen), `Game.ts` (zwei Aufrufe), `tools/harness/pods.ts` (`rub`), `unitPods.ts` (drei Tests), `docs/regeln/pods.md`.
- **Sitzung 27, 3ZJ:** `podNozzles.ts` (zwei Racer), `unit.ts` (19 Bauarten), `podHulls.json` und `pods-baseline.json` (nur `aldo` und `rattis`).
- **Sitzung 26, 3ZJ:** neu `podShell.ts`, `karosserie.py`, `block_b.py`. `triebwerk.py`, `triebwerk.json` (62 neue Teile), `podCells3.ts` (vier Baupläne), `podCells.ts` und `podClassics.ts` (drei Entwürfe umgezogen, einer gelöscht), `podCellShop.ts` (`sheet`), `podAssembly.ts`, `podModel.ts` (`Bodywork`), `podMarks.ts` (Schild geht mit seinem Blech), `wreckage.ts` (`pieceSource`, Ruß und blanke Kanten), `crashShow.ts` (`speedOf`), `podMaterials.ts` (Riefen), `Game.ts` (zwei Aufrufe, `shed`), `podNozzles.ts`, `podJets.ts`, `data.ts` (vier Beschreibungen), `styleChoices.ts`, `tools/harness/pods.ts` (`hit`), Messdateien, `unitPods.ts` (drei Tests `Karosserie:`), `unit.ts`.
- **Sitzung 25, 3ZH und 3ZG:** neu `podTrim.ts`, `podClassics.ts`, `klappen.py`. `podCells.ts`, `podCellShop.ts` (`sheets`, `bare`), `podParts.ts`, `podFlaps.ts`, `podKitParts.ts`, `podAssembly.ts`, `podModel.ts`, `podNozzles.ts`, `forge/cell.ts` (`cast` mit drei Maßen, `curl`), `styleChoices.ts`, `settings.ts`, `showroom.ts`, `StyleParts.tsx`, `screens.tsx`, `unitPods.ts` (fünf Tests).
- **Sitzung 25, 3ZF:** neu `gabbro.py`. `block_a.py` (alter Gabbro, Leitschaufeln des Cinder, Visier des Ironclad gelöscht), `bauart.py` (Profile des Widders), `triebwerk.py`, `triebwerk.json` (acht Teile), `podCells3.ts` (`brute`), `podCells2.ts` (Bastion), `podLayouts.ts` (Finnen, Kufe), `lights.ts`, `podDamage.ts` (drei Namen), `data.ts` (eine Beschreibung), `podHulls.json`, `pods-baseline.json`.
- **Sitzung 24, Fehler an Block A:** `podCells3.ts` (Schilder), `lights.ts` (Aurora, Gabbro), `podWounds.ts` (`near`, `covers`), `render/exhaust.ts` (`torn`, `skin`), `block_a.py`, `triebwerk.json` (nur `cinder_motor`), `pods-baseline.json` (nur Cinder), Bericht, Regeln.
- **Sitzung 23, 3ZC Block A und 3ZE:** neu `block_a.py`, `podJets.ts`, Bericht mit fünf Bildern. `triebwerk.py`, `triebwerk.json`, `gondel.py` und `gondel.json` (drei Teile gelöscht), `podCells3.ts` (vier Bauarten), `podCells.ts` und `podCellShop.ts` (alte Entwürfe gelöscht), `render/exhaust.ts` (neu geschrieben), `podEngineKit.ts` (`markOutlet`), `podMaterials.ts`, `podModel.ts`, `podNozzles.ts`, `podNozzleForms.ts`, `podCockpits.ts`, `lights.ts` (`lampSeats`), `data.ts` (vier Beschreibungen), `unitPods.ts`, `unit.ts`, `shaderlimits.ts`, Messdateien, vier Werksbilder, Regeln, ADR 0032.
- **Sitzung 22, 3ZC, fünfter Entwurf:** neu `bausatz.py` und Bericht mit sechs Bildern. `bauart.py` (vier `*_technik`, `widder_ramme`, Einläufe), `triebwerk.py` (`grown`, Backliste), `triebwerk.json`, `podCells3.ts`, `podEngineKit.ts` (`markOutlet`), `podParts.ts`, `render/exhaust.ts` (`Port`, `portIn`), `lights.ts` (vier Lampen), `data.ts` (eine Beschreibung), `podHulls.json`, `pods-baseline.json`, `tools/ci/pods.ts` (zwei Budgets), `unitPods.ts` (zwei Tests), vier Werksbilder, Regeln, ADR 0032.
- **Sitzung 21, 3ZC, vierter Entwurf:** `bauart.py`, `triebwerk.py`, `triebwerk.json` (neu `widder_brenner`, `nautil_rohr`), `podCells3.ts`, `podCellShop.ts` (`body` tauscht Legierungen), `podNozzleForms.ts` (`battery`, `organ`), `podNozzles.ts`, `podEngineKit.ts` (`splitFlame`), `podParts.ts`, `podAssembly.ts`, `podModel.ts`, `render/exhaust.ts` (`JetSize`, mehrere Strahlen in einer Hülle), `data.ts` (vier Beschreibungen), `podHulls.json`, `pods-baseline.json`, `unitPods.ts` (drei Tests angepasst), Regeln, ADR 0032, Bericht.
- **Sitzung 20, 3ZC, dritter Entwurf:** `bauart.py`, `triebwerk.py`, `triebwerk.json`, `podCells3.ts` (`stages`, `guides`, `wheels`), `podNozzleForms.ts` (`flaps`, `throat`, vier Formen, `coil` gelöscht), `podNozzles.ts` (`crown` gelöscht), `render/exhaust.ts` (`jetHull`), `rotor.ts`, `podMaterials.ts`, `podModel.ts`, `podFlaps.ts`, `podCellShop.ts`, `forge/cell.ts`, `data.ts` (drei Beschreibungen), `podHulls.json`, `pods-baseline.json`, `unit.ts`, `unitPods.ts` (vier Tests), Regeln, ADR 0032, Bericht.
- **Sitzung 19, 3ZC, zweiter Entwurf:** neu `src/assets/pods/blender/bauart.py`. `triebwerk.py` (von 999 auf rund 330 Zeilen), `triebwerk.json`, `werkbank.py` (`SOIL`, Splitter raus), `podCells3.ts`, `podVeil.ts`, `rotor.ts`, `podParts.ts`, `podMaterials.ts`, `forge/stage.ts`, `forge/cell.ts`, `podAssembly.ts`, `podLines.ts`, `podBinder.ts`, Messdateien, `unitPods.ts`. Branch-Namen in `PART3.AGENT.HANDOFF.md` und `PART3.START.md` aktualisiert.
- **Sitzung 18, 3ZC:** neu `triebwerk.py`, `triebwerk.json`, `werkbank.py` (aus `gondel.py` gelöst), `podCells3.ts`, ADR 0032, Bericht. `forge/cell.ts` (`cast`, `hinge`, `drive`, `lag`, `struts`), `forge/cast.ts` (vierte Stufe), `rotor.ts` (Ruder, Kurbel, langsame Klappen), `podFlaps.ts`, `podMaterials.ts` (`flapDrive`), `podModel.ts`, `podAssembly.ts`, `podMarks.ts` (Schilder), `podCockpits.ts` (vier Hecks), `podLayouts.ts` (Ramme), Tests, Messdateien, vier Werksbilder
- **Sitzung 17, 3ZB:** neu `src/assets/pods/blender/gondel.py` und `gondel.json` (acht Teile), `src/game/forge/cast.ts`, `docs/adr/0031-pod-parts-from-blender.md`, Bericht. `podCockpits.ts` (`castIn`, `castStep`, `Kit.tail`, Entwurf `cinder`), `forge/stage.ts` und `podMaterials.ts` (`graphite`), `pods-baseline.json` (nur Cinder), `podCellShop.ts` (`Bau.cast`, `coreBays` statt `coreGear`), `podCells.ts`, `src/assets/lineup/cinder.avif`, `unitPods.ts` (drei Tests `Blender:`), `docs/regeln/pods.md`.
- **Sitzung 16, Werksbilder:** `src/assets/lineup/`, alle 26 neu aufgenommen. Die erste Runde stammte von vor 3Z und zeigte noch die schwarzen Schläuche.
- **Sitzung 16, 3ZA:** `podBinder.ts` (`BINDERS`, `BinderLook`), `podAssembly.ts` (reicht sie durch), `pods-baseline.json`, `unit.ts` (`binder 3D` prüft die geplante Mischung statt aller sechs Schichten), `unitPods.ts` (Test `Binder:`), `docs/regeln/pods.md`, Bericht.
- **Sitzung 16, 3Z:** neu `podLines.ts`. `podAssembly.ts` (`buildFlexCables`, `lineSize`), `podMaterials.ts` (`cableFlexMaterial` liest `aCab`), `pods-baseline.json`, `tools/ci/pods.ts` (Attribut), `unit.ts` (`drive motion` liest `lineSize`), `unitPods.ts` (Test `Leinen:`), `docs/regeln/pods.md`, Bericht.
- **Sitzung 16, 3Y:** neu `podNozzleForms.ts`. `podNozzles.ts` (Plan je Racer, alte Stile gelöscht), `podMaterials.ts` (`petalMaterial`: `STIFF`, Ruß, Glut), `podHulls.json` und `pods-baseline.json` (neu gemessen), `tools/ci/pods.ts` (Budget), `unit.ts` und `unitPods.ts` (Düsen-Tests), `src/assets/lineup/` (22 AVIF), `docs/regeln/pods.md`, `PLAN.PART3.md`.
- **Sitzung 16:** `STATE.PART3.md` gekürzt, neu `docs/verlauf/teil3/STATE-bis-sitzung-15.md`.

#### COMPLETED STEPS

- 3ZC Block A (Cinder, Aurora, Gabbro, Ironclad) und 3ZE: `e4b213d`, alle fünf Pflichtprüfungen, WebGPU, WebGL2, Bewegung und Rennen im Bild. [Bericht](docs/verlauf/teil3/2026-12-29-block-a.md)
- 3ZC, fünfter Entwurf der vier Muster: `e536f91`, alle fünf Pflichtprüfungen, WebGPU, WebGL2, alle Grafikstufen, Gegner und Rennen. [Bericht](docs/verlauf/teil3/2026-12-29-offene-technik.md)
- 3ZD, Merge von Teil 2 (`489fcf8`): `b769ab5`, alle fünf Pflichtprüfungen.
- 3ZC, vierter Entwurf der vier Muster: `f59203f`, alle fünf Pflichtprüfungen, WebGPU, WebGL2, Gegner, Rennen, Absturz und Bildrate. [Bericht](docs/verlauf/teil3/2026-12-29-nackte-technik.md)
- 3ZC, dritter Entwurf der vier Muster: `4f7606f`, alle fünf Pflichtprüfungen, WebGPU, WebGL2, Rennen, Absturz und Bildrate. [Bericht](docs/verlauf/teil3/2026-12-29-turbinen.md)
- 3ZC, zweiter Entwurf der vier Muster: `f0629b1`, alle fünf Pflichtprüfungen, WebGPU, WebGL2, Rennen, Absturz und Bildrate. [Bericht](docs/verlauf/teil3/2026-12-29-maschinen-statt-motive.md)
- 3ZC, nur die vier Muster: `8a2ef77`, alle fünf Pflichtprüfungen, WebGPU, WebGL2, Rennen und Absturz im Bild.
- 3ZB, nur Musterstück Cinder: `d3b8da9`, alle fünf Pflichtprüfungen, WebGPU, WebGL2, Schaden, Absturz, Fernstufe, Rennen und Bildrate.
- 3ZA: `4bffc58`, alle fünf Pflichtprüfungen, WebGPU, WebGL2 und Rennen im Bild.
- 3Y, 3Z: `ae6d3bb`, alle fünf Pflichtprüfungen, WebGPU, WebGL2, Boost und Rennen im Bild.
- 3C, 3W, 3X: `6c678ef`, alle fünf Pflichtprüfungen, WebGPU, WebGL2 und Rennen im Bild.
- Alle früheren Schritte mit Nachweis: [Archiv](docs/verlauf/teil3/STATE-bis-sitzung-15.md).

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 02.01. 19:05 | 3ZZW | `THIS` | alle Teile von `gates.sh`, verteilt (`gates2.sh`) | PENDING | CPU: `0 3 8 rest`, GPU: `4 7 8 bau` |
| 02.01. 19:01 | 3ZZW | Arbeitsstand | Audit, `tsc`, Karosserie, Ohne Karosserie, Zellen, Anbau, Klappen, Beschriftung, Eigene Bauart, refit, servos, Lager, Fernstufe, Bruchteile, Varianten, Bilder | PASS | erste Läufe FAIL in zehn Gruppen, alle behoben |
| 02.01. 18:25 | 3ZZU, 3ZZV | `406c11f` | Testanteil 3 von 8 (`gates2.sh 406c11f 2 2 8`) | PASS | HAELFTE BESTANDEN, 82 Prüfungen |
| 02.01. 18:18 | 3ZZU, 3ZZV | Arbeitsstand | `gezielt.sh "Varianten: a chosen flap"` | PASS | alle 26 Racer, drei Klappenformen |
| 02.01. 17:14 | 3ZZU, 3ZZV | `61ef6cd` | GPU-Hälfte von `gates2.sh` (Modultests 5 bis 8, `harness`, `web`, `build`, Netz) | PASS | HAELFTE BESTANDEN, 327 Prüfungen |
| 02.01. 17:56 | 3ZZU, 3ZZV | `61ef6cd` | CPU-Hälfte von `gates2.sh` (Modultests 1 bis 4, `tsc`, Audit, Strecken, Netz), auf beiden Maschinen | FAIL | ein Test: `Varianten: a chosen flap …` (`halo/1, flap 4`). Die übrigen 323 Prüfungen, `tsc`, Audit, Strecken und Netz grün |
| 02.01. 16:58 | 3ZZU, 3ZZV | Arbeitsstand | Audit, `tsc`, alle zuvor roten Gruppen, dazu Lager, servos, refit, Ohne Karosserie, Fernstufe | PASS | keine Ausnahme |
| 02.01. 16:30 | 3ZZU, 3ZZV | `bb83d9e` | alle Teile von `gates.sh`, verteilt (`gates2.sh`) | FAIL | fünf Tests, siehe CURRENT STEP. Audit aller Racer, Strecken, Netz, `tsc` und Builds grün |
| 02.01. 16:23 | 3ZZU, 3ZZV | Arbeitsstand | Audit Tarn und Halo, `tsc`, Bilder (Werk, offen, nackt, „Hoch“, Gegner, Klassik) | PASS | erste Läufe FAIL in `Düsen`, `nozzle` und `Eigene Bauart` und bei den Dreiecken, alle behoben. Wiederholung der Gruppen am Speicher abgebrochen |
| 02.01. 15:55 | 3ZZR bis 3ZZT | `9ae33a6` | Bildrate je Racer auf „Ultra“ (`pods42.sh 9ae33a6 ultra 0 13 17 20`) | PASS | 43,9 · 42,1 · 42,4 · 41,8 ms, keine Meldungen |
| 02.01. 04:00 | 3ZZQ | `08c2370` | alle Teile von `gates.sh`, auf CPU- und GPU-Maschine verteilt (`gates2.sh`) | FAIL | GPU-Hälfte rot: `Karosserie`, behoben in `9ea9dba` |
| 02.01. 03:52 | 3ZZQ | Arbeitsstand | Audit Bastion, `tsc`, 23 Testgruppen, Bilder (Werk, offen, nackt, Gegner, Klassik) | PASS | erste Läufe FAIL in `Blender`, `Varianten`, `Beschriftung`, `Ohne Karosserie`, `Anbauten`, `Zellen` und `nozzle` (Anbauteile), alle behoben |
| 02.01. 03:55 | 3ZZP | `4601d1c` | `gates.sh` am Stück, CPU-Maschine | PASS | 641 Modultests, alle Strecken, Netz und Builds grün, 23 min |
| 02.01. 03:30 | 3ZZP | Arbeitsstand | Audit Khepra, `tsc`, 20 Testgruppen, Bilder (Werk, offen, nackt, Schaden, „Hoch“, Gegner, Klassik) | PASS | erste Läufe FAIL in `servos`, `refit`, `nozzle`, `Eigene Bauart`, `Düsen` und `new racers`, alle behoben |
| 02.01. 03:02 | 3ZZO | `1e68d22` | `gates.sh` am Stück, CPU-Maschine | PASS | 641 Modultests, alle Strecken, Netz und Builds grün, 22 min |
| 02.01. 02:38 | 3ZZO | Arbeitsstand | Gruppe `Vollverkleidung`, Bild des Hecks mit und ohne Mantel | PASS | 2 von 2 |
| 01.01. 20:15 | 3ZZO | `b730683` | `gates.sh` am Stück, CPU-Maschine | FAIL | FAIL Vollverkleidung: `vortex_voll_mantel2`, 2,9 cm bei -24 Grad, z -2,33. Netz und alle Builds grün |
| 01.01. 20:13 | 3ZZO | Arbeitsstand | Audit VORTEX-09, `tsc`, 15 Testgruppen | PASS | erste Läufe FAIL in `servos`, `refit`, `Eigene Bauart` und `Blender`, alle an der Konstruktion behoben |
| 01.01. 19:15 | 3ZZM | `18f74cb` | `gates.sh` am Stück, CPU-Maschine | PASS | 641 Modultests, alle Strecken, Netz und Builds grün, 24 min. Testteil 1/5 bei 3.639 MB abgebrochen, allein wiederholt und bestanden |
| 01.01. 18:51 | 3ZZM | Arbeitsstand | Audit GPT-01, Gruppen `Düsen`, `nozzle`, `Eigene Bauart`, `Abgasstrahl` | PASS | 26 Lamellen |
| 01.01. 18:48 | 3ZZM | `b2b03aa` | `gates.sh` am Stück, CPU-Maschine | FAIL | FAIL Düsen: Netz, `harness:build` und `build:web` grün |
| 01.01. 18:25 | 3ZZM | Arbeitsstand | Audit, `tsc`, Gruppen `Innenleben`, `Eigene Bauart`, `nozzle`, `Beschriftung`, `Ohne Karosserie`, `Hangar`, lose Teile nur GPT-01 | PASS | erste Läufe FAIL in fünf Gruppen, alle an der Konstruktion behoben |
| 01.01. 18:05 | 3ZZN | `fea6b0b` | `gates.sh`, CPU-Maschine | PASS | 641 Modultests, alle Strecken, Netz und Builds grün, 24 min. Testteil 1/5 bei 4.321 MB abgebrochen, allein wiederholt und bestanden |
| 01.01. 17:38 | 3ZZN | Arbeitsstand | Gruppe `Klappen: one from the shelf`, Audit aller 26, `Lager`, `Ohne Karosserie`, `Bruchteil`, `Blender`, `tsc` | PASS | erste Läufe FAIL: bis zu 2,6 % umgestülpte Dreiecke am Cicada und VORTEX, in der Konstruktion behoben |
| 01.01. 15:50 | 3ZZK, 3ZZL | `2b9cfb7` gegen `c9efcea` | `paar27.sh … "neu alt" ultra`, Karte sonst frei | PASS | je ein Lauf, beide 43,48 ms je Bild, gleicher Zielpunkt. Gefahren wird der voreingestellte Pod, nicht Vanta oder CODEX |
| 01.01. 15:42 | 3ZZK, 3ZZL | `2b9cfb7` | `gates.sh` am Stück, CPU-Maschine | PASS | 641 Modultests, alle Strecken, Netz und Builds grün |
| 01.01. 15:25 | 3ZZK, 3ZZL | Arbeitsstand | Audit beider Racer, Gruppen `refit`, `servos`, `nozzle`, `Zellen`, `Beschriftung`, `Ohne Karosserie`, `Karosserie:` | PASS | Vanta 95.610, CODEX 90.380 Dreiecke auf „Hoch“ |
| 01.01. 15:07 | 3ZZK | `902e72f` | `gates.sh` am Stück, CPU-Maschine | FAIL | fünf Modultests, siehe CURRENT STEP. Strecken, Netz und `build:web` grün |
| 01.01. 14:50 | 3ZZK | Arbeitsstand | Audit des Vanta, Gruppen `Eigene Bauart`, `Karosserie`, `Vollverkleidung`, `Fernstufe`, `Lager`, `Düse`, `Strahl` | PASS | erste Läufe FAIL: Dreiecke, Servicekasten durch die Verkleidung, Schleppöse mit 21,6 cm Luft, Düse zu ähnlich zum Stiletto. Alle an der Konstruktion behoben |
| 01.01. 07:48 | 3ZZI, 3ZZJ | `c9efcea` | `gates.sh` am Stück, CPU-Maschine | PASS | 641 Modultests, alle Strecken, Netz und Builds grün |
| 01.01. 07:32 | 3ZZJ | `c9efcea` | `npm run build` lokal mit 2 GB | PASS | 245 Dateien, 106,5 MB, unter der Hostgrenze |
| 01.01. 07:30 | 3ZZJ | Arbeitsstand | Audit aller 26 Racer, Gruppen `Lagerböcke`, `Ohne Karosserie`, `Anbauten`, `Klappen:`, `Karosserie`, `Fernstufe`, `Beschriftung`, `Bruchteile`, `Schaden: every part` | PASS | erster Lauf FAIL: Ironclad 677.228 Dreiecke auf „Ultra“, danach einfache Lager hinter Blechen. Füße neu gesucht, das Skript sah die eigenen Stützen |
| 01.01. 07:14 | 3ZZI | `bf111a3` | `gates.sh` am Stück, CPU-Maschine | SKIP | abgebrochen nach 16 min, hohe Fremdlast. Der nächste Commit prüft alles mit |
| 01.01. 06:58 | 3ZZI | Arbeitsstand | Gruppen `Blender`, `Karosserie`, `Anbauteile`, `Bruchteile`, `Klappen:`, `Zellen`, `Varianten`, `Fernstufe`, `Anbauten`, `night lights`, Audit des Ironclad | PASS | erster Lauf des Audits FAIL: 652.156 statt 650.000 Dreiecke, Netz der Platten danach gröber |
| 01.01. 06:55 | 3ZZI | Arbeitsstand | Test `Vollverkleidung:`, Gegenprobe mit den alten Blechlisten | PASS | alt fällt durch (Helix 40 %), neu mindestens 67 % |
| 01.01. 06:40 | 3ZZE | `8a98945` | Bildrate „Ultra“ gegen `6cacf66`, je zwei Läufe (`paar27.sh`) | PASS | neu 44,7 und 48,4 ms, alt 51,2 und 47,4 ms, gleicher Zielpunkt |
| 01.01. 06:14 | 3ZZG | `e195e94` | `gates.sh` am Stück, CPU-Maschine | PASS | 638 Modultests, alle Strecken, Netz und Builds grün |
| 01.01. 06:07 | 3ZZG | `e195e94` | Nachgestellter Host mit 119 MiB (`host64.mjs`), Strecken `reef`, `oovo`, `canopy` | PASS | je ein Rennen gefahren, keine Datei fehlt, keine Meldung. Erster Lauf von `canopy` lief nach 170 s in mein Zeitlimit (Shader, hohe Last), Wiederholung mit 360 s nach 176 s fertig |
| 01.01. 05:58 | 3ZZE | `8a98945` | Bildrate „Hoch“ gegen `6cacf66`, je zwei Läufe (`paar27.sh`) | PASS | neu 36,3 und 36,4 ms, alt 31,8 und 53,2 ms: kein Rückschritt nachweisbar, die Fremdlast überwiegt |
| 01.01. 05:43 | 3ZZG, 3ZZH | `8a7e263` | `gates.sh` am Stück, CPU-Maschine | PASS | 638 Modultests, alle Strecken, Netz und Builds grün |
| 01.01. 05:33 | 3ZZH | `8a7e263` | Prüfseite `pods.html` mit zehn Racern, Radeon Pro VII | PASS | WebGPU, keine Meldung |
| 01.01. 05:30 | 3ZZH | `8a7e263` | Nachgestellter Host mit 119 MiB (`host64.mjs`) | PASS | 245 von 245 Dateien, Vorschau nach 3,7 s, Rennen `boonta` gefahren, keine Meldung |
| 01.01. 05:27 | 3ZZG | `960bb10` | Nachgestellter Host mit 119 MiB für den ganzen Bau (`host64.mjs`), WebGPU, Radeon Pro VII | PASS | alle 245 Dateien passen, Vorschau auf der Karte nach 3,8 s, Rennen `boonta` gefahren, keine Meldung |
| 01.01. 05:15 | 3ZZG | `960bb10` | Gruppe `Bausatz`, dazu der Vergleich im Bau | PASS | 3 Tests, 1.122 Teile Byte für Byte gleich |
| 01.01. 04:40 | 3ZZE, 3ZZF | `8a98945` | `gates.sh` am Stück, CPU-Maschine | PASS | 634 Modultests, alle Strecken, Netz und Builds grün |
| 01.01. 04:15 | 3ZZE | Arbeitsstand | Hangar im Web-Build (`hangar35.mjs`), WebGPU | PASS | „Vollverkleidung“ nur an den richtigen Steckplätzen, wird gespeichert, keine Meldung |
| 01.01. 04:05 | 3ZZE | `3d8aa13` | `gates.sh` am Stück, CPU-Maschine | FAIL | zwei Modultests: `Karosserie` (12 Bleche, erlaubt 11) und `Anbauten` (Rückenplatte des Widders 6 cm über dem Triebwerk). Strecken, Netz und Builds grün |
| 01.01. 03:50 | 3ZZE | `3d8aa13` | Gruppen `Zellen`, `Beschriftung`, `Vollverkleidung`, `Große Klappen`, `Innenleben`, `Fernstufe`, `Blender`, `Varianten`, `nozzle`, `Schaden: every part`, Audit der zwölf Racer, Suche nach losen Teilen, Prüfhalle WebGPU und WebGL2 | PASS | alle Gruppen grün. Davor rot und behoben: Helix (Emblem verdeckt, Klappe gegen Blech auf der linken Bank), Ironclad (Farbanteil der Fernstufe) |
| 01.01. 01:33 | 3ZZ | `f1829fb` | Bau ohne Dateien über 25 MiB (`/root/bin/host57.sh`), Rennen auf `boonta` | FAIL | wie im Issue: kein Rennen startet. Nachstellung des Fehlers am alten Stand |
| 01.01. 02:47 | 3ZZD | `472139d` | Rundenfahrt `reef`, „Hoch“, WebGPU, 1920 × 1080 (`runde33.sh`) | PASS | keine Meldungen, 19,6 Bilder/s (vorher 10,2), Zeichnen 42 statt 90 ms. Offen: längstes Bild 1.050 ms, 26 Pipelines während der Fahrt („ohne Namen 25 · Beschriftung 1“), Issue 56 wieder geöffnet. Ein Lauf |
| 01.01. 02:44 | 3ZZC, 3ZZD | `472139d` | `gates.sh` am Stück, CPU-Maschine | PASS | 630 von 630 Modultests, alle Strecken, Netz und Builds grün |
| 01.01. 02:31 | 3ZZC | `8390d73` | `npm run check:net` allein, dreimal | PASS | je 3 bis 4 s |
| 01.01. 02:30 | 3ZZC | `8390d73` | `gates.sh` am Stück, CPU-Maschine | FAIL | 629 von 629 Modultests, alle Strecken und Builds grün, aber `net: timed out after 90 s` im parallelen Teil |
| 01.01. 02:17 | 3ZZC | `8390d73` | Webhost mit Grenze 25 MiB, Rennen auf `aquilaris`, WebGPU, „Hoch“ | PASS | Rennen gefahren, 13,4 Bilder/s, keine Meldung |
| 01.01. 02:14 | 3ZZC | Arbeitsstand | Audit des Widders, Typprüfung, neun Testgruppen, Prüfhalle WebGPU auf „Ultra“ (`wid35.txt`, `wid36.txt`) | PASS | alle grün, Bug vorn geschlossen, nichts sticht durch |
| 01.01. 02:10 | 3ZZA, 3ZZB | `7bbe22b` | `gates.sh` am Stück, CPU-Maschine | PASS | 629 von 629 Modultests, alle Strecken, Netz und Builds grün |
| 01.01. 01:55 | 3ZZA | Arbeitsstand | Prüfhalle WebGPU, sechs Ansichten alt gegen neu (`gond34.txt`, `wid34.txt`) | PASS | Rammbug geschlossen, Kolben stechen nicht durch |
| 01.01. 01:50 | 3ZZ | `a862b6e` | `gates.sh` am Stück, CPU-Maschine | PASS | 627 von 627 Modultests, alle Strecken, Netz und Builds grün |
| 01.01. 01:36 | 3ZZ | `a862b6e` | Webhost mit Grenze 25 MiB (`/root/bin/host57.mjs`), Rennen auf `boonta`, WebGPU, „Hoch“ | PASS | 34 Bausatz-Dateien im Bau, 26 geladen, Rennen gefahren, 28,4 Bilder/s, keine Meldung. Alter Bau am selben Host: Meldung aus Issue 57 |
| 31.12. 23:01 | 3ZQ bis 3ZY | `f281349`, `6205641` | `paar27.sh f281349 6205641 "neu alt" ultra`, `boonta`, WebGPU, 1280 × 720 | PASS | neu 45,44 ms, alt 43,21 ms je Bild, gleicher Zielpunkt, keine Meldungen. Je ein Lauf, Fremdlast 10,6 und 26,8. Der neue Stand enthält auch zwei Merges von Teil 2 |
| 31.12. 22:54 | 3ZY | `6205641` | Rundenfahrt `reef`, „Hoch“, WebGPU (`runde.mjs`) | PASS | keine Meldungen, aber 10,2 Bilder/s, längstes Bild 933 ms, 26 Pipelines während der Fahrt gebaut. Gemeldet an Agent 9E |
| 31.12. 22:51 | 3ZY | `6205641` | Rundenfahrt `boonta`, „Hoch“, WebGPU (`runde.mjs`) | PASS | keine Meldungen, 23,3 Bilder/s, 42,98 ms je Bild, keine Pipeline während der Fahrt |
| 31.12. 22:48 | 3ZY | `6205641` | `gates.sh` am Stück, CPU-Maschine | PASS | 625 von 625 Modultests, alle Strecken, Netz und Builds grün |
| 31.12. 22:38 | 3ZX | `ebcd17c` | Prüfhalle WebGPU auf „Ultra“: Bastion, GPT-01, Cyclone, Cicada und Nautil von oben, von der Seite und von unten | PASS | zwölf Ansichten, keine Schiene sticht durch |
| 31.12. 22:37 | 3ZW, 3ZX | `ebcd17c` | `gates.sh` am Stück, CPU-Maschine | PASS | 625 von 625 Modultests, alle Strecken, Netz und Builds grün |
| 31.12. 22:23 | 3ZW, 3ZX | Arbeitsstand | Audit aller 26 (`miss_p.sh`), Gruppen `Fernstufe`, `Gondel`, `Anbauten`, `Fahrer`, `Beschriftung`, `Bruchteil`, `Eigene Bauart`, `Schaden: every part`, `Anbauteile`, `Leitwerk`, `Schwebewerk` | PASS | 26 von 26 „ok“, Gabbro 91.964 und Widder 91.970 von 92.000 |
| 31.12. 22:18 | 3ZW | `e93241b` | `gates.sh` am Stück, CPU-Maschine | FAIL | nur `Fernstufe` (Cinder), die vier anderen Prüfungen grün |
| 31.12. 21:59 | 3ZW | Arbeitsstand | Audit der zwölf Racer (`miss_p.sh`), Gruppen `Anbauten`, `Anbauteile`, `Bruchteil`, `Zellen`, `Beschriftung`, `night lights`, `Schaden: every part`, `Einl`, `Eigene Bauart`, `Blender`, `nozzle`, `Schwebewerk`, `Leitwerk` | PASS | alle grün, `Beschriftung` erst nach dem Versetzen des Emblems am Starling. Gabbro 91.940, Widder 91.946 von 92.000 |
| 31.12. 21:24 | 3ZT bis 3ZV | `6f5b0d1` | Rundenfahrt `boonta`, „Niedrig“, WebGPU (`STUFE=low rundefahrt.sh boonta`) | PASS | 1255 Bilder, 58,3 Bilder/s, keine Meldungen |
| 31.12. 21:20 | 3ZT bis 3ZV | `6f5b0d1` | dieselbe Fahrt auf „Hoch“ | BLOCKED | nach 400 s kein Ergebnis, 15,2 von 16 GB der Karte fremd belegt |
| 31.12. 21:13 | 3ZT bis 3ZV | `6f5b0d1` | Rundenfahrt mit `runde.mjs`, GPU-Maschine | BLOCKED | kein Ergebnis: Das Skript liefert nur `index.html` aus, der Bau besteht aus vielen Dateien. Ersatz ist `rundefahrt.sh` (GPU-Maschine) |
| 31.12. 21:05 | 3ZV | `6f5b0d1` | `gates.sh` am Stück, CPU-Maschine | PASS | 624 von 624 Modultests, alle Strecken, Netz und Builds grün |
| 31.12. 20:50 | 3ZV | Arbeitsstand | Audit der vier Racer (`miss_p.sh`), Gruppen `Anbauten`, `Anbauteile`, `Bruchteil`, `Zellen`, `Beschriftung`, `night lights`, `Schaden: every part`, `Einl`, `Eigene Bauart` | PASS | alle grün, Gabbro auf „Hoch“ 91.940 von 92.000, auf „Ultra“ 599.674 von 600.000 |
| 31.12. 20:46 | 3ZU | `c870e66` | `gates.sh` am Stück, CPU-Maschine | PASS | 623 von 623 Modultests, alle Strecken, Netz und Builds grün |
| 31.12. 20:33 | 3ZU | `c870e66` | Rennen auf `boonta`, Aurora, Gabbro, Khepra, volle Luftbremse, WebGPU (`serie.sh`), Prüfhalle WebGPU und WebGL2 | PASS | sechs Rennbilder und zwölf Ansichten, 0 Meldungen |
| 31.12. 20:24 | 3ZU | Arbeitsstand | Audit aller 26 (`miss_p.sh`), Gruppen `Schwebewerk`, `Leitwerk`, `Blender`, `Gondel`, `Zellen` | PASS | 26 von 26 „ok“, Gabbro auf „Hoch“ 91.940 von 92.000, Sextant auf „Ultra“ 505.392 von 520.000 |
| 31.12. 20:09 | 3ZT | `0dbb275` | `gates.sh` am Stück (vier Testprozesse, Zahl selbst gewählt), CPU-Maschine | PASS | 622 von 622 Modultests, alle Strecken, Netz (HTTP 200) und Builds grün |
| 31.12. 19:56 | 3ZQ bis 3ZS | `f281349`, `a1c336b` | `paar27.sh … ultra`, GPU-Maschine | BLOCKED | abgebrochen: 15,2 von 16 GB der Karte fremd belegt, der Lauf tauschte nur noch Speicher |
| 31.12. 16:41 | 3ZR, 3ZS | `a1c336b` | `gates.sh` am Stück mit `PARTS=5` (`pflicht25.sh`), CPU-Maschine | PASS | 622 von 622 Modultests, alle Strecken, Netz und Builds grün |
| 31.12. 16:28 | 3ZR, 3ZS | `5d4f466` | Rennen auf `boonta`, Starling, Kestrel, Nautil, volle Luftbremse, WebGPU (`serie.sh`) | PASS | sechs Bilder, 0 Meldungen, vor der letzten Korrektur |
| 31.12. 16:28 | 3ZR, 3ZS | Arbeitsstand | alle 13 neuen Teile nach den Regeln des Tests `Blender`, Audit aller 26, sechs Testgruppen | PASS | erste Fassung FAIL: Gabbro 114 Dreiecke über der Grenze, seine Streben jetzt einfacher |
| 31.12. 16:20 | 3ZR, 3ZS | `5d4f466` | `gates.sh` am Stück mit `PARTS=5` (`pflicht25.sh`), CPU-Maschine | FAIL | nur `Blender: every part unpacks …` (`hub_glied`: keine abgenutzte Kante) |
| 31.12. 16:07 | 3ZR | `a3e0974` | `gates.sh` am Stück mit `PARTS=5` (`pflicht25.sh`), CPU-Maschine | FAIL | kein Test im Protokoll genannt, sehr wahrscheinlich derselbe wie bei `5d4f466`. Strecken, Netz und Builds grün |
| 31.12. 16:05 | 3ZS | Arbeitsstand | acht Testgruppen, Audit von drei Racern, Bilder auf WebGPU, zwei auf WebGL2, Schaden und Gegner | PASS | Hüllen unverändert, keine Meldung |
| 31.12. 15:54 | 3ZR | Arbeitsstand | 16 Testgruppen und zwei neue Tests (`schnell.sh`), Audit aller 26 (`miss_p.sh`) | PASS | 26 von 26 in den Grenzen. Erste Fassung FAIL: Aurora, Gabbro, Widder über 600.000 Dreiecken |
| 31.12. 15:52 | 3ZR | Arbeitsstand | alle 26 Gondeln von unten, zwölf von hinten, Schaden, Gegner, „Hoch“ auf WebGPU, zwei auf WebGL2 | PASS | keine Meldung |
| 31.12. 15:44 | 3ZQ | `71d9937` | `gates.sh` am Stück mit `PARTS=5` (`pflicht25.sh`), CPU-Maschine | PASS | 620 von 620 Modultests, alle Strecken, Netz und Builds grün |
| 31.12. 15:32 | 3ZQ | Arbeitsstand | alle zwölf umgebauten Racer, ein Gegner, ein Treffer auf WebGPU, zwei Racer auf WebGL2 | PASS | keine Meldung |
| 31.12. 15:31 | 3ZQ | Arbeitsstand | `Lack`, `Zellen`, `Kratzer`, `Bruchteile`, `Schaden`, `Klappen`, `Gondel`, `Karosserie` (`schnell.sh`) | PASS | erste Fassung FAIL: Grenze des neuen Tests war enger als die Shaderkurve (`kestrel_schulter1`) |
| 31.12. 15:21 | Bildrate | `f281349` | `paar27.sh 620f642 f281349 "neu alt neu alt" ultra` | SKIP | vier Läufe ohne Meldung, wegen Fremdlast nicht belastbar |
| 31.12. 14:54 | 3ZP | `f281349` | `gates.sh` am Stück mit `PARTS=5` (`pflicht25.sh`), CPU-Maschine | PASS | 619 von 619 Modultests, alle Strecken, Netz, Typen, Audit und Builds grün |
| 31.12. 14:41 | 3ZP | Arbeitsstand | alle 26 Racer mit drei Klappenvarianten im Bild (WebGPU), vier davon auf WebGL2 | PASS | keine Meldung |
| 31.12. 14:33 | 3ZP | Arbeitsstand | Hangar im gebauten Spiel, sechs Änderungen ohne „Werk“ (`hangar30.mjs`) | PASS | neu 0 von 6 hängen geblieben, `ec6f836` 6 von 6, keine Meldung |
| 31.12. 14:20 | 3ZO | `a6781df` | `gates.sh` am Stück mit `PARTS=5` (`pflicht25.sh`), CPU-Maschine | PASS | 617 von 617 Modultests, alle Strecken, Netz, Typen, Audit und Builds grün, 12 min |
| 31.12. 14:06 | 3ZO | Arbeitsstand | Widder, Ironclad, Gabbro in vier Ansichten, alt gegen neu, WebGPU und WebGL2 (`bogen.sh`) | PASS | 12 Bilder, keine Meldung, beide Schnittstellen gleich |
| 31.12. 14:03 | 3ZO | Arbeitsstand | Audit `miss_p.sh brute teemo odo elana`, 18 Testgruppen (`schnell.sh`) | PASS | zuerst FAIL: Dreiecke an drei Racern, dann `Zellen` (21 Splitter am Widder), beides behoben |
| 31.12. 13:43 | 3ZO | `ec6f836` | Gegenprobe: neuer Test `Einlässe:` am alten Layout | PASS | schlägt am Ironclad an (0,58 m neben der Achse) |
| 31.12. 13:46 | 3ZM, 3ZN | `ec6f836` | Bildrate gegen `620f642`, `paar26.sh "neu alt neu alt" high`, GPU-Maschine | PASS | 38,2 und 44,3 ms gegen 46,5 und 46,5 ms, gleicher Zielpunkt, keine Meldung |
| 31.12. 13:31 | 3ZM, 3ZN | `ec6f836` | Bildrate auf „Ultra“ (`paar27.sh`) | BLOCKED | Grafikspeicher voll (16.349 von 16.368 MB, davon 14.217 fremd), Abbruch nach 400 s |
| 31.12. 07:57 | 3ZL, 3ZM, 3ZN | `ec6f836` | `gates.sh` am Stück mit `PARTS=5` (`pflicht25.sh`), CPU-Maschine | PASS | 616 von 616 Modultests, alle Strecken, Netz (parallel und einzeln), Typen, Audit und Builds grün, 11 min |
| 31.12. 07:50 | 3ZN | `ec6f836` | Rennen auf `boonta` mit voller Luftbremse, Gabbro und Kestrel (`serie.sh`), GPU-Maschine | PASS | 4 Bilder, 0 Meldungen |
| 31.12. 07:45 | 3ZN | `ec6f836` | Block A auf WebGL2 gegen WebGPU (`bogen.sh`, `m4w.txt`), GPU-Maschine | PASS | 12 Bilder, keine Meldung, beide Schnittstellen gleich |
| 31.12. 07:43 | 3ZM, 3ZN | `2368a1a` | `gates.sh` am Stück mit `PARTS=5` (`pflicht25.sh`), CPU-Maschine | FAIL | nur `Anbauteile: on the bodywork they go with the sheet below them` (Helix: 0 von 56 Teilen auf einem Blech). Audit, Strecken, Netz und Builds grün |
| 31.12. 07:33 | 3ZM, 3ZN | Arbeitsstand | Audit der acht Racer (`miss_p.sh`), Tests `Zellen`, `Karosserie`, `Bruchteile`, `Eigene Bauart`, `Beschriftung`, `Schaden`, `night lights`, `Blender` | PASS | alle grün, Kollisionshüllen unverändert |
| 31.12. 07:21 | 3ZN | Arbeitsstand | Block A alt, neu, nackt und nach Absturz (`bogen.sh`), WebGPU, GPU-Maschine | PASS | 16 Bilder, keine Meldung. WebGL2 für Block A noch offen |
| 31.12. 07:08 | 3ZM | `951c43f` | `gates.sh` am Stück mit `PARTS=5` (`pflicht25.sh`), CPU-Maschine | FAIL | `Zellen: every surface is wound the way its normals point` (Kestrel, ein Dreieck von 214) und ein zweiter, den die Kurzausgabe nicht nannte. Nach dem Lauf von `2368a1a` war das `Anbauteile`. Strecken, Netz und Builds grün |
| 31.12. 06:52 | 3ZM | Arbeitsstand | Tests `Karosserie`, `Beschriftung`, `night lights`, `Schaden: every part`, `nozzle`, `Eigene Bauart`, `Blender`, `Abgasstrahl`, `Einl`, `flap`, `drive`, Audit der vier Racer (`miss_p.sh`) | PASS | alle grün, Hüllen unverändert, Widder 538.120 Dreiecke auf Ultra |
| 31.12. 06:51 | 3ZM | Arbeitsstand | Vier Racer mit Blechen, nackt, Treffer, Absturz (`bogen.sh`), WebGPU und WebGL2, GPU-Maschine | PASS | 24 Bilder, keine Meldung, beide Schnittstellen gleich |
| 31.12. 06:39 | 3ZL | `620f642` | `gates.sh` am Stück mit `PARTS=5` (`pflicht25.sh`), CPU-Maschine | FAIL, dann PASS | 616 von 616 Modultests, Strecken, Typen, Audit und Builds grün. `net` lief im Parallellauf in die Grenze von 90 s, einzeln direkt danach in 4 s grün |
| 31.12. 06:11 | 3ZJ, 3ZK | `f4e2af2` gegen `94043d3` | Ganze Fahrt, „Ultra“, Web-Bau, `paar27.sh` (GPU-Maschine) | PASS | neu 44,5 und 44,5 ms, alt 45,1 ms je Bild, gleicher Zielpunkt 1762,7 / -20,5 / 1547,1, keine Meldung. Der letzte alte Lauf war beim Eintragen noch offen |
| 31.12. 05:59 | 3ZJ, 3ZK | `f4e2af2` | `parallel.mjs` mit voller Ausgabe (`par28.sh`, CPU: Teil 1 bis 4, Strecken, Netz, Typen, Audit) und Teil 5 bis 8 (`teil28.sh`, GPU-Maschine) | PASS | 308 + 306 = 614 von 614 Modultests, keine FAIL-Zeile, alle Strecken, Netz |
| 31.12. 05:45 | 3ZJ, 3ZK | `f4e2af2` | `gates.sh` ohne Einzeldatei-Build (`pflicht25.sh`), CPU-Maschine | FAIL | kein Test genannt, ein Testprozess unvollständig. Beide Builds, Netz und Strecken grün. Vermutlich Speicher: im Wiederholungslauf 2,2 GB je Prozess, 339 MB frei |
| 31.12. 05:30 | 3ZK | `f4e2af2` | Web-Bau im Hangar, Teile getauscht (`hangar25.mjs`, GPU-Maschine) | PASS | Triebwerke laden nach, 0 Meldungen |
| 31.12. 05:21 | 3ZJ, 3ZK | `c3c7652` | `gates.sh` ohne Einzeldatei-Build (`pflicht25.sh`), CPU-Maschine | FAIL | nur `pod contact: one event per contact`: Die Pods der Testvorlage hatten kein `yaw`, `touchPoint` rechnete NaN. Strecken, Netz und Builds grün |
| 31.12. 05:07 | 3ZJ | `c3c7652` | Gondel an der Bande und Pod gegen Pod im echten Rennen, `boonta`, Aurora (neu `/root/bin/gondel.sh`, GPU-Maschine) | PASS | Bande 5,0 m/s: 100/100, ein Streifen an der Gondel. Rammen 7,2 m/s: ein Streifen am Triebwerk, Gegner verliert Lack |
| 31.12. 05:04 | 3ZJ | `c3c7652` | Bildproben Gondel (sechs Racer) und Triebwerk (sechs Racer), WebGPU, dazu WebGL2 und Gegner (GPU-Maschine) | PASS | 26 Bilder, keine Meldung |
| 31.12. 05:00 | 3ZJ | `c3c7652` | Tests `Karosserie`, Gegenprobe mit altem Kontaktpunkt rot | PASS | 9 Prüfungen, 3 davon neu |
| 31.12. 04:50 | 3ZK | `79d8024` | `npm run build` auf einem Rechner mit 1.982 MB | PASS | 25 s, 230 Dateien |
| 31.12. 04:51 | 3ZJ | `94043d3` | `gates.sh` ohne Einzeldatei-Build (`pflicht25.sh`), CPU-Maschine | PASS | alle vier, 607 Modultests, alle Strecken, Netz, 619 s |
| 31.12. 03:26 | 3ZJ | `94043d3` | `node tools/ci/net.mjs` dreimal einzeln, CPU-Maschine | PASS | 3 von 3 bestanden |
| 31.12. 03:23 | 3ZJ | `94043d3` | `gates.sh` ohne Einzeldatei-Build (`pflicht25.sh`), CPU-Maschine | FAIL | nur `net: timed out after 90 s` im parallelen Lauf. 607 Modultests, alle Strecken, Builds grün, `check:net` im selben Lauf einzeln grün |
| 31.12. 03:12 | 3ZJ | `94043d3` | Stil-Teile vor und nach einem harten Treffer, Spieler und Gegner, WebGPU und WebGL2 (GPU-Maschine) | PASS | 6 Bilder, kein schwebendes Teil, keine Meldung |
| 31.12. 03:07 | 3ZJ | `94043d3` | Tests `Anbauteile: on the bodywork`, `they stand`, `a lost` | PASS | 3 Prüfungen, 1 davon neu |
| 31.12. 03:11 | 3ZJ | `f39aeec` | `gates.sh` ohne Einzeldatei-Build (`pflicht25.sh`), CPU-Maschine | PASS | alle vier, 606 Modultests, alle Strecken, Netz, 629 s |
| 31.12. 02:58 | 3ZJ | `f39aeec` | Streifer und Hitzetod im echten Rennen, `boonta`, Starling (neu `/root/bin/streif.sh`, GPU-Maschine) | PASS | Bande 5,1 m/s: 100/100, 1 Streifen, 0 Rußflecken. Knall: 34 von 34 Teilen ab, 71 Stücke, danach 0 fehlend |
| 31.12. 02:54 | 3ZJ | `f39aeec` | Bildproben Kratzer an allen vier Racern (WebGPU und WebGL2), Gegner, Klappenflug (GPU-Maschine) | PASS | 21 Bilder, keine Meldung |
| 31.12. 02:56 | 3ZJ | `f39aeec` | Tests `Karosserie` | PASS | 6 Prüfungen, 3 davon neu |
| 31.12. 02:45 | 3ZJ | `d5126dc` | `gates.sh` ohne Einzeldatei-Build (`pflicht25.sh`), CPU-Maschine | PASS | alle vier, 603 Modultests, alle Strecken, Netz, 645 s |
| 31.12. 02:32 | 3ZJ | `d5126dc` | 13 Testgruppen: Düsen, Klappen, Strahl, Anbauteile, Schaden, Bauart, Lichter, Karosserie (`schnell.sh`) | PASS | 84 Prüfungen |
| 31.12. 02:29 | 3ZJ | `d5126dc` | Bildproben Boreas und Cicada von hinten, kalt und mit vollem Schub (GPU-Maschine, WebGPU) | PASS | Strahl beginnt an der Lippe, keine Meldung |
| 31.12. 00:07 | 3ZJ | `bdf555a` | `gates.sh` ohne Einzeldatei-Build (Issue 42), CPU-Maschine | FAIL | nur `Düsen: no two racers wear the same one`: Cinder und Cicada (0,14), dahinter Cinder und Boreas (0,31). Strecken und Netz grün |
| 30.12. 23:57 | 3ZJ | `bb8952b` | Boreas und Starling im Rennen, `boonta`, volle Luftbremse (`serie.sh`, GPU-Maschine) | PASS | vier Bilder, keine Meldung |
| 30.12. 23:51 | 3ZJ | `bb8952b` | Bildproben WebGPU und WebGL2, mit und ohne Karosserie, Klappen, Treffer, Absturz (`bericht_b.sh`, GPU-Maschine) | PASS | 24 Bilder, 0 Meldungen, alle vier Wracks in Ordnung |
| 30.12. 23:52 | 3ZJ | `bb8952b` | `gates.sh` ohne Einzeldatei-Build, CPU-Maschine | FAIL | nur `refit` und `rival finish`: dem Stiletto fehlten die Stellzylinder der Düse, dazu Lüfterkästen unter 1,06 m. Strecken, Netz und Builds grün |
| 30.12. 22:49 | 3ZG | `51a0033` gegen `5caac55` | Ganze Fahrt, „Ultra“, zwei Paare, `paar26.sh` (wartet auf freie Karte) | PASS | neu 119,5 und 108,9 ms, alt 116,5 und 104,7 ms, gleicher Zielpunkt 1764,8 / -19,9 / 1556,9 |
| 30.12. 22:41 | 3ZI | `e9af458` | `gates.sh` ohne Einzeldatei-Build, CPU-Maschine | PASS | alle vier, 600 Modultests, alle Strecken, 676 s |
| 30.12. 04:06 | 3ZG | `51a0033` | `wer26.js` wiederholt, „Ultra“ (GPU-Maschine) | PASS | Gegner: Nachbauen im Rennen 36,5 auf 0,5 ms, Zeichnen 71,7 auf 28,8 ms je Messschritt |
| 30.12. 04:20 | 3ZG | `51a0033` | Ganze Fahrt gegen `5caac55`, „Ultra“, Web-Build, zwei Paare (`reihe25.sh`, `paar25.sh`) | FAIL | neu 152,9 und 170,0 ms je Bild, alt 112,4 und nicht fertig, gleicher Zielpunkt. Zeichnen auf dem Prozessor fast gleich, Karte neu 151 und 164, alt 110 ms |
| 30.12. 03:55 | 3ZF, 3ZH, 3ZG | `51a0033` | `gates.sh` ohne Einzeldatei-Build (Issue 42), CPU-Maschine | PASS | alle vier, 598 Modultests, alle Strecken, 458 s |
| 30.12. 03:44 | 3ZH | `51a0033` | Hangar im Web-Build durchgeklickt (`hangar25.mjs`, GPU-Maschine) | PASS | acht Steckplätze, Aurora neun; Auswahl gespeichert, „Alles Werk“ setzt zurück, keine Meldung |
| 30.12. 03:36 | 3ZF | `4457f0a` | Modultest „Einlässe“ | FAIL | Haltering und vier Arme standen noch im Maul der Helix, `gates.sh` abgebrochen |
| 30.12. 03:27 | 3ZG | `26b6e2b` | Zeit je Zeichenobjekt und Durchgang, „Ultra“ (`wer26.js`, `wer27.js`, GPU-Maschine) | MESSWERT | je Bild rund 2.500 Zeichenaufrufe Landschaft, 370 Gegner, 170 Spieler, 6.100 `writeBuffer`; dazu rund 120 Instanzmatrizen mit 6,5 MB (Landschaft) |
| 30.12. 03:10 | 3ZF | `26b6e2b` | `gates.sh` ohne Einzeldatei-Build | FAIL | nur `refit: … large detachable cowls` (Gabbro) |
| 30.12. 03:01 | 3ZG | `5caac55` | Prozessorprofil, 14 s `boonta`, „Ultra“ 2880 x 1620, sieben Gegner (`prof7e.mjs`, GPU-Maschine) | MESSWERT | 5,0 Bilder/s, Zeichnen auf dem Prozessor 105 ms, Karte 196 ms (Vorpass 62, Hauptbild 103) |
| 30.12. 01:26 | 3ZC Block A, 3ZE | `5caac55` | Bildrate gegen `e536f91`, Cinder, „Hoch“, 20 s `boonta`, `reihe24.sh` (GPU-Maschine), Last 8 bis 18 | UNKLAR | neu 99,2 und 75,4 ms, alt 89,6 und 72,9 ms je Bild, gleicher Zielpunkt (1927,5 / 1654,7). Zeichnen auf dem Prozessor neu 70,9 und 67,6, alt 69,4 und 63,8 ms. Derselbe Stand schwankt um 17 bis 24 ms |
| 30.12. 01:06 | 3ZC Block A, 3ZE | `5caac55` | `gates.sh` (CPU-Maschine) | PASS | alle fünf, 593 Modultests, Einzeldatei-Build 20 s |
| 30.12. 00:48 | 3ZC Block A | `e4b213d` | Bildproben WebGPU und WebGL2, Ruhe, Bremse, Lenkung (`bericht_a.sh`, GPU-Maschine) | PASS | gleiche Bilder auf beiden Schnittstellen, 0 Meldungen |
| 30.12. 00:47 | 3ZC Block A, 3ZE | `e4b213d` | `gates.sh` (CPU-Maschine) | PASS | alle fünf, 593 Modultests, Einzeldatei-Build 21 s |
| 29.12. 23:46 | 3ZC Block A, 3ZE | `ecfc03b` | `gates.sh` (CPU-Maschine) | FAIL | drei Modultests: `Beschriftung` (Schilder 25 bis 43 mm vor dem Blech), `night lights` (Aurora, dahinter verdeckt der Gabbro), `Schaden: every part tears …` („brute 923 ms“). Strecken, Netz und alle Builds grün |
| 29.12. 23:32 | 3ZC Block A, 3ZE | `7b8e256` | `gates.sh` (CPU-Maschine) | FAIL | nur `nozzle: bespoke nozzles cover 21 styles`: Es sind noch 20 Bauarten verbaut, `fighter`, `scarf` und `cluster` trägt niemand mehr. Alle anderen Tests, Audit und Strecken grün |
| 29.12. 19:49 | 3ZC, 4. Entwurf | `e1e84e8` | `gates.sh` (CPU-Maschine) | PASS | alle fünf, 589 Modultests, Einzeldatei-Build 23 s |
| 29.12. 21:11 | 3ZC, 5. Entwurf | `e536f91` | `gates.sh` (CPU-Maschine) | PASS | alle fünf, 593 Modultests, 26 Racer im Audit |
| 29.12. 21:00 | 3ZC, 5. Entwurf | `cf2c32a` | `gates.sh` (CPU-Maschine) | FAIL | nur das Pod-Audit: Vergleichswerte des Kestrel veraltet (74.882 statt 74.018 Dreiecke auf „Hoch“), die neue Messdatei war beim Abgleich überschrieben worden. 593 Modultests, Strecken, Netz und alle Builds grün |
| 29.12. 20:46 | 3ZC, 5. Entwurf | `80a025f` | `gates.sh` (CPU-Maschine) | FAIL | nur `Klappen: nothing of the racer stands in the way …`: Schilde des Widders bei vollem Tuning 6 statt 10 cm vor der Pod-Mitte. Strecken, Netz und alle Builds grün |
| 29.12. 20:39 | 3ZC, 5. Entwurf | `80a025f` | `npm run build` in der Sandbox mit 2 GB | PASS | 25 s, 68,4 MB |
| 29.12. 21:11 | 3ZC, 5. Entwurf | `e536f91` | Bildrate alt (`b769ab5`) gegen neu, Helix, „Hoch“, `reihe22.sh` (GPU-Maschine) | BLOCKED | zwei Anläufe, kein Ergebnis im Zeitlimit (170 s) bei Last 14 bis 24 durch andere Maschinen. Zeichenaufrufe laut Audit unverändert 55 bis 60 |
| 29.12. 20:35 | 3ZC, 5. Entwurf | `80a025f` | Audit und Testgruppen `Eigene Bauart`, `Zellen`, `Anbauteile`, `Abgasstrahl`, `Blender:`, `Schaden`, `night lights` | PASS | die vier Racer „ok“, zwei neue Tests |
| 29.12. 20:35 | 3ZC, 5. Entwurf | `80a025f` | Bildproben WebGPU und WebGL2, „Hoch“, „Ultra“, „Extrem“, Gegner | PASS | gleiche Bilder auf beiden Schnittstellen |
| 29.12. 20:00 | 3ZD | `b769ab5` | `gates.sh` (CPU-Maschine) | PASS | alle fünf, 591 Modultests, Einzeldatei-Build 19 s |
| 29.12. 17:25 | 3ZC, 4. Entwurf | `fb31cb0` | `gates.sh` (CPU-Maschine) | FAIL | Modultest `nozzle: bespoke nozzles …`: „odo: overdrive petal inverted (0.014)“. Strecken, Netz und alle Builds grün |
| 29.12. 17:47 | 3ZC, 4. Entwurf | `f59203f` | `gates.sh` (CPU-Maschine), Lauf 1 | FAIL | nur `Schaden: every part tears …`: „too slow to load: brute 1018 ms“ bei Last 18 bis 20. Der Gabbro ist unverändert, einzeln besteht der Test zweimal |
| 29.12. 18:05 | 3ZC, 4. Entwurf | `f59203f` | `gates.sh` (CPU-Maschine), Lauf 2, ganz wiederholt | PASS | alle fünf, 589 Modultests, 425 s |
| 29.12. 18:18 | 3ZC, 4. Entwurf | `f59203f` | `reihe17.sh 21`: Nautil als Spieler, „Hoch“, 20 s `boonta`, gegen `2cf4d65` | PASS | neu 44,33 und 43,79 ms, alt 45,08 und 44,41 ms je Bild, Zielpunkt gleich (2186,9 / 1633,0) |
| 29.12. 18:11 | 3ZC, 4. Entwurf | `f59203f` | `serie.sh`: alle vier im Rennen auf `boonta`, volle Luftbremse, WebGPU | PASS | 8 Bilder, 0 Meldungen |
| 29.12. 18:06 | 3ZC, 4. Entwurf | `f59203f` | `crashprobe.sh` für die vier Racer aus drei Richtungen, WebGPU | PASS | 12 von 12, 0 Fehler |
| 29.12. 18:19 | 3ZC, Werksbilder | `63e8cef` | `gates.sh` (CPU-Maschine) | FAIL | nur `npm run build`: „Reached heap limit“, 13 KB größere Werksbilder reichten. 589 Modultests, Strecken, Netz und Web-Build grün |
| 29.12. 18:31 | 3ZC, Werksbilder | `dc7a411` | `gates.sh` (CPU-Maschine) | FAIL | nur `Schaden: every part tears …`: „too slow to load: brute 911 ms“ bei Last 17, einzeln direkt danach bestanden. 588 weitere Modultests, Strecken, Netz und alle Builds grün. **Volle Wiederholung steht aus** |
| 29.12. 18:31 | 3ZC, Werksbilder | Arbeitsstand | `npm run build` in der Arbeits-Sandbox (Node 20, 2 GB) | PASS | 29,4 MB, Exit 0 |
| 29.12. 17:47 | 3ZC, 4. Entwurf | Arbeitsstand | 72 gezielte Tests (`nozzle`, `Eigene Bauart`, `Strahl der Gegner`, `Schleier`, `Düsen`, `Zellen`, `Blender`, `flap`, `drive`), Build unter Node 20 | PASS | 29,5 MB, Exit 0 |
| 29.12. 17:25 | 3ZC, 4. Entwurf | Arbeitsstand | `npm run build` in der Arbeits-Sandbox (Node 20, 2 GB) | PASS | 29,5 MB, 32 s, Exit 0 |
| 29.12. 17:25 | 3ZC, 4. Entwurf | Arbeitsstand | Audit aller 26 Racer (`audit6.sh`) | PASS | 26 von 26. Davor FAIL: Nautil 70.392 und Helix 70.494 Dreiecke auf „Hoch“ (Grenze 70.000), jetzt 69.384 und 68.982 |
| 29.12. 17:25 | 3ZC, 4. Entwurf | Arbeitsstand | Tests `Eigene Bauart`, `Düsen`, `Strahl der Gegner`, `Schleier`, `Zellen`, `Schaden`, `Crash`, `Blender` | PASS | davor FAIL `Strahl der Gegner`: Der Test kannte nur eine Flamme je Triebwerk |
| 29.12. 17:25 | 3ZC, 4. Entwurf | Arbeitsstand | WebGPU „Ultra“ und „Hoch“, WebGL2, Gegner nah und fern, Klappenbewegung | PASS | keine Meldung |
| 29.12. 14:52 | 3ZC, Nachtrag | `2cf4d65` | `gates.sh` (CPU-Maschine) | SKIP | in dieser Sitzung nicht nachgeholt, vom vierten Entwurf abgelöst |
| 29.12. 14:50 | 3ZC, Nachtrag | Arbeitsstand | Audit aller 26 Racer, Tests `Eigene`, `Schleier`, `Zellen`, `Gegner`, Bilder auf „Hoch“ und als Gegner | PASS | 26 von 26, 38 Tests |
| 29.12. 14:31 | 3ZC, 3. Entwurf | `4f7606f` | `gates.sh` (CPU-Maschine) | PASS | alle fünf, 587 Modultests, 379 s |
| 29.12. 14:26 | 3ZC, 3. Entwurf | `4f7606f` | `npm run build` in der Arbeits-Sandbox (Node 20, 2 GB) | PASS | 29,4 MB, 29 s |
| 29.12. 14:23 | 3ZC, 3. Entwurf | `df90924` | `reihe17.sh 21`: Nautil als Spieler, „Hoch“, 20 s `boonta`, gegen `c10a828` | PASS | neu 44,89 und 44,30 ms, alt 44,62 und 46,05 ms je Bild, Zielpunkt gleich (2186,9 / 1633,0) |
| 29.12. 14:16 | 3ZC, 3. Entwurf | `df90924` | `serie.sh`: alle vier im Rennen auf `boonta`, volle Luftbremse, WebGPU | PASS | 8 Bilder, 0 Meldungen |
| 29.12. 14:11 | 3ZC, 3. Entwurf | `df90924` | `crashprobe.sh` für die vier Racer aus drei Richtungen, WebGPU | PASS | 12 von 12, 0 Fehler |
| 29.12. 14:00 | 3ZC, 3. Entwurf | Arbeitsstand | alle vier auf WebGL2 | PASS | wie WebGPU |
| 29.12. 14:12 | 3ZC, 3. Entwurf | Arbeitsstand | Audit aller 26 Racer (`audit6.sh`) | PASS | 26 von 26 |
| 29.12. 14:09 | 3ZC, 3. Entwurf | `a436169` | `gates.sh` (CPU-Maschine) | FAIL | nur `pods-baseline.json`: Werte von vor dem Umzug der Leitschaufeln, für die vier Racer. 587 Modultests, Strecken, Netz und beide Builds grün |
| 29.12. 14:01 | 3ZC, 3. Entwurf | Arbeitsstand | `npm run build` in der Arbeits-Sandbox (Node 20, 2 GB) | PASS | 29,4 MB. Davor Abbruch mit 1,88 MB Teilen |
| 29.12. 14:01 | 3ZC, 3. Entwurf | Arbeitsstand | Audit der vier Racer | PASS | 4 von 4, „Hoch“ 55.426 bis 68.374 Dreiecke |
| 29.12. 06:37 | 3ZC, Abschluss | `c10a828` | `gates.sh` (CPU-Maschine) | PASS | alle fünf, 583 Modultests, 396 s |
| 29.12. 06:30 | 3ZC, Abschluss | Arbeitsstand | `npm run build` in der Arbeits-Sandbox (Node 20, 2 GB), zweimal | PASS | 2 von 2, 29,3 MB |
| 29.12. 06:28 | 3ZC, 2. Entwurf | `f0629b1` | `reihe17.sh 21`: Nautil als Spieler, „Hoch“, 20 s `boonta`, gegen `8a2ef77` | PASS | neu 43,21 und 44,14 ms, alt 43,40 und 43,41 ms je Bild, Zielpunkt gleich (2186,9 / 1633,0) |
| 29.12. 06:22 | 3ZC, 2. Entwurf | Arbeitsstand | `serie.sh`: alle vier im Rennen auf `boonta`, volle Luftbremse, WebGPU | PASS | 8 Bilder, 0 Meldungen |
| 29.12. 06:17 | 3ZC, 2. Entwurf | Arbeitsstand | `crashprobe.sh` für die vier Racer aus drei Richtungen, WebGPU | PASS | 12 von 12, 0 Fehler |
| 29.12. 06:16 | 3ZC, 2. Entwurf | `f0629b1` | `gates.sh` (CPU-Maschine) | PASS | alle fünf, 583 Modultests, 391 s |
| 29.12. 06:08 | 3ZC, 2. Entwurf | Arbeitsstand | alle vier auf WebGL2 | PASS | wie WebGPU |
| 29.12. 06:12 | 3ZC, 2. Entwurf | Arbeitsstand | Audit der vier Racer, Tests `Eigene Bauart`, `Zellen`, `Blender`, `Beschriftung`, `servos`, `Binder`, `Leinen`, `Klappen`, `Düsen` | PASS | 4 von 4, 29 Tests |
| 29.12. 05:55 | 3ZC, 2. Entwurf | Arbeitsstand | `serie.sh`: alle vier im Rennen auf `boonta`, WebGPU | PASS | 8 Bilder, 0 Meldungen. Der erste Lauf des Widders scheiterte an einem belegten Port (5311), Wiederholung auf 5347 |
| 29.12. 04:55 | 3ZC | `8da78d1` | `npm run build` in der Arbeits-Sandbox (Node 20, 2 GB), zweimal | PASS | 2 von 2 nach stärker komprimierten Werksbildern. `gates.sh` lief für diesen Stand nicht, geändert sind nur Bilder und diese Datei |
| 29.12. 04:53 | 3ZC | `4c99456` | `npm run build` in der Arbeits-Sandbox (Node 20, 2 GB) | FAIL | Speichergrenze. Mit derselben Größe (30,3 MB) lief er um 04:35 noch: Der Stand lag genau auf der Kante |
| 29.12. 04:52 | 3ZC | `8a2ef77` | `reihe17.sh 14`: Kestrel als Spieler, „Hoch“, 20 s `boonta`, gegen `d3b8da9` | PASS | neu 45,47 und 45,61 ms je Bild, alt 44,87 ms. Zielpunkte: alt 2208,6 / 1629,4 · neu 2029,7 / 1633,0 · neu 2029,7 / 1633,0 |
| 29.12. 04:46 | 3ZC | `8a2ef77` | `crashprobe.sh` für die vier Racer aus drei Richtungen, WebGPU | PASS | 12 von 12, 0 Fehler |
| 29.12. 04:44 | 3ZC | `8a2ef77` | `gates.sh` (CPU-Maschine) | PASS | alle fünf, 581 Modultests, 440 s, auch der Netztest im Parallelbetrieb |
| 29.12. 04:35 | 3ZC | Arbeitsstand | `npm run build` in der Arbeits-Sandbox (Node 20, 2 GB) | PASS | 30,3 MB, 27 s |
| 29.12. 04:31 | 3ZC | `d189677` | `npm run build` in der Arbeits-Sandbox (Node 20, 2 GB) | FAIL | Speichergrenze, Pflichtprüfung auf der CPU-Maschine deshalb abgebrochen |
| 29.12. 04:33 | 3ZC | Arbeitsstand | Einzeldatei-Build mit 1.100 MB (Node 22), Audit der vier Racer, Tests `Eigene Bauart`, `Blender`, `Beschriftung`, `Klappen`, `servos` | PASS | 30,9 MB, 4 von 4 |
| 29.12. 04:20 | 3ZC | `c78efa5` | `gates.sh` (CPU-Maschine) | FAIL | `npm run build`: Speichergrenze erreicht. 581 Modultests, Audit, Strecken und Web-Build grün. Netztest im Parallelbetrieb am Zeitlimit, einzeln bestanden (3 s) |
| 29.12. 04:08 | 3ZC | Arbeitsstand | Audit der vier Racer, Tests `Eigene Bauart`, `Blender`, `Beschriftung`, `Klappen`, `servos`, `refit`, Bilder auf WebGPU und WebGL2 | PASS | 4 von 4, 0 Meldungen |
| 29.12. 03:59 | 3ZC | Arbeitsstand | `serie.sh`: alle vier im Rennen auf `boonta`, volle Luftbremse, WebGPU | PASS | 8 Bilder, 0 Meldungen |
| 29.12. 02:01 | 3ZB | `d3b8da9` | `reihe17.sh 25`: Cinder als Spieler, „Hoch“, 20 s `boonta`, alt neu neu alt | PASS | 42,40 und 42,29 ms gegen 42,66 und 42,69 ms, keine Meldungen, Zielpunkt 12 m verschieden |
| 29.12. 01:35 | 3ZB | `d3b8da9` | `crashprobe.sh` und `fern26.sh` für den Cinder | PASS | 3 von 3 Abstürzen in Ordnung, Fernstufe stimmt |
| 29.12. 01:33 | 3ZB | `d3b8da9` | `gates.sh` (CPU-Maschine) | PASS | alle fünf, 576 Modultests, 392 s |
| 29.12. 01:24 | 3ZB | Arbeitsstand | Cinder im Rennen auf `boonta` (WebGPU), Buchten auf WebGPU und WebGL2, Audit, Tests `Blender`, `forge:`, `Klappen`, `Zellen` | PASS | 0 Meldungen, 49 / 51 / 51 Meshes, Hülle 0,00 m |
| 29.12. 01:18 | 3ZB Heck | `1eecb75` | `gates.sh` (CPU-Maschine) | FAIL | 575 Modultests, einer rot: Ladezeit des Gabbro 1.320 ms bei Last 39. Alles andere grün, 410 s |
| 29.12. 01:09 | 3ZB | Arbeitsstand | Audit Cinder, Tests `Blender`, `forge:`, `Schaden`, Bild auf WebGPU und WebGL2, Schaden bei 15 % | PASS | Hülle 0,00 m, 51 Meshes, 501.178 Dreiecke mit Teilen |
| 29.12. 00:50 | 3ZA Werksbilder | `318553b` | `gates.sh` (CPU-Maschine) | PASS | alle fünf, 573 Modultests, 404 s, auch der Netztest im Parallelbetrieb |
| 29.12. 00:03 | 3ZA Werksbilder | `40b0172` | `gates.sh` (CPU-Maschine) | FAIL | 573 Modultests, Audit, Typen und alle Bauläufe grün. Der Netztest lief im Parallelbetrieb in sein Zeitlimit (40 s), einzeln bestand er im selben Lauf in 3 s. Zweiter Fall nach `c3109ad` |
| 28.12. 23:51 | 3ZA | `4bffc58` | alle Binder auf WebGL2, Halo-9 im Rennen auf `boonta` (WebGPU) | PASS | 0 Meldungen |
| 28.12. 23:49 | 3ZA | `4bffc58` | `gates.sh` (CPU-Maschine) | PASS | alle fünf, 573 Modultests, 396 s |
| 28.12. 23:41 | 3ZA | Arbeitsstand | Audit aller 26 nach Neumessung, alle Binder im Bild (WebGPU) | PASS | 26 von 26 |
| 28.12. 23:39 | 3Y, 3Z | `ae6d3bb` | `reihe13.sh 6c678ef ae6d3bb`, 20 s `boonta`, gleicher Zielpunkt | PASS | 43,4 und 43,1 ms gegen 43,7 und 45,2 ms |
| 28.12. 23:32 | 3Y, 3Z | `ae6d3bb` | `crashprobe.sh`, alle 26 aus drei Richtungen | PASS | 78 von 78, 0 Fehler |
| 28.12. 23:30 | 3Y, 3Z | `ae6d3bb` | `gates.sh` (CPU-Maschine) | PASS | alle fünf, 572 Modultests, 384 s, auch der Netztest im Parallelbetrieb |
| 28.12. 23:21 | 3Z | Arbeitsstand | Audit aller 26 nach Neumessung | PASS | 26 von 26 |
| 28.12. 23:20 | 3Z | Arbeitsstand | alle 26 Leinen nah, WebGPU gegen WebGL2 | PASS | mittlere Abweichung 1,1 von 255 |
| 28.12. 23:11 | 3Y | `c3109ad` | `gates.sh` (CPU-Maschine) | FAIL | 571 Modultests, Audit, Typen und Bauläufe grün. Der Netztest lief im Parallelbetrieb in sein Zeitlimit (40 s), einzeln bestand er im selben Lauf in 3 s |
| 28.12. 22:57 | 3Y | Arbeitsstand | `serie.sh`: Gabbro, Starling, Vanta, Bastion im Rennen auf `boonta`, WebGPU | PASS | 8 Bilder, 0 Meldungen |
| 28.12. 22:52 | 3Y | Arbeitsstand | Audit aller 26, danach Quartett einzeln | PASS | 26 von 26. Erster Lauf: Quartett auf „Hoch“ 81.164 von 78.653, danach 78.444 |
| 28.12. 22:49 | 3Y | Arbeitsstand | alle 26 Düsen nah, WebGPU und WebGL2, dazu Boost, Hitze 0,85 und Gegner-Mittelstufe | PASS | Bericht |
| 28.12. 22:03 | 3X Nachtrag | `6c678ef` | `bash /root/gates_stand.sh stand` (CPU-Maschine) | PASS | alle fünf, 569 Modultests, 378 s |

## PROBLEMS/LIMITS

- **Erledigt (3ZY): `runde.mjs`** kennt seit `e42b102` Bauordner (Issue 55). Aufruf auf der GPU-Maschine: `/root/bin/runde33.sh high boonta reef`, Ergebnis `/root/runde33.txt`.
- **Netzprüfung im parallelen Teil von `gates.sh`:** lief bei `8390d73` einmal ins Limit von 90 s, allein braucht sie 3 bis 4 s. Passiert es wieder, Agent 9E melden (`tools/ci/parallel.mjs` gehört Teil 2).
- **Teilweise erledigt (3ZZD): `reef` auf „Hoch“ nur 10,2 Bilder/s** (Issue 56). Mit `472139d` hier 19,6 Bilder/s. Ein Bild steht weiter rund 1 s, 26 Pipelines entstehen während der Fahrt: Issue 56 mit der Messzeile wieder geöffnet.
- **Gabbro ohne Reserve:** 60 Dreiecke frei auf „Hoch“, 326 auf „Ultra“ mit Anbauteilen. Neue Teile dort nur im Tausch.
- **Erledigt (3ZK): `npm run build` brach bei 2 GB Arbeitsspeicher ab.** Lösung von Agent 9E, dazu eigene Datei für `triebwerk.json`. Falle: Importiert `cast.ts` wieder Daten, bricht der Bau mit „Der Worker benutzt jetzt einen Bausatz“ ab.
- **Bildrate auf `boonta` seit dem Merge von `489fcf8` niedriger:** 73 bis 99 ms je Bild statt rund 44 ms davor (`f59203f`, anderer Racer, andere Last). Der Stand vor Block A ist ebenso langsam, Block A ist nicht der Hauptgrund. Ursache nicht untersucht.
- **`reihe22.sh` bricht nach 200 s ab**, ein Lauf braucht 220 bis 240 s. Nach dem Bau `reihe24.sh` nehmen (Limit 430 s). Das war der Grund für „kein Ergebnis“ in Sitzung 22, nicht die Last.
- **Der Messlauf fährt immer den Aurora:** `bench.ts` setzt `PODS[0]`, egal was im Profil steht. `reihe13.sh` sagt über andere Racer deshalb nichts aus. Dafür gibt es `/root/bin/reihe17.sh <index>` (GPU-Maschine), es stellt den Racer nur in den Messkopien um.
- **Bildrate mit zehn Gegnern** (Aufteilung der Kosten siehe CURRENT STEP, die Gegner sind es nicht)**:** 19 bis 20 Bilder/s auf WebGPU und rund 14 auf WebGL2 (Radeon Pro VII, 1080p, „Hoch“). Zeichnen kostet dort 46 bis 68 ms auf dem Prozessor, die Karte braucht 42 bis 57 ms. Mit sieben Gegnern sind es rund 22 Bilder/s, vor und nach Sitzung 13 gleich.
- **`/tmp/sync.sh`-Falle (29.12.):** Wer geänderte Dateien gesammelt auf die CPU-Maschine legt, überschreibt dort frische Messdateien mit alten. Nach jedem `miss_p.sh` sofort beide zurückholen (Grund für das FAIL von `cf2c32a`).
- **Messdateien nie überschreiben:** `podHulls.json` und `pods-baseline.json` entstehen auf der CPU-Maschine. Beim `rsync` dorthin ausschließen und nach jeder Messung zuerst zurückholen, sonst gehen Werte verloren (Grund für das FAIL von `f256ae6`).
- **Vor der Pflichtprüfung auch `Beschriftung`, `night lights` und `Schaden: every part` fahren**, sobald ein Racer eine neue Bauart bekommt (Grund für das FAIL von `ecfc03b`). Ein Test bricht beim ersten Racer ab und verdeckt die folgenden.
- **Vor der Pflichtprüfung auch `Fernstufe` fahren**, sobald sich an den Triebwerken etwas ändert, das nicht lackiert ist (Grund für das FAIL von `e93241b`). Teile, die ein ferner Gegner nicht braucht, erst ab `b.q >= 2` bauen.
- **Vor der Pflichtprüfung die Gruppe `nozzle` fahren**, sobald ein Racer eine andere Düse bekommt: Der Test zählt die verbauten Bauarten (Grund für das FAIL von `7b8e256`).
- **Vor der Pflichtprüfung auch `pod contact` fahren**, sobald sich an Kontakten in `physics.ts` etwas ändert (Grund für das FAIL von `c3c7652`).
- **Pflichtprüfung braucht seit `5ef6ebd` mehr Speicher:** bis zu 2,2 GB je Testprozess (neue Bausätze), acht passen nicht in 16 GB. `pflicht25.sh` startet deshalb fünf. `gates.sh` nennt in diesem Fall keinen Test. Gemeldet an Agent 9E.
- **Vor der Pflichtprüfung auch `Zellen`, `Bruchteile` und `Anbauteile` fahren**, sobald Teile aus dem Rumpf in eigene Stücke wandern (Grund für das FAIL von `951c43f`): In einem kleinen Stück fällt ein einzelnes umgeklapptes Dreieck auf. Blechdicke immer über der doppelten Fase. `wind.ts` nennt den Ort.
- **Pflichtprüfung nie neben anderer Last:** Beide Maschinen teilen sich einen Rechner. Der Test `Schaden: every part tears along a seam` misst Ladezeiten und fällt sonst durch.
- **Falle `bankSpacing`:** `base()` in `podAssembly.ts` rückt alle Triebwerke bis zu 33 cm nach außen. `engineExtras` rücken automatisch mit, andere Angaben im Layout (`struts`, `valves`) nur, weil `base()` sie eigens verschiebt. Neue Felder dort eintragen.
- **Erledigt:** „Aussetzer seit 3L“ (167 statt 117 ms) war ein Vergleich verschiedener Rennen, siehe CURRENT STEP. Messwerte vor dem 27.12. 15:00 vergleichen Stände mit unterschiedlicher Geometrie nicht verlässlich.
- Tests, die Mengen zufälliger Partikel vergleichen, immer mit `withDice` (`unitPods.ts`) schreiben. Ohne feste Folge fällt die Pflichtprüfung grundlos durch. `random` nie beim Laden aus `Math` lösen, sonst greift die feste Folge nicht.
- Der Testfilter `ONLY=Wrack` trifft keinen Test. Wracks prüft `wrecks()` in `pods.html`.
- Grenzen im Audit (Racer mit eigener Bauart: 92.000 auf „Hoch“, 600.000 auf Ultra): Spieler 520.000 (Ultra) und 1,2 Mio. (Extrem), Gegner nah 150.000 und 250.000, Mitte 40.000. Am nächsten dran ist mit Anbauteilen `gabbro` (519.226), der Cinder steht nach 3ZB bei 514.374.
- Jedes Mesh mit einem geteilten Metall braucht `userData.glow` (0 kalt, 1 am Limit), sonst liest der Shader nichts.
- Der volle Pod-Audit braucht rund 75 s je Lauf auf der CPU-Sandbox und bricht lokal am Zeitlimit ab: dort im Hintergrund starten.
- Offen, nur in der Prüfhalle gesehen: ein heller senkrechter Strich vor „LINKS“, „RECHTS“ und „RUNDE“. Im Rennen fehlt er, Ursache unbekannt.
- Der volle Modultest braucht neben anderer Last fast 9 min, deshalb im Hintergrund starten.

## COMMITS

- `THIS` 3ZZW: Dorn Manta neu, alter Entwurf als „Klassik“, `406c11f` bestanden
- `406c11f` 3ZZV: Testregel für Klappen, die ihre Form behalten, `61ef6cd` nicht bestanden (ein Test)
- `979569f` Stand der Pflichtprüfung für `61ef6cd`, Hangar- und Berichtsbilder neu
- `61ef6cd` 3ZZU, 3ZZV: Ruder, Schild und Bleche des Tarn, innere Segel des Halo behalten ihre Form, `bb83d9e` nicht bestanden
- `bb83d9e` 3ZZU, 3ZZV: Tarn Cyclone und Halo-9 neu, alte Entwürfe als „Klassik“, Bildrate der drei Racer davor
- `892febf` Quittung für `9ae33a6`, Hangar- und Berichtsbilder neu
- `9ae33a6` 3ZZT: Gitterflossen des Voltspire, Lager neu gemessen, `3640d70` nicht bestanden
- `3640d70` 3ZZR Silex V3, 3ZZS Vesper K-6, 3ZZT Voltspire neu
- `9ea9dba` 3ZZQ: Zellform des Bastion, `08c2370` nicht bestanden
- `08c2370` 3ZZQ: Bastion R-4 neu (vier Turbinen im Gusskreuz, drei Tore, Kragendüse)
- `4601d1c` 3ZZP: Khepra S6 neu (sechs Ringgehäuse, zwei Hauben mit Faltkühlern, Gliederdüse), Quittung für `1e68d22`
- `1e68d22` 3ZZO: Hitzemantel des VORTEX-09 mit Fenster für die Druckleitungen, `b730683` nicht bestanden
- `b730683` 3ZZO: VORTEX-09 neu (Axialturbine mit gewundenen Kanälen, sechs Sichelklappen, Irisdüse)
- `2dee062` Quittung für `18f74cb` (3ZZM GPT-01), nächster Schritt VORTEX-09
- `18f74cb` 3ZZM: Düse des GPT-01 mit 26 Lamellen, `b2b03aa` nicht bestanden
- `b2b03aa` 3ZZM: GPT-01 neu (Kältemaschine), Quittung für `fea6b0b`
- `fea6b0b` 3ZZN: Austauschbare Klappen neu (Wabengitter, Pfeillamellen, Krallen), vier Zuschnitte je Bauart
- `5953a59` Bildrate auf „Ultra“ gegen `c9efcea`
- `03dd449` Quittung für `2b9cfb7`, Entwurf GPT-01
- `2b9cfb7` 3ZZL: CODEX-01 neu, 3ZZK: Vanta nachgebessert
- `902e72f` 3ZZK: Vanta Rift neu, Block C (Pflichtprüfung nicht bestanden)
- `77dd386` Quittung für `c9efcea`
- `c9efcea` 3ZZJ: Lagerböcke und Stützen, ohne Karosserie schwebt nichts mehr
- `bf111a3` 3ZZI: Vollverkleidung für sechs Racer, gemessen statt geschätzt
- `660e978` Quittung für `e195e94`, Bildrate der großen Klappen
- `e195e94` 3ZZG: Packen dauert 41 statt 75 s, gleiche Größe
- `84268c9` 3ZZG: Bausätze mit einer Dateiendung, die der Host nachweislich ausliefert
- `cf1c1e3` Quittung für `8a7e263`, ADR 0036, Bericht
- `8a7e263` 3ZZH: Merge mit Teil 2 (`4ec521d`), nur noch WebGPU, die Vorschau nennt den wirklichen Fehler
- `960bb10` 3ZZG: Bausätze als Netze gepackt, der Bau ist 101 statt 171 MiB groß (Issue 64)
- `a3d915c` Quittung für `8a98945`
- `8a98945` 3ZZE: Füße für alle Zusatzbleche, 3ZZF: Lampenfarbe (Issue 61)
- `3d8aa13` 3ZZE: Große Klappen, Vollverkleidung, Innenleben (Pflichtprüfung nicht bestanden, zwei Modultests)
- `6cacf66` Quittung für `472139d`, Rundenfahrt `reef`
- `472139d` 3ZZD: Merge von Teil 2 (`f75a9b0`)
- `8390d73` 3ZZC: Rammbug des Widders aus Blender, Quittung für `7bbe22b` (Pflichtprüfung nicht bestanden, Netzprüfung im Zeitlimit)
- `7bbe22b` 3ZZB: Merge von Teil 2 (`545e765`)
- `f078705` 3ZZA: Nichts schwebt mehr in den Gondeln, Rammbug des Widders
- `a862b6e` 3ZZ: Bausätze in Stücken von höchstens 4 MiB (Issue 57)
- `f1829fb` Bildrate auf „Ultra“ eingetragen
- `c9aa758` Quittung für `6205641`, Rundenfahrt auf „Hoch“
- `6205641` 3ZY: Merge von Teil 2 (`e42b102`)
- `ebcd17c` 3ZX: Sitze stehen auf dem Boden. 3ZW: Fernstufe des Cinder behoben
- `e93241b` 3ZW: Halter in den offenen Triebwerken. Pflichtprüfung nicht bestanden (Fernstufe des Cinder)
- `fe54c68` Rundenfahrt eingetragen
- `e7540d1` Quittung für `6f5b0d1`, Bericht
- `6f5b0d1` 3ZV: Kiel, Kufe, Fühler und Kühlflügel hängen nicht mehr frei
- `1c93811` Quittung für `c870e66`, Bericht
- `c870e66` 3ZU: Tragwerk unter den Gondeln auch auf „Hoch“, Streben des Aurora
- `32215ca` Quittung für `0dbb275`
- `0dbb275` 3ZT: Merge von Teil 2 (`7a0b78a`), Sitzung 32
- `e52840b` Quittung für `a1c336b`
- `a1c336b` 3ZS: abgenutzte Kanten am Schwebewerk, umgeklappte Dreiecke an der Finne der Helix behoben
- `5d4f466` 3ZS: Leitwerke von Kestrel, Nautil und Helix aus Blender (Pflichtprüfung nicht bestanden)
- `a3e0974` 3ZR: Leitwerke und Schwebewerk der Gondeln aus Blender, Quittung für `71d9937` (Pflichtprüfung nicht bestanden)
- `71d9937` 3ZQ: Lack altert an Kanten und Anströmseite
- `40dddcd` 3ZP: Quittung für `f281349`
- `f281349` 3ZP: Klappen zum Tauschen passen zu jedem Pod, Hangar baut nach jeder Änderung neu
- `a6781df` 3ZO: Kufen, Träger und Schürzen aus Blender, Einlauf des Ironclad frei
- `c24e547` 3ZM, 3ZN: Quittung für `ec6f836`, Rennbild
- `ec6f836` 3ZN: Test `Anbauteile` kennt Bleche, die im Gitterträger liegen (Helix)
- `2368a1a` 3ZN: abreißbare Bleche an Cinder, Aurora, Gabbro und Ironclad, Korrekturen zu 3ZM (Pflichtprüfung nicht bestanden)
- `951c43f` 3ZM: abreißbare Bleche an Widder, Nautil, Kestrel und Helix (Pflichtprüfung nicht bestanden)
- `620f642` 3ZL: Merge von Teil 2 (`8444465`)
- `3bd0123` 3ZJ, 3ZK: Bildrate nach dem Merge, Abschluss Sitzung 28
- `43335b1` 3ZJ, 3ZK: Prüfergebnisse von `f4e2af2`
- `f4e2af2` 3ZJ: Testvorlage mit Blickrichtung, kein Rußfleck mehr bei leichtem Streifer an Schmiedelack
- `c3c7652` 3ZJ: Kratzer an der Gondel, scharfe Riefen, Kontaktpunkt beim Rammen
- `79d8024` 3ZK: Merge von Teil 2 (`5ef6ebd`), Triebwerksdaten als eigene Datei
- `a877874` 3ZJ: Ergebnis der Pflichtprüfung von `94043d3`, nächste Schritte
- `94043d3` 3ZJ: Stil-Teile reißen mit ihrem Blech ab
- `f39aeec` 3ZJ: Kratzer ohne Delle, Klappen fliegen beim Knall einzeln, Bleche kommen nach einem Hitzetod zurück
- `d5126dc` 3ZJ: eigene Düsen für Boreas und Cicada, Sitzung 27
- `3afd279` 3ZJ: Rennbilder im Bericht
- `bdf555a` 3ZJ: Stellzylinder am Stiletto, längere Lüfterkästen, Bericht, ADR 0034, Regeln
- `bb8952b` 3ZJ: Block B von innen nackt gebaut, geschmiedete Karosserie (Pflichtprüfung FAIL, zwei Modultests)
- `e9af458` 3ZI: Merge von Teil 2 (`b67acfd`)
- `e4fc217` 3ZG: zweites Vergleichspaar, Verlangsamung als offener Fehler festgehalten
- `5d6bb02` 3ZG: Beleg für das Aufwärmen der Gegner, erstes Vergleichspaar
- `35e1ab0` Quittung für `51a0033`, Bericht, ADR 0033, Regeln, neun Werksbilder
- `51a0033` 3ZF: Haltering und Arme aus dem Maul der Helix entfernt, Luftkanal ergänzt, FAIL von `4457f0a` festgehalten
- `4457f0a` 3ZH: Bleche, Klappen und Looks zum Tauschen. 3ZG: Gegner vollständig aufgewärmt. 3ZF: übrige Einlässe frei, FAIL von `26b6e2b` festgehalten
- `26b6e2b` 3ZF: Gabbro neu, freie Einlässe, neue Finne
- `e8d1f15` Quittung für `5caac55`, Bildrate gemessen, Vorlage in Issue 32
- `5caac55` Quittung für 3ZC Block A und 3ZE (`e4b213d`), Werksbilder und Berichtsbilder neu
- `e4b213d` 3ZC: Schilder, Lampen und linker Cinder sitzen, Gabbro lädt schneller, Strahl dünner, FAIL von `ecfc03b` festgehalten
- `ecfc03b` 3ZC: Düsentest zählt 20 Bauarten, Rennbild mit allen vier, FAIL von `7b8e256` festgehalten
- `7b8e256` 3ZC Block A: Cinder, Aurora, Gabbro, Ironclad mit eigener Bauart. 3ZE: Abgasstrahl an der Lippe jeder Düse
- `0e381f8` 3ZC: Bildratenmessung als offen eingetragen
- `630f8b2` Quittung für 3ZC, fünfter Entwurf (`e536f91`)
- `e536f91` 3ZC: Vergleichswerte des Kestrel nachgezogen, FAIL von `cf2c32a` festgehalten
- `cf2c32a` 3ZC: Schilde des Widders öffnen 2 Grad weniger, FAIL von `80a025f` festgehalten, Rennbild
- `80a025f` 3ZC, fünfter Entwurf der vier Muster: offene Technik, neue Fronten, größere Klappen, Abgasstrahl nur durch die Mündung (Issue 32)
- `b769ab5` 3ZD: Merge von Teil 2 (`489fcf8`)
- `e1e84e8` Quittung: Ergebnis von `dc7a411`, Urteil in Issue 32 erbeten
- `dc7a411` 3ZC: Werksbilder kleiner, der Einzeldatei-Build passt wieder in seine Speichergrenze
- `63e8cef` 3ZC: Werksbilder, Rennbild und Messwerte zum vierten Entwurf
- `f59203f` 3ZC: Kestrel mit offener Schulter und sichtbaren Luftkanälen, Düsentest misst jede Düse an ihrer eigenen Achse
- `fb31cb0` 3ZC, vierter Entwurf der vier Muster: nackte Technik vor geschlossenem Kern, mehrere Auslässe, eine Flamme je Auslass (Issue 32)
- `2cf4d65` 3ZC, Nachtrag: Laufräder auf „Hoch“ und bei Gegnern nicht mehr schwarz, helle Trommeln, Ring vor dem fernen Kestrel entfernt
- `0a57b23` Quittung für 3ZC, dritter Entwurf (`4f7606f`)
- `4f7606f` 3ZC: Werksbilder, Rennbild und Messwerte zum dritten Entwurf
- `df90924` 3ZC: Vergleichswerte der vier Racer nachgezogen
- `a436169` 3ZC: dritter Entwurf der vier Muster, Turbinen statt Kolbenmotoren, vier Düsen wie am Kampfjet
- `85e27db` Quittung für 3ZC, zweiter Entwurf (`c10a828`)
- `c10a828` 3ZC: Bericht, Werksbilder und Beschreibungen der vier Racer, Regeln und ADR 0032
- `f0629b1` 3ZC: zweiter Entwurf der vier Muster, Maschinen statt Tiermotive, Arbeitslack, Schleier je Rad
- `8da78d1` Werksbilder stärker komprimiert, Luft für den Einzeldatei-Build
- `4c99456` Berichtigung: Bildrate mit den Werten des neuen Stands
- `01b3578` Quittung für 3ZC, vier Muster
- `8a2ef77` 3ZC: neue Teile ohne eigene Extrem-Stufe, der Bau läuft auch unter Node 20
- `d189677` 3ZC: Blender-Daten von 4,4 auf 2,3 MB, der Einzeldatei-Build läuft unter Node 22
- `c78efa5` 3ZC: vier Racer mit eigener Bauart aus Blender, Lenkklappen, Ruder, vier Hecks
- `e6003f3` Quittung für 3ZB, Musterstück Cinder
- `d3b8da9` 3ZB: drei Maschinen unter den Klappen des Cinder, dichter gepackt, Rennbild, Werksbild
- `1eecb75` 3ZB: Gondel-Heck des Cinder aus Blender, Lader, Legierung, Tests. Pflichtprüfung nicht bestanden (Ladezeit bei Last 39)
- `318553b` Regeln des Auftraggebers: Blender, Prüfungen nur auf den Render-Sandboxes, Issues
- `63b975b` Prüfergebnis für `40b0172` eingetragen
- `40b0172` Werksbilder aller 26 mit Düse, Leine und Binder. Pflichtprüfung nicht bestanden (Zeitlimit im Netztest)
- `a12b60b` Quittung für 3ZA
- `4bffc58` 3ZA: eigener Energie-Binder je Racer
- `d75b12d` Quittung für 3Y und 3Z
- `ae6d3bb` 3Z: eigene Leine je Racer
- `c3109ad` 3Y: eigene Düse je Racer. Pflichtprüfung nicht bestanden (Zeitlimit im Netztest)
- `eb9f1f5` STATE.PART3.md aufgeräumt, 3Y geplant
- `0eb1e91` Anweisung des Auftraggebers
- `613650f` Quittung für 3X mit Nachtrag
- `6c678ef` 3X Nachtrag: Lack behält beim Rennen seine Farbe
- `5f90902` 3X: Aurora und Gabbro wieder im Dreiecksbudget
- `69cf83b` 3X: eigenes Heck je Racer
- `44a55a6` 3C: Klappen öffnen beim Nicken versetzt
- `a01ab91` 3W: letzte sieben Pulte ohne analoge Anzeigen
- Frühere Commits: [Archiv](docs/verlauf/teil3/STATE-bis-sitzung-15.md)
