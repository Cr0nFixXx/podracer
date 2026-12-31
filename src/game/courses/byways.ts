// ===== The new side roads of the gas world (step 2MV, 2026-12-31) =====
// Both courses got a fork of three ways. A second or third high road that looks like the first is no reason to take it, so each of the three new ones
// has something no other road has. All shapes are our own, modelled in Blender (tools/blender/malastare.py).
// Methan-Derby, the high road over the cavern: the gas cutters let bladders carry it. A winch grips under the edge every 34 m, a bladder of 28 m sways above it.
// Malastare-100-Sprint, the outer high road: distilling columns come up from the ground and stand with their bells above the lane.
// Malastare-100-Sprint, the inner high road: a leaking pipe of brine follows its edge, pillars have grown under the drips, crusts lie on the edges and hang down in folds.
// Looks only, the physics knows none of it. Everything here keeps outside of the lane.
import * as THREE from 'three/webgpu';
import { kitPart } from '../kits';
import type { Path, Sample, TrackData } from '../trackBuilder';
import { beside, CourseSet, h2, v3, type Input, type Place } from './shared';

export type BywayPart = 'tragblase' | 'blasenwinde' | 'destillierkolonne' | 'sinterkragen' | 'laugenmast';
export interface Byway { part: BywayPart; path: number; i: number; side: 1 | -1; k: number; /** frame of the part: +x to the lane, y up */ m: THREE.Matrix4; /** middle and reach on the ground plan */ x: number; z: number; r: number }

/** where the ropes of a bladder meet, in the frame of its winch, and the middle of the bladder over that ring */
const RING = [-4.2, 3.4] as const, BLADDER = [-7.6, 17.2] as const;

/** Frame on the edge of a road, `out` metres beside the lane: +x points to the lane, y up from the road, z along the edge. It leans and climbs with the road, unless `upright`. */
export function edgeFrame(P: Sample[], i: number, side: number, out: number, k: number, upright = false): THREE.Matrix4 {
  const s = P[i], a = P[Math.max(0, i - 3)], b = P[Math.min(P.length - 1, i + 3)], along = v3(b.x - a.x, upright ? 0 : b.y + b.ramp - a.y - a.ramp, b.z - a.z).normalize();
  const x = v3(-side * s.rx, upright ? 0 : side * s.bank, -side * s.rz).normalize(), y = along.clone().cross(x).normalize(); if (y.y < 0) y.negate(); const z = x.clone().cross(y), p = beside(s, side * (s.hw + out));
  return new THREE.Matrix4().makeBasis(x.multiplyScalar(k), y.multiplyScalar(k), z.multiplyScalar(k)).setPosition(p.x, s.y + s.ramp - side * (s.hw + out) * s.bank, p.z);
}

/** On the inside of a bend the edge of the lane bulges out behind a straight part. By how much `reach` metres before and behind its middle: so far it has to move outwards. */
function bulge(P: Sample[], i: number, side: number, reach: number): number {
  const m = edgeFrame(P, i, side, 0, 1, true).invert(), n = Math.ceil(reach / 2); let d = 0; for (const j of [i - n, i - (n >> 1), i + (n >> 1), i + n]) { const s = P[Math.max(0, Math.min(P.length - 1, j))], p = beside(s, side * s.hw); d = Math.max(d, -v3(p.x, 0, p.z).applyMatrix4(m).x); } return d;
}

