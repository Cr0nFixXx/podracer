// ===== What people have built into the ice of Ando Prime (step 2LS, 2026-12-29) =====
// Both courses had the same thin hoops over the road, and an old ropeway with wooden cabins that belonged to no world of this game. Now each has a trade
// of its own, modelled in Blender (tools/blender/ando.py), all shapes our own.
// Frostspalt-Ring: a district of melters. They bring heat up from the depth and melt their roads into the glacier: combs of heating fins reach over the
// road from both sides, melting towers stand over glowing shafts, people live in barrels that hang from iron ribs on the ice, one mill never came out.
// Heulerschlucht: everything catches the wind or sounds in it. Horns lean over the road, screw sails turn on the open ground, gliders stand on their
// ropes high in the gorge and send power down to a winch.
// Where everything stands follows from the track alone (`standsOf`), so that the canyon, rocks and stories keep clear of it. Looks only: nothing here
// is known to the physics. Measured in the finished scene: no gate hangs lower than 15 m over a road, no horn lower than 31 m, and nothing stands in one.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { kitPart } from '../kits';
import { vaultDepth } from '../iceVaults';
import { DAYLIGHT } from '../render/glacier';
import { TUNNEL_SHOULDER, tunnelProfile, type Sample, type TrackData } from '../trackBuilder';
import { skinFor } from '../buildings';
import { beside, h2, overRoad, reach, v3, type Input, type Place } from './shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const { attribute, float, positionLocal, sin, time, uv, vec3, vec4, vertexColor } = TSLmod as any;

export interface Stand { /** masts of one line of flags carry the same number */ line?: number; part: string; i: number; side: 1 | -1; /** metres beyond the road edge */ out: number; x: number; z: number; yaw: number; k: number; /** ground it needs */ r: number; /** metres above its ground (2LZD) */ up?: number }
const COURSES = ['frost', 'howler'], seen = new WeakMap<TrackData, Stand[]>();
export const onAndo = (td: TrackData) => COURSES.includes(td.def.id);
/** the model's +x looks at the road */
const facing = (s: Sample, side: number) => Math.atan2(side * s.rz, -side * s.rx);

/** [fraction of the course, distance from the road edge] */
const GATES: Record<string, readonly number[]> = { frost: [0.034, 0.163, 0.33, 0.418, 0.72, 0.862, 0.935], howler: [0.13, 0.333, 0.458, 0.537, 0.645, 0.712, 0.862] };

