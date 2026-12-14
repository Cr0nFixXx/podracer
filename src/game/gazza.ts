import * as THREE from 'three';
import { mulberry32, type TrackData } from './trackBuilder';
import type { TerrainField } from './terrain';
import type { TexSet } from './textures';
import type { SmokeSrc } from './smoke';
import { gazzaSites, type Footprint, type Works } from './gazzaSites';

const TAU = Math.PI * 2, PI = Math.PI, half = PI / 2;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
type XYZ = [number, number, number];
type Finish = 'skin' | 'trim' | 'lamp';
type Primitive = 'box' | 'barrel' | 'ring' | 'beam' | 'stone';
type Motion = (time: number, result: THREE.Matrix4) => void;
type Item = { matrix: THREE.Matrix4; tint: THREE.Color; motion?: Motion };
type Batch = { primitive: Primitive; finish: Finish; items: Item[] };
type Dispose = { dispose: () => void }[];
const earth = '#74381f', rust = '#ad4922', red = '#c03f1b', ochre = '#eb8c21', warning = '#ffbf36';
const dark = '#222227', black = '#13181c', steel = '#75787c', alloy = '#bac1be', copper = '#bc7142';
const cyan = '#60f5ff', amber = '#ffb64c', fire = '#ff590d';

function basis(x: number, y: number, z: number, yaw = 0, s = 1) {
  return new THREE.Matrix4().makeRotationY(yaw).scale(v(s, s, s)).setPosition(x, y, z);
}

