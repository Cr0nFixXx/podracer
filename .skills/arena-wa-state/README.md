# arena-wa-state

Incremental, sandbox-reset-proof development workflow. One step → one STATE.md update → one commit → one push → checks. Recovery is always: clone, checkout session branch, read `STATE.md`, continue.

## Files

| File | Purpose |
|---|---|
| `SKILL.md` | The skill rules and command reference. Invoke this at session start. |
| `STATE.example.md` | Copy this to `<repo-root>/STATE.md` at the start of a task. Fill in the placeholders. |

## 30-second bootstrap

```bash
# 1. clone and configure
git clone <tokenised-url> .
git config user.name  "<your-slug>"
git config user.email "<you>@<session>"
git fetch origin

# 2. create session branch from base
git checkout -b <base-branch>_<your-slug>/<session-uuid>

# 3. copy the STATE template to the repo root
cp .skills/arena-wa-state/STATE.example.md STATE.md
# edit the GIT + TASK DESCRIPTION sections

# 4. do one step, then:
#    a) update STATE.md
#    b) git add STATE.md <files>
#    c) git commit -m "<part>: <imperative summary>"
#    d) git push -u origin <session-branch>
#    e) run the project checks
#    f) if checks fail: fix, commit, push, re-run
#    g) move to the next step
```

## Core loop (memorise this)

```
STEP CODE → STATE.md → COMMIT → PUSH → CHECKS
                                       ↓ fail
                                     FIX (loop back)
                                       ↓ pass
                                   NEXT STEP
```

When all steps are done: finalise STATE.md, final commit, push, open PR against the base branch.

After a sandbox reset: run the Resume procedure from `SKILL.md` §7. Do NOT start over — remote holds all work.
