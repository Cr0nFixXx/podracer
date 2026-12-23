# Rules: checks, harness, browser tests

Part of `CLAUDE.md`. Read before running/changing checks, using the harness, or testing in a browser. Sandbox RAM/GL limits: `git-sandbox.md`. Archived prior version (incl. historical unit-check counts & old sample-index diaries): [tests.md](../archiv/2026-12-23/regeln/tests.md).

## Node checks (`npm run check`)
- **`npm run check`** (~4–5 min in the 2-CPU sandbox; ~40–65 s on GitHub Actions):
  1. `tsc --noEmit -p .` (covers `src`, `tools/ci`, `tools/harness`)
  2. `npm run check:unit` (`tools/ci/unit.ts`; filter with `ONLY=<text>`, details with `DEBUG=1`)
  3. `npm run check:pods` (`tools/ci/pods.ts`; `POD=<id>`, `UPDATE=write NOTE="why"`, `HULL=write`)
  4. `tools/ci/sim.ts` – 17 tracks, 11 pods, 45 s (fails on NaN, deaths > 3, `wallPen > 0.6 m`, `minClear < 0.2 m`, slowest < 18 m/s). Env: `TRACK=<id>`, `SECS=<n>`, `SEED=<n>` (default `1234567`), `DEBUG=1`, `DEATHS=1`, `GRIP=0.88`, `ROSTER_OLD=1`, `NOGRID=1`, `NO_BAYS=1`, `NO_TUNNELS=1`, `NO_EXPAND=1`, `ARMOR=0`, `PARTS=0`.
  5. `npm run check:net` (`tools/ci/net.mjs`) – starts `server/relay.mjs` on `PORT=0`, walks 3 WS clients through room/join/msg/clock/lock/unlock/leave + HTTP (`200` with `build/`, `404` without). *(Rare pre-existing two-socket race at `net.mjs:38-39`: `TODO.md`.)*
- **GitHub Actions (`.github/workflows/check.yml`):** runs `npm ci`, `npm run check`, `npm run build`, `npm run build:web` on push to `dev` and PR to `main` (Node 20). `check:gpu` is optional via `workflow_dispatch` (`continue-on-error: true`).
- **Sim caveats:** tracks share one RNG stream – compare single tracks (`TRACK=<id>`) and multiple seeds (`SEED=1234567`, `42`, `777`) before calling a shift a regression. In long sprint runs, once all pods finish, `avgSpeed` reads `length / runTime`. `ciRoster` rotates across all 25 pods; `routeRacer` keeps the 14-entry benchmark pilot fixed for `alts:`.
- **Unit-check rules:** write red first. Use `calmStretch(td, surf, len)` (not `surfStretch`) for surface-physics checks so layout changes don't pick a crest. **After adding/moving any cave or tunnel, always run `ONLY='tunnel ceiling'`** (`cave:`/`tunnels:` alone do not test pod hulls against the vault).
- **Key `ONLY=` prefixes:** `headlights:`, `night lights:`, `tunnel fog:`, `culling:`, `perf:`, `rear view:`, `hdri:`, `lens:`, `pod textures:`, `servos:`, `rotors:`, `control cables:`, `cockpit sight:`, `new racers:`, `kit:`, `kit paint:`, `Schadensmodell:`, `Bruchteile:`, `Treffermarken:`, `structure:`, `heat:`, `afterburner:`, `exhaust:`, `suspension:`, `audio:`, `alarm:`, `profile:`, `reset:`, `padnav:`, `split:`, `online:`, `ram:`, `jump:`, `drops:`, `landing:`, `zerog:`, `detention:`, `lunar:`, `prison:`, `ambience:`, `alts:`, `cave:`, `tunnels:`, `sea tube:`, `level:`, `open:`, `bridges:`, `road bed:`, `terrain:`, `water:`, `melt:`, `lava:`, `ice reflections:`, `snow:`, `finer snow:`, `moon dust:`, `tracks:`, `sand:`, `methane:`, `night:`, `shadow:`, `resolution:`, `volumetrics:`, `surface cache:`, `packed photos:`, `flyers:`, `intro:`, `tunnel ceiling`, `overheads`.

