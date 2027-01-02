// ===== What stands along the two courses of the ocean world (steps 2P, 2PA, 2PB, 2026-12-29; new buildings 2PJ, 2PK, 2027-01-02) =====
// Issue #71: houses under scallop roofs, sails and bright corals looked childish and friendly, and there were far too many small things. All of them are gone. All shapes are our own,
// modelled in Blender (tools/blender/druckwerk.py, ringwrack.py, rocks in aquilaris.py), and no part stands on both courses.
// Küstenlauf, the pressure works: a people of the deep nobody ever sees. Only their machines break the surface, they hold, pump, dam and let off pressure.
// Hufeisenriff, the fallen ring: an inhabited ring came down from orbit and broke in the shallows. The horseshoe the road follows is what is left of it, the reef grows over it.
// Few and large instead of many and small: two capsules at a tower instead of six houses, a third of the loose pieces.
// Where things stand on land follows from the track alone (`tideStands`), so land, rocks and stories keep clear of them. Looks only, the physics knows none of it.
import * as THREE from 'three/webgpu';
import { openWard } from '../cellWard';
import { skinFor } from '../buildings';
import type { Seat } from '../buildings/parts';
import { kitPart } from '../kits';
import { TUNNEL_SHOULDER, type Sample, type TrackData } from '../trackBuilder';
import type { Stand } from './baroonda';
import { beside, CourseSet, h2, v3, type Input, type Place } from './shared';

export const onCoast = (td: TrackData) => td.def?.id === 'aquilaris', onReef = (td: TrackData) => td.def?.id === 'reef', onTide = (td: TrackData) => onCoast(td) || onReef(td);

