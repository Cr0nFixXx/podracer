# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `Codex_dev` at `c19a821f6ed121a40d9e76c0d473587eb656d9dc`

**Session Branch:** `01a281b2-5732-7ad7-82f0-d192c29ff814_Codex`

**Last Successful Commit:** `640f9e854287f71f4901feab683d0ec1725e4816`

**Remote:** `origin`

**Pull Request:** Not opened. Only the session branch is authorized. No merge.

## TASK DESCRIPTION

**Session Number:** 1

**Goal:** Bring the original viewer racer into the game as Cinder CX-32. Make the current documentation usable again.

**Scope and exclusions:** Keep CODEX-01, its saves, all previous racer IDs and the driving limits intact. [Previous session](docs/verlauf/2026-12-23-codex-05-state.md) merged in PR #23.

**Acceptance criteria:** A distinct 26th racer in selection, hangar, player and opponent builds. Active docs reflect the code; TODO contains only open work, no player test requests.

**Required checks:** Focused units, stock render, hull and budget audit, browser probes, documentation checks, npm run check, build:web, harness:build, build.

## TODO PROGRESS LIST

1. [x] *Part 1: Cinder CX-32*
   - [x] *1A: Port the viewer geometry and integrate the racer with gameplay, previews and tests.*
2. [ ] *Part 2: Documentation*
   - [ ] *2A: Archive dated material and verify active guides, rules and backlog against the implementation.*

## DETAILS

### CURRENT PART/STEP

**Step:** 1A

**Status:** `VERIFIED`

Cinder CX-32 is selectable as racer 26. All previous models retain their render counts, collision shapes and measured hulls.

### NEXT STEP

2A: Reconcile the active guides and TODO against the checked source. Preserve the old entries in docs/verlauf/.

### LAST CHANGES

#### FILES

- `src/game/cinder.ts`, `podCockpits.ts` and the game registries: two 32-blade compressors, Yara Venn, lights, flaps, drive voice, nozzle, damage, distant silhouette.
- `src/assets/lineup/cinder.webp`, `src/game/podHulls.json`, `tools/ci/pods-*.json`: stock render, measured hull, collision and rendering baselines.
- `tools/ci/unit.ts`: separate identity, assemblies, binder colour and both saved seats.
- `STATE.md`, `docs/verlauf/2026-12-23-codex-05-state.md`: start this task and preserve the prior receipt.

#### COMPLETED STEPS

- 1A `640f9e854287f71f4901feab683d0ec1725e4816`: stock and damaged models, roster, profiles, kit geometry and Oovo IV drive verified.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-23T11:36Z | 1A | `640f9e854287f71f4901feab683d0ec1725e4816` | Chromium WebGPU + WebGL2, track 6, plough_2566_0_93_1_1_0_1 | PASS | Player cinder, 7 rivals, 131 m/s, boost pressure 0.995 on both. |
| 2026-12-23T11:34Z | 1A | `640f9e854287f71f4901feab683d0ec1725e4816` | Chromium statsAll and show(25) on both APIs, menu and garage | PASS | Each matched all 26 rows. Five window sizes, independent seats, saved choice and wraparound. |
| 2026-12-23T11:32Z | 1A | `640f9e854287f71f4901feab683d0ec1725e4816` | npm run harness:build, npm run check | PASS | 401 units, 26 models, all 17 tracks, relay HTTP 200. |
| 2026-12-23T11:16Z | 1A | `c19a821f6ed121a40d9e76c0d473587eb656d9dc` | npm run build:web, harness:build, check | PASS | Baseline: 399 units, 25 models, 17 tracks, relay HTTP 200. |

## PROBLEMS/LIMITS

- Browser checks use software graphics, not hardware performance measurements.

## COMMITS

- **`THIS`:** 1A receipt: Record gameplay and rendering checks.
- **`640f9e854287f71f4901feab683d0ec1725e4816`:** 1A: Port Cinder CX-32 into the race assembly and roster.
- **`d9196abe7ba93d3e2e755d2c0f41f1eb0845ed65`:** 1A: Pin the requested base and record the verified baseline.
