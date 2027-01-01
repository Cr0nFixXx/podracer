// ===== Where a rock wall begins and ends (step 2NW, 2027-01-01) =====
// Pure data (no three / DOM imports): used by the world builder and by the node CI.
//
// On the eight courses of rock without a cut canyon (canyon.ts) a wall grew out of the road edge from 3 to 30 m within 30 to 40 m. Drawn as
// one sheet that is a smooth tent with a picture dragged along its slope, and it stood at every fork: some 140 times in the game.
// Here the end of a wall is what it would be in nature, the place where it breaks up: a row of separate rocks that grows with the height the
// physics knows, blocks first, then towers of the world's own stone (rockField.ts), a second row behind them and rubble before the tip. The
// sheet itself draws back behind them over the same stretch (`wallFades`) and comes out of the last, tallest rock.
import { dice } from './rockField';
import type { Sample, TrackData } from './trackBuilder';

export interface WallEnd {
  path: number; side: 1 | -1;
  /** the sample the wall ends at, and the way from there into the wall */ i: number; dir: 1 | -1;
  /** samples until it has (nearly) its full height, and that height */ n: number; top: number;
  /** it ends at the mouth of a tunnel: nothing may stand in front of that */ portal: boolean;
}
export interface EndRock {
  family: 'tower' | 'stone'; form: number; path: number; side: 1 | -1;
  /** fractional sample it stands beside */ at: number;
  x: number; z: number; /** outward direction there, distance behind the collision line */ ox: number; oz: number; off: number;
  /** radius, height of its top above the road edge, turn */ r: number; top: number; yaw: number;
  /** not part of the closed row */ back: boolean;
}
/** What a shape measures at size 1: height of its top, reach towards `ang` in its own frame, mean reach. */
export interface EndShape { top: number; reach: (ang: number) => number; wide: number }
export interface EndShapes { tower: EndShape[]; stone: EndShape[]; /** numbers of the towers that may stand here */ use: number[] }
const PLAIN: EndShape = { top: 3, reach: () => 1, wide: 1 };
export const PLAIN_SHAPES: EndShapes = { tower: Array.from({ length: 8 }, () => PLAIN), stone: Array.from({ length: 8 }, () => ({ ...PLAIN, top: 0.8 })), use: [0, 1, 2, 3, 4, 5, 6, 7] };

/** a wall lower than this keeps its end: the kerb of a fork mouth is no cliff */
const LOW = 7, LOOK = 34;
const high = (q: Sample, side: number) => (side > 0 ? q.hR : q.hL);
/** the same rule as in world.ts: here the wall is a sheet (not a row of rocks, a cave or an opening) */
const sheet = (q: Sample | undefined, side: number) => !!q && high(q, side) > 0 && !(side > 0 ? q.openR : q.openL) && !q.gap && q.tun !== 3 && !(side > 0 ? q.rockR : q.rockL);
const smooth = (t: number) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };
const walk = (td: TrackData, path: number) => { const p = td.paths[path], S = p.samples, n = S.length; return (i: number): Sample | undefined => (p.closed ? S[((i % n) + n) % n] : S[i]); };

/** Every place where a wall runs out. Walls that stop at full height (the brink of a jump, a portal set into the cliff) are not among them. */
export function wallEnds(td: TrackData): WallEnd[] {
  const out: WallEnd[] = [];
  td.paths.forEach((p, path) => {
    const W = walk(td, path);
    for (const side of [-1, 1] as const) for (let i = 0; i < p.samples.length; i++) {
      if (!sheet(p.samples[i], side)) continue;
      for (const dir of [1, -1] as const) {
        if (sheet(W(i - dir), side)) continue;
        let top = 0, m = 0; for (let k = 0; k < LOOK; k++) { const q = W(i + dir * k); if (!sheet(q, side)) break; top = Math.max(top, high(q!, side)); m = k; }
        if (top < LOW || high(p.samples[i], side) > top * 0.6) continue;
        let n = 0; while (n < m && high(W(i + dir * n)!, side) < top * 0.86) n++;
        let portal = false; for (let k = -8; k <= 3; k++) if ((W(i + dir * k)?.roof ?? 0) > 0) portal = true;
        out.push({ path, side, i, dir, n: Math.max(6, n), top, portal });
      }
    }
  });
  return out;
}

