// Shared animated exhausts, hinged brakes and attachment points in engine space.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PartBuilder, M4, cyl, flameGeo, lathe, prof, radial, torus } from './podKit';
import type { SplitJet } from './podNozzleForms';
const HALF = Math.PI / 2;
/** Mouth of a nozzle: how far its lip lies behind the root of the flame, how wide it is inside, how far it slants across x and y (`aPort`), how far it travels
 *  with the flaps, its half width and the length of the flame (`aGape`). Written on every corner of the flame, so it survives the merge of a whole bank. The
 *  cones themselves are moved onto the lip as well: they stood deep inside and came out of the middle of the opening (issue 32, 2026-12-29).
 *  Teeth and claws: the gas is free where the gaps between them begin, not at their tips. */
export function markOutlet(eg: { flameOuter: THREE.BufferGeometry; flameCore: THREE.BufferGeometry; flameZ: number }, petals: THREE.BufferGeometry, slot?: [number, number]) {
  const P = petals.attributes.position, K = petals.attributes.aPetMeta, A = petals.attributes.aPet, ring = (petals.userData.rings as { x: number; y: number; r: number }[] | undefined)?.[0], x0 = ring?.x ?? 0, y0 = ring?.y ?? 0;
  eg.flameOuter.computeBoundingBox(); const root = (eg.flameOuter.attributes.aJet ?? eg.flameOuter.attributes.position) as THREE.BufferAttribute; let rn = 0.05, len = 0.1; for (let i = 0; i < root.count; i++) { rn = Math.max(rn, root.getY(i)); len = Math.max(len, -root.getZ(i)); }
  const port = [0.02, rn, 0, 0], gape = [0, slot ? slot[0] * 0.94 : rn, len], S = slot ? 20 : 48, X = new Float32Array(S), Y = new Float32Array(S), Z = new Float32Array(S).fill(1e9), W = new Float32Array(S);
  let wall = 0; if (K && petals.userData.rings) for (let i = 0; i < K.count && !wall; i++) if (Math.round(K.getY(i)) === 1) wall = 1; // (1 = lining; the horn and the cleft are one sheet without any. On an iris 1 is the short seal behind the petals)
  for (let i = 0; P && K && i < P.count; i++) { // the last point of the wall in every sector
    const x = P.getX(i) - x0, y = P.getY(i) - y0, z = P.getZ(i), s = Math.floor(((Math.atan2(y, x) / (2 * Math.PI) + 1) % 1) * S) % S;
    if ((slot || Math.round(K.getY(i)) === wall) && z < Z[s] && (!ring || Math.hypot(x, y) < ring.r * 1.1)) { Z[s] = z; X[s] = x; Y[s] = y; const h = Math.hypot(x, y) || 1; W[s] = A ? A.getZ(i) * (A.getX(i) * x + A.getY(i) * y) / h : 0; }
  }
  let on = [...Array(S).keys()].filter(s => Z[s] < 1e8); const sum = (f: (s: number) => number) => on.reduce((a, s) => a + f(s), 0);
  if (on.length > 7) {
    let z = 0, kx = 0, ky = 0; for (let turn = 0; turn < 3; turn++) { // the plane of the lip; a sector whose last point lies far inside belongs to another wall
      z = sum(s => Z[s]) / on.length; const k = (Q: Float32Array) => { const q = sum(s => Q[s] * (Z[s] - z)) / Math.max(1e-6, sum(s => Q[s] * Q[s])); return slot || Math.abs(q) < 0.06 ? 0 : q; }; kx = k(X); ky = k(Y);
      const deep = 0.35 * sum(s => Math.hypot(X[s], Y[s])) / on.length, next = on.filter(s => Z[s] - z - kx * X[s] - ky * Y[s] < deep); if (next.length === on.length || next.length < 8) break; on = next;
    }
    const over = on.map(s => Z[s] - z - kx * X[s] - ky * Y[s]).sort((a, b) => a - b), tall = on.filter(s => slot && Math.abs(X[s]) < slot[0] * 0.6), mean = (l: number[], f: (s: number) => number) => l.reduce((a, s) => a + f(s), 0) / Math.max(1, l.length);
    const r = slot ? (tall.length ? mean(tall, s => Math.abs(Y[s])) : slot[1]) : sum(s => Math.hypot(X[s], Y[s])) / on.length, free = Math.min(r * 0.6, Math.max(0, over[Math.floor(over.length * 0.75)])), back = eg.flameZ - z - free;
    if (back > 0.05) { port[0] = back; port[1] = Math.max(r * 0.985, slot ? 0.05 : rn * 0.5); port[2] = kx; port[3] = ky; gape[0] = slot ? mean(tall, s => W[s]) : sum(s => W[s]) / on.length; gape[1] = slot ? slot[0] * 0.94 : port[1]; gape[2] = Math.min(len, Math.max(1.2, port[1] * (petals.userData.jets ? 11 : 16))); }
  }
  for (const [g, thin] of [[eg.flameOuter, 1], [eg.flameCore, 0.5]] as const) {
    const V = g.attributes.position as THREE.BufferAttribute, J = g.attributes.aJet as THREE.BufferAttribute | undefined, F = J ?? V, n = V.count; let wx = 0.01, wy = 0.01, l = 0.01; for (let i = 0; i < n; i++) { wx = Math.max(wx, Math.abs(F.getX(i))); wy = Math.max(wy, Math.abs(F.getY(i))); l = Math.max(l, -F.getZ(i)); }
    for (let i = 0; i < n; i++) {
      const x = F.getX(i), y = F.getY(i), z = F.getZ(i), t = -z / l, qx = x / wx * gape[1] * thin, qy = y / wy * port[1] * thin, qz = (port[2] * qx + port[3] * qy) * (1 - t) ** 2 - port[0] + z;
      const dx = V.getX(i) - x, dy = V.getY(i) - y, dz = V.getZ(i) - z; V.setXYZ(i, dx + qx, dy + qy, dz + qz); if (J) J.setXYZ(i, qx, qy, qz);
    }
    V.needsUpdate = true; if (J) J.needsUpdate = true; g.computeBoundingBox(); g.boundingSphere = null;
    g.setAttribute('aPort', new THREE.BufferAttribute(new Float32Array(n * 4).map((_, i) => port[i % 4]), 4)); g.setAttribute('aGape', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => gape[i % 3]), 3));
  }
}
/** An engine with several exhausts burns behind each of them: a ring of small cones instead of the one in the middle. `aJet` keeps every corner in the frame of
 *  its own exhaust, so the jets of a Gegner fall apart by themselves (`jetRuns`), `userData.jets` tells the ray march of the player's pod where they stand. */
