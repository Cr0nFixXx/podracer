# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `arena_dev` at `7e206345cdf86d5473c1695876ddc99ea1f40c7c`

**Session Branch:** `01a281b5-87cc-7263-9173-c82f47dece38_gemini`

**Last Successful Commit:** `718fd194fdee68e76d7989a4f341bad77a35fa45`

**Remote:** `origin`

**Pull Request:** Not opened. Only the session branch is authorized for push; no merge or base push.

## TASK DESCRIPTION

**Session Number:** 5

**Goal:** Rebuild airbrake/steering flaps individually for all 25 podracers, overhaul steering animation without changing steering controls or physics, overhaul energy binder animations, invert nozzles to contract under throttle and boost, and improve all sound effects.

**Scope and exclusions:** Pod visuals, nozzle/flap/binder shaders, steering visual articulation, pilot motion, audio engine and related tests/docs/baselines. Preserve steering controls, `physics.ts` handling, `pods-shapes.json`, racer IDs, saved profiles, tracks and multiplayer. [Previous state](docs/verlauf/2026-12-20-codex-02-state.md).

**Acceptance criteria:** All 25 racers have individual sculpted flaps with dynamic hydraulic pistons responding to steering, braking and boost; nozzles contract smoothly on throttle and boost without inverting or clipping; steering and energy binder animations look lively and stay locked to anchors without altering physics; all race/menu/ambient audio effects are upgraded within peak limits; no film grain or excessive bloom.

**Required checks:** Per step: typecheck and focused unit/pod checks. Release: `npm run check`, `npm run build`, `npm run build:web`, `npm run harness:build`, plus Node audio-graph verification probe.

## TODO PROGRESS LIST

1. [x] *Part 1: Podracer*
   - [x] *1A: Contract engine nozzle petals progressively under throttle and boost.*
   - [x] *1B: Rebuild sculpted airbrake flaps and telescoping hydraulic rams individually for all 25 racers with steer/brake/boost response.*
   - [x] *1C: Overhaul visual steering animation (no control/physics change) and energy binder animations.*
2. [x] *Part 2: Audio*
   - [x] *2A: Improve all sound effects (drives, afterburner, binder, impacts, signals, ambience, valves, menu).*
3. [x] *Part 3: Release*
   - [x] *3A: Run full release checks, both builds, update docs and publish final verified receipt.*
4. [x] *Part 4: Radial Scoop Flaps (GEMINI MK-IV Reference)*
   - [x] *4A: Discard all old vertical side flaps and static brackets; rebuild individual radial multi-scoop arrays, GPU-hinged multi-material hardware and twin telescoping rams for all 25 racers.*
5. [x] *Part 5: Expanded Flap Variety & Anakin-Style Forward Overhang*
   - [x] *5A: Greatly expand per-racer flap silhouette, count, trim, hardware and piston variety, and push selected front-mounted scoops forward past the intake rim (Anakin podracer style).*
6. [ ] *Part 6: Bespoke Nozzles, 3D Energy Binder, Steering Thrust Shift & Hover*
   - [x] *6A: Build 25 bespoke 3D convergent nozzle designs (12 styles, 6 tempered finishes), stronger throttle/boost contraction, and pinch-matched Mach-diamond exhaust plumes.*
   - [ ] *6B: Rebuild energy binders as true 3D multi-strand volumetric plasma couplings with animated helical arcs, pulsing coupler coronae and sliding surge rings.*
   - [ ] *6C: Overhaul visual steering animation (engine lift, crisp toe-in, visible differential thrust shift across nozzles/plumes/sparks/lights) and add organic multi-harmonic hover animation (`HoverRig`), plus release checks and docs.*

## DETAILS

### CURRENT PART/STEP

**Step:** 6B

**Status:** `PENDING_CHECKS`