// One transform per moving subassembly, shared by all its fasteners and lamps.
// Only the moving instances upload new matrices. Static geometry is spatially
// grouped so the whole 20 km of works need not be drawn at once.
function factory(group: THREE.Group, dispose: Dispose, tex: TexSet | undefined) {
  const geo = {
    box: new THREE.BoxGeometry(), beam: new THREE.CylinderGeometry(1, 1, 1, 6),
    barrel: new THREE.CylinderGeometry(1, 1, 1, 16), ring: new THREE.TorusGeometry(1, 0.098, 6, 22),
    stone: new THREE.DodecahedronGeometry(1),
  };
  const skin = new THREE.MeshStandardMaterial({ map: tex?.map ?? null, normalMap: tex?.normalMap ?? null, roughness: 0.76, metalness: 0.32 });
  const trim = new THREE.MeshStandardMaterial({ roughness: 0.59, metalness: 0.47 });
  const lamps = new THREE.MeshBasicMaterial({ toneMapped: false });
  const mats = { skin, trim, lamp: lamps };
  dispose.push(...Object.values(geo), skin, trim, lamps);
  const buckets = new Map<string, Batch>();
  const pivots = new Map<Motion, THREE.Matrix4>();
  const dynamic: { mesh: THREE.InstancedMesh; items: Item[] }[] = [];
  const chunks: { mesh: THREE.InstancedMesh; sphere: THREE.Sphere }[] = [];
  let root = basis(0, 0, 0), moving: Motion | undefined;
  function primitive(shape: Primitive, finish: Finish, color: string, pos: XYZ, size: XYZ, quat: THREE.Quaternion) {
    const m = new THREE.Matrix4().compose(v(...pos), quat, v(...size)).premultiply(root);
    const cell = moving ? 'moving' : `${Math.floor(m.elements[12] / 760)},${Math.floor(m.elements[14] / 760)}`;
    const id = `${cell}/${shape}/${finish}`;
    let b = buckets.get(id);
    if (!b) { b = { primitive: shape, finish, items: [] }; buckets.set(id, b); }
    const tint = new THREE.Color(color);
    if (finish === 'skin' && tex) tint.multiplyScalar(3.87);
    b.items.push({ matrix: m, tint, motion: moving });
  }
  const Q = (rx: number, ry: number, rz: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz));
  const box = (c: string, p: XYZ, d: XYZ, rx = 0, ry = 0, rz = 0, mat: Finish = 'trim') => primitive('box', mat, c, p, d, Q(rx, ry, rz));
  const skinBox = (c: string, p: XYZ, d: XYZ, rx = 0, ry = 0, rz = 0) => box(c, p, d, rx, ry, rz, 'skin');
  const lamp = (c: string, p: XYZ, d: XYZ, rz = 0) => box(c, p, d, 0, 0, rz, 'lamp');
  const ring = (c: string, p: XYZ, r: number, yaw = 0, rx = 0) => primitive('ring', 'trim', c, p, [r, r, r], Q(rx, yaw, 0));
  const drum = (c: string, p: XYZ, r: number, h: number, rx = 0, rz = 0, mat: Finish = 'trim') => primitive('barrel', mat, c, p, [r, h, r], Q(rx, 0, rz));
  function beam(c: string, a: XYZ, b: XYZ, width: number, square = false) {
    const from = v(...a), to = v(...b), dir = to.clone().sub(from);
    const length = dir.length();
    primitive(square ? 'box' : 'beam', 'trim', c, from.lerp(to, 0.5).toArray(), [width, length, width],
      new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), dir.normalize()));
  }
  function motion(anchor: XYZ, animate: Motion, draw: () => void) {
    const parent = root.clone().multiply(basis(...anchor));
    const transform: Motion = (t, m) => { animate(t, m); m.premultiply(parent); };
    pivots.set(transform, parent.clone());
    const old = root; root = basis(0, 0, 0); moving = transform;
    draw();
    root = old; moving = undefined;
  }
  const tmp = new THREE.Matrix4();
  function update(t: number) {
    for (const [move, m] of pivots) move(t, m);
    for (const { mesh, items } of dynamic) {
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        mesh.setMatrixAt(i, tmp.multiplyMatrices(pivots.get(it.motion!)!, it.matrix));
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  function build() {
    for (const { primitive, finish, items } of buckets.values()) {
      const m = new THREE.InstancedMesh(geo[primitive], mats[finish], items.length);
      m.name = `gazza:${finish}:${primitive}`;
      const animate = !!items[0].motion;
      m.receiveShadow = finish !== 'lamp';
      items.forEach((item, i) => { m.setMatrixAt(i, item.matrix); m.setColorAt(i, item.tint); });
      if (animate) {
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false;
        dynamic.push({ mesh: m, items });
      } else {
        m.computeBoundingSphere(); chunks.push({ mesh: m, sphere: m.boundingSphere! });
      }
      group.add(m); dispose.push(m);
    }
    update(0);
  }
  function view(cam: THREE.Vector3, shadowReach: number) {
    for (const { mesh, sphere } of chunks) {
      const dist = sphere.center.distanceTo(cam) - sphere.radius;
      mesh.visible = dist < 2260;
      mesh.castShadow = mesh.receiveShadow && dist < shadowReach;
    }
  }
  return {
    box, skinBox, lamp, ring, drum, beam, motion, build, update, view,
    orient(m: THREE.Matrix4) { root = m; },
    stone(c: string, pos: XYZ, dims: XYZ, tilt: number) { primitive('stone', 'skin', c, pos, dims, Q(tilt, tilt * 2, tilt * 0.4)); },
    setLight(k: number) { lamps.color.setScalar(1.02 + k * 0.55); },
  };
}
type Kit = ReturnType<typeof factory>;

/** Girder in the XY plane. The front and back chords carry alternating braces. */
function truss(k: Kit, x0: number, y0: number, x1: number, y1: number, z: number, h: number, n: number, paint: string) {
  const pitch = (x1 - x0) / n, climb = (y1 - y0) / n;
  for (const f of [-0.5, 0.5]) k.beam(paint, [x0, y0 + h * f, z], [x1, y1 + h * f, z], h * 0.148, true);
  for (let i = 0; i < n; i++) {
    const d = h * (i % 2 ? 0.5 : -0.5);
    k.beam(paint, [x0 + i * pitch, y0 + i * climb + d, z], [x0 + (i + 1) * pitch, y0 + (i + 1) * climb - d, z], h * 0.064);
  }
}

function cabin(k: Kit, x: number, y: number, z: number, paint: string, width = 8) {
  k.skinBox(paint, [x, y, z], [width, 5, 6.2]);
  k.box(dark, [x, y + 2.62, z], [width + 0.96, 0.62, 7.7]);
  k.box(black, [x, y + 0.84, z + 3.1], [width - 0.56, 2.54, 0.33]);
  for (let i = -1; i <= 1; i++) k.lamp(i < 0 ? '#4b8e98' : '#86ced0', [x + i * width * 0.297, y + 0.9, z + 3.29], [width * 0.25, 1.62, 0.12]);
  k.box(warning, [x, y - 1.84, z + 3.16], [width * 0.83, 0.43, 0.21]);
  k.beam(steel, [x - 2, y + 2, z - 2], [x - 2.3, y + 6, z - 2], 0.18);
  k.lamp(fire, [x - 2.3, y + 6, z - 2], [0.57, 0.75, 0.57]);
}

function wheel(k: Kit, phase: number, hi: boolean) {
  for (const sd of [-1, 1]) {
    k.skinBox(black, [0, 3, sd * 8.6], [33, 8.1, 6.1]);
    for (let i = -2; i <= 2; i++) {
      k.drum(steel, [i * 6.2, 3.5, sd * 11.65], 2.89, 0.6, half);
      k.drum(dark, [i * 6.2, 3.5, sd * 12.02], 1.81, 0.33, half);
    }
    truss(k, -20, 16, 42, 34, sd * 4.3, 6.2, 14, rust);
    k.beam(dark, [4, 13, sd * 4], [-12, 55, sd * 3.2], 1.5, true);
    k.beam(ochre, [-20, 14, sd * 4], [-12, 55, sd * 3.2], 2.25, true);
    for (const x of [-29, 22, 38]) k.beam(black, [-12, 55, sd * 3.2], [x, 24 + x * 0.28, sd * 4.3], 0.21);
  }
  k.drum(steel, [0, 9.1, 0], 12.2, 4.5);
  k.skinBox(ochre, [0, 14, 0], [29, 6, 23]);
  k.skinBox(steel, [-21, 17, 0], [20, 11, 16]);
  k.skinBox(rust, [-29, 17, 0], [4, 13, 18]);
  cabin(k, -3, 19.43, 9.6, ochre, 10);
  k.drum(earth, [-12, 55, 0], 2.09, 8.9, half);
  k.lamp(amber, [-12, 57.36, 0], [1.22, 1, 1.22]);
  k.motion([41, 34, 0], (t, m) => m.makeRotationZ(phase + 0.23 * t), () => {
    k.drum(steel, [0, 0, 0], 5.4, 12, half);
    for (const sd of [-1, 1]) {
      k.ring(ochre, [0, 0, sd * 3.54], 14.55);
      k.drum(dark, [0, 0, sd * 6.3], 3.8, 1.61, half);
      k.drum(ochre, [0, 0, sd * 7.2], 2.57, 0.58, half);
    }
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12, x = Math.cos(a), y = Math.sin(a);
      k.beam(rust, [x * 4, y * 4, 0], [x * 16, y * 16, 0], 2.1, true);
      k.skinBox(steel, [x * 16.3, y * 16.3, 0], [4.35, 4.2, 8.86], 0, 0, a + 0.42);
      k.box(warning, [x * 18.52, y * 18.52, 0], [1.15, 4.13, 9], 0, 0, a + 0.41);
      if (hi) for (const f of [-2.8, 0, 2.8]) k.box(alloy, [x * 19.9, y * 19.9, f], [2.54, 0.92, 1.09], 0, 0, a + 0.53);
    }
  });
}

