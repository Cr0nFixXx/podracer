# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `arena` at `6ce5508b470debe992e94c7e947ed4678d27004b`

**Session Branch:** `01a27797-6ac0-7995-9948-72b93020951f_gemini`

**Last Successful Commit:** `0b052cd45b1c6e6745d70e4809cd6210f1473c26`

**Remote:** `origin`

**Pull Request:** Not opened. Commit and push to the session branch are authorized; opening a PR or merging into `arena` is not requested and will not be done automatically.

## TASK DESCRIPTION

**Session Number:** 2

**Goal:** Deliver the full graphics, pod, damage-model, and track upgrade on top of `2b828797eacf8b85dfcfee5035856ae5334efa4f` (25 racers + audio overhaul): photorealistic shaders, lossless performance optimizations, deeper parallax/bump mapping, bespoke per-world HDRIs, clearer lens raindrops that persist inside tunnels, curved engine-hugging steering/brake flaps with improved steer/brake/boost animations, upgraded textures/details/moving parts across all 25 pods, reduced heat haze, larger detachable body panels, boost failure on severe damage, dynamic progressive engine smoke plumes, asteroids genuinely drifting through the zero-G tunnels, and rougher road unevenness with coarse rock, scree and rubble.

**Scope and exclusions:** Continue on `01a27797-6ac0-7995-9948-72b93020951f_gemini` (remote was renamed/consolidated from `_gemini-02` at exact SHA `2b828797eacf8b85dfcfee5035856ae5334efa4f`; prior completed state archived in `docs/verlauf/2026-12-20-drei-racer-und-audio-state.md`). User explicitly waived old doc design constraints for improvements. Keep spec don'ts: no film grain, no excessive bloom/overexposure, no number plates on pods, no hand-edits to `package.json` or `vite.config.ts`, no force push, no direct push to `arena`, never store credentials in the repo, keep volcanic terrain within 16 sampled textures, and keep all 25 racer IDs, physics shapes, saved profiles, and 17 tracks intact.

**Acceptance criteria:** (1) All 9 worlds (+ showroom/hangar) use bespoke linear `HalfFloatType` HDRIs baked sharply into PMREM; road/cliff/cave/terrain shaders have deeper POM with directional self-shadowing, cavity `aoNode`, stronger multi-scale bump, specular AA, and lossless GPU/CPU early-outs/caching. (2) Lens raindrops are crisp and clearly visible (refraction, meniscus, specular/caustic, subtle dispersion/blur) and linger/slowly clear inside tunnels instead of vanishing at once; heat haze is noticeably gentler and tighter. (3) All 25 pods have upgraded PBR textures across every material (hull with parallax & per-panel variation, brushed/cast/copper metals, carbon, hazard, braid, leather, fabric, skin, interior with normal/roughness, canopy, tempered petals, spinner), curved flaps conforming to engine curvature, richer dynamic steer/brake/boost animation with pinned cables/binders, extra mechanical details, and extra GPU-animated moving parts. (4) Damage model sheds larger curved body panels exposing mechanical substructure, disables boost on severe damage (recoverable via repair to 45 % or crash respawn, with HUD/SFX/dash feedback), and emits progressive dynamic engine smoke plumes starting at 78 % HP. (5) Zero-G tunnel asteroids actively drift through the tunnel along the spline (synced with collision & AI, plus ambient drifting asteroidlets), and roads have stronger unevenness and denser textured 4-silhouette coarse rock/scree/rubble. (6) Full `npm run check`, `npm run build`, `npm run build:web`, WebGPU checks (incl. Oovo IV & volcanic terrain), and headless Chromium visual checks pass.

**Required checks:** Per-step focused checks (`npx tsc --noEmit -p .`, targeted `ONLY=` `check:unit`, `check:pods` on pod geometry steps) after verified push; headless Chromium visual inspection (WebGL2 + WebGPU `check:gpu` incl. lava & Oovo IV); final `npm run check` (tsc, unit, 25-pod audit, 17-track sim, `check:net` HTTP 200), `npm run build`, and `npm run build:web`. No real-GPU FPS or speaker listening test in this sandbox.

## TODO PROGRESS LIST

1. [x] *Part 1: Grafik-Upgrade, HDRIs, Performance, Regentropfen & Hitzeflimmern*
   - [x] *1A: Welt-HDRIs, fotorealistische Shader, tieferes POM/Bump und verlustfreie Performance-Optimierungen*
   - [x] *1B: PostFX-Upgrade (AO, Grading, Early-Outs), deutlichere persistente Linsen-Regentropfen und sanfteres Hitzeflimmern*
