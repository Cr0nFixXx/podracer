// ===== Volcanic glass (plan step 2NB, Aschefall-Sprint) =====
// Nearly black, mirror smooth, and it breaks like the bottom of a bottle: every face is a shallow bowl with rings that run away from the point
// where the blow fell. So a face carries that point (`aChip`: x, y, z in the frame of the mesh, w = rings per metre) and the rings are drawn from it.
// The arch over the road is put together from such faces. How it falls, where its blocks land and what they hit stays in setPieces.ts.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { macroTexture } from '../textures';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { attribute, dot, exp, float, fwidth, max, mix, normalLocal, normalWorldGeometry, normalize, positionLocal, positionWorld, sin, smoothstep, texture, transformNormalToView, vec2, vec3 } = TSL;
type V = THREE.Vector3;
const PI = Math.PI, v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

/** `chips` = the mesh has `aChip`; without it (splinters) the rings come from a noise. Ash settles on what faces up. */
export function obsidianSkin(chips = true): THREE.MeshPhysicalNodeMaterial {
  const m = new THREE.MeshPhysicalNodeMaterial({ metalness: 0 }), mac = macroTexture(), P = positionWorld, n = texture(mac, P.xz.add(P.y.mul(0.63)).mul(1 / 11)), f = texture(mac, P.xy.add(P.z.mul(0.47)).mul(1 / 2.9)); m.name = chips ? 'Obsidian' : 'Obsidiansplitter';
  let tilt: typeof n;
  if (chips) {
    const chip = attribute('aChip', 'vec4'), d = positionLocal.sub(chip.xyz), r = max(d.length(), 0.02), out = normalize(d.sub(normalLocal.mul(dot(d, normalLocal))).add(vec3(1e-4, 0, 0)));
    tilt = out.mul(sin(r.mul(chip.w).add(f.r.mul(1.7))).mul(exp(r.mul(-0.34)).mul(0.15).add(0.018)).mul(smoothstep(2, 0.5, fwidth(r.mul(chip.w))))); // (rings; from afar, where they are finer than a pixel, they fade: they had turned into stripes)
  } else tilt = vec3(f.r.sub(0.5), f.g.sub(0.5), f.b.sub(0.5)).mul(0.36);
  m.normalNode = transformNormalToView(normalize(normalLocal.add(tilt)));
  const ash = smoothstep(0.5, 0.86, normalWorldGeometry.y.add(n.r.sub(0.5).mul(0.62)).add(f.g.sub(0.5).mul(0.3))).mul(0.86), band = smoothstep(0.55, 0.75, texture(mac, vec2(P.y.mul(1 / 7).add(n.g.mul(0.35)), 0.31)).r); // (bands of tiny bubbles: a dull grey sheen)
  m.colorNode = mix(mix(vec3(0.0086, 0.0088, 0.0098), vec3(0.021, 0.019, 0.0175), band), vec3(0.118, 0.1145, 0.11).mul(f.r.mul(0.35).add(0.75)), ash); m.roughnessNode = mix(f.b.mul(0.07).add(0.045).add(band.mul(0.1)), float(0.96), ash);
  m.iorNode = float(1.66); m.envMapIntensity = 1.15; return m; // (2NT: with 2.05 every second face threw back the whole sky, the arch looked like foil)
}

