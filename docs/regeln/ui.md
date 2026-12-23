# Rules: menus, HUD, hangar, saved profile

Part of `CLAUDE.md`. Read before changing menus, the HUD, the hangar or saved profiles. Design intent: `DESIGN.md` → „Bedienoberfläche & HUD". Input: `physik-steuerung.md`. Archived prior version: [ui.md](../archiv/2026-12-23/regeln/ui.md).

## Layout
- **No scrollbars, one UI scale (`ui/Fit.tsx`):** every menu/overlay lives inside `<Fit>`, mapping the window to a virtual canvas ≥ `1180 × 720` with `min(w/1180, h/720)`. Root: `flex-1 flex flex-col min-h-0 p-6`, header `shrink-0`, fixed 3-column grid `flex-1 min-h-0`. No `vh`/`vw`, no `overflow-auto`, no viewport breakpoints (`md:`/`lg:`), no percentage heights. If a screen exceeds 720 px, `Fit` sets `data-fit-shrunk="1"` and `tools/harness/pui.mjs` fails – compact the screen instead.
- **`bg-clip-text` headings:** give the box `w-max` and keep it above the preview (`z-20`), or clipped letters turn transparent. `pui.mjs` checks text width vs. box and `elementFromPoint` coverage. *(Known pre-existing ~0.9 px `skew(-13deg)` hit-test edge at `2560 × 1440` on `.arena h1`: `TODO.md`.)*
- **Track list (`RaceSetup` in `ui/screens.tsx`):** 17 tracks, one 22 px line each, 3 px gap, no scrolling. Make denser or split if more tracks are added.
- **Controls screen (`Steuerung`):** 14 rebindable actions (`ACTIONS` in `keymap.ts`, incl. `lookBack` and `reset`) in 4 rows – verify 720 px fit with `pui.mjs` whenever adding an action.

## Gamepad in menus (`ui/usePadNav.tsx`, `ui/padNav.ts`)
- **One hook in `App`:** polls **every** connected gamepad per frame (one `PadRepeater` per `Gamepad.index`, so two pads do not share a repeat clock). Every visible, enabled, uncovered `button`, `select` and `input[type=range]` is a target (`padTargets`). Roles: `<Btn pad="default back start">` (or `data-pad-default` / `data-pad-back` / `data-pad-start`).
- **Fixed menu buttons:** D-pad / left stick move focus · A presses · B = back · Start = start/resume · on sliders/`<select>`, left/right change the value and **LB/RB** leave sideways.
- **Pure logic (`padNav.ts`, unit checks `padnav:`):** `readPadNav` (55 % on / 35 % off, standard mapping for D-pad), `PadRepeater` (380 ms delay, 130 ms repeat, requires one release before acting), `nextFocus`, `stepRange`.
- **Reachability & focus ring:** `window.__padNav.unreachable()` must be empty on every screen (`tools/harness/ppad.mjs`). `body.pad-nav :focus` draws an inset cyan ring (buttons use `clip-path`). Add `<PadLegend />` to overlays outside `App`'s menu screens (pause, result).
- **Capture dialogs:** set `document.body.dataset.padCapture = '1'` while binding a gamepad button so menu navigation pauses and re-arms afterwards.
- **Start-button debounce:** in a race, Start pauses on press edge (`PlayerView.prevStartBtn`); resuming marks Start, reset and view as held so „Weiter" does not immediately re-pause. In tests, hold fake presses for `frames(1)`, never a fixed `ms` sleep.

## Intro flight (`src/game/introFlight.ts`)
- State `'intro'` between loading and countdown (`Game.startIntro` / `Game.beginRace`), only before the first offline start (`intro: runId === 0 && !net`; off by default in the harness unless `fly_<m>` is requested). Starts via button (`autoFocus`, `pad="default start"`), `Enter`/`Space`, or gamepad A/Start.
- `buildIntroFlight(td)` (unit checks `intro:`): 20–35 m above centre line, `FLIGHT_SPEED = 145 m/s` on straights (capped by 1.9 rad/s turn rate and 110 m/s climb), half ceiling under roofs, axis in zero-G, under bridges, over gates, under tall arches. Every road-spanning structure must be in `td.overheads`.
- During `'intro'`, roof cover, audio listener and shadow box follow the **camera**, and own-pod engine layers are muted (`audio.setFlyover(true)`).

## HUD (`ui/Hud.tsx`)
- One `<Hud>` per Ansicht (`data-hud-view`), positioned over `viewRects`, designed for `1280 × 720` and scaled by `hs = clamp(0.45, 1.6, min(w/1280, h/720))`. Refreshes at ~12 Hz via `cb.onHud(h, viewIndex)` (plus instant refresh on rear-view toggle). Never use full-screen CSS `filter: drop-shadow` on HUD text (`textShadow` only).
- **New HUD field:** add to `HudState` + `Game.hud()` + `ui/Hud.tsx`; check non-overlap in both splitscreen layouts.
- **Left/right swap:** internal `hpL` / `engL` = local `x < 0` = screen-RIGHT in chase view. Only `Game.hud()` (for UI) and `Game.updateAudio()` (for stereo L/R) swap; do not „fix" it elsewhere.
- **Boost gauge (230 px wide):** top row holds only state label + percentage (or `BOOST DEFEKT` + `AUS`). Extra text goes in the row below the bar: `REPARIEREN ≥ 45 %` when `boostOut`, `BEREIT` at 55 % when `overheat`, else climate (`heatEnv`, from 3 %). Keep labels single-line and non-overlapping (`papp.mjs`).
- **Rear-view badge (2026-12-22):** `data-hud-rear` renders `◀ RÜCKANSICHT ▶` top-centre (shifted below `h.who` in splitscreen) whenever `h.rearView` is true.
- **Splitscreen labels:** `HudState.who` / `whoColor` (empty in solo); FPS shown only in view 1.