2. [x] *Part 2: Pods-Upgrade & Schadensmodell*
   - [x] *2A: Sämtliche Pod-Texturen und fotorealistische Pod-PBR-Materialien (inkl. Hull-Parallax) überarbeiten*
   - [x] *2B: Gerundete Lenk-/Bremsklappen, dynamische Lenk-/Brems-/Boost-Animation, mehr Details und mehr bewegliche Teile*
   - [x] *2C: Schadensmodell – größere abfallende Karosserieteile, Boost-Ausfall bei schwerem Schaden, dynamische Rauchfahnen*
3. [ ] *Part 3: Strecken-Upgrade*
   - [ ] *3A: Durch den Zero-G-Tunnel treibende Asteroiden und mehr Fahrbahn-Unebenheiten (grobes Gestein, Geröll, Schutt)*
4. [ ] *Part 4: Sichtprüfung, Release-Checks & Dokumentation*
   - [ ] *4A: Chromium-Sichtprüfung (WebGL2/WebGPU), ggf. Werksbilder/Feinschliff, volle Release-Checks, beide Builds und Doku*

## DETAILS

### CURRENT PART/STEP

**Step:** 3A

**Status:** `PENDING_CHECKS`

Implemented continuous spline-following zero-G tunnel asteroid drift (`buildZgRocks`/`zgRockAt` with `tubeA`/`tubeB`/`vAlong`, coherent oncoming current `-14..-17 m/s` + per-rock `±6.5 m` harmonic surge, smooth 36 m portal fade, local wall/deck clamping, live-position collision and closing-speed AI ETA in `physics.ts`, intro/countdown animation, precomputed bounding spheres, cavity AO on `zgRock`, and 1-draw ambient tumbling asteroidlets `zgDebris` drifting at `-30..+18 m/s`), plus deeper multi-scale road unevenness (`roadBed.ts`, up to `[-0.25, +0.16] m` on rocky/natural surfaces, richer `gritTile`, natural cave-floor scatter) and 4-silhouette PBR-textured `roadChips.ts` (cleaved slab, coarse cobble, 4-stone rubble cluster, shadow-casting boulder-slab; `rockTex` map+normal, baked base AO, canyon-wall talus bias, 150–195 m view range) plus denser `shoulderScree`.

### NEXT STEP

Run post-push `3A` checks on the verified SHA: `npx tsc --noEmit -p .`, focused `check:unit` (`zerog:`, `road bed:`, `surface cache:`, `suspension:`, `tracks:`, `alts:`), and `sim.ts` on `oovo` and `executioner`.

### LAST CHANGES

#### FILES