type Spot = readonly [at: number, side: 1 | -1, out: number, size: number];
export interface Plan { /** name of the group in the scene */ name: string; /** what lies along the edge of the road: part, up to which share of the dice, size (from, to), reach at size 1 */ fringe: readonly (readonly [part: string, share: number, small: number, big: number, arm: number])[]; /** arch inside of tunnels */ rib: string; /** the cliffs begin right beside the road, however big they are */ snug?: boolean; /** houses at the foot of a tower, 6 if not given */ huts?: number; /** every other run of cliffs is this instead */ wreck?: string; /** caves stay as nature made them: arches stand in built tunnels only */ bare?: boolean; /** stretches that keep their own scenery */ keep?: (td: TrackData, i: number) => boolean; /** ground the course uses for something else (2MR, 2NR) */ avoid?: (td: TrackData) => Place[]; /** 2QF: samples of the main road without any rubble along the edge: a floor of plates lies there */ swept?: (td: TrackData, i: number) => boolean; /** long cliffs beside the road: part, how many, metres from the edge (from, to), size (from, to), half their length */ walls: readonly [part: string, n: number, near: number, far: number, small: number, big: number, half: number]; /** a landmark with its hamlet */ towers: readonly Spot[]; /** arches over the road */ gates: readonly number[]; /** what stands alone: part, how often, metres from the edge (from, to), size (from, to), radius */ loose: readonly (readonly [part: string, n: number, near: number, far: number, small: number, big: number, r: number])[]; tower: string; house: string | readonly string[]; gate: string; lamp: string; extra: readonly (readonly [part: string, ...Spot, r: number])[]; /** 2PF: parts of `extra` nothing big may stand in front of */ open?: readonly string[] }
/** One plan per course. Other worlds add theirs (courses/oovo.ts): the way of finding places is the same everywhere. */
export const PLANS: Record<string, Plan> = {
  aquilaris: {
    name: 'Küstenlauf', huts: 2, open: ['entlastung', 'gleiterdock', 'kieldock'], rib: 'tunnelspant', fringe: [['kreideblock', 0.6, 0.5, 1.5, 4.9], ['kreidezahn', 1, 0.45, 1.35, 4.6]],
    tower: 'druckturm', house: 'tiefenkammer', gate: 'sperrtor', lamp: 'signalstab',
    towers: [[0.02, 1, 32, 1.42], [0.058, -1, 29, 1.31], [0.108, 1, 37, 1.49], [0.142, -1, 27, 1.56], [0.178, 1, 31, 1.35], [0.212, 1, 27, 1.28], [0.252, -1, 30, 1.42], [0.334, 1, 31, 1.35], [0.386, -1, 29, 1.28], [0.432, 1, 29, 1.42], [0.455, -1, 31, 1.59], [0.486, 1, 29, 1.35], [0.582, -1, 30, 1.42], [0.622, 1, 29, 1.35], [0.655, -1, 27, 1.28], [0.722, 1, 29, 1.42], [0.756, -1, 31, 1.35], [0.795, 1, 29, 1.49], [0.828, -1, 27, 1.28], [0.862, 1, 29, 1.35], [0.914, -1, 30, 1.42], [0.946, 1, 29, 1.28], [0.974, -1, 30, 1.49]],
    gates: [0.045, 0.21, 0.4, 0.584, 0.69, 0.822, 0.922, 0.98],
    walls: ['kreidegrat', 92, 7, 20, 0.62, 1.2, 41], loose: [['kreidenadel', 84, 13, 120, 0.5, 1.45, 13], ['kondensator', 15, 19, 34, 0.9, 1.25, 15], ['tiefenkammer', 15, 14, 42, 1, 1.5, 10.5]],
    // (2PC: two places that tell a story, three times each round the course, where nothing stood before)
    extra: [['pumpwerk', 0.0801, 1, 26, 1.1, 20], ['tauchschacht', 0.1521, 1, 25, 1.1, 19], ['pumpwerk', 0.5004, -1, 26, 1.1, 20], ['tauchschacht', 0.4524, -1, 25, 1.1, 19], ['pumpwerk', 0.8127, 1, 26, 1.1, 20], ['tauchschacht', 0.6445, 1, 25, 1.1, 19], ['wirbelkammer', 0.136, 1, 40, 1.15, 20], ['wirbelkammer', 0.158, -1, 38, 1, 20], ['wirbelkammer', 0.446, 1, 38, 1.2, 20], ['wirbelkammer', 0.466, -1, 40, 1.05, 20], ['wirbelkammer', 0.605, 1, 34, 1, 20], ['wirbelkammer', 0.74, 1, 34, 1, 20], ['wirbelkammer', 0.935, -1, 34, 1, 20], ['kondensator', 0.012, -1, 20, 1.2, 15], ['kondensator', 0.03, 1, 20, 1.15, 15], ['kondensator', 0.99, 1, 20, 1.2, 15],
      // (2PF, 2027-01-02: three works one can see from afar, where the view ahead was empty)
      // (the battery comes first: the free view before the yard would push it away)
      ['entlastung', 0.0745, -1, 21, 1.15, 17], ['kieldock', 0.087, -1, 21, 1.1, 20], ['kieldock', 0.436, -1, 21, 1.15, 20], ['kieldock', 0.748, -1, 21, 1.1, 20], ['kieldock', 0.966, 1, 21, 1.1, 20],
      ['entlastung', 0.207, -1, 21, 1.15, 17], ['entlastung', 0.288, 1, 21, 1.05, 17], ['entlastung', 0.472, 1, 21, 1.15, 17], ['entlastung', 0.707, -1, 21, 1.1, 17], ['entlastung', 0.874, -1, 21, 1.1, 17],
      ['gleiterdock', 0.04, 1, 21, 1.1, 18], ['gleiterdock', 0.118, 1, 21, 1.05, 18], ['gleiterdock', 0.188, 1, 21, 1.1, 18], ['gleiterdock', 0.338, -1, 21, 1.15, 18], ['gleiterdock', 0.405, 1, 21, 1.1, 18], ['gleiterdock', 0.625, -1, 21, 1.1, 18], ['gleiterdock', 0.682, 1, 21, 1.1, 18]],
  },
  reef: {
    name: 'Hufeisenriff', huts: 2, wreck: 'ringwand', open: ['ringkern', 'kuehlschacht'], rib: 'ringspant', fringe: [['riffstock', 0.52, 0.55, 1.5, 4.4], ['riffbusch', 1, 0.6, 1.5, 4.2]],
    tower: 'ringsaeule', house: 'rettungskapsel', gate: 'ringjoch', lamp: 'notbake',
    towers: [[0.012, -1, 29, 1.43], [0.05, 1, 27, 1.29], [0.066, -1, 26, 1.22], [0.168, 1, 27, 1.36], [0.198, -1, 30, 1.63], [0.222, 1, 30, 1.5], [0.244, -1, 27, 1.29], [0.282, 1, 27, 1.36], [0.32, -1, 26, 1.22], [0.356, 1, 29, 1.5], [0.395, -1, 26, 1.29], [0.428, 1, 27, 1.36], [0.478, -1, 27, 1.43], [0.502, 1, 30, 1.63], [0.534, -1, 27, 1.36], [0.566, 1, 26, 1.22], [0.596, -1, 26, 1.29], [0.644, 1, 27, 1.36], [0.672, -1, 26, 1.22], [0.7, 1, 27, 1.43], [0.735, -1, 29, 1.56], [0.764, 1, 27, 1.36], [0.79, -1, 27, 1.29], [0.83, 1, 26, 1.36], [0.858, -1, 26, 1.29], [0.9, 1, 29, 1.5], [0.955, -1, 27, 1.36], [0.982, 1, 29, 1.5]],
    gates: [0.05, 0.18, 0.312, 0.448, 0.584, 0.725, 0.846, 0.966],
    walls: ['riffwand', 124, 6, 17, 0.6, 1.35, 37], loose: [['leitungen', 48, 5, 24, 0.9, 1.9, 5.6], ['radiator', 42, 6, 28, 1, 1.9, 6.4], ['deckscheibe', 27, 9, 36, 0.9, 1.7, 9.5], ['tankkugel', 21, 14, 48, 0.8, 1.5, 12.5], ['rettungskapsel', 12, 13, 36, 1, 1.5, 10]],
    extra: [['datenkern', 0.522, 1, 23, 1.15, 17], ['bergekrake', 0.5971, 1, 21, 1.15, 16], ['datenkern', 0.0715, 1, 23, 1.15, 17], ['bergekrake', 0.9725, -1, 21, 1.15, 16], ['datenkern', 0.3718, 1, 23, 1.15, 17], ['bergekrake', 0.1788, -1, 21, 1.15, 16], ['loge', 0.2, 1, 17, 1.1, 19], ['loge', 0.206, 1, 17, 1.1, 19], ['loge', 0.212, 1, 17, 1.1, 19], ['loge', 0.214, -1, 17, 1.1, 19], ['loge', 0.22, -1, 17, 1.1, 19], ['loge', 0.504, -1, 17, 1.05, 19], ['loge', 0.51, -1, 17, 1.05, 19], ['loge', 0.01, 1, 16, 1, 19], ['loge', 0.99, -1, 16, 1, 19],
      ['ringkern', 0.052, 1, 19, 1.1, 13.5], ['ringkern', 0.186, 1, 19, 1.15, 13.5], ['ringkern', 0.318, 1, 19, 1.1, 13.5], ['ringkern', 0.446, 1, 19, 1.15, 13.5], ['ringkern', 0.57, 1, 19, 1.1, 13.5], ['ringkern', 0.712, 1, 19, 1.15, 13.5], ['ringkern', 0.856, 1, 19, 1.1, 13.5], ['ringkern', 0.935, -1, 19, 1.1, 13.5],
      ['kuehlschacht', 0.232, -1, 22, 1.05, 18], ['kuehlschacht', 0.364, 1, 22, 1.1, 18], ['kuehlschacht', 0.415, -1, 22, 1.05, 18], ['kuehlschacht', 0.541, 1, 22, 1.1, 18], ['kuehlschacht', 0.606, 1, 22, 1.05, 18], ['kuehlschacht', 0.678, 1, 22, 1.1, 18], ['kuehlschacht', 0.757, 1, 22, 1.05, 18]],
  },
};

