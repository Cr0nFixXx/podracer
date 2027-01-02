// ===== The open wards of block 07 (plan step 2QH, 2027-01-02, Issue #67: "too friendly", "too much like a tunnel") =====
// 2QG opened the halls. What lay between them was still tube after tube: two lattices of 1.1 km each round the stretches without weight, and four vaulted corridors.
//   canyon   the road floats between two blocks of cells, 64 m high, open to the sky. No ring, no roof: single pylons lean over the road in turn and hold the racers up, closed
//            bridges for prisoners cross far above, lift towers break the line, and here and there a block ends and one looks out on the moon
//   gallery  one side is a wall of isolation cells, the other a row of heavy bars with the moon behind them. A grate of girders carries the deck above. Every few modules the wall
//            opens too: behind bars a block of cells rises out of a shaft
// All shapes are our own (tools/blender/oovo.py). Looks only: the racers are held by the same field and the same walls as before, and everything here stands outside of them
// (`zeroGReach`, `tunnelArc`). Where things stand follows from the track alone, so land, rocks and towers keep clear of them (`wardSpots`).
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { THEMES } from './data';
import { kitPart } from './kits';
import { DARK, GLOW, h2, hallSpots, litSkin, OCHRE, SHEET, SHEET2, SHEET3, Sheets, type Out, type P3, type Paint, type Pool } from './stationHalls';
import { DS, TUNNEL_SHOULDER, type Sample, type TrackData } from './trackBuilder';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const { attribute, exp, max, positionGeometry, vec3 } = TSLmod as N;

/** samples of one module · metres it is modelled for · modules in one drawn group */
const STEP = 8, MODULE = STEP * DS, CHUNK = 8, UP = new THREE.Vector3(0, 1, 0);
/** metres between the border of the road and the foot of a block · height of a block over the road · depth of its body behind the front */
export const CLEAR = 22, BLOCK = 64;
/** … · metres between the bars of a gallery and the block in the shaft behind them */
const BODY = 12, DEEP = 15;

export interface Ward { kind: 'canyon' | 'gallery'; /** samples of the main road between the modules */ at: number[] }
export interface Front { part: 'blockfront' | 'blockfront2' | 'blockturm'; /** samples at both ends */ a: number; b: number; /** metres from the middle of the road there */ xa: number; xb: number; sd: 1 | -1; ward: number; k: number }
const plans = new WeakMap<TrackData, Ward[]>(), walls = new WeakMap<TrackData, Front[]>();

/** has this course a station whose tubes and corridors are open wards? (needs the parts of the kit) */
export const openWard = (td: TrackData): boolean => !!td.def?.halls && !!kitPart('blockfront');
/** is this sample of the main road in a canyon? Nothing else may stand beside it there */
export const insideCanyon = (td: TrackData, i: number): boolean => !!td.def?.halls && td.main.samples[i].zeroG;

/** the stretches without weight and the built corridors of the main road, cut into modules of about 16 m */
export function wards(td: TrackData): Ward[] {
  let out = plans.get(td); if (out) return out; out = []; plans.set(td, out); if (!td.def?.halls) return out; const S = td.main.samples;
  const kind = (s: Sample) => s.zeroG ? 'canyon' : s.roof > 0 && s.tun === 1 ? 'gallery' : null;
  for (let a = 0; a < S.length; a++) { const q = kind(S[a]); if (!q) continue; let b = a; while (b + 1 < S.length && kind(S[b + 1]) === q) b++; const m = Math.round((b - a) / STEP); if (m > 1) out.push({ kind: q, at: Array.from({ length: m + 1 }, (_, k) => Math.round(a + (b - a) * k / m)) }); a = b; }
  return out;
}

/** The blocks beside the canyons, in groups of four to eight modules that stand back by different depths. A tower opens each group, and some groups leave the sky in at their end.
 *  Nothing stands where another road or a hall needs the room. */
