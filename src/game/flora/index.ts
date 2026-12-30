// ===== The plants of a track (plan step 2F): builds them, keeps them round the camera, lets wind and pods move them =====
import * as THREE from 'three/webgpu';
import type { GfxSettings } from '../settings';
import type { TerrainField } from '../terrain';
import type { TrackData } from '../trackBuilder';
import { leafAtlas, type LeafAtlas } from './leafAtlas';
import { type LeafMaterial, plantMaterial, TICK } from './material';
import { CoverWindow, Meadow } from './meadow';
import { rand } from './plant';
import { coverOf, FLORA, growKind, kind, spreadOf } from './species';
import { Stand } from './stand';
import { setWash, type Washer } from './wind';
import type { Sight } from '../sight';

export interface PlantInput { theme: string; td: TrackData; gfx: GfxSettings; field: TerrainField; waterY: number; group: THREE.Group; disposables: { dispose: () => void }[]; /** ground that no tree may close off (2OA): banks, narrows, views */ bare?: (x: number, z: number, /** asked for a plant that may stand alone */ lone?: boolean) => boolean }
/** what falls when snow comes down: enough of a particle pool to use the one of the game */
export interface Puffs { alpha: { spawn(p: THREE.Vector3, v: THREE.Vector3, life: number, s0: number, s1: number, c0: THREE.Color, c1: THREE.Color, a: number, drag: number, up: number, style?: number): void } }

const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** soft noise 0 … 1 with a period of 128 cells, read from a table: it is asked for every metre of ground that comes into reach */
function noiseTable(seed: number) {
  const n = 128, r = rand(seed), g = new Float32Array(n * n), t = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = r();
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0, w = 0, a = 1; for (const c of [16, 8, 4, 2]) { const u = x / c, v = y / c, i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, m = n / c, e = p * p * (3 - 2 * p), f = q * q * (3 - 2 * q), at = (o: number, k: number) => g[((k % m) * c * n + (o % m) * c + c * 7) % (n * n)]; s += a * ((at(i, j) * (1 - e) + at(i + 1, j) * e) * (1 - f) + (at(i, j + 1) * (1 - e) + at(i + 1, j + 1) * e) * f); w += a; a *= 0.55; } t[y * n + x] = s / w; }
  return (x: number, z: number) => { const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, q = (o: number, k: number) => t[(k & 127) * n + (o & 127)]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
}

const PLAIN_HUE: [number, number, number] = [1, 1, 1];
/** the tint of the plant that stands at a point, by the point alone: the dice of the placing are not asked */
export const hueAt = (hues: [number, number, number][] | undefined, x: number, z: number) => { if (!hues) return PLAIN_HUE; const s = Math.sin(x * 12.71 + z * 78.13) * 43758.5453; return hues[Math.floor((s - Math.floor(s)) * hues.length) % hues.length]; };

export class Plants {
  readonly group = new THREE.Group(); private readonly atlas: LeafAtlas; private readonly mat: LeafMaterial; private readonly stands = new Map<string, Stand[]>(); private readonly meadow: Meadow | null; private readonly noise = noiseTable(4711); private readonly cov = { y: 0, edge: 0, gx: 0, gz: 0 }; private readonly glades: { x: number; z: number; r: number }[] = [];
  private tick = 0; private readonly settled: boolean; private readonly falling: { p: THREE.Vector3; r: number; left: number }[] = []; private readonly winter: boolean; readonly ms: number;
  constructor(private readonly o: PlantInput) {
    const t0 = performance.now(), F = FLORA[o.theme], { gfx } = o; this.winter = !!F.winter; this.settled = gfx.aa === 'smaa' && gfx.engine !== 'classic'; this.group.name = 'Pflanzen'; o.group.add(this.group);
    this.atlas = leafAtlas(F.tiles, gfx.texRes >= 1024 ? 512 : 256, 20261226, F.hue); this.mat = plantMaterial(this.atlas, F.leaf, this.winter);
    this.meadow = gfx.detail > 0.05 ? new Meadow(new CoverWindow(gfx.detail > 1.1 ? 256 : 128, gfx.detail > 1.1 ? 1.5 : 2, (x, z, out) => this.ground(x, z, out)), coverOf(o.theme)!, this.atlas, F.leaf, this.winter, gfx.detail) : null; if (this.meadow) this.group.add(this.meadow.group);
    this.scatter(); this.ms = Math.round(performance.now() - t0);
  }