function crane(k: Kit, phase: number) {
  k.drum(black, [-8, 3, 0], 13.1, 7);
  k.drum(ochre, [-8, 7, 0], 11.4, 2.8);
  for (const sd of [-1, 1]) {
    const z = sd * 3.05;
    k.beam(earth, [-14, 7, z], [-11, 55, z], 2, true);
    k.beam(ochre, [-2, 7, z], [-6, 55, z], 2, true);
    for (let i = 0; i < 6; i++) {
      const x = i % 2 ? -2 : -14;
      k.beam(rust, [x, 9 + i * 7.38, z], [-16 - x, 16.38 + i * 7.38, z], 0.68);
    }
    truss(k, -31, 23, 41, 63, z, 5.21, 17, ochre);
    k.beam(dark, [-26, 26, z], [-11, 56, z], 0.21);
    k.beam(dark, [-11, 56, z], [41, 65, z], 0.23);
    k.beam(steel, [40, 62, z], [39, 22, z * 0.45], 0.14);
  }
  k.skinBox(steel, [-28, 24.8, 0], [12, 10.4, 10]);
  k.skinBox(earth, [-8, 34, 0], [17, 7, 13.2]);
  cabin(k, -2.83, 38.9, 4.82, red);
  k.drum(rust, [40.1, 62.7, 0], 2.5, 8, half);
  k.lamp(fire, [41.4, 65.41, 0], [1, 1.1, 1]);
  k.motion([39, 22, 0], (t, m) => m.makeRotationY(phase + Math.sin(t * 0.74 + phase) * 0.4), () => {
    k.drum(steel, [0, -1.4, 0], 3.6, 3.85);
    k.drum(ochre, [0, -4.2, 0], 7, 2.85);
    k.drum(black, [0, -6.13, 0], 6.51, 1.39);
    for (let i = 0; i < 5; i++) k.skinBox(i % 2 ? copper : steel, [0, -7.82 - i * 0.92, 0], [12.4, 1.38, 5.1], 0.07, i * 0.69, 0.06);
  });
}

