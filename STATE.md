# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `arena_dev` at `7e206345cdf86d5473c1695876ddc99ea1f40c7c`

**Session Branch:** `01a281b5-87cc-7263-9173-c82f47dece38_gemini`

**Last Successful Commit:** `f853b2d1996cd0c2183e741322865698c6f920ca`

**Remote:** `origin`

**Pull Request:** Not opened. Only the session branch is authorized for push; no merge or base push.

## TASK DESCRIPTION

**Session Number:** 1

**Goal:** Rebuild airbrake/steering flaps individually for all 25 podracers, overhaul steering animation without changing steering controls or physics, overhaul energy binder animations, invert nozzles to contract under throttle and boost, and improve all sound effects.

**Scope and exclusions:** Pod visuals, nozzle/flap/binder shaders, steering visual articulation, pilot motion, audio engine and related tests/docs/baselines. Preserve steering controls, `physics.ts` handling, `pods-shapes.json`, racer IDs, saved profiles, tracks and multiplayer. [Previous state](docs/verlauf/2026-12-20-codex-02-state.md).

**Acceptance criteria:** All 25 racers have individual sculpted flaps with dynamic hydraulic pistons responding to steering, braking and boost; nozzles contract smoothly on throttle and boost without inverting or clipping; steering and energy binder animations look lively and stay locked to anchors without altering physics; all race/menu/ambient audio effects are upgraded within peak limits; no film grain or excessive bloom.

**Required checks:** Per step: typecheck and focused unit/pod checks. Release: `npm run check`, `npm run build`, `npm run build:web`, `npm run harness:build`, plus Node audio-graph verification probe.

## TODO PROGRESS LIST

1. [x] *Part 1: Podracer*
   - [x] *1A: Contract engine nozzle petals progressively under throttle and boost.*
   - [x] *1B: Rebuild sculpted airbrake flaps and telescoping hydraulic rams individually for all 25 racers with steer/brake/boost response.*
   - [x] *1C: Overhaul visual steering animation (no control/physics change) and energy binder animations.*
2. [ ] *Part 2: Audio*
   - [ ] *2A: Improve all sound effects (drives, afterburner, binder, impacts, signals, ambience, valves, menu).*
3. [ ] *Part 3: Release*
   - [ ] *3A: Run full release checks, both builds, update docs and publish final verified receipt.*

## DETAILS

### CURRENT PART/STEP

**Step:** 2A

**Status:** `PENDING_CHECKS`

Upgraded the full Web Audio stack while preserving all peak ceilings (`0.47` split / `0.91` solo), `boostAlarmLevel`/`boostAlarmVoice` curves, splitscreen seat routing and `testStand` timing. Added 4 decorrelated noise buffers (`white`, `pink`, `brown`, `crackle`), `saturator`, `nyq`/`safePan`, shared `PeriodicWave` timbres, stereo pan-swept `ping`/`burst`, and a 3-tap diffused tunnel/canyon return in `audioKit.ts`. Upgraded `driveAudio.ts` (saturated combustion + sub-harmonic growl, audible compressor whine, stereo steering/airbrake flap buffet, crackling energy binder bed, repulsor hover hum, 3-band turbulent jet afterburner, steam/weld effects), `raceCues.ts` (harmonic signals with strictly mono countdown, multi-mode metallic/sub/scrape/debris impacts, shockwave explosions, rolling thunder, high-voltage field zaps, true pan-sweeping Doppler fly-bys/rolls, nozzle-iris ignition/wastegate/misfire/brake/repair/zero-G valves), `ambientAudio.ts` (hull wind, surface resonance, two-band slide, 3-layer rain, dual-formant howling wind, bubbling vents, sub-thump rotors, richer wildlife), `audio.ts` (dual-partial boost alarm) and `useMenuAudio.ts` (tactile cockpit switch clicks). Pending post-push checks.

### NEXT STEP

Run `npx tsc --noEmit -p .`, `ONLY='sound:'`, `ONLY='alarm:'` and the 24/44.1/48 kHz Node audio-graph contract probe on the verified pushed SHA.

### LAST CHANGES

#### FILES

- **`src/game/audioKit.ts`** (2A): Add pink/brown/crackle noise buffers, `saturator`, `nyq`, `safePan`, pan-sweeping `ping`/`burst`, harmonic waves and 3-tap diffused echo return.
- **`src/game/soundDesign.ts`** (2A): Add per-surface `toneHz`, `toneGain` and `kind` timbre metadata to `groundVoice`.
- **`src/game/driveAudio.ts`** (2A): Add saturated sub-harmonic growl, stronger compressor whine, stereo flap/airbrake buffet, crackling energy binder bed, repulsor hum and 3-band turbulent afterburner.
- **`src/game/ambientAudio.ts`** (2A): Upgrade wind/wash/slide, rival Doppler traffic, 3-layer rain, dual-formant wind, vents, rotors, crawlers and wildlife.
- **`src/game/raceCues.ts`** (2A): Upgrade signals, layered impacts, explosions, thunder, field zaps, pan-sweeping fly-bys/rolls and all 6 valve transitions.
- **`src/game/audio.ts`** (2A): Enrich `makeBoostAlarm` with a soft secondary fifth harmonic while keeping rate/pitch/gain formulas intact.
- **`src/ui/useMenuAudio.ts`** (2A): Upgrade menu clicks with crisp switch transients and harmonic confirms for standard, back and racer-select buttons.
- **`tools/ci/unit.ts`** (2A): Extend `sound:` `groundVoice` test for noise `kind` and `toneGain` bounds.

