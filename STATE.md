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

**Session Number:** 10

**Goal:** Give the nine worlds individual HDR lighting, add depth to surfaces and pods, improve motion and damage and make both Oovo IV tube courses and rough roads feel alive.

**Scope and exclusions:** New visuals with no quality downgrade. Continue [Codex 03](docs/verlauf/2026-12-21-codex-03-state.md) at 517d4d9, an integration descendant of arena. Preserve saved IDs, tuning, racing lines and controls. No grain or exaggerated bloom.

**Acceptance criteria:** A distinct radiance image per world, refraction retained under cover, milder heat haze, measurable reduction of redundant work. Curved leaves, more moving machinery and real detachable pieces on all 25 racers. Repairable boost failure and graded smoke. Asteroid positions agree between drawing, collision and AI. More exposed stones without blocking the course.

**Required checks:** Typecheck, focused regressions and browser probes per step. Final npm run check, build:web, build and harness:build; Chromium checks on both rendering backends and menu.

## TODO PROGRESS LIST

8. [ ] *Materials, vehicles and tracks*
   - [x] *8A: Add radiance maps, physical surface relief, retained rain and renderer optimizations.*
   - [x] *8B: Curve the air brakes, animate mechanical details, add larger breakaways, progressive smoke and boost fault.*
   - [ ] *8C: Move asteroids through all four tubes, including collision, AI and renderer checks.*
   - [ ] *8D: Raise coarse road relief and rubble coverage without compromising clearance or camera range.*
   - [ ] *8E: Renew all 25 factory renders, verify visual quality, performance and release both builds.*

## DETAILS

### CURRENT PART/STEP

**Step:** 8C

**Status:** `PENDING_CHECKS`

All four zero-G tubes now use a deterministic orbit with rounded reversals, an oncoming pass and a return above the flight line. Rendering, collisions and the AI use the moving sample. Added local bounds and triplanar relief.

### NEXT STEP

Run tsc, zerog units, 500 s clearance measurements, both course simulations and a fixed camera in WebGL 2 and WebGPU.

### LAST CHANGES

#### FILES

- 8C: `src/game/{trackBuilder,physics,setPieces}.ts`, `tools/ci/unit.ts`: moving course poses, relative velocity, rival interception, renderer and replacement of the obsolete fixed-station limit with continuous clearance, travel and contact tests.

- 8B: src/game/{podFlaps,podKit,podMechanics,podModel,podAssembly,rotor,podHulls.json}, tools/ci/{pods-baseline.json,unit.ts}, src/game/{Game,particles,failure,physics,audio,driveAudio,showroom}.ts, src/ui/{EngineTest,Hud}.tsx. Existing shape and budget references retained.

- 8A: src/assets/radiance, src/game/{hdrAssets,radiance,sky,showroom,materials,podTextures,podMaterials,podModel,Game,visor,post,world}.ts and tools/ci/unit.ts: ten distinct CC0 sources graded into eleven log-light maps, panel parallax, rolled alloy, depth, retained water and regression checks.

- `STATE.md`, `docs/verlauf/2026-12-21-codex-03-state.md`: preserve the previous release receipt and track the new request.

#### COMPLETED STEPS

- 8B `b981984d6a82a09c1b4d00cf6de76cbcfa44c4f2`: 50 focused units, 25 unchanged budget and collision references. Stats match on all 25. WebGL2 GPT-01 and WebGPU Vortex at 16%: pressure cut, only one plume builds, restored at 35%; zero console errors.

- 8A `1dc845e63e2dfdff3d4c1d6399882fc14887b3b6`: Eleven real log HDR probes, 25-model pipeline retained. Five alternating 1024px atlas generations: median 681.4 to 559 ms. Malastare GL: equal 509 draws/2974457 triangles, 0.855 wet after 1 s covered. Aquilaris WebGPU and three close-ups clean.


### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-21T13:16Z | 8C | `THIS` | tsc, zerog, clearance sampler, course simulations, harness:build and Chromium | PENDING | Run on verified tip. |
| 2026-12-21T13:09Z | 8C | `c6fa95d4151baa9cd5614a5159111da23fa18d99` | Recovered baseline: npm run check and harness:build | PASS | 379 units, 25 racers, 17 tracks, relay. Reference 340 m dry rock strip: 729 chips, 158 over 65 cm, 36120 triangles. |
| 2026-12-21T11:22Z | 8B | `b981984d6a82a09c1b4d00cf6de76cbcfa44c4f2` | tsc, geometry, damage, clearance, statsAll and Oovo IV | PASS | 50 focused units, 25 unchanged budget and collision references. Stats match on all 25. WebGL2 GPT-01 and WebGPU Vortex at 16%: pressure cut, only one plume builds, restored at 35%; zero console errors. |
| 2026-12-21T11:01Z | 8A | `1dc845e63e2dfdff3d4c1d6399882fc14887b3b6` | tsc, lens, radiance, sky, night materials, photos, cache, harness and Chromium | PASS | Eleven real log HDR probes, 25-model pipeline retained. Five alternating 1024px atlas generations: median 681.4 to 559 ms. Malastare GL: equal 509 draws/2974457 triangles, 0.855 wet after 1 s covered. Aquilaris WebGPU and three close-ups clean. |
| 2026-12-21T10:30Z | 8A | `517d4d975d2f265c5c5bcef4aa0a9db48f573994` | Baseline npm run check | PASS | 374 units, 25 racers, 17 tracks, relay HTTP 200. |

## PROBLEMS/LIMITS

- Chromium runs on software; compare like-for-like configurations, not extrapolated hardware FPS.

## COMMITS

- **`THIS`:** 8C: Carry asteroids along the actual road frames and predict moving contacts.
- **`ec89ef8062b3a63e0454a59d0cc09c9247e36ea7`:** 8C: Record the recovered integration checkpoint and plan the remaining checks.
- **`c6fa95d4151baa9cd5614a5159111da23fa18d99`:** 8B: Verified curved skins, actuator travel and progressive engine failure.

- **`b981984d6a82a09c1b4d00cf6de76cbcfa44c4f2`:** 8B: Curve and subdivide the leaves, add working sleeves, springs and shutters, detachable armour, smoke and repairable boost cutout.

- **`962280c29989e5fd2ddccfb9dffc89c6e1f86c8a`:** 8A: Radiance, panel relief and lens checks passed on both backends.

- **`1dc845e63e2dfdff3d4c1d6399882fc14887b3b6`:** 8A: Apply calibrated landscape HDR maps, physical material layers, visor retention and cheaper depth sampling.

- **`18c081a80a8a77ae17c813a0b2ba0edfe836079d`:** 8A: Pin the verified game and record scope for the graphics upgrade.
- **`517d4d975d2f265c5c5bcef4aa0a9db48f573994`:** Previous published and checked game.