export function fronts(td: TrackData): Front[] {
  let out = walls.get(td); if (out) return out; out = []; walls.set(td, out); const S = td.main.samples, n = S.length, rooms = hallSpots(td), list = out;
  const wide = (i: number) => { let w = 0; for (let k = -STEP; k <= STEP; k += 2) w = Math.max(w, S[((i + k) % n + n) % n].hw); return w; };
  const taken = (i: number, x: number, sd: 1 | -1) => {
    const s = S[i]; for (const p of td.paths) for (let j = 0; j < p.samples.length; j += 2) { if (p === td.main) { const d = Math.abs(j - i); if (Math.min(d, n - d) < 70) continue; } const o = p.samples[j], dx = o.x - s.x, dz = o.z - s.z; if (Math.abs(dx) + Math.abs(dz) > 320 || Math.abs(dx * s.tx + dz * s.tz) > 22) continue; const q = (dx * s.rx + dz * s.rz) * sd; if (q > x - 9 - o.hw && q < x + BODY + 8 + o.hw) return true; }
    const px = s.x + s.rx * sd * (x + 5), pz = s.z + s.rz * sd * (x + 5); return rooms.some(r => Math.hypot(px - r.x, pz - r.z) < r.r + 13);
  };
  wards(td).forEach((w, no) => {
    if (w.kind === 'gallery') { for (let k = 2; k < w.at.length - 2; k++) { if (!niche(w, k)) continue; const sd = closedSide(td, w, k), a = w.at[k], b = w.at[k + 1], xa = S[a].hw + TUNNEL_SHOULDER + DEEP, xb = S[b].hw + TUNNEL_SHOULDER + DEEP; if (!taken(a, xa, sd) && !taken(b, xb, sd)) list.push({ part: 'blockfront', a, b, xa, xb, sd, ward: no, k }); } return; }
    const last = w.at.length - 1; for (const sd of [1, -1] as const) for (let k = 0, block = 0; k < last; block++) {
    const len = 4 + Math.floor(h2(no * 17 + block, sd + 3) * 5), back = [0, 4.5, 9][Math.floor(h2(block, no * 5 + sd + 11) * 3)], main = h2(block + no, sd + 21) < 0.52 ? 'blockfront' as const : 'blockfront2' as const, end = h2(block * 3 + no, sd + 31) < 0.3 ? len - 2 : len;
    for (let j = 0; j < len && k < last; j++, k++) { if (j >= end) continue; const a = w.at[k], b = w.at[k + 1], xa = wide(a) + CLEAR + back, xb = wide(b) + CLEAR + back; if (taken(a, xa, sd) || taken(b, xb, sd)) continue; list.push({ part: j === 0 ? 'blockturm' : main, a, b, xa, xb, sd, ward: no, k }); }
  } });
  return out;
}
/** modules of a gallery whose closed side opens into a shaft: two in a row out of seven */
const niche = (w: Ward, k: number) => (k % 7 === 3 || k % 7 === 4) && k < w.at.length - 2;
/** round spots the station takes up, halls and blocks, for everything that looks for a free place */
export const wardSpots = (td: TrackData): ReturnType<typeof hallSpots> => [...hallSpots(td), ...fronts(td).map(f => { const s = td.main.samples[f.a], x = f.sd * (f.xa + 6); return { x: s.x + s.rx * x, z: s.z + s.rz * x, r: 14, top: s.y + BLOCK + 22 }; })];

/** a point `x` metres to the right of the road and `up` metres over it */
const beside = (s: Sample, x: number, up: number): P3 => [s.x + s.rx * x, s.y + s.ramp - x * s.bank + up, s.z + s.rz * x];
/** a module between two samples: +x of the part looks at the road; length, slope and turn are those of the stretch */
export function moduleMatrix(a: Sample, b: Sample, xa: number, xb: number, sd: 1 | -1): THREE.Matrix4 {
  const p = beside(a, sd * xa, 0), q = beside(b, sd * xb, 0), z = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).multiplyScalar(sd / MODULE), l = Math.hypot(z.x, z.z) || 1;
  return new THREE.Matrix4().makeBasis(new THREE.Vector3(z.z / l, 0, -z.x / l), UP, z).setPosition((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2);
}
/** The closed side of a gallery is the one the sun comes from: the road lies in its shadow and one looks out through the bars. A long gallery changes sides once, there the bars throw stripes over the road. */
export function closedSide(td: TrackData, w: Ward, k: number): 1 | -1 {
  const S = td.main.samples, s = S[w.at[w.at.length >> 1]], az = THEMES[td.def.theme].sunAz * Math.PI / 180, sun = (Math.sin(az) * s.rx + Math.cos(az) * s.rz) > 0 ? 1 : -1; return w.at.length > 24 && k >= w.at.length * 0.58 ? (sun > 0 ? -1 : 1) : sun;
}

