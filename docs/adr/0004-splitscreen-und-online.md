# One race session, local views and a relay for online races

**Accepted and implemented, 2026-12-12.** [Splitscreen record](../verlauf/archiv/2026-12-12-splitscreen.md) · [Online record](../verlauf/archiv/2026-12-12-online.md)

## Decision

One [RaceSession](../../src/game/session.ts) lists every human in the race. The simulation runs once. Only local humans have a [PlayerView](../../src/game/playerView.ts), with their own camera, canvas, effects, sound, HUD and minimap. A single renderer draws the same scene into the current `CanvasTarget` for each view. `Game.cur` selects that view; outside the render loop the harness sees the first one.

For online play the [relay](../../server/relay.mjs) provides rooms, message forwarding and a shared clock, not a second simulation. The host chooses the race, deals the grid, computes AI opponents and publishes the result. Each machine simulates its own pod. A guest or an opponent received from another machine has no local view. Contact resolution changes only locally owned pods.

## Considered options

- **One post chain over both halves (`ArrayCamera`)**: rejected. Shadows lie round one human only, reflections (SSR) and sun shafts compute wrong across the seam.
- **One canvas with two viewports (scissor)**: rejected. `PassNode` renders every view at the full canvas size – twice the pixels, distorted. It was the fallback if the `CanvasTarget` spike had failed.
- **Two renderers**: rejected. The world would lie in graphics memory twice.
- **Lockstep netcode online**: rejected. The AI rolls with `Math.random()`; two machines would drift apart.
- **Peer-to-peer without a server**: not taken – the user chose an own small server (2026-12-12).

## Consequences

- Local splitscreen requires WebGPU. Prepare camera-dependent state separately for each view. Disable cascaded shadows and moving surface fields in the split race, not in the saved profile. See [rendering rules](../regeln/grafik.md).
- The [room](../../server/rooms.mjs) holds at most four humans. The host locks it during the race. Leaving as a guest removes only that participant; leaving as host closes the room. No late join, reconnect or second local player online.
- The [protocol](../../src/net/protocol.ts) shares the start time and buffers remote snapshots instead of simulating lockstep. A stalled host can therefore stall the opponents. The relay cannot validate driving or arbitrate cheating. An HTTPS deployment needs a secure WebSocket endpoint.
- An online pause releases local controls without stopping the race. There is no local restart, intro flight or best-time write online. Splitscreen also leaves solo best times untouched.