- **`src/game/trackBuilder.ts`**, **`src/game/physics.ts`**, **`src/game/setPieces.ts`** (3A): Add `tubeA`/`tubeB`/`vAlong` continuous spline-following zero-G asteroid drift (`-14..-17 m/s` + `±6.5 m` harmonic surge, 36 m portal fade, local wall/deck clamping), live-position collision and closing-speed AI ETA, intro/countdown animation, precomputed tube bounding spheres, cavity `aoNode`, and 1-draw ambient tumbling asteroidlets (`zgDebris`).
- **`src/game/roadBed.ts`**, **`src/game/roadChips.ts`**, **`src/game/world.ts`**, **`tools/ci/unit.ts`** (3A): Deepen multi-scale `bedHeight` (`[-0.245, +0.155] m`, tracked troughs `> -0.14 m`), enrich `gritTile` (6600 chips), allow natural cave-floor rubble (`tun === 3`), upgrade `roadChips` to 4 PBR-textured silhouettes (slab, cobble, 4-stone rubble cluster, shadow-casting boulder-slab; `rockTex` map+normal, baked base AO, 150–195 m reach), densify `shoulderScree`, and update `road bed:` / `zerog:` checks.
- **`src/game/podParts.ts`**, **`src/game/podAssembly.ts`**, **`src/game/wreckage.ts`**, **`src/game/podHulls.json`**, **`tools/ci/pods-baseline.json`** (2C): Add large detachable curved cowling panels (`cowl50±`, `cowl20±`, enlarged `vent±`, classic-engine side armor plates) over exposed dark bulkhead liners, steel ribs & copper conduits; route in `engineBreakId`; upgrade `Wreckage` (`MAX_WRECKAGE = 128`, `0.62·vel`, metallic finish, shadows on panels `r > 0.55`); re-measure baselines/hulls.
- **`src/game/podDamage.ts`**, **`src/game/physics.ts`**, **`src/game/audio.ts`**, **`src/game/playerView.ts`**, **`src/game/podModel.ts`**, **`src/ui/Hud.tsx`** (2C): Add `updateBoostFault` (`28 %` single / `38 %` both / `45 %` repair recovery), `engineSmokeLevel` (`SMOKE_START_HP = 78`), `PodState.boostOut` lockout & respawn/reset rules, `boostFail`/`boostDenied` SFX, blinking dash lamp, and `BOOST DEFEKT` / `REPARIEREN ≥ 45 %` HUD readout.
- **`src/game/particles.ts`**, **`src/game/Game.ts`**, **`tools/ci/unit.ts`** (2C): Add `Particles.engineSmoke` (+650 `fine` alpha-pool headroom), wire progressive smoke plumes, `boostOut` feedback, and stronger `part`-break bursts; add 3 unit checks (large panels, boost-fault hysteresis, progressive smoke).
- **`src/game/podParts.ts`**, **`src/game/podKitParts.ts`** (2B): Add `FlapCurve`, `flapTaperAt`, `buildCurvedFlap` (curved airfoil shell, cuff, strakes, transverse ribs, Ultra fences/knuckles, lean `seg < 20` rival tier), static hinge-mount clevis brackets, `EngineGeo.mech`, and concentric 12 mm double-brake leaves.
- **`src/game/podEngineKit.ts`**, **`src/game/podMechanics.ts`** (2B): Export 3D-thickened interleaved `irisPetals` and `flameHolder`; add rear-quarter radiator beds, accumulators, bypass hoses, nozzle collar, and `buildEngineMech` (6 GPU-animated kinds: rear/intake counter-rotating turbines, reciprocating pistons, active thermal gills, telescoping flap rams, sliding boost shroud, active trim vanes).
- **`src/game/rotor.ts`**, **`src/game/podMaterials.ts`**, **`src/game/podAssembly.ts`**, **`src/game/podModel.ts`** (2B): Add `FlapServos.dynamicAngle`, `BankChoreo`, 6-DOF pinned `uMotorL`/`uMotorR` `binderMaterial` & `cableFlexMaterial` (+ tension/flutter), 6-DOF rival `moveCables`, 2-axis thrust-vectoring `petalMaterial`, and shared `mechMaterial`.
- **`tools/ci/pods.ts`**, **`tools/ci/pods-baseline.json`**, **`src/game/podHulls.json`**, **`tools/ci/unit.ts`** (2B): Tally `e.geo.mech`, raise player/Ultra detail budgets (keeping `budgetRef`, lite-rival `ref[8]`, `rivalDraws`, `far`, and all 25 `pods-shapes.json` unchanged), re-measure baselines/hulls, and add concentric double-brake, curved-flap, `dynamicAngle`, and `mech` unit checks.

- **`src/game/podTextures.ts`** (2A): Overhauled `hullTextures` (+ `detail` map, centered rivets, true recessed hex grates, panel-aligned hardware, weld beads, seam drips, multi-scale normals & AO), upgraded `interiorTextures` (+ `rough`), added dedicated PBR sets (`metalTextures`, `braidTextures`, `carbonTextures`, `hazardTextures`, `leatherTextures`, `fabricTextures`, `skinTextures`), and `setPodTextureAnisotropy`.
- **`src/game/podMaterials.ts`** (2A): Added `safeHullParallax`, calibrated PBR finishes, `aoNode`, per-panel variation, heat-temper patina, specular AA, upgraded `sharedOpponentHullMaterial`, bound all dedicated secondary PBR sets (incl. `interior.normal`/`rough`), `MeshPhysicalMaterial` `carbon`/`visor`/`canopyGlass`, textured `cableFlexMaterial`, and heat-tempered `petalMaterial`.
- **`src/game/rotor.ts`**, **`src/game/Game.ts`**, **`tools/ci/unit.ts`** (2A): 512 px `spinnerMap` with fastener ring & lathe brushing, live pod-texture anisotropy hook, and `pod textures:` unit check.

