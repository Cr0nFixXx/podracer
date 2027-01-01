// ===== Buildings made in Blender (tools/blender/tatooine.py, ando.py, baroonda.py, canopy.py, aquilaris.py, oovo.py, ilum.py, malastare.py, mustafar.py) =====
// Quantised, packed and written into one JSON file. Every corner knows its material, how sharp its edge is and how much sky it sees: that is
// all the weathering of `buildingSkin` needs. Pictures are laid on in metres, by the direction a face looks.
import * as THREE from 'three/webgpu';
import ando from '../assets/kits/ando.json';
import aquilaris from '../assets/kits/aquilaris.json';
import baroonda from '../assets/kits/baroonda.json';
import canopy from '../assets/kits/canopy.json';
import ilum from '../assets/kits/ilum.json';
import malastare from '../assets/kits/malastare.json';
import mustafar from '../assets/kits/mustafar.json';
import oovo from '../assets/kits/oovo.json';
import tatooine from '../assets/kits/tatooine.json';
import { kitData } from './kitFile';

export interface KitPart { geometry: THREE.BufferGeometry; /** half width, height above ground, half length */ size: THREE.Vector3; pos: Float32Array; nor: Float32Array; uv: Float32Array; tint: Uint8Array; mask: Uint8Array; idx: Uint32Array }
type File = { mats: [string, number, number, number][]; parts: Record<string, string> };
const FILES = { tatooine, ando, baroonda, canopy, aquilaris, oovo, ilum, malastare, mustafar } as unknown as Record<string, unknown>, parts = new Map<string, KitPart>(), jobs = new Map<string, Promise<void>>();

/** A part packed by `tools/blender/pack.mjs` back into the plain format: differences added up, planes put together, corners counted back from the newest. */
function spread(zip: ArrayBuffer): ArrayBuffer {
  const b = new Uint8Array(zip), [n, m] = new Uint32Array(zip, 0, 2), at = 32 + n * 12, from = at + (4 - at % 4) % 4, wide = n > 65535, out = new ArrayBuffer(from + m * (wide ? 4 : 2)), bytes = new Uint8Array(out), P = new Uint16Array(out, 32, n * 3), I = wide ? new Uint32Array(out, from, m) : new Uint16Array(out, from, m); bytes.set(b.subarray(0, 32)); let o = 32;
  for (let a = 0; a < 3; a++) { let p = 0; for (let i = 0; i < n; i++) { const z = b[o + i] | b[o + n + i] << 8; p = p + ((z >>> 1) ^ -(z & 1)) & 65535; P[i * 3 + a] = p; } o += n * 2; }
  for (let a = 0; a < 6; a++) { const t = 32 + n * 6 + (a > 2 ? n * 3 : 0) + a % 3; let p = 0; for (let i = 0; i < n; i++) { p = p + b[o + i] & 255; bytes[t + i * 3] = p; } o += n; }
  let high = 0; for (let i = 0; i < m; i++) { const d = b[o + i] | b[o + m + i] << 8 | b[o + m * 2 + i] << 16; I[i] = high - d; if (!d) high++; }
  return out;
}

async function unpack(text: string, mats: File['mats']): Promise<KitPart> {
  const tight = text.startsWith('2:'), zip = Uint8Array.from(atob(tight ? text.slice(2) : text), c => c.charCodeAt(0)), full = await new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), raw = tight ? spread(full) : full;
  const [n, m] = new Uint32Array(raw, 0, 2), box = new Float32Array(raw, 8, 6), P = new Uint16Array(raw, 32, n * 3), N = new Int8Array(raw, 32 + n * 6, n * 3), K = new Uint8Array(raw, 32 + n * 9, n * 3), at = 32 + n * 12, from = at + (4 - at % 4) % 4, I = n > 65535 ? new Uint32Array(raw, from, m) : new Uint16Array(raw, from, m);
  const paint = mats.map(([c, r, k, ch]) => { const v = parseInt(c, 16); return { c: [v >> 16, (v >> 8) & 255, v & 255].map(q => Math.round(Math.pow(q / 255, 1.1) * 255)), r: Math.round(r * 255), k, ch }; });
  // a corner whose faces look different ways needs a picture for each of them
  const seen = new Map<number, number>(), pos: number[] = [], nor: number[] = [], uv: number[] = [], tint: number[] = [], mask: number[] = [], idx = new Uint32Array(m), p = (i: number, a: number) => box[a] + P[i * 3 + a] / 65535 * box[3 + a];
  for (let t = 0; t < m; t += 3) {
    const [a, b, c] = [I[t], I[t + 1], I[t + 2]], e = [0, 1, 2].map(q => p(b, q) - p(a, q)), f = [0, 1, 2].map(q => p(c, q) - p(a, q)), nx = Math.abs(e[1] * f[2] - e[2] * f[1]), ny = Math.abs(e[2] * f[0] - e[0] * f[2]), nz = Math.abs(e[0] * f[1] - e[1] * f[0]), ax = nx >= ny && nx >= nz ? 0 : ny >= nz ? 1 : 2;
    for (let q = 0; q < 3; q++) {
      const i = I[t + q], key = i * 3 + ax; let v = seen.get(key);
      if (v === undefined) {
        v = pos.length / 3; seen.set(key, v); const x = p(i, 0), y = p(i, 1), z = p(i, 2), s = paint[K[i * 3]]; pos.push(x, y, z); nor.push(N[i * 3] / 127, N[i * 3 + 1] / 127, N[i * 3 + 2] / 127); uv.push(ax === 0 ? z : x, ax === 1 ? z : y);
        tint.push(s.c[0], s.c[1], s.c[2], s.r); mask.push(s.k === 4 ? Math.round(s.ch / 4 * 255) : K[i * 3 + 1], K[i * 3 + 2], 0, Math.round(s.k / 8 * 255));
      }
      idx[t + q] = v;
    }
  }
  const out = { pos: new Float32Array(pos), nor: new Float32Array(nor), uv: new Float32Array(uv), tint: new Uint8Array(tint), mask: new Uint8Array(mask), idx }, g = kitGeometry(out);
  return { ...out, geometry: g, size: new THREE.Vector3(Math.max(-box[0], box[0] + box[3]), box[1] + box[4], Math.max(-box[2], box[2] + box[5])) };
}
export function kitGeometry(o: Pick<KitPart, 'pos' | 'nor' | 'uv' | 'tint' | 'mask' | 'idx'>): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(o.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(o.nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(o.uv, 2));
  g.setAttribute('tint', new THREE.BufferAttribute(o.tint, 4, true)); g.setAttribute('mask', new THREE.BufferAttribute(o.mask, 4, true)); g.setIndex(new THREE.BufferAttribute(o.idx, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
/** unpacks the parts of one world once; they stay for the next race */
export function loadKit(world: 'tatooine' | 'ando' | 'baroonda' | 'canopy' | 'aquilaris' | 'oovo' | 'ilum' | 'malastare' | 'mustafar' = 'tatooine'): Promise<void> {
  let job = jobs.get(world); if (!job) { job = kitData<File>(FILES[world]).then(f => Promise.all(Object.entries(f.parts).map(async ([n, t]) => { parts.set(n, await unpack(t, f.mats)); }))).then(() => undefined); job.catch(() => jobs.delete(world)) /* (a fetch that failed may be tried again) */; jobs.set(world, job); } return job;
}
export const kitReady = () => parts.has('kuppel_a');
export const kitPart = (name: string): KitPart | undefined => parts.get(name);
