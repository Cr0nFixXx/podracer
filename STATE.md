# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `arena` at `6ce5508b470debe992e94c7e947ed4678d27004b`

**Session Branch:** `01a27797-6ac0-7995-9948-72b93020951f_gemini`

**Last Successful Commit:** `930e5ab4c3b58e920e12f86fc6d19be24f59f8cb`

**Remote:** `origin`

**Pull Request:** Not opened. Commit and push to the session branch are authorized; opening a PR or merging into `arena` is not requested and will not be done automatically.

## TASK DESCRIPTION

**Session Number:** 2

**Goal:** Fix both reported bugs and deliver all three requested improvements on top of `1fbb4bbefd5a9874d078042d3b57af559909f846`: (1) replace floating white headlight spheres with real 3D headlights tailored to every one of the 25 pods (plus flush nav markers and 6-DOF-pinned optics/beams); (2) fix the brief bright daytime flicker when exiting tunnels or flying under arches and add atmospheric fog inside tunnels/caves; (3) optimize Ultra performance further without visual loss, especially with many opponents simultaneously; (4) implement conservative horizon culling and tunnel-portal occlusion culling; (5) add a rear view (hold-to-look-back key/gamepad binding + selectable camera mode).

**Scope and exclusions:** Continue on `01a27797-6ac0-7995-9948-72b93020951f_gemini` (prior completed state archived in `docs/verlauf/2026-12-21-grafik-pods-strecken-state.md`). Keep all 25 racer IDs, physics shapes, saved profiles, and 17 tracks intact. Keep spec don'ts: no film grain, no excessive bloom/overexposure, no number plates, no floating white canopy beacon, no hand-edits to `package.json` or `vite.config.ts`, no force push, no direct push to `arena`, never store credentials in the repo, keep volcanic terrain ≤ 16 sampled textures, and stay under the 128 MB saved workspace limit.

**Acceptance criteria:** (1) All 25 pods have bespoke, permanent-skin-seated, intake-clear, forward-unobstructed 3D headlight housings (5 archetypes, 0 extra pod draws, `seg < 20`/far fallback housing), `FrontSide` multi-optic lenses, subtle forward-only glare, flush port/starboard nav markers, and aperture-matched 6-DOF beams (active at night/dusk and inside tunnels, including daytime tunnels). (2) Tunnel exits and arch fly-unders have no bright `sunShafts` spike/drop, chase camera stays clamped inside the vault while trailing a pod out of a tunnel, and tunnels/caves show smooth, theme-tinted, portal-continuous interior fog. (3) Conservative 2.5D terrain + canyon-wall horizon culling and opaque tunnel/cave portal occlusion culling (shadow-safe, WebGPU + WebGL2, toggleable for A/B pixel-diff proof) measurably reduce draw calls/triangles with zero visual popping. (4) Ultra & 10-opponent CPU/GPU cost reduced without visual loss (3-tier Ultra rival LOD, frustum/occlusion- & distance-gated rival skinning/cables/shadows/particles, SoA `CrushCage`, `LOCAL_SHADOW_LAYER` for `RaceLights`, `decorCells` `lodBias` fix, SSR `metalnessNode` distance/roughness gate, adaptive POM steps, `caveMaterial`/`sandDeck`/`waterDeck`/`particles` early-outs, deduplicated `sharedPodMaterials`). (5) Rear view works via rebindable hold action (`V`/`B`, gamepad `R3`, solo & splitscreen, 14 actions still fit 720p in 4 rows) and appended `CAMERA_NAMES` entry (`Rückansicht`, index 6) with tunnel/ground clamp, shadow flip, and HUD badge. (6) `npm run check`, `npm run build`, `npm run build:web`, WebGPU `check:gpu` (Oovo IV, Lava Ultra, Aquilaris), and Chromium visual/A-B checks pass.

