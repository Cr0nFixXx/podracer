// Finds parts of a racer that touch nothing. An engine that got slimmer leaves keels, skids and vanes hanging in the air, and no picture from
// the chase camera shows it (plan step 3ZV, 31.12.2026). Cockpit and left bank of the player's racer, rims of glass and nozzle cores left out.
//   npx esbuild tools/ci/podsLoose.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/podsLoose.mjs && POD=mavik SEG=28 node tools/ci/out/podsLoose.mjs
import * as THREE from 'three';
import { PILOTS, PODS, type PodDef } from '../../src/game/data';
import { assembleHero } from '../../src/game/podAssembly';
import { NO_KIT } from '../../src/game/podKitParts';

export interface Loose { where: string; keys: string; tris: number; /** longest side (m) */ size: number; /** air to the next part (m), at most REACH */ gap: number; at: THREE.Vector3; /** where the air is narrowest: on the part, on its neighbour */ from: THREE.Vector3; to: THREE.Vector3; /** up to three places where a post would hold it, as far apart as the part allows */ holds: [THREE.Vector3, THREE.Vector3][] }
const CELL = 0.012, FAR = 21, W = 4001;
interface Piece { g: THREE.BufferGeometry; off: THREE.Vector3; key: string }

function root(up: Int32Array, i: number) { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; }

function search(where: string, list: Piece[], min: number): Loose[] {
  const count = list.reduce((n, t) => n + t.g.attributes.position.count, 0), up = new Int32Array(count).map((_, i) => i), pos = new Float32Array(count * 3), owner = new Int16Array(count), weld = new Map<string, number>(), tri: number[] = [];
  // 1. triangles that share a corner are one part
  let base = 0;
  list.forEach((t, li) => {
    const p = t.g.attributes.position, ix = t.g.index, n = ix ? Math.min(ix.count, t.g.drawRange.count) : p.count;
    for (let i = 0; i < p.count; i++) {
      const o = base + i, x = p.getX(i) + t.off.x, y = p.getY(i) + t.off.y, z = p.getZ(i) + t.off.z; pos.set([x, y, z], o * 3); owner[o] = li;
      const k = `${Math.round(x * 2500)},${Math.round(y * 2500)},${Math.round(z * 2500)}`, w = weld.get(k); if (w === undefined) weld.set(k, o); else up[root(up, o)] = root(up, w);
    }
    for (let i = 0; i + 2 < n; i += 3) { const [a, b, c] = [0, 1, 2].map(j => base + (ix ? ix.getX(i + j) : i + j)); up[root(up, a)] = root(up, b); up[root(up, b)] = root(up, c); tri.push(a, b, c); }
    base += p.count;
  });
  // 2. every surface leaves its part in a grid, parts in neighbouring cells touch
  const grid = new Map<number, number>(), cell = (x: number, y: number, z: number) => ((x + 2000) * W + (y + 2000)) * W + (z + 2000), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), q = new THREE.Vector3(), of = (v: number) => Math.floor(v / CELL);
  for (let i = 0; i < tri.length; i += 3) {
    A.fromArray(pos, tri[i] * 3); B.fromArray(pos, tri[i + 1] * 3); C.fromArray(pos, tri[i + 2] * 3); const l = Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)); if (!(l > 0) || l > 6) continue;
    const n = Math.max(1, Math.ceil(l / CELL)); let r = root(up, tri[i]);
    for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) {
      q.copy(A).multiplyScalar(1 - (u + v) / n).addScaledVector(B, u / n).addScaledVector(C, v / n); const x = of(q.x), y = of(q.y), z = of(q.z), k = cell(x, y, z), had = grid.get(k); if (had !== undefined && root(up, had) === root(up, r)) continue;
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) { const m = grid.get(cell(x + dx, y + dy, z + dz)); if (m === undefined) continue; const f = root(up, m); r = root(up, r); if (f !== r) up[f] = r; }
      grid.set(k, r);
    }
  }
  // 3. all but the largest are loose. How far away is the next part?
  const parts = new Map<number, number[]>(); for (let i = 0; i < tri.length; i += 3) { const r = root(up, tri[i]), l = parts.get(r); if (l) l.push(tri[i], tri[i + 1], tri[i + 2]); else parts.set(r, [tri[i], tri[i + 1], tri[i + 2]]); }
  const out: Loose[] = [], s = new THREE.Vector3(), main = [...parts].reduce((a, b) => (b[1].length > a[1].length ? b : a))[0];
  for (const [r, l] of parts) {
    const box = new THREE.Box3(); for (const v of l) box.expandByPoint(q.fromArray(pos, v * 3)); box.getSize(s); const size = Math.max(s.x, s.y, s.z); if (r === main || size < min) continue;
    let near = FAR; const from = new THREE.Vector3(), to = new THREE.Vector3(), stride = Math.max(1, Math.floor(l.length / 160));
    for (let i = 0; i < l.length; i += stride) {
      q.fromArray(pos, l[i] * 3); const x = of(q.x), y = of(q.y), z = of(q.z);
      for (let R = 2; R < near; R++) {
        let hit = false;
        for (let dx = -R; dx <= R && !hit; dx++) for (let dy = -R; dy <= R && !hit; dy++) for (let dz = -R, step = Math.abs(dx) === R || Math.abs(dy) === R ? 1 : 2 * R; dz <= R; dz += step) { const m = grid.get(cell(x + dx, y + dy, z + dz)); if (m !== undefined && root(up, m) !== r) { hit = true; from.copy(q); to.set(x + dx + 0.5, y + dy + 0.5, z + dz + 0.5).multiplyScalar(CELL); break; } }
        if (hit) { near = R; break; }
      }
    }
    const near2: { r: number; from: THREE.Vector3; to: THREE.Vector3 }[] = [], holds: [THREE.Vector3, THREE.Vector3][] = []; // the same for every corner of the part, up to 5 cm further
    if (near < FAR) for (let i = 0; i < l.length; i += Math.max(1, Math.floor(l.length / 220))) { q.fromArray(pos, l[i] * 3); const x = of(q.x), y = of(q.y), z = of(q.z); let hit = false; for (let R = 2; R <= near + 4 && !hit; R++) for (let dx = -R; dx <= R && !hit; dx++) for (let dy = -R; dy <= R && !hit; dy++) for (let dz = -R, step = Math.abs(dx) === R || Math.abs(dy) === R ? 1 : 2 * R; dz <= R; dz += step) { const m = grid.get(cell(x + dx, y + dy, z + dz)); if (m !== undefined && root(up, m) !== r) { hit = true; near2.push({ r: R, from: q.clone(), to: new THREE.Vector3((x + dx + 0.5) * CELL, (y + dy + 0.5) * CELL, (z + dz + 0.5) * CELL) }); break; } } }
    for (const h of near2.sort((a, b) => a.r - b.r)) if (holds.length < 3 && holds.every(k => k[0].distanceTo(h.from) > Math.max(0.09, size * 0.28))) holds.push([h.from, h.to]);
    out.push({ where, keys: [...new Set(l.map(v => list[owner[v]].key))].join('+'), tris: l.length / 3, size, gap: near * CELL, at: box.getCenter(new THREE.Vector3()), from, to, holds });
  }
  return out;
}

