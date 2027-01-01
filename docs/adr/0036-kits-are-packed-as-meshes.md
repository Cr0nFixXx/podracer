# 36. Kits are packed as meshes, and the whole build has a limit

Date: 2027-01-01 · Status: accepted

## Context

No race started on the client's host and the hangar fell back to its picture (issue 64). Asked file by file, the host had 247 of 260 files with 119.0 MiB together. The missing 13 (51.1 MiB) were the last ones by name, `triebwerk` among them, and no pod is built without it. The limit counts the whole build, not a single file: cutting the kits into parts of 4 MiB (issue 57) could not help.

Kits were 133 of 171 MiB. They were gzip inside base64 inside JSON already, so packing the files once more saves only the base64, about a quarter.

## Decision

The build packs each kit as what it is, a set of meshes (`tools/kitPack.mjs`). A triangle names an edge that appeared a moment ago, and a new corner is stored as its distance from where the neighbouring triangle points. Whatever is left is deflated. `src/game/kitPack.ts` restores every block byte for byte, so the three unpackers behind it did not change.

The packed files end in `.woff2` although they are no fonts. The host delivers fonts, pictures and JSON byte for byte, which was checked; it has never been asked for a `.bin`, and a host that reads an unknown type as text would hand out a broken kit. Once `.bin` is known to work there, one constant changes it (`KIT_TYPE`).

Sources in Git, tests, harness and dev server keep the JSON files.

## Consequences

- Kits 133 → 63 MiB, `dist/` 171 → 101 MiB. Unpacking takes less time than before, because no base64 is decoded.
- The build compares every block with its source and stops if one differs.
- The first build takes about 90 s instead of 20 s. Results stay in `node_modules/.cache/podracer-bausaetze`, one file per kit.
- A new mesh format needs nothing: it is deflated as it is. To make it small, add a `read…` and a `join…` function.
- From 109 MiB the build warns, from 118 MiB it prints `FAIL Hostgrenze`. A unit test holds the same limit. About 17 MiB are free, enough for three worlds the size of Aquilaris (4 MB each, packed) with room to spare.