/** how far a part reaches towards the road from its middle at size 1, where that is more than the ground it takes */
export const REACH: Record<string, number> = { radiator: 7, leitungen: 6, kreidenadel: 14 };
const seen = new WeakMap<TrackData, Stand[]>();
/** the model's +x looks at the road */
const facing = (s: Sample, side: number) => Math.atan2(side * s.rz, -side * s.rx);
/** metres to the nearest edge of any road, asked some ten thousand times: a grid of forty metres knows who is near */
function edges(td: TrackData) {
  const C = 40, cells = new Map<number, Sample[]>(), key = (i: number, j: number) => i * 65536 + j; for (const p of td.paths) p.samples.forEach((s, j) => { if (j % 2) return; const k = key(Math.floor(s.x / C), Math.floor(s.z / C)), l = cells.get(k); if (l) l.push(s); else cells.set(k, [s]); });
  return (x: number, z: number) => { let d = 100; const a = Math.floor(x / C), b = Math.floor(z / C); for (let i = a - 4; i <= a + 4; i++) for (let j = b - 4; j <= b + 4; j++) for (const s of cells.get(key(i, j)) ?? []) d = Math.min(d, Math.hypot(s.x - x, s.z - z) - s.hw); return d; };
}

/** height of the foot of a part on dry land: it follows the lowest of five points, is lifted by what its foundations allow and stays under the road.
 *  The probe and the tests ask the same function (2MX: the height of the land in the middle alone said nothing about what one sees from the road). */
