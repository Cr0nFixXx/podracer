// Parts modelled in Blender (plan steps 3ZB and 3ZC): unpacks what gondel.py and triebwerk.py in src/assets/pods/blender wrote. Runs in the node audit, so everything
// here is synchronous: no DecompressionStream, no DOM. The pieces come out like any other forged part (metric UVs, wear mask, alloy).
import * as THREE from 'three';
import { unzlibSync } from 'three/examples/jsm/libs/fflate.module.js';
import { MASK, TILE } from './stage';
import type { KitText } from '../kitPack';

/** One material of a part. `key` = bucket of podKit.ts, `alloy` = `ALLOY` in stage.ts. */
export interface CastPiece { key: string; alloy: number; geo: THREE.BufferGeometry }
/** Detail step of a cast part: 0 „Hoch“ · 1 Ultra · 2 Extrem · 3 a Gegner below „Ultra“ (engines only, the others fall back to 0). */
export type CastStep = 0 | 1 | 2 | 3;
type Packed = { box: number[]; /** null = this step takes the one before it */ lod: ([head: [string, number, number, number][], text: KitText] | null)[] };

export type CastFile = { parts: Record<string, Packed> };
const parts: Record<string, Packed> = {}, made = new Map<string, CastPiece[]>();
/** castData.ts hands the parts over. Nothing is known without it. */
export function addCasts(f: CastFile) { Object.assign(parts, f.parts); }
export const castNames = () => Object.keys(parts);
export const hasCast = (name: string) => name in parts;
/** station in the middle of a part, without unpacking it */
export const castMiddle = (name: string) => (parts[name] ? parts[name].box[2] + parts[name].box[5] / 2 : undefined);

/** Blender marks the chamfer of a sheet as worn and the face beside it as new, so the wear stopped dead after 5 mm. A corner of the face that touches a worn
 *  chamfer passes part of it on: towards the next corner further in it runs out over that stretch. The longer the stretch the less it gets, or a sheet of few
 *  corners would be worn right across. A face with no corner further in (a bracket, a small box) would be worn all over and gets little.
 *  `P` = places in whole steps, `size` = extent of the part in metres, `E` = wear, `I` = triangles. */
export function spreadWear(P: Uint32Array, E: Uint8Array, I: Uint32Array, n: number, size: readonly [number, number, number]) {
  const at = (i: number) => (P[i] * 65536 + P[n + i]) * 65536 + P[2 * n + i], worn = new Map<number, number>();
  for (let i = 0; i < n; i++) if (E[i] > 99) { const k = at(i); if ((worn.get(k) ?? 0) < E[i]) worn.set(k, E[i]); }
  if (!worn.size) return;
  const next = new Uint8Array(n), run = new Float32Array(n).fill(Infinity), [sx, sy, sz] = size.map(v => v / 65535);
  for (let i = 0; i < n; i++) if (E[i] < 100) next[i] = worn.get(at(i)) ?? 0;
  const reach = (a: number, b: number) => { // from a corner beside a chamfer to one further in
    if (!next[a] || next[b] || E[b] > 99) return; const d = Math.hypot((P[a] - P[b]) * sx, (P[n + a] - P[n + b]) * sy, (P[2 * n + a] - P[2 * n + b]) * sz); if (d < run[a]) run[a] = d;
  };
  for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) { const a = I[t + k], b = I[t + (k + 1) % 3]; reach(a, b); reach(b, a); }
  for (let i = 0; i < n; i++) if (next[i]) E[i] = Math.max(E[i], next[i] * (run[i] < Infinity ? 0.52 * Math.min(1, Math.max(0.5, 0.2 / run[i])) : 0.2));
}

function unpack(p: Packed, step: CastStep): CastPiece[] {
  const [head, text] = (p.lod[step] ?? p.lod[step === 2 ? 1 : 0])!, raw = typeof text === 'string' ? unzlibSync(Uint8Array.from(atob(text), c => c.charCodeAt(0))) : text.now(), [x0, y0, z0, sx, sy, sz] = p.box; let at = 0;
  const take = (n: number) => raw.slice(at, at += n).buffer;
  /** numbers written as zigzag steps in three byte planes (`planes` in gondel.py) */
  const steps = (n: number, out: Uint32Array, from = 0) => { let v = 0; for (let i = 0; i < n; i++) { const z = raw[at + i] | (raw[at + n + i] << 8) | (raw[at + 2 * n + i] << 16); v += z & 1 ? -((z + 1) >> 1) : z >> 1; out[from + i] = v; } at += 3 * n; return out; };
  return head.map(([key, alloy, n, m]) => {
    const P = new Uint32Array(n * 3); for (let c = 0; c < 3; c++) steps(n, P, c * n);
    const N = new Int8Array(take(n * 2)), E = new Uint8Array(take(n)), H = new Uint8Array(take(n)), I = steps(m, new Uint32Array(m)); if (key === 'hull' || key === 'hull2') spreadWear(P, E, I, n, [sx, sy, sz]);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), mask = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      const x = x0 + P[i] / 65535 * sx, y = y0 + P[n + i] / 65535 * sy, z = z0 + P[2 * n + i] / 65535 * sz; pos[3 * i] = x; pos[3 * i + 1] = y; pos[3 * i + 2] = z;
      let a = N[i] / 127, b = N[n + i] / 127; const c = 1 - Math.abs(a) - Math.abs(b); if (c < 0) { const t = a; a = (1 - Math.abs(b)) * (t < 0 ? -1 : 1); b = (1 - Math.abs(t)) * (b < 0 ? -1 : 1); }
      const l = Math.hypot(a, b, c) || 1; nor[3 * i] = a / l; nor[3 * i + 1] = b / l; nor[3 * i + 2] = c / l;
      const ax = Math.abs(a), ay = Math.abs(b), az = Math.abs(c), side = ax >= ay && ax >= az, top = !side && ay >= az; // laid on by the direction a face looks, in metres
      uv[2 * i] = (side ? z : x) / TILE; uv[2 * i + 1] = (top ? z : y) / TILE; mask[4 * i] = E[i]; mask[4 * i + 1] = H[i]; mask[4 * i + 3] = Math.round(alloy / 8 * 255);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setAttribute(MASK, new THREE.BufferAttribute(mask, 4, true)); geo.setIndex(new THREE.BufferAttribute(I, 1)); return { key, alloy, geo };
  });
}
/** The pieces of a part, fresh copies every time: `PartBuilder.add` moves and tags what it gets. */
export function cast(name: string, step: CastStep): CastPiece[] {
  const id = `${name}|${step}`; let p = made.get(id); if (!p) { const src = parts[name]; if (!src) throw new Error(`No cast part "${name}" – is loadCasts() through (castData.ts)? New parts come from gondel.py and triebwerk.py in src/assets/pods/blender`); made.set(id, p = unpack(src, step)); }
  return p.map(q => ({ ...q, geo: q.geo.clone() }));
}
