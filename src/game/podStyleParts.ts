// Style-Teile: eleven fins, intakes and nozzles for every engine (order and names: styleChoices.ts, saved and sent as numbers). Plan step 3L:
// from „Ultra“ on they are wing sections with rudders, rings with a profile, finned coolers, coils and rams on flanges; below that the plain
// shapes with the triangle counts of before. The inside of every nozzle part stays outside `nozzle.open`, the reach of the open petals.
import * as THREE from 'three';
import { M4, boltRing, cyl, extrude, foil, lathe, prof, radial, rbox, sphere, torus, tube } from './podKit';
import { V, airfoil, chordAt, foilRing, type Fit, type P2 } from './podKitForge';

const HALF = Math.PI / 2;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const wing = (cr: number, ct: number, span: number, sweep: number): P2[] => [[0, 0], [-cr, 0], [-sweep - ct, span], [-sweep, span]];
const sub = (m: THREE.Matrix4, x: number, y: number, z: number) => m.clone().multiply(M4.t(x, y, z));

export function styleParts(f: Fit, kit: { fins: number; intake: number; nozzle: number }, inPaint: (g: THREE.BufferGeometry) => THREE.BufferGeometry) {
  if (kit.fins) finParts(f, kit.fins);
  if (kit.intake) intakeParts(f, kit.intake, inPaint);
  if (kit.nozzle) nozzleParts(f, kit.nozzle);
}

/** slim body with a light in its nose: the tip of a wing */
function pod(f: Fit, m: THREE.Matrix4, r: number, l: number) {
  f.shell('steel', lathe(prof([[0.002, -l / 2], [r * 0.7, -l * 0.28], [r, l * 0.05], [r * 0.8, l * 0.32], [r * 0.45, l * 0.44, 1]]), f.rich ? 14 : 9, 0), m);
  f.pb.add('glow', sphere(r * 0.46, 8, 5), sub(m, 0, 0, l * 0.44));
}
/** thin light along the leading edge of an outline */
function edgeLight(f: Fit, pts: P2[], y0: number, y1: number, m: THREE.Matrix4) {
  f.pb.add('glow', tube([0, 0.33, 0.67, 1].map(t => { const y = y0 + (y1 - y0) * t; return V(0, y, chordAt(pts, y)[1] + 0.003); }), 0.011, 10, 5), m);
}