Added `src/game/podBinder.ts` replacing the legacy 2-quad crossed binder ribbon with a true 3D volumetric multi-strand plasma coupling (still 1 single draw per engine pair, preserving `Quadra Lumber` X = 2 meshes, `Voltspire` 3 arcs = 1 mesh, `<= 0.40 m` rest envelope, and `uv.x = 0` at vertex 0 / `1` at vertex `count - 1` for `floatingStack` morphs). Packs 6 animated 3D layers (`aBind`, `aBindCenter`, `aBindSpan`): tubular core filament (`kind 0`), outer ionization containment sheath (`kind 1`), 1–3 independent 3D helical orbiting lightning tubes (`kind 2`), 1–3 sliding magnetic surge collar rings (`kind 3`), dual-layer rotating coupler corona spheres at both ends (`kind 4`), and slender crossed hairline fork-spark ribbons (`kind 5`). Updated `binderMaterial()` (with `uShift` directional surge/corona flow, `uBankL`/`uBankR` anchor lock, `uBoost` pinch, `uInstability` sputter) and `sharedOpponentBinderMaterial()` in `src/game/podMaterials.ts`. Updated `pods-baseline.json` (`pods-shapes.json` and `podHulls.json` unchanged) and added the `binder 3D:` unit test. Pending post-push checks.

### NEXT STEP

Run `npx tsc --noEmit -p .`, `ONLY='binder 3D:'`, `ONLY='Voltspire:'`, `ONLY='Quadra Lumber'` and `npm run check:pods` on the verified pushed SHA.

### LAST CHANGES

#### FILES

- **`src/game/podBinder.ts`** (6B): New material-free 3D volumetric multi-strand energy binder builder (`buildBinder3D`, 6 packed layers, LOD scaling, compact q2 branch for `aldo`).
- **`src/game/podAssembly.ts`** (6B): Replace flat `makeBinderGeo` with `buildBinder3D` for hero and rival binders.
- **`src/game/podMaterials.ts`** (6B): Replace flat `boltLook` binder with shared 3D `buildBinderNodes` + `forkLook` driving core tube, sheath, helical lightning tubes, sliding surge rings, coupler corona spheres and fork ribbons with `uShift` directional surge flow.
- **`tools/ci/{pods.ts,pods-baseline.json,unit.ts}`** (6B): Audit `aBind`/`aBindCenter`/`aBindSpan`, update golden binder triangle counts and add `binder 3D:` unit test.

- **`src/game/podMaterials.ts`** (6A fix): Fix `petalMaterial()` `axial` hinge sign for `-Z` petals, use exact 2D `(n_r, n_z)` normal rotation, and switch inner-furnace mask to `frontFacing.not()`.
- **`src/game/podNozzles.ts`** (6A fix): Subdivide Ultra petal side skirts across `0..rows-1` so curved `rows === 2` petals seal seamlessly.
- **`tools/ci/pods-baseline.json`** (6A fix): Update Ultra triangle counts for the 11 racers with curved `rows === 2` thick petals (`pods-shapes.json` and `podHulls.json` unchanged).

- **`src/game/podNozzles.ts`** (6A): 25 bespoke 3D nozzle plans across 12 styles and 6 finishes, folded ridges, Ultra thickness skirts, inner seal petals, chrome linkages and recessed throat cones/spraybars.
- **`src/game/{podParts,podEngineKit,podEngines}.ts`** (6A): Route all 25 engines through `buildPodNozzle` in `refit()` and remove legacy flat `irisPetals`/`slotPetals`.
- **`src/game/rotor.ts`** (6A): Widen `nozzleAperture` contraction sweep (`+0.82` .. `-0.84`) and add `nozzleExitRatio`.
- **`src/game/podMaterials.ts`** (6A): Upgrade `petalMaterial()` (6 tempered finishes, inner furnace glow, normal tilt, `aPetMeta`, `glowCol`), `jetLight`, `flameMaterial` (`uPinch` Mach shock diamonds) and `sharedOpponentFlameMaterial`.
- **`src/game/podModel.ts`** (6A): Initialize `glowCol`/`pinch` on hero and rival meshes; scale plume width/height (round & flat) and length tightly to `nozzleExitRatio`.
- **`tools/ci/{pods.ts,pods-baseline.json,unit.ts}`** & **`src/game/podHulls.json`** (6A): Audit `aPetMeta`, update baseline/hulls, expand `nozzle:` test for 12 styles, 6 finishes, 25 unique plans and overdrive pinch clearance.

