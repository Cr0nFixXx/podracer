# Rules: git, commits, sandbox

Part of `CLAUDE.md`. Read before your first commit, after a sandbox reset and before pushing. Current branch and push state: `HANDOFF.md` → „Git-Stand" and `STATE.md`. Archived prior version: [git-sandbox.md](../archiv/2026-12-23/regeln/git-sandbox.md).

## Committing, pushing and branches
- **Plain commits with explicit paths:** `git add <paths>`, `git commit`, then **`git gc --prune=now`**. Never `git add -A` by hand, never git-ignore `.archive`, never push unless authorized by the user. Commit author placeholder: `Podracer Dev`.
- **Never store tokens:** never write an access token into the repo, a file, `STATE.md` or the remote URL. Pass it for a single command only (`git -c http.extraheader="Authorization: Basic …" push …`).
- **Repository visibility:** `https://github.com/Cr0nFixXx/podracer.git` is currently public (read/clone without token; push requires a token). If it is switched back to private, pass the token via `http.extraheader` for `fetch` and API calls too.
- **`npm run save` is disabled** (since 2026-11-22): `tools/save.sh` exits with code 1 before modifying anything because it created three copies of `.git` (~123 MB, over the sandbox limit). Re-enable only if the user asks (remove the marked block at the top of `tools/save.sh`).
- **Harness bundles are not in git:** `tools/harness/out/` is git-ignored; rebuild with `npm run harness:build`. `.archiv/` contains unrelated legacy HTML – do not touch or import it.
- **Checkpointed sessions (`arena-wa-state`):** when using `.skills/arena-wa-state/SKILL.md`, keep `STATE.md` updated and validate with `python3 .skills/arena-wa-state/scripts/checkpoint.py staged|verify --base <base> --session <branch> --remote origin`. When working on a separate parallel branch *without* that skill, do not touch `.skills/` or `STATE.md`.
- **Parallel integration (`origin/dev`):** when a feature branch targets `dev` and the user works on `dev` in parallel, `git fetch origin`, inspect `git log HEAD..origin/dev`, and merge (no rebase) before finishing a milestone. Never push to or merge into `main`, `dev` or `arena` without explicit permission.
- **Windows `git gc` error (`failed to clear multi-pack-index`):** `rm -f .git/objects/pack/multi-pack-index`, then re-run `git gc --prune=now`.

## Sandbox storage limit: 128 MB
- The saved sandbox workspace (including `.git`) is capped at **128 MB** (1 MB = 1 048 576 B). Excluded (and lost on reset): `node_modules`, `dist`, any folder named `out`, `.npm`, `.cache`, `.git/config`. Exceeding 128 MB can silently drop the latest local commit on reset.
- **Current size (2026-12-23):** ~90 MB without `build/` (`.git` ~65 MB, `src` ~21 MB); ~110 MB with `build/` (~20 MB).
- **After every commit:** run `git gc --prune=now`, verify `git count-objects -vH` shows `size: 0 bytes`, and ensure `.git/refs/.keep` still exists (`test -f .git/refs/.keep || touch .git/refs/.keep`).
- **Comparing older commits:** use `git show <sha>:<path>` or `git archive <sha> | tar -x -C /var/tmp/<dir>`.
- **Full repack / reserve if tight:** `git -c pack.threads=1 -c pack.windowMemory=500m repack -a -d -f --window=50 --depth=50 && git fsck --full`. Last resort: `git fetch --depth 1` (keeps full history on GitHub).

## After a sandbox reset
- **Check whether `.git` is actually gone or only missing `.git/refs`:** after `git gc`, empty `.git/refs` folders may vanish on reset, causing `fatal: not a git repository` while `.git/objects/pack` and `packed-refs` are intact. **Never `rm -rf .git` or overwrite `.git` while `.git/objects/pack` holds a pack.** Keep `.git/refs/.keep` to prevent this.
- **`npm run restore-git` (`tools/restore-git.sh`):** (1) healthy `.git` → restores missing `.git/config` (`core.fileMode false`, `origin`, author); (2) missing `.git/refs` → recreates it without losing commits; (3) missing/broken `.git` → moves a broken `.git` to `.git.kaputt-<time>` (ignored, counts toward 128 MB) and clones branch `dev` from GitHub.
- **On a session branch (not `dev`):** run `git ls-remote --heads https://github.com/Cr0nFixXx/podracer.git` first, clone the exact session branch into `/var/tmp/pod-clone`, compare the local tree against its ancestor commit before moving `.git` in, and set `core.fileMode false`, `user.name`, `user.email` and `touch .git/refs/.keep`. Never overwrite a newer remote head with an older reset snapshot.
- **Missing dependencies/builds:** run `npm ci` (if `node_modules` is gone) and `npm run harness:build` before browser tests. Always tell the user if any commit exists only locally.

## Sandbox runtime & local Windows notes
- **2 GB RAM, software GL:** never run headless Chromium alongside `tsc`, `sim` or `esbuild`; load **one track per browser run**; wrap every run in `timeout`; put Puppeteer and scratch files in `/var/tmp/t` (not `/tmp`), clean `/tmp/puppeteer_dev_chrome_profile-*`; use character classes in `pkill` (`"pshot[.]mjs"`).
- **Optional skill set (`mattpocock/skills`):** if needed in `.agents/skills/` (git-ignored; Node 20 cannot run `npx skills@latest`), clone `https://github.com/mattpocock/skills` (`--depth 1`) to `/var/tmp/mp-skills` and copy each entry from `.claude-plugin/plugin.json` into `.agents/skills/`.
- **Windows git worktrees (`.claude/worktrees/`):** `.git` is a pointer file; use plain `git commit` with explicit paths (never `npm run save`). In Bash-tool heredocs on Windows, build backslashes in Python with `chr(92)`, and put shell functions with `&` jobs in a script file.