/** How far the sheet has come out of its rocks at a sample: [left, right], 0 at the very end … 1 where it stands at full size. */
export function wallFades(td: TrackData, ends = wallEnds(td)): Map<Sample, [number, number]> {
  const out = new Map<Sample, [number, number]>();
  for (const e of ends) { const W = walk(td, e.path); for (let k = 0; k <= e.n; k++) { const q = W(e.i + e.dir * k); if (!q) break; const both = out.get(q) ?? [1, 1], s = e.side > 0 ? 1 : 0; both[s] = Math.min(both[s], smooth(k / e.n)); out.set(q, both); } }
  return out;
}

/** a rock may stand this far inside the collision line (as in borderRocks.ts) */
const PROTRUDE = 0.25;

/** The rocks of all wall ends of a track. `shapes`: what the world builder measured on its geometries. */
export function endRocks(td: TrackData, shapes: EndShapes = PLAIN_SHAPES, ends = wallEnds(td)): EndRock[] {
  const out: EndRock[] = [], code = [...td.def.id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 99991, 7);
  // (no shape twice within three ends, as far as the world has enough of them)
  let deck: number[] = [], recent: number[] = [];
  for (const e of ends) {
    const r = dice(code + e.i * 17 + e.path * 7919 + (e.side > 0 ? 3 : 1) + (e.dir > 0 ? 50021 : 0)), W = walk(td, e.path);
    const draw = () => {
      if (!deck.length) { deck = shapes.use.slice(); for (let k = deck.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [deck[k], deck[j]] = [deck[j], deck[k]]; } }
      let k = deck.length - 1; while (k >= 0 && recent.includes(deck[k])) k--; // (what stands beside it does not come again, not even from a fresh deck)
      const form = k < 0 ? shapes.use.find(f => !recent.includes(f)) ?? deck[deck.length - 1] : deck[k]; if (k >= 0) deck.splice(k, 1); recent = [...recent, form].slice(-3); return form;
    };
    // the collision line from a little before the end to behind the slope. Before the end (an open fork) the road edge stands in for it
    const from = -7, line: { q: Sample; x: number; z: number; u: number; k: number }[] = [];
    for (let k = from; k <= e.n + 8; k++) {
      const q = W(e.i + e.dir * k); if (!q) { if (k < 0) continue; break; }
      const on = sheet(q, e.side); if (k > 0 && !on) break;
      const w = on ? (e.side > 0 ? q.wallR : q.wallL) : q.hw + 0.5, x = q.x + q.rx * e.side * w, z = q.z + q.rz * e.side * w, l = line[line.length - 1];
      line.push({ q, x, z, u: l ? l.u + Math.hypot(x - l.x, z - l.z) : 0, k });
    }
    const zero = line.findIndex(p => p.k === 0); if (zero < 0 || line.length < 4) continue; const u0 = line[zero].u; for (const p of line) p.u -= u0;
    const L = line.find(p => p.k === e.n)?.u ?? line[line.length - 1].u, last = line[line.length - 1].u;
    const at = (u: number) => {
      const c = Math.max(line[0].u, Math.min(last, u)); let s = 0; while (s < line.length - 2 && line[s + 1].u < c) s++;
      const a = line[s], b = line[s + 1], f = b.u > a.u ? (c - a.u) / (b.u - a.u) : 0, ox = (a.q.rx + (b.q.rx - a.q.rx) * f) * e.side, oz = (a.q.rz + (b.q.rz - a.q.rz) * f) * e.side, l = Math.hypot(ox, oz) || 1;
      const h = (p: typeof a) => (p.k < 0 ? high(line[zero].q, e.side) : high(p.q, e.side));
      return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, ox: ox / l, oz: oz / l, h: h(a) + (h(b) - h(a)) * f, at: e.i + e.dir * (a.k + f) };
    };
    /** how deep a disc stands inside the line, seen from every sample it reaches */
    const deep = (x: number, z: number, R: number) => {
      let worst = -1e9; const lo = Math.floor(-R / 2) - 9, hi = e.n + 14 + Math.ceil(R / 2);
      for (let k = lo; k <= hi; k++) { const q = W(e.i + e.dir * k); if (!q || (e.side > 0 ? q.openR : q.openL)) continue; const along = (x - q.x) * q.tx + (z - q.z) * q.tz; if (Math.abs(along) >= R) continue; const lat = e.side * ((x - q.x) * q.rx + (z - q.z) * q.rz); if (lat < 0) continue; worst = Math.max(worst, (e.side > 0 ? q.wallR : q.wallL) - (lat - Math.sqrt(R * R - along * along))); }
      return worst;
    };
    const put = (u: number, family: 'tower' | 'stone', form: number, size: number, top: number, out2: number, back: boolean) => {
      const p = at(u), sh = shapes[family][form], yaw = r() * Math.PI * 2, wx = -p.ox, wz = -p.oz, lx = wx * Math.cos(yaw) - wz * Math.sin(yaw), lz = wx * Math.sin(yaw) + wz * Math.cos(yaw);
      let off = sh.reach(Math.atan2(lz, lx)) * size - r() * PROTRUDE + out2;
      for (let pass = 0; ; pass++) { const d = deep(p.x + p.ox * off, p.z + p.oz * off, size * Math.max(1, sh.wide)); if (d <= PROTRUDE) break; if (pass === 4 || d > size * 0.9 + 1) return; off += d - PROTRUDE + 0.05; }
      out.push({ family, form, path: e.path, side: e.side, at: p.at, x: p.x + p.ox * off, z: p.z + p.oz * off, ox: p.ox, oz: p.oz, off, r: size, top, yaw, back });
    };
    /** shape and size for a wall of height h */
    const pick = (h: number, t: number) => {
      const top = Math.max(1.7, h * (t > 0.8 ? 1.02 + 0.12 * r() : 0.9 + 0.24 * r())), family = top < 4.6 ? 'stone' as const : 'tower' as const, form = family === 'tower' ? draw() : Math.floor(r() * 8) % 8, sh = shapes[family][form];
      return { top, family, form, size: family === 'tower' ? Math.max(2.3, Math.min(11, top / (sh.top * (0.82 + 0.4 * r())))) : Math.max(1.5, Math.min(4.8, top * (0.72 + 0.4 * r()))) };
    };
    let now = pick(at(0).h, 0), u = e.portal ? now.size + 1.5 : now.size * 0.3;
    for (let guard = 0; guard < 40; guard++) {
      put(u, now.family, now.form, now.size, now.top, 0, false);
      // (the second row closes the view on the back of the sheet; taller than the first here and there, so the outline is no stair)
      if (now.size > 1.9 && r() < 0.86) { const k = 0.68 + 0.4 * r(), b = now.top * (0.68 + 0.46 * r()), big = b >= 4.6, form = big ? draw() : Math.floor(r() * 8) % 8; put(u + (r() - 0.35) * now.size, big ? 'tower' : 'stone', form, now.size * k, b, now.size * (0.95 + 0.45 * r()), true); }
      if (u >= L - now.size * 0.2 || u >= last - 1) break;
      const next = pick(at(u + now.size * 1.25).h, (u + now.size * 1.25) / L); u = Math.min(last, u + (now.size + next.size) * (0.54 + 0.09 * r())); now = next;
    }
    // rubble before the tip, the largest pieces nearest to it
    if (!e.portal) for (let k = 0, m = 4 + Math.floor(r() * 4); k < m; k++) { const t = (k + r()) / m, s = (1.7 - 1.15 * t) * (0.6 + 0.6 * r()); put(-1 - t * 9, 'stone', Math.floor(r() * 8) % 8, s, s * (0.55 + 0.4 * r()), 0.2 + r() * 4.5, true); }
  }
  return out;
}