function derrick(k: Kit, phase: number) {
  for (const f of [-1, 1]) {
    const z = 6.9 * f;
    for (const s of [-1, 1]) k.beam(earth, [s * 14, -1, z], [s * 6, 68, z], 2.4, true);
    for (let i = 0; i < 7; i++) {
      const span = (14 - i) * (i % 2 ? -1 : 1);
      k.beam(ochre, [span, 9 * i + 1, z], [-span * 0.9, 9 * i + 10, z], 0.69);
      k.box(steel, [0, 9 * i + 1, z], [Math.abs(span) * 2.05, 0.78, 1.65]);
    }
    k.drum(black, [f * 4.2, 34, 0], 0.23, 69);
    k.ring(ochre, [0, 69, z], 5.8);
    for (const a of [0, 1, 2]) k.box(steel, [0, 69, z], [11.6, 0.54, 0.47], 0, 0, a * PI / 3);
    k.lamp(fire, [f * 8.5, 65, z], [1, 2, 1]);
  }
  k.skinBox(dark, [0, 62, 0], [19, 4.5, 17.8]);
  cabin(k, 11, 40, 3.92, red);
  k.box(steel, [9, 36.97, 0], [14, 1.14, 18]);
  k.motion([0, 30, 0], (t, m) => m.makeTranslation(0, 17 * Math.sin(t * 0.57 + phase), 0), () => {
    k.skinBox(ochre, [0, 0, 0], [9.8, 12, 10]);
    for (const dy of [-4, 4]) k.box(black, [0, dy, 0], [10.4, 0.89, 10.4]);
    k.lamp(amber, [0, 0, 5.27], [7.54, 0.72, 0.28]);
  });
}

function belt(k: Kit, phase: number) {
  for (const z of [-4, 4]) {
    truss(k, -50, 9, 50, 31, z, 4.4, 19, copper);
    for (let i = -2; i <= 2; i++) {
      const x = i * 22, y = 20 + 0.22 * x;
      k.beam(steel, [x, -1, z], [x, y, z], 1.42, true);
      k.beam(dark, [x - 6, -1, z], [x, y * 0.77, z], 1, true);
      k.lamp(amber, [x, y + 2.46, z], [1.07, 0.66, 0.98]);
    }
  }
  k.skinBox(black, [0, 20, 0], [102.38, 1.3, 7.71], 0, 0, Math.atan(0.22));
  k.skinBox(rust, [47, 25, 0], [13.3, 23, 17]);
  k.skinBox(steel, [-46, 6, 0], [12, 13, 13]);
  for (let j = 0; j < 6; j++) k.motion([0, 0, 0], (t, m) => {
    const x = (t * 6.4 + phase * 13 + j * 15.4) % 92.4 - 46.2;
    m.makeRotationZ(0.2166).setPosition(x, 22.13 + x * 0.22, 0);
  }, () => k.stone(earth, [0, 0, 0], [4.19, 2.51, 3.41], j * 2.33));
}

