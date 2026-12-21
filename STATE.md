# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `arena` at `6ce5508b470debe992e94c7e947ed4678d27004b`

**Session Branch:** `01a27797-6ac0-7995-9948-72b93020951f_Codex_04`

**Last Successful Commit:** `5856d28780825f26f51af632b3c4ee667817eb4d`

**Remote:** `origin`

**Pull Request:** None. Only the session branch may be pushed. No integration, base push or merge.

## TASK DESCRIPTION

**Session Number:** 15

**Goal:** Give the nine worlds individual HDR lighting, add depth to surfaces and pods, improve motion and damage and make both Oovo IV tube courses and rough roads feel alive.

**Scope and exclusions:** New visuals with no quality downgrade. Continue [Codex 03](docs/verlauf/2026-12-21-codex-03-state.md) at 517d4d9, an integration descendant of arena. Preserve saved IDs, tuning, racing lines and controls. No grain or exaggerated bloom.

**Acceptance criteria:** A distinct radiance image per world, refraction retained under cover, milder heat haze, measurable reduction of redundant work. Curved leaves, more moving machinery and real detachable pieces on all 25 racers. Repairable boost failure and graded smoke. Asteroid positions agree between drawing, collision and AI. More exposed stones without blocking the course.

**Required checks:** Typecheck, focused regressions and browser probes per step. Final npm run check, build:web, build and harness:build; Chromium checks on both rendering backends and menu.

## TODO PROGRESS LIST

8. [x] *Materials, vehicles and tracks*
   - [x] *8A: Add radiance maps, physical surface relief, retained rain and renderer optimizations.*
   - [x] *8B: Curve the air brakes, animate mechanical details, add larger breakaways, progressive smoke and boost fault.*
   - [x] *8C: Move asteroids through all four tubes, including collision, AI and renderer checks.*
   - [x] *8D: Raise coarse road relief and rubble coverage without compromising clearance or camera range.*
   - [x] *8P: Speed up panel baking and cell visibility without changing texture bytes or any visible set.*
   - [x] *8E: Renew all 25 factory renders, verify visual quality, performance and release both builds.*
   - [x] *8F: Strengthen sustained smoke against bright terrain, recheck the trails and finish the handoff.*

## DETAILS

### CURRENT PART/STEP

**Step:** 8F

**Status:** `FINAL_REVIEW`

All 8A through 8F and 8P steps are verified. The resumed branch includes the original 17 checkpoints after Codex 03 and the projected smoke fix. This final receipt changes documentation only. [Results and reproduction](docs/verlauf/2026-12-21-grafik-und-schaden.md).

### NEXT STEP

Check sustained frame times on the target GPU. No PR or merge without separate approval.

### LAST CHANGES

#### FILES

- Final: `README.md`, `HANDOFF.md`, `TODO.md`, `DESIGN.md`, `docs/regeln/`, `docs/verlauf/` and this receipt: player controls, implementation notes, verification results and remaining device checks.
- 8F projection: `src/game/{particles,failure}.ts` encodes spacing in the existing whirl tag and stretches only live oil sprites. `tools/ci/unit.ts` verifies data layout and counts. `tools/harness/{smoke.ts,build.mjs}` adds five repeatable image comparisons independent of course lighting.
- 8F fix: `src/game/{Game,failure,particles,showroom}.ts`, `tools/ci/unit.ts`: per-outlet cadence and backlight, preview and respawn reset, sub-frame birth locations, darkness and overlap tests.
- 8F: `src/game/{Game,particles,showroom}.ts` and `tools/ci/unit.ts`: graded onset, velocity and contrast of oil smoke, including rate, density and expansion checks.
- 8E: `src/game/{podMaterials,podModel,podTextures,rotor,showroom,post}.ts` refine light response, oxide, machined blades and pressure relief. Skip redundant fixed-camera work and inactive post effects without lowering a graphics setting.
- 8E: `src/game/{soundDesign,audio}.ts`, `src/ui/{EngineTest,Hud}.tsx` add a synchronized airbrake phase to the test and a repair indicator for the weaker bank.
- 8E: `tools/ci/unit.ts`, `tools/harness/{build.mjs,lineup.ts}`, `src/assets/lineup`: add focused regression checks and reproducible stock captures of all 25 racers.
- 8P: `src/game/{groundCover,sectorView,world,podTextures}.ts`, `tools/ci/unit.ts`: exact culling and reusable noise scanlines with regression checks for visibility, LOD and shadows.
- 8D: `src/game/{roadBed,roadChips,world,setPieces}.ts`, `tools/ci/unit.ts`: irregular exposed aggregate, rock ledges and instanced scree, overhead spill and regression gates for area, relief, clearance, range and triangle count.
- 8C: `src/game/{trackBuilder,physics,setPieces}.ts`, `tools/ci/unit.ts`: moving course poses, relative velocity, rival interception, renderer and replacement of the obsolete fixed-station limit with continuous clearance, travel and contact tests.