export function standsOf(td: TrackData): Stand[] {
  let out = seen.get(td); if (out) return out; out = []; seen.set(td, out); if (!onAndo(td)) return out;
  const S = td.main.samples, N = S.length, closed = td.main.closed, list = out, at = (i: number) => S[closed ? ((i % N) + N) % N : Math.max(0, Math.min(N - 1, i))];
  const roads = td.paths.flatMap(p => p.samples.filter((_, j) => j % 3 === 0));
  const edge = (x: number, z: number) => { let d = 1e9; for (const q of roads) d = Math.min(d, Math.hypot(q.x - x, q.z - z) - q.hw); return d; };
  const calm = (s: Sample) => !s.gap && !s.roof && !s.bridge && !s.underpass && s.ramp === 0 && !s.openL && !s.openR && !s.lake && !s.canyon;
  /** the nearest place to a fraction of the course where the ground beside the road is free */
  const put = (part: string, f: number, side: 1 | -1, far: number, r: number, k = 1, turn = 0, own = false): Stand | null => {
    for (let q = 0; q <= 26; q++) for (const w of q ? [1, -1] : [1]) {
      const i = Math.round(f * N) + q * 9 * w; if (!closed && (i < 60 || i > N - 40)) continue; const s = at(i); if (!calm(s) || !calm(at(i - 16)) || !calm(at(i + 16))) continue;
      const p = beside(s, side * (s.hw + far)); if (edge(p.x, p.z) < Math.min(far * 0.86, r + 3)) continue; if (list.some(o => Math.hypot(o.x - p.x, o.z - p.z) < Math.max(own ? 0 : 9.3, (own ? 0.55 : 0.9) * (o.r + r)))) continue; // (two small things keep nine metres too)
      const g = { part, i: ((i % N) + N) % N, side, out: far, x: p.x, z: p.z, yaw: facing(s, side) + turn, k, r }; list.push(g); return g;
    }
    return null;
  };
  if (td.def.id === 'frost') {
    GATES.frost.forEach((f, n) => { put('glutkamm', f, 1, 9.5, 10, 1); put('glutkamm', f + 0.0042 * (n % 2 ? 1 : -1), -1, 9.5, 10, 0.94 + 0.12 * h2(n, 3)); });
    for (const [f, sd, d, k] of [[0.152, 1, 58, 1.15], [0.3, -1, 42, 0.95], [0.575, 1, 40, 1.05], [0.714, 1, 52, 1.1], [0.888, -1, 46, 1], [0.03, 1, 64, 1.1], [0.915, 1, 60, 0.9]] as const) put('schmelzturm', f, sd, d, 17, k, h2(f * 99, 5) * 6);
    for (const [f, sd, d, turn] of [[0.146, -1, 26, 1.1], [0.727, 1, 30, -0.7], [0.852, 1, 28, 2.2]] as const) put('eisfraese', f, sd, d, 15, 1, turn);
  } else {
    GATES.howler.forEach((f, n) => { put('heulhorn', f, 1, 13, 11, 0.96 + 0.16 * h2(n, 4)); put('heulhorn', f + 0.0048 * (n % 2 ? 1 : -1), -1, 13, 11, 0.9 + 0.16 * h2(n, 6)); });
    for (const [f, sd, d, k] of [[0.02, 1, 40, 1.1], [0.026, -1, 34, 0.95], [0.118, 1, 34, 1.05], [0.306, 1, 38, 1], [0.462, 1, 44, 1.15], [0.476, -1, 30, 0.95], [0.635, -1, 32, 1], [0.722, 1, 34, 1.1], [0.742, -1, 40, 1.25], [0.757, 1, 64, 1.35], [0.774, -1, 78, 1.2], [0.79, 1, 36, 1], [0.806, -1, 46, 1.3], [0.822, 1, 72, 1.15], [0.836, -1, 34, 1.05], [0.978, 1, 34, 1.1]] as const) put('segelfuss', f, sd, d, 9, k, h2(f * 77, 2) * 6);
    for (const [f, sd] of [[0.142, -1], [0.32, 1], [0.448, -1], [0.532, 1], [0.66, 1], [0.765, 1], [0.852, -1]] as const) put('winde', f, sd, 19, 8, 1, 0);
  }
  // ---- high mountains (2LX): what the people of the pass have built and left. Old stone, warm light, new pipes. [fraction, side, metres from the road, size]
  const M = MOUNTAIN[td.def.id], P = MASONS[td.def.id];
  for (const [f, sd, d, k] of M.temples) put(P.temple, f, sd, d, 36 * k, k, (h2(f * 71, 4) - 0.5) * 0.5);
  for (const f of M.guards) for (const sd of [1, -1] as const) put(P.guard, f, sd, 15, 9.5, 1, 0);
  for (const [f, sd, d, k] of M.ruins) put(P.ruin, f, sd, d, 19 * k, k, (h2(f * 57, 8) - 0.5) * 1.1);
  for (const [f, sd, d] of M.camps) put(P.camp, f, sd, d, 15, 1.1, (h2(f * 41, 6) - 0.5) * 1.6);
  M.lines.forEach((f, n) => {
    for (let q = 0; q <= 14; q++) { const i = Math.round(f * N) + (q % 2 ? -1 : 1) * Math.ceil(q / 2) * 8; if (!closed && (i < 70 || i > N - 50)) continue; const s = at(i); if (![-10, 0, 10].every(o => calm(at(i + o)))) continue;
      const two = ([1, -1] as const).map(sd => ({ sd, p: beside(s, sd * (s.hw + 9)) })); if (two.some(({ p }) => edge(p.x, p.z) < 6 || list.some(o => Math.hypot(o.x - p.x, o.z - p.z) < Math.max(9.3, 0.9 * (o.r + 3))))) continue;
      for (const { sd, p } of two) list.push({ part: P.mast, line: n, i: ((i % N) + N) % N, side: sd, out: 9, x: p.x, z: p.z, yaw: facing(s, sd), k: 1.6, r: 3.4 }); break; }
  });
  for (let n = 0; n < 26; n++) { const f = 0.018 + n * 0.0378 + 0.008 * h2(n, 12), sd = h2(n, 13) > 0.5 ? 1 : -1; put(P.shrine, f, sd, 12 + 9 * h2(n, 14), 5.6, 0.85 + 0.35 * h2(n, 15), h2(n, 16) * 0.6 - 0.3); }
  // (2LZD) Places that tell a story, on stretches where nothing stood. They come last, so that everything before them stays where it was. Looked for with tools/ci/plaetze.ts, looked at one by one.
  for (const [part, f, sd, k, up] of STORIES[td.def.id]) { const g = put(part, f, sd, 20, 15 * k, k); if (g) g.up = up; }
  return out;
}
/** [part, fraction of the course, side, size, metres above its ground]. The last because the edge of rock and snow beside the road is a mesh of its own (landRim.ts), up to five metres high, that
 *  `heightAt` does not know: a bath or a yacht on its side vanishes behind it (seen place by place). Frostspalt-Ring: a bath of the melters, the watch behind its avalanche wedge. Heulerschlucht: the sailmakers, an ice yacht a gust has thrown over */
