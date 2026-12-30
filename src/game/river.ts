// ===== The river of the Dschungelfluss-Sprint (plan step 2OA, 2026-12-29) =====
// The course is named after a river, and there was none to be seen. Now it runs beside the road wherever the plan of the canyon (`canyon.ts`, kind R) has
// lowered the land there: a sheet of water that follows the fall of the road, slow and green in the flats, white where it drops.
// The water looks for its banks in the finished land: on every cross-section it fills the hollow between road and rock wall and nothing else, so it can
// neither hang in the air nor stand on the road. Where a pod can fly over it (riverRun.ts, step 2OC) its engines press waves and foam into it.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import type { CanyonPlan } from './canyon';
import { landView, riverLevel } from './riverRun';
import { macroTexture, waterDetailTexture } from './textures';
import type { Sample, TrackData } from './trackBuilder';
import type { WaveLook } from './waterDeck';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const { abs, attribute, cameraViewMatrix, clamp, color, float, fract, length, max, mix, normalize, oneMinus, positionView, positionWorld, smoothstep, texture, time, vec2, vec3, vec4 } = TSLmod as any;

/** columns of one cross-section */
const COLS = 14, STEP = 2;

export interface RiverRow { path: number; i: number; side: 1 | -1; s: Sample; /** banks, metres beyond the road edge */ e0: number; e1: number; y: number; /** metres per second, against the race where it is negative */ run: number; arc: number }

/** Every cross-section on which there is water, in stretches without a gap. `land`: height of the finished ground. */
export function riverRows(td: TrackData, plan: CanyonPlan, land: (x: number, z: number) => number): RiverRow[][] {
  td = landView(td);
  const out: RiverRow[][] = [];
  for (const path of td.paths) for (const side of [-1, 1] as const) {
    const S = path.samples, n = S.length, sd = side > 0 ? 1 : 0, fall = plan.fall[path.id][sd], { lie, y: level } = riverLevel(S, side);
    let rows: RiverRow[] = [], arc = 0; const close = () => { if (rows.length > 14) out.push(rows); rows = []; arc = 0; };
    for (let i = 0; i < n; i += STEP) {
      const s = S[i]; if (fall[i] < 2.4 || s.lake || s.roof > 0 || s.gap || s.bridge || s.zeroG) { close(); continue; }
      const y = level[i], bend = s.curv * side > 0 ? 0.84 / (s.curv * side) - s.hw : 1e9, far = Math.min(plan.footAt(s, side) + 44, bend); let a = -1, b = -1, from = -1, shut = false;
      for (let e = 3; e <= far; e += 2) { const o = side * (s.hw + e), wet = land(s.x + s.rx * o, s.z + s.rz * o) < y - 0.15; if (wet && from < 0) from = e; if (!wet && from >= 0) { if (e - from > b - a) { a = from; b = e; shut = true; } from = -1; } }
      if (from >= 0 && far === bend && far - from > b - a) { a = from; b = far; shut = true; } // (the inside of a bend: the sheet would fold there)
      if (!shut || b - a < 8) { if (rows.length && i - rows[rows.length - 1].i < 10) continue; close(); continue; }
      if (rows.length) arc += Math.hypot(s.x - rows[rows.length - 1].s.x, s.z - rows[rows.length - 1].s.z);
      const k0 = Math.max(0, i - 14), k1 = Math.min(n - 1, i + 14), drop = (lie[k0] - lie[k1]) / Math.max(1, (k1 - k0) * 2), run = Math.max(-1, Math.min(1, drop / 0.008)) * Math.min(6.4, 1.1 + Math.abs(drop) * 78) * (s.stream?.side === side ? 1 - 0.45 * s.stream.k : 1); // (2OC: where pods fly it runs calmer, their own track is to be seen in it)
      rows.push({ path: path.id, i, side, s, e0: a, e1: b, y, run, arc });
    }
    close();
  }
  // banks under the land, and smooth from row to row: the shore is where the sheet meets the ground
  for (const rows of out) { const e0 = rows.map(r => r.e0), e1 = rows.map(r => r.e1); rows.forEach((r, i) => { let lo = 1e9, hi = -1e9; for (let k = -3; k <= 3; k++) { const j = Math.max(0, Math.min(rows.length - 1, i + k)); lo = Math.min(lo, e0[j]); hi = Math.max(hi, e1[j]); } r.e0 = Math.max(1.5, lo - 3.2); r.e1 = hi + 3.6; }); }
  return out;
}