**Required checks:** Per-step focused checks (`npx tsc --noEmit -p .`, targeted `ONLY=` `check:unit`, `check:pods` on pod steps) after verified push; Chromium visual inspection (25-pod headlights, tunnel exit/arch luma sweep + tunnel fog, culling A/B pixel-diff & draw/tri metrics, rear view, 720p controls/Hangar UI) and WebGPU `check:gpu`; final full `npm run check`, `npm run build`, and `npm run build:web`. No real-GPU FPS or speaker listening test in this sandbox.

## TODO PROGRESS LIST

1. [x] *Part 1: Bugs – Scheinwerfer, Tunnel-/Bogen-Flackern & Tunnelnebel*
   - [x] *1A: Echte, je Pod angepasste 3D-Scheinwerfer, Optiken & bündige Positionslichter (alle 25 Racer)*
   - [x] *1B: Tunnel-/Bogen-Flackern beheben (sunShafts, Flare, Kamera-Vault-Clamp) und Tunnelnebel ergänzen*
2. [x] *Part 2: Culling & Ultra-Performance*
   - [x] *2A: Konservatives Horizon-Culling & Tunnel-Portal-Occlusion-Culling implementieren*
   - [x] *2B: Ultra- & Mehr-Gegner-Performance ohne visuelle Verluste optimieren*
3. [x] *Part 3: Rückansicht*
   - [x] *3A: Rückansicht als Halten-Aktion (V/B, R3) und Kameramodus inkl. HUD-Anzeige ergänzen*
4. [ ] *Part 4: Sichtprüfung, Release-Checks & Dokumentation*
   - [ ] *4A: Chromium-Sichtprüfung, Flacker-/Culling-A/B-Messung, WebGPU-Checks & Feinschliff*
   - [ ] *4B: Volle Release-Checks, beide Builds und Abschlussdokumentation*

## DETAILS

### CURRENT PART/STEP

**Step:** 3A

**Status:** `VERIFIED`

Part 3 is complete and verified on `930e5ab4c3b58e920e12f86fc6d19be24f59f8cb` (`tsc` clean; 34/34 focused unit checks passed: `rear view:` 1/1, `reset:` 4/4, `profile:` 13/13, `split:` 8/8, `padnav:` 8/8).

### NEXT STEP

Start step 4A: build `dist/`, `build/`, and `tools/harness/out/`, install Puppeteer in `/var/tmp/t`, and run (1) WebGPU `check:gpu` on Oovo IV, Lava Ultra, and Aquilaris storm+SSR, (2) `pods.html` `statsAll()` + `sharedPodMaterials` identity + 25-pod 3D headlight & lit-optic visual contact sheet, (3) Boonta day `vol=3` tunnel-exit & arch fly-under luminance sweep + tunnel-fog shots + culling A/B pixel-diff & draw/tri metrics (plus 10-opponent Ultra LOD/shadow metrics), (4) curved-cave portal-culling A/B (Oovo IV / Prism), and (5) `dist/index.html` `pui.mjs` (14-action Steuerung 720p, Hangar, setup camera list) + live-race rear-view (`V` hold & mode 6, `RÜCKANSICHT` badge, night headlights + beams). Fix any defects found in a `4A` commit.

### LAST CHANGES

#### FILES