- **`src/game/visor.ts`** (1B): Spherical-cap meniscus slopes, richer hero/medium/rivulet drop hierarchy, `stepLensWet` tunnel-persistence integrator, and `HEAT_HAZE_AMP = 0.00125`.
- **`src/game/post.ts`** (1B): 6-pair multi-scale AO, single-eval `convertToTexture` before bloom, lossless early-outs (SSR/mirror/rain/heat/flare), optical raindrops (refraction, defocus, dispersion, meniscus, specular/caustic), gentler heat haze, and filmic grading (zero grain).
- **`src/game/playerView.ts`**, **`src/game/Game.ts`** (1B): Store `lensBirth`/`lensFeed`, drive `updateLens` via `stepLensWet` (seed only on init/`snapWet`), and tighten exhaust heat-haze weight/radius/tail.
- **`tools/ci/unit.ts`** (1B): Add `lens:` unit check for rain buildup, tunnel persistence, paused births, speed-dependent drying, and `HEAT_HAZE_AMP`.

- **`src/game/worldHdri.ts`** (1A): New pure-`three` linear `HalfFloatType` equirectangular HDRI generator for all 9 worlds + outdoor/hangar showroom stages.
- **`src/game/sky.ts`**, **`src/game/atmosphere.ts`**, **`src/game/showroom.ts`** (1A): Add `makeHdriDome`, under-lit cloud bellies (lava/malastare/crystal), subtle Oovo IV height smog, and HDRI showroom environment.
- **`src/game/materials.ts`**, **`src/game/terrainMaterial.ts`**, **`src/game/groundSampling.ts`**, **`src/game/world.ts`** (1A): Add `SUN_LIGHT`, deeper POM with cached `prevH` & soft self-shadowing, cave triplanar parallax, cavity `aoNode`, specular AA, stronger bump/normalScale, metallic deck calibration, `aggregate` early-out, POM corner skip, `skipView`, and `addAsteroidBelt` shadow-off + dispose.
- **`src/game/smoke.ts`**, **`src/game/Game.ts`** (1A): Partial buffer upload for dust devils; bake world HDRI into PMREM (`envRT` disposed), sync `SUN_LIGHT`, rebalance `hemi` (0.42) & `envI` (`minEnvI`/`envScale`), cache `podLayout`, skip redundant splitscreen `world.view`, clamp `dt >= 0`.
- **`tools/ci/unit.ts`** (1A): Add `hdri:` unit check covering all 9 worlds and both showroom stages.
- **`docs/verlauf/2026-12-20-drei-racer-und-audio-state.md`** (1A): Archive prior completed `STATE.md` (25 racers + audio overhaul, `2b82879`).
- **`STATE.md`** (1A): Initialize live task state for the graphics, pods, damage and tracks upgrade.

#### COMPLETED STEPS

