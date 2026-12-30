// Markings on the engine cells (plan step 3T): emblem, name, warnings, type plate, arrows. This module finds the places and lays the
// patches on the skin; what is printed on them comes from podMarkArt.ts. Material-free, runs in the node audit.
import * as THREE from 'three';
import { cellOf } from './podCells';
import type { Cell, Klappe } from './forge';
import type { EngineGeo } from './podParts';

const { abs, cos, max, min, sin, sign, PI } = Math;
const D = PI / 180;

/** Sheet of the markings, 2048 × 1024 units: x, y, width, height of each picture. */
export const SHEET = {
  name: [0, 0, 1000, 420], line: [0, 430, 1000, 158], emblem: [1424, 0, 512, 512], volt: [1010, 0, 404, 158], arrow: [1010, 170, 384, 92], lift: [1010, 274, 340, 92], ground: [1010, 376, 400, 80], intake: [1424, 524, 610, 190],
  plate: [0, 600, 460, 300], step: [480, 600, 740, 96], hazard: [480, 706, 920, 84], bars: [480, 800, 920, 64], fuel: [480, 874, 480, 84], crew: [980, 874, 1060, 90], tick: [0, 970, 1400, 50],
} as const;
export type Mark = keyof typeof SHEET;
export const SHEET_W = 2048, SHEET_H = 1024;

/** Something on the skin a marking must not cross: angle, half width (rad), rear and front end (m). */
export type Busy = [number, number, number, number];
export interface Placed { mark: Mark; phi: number; z: number; w: number; h: number; turn: boolean }

type P3 = [number, number, number];
/** Sign on an engine without a painted skin (podCells3.ts): place, the way it faces, the way up, width. `bend` = radius of the body it lies on.
 *  Given for the outer flank of the right engine, mirrored for the left one. */
export interface Plate { mark: Mark; p: P3; n: P3; up: P3; w: number; bend?: number; /** sheet of the bodywork it is painted on, right and left flank: it goes with it (podShell.ts) */ on?: [string, string] }
/** run of a sign in the mesh of all markings of a bank */ export interface SignRun { sheet: string; engine: number; start: number; count: number }
/** Patches of the signs of one engine at `off`. */
export function platePatches(list: Plate[], out: -1 | 1, off: THREE.Vector3, fine: boolean, lift = 0.006) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], V = (q: P3) => new THREE.Vector3(out * q[0], q[1], q[2]), p = new THREE.Vector3(), n = new THREE.Vector3();
  for (const m of list) {
    const [x, y, w, h] = SHEET[m.mark], N = V(m.n).normalize(), U = V(m.up), nu = fine ? 10 : 4, nv = m.bend ? (fine ? 12 : 8) : 2, base = pos.length / 3, high = m.w * h / w; U.addScaledVector(N, -U.dot(N)).normalize(); const R = U.clone().cross(N);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const b = (j / nv - 0.5) * high, t = m.bend ? b / m.bend : 0; n.copy(N).multiplyScalar(cos(t)).addScaledVector(U, sin(t));
      p.copy(V(m.p)).add(off).addScaledVector(R, (i / nu - 0.5) * m.w); if (m.bend) p.addScaledVector(U, m.bend * sin(t)).addScaledVector(N, m.bend * (cos(t) - 1)); else p.addScaledVector(U, b); p.addScaledVector(n, lift);
      pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push((x + 1.5 + i / nu * (w - 3)) / SHEET_W, 1 - (y + 1.5 + (1 - j / nv) * (h - 3)) / SHEET_H);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = base + j * (nu + 1) + i; idx.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1); }
  }
  return { pos, nor, uv, idx };
}