- 8B: src/game/{podFlaps,podKit,podMechanics,podModel,podAssembly,rotor,podHulls.json}, tools/ci/{pods-baseline.json,unit.ts}, src/game/{Game,particles,failure,physics,audio,driveAudio,showroom}.ts, src/ui/{EngineTest,Hud}.tsx. Existing shape and budget references retained.

- 8A: src/assets/radiance, src/game/{hdrAssets,radiance,sky,showroom,materials,podTextures,podMaterials,podModel,Game,visor,post,world}.ts and tools/ci/unit.ts: ten distinct CC0 sources graded into eleven log-light maps, panel parallax, rolled alloy, depth, retained water and regression checks.

- `STATE.md`, `docs/verlauf/2026-12-21-codex-03-state.md`: preserve the previous release receipt and track the new request.

#### COMPLETED STEPS

- 8F `5856d28780825f26f51af632b3c4ee667817eb4d`: At 118 m/s the visible trail increased from 298 to 580 of 580 sampled columns at detail 1 and 68 to 566 at detail 0, with identical seeded particle counts. Both renderers passed. Boost cut and repair, daylight, both moon tracks, rain, menu and damage preview checked.
- 8E `95586f3f09a8fe907e48b9e8ca9256b664db9463`: All models match their mesh counts; 25 unique 1496 x 1056 factory frames, physical lights and revised materials, hydraulic release and repair gauge verified. Postprocessing optimizations produced identical pixels in 12 controlled comparisons.
- 8P `8f843424133e1825a608c6b5a72dc45e427d7dc0`: Four texture maps matched byte for byte at 512, 1024 and 2048. 9878 instead of 245000 distance candidates on 200 camera updates. Synthetic 6400-frame sector test median 49.4 to 3.42 ms total, not a game FPS claim.
- 8D `0ae522b3ab7af6e283594290943eaf65517f9bb1`: 340 m strip: 1211 pieces, 470 over 65 cm, 32727 triangles, 8 groups. Maximum centre height 0.198 m, outer 0.313 m. Boonta fixed view had 1183 nearby chips instead of 906, at 31611 vs 44880 chip triangles and the same 593 total draws.
- 8C `461f63c1f320a2aaabbbfa889886a70ed5ab0436`: All 20 asteroids change station; 500 s sampler across 4 tubes, 12 zero-G cases, two simulations and fixed-camera tests on both renderers passed. The dark faces could use more skylight.
- 8B `b981984d6a82a09c1b4d00cf6de76cbcfa44c4f2`: 50 focused units, 25 unchanged budget and collision references. Stats match on all 25. WebGL2 GPT-01 and WebGPU Vortex at 16%: pressure cut, only one plume builds, restored at 35%; zero console errors.

- 8A `1dc845e63e2dfdff3d4c1d6399882fc14887b3b6`: Eleven real log HDR probes, 25-model pipeline retained. Five alternating 1024px atlas generations: median 681.4 to 559 ms. Malastare GL: equal 509 draws/2974457 triangles, 0.855 wet after 1 s covered. Aquilaris WebGPU and three close-ups clean.


### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-21T17:13Z | 8F | `5856d28780825f26f51af632b3c4ee667817eb4d` | Chromium software WebGL2/WebGPU, game, menu, statsAll, HDR decode | PASS | 25 rows exact, 11 maps in HDR range. Boonta high and basic smoke, Executioner and Oovo, 20 moving rocks, 0.855 lens wetness after 1 s under cover, 16% boost cut with recovery at 35%. Offline/HTTP previews and selection passed. No console errors. |
| 2026-12-21T16:59Z | 8F | `5856d28780825f26f51af632b3c4ee667817eb4d` | 46 focused units, smoke.html on WebGL2 and WebGPU, sectorView comparison | PASS | All 10 smoke cases passed. Longest gap 14 px at low, zero at other settings. Indexed visibility: 9878 candidates for 245000 identical decisions. |
| 2026-12-21T16:58Z | 8F | `5856d28780825f26f51af632b3c4ee667817eb4d` | npm run build:web, check, build, harness:build | PASS | 387 units, all 25 pods, all 17 simulations, relay HTTP 200, 103 web files, 30629751-byte single file. |
| 2026-12-21T16:45Z | 8F | `f7509b2fdb794265681fc0a587390d9766db3def` | Boonta and Executioner side views; fixed 118 m/s oil plume against sand, 580-column probe | FAIL | No console errors, correct nozzle positions and contrast. Older billows still detached at speed. Visible columns 298/580 at detail 1, 68/580 at detail 0. |
| 2026-12-21T16:44Z | 8F | `f7509b2fdb794265681fc0a587390d9766db3def` | Release scripts, game and hangar, lens, two asteroid orbits per course | PASS | 386 unit checks, 25 racers, 17 tracks, relay 200, 103 web files and 30628840-byte offline file. 11+9 rocks moved. Damaged bank 0.811, healthy 0, boost cut and recovery OK. |
| 2026-12-21T16:09Z | 8F | `fec20b330c18d018fd29c0fff03882d331ad4eaf` | Chromium smoke-on/off views plus hangar in both backends | FAIL | No console errors; only damaged bank emitted, boost cut and recovered. Visual review of Boonta side view showed separated dots; shader detail 0 still faded over 1/8 of lifetime, not 1/14 s. |
| 2026-12-21T16:03Z | 8F | `fec20b330c18d018fd29c0fff03882d331ad4eaf` | npm run build:web, check, build, harness:build and focused checks | PASS | 385 units, 25 vehicles, 17 tracks, relay HTTP 200, 103 web files, 30628532-byte offline build. |
| 2026-12-21T15:37Z | 8E | `95586f3f09a8fe907e48b9e8ca9256b664db9463` | Chromium WebGL2 and WebGPU, statsAll, 327 audio buffers, HTTP and file menus, 4 races, HUD, lens A/B | PASS | Oovo IV 11 + 9 rocks move 15.04-30.10 m over 2.5 s. Damage 16% cuts pressure; repair above 35% restores boost. Malastare wet 0.855 after 1 s. All checks passed; low smoke contrast on Boonta noted below. |
| 2026-12-21T15:24Z | 8E | `95586f3f09a8fe907e48b9e8ca9256b664db9463` | npm run build:web, check, build and harness:build | PASS | 384 units, 25 pods, 17 tracks, relay HTTP 200, 103 web files, 30628436-byte offline file. |
| 2026-12-21T15:00Z | 8E | `ca4da768ed189ea8123c35c3a527fa96878f91d4` | Recovery baseline: npm run check, browser radiance decode, 1496 x 1056 showroom views | PASS | 383 units, 25 models, 17 tracks, relay HTTP 200. 11 linear HDR sources and 4 reference frames (GPT-01, Vortex, Helix and Khepra). |
| 2026-12-21T14:36Z | 8P | `dc1a0d32c21f6065f1422e1dc4ab5ce08b8eafde` | Recovery verification: npm run check and Chromium radiance decode | PASS | 383 units, 25 pods, 17 tracks, relay HTTP 200. All eleven decoded sources exceed 1 in linear luminance. Four matching reference poses captured. |
| 2026-12-21T13:53Z | 8P | `8f843424133e1825a608c6b5a72dc45e427d7dc0` | tsc, visibility, CPU A/B, browser map hashes, harness:build, WebGL2 Boonta view | PASS | Equal texture bytes and 245000 equal sector decisions, 593 draws and 4010463 triangles on both runs. Dynamic scene captures were not byte-identical (mean absolute 0.80 / 255). |
| 2026-12-21T13:45Z | 8D | `0ae522b3ab7af6e283594290943eaf65517f9bb1` | tsc, road bed (6), surface cache (2), zerog (12), terrain (5), harness:build, strip and Chromium | PASS | 25 focused tests. Identical Boonta camera and frame size; WebGPU Executioner gave 9 moving rocks. No renderer errors. |
| 2026-12-21T13:33Z | 8C | `461f63c1f320a2aaabbbfa889886a70ed5ab0436` | npm run check, harness:build, zerog, 20 Hz sampler over 500 s, Oovo / Executioner simulations and Chromium | PASS | 381 units, 25 racers, 17 tracks, relay HTTP 200. Minimum observed clearance: 1.73 m deck, 2.71 m wall, 4.02 m between rocks. GL2: 11 rocks; WebGPU: 9. Over 2.5 s moved 15.0 to 30.1 m, repeated time and reset deterministic, zero console errors. |
| 2026-12-21T13:09Z | 8C | `c6fa95d4151baa9cd5614a5159111da23fa18d99` | Recovered baseline: npm run check and harness:build | PASS | 379 units, 25 racers, 17 tracks, relay. Reference 340 m dry rock strip: 729 chips, 158 over 65 cm, 36120 triangles. |
| 2026-12-21T11:22Z | 8B | `b981984d6a82a09c1b4d00cf6de76cbcfa44c4f2` | tsc, geometry, damage, clearance, statsAll and Oovo IV | PASS | 50 focused units, 25 unchanged budget and collision references. Stats match on all 25. WebGL2 GPT-01 and WebGPU Vortex at 16%: pressure cut, only one plume builds, restored at 35%; zero console errors. |
| 2026-12-21T11:01Z | 8A | `1dc845e63e2dfdff3d4c1d6399882fc14887b3b6` | tsc, lens, radiance, sky, night materials, photos, cache, harness and Chromium | PASS | Eleven real log HDR probes, 25-model pipeline retained. Five alternating 1024px atlas generations: median 681.4 to 559 ms. Malastare GL: equal 509 draws/2974457 triangles, 0.855 wet after 1 s covered. Aquilaris WebGPU and three close-ups clean. |
| 2026-12-21T10:30Z | 8A | `517d4d975d2f265c5c5bcef4aa0a9db48f573994` | Baseline npm run check | PASS | 374 units, 25 racers, 17 tracks, relay HTTP 200. |

