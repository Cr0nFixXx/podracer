// ===== What stands along the Kronendach-Ring (step 2OB, 2026-12-29) =====
// The other course of this world follows a river between walls of stone. This one runs through a forest whose giants a storm has broken: hollow stumps as high as
// towers, trunks that lie across the road, and in them the resin still rises. The people here tap it, boil it in copper and burn it in their lamps; they live in the
// dried husks of a fruit. All shapes are our own, modelled in Blender (tools/blender/canopy.py), none of them stands on the river course.
// Where everything stands on land follows from the track alone (`ringStands`), so that land, rocks and stories keep clear of it. Looks only, the physics knows none of it.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { kitPart } from '../kits';
import { DAYLIGHT } from '../render/glacier';
import { macroTexture } from '../textures';
import { TUNNEL_SHOULDER, tunnelProfile, type Sample, type TrackData } from '../trackBuilder';
import { isStory, storyFloor } from './ando';
import { onRing, type Home, type Stand } from './baroonda';
import { beside, CourseSet, h2, v3, type Input, type Place } from './shared';
import { gatherCopies } from '../render/pieces';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const { abs, dot, float, fract, length, mix, normalize, normalView, oneMinus, positionViewDirection, pow, smoothstep, texture, time, uv, vec2, vec3, vec4 } = TSLmod as any;

type Spot = readonly [at: number, side: 1 | -1, out: number, size: number];
/** the hollow towers of the resin people, each with a few houses and a works beside it */
const TOWERS: readonly Spot[] = [[0.03, 1, 74, 1], [0.122, -1, 46, 0.86], [0.166, 1, 50, 1], [0.232, -1, 48, 0.95], [0.31, 1, 52, 1.05], [0.352, -1, 50, 0.95], [0.384, 1, 48, 1], [0.437, -1, 44, 0.86], [0.474, 1, 50, 1], [0.518, -1, 48, 0.95], [0.602, 1, 44, 0.9], [0.662, -1, 54, 1.05], [0.708, 1, 48, 0.95], [0.824, -1, 50, 1], [0.856, 1, 52, 1], [0.93, -1, 48, 0.95], [0.976, 1, 60, 1.05]];
/** giants that lie across the road */
const LOGS = [0.151, 0.226, 0.299, 0.333, 0.372, 0.43, 0.468, 0.51, 0.599, 0.634, 0.676, 0.715, 0.817, 0.845, 0.887, 0.931, 0.962];
const HEADS: readonly Spot[] = [[0.24, 1, 27, 1.05], [0.246, -1, 30, 0.9], [0.361, 1, 30, 1], [0.527, 1, 27, 0.95], [0.669, 1, 32, 1.1], [0.84, 1, 28, 1], [0.95, 1, 26, 0.9]];

const seen = new WeakMap<TrackData, Stand[]>();
/** the model's +x looks at the road */
const facing = (s: Sample, side: number) => Math.atan2(side * s.rz, -side * s.rx);

