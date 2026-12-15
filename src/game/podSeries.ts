// The three independent engine families share only the actuators and stops used by the race.
import * as THREE from 'three';
import { PartBuilder, M4, blade, boltRing, cyl, extrude, lathe, loft, prof, radial, rbox, sphere, torus, tube, type MatKey } from './podKit';
import type { EngineExtent, EngineGeo, EngineSpec } from './podParts';
import { cablePylon, couplers, roundNozzle, sideFlap } from './podEngineKit';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const HALF = Math.PI * 0.5, TAU = Math.PI * 2;
const SEC: [number, number, number] = [0, 0, 3];
const sides = [-1, 1];
const fin = (points: [number, number][], t: number) => extrude(points, t, 0.012).rotateY(-HALF);
const around = (r: number, a: number, z: number) => M4.trs(r * Math.sin(a), r * Math.cos(a), z, 0, 0, -a);
const band = (z: number, r: number, w: number, seg: number) => lathe(prof([
  [r * 0.92, z - w / 2], [r, z - w / 2, 1], [r, z + w / 2, 1], [r * 0.92, z + w / 2],
]), seg, 0);

// CODEX-01. Port of the viewer's four removable cowls. The orange and ivory areas,
// including the slanted 01, follow the curved sheet and can be repainted separately.
function codexCowl(pb: PartBuilder, seg: number, front: number) {
  const hi = seg >= 24;
  const z = (u: number) => front - 0.19 - 1.87 * u;
  const radius = (u: number) => 1.236 + 0.043 * Math.sin(Math.PI * u) - 0.025 * u;
  // Create a band between two functions of the angle. v goes from top to bottom.
  function patch(side: number, start: number, arc: number, v0: number, v1: number,
    edges: (v: number) => [number, number], lift: number, cols: number, rows: number) {
    const g = new THREE.BufferGeometry(), pos: number[] = [], tex: number[] = [], idx: number[] = [];
    for (let j = 0; j <= rows; j++) {
      const v = v0 + (v1 - v0) * (j / rows), a = start + arc * v, [from, to] = edges(v);
      for (let i = 0; i <= cols; i++) {
        const u = from + (to - from) * i / cols, r = radius(u) + lift;
        pos.push(r * Math.sin(a), r * Math.cos(a), z(u));
        tex.push(u * 0.81, a * 0.51);
        const p = j * (cols + 1) + i, b = p + cols + 1;
        if (j < rows && i < cols) idx.push(p, b, p + 1, p + 1, b, b + 1);
      }
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); g.setIndex(idx); g.computeVertexNormals();
    pb.add('hull', g, side < 0 ? M4.mirrorX() : undefined, lift ? SEC : undefined);
  }
  for (const s of sides) {
    const t = 0.605, arc = 1.596;
    patch(s, t, arc, 0, 1, () => [0, 1], 0, hi ? 8 : 4, hi ? 20 : 10);
    for (const [edge, w] of [[0.287, 0.197], [0.535, 0.034]]) {
      patch(s, t, arc, 0, 1, v => { const x = edge - v * 0.256; return [x, x + w]; }, 0.007, 2, hi ? 20 : 10);
    }
    // Flush stencil in the side panel, not a separate number plate.
    const stroke = (u0: number, u1: number, v0: number, v1: number) => patch(s, t, arc, v0, v1, v => {
      const x = 0.589 + (0.5 - v) * 0.098;
      return s > 0 ? [x + u0, x + u1] : [x + 0.348 - u1, x + 0.348 - u0];
    }, 0.008, 1, hi ? 10 : 5);
    stroke(0, 0.064, 0.31, 0.66); stroke(0.165, 0.229, 0.31, 0.66);
    stroke(0.064, 0.165, 0.31, 0.368); stroke(0.064, 0.165, 0.602, 0.66);
    stroke(0.289, 0.352, 0.31, 0.66); stroke(0.254, 0.289, 0.31, 0.371);
    const top = s > 0 ? -0.58 : 2.226;
    patch(1, top, s > 0 ? 1.16 : 1.83, 0, 1, () => [0, 1], 0, hi ? 8 : 4, hi ? 18 : 9);
    patch(1, top, s > 0 ? 1.16 : 1.83, 0, 1, () => [0.188, 0.392], 0.006, 2, hi ? 18 : 9);
    if (hi) {
      const mount = around(1.239, 0.544 * s, z(0.7));
      pb.add('dark', rbox(0.21, 0.105, 0.894), mount);
      for (let j = 0; j < 7; j++) pb.add('steel', rbox(0.173, 0.058, 0.058).rotateX(-0.41), mount.clone().multiply(M4.t(0, 0.063, -0.32 + j * 0.108)));
      for (const a of [0.596, 2.21]) for (const u of [0.085, 0.93]) {
        pb.add('steel', rbox(0.124, 0.06, 0.204), around(radius(u), s * a, z(u)));
        pb.add('chrome', cyl(0.029, 0.029, 0.041, 6), around(radius(u) + 0.037, s * a, z(u)));
      }
    }
  }
}

