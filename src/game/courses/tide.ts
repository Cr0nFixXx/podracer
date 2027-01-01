// ===== Aquilaris (plan step 2P): a city that breathes with the tide =====
// Nothing out here stands on land. Quarters of shells and drums are moored beside the course, never two alike: a tall one to steer by in the
// middle, houses, a market, cranes and boats round it, buoys on the way to the road. Everything afloat rises and leans with the sea, wheels and
// sail rotors turn. Below the sea tubes lie the domes of the town that was here before. All parts are our own (tools/blender/gezeiten.py).
import * as THREE from 'three/webgpu';
import { kitPart } from '../kits';
import type { Sample, TrackData } from '../trackBuilder';
import { dice } from '../buildings';
import { Works } from '../buildings/parts';
import { done } from '../buildings/pieces';
import { TUNNEL_SHOULDER } from '../trackBuilder';
import { beside, CourseSet, deckDist, h2, v3, type Input } from './shared';
import { calyx, deckFor, footbridge, reefHood, shaft, shaftFor, tideline } from './tidePiers';

export interface Berth { part: string; x: number; z: number; y: number; yaw: number; k: number; r: number; /** rides on the water */ afloat: boolean; seed: number; /** stands on a pillar beside the road: radius of its deck, height of the ground below, the number of its quarter */ up?: { R: number; foot: number; quarter: number } }
const NONE = -1e9;
/** what stands in the middle of a quarter, and what lies round it: part, how many, size */
const HEART: [string, number][] = [['turmschnecke', 1.5], ['segelturm', 1.45], ['werfthalle', 1.35], ['schalenhaus_a', 1.5], ['gezeitenrad', 1.4], ['regenschale', 1.5]];
const ROUND: [string, number, number][] = [['schalenhaus_a', 1, 1.2], ['schalenhaus_b', 2, 1.2], ['fischmarkt', 1, 1.1], ['hafenkran', 1, 1.25], ['netzmast', 1, 1.25], ['trockenwerk', 1, 1.1], ['windorgel', 1, 1.2], ['netzlift', 1, 1.15], ['kutter_a', 1, 1.25], ['kutter_b', 1, 1.25], ['rangpfahl', 1, 1.2], ['boje', 3, 1.4]];
/** what is on its own between the quarters */
const LONE: [string, number][] = [['kutter_a', 1.3], ['boje', 1.7], ['netzmast', 1.35], ['wellenbrecher_a', 1.3], ['kutter_b', 1.35], ['tauchkugel', 1.3], ['windorgel', 1.3], ['wellenbrecher_b', 1.3], ['segelturm', 1.2]];
/** parts whose wheel or rotor turns: name of the moving part, turns per second, about which axis, height of that axis */
const TURNS: Record<string, [string, number, 'x' | 'y', number]> = { segelturm: ['segellauf', 0.045, 'y', 0], gezeitenrad: ['gezeitenlauf', 0.03, 'x', 8.5] };
const COMPASS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]] as const;

/** where the land under a deck is looked at: its rim all round, and halfway in. (Nine points missed a rib of rock between two of them.) */
const RIM = [[0, 0], ...Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * 2 * Math.PI, k = i % 3 ? 1.04 : 0.55; return [k * Math.cos(a), k * Math.sin(a)]; }), ...Array.from({ length: 8 }, (_, i) => [Math.cos((i / 8) * 2 * Math.PI), Math.sin((i / 8) * 2 * Math.PI)])] as [number, number][];
/** what stands on the pillars beside the road: part, size */
const HIGH: [string, number][] = [['schalenhaus_a', 1.05], ['schalenhaus_b', 1.05], ['windorgel', 1.25], ['turmschnecke', 0.72], ['regenschale', 1], ['schalenhaus_b', 0.9], ['netzlift', 1.05], ['fischmarkt', 0.95], ['schalenhaus_a', 0.88], ['segelturm', 0.62], ['hafenkran', 0.8]];

/** Quarters level with the road, every 80 to 125 m, mostly on both sides, wherever the land and other roads leave room. The first house stands at the
 *  edge, up to three more behind and beside it, a few metres higher or lower. Where the road runs over land the calyx grows out of the rock. */
