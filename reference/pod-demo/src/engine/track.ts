import * as THREE from "three/webgpu";
import { clamp, fbm2, lerp, noise2, ridged2, smooth, TAU } from "./util";

/** Rundkurs, Höhenfeld und Schluchtprofil (1 m Raster, bilinear abgetastet). */
export const SIZE = 1024;
export const ORG = { x: 230 - SIZE / 2, z: 20 - SIZE / 2 };
const PTS: [number, number][] = [[0, -120], [0, 60], [4, 210], [62, 350], [190, 420], [325, 375], [398, 250], [372, 105], [432, -35], [520, -165], [470, -312], [322, -380], [185, -328], [88, -378], [-22, -352], [-58, -245]];
export const PLATEAU = 25;

export class Track {
  curve = new THREE.CatmullRomCurve3(PTS.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, "catmullrom", 0.5);
  L: number;
  n: number;
  private px: Float32Array; private pz: Float32Array; private tx: Float32Array; private tz: Float32Array; private kv: Float32Array;
  h = new Float32Array(SIZE * SIZE);
  dist = new Float32Array(SIZE * SIZE).fill(90);
  private near = new Int32Array(SIZE * SIZE).fill(-1);
  /** Startplatz auf der Geraden */
  s0 = 100;

  constructor() {
    this.curve.arcLengthDivisions = 2400;
    this.L = this.curve.getLength();
    this.n = Math.round(this.L);
    const n = this.n;
    this.px = new Float32Array(n); this.pz = new Float32Array(n); this.tx = new Float32Array(n); this.tz = new Float32Array(n); this.kv = new Float32Array(n);
    const p = this.curve.getSpacedPoints(n);
    for (let i = 0; i < n; i++) { this.px[i] = p[i].x; this.pz[i] = p[i].z; }
    for (let i = 0; i < n; i++) { const a = (i + n - 2) % n, b = (i + 2) % n, x = this.px[b] - this.px[a], z = this.pz[b] - this.pz[a], l = Math.hypot(x, z); this.tx[i] = x / l; this.tz[i] = z / l; }
    for (let i = 0; i < n; i++) { const a = (i + n - 6) % n, b = (i + 6) % n; this.kv[i] = Math.asin(clamp(this.tz[a] * this.tx[b] - this.tx[a] * this.tz[b], -1, 1)) / 12; }
    this.raster();
    this.heights();
  }
  private raster() {
    const R = 84;
    for (let i = 0; i < this.n; i++) {
      const cx = this.px[i] - ORG.x, cz = this.pz[i] - ORG.z, x0 = Math.max(0, Math.floor(cx - R)), x1 = Math.min(SIZE - 1, Math.ceil(cx + R)), z0 = Math.max(0, Math.floor(cz - R)), z1 = Math.min(SIZE - 1, Math.ceil(cz + R));
      const thin = i % 4 !== 0;
      for (let z = z0; z <= z1; z++) { const dz = z + 0.5 - cz; if (thin && Math.abs(dz) > 26) continue; for (let x = x0; x <= x1; x++) { const dx = x + 0.5 - cx, d = Math.sqrt(dx * dx + dz * dz), k = z * SIZE + x; if (d < this.dist[k]) { this.dist[k] = d; this.near[k] = i; } } }
    }
  }
  /** Rauschen, das sich über die Rundenlänge schließt. */
  loop(s: number, f: number, seed: number) { const a = (s / this.L) * TAU, r = (this.L * f) / TAU; return noise2(Math.cos(a) * r + seed * 13.7, Math.sin(a) * r - seed * 7.3); }
  private pit(s: number) { const d = Math.abs(((s - this.s0 + this.L * 1.5) % this.L) - this.L / 2); return 1 - smooth(48, 95, d); }
  half(s: number, side: number) { return lerp(21 + this.loop(s, 0.006, 3 + side) * 7, side > 0 ? 34 : 27, this.pit(s)); }
  /** Anteil offener Schluchtabschnitte (0 = Wand, 1 = Hang). */
  open(s: number, side: number) { return smooth(0.22, 0.46, this.loop(s, 0.0095, 21 + side * 4)) * (1 - this.pit(s) * 0.6); }
  wall(s: number, side: number) { return (16 + this.loop(s, 0.007, 9 + side * 3) * 11) * (1 - 0.62 * this.open(s, side)); }
  floor(s: number) { return 6 + this.loop(s, 0.0022, 5) * 7 + this.loop(s, 0.008, 8) * 1.2; }

  private heights() {
    for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) {
      const k = z * SIZE + x, wx = x + 0.5 + ORG.x, wz = z + 0.5 + ORG.z, i = this.near[k], d = this.dist[k];
      const hills = PLATEAU + fbm2(wx * 0.011, wz * 0.011, 4) * 13 + ridged2(wx * 0.0062 + 5, wz * 0.0062, 4) * 15 - 5;
      let h = hills;
      if (i >= 0) {
        const side = (wx - this.px[i]) * this.tz[i] - (wz - this.pz[i]) * this.tx[i] >= 0 ? 1 : -1;
        const w = this.half(i, side), f = this.floor(i), op = this.open(i, side), H = this.wall(i, side);
        const u = clamp(d / w), along = i * 0.05;
        const micro = fbm2(wx * 0.045, wz * 0.045, 4) * 0.62 + noise2(d * 0.16 * side + 3, along) * 0.16 * (1 - u * 0.4);
        const fl = f + micro * lerp(0.75, 1, u) + u * u * 0.9 + smooth(w - 7, w + 1, d) * (0.7 + 0.9 * noise2(wx * 0.12, wz * 0.12));
        const t = smooth(w - 0.5, w + lerp(7.5, 26, op), d);
        const top = f + H + fbm2(wx * 0.03, wz * 0.03, 3) * 2.4;
        h = lerp(lerp(fl, top, t), hills, smooth(w + 14, w + 52, d) * (1 - this.pit(i) * 0.3));
      }
      const e = Math.min(x, z, SIZE - 1 - x, SIZE - 1 - z);
      this.h[k] = lerp(PLATEAU, h, smooth(4, 60, e));
    }
  }
  height(x: number, z: number) {
    const fx = clamp(x - ORG.x - 0.5, 0, SIZE - 1.001), fz = clamp(z - ORG.z - 0.5, 0, SIZE - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * SIZE + i, h = this.h;
    return (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + SIZE] * (1 - u) + h[k + SIZE + 1] * u) * v;
  }
  nearest(x: number, z: number) {
    const i = Math.floor(x - ORG.x), j = Math.floor(z - ORG.z);
    if (i >= 0 && j >= 0 && i < SIZE && j < SIZE) { const n = this.near[j * SIZE + i]; if (n >= 0) return n; }
    let b = 0, bd = 1e9;
    for (let k = 0; k < this.n; k += 3) { const d = (this.px[k] - x) ** 2 + (this.pz[k] - z) ** 2; if (d < bd) { bd = d; b = k; } }
    return b;
  }
  at(s: number) { const i = ((Math.round(s) % this.n) + this.n) % this.n; return { x: this.px[i], z: this.pz[i], tx: this.tx[i], tz: this.tz[i], k: this.kv[i], i }; }
  /** Vorzeichenbehafteter Querabstand (+ = links in Fahrtrichtung). */
  lateral(x: number, z: number, i: number) { return (x - this.px[i]) * this.tz[i] - (z - this.pz[i]) * this.tx[i]; }
}
