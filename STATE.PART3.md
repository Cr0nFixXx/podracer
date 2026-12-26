# STATE.PART3.md
Part of the Skill: arena-wa-state. Statusdatei des zweiten Agenten. `STATE.md` gehört Teil 2 und bleibt unberührt.

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `Claude_part3_base`, Commit `e9873cb917756afb024bbd5734285ddb1609b3ab`

**Session Branch:** `01a29e8b-7e1a-7703-97d1-4b155e417722_Part3_Claude_E3` (Agent-ID `Claude_E3`)

**Last Successful Commit:** `9cc1ccc9f24b2a6785629283d2da2516da9ded5e` (Checkpoint 3A-2, Pflichtprüfungen grün)

**Remote:** `origin`

**Pull Request:** Keiner. Nur der eigene Branch ist für Pushes freigegeben, kein Merge nach `Claude_proto`.

## TASK DESCRIPTION

**Session Number:** 2 (Sitzung 1 wurde nach 3A-2 unterbrochen, der Branch war online und wurde fortgesetzt)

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

**Status:** `PENDING_CHECKS` (Checkpoint 3A-3)

Checkpoint **3A-3 (PENDING_CHECKS, Commit `THIS`)**, Punkt 4 erste Hälfte: vierte Detailstufe des Spielerpods. Neues Feld `podGeoExtra` in `settings.ts` (Niedrig bis Hoch 0, Ultra und Extrem 1, Migration in `sanitizeGfx`, `GFX_REV` unverändert), `segFor(4, false)` = 64 und `podQuality(gfx)` in `podAssembly.ts`, in `podKit.ts` skaliert `withTess` die Umfangszahlen von `cyl`/`torus`/`tube`/`lathe`/`loft` nach Radius (unter 3 cm gar nicht, ab 15 cm voll). Stufen 1 bis 3 bit-gleich. Audit: Spalte `hero q4`, Budget 500.000 Dreiecke / 110 Meshes (Werk und jeder Anbausatz), Hülle und Maße auch für Stufe 4; `podHulls.json` neu gemessen (acht Racer ragten aus der alten Hülle). Messung: Cinder q3 130.272, q4 182.116; Gasvaro mit Anbausatz q4 414.182. Vorprüfungen im Arbeitsbaum grün, **Prüfung auf dem gepushten Commit steht aus**. Bericht: `docs/verlauf/teil3/3A-3.md`.

Checkpoint **3A-1** (Punkte 1 und 2, Schmiede `src/game/forge/`) ist **VERIFIED** auf `5b34fb0`.

Checkpoint **3A-2 VERIFIED** auf `9cc1ccc` (Punkt 3, erste Scheibe, rein additiv): Brücke von der Schmiede in den bestehenden `PartBuilder`. `forge/bridge.ts` (`legacyAttrs`: entfernt `tint`/`mask`, rechnet UVs von Metern auf `TILE` um) und `PartBuilder.addForge(key, geometry, matrix?, modus)` in `podKit.ts`. Funktioniert auch innerhalb von `brk(id, …)`. ADR 0030 hält fest: Vertex-Vertrag in zwei Stufen (Masken erst mit 3B im Rumpfshader), die vierte Detailstufe kommt als **neues** Feld in `settings.ts`. Kein vorhandenes Modell ändert sich, das Audit ist bit-gleich (Cinder Ultra 55 Meshes / 151696).

Noch offen in 3A: Rest von Punkt 3 (`podEngineKit.ts`, `podFoundry.ts` tatsächlich auf Schmiedeteile umstellen, `HardPoints` erhalten), Punkt 4 zweite Hälfte (mittlere Gegnerstufe, Gegner auf Stufe 4 bleiben bewusst bei 28 Segmenten), Punkt 5 Rest (Budgets „Neu, Extrem“ 1,2 Mio. und „Gegner mittel“ 40.000/60.000).

### NEXT STEP

Erster Prüfpunkt von **3A-3**: `bash tools/harness/gates.sh <SHA von 3A-3>` im Worktree des gepushten Commits auf dem CPU-Render-Rechner (alle fünf Pflichtprüfungen, rund 11 min). Danach Bildprobe Cinder auf Stufe 4 (GPU-Rechner, `tools/harness/pods.ts`, `quality` 4). Bei grün: Quittung (nur `STATE.PART3.md`), dann **3A-4**: mittlere Gegnerstufe in `assembleRival` (`segFor` bleibt, neue Stufe `rivalMid` mit Budget 40.000 Dreiecke) und Spalte `rival mid` in `tools/ci/pods.ts`.

### BITTEN AN TEIL 2

