// ===== Steel, horn and hull on Ando Prime where there was timber (step 2LZE, 2026-12-31) =====
// Log houses have no place in this world (client, issue #48). What held the mine, the galleries, the winding tower and the pass was squared timber. Now the
// mine stands on hydraulic props, the ribs of the galleries are steel arches bolted from segments, and the refuge at the pass is a pressure hull on skids with
// horn plates against the wind. All shapes our own. Looks only: nothing here is known to the physics, everything keeps the places the timber had.
import type * as THREE from 'three/webgpu';
import { dice } from '../buildings';
import { stuff, type Mat } from '../buildings/kit';
import { ALARM, DARK, IRON, RUBBER, STEEL, WARM, Works } from '../buildings/parts';
import { done, masonry, type Piece } from '../buildings/pieces';
import { h2, PI, v3 } from './shared';

type V = THREE.Vector3;
export const ALLOY = stuff(0x4f5862, 0.5, 1), ALLOY2 = stuff(0x7b858e, 0.44, 1), CHROME = stuff(0xb9c0c6, 0.22, 1), HORN = stuff(0xcfc5b0, 0.5, 2), HORN2 = stuff(0x9d927b, 0.62, 2);
export const HULL = [stuff(0xc4bfb0, 0.5, 0), stuff(0xa5a49b, 0.54, 0), stuff(0x94482d, 0.56, 0)];
const COPPER = stuff(0x9a6b46, 0.4, 1), SNOW = stuff(0xe9eef4, 0.84, 2);

/** A hydraulic prop from foot to head: shoe, cylinder with collars, bright piston, hose, and a light that tells its pressure. */
export function prop(k: Works, foot: V, head: V, r: number, lit = true, paint: Mat = ALLOY) {
  const d = head.clone().sub(foot), l = d.length(), c = l * 0.58, n = k.fine ? 18 : 9; k.aim(foot, d.clone().negate()); // (`turn` grows along -z)
  k.use(paint); k.turn([[0.18, 0.02], [0.18, r * 1.08], [c - 0.36, r * 1.08], [c - 0.36, 0.02]], n, 0.02); k.use(ALLOY); k.turn([[0, 0.02], [0, r * 1.75], [0.14, r * 1.75], [0.24, r * 1.16], [0.24, 0.02]], n, 0.02); k.turn([[c - 0.4, 0.02], [c - 0.4, r * 1.34], [c - 0.06, r * 1.34], [c, r * 0.9], [c, 0.02]], n, 0.02);
  k.use(CHROME); k.turn([[c - 0.05, 0.02], [c - 0.05, r * 0.7], [l - 0.3, r * 0.7], [l - 0.3, 0.02]], n, 0.01);
  k.use(ALLOY2); k.turn([[l - 0.34, 0.02], [l - 0.34, r], [l - 0.12, r * 1.5], [l, r * 1.5], [l, 0.02]], n, 0.02);
  for (const t of [0.28, 0.6]) k.turn([[c * t - 0.09, r * 1.04], [c * t - 0.09, r * 1.25], [c * t + 0.09, r * 1.25], [c * t + 0.09, r * 1.04]], n, 0.02);
  if (k.fine) { k.use(RUBBER); k.tube([v3(r * 1.25, 0, -0.4), v3(r * 1.6, 0.06, -c * 0.45), v3(r * 1.3, 0, 0.2 - c)], 0.05, 6); if (lit) { k.use(WARM); k.at(0, -r * 1.36, 0.18 - c); k.box(0.16, 0.07, 0.13, 0.02, 1); k.pop(); } }
  k.pop();
}

/** A rib over the road from rolled steel: web and two flanges in straight segments, a bolted joint at every third. `pts` run along the vault, the road along +z. */
export function archRib(k: Works, pts: V[], h: number, w: number) {
  const along = v3(0, 0, 1);
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], d = b.clone().sub(a), l = d.length() + 0.09; k.aim(a.clone().add(b).multiplyScalar(0.5), d, along);
    k.use(ALLOY); k.box(h, 0.14, l, 0.02, 1); k.use(ALLOY2); for (const s of [-1, 1]) { k.at(s * h / 2, 0, 0); k.box(0.11, w, l, 0.02, 1); k.pop(); }
    if (i % 3 === 1) { k.use(ALLOY2); k.at(0, 0, l / 2); k.box(h * 1.16, w * 1.12, 0.2, 0.03, 1); if (k.fine) for (const x of [-0.36, 0.36]) for (const y of [-0.34, 0.34]) for (const s of [-1, 1]) k.bolt(v3(x * h, y * w, s * 0.1), v3(0, 0, s), 0.055); k.pop(); }
    k.pop();
  }
}