- **`src/game/keymap.ts`**, **`src/game/settings.ts`**, **`src/game/playerView.ts`**, **`src/game/Game.ts`**, **`src/ui/Hud.tsx`**, **`src/ui/RaceView.tsx`**, **`tools/ci/unit.ts`** (3A): Add `lookBack` hold action (`V`/`B`, `R3`), `CAMERA_NAMES[6] = 'Rückansicht'` (`REAR_CAM`, `rearCamDistance`), rear-view camera with ground/vault/canyon clamp, shadow flip + `invalidateFar()`, instant HUD/tunnel-fog/rain-vel refresh, `data-hud-rear` badge, loading tip, and `rear view:` unit check.
- **`src/game/podAssembly.ts`**, **`src/game/podModel.ts`**, **`src/game/Game.ts`** (2B): Add `rivalLodTier`, 3-tier Ultra rival LOD (`body.children[2]`), frustum/distance-gated rival `pilotMotion`/`softSkin`/dirty-checked `moveCables`/shadows/particles, `LOCAL_SHADOW_LAYER` on hero & near-rival casters, cached glow colours, and idle `updateShields` skip.
- **`src/game/softBody.ts`**, **`src/game/softSkin.ts`**, **`src/game/pilotMotion.ts`** (2B): SoA `CrushCage` with `isAwake` early-out, precomputed masked bilinear `softSkin`, and inlined `Float32Array` `pilotMotion` skinning.
- **`src/game/raceLights.ts`**, **`src/game/wreckage.ts`**, **`src/game/setPieces.ts`**, **`src/game/world.ts`**, **`src/game/roadChips.ts`**, **`src/game/podMaterials.ts`** (2B): Restrict `RaceLights` shadow cameras to `LOCAL_SHADOW_LAYER`, fix `decorCells` `lodBias` (`lodD * lodB + secPad`) + add `shMax` (`110`/`120 m`) for small scree, and deduplicate `sharedPodMaterials` across `texSize`.
- **`src/game/post.ts`**, **`src/game/materials.ts`**, **`src/game/groundSampling.ts`**, **`src/game/sandDeck.ts`**, **`src/game/waterDeck.ts`**, **`src/game/particles.ts`**, **`tools/ci/unit.ts`** (2B): SSR `metalnessNode` gate, distance-adaptive POM + shadow early-out, WGSL-safe hoisted-gradient `caveMaterial`/`groundSampling`/`particles` early-outs, `sandDeck`/`waterDeck` `.level(0)` early-outs, and `perf:` unit check.
- **`src/game/culling.ts`** (2A): New pure, Node-testable `MinHeightGrid`, `buildWallChains`, `buildTunnelZones`, `WorldCuller`, `setMeshOccluded`, `SUN_SHADOW_LAYER = 21`, `LOCAL_SHADOW_LAYER = 22`.
- **`src/game/terrain.ts`**, **`src/game/trackMesh.ts`**, **`src/game/groundCover.ts`**, **`src/game/world.ts`** (2A): Stamp exact `17×17` terrain leaves into `MinHeightGrid`, expose `StaticBatcher.created` and `cover.meshes`, split `addArches` into per-arch meshes, set `matrixAutoUpdate = false` on static instanced/arch/skyline meshes, and expose `world.culler`.
- **`src/game/sunShadow.ts`**, **`src/game/podModel.ts`**, **`src/game/Game.ts`**, **`tools/ci/unit.ts`** (2A): Enable `SUN_SHADOW_LAYER` on single-map & CSM shadow cameras + `invalidateFar()`, add cached `PodVisual.setOccluded`, run `applyCulling(view)` in `renderView` (incl. rival pods), and add 4 `culling:` unit checks.
- **`src/game/sunShafts.ts`**, **`src/game/atmosphere.ts`**, **`src/game/post.ts`**, **`src/game/sunShadow.ts`**, **`src/game/playerView.ts`**, **`src/game/Game.ts`**, **`tools/ci/unit.ts`** (1B): Flicker-free mipmap-less sun shafts, portal-continuous per-world tunnel/cave fog, softer lens-flare occlusion ring, trailing chase-camera tunnel-vault clamp, CSM `onFov` far-cascade refresh, and `tunnel fog:` unit check.
- **`src/game/podLights.ts`** (1A): New material-free per-pod headlight & flush nav-marker specs for all 25 racers and 5 machined 3D housing builders (`projector`, `twin`, `caged`, `bar`, `slit`).
- **`src/game/lights.ts`** (1A): Add `makeHeadlightRig` (`FrontSide` multi-optic lenses, directional halo, low-LOD fallback housing, flush capsule nav markers) and upgrade `makeBeams` (per-pod tint, bezel fade-in, near-camera fade, `forceSinglePass`); keep `runningLights` (4 entries).
- **`src/game/podAssembly.ts`**, **`src/game/podModel.ts`** (1A): Merge 3D headlight housings & nav bezels into existing bank buckets (`seg >= 20`, 0 extra draws), record exact `upperSplit` for `floatingStack`, expose `lights`, `bindLights`, `lightWorld`, and `hasLightHousing`.
- **`src/game/Game.ts`** (1A): Replace `navLights` sphere `InstancedMesh` with `lightRig` + upgraded `beams` (active at dusk/night and inside tunnels, warmed up, disposed cleanly), anchor `headLamp` at midpoint of player's headlight sockets.
- **`tools/ci/pods-baseline.json`**, **`tools/ci/unit.ts`** (1A): Re-measure pod triangle baselines (0 extra meshes, `podHulls.json` & `pods-shapes.json` unchanged); add 2 `headlights:` unit checks.
- **`docs/verlauf/2026-12-21-grafik-pods-strecken-state.md`** (1A): Archive prior completed `STATE.md` (`1fbb4bb`).

