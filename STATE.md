# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `arena` at `6ce5508b470debe992e94c7e947ed4678d27004b`

**Session Branch:** `01a27797-6ac0-7995-9948-72b93020951f_Codex_04`

**Last Successful Commit:** `517d4d975d2f265c5c5bcef4aa0a9db48f573994`

**Remote:** `origin`

**Pull Request:** None. Only the session branch may be pushed. No integration, base push or merge.

## TASK DESCRIPTION

**Session Number:** 8

**Goal:** Give the nine worlds individual HDR lighting, add depth to surfaces and pods, improve motion and damage and make both Oovo IV tube courses and rough roads feel alive.

**Scope and exclusions:** New visuals with no quality downgrade. Continue [Codex 03](docs/verlauf/2026-12-21-codex-03-state.md) at 517d4d9, an integration descendant of arena. Preserve saved IDs, tuning, racing lines and controls. No grain or exaggerated bloom.

**Acceptance criteria:** A distinct radiance image per world, refraction retained under cover, milder heat haze, measurable reduction of redundant work. Curved leaves, more moving machinery and real detachable pieces on all 25 racers. Repairable boost failure and graded smoke. Asteroid positions agree between drawing, collision and AI. More exposed stones without blocking the course.

**Required checks:** Typecheck, focused regressions and browser probes per step. Final npm run check, build:web, build and harness:build; Chromium checks on both rendering backends and menu.

## TODO PROGRESS LIST

8. [ ] *Materials, vehicles and tracks*
   - [ ] *8A: Add radiance maps, physical surface relief, retained rain and renderer optimizations.*
   - [ ] *8B: Curve the air brakes, animate mechanical details, add larger breakaways, progressive smoke and boost fault.*
   - [ ] *8C: Move asteroids through both tube courses, raise road detail, renew model frames and verify release.*

## DETAILS

### CURRENT PART/STEP

**Step:** 8A

**Status:** `IN_PROGRESS`

The restored working tree matches the remote Codex 03 exactly. Baseline completed on its published revision. The session starts here without rewriting history.

### NEXT STEP

Build and verify the world-specific radiance and material pipeline.

### LAST CHANGES

#### FILES

- `STATE.md`, `docs/verlauf/2026-12-21-codex-03-state.md`: preserve the previous release receipt and track the new request.

#### COMPLETED STEPS

- No implementation checkpoint yet. Baseline verified.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-21T10:30Z | 8A | `517d4d975d2f265c5c5bcef4aa0a9db48f573994` | Baseline npm run check | PASS | 374 units, 25 racers, 17 tracks, relay HTTP 200. |

## PROBLEMS/LIMITS

- Chromium runs on software; compare like-for-like configurations, not extrapolated hardware FPS.

## COMMITS

- **`THIS`:** 8A: Pin the verified game and record scope for the graphics upgrade.
- **`517d4d975d2f265c5c5bcef4aa0a9db48f573994`:** Previous published and checked game.
