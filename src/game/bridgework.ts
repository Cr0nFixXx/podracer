// ===== Bridges and jump lips, one way of building per course (2026-12-29, issue #33; Ando Prime 2026-12-30) =====
// They were the same grey girder with a strip of asphalt everywhere. Now each course builds with what it has: the Boonta-Kessel with the keel and
// the plates of the freighter, the Arena with the limestone of its aqueduct, the Dünenpass with a bow of blades the storm can blow through.
// In the high mountains the Frostspalt-Ring stacks beams that reach out over each other, the Heulerschlucht hangs its road into a harp of strings.
// The fields are modelled in Blender (tools/blender/tatooine.py and hochland.py, `bruecke_*`, `pfeiler_*`): 24 m long, 17 m half width, the road at y = 0. Here
// they are bent along the road and brought to its width: what lies further out than `CORE` keeps its size, the middle is stretched.
import * as THREE from 'three';
import { masonry, plinth, type Ground } from './anchor';
import { kitGeometry, kitPart, type KitPart } from './kits';
import { FIELD } from './suites';
import { DS, type Path, type Sample, type TrackData } from './trackBuilder';

export { FIELD };
const CORE = 14, HALF = 17, LIFT = 0.17;
/** Where it rains every day moss covers whatever looks at the sky. Not the planks the pods fly over: a deck was one green area (2026-12-31) */
const WORN = new Set(['jungle', 'canopy']);
/** how deep a field reaches below the road and where its pier begins, metres */
const DEPTH: Record<string, { deep: number; pier: number; every: number }> = { boonta: { deep: 5.7, pier: -5.3, every: 12 }, mosespa: { deep: 12.6, pier: -12.3, every: 12 }, dunepass: { deep: 3.4, pier: -2.6, every: 18 },
  frost: { deep: 3.1, pier: -3, every: 12 }, howler: { deep: 5.2, pier: -1.5, every: 12 }, jungle: { deep: 4.9, pier: -1.2, every: 12 }, canopy: { deep: 4, pier: -1.3, every: 12 },
  aquilaris: { deep: 2.9, pier: -2.8, every: 12 }, reef: { deep: 1.8, pier: -1.4, every: 12 } };
export const bridgeKit = (course: string): boolean => !!DEPTH[course] && !!kitPart(`bruecke_${course}`) && !!kitPart(`pfeiler_${course}`);

/** How far the plain road surface sinks at each sample of a path, metres (0 = it stays). The slabs and plates of a bridge are modelled in Blender,
 *  the surface of the road used to lie on top of them: every bridge looked like a street. Now it dives under the deck within some 16 m, so that
 *  the plates come out of the sand that blew onto both ends. */
export function deckSink(td: TrackData, path: Path): Float32Array | null {
  if (!bridgeKit(td.def.id)) return null;
  const S = path.samples, n = S.length, on = new Uint8Array(n), out = new Float32Array(n); let any = false;
  for (let i = 0; i < n; i++) if (S[i].bridge && !S[i].gap) on[i] = 1;
  for (let i = 1; i < n - 1; i++) { if (S[i].gap === S[i + 1].gap || S[i].bridge || S[i + 1].bridge) continue; if (S[i + 1].gap) for (let k = Math.max(0, i - FIELD + 1); k <= i; k++) on[k] = 1; else for (let k = i + 1; k < Math.min(n, i + 1 + FIELD); k++) on[k] = 1; }
  for (let i = 0; i < n; i++) { if (!on[i]) continue; let d = 0; while (d < 9 && (on[i - d] || S[i - d]?.gap) && (on[i + d] || S[i + d]?.gap)) d++; const t = Math.min(1, d / 8); out[i] = 0.72 * t * t * (3 - 2 * t); any ||= out[i] > 0; }
  return any ? out : null;
}

export interface Works { /** pieces with the middle of what they show */ parts: { geometry: THREE.BufferGeometry; x: number; y: number; z: number }[]; /** masonry of the abutments */ stones: THREE.BufferGeometry | null }

/** `slim` squeezes what hangs below the road, so that a crossing keeps its air. Vertices behind `to` are drawn onto the end. */
export function bend(K: KitPart, S: Sample[], from: number, to: number, at: THREE.Vector3, slim: number, worn = false): THREE.BufferGeometry | null {
  const mask = worn ? K.mask.slice() : K.mask; if (worn) for (let v = 0; v < mask.length / 4; v++) { const y = K.pos[v * 3 + 1], x = Math.abs(K.pos[v * 3]); if (y > -0.5 && y < 0.35 && x < HALF - 0.4) mask[v * 4 + 2] = Math.round(255 * Math.min(1, (HALF - 0.4 - x) / 3)); }
  const n = K.pos.length / 3, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), far = new Uint8Array(n), last = S.length - 1;
  for (let v = 0; v < n; v++) {
    const X = K.pos[v * 3], Y = K.pos[v * 3 + 1], raw = from + K.pos[v * 3 + 2] / DS, f = Math.min(to, Math.max(0, raw)); if (raw > to + 0.4) far[v] = 1;
    const i = Math.min(last - 1, Math.max(0, Math.floor(f))), A = S[i], B = S[i + 1].gap && !A.gap ? A : S[i + 1], t = f - i, m = (a: number, b: number) => a + (b - a) * t;
    const hw = m(A.hw, B.hw), core = Math.max(4, hw - (HALF - CORE)), ax = Math.abs(X), lat = -(ax <= CORE ? X / CORE * core : Math.sign(X) * (core + ax - CORE)), rx = m(A.rx, B.rx), rz = m(A.rz, B.rz);
    pos[v * 3] = m(A.x, B.x) + rx * lat - at.x; pos[v * 3 + 1] = m(A.y + A.ramp, B.y + B.ramp) - lat * m(A.bank, B.bank) + LIFT + (Y < 0 ? Y * slim : Y) - at.y; pos[v * 3 + 2] = m(A.z, B.z) + rz * lat - at.z;
    const a = K.nor[v * 3], b = K.nor[v * 3 + 1], c = K.nor[v * 3 + 2]; nor[v * 3] = -rx * a + A.tx * c; nor[v * 3 + 1] = b; nor[v * 3 + 2] = -rz * a + A.tz * c;
  }
  const idx: number[] = []; for (let t = 0; t < K.idx.length; t += 3) { const [a, b, c] = [K.idx[t], K.idx[t + 1], K.idx[t + 2]]; if (far[a] && far[b] && far[c]) continue; idx.push(a, b, c); }
  return idx.length ? kitGeometry({ pos, nor, uv: K.uv, tint: K.tint, mask, idx: new Uint32Array(idx) }) : null;
}