#### COMPLETED STEPS

- **3A** (`930e5ab4c3b58e920e12f86fc6d19be24f59f8cb`): Added `lookBack` hold action (`V`/`B`, gamepad `R3`, 14 actions in 4 rows, collision-free migration), `CAMERA_NAMES[6] = 'Rückansicht'` (`REAR_CAM`, `rearCamDistance`), rear-view camera with ground/vault/canyon-wall clamp, shadow-box flip + `invalidateFar()`, instant `tunInit`/`camSet`/HUD refresh, cockpit/audio/splitscreen/pause handling, `data-hud-rear` badge, and loading tip. Verified: `tsc` clean, 34/34 focused unit checks passed.
- **2B** (`08241c314d11e925f68d96b77b853bc414f32a34`): Added 3-tier Ultra rival LOD (`rivalLodTier`, `body.children[2]`), frustum/occlusion/distance-gated rival `pilotMotion`/`softSkin`/dirty-checked `moveCables`/shadows/particles, SoA `CrushCage`, unrolled `softSkin`, inlined `pilotMotion`, `LOCAL_SHADOW_LAYER = 22` on `RaceLights`, `decorCells` `lodBias` fix + `shMax`, SSR `metalnessNode` gate, distance-adaptive POM + shadow early-out, `caveMaterial`/`groundSampling`/`sandDeck`/`waterDeck`/`particles` early-outs, deduplicated `sharedPodMaterials`, cached glow colours, and idle `updateShields` skip. Verified: `tsc` clean, 25/25 pods passed audit, 58/58 focused unit checks passed.
- **2A** (`3db310719702a82d831813fe60c66657649b9917`): Added pure, Node-testable `src/game/culling.ts` (`MinHeightGrid` from exact quadtree leaves + track carving, canyon-wall polylines, lazy 192×16 polar horizon buffer with exact 2D wedge-distance refinement, Luebke-Georges opaque tunnel/cave portal culling skipping `tun === 2`, `SUN_SHADOW_LAYER = 21`, `LOCAL_SHADOW_LAYER = 22`), split `addArches` into per-arch meshes, wired `sunShadow.ts` (layer 21 + `invalidateFar()`), `podModel.ts` (`setOccluded`), and `Game.ts` (`applyCulling` per view incl. rivals). Verified: `tsc` clean, 15/15 focused unit checks passed.
- **1B** (`36527448337d023fa7c619e2dbe018ffc9a1aae2`): Replaced `sunShafts.ts` screen-mean mipmap gate with smooth camera-depth `mouthU` + per-ray `beam`/`shade` (no mipmaps, 24/18 steps, `c.z` bounds, early-outs), added portal-continuous per-world tunnel/cave fog (`atmosphere.ts`, 0 extra textures), softened `flare` ring, fixed trailing chase-camera tunnel-vault clamp, and refreshed CSM `lights[1]` in `onFov()`. Verified: `tsc` clean, 14/14 focused unit checks passed.
- **1A** (`7472600c967465c8646c053d7ab3acb9557fd0a9`): Added bespoke 3D headlights & flush nav markers for all 25 pods (`podLights.ts`, `lights.ts`, `podAssembly.ts`, `podModel.ts`, `Game.ts`, `pods-baseline.json`, `unit.ts`), fixing `helion` nav `azDeg` 44 → 40 after `65de70e`. Verified: `tsc` ok, `POD=helion` audit ok (all 25/25 ok on `65de70e`, 0 extra draws, `podHulls.json` & `pods-shapes.json` unchanged), `headlights:` 2/2 (plus `night lights:` 1/1, `Quadra Lumber` 2/2, `Bruchteile:` 12/12, `cockpit sight:` 2/2, `kit:` 6/6 on `65de70e`).

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-22 02:47 | 3A | `930e5ab4c3b58e920e12f86fc6d19be24f59f8cb` | `npx tsc --noEmit -p .`, `ONLY=` `rear view:` / `reset:` / `profile:` / `split:` / `padnav:` | PASS | `tsc` clean; `rear view:` 1/1, `reset:` 4/4, `profile:` 13/13, `split:` 8/8, `padnav:` 8/8 passed (34/34). |
| 2026-12-22 02:42 | 2B | `08241c314d11e925f68d96b77b853bc414f32a34` | `npx tsc --noEmit -p .`, `npm run check:pods --silent`, focused `check:unit` (11 suites incl. `night lights:`) | PASS | `tsc` clean; 25/25 pods passed audit (`hull 0.00/0.03`); 58/58 unit checks passed (`perf:` 1, `structure:` 7, `culling:` 4, `control cables:` 1, `headlights:` 2, `Bruchteile:` 12, `water:` 18, `ice reflections:` 1, `Quadra Lumber` 2, `pilot` 9, `night lights:` 1). |
| 2026-12-22 02:33 | 2A | `3db310719702a82d831813fe60c66657649b9917` | `npx tsc --noEmit -p .`, `ONLY=` `culling:` / `shadow:` / `terrain:` / `tunnel fog:` / `overheads` | PASS | `tsc` clean; `culling:` 4/4, `shadow:` 4/4, `terrain:` 5/5, `tunnel fog:` 1/1, `overheads` 1/1 passed (15/15). |
| 2026-12-21 18:14 | 1B | `36527448337d023fa7c619e2dbe018ffc9a1aae2` | `npx tsc --noEmit -p .`, `ONLY=` `tunnel fog:` / `volumetrics:` / `shadow:` / `lens:` / `night:` | PASS | `tsc` clean; `tunnel fog:` 1/1, `volumetrics:` 1/1, `shadow:` 4/4, `lens:` 7/7, `night:` 1/1 passed (14/14). |
| 2026-12-21 18:08 | 1A | `7472600c967465c8646c053d7ab3acb9557fd0a9` | `npx tsc --noEmit -p .`, `POD=helion npm run check:pods --silent`, `ONLY=headlights:` | PASS | `tsc` clean; `helion` passed audit (`47/103 762` Ultra, `hull 0.00/0.03`; 24 other pods unchanged since `65de70e`); `headlights:` 2/2 passed (all 25 pods seated, intake-clear, unobstructed, symmetric; `bomquad` lower-bank morph 0). |
| 2026-12-21 18:06 | 1A | `65de70eca95e28264ad9b1d39b226240bbcecb11` | `npx tsc --noEmit -p .`, `npm run check:pods --silent`, `ONLY=` `headlights:` / `night lights:` / `Quadra Lumber` / `Bruchteile:` / `cockpit sight:` / `kit:` | FAIL | `tsc` ok; 25/25 pods passed audit (`podHulls.json` & `pods-shapes.json` unchanged, 0 extra meshes); `night lights:` 1/1, `Quadra Lumber` 2/2, `Bruchteile:` 12/12, `cockpit sight:` 2/2, `kit:` 6/6 passed; `headlights:` 1/2 (`helion` nav marker at `azDeg: 44` missed the edge of the permanent Venturi arch; all 25 headlights & 24/25 nav markers passed). |
| 2026-12-21 17:50 | base | `1fbb4bbefd5a9874d078042d3b57af559909f846` | `checkpoint.py verify`, `git diff --stat`, baseline `diag_flicker.mjs` & `diag_base.mjs` (Boonta day `vol=3&csm`) | PASS | Clean match to `origin/01a27797-6ac0-7995-9948-72b93020951f_gemini`; reproduced tunnel-0 exit `sunShafts` spike (`off=-15` `dMid=+21.5`, `off=-8` `mid 159.1` vs `139.2` `dMid=+19.9` `sceneR=0.248` -> `off=-4` `mid 139.1` `dMid=+0.3` `sceneR=0.639` in 8 m / 66 ms), `fogAt100m=0.0099`, and `calls=710 tris=3 809 116` (`visMeshes=951`, `shMeshes=206`). |

