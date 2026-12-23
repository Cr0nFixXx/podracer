# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `arena` at `6ce5508b470debe992e94c7e947ed4678d27004b`

**Session Branch:** `01a27797-6ac0-7995-9948-72b93020951f_Codex_05`

**Last Successful Commit:** `556b282dd9df67093a5d9ad8b336378d4f110b31`

**Remote:** `origin`

**Pull Request:** No PR for this session. Only the session branch is authorized for publication. No merge.

## TASK DESCRIPTION

**Session Number:** 26

**Goal:** Replace floating headlights, stabilize daytime tunnel and arch crossings, reduce Ultra workload with a large field, and add rear vision.

**Scope and exclusions:** New session on the merged Codex tip (PR #22, [previous work](docs/verlauf/2026-12-22-codex-04-state.md)). Preserve quality presets, physics, racing lines, saved bindings, two local views and online controls.

**Acceptance criteria:** Fitted lights for each model, no white balls. Visible indoor haze and gradual light transitions. Conservative visibility rejection without changing the visible detail settings or shadow and reflection coverage. Rebindable rear view with automatic return to the chosen camera.

**Required checks:** Focused CPU tests and browser probes for each part. Final npm run check, build:web, build and harness:build, WebGPU and WebGL2 validation, camera and profile checks.

## TODO PROGRESS LIST

9. [x] *Lighting, visibility and camera*
   - [x] *9A: Fit the headlights and their beam origins to the actual moving inlets.*
   - [x] *9B: Stabilize daylight and fog across portals and overhead structures.*
   - [x] *9C: Cull occluded geometry and reduce Ultra field costs.*
   - [x] *9D: Add rear view, test both rendering paths and complete release documents.*

## DETAILS

### CURRENT PART/STEP

**Step:** 9D

**Status:** `FINAL_REVIEW`

Resumed at the verified 9D fix without a new baseline. All four steps passed. The last gameplay change is `556b282dd9df67093a5d9ad8b336378d4f110b31`. This receipt only updates the [release notes and test record](docs/verlauf/2026-12-23-rueckblick-und-licht.md) and project documentation.

### NEXT STEP

On the target GPU compare sustained frame times with ten rivals using identical Ultra settings. Keep the branch separate until explicitly authorized for PR or merge.

### LAST CHANGES

#### FILES

- 9D receipt: `STATE.md`, `HANDOFF.md`, `README.md`, `TODO.md`, `DESIGN.md`, `docs/regeln/`, `docs/verlauf/`: player controls, developer constraints, reproducible results and remaining device checks.
- 9D fix: `src/game/{Game,audio}.ts` prevent duplicate pause-key requests and handle pending transitions when a view closes; `tools/harness/{audioProbe,game}.ts` add a live `pauseExitProbe()` regression.
- `src/game/{keymap,playerView,Game}.ts`: rear bindings, per-view override, inlet clearance, portal clamp, audio, camera cuts and input cleanup.
- `src/ui/{KeyBindings,Hud,RaceView,screens}.tsx`: controls, binding-aware hints and rear indicator in the timer row.
- `tools/ci/unit.ts`: focused rear-view tests for migration, screen ownership, framing and vaults.
- `src/game/{courseView,trackMesh,world,groundCover,Game}.ts`: conservative terrain mask and pass-local static index spans. Shadows, mirrors, animated scenery and forced warm-up geometry retain their own passes.
- `src/game/{podAssembly,podModel,podMaterials,wreckage}.ts`: per-face alloy tags within shadow-equivalent batches. Preserve original finishes for detached parts.
- `tools/ci/{unit.ts,pods.ts,pods-baseline.json}`, `tools/harness/{field,game}.ts`: geometry tests, refreshed rival draw counts only and deterministic ten-rival A/B probe.
- `src/game/{portalLight,Game,playerView,atmosphere,post,sunShafts}.ts`: camera-local shelter, vault clamp, suspended dust and a one-texel GPU light history per view.
- `tools/ci/unit.ts`, `tools/harness/{portal.ts,build.mjs}`: camera/roof tests and a repeatable solar edge comparison.
- `src/game/{Game,lights,podModel,showroom}.ts`, `src/assets/lineup/`, `tools/{ci/unit,harness/pods}.ts`: one instanced projector batch for each scene, two bank anchors per model, coordinated road light, failure cutout, live previews and tests.
- `STATE.md`, `docs/verlauf/2026-12-22-codex-04-state.md`: preserve the previous receipt and record the task.

#### COMPLETED STEPS

- 9D `556b282dd9df67093a5d9ad8b336378d4f110b31`: The pending Web Audio cancellation is resolved. Both camera paths, split layouts, bindings, audio probes, release builds and the 399-test suite passed.
- 9C `0f8ff33aa367eb442472dfdcef1aab59a6e98e7e`: Typecheck, focused units, audit, portal, models and paired frames passed. Six views per backend: 25298518 to 23459543 submitted triangles and 5407 to 5258 draws with terrain filtering; the alloy pairing was active in both passes.
- 9B `7c8849e92a700e5b4f9ddb224174a944e2ca7cbd`: Solar-mask peak 2.83/255 instead of 19.02/255, final rise 18.81/255. Real Boonta shelter decayed smoothly after the pilot cleared the vault on both backends.
- 9A `0a342796d777858bc6050f05a49cb21e1de1c6f7`: All 25 mounting plans passed the frame, failure and count checks. The hardware is instanced outside the original hull draws.
- Previous release and new baseline verified.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-23T03:42Z | 9D | `556b282dd9df67093a5d9ad8b336378d4f110b31` | Chromium WebGPU, completed-frame capture | PASS | Rechecked the stacked HUD on each seat separately and the six camera returns after GPU submission. Exit closed the live audio contexts. |
| 2026-12-23T03:38Z | 9D | `556b282dd9df67093a5d9ad8b336378d4f110b31` | Chromium WebGL2 and WebGPU, keyboard and two virtual controllers, offline and HTTP | PASS | Six returns per backend. Independent and simultaneous rear views in both layouts. Saved remaps and four resolutions per build. 327 audio cases and seven alarm levels. Both portal probes 2.83 peak, 18.81 rise, statsAll exact 25/25, no console errors. |
| 2026-12-23T03:31Z | 9D | `556b282dd9df67093a5d9ad8b336378d4f110b31` | npm run build:web, check, build, harness:build | PASS | 399 unit checks, all 25 racers, 17 simulations, relay HTTP 200, 103 web files and 30661143-byte standalone HTML. |
| 2026-12-23T03:26Z | 9D | `556b282dd9df67093a5d9ad8b336378d4f110b31` | Published SHA verified, live pauseExitProbe, tsc, focused checks | PASS | 12 exits closed cleanly; another 12 passed with the audio suite. 44 focused tests: rear, padnav, split, online, sound, alarm, cockpit sight. |
| 2026-12-23T02:40Z | 9D | `1716b43f32c511f15726b2c6c24b6c724a99a59a` | Repeated WebGL2 rear key, pause/resume, then immediate dispose | FAIL | Three unhandled resume() rejections. Isolated live AudioFX reproduction: nine InvalidStateError rejections in three runs. |
| 2026-12-23T02:34Z | 9D | `1716b43f32c511f15726b2c6c24b6c724a99a59a` | Focused checks, builds, check, harness:build and first Chromium pass | PASS | 39 focused, 399 units, 25 pods, 17 tracks, net 200; six returns on both backends, split stack and side, remaps and four resolutions passed before the follow-up exit failure. |
| 2026-12-23T00:55Z | 9C | `0f8ff33aa367eb442472dfdcef1aab59a6e98e7e` | Chromium WebGL2 and WebGPU: portal, statsAll, show, fieldFrame | PASS | Both 44-frame probes peak 2.83/255, rise 18.81. Both 25-row audits match, four renders clean. Boonta 230/876/940/1840/2715/3740, Ultra vehicle geometry, 10 rivals, 0 differing channels, 303 main and 70 shadow rival draws per pass. |
| 2026-12-23T00:51Z | 9C | `0f8ff33aa367eb442472dfdcef1aab59a6e98e7e` | tsc, focused units, check:pods and harness:build | PASS | 25 focused tests passed, 25 models within limits and unchanged triangle counts. |
| 2026-12-22T20:21Z | 9B | `f523793cca0c2a531d2721f2a584c95d72a8b942` | Recovery: check, harness:build, Chromium portal, lamps and ten-rival baseline | PASS | 390 units, 25 exact browser rows, 17 tracks, relay 200, both backends peak 2.83/255 and rise 18.81/255. Six Boonta frames: 359 main and 180 shadow rival draws per view. |
| 2026-12-22T06:59Z | 9B | `9551f61370c81db3818e81d9382d484a1c776393` | Recovery: npm run check, harness:build, portal and lamp probes in Chromium | PASS | 390 unit checks; 25 browser model rows; 17 simulations; HTTP 200. Four renders, two 44-frame light probes, peak 2.83/255 on both APIs. |
| 2026-12-22T02:57Z | 9B | `7c8849e92a700e5b4f9ddb224174a944e2ca7cbd` | npm run harness:build, npm run check, Chromium portal.html, pods.html and game.html on WebGL2/WebGPU | PASS | 390 units, 25 matching model rows, 17 tracks, relay HTTP 200. Both 44-frame probes peak 2.83/255, four lamp views, Boonta day shafts enabled at samples 863-951, zero console errors. |
| 2026-12-22T02:33Z | 9A | `e9d8788dcf807aefeab1db0b45af4e5acaa4d14c` | Resumed baseline, npm run check, harness:build, statsAll, 4 lamp views | PASS | 388 unit checks, 25 model rows, 17 tracks, relay HTTP 200, no WebGL2 or WebGPU console errors. |
| 2026-12-22T02:12Z | 9A | `0a342796d777858bc6050f05a49cb21e1de1c6f7` | tsc, eight focused tests, check:pods, statsAll, harness:build and Chromium | PASS | 25 matching model rows; Vortex and stacked Quadra rival on WebGL2, GPT-01 and slotted Manta on WebGPU. No browser errors. |
| 2026-12-22T02:00Z | 9A | `f1e1ca8594662c75a85a11c03f0470dc721f481f` | Restored 05 baseline, npm run harness:build and npm run check | PASS | 387 units, 25 racers, 17 simulations, net HTTP 200. |
| 2026-12-22T01:40Z | 9A | `45b95dce948a09001e2ca1dbdf3b2f0058a5076c` | npm run check and harness:build before changes | PASS | 387 unit checks, 25 racers, 17 tracks, relay HTTP 200; clean snapshot and merged history matched. |

## PROBLEMS/LIMITS

- Resolved 9D: rapid exit after unpausing could close the context before `resume()` resolved on `1716b43`. The new regression passed on `556b282`; only the expected cancellation of a disposed seat is silent.
- No physical controller, sustained hardware GPU timing or real LAN playtest in this session. See `TODO.md` section 1.
- Browser comparisons use software graphics. Do not report hardware frame rates from them.
- Initial optional Ultra benchmark of the prior game on software WebGPU lost its adapter. Do not use those numbers. Compare identical settings and real frames for 9C.

## COMMITS

- **`THIS`:** 9D receipt: document the verified rear-view, lighting, visibility and audio release.
- **`556b282dd9df67093a5d9ad8b336378d4f110b31`:** 9D fix: Handle pending playback cancellations when leaving a race.
- **`1716b43f32c511f15726b2c6c24b6c724a99a59a`:** 9D: Add a rebindable hold-to-look-back camera per player.
- **`3191acf45467018f1e47d5aa5645fdc04cb754be`:** 9C receipt: Verify terrain filtering and the rival batches on both backends.
- **`0f8ff33aa367eb442472dfdcef1aab59a6e98e7e`:** 9C: Bound static submissions to each camera and batch compatible rival alloys.
- **`2c6b7353c52dbd272fca0621aa97c84f11b3cbd1`:** 9C: Record reproducible ten-rival and portal baselines on the resumed tip.
- **`f523793cca0c2a531d2721f2a584c95d72a8b942`:** 9C: Restore the integrated race project and record the repeated baseline.
- **`9551f61370c81db3818e81d9382d484a1c776393`:** 9B receipt: Verify portal lighting on both renderers.
- **`7c8849e92a700e5b4f9ddb224174a944e2ca7cbd`:** 9B: Smooth daylight, shaft exposure and portal haze per camera.
- **`e9d8788dcf807aefeab1db0b45af4e5acaa4d14c`:** 9A receipt: Verify the complete roster and moving lamps on both renderers.
- **`0a342796d777858bc6050f05a49cb21e1de1c6f7`:** 9A: Fit phased projector banks to the actual intake lips.
- **`f1e1ca8594662c75a85a11c03f0470dc721f481f`:** 9A: Pin verified integration and record release scope.
- **`45b95dce948a09001e2ca1dbdf3b2f0058a5076c`:** Published Codex integration after #22.