const STORIES: Record<string, readonly (readonly [string, number, 1 | -1, number, number])[]> = {
  frost: [['eisbad', 0.9788, -1, 1.12, 3.4], ['eisbad', 0.1739, 1, 1.06, 5], ['lawinenkeil', 0.7245, -1, 1.1, 0], ['lawinenkeil', 0.2826, -1, 1.12, 0], ['lawinenkeil', 0.2296, 1, 1.05, 0]],
  howler: [['segelmacherei', 0.1547, 1, 1.12, 0.8], ['segelmacherei', 0.7616, 1, 1.12, 4.2], ['segelmacherei', 0.4452, 1, 1.08, 0.6], ['eissegler', 0.8197, -1, 1.15, 3.2], ['eissegler', 0.6776, -1, 1.15, 5.4], ['eissegler', 0.8395, 1, 1.1, 2.6]],
};
export const isStory = (part: string) => /^(eisbad|lawinenkeil|segelmacherei|eissegler|bootswerft|wasseruhr|trommelstamm|pilzgarten)$/.test(part);
/** A place with a floor of its own lies on the highest of its ground and near the height of the road, or the bank hides it. Its foundation goes nine metres down. */
export const storyFloor = (ground: number[], road: number, up = 0) => Math.max(Math.min(Math.max(...ground), Math.min(...ground) + 5), road - 1.5) + 0.08 + up;
/** the same needs, two ways to build: cut stone and hot pipes at the glacier, slate, horn and sailcloth where the wind blows */
const MASONS: Record<string, Record<'temple' | 'guard' | 'ruin' | 'camp' | 'mast' | 'shrine' | 'lamp', string>> = {
  frost: { temple: 'bergtempel', guard: 'waechter', ruin: 'ruine', camp: 'lager', mast: 'fahnenmast', shrine: 'schrein', lamp: 'wegleuchte' }, howler: { temple: 'windkloster', guard: 'steinhorn', ruin: 'bogenruine', camp: 'gleiterlager', mast: 'hornmast', shrine: 'windschrein', lamp: 'hornleuchte' },
};
interface Pass { temples: readonly (readonly [number, 1 | -1, number, number])[]; guards: readonly number[]; ruins: readonly (readonly [number, 1 | -1, number, number])[]; camps: readonly (readonly [number, 1 | -1, number])[]; lines: readonly number[] }
const MOUNTAIN: Record<string, Pass> = {
  frost: { temples: [[0.158, -1, 78, 1], [0.362, -1, 70, 0.95], [0.575, 1, 70, 0.9], [0.925, 1, 74, 1]], guards: [0.086, 0.183, 0.729], ruins: [[0.036, -1, 44, 1], [0.545, -1, 62, 1.15], [0.712, -1, 46, 1], [0.856, 1, 44, 1]], camps: [[0.164, 1, 34], [0.507, -1, 46], [0.925, -1, 38]], lines: [0.03, 0.06, 0.138, 0.17, 0.3, 0.33, 0.425, 0.505, 0.556, 0.585, 0.706, 0.722, 0.843, 0.872, 0.93] },
  howler: { temples: [[0.044, 1, 88, 1.05], [0.372, -1, 70, 0.9], [0.79, -1, 88, 1.15]], guards: [0.17, 0.35, 0.538, 0.892], ruins: [[0.135, 1, 46, 1], [0.456, 1, 44, 1], [0.69, -1, 46, 1.1], [0.768, 1, 58, 1.2]], camps: [[0.125, 1, 32], [0.48, -1, 34], [0.745, -1, 40], [0.826, 1, 38]], lines: [0.03, 0.124, 0.146, 0.285, 0.3, 0.448, 0.47, 0.5, 0.53, 0.635, 0.66, 0.7, 0.75, 0.812, 0.87, 0.978] },
};
/** ground the canyon has to leave open */
export const andoPlaces = (td: TrackData): Place[] => standsOf(td).map(s => ({ x: s.x, z: s.z, r: s.r }));