/** The refuge at the pass: a pressure hull lies across the wind on four skids over a plinth of slate. Horn plates on the nose, round fins at the tail, a lock with
 *  a lit ring, a mast that listens and warns. */
export function passHold(ground: number, seed: number, q: number, stone: Mat[]): Piece {
  const k = new Works(q, dice(seed)), D = k.dice, g = ground, n = k.fine ? 56 : 24, Y = g + 4.35, R = 3.45;
  k.at(0, 0, 0, 0, 0, 0); masonry(k, 0, g - 1.2, 0, 12.8, 2.5, 8.2, stone, 0.75, 0.12); k.pop();
  k.at(0, Y, 0, 0, PI / 2, 0, 1, 0.86, 1); // the axis of the hull (+z here) runs along +x
  k.use(ALLOY); k.turn([[-6.1, 0.02], [-6.1, 1.5], [-5.6, 2.45], [-4.7, 3.05], [-3.7, R - 0.1], [3.7, R - 0.1], [4.7, 3.05], [5.6, 2.45], [6.1, 1.5], [6.1, 0.02]], n, 0.16);
  for (const z of [-2.47, 0, 2.47]) for (let i = 0; i < 14; i++) {
    k.at(0, 0, z, 0, 0, ((i + 0.5) / 14) * 2 * PI); k.at(R, 0, 0); const pane = (i === 6 && z !== 0) || (i === 0 && z === 0);
    if (pane) { k.use(ALLOY2); k.box(0.24, 1.36, 2.2, 0.05, 1); k.use(WARM); k.at(0.1, 0, 0); k.box(0.1, 0.56, 1.72, 0.02, 1); k.pop(); k.use(DARK); for (const e of [-0.43, 0.43]) { k.at(0.13, 0, e); k.box(0.1, 0.6, 0.07, 0.01, 1); k.pop(); } }
    else { k.use(HULL[D() < 0.62 ? 0 : D() < 0.72 ? 1 : 2]); k.box(0.13, 1.4, 2.2, 0.04, 1); }
    k.pop(); k.pop();
  }
  k.use(ALLOY2); for (const a of [-3.7, -1.235, 1.235, 3.7]) k.turn([[a - 0.13, R - 0.08], [a - 0.13, R + 0.2], [a + 0.13, R + 0.2], [a + 0.13, R - 0.08]], n, 0.04);
  for (let i = 0; i < 10; i++) { k.at(0, 0, -4.86, 0, 0, (i / 10) * 2 * PI + 0.2); k.at(2.66 + 0.05 * (i % 2), 0, 0, 0, 0.6, 0); k.use(i % 3 ? HORN : HORN2); k.box(0.17, 1.72 - 0.1 * (i % 2), 2.35, 0.07, 1); k.pop(); k.pop(); }
  k.pop();
  // the lock: a short drum with a round door, light in the ring round it, a landing and steps
  k.at(1.5, g + 3.1, 3, 0, PI, 0); k.use(ALLOY2); k.turn([[-1.2, 0.02], [-1.2, 1.75], [1.4, 1.75], [1.4, 1.42], [1.24, 1.34], [1.24, 0.02]], 40, 0.06); k.use(HULL[2]); k.turn([[1.25, 0.02], [1.25, 1.2], [1.36, 1.12], [1.36, 0.02]], 36, 0.03); k.use(WARM); k.torus(1.3, 0.05, 1.32, 40, 6);
  k.use(STEEL); for (const a of [0.4, 0.4 + PI / 2]) { k.at(0, 0, -1.44, 0, 0, a); k.box(1.1, 0.13, 0.1, 0.03, 1); k.pop(); } k.use(WARM); k.at(0, 0.62, -1.38); k.box(0.5, 0.24, 0.06, 0.03, 1); k.pop(); k.pop();
  k.use(DARK); k.block(1.5, g + 1.2, 5.3, 3.4, 0.14, 2.2, 0.03); k.stairs(1.5, g - 0.12, 8.3, PI, 1.7, 7); for (const s of [-1, 1]) k.rail([v3(1.5 + s * 1.62, g + 1.34, 4.4), v3(1.5 + s * 1.62, g + 1.34, 6.3)]);
  for (const x of [-3.9, 3.9]) for (const s of [-1, 1]) { k.use(ALLOY); k.beam(v3(x * 0.88, Y - 1.8, s * 1.9), v3(x, g + 1.4, s * 3.2), 0.36, 0.5); k.use(ALLOY2); k.block(x, g + 1.28, s * 3.2, 1.6, 0.24, 1, 0.05); }
  // heat: fins at the tail, tanks at the nose, pipes between
  k.at(0, Y, 0, 0, PI / 2, 0, 1, 0.86, 1); k.use(COPPER); k.turn([[-8.15, 0.02], [-8.15, 0.42], [-5.9, 0.42], [-5.9, 0.02]], 20, 0.05); k.use(ALLOY2); for (let i = 0; i < 6; i++) { const a = -6.4 - i * 0.3, r = 1.95 - 0.13 * i; k.turn([[a - 0.035, 0.4], [a - 0.035, r], [a + 0.035, r], [a + 0.035, 0.4]], n, 0.015); } k.pop(); // (round fins: a stack of square ones looked like a crate) for (const s of [-1, 1]) k.line([v3(5.6, Y + 1, s * 0.9), v3(8.4, Y + 1, s * 0.9), v3(8.4, Y - 2.6, s * 0.9), v3(5.4, Y - 2.6, s * 0.9)], 0.1, COPPER, 0.35, 4);
  for (const [x, z, m] of [[-7.7, 2.5, 2], [-7.9, 0.7, 0]] as const) k.vessel(x, g + 0.2, z, 0.78, 3.1, HULL[m], ALLOY2, 2); k.line([v3(-7.7, g + 3.2, 2.5), v3(-7.7, g + 4.1, 2.5), v3(-4.9, g + 4.1, 2.3)], 0.09, COPPER, 0.35, 4);
  // the mast: arms, a drum that turns its ear into the storm, a dish of horn, the warning light
  k.use(ALLOY2); k.bar(v3(4.4, Y + 2.3, -0.7), v3(4.4, Y + 9.7, -0.7), 0.13, 10); for (const [h, w] of [[5.3, 1.7], [7.2, 1.1]] as const) k.bar(v3(4.4 - w, Y + h, -0.7), v3(4.4 + w, Y + h, -0.7), 0.06, 6);
  k.use(HULL[0]); k.up(4.4, Y + 8.1, -0.7); k.turn([[0, 0.2], [0.1, 0.62], [0.95, 0.62], [1.05, 0.2]], 26, 0.05); k.pop(); k.use(DARK); k.up(4.4, Y + 8.45, -0.7); k.turn([[0, 0.6], [0, 0.66], [0.22, 0.66], [0.22, 0.6]], 26, 0.01); k.pop(); k.use(HORN); k.at(2.7, Y + 5.3, -0.7, 0.5, PI + 0.6, 0); k.turn([[0, 0.05], [0.1, 0.55], [0.36, 1.15], [0.44, 1.15], [0.18, 0.55], [0.08, 0.05]], 30, 0.02); k.pop();
  k.use(ALARM); k.block(4.4, Y + 9.7, -0.7, 0.26, 0.42, 0.26, 0.07); k.use(RUBBER); k.cable(v3(4.4, Y + 7.1, -0.7), v3(-4.6, Y + 2.8, -0.4), 0.3, 0.035); k.cable(v3(4.4, Y + 7.1, -0.7), v3(9.6, g + 0.2, -3.6), 0.2, 0.035);
  // what the winter leaves: a lid on the back of the hull, a drift in its lee
  k.use(SNOW); k.at(0.4, Y + 2.7, -0.4, 0, PI / 2, 0, 1, 0.3, 1); k.turn([[-4.4, 0.02], [-4.2, 1.5], [-3.2, 2.1], [3.4, 2.2], [4.3, 1.6], [4.6, 0.02]], 30, 0.3); k.pop(); for (let i = 0; i < 6; i++) k.block(-5 + i * 2.1, g - 0.3, -5.2 - 0.5 * h2(i, 3), 2.7, 1.5 + h2(i, 4), 2.6, 0.7);
  k.lamp(3.6, g + 4.5, 3.6, 0.36, WARM, DARK, 0); for (let i = 0; i < 4; i++) k.crate(6.4 + (i % 2) * 0.2, g + 0.4 + (i >> 1) * 0.66, 4.6 - (i % 2) * 1.2, 1.1, 0.62, 0.95, HULL[(i * 2 + 1) % 3], 0.12 * i); k.use(IRON); k.block(6.4, g - 0.2, 4, 2.6, 0.5, 3, 0.05);
  return done(k);
}
