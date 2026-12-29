// ===== Sand against the walls (remake of Tatooine, 2026-12-28) =====
// Where the wall of a canyon stands at the road, floor and rock met in a straight line, and that line gave the whole gorge away as a set.
// Wind lays what it carries at the foot of a wall: wedges that climb the rock here, leave it bare there, and run out onto the floor in
// tongues. Here they are as a mesh of their own in the material of the land, always as sand (`splat.x` = −1, see terrainMaterial.ts).
// Look only: the border the physics knows stays where it is, and nothing reaches further onto the road than `REACH_IN`.
import * as THREE from 'three/webgpu';
import type { CanyonPlan } from './canyon';
import { valueNoise, type RimStone } from './landRim';
import { wander } from './roadBank';
import type { TrackData } from './trackBuilder';

/** metres over the edge of the road at most · tallest wedge at the rock · points across */
export const REACH_IN = 4.2, TALLEST = 4.4;
/** where a gorge opens for something that stands there: more sand would bury it */
const BAY_TALLEST = 1.1;
const P = 9;
/** feet further out than this have a slope of rubble of their own (`canyonWalls`) */
const NEAR = 11;

const h1 = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export interface DriftInput { td: TrackData; plan: CanyonPlan; /** height of the drawn land */ land: (x: number, z: number) => number; /** metres to the nearest road edge */ edgeDist: (x: number, z: number) => number; geometry: number }

/** `stones` = blocks that came down and are half buried, at the rock itself where no pod can come */
export function wallDrifts({ td, plan, land, edgeDist, geometry }: DriftInput): { parts: THREE.BufferGeometry[]; stones: RimStone[] } {
  const parts: THREE.BufferGeometry[] = [], stones: RimStone[] = [], step = geometry >= 3 ? 1 : 2;
  for (const path of td.paths) for (const side of [-1, 1] as const) {
    const S = path.samples, n = S.length, F = plan.foot[path.id][side > 0 ? 1 : 0], seed = plan.style.seed * 7 + path.id * 53 + (side > 0 ? 19 : 5), R = Math.floor((n - 1) / step) + 1;
    const foot = new Float32Array(R).fill(-1);
    for (let r = 0; r < R; r++) {
      const q = S[r * step], wall = side > 0 ? q.wallR : q.wallL, rock = side > 0 ? q.hR > 0 && !q.rockR : q.hL > 0 && !q.rockL, f = F[r * step];
      if (q.bridge || q.gap || q.roof || q.lake || q.zeroG || q.underpass || q.ramp > 0 || (side > 0 ? q.openR : q.openL) || (!rock && f > NEAR)) continue;
      const b = rock ? Math.max(wall, q.hw) + (plan.bays[path.id]?.[r * step] ? Math.max(0.4, f) : 0.4) : Math.max(q.hw + f, wall + 1); if (edgeDist(q.x + q.rx * side * (b + 1), q.z + q.rz * side * (b + 1)) < 0.6) continue; // (the wall of a fork)
      foot[r] = b;
    }
    let run: number[] = []; const runs: number[][] = []; for (let r = 0; r < R; r++) { if (foot[r] > 0) run.push(r); else if (run.length) { runs.push(run); run = []; } } if (run.length) runs.push(run);
    for (const l of runs) {
      if (l.length * step < 7) continue; const L = l.length, pos = new Float32Array(L * P * 3), uv = new Float32Array(L * P * 2), tone = new Float32Array(L * P * 3).fill(1), splat = new Float32Array(L * P * 4), idx: number[] = [];
      for (let r = 0; r < L; r++) {
        const q = S[l[r] * step], arc = l[r] * step * 2, b = foot[l[r]], end = ss(0, 7 / step, Math.min(r, L - 1 - r)), free = b - q.hw;
        // big fans, small heaps, and stretches where the wind has swept the rock clean
        const big = ss(0.42, 0.78, wander(arc / 46, seed)), small = wander(arc / 12.5, seed + 3), k = Math.max(0, big * (0.5 + 0.7 * small) + 0.42 * small - 0.07) * end, H = Math.min(TALLEST - (plan.bays[path.id] ? (TALLEST - BAY_TALLEST) * ss(1.5, 7, free) : 0), 0.2 + 4.3 * k), W = Math.min(1.1 + H * (1.6 + 1.5 * wander(arc / 21, seed + 6)), free + REACH_IN);
        // (in groups, most of them small: a wall sheds where it is broken)
        if (r % Math.max(1, Math.round(3 / step)) === 0 && wander(arc / 33, seed + 9) > 0.52) for (let c = 0; c < 2; c++) { const a = h1(arc * 0.71 + c * 5.3 + seed); if (a < 0.4) continue; const size = 0.35 + 1.25 * h1(arc * 1.3 + c * 3.1) ** 2.4, u = b + 0.25 - Math.min(free + 0.2, size * 0.7 * a), x = q.x + q.rx * side * u + q.tx * (a - 0.5) * 5, z = q.z + q.rz * side * u + q.tz * (a - 0.5) * 5; stones.push({ x, y: q.y + q.ramp - side * Math.min(u, q.hw) * q.bank + H * 0.45 * a, z, r: size, ox: q.rx * side, oz: q.rz * side }); }
        for (let j = 0; j < P; j++) {
          const t = j / (P - 1), u = b + 0.9 - (W + 0.9) * t, x = q.x + q.rx * side * u, z = q.z + q.rz * side * u, e = r * P + j;
          // the floor under it: the road as far as it goes, then the land
          const road = q.y + q.ramp - side * Math.min(u, q.hw) * q.bank, out = ss(q.hw + 0.4, q.hw + 3, u), base = out > 0 ? road + (Math.min(land(x, z), road + 1.5) - road) * out : road;
          // concave like loose sand: steep at the rock, flat where it runs out, the last point lies under the floor
          const fall = Math.pow(1 - t, 1.75), rough = (valueNoise(arc / 2.6, u / 1.3 + seed) - 0.5) * 0.3 * Math.sin(Math.PI * Math.min(1, t * 1.05)) * Math.min(1, H);
          pos[e * 3] = x; pos[e * 3 + 1] = base + H * 1.12 * fall + rough - 0.16 * ss(0.62, 1, t) - (1 - end) * 0.3; pos[e * 3 + 2] = z; uv[e * 2] = x / 30; uv[e * 2 + 1] = z / 30;
          const v = 0.94 + 0.1 * valueNoise(arc / 7, j * 0.7 + seed); tone[e * 3] = v; tone[e * 3 + 1] = v; tone[e * 3 + 2] = v; splat[e * 4] = -1;
          if (r && j) { const a = e - P - 1, c = e - P, d = e - 1; if (side > 0) idx.push(a, d, c, c, d, e); else idx.push(a, c, d, c, e, d); }
        }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(tone, 3)); g.setAttribute('aSplat', new THREE.BufferAttribute(splat, 4)); g.setIndex(idx); g.computeVertexNormals();
      // (whichever way the profile was wound: sand faces the sky)
      const nor = g.getAttribute('normal').array as Float32Array; let up = 0; for (let i = 1; i < nor.length; i += 3) up += nor[i]; if (up < 0) { const ix = g.getIndex()!.array as Uint16Array; for (let i = 0; i < ix.length; i += 3) { const s = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = s; } g.computeVertexNormals(); }
      g.computeBoundingSphere(); parts.push(g);
    }
  }
  return { parts, stones };
}
