// ===== What a pilot sees of a road in the desert: the floor under him and the edge beside him (step 2KW, 2026-12-28) =====
// `desertBridges.ts` gave each course its own way of building, but only from the side. From the cockpit all three still had the dark asphalt
// and the steel crash barrier with three lines of light that every world has: 24 km of it along the bridges and 10 km beside other drops.
// Here each course keeps its pods on the road with what it builds with. Boonta-Kessel: plates of wrecks between iron ribs, patched, some of
// them gone and roped off, on a floor of the same plates. Mos-Espa-Arena: a wall of clay, rounded by hands, on a floor of dried mud.
// Dünenpass: a kerb of broken rock on swept red stone. Where the road ends at a jump it ends in rock, not in a box of steel.
// All shapes are our own. Look only: the wall a pod hits is the one of the track builder, and nothing stands closer to the road than the rail did.
import * as THREE from 'three/webgpu';
import { Body, BRONZE, CLAY, CLAY2, deckStyle, HULL, IRON, LAMP, m, STEEL, type BridgeParts } from './desertBridges';
import { valueNoise } from './landRim';
import type { SurfaceOpts } from './materials';
import type { TexSpec } from './textures';
import type { Sample, TrackData } from './trackBuilder';

type V = THREE.Vector3;
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const h1 = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const WHITE = m(0xffffff, 0.9, 0);

// ---------------------------------------------------------------- the floor
/** photo set, colours from hollow to crest, metres per tile, and what differs from the ground of the land */
export interface Floor { spec: Pick<TexSpec, 'kind' | 'photo' | 'palette' | 'natural'>; tile: number; opts: Partial<SurfaceOpts> }
const FLOORS: Record<'hull' | 'clay' | 'rock' | 'wash', Floor> = {
  hull: { spec: { kind: 'oovoRoad', photo: 'plate', natural: false, palette: ['#33291f', '#665040', '#8f745a'] }, tile: 21, opts: { formation: 'deck', roughness: 0.8, metalness: 0.3, normalScale: 1.5, detailKind: 'grit', envMapIntensity: 0.6 } },
  clay: { spec: { kind: 'cracked', photo: 'cracked', natural: true, palette: ['#94785a', '#bfa17c', '#dfc8a4'] }, tile: 8.5, opts: { formation: 'sediment', normalScale: 0.9 } },
  rock: { spec: { kind: 'rock', photo: 'rock', natural: true, palette: ['#6b3d2b', '#a0664a', '#cc9670'] }, tile: 11, opts: { formation: 'sediment', normalScale: 1.15 } },
  /** the bed of the river that has cut the caves of the Boonta-Kessel */
  wash: { spec: { kind: 'rock', photo: 'rock', natural: true, palette: ['#70533d', '#a57e5b', '#cda981'] }, tile: 12, opts: { formation: 'sediment', normalScale: 1.1 } },
};
/** The floors of a desert course: on its bridges and in its tunnels. Undefined on every other course. */
export const deckFloors = (td: TrackData): { bridge: Floor; tunnel: Floor } | undefined => { const s = deckStyle(td); return s && { bridge: FLOORS[s], tunnel: FLOORS[s === 'hull' ? 'wash' : s] }; };

// ---------------------------------------------------------------- the edge
/** Where the other worlds have a rail beside the road. `trackDetail.ts` asks the same question. */
export const railed = (s: Sample, side: number) => !((side > 0 ? s.hR : s.hL) > 0) && !(side > 0 ? s.openR || s.freeR : s.openL || s.freeL) && !s.gap && !s.zeroG && !s.lake;

export interface EdgeInput { td: TrackData; /** height of the land */ heightAt: (x: number, z: number) => number; geometry: number }

/** A point beside a sample: metres beyond the wall a pod hits, metres over the edge of the banked road. */
const beside = (s: Sample, sd: number, out: number, y: number) => { const w = Math.max(s.hw, (sd > 0 ? s.wallR : s.wallL) || 0) + out; return v3(s.x + s.rx * sd * w, s.y + s.ramp - sd * s.hw * s.bank + y, s.z + s.rz * sd * w); };

/** profile of the wall of clay (metres outwards, share of its height): inside of the foot … round top … outside; and the slim one between two roads */
const CLAY_WIDE = [[0.04, -1], [0.06, 0.45], [0.17, 0.86], [0.42, 1.04], [0.82, 1], [1.08, 0.8], [1.2, 0.3], [1.36, -1]] as const;
const SLIM = [[0.04, -1], [0.05, 0.6], [0.09, 0.9], [0.17, 1], [0.26, 0.97], [0.33, 0.8], [0.36, 0.4], [0.38, -1]] as const;
const ROCK_WIDE = [[0.04, -1], [0.12, 0.4], [0.2, 0.82], [0.55, 1], [1, 0.92], [1.4, 0.62], [1.7, 0.2], [1.95, -1]] as const;

