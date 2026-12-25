// Web Worker entry: texture work off the main thread (bundled inline by Vite: `texWorker?worker&inline`).
// Two kinds of job: a procedural texture (texCore.ts), or a photo set that is fetched, decoded and packed (photoPack.ts).
import { computeTexture, type TexBytes } from './texCore';
import { unpackPhoto, type PhotoJob } from './photoPack';
import type { TexKind } from './data';

interface Job { id: number; kind: TexKind; palette: string[]; size: number; seed: number; natural?: boolean; emissive?: string; photo?: PhotoJob }
const ctx = self as unknown as { onmessage: ((e: MessageEvent<Job>) => void) | null; postMessage: (m: unknown, transfer: Transferable[]) => void };
ctx.onmessage = e => {
  const t0 = performance.now(), j = e.data;
  const send = (b: TexBytes) => {
    const tr: Transferable[] = [b.map.buffer, b.nrm.buffer, b.rh.buffer]; if (b.em) tr.push(b.em.buffer);
    ctx.postMessage({ id: j.id, ms: Math.round(performance.now() - t0), ...b }, tr);
  };
  if (!j.photo) { send(computeTexture(j.kind, j.palette, j.size, j.seed, j.emissive, j.natural)); return; }
  // (the page decides what replaces a photo that does not arrive)
  unpackPhoto(j.photo).then(send, (err: unknown) => ctx.postMessage({ id: j.id, ms: 0, missing: String(err).slice(0, 200) }, []));
};
