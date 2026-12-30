// ===== Where an elevated way passes (2026-12-29, issue #33) =====
// `edgeDist` of the land knows only the roads that lie on it. Whoever set rock beside a road asked just that, and so a wall of wind stood across the
// Plattenweg, stones lay on the Förderbrücke and the rim of the main road ran over the Kielsteg. This answers for everything on bridges.
import type { TrackData } from './trackBuilder';

/** Is there a deck over (x, z) that something `r` metres wide and from `low` to `high` tall would reach into? `room` = metres beside the deck */
export type OnDeck = (x: number, z: number, low: number, high: number, r?: number, room?: number) => boolean;
const CELL = 40, known = new WeakMap<TrackData, OnDeck>();

/** Metres from (x, z) to the edge of the nearest deck whose road lies between `low` and `high`, at most `most`. */
export function deckGap(td: TrackData): (x: number, z: number, low: number, high: number, most?: number) => number {
  const cells = new Map<string, { x: number; y: number; z: number; hw: number }[]>(), W = 60;
  for (const p of td.paths) p.samples.forEach((s, i) => { if (!s.bridge || i % 3) return; const k = `${Math.floor(s.x / W)},${Math.floor(s.z / W)}`; let l = cells.get(k); if (!l) cells.set(k, (l = [])); l.push({ x: s.x, y: s.y + s.ramp, z: s.z, hw: s.hw }); });
  return (x, z, low, high, most = 90) => {
    if (!cells.size) return most; let gap = most; const cx = Math.floor(x / W), cz = Math.floor(z / W), n = Math.ceil((most + 32) / W);
    for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) for (const q of cells.get(`${cx + a},${cz + b}`) ?? []) if (q.y > low && q.y < high) gap = Math.min(gap, Math.hypot(q.x - x, q.z - z) - q.hw);
    return Math.max(0, gap);
  };
}

export function decksOf(td: TrackData): OnDeck {
  const old = known.get(td); if (old) return old;
  const cells = new Map<string, { x: number; y: number; z: number; hw: number }[]>();
  for (const p of td.paths) p.samples.forEach((s, i) => { if (!s.bridge || i % 2) return; const k = `${Math.floor(s.x / CELL)},${Math.floor(s.z / CELL)}`; let l = cells.get(k); if (!l) cells.set(k, (l = [])); l.push({ x: s.x, y: s.y + s.ramp, z: s.z, hw: s.hw }); });
  const ask: OnDeck = (x, z, low, high, r = 0, room = 1) => {
    if (!cells.size) return false; const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), n = Math.max(1, Math.ceil((r + room + 32) / CELL));
    for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) for (const q of cells.get(`${cx + a},${cz + b}`) ?? []) if (high > q.y - 1.2 && low < q.y + 16 && (q.x - x) ** 2 + (q.z - z) ** 2 < (q.hw + r + room) ** 2) return true;
    return false;
  };
  known.set(td, ask); return ask;
}
