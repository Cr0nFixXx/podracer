# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `arena` at `6ce5508b470debe992e94c7e947ed4678d27004b`

**Session Branch:** `01a27797-6ac0-7995-9948-72b93020951f_Codex_03`

**Last Successful Commit:** `cab16b810fe464b3d603aedc0235f86cde1165dc`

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
7. [x] *Sound and release*
   - [x] *7A: Synchronize stereo drives and test stand, refine effects and verify the integrated game.*

## DETAILS

### CURRENT PART/STEP

**Step:** 7A

**Status:** `FINAL_REVIEW`

Both implementation steps are published and checked. The hangar auditions each side before boost and shows measured stereo levels. See the [release report](docs/verlauf/2026-12-21-kurvenschub-und-ton.md) for the models, queries, measured buffers and race probes. This final receipt changes documentation only.

### NEXT STEP

Listen to the VORTEX-09 test stand with headphones on the target device. No PR or merge without separate authorization.

### LAST CHANGES

#### FILES

- `STATE.md`, `HANDOFF.md`, `README.md`, `TODO.md`, `DESIGN.md`, `docs/regeln/` and `docs/verlauf/`: final verification, usage and handoff.
- `src/game/{Game,ambientAudio,audio,audioKit,driveAudio,raceCues,soundDesign,showroom}.ts`: bank load, audition clock, listening direction, sound travel, surface response and warning clarity.
- `src/ui/{EngineTest,screens,useMenuAudio}` and `src/assets/lineup/{vortex,khepra,helix}.webp`: real stereo levels on the test control, selection feedback and new renders of the assembled machines.
- `tools/ci/unit.ts`, `tools/harness/audioProbe.ts`: bank, material, azimuth, propagation and audition checks.
- `src/game/{driveLoad,rotor,podModel,podAssembly,podMaterials,Game,raceLights}.ts`: presentation load, integrated clocks, attachment matrices and matching light and particle axes.
- `tools/ci/{unit,pods}.ts`, `tools/harness/pods.ts`: regressions, merged jet attributes, steering option on show and sheet.
- `STATE.md` and `docs/verlauf/2026-12-21-arena-dev-state.md`: preserve the prior receipt at `eba424fb949384ed859d11608480820827ade8a5` and pin this continuation.

#### COMPLETED STEPS

- 7A: `cab16b810fe464b3d603aedc0235f86cde1165dc` passed all release gates and browser checks. 327 measured audio cases plus three audition renders, seven alarm levels and three short Oovo IV drives.
- 6C: Published `fc553db53627dc395a0a90ce4ecf84a472f41dc6` passed the model checks. All 25 browser rows match; no geometry baselines changed.
- Prior Codex steps through 3B and imported steps through 6B are recorded in the linked logs. Rechecked their combined tip before editing.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-21T04:48Z | 7A | `cab16b810fe464b3d603aedc0235f86cde1165dc` | Chromium Oovo IV plough with D, throttle, boost and one rival | PASS | WebGL2 Vortex and Khepra, WebGPU Helix. Pressure 0.995, bank loads 0.73/1.27; live, mute, pause, resume and disposal verified. |
| 2026-12-21T04:46Z | 7A | `cab16b810fe464b3d603aedc0235f86cde1165dc` | soundProbe 24000/44100/48000, alarmProbe, offline and served hangars, stereo meter | PASS | 109 cases per rate; maximum stress peak 0.666, summed split peaks below 0.737. Mute and duplicate ambience zero. Seven alarm levels. Four viewport sizes. |
| 2026-12-21T04:44Z | 7A | `cab16b810fe464b3d603aedc0235f86cde1165dc` | npm run build:web, check, build, harness:build; Node graph contract | PASS | 92 files, 374 unit checks, 25 pods, 17 tracks, net HTTP 200, single file 27303753 bytes. 106630 valid parameter writes per sample rate. |
| 2026-12-21T04:26Z | 6C | `fc553db53627dc395a0a90ce4ecf84a472f41dc6` | tsc, 12 focused units, check:pods, harness:build and Chromium | PASS | statsAll exact 25/25. WebGL2 steering: Vortex, Khepra rival, Helix at 31% bank health. WebGPU: Helix, damaged Quadra rival. Five renders, zero console errors. |
| 2026-12-21T04:15Z | 6C | `df138d08cfb2d5992437e965053964e4d3833d7a` | Recovery receipt guard, statsAll on unchanged model code | PASS | Published tip verified. Browser returned 25 model rows. |
| 2026-12-21T04:12Z | 6C | `883f100cd6ac5fcdc3ac0a6020d89a6abaae3dc7` | Baseline npm run check, harness:build, browser soundProbe and alarmProbe | PASS | 368 units, 25 pods, 17 tracks, net (404 before web build). Initial command wait timed out, same process completed all gates in its log. 240 audio cases and 7 alarm levels; stress peaks below 0.711, split sum below 0.768. |

## PROBLEMS/LIMITS

- Playback quality on physical headphones and hardware GPU performance cannot be inferred from offline buffers or software rendering.
- No manual full lap, physical controller or LAN playtest. Only the session branch is authorized for publication.

## COMMITS

- **`THIS`:** 7A receipt: document the tested build and device checks.
- **`cab16b810fe464b3d603aedc0235f86cde1165dc`:** 7A: Connect stereo thrust, material effects, spatial cues and the hangar listening test.
- **`7b8735261cdb8a967064fc8a32dd73f42da9a9ca`:** 6C receipt: verify steering, sockets and model rendering.
- **`fc553db53627dc395a0a90ce4ecf84a472f41dc6`:** 6C: Synchronize steering, hover and thrust effects across both engine banks.
- **`df138d08cfb2d5992437e965053964e4d3833d7a`:** 6C: Reconcile Codex recovery, baseline evidence and pending work.
- **`883f100cd6ac5fcdc3ac0a6020d89a6abaae3dc7`:** Published recovery point including #19, #20 and #21.