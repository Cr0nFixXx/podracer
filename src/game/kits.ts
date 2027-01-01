// ===== Buildings made in Blender (tools/blender/tatooine.py) =====
// Quantised, packed and written into one JSON file. Every corner knows its material, how sharp its edge is and how much sky it sees: that is
// all the weathering of `buildingSkin` needs. Pictures are laid on in metres, by the direction a face looks.
import * as THREE from 'three/webgpu';
import file from '../assets/kits/tatooine.json';
import treeFolk from '../assets/kits/baumleute.json';
import tideFolk from '../assets/kits/gezeiten.json';
import moonFolk from '../assets/kits/haftmond.json';
import iceFolk from '../assets/kits/ilum.json';
import { kitData } from './kitFile';

export interface KitPart { geometry: THREE.BufferGeometry; /** half width, height above ground, half length */ size: THREE.Vector3; pos: Float32Array; nor: Float32Array; uv: Float32Array; tint: Uint8Array; mask: Uint8Array; idx: Uint32Array }
type File = { mats: [string, number, number, number][]; parts: Record<string, string> };
const parts = new Map<string, KitPart>();
/** One file for all, and one more for whoever needs it (2026-12-31): git and GitHub keep every version of a file as a whole, 100 MB are the limit.
 *  A new world gets a file of its own, the big one is not written any more. */
// (`OWN` is written out: a spread counts as a side effect, the list then stays in the rock worker, and the build stops there)
const TIDE = ['aquilaris', 'reef'], MOON = ['oovo', 'executioner'], ICE = ['crystal', 'prism'], OWN = ['aquilaris', 'reef', 'oovo', 'executioner', 'crystal', 'prism'], FILES: { file: unknown; for?: readonly string[]; /** courses that have everything in a file of their own */ not?: readonly string[] }[] = [{ file, not: OWN }, { file: treeFolk, for: ['canopy'] }, { file: tideFolk, for: TIDE }, { file: moonFolk, for: MOON }, { file: iceFolk, for: ICE }], jobs = new Map<number, Promise<void>>();

/** Frostspalt-Ring: what looked like brick and weathered timber from the road is a painted shell now, like the hulls of polarParts.ts (issue #48). Number of a
 *  material in the file -> the one used instead. Done here: the file has 47 MB, and git keeps every version of it as a whole. */
const SHELL = { 27: 48, 12: 47 }, SHELL_IRON = { ...SHELL, 8: 5 };
export const REPAINT: Record<string, Record<number, number>> = { portal_frost: SHELL, tor_frost: SHELL, joch_frost: SHELL, weiser_frost: SHELL, kurve_frost: SHELL, mast_frost: SHELL_IRON, pfeiler_frost: SHELL_IRON, bruecke_frost: SHELL_IRON };

async function unpack(text: string, mats: File['mats'], swap?: Record<number, number>): Promise<KitPart> {
  const zip = Uint8Array.from(atob(text), c => c.charCodeAt(0)), raw = await new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const [n, m] = new Uint32Array(raw, 0, 2), box = new Float32Array(raw, 8, 6), P = new Uint16Array(raw, 32, n * 3), N = new Int8Array(raw, 32 + n * 6, n * 3), K = new Uint8Array(raw, 32 + n * 9, n * 3), at = 32 + n * 12, from = at + (4 - at % 4) % 4, I = n > 65535 ? new Uint32Array(raw, from, m) : new Uint16Array(raw, from, m);
  const paint = mats.map(([c, r, k, ch]) => { const v = parseInt(c, 16); return { c: [v >> 16, (v >> 8) & 255, v & 255].map(q => Math.round(Math.pow(q / 255, 1.1) * 255)), r: Math.round(r * 255), k, ch }; });
  // a corner whose faces look different ways needs a picture for each of them
  const seen = new Map<number, number>(), pos: number[] = [], nor: number[] = [], uv: number[] = [], tint: number[] = [], mask: number[] = [], idx = new Uint32Array(m), p = (i: number, a: number) => box[a] + P[i * 3 + a] / 65535 * box[3 + a];
  for (let t = 0; t < m; t += 3) {
    const [a, b, c] = [I[t], I[t + 1], I[t + 2]], e = [0, 1, 2].map(q => p(b, q) - p(a, q)), f = [0, 1, 2].map(q => p(c, q) - p(a, q)), nx = Math.abs(e[1] * f[2] - e[2] * f[1]), ny = Math.abs(e[2] * f[0] - e[0] * f[2]), nz = Math.abs(e[0] * f[1] - e[1] * f[0]), ax = nx >= ny && nx >= nz ? 0 : ny >= nz ? 1 : 2;
    for (let q = 0; q < 3; q++) {
      const i = I[t + q], key = i * 3 + ax; let v = seen.get(key);
      if (v === undefined) {
        v = pos.length / 3; seen.set(key, v); const x = p(i, 0), y = p(i, 1), z = p(i, 2), s = paint[swap?.[K[i * 3]] ?? K[i * 3]]; pos.push(x, y, z); nor.push(N[i * 3] / 127, N[i * 3 + 1] / 127, N[i * 3 + 2] / 127); uv.push(ax === 0 ? z : x, ax === 1 ? z : y);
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
/** unpacks every part a course uses once; they stay for the next race. Without a course: all there are */
export function loadKit(course?: string): Promise<void> {
  return Promise.all(FILES.map((q, i) => {
    if (course && ((q.for && !q.for.includes(course)) || q.not?.includes(course))) return undefined; let job = jobs.get(i);
    if (!job) jobs.set(i, job = kitData<File>(q.file).then(f => Promise.all(Object.entries(f.parts).map(async ([n, t]) => { parts.set(n, await unpack(t, f.mats, REPAINT[n])); }))).then(() => undefined, e => { jobs.delete(i); throw e; }));
    return job;
  })).then(() => undefined);
}
export const kitReady = () => parts.size > 0;
export const kitPart = (name: string): KitPart | undefined => parts.get(name);
