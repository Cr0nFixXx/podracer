// Exterior detail pass on the cached engine, before the hull heat coordinates are baked.
import * as THREE from 'three';
import { PartBuilder, M4, cyl, lathe, prof, rbox, torus, tube, boltRing } from './podKit';
import type { EngineGeo, EngineSpec } from './podParts';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const trim: [number, number, number] = [0, 0, 3];
const turn = Math.PI * 2;
const polar = (a: number, r: number, z: number) => M4.trs(Math.sin(a) * r, Math.cos(a) * r, z, 0, 0, -a);

/** Access doors, split collar at the intake and an exposed service manifold. A
 * light kit on High, fasteners, slats, return lines and wiring looms on Ultra.
 * These fittings sit on the fixed structure, never on a detachable fairing. */
export function dressEngine(eg: EngineGeo, spec: EngineSpec, seg: number) {
  const pb = new PartBuilder(), ultra = seg >= 40;
  const { body, mouth, nozzle } = eg.hard;
  const { style, R, bands } = spec;
  const scale = Math.min(1.27, Math.max(0.54, body.r));
  const len = Math.min(2.23, (body.zB - body.zA) * 0.82);
  const center = body.zA + (body.zB - body.zA) * 0.48;
  const flat = body.slot;
  const heavy = style === 'heavy' || style === 'forge' || style === 'split';
  const angle = heavy ? 0.56 : style === 'needle' || style === 'long' ? 0.98 : 0.67;
  for (const sd of [-1, 1]) {
    const base = flat ? M4.t(sd * flat[0] * 0.52, flat[1], center) : polar(sd * angle, body.r, center);
    const point = (x: number, y: number, z: number) => base.clone().multiply(M4.t(sd * x * scale, y * scale, z * len));
    const box = (w: number, h: number, l: number) => rbox(w * scale, h * scale, l * len, 0.008);
    pb.add('dark', box(0.43, 0.151, 1), point(0, 0.024, 0));
    pb.add('hull', box(0.37, 0.034, 0.82), point(0, 0.104, 0.064), trim);
    pb.add('dark', box(0.271, 0.029, 0.56), point(0.01, 0.119, 0.122));
    for (let i = 0; i < (ultra ? 8 : 4); ++i) {
      pb.add('steel', box(0.293, 0.048, 0.024).rotateX(-0.43), point(0.012, 0.142, -0.091 + i * (ultra ? 0.063 : 0.129)));
    }
    pb.add('copper', box(0.048, 0.049, 1.07), point(-0.192, 0.094, -0.01));
    pb.add('glow', box(0.191, 0.021, 0.052), point(0.021, 0.126, -0.254));
    if (!ultra) continue;
    const cap = point(0, 0.102, -0.411);
    pb.add('steel', cyl(0.098 * scale, 0.113 * scale, 0.065, 8), cap);
    pb.add('dark', cyl(0.07 * scale, 0.07 * scale, 0.074, 8), cap);
    pb.add('chrome', rbox(0.115 * scale, 0.012, 0.024), cap.clone().multiply(M4.t(0, 0.04, 0)));
    for (const z of [-0.45, -0.208, 0.213, 0.442]) {
      pb.add('chrome', cyl(0.019, 0.027, 0.029, 6), point(0.18, 0.121, z));
      pb.add('dark', box(0.107, 0.034, 0.036), point(-0.196, 0.118, z));
    }
    const pipe = (x: number, y: number, z: number) => V(sd * x * scale, y * scale, z * len);
    for (const f of [0, 0.068]) {
      pb.add(f ? 'copper' : 'steel', tube([pipe(0.184, 0.03, -0.43), pipe(0.277 + f, 0.134, -0.35), pipe(0.35 + f, 0.1, -0.22), pipe(0.35 + f, 0.114, 0.32), pipe(0.25, 0.027, 0.53)], 0.028 * scale, 14, 6), base);
    }
    // Narrow, segmented throat lamps. Flat inlets get linear diffusers instead.
    if (mouth.slot) {
      const [w, h] = mouth.slot;
      for (let i = 0; i < 7; ++i) {
        const x = w * (i - 3) * 0.283;
        pb.add('dark', rbox(w * 0.263, 0.088, 0.098), M4.t(x, sd * (h + 0.047), mouth.z - 0.022));
        pb.add('glow', rbox(w * 0.19, 0.03, 0.051), M4.t(x, sd * (h + 0.047), mouth.z + 0.01));
      }
    } else if (style !== 'split' && style !== 'rotor' && style !== 'vortex' && style !== 'forge') {
      const r = mouth.ri, z = mouth.z;
      const rim = prof([[r * 1.046, z - 0.103], [r * 1.081, z + 0.014], [r * 1.011, z + 0.026, 1], [r * 0.996, z - 0.053]]);
      pb.add('dark', lathe(rim, 20, 0, sd * 1.57 - 1.54, 3.08));
      for (let j = 0; j < 5; j++) {
        const a = sd * 1.57 - 1.49 + j * 0.61;
        pb.add(j === 2 ? 'copper' : 'hull', lathe(prof([[r * 1.085, z - 0.036], [r * 1.073, z + 0.03], [r * 1.039, z + 0.034]]), 5, 3, a, 0.548));
        pb.add('glow', lathe(prof([[r * 1.036, z + 0.032], [r * 1.009, z + 0.032]]), 4, 0, a + 0.079, 0.34));
      }
    }
  }
  if (ultra) {
    const { pylon: p } = eg;
    for (const sd of [-1, 1]) {
      const pin = M4.trs(sd * 0.093, p.y - 0.176, p.z, 0, Math.PI / 2, 0);
      pb.add('dark', cyl(0.086, 0.086, 0.07, 10).rotateX(Math.PI / 2), pin);
      pb.add('copper', torus(0.059, 0.012, 6, 12), pin.clone().multiply(M4.t(0, 0, sd * 0.035)));
      pb.add('chrome', tube([V(sd * 0.108, p.y - 0.19, p.z), V(sd * 0.226, p.y - 0.28, p.z + 0.176), V(sd * 0.26, p.y - 0.52, p.z + 0.23)], 0.021, 7, 6));
    }
    if (!nozzle.slot) {
      const n = 4 + bands, z = nozzle.z + 0.16;
      for (let i = 0; i < n; ++i) {
        const a = i * turn / n + 0.22, r = nozzle.r1;
        pb.add('dark', rbox(0.133 * R, 0.087 * R, 0.232, 0.016), polar(a, r, z));
        pb.add('copper', rbox(0.056 * R, 0.053 * R, 0.181, 0.005), polar(a, r + 0.049 * R, z));
      }
      pb.add('chrome', boltRing(nozzle.r0 * 1.03, 12, 0.018, nozzle.z + 0.027, true));
    }
  }
  // Merge into the same buckets once per engine specification, not per frame or per player.
  for (const [mat, geometry] of eg.parts) pb.add(mat, geometry);
  eg.parts = pb.build();
}