- **`src/game/podFlaps.ts`** (5A): Expand to 14 scoop silhouettes, pierced cooling slots, 2..6 scoops/bank, 7 trims, 6 hardware rigs, single/twin/triple rams, shared `warpCoords` (`tipCurl`/`skew`/camber), clean asymmetric 2D mirroring, `computeRamOffsets` solid-cowl clamping and Anakin-style forward overhang across front-scoop racers.
- **`src/game/podMaterials.ts`** (5A): Add `kind = 4` warm anodized brass/gold finish to `flapHardwareMaterial()` (still 1 shared draw per bank).
- **`tools/ci/{pods-baseline.json,unit.ts}`** & **`src/game/podHulls.json`** (5A): Update golden counts and remeasured hulls (`pods-shapes.json` untouched); strengthen `servos:` test to verify 14 shapes, counts 2..6, 7 trims, 6 hardware styles, 3 ram layouts, `>= 9` overhanging pods, opposing clamshells, mixed shapes and cowl-anchored pistons.

- **`src/game/podFlaps.ts`** (4A): Rewrite from scratch with 25 bespoke radial GEMINI MK-IV scoop arrays (`POD_FLAPS`), 8 beveled silhouettes, `assembleBankFlaps`, `tuneAirbrakeFlaps`, `flapHardware` and radial twin hydraulic rams.
- **`src/game/podEngineKit.ts`** (4A): Delete legacy `sideFlap` helper.
- **`src/game/{podParts,podEngines,podSeries,podFoundry,vortex,inductionEngines}.ts`** (4A): Remove all legacy `sideFlap` / `rbox` flap definitions and leftover static hinge forks, arms, fairings and ram stubs.
- **`src/game/podKitParts.ts`** (4A): Delegate `T.airbrake` tiers 1–2 to `tuneAirbrakeFlaps`.
- **`src/game/podAssembly.ts`** (4A): Use `assembleBankFlaps` for hero and rival banks, add `HeroBank.flapHardware` (with `floatingStack` morph), merge per-engine static cowl brackets, upgrade rival `aFlap` (`vec4`) + `aFlapPhi` (`vec2`).
- **`src/game/podMaterials.ts`** (4A): Add `flapHardwareMaterial()`, upgrade `flapRamMaterial()` and `sharedOpponentHullMaterial()` to exact tangential radial-hinge rotation (`T = (cos phi, -sin phi, 0)`).
- **`src/game/podModel.ts`** (4A): Rotate hero scoops via `quaternion.setFromAxisAngle`, mount `HeroBank.flapHardware`, drive `flapAngle` on both hardware and ram draws.
- **`src/game/{rotor,showroom}.ts`** (4A): Poise idle/hangar scoops open (`0.32`, rest throttle `0.18`) to display twin chrome pistons and steel ribs; still lock flush on boost.
- **`tools/ci/{pods.ts,pods-baseline.json,unit.ts}`** & **`src/game/podHulls.json`** (4A): Audit `flapHardware`, update golden counts and hulls (`pods-shapes.json` untouched), update flap/double-brake/rival unit tests.