## Track CLI tools (`tools/ci/`, bundle with `esbuild`)
Bundle: `npx esbuild tools/ci/<name>.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/<name>.mjs --log-level=error` (re-bundle after changing `data.ts` or `trackBuilder.ts`).
- `info.ts <track>` – dumps tunnels, surfaces, basins, folds, tightest bends.
- `map.ts <track> [x0,z0,x1,z1]` – writes `tools/harness/out/map.html` in `TrackDef.pts` units + console summary.
- `routes.ts <track> [podNo]` – compares main road vs. each Nebenstrecke (run for pods `0`, `3`, `7`; `routeRun.ts` is the shared helper).
- `altplan.ts <track> <deck|mine|gorge> [from=a-b to=a-b len=… ratio=… rmin=… rmax=… clear=… top=… keep=0 gain=1 forks=1 ascii=1|2]` – searches valid Nebenstrecken.
- `outlines.ts` / `outlineSim.ts [top=14] [only=<id>] [sig=2|3.5]` – visual sheet and 8-symmetry similarity score.
- `poke.ts` – checks terrain mesh protrusion above roads/bridges across cell sizes (`4.5 / 7 / 13.75 m`).
- *Note:* scratch scripts named `tools/ci/out/_*.ts` mentioned in older logs are git-ignored and not present in a fresh clone.

## Indices (quick reference)
- **Tracks (0–16):** `0` boonta · `1` frost · `2` magma · `3` dunepass · `4` jungle · `5` aquilaris · `6` oovo · `7` crystal · `8` malastare · `9` mosespa · `10` howler · `11` methane · `12` executioner · `13` ashfall · `14` canopy · `15` reef · `16` prism.
- **Pods (0–24):** `0` aurora · `1` brute · `2` gasvaro · `3` bomquad · `4` mavik · `5` rattis · `6` aldo · `7` teemo · `8` elana · `9` odo · `10` cyclone · `11` halo · `12` manta · `13` volt · `14` kestrel · `15` vanta · `16` codex · `17` vesper · `18` bastion · `19` gpt01 · `20` silex · `21` nautil · `22` varden · `23` helion · `24` korsak.

## Browser harness (`tools/harness/`)
Build first: `npm run harness:build` (writes `game.js`, `pods.js`, `texWorker.js` and HTML pages into git-ignored `tools/harness/out/`). Both app and harness expose `window.__podracer`.

- **Views (`game.html`, `window.track(i, view)`):** `r` (2.8 s live race) · `chase_<idx>[_<lat>[_<spd>]]` (real chase cam + FOV + headlamp) · `p<idx>_<lat>_<h>_<ahead>[_<path>[_<lookLat>_<lookH>]]` (probe) · `at_<x>_<y>_<z>_<tx>_<ty>_<tz>` · `plough_<idx>[_<lat>[_<spd>[_<secs>[_<rivals 0–3>[_<sideCam>[_<boost 0|1>]]]]]]` (real game loop; check reported speed > 0) · `ram_<idx>[_<rams>[_<ms>[_<close>[_<later>]]]]` · `fly_<m>` (intro) · `top`/`topw`/`topf` (pod against first tunnel vault) · `u`/`v`/`k` (tunnel/inside/deck) · `w` (zero-G) · `j` (crossing) · `q` (cave fork) · `o` (open flat) · `b` (tightest corner) · `s` (sun) · `n` (gas giant) · `f` (tree) · `m` (relay tower) · `g_<geoName>[_<inst>[_<dist×10>]]` · `flyer_<kind>[_<d>[_<az>[_<el>[_<n>]]]]` (`freighter`, `cloudCar`, `transport`, `box`, `holo`) · `flyrd_<kind>_<n>_<m>`.
- **Query flags:** `webgl` (required for screenshots; headless WebGPU screenshots are white) · `ultra` · `pod=<id>` · `tex=256|512|1024` · `rs=0.6..1` (default `0.6`) · `fx=1` (default `0.2` – always pass `fx=1` when judging particles!) · `sd=0|1|2` · `sim=0|1|2` · `vol=0..3` · `ssr` · `csm` · `tod=dawn|day|dusk|night|sunset|sunrise|cycle` · `wx=clear|rain|storm|snow|fog|dust|front|clearing|changing` · `rt=<s>` · `wetnow` · `flash` · `bright` · `live` · `nophoto` (fast load; shows fallback textures, not for judging ground look) · `hold=<KeyCodes>` · `lead=<m>` (rival spacing in `plough_`, default 44) · `shaftdbg`. *(App-only flags in `src/main.tsx`, off by default in the harness: `nocache`, `noworkers`.)*
- **Pod harness (`pods.html` or `npm run dev` → `/tools/harness/pods.dev.html`):** `show(idx, health, quality, { rival, both, parts, heat, airbrake, marks, kit, tune, save })`, `sheet(view, opts)`, `statsAll()`. If the first `show()` reports `tris=0`, call `stats(i)` first or render twice.
- **Puppeteer scripts** (copy into `/var/tmp/t` where `puppeteer` is installed):
  - `pshot.mjs <game.html> "t0:e,t6:chase_400" <out> "?webgl"` (`b<i>:<v>` bench, `s<i>:<secs>` sim, `audio`, `tex:1024`).
  - `pdbg.mjs <game.html> <track> "<views>" <out> "<variants>" ["?webgl…"]` – variants: `all`, `hide:<a>+<b>`, `only:<a>+<b>`, `wire`, `pick:<x>_<y>+…`, `scan[:<step>_<margin>_<mats>]` (`scan:0` lists material names; never scan unnamed decor). Prints `drawn: <meshes>, <tris>` (frustum-visible, no shadow passes).
  - `pui.mjs <dist/index.html> <out>` – 5 window sizes (`SIZES=1280,1920,…`), checks scroll, `data-fit-shrunk`, heading coverage, planet filter, `data-pod-look` persistence, `Teile` custom paint.
  - `ppad.mjs <dist/index.html> [<out>]` – fake gamepad across menus/race (`MENUS_ONLY=1` ≈ 1 min).
  - `pintro.mjs <dist/index.html> [<out>]` – intro flight + real mouse click (`BACKEND=webgpu` for console check).
  - `papp.mjs <dist/index.html|http://…> <out> '<profile json>'` – full app smoke test (`LOAD_ONLY=1`, `TWICE=1`; match UI via `textContent`, wait for `LOS!`).
  - `palarm.mjs <game.html>` – offline boost-alarm check (7 levels, ~10 s).
