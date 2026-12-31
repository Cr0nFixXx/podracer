import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ThemeDef } from './data';
import type { LandmarkFoot } from './landmarks';
import type { TerrainField } from './terrain';
import { blattgleiter, dromak, dunstfalter, firnhorn, gasblase, glaslaeufer, glutfloh, kuestensegler, lastgleiter, laternenqualle, moosruecken, reifmotte, roehrenkrabbe, schneelerche, segelrochen, thermiksegler, walzenmuehle } from './fauna';
import { airRoute, lanePose } from './flightLanes';
import type { TrackData } from './trackBuilder';
import { hide, wear } from './wornSkin';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { abs, attribute, clamp, cos, dot, float, hash, instanceIndex, max, normalView, oneMinus, positionGeometry, positionLocal, positionViewDirection, sin, smoothstep, step, time, vec3, vertexColor } = TSL;

/**
 * Life in the landscape (plan step 2J): the animals of each world and the machines that work there. All are inventions of this game (fauna.ts).
 *  - flocks that soar, two of them beside the track: they sit there and rise when a pod comes,
 *  - herds and giants on foot, swarms on the ground that dash away from the road before the field arrives,
 *  - chains of floating animals, rays that leap out of the surf, sleds, a mill, barges, traffic in the sky.
 * Nothing of it ever comes onto the road: ways are checked against every road edge when they are laid (unit.ts, "life: …").
 * Instanced per kind; the CPU moves instances, the GPU legs, necks and wings.
 */
type Disp = { dispose: () => void }[];
type RGB = [number, number, number];
export interface LifeAudio {
  bird: number; herd: number; crawler: number;
  birdPan?: number; herdPan?: number; crawlerPan?: number;
}
export interface PodPos { pos: THREE.Vector3; dead: number }

const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

/** part with vertex colour + animation channel (0 static, 1/2 leg pairs, 3 neck/head, signed wing weight for birds) */
function part(g: THREE.BufferGeometry, m: THREE.Matrix4 | null, col: RGB, anim: number | ((x: number, y: number, z: number) => number) = 0) {
  const ng = g.index ? g.toNonIndexed() : g; if (ng !== g) g.dispose();
  if (m) ng.applyMatrix4(m);
  if (ng.attributes.uv) ng.deleteAttribute('uv');
  if (!ng.attributes.normal) ng.computeVertexNormals();
  const p = ng.attributes.position as THREE.BufferAttribute; const c = new Float32Array(p.count * 3), a = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) { c[i * 3] = col[0]; c[i * 3 + 1] = col[1]; c[i * 3 + 2] = col[2]; a[i] = typeof anim === 'function' ? anim(p.getX(i), p.getY(i), p.getZ(i)) : anim; }
  ng.setAttribute('color', new THREE.BufferAttribute(c, 3)); ng.setAttribute('aAnim', new THREE.BufferAttribute(a, 1));
  return ng;
}
const merge = (list: THREE.BufferGeometry[]) => { const g = mergeGeometries(list)!; list.forEach(x => x.dispose()); g.computeBoundingSphere(); return g; };

// ------------------------------------------------------------------ models (face +Z), animals and working machines: fauna.ts
function flyer(hullC: RGB) {
  const dark: RGB = [0.1, 0.13, 0.18], glow: RGB = [2.4, 1.6, 0.95];
  return merge([
    part(new THREE.CylinderGeometry(0.5, 1.4, 9, 10), M(0, 0, 0, Math.PI / 2), hullC), part(new THREE.SphereGeometry(0.8, 10, 8), M(0, 0.6, 2.4, 0, 0, 0, 0.8, 0.6, 1.6), dark),
    part(new THREE.BoxGeometry(12, 0.25, 2.8), M(0, -0.2, -1.2), [hullC[0] * 0.85, hullC[1] * 0.85, hullC[2] * 0.85]), part(new THREE.BoxGeometry(0.2, 2.2, 2.0), M(0, 1.2, -3.6), hullC),
    part(new THREE.CircleGeometry(1.1, 12), M(0, 0, -4.55, 0, Math.PI), glow),
  ]);
}
function barge() {
  return merge([part(new THREE.BoxGeometry(5, 1.2, 14), M(0, 0.6, 0), [0.5, 0.46, 0.42]), part(new THREE.BoxGeometry(3.5, 2.2, 4), M(0, 2.3, -3), [0.86, 0.82, 0.75]), part(new THREE.CylinderGeometry(0.12, 0.12, 5), M(0, 4.6, -3), [0.4, 0.4, 0.4]), part(new THREE.SphereGeometry(0.25, 8, 6), M(0, 7.2, -3), [2.2, 0.6, 0.4])]);
}

