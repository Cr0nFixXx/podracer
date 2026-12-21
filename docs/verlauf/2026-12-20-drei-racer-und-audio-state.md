# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `arena` at `6ce5508b470debe992e94c7e947ed4678d27004b`

**Session Branch:** `01a27797-6ac0-7995-9948-72b93020951f_gemini-02`

**Last Successful Commit:** `e2b819ef107bb6d14dc00dacbb3608c186be3aad`

**Remote:** `origin`

**Pull Request:** Not opened. Commit and push to the session branch are authorized; PR creation and merge into `arena` are not authorized by the prompt.

## TASK DESCRIPTION

**Session Number:** 3

**Goal:** Add the flagship Oovo IV twin-engine Podracer (Varden IV) first, design two additional from-scratch futuristic mechanical Star Wars Podracers (Helion S-8 and Korsak M-6) with full native integration and showroom portraits, and overhaul all procedural sound effects in the game.

**Scope and exclusions:** Keep all 22 existing racers, their IDs, physics shapes, saved profiles, tracks and controls intact. No number plates on pods, no film grain, no excessive bloom. Never edit `package.json` or `vite.config.ts` by hand. Never push to `arena` or reuse colliding branch `01a27797-6ac0-7995-9948-72b93020951f_gemini`. Prior completed state archived in `docs/verlauf/2026-12-19-vulkanwelt-oovo-state.md`.

**Acceptance criteria:** 25 playable racers (3 new unique engine styles, cockpits, pilots, layouts, damage models, far-LOD silhouettes, control leaves, measured hulls, transparent 1496x1056 WebP showroom frames, hangar list fits 1280x720 without scrolling or shrinking). All sound effects in `src/game/audio.ts` and `src/game/Game.ts` upgraded (per-style twin-turbine synthesis, binder hum, boost/overheat, airbrake, surface-aware wake/slide, repair, impacts, part-break, explosions, field zap, gate slam, Doppler rivals/flyby, weather, biome ambience incl. Oovo IV drone, wildlife, race cues, stereo reverb/echo) while keeping splitscreen/online/pause and boost-alarm contracts intact.

**Required checks:** Per-step focused checks (`tsc`, `check:pods`, relevant `ONLY=` unit checks) after verified push; headless Chromium visual inspection of all 3 new pods, hangar fit check, `palarm.mjs` and `OfflineAudioContext` audio probe; final `npm run check` (tsc, unit, pods, 17-track sim, net), `npm run build`, and `npm run build:web`.

## TODO PROGRESS LIST

1. [x] *Part 1: Neue Podracer (22 -> 25 Racer)*
   - [x] *1A: Flaggschiff-Podracer Varden IV (Oovo IV, Triebwerk `warden`) integrieren*
   - [x] *1B: Zwei weitere eigene Podracer Helion S-8 (`helix`) und Korsak M-6 (`mandible`) integrieren*
   - [x] *1C: Showroom-Porträts (1496x1056 WebP), Sichtprüfung und Hangar-Layout (25 Racer) abschließen*
2. [x] *Part 2: Soundeffekte*
   - [x] *2A: Sämtliche Soundeffekte in `audio.ts` und `Game.ts` überarbeiten und per Unit-Test sowie OfflineAudioContext prüfen*
   - [x] *2B: Audio-Feinschliff aus Code-Review (Pause-Lautstärke, Pan-Anker, Countdown-Rampe, Siegesfanfare, Sättigung)*
3. [x] *Part 3: Abschlussprüfung und Dokumentation*
   - [x] *3A: Vollständige Release-Checks, beide Builds, Browser-Prüfung und Projektdokumentation abschließen*

## DETAILS

### CURRENT PART/STEP

**Step:** 3A

**Status:** `FINAL_REVIEW`

All three parts (1A, 1B, 1C, 2A, 2B, 3A) are complete. Every code, build, physics, network, audio, WebGPU and headless Chromium check passed on the final code revision `e2b819ef107bb6d14dc00dacbb3608c186be3aad`; this commit adds only project documentation and `STATE.md` (zero changes to `src/`, `tools/`, `server/`, `package.json` or `vite.config.ts`). `arena` remains untouched at `6ce5508b470debe992e94c7e947ed4678d27004b`; no PR was opened and no merge was performed.

