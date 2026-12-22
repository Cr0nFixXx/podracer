# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `arena` at `6ce5508b470debe992e94c7e947ed4678d27004b`

**Session Branch:** `01a27797-6ac0-7995-9948-72b93020951f_gemini`

**Last Successful Commit:** `1fbb4bbefd5a9874d078042d3b57af559909f846`

**Remote:** `origin`

**Pull Request:** Not opened. Commit and push to the session branch are authorized; opening a PR or merging into `arena` is not requested and will not be done automatically.

## TASK DESCRIPTION

**Session Number:** 1

**Goal:** Fix both reported bugs and deliver all three requested improvements on top of `1fbb4bbefd5a9874d078042d3b57af559909f846`: (1) replace floating white headlight spheres with real 3D headlights tailored to every one of the 25 pods (plus flush nav markers and 6-DOF-pinned optics/beams); (2) fix the brief bright daytime flicker when exiting tunnels or flying under arches and add atmospheric fog inside tunnels/caves; (3) optimize Ultra performance further without visual loss, especially with many opponents simultaneously; (4) implement conservative horizon culling and tunnel-portal occlusion culling; (5) add a rear view (hold-to-look-back key/gamepad binding + selectable camera mode).

**Scope and exclusions:** Continue on `01a27797-6ac0-7995-9948-72b93020951f_gemini` (prior completed state archived in `docs/verlauf/2026-12-21-grafik-pods-strecken-state.md`). Keep all 25 racer IDs, physics shapes, saved profiles, and 17 tracks intact. Keep spec don'ts: no film grain, no excessive bloom/overexposure, no number plates, no floating white canopy beacon, no hand-edits to `package.json` or `vite.config.ts`, no force push, no direct push to `arena`, never store credentials in the repo, keep volcanic terrain ≤ 16 sampled textures, and stay under the 128 MB saved workspace limit.

**Acceptance criteria:** (1) All 25 pods have bespoke, permanent-skin-seated, intake-clear, forward-unobstructed 3D headlight housings (5 archetypes, 0 extra pod draws, `seg < 20`/far fallback housing), `FrontSide` multi-optic lenses, subtle forward-only glare, flush port/starboard nav markers, and aperture-matched 6-DOF beams (active at night/dusk and inside tunnels, including daytime tunnels). (2) Tunnel exits and arch fly-unders have no bright `sunShafts` spike/drop, chase camera stays clamped inside the vault while trailing a pod out of a tunnel, and tunnels/caves show smooth, theme-tinted, portal-continuous interior fog. (3) Conservative 2.5D terrain + canyon-wall horizon culling and opaque tunnel/cave portal occlusion culling (shadow-safe, WebGPU + WebGL2, toggleable for A/B pixel-diff proof) measurably reduce draw calls/triangles with zero visual popping. (4) Ultra & 10-opponent CPU/GPU cost reduced without visual loss (3-tier Ultra rival LOD, frustum/occlusion- & distance-gated rival skinning/cables/shadows/particles, SoA `CrushCage`, `LOCAL_SHADOW_LAYER` for `RaceLights`, `decorCells` `lodBias` fix, SSR `metalnessNode` distance/roughness gate, adaptive POM steps, `caveMaterial`/`sandDeck`/`waterDeck`/`particles` early-outs, deduplicated `sharedPodMaterials`). (5) Rear view works via rebindable hold action (`V`/`B`, gamepad `R3`, solo & splitscreen, 14 actions still fit 720p in 4 rows) and appended `CAMERA_NAMES` entry (`Rückansicht`, index 6) with tunnel/ground clamp, shadow flip, and HUD badge. (6) `npm run check`, `npm run build`, `npm run build:web`, WebGPU `check:gpu` (Oovo IV, Lava Ultra, Aquilaris), and Chromium visual/A-B checks pass.