  /** what the land offers at a point: height, growth, wetness, dryness of the colour */
  ground(x: number, z: number, out: Float32Array | number[]) {
    const { field, waterY, theme } = this.o, c = this.cov, k = coverOf(theme)!; field.sampleCover(x, z, c); const s2 = c.gx * c.gx + c.gz * c.gz, e = field.erosion, big = this.noise(x * 0.018 + 9, z * 0.018 + 3), small = this.noise(x * 0.11, z * 0.11);
    const water = e ? e.read(e.flow, x, z) : 0.35, silt = e ? e.read(e.silt, x, z) : 0.3, wet = Math.max(0, Math.min(1, 0.2 + water * 0.75 + silt * 0.25 + (big - 0.5) * 0.7 + (c.y < waterY + 2.5 ? 0.35 : 0)));
    let grow = smooth(0.5, 3.2, c.edge + (small - 0.5) * 1.6) * (1 - smooth(k.steep * k.steep * 0.45, k.steep * k.steep, s2)) * smooth(waterY + 0.25, waterY + 0.9, c.y); if (grow > 0) { const liked = 1 - Math.abs(wet - k.wet) * 0.95; grow *= Math.max(0, Math.min(1, (big * 0.55 + small * 0.45 - 0.27) * 3.1 * liked + 0.22)); for (const g of this.glades) if ((g.x - x) ** 2 + (g.z - z) ** 2 < g.r * g.r) { grow = 0; break; } }
    out[0] = c.y; out[1] = grow; out[2] = wet; out[3] = Math.max(0, Math.min(1, 0.5 + (0.5 - wet) * 0.9 + (small - 0.5) * 0.6)); return out;
  }

  private stand(id: string): Stand[] {
    let list = this.stands.get(id); if (list) return list; const k = kind(id), F = FLORA[this.o.theme], fine = this.o.gfx.geometry >= 2; list = [];
    for (let v = 0; v < k.variants; v++) { const [near, mid] = growKind(id, v, this.atlas); list.push(new Stand({ name: k.name, near: fine ? near : mid, mid, height: k.height, sway: k.sway, pace: k.pace, soft: k.soft, reach: k.reach, leaf: F.leaf, winter: this.winter, texels: fine ? (k.height > 4 ? 200 : 96) : 80, shadow: !!k.shadow }, this.atlas, this.mat)); }
    this.stands.set(id, list); return list;
  }
  /** `size` = scale of the kind */
  plant(id: string, x: number, y: number, z: number, yaw: number, size: number, tall: number, tone: [number, number, number] = [1, 1, 1]) { const l = this.stand(id), i = Math.floor(Math.abs(Math.sin(x * 91.7 + z * 47.3)) * 1e4) % l.length; l[i].plants.push({ x, y, z, yaw, scale: size, tall, tone, snow: this.winter ? 0.72 + 0.28 * Math.abs(Math.sin(x * 3.1 + z)) : 0 }); }
  /** the noise that says how old and how lush a place is, 0 … 1 */
  patch(x: number, z: number) { return this.noise(x, z); }
  /** which kind of a list likes this spot: patches of one kind, not a mixture everywhere */
  pick(ids: string[], x: number, z: number) { const n = this.noise(x * 0.028 + 40, z * 0.028 + 17), m = this.noise(x * 0.31, z * 0.31); return ids[Math.min(ids.length - 1, Math.floor(Math.max(0, Math.min(0.999, (n - 0.28) * 1.75 + (m - 0.5) * 0.55)) * ids.length))]; }

  private scatter() {
    const { td, theme, gfx } = this.o, S = td.main.samples, km = (S.length * 2) / 1000, det = Math.min(1.6, gfx.detail), g = [0, 0, 0, 0]; let seed = 81281;
    for (const s of spreadOf(theme) ?? []) {
      const r = rand((seed += 7717)), want = Math.round(s.perKm * km * det); let n = 0, tries = 0; while (n < want && tries++ < want * 4) {
        const p = S[Math.floor(r() * S.length)], side = r() < 0.5 ? -1 : 1, d = s.from + (s.to - s.from) * Math.pow(r(), 1.9), cx = p.x + p.rx * side * (p.hw + d) + p.tx * (r() - 0.5) * 14, cz = p.z + p.rz * side * (p.hw + d) + p.tz * (r() - 0.5) * 14, m = 1 + Math.floor(r() * s.cluster * 2);
        for (let k = 0; k < m && n < want; k++) { const a = r() * 6.283, q = Math.sqrt(r()) * s.radius, x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q, size = s.scale[0] + (s.scale[1] - s.scale[0]) * Math.pow(r(), 1.6), yaw = r() * 6.283, tall = 0.82 + r() * 0.36, t = 0.86 + r() * 0.26; this.ground(x, z, g); if (g[1] < 0.18 || this.cov.edge < s.from * 0.7 || (this.o.bare && kind(s.id).height > 1.9 && this.o.bare(x, z, !!s.lone && r() < s.lone))) continue; const dry = g[3], own = hueAt(FLORA[theme].hues, x, z); this.plant(s.id, x, g[0] - 0.05 * size, z, yaw, size, tall, [t * (0.92 + dry * 0.26) * own[0], t * own[1], t * (1.08 - dry * 0.3) * own[2]]); n++;
          for (let h = Math.floor(r() * ((s.hang ?? 0) + 0.99)); h > 0; h--) { const b = r() * 6.283, K = kind(s.id), o = K.height * size * (0.09 + r() * 0.14); this.plant('haengeliane', x + Math.cos(b) * o, g[0] + K.height * size * tall * (0.56 + r() * 0.12), z + Math.sin(b) * o, r() * 6.283, 0.75 + r() * 0.75, 0.8 + r() * 0.5, [t, t, t]); } }
      }
    }
  }
  /** a glade: nothing grows where something was built. Before `finish` */
  clear(free: (x: number, z: number, y: number) => boolean, places: { x: number; z: number; r: number }[]) { for (const l of this.stands.values()) for (const s of l) for (const p of s.plants) if (free(p.x, p.z, p.y)) p.scale = 0; this.glades.push(...places); }
  /** what a pod can fly against: the trunks of everything that stands higher than a person (2OD) */
  trunks(): { x: number; y: number; z: number; r: number }[] { const out: { x: number; y: number; z: number; r: number }[] = []; for (const [id, l] of this.stands) { const w = kind(id).wood; if (!w || w.h < 5) continue; for (const s of l) for (const p of s.plants) if (p.scale > 0 && w.r * p.scale > 0.5 /* (a pod pushes thinner ones aside) */) out.push({ x: p.x, y: p.y, z: p.z, r: w.r * p.scale * 1.05 }); } return out; }
  finish() { for (const l of this.stands.values()) for (const s of l) { s.finish(); this.group.add(s.group); } }
  /** the pictures for the distance, once, with the renderer of the game */
  bake(renderer: THREE.WebGPURenderer) { for (const l of this.stands.values()) for (const s of l) s.bake(renderer); }
  setReach(bias: number) { for (const l of this.stands.values()) for (const s of l) s.setReach(bias); }

