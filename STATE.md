# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `arena` at `6ce5508b470debe992e94c7e947ed4678d27004b`

**Session Branch:** `01a27797-6ac0-7995-9948-72b93020951f_gemini`

**Last Successful Commit:** `c6460c7268485dd5b857dd1bc38d02c1894d3d61`

**Remote:** `origin`

**Pull Request:** Not opened. Commit and push to the session branch are authorized; opening a PR or merging into `arena` is not requested and will not be done automatically.

## TASK DESCRIPTION

**Session Number:** 5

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
3. [x] *Part 3: Strecken-Upgrade*
   - [x] *3A: Durch den Zero-G-Tunnel treibende Asteroiden und mehr Fahrbahn-Unebenheiten (grobes Gestein, Geröll, Schutt)*
4. [ ] *Part 4: Sichtprüfung, Release-Checks & Dokumentation*
   - [x] *4A: Chromium-Sichtprüfung (WebGL2/WebGPU) und visueller Feinschliff aus den Aufnahmen*
   - [ ] *4B: Volle Release-Checks, beide Builds, Werksbilder-Prüfung und Abschlussdokumentation*

## DETAILS

### CURRENT PART/STEP

**Step:** 4B

**Status:** `PENDING_CHECKS`

Resumed `01a27797-6ac0-7995-9948-72b93020951f_gemini` at `9166ddc53332f22318c8a4eaac26d1ae583b90b4` (Session 5; local reset copy matched ancestor `2b82879` with zero diffs and zero untracked files). Re-rendered all 25 transparent `1496×1056` `VP8X` RGBA WebP factory showroom portraits in `src/assets/lineup/` using the exact `showroom.ts` `outside = true` scene (`t = 0.115 s`, `key.castShadow = true`, `createShowroomHdri(true, 512, 256)`, `quality = 3`, `texSize = 1024`, `smoothstep(2, 60, d)` contact-shadow border feather matching the prior frames, `cwebp -q 92 -alpha_q 100 -m 6 -sharp_yuv`; total `6 304 526` B vs `6 616 774` B, `-312 248` B, all 25 `edge_max_a = 0`, 0 console errors). Visually inspected all 25 portraits on contact sheets, 1:1 engine crops (`varden`, `aurora`), and old-vs-new comparisons (`aurora`, `gpt01`, `varden`, `helion`, `aldo`, `teemo`).

### NEXT STEP

Run the pending `4B` release checks on the pushed SHA: `npm run build`, `npm run build:web`, `npm run harness:build`, full `npm run check` (`tsc`, full unit, 25-pod audit, 17-track sim, `check:net` HTTP 200), `palarm.mjs` (+ `boostFail`/`boostDenied` `OfflineAudioContext` probe), WebGPU `check:gpu` on Lava Ultra (`TRACKS=2 QUERY='?ultra&tex=256&pod=varden'`), and Chromium menu/Hangar (all 25 racers + live 3D/damage preview + `build/` HTTP 200) verification; then commit final project documentation and `FINAL_REVIEW`.

### LAST CHANGES

#### FILES

