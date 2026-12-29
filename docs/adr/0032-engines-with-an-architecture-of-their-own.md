# Engines with an architecture of their own replace the round skin

**Accepted and implemented for Widder, Nautil, Kestrel and Helix, 2026-12-29.** [Record](../verlauf/teil3/2026-12-29-eigene-bauart.md) · [Racer rules](../regeln/pods.md) · builds on [ADR 0031](0031-pod-parts-from-blender.md)

**Second draft, same day.** The first four designs drew their names (horns, a shell, a beak, a spiral) and the client called them caricatures. The frame stays, the shapes changed: each engine is now a machine of a known kind, built from the parts such a machine has. [Record](../verlauf/teil3/2026-12-29-maschinen-statt-motive.md)

**Third draft, same day.** Two of those machines were of the wrong kind: cylinders and exhaust manifolds, while pods fly on turbines. All four are turbines now, with a full drum, dense rows of blades and fighter-style exhausts. Blades and guide vanes left Blender, the game makes a row from one vane. [Record](../verlauf/teil3/2026-12-29-turbinen.md)

**Fourth draft, same day.** The third was nothing but wheels: five to ten rows of blades an engine. Now bare machinery stands in front of a closed core, one open row behind the fan is enough, and the exhausts differ in number too: three, one with nine, one with four, one. Parts that repeat round the axis (burner tube, can) are baked once and set in place by the game. [Record](../verlauf/teil3/2026-12-29-nackte-technik.md)

**Fifth draft, same day.** The bare machinery lacked the small things that make it believable. A kit of small technology ([bausatz.py](../../src/assets/pods/blender/bausatz.py)) now dresses every engine: cable looms, corrugated hoses, circuit boards, coolers, grilles, lamellae. The fronts lost cage, wire guard and thick hubs, the flaps grew. These racers may cost more triangles than the others (92,000 on „Hoch“, 600,000 on Ultra), their draw calls stayed the same. [Record](../verlauf/teil3/2026-12-29-offene-technik.md)

## Decision

Up to now every engine was a round skin (`Cell`) with flaps cut out of it. That made 26 racers look related, whatever their colours were. A racer may now have a frame instead: body, flaps and rudders are modelled in Blender ([bauart.py](../../src/assets/pods/blender/bauart.py), [triebwerk.py](../../src/assets/pods/blender/triebwerk.py)) and mounted in [podCells3.ts](../../src/game/podCells3.ts). The old skin stays behind it as a plain measuring body for hits and add-on parts. Collision shapes, driving values, ids and engine counts do not change.

What moves a hinged part travels with its angle: `mark` × 20π on top of it. Sine and cosine do not notice, the shader and `FlapServos.drive` read it back. So rudders, steering flaps, late flaps and the arms of the guide vanes all run through the one hinge the air brake already had.

## Considered options

- **More cross sections for the round skin**: rejected. A superellipse is still a barrel, the client saw exactly that.
- **One more attribute per vertex for the drive**: rejected. Every hull, hardware and ram buffer of all 26 racers would have grown, and the damage code copies those buffers.
- **A mesh of its own for every rudder and vane arm**: only for the painted flaps of the player, as before. Ribs, hinges, rams and vane arms share the two meshes a bank already has.

## Consequences

- A body from Blender needs a fourth step (`FAR` in the script): a Gegner below „Ultra“ has a budget of 26,000 triangles for the whole racer.
- There is no painted skin to search for free places, so names and emblems are signs at fixed places (`plates`). The test shoots a ray at every corner of them.
- The player's racer has 4 to 12 draws more than before, one for every additional painted flap.
- These racers wear work paint (`PAINT.worn`): matt, flaked down to rusty metal by noise in the space of the part. The map of the old hulls carries panel joints and turned every flake into a brick.
- `triebwerk.json` adds 1.6 MB to the single-file build, whose heap ends at 1,100 MB (`tools/build.mjs`). With 2.3 MB it still failed under Node 20. Places are therefore kept in steps of a millimetre (`ROUND`) and the parts have no step of their own for „Extrem“ (`SHARED`). 22 more racers do not fit that way: the data has to leave the script first.
- Block A (29.12.2026) raised `triebwerk.json` to 4.9 MB. Without a source map (`2619f38`) the single-file build still passes under Node 20. Before block B the file should leave the script like the kits of part 2 (`KITS` in `tools/build.mjs`).
- An engine that appears four times on a racer (Ironclad) gets 60 % of the open technology, otherwise the racer breaks the cap on „Hoch“.