/** Every bridge of a course and the ground on both sides of its jumps. `ground` = the drawn land. */
export function bridgeworks(td: TrackData, ground: Ground, tone: [number, number, number]): Works {
  const id = td.def.id, deck = kitPart(`bruecke_${id}`)!, pier = kitPart(`pfeiler_${id}`)!, D = DEPTH[id], parts: Works['parts'] = [], stones = masonry(), lower: { q: Sample; p: Path }[] = td.paths.flatMap(p => p.samples.filter((_, i) => i % 2 === 0).map(q => ({ q, p })));
  const clear = (x: number, z: number, y: number, r: number, own: Path, idx: number) => lower.every(({ q, p }) => (p === own && Math.abs(q.s / DS - idx) < 40) || q.y > y - 6 || Math.hypot(q.x - x, q.z - z) > q.hw + r + 5);
  const foot = (s: Sample, dir: number, seed: number) => { // an abutment: a wall of rough blocks across the road, the last stones of the land
    const w = s.hw + 1.7, along = 3.4, c: [number, number][] = [[-w, -along], [w, -along], [w, along], [-w, along]].map(([a, b]) => [s.x + s.rx * a + s.tx * (b + dir * 3), s.z + s.rz * a + s.tz * (b + dir * 3)]);
    plinth(stones, c, s.y + s.ramp - Math.abs(s.bank) * s.hw - 0.34, (x, z) => Math.min(ground(x, z), s.y - 1), { tone, course: 1.25, long: 2.3 }, seed);
  };
  const run = (path: Path, a: number, b: number, piers: boolean) => {
    const S = path.samples;
    for (let from = a; from < b - 1; from += FIELD) {
      const s = S[Math.min(S.length - 1, from + 6)], at = new THREE.Vector3(s.x, s.y, s.z); let air = 1e9;
      for (const { q, p } of lower) if (p !== path || Math.abs(q.s / DS - from) > 60) { const d = Math.hypot(q.x - s.x, q.z - s.z); if (d < q.hw + s.hw + 14 && q.y < s.y - 5) air = Math.min(air, s.y - q.y - Math.max(q.roof || 0, 11) - 1.4); }
      const g = bend(deck, S, from, Math.min(b, from + FIELD), at, Math.max(0.22, Math.min(1, air / D.deep)), WORN.has(id)); if (g) parts.push({ geometry: g, x: at.x, y: at.y, z: at.z });
    }
    if (piers) for (let i = a + D.every; i < b - 5; i += D.every) {
      const s = S[i], y = s.y + s.ramp + D.pier, k = s.hw / HALF, legs = [-0.86, 0, 0.86].map(u => [s.x + s.rx * u * s.hw, s.z + s.rz * u * s.hw] as const); if (!legs.every(([x, z]) => clear(x, z, s.y, 2.6, path, i))) continue;
      const low = Math.min(...legs.map(([x, z]) => ground(x, z))) - 2.5; if (y - low < 3) continue;
      const m = new THREE.Matrix4().makeRotationY(Math.atan2(s.tx, s.tz)).scale(new THREE.Vector3(k, 1, 1)); // (as many lengths of the pier as it takes to reach the ground, the last one stands in it)
      for (let top = y, n = 0; top > low && n < 6; top -= 23.6, n++) { const g = pier.geometry.clone().applyMatrix4(m); parts.push({ geometry: g, x: s.x, y: top, z: s.z }); }
    }
  };
  for (const path of td.paths) {
    const S = path.samples, n = S.length; let a = -1;
    for (let i = 0; i < n; i++) { const on = !!S[i].bridge && !S[i].gap; if (on && a < 0) a = i; if ((!on || i === n - 1) && a >= 0) { const b = on ? i : i - 1; if (b - a >= 6) { run(path, a, b, true); foot(S[a], -1, a); foot(S[b], 1, b); } a = -1; } }
    // the lips of a jump: the last and the first field of the road are built, the rest is land
    for (let i = 1; i < n - 1; i++) { if (S[i].gap === S[i + 1].gap || S[i].bridge || S[i + 1].bridge) continue; if (S[i + 1].gap) { run(path, Math.max(0, i - FIELD), i, false); foot(S[Math.max(0, i - 2)], 0, i); } else { run(path, i + 1, Math.min(n - 1, i + 1 + FIELD), false); foot(S[Math.min(n - 1, i + 3)], 0, i); } }
  }
  return { parts, stones: stones.idx.length ? kitGeometry({ pos: new Float32Array(stones.pos), nor: new Float32Array(stones.nor), uv: new Float32Array(stones.uv), tint: new Uint8Array(stones.tint), mask: new Uint8Array(stones.mask), idx: new Uint32Array(stones.idx) }) : null };
}
