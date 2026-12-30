// ===== A river beside the road (plan step 2OA, 2026-12-30) =====
// Limestone lets its rivers go under and come up again: every reach here rises out of the foot of a wall, runs beside the road for a while,
// falls over steps where the road falls, and disappears under the rock. `canyon.ts` keeps the walls away from it, `terrain.ts` digs its bed,
// this file knows where it runs, how high it stands and how white it is, and draws the water.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { wander } from './roadBank';
import { macroTexture, waterDetailTexture } from './textures';
import type { Sample, TrackData } from './trackBuilder';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, attribute, color, float, fract, interleavedGradientNoise, length, mix, normalize, oneMinus, positionView, screenCoordinate, smoothstep, texture, time, transformNormalToView, uv, vec2, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** from, to: share of the course · side: -1 left, 1 right · width, m · metres from the road edge to the near bank · way: 1 = runs with the race */
type Run = readonly [from: number, to: number, side: -1 | 1, width: number, gap: number, way: 1 | -1];
/** The sprint falls from the highland into the delta, and so does the water. It keeps to the low side of the banked bends: on the high side the edge of
 *  the road itself hid it (2026-12-30). A calm reach at the start, falls into the swamp, white water that comes towards the driver on the long climb,
 *  slow bends in the forest, a last fall and the wide delta at the finish. */
const RUNS: Record<string, readonly Run[]> = {
  jungle: [[0, 0.02, -1, 48, 11, 1], [0.109, 0.1255, 1, 24, 11, 1], [0.207, 0.262, 1, 30, 10, 1], [0.345, 0.3885, 1, 32, 10, 1], [0.402, 0.437, 1, 24, 10, -1], [0.571, 0.597, 1, 24, 10, 1], [0.702, 0.7235, 1, 34, 11, 1],
    [0.743, 0.773, 1, 36, 11, 1], [0.793, 0.823, 1, 30, 10, 1], [0.884, 0.919, 1, 56, 11, 1], [0.937, 0.962, 1, 40, 11, -1], [0.968, 0.9995, -1, 60, 12, 1]],
};
export const hasRiver = (id: string | undefined) => !!(id && RUNS[id]);

/** how far the river draws away from the road where it rises and where it goes under, samples (2 m) */
const MOUTH = 26;
/** the water stands this much below the edge of the road, m (the land beside a natural road lies 1.3 m below it). Any deeper and the road hides it from the cockpit */
const BELOW = 2.6;
const DS = 2;
/** height of the road edge on a side, camber and all */
export const edgeOf = (s: Sample, side: number) => s.y + s.ramp - side * s.hw * s.bank;
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** one stretch of river along the main road, everything by sample from `i0` on */
export interface Reach { i0: number; n: number; side: -1 | 1; way: 1 | -1; gap: Float32Array; width: Float32Array; level: Float32Array; /** 0 still … 1 white water */ white: Float32Array; /** 0 under the rock … 1 open */ open: Float32Array }

export class River {
  readonly reaches: Reach[] = []; private readonly where = new Map<Sample, number>();
  /** what `ask` found */ gap = 0; width = 0; level = 0; white = 0; open = 0;

