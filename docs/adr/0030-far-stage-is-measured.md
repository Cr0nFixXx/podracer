# The far stage of an opponent is measured off its near model

**Accepted and implemented, 2026-12-28.** [Record](../verlauf/teil3/2026-12-28-fernstufe-fahrer-hangar.md) · [Racer rules](../regeln/pods.md)

## Decision

[podFar.ts](../../src/game/podFar.ts) samples the surface of the finished near model and builds the far stage (beyond 48 to 60 m) from it: skin, free-standing rings, fins, claws, rails, cockpit and driver, each face in one colour. The layout only adds the jets, the lit rims, the energy binder and the cables. The budget rises from 1,100 to 1,800 triangles, the three draw calls stay.

## Considered options

- **A hand-drawn silhouette per engine style (as before)**: rejected. After the remake twelve of 26 racers still showed their old shape from afar, two had their colours swapped, and nobody noticed for weeks.
- **Simplifying the near mesh (vertex clustering, quadrics)**: rejected. The near models consist of hundreds of loose parts, the result is holes and noisy shading instead of a clean outline.
- **Pictures on cards (impostors)**: rejected. They need a texture and a pass per racer and livery, and they do not take light and shadow like the rest.

## Consequences

- A new racer or a new shape needs no entry for the far stage. Its triangle count appears in `pods-baseline.json` and changes with the near model.
- The measurement costs roughly 20 ms per opponent on a slow processor while the race loads, nothing during the race. The middle stage hands its result on.
- Wires, feelers and vanes inside the intake are left out on purpose: as plates they would look wrong.
- Damage is not shown in the far stage, as before.
