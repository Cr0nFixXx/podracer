# STATE.PART3.md
Part of the Skill: arena-wa-state. Statusdatei des zweiten Agenten. `STATE.md` gehört Teil 2 und bleibt unberührt.

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `Claude_part3_base`, Commit `e9873cb917756afb024bbd5734285ddb1609b3ab`

**Session Branch:** `01a29e8b-7e1a-7703-97d1-4b155e417722_Part3_CLAUDE_7E`

**Last Successful Commit:** `5f49174` (3A und 3B)

**Remote:** `origin`

**Pull Request:** Keiner. Nur der eigene Branch ist für Pushes freigegeben, kein Merge nach `Claude_proto`.

## TASK DESCRIPTION

**Session Number:** 2

**Goal:** 26 Pods, ihre Cockpits, Fahrer und Schäden auf das Niveau des Demo-Racers heben.

**Scope and exclusions:** [PLAN.PART3.md](PLAN.PART3.md), Grenze zu Teil 2 und Schnittstellen in [PART3.AGENT.HANDOFF.md](PART3.AGENT.HANDOFF.md). IDs, Reihenfolge, Fahrwerte und Kollisionsformen bleiben. Alle Formen und Fahrer sind eigene Entwürfe.

**Acceptance criteria:** Jeder Schritt erfüllt die Abnahme in seinem Plan. `node tools/ci/bereiche.mjs teil3` meldet keine fremde Datei.

**Required checks:** `bash tools/harness/gates.sh <commit>` (npm run check, harness:build, build:web, check:net, build), dazu Bildproben des betroffenen Racers auf WebGPU und WebGL2.

## TODO PROGRESS LIST

3. [ ] *Teil 3: Pods, Cockpits, Fahrer, Schaden*
   - [x] *3A: Pod-Schmiede*
   - [x] *3B: Lack, Metall, Alterung*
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

**Step:** 3C

**Status:** `PENDING_CHECKS`

3A und 3B abgenommen (`5f49174`). 3C und 3D am Cinder fielen durch einen Modultest (Tuning „Luftbremse“ zeigte am Segmentring nichts), behoben in `THIS`.

- **3C, fertig am Cinder:** Segmentring (`podRings.ts`), Tuning „Luftbremse“ öffnet zwei, dann vier weitere Felder auf der Innenflanke (`innerMoving`), bündig, 4 mm Fuge, Schacht, dreistufige Hydraulik, Rippen, Flattern. Filmbezug in den Klappenformen ersetzt. Offen: Schuppenfächer, Lamellenfeld, Spreizkiemen, Schwenkflügel (mit den Racern aus 3M), Versatz oben/unten beim Nicken.
- **3D, fertig:** Abgasstrahl als Raymarching mit Kern, Mantel, Schockzellen (`render/exhaust.ts`, Spieler ab Ultra), geschlossene Verdichterschaufeln am Cinder, Glut der Düse nach Last. Offen: räumliches Hitzeflimmern, Schleier bei hoher Drehzahl, Binderlicht auf Rumpf und Boden, Strahl der Gegner.

### NEXT STEP

`cat /tmp/gates_<SHA>.txt` auf der CPU-Sandbox lesen. Danach 3I am Cinder: Instrumente mit Fahrdaten.

### BITTEN AN TEIL 2

- Keine.

### LAST CHANGES

#### FILES

- `render/exhaust.ts`, `podModel.ts`, `cinder.ts` (Schaufeln): 3D.
- `podRings.ts`, `podFlaps.ts`, `cinder.ts`, `rotor.ts`, `tools/ci/unit.ts` (nur Klappentests): 3C.
- `podMaterials.ts` (`enamel`, Metalle), `podTextures.ts`, `podModel.ts` (`userData.glow`), `tools/ci/shaderlimits.ts` (Pod-Materialien), `tools/harness/pods.ts` (`look`): 3B.
- `src/game/forge/`: Schmiede (Stufe und Masken, Körper, Drehflächen, Platten, Rohre, Schrauben, Scharniere).
- `podKit.ts`, `podParts.ts`, `podKitParts.ts`, `podCockpits.ts`, `podAssembly.ts`: bauen in ihrer Schmiedestufe, Hitzemaske, mittlere Gegnerstufe.
- `podModel.ts`: Gegner in drei Entfernungsstufen. `settings.ts`, `Game.ts`, `GfxPanels.tsx`: Einstellung „Pod-Geometrie“.
- `tools/ci/pods.ts`, `pods-baseline.json`, `podHulls.json`: neue Budgets, neu gemessen (Hülle außen höchstens 2 cm anders), `unitPods.ts`: sieben Tests.

