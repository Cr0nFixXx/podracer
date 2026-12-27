# STATE.PART3.md
Part of the Skill: arena-wa-state. Statusdatei des zweiten Agenten. `STATE.md` gehört Teil 2 und bleibt unberührt.

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `Claude_part3_base`, Commit `e9873cb917756afb024bbd5734285ddb1609b3ab`

**Session Branch:** `01a29e8b-7e1a-7703-97d1-4b155e417722_Part3_Claude_E3` (Agent-ID `Claude_E3`)

**Last Successful Commit:** `c4523570bc81c9503cf9abbe6b55e0aaf44dc467` (Checkpoint 3A-5d vollständig: `roundNozzle` auf der Schmiede, gleiche Dreieckszahl, 15 Aufrufer unverändert, Baseline unverändert; Pflichtprüfungen auf dem Tip grün, Bildprobe ohne Fehler)

**Remote:** `origin`

**Pull Request:** Keiner. Nur der eigene Branch ist für Pushes freigegeben, kein Merge nach `Claude_proto`.

## TASK DESCRIPTION

**Session Number:** 8 (Sitzung 8: Branch online, HEAD `056263ac` = Remote-SHA (`ls-remote`), beide Render-Rechner (Port 22812 und 22823) `git status` sauber auf `c452357`, nichts zu retten; Weiter bei 3A-5e `flanges`. Frühere Sitzungen: Sitzung 7: Branch online, HEAD `cd9fec20` = Remote-SHA (`ls-remote`), CPU-Rechner (Port 22812) `git status` sauber auf `51bdd578`, **GPU-Rechner (Port 22823) mit ungesicherter 3A-5c-Arbeit** (8 Quelldateien, Baseline, Modultest, Harness-Ansicht; nie committet), per `git diff --binary` gesichert (md5 gleich), angewendet und neu geprüft; Weiter bei 3A-5c `cablePylon`. Frühere Sitzungen: Sitzung 6: Branch online, HEAD `4d707614` = Remote-SHA, beide Render-Rechner (Port 22812 und 22823) `git status` sauber auf `4d70761`, nichts zu retten, `gates_a51d1ba.out` BESTANDEN; Sitzung 5 baute 3A-5a und endete nach der Quittung. Weiter bei 3A-5b `couplers`). Frühere Sitzungen: Sitzung 5: Branch online, HEAD `91141c64` = Remote-SHA, beide Render-Rechner `git status` sauber auf `be507a4`, alle `gates_*.out` BESTANDEN, nichts zu retten; Sitzung 1 wurde nach 3A-2 unterbrochen, Sitzung 2 lief bis 3A-3, Sitzung 3 baute 3A-4 und wurde nach grünen Pflichtprüfungen, aber vor der Quittung, unterbrochen; in Sitzung 4 war der Branch online, Remote-SHA = lokale SHA `f31fb3d`, Quittung nachgetragen)

**Goal:** 26 Pods, ihre Cockpits, Fahrer und Schäden auf das Niveau des Demo-Racers heben.

**Scope and exclusions:** [PLAN.PART3.md](PLAN.PART3.md), Grenze zu Teil 2 und Schnittstellen in [PART3.AGENT.HANDOFF.md](PART3.AGENT.HANDOFF.md). IDs, Reihenfolge, Fahrwerte und Kollisionsformen bleiben. Alle Formen und Fahrer sind eigene Entwürfe.

**Acceptance criteria:** Jeder Schritt erfüllt die Abnahme in seinem Plan. `node tools/ci/bereiche.mjs teil3` meldet keine fremde Datei.

**Required checks:** `bash tools/harness/gates.sh <commit>` (npm run check, harness:build, build:web, check:net, build), dazu Bildproben des betroffenen Racers auf WebGPU und WebGL2.

## TODO PROGRESS LIST

3. [ ] *Teil 3: Pods, Cockpits, Fahrer, Schaden*
   - [ ] *3A: Pod-Schmiede*
   - [ ] *3B: Lack, Metall, Alterung*
   - [ ] *3C: Klappensystem*
   - [ ] *3D: Triebwerk, Düse, Abgas, Hitze*
   - [ ] *3E: Überlast und Funken*
   - [ ] *3F: Schwebephysik*
   - [ ] *3G: Schadensmodell*
   - [ ] *3H: Crash und Explosion*
   - [ ] *3I: Cockpits und Armaturen*
   - [ ] *3J: Fahrer*
   - [ ] *3K: Animationen*
   - [ ] *3L: Tuning- und Style-Teile*
   - [ ] *3MZ: Cinder CX-32*
   - [ ] *3MA: Aurora XR-7*
   - [ ] *3MB: Vrak Splitter-X*
   - [ ] *3MC: Tenroc 6-Fach*
   - [ ] *3MD: Quadra Lumber*
   - [ ] *3ME: Hollo Needle*
   - [ ] *3MF: Tyr Vespa*
   - [ ] *3MG: Beerak Fireflare*
   - [ ] *3MH: Pagali Ironclad*
   - [ ] *3MI: Mak Starling*
   - [ ] *3MJ: Mandrel Ram*
   - [ ] *3MK: Tarn Cyclone*
   - [ ] *3ML: Lyss Halo-9*
   - [ ] *3MM: Dorn Manta*
   - [ ] *3MN: Quill Voltspire*
   - [ ] *3MO: Kestrel VX-9*
   - [ ] *3MP: Vanta Rift*
   - [ ] *3MQ: CODEX-01*
   - [ ] *3MR: Vesper K-6*
   - [ ] *3MS: Bastion R-4*
   - [ ] *3MT: GPT-01*
   - [ ] *3MU: Silex V3*
   - [ ] *3MV: Nautil IX*
   - [ ] *3MW: VORTEX-09*
   - [ ] *3MX: Khepra S6*
   - [ ] *3MY: Helix Q-7*
   - [ ] *3N: Hangar und Vorschau*
   - [ ] *3O: Abnahme Teil 3*

## DETAILS

### CURRENT PART/STEP

**Step:** 3A

**Status:** `PENDING_CHECKS` für 3A-5e (Commit `THIS`): Vorab-Prüfungen grün, Pflichtprüfungen (`gates.sh`) und Bildprobe laufen. Letzter geprüfter Stand bleibt 3A-5d auf `c4523570bc81c9503cf9abbe6b55e0aaf44dc467` (`gates.sh` BESTANDEN). Step 3A bleibt `IN_PROGRESS` (Rest von Punkt 3: Hüllen, Leitungen, Flossen von `cryofan`, `triad`, `gyre`; Punkt 5: Budgets „Neu, Extrem“ 1,2 Mio.)

Checkpoint **3A-5e (`PENDING_CHECKS`, Commit `THIS`)** (Punkt 3 Rest, fünfter Teil: der Flanschring der Gießerei-Triebwerke): `flanges(pb, seg)` mit `add(key, r, z, w, n)` und `done()`, `flangeProfile`, `oldRing`, `RING_DEPTH` in `podEngineKit.ts` ersetzen den lokalen Helfer `ring` aus `podFoundry.ts` (7 Aufrufstellen in `cryofan` GPT-01, `triad` Silex, `gyre` Nautil; Rückgaben, `EngineGeo`, `foundryExtents`, `hard`-Werte unverändert). **Unter `seg` 24 bit-gleich** (`oldRing` in alter Reihenfolge), **24 bis 39: Schmiede mit 6 Profilzeilen** (Fase an beiden Außenkanten mit Kantenmarken, 10 n statt 6 n Dreiecke), **ab 40: Schutzzeilen und Viertelkreis** (bis 22 n). Alle Ringe eines Materials in einem Schmiedeteil je Eimer. **Verworfener erster Entwurf** (Schutzzeilen schon ab 24): Nautil Hoch 71.470 von 70.000, weil ich die zwei Triebwerke je Racer nicht eingerechnet hatte; behoben, Hoch jetzt 63.406. `pods-baseline.json`: 3 Zeilen (GPT-01, Silex, Nautil: Spieler Hoch +3.584 / +3.136 / +4.672, Spieler Ultra +17.280 / +17.920 / +20.480, Gegner Ultra nah +3.584 / +3.136 / +4.672), Meshzahlen gleich, 23 Racer bit-gleich, Hülle 0,00. Ein neuer Modultest (17 insgesamt), **Gegenprobe mit vier echten Mutationen** (alle schlagen an, je an einer anderen Prüfung). Neu `show(idx, 1, q, { rings: true })` im Harness. Bericht: `docs/verlauf/teil3/3A-5e.md`. Vorab grün (lokal): tsc, `ONLY='pods:'` (17), `check:pods` (nach `UPDATE=write`, danach 26 × ok), `bereiche.mjs teil3` (33 Dateien, 0 fremde).

Checkpoint **3A-5d (`VERIFIED` auf `c4523570bc81c9503cf9abbe6b55e0aaf44dc467`)** (Punkt 3 Rest, vierter Triebwerksteil): `roundNozzle(pb, rN, z0, L, seg, hi)` in `podEngineKit.ts` baut nach Stufe: unter `seg` 24 die alten Primitive **bit-gleich**, ab 24 Schmiede mit **genau der alten Dreieckszahl** in jedem Eimer (Schlund `dark` als drei Drehkörper, Glühring `glow`, Rand `steel`, mit `hi` Kupferring `copper`); Glühscheibe und Injektorring bleiben alt. **Alle 15 Aufrufer unverändert** (`seg` und `hi` waren schon Parameter). **`pods-baseline.json` unverändert:** `check:pods` ohne `UPDATE` 26 × `ok`, Gasvaro Ultra mit Anbausatz weiter 249.336. Ein neuer Modultest (16 insgesamt) mit Volumen, mittlerer Normale, Dreieckszahl, Hüllquader, Attributen, Rückgabewerten; **Gegenprobe mit echten Mutationen** (Profilrichtung, Rohrsegmente: beide schlagen an). **Befund:** der erste Entwurf stand verkehrt herum (Schlund-Volumen +0,380 → −0,380), beim Vergleichsskript gefunden und behoben. Bildprobe Cinder, Cyclone, Codex, WebGPU q3 und q2, WebGL2 q3: 12 Läufe ohne Fehler, Dreiecke und Zeichenaufrufe gleich, kein sichtbarer Unterschied (gewollt). Neu `show(idx, 1, q, { nozzle: true })` im Harness. Bericht: `docs/verlauf/teil3/3A-5d.md`. Auf `c452357`: `gates.sh` BESTANDEN (453 Modultests, `check` in 669 s).

Checkpoint **3A-5c (`VERIFIED` auf `f413375aa73dfda159f664af8fe3a55f7f9f44bf`)** (Punkt 3 Rest, dritter Triebwerksteil): `cablePylon(pb, topR, z, seg = 40)` in `podEngineKit.ts` baut nach Stufe: unter `seg` 24 die alten Primitive **bit-gleich**, ab 24 Schmiede (Sockel `dark` mit einer Fase, Hülse `steel` 10 Seiten, Kragen `chrome` `MB.torus` 10 × 6, Schwanz `dark` 9 Seiten), ab 40 doppelte Seitenzahl bei den runden Teilen; **Backen und Stifte bleiben die alten schlichten Teile, keine Schrauben** (Budget-Lehre aus dem verworfenen ersten Versuch, siehe Bericht). 17 Aufrufer in 8 Dateien geben `seg` weiter, Rückgabe `py` / `pylon` unverändert. `pods-baseline.json`: **alle 26 Zeilen**, nur q2, q3 und Gegner q3 nah (je Pylon +86 Hoch, +292 Ultra), Hülle 0,00. **Gasvaro Ultra mit Anbausatz: 249.336 von 250.000 (664 Reserve).** Ein neuer Modultest (15 insgesamt) mit Endringprüfung; **Gegenprobe mit echten Mutationen** (Radien vertauscht: neuer Test schlägt an, alter bleibt grün; die erste Mutation `±HALF` war wirkungslos, siehe CHECKS). Bildprobe (Sitzung 6, ausgewertet Sitzung 7): keine Fehler, kein erkennbarer Unterschied bei 1280 × 720, Pylon bei Cyclone kaum im Bild. Neu `show(idx, 1, q, { pylon: true })` im Harness. Bericht: `docs/verlauf/teil3/3A-5c.md`. Vorab grün (CPU-Rechner): tsc, `ONLY='pods:'` (15), `check:pods` (26 ok), `bereiche.mjs teil3` (31 Dateien, 0 fremde). Auf `f413375`: `gates.sh` BESTANDEN (452 Modultests, `check` in 675 s).

