# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `arena` at `6ce5508b470debe992e94c7e947ed4678d27004b`

**Session Branch:** `01a27797-6ac0-7995-9948-72b93020951f_Codex_04`

**Last Successful Commit:** `b981984d6a82a09c1b4d00cf6de76cbcfa44c4f2`

**Remote:** `origin`

**Pull Request:** None. Only the session branch may be pushed. No integration, base push or merge.

## TASK DESCRIPTION

**Session Number:** 9

**Goal:** Give the nine worlds individual HDR lighting, add depth to surfaces and pods, improve motion and damage and make both Oovo IV tube courses and rough roads feel alive.

**Scope and exclusions:** New visuals with no quality downgrade. Continue [Codex 03](docs/verlauf/2026-12-21-codex-03-state.md) at 517d4d9, an integration descendant of arena. Preserve saved IDs, tuning, racing lines and controls. No grain or exaggerated bloom.

**Acceptance criteria:** A distinct radiance image per world, refraction retained under cover, milder heat haze, measurable reduction of redundant work. Curved leaves, more moving machinery and real detachable pieces on all 25 racers. Repairable boost failure and graded smoke. Asteroid positions agree between drawing, collision and AI. More exposed stones without blocking the course.

**Required checks:** Typecheck, focused regressions and browser probes per step. Final npm run check, build:web, build and harness:build; Chromium checks on both rendering backends and menu.

## TODO PROGRESS LIST

8. [ ] *Materials, vehicles and tracks*
   - [x] *8A: Add radiance maps, physical surface relief, retained rain and renderer optimizations.*
   - [x] *8B: Curve the air brakes, animate mechanical details, add larger breakaways, progressive smoke and boost fault.*
   - [ ] *8C: Move asteroids through both tube courses, raise road detail, renew model frames and verify release.*

## DETAILS

### CURRENT PART/STEP

**Step:** 8B

**Status:** `VERIFIED`

Verified curved skins, actuator travel and progressive engine failure.

### NEXT STEP

Start 8C: replace stationary asteroid samples with motion through the tube, then increase coarse road detail and verify release.

### LAST CHANGES

#### FILES

- 8B: src/game/{podFlaps,podKit,podMechanics,podModel,podAssembly,rotor,podHulls.json}, tools/ci/{pods-baseline.json,unit.ts}, src/game/{Game,particles,failure,physics,audio,driveAudio,showroom}.ts, src/ui/{EngineTest,Hud}.tsx. Existing shape and budget references retained.

- 8A: src/assets/radiance, src/game/{hdrAssets,radiance,sky,showroom,materials,podTextures,podMaterials,podModel,Game,visor,post,world}.ts and tools/ci/unit.ts: ten distinct CC0 sources graded into eleven log-light maps, panel parallax, rolled alloy, depth, retained water and regression checks.

- `STATE.md`, `docs/verlauf/2026-12-21-codex-03-state.md`: preserve the previous release receipt and track the new request.

#### COMPLETED STEPS

- 8B `b981984d6a82a09c1b4d00cf6de76cbcfa44c4f2`: 50 focused units, 25 unchanged budget and collision references. Stats match on all 25. WebGL2 GPT-01 and WebGPU Vortex at 16%: pressure cut, only one plume builds, restored at 35%; zero console errors.

- 8A `1dc845e63e2dfdff3d4c1d6399882fc14887b3b6`: Eleven real log HDR probes, 25-model pipeline retained. Five alternating 1024px atlas generations: median 681.4 to 559 ms. Malastare GL: equal 509 draws/2974457 triangles, 0.855 wet after 1 s covered. Aquilaris WebGPU and three close-ups clean.


### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-21T11:22Z | 8B | `b981984d6a82a09c1b4d00cf6de76cbcfa44c4f2` | tsc, geometry, damage, clearance, statsAll and Oovo IV | PASS | 50 focused units, 25 unchanged budget and collision references. Stats match on all 25. WebGL2 GPT-01 and WebGPU Vortex at 16%: pressure cut, only one plume builds, restored at 35%; zero console errors. |
| 2026-12-21T11:01Z | 8A | `1dc845e63e2dfdff3d4c1d6399882fc14887b3b6` | tsc, lens, radiance, sky, night materials, photos, cache, harness and Chromium | PASS | Eleven real log HDR probes, 25-model pipeline retained. Five alternating 1024px atlas generations: median 681.4 to 559 ms. Malastare GL: equal 509 draws/2974457 triangles, 0.855 wet after 1 s covered. Aquilaris WebGPU and three close-ups clean. |
| 2026-12-21T10:30Z | 8A | `517d4d975d2f265c5c5bcef4aa0a9db48f573994` | Baseline npm run check | PASS | 374 units, 25 racers, 17 tracks, relay HTTP 200. |

## PROBLEMS/LIMITS

- Chromium runs on software; compare like-for-like configurations, not extrapolated hardware FPS.

## COMMITS

- **`THIS`:** 8B: Verified curved skins, actuator travel and progressive engine failure.

- **`b981984d6a82a09c1b4d00cf6de76cbcfa44c4f2`:** 8B: Curve and subdivide the leaves, add working sleeves, springs and shutters, detachable armour, smoke and repairable boost cutout.

- **`962280c29989e5fd2ddccfb9dffc89c6e1f86c8a`:** 8A: Radiance, panel relief and lens checks passed on both backends.

- **`1dc845e63e2dfdff3d4c1d6399882fc14887b3b6`:** 8A: Apply calibrated landscape HDR maps, physical material layers, visor retention and cheaper depth sampling.

- **`18c081a80a8a77ae17c813a0b2ba0edfe836079d`:** 8A: Pin the verified game and record scope for the graphics upgrade.
- **`517d4d975d2f265c5c5bcef4aa0a9db48f573994`:** Previous published and checked game.