function smelter(k: Kit, hi: boolean) {
  k.skinBox(rust, [0, 12, 0], [51, 24, 33]);
  for (let i = -2; i <= 2; i++) {
    const x = i * 9.75;
    k.box(black, [x, 9, 16.65], [8.71, 15.1, 0.83]);
    k.lamp(fire, [x, 8, 17.18], [7.4, 12.6, 0.38]);
    for (let n = 0; n < 4; ++n) k.box(earth, [x, 3.42 + 3 * n, 17.44], [8.53, 1.37, 0.77]);
    k.lamp(amber, [x, 20.7, 16.72], [4.29, 0.82, 0.83]);
  }
  k.skinBox(dark, [0, 23.5, 0], [53, 1.53, 35]);
  for (const f of [-1, 0, 1]) {
    const x = f * 17, h = f ? 38 : 70;
    k.drum(f ? steel : red, [x, 23 + h / 2, 0], 6.6, h, 0, 0, 'skin');
    k.drum(black, [x, 23 + h, 0], 7.03, 2.53);
    k.drum(red, [x, 21 + h, 0], 6.78, 2.16, 0, 0, 'lamp');
    for (let y = 29; y < 19 + h; y += 9) k.drum(earth, [x, y, 0], 7.04, 1.21);
    if (hi) for (const d of [-1, 1]) k.drum(copper, [x + d * 5.64, 18 + h / 2, 4.28], 0.69, h);
  }
  cabin(k, 0, 27, 12.9, steel, 13);
}

function breaker(k: Kit, rng: () => number, hi: boolean) {
  // A dismantled driveshaft on chocks, missing its outer casing between the ribs.
  for (const x of [-18, 14]) k.skinBox(rust, [x, 5, 0], [6.7, 11, 25]);
  k.drum(steel, [-7, 15, 0], 10.26, 41, 0, half, 'skin');
  k.drum(dark, [18, 15, 0], 5.13, 20, 0, half);
  for (const x of [-26, -22, -7, 9, 15, 22, 28]) k.ring(x === 9 ? ochre : dark, [x, 15, 0], 10.37, half);
  k.drum(earth, [-28, 15, 0], 11.11, 3.1, 0, half);
  k.drum(black, [-29.74, 15, 0], 9.27, 1.08, 0, half);
  for (let i = 0; i < 11; i++) {
    const a = i * TAU / 11;
    const y = Math.sin(a), z = Math.cos(a);
    k.box(steel, [-30.48, 15 + 5 * y, z * 5], [2.32, 0.58, 7.22], -a, 0.35, 0);
    if (i % 3 !== 0) k.beam(copper, [9, 15 + y * 10, z * 10], [28, 15 + y * 10, z * 10], 0.59);
    if (hi) k.skinBox(i % 2 ? rust : dark, [(rng() - 0.5) * 43, 1.9, 12 + rng() * 6], [7, 1.8, 3.7], rng(), rng() * PI, 0.19);
  }
  k.drum(rust, [-30.65, 15, 0], 2.7, 4.2, 0, half);
}

function heap(k: Kit, rng: () => number, hi: boolean) {
  k.stone(earth, [0, 0.31, 0], [12.2, 5.1, 9.28], 0);
  const colors = [dark, rust, earth, steel, ochre, copper, '#506066'];
  for (let i = 0; i < (hi ? 31 : 15); i++) {
    const angle = rng() * TAU, r = rng() * 9.3;
    const pos: XYZ = [Math.cos(angle) * r, (9.8 - r) * 0.55 + rng() * 1.36, Math.sin(angle) * r];
    const c = colors[Math.floor(rng() * colors.length)];
    if (i % 8 === 0) k.ring(c, pos, 1.41 + rng() * 1.48, angle, rng() * PI);
    else if (i % 4 === 0) k.drum(c, pos, 1.32, 4.66, angle, 0.28 + rng() * 1.34, 'skin');
    else k.skinBox(c, pos, [3.1 + rng() * 5.42, 0.32 + rng() * 1.59, 2.48 + rng() * 1.98], 0.21 + rng() * 0.68, angle, -0.74 + rng() * 1.53);
  }
}

/** The circuit passes the crusher line. Each carriage slides down between
 * the guides on the working stroke, then returns on its chrome piston. */
