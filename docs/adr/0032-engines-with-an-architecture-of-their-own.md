# Engines with an architecture of their own replace the round skin

**Accepted and implemented for Widder, Nautil, Kestrel and Helix, 2026-12-29.** [Record](../verlauf/teil3/2026-12-29-eigene-bauart.md) · [Racer rules](../regeln/pods.md) · builds on [ADR 0031](0031-pod-parts-from-blender.md)

## Decision

Up to now every engine was a round skin (`Cell`) with flaps cut out of it. That made 26 racers look related, whatever their colours were. A racer may now have a frame instead: body, flaps and rudders are modelled in Blender ([triebwerk.py](../../src/assets/pods/blender/triebwerk.py)) and mounted in [podCells3.ts](../../src/game/podCells3.ts). The old skin stays behind it as a plain measuring body for hits and add-on parts. Collision shapes, driving values, ids and engine counts do not change.

What moves a hinged part travels with its angle: `mark` × 20π on top of it. Sine and cosine do not notice, the shader and `FlapServos.drive` read it back. So rudders, steering flaps, late flaps and the rockers of a valve gear all run through the one hinge the air brake already had.

## Considered options

- **More cross sections for the round skin**: rejected. A superellipse is still a barrel, the client saw exactly that.
- **One more attribute per vertex for the drive**: rejected. Every hull, hardware and ram buffer of all 26 racers would have grown, and the damage code copies those buffers.
- **A mesh of its own for every rudder and rocker**: only for the painted flaps of the player, as before. Ribs, hinges, rams and rockers share the two meshes a bank already has.

## Consequences

- A body from Blender needs a fourth step (`FAR` in the script): a Gegner below „Ultra“ has a budget of 26,000 triangles for the whole racer.
- There is no painted skin to search for free places, so names and emblems are signs at fixed places (`plates`). The test shoots a ray at every corner of them.
- The player's racer has 4 to 12 draws more than before, one for every additional painted flap.
- `triebwerk.json` adds 2.3 MB to the single-file build, whose heap ends at 1,100 MB (`tools/build.mjs`). At 3.8 MB the build failed, at 3.5 MB it just passed. Places are therefore kept in steps of a millimetre (`ROUND`) and the bodies have no step of their own for „Extrem“ (`SHARED`). 22 more racers do not fit that way: the data has to leave the script first.