function highQuarters(td: TrackData, heightAt: Input['heightAt'], edgeDist: Input['edgeDist'], sizeOf: (part: string) => number, out: Berth[]) {
  const sea = td.seaY!, S = td.main.samples, N = S.length, W = (i: number): Sample => S[td.main.closed ? ((i % N) + N) % N : Math.max(0, Math.min(N - 1, i))];
  const free = (x: number, z: number, r: number) => out.every(o => (o.x - x) ** 2 + (o.z - z) ** 2 > (o.r + r + 1.5) ** 2);
  const stand = (part: string, k: number, x: number, z: number, y: number, yaw: number, seed: number, quarter: number): Berth | null => {
    const r = sizeOf(part) * k; if (!r) return null; const R = deckFor(r * 0.92); if (edgeDist(x, z) < R + 6.5 || !free(x, z, R + 1)) return null;
    const g = RIM.map(([a, b]) => heightAt(x + a * R, z + b * R)), land = Math.max(...g) + 0.9; if (land > y + 6) return null; y = Math.max(y, land); if (y - sea < 5) return null;
    const b: Berth = { part, x, z, y, yaw, k, r: R + 1, afloat: false, seed, up: { R, foot: Math.max(sea - 6, Math.min(...g)) - 1.5, quarter } }; out.push(b); return b;
  };
  let n = 0, q = 0; for (let i = 24; i < N - 24; i += 40 + Math.round(22 * h2(q, 83)), q++) {
    const s = W(i); if (s.roof > 0 || s.gap) continue; const first = h2(q, 85) > 0.5 ? 1 : -1, base = s.y + s.ramp; let had = false;
    for (const side of [first, -first]) {
      if ((side > 0 ? s.hR : s.hL) > 6 || (had && h2(q, 103) > 0.68)) continue; const yaw = Math.atan2(-side * s.rx, -side * s.rz); let home: Berth | null = null; n++;
      for (let off = 4; off < 40 && !home; off += 3) for (let t = 0; t < 4 && !home; t++) { const [part, k0] = HIGH[(n * 3 + t) % HIGH.length], k = k0 * 1.22, p = beside(s, side * (s.hw + off + sizeOf(part) * k)); home = stand(part, k, p.x, p.z, base - 1.4 + 3.6 * (h2(n, 87) - 0.4), yaw + (h2(n, 89) - 0.5) * 0.5, n * 13 + 5, n); }
      if (!home) continue; had = true; const more = 1 + Math.floor(3 * h2(n, 91));
      for (let c = 0; c < more; c++) for (let t = 0; t < 16; t++) { const [part, k] = HIGH[(n * 3 + 4 + c * 2 + t) % HIGH.length], a = 2 * Math.PI * h2(n * 7 + c, t + 93), R = deckFor(sizeOf(part) * k * 0.92), d = home.up!.R + R + 5 + 11 * h2(n + c * 5, t + 97); if (stand(part, k, home.x + d * Math.cos(a), home.z + d * Math.sin(a), home.y + 8 * (h2(n * 3 + c, 99) - 0.42), yaw + (h2(n + c, t + 101) - 0.5) * 1.2, n * 13 + 6 + c, n)) break; }
    }
  }
}

export const onTide = (td: TrackData) => td.def.theme === 'aquilaris';

