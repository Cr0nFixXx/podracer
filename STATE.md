# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `arena_dev` at `7e206345cdf86d5473c1695876ddc99ea1f40c7c`

**Session Branch:** `01a281b5-87cc-7263-9173-c82f47dece38_gemini`

**Last Successful Commit:** `a56537d56dd91d53a9d0c54d9650e6cafc6952f4`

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
2. [x] *Part 2: Audio*
   - [x] *2A: Improve all sound effects (drives, afterburner, binder, impacts, signals, ambience, valves, menu).*
3. [x] *Part 3: Release*
   - [x] *3A: Run full release checks, both builds, update docs and publish final verified receipt.*

## DETAILS

### CURRENT PART/STEP

**Step:** 3A

**Status:** `FINAL_REVIEW`

All requested code changes (1A nozzles, 1B 25-racer sculpted flaps and telescoping hydraulic rams, 1C visual steering and energy binder animations, 2A full audio overhaul) are published and verified on `a56537d56dd91d53a9d0c54d9650e6cafc6952f4`. This commit updates only documentation and state. [Release report](docs/verlauf/2026-12-20-klappen-animation-und-audio.md).

### NEXT STEP

On a real GPU/audio device, inspect the 25 racers' flaps/nozzles/binders in the hangar (**Triebwerk testen**) and a race, and run `soundProbe(24000 / 44100 / 48000)` plus `alarmProbe` in `tools/harness/out/game.html`. No PR or merge without explicit permission.

### LAST CHANGES

#### FILES

- **`docs/verlauf/2026-12-20-klappen-animation-und-audio.md`** & **`docs/verlauf/README.md`** (3A): Record full task changes, measurements, checks and untested limits.
- **`HANDOFF.md`** & **`TODO.md`** (3A): Update next step, git state and real-device check item.
- **`docs/regeln/{pods,physik-steuerung,umwelt}.md`** (3A): Update dated rules for convergent nozzles, sculpted flaps/rams, visual-only `SteerRig` and new audio layers.
- **`STATE.md`** (3A): Record 2A and 3A PASS results against `a56537d56dd91d53a9d0c54d9650e6cafc6952f4` and move to `FINAL_REVIEW`.
- **`src/game/{audioKit,soundDesign,driveAudio,ambientAudio,raceCues,audio}.ts`**, **`src/ui/useMenuAudio.ts`**, **`tools/ci/unit.ts`** (2A): Full audio overhaul and `groundVoice` timbre checks.
- **`src/game/{rotor,pilotMotion,podAssembly,podMaterials,podModel,showroom}.ts`**, **`tools/ci/{pods-baseline.json,unit.ts}`** (1C): Visual steering articulation and energy binder plasma overhaul.
- **`src/game/{podFlaps,rotor,podParts,podAssembly,podMaterials,podModel}.ts`**, **`src/game/podHulls.json`**, **`tools/ci/{pods.ts,pods-baseline.json,unit.ts}`** (1B): 25 individual sculpted flaps and GPU-telescoping rams.
- **`src/game/{rotor,podMaterials,podModel}.ts`**, **`tools/ci/unit.ts`**, **`docs/verlauf/2026-12-20-codex-02-state.md`** (1A): Convergent nozzle contraction and archived prior state.

#### COMPLETED STEPS