Checkpoint **3A-5b (`VERIFIED` auf `51bdd5787d4fc7f715432015daf43fd686a4edd3`)** (Punkt 3 Rest, zweiter Triebwerksteil): `couplers(pb, x, y, z, s, seg = 40)` in `podEngineKit.ts` baut nach Stufe: unter `seg` 24 die alten drei Teile je Flanke **bit-gleich**, ab 24 Schmiede (Gehäuse 10 Seiten mit Fase, Kupferring `MB.torus` 12 × 6, Glühkuppel 8 × 4; Eimer `dark` / `copper` / `glow`), ab 40 gestuftes Gehäuse mit 20 Seiten, **sechs Schrauben je Flanke** (`dark`), Ring 28 × 8, Kuppel 16 × 8. Jede Stufe bleibt in der alten Außenform (Kegel `r(a) = 0,19 s − 0,4 (a + 0,03 s)`, Ring bis `a` = 0,084 s, Kuppelspitze 0,15 s), gleiche Drehphase wie der alte Zylinder, beide Flanken durch Drehung um −sd · 90° (kein Spiegeln). Alle **13 Aufrufer** in fünf Dateien (`podEngines.ts` 5, `podFoundry.ts` 3, `podSeries.ts` 3, `inductionEngines.ts`, `vortex.ts`) geben `seg` weiter. Ein neuer Modultest (14 insgesamt, Maßstäbe 0,55 und 1,67, Stufen 14 bis 64). `pods-baseline.json`: **13 Zeilen** (13 Racer ändern sich in q2, q3 und Gegner q3 nah, 13 bit-gleich; Meshzahlen, q1, Gegner q2 und Fern gleich; Spieler q3 +5,2 bis +14,6 %, Vesper am meisten), Hülle 0,00. Bericht: `docs/verlauf/teil3/3A-5b.md`. Vorab grün: tsc, `ONLY='pods:'` (14), `check:pods` (26, nach `UPDATE=write`), `bereiche.mjs teil3` (29 Dateien, 0 fremde); Gegenprobe (Achse umgedreht) schlägt im Test an; Bildprobe Cyclone, Vanta, Codex q2 und q3 WebGPU und WebGL2 ohne Konsolen- und Seitenfehler, gleiche Zeichenaufrufe, im Ausschnitt rundere Form, Schrauben dort nicht einzeln zu sehen. Dafür kam `show(idx, 1, q, { flank: true })` in `tools/harness/pods.ts` dazu. Auf `51bdd57`: `gates.sh` BESTANDEN (451 Modultests).

Checkpoint **3A-5a (`VERIFIED` auf `a51d1baf7335ed50e94c80c57dc7f340de7db1f7`; Produktcode schon auf `f2adcd9976bd2d6f18ef02a8153d11559f82f13b` geprüft)** (Punkt 3 Rest, erster Triebwerksteil auf der Schmiede): `bellyStrip(pb, w, len, y, z, seg = 40)` in `podEngineKit.ts` baut nach Stufe: unter `seg` 24 das alte `rbox`-Paar **bit-gleich**, ab 24 Schmiede mit einer Fase (etwa gleich viele Dreiecke), ab 40 feine Fase und zwei Schraubenreihen (`MAT.iron` / `steel` / `repulsor`). Die vier Aufrufer in `podEngines.ts` geben `seg` weiter. `MB(q, cap = 20000)` in `forge/geo.ts`: Startgröße der Puffer als Parameter (Ergebnis unabhängig davon, Modultest). Ein neuer Modultest (13 insgesamt). `pods-baseline.json`: 4 Zeilen, 12 Zahlen (Cyclone, Halo, Volt, Vanta; Spieler q2 +192, q3 +4.488, Gegner q3 nah +192; Spieler q1 und Gegner q2 unverändert; die übrigen 22 Racer bit-gleich), Hülle 0,00. **Verworfener erster Versuch:** alle Stufen mit Schrauben, Gegner q2 +36 %. Bericht: `docs/verlauf/teil3/3A-5a.md`. Vorab grün: tsc, `ONLY='pods:'` (13), `check:pods` (26), `bereiche.mjs teil3`. Auf `f2adcd9`: `gates.sh` BESTANDEN (450 Modultests); Bildprobe (Unterseite Cyclone und Volt, vorher `ef00ba2` gegen nachher, WebGPU und WebGL2, Radeon Pro VII) ohne Konsolen- und Seitenfehler, gleiche Zeichenaufrufe, 0,26 % der Pixel weichen ab, im 5fach-Ausschnitt eine Reihe Schraubenköpfe neben dem Streifen sichtbar (Gewinn klein). Dafür kam `show(idx, 1, 3, { under: true })` in `tools/harness/pods.ts` dazu.

Checkpoint **3A-4b VERIFIED auf `be507a48a36f413a69b05aa3450edf259736374e`** (Mittelstufe der Gegner **geschaltet**, 48 bis 80 m mal `podLodScale`): Die Arbeit lag ungesichert nur auf dem GPU-Rechner (Sitzung 3, nie committet) und wurde in Sitzung 4 als Patch gesichert (`/home/user/gpu_rescue/` auf dem Agentenrechner, nicht im Repo), auf den Branch gebracht und neu gemessen. `podModel.ts`: `assembleRival(…, true)`, dritte Gruppe `midGrp` hinter der Fernstufe (`body.children[2]`), `setDistance` nah / Mittelstufe / fern, `midLight` wie `farLight`. `podAssembly.ts`: `frozen` übernimmt `uv` und `aLiv` (die geteilten Fernmaterialien lesen sie). Audit und Modultest verlangen genau die Attribute der Fern-Geometrien. Neu `lodView` in `tools/harness/pods.ts`. **Messung Cinder, Radeon Pro VII:** 19 bis 24 % weniger vom Nahmodell abweichende Pixel als die Fernstufe (52 m: 24 %, 80 m: 19 bis 21 %, WebGPU und WebGL2 gleich); Bauzeit für 26 Gegner 225 → 289 ms (Stufe 2) und 549 → 835 ms (Stufe 3). **Im Bild gesehen und nicht behoben:** bremsende und lenkende Klappen verschwinden bei 48 m, Farbsprung (Mittelstufe heller). Bericht: `docs/verlauf/teil3/3A-4b.md`. Auf dem gepushten Commit: `gates.sh` BESTANDEN (449 Modultests); Lauf im **echten Spiel** (Boonta, WebGPU, Radeon Pro VII, `live.mjs`) ohne Konsolenfehler, je Abstand genau eine Stufe sichtbar, Gegner bei 35 m (Mittelstufe) und 60 m (Fernstufe) ohne Darstellungsfehler.

Checkpoint **3A-4 VERIFIED auf `f31fb3db49e8d7554ec1127011d14be42a87a35a`** (Rest von Punkt 4, mittlere Gegnerstufe, **gebaut und gemessen, nicht geschaltet**): `assembleRival(…, kit, withMid = false)` liefert bei `withMid` zusätzlich `RivalAssembly.mid` (`RivalMid`: `hull` / `dark` / `glow`, 3 Zeichenaufrufe mit den Materialien der Fernstufe), immer aus `MID_SEG` = 14 Segmenten (bei Gegnerstufe 3 über einen zweiten 14-Segment-Aufbau) und beim Zusammenbau in Neutralstellung eingefroren, also vor `moveCables`. Audit: Spalte `rival mid`, Budget 40.000 Dreiecke / 8 Meshes, auf Gegnerstufe 2 und 3 gleich, im Kasten des Nahmodells, nur Fern-Attribute. Messung über alle 26 Racer: 6.896 bis 28.630 Dreiecke in immer 3 Zeichenaufrufen (Cinder 11.670), Baseline und `hero q4` bit-gleich. Vor dem Commit grün: tsc, `ONLY='pods:'` (12 Tests), `npm run check:pods` (26 Racer), `bereiche.mjs teil3`. `podModel.ts` schaltet die Mittelstufe **nicht**. Bericht: `docs/verlauf/teil3/3A-4.md`.

Checkpoint **3A-3 VERIFIED auf `ff3b106ed26faf4463f442f5b14e673cda17f5b0`**, Punkt 4 erste Hälfte: vierte Detailstufe des Spielerpods. Neues Feld `podGeoExtra` in `settings.ts` (Niedrig bis Hoch 0, Ultra und Extrem 1, Migration in `sanitizeGfx`, `GFX_REV` unverändert), `segFor(4, false)` = 64 und `podQuality(gfx)` in `podAssembly.ts`, in `podKit.ts` skaliert `withTess` die Umfangszahlen von `cyl`/`torus`/`tube`/`lathe`/`loft` nach Radius (unter 3 cm gar nicht, ab 15 cm voll). Stufen 1 bis 3 bit-gleich. Audit: Spalte `hero q4`, Budget 500.000 Dreiecke / 110 Meshes (Werk und jeder Anbausatz), Hülle und Maße auch für Stufe 4; `podHulls.json` neu gemessen (acht Racer ragten aus der alten Hülle). Messung: Cinder q3 130.272, q4 182.116; Gasvaro mit Anbausatz q4 414.182. Pflichtprüfungen auf dem gepushten Commit grün, Bildprobe (Cinder, GPU-Rechner) auf WebGPU und WebGL2 ohne Fehler. Der Bildunterschied Stufe 3 zu 4 ist klein und liegt nur an Silhouetten (0,33 % der Pixel über 8 %). Bericht: `docs/verlauf/teil3/3A-3.md`.

Checkpoint **3A-1** (Punkte 1 und 2, Schmiede `src/game/forge/`) ist **VERIFIED** auf `5b34fb0`.

Checkpoint **3A-2 VERIFIED** auf `9cc1ccc` (Punkt 3, erste Scheibe, rein additiv): Brücke von der Schmiede in den bestehenden `PartBuilder`. `forge/bridge.ts` (`legacyAttrs`: entfernt `tint`/`mask`, rechnet UVs von Metern auf `TILE` um) und `PartBuilder.addForge(key, geometry, matrix?, modus)` in `podKit.ts`. Funktioniert auch innerhalb von `brk(id, …)`. ADR 0030 hält fest: Vertex-Vertrag in zwei Stufen (Masken erst mit 3B im Rumpfshader), die vierte Detailstufe kommt als **neues** Feld in `settings.ts`. Kein vorhandenes Modell ändert sich, das Audit ist bit-gleich (Cinder Ultra 55 Meshes / 151696).

Noch offen in 3A: Rest von Punkt 3 (`podEngineKit.ts`, `podFoundry.ts` tatsächlich auf Schmiedeteile umstellen, `HardPoints` erhalten), Punkt 5 Rest (Budgets „Neu, Extrem“ 1,2 Mio. und „Gegner mittel“ 40.000/60.000; „Gegner mittel“ 40.000 / 8 steht seit 3A-4 im Audit). Punkt 4 ist mit 3A-3 (vierte Stufe des Spielerpods), 3A-4 (Mittelstufe gebaut) und 3A-4b (Mittelstufe geschaltet) erledigt; Gegner auf Stufe 4 bleiben bewusst bei 28 Segmenten.

### NEXT STEP

