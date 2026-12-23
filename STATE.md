# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `Codex_dev` at `c19a821f6ed121a40d9e76c0d473587eb656d9dc`

**Session Branch:** `01a281b2-5732-7ad7-82f0-d192c29ff814_Codex`

**Last Successful Commit:** `none`

**Remote:** `origin`

**Pull Request:** Not opened. Only the session branch is authorized. No merge.

## TASK DESCRIPTION

**Session Number:** 1

**Goal:** Bring the original viewer racer into the game as Cinder CX-32. Make the current documentation usable again.

**Scope and exclusions:** Keep CODEX-01, its saves, all previous racer IDs and the driving limits intact. [Previous session](docs/verlauf/2026-12-23-codex-05-state.md) merged in PR #23.

**Acceptance criteria:** A distinct 26th racer in selection, hangar, player and opponent builds. Active docs reflect the code; TODO contains only open work, no player test requests.

**Required checks:** Focused units, stock render, hull and budget audit, browser probes, documentation checks, npm run check, build:web, harness:build, build.

## TODO PROGRESS LIST

1. [ ] *Part 1: Cinder CX-32*
   - [ ] *1A: Port the viewer geometry and integrate the racer with gameplay, previews and tests.*
2. [ ] *Part 2: Documentation*
   - [ ] *2A: Archive dated material and verify active guides, rules and backlog against the implementation.*

## DETAILS

### CURRENT PART/STEP

**Step:** 1A

**Status:** `IN_PROGRESS`

The requested base is clean. The old state belongs to a completed task. The viewer model source was preserved before cloning.

### NEXT STEP

Add the failing Cinder registration and turbine tests to `tools/ci/unit.ts`.

### LAST CHANGES

#### FILES

- `STATE.md`, `docs/verlauf/2026-12-23-codex-05-state.md`: start this task and preserve the prior receipt.

#### COMPLETED STEPS

- No implementation steps verified yet.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-23T11:16Z | 1A | `c19a821f6ed121a40d9e76c0d473587eb656d9dc` | npm run build:web, harness:build, check | PASS | Baseline: 399 units, 25 models, 17 tracks, relay HTTP 200. |

## PROBLEMS/LIMITS

- Browser checks use software graphics, not hardware performance measurements.

## COMMITS

- **`THIS`:** 1A: Pin the requested base and record the verified baseline.
