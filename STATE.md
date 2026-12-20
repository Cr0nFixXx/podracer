# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `arena` at `6ce5508b470debe992e94c7e947ed4678d27004b`

**Session Branch:** `01a27797-6ac0-7995-9948-72b93020951f_gemini-02`

**Last Successful Commit:** `none`

**Remote:** `origin`

**Pull Request:** Not opened. Commit and push to the session branch are authorized; PR creation and merge into `arena` are not authorized by the prompt.

## TASK DESCRIPTION

**Session Number:** 1

**Goal:** Add the flagship Oovo IV twin-engine Podracer (Varden IV) first, design two additional from-scratch futuristic mechanical Star Wars Podracers (Helion S-8 and Korsak M-6) with full native integration and showroom portraits, and overhaul all procedural sound effects in the game.

**Scope and exclusions:** Keep all 22 existing racers, their IDs, physics shapes, saved profiles, tracks and controls intact. No number plates on pods, no film grain, no excessive bloom. Never edit `package.json` or `vite.config.ts` by hand. Never push to `arena` or reuse colliding branch `01a27797-6ac0-7995-9948-72b93020951f_gemini`. Prior completed state archived in `docs/verlauf/2026-12-19-vulkanwelt-oovo-state.md`.

**Acceptance criteria:** 25 playable racers (3 new unique engine styles, cockpits, pilots, layouts, damage models, far-LOD silhouettes, control leaves, measured hulls, transparent 1496x1056 WebP showroom frames, hangar list fits 1280x720 without scrolling or shrinking). All sound effects in `src/game/audio.ts` and `src/game/Game.ts` upgraded (per-style twin-turbine synthesis, binder hum, boost/overheat, airbrake, surface-aware wake/slide, repair, impacts, part-break, explosions, field zap, gate slam, Doppler rivals/flyby, weather, biome ambience incl. Oovo IV drone, wildlife, race cues, stereo reverb/echo) while keeping splitscreen/online/pause and boost-alarm contracts intact.

**Required checks:** Per-step focused checks (`tsc`, `check:pods`, relevant `ONLY=` unit checks) after verified push; headless Chromium visual inspection of all 3 new pods, hangar fit check, `palarm.mjs` and `OfflineAudioContext` audio probe; final `npm run check` (tsc, unit, pods, 17-track sim, net), `npm run build`, and `npm run build:web`.

## TODO PROGRESS LIST

1. [ ] *Part 1: Neue Podracer (22 -> 25 Racer)*
   - [ ] *1A: Flaggschiff-Podracer Varden IV (Oovo IV, Triebwerk `warden`) integrieren*
   - [ ] *1B: Zwei weitere eigene Podracer Helion S-8 (`helix`) und Korsak M-6 (`mandible`) integrieren*
   - [ ] *1C: Showroom-Porträts (1496x1056 WebP), Sichtprüfung und Hangar-Layout (25 Racer) abschließen*
2. [ ] *Part 2: Soundeffekte*
   - [ ] *2A: Sämtliche Soundeffekte in `audio.ts` und `Game.ts` überarbeiten und per Unit-Test sowie OfflineAudioContext prüfen*
3. [ ] *Part 3: Abschlussprüfung und Dokumentation*
   - [ ] *3A: Vollständige Release-Checks, beide Builds, Browser-Prüfung und Projektdokumentation abschließen*

## DETAILS

### CURRENT PART/STEP

**Step:** 1A

**Status:** `PENDING_CHECKS`

Added flagship Oovo IV twin-engine racer Varden IV (`varden`, pilot Korr Tane `kor`, engine style `warden`) in new module `src/game/podForge.ts` with triple forward-swept armored intake scoops, dual-stage 24-blade axial compressor, exposed 12-can combustor waist, detachable louvered radiator shrouds, twin canted aft fins, lunar skids, custom armored gondola cockpit with detachable V-tail pack, far-LOD silhouette, unique control-leaf plan, `bankSpacing` 0.22, measured hull and audit baselines (all 22 prior pods unchanged). Fresh profiles start in `varden` while existing saves keep their racer; hangar list rows tightened to 19 px for up to 25 racers. Post-push checks remain to prove.

### NEXT STEP

Verify the pushed SHA of 1A, then run `npx tsc --noEmit -p .`, `npm run check:pods` and the focused pod/profile/tunnel/overhead unit checks.

### LAST CHANGES

#### FILES

- **`src/game/podForge.ts`** (1A): New material-free builder for `warden` engine and `forgeExtents`.
- **`src/game/data.ts`**, **`src/game/podEngines.ts`**, **`src/game/podParts.ts`**, **`src/game/podLayouts.ts`**, **`src/game/podDamage.ts`**, **`src/game/podAssembly.ts`**, **`src/game/podCockpits.ts`** (1A): Register Varden IV, pilot Korr Tane, `warden` style, control-leaf plan, layout, damage model, far LOD, bank spacing and cockpit.
- **`src/game/settings.ts`**, **`src/ui/screens.tsx`** (1A): Default fresh profiles to `varden` (returning saves preserved); compact 19 px hangar racer rows.
- **`src/game/podHulls.json`**, **`tools/ci/pods-baseline.json`**, **`tools/ci/pods-shapes.json`**, **`tools/ci/unit.ts`** (1A): Measured hull/baseline/shape for `varden` only; extend `ARENA_PODS`, kit and fresh-profile tests.
- **`docs/verlauf/2026-12-19-vulkanwelt-oovo-state.md`** (Plan): Archived previous completed `STATE.md`.
- **`STATE.md`** (1A): Record 1A checkpoint and pending checks.

#### COMPLETED STEPS

- None verified yet.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-20 02:36 | 1A | `THIS` | `npx tsc --noEmit -p .`, `npm run check:pods`, focused `check:unit` (pods, cockpit, kit, damage, servos, profile, tunnel ceiling, overheads) | PENDING | Run after remote SHA verification. |
| 2026-12-20 02:34 | base | `6ce5508b470debe992e94c7e947ed4678d27004b` | `npx tsc --noEmit -p .`, `npm run check:pods`, `npm run check:net` | PASS | Typecheck clean (15.7 s), 22 pods ok (19.2 s), relay passed (HTTP 404 before `build/`). |

## PROBLEMS/LIMITS

- Remote already has `01a27797-6ac0-7995-9948-72b93020951f_gemini` and `_Codex`; using unique `01a27797-6ac0-7995-9948-72b93020951f_gemini-02` from `arena` without touching other branches.
- Sandbox has 2 CPUs, 1.9 GiB RAM, no GPU and no speakers; full `npm run check` exceeds 240 s (use 600 s timeout). Audio is verified via `OfflineAudioContext` measurements; subjective loudness/timbre on real speakers and real-GPU FPS remain user device checks.

## COMMITS

- **`THIS`:** 1A: add flagship Oovo IV podracer Varden IV (warden) with measured hull and baseline.
- **`216ec26834bcff09dea7d7957aa71234f0715c95`:** Plan: archive prior state and start session branch for 3 new racers and full audio overhaul.