**Erste Aktion (3A-5e ist `PENDING_CHECKS`, Commit `THIS`, Code fertig und gepusht):** auf dem CPU-Rechner (Port 22812) `ls /root/gates_*.out` und `tail -3 /root/gates_<sha>.out` zum Commit von 3A-5e lesen; steht dort `BESTANDEN <sha>` und ist die Bildprobe (`/root/rings_all.sh`, Bilder unter `/root/out/rings_*`) ausgewertet, die Quittung (nur `STATE.PART3.md`, plus Nachtrag im Bericht) committen und pushen. **Danach 3A-5f** (Hüllen-`lathe` und `fairing` von `cryofan`; Nautil hat auf Hoch nur noch **6.594 Dreiecke Reserve**, erst rechnen): zuerst `git status --short` auf **beiden** Rechnern (Port 22812 und 22823; Stand Sitzungsende: beide sauber auf `c452357`). **Befunde der Analyse (Sitzung 7, nur gelesen, nichts gebaut):** (1) `cryofan`, `triad`, `gyre` gehören je **einem** Racer (`podFlaps.ts` Zeile 453 bis 455: GPT-01, Silex, Nautil; Triebwerkspaar je Racer). (2) Alle drei sind **neue Racer ohne `budgetRef`**, also gelten absolute Grenzen (Hoch 70.000, Gegner nah 26.000, Ultra 250.000) und die **Reserve ist groß**, anders als bei den geteilten Teilen: GPT-01 Hoch 22.850, Gegner q2 12.204, Ultra mit Anbausatz 130.512; Silex 30.726 / 11.980 / 146.628; Nautil 11.266 / 8.392 / 120.756. Hier ist also **echter Detailgewinn** möglich (Fasen, feinere Ringe), nicht nur Umbau. (3) Die `hard`-Werte (`nozzle`, `mouth`, `body`, `spine`, `tail`, …) stehen in allen drei Funktionen als **Literale** im Rückgabeobjekt und hängen nicht an der Geometrie: **die offene Frage zu `HardPoints` ist für `podFoundry.ts` geklärt**, solange Rückgabeobjekt, `EngineGeo` und `foundryExtents` unverändert bleiben. (4) Schon auf der Schmiede: `couplers`, `cablePylon`, `roundNozzle` in allen dreien. **Bestand an Primitiven (aus dem Code):** Gemeinsamer Helfer `ring(r, z, w, seg, mode)` (Zeile 10, nur in dieser Datei): ein U-förmiger Flanschring aus `lathe` mit vier Punkten (drei Streifen, 6 · `seg` Dreiecke), aufgerufen in `cryofan` 8 mal (+ 8 mit `hi`), `triad` 14 mal, `gyre` 28 mal (Seitenzahl dort fest 20 / 16 / 12, **nicht** das `seg` des Racers, die Stufe also über `hi`/`ultra` oder einen neuen Parameter entscheiden). Dazu große Hüllen als `lathe` (`turn(…)` in `cryofan`, `pb.add('hull'|'dark', lathe(…))` in `triad` und `gyre`), `fairing(pb, n, z)` nur für `cryofan` (8 Platten und Bögen als Teilkreis-`lathe`, `rbox`, `cyl`), Konsolen-Schleifen mit `cyl` und `rbox` über `socket(a, r, z)`, `tube` für Kupfer- und Gummileitungen, `fin`/`foil` für Flossen und Finnen, `boltRing`. Das Seitenverhältnis der Stufen: `hi` = `seg` ≥ 24, `ultra` = ≥ 40. **Vorschlag:** **3A-5e = der Helfer `ring`** (größter Hebel: 16 + 14 + 28 Aufrufe, einfachste Form): ab 24 Schmiede-Drehkörper mit Fase an den vier Kanten und Kantenmarken, ab 40 feiner; unter 24 bit-gleich; `ringF(pb, key, …)` mit `pb.addForge`. Danach 3A-5f die Hüllen-`lathe` und `fairing` (`cryofan`), 3A-5g `tube`-Leitungen (`MB.tube`), 3A-5h Flossen (`fin`) und Konsolen. Je Schritt: Dreiecke vorher gegen nachher mit einem Messskript je Stufe und Eimer **und Ausrichtung** (signiertes Volumen, mittlere Normale; `MB.lathe` dreht gegenüber `podKit.lathe` bei gleicher Listenrichtung, die Profile also von außen nach innen listen), Modultest mit Mutationen, `check:pods` mit Baseline-Prüfung vor `UPDATE=write` (mehr Dreiecke sind hier **erlaubt**, solange kein Budgetfehler und Hülle höchstens 2 cm), Bildprobe mit eigener Harness-Ansicht (Muster `pylon` und `nozzle`; `show(25 …)`-Cinder trägt keinen dieser Motoren, Racer-Indizes für GPT-01, Silex, Nautil aus `PODS` in `data.ts` lesen). **Wurdest du unterbrochen:** Ungesichertes per `git diff --binary` von beiden Rechnern zurückholen (so rettete Sitzung 7 die Arbeit an 3A-5c). **Gegenprobe-Lehre (Sitzung 7):** Eine Mutation muss die Form wirklich ändern. `at(…, rz = ±HALF)` dreht in der Schmiede nur das Vieleck um die Achse z und ist bei gerader Seitenzahl wirkungslos; nützlich sind vertauschte Radien, umgedrehte Profilrichtung oder geänderte Seitenzahl. Den **alten** Test gegen die Mutation laufen lassen, um eine Lücke zu belegen.

Danach je **ein Checkpoint** (3A-5d …) in dieser Reihenfolge (3A-5d = `roundNozzle`): `roundNozzle` (Rückgabe `petals`, `flameOuter`, `flameCore`, `flameZ`, `exhaustZ` erhalten), dann in `src/game/podFoundry.ts` die drei Triebwerke `cryofan`, `triad`, `gyre`. `foundryExtents` und `EngineExtent` unverändert lassen. `HardPoints` (aus `podParts`) lesen `podFlaps.ts` und `podNozzles.ts`; wie sie aus den Triebwerken entstehen, ist **nicht geprüft**. Muster: gestaffelt nach `seg` (unter 24 bit-gleich, ab 24 Schmiede, ab 40 fein), gleiche Außenmaße, `new MB(1, cap)` mit kleinem Puffer, ein Modultest wie „3A-5b couplers by stage“ (Gegenprobe nicht vergessen), `UPDATE=write` nur mit Begründung im Bericht `docs/verlauf/teil3/3A-5d.md`.

Abnahme je Schritt: `POD=cinder npm run check:pods`, dann alle 26, `ONLY='pods:' npm run check:unit`, Hülle höchstens 2 cm, Budgets, `node tools/ci/bereiche.mjs teil3`, Bild vorher/nachher (GPU-Rechner, `/root/pw/probe_q4.mjs`, für die Flanken `/root/pw/probe_flank.mjs <Baum> <Tag> <webgpu|webgl> <Stufe> <idx…>` mit `{ flank: true }`), danach `gates.sh` auf dem gepushten Commit. Ein Umbau ändert Dreiecks- und Zeichenaufrufzahlen: das ist erwartet. `tools/ci/pods-baseline.json` (`UPDATE=1`) nur mit Begründung im Bericht ändern.

**Vor jedem Sitzungsende:** `git status --short` auf **beiden** Rechnern (Port 22812 und 22823) ansehen und Ungesichertes per `git diff` zurückholen, committen, pushen (Sitzung 4 fand so 3A-4b, siehe PROBLEMS/LIMITS).

Offen aus 3A-4b, nicht blockierend: Mittelstufe nur an Cinder im Bild gesehen; die Sprünge bei 48 m (Klappen, Farbe) beheben erst 3B (Hüllenmaterial).

Hilfsmittel auf dem GPU-Rechner: `/root/pw/probe_q4.mjs <webgpu|webgl>` (rendert Cinder Stufe 3 und 4 aus `tools/harness/out/pods.html` nach `/root/out/`; vorher `npm run harness:build`). Regel zum Synchronisieren steht in `/root/RENDER.STATE.md` der Rechner.

### BITTEN AN TEIL 2

- Keine.

### LAST CHANGES

#### FILES

3A-5e:
- `src/game/podEngineKit.ts`: neu `RING_DEPTH`, `oldRing`, `flangeProfile`, `flanges` (Flanschring nach Stufe: unter 24 alt, 24 bis 39 Schmiede mit 6 Zeilen, ab 40 Schutzzeilen und Viertelkreis).
- `src/game/podFoundry.ts`: lokales `ring` entfällt, `fr = flanges(pb, seg)` und `fr.done()` je Triebwerk, 7 Aufrufstellen (`cryofan`, `triad`, `gyre`).
- `tools/ci/unitPods.ts`: Test „3A-5e flanges by stage“ (17 insgesamt), Importe `MatKey`, `RING_DEPTH`, `flangeProfile`, `flanges`, `oldRing`.
- `tools/harness/pods.ts`: `ShowOpts.rings`, vier seitliche Ansichten auf die Ringe des ersten Triebwerks (nur Harness).
- `tools/ci/pods-baseline.json`: **3 Zeilen** (`gpt01`, `silex`, `nautil`), Grund im Bericht; Meshzahlen gleich.
- `docs/regeln/pods.md` (Absatz „Schmiede im Triebwerksbau“), `docs/verlauf/teil3/3A-5e.md` (neu).
- `STATE.PART3.md`: dieser Stand (Sitzung 8).

3A-5d:
- `src/game/podEngineKit.ts`: `roundNozzle` nach Stufe (Schmiede ab 24, gleiche Dreieckszahl, Schlund als drei Drehkörper).
- `tools/ci/unitPods.ts`: Test „3A-5d roundNozzle by stage“ (16 insgesamt), Importe `radial`, `roundNozzle`.
- `tools/harness/pods.ts`: `ShowOpts.nozzle`, vier Ansichten von hinten auf die Düse des ersten Triebwerks (nur Harness).
- `docs/regeln/pods.md` (Absatz „Schmiede im Triebwerksbau“), `docs/verlauf/teil3/3A-5d.md` (neu).
- `tools/ci/pods-baseline.json`: **nicht geändert** (Beweis der Neutralität).
- `STATE.PART3.md`: dieser Stand (Sitzung 7).

3A-5c:
- `src/game/podEngineKit.ts`: `cablePylon(…, seg = 40)` nach Stufe (Schmiede ab 24, doppelte Seitenzahl ab 40).
- `src/game/cinder.ts` (1), `inductionEngines.ts` (2), `podEngines.ts` (6), `podFoundry.ts` (3), `podParts.ts` (1), `podSeries.ts` (3), `vortex.ts` (1): die 17 Aufrufe geben `seg` weiter (nur dieses Argument).
- `tools/ci/unitPods.ts`: Test „3A-5c cablePylon by stage“ (15 insgesamt) mit Endringprüfung (Verjüngungsrichtung), Import `cablePylon`.
- `tools/ci/pods-baseline.json`: 26 Zeilen (mit `UPDATE=write`, in Sitzung 6 auf dem GPU-Rechner geschrieben, in Sitzung 7 gegen den Code geprüft: `check:pods` ohne `UPDATE` grün).
- `tools/harness/pods.ts`: `ShowOpts.pylon`, vier Ansichten von hinten oben auf den Pylon des ersten Triebwerks (nur Harness).
- `docs/regeln/pods.md` (Absatz „Schmiede im Triebwerksbau“), `docs/verlauf/teil3/3A-5c.md` (neu).
- `STATE.PART3.md`: dieser Stand (Sitzung 7).

3A-5b:
- `src/game/podEngineKit.ts`: `couplers(…, seg = 40)` nach Stufe (Schmiede ab 24, Schrauben ab 40), Import `type ProfPt`.
- `src/game/podEngines.ts` (5), `podFoundry.ts` (3), `podSeries.ts` (3), `inductionEngines.ts` (1), `vortex.ts` (1): die 13 Aufrufe von `couplers` geben `seg` weiter (nur dieses Argument).
- `tools/ci/unitPods.ts`: Test „3A-5b couplers by stage“ (14 insgesamt), Imports `couplers`, `sphere`, `torus`.
- `tools/ci/pods-baseline.json`: 13 Zeilen (mit `UPDATE=write`).
- `tools/harness/pods.ts`: `ShowOpts.flank`, vier Ansichten auf die Innenflanke des ersten Triebwerks (nur Harness).
- `docs/regeln/pods.md` (Absatz „Schmiede im Triebwerksbau“), `docs/verlauf/teil3/3A-5b.md` (neu).
- `STATE.PART3.md`: dieser Stand (Sitzung 6).

3A-5a:
- `src/game/podEngineKit.ts`: `bellyStrip` nach Stufe (`seg`), Import `MAT`, `MB`, `v3` aus `./forge`.
- `src/game/podEngines.ts`: vier Aufrufe von `bellyStrip` geben `seg` weiter (nur dieses Argument).
- `src/game/forge/geo.ts`: `MB(q, cap = 20000)`, Puffer im Konstruktor angelegt.
- `tools/ci/unitPods.ts`: Test „3A-5a bellyStrip by stage“ (13 insgesamt), Import von `bellyStrip`, `M4`, `rbox`.
- `tools/ci/pods-baseline.json`: 4 Zeilen (Cyclone, Halo, Volt, Vanta), mit `UPDATE=write`.
- `tools/harness/pods.ts` (Folgecommit): `ShowOpts.under`, vier Ansichten von unten auf die Unterseite des ersten Triebwerks (nur im Harness, kein Spielcode).
- `docs/regeln/pods.md` (Absatz „Schmiede im Triebwerksbau“), `docs/verlauf/teil3/3A-5a.md` (neu).
- `STATE.PART3.md`: dieser Stand (Sitzung 5).

Quittung 3A-4b (Sitzung 4): nur `STATE.PART3.md`.

