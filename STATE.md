# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `arena` at `6ce5508b470debe992e94c7e947ed4678d27004b`

**Session Branch:** `01a27797-6ac0-7995-9948-72b93020951f_Codex-02`

**Last Successful Commit:** `146e4ac9d3a3320971651115855fa96344972de5`

**Remote:** `origin`

**Pull Request:** No existing PR. Only the session branch is authorized for publication; no merge.

## TASK DESCRIPTION

**Session Number:** 2

**Goal:** Integrate Vortex-09 from the original viewer first, build two original machines and improve the racing soundscape.

**Scope and exclusions:** Native racer assembly, game audio and related UI, tests and documentation. Preserve profiles, IDs, the 22 existing racers, tracks and multiplayer rules. [Previous state](docs/verlauf/2026-12-19-vulkanwelt-state.md).

**Acceptance criteria:** 25 selectable racers, individual pilots, driving and damage models, factory frames, working LOD and tuning. Distinct, spatial and level-controlled effects.

**Required checks:** Targeted units, pod audit, showroom and Web Audio probes per change. Release: npm run check, npm run build, npm run build:web and game harness.

## TODO PROGRESS LIST

1. [x] *Racers*
   - [x] *1A: Adapt Vortex-09 to the game assembly and hangar.*
   - [x] *1B: Add two independent designs and their factory frames.*
2. [x] *Audio*
   - [x] *2A: Redesign motion, impact, feedback, ambience and spatial sound.*
3. [ ] *Release*
   - [ ] *3A: Validate gameplay, profiles, offline and web builds.*

## DETAILS

### CURRENT PART/STEP

**Step:** 3A

**Status:** `PENDING_CHECKS`

Release candidate: regression check for a saved 22-racer profile on both seats, isolated audio tests for nine signals and six drive transitions. 1A and 1B are the matching history recovered from `_Codex` (same task and arena pin); only the fresh `_Codex-02` branch is the publication target.

### NEXT STEP

Verify the published 3A SHA, run both builds, full checks, offline and hosted browser tests, soundProbe and the Oovo IV race harness.

### LAST CHANGES

#### FILES

- 3A: `tools/ci/unit.ts` adds old profile coverage. `tools/harness/audioProbe.ts` checks race and drive signals individually. `tools/harness/build.mjs` supplies an inline test page icon.
- 2A receipt: `STATE.md` only. Verify the 4.2 s preview automation, pause, volume, stereo placement and model selection.
- 2A: `src/game/{audio,audioKit,soundDesign,driveAudio,ambientAudio,raceCues}.ts` implement the audio graph and signal design. `Game.ts`, `playerView.ts`, `wildlife.ts`, `world.ts` connect race events and listener orientation.
- 2A: `src/App.tsx`, `src/ui/{screens,EngineTest}.tsx`, `src/ui/useMenuAudio.ts`: menu confirmations and timed engine test. `tools/ci/unit.ts` and `tools/harness/{game,audioProbe}.ts`: regression coverage.
- 1B: STATE.md only: confirm corrected protection, Khepra S6 and Helix Q-7.
- 1B: src/game/podDamage.ts: tune only Khepra front, belly, top and shoulder protection.
- 1B: src/game/{inductionEngines,data,pod*}.ts, src/assets/lineup/{khepra,helix}.webp, measured podHulls and tools/ci: native builds, collision, control leaves, far models and damage tests.
- 1A: STATE.md only: verified published Vortex and factory portrait.
- 1A: src/game/{data,vortex,pod*,showroom}.ts, src/game/podHulls.json, src/assets/lineup/vortex.webp, src/ui/screens.tsx and tools/ci: new pilot, cockpit, assembly, damage, mounts, controls, measured budgets, profiles and matching portrait.
- `STATE.md`: new branch, checklist, validation scope and recovery point.
- `docs/verlauf/2026-12-19-vulkanwelt-state.md`: preserved previous completed state from `22fb74e`.

#### COMPLETED STEPS