/** Where everything is moored. `heightAt` = the bed of the sea, `landRoad` = metres to the nearest edge of a road on the land (bridges are asked for here). The same every time. */
export function berthsOf(td: TrackData, heightAt: Input['heightAt'], landRoad: Input['edgeDist'], sizeOf = (part: string) => { const K = kitPart(part); return K ? Math.max(K.size.x, K.size.z) : 0; }): Berth[] {
  const sea = td.seaY ?? NONE, S = td.main.samples, N = S.length, W = (i: number): Sample => S[td.main.closed ? ((Math.round(i) % N) + N) % N : Math.max(0, Math.min(N - 1, Math.round(i)))], out: Berth[] = []; if (sea === NONE) return out;
  const bridge = deckDist(td), edgeDist = (x: number, z: number, top?: number) => Math.min(landRoad(x, z), bridge(x, z, top)), tall = (part: string) => kitPart(part)?.size.y ?? 0;
  const deep = (x: number, z: number, r: number, by = 1.2) => COMPASS.every(([a, b]) => heightAt(x + a * r, z + b * r) < sea - by), free = (x: number, z: number, r: number) => out.every(o => (o.x - x) ** 2 + (o.z - z) ** 2 > (o.r + r + 2) ** 2);
  // (a boat may lie under a bridge, a mast must not come up through it)
  const moor = (part: string, x: number, z: number, yaw: number, k: number, seed: number, clear = 6): boolean => { const r = sizeOf(part) * k; if (!r || edgeDist(x, z, sea + tall(part) * k) < r + clear || !free(x, z, r) || !deep(x, z, r * 0.8)) return false; out.push({ part, x, z, y: sea, yaw, k, r, afloat: true, seed }); return true; };
  highQuarters(td, heightAt, edgeDist, sizeOf, out); // (first: they need the places beside the road)
  // the quarters: every 240 to 330 m one, on the side where there is water, as near to the road as it fits
  let n = 0; for (let i = 14; i < N - (td.main.closed ? 60 : 14); i += 118 + Math.round(46 * h2(n, 3)), n++) {
    const s = W(i); if (s.roof > 0) continue; const first = h2(n, 7) > 0.5 ? 1 : -1; let done = false;
    for (const side of [first, -first]) { for (let off = 30; off < 130 && !done; off += 9) {
      const p = beside(s, side * (s.hw + off)), [part, k] = HEART[n % HEART.length]; if (!moor(part, p.x, p.z, Math.atan2(-side * s.rx, -side * s.rz) + (h2(n, 11) - 0.5) * 0.6, k * (0.95 + 0.2 * h2(n, 13)), n * 17, 14)) continue; done = true;
      const home = out[out.length - 1], pick = Math.floor(h2(n, 19) * ROUND.length);
      for (let q = 0; q < 7; q++) { const [what, count, size] = ROUND[(pick + q * 5) % ROUND.length]; for (let c = 0; c < count; c++) for (let t = 0; t < 14; t++) { const a = h2(n * 31 + q * 7 + c, t + 23) * Math.PI * 2, d = home.r + sizeOf(what) * size + 4 + 34 * h2(n * 13 + q + c * 3, t + 29); if (moor(what, home.x + Math.cos(a) * d, home.z + Math.sin(a) * d, a + Math.PI / 2 + (h2(q, n) - 0.5), size * (0.9 + 0.25 * h2(q + c, n + 5)), n * 17 + q * 3 + c)) break; } }
    } if (done) break; }
  }
  // on their own, close to the road: something to look at between two quarters
  for (let i = 40, m = 0; i < N - 40; i += 30 + Math.round(22 * h2(m, 41)), m++) { const s = W(i); if (s.roof > 0) continue; const side = h2(m, 43) > 0.5 ? 1 : -1, [part, k] = LONE[m % LONE.length]; for (const sd of [side, -side]) { let ok = false; for (let off = 13; off < 62 && !ok; off += 7) { const p = beside(s, sd * (s.hw + off + sizeOf(part) * k)); ok = moor(part, p.x, p.z, Math.atan2(s.tx, s.tz) + (h2(m, 47) - 0.5) * 1.4, k * (0.9 + 0.3 * h2(m, 53)), 900 + m); } if (ok) break; } }
  // grandstands on piles beside the grid, and a lighthouse where the sea is shallow or the shore is near
  for (const [at, sd] of [[td.startIdx - 34, 1], [td.startIdx - 34, -1], [td.startIdx + 46, 1], [(td.main.closed ? N : td.finishIdx) - 60, -1]] as const) { const s = W(at); if (s.roof > 0) continue; for (let off = 9; off < 40; off += 6) { const p = beside(s, sd * (s.hw + off + sizeOf('hochrang'))); if (moor('hochrang', p.x, p.z, Math.atan2(-sd * s.rx, -sd * s.rz), 1.15, 700 + at, 4)) break; } }
  // land parts: the houses of the slope and the pearl tower stand on ground that shows above the water
  for (let i = 60, m = 0; i < N - 60; i += 74, m++) { const s = W(i); if (s.roof > 0 || s.gap) continue; const part = m % 5 === 2 ? 'perlturm' : m % 2 ? 'hanghaus_a' : 'hanghaus_b', k = m % 5 === 2 ? 1.25 : 1.15, r = sizeOf(part) * k; if (!r) continue;
    for (const sd of h2(m, 61) > 0.5 ? [1, -1] : [-1, 1]) { let ok = false; for (let off = 10; off < 60 && !ok; off += 8) { const p = beside(s, sd * (s.hw + off + r)); if (edgeDist(p.x, p.z) < r + 5 || !free(p.x, p.z, r)) continue; const g = COMPASS.map(([a, b]) => heightAt(p.x + a * r * 0.7, p.z + b * r * 0.7)), lo = Math.min(...g), hi = Math.max(...g); if (lo < sea + 1.5 || hi - lo > 3.6) continue; out.push({ part, ...p, y: lo - 0.1, yaw: Math.atan2(-sd * s.rx, -sd * s.rz) + (h2(m, 67) - 0.5) * 0.5, k, r, afloat: false, seed: 500 + m }); ok = true; } if (ok) break; } }
  // the sunken town: domes on the bed beside the sea tubes
  for (const [pi, path] of td.paths.entries()) path.samples.forEach((s, i) => { if (s.tun !== 2 || i % 34 !== 9) return; const c = i / 34, side = h2(c, pi + 71) > 0.5 ? 1 : -1, part = h2(c, pi + 73) > 0.45 ? 'kuppelrest_a' : 'kuppelrest_b', k = 1.3 + 0.7 * h2(c, 79), r = sizeOf(part) * k; if (!r) return; for (const sd of [side, -side]) { const p = beside(s, sd * (s.hw + 15 + r + 14 * h2(c, 83))), y = heightAt(p.x, p.z); if (edgeDist(p.x, p.z) < r + 9 || !free(p.x, p.z, r) || y > sea - 7) continue; out.push({ part, ...p, y: y - 0.6, yaw: h2(c, 89) * 6.28, k, r, afloat: false, seed: 300 + i }); break; } });
  return out;
}