- **`docs/verlauf/2026-12-20-klappen-animation-und-audio.md`** & **`docs/verlauf/README.md`** (3A): Record full task changes, measurements, checks and untested limits.
- **`HANDOFF.md`** & **`TODO.md`** (3A): Update next step, git state and real-device check item.
- **`docs/regeln/{pods,physik-steuerung,umwelt}.md`** (3A): Update dated rules for convergent nozzles, sculpted flaps/rams, visual-only `SteerRig` and new audio layers.
- **`STATE.md`** (3A): Record 2A and 3A PASS results against `a56537d56dd91d53a9d0c54d9650e6cafc6952f4` and move to `FINAL_REVIEW`.
- **`src/game/{audioKit,soundDesign,driveAudio,ambientAudio,raceCues,audio}.ts`**, **`src/ui/useMenuAudio.ts`**, **`tools/ci/unit.ts`** (2A): Full audio overhaul and `groundVoice` timbre checks.
- **`src/game/{rotor,pilotMotion,podAssembly,podMaterials,podModel,showroom}.ts`**, **`tools/ci/{pods-baseline.json,unit.ts}`** (1C): Visual steering articulation and energy binder plasma overhaul.
- **`src/game/{podFlaps,rotor,podParts,podAssembly,podMaterials,podModel}.ts`**, **`src/game/podHulls.json`**, **`tools/ci/{pods.ts,pods-baseline.json,unit.ts}`** (1B): 25 individual sculpted flaps and GPU-telescoping rams.
- **`src/game/{rotor,podMaterials,podModel}.ts`**, **`tools/ci/unit.ts`**, **`docs/verlauf/2026-12-20-codex-02-state.md`** (1A): Convergent nozzle contraction and archived prior state.

#### COMPLETED STEPS