interface Nest { i: number; side: 1 | -1; lat: number; k: number }
/** A nest reaches nine metres out of its wall. Where there is less room before the road it is built smaller, and where there is hardly any there is none. */
const ROOM = 6.9, DEEP = 9.6;
/** Where a face of ice stands upright, high and straight enough to hang a nest on it. */
export function nestsOf(td: TrackData, faceOf: Input['faceOf']): Nest[] {
  if (td.def.id !== 'frost') return []; const S = td.main.samples, N = S.length, wall = overRoad(faceOf), taken = standsOf(td), out: Nest[] = []; let last = -400;
  for (let i = 90; i < N - 90 && out.length < 11; i += 6) {
    if (i - last < 300) continue; for (const side of h2(i, 8) > 0.5 ? [1, -1] as const : [-1, 1] as const) {
      const s = S[i], f = wall(s, side); if (!f || f[f.length - 1] < 28 || s.roof > 0 || s.gap || s.bridge || s.underpass || Math.abs(s.curv) > 1 / 130) continue; const a = reach(f, 5), b = reach(f, 22), free = Math.min(a, b, reach(f, 13)); if (free < ROOM || a > 46 || b - a > 9 || b < a - 4) continue;
      if ([-7, -4, 4, 7].some(d => { const q = S[i + d], g = q && wall(q, side); return !g || g[g.length - 1] < 24 || Math.abs(reach(g, 8) - reach(f, 8)) > 6.5; })) continue; if (taken.some(t => Math.abs(t.i - i) < 34)) continue;
      out.push({ i, side, lat: side * (s.hw + free + 0.6), k: Math.min(1, (free - 0.3) / DEEP) }); last = i; break;
    }
  }
  return out;
}