**Required checks:** Per-step focused checks (`npx tsc --noEmit -p .`, targeted `ONLY=` `check:unit`, `check:pods` on pod steps) after verified push; Chromium visual inspection (25-pod headlights, tunnel exit/arch luma sweep + tunnel fog, culling A/B pixel-diff & draw/tri metrics, rear view, 720p controls/Hangar UI) and WebGPU `check:gpu`; final full `npm run check`, `npm run build`, and `npm run build:web`. No real-GPU FPS or speaker listening test in this sandbox.

## TODO PROGRESS LIST

1. [ ] *Part 1: Bugs – Scheinwerfer, Tunnel-/Bogen-Flackern & Tunnelnebel*
   - [ ] *1A: Echte, je Pod angepasste 3D-Scheinwerfer, Optiken & bündige Positionslichter (alle 25 Racer)*
   - [ ] *1B: Tunnel-/Bogen-Flackern beheben (sunShafts, Flare, Kamera-Vault-Clamp) und Tunnelnebel ergänzen*
2. [ ] *Part 2: Culling & Ultra-Performance*
   - [ ] *2A: Konservatives Horizon-Culling & Tunnel-Portal-Occlusion-Culling implementieren*
   - [ ] *2B: Ultra- & Mehr-Gegner-Performance ohne visuelle Verluste optimieren*
3. [ ] *Part 3: Rückansicht*
   - [ ] *3A: Rückansicht als Halten-Aktion (V/B, R3) und Kameramodus inkl. HUD-Anzeige ergänzen*
4. [ ] *Part 4: Sichtprüfung, Release-Checks & Dokumentation*
   - [ ] *4A: Chromium-Sichtprüfung, Flacker-/Culling-A/B-Messung, WebGPU-Checks & Feinschliff*
   - [ ] *4B: Volle Release-Checks, beide Builds und Abschlussdokumentation*

## DETAILS

### CURRENT PART/STEP

**Step:** 1A

**Status:** `PENDING_CHECKS`