function crusher(k: Kit, phase: number) {
  k.skinBox(earth, [0, 4, 0], [24, 8.7, 18.8]);
  k.skinBox(steel, [0, 29, 0], [25, 5.6, 16.3]);
  k.skinBox(ochre, [0, 32, 0], [26.4, 1.45, 17.2]);
  for (const sd of [-1, 1]) {
    for (const z of [-6, 6]) {
      k.beam(steel, [sd * 10, 6, z], [sd * 10, 32, z], 1.86, true);
      k.drum(dark, [sd * 10, 25, z], 1.86, 2.66);
    }
    k.drum(dark, [sd * 4, 33.45, 0], 2.96, 9.3);
    k.drum(copper, [sd * 4, 37.72, 0], 3.38, 1.59);
    k.lamp(amber, [sd * 10, 30, 8.35], [3.03, 1.16, 0.7]);
    k.skinBox(rust, [sd * 5, 8, 0], [9.75, 2.7, 15.61], 0, 0, sd * 0.29);
    k.drum(copper, [sd * 10, 16.75, 7.13], 0.55, 19);
  }
  k.stone(earth, [0, 9.21, 0], [7.22, 2.84, 6.5], phase);
  k.motion([0, 14.6, 0], (t, m) => m.makeTranslation(0, 3.8 * (1 + Math.cos(t * 1.75 + phase)), 0), () => {
    k.skinBox(dark, [0, 0, 0], [17.6, 4.92, 15]);
    for (let i = -3; i <= 3; i++) k.box(warning, [i * 2.24, 0, 7.54], [1.24, 4.46, 0.29], 0, 0, -0.39);
    for (const sd of [-1, 1]) k.drum(alloy, [sd * 4, 8.44, 0], 1.87, 14.74);
  });
  cabin(k, 4, 34.8, 6.41, copper);
}

/** Only on the descent: stripped cargo ship sterns with three empty drives,
 * cut plating and exposed frame members. Open side faces the race line. */
function stern(k: Kit, rng: () => number, hi: boolean) {
  const paint = rng() > 0.5 ? '#6b8490' : '#d4b186';
  k.skinBox(steel, [0, 9, -4], [34, 17, 19]);
  for (const sd of [-1, 1]) {
    k.skinBox(paint, [sd * 15, 16, -4], [8.8, 15, 21], 0, 0, sd * 0.49);
    k.skinBox(rust, [sd * 19.5, 8, -4], [4.2, 17, 24], 0, 0, -sd * 0.28);
    for (let i = 0; i < 6; i++) {
      const z = 5.3 - i * 3.65;
      k.beam(dark, [sd * 22, 4, z], [sd * 15, 23, z], 1.13, true);
      k.beam(earth, [sd * 15, 22, z], [sd * (3.6 + 9 * rng()), 28 + 6 * rng(), z - 1.3], 0.86, true);
    }
  }
  for (const [x, y] of [[-8.3, 9.7], [8.3, 9.7], [0, 20.7]]) {
    const r = 5.45 + rng() * 1.43;
    k.drum(dark, [x, y, 3.4], r, 17.9, half, 0, 'skin');
    for (let i = 0; i < 3; ++i) k.ring(i === 2 ? alloy : earth, [x, y, 6.8 + 2.8 * i], r * 1.03);
    k.drum(black, [x, y, 12.6], r * 0.91, 0.61, half);
    k.drum(copper, [x, y, 13.03], r * 0.28, 1.6, half);
    if (hi) for (let i = 0; i < 14; i++) {
      const a = i * TAU / 14;
      if (rng() < 0.26) continue;
      k.box(steel, [x - Math.sin(a) * r * 0.62, y + Math.cos(a) * r * 0.62, 13.47], [0.691, r * 0.68, 1.21], 0, 0, a + 0.07);
    }
  }
  for (const sign of [-1, 1]) {
    k.skinBox(rust, [13 * sign, 3, 6], [8.42, 6, 12.8]);
    k.lamp(amber, [13 * sign, 4, 12.98], [3.06, 0.6, 0.56]);
  }
}

/** Moving ore tram high over the run-up to each powered jump. Its lowest
 * hanging load is above the intro flight; only the outside towers touch land. */