- **`src/game/rotor.ts`** (1C): Add `SteerRig` second-order visual steering solver.
- **`src/game/pilotMotion.ts`** (1C): Sharper differential lever throw, apex look, torso lean and boost/brake G-pitch.
- **`src/game/podAssembly.ts`** (1C): Bump `BINDER_PTS` to 26 with `aPlane` attribute (keep 0.4 m width); extend rival `moveCables` with Z stagger.
- **`src/game/podMaterials.ts`** (1C): Rebuild `boltLook`, `binderMaterial`, `sharedOpponentBinderMaterial` and matrix-locked flexing `cableFlexMaterial`.
- **`src/game/podModel.ts`** (1C): Drive hero and rival bank articulation, nozzle/flame gimbal, exterior cockpit yaw/roll, binder boost/instability and cable flex matrices.
- **`src/game/showroom.ts`** (1C): Sync showroom binder light flicker and gentle steering sway with the new animation.
- **`tools/ci/pods-baseline.json`** (1C): Update golden binder triangle counts (`pods-shapes.json` and `podHulls.json` unchanged).
- **`tools/ci/unit.ts`** (1C): Add `steering anim:` regression test covering `SteerRig` and binder `aPlane`.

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

- 1C (`f853b2d1996cd0c2183e741322865698c6f920ca`): `tsc --noEmit`, 25-pod audit, `steering anim:` (1), `Voltspire:` (2), `Quadra Lumber` (1), `control cables:` (1), `structure:` (7), `exhaust:` (2), `steering:` (2), `nozzle:` (1) passed.
- 1B (`4ab7f8d16cb33d6745c31e57bbcb2bcad9f47e5d`): `tsc --noEmit`, 25-pod audit (new baseline & hulls), `servos:` (4), `heat:` (2), `Treffermarken:` (2), `Bruchteile:` (11), `overheads` (1), `tunnel ceiling` (3) passed.
- 1A (`e519b33d9aaa0d69b0b1d0ca09f18431db4600dd`): `tsc --noEmit`, `nozzle:` (1) and `rotors:` (2) unit checks, and 25-pod audit passed.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-20T20:55Z | 2A | `THIS` | `tsc`, `ONLY='sound:'`, `ONLY='alarm:'`, Node audio-graph probe (24/44.1/48 kHz) | PENDING | Run after remote SHA verification. |
| 2026-12-20T20:51Z | 1C | `f853b2d1996cd0c2183e741322865698c6f920ca` | `tsc`, `check:pods`, `steering anim:`, `Voltspire:`, `Quadra Lumber`, `control cables:`, `structure:`, `exhaust:`, `steering:`, `nozzle:` | PASS | Typecheck clean; all 25 pods passed audit; 18 focused unit checks passed. |
| 2026-12-20T20:44Z | 1B | `4ab7f8d16cb33d6745c31e57bbcb2bcad9f47e5d` | `tsc`, `check:pods`, `servos:`, `heat:`, `Treffermarken:`, `Bruchteile:`, `overheads`, `tunnel ceiling` | PASS | Typecheck clean; all 25 pods passed audit; 23 focused unit checks passed. |
| 2026-12-20T20:34Z | 1A | `e519b33d9aaa0d69b0b1d0ca09f18431db4600dd` | `npx tsc --noEmit -p .`, `ONLY='nozzle:'`, `ONLY='rotors:'`, `npm run check:pods` | PASS | Typecheck clean; 3 focused units passed; all 25 pods passed baseline, hull and budget audit. |
| 2026-12-20T20:28Z | 1A | `7e206345cdf86d5473c1695876ddc99ea1f40c7c` | Baseline `tsc`, `check:unit`, `check:pods`, `sim.mjs`, `check:net` | PASS | 364 unit checks, 25 pods, 17 tracks, relay net check passed. |

## PROBLEMS/LIMITS

- No Chromium/GPU or audio playback device in this sandbox; visual inspection and real-device listening remain for the user.
- Full `npm run check` takes ~4-5 min in this sandbox due to the 364-test unit suite; run focused `ONLY=` checks per step and the full suite in 3A.

## COMMITS

- **`THIS`:** 2A: Upgrade all race, drive, ambient, valve, cue and menu sound effects.
- **`b28d6c3cb7af5e43a0ddae781797e01cc98b748f`:** 1C receipt: Verify visual steering animation and energy binder on `f853b2d1996cd0c2183e741322865698c6f920ca`.
- **`f853b2d1996cd0c2183e741322865698c6f920ca`:** 1C: Overhaul visual steering animation (no physics change) and energy binder plasma shaders.
- **`a4df6c684a9d2d2383dd9a4f5b38abecedd5eac4`:** 1B receipt: Verify sculpted flaps, rams, hulls and tunnel clearance on `4ab7f8d16cb33d6745c31e57bbcb2bcad9f47e5d`.
- **`4ab7f8d16cb33d6745c31e57bbcb2bcad9f47e5d`:** 1B: Rebuild sculpted flaps and telescoping hydraulic rams for all 25 racers with steer/brake/boost response.
- **`38c41be02169fa5fc2a6ad49367084c373e340cb`:** 1A receipt: Verify nozzle contraction and 25-pod audit on `e519b33d9aaa0d69b0b1d0ca09f18431db4600dd`.
- **`e519b33d9aaa0d69b0b1d0ca09f18431db4600dd`:** 1A: Contract nozzle petals progressively under throttle and boost.