function finParts(f: Fit, id: number) {
  const { pb, K, hp, s, hi, ul, rich, len, zm, flat, W, LIV, shell, set, on, at, onBody, room, over, out, fits } = f, { body: bd, spine: sp, tail: tl, nozzle: nz } = hp;
  /** other places for a part drawn for the crown: round the engine towards its free inner flank first, on a slab out on the shoulders */
  const crown = flat ? [0, out * W * 0.78, -out * W * 0.78] : [0, ...[0.12, 0.24, 0.36, 0.5, 0.66, 0.8, 0.92, 1.05, 1.18].flatMap(a => (a < 0.4 ? [-out * a, out * a] : [-out * a]))], shoulder = (u: number) => (flat && u ? bd.r - sp.y : 0), front = hp.mouth.z - 0.07, rear = flat ? nz.z + 0.5 : f.pylon.z < sp.zA ? Math.max(f.pylon.z + 0.35, sp.zA - 1.3) : sp.zA - 0.35;
  type Room = ReturnType<typeof room>;
  if (id === 1) { // Haifinne: one dorsal fin ahead of the pylon
    const h = clamp(0.9 * bd.r + 0.3, 0.5, 1.25), full = Math.max(sp.zB, sp.zA + 0.5) - sp.zA; let run = full, q: Room = null;
    for (const k of [1, 0.75, 0.55]) if (!q) { q = room(fits(crown, sp.y + h, 0.06), flat ? 0.08 : 0.09, sp.zA, sp.zA + full * k, sp.y + h * 1.06, Math.min(rear, sp.zA), Math.min(front, sp.zB + 1)); if (q) run = full * k; }
    const a = sp.zA + (q?.dz ?? 0), b = a + run, pts: P2[] = [[b, 0], [a, 0], [a + 0.05, h], [a + 0.32 * (b - a), h * 1.04]], m = M4.t(0, sp.y - 0.04, 0);
    over(q?.u ?? 0, shoulder(q?.u ?? 0), [0.25, 0.75].map(t => at(0, sp.y, a + t * (b - a))), () => {
      K.fin(pts, 0.06, m, { split: 0.7, shoe: true }); if (ul) pod(f, sub(m, 0, h * 1.03, a + 0.05 + 0.14 * (b - a)), 0.03, Math.min(0.5, 0.3 * (b - a))); else if (hi) pb.add('glow', sphere(0.03, 6, 4), M4.t(0, sp.y + h * 1.02, a + 0.1));
      if (rich) { const y = h * 0.74, z = chordAt(pts, y)[1]; pb.add('chrome', cyl(0.004, 0.011, 0.34, 8).rotateX(HALF), sub(m, 0, y, z + 0.13)); pb.add('dark', cyl(0.018, 0.022, 0.06, 10).rotateX(HALF), sub(m, 0, y, z - 0.01)); }
    });
  } else if (id === 2) { // Doppelleitwerk: twin fins astride the cable
    const h = clamp(0.8 * bd.r + 0.3, 0.45, 1.1);
    for (const sd of [-1, 1] as const) {
      let k = 1, q: Room = flat ? { u: 0, dz: 0 } : null; for (const c of [1, 0.72, 0.5]) if (!q) { q = room([sd * 0.56, sd * 0.42, sd * 0.3, sd * 0.75], 0.1, tl.z - 0.33 * c, tl.z + 0.92 * c, tl.y + h, nz.z + 0.02, sp.zA + 0.7); if (q) k = c; }
      if (!q) continue; const pts: P2[] = [[0.9 * k, 0], [0, 0], [-0.3 * k, h], [0.18 * k, h * 1.03]], z = tl.z + q.dz;
      const m = flat ? M4.trs(sd * 0.3 * W, tl.y - 0.03, tl.z + 0.5, 0, 0, -sd * 0.3) : onBody(q.u, tl.y - 0.03, z);
      set([flat ? at(sd * 0.3 * W, tl.y, tl.z + 0.95) : on(q.u, tl.y, z + 0.45)], () => { K.fin(pts, 0.05, m, { split: 0.66, shoe: true }); if (ul) pod(f, sub(m, 0, h * 0.98, -0.06), 0.028, 0.44); }, sd, 35);
    }
  } else if (id === 3) { // Pfeilflügel: swept wings with a pod at the tip
    const a0 = 0.87, span = clamp(Math.min(0.6 * bd.r + 0.25, (hp.sideMax + 0.12) / Math.sin(a0) - bd.r), 0.3, 0.95), cr0 = clamp(len * 0.5, 0.8, 1.8);
    for (const sd of [-1, 1] as const) {
      let cr = cr0, q: Room = null; for (const k of flat ? [] : [1, 0.76, 0.58]) if (!q) { q = room(fits([sd * a0, sd * 0.62, sd * 1.15, sd * 1.5, sd * 0.4], bd.r + span), 0.07, zm - cr0 * k * 0.55, zm + cr0 * k * 0.45, bd.r + span, bd.zA - 0.7, bd.zB + 0.9); if (q) cr = cr0 * k; }
      if (flat) q = room([sd * HALF], 0.25, zm - cr * 0.55, zm + cr * 0.45, W + span, bd.zA - 0.4, front - 0.2, true);
      if (!q) continue; const z = zm + q.dz, a = q.u;
      const m = flat ? M4.trs(sd * W * 0.92, 0.12, z + cr * 0.45, 0, 0, -sd * a0) : onBody(a, bd.r - 0.03, z + cr * 0.45);
      set([flat ? at(sd * W * 0.85, bd.r, z) : on(a, bd.r, z - cr * 0.05)], () => {
        K.fin(wing(cr, cr * 0.38, span, cr * 0.62), 0.045, m, { split: 0.72, shoe: true });
        if (ul) pod(f, sub(m, 0, span - 0.02, -cr * 0.78), 0.032, cr * 0.5); else pb.add('steel', rbox(0.06, 0.05, cr * 0.42, 0.012), sub(m, 0, span, -cr * 0.81));
        if (rich) K.ram(V(-sd * 0.13, 0.03, -cr * 0.3), V(-sd * 0.02, span * 0.42, -cr * 0.5), 0.014, m);
      }, sd, 20);
    }
  } else if (id === 4) { // Delta: swept blades, mounted clear of the control-cable eye
    const height = clamp(0.6 * s + 0.32, 0.51, 0.959);
    for (const sign of [-1, 1] as const) {
      let k = 1, q: Room = flat ? { u: 0, dz: 0 } : null; for (const c of [1, 0.72, 0.5]) if (!q) { q = room([0.418 * sign, 0.3 * sign, 0.22 * sign, 0.6 * sign], 0.09, tl.z - 0.8 * c, tl.z + 1.28 * c, tl.y + height, nz.z - 0.45, sp.zA + 1); if (q) k = c; }
      if (!q) continue; const pts: P2[] = [[-0.77 * k, height], [0.06 * k, height * 0.84], [1.26 * k, 0.016], [0.09 * k, -0.026]], z = tl.z + q.dz;
      const root = flat ? M4.trs(sign * W * 0.41, tl.y - 0.09, tl.z, 0, 0, -sign * 0.446) : onBody(q.u, tl.y - 0.092, z);
      set([flat ? at(sign * W * 0.41, tl.y, tl.z + 0.7) : on(q.u, tl.y, z + 0.7)], () => {
        K.fin(pts, 0.066, root, { split: 0.7 });
        if (ul) { pod(f, sub(root, 0, height * 0.93, -0.36 * k), 0.036, 0.72 * k); edgeLight(f, pts, height * 0.16, height * 0.72, root); K.foot(sub(root, 0, 0.1, 0.72 * k), 0.15, 0.7 * k, 'dark', 0.036); return; }
        K.fin([[-0.69, height], [-0.24, height * 0.91], [-0.111, height * 0.728], [-0.57, height * 0.825]], 0.083, root, { key: 'steel' });
        pb.add('glow', rbox(0.091, 0.052, 0.257), root.clone().multiply(M4.trs(0, height - 0.044, -0.57, 0.159)));
      }, sign, 35);
    }
  } else if (id === 5) { // Bogen: lighted overhead bow
    let radius = clamp(s * 0.616, 0.36, 0.67), q: Room = null; const pz = 0.5 * (sp.zA + sp.zB);
    for (const k of [1, 0.8, 0.62]) if (!q) { const r = radius * k; q = room(fits(crown, sp.y + 0.3 + r, r * 0.6), flat ? r + 0.08 : Math.atan2(r + 0.16, sp.y + 0.05), pz - 0.46, pz + 0.46, sp.y + 0.32 + r, Math.min(rear, pz - 0.46), Math.min(front, sp.zB + 1.1)); if (q) radius = r; }
    const pivot = pz + (q?.dz ?? 0), bow = (r: number, thick: number, t: number) => torus(r, thick, hi ? 6 : 4, hi ? 22 : 8, Math.PI).rotateX(-0.391).translate(0, sp.y + 0.22, pivot + t);
    over(q?.u ?? 0, shoulder(q?.u ?? 0), [-1, 1].map(sd => at(sd * radius * 0.6, sp.y, pivot)), () => {
      shell('steel', ul ? foilRing(radius + 0.01, 0.24, 0.095, 0, rich ? 36 : 22, -HALF, Math.PI).rotateX(-0.391).translate(0, sp.y + 0.22, pivot) : bow(radius, 0.076, 0));
      pb.add('glow', ul ? torus(radius + 0.01, 0.014, 5, 30, Math.PI).rotateX(-0.391).translate(0, sp.y + 0.22 + 0.047, pivot + 0.112) : bow(radius, 0.025, 0.071));
      for (const sd of [-1, 1]) {
        K.fin([[-0.4, -0.43], [0.41, -0.43], [0.106, 0.267], [-0.142, 0.248]], 0.129, M4.t(sd * radius, sp.y, pivot));
        pb.add('dark', cyl(0.089, 0.109, 0.179, ul ? 18 : 8), M4.trs(sd * radius, sp.y + 0.183, pivot, 0, 0, HALF)); if (rich) K.ram(V(sd * radius, sp.y - 0.1, pivot - 0.36), V(sd * radius, sp.y + 0.3, pivot - 0.2), 0.018);
      }
    });
  } else {
    // The dorsal kits sit forward of the steering saddle. Narrow and stacked engines use the same stations, but the flat ones have a wider mounting rail.
    const span = clamp(sp.zB - sp.zA, 0.56, 1.85), top = sp.y, zw = sp.zA + 0.49 * span, w0 = flat ? W * 0.68 : Math.min(0.57 * s, hp.sideMax * 0.61), h = clamp(s * 0.813, 0.56, 1.12);
    let w = w0, q: Room = null; const wide = id === 9 ? 1.5 : id === 7 ? 1.18 : id === 8 ? 1.12 : 0.8;
    for (const k of [1, 0.8, 0.62, 0.46, 0.34]) if (!q) { const v = w0 * k; q = room(fits(crown, top + h, v * wide), flat ? v * wide + 0.02 : 0.03 + Math.max(Math.atan2(v * 0.73, top), Math.atan2(v * wide, top + h * 0.5)), zw - span * (id === 11 ? 0.42 : 0.68), zw + span * (id === 6 ? 0.62 : 0.44), top + h * 1.2, Math.min(rear, zw - span * (id === 11 ? 0.42 : 0.68)), Math.min(front, sp.zB + 1.2)); if (q) w = v; }
    if (!q) w = w0 * 0.62; const z = zw + (q?.dz ?? 0);
    const sheet = (pts: P2[], width: number) => foil(pts, width, hi ? 0.009 : 0).rotateY(-HALF);
    over(q?.u ?? 0, shoulder(q?.u ?? 0), [-0.28, 0.28].map(t => at(0, top, z + t * span)), () => {
      const rail = M4.t(0, top - 0.027, z); pb.add('dark', rbox(w * 1.42, 0.147, span * 0.774, 0.01), rail);
      if (rich) K.bolts(rail, [-0.4, -0.2, 0, 0.2, 0.4].flatMap(t => [-0.66, 0.66].map((x): P2 => [x * w, t * span * 0.86])), 0.078, 0.013);
      if (id === 6) { // Gabelkiel: split forward fork with inset lamp rails
        const pts: P2[] = [[-0.44 * span, 0], [0.21 * span, 0], [0.61 * span, h], [0.403 * span, h], [0, 0.513 * h]];
        for (const sd of [-1, 1]) {
          const frame = M4.trs(sd * w * 0.23, top - 0.04, z, 0, 0, -sd * 0.316); K.fin(pts, 0.087, frame);
          if (ul) edgeLight(f, pts, 0.18 * h, 0.92 * h, frame); else pb.add('glow', sheet([[-0.36 * span, 0.13 * h], [0, 0.512 * h], [0.415 * span, 0.97 * h], [0.362 * span, 0.951 * h]], 0.097), frame);
          if (hi) { pb.add('copper', cyl(0.092, 0.099, 0.119, ul ? 20 : 12).rotateZ(HALF), sub(frame, 0, 0.134, 0)); pb.add('chrome', rbox(0.121, 0.051, span * 0.22), sub(frame, 0, h, 0.506 * span)); }
          if (rich) K.ram(V(sd * 0.02, 0.1, -0.36 * span), V(sd * 0.02, 0.44 * h, 0.02 * span), 0.02, frame);
        }
      } else if (id === 7) { // Brücke: elevated, two-storey transverse stabiliser
        for (const sd of [-1, 1]) {
          const post = M4.t(sd * 0.61 * w, top - 0.276 * s, z); K.fin([[0, 0], [0.37 * span, 0], [0.031, h * 1.091], [-0.27 * span, h * 1.091]], 0.066, post, { key: 'dark' });
          if (ul) K.ram(V(sd * 0.61 * w, top + 0.02, z - 0.3 * span), V(sd * 0.61 * w, top + 0.7 * h, z - 0.2 * span), 0.022); else if (hi) pb.add('chrome', cyl(0.025, 0.039, h * 0.86, 7), M4.trs(sd * 0.61 * w, top + 0.35 * h, z - 0.17 * span, -0.42));
        }
        const y = top + 1.091 * h - 0.276 * s;
        if (ul) for (const sd of [-1, 1]) { // two wings meet in the middle, each with a rudder
          const upper = M4.trs(0, y, z - 0.137 * span, 0.173).multiply(M4.trs(0, 0, 0, 0, 0, -sd * HALF)); K.fin([[-0.23 * span, 0], [0.23 * span, 0], [0.15 * span, 1.11 * w], [-0.23 * span, 1.11 * w]], 0.05, upper, { split: 0.7 });
          K.fin([[-0.112 * span, 0], [0.112 * span, 0], [0.08 * span, 0.66 * w], [-0.112 * span, 0.66 * w]], 0.036, M4.trs(0, y - 0.176, z - 0.085 * span, 0, 0, -sd * HALF), { key: 'steel' }); pod(f, M4.t(sd * 1.1 * w, y - 0.004, z - 0.15 * span), 0.026, 0.42 * span);
        } else { pb.add('hull', rbox(2.24 * w, 0.038, 0.459 * span).rotateX(0.173), M4.t(0, y, z - 0.137 * span), LIV); pb.add('steel', rbox(1.33 * w, 0.04, 0.224 * span), M4.t(0, y - 0.176, z - 0.085 * span)); }
        pb.add('glow', ul ? rbox(1.7 * w, 0.014, 0.02) : rbox(1.77 * w, 0.038, 0.038), M4.t(0, y + 0.043, z - 0.371 * span));
      } else if (id === 8) { // Dreizack: staggered central keel and two swept winglets
        for (const sd of [-1, 0, 1]) {
          const size = (sd ? 0.66 : 1.177) * h, m = M4.trs(sd * w * 0.582, top - (sd ? 0.147 * s : 0.02), z, 0, 0, -sd * 0.56);
          K.fin([[-0.54 * span, -0.042], [0.397 * span, -0.042], [-0.377 * span, size], [-0.766 * span, size]], 0.076, m, { split: 0.72 });
          if (ul) pod(f, sub(m, 0, size - 0.03, -0.55 * span), 0.032, 0.46 * span);
          else { shell('steel', sheet([[-0.766 * span, size], [-0.38 * span, size], [-0.29 * span, size * 0.86], [-0.726 * span, size * 0.855]], 0.091), m); if (hi) pb.add('glow', sphere(0.043, 8, 5), sub(m, 0, size - 0.023, -0.765 * span)); }
        }
      } else if (id === 9) { // Gleiter: shouldered wing on a pylon with two upward folded tips
        const half = Math.min(1.45 * w, hp.sideMax * 0.87) * (w / w0 < 0.99 ? 0.96 : 1), y = top + h * 0.48;
        K.fin([[-0.31 * span, 0], [0.28 * span, 0], [-0.08 * span, h * 0.5], [-0.39 * span, h * 0.5]], 0.178 * s, M4.t(0, top, z), { key: 'steel' });
        for (const side of [-1, 1]) {
          K.fin([[-0.382 * span, 0], [0.03 * span, 0], [-0.294 * span, half], [-0.598 * span, half]], 0.081 * s, M4.trs(0, y, z, 0, 0, -side * HALF), { split: 0.68 });
          K.fin([[-0.598 * span, 0], [-0.294 * span, 0], [-0.523 * span, 0.319 * h], [-0.647 * span, 0.319 * h]], 0.053 * s, M4.t(side * half, y, z));
          pb.add('glow', ul ? rbox(0.018, 0.014, span * 0.15) : rbox(0.059 * s, 0.037 * s, span * 0.17), M4.t(side * half, y + h * (ul ? 0.3 : 0.19), z - span * (ul ? 0.585 : 0.552)));
          if (rich) K.ram(V(side * 0.1 * w, top + 0.08, z - 0.02 * span), V(side * 0.5 * half, y - 0.015, z - 0.22 * span), 0.017);
        }
      } else if (id === 10) { // Radiator: five raked cooler packs and their coolant feed
        for (let j = 0; j < 5; j++) {
          const size = h * (0.98 - 0.109 * j), p = M4.t(0, top, z + span * (j - 2) * 0.177), rake = Math.atan2(0.18 * span, size);
          if (ul) { K.core(p.clone().multiply(M4.trs(0, size / 2, -0.09 * span, -HALF - rake)), 1.074 * w, size * 0.97, 0.062 * s + 0.012); pb.add('hull', rbox(1.12 * w, 0.03 * s, 0.07 * span + 0.02, 0.008), sub(p, 0, size, -0.187 * span), LIV); }
          else { pb.add('hull', extrude([[-0.033 * span, 0], [0.034 * span, 0], [-0.167 * span, size], [-0.212 * span, size]], 1.074 * w, 0.004).rotateY(-HALF), p, LIV); if (hi) pb.add('steel', rbox(1.14 * w, 0.024 * s, 0.061 * span), sub(p, 0, size, -0.19 * span)); }
        }
        for (const sd of [-1, 1]) pb.add('copper', cyl(0.052 * s, 0.041 * s, span, hi ? 10 : 5).rotateX(HALF), M4.t(sd * w * 0.52, top + 0.153 * h, z - 0.044 * span));
      } else { // Orbit: hollow, upright signal disc between two shoes
        const r = 0.464 * h, mount = M4.trs(0, top + r, z, 0, HALF), hoop = (q: number, d: number) => torus(q, d, hi ? 6 : 3, hi ? 24 : 10);
        shell('steel', ul ? foilRing(r, 0.15 * s, 0.085 * s, 0, rich ? 40 : 26) : hoop(r, 0.051 * s), mount); pb.add('glow', hoop(r - 0.05 * s, 0.017 * s), mount);
        if (ul) { K.fin([[-0.11 * s, -r], [0.11 * s, -r], [0.07 * s, r], [-0.07 * s, r]], 0.06 * s, M4.t(0, top + r, z)); pb.add('copper', hoop(r * 0.42, 0.02 * s), mount); pb.add('steel', cyl(0.085 * s, 0.085 * s, 0.1 * s, 18).rotateZ(HALF), M4.t(0, top + r, z)); }
        else pb.add('hull', rbox(0.139 * s, 0.071 * s, 2 * r), M4.t(0, top + r, z), LIV);
        for (const sd of [-1, 1]) pb.add('hull', rbox(w * 0.87, r * 0.47, 0.169 * s, 0.01), M4.t(0, top + r * 0.138, z + sd * r * 0.576), LIV);
      }
    });
  }
}