- **`src/assets/lineup/*.webp`** (4B, all 25 files): Refreshed transparent `1496×1056` `VP8X` RGBA showroom portraits (`6 304 526` B total, `edge_max_a = 0`) reflecting the curved flaps, 3D nozzle petals, extra hardware, upgraded PBR textures and showroom HDRI.
- **`src/game/post.ts`**, **`src/game/podMaterials.ts`** (4A fix): Compute raindrop `dropRim` from unscaled `texel.b` & `unitLen` before multiplying by `amount` (eliminating flat grey discs on fading/fine/centre/tunnel drops) with un-faded `nSlope` highlights; darken glowing-hot hull paint (`hOxide`) toward thermal oxide and soften clearcoat so blue hulls glow ember-orange instead of pastel pink.
- **`src/game/podMaterials.ts`**, **`src/game/podModel.ts`**, **`src/game/podParts.ts`** (4A): Seam-concentrated blackbody `hGlow` + `userData.heatK` (cool flaps), inner-weighted `petalMaterial` glow, slightly softer `panelTone`/AO floor, remove double `vertexColors: true` on `sharedOpponent{Hull,Flame,Binder}Material`, and sleek curved flaps (body-matched slim strakes, inner-only transverse ribs, unchanged tri counts).
- **`src/game/particles.ts`**, **`src/game/visor.ts`**, **`src/game/post.ts`**, **`src/game/Game.ts`** (4A): Two-tier fast-appearing `engineSmoke` plume + linear soot/vapor ramp + attached flame licks; crystal-clear optical lens raindrops (no milky fill, tighter meniscus/glint/caustic, cleaner `visorTile` density); `gRay.toVar()` god-ray fix; shorter `BOOST AUSGEFALLEN!` banner avoiding minimap overlap.
- **`src/game/materials.ts`**, **`src/game/detention.ts`**, **`src/game/world.ts`** (4A): Add world-space triplanar `stationMaterial` reusing `wallTex` + `macroTexture()` and pass it optionally into Node-safe `addDetention` for weathered Oovo IV Block 07/12 plating.
- **`src/game/trackBuilder.ts`**, **`src/game/physics.ts`**, **`src/game/setPieces.ts`** (3A): Add `tubeA`/`tubeB`/`vAlong` continuous spline-following zero-G asteroid drift (`-14..-17 m/s` + `±6.5 m` harmonic surge, 36 m portal fade, local wall/deck clamping), live-position collision and closing-speed AI ETA, intro/countdown animation, precomputed tube bounding spheres, cavity `aoNode`, and 1-draw ambient tumbling asteroidlets (`zgDebris`).
- **`src/game/roadBed.ts`**, **`src/game/roadChips.ts`**, **`src/game/world.ts`**, **`tools/ci/unit.ts`** (3A): Deepen multi-scale `bedHeight` (`[-0.245, +0.155] m`, tracked troughs `> -0.14 m`), enrich `gritTile` (6600 chips), allow natural cave-floor rubble (`tun === 3`), upgrade `roadChips` to 4 PBR-textured silhouettes (slab, cobble, 4-stone rubble cluster, shadow-casting boulder-slab; `rockTex` map+normal, baked base AO, 150–195 m reach), densify `shoulderScree`, and update `road bed:` / `zerog:` checks.
- **`src/game/podParts.ts`**, **`src/game/podAssembly.ts`**, **`src/game/wreckage.ts`**, **`tools/ci/pods-baseline.json`** (2C): Add large detachable curved cowling panels (`cowl50±`, `cowl20±`, enlarged `vent±`, classic-engine side armor plates) over exposed dark bulkhead liners, steel ribs & copper conduits; route in `engineBreakId`; upgrade `Wreckage` (`MAX_WRECKAGE = 128`, `0.62·vel`, metallic finish, shadows on panels `r > 0.55`); re-measure baselines (`podHulls.json` unchanged).
- **`src/game/podDamage.ts`**, **`src/game/physics.ts`**, **`src/game/audio.ts`**, **`src/game/playerView.ts`**, **`src/game/podModel.ts`**, **`src/ui/Hud.tsx`** (2C): Add `updateBoostFault` (`28 %` single / `38 %` both / `45 %` repair recovery), `engineSmokeLevel` (`SMOKE_START_HP = 78`), `PodState.boostOut` lockout & respawn/reset rules, `boostFail`/`boostDenied` SFX, blinking dash lamp, and `BOOST DEFEKT` / `REPARIEREN ≥ 45 %` HUD readout.
- **`src/game/particles.ts`**, **`src/game/Game.ts`**, **`tools/ci/unit.ts`** (2C): Add `Particles.engineSmoke` (+650 `fine` alpha-pool headroom), wire progressive smoke plumes, `boostOut` feedback, and stronger `part`-break bursts; add 3 unit checks (large panels, boost-fault hysteresis, progressive smoke).
- **`src/game/podParts.ts`**, **`src/game/podKitParts.ts`** (2B): Add `FlapCurve`, `flapTaperAt`, `buildCurvedFlap` (curved airfoil shell, cuff, strakes, transverse ribs, Ultra fences/knuckles, lean `seg < 20` rival tier), static hinge-mount clevis brackets, `EngineGeo.mech`, and concentric 12 mm double-brake leaves.
- **`src/game/podEngineKit.ts`**, **`src/game/podMechanics.ts`** (2B): Export 3D-thickened interleaved `irisPetals` and `flameHolder`; add rear-quarter radiator beds, accumulators, bypass hoses, nozzle collar, and `buildEngineMech` (6 GPU-animated kinds: rear/intake counter-rotating turbines, reciprocating pistons, active thermal gills, telescoping flap rams, sliding boost shroud, active trim vanes).
- **`src/game/rotor.ts`**, **`src/game/podMaterials.ts`**, **`src/game/podAssembly.ts`**, **`src/game/podModel.ts`** (2B): Add `FlapServos.dynamicAngle`, `BankChoreo`, 6-DOF pinned `uMotorL`/`uMotorR` `binderMaterial` & `cableFlexMaterial` (+ tension/flutter), 6-DOF rival `moveCables`, 2-axis thrust-vectoring `petalMaterial`, and shared `mechMaterial`.
- **`tools/ci/pods.ts`**, **`tools/ci/pods-baseline.json`**, **`src/game/podHulls.json`**, **`tools/ci/unit.ts`** (2B): Tally `e.geo.mech`, raise player/Ultra detail budgets (keeping `budgetRef`, lite-rival `ref[8]`, `rivalDraws`, `far`, and all 25 `pods-shapes.json` unchanged), re-measure baselines/hulls, and add concentric double-brake, curved-flap, `dynamicAngle`, and `mech` unit checks.
- **`src/game/podTextures.ts`**, **`src/game/podMaterials.ts`**, **`src/game/rotor.ts`**, **`src/game/Game.ts`**, **`tools/ci/unit.ts`** (2A): Overhauled `hullTextures` (+ `detail`), `interiorTextures` (+ `rough`), 8 secondary PBR sets, `setPodTextureAnisotropy`, `safeHullParallax`, calibrated PBR finishes, `aoNode`, per-panel variation, heat-temper patina, specular AA, physical `carbon`/`visor`/`canopyGlass`, 512 px `spinnerMap`, and `pod textures:` unit check.
- **`src/game/visor.ts`**, **`src/game/post.ts`**, **`src/game/playerView.ts`**, **`src/game/Game.ts`**, **`tools/ci/unit.ts`** (1B): Spherical-cap meniscus raindrops, `stepLensWet` tunnel persistence, `HEAT_HAZE_AMP = 0.00125`, 6-pair multi-scale AO, single-eval `convertToTexture` before bloom, lossless early-outs, optical raindrops, gentler heat haze, filmic grading (zero grain), and `lens:` unit check.
- **`src/game/worldHdri.ts`**, **`src/game/sky.ts`**, **`src/game/atmosphere.ts`**, **`src/game/showroom.ts`**, **`src/game/materials.ts`**, **`src/game/terrainMaterial.ts`**, **`src/game/groundSampling.ts`**, **`src/game/world.ts`**, **`src/game/smoke.ts`**, **`src/game/Game.ts`**, **`tools/ci/unit.ts`** (1A): Bespoke linear `HalfFloatType` HDRIs for all 9 worlds + showroom, `makeHdriDome`, under-lit clouds, Oovo IV smog, `SUN_LIGHT`, deeper POM with cached `prevH` & soft self-shadowing, cave triplanar parallax, cavity `aoNode`, specular AA, lossless GPU/CPU perf wins, `dt >= 0` clamp, and `hdri:` unit check.
- **`docs/verlauf/2026-12-20-drei-racer-und-audio-state.md`** (1A): Archive prior completed `STATE.md` (`2b82879`).