interface Kite { m: THREE.Object3D; rope: THREE.Mesh; home: THREE.Vector3; foot: THREE.Vector3; yaw: number; seed: number }
export class AndoWorks {
  readonly group = new THREE.Group(); private readonly gone: { dispose(): void }[] = []; private readonly things: { m: THREE.Object3D; x: number; z: number; far: number }[] = []; private readonly sails: { m: THREE.Object3D; speed: number; from: number }[] = []; private readonly kites: Kite[] = []; private readonly tops: { s: Stand; p: THREE.Vector3 }[] = [];
  constructor(o: Input) {
    const { td, heightAt } = o, S = td.main.samples, solid = o.skins.solid; this.group.name = 'Werke im Eis'; if (!onAndo(td)) return;
    const show = (part: string, k: number, to: THREE.Object3D = this.group) => { const K = kitPart(part); if (!K) return null; const m = new THREE.Mesh(K.geometry, skinFor(o.skins, part)); m.name = part; m.scale.setScalar(k); m.castShadow = m.receiveShadow = true; to.add(m); return m; };
    const keep = (m: THREE.Object3D, x: number, z: number, far: number) => this.things.push({ m, x, z, far: far * far });
    for (const s of standsOf(td)) {
      const m = show(s.part, s.k); if (!m) continue; const q = S[s.i], road = q.y + q.ramp - s.side * q.hw * q.bank, r = s.r * 0.6, ground = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(([a, b]) => heightAt(s.x + a, s.z + b)), low = Math.min(...ground), mid = ground.reduce((a, b) => a + b, 0) / 5;
      // (the plinths go eight metres and more into the ground: the foot follows the middle of its ground, never far below the road it belongs to)
      const y = isStory(s.part) ? storyFloor(ground, road, s.up) : Math.max(Math.min(mid, low + 5) - 0.4, s.out < 24 ? road - 5 : -1e9); m.position.set(s.x, y, s.z); m.rotation.y = s.yaw; keep(m, s.x, s.z, isTemple(s.part) ? 3000 : s.line !== undefined || /schrein$/.test(s.part) ? 900 : s.part === 'segelfuss' ? 1500 : 1700); if (s.line !== undefined || isTemple(s.part)) this.tops.push({ s, p: s.part === 'bergtempel' ? v3(-7, 48, 0) : isTemple(s.part) ? v3(0, 49, 0) : v3(0.8, 14.6, 0) }), this.tops[this.tops.length - 1].p.multiplyScalar(s.k).applyAxisAngle(v3(0, 1, 0), s.yaw).add(m.position);
      if (s.part === 'segelfuss') { const w = show('segelrad', s.k); if (w) { w.position.copy(m.position); keep(w, s.x, s.z, 1500); this.sails.push({ m: w, speed: (0.55 + 0.4 * h2(s.i, 3)) * (h2(s.i, 5) > 0.5 ? 1 : -1), from: h2(s.i, 7) * 6 }); } }
      if (s.part === 'winde') {
        const g = show('gleiter', 1.25), p = beside(q, s.side * q.hw * 0.16, 34), foot = v3(s.x, y + 9.7, s.z), home = v3(p.x, Math.max(q.y + 58 + 16 * h2(s.i, 2), y + 46), p.z); if (!g) continue;
        const rope = new THREE.Mesh(ropeGeometry(), solid); this.gone.push(rope.geometry); rope.name = 'Halteseil'; rope.castShadow = true; this.group.add(rope); this.kites.push({ m: g, rope, home, foot, yaw: Math.atan2(q.tx, q.tz) + (h2(s.i, 9) - 0.5) * 0.9, seed: h2(s.i, 4) * 50 }); keep(g, home.x, home.z, 1900); keep(rope, home.x, home.z, 900);
      }
    }
    this.mountains(o, show, keep);
    for (const n of nestsOf(td, o.faceOf)) { const s = S[n.i], m = show('kluftnest', n.k); if (!m) break; const p = beside(s, n.lat), y = s.y + s.ramp - n.side * s.hw * s.bank; m.position.set(p.x, y - 0.4, p.z); m.rotation.y = facing(s, n.side); keep(m, p.x, p.z, 1300); }
    this.update(0);
  }
  /** Lines of flags over the road and up to the temples, arches of stone or horn in the tunnels, ice in the caves (2LX). Looks only: nothing hangs lower than
   *  16 m over a road, and what stands on the floor of a cave stands on the shoulder behind its edge. */
  private mountains(o: Input, show: (part: string, k: number, to?: THREE.Object3D) => THREE.Mesh | null, keep: (m: THREE.Object3D, x: number, z: number, far: number) => void) {
    const { td } = o, frost = td.def.id === 'frost', lines: Line[] = [];
    for (const a of this.tops) for (const b of this.tops) if (a.s.line !== undefined && a.s.line === b.s.line && a.s.side > b.s.side) lines.push({ a: a.p, b: b.p, sag: 2.6 }, { a: a.p.clone().add(v3(0, -2.2, 0)), b: b.p.clone().add(v3(0, -0.6, 0)), sag: 2.2 });
    for (const t of this.tops.filter(q => isTemple(q.s.part))) { const near = this.tops.filter(q => q.s.line !== undefined && q.p.distanceTo(t.p) < 260 && q.s.side === t.s.side).sort((a, b) => a.p.distanceTo(t.p) - b.p.distanceTo(t.p)).slice(0, 3); for (const q of near) lines.push({ a: t.p, b: q.p, sag: 9 }); }
    if (lines.length) { const g = flagLines(lines), m = flagSkin(); this.gone.push(g, m); const f = new THREE.Mesh(g, m); f.name = 'Fahnenleinen'; f.castShadow = f.receiveShadow = true; this.group.add(f); }
    // a way of lamps from the road to the stairs of every temple: two rows, never quite straight
    for (const t of standsOf(td)) if (isTemple(t.part)) {
      const s = td.main.samples[t.i], door = v3(38 * t.k, 0, 0).applyAxisAngle(v3(0, 1, 0), t.yaw).add(v3(t.x, 0, t.z)), gate = beside(s, t.side * (s.hw + 9)), dx = door.x - gate.x, dz = door.z - gate.z, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, n = Math.floor(L / 8.5);
      for (let i = 0; i <= n; i++) for (const w of [1, -1]) { const q = i / Math.max(1, n), bend = 5 * Math.sin(q * Math.PI * 1.4 + t.i), x = gate.x + dx * q - uz * (w * 3.6 + bend), z = gate.z + dz * q + ux * (w * 3.6 + bend); if (o.edgeDist(x, z) < 6) continue; const m = show(MASONS[td.def.id].lamp, 1.15 + 0.2 * h2(i, t.i + w)); if (!m) return; m.position.set(x, o.heightAt(x, z) - 0.1, z); m.rotation.y = Math.atan2(-uz, ux) + (h2(i, w + 5) - 0.5) * 0.5; keep(m, x, z, 520); }
    }
    const ice = o.vaultIce?.() ?? o.skins.solid, up = v3(0, 1, 0), turn = new THREE.Matrix4(), lean = new THREE.Matrix4();
    for (const path of td.paths) {
      const S = path.samples, runs: [number, number, number][] = []; let from = -1;
      for (let i = 0; i <= S.length; i++) { const on = i < S.length && S[i].roof > 0 && (from < 0 || S[i].tun === S[from].tun); if (on && from < 0) from = i; if (!on && from >= 0) { if (i - from > 12) runs.push([from, i - 1, S[from].tun ?? 1]); from = i < S.length && S[i].roof > 0 ? i : -1; } }
      for (const [a, b, kind] of runs) {
        if (kind === 1 || kind === 4) { // every gallery of the Frostspalt-Ring has posts eight samples apart (frost.ts): the arches stand on every other pair
          for (let i = a + 5; i <= b - 4; i += frost && b - a > 40 && kind === 1 ? 16 : 12) {
            const s = S[i], m = show(frost ? 'tempelbogen' : 'windbogen', 1); if (!m) break; lean.set(1, 0, 0, 0, s.bank, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
            turn.compose(v3(s.x, s.y + s.ramp + 1.5, s.z), new THREE.Quaternion().setFromAxisAngle(up, Math.atan2(s.tx, s.tz)), v3(1, 1, 1)).multiply(lean).scale(v3((s.hw + TUNNEL_SHOULDER - 0.2) / 28, (s.roof - 1.75) / 26, 1)); m.matrixAutoUpdate = false; m.matrix.copy(turn); keep(m, s.x, s.z, 620);
          }
          continue;
        }
        if (kind !== 3 || path.alt === 'mine') continue; // (the crystal mine has furniture of its own)
        const style = frost ? 'glacier' : 'slate', put = (part: string, i: number, lat: number, y: number, k: THREE.Vector3, yaw: number, stone = false) => {
          const s = S[i], m = show(part, 1); if (!m) return; if (!stone) m.material = ice; m.scale.copy(k); m.position.set(s.x + s.rx * lat, s.y + s.ramp - lat * s.bank + y, s.z + s.rz * lat); m.rotation.y = yaw; keep(m, m.position.x, m.position.z, 480);
        }, even = (k: number) => v3(k, k, k);
        for (let i = a + 12, n = 0; i < b - 12; i += 5, n++) {
          const s = S[i], W = s.hw + TUNNEL_SHOULDER, H = s.roof - 1.5, d = (q: number) => h2(i + path.id * 911, q), roofAt = (lat: number) => 1.5 + H * tunnelProfile(Math.min(1, Math.abs(lat) / W)), sd = (n % 2 ? 1 : -1) as 1 | -1, free = (q: number) => !(q > 0 ? s.openR : s.openL) && [-9, 9].every(o2 => { const t = S[i + o2]; return t && !(q > 0 ? t.openR : t.openL); });
          { const lat = (d(1) - 0.5) * 1.2 * W, y = roofAt(lat), back = Math.max(0, vaultDepth(style, s.x + s.rx * lat, s.y + y, s.z + s.rz * lat, 1 - Math.abs(lat / W) ** 3)); put('zapfenfeld', i, lat, y + back + 0.25, v3(0.7 + 0.5 * d(2), Math.max(0.3, Math.min(1.15, (y - 21.4) / 6.7)), 0.7 + 0.5 * d(3)), d(4) * 6); }
          if (n % 2 === 0 && free(sd)) { const deep = vaultDepth(style, s.x + sd * s.rx * W, s.y + 5, s.z + sd * s.rz * W, 0), lat = sd * (s.hw + 2.25 + Math.max(0, deep - 1.6) * 0.45 * d(11)), k = 0.46 + 0.34 * d(5) + Math.max(0, deep) * 0.05; put('eissaeule', i, lat, 0.1, v3(k, (roofAt(lat) + 2.6) / 27, k), d(6) * 6); }
          if (n % 2 === 1 && free(-sd)) { const y = 10 + 7 * d(7), l = Math.cbrt(Math.max(0, 1 - ((y - 1.5) / H) ** 3)), k = 0.6 + 0.42 * d(8), back = Math.max(0, vaultDepth(style, s.x - sd * s.rx * W * l, s.y + y, s.z - sd * s.rz * W * l, 1 - l)); put('eisvorhang', i, -sd * (W * l + 0.6 + back), y, even(k), facing(s, -sd)); }
          if (n % 3 === 1 && free(sd)) { const deep = Math.max(0, vaultDepth(style, s.x + sd * s.rx * W, s.y + 2, s.z + sd * s.rz * W, 0)); put('eisbruch', i, sd * (s.hw + 3 + deep * 0.6), 0.3, even(0.4 + 0.22 * d(9) + deep * 0.09), d(10) * 6); }
        }
        for (const [t, sd] of [[0.18, 1], [0.5, -1], [0.81, 1]] as const) { const i = Math.round(a + (b - a) * t), s = S[i]; if (path.isCave || (sd > 0 ? s.openR : s.openL)) continue; put('kultnische', i, sd * (s.hw + TUNNEL_SHOULDER + 0.5 + Math.max(0, vaultDepth(style, s.x + sd * s.rx * (s.hw + 3.4), s.y + 4, s.z + sd * s.rz * (s.hw + 3.4), 0))), 0.2, even(0.84), facing(s, sd), true); }
      }
    }
  }
  /** sails turn, gliders ride the gusts on their ropes */
  update(t: number, eye?: THREE.Vector3) {
    if (eye) for (const q of this.things) q.m.visible = (eye.x - q.x) ** 2 + (eye.z - q.z) ** 2 < q.far;
    for (const s of this.sails) if (s.m.visible) s.m.rotation.y = s.from + t * s.speed;
    const top = v3(), d = v3(), up = v3(0, 1, 0);
    for (const k of this.kites) {
      if (!k.m.visible) continue; const a = t * 0.23 + k.seed, b = t * 0.61 + k.seed * 1.7;
      k.m.position.set(k.home.x + 7 * Math.sin(a), k.home.y + 3.2 * Math.sin(a * 1.7 + 1) + 0.7 * Math.sin(b * 2.3), k.home.z + 7 * Math.cos(a * 0.83)); k.m.rotation.set(-0.1 + 0.05 * Math.sin(b), k.yaw + 0.12 * Math.sin(a * 0.9), -0.2 * Math.cos(a) + 0.05 * Math.sin(b * 1.9), 'YXZ');
      top.set(0, -9.8, 0).applyEuler(k.m.rotation).multiplyScalar(k.m.scale.x).add(k.m.position); d.subVectors(top, k.foot); const l = d.length(); k.rope.position.copy(k.foot); k.rope.quaternion.setFromUnitVectors(up, d.divideScalar(l)); k.rope.scale.set(1, l, 1);
    }
  }
  dispose() { for (const g of this.gone) g.dispose(); this.group.removeFromParent(); }
}
const isTemple = (part: string) => part === 'bergtempel' || part === 'windkloster';
interface Line { a: THREE.Vector3; b: THREE.Vector3; sag: number }
/** colours of the pass: ochre, bone, oxide red, slate blue, moss */
const FLAGS = [0xc98a2e, 0xe6dfcd, 0x9c3d2a, 0x3d6478, 0x6b7a4a];
/** ropes with flags on them, as one mesh in the world. `aFree` = how far a corner may fly, `aWay` = where the wind pushes it */
function flagLines(lines: Line[]): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uvs: number[] = [], col: number[] = [], free: number[] = [], seed: number[] = [], idx: number[] = [], c = new THREE.Color(), dark = new THREE.Color(0x2c2a28);
  lines.forEach(({ a, b, sag }, l) => {
    const at = (t: number) => a.clone().lerp(b, t).add(v3(0, -4 * sag * t * (1 - t), 0)), L = a.distanceTo(b), dir = b.clone().sub(a).setY(0).normalize(), out = v3(dir.z, 0, -dir.x), R = Math.max(12, Math.round(L / 3));
    for (let i = 0; i <= R; i++) { const p = at(i / R), k = pos.length / 3; for (const [x, y] of [[0.05, 0], [0, 0.05], [-0.05, 0], [0, -0.05]]) { pos.push(p.x + out.x * x, p.y + y, p.z + out.z * x); nor.push(out.x * Math.sign(x), Math.sign(y), out.z * Math.sign(x)); uvs.push(0, 0); col.push(dark.r, dark.g, dark.b); free.push(0); seed.push(0); } if (i) for (let q = 0; q < 4; q++) { const r = (q + 1) % 4; idx.push(k - 4 + q, k + q, k - 4 + r, k - 4 + r, k + q, k + r); } }
    const n = Math.floor(L / 1.75); for (let i = 1; i < n; i++) {
      if (h2(i, l + 3) < 0.05) continue; const w = 1.25 * (0.9 + 0.2 * h2(i, l)), h = 1.05 * (0.82 + 0.36 * h2(i, l + 9)), torn = h2(i, l + 5), t0 = i / n, U = 5, V2 = 4, k = pos.length / 3; c.setHex(FLAGS[(i + l) % 5]).multiplyScalar(0.72 + 0.36 * h2(i, l + 7));
      for (let u = 0; u <= U; u++) { const p = at(t0 + (u / U - 0.5) * w / L); for (let v = 0; v <= V2; v++) { const f = v / V2, len = h * (torn < 0.3 ? 0.72 + 0.28 * Math.abs(Math.sin(u * 2.1 + i)) : 1); pos.push(p.x, p.y - 0.05 - f * len, p.z); nor.push(out.x, 0, out.z); uvs.push(u / U, f); col.push(c.r, c.g, c.b); free.push(f); seed.push(h2(i, l + 2)); if (u && v) { const q = k + u * (V2 + 1) + v; idx.push(q - V2 - 2, q - V2 - 1, q - 1, q - 1, q - V2 - 1, q); } } }
    }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aFree', new THREE.Float32BufferAttribute(free, 1)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}
/** thin cloth in a steady wind, light shines through it */
function flagSkin(): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ metalness: 0, roughness: 0.86, side: THREE.DoubleSide }), f = attribute('aFree', 'float'), s = attribute('aSeed', 'float'), t = time.mul(float(4.6).add(s.mul(1.8))).add(s.mul(41)), u = uv(); m.name = 'Fahnenstoff';
  const wave = sin(t.sub(f.mul(2.6)).add(u.x.mul(2.2))), flap = sin(t.mul(1.7).sub(f.mul(4.2)).sub(u.x.mul(3.1)));
  m.positionNode = positionLocal.add(vec3(0.62, 0.34, 0.41).mul(f.mul(f)).mul(wave.mul(0.24).add(0.55))).add(vec3(0.41, 0.1, -0.62).mul(f).mul(wave.mul(0.17).add(flap.mul(0.09))));
  const col = vertexColor().rgb.mul(sin(u.x.mul(94)).mul(sin(u.y.mul(82))).mul(0.06).add(0.94)); m.colorNode = vec4(col, 1); m.emissiveNode = col.mul(DAYLIGHT).mul(f.greaterThan(0).select(float(0.16), float(0))); return m;
}
/** a rope one metre long, thick enough to be seen from the road, with the attributes of a building */
function ropeGeometry(): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(0.085, 0.085, 1, 7, 1, true).translate(0, 0.5, 0), n = g.attributes.position.count, tint = new Uint8Array(n * 4), mask = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { tint.set([72, 70, 66, 130], i * 4); mask.set([0, 230, 0, 32], i * 4); }
  g.setAttribute('tint', new THREE.BufferAttribute(tint, 4, true)); g.setAttribute('mask', new THREE.BufferAttribute(mask, 4, true)); g.boundingSphere = new THREE.Sphere(v3(0, 0.5, 0), 0.6); return g;
}
