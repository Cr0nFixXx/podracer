# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `arena` at `6ce5508b470debe992e94c7e947ed4678d27004b`

**Session Branch:** `01a27797-6ac0-7995-9948-72b93020951f_gemini-02`

**Last Successful Commit:** `f8c4476de003bcf3d01654a8cea253ffc58e616e`

**Remote:** `origin`

**Pull Request:** Not opened. Commit and push to the session branch are authorized; PR creation and merge into `arena` are not authorized by the prompt.

## TASK DESCRIPTION

**Session Number:** 2

**Goal:** Add the flagship Oovo IV twin-engine Podracer (Varden IV) first, design two additional from-scratch futuristic mechanical Star Wars Podracers (Helion S-8 and Korsak M-6) with full native integration and showroom portraits, and overhaul all procedural sound effects in the game.

**Scope and exclusions:** Keep all 22 existing racers, their IDs, physics shapes, saved profiles, tracks and controls intact. No number plates on pods, no film grain, no excessive bloom. Never edit `package.json` or `vite.config.ts` by hand. Never push to `arena` or reuse colliding branch `01a27797-6ac0-7995-9948-72b93020951f_gemini`. Prior completed state archived in `docs/verlauf/2026-12-19-vulkanwelt-oovo-state.md`.

**Acceptance criteria:** 25 playable racers (3 new unique engine styles, cockpits, pilots, layouts, damage models, far-LOD silhouettes, control leaves, measured hulls, transparent 1496x1056 WebP showroom frames, hangar list fits 1280x720 without scrolling or shrinking). All sound effects in `src/game/audio.ts` and `src/game/Game.ts` upgraded (per-style twin-turbine synthesis, binder hum, boost/overheat, airbrake, surface-aware wake/slide, repair, impacts, part-break, explosions, field zap, gate slam, Doppler rivals/flyby, weather, biome ambience incl. Oovo IV drone, wildlife, race cues, stereo reverb/echo) while keeping splitscreen/online/pause and boost-alarm contracts intact.

**Required checks:** Per-step focused checks (`tsc`, `check:pods`, relevant `ONLY=` unit checks) after verified push; headless Chromium visual inspection of all 3 new pods, hangar fit check, `palarm.mjs` and `OfflineAudioContext` audio probe; final `npm run check` (tsc, unit, pods, 17-track sim, net), `npm run build`, and `npm run build:web`.

## TODO PROGRESS LIST

1. [x] *Part 1: Neue Podracer (22 -> 25 Racer)*
   - [x] *1A: Flaggschiff-Podracer Varden IV (Oovo IV, Triebwerk `warden`) integrieren*
   - [x] *1B: Zwei weitere eigene Podracer Helion S-8 (`helix`) und Korsak M-6 (`mandible`) integrieren*
   - [x] *1C: Showroom-Porträts (1496x1056 WebP), Sichtprüfung und Hangar-Layout (25 Racer) abschließen*
2. [ ] *Part 2: Soundeffekte*
   - [ ] *2A: Sämtliche Soundeffekte in `audio.ts` und `Game.ts` überarbeiten und per Unit-Test sowie OfflineAudioContext prüfen*
3. [ ] *Part 3: Abschlussprüfung und Dokumentation*
   - [ ] *3A: Vollständige Release-Checks, beide Builds, Browser-Prüfung und Projektdokumentation abschließen*

## DETAILS

### CURRENT PART/STEP

**Step:** 2A

**Status:** `PENDING_CHECKS`

