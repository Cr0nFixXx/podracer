# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `arena` at `6ce5508b470debe992e94c7e947ed4678d27004b`

**Session Branch:** `01a27797-6ac0-7995-9948-72b93020951f_Codex`

**Last Successful Commit:** `53720ffaf2c2831512c73b5008e79680476e0f41`

**Remote:** `origin`

**Pull Request:** No existing PR. Only the session branch is authorized for publication; no merge.

## TASK DESCRIPTION

**Session Number:** 1

**Goal:** Integrate Vortex-09 from the original viewer first, build two original machines and improve the racing soundscape.

**Scope and exclusions:** Native racer assembly, game audio and related UI, tests and documentation. Preserve profiles, IDs, the 22 existing racers, tracks and multiplayer rules. [Previous state](docs/verlauf/2026-12-19-vulkanwelt-state.md).

**Acceptance criteria:** 25 selectable racers, individual pilots, driving and damage models, factory frames, working LOD and tuning. Distinct, spatial and level-controlled effects.

**Required checks:** Targeted units, pod audit, showroom and Web Audio probes per change. Release: npm run check, npm run build, npm run build:web and game harness.

## TODO PROGRESS LIST

1. [x] *Racers*
   - [x] *1A: Adapt Vortex-09 to the game assembly and hangar.*
   - [x] *1B: Add two independent designs and their factory frames.*
2. [ ] *Audio*
   - [ ] *2A: Redesign motion, impact, feedback, ambience and spatial sound.*
3. [ ] *Release*
   - [ ] *3A: Validate gameplay, profiles, offline and web builds.*

## DETAILS

### CURRENT PART/STEP

**Step:** 1B

**Status:** `VERIFIED`

All 358 units passed after Khepra guard correction. Native counts match all 25 models, no overflow at 1280x720, live damage for both new pilots. Original 22 model counts, shapes, hulls and budgets unchanged.

### NEXT STEP

Exercise the original audio graph and establish engine, contact and stereo regression checks.

### LAST CHANGES

#### FILES

- 1B: STATE.md only: confirm corrected protection, Khepra S6 and Helix Q-7.
- 1B: src/game/podDamage.ts: tune only Khepra front, belly, top and shoulder protection.
- 1B: src/game/{inductionEngines,data,pod*}.ts, src/assets/lineup/{khepra,helix}.webp, measured podHulls and tools/ci: native builds, collision, control leaves, far models and damage tests.
- 1A: STATE.md only: verified published Vortex and factory portrait.
- 1A: src/game/{data,vortex,pod*,showroom}.ts, src/game/podHulls.json, src/assets/lineup/vortex.webp, src/ui/screens.tsx and tools/ci: new pilot, cockpit, assembly, damage, mounts, controls, measured budgets, profiles and matching portrait.
- `STATE.md`: new branch, checklist, validation scope and recovery point.
- `docs/verlauf/2026-12-19-vulkanwelt-state.md`: preserved previous completed state from `22fb74e`.

#### COMPLETED STEPS

- 1B (`53720ffaf`): All 358 units passed after Khepra guard correction. Native counts match all 25 models, no overflow at 1280x720, live damage for both new pilots. Original 22 model counts, shapes, hulls and budgets unchanged.
- 1A (`7580b69db`): 357 units including vault clearance, audit and browser stats for 23 models passed. Vortex 43 draws / 111204 triangles on Ultra. 1280x720 hangar, selection and live damage passed.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-20T01:52Z | 1B | `53720ffaf2c2831512c73b5008e79680476e0f41` | npx tsc --noEmit -p .; POD audits; npm run check:unit; npm run harness:build; Chromium WebGL2 hangar and statsAll() | PASS | All 358 units passed after Khepra guard correction. Native counts match all 25 models, no overflow at 1280x720, live damage for both new pilots. Original 22 model counts, shapes, hulls and budgets unchanged. |
| 2026-12-20T01:48Z | 1B | `b34af2f6802d633a713c8ab6f44338fe0e869d88` | tsc; POD audits; npm run check:unit; hangar and statsAll() after unit success | FAIL | Khepra initial damage factor 0.882 was below 0.9 with both shields intact. Rebalance its armour and guards; leave thresholds unchanged. |
| 2026-12-20T01:38Z | 1A | `7580b69dbdbb0d705311d7b980e3d986fef69e6e` | npx tsc --noEmit -p .; npm run check:unit; POD=vortex npm run check:pods; npm run harness:build; Chromium WebGL2 hangar and statsAll() | PASS | 357 units including vault clearance, audit and browser stats for 23 models passed. Vortex 43 draws / 111204 triangles on Ultra. 1280x720 hangar, selection and live damage passed. |
| 2026-12-20T01:23Z | 1A | `6ce5508b470debe992e94c7e947ed4678d27004b` | npm ci; npm run check | PASS | Baseline: 356 units, 22 pods, 17 courses, relay. No web build yet: root returned the expected 404. |

## PROBLEMS/LIMITS

- b34af2f68: Khepra initial damage factor 0.882 was below 0.9 with both shields intact. Rebalance its armour and guards; leave thresholds unchanged.
- Software renderer, virtual input and offline audio measurements only. No listening test or hardware performance claims.

## COMMITS

- **`THIS`:** 1B pass: All 358 units passed after Khepra guard correction. Native counts match all 25 models, no overflow at 1280x720, live damage for both new pilots. Original 22 model counts, shapes, hulls and budgets unchanged.
- **`53720ffaf2c2831512c73b5008e79680476e0f41`:** 1B fix: Khepra initial damage factor 0.882 was below 0.9 with both shields intact. Rebalance its armour and guards; leave thresholds unchanged.
- **`b34af2f6802d633a713c8ab6f44338fe0e869d88`:** 1B pending: Construct Khepra S6 with formed shell plates and Helix Q-7 with helical induction conductors, individual pilots, cradles and breakable assemblies.
- **`5697157c99fa4ecd149c427cb3b97d47a5d782dd`:** 1A pass: 357 units including vault clearance, audit and browser stats for 23 models passed. Vortex 43 draws / 111204 triangles on Ultra. 1280x720 hangar, selection and live damage passed.
- **`7580b69dbdbb0d705311d7b980e3d986fef69e6e`:** 1A pending: Adapt the viewer VORTEX-09, divided bow, 28 swept blades, independent arc tint and five detachable parts to the racing assembly.
- **`002ee4a34138521a2804d891293af9eede8e6261`:** 1A: Pin arena and archive the preceding release log.
