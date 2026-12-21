# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `arena` at `6ce5508b470debe992e94c7e947ed4678d27004b`

**Session Branch:** `01a27797-6ac0-7995-9948-72b93020951f_gemini`

**Last Successful Commit:** `1072a83e48a2fd67105e27dad17000cbe55a075b`

**Remote:** `origin`

**Pull Request:** Not opened. Commit and push to the session branch are authorized; opening a PR or merging into `arena` is not requested and will not be done automatically.

## TASK DESCRIPTION

**Session Number:** 1

**Goal:** Deliver the full graphics, pod, damage-model, and track upgrade on top of `2b828797eacf8b85dfcfee5035856ae5334efa4f` (25 racers + audio overhaul): photorealistic shaders, lossless performance optimizations, deeper parallax/bump mapping, bespoke per-world HDRIs, clearer lens raindrops that persist inside tunnels, curved engine-hugging steering/brake flaps with improved steer/brake/boost animations, upgraded textures/details/moving parts across all 25 pods, reduced heat haze, larger detachable body panels, boost failure on severe damage, dynamic progressive engine smoke plumes, asteroids genuinely drifting through the zero-G tunnels, and rougher road unevenness with coarse rock, scree and rubble.

**Scope and exclusions:** Continue on `01a27797-6ac0-7995-9948-72b93020951f_gemini` (remote was renamed/consolidated from `_gemini-02` at exact SHA `2b828797eacf8b85dfcfee5035856ae5334efa4f`; prior completed state archived in `docs/verlauf/2026-12-20-drei-racer-und-audio-state.md`). User explicitly waived old doc design constraints for improvements. Keep spec don'ts: no film grain, no excessive bloom/overexposure, no number plates on pods, no hand-edits to `package.json` or `vite.config.ts`, no force push, no direct push to `arena`, never store credentials in the repo, keep volcanic terrain within 16 sampled textures, and keep all 25 racer IDs, physics shapes, saved profiles, and 17 tracks intact.

**Acceptance criteria:** (1) All 9 worlds (+ showroom/hangar) use bespoke linear `HalfFloatType` HDRIs baked sharply into PMREM; road/cliff/cave/terrain shaders have deeper POM with directional self-shadowing, cavity `aoNode`, stronger multi-scale bump, specular AA, and lossless GPU/CPU early-outs/caching. (2) Lens raindrops are crisp and clearly visible (refraction, meniscus, specular/caustic, subtle dispersion/blur) and linger/slowly clear inside tunnels instead of vanishing at once; heat haze is noticeably gentler and tighter. (3) All 25 pods have upgraded PBR textures across every material (hull with parallax & per-panel variation, brushed/cast/copper metals, carbon, hazard, braid, leather, fabric, skin, interior with normal/roughness, canopy, tempered petals, spinner), curved flaps conforming to engine curvature, richer dynamic steer/brake/boost animation with pinned cables/binders, extra mechanical details, and extra GPU-animated moving parts. (4) Damage model sheds larger curved body panels exposing mechanical substructure, disables boost on severe damage (recoverable via repair to 45 % or crash respawn, with HUD/SFX/dash feedback), and emits progressive dynamic engine smoke plumes starting at 78 % HP. (5) Zero-G tunnel asteroids actively drift through the tunnel along the spline (synced with collision & AI, plus ambient drifting asteroidlets), and roads have stronger unevenness and denser textured 4-silhouette coarse rock/scree/rubble. (6) Full `npm run check`, `npm run build`, `npm run build:web`, WebGPU checks (incl. Oovo IV & volcanic terrain), and headless Chromium visual checks pass.

**Required checks:** Per-step focused checks (`npx tsc --noEmit -p .`, targeted `ONLY=` `check:unit`, `check:pods` on pod geometry steps) after verified push; headless Chromium visual inspection (WebGL2 + WebGPU `check:gpu` incl. lava & Oovo IV); final `npm run check` (tsc, unit, 25-pod audit, 17-track sim, `check:net` HTTP 200), `npm run build`, and `npm run build:web`. No real-GPU FPS or speaker listening test in this sandbox.

## TODO PROGRESS LIST

1. [x] *Part 1: Grafik-Upgrade, HDRIs, Performance, Regentropfen & Hitzeflimmern*
   - [x] *1A: Welt-HDRIs, fotorealistische Shader, tieferes POM/Bump und verlustfreie Performance-Optimierungen*
   - [x] *1B: PostFX-Upgrade (AO, Grading, Early-Outs), deutlichere persistente Linsen-Regentropfen und sanfteres Hitzeflimmern*
2. [ ] *Part 2: Pods-Upgrade & Schadensmodell*
   - [ ] *2A: Sämtliche Pod-Texturen und fotorealistische Pod-PBR-Materialien (inkl. Hull-Parallax) überarbeiten*
   - [ ] *2B: Gerundete Lenk-/Bremsklappen, dynamische Lenk-/Brems-/Boost-Animation, mehr Details und mehr bewegliche Teile*
   - [ ] *2C: Schadensmodell – größere abfallende Karosserieteile, Boost-Ausfall bei schwerem Schaden, dynamische Rauchfahnen*
3. [ ] *Part 3: Strecken-Upgrade*
   - [ ] *3A: Durch den Zero-G-Tunnel treibende Asteroiden und mehr Fahrbahn-Unebenheiten (grobes Gestein, Geröll, Schutt)*
4. [ ] *Part 4: Sichtprüfung, Release-Checks & Dokumentation*
   - [ ] *4A: Chromium-Sichtprüfung (WebGL2/WebGPU), ggf. Werksbilder/Feinschliff, volle Release-Checks, beide Builds und Doku*

## DETAILS

### CURRENT PART/STEP