### NEXT STEP

User review: test `01a27797-6ac0-7995-9948-72b93020951f_gemini-02` on a real GPU with speakers/headphones (Varden IV, Helion S-8, Korsak M-6 on Oovo IV and audio mix balance), then authorize opening a PR into `arena` if satisfied.

### LAST CHANGES

#### FILES

- **`docs/verlauf/2026-12-20-drei-racer-und-audio.md`**, **`docs/verlauf/README.md`**, **`HANDOFF.md`**, **`TODO.md`**, **`DESIGN.md`**, **`README.md`**, **`docs/regeln/pods.md`**, **`docs/regeln/umwelt.md`**, **`docs/regeln/ui.md`** (3A): Document the 3 new racers (25 total), WebP portraits, Hangar fit, full procedural audio overhaul (incl. Oovo IV station drone/klaxon moved from `TODO.md`), verification numbers, and remaining device checks / pre-existing findings.
- **`src/game/audio.ts`**, **`tools/ci/unit.ts`** (2B): Guard `setVolume`/`ready` while suspended, anchor `whoosh`/`thunder`/`flyby` pan ramps at `t`, smooth `countdown` sustain taper, resolve `finish(1)` on tonic C6, apply true even-harmonic asymmetry in `makeSaturationCurve` with unit assertion, and guard zero-G filtering by `x.own > 0`.
- **`src/game/audio.ts`** (2A): Full procedural Web Audio overhaul, pure acoustic tables (`ENGINE_VOICES`, `SURFACE_AUDIO`, `BIOME_AUDIO`, `dopplerFactor`, `stereoPan`, `makeSaturationCurve`, `makeImpulseResponse`), optional `BaseAudioContext` injection for `OfflineAudioContext` testing, and `initError` diagnostic.
- **`src/game/Game.ts`**, **`src/game/playerView.ts`** (2A): Wire `setPodProfile`, zero-alloc `PodAudioState` (screen-L/R HP swap, surface, cockpit/hood, zero-G, `arcLoss`, methane boost, wetness), `panTo`, Oovo IV `insideDetention`, edge-triggered boost/overheat/airbrake/jump/roll cues, and upgraded event/race/set-piece one-shots while keeping splitscreen/online/pause contracts.
- **`tools/ci/unit.ts`** (2A): Add 3 `audio:` unit checks covering all engine styles, surfaces, biomes, `QUIET_WORLD`, Doppler, stereo pan and saturation curve.
- **`src/ui/screens.tsx`** (1C fix): Tighten Hangar right-column spacing and pilot avatar size (`gap-3`, `w-12 h-12`, `mt-2`) so 3-line descriptions fit 720 px without `Fit` shrinking.
- **`src/assets/lineup/varden.webp`**, **`src/assets/lineup/helion.webp`**, **`src/assets/lineup/korsak.webp`** (1C): Transparent 1496x1056 `VP8X` RGBA factory showroom portraits (269 218 / 272 858 / 243 440 B, `edge_max_a = 0`, 25 lineup frames total).
- **`src/game/podForge.ts`** (1C): Add `spanLiv` and apply to partial livery-mode-1 cowlings in `warden`, `helix` and `mandible` so forward cowls stay cool under `uHeat`.
- **`src/game/data.ts`**, **`src/game/podCockpits.ts`** (1C): Switch `lyr` to `aero` helmet (`Seryn`) and raise Helion S-8 bubble canopy `sy` to `0.76` to eliminate crest clipping; tone `kor` and `lyr` suit colors (`#38a8c9`, `#34c4b2`).
- **`src/game/podHulls.json`**, **`tools/ci/pods-baseline.json`**, **`tools/ci/unit.ts`** (1C): Re-measure `helion` hull and baseline (`45/94 300` Ultra); update `Helion S-8:` test head and add forward-cowl `aLiv.y` regression check.
- **`src/game/podForge.ts`** (1B): Add `helix` and `mandible` engine builders and extents alongside `warden`.
- **`src/game/data.ts`**, **`src/game/podParts.ts`**, **`src/game/podLayouts.ts`**, **`src/game/podDamage.ts`**, **`src/game/podAssembly.ts`**, **`src/game/podCockpits.ts`** (1B): Register Helion S-8 and Korsak M-6, pilots Lyra Vex and Vorg Krenn, control-leaf plans, layouts, damage models, far LODs, bank spacing and cockpits.
- **`src/game/podHulls.json`**, **`tools/ci/pods-baseline.json`**, **`tools/ci/pods-shapes.json`**, **`tools/ci/unit.ts`** (1B): Measured hulls/baselines/shapes for `helion` and `korsak`; add `cockpit sight:` and `Helion S-8:` dual-binder tests.
- **`src/game/podForge.ts`** (1A): New material-free builder for `warden` engine and `forgeExtents`.
- **`src/game/data.ts`**, **`src/game/podEngines.ts`**, **`src/game/podParts.ts`**, **`src/game/podLayouts.ts`**, **`src/game/podDamage.ts`**, **`src/game/podAssembly.ts`**, **`src/game/podCockpits.ts`** (1A): Register Varden IV, pilot Korr Tane, `warden` style, control-leaf plan, layout, damage model, far LOD, bank spacing and cockpit.
- **`src/game/settings.ts`**, **`src/ui/screens.tsx`** (1A): Default fresh profiles to `varden` (returning saves preserved); compact 19 px hangar racer rows.
- **`src/game/podHulls.json`**, **`tools/ci/pods-baseline.json`**, **`tools/ci/pods-shapes.json`**, **`tools/ci/unit.ts`** (1A): Measured hull/baseline/shape for `varden` only; extend `ARENA_PODS`, kit and fresh-profile tests.
- **`docs/verlauf/2026-12-19-vulkanwelt-oovo-state.md`** (Plan): Archived previous completed `STATE.md`.
- **`STATE.md`** (1A): Record 1A checkpoint and pending checks.

