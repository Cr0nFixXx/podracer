// Web Worker entry: the rock beside the roads of a course (landWork.ts), made while the page builds everything else.
import { buffersOf, groundBuffers, groundOrder, landOrder, landShares, wallBuffers, wallOrder, type LandOrder, type PackedWalls } from './landWork';

type Order = LandOrder | { /** a helper is gone */ lost: number };
const ctx = self as unknown as { onmessage: ((e: MessageEvent<Order>) => void) | null; postMessage: (m: unknown, transfer?: Transferable[]) => void }, given: ((w: PackedWalls | null) => void)[] = [];
ctx.onmessage = async e => {
  const t0 = performance.now(), o = e.data, ms = () => Math.round(performance.now() - t0), say = (err: unknown) => ({ error: String((err as Error)?.stack ?? err).slice(0, 400) });
  if ('lost' in o) { given[o.lost - 1]?.(null); return; }
  // a helper (4CF): its share goes to the worker that collects them, not to the page
  if (o.what === 'walls') { const line = e.ports[0]; try { const walls = wallOrder(o); line.postMessage({ walls }, wallBuffers(walls)); } catch (err) { line.postMessage(say(err)); } return; }
  try {
    if (o.what === 'ground') { const ground = groundOrder(o); ctx.postMessage({ ground, ms: ms() }, groundBuffers(ground)); return; }
    const helpers = e.ports.map((line, k) => new Promise<PackedWalls | null>(done => { given[k] = done; line.onmessage = (q: MessageEvent<{ walls?: PackedWalls }>) => done(q.data.walls ?? null); }));
    const rim = helpers.length ? await landShares(o, helpers) : landOrder(o); ctx.postMessage({ rim, ms: ms() }, buffersOf(rim));
  } catch (err) { ctx.postMessage(say(err)); }
};
