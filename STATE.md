# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `arena` at `6ce5508b470debe992e94c7e947ed4678d27004b`

**Session Branch:** `01a27797-6ac0-7995-9948-72b93020951f_Codex_03`

**Last Successful Commit:** `fc553db53627dc395a0a90ce4ecf84a472f41dc6`

**Remote:** `origin`

**Pull Request:** Previous Codex-02 merged in #19. No PR for this continuation. Publish the session branch only, no merge or push to arena, dev or the integration branches.

## TASK DESCRIPTION

**Session Number:** 7

**Goal:** Resume the VORTEX-09, Khepra S6, Helix Q-7 and race audio task on the recovered Codex integration tip. Finish the pending turn feedback and match the audio to the working engines.

**Scope and exclusions:** The [Codex model and sound steps](docs/verlauf/2026-12-20-codex-02-state.md) are already present in #19. #21 incorporated [the additional mechanical work through 6B](docs/verlauf/2026-12-21-arena-dev-state.md). Continue at 6C, without duplicating racers, changing controls, physics, network, saves or geometry budgets.

**Acceptance criteria:** 25 selectable racers; bounded steering lift, attached cables and plasma, continuous thrust effects, consistent stereo engine feedback in races and hangar; no new clipping or duplicate split-screen ambience.

**Required checks:** Focused model and audio tests; npm run check, both builds and harness:build. Check browser output, statsAll, soundProbe at 24/44.1/48 kHz, alarmProbe and the three racers in the game.

## TODO PROGRESS LIST

6. [x] *Racer continuation*
   - [x] *6C: Complete visual steering, hover and continuous per-bank thrust for players and rivals.*
7. [ ] *Sound and release*
   - [ ] *7A: Synchronize stereo drives and test stand, refine effects and verify the integrated game.*

## DETAILS

### CURRENT PART/STEP

**Step:** 7A

**Status:** `PENDING_CHECKS`

The stereo engines follow each bank's turn load. The hangar auditions each side before boost and shows measured levels. Terrain voices, Oovo IV ambience, race signals, impacts, fly-bys and menu sounds are integrated. The three factory frames now show the current models.

### NEXT STEP

Verify the published 7A tip; run the release gates and Chromium probes in series. Record any failure before fixing it.

### LAST CHANGES

#### FILES

- `src/game/{Game,ambientAudio,audio,audioKit,driveAudio,raceCues,soundDesign,showroom}.ts`: bank load, audition clock, listening direction, sound travel, surface response and warning clarity.
- `src/ui/{EngineTest,screens,useMenuAudio}` and `src/assets/lineup/{vortex,khepra,helix}.webp`: real stereo levels on the test control, selection feedback and new renders of the assembled machines.
- `tools/ci/unit.ts`, `tools/harness/audioProbe.ts`: bank, material, azimuth, propagation and audition checks.
- `src/game/{driveLoad,rotor,podModel,podAssembly,podMaterials,Game,raceLights}.ts`: presentation load, integrated clocks, attachment matrices and matching light and particle axes.
- `tools/ci/{unit,pods}.ts`, `tools/harness/pods.ts`: regressions, merged jet attributes, steering option on show and sheet.
- `STATE.md` and `docs/verlauf/2026-12-21-arena-dev-state.md`: preserve the prior receipt at `eba424fb949384ed859d11608480820827ade8a5` and pin this continuation.

#### COMPLETED STEPS

- 6C: Published `fc553db53627dc395a0a90ce4ecf84a472f41dc6` passed the model checks. All 25 browser rows match; no geometry baselines changed.
- Prior Codex steps through 3B and imported steps through 6B are recorded in the linked logs. Rechecked their combined tip before editing.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-21T04:39Z | 7A | `THIS` | check, build:web, build, harness:build, sound and alarm probes, offline + served hangars, meter and Oovo IV | PENDING | Re-run against published revision. |
| 2026-12-21T04:26Z | 6C | `fc553db53627dc395a0a90ce4ecf84a472f41dc6` | tsc, 12 focused units, check:pods, harness:build and Chromium | PASS | statsAll exact 25/25. WebGL2 steering: Vortex, Khepra rival, Helix at 31% bank health. WebGPU: Helix, damaged Quadra rival. Five renders, zero console errors. |
| 2026-12-21T04:15Z | 6C | `df138d08cfb2d5992437e965053964e4d3833d7a` | Recovery receipt guard, statsAll on unchanged model code | PASS | Published tip verified. Browser returned 25 model rows. |
| 2026-12-21T04:12Z | 6C | `883f100cd6ac5fcdc3ac0a6020d89a6abaae3dc7` | Baseline npm run check, harness:build, browser soundProbe and alarmProbe | PASS | 368 units, 25 pods, 17 tracks, net (404 before web build). Initial command wait timed out, same process completed all gates in its log. 240 audio cases and 7 alarm levels; stress peaks below 0.711, split sum below 0.768. |

## PROBLEMS/LIMITS

- Playback quality on physical headphones and hardware GPU performance cannot be inferred from offline buffers or software rendering.

## COMMITS

- **`THIS`:** 7A: Connect stereo thrust, material effects, spatial cues and the hangar listening test.
- **`7b8735261cdb8a967064fc8a32dd73f42da9a9ca`:** 6C receipt: verify steering, sockets and model rendering.
- **`fc553db53627dc395a0a90ce4ecf84a472f41dc6`:** 6C: Synchronize steering, hover and thrust effects across both engine banks.
- **`df138d08cfb2d5992437e965053964e4d3833d7a`:** 6C: Reconcile Codex recovery, baseline evidence and pending work.
- **`883f100cd6ac5fcdc3ac0a6020d89a6abaae3dc7`:** Published recovery point including #19, #20 and #21.