/** Puts the wards up. Returns what moves the searchlights (`t` in seconds, only those within sight of `eye`), or null where a course has none. */
export function buildWards(o: Out): ((t: number, eye?: THREE.Vector3) => void) | null {
  const { td } = o; if (!openWard(td)) return null; const S = td.main.samples, root = new THREE.Group(); root.name = 'Zellenschlucht'; o.group.add(root); const y: N = positionGeometry.y;
  // the blocks get a little light from the strip along their foot, above they are as dark as the sky; the galleries burn cold lamps near the floor
  const block = o.keep(litSkin(o.skins.solid, vec3(0.13, 0.16, 0.205).mul(exp(max(y, 0).mul(-0.085)).add(0.1)), 0.33)), back = o.keep(litSkin(o.skins.solid, vec3(0), 0.3)), ward = o.keep(litSkin(o.skins.solid, vec3(0.15, 0.175, 0.215).mul(exp(max(y.sub(1.5), 0).mul(-0.15)).add(0.13)))), sweep = o.keep(litSkin(o.skins.solid, attribute('aLit', 'vec3'))); sweep.side = THREE.DoubleSide; const core = o.keep(back.clone()); core.side = THREE.DoubleSide;
  const sets = new Map<string, { part: string; skin: THREE.Material; list: THREE.Matrix4[]; at: Sample; far: number; cast: boolean }>();
  const add = (part: string, skin: THREE.Material, cell: string, at: Sample, m: THREE.Matrix4, far: number, cast = false) => { const key = `${part}|${cell}`, q = sets.get(key); if (q) q.list.push(m); else sets.set(key, { part, skin, list: [m], at, far, cast }); };
  const sheet = (g: Sheets, skin: THREE.Material, name: string, at: Sample, far: number, cast: boolean) => { const geo = g.done(); if (!geo) return; const m = new THREE.Mesh(o.keep(geo), skin); m.name = name; m.castShadow = cast; m.receiveShadow = true; root.add(m); o.stay(m, at.x, at.z, far); };
  const all = fronts(td), none: P3 = [0, 0, 0];

  // ---- the blocks and their bodies: a dark slab behind every front, with the windows of the far side. It throws the shadow, the front with all its cells does not have to
  const bodies = new Map<string, { g: Sheets; at: Sample }>(); for (const f of all) {
    const a = S[f.a], b = S[f.b], cell = `${f.ward},${f.sd},${Math.floor(f.k / CHUNK)}`; add(f.part, block, cell, a, moduleMatrix(a, b, f.xa, f.xb, f.sd), 2400);
    add('blockruecken', back, cell, a, moduleMatrix(a, b, -(f.xa + BODY + 1), -(f.xb + BODY + 1), f.sd > 0 ? -1 : 1), 3600); // (the other side as a side of its own: +x of the part looks away from the road)
    let body = bodies.get(cell); if (!body) bodies.set(cell, body = { g: new Sheets(), at: a }); const P = (s: Sample, x: number, out: number, up: number) => beside(s, f.sd * (x + out), up), line = (s: Sample, x: number): P3[] => [P(s, x, 0.9, BLOCK - 0.6), P(s, x, BODY, BLOCK - 1.6), P(s, x, BODY + 0.3, -18)];
    body.g.grid([line(a, f.xa), line(b, f.xb)], (): Paint => SHEET3, () => none);
    for (const [s, x] of [[a, f.xa], [b, f.xb]] as const) for (const [up, top] of [[-18, 20], [20, 41], [41, BLOCK - 1]]) body.g.grid([[P(s, x, 5.5, up), P(s, x, 5.5, top)], [P(s, x, BODY + 0.3, up), P(s, x, BODY + 0.3, top)]], () => up === 20 ? SHEET3 : DARK, () => none);
  }
  for (const { g, at } of bodies.values()) sheet(g, core, 'Blockkörper', at, 4200, true);

  wards(td).forEach((w, no) => {
    const last = w.at.length - 1, mine = all.filter(f => f.ward === no), held = (k: number, sd: number) => mine.find(f => f.k === k && f.sd === sd);
    for (let c = 0; c < last; c += CHUNK) {
      const to = Math.min(last, c + CHUNK), hub = S[w.at[(c + to) >> 1]], cell = `${no},${c}`, g = new Sheets(), shade = new Sheets(), rows: Sample[] = []; for (let i = w.at[c]; i < w.at[to]; i += 4) rows.push(S[i]); rows.push(S[w.at[to]]);
      if (w.kind === 'canyon') {
        // the road is a floating deck: a girder along either border, lamps in it, pipes under it
        for (const sd of [1, -1]) { const L: P3 = [0.05, 0.062, 0.08]; g.grid(rows.map(s => [beside(s, sd * (s.hw - 0.6), -0.5), beside(s, sd * (s.hw + 0.7), -0.1), beside(s, sd * (s.hw + 1.7), -0.1), beside(s, sd * (s.hw + 2.6), -0.9), beside(s, sd * (s.hw + 2.6), -3.4), beside(s, sd * (s.hw - 5), -4.6)]), (r, i) => i === 1 && r % 6 < 3 ? OCHRE : i === 3 ? SHEET2 : SHEET3, () => L); g.grid(rows.map(s => [beside(s, sd * (s.hw + 2.68), -1.5), beside(s, sd * (s.hw + 2.68), -1.95)]), r => r % 4 === 0 ? GLOW : DARK, () => none); g.pipe(rows.map(s => ({ p: beside(s, sd * (s.hw + 1.2), -4.4), r: [s.rx, s.rz] as const })), 0.55, r => r % 5 ? SHEET : DARK, L, 7); }
        for (let k = c; k < to; k++) if (k % 3 === 1) { const s = S[w.at[k]], sd = (Math.floor(k / 3) + no) % 2 ? 1 : -1, p = beside(s, sd * (s.hw + 6.2), 0); add('feldpylon', ward, cell, hub, new THREE.Matrix4().makeBasis(new THREE.Vector3(-sd * s.rx, 0, -sd * s.rz), UP, new THREE.Vector3(sd * s.tx, 0, sd * s.tz)).setPosition(...p), 1500, true); }
      } else {
        const wall = (s: Sample) => s.hw + TUNNEL_SHOULDER + 0.15; for (const sd of [1, -1]) g.grid(rows.map(s => [beside(s, sd * (s.hw - 0.6), -0.5), beside(s, sd * (s.hw + 0.7), -0.1), beside(s, sd * (s.hw + 1.5), -0.1), beside(s, sd * (s.hw + 5), -0.1)]), (r, i) => i === 1 ? OCHRE : Math.floor(r / 2) % 4 === 0 ? DARK : SHEET3, () => [0.07, 0.085, 0.105]);
        for (let k = c; k < to; k++) {
          const a = S[w.at[k]], b = S[w.at[k + 1]], shut = closedSide(td, w, k); for (const sd of [1, -1] as const) { const solid = sd === shut && !(niche(w, k) && held(k, sd)); add(solid ? 'isowand' : 'gitterjoch', ward, cell, hub, moduleMatrix(a, b, wall(a), wall(b), sd), 1100, !solid); if (solid) shade.grid([a, b].map(s => [beside(s, sd * (wall(s) + 5.5), -12), beside(s, sd * (wall(s) + 5.5), 27.5), beside(s, sd * (wall(s) + 1), 27.5)]), () => DARK, () => none); }
          const q = S[(w.at[k] + w.at[k + 1]) >> 1], f = wall(q) / 32, p = beside(a, 0, a.roof - 0.45), e = beside(b, 0, b.roof - 0.45); add(niche(w, k) && held(k, shut) ? 'fangnetz' : 'galerierost', ward, cell, hub, new THREE.Matrix4().makeBasis(new THREE.Vector3(q.rx * f, -q.bank * wall(q) / 32, q.rz * f), new THREE.Vector3(0, 0.62, 0), new THREE.Vector3((p[0] - e[0]) / MODULE, (p[1] - e[1]) / MODULE, (p[2] - e[2]) / MODULE)).setPosition((p[0] + e[0]) / 2, (p[1] + e[1]) / 2, (p[2] + e[2]) / 2), 1000); // (no shadow of its own: the sun is so low that it falls beside the road)
        }
      }
      sheet(g, sweep, w.kind === 'canyon' ? 'Schwebedeck' : 'Galerieboden', hub, 1300, false); sheet(shade, core, 'Galeriewand', hub, 1500, true);
    }
    if (w.kind === 'gallery') for (const i of [w.at[0], w.at[last]]) { const s = S[i], f = (s.hw + TUNNEL_SHOULDER + 0.15) / 32; add('galeriekopf', block, `${no},${i}`, s, new THREE.Matrix4().makeBasis(new THREE.Vector3(s.rx * f, -s.bank * f, s.rz * f), UP, new THREE.Vector3(-s.rz, 0, s.rx)).setPosition(s.x, s.y + s.ramp, s.z), 2600, true); } // (a gate with its bars drawn up)
    if (w.kind === 'canyon') for (let k = 6 + Math.floor(h2(no, 71) * 4); k < last - 4; k += 8 + Math.floor(h2(k, no + 73) * 7)) { // bridges, where a block stands on either side
      const r = held(k, 1), l = held(k, -1); if (!r || !l) continue; const s = S[w.at[k]], span = (r.xa + l.xa + 5) / 120, p = beside(s, (r.xa - l.xa) / 2, 54 + 4 * h2(k, no + 79)) /* (the cells on their chains hang above the highest racer) */; add('gefangenenbruecke', block, `${no},${k}`, s, new THREE.Matrix4().makeBasis(new THREE.Vector3(s.rx * span, 0, s.rz * span), UP, new THREE.Vector3(-s.rz, 0, s.rx)).setPosition(...p), 2400, true);
    }
  });
  for (const q of sets.values()) { const K = kitPart(q.part); if (!K) continue; const m = o.keep(new THREE.InstancedMesh(K.geometry, q.skin, q.list.length)); q.list.forEach((t, i) => m.setMatrixAt(i, t)); m.name = q.part; m.castShadow = q.cast; m.receiveShadow = true; m.computeBoundingSphere(); root.add(m); o.stay(m, q.at.x, q.at.z, q.far); }
  return searchlights(o, root, all);
}