  constructor(readonly td: TrackData) {
    const S = td.main.samples, N = S.length; for (let i = 0; i < N; i++) this.where.set(S[i], i);
    for (const [k, [from, to, side, wide, away, way]] of (RUNS[td.def.id] ?? []).entries()) {
      const i0 = Math.round(from * (N - 1)), n = Math.round(to * (N - 1)) - i0 + 1, at = (j: number) => S[Math.max(0, Math.min(N - 1, i0 + j))], seed = 17 + k * 29;
      const r: Reach = { i0, n, side, way, gap: new Float32Array(n), width: new Float32Array(n), level: new Float32Array(n), white: new Float32Array(n), open: new Float32Array(n) };
      // the height of the road edge on its side, long hills only, and never above the lowest edge nearby
      const y = Float32Array.from({ length: n }, (_, j) => { let sum = 0, low = 1e9; for (let q = -24; q <= 24; q += 3) { const v = edgeOf(at(j + q), side); sum += v; low = Math.min(low, v); } return Math.min(sum / 17, low + 1) - BELOW; });
      const order = (j: number) => (way > 0 ? j : n - 1 - j); for (let j = 1; j < n; j++) y[order(j)] = Math.min(y[order(j)], y[order(j - 1)]);
      // Water does not lie on a slope: it stands in pools and falls from one to the next. A pool is some seventy metres long, the step takes a fifth of it.
      const cuts = [0]; while (cuts[cuts.length - 1] < n - 1) cuts.push(cuts[cuts.length - 1] + Math.round(24 + 26 * wander(cuts.length * 1.37, seed + 5)));
      for (let c = 0; c + 1 < cuts.length; c++) { const a = y[order(Math.min(n - 1, cuts[c]))], b = y[order(Math.min(n - 1, cuts[c + 1]))]; for (let j = cuts[c]; j < Math.min(n, cuts[c + 1] + 1); j++) { const f = (j - cuts[c]) / (cuts[c + 1] - cuts[c]); r.level[order(j)] = a + (b - a) * (0.16 * f + 0.84 * ss(0.68, 1, f)); } }
      for (let j = 0; j < n; j++) {
        const end = Math.min(from < 0.001 ? 1e9 : j, to > 0.999 ? 1e9 : n - 1 - j), open = r.open[j] = ss(0, MOUTH, end), s = (i0 + j) * DS, fall = Math.abs(r.level[Math.min(n - 1, j + 3)] - r.level[Math.max(0, j - 3)]) / (6 * DS);
        r.width[j] = wide * (0.72 + 0.62 * wander(s / 74, seed)) * (0.5 + 0.5 * open) * (1 - 0.24 * Math.min(1, fall * 5));
        r.gap[j] = away * (0.74 + 0.6 * wander(s / 58, seed + 9)) + (1 - open) * 46;
        r.white[j] = Math.min(1, fall * 7.5);
        // inside a bend the rows would cross before they reach the far bank
        const q = at(j), turn = q.curv * side; if (turn > 0) { const most = 0.86 / turn - q.hw; if (r.gap[j] + r.width[j] > most) { r.gap[j] = Math.max(9, Math.min(r.gap[j], most - r.width[j])); r.width[j] = Math.max(6, Math.min(r.width[j], most - r.gap[j])); } }
      }
      for (const a of [r.width, r.gap, r.white]) for (let pass = 0; pass < 3; pass++) { const c = a.slice(); for (let j = 0; j < n; j++) { let sum = 0, m = 0; for (let q = -5; q <= 5; q++) if (j + q >= 0 && j + q < n) { sum += c[j + q]; m++; } a[j] = sum / m; } }
      this.reaches.push(r);
    }
  }

