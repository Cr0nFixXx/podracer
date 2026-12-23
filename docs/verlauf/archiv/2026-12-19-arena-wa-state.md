# arena-wa-state: reusable Git checkpoints

The [skill](../../../.skills/arena-wa-state/SKILL.md) is independent of the game.
Copy the entire `.skills/arena-wa-state/` directory to use it elsewhere. Do not
copy this repository's [live state](2026-12-19-skill-state.md) or its [previous racing
log](2026-12-17-state.md) into another project.

## Use

If the client does not discover `.skills/`, point it directly to `SKILL.md`:

> Read `.skills/arena-wa-state/SKILL.md`. Use it for this task. Base: develop.
> Task: fix CSV quoting. Push each checkpoint, open a PR and stop for review.

For a resumed task, give the exact existing session branch instead of creating
a new one. Provide merge authorization separately if required. The skill is a
procedure for an agent, not a background job or a Git hook.

- [STATE.example.md](../../../.skills/arena-wa-state/STATE.example.md) is the reusable English template. Only the live copy belongs in a project's root.
- [Git and PR operations](../../../.skills/arena-wa-state/references/operations.md) cover new branches, recovery after a reset, failed tests, verification receipts, review and authorized integration.
- [checkpoint.py](../../../.skills/arena-wa-state/scripts/checkpoint.py) is optional and read-only. Supply trusted `--base`, `--session` and `--remote` values in both `staged` and `verify` modes. It cannot prove that a reported test was run.
- [selftest.py](../../../.skills/arena-wa-state/scripts/selftest.py) uses temporary local repositories and a file-only transport. It runs without external Python packages or GitHub access.

## Verification

The exact published session branch was recovered at `39c246f` rather than
replacing it with the older sandbox snapshot. The isolated rehearsal failed
on `a196334`: inconsistent current step, duplicate child IDs and a wrong remote
were accepted. `031feca` fixed those cases in a new commit. The rehearsal now
also verifies that a fresh clone preserves the failed revision, the repair is
distinct, the base remains unchanged and incomplete work cannot be finalized.

Both Vite builds and `npm run check` passed at `cbd69b0`. The package at
`04ab635` passed the official Agent Skills reference validator, all three
rehearsal scenarios and template, shell and link checks when copied to a path
with spaces outside this repository. See [STATE.md](2026-12-19-skill-state.md) for exact
revisions. Final post-push checks and PR status belong to the host record.

No game logic, dependencies or workflows were changed. No automatic merge is
enabled. The Vulkanwelt report lacks a symptom and location; it remains in
[TODO.md](handbuch/aufgaben.md) pending clarification.