export function ringStands(td: TrackData): Stand[] {
  let out = seen.get(td); if (out) return out; out = []; seen.set(td, out); if (!onRing(td)) return out;
  const S = td.main.samples, N = S.length, list = out, at = (i: number) => S[((i % N) + N) % N], roads = td.paths.flatMap(p => p.samples.filter((_, j) => j % 3 === 0));
  const edge = (x: number, z: number) => { let d = 1e9; for (const q of roads) d = Math.min(d, Math.hypot(q.x - x, q.z - z) - q.hw); return d; };
  const calm = (s: Sample) => !s.gap && !s.roof && !s.bridge && !s.underpass && s.ramp === 0 && !s.openL && !s.openR && !s.lake;
  /** the nearest place to a fraction of the course where the ground beside the road is free */
  const put = (part: string, f: number, side: 1 | -1, far: number, r: number, k = 1, turn = 0, reach = 24): Stand | null => {
    for (let q = 0; q <= reach; q++) for (const w of q ? [1, -1] : [1]) {
      const i = Math.round(f * N) + q * 7 * w; if (i < 60 || i > N - 44) continue; const s = at(i); if (!calm(s) || !calm(at(i - 14)) || !calm(at(i + 14))) continue;
      const p = beside(s, side * (s.hw + far)); if (edge(p.x, p.z) < Math.min(far * 0.86, r + 3) || list.some(o => Math.hypot(o.x - p.x, o.z - p.z) < Math.max(9.3, 0.88 * (o.r + r)))) continue;
      const g: Stand = { part, i, side, out: far, x: p.x, z: p.z, yaw: facing(s, side) + turn, k, r }; list.push(g); return g;
    }
    return null;
  };
  // The logs first: both of their stumps need ground, and nothing may cross above or below. The middle lies over the road, so it keeps no place for itself.
  for (const f of LOGS) {
    for (let q = 0; q <= 26; q++) {
      const i = Math.round(f * N) + (q % 2 ? -1 : 1) * Math.ceil(q / 2) * 8; if (i < 170 || i > N - 150) continue; const s = at(i); if (s.hw > 34 || ![-34, -20, -8, 0, 8, 20, 34].every(o => calm(at(i + o)))) continue;
      const k = (s.hw + 12.5) / 41, two = ([1, -1] as const).map(sd => ({ sd, p: beside(s, sd * 41 * k) })); if (two.some(({ p }) => edge(p.x, p.z) < 4.5 || list.some(o => Math.hypot(o.x - p.x, o.z - p.z) < o.r + 10))) continue;
      if (td.paths.some(p => p.samples.some((o, j) => j % 4 === 0 && !(p === td.main && Math.min(Math.abs(j - i), N - Math.abs(j - i)) < 70) && Math.hypot(o.x - s.x, o.z - s.z) < 49 * k + o.hw))) continue;
      list.push({ part: 'windwurf', i, side: 1, out: 0, x: s.x, z: s.z, yaw: Math.atan2(-s.rz, s.rx), k, r: 0 }); for (const { sd, p } of two) list.push({ part: '', i, side: sd, out: 12, x: p.x, z: p.z, yaw: 0, k: 1, r: 9.5 }); break;
    }
  }
  TOWERS.forEach(([f, sd, d, k], n) => {
    const t = put('kernturm', f, sd, d, 17 * k, k, (h2(n, 4) - 0.5) * 0.7); if (!t) return; const g = t.i / N;
    put('harzwerk', g + (n % 2 ? 0.0052 : -0.0052), sd, 17, 11, 1, (h2(n, 6) - 0.5) * 0.4); put('harzwerk', g + (n % 2 ? -0.009 : 0.009), sd > 0 ? -1 : 1, 18, 11, 0.95, (h2(n, 7) - 0.5) * 0.4, 14);
    for (let j = 0; j < 6; j++) put('lampionhaus', g + (j - 2.5) * 0.0031, j % 3 === 2 ? (sd > 0 ? -1 : 1) : sd, 18 + 25 * h2(n * 7 + j, 8), 7.5, 0.82 + 0.4 * h2(n * 7 + j, 9), (h2(n, 11 + j) - 0.5) * 1.3, 12);
  });
  HEADS.forEach(([f, sd, d, k], n) => put('steinkopf', f, sd, d, 9.5 * k, k, (h2(n, 21) - 0.5) * 0.5));
  // broken stumps and fallen trunks everywhere between them, near enough to the road to be seen and never in a row
  for (let n = 0; n < 64; n++) { const f = 0.016 + n * 0.01525 + 0.007 * h2(n, 31), sd = h2(n, 32) > 0.5 ? 1 : -1; if (n % 5 < 3) put('stumpf', f, sd, 15 + 26 * h2(n, 33) ** 1.5, 9.4, 0.72 + 0.62 * h2(n, 34), h2(n, 35) * 6.28, 10); else put('windbruch', f, sd, 23 + 16 * h2(n, 36), 13.5, 0.85 + 0.4 * h2(n, 37), PIH + (h2(n, 38) - 0.5) * 1.1, 10); }
  for (const [part, f, sd, k] of STORIES) put(part, f, sd, 20, 15 * k, k); // (2OE: they come last, so that everything before them stays where it was)
  return out;
}
/** (2OE) places that tell a story, where nothing stood: the hollow trunk whose drums carry the news, the garden of fungi */
const STORIES: readonly (readonly [string, number, 1 | -1, number])[] = [['trommelstamm', 0.0218, -1, 1.1], ['trommelstamm', 0.3756, -1, 1.1], ['trommelstamm', 0.8702, -1, 1.08], ['pilzgarten', 0.3327, -1, 1.1], ['pilzgarten', 0.3539, 1, 1.08], ['pilzgarten', 0.1856, 1, 1.08], ['pilzgarten', 0.7407, -1, 1.05]];
const PIH = Math.PI / 2;
/** ground the land has to leave open */
export const ringPlaces = (td: TrackData): Place[] => ringStands(td).filter(s => s.r > 0).map(s => ({ x: s.x, z: s.z, r: s.r }));
/** Living giants close to the road, so near that their crowns meet over it: the roof the course is named after. `free`: nothing else stands there, `seen`: the view of
 *  something built, which stays open. */
