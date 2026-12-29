# Pod parts are modelled in Blender and shipped as packed meshes

**Accepted and implemented for the Cinder, 2026-12-29.** [Record](../verlauf/teil3/2026-12-29-blender.md) · [Racer rules](../regeln/pods.md)

## Decision

New parts are modelled by a script in Blender ([gondel.py](../../src/assets/pods/blender/gondel.py)) on the render machine, once per detail step. The result is packed into one JSON file. [cast.ts](../../src/game/forge/cast.ts) unpacks it synchronously and hands out ordinary geometry with metric UVs and the wear mask, so a part goes into the same buckets as every forged one.

## Considered options

- **glTF files**: rejected. They load asynchronously and need a browser loader, the node audit has to build every racer without one.
- **The packed format of part 2 (`kits.ts`)**: rejected for pods. It unpacks with `DecompressionStream`, which is asynchronous, and it carries colours of its own instead of the buckets and alloys of the pods.
- **Going on with forged shapes in TypeScript only**: rejected by the client. Bores with chamfers, aerofoils and hollows traced against the whole part are out of reach there.

## Consequences

- The script is the source, the JSON is its product. Never edit the JSON, always run the script again.
- Dirt sits where a corner really is hidden, because Blender traces it against the whole part. Moving a part away from its neighbours needs a new run.
- Steps below „Hoch“ and distant opponents keep their plain forged shape, every design therefore needs both.
- The single-file build grows by roughly 100 KB per part, most of it for the step „Extrem“.