- Keine.

### LAST CHANGES

#### FILES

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

- Checkpoint 3A-1 (Punkte 1 und 2): verifiziert auf `5b34fb08b346d2b535d52ce44fcdded8085675d3`, `gates.sh` BESTANDEN.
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
| PENDING | 3A-3 | `THIS` | `bash tools/harness/gates.sh THIS` (CPU-Render-Rechner, Worktree des gepushten Commits) | PENDING | ausstehend |
| PENDING | 3A-3 | `THIS` | Bildprobe Cinder Stufe 4 (GPU-Rechner, WebGPU und WebGL2) | PENDING | ausstehend |
| 2026-12-26 19:49 | 3A-2 | `9cc1ccc9f24b2a6785629283d2da2516da9ded5e` | `bash tools/harness/gates.sh 9cc1ccc` (CPU-Render-Rechner, Worktree des gepushten Commits) | PASS | `BESTANDEN 9cc1ccc`: check exit 0 in 629 s (`All 446 unit checks passed`, `All tracks passed`, Net check passed), harness:build 0, build:web 0 (11 s), check:net 0 (HTTP 200), build 0 (15 s), keine geänderten Dateien |

## PROBLEMS/LIMITS

- 3A-3: Stufe 4 ist noch nicht im Bild geprüft (Bildprobe steht aus). Es gibt noch keinen Schalter für `podGeoExtra` in der Grafikoberfläche (`GfxPanels.tsx` ist geteilt): die Voreinstellungen Ultra und Extrem setzen es, ein eigener Regler fehlt. Der Hangar (`showroom.ts`) baut weiter auf Stufe 3, das gehört zu 3N.
- 3A-3: `GFX_REV` bewusst nicht erhöht (Regel der geteilten Datei). Beim Zusammenführen mit Teil 2 liegen alle fünf Preset-Zeilen in `settings.ts` im Konflikt, falls Teil 2 sie ebenfalls ändert: `podGeoExtra: 0/0/0/1/1` am Zeilenanfang erhalten.
- 3A-3: `podHulls.json` ist neu gemessen (Stufe 4). Die Hülle gehört Teil 3, Tunnel und Überbauten von Teil 2 prüfen gegen sie. Sie ist nur dort gewachsen, wo Stufe 4 hinreicht, höchstens wenige Zentimeter.
- Der Pod-Audit prüft heute höchstens 250.000 Dreiecke für den Spieler auf Stufe 3. 3A führt die neuen Budgets aus dem Plan ein (Punkt 5, noch offen).
- 3A-1: Das Scharnier ist ein Baustein und an keinem Racer verbaut. Sein Einfluss auf Budget und Hülle ist erst mit Punkt 3 messbar.
- 3A-2: Bis 3B lesen die Rumpfshader `mask` nicht. Schmiedeteile bringen dort Geometrie (Fasen, Lamellen, Schrauben), aber noch keine Kanten-, Vertiefungs- und Hitzemasken (ADR 0030, Stufe 2).
- Render-Rechner: `tools/harness/remote-setup.sh` bricht auf der GPU-Sandbox im apt-Schritt ab (Exit 100), weil dort Node schon manuell installiert ist und apt `nodejs` herabstufen will. Zusatzpakete wurden ohne `nodejs`/`npm` nachinstalliert, beide Rechner laufen. Details in `/root/RENDER.STATE.md` auf den Rechnern. Das Skript gehört nicht zu meinem Bereich und bleibt unverändert.

## COMMITS

- `THIS` 3A-3: vierte Detailstufe des Spielerpods (`podGeoExtra`, `segFor(4)` = 64, `withTess` radiusgewichtet), Audit-Spalte `hero q4` mit Budget 500.000, Hülle neu gemessen, zwei Modultests, Doku. Push noch nicht verifiziert, Pflichtprüfungen ausstehend.
- `9cc1ccc9f24b2a6785629283d2da2516da9ded5e` 3A-2: Brücke `forge/bridge.ts` + `PartBuilder.addForge`, ADR 0030, Brückentest. Push verifiziert, Pflichtprüfungen PASS.
- `5b34fb08b346d2b535d52ce44fcdded8085675d3` 3A-1: Schmiede `src/game/forge/` (Platten, Rohre, Scharnier, Schrauben, metrische UVs, Masken) und sieben Modultests. Push verifiziert, Pflichtprüfungen PASS.
- `f3526796adaa0217f33e8c431218591735c8c8f3` Sitzung 1: Branch und Base-SHA in `STATE.PART3.md` eingetragen (Planungs-Checkpoint, kein Code). Push verifiziert.