/** The edges of all roads of a desert course, in stretches of 150 m. */
export function desertEdges({ td, heightAt, geometry }: EdgeInput): BridgeParts {
  const style = deckStyle(td), out: BridgeParts = { solid: [], stone: [] }; if (!style) return out;
  const fine = geometry >= 2, PART = 74, step = fine ? 2 : 4;
  // roads by place, to see where another one runs right beside this edge: nothing wide may stand between the two
  const cell = new Map<string, [Sample[], number][]>(), key = (x: number, z: number) => `${Math.floor(x / 48)},${Math.floor(z / 48)}`;
  for (const p of td.paths) for (let i = 0; i < p.samples.length; i += 2) { const q = p.samples[i], k = key(q.x, q.z), l = cell.get(k); if (l) l.push([p.samples, i]); else cell.set(k, [[p.samples, i]]); }
  const crowded = (S: Sample[], i: number, sd: number) => { const p = beside(S[i], sd, 2.1, 0); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [R, j] of cell.get(key(p.x + a * 48, p.z + b * 48)) ?? []) { if (R === S && Math.abs(j - i) < 60) continue; const q = R[j]; if (Math.abs(q.y - S[i].y) < 5 && Math.hypot(q.x - p.x, q.z - p.z) < q.hw + 0.4) return true; } return false; };

  const strip = (S: Sample[], first: number, last: number, lo: number, hi: number, sd: number, seed: number) => {
    const solid = new Body(), stone = new Body(), list: number[] = []; for (let i = lo; i < hi; i += step) list.push(i); list.push(hi);
    /** how far down the outside goes: into the bridge, or into the ground beside the road */
    const foot = (i: number) => { const s = S[i]; if (s.bridge) return -0.55; const p = beside(s, sd, 1.6, 0); return Math.max(-3.4, Math.min(-0.7, heightAt(p.x, p.z) - p.y - 0.6)); };
    /** a stretch comes up out of the ground at its ends instead of stopping short */
    const grown = (i: number) => { const t = Math.min(1, (Math.min(i - first, last - i) + 0.6) / 5); return t * t * (3 - 2 * t); };
    if (style === 'hull') {
      for (let i = first + Math.ceil((lo - first) / 5) * 5; i < hi; i += 5) {
        const s = S[i], e = S[Math.min(last, i + 5)], id = ((i - first) / 5) * 2 + (sd > 0 ? 1 : 0), slim = crowded(S, i, sd) || crowded(S, Math.min(last, i + 5), sd), lean = slim ? 0.1 : 1, t = v3(s.tx, 0, s.tz);
        // a rib: it stands a little out, and no two are cut off at the same height
        const top = (1.42 + 0.9 * h1(id, seed) ** 4) * (0.45 + 0.55 * grown(i)); solid.bar([beside(s, sd, 0.2, foot(i)), beside(s, sd, 0.2 + 0.12 * lean, 0.5), beside(s, sd, 0.22 + 0.32 * lean, top)], slim ? 0.2 : 0.34, 0.44, id % 9 === 4 ? HULL[2] : IRON, t, 0.9);
        // (2KY: at night the edge has to be read at full speed, the rail used to carry a line of light)
        if (((i - first) / 5) % 3 === 0 && grown(i) > 0.9) { const y = Math.min(top - 0.2, 1.12), p = beside(s, sd, 0.09, y); solid.bar([p.clone().addScaledVector(t, -0.3), p.clone().addScaledVector(t, 0.3)], 0.13, 0.2, LAMP, undefined, 1); solid.bar([p.clone().addScaledVector(t, -0.38).add(v3(0, 0.15, 0)), p.clone().addScaledVector(t, 0.38).add(v3(0, 0.15, 0))], 0.24, 0.07, IRON, undefined, 1); }
        if (i + 5 > last) continue; const luck = h1(id, seed + 21), hi1 = (1.2 + 0.3 * h1(id, 23)) * Math.min(grown(i), grown(i + 5));
        const P = (a: number, o: number, y: number) => beside(s, sd, o, y).lerp(beside(e, sd, o, y), a);
        if (luck < 0.13) { for (const y of [0.52, 1.08]) { const sag = Array.from({ length: 5 }, (_, k) => P(k / 4, 0.3, y - 0.16 * Math.sin(Math.PI * k / 4))); solid.bar(sag, 0.07, 0.07, STEEL, undefined, 1); } continue; } // (gone: two ropes)
        // the plate, bent outwards at its rim; every few of them carry a second one riveted over a hole
        const plate = (a0: number, a1: number, y0: number, y1: number, o: number, thick: number, mat: number) => { const rows = [a0, (a0 * 2 + a1) / 3, (a0 + a1 * 2) / 3, a1].map((a, k) => { const dent = (k === 1 || k === 2) ? 0.05 * (h1(id + k, 31) - 0.5) : 0, w = (y: number) => o + dent + lean * 0.26 * Math.max(0, y / 1.3) ** 1.6; const Y = [y0, y0 + (y1 - y0) * 0.5, y0 + (y1 - y0) * 0.94, y1]; return [...Y.map(y => P(a, w(y), y)), ...Y.slice().reverse().map(y => P(a, w(y) + thick, y - (y === y1 ? 0 : 0.01)))]; }); const shade = 0.8 + 0.36 * h1(id, 9 + mat); solid.sheet(rows, HULL[mat % HULL.length], { closed: true, edge: (j, r) => j === 3 || j === 4 || r === 0 || r === 3 ? 0.95 : 0.2, sky: j => j < 4 ? 0.85 : 0.7, shade: () => shade }); };
        plate(0.02, 0.98, s.bridge ? -0.4 : foot(i) * 0.6, hi1, 0.07, slim ? 0.09 : 0.13, Math.floor(h1(id, 11) * HULL.length));
        if (luck > 0.72 && !slim) { const a = 0.12 + 0.4 * h1(id, 13), y = 0.12 + 0.3 * h1(id, 15); plate(a, a + 0.3, y, Math.min(hi1 - 0.06, y + 0.62), 0.03, 0.05, Math.floor(h1(id, 17) * HULL.length) + 1); }
      }
    } else {
      const clay = style === 'clay', body = clay ? solid : stone;
      const rows = list.map(i => {
        const s = S[i], slim = crowded(S, i, sd), prof = slim ? SLIM : clay ? CLAY_WIDE : ROCK_WIDE, g = grown(i), low = foot(i), n = (k: number, f: number) => valueNoise(i / f + k * 7.3 + sd * 19, seed + k * 2.9);
        const h = (clay ? 1.3 + 0.1 * Math.sin(i * 0.23 + sd) + 0.12 * (n(0, 6) - 0.5) : slim ? 1.05 + 0.4 * n(0, 4) : 0.8 + 1.5 * n(0, 5.2) ** 1.5) * (0.12 + 0.88 * g);
        return prof.map(([o, y], k) => beside(s, sd, Math.max(0.04, o + (k ? clay ? 0.07 * (n(k, 7) - 0.5) : (slim ? 0.12 : 0.62) * (n(k, 3.1) - 0.42) : 0)), y < 0 ? (k ? low : Math.max(low, -0.5)) : y * h + (clay ? 0 : 0.3 * (n(k + 11, 2.4) - 0.5) * h)));
      });
      body.sheet(rows, clay ? CLAY : WHITE, { edge: j => j >= 2 && j <= 4 ? (clay ? 0.6 : 0.45) : 0.12, sky: j => [0.55, 0.85, 0.97, 1, 1, 0.95, 0.8, 0.5][j], shade: (r, j) => clay ? 0.93 + 0.12 * valueNoise(list[r] / 7, j * 0.7 + seed) : 0.8 + 0.34 * valueNoise(list[r] / 4.5, j * 0.8 + seed) });
      // lamps: in the wall of clay a round niche, on the kerb of rock a lantern of bronze (2KY)
      for (let i = first + Math.ceil((lo - first) / 14) * 14; i < hi; i += 14) { const s = S[i], n = v3(-s.rx * sd, 0, -s.rz * sd); if (grown(i) < 1) continue; if (clay) { const p = beside(s, sd, 0.1, 0.78); solid.rod(p, p.clone().addScaledVector(n, 0.05), 0.25, 0.22, LAMP, fine ? 12 : 8, 1); } else { const p = beside(s, sd, 0.46, 0.7); solid.rod(p, p.clone().add(v3(0, 0.78, 0)), 0.07, 0.06, BRONZE, 6, 1); solid.rod(p.clone().add(v3(0, 0.78, 0)), p.clone().add(v3(0, 1.12, 0)), 0.13, 0.16, LAMP, 8, 1); solid.rod(p.clone().add(v3(0, 1.12, 0)), p.clone().add(v3(0, 1.24, 0)), 0.24, 0.08, BRONZE, 8, 1); } }
      // away from a bridge the wall carries what the bridge has on its parapet: round heads of clay, fins of bronze in the wind
      for (let i = first + Math.ceil((lo - first) / 13) * 13; i < hi; i += 13) {
        const s = S[i], k = (i - first) / 13; if (s.bridge || grown(i) < 1 || crowded(S, i, sd)) continue;
        if (clay) { const p = beside(s, sd, 0.6, 1.3), r = 0.56 + 0.12 * h1(k, seed), C = fine ? 12 : 8; solid.sheet([0.02, 0.5, 0.86, 1, 0.9, 0.55, 0.04].map((q, a) => Array.from({ length: C }, (_, c) => { const w = c / C * 2 * Math.PI; return p.clone().add(v3(Math.cos(w) * q * r, (a / 6 * 1.5 - 0.1) * r, Math.sin(w) * q * r)); })), CLAY2, { closed: true, edge: () => 0.2, sky: () => 1 }); }
        else if (h1(k, seed + 3) > 0.45) { const h = 2.3 + 1.5 * h1(k, 6), o = v3(s.rx * sd, 0, s.rz * sd), t = v3(s.tx, 0, s.tz).addScaledVector(o, 0.4 * (h1(k, 8) - 0.5)).normalize(), p = beside(s, sd, 1.1, 0.3), rr: V[][] = Array.from({ length: 6 }, (_, a) => { const q = a / 5, wide = 0.95 * (1 - 0.72 * q) + 0.05, c = p.clone().addScaledVector(o, 0.4 * q * q * h * 0.42).add(v3(0, h * q - 0.6, 0)); return [[-wide, 0], [0, 0.08], [wide, 0], [0, -0.08]].map(([x, z]) => c.clone().addScaledVector(t, x).addScaledVector(o, z)); }); solid.sheet(rr, BRONZE, { closed: true, edge: j => j % 2 ? 0.2 : 0.95, sky: () => 1 }); }
      }
    }
    if (solid.size) out.solid.push(solid.kit()); if (stone.size) out.stone.push(stone.rock());
  };

  for (const path of td.paths) for (const sd of [-1, 1]) {
    const S = path.samples, n = S.length; let a = -1;
    for (let i = 0; i <= n; i++) {
      const on = i < n && railed(S[i], sd); if (on && a < 0) a = i; if (on || a < 0) continue;
      const first = a, last = i - 1; a = -1; if (last - first < 6) continue;
      for (let p = first; p < last; p += PART) strip(S, first, last, p, Math.min(last, p + PART), sd, 29 + path.id * 11 + sd * 3);
    }
  }
  return out;
}