- **2C** (`0b052cd45b1c6e6745d70e4809cd6210f1473c26`): Added large detachable curved cowling panels (`cowl50±`, `cowl20±`, enlarged `vent±`, classic-engine side armor plates) over exposed dark bulkhead liners, steel ribs & copper conduits across all 25 pods (`Wreckage` `MAX_WRECKAGE = 128`, `0.62·vel`, metallic finish, large-panel shadows); severe-damage boost failure (`28 %` single / `38 %` both / `45 %` repair recovery, crash respawn clears, manual reset keeps, HUD `BOOST DEFEKT`, dash-lamp blink, `boostFail`/`boostDenied` SFX & sparks); and progressive dynamic engine smoke plumes from `78 %` HP (`engineSmokeLevel` + `Particles.engineSmoke`). `tsc` clean; 25/25 pods passed audit (0 extra draws, 0 extra lite-rival tris, `podHulls.json`/`pods-shapes.json` unchanged); 60/60 focused unit checks passed (`Schadensmodell:` 6 & `heat:` 2 on `0b052cd`, other 10 suites 52/52 on identical `src/` at `5d68408`).
- **2B** (`ef0e3d056151ae6ef82e3a1811aa5f951f66e196`): Added curved engine-hugging steering/airbrake flaps (`buildCurvedFlap`, concentric 12 mm double-brake leaves, lean `seg < 20` rival tier), 3D-thickened interleaved `irisPetals` + `flameHolder`, hinge clevis brackets & rear-quarter hardware, 6 GPU-animated moving-part kinds (`buildEngineMech` + shared `mechMaterial`), `FlapServos.dynamicAngle`, and 6-DOF `BankChoreo` with pinned `uMotorL`/`uMotorR` cables/binders, cable tension/flutter, and 2-axis thrust-vectoring petals/flames. `tsc` clean; 25/25 pods passed audit (`pods-shapes.json` unchanged); 56/56 focused unit checks passed.
- **2A** (`d7e86342598e2a05c7b49c9739647204d1af18df`): Overhauled all pod textures (`HullTex.detail`, centered rivets, recessed hex grates, panel-aligned hardware, weld beads, seam drips, 8 dedicated secondary PBR sets, upgraded `interior` with `normal`/`rough`, 512 px `spinnerMap`) and pod PBR materials (hull parallax, true PBR finishes, `aoNode`, per-panel variation, heat-temper patina, specular AA, physical `carbon`/`visor`/`canopyGlass`, tempered `petalMaterial`). `tsc` clean; 10 focused unit checks passed.
- **1B** (`1072a83e48a2fd67105e27dad17000cbe55a075b`): Upgraded `visorTile`, added `stepLensWet` tunnel persistence & `HEAT_HAZE_AMP = 0.00125`, upgraded `post.ts` (6-pair multi-scale AO, single-eval `convertToTexture` before bloom, `WARM_FRAMES = 5`, lossless early-outs, optical raindrops, gentler heat haze, filmic grading), and wired `Game.ts`/`playerView.ts`. `tsc` clean; 14 focused unit checks passed.
- **1A** (`16337198188e65f328aea1cf6fb16d631269cbe3`): Added bespoke linear `HalfFloatType` HDRIs for all 9 worlds + showroom, deeper POM with cached `prevH` & soft directional self-shadowing, cave triplanar parallax, cavity `aoNode`, Toksvig specular AA, matte/metallic PBR calibration, under-lit clouds, subtle Oovo IV smog, and lossless GPU/CPU perf wins. `tsc` clean; 16 focused unit checks passed.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-21 13:36 | 3A | `THIS` | `npx tsc --noEmit -p .`, focused `check:unit` (`zerog:`, `road bed:`, `surface cache:`, `suspension:`, `tracks:`, `alts:`), `sim.ts` on `oovo` & `executioner` | PENDING | Queued after verified push of `3A`. |
| 2026-12-21 13:30 | 2C | `0b052cd45b1c6e6745d70e4809cd6210f1473c26` | `npx tsc --noEmit -p .`, `ONLY=Schadensmodell:` & `ONLY=heat:` (plus 25-pod audit & 10 suites on identical `src/` at `5d68408`) | PASS | `tsc` ok; `Schadensmodell:` 6/6, `heat:` 2/2 passed (total 60/60 across 12 suites; 25/25 pods ok). |
| 2026-12-21 13:27 | 2C | `5d6840800a992892fa2345cf48a6408dd99c1a86` | `npx tsc --noEmit -p .`, `npm run check:pods --silent`, focused `check:unit` (12 suites) | FAIL | `tsc` ok; 25/25 pods passed (`podHulls.json` & `pods-shapes.json` unchanged); 58/60 unit checks passed (`Bruchteile:` 12, `structure:` 7, `Treffermarke:` 3, `alarm:` 4, `reset:` 4, `ram:` 3, `moon` 13, `new racers:` 5, `tunnel ceiling` 3, `overheads` 1, `Schadensmodell:` 5/6, `heat:` 1/2). Two test-only failures: `trackOf` called before `TRACK_MEMO` init; `heat:` `.find()` picked new `cowl50-` (`0.30..0.70`) instead of Aurora's layout wing plate (`.at(-1)`). |
| 2026-12-21 13:18 | 2B | `ef0e3d056151ae6ef82e3a1811aa5f951f66e196` | `npx tsc --noEmit -p .`, `npm run check:pods --silent`, focused `check:unit` (13 suites) | PASS | `tsc` ok; 25/25 pods passed (`hull 0.00/0.03`, `pods-shapes.json` unchanged, `gasvaro` kit rival 39 304 ≤ 39 328); 56/56 unit checks passed (`servos:` 4, `Treffermarken:` 2, `Treffermarke:` 3, `control cables:` 1, `cockpit` 14, `heat:` 2, `kit:` 6, `kit paint:` 2, `exhaust:` 2, `new racers:` 5, `Bruchteile:` 11, `tunnel ceiling` 3, `overheads` 1). |
| 2026-12-21 10:48 | 2A | `d7e86342598e2a05c7b49c9739647204d1af18df` | `npx tsc --noEmit -p .`, focused `check:unit` (`pod textures:`, `rotors:`, `spinner`, `kit paint:`, `Treffermarken:`) | PASS | `tsc` clean; 10/10 passed (`pod textures:` 1, `rotors:` 2, `spinner` 3, `kit paint:` 2, `Treffermarken:` 2). |
| 2026-12-21 10:43 | 1B | `1072a83e48a2fd67105e27dad17000cbe55a075b` | `npx tsc --noEmit -p .`, focused `check:unit` (`lens:`, `methane:`, `ice reflections:`, `afterburner:`) | PASS | `tsc` clean; 14/14 passed (`lens:` 7, `methane:` 4, `ice reflections:` 1, `afterburner:` 2). |
| 2026-12-21 10:39 | 1A | `16337198188e65f328aea1cf6fb16d631269cbe3` | `npx tsc --noEmit -p .`, focused `check:unit` (`hdri:`, `terrain:`, `night materials:`, `lava:`, `resolution:`, `surface cache:`, `ice reflections:`) | PASS | `tsc` clean; 16/16 passed (`hdri:` 1, `terrain:` 5, `night materials:` 2, `lava:` 3, `resolution:` 2, `surface cache:` 2, `ice reflections:` 1). |
| 2026-12-21 10:35 | base | `2b828797eacf8b85dfcfee5035856ae5334efa4f` | `git status -sb`, `git diff --stat`, `git ls-remote` | PASS | Clean workspace matching `origin/01a27797-6ac0-7995-9948-72b93020951f_gemini` (`2b82879`); `origin/arena` at `6ce5508b470debe992e94c7e947ed4678d27004b`. |

