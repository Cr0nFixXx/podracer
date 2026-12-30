// Web Worker entry: texture work off the main thread (bundled inline by Vite: `texWorker?worker&inline`).
// Five kinds of job: coarser versions of a mesh (levelBake.ts), the open sea (oceanBake.ts), a procedural texture (texCore.ts), a photo set that is fetched, decoded and packed (photoPack.ts), a rock (rockField.ts).
import { computeTexture, type TexBytes } from './texCore';
import { unpackPhoto, type PhotoJob } from './photoPack';
import type { TexKind } from './data';
import { carve, rockOf, type Family } from './rockField';
import { bakeOcean } from './oceanBake';
import { bakeLevels, type LevelJob } from './levelBake';

interface Job { id: number; levels?: LevelJob; ocean?: boolean; kind: TexKind; palette: string[]; size: number; seed: number; natural?: boolean; emissive?: string; photo?: PhotoJob; rock?: { theme: string; family: Family; i: number; cells: number[] } }
const ctx = self as unknown as { onmessage: ((e: MessageEvent<Job>) => void) | null; postMessage: (m: unknown, transfer: Transferable[]) => void };
ctx.onmessage = e => {
  const t0 = performance.now(), j = e.data;
  if (j.levels) { void bakeLevels(j.levels).then(levels => ctx.postMessage({ id: j.id, ms: Math.round(performance.now() - t0), levels }, [levels.idx.buffer]), (err: unknown) => { throw err; }); return; }
  if (j.ocean) { const ocean = bakeOcean(); ctx.postMessage({ id: j.id, ms: Math.round(performance.now() - t0), ocean }, [ocean.bytes.buffer]); return; }
  if (j.rock) { const rock = rockOf(j.rock.theme, j.rock.family, j.rock.i), carved = j.rock.cells.map(c => carve(rock, c)); ctx.postMessage({ id: j.id, ms: Math.round(performance.now() - t0), carved }, carved.flatMap(c => [c.pos.buffer, c.nor.buffer, c.open.buffer, c.idx.buffer])); return; }
  const send = (b: TexBytes) => {
    const tr: Transferable[] = [b.map.buffer, b.nrm.buffer, b.rh.buffer]; if (b.em) tr.push(b.em.buffer);
    ctx.postMessage({ id: j.id, ms: Math.round(performance.now() - t0), ...b }, tr);
  };
  if (!j.photo) { send(computeTexture(j.kind, j.palette, j.size, j.seed, j.emissive, j.natural)); return; }
  // (the page decides what replaces a photo that does not arrive)
  unpackPhoto(j.photo).then(send, (err: unknown) => ctx.postMessage({ id: j.id, ms: 0, missing: String(err).slice(0, 200) }, []));
};