3A-4b:
- `src/game/podModel.ts`: `midGrp`, `MID_END` = 80, `setDistance` mit drei Stufen, `midLight`, `assembleRival(…, true)`.
- `src/game/podAssembly.ts`: `frozen` kopiert `uv` und `aLiv`.
- `tools/ci/pods.ts`, `tools/ci/unitPods.ts`: Attribute der Mittelstufe = Attribute der Fern-Geometrien.
- `tools/harness/pods.ts`: `lodView`, `stats` zählt `mid`.
- `docs/regeln/pods.md` (Absatz Mittelstufe), `docs/verlauf/teil3/3A-4b.md` (neu).
- `STATE.PART3.md`: dieser Stand.

Sitzung 4 (Quittung 3A-4): nur `STATE.PART3.md`.

3A-4:
- `src/game/podAssembly.ts`: `RivalMid`, `MID_SEG`, `frozen`, `rivalMid`, `assembleRival(…, withMid)`.
- `tools/ci/pods.ts`: Spalte `rival mid`, `BUDGET.mid` / `midDraws`, Prüfungen der Mittelstufe.
- `tools/ci/unitPods.ts`: ein neuer Test (12 insgesamt).
- `docs/regeln/pods.md`, `docs/verlauf/teil3/3A-4.md` (neu).
- `STATE.PART3.md`: dieser Stand (Sitzung 3).

3A-3:
- `src/game/settings.ts` (geteilt, nur Felder): `podGeoExtra` in `GfxSettings`, in allen fünf Presets, Zeile in `sanitizeGfx`.
- `src/game/Game.ts` (geteilt, nur Aufruf): `podQuality(this.profile.gfx)` statt `gfx.geometry`, eine Importzeile.
- `src/game/podAssembly.ts`: `segFor(4, false)` = 64, `podQuality`, `assembleHero` baut in `withTess`.
- `src/game/podKit.ts`: `withTess`, `tessFor`, radiusgewichtete Umfangszahlen in `cyl`/`torus`/`tube`/`lathe`/`loft`.
- `src/game/podHulls.json`: Hülle neu gemessen (`HULL=write`), Stufe 4 eingerechnet.
- `tools/ci/pods.ts`: Spalte `hero q4`, `BUDGET.stage4Player`, Hülle und Maße für Stufe 4, auch mit Anbausätzen.
- `tools/ci/unitPods.ts`: zwei neue Tests (11 insgesamt).
- `docs/regeln/pods.md`, `docs/adr/0030-forge-vertex-contract-in-two-stages.md`, `docs/verlauf/teil3/3A-3.md` (neu).
- `STATE.PART3.md`: dieser Stand.

3A-2:
- `src/game/forge/bridge.ts` (neu): `legacyAttrs`.
- `src/game/forge/index.ts`: exportiert die Brücke.
- `src/game/podKit.ts`: Import und `PartBuilder.addForge` (additiv, nichts Bestehendes geändert).
- `docs/adr/0030-forge-vertex-contract-in-two-stages.md` (neu).
- `tools/ci/unitPods.ts`: Hilfsfunktion `topUvRatio`, Plattentest darauf umgestellt, neuer Brückentest (9 Tests insgesamt).
- `STATE.PART3.md`: dieser Stand.

3A-1 (verifiziert): `src/game/forge/{geo,math,hinge,index}.ts`, `tools/ci/unitPods.ts`.

#### COMPLETED STEPS

