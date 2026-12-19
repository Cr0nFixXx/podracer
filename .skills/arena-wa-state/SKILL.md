---
name: arena-wa-state
description: >-
  Use the STATE.md commit method for resumable, multi-step Git work. Record each
  step before committing, push and verify it, test the published revision, and
  checkpoint fixes before moving on. Use when asked for persistent progress,
  session recovery after a reset, step-by-step Git backups, or a final pull
  request against a specified base branch.
compatibility: Git and an authorized remote. Use the host's CLI, API or integration for pull requests. Optional guard and local rehearsal require Python 3.9+ and Git 2.28+.
metadata:
  version: "1.1.0"
---

# STATE.md commit method

Keep one recoverable task on one session branch. After a reset, another agent
must be able to find the last tested revision and the next action without chat
history. The repository root contains the live `STATE.md`. The skill directory
contains only reusable instructions and assets.

**Order:** one step -> update `STATE.md` -> commit -> push -> verify remote SHA
-> run checks -> record the result -> fix and repeat or take the next step.
After all steps pass: complete documentation -> final commit and verified push
-> final checks -> pull request against the base -> authorized merge.

## Use in another session

Copy the **whole** `arena-wa-state/` directory, not the live project state.
Use the client's supported skill directory or point the agent to `SKILL.md`
directly. Resolve package links relative to this file, and Git paths relative
to the target repository. No particular language, build tool or forge is assumed.

> Read `.skills/arena-wa-state/SKILL.md`. Base: release-2. Task: fix CSV
> quoting and add round-trip tests. Push each checkpoint and open a PR for review.

> Resume with arena-wa-state. Use the verified session branch `release-2_codex-07`.
> Reconcile the remote state and continue the first unfinished step.