/** Silty water that shows which way it runs. Two layers of the same waves take turns, so nothing is drawn out in length however long the race lasts. */
function riverSkin(wake?: WaveLook): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial(); m.name = 'Fluss'; const q = attribute('aRiver', 'vec4'), d = attribute('aDir', 'vec4'), depth = q.x, run = q.y, tile = waterDetailTexture(), big = macroTexture();
  const T = 2.6, turn = time.div(T), p0 = fract(turn), p1 = fract(turn.add(0.5)), swap = abs(p0.sub(0.5)).mul(2), fast = smoothstep(2.0, 5.2, abs(run)), here = (p: unknown, seed: number) => vec2(q.z.add(seed), q.w.sub(run.mul(p).mul(T)).add(seed * 1.7));
  const waves = (p: unknown, seed: number) => { const o = here(p, seed); return texture(tile, o.mul(vec2(1 / 11, 1 / 19))).rg.sub(0.5).mul(0.5).add(texture(tile, o.mul(vec2(1 / 4.3, 1 / 6.1)).add(0.37)).rg.sub(0.5).mul(mix(0.3, 0.62, fast))).add(texture(tile, o.mul(vec2(1 / 1.5, 1 / 1.9)).add(0.71)).rg.sub(0.5).mul(mix(0.14, 0.34, fast))); };
  const froth = (p: unknown, seed: number) => { const o = here(p, seed); return texture(big, o.mul(vec2(1 / 17, 1 / 41))).r.mul(0.5).add(texture(big, o.mul(vec2(1 / 4.7, 1 / 9.3)).add(0.21)).g.mul(0.32)).add(texture(tile, o.mul(vec2(1 / 2.1, 1 / 2.9))).r.mul(0.18)); };
  const slope = mix(waves(p0, 0), waves(p1, 13.7), swap).mul(mix(0.3, 0.86, fast)), f = mix(froth(p0, 0), froth(p1, 13.7), swap), edge = oneMinus(smoothstep(0.12, 1.15, depth));
  // what the pods have pressed into it: a bow wave that runs off to both banks, torn foam behind them, a pale trough where the air is still in the water
  const track = wake?.ripple(positionWorld.xz, length(positionView)), torn = track ? smoothstep(0.34, 0.92, track.foam.mul(1.12).add(f.sub(0.52).mul(1.5))) : float(0);
  const white = max(max(smoothstep(mix(0.74, 0.47, fast), mix(0.9, 0.63, fast), f).mul(mix(0.18, 0.95, fast)), edge.mul(smoothstep(0.42, 0.62, f)).mul(0.62)), torn.mul(0.9));
  const lean = vec2(slope.x.mul(d.z).add(slope.y.mul(d.x)), slope.x.mul(d.w).add(slope.y.mul(d.y))), tilt = track ? lean.add(track.grad.mul(1.5)) : lean, n = normalize(vec3(tilt.x.negate(), 1, tilt.y.negate())); m.normalNode = normalize(cameraViewMatrix.mul(vec4(n, 0)).xyz);
  const body = mix(color('#6c7450'), color('#1b3a2e'), smoothstep(0.15, 3.1, depth)).mul(f.mul(0.5).add(0.74)).mul(track ? clamp(track.h.mul(1.6).add(1), 0.7, 1.7) : float(1)); m.colorNode = mix(body, vec3(0.74, 0.79, 0.74), white); m.roughnessNode = mix(mix(float(0.07), float(0.2), fast), float(0.62), white); m.metalnessNode = float(0); return m;
}

export class River {
  readonly mesh: THREE.Mesh; readonly reaches: RiverRow[][]; private readonly cells = new Set<number>();
  constructor(td: TrackData, plan: CanyonPlan, land: (x: number, z: number) => number, wake?: WaveLook | null) {
    this.reaches = riverRows(td, plan, land); const pos: number[] = [], q: number[] = [], dir: number[] = [], idx: number[] = [];
    for (const rows of this.reaches) {
      const base = pos.length / 3;
      rows.forEach((r, k) => {
        const { s, side } = r; for (let c = 0; c <= COLS; c++) { const e = r.e0 + (r.e1 - r.e0) * c / COLS, o = side * (s.hw + e), x = s.x + s.rx * o, z = s.z + s.rz * o; pos.push(x, r.y, z); q.push(Math.max(-1, Math.min(9, r.y - land(x, z))), r.run, e, r.arc); dir.push(s.tx, s.tz, s.rx * side, s.rz * side); this.mark(x, z); }
        if (!k) return; for (let c = 0; c < COLS; c++) { const a = base + (k - 1) * (COLS + 1) + c, b = a + 1, e = a + COLS + 1, f = e + 1; if (side > 0) idx.push(a, e, b, b, e, f); else idx.push(a, b, e, b, f, e); }
      });
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aRiver', new THREE.Float32BufferAttribute(q, 4)); g.setAttribute('aDir', new THREE.Float32BufferAttribute(dir, 4)); g.setIndex(idx); g.computeVertexNormals();
    // (whichever way a road turns its samples, the water looks up)
    const N = g.attributes.normal.array as Float32Array; let up = 0; for (let i = 1; i < N.length; i += 3) up += N[i]; if (up < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; g.setIndex(idx); g.computeVertexNormals(); }
    const skin = riverSkin(wake ?? undefined); (skin as THREE.MeshStandardMaterial).side = THREE.DoubleSide; this.mesh = new THREE.Mesh(g, skin); this.mesh.name = 'Fluss'; this.mesh.receiveShadow = true;
  }
  private mark(x: number, z: number) { for (const [a, b] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]]) this.cells.add(Math.floor((x + a) / 8) * 65536 + Math.floor((z + b) / 8)); }
  /** is there water within `r` metres? */
  wet(x: number, z: number, r = 0) { const n = Math.ceil(r / 8), a = Math.floor(x / 8), b = Math.floor(z / 8); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (this.cells.has((a + i) * 65536 + b + j)) return true; return false; }
  /** metres of river on the course */
  get length() { return this.reaches.reduce((n, r) => n + r[r.length - 1].arc, 0); }
  dispose() { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