## PROBLEMS/LIMITS

- Resolved 8F observation: WebGL2 Boonta, Vortex, plough_230_0_92_0.6_0_0_0 then 68 frames at 16% on -X. The former trail separated over sand; the shader now covers the projected interval even in side view. The base quality uses fewer puffs, not a noise texture.
- Chromium runs on software; compare like-for-like configurations, not extrapolated hardware FPS.
- The pre-8D Boonta diagnostic at rs=0.85 exceeded the 180 s software time limit. The fixed-camera comparison uses rs=0.46 for both images, not a change to any game preset.

## COMMITS

- **`THIS`:** 8F receipt: Document the verified graphics, damage, asteroid and smoke release.
- **`5856d28780825f26f51af632b3c4ee667817eb4d`:** 8F fix: Bridge visible gaps in a moving engine trail using projected emission spacing.
- **`f7509b2fdb794265681fc0a587390d9766db3def`:** 8F fix: Space oil smoke by emission time and light the wake locally.
- **`fec20b330c18d018fd29c0fff03882d331ad4eaf`:** 8F: Keep damaged exhaust visible from the nozzle at racing speed.
- **`d32812328d2999698e5376dc7dc655372d5a2100`:** 8E receipt: Record 25 validated frames, rendering and release probes.
- **`95586f3f09a8fe907e48b9e8ca9256b664db9463`:** 8E: Finish the material and animation pass, add the factory harness and regenerate the complete lineup.
- **`ca4da768ed189ea8123c35c3a527fa96878f91d4`:** 8E: Verify active branch and capture baseline for visual finishing.
- **`dc1a0d32c21f6065f1422e1dc4ab5ce08b8eafde`:** 8P receipt: Verify texture channels, LODs, shadows and draw counts.
- **`8f843424133e1825a608c6b5a72dc45e427d7dc0`:** 8P: Index camera candidates and reuse exact panel noise weights.
- **`7a1febc8d42a341d7c9b72293554241f6625b6f3`:** 8D receipt: Verify exposed stone coverage, continuity, cost and visibility.
- **`0ae522b3ab7af6e283594290943eaf65517f9bb1`:** 8D: Expose fractured rock and cross-ridges within the existing visibility and clearance limits.
- **`5e0b6e250aadeecbe91a33ac69f5c0a2e806c61e`:** 8C receipt: Verify asteroid travel and record the clean branch recovery.
- **`461f63c1f320a2aaabbbfa889886a70ed5ab0436`:** 8C: Carry asteroids along the actual road frames and predict moving contacts.
- **`ec89ef8062b3a63e0454a59d0cc09c9247e36ea7`:** 8C: Record the recovered integration checkpoint and plan the remaining checks.
- **`c6fa95d4151baa9cd5614a5159111da23fa18d99`:** 8B: Verified curved skins, actuator travel and progressive engine failure.

- **`b981984d6a82a09c1b4d00cf6de76cbcfa44c4f2`:** 8B: Curve and subdivide the leaves, add working sleeves, springs and shutters, detachable armour, smoke and repairable boost cutout.

- **`962280c29989e5fd2ddccfb9dffc89c6e1f86c8a`:** 8A: Radiance, panel relief and lens checks passed on both backends.

- **`1dc845e63e2dfdff3d4c1d6399882fc14887b3b6`:** 8A: Apply calibrated landscape HDR maps, physical material layers, visor retention and cheaper depth sampling.

- **`18c081a80a8a77ae17c813a0b2ba0edfe836079d`:** 8A: Pin the verified game and record scope for the graphics upgrade.
- **`517d4d975d2f265c5c5bcef4aa0a9db48f573994`:** Previous published and checked game.
