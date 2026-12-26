# STATE.PART3.md
Part of the Skill: arena-wa-state. Statusdatei des zweiten Agenten. `STATE.md` gehört Teil 2 und bleibt unberührt.

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `Claude_part3_base`, Commit `e9873cb917756afb024bbd5734285ddb1609b3ab`

**Session Branch:** `01a29e8b-7e1a-7703-97d1-4b155e417722_Part3_Claude_E3` (Agent-ID `Claude_E3`)

**Last Successful Commit:** `5b34fb08b346d2b535d52ce44fcdded8085675d3` (Checkpoint 3A-1, Pflichtprüfungen grün)

**Remote:** `origin`

**Pull Request:** Keiner. Nur der eigene Branch ist für Pushes freigegeben, kein Merge nach `Claude_proto`.

## TASK DESCRIPTION

**Session Number:** 1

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

**Status:** `IN_PROGRESS`

Checkpoint **3A-1 VERIFIED** auf `5b34fb0` (siehe CHECKS). Inhalt: Checkpoint **3A-1** (Punkte 1 und 2 des Plans). `src/game/forge/` angelegt: `geo.ts` aus `reference/pod-demo/src/engine/geo.ts` übernommen (Klasse `MB`: Platten mit Fase, Radius-Ecken, Vertiefungen, Lamellen und Rückseitenrippen, dazu Rohre, Leitungen, Drehkörper, Tragflächen, Schrauben), gegen `three` statt `three/webgpu` gebaut. Metrische UVs (1 UV = 1 m) und die Masken je Vertex (Kante, Vertiefung, Hitze, Werkstoff) liefert `MB`. Neu: `hinge.ts` (Scharnier mit Rollen, Stift, Lappen und Schrauben, gibt einen `HingePoint` zurück) und `math.ts`. Sieben neue Modultests in `tools/ci/unitPods.ts`.

Noch offen in 3A: Punkt 3 (`podKit.ts`, `podEngineKit.ts`, `podFoundry.ts` auf die Schmiede umstellen, `HardPoints` erhalten), Punkt 4 (vierte Detailstufe, mittlere Gegnerstufe), Punkt 5 (neue Budgets in `tools/ci/pods.ts`). Die Schmiede ist noch an kein Modell angeschlossen, deshalb ändert sich kein Audit-Wert.

### NEXT STEP

Checkpoint **3A-2** (Punkt 3, erste Scheibe, rein additiv): Brücke von der Schmiede in den bestehenden `PartBuilder` (`podKit.ts`), damit neue Schmiede-Bauteile im heutigen Material-Vertrag (`position/normal/uv/aLiv`) nutzbar sind, ohne ein vorhandenes Modell zu verändern. Dazu ADR `docs/adr/0030-…` (Vertex-Vertrag in zwei Stufen; die vierte Detailstufe kommt als **neues** Feld in `settings.ts`, weil `geometry` 1..3 bleibt) und Tests in `tools/ci/unitPods.ts`. Danach `POD=cinder npm run check:pods` (muss unverändert sein), dann Gates auf dem gepushten Stand.

### BITTEN AN TEIL 2

- Keine.

### LAST CHANGES

#### FILES

- `src/game/forge/geo.ts`: Baukasten `MB`, `MAT`, `KIND`, `fillet`, `bend3`, `curve` (aus der Demo, `three` statt `three/webgpu`, Kopfkommentar, `computeBoundingBox`).
- `src/game/forge/math.ts`: `TAU`, `clamp`, `lerp`, `smooth` ohne Abhängigkeit.
- `src/game/forge/hinge.ts`: Scharnier (`hinge`, `HingeOpts`, `HingePoint`).
- `src/game/forge/index.ts`: Sammel-Export.
- `tools/ci/unitPods.ts`: sieben Schmiede-Tests (Browser-Wächter, Box, Drehkörper/Torus, Platte mit UVs und Masken, Rohr/Leitung, Scharnier, Endlichkeit/Index/Reproduzierbarkeit).
- `STATE.PART3.md`: dieser Stand.

#### COMPLETED STEPS

- Keine. 3A ist erst nach den Punkten 1 bis 5 und grünen Pflichtprüfungen abgeschlossen.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-26 19:17 | 3A-1 | Arbeitsbaum vor Commit | `ONLY='pods:' npm run check:unit` | PASS | `All 8 unit checks passed.` Gegenprobe: mit `three/webgpu` in `index.ts` schlägt der Wächter an (`1 FAILED, 7 passed`), danach zurückgesetzt |
| 2026-12-26 19:17 | 3A-1 | Arbeitsbaum vor Commit | `npx tsc --noEmit -p .` | PASS | Exit 0 |
| 2026-12-26 19:17 | 3A-1 | Arbeitsbaum vor Commit | `POD=cinder npm run check:pods` | PASS | cinder `ok`: hero q3 49 / 130272, Hülle 0.00, stale 0.03 (unverändert, Schmiede noch nicht eingebunden) |
| 2026-12-26 19:17 | 3A-1 | Arbeitsbaum vor Commit | `node tools/ci/bereiche.mjs teil3` | PASS | 0 fremde Dateien |
| 2026-12-26 19:31 | 3A-1 | `5b34fb08b346d2b535d52ce44fcdded8085675d3` | `bash tools/harness/gates.sh 5b34fb0` (CPU-Render-Rechner, Worktree des gepushten Commits) | PASS | `BESTANDEN 5b34fb0`: check exit 0 in 633 s (`All 445 unit checks passed`, `All tracks passed`, Net check passed), harness:build 0, build:web 0 (11 s), check:net 0 (HTTP 200), build 0 (16 s), keine geänderten Dateien |

## PROBLEMS/LIMITS

- Der Pod-Audit prüft heute höchstens 250.000 Dreiecke für den Spieler auf Stufe 3. 3A führt die neuen Budgets aus dem Plan ein (Punkt 5, noch offen).
- 3A-1: Das Scharnier ist ein Baustein und an keinem Racer verbaut. Sein Einfluss auf Budget und Hülle ist erst mit Punkt 3 messbar.
- Render-Rechner: `tools/harness/remote-setup.sh` bricht auf der GPU-Sandbox im apt-Schritt ab (Exit 100), weil dort Node schon manuell installiert ist und apt `nodejs` herabstufen will. Zusatzpakete wurden ohne `nodejs`/`npm` nachinstalliert, beide Rechner laufen. Details in `/root/RENDER.STATE.md` auf den Rechnern. Das Skript gehört nicht zu meinem Bereich und bleibt unverändert.

## COMMITS

- `5b34fb08b346d2b535d52ce44fcdded8085675d3` 3A-1: Schmiede `src/game/forge/` (Platten, Rohre, Scharnier, Schrauben, metrische UVs, Masken) und sieben Modultests. Push verifiziert, Pflichtprüfungen PASS.
- `f3526796adaa0217f33e8c431218591735c8c8f3` Sitzung 1: Branch und Base-SHA in `STATE.PART3.md` eingetragen (Planungs-Checkpoint, kein Code). Push verifiziert.