- 3A (`a56537d56dd91d53a9d0c54d9650e6cafc6952f4`): Full `npm run check` (367 units, 25 pods, 17 tracks, `check:net`), `npm run build:web` (92 files), `npm run build` (`dist/index.html` 27,414,587 bytes), `npm run harness:build` passed.
- 2A (`a56537d56dd91d53a9d0c54d9650e6cafc6952f4`): `sound:` (5), `alarm:` (4), `tsc --noEmit` and Node Web Audio contract probe (24/44.1/48 kHz, 29,382 nodes, 87,777 param ops) passed.
- 1C (`f853b2d1996cd0c2183e741322865698c6f920ca`): `tsc --noEmit`, 25-pod audit and 18 focused steering/binder/cable/structure/nozzle unit checks passed.
- 1B (`4ab7f8d16cb33d6745c31e57bbcb2bcad9f47e5d`): `tsc --noEmit`, 25-pod audit (baseline + hulls) and 23 focused flap/heat/break/overhead/tunnel-ceiling unit checks passed.
- 1A (`e519b33d9aaa0d69b0b1d0ca09f18431db4600dd`): `tsc --noEmit`, `nozzle:` (1) and `rotors:` (2) unit checks, and 25-pod audit passed.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-20T21:02Z | 3A | `a56537d56dd91d53a9d0c54d9650e6cafc6952f4` | `npm run build:web`, `npm run build`, `npm run harness:build`, `npm run check` | PASS | 92 web files; `dist/index.html` 27414587 bytes; harness built; 367 units, 25 pods, 17 tracks (boonta 123 m/s unchanged), relay HTTP 200 passed. |
| 2026-12-20T20:57Z | 2A | `a56537d56dd91d53a9d0c54d9650e6cafc6952f4` | `ONLY='sound:'`, `ONLY='alarm:'`, Node Web Audio contract probe (24/44.1/48 kHz) | PASS | 5 sound and 4 alarm units passed; 29382 nodes and 87777 AudioParam ops valid, zero NaN/Nyquist violations, ceilings and DC bounds ok. |
| 2026-12-20T20:51Z | 1C | `f853b2d1996cd0c2183e741322865698c6f920ca` | `tsc`, `check:pods`, `steering anim:`, `Voltspire:`, `Quadra Lumber`, `control cables:`, `structure:`, `exhaust:`, `steering:`, `nozzle:` | PASS | Typecheck clean; all 25 pods passed audit; 18 focused unit checks passed. |
| 2026-12-20T20:44Z | 1B | `4ab7f8d16cb33d6745c31e57bbcb2bcad9f47e5d` | `tsc`, `check:pods`, `servos:`, `heat:`, `Treffermarken:`, `Bruchteile:`, `overheads`, `tunnel ceiling` | PASS | Typecheck clean; all 25 pods passed audit; 23 focused unit checks passed. |
| 2026-12-20T20:34Z | 1A | `e519b33d9aaa0d69b0b1d0ca09f18431db4600dd` | `tsc`, `nozzle:`, `rotors:`, `check:pods` | PASS | Typecheck clean; 3 focused units passed; all 25 pods passed baseline, hull and budget audit. |
| 2026-12-20T20:28Z | 1A | `7e206345cdf86d5473c1695876ddc99ea1f40c7c` | Baseline `tsc`, `check:unit`, `check:pods`, `sim.mjs`, `check:net` | PASS | 364 unit checks, 25 pods, 17 tracks, relay net check passed. |

## PROBLEMS/LIMITS

- No Chromium/GPU or audio playback device in this sandbox; `statsAll()`, browser `soundProbe`, `alarmProbe`, visual inspection and real-device listening remain for the user.
- `src/game/podHulls.json` updated (8 lines, tighter `elana` chevron flap contour); `tools/ci/pods-shapes.json` and `src/game/physics.ts` remain untouched.

## COMMITS

- **`THIS`:** 3A: Release documentation, updated area rules and final verification receipt for `a56537d56dd91d53a9d0c54d9650e6cafc6952f4`.
- **`a56537d56dd91d53a9d0c54d9650e6cafc6952f4`:** 2A: Upgrade all race, drive, ambient, valve, cue and menu sound effects.
- **`b28d6c3cb7af5e43a0ddae781797e01cc98b748f`:** 1C receipt: Verify visual steering animation and energy binder on `f853b2d1996cd0c2183e741322865698c6f920ca`.
- **`f853b2d1996cd0c2183e741322865698c6f920ca`:** 1C: Overhaul visual steering animation (no physics change) and energy binder plasma shaders.
- **`a4df6c684a9d2d2383dd9a4f5b38abecedd5eac4`:** 1B receipt: Verify sculpted flaps, rams, hulls and tunnel clearance on `4ab7f8d16cb33d6745c31e57bbcb2bcad9f47e5d`.
- **`4ab7f8d16cb33d6745c31e57bbcb2bcad9f47e5d`:** 1B: Rebuild sculpted flaps and telescoping hydraulic rams for all 25 racers with steer/brake/boost response.
- **`38c41be02169fa5fc2a6ad49367084c373e340cb`:** 1A receipt: Verify nozzle contraction and 25-pod audit on `e519b33d9aaa0d69b0b1d0ca09f18431db4600dd`.
- **`e519b33d9aaa0d69b0b1d0ca09f18431db4600dd`:** 1A: Contract nozzle petals progressively under throttle and boost.