#### COMPLETED STEPS

- **4A** (`c6460c7268485dd5b857dd1bc38d02c1894d3d61`): Completed Chromium WebGL2/WebGPU visual inspection and two polish rounds (`459f340` + `c6460c7`): seam-concentrated blackbody `hGlow` + `userData.heatK` + `hOxide` (no white wash or pastel pink on blue hulls), inner-weighted `petalMaterial`, sleek curved flaps, removed duplicate rival `vertexColors: true`, two-tier `Particles.engineSmoke`, crystal-clear unscaled-meniscus optical raindrops with tunnel persistence (`6.19 %` diff / `maxD 179` after 6 s), `gRay.toVar()` god-ray fix, `BOOST AUSGEFALLEN!` banner (no minimap overlap), and triplanar `stationMaterial` on Oovo IV Blocks 07/12. Verified on `c6460c7` (`tsc`, `lens:` 7/7, `heat:` 2/2, WebGPU Aquilaris storm+SSR & Oovo IV `chase_1390_0_110` 0 errors/warnings, 6 re-shot WebGL2 views) plus unchanged-file checks on `459f340` (25/25 pod audit, `statsAll()` 0 mismatches, 50/50 focused unit checks, WebGPU Lava Ultra 0 errors/warnings, Boonta/Oovo/pods/`dist` visual checks).
- **3A** (`ad3488e66fdaaba9aa4fcb58d2e255ac5b56929b`): Continuous spline-drifting zero-G tunnel asteroids (`-14..-17 m/s` + `±6.5 m` surge, 36 m portal fade, synced collision & closing-speed AI ETA, intro/countdown motion, precomputed tube bounds, `aoNode`, 1-draw `zgDebris` asteroidlets), deeper multi-scale `bedHeight` (`[-0.245, +0.155] m`) + `gritTile` (6600) + cave-floor scatter, 4-silhouette PBR-textured `roadChips` (`rockTex` map+normal, baked base AO, 150–195 m reach, shadows only on `kind 3`), and denser `shoulderScree`. `tsc` clean; 36/36 focused unit checks passed; `sim` `oovo` & `executioner` passed (0 deaths, 0 NaN).
- **2C** (`0b052cd45b1c6e6745d70e4809cd6210f1473c26`): Large detachable curved cowling panels (`cowl50±`, `cowl20±`, enlarged `vent±`, classic-engine side armor plates) over exposed substructure, `Wreckage` upgrade (`MAX_WRECKAGE = 128`, `0.62·vel`, large-panel shadows), severe-damage boost failure (`28 %`/`38 %`/`45 %` hysteresis, HUD/dash/SFX), and progressive `Particles.engineSmoke` from `78 %` HP. `tsc` clean; 25/25 pods passed audit; 60/60 focused unit checks passed.
- **2B** (`ef0e3d056151ae6ef82e3a1811aa5f951f66e196`): Curved engine-hugging steering/airbrake flaps (concentric 12 mm double-brake leaves), 3D-thickened interleaved `irisPetals` + `flameHolder`, hinge brackets & rear-quarter hardware, 6 GPU-animated moving-part kinds (`mechMaterial`), `FlapServos.dynamicAngle`, and 6-DOF `BankChoreo` with pinned `uMotorL`/`uMotorR` cables/binders & 2-axis thrust vectoring. `tsc` clean; 25/25 pods passed audit; 56/56 focused unit checks passed.
- **2A** (`d7e86342598e2a05c7b49c9739647204d1af18df`): Overhauled all pod textures and PBR materials (incl. hull parallax, 8 secondary PBR sets, 512 px `spinnerMap`, tempered `petalMaterial`). `tsc` clean; 10/10 focused unit checks passed.
- **1B** (`1072a83e48a2fd67105e27dad17000cbe55a075b`): Upgraded `visorTile`, `stepLensWet` tunnel persistence, `HEAT_HAZE_AMP = 0.00125`, 6-pair AO, single-eval bloom input, lossless early-outs, optical raindrops, filmic grading. `tsc` clean; 14/14 focused unit checks passed.
- **1A** (`16337198188e65f328aea1cf6fb16d631269cbe3`): Bespoke linear `HalfFloatType` HDRIs for all 9 worlds + showroom, deeper POM + soft self-shadowing, cave triplanar parallax, cavity `aoNode`, specular AA, lossless perf wins. `tsc` clean; 16/16 focused unit checks passed.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-21 17:19 | 4B | `THIS` | `npm run build`, `npm run build:web`, `npm run harness:build`, full `npm run check`, `palarm.mjs` + boost-fault SFX probe, WebGPU `check:gpu` (Lava Ultra), Chromium menu/Hangar (25/25 WebPs + live 3D + `build/` HTTP 200) | PENDING | Queued after verified push of `4B`. |
| 2026-12-21 16:38 | 4A | `c6460c7268485dd5b857dd1bc38d02c1894d3d61` | `tsc`, `ONLY=lens:` & `ONLY=heat:`, `harness:build`, WebGPU `check:gpu` (Aquilaris storm+SSR `aurora`, Oovo IV `VIEW=chase_1390_0_110` `varden`), WebGL2 re-shoot (Aquilaris rain open/tunnel + `aurora_hot2`/`varden_hot2`/`gpt01_hot2`) | PASS | `tsc` ok; `lens:` 7/7, `heat:` 2/2; both WebGPU checks passed (0 errors/warnings); WebGL2 Aquilaris 0 warns/errs (`wet` `1.0 -> 0.81` at 2.5 s -> `0.544` at 6.0 s, `birth` frozen `1.292`, `tunnel_6s_vs_dry` `6.19 %` / `maxD 179`), zero grey discs; `aurora_hot2`/`varden_hot2` ember-orange over dark thermal oxide, 0 errors. |
| 2026-12-21 16:26 | 4A | `459f3402ff06d16cae93e917c8a421f34e4bb0f3` | `tsc`, `check:pods`, 10 focused `check:unit` suites, `harness:build`, `build`, `build:web`, WebGPU `check:gpu` (Oovo IV, Aquilaris storm+SSR, Lava Ultra), `statsAll()`, 24 WebGL2 screenshots (pods, Boonta, Aquilaris, Oovo IV, `dist`) | FAIL | `tsc` ok; 25/25 pods ok; 50/50 focused unit checks ok; `dist` 27 371 173 B, `build/` 92 files (21 177 979 B); all 3 WebGPU checks passed (0 errors/warnings); `statsAll()` 25/25 (0 mismatches); pods/flaps/rivals/damage, Boonta POM/rubble/smoke/god-rays, Oovo IV Block 07 `stationPlating` & zero-G (`11` rocks, `88` `zgDebris`), and `dist` `BOOST AUSGEFALLEN!` banner + `BOOST DEFEKT` + recovery (`44 %` out / `46 %` ok, `flashAfterNegDt: 0`) all passed with 0 errors. Visual review caught 2 remaining defects: fading/fine/centre/tunnel raindrops rendered as flat grey discs (`meniscus` sampled scaled `dropM`), and `aurora_hot` blue aft hull shifted pastel salmon-pink under `hGlow`. |
| 2026-12-21 15:08 | 4A | `c05329c6419e8adf780dac5ae3f2622280435dcb` | Initial Chromium WebGPU (Lava Ultra, Oovo IV, Aquilaris storm+SSR), `pods.html` `statsAll()` + 12 renders, `palarm.mjs` + boost SFX, Boonta/Oovo/Aquilaris/Lava/dist visual inspection | FAIL | All 3 WebGPU checks, `statsAll()` (25/25), `palarm.mjs`, boost SFX, zero-G drift (50–66 m / 4 s + 88 `zgDebris`), and `BOOST DEFEKT` HUD gauge/recovery (`flash: 0`) passed with 0 errors; visual review flagged 6 defects (overbright white heat glow on hulls/flaps/petals, plaid flap ribs, squared rival `vertexColors`, faint `engineSmoke` at 117 m/s, milky-grey raindrop fill + unexplained dry `rain_open_slow`, wide banner overlapping minimap, flat `detention` walls). |
| 2026-12-21 13:38 | 3A | `ad3488e66fdaaba9aa4fcb58d2e255ac5b56929b` | `npx tsc --noEmit -p .`, focused `check:unit` (6 suites), `sim.ts` (`oovo`, `executioner`) | PASS | `tsc` ok; 36/36 unit checks passed (`zerog:` 10, `road bed:` 5, `surface cache:` 2, `suspension:` 2, `tracks:` 7, `alts:` 10); `sim` `oovo` (0 deaths, 0 NaN, 0.00 m wallPen, 0.68 m minClear, 135 m/s) & `executioner` (0 deaths, 0 NaN, 0.00 m, 0.68 m, 130 m/s) passed. |
| 2026-12-21 13:30 | 2C | `0b052cd45b1c6e6745d70e4809cd6210f1473c26` | `npx tsc --noEmit -p .`, `ONLY=Schadensmodell:` & `ONLY=heat:` (plus 25-pod audit & 10 suites on identical `src/` at `5d68408`) | PASS | `tsc` ok; `Schadensmodell:` 6/6, `heat:` 2/2 passed (total 60/60 across 12 suites; 25/25 pods ok). |
| 2026-12-21 13:27 | 2C | `5d6840800a992892fa2345cf48a6408dd99c1a86` | `npx tsc --noEmit -p .`, `npm run check:pods --silent`, focused `check:unit` (12 suites) | FAIL | `tsc` ok; 25/25 pods passed; 58/60 unit checks passed. Two test-only failures (`trackOf` before `TRACK_MEMO`; `heat:` `.find()` picked `cowl50-` instead of Aurora's layout wing plate). |
| 2026-12-21 13:18 | 2B | `ef0e3d056151ae6ef82e3a1811aa5f951f66e196` | `npx tsc --noEmit -p .`, `npm run check:pods --silent`, focused `check:unit` (13 suites) | PASS | `tsc` ok; 25/25 pods passed (`hull 0.00/0.03`, `pods-shapes.json` unchanged, `gasvaro` kit rival 39 304 ≤ 39 328); 56/56 unit checks passed. |
| 2026-12-21 10:48 | 2A | `d7e86342598e2a05c7b49c9739647204d1af18df` | `npx tsc --noEmit -p .`, focused `check:unit` (`pod textures:`, `rotors:`, `spinner`, `kit paint:`, `Treffermarken:`) | PASS | `tsc` clean; 10/10 passed. |
| 2026-12-21 10:43 | 1B | `1072a83e48a2fd67105e27dad17000cbe55a075b` | `npx tsc --noEmit -p .`, focused `check:unit` (`lens:`, `methane:`, `ice reflections:`, `afterburner:`) | PASS | `tsc` clean; 14/14 passed. |
| 2026-12-21 10:39 | 1A | `16337198188e65f328aea1cf6fb16d631269cbe3` | `npx tsc --noEmit -p .`, focused `check:unit` (`hdri:`, `terrain:`, `night materials:`, `lava:`, `resolution:`, `surface cache:`, `ice reflections:`) | PASS | `tsc` clean; 16/16 passed. |
| 2026-12-21 10:35 | base | `2b828797eacf8b85dfcfee5035856ae5334efa4f` | `git status -sb`, `git diff --stat`, `git ls-remote` | PASS | Clean workspace matching `origin/01a27797-6ac0-7995-9948-72b93020951f_gemini` (`2b82879`); `origin/arena` at `6ce5508b470debe992e94c7e947ed4678d27004b`. |

## PROBLEMS/LIMITS

- Sandbox reset removed `.git` and `/var/tmp/t`; `.git` was cleanly restored from `origin/01a27797-6ac0-7995-9948-72b93020951f_gemini` (59 MB; `src` 21 MB; `build` 21 MB; stay under 128 MB saved workspace limit).
- Sandbox has 2 CPUs, 1.9 GiB RAM, software GL only, and no speakers; real-GPU FPS and subjective audio checks remain user-device checks.

## COMMITS

- **`THIS`:** 4B: refresh all 25 transparent 1496x1056 WebP showroom portraits for upgraded pods and HDRI.
- **`9166ddc53332f22318c8a4eaac26d1ae583b90b4`:** 4A receipt: verify crystal-clear raindrops, thermal-oxide heat glow and WebGPU checks (`c6460c7`).
- **`c6460c7268485dd5b857dd1bc38d02c1894d3d61`:** 4A fix: compute raindrop meniscus from unscaled coverage and darken hot hull paint toward thermal oxide.
- **`459f3402ff06d16cae93e917c8a421f34e4bb0f3`:** 4A: polish heat glow, curved flaps, rival vertexColors, engine smoke, optical raindrops, god rays, HUD banner and Oovo IV station plating.
- **`c05329c6419e8adf780dac5ae3f2622280435dcb`:** 3A receipt: verify drifting zero-G asteroids, deeper road relief and 4-silhouette PBR rubble (`ad3488e`).
- **`ad3488e66fdaaba9aa4fcb58d2e255ac5b56929b`:** 3A: drift zero-G tunnel asteroids along the full spline (+ ambient asteroidlets) and add rougher road relief & 4-silhouette PBR scree/rubble.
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
