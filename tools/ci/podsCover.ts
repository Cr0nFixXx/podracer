// How much of an engine is closed, and does anything come through its sheets? For racers with forged bodywork (plan step 3ZZI). Runs in Node, 2 GB are enough:
//   npx esbuild tools/ci/podsCover.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/cover.mjs --log-level=error && POD=helix MAP=1 node tools/ci/out/cover.mjs
// Env: POD=<id>,<id> only those · TRIM=04440 variant to look at (podTrim.ts, default: full cover) · MAP=1 prints the engine unrolled, one sign per 7.5° and 10 cm:
//      # sheet · V extra sheet · (blank) flap · 0…z = machinery, f = as high as the skin, 2 cm per letter · - deeper than 30 cm · . nothing
import * as THREE from 'three';
import { PODS } from '../../src/game/data';
import { podLayout } from '../../src/game/podLayouts';
import { engineGeo } from '../../src/game/podParts';
import { cellOf } from '../../src/game/podCells';
import { FRAMES } from '../../src/game/podCells3';
import { isSheet, readSheet } from '../../src/game/podShell';
import { loadCasts } from '../../src/game/forge/castData';

await loadCasts();
const v = [0, 1, 2].map(() => new THREE.Vector3()), p = new THREE.Vector3(), { PI, atan2, ceil, floor, hypot, max, min, round } = Math;
/** points spread over the faces, `dens` of them per m² */
function walk(q: THREE.BufferGeometry, dens: number, f: (p: THREE.Vector3) => void) {
  const P = q.attributes.position, I = q.index!;
  for (let i = 0; i < I.count; i += 3) {
    for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(P, I.getX(i + k));
    const n = max(2, min(3000, ceil(v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).length() / 2 * dens)));
    for (let k = 0; k < n; k++) { let a = (k * 0.754877) % 1, b = (k * 0.56984) % 1; if (a + b > 1) { a = 1 - a; b = 1 - b; } f(p.copy(v[0]).multiplyScalar(1 - a - b).addScaledVector(v[1], a).addScaledVector(v[2], b)); }
  }
}
const grid = (A: number, DZ: number) => ({ key: (a: number, z: number) => floor((((a / (2 * PI) + 0.5) % 1) + 1) % 1 * A) * 1000 + floor(z / DZ) + 500, angle: (c: number) => ((floor(c / 1000) + 0.5) / A - 0.5) * 2 * PI, z: (c: number) => ((c % 1000) - 499.5) * DZ });

const only = (process.env.POD ?? '').split(',').filter(Boolean), trim = process.env.TRIM ?? '04440';
for (const id of only.length ? only : Object.keys(FRAMES)) {
  const spec = podLayout(PODS.find(q => q.id === id)!).engines[0].spec, C = cellOf(id)!, on = engineGeo({ ...spec, trim }, 40), off = engineGeo({ ...spec, trim: '01110' }, 40);
  const machine = (f: (p: THREE.Vector3) => void, dens: number) => { for (const [, q] of off.parts) walk(q, dens, f); for (const b of off.breakParts) if (!isSheet(b.id)) for (const [, q] of b.parts) walk(q, dens, f); };
  // ---- how much is closed
  const G = grid(48, 0.1), kind = new Map<number, string>(), depth = new Map<number, number>(); let lo = Infinity, hi = -Infinity;
  for (const b of on.breakParts) if (isSheet(b.id)) { const sign = b.id.includes('_voll') ? 'V' : '#'; for (const [, q] of b.parts) walk(q, 2500, p => { const a = atan2(p.x, p.y); if (hypot(p.x, p.y) < 0.86 * C.skin.r(a, p.z)) return; const c = G.key(a, p.z); kind.set(c, sign); lo = min(lo, c % 1000); hi = max(hi, c % 1000); }); }
  for (const f of C.flaps) if (f.drive !== 'ruder') { const [z0, z1] = [f.z0, f.z1].map(z => (typeof z === 'number' ? z : z(f.at))); for (let z = z0; z < z1; z += 0.05) for (let a = f.at - f.half; a <= f.at + f.half; a += 0.05) { const c = G.key(a, z); if (!kind.has(c)) kind.set(c, ' '); } }
  const all = [...kind].filter(([c]) => c % 1000 >= lo && c % 1000 <= hi), n = 48 * (hi - lo + 1);
  console.log(`${id.padEnd(8)} sheets ${round(all.filter(([, s]) => s !== ' ').length / n * 100)} %, with flaps ${round(all.length / n * 100)} %`);
  if (process.env.MAP) {
    machine(p => { const c = G.key(atan2(p.x, p.y), p.z), r = hypot(p.x, p.y); if (r > (depth.get(c) ?? 0)) depth.set(c, r); }, 1500);
    console.log('   z   -180° left … 0° top … 180°'); for (let z = hi; z >= lo; z--) console.log(`${((z - 500) * 0.1).toFixed(1).padStart(5)} ${Array.from({ length: 48 }, (_, a) => { const c = a * 1000 + z, r = depth.get(c); if (kind.has(c)) return kind.get(c); if (!r) return '.'; const d = round((r - C.skin.r(G.angle(c), G.z(c)) + 0.30) / 0.02); return d < 0 ? '-' : d > 35 ? '+' : d.toString(36); }).join('')}`);
  }
  // ---- what comes through the extra sheets
  const F = grid(144, 0.04), bare = new Map<number, number>(); machine(p => { const c = F.key(atan2(p.x, p.y), p.z), r = hypot(p.x, p.y); if (r > (bare.get(c) ?? 0)) bare.set(c, r); }, 6000);
  for (const b of on.breakParts) if (isSheet(b.id) && b.id.includes('_voll')) {
    const top = new Map<number, number>(); for (const [k, q] of b.parts) if (k.startsWith('hull')) walk(q, 6000, p => { const c = F.key(atan2(p.x, p.y), p.z), r = hypot(p.x, p.y); if (r > (top.get(c) ?? 0)) top.set(c, r); });
    const through = [...top].map(([c, r]) => [c, (bare.get(c) ?? 0) - r]).filter(([, d]) => d > 0.008).sort((a, b) => b[1] - a[1]); if (through.length) console.log(`         ${readSheet(b.id).name}: ${(through[0][1] * 100).toFixed(1)} cm come through at ${(F.angle(through[0][0]) * 180 / PI).toFixed(0)}°, z ${F.z(through[0][0]).toFixed(2)}, in ${through.length} of ${top.size} cells`);
  }
}