  /** the river beside a sample on the side `lat`, `along` metres further down the road */
  ask(s: Sample, lat: number, along: number): boolean {
    const i = this.where.get(s); if (i === undefined) return false; const sd = lat >= 0 ? 1 : -1;
    for (const r of this.reaches) {
      if (r.side !== sd) continue; const f = i - r.i0 + Math.max(-6, Math.min(6, along / DS)); if (f < 0 || f > r.n - 1) continue;
      const a = Math.floor(f), b = Math.min(r.n - 1, a + 1), t = f - a, m = (v: Float32Array) => v[a] + (v[b] - v[a]) * t;
      this.gap = m(r.gap); this.width = m(r.width); this.level = m(r.level); this.white = m(r.white); this.open = m(r.open); return true;
    }
    return false;
  }
  /** metres beside the road a wall has to leave free at sample `i` of the main road, 0 = there is no water */
  room(i: number, side: number): number { for (const r of this.reaches) { const j = i - r.i0; if (r.side === side && j >= 0 && j < r.n && r.open[j] > 0.35) return (r.gap[j] + r.width[j] + 13) * ss(0.35, 0.8, r.open[j]); } return 0; }
  /** not more than `most` metres from the road edge to the far bank */
  squeeze(i: number, side: number, most: number) { for (const r of this.reaches) { const j = i - r.i0; if (r.side !== side || j < 0 || j >= r.n) continue; r.gap[j] = Math.max(8, Math.min(r.gap[j], most - 9)); r.width[j] = Math.max(7, Math.min(r.width[j], most - r.gap[j])); } }
  /** height of the bed or the bank at `e` metres from the road edge, given the ground `h` that would lie there without the river (after `ask`) */
  dig(e: number, h: number, rough: number): number {
    const half = this.width / 2, out = Math.abs(e - this.gap - half) - half;
    if (out < 0) { const u = 1 + out / half; return Math.min(h, this.level - 0.3 - Math.min(3.4, half * 0.17) * (1 - u * u) * (0.8 + 0.4 * rough)); }
    // the near bank keeps the water in, whatever the land does behind it. Under the rock nothing is dug
    return Math.max(Math.min(h, this.level + 0.3 + out * (0.4 + 0.5 * rough) + 2.4 * rough * Math.min(1, out / 7)), out < 9 ? this.level + 0.45 * Math.min(1, out / 1.6) : -1e9);
  }
  /** something as wide as `r` would stand in the water or on its very edge (after `ask`) */
  wets(e: number, r: number): boolean { return e > this.gap - 1.5 - r && e < this.gap + this.width + 1.5 + r; }

  /** stones the water has left lying: in the steps between the pools and along the banks. Places on the bed, sizes in metres */
  stones(land: (x: number, z: number) => number, amount: number): { x: number; y: number; z: number; r: number; ox: number; oz: number }[] {
    const S = this.td.main.samples, out: { x: number; y: number; z: number; r: number; ox: number; oz: number }[] = [], h = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
    this.reaches.forEach((r, k) => { for (let j = 0; j < r.n; j++) {
      const s = S[r.i0 + j], many = (0.05 + 0.85 * r.white[j]) * amount; let q = j * 3.1 + k * 977;
      for (let c = 0; c < 3; c++) { q += 11.7; if (h(q) > many) continue; const bank = h(q + 1) > 0.3 + 0.6 * r.white[j], u = bank ? (h(q + 2) > 0.5 ? 1.02 + 0.1 * h(q + 3) : -0.02 - 0.1 * h(q + 3)) : 0.08 + 0.84 * h(q + 3), size = 0.45 + 2.9 * h(q + 4) ** 3.2 * (bank ? 0.8 : 1);
        const e = r.gap[j] + r.width[j] * u; if (e < 7 + size) continue; const x = s.x + s.rx * r.side * (s.hw + e), z = s.z + s.rz * r.side * (s.hw + e); out.push({ x, y: land(x, z), z, r: size, ox: s.rx * r.side, oz: s.rz * r.side }); }
    } });
    return out;
  }
}