function compressor({ R, L, blades }: EngineSpec, seg: number): EngineGeo {
  const pb = new PartBuilder(), hi = seg >= 24, ultra = seg >= 40;
  const nose = L / 2, z = (x: number) => nose - x * L / 5.66;
  // Original axis (metres from intake towards the exhaust) converted to the game's +Z nose.
  function turn(key: MatKey, pts: [number, number][], mode = 0) {
    pb.add(key, lathe(pts.map(([x, r]) => ({ z: z(x), r })).reverse(), seg, mode));
  }
  turn('dark', [[0.49, 0], [0.49, 1.12], [0.17, 1.2], [1.81, 1.16], [2.02, 0.87], [2.6, 0.807], [2.79, 0.93], [3.48, 0.916], [3.69, 0.739], [4.8, 0.738], [5.12, 0.677], [5.66, 0.568]]);
  turn('dark', [[0.48, 0.964], [0.08, 0.964], [-0.09, 1.023], [-0.099, 1.079], [-0.04, 1.146], [0.05, 1.19], [0.19, 1.206]]);
  turn('chrome', [[0.04, 0.981], [-0.112, 1.032], [-0.115, 1.071], [-0.091, 1.114]]);
  turn('glow', [[0.136, 0.962], [0.039, 0.952], [0.018, 0.968]]);
  const spinner = lathe(prof([[0.314, z(0.387)], [0.339, z(0.2)], [0.294, z(0.074)], [0.255, z(-0.08)],
    [0.251, z(-0.147)], [0.215, z(-0.261)], [0.169, z(-0.342)], [0.056, z(-0.487)], [0, z(-0.515)]]), seg, 0);
  pb.add('glow', band(z(0.05), 0.307, 0.038, seg));
  codexCowl(pb, seg, nose);
  const fan = radial(() => blade(0.255, 0.962, 0.288, 0.031, 1.23, 0.785, hi ? 3 : 1), blades);
  turn('hull', [[2.7, 0.916], [2.8, 1.103], [3.44, 1.041], [3.68, 0.917]], 1);
  for (const [x, r, w] of [[0.13, 1.214, 0.051], [1.896, 1.184, 0.141], [2.056, 1.087, 0.046], [2.69, 1.057, 0.087], [3.69, 0.957, 0.071], [4.611, 0.877, 0.121], [5.112, 0.771, 0.095]]) {
    pb.add('steel', band(z(x), r, w, seg));
    if (ultra && w > 0.08) pb.add('chrome', boltRing(r + 0.009, 20, 0.02, z(x), true));
  }
  for (const [start, r, n] of [[2.091, 0.923, 7], [3.851, 0.797, 11]]) {
    for (let i = 0; i < (hi ? n : 3); i++) pb.add(i % 4 ? 'steel' : 'copper', band(z(start + i * 0.064), r, 0.027, seg));
  }
  for (let i = 0; i < 12; i++) {
    const a = TAU * i / 12;
    pb.add('dark', cyl(0.093, 0.081, 0.76, 7).rotateX(HALF), around(0.999, a, z(2.36)));
    pb.add('copper', cyl(0.094, 0.094, 0.101, 7).rotateX(HALF), around(0.999, a, z(2.23)));
    pb.add('chrome', cyl(0.026, 0.021, 1.099, 6).rotateX(HALF), around(0.815, a, z(4.17)));
    if (hi) {
      pb.add('steel', rbox(0.124, 0.098, 0.142), around(1.063, a, z(2.05)));
      pb.add('steel', cyl(0.095, 0.102, 0.152, 8).rotateX(HALF), around(0.998, a, z(2.55)));
      pb.add('copper', rbox(0.096, 0.163, 0.224), around(0.821, a, z(3.838)));
      pb.add('dark', rbox(0.057, 0.087, 0.063), around(0.977, a, z(0.041)));
      if (i % 2) pb.add('dark', rbox(0.13, 0.149, 0.877), around(1.025, a, z(3.129)));
    }
  }
  for (const s of sides) {
    const mount = around(0, 2.21 * s, 0);
    pb.brk(s < 0 ? 'runner-' : 'runner+', () => {
      pb.add('steel', fin([[z(-0.32), 1.249], [z(0.12), 1.15], [z(1.866), 1.156], [z(2.15), 1.383], [z(0.26), 1.416]], 0.234), mount);
      pb.add('hull', fin([[z(-0.11), 1.356], [z(1.845), 1.403], [z(1.389), 1.536], [z(0.386), 1.466]], 0.15), mount);
      pb.add('hull', rbox(0.24, 0.036, 1.473), around(1.4, 2.21 * s, z(0.939)), SEC);
    });
    const stabilizer = around(0, s * 0.45, 0);
    pb.add('dark', fin([[z(3.28), 0.966], [z(5.38), 0.62], [z(5.165), 1.273]], 0.135), stabilizer);
    pb.add('hull', fin([[z(3.291), 1.016], [z(5.31), 1.114], [z(5.61), 1.39], [z(4.86), 1.357]], 0.176), stabilizer);
    pb.add('hull', fin([[z(4.53), 1.074], [z(4.74), 1.091], [z(4.95), 1.369], [z(4.736), 1.327]], 0.183), stabilizer, SEC);
    if (hi) for (const dy of [-0.167, 0.167]) {
      pb.add('rubber', tube([V(1.107*s, dy, z(1.765)), V(1.259*s, dy, z(2.213)), V(1.168*s, dy, z(2.87)), V(1.012*s, dy, z(3.12))], 0.057, 12, 6));
      pb.add(dy < 0 ? 'copper' : 'chrome', tube([V(s, dy, z(2.96)), V(1.18*s, dy, z(3.22)), V(1.03*s, dy, z(4.246)), V(0.733*s, dy, z(4.47))], 0.041, 12, 6));
    }
    pb.add('steel', rbox(0.144, 0.461, 0.255), M4.t(s*1.207, 0, z(2.54)));
    const foil = around(0, s * 1.867, 0);
    pb.add('steel', fin([[z(2.71), 0.89], [z(3.86), 0.837], [z(4.57), 1.51], [z(4.507), 1.591], [z(3.839), 1.591]], 0.077), foil);
    pb.add('hull', fin([[z(3.556), 1.448], [z(4.348), 1.382], [z(4.628), 1.691], [z(4.08), 1.691]], 0.093), foil);
    pb.add('dark', cyl(0.04, 0.072, 1.27, 10).rotateX(HALF), around(1.67, s*1.867, z(4.182)));
    pb.add('glow', sphere(0.046, 7, 5), around(1.67, s*1.867, z(4.765)));
  }
  const binder = V(1.421, 0.381, z(0.57));
  couplers(pb, 1.224, binder.y, binder.z, 1.48);
  const { pylon, py } = cablePylon(pb, 0.915, z(4.07));
  const flaps = sides.map(s => sideFlap(0.063, 0.337, 1.22, V(s * 1.073, -0.192, z(3.724)), -s));
  const jet = roundNozzle(pb, 0.563, -nose, L, seg, hi);
  return { parts: pb.build(), breakParts: pb.buildBreaks(), fan, spinner, fanZ: z(0.264), fanMat: 'dark', fanSpin: 0.76, openRotor: true,
    ...jet, binder, flaps, R, L, pylon, top: py, frontZ: z(-0.515), hard: {
      nozzle: { z: -nose, r0: 0.588, r1: 0.642, tipZ: -nose - L * 0.085, open: 0.798 },
      mouth: { z: nose + 0.102, r: 1.16, ri: 0.965 }, spikeZ: z(-0.515),
      body: { zA: z(3.647), zB: z(2.017), r: 1.074 }, spine: { zA: z(3.366), zB: z(2.012), y: 1.061 },
      tail: { z: z(4.746), y: 0.787 }, sideMax: 1.465, bottomMax: 1.396,
    } };
}