// ---------------------------------------------------------------- where the road ends at a jump
/** The brow of rock under the end of the road, instead of a box girder. `way` = +1: the gap lies ahead, -1: behind. In the rock of the land. */
export function roadBrow(s: Sample, way: number, seed: number): THREE.BufferGeometry {
  const b = new Body(), N = 34, w = s.hw + 5;
  b.sheet(Array.from({ length: N + 1 }, (_, i) => {
    const l = (i / N * 2 - 1) * w, side = Math.max(0, Math.abs(l) - s.hw), n = (k: number) => valueNoise(l / 3.4 + k * 5.7 + seed, k * 2.3 + seed) - 0.42;
    return [[-1.6, -0.22], [0.25, -0.2], [1.1 + 1.3 * n(1), -0.75], [1.7 + 2.2 * n(2), -1.9], [1.2 + 2.6 * n(3), -3.6], [0.2 + 2.2 * n(4), -5.6], [-1.8, -8]].map(([o, y], k) => { const q = Math.max(-s.hw, Math.min(s.hw, l)); return v3(s.x + s.rx * l + s.tx * way * o, s.y + s.ramp - q * s.bank + y - side * 0.5 + (k > 1 ? 0.7 * n(k + 9) : 0), s.z + s.rz * l + s.tz * way * o); });
  }), WHITE, { edge: j => j === 1 || j === 2 ? 0.5 : 0.15, sky: j => [0.9, 1, 0.95, 0.8, 0.6, 0.45, 0.3][j], shade: (i, j) => 0.8 + 0.32 * valueNoise(i / 2.7 + seed, j * 0.9) });
  return b.rock();
}