- Checkpoint 3A-5d (Punkt 3 Rest, `roundNozzle` auf der Schmiede, nach `seg` gestaffelt, ab 24 genau die alte Dreieckszahl, 15 Aufrufer unverändert): verifiziert auf `c4523570bc81c9503cf9abbe6b55e0aaf44dc467`, `gates.sh` BESTANDEN (453 Modultests), `check:pods` ohne `UPDATE` grün bei **unveränderter** Baseline, Bildprobe Cinder, Cyclone, Codex WebGPU und WebGL2 ohne Fehler (kein sichtbarer Unterschied, gewollt), Gegenprobe mit echten Mutationen, Befund „Schlund verkehrt herum“ vor dem Commit gefunden und behoben.
- Checkpoint 3A-5c (Punkt 3 Rest, `cablePylon` auf der Schmiede, nach `seg` gestaffelt, Backen und Stifte alt, keine Schrauben, 17 Aufrufer): verifiziert auf `f413375aa73dfda159f664af8fe3a55f7f9f44bf`, `gates.sh` BESTANDEN (452 Modultests), Bildprobe Cinder, Cyclone, Codex WebGPU und WebGL2 ohne Fehler (kein erkennbarer Unterschied bei 1280 × 720, Gewinn nicht belegt), Gegenprobe mit echten Mutationen (alter Test hatte eine Lücke bei der Verjüngungsrichtung, neuer Test schließt sie). Gasvaro Ultra mit Anbausatz 249.336 von 250.000.
- Checkpoint 3A-5b (Punkt 3 Rest, `couplers` auf der Schmiede, nach `seg` gestaffelt, Schrauben ab 40, 13 Aufrufer): verifiziert auf `51bdd5787d4fc7f715432015daf43fd686a4edd3`, `gates.sh` BESTANDEN (451 Modultests), Bildprobe Cyclone, Vanta, Codex WebGPU und WebGL2 ohne Fehler (Gewinn im Bild: rundere Form, Schrauben nicht einzeln erkannt). 3A selbst **nicht** abgeschlossen.
- Checkpoint 3A-5a (Punkt 3 Rest, erster Triebwerksteil `bellyStrip` auf der Schmiede, nach `seg` gestaffelt, plus Harness-Ansicht `under`): verifiziert auf `a51d1baf7335ed50e94c80c57dc7f340de7db1f7` (Produktcode schon auf `f2adcd9976bd2d6f18ef02a8153d11559f82f13b`), `gates.sh` BESTANDEN beide Male (All 450 unit checks passed), Bildprobe Cyclone und Volt WebGPU und WebGL2 ohne Fehler, Gewinn im Bild klein. 3A selbst **nicht** abgeschlossen.
- Checkpoint 3A-4b (Punkt 4 Rest, Mittelstufe der Gegner geschaltet, 48 bis 80 m): verifiziert auf `be507a48a36f413a69b05aa3450edf259736374e`, `gates.sh` BESTANDEN (449 Modultests), Lauf im echten Spiel ohne Fehler, Bildprobe Cinder WebGPU und WebGL2 (19 bis 24 % weniger abweichende Pixel als die Fernstufe). Punkt 4 damit erledigt, 3A insgesamt **nicht** (Rest von Punkt 3 und Punkt 5).
- Checkpoint 3A-4 (Punkt 4 Rest, mittlere Gegnerstufe gebaut und gemessen, **nicht geschaltet**): verifiziert auf `f31fb3db49e8d7554ec1127011d14be42a87a35a`, `gates.sh` BESTANDEN (449 Modultests). Das Einschalten (3A-4b) ist **nicht** Teil davon und noch offen.
- Checkpoint 3A-1 (Punkte 1 und 2): verifiziert auf `5b34fb08b346d2b535d52ce44fcdded8085675d3`, `gates.sh` BESTANDEN.
- Checkpoint 3A-3 (Punkt 4 erste Hälfte, vierte Detailstufe des Spielerpods): verifiziert auf `ff3b106ed26faf4463f442f5b14e673cda17f5b0`, `gates.sh` BESTANDEN (448 Modultests), Bildprobe WebGPU und WebGL2 ohne Fehler.
- Checkpoint 3A-2 (Punkt 3, erste Scheibe): verifiziert auf `9cc1ccc9f24b2a6785629283d2da2516da9ded5e`, `gates.sh` BESTANDEN. **3A selbst ist nicht abgeschlossen** (Rest von Punkt 3, Punkte 4 und 5 offen).

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-26 19:17 | 3A-1 | Arbeitsbaum vor Commit | `ONLY='pods:' npm run check:unit` | PASS | `All 8 unit checks passed.` Gegenprobe: mit `three/webgpu` in `index.ts` schlägt der Wächter an (`1 FAILED, 7 passed`), danach zurückgesetzt |
| 2026-12-26 19:17 | 3A-1 | Arbeitsbaum vor Commit | `npx tsc --noEmit -p .` | PASS | Exit 0 |
| 2026-12-26 19:17 | 3A-1 | Arbeitsbaum vor Commit | `POD=cinder npm run check:pods` | PASS | cinder `ok`: hero q3 49 / 130272, Hülle 0.00, stale 0.03 (unverändert, Schmiede noch nicht eingebunden) |
| 2026-12-26 19:17 | 3A-1 | Arbeitsbaum vor Commit | `node tools/ci/bereiche.mjs teil3` | PASS | 0 fremde Dateien |
| 2026-12-26 19:31 | 3A-1 | `5b34fb08b346d2b535d52ce44fcdded8085675d3` | `bash tools/harness/gates.sh 5b34fb0` (CPU-Render-Rechner, Worktree des gepushten Commits) | PASS | `BESTANDEN 5b34fb0`: check exit 0 in 633 s (`All 445 unit checks passed`, `All tracks passed`, Net check passed), harness:build 0, build:web 0 (11 s), check:net 0 (HTTP 200), build 0 (16 s), keine geänderten Dateien |
| 2026-12-26 19:35 | 3A-2 | Arbeitsbaum vor Commit | `ONLY='pods:' npm run check:unit` | PASS | `All 9 unit checks passed.` Gegenprobe ohne UV-Umrechnung schlägt an (`uv area is in tiles: 5.76`), danach wiederhergestellt |
| 2026-12-26 19:35 | 3A-2 | Arbeitsbaum vor Commit | `npx tsc --noEmit -p .` | PASS | Exit 0 |
| 2026-12-26 19:35 | 3A-2 | Arbeitsbaum vor Commit | `npm run check:pods` (alle 26 Racer) | PASS | `All pods passed the audit`, Cinder unverändert: Ultra 55 Meshes / 151696 (+21424) |
| 2026-12-26 19:35 | 3A-2 | Arbeitsbaum vor Commit | `node tools/ci/bereiche.mjs teil3` | PASS | 9 Dateien, 9 eigene, 0 geteilte, 0 fremde |
| 2026-12-26 20:37 | 3A-3 | Arbeitsbaum vor Commit | `npx tsc --noEmit -p .` (CPU-Render-Rechner) | PASS | Exit 0 |
| 2026-12-26 20:37 | 3A-3 | Arbeitsbaum vor Commit | `ONLY='pods:' npm run check:unit` | PASS | `All 11 unit checks passed.` Gegenprobe: ohne `finally` in `withTess` schlägt der Test an (`after a throwing build: expected 82, got 130`), danach wiederhergestellt |
| 2026-12-26 20:37 | 3A-3 | Arbeitsbaum vor Commit | `npm run check:pods` (alle 26 Racer) | PASS | `All pods passed the audit`, 0 FAIL, Stufen 1 bis 3 gleich (Cinder 27.406 / 46.638 / 130.272), q4 Cinder 182.116, Gasvaro mit Anbausatz 414.182, Hülle höchstens 2 cm, überschüssige Hülle höchstens 3 cm. Davor ohne `HULL=write`: 8 Racer außerhalb der Hülle (Stufe 4), pauschaler Faktor: Gasvaro mit Anbausatz 604.642 über Budget, beides behoben |
| 2026-12-26 20:37 | 3A-3 | Arbeitsbaum vor Commit | `node tools/ci/bereiche.mjs teil3` | PASS | 14 Dateien, 12 eigene, 2 geteilte (`Game.ts`, `settings.ts`), 0 fremde |
| 2026-12-26 20:50 | 3A-3 | `ff3b106ed26faf4463f442f5b14e673cda17f5b0` | `bash tools/harness/gates.sh ff3b106` (CPU-Render-Rechner, Worktree des gepushten Commits) | PASS | `BESTANDEN ff3b106`: check exit 0 in 661 s (`All 448 unit checks passed`, `All tracks passed`, Net check passed), harness:build 0, build:web 0 (11 s), check:net 0 (HTTP 200), build 0 (16 s), keine geänderten Dateien |
| 2026-12-26 20:41 | 3A-3 | `ff3b106ed26faf4463f442f5b14e673cda17f5b0` | Bildprobe Cinder, `show(25, 1, q)` mit q 3 und 4, `tools/harness/out/pods.html`, AMD Radeon Pro VII, Chromium Vulkan, WebGPU und `?webgl` (GPU-Rechner) | PASS | Beide Backends ohne Konsolenfehler und ohne Seitenfehler. Je Bild 603.608 Dreiecke (q3) und 841.216 (q4), je 222 Zeichenaufrufe. Pixelvergleich q3 zu q4: 3.074 (WebGPU) und 3.174 (WebGL2) von 921.600 Pixeln über 8 % Abweichung, nur an Silhouetten (Einlaufring, Lüfterblätter, Konturen), keine Löcher, Farb- oder Beleuchtungsfehler. Kein Urteil über „sichtbar besser“: bei 1280 × 720 ist der Gewinn gering |
| 2026-12-26 19:49 | 3A-2 | `9cc1ccc9f24b2a6785629283d2da2516da9ded5e` | `bash tools/harness/gates.sh 9cc1ccc` (CPU-Render-Rechner, Worktree des gepushten Commits) | PASS | `BESTANDEN 9cc1ccc`: check exit 0 in 629 s (`All 446 unit checks passed`, `All tracks passed`, Net check passed), harness:build 0, build:web 0 (11 s), check:net 0 (HTTP 200), build 0 (15 s), keine geänderten Dateien |
| 2026-12-26 23:54 | 3A-4 | Arbeitsbaum vor Commit | `npx tsc --noEmit -p .` (CPU-Render-Rechner) | PASS | Exit 0, keine Meldung |
| 2026-12-26 23:54 | 3A-4 | Arbeitsbaum vor Commit | `ONLY='pods:' npm run check:unit` | PASS | `All 12 unit checks passed.` (11 + der neue Mittelstufen-Test) |
| 2026-12-26 23:56 | 3A-4 | Arbeitsbaum vor Commit | `npm run check:pods` (alle 26 Racer) | PASS | `All pods passed the audit`, EXIT=0, 26 × `ok`. Baseline-Spalten und `hero q4` unverändert, `rival mid` 3 Meshes, 6.896 (Manta) bis 28.630 (Gasvaro) Dreiecke, Cinder 11.670. Erster Lauf auf Cinder: 2 FAIL, weil meine Attribut-Prüfung `uv` am Klon des Fern-Glühens verbot (`distantExhaust` liest `uv`). Prüfung auf die Attribute des Fern-Glühens gestellt, danach grün |
| 2026-12-26 23:59 | 3A-4 | Arbeitsbaum vor Commit | `node tools/ci/bereiche.mjs teil3` | PASS | 0 fremde Dateien |
| 2026-12-27 00:10 | 3A-4 | `f31fb3db49e8d7554ec1127011d14be42a87a35a` | `bash tools/harness/gates.sh f31fb3d` (CPU-Render-Rechner, Worktree des gepushten Commits, Ergebnis in `/root/gates_f31fb3d.out`, in Sitzung 4 nachgelesen) | PASS | `BESTANDEN f31fb3db`: check exit 0 in 658 s (`All 449 unit checks passed`, `All tracks passed`, Net check passed), harness:build 0, build:web 0 (11 s), check:net 0 (HTTP 200), build 0 (16 s). Worktree sauber (`git status --short` leer), Remote-SHA per `ls-remote` = `f31fb3db49e8d7554ec1127011d14be42a87a35a` |
| 2026-12-27 00:21 | 3A-4b | Arbeitsbaum vor Commit | `npx tsc --noEmit -p .` (CPU-Rechner, Baum per rsync von hier) | PASS | `TSC_EXIT=0` |
| 2026-12-27 00:22 | 3A-4b | Arbeitsbaum vor Commit | `ONLY='pods:' npm run check:unit` | PASS | `All 12 unit checks passed.` (UNIT_EXIT=0) |
| 2026-12-27 00:24 | 3A-4b | Arbeitsbaum vor Commit | `npm run check:pods` (alle 26 Racer) | PASS | `All pods passed the audit`, PODS_EXIT=0, 26 × `ok` |
| 2026-12-27 00:24 | 3A-4b | Arbeitsbaum vor Commit | `node tools/ci/bereiche.mjs teil3` | PASS | 20 Dateien, 18 eigene, 2 geteilte, 0 fremde |
| 2026-12-27 00:23 | 3A-4b | Arbeitsbaum vor Commit (HEAD `d00e832` + 6 geänderte Dateien, byte-gleich zum GPU-Rechner) | Bildprobe Cinder mit `lodView`, `/root/pw/probe_mid80.mjs webgpu\|webgl` und `probe_mid.mjs webgpu`, AMD Radeon Pro VII, Chromium Vulkan, 1280 × 720 (GPU-Rechner) | PASS mit Grenzen | Keine Seiten- und keine Konsolenfehler (nur `renderAsync() has been deprecated`). Mittelstufe 19 bis 24 % weniger abweichende Pixel als die Fernstufe, WebGPU und WebGL2 gleich. Im Bild: Klappen verschwinden und Farbsprung bei 48 m, Flimmern bei 105 m (siehe PROBLEMS/LIMITS). Nur Cinder |
| 2026-12-27 00:24 | 3A-4b | Arbeitsbaum vor Commit | Bauzeit `assembleRival` für 26 Gegner mit und ohne `withMid`, Node, Median aus 5 Läufen (CPU-Rechner, Skript in `tools/ci/out/`, nicht im Repo) | Messwert, kein Test | Stufe 2: 225 → 289 ms, Stufe 3: 549 → 835 ms |
| 2026-12-27 00:37 | 3A-4b | `be507a48a36f413a69b05aa3450edf259736374e` | `bash tools/harness/gates.sh be507a4` (CPU-Render-Rechner, Worktree des gepushten Commits, `/root/gates_be507a4.out`) | PASS | `BESTANDEN be507a48`: check exit 0 in 670 s (`All 449 unit checks passed`, `All tracks passed`, Net check passed), harness:build 0, build:web 0 (12 s), check:net 0 (HTTP 200), build 0 (17 s). Worktree vorher sauber, HEAD = Remote-SHA |
| 2026-12-27 00:28 | 3A-4b | `be507a48a36f413a69b05aa3450edf259736374e` | Lauf im echten Spiel: `/root/live_check.sh` (GPU-Rechner): `build.mjs game`, `LIVE_GPU=1 live.mjs start "engine=next&fast&tex=256" 960x540`, `shot boonta start`, Gegner per `eval` auf 35 / 60 / 100 m, Sichtbarkeit von `body.children[0..2]`, `log` | PASS mit Grenzen | WebGPU auf der Radeon Pro VII, Strecke in 21 s geladen, 3 Pods (2 Gegner), `hasMid` wahr. Je Abstand genau eine Stufe sichtbar: 35 m nur `mid`, 60 m und 100 m nur `far`. Konsolenprotokoll: nur zwei Info-Zeilen (`[load]`, `[post]`), keine Warnungen oder Fehler. Bilder bei 35 und 60 m ohne Darstellungsfehler. **Grenzen:** Gegner nur etwa 50 px groß (Feindetails nicht beurteilbar); Mittelstufe schon bei 35 m, weil `podDetail` im Preset `fast` die Entfernungen verkürzt (Schwelle liegt zwischen 0,44 und 0,73 mal Standard, nicht direkt ausgelesen); Gegner per `eval` platziert, kein fahrendes Rennen, kein Bremsen im Spiel |
| 2026-12-27 01:32 | 3A-5a | Arbeitsbaum vor Commit | `npx tsc --noEmit -p .` (CPU-Rechner, Baum per rsync von hier) | PASS | Exit 0 |
| 2026-12-27 01:32 | 3A-5a | Arbeitsbaum vor Commit | `ONLY='pods:' npm run check:unit` | PASS | `All 13 unit checks passed.` (12 + der neue Stufen-Test) |
| 2026-12-27 01:32 | 3A-5a | Arbeitsbaum vor Commit | `npm run check:pods` (alle 26 Racer), Baseline noch alt | FAIL, erwartet | 12 Abweichungen (Cyclone, Halo, Volt, Vanta je Spieler q2, q3, Gegner q3 nah), alle anderen 22 Racer `ok`, Hülle 0,00. Erster Versuch davor (alle Stufen mit Schrauben): 20 Abweichungen, Gegner q2 +36 %, verworfen und nach `seg` gestaffelt |
| 2026-12-27 01:36 | 3A-5a | Arbeitsbaum vor Commit | `UPDATE=write npm run check:pods`, danach `npm run check:pods` | PASS | `All pods passed the audit`, Exit 0. `git diff` von `pods-baseline.json`: 4 Zeilen, 12 Zahlen, sonst nichts |
| 2026-12-27 01:40 | 3A-5a | Arbeitsbaum vor Commit | `node tools/ci/bereiche.mjs teil3` | PASS | teil3 gegen origin/Claude_part3_base (e9873cb): 24 Dateien, 22 eigene, 2 geteilte, 0 fremde
| 2026-12-27 01:50 | 3A-5a | `f2adcd9976bd2d6f18ef02a8153d11559f82f13b` | `bash tools/harness/gates.sh f2adcd9` (CPU-Rechner, Worktree des gepushten Commits, `/root/gates_f2adcd9.out`) | PASS | `BESTANDEN f2adcd99`: check exit 0 in 663 s (`All 450 unit checks passed`, `All tracks passed`, Net check passed), harness:build 0, build:web 0 (12 s), check:net 0 (HTTP 200), build 0 (16 s). Worktree vorher sauber, HEAD = Remote-SHA |
| 2026-12-27 01:44 | 3A-5a | `f2adcd9976bd2d6f18ef02a8153d11559f82f13b` (Produktcode) | Bildprobe Unterseite Cyclone (10) und Volt (13): `show(idx, 1, 3, { under: true })`, nachher = Baum `f2adcd9` plus `under`, vorher = Worktree `ef00ba2` plus dieselbe `pods.ts`; AMD Radeon Pro VII, Chromium Vulkan, 1280 × 720, WebGPU und `?webgl` (GPU-Rechner, `/root/pw/probe_under.mjs`) | PASS mit Grenzen | Beide Backends und Racer: keine Konsolen- und Seitenfehler, gleiche Zeichenaufrufe (Cyclone 182, Volt 177), Dreiecke je Bild (4 Ansichten) +21.864 (361.362 → 383.226, 399.170 → 421.034). 2.381 bis 2.456 von 921.600 Pixeln (0,26 %) weichen über 8 % ab. Im 5fach vergrößerten Ausschnitt (Cyclone, Zelle 1): Platte und Streifen an gleicher Stelle, am Plattenrand eine Reihe kleiner dunkler Punkte (Schraubenköpfe), die vorher fehlt; keine Löcher, Farb- oder Lichtfehler. **Grenzen:** Gewinn bei 1280 × 720 kaum sichtbar, nur zwei Racer, nur zwei Zellen beurteilt, die `under`-Ansicht lag beim Probelauf noch nicht im Repo (kam im Folgecommit) |
| 2026-12-27 02:03 | 3A-5a (Harness) | `a51d1baf7335ed50e94c80c57dc7f340de7db1f7` | `bash tools/harness/gates.sh a51d1ba` (CPU-Rechner, Worktree des gepushten Tips, `/root/gates_a51d1ba.out`) | PASS | `BESTANDEN a51d1ba`: check 0 (662 s), harness:build 0 (1 s), build:web 0 (11 s), check:net 0 (1 s), build 0 (16 s); `All 450 unit checks passed`. Worktree vorher sauber, HEAD = Remote-SHA |
| 2026-12-27 02:39 | 3A-5b | Arbeitsbaum vor Commit | `npx tsc --noEmit -p .` (CPU-Rechner, Baum per rsync von hier) | PASS | `TSC_EXIT=0` |
| 2026-12-27 02:39 | 3A-5b | Arbeitsbaum vor Commit | `ONLY='pods:' npm run check:unit`, erster Lauf | FAIL, Testfehler | `s 0.55, seg 24: triangles 160 / 288 / 160`: meine Grenze für den Ring stand auf 260, `MB.torus` erzwingt mindestens 6 Rohrsegmente (288 richtig). Grenze im Test korrigiert, Code unverändert |
| 2026-12-27 02:41 | 3A-5b | Arbeitsbaum vor Commit | `ONLY='pods:' npm run check:unit` | PASS | `All 14 unit checks passed.` (13 + der Kupplungstest) |
| 2026-12-27 02:40 | 3A-5b | Arbeitsbaum vor Commit | `npm run check:pods` (alle 26 Racer), Baseline noch alt | FAIL, erwartet | nur Baseline-Abweichungen der 13 Racer mit `couplers` (q2, q3, Gegner q3 nah); kein Budget-, Hüllen- oder Maßfehler |
| 2026-12-27 02:43 | 3A-5b | Arbeitsbaum vor Commit | `UPDATE=write npm run check:pods`, danach `npm run check:pods` | PASS | `All pods passed the audit`, Exit 0 beide Male. `git diff` der Baseline: 13 Zeilen; Python-Vergleich: in den 13 Zeilen nur q2, q3, Gegner q3 geändert, die anderen 13 Zeilen gleich, Meshzahlen gleich, Hülle 0,00 |
| 2026-12-27 02:44 | 3A-5b | Arbeitsbaum vor Commit | Gegenprobe: `-sd * HALF` → `sd * HALF` in `couplers`, `ONLY='pods:' npm run check:unit`, dann Datei zurück | PASS | Test schlägt an (`1 unit check(s) FAILED, 13 passed`), danach `diff` gegen die Sicherung leer |
| 2026-12-27 02:49 | 3A-5b | Arbeitsbaum vor Commit | `node tools/ci/bereiche.mjs teil3` | PASS | 29 Dateien, 27 eigene, 2 geteilte (alt), 0 fremde |
| 2026-12-27 02:46 | 3A-5b | Arbeitsbaum (Produktcode wie `51bdd57`) | Bildprobe `show(idx, 1, q, { flank: true })`, Cyclone 10, Vanta 15, Codex 16, q2 und q3, vorher `e2fc222` (+ gleiche `pods.ts`) gegen nachher, WebGPU und `?webgl`, AMD Radeon Pro VII, Chromium Vulkan, 1280 × 720 (GPU-Rechner, `/root/pw/probe_flank.mjs`) | PASS mit Grenzen | Alle acht Läufe ohne Konsolen- und Seitenfehler, gleiche Zeichenaufrufe (q3 174 / 103 / 88, q2 166 / 98 / 86). Dreiecke je Blatt q3: Cyclone 367.750 → 396.326, Vanta 235.356 → 280.220, Codex 253.060 → 271.588. Pixel über 8 %: q3 WebGPU 87 / 2.891 / 2.838 (enthält die animierte Fahne, obere Grenze). Im 4fach-Ausschnitt (Vanta) Gehäuse rund statt kantig, Flanschstufe, glatterer Ring, runde Kuppel, keine Löcher oder Farbfehler. **Grenzen:** nur Vanta im Ausschnitt beurteilt, Schrauben im Bild nicht einzeln zu erkennen, Cyclone kaum im Bild |
| 2026-12-27 03:04 | 3A-5b | `51bdd5787d4fc7f715432015daf43fd686a4edd3` | `bash tools/harness/gates.sh 51bdd57` (CPU-Rechner, Worktree des gepushten Commits, `/root/gates_51bdd57.out`) | PASS | `BESTANDEN 51bdd578`: check exit 0 in 662 s (`All 451 unit checks passed`, `All tracks passed`, Net check passed), harness:build 0 (1 s), build:web 0 (11 s), check:net 0 (HTTP 200), build 0 (16 s). Worktree vorher sauber, HEAD = Remote-SHA |
| 2026-12-27 04:17 | 3A-5c | Arbeitsbaum vor Commit (HEAD `cd9fec2` + 11 Dateien aus dem gesicherten Patch, per rsync, `git status` auf CPU-Rechner und hier gleich) | `npx tsc --noEmit -p .` (CPU-Rechner) | PASS | `TSC_EXIT=0` |
| 2026-12-27 04:17 | 3A-5c | Arbeitsbaum vor Commit | `ONLY='pods:' npm run check:unit` (Test noch ohne Endringblock) | PASS | `All 15 unit checks passed.` |
| 2026-12-27 04:18 | 3A-5c | Arbeitsbaum vor Commit | `npm run check:pods` (alle 26 Racer), **ohne** `UPDATE`, gegen die in Sitzung 6 geschriebene Baseline | PASS | `All pods passed the audit`, `PODS_EXIT=0`, 26 × `ok`, 0 FAIL, Hülle höchstens 0,00, `stale` höchstens 0,03. Gasvaro Ultra mit Anbausatz 249.336 (Budget 250.000), Stufe 4 415.394 (Budget 500.000) |
| 2026-12-27 04:18 | 3A-5c | Arbeitsbaum vor Commit | `node tools/ci/bereiche.mjs teil3` | PASS | gegen origin/Claude_part3_base (e9873cb): 31 Dateien, 29 eigene, 2 geteilte (alt), 0 fremde |
| 2026-12-27 ca. 04:21 | 3A-5c | Arbeitsbaum vor Commit | Gegenprobe 1: `-HALF` → `HALF` in `steel.at(0, y, z, 0, 0, …)`, `ONLY='pods:' npm run check:unit`, dann Datei zurück | FAIL (der Beweis), Ursache bekannt | Tests blieben grün (`All 15 unit checks passed.`): die Mutation ist wirkungslos, `rz` dreht in der Schmiede nur das Vieleck um die Achse z, bei 10 und 20 Seiten dasselbe Vieleck. Kein Befund am Produktcode; Lehre im NEXT STEP |
| 2026-12-27 ca. 04:24 | 3A-5c | Arbeitsbaum vor Commit | Test-Entwurf mit vier Scheiben entlang der Achse, korrekter Code | FAIL, Testfehler | `the old part has points in all four slabs: -1.000,…`: der alte Zylinder hat nur zwei Eckpunktringe, die mittleren Scheiben sind leer, die Ränder fielen durch Rundung heraus. Test auf die zwei Endringe (2 cm Fenster) umgestellt, Code unverändert |
| 2026-12-27 04:27 | 3A-5c | Arbeitsbaum vor Commit | Gegenprobe 2 (echte Mutationen) auf dem CPU-Rechner: A korrekt, B Hülsenradien `ra`/`rb` vertauscht, C Schwanzradien `r0`/`r1` vertauscht, D wie B mit dem **alten** Test (ohne Endringblock), E wiederhergestellt; je `ONLY='pods:' npm run check:unit` | PASS | A grün (15); B schlägt an (`gland: radius at the end z -0.730 is 0.156 against old 0.124`); C schlägt an (`tail: radius at the end z -0.890 is 0.101 against old 0.074`); D **bleibt grün** (Lücke des alten Tests belegt); E grün, `diff` gegen die Sicherung leer |
| 2026-12-27 04:28 | 3A-5c | Arbeitsbaum vor Commit (Test mit Endringblock) | `ONLY='pods:' npm run check:unit` und `npx tsc --noEmit -p .` (CPU-Rechner) | PASS | `All 15 unit checks passed.`, `TSC_EXIT=0` |
| 2026-12-27 03:09 (Sitzung 6), ausgewertet ca. 04:19 | 3A-5c | Arbeitsbaum wie dieser Commit (`/root/podracer` auf dem GPU-Rechner, `git diff` byte-gleich zum gesicherten Patch; vorher = `/root/podracer_before` = `cd9fec2` + dieselbe `pods.ts`) | Bildprobe `show(idx, 1, q, { pylon: true })`, Cinder 25, Cyclone 10, Codex 16, WebGPU q3 und q2, WebGL2 q3, AMD Radeon Pro VII, Chromium Vulkan, 1280 × 720 (`/root/pw/probe_pylon.mjs`) | PASS mit Grenzen | Alle sechs Läufe ohne Konsolen- und Seitenfehler, gleiche Zeichenaufrufe (q3 113 / 172 / 106, q2 107 / 167 / 102). Dreiecke je Bild q3 +1.660 / +2.660 / +1.660. Montage vorher/nachher (WebGPU q3) angesehen: Cinder Pylon gleich platziert, keine Löcher oder Farbfehler, kein erkennbarer Unterschied; Cyclone Pylon kaum im Bild. **Grenzen:** Codex nicht angesehen, keine Pixelzählung, WebGL2 q2 nicht gelaufen, sichtbarer Gewinn nicht belegt |
| 2026-12-27 04:35 | 3A-5c | `f413375aa73dfda159f664af8fe3a55f7f9f44bf` | Push: `git push origin <Branch>`, dann `git ls-remote origin refs/heads/<Branch>` gegen `git rev-parse HEAD` | PASS | beide `f413375aa73dfda159f664af8fe3a55f7f9f44bf` |
| 2026-12-27 04:42 | 3A-5c | `f413375aa73dfda159f664af8fe3a55f7f9f44bf` | `bash tools/harness/gates.sh f413375` (CPU-Rechner, Worktree des gepushten Commits, `/root/gates_f413375.out`, gestartet 04:30) | PASS | `BESTANDEN f413375a`: check exit 0 in 675 s (`All 452 unit checks passed`, `All tracks passed`, Net check passed), harness:build 0 (1 s), build:web 0 (12 s), check:net 0 (HTTP 200), build 0 (18 s). Keine Zeile „geänderte Dateien“, Worktree des Commits sauber |
| 2026-12-27 04:35 | 3A-5d | Arbeitsbaum vor Commit (HEAD `f413375` + 3 Dateien, per rsync) | Messskript (Wegwerf, `/root/dbg_nozzle.ts`, nicht im Repo): altes Teil inline gegen `roundNozzle`, je Stufe 24 und 40 und je Eimer: Dreiecke, Konsistenz Windung gegen Normalen, signiertes Volumen, mittlere Normale, Hüllquader | PASS nach Korrektur | Erster Lauf: Dreiecke gleich in allen Eimern und Stufen 14 bis 64, aber **Schlund verkehrt herum** (Volumen 0,380 → −0,380, nz −0,824 → +0,793). Profilrichtung umgekehrt, danach 0,380 → 0,380, nz −0,824 → −0,762, Hüllquader höchstens 3,5 mm |
| 2026-12-27 04:38 | 3A-5d | Arbeitsbaum vor Commit | Gegenprobe: A korrekt, B Schlundprofile in falscher Richtung, C Rand-Torus mit 8 statt 6 Rohrsegmenten, D wiederhergestellt; je `ONLY='pods:' npm run check:unit`, dann `npx tsc --noEmit -p .` | PASS | A `All 16 unit checks passed.`; B schlägt an (`dark signed volume -0.3798 against old 0.3798 (ratio -1.000)`); C schlägt an (`steel triangles: expected 288, got 384`); D grün, `diff` leer, `TSC_EXIT=0` |
| 2026-12-27 04:37 | 3A-5d | Arbeitsbaum vor Commit | `npm run check:pods` (alle 26 Racer), **ohne** `UPDATE` | PASS | `All pods passed the audit`, `PODS_EXIT=0`, 26 × `ok`; die Baseline ist **unverändert** und stimmt, also gleiche Dreieckszahlen; Gasvaro Ultra mit Anbausatz 249.336 |
| 2026-12-27 04:37 | 3A-5d | Arbeitsbaum vor Commit | `node tools/ci/bereiche.mjs teil3` | PASS | 32 Dateien, 30 eigene, 2 geteilte (alt), 0 fremde |
| 2026-12-27 04:39 | 3A-5d | Arbeitsbaum wie dieser Commit (`/root/podracer` GPU-Rechner per rsync; vorher = `/root/podracer_before` = `f413375` + dieselbe `pods.ts`) | Bildprobe `show(idx, 1, q, { nozzle: true })`, Cinder 25, Cyclone 10, Codex 16, WebGPU q3 und q2, WebGL2 q3, AMD Radeon Pro VII, Chromium Vulkan, 1280 × 720 (`/root/pw/probe_nozzle.mjs`) | PASS mit Grenzen | 12 Läufe ohne Konsolen- und Seitenfehler, Dreiecke und Zeichenaufrufe vorher = nachher (q3 485.920 / 150, 417.504 / 190, 390.644 / 157). Pixel über 8 % (WebGPU q3, von 921.600): 620 / 745 / 391 (enthält Flamme und Blitz, obere Grenze). Montage Cinder und Cyclone angesehen: gleich platziert und ausgerichtet, keine Löcher oder Farbfehler. **Grenzen:** Codex nicht angesehen, WebGL2 q2 nicht gelaufen, kein sichtbarer Gewinn (gewollt) |
| 2026-12-27 04:44 | 3A-5d | `c4523570bc81c9503cf9abbe6b55e0aaf44dc467` | Push: `git push origin <Branch>`, dann `git ls-remote origin refs/heads/<Branch>` gegen `git rev-parse HEAD` | PASS | beide `c4523570bc81c9503cf9abbe6b55e0aaf44dc467` |
| 2026-12-27 05:12 | 3A-5e | Arbeitsbaum vor Commit (lokal, Node 20) | `ONLY='pods:' npm run check:unit`, erster Lauf mit meinem Test | FAIL, Testfehler | `stage 40, chrome r 0.818 w 0.061 n 24: 528 triangles against the old 144`: meine Obergrenze 3,2 × war falsch (12 Zeilen = 22 n gegen 6 n = 3,67 ×), nicht der Code. Grenze auf 3,7 × (Ultra) gesetzt |
| 2026-12-27 05:20 | 3A-5e | Arbeitsbaum vor Commit (erster Entwurf, Schutzzeilen ab 24) | `npm run check:pods` ohne `UPDATE` | FAIL, Budget | `nautil: player triangles on "Hoch" = 71470, budget 70000` (dazu 9 Baseline-Abweichungen). Ursache: zwei Triebwerke je Racer (56 Ringe bei Nautil) nicht eingerechnet. Behoben: auf Hoch 6 Zeilen, Schutzzeilen und Viertelkreis erst ab 40 |
| 2026-12-27 05:28 | 3A-5e | Arbeitsbaum vor Commit | Gegenprobe (echte Mutationen, lokal): A korrekt, B Profilliste umgedreht, C Zylinderradius der Fase −2 cm, D Viertelkreis weggelassen, E untere Fase am falschen Rand, F wiederhergestellt; je `ONLY='pods:' npm run check:unit` | PASS | A grün (17); B schlägt an (`signed volume -0.0688 against old 0.0693 (ratio -0.994)`); C (`triangles against their normals: expected 0, got 80`); D (`profile rows: expected 10, got 8`); E (`z extent 0.2792..0.3130 against old 0.2870..0.3130`); F grün, `diff` leer gegen die Sicherung |
| 2026-12-27 05:35 | 3A-5e | Arbeitsbaum vor Commit | `ONLY='pods:' npm run check:unit` und `npx tsc --noEmit -p .` | PASS | `All 17 unit checks passed.`, `TSC_EXIT=0` |
| 2026-12-27 05:37 | 3A-5e | Arbeitsbaum vor Commit | `npm run check:pods` ohne `UPDATE`, dann `UPDATE=write npm run check:pods` | PASS nach Baseline | Vor dem Schreiben nur 9 Baseline-Abweichungen (3 Racer × Hoch, Ultra, Gegner Ultra), kein Budget- und kein Hüllenfehler; nach `UPDATE=write` `All pods passed the audit`; `git diff` der Baseline: genau 3 Zeilen. Nautil Hoch 63.406 von 70.000 |
| 2026-12-27 05:39 | 3A-5e | Arbeitsbaum vor Commit | `node tools/ci/bereiche.mjs teil3` | PASS | 33 Dateien, 31 eigene, 2 geteilte (alt), 0 fremde |
| 2026-12-27 THIS | 3A-5e | `THIS` | Push: `git push origin <Branch>`, dann `git ls-remote origin refs/heads/<Branch>` gegen `git rev-parse HEAD` | PENDING | |
| 2026-12-27 THIS | 3A-5e | `THIS` | `bash tools/harness/gates.sh <sha>` (CPU-Rechner, Worktree des gepushten Commits, `/root/gates_<sha>.out`) | PENDING | |
| 2026-12-27 THIS | 3A-5e | Arbeitsbaum wie dieser Commit (GPU-Rechner) | Bildprobe `show(idx, 1, q, { rings: true })`, GPT-01 19, Silex 20, Nautil 21, WebGPU q3 und q2, WebGL2 q3, vorher gegen nachher (`/root/rings_all.sh`) | PENDING | |
| 2026-12-27 04:56 | 3A-5d | `c4523570bc81c9503cf9abbe6b55e0aaf44dc467` | `bash tools/harness/gates.sh c452357` (CPU-Rechner, Worktree des gepushten Commits, `/root/gates_c452357.out`, gestartet 04:44) | PASS | `BESTANDEN c4523570`: check exit 0 in 669 s (`All 453 unit checks passed`, `All tracks passed`, Net check passed), harness:build 0 (1 s), build:web 0 (12 s), check:net 0 (HTTP 200), build 0 (17 s). Baum auf dem CPU-Rechner vorher und nachher sauber (`git status --short` leer, HEAD = gepushter Commit) |