const ends = (k: Klappe, which: 'z0' | 'z1', pick: (...v: number[]) => number) => { const f = k[which]; if (typeof f === 'number') return f; let r = f(k.at); for (let i = -4; i <= 4; i++) r = pick(r, f(k.at + k.half * i / 4)); return r; };
/** The body that carries the markings. */
export const markSkin = (id: string): Cell | null => { const p = cellOf(id); return p && (p.paint?.skin ?? p.skin); };
/** The painted lengths in front of the flaps and behind them. */
export function fields(id: string, geo: EngineGeo) {
  const plan = cellOf(id); if (!plan) return null; const C = markSkin(id)!, rows = C.rows;
  const flaps = plan.flaps, rear = min(...flaps.map(f => ends(f, 'z0', min))), front = max(...flaps.map(f => ends(f, 'z1', max)));
  const own = plan.paint, none: [number, number] = [0, 0];
  return { C, front: own?.front ?? (own?.front === null ? none : [front + 0.1, min(geo.hard.mouth.z - 0.34, rows[rows.length - 1][0] - 0.2)] as [number, number]), rear: own?.rear ?? (own?.rear === null ? none : [max(geo.hard.body.zA, rows[0][0]) + 0.06, rear - 0.1] as [number, number]) };
}

const near = (a: number, b: number) => { const d = abs(a - b) % (2 * PI); return min(d, 2 * PI - d); };
/** Finds a place for every marking of one engine; `side` = its outer flank. Same input, same places. */
export function placeMarks(id: string, geo: EngineGeo, side: -1 | 1): Placed[] {
  const f = fields(id, geo), out: Placed[] = []; if (!f) return out;
  const { C } = f, taken: Busy[] = [...(geo.busy ?? [])], R = min(geo.R, C.r(PI / 2, (f.front[0] + f.front[1]) / 2)), big = min(1, R / 1.05);
  /** tries the angles (degrees off the top, + = outer flank) and places along the field, largest size first */
  const put = (mark: Mark, zone: [number, number], w: number, angles: number[], sizes = [1, 0.8, 0.62], turn = false) => {
    const [, , rw, rh] = SHEET[mark], len = zone[1] - zone[0];
    for (const k of sizes) {
      const long = w * k, high = long * rh / rw, dz = turn ? high : long, across = turn ? long : high; if (dz > len - 0.04) continue;
      const mid = (zone[0] + zone[1]) / 2, room = (len - dz) / 2;
      for (const t of [0, 0.45, -0.45, 0.9, -0.9]) for (const a of angles) {
        const z = mid + t * room, phi = side * a * D, half = across / 2 / C.r(phi, z);
        if (abs(across) > R * 1.5 || taken.some(([p, h, z0, z1]) => near(p, phi) < h + half + 0.012 && z + dz / 2 + 0.012 > z0 && z - dz / 2 - 0.012 < z1)) continue;
        taken.push([phi, half + 0.02, z - dz / 2 - 0.03, z + dz / 2 + 0.03]); out.push({ mark, phi, z, w: long, h: high, turn }); return true;
      }
    }
    return false;
  };
  const { front, rear } = f, longest = front[1] - front[0] > rear[1] - rear[0] ? front : rear;
  const other = longest === front ? rear : front;
  const small = [1, 0.8, 0.62, 0.5, 0.4, 0.32];
  put('name', longest, 1.5 * big, [68, 60, 76, 52, 106, 114, 44], small) || put('name', other, 1.5 * big, [66, 58, 74, 50, 108, 118, 42], small) || put('line', longest, 1.6 * big, [68, 58, 78, 104, 114, 46, 36], small) || put('line', other, 1.6 * big, [66, 56, 76, 108, 118, 44, 34], small);
  put('emblem', other, 0.86 * big, [52, 60, 44, 68, 118, 128]) || put('emblem', longest, 0.72 * big, [44, 36, 122, 132, 56]);
  put('emblem', longest, 0.66 * big, [28, 36, 124, 134]); put('line', other, 1.2 * big, [66, 74, 58, 108, 46]);
  put('intake', [max(front[0], front[1] - 0.95), front[1]], 0.62 * big, [104, 112, 78, 122, 70, 132]);
  put('step', [front[0], min(front[1], front[0] + 0.95)], 0.6 * big, [20, 26, 32, 40, 14]);
  put('emblem', front, 0.6 * big, [-52, -42, -62, -34, -120]);
  put('plate', rear, 0.4 * big, [116, 124, 132, 102, 40, 30]); put('arrow', front, 0.42 * big, [136, 146, 126, 118]);
  put('volt', [front[0], front[1]], 0.44 * big, [-78, -70, -100, -108, -60]); put('hazard', rear, 0.72 * big, [24, 32, 40, 140, 150]);
  put('lift', rear, 0.34 * big, [140, 150, 128]); put('ground', front, 0.34 * big, [150, 140, 160]); put('fuel', rear, 0.42 * big, [-48, -40, -58, -30]); put('crew', front, 1.1 * big, [-92, -100, -84, 30, 24]);
  put('bars', rear, 0.6 * big, [-22, -30, -120]); put('tick', front, 0.9 * big, [84, 92, 100, 60]);
  return out;
}

