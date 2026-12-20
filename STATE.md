# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `arena` at `6ce5508b470debe992e94c7e947ed4678d27004b`

**Session Branch:** `01a27797-6ac0-7995-9948-72b93020951f_gemini-02`

**Last Successful Commit:** `23d75b7aee24e273363e91dd099ff730e61cf3c1`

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
   - [x] *1A: Flaggschiff-Podracer Varden IV (Oovo IV, Triebwerk `warden`) integrieren*
   - [x] *1B: Zwei weitere eigene Podracer Helion S-8 (`helix`) und Korsak M-6 (`mandible`) integrieren*
   - [ ] *1C: Showroom-Porträts (1496x1056 WebP), Sichtprüfung und Hangar-Layout (25 Racer) abschließen*
2. [ ] *Part 2: Soundeffekte*
   - [ ] *2A: Sämtliche Soundeffekte in `audio.ts` und `Game.ts` überarbeiten und per Unit-Test sowie OfflineAudioContext prüfen*
3. [ ] *Part 3: Abschlussprüfung und Dokumentation*
   - [ ] *3A: Vollständige Release-Checks, beide Builds, Browser-Prüfung und Projektdokumentation abschließen*

## DETAILS

### CURRENT PART/STEP

**Step:** 1B

**Status:** `VERIFIED`

Helion S-8 (`helion`, `helix`) and Korsak M-6 (`korsak`, `mandible`) are integrated and verified on `23d75b7aee24e273363e91dd099ff730e61cf3c1` (25 racers total; all 22 original pods and `varden` unchanged; `helion` 46/94 232 Ultra, `korsak` 47/87 696 Ultra; cockpit sightlines clear across q1–q3 for all 3 new racers).

### NEXT STEP

Implement step 1C: install headless Chromium/Puppeteer in `/var/tmp/t`, render transparent 1496x1056 WebP factory showroom portraits `src/assets/lineup/{varden,helion,korsak}.webp` plus multi-angle/damage inspection shots, fix any visual defects found, and verify the 25-racer Hangar layout.

### LAST CHANGES

#### FILES

- **`src/game/podForge.ts`** (1B): Add `helix` and `mandible` engine builders and extents alongside `warden`.
- **`src/game/data.ts`**, **`src/game/podParts.ts`**, **`src/game/podLayouts.ts`**, **`src/game/podDamage.ts`**, **`src/game/podAssembly.ts`**, **`src/game/podCockpits.ts`** (1B): Register Helion S-8 and Korsak M-6, pilots Lyra Vex and Vorg Krenn, control-leaf plans, layouts, damage models, far LODs, bank spacing and cockpits.
- **`src/game/podHulls.json`**, **`tools/ci/pods-baseline.json`**, **`tools/ci/pods-shapes.json`**, **`tools/ci/unit.ts`** (1B): Measured hulls/baselines/shapes for `helion` and `korsak`; add `cockpit sight:` and `Helion S-8:` dual-binder tests.
- **`src/game/podForge.ts`** (1A): New material-free builder for `warden` engine and `forgeExtents`.
- **`src/game/data.ts`**, **`src/game/podEngines.ts`**, **`src/game/podParts.ts`**, **`src/game/podLayouts.ts`**, **`src/game/podDamage.ts`**, **`src/game/podAssembly.ts`**, **`src/game/podCockpits.ts`** (1A): Register Varden IV, pilot Korr Tane, `warden` style, control-leaf plan, layout, damage model, far LOD, bank spacing and cockpit.
- **`src/game/settings.ts`**, **`src/ui/screens.tsx`** (1A): Default fresh profiles to `varden` (returning saves preserved); compact 19 px hangar racer rows.
- **`src/game/podHulls.json`**, **`tools/ci/pods-baseline.json`**, **`tools/ci/pods-shapes.json`**, **`tools/ci/unit.ts`** (1A): Measured hull/baseline/shape for `varden` only; extend `ARENA_PODS`, kit and fresh-profile tests.
- **`docs/verlauf/2026-12-19-vulkanwelt-oovo-state.md`** (Plan): Archived previous completed `STATE.md`.
- **`STATE.md`** (1A): Record 1A checkpoint and pending checks.

#### COMPLETED STEPS

