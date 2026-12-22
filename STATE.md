# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `arena` at `6ce5508b470debe992e94c7e947ed4678d27004b`

**Session Branch:** `01a27797-6ac0-7995-9948-72b93020951f_Codex_05`

**Last Successful Commit:** `7c8849e92a700e5b4f9ddb224174a944e2ca7cbd`

**Remote:** `origin`

**Pull Request:** No PR for this session. Only the session branch is authorized for publication. No merge.

## TASK DESCRIPTION

**Session Number:** 20

**Goal:** Replace floating headlights, stabilize daytime tunnel and arch crossings, reduce Ultra workload with a large field, and add rear vision.

**Scope and exclusions:** New session on the merged Codex tip (PR #22, [previous work](docs/verlauf/2026-12-22-codex-04-state.md)). Preserve quality presets, physics, racing lines, saved bindings, two local views and online controls.

**Acceptance criteria:** Fitted lights for each model, no white balls. Visible indoor haze and gradual light transitions. Conservative visibility rejection without changing the visible detail settings or shadow and reflection coverage. Rebindable rear view with automatic return to the chosen camera.

**Required checks:** Focused CPU tests and browser probes for each part. Final npm run check, build:web, build and harness:build, WebGPU and WebGL2 validation, camera and profile checks.

## TODO PROGRESS LIST

9. [ ] *Lighting, visibility and camera*
   - [x] *9A: Fit the headlights and their beam origins to the actual moving inlets.*
   - [x] *9B: Stabilize daylight and fog across portals and overhead structures.*
   - [ ] *9C: Cull occluded geometry and reduce Ultra field costs.*
   - [ ] *9D: Add rear view, test both rendering paths and complete release documents.*

## DETAILS

### CURRENT PART/STEP

**Step:** 9C

**Status:** `IN_PROGRESS`

The checkout again matched 33e11a4 without Git metadata. Restored the correct session from its verified 9B receipt at 9551f61, not the older integration branch. Baseline, lamp views and solar transitions passed on the recovered revision.

### NEXT STEP

9C: Compare the ten-rival field at the same geometry, reduce redundant submissions and reject only occluded geometry in the current camera pass.

### LAST CHANGES

#### FILES

- `src/game/{portalLight,Game,playerView,atmosphere,post,sunShafts}.ts`: camera-local shelter, vault clamp, suspended dust and a one-texel GPU light history per view.
- `tools/ci/unit.ts`, `tools/harness/{portal.ts,build.mjs}`: camera/roof tests and a repeatable solar edge comparison.
- `src/game/{Game,lights,podModel,showroom}.ts`, `src/assets/lineup/`, `tools/{ci/unit,harness/pods}.ts`: one instanced projector batch for each scene, two bank anchors per model, coordinated road light, failure cutout, live previews and tests.
- `STATE.md`, `docs/verlauf/2026-12-22-codex-04-state.md`: preserve the previous receipt and record the task.

#### COMPLETED STEPS

- 9B `7c8849e92a700e5b4f9ddb224174a944e2ca7cbd`: Solar-mask peak 2.83/255 instead of 19.02/255, final rise 18.81/255. Real Boonta shelter decayed smoothly after the pilot cleared the vault on both backends.
- 9A `0a342796d777858bc6050f05a49cb21e1de1c6f7`: All 25 mounting plans passed the frame, failure and count checks. The hardware is instanced outside the original hull draws.
- Previous release and new baseline verified.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-22T06:59Z | 9B | `9551f61370c81db3818e81d9382d484a1c776393` | Recovery: npm run check, harness:build, portal and lamp probes in Chromium | PASS | 390 unit checks; 25 browser model rows; 17 simulations; HTTP 200. Four renders, two 44-frame light probes, peak 2.83/255 on both APIs. |
| 2026-12-22T02:57Z | 9B | `7c8849e92a700e5b4f9ddb224174a944e2ca7cbd` | npm run harness:build, npm run check, Chromium portal.html, pods.html and game.html on WebGL2/WebGPU | PASS | 390 units, 25 matching model rows, 17 tracks, relay HTTP 200. Both 44-frame probes peak 2.83/255, four lamp views, Boonta day shafts enabled at samples 863-951, zero console errors. |
| 2026-12-22T02:33Z | 9A | `e9d8788dcf807aefeab1db0b45af4e5acaa4d14c` | Resumed baseline, npm run check, harness:build, statsAll, 4 lamp views | PASS | 388 unit checks, 25 model rows, 17 tracks, relay HTTP 200, no WebGL2 or WebGPU console errors. |
| 2026-12-22T02:12Z | 9A | `0a342796d777858bc6050f05a49cb21e1de1c6f7` | tsc, eight focused tests, check:pods, statsAll, harness:build and Chromium | PASS | 25 matching model rows; Vortex and stacked Quadra rival on WebGL2, GPT-01 and slotted Manta on WebGPU. No browser errors. |
| 2026-12-22T02:00Z | 9A | `f1e1ca8594662c75a85a11c03f0470dc721f481f` | Restored 05 baseline, npm run harness:build and npm run check | PASS | 387 units, 25 racers, 17 simulations, net HTTP 200. |
| 2026-12-22T01:40Z | 9A | `45b95dce948a09001e2ca1dbdf3b2f0058a5076c` | npm run check and harness:build before changes | PASS | 387 unit checks, 25 racers, 17 tracks, relay HTTP 200; clean snapshot and merged history matched. |

## PROBLEMS/LIMITS

- Browser comparisons use software graphics. Do not report hardware frame rates from them.
- Initial optional Ultra benchmark of the prior game on software WebGPU lost its adapter. Do not use those numbers. Compare identical settings and real frames for 9C.

## COMMITS

- **`THIS`:** 9C: Restore the integrated race project and record the repeated baseline.
- **`9551f61370c81db3818e81d9382d484a1c776393`:** 9B receipt: Verify portal lighting on both renderers.
- **`7c8849e92a700e5b4f9ddb224174a944e2ca7cbd`:** 9B: Smooth daylight, shaft exposure and portal haze per camera.
- **`e9d8788dcf807aefeab1db0b45af4e5acaa4d14c`:** 9A receipt: Verify the complete roster and moving lamps on both renderers.
- **`0a342796d777858bc6050f05a49cb21e1de1c6f7`:** 9A: Fit phased projector banks to the actual intake lips.
- **`f1e1ca8594662c75a85a11c03f0470dc721f481f`:** 9A: Pin verified integration and record release scope.
- **`45b95dce948a09001e2ca1dbdf3b2f0058a5076c`:** Published Codex integration after #22.