/** Patches of one engine at `off`, `lift` over the skin and over its raised fields. `fine` = more corners. */
export function markPatches(C: Cell, list: Placed[], off: THREE.Vector3, fine: boolean, relief: EngineGeo['relief'] = [], lift = 0.0055) {
  const high = (phi: number, z: number) => { let h = 0; for (const [p, w, z0, z1, d] of relief) if (d > h && near(p, phi) < w + 0.05 && z > z0 - 0.05 && z < z1 + 0.05) h = d; return h; };
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], p = new THREE.Vector3();
  for (const m of list) {
    const [x, y, w, h] = SHEET[m.mark], s = sign(sin(m.phi)) || 1, nu = fine ? 22 : 14, nv = fine ? 12 : 8, base = pos.length / 3, r = C.r(m.phi, m.z);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      // on the +X flank a reader sees the nose on the left: letters run backwards along z there, forwards on the other one. Up is towards the top
      const a = (i / nu - 0.5) * m.w, b = (j / nv - 0.5) * m.h, dz = m.turn ? b : a, up = m.turn ? -a : b, z = m.z - s * dz, phi = m.phi - s * up / r;
      const M = C.frame(phi, z, lift + high(phi, z)).elements; p.set(M[12], M[13], M[14]).add(off);
      pos.push(p.x, p.y, p.z); nor.push(M[4], M[5], M[6]); uv.push((x + 1.5 + i / nu * (w - 3)) / SHEET_W, 1 - (y + 1.5 + (1 - j / nv) * (h - 3)) / SHEET_H);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = base + j * (nu + 1) + i; idx.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1); }
  }
  return { pos, nor, uv, idx };
}

export interface MarkedEngine { off: THREE.Vector3; geo: EngineGeo; out: -1 | 1; index?: number }
/** One mesh with the markings of these engines (bank space), or null for a racer without a cell. */
export function marksOf(id: string, engines: MarkedEngine[], fine: boolean): THREE.BufferGeometry | null {
  const C = markSkin(id), signs = cellOf(id)?.plates; if (!C) return null; const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [], runs: SignRun[] = [];
  for (const e of engines) { if (signs?.some(m => m.on)) { let n = idx.length; for (const m of signs) { const c = platePatches([m], e.out, e.off, fine).idx.length; if (m.on) runs.push({ sheet: m.on[e.out > 0 ? 0 : 1], engine: e.index ?? 0, start: n, count: c }); n += c; } }
    const q = signs ? platePatches(signs, e.out, e.off, fine) : markPatches(C, placeMarks(id, e.geo, e.out), e.off, fine, e.geo.relief), b = pos.length / 3; pos.push(...q.pos); nor.push(...q.nor); uv.push(...q.uv); for (const i of q.idx) idx.push(i + b); }
  if (!idx.length) return null; const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere(); g.userData.signs = runs; return g;
}
/** Where the outer flank of an engine points: away from the middle of the pod. */
export const outwards = (x: number): -1 | 1 => (x < 0 ? -1 : 1);