export function footOf(s: Stand, q: Sample, heightAt: (x: number, z: number) => number): number {
  const r = s.r * 0.55, ground = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(([a, b]) => heightAt(s.x + a, s.z + b)), low = Math.min(...ground), mid = ground.reduce((a, b) => a + b, 0) / 5, road = q.y + q.ramp - s.side * q.hw * q.bank;
  return Math.max(Math.min(mid, low + 4) - 0.3, Math.min(low + (LIFT[s.part] ?? 0) * s.k, road - 2.5));
}

export function tideStands(td: TrackData): Stand[] {
  let out = seen.get(td); if (out) return out; out = []; seen.set(td, out); if (!PLANS[td.def?.id]) return out;
  const plan = PLANS[td.def.id], S = td.main.samples, N = S.length, closed = td.def.type === 'circuit', list = out, edge = edges(td), at = (i: number) => S[closed ? ((i % N) + N) % N : Math.max(0, Math.min(N - 1, i))];
  const free = plan.keep ? new Set(S.filter((_, i) => plan.keep!(td, i))) : null, calm = (s: Sample) => !free?.has(s) && !s.gap && !s.roof && !s.bridge && !s.underpass && s.ramp === 0 && !s.openL && !s.openR;
  const held = plan.avoid?.(td) ?? []; for (const p of held) list.push({ part: '', i: 0, side: 1, out: 0, x: p.x, z: p.z, yaw: 0, k: 1, r: p.r });
  /** the nearest place to a fraction of the course where the ground, or the water, beside the road is free */
  const put = (part: string, f: number, side: 1 | -1, far: number, r: number, k = 1, turn = 0, reach = 26, close = 0.88, need = Math.min(far * 0.86, r + 2.5)): Stand | null => {
    for (let q = 0; q <= reach; q++) for (const w of q ? [1, -1] : [1]) {
      const i = Math.round(f * N) + q * 7 * w; if (i < 26 || i > N - 26) continue; const s = at(i); if (!calm(s) || !calm(at(i - 12)) || !calm(at(i + 12))) continue; const off = Math.max(s.hw, (side > 0 ? s.wallR : s.wallL) || 0) + far, p = beside(s, side * off);
      if (edge(p.x, p.z) < need || list.some(o => Math.hypot(o.x - p.x, o.z - p.z) < Math.max(8, close * (o.r + r)))) continue;
      const g: Stand = { part, i, side, out: far, x: p.x, z: p.z, yaw: facing(s, side) + turn, k, r }; list.push(g); return g;
    }
    return null;
  };
  // The gates first: both feet need ground, and no other road may run under them. The middle lies over the road and keeps no place for itself.
  for (const f of plan.gates) for (let q = 0; q <= 22; q++) {
    const i = Math.round(f * N) + (q % 2 ? -1 : 1) * Math.ceil(q / 2) * 8; if (i < 120 || i > N - 120) continue; const s = at(i); if (s.hw > 36.5 || ![-30, -18, -8, 0, 8, 18, 30].every(o => calm(at(i + o)) && !at(i + o).zeroG)) continue;
    const k = (s.hw + 12.4) / 41, two = ([1, -1] as const).map(sd => ({ sd, p: beside(s, sd * 42 * k) })); if (two.some(({ p }) => edge(p.x, p.z) < 6 || list.some(o => Math.hypot(o.x - p.x, o.z - p.z) < o.r + 11))) continue;
    if (td.paths.some(p => p.samples.some((o, j) => j % 4 === 0 && !(p === td.main && Math.min(Math.abs(j - i), closed ? N - Math.abs(j - i) : 1e9) < 72) && Math.hypot(o.x - s.x, o.z - s.z) < 52 * k + o.hw))) continue;
    list.push({ part: plan.gate, i, side: 1, out: 0, x: s.x, z: s.z, yaw: Math.atan2(-s.rz, s.rx), k, r: 0 }); for (const { sd, p } of two) list.push({ part: '', i, side: sd, out: 12, x: p.x, z: p.z, yaw: 0, k: 1, r: 10.5 }); break;
  }
  for (const [part, f, sd, d, k, r] of plan.extra) {
    const g = put(part, f, sd, d, r * k, k, 0, 30, 0.8); if (!g || !plan.open?.includes(part)) continue;
    // (2PF: a cliff ahead of it hid the first of them until one was beside it. From 60 to 190 m before it the ground next to the road stays low)
    for (const back of [30, 46, 62, 78, 94]) { const s = at(g.i - back), p = beside(s, sd * (Math.max(s.hw, (sd > 0 ? s.wallR : s.wallL) || 0) + 17)); if (calm(s) && edge(p.x, p.z) > 9) list.push({ part: '', i: g.i - back, side: sd, out: 17, x: p.x, z: p.z, yaw: 0, k: 1, r: 13 }); }
  }
  plan.towers.forEach(([f, sd, d, k], n) => {
    const t = put(plan.tower, f, sd, d, 14.5 * k, k, (h2(n, 4) - 0.5) * 0.7); if (!t) return; const g = t.i / N;
    for (let j = 0; j < (plan.huts ?? 6); j++) put(typeof plan.house === 'string' ? plan.house : plan.house[Math.floor(h2(n * 7 + j, 5) * plan.house.length)], g + (j - 2.5) * 0.0036, j % 3 === 2 ? (sd > 0 ? -1 : 1) : sd, 14 + 27 * h2(n * 7 + j, 8), 9.8, 0.82 + 0.4 * h2(n * 7 + j, 9), (h2(n, 11 + j) - 0.5) * 1.1, 12);
  });
  // Cliffs along the road, in runs of two or three on one side, the other side open to the sea. They are long, so five places along them have to be free.
  { const [part, n, near, far, small, big, half] = plan.walls; for (let j = 0; j < n; j++) {
    const run = Math.floor(j / 2.6), f = 0.014 + 0.972 * (run + 0.4 * h2(run, 41)) * 2.6 / n, sd = h2(run, 42) > 0.5 ? 1 : -1; let k = small + (big - small) * h2(j, 43); const L = half * k;
    for (let q = 0; q <= 16; q++) { const i = Math.round(f * N + (j % 3) * L * 0.92) + (q % 2 ? -1 : 1) * Math.ceil(q / 2) * 9; if (i < 70 || i > N - 70) continue; const s = at(i); if (![-1, -0.5, 0, 0.5, 1].every(u => calm(at(i + Math.round(u * L / 2))))) continue;
      const c = beside(s, sd * (Math.max(s.hw, (sd > 0 ? s.wallR : s.wallL) || 0) + (plan.snug ? 12.5 * k + 2.8 + (far - near) * h2(j, 44) ** 2 : near + (far - near) * h2(j, 44) + 7 * k))), five = [-0.9, -0.45, 0, 0.45, 0.9].map(u => ({ x: c.x + s.tx * u * L, z: c.z + s.tz * u * L })); if (five.some(p => edge(p.x, p.z) < 12.5 * k + 2 || list.some(o => o.r > 0 && Math.hypot(o.x - p.x, o.z - p.z) < 0.68 * (o.r + 12 * k)))) continue;
      list.push({ part: plan.wreck && run % 2 ? plan.wreck : part, i, side: sd as 1 | -1, out: near, x: c.x, z: c.z, yaw: facing(s, sd), k, r: 11 * k }); for (const p of [five[0], five[1], five[3], five[4]]) list.push({ part: '', i, side: sd as 1 | -1, out: near, x: p.x, z: p.z, yaw: 0, k: 1, r: 10.5 * k }); break; }
  } }
  // what lies between them, in clumps and with room to look out to sea
  plan.loose.forEach(([part, n, near, far, small, big, r], c) => { for (let j = 0; j < n; j++) { const clump = Math.floor(j / 3), f = 0.008 + 0.984 * ((clump + 0.5 * h2(clump, c + 31)) * 3 / n) + (j % 3) * (0.0026 + 0.002 * h2(j, c + 32)), k = small + (big - small) * h2(j, c + 34) ** 1.5, arm = (REACH[part] ?? r) * k + 1.2; put(part, f % 1, h2(clump, c + 33) > 0.5 ? 1 : -1, Math.max(arm + 0.5, near + (far - near) * h2(j, c + 35) ** 1.6), r * k, k, (h2(j, c + 36) - 0.5) * (part === 'radiator' ? 0.9 : 6.28), 8, 0.74, arm); } });
  out.splice(0, held.length); // (they only kept others away)
  return out;
}
/** ground the land has to leave open */
export const tidePlaces = (td: TrackData): Place[] => tideStands(td).filter(s => s.r > 0).map(s => ({ x: s.x, z: s.z, r: s.r }));

