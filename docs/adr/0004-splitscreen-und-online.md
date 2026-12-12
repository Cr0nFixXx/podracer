# One race model for every human: views through `CanvasTarget`, online later over an own small server

A race has one `RaceSession` (`src/game/session.ts`, no three import): the list of humans that fly in it (racer, paint, pad layout, device, name, colour) and how the window is shared (`solo`, `stack`, `side`). Single player is a session with one human taken from the profile; splitscreen adds Spieler 2 from `Profile.player2`; online will add humans without a view to the same list. Every human at this screen gets one **Ansicht** (`PlayerView`, `src/game/playerView.ts`): camera, its own unchanged `PostFX` chain, its own `AudioFX`, minimap, lens, messages and a canvas of its own. All views are drawn by ONE renderer from ONE scene – each into its own canvas through a `THREE.CanvasTarget` (three r187, `renderer.setCanvasTarget`). The simulation runs once per frame; then every view is prepared (canvas target, sky, shadow box round its human, decor LOD, weather round its camera) and drawn. `Game.player`, `.camera`, `.post` and the other view fields read and write the current view (`Game.cur`), so the per-view code kept its wording and the test harness still sees view 1. Decided with the user on 2026-12-12 (plan „Multiplayer: Splitscreen bauen, Online entwerfen"); splitscreen is built; online was built on 2026-12-12 as well (see „Stand: online built" below).

**Online (designed with the splitscreen, built on 2026-12-12 – what changed against this text: „Stand" below):** an own small Node server (`server/relay.mjs`, package `ws`) holds rooms with a code and only passes messages on; it knows no rules of the game and may serve `build/` as well (with the game on https it needs TLS, `wss`; the single-file build gets a field „Server-Adresse", saved in the profile). The **Host** – whoever opens the **Raum** – computes the Gegner, the race clock, start, finish and result. Every machine computes its own pod and sends its state 30 times a second; foreign pods are smoothed with a 100 ms buffer; in a contact each machine resolves only its own pod. Hazards and boulders already depend on the race time only and agree once the clocks are matched. Up to 4 humans per race (user). Lobby with four places: the host picks track, laps, Gegner and weather, every human sends racer, paint and tuning; the host draws the Gegner and hands out the grid. V1 without late joining, reconnecting, splitscreen inside an online race and protection against cheating; when the host leaves, the race ends. What splitscreen already delivers for it: `RaceSession`, several human pods, the finish rule (`raceOver`), a result with several humans.

## Considered options

- **One post chain over both halves (`ArrayCamera`)**: rejected. Shadows lie round one human only, reflections (SSR) and sun shafts compute wrong across the seam.
- **One canvas with two viewports (scissor)**: rejected. `PassNode` renders every view at the full canvas size – twice the pixels, distorted. It was the fallback if the `CanvasTarget` spike had failed.
- **Two renderers**: rejected. The world would lie in graphics memory twice.
- **Lockstep netcode online**: rejected. The AI rolls with `Math.random()`; two machines would drift apart.
- **Peer-to-peer without a server**: not taken – the user chose an own small server (2026-12-12).

## Consequences

- Splitscreen V1 needs WebGPU: the WebGL2 fallback has no `CanvasTarget`. The main menu locks „Splitscreen" and says why (`splitLock`); `Game` throws a clear error if it is started anyway.
- In splitscreen `Game.splitGfx` switches off the cascaded shadows (`CSMShadowNode` hangs on one camera – each view gets one shadow map placed round its own human) and „Dynamischer Boden und Wasser" (`surfaceSim`: the sand and water fields are a window round one camera and have a memory). Trails in snow and the flat tracks stay.
- Scene and shadow map are drawn once per view. On the dev laptop splitscreen costs about four times single player (21 FPS → 4.7–5.7 FPS); the cause is not found (not fill rate, not the per-view switches). The frame rate on „Ultra" can only be measured on the user's gaming PC (ADR 0002).
- Everything that hangs on „the" camera must be set per view before it is drawn (`renderView`): a new camera-bound system needs a per-view hook (`docs/regeln/grafik.md` → „Views").

## Stand: online built (2026-12-12)

Built as designed, order „setz den multiplayer plan weiter um (online)". Record: `docs/verlauf/2026-12-12-online.md`. What is fixed now, or differs from the text above:

- **Relay:** `server/relay.mjs` (package `ws`, `npm run server`, port 8787 or `PORT` / first argument) on top of the pure room logic `server/rooms.mjs`. It also serves `build/` over HTTP, so `npm run build:web` + `npm run server` is one address for everybody. TLS is not built: a game on https needs a proxy that speaks `wss`.
- **Room code:** 4 characters from `ABCDEFGHJKMNPQRSTUVWXYZ23456789` (no 0/O, 1/I/L – readable over a call), any case when typed. The host locks the room while a race runs; a dead socket is dropped by a heartbeat every 20 s.
- **Start:** the host sends `go` with a time on the relay's clock, `GO_LEAD` = 4.5 s after every human has loaded – at the latest after `LOAD_WAIT` = 90 s. Every machine counts down to that moment. The clock offset comes from the ping with the shortest round trip (`ClockSync`).
- **Foreign pods:** a pod state is 32 numbers (`packPod`); `SnapBuffer` draws it `INTERP_DELAY` = 100 ms in the past, carries it on along its speed for at most `EXTRAP_MAX` = 0.25 s, and never glides across a jump > 40 m (respawn).
- **Contact rule:** in `collidePods` each machine moves, pushes and damages only its own pods (`PodState.remote` = computed elsewhere). The other machine sees the same contact and resolves its pod there. A remote pod is not stepped, not hit by hazards, not respawned and not finished locally; its explosion is shown when its `dead` turns positive.
- **Leaving:** a guest who leaves the race only takes its pod off the track (others see „… hat das Rennen verlassen"; in the result „ausgestiegen"). The host ending the race ends it for everybody; the host leaving the room closes it.
- **Pause online** does not stop the race: the input is zeroed and the pod rolls out. No restart, no intro flight, no best times online.
- **Known cost of the host model:** a host whose tab stalls freezes the Gegner for everybody (seen with two WebGPU tabs on one laptop). `TODO.md` → Online.