Restored `.git` from `origin/01a27797-6ac0-7995-9948-72b93020951f_gemini` at `1fbb4bbefd5a9874d078042d3b57af559909f846` (local workspace matched with 0 diffs/untracked) and archived prior `STATE.md`. Replaced the floating `IcosahedronGeometry` white/coloured spheres with bespoke per-pod 3D headlight housings (`src/game/podLights.ts`, 5 archetypes across all 25 racers, merged into existing engine-bank buckets for `seg >= 20` with 0 extra draws, exact `stackTargets` split for `bomquad`), `bindLights` 6-DOF socket tracking, `makeHeadlightRig` (`FrontSide` 1/2/4-cell projector lenses, forward-only glint, compact fallback housings for `seg < 20`/far rivals, flush pill nav markers), and upgraded aperture-matched `makeBeams` (also active in daytime tunnels, with `headLamp` anchored between the player's real sockets). Updated `tools/ci/pods-baseline.json` (`podHulls.json` and `pods-shapes.json` unchanged).

### NEXT STEP

Run pending `1A` checks on the pushed SHA: `npx tsc --noEmit -p .`, `npm run check:pods --silent`, and focused `check:unit` (`headlights:`, `night lights:`, `Quadra Lumber`, `Bruchteile:`, `cockpit sight:`, `kit:`).

### LAST CHANGES

#### FILES

- **`src/game/podLights.ts`** (1A): New material-free per-pod headlight & flush nav-marker specs for all 25 racers and 5 machined 3D housing builders (`projector`, `twin`, `caged`, `bar`, `slit`).
- **`src/game/lights.ts`** (1A): Add `makeHeadlightRig` (`FrontSide` multi-optic lenses, directional halo, low-LOD fallback housing, flush capsule nav markers) and upgrade `makeBeams` (per-pod tint, bezel fade-in, near-camera fade, `forceSinglePass`); keep `runningLights` (4 entries).
- **`src/game/podAssembly.ts`**, **`src/game/podModel.ts`** (1A): Merge 3D headlight housings & nav bezels into existing bank buckets (`seg >= 20`, 0 extra draws), record exact `upperSplit` for `floatingStack`, expose `lights`, `bindLights`, `lightWorld`, and `hasLightHousing`.
- **`src/game/Game.ts`** (1A): Replace `navLights` sphere `InstancedMesh` with `lightRig` + upgraded `beams` (active at dusk/night and inside tunnels, warmed up, disposed cleanly), anchor `headLamp` at midpoint of player's headlight sockets.
- **`tools/ci/pods-baseline.json`**, **`tools/ci/unit.ts`** (1A): Re-measure pod triangle baselines (0 extra meshes, `podHulls.json` & `pods-shapes.json` unchanged); add 2 `headlights:` unit checks.
- **`docs/verlauf/2026-12-21-grafik-pods-strecken-state.md`** (1A): Archive prior completed `STATE.md` (`1fbb4bb`).

#### COMPLETED STEPS

- None yet in this task (baseline `1fbb4bbefd5a9874d078042d3b57af559909f846` verified).

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-21 18:07 | 1A | `THIS` | `npx tsc --noEmit -p .`, `POD=helion npm run check:pods --silent`, `ONLY=headlights:` | PENDING | Queued after verified push of `1A` fix (`helion` nav `azDeg` 44 → 40). |
| 2026-12-21 18:06 | 1A | `65de70eca95e28264ad9b1d39b226240bbcecb11` | `npx tsc --noEmit -p .`, `npm run check:pods --silent`, `ONLY=` `headlights:` / `night lights:` / `Quadra Lumber` / `Bruchteile:` / `cockpit sight:` / `kit:` | FAIL | `tsc` ok; 25/25 pods passed audit (`podHulls.json` & `pods-shapes.json` unchanged, 0 extra meshes); `night lights:` 1/1, `Quadra Lumber` 2/2, `Bruchteile:` 12/12, `cockpit sight:` 2/2, `kit:` 6/6 passed; `headlights:` 1/2 (`helion` nav marker at `azDeg: 44` missed the edge of the permanent Venturi arch; all 25 headlights & 24/25 nav markers passed). |
| 2026-12-21 17:50 | base | `1fbb4bbefd5a9874d078042d3b57af559909f846` | `checkpoint.py verify`, `git diff --stat`, baseline `diag_flicker.mjs` & `diag_base.mjs` (Boonta day `vol=3&csm`) | PASS | Clean match to `origin/01a27797-6ac0-7995-9948-72b93020951f_gemini`; reproduced tunnel-0 exit `sunShafts` spike (`off=-15` `dMid=+21.5`, `off=-8` `mid 159.1` vs `139.2` `dMid=+19.9` `sceneR=0.248` -> `off=-4` `mid 139.1` `dMid=+0.3` `sceneR=0.639` in 8 m / 66 ms), `fogAt100m=0.0099`, and `calls=710 tris=3 809 116` (`visMeshes=951`, `shMeshes=206`). |

## PROBLEMS/LIMITS

- Sandbox reset removed `.git` and `/var/tmp/t`; `.git` restored cleanly from `origin/01a27797-6ac0-7995-9948-72b93020951f_gemini` (workspace `111 MB` incl. `build/`, `90 MB` excl. `build/`; keep under 128 MB).
- Sandbox has 2 CPUs, 1.9 GiB RAM, software GL only, and no speakers; real-GPU FPS remains a user-device check.
- `gasvaro` `rivalQ2` kit sits at `39 304 / 39 328` (`budgetRef`); therefore merged 3D headlight housings apply to `seg >= 20` (all hero tiers + Ultra `rivalQ3`), while `seg < 20` / `far` rivals receive the 1-draw instanced fallback housing in `makeHeadlightRig`.

## COMMITS

- **`THIS`:** 1A fix: seat Helion S-8 flush nav marker at azDeg 40 on the permanent Venturi arch.
- **`65de70eca95e28264ad9b1d39b226240bbcecb11`:** 1A: add bespoke 3D headlights, multi-optic lenses and flush nav markers for all 25 pods.