  /** once per picture, before the views are drawn */
  step(eye: THREE.Vector3, pods: Washer[]) {
    this.tick = (this.tick + 1) % 64; TICK.value = this.settled ? this.tick : 0; setWash(eye, pods); if (!this.winter) return;
    for (const p of pods) { const v = Math.hypot(p.vx, p.vz); if (v < 28 || (p.x - eye.x) ** 2 + (p.z - eye.z) ** 2 > 160 * 160) continue; for (const l of this.stands.values()) for (const s of l) s.around(p.x, p.z, 7 + v * 0.055, (q, i) => { if (q.snow < 0.45 || p.y > q.y + s.spec.height * q.scale + 9) return; if (this.falling.length < 24) this.falling.push({ p: new THREE.Vector3(q.x, q.y + s.spec.height * q.scale * q.tall * 0.62, q.z), r: s.spec.height * q.scale * 0.3, left: 0.8 + q.scale * 0.5 }); s.shed(i, 0.12 + Math.random() * 0.2); }); }
  }
  /** snow that comes down from the branches */
  falls(dt: number, puffs: Puffs) {
    for (let k = this.falling.length - 1; k >= 0; k--) { const f = this.falling[k], n = Math.min(5, Math.ceil(dt * 46)); f.left -= dt; for (let i = 0; i < n && dt > 0; i++) { AT.set(f.p.x + (Math.random() - 0.5) * 2 * f.r, f.p.y + (Math.random() - 0.35) * f.r * 1.4, f.p.z + (Math.random() - 0.5) * 2 * f.r); GO.set((Math.random() - 0.5) * 1.4, -1.6 - Math.random() * 2.4, (Math.random() - 0.5) * 1.4); puffs.alpha.spawn(AT, GO, 0.9 + Math.random() * 1.1, 0.35 + Math.random() * 0.3, 1.1 + Math.random() * 1.3, POWDER, POWDER, 0.3, 0.5, 0, 0.9); } if (f.left <= 0) this.falling.splice(k, 1); }
  }
  /** for the view that is drawn next */
  update(eye: THREE.Vector3) { for (const l of this.stands.values()) for (const s of l) s.update(eye); this.meadow?.update(eye); }
  /** right before that view is drawn: plants nobody can see stay out (sight.ts) */
  sift(sight: Sight) { for (const l of this.stands.values()) for (const s of l) s.sift(sight); }
  /** plants in the picture of a camera */
  census(camera: THREE.Camera) { const m = this.meadow?.census(camera) ?? {}, f = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem), p = new THREE.Vector3(), eye = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld); for (const l of this.stands.values()) for (const s of l) { let n = 0; for (const q of s.plants) if (q.scale > 0) { p.set(q.x, q.y + 1, q.z); if (p.distanceTo(eye) < s.spec.reach[2] && f.containsPoint(p)) n++; } m[s.spec.name] = (m[s.spec.name] ?? 0) + n; } return m; }
  get total() { let n = 0; for (const l of this.stands.values()) for (const s of l) n += s.plants.length; return n; }
  dispose() { for (const l of this.stands.values()) for (const s of l) s.dispose(); this.meadow?.dispose(); this.atlas.dispose(); this.mat.dispose(); }
}
const AT = new THREE.Vector3(), GO = new THREE.Vector3(), POWDER = new THREE.Color(0.86, 0.9, 0.96);
export const hasPlants = (theme: string) => theme in FLORA;