#### COMPLETED STEPS

- 3A, 3B: `5f49174`, alle fünf Pflichtprüfungen, Bildproben auf WebGPU und WebGL2.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 26.12. 20:36 | 3C, 3D | `THIS` | `bash tools/harness/gates.sh` | PENDING | läuft auf der CPU-Sandbox |
| 26.12. 20:35 | 3C | Arbeitsstand | `kit:`, `Segmentring`, `servos:`, `Treffermarken`, Pod-Audit Cinder | PASS | 6 statt 4 bzw. 8 Klappen, voll offen mindestens 5 cm vor der Mittelebene |
| 26.12. 20:24 | 3D | `a377b8f` | `bash tools/harness/gates.sh` | FAIL | gleicher Test wie `df3041c`, die übrigen 446 grün |
| 26.12. 20:50 | 3D | Arbeitsstand | Bildproben Halle und `boonta`, WebGPU und WebGL2, Bogen aller 26 Racer | PASS | keine Meldung, 0,01 % ausgebrannte Pixel im Verfolger |
| 26.12. 20:16 | 3C | `df3041c` | `bash tools/harness/gates.sh` | FAIL | `kit:` am Cinder: `airbrake tier 1 shows nothing`, die übrigen vier Pflichtprüfungen grün |
| 26.12. 20:33 | 3C | Arbeitsstand | Pod-Audit, `servos:`, `Segmentring:`, Bildprobe | PASS | Klappe höchstens 3 mm über, Fuge 4 mm, offen aus der Verfolgerkamera erkennbar |
| 26.12. 20:30 | 3A, 3B | `5f49174` | `bash tools/harness/gates.sh` | PASS | alle fünf, 446 Modultests, alle Strecken, 704 s |
| 26.12. 20:22 | 3B | `b204b56` | Bildprobe Gegner nah und fern | FAIL | nah rot, fern orange: Farbe zweimal multipliziert (alter Fehler), behoben |
| 26.12. 20:12 | 3B | Arbeitsstand | `shaderlimits.ts` (Wüste, Dschungel), Bildprobe WebGPU und WebGL2 | PASS | Pod-Materialien höchstens 13 von 16 Texturen, keine Shaderfehler |
| 26.12. 19:55 | 3A | `13dcc59` | Bildprobe Cinder | FAIL | Zweitfarbe fehlte: geschmiedete Teile brachten ein leeres `aLiv` mit. Jetzt Test über alle 26 Racer |
| 26.12. 19:50 | 3A | `13dcc59` | `bash tools/harness/gates.sh` | FAIL | `refit:` (gleiche Ursache) und `graphics:` (Pod-Stufe stand in `PRESETS`) |
| 26.12. 19:22 | Basis | `614ec70` | `bash tools/harness/gates.sh` | PASS | alle fünf, 438 Modultests, 631 s |

## PROBLEMS/LIMITS

- Grenzen im Audit: Spieler 500.000 (Ultra) und 1,2 Mio. (Extrem), Gegner nah 150.000 und 250.000, Mitte 40.000. Am nächsten dran ist `gasvaro` mit Anbauteilen: 495.954.
- Jedes Mesh mit einem geteilten Metall braucht `userData.glow` (0 kalt, 1 am Limit), sonst liest der Shader nichts.
- Der volle Modultest braucht neben anderer Last fast 9 min, deshalb im Hintergrund starten.

## COMMITS

- `THIS` 3C: Luftbremse-Tuning am Segmentring öffnet weitere Felder.
- `a377b8f` 3D: Abgasstrahl als Raymarching, geschlossene Verdichterschaufeln.
- `df3041c` 3C am Cinder: Segmentring mit Schacht und Hydraulik, eigene Klappenform statt Filmvorlage.
- `5f49174` 3B: Gegnerfarbe nah wie fern.
- `b204b56` 3A nachgebessert (Lackierzonen, Reglerwert, Kantenband), 3B: Lack, Metall, Alterung.
- `13dcc59` 3A: Schmiede, Stufe Extrem, mittlere Gegnerstufe, neue Budgets.
- `614ec70` Planungsstand: Branch, Basis-Commit und Sitzung 1 eingetragen.