function cableways(k: Kit, td: TrackData, field: TerrainField, occupied: Footprint[]) {
  const M = td.main.samples;
  const feet: Footprint[] = [];
  for (let i = 1; i < M.length; i++) {
    if (!M[i].lift || M[i - 1].lift) continue;
    for (let offset = 61; offset >= 5; offset -= 4) {
      const q = M[i - offset];
      if (!q || q.roof > 0 || q.link >= 0 || q.gap || q.bridge || q.underpass || q.canyon || Math.abs(q.bank) > 0.06) continue;
      const l = q.hw + 19;
      const pos = [-1, 1].map(sd => ({ x: q.x + q.rx * sd * l, z: q.z + q.rz * sd * l, r: 13 }));
      if (pos.some(p => !field.roadClear(p.x, p.z, p.r, 4) || occupied.some(a => Math.hypot(a.x - p.x, a.z - p.z) < a.r + p.r))) continue;
      feet.push(...pos);
      k.orient(basis(q.x, q.y, q.z, Math.atan2(q.tx, q.tz)));
      for (const sd of [-1, 1]) {
        const x = l * sd, p = pos[sd < 0 ? 1 : 0];
        const bottom = Math.min(-5, field.heightAt(p.x, p.z) - q.y - 6);
        k.skinBox(dark, [x, bottom / 2 + 3, 0], [17, 8 - bottom, 16]);
        for (const side of [-1, 1]) {
          const z = side * 5.3;
          for (const f of [-1, 1]) k.beam(rust, [x + f * 6.8, 5, z], [x + f * 4.16, 70, z], 1.78, true);
          for (let j = 0; j < 7; j++) {
            const w = (j % 2 === 0 ? -1 : 1) * (6.6 - 0.37 * j);
            k.beam(ochre, [x + w, j * 9 + 6, z], [x - w, j * 9 + 15, z], 0.66);
            k.box(steel, [x, j * 9 + 6, z], [13.3 - j * 0.61, 0.82, 1.8]);
          }
        }
        k.skinBox(ochre, [x, 64, 0], [16.5, 9.4, 14]);
        k.drum(black, [x, 69, 0], 6.74, 1.72);
        cabin(k, x - 1.6, 47, -4.84, rust, 12);
        k.lamp(fire, [x, 72, 0], [1.9, 2.1, 1.8]);
        for (let j = 0; j < 4; j++) k.lamp(amber, [x - sd * 5, 62.47 + j * 1.68, -7.08], [4.63, 0.72, 0.31]);
      }
      for (const z of [-4.12, 4.12]) {
        truss(k, -l, 66, l, 66, z, 6.68, 25, earth);
        k.beam(steel, [-l, 59, z], [l, 59, z], 0.39);
        k.beam(dark, [-l, 73, z], [l, 73, z], 0.22);
        for (let j = 0; j < 5; j++) {
          const speed = z > 0 ? 8.3 : -8.3;
          k.motion([0, 0, z], (t, m) => {
            const x = ((j / 5 + t * Math.abs(speed) / (2 * l) + i * 0.011) % 1 * 2 - 1) * l * Math.sign(speed);
            m.makeTranslation(x, 59, 0);
          }, () => {
            k.box(steel, [0, 0, 0], [3.9, 1.41, 1.76]);
            for (const side of [-1, 1]) k.beam(black, [side, 0, 0], [side * 2, -6, 0], 0.28);
            k.skinBox(j % 2 ? rust : ochre, [0, -7.1, 0], [8.57, 4.86, 5.36]);
            k.box(black, [0, -5.21, 0], [8.89, 0.48, 5.75]);
            k.lamp(amber, [0, -9.1, 0], [4.46, 0.48, 5.54]);
            if (z > 0) k.stone(earth, [0, -4.9, 0], [3.98, 1.94, 2.43], j * 1.05);
          });
        }
      }
      break;
    }
  }
  return feet;
}

function yard(k: Kit, s: Works, field: TerrainField, smoke: SmokeSrc[], detail: number) {
  const orient = basis(s.x, s.y, s.z, s.yaw, s.scale);
  k.orient(orient);
  const rng = mulberry32(s.seed), phase = rng() * TAU, hi = detail >= 0.76;
  // Seat the platform below the lowest of its corners, even on a spoil heap.
  const span = s.kind === 'belt' ? 51 : s.kind === 'smelter' ? 25 : s.kind === 'heap' ? 8 : s.kind === 'crusher' ? 12 : 15;
  const depth = s.kind === 'belt' ? 8 : s.kind === 'heap' ? 6 : s.kind === 'crusher' ? 10 : 15;
  let sink = 4;
  for (const x of [-span, 0, span]) for (const z of [-depth, depth]) {
    const p = v(x, 0, z).applyMatrix4(orient);
    sink = Math.max(sink, 4 + (s.y - field.heightAt(p.x, p.z)) / s.scale);
  }
  k.skinBox(s.kind === 'heap' ? earth : dark, [0, -sink / 2, 0], [span * 2, sink + 0.83, depth * 2]);
  switch (s.kind) {
    case 'wheel': wheel(k, phase, hi); break;
    case 'crane': crane(k, phase); break;
    case 'derrick': derrick(k, phase); break;
    case 'belt': belt(k, phase); break;
    case 'breaker': breaker(k, rng, hi); break;
    case 'heap': heap(k, rng, hi); break;
    case 'stern': stern(k, rng, hi); break;
    case 'crusher': crusher(k, phase); break;
    case 'smelter':
      smelter(k, hi);
      for (const sign of [-1, 0, 1]) {
        const p = v(17 * sign, sign ? 62 : 94, 0).applyMatrix4(orient);
        smoke.push({ x: p.x, y: p.y, z: p.z, kind: sign ? 'steam' : 'dark', scale: s.scale * (sign ? 0.55 : 1.14) });
      }
      break;
  }
}