// ------------------------------------------------------------------ materials
export function lifeMat(kind: 'walker' | 'bird' | 'hover' | 'static' | 'veil', o: { /** length of the body, m: how large the folds of the hide or the streaks on a machine are */ size?: number; speed?: number; hip?: number; amp?: number; soar?: boolean; neckBase?: number; side?: THREE.Side } = {}) {
  const mat = new THREE.MeshStandardNodeMaterial({ vertexColors: true, side: o.side ?? THREE.FrontSide }); mat.roughness = 0.8; mat.metalness = 0.05;
  const a = attribute('aAnim', 'float'); const ph = hash(instanceIndex).mul(6.2832);
  if (o.size) { if (kind === 'walker') hide(mat, o.size); else if (kind === 'bird') hide(mat, o.size, 0.4); else if (kind !== 'veil') wear(mat, o.size); }
  if (kind === 'walker') {
    const hip = o.hip ?? 1.55; const tt = time.mul(o.speed ?? 3).add(ph); const legW = clamp(oneMinus(positionGeometry.y.div(hip)), 0, 1);
    const isA = step(0.5, a).mul(step(a, 1.5)), isB = step(1.5, a).mul(step(a, 2.5)), isN = step(2.5, a);
    const lift = max(sin(tt), 0).mul(isA).add(max(sin(tt.add(Math.PI)), 0).mul(isB)).mul(legW).mul(o.amp ?? 0.3);
    const nW = clamp(positionGeometry.y.sub(o.neckBase ?? 8).div(9), 0, 1).mul(isN);
    const stride = cos(tt).mul(isA).add(cos(tt.add(Math.PI)).mul(isB)).mul(legW).mul((o.amp ?? 0.3) * -1.1); // (a foot swings forward while it is up)
    mat.positionNode = positionLocal.add(vec3(sin(tt.mul(0.23)).mul(nW).mul(0.1 * hip), lift.add(sin(tt.mul(2)).mul(0.02 * hip)), cos(tt.mul(0.19)).mul(nW).mul(0.07 * hip).add(stride)));
  } else if (kind === 'bird') {
    const gate = o.soar ? smoothstep(-0.3, 0.5, sin(time.mul(0.55).add(ph))).mul(0.85).add(0.15) : float(1);
    mat.positionNode = positionLocal.add(vec3(0, sin(time.mul(o.speed ?? 10).add(ph.mul(3))).mul(abs(a)).mul(o.amp ?? 0.5).mul(gate), 0));
  } else if (kind === 'hover') mat.positionNode = positionLocal.add(vec3(0, sin(time.mul(2.1).add(ph)).mul(o.amp ?? 0.12), 0));
  mat.emissiveNode = max(vertexColor().sub(1.0), 0.0).mul(1.3);
  if (kind === 'veil') { // (thin skin: clear in the middle, dense at the rim, a little light of its own)
    const rim = oneMinus(abs(dot(normalView, positionViewDirection))); mat.transparent = true; mat.depthWrite = false; mat.roughness = 0.35;
    mat.opacityNode = clamp(rim.mul(rim).mul(0.75).add(0.3), 0, 0.92); mat.emissiveNode = vertexColor().mul(rim.mul(0.22).add(0.05)).add(max(vertexColor().sub(1.0), 0.0).mul(1.3));
    const pulse = sin(time.mul(1.5).add(ph)).mul(0.06), low = clamp(positionGeometry.y.negate().sub(0.4), 0, 2); mat.positionNode = positionLocal.mul(vec3(pulse.add(1), pulse.negate().mul(0.8).add(1), pulse.add(1))).add(vec3(sin(time.mul(0.9).add(ph).add(low)).mul(low).mul(0.16), 0, cos(time.mul(0.7).add(ph).add(low)).mul(low).mul(0.16)));
  }
  return mat;
}

type Model = () => THREE.BufferGeometry;
interface LifeCfg {
  birds?: { kind: Model; name: string; flocks: number; size: number; span: number; soar: boolean; alt: [number, number]; /** flocks that sit beside the road (2) and how near a pod may come before they go up, m (130) */ sit?: number; shy?: number };
  herds?: { kind: Model; name: string; n: number; size: number; scale: number; hip: number; neck: number; pace: number };
  giants?: { kind: Model; name: string; n: number; hip: number };
  /** small ones on the ground beside the road; `hop` = height of a leap, m */ swarm?: { kind: Model; name: string; groups: number; size: number; hop?: number };
  /** floating animals one behind the other; `sea` = under the surface */ chains?: { kind: Model; name: string; n: number; links: number; gap: number; alt: [number, number]; sea?: boolean };
  /** out of the water in an arc, along the track */ leap?: { kind: Model; name: string; n: number };
  sleds?: number; mills?: number; flyers?: number; barges?: number; patrol?: boolean;
}
export const LIFE: Record<string, LifeCfg> = {
  desert: { birds: { kind: () => thermiksegler('#4a3a30', '#c08a52'), name: 'Thermiksegler', flocks: 4, size: 6, span: 1.7, soar: true, alt: [30, 110] }, herds: { kind: () => dromak(), name: 'Dromak', n: 3, size: 7, scale: 1, hip: 2.9, neck: 3.6, pace: 2.3 }, swarm: { kind: glaslaeufer, name: 'Glasläufer', groups: 5, size: 20 }, sleds: 4, mills: 1, flyers: 3 },
  ice: { birds: { kind: schneelerche, name: 'Schneelerche', flocks: 4, size: 14, span: 0.62, soar: false, alt: [20, 70] }, herds: { kind: firnhorn, name: 'Firnhorn', n: 3, size: 6, scale: 1.1, hip: 1.25, neck: 1.6, pace: 2.6 }, sleds: 3, flyers: 2 },
  jungle: { birds: { kind: blattgleiter, name: 'Blattgleiter', flocks: 6, size: 12, span: 0.85, soar: true, alt: [18, 60], sit: 10, shy: 300 }, giants: { kind: moosruecken, name: 'Moosrücken', n: 5, hip: 4 }, flyers: 2 },
  malastare: { birds: { kind: dunstfalter, name: 'Dunstfalter', flocks: 3, size: 10, span: 0.85, soar: false, alt: [20, 80] }, chains: { kind: gasblase, name: 'Gasblase', n: 7, links: 6, gap: 3.4, alt: [7, 24] }, swarm: { kind: roehrenkrabbe, name: 'Röhrenkrabbe', groups: 4, size: 14 }, sleds: 3, flyers: 3 },
  lava: { birds: { kind: () => thermiksegler('#1c1614', '#c4501c'), name: 'Aschesegler', flocks: 3, size: 6, span: 1.7, soar: true, alt: [40, 140] }, swarm: { kind: glutfloh, name: 'Glutfloh', groups: 6, size: 18, hop: 1.5 }, flyers: 3 },
  crystal: { birds: { kind: reifmotte, name: 'Reifmotte', flocks: 6, size: 16, span: 0.4, soar: false, alt: [8, 30] }, flyers: 2 },
  aquilaris: { birds: { kind: kuestensegler, name: 'Küstensegler', flocks: 5, size: 8, span: 1.15, soar: true, alt: [15, 70] }, leap: { kind: segelrochen, name: 'Segelrochen', n: 16 }, chains: { kind: laternenqualle, name: 'Laternenqualle', n: 8, links: 7, gap: 2.6, alt: [0, 0], sea: true }, barges: 5, flyers: 3 },
  oovo: { flyers: 6, patrol: true }, // (no air, no animals)
};
LIFE.mesa = { ...LIFE.desert, birds: { ...LIFE.desert.birds!, kind: () => thermiksegler('#5a2f24', '#d9a05e') }, herds: { ...LIFE.desert.herds!, kind: () => dromak('#8a5a44', '#c79a3c') } };