function intakeParts(f: Fit, id: number, inPaint: (g: THREE.BufferGeometry) => THREE.BufferGeometry) {
  const { pb, K, hp, s, hi, ul, rich, seg, LIV, shell, set, on, at, onBody, room } = f, mo = hp.mouth;
  /** clamps that hold a part on the rim, a bolt on each */
  const rim = (n: number, reach = 0.2, phase = 0.3) => {
    if (!ul || mo.slot) return;
    for (let i = 0; i < n; i++) { // (none where a flap swings)
      const a = -phase - i / n * Math.PI * 2; if (!room([Math.atan2(Math.sin(a), Math.cos(a))], 0.07, mo.z - reach * 0.75, mo.z + reach * 0.3, mo.r + 0.05)) continue;
      pb.add('dark', rbox(0.05 * s + 0.02, 0.026, reach, 0.007), onBody(a, mo.r + 0.012, mo.z - reach * 0.22)); pb.add('chrome', cyl(0.012, 0.012, 0.016, 6), onBody(a, mo.r + 0.032, mo.z - reach * 0.55));
    }
  };
  const seats = mo.slot ? [-0.6, 0, 0.6].map(x => at(x * mo.slot![0], mo.slot![1] + 0.08, mo.z - 0.2)) : [0.4, 1.97, 3.54, 5.11].map(a => on(a, mo.r, mo.z - 0.16));
  set(seats, () => {
    if (id === 1) { // Gitter: guard grille
      if (mo.slot) {
        const [w, h] = mo.slot, z = mo.z + 0.1;
        for (let i = -4; i <= 4; i++) pb.add('steel', rbox(0.025, h * 2 + 0.06, 0.03, 0.006), M4.t(i * w * 0.22, 0, z));
        for (const fy of [-0.5, 0, 0.5]) pb.add('steel', rbox(w * 2 + 0.06, 0.02, 0.03, 0.006), M4.t(0, fy * h * 1.3, z + 0.012));
      } else {
        const z = mo.z + 0.06, r = mo.ri * 1.03, tb = 0.012 * s + 0.007;
        if (ul) pb.add('steel', foilRing(r, 0.11, tb * 3.4, z - 0.01, seg));
        for (const k of ul ? [0.8, 0.6, 0.4] : [1, 0.66, 0.36]) pb.add('steel', torus(r * k, k === 1 ? tb * 1.8 : tb * (ul ? 0.72 : 1), 5, seg), M4.t(0, 0, z + (ul ? (1 - k) * 0.03 : 0)));
        if (ul) { // bars bow forward to a hub
          pb.add('steel', radial(() => tube([V(0, r, z - 0.02), V(0, r * 0.7, z), V(0, r * 0.4, z + 0.012), V(0, r * 0.14, z + 0.016)], tb * 0.72, rich ? 8 : 4, rich ? 6 : 5), rich ? 16 : 10));
          pb.add('dark', cyl(r * 0.15, r * 0.17, 0.04, rich ? 18 : 10).rotateX(HALF), M4.t(0, 0, z + 0.012)); if (rich) pb.add('chrome', boltRing(r * 0.1, 6, 0.012, z + 0.03)); rim(rich ? 8 : 4);
        } else pb.add('steel', radial(() => cyl(tb, tb, r * 0.66, 5).translate(0, r * 0.67, z), 8));
      }
    } else if (id === 2) { // Langer Dorn: nose spike with a probe
      const z = hp.spikeZ, r = 0.05 * s + 0.012;
      pb.add('chrome', lathe(prof(ul ? [[r, z - 0.3, 1], [r * 0.95, z - 0.02], [r * 1.12, z, 1], [r * 1.12, z + 0.05, 1], [r * 0.72, z + 0.07, 1], [r * 0.6, z + 0.42], [r * 0.74, z + 0.43, 1], [r * 0.74, z + 0.47, 1], [r * 0.42, z + 0.49, 1], [0.012, z + 1.0], [0, z + 1.15]] : [[r, z - 0.3, 1], [r * 0.62, z + 0.25], [0.012, z + 1.0], [0, z + 1.15]]), ul ? 18 : 8, 0));
      pb.add('dark', torus(r * 0.95, 0.014, 5, 10), M4.t(0, 0, z - 0.05)); pb.add('glow', sphere(0.022, 6, 4), M4.t(0, 0, z + 1.14));
      if (ul) { for (let i = 0; i < 5; i++) pb.add('copper', torus(r * 0.7, 0.006, 5, 16), M4.t(0, 0, z + 0.15 + i * 0.035)); pb.add('steel', radial(() => airfoil([[-0.05, 0], [0.06, 0], [0.01, r * 1.4], [-0.05, r * 1.4]], 0.014).translate(0, r * 0.5, z + 0.36), 3)); }
    } else if (id === 3) { // Irisblende: shutter blades
      if (mo.slot) {
        const [w, h] = mo.slot, z = mo.z + 0.09;
        for (const sy of [-1, 1]) shell('dark', rbox(w * 2 + 0.04, h * 0.62, 0.025, 0.006), M4.trs(0, sy * h * 0.72, z, sy * 0.18, 0, 0));
        pb.add('steel', rbox(w * 2 + 0.1, 0.03, 0.04, 0.008), M4.t(0, 0, z + 0.01));
      } else {
        // eight metal leaves, each twisted about its radial axis so that it laps over the next one like a real shutter
        const z = mo.z + 0.05, ro = mo.ri * 1.03, n = 8, w = ro * Math.sin(Math.PI / n), d = ro * 0.42, sh = w * 0.34, tw = 0.16; // outer corners lie on the ring
        shell('steel', ul ? foilRing(ro + 0.01, 0.1, 0.045 * s + 0.02, z - 0.02, seg) : torus(ro, 0.022 * s + 0.01, 5, seg), ul ? undefined : M4.t(0, 0, z));
        shell('steel', radial(() => extrude([[-w, 0], [w, 0], [w * 0.4 + sh, -d], [-w * 0.9 + sh, -d]], 0.014, 0).rotateY(tw).translate(0, ro * Math.cos(Math.PI / n), z + w * Math.sin(tw)), n));
        pb.add('dark', radial(() => rbox(w * 1.5, 0.02, 0.012, 0.004).rotateY(tw).translate(sh * 0.5, ro * Math.cos(Math.PI / n) - d, z + w * Math.sin(tw) + 0.012), n)); // dark lip on the inner edge
        if (hi) pb.add('chrome', radial(() => cyl(0.018 * s + 0.008, 0.018 * s + 0.008, 0.035, 6).rotateX(HALF).translate(0, ro, z + 0.024), n, Math.PI / n)); // leaf pivots
        if (ul) { rim(8); for (const a of (rich ? [0.785, 2.356, -2.356, -0.785] : [0.785, -2.356]).filter(q => room([q], 0.14, mo.z - 0.12, mo.z + 0.08, mo.r + 0.08))) K.ram(V(-0.13 * s, 0.045, -0.02), V(0.1 * s, 0.035, 0.05), 0.017, onBody(a, mo.r, mo.z - 0.05)); }
      }
    } else if (id === 4 || id === 5) { // Speichen: three spokes lock to a floating bearing · Halo: a ring that leaves the compressor free
      const halo = id === 5, z = mo.z + 0.109;
      if (mo.slot) {
        const [w, h] = mo.slot;
        for (const sy of [-1, 1]) {
          shell('dark', rbox(w * 2.02, 0.069, 0.297), M4.t(0, sy * h, z - 0.057));
          if (halo) pb.add('glow', rbox(w * 1.908, 0.038, 0.041), M4.t(0, sy * h, z + 0.097)); else for (let j = -2; j <= 2; j++) shell('steel', rbox(0.063, h * 1.42, 0.17), M4.trs(j * w * 0.386 + sy * 0.108, sy * h * 0.484, z, 0, 0, -0.58));
        }
        if (halo) for (const sx of [-1, 1]) pb.add('glow', rbox(0.04, h * 2, 0.043), M4.t(sx * w * 0.956, 0, z + 0.097));
      } else {
        const ri = mo.ri * (halo ? 0.931 : 0.356), out = mo.r - ri - 0.033;
        shell('dark', ul ? foilRing(ri, 0.2 * s, 0.11 * s, z - 0.022 * s, seg) : torus(ri, 0.071 * s, hi ? 5 : 4, hi ? seg : 10), ul ? undefined : M4.t(0, 0, z));
        pb.add('glow', torus(ri, (halo ? 0.037 : 0.019) * s * (ul ? 0.5 : 1), hi ? 4 : 3, hi ? seg : 10), M4.t(0, 0, z + (ul ? 0.074 : 0.064) * s));
        const plate = (dx: number, dy: number) => extrude([[-dx, 0], [dx, 0], [dx * 0.87, dy], [-dx * 1.51, dy]], 0.129 * s, 0).translate(0, ri, z - 0.049);
        shell('steel', radial(() => ul && !halo ? airfoil([[-0.1 * s, 0], [0.1 * s, 0], [0.05 * s, out], [-0.13 * s, out]], 0.055 * s, 0, 1, rich).translate(0, ri, z - 0.02) : plate(s * (halo ? 0.048 : 0.088), out), halo ? 6 : ul ? 5 : 3, 0.258));
        if (hi) pb.add('chrome', boltRing(ri, 9, ul ? 0.014 : 0.023, z + (ul ? 0.04 : 0.087))); rim(halo ? 6 : 5, 0.22, 0.258);
        if (ul && !halo) { pb.add('dark', lathe(prof([[ri * 0.8, z - 0.02], [ri * 0.5, z + 0.045 * s], [0.002, z + 0.066 * s]]), 20, 0)); pb.add('glow', cyl(ri * 0.2, ri * 0.2, 0.012, 14).rotateX(HALF), M4.t(0, 0, z + 0.068 * s)); }
      }
    } else {
      // The oval lens and scoop versions of a slot follow its width and height rather than the much smaller fan in its centre.
      const z0 = mo.z + 0.161, z = z0, w = mo.slot?.[0] ?? mo.ri, h = mo.slot?.[1] ?? mo.ri, n = hi ? Math.max(18, seg) : 9;
      if (id === 6) { // Schaufeln
        if (mo.slot) for (const sd of [-1, 1]) {
          shell('steel', rbox(2.073 * w, 0.08, 0.256), M4.t(0, sd * h, z - 0.092));
          for (const k of [-1, 0, 1]) pb.add('hull', rbox(w * 0.481, h * 0.586, 0.047), M4.trs(k * w * 0.655, sd * h * 0.769, z, sd * 0.981), LIV);
        } else {
          const vane = () => foil([[-0.183 * w, 0.59 * h], [0.164 * w, 0.58 * h], [0.332 * w, h], [-0.061 * w, h]], s * 0.076, hi ? 0.011 : 0).rotateX(-0.448).translate(0, h * 0.165, z + h * 0.357);
          shell('steel', radial(vane, 8)); // radial() supplies its own aLiv, so force these housings through the paint override
          pb.add('copper', torus(w, 0.027 * s, hi ? 5 : 3, n), M4.t(0, 0, z - 0.109)); if (hi) pb.add('dark', radial(() => rbox(0.082 * s, 0.141 * s, 0.244).translate(0, w, z - 0.117), 8));
          if (ul) { pb.add('steel', foilRing(w * 1.02, 0.12, 0.05 * s, z - 0.07, seg)); pb.add('chrome', radial(() => cyl(0.02 * s, 0.02 * s, 0.13 * s, 9).rotateZ(HALF).translate(0, w * 1.02, z - 0.01), 8)); rim(8, 0.2, 0.39); }
        }
      } else if (id === 7) { // Windfang
        const r = mo.slot ? h : mo.r; let k7 = 1, z = z0, u7 = 0; if (!mo.slot) for (const k of [1, 0.72, 0.5, 0.34]) { const q = room([0, ...[0.1, 0.2, 0.32, 0.45, 0.6, 0.8, 1, 1.2, 1.4, 1.65].flatMap(a => (a < 0.4 ? [-f.out * a, f.out * a] : [-f.out * a]))], 0.437 * k + 0.16 * s / r + 0.02, z0 - 0.5, z0 + 0.67, r + 0.2 * s, z0 - 0.5, z0 + 1.1); if (q) { k7 = k; z = z0 + q.dz; u7 = q.u; break; } if (k === 0.34) k7 = k; }
        const seat = (sd: number) => mo.slot ? M4.t(sd * 0.741 * w, r - 0.19 * s, z) : onBody(u7 + sd * 0.437 * k7, r - 0.067 * s, z), turned = M4.trs(0, 0, 0, 0, 0, -u7), put = (m: THREE.Matrix4) => turned.clone().multiply(m);
        for (const sd of [-1, 1]) {
          const m = seat(sd); shell('dark', foil([[-0.487, -0.036], [0.425, -0.14 * s], [0.658, 0.131 * s], [-0.111, 0.188 * s]], s * 0.289, 0.012).rotateY(-HALF), m);
          pb.add('glow', rbox(0.171 * s, ul ? 0.016 : 0.029, 0.14), m.clone().multiply(M4.trs(0, 0.081 * s, 0.609, -0.77)));
          if (hi) for (let i = 0; i < 5; i++) pb.add('steel', rbox(0.243 * s, 0.043, 0.055), m.clone().multiply(M4.trs(0, 0.191 * s - 0.008 * i, i * 0.102, 0.213)));
        }
        if (ul) for (const sd of [-1, 1]) K.fin([[-0.32, 0], [0.33, 0], [0.24, 0.399 * w * k7], [-0.32, 0.399 * w * k7]], 0.075, put(M4.trs(0, r + 0.012, z + 0.069, 0.128).multiply(M4.trs(0, 0, 0, 0, 0, -sd * HALF))), { split: 0.7 });
        else pb.add('hull', rbox(0.798 * w * k7, 0.075, 0.653).rotateX(0.128), put(M4.t(0, r + 0.012, z + 0.069)), LIV);
        if (!mo.slot) pb.add('dark', rbox(0.231 * w, 0.184, 0.247), put(M4.t(0, r - 0.09, z - 0.135)));
      } else if (id === 8) { // Linsenring
        const lens = (r: number, d: number) => torus(r, d, hi ? 6 : 3, n).scale(w, h, s);
        shell('dark', ul ? foilRing(0.593, 0.2, 0.13, 0, n).scale(w, h, s) : lens(0.593, 0.087), M4.t(0, 0, z + 0.072)); pb.add('glow', lens(0.563, ul ? 0.018 : 0.038), M4.t(0, 0, z + 0.145 * s + 0.01));
        for (const dir of [-1, 1]) {
          pb.add('hull', rbox(w * 0.514, 0.068 * s, 0.283), M4.t(dir * w * 0.802, 0, z - 0.04), LIV); pb.add('hull', rbox(0.068 * s, h * 0.514, 0.283), M4.t(0, dir * h * 0.802, z - 0.04), LIV);
          if (hi) for (const p of [-1, 1]) pb.add('chrome', cyl(0.048 * s, 0.051 * s, 0.112, 8).rotateX(HALF), M4.t(dir * w * 0.413, p * h * 0.413, z + 0.138));
        }
        rim(4, 0.26, 0); if (rich && !mo.slot) for (const a of [0.785, -2.356].filter(q => room([q], 0.08, mo.z - 0.18, mo.z + 0.12, mo.r + 0.1))) K.line([V(0, 0.02, -0.12), V(0, 0.07, 0.05), V(0, -mo.r + mo.ri * 0.66, 0.17)], 0.012, 'copper', onBody(a, mo.r, mo.z));
      } else if (id === 9) { // Visier: shields only the upper quadrant; the rotor stays visible
        const reach = 0.531 * s, side = (sd: number) => { for (let a = 1.132; a > 0.2; a -= 0.08) if (mo.slot || room([sd * a / 2], a / 2 + 0.06, z - 0.25, z + reach + 0.02, mo.r + 0.03)) return a; return 0.12; }, aL = side(-1), aR = side(1);
        if (mo.slot) { pb.add('hull', rbox(2.08 * w, 0.1 * s, reach + 0.23, 0.012).rotateX(0.122), M4.t(0, h - 0.07 * s, z + reach * 0.19), LIV); pb.add('glow', rbox(1.45 * w, 0.05 * s, 0.043), M4.t(0, h - 0.125 * s, z + reach * 0.69 + 0.104)); }
        else {
          pb.add('hull', inPaint(lathe(prof([[w, z - 0.239], [mo.r, z - 0.206], [mo.r * 0.96, z + reach, 1], [w * 0.96, z + reach], [w * 0.94, z - 0.124]]), n, LIV[2], -aL, aL + aR)));
          pb.add('glow', lathe(prof([[w, z + reach + 0.01], [w * 0.93, z + reach + 0.01]]), n, 0, -aL * 0.65, (aL + aR) * 0.65));
          if (ul) { for (const k of [0.15, 0.4, 0.6, 0.85]) { const a = -aL + (aL + aR) * k; pb.add('steel', rbox(0.03, 0.02, reach * 0.8, 0.006), onBody(a, mo.r + 0.004, z + reach * 0.42)); } for (const k of [0.06, 0.25, 0.42, 0.58, 0.75, 0.94]) { const a = -aL + (aL + aR) * k; K.bolts(onBody(a, mo.r, z - 0.14), [[0, 0]], 0.004, 0.013); } }
        }
        for (const sd of [-1, 1]) pb.add('chrome', rbox(0.118 * s, 0.117 * s, 0.436, 0.01), mo.slot ? M4.t(sd * w, h, z - 0.092) : onBody((sd < 0 ? -aL : aR) * 0.947, mo.r, z - 0.092));
      } else if (id === 10) { // Wabe: six connected hexagonal throats around a free central spinner
        for (let i = 0; i < 6; i++) {
          const a = i * Math.PI / 3, x = Math.cos(a) * w, y = Math.sin(a) * h;
          pb.add('hull', torus(0.329, 0.044, hi ? 6 : 3, 6).rotateZ(Math.PI / 6).scale(w, h, s * 1.56), M4.t(0.593 * x, 0.593 * y, z), LIV);
          pb.add('steel', rbox(0.129 * w, 0.143 * h, 0.297, 0.008), M4.t(0.937 * x, 0.937 * y, z - 0.116)); if (ul) pb.add('glow', torus(0.24, 0.012, 5, 6).rotateZ(Math.PI / 6).scale(w, h, s), M4.t(0.593 * x, 0.593 * y, z - 0.03));
        }
        if (hi) pb.add('copper', torus(0.948, 0.034, 5, 24).scale(w, h, s), M4.t(0, 0, z - 0.018)); rim(6, 0.24, HALF);
      } else { // Klammer: two jaw guards straddle the rim without crossing the fan
        for (const sd of [-1, 1]) {
          const frame = M4.trs(sd * 0.87 * w, 0, z, 0, 0, -sd * HALF);
          pb.add('hull', extrude([[-0.71 * h, -0.24 * s], [-0.48 * h, 0.16 * s], [0.48 * h, 0.16 * s], [0.71 * h, -0.24 * s], [0.42 * h, -0.25 * s], [0.25 * h, -0.069 * s], [-0.25 * h, -0.069 * s], [-0.42 * h, -0.25 * s]], 0.341, hi ? 0.009 : 0), frame, LIV);
          pb.add('glow', rbox(0.632 * h, 0.04 * s, 0.041), sub(frame, 0, 0.047 * s, 0.179)); if (hi) for (const i of [-1, 1]) pb.add('copper', cyl(0.045, 0.061, 0.37, 9).rotateX(HALF), sub(frame, 0.388 * h * i, 0, 0));
          if (ul) { K.bolts(frame, [-0.36, -0.12, 0.12, 0.36].flatMap(x => [-0.1, 0.1].map((q): P2 => [x * h, q])), 0.168 * s, 0.013); K.ram(V(-0.3 * h, 0.1 * s, -0.3), V(-0.3 * h, 0.05 * s, 0.02), 0.024, frame); K.ram(V(0.3 * h, 0.1 * s, -0.3), V(0.3 * h, 0.05 * s, 0.02), 0.024, frame); }
        }
      }
    }
  });
}

