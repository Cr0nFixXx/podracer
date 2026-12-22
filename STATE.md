# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `arena` at `6ce5508b470debe992e94c7e947ed4678d27004b`

**Session Branch:** `01a27797-6ac0-7995-9948-72b93020951f_Codex_05`

**Last Successful Commit:** `0a342796d777858bc6050f05a49cb21e1de1c6f7`

**Remote:** `origin`

**Pull Request:** No PR for this session. Only the session branch is authorized for publication. No merge.

## TASK DESCRIPTION

**Session Number:** 17

**Goal:** Replace floating headlights, stabilize daytime tunnel and arch crossings, reduce Ultra workload with a large field, and add rear vision.

**Scope and exclusions:** New session on the merged Codex tip (PR #22, [previous work](docs/verlauf/2026-12-22-codex-04-state.md)). Preserve quality presets, physics, racing lines, saved bindings, two local views and online controls.

**Acceptance criteria:** Fitted lights for each model, no white balls. Visible indoor haze and gradual light transitions. Conservative visibility rejection without changing the visible detail settings or shadow and reflection coverage. Rebindable rear view with automatic return to the chosen camera.

**Required checks:** Focused CPU tests and browser probes for each part. Final npm run check, build:web, build and harness:build, WebGPU and WebGL2 validation, camera and profile checks.

## TODO PROGRESS LIST

9. [ ] *Lighting, visibility and camera*
   - [x] *9A: Fit the headlights and their beam origins to the actual moving inlets.*
   - [ ] *9B: Stabilize daylight and fog across portals and overhead structures.*
   - [ ] *9C: Cull occluded geometry and reduce Ultra field costs.*
   - [ ] *9D: Add rear view, test both rendering paths and complete release documents.*

## DETAILS

### CURRENT PART/STEP

**Step:** 9A

**Status:** `VERIFIED`

All 25 mounting plans passed the frame, failure and count checks. The hardware is instanced outside the original hull draws.

### NEXT STEP

9B: Check sun reveal across an overhead edge, then stabilize the lens, shafts and indoor haze.

### LAST CHANGES

#### FILES

- `src/game/{Game,lights,podModel,showroom}.ts`, `src/assets/lineup/`, `tools/{ci/unit,harness/pods}.ts`: one instanced projector batch for each scene, two bank anchors per model, coordinated road light, failure cutout, live previews and tests.
- `STATE.md`, `docs/verlauf/2026-12-22-codex-04-state.md`: preserve the previous receipt and record the task.

#### COMPLETED STEPS

- 9A `0a342796d777858bc6050f05a49cb21e1de1c6f7`: All 25 mounting plans passed the frame, failure and count checks. The hardware is instanced outside the original hull draws.
- Previous release and new baseline verified.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-22T02:12Z | 9A | `0a342796d777858bc6050f05a49cb21e1de1c6f7` | tsc, eight focused tests, check:pods, statsAll, harness:build and Chromium | PASS | 25 matching model rows; Vortex and stacked Quadra rival on WebGL2, GPT-01 and slotted Manta on WebGPU. No browser errors. |
| 2026-12-22T02:00Z | 9A | `f1e1ca8594662c75a85a11c03f0470dc721f481f` | Restored 05 baseline, npm run harness:build and npm run check | PASS | 387 units, 25 racers, 17 simulations, net HTTP 200. |
| 2026-12-22T01:40Z | 9A | `45b95dce948a09001e2ca1dbdf3b2f0058a5076c` | npm run check and harness:build before changes | PASS | 387 unit checks, 25 racers, 17 tracks, relay HTTP 200; clean snapshot and merged history matched. |

## PROBLEMS/LIMITS

- Browser comparisons use software graphics. Do not report hardware frame rates from them.
- Initial optional Ultra benchmark of the prior game on software WebGPU lost its adapter. Do not use those numbers. Compare identical settings and real frames for 9C.

## COMMITS

- **`THIS`:** 9A receipt: Verify the complete roster and moving lamps on both renderers.
- **`0a342796d777858bc6050f05a49cb21e1de1c6f7`:** 9A: Fit phased projector banks to the actual intake lips.
- **`f1e1ca8594662c75a85a11c03f0470dc721f481f`:** 9A: Pin verified integration and record release scope.
- **`45b95dce948a09001e2ca1dbdf3b2f0058a5076c`:** Published Codex integration after #22.