- **1B** (`23d75b7aee24e273363e91dd099ff730e61cf3c1`): Helion S-8 (`helix`, Ultra 46/94 232, kit 50/110 736, far 3/852, hull 96 corners) and Korsak M-6 (`mandible`, Ultra 47/87 696, kit 51/104 200, far 3/684, hull 116 corners) verified after fixing Helion's winch-prong sightline from `7a1c354`. All 25 pods passed audit; `cockpit` (14), `new racers:` (4), `Helion S-8:` (1), `control cables:` (1), `Bruchteile:` (11) passed; remaining suites incl. `tunnel ceiling` (3) and `overheads` (1) passed on identical hulls at `7a1c354`.
- **1A** (`93d1840abbdd77f117100e4a3cb82b2e1ddfe7f2`): Varden IV (`warden`) integrated and verified. Typecheck clean, pod audit passed for all 23 racers (Ultra 47/121 292, kit max 51/137 796, rival q2 38/21 332, far 3/696, wide 0.27, hull 0.00/0.03), and 74 focused unit checks passed across 14 suites including `tunnel ceiling` and `overheads`.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-20 03:06 | 1B | `23d75b7aee24e273363e91dd099ff730e61cf3c1` | `npx tsc --noEmit -p .`, `npm run check:pods`, `ONLY=` `cockpit`, `control cables:`, `new racers:`, `Helion S-8:`, `Bruchteile:` | PASS | Typecheck clean; all 25 pods passed audit (hull 0.00/0.03); 31 affected unit checks passed (new racers 4, Helion S-8 1, cockpit 14, cables 1, Bruchteile 11). |
| 2026-12-20 03:01 | 1B | `7a1c35473a43bf31d54073b40bdaba3c8c4cad28` | `npx tsc --noEmit -p .`, `npm run check:pods`, focused `check:unit` (15 suites) | FAIL | Typecheck clean, all 25 pods passed audit, 75/76 unit checks passed (incl. `tunnel ceiling` 3, `overheads` 1, `Helion S-8:` 1); 1 failed: `cockpit sight:` `helion` outlet at `-0.22` clipped `steel` winch cheek at `ckLocal (±0.68, 0.23, 1.26)`. |
| 2026-12-20 02:47 | 1A | `93d1840abbdd77f117100e4a3cb82b2e1ddfe7f2` | `npx tsc --noEmit -p .`, `npm run check:pods`, focused `check:unit` (14 suites) | PASS | Typecheck clean; 23 pods passed (varden 47/121292 Ultra, 51/137796 kit, wide 0.27, hull 0.00/0.03); 74 focused unit checks passed (new racers 4, cockpit 13, rotors 2, cables 1, kit 6, Schadensmodell 4, Bruchteile 11, servos 3, Treffermarken 2, profile 13, structure 7, alarm 4, tunnel ceiling 3, overheads 1). |
| 2026-12-20 02:34 | base | `6ce5508b470debe992e94c7e947ed4678d27004b` | `npx tsc --noEmit -p .`, `npm run check:pods`, `npm run check:net` | PASS | Typecheck clean (15.7 s), 22 pods ok (19.2 s), relay passed (HTTP 404 before `build/`). |

## PROBLEMS/LIMITS

- 1B at `7a1c354`: `cockpit sight:` caught Helion S-8's `cableWinches` steel reel-cheek at `ckLocal (±0.68, 0.23, 1.26)` blocking the lowered engine outlet (`-0.22 m`). Fixed by moving the forward prongs and anchors to `(±0.88, 0.08, 1.32)` without altering the test or hull.
- Remote already has `01a27797-6ac0-7995-9948-72b93020951f_gemini` and `_Codex`; using unique `01a27797-6ac0-7995-9948-72b93020951f_gemini-02` from `arena` without touching other branches.
- Sandbox has 2 CPUs, 1.9 GiB RAM, no GPU and no speakers; full `npm run check` exceeds 240 s (use 600 s timeout). Audio is verified via `OfflineAudioContext` measurements; subjective loudness/timbre on real speakers and real-GPU FPS remain user device checks.

## COMMITS

- **`THIS`:** 1B receipt: record verified checks for Helion S-8 and Korsak M-6 (`23d75b7`).
- **`23d75b7aee24e273363e91dd099ff730e61cf3c1`:** 1B fix: lower and widen Helion S-8 winch prongs to clear cockpit sightline.
- **`7a1c35473a43bf31d54073b40bdaba3c8c4cad28`:** 1B: add Helion S-8 (helix) and Korsak M-6 (mandible) podracers with hulls, baselines and tests.
- **`669258e2ebce2d85fda3907db16a2056918feb00`:** 1A receipt: record verified checks for Varden IV (`93d1840`).
- **`93d1840abbdd77f117100e4a3cb82b2e1ddfe7f2`:** 1A: add flagship Oovo IV podracer Varden IV (warden) with measured hull and baseline.
- **`216ec26834bcff09dea7d7957aa71234f0715c95`:** Plan: archive prior state and start session branch for 3 new racers and full audio overhaul.
