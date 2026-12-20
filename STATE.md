# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `arena_dev` at `7e206345cdf86d5473c1695876ddc99ea1f40c7c`

**Session Branch:** `01a281b5-87cc-7263-9173-c82f47dece38_gemini`

**Last Successful Commit:** `e519b33d9aaa0d69b0b1d0ca09f18431db4600dd`

**Remote:** `origin`

**Pull Request:** Not opened. Only the session branch is authorized for push; no merge or base push.

## TASK DESCRIPTION

**Session Number:** 1

**Goal:** Rebuild airbrake/steering flaps individually for all 25 podracers, overhaul steering animation without changing steering controls or physics, overhaul energy binder animations, invert nozzles to contract under throttle and boost, and improve all sound effects.

**Scope and exclusions:** Pod visuals, nozzle/flap/binder shaders, steering visual articulation, pilot motion, audio engine and related tests/docs/baselines. Preserve steering controls, `physics.ts` handling, `pods-shapes.json`, racer IDs, saved profiles, tracks and multiplayer. [Previous state](docs/verlauf/2026-12-20-codex-02-state.md).

**Acceptance criteria:** All 25 racers have individual sculpted flaps with dynamic hydraulic pistons responding to steering, braking and boost; nozzles contract smoothly on throttle and boost without inverting or clipping; steering and energy binder animations look lively and stay locked to anchors without altering physics; all race/menu/ambient audio effects are upgraded within peak limits; no film grain or excessive bloom.

**Required checks:** Per step: typecheck and focused unit/pod checks. Release: `npm run check`, `npm run build`, `npm run build:web`, `npm run harness:build`, plus Node audio-graph verification probe.

## TODO PROGRESS LIST

1. [ ] *Part 1: Podracer*
   - [x] *1A: Contract engine nozzle petals progressively under throttle and boost.*
   - [ ] *1B: Rebuild sculpted airbrake flaps and telescoping hydraulic rams individually for all 25 racers with steer/brake/boost response.*
   - [ ] *1C: Overhaul visual steering animation (no control/physics change) and energy binder animations.*
2. [ ] *Part 2: Audio*
   - [ ] *2A: Improve all sound effects (drives, afterburner, binder, impacts, signals, ambience, valves, menu).*
3. [ ] *Part 3: Release*
   - [ ] *3A: Run full release checks, both builds, update docs and publish final verified receipt.*

## DETAILS

### CURRENT PART/STEP

**Step:** 1B

**Status:** `PENDING_CHECKS`

Added `src/game/podFlaps.ts` with 25 individual sculpted, beveled, cambered flap profiles across 7 silhouette families (`scoop`, `chevron`, `shield`, `crescent`, `delta`, `rudder`, `vane`), contrasting racing stripes, stiffening ribs, Ultra hinge clevis brackets/pins and 1-draw-per-bank GPU-telescoping hydraulic rams (`flapRamMaterial` + `HeroBank.rams`, including `bomquad` stack morph support). Extended `FlapServos`/`flapTarget` for idle hover breathing, cruise trim, differential steering, braking/airbrake flare, boost streamline flush lock-down and brief post-boost relief flex while keeping legacy 4-arg behavior intact. Updated `pods-baseline.json` (+2 hero ram meshes/pod, within all budgets) and remeasured `podHulls.json` (8 tight hull lines; `pods-shapes.json` unchanged). Pending post-push checks.

### NEXT STEP

Run `npx tsc --noEmit -p .`, `npm run check:pods`, and focused `servos:`, `tunnel ceiling` and `overheads` unit checks on the verified pushed SHA.

### LAST CHANGES

#### FILES

