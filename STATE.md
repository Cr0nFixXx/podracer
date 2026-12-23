# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `Codex_dev` at `85da7bad32a8db46df6f98e60e23a78deeb8c966`

**Session Branch:** `01a281b2-5732-7ad7-82f0-d192c29ff814_Codex_planeten`

**Last Successful Commit:** `926ee326c542c1520e4c5f6dc2d7b853364aa5da`

**Remote:** `origin`

**Pull Request:** None. Only the session branch is authorized for publication. No merge.

## TASK DESCRIPTION

**Session Number:** 1

**Goal:** Rename the three planets to Mustafar, Baroonda and Ilum.

**Scope and exclusions:** Display names only. Preserve course names, track IDs, theme keys, saves and gameplay. [Previous work](docs/verlauf/2026-12-23-cinder-state.md) merged in PR #24.

**Acceptance criteria:** The planet filter, track labels and race titles agree for all six courses. All other game data matches the merged base.

**Required checks:** Focused catalogue test, exported-data comparison, Markdown links, offline menu, npm run check, harness:build, build:web, check:net and build.

## TODO PROGRESS LIST

1. [x] *Part 1: Planet names*
   - [x] *1A: Update the three themes and six track labels together and verify saved selections.*

## DETAILS

### CURRENT PART/STEP

**Step:** 1A

**Status:** `FINAL_REVIEW`

Mustafar, Baroonda and Ilum are verified on the published game revision. [Course mapping](docs/verlauf/2026-12-23-planetennamen.md). This receipt changes only STATE.md.

### NEXT STEP

Review the session branch against `Codex_dev`. No PR or merge was requested.

### LAST CHANGES

#### FILES

- `src/game/data.ts`: theme names for loading and intro, planet fields for selection and filtering.
- `tools/ci/unit.ts`: exercise the six existing track IDs. Related test labels, source comments and design notes use the same names.
- `HANDOFF.md`, `docs/verlauf/` and `STATE.md`: preserve the previous receipt and identify the new task.

#### COMPLETED STEPS

- 1A `926ee326c542c1520e4c5f6dc2d7b853364aa5da`: only three theme labels and six planet fields differ in the exported game data.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-23T20:55Z | 1A | `926ee326c542c1520e4c5f6dc2d7b853364aa5da` | Chrome offline: select each planet, open all six saved tracks | PASS | Eight planets, 17 tracks, correct circuit and sprint per filter, six matching loading titles, best times preserved. |
| 2026-12-23T20:54Z | 1A | `926ee326c542c1520e4c5f6dc2d7b853364aa5da` | npm run check, harness:build, build:web, check:net and build | PASS | 402 unit checks, 26 models, all 17 tracks, relay HTTP 200, both builds and harness. |
| 2026-12-23T20:48Z | 1A | `926ee326c542c1520e4c5f6dc2d7b853364aa5da` | ONLY='planets:' npm run check:unit, compare exports to PR #24, resolve Markdown links | PASS | Six track IDs matched; no other data changes. All 586 local references resolved. |

## PROBLEMS/LIMITS

- No changes to track geometry, graphics settings or the online protocol.

## COMMITS

- **`THIS`:** 1A receipt: Record the verified planet labels, saved tracks and release checks.
- **`926ee326c542c1520e4c5f6dc2d7b853364aa5da`:** 1A: Rename the planets on the merged Codex_dev baseline.