export interface Giant { id: 'himmelsstamm' | 'dachbaum'; x: number; z: number; k: number; tall: number; yaw: number }
export function giants(td: TrackData, free: (x: number, z: number, r: number) => boolean, seen: (x: number, z: number) => boolean, ground: (x: number, z: number) => number): Giant[] {
  const S = td.main.samples, N = S.length, out: Giant[] = [], stands = ringStands(td);
  // The way through the crowns: trees of just that height stand on the ground far below, so that one flies between their heads.
  for (const p of td.paths) if (p.alt === 'deck') for (let i = 26, n = 0; i < p.samples.length - 24; i += 7, n++) for (const sd of [1, -1]) {
    const s = p.samples[i]; if (!s.bridge || h2(n, sd + 61) < 0.14) continue; const q = beside(s, sd * (s.hw + 7.5 + 7 * h2(n, sd + 62))), up = s.y - ground(q.x, q.z); if (up < 3 || !free(q.x, q.z, 3) || out.some(o => Math.hypot(o.x - q.x, o.z - q.z) < 10)) continue;
    const big = up > 34 || h2(n, sd + 63) > 0.8; out.push({ id: big ? 'himmelsstamm' : 'dachbaum', x: q.x, z: q.z, k: big ? 0.8 + 0.25 * h2(n, 64) : Math.max(0.62, Math.min(1.5, (up + 6 + 9 * h2(n, sd + 65)) / 30)), tall: 1, yaw: h2(n, sd + 66) * 6.28 });
  }
  for (let i = 110, n = 0; i < N - 90; i += 11 + Math.floor(9 * h2(n, 41)), n++) {
    const s = S[i]; if (s.roof || s.gap || s.bridge || s.underpass || s.lake || s.ramp || s.openL || s.openR) continue; const sd = h2(n, 42) > 0.5 ? 1 : -1;
    for (const d of [8.5 + 3 * h2(n, 43), 14 + 4 * h2(n, 44), 22 + 5 * h2(n, 45)]) {
      const p = beside(s, sd * (s.hw + d)); if (!free(p.x, p.z, 4.5) || seen(p.x, p.z) || out.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 17)) continue;
      if (stands.some(q => q.part === 'windwurf' ? Math.abs((p.x - q.x) * Math.sin(q.yaw) + (p.z - q.z) * Math.cos(q.yaw)) < 13 && Math.hypot(p.x - q.x, p.z - q.z) < 60 * q.k : Math.hypot(p.x - q.x, p.z - q.z) < q.r + 5)) continue;
      out.push({ id: 'himmelsstamm', x: p.x, z: p.z, k: 0.98 + 0.3 * h2(n, 46), tall: 0.9 + 0.24 * h2(n, 47), yaw: h2(n, 48) * 6.28 }); break;
    }
  }
  return out;
}
/** how wide the view of a part has to stay, for `openGround` */
export const ringView = (part: string) => ({ kernturm: 27, harzwerk: 17, lampionhaus: 12, steinkopf: 15, stumpf: 11, windbruch: 12 } as Record<string, number>)[part] ?? (isStory(part) ? 22 : 0);

