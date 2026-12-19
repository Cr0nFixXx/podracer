# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `01a279d0-a348-7f10-b551-298310457dbd_Codex-06` at `69991cb4d7785c57cdf695c9c76db84fe0126ee4`

**Session Branch:** `01a279d0-a348-7f10-b551-298310457dbd_Codex-07`

**Last Successful Commit:** `none`

**Remote:** `origin`

**Pull Request:** Stacked after PR 11. Open for review, no automatic merge.

## TASK DESCRIPTION

**Session Number:** 2

**Goal:** Repair volcano and night rendering, improve hangar controls, machinery, damage and exhaust, and expand the race environments, especially Oovo IV.

**Scope and exclusions:** Preserve the existing 22 racers, saves, inputs and course identities. Original models only. No force push or base changes. Previous [skill log](docs/verlauf/2026-12-19-skill-state.md).

**Acceptance criteria:** Reproduce the visual fixes in the game, validate mechanics and clearance, verify all tracked steps in this branch, and deliver the offline and web builds.

**Required checks:** Post-push focused tests per step, TypeScript, headless game harness, gamepad probe, pod audit, all tracks, network relay and both Vite builds. No hardware benchmark in this sandbox.

## TODO PROGRESS LIST

1. [ ] *Part 1: Graphics regressions*
   - [ ] *1A: Restore opaque volcano terrain and remove night speckles at their source*
2. [ ] *Part 2: Hangar and racers*
   - [ ] *2A: Rotate the hangar model with a gamepad*
   - [ ] *2B: Build larger model-specific control leaves and widen turbine spacing*
   - [ ] *2C: Expand crush physics, eject components and retain settled debris*
   - [ ] *2D: Improve exhaust visibility, fine sparks and heat refraction*
3. [ ] *Part 3: Worlds and tracks*
   - [ ] *3A: Refine foliage silhouettes and restore visible multi-level traffic*
   - [ ] *3B: Build a drive-through Oovo prison complex and richer asteroid field*
   - [ ] *3C: Increase track relief, parallax and non-colliding scree*
4. [ ] *Part 4: Release validation*
   - [ ] *4A: Verify both builds, race probes, model audit and simulation*

## DETAILS

### CURRENT PART/STEP

**Step:** 1A

**Status:** `PENDING_CHECKS`

Remove the floating cockpit strobe and reduce volcanic terrain sampler pressure.

### NEXT STEP

Run Night, cockpit and lava checks, TypeScript, WebGPU Magma and WebGL2 Ashfall on the published revision.

### LAST CHANGES

#### FILES

- 1A: `src/game/Game.ts`, `src/game/lights.ts`, `src/game/terrainMaterial.ts`, `tools/ci/unit.ts`: Remove the floating cockpit strobe and reduce volcanic terrain sampler pressure.
- **`STATE.md`**: New release checklist; archived the skill log in `docs/verlauf/2026-12-19-skill-state.md`.

#### COMPLETED STEPS

- No implementation steps verified yet.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-19 02:26 | 1A | `THIS` | Night, cockpit and lava checks, TypeScript, WebGPU Magma and WebGL2 Ashfall | PENDING | Run after verified push. |

## PROBLEMS/LIMITS

- GPU probes use software adapters. Physical controller feel, frame times and full-detail play on real GPUs require device checks.

## COMMITS

- **`THIS`:** 1A: Remove the floating cockpit strobe and reduce volcanic terrain sampler pressure
- **`d1121bd`:** Plan: Pin the open PR base and preserve the previous state.