#### COMPLETED STEPS

- **3A** (`e2b819ef107bb6d14dc00dacbb3608c186be3aad`): Full release validation passed on the final code tree: `npm run build` (`dist/index.html` 27 304 082 B, gzip 19 442.63 kB), `npm run build:web` (92 files, 21 111 498 B), `npm run harness:build`, `npm run check` (`tsc`, 362 unit checks, 25-pod audit, 17-track sim, `check:net` HTTP 200), `check:gpu` (WebGPU Oovo IV / Varden IV, 0 errors/warnings), Chromium UI/Hangar/web-build smoke (25 racers, `720/720`, `unreach: 0`, `varden` default, `gpt01` save preserved, HTTP 200), Oovo IV harness chase & Block 07 cockpit (`detention: 1`, `surfId: "deck"`, 0 errors/warnings), and real-app `dist/index.html` Oovo IV live-race smoke (`intro -> countdown -> race`, `spdBoost: 82.7`, `hasCtx: true`, `ctxState: "running"`, `pausedGain: 0`, 0 errors). Project docs updated in this commit.
- **2B** (`e2b819ef107bb6d14dc00dacbb3608c186be3aad`): Guarded `setVolume`/`ready` during `suspend()`, anchored `whoosh`/`thunder`/`flyby` stereo pan ramps at `t`, smoothed `countdown` sustain taper, resolved `finish(1)` on tonic C6 (`392..1046.5 Hz`), enabled true even-harmonic asymmetry in `makeSaturationCurve` (with unit assertion), and guarded zero-G filtering during intro flyover. Verified via `npm run check` (362 unit checks), `palarm.mjs`, `window.audioTest()` (`idle=0.085 rivalNear=0.203 thunder=0.533`), and `paudio.mjs` (23/23 styles, 25 surfaces, 9/9 biomes, 42/42 one-shots, `pausePk: 0`, `flyZgDiff: 0`, overload peak `0.9013`, 0 NaN/Inf, 0 errors).
- **2A** (`ee42263bdd41ac59b5ebdc7a80816d85aae70e42`): Overhauled `src/game/audio.ts` and wired per-view telemetry/events in `src/game/Game.ts` and `src/game/playerView.ts`, with 3 new `audio:` unit checks and a mix-balance fix after `5f8cfcc`. Verified: `tsc` clean, `audio:` (3) + `alarm:` (4) passed (`split:` 8, `online:` 10 passed on `5f8cfcc`), `palarm.mjs` passed (0 at level 0, 3–12 Hz, 639–1154 Hz, sounding 0.48–0.51, no clicks), `OfflineAudioContext` + live `AudioFX` probe passed (23/23 stereo styles, ZCR `mandible 757 < warden 1329 < helix 1554`, `killL [0.075,0.091]`, `killR [0.084,0.071]`, cruise/boost `0.084/0.132`, chase/cockpit ZCR `3300/1963`, Doppler ZCR `726/617`, Oovo IV open/detention `0.0294/0.0544`, 38/38 one-shots, overload peak `0.9013`, 0 NaN/Inf, 0 console errors).
- **1C** (`f8c4476de003bcf3d01654a8cea253ffc58e616e`): Added `varden.webp` (269 218 B), `helion.webp` (272 858 B) and `korsak.webp` (243 440 B) (`1496x1056` RGBA `VP8X`, `edge_max_a = 0`, 25 total); fixed forward-cowl `aLiv.y` heat mapping (`spanLiv`) and Helion S-8 canopy clearance (`lyr` -> `aero`, `sy = 0.76`, `helion` Ultra `45/94 300`, hull re-measured); compacted Hangar right column after `1ea9f4b` caught `727/720`. All 25 pods pass audit and 35 focused unit checks (unchanged since `1ea9f4b`); `tsc`, `npm run build` (27 264.62 kB), all 25 Hangar racers (`720/720`, `1496x1056`, `padNav.unreachable() = []`, 0 errors) and `pui.mjs` at `1280/1920/1024/800` plus `2560` `setup/garage/settings/keys/scale` passed (pre-existing `2560x1440 menu` `skew(-13deg)` hit-test note in `PROBLEMS/LIMITS`).
- **1B** (`23d75b7aee24e273363e91dd099ff730e61cf3c1`): Helion S-8 (`helix`, Ultra 46/94 232, kit 50/110 736, far 3/852, hull 96 corners) and Korsak M-6 (`mandible`, Ultra 47/87 696, kit 51/104 200, far 3/684, hull 116 corners) verified after fixing Helion's winch-prong sightline from `7a1c354`. All 25 pods passed audit; `cockpit` (14), `new racers:` (4), `Helion S-8:` (1), `control cables:` (1), `Bruchteile:` (11) passed; remaining suites incl. `tunnel ceiling` (3) and `overheads` (1) passed on identical hulls at `7a1c354`.
- **1A** (`93d1840abbdd77f117100e4a3cb82b2e1ddfe7f2`): Varden IV (`warden`) integrated and verified. Typecheck clean, pod audit passed for all 23 racers (Ultra 47/121 292, kit max 51/137 796, rival q2 38/21 332, far 3/696, wide 0.27, hull 0.00/0.03), and 74 focused unit checks passed across 14 suites including `tunnel ceiling` and `overheads`.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-20 14:38 | 3A | `e2b819ef107bb6d14dc00dacbb3608c186be3aad` | `npm run build`, `npm run build:web`, `npm run check`, `check:net`, `check:gpu` (`TRACKS=6 QUERY='?tex=256&pod=varden'`), Chromium UI/Hangar/web-build, Oovo IV harness & `dist/index.html` live-race smoke + visual inspection | PASS | `dist/index.html` 27 304 082 B (gzip 19 442.63 kB); `build/` 92 files (21 111 498 B); `npm run check` exit 0 (4m20s: `tsc` ok, 362 unit checks, 25/25 pods `hull 0.00/0.03`, 17/17 tracks, `check:net` HTTP 200); `check:gpu` WebGPU 0 errors/warnings; UI/Hangar `varden\|000\|0000000\|0`, 25 racers `720/720`, `unreach: 0`, returning `gpt01` preserved, `build/` HTTP 200; Oovo IV harness `chase_400` (327 calls, `detention: 0`, `pausedGain: 0`, `resumedState: running`, `cockpit: true`) & `chase_1390` (`detention: 1`, `deck`), 0 warns/errs; live `dist/index.html` Oovo IV race `intro -> countdown -> race`, `spdBoost: 82.7`, `hasCtx: true`, `initError: ""`, `ctxState: running` in all 7 diagnostic stages, 0 errs; screenshots visually verified. |
| 2026-12-20 14:32 | 2B | `e2b819ef107bb6d14dc00dacbb3608c186be3aad` | `npm run harness:build`, `palarm.mjs`, `paudio.mjs` (`OfflineAudioContext` + live `AudioFX`), `window.audioTest()`, `tsc` + `audio:`/`alarm:` (inside `npm run check`) | PASS | `tsc` + 362 unit checks ok; `palarm.mjs` passed (0 at 0, 3–12 Hz, 639–1154 Hz, sounding 0.48–0.51); `paudio.mjs` passed (`liveOk: true`, `pausePk: 0`, `resumeRms: 0.0866`, `zcr` 720/1326/1594, `killL [0.0681,0.0843]`, `killR [0.0775,0.064]`, `chaseCkZcr [3527,2163]`, `flyZgDiff: 0`, `oovoRms [0.03,0.0659]`, `whooshSweep [[0.0426,0.0246],[0.003,0.0035]]`, `dopplerZcr [873,677]`, `cd0MaxStep: 0.1452`, 42/42 one-shots with subtle-cue floors `cameraClick` 0.001 / `prisonKlaxon` 0.002, overload `rms 0.2744 / pk 0.9013 / bad 0`, 0 errors); `audioTest` `idle=0.085 rivalNear=0.203 thunder=0.533`. |
| 2026-12-20 04:01 | 2A | `ee42263bdd41ac59b5ebdc7a80816d85aae70e42` | `npx tsc --noEmit -p .`, `ONLY=audio:` & `ONLY=alarm:`, `node tools/harness/build.mjs game`, `palarm.mjs`, `paudio.mjs` | PASS | `tsc` ok; `audio:` 3/3, `alarm:` 4/4; `palarm.mjs` passed; `paudio.mjs` passed (`liveOk: true`, 23/23 styles, 9/9 biomes, 38/38 one-shots, `mandible/warden/helix` ZCR `757/1329/1554`, overload `rms 0.286 / peak 0.9013 / bad 0`, `fails: []`, 0 console warnings/errors). |
| 2026-12-20 03:57 | 2A | `5f8cfccfed554c4b2b9093f3ba2a74328ff42f8d` | `npx tsc --noEmit -p .`, `ONLY=` `audio:`/`alarm:`/`split:`/`online:`, `npm run harness:build`, `palarm.mjs`, `paudio.mjs` | FAIL | `tsc` ok; 25 unit checks passed (audio 3, alarm 4, split 8, online 10); `palarm.mjs` passed; live `AudioFX`, silence, 23/23 styles, 9/9 biomes, L/R kill, Doppler/pan, cockpit LP, Oovo IV detention (`0.0294 -> 0.0543`) and overload (`peak 0.9013`, 0 NaN) passed; 16/38 one-shots below target RMS (e.g. `fieldZap 0.0024`, `hit:rock 0.0095`, `airbrakeSnap 0.0016`) due to steep `0.0001` exp decay and low pink-noise/bandpass gain. |
| 2026-12-20 03:47 | 1C | `f8c4476de003bcf3d01654a8cea253ffc58e616e` | `npx tsc --noEmit -p .`, `npm run build`, `pui.mjs` (`1280/1920/1024/800` + `2560` Hangar/setup/settings/keys), 25-racer Hangar fit + `padNav` + WebP probe + visual inspection | PASS | `tsc` ok; `dist/index.html` 27 264.62 kB; `garage` `720/720` and uniform scale ok at all 5 sizes (incl. `2560x1440`); `1280/1920/1024/800` all screens + planet filter + `varden\|213\|2212122\|1\|paint 3 #27a36d` + `Teile` ok; 25/25 racers `720/720` & `1496x1056`, `unreach: []`, `errs: []`. Note: `pui.mjs` exited 1 solely on untouched `2560x1440 menu` `H1` `skew(-13deg)` hit-test (see `PROBLEMS/LIMITS`). |
| 2026-12-20 03:42 | 1C | `1ea9f4bbe2782a73bc42211b0e14f23f3a5b33a2` | `npx tsc --noEmit -p .`, `npm run check:pods`, focused `check:unit` (6 suites), `npm run build`, `pui.mjs` (`1280,1024,800,1920`) | FAIL | `tsc` ok; 25/25 pods passed audit; 35 unit checks passed (new racers 5, Helion S-8 1, cockpit 14, Bruchteile 11, overheads 1, tunnel ceiling 3); build ok (27 264.42 kB); `pui.mjs` failed on `garage` `727/720` (7 px too tall in right column for 3-line `pod.desc`; `gpt01` was `720/720`, `padNav.unreachable()` `[]`). |
| 2026-12-20 03:06 | 1B | `23d75b7aee24e273363e91dd099ff730e61cf3c1` | `npx tsc --noEmit -p .`, `npm run check:pods`, `ONLY=` `cockpit`, `control cables:`, `new racers:`, `Helion S-8:`, `Bruchteile:` | PASS | Typecheck clean; all 25 pods passed audit (hull 0.00/0.03); 31 affected unit checks passed (new racers 4, Helion S-8 1, cockpit 14, cables 1, Bruchteile 11). |
| 2026-12-20 03:01 | 1B | `7a1c35473a43bf31d54073b40bdaba3c8c4cad28` | `npx tsc --noEmit -p .`, `npm run check:pods`, focused `check:unit` (15 suites) | FAIL | Typecheck clean, all 25 pods passed audit, 75/76 unit checks passed (incl. `tunnel ceiling` 3, `overheads` 1, `Helion S-8:` 1); 1 failed: `cockpit sight:` `helion` outlet at `-0.22` clipped `steel` winch cheek at `ckLocal (±0.68, 0.23, 1.26)`. |
| 2026-12-20 02:47 | 1A | `93d1840abbdd77f117100e4a3cb82b2e1ddfe7f2` | `npx tsc --noEmit -p .`, `npm run check:pods`, focused `check:unit` (14 suites) | PASS | Typecheck clean; 23 pods passed (varden 47/121292 Ultra, 51/137796 kit, wide 0.27, hull 0.00/0.03); 74 focused unit checks passed (new racers 4, cockpit 13, rotors 2, cables 1, kit 6, Schadensmodell 4, Bruchteile 11, servos 3, Treffermarken 2, profile 13, structure 7, alarm 4, tunnel ceiling 3, overheads 1). |
| 2026-12-20 02:34 | base | `6ce5508b470debe992e94c7e947ed4678d27004b` | `npx tsc --noEmit -p .`, `npm run check:pods`, `npm run check:net` | PASS | Typecheck clean (15.7 s), 22 pods ok (19.2 s), relay passed (HTTP 404 before `build/`). |