/** Parts of at least `min` metres that touch nothing (up to about 2 cm of air count as touching). */
export function looseParts(def: PodDef, seg: number, min = 0.35, /** search only one of the two, half the time */ only?: 'cockpit' | 'engine', /** other sheets and flaps (podTrim.ts) */ trim = '', /** leave out what moves: flaps, hinges, rams */ still = false): Loose[] {
  const a = assembleHero(def, seg, PILOTS.find(p => p.id === def.pilotId)!.head, trim ? { ...NO_KIT, trim } : undefined), b = a.banks[0], none = new THREE.Vector3(), solid = ([k]: [string, THREE.BufferGeometry]) => !/glass|holo/.test(k);
  const bank: Piece[] = [...b.buckets].filter(solid).map(([key, g]) => ({ g, off: b.pivot, key }));
  if (b.flapHardware && !still) bank.push({ g: b.flapHardware, off: b.pivot, key: 'hinges' }); if (b.rams && !still) bank.push({ g: b.rams, off: b.pivot, key: 'rams' });
  for (const e of b.engines) { const at = b.pivot.clone().add(e.off); bank.push({ g: e.geo.fan, off: at.clone().setZ(at.z + e.geo.fanZ), key: 'fan' }, { g: e.geo.petals, off: at, key: 'nozzle' }); if (!still) for (const f of e.flaps) bank.push({ g: f.geo, off: b.pivot, key: 'flap' }); }
  // (the rim of a canopy holds on to glass, the core of a nozzle sits in the fire, flaps with their hinges and rams move, a wheel needs its clearance)
  return [...(only === 'engine' ? [] : search('cockpit', [...a.cockpit].filter(solid).map(([key, g]) => ({ g, off: none, key })), min).filter(l => l.keys !== 'chrome')), ...(only === 'cockpit' ? [] : search('engine', bank, min).filter(l => !/^((nozzle|flap|hinges|rams|fan)(\+|$))+$/.test(l.keys)))];
}

if (process.env.POD && process.argv[1]?.includes('podsLoose')) {
  await import('../../src/game/forge/castData');
  // POLAR=1: the same places in the frame of the engine they belong to (degrees from the top towards the outside, radius, station), as the Blender files name them
  const def = PODS.find(p => p.id === process.env.POD)!, b = assembleHero(def, 14, PILOTS.find(p => p.id === def.pilotId)!.head).banks[0], axes = b.engines.map(e => b.pivot.clone().add(e.off));
  const polar = (v: THREE.Vector3) => { const o = axes.reduce((x, y) => (Math.hypot(v.x - y.x, v.y - y.y) < Math.hypot(v.x - x.x, v.y - x.y) ? y : x)), x = v.x - o.x, y = v.y - o.y; return `${(Math.atan2(x, y) * 180 / Math.PI).toFixed(0).padStart(4)}° r ${Math.hypot(x, y).toFixed(3)} z ${(v.z - o.z).toFixed(2).padStart(5)}`; };
  for (const l of looseParts(PODS.find(p => p.id === process.env.POD)!, +(process.env.SEG ?? 28), +(process.env.MIN ?? 0.35)).sort((x, y) => y.size * y.gap - x.size * x.gap)) console.log(`${process.env.POD!.padEnd(9)} ${l.where.padEnd(8)} ${(l.gap * 100).toFixed(1).padStart(5)} cm air  ${(l.size * 100).toFixed(0).padStart(4)} cm long  ${l.keys.slice(0, 46).padEnd(46)} ${String(l.tris).padStart(5)} tris  ${process.env.POLAR && l.where === 'engine' ? `middle ${polar(l.at)} | air from ${polar(l.from)} to ${polar(l.to)}` : `at ${l.at.toArray().map(n => n.toFixed(2)).join(' ')}`}`);
}
