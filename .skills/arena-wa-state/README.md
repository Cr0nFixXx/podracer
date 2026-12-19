# arena-wa-state

Resume a Git task after a chat ends or a workspace resets. The agent keeps a
tracked `STATE.md` on a dedicated branch so the next session can tell **what
was pushed, what passed, and what to do next**.

This is an [agent skill](SKILL.md), not a Git hook. Copying the folder does not
run commands, publish work, or grant access to a repository.

## Quick start

1. Copy the **entire `arena-wa-state/` folder** into `.skills/` in your project.
   If your client uses a different skills directory, use that path instead.
2. Configure Git access to the intended remote through your credential manager
   or SSH agent. Never put tokens in prompts, remote URLs, or `STATE.md`.
3. Give your agent one of the prompts below. Replace the example task, branch
   names, and test command with your own.

### Start a task

```text
Read .skills/arena-wa-state/SKILL.md and follow it for this task.
Remote: origin. Base: main. New session branch: main_codex-01.
Task: Fix CSV export so fields containing commas and quotes round-trip.
Add a regression test. Run npm test on each published change or fix.
Commit and push each checkpoint. Open a PR into main. Do not merge.
```

For a new task, the agent copies [STATE.example.md](STATE.example.md) to
`STATE.md` at the **repository root**, records the starting base SHA, and
splits the work into steps such as `1A` and `1B`. Keep the template unchanged.
Never replace an active state file with a blank one.

### Resume after a reset

```text
Read .skills/arena-wa-state/SKILL.md. Resume main_codex-01 from origin.
Compare local work, the remote branch, STATE.md, and any existing PR.
Preserve unpublished changes. If checks are pending, verify and test that
exact commit first. Continue the existing checklist. Do not merge.
```

Use the **same session branch**, not a newly numbered one. Increment the
session number once per resumed session. If local and remote histories differ,
follow the [recovery table](references/operations.md#recover) before editing.

| Status in `STATE.md` | First action on resume |
| --- | --- |
| `IN_PROGRESS` | Check what is already implemented in the active step. |
| `PENDING_CHECKS` | Verify the published SHA and run its outstanding checks. |
| `FAILED` | Reproduce the failure and repair the same step. |
| `BLOCKED` | Resolve the recorded blocker before continuing. |
| `VERIFIED` | Pick the first unchecked step, or finish the documentation. |
| `FINAL_REVIEW` | Check the existing PR and its head SHA before opening anything. |

## How checkpoints work

1. Implement one step. Update `STATE.md` with the changed files, planned
   checks, and next action. Leave the step unchecked as `PENDING_CHECKS`.
2. Commit the intended files and `STATE.md`. Push to the session branch and
   verify that its remote SHA matches local `HEAD`. If the push times out,
   check the remote before retrying. Never force-push to recover a checkpoint.
3. Run the required checks on that exact revision. If a check fails, record
   the failure, fix the **same step** in a new commit, push, and retest.
4. On success, mark the step `VERIFIED` and publish a state-only commit with
   the tested SHA and results. This is the verification receipt.
5. After every step passes, finish the project documentation, push and test
   the final commit, then open or reuse [one PR against the base](references/operations.md#pull-request).
   Merge only with explicit authorization and all required checks and approvals.

**Example:** A reset occurs after the fix for `1A` was pushed but before its
tests ran. The remote tip is the fix; **Last Successful Commit** still points
to the earlier passing revision (or `none`). Test the fix, not the old revision.
Do not implement `1A` again or start `1B` yet.

`THIS` in a committed state file means the commit that wrote that version of
the file. Resolve it with `git log -1 --format=%H -- STATE.md` before the next
edit. Do not amend a published commit just to insert its own SHA.

## Try it locally

The optional tools need **Python 3.9+ and Git 2.28+**, with no extra Python
packages. Run from the repository root. The [self-test](scripts/selftest.py)
uses temporary local repositories and file-only transport. It exercises a
failed check, a fresh clone, a repair, and a receipt without touching your remote.

```sh
python3 .skills/arena-wa-state/scripts/selftest.py
```

The [read-only guard](scripts/checkpoint.py) checks the state and branch.
Use `staged` after staging the step, and `verify` after pushing it from a
clean checkout. These are separate operations, not a publish script.

```sh
# Before committing
python3 .skills/arena-wa-state/scripts/checkpoint.py staged --base main --session main_codex-01 --remote origin

# After pushing
python3 .skills/arena-wa-state/scripts/checkpoint.py verify --base main --session main_codex-01 --remote origin
```

The guard requires the recorded repository URL and both Git remote URLs to
match exactly. It **does not run your project tests**. For forks, different
fetch and push URLs, or environments without Python, use the
[manual verification procedure](references/operations.md#publish).