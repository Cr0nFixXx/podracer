// Where the bearings of the flaps stand on the bare engine (plan step 3ZZJ, issue 53: with the bodywork off every flap hung in the air, 6 to 60 cm above the
// machinery). For both banks, because the flaps are mirrored and the engine is not. Writes src/game/podHinges.json, podFlaps.ts builds the bearings from it.
//   npx esbuild tools/ci/podsHinges.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/hinges.mjs --log-level=error && HINGES=write node tools/ci/out/hinges.mjs
// The posts below loose parts go to src/game/podPosts.json the same way, one racer per process: HINGES=write POD=<id> node tools/ci/out/hinges.mjs
// Run it again after an engine or a hinge changed: the test `Lagerböcke:` says so.
import * as THREE from 'three';
import fs from 'node:fs';
import { PILOTS, PODS } from '../../src/game/data';
import { assembleHero } from '../../src/game/podAssembly';
import { looseParts } from './podsLoose';
import { podLayout } from '../../src/game/podLayouts';
import { engineGeo } from '../../src/game/podParts';
import { cellOf, flapHinge } from '../../src/game/podCells';
import { isSheet } from '../../src/game/podShell';
import POSTS from '../../src/game/podPosts.json';

const { PI, atan2, ceil, cos, floor, hypot, max, min, round, sin } = Math, A = 360, DZ = 0.0125, Z0 = -6, NZ = 960;
/** the engine without the posts this script finds: nothing stands on them, and with them no part would be loose any more */
function postless<T>(id: string, f: () => T): T { const P = POSTS as Record<string, number[][]>, was = P[id]; delete P[id]; try { return f(); } finally { if (was) P[id] = was; } }
/** outermost radius of the engine without its sheets, one degree by 12.5 mm */
function surface(id: string) {
  const g = postless(id, () => engineGeo({ ...podLayout(PODS.find(q => q.id === id)!).engines[0].spec, trim: '01110' }, 41 /* (a count of its own: the store of engines must not hand it to anybody else) */)), R = new Float32Array(A * NZ), v = [0, 1, 2].map(() => new THREE.Vector3()), e = new THREE.Vector3(), f = new THREE.Vector3();
  const walk = (q: THREE.BufferGeometry) => { const P = q.attributes.position, I = q.index!; for (let i = 0; i < I.count; i += 3) {
    for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(P, I.getX(i + k)); e.subVectors(v[1], v[0]); f.subVectors(v[2], v[0]); const n = max(1, min(160, ceil(max(e.length(), f.length(), v[1].distanceTo(v[2])) / 0.009)));
    for (let a = 0; a <= n; a++) for (let b = 0; b <= n - a; b++) { const x = v[0].x + (e.x * a + f.x * b) / n, y = v[0].y + (e.y * a + f.y * b) / n, z = v[0].z + (e.z * a + f.z * b) / n, j = floor((z - Z0) / DZ); if (j < 0 || j >= NZ) continue; const c = (((round(atan2(x, y) * 180 / PI) % A) + A) % A) * NZ + j, r = hypot(x, y); if (r > R[c]) R[c] = r; } } };
  for (const [, q] of g.parts) walk(q); for (const b of g.breakParts) if (!isSheet(b.id)) for (const [, q] of b.parts) walk(q);
  return (deg: number, z: number) => R[(((round(deg) % A) + A) % A) * NZ + floor((z - Z0) / DZ)] ?? 0;
}
/** One bearing: place across the hinge, then the feet, everything in millimetres in the frame of the engine. */
export type Bearing = number[];
/** per flap (null = it needs none): the bearings as drawn and for the mirrored bank */
export function hingeMounts(id: string): (null | [Bearing[], Bearing[]])[] {
  const C = cellOf(id)!, r = surface(id);
  return C.flaps.map(k => {
    if (k.drive === 'ruder' || k.x) return null;
    const h = flapHinge(C.skin, k) as { r: number; z: number }, H = k.hinge ? new THREE.Vector3(...k.hinge) : new THREE.Vector3(sin(k.at) * h.r, cos(k.at) * h.r, h.z), w = 2 * k.half * max(0.3, hypot(H.x, H.y));
    const bank = (m: 1 | -1): Bearing[] => {
      const phi = k.at * m, out: Bearing[] = [], xs = w > 0.85 ? [-0.38, 0, 0.38] : [-0.30, 0.30];
      for (const q of xs) {
        const x = q * w, ex = H.x * m + x * cos(phi) + sin(phi) * -0.016, ey = H.y - x * sin(phi) + cos(phi) * -0.016, deg = atan2(ex, ey) * 180 / PI, re = hypot(ex, ey);
        // a foot wants a level place close below: no cable, no pipe, no gap. In front of the hinge and behind it
        const foot = (z0: number, z1: number) => { let best = Infinity, at: number[] | undefined;
          for (let z = z0; z <= z1 + 1e-6; z += DZ) for (let d = -12; d <= 12; d++) { const a = deg + d, c = r(a, z); if (c < re * 0.2 || c > re - 0.012) continue; let lo = c, hi = c; for (const da of [-2, 0, 2]) for (const dz of [-2, 0, 2]) { const s = r(a + da, z + dz * DZ); lo = min(lo, s); hi = max(hi, s); } if (hi - lo > 0.05) continue;
            const X = sin(a * PI / 180) * c, Y = cos(a * PI / 180) * c, cost = hypot(X - ex, Y - ey, z - H.z) + (hi - lo) * 2.5; if (cost < best) { best = cost; at = [X, Y, z]; } }
          return at; };
        const s = -k.dir, span = (a: number, b: number) => (s > 0 ? foot(H.z + a, H.z + b) : foot(H.z - b, H.z - a)), feet = [span(0.05, 0.15), span(-0.15, -0.05)].filter(f => f) as number[][];
        if (feet.length) out.push([round(x * 1000), ...feet.flatMap(f => f.map(n => round(n * 1000)))]);
      }
      return out;
    };
    const both: [Bearing[], Bearing[]] = [bank(1), bank(-1)]; return both[0].length ? both : null;
  });
}
/** Posts below what sat on a sheet: tow lug, binder, service boxes, probes and fins hung 3 to 13 cm in the air once it was off. Where they start and end, mm, frame of the engine. */
export function postsOf(id: string): number[][] {
  const def = PODS.find(p => p.id === id)!, b = assembleHero(def, 14, PILOTS.find(p => p.id === def.pilotId)!.head).banks[0], axes = b.engines.map(e => b.pivot.clone().add(e.off)), mine = (v: THREE.Vector3) => axes.every(a => hypot(v.x - a.x, v.y - a.y) >= hypot(v.x - axes[0].x, v.y - axes[0].y) - 1e-6);
  return postless(id, () => looseParts(def, 28, 0.12, 'engine', '01110', true)).filter(l => l.gap >= 0.024 && !/fan|nozzle/.test(l.keys) && mine(l.at) && hypot(l.at.x - axes[0].x, l.at.y - axes[0].y) > 0.3).flatMap(l => l.holds.filter(([f, t]) => f.distanceTo(t) < 0.20).map(([f, t]) => [...f.clone().sub(axes[0]).toArray(), ...t.clone().sub(axes[0]).toArray()].map(n => round(n * 1000))));
}
if (process.env.HINGES) {
  const { loadCasts } = await import('../../src/game/forge/castData'); await loadCasts(); const all: Record<string, ReturnType<typeof hingeMounts>> = {}, posts: Record<string, number[][]> = {}, only = (process.env.POD ?? '').split(',').filter(Boolean);
  if (only.length) for (const id of only) { const l = postsOf(id); console.log(`${id}: ${l.length} posts, longest ${max(0, ...l.map(p => hypot(p[3] - p[0], p[4] - p[1], p[5] - p[2]))).toFixed(0)} mm`); if (l.length) posts[id] = l; }
  if (only.length) { const F = 'src/game/podPosts.json', old = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : {}; for (const id of only) delete old[id]; if (process.env.HINGES === 'write') fs.writeFileSync(F, `{\n${Object.entries({ ...old, ...posts }).map(([id, l]) => `"${id}": ${JSON.stringify(l)}`).join(',\n')}\n}\n`); process.exit(0); }
  for (const { id } of PODS) { const C = cellOf(id); if (!C) continue; const l = hingeMounts(id); if (l.some(f => f)) all[id] = l; const feet = l.flatMap(f => (f ? f[0] : [])); console.log(`${id.padEnd(9)} ${l.filter(f => f).length} of ${C.flaps.filter(k => k.drive !== 'ruder').length} flaps, ${feet.length} bearings, ${feet.filter(b => b.length < 7).length} on one foot`); }
  if (process.env.HINGES === 'write') fs.writeFileSync('src/game/podHinges.json', `{\n${Object.entries(all).map(([id, l]) => `"${id}": ${JSON.stringify(l)}`).join(',\n')}\n}\n`);
}
