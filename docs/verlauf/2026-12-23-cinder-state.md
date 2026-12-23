# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `Codex_dev` at `c19a821f6ed121a40d9e76c0d473587eb656d9dc`

**Session Branch:** `01a281b2-5732-7ad7-82f0-d192c29ff814_Codex`

**Last Successful Commit:** `b5ca74a5245166b70cb6bd48756d30ea44faeb30`

**Remote:** `origin`

**Pull Request:** Not opened. Only the session branch is authorized. No merge.

## TASK DESCRIPTION

**Session Number:** 2

**Goal:** Bring the original viewer racer into the game as Cinder CX-32. Make the current documentation usable again.

**Scope and exclusions:** Keep CODEX-01, its saves, all previous racer IDs and the driving limits intact. [Previous session](2026-12-23-codex-05-state.md) merged in PR #23.

**Acceptance criteria:** A distinct 26th racer in selection, hangar, player and opponent builds. Active docs reflect the code; TODO contains only open work, no player test requests.

**Required checks:** 1A: focused units, stock render, hull and budget audit, browser probes. 2A: Markdown, archive coverage, source and backlog audit, npm run check, harness:build, build:web, check:net (HTTP 200), build.

## TODO PROGRESS LIST

1. [x] *Part 1: Cinder CX-32*
   - [x] *1A: Port the viewer geometry and integrate the racer with gameplay, previews and tests.*
2. [x] *Part 2: Documentation*
   - [x] *2A: Archive dated material and verify active guides, rules and backlog against the implementation.*

## DETAILS

### CURRENT PART/STEP

**Step:** 2A

**Status:** `FINAL_REVIEW`

Step 2A passed on the published commit below. The [report](2026-12-23-cinder-und-doku.md) separates the route measurements from the [remaining work](../../TODO.md). No game changes since the 1A receipt. This final record also pins the tested Puppeteer version in the optional Node 20 recipe.

### NEXT STEP

Review `git diff --stat origin/Codex_dev...HEAD`. No further implementation, pull request or merge is authorized.

### LAST CHANGES

#### FILES

- `README.md`, `HANDOFF.md`, `TODO.md`: current play, recovery and open work only. No user test requests in the backlog.
- `DESIGN.md`, `CONTEXT.md`, `docs/regeln/`, `docs/adr/0004-splitscreen-und-online.md`: active terminology, constraints, workflow, probes and multiplayer decisions checked against the implementation.
- `docs/verlauf/`: current register, Cinder report and reproduced route findings. `archiv/` holds earlier sessions and pre-cleanup handbooks. Relative links follow the moved targets.
- `src/game/cinder.ts`, `podCockpits.ts` and the game registries: two 32-blade compressors, Yara Venn, lights, flaps, drive voice, nozzle, damage, distant silhouette.
- `src/assets/lineup/cinder.webp`, `src/game/podHulls.json`, `tools/ci/pods-*.json`: stock render, measured hull, collision and rendering baselines.
- `tools/ci/unit.ts`: separate identity, assemblies, binder colour and both saved seats.
- `STATE.md`, `docs/verlauf/2026-12-23-codex-05-state.md`: start this task and preserve the prior receipt.

#### COMPLETED STEPS

- 2A `b5ca74a5245166b70cb6bd48756d30ea44faeb30`: active manuals and history index reduced by 87%. Preserved 52 older records and 14 handbook snapshots in the [archive](archiv/README.md). The backlog holds 23 open items and no user test requests.
- 1A `640f9e854287f71f4901feab683d0ec1725e4816`: stock and damaged models, roster, profiles, kit geometry and Oovo IV drive verified.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-23T15:32Z | 2A | `b5ca74a5245166b70cb6bd48756d30ea44faeb30` | Optional TRACKS=1 QUERY='?tex=256' npm run check:gpu | PASS | Node 20.20.2, Puppeteer 24.37.5, Chrome 145, WebGPU frost/r. Script returned 0 with no console errors or warnings. Not a pixel or performance test. |
| 2026-12-23T15:29Z | 2A | `b5ca74a5245166b70cb6bd48756d30ea44faeb30` | Offline menu in Chrome: select Cinder and CODEX-01 on separate seats, reload, choose Oovo IV | PASS | Fresh GPT-01, 26 racers, both selections preserved, 9 circuits, 8 sprints, 8 planets, 6 cameras. |
| 2026-12-23T15:29Z | 2A | `b5ca74a5245166b70cb6bd48756d30ea44faeb30` | npm run harness:build, build:web, check:net, build | PASS | Six bundles, web build, relay HTTP 200, offline HTML 31,044,309 bytes. Clean checkout. |
| 2026-12-23T15:28Z | 2A | `b5ca74a5245166b70cb6bd48756d30ea44faeb30` | npm run check | PASS | TypeScript, 401 unit checks, 26 models, 17 track simulations, network check. |
| 2026-12-23T15:22Z | 2A | `b5ca74a5245166b70cb6bd48756d30ea44faeb30` | Resolve local Markdown references, compare archival texts, verify catalogue and scope | PASS | 577 references in 94 files, none broken. All 54 existing dated records and 14 manuals accounted for. Only documentation changed. |
| 2026-12-23T14:59Z | 2A | `b7c3bbacd56e5dba4ba94b51e9c721b119598e32` | Recovery guard, 14 routes with offset 0, four 150 s simulations | PASS | Remote HEAD matched. Isolated frost, prism, canopy and reef runs passed. Route diagnostics reproduced five missed cave entries. |
| 2026-12-23T14:57Z | 2A | `b7c3bbacd56e5dba4ba94b51e9c721b119598e32` | Baseline npm run check | PASS | Outer wait expired during simulation; the same process finished its log: 401 units, 26 models, 17 tracks, relay HTTP 404 without build/. |
| 2026-12-23T11:36Z | 1A | `640f9e854287f71f4901feab683d0ec1725e4816` | Chromium WebGPU + WebGL2, track 6, plough_2566_0_93_1_1_0_1 | PASS | Player cinder, 7 rivals, 131 m/s, boost pressure 0.995 on both. |
| 2026-12-23T11:34Z | 1A | `640f9e854287f71f4901feab683d0ec1725e4816` | Chromium statsAll and show(25) on both APIs, menu and garage | PASS | Each matched all 26 rows. Five window sizes, independent seats, saved choice and wraparound. |
| 2026-12-23T11:32Z | 1A | `640f9e854287f71f4901feab683d0ec1725e4816` | npm run harness:build, npm run check | PASS | 401 units, 26 models, all 17 tracks, relay HTTP 200. |
| 2026-12-23T11:16Z | 1A | `c19a821f6ed121a40d9e76c0d473587eb656d9dc` | npm run build:web, harness:build, check | PASS | Baseline: 399 units, 25 models, 17 tracks, relay HTTP 200. |

## PROBLEMS/LIMITS

- Browser checks use software graphics, not hardware performance measurements.

## COMMITS

- **`e72671fa84be5b5a8a82af0e8093a442363e876f`:** 2A receipt: Record the verified documentation revision and the compatible browser-check recipe.
- **`b5ca74a5245166b70cb6bd48756d30ea44faeb30`:** 2A: Reconcile the guides, archive past work and remove player test requests from the backlog.
- **`b7c3bbacd56e5dba4ba94b51e9c721b119598e32`:** 1A receipt: Record gameplay and rendering checks.
- **`640f9e854287f71f4901feab683d0ec1725e4816`:** 1A: Port Cinder CX-32 into the race assembly and roster.
- **`d9196abe7ba93d3e2e755d2c0f41f1eb0845ed65`:** 1A: Pin the requested base and record the verified baseline.
