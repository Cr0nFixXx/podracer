// ===== The rock walls of a canyon, built by several workers from the first second of loading (2026-12-30) =====
// The walls of the Boonta-Kessel took 104 of the 214 seconds it needed to load, on one core, after everything else had waited its turn. Each wall is
// built on its own, so they are dealt out to a crew of workers (wallWorker.ts). The crew starts together with the textures: when the page has its road
// and its land, most walls are standing. Put together in the order of the walls, the result is the same to the last bit (`walls: …` in tools/ci/unit.ts).
// Without workers, or if one of them gives up, `canyonWalls` does all of it on the page as before.
import * as THREE from 'three/webgpu';
import type { Seam, Walls } from './cliffFace';
import type { RimStone } from './landRim';
import type { LevelList } from './levelBake';
import { rememberLevels } from './meshLevels';
import type { Sample, TrackData } from './trackBuilder';

/** everything a wall depends on besides the code */
export interface WallAsk { track: string; geometry: number; detail: number; /** setting "Sichtweite": decides where the corners of the land lie */ reach: number; /** may the land come from the store of the browser */ cache: boolean }
export interface WallFace { at: [path: number, sample: number]; side: 0 | 1; f: Float32Array }
export interface WallPart { i: number; attrs: { name: string; array: Float32Array; size: number; unit: boolean }[]; index: Uint32Array; ball: number[]; box: number[]; loose: boolean; levels: LevelList | null }
export interface WallReply { error?: string; marks?: Walls['marks']; stones?: RimStone[]; seams?: Seam[]; faces?: WallFace[]; ms?: number[]; part?: WallPart; done?: number }

let factory: (() => Worker) | null = null;
export function setWallWorkerFactory(f: (() => Worker) | null) { factory = f; }

interface Share { marks: Walls['marks']; stones: RimStone[]; seams: Seam[]; faces: WallFace[]; parts: THREE.BufferGeometry[] }
/** Puts the shares of all builders together in the order in which one builder alone would have worked. */
export function joinWalls(shares: Omit<Share, 'faces'>[]): Walls {
  const out: Walls = { parts: [], stones: [], seams: [], marks: [] }, all = shares.flatMap(s => s.marks.map((m, k) => ({ s, m, end: s.marks[k + 1] ?? { parts: s.parts.length, stones: s.stones.length, seams: s.seams.length } }))).sort((a, b) => a.m.wall - b.m.wall);
  for (const { s, m, end } of all) { out.marks.push({ wall: m.wall, parts: out.parts.length, stones: out.stones.length, seams: out.seams.length }); for (const k of ['parts', 'stones', 'seams'] as const) for (let i = m[k]; i < end[k]; i++) (out[k] as unknown[]).push(s[k][i]); }
  return out;
}

const shape = (p: WallPart): THREE.BufferGeometry => {
  const g = new THREE.BufferGeometry(); for (const a of p.attrs) g.setAttribute(a.name, new THREE.BufferAttribute(a.array, a.size, a.unit)); g.setIndex(new THREE.BufferAttribute(p.index, 1)); if (p.loose) g.userData.loose = true;
  const [x, y, z, r] = p.ball, b = p.box; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), r); g.boundingBox = new THREE.Box3(new THREE.Vector3(b[0], b[1], b[2]), new THREE.Vector3(b[3], b[4], b[5])); if (p.levels) rememberLevels(g, p.levels); return g;
};

class Crew {
  private readonly workers: Worker[]; private readonly shares: Share[]; private readonly all: Promise<boolean>; /** how much of it is there, 0 … 1 */ progress = 0; readonly ms: number[][] = [];
  constructor(readonly key: string, ask: WallAsk, n: number, make: () => Worker) {
    this.workers = Array.from({ length: n }, make); this.shares = this.workers.map(() => ({ marks: [], stones: [], seams: [], faces: [], parts: [] })); const part = new Float32Array(n);
    this.all = Promise.all(this.workers.map((w, k) => new Promise<void>((ok, fail) => {
      let left = 1; w.onerror = () => fail(new Error('worker'));
      w.onmessage = (e: MessageEvent<WallReply>) => {
        const r = e.data, s = this.shares[k]; if (r.error) { fail(new Error(r.error)); return; }
        if (r.marks) { s.marks = r.marks; s.stones = r.stones!; s.seams = r.seams!; s.faces = r.faces!; left = 0.4; this.ms[k] = r.ms!; }
        if (r.part) { s.parts[r.part.i] = shape(r.part); left *= 0.97; }
        part[k] = 1 - left; if (r.done !== undefined) { part[k] = 1; this.ms[k].push(r.done); w.terminate(); ok(); } this.progress = part.reduce((a, v) => a + v, 0) / n;
      };
      w.postMessage({ ...ask, share: [k, n] });
    }))).then(() => true, (err: unknown) => { console.warn('[walls]', String(err)); this.stop(); return false; });
  }
  stop() { for (const w of this.workers) w.terminate(); }
  /** the walls, or null when the page has to build them itself. `faces` gets the profile of the rock at the road, as `canyonWalls` writes it */
  async walls(td: TrackData, faces: Map<Sample, (Float32Array | undefined)[]>): Promise<Walls | null> {
    if (!await this.all) return null;
    for (const s of this.shares) for (const { at: [p, i], side, f } of s.faces) { const q = td.paths[p].samples[i], both = faces.get(q) ?? [undefined, undefined]; both[side] = f; faces.set(q, both); }
    return joinWalls(this.shares);
  }
}

let now: Crew | null = null;
const keyOf = (a: WallAsk) => [a.track, a.geometry, a.detail, a.reach].join('|');
/** Sends the crew off. Asking again for the same walls returns the crew that is already at work. */
export function startWalls(ask: WallAsk): Crew | null {
  const key = keyOf(ask); if (now?.key === key) return now; now?.stop(); now = null; if (!factory || typeof Worker === 'undefined') return null;
  const nav = globalThis.navigator as Navigator & { deviceMemory?: number }, cores = nav?.hardwareConcurrency ?? 4, n = Math.max(1, Math.min(8, cores - 2, (nav?.deviceMemory ?? 8) < 8 ? 2 : 8)); if (cores < 3) return null;
  return (now = new Crew(key, ask, n, factory));
}
/** the crew has handed over its walls, or the race was left before */
export function endWalls() { now?.stop(); now = null; }