- 6A (`718fd194fdee68e76d7989a4f341bad77a35fa45`): 25 bespoke 3D nozzles (12 styles, 6 finishes), corrected `-Z` axial hinge & exact normal rotation, `frontFacing` inner furnace glow, sealed Ultra side skirts and pinch-matched Mach-diamond plumes verified with `tsc`, `nozzle:` (1), `exhaust:` (2) and 25-pod audit.
- 5A (`a9e054f38cb69d7de2898d71c0bb5164c48bf061`): 14 scoop shapes, 2–6 scoops/bank, 7 trims, 6 hardware styles + brass/gold, pierced slots, single/twin/triple rams and 12 Anakin-style forward-overhanging pods (`+0.56..+1.95 m`) verified with `npm run check` (367 units, 25 pods, 17 tracks, `check:net` HTTP 200), `build:web` (92 files), `build` (`dist/index.html` 27,433,681 bytes), `harness:build` and 3D probe (`buried: 0`, `overlaps: 0`, `badRot: 0`, `badRams: 0`, `badCenter: 0`, `nans: 0`).
- 4A (`1484bf28a3e45772477934d236ea17f26e573973`): All legacy `sideFlap` paddles and static brackets removed; 25 bespoke radial GEMINI MK-IV scoop arrays + `flapHardware` + twin rams verified with `npm run check` (367 units, 25 pods, 17 tracks, `check:net` HTTP 200), `build:web` (92 files), `build` (`dist/index.html` 27,422,556 bytes), `harness:build` and 3D geometry probe (`buried: 0`, `overlaps: 0`, `badNormals: 0`, `badRams: 0`).
- 3A (`a56537d56dd91d53a9d0c54d9650e6cafc6952f4`): Full `npm run check` (367 units, 25 pods, 17 tracks, `check:net`), `npm run build:web` (92 files), `npm run build` (`dist/index.html` 27,414,587 bytes), `npm run harness:build` passed.
- 2A (`a56537d56dd91d53a9d0c54d9650e6cafc6952f4`): `sound:` (5), `alarm:` (4), `tsc --noEmit` and Node Web Audio contract probe (24/44.1/48 kHz, 29,382 nodes, 87,777 param ops) passed.
- 1C (`f853b2d1996cd0c2183e741322865698c6f920ca`): `tsc --noEmit`, 25-pod audit and 18 focused steering/binder/cable/structure/nozzle unit checks passed.
- 1B (`4ab7f8d16cb33d6745c31e57bbcb2bcad9f47e5d`): `tsc --noEmit`, 25-pod audit (baseline + hulls) and 23 focused flap/heat/break/overhead/tunnel-ceiling unit checks passed.
- 1A (`e519b33d9aaa0d69b0b1d0ca09f18431db4600dd`): `tsc --noEmit`, `nozzle:` (1) and `rotors:` (2) unit checks, and 25-pod audit passed.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-20T23:12Z | 6B | `THIS` | `tsc`, `ONLY='binder 3D:'`, `ONLY='Voltspire:'`, `ONLY='Quadra Lumber'`, `check:pods` | PENDING | Run after remote SHA verification. |
| 2026-12-20T23:08Z | 6A | `718fd194fdee68e76d7989a4f341bad77a35fa45` | `tsc`, `ONLY='nozzle:'`, `ONLY='exhaust:'`, `check:pods` | PASS | Typecheck clean; 1 nozzle and 2 exhaust units passed; all 25 pods passed baseline, hull and budget audit. |
| 2026-12-20T23:02Z | 6A | `7ce0ddc00f402e45e8f3aff0b18db825cc9efde7` | `tsc`, `ONLY='nozzle:'`, `ONLY='exhaust:'`, `ONLY='Bruchteile:'`, `check:pods` | PASS | Automated checks passed (1 nozzle, 2 exhaust, 11 Bruchteile, 25/25 pods). Code review found axial hinge sign + `rows=2` skirt gap; fixed in follow-up `6A fix`. |
| 2026-12-20T22:14Z | 5A | `a9e054f38cb69d7de2898d71c0bb5164c48bf061` | `npm run build:web`, `npm run build`, `npm run harness:build`, `npm run check`, 3D clearance/ram probe | PASS | 92 web files; `dist/index.html` 27433681 bytes; harness built; 367 units, 25 pods (`aldo` 46654/46978, `gasvaro` 98998/100066), 17 tracks (`boonta` 0 deaths, 123 m/s), relay HTTP 200; 3D probe buried 0, overlaps 0, badRot 0, badRams 0, badCenter 0, nans 0. |
| 2026-12-20T21:40Z | 4A | `1484bf28a3e45772477934d236ea17f26e573973` | `npm run build:web`, `npm run build`, `npm run harness:build`, `npm run check`, 3D clearance probe | PASS | 92 web files; `dist/index.html` 27422556 bytes; harness built; 367 units, 25 pods (`aldo` 46942/46978, `gasvaro` 98958/100066), 17 tracks (boonta 123 m/s), relay HTTP 200; 3D probe buried 0, overlaps 0, badNormals 0, badRams 0. |
| 2026-12-20T21:02Z | 3A | `a56537d56dd91d53a9d0c54d9650e6cafc6952f4` | `npm run build:web`, `npm run build`, `npm run harness:build`, `npm run check` | PASS | 92 web files; `dist/index.html` 27414587 bytes; harness built; 367 units, 25 pods, 17 tracks (boonta 123 m/s unchanged), relay HTTP 200 passed. |
| 2026-12-20T20:57Z | 2A | `a56537d56dd91d53a9d0c54d9650e6cafc6952f4` | `ONLY='sound:'`, `ONLY='alarm:'`, Node Web Audio contract probe (24/44.1/48 kHz) | PASS | 5 sound and 4 alarm units passed; 29382 nodes and 87777 AudioParam ops valid, zero NaN/Nyquist violations, ceilings and DC bounds ok. |
| 2026-12-20T20:51Z | 1C | `f853b2d1996cd0c2183e741322865698c6f920ca` | `tsc`, `check:pods`, `steering anim:`, `Voltspire:`, `Quadra Lumber`, `control cables:`, `structure:`, `exhaust:`, `steering:`, `nozzle:` | PASS | Typecheck clean; all 25 pods passed audit; 18 focused unit checks passed. |
| 2026-12-20T20:44Z | 1B | `4ab7f8d16cb33d6745c31e57bbcb2bcad9f47e5d` | `tsc`, `check:pods`, `servos:`, `heat:`, `Treffermarken:`, `Bruchteile:`, `overheads`, `tunnel ceiling` | PASS | Typecheck clean; all 25 pods passed audit; 23 focused unit checks passed. |
| 2026-12-20T20:34Z | 1A | `e519b33d9aaa0d69b0b1d0ca09f18431db4600dd` | `tsc`, `nozzle:`, `rotors:`, `check:pods` | PASS | Typecheck clean; 3 focused units passed; all 25 pods passed baseline, hull and budget audit. |
| 2026-12-20T20:28Z | 1A | `7e206345cdf86d5473c1695876ddc99ea1f40c7c` | Baseline `tsc`, `check:unit`, `check:pods`, `sim.mjs`, `check:net` | PASS | 364 unit checks, 25 pods, 17 tracks, relay net check passed. |