- **WebGPU check:** `PUPPETEER_DIR=/var/tmp/t TRACKS=6 [VIEW=chase_1390_0_110] QUERY='?tex=256&pod=varden' npm run check:gpu` (rebuilds `game.js` automatically; one track per run in 2 GB RAM).
- **Audio checks:** `palarm.mjs`, `window.audioTest()`, `new AudioFX(vol, new OfflineAudioContext(...))`, and always verify `!!__podracer.audio.ctx && !__podracer.audio.initError`.
- **Pipeline-warmup proof:** wrap `g.renderer._pipelines._getRenderPipeline` before loading completes and assert 0 pipelines are created while `g.running` is true (repeat in splitscreen after changing `PostFX` or `renderView`).
- **PostFX / culling A/B:** measure canvas pixel diffs in the **same** JS task as `G.render(...)` (toggle `__podracer.world.culler.enabled` for culling A/B; compare fixed clock/seed). `calls=` in the harness is `info.render.drawCalls`.

## Splitscreen, online & hidden-pane tips
- **In-app browser (Windows):** serve `tools/harness/out` via `podracer-shots` (`http://127.0.0.1:5174`), not Vite (Vite's HTML scan OOMs on the 20 MB bundle).
- **Hidden/background tab:** install `window.requestAnimationFrame = cb => setTimeout(() => cb(performance.now()), 16); window.cancelAnimationFrame = id => clearTimeout(id);` before starting a race (never cancel all rAF handles; three.js uses them for its frame counter).
- **Splitscreen:** test in the real app (not harness) with two mocked standard gamepads on `navigator.getGamepads`; check `[data-hud-view]` bounding boxes for overlap in both layouts.
- **Online:** `npm run server` + two tabs with timer-driven rAF; back up `localStorage['podracer-profile-v2']` (shared across tabs); measure foreign-pod lag against `G.net.client.now()` (~100 ms = `INTERP_DELAY`).

## Fresh sandbox setup (~2 min)
```bash
mkdir -p /var/tmp/t && cd /var/tmp/t && npm init -y >/dev/null && npm i --no-audit --no-fund puppeteer
sudo apt-get update -qq && sudo apt-get install -y -qq --no-install-recommends \
  libnspr4 libnss3 libatk1.0-0 libatk-bridge2.0-0 libdbus-1-3 libxcomposite1 \
  libxdamage1 libxfixes3 libxrandr2 libgbm1 libxkbcommon0 libasound2 \
  libatspi2.0-0 libcups2 libcairo2 libpango-1.0-0
cd <repo> && npm run harness:build
cp tools/harness/{pshot,pdbg,papp,pui,ppad,pintro,palarm}.mjs /var/tmp/t/
```
Always use `/var/tmp/t`, wrap runs in `timeout`, run one track per browser process, and delete `/tmp/puppeteer_dev_chrome_profile-*` afterwards.