**Step:** 2A

**Status:** `PENDING_CHECKS`

Implemented step 2A: overhauled `src/game/podTextures.ts` (added `HullTex.detail` with true height, per-panel tone, roughness/flake & weld/fastener mask; centered dome & flush rivets; recessed honeycomb hex grates; panel-aligned hatches/louvres/conduits/weld beads/seam-origin oil drips; segmented Outer-Rim glyph stencils; multi-scale normals & multi-radius AO; dedicated tileable PBR sets for `brushed`, `cast`, `copper` with heat-temper patina, `braid`, `carbon`, `hazard`, `leather`, `fabric`, `skin`, and upgraded `interior` with stitched bolsters, crisp avionics & `rough` map; `setPodTextureAnisotropy`), upgraded `src/game/podMaterials.ts` (4-step `safeHullParallax`, true PBR enamel/metallic/matte finishes, `aoNode`, per-panel variation, exhaust heat-temper patina, Toksvig specular AA, `Treffermarken` heat-blued rim, upgraded single-pipeline `sharedOpponentHullMaterial`, all dedicated secondary maps + `interior.normal`/`rough` bound, `MeshPhysicalMaterial` `carbon`/`visor`/`canopyGlass`, textured `cableFlexMaterial`, heat-tempered Inconel `petalMaterial`), upgraded `spinnerMap` to 512 px with lathe-brushing/bolt ring in `rotor.ts`, hooked `setPodTextureAnisotropy` in `Game.ts`, and added `pod textures:` unit check.

### NEXT STEP

Run pending `2A` checks on the verified pushed SHA: `npx tsc --noEmit -p .` and focused `check:unit` (`pod textures:`, `rotors:`, `spinner`, `kit paint:`, `Treffermarken:`).

### LAST CHANGES

#### FILES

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

- **1B** (`1072a83e48a2fd67105e27dad17000cbe55a075b`): Upgraded `visorTile`, added `stepLensWet` tunnel persistence & `HEAT_HAZE_AMP = 0.00125`, upgraded `post.ts` (6-pair multi-scale AO, single-eval `convertToTexture` before bloom, `WARM_FRAMES = 5`, lossless early-outs, optical raindrops, gentler heat haze, filmic grading), and wired `Game.ts`/`playerView.ts`. `tsc` clean; 14 focused unit checks passed.
- **1A** (`16337198188e65f328aea1cf6fb16d631269cbe3`): Added bespoke linear `HalfFloatType` HDRIs for all 9 worlds + showroom, deeper POM with cached `prevH` & soft directional self-shadowing, cave triplanar parallax, cavity `aoNode`, Toksvig specular AA, matte/metallic PBR calibration, under-lit clouds, subtle Oovo IV smog, and lossless GPU/CPU perf wins. `tsc` clean; 16 focused unit checks passed.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-21 10:46 | 2A | `THIS` | `npx tsc --noEmit -p .`, focused `check:unit` (`pod textures:`, `rotors:`, `spinner`, `kit paint:`, `Treffermarken:`) | PENDING | Run after remote SHA verification. |
| 2026-12-21 10:43 | 1B | `1072a83e48a2fd67105e27dad17000cbe55a075b` | `npx tsc --noEmit -p .`, focused `check:unit` (`lens:`, `methane:`, `ice reflections:`, `afterburner:`) | PASS | `tsc` clean; 14/14 passed (`lens:` 7, `methane:` 4, `ice reflections:` 1, `afterburner:` 2). |
| 2026-12-21 10:39 | 1A | `16337198188e65f328aea1cf6fb16d631269cbe3` | `npx tsc --noEmit -p .`, focused `check:unit` (`hdri:`, `terrain:`, `night materials:`, `lava:`, `resolution:`, `surface cache:`, `ice reflections:`) | PASS | `tsc` clean; 16/16 passed (`hdri:` 1, `terrain:` 5, `night materials:` 2, `lava:` 3, `resolution:` 2, `surface cache:` 2, `ice reflections:` 1). |
| 2026-12-21 10:35 | base | `2b828797eacf8b85dfcfee5035856ae5334efa4f` | `git status -sb`, `git diff --stat`, `git ls-remote` | PASS | Clean workspace matching `origin/01a27797-6ac0-7995-9948-72b93020951f_gemini` (`2b82879`); `origin/arena` at `6ce5508b470debe992e94c7e947ed4678d27004b`. |

## PROBLEMS/LIMITS

- Sandbox reset removed `.git` and `/var/tmp/t`; `.git` was cleanly restored from `origin/01a27797-6ac0-7995-9948-72b93020951f_gemini` (59 MB; `src` 21 MB; `build` 21 MB; stay under 128 MB saved workspace limit).
- Sandbox has 2 CPUs, 1.9 GiB RAM, software GL only, and no speakers; real-GPU FPS and subjective audio checks remain user-device checks.

## COMMITS

- **`THIS`:** 2A: overhaul all pod textures and photorealistic pod PBR materials with hull parallax.
- **`320e5fcd884b4f1144ce53f7fbee55f930b83ed7`:** 1B receipt: verify PostFX, persistent lens raindrops and gentler heat haze (`1072a83`).
- **`1072a83e48a2fd67105e27dad17000cbe55a075b`:** 1B: upgrade PostFX AO/grading/early-outs, crisp tunnel-persistent lens raindrops and gentler heat haze.
- **`31fff21b6375828afec60ef3a0ae0e4fda18351a`:** 1A receipt: verify per-world HDRIs, shaders, POM and perf optimizations (`1633719`).
- **`16337198188e65f328aea1cf6fb16d631269cbe3`:** 1A: add per-world HDRIs, photorealistic shaders, deeper POM/bump and lossless perf optimizations.
