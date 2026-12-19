# STATE.example.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `%REPO_URL%`

**Base Branch:** `%GIVEN-BASE%` at `%BASE_SHA%`

**Session Branch:** `%GIVEN-BASE%_%LLMNAME/ID%`

**Last Successful Commit:** `none`

**Remote:** `%REMOTE%`

**Pull Request:** Not opened. Target the base branch. Stop for review unless merging is authorized.

## TASK DESCRIPTION

**Session Number:** 1

**Goal:** %TASK_GOAL%

**Scope and exclusions:** %SCOPE%

**Acceptance criteria:** %OBSERVABLE_RESULT%

**Required checks:** %FOCUSED_AND_RELEASE_CHECKS%

## TODO PROGRESS LIST

1. [ ] *Part 1: %PART_ONE%*
   - [ ] *1A: %STEP_ONE_A%*
   - [ ] *1B: %STEP_ONE_B%*
2. [ ] *Part 2: %PART_TWO%*
   - [ ] *2A: %STEP_TWO_A%*
   - [ ] *2B: %STEP_TWO_B%*

## DETAILS

### CURRENT PART/STEP

**Step:** 1A

**Status:** `PENDING_CHECKS`

%CURRENT_CHANGE_AND_REMAINING_PROOF%

### NEXT STEP

%ONE_EXACT_NEXT_ACTION%

### LAST CHANGES

#### FILES

- **`%CHANGED_PATH%`** (1A): %PURPOSE%
- **`STATE.md`** (1A): Track the task, recovery point and checks.

#### COMPLETED STEPS

- None verified yet.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| %UTC_TIME% | 1A | `THIS` | %CHECK% | PENDING | Run after remote SHA verification. |

## PROBLEMS/LIMITS

- %KNOWN_LIMIT_OR_NONE%

## COMMITS

- **`THIS`:** 1A: %CHECKPOINT_SUMMARY%