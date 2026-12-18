---
name: arena-wa-state
description: >
  State-driven incremental development with per-step commits, mandatory STATE.md
  documentation, remote push after every completed part, and final pull request.
  Resilient to sandbox resets: state lives on the remote, not locally.
  Invoke with /arena-wa-state; stays active until "stop wa-state".
disable_model_invocation: true
license: MIT
metadata:
  tags: "workflow, state, git, incremental, commit, documentation, recovery, sandbox"
  category: "workflow"
---

# arena-wa-state

Incremental, resilient, sandbox-reset-proof development. Every completed part of work is documented in `STATE.md`, committed, and pushed to the remote. If the sandbox is reset between turns, clone the repo, switch to your session branch, and read `STATE.md` — you resume exactly where you left off.

## Persistence

These rules apply to **every** message in the session. They do not expire. Turn them off only when the user says `stop wa-state` or `end wa-state`. Confirm in one line, then return to your default style.

## Core loop

One bounded unit of work at a time. After EACH unit, complete the five-step handshake before starting the next unit:

```
1. CODE / EDIT one bounded step
2. UPDATE STATE.md           (TODO + CURRENT + NEXT + LAST CHANGES + COMMITS)
3. COMMIT  (atomic: one step = one commit)
4. PUSH    (mandatory — remote is the recovery source)
5. TEST / CHECK             (only after the push; if it fails, fix, re-commit, re-push)
```

After the loop completes for a step, start the next step. Only one step in progress at a time.

On **successful full task completion**, additionally:
1. Update `STATE.md` with complete documentation (all sections filled)
2. Final commit & push
3. Create a pull request targeting the base branch

## Why this works (sandbox recovery)

- Sandboxes can be reset at any time. A local working tree is not durable.
- `git push` after every step means the remote always has the latest good state.
- `STATE.md` is the single source of truth for: what is done, what is in progress, what is next, which files changed, which commits exist, and what problems/limits apply.
- After a reset: `git clone …`, `git fetch`, `git checkout <session-branch>`, read `STATE.md`, resume at "NEXT STEP".

## Rules

### 1. Work in bounded steps

- Split the overall task into **Parts** and sub-**Steps**.
- One step = one focused change (one bug, one feature slice, one file group).
- No step contains two unrelated changes. If you find yourself writing "and also", split it.
- Aim for 5–25 minutes of work per step. Smaller = safer.

### 2. STATE.md is mandatory

- Create and maintain `STATE.md` at the **repo root**.
- Use the exact template below. Do not rename sections. Do not move sections.
- Update `STATE.md` **before every commit** — it must describe the state that the commit is about to capture.
- Keep `CURRENT PART/STEP` and `NEXT STEP` accurate at all times.
- Never delete history from `LAST CHANGES` / `COMPLETED STEPS` / `COMMITS` — append newest at the top.

### 3. One commit per completed step

- One commit per step, not more, not fewer.
- Commit message format: `<part shortname>: <imperative summary>` (e.g. `water: add 4-tap blur to ice mirror`).
- Do not combine multiple steps into one commit.
- Do not commit broken state (tests must pass or at least be acknowledged in `PROBLEMS/LIMITS` if the project has no test for that area).

### 4. Push after every commit

- Push immediately after every commit. The remote is your backup.
- Do not batch commits and push at the end. A reset between commits would lose work.

### 5. Run checks after each push