## PROBLEMS/LIMITS

- No Chromium/GPU or audio playback device in this sandbox; `statsAll()`, browser `soundProbe`, `alarmProbe`, visual inspection and real-device listening remain for the user.
- `src/game/podHulls.json` updated to enclose the 12 Anakin-style forward-overhanging scoop pods; `tools/ci/pods-shapes.json` and `src/game/physics.ts` remain untouched.

## COMMITS

- **`THIS`:** 6B: Rebuild energy binders as true 3D multi-strand volumetric plasma couplings with surge rings and coupler coronae.
- **`15613d4f4c31976d075e4cbeb05af5d89e26d1e8`:** 6A receipt: Verify bespoke 3D nozzles and 6A fix on `718fd194fdee68e76d7989a4f341bad77a35fa45`.
- **`718fd194fdee68e76d7989a4f341bad77a35fa45`:** 6A fix: Correct `-Z` nozzle axial hinge sign, exact normal rotation, `frontFacing` inner glow and curved Ultra side skirts.
- **`7ce0ddc00f402e45e8f3aff0b18db825cc9efde7`:** 6A: Build 25 bespoke 3D convergent nozzle designs, stronger contraction and pinch-matched Mach-diamond plumes.
- **`46309b497c8186bf80f3542a45eee68fd57de22e`:** 5A receipt: Release documentation, updated pod rules and final verification for `a9e054f38cb69d7de2898d71c0bb5164c48bf061`.
- **`a9e054f38cb69d7de2898d71c0bb5164c48bf061`:** 5A: Expand radial flap variety (14 shapes, 2..6 scoops, trims, hardware, holes) and add Anakin-style forward nose overhang.
- **`e56a64d2c0625c20e3d3e6f7dd7ec2061a077993`:** 4A receipt: Release documentation, updated pod rules and final verification for `1484bf28a3e45772477934d236ea17f26e573973`.
- **`1484bf28a3e45772477934d236ea17f26e573973`:** 4A: Discard all old vertical side flaps and rebuild individual radial GEMINI MK-IV scoop arrays for all 25 racers.
- **`414336ccc67475831ab247358f3c09f0eec9730c`:** 3A: Release documentation, updated area rules and final verification receipt for `a56537d56dd91d53a9d0c54d9650e6cafc6952f4`.
- **`a56537d56dd91d53a9d0c54d9650e6cafc6952f4`:** 2A: Upgrade all race, drive, ambient, valve, cue and menu sound effects.
- **`b28d6c3cb7af5e43a0ddae781797e01cc98b748f`:** 1C receipt: Verify visual steering animation and energy binder on `f853b2d1996cd0c2183e741322865698c6f920ca`.
- **`f853b2d1996cd0c2183e741322865698c6f920ca`:** 1C: Overhaul visual steering animation (no physics change) and energy binder plasma shaders.
- **`a4df6c684a9d2d2383dd9a4f5b38abecedd5eac4`:** 1B receipt: Verify sculpted flaps, rams, hulls and tunnel clearance on `4ab7f8d16cb33d6745c31e57bbcb2bcad9f47e5d`.
- **`4ab7f8d16cb33d6745c31e57bbcb2bcad9f47e5d`:** 1B: Rebuild sculpted flaps and telescoping hydraulic rams for all 25 racers with steer/brake/boost response.
- **`38c41be02169fa5fc2a6ad49367084c373e340cb`:** 1A receipt: Verify nozzle contraction and 25-pod audit on `e519b33d9aaa0d69b0b1d0ca09f18431db4600dd`.
- **`e519b33d9aaa0d69b0b1d0ca09f18431db4600dd`:** 1A: Contract nozzle petals progressively under throttle and boost.