export function buildLife(
  td: TrackData, theme: ThemeDef, field: TerrainField & { /** a liquid basin lies here */ wet?: (x: number, z: number) => boolean }, waterY: number,
  rng: () => number, group: THREE.Group, disp: Disp, detail: number,
  landmarks: LandmarkFoot[] = [],
) {
  const cfg = LIFE[theme.id];
  const ups: ((t: number, dt: number, pods?: PodPos[]) => void)[] = [];
  const birdSpots: { x: number; y: number; z: number }[] = [];
  const herdSpots: { x: number; z: number }[] = [];
  const crawlerSpots: { x: number; z: number }[] = [];
  let lastT = -1, frame = 0;

  const update = (t: number, pods?: PodPos[]) => {
    const dt = lastT < 0 ? 0 : Math.min(0.1, Math.max(0, t - lastT));
    lastT = t; frame++;
    for (const f of ups) f(t, dt, pods);
  };
  const nearAudio = (pos: THREE.Vector3, out: LifeAudio, right?: THREE.Vector3) => {
    for (const [spots, key, pan, max] of sources) {
      let closest: number = max, side = 0;
      for (const spot of spots) {
        const x = spot.x - pos.x, z = spot.z - pos.z, d = Math.hypot(x, z);
        if (d >= closest) continue;
        closest = d; side = right ? 0.84 * (x * right.x + z * right.z) / Math.max(d, 4) : 0;
      }
      out[key] = 1 - closest / max; out[pan] = side;
    }
  };
  const sources = [[birdSpots, 'bird', 'birdPan', 360], [herdSpots, 'herd', 'herdPan', 280],
    [crawlerSpots, 'crawler', 'crawlerPan', 450]] as const;
  if (!cfg) return { update, nearAudio, count: 0 };

  const S = td.main.samples, N = S.length;
  const tm = new THREE.Matrix4(), tq = new THREE.Quaternion(), te = new THREE.Euler(0, 0, 0, 'YXZ'), tv = new THREE.Vector3(), ts = new THREE.Vector3();
  const setM = (im: THREE.InstancedMesh, i: number, x: number, y: number, z: number, yaw: number, pitch: number, roll: number, s: number, sx = s) => {
    te.set(pitch, yaw, roll); tq.setFromEuler(te); im.setMatrixAt(i, tm.compose(tv.set(x, y, z), tq, ts.set(sx, s, s)));
  };
  const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number, shadow: boolean, name = '') => {
    const im = new THREE.InstancedMesh(geo, mat, n); im.name = name; im.frustumCulled = false; im.castShadow = shadow; im.receiveShadow = true; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < n; i++) im.setColorAt(i, new THREE.Color().setScalar(0.82 + rng() * 0.3));
    group.add(im); disp.push(geo, mat); return im;
  };
  /** Push a ground point smoothly outside any overlapping landmark footprint */
  const pushFromLandmarks = (x: number, z: number, pad: number): [number, number] => {
    for (const lm of landmarks) {
      const dx = x - lm.x, dz = z - lm.z, minR = lm.r + pad;
      const d2 = dx * dx + dz * dz;
      if (d2 < minR * minR) {
        const d = Math.sqrt(d2) || 1;
        x = lm.x + (dx / d) * minR; z = lm.z + (dz / d) * minR;
      }
    }
    return [x, z];
  };
  /** Open ground circle avoiding EVERY road, water body AND landmark footprint (TODO §2.2) */
  const openCircle = (minD: number, maxD: number, R: number, clear: number, landPad = 18) => {
    for (let t = 0; t < 80; t++) {
      const s = S[Math.floor(rng() * N)]; const side = rng() < 0.5 ? -1 : 1; const d = minD + rng() * (maxD - minD);
      const x = s.x + s.rx * side * (s.hw + d + R), z = s.z + s.rz * side * (s.hw + d + R);
      let ok = true;
      for (const lm of landmarks) {
        const cd = Math.hypot(x - lm.x, z - lm.z);
        // Circle rim at distance R from (x,z) must not intersect disk of radius (lm.r + landPad)
        if (Math.abs(cd - R) < lm.r + landPad) { ok = false; break; }
      }
      for (let k = 0; k < 14 && ok; k++) {
        const a = (k / 14) * Math.PI * 2; const px = x + Math.cos(a) * R, pz = z + Math.sin(a) * R;
        if (field.distToTrack(px, pz) < clear || field.heightAt(px, pz) < waterY + 1 || field.wet?.(px, pz)) ok = false;
      }
      if (ok) return { x, z };
    }
    return null;
  };
  let count = 0;

  // ---- birds: soaring flocks + rock-perching birds that land & launch when pods rush past (TODO §2.3) ----
  if (cfg.birds) {
    const B = cfg.birds;
    interface Flock { x: number; z: number; y: number; perchY: number; canPerch: boolean; flight: number; cycle: number; r: number; w: number; n: number; off: number[] }
    const flocks: Flock[] = [];
    const sit = Math.max(2, Math.round((B.sit ?? 2) * Math.min(1, detail))), shy = (B.shy ?? 130) ** 2, nFlocks = Math.max(2, Math.round((B.flocks + 1) * detail)) + sit - 2;
    for (let f = 0; f < nFlocks; f++) {
      const canPerch = f >= nFlocks - sit; // roadside flocks land & startle into flight!
      // (a place beside one stretch can lie on another one: a flock used to sit down in the middle of the road)
      let x = 0, z = 0; for (let t = 0; t < 60; t++) { const s = S[Math.floor(rng() * N)], side = rng() < 0.5 ? -1 : 1, d = canPerch ? 14 + rng() * 48 : 30 + rng() * 380; x = s.x + s.rx * side * (s.hw + d); z = s.z + s.rz * side * (s.hw + d); if (field.edgeDist(x, z) >= 14 && (!canPerch || !B.sit || field.heightAt(x, z) > s.y - 3 /* (not in the bed of a river) */)) break; }
      const gy = Math.max(field.heightAt(x, z), waterY + 0.5);
      // a flock that sits beside the road turns on its own side of it; one that turns above a road stays well over the pods
      const wide = canPerch ? 16 + rng() * 22 : 18 + rng() * 70, r = canPerch ? Math.max(5, Math.min(wide, (field.edgeDist(x, z) - 5) / 1.2)) : wide;
      const speed = B.soar ? 9 + rng() * 5 : 12 + rng() * 6;
      let flyY = gy + B.alt[0] + rng() * (B.alt[1] - B.alt[0]);
      if (!canPerch) for (let q = 0; q < 24; q++) for (const k of [0.6, 1, 1.4]) { const px = x + Math.cos(q * 0.262) * r * k, pz = z + Math.sin(q * 0.262) * r * k; if (field.edgeDist(px, pz) < 12) flyY = Math.max(flyY, field.nearest(px, pz).s.y + 36); }
      flocks.push({ x, z, y: flyY, perchY: gy + 0.55, canPerch, flight: canPerch ? 0 : 1, cycle: rng() * 20, r, w: (speed / r) * (rng() < 0.5 ? -1 : 1), n: B.size, off: Array.from({ length: B.size * 3 }, () => rng()) });
      birdSpots.push({ x, y: flyY, z });
    }
    const n = flocks.reduce((a, f) => a + f.n, 0);
    const im = inst(B.kind(), lifeMat('bird', { size: B.span, speed: B.soar ? 7 : 13, amp: B.span * 0.45, soar: B.soar }), n, false, B.name);
    ups.push((t, dt, pods) => {
      let i = 0;
      for (let fi = 0; fi < flocks.length; fi++) {
        const f = flocks[fi];
        if (f.canPerch) {
          // Periodic natural take-off/landing cycle + instant startle when any pod roars within 130 m!
          let startled = Math.sin(t * 0.22 + f.cycle) > 0.35;
          if (pods && !startled) {
            for (const p of pods) if (p.dead <= 0 && (p.pos.x - f.x) ** 2 + (p.pos.z - f.z) ** 2 < shy) { startled = true; break; }
          }
          const goal = startled ? 1 : 0;
          f.flight += (goal - f.flight) * Math.min(1, dt * (startled ? 1.4 : 0.45));
        }
        const fl = f.flight; const dir = f.w > 0 ? 1 : -1;
        for (let k = 0; k < f.n; k++) {
          const o = f.off;
          // Perched position clustered on rocky outcrop vs soaring spiral in the sky
          const px = f.x + (o[k * 3] - 0.5) * 9, pz = f.z + (o[k * 3 + 1] - 0.5) * 9;
          const a = f.w * t + o[k * 3] * (B.soar ? 6.28 : 1.6);
          const rr = f.r * (B.soar ? 0.6 + o[k * 3 + 1] * 0.8 : 0.82 + o[k * 3 + 1] * 0.32);
          const fx = f.x + Math.cos(a) * rr, fz = f.z + Math.sin(a) * rr;
          const fy = f.y + Math.sin(t * 0.4 + o[k * 3 + 2] * 6) * 4 + o[k * 3 + 2] * 10;
          const x = px + (fx - px) * fl, z = pz + (fz - pz) * fl, y = f.perchY + (fy - f.perchY) * Math.pow(fl, 0.75);
          const yaw = Math.atan2(-Math.sin(a) * dir, Math.cos(a) * dir);
          // Fold wings tight (sx = 0.2) when perched on rocks, spread full (sx = 1) in flight!
          setM(im, i++, x, y, z, yaw, fl > 0.1 && fl < 0.85 ? -0.22 : 0, -dir * (B.soar ? 0.35 : 0.2) * fl, 1, 0.2 + 0.8 * fl);
        }
        birdSpots[fi].x = f.x; birdSpots[fi].z = f.z;
      }
      im.instanceMatrix.needsUpdate = true;
    });
    count += n;
  }

  // ---- herds: flee from nearby racing pods + steer around landmarks (TODO §2.2, §2.3) ----
  if (cfg.herds) {
    const H = cfg.herds;
    interface Herd { cx: number; cz: number; r: number; a: number; w: number; flee: number; fx: number; fz: number; m: { ox: number; oz: number; y: number; s: number; ph: number }[] }
    const herds: Herd[] = [];
    for (let h = 0; h < Math.max(1, Math.round(H.n * detail)); h++) {
      const r = 46 + rng() * 105; const c = openCircle(28, 480, r + 18, 22, 22); if (!c) continue;
      const m = Array.from({ length: H.size }, () => ({ ox: (rng() - 0.5) * 22, oz: (rng() - 0.5) * 26, y: 0, s: H.scale * (0.8 + rng() * 0.4), ph: rng() * 6 }));
      herds.push({ cx: c.x, cz: c.z, r, a: rng() * 6.28, w: ((1.2 + rng() * 0.8) / r) * (rng() < 0.5 ? -1 : 1), flee: 0, fx: 0, fz: 0, m });
      herdSpots.push({ x: c.x, z: c.z });
    }
    const n = herds.reduce((a, h) => a + h.m.length, 0);
    if (n) {
      const im = inst(H.kind(), lifeMat('walker', { size: H.hip * 2, speed: H.pace, hip: H.hip, amp: H.hip * 0.17, neckBase: H.neck }), n, true, H.name);
      herds.forEach(h => h.m.forEach(mm => { mm.y = field.heightAt(h.cx + Math.cos(h.a) * h.r, h.cz + Math.sin(h.a) * h.r); }));
      ups.push((t, dt, pods) => {
        let i = 0;
        herds.forEach((h, hi) => {
          const baseX = h.cx + Math.cos(h.a) * h.r, baseZ = h.cz + Math.sin(h.a) * h.r;
          // Startle & flee outward when a pod screams past within 125 m!
          if (pods && dt > 0) {
            let nearD = 125, px = 0, pz = 0;
            for (const p of pods) {
              if (p.dead > 0) continue;
              const d = Math.hypot(baseX + h.fx - p.pos.x, baseZ + h.fz - p.pos.z);
              if (d < nearD) { nearD = d; px = p.pos.x; pz = p.pos.z; }
            }
            if (nearD < 125) {
              const boost = 1 - nearD / 125;
              h.flee = Math.min(1, h.flee + dt * 3.5);
              let dx = (baseX + h.fx) - px, dz = (baseZ + h.fz) - pz; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
              const nx = h.fx + dx * dt * (6 + boost * 10), nz = h.fz + dz * dt * (6 + boost * 10);
              // Only flee onto safe non-road ground
              if (field.distToTrack(baseX + nx, baseZ + nz) > 20 && Math.hypot(nx, nz) < 42) { h.fx = nx; h.fz = nz; }
            } else {
              h.flee = Math.max(0, h.flee - dt * 0.35);
              h.fx *= Math.exp(-dt * 0.25); h.fz *= Math.exp(-dt * 0.25);
            }
          }
          h.a += h.w * (1 + h.flee * 2.1) * dt;
          const hx = h.cx + Math.cos(h.a) * h.r + h.fx, hz = h.cz + Math.sin(h.a) * h.r + h.fz;
          herdSpots[hi].x = hx; herdSpots[hi].z = hz;
          const dir = h.w > 0 ? 1 : -1;
          const fwdX = -Math.sin(h.a) * dir, fwdZ = Math.cos(h.a) * dir; const yaw = Math.atan2(fwdX, fwdZ);
          const spread = 1 + h.flee * 0.35;
          h.m.forEach((mm, k) => {
            const [x, z] = pushFromLandmarks(hx + fwdZ * mm.ox * spread + fwdX * mm.oz * spread, hz - fwdX * mm.ox * spread + fwdZ * mm.oz * spread, 8);
            if ((frame + k) % 2 === 0) mm.y = field.heightAt(x, z); // (every eighth frame was too seldom: on a steep slope they were up to 0.7 m off)
            const bounce = h.flee * Math.abs(Math.sin(t * 7.5 + mm.ph)) * 0.25;
            setM(im, i++, x, mm.y - 0.05 + bounce, z, yaw + Math.sin(t * (0.2 + h.flee) + mm.ph) * 0.25, 0, 0, mm.s);
          });
        });
        im.instanceMatrix.needsUpdate = true;
      });
      count += n;
    }
  }

  // ---- long-necked giants (avoid landmarks + feed herd audio) ----
  if (cfg.giants) {
    const G: { cx: number; cz: number; r: number; a: number; w: number; y: number; s: number; spotIdx: number }[] = [];
    for (let k = 0; k < Math.max(1, Math.round(cfg.giants.n * detail)); k++) {
      const r = 70 + rng() * 140; const c = openCircle(90, 620, r + 20, 34, 28);
      if (c) { G.push({ cx: c.x, cz: c.z, r, a: rng() * 6.28, w: ((0.9 + rng() * 0.5) / r) * (rng() < 0.5 ? -1 : 1), y: 0, s: 0.9 + rng() * 0.4, spotIdx: herdSpots.length }); herdSpots.push({ x: c.x, z: c.z }); }
    }
    if (G.length) {
      const im = inst(cfg.giants.kind(), lifeMat('walker', { size: cfg.giants.hip * 2.6, speed: 1.0, hip: cfg.giants.hip, amp: 0.6, neckBase: 30 }), G.length, true, cfg.giants.name);
      ups.push((_t, dt) => {
        G.forEach((g, i) => {
          g.a += g.w * dt;
          const [x, z] = pushFromLandmarks(g.cx + Math.cos(g.a) * g.r, g.cz + Math.sin(g.a) * g.r, 16);
          herdSpots[g.spotIdx].x = x; herdSpots[g.spotIdx].z = z;
          const dir = g.w > 0 ? 1 : -1;
          if ((frame + i) % 3 === 0 || g.y === 0) g.y = field.heightAt(x, z);
          setM(im, i, x, g.y - 0.2, z, Math.atan2(-Math.sin(g.a) * dir, Math.cos(g.a) * dir), 0, 0, g.s);
        });
        im.instanceMatrix.needsUpdate = true;
      });
      count += G.length;
    }
  }

  // ---- ground vehicles: crawlers & landspeeders (cleanly deflect around landmarks!) ----
  const ground = (n: number, model: THREE.BufferGeometry, mat: THREE.Material, R: [number, number], v: [number, number], hover: number, minD: number, maxD: number, shadow: boolean, every: number, trackSpots?: { x: number; z: number }[]) => {
    const L: { cx: number; cz: number; r: number; a: number; w: number; y: number; px: number; pz: number }[] = [];
    for (let k = 0; k < n; k++) {
      const r = R[0] + rng() * (R[1] - R[0]); const c = openCircle(minD, maxD, r + 12, 16, 26);
      if (c) { L.push({ cx: c.x, cz: c.z, r, a: rng() * 6.28, w: ((v[0] + rng() * (v[1] - v[0])) / r) * (rng() < 0.5 ? -1 : 1), y: 0, px: 0, pz: 0 }); if (trackSpots) trackSpots.push({ x: c.x, z: c.z }); }
    }
    if (!L.length) { model.dispose(); mat.dispose(); return; }
    const im = inst(model, mat, L.length, shadow);
    ups.push((_t, dt) => {
      L.forEach((o, i) => {
        o.a += o.w * dt;
        const [x, z] = pushFromLandmarks(o.cx + Math.cos(o.a) * o.r, o.cz + Math.sin(o.a) * o.r, 20);
        if (trackSpots) { trackSpots[i].x = x; trackSpots[i].z = z; }
        const dir = o.w > 0 ? 1 : -1;
        const yaw = (dt > 0 && (o.px !== 0 || o.pz !== 0) && Math.hypot(x - o.px, z - o.pz) > 0.02)
          ? Math.atan2(x - o.px, z - o.pz) : Math.atan2(-Math.sin(o.a) * dir, Math.cos(o.a) * dir);
        o.px = x; o.pz = z;
        if ((frame + i) % every === 0 || o.y === 0) { const ny = field.heightAt(x, z); o.y = o.y === 0 ? ny : o.y + (ny - o.y) * 0.5; }
        setM(im, i, x, o.y + hover, z, yaw, 0, -dir * Math.min(0.35, Math.abs(o.w) * o.r * 0.006), 1);
      });
      im.instanceMatrix.needsUpdate = true;
    });
    count += L.length;
  };
  if (cfg.mills) ground(cfg.mills, walzenmuehle(), lifeMat('static', { size: 24 }), [240, 480], [2.2, 3.2], 0, 240, 820, false, 16, crawlerSpots);
  if (cfg.sleds) ground(Math.round(cfg.sleds * detail), lastgleiter(), lifeMat('hover', { size: 4, amp: 0.15 }), [140, 380], [32, 52], 1.3, 60, 600, false, 4);

  // ---- swarms on the ground: they sit beside the road and are gone when the field comes, later they trickle back ----
  if (cfg.swarm) {
    const W = cfg.swarm, OFF = 5, STOPS = 4;
    interface One { way: number[]; late: number; ph: number; s: number; yaw: number; k: number }
    const groups: { x: number; z: number; alarm: number; m: One[] }[] = [];
    for (let t = 0; t < 400 && groups.length < Math.max(2, Math.round(W.groups * detail)); t++) {
      const q = S[Math.floor(rng() * N)], side = rng() < 0.5 ? -1 : 1, d = 10 + rng() * 18, x = q.x + q.rx * side * (q.hw + d), z = q.z + q.rz * side * (q.hw + d); if (q.gap || q.roof > 0 || q.bridge || field.edgeDist(x, z) < OFF + 3 || groups.some(g => Math.hypot(g.x - x, g.z - z) < 260)) continue;
      const m: One[] = [];
      for (let k = 0; k < W.size * 3 && m.length < W.size; k++) {
        const hx = x + (rng() - 0.5) * 11, hz = z + (rng() - 0.5) * 11, run = 11 + rng() * 14, along = (rng() - 0.5) * 16, ex = hx + q.rx * side * run + q.tx * along, ez = hz + q.rz * side * run + q.tz * along, way: number[] = []; let ok = true;
        for (let j = 0; j <= STOPS && ok; j++) { const px = hx + (ex - hx) * j / STOPS, pz = hz + (ez - hz) * j / STOPS, y = field.heightAt(px, pz); if (field.edgeDist(px, pz) < OFF || field.wet?.(px, pz) || y < waterY + 0.4 || (j && Math.abs(y - way[j * 3 - 2]) > run / STOPS)) ok = false; way.push(px, y, pz); }
        if (ok) m.push({ way, late: rng() * 0.45, ph: rng() * 6.28, s: 0.8 + rng() * 0.5, yaw: rng() * 6.28, k: 0 });
      }
      if (m.length > W.size / 3) groups.push({ x, z, alarm: 0, m });
    }
    const n = groups.reduce((a, g) => a + g.m.length, 0);
    if (n) {
      const im = inst(W.kind(), lifeMat('walker', { size: 0.5, speed: 24, hip: 0.16, amp: 0.05, neckBase: 9 }), n, false, W.name);
      ups.push((t, dt, pods) => {
        let i = 0;
        for (const g of groups) {
          let near = false; if (pods) for (const p of pods) if (p.dead <= 0 && (p.pos.x - g.x) ** 2 + (p.pos.z - g.z) ** 2 < 95 * 95) { near = true; break; }
          g.alarm = near ? Math.min(1.45, g.alarm + dt * 1.25) : Math.max(0, g.alarm - dt * 0.09);
          for (const o of g.m) {
            const a = Math.min(1, Math.max(0, g.alarm - o.late)), goal = a * a * (3 - 2 * a), was = o.k; o.k += Math.max(-dt * 0.35, Math.min(dt * 1.9, goal - o.k)); const moving = Math.abs(o.k - was) > 1e-5, f = Math.min(STOPS - 1e-4, o.k * STOPS), j = Math.floor(f), u = f - j, w = o.way, at = (c: number) => w[j * 3 + c] + (w[j * 3 + 3 + c] - w[j * 3 + c]) * u;
            // at rest: now and then a dash of a hand's breadth and a new direction
            const beat = Math.sin(t * 0.7 + o.ph) > 0.86, yaw = moving ? Math.atan2((w[12] - w[0]) * (o.k > was ? 1 : -1), (w[14] - w[2]) * (o.k > was ? 1 : -1)) : o.yaw + (beat ? Math.sin(t * 5 + o.ph) : 0); if (moving) o.yaw = yaw;
            const hop = W.hop ? Math.abs(Math.sin(t * (moving ? 6.5 : 2.1) + o.ph)) ** (moving ? 1 : 6) * W.hop * (moving ? 1 : 0.55) : 0;
            setM(im, i++, at(0), at(1) + 0.02 + hop, at(2), yaw, hop > 0.1 ? -0.35 * Math.cos(t * 6.5 + o.ph) : 0, 0, o.s);
          }
        }
        im.instanceMatrix.needsUpdate = true;
      });
      count += n;
    }
  }

  // ---- chains of floating animals: over the land, or under the surface of the sea ----
  if (cfg.chains && (!cfg.chains.sea || waterY > -1e8)) {
    const K = cfg.chains; const L: { x: number; z: number; r: number; w: number; a: number; y: number; base: number }[] = [];
    for (let t = 0; t < 500 && L.length < Math.max(2, Math.round(K.n * detail)); t++) {
      const q = S[Math.floor(rng() * N)], side = rng() < 0.5 ? -1 : 1, r = K.sea ? 9 + rng() * 14 : 16 + rng() * 34, d = r + 14 + rng() * (K.sea ? 60 : 120), x = q.x + q.rx * side * (q.hw + d), z = q.z + q.rz * side * (q.hw + d); let ok = true, top = -1e9;
      for (let k = 0; k < 20 && ok; k++) { const px = x + Math.cos(k * 0.314) * r, pz = z + Math.sin(k * 0.314) * r, y = field.heightAt(px, pz); top = Math.max(top, y); if (field.edgeDist(px, pz) < 9 || (K.sea ? y > waterY - 2.6 : y < waterY)) ok = false; for (const lm of landmarks) if (Math.hypot(px - lm.x, pz - lm.z) < lm.r + 4) ok = false; }
      if (ok) L.push({ x, z, r, w: (0.7 + rng() * 0.5) / r * (rng() < 0.5 ? -1 : 1), a: rng() * 6.28, y: K.sea ? waterY - 0.75 : top + K.alt[0] + rng() * (K.alt[1] - K.alt[0]), base: rng() * 6.28 });
    }
    if (L.length) {
      const im = inst(K.kind(), lifeMat('veil'), L.length * K.links, false, K.name); im.renderOrder = 2;
      ups.push((t, dt) => { let i = 0; for (const o of L) { o.a += o.w * dt; const dir = o.w > 0 ? 1 : -1; for (let k = 0; k < K.links; k++) { const a = o.a - dir * k * K.gap / o.r; setM(im, i++, o.x + Math.cos(a) * o.r, o.y + Math.sin(t * 0.5 + o.base + k * 0.7) * (K.sea ? 0.3 : 1.1), o.z + Math.sin(a) * o.r, -a, 0, 0, 0.7 + 0.5 * Math.abs(Math.sin(o.base + k * 1.9))); } } im.instanceMatrix.needsUpdate = true; });
      count += L.length * K.links;
    }
  }

  // ---- rays that leap out of the surf beside the track ----
  if (cfg.leap && waterY > -1e8) {
    const L: { x: number; z: number; dx: number; dz: number; every: number; off: number; far: number; high: number }[] = [];
    for (let t = 0; t < 700 && L.length < Math.max(3, Math.round(cfg.leap.n * detail)); t++) {
      const q = S[Math.floor(rng() * N)], side = rng() < 0.5 ? -1 : 1, d = 12 + rng() * 55, x = q.x + q.rx * side * (q.hw + d), z = q.z + q.rz * side * (q.hw + d), far = 7 + rng() * 6; let ok = true;
      for (const k of [-0.6, 0, 0.5, 1, 1.6]) { const px = x + q.tx * far * k, pz = z + q.tz * far * k; if (field.edgeDist(px, pz) < 8 || field.heightAt(px, pz) > waterY - 1.6) ok = false; }
      if (ok) L.push({ x, z, dx: q.tx, dz: q.tz, every: 6 + rng() * 7, off: rng() * 13, far, high: 2.6 + rng() * 2.6 });
    }
    if (L.length) {
      const im = inst(cfg.leap.kind(), lifeMat('bird', { size: 3, speed: 5, amp: 0.45 }), L.length, true, cfg.leap.name);
      ups.push(t => { L.forEach((o, i) => { const u = ((t + o.off) % o.every) / 1.7, up = u < 1 ? 4 * u * (1 - u) : 0, k = Math.min(1.25, u); setM(im, i, o.x + o.dx * o.far * k, u < 1.25 ? waterY - 0.8 + up * (o.high + 0.8) - Math.max(0, u - 1) * 9 : waterY - 3.4, o.z + o.dz * o.far * k, Math.atan2(o.dx, o.dz), u < 1.25 ? -1.1 * (1 - 2 * Math.min(1, u)) : 0, Math.sin(o.off * 9) * 0.35, 0.8 + 0.4 * Math.abs(Math.sin(o.off * 5))); }); im.instanceMatrix.needsUpdate = true; });
      count += L.length;
    }
  }

  // ---- barges on the water (avoid offshore rigs & lighthouses!) ----
  if (cfg.barges && waterY > -1e8) {
    const L: { cx: number; cz: number; r: number; a: number; w: number }[] = [];
    for (let k = 0; k < cfg.barges; k++) { const s = S[Math.floor(rng() * N)]; const side = rng() < 0.5 ? -1 : 1; const d = 80 + rng() * 500; const r = 60 + rng() * 200; L.push({ cx: s.x + s.rx * side * (s.hw + d), cz: s.z + s.rz * side * (s.hw + d), r, a: rng() * 6.28, w: ((8 + rng() * 6) / r) * (rng() < 0.5 ? -1 : 1) }); }
    const im = inst(barge(), lifeMat('hover', { size: 14, amp: 0.2 }), L.length, true);
    ups.push((_t, dt) => {
      L.forEach((o, i) => {
        o.a += o.w * dt; const dir = o.w > 0 ? 1 : -1;
        const [x, z] = pushFromLandmarks(o.cx + Math.cos(o.a) * o.r, o.cz + Math.sin(o.a) * o.r, 18);
        setM(im, i, x, waterY + 0.4, z, Math.atan2(-Math.sin(o.a) * dir, Math.cos(o.a) * dir), 0, 0, 1);
      });
      im.instanceMatrix.needsUpdate = true;
    });
    count += L.length;
  }

  // ---- sky traffic / patrol ships ----
  // The freight worlds already have scheduled traffic. Other worlds get
  // a single small shuttle, or a pair of patrols at different flight levels.
  if (cfg.flyers && !theme.decor.includes('flyers')) {
    const tall = landmarks.map(l => ({...l, top:field.heightAt(l.x,l.z)+260}));
    const lanes = (cfg.patrol ? [0,2] : [1]).map(tier => airRoute(td,tier,field.heightAt,tall));
    if (lanes[1]) lanes[1].y = Math.max(lanes[1].y, lanes[0].y+22);
    const im = inst(flyer(cfg.patrol ? [0.32, 0.34, 0.38] : [0.82, 0.82, 0.86]), lifeMat('static', { size: 12 }), lanes.length, false);
    ups.push(t => {
      lanes.forEach((l,i) => {
        const p = lanePose(l, 331 + t*(cfg.patrol ? 49 : 37));
        setM(im,i,p.x,l.y,p.z,p.yaw,0,0.17*p.bank,1);
      });
      im.instanceMatrix.needsUpdate = true;
    });
    count += lanes.length;
  }
  return { update, nearAudio, count };
}
