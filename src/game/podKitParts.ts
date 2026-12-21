// Tuning-Teile and Style-Teile: extra parts that grow on the hard points of an engine (EngineGeo.hard, podParts.ts).
// They are added to the engine's material buckets and never replace base geometry; the physics shapes do not change (look only).
//   Tuning-Teil = follows a tuning value: tier 0 (step 0–1) nothing · tier 1 (step 2–3) the small part · tier 2 (step 4–5) the big one
//   Style-Teil  = free choice per slot: fins / intake / nozzle, 0 (Werk) .. 11. (The fourth slot, the canopy tint, is a glass material.)
// Geometry only – no materials, no three/webgpu, no DOM (this file is bundled into the node CI).
import * as THREE from 'three';
import { STAT_KEYS, type StatKey } from './data';
import { PartBuilder, M4, boltRing, cyl, extrude, foil, heatAlong, lathe, prof, radial, rbox, sphere, torus, tube, type MatKey } from './podKit';
import { buildCurvedFlap, engineGeo, type EngineSpec, type FlapGeo } from './podParts';

export interface KitSpec { fins: number; intake: number; nozzle: number; /** tier 0..2 per tuning value */ tune: Record<StatKey, number>;
  /** paint of the add-on parts: 0 Werk (bare metal) · 1 first colour · 2 second colour · 3 the own colour (`PodCustom.partColor`) */ paint?: number }
export const NO_TUNE = Object.freeze(Object.fromEntries(STAT_KEYS.map(k => [k, 0]))) as Record<StatKey, number>;
export const NO_KIT: KitSpec = { fins: 0, intake: 0, nozzle: 0, tune: NO_TUNE, paint: 0 };
/** Tuning steps (0..5) → part tiers (0..2). */
export function tuneTiers(tuning?: Partial<Record<StatKey, number>>): Record<StatKey, number> {
  return Object.fromEntries(STAT_KEYS.map(k => { const s = tuning?.[k] ?? 0; return [k, s >= 4 ? 2 : s >= 2 ? 1 : 0]; })) as Record<StatKey, number>;
}
// Retain the short preview id for older fits; 1/11/0 and 11/1/0 must never share a mesh.
export function styleKey(k?: Partial<Pick<KitSpec, 'fins' | 'intake' | 'nozzle'>>) {
  const ids = [k?.fins ?? 0, k?.intake ?? 0, k?.nozzle ?? 0];
  return ids.join(ids.some(v => v >= 10) ? ':' : '');
}
export const kitKey = (k: KitSpec) => `${styleKey(k)}|${STAT_KEYS.map(s => k.tune[s] ?? 0).join('')}|${k.paint ?? 0}`;
export const isWerk = (k: KitSpec) => !k.fins && !k.intake && !k.nozzle && STAT_KEYS.every(s => !k.tune[s]); // (paint alone is no part)

/** The kit of one engine: parts per material bucket (engine space) and the engine's air-brake flaps with the kit applied. */
export interface EngineKit { parts: Map<MatKey, THREE.BufferGeometry>; flaps: FlapGeo[] }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const HALF = Math.PI / 2;
const SEC: [number, number, number] = [0, 0, 3]; // solid secondary paint
/** paint modes of the hull material (aLiv.z): the first colour, the second colour, the own colour of the add-on parts */
const PAINT_MODES: ([number, number, number] | null)[] = [null, [0, 0, 0], SEC, [0, 0, 4]];
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** thin plate in the YZ plane (points [z, y]), `t` thick */
const plateYZ = (pts: [number, number][], t: number) => foil(pts, t, Math.min(0.012, t * 0.3)).rotateY(-HALF);
/** a part built standing on y = 0 and pointing +y → onto the body at angle `a` from the top, radius `r`, station `z` */
const onBody = (a: number, r: number, z: number) => M4.trs(Math.sin(a) * r, Math.cos(a) * r, z, 0, 0, -a);
/** swept plate standing on y = 0: root chord `cr` running towards -z from z = 0, tip chord `ct` at height `span`, leading edge swept back by `sweep` */
const wing = (cr: number, ct: number, span: number, sweep: number, t: number) => foil([[0, 0], [cr, 0], [sweep + ct, span], [sweep, span]], t, Math.min(0.01, t * 0.3)).rotateY(HALF);

const EMPTY = new Map<MatKey, THREE.BufferGeometry>();
const cache = new Map<string, EngineKit>();

