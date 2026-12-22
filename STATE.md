# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `arena` at `6ce5508b470debe992e94c7e947ed4678d27004b`

**Session Branch:** `01a27797-6ac0-7995-9948-72b93020951f_Codex_05`

**Last Successful Commit:** `45b95dce948a09001e2ca1dbdf3b2f0058a5076c`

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
   - [ ] *9A: Fit the headlights and their beam origins to the actual moving inlets.*
   - [ ] *9B: Stabilize daylight and fog across portals and overhead structures.*
   - [ ] *9C: Cull occluded geometry and reduce Ultra field costs.*
   - [ ] *9D: Add rear view, test both rendering paths and complete release documents.*

## DETAILS

### CURRENT PART/STEP

**Step:** 9A

**Status:** `PENDING_CHECKS`

Resumed the published 05 planning checkpoint. The new intake hardpoints follow the articulated engine matrices and the rigid distant hull. Front optics, markers and fog beams no longer float in front of the fans. Updated all showroom frames.

### NEXT STEP

Verify the 9A SHA, run tsc, focused light and motion units, pod audit, statsAll and WebGL2/WebGPU rendering.

### LAST CHANGES

#### FILES

- `src/game/{Game,lights,podModel,showroom}.ts`, `src/assets/lineup/`, `tools/{ci/unit,harness/pods}.ts`: one instanced projector batch for each scene, two bank anchors per model, coordinated road light, failure cutout, live previews and tests.
- `STATE.md`, `docs/verlauf/2026-12-22-codex-04-state.md`: preserve the previous receipt and record the task.

#### COMPLETED STEPS

- Previous release and new baseline verified. No new feature accepted yet.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-22T02:09Z | 9A | `THIS` | tsc, lights, bank articulation, model audit and browser renders | PENDING | Verify after publication. |
| 2026-12-22T02:00Z | 9A | `f1e1ca8594662c75a85a11c03f0470dc721f481f` | Restored 05 baseline, npm run harness:build and npm run check | PASS | 387 units, 25 racers, 17 simulations, net HTTP 200. |
| 2026-12-22T01:40Z | 9A | `45b95dce948a09001e2ca1dbdf3b2f0058a5076c` | npm run check and harness:build before changes | PASS | 387 unit checks, 25 racers, 17 tracks, relay HTTP 200; clean snapshot and merged history matched. |

## PROBLEMS/LIMITS

- Browser comparisons use software graphics. Do not report hardware frame rates from them.
- Initial optional Ultra benchmark of the prior game on software WebGPU lost its adapter. Do not use those numbers. Compare identical settings and real frames for 9C.

## COMMITS

- **`THIS`:** 9A: Fit phased projector banks to the actual intake lips.
- **`f1e1ca8594662c75a85a11c03f0470dc721f481f`:** 9A: Pin verified integration and record release scope.
- **`45b95dce948a09001e2ca1dbdf3b2f0058a5076c`:** Published Codex integration after #22.