## PROBLEMS/LIMITS

- Sandbox reset removed `.git` and `/var/tmp/t`; `.git` restored cleanly from `origin/01a27797-6ac0-7995-9948-72b93020951f_gemini` (workspace `111 MB` incl. `build/`, `90 MB` excl. `build/`; keep under 128 MB).
- Sandbox has 2 CPUs, 1.9 GiB RAM, software GL only, and no speakers; real-GPU FPS remains a user-device check.
- `gasvaro` `rivalQ2` kit sits at `39 304 / 39 328` (`budgetRef`); therefore merged 3D headlight housings apply to `seg >= 20` (all hero tiers + Ultra `rivalQ3`), while `seg < 20` / `far` rivals receive the 1-draw instanced fallback housing in `makeHeadlightRig`.

## COMMITS

- **`THIS`:** 3A receipt: verify rear view bindings, camera mode 6 and nose clearance (`930e5ab`).
- **`930e5ab4c3b58e920e12f86fc6d19be24f59f8cb`:** 3A: add rear view hold action (V/B, R3), camera mode 6, clamps, shadow flip and HUD badge.
- **`b5df86726d340b4c72094dbca1e3d58f9c69d272`:** 2B receipt: verify Ultra and multi-opponent performance optimizations (`08241c3`).
- **`08241c314d11e925f68d96b77b853bc414f32a34`:** 2B: optimize Ultra and multi-opponent CPU/GPU performance without visual loss.
- **`d4d6fe017671d3aa3fc0a81a423aa74f5a7315b2`:** 2A receipt: verify conservative horizon and tunnel-portal occlusion culling (`3db3107`).
- **`3db310719702a82d831813fe60c66657649b9917`:** 2A: add conservative 2.5D horizon culling and opaque tunnel-portal occlusion culling.
- **`b99a5196558363b9818bce869b9858927e0ee32b`:** 1B receipt: verify flicker-free sun shafts and portal-continuous tunnel fog (`3652744`).
- **`36527448337d023fa7c619e2dbe018ffc9a1aae2`:** 1B: fix tunnel-exit/arch sun-shaft flicker, add portal-continuous tunnel fog and fix camera vault clamp.
- **`f8603cb07649f505070172ec071dd13f6c5a3d05`:** 1A receipt: verify bespoke 3D headlights and flush nav markers for all 25 pods (`7472600`).
- **`7472600c967465c8646c053d7ab3acb9557fd0a9`:** 1A fix: seat Helion S-8 flush nav marker at azDeg 40 on the permanent Venturi arch.
- **`65de70eca95e28264ad9b1d39b226240bbcecb11`:** 1A: add bespoke 3D headlights, multi-optic lenses and flush nav markers for all 25 pods.