/** Faces with a sharp edge between any two of them, each with its own point of impact. */
class Shard {
  readonly pos: number[] = []; readonly nor: number[] = []; readonly chip: number[] = []; readonly uv: number[] = [];
  constructor(private readonly seed: number) {}
  tri(a: V, b: V, c: V) { const k = this.pos.length, u = hash(k, this.seed), w = hash(k, this.seed + 1), at = [a, b, c][Math.floor(u * 3) % 3].clone().lerp([b, c, a][Math.floor(u * 3) % 3], w), flat = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); for (const p of [a, b, c]) { this.pos.push(p.x, p.y, p.z); this.nor.push(flat.x, flat.y, flat.z); this.chip.push(at.x, at.y, at.z, 7 + 9 * hash(k, this.seed + 2)); this.uv.push(p.x / 5, p.y / 5); } }
  /** a triangle knocked off once more: its middle lies `d` m deeper or higher, along its own normal */
  knock(a: V, b: V, c: V, d: number) { const n = b.clone().sub(a).cross(c.clone().sub(a)); if (n.lengthSq() < 1e-8) return; const m = a.clone().add(b).add(c).divideScalar(3).addScaledVector(n.normalize(), d); this.tri(a, b, m); this.tri(b, c, m); this.tri(c, a, m); }
  /** The scar of one blow over a quad (corners in the order the triangle a, b, c turns): a shallow bowl of `n` × `n` cells with a smaller scar in it, smooth in
   *  itself. Nothing moves on its rim, so neighbours fit and the edge between them stays sharp. `d` = metres in its middle, negative = into the glass. */
  scar(a: V, b: V, c: V, e: V, d: number, n: number) {
    const N = c.clone().sub(a).cross(e.clone().sub(b)); if (N.lengthSq() < 1e-8) return; N.normalize(); const key = this.pos.length, h = (i: number) => hash(key + i * 13.7, this.seed + i), cu = 0.25 + 0.5 * h(1), cv = 0.25 + 0.5 * h(2), wide = 0.16 + 0.16 * h(3), deep = d * (0.5 - 1.1 * h(4)), M = n + 1;
    const bump = (u: number, v: number) => { const k = 16 * u * (1 - u) * v * (1 - v), q = Math.max(0, 1 - Math.hypot(u - cu, v - cv) / wide); return d * Math.pow(k, 0.8) + deep * q * q * (3 - 2 * q) * Math.min(1, k * 2.2); };
    const P: V[] = []; for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const u = i / n, v = j / n; P.push(a.clone().lerp(b, u).lerp(e.clone().lerp(c, u), v).addScaledVector(N, bump(u, v))); }
    const Q = P.map((_, k) => { const i = k % M, j = (k - i) / M, x = P[j * M + Math.min(n, i + 1)].clone().sub(P[j * M + Math.max(0, i - 1)]), y = P[Math.min(n, j + 1) * M + i].clone().sub(P[Math.max(0, j - 1) * M + i]), m = x.cross(y); return m.lengthSq() > 1e-12 ? m.normalize() : N; });
    const at = [a, b, c, e][Math.floor(h(5) * 4) % 4].clone().lerp(P[(M * M - 1) >> 1], 0.12), rings = 7 + 9 * h(6), put = (k: number) => { const p = P[k], m = Q[k]; this.pos.push(p.x, p.y, p.z); this.nor.push(m.x, m.y, m.z); this.chip.push(at.x, at.y, at.z, rings); this.uv.push(p.x / 5, p.y / 5); };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * M + i; for (const t of [k, k + 1, k + M + 1, k, k + M + 1, k + M]) put(t); }
  }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('aChip', new THREE.Float32BufferAttribute(this.chip, 4)); return g; }
}
/** Moves a mesh of `Shard` together with its points of impact. */
export function shift(g: THREE.BufferGeometry, by: V): THREE.BufferGeometry { g.translate(by.x, by.y, by.z); const c = g.attributes.aChip; for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) + by.x, c.getY(i) + by.y, c.getZ(i) + by.z); return g; }

const RINGS = 6, CORNERS = 12;
/** soft noise 0 … 1 on a lattice that closes after `turn` cells in y */
const soft = (x: number, y: number, turn: number, seed: number) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, s = f * f * (3 - 2 * f), t = g * g * (3 - 2 * g), at = (p: number, q: number) => hash(p * 3.1 + seed, (((q % turn) + turn) % turn) * 7.7 + seed * 1.3); return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t; };
/** Segment `k` of `segs` of the arch: radius `R` in the plan of the arch (x across, y up and 1.18 as high), `tube` = its thickness. Neighbours share
 *  the ring between them, so the arch is whole until it breaks. No point lies closer to the road than 1.12 × `tube` inside the radius.
 *  (2NT: it had nine corners, flat faces of 3.5 m and looked folded from foil. Now the mass swells softly and every face is a scar with depth.) */