export function splitFlame(eg: { flameOuter: THREE.BufferGeometry; flameCore: THREE.BufferGeometry }, J: SplitJet, L: number, seg: number) {
  const cones = (r: number, len: number, n: number) => {
    const g = mergeGeometries(Array.from({ length: J.n }, (_, i) => { const a = HALF + i / J.n * 2 * Math.PI, c = flameGeo(r, len, n); c.setAttribute('aJet', c.attributes.position.clone()); return c.translate(Math.cos(a) * J.at, Math.sin(a) * J.at, 0); }), false)!;
    g.userData.jets = J; return g;
  };
  eg.flameOuter.dispose(); eg.flameCore.dispose(); eg.flameOuter = cones(J.r, L * 0.66, Math.max(8, Math.round(seg * 0.34))); eg.flameCore = cones(J.r * 0.45, L * 0.36, 8);
}
/** Round exhaust nozzle base: dark throat, glowing core, steel rim, flames (bespoke petals built in `podNozzles.ts`). */
export function roundNozzle(pb: PartBuilder, rN: number, z0: number, L: number, seg: number, hi: boolean) {
  const zi = z0 + 0.07 * L; // throat plane
  pb.add('dark', lathe(prof([[0, zi], [rN * 0.78, zi, 1], [rN * 0.81, zi - 0.01 * L], [rN * 0.89, z0, 1], [rN, z0]]), seg, 0));
  pb.add('glow', new THREE.CircleGeometry(rN * 0.68, seg).rotateY(Math.PI).translate(0, 0, zi - 0.01));
  pb.add('glow', torus(rN * 0.81, rN * 0.024, 6, seg), M4.t(0, 0, z0 + 0.035 * L));
  pb.add('steel', torus(rN * 1.01, rN * 0.04, 6, seg), M4.t(0, 0, z0 + 0.005 * L));
  if (hi) {
    pb.add('copper', torus(rN * 1.04, rN * 0.03, 6, seg), M4.t(0, 0, z0 + 0.055 * L));
    pb.add('copper', radial(() => cyl(rN * 0.02, rN * 0.03, rN * 0.1, 6).rotateX(HALF).translate(0, rN * 0.95, z0 + 0.085 * L), 12)); // injector ring
  }
  const rn = rN * 0.68;
  return {
    petals: new THREE.BufferGeometry(),
    flameOuter: flameGeo(rn, L * 0.75, Math.max(12, Math.round(seg * 0.5))), flameCore: flameGeo(rn * 0.42, L * 0.38, 12), flameZ: zi - 0.02, exhaustZ: z0 - 0.12 * L,
  };
}