const PIH = Math.PI / 2;
/** how far below its origin a part still reaches, as a share of nothing left bare: so much higher than the ground it may stand, to be seen from the road */
export const LIFT: Record<string, number> = { kreidenadel: 14, kreidegrat: 13, riffwand: 11, ringwand: 9, druckturm: 10, tiefenkammer: 8, wirbelkammer: 10, kondensator: 10, pumpwerk: 10, tauchschacht: 9, entlastung: 11, gleiterdock: 10, kieldock: 10, ringsaeule: 9, rettungskapsel: 6, leitungen: 5, radiator: 5, deckscheibe: 5, tankkugel: 6, loge: 7, datenkern: 8, bergekrake: 8, ringkern: 8, kuehlschacht: 8 };
/** from how far a part is still drawn, m */
export const FAR: Record<string, number> = { kreidenadel: 3400, ringwand: 3400, wirbelkammer: 2400, pumpwerk: 2800, tauchschacht: 2600, entlastung: 3200, gleiterdock: 2800, kieldock: 2800, loge: 2200, datenkern: 2800, bergekrake: 2200, ringkern: 3200, kuehlschacht: 2800, kondensator: 1800 };
/** built on a plinth of their own: the top of it stays above the water */
const PLINTH = new Set(['druckturm', 'wirbelkammer', 'kondensator', 'pumpwerk', 'tauchschacht', 'entlastung', 'gleiterdock', 'kieldock', 'loge']);
/** parts that swim where the water is deep enough */
const FLOATS = new Set(['lotse']);

