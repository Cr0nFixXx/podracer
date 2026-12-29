// ===== Bridges of Ando Prime (step 2LU, 2026-12-29) =====
// Both ice courses had the grey box girder of a motorway. Each builds with what it has now, all shapes our own.
// Frostspalt-Ring: the melters let water freeze into vaults and carry the road on them. Bands of copper keep the ice at the edge of melting, two pipes run
// along each side, columns of ice stand on slate, icicles hang wherever water has found a way.
// Heulerschlucht: the road lies on two chords that hang below it like the string of a bow, between piers of slate that fork at the top. Sails close every
// second bay and take the push of the wind off the deck.
// Look only: where the road runs, how wide it is and where one falls off is the business of the track builder.
import * as THREE from 'three/webgpu';
import { Body, bridgeRuns, IRON, LAMP, m, STEEL, type BridgeInput, type BridgeParts } from './desertBridges';
import { valueNoise } from './landRim';
import type { Sample } from './trackBuilder';

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PI = Math.PI, h1 = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
type V = THREE.Vector3;
const COPPER = m(0x9b5d3a, 0.42, 1), PATINA = m(0x5e8372, 0.55, 1), ICICLE = m(0xa6cbdb, 0.2, 0), SLATE = m(0x3f444c, 0.88, 2), SLATE2 = m(0x5a606a, 0.88, 2), HORN = m(0xd2c8b3, 0.5, 0), SNOW = m(0xe2e9ef, 0.82, 6), SAIL = [m(0x2f6f7c, 0.8, 3), m(0xd9d2c0, 0.84, 3)], WHITE = m(0xffffff, 0.9, 0);