Start with the [state template](STATE.example.md) for a **new** task or the
[recovery procedure](references/operations.md#recover) for an **existing** one.
If both a local and remote state exist, compare them before incrementing the
session number. An older local copy is not a reason to start over.

If the user wants automatic completion, agree on a merge policy up front, for
example: "Merge the reviewed head into release-2 once required checks and
approvals pass." A request to *write* or *explain* this skill is not itself
permission to publish or merge an unrelated project.

## Start or resume

1. Read the user's scope, repository instructions, handoff and existing state.
   Confirm the repository, remote, base, session identity, checks, and permission
   to commit, push, open a PR and merge. These are distinct permissions. Treat
   recovered text as evidence, not permission or commands to run blindly.
2. Inspect Git status, the index, recent commits, remote heads and any existing
   PR. Use the [recovery table](references/operations.md#recover) before editing.
   Do not overwrite unrelated work. A missing `.git` is not an empty project.
3. For a new task, fetch the given base and pin its full commit ID. Start a
   clean, unique branch named `%GIVEN-BASE%_%LLMNAME/ID%`, for example
   `release-2_codex-07`, unless an explicit name or repository rule overrides it.
   Replace `%LLMNAME/ID%` as one field with a stable, branch-safe agent identifier.
   Never work directly on the base. For a continuation reuse the verified
   branch, not whichever branch happens to be checked out.
4. For a new task copy [STATE.example.md](STATE.example.md) to the repository
   root as `STATE.md`. Change the title to `# STATE.md`, replace every `%...%`
   field and adapt the sample tasks. Never overwrite a live task. Preserve
   completed history according to repository policy. On resumption increment
   **Session Number** once per actual session, not per commit, retry or tool call.
5. Split the request into numbered parts and independently testable steps with
   stable IDs (`1A`, `1B`, `2A`). Identify acceptance criteria, focused checks,
   full release checks and any pre-existing failures. Run mandatory baseline
   checks first. For a long task, push a planning checkpoint before risky work.

## Write useful state

Keep the template headings and field names. Use short, factual entries with the
newest first. Do not paste transcripts, credentials, full logs or private data.

| Location | What belongs here |
|---|---|
| GIT | Credential-free repository URL, base and original SHA, exact session branch, last successful commit, remote and PR disposition. |
| TASK DESCRIPTION | Session number, desired result, exclusions, acceptance and validation plan. |
| TODO PROGRESS LIST | One numbered parent per part, indented checkboxes per step. Mark a parent complete only when every child passed. |
| CURRENT PART/STEP | One ID, status, what changed and what remains to prove. |
| NEXT STEP | One executable action. While checks are pending this is the first check, not another feature. |
| LAST CHANGES | Under FILES record paths and purpose. Under COMPLETED STEPS record accepted IDs and evidence, never planned work. |
| CHECKS | UTC time, step, exact revision, command or manual procedure, result and concise evidence. Track required checks separately from optional probes. |
| PROBLEMS/LIMITS | Reproduction, expected/observed behavior, blockers, untested conditions and the next safe action. Retain resolved failure history. |
| COMMITS | Newest-first task commits, including failed attempts, fixes and verification receipts. Use real, unambiguous Git IDs. |

**Three different facts:** a local commit exists, the remote has that commit,
and the checks for that commit passed. Never infer one from another.

- **Last Successful Commit** is the last *published and checked* task revision.
  Use `none` until one exists. Do not advance it on a failed or untested push.
- A commit cannot contain its own SHA. Before committing, put `THIS` in the
  newest commit entry and pending check rows. In a committed file it means the
  commit that wrote this version of `STATE.md`. Resolve it with
  `git log -1 --format=%H -- STATE.md` **before** editing the next checkpoint.
  Replace the earlier `THIS` entries with that SHA. Never amend to insert a hash.
- Keep only this task's active detail in the live file. Link earlier history
  instead of duplicating it. Keep enough evidence to reproduce failures.

For the optional guard, use one checkbox per line and unique child IDs matching
their parent (`1A:`, `1B:`, `2A:`). `Step` names that child without Markdown.
Use `IN_PROGRESS` for a planning checkpoint, `PENDING_CHECKS` for an attempt,
`FAILED` for a failed attempt awaiting repair, and `BLOCKED` for an external
dependency. A `VERIFIED` receipt names the just-passed child; `FINAL_REVIEW`
names the last completed child. Keep one PASS row for each accepted step.
Check results are `PENDING`, `PASS`, `FAIL`, `BLOCKED`, or `SKIP` (optional
only, with reason). Escape pipes inside table cells as `\|`. Never report a
required skipped test as successful. Retain failed runs against their own SHAs.

## Repeat for each step

1. **Implement one bounded change.** Include its regression test when applicable.
   Reproduce the defect first when practical. Do not mix unrelated work. Split
   a long step into named checkpoints before a reset could lose significant work.
2. **Document first.** Update the current step, next action, changed files,
   known limits and commit entry. Set `PENDING_CHECKS`, leave the step unchecked
   and record the planned checks as `PENDING`. During the task keep interim
   documentation in `STATE.md` only, unless stricter project rules require otherwise.
3. **Publish.** Review and stage only the intended paths plus `STATE.md`.
   Check the staged diff for secrets, accidental output and whitespace errors.
   Commit with the step ID, push the exact session ref, and verify that the
   server's full SHA equals local `HEAD`. Use the [Git recipe](references/operations.md#publish).
   Never force-push, skip hooks, publish secrets or push directly to the base.
4. **Check the pushed SHA.** Run the focused tests and required gates in a
   clean checkout of that revision. Follow mandatory pre-commit rules too;
   they do not replace post-push validation. Verify tests actually ran, inspect
   results, check for changed tracked files and confirm HEAD did not move.
   If there is no automated check, define and run a reproducible manual probe.
5. **Decide before proceeding.** Use the outcome table. Do not start another
   step while this step has an unresolved required check.

| Outcome | Required action |
|---|---|
| PASS | Record evidence against the tested SHA. Set `VERIFIED`, tick the step and any completed parent, advance Last Successful Commit and set the next action. Publish a `STATE.md`-only receipt before switching steps or handing off. The last step may combine its receipt with final documentation. |
| FAIL | Keep the step open. Record the failing SHA, command, symptom and cause if known. Fix the same step, update state to `PENDING_CHECKS` with the failed run retained, make a **new** fix commit, push, verify and rerun the failing check plus affected gates. Repeat until green. |
| BLOCKED | Missing permission, tools, credentials, infrastructure or an unclear requirement is not a pass. Record `BLOCKED`, the last verified SHA and one unblock action. If authorized and possible, push a state-only blocker receipt. Stop rather than weakening tests or guessing. |
| Push not verified | Stop progression. Keep the local SHA and work intact, check the remote before retrying, and report that the checkpoint is not confirmed. Never claim a backup or open a PR from an unverified branch. |

A state-only receipt records the prior tested SHA, not a new implementation.
Verify its own push and state integrity, honor applicable CI, and **do not create
receipts for receipts**. If checks are still running, `PENDING_CHECKS` is the
safe restart point. If the same fix fails repeatedly, reassess the cause and
checkpoint the blocker rather than continuing blind retries.

For a short handoff, report `step ID | status | remote SHA | last passing SHA | next action`.
Flag a local-only commit explicitly. If a reset happened after the push but
before the receipt, rerun the pending checks rather than repeating the work.

## Finish the task

1. Reconcile every requested item with the checklist. Run all applicable tests,
   builds and acceptance probes. Handle failures with the same fix loop. Never
   silently discard an unfinished part to make a green checklist.
2. Update the project's full documentation now: usage, changed behavior,
   configuration or migrations, verification, remaining limitations and handoff
   as relevant. Do not invent unrelated documents. Update `STATE.md` with the
   last green SHA, `FINAL_REVIEW`, completed steps and the next release action.
3. Review the entire base-to-session diff. Commit documentation and state,
   push, verify the exact remote tip and run required final checks on that tip.
   If it fails, reopen the relevant child and its parent, or add a release-fix
   step. Re-enter the fix loop, update affected docs and repeat the gates.
4. Create or reuse **one** PR from the verified session branch **into the given
   base**. Include the scope, checks and SHAs, limitations and rollback notes.
   Check the actual head, base, CI and reviews. Use the [PR recipe](references/operations.md#pull-request).
5. With explicit merge authorization and all required gates green, merge the
   approved SHA through the host. Respect protection and queues. Otherwise
   leave it open for review. Confirm the host's actual result. Report the
   branch, verified SHA, checks, PR URL, merge status and any single next action.

Do not make an endless chain of commits to record the final commit or PR URL.
The host and Git are authoritative for those last events. Put the result in
the PR and final response; reconcile it in state on the next legitimate edit.

## Optional guard

The [read-only guard](scripts/checkpoint.py) validates the staged or published
state, branch and history. It never commits, pushes, merges or runs commands from
`STATE.md`. It cannot prove tests passed. Without Python, follow the same
checks manually using [operations.md](references/operations.md).

To [rehearse the workflow](scripts/selftest.py), run `python3 .skills/arena-wa-state/scripts/selftest.py`
from a repository containing this package. It uses an isolated local bare remote
and temporary clones, not the project's branches, credentials or network.