export class Kronenring extends CourseSet {
  private readonly things: { m: THREE.Object3D; x: number; z: number; far: number }[] = [];
  constructor(o: Input) {
    super(o, 'Kronendach-Ring'); const { td, heightAt, edgeDist } = o, S = td.main.samples;
    for (const s of ringStands(td)) {
      if (!s.part) continue; const q = S[s.i], road = q.y + q.ramp - s.side * q.hw * q.bank;
      if (s.part === 'windwurf') { // (it hangs over the road: how high is a matter of the road, its stumps go fourteen metres into the ground)
        const feet = [1, -1].map(sd => { const p = beside(q, sd * 41 * s.k); return heightAt(p.x, p.z) - q.y - q.ramp; }); if (Math.min(...feet) < -13 * s.k || Math.max(...feet) > 17) continue;
        const m = this.show(s.part, s.k); if (!m) continue; m.position.set(s.x, q.y + q.ramp, s.z); m.rotation.y = s.yaw + (h2(s.i, 3) > 0.5 ? Math.PI : 0); this.stay(m, 2600); continue;
      }
      const m = this.show(s.part, s.k); if (!m) continue; const r = s.r * 0.55, ground = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(([a, b]) => heightAt(s.x + a, s.z + b)), low = Math.min(...ground), mid = ground.reduce((a, b) => a + b, 0) / 5;
      const y = isStory(s.part) ? storyFloor(ground, road) : s.part === 'harzwerk' ? Math.max(...ground) - 0.35 : Math.max(Math.min(mid, low + 5) - 0.35, s.out < 24 ? road - 4.6 : -1e9); m.position.set(s.x, y, s.z); m.rotation.y = s.yaw; this.stay(m, s.part === 'kernturm' ? 3200 : s.part === 'stumpf' ? 1900 : 1300);
      if (s.part === 'kernturm') this.path(s, edgeDist, heightAt);
    }
    this.byways(); this.underground(); this.update(0);
  }
  /** Each of the side ways has something no other has: the way through the crowns passes the towers at the height of their kettles, in the gorge whole trunks are
   *  wedged between the walls, and the tunnel runs under the roots of a tree (`wurzelwerk`, in `underground`). */
  private byways() {
    const { td, heightAt, edgeDist } = this.o;
    for (const path of td.paths) {
      const P = path.samples, n = P.length; if (path.alt === 'deck') for (let j = 0; j < 9; j++) {
        for (let q = 0; q < 14; q++) { const i = Math.round((0.12 + 0.095 * j) * n) + (q % 2 ? -1 : 1) * Math.ceil(q / 2) * 6, s = P[Math.max(20, Math.min(n - 20, i))], sd = (j + (q > 7 ? 1 : 0)) % 2 ? 1 : -1, p = beside(s, sd * (s.hw + 15 + 5 * h2(j, 51))), g = heightAt(p.x, p.z), up = s.y - g; if (up < 13 || edgeDist(p.x, p.z) < 13) continue; const k = Math.max(0.72, Math.min(1.12, (up + 9) / 44)), m = this.show('kernturm', k); if (!m) return; m.position.set(p.x, Math.max(g - 0.5, s.y + 9 - 47 * k), p.z); m.rotation.y = facing(s, sd) + (h2(j, 52) - 0.5) * 0.8; this.stay(m, 2600); break; }
      }
      if (path.alt === 'gorge') for (let i = 62, j = 0; i < n - 60; i += 62 + Math.floor(34 * h2(j, 53)), j++) { const s = P[i]; if (s.roof || s.gap || s.bridge || s.openL || s.openR) continue; const wide = s.wallL + s.wallR + 13, m = this.show('windbruch', wide / 34); if (!m) return; m.position.set(s.x, s.y + s.ramp + 17.5 + 6 * h2(j, 54), s.z); m.rotation.order = 'YXZ'; m.rotation.set((h2(j, 57) - 0.5) * 0.5, Math.atan2(-s.rz, s.rx) + (h2(j, 55) > 0.5 ? Math.PI : 0) + (h2(j, 56) - 0.5) * 0.5, (h2(j, 58) - 0.5) * 0.3); this.stay(m, 1500); }
    }
  }
  private show(part: string, k: number, mat?: THREE.Material): THREE.Mesh | null { const K = kitPart(part); if (!K) return null; const m = new THREE.Mesh(K.geometry, mat ?? this.o.skins.solid); m.name = part; m.scale.setScalar(k); m.castShadow = m.receiveShadow = true; this.group.add(m); return m; }
  private stay(m: THREE.Object3D, far: number) { this.things.push({ m, x: m.position.x, z: m.position.z, far: far * far }); }
  /** lamps from the road to the door of a tower, and a loose row of them along the road before it */
  private path(t: Stand, edgeDist: Input['edgeDist'], heightAt: Input['heightAt']) {
    const S = this.o.td.main.samples, N = S.length, s = S[t.i], door = v3(18 * t.k, 0, 0).applyAxisAngle(v3(0, 1, 0), t.yaw).add(v3(t.x, 0, t.z)), gate = beside(s, t.side * (s.hw + 7)), dx = door.x - gate.x, dz = door.z - gate.z, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, n = Math.floor(L / 7);
    const K = kitPart('harzlaterne'), lamps: THREE.Matrix4[] = [], up = v3(0, 1, 0), lamp = (x: number, z: number, yaw: number, k: number) => { if (K && edgeDist(x, z) >= 3.6) lamps.push(new THREE.Matrix4().compose(v3(x, heightAt(x, z) - 0.15, z), new THREE.Quaternion().setFromAxisAngle(up, yaw), v3(k, k, k))); };
    for (let i = 0; i <= n; i++) for (const w of [1, -1]) { const q = i / Math.max(1, n), bend = 4 * Math.sin(q * Math.PI * 1.3 + t.i); lamp(gate.x + dx * q - uz * (w * 2.9 + bend), gate.z + dz * q + ux * (w * 2.9 + bend), h2(i, t.i + w) * 6, 1.05 + 0.3 * h2(i, w + 3)); }
    for (let j = -7; j <= 7; j++) for (const sd of [1, -1]) { const q = S[(t.i + j * 9 + (sd > 0 ? 4 : 0) + N) % N]; if (q.gap || q.roof || q.bridge || q.lake || q.openL || q.openR || q.underpass) continue; const p = beside(q, sd * (q.hw + 4.4 + 1.6 * h2(j + t.i, sd + 9))); lamp(p.x, p.z, facing(q, sd), 1.25 + 0.3 * h2(j, sd + 15)); }
    // (4BD: one mesh per stretch instead of one per lamp, 96 of the 1,960 draws of a picture)
    if (K) for (const g of gatherCopies(K.geometry, lamps, 90)) { const m = this.solid(g, this.o.skins.solid, this.group, 'harzlaterne'), b = g.boundingSphere!; this.things.push({ m, x: b.center.x, z: b.center.z, far: (560 + b.radius) ** 2 }); }
  }
  /** Copper ribs in the tunnels, which lead through trunks that lie under the hill; in the cave the roof has fallen in twice: daylight and rain come down there. */
  private underground() {
    const { td } = this.o, turn = new THREE.Matrix4(), lean = new THREE.Matrix4(), up = v3(0, 1, 0);
    for (const path of td.paths) {
      const S = path.samples, runs: [number, number, number][] = []; let from = -1;
      for (let i = 0; i <= S.length; i++) { const on = i < S.length && S[i].roof > 0 && (from < 0 || S[i].tun === S[from].tun); if (on && from < 0) from = i; if (!on && from >= 0) { if (i - from > 12) runs.push([from, i - 1, S[from].tun ?? 1]); from = i < S.length && S[i].roof > 0 ? i : -1; } }
      for (const [a, b, kind] of runs) {
        if (kind === 1 || kind === 4) { for (let i = a + 6; i <= b - 5; i += 11) { const s = S[i], m = this.show('harzrippe', 1); if (!m) return; lean.set(1, 0, 0, 0, s.bank, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); turn.compose(v3(s.x, s.y + s.ramp + 1.5, s.z), new THREE.Quaternion().setFromAxisAngle(up, Math.atan2(s.tx, s.tz)), v3(1, 1, 1)).multiply(lean).scale(v3((s.hw + TUNNEL_SHOULDER - 0.1) / 28, (s.roof - 1.7) / 26, 1)); m.matrixAutoUpdate = false; m.matrix.copy(turn); this.things.push({ m, x: s.x, z: s.z, far: 620 * 620 }); } continue; }
        if (kind !== 3) continue;
        if (path.alt === 'mine') { for (let i = a + 9, j = 0; i <= b - 8; i += 15, j++) { const s = S[i], m = this.show('wurzelwerk', 1); if (!m) return; lean.set(1, 0, 0, 0, s.bank, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); turn.compose(v3(s.x, s.y + s.ramp + 1.2, s.z), new THREE.Quaternion().setFromAxisAngle(up, Math.atan2(s.tx, s.tz) + (j % 2 ? Math.PI : 0)), v3(1, 1, 1)).multiply(lean).scale(v3((s.hw + TUNNEL_SHOULDER + 0.5) / 28, (s.roof - 0.6) / 26, 1)); m.matrixAutoUpdate = false; m.matrix.copy(turn); this.things.push({ m, x: s.x, z: s.z, far: 560 * 560 }); } continue; }
        // pools of sinter at the walls, on the outside of a bend, never on the road
        for (let i = a + 14, n = 0; i < b - 12; i += 12, n++) { const s = S[i], sd = n % 2 ? 1 : -1; if (sd > 0 ? s.openR : s.openL) continue; const m = this.show('sinterbecken', 0.62 + 0.5 * h2(i, 4)); if (!m) break; const p = beside(s, sd * (s.hw + 4.6)); m.position.set(p.x, s.y + s.ramp - sd * s.hw * s.bank - 0.25, p.z); m.rotation.y = facing(s, sd) - PIH + (h2(i, 5) - 0.5) * 0.4; this.stay(m, 460); }
        if (path === td.main) { const high = Array.from({ length: b - a - 60 }, (_, k) => a + 30 + k).sort((x, y) => S[y].roof - S[x].roof); let n = 0; const done: number[] = []; for (const i of high) { if (n >= 3 || S[i].roof < 35) break; if (done.some(d => Math.abs(d - i) < 90)) continue; this.skylight(S, i, n); done.push(i); n++; } }
      }
    }
  }
  /** One of the holes in the roof: ragged rim, the sky in it, a shaft of light, a curtain of rain and the pool of light on the road. */
  private skylight(S: Sample[], i: number, n: number) {
    const s = S[i], W = s.hw + TUNNEL_SHOULDER, H = s.roof - 1.5, k = Math.min(1.25, s.hw / 31), roofAt = (lat: number) => 1.5 + H * tunnelProfile(Math.min(1, Math.abs(lat) / W)), y0 = s.y + s.ramp + roofAt(16.5 * k) - 0.9, h = y0 - s.y - s.ramp;
    const rim = this.show('trichter', k); if (!rim) return; rim.position.set(s.x, y0, s.z); rim.rotation.y = n * 2.1; this.stay(rim, 900); const mac = macroTexture();
    const disc = (g: THREE.BufferGeometry, m: THREE.Material, y: number, name: string) => { const x = new THREE.Mesh(this.keep(g), this.keep(m)); x.position.set(s.x, y, s.z); x.name = name; x.castShadow = x.receiveShadow = false; this.group.add(x); this.stay(x, 900); return x; };
    { // the sky, with the leaves that hang over the edge before it
      const m = new THREE.MeshBasicNodeMaterial(), q = uv().sub(0.5).mul(2), r = length(q), leaf = texture(mac, q.mul(0.83).add(n * 0.37)).b.mul(0.55).add(texture(mac, q.mul(2.3).add(0.21)).r.mul(0.45)), open = smoothstep(0.02, 0.09, oneMinus(r).add(leaf.sub(0.56).mul(1.15))); m.name = 'Himmel im Trichter'; m.side = THREE.DoubleSide;
      m.colorNode = vec4(mix(vec3(0.006, 0.014, 0.005), mix(vec3(0.42, 0.6, 0.78), vec3(0.95, 0.97, 0.94), texture(mac, q.mul(0.21).add(vec2(time.mul(0.004), 0.3))).g).mul(float(0.7).mul(DAYLIGHT).add(0.012)), open), 1); disc(new THREE.CircleGeometry(15.4 * k, 48).rotateX(PIH), m, y0 + 0.5, m.name);
    }
    // (`fog = false` on all that is added to the picture: each of these ten skins would add the colour of the mist once more, and the shaft stood there as a white cone)
    const soft = pow(abs(dot(normalize(normalView), positionViewDirection)), float(1.7)); // (the rim of a shaft must not read as the wall of a tube)
    { const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), u = uv(), dust = texture(mac, vec2(u.x.mul(3), u.y.mul(0.7).add(time.mul(0.006)))).r.mul(0.7).add(0.5), beam = texture(mac, vec2(u.x.mul(5).add(0.3), 0.4)).g; m.name = 'Lichtsäule'; m.fog = false; m.colorNode = vec4(vec3(1, 0.95, 0.8).mul(dust).mul(smoothstep(0.3, 0.7, beam).mul(0.8).add(0.35)).mul(soft).mul(smoothstep(0, 0.22, u.y).mul(0.75).add(0.25)).mul(DAYLIGHT).mul(0.05), 1); for (const [a, b] of [[13.6, 18.5], [8.2, 11.5]]) disc(new THREE.CylinderGeometry(a * k, b * k, h, 56, 1, true).translate(0, h / 2, 0), m, y0 - h, m.name).renderOrder = 4; }
    { // rain that the forest has let through: thin threads that fall, each in its own time
      const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), u = uv(), col = u.x.mul(150), id = col.floor(), rnd = fract(id.mul(0.7548).add(0.31).mul(id.mul(0.37).add(3.1))), run = fract(u.y.mul(2.4).add(time.mul(rnd.mul(0.5).add(1.25))).add(rnd.mul(17))), thread = smoothstep(0.17, 0.03, abs(fract(col).sub(0.5))).mul(smoothstep(0.8, 0.99, run)).mul(smoothstep(1, 0.985, run)).mul(smoothstep(0.5, 0.7, rnd)) /* (few and thin: any more of them read as a waterfall from afar) */; m.name = 'Regenvorhang'; m.fog = false; m.colorNode = vec4(vec3(0.62, 0.72, 0.78).mul(thread).mul(DAYLIGHT.mul(0.9).add(0.06)).mul(0.42), 1);
      for (const r of [12.4, 9.1, 5.2]) { const x = disc(new THREE.CylinderGeometry(r * k, r * k * 1.03, h, 64, 1, true).translate(0, h / 2, 0), m, y0 - h, m.name); x.rotation.y = r; x.renderOrder = 5; }
    }
    { // the pool of light, laid on the road as it runs
      const R = 11, C = 12, pos: number[] = [], uvs: number[] = [], idx: number[] = []; for (let a = 0; a <= 2 * R; a++) { const q = S[Math.max(0, Math.min(S.length - 1, i - R + a))]; for (let c = 0; c <= C; c++) { const lat = (c / C - 0.5) * 2 * 22; pos.push(q.x + q.rx * lat - s.x, q.y + q.ramp - Math.max(-q.hw, Math.min(q.hw, lat)) * q.bank + 0.14 - s.y, q.z + q.rz * lat - s.z); uvs.push(c / C, a / (2 * R)); if (a && c) { const e = a * (C + 1) + c; idx.push(e, e - 1, e - C - 2, e, e - C - 2, e - C - 1); } } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2 }), q = uv().sub(0.5).mul(2), spot = texture(mac, uv().mul(1.3).add(n * 0.21)).b; m.name = 'Lichtfleck'; m.fog = false; m.colorNode = vec4(vec3(1, 0.94, 0.8).mul(smoothstep(1, 0.25, length(q))).mul(smoothstep(0.32, 0.68, spot).mul(0.8).add(0.3)).mul(DAYLIGHT).mul(0.16), 1); disc(g, m, s.y, m.name).renderOrder = 3;
    }
  }
  /** the villages of ambience.ts in the shapes of this course */
  village(homes: readonly Home[]) { for (const h of homes) { const m = this.show(h.part, h.k); if (!m) return; m.position.set(h.x, h.y, h.z); m.rotation.y = h.yaw; this.stay(m, 1300); } }
  update(t: number, eye?: THREE.Vector3, pods?: { pos: THREE.Vector3; dead: number }[]) { super.update(t, eye, pods); if (eye) for (const q of this.things) q.m.visible = (eye.x - q.x) ** 2 + (eye.z - q.z) ** 2 < q.far; }
}