function nozzleParts(f: Fit, id: number) {
  const { pb, K, hp, s, hi, ul, rich, seg, flat, LIV, shell, set, on, at, P, onBody, room } = f, home = hp.nozzle; void flat;
  let back = 0; if (!home.slot) for (const d of id === 6 || id === 9 ? [0] : [0, 0.06, 0.12]) { back = d; if (Array.from({ length: 16 }, (_, i) => i / 16 * Math.PI * 2 - Math.PI).every(a => room([a], 0.2, home.z - 0.05 - d, home.z + 0.24 - d, home.open + 0.16))) break; }
  const nz = { ...home, z: home.z - back, tipZ: home.tipZ - back };
  const seats = nz.slot ? [-1, 1].flatMap(sy => [-0.5, 0.5].map(x => at(x * nz.slot![0], sy * nz.slot![1], nz.z + 0.2, sy))) : [0.785, 2.356, 3.927, 5.498].map(a => on(a, nz.r1, nz.z + 0.27));
  /** struts with a wing section from the tail cone out to `r` */
  const struts = (n: number, r: number, z: number, phase = Math.PI / 4) => {
    const h = Math.max(0.07, r - nz.r1 + 0.03); shell('steel', radial(() => airfoil([[-0.09, 0], [0.09, 0], [0.05, h], [-0.09, h]], 0.034, 0, 1).translate(0, nz.r1 - 0.012, z), n, phase));
    if (rich) for (let i = 0; i < n; i++) K.foot(onBody(-(phase + i / n * Math.PI * 2), nz.r1 - 0.004, z), 0.1, 0.22, 'dark', 0.022);
  };
  set(seats, () => {
    if (id === 1) { // Lang: afterburner can round the petals
      if (nz.slot) {
        const [w] = nz.slot, ho = nz.open + 0.07, zA = nz.z + 0.1, zE = nz.tipZ - 0.5, dz = zA - zE;
        for (const sy of [-1, 1]) { shell('steel', rbox(w * 2 + 0.3, 0.04, dz, 0.012), M4.t(0, sy * ho, (zA + zE) / 2)); pb.add('glow', rbox(w * 2 + 0.2, 0.02, 0.02, 0.006), M4.t(0, sy * (ho - 0.04), zE + 0.03)); if (ul) for (const q of [0.2, 0.5, 0.8]) shell('steel', rbox(w * 2 + 0.32, 0.03, 0.05, 0.008), M4.t(0, sy * (ho + 0.022), zA - q * dz)); }
        for (const sx of [-1, 1]) shell('steel', rbox(0.04, ho * 2, dz, 0.012), M4.t(sx * (w + 0.15), 0, (zA + zE) / 2));
      } else {
        const ro = nz.open + 0.08, zA = nz.z + 0.1, zE = nz.tipZ - 0.55;
        shell('steel', lathe(prof(ul ? [[ro - 0.04, zE, 1], [ro - 0.014, zE + 0.03, 1], [ro - 0.014, zE + 0.3, 1], [ro + 0.01, zE + 0.32, 1], [ro + 0.01, zE + 0.37, 1], [ro - 0.012, zE + 0.39, 1], [ro - 0.008, zA - 0.36, 1], [ro + 0.012, zA - 0.34, 1], [ro + 0.012, zA - 0.29, 1], [ro - 0.006, zA - 0.27, 1], [ro, zA - 0.06], [ro - 0.03, zA, 1]]
          : [[ro - 0.04, zE, 1], [ro - 0.01, zE + 0.5], [ro, zA - 0.06], [ro - 0.03, zA, 1]]), seg, 0));
        pb.add('dark', lathe(prof([[ro - 0.06, zA], [ro - 0.04, zA - 0.06], [ro - 0.05, zE + 0.5], [ro - 0.08, zE, 1], [ro - 0.04, zE]]), seg, 0));
        pb.add('glow', torus(ro - 0.075, ul ? 0.01 : 0.018, 5, seg), M4.t(0, 0, zE + 0.03));
        if (ul) { struts(6, ro - 0.03, zA + 0.02); pb.add('dark', radial(() => rbox(0.05, 0.008, 0.075, 0.002).translate(0, ro - 0.009, zA - 0.17), rich ? 24 : 12)); if (rich) pb.add('chrome', boltRing(ro + 0.004, 24, 0.009, zE + 0.345, true)); }
        else pb.add('steel', radial(() => rbox(0.05, ro - nz.r1 + 0.03, 0.1, 0.012).translate(0, (ro + nz.r1) / 2 - 0.03, zA + 0.05), 4, Math.PI / 4));
      }
    } else if (id === 2) { // Vektorpaddel: paddles on arms
      const rp = nz.open + 0.1, zP = nz.tipZ - 0.32, pw = nz.slot ? nz.slot[0] * 1.5 : 0.5 * s + 0.12;
      for (const a of nz.slot ? [0, Math.PI] : [0, 2.094, -2.094]) {
        if (ul && !nz.slot) { const q = pw / rp / 2; shell('dark', lathe(prof([[rp - 0.014, zP - 0.31, 1], [rp + 0.012, zP - 0.31, 1], [rp + 0.026, zP + 0.05], [rp + 0.014, zP + 0.31, 1], [rp - 0.014, zP + 0.31, 1], [rp - 0.014, zP - 0.31, 1]]), rich ? 14 : 8, 0, a - q, q * 2)); }
        else shell('dark', rbox(pw, 0.04, 0.62, 0.015), onBody(a, rp, zP));
        pb.add('steel', rbox(0.07, 0.06, nz.z + 0.22 - zP, 0.015), onBody(a, rp + 0.045, (nz.z + 0.22 + zP) / 2));
        pb.add('steel', rbox(0.07, Math.max(0.05, rp + 0.04 - nz.r1), 0.07, 0.015), onBody(a, (rp + 0.04 + nz.r1) / 2, nz.z + 0.2));
        pb.add('chrome', cyl(0.02, 0.02, pw * 0.8, ul ? 10 : 6).rotateZ(HALF), onBody(a, rp + 0.03, zP + 0.3));
        if (ul) { const m = onBody(a, rp, nz.z + 0.2); for (const x of [-1, 1]) K.ram(V(x * 0.085, 0.0, 0.02), V(x * pw * 0.26, 0.05, zP - nz.z - 0.02), 0.021, m); K.foot(onBody(a, nz.r1, nz.z + 0.24), 0.26, 0.2, 'dark'); for (const q of [-0.2, 0.2]) pb.add('steel', rbox(pw * 0.7, 0.02, 0.035, 0.006), onBody(a, rp + 0.03, zP + q)); }
      }
    } else if (id === 3) { // Zackenkrone
      const rc = nz.open + 0.07, zA = nz.z + 0.06, tl2 = zA - (nz.tipZ - 0.2);
      if (nz.slot) {
        const [w] = nz.slot, n = 7;
        for (const sy of [-1, 1]) { pb.add('steel', rbox(w * 2 + 0.1, 0.03, 0.08, 0.008), M4.t(0, sy * rc, zA)); for (let i = 0; i < n; i++) shell('steel', extrude([[-w / n, 0], [w / n, 0], [0, tl2]], 0.025, 0.006).rotateX(-HALF), M4.t((i - (n - 1) / 2) * 2 * w / n, sy * rc, zA)); }
      } else {
        const n = 12, tw = rc * Math.tan(Math.PI / n) * 0.96;
        if (ul) { shell('steel', foilRing(rc + 0.004, 0.13, 0.05, zA + 0.01, seg)); struts(6, rc, zA + 0.08); pb.add('dark', radial(() => rbox(0.018, 0.022, tl2 * 0.68, 0.004).translate(0, rc + 0.02, zA - tl2 * 0.38), n)); if (rich) pb.add('chrome', boltRing(rc + 0.02, 24, 0.01, zA + 0.01, true)); }
        else pb.add('steel', torus(rc, 0.03, 5, seg), M4.t(0, 0, zA));
        shell('steel', radial(() => extrude([[-tw, 0], [tw, 0], [0, tl2]], 0.025, 0.006).rotateX(-HALF).translate(0, rc, zA), n));
        if (!ul) pb.add('steel', radial(() => rbox(0.05, Math.max(0.05, rc - nz.r1 + 0.02), 0.08, 0.012).translate(0, (rc + nz.r1) / 2 - 0.02, zA + 0.04), 4, Math.PI / 4));
      }
    } else if (id === 4 || id === 5) { // Ionenring: vented collar with a coil · Fächer: flared vanes. Room for the open boost petals underneath
      const ring = id === 4, radius = nz.open + 0.068, tip = nz.tipZ - 0.194, length = nz.z - tip + 0.06;
      if (nz.slot) {
        const [w] = nz.slot;
        for (const sign of [-1, 1]) {
          shell('dark', rbox(2 * w + 0.113, 0.084, 0.141), M4.t(0, sign * radius, tip)); if (ring) pb.add('glow', rbox(2 * w, 0.054, 0.05), M4.t(0, sign * radius, tip - 0.076));
          for (let j = -2; j <= 2; j++) { const x = (ring ? 0.43 : 0.394) * j * w, reach = ring ? length : length + (3 - Math.abs(j)) * 0.12; shell('steel', rbox(ring ? 0.093 : w * 0.293, 0.045, reach), M4.trs(x, sign * radius, nz.z + 0.05 - reach / 2, 0, j * 0.033)); }
        }
      } else {
        const n = ring ? 4 : 8, inset = Math.min(0.23, Math.max(0.05, radius - nz.r1));
        shell('dark', radial(() => rbox(0.136, inset + 0.073, 0.126, hi ? 0.028 : 0).translate(0, radius - inset * 0.5, nz.z + 0.05), n));
        shell('steel', radial(() => rbox(ring ? 0.113 : s * 0.36, 0.053, length, 0.008).rotateZ(ring ? 0 : 0.208).translate(0, radius, tip + length / 2), n));
        if (ring) {
          shell('steel', ul ? foilRing(radius, 0.17, 0.1, tip + 0.03, seg) : torus(radius, 0.057, hi ? 5 : 4, hi ? seg : 10), ul ? undefined : M4.t(0, 0, tip));
          pb.add('glow', torus(radius, ul ? 0.016 : 0.031, hi ? 4 : 3, hi ? seg : 10), M4.t(0, 0, tip - (ul ? 0.06 : 0.047)));
          if (ul) pb.add('copper', radial(() => torus(0.06, 0.0085, 5, 12).rotateY(HALF).translate(0, radius + 0.004, tip + 0.13), rich ? 36 : 18)); // field winding
          if (hi) pb.add('copper', torus(radius, ul ? 0.02 : 0.036, 5, seg), M4.t(0, 0, tip + (ul ? 0.13 : 0.114)));
        } else {
          pb.add('glow', radial(() => rbox(0.039, 0.033, length * 0.76).translate(0, radius + 0.033, tip + length * 0.39), n));
          if (ul) { pb.add('chrome', radial(() => cyl(0.02, 0.02, s * 0.26, 9).rotateZ(HALF + 0.208).translate(0, radius + 0.01, nz.z + 0.05), n)); pb.add('steel', torus(radius - 0.01, 0.014, 5, seg), M4.t(0, 0, nz.z - 0.02)); }
        }
      }
    } else {
      // These housings go around the moving petals; their inside stays outside nz.open even under boost. Rings become rails on a rectangular outlet.
      const length = nz.z - nz.tipZ + 0.289 * s, tip = nz.z - length, r = Math.min(nz.open + 0.102 * s, hp.bottomMax - 0.061 * s), w = nz.slot?.[0] ?? r, n = hi ? seg : 9;
      const crossbar = (z: number, gauge: number, light: boolean) => {
        if (nz.slot) for (const sd of [-1, 1]) { const m = M4.t(0, sd * r, z), bar = rbox(w * 2.14, 2 * gauge, 2 * gauge, 0.005); if (light) pb.add('glow', bar, m); else shell('steel', bar, m); }
        else if (light) pb.add('glow', torus(r, ul ? gauge * 0.55 : gauge, hi ? 6 : 3, n), M4.t(0, 0, z)); else shell('steel', ul ? foilRing(r, gauge * 3.2, gauge * 1.7, z + gauge * 0.6, n) : torus(r, gauge, hi ? 6 : 3, n), ul ? undefined : M4.t(0, 0, z));
      };
      if (id === 6) { // Wirbel
        const nBlades = nz.slot ? 8 : 10;
        for (let j = 0; j < nBlades; j++) {
          const sd = (j & 1) ? 1 : -1, m = nz.slot ? M4.trs((Math.floor(j / 2) - 1.5) * w * 0.501, sd * r, nz.z, 0, 0, sd > 0 ? 0 : Math.PI) : onBody(j * Math.PI * 2 / nBlades, r, nz.z), sweep = (nz.slot ? 0.126 : 0.26) * s, bladeW = nz.slot ? w * 0.343 : s * 0.297;
          shell('steel', extrude([[-bladeW * 0.5, -0.072], [bladeW * 0.5, -0.072], [sweep + bladeW * 0.318, length * 0.904], [sweep - bladeW * 0.46, length]], 0.049 * s, 0).rotateX(-HALF), m);
          pb.add('dark', rbox(0.124 * s, Math.max(0.121, 2 * (r - nz.r1) + 0.058), 0.134, 0.009), sub(m, 0, nz.r1 - r, 0.058)); if (hi) pb.add('glow', rbox(bladeW * 0.68, 0.018, 0.046), sub(m, sweep * 0.877, 0.025 * s, -length * 0.895));
          if (rich) { K.bolts(m, [[-bladeW * 0.32, 0.03], [bladeW * 0.32, 0.03]], 0.026 * s, 0.012); pb.add('dark', rbox(0.018, 0.02, length * 0.7, 0.004).rotateY(-Math.atan2(sweep, length)), sub(m, sweep * 0.42, 0.03 * s, -length * 0.44)); }
        }
        if (ul && !nz.slot) pb.add('steel', torus(r, 0.02 * s, 6, n), M4.t(0, 0, nz.z - length * 0.3));
      } else if (id === 7 || id === 8) { // Schubkäfig · Doppelkranz
        const cage = id === 7, t = cage ? tip - s * 0.237 : tip; crossbar(t, 0.063 * s, false);
        if (!cage) { crossbar(t + length * 0.523, 0.048 * s, false); crossbar(t + 0.267 * length, 0.029 * s, true); } if (hi || !cage) crossbar(t - (ul ? 0.0654 : 0.051) * s, 0.032 * s, true);
        const span = nz.z - t + 0.157;
        for (let i = 0; i < (cage ? 8 : 4); i++) {
          const q = i % 2 ? 1 : -1, side = cage ? Math.floor(i / 2) * 0.583 - 0.873 : i < 2 ? -0.831 : 0.831, root = nz.slot ? M4.trs(w * side, r * q, t, 0, 0, q > 0 ? 0 : Math.PI) : onBody((i + 0.5) * Math.PI / (cage ? 4 : 2), r, t);
          shell('dark', rbox((cage ? 0.073 : 0.198) * s, 0.072 * s, span), sub(root, 0, 0, span / 2)); const depth = Math.max(0.124, r - nz.r1 + 0.09);
          pb.add('steel', rbox(0.106 * s, depth, 0.135, 0.01), sub(root, 0, 0.037 - depth * 0.5, span - 0.063)); if (!hi) continue;
          if (ul) { K.ram(V(0, 0.062 * s, span * 0.9), V(0, 0.062 * s, span * 0.16), 0.022 * s + 0.004, root); if (rich) K.bolts(root, [[-0.03 * s, span - 0.03], [0.03 * s, span - 0.03], [-0.03 * s, 0.05], [0.03 * s, 0.05]], 0.038 * s, 0.01); }
          else { pb.add('copper', cyl(0.031 * s, 0.028 * s, span * 0.746, 7).rotateX(HALF), sub(root, 0, 0.057 * s, span * 0.487)); pb.add('chrome', cyl(0.04 * s, 0.043 * s, 0.073 * s, 6), sub(root, 0, 0.059 * s, span * 0.819)); }
        }
      } else if (id === 9) { // Schubgabel
        for (const sd of [-1, 1]) {
          const base = M4.trs(0, sd * r, nz.z, 0, 0, sd > 0 ? 0 : Math.PI), shoe = Math.max(0.118, r - nz.r0 + 0.082); shell('steel', rbox(w * 1.31, shoe, 0.18, 0.012), sub(base, 0, -shoe / 2 + 0.032, 0.04)); if (ul) K.bolts(base, [-0.55, -0.2, 0.2, 0.55].map((x): P2 => [x * w, 0.04]), 0.034, 0.015);
          for (const side of [-1, 1]) {
            const fin = foil([[0, 0.119], [0.58 * w, 0.119], [0.833 * w, -length * 1.19], [0.592 * w, -length * 0.969]], 0.074 * s, hi ? 0.009 : 0).rotateX(HALF); pb.add('hull', fin, side === 1 ? base : base.clone().multiply(M4.mirrorX()), LIV);
            pb.add('glow', rbox(0.145 * w, 0.085 * s * (ul ? 0.6 : 1), 0.067), sub(base, side * 0.714 * w, 0, -length * 0.971)); if (ul) K.ram(V(side * 0.2 * w, 0.03 * s, 0.02), V(side * 0.52 * w, 0.028 * s, -length * 0.6), 0.017 * s + 0.004, base);
          }
        }
      } else if (id === 10) { // Kühlrohre: bent return ducts, in two straight banks on flat nozzles
        for (let i = 0; i < 6; i++) {
          const dir = i % 2 ? 1 : -1, base = nz.slot ? M4.trs((Math.floor(i / 2) - 1) * 0.775 * w, dir * r, nz.z, 0, 0, dir > 0 ? 0 : Math.PI) : onBody(i * Math.PI / 3, r, nz.z), span = length * (i % 3 === 0 ? 1.17 : 0.91);
          shell('steel', tube([V(0, nz.r1 - r - 0.061, 0.233), V(0, 0, 0.078), V(0, 0, -span * 0.4), V(0, 0, -span)], 0.073 * s, hi ? 12 : 3, hi ? (rich ? 12 : 8) : 4), base);
          pb.add('glow', cyl(0.062 * s, 0.062 * s, ul ? 0.012 : 0.035, hi ? 12 : 5).rotateX(HALF), sub(base, 0, 0, -span + (ul ? 0.012 : 0))); if (!hi) continue;
          pb.add('copper', cyl(0.102 * s, 0.107 * s, 0.143 * s, rich ? 18 : 10).rotateX(HALF), sub(base, 0, 0, -span + 0.12 * s)); if (!rich) continue;
          pb.add('steel', lathe(prof([[0.075 * s, -0.012], [0.098 * s, -0.014, 1], [0.098 * s, 0.014, 1], [0.075 * s, 0.012]]), 14, 0), sub(base, 0, 0, -span * 0.32)); for (const q of [0.45, 0.55, 0.65]) pb.add('dark', torus(0.077 * s, 0.009 * s, 5, 14), sub(base, 0, 0, -span * q));
        }
        if (ul && !nz.slot) pb.add('dark', torus(r - 0.06 * s, 0.016 * s, 6, n), M4.t(0, 0, nz.z - length * 0.36));
      } else { // Helix
        crossbar(tip, 0.049 * s, false);
        for (const sd of [-1, 1]) {
          const path = Array.from({ length: 13 }, (_, i) => { const t = i / 12, rad = i === 0 ? nz.r1 : r; return nz.slot ? V(sd * w * (1 - 2 * t), sd * rad, nz.z + 0.174 * (1 - t) - t * length) : P((sd < 0 ? Math.PI : 0) + t * 3.53, rad, nz.z + 0.174 * (1 - t) - t * length); });
          shell('dark', tube(path, 0.059 * s, hi ? 28 : 10, hi ? (ul ? 9 : 6) : 3)); if (hi) pb.add('glow', tube(path.map(a => V(a.x * 1.05, a.y * 1.05, a.z)), 0.025 * s * (ul ? 0.6 : 1), 27, 4));
          if (ul && !nz.slot) for (const i of [2, 5, 8, 11]) { const a = (sd < 0 ? Math.PI : 0) + i / 12 * 3.53; pb.add('steel', rbox(0.05 * s, 0.15 * s, 0.17 * s, 0.01), onBody(a, r, path[i].z)); if (rich) K.bolts(onBody(a, r, path[i].z), [[0, -0.05 * s], [0, 0.05 * s]], 0.076 * s, 0.01); }
        }
      }
    }
  });
}