export class Gezeitenkueste extends CourseSet {
  protected readonly things: { m: THREE.Object3D; x: number; z: number; far: number }[] = []; private readonly afloat: { m: THREE.Object3D; y: number; beat: number; roll: number; yaw: number }[] = []; private readonly wheels: { m: THREE.Object3D; speed: number }[] = []; private readonly sea: number;
  constructor(o: Input) {
    super(o, PLANS[o.td.def.id].name); const { td, heightAt } = o, S = td.main.samples; this.sea = td.seaY ?? -1e9; const plan = PLANS[td.def.id];
    for (const s of tideStands(td)) {
      if (!s.part) continue; const q = S[s.i];
      if (s.part === plan.gate) { const m = this.show(s.part, s.k); if (!m) continue; m.position.set(s.x, q.y + q.ramp, s.z); m.rotation.y = s.yaw + (h2(s.i, 3) > 0.5 ? Math.PI : 0); this.stay(m, 2800); continue; }
      const r = s.r * 0.55, ground = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(([a, b]) => heightAt(s.x + a, s.z + b)), deep = Math.max(...ground) < this.sea - 1.1;
      const m = this.show(s.part, s.k); if (!m) continue; const road = q.y + q.ramp - s.side * q.hw * q.bank, wet = this.sea + (s.part === 'kreidenadel' ? -0.6 : PLINTH.has(s.part) ? 0.5 : -1.2 * s.k), y = FLOATS.has(s.part) && deep && road < this.sea + 7 ? this.sea + 0.35 : Math.max(footOf(s, q, heightAt), wet); m.position.set(s.x, y, s.z); m.rotation.y = s.yaw; if (s.part === plan.walls[0] || s.part === plan.wreck) { m.scale.y = s.k * (0.72 + 0.62 * h2(s.i, 63)); if (h2(s.i, 64) > 0.55) m.rotation.y += Math.PI; } // (no two stretches of cliff are alike: another height, or the side away from the paths)
      this.stay(m, FAR[s.part] ?? (s.part === plan.tower || s.part === plan.walls[0] ? 3400 : 1300)); if (FLOATS.has(s.part) && deep && y < this.sea + 1) this.afloat.push({ m, y, beat: h2(s.i, 61) * 6.28, roll: 0.014, yaw: s.yaw });
      if (s.part === 'wirbelkammer') { const w = this.show('wirbelrad', s.k); if (w) { w.position.set(s.x, y + 12.4 * s.k, s.z); w.rotation.order = 'YXZ'; w.rotation.y = s.yaw; this.stay(w, 2200); this.wheels.push({ m: w, speed: (h2(s.i, 62) > 0.5 ? 1 : -1) * 0.22 }); } }
      if (s.part === 'loge') { const seats: Seat[] = []; for (let k = 0; k < 5; k++) for (let z = -15.6; z <= 15.6; z += 0.82) seats.push({ x: 3.2 - 2.1 * k, y: 6.18 + 1.2 * k + (h2(k, z) > 0.62 ? -0.35 : 0.06), z, yaw: PIH, stand: h2(k, z) > 0.62 } as Seat); const g = new THREE.Group(); g.position.copy(m.position); g.rotation.y = s.yaw; g.scale.setScalar(s.k); this.group.add(g); this.people(seats, g, 0.72, s.i); }
    }
    if (onTide(td)) for (const i of td.main.closed ? [td.startIdx] : [td.startIdx, td.finishIdx]) { const q = S[i], m = this.show(plan.gate, (q.hw + 12.4) / 41); if (!m) continue; m.name = 'Starttor'; m.position.set(q.x, q.y + q.ramp, q.z); m.rotation.y = Math.atan2(q.tx, q.tz); this.stay(m, 3400); } // (2PJ: start and finish under the same kind of gate, boards and lamps hang from it, buildings/start.ts)
    this.lamps(plan.lamp); this.fringe(); if (onCoast(td)) this.boats(); this.tubes(plan.rib); this.update(0);
  }
  protected show(part: string, k: number): THREE.Mesh | null { const K = kitPart(part); if (!K) return null; const m = new THREE.Mesh(K.geometry, skinFor(this.o.skins, part)); m.name = part; m.scale.setScalar(k); m.castShadow = m.receiveShadow = true; this.group.add(m); return m; }
  protected stay(m: THREE.Object3D, far: number) { this.things.push({ m, x: m.position.x, z: m.position.z, far: far * far }); }
  /** a loose row of lights on both sides, closer before a bend */
  private lamps(part: string) {
    const { td, edgeDist, heightAt } = this.o; for (const path of td.paths) { const P = path.samples, n = P.length; for (const sd of [1, -1]) for (let i = 18 + (sd > 0 ? 0 : 11), j = 0; i < n - 12; i += 20 + Math.floor(12 * h2(j, sd + 71)), j++) { const s = P[i]; if (s.gap || s.roof || s.zeroG || s.bridge || s.lake || (sd > 0 ? s.openR : s.openL)) continue; const p = beside(s, sd * (Math.max(s.hw, (sd > 0 ? s.wallR : s.wallL) || 0) + 2.5)); if (edgeDist(p.x, p.z) < 2) continue; const road = s.y + s.ramp - sd * s.hw * s.bank, y = Math.max(heightAt(p.x, p.z) - 0.1, road - 1.5); if (y > road + 3) continue; const m = this.show(part, 1.05 + 0.35 * h2(j, sd + 72)); if (!m) return; m.position.set(p.x, y, p.z); m.rotation.y = facing(s, sd); this.stay(m, 620); } }
  }
  /** The edge of the road was one even row of stones. Small cliffs or heads of reef stand among them and behind them now, close, then far apart, of every size.
   *  They are many, so they are drawn in groups of three hundred metres. */
  private fringe() {
    const { td, edgeDist, heightAt } = this.o, kinds = PLANS[td.def.id].fringe, stands = tideStands(td).filter(s => s.r > 0), cells = new Map<string, { part: string; list: THREE.Matrix4[]; x: number; z: number }>(), up = v3(0, 1, 0);
    for (const path of td.paths) for (const sd of [1, -1]) { const P = path.samples; for (let i = 14, j = 0; i < P.length - 14; j++) {
      const dense = h2(Math.floor(i / 46) + path.id * 31, sd + 91); i += 3 + Math.floor((dense > 0.6 ? 5 : dense > 0.25 ? 13 : 40) * (0.4 + h2(j, sd + 92 + path.id))); if (i >= P.length - 14) break; const s = P[i], rock = (sd > 0 ? s.hR : s.hL) > 0; if (s.gap || s.roof || s.zeroG || s.bridge || s.underpass || s.lake || s.canyon || (sd > 0 ? s.openR : s.openL) || (!rock && h2(j, sd + 93) > 0.4) || (path === td.main && PLANS[td.def.id].swept?.(td, i))) continue;
      const pick = h2(j, sd + 94 + path.id), [part, , small, big, arm] = kinds.find(k => pick < k[1])!, k = small + (big - small) * h2(j, sd + 95) ** 1.7, d = arm * k + 1.3 + 6 * h2(j, sd + 96) ** 2, p = beside(s, sd * (Math.max(s.hw, (sd > 0 ? s.wallR : s.wallL) || 0) + d)); if (edgeDist(p.x, p.z) < arm * k + 0.8 || stands.some(o => Math.hypot(o.x - p.x, o.z - p.z) < o.r * 0.8 + 2 * k)) continue;
      const road = s.y + s.ramp - sd * s.hw * s.bank, ground = Math.min(heightAt(p.x, p.z), heightAt(p.x + s.rx * sd * 3 * k, p.z + s.rz * sd * 3 * k)), y = Math.max(ground - 0.3 * k, road - 1.4); if (y > road + 5 || ground < y - 4.2 * k) continue;
      const key = `${part},${Math.round(p.x / 300)},${Math.round(p.z / 300)}`; let c = cells.get(key); if (!c) cells.set(key, c = { part, list: [], x: 0, z: 0 }); c.list.push(new THREE.Matrix4().compose(v3(p.x, y, p.z), new THREE.Quaternion().setFromAxisAngle(up, facing(s, sd) + (h2(j, sd + 97) > 0.5 ? Math.PI : 0) + (h2(j, sd + 98) - 0.5) * 0.7), v3(k, k * (0.75 + 0.6 * h2(j, sd + 99)), k))); c.x += p.x; c.z += p.z;
    } }
    for (const c of cells.values()) { const K = kitPart(c.part); if (!K) return; const m = this.keep(new THREE.InstancedMesh(K.geometry, skinFor(this.o.skins, c.part), c.list.length)); c.list.forEach((q, i) => m.setMatrixAt(i, q)); m.computeBoundingSphere(); m.name = c.part; m.castShadow = m.receiveShadow = true; this.group.add(m); this.things.push({ m, x: c.x / c.list.length, z: c.z / c.list.length, far: 900 * 900 }); }
  }
  /** boats with outriggers, at anchor wherever there is water within sight of the road */
  private boats() {
    const { td, edgeDist, heightAt } = this.o, S = td.main.samples, stands = tideStands(td), at: { x: number; z: number }[] = []; for (let i = 20, j = 0; i < S.length - 20 && at.length < 34; i += 38, j++) for (const sd of [1, -1]) { if (h2(j, sd + 81) < 0.3) continue; const s = S[i]; for (let q = 0; q < 3; q++) { const p = beside(s, sd * (s.hw + 13 + 95 * h2(j * 3 + q, sd + 82))); if (heightAt(p.x, p.z) > this.sea - 1.3 || edgeDist(p.x, p.z) < 10 || at.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 24) || stands.some(o => o.r && Math.hypot(o.x - p.x, o.z - p.z) < o.r + 9)) continue; const m = this.show('lotse', 0.9 + 0.5 * h2(j, sd + 83)); if (!m) return; const yaw = h2(j, 84) * 6.28; m.position.set(p.x, this.sea + 0.2, p.z); m.rotation.order = 'YXZ'; m.rotation.y = yaw; this.stay(m, 1500); this.afloat.push({ m, y: this.sea + 0.2, beat: h2(j, sd + 85) * 6.28, roll: 0.07, yaw }); at.push(p); break; } }
  }
  /** ribs of shell or of coral in the tubes under the sea, where every tube had the same black hoops */
  private tubes(part: string) {
    const turn = new THREE.Matrix4(), lean = new THREE.Matrix4(), up = v3(0, 1, 0);
    const free = openWard(this.o.td); for (const path of this.o.td.paths) { const P = path.samples; for (let i = 6; i < P.length - 6; i += 12) { const s = P[i]; if (free && path === this.o.td.main && s.tun === 1 || !(s.roof > 0) || !(P[i - 5].roof > 0) || !(P[i + 5].roof > 0) || PLANS[this.o.td.def.id].bare && s.tun === 3) continue; const m = this.show(part, 1); if (!m) return; lean.set(1, 0, 0, 0, s.bank, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); turn.compose(v3(s.x, s.y + s.ramp + 1.5, s.z), new THREE.Quaternion().setFromAxisAngle(up, Math.atan2(s.tx, s.tz)), v3(1, 1, 1)).multiply(lean).scale(v3((s.hw + TUNNEL_SHOULDER - 0.05) / 28, (s.roof - 1.6) / 26, 1)); m.matrixAutoUpdate = false; m.matrix.copy(turn); this.things.push({ m, x: s.x, z: s.z, far: 640 * 640 }); } }
  }
  update(t: number, eye?: THREE.Vector3, pods?: { pos: THREE.Vector3; dead: number }[]) {
    super.update(t, eye, pods); if (eye) for (const q of this.things) q.m.visible = (eye.x - q.x) ** 2 + (eye.z - q.z) ** 2 < q.far;
    for (const w of this.wheels) if (w.m.visible) w.m.rotation.z = t * w.speed; for (const f of this.afloat) if (f.m.visible) { f.m.position.y = f.y + 0.22 * Math.sin(t * 0.8 + f.beat) + 0.1 * Math.sin(t * 1.7 + f.beat * 2); f.m.rotation.x = f.roll * Math.sin(t * 0.7 + f.beat * 1.3); f.m.rotation.z = f.roll * 1.2 * Math.sin(t * 0.9 + f.beat); }
  }
}