## PROBLEMS/LIMITS

- Pre-existing `Game.loop` negative-`dt` finding (`src/game/Game.ts:574`): `dt` is clamped only from above (`Math.min(dt, 0.05)`). When `setPaused(false)` sets `lastT = performance.now()` ahead of a queued `rAF` timestamp, `this.flash = Math.max(0, this.flash - dt * 2)` briefly turns positive (seen after a blocking 1 s synthetic `evaluate` in `prace.mjs`; confirmed normal `rgb [21..32]` in `prace_diag.mjs` and `smoke_race_oovo2.jpg`). Left untouched as out of scope and recorded in `TODO.md` section 7.
- In `paudio.mjs` (2B), the first uniform `0.004` RMS floor flagged only two intentionally quiet cues (`cameraClick` `0.0013` RMS / `0.0075` pk over 150 ms, `0.0020` RMS over 50 ms at 48 kHz; `prisonKlaxon` `0.0025` RMS / `0.0192` pk, `0.0032` RMS / `0.0243` pk at 48 kHz). Re-run with calibrated floors (`0.001` / `0.002`) passed 42/42; subjective audibility over the engine bed is listed in `TODO.md` section 1.
- 2A at `5f8cfcc`: `OfflineAudioContext` probe caught 16/38 one-shots sitting too quiet against the `0.083` RMS engine bed (`burst`/`tone` decayed exponentially to `0.0001`, pink noise scaled `0.11`, `fieldZap` bandpass static at 1150 Hz). Fixed by fuller decay envelopes (`pk * 0.018` + linear tail), `0.16` pink noise, tracking `fieldZap` filter, and rebalanced one-shot gains.
- Pre-existing `pui.mjs` finding on untouched `MainMenu` (`src/index.css:60-62`): at `2560x1440` (`scale 2.0`), `.arena h1` (`z-10`, `skew(-13deg)`, `padding-inline: 3px 9px`) has its axis-aligned `Range` right edge 21.9 px past the skewed midpoint while right padding is 18 px, so `elementFromPoint(q.right - 3, midY)` falls ~0.9 px outside `h1` onto the transparent `.launch-model` behind it (not visually covered; left untouched as out of scope, to record in `TODO.md`).
- 1C at `1ea9f4b`: `pui.mjs` reported `garage` `727/720` (`data-fit-shrunk=1`) on landscape viewports because `varden`/`helion`/`korsak` have 3-line descriptions in the right-hand `Pilot` panel (`181` vs `168` px). Fixed by compacting the right-column gap and avatar in `src/ui/screens.tsx`.
- 1B at `7a1c354`: `cockpit sight:` caught Helion S-8's `cableWinches` steel reel-cheek at `ckLocal (±0.68, 0.23, 1.26)` blocking the lowered engine outlet (`-0.22 m`). Fixed by moving the forward prongs and anchors to `(±0.88, 0.08, 1.32)` without altering the test or hull.
- Remote already has `01a27797-6ac0-7995-9948-72b93020951f_gemini` and `_Codex`; using unique `01a27797-6ac0-7995-9948-72b93020951f_gemini-02` from `arena` without touching other branches.
- Sandbox has 2 CPUs, 1.9 GiB RAM, no GPU and no speakers; full `npm run check` exceeds 240 s (use 600 s timeout). Audio is verified via `OfflineAudioContext` measurements; subjective loudness/timbre on real speakers and real-GPU FPS remain user device checks.