export function glassArch(k: number, segs: number, R: number, tube: number, seed: number, fine = true): THREE.BufferGeometry {
  const s = new Shard(seed + k * 31), per = fine ? RINGS : 3, all = segs * per, cells = fine ? 6 : 3;
  const ring = (n: number): V[] => { const t = n / all, a = t * PI, x = t * segs * 2.1, big = 0.86 + 0.26 * soft(x * 0.8, 0, 1, seed), turn = 0.55 * soft(x * 0.5, 0, 1, seed + 5); return Array.from({ length: CORNERS }, (_, j) => { const w = ((j + 0.55 * (hash(n * 3 + j, seed + 2) - 0.5)) / CORNERS) * PI * 2 + turn, q = tube * big * (0.7 + 0.5 * soft(x, j / 2, CORNERS / 2, seed + 3) + 0.16 * (hash(n * 7 + j, seed + 3) - 0.5)), out = Math.max(-1.1 * tube, Math.min(1.3 * tube, Math.cos(w) * q)); return v3(Math.cos(a) * (R + out), Math.sin(a) * (R + out) * 1.18, Math.sin(w) * q * 1.5); }); };
  for (let n = k * per; n < (k + 1) * per; n++) { const a = ring(n), b = ring(n + 1); for (let j = 0; j < CORNERS; j++) { const e = (j + 1) % CORNERS, up = Math.cos((j / CORNERS) * PI * 2) > 0.1, inner = Math.cos((j / CORNERS) * PI * 2) < -0.5; s.scar(a[j], a[e], b[e], b[j], (inner ? 0.02 : (hash(n * 11 + j, seed + 7) - 0.72) * 0.2) * -tube * (inner ? 1 : -1), cells); if (up && hash(n * 5 + j, seed + 9) > 0.9) s.knock(a[j], a[e], b[e], tube * (0.4 + 0.5 * hash(j, n))); /* (a blade that stands off the back) */ } }
  for (const [n, turn] of [[k * per, -1], [(k + 1) * per, 1]] as const) { const a = ring(n), m = a.reduce((o, p) => o.add(p), v3()).divideScalar(CORNERS), t = (n / all) * PI; m.add(v3(-Math.sin(t) * turn, Math.cos(t) * turn * 1.18, 0).multiplyScalar(tube * 0.16)); for (let j = 0; j < CORNERS; j++) { const e = (j + 1) % CORNERS; if (turn > 0) s.knock(a[j], a[e], m, -tube * 0.05); else s.knock(a[e], a[j], m, -tube * 0.05); } }
  return s.geometry();
}
/** A stand of needles round a foot of the arch: `n` splinters with slanted heads, from `low` up to some `high` m, none further out than `wide` m. */
export function glassStand(n: number, wide: number, low: number, high: number, seed: number): THREE.BufferGeometry {
  const s = new Shard(seed); for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2 + hash(i, seed), core = i % 3 === 0, d = wide * (core ? 0.22 : 0.4 + 0.28 * hash(i, seed + 1)), r = wide * (core ? 0.3 : 0.13 + 0.12 * hash(i, seed + 2)), top = high * (core ? 0.75 + 0.25 * hash(i, seed + 3) : 0.22 + 0.42 * hash(i, seed + 3)), X = Math.cos(a) * d, Z = Math.sin(a) * d, lean = (top - low) * 0.09, C = 5 + (i % 2), at = (j: number, y: number, k: number) => { const w = ((j + 0.5 * hash(j, i + seed)) / C) * PI * 2 + a, q = r * k * (0.8 + 0.4 * hash(j + 9, i + seed)); return v3(Math.min(wide, Math.max(-wide, X + Math.cos(w) * q + Math.cos(a) * lean * ((y - low) / (top - low)))), y, Z + Math.sin(w) * q + Math.sin(a) * lean * ((y - low) / (top - low))); };
    const cut = low + (top - low) * 0.72, lo = Array.from({ length: C }, (_, j) => at(j, low, 1)), mid = Array.from({ length: C }, (_, j) => at(j, cut * (0.86 + 0.2 * hash(j, seed + i)), 0.82)), tip = at(Math.floor(C * hash(i, seed + 4)), top, 0.42);
    for (let j = 0; j < C; j++) { const e = (j + 1) % C; s.knock(lo[j], mid[j], mid[e], r * 0.08); s.knock(lo[j], mid[e], lo[e], -r * 0.05); s.knock(mid[j], tip, mid[e], r * 0.05); }
  } return s.geometry();
}
