// What the eye makes of a compressor at full speed (plan step 3D): between two pictures a blade passes several of its neighbours, the wheel
// turns into a disc of brushed light. The disc is measured on the real blades: as dense as they cover each ring, lying on their front edges.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { attribute, clamp, cos, mix, normalize, sin, transformNormalToView, userData, uv, vec3 } = TSL;

const RINGS = 14, ROUND = 56;
/** Several bare wheels on one shaft (`userData.wheels` of their mesh): place along it from … to, hub, tip. Each one smears on its own. Taken for one
 *  wheel, the veil ran from the front one to the last as a cone of haze over the whole engine. */
export type WheelSpan = [from: number, to: number, hub: number, tip: number];

/** Share of each ring between hub and tip that the blades hide, and how far forward (`side` 1) or back (-1) they reach there. */
export function bladeCover(fan: THREE.BufferGeometry, hub: number, tip: number, side: 1 | -1, RINGS = 14, from = -Infinity, to = Infinity) {
  const p = fan.attributes.position, ix = fan.index, n = ix ? ix.count : p.count, area = new Float64Array(RINGS), edge = new Float64Array(RINGS).fill(-Infinity);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), at = (i: number) => (ix ? ix.getX(i) : i), span = tip - hub;
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(p, at(i)); b.fromBufferAttribute(p, at(i + 1)); c.fromBufferAttribute(p, at(i + 2));
    const flat = Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) / 2; if (!flat) continue;
    // a triangle may span several rings: its area is shared out over a few points inside it
    for (const [u, v, w] of [[1, 1, 1], [4, 1, 1], [1, 4, 1], [1, 1, 4]]) {
      const s = u + v + w, x = (a.x * u + b.x * v + c.x * w) / s, y = (a.y * u + b.y * v + c.y * w) / s, z = (a.z * u + b.z * v + c.z * w) / s, k = Math.floor((Math.hypot(x, y) - hub) / span * RINGS);
      if (k < 0 || k >= RINGS || z < from || z > to) continue; area[k] += flat / 4; edge[k] = Math.max(edge[k], z * side);
    }
  }
  return Array.from(area, (sum, k) => { const r0 = hub + span * k / RINGS, r1 = hub + span * (k + 1) / RINGS; return { r: (r0 + r1) / 2, cover: Math.min(1, sum / 2 / (Math.PI * (r1 * r1 - r0 * r0))), z: Number.isFinite(edge[k]) ? edge[k] * side : 0 }; });
}

/** Disc in front of a wheel (an open one gets a second behind it). Null if there is nothing to blur. */
export function veilGeometry(fan: THREE.BufferGeometry, hub: number, open: boolean): THREE.BufferGeometry | null {
  if (!fan.boundingBox) fan.computeBoundingBox(); const b = fan.boundingBox!, whole = Math.max(b.max.x, b.max.y); if (!(whole > hub * 1.08)) return null;
  const spans = fan.userData.wheels as WheelSpan[] | undefined, all: WheelSpan[] = spans ?? [[-Infinity, Infinity, hub, whole]], RINGS_ = spans ? 6 : RINGS, ROUND_ = spans ? 32 : ROUND;
  const pos: number[] = [], nor: number[] = [], tex: number[] = [], cov: number[] = [], idx: number[] = [];
  for (const [from, to, hub, tip] of all) for (const side of open ? [1, -1] as const : [1] as const) {
    const rings = bladeCover(fan, hub, tip, side, RINGS_, from, to); if (rings.every(r => r.cover < 0.03)) continue;
    const rows = [{ ...rings[0], r: hub }, ...rings, { ...rings[RINGS_ - 1], r: tip * 0.997 }], first = pos.length / 3;
    rows.forEach((row, j) => {
      const soft = j === 0 || j === rows.length - 1 ? 0 : 1, near = [rows[Math.max(0, j - 1)], row, rows[Math.min(rows.length - 1, j + 1)]], z = Math.max(...near.map(q => q.z * side)) * side;
      for (let i = 0; i <= ROUND_; i++) { const w = i / ROUND_ * Math.PI * 2; pos.push(Math.cos(w) * row.r, Math.sin(w) * row.r, z + side * 0.008); nor.push(0, 0, side); tex.push((row.r - hub) / (tip - hub), i / ROUND_); cov.push(row.cover * soft); }
    });
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < ROUND_; i++) {
      const q = first + j * (ROUND_ + 1) + i, r = q + 1, s = q + ROUND_ + 1, t = s + 1; if (side > 0) idx.push(q, s, t, q, t, r); else idx.push(q, t, s, q, r, t);
    }
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); g.setAttribute('aCover', new THREE.Float32BufferAttribute(cov, 1)); g.setIndex(idx);
  return g;
}

/** 0 = single blades, 1 = nothing but the disc. `rate` in rad/s, seen at 60 pictures a second whatever the machine draws. */
export const veilAmount = (rate: number, spin: number, blades: number) => THREE.MathUtils.smoothstep(Math.abs(rate * spin) * blades / (Math.PI * 2 * 60), 0.42, 1.35);

let cache: THREE.MeshStandardNodeMaterial | null = null;
/** One material for all wheels, `userData.veil` says how fast each one turns. */
export function veilMaterial() {
  if (cache) return cache;
  const m = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, metalness: 0.88, roughness: 0.34 });
  const r = uv().x, w = uv().y.mul(Math.PI * 2);
  // brushed rings: what is alike on every blade stays visible, everything else is smeared
  const brush = sin(r.mul(31).add(sin(r.mul(7.3)).mul(2.1))).mul(0.3).add(sin(r.mul(83).add(1.3)).mul(0.16)).add(0.42);
  m.colorNode = mix(vec3(0.17, 0.175, 0.185), vec3(0.4, 0.405, 0.42), clamp(brush, 0, 1));
  // all blades lean the same way, so the disc shines in two opposite sectors
  m.normalNode = transformNormalToView(normalize(vec3(sin(w).mul(-0.62), cos(w).mul(0.62), TSL.normalGeometry.z)));
  m.opacityNode = clamp(attribute('aCover', 'float').mul(userData('veil', 'float')).mul(brush.mul(0.22).add(0.5)), 0, 0.66);
  m.userData.shared = true;
  return cache = m;
}