export function engineKit(spec: EngineSpec, seg: number, kit: KitSpec): EngineKit {
  const eg = engineGeo(spec, seg);
  if (isWerk(kit)) return { parts: EMPTY, flaps: eg.flaps };
  const key = `${spec.L}|${spec.R}|${spec.style}|${spec.bands}|${spec.blades}|${spec.spike}|${spec.fins}|${seg}|${kitKey(kit)}`;
  const hit = cache.get(key); if (hit) return hit;
  const hp = eg.hard, { nozzle: nz, mouth: mo, body: bd, spine: sp, tail: tl } = hp, T = kit.tune, hi = seg >= 24;
  const pb = new PartBuilder(), len = bd.zB - bd.zA, zm = (bd.zA + bd.zB) / 2, s = clamp(bd.r, 0.45, 1.3); // `s`: add-on parts follow the engine size
  // Paint of the add-on parts (2026-11-25, user: "Tuning-Teile auch lackierbar machen"). Ex works a part's SHELL is bare metal and
  // only canards, armour plates and fins carry paint (the second colour). With `kit.paint` every shell goes into the hull bucket
  // in the chosen colour; ribs, pipes, hinges, grilles and lights stay what they are.
  const PAINT = PAINT_MODES[kit.paint ?? 0] ?? null, LIV = PAINT ?? SEC;
  /** the paint mode of every vertex of `g` (a lathe brings a mode of its own; a box gets it from `pb.add`) */
  const inPaint = (g: THREE.BufferGeometry) => { const a = PAINT && g.attributes.aLiv; if (a) for (let i = 0; i < a.count; i++) a.setZ(i, PAINT![2]); return g; };
  /** a paintable shell: `ex` (steel / dark) ex works */
  const shell = (ex: MatKey, g: THREE.BufferGeometry, m?: THREE.Matrix4) => PAINT ? pb.add('hull', inPaint(g), m, PAINT) : pb.add(ex, g, m);
  const flat = bd.slot, W = flat ? flat[0] : 0; // slab engine: half width
  const P = (a: number, r: number, z: number) => V(Math.sin(a) * r, Math.cos(a) * r, z);

  // ================================================================ Tuning-Teile
  // ---- Höchstgeschwindigkeit: nozzle collar → afterburner ring with cooling ribs and a second glow ring
  if (T.topSpeed >= 1) {
    const big = T.topSpeed >= 2;
    if (nz.slot) {
      const [w, h] = nz.slot;
      for (const sy of [-1, 1]) {
        shell('steel', rbox(w * 2 + 0.16, big ? 0.1 : 0.06, 0.26, 0.02), M4.t(0, sy * (h + 0.12), nz.z + 0.17));
        pb.add('copper', rbox(w * 2 + 0.1, 0.025, 0.03, 0.008), M4.t(0, sy * (h + 0.11), nz.z + 0.02));
        if (big) {
          for (let i = -5; i <= 5; i++) pb.add('dark', rbox(0.03, 0.1, 0.3, 0.008), M4.t(i * w * 0.18, sy * (h + 0.22), nz.z + 0.2));
          pb.add('glow', rbox(w * 1.9, 0.02, 0.02, 0.006), M4.t(0, sy * (h + 0.065), nz.z - 0.012));
        }
      }
    } else {
      const th = big ? 0.07 : 0.035, r0 = nz.r0 + 0.012, r1 = nz.r1 + 0.012, zA = nz.z + 0.03, zB = nz.z + 0.27;
      shell('steel', lathe(prof([[r0, zA, 1], [r0 + th, zA + 0.02], [r1 + th, zB - 0.02], [r1, zB, 1]]), seg, 0)); // follows the tail cone
      pb.add('copper', torus(r0 + th * 0.55, 0.016, 5, seg), M4.t(0, 0, zA - 0.004));
      if (big) {
        pb.add('dark', radial(() => rbox(0.022, 0.1, 0.2, 0.006).translate(0, (r0 + r1) / 2 + th + 0.035, (zA + zB) / 2), 14));
        pb.add('glow', torus(r0 + th + 0.012, 0.018, 5, seg), M4.t(0, 0, zA + 0.03));
      }
    }
  }
  // ---- Beschleunigung: ram scoops on the intake rim → two supercharger scoops with feed pipes
  if (T.accel >= 1) {
    const big = T.accel >= 2;
    const scoop = (m: THREE.Matrix4, k: number) => { shell('steel', rbox(0.2 * k, 0.11 * k, 0.4 * k, 0.03), m); pb.add('dark', rbox(0.15 * k, 0.07 * k, 0.02, 0.004), m.clone().multiply(M4.t(0, 0.004, 0.2 * k))); };
    if (mo.slot) {
      const [w, h] = mo.slot;
      for (const fx of [-0.7, -0.25, 0.25, 0.7]) scoop(M4.t(fx * w, h + 0.15, mo.z - 0.24), 1);
      if (big) for (const fx of [-0.5, 0.5]) {
        scoop(M4.t(fx * w, h + 0.3, mo.z - 0.75), 1.6);
        pb.add('copper', tube([V(fx * w, h + 0.3, mo.z - 1.1), V(fx * w * 1.1, bd.r + 0.07, mo.z - 1.7), V(fx * w * 0.9, bd.r, bd.zB - 0.2)], 0.035, 8, 5));
      }
    } else {
      for (const a of [-1.2, -0.6, 0.6, 1.2]) scoop(onBody(a, mo.r + 0.045 * s, mo.z - 0.24 * s), s);
      if (big) for (const a of [-0.9, 0.9]) {
        const k = 1.7 * s, z0 = mo.z - 0.5 * s - 0.22 * k;
        scoop(onBody(a, mo.r + 0.11 * k, z0), k);
        pb.add('copper', tube([P(a, mo.r + 0.08 * k, z0 - 0.2 * k), P(a, Math.max(mo.r, bd.r) + 0.1 * s, (z0 + bd.zB) / 2), P(a, bd.r + 0.03, bd.zB)], 0.03 * s + 0.008, 8, 5));
      }
    }
  }
  // ---- Kühlung: heat-sink fin ring → radiator panels with coolant lines
  if (T.cooling >= 1) {
    const big = T.cooling >= 2;
    if (flat) {
      for (const sd of [-1, 1]) {
        for (let i = 0; i < 9; i++) pb.add('dark', rbox(0.02, 0.1, 0.34, 0.006), M4.t(sd * (0.36 + i * 0.065) * W, bd.r + 0.05, bd.zA + len * 0.86));
        if (big) {
          const m = M4.t(sd * 0.62 * W, bd.r * 0.93 + 0.07, bd.zB + 0.1 * len);
          shell('dark', rbox(0.44 * W, 0.09, 0.8, 0.02), m);
          for (let i = 0; i < 6; i++) pb.add('steel', rbox(0.46 * W, 0.03, 0.016, 0.004), m.clone().multiply(M4.t(0, 0.05, (i - 2.5) * 0.12)));
          pb.add('copper', tube([V(sd * 0.62 * W, bd.r + 0.1, bd.zB - 0.3), V(sd * 0.75 * W, bd.r + 0.08, zm), V(sd * 0.78 * W, bd.r + 0.03, bd.zA + 0.3 * len)], 0.024, 8, 5));
        }
      }
    } else {
      const zc = bd.zA + 0.16 * len, fl = Math.min(0.42, len * 0.3);
      pb.add('dark', radial(() => rbox(0.02, 0.13 * s, fl, 0.006).translate(0, bd.r + 0.055 * s, zc), 16, 0.2));
      if (big) for (const sd of [-1, 1]) {
        const a = sd * 0.56, m = onBody(a, bd.r + 0.17 * s, zm), pl = Math.max(0.5, len * 0.5);
        shell('dark', rbox(0.44 * s, 0.05, pl, 0.02), m);
        for (let i = 0; i < 6; i++) pb.add('steel', rbox(0.46 * s, 0.03, 0.016, 0.004), m.clone().multiply(M4.t(0, 0.03, (i - 2.5) * pl * 0.16)));
        for (const dz of [-0.36, 0.36]) pb.add('steel', cyl(0.024, 0.024, 0.17 * s, 5), onBody(a, bd.r + 0.085 * s, zm + dz * pl));
        pb.add('copper', tube([P(a, bd.r + 0.15 * s, zm - 0.5 * pl), P(a * 1.5, bd.r + 0.1 * s, zm - 0.5 * pl - 0.15), P(a * 1.9, bd.r + 0.03, zm - 0.5 * pl - 0.28)], 0.02 * s + 0.006, 8, 5));
      }
    }
  }
  // ---- Wendigkeit: two canards behind the intake → four control vanes with actuators round the nozzle
  if (T.turn >= 1) {
    const c = clamp(0.45 * bd.r + 0.15, 0.3, 0.6);
    for (const sd of [-1, 1]) pb.add('hull', wing(0.5, 0.3, c, 0.22, 0.035), mo.slot ? M4.trs(sd * (mo.slot[0] + 0.1), 0, mo.z - 0.5, 0, 0, -sd * 1.25) : onBody(sd * 0.96, mo.r - 0.03, mo.z - 0.4), LIV);
    if (T.turn >= 2) for (const sd of [-1, 1]) for (const up of [1, -1]) {
      const m = flat ? M4.trs(sd * 0.4 * W, up * bd.r * 0.84, nz.z + 0.95, 0, 0, up > 0 ? 0 : Math.PI) : onBody(sd * (up > 0 ? 0.785 : 2.356), nz.r1 - 0.015, nz.z + 0.62);
      pb.add('hull', wing(0.42, 0.26, flat ? 0.18 : 0.32 * s + 0.06, 0.16, 0.03), m, LIV);
      pb.add('chrome', cyl(0.014, 0.014, 0.3, 5).rotateX(HALF), m.clone().multiply(M4.t(0.03, 0.05, 0.12)));
    }
  }
  // ---- Traktion: long belly repulsor with skid rails → twin outrigger repulsor pads
  if (T.traction >= 1) {
    const w = flat ? W * 1.1 : 0.5 * bd.r, yb = -(bd.r * (flat ? 0.9 : 1)) - 0.05 * s - 0.03;
    shell('dark', rbox(w, 0.06, len * 0.8, 0.02), M4.t(0, yb, zm));
    pb.add('glow', rbox(w * 0.66, 0.03, len * 0.72, 0.008), M4.t(0, yb - 0.04, zm));
    for (const sd of [-1, 1]) pb.add('steel', tube([V(sd * w * 0.6, yb + 0.012, zm - len * 0.43), V(sd * w * 0.6, yb + 0.012, zm + len * 0.43)], 0.022, 1, 5));
    if (T.traction >= 2) for (const sd of [-1, 1]) for (const fz of [-0.27, 0.27]) {
      const a = sd * (Math.PI - 0.72), m = flat ? M4.trs(sd * W * 0.82, yb + 0.03, zm + fz * len, 0, 0, Math.PI) : onBody(a, bd.r + 0.17 * s, zm + fz * len);
      shell('dark', sphere(0.19 * s + 0.04, 10, 5, 0, Math.PI * 2, 0, HALF), m.clone().multiply(M4.trs(0, -0.02, 0, 0, 0, 0, 1, 0.45, 1.5)));
      pb.add('glow', cyl(0.11 * s + 0.02, 0.11 * s + 0.02, 0.02, 10), m.clone().multiply(M4.t(0, 0.075 * s + 0.012, 0)));
      if (!flat) pb.add('steel', cyl(0.03, 0.03, 0.2 * s, 5), onBody(a, bd.r + 0.07 * s, zm + fz * len));
    }
  }
  // ---- Luftbremse: larger curved flaps → concentric double flaps (outer leaf opens further, exact 12 mm radial gap)
  let flaps = eg.flaps;
  if (T.airbrake >= 1) {
    flaps = eg.flaps.map(f => ({ ...f, geo: f.curve ? buildCurvedFlap(f.curve, 1.22, 1.25, 0, 1) : f.geo.clone().scale(1, 1.25, 1.25) }));
    if (T.airbrake >= 2) for (const f of eg.flaps) {
      f.geo.computeBoundingBox(); const bb = f.geo.boundingBox!, out = -f.sign;
      const th = f.curve ? f.curve.thick : bb.max.x - bb.min.x, h = bb.max.y - bb.min.y;
      const tScale = 0.88, shift = f.curve ? th * (0.5 + 0.5 * tScale) + 0.012 : th + 0.012;
      // Offset the hinge, not the leaf in hinge space: the 12 mm concentric gap stays put as the outer leaf swings open.
      const pivot = f.pivot.clone();
      pivot.x += out * shift;
      const outerGeo = f.curve ? buildCurvedFlap(f.curve, 0.9, 0.72, shift, tScale) : f.geo.clone().scale(1, 0.9, 0.7);
      const outerCurve = f.curve ? { ...f.curve, r: f.curve.r + shift, thick: th * tScale } : undefined;
      flaps.push({ geo: outerGeo, pivot, sign: f.sign, gain: 1.6, curve: outerCurve });
      pb.add('chrome', cyl(0.02, 0.02, h * 0.65, 6), M4.t(pivot.x, f.curve ? f.curve.cy : pivot.y, pivot.z));
      pb.add('chrome', cyl(0.016, 0.016, 0.3, 5).rotateX(HALF), M4.t(f.pivot.x + out * (shift * 0.5), f.curve ? f.curve.cy + h * 0.22 : f.pivot.y + h * 0.62, f.pivot.z - 0.2));
    }
  }
  // ---- Reparatur: armour doubler plates → repair unit on the cable pylon (tool box, folded arm, status light)
  if (T.repair >= 1) {
    for (const sd of [-1, 1]) {
      if (flat) pb.add('hull', rbox(0.5 * W, 0.03, len * 0.42, 0.008), M4.t(sd * 0.56 * W, bd.r + 0.012, zm - 0.05 * len), LIV);
      else {
        const r0 = bd.r + 0.05 * s + 0.012, r1 = r0 + 0.035, zA = zm - 0.24 * len, zB = zm + 0.24 * len;
        pb.add('hull', inPaint(lathe(prof([[r1, zA, 1], [r1, zB, 1], [r0, zB, 1], [r0, zA, 1], [r1, zA]]), Math.max(4, Math.round(seg * 0.12)), 3, sd * 1.2 - 0.22, 0.44)));
      }
      if (hi) for (const fz of [-0.2, 0.2]) pb.add('chrome', cyl(0.016, 0.016, 0.014, 6), flat ? M4.t(sd * 0.56 * W, bd.r + 0.03, zm + fz * len) : onBody(sd * 1.2, bd.r + 0.05 * s + 0.05, zm + fz * len));
    }
    if (T.repair >= 2) {
      const p = eg.pylon;
      shell('dark', rbox(0.2, 0.22, 0.3, 0.03), M4.t(-0.19, p.y - 0.26, p.z));
      pb.add('glow', sphere(0.025, 6, 4), M4.t(-0.3, p.y - 0.2, p.z + 0.1));
      pb.add('chrome', tube([V(-0.19, p.y - 0.15, p.z), V(-0.24, p.y + 0.12, p.z - 0.06), V(-0.12, p.y + 0.2, p.z - 0.3), V(-0.1, p.y + 0.08, p.z - 0.42)], 0.02, 10, 5));
      pb.add('steel', torus(0.04, 0.012, 4, 8, Math.PI * 1.4), M4.trs(-0.1, p.y + 0.05, p.z - 0.44, 0, HALF, 0));
    }
  }

  // ================================================================ Style-Teile
  // ---- Finnen: Haifinne (one dorsal fin ahead of the pylon) · Doppel-Leitwerk (twin fins astride the cable) · Pfeilflügel (swept wings)
  if (kit.fins === 1) {
    const h = clamp(0.9 * bd.r + 0.3, 0.5, 1.25), a = sp.zA, b = Math.max(sp.zB, sp.zA + 0.5);
    pb.add('hull', plateYZ([[b, 0], [a, 0], [a + 0.05, h], [a + 0.32 * (b - a), h * 1.04]], 0.06), M4.t(0, sp.y - 0.04, 0), LIV);
    if (hi) pb.add('glow', sphere(0.03, 6, 4), M4.t(0, sp.y + h * 1.02, a + 0.1));
  } else if (kit.fins === 2) {
    const h = clamp(0.8 * bd.r + 0.3, 0.45, 1.1);
    for (const sd of [-1, 1]) pb.add('hull', plateYZ([[0.9, 0], [0, 0], [-0.3, h], [0.18, h * 1.03]], 0.05), flat ? M4.trs(sd * 0.3 * W, tl.y - 0.03, tl.z + 0.5, 0, 0, -sd * 0.3) : onBody(sd * 0.56, tl.y - 0.03, tl.z), LIV);
  } else if (kit.fins === 3) {
    const a0 = 0.87, span = clamp(Math.min(0.6 * bd.r + 0.25, (hp.sideMax + 0.12) / Math.sin(a0) - bd.r), 0.3, 0.95), cr = clamp(len * 0.5, 0.8, 1.8);
    for (const sd of [-1, 1]) {
      const m = flat ? M4.trs(sd * W * 0.92, 0.12, zm + cr * 0.45, 0, 0, -sd * a0) : onBody(sd * a0, bd.r - 0.03, zm + cr * 0.45);
      pb.add('hull', wing(cr, cr * 0.38, span, cr * 0.62, 0.045), m, LIV);
      pb.add('steel', rbox(0.06, 0.05, cr * 0.42, 0.012), m.clone().multiply(M4.t(0, span, -cr * 0.81)));
    }
  }
  // ---- Einlass: Gitter (guard grille) · Langer Dorn (long nose spike) · Irisblende (shutter blades)
  if (kit.intake === 1) {
    if (mo.slot) {
      const [w, h] = mo.slot, z = mo.z + 0.1;
      for (let i = -4; i <= 4; i++) pb.add('steel', rbox(0.025, h * 2 + 0.06, 0.03, 0.006), M4.t(i * w * 0.22, 0, z));
      for (const fy of [-0.5, 0, 0.5]) pb.add('steel', rbox(w * 2 + 0.06, 0.02, 0.03, 0.006), M4.t(0, fy * h * 1.3, z + 0.012));
    } else {
      const z = mo.z + 0.06, r = mo.ri * 1.03, tb = 0.012 * s + 0.007;
      for (const f of [1, 0.66, 0.36]) pb.add('steel', torus(r * f, f === 1 ? tb * 1.8 : tb, 5, seg), M4.t(0, 0, z));
      pb.add('steel', radial(() => cyl(tb, tb, r * 0.66, 5).translate(0, r * 0.67, z), 8));
    }
  } else if (kit.intake === 2) {
    const z = hp.spikeZ, r = 0.05 * s + 0.012;
    pb.add('chrome', lathe(prof([[r, z - 0.3, 1], [r * 0.62, z + 0.25], [0.012, z + 1.0], [0, z + 1.15]]), 8, 0));
    pb.add('dark', torus(r * 0.95, 0.014, 5, 10), M4.t(0, 0, z - 0.05));
    pb.add('glow', sphere(0.022, 6, 4), M4.t(0, 0, z + 1.14));
  } else if (kit.intake === 3) {
    if (mo.slot) {
      const [w, h] = mo.slot, z = mo.z + 0.09;
      for (const sy of [-1, 1]) shell('dark', rbox(w * 2 + 0.04, h * 0.62, 0.025, 0.006), M4.trs(0, sy * h * 0.72, z, sy * 0.18, 0, 0));
      pb.add('steel', rbox(w * 2 + 0.1, 0.03, 0.04, 0.008), M4.t(0, 0, z + 0.01));
    } else {
      // eight metal leaves, each twisted about its radial axis so that it laps over the next one like a real shutter
      const z = mo.z + 0.05, ro = mo.ri * 1.03, n = 8, w = ro * Math.sin(Math.PI / n), d = ro * 0.42, sh = w * 0.34, tw = 0.16; // outer corners lie on the ring
      shell('steel', torus(ro, 0.022 * s + 0.01, 5, seg), M4.t(0, 0, z));
      shell('steel', radial(() => extrude([[-w, 0], [w, 0], [w * 0.4 + sh, -d], [-w * 0.9 + sh, -d]], 0.014, 0).rotateY(tw).translate(0, ro * Math.cos(Math.PI / n), z + w * Math.sin(tw)), n));
      pb.add('dark', radial(() => rbox(w * 1.5, 0.02, 0.012, 0.004).rotateY(tw).translate(sh * 0.5, ro * Math.cos(Math.PI / n) - d, z + w * Math.sin(tw) + 0.012), n)); // dark lip on the inner edge
      if (hi) pb.add('chrome', radial(() => cyl(0.018 * s + 0.008, 0.018 * s + 0.008, 0.035, 6).rotateX(HALF).translate(0, ro, z + 0.024), n, Math.PI / n)); // leaf pivots
    }
  }
  // ---- Düse: Lang (afterburner can round the petals) · Schubvektor-Paddel (paddles on arms) · Zackenkrone (crown of teeth)
  if (kit.nozzle === 1) {
    if (nz.slot) {
      const [w] = nz.slot, ho = nz.open + 0.07, zA = nz.z + 0.1, zE = nz.tipZ - 0.5, dz = zA - zE;
      for (const sy of [-1, 1]) { shell('steel', rbox(w * 2 + 0.3, 0.04, dz, 0.012), M4.t(0, sy * ho, (zA + zE) / 2)); pb.add('glow', rbox(w * 2 + 0.2, 0.02, 0.02, 0.006), M4.t(0, sy * (ho - 0.04), zE + 0.03)); }
      for (const sx of [-1, 1]) shell('steel', rbox(0.04, ho * 2, dz, 0.012), M4.t(sx * (w + 0.15), 0, (zA + zE) / 2));
    } else {
      const ro = nz.open + 0.08, zA = nz.z + 0.1, zE = nz.tipZ - 0.55;
      shell('steel', lathe(prof([[ro - 0.04, zE, 1], [ro - 0.01, zE + 0.5], [ro, zA - 0.06], [ro - 0.03, zA, 1]]), seg, 0));
      pb.add('dark', lathe(prof([[ro - 0.06, zA], [ro - 0.04, zA - 0.06], [ro - 0.05, zE + 0.5], [ro - 0.08, zE, 1], [ro - 0.04, zE]]), seg, 0));
      pb.add('glow', torus(ro - 0.075, 0.018, 5, seg), M4.t(0, 0, zE + 0.03));
      pb.add('steel', radial(() => rbox(0.05, ro - nz.r1 + 0.03, 0.1, 0.012).translate(0, (ro + nz.r1) / 2 - 0.03, zA + 0.05), 4, Math.PI / 4));
    }
  } else if (kit.nozzle === 2) {
    const rp = nz.open + 0.1, zP = nz.tipZ - 0.32, pw = nz.slot ? nz.slot[0] * 1.5 : 0.5 * s + 0.12;
    for (const a of nz.slot ? [0, Math.PI] : [0, 2.094, -2.094]) {
      shell('dark', rbox(pw, 0.04, 0.62, 0.015), onBody(a, rp, zP));
      pb.add('steel', rbox(0.07, 0.06, nz.z + 0.22 - zP, 0.015), onBody(a, rp + 0.045, (nz.z + 0.22 + zP) / 2));
      pb.add('steel', rbox(0.07, Math.max(0.05, rp + 0.04 - nz.r1), 0.07, 0.015), onBody(a, (rp + 0.04 + nz.r1) / 2, nz.z + 0.2));
      pb.add('chrome', cyl(0.02, 0.02, pw * 0.8, 6).rotateZ(HALF), onBody(a, rp + 0.03, zP + 0.3));
    }
  } else if (kit.nozzle === 3) {
    const rc = nz.open + 0.07, zA = nz.z + 0.06, tl2 = zA - (nz.tipZ - 0.2);
    if (nz.slot) {
      const [w] = nz.slot, n = 7;
      for (const sy of [-1, 1]) {
        pb.add('steel', rbox(w * 2 + 0.1, 0.03, 0.08, 0.008), M4.t(0, sy * rc, zA));
        for (let i = 0; i < n; i++) shell('steel', extrude([[-w / n, 0], [w / n, 0], [0, tl2]], 0.025, 0.006).rotateX(-HALF), M4.t((i - (n - 1) / 2) * 2 * w / n, sy * rc, zA));
      }
    } else {
      const n = 12, tw = rc * Math.tan(Math.PI / n) * 0.96;
      pb.add('steel', torus(rc, 0.03, 5, seg), M4.t(0, 0, zA));
      shell('steel', radial(() => extrude([[-tw, 0], [tw, 0], [0, tl2]], 0.025, 0.006).rotateX(-HALF).translate(0, rc, zA), n));
      pb.add('steel', radial(() => rbox(0.05, Math.max(0.05, rc - nz.r1 + 0.02), 0.08, 0.012).translate(0, (rc + nz.r1) / 2 - 0.02, zA + 0.04), 4, Math.PI / 4));
    }
  }

  // Swept delta blades and a lighted overhead bow, mounted clear of the control-cable eye.
  if (kit.fins === 4) {
    const height = clamp(0.6 * s + 0.32, 0.51, 0.959);
    for (const sign of [-1, 1]) {
      const root = flat ? M4.trs(sign * W * 0.41, tl.y - 0.09, tl.z, 0, 0, -sign * 0.446) : onBody(0.418 * sign, tl.y - 0.092, tl.z);
      pb.add('hull', plateYZ([[-0.77, height], [0.06, height * 0.84], [1.26, 0.016], [0.09, -0.026]], 0.066), root, LIV);
      pb.add('steel', plateYZ([[-0.69, height], [-0.24, height * 0.91], [-0.111, height * 0.728], [-0.57, height * 0.825]], 0.083), root);
      pb.add('glow', rbox(0.091, 0.052, 0.257), root.clone().multiply(M4.trs(0, height - 0.044, -0.57, 0.159)));
    }
  } else if (kit.fins === 5) {
    const radius = clamp(s * 0.616, 0.36, 0.67), pivot = 0.5 * (sp.zA + sp.zB);
    const bow = (r: number, thick: number, t: number) => torus(r, thick, hi ? 6 : 4, hi ? 22 : 8, Math.PI).rotateX(-0.391).translate(0, sp.y + 0.22, pivot + t);
    shell('steel', bow(radius, 0.076, 0));
    pb.add('glow', bow(radius, 0.025, 0.071));
    for (const sd of [-1, 1]) {
      pb.add('hull', plateYZ([[-0.4, -0.43], [0.41, -0.43], [0.106, 0.267], [-0.142, 0.248]], 0.129), M4.t(sd * radius, sp.y, pivot), LIV);
      pb.add('dark', cyl(0.089, 0.109, 0.179, 8), M4.trs(sd * radius, sp.y + 0.183, pivot, 0, 0, HALF));
    }
  }

  // Three intake spokes lock to a floating inner bearing. Halo leaves the compressor unobstructed.
  if (kit.intake === 4 || kit.intake === 5) {
    const halo = kit.intake === 5, z = mo.z + 0.109;
    if (mo.slot) {
      const [w, h] = mo.slot;
      for (const sy of [-1, 1]) {
        shell('dark', rbox(w * 2.02, 0.069, 0.297), M4.t(0, sy * h, z - 0.057));
        if (halo) pb.add('glow', rbox(w * 1.908, 0.038, 0.041), M4.t(0, sy * h, z + 0.097));
        else for (let j = -2; j <= 2; j++) shell('steel', rbox(0.063, h * 1.42, 0.17), M4.trs(j * w * 0.386 + sy * 0.108, sy * h * 0.484, z, 0, 0, -0.58));
      }
      if (halo) for (const sx of [-1, 1]) pb.add('glow', rbox(0.04, h * 2, 0.043), M4.t(sx * w * 0.956, 0, z + 0.097));
    } else {
      const ri = mo.ri * (halo ? 0.931 : 0.356);
      shell('dark', torus(ri, 0.071 * s, hi ? 5 : 4, hi ? seg : 10), M4.t(0, 0, z));
      pb.add('glow', torus(ri, (halo ? 0.037 : 0.019) * s, hi ? 4 : 3, hi ? seg : 10), M4.t(0, 0, z + 0.064 * s));
      const plate = (dx: number, dy: number) => extrude([[-dx, 0], [dx, 0], [dx * 0.87, dy], [-dx * 1.51, dy]], 0.129 * s, 0).translate(0, ri, z - 0.049);
      shell('steel', radial(() => plate(s * (halo ? 0.048 : 0.088), mo.r - ri - 0.033), halo ? 6 : 3, 0.258));
      if (hi) pb.add('chrome', boltRing(ri, 9, 0.023, z + 0.087));
    }
  }

  // A vented afterburner collar or flared exhaust vanes. Leave room for the open boost petals underneath.
  if (kit.nozzle === 4 || kit.nozzle === 5) {
    const ring = kit.nozzle === 4, radius = nz.open + 0.068, tip = nz.tipZ - 0.194;
    const length = nz.z - tip + 0.06;
    if (nz.slot) {
      const [w] = nz.slot;
      for (const sign of [-1, 1]) {
        shell('dark', rbox(2 * w + 0.113, 0.084, 0.141), M4.t(0, sign * radius, tip));
        if (ring) pb.add('glow', rbox(2 * w, 0.054, 0.05), M4.t(0, sign * radius, tip - 0.076));
        for (let j = -2; j <= 2; j++) {
          const x = (ring ? 0.43 : 0.394) * j * w, reach = ring ? length : length + (3 - Math.abs(j)) * 0.12;
          shell('steel', rbox(ring ? 0.093 : w * 0.293, 0.045, reach), M4.trs(x, sign * radius, nz.z + 0.05 - reach / 2, 0, j * 0.033));
        }
      }
    } else {
      const n = ring ? 4 : 8;
      const inset = Math.min(0.23, Math.max(0.05, radius - nz.r1));
      shell('dark', radial(() => rbox(0.136, inset + 0.073, 0.126, hi ? 0.028 : 0).translate(0, radius - inset * 0.5, nz.z + 0.05), n));
      shell('steel', radial(() => rbox(ring ? 0.113 : s * 0.36, 0.053, length, 0.008).rotateZ(ring ? 0 : 0.208).translate(0, radius, tip + length / 2), n));
      if (ring) {
        shell('steel', torus(radius, 0.057, hi ? 5 : 4, hi ? seg : 10), M4.t(0, 0, tip));
        pb.add('glow', torus(radius, 0.031, hi ? 4 : 3, hi ? seg : 10), M4.t(0, 0, tip - 0.047));
        if (hi) pb.add('copper', torus(radius, 0.036, 5, seg), M4.t(0, 0, tip + 0.114));
      } else {
        pb.add('glow', radial(() => rbox(0.039, 0.033, length * 0.76).translate(0, radius + 0.033, tip + length * 0.39), n));
      }
    }
  }

  // The dorsal kits sit forward of the steering saddle. Narrow and stacked
  // engines use the same stations, but the flat ones have a wider mounting rail.
  if (kit.fins >= 6) {
    const span = clamp(sp.zB - sp.zA, 0.56, 1.85), top = sp.y, z = sp.zA + 0.49*span;
    const w = flat ? W * 0.68 : Math.min(0.57 * s, hp.sideMax * 0.61);
    const h = clamp(s * 0.813, 0.56, 1.12);
    const sheet = (pts: [number, number][], width: number) => foil(pts, width, hi ? 0.009 : 0).rotateY(-HALF);
    pb.add('dark', rbox(w*1.42, 0.147, span*0.774, 0.01), M4.t(0, top - 0.027, z));
    if (kit.fins === 6) { // split forward fork with inset lamp rails
      for (const sd of [-1, 1]) {
        const frame = M4.trs(sd*w*0.23, top-0.04, z, 0, 0, -sd*0.316);
        pb.add('hull', sheet([[-0.44*span, 0], [0.21*span, 0], [0.61*span, h], [0.403*span, h], [0, 0.513*h]], 0.087), frame, LIV);
        pb.add('glow', sheet([[-0.36*span, 0.13*h], [0, 0.512*h], [0.415*span, 0.97*h], [0.362*span, 0.951*h]], 0.097), frame);
        if (hi) {
          pb.add('copper', cyl(0.092, 0.099, 0.119, 12).rotateZ(HALF), frame.clone().multiply(M4.t(0, 0.134, 0)));
          pb.add('chrome', rbox(0.121, 0.051, span*0.22), frame.clone().multiply(M4.t(0, h, 0.506*span)));
        }
      }
    } else if (kit.fins === 7) { // elevated, two-storey transverse stabiliser
      for (const sd of [-1, 1]) {
        const at = M4.t(sd * 0.61*w, top - 0.276*s, z);
        shell('dark', sheet([[0, 0], [0.37*span, 0], [0.031, h*1.091], [-0.27*span, h*1.091]], 0.066), at);
        if (hi) pb.add('chrome', cyl(0.025, 0.039, h*0.86, 7), M4.trs(sd*0.61*w, top+0.35*h, z-0.17*span, -0.42));
      }
      const y = top + 1.091*h - 0.276*s;
      pb.add('hull', rbox(2.24*w, 0.038, 0.459*span).rotateX(0.173), M4.t(0, y, z-0.137*span), LIV);
      pb.add('steel', rbox(1.33*w, 0.04, 0.224*span), M4.t(0, y-0.176, z-0.085*span));
      pb.add('glow', rbox(1.77*w, 0.038, 0.038), M4.t(0, y+0.043, z-0.371*span));
    } else if (kit.fins === 8) { // staggered central keel and two swept winglets
      for (const sd of [-1, 0, 1]) {
        const size = (sd ? 0.66 : 1.177)*h;
        const m = M4.trs(sd*w*0.582, top - (sd ? 0.147*s : 0.02), z, 0, 0, -sd*0.56);
        pb.add('hull', sheet([[-0.54*span, -0.042], [0.397*span, -0.042], [-0.377*span, size], [-0.766*span, size]], 0.076), m, LIV);
        shell('steel', sheet([[-0.766*span, size], [-0.38*span, size], [-0.29*span, size*0.86], [-0.726*span, size*0.855]], 0.091), m);
        if (hi) pb.add('glow', sphere(0.043, 8, 5), m.clone().multiply(M4.t(0, size-0.023, -0.765*span)));
      }
    } else if (kit.fins === 9) { // Glider: shouldered wing on a pylon with two upward folded tips.
      const half = Math.min(1.45*w, hp.sideMax*0.87), y = top + h*0.48;
      shell('steel',sheet([[-0.31*span,0],[0.28*span,0],[-0.08*span,h*0.5],[-0.39*span,h*0.5]],0.178*s),M4.t(0,top,z));
      for (const side of [-1,1]) {
        const mount = M4.trs(0,y,z,0,0,-side*HALF);
        pb.add('hull',sheet([[-0.382*span,0],[0.03*span,0],[-0.294*span,half],[-0.598*span,half]],0.081*s),mount,LIV);
        pb.add('hull',sheet([[-0.598*span,0],[-0.294*span,0],[-0.523*span,0.319*h],[-0.647*span,0.319*h]],0.053*s),M4.t(side*half,y,z),LIV);
        pb.add('glow',rbox(0.059*s,0.037*s,span*0.17),M4.t(side*half,y+h*0.19,z-span*0.552));
      }
    } else if (kit.fins === 10) { // Five raked radiator plates and a coolant feed.
      for (let j=0;j<5;j++) {
        const size = h*(0.98-0.109*j), p = M4.t(0,top,z+span*(j-2)*0.177);
        pb.add('hull',extrude([[-0.033*span,0],[0.034*span,0],[-0.167*span,size],[-0.212*span,size]],1.074*w,0.004).rotateY(-HALF),p,LIV);
        if (hi) pb.add('steel',rbox(1.14*w,0.024*s,0.061*span),p.clone().multiply(M4.t(0,size,-0.19*span)));
      }
      for (const sd of [-1,1]) pb.add('copper',cyl(0.052*s,0.041*s,span,hi?10:5).rotateX(HALF),M4.t(sd*w*0.52,top+0.153*h,z-0.044*span));
    } else if (kit.fins === 11) { // Orbit: hollow, upright signal disc between two shoes.
      const r = 0.464*h, mount = M4.trs(0,top+r,z,0,HALF);
      const hoop = (r: number, d: number) => torus(r,d,hi?6:3,hi?24:10);
      shell('steel',hoop(r,0.051*s),mount);
      pb.add('glow',hoop(r-0.05*s,0.017*s),mount);
      pb.add('hull',rbox(0.139*s,0.071*s,2*r),M4.t(0,top+r,z),LIV);
      for (const sd of [-1,1]) pb.add('hull',rbox(w*0.87,r*0.47,0.169*s,0.01),M4.t(0,top+r*0.138,z+sd*r*0.576),LIV);
    }
  }

  // Three intake profiles. The oval lens and scoop versions of a slot follow
  // its width and height rather than the much smaller fan in its centre.
  if (kit.intake >= 6) {
    const z = mo.z + 0.161, w = mo.slot?.[0] ?? mo.ri, h = mo.slot?.[1] ?? mo.ri;
    const n = hi ? Math.max(18, seg) : 9;
    if (kit.intake === 6) {
      if (mo.slot) {
        for (const sd of [-1, 1]) {
          shell('steel', rbox(2.073*w, 0.08, 0.256), M4.t(0, sd*h, z-0.092));
          for (const k of [-1, 0, 1]) pb.add('hull', rbox(w*0.481, h*0.586, 0.047), M4.trs(k*w*0.655, sd*h*0.769, z, sd*0.981), LIV);
        }
      } else {
        const vane = () => foil([[-0.183*w, 0.59*h], [0.164*w, 0.58*h], [0.332*w, h], [-0.061*w, h]], s*0.076, hi ? 0.011 : 0)
          .rotateX(-0.448).translate(0, h * 0.165, z + h*0.357);
        // radial() supplies its own aLiv, so force these housings through the paint override.
        shell('steel', radial(vane, 8));
        pb.add('copper', torus(w, 0.027*s, hi ? 5 : 3, n), M4.t(0, 0, z-0.109));
        if (hi) pb.add('dark', radial(() => rbox(0.082*s, 0.141*s, 0.244).translate(0, w, z-0.117), 8));
      }
    } else if (kit.intake === 7) {
      const r = mo.slot ? h : mo.r;
      const seat = (sd: number) => mo.slot ? M4.t(sd*0.741*w, r-0.085*s, z) : onBody(sd*0.437, r - 0.067*s, z);
      for (const sd of [-1, 1]) {
        const m = seat(sd);
        shell('dark', plateYZ([[-0.487, -0.036], [0.425, -0.14*s], [0.658, 0.131*s], [-0.111, 0.188*s]], s*0.289), m);
        pb.add('glow', rbox(0.171*s, 0.029, 0.14), m.clone().multiply(M4.trs(0, 0.081*s, 0.609, -0.77)));
        if (hi) for (let i = 0; i < 5; i++) pb.add('steel', rbox(0.243*s, 0.043, 0.055), m.clone().multiply(M4.trs(0, 0.191*s - 0.008*i, i*0.102, 0.213)));
      }
      pb.add('hull', rbox(0.798*w, 0.075, 0.653).rotateX(0.128), M4.t(0, r+0.012, z+0.069), LIV);
      if (!mo.slot) pb.add('dark', rbox(0.231*w, 0.184, 0.247), M4.t(0, r-0.09, z-0.135));
    } else if (kit.intake === 8) {
      const lens = (r: number, d: number) => torus(r, d, hi ? 6 : 3, n).scale(w, h, s);
      shell('dark', lens(0.593, 0.087), M4.t(0, 0, z+0.072));
      pb.add('glow', lens(0.563, 0.038), M4.t(0, 0, z+0.145*s+0.01));
      for (const dir of [-1, 1]) {
        pb.add('hull', rbox(w*0.514, 0.068*s, 0.283), M4.t(dir*w*0.802, 0, z-0.04), LIV);
        pb.add('hull', rbox(0.068*s, h*0.514, 0.283), M4.t(0, dir*h*0.802, z-0.04), LIV);
        if (hi) for (const p of [-1, 1]) pb.add('chrome', cyl(0.048*s, 0.051*s, 0.112, 8).rotateX(HALF), M4.t(dir*w*0.413, p*h*0.413, z+0.138));
      }
    } else if (kit.intake === 9) { // Visor shields only the upper quadrant; the rotor stays visible.
      const reach = 0.531*s;
      if (mo.slot) {
        pb.add('hull',rbox(2.08*w,0.139*s,reach+0.23,0.012).rotateX(0.122),M4.t(0,h,z+reach*0.19),LIV);
        pb.add('glow',rbox(1.45*w,0.05*s,0.043),M4.t(0,h-0.055*s,z+reach*0.69+0.104));
      } else {
        pb.add('hull',lathe(prof([[w,z-0.239],[mo.r,z-0.206],[mo.r*0.96,z+reach,1],[w*0.96,z+reach],[w*0.94,z-0.124]]),n,LIV[2],-1.132,2.264));
        pb.add('glow',lathe(prof([[w,z+reach+0.01],[w*0.93,z+reach+0.01]]),n,0,-0.738,1.476));
      }
      for (const sd of [-1,1]) pb.add('chrome',rbox(0.118*s,0.117*s,0.436,0.01),mo.slot ? M4.t(sd*w,h,z-0.092) : onBody(sd*1.072,mo.r,z-0.092));
    } else if (kit.intake === 10) { // Six connected hexagonal throats around a free central spinner.
      for (let i=0;i<6;i++) {
        const a = i*Math.PI/3, x = Math.cos(a)*w, y = Math.sin(a)*h;
        const honeycomb = torus(0.329,0.044,hi?6:3,6).rotateZ(Math.PI/6).scale(w,h,s*1.56);
        pb.add('hull',honeycomb,M4.t(0.593*x,0.593*y,z),LIV);
        pb.add('steel',rbox(0.129*w,0.143*h,0.297,0.008),M4.t(0.937*x,0.937*y,z-0.116));
      }
      if (hi) pb.add('copper',torus(0.948,0.034,5,24).scale(w,h,s),M4.t(0,0,z-0.018));
    } else if (kit.intake === 11) { // Two jaw guards straddle the rim without crossing the fan.
      for (const sd of [-1,1]) {
        const frame = M4.trs(sd*0.87*w,0,z,0,0,-sd*HALF);
        pb.add('hull',extrude([[-0.71*h,-0.24*s],[-0.48*h,0.16*s],[0.48*h,0.16*s],[0.71*h,-0.24*s],[0.42*h,-0.25*s],[0.25*h,-0.069*s],[-0.25*h,-0.069*s],[-0.42*h,-0.25*s]],0.341,hi?0.009:0),frame,LIV);
        pb.add('glow',rbox(0.632*h,0.04*s,0.041),frame.clone().multiply(M4.t(0,0.047*s,0.179)));
        if (hi) for (const i of [-1,1]) pb.add('copper',cyl(0.045,0.061,0.37,9).rotateX(HALF),frame.clone().multiply(M4.t(0.388*h*i,0,0)));
      }
    }
  }

  // These housings go around the moving petals; their inside stays outside
  // nz.open even under boost. Rings become rails on a rectangular outlet.
  if (kit.nozzle >= 6) {
    const length = nz.z - nz.tipZ + 0.289*s;
    const tip = nz.z - length;
    const r = Math.min(nz.open + 0.102*s, hp.bottomMax - 0.061*s);
    const w = nz.slot?.[0] ?? r, n = hi ? seg : 9;
    const crossbar = (z: number, gauge: number, light: boolean) => {
      if (nz.slot) for (const sd of [-1, 1]) {
        const m = M4.t(0, sd*r, z), plate = rbox(w*2.14, 2*gauge, 2*gauge, 0.005);
        if (light) pb.add('glow', plate, m); else shell('steel', plate, m);
      } else {
        const ring = torus(r, gauge, hi ? 6 : 3, n);
        if (light) pb.add('glow', ring, M4.t(0, 0, z)); else shell('steel', ring, M4.t(0, 0, z));
      }
    };
    if (kit.nozzle === 6) {
      const nBlades = nz.slot ? 8 : 10;
      for (let j = 0; j < nBlades; j++) {
        const sd = (j & 1) ? 1 : -1;
        const m = nz.slot ? M4.trs((Math.floor(j/2)-1.5)*w*0.501, sd*r, nz.z, 0, 0, sd > 0 ? 0 : Math.PI) : onBody(j * Math.PI*2/nBlades, r, nz.z);
        const sweep = (nz.slot ? 0.126 : 0.26)*s, bladeW = nz.slot ? w*0.343 : s*0.297;
        shell('steel', extrude([[-bladeW*0.5, -0.072], [bladeW*0.5, -0.072], [sweep+bladeW*0.318, length*0.904], [sweep-bladeW*0.46, length]], 0.049*s, 0).rotateX(-HALF), m);
        pb.add('dark', rbox(0.124*s, Math.max(0.121, 2*(r-nz.r1)+0.058), 0.134, 0.009), m.clone().multiply(M4.t(0, nz.r1-r, 0.058)));
        if (hi) pb.add('glow', rbox(bladeW*0.68, 0.018, 0.046), m.clone().multiply(M4.t(sweep*0.877, 0.025*s, -length*0.895)));
      }
    } else if (kit.nozzle === 7 || kit.nozzle === 8) {
      const cage = kit.nozzle === 7;
      const t = cage ? tip - s*0.237 : tip;
      crossbar(t, 0.063*s, false);
      if (!cage) { crossbar(t+length*0.523, 0.048*s, false); crossbar(t+0.267*length, 0.029*s, true); }
      if (hi || !cage) crossbar(t-0.051*s, 0.032*s, true);
      const span = nz.z - t + 0.157;
      for (let i = 0; i < (cage ? 8 : 4); i++) {
        const f = i%2 ? 1 : -1, side = cage ? Math.floor(i/2)*0.583-0.873 : i < 2 ? -0.831 : 0.831;
        const root = nz.slot ? M4.trs(w*side, r*f, t, 0, 0, f > 0 ? 0 : Math.PI) : onBody((i+0.5)*Math.PI/(cage ? 4 : 2), r, t);
        const loc = (y: number, z: number) => root.clone().multiply(M4.t(0,y,z));
        shell('dark', rbox((cage ? 0.073 : 0.198)*s, 0.072*s, span), loc(0,span/2));
        const depth = Math.max(0.124, r-nz.r1+0.09);
        pb.add('steel', rbox(0.106*s, depth, 0.135, 0.01), loc(0.037-depth*0.5, span-0.063));
        if (hi) {
          pb.add('copper', cyl(0.031*s, 0.028*s, span*0.746, 7).rotateX(HALF), loc(0.057*s,span*0.487));
          pb.add('chrome', cyl(0.04*s, 0.043*s, 0.073*s, 6), loc(0.059*s, span*0.819));
        }
      }
    } else if (kit.nozzle === 9) {
      for (const sd of [-1,1]) {
        const base = M4.trs(0,sd*r,nz.z,0,0,sd>0?0:Math.PI);
        const shoe = Math.max(0.118, r-nz.r0+0.082);
        shell('steel',rbox(w*1.31,shoe,0.18,0.012),base.clone().multiply(M4.t(0,-shoe/2+0.032,0.04)));
        for (const side of [-1,1]) {
          const fin = foil([[0,0.119],[0.58*w,0.119],[0.833*w,-length*1.19],[0.592*w,-length*0.969]],0.074*s,hi?0.009:0).rotateX(HALF);
          pb.add('hull',fin,side===1 ? base : base.clone().multiply(M4.mirrorX()),LIV);
          pb.add('glow',rbox(0.145*w,0.085*s,0.067),base.clone().multiply(M4.t(side*0.714*w,0,-length*0.971)));
        }
      }
    } else if (kit.nozzle === 10) { // Bent return ducts, in two straight banks on flat nozzles.
      for (let i=0;i<6;i++) {
        const dir = i%2 ? 1 : -1;
        const base = nz.slot ? M4.trs((Math.floor(i/2)-1)*0.775*w,dir*r,nz.z,0,0,dir>0?0:Math.PI) : onBody(i*Math.PI/3,r,nz.z);
        const span = length*(i%3 === 0 ? 1.17 : 0.91);
        const path = [V(0,nz.r1-r-0.061,0.233),V(0,0,0.078),V(0,0,-span*0.4),V(0,0,-span)];
        shell('steel',tube(path,0.073*s,hi?12:3,hi?8:4),base);
        pb.add('glow',cyl(0.062*s,0.062*s,0.035,hi?12:5).rotateX(HALF),base.clone().multiply(M4.t(0,0,-span)));
        if (hi) pb.add('copper',cyl(0.102*s,0.107*s,0.143*s,10).rotateX(HALF),base.clone().multiply(M4.t(0,0,-span+0.12*s)));
      }
    } else if (kit.nozzle === 11) {
      crossbar(tip,0.049*s,false);
      for (const sd of [-1,1]) {
        const path = Array.from({ length: 13 }, (_, i) => {
          const t = i/12, rad = i === 0 ? nz.r1 : r;
          return nz.slot ? V(sd*w*(1-2*t),sd*rad,nz.z+0.174*(1-t)-t*length)
            : P((sd<0?Math.PI:0) + t*3.53,rad,nz.z+0.174*(1-t)-t*length);
        });
        shell('dark',tube(path,0.059*s,hi?28:10,hi?6:3));
        if (hi) pb.add('glow',tube(path.map(a => V(a.x*1.05,a.y*1.05,a.z)),0.025*s,27,4));
      }
    }
  }

  const out: EngineKit = { parts: pb.build(), flaps };
  { const hull = out.parts.get('hull'); if (hull) heatAlong(hull, -spec.L / 2, spec.L); } // kit plates and fins glow by their place along the engine
  if (flaps !== eg.flaps) for (const f of flaps) heatAlong(f.geo, -spec.L / 2, spec.L, f.pivot.z);
  // A player can cycle through hundreds of outfits. Assemblies own their merged geometry, not these templates.
  if (cache.size >= 80) cache.delete(cache.keys().next().value!);
  cache.set(key, out);
  return out;
}
