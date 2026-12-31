// ===== The next race on the same course without loading it again (plan step 4C, 31.12.2026) =====
// „Neustart" and „Nochmal" threw everything away and built it once more: 41 s on the test machine, hardly less than the first start. But a race
// changes little of a course for good: what can break, the arches that come down, the rocks they leave on the road, the tracks in loose ground.
// Everything else goes by the clock and simply runs on. Here the data of the course is remembered before the first start; the parts that are
// drawn put themselves back (`World.restart`). The clock of the world is not turned back, so no animal and no machine sees a jump in time.
import type { Obstacle, SetPiece, TrackData } from './trackBuilder';
import type { Wreckage } from './wreckage';

/** Takes the parts the pods of the last race have lost off the course. `wreckage.ts` belongs to Teil 3 and stays as it is: it can already take away one part at a time. */
export function clearWreckage(w: Wreckage): void { const own = w as unknown as { flights: unknown[]; remove(index: number): void }; while (own.flights.length) own.remove(own.flights.length - 1); }

/** Remembers what a race changes in the data of a course. The function it returns puts it back, as often as it is asked. */
export function keepCourse(...tracks: TrackData[]): () => void {
  const lists = new Map<Obstacle[], Obstacle[]>(), maps = new Map<Map<number, Obstacle[]>, [number, Obstacle[]][]>(), things = new Map<Obstacle, Obstacle>(), pieces = new Map<SetPiece, SetPiece>();
  const list = (l: Obstacle[]) => { if (lists.has(l)) return; lists.set(l, l.slice()); for (const o of l) if (!things.has(o)) things.set(o, { ...o }); };
  for (const td of new Set(tracks)) {
    list(td.obstacles); for (const m of td.obstaclesByPath) { maps.set(m, [...m]); for (const l of m.values()) list(l); }
    for (const sp of td.setPieces) if (!pieces.has(sp)) pieces.set(sp, { ...sp, rocks: sp.rocks.slice() });
  }
  const snow = [...new Set(tracks.flatMap(td => td.snow?.runs ?? []))].map(run => ({ run, data: run.data.slice(), bank: run.bank.slice() }));
  /** every field as it was, and none that was not there (`broken`, `cue`) */
  const back = <T extends object>(o: T, was: T) => { for (const k of Object.keys(o)) if (!(k in was)) delete (o as Record<string, unknown>)[k]; Object.assign(o, was); };
  return () => {
    for (const [l, was] of lists) { l.length = 0; for (const o of was) l.push(o); }
    for (const [m, was] of maps) { m.clear(); for (const [k, l] of was) m.set(k, l); }
    for (const [o, was] of things) back(o, was);
    for (const [sp, was] of pieces) back(sp, { ...was, rocks: was.rocks.slice() });
    for (const { run, data, bank } of snow) { run.data.set(data); run.bank.set(bank); run.active.clear(); run.dirty = true; }
  };
}