/** Vesper: a narrow armature in tension between two cowls. A pair of long
 * cantilevered crescent wings wraps each intake, leaving a slot of daylight. */
function scythe({ R, L, blades }: EngineSpec, seg: number): EngineGeo {
  const pb = new PartBuilder(), hi = seg >= 24, ultra = seg >= 40;
  const a = -L / 2, b = L / 2;
  pb.add('hull', lathe(prof([[0.5, a], [0.616, a + 0.39], [0.74, -2.77], [0.77, -2.16], [0.647, -1.73], [0.451, -1.45], [0.37, -1.439]]), seg));
  pb.add('dark', lathe(prof([[0.408, -1.49], [0.424, 1.4], [0.777, 1.947], [0.746, 1.959], [0, 1.96]]), seg));
  pb.add('hull', lathe(prof([[0.423, 1.25], [0.847, 1.862], [0.986, 2.464], [0.994, 2.648], [0.956, 3.187], [0.791, b], [0.709, b - 0.05]]), seg));
  pb.add('steel', lathe(prof([[0.819, b - 0.095], [0.801, b + 0.037], [0.698, b + 0.069], [0.675, b - 0.07], [0.835, 2.755], [0.767, 1.912]]), seg));
  pb.add('glow', torus(0.678, 0.022, 5, seg), M4.t(0, 0, b - 0.109));
  const spinner = lathe(prof([[0.161, 2.022], [0.184, 3.283], [0.152, 3.651], [0, 3.99]]), seg);
  const fan = radial(() => blade(0.14, 0.697, 0.22, 0.029, 1.03, 0.25, hi ? 3 : 1), blades);
  const coil = hi ? 10 : 5;
  for (let j = 0; j < coil; j++) {
    const z = -1.41 + j * (2.61 / (coil - 1));
    pb.add('glow', band(z, 0.477, 0.081, seg));
    pb.add(j % 2 ? 'copper' : 'steel', band(z + 0.088, 0.563, 0.069, seg));
  }
  for (let i = 0; i < 6; i++) {
    const t = i * TAU / 6 + 0.524;
    const root = around(0, t, 0);
    pb.add('steel', tube([V(0, 0.628, -1.94), V(0, 0.681, -1.4), V(0, 0.69, 1.11), V(0, 0.87, 2.013)], 0.062, hi ? 13 : 6, 6), root);
    if (hi) {
      pb.add('copper', cyl(0.089, 0.089, 0.382, 10).rotateX(HALF), around(0.688, t, -0.834));
      pb.add('dark', cyl(0.086, 0.088, 0.623, 10).rotateX(HALF), around(0.689, t, 0.693));
      for (const j of [-1, 1]) pb.add('chrome', cyl(0.099, 0.095, 0.066, 8).rotateX(HALF), around(0.689, t, 0.704 + j * 0.267));
    }
  }
  for (const s of sides) {
    // Asymmetric swept blades, with a brass leading edge and a recessed luminous capillary.
    const root = around(0, s * 0.64, 0);
    pb.brk(`sickle${s < 0 ? '-' : '+'}`, () => {
      pb.add('hull', fin([[-1.11, 0.69], [0.53, 1.47], [1.82, 1.86], [3.13, 1.92], [4.574, 1.32], [3.166, 1.557], [1.874, 1.431], [1.06, 0.99], [0.38, 0.624]], 0.177), root);
      pb.add('hull', fin([[1.32, 1.728], [1.818, 1.852], [3.132, 1.938], [4.572, 1.331], [3.04, 1.775]], 0.199), root, SEC);
      pb.add('glow', tube([V(0, 0.78, 0.172), V(0, 1.41, 1.523), V(0, 1.513, 2.754), V(0, 1.49, 3.698)], 0.034, hi ? 22 : 8, 5), root);
      if (hi) for (const f of sides) {
        pb.add('copper', tube([V(f * 0.094, 0.788, -0.784), V(f * 0.107, 1.359, 0.713), V(f * 0.094, 1.683, 1.931), V(f * 0.081, 1.667, 2.966)], 0.026, 16, 5), root);
        for (let j = 0; j < 6; j++) pb.add('dark', rbox(0.035, 0.167, 0.052).rotateX(0.524), root.clone().multiply(M4.t(f * 0.092, 1.193 + j * 0.069, 0.721 + j * 0.15)));
      }
    });
    const keel = around(0, s * 2.511, 0);
    pb.add('hull', fin([[-4.217, 1.655], [-2.935, 0.397], [-1.74, 0.53], [-1.92, 0.894], [-3.19, 1.473]], 0.133), keel);
    pb.add('hull', fin([[-4.27, 1.684], [-3.638, 1.026], [-3.271, 1.443]], 0.154), keel, SEC);
    pb.add('dark', fin([[-0.47, 0.559], [0.717, 0.691], [1.723, 1.649], [1.366, 1.781]], 0.139), around(0, 0.64 * s, 0));
    for (const t of sides) {
      const frame = around(0, t * 0.962 + (s > 0 ? Math.PI : 0), 0);
      pb.add('hull', fin([[1.633, 0.772], [1.91, 1.117], [3.161, 1.006], [3.844, 0.776]], 0.193), frame, SEC);
      if (ultra) for (let i = 0; i < 9; i++) pb.add('steel', rbox(0.204, 0.075, 0.041), frame.clone().multiply(M4.t(0, 1.068 - i * 0.012, 2.041 + i * 0.113)));
    }
  }
  const binder = V(1.041, -0.027, 0.922);
  for (const z of [binder.z, binder.z - 2.31]) {
    pb.add('steel', cyl(0.128, 0.128, 1.91, 8).rotateZ(HALF), M4.t(0, binder.y, z));
    couplers(pb, 0.928, binder.y, z, 1.05);
  }
  const { pylon, py } = cablePylon(pb, 0.765, -2.32);
  const jet = roundNozzle(pb, 0.472, a, L, seg, hi);
  const flaps = sides.map(s => sideFlap(0.058, 0.277, 1.64, V(s * 0.892, -0.298, -1.5), -s));
  return { parts: pb.build(), breakParts: pb.buildBreaks(), fan, spinner, fanZ: b - 0.441, fanMat: 'steel', fanSpin: 0.62,
    ...jet, binder, flaps, R, L, pylon, top: py, frontZ: 4.586, hard: {
      nozzle: { z: a, r0: 0.502, r1: 0.583, tipZ: a - 0.085*L, open: 0.666 }, mouth: { z: b + 0.069, r: 0.816, ri: 0.669 }, spikeZ: 3.99,
      body: { zA: -2.839, zB: -1.764, r: 0.755 }, spine: { zA: -1.415, zB: 1.034, y: 0.64 }, tail: { z: -3.203, y: 0.669 },
      sideMax: 1.4, bottomMax: 1.495,
    } };
}