## PROBLEMS/LIMITS

- **3A-5e, Reserve:** Nautil steht auf Hoch bei **63.406 von 70.000** (6.594 Reserve, vorher 11.266), GPT-01 bei 50.734 (19.266), Silex bei 42.410 (27.590). Nautil trägt 56 Flanschringe (2 Triebwerke × 28), jede weitere Rohrleitung oder Flosse dort muss gerechnet werden. Spieler Ultra: Nautil 128.796, mit Anbausatz 149.724 von 250.000; Gegner Ultra nah 60.020 von 100.000. Gasvaro (664 Reserve auf Ultra mit Anbausatz) ist von 3A-5e nicht berührt.
- 3A-5e: **Der sichtbare Gewinn ist klein.** Fasen bis 12 mm an Ringen von 2,6 bis 51 cm Breite zeigen sich bei 1280 × 720 kaum, `tint` und `mask` (Kantenmarken) wirken erst mit 3B. Materialwahl (`glow` → `MAT.heat`, `hull` → `MAT.ivory`) ist eine Annahme für 3B. Auf Hoch (24 bis 39) fehlen die Schutzzeilen: der Schatten verläuft an den Fasen über die Fläche (rechnerisch bis rund 10° Normalenneigung am Flächenrand, bei schmalen Ringen bis rund 23° auf dem Zylinder); im Bild noch nicht beurteilt.
- 3A-5e (Verlauf, behoben): meine Testobergrenze für Ultra (3,2 ×) war falsch, der Code richtig; der erste Entwurf sprengte das Nautil-Budget (siehe CHECKS). Kein Test lief je auf dem verworfenen Stand im Remote.
- 3A-5d: Der Umbau ist dreiecksneutral und im Bild **nicht** besser; Wert erst mit 3B (Brücke verwirft `tint` und `mask`). Materialwahl (`burnt`, `heat`, `steel`, `copper`) und Kantenmarken sind Annahmen für 3B, nicht im Bild geprüft. Codex nicht angesehen, WebGL2 q2 nicht gelaufen. Glühscheibe und Injektorring blieben alt (Schmiede-Zylinder wäre etwa das Vierfache an Dreiecken).
- **3A-5c, Reserve fast aufgebraucht:** Gasvaro Spieler Ultra mit Anbausatz steht nach `cablePylon` bei **249.336 von 250.000** Dreiecken (664 Reserve, vorher 247.584). Die nächsten Teile (`roundNozzle`, `cryofan`, `triad`, `gyre`) müssen auf Gasvaro fast dreiecksneutral sein oder das Budget wird **nicht** angehoben (PLAN 3A Punkt 5 verlangt neue Budgets nur für neue Stufen). Hoch: Aurora steht bei 118,5 % von 120 %. Erst rechnen, dann bauen.
- 3A-5c: **Gewinn im Bild nicht belegt.** Geprüft sind Zahlen, Hülle, Modultest mit echter Gegenprobe, Audit und eine Bildprobe ohne Fehler (Cinder gleich platziert, Cyclone Pylon kaum im Bild, Codex nicht angesehen, WebGL2 q2 nicht gelaufen). Der Gewinn ist eine etwas rundere Hülse und ein runderer Kragen; er zeigt sich eher im Hangar (3N). `tint` und `mask` wirken wie bei 3A-5a und 3A-5b erst mit 3B.
- 3A-5c (Verlauf): Die Arbeit lag in Sitzung 6 nur auf dem GPU-Rechner (nie committet) und wurde in Sitzung 7 gesichert. Die Prüfläufe des Vorgängers wurden **nicht** übernommen, alles lief neu. Die erste Gegenprobe (`±HALF`) war wirkungslos, der erste Test-Entwurf mit vier Scheiben falsch; beides behoben, siehe CHECKS. Die Zahl der Dreiecke je Bild im Harness stimmt nicht einfach mit dem Audit je Aufbau überein (Sichtkegel, Schadensstand), nicht untersucht.
- **Budgets bremsen Triebwerksteile (3A-5c):** Spieler „Hoch“ ist auf 1,2 × die Zahlen vor Teil 3 gedeckelt (Aurora steht schon bei 118,5 %, Gasvaro, Aldo, Odo, Elana knapp darunter), Spieler Ultra mit Anbausatz liegt bei Gasvaro (sechs Triebwerke) bei rund 247.600 von 250.000. Jedes weitere Triebwerksteil muss fast dreiecksneutral bleiben; Zahlen im NEXT STEP. Die Grenzen anzuheben ist nicht vorgesehen (PLAN 3A Punkt 5 verlangt neue Budgets für **neue** Stufen).
- Render-Rechner: Der Eingangsrechner `connect0.k-obs.com` weist bei vielen schnellen Anmeldungen Verbindungen ab (`kex_exchange_identification: Connection reset by peer`, `banner exchange` Timeout), auch beide Ports gleichzeitig. Hilft: Pause von 20 bis 60 s, Wiederholung, wenige größere SSH-Aufrufe statt vieler kleiner (Gates laufen als `setsid nohup` weiter).
- 3A-5b: Geprüft sind Zahlen, Hülle, Modultest mit Gegenprobe, Audit und eine Bildprobe an Cyclone, Vanta und Codex (siehe CHECKS); die übrigen 10 Racer mit `couplers` nur per Audit. Der sichtbare Gewinn ist die rundere Form des Gehäuses und der Kuppel; **die sechs Schrauben je Flanke sind im Bild nicht einzeln erkannt** (nur im Modultest belegt). Spieler q3 wächst um +5,2 bis +14,6 % (Schrauben, feinere Ringe), Budget 250.000 und 500.000 bleiben unberührt. Falls das für Gegner auf Stufe 3 zu viel ist, ist die Stellschraube die Schraubenzahl (heute 6 je Flanke) in `couplers`.
- 3A-5b: `tint` und `mask` der Schmiede wirken wie bei 3A-5a erst mit 3B. Die Kuppel nutzt `MAT.lampTeal` (Lampenkanal 0), das ist eine Annahme für 3B und noch nicht im Bild geprüft.
- 3A-5b (Verlauf, behoben): Erster Testlauf scheiterte an meiner Ringgrenze (260 statt 288), nicht am Code. Erste Bildausschnitte nach der Abweichungsbox zeigten nur die animierte Abgasfahne und wurden verworfen.
- 3A-5a: Geprüft sind Zahlen, Hülle, Modultests, Pflichtprüfungen und eine Bildprobe an Cyclone und Volt (siehe CHECKS); die 22 anderen Racer und die Halo/Vanta-Bilder sind nur per Audit geprüft. Die Schrauben sitzen an der Unterseite und sind von oben nie, von der Seite kaum zu sehen; der Gewinn zeigt sich im Hangar und bei niedrigen Kameras. Der Cinder (Musterstück 3MZ) benutzt `bellyStrip` nicht, seine Zahlen sind unverändert.
- 3A-5a: `tint` und `mask` der Schmiede wirken erst mit 3B (Brücke wirft sie weg, ADR 0030). `MAT.iron` / `steel` / `repulsor` sind für Stufe 2 des Vertex-Vertrags gewählt, heute ohne Wirkung im Bild.
- 3A-5a (Verlauf, behoben): Erster Versuch mit Schrauben in jeder Stufe sprengte die Dreieckszahl kleiner Gegner (+36 %), verworfen, nach `seg` gestaffelt. Kein Test lief je auf dem verworfenen Stand im Remote.
- 3A-4b: Die Mittelstufe ist **eingeschaltet** (48 bis 80 m). Sie ist statisch: Klappen, Blätter, Binder, Ruß, Schadensteile (`partsSwitch`), Flammen, Düsenblätter und Lampen fehlen, die Farben von Stahl, Kupfer, Chrom, Karbon, Anzug und Haut sind geschätzte Flachfarben. **Im Bild gesehen (Cinder, `lodView`):** ausgefahrene Bremsklappen und Lenkausschläge verschwinden bei 48 m, die Mittelstufe ist heller als das Nahmodell. Der Sprung ist kleiner als der zur Fernstufe (19 bis 24 % weniger abweichende Pixel), aber nicht weg. Behebung: Hüllenmaterial in 3B, Klappen nur mit einer animierten Mittelstufe (nicht geplant). Bei 105 m flimmert die Mittelstufe, deshalb endet sie bei 80 m.
- 3A-4b: **Nur Cinder ist im Bild geprüft**, die 25 anderen Racer nur per Audit. Der Spiel-Lauf ist **gelaufen** (siehe CHECKS), aber mit per `eval` platziertem Gegner und kleinem Bild, nicht als fahrendes Rennen. Die Bauzeit der Gegner steigt beim Laden (26 Gegner: +64 ms auf Stufe 2, +286 ms auf Stufe 3, nur Geometrie in Node gemessen, ohne Materialien und Meshes im Browser). Im Spiel ist die Ladezeit der Strecke (Boonta, GPU-Rechner) 21 s gesamt, davon Pods 1.021 ms; ein Vorher-Wert ohne Mittelstufe wurde nicht gemessen.
- 3A-4b-Herkunft: Der Code lag nur auf dem GPU-Rechner. Künftig Arbeit auf den Rechnern **immer** vor Sitzungsende committen und pushen (die Rechner haben keinen Zugang zum Remote, der Agentenrechner holt per `ssh … 'git diff'` zurück).
- 3A-4 (Verlauf): Die Mittelstufe wurde in 3A-4 nur gebaut und gemessen. Der Audit prüft Zahlen, Attribute und den Kasten, nicht das Bild.
- 3A-4: Mit `withMid` auf Gegnerstufe 3 baut `assembleRival` einen zweiten 14-Segment-Aufbau (Bauzeit etwa verdoppelt). Heute ruft niemand so auf, nur Audit und Modultest. Wer die Mittelstufe einschaltet, misst die Bauzeit beim Laden des Starterfelds.
- 3A-3 (Verlauf, behoben): Der erste Versuch mit pauschalem Faktor seg/40 sprengte das Budget (Gasvaro mit Anbausatz 604.642 gegen 500.000) und acht Racer lagen außerhalb der alten Hülle. Behoben mit radiusgewichteter Skalierung und `HULL=write`. Kein Test lief je auf dem verworfenen Stand im Remote.
- 3A-3: Stufe 4 ist im Bild geprüft, der Gewinn ist bei 1280 × 720 klein (nur Silhouetten). Er zeigt sich eher bei Nahaufnahmen im Hangar und bei hohen Auflösungen. Es gibt noch keinen Schalter für `podGeoExtra` in der Grafikoberfläche (`GfxPanels.tsx` ist geteilt): die Voreinstellungen Ultra und Extrem setzen es, ein eigener Regler fehlt. Der Hangar (`showroom.ts`) baut weiter auf Stufe 3, das gehört zu 3N.
- 3A-3: `GFX_REV` bewusst nicht erhöht (Regel der geteilten Datei). Beim Zusammenführen mit Teil 2 liegen alle fünf Preset-Zeilen in `settings.ts` im Konflikt, falls Teil 2 sie ebenfalls ändert: `podGeoExtra: 0/0/0/1/1` am Zeilenanfang erhalten.
- 3A-3: `podHulls.json` ist neu gemessen (Stufe 4). Die Hülle gehört Teil 3, Tunnel und Überbauten von Teil 2 prüfen gegen sie. Sie ist nur dort gewachsen, wo Stufe 4 hinreicht, höchstens wenige Zentimeter.
- Der Pod-Audit prüft heute höchstens 250.000 Dreiecke für den Spieler auf Stufe 3. 3A führt die neuen Budgets aus dem Plan ein (Punkt 5, noch offen).
- 3A-1: Das Scharnier ist ein Baustein und an keinem Racer verbaut. Sein Einfluss auf Budget und Hülle ist erst mit Punkt 3 messbar.
- 3A-2: Bis 3B lesen die Rumpfshader `mask` nicht. Schmiedeteile bringen dort Geometrie (Fasen, Lamellen, Schrauben), aber noch keine Kanten-, Vertiefungs- und Hitzemasken (ADR 0030, Stufe 2).
- Render-Rechner: `tools/harness/remote-setup.sh` bricht auf der GPU-Sandbox im apt-Schritt ab (Exit 100), weil dort Node schon manuell installiert ist und apt `nodejs` herabstufen will. Zusatzpakete wurden ohne `nodejs`/`npm` nachinstalliert, beide Rechner laufen. Details in `/root/RENDER.STATE.md` auf den Rechnern. Das Skript gehört nicht zu meinem Bereich und bleibt unverändert.