## PROBLEMS/LIMITS

- Sandbox reset removed `.git` and `/var/tmp/t`; `.git` was cleanly restored from `origin/01a27797-6ac0-7995-9948-72b93020951f_gemini` (59 MB; `src` 21 MB; `build` 21 MB; stay under 128 MB saved workspace limit).
- Sandbox has 2 CPUs, 1.9 GiB RAM, software GL only, and no speakers; real-GPU FPS and subjective audio checks remain user-device checks.

## COMMITS

- **`THIS`:** 3A: drift zero-G tunnel asteroids along the full spline (+ ambient asteroidlets) and add rougher road relief & 4-silhouette PBR scree/rubble.
- **`83d03b5bb98dd6439990ca1eba7eef86c4b548df`:** 2C receipt: verify large detachable panels, boost failure and progressive engine smoke (`0b052cd`).
- **`0b052cd45b1c6e6745d70e4809cd6210f1473c26`:** 2C fix: use `buildTrack(TRACKS[0])` before `TRACK_MEMO` and select Aurora's layout wing-plate range in `heat:` test.
- **`5d6840800a992892fa2345cf48a6408dd99c1a86`:** 2C: add larger detachable curved cowling panels, severe-damage boost failure and progressive engine smoke plumes.
- **`56a3da6af4361502977ac9fd7f18006951a9d5e9`:** 2B receipt: verify curved flaps, dynamic choreography, 3D petals and moving parts (`ef0e3d0`).
- **`ef0e3d056151ae6ef82e3a1811aa5f951f66e196`:** 2B: add curved engine-hugging flaps, 6-DOF bank choreography, 3D nozzle petals, extra hardware and 6 GPU-animated moving parts.
- **`41a8ba4e50063b8dd8bc0f9f429c10954a95fc8d`:** 2A receipt: verify overhauled pod textures and PBR materials (`d7e8634`).
- **`d7e86342598e2a05c7b49c9739647204d1af18df`:** 2A: overhaul all pod textures and photorealistic pod PBR materials with hull parallax.
- **`320e5fcd884b4f1144ce53f7fbee55f930b83ed7`:** 1B receipt: verify PostFX, persistent lens raindrops and gentler heat haze (`1072a83`).
- **`1072a83e48a2fd67105e27dad17000cbe55a075b`:** 1B: upgrade PostFX AO/grading/early-outs, crisp tunnel-persistent lens raindrops and gentler heat haze.
- **`31fff21b6375828afec60ef3a0ae0e4fda18351a`:** 1A receipt: verify per-world HDRIs, shaders, POM and perf optimizations (`1633719`).
- **`16337198188e65f328aea1cf6fb16d631269cbe3`:** 1A: add per-world HDRIs, photorealistic shaders, deeper POM/bump and lossless perf optimizations.