/** the sea at a place: metres up, and how far a thing of radius `r` leans (rad about x and z) */
export function swell(x: number, z: number, t: number, r: number): [up: number, rx: number, rz: number] {
  const a = x * 0.021 + z * 0.013 + t * 0.62, b = z * 0.027 - x * 0.009 + t * 0.47, soft = Math.min(1, 9 / r);
  return [0.3 * Math.sin(a) + 0.18 * Math.sin(b * 1.7 + 1), soft * 0.026 * Math.cos(b), soft * 0.03 * Math.cos(a)];
}

export class TideCity extends CourseSet {
  readonly berths: Berth[]; private readonly afloat: { m: THREE.Object3D; b: Berth }[] = []; private readonly wheels: { m: THREE.Object3D; b: Berth; speed: number; axis: 'x' | 'y' }[] = [];
  constructor(o: Input) {
    super(o, 'Schwimmende Stadt'); this.berths = berthsOf(o.td, o.heightAt, o.edgeDist); const mat = o.skins.solid;
    for (const b of this.berths) {
      const K = kitPart(b.part); if (!K) continue; const g = new THREE.Group(); g.name = 'Liegeplatz'; g.position.set(b.x, b.y, b.z); g.rotation.set(0, b.yaw, 0, 'YXZ'); g.scale.setScalar(b.k);
      const m = new THREE.Mesh(K.geometry, mat); m.name = b.part; m.castShadow = m.receiveShadow = true; g.add(m); this.group.add(g); if (b.afloat) { this.afloat.push({ m: g, b }); m.userData.sways = true; /* (herd.ts) */ }
      const turn = TURNS[b.part], R = turn && kitPart(turn[0]); if (R) { const w = new THREE.Mesh(R.geometry, mat); w.name = turn[0]; w.position.y = turn[3]; w.castShadow = w.receiveShadow = true; g.add(w); this.wheels.push({ m: w, b, speed: turn[1] * (h2(b.seed, 5) > 0.5 ? 1 : -1), axis: turn[2] }); }
    }
    this.pillars(o); this.reefs(o);
  }
  /** decks, shafts and footbridges below what `highQuarters` put beside the road */
  private pillars(o: Input) {
    const bridge = deckDist(o.td), clear = (x: number, z: number) => Math.min(o.edgeDist(x, z), bridge(x, z)) > 3;
    const solid = o.skins.solid, sea = o.td.seaY!, decks = new Map<number, ReturnType<typeof calyx>>(), rods = new Map<string, THREE.BufferGeometry>(), collars = new Map<number, THREE.BufferGeometry>(), quarters = new Map<number, Berth[]>();
    const mesh = (g: THREE.BufferGeometry, name: string, x: number, y: number, z: number, yaw = 0) => { const m = new THREE.Mesh(g, solid); m.name = name; m.position.set(x, y, z); m.rotation.y = yaw; m.castShadow = m.receiveShadow = true; this.group.add(m); return m; };
    for (const b of this.berths) {
      if (!b.up) continue; const { R, foot, quarter } = b.up; if (!quarters.has(quarter)) quarters.set(quarter, []); quarters.get(quarter)!.push(b);
      let d = decks.get(R); if (!d) { decks.set(R, d = calyx(R, this.q)); this.keep(d.piece.solid); } const top = mesh(d.piece.solid, 'Kelchdeck', b.x, b.y, b.z, b.yaw);
      const L = shaftFor(b.y - R * 1.2 - foot), key = `${R}|${L}`; let rod = rods.get(key); if (!rod) { rods.set(key, rod = shaft(R, L, this.q).solid); this.keep(rod); } mesh(rod, 'Kelchpfeiler', b.x, b.y, b.z, b.yaw);
      if (o.heightAt(b.x, b.z) < sea) { let c = collars.get(R); if (!c) { collars.set(R, c = tideline(R, this.q).solid); this.keep(c); } mesh(c, 'Wasserlinie', b.x, sea, b.z, b.seed); }
      if (o.edgeDist(b.x, b.z) < R + 26) this.people(d.seats, top, 0.75, 6100 + b.seed);
    }
    for (const [n, list] of quarters) {
      if (list.length < 2) continue; const h = list[0], k = new Works(this.q, dice(6300 + n)), to = (b: Berth, d: THREE.Vector3, s: number) => v3(b.x - h.x + d.x * s * (b.up!.R + 0.8), b.y - h.y, b.z - h.z + d.z * s * (b.up!.R + 0.8));
      for (const b of list.slice(1)) { const d = v3(b.x - h.x, 0, b.z - h.z); if (d.length() - b.up!.R - h.up!.R > 30 || [0.35, 0.5, 0.65].some(t => !clear(h.x + d.x * t, h.z + d.z * t))) continue; d.normalize(); footbridge(k, to(h, d, 1), to(b, d, -1)); }
      const p = done(k); this.keep(p.solid); mesh(p.solid, 'Steg', h.x, h.y, h.z);
    }
  }
  /** rock over the mouths of every sea tube */
  private reefs(o: Input) {
    for (const path of o.td.paths) { const S = path.samples; for (let i = 0; i < S.length; i++) {
      const on = (j: number) => S[j]?.roof > 0 && S[j].tun === 2; if (!on(i)) continue; const a = i; while (on(i + 1)) i++;
      // (another road beside the mouth: the reef stays as narrow as the box of the tube there)
      const room = (s: Sample, side: number, lat: number) => { for (let w = lat; w > s.hw + TUNNEL_SHOULDER + 12.4; w -= 2) { const p = beside(s, side * w); if (o.edgeDist(p.x, p.z) > Math.min(6, w - s.hw - 1)) return w; } return s.hw + TUNNEL_SHOULDER + 11.6; };
      for (const [e, dir] of [[a, 1], [i, -1]] as const) { const at = v3(S[e].x, S[e].y, S[e].z), g = new THREE.Group(); g.position.copy(at); g.name = 'Riff'; this.group.add(g); this.solid(reefHood(S, e, dir, o.td.seaY!, at, o.geometry >= 2, room), o.stone, g, 'Riff'); }
    } }
  }
  update(t: number, eye?: THREE.Vector3, pods?: { pos: THREE.Vector3; dead: number }[]) {
    super.update(t, eye, pods); if (!eye) return;
    // (beyond half a kilometre nobody sees a deck rise by a hand)
    for (const { m, b } of this.afloat) { const d = (b.x - eye.x) ** 2 + (b.z - eye.z) ** 2; m.visible = d < (b.r > 9 ? 2400 : 1300) ** 2; if (d > 520 ** 2) continue; const [up, rx, rz] = swell(b.x, b.z, t, b.r); m.position.y = b.y + up; m.rotation.set(rx, b.yaw, rz, 'YXZ'); }
    for (const { m, b, speed, axis } of this.wheels) if ((b.x - eye.x) ** 2 + (b.z - eye.z) ** 2 < 1500 ** 2) m.rotation[axis] = t * speed * Math.PI * 2 + b.seed;
  }
}