/** Bastion: two opposed banked scoops per drive, a wide armour belt and a
 * central turbine. The scoop buckets are independent of the hinged brakes. */
function stack({ R, L, blades }: EngineSpec, seg: number): EngineGeo {
  const pb = new PartBuilder(), hi = seg >= 24, ultra = seg >= 40;
  const a = -L / 2, b = L / 2;
  const n = hi ? seg : 12;
  pb.add('dark', loft([
    { z: a, w: 0.8, hT: 0.81, hB: 0.81, n: 2.45 }, { z: -3.33, w: 0.959, hT: 1.02, hB: 1.02, n: 3.32 },
    { z: -2.15, w: 1.19, hT: 1.14, hB: 1.14, n: 5.75 }, { z: 1.39, w: 1.2, hT: 1.14, hB: 1.14, n: 6 },
    { z: 2.742, w: 0.928, hT: 1.157, hB: 1.157, n: 4.8 },
  ], n));
  pb.add('hull', loft([
    { z: -2.521, w: 1.125, hT: 1.087, hB: 1.087, n: 4.8 }, { z: -1.841, w: 1.219, hT: 1.18, hB: 1.18, n: 7 },
    { z: 0.218, w: 1.218, hT: 1.18, hB: 1.18, n: 7 }, { z: 0.89, w: 1.197, hT: 1.153, hB: 1.153, n: 5.2 },
  ], n, 1));
  for (const sy of sides) {
    const scoop = M4.t(0, 0.894 * sy, 0);
    pb.add('hull', loft([
      { z: 0.33, w: 1.128, hT: 0.261, hB: 0.261, n: 4.7 }, { z: 1.37, w: 1.187, hT: 0.461, hB: 0.461, n: 6.5 },
      { z: b - 0.179, w: 1.193, hT: 0.527, hB: 0.527, n: 8.4 }, { z: b, w: 1.101, hT: 0.467, hB: 0.467, n: 7.8 },
    ], n, 1), scoop);
    pb.add('interior', rbox(2.051, 0.728, 0.078, 0.027), M4.t(0, 0.899 * sy, b + 0.013));
    for (let j = -3; j <= 3; j++) pb.add('steel', rbox(0.044, 0.65, 0.19).rotateY(j * 0.091), M4.t(0.253 * j, 0.899 * sy, b + 0.088));
    for (const i of sides) {
      pb.add('glow', rbox(1.941, 0.051, 0.02), M4.t(0, 0.901*sy + i*0.212, b + 0.065));
      pb.add('steel', rbox(2.066, 0.085, 0.181), M4.t(0, 0.903*sy + i*0.361, b + 0.068));
    }
    pb.add('hull', rbox(0.33, 0.088, 2.09), M4.t(0, 1.397*sy, 2.85), SEC);
    for (const s of sides) {
      pb.add('steel', cyl(0.079, 0.083, 3.13, 8).rotateX(HALF), M4.t(1.151*s, sy*1.142, 2.36));
      pb.add('dark', rbox(0.181, 0.19, 0.245), M4.t(1.147*s, sy*1.13, 3.498));
      if (hi) for (let i = 0; i < 8; i++) {
        pb.add('dark', rbox(0.558, 0.129, 0.115).rotateX(sy * -0.318), M4.t(0.536*s, sy*1.385, 2.202 + 0.185*i));
      }
    }
  }
  const fan = radial(() => blade(0.09, 0.573, 0.14, 0.031, 1.1, 0.29, hi ? 2 : 1), blades);
  pb.add('dark', cyl(0.628, 0.587, 0.67, seg).rotateX(HALF), M4.t(0, 0, 3.535));
  pb.add('steel', lathe(prof([[0.612, 3.55], [0.674, 4.317, 1], [0.553, 4.32, 1], [0.532, 3.812]]), seg, 0));
  pb.add('glow', band(4.301, 0.621, 0.089, seg));
  const spinner = cyl(0.082, 0.154, 0.453, 10).rotateX(HALF).translate(0, 0, 4.11);
  for (const s of sides) {
    const mount = M4.t(s * 1.206, 0, 0);
    pb.brk(`apron${s < 0 ? '-' : '+'}`, () => {
      pb.add('hull', fin([[1.036, -0.601], [2.916, -0.888], [3.94, -0.677], [4.288, 0.711], [1.515, 0.871]], 0.217), mount, SEC);
      pb.add('dark', fin([[1.407, -0.311], [3.688, -0.535], [3.853, 0.312], [1.56, 0.52]], 0.241), mount);
      for (let j = 0; j < 6; j++) pb.add('steel', rbox(0.183, 0.837, 0.091).rotateX(0.262), M4.t(1.285*s, 0, 1.84 + 0.328*j));
      pb.add('hazard', rbox(0.036, 0.136, 0.822), M4.t(1.327*s, -0.572, 2.927));
    });
    for (const sy of sides) {
      const r = sy * 0.771;
      pb.add('copper', tube([V(0.479*s, r*0.774, -3.69), V(0.897*s, r, -3.145), V(1.133*s, r, -2.42), V(1.074*s, r, -1.724)], 0.092, hi ? 16 : 6, 7));
      for (let k = 0; k < 4; k++) pb.add('steel', rbox(0.172, 0.212, 0.194), M4.t(1.206*s, r, -1.78 + k * 0.527));
    }
    pb.add('hull', rbox(0.191, 0.956, 1.346, 0.047), M4.t(1.236 * s, 0.172, -1.321));
    if (ultra) for (let j = 0; j < 11; j++) {
      pb.add('copper', cyl(0.064, 0.066, 0.088, 9).rotateZ(HALF), M4.t(1.301*s, -0.417, 0.261 - j * 0.212));
      pb.add('steel', cyl(0.034, 0.042, 0.094, 6).rotateZ(HALF), M4.t(1.32*s, -0.417, 0.261 - j * 0.212));
    }
    pb.add('glow', sphere(0.094, 8, 5), M4.t(0.886*s, 0.103, b + 0.035));
  }
  couplers(pb, 1.203, -0.15, 0.167, 1.519);
  const { pylon, py } = cablePylon(pb, 1.161, -1.49);
  const flaps = sides.map(s => sideFlap(0.056, 0.709, 1.583, V(s * 1.377, 0.19, -1.53), -s));
  const jet = roundNozzle(pb, 0.793, a, L, seg, hi);
  return { parts: pb.build(), breakParts: pb.buildBreaks(), fan, spinner, fanZ: 4.164, fanMat: 'chrome', fanSpin: 0.52, ...jet,
    binder: V(1.38, -0.15, 0.167), flaps, R, L, pylon, top: py, frontZ: b + 0.29, hard: {
      nozzle: { z: a, r0: 0.818, r1: 0.871, tipZ: a - L * 0.085, open: 1.117 }, mouth: { z: b + 0.22, r: 1.37, ri: 0.847, slot: [1.121, 1.327] },
      spikeZ: b + 0.29, body: { zA: -2.32, zB: 0.741, r: 1.18, slot: [1.21, 1.171] },
      spine: { zA: -1.09, zB: 1.416, y: 1.195 }, tail: { z: -2.74, y: 1.073 }, sideMax: 1.55, bottomMax: 1.689,
    } };
}

export const seriesEngines = { compressor, scythe, stack };
export const seriesExtents: Record<keyof typeof seriesEngines, (s: EngineSpec) => EngineExtent> = {
  compressor: ({ L }) => ({ coll: 1.342, side: 1.46, bottom: 1.396, top: 1.297, halfL: L / 2 }),
  scythe: ({ L }) => ({ coll: 1.067, side: 1.377, bottom: 1.495, top: 1.007, halfL: L / 2 }),
  stack: ({ L }) => ({ coll: 1.425, side: 1.55, bottom: 1.689, top: 1.449, halfL: L / 2 }),
};