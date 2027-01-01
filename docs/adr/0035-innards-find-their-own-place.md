# 35. Innards find their own place

Date: 2027-01-01 · Status: accepted

## Context

The client asked for more detail inside the engines (issue 53). Until now every pipe and box was placed by hand, in numbers. Step 3ZW had to fix 265 small parts that hung in the air, because engines were slimmed down and their fittings were not.

## Decision

Extra machinery is one cast part per racer, `<name>_innen`. Its Blender script rebuilds the finished engine, casts rays on it and learns two things for any place: where the surface is, and how far up the next sheet or closed flap sits. Groups (fuel, ignition, hydraulics, control) are given a wanted place. They take the nearest one with enough room, stretch their feet down to the ground and lay their lines along it. A group without room is left out and named in the log.

## Consequences

- No part hangs free or pokes through a sheet: the search for loose parts finds none on twelve racers, on „Hoch“ and „Ultra“.
- If an engine changes, its `_innen` part must be baked again. It adapts by itself.
- Baking takes up to 40 s per part, because the whole engine is built first.
- Racers near their limit on „Hoch“ get the part from „Ultra“ on only.