/** The surface of every reach in one mesh. `uv` = metres across and down the river, `aRiver` = speed, white, depth, share of the way to the nearest bank, `aDown` = which way it runs. */
export function riverGeometry(river: River, geometry: number): THREE.BufferGeometry {
  const S = river.td.main.samples, C = geometry >= 3 ? 26 : 14, pos: number[] = [], tex: number[] = [], how: number[] = [], down: number[] = [], index: number[] = [];
  for (const r of river.reaches) {
    const first = pos.length / 3; let far = 0;
    for (let j = 0; j < r.n; j++) {
      const s = S[r.i0 + j], w = r.width[j]; far += DS;
      for (let c = 0; c <= C; c++) {
        const u = c / C, e = r.gap[j] - 1.6 + (w + 3.2) * u, x = s.x + s.rx * r.side * (s.hw + e), z = s.z + s.rz * r.side * (s.hw + e), bank = 1 - Math.abs(2 * u - 1), wh = r.white[j];
        // standing waves where it runs over stones; they stay where they are, the water goes through them
        const hump = wh > 0.02 ? wh * (0.62 * (wander(far / 3.1 + u * 2.3, 41 + c * 0.63) - 0.45) + 0.3 * (wander(far / 1.4 - u * 5, 67 + c * 1.9) - 0.5)) * Math.min(1, bank * 5) : 0;
        pos.push(x, r.level[j] + hump, z); tex.push(w * u, r.way > 0 ? far : -far); how.push((0.9 + 5.2 * wh) * (0.35 + 0.65 * Math.min(1, bank * 2.4)), wh, Math.min(1, bank * 1.5) * (1 - 0.5 * wh), bank); down.push(s.tx * r.way, s.tz * r.way);
      }
      if (j) { const a = first + (j - 1) * (C + 1), b = first + j * (C + 1); for (let c = 0; c < C; c++) { if (r.side < 0) index.push(a + c, a + c + 1, b + c, a + c + 1, b + c + 1, b + c); else index.push(a + c, b + c, a + c + 1, a + c + 1, b + c, b + c + 1); } }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); g.setAttribute('aRiver', new THREE.Float32BufferAttribute(how, 4)); g.setAttribute('aDown', new THREE.Float32BufferAttribute(down, 2)); g.setIndex(index); g.computeBoundingSphere(); return g;
}

/** Clear brown-green water of a forest, white where it falls. The pattern is carried by the current: two pictures slide and take turns, so that no bend tears it apart. */
export function riverMaterial(look: { deep: string; shallow: string; foam: string } = { deep: '#12291f', shallow: '#4a5a34', foam: '#dfe6dc' }): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial({ metalness: 0, envMapIntensity: 1.05, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); mat.name = 'Fluss'; mat.userData.lake = true;
  const q = uv(), a = attribute('aRiver', 'vec4'), way = normalize(attribute('aDown', 'vec2')), speed = a.x, white = a.y, deep = a.z, bank = a.w, detail = waterDetailTexture(), m = macroTexture(), dist = length(positionView);
  const beat = time.mul(0.4), A = fract(beat), B = fract(beat.add(0.5)), turn = abs(A.sub(0.5)).mul(2), run = (ph: N, by: number, long: number, shift = 0): N => vec2(q.x.mul(by), q.y.sub(speed.mul(ph.sub(0.5)).mul(2.5)).mul(by * long)).add(shift);
  const both = (map: THREE.Texture, by: number, long: number, shift: number): N => mix(texture(map, run(A, by, long, shift)), texture(map, run(B, by, long, shift + 0.37)), turn);
  const fine = both(detail, 1 / 3.3, 0.62, 0).xy.mul(2).sub(1), broad = both(detail, 1 / 12.7, 0.5, 0.21).xy.mul(2).sub(1), churn = both(m, 1 / 10.3, 0.55, 0.11).toVar(), near = oneMinus(smoothstep(50, 240, dist));
  const lap = oneMinus(smoothstep(0.02, 0.11, bank)); // (a thin line of froth at the banks)
  const foam = smoothstep(0.62, 0.9, churn.b.mul(0.5).add(churn.g.mul(0.3)).add(white.mul(0.66)).add(lap.mul(0.24))).mul(0.92).toVar();
  mat.colorNode = mix(mix(color(look.shallow), color(look.deep), smoothstep(0.04, 0.62, deep)).mul(churn.r.mul(0.34).add(0.8)), color(look.foam).mul(churn.g.mul(0.24).add(0.76)), foam);
  mat.roughnessNode = mix(mix(float(0.1), float(0.045), near), float(0.62), foam);
  const tilt = fine.mul(near.mul(0.17).add(0.03)).add(broad.mul(0.16)).mul(white.mul(2.3).add(0.62)), across = vec2(way.y.negate(), way.x), lean = across.mul(tilt.x).add(way.mul(tilt.y));
  mat.normalNode = transformNormalToView(normalize(vec3(lean.x.negate(), 1, lean.y.negate())));
  // the edge dissolves over the stones instead of ending in the straight lines of the terrain mesh
  mat.opacityNode = smoothstep(0.0, 0.05, bank.add(churn.g.sub(0.5).mul(0.03))); mat.alphaTestNode = interleavedGradientNoise(screenCoordinate.xy).mul(0.9).add(0.05);
  return mat;
}