/** `stone` is meant for the skin of glacier ice, `solid` for the skin of buildings */
export function iceBridges({ td, heightAt, clearLower, geometry }: BridgeInput): BridgeParts {
  const out: BridgeParts = { solid: [], stone: [] }, frost = td.def.id === 'frost', fine = geometry >= 2;
  const at = (s: Sample, lat: number, y: number) => v3(s.x + s.rx * lat, s.y + s.ramp - Math.max(-s.hw, Math.min(s.hw, lat)) * s.bank + y, s.z + s.rz * lat);
  /** a column down into the ground, thicker below, with the relief of the stuff it is made of */
  const column = (b: Body, x: number, z: number, top: number, r: number, wide: number, seed: number, mat: ReturnType<typeof m>, rough: number) => {
    const low = Math.min(heightAt(x, z), heightAt(x + r * wide, z), heightAt(x - r * wide, z), heightAt(x, z + r * wide), heightAt(x, z - r * wide)) - 3, H = top - low; if (H < 1.5) return low; const R = Math.max(4, Math.min(30, Math.round(H / (fine ? 2 : 5)))), C = fine ? 22 : 11, rows: V[][] = [];
    for (let i = 0; i <= R; i++) { const t = i / R, y = top - H * t, w = r * (1 + (wide - 1) * t ** 1.7) * (1 + 0.42 * Math.exp(-t * H / 3)); rows.push(Array.from({ length: C }, (_, k) => { const a = k / C * 2 * PI, q = w * (1 + rough * (0.36 * (valueNoise(Math.cos(a) * 2.1 + seed, Math.sin(a) * 2.1 + y / 11) - 0.5) + 0.1 * Math.cos(a * 7 + seed))); return v3(x + Math.cos(a) * q, y, z + Math.sin(a) * q); })); }
    b.sheet(rows, mat, { closed: true, edge: () => 0.15, sky: () => 0.86, shade: (i, k) => 0.9 + 0.16 * valueNoise(k * 0.9 + seed, i * 0.8) }); return low;
  };
  let no = 0;
  for (const [S, ra, rb] of bridgeRuns(td)) {
    const free = (x: number, z: number, y: number, r: number) => clearLower(x, z, y, r) && !td.paths.some(p => p.samples !== S && p.samples.some((q, k) => k % 2 === 0 && Math.abs(q.x - x) < 90 && Math.abs(q.z - z) < 90 && q.y < y + 3 && Math.hypot(q.x - x, q.z - z) < q.hw + r + 1.5));
    const near = new Map<number, boolean>(), tight = (i: number, sd: number) => { const k = i * 2 + (sd > 0 ? 1 : 0); let v = near.get(k); if (v === undefined) { const s = S[i], x = s.x + s.rx * sd * (s.hw + 1.4), z = s.z + s.rz * sd * (s.hw + 1.4), y = s.y + s.ramp; v = td.paths.some(p => p.samples !== S && p.samples.some(q => Math.abs(q.x - x) < 70 && Math.abs(q.z - z) < 70 && Math.abs(q.y - y) < 12 && Math.hypot(q.x - x, q.z - z) < q.hw + 2.6)); near.set(k, v); } return v; };
    // piers stand where the ground below is free; a span ends at each of them
    const seed = 31 + no++ * 7.3, STEP = frost ? 21 : 23, piers: number[] = [ra]; for (let i = ra + STEP; i < rb - STEP * 0.6; i++) { if (i - piers[piers.length - 1] < STEP) continue; const s = S[i], p = at(s, 0, 0); if (heightAt(p.x, p.z) < s.y - 7 && free(p.x, p.z, s.y, s.hw * 0.34)) piers.push(i); } piers.push(rb);
    /** 0 at a pier … 1 in the middle of the span */
    const swing = (i: number) => { let k = 0; while (k < piers.length - 2 && i > piers[k + 1]) k++; const a = piers[k], b = piers[k + 1]; return Math.sin(PI * Math.max(0, Math.min(1, (i - a) / Math.max(1, b - a)))); };
    const PART = 150; for (let from = ra; from < rb; from += PART) {
      const to = Math.min(rb, from + PART), solid = new Body(), stone = new Body(), list: number[] = []; for (let i = from; i < to; i += 2) list.push(i); list.push(to);
      const reach = (i: number, sd: number) => S[i].hw + (tight(i, sd) ? -0.3 : 1.25);
      if (frost) {
        /** the round of the vault: 0 left edge of the road … 1 right edge */
        const vault = (i: number, u: number, more = 0) => { const a = PI * u, w = reach(i, u < 0.5 ? -1 : 1) + more, d = 2.5 + 5.2 * (1 - swing(i)) ** 1.5; return at(S[i], -Math.cos(a) * w, 0.1 - Math.pow(Math.sin(a), 0.6) * (d + more) - (1 - Math.sin(a)) * 0.4); }, C = geometry >= 3 ? 20 : 12;
        stone.sheet(list.map(i => Array.from({ length: C }, (_, k) => { const u = k / (C - 1), e = Math.min(1, 5 * Math.min(u, 1 - u)); return vault(i, u, e * (0.9 * (valueNoise(i / 5.3 + seed, u * 7) - 0.45) + 0.35 * (valueNoise(i / 1.9, u * 19 + seed) - 0.5))); })), WHITE, { sky: k => 0.95 - 0.35 * Math.sin(PI * k / (C - 1)), shade: (i, k) => 0.86 + 0.2 * valueNoise(i / 3 + seed, k * 0.7) });
        for (let i = Math.ceil((from - ra) / 5) * 5 + ra; i <= to; i += 5) { const n = (i - ra) / 5, K = geometry >= 3 ? 16 : 10, line = Array.from({ length: K }, (_, k) => vault(i, k / (K - 1), 0.42)), s = S[i];
          solid.bar([...(tight(i, -1) ? [] : [at(s, -reach(i, -1) - 0.42, 1.35)]), ...line, ...(tight(i, 1) ? [] : [at(s, reach(i, 1) + 0.42, 1.35)])], n % 2 ? 0.34 : 0.62, 0.3, n % 6 === 4 ? PATINA : COPPER, v3(s.tx, 0, s.tz), 0.6);
          for (const sd of [-1, 1]) { if (tight(i, sd)) continue; const w = reach(i, sd) + 0.42; if (n % 2 === 0) { solid.rod(at(s, sd * w, 1.2), at(s, sd * w, 1.75), 0.2, 0.26, COPPER, 9, 1); solid.rod(at(s, sd * w, 1.75), at(s, sd * w, 2.1), 0.2, 0.17, LAMP, 9, 1); }
            for (let q = 0; q < (fine ? 4 : 2); q++) { const j = Math.min(rb, i + q), z = S[j]; if (h1(j, sd + seed) < 0.28) continue; const L = 0.7 + 3.9 * h1(j * 1.7, sd + 3) ** 2.2, p = at(z, sd * (reach(j, sd) - 0.25 - 1.3 * h1(j, 8)), -1.1 - 1.2 * h1(j, 9)); solid.rod(p, p.clone().add(v3(0, -L, 0)), 0.1 + 0.05 * L, 0.012, ICICLE, 6, 0.9); } }
        }
        for (const sd of [-1, 1]) for (const [o, y, r] of [[0.95, -0.35, 0.3], [0.7, -1.15, 0.2]] as const) { let run: V[] = []; const flush = () => { if (run.length > 2) solid.bar(run, r * 2, r * 2, r > 0.25 ? COPPER : STEEL, undefined, 0.8); run = []; }; for (const i of list) { if (tight(i, sd)) flush(); else run.push(at(S[i], sd * (reach(i, sd) + o), y)); } flush(); }
      } else {
        const chord = (i: number, l: number) => at(S[i], l * S[i].hw, -2 - 6.4 * swing(i)), deep = (i: number) => -0.85 - 0.3 * Math.sin(i * 0.4);
        solid.sheet(list.map(i => [-1, -0.62, -0.2, 0.2, 0.62, 1].map(u => at(S[i], reach(i, u) * u, -0.4 - 0.9 * (1 - u * u) + 0.06 * deep(i)))), SLATE2, { inside: false, sky: () => 0.35 });
        for (const l of [-0.56, 0.56]) { solid.bar(list.map(i => chord(i, l)), 0.95, 1.2, HORN, undefined, 0.5); solid.bar(list.map(i => at(S[i], l * S[i].hw, -1.5)), 0.7, 0.8, IRON, undefined, 0.35); }
        for (const sd of [-1, 1]) { let run: V[] = []; const flush = () => { if (run.length > 2) solid.bar(run, 0.7, 0.86, SLATE, undefined, 0.95); run = []; }; for (const i of list) { if (tight(i, sd)) flush(); else run.push(at(S[i], sd * reach(i, sd), -0.12)); } flush(); }
        for (let i = Math.ceil((from - ra) / 4) * 4 + ra; i <= to; i += 4) { const n = (i - ra) / 4, j = Math.min(rb, i + 4), s = S[i];
          for (const l of [-0.56, 0.56]) { const p = at(s, l * s.hw, -1.5), q = chord(i, l); if (p.distanceTo(q) > 1.4) { solid.rod(p, q, 0.24, 0.24, IRON, 7, 0.5); solid.rod(q.clone().add(v3(0, 0.7, 0)), q.clone().add(v3(0, -0.72, 0)), 0.62, 0.62, COPPER, 12, 0.6); if (j > i) solid.rod(p, chord(j, l), 0.11, 0.11, STEEL, 5, 0.6); } }
          solid.rod(chord(i, -0.56), chord(i, 0.56), 0.16, 0.16, STEEL, 6, 0.4);
          // a sail in every second bay, belly to the lee
          if (n % 2 === 0 && j - i >= 4) for (const sd of [-1, 1]) { const l = sd * 0.56, R = 5, Q = 5, a = (t: number) => at(S[i], l * S[i].hw, -1.9).lerp(at(S[j], l * S[j].hw, -1.9), t), b = (t: number) => chord(i, l).lerp(chord(j, l), t).add(v3(0, 0.5, 0)); if (a(0.5).distanceTo(b(0.5)) < 2) continue;
            solid.sheet(Array.from({ length: R }, (_, x) => Array.from({ length: Q }, (_, y) => { const t = 0.06 + 0.88 * x / (R - 1), u = y / (Q - 1), p = a(t).lerp(b(t), 0.06 + 0.88 * u), bag = 0.9 * Math.sin(PI * u) * Math.sin(PI * (0.1 + 0.8 * t)); return p.add(v3(s.rx * bag, 0, s.rz * bag)); })), SAIL[(n / 2 + (sd > 0 ? 1 : 0)) % 3 ? 0 : 1], { sky: () => 0.8, edge: () => 0.1 }); }
          // posts with a feather of slate that turns the wind up over the road
          if (n % 2 === 1) for (const sd of [-1, 1]) { if (tight(i, sd)) continue; const h = 1.7 + 0.9 * h1(n, sd + 4), t = v3(s.tx, 0, s.tz), w = reach(i, sd) + 0.35; solid.sheet([0, 0.35, 0.7, 1].map(u => { const c = at(s, sd * (w + 0.5 * u * u), -0.5 + (h + 0.5) * u), d = 1.15 * (1 - 0.55 * u); return [c.clone().addScaledVector(t, -d).add(v3(s.rx * 0.09, 0, s.rz * 0.09)), c.clone().addScaledVector(t, d * 0.8).add(v3(s.rx * 0.09, 0, s.rz * 0.09)), c.clone().addScaledVector(t, d * 0.8).add(v3(-s.rx * 0.09, 0, -s.rz * 0.09)), c.clone().addScaledVector(t, -d).add(v3(-s.rx * 0.09, 0, -s.rz * 0.09))]; }), n % 4 === 1 ? HORN : SLATE2, { closed: true, edge: () => 0.7, sky: () => 1 }); if (n % 4 === 3) solid.rod(at(s, sd * w, 0.1), at(s, sd * w, 0.75), 0.2, 0.2, LAMP, 9, 1); }
        }
      }
      for (const i of piers) { if (i < from || i >= to || i === ra || i === rb) continue; const s = S[i], c = at(s, 0, 0), id = seed + i;
        if (frost) { const top = c.y - 6.4, low = column(stone, c.x, c.z, top + 1.6, s.hw * 0.3, 1.5, id, WHITE, 1); for (const h of [2.2, 7.5]) { const y = top - h; if (y < low + 6) continue; const r = s.hw * 0.33 + 0.5, ring = Array.from({ length: 25 }, (_, k) => v3(c.x + Math.cos(k / 24 * 2 * PI) * r, y, c.z + Math.sin(k / 24 * 2 * PI) * r)); solid.bar(ring, 0.5, 0.9, COPPER, undefined, 0.8); }
          solid.bar([v3(c.x + s.hw * 0.36, top, c.z), v3(c.x + s.hw * 0.4, (top + low) / 2, c.z), v3(c.x + s.hw * 0.52, low + 2, c.z)], 0.5, 0.5, COPPER, undefined, 0.8); }
        else { const fork = c.y - 9.5; column(solid, c.x, c.z, fork, s.hw * 0.2, 1.7, id, SLATE, 0.8); for (const sd of [-1, 1]) for (const al of [-1.6, 1.6]) solid.rod(v3(c.x + s.tx * al * 0.6, fork - 1.2, c.z + s.tz * al * 0.6), at(s, sd * s.hw * 0.56, -2).add(v3(s.tx * al, 0, s.tz * al)), 1.25, 0.8, SLATE2, fine ? 9 : 6, 0.6); solid.bar([v3(c.x - s.tx * 3.4, fork - 0.2, c.z - s.tz * 3.4), v3(c.x + s.tx * 3.4, fork - 0.2, c.z + s.tz * 3.4)], s.hw * 0.46, 0.5, SNOW, v3(s.rx, 0, s.rz), 1); } }
      // where a bridge begins the land comes up to meet it
      for (const e of [ra, rb]) if (e >= from && (e < to || (e === rb && to === rb))) { const s = S[e]; for (const l of [-0.6, 0, 0.6]) { const p = at(s, s.hw * l, -1.6 - Math.abs(s.bank) * s.hw * 0.56); if (free(p.x, p.z, s.y, s.hw * 0.5)) column(frost ? stone : solid, p.x, p.z, p.y, s.hw * 0.4, 1.35, seed + e + l * 5, frost ? WHITE : SLATE, 0.9); } }
      if (solid.size) out.solid.push(solid.kit()); if (stone.size) out.stone.push(stone.rock());
    }
  }
  return out;
}