2A mix-balance fix after the `OfflineAudioContext` probe on `5f8cfcc` passed live init, `palarm.mjs`, all 23 stereo engine styles, all 9 biomes, silence contracts, Doppler/panning, cockpit damping and overload limiting (peak `0.9013`, 0 NaN/Inf, 0 console errors), but flagged 16/38 one-shots as too quiet relative to the `0.083` RMS cruise engine bed (caused by `exponentialRampToValueAtTime(0.0001)` dropping too fast, quiet `0.11` pink-noise scaling, and `fieldZap`'s static narrow bandpass). Updated `burst()`/`tone()` to decay to `pk * 0.018` with a 22–25 ms linear fade-out, raised pink-noise scale to `0.16`, swept `fieldZap`'s bandpass with the arc, raised impact/part-break/aero/rockfall/respawn/bellow gains, widened nacelle stereo spread (`0.48`/`0.64`), and brightened `helix` (`whineHz 1740`, `cutoff 920`).

### NEXT STEP

Run post-push 2A fix checks on the verified SHA: `npx tsc --noEmit -p .`, `ONLY=audio:` & `ONLY=alarm:` unit checks, `npm run harness:build`, `palarm.mjs`, and `paudio.mjs` (`OfflineAudioContext` + live `AudioFX` probe).

### LAST CHANGES

#### FILES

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

- **1C** (`f8c4476de003bcf3d01654a8cea253ffc58e616e`): Added `varden.webp` (269 218 B), `helion.webp` (272 858 B) and `korsak.webp` (243 440 B) (`1496x1056` RGBA `VP8X`, `edge_max_a = 0`, 25 total); fixed forward-cowl `aLiv.y` heat mapping (`spanLiv`) and Helion S-8 canopy clearance (`lyr` -> `aero`, `sy = 0.76`, `helion` Ultra `45/94 300`, hull re-measured); compacted Hangar right column after `1ea9f4b` caught `727/720`. All 25 pods pass audit and 35 focused unit checks (unchanged since `1ea9f4b`); `tsc`, `npm run build` (27 264.62 kB), all 25 Hangar racers (`720/720`, `1496x1056`, `padNav.unreachable() = []`, 0 errors) and `pui.mjs` at `1280/1920/1024/800` plus `2560` `setup/garage/settings/keys/scale` passed (pre-existing `2560x1440 menu` `skew(-13deg)` hit-test note in `PROBLEMS/LIMITS`).
- **1B** (`23d75b7aee24e273363e91dd099ff730e61cf3c1`): Helion S-8 (`helix`, Ultra 46/94 232, kit 50/110 736, far 3/852, hull 96 corners) and Korsak M-6 (`mandible`, Ultra 47/87 696, kit 51/104 200, far 3/684, hull 116 corners) verified after fixing Helion's winch-prong sightline from `7a1c354`. All 25 pods passed audit; `cockpit` (14), `new racers:` (4), `Helion S-8:` (1), `control cables:` (1), `Bruchteile:` (11) passed; remaining suites incl. `tunnel ceiling` (3) and `overheads` (1) passed on identical hulls at `7a1c354`.
- **1A** (`93d1840abbdd77f117100e4a3cb82b2e1ddfe7f2`): Varden IV (`warden`) integrated and verified. Typecheck clean, pod audit passed for all 23 racers (Ultra 47/121 292, kit max 51/137 796, rival q2 38/21 332, far 3/696, wide 0.27, hull 0.00/0.03), and 74 focused unit checks passed across 14 suites including `tunnel ceiling` and `overheads`.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-20 03:59 | 2A | `THIS` | `npx tsc --noEmit -p .`, `ONLY=audio:` & `ONLY=alarm:` unit checks, `npm run harness:build`, `palarm.mjs`, `paudio.mjs` | PENDING | Awaiting verified push of 2A mix-balance fix. |
| 2026-12-20 03:57 | 2A | `5f8cfccfed554c4b2b9093f3ba2a74328ff42f8d` | `npx tsc --noEmit -p .`, `ONLY=` `audio:`/`alarm:`/`split:`/`online:`, `npm run harness:build`, `palarm.mjs`, `paudio.mjs` | FAIL | `tsc` ok; 25 unit checks passed (audio 3, alarm 4, split 8, online 10); `palarm.mjs` passed; live `AudioFX`, silence, 23/23 styles, 9/9 biomes, L/R kill, Doppler/pan, cockpit LP, Oovo IV detention (`0.0294 -> 0.0543`) and overload (`peak 0.9013`, 0 NaN) passed; 16/38 one-shots below target RMS (e.g. `fieldZap 0.0024`, `hit:rock 0.0095`, `airbrakeSnap 0.0016`) due to steep `0.0001` exp decay and low pink-noise/bandpass gain. |
| 2026-12-20 03:47 | 1C | `f8c4476de003bcf3d01654a8cea253ffc58e616e` | `npx tsc --noEmit -p .`, `npm run build`, `pui.mjs` (`1280/1920/1024/800` + `2560` Hangar/setup/settings/keys), 25-racer Hangar fit + `padNav` + WebP probe + visual inspection | PASS | `tsc` ok; `dist/index.html` 27 264.62 kB; `garage` `720/720` and uniform scale ok at all 5 sizes (incl. `2560x1440`); `1280/1920/1024/800` all screens + planet filter + `varden\|213\|2212122\|1\|paint 3 #27a36d` + `Teile` ok; 25/25 racers `720/720` & `1496x1056`, `unreach: []`, `errs: []`. Note: `pui.mjs` exited 1 solely on untouched `2560x1440 menu` `H1` `skew(-13deg)` hit-test (see `PROBLEMS/LIMITS`). |
| 2026-12-20 03:42 | 1C | `1ea9f4bbe2782a73bc42211b0e14f23f3a5b33a2` | `npx tsc --noEmit -p .`, `npm run check:pods`, focused `check:unit` (6 suites), `npm run build`, `pui.mjs` (`1280,1024,800,1920`) | FAIL | `tsc` ok; 25/25 pods passed audit; 35 unit checks passed (new racers 5, Helion S-8 1, cockpit 14, Bruchteile 11, overheads 1, tunnel ceiling 3); build ok (27 264.42 kB); `pui.mjs` failed on `garage` `727/720` (7 px too tall in right column for 3-line `pod.desc`; `gpt01` was `720/720`, `padNav.unreachable()` `[]`). |
| 2026-12-20 03:06 | 1B | `23d75b7aee24e273363e91dd099ff730e61cf3c1` | `npx tsc --noEmit -p .`, `npm run check:pods`, `ONLY=` `cockpit`, `control cables:`, `new racers:`, `Helion S-8:`, `Bruchteile:` | PASS | Typecheck clean; all 25 pods passed audit (hull 0.00/0.03); 31 affected unit checks passed (new racers 4, Helion S-8 1, cockpit 14, cables 1, Bruchteile 11). |
| 2026-12-20 03:01 | 1B | `7a1c35473a43bf31d54073b40bdaba3c8c4cad28` | `npx tsc --noEmit -p .`, `npm run check:pods`, focused `check:unit` (15 suites) | FAIL | Typecheck clean, all 25 pods passed audit, 75/76 unit checks passed (incl. `tunnel ceiling` 3, `overheads` 1, `Helion S-8:` 1); 1 failed: `cockpit sight:` `helion` outlet at `-0.22` clipped `steel` winch cheek at `ckLocal (±0.68, 0.23, 1.26)`. |
| 2026-12-20 02:47 | 1A | `93d1840abbdd77f117100e4a3cb82b2e1ddfe7f2` | `npx tsc --noEmit -p .`, `npm run check:pods`, focused `check:unit` (14 suites) | PASS | Typecheck clean; 23 pods passed (varden 47/121292 Ultra, 51/137796 kit, wide 0.27, hull 0.00/0.03); 74 focused unit checks passed (new racers 4, cockpit 13, rotors 2, cables 1, kit 6, Schadensmodell 4, Bruchteile 11, servos 3, Treffermarken 2, profile 13, structure 7, alarm 4, tunnel ceiling 3, overheads 1). |
| 2026-12-20 02:34 | base | `6ce5508b470debe992e94c7e947ed4678d27004b` | `npx tsc --noEmit -p .`, `npm run check:pods`, `npm run check:net` | PASS | Typecheck clean (15.7 s), 22 pods ok (19.2 s), relay passed (HTTP 404 before `build/`). |

## PROBLEMS/LIMITS

- 2A at `5f8cfcc`: `OfflineAudioContext` probe caught 16/38 one-shots sitting too quiet against the `0.083` RMS engine bed (`burst`/`tone` decayed exponentially to `0.0001`, pink noise scaled `0.11`, `fieldZap` bandpass static at 1150 Hz). Fixed by fuller decay envelopes (`pk * 0.018` + linear tail), `0.16` pink noise, tracking `fieldZap` filter, and rebalanced one-shot gains.
- Pre-existing `pui.mjs` finding on untouched `MainMenu` (`src/index.css:60-62`): at `2560x1440` (`scale 2.0`), `.arena h1` (`z-10`, `skew(-13deg)`, `padding-inline: 3px 9px`) has its axis-aligned `Range` right edge 21.9 px past the skewed midpoint while right padding is 18 px, so `elementFromPoint(q.right - 3, midY)` falls ~0.9 px outside `h1` onto the transparent `.launch-model` behind it (not visually covered; left untouched as out of scope, to record in `TODO.md`).
- 1C at `1ea9f4b`: `pui.mjs` reported `garage` `727/720` (`data-fit-shrunk=1`) on landscape viewports because `varden`/`helion`/`korsak` have 3-line descriptions in the right-hand `Pilot` panel (`181` vs `168` px). Fixed by compacting the right-column gap and avatar in `src/ui/screens.tsx`.
- 1B at `7a1c354`: `cockpit sight:` caught Helion S-8's `cableWinches` steel reel-cheek at `ckLocal (±0.68, 0.23, 1.26)` blocking the lowered engine outlet (`-0.22 m`). Fixed by moving the forward prongs and anchors to `(±0.88, 0.08, 1.32)` without altering the test or hull.
- Remote already has `01a27797-6ac0-7995-9948-72b93020951f_gemini` and `_Codex`; using unique `01a27797-6ac0-7995-9948-72b93020951f_gemini-02` from `arena` without touching other branches.
- Sandbox has 2 CPUs, 1.9 GiB RAM, no GPU and no speakers; full `npm run check` exceeds 240 s (use 600 s timeout). Audio is verified via `OfflineAudioContext` measurements; subjective loudness/timbre on real speakers and real-GPU FPS remain user device checks.

## COMMITS

- **`THIS`:** 2A fix: rebalance one-shot SFX envelopes and gains against the engine bed.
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