- **`src/game/podFlaps.ts`** (1B): 25 distinct sculpted flap plans/geometries and `buildFlapRams` telescoping hydraulic pistons.
- **`src/game/rotor.ts`** (1B): Add `flapTarget` and optional throttle/boost response + post-boost relief twitch in `FlapServos.step`.
- **`src/game/podParts.ts`** (1B): Replace uniform `refitLeaves` with `buildSculptedFlaps` and drop obsolete static actuator stubs.
- **`src/game/podAssembly.ts`** (1B): Attach `HeroBank.rams` (with `floatingStack` morph targets) per hero engine bank.
- **`src/game/podMaterials.ts`** (1B): Add shared `flapRamMaterial()` (dark barrel, chrome rod, copper gland collar).
- **`src/game/podModel.ts`** (1B): Mount hero `rams`, pass throttle/boost to hero and rival `FlapServos`, apply 0.86 inboard flap clearance gain.
- **`tools/ci/pods.ts`** (1B): Audit `HeroBank.rams` so headless counts match `statsAll()`.
- **`tools/ci/pods-baseline.json`** & **`src/game/podHulls.json`** (1B): Updated golden counts and remeasured hulls (`pods-shapes.json` unchanged).
- **`tools/ci/unit.ts`** (1B): Add `servos:` boost lock-down, relief twitch, 7-family and `HeroBank.rams` tests.

- **`src/game/rotor.ts`** (1A): Add `nozzleAperture` and `nozzleHeat` helpers.
- **`src/game/podMaterials.ts`** (1A): Update `petalMaterial` for convergent contraction, axial lengthening, heat-blued tint, `heat` emissive and `gimbal` vector.
- **`src/game/podModel.ts`** (1A): Drive hero and rival petals with `nozzleAperture`/`nozzleHeat`, relax flamed-out nozzles, focus plume width on throttle/boost.
- **`tools/ci/unit.ts`** (1A): Add `nozzle:` regression check covering all 25 pods.
- **`docs/verlauf/2026-12-20-codex-02-state.md`** (1A): Archive completed prior `STATE.md` from `arena_dev`.
- **`STATE.md`** (1A): Initialize task state, checklist and pending check row.

#### COMPLETED STEPS

- 1A (`e519b33d9aaa0d69b0b1d0ca09f18431db4600dd`): `tsc --noEmit`, `nozzle:` (1) and `rotors:` (2) unit checks, and 25-pod audit passed.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-20T20:39Z | 1B | `THIS` | `tsc`, `check:pods`, `servos:`, `tunnel ceiling`, `overheads` | PENDING | Run after remote SHA verification. |
| 2026-12-20T20:34Z | 1A | `e519b33d9aaa0d69b0b1d0ca09f18431db4600dd` | `npx tsc --noEmit -p .`, `ONLY='nozzle:'`, `ONLY='rotors:'`, `npm run check:pods` | PASS | Typecheck clean; 3 focused units passed; all 25 pods passed baseline, hull and budget audit. |
| 2026-12-20T20:28Z | 1A | `7e206345cdf86d5473c1695876ddc99ea1f40c7c` | Baseline `tsc`, `check:unit`, `check:pods`, `sim.mjs`, `check:net` | PASS | 364 unit checks, 25 pods, 17 tracks, relay net check passed. |

## PROBLEMS/LIMITS

- No Chromium/GPU or audio playback device in this sandbox; visual inspection and real-device listening remain for the user.
- Full `npm run check` takes ~4-5 min in this sandbox due to the 364-test unit suite; run focused `ONLY=` checks per step and the full suite in 3A.

## COMMITS

- **`THIS`:** 1B: Rebuild sculpted flaps and telescoping hydraulic rams for all 25 racers with steer/brake/boost response.
- **`38c41be02169fa5fc2a6ad49367084c373e340cb`:** 1A receipt: Verify nozzle contraction and 25-pod audit on `e519b33d9aaa0d69b0b1d0ca09f18431db4600dd`.
- **`e519b33d9aaa0d69b0b1d0ca09f18431db4600dd`:** 1A: Contract nozzle petals progressively under throttle and boost.
