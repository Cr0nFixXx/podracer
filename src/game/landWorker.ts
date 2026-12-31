// Web Worker entry: the rock beside the roads of a course (landWork.ts), made while the page builds everything else.
import { buffersOf, groundBuffers, groundOrder, landOrder, type LandOrder } from './landWork';

const ctx = self as unknown as { onmessage: ((e: MessageEvent<LandOrder>) => void) | null; postMessage: (m: unknown, transfer?: Transferable[]) => void };
ctx.onmessage = e => {
  const t0 = performance.now();
  try { if (e.data.what === 'ground') { const ground = groundOrder(e.data); ctx.postMessage({ ground, ms: Math.round(performance.now() - t0) }, groundBuffers(ground)); return; } const rim = landOrder(e.data); ctx.postMessage({ rim, ms: Math.round(performance.now() - t0) }, buffersOf(rim)); } catch (err) { ctx.postMessage({ error: String((err as Error)?.stack ?? err).slice(0, 400) }); }
};