## COMMITS

- `THIS` 3A-5e: `flanges` auf der Schmiede (Flanschring von `cryofan`, `triad`, `gyre`; unter 24 bit-gleich, 24 bis 39 sechs Profilzeilen, ab 40 Schutzzeilen und Viertelkreis), 7 Aufrufstellen in `podFoundry.ts`, `pods-baseline.json` (3 Zeilen), ein Modultest mit vier echten Mutationen, Harness-Ansicht `rings`, Doku und Bericht. Push noch nicht verifiziert.
- `056263acd18b7b2f73dbc17693e0b5f0e94d38d7` 3A-5e: Analyse und Planung (Planungs-Checkpoint, nur `STATE.PART3.md`, kein Code). Push verifiziert (`ls-remote` = lokal, Sitzung 8).
- `86a7ace13d08ede2fccfc4756108df8bcbb1d593` 3A-5d: Quittung, Pflichtprüfungen grün auf `c452357` (nur `STATE.PART3.md`). Push verifiziert (`ls-remote` = lokal, Sitzung 7).
- `c4523570bc81c9503cf9abbe6b55e0aaf44dc467` 3A-5d: `roundNozzle` auf der Schmiede (nach `seg` gestaffelt, gleiche Dreieckszahl, Schlund als drei Drehkörper), 15 Aufrufer unverändert, `pods-baseline.json` unverändert, ein Modultest mit echter Gegenprobe, Harness-Ansicht `nozzle`, Doku und Bericht. Push verifiziert (`ls-remote` = lokal), `gates.sh` PASS, Bildprobe PASS mit Grenzen.
- `2fb2178f6fa7c1ed8fbe0cf42e9831baa34b55b2` 3A-5c: Quittung, Pflichtprüfungen grün auf `f413375` (nur `STATE.PART3.md`). Push verifiziert (`ls-remote` = lokal, Sitzung 7).
- `f413375aa73dfda159f664af8fe3a55f7f9f44bf` 3A-5c: `cablePylon` auf der Schmiede (nach `seg` gestaffelt, Sockel, Hülse, Kragen, Schwanz; Backen und Stifte alt, keine Schrauben), 17 Aufrufer geben `seg` weiter, `pods-baseline.json` (26 Zeilen), ein Modultest mit Endringprüfung und echter Gegenprobe, Harness-Ansicht `pylon`, Doku und Bericht. Aus dem ungesicherten Stand des GPU-Rechners gerettet. Push verifiziert (`ls-remote` = lokal), `gates.sh` PASS, Bildprobe PASS mit Grenzen.
- `cd9fec200c1c8ecfce54df5adb2344662603a4d2` 3A-5b: Quittung, Pflichtprüfungen grün auf `51bdd57` (nur `STATE.PART3.md`). Push verifiziert (`ls-remote` = lokal, Sitzung 7).
- `51bdd5787d4fc7f715432015daf43fd686a4edd3` 3A-5b: `couplers` auf der Schmiede (nach `seg` gestaffelt, Schrauben ab 40, drei Eimer), 13 Aufrufer geben `seg` weiter, `pods-baseline.json` (13 Zeilen), ein Modultest, Harness-Ansicht `flank`, Doku und Bericht. Push verifiziert (`ls-remote` = lokal), `gates.sh` PASS, Bildprobe PASS mit Grenzen.
- `e2fc222c3bb3076eaaa72671024e4d71e97ba203` Sitzung 6: Session-Nummer, SHA der Quittung nachgetragen, Render-Rechner geprüft (nur `STATE.PART3.md`, Planungs-Checkpoint). Push verifiziert (`ls-remote` = lokal).
- `4d707614f9439e2d918343686b8973d31a6c632c` 3A-5a: Quittung, Pflichtprüfungen grün auf `a51d1ba` (nur `STATE.PART3.md`). Push verifiziert (`ls-remote` = lokal, Sitzung 6).
- `a51d1baf7335ed50e94c80c57dc7f340de7db1f7` 3A-5a (Harness): `show(idx, 1, 3, { under: true })` in `tools/harness/pods.ts`, Bildprobe und Pflichtprüfung des Produktcodes in State und Bericht nachgetragen. Push verifiziert (`ls-remote` = lokal), `gates.sh` PASS.
- `f2adcd9976bd2d6f18ef02a8153d11559f82f13b` 3A-5a: `bellyStrip` auf der Schmiede (nach `seg` gestaffelt, Schrauben ab 40), `MB(q, cap)`, vier Aufrufer, `pods-baseline.json` (4 Zeilen), ein Modultest, Doku und Bericht. Push verifiziert (`ls-remote` = lokal), Pflichtprüfungen PASS, Bildprobe PASS mit Grenzen.
- `ef00ba26c6fa5a87efdae03dc45ae9e44046437d` Sitzung 5: Session-Nummer, SHA nachgetragen, Render-Rechner geprüft (nur `STATE.PART3.md`, Planungs-Checkpoint). Push verifiziert (`ls-remote` = lokal).
- `91141c64d235e267dd48449e6338dc6f6e23f84b` 3A-5: Analyse und Planung des ersten Schnitts (nur `STATE.PART3.md`, kein Code). Push verifiziert (`ls-remote` = lokal, Sitzung 5).
- `7d6f019d2aba3efc5b267d286721d5a7c4acd879` 3A-4b: Quittung, Pflichtprüfungen und Spiel-Lauf grün auf `be507a4` (nur `STATE.PART3.md`). Push verifiziert (`ls-remote` = lokal).
- `be507a48a36f413a69b05aa3450edf259736374e` 3A-4b: Mittelstufe der Gegner geschaltet (`midGrp`, 48 bis 80 m), `uv`/`aLiv` in `frozen`, Audit und Modultest auf die Attribute der Fernstufe, `lodView`, Doku und Bericht. Aus dem ungesicherten Stand des GPU-Rechners gerettet. Push verifiziert (`ls-remote` = lokal), Pflichtprüfungen PASS, Spiel-Lauf PASS.
- `d00e832a8217cf25fe0dd7aac2e7a22bd5c70e08` 3A-4: Quittung, Pflichtprüfungen grün auf `f31fb3d`, Sitzung 4 (nur `STATE.PART3.md`). Push verifiziert (`ls-remote` = lokal).
- `f31fb3db49e8d7554ec1127011d14be42a87a35a` 3A-4: mittlere Gegnerstufe gebaut und gemessen (`RivalAssembly.mid`, `MID_SEG`, `withMid`), Audit-Spalte `rival mid` mit Budget 40.000 / 8, ein Modultest, Doku und Bericht. **Nicht geschaltet.** Push verifiziert (`ls-remote` = lokal), Pflichtprüfungen PASS.
- `c9e3377fd4686706a88dab7f199889a09d14ec3a` Sitzung 3: Session-Nummer in `STATE.PART3.md` (Planungs-Checkpoint, kein Code). Push verifiziert.
- `edbc31176b57337eea8223b90749b4cc4ae6465a` 3A-3: Quittung, Pflichtprüfungen und Bildprobe grün auf ff3b106 (nur `STATE.PART3.md`).
- `ff3b106ed26faf4463f442f5b14e673cda17f5b0` 3A-3: vierte Detailstufe des Spielerpods (`podGeoExtra`, `segFor(4)` = 64, `withTess` radiusgewichtet), Audit-Spalte `hero q4` mit Budget 500.000, Hülle neu gemessen, zwei Modultests, Doku. Push verifiziert, Pflichtprüfungen PASS, Bildprobe PASS.
- `9cc1ccc9f24b2a6785629283d2da2516da9ded5e` 3A-2: Brücke `forge/bridge.ts` + `PartBuilder.addForge`, ADR 0030, Brückentest. Push verifiziert, Pflichtprüfungen PASS.
- `5b34fb08b346d2b535d52ce44fcdded8085675d3` 3A-1: Schmiede `src/game/forge/` (Platten, Rohre, Scharnier, Schrauben, metrische UVs, Masken) und sieben Modultests. Push verifiziert, Pflichtprüfungen PASS.
- `f3526796adaa0217f33e8c431218591735c8c8f3` Sitzung 1: Branch und Base-SHA in `STATE.PART3.md` eingetragen (Planungs-Checkpoint, kein Code). Push verifiziert.