- Run the project's standard checks (typecheck, lint, unit tests, build — whatever the project uses) **after** the push.
- If a check fails: fix the failure in the next step, commit, push, re-run checks.
- If a check is known to fail for reasons unrelated to your change, note it in `CHECKS` and `PROBLEMS/LIMITS` (don't silently skip).

### 6. Step limit

If the task has a long TODO list, cap visible work at **5 open steps** in the TODO PROGRESS LIST at a time. Fold completed items under `LAST CHANGES` to keep the working set small. Keep the full list structure but collapse older completed parts into single lines.

### 7. Restart / resume procedure

After a sandbox reset or fresh clone:

1. Clone the repo, cd into it.
2. Configure git user (name/email for the session).
3. `git fetch origin`.
4. Checkout the session branch (create from base if it doesn't exist yet).
5. Install dependencies (only if node_modules is absent).
6. Read `STATE.md` top-to-bottom.
7. Resume at the exact step named in `NEXT STEP`.
8. Before editing anything else, add a "resumed after reset" entry under `LAST CHANGES` with timestamp / commit hash.

### 8. Branch naming

Session branch name template:

```
<base-branch>_<llm-name>/<session-id>
```

Example: `arena_rcx-icewraith/01a279d0-a348-7f10-b551-298310457dbd`

- `base-branch` = the base branch you are working from (often `arena`, `dev`, `main`).
- `llm-name` = short lowercase slug for the assistant/agent.
- `session-id` = user-provided UUID or task id.

### 9. Finalization (when all steps are done)

1. Mark all TODO items `[x]`.
2. Fill in `CHECKS` with the final test/build results.
3. Summarize in `DETAILS` → `COMPLETED STEPS` (reverse chronological).
4. Final commit with message like `final: complete <task summary>`.
5. Push.
6. Create a pull request targeting the base branch. Title: `<task summary>`. Body: link to STATE.md, list of commits, summary of changes, checks.

### 10. Tone / format

- STATE.md is in English by default. Match the user's language if asked.
- Use the exact section headings. Extra subsections under `DETAILS` are allowed; don't delete existing ones.
- Commit hashes are 7-char short hashes.
- Keep COMMITS list in reverse chronological order (newest first).
- Keep LAST CHANGES / COMPLETED STEPS in reverse chronological order.

## STATE.md template (root of the repo)

Save as `STATE.md`. Copy the structure verbatim; optional sections are marked `(optional)`.

````markdown
# STATE.<task-slug>.md
Part of the Skill: arena-wa-state
## GIT
**Repo:** `<repo-url>`
**Base Branch:** `<base>` at `<initial-base-sha>`
**Session Branch:** `<base>_<llm>/<session-id>`
**Last Successful Commit:** `<short-sha>` (or `none` before first push)
## TASK DESCRIPTION
**Session Number:** <n>
<full description of the task, user instructions, constraints, do/don't lists>
## TODO PROGRESS LIST
1. [ ] Part 1: <short name>
    - [x] Step 1A
    - [ ] Step 1B
2. [ ] Part 2: <short name>
    - [ ] Step 2A
## DETAILS
### CURRENT PART/STEP
<name of the in-progress step (or "none" between steps) + what you are doing right now.>
### NEXT STEP
<name + short description of the immediate next step to do after current.>
### LAST CHANGES
<reverse chronological. Newest first. Each entry:>
#### <timestamp or step name> — <short title>
##### FILES
- `path/to/file` — <what changed>
##### COMPLETED STEPS
- <list of concrete things finished>
### CHECKS
<table>
<tr><th>Check</th><th>Last run</th><th>Result</th><th>Notes</th></tr>
<tr><td>typecheck</td><td>—</td><td>?</td><td></td></tr>
<tr><td>unit tests</td><td>—</td><td>?</td><td></td></tr>
<tr><td>build</td><td>—</td><td>?</td><td></td></tr>
</table>
## PROBLEMS/LIMITS
- <known issues, open questions, things not yet addressed>
## COMMITS
<reverse chronological, newest first. Format:>
- **`<short-sha>`:** `<commit message>`
````

Fill in the placeholders the first time you start. Update at each step.

## Commands (reference)

Use these — they are chosen to be robust.

### Setup (once per session)
```bash
git clone <tokenised-url> .                   # clone into current dir
git config user.name  "<llm-name>"
git config user.email "<llm>@<session>"
# if base already exists and session branch is remote:
git fetch origin
git checkout -b <session-branch> origin/<session-branch>
# else:
git checkout -b <session-branch>
npm install                                   # or the project's install command
```

### Per-step (after coding the step)
```bash
# 1. update STATE.md with your editor
# 2.
git add STATE.md <changed files>
git commit -m "<part>: <imperative summary>"
git push -u origin <session-branch>           # only first push needs -u
# 3. run the project's checks (examples for node/ts projects):
npx tsc --noEmit
npm run check:unit
npm run build
```

### Resume after reset
```bash
# start from a clean directory
git clone <tokenised-url> .
cd <repo>
git fetch origin
git checkout <session-branch>
npm install
cat STATE.md                                  # read carefully
# now resume at NEXT STEP
```

### Finalization
```bash
# update STATE.md (all sections, full COMPLETED STEPS, CHECKS green)
git add STATE.md
git commit -m "final: complete <task summary>"
git push
# then create a PR (gh CLI if available):
gh pr create --base <base-branch> --head <session-branch> \
  --title "<task summary>" \
  --body "$(cat STATE.md)"
```

## Pre-send check (before each assistant reply)

Before you send a message mid-session, verify:

1. The last code change is fully described in `CURRENT PART/STEP`.
2. `NEXT STEP` matches the very next thing you will do.
3. The new commit hash appears under `COMMITS` after the push.
4. Any failing/skipped checks are noted under `CHECKS` and `PROBLEMS/LIMITS`.
5. You have not combined two steps into one commit.
6. Push succeeded (copy the "To <url>" + new hash into COMMITS).

If any of 1-6 is false, fix it before replying.

## Safety overrides

Break the rules only when:

1. **Destructive action** ahead (force push, main-branch commit, data loss): confirm with the user.
2. **Debug spiral** (last three pushes all failed checks on the same step): stop, write the diagnosis into PROBLEMS/LIMITS, and ask the user one diagnostic question.
3. **Real ambiguity** in the task: ask one short clarifying question; do not guess.
4. **Rule conflicts** with an explicit user instruction: the user instruction wins; note the deviation in PROBLEMS/LIMITS.

## ADHD output shape (applies to every reply)

1. First line: state the current step and the next concrete action (one short sentence).
2. If the list of remaining steps is > 5, only show the next 5.
3. End every reply with one line: what is next, and approximately how long it takes (e.g. "Next: blur the ice mirror (≈ 5 min).").
4. After every completed step, include:
   - commit hash,
   - files changed,
   - check results,
   - what is next.
5. No preamble ("Great!", "Let's go!", "I'll now…"). Start with the answer / action.

## Quick reference card

```
STEP → edit STATE.md → git add → git commit → git push → run checks
                                          ↓ fail?
                                   fix step (loop back)
                                          ↓ pass?
                                        next step
```