/** The towers look for who got out: a beam from the head of every second tower wanders over the road. Two soft sheets across each other, brightest at the lamp. */
function searchlights(o: Out, root: THREE.Group, all: Front[]): (t: number, eye?: THREE.Vector3) => void {
  const S = o.td.main.samples, n = S.length, pos: number[] = [], col: number[] = [], idx: number[] = []; for (const turn of [0, 1]) { const at = pos.length / 3; for (const [d, w, lit] of [[0, 0.008, 1], [0.35, 0.05, 0.5], [1, 0.13, 0.12]]) for (const e of [-1, 0, 1]) { pos.push(turn ? 0 : w * e, turn ? w * e : 0, d); const v = e ? 0 : lit; col.push(0.17 * v, 0.2 * v, 0.24 * v); } for (const r of [0, 3]) for (const q of [0, 1]) idx.push(at + r + q, at + r + q + 1, at + r + q + 4, at + r + q, at + r + q + 4, at + r + q + 3); }
  const g = o.keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeBoundingSphere(); const skin = o.keep(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  const list = all.filter((f, i) => f.part === 'blockturm' && (f.k + i) % 2 === 0).map((f, i) => { const s = S[f.a], e = S[f.b], x = f.sd * ((f.xa + f.xb) / 2 - 6.4), m = new THREE.Mesh(g, skin); m.name = 'Suchscheinwerfer'; m.matrixAutoUpdate = false; root.add(m); o.stay(m, s.x, s.z, 900); const a = beside(s, x, 57), b = beside(e, x, 57); return { m, i: f.a, from: new THREE.Vector3((a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2), beat: h2(i, 97) * 6.28 }; }), to = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), size = new THREE.Vector3();
  const move = (t: number, eye?: THREE.Vector3) => { for (const q of list) { if (eye && t > 0 && (q.from.x - eye.x) ** 2 + (q.from.z - eye.z) ** 2 > 900 * 900) continue; const s = S[((q.i + Math.round(26 * Math.sin(t * 0.21 + q.beat))) % n + n) % n]; to.set(...beside(s, s.hw * 0.7 * Math.sin(t * 0.13 + q.beat * 2), 0)); const l = q.from.distanceTo(to); q.m.matrix.lookAt(to, q.from, up).scale(size.set(l, l, l)).setPosition(q.from); q.m.matrixWorldNeedsUpdate = true; } };
  move(0); return move;
}

/** light on the road of the wards, for `pools` in courses/pipeworks.ts: single cold lamps, and between them the red of an alarm that beats */
export function wardPools(td: TrackData): Pool[][] {
  return openWard(td) ? wards(td).map(w => w.at.slice(1, -1).flatMap((i, j): Pool[] => { const s = td.main.samples[i], sd = j % 2 ? 1 : -1, every = w.kind === 'canyon' ? 4 : 3; if (j % every === 1) { const v = 0.75 + 0.35 * h2(i, 5); return [{ i, x: sd * s.hw * 0.42, r: 17, c: [0.125 * v, 0.15 * v, 0.19 * v], beat: false }]; } return j % (every * 2) === 3 ? [{ i, x: -sd * s.hw * 0.7, r: 13, c: [0.14, 0.009, 0.005], beat: true }] : []; })) : [];
}