const known = new WeakMap<TrackData, Byway[]>();
/** What stands along the new side roads. A matter of the track alone, so the tests can ask for it. */
export function byways(td: TrackData): Byway[] {
  const old = known.get(td); if (old) return old;
  const out: Byway[] = [], id = td.def?.id, decks = td.paths.filter(p => p.alt === 'deck');
  /** no other road (and no other bend of this one) within `r` of a point, unless it lies `drop` metres lower. Without `drop` it may not be there at all */
  const free = (own: Path, i: number, x: number, z: number, y: number, r: number, drop?: number) => td.paths.every(p => p.samples.every((s, j) => {
    if (p === own && Math.abs(j - i) < 44) return true; const reach = r + s.hw; if (Math.abs(s.x - x) > reach || Math.abs(s.z - z) > reach || Math.hypot(s.x - x, s.z - z) > reach) return true;
    return drop !== undefined && s.y + s.ramp + (s.roof > 0 ? s.roof + 6 : 0) < y - drop;
  }));
  const good = (s: Sample) => s.bridge && !s.openL && !s.openR && !s.gap && !(s.roof > 0);
  const add = (part: BywayPart, p: Path, i: number, side: 1 | -1, k: number, m: THREE.Matrix4, r: number, mid: readonly [number, number] = [0, 0]) => { const c = v3(mid[0], mid[1], 0).applyMatrix4(m); out.push({ part, path: p.id, i, side, k, m, x: c.x, z: c.z, r }); };

  if (id === 'methane' && decks[1]) { const D = decks[1], P = D.samples;
    for (let i = 44, n = 0; i < P.length - 44; i += 17, n++) {
      const s = P[i], side = n % 2 ? 1 : -1, k = 0.92 + 0.26 * h2(n, 401); if (!good(s)) continue; const m = edgeFrame(P, i, side, 0.35, 1), ring = v3(RING[0], RING[1], 0).applyMatrix4(m), up = edgeFrame(P, i, side, 0.35, k, true).setPosition(ring), c = v3(BLADDER[0], BLADDER[1], 0).applyMatrix4(up);
      if (!free(D, i, c.x, c.z, c.y - 7 * k, 14 * k, 9)) continue; add('blasenwinde', D, i, side, 1, m, 6, [-3, 0]); add('tragblase', D, i, side, k, up, 14 * k, BLADDER);
    }
  }
  if (id === 'malastare') {
    if (decks[1]) { const D = decks[1], P = D.samples; for (const side of [1, -1] as const) for (let i = 40, n = 0; i < P.length - 40; i += 13, n++) {
      const s = P[i], lot = h2(Math.floor(i / 70), side + 411); if (!good(s) || h2(n, side + 412) > 0.38 + 0.5 * lot) continue; const k = (Math.abs(s.curv) > 1 / 130 ? 0.7 : 0.88) + 0.26 * h2(n, side + 413), m = edgeFrame(P, i, side, 0.1 + bulge(P, i, side, 13.5 * k), k);
      if (free(D, i, m.elements[12], m.elements[14], m.elements[13], 13.5 * k, 13)) add('sinterkragen', D, i, side, k, m, 13.5 * k);
    }
      // (the pipe runs along one side for some three hundred metres, then crosses over to the other. One mast every 22 m, the length of its part)
      for (let i = 46; i < P.length - 46; i += 11) { const s = P[i], side = h2(Math.floor(i / 154), 441) > 0.5 ? 1 : -1; if (!good(s) || i % 154 < 11 || Math.abs(s.curv) > 1 / 70) continue; const m = edgeFrame(P, i, side, 0.25 + bulge(P, i, side, 11), 1); if (free(D, i, m.elements[12], m.elements[14], m.elements[13], 11, 6)) add('laugenmast', D, i, side, 1, m, 11); }
    }
    if (decks[2]) { const D = decks[2], P = D.samples; for (let i = 50, n = 0; i < P.length - 46; i += 33, n++) for (const side of (n % 2 ? [1, -1] : [-1, 1]) as (1 | -1)[]) {
      const s = P[i]; if (!good(s)) break; const k = 0.9 + 0.24 * h2(n, 421), m = edgeFrame(P, i, side, 1.4 + 4.8 * k, k, true), c = v3(-3, 0, 0).applyMatrix4(m); if (!free(D, i, c.x, c.z, 0, 9 * k)) continue; add('destillierkolonne', D, i, side, k, m, 9 * k, [-3, 0]); break;
    } }
  }
  known.set(td, out); return out;
}
/** ground other scenery has to leave alone */
export const bywayPlaces = (td: TrackData): Place[] => byways(td).filter(b => b.part === 'tragblase' || b.part === 'destillierkolonne').map(b => ({ x: b.x, z: b.z, r: b.r + 2 }) as Place);

const FAR: Record<BywayPart, number> = { tragblase: 2600, blasenwinde: 620, destillierkolonne: 2600, sinterkragen: 1000, laugenmast: 1300 };
/** nearer than this a group of bladders is drawn one by one, with nets and ropes, and sways. Beyond it stands still, in one draw call */
const NEAR = 430;
export class Nebenwege extends CourseSet {
  private readonly things: { m: THREE.Object3D; x: number; z: number; far: number; near?: number }[] = []; private readonly swaying: { m: THREE.Object3D; beat: number }[] = [];
  constructor(o: Input) {
    super(o, 'Nebenwege'); const cells = new Map<string, Byway[]>(), at = v3(), turn = new THREE.Quaternion(), size = v3();
    for (const b of byways(o.td)) { const key = `${b.part},${Math.round(b.x / 300)},${Math.round(b.z / 300)}`, c = cells.get(key); if (c) c.push(b); else cells.set(key, [b]); }
    for (const c of cells.values()) { // (many of them: drawn in groups of three hundred metres)
      const part = c[0].part, air = part === 'tragblase', K = kitPart(air ? 'tragblase_fern' : part), x = c.reduce((n, b) => n + b.x, 0) / c.length, z = c.reduce((n, b) => n + b.z, 0) / c.length; if (!K) return;
      const m = this.keep(new THREE.InstancedMesh(K.geometry, o.skins.solid, c.length)); c.forEach((b, i) => m.setMatrixAt(i, b.m)); m.computeBoundingSphere(); m.name = part; m.castShadow = m.receiveShadow = true; this.group.add(m);
      this.things.push({ m, x, z, far: (FAR[part] + 150) ** 2, near: air ? NEAR ** 2 : undefined }); if (!air) continue; const G = kitPart(part); if (!G) return;
      for (const b of c) {
        const one = new THREE.Mesh(G.geometry, o.skins.solid); one.name = part; one.castShadow = one.receiveShadow = true; b.m.decompose(at, turn, size); one.position.copy(at); one.scale.copy(size); one.rotation.order = 'YXZ'; one.rotation.y = Math.atan2(-b.m.elements[2], b.m.elements[0]);
        this.group.add(one); this.things.push({ m: one, x, z, far: NEAR ** 2 }); this.swaying.push({ m: one, beat: h2(b.i, 431) * 6.28 });
      }
    }
    this.update(0);
  }
  /** the bladders swing about the ring their ropes meet in, slowly and each in its own time */
  update(t: number, eye?: THREE.Vector3, pods?: { pos: THREE.Vector3; dead: number }[]) {
    super.update(t, eye, pods); if (eye) for (const q of this.things) { const d = (eye.x - q.x) ** 2 + (eye.z - q.z) ** 2; q.m.visible = d < q.far && (q.near === undefined || d >= q.near); }
    for (const s of this.swaying) if (s.m.visible) { s.m.rotation.x = 0.05 * Math.sin(t * 0.42 + s.beat) + 0.018 * Math.sin(t * 1.13 + s.beat * 2); s.m.rotation.z = 0.035 + 0.045 * Math.sin(t * 0.36 + s.beat * 1.7) + 0.014 * Math.sin(t * 0.97 + s.beat); }
  }
}