function lineEquipment(k: Kit, td: TrackData) {
  for (const path of td.paths) {
    const S = path.samples;
    for (let i = 0; i < S.length; ++i) {
      const q = S[i];
      if (q.openL || q.openR || q.link >= 0) continue;
      const lip = !!q.lift && !S[i + 1]?.lift, landing = !q.gap && S[i - 1]?.gap;
      const beacon = q.roof > 0 && i % 29 === 0;
      // Twin pressure mains along the service edge; terminate the run before
      // fork mouths and portals rather than stringing hoses across a side drift.
      if (q.tun === 3 && i % 5 === 0 && S[i + 5]?.tun === 3 && !S.slice(i, i + 6).some(a => a.link >= 0)) {
        const next = S[i + 5];
        const sd = path.isCave ? -path.side : td.main.closed ? 1 : -1;
        k.orient(basis(0, 0, 0));
        for (const level of [4.72, 5.64]) {
          const a = (q.hw + 1.41) * sd, b = (next.hw + 1.41) * sd;
          k.beam(level > 5 ? copper : dark, [q.x + q.rx * a, q.y - a * q.bank + level, q.z + q.rz * a],
            [next.x + next.rx * b, next.y - b * next.bank + level, next.z + next.rz * b], 0.45);
        }
        if (i % 10 === 0) {
          const a = (q.hw + 1.51) * sd;
          k.orient(basis(q.x + a * q.rx, q.y - a * q.bank, q.z + a * q.rz, Math.atan2(q.tx, q.tz)));
          k.box(steel, [0, 5.21, 0], [1.4, 2.42, 0.46]);
          k.lamp(cyan, [0, 5.21, 0], [1.46, 0.27, 0.52]);
        }
      }
      if (!(q.lift && i % 2 === 0) && !lip && !landing && !beacon) continue;
      for (const sd of [-1, 1]) {
        const d = sd * (q.hw + (beacon ? 1.61 : 1.34));
        k.orient(basis(q.x + q.rx * d, q.y + q.ramp - d * q.bank, q.z + q.rz * d, Math.atan2(q.tx, q.tz)));
        if (beacon) {
          const light = path.isCave ? cyan : q.tun === 3 ? amber : '#bce8ed';
          k.box(dark, [0, 3.8, 0], [0.92, 8.3, 1.6]);
          k.lamp(light, [sd * 0.38, 4.9, 0], [0.68, 4.31, 1.86]);
          k.box(ochre, [0, 1, 0], [1.4, 2.03, 2.1]);
        } else {
          k.box(dark, [0, 0.99, 0], [1.94, 2.15, 3.78]);
          k.lamp(cyan, [0, 2.23, 0], [1.88, 0.35, 3.62]);
          if (!lip && !landing) continue;
          k.skinBox(ochre, [0, 4.8, 0], [2.28, 11.2, 2.72]);
          for (let n = 0; n < 3; n++) k.lamp(landing ? amber : cyan, [0, 4.58 + n * 2.4, 0], [2.54, 1.22, 2.96]);
        }
      }
    }
  }
}

export function addGazza(td: TrackData, field: TerrainField, detail: number, taken: Footprint[],
  group: THREE.Group, dispose: Dispose, smoke: SmokeSrc[], tex?: TexSet) {
  if (td.def.theme !== 'gazza') return null;
  const sites = gazzaSites(td, field, detail, taken);
  const works = new THREE.Group(); works.name = 'gazza'; group.add(works);
  const kit = factory(works, dispose, tex);
  const feet = cableways(kit, td, field, [...taken, ...sites]);
  for (const s of sites) yard(kit, s, field, smoke, detail);
  lineEquipment(kit, td);
  kit.build();
  return { sites, feet, view: kit.view, update: kit.update, setLight: kit.setLight };
}