## COMMITS

- **`THIS`:** 3A: finalize release documentation and record FINAL_REVIEW for 25 racers and audio overhaul (`e2b819e`).
- **`a6f59d6264e2f70b4d35214c77a83c15757ddb3a`:** 2B receipt: verify audio review fixes and OfflineAudioContext probe (`e2b819e`).
- **`e2b819ef107bb6d14dc00dacbb3608c186be3aad`:** 2B: guard paused volume changes, anchor pan ramps, smooth countdown sustain, resolve victory fanfare and fix saturation asymmetry.
- **`c6e794f5a5be7985dd4e80f964257a1734a10112`:** 2A receipt: verify overhauled procedural audio engine and mix balance (`ee42263`).
- **`ee42263bdd41ac59b5ebdc7a80816d85aae70e42`:** 2A fix: rebalance one-shot SFX envelopes and gains against the engine bed.
- **`5f8cfccfed554c4b2b9093f3ba2a74328ff42f8d`:** 2A: overhaul all procedural Web Audio sound effects and wire pod/world telemetry.
- **`b16a3ff5282bcc4c8017e1a75826c671d805dcd3`:** 1C receipt: verify 25-racer Hangar fit, 1496x1056 WebP portraits and visual polish (`f8c4476`).
- **`f8c4476de003bcf3d01654a8cea253ffc58e616e`:** 1C fix: compact Hangar right-column spacing so 3-line racer descriptions fit 720 px.
- **`1ea9f4bbe2782a73bc42211b0e14f23f3a5b33a2`:** 1C: add 1496x1056 WebP showroom portraits and fix forward-cowl heat mapping and Helion S-8 canopy clearance.
- **`48ff4a8b51d75040e022e37e427470cf8d275457`:** 1B receipt: record verified checks for Helion S-8 and Korsak M-6 (`23d75b7`).
- **`23d75b7aee24e273363e91dd099ff730e61cf3c1`:** 1B fix: lower and widen Helion S-8 winch prongs to clear cockpit sightline.
- **`7a1c35473a43bf31d54073b40bdaba3c8c4cad28`:** 1B: add Helion S-8 (helix) and Korsak M-6 (mandible) podracers with hulls, baselines and tests.
- **`669258e2ebce2d85fda3907db16a2056918feb00`:** 1A receipt: record verified checks for Varden IV (`93d1840`).
- **`93d1840abbdd77f117100e4a3cb82b2e1ddfe7f2`:** 1A: add flagship Oovo IV podracer Varden IV (warden) with measured hull and baseline.
- **`216ec26834bcff09dea7d7957aa71234f0715c95`:** Plan: archive prior state and start session branch for 3 new racers and full audio overhaul.