- 2A (`146e4ac`): 45 audio cases each at 24 and 48 kHz plus two sample-accurate preview tests. Oovo IV race, pause, six cameras, mute, disposal, 25 hangar entries, selection and saved profile verified.
- 1B (`53720ffaf`): All 358 units passed after Khepra guard correction. Native counts match all 25 models, no overflow at 1280x720, live damage for both new pilots. Original 22 model counts, shapes, hulls and budgets unchanged.
- 1A (`7580b69db`): 357 units including vault clearance, audit and browser stats for 23 models passed. Vortex 43 draws / 111204 triangles on Ultra. 1280x720 hangar, selection and live damage passed.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-20T02:41Z | 3A | `THIS` | npm run build:web; npm run check; npm run build; Chromium menu, audio and race tests | PENDING | Test release candidate after checking the GitHub tip. |
| 2026-12-20T02:40Z | 3A | `c1c2640a5bff9ea84d9c2f7d01d604c44ae386f2` | Chromium WebGPU Oovo IV Helix smoke test, all console errors fatal | FAIL | Race, boost and pause worked. Generated harness page requested a missing favicon. Add a data URL icon as in the main app and rerun. |
| 2026-12-20T02:36Z | 2A | `146e4ac9d3a3320971651115855fa96344972de5` | tsc; ONLY=sound: and ONLY=alarm: npm run check:unit; npm run harness:build; Chromium soundProbe, alarmProbe, Hangar and Oovo-IV plough | PASS | Eight focused units, 45 cases per rate, stress peaks 0.732 and 0.688, silent mute and second world, 7 alarm levels. Vortex pressure 0.995; pause gain 0, resumed 0.55, closed. No browser errors. |
| 2026-12-20T02:10Z | 1B | `2044278005474ea9de4deb252444295b4f50e2e8` | verify `_Codex`; npm run check; harness statsAll; select each racer in Hangar | PASS | 358 units, 25 models, 17 tracks, relay; all 25 geometry rows identical. New stock views fit 1280x720 without shrinking. |
| 2026-12-20T01:52Z | 1B | `53720ffaf2c2831512c73b5008e79680476e0f41` | npx tsc --noEmit -p .; POD audits; npm run check:unit; npm run harness:build; Chromium WebGL2 hangar and statsAll() | PASS | All 358 units passed after Khepra guard correction. Native counts match all 25 models, no overflow at 1280x720, live damage for both new pilots. Original 22 model counts, shapes, hulls and budgets unchanged. |
| 2026-12-20T01:48Z | 1B | `b34af2f6802d633a713c8ab6f44338fe0e869d88` | tsc; POD audits; npm run check:unit; hangar and statsAll() after unit success | FAIL | Khepra initial damage factor 0.882 was below 0.9 with both shields intact. Rebalance its armour and guards; leave thresholds unchanged. |
| 2026-12-20T01:38Z | 1A | `7580b69dbdbb0d705311d7b980e3d986fef69e6e` | npx tsc --noEmit -p .; npm run check:unit; POD=vortex npm run check:pods; npm run harness:build; Chromium WebGL2 hangar and statsAll() | PASS | 357 units including vault clearance, audit and browser stats for 23 models passed. Vortex 43 draws / 111204 triangles on Ultra. 1280x720 hangar, selection and live damage passed. |
| 2026-12-20T01:23Z | 1A | `6ce5508b470debe992e94c7e947ed4678d27004b` | npm ci; npm run check | PASS | Baseline: 356 units, 22 pods, 17 courses, relay. No web build yet: root returned the expected 404. |

## PROBLEMS/LIMITS

- c1c2640: WebGPU harness requested `/favicon.ico` (HTTP 404, reproduced in Chromium without loading a track). Keep error assertions strict and serve a self-contained test page.
- 2A preflight: a software renderer stall delayed the test stand timer. Schedule the 4.2 s preview and final fade on the audio clock. Setting pause gain via a future render quantum left a stale value of 0.6; cancelling automation and setting it synchronously restored zero. Both issues reproduced and retested before commit.
- b34af2f68: Khepra initial damage factor 0.882 was below 0.9 with both shields intact. Rebalance its armour and guards; leave thresholds unchanged.
- Software renderer, virtual input and offline audio measurements only. No listening test or hardware performance claims.

## COMMITS

- **`THIS`:** 3A: Validate legacy two-seat profiles, all signal families and self-contained harness pages.
- **`c1c2640a5bff9ea84d9c2f7d01d604c44ae386f2`:** 2A pass: stereo mix, timed engine test and live race audio verified on the published SHA.
- **`146e4ac9d3a3320971651115855fa96344972de5`:** 2A: Spatial race audio, 25 drive signatures, impact and environmental effects, menu and engine test.
- **`2044278005474ea9de4deb252444295b4f50e2e8`:** 1B pass: All 358 units passed after Khepra guard correction. Native counts match all 25 models, no overflow at 1280x720, live damage for both new pilots. Original 22 model counts, shapes, hulls and budgets unchanged.
- **`53720ffaf2c2831512c73b5008e79680476e0f41`:** 1B fix: Khepra initial damage factor 0.882 was below 0.9 with both shields intact. Rebalance its armour and guards; leave thresholds unchanged.
- **`b34af2f6802d633a713c8ab6f44338fe0e869d88`:** 1B pending: Construct Khepra S6 with formed shell plates and Helix Q-7 with helical induction conductors, individual pilots, cradles and breakable assemblies.
- **`5697157c99fa4ecd149c427cb3b97d47a5d782dd`:** 1A pass: 357 units including vault clearance, audit and browser stats for 23 models passed. Vortex 43 draws / 111204 triangles on Ultra. 1280x720 hangar, selection and live damage passed.
- **`7580b69dbdbb0d705311d7b980e3d986fef69e6e`:** 1A pending: Adapt the viewer VORTEX-09, divided bow, 28 swept blades, independent arc tint and five detachable parts to the racing assembly.
- **`002ee4a34138521a2804d891293af9eede8e6261`:** 1A: Pin arena and archive the preceding release log.