## Splitscreen & Online
- **Splitscreen:** locked in main menu (`data-split-lock`, `splitLock`) when WebGPU is absent or `gfx.backend === 'webgl'` („WebGL2 erzwingen"). Setup replaces „Startkamera"/„Dein Pod" with `SplitPlayers` (`data-split-players`, `data-device`, `data-layout`, `data-split-missing`, polls pads every 400 ms + events). Hangar and `PadBindings` provide a „Spieler 1 | Spieler 2" switch (`data-garage-player`, `data-pad-player`). 2 px black divider; no best times; result list turns compact from 9 rows (fits 12 rows).
- **Online (`ui/Online.tsx`, `net/lobby.ts`):** `App` holds one `OnlineLobby` while online. `OnlineScreen` = „Verbindung" + „Raum" (4-char code). `serverUrl` defaults to page origin (or `ws://localhost:8787` on dev/preview/single-file) and appends `:8787`. Host lobby = `RaceSetup` with `OnlineSeats` (`data-online-seats`, compact rows – zero spare height at 720 px; code in title); Start disabled until `allReady` (`data-online-wait`). Guest lobby = 3 panels with „Bereit". In-race pause shows `data-pause-note` and „Rennen verlassen" (guest) / „Rennen beenden" (host); result shows „Zur Lobby".

## Graphics panels (`ui/GfxPanels.tsx`)
- Shared by settings and pause menu. New option → `GfxSettings` field, value in **all four** `PRESETS` (`ultra` = max), control in `GfxPanels`, validation in `sanitizeGfx`, and (if runtime-changeable) `Game.LIVE_GFX` + `Game.applyLiveGfx`.

## Hangar & `PodPreview`
- **Racer list (25 rows):** `h-[19px]`, `gap-[2px]`, `py-3` on the „Racer" panel. Right-hand `Pilot` column stays compact (`gap-3`, `w-12 h-12` avatar, `mt-2`) so 3-line descriptions fit `720/720` without shrinking.
- **Style & Spinner:** 4 style slots × 12 choices (3×4 grid) + 4 paint buttons (`data-part-color` for custom colour). `SPINNER_LOOKS` (6 finishes, starting with `Werk`) lives in `PodKit.spinner` (not in the geometry key); `[data-spinner]` / `[data-spinner-camera]` opens the rotor close-up and appends `hub N` to `data-pod-look`.
- **Showroom & factory frames (`showroom.ts`, `src/assets/lineup/*.webp`):** 25 transparent `1496 × 1056` `VP8X` RGBA WebPs rendered with `outside = true`, `t = 0.115 s`, `key.castShadow = true`, and `smoothstep(2, 60, d)` contact-shadow border feather (`edge_max_a = 0`). *(Rendered on `5e3e4cf`, before `1A` `7472600` added 3D headlight housings – see `TODO.md`.)* On software adapters, stock frames display immediately and switch to live 3D after 1400 ms idle (or right away on drag, zoom, damage, inspect, or right stick).
- **Right-stick orbit:** `orbitStick` reads standard axes 2/3 (0.18 radial dead zone) before static-thumbnail/reduced-motion exits; activates live 3D without changing selection or focus.
- **Consistent pod look:** always pass `pattern`, `finish`, `kit` and `tune` to `<PodPreview>` and `Game.createPods`. Rebuild geometry only when `tuneTiers(tune)` changes. `data-pod-look` encodes `pod|styleKey|tiers|canopy[|hub N][|paint …]` (`pui.mjs` verifies menu == hangar after reload).

## Saved profile (`src/game/settings.ts`)
- Key `podracer-profile-v2` (imports `v1` once, never writes `v1`). **Fresh profiles start in `varden` (Varden IV)**; never overwrite an existing valid `podId` (unknown `podId` → `PODS[0]`, unknown `trackId` → `TRACKS[0]`).
- Every saved field is sanitized (`sanitizeCustom`, `sanitizeRace`, `sanitizeGfx`, `sanitizePilot`, `sanitizeSplit`, `sanitizeOnline`, `normalizeKeys`, `normalizePad`, `volume` 0..1, `best` > 0). `CAMERA_NAMES` (7 entries, `REAR_CAM = 6`), `MAX_LAPS` (7) and `MAX_OPPONENTS` (10) live in `settings.ts` (no `three` import).
- Raising a preset default for existing saves requires bumping `GFX_REV` (currently `3`) and migrating once in `sanitizeGfx`.
