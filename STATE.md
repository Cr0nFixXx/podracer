# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `01a279d0-a348-7f10-b551-298310457dbd_Codex-06` at `69991cb4d7785c57cdf695c9c76db84fe0126ee4`

**Session Branch:** `01a279d0-a348-7f10-b551-298310457dbd_Codex-07`

**Last Successful Commit:** `a2fb9caabc89a6d5ad04c78b92cb0734bae7d99c`

**Remote:** `origin`

**Pull Request:** [Check the review on GitHub](https://github.com/Cr0nFixXx/podracer/pulls?q=is%3Apr+head%3A01a279d0-a348-7f10-b551-298310457dbd_Codex-07). Original base `_Codex-06` was merged in PR 11. Integration target `_Codex` at `45a008b` has the identical base tree. No merge authorized.

## TASK DESCRIPTION

**Session Number:** 8

**Goal:** Repair volcano and night rendering, improve hangar controls, machinery, damage and exhaust, and expand the race environments, especially Oovo IV.

**Scope and exclusions:** Preserve the existing 22 racers, saves, inputs and course identities. Original models only. No force push or base changes. Previous [skill log](docs/verlauf/2026-12-19-skill-state.md).

**Acceptance criteria:** Reproduce the visual fixes in the game, validate mechanics and clearance, verify all tracked steps in this branch, and deliver the offline and web builds.

**Required checks:** Post-push focused tests per step, TypeScript, headless game harness, gamepad probe, pod audit, all tracks, network relay and both Vite builds. No hardware benchmark in this sandbox.

## TODO PROGRESS LIST

1. [x] *Part 1: Graphics regressions*
   - [x] *1A: Restore opaque volcano terrain and remove night speckles at their source*
2. [x] *Part 2: Hangar and racers*
   - [x] *2A: Rotate the hangar model with a gamepad*
   - [x] *2B: Build larger model-specific control leaves and widen turbine spacing*
   - [x] *2C: Expand crush physics, eject components and retain settled debris*
   - [x] *2D: Improve exhaust visibility, fine sparks and heat refraction*
3. [x] *Part 3: Worlds and tracks*
   - [x] *3A: Refine foliage silhouettes and restore visible multi-level traffic*
   - [x] *3B: Build a drive-through Oovo prison complex*
   - [x] *3C: Increase track relief, parallax and non-colliding scree*
   - [x] *3D: Sculpt, texture and enlarge the moving zero-G asteroids*
   - [x] *3E: Match the cached showroom views to the enlarged control surfaces and wider banks*
4. [x] *Part 4: Release validation*
   - [x] *4A: Verify both builds, race probes, model audit and simulation*

## DETAILS

### CURRENT PART/STEP

**Step:** 4A

**Status:** `FINAL_REVIEW`

All steps are complete. Release tests passed on `a2fb9ca` and the verification receipt `dc401a5` was confirmed on GitHub. This final checkpoint updates documentation only. See the [release report](docs/verlauf/2026-12-19-vulkanwelt-oovo.md) for controls, measurements, views and limitations.

### NEXT STEP

Check the session PR and exact final SHA on GitHub. If interrupted before review, repeat the required release checks on the published tip and open or reuse one PR into `_Codex`. Do not merge or restart completed implementation steps.

### LAST CHANGES

#### FILES

- Final: `STATE.md`, `HANDOFF.md`, `README.md`, `DESIGN.md`, `CONTEXT.md`, `TODO.md`: Release status, player instructions, artwork, recovery and remaining hardware checks.
- Final: `docs/regeln/` and `docs/verlauf/`: Rendering, assembly, collision, pad and track contracts; verification report and gameplay images.
- 4A receipt: `STATE.md`: Record the fresh-clone comparison, production checks, gamepad and renderer evidence.
- 4A: `STATE.md`: Pin the release gates and the scene probes for an exact post-push test.
- 3E: `src/assets/lineup/*.webp`: Replace only stock preview renders (1496 x 1056); keep saved paint and live controls unchanged.
- 3D receipt: `STATE.md`: Record the recovered result and the remaining preview mismatch.
- 3D: `src/game/decorGeo.ts`: Separate the lobes of the double asteroid from the compact breccia silhouette.
- 3D: `src/game/trackBuilder.ts`, `src/game/decorGeo.ts`, `src/game/setPieces.ts`, `src/game/world.ts`, `tools/ci/unit.ts`: Sculpt six cratered asteroid bodies with local cliff and regolith mapping, larger radii and three-axis drift.
- 3C: `src/game/roadBed.ts`, `src/game/roadChips.ts`, `src/game/materials.ts`, `src/game/world.ts`, `tools/ci/unit.ts`: Cut directional shelves into the lane and shade cleaved aggregate, plates and low loose scree.
- 3B: `src/game/detention.ts`, `src/game/world.ts`, `src/game/trackDetail.ts`, `src/game/data.ts`, `tools/ci/unit.ts`: Build drive-through Oovo IV cell wings, prison gates, control decks and a secure yard on both courses.
- 3A: `src/game/decorGeo.ts`, `src/game/flightLanes.ts`, `src/game/flyerGeo.ts`, `src/game/flyers.ts`, `src/game/foliage.ts`, `src/game/groundCover.ts`, `src/game/landmarks.ts`, `tools/ci/unit.ts`: Replace tree and shrub balls with leaf fans and repopulate fixed trade lanes on every world.
- 2D: `src/game/Game.ts`, `src/game/post.ts`, `src/game/podMaterials.ts`, `src/game/particles.ts`, `tools/ci/unit.ts`: Brighten layered thrust cells and refract heat along projected exhaust axes.
- 2C: `src/game/softBody.ts`, `src/game/softSkin.ts`, `src/game/wreckage.ts`, `src/game/Game.ts`, `src/game/podModel.ts`, `tools/ci/unit.ts`: Simulate torsional crush hoops and detach actual dented panels onto the racing surface.
- 2B: `src/game/podAssembly.ts`, `src/game/podHulls.json`: Clear the Magma tunnel with a measured Ironclad tandem offset.
- 2B: `src/game/podAssembly.ts`, `src/game/podParts.ts`, `src/game/podHulls.json`, `tools/ci/pods-baseline.json`, `tools/ci/unit.ts`: Mount individually swept larger steering foils and widen all 22 motor layouts within measured limits.
- 2A: `tools/ci/unit.ts`: Check right-stick navigation by value rather than object order.
- 2A: `src/game/showroom.ts`, `src/ui/padNav.ts`, `src/ui/screens.tsx`, `tools/ci/unit.ts`: Orbit the live hangar, cockpit and spinner previews with the right stick.
- 1A: `src/game/Game.ts`, `src/game/lights.ts`, `src/game/terrainMaterial.ts`, `tools/ci/unit.ts`: Remove the floating cockpit strobe and reduce volcanic terrain sampler pressure.
- **`STATE.md`**: New release checklist; archived the skill log in `docs/verlauf/2026-12-19-skill-state.md`.

#### COMPLETED STEPS

- 4A (`a2fb9ca`): Both distributions and the harness built successfully. Verified all 347 unit checks, 22 racer audits, 17 tracks and relay HTTP 200. Tested 22 whole transparent factory portraits. The virtual pad activated the live 3D view, moved it in both directions without changing selection or focus and released cleanly. The saved Quadra with Eiskern survived reload. The offline build opened with GPT-01.
- 3E (`ddb0786`): Rendered all 22 poses from the game at 0.115 s. Confirmed 1496 x 1056 transparent WebP, complete silhouettes and unmodified RGB. The right stick activated the live model without changing focus. Quadra with Eiskern persisted after a reload.
- 3D (`cdf9d57`): All ten zero-G checks and complete baseline passed. The mean collision diameter grew from 6.84 to 9.60 m on the circuit and 7.08 to 9.89 m on the sprint. Six geometries with 3920, 10580 or 20480 triangles per asteroid. First body moved 1.19 / 1.06 m over 2.5 seconds and rotated in the two rendered probes. Verified approaches and interior views of Blocks 07 and 12.
- 3C (`db03d97`): 30 focused checks and harness passed. Measured hardpan curvature 50 to 72 mm RMS, sand 43 to 67 mm. The same reduced Boonta scene had 9170 instead of 6049 instanced fragments. Compared the road and driving pictures under WebGL2. WebGPU Magma at night, two cascades, both 512 px local shadows and boost over the lava lake: no shader errors.
- 3B (`391c6d9`): Restored baseline: 342 units, 22 racer audits, 17 tracks, relay HTTP 200. Two campus and fourteen existing focused checks passed. Block 07 spans 432 m; Block 12 spans 264 m. Gate, five cell tiers, high control drums, service bridges, open yard and lamps rendered on the main loop (WebGL2) and sprint (WebGPU), zero shader errors.
- 3A (`7104a28`): Replaced solid foliage balls and restored tiered traffic. TypeScript, 342 units including three grove and four flight checks, 22 audits, all 17 courses, relay HTTP 200 and WebGL2 rainforest views passed. Seven transport craft in this reduced scene.
- 2D (`c214730`): Verify stronger compact jets, fine metallic streaks and finite-axis heat refraction. Two afterburner and two exhaust tests, TypeScript, harness, WebGL2 Boonta and WebGPU Magma night with two shadow cascades passed. Four active, bounded haze axes measured on Quadra. No global bloom increase.
- 2C (`ff1286a`): Retain sheared real components and deform 432 structural nodes per chassis. Seven structure and eleven part tests, types, harness and WebGL2 passed. Eight Aurora fragments launched and remained on Boonta after 10 seconds. Cap 96; debris on liquid or in voids is not kept.
- 2B (`e0d87db`): Retain the wider stance without vault contact on the Ironclad. All 391424 tunnel poses, three servo tests and all 22 model audits passed. Only the measured Ironclad hull changed; no collision tolerance edits.
- 2B (`82e7141`): Measure unique flaps and wider engine hardpoints for the entire roster. Generated new measured hulls and triangle counts. Existing budgets and collision shapes unchanged; all 22 outfits and hinge tests passed.
- 2A (`b650679`): Enable right-stick hangar orbit. Eight navigation tests, types, web build and simulated standard pad passed. Accounted for CSS background movement in the still-image test; focus, selection and released orientation stay stable.
- 1A (`8c878ce`): Restore full volcanic ground and steady night positions. Baseline dual cascades used 17 textures, exceeding 16. Night and lava tests, types and both renderers passed in isolation after a memory-limited concurrent attempt.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-19 15:03 | 4A | `a2fb9caabc89a6d5ad04c78b92cb0734bae7d99c` | Production web build, virtual standard pad, loadout reload and offline startup | PASS | 22 portraits 1496 x 1056. Orbit image changes 16.02 and 18.51, after release 0.03/255. No browser errors. |
| 2026-12-19 15:03 | 4A | `a2fb9caabc89a6d5ad04c78b92cb0734bae7d99c` | Oovo circuit WebGPU, Henker sprint WebGL2 | PASS | Both entrances, cell blocks and zero-G runs rendered. 11 and 9 asteroid instances. |
| 2026-12-19 15:01 | 4A | `a2fb9caabc89a6d5ad04c78b92cb0734bae7d99c` | Jungle day WebGL2, Aurora side hit | PASS | 8837 lane fragments, 6 transports and layered foliage. Three cages of 144 nodes. Eight pieces moved, settled and stayed still after ten seconds plus two seconds. |
| 2026-12-19 15:00 | 4A | `a2fb9caabc89a6d5ad04c78b92cb0734bae7d99c` | Magma night WebGPU, Ashfall day WebGL2 | PASS | Two cascades plus two local 512 px maps on each. Quadra: four steady lights, four heat axes at 123 m/s and 0.995 boost pressure. No shader errors. |
| 2026-12-19 14:58 | 4A | `a2fb9caabc89a6d5ad04c78b92cb0734bae7d99c` | `npm run harness:build`, `npm run build:web`, `npm run build`, `npm run check` | PASS | Web 89 files, 20 239 672 bytes. Offline 26 174 409 bytes. Types, 347 unit checks, all racers, all tracks and relay passed. |
| 2026-12-19 14:32 | 3E | `ddb0786393c29932993a473f3c8ec952862fbe4f` | Check frame set, web build, padnav and virtual gamepad in Chromium | PASS | All 22 images, eight input checks and both directions of orbit passed. Focus and selected pod held, mean pixel change after release only 0.17/255. |
| 2026-12-19 14:26 | 3D | `cdf9d570eb092817975040c1c7c91aae0d7a3d31` | `npm run check`, `zerog:` separately, harness, Chromium and 60 s clearance sampling | PASS | 347 unit checks, 22 racers, 17 tracks, relay HTTP 200, ten zero-G tests; WebGL2 circuit and WebGPU sprint rendered without shader errors. |
| 2026-12-19 14:00 | 3D | `36d0d62af333ace19cefed790efdff3e2787a813` | TypeScript and zero-G regression tests | FAIL | Nine passed, one failed: the double body and the compact block shared rounded 1.8/1.7/1.7 bounds. Changed the neck and axes, not the uniqueness test. |
| 2026-12-19 13:55 | 3C | `db03d975a4aeb58f8d324a0635a34fc48c7fce5c` | TypeScript, five road checks, track marks, sand, jumps, terrain, cache, suspension, game harness and dual-cascade Magma | PASS | 30 focused checks and harness passed. Measured hardpan curvature 50 to 72 mm RMS, sand 43 to 67 mm. The same reduced Boonta scene had 9170 instead of 6049 instanced fragments. Compared the road and driving pictures under WebGL2. WebGPU Magma at night, two cascades, both 512 px local shadows and boost over the lava lake: no shader errors. |
| 2026-12-19 13:46 | 3B | `391c6d9fb1eaf568c1b18d822c862f4b34bdb4cf` | TypeScript, detention, lunar, prison, intro, overhead, harness and Chromium | PASS | Restored baseline: 342 units, 22 racer audits, 17 tracks, relay HTTP 200. Two campus and fourteen existing focused checks passed. Block 07 spans 432 m; Block 12 spans 264 m. Gate, five cell tiers, high control drums, service bridges, open yard and lamps rendered on the main loop (WebGL2) and sprint (WebGPU), zero shader errors. |
| 2026-12-19 13:33 | 3A | `7104a28f5156dae5910c83bc839aadc3df450f2e` | Run canopy and aircraft tests, TypeScript, and a rainforest race view | PASS | Replaced solid foliage balls and restored tiered traffic. TypeScript, 342 units including three grove and four flight checks, 22 audits, all 17 courses, relay HTTP 200 and WebGL2 rainforest views passed. Seven transport craft in this reduced scene. |
| 2026-12-19 03:22 | 2D | `c214730e72479c17bffe9081b5665b820bfdbfc6` | Test afterburner and exhaust, compile shaders and compare boost in both backends | PASS | Two afterburner and two exhaust tests, TypeScript, harness, WebGL2 Boonta and WebGPU Magma night with two shadow cascades passed. Four active, bounded haze axes measured on Quadra. No global bloom increase. |
| 2026-12-19 03:18 | 2C | `ff1286a522f6efa8341c44f63e69110e7e0e63db` | Run structure and parts regressions, TypeScript, and a fresh harness build | PASS | Seven structure and eleven part tests, types, harness and WebGL2 passed. Eight Aurora fragments launched and remained on Boonta after 10 seconds. Cap 96; debris on liquid or in voids is not kept. |
| 2026-12-19 03:06 | 2B | `e0d87db64224f1b4f961746e980dde74b6af38c2` | Run the full upright tunnel sweep, servo checks and pod audit | PASS | All 391424 tunnel poses, three servo tests and all 22 model audits passed. Only the measured Ironclad hull changed; no collision tolerance edits. |
| 2026-12-19 03:04 | 2B | `ed8f894b43313c64a79f50a1af25e797166cb2ee` | Full recovery baseline | FAIL | 338 passed; 1 of 391424 poses intersects the vault at Magma sample 6363 (Ironclad). |
| 2026-12-19 02:47 | 2B | `82e714154a098827451dff2330481166b425063b` | Servo, hinge, rotor sight, foil, type and all racer geometry audits | PASS | Generated new measured hulls and triangle counts. Existing budgets and collision shapes unchanged; all 22 outfits and hinge tests passed. |
| 2026-12-19 02:43 | 2A | `b65067905f1ce9b020b2aa8926ebd57f6822d72e` | Pad navigation, typecheck, web build and Chromium virtual pad | PASS | Eight navigation tests, types, web build and simulated standard pad passed. Accounted for CSS background movement in the still-image test; focus, selection and released orientation stay stable. |
| 2026-12-19 02:41 | 2A | `02d9ece17e2cbb80aaf2a907c4ff22176b0f148a` | Pad navigation suite, TypeScript, web build and simulated gamepad on the actual hangar | FAIL | The assertion serialized equal snapshots with different key order. |
| 2026-12-19 02:39 | 1A | `8c878cec31236628cf30c6a4058e066a0b4fffbb` | Night, cockpit and lava checks, TypeScript, WebGPU Magma and WebGL2 Ashfall | PASS | Baseline dual cascades used 17 textures, exceeding 16. Night and lava tests, types and both renderers passed in isolation after a memory-limited concurrent attempt. |

## PROBLEMS/LIMITS

- Session 8: compared the restored non-Git tree with `69991cb`, restored `a2fb9ca` from `_Codex-07`, verified the remote before tests and confirmed the integration target `_Codex` at `45a008b` has the identical starting tree. Graphics probes used software rendering at reduced resolution. No physical pad, GPU timing or external multiplayer tests.
- Session 7: workspace without Git metadata matched `69991cb`. Recovered the newer authorized `_Codex-07` and verified its remote SHA. The original base pin remains intact. PR #11 was merged into `_Codex` with the same tree; that is the integration target.
- 3D at `36d0d62`: Nine passed, one failed: the double body and the compact block shared rounded 1.8/1.7/1.7 bounds. Changed the neck and axes, not the uniqueness test.

- Session 6: restored GitHub `d448f2c` after verifying that the sandbox without Git data matched `69991cb`. PR 11 is merged; `_Codex` at `45a008b` has the same tree as the original base. No merge authorized.

- Session 5: sandbox lacked Git metadata; confirmed its original tree matched `69991cb` and restored the newer `_Codex-07` branch including `7104a28` without replacing local work. Retain the original base pin. PR target is `_Codex` after PR 11.

- Session 4: restored the verified `_Codex-07` tip `128a7dd` after checking the delivered workspace against `69991cb`. Original base pin retained. PR 11 merged; integration target is `_Codex` at `45a008b`.

- Session 3: matched local copy to `69991cb` before restoring `_Codex-07`. After PR 11, `_Codex` has the same base tree as `_Codex-06`. Do not repeat the old handoff. The saved 2B focused audit passed but did not test every tunnel; rerun vault clearance before proceeding.

- 2A at `02d9ece`: The assertion serialized equal snapshots with different key order.
- GPU probes use software adapters. Physical controller feel, frame times and full-detail play on real GPUs require device checks.

## COMMITS

- **`THIS`:** Final: Document the verified driving, rendering, hangar and Oovo IV release.
- **`dc401a5`:** 4A receipt: Verify the recovered release after interruption.
- **`a2fb9ca`:** 4A: Pin release checks and cross-renderer smoke tests.
- **`943dbce`:** 3E receipt: Verify the complete stock lineup and live gamepad transition.
- **`ddb0786`:** 3E: Refresh every factory portrait with the refitted controls and wider turbines.
- **`f612a5a`:** 3D receipt: Verify the post-reset asteroid fix and both prison routes.
- **`cdf9d57`:** 3D fix: Separate the lobes of the double asteroid from the compact breccia silhouette
- **`36d0d62`:** 3D: Sculpt six cratered asteroid bodies with local cliff and regolith mapping, larger radii and three-axis drift
- **`b746051`:** 3C receipt: Confirm denser passable debris and deeper bank-safe road relief
- **`db03d97`:** 3C: Cut directional shelves into the lane and shade cleaved aggregate, plates and low loose scree
- **`a149d53`:** 3B receipt: Verify passage through Blocks 07 and 12
- **`391c6d9`:** 3B: Build drive-through Oovo IV cell wings, prison gates, control decks and a secure yard on both courses
- **`d448f2c`:** 3A receipt: Replaced solid foliage balls and restored tiered traffic. TypeScript, 342 units including three grove and four flight checks, 22 audits, all 17 courses, relay HTTP 200 and WebGL2 rainforest views passed. Seven transport craft in this reduced scene.
- **`7104a28`:** 3A: Replace tree and shrub balls with leaf fans and repopulate fixed trade lanes on every world
- **`892d2f0`:** 2D receipt: Verify stronger compact jets, fine metallic streaks and finite-axis heat refraction
- **`c214730`:** 2D: Brighten layered thrust cells and refract heat along projected exhaust axes
- **`15fbdd4`:** 2C receipt: Retain sheared real components and deform 432 structural nodes per chassis
- **`ff1286a`:** 2C: Simulate torsional crush hoops and detach actual dented panels onto the racing surface
- **`128a7dd`:** 2B receipt: Retain the wider stance without vault contact on the Ironclad
- **`e0d87db`:** 2B: Clear the Magma tunnel with a measured Ironclad tandem offset
- **`ed8f894`:** 2B receipt: Measure unique flaps and wider engine hardpoints for the entire roster
- **`82e7141`:** 2B: Mount individually swept larger steering foils and widen all 22 motor layouts within measured limits
- **`8c047d7`:** 2A receipt: Enable right-stick hangar orbit
- **`b650679`:** 2A fix: Check right-stick navigation by value rather than object order
- **`02d9ece`:** 2A: Orbit the live hangar, cockpit and spinner previews with the right stick
- **`29ed6d7`:** 1A receipt: Restore full volcanic ground and steady night positions
- **`8c878ce`:** 1A: Remove the floating cockpit strobe and reduce volcanic terrain sampler pressure
- **`d1121bd`:** Plan: Pin the open PR base and preserve the previous state.
