# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `Codex_dev` at `85da7bad32a8db46df6f98e60e23a78deeb8c966`

**Session Branch:** `01a281b2-5732-7ad7-82f0-d192c29ff814_Codex_planeten`

**Last Successful Commit:** `none`

**Remote:** `origin`

**Pull Request:** None. Only the session branch is authorized for publication. No merge.

## TASK DESCRIPTION

**Session Number:** 1

**Goal:** Rename the three planets to Mustafar, Baroonda and Ilum.

**Scope and exclusions:** Display names only. Preserve course names, track IDs, theme keys, saves and gameplay. [Previous work](docs/verlauf/2026-12-23-cinder-state.md) merged in PR #24.

**Acceptance criteria:** The planet filter, track labels and race titles agree for all six courses. All other game data matches the merged base.

**Required checks:** Focused catalogue test, exported-data comparison, Markdown links, offline menu, npm run check, harness:build, build:web, check:net and build.

## TODO PROGRESS LIST

1. [ ] *Part 1: Planet names*
   - [ ] *1A: Update the three themes and six track labels together and verify saved selections.*

## DETAILS

### CURRENT PART/STEP

**Step:** 1A

**Status:** `PENDING_CHECKS`

The six courses use the new display names. Local comparison and menu checks passed before publication.

### NEXT STEP

Verify the session SHA and run the focused catalogue test on the published revision.

### LAST CHANGES

#### FILES

- `src/game/data.ts`: theme names for loading and intro, planet fields for selection and filtering.
- `tools/ci/unit.ts`: exercise the six existing track IDs. Related test labels, source comments and design notes use the same names.
- `HANDOFF.md`, `docs/verlauf/` and `STATE.md`: preserve the previous receipt and identify the new task.

#### COMPLETED STEPS

- None verified yet.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-23T20:47Z | 1A | `THIS` | Catalogue, data diff, links, Chrome menu and release checks | PENDING | Verify the six labels, eight planets and unchanged best times. |

## PROBLEMS/LIMITS

- No changes to track geometry, graphics settings or the online protocol.

## COMMITS

- **`THIS`:** 1A: Rename the planets on the merged Codex_dev baseline.