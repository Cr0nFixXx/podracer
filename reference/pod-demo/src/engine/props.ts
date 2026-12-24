import * as THREE from "three/webgpu";
import { signTexture } from "./decals";
import { MAT, MB, bend3, curve, v3, type Mat } from "./geo";
import { screenMaterial } from "./materials";
import type { Racer } from "./racer";
import type { Track } from "./track";
import { TAU, noise2, rng } from "./util";

/** Boxenplatz, Starttor, Streckenbaken und ein altes Triebwerkswrack: alles im Maßstab des Racers. */
export function buildProps(T: Track, racer: Racer, surf: THREE.Material, q: number) {
  const group = new THREE.Group(), m = new MB(Math.min(q, 1)), r = rng(911), y = (x: number, z: number) => T.height(x, z);
  const mesh = (g: THREE.BufferGeometry, mat: THREE.Material = surf) => { const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true; o.layers.enable(1); group.add(o); return o; };
  const lay = (pts: [number, number][], n = 60, lift = 0.028) => curve(pts.map(([x, z]) => v3(x, 0, z)), n).map((p) => p.setY(y(p.x, p.z) + lift));

  /* ---------- Starttor ---------- */
  const zg = 36, truss = (a: THREE.Vector3, b: THREE.Vector3, w: number, bays: number, side: THREE.Vector3, up: THREE.Vector3) => {
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => side.clone().multiplyScalar((s * w) / 2).addScaledVector(up, (t * w) / 2));
    for (const o of c) m.use(MAT.gun).tube([a.clone().add(o), b.clone().add(o)], 0.046, 12);
    for (let i = 0; i <= bays; i++) for (let k = 0; k < 4; k++) {
      const p = a.clone().lerp(b, i / bays), p1 = p.clone().add(c[k]), p2 = p.clone().add(c[(k + 1) % 4]);
      m.use(MAT.gun).tube([p1, p2], 0.022, 7, { cap: false });
      if (i < bays) m.use(MAT.iron).tube([i % 2 ? p1 : p2, a.clone().lerp(b, (i + 1) / bays).add(c[i % 2 ? (k + 1) % 4 : k])], 0.018, 7, { cap: false });
      m.use(MAT.gun).at(p1.x, p1.y, p1.z).box(0.12, 0.12, 0.12, 0.012).pop();
    }
  };
  const X = v3(1, 0, 0), Y = v3(0, 1, 0), Zv = v3(0, 0, 1), gy = Math.max(y(14, zg), y(-14, zg));
  for (const s of [-1, 1]) {
    const x = s * 14.2, b = y(x, zg);
    truss(v3(x, b + 0.1, zg), v3(x, gy + 9.2, zg), 1.1, 8, X, Zv);
    m.use(MAT.iron).at(x, b + 0.05, zg).box(2.1, 0.22, 2.1, 0.03, 3).pop();
    for (const i of [-1, 1]) for (const j of [-1, 1]) m.use(MAT.steel).bolt(v3(x + i * 0.88, b + 0.16, zg + j * 0.88), Y, 0.034);
    m.use(MAT.clay).at(x, b + 1.35, zg - 0.6).box(0.72, 1.1, 0.14, 0.02, 3).pop(); m.use(MAT.graphite).at(x, b + 1.35, zg - 0.68).box(0.58, 0.95, 0.03, 0.01).pop();
    for (let i = 0; i < 4; i++) m.use(i % 2 ? MAT.lampTeal : MAT.lampWarm).at(x - 0.18 + i * 0.12, b + 1.7, zg - 0.705).box(0.045, 0.045, 0.02, 0.006).pop();
    m.use(MAT.rubber).tube(curve([v3(x + s * 0.52, b + 0.7, zg - 0.55), v3(x + s * 0.56, b + 3, zg - 0.58), v3(x + s * 0.55, b + 6.5, zg - 0.56), v3(x + s * 0.4, gy + 8.7, zg - 0.55)], 30), 0.026, 8);
    // Abspannseile
    m.use(MAT.steel).tube([v3(x, gy + 9, zg), v3(x + s * 5.2, y(x + s * 5.2, zg + 5) + 0.05, zg + 5)], 0.011, 6).tube([v3(x, gy + 9, zg), v3(x + s * 5.2, y(x + s * 5.2, zg - 5) + 0.05, zg - 5)], 0.011, 6);
  }
  truss(v3(-14.7, gy + 8.7, zg), v3(14.7, gy + 8.7, zg), 1.1, 24, Y, Zv);
  m.use(MAT.graphite).at(0, gy + 8.7, zg).box(10.4, 1.42, 1.34, 0.05, 3).pop();
  for (let i = 0; i < 5; i++) { m.at((i - 2) * 0.85, gy + 7.62, zg - 0.4, 0, Math.PI, 0).use(MAT.gun).cyl(0.24, -0.16, 0.12, 40, 0.02).use(MAT.iron, 0, 0.4).cyl(0.2, -0.168, -0.1, 32, 0.006).use(i < 3 ? MAT.lampWarm : MAT.lampTeal).cyl(0.15, -0.176, -0.12, 28, 0.02).pop(); }
  const sign = screenMaterial(signTexture());
  for (const s of [-1, 1]) { const o = mesh(new THREE.PlaneGeometry(10, 1.25), sign); o.castShadow = false; o.position.set(0, gy + 8.7, zg + s * 0.678); o.rotation.y = s > 0 ? 0 : Math.PI; }

  /* ---------- Boxenplatz ---------- */
  const wheel = (x: number, yy: number, z: number, R: number) => { m.at(x, yy, z, 0, Math.PI / 2).use(MAT.rubber).torus(R * 0.76, R * 0.25, 0, 44, 14).use(MAT.steel).cyl(R * 0.58, -R * 0.17, R * 0.17, 32, 0.012).use(MAT.gun).cyl(R * 0.2, -R * 0.23, R * 0.23, 18, 0.008).pop(); };
  // Bodenstromaggregat
  m.at(12.1, y(12.1, -24), -24, 0, -0.28, 0);
  m.use(MAT.graphite).at(0, 0.42, 0).box(1.1, 0.12, 2.3, 0.02).pop(); m.use(MAT.ivory).at(0, 1.02, -0.1).box(1.02, 1.05, 1.95, 0.05, 5).pop();
  for (const s of [-1, 1]) { for (let i = 0; i < 11; i++) m.use(MAT.graphite).at(s * 0.515, 0.72 + i * 0.052, -0.42, 0, 0, s * -0.5).box(0.05, 0.012, 0.9, 0.004).pop(); m.use(MAT.clay).at(s * 0.516, 1.18, 0.52).box(0.02, 0.5, 0.52, 0.008).pop(); wheel(s * 0.62, 0.3, -0.62, 0.3); wheel(s * 0.62, 0.3, 0.62, 0.3); }
  m.use(MAT.gun).at(0, 1.2, 0.885).box(0.74, 0.46, 0.05, 0.012).pop();
  for (let i = 0; i < 6; i++) m.use([MAT.lampTeal, MAT.lampWarm, MAT.ivory, MAT.clay, MAT.lampTeal, MAT.ivory][i]).at(-0.26 + i * 0.1, 1.3, 0.914).box(0.045, 0.045, 0.018, 0.005).pop();
  for (let i = 0; i < 3; i++) m.at(-0.2 + i * 0.2, 1.1, 0.91).use(MAT.steel).torus(0.06, 0.008, 0, 28, 8).use(MAT.carbon).cyl(0.056, -0.004, 0.002, 24, 0.001).pop();
  m.use(MAT.burnt, 0.55).tube(bend3([v3(0.3, 1.5, -0.7), v3(0.3, 1.86, -0.7), v3(0.3, 1.94, -1.0)], 0.12, 6), 0.05, 16); m.use(MAT.steel).tube(bend3([v3(-0.3, 0.42, 1.15), v3(-0.05, 0.36, 1.9), v3(0.05, 0.36, 1.9), v3(0.3, 0.42, 1.15)], 0.08, 4), 0.024, 10);
  m.pop();
  m.use(MAT.rubber).tube(lay([[11.4, -23.3], [10.3, -22.7], [9.5, -24.2], [8.2, -25.4], [7.2, -23.7], [6.1, -24.6], [5.3, -25.6]], 90, 0.036), 0.036, 10);
  m.use(MAT.brass).at(5.24, y(5.24, -25.7) + 0.05, -25.72, 0, 0.6).cyl(0.052, -0.14, 0.1, 24, 0.01).pop();
  m.use(MAT.hoseRed).tube(lay([[12.2, -20.9], [11, -20.1], [10.1, -21.3], [8.9, -20.2], [7.8, -19.2], [7.2, -20.6]], 90, 0.022), 0.021, 9);
  for (let i = 0; i < 4; i++) { const k = 0.52 + i * 0.045, p: THREE.Vector3[] = []; for (let a = 0; a <= 46; a++) { const t = (a / 46) * TAU; p.push(v3(9.7 + Math.cos(t) * k, y(9.7, -10.4) + 0.03 + (i % 2) * 0.034 + noise2(t * 2, i) * 0.012, -10.4 + Math.sin(t) * k)); } m.use(i & 1 ? MAT.hoseBlue : MAT.rubber).tube(p, 0.02, 8, { cap: false }); }
  // Druckflaschen
  m.at(13.9, y(13.9, -20.4), -20.4, 0, -0.1, 0);
  for (let i = 0; i < 6; i++) { const x = ((i % 3) - 1) * 0.32, z = i < 3 ? 0 : 0.32; m.at(x, 0.08, z, Math.PI / 2).use(i % 3 === 1 ? MAT.clay : MAT.slate).turn([[-1.62, 0], [-1.62, 0.035], [-1.55, 0.05], [-1.4, 0.125], [-1.3, 0.135], [0, 0.135], [0, 0]], 32, 0.03).use(MAT.brass).cyl(0.026, -1.74, -1.6, 14, 0.004).pop(); m.use(MAT.brass).at(x + 0.03, 1.78, z, 0, Math.PI / 2).cyl(0.03, -0.018, 0.018, 18, 0.004).pop(); }
  for (const h of [0.5, 1.15]) m.use(MAT.steel).tube(bend3([v3(-0.52, h, -0.18), v3(0.52, h, -0.18), v3(0.52, h, 0.5), v3(-0.52, h, 0.5), v3(-0.52, h, -0.18)], 0.05, 4), 0.017, 9);
  m.use(MAT.iron).at(0, 0.04, 0.16).box(1.15, 0.08, 0.82, 0.015).pop(); m.pop();
  // Werkzeugwagen
  m.at(11.2, y(11.2, -19.0), -19.0, 0, 2.2, 0);
  m.use(MAT.clay).at(0, 0.62, 0).box(1.02, 0.86, 0.52, 0.025, 4).pop();
  for (let i = 0; i < 5; i++) { m.use(MAT.graphite).at(0, 0.3 + i * 0.158, 0.258).box(0.92, 0.14, 0.028, 0.008).pop(); m.use(MAT.steel).at(0, 0.335 + i * 0.158, 0.285).box(0.6, 0.016, 0.022, 0.005).pop(); }
  m.use(MAT.rubber).at(0, 1.06, 0).box(1.04, 0.02, 0.54, 0.006).pop();
  for (const x of [-0.42, 0.42]) for (const z of [-0.18, 0.18]) wheel(x, 0.09, z, 0.09);
  for (let i = 0; i < 6; i++) { const x = -0.4 + i * 0.13, l = 0.16 + r() * 0.12; m.at(x, 1.078, (r() - 0.5) * 0.2, 0, (r() - 0.5) * 0.7, 0).use(MAT.chrome).box(0.018, 0.008, l, 0.003); m.at(0, 0, l / 2 + 0.012, Math.PI / 2).torus(0.016, 0.0055, 0, 18, 7).pop().pop(); }
  m.use(MAT.steel).tube(bend3([v3(0.5, 0.92, -0.2), v3(0.64, 0.98, -0.2), v3(0.64, 0.98, 0.2), v3(0.5, 0.92, 0.2)], 0.05, 4), 0.012, 9); m.pop();
  // Ersatzrotor auf Montagebock
  const fx = 12.8, fz = -15.4, fy = y(fx, fz) + 1.0, fan = mesh(racer.engines[0].fan.geometry);
  fan.rotation.set(0, 2.2, 0.4); fan.position.copy(v3(0, 0, -2.42).applyEuler(new THREE.Euler(0, 2.2, 0.4))).add(v3(fx, fy, fz));
  m.at(fx, fy - 1.0, fz, 0, 2.2, 0);
  for (const s of [-1, 1]) { m.use(MAT.slate).at(s * 0.45, 0.07, 0).box(0.09, 0.09, 1.1, 0.01).pop(); for (const z of [-0.32, 0.32]) m.use(MAT.slate).tube([v3(s * 0.45, 0.1, z), v3(s * 0.1, 0.98, z * 0.72)], 0.03, 12); }
  m.use(MAT.steel).at(0, 1.0, 0).cyl(0.04, -0.42, 0.42, 22, 0.006).pop(); m.use(MAT.slate).at(0, 0.09, 0).box(0.98, 0.06, 0.09, 0.01).pop(); m.pop();
  // Transportkisten
  const crate = (x: number, h: number, z: number, ry: number, w: number, hh: number, d: number, mat: Mat) => {
    m.at(x, y(x, z) + h + hh / 2, z, 0, ry, 0).use(mat).box(w, hh, d, 0.022, 3);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { m.use(MAT.gun).at(sx * (w / 2 - 0.02), sy * (hh / 2 - 0.02), 0).box(0.06, 0.06, d + 0.018, 0.008).pop(); m.use(MAT.gun).at(0, sy * (hh / 2 - 0.02), sx * (d / 2 - 0.02)).box(w + 0.012, 0.06, 0.06, 0.008).pop(); m.use(MAT.gun).at(sx * (w / 2 - 0.02), 0, sy * (d / 2 - 0.02)).box(0.06, hh + 0.014, 0.06, 0.008).pop(); }
    for (const s of [-0.28, 0.28]) { m.use(MAT.steel).at(s * w, hh * 0.18, d / 2 + 0.012).box(0.07, 0.1, 0.026, 0.006).pop(); m.use(mat).at(s * w, -hh * 0.2, d / 2).box(0.05, hh * 0.5, 0.03, 0.008).pop(); }
    m.pop();
  };
  crate(16.0, 0, -14.4, 0.2, 1.3, 0.74, 0.85, MAT.slate); crate(15.9, 0.75, -14.5, 0.34, 1.1, 0.5, 0.7, MAT.graphite); crate(16.4, 0, -16.1, -0.35, 0.95, 0.62, 0.7, MAT.clay); crate(-10.4, 0, -26.6, 0.8, 1.3, 0.74, 0.85, MAT.slate); crate(-11.6, 0, -25.5, 0.5, 0.95, 0.62, 0.7, MAT.ivory);
  // Kabeltrommel
  m.at(-9.7, y(-9.7, -14.6) + 0.62, -14.6, 0, 0.9, 0);
  for (const s of [-1, 1]) { m.use(MAT.slate).at(0, 0, s * 0.3).cyl(0.62, -0.025, 0.025, 72, 0.01).pop(); for (let i = 0; i < 6; i++) { const t = (i / 6) * TAU; m.use(MAT.steel).bolt(v3(Math.cos(t) * 0.2, Math.sin(t) * 0.2, s * 0.327), v3(0, 0, s), 0.016); } }
  for (let l = 0; l < 3; l++) for (let i = 0; i < 9; i++) m.use(l === 2 && i > 5 ? MAT.hoseRed : MAT.rubber).torus(0.27 + l * 0.055, 0.03, -0.25 + i * 0.0625, 56, 9);
  m.use(MAT.gun).cyl(0.24, -0.29, 0.29, 32, 0.004).pop();
  // Sonnensegel
  const ax = 13.6, az = -21.6, base = y(ax, az), post = [[-2.6, 2.2, 2.85], [2.6, 2.2, 3.25], [2.6, -2.2, 3.25], [-2.6, -2.2, 2.85]];
  const cloth = (off: number, flip: boolean) => m.use(MAT.strap).grid(34, 30, (u, v, g) => { const x = (u - 0.5) * 5.5, z = (v - 0.5) * 4.7, e = Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) * 2; g.x = ax + x * (1 - 0.05 * (1 - (2 * v - 1) ** 2)); g.z = az + z * (1 - 0.06 * (1 - (2 * u - 1) ** 2)); g.y = base + 3.05 + u * 0.4 - 0.2 - 0.26 * (1 - (2 * u - 1) ** 2) * (1 - (2 * v - 1) ** 2) + noise2(u * 5, v * 5) * 0.02 + off; g.s = x; g.t = z; g.e = e > 0.95 ? 0.4 : 0; }, { flip });
  cloth(0.008, true); cloth(-0.008, false);
  for (const [px, pz, h] of post) { m.use(MAT.titan).tube([v3(ax + px, y(ax + px, az + pz) - 0.1, az + pz), v3(ax + px, base + h + 0.12, az + pz)], 0.032, 14); m.use(MAT.steel).tube([v3(ax + px, base + h, az + pz), v3(ax + px * 1.5, y(ax + px * 1.5, az + pz * 1.6) + 0.03, az + pz * 1.6)], 0.007, 6); m.use(MAT.iron).at(ax + px, y(ax + px, az + pz) + 0.03, az + pz).box(0.3, 0.05, 0.3, 0.01).pop(); }
  // Flutlichtmasten
  const spots: THREE.SpotLight[] = [];
  for (const [x, z, tx, tz] of [[13.2, -7.4, 0.8, -17], [-12.4, -20.6, -0.6, -19]]) {
    const b = y(x, z), a = Math.atan2(tx - x, tz - z);
    for (let i = 0; i < 3; i++) { const t = (i / 3) * TAU + 0.4; m.use(MAT.slate).tube([v3(x, b + 1.25, z), v3(x + Math.cos(t) * 0.85, y(x + Math.cos(t) * 0.85, z + Math.sin(t) * 0.85) + 0.02, z + Math.sin(t) * 0.85)], 0.024, 10); }
    m.use(MAT.titan).tube([v3(x, b + 0.3, z), v3(x, b + 2.7, z)], 0.045, 16).tube([v3(x, b + 2.6, z), v3(x, b + 4.7, z)], 0.031, 14);
    m.at(x, b + 4.75, z, 0, a, 0).use(MAT.gun).box(1.5, 0.07, 0.07, 0.01);
    for (const s of [-1, 1]) for (const h of [-0.22, 0.24]) { m.at(s * 0.42, h, 0.06, 0.42).use(MAT.graphite).box(0.62, 0.4, 0.13, 0.03, 4); for (let i = 0; i < 7; i++) m.use(MAT.gun).at(0, -0.15 + i * 0.05, -0.085).box(0.54, 0.012, 0.05, 0.004).pop(); m.use(MAT.lampWarm).at(0, 0, 0.068).box(0.54, 0.32, 0.012, 0.005).pop().pop(); }
    m.pop(); m.use(MAT.rubber).tube(curve([v3(x + 0.05, b + 4.4, z), v3(x + 0.12, b + 2.4, z), v3(x + 0.1, b + 0.6, z + 0.1), v3(x + 0.6, y(x + 0.6, z - 0.5) + 0.02, z - 0.5), v3(x + (x > 0 ? 0.4 : 1.6), y(x + 1, z - 2.6) + 0.02, z - 2.6)], 50), 0.014, 7);
    const l = new THREE.SpotLight(0xffe2bd, 0, 34, 0.62, 0.7, 2); l.position.set(x, b + 4.75, z); l.target.position.set(tx, b + 0.8, tz); group.add(l, l.target); spots.push(l);
  }
  // Telemetrieantenne
  m.at(18.2, y(18.2, -24.6), -24.6); for (let i = 0; i < 3; i++) { const t = (i / 3) * TAU; m.use(MAT.slate).tube([v3(0, 1.5, 0), v3(Math.cos(t) * 0.75, 0, Math.sin(t) * 0.75)], 0.022, 9); }
  m.at(0, 1.72, 0, -0.75, 0.6, 0).use(MAT.ivory).lathe(Array.from({ length: 13 }, (_, i) => ({ a: 0.16 - (i / 12) ** 2 * 0.3, r: (i / 12) * 0.62 + 0.001 })).reverse(), 56).lathe(Array.from({ length: 13 }, (_, i) => ({ a: 0.18 - (i / 12) ** 2 * 0.3, r: (i / 12) * 0.625 + 0.001 })), 56).use(MAT.steel); for (let i = 0; i < 3; i++) { const t = (i / 3) * TAU; m.tube([v3(Math.cos(t) * 0.58, Math.sin(t) * 0.58, 0.12), v3(0, 0, 0.5)], 0.008, 6); } m.use(MAT.gun).cyl(0.035, -0.56, -0.46, 18, 0.006).pop().pop();
  // Windsack
  m.at(-13.2, y(-13.2, 6), 6); m.use(MAT.titan).tube([v3(0, 0, 0), v3(0, 4.6, 0)], 0.03, 12);
  for (let i = 0; i < 5; i++) m.use(i & 1 ? MAT.ivory : MAT.clay).tube([v3(0.12 + i * 0.36, 4.45 - i * 0.035, -0.05 - i * 0.16), v3(0.12 + (i + 1) * 0.36, 4.45 - (i + 1) * 0.045, -0.05 - (i + 1) * 0.16)], (t) => 0.21 - (i + t) * 0.026, 22, { cap: false }); m.pop();
  const pit = mesh(m.build()); pit.name = "Boxenplatz";

  /* ---------- Streckenbaken ---------- */
  const b = new MB(Math.min(q, 1));
  b.at(0, 0, 0, Math.PI / 2); b.use(MAT.iron).turn([[-0.16, 0], [-0.16, 0.07], [-0.05, 0.26], [0.1, 0.3], [0.1, 0]], 36, 0.015);
  for (let i = 0; i < 5; i++) b.use(i & 1 ? MAT.clay : MAT.ivory).cyl(0.052, -0.16 - (i + 1) * 0.23, -0.16 - i * 0.23, 24, 0.004);
  b.use(MAT.graphite).turn([[-1.62, 0], [-1.62, 0.05], [-1.58, 0.09], [-1.54, 0.09], [-1.54, 0.075], [-1.4, 0.075], [-1.4, 0.09], [-1.3, 0.09], [-1.3, 0]], 30, 0.008); b.use(MAT.lampTeal).cyl(0.082, -1.53, -1.41, 28, 0.012);
  for (let i = 0; i < 6; i++) { const t = (i / 6) * TAU; b.use(MAT.gun).tube([v3(Math.cos(t) * 0.088, Math.sin(t) * 0.088, 1.4), v3(Math.cos(t) * 0.088, Math.sin(t) * 0.088, 1.54)], 0.007, 6); }
  b.pop();
  const spot: THREE.Matrix4[] = [], d = new THREE.Object3D();
  for (let s = 22; s < T.L - 20; s += 46) for (const k of [1, -1]) { const p = T.at(s), w = T.half(s, k) - 5.4, x = p.x + p.tz * k * w, z = p.z - p.tx * k * w; if (Math.abs(s - T.s0) < 26) continue; d.position.set(x, T.height(x, z) - 0.06, z); d.rotation.set((r() - 0.5) * 0.09, r() * 6, (r() - 0.5) * 0.09); d.updateMatrix(); spot.push(d.matrix.clone()); }
  const bk = new THREE.InstancedMesh(b.build(), surf, spot.length); spot.forEach((M, i) => bk.setMatrixAt(i, M)); bk.castShadow = bk.receiveShadow = true; bk.layers.enable(1); bk.computeBoundingSphere(); group.add(bk);

  /* ---------- Halb versunkenes Versuchstriebwerk ---------- */
  const w = T.at(258), wx = w.x - w.tz * 13.5, wz = w.z + w.tx * 13.5, wreck = new THREE.Group();
  const e0 = racer.engines[0]; for (const g of [e0.inner.children[0], e0.fan]) { const o = new THREE.Mesh((g as THREE.Mesh).geometry, surf); o.castShadow = o.receiveShadow = true; o.layers.enable(1); wreck.add(o); }
  wreck.position.set(wx, T.height(wx, wz) - 0.05, wz); wreck.rotation.set(0.2, 0.9, 1.9, "YXZ"); group.add(wreck);
  return { group, spots, tris: m.tris + b.tris * spot.length };
}
