// ===== Landmarks of the side gorges in the desert (step 2KY, 2026-12-28) =====
// The three gorges had become as wide as the main road, but they were bare: five pictures taken along one of them looked alike. Now each
// has something that is found nowhere else, so that the detour is worth a look and a pilot knows how far in he is.
//   Boonta-Kessel, "Kielgasse": here the keel of the ore freighter broke. Its ribs are wedged between the walls as rows of arches, with plates left on some.
//   Mos-Espa-Arena, "Seilstege": people of the town cross the gorge on rope bridges, with lanterns under them and cloth put out to dry.
//   Dünenpass, "Klangrohre": the storm watch has hung pipes of bronze into the draught. Who hears the deep ones turns round.
// All of it is our own design. Look only: over the road nothing comes lower than CLEAR metres, the feet of the ribs stand beside it.
import * as THREE from 'three/webgpu';
import { Body, BRONZE, CLAY2, CLOTH, HULL, IRON, LAMP, m, STEEL } from './desertBridges';
import type { Sample, TrackData } from './trackBuilder';

export const CLEAR = 13;
export interface GorgeMark { name: string; geometry: THREE.BufferGeometry; x: number; z: number; /** sample of the gorge */ i: number }
export interface GorgeInput { td: TrackData; geometry: number; /** where the walls stand `y` metres above the road, left and right of its middle */ span: (s: Sample, y: number) => [number, number]; /** height of the lower of the two walls above the road */ rim: (s: Sample) => number }

type V = THREE.Vector3;
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PI = Math.PI;
const h1 = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const WOOD = m(0x6d5238, 0.86, 0), ROPE = m(0x8d7a5b, 0.95, 3), DARK = m(0x1d1814, 0.95, 0), OCHRE = m(0xc99a4a, 0.92, 3), PATINA = m(0x4f7a6c, 0.5, 1);

export function gorgeMarks({ td, geometry, span, rim }: GorgeInput): GorgeMark[] {
  const out: GorgeMark[] = [], path = td.paths.find(p => p.alt === 'gorge'), id = td.def?.id; if (!path || !['boonta', 'mosespa', 'dunepass'].includes(id)) return out;
  const S = path.samples, n = S.length, fine = geometry >= 2, round = fine ? 10 : 7;
  const walled = (i: number) => { const s = S[i]; return !!s && s.hL > 14 && s.hR > 14 && !s.roof && !s.gap && !s.bridge && !s.underpass && !s.openL && !s.openR; };
  /** the next place from `i` on where both walls reach `need` metres: what hangs between them must end in rock, not in the air */
  const seat = (i: number, need: number) => { for (let k = i; k <= i + 40; k += 2) if ([0, 2, 4].every(d => walled(k + d) && rim(S[k + d]) >= need)) return k; return -1; };
  /** a point over the road: metres to the right of its middle, metres above it */
  const at = (s: Sample, lat: number, y: number) => v3(s.x + s.rx * lat, s.y + s.ramp + y, s.z + s.rz * lat);
  const done = (name: string, b: Body, i: number) => { if (b.size) out.push({ name, geometry: b.kit(), x: S[i].x, z: S[i].z, i }); };
  const hang = (a: V, b: V, sag: number, k: number) => Array.from({ length: k + 1 }, (_, q) => { const t = q / k, p = a.clone().lerp(b, t); p.y -= sag * 4 * t * (1 - t); return p; });

  if (id === 'boonta') {
    // five groups of ribs, closer together towards the middle of the gorge
    for (let g = 0, i = 118; i < n - 130; g++) {
      const many = 4 + Math.floor(3 * h1(g, 3)), step = 6 + Math.round(2 * h1(g, 5)), b = new Body(), ribs: { s: Sample; W: number; H: number; from: number; to: number }[] = [], K = fine ? 18 : 11;
      for (let r = 0; r < many; r++) {
        const s = S[i + r * step]; if (!walled(i + r * step)) continue; const k = g * 9 + r, broke = h1(k, 7);
        ribs.push({ s, W: s.hw + 3.3, H: 24 + 6 * h1(k, 9), from: broke < 0.16 ? 0.42 : 0, to: broke > 0.8 ? 0.6 + 0.12 * h1(k, 11) : 1 });
      }
      /** a point on a rib: `t` 0 = left foot … 1 = right foot, `d` metres towards the inside */
      const on = (r: typeof ribs[0], t: number, d: number) => { const a = PI * t, c = Math.cos(a), h = Math.sin(a) ** 0.5; return at(r.s, -c * (r.W - d), h * (r.H - d) - 4.5 * (1 - Math.min(1, Math.sin(a) * 9))); };
      ribs.forEach((r, q) => {
        const T = Array.from({ length: K + 1 }, (_, k) => r.from + (r.to - r.from) * k / K), t = v3(r.s.tx, 0, r.s.tz), mat = (g * 5 + q) % 6 === 2 ? HULL[2] : IRON;
        b.bar(T.map(x => on(r, x, 0)), 0.95, 0.42, mat, t, 0.8); b.bar(T.map(x => on(r, x, 1.5)), 0.7, 0.34, mat, t, 0.55);
        for (let k = 0; k < K; k++) b.rod(on(r, T[k], k % 2 ? 0.2 : 1.4), on(r, T[k + 1], k % 2 ? 1.4 : 0.2), 0.15, 0.15, STEEL, 5, 0.6);
        // where it broke off, cables hang from the end
        for (const [end, x] of [[r.from > 0, r.from], [r.to < 1, r.to]] as const) if (end) for (let c = 0; c < 4; c++) { const p = on(r, x, 0.4 + 0.3 * c), l = Math.min(3 + 4 * h1(c, q + g), Math.max(0.4, p.y - r.s.y - r.s.ramp - CLEAR - 0.4)); b.rod(p, p.clone().add(v3(0.7 * (h1(c, 2) - 0.5), -l, 0.7 * (h1(c, 4) - 0.5))), 0.07, 0.05, IRON, 5, 0.9); }
        if (q % 2 === 0) for (const x of [0.055, 0.945]) if (x > r.from && x < r.to) { const p = on(r, x, 1.8); b.rod(p, p.clone().add(v3(0, 0.95, 0)), 0.2, 0.2, LAMP, 8, 1); b.rod(p.clone().add(v3(0, -0.16, 0)), p, 0.28, 0.28, STEEL, 8, 1); }
      });
      // what is left of the skin: plates of the freighter from rib to rib, high up more than at the walls
      for (let q = 0; q + 1 < ribs.length; q++) { const A = ribs[q], B = ribs[q + 1], lo = Math.max(A.from, B.from), hi = Math.min(A.to, B.to); for (let c = 0; c < 9; c++) {
        const t0 = c / 9 + 0.008, t1 = (c + 1) / 9 - 0.008, luck = h1(g * 31 + q * 9 + c, 13); if (t0 < lo || t1 > hi || luck < (c > 1 && c < 7 ? 0.5 : 0.72)) continue;
        const rows = [0.02, 0.35, 0.68, 0.98].map((u, r) => { const top = [t0, (t0 * 2 + t1) / 3, (t0 + t1 * 2) / 3, t1].map(t => on(A, t, -0.35 - 0.1 * h1(c + r, q)).lerp(on(B, t, -0.35 - 0.1 * h1(c + r, q + 1)), u)); return [...top, ...top.slice().reverse().map(p => p.clone().add(v3(0, -0.12, 0)))]; }), tone = 0.82 + 0.3 * luck; b.sheet(rows, HULL[Math.floor(luck * 97) % HULL.length], { closed: true, edge: (j, r) => j === 0 || j === 3 || r === 0 || r === 3 ? 0.9 : 0.2, sky: j => j < 4 ? 1 : 0.4, shade: () => tone });
      } if (h1(q, g + 17) > 0.4 && lo < 0.3 && hi > 0.3) b.bar(hang(on(A, 0.3, 1.5), on(B, 0.3, 1.5), 1.6, 8), 0.1, 0.1, IRON, undefined, 0.8); }
      done('Kielgasse', b, Math.min(n - 1, i + Math.floor(many / 2) * step)); i += many * step + 52 + Math.round(46 * h1(g, 19));
    }
  } else if (id === 'mosespa') {
    for (let g = 0, i = 112; i < n - 120; g++) {
      const y = 19 + 9 * h1(g, 5), k0 = seat(i, y + 4), skew = Math.round((h1(g, 3) - 0.5) * 16), a0 = S[k0], b0 = S[k0 + skew]; if (k0 >= 0 && walled(k0 + skew) && rim(b0) >= y + 4) {
        const b = new Body(), A = at(a0, span(a0, y)[0] - 1.2, y), B = at(b0, span(b0, y)[1] + 1.2, y + 2 * (h1(g, 7) - 0.5)), L = A.distanceTo(B), sag = L * 0.05, K = Math.round(L / 0.62), line = hang(A, B, sag, K), side = v3(-(B.z - A.z), 0, B.x - A.x).normalize();
        // planks, a few are missing
        for (let k = 1; k < K; k++) if (h1(k, g + 11) > 0.07) { const p = line[k], w = 1.02 + 0.08 * h1(k, 3), dip = 0.03 * (h1(k, 5) - 0.5); b.bar([p.clone().addScaledVector(side, -w).add(v3(0, dip, 0)), p.clone().addScaledVector(side, w).add(v3(0, -dip, 0))], 0.44, 0.09, WOOD, undefined, 0.9); }
        for (const q of [-1, 1]) {
          const foot = line.filter((_, k) => k % 4 === 0 || k === K).map(p => p.clone().addScaledVector(side, q * 1.05).add(v3(0, -0.09, 0))), hand = foot.map((p, k) => p.clone().add(v3(0, 1.2 - 0.12 * Math.sin(k * 1.9), 0)));
          b.bar(foot, 0.13, 0.13, ROPE, undefined, 0.8); b.bar(hand, 0.1, 0.1, ROPE, undefined, 1); for (let k = 1; k < foot.length - 1; k++) b.rod(foot[k], hand[k], 0.04, 0.04, ROPE, 5, 1);
          // cloth over the side
          for (let k = 2; k + 2 < hand.length; k += 3) { if (h1(k, g * 3 + q) < 0.45) continue; const drop = 2.2 + 2.4 * h1(k, g + 23), wide = 0.45 + 0.4 * h1(k, 41), mid = hand[k].clone().lerp(hand[k + 1], 0.5), top = [0, 0.25, 0.5, 0.75, 1].map(t => hand[k].clone().lerp(hand[k + 1], 0.5 + (t - 0.5) * wide).addScaledVector(side, q * 0.08)), rows = [0, 0.22, 0.45, 0.68, 0.86, 1].map((t, r) => top.map((p, j) => { const e = p.clone().lerp(mid, 0.55 * t * t); return e.setY(p.y - drop * t * (1 - 0.16 * Math.abs(j - 2) * t)).addScaledVector(side, q * (0.1 + 0.2 * t * Math.sin(j * 1.7 + r * 1.1 + k))); })); // (long strips, narrower at the foot, they stir in the draught)
            b.sheet([...rows, ...rows.slice().reverse().map(r => r.map(p => p.clone().addScaledVector(side, -q * 0.03)))], h1(k, 29) > 0.5 ? CLOTH : OCHRE, { sky: () => 1, edge: () => 0.1 }); }
        }
        // lanterns under the walk
        for (let k = 6; k < K - 4; k += 11) { const p = line[k].clone().add(v3(0, -0.15, 0)), l = 0.8 + 0.5 * h1(k, g), e = p.clone().add(v3(0, -l, 0)); b.rod(p, e, 0.03, 0.03, ROPE, 5, 1); b.rod(e.clone().add(v3(0, -0.5, 0)), e, 0.2, 0.26, LAMP, 8, 1); b.rod(e, e.clone().add(v3(0, 0.16, 0)), 0.34, 0.1, STEEL, 8, 1); }
        // a door in the rock at either end, with a sill and a hood of clay
        for (const [p, s, q] of [[A, a0, 1], [B, b0, -1]] as const) { const o = v3(s.rx * q, 0, s.rz * q), t = v3(s.tx, 0, s.tz), C = fine ? 20 : 12, ring = (r: number, d: number) => Array.from({ length: C }, (_, k) => { const w = k / C * 2 * PI; return p.clone().addScaledVector(o, d).addScaledVector(t, Math.cos(w) * r).add(v3(0, 1.35 + Math.sin(w) * r * 1.12, 0)); });
          b.sheet([ring(1.5, 0.2), ring(1.5, 2), ring(1.9, 2.35), ring(2.35, 2), ring(2.5, -0.6)], CLAY2, { closed: true, edge: () => 0.35, sky: () => 0.9 }); b.sheet([ring(1.52, 0.4), ring(0.02, 0.3)], DARK, { closed: true, sky: () => 0.3, inside: true }); b.bar([p.clone().addScaledVector(o, 1.6).addScaledVector(t, -2.6).add(v3(0, -0.35, 0)), p.clone().addScaledVector(o, 1.6).addScaledVector(t, 2.6).add(v3(0, -0.35, 0))], 3, 0.4, CLAY2, undefined, 1); for (const e of [-1, 1]) b.rod(p.clone().addScaledVector(o, 0.2).addScaledVector(t, e * 1.9).add(v3(0, -0.6, 0)), p.clone().addScaledVector(o, 2.6).addScaledVector(t, e * 2.2).add(v3(0, -0.75, 0)), 0.18, 0.15, WOOD, 6, 0.8); }
        done('Seilsteg', b, k0);
      }
      i += 82 + Math.round(66 * h1(g, 13));
    }
  } else {
    for (let g = 0, i = 116; i < n - 110; g++) {
      const y = 28 + 5 * h1(g, 3), k0 = seat(i, y + 1); if (k0 >= 0) {
        const b = new Body(), s = S[k0], w = span(s, y), A = at(s, w[0] - 1.6, y - 3), B = at(s, w[1] + 1.6, y - 3), mid = (w[0] + w[1]) / 2, half = (w[1] - w[0]) / 2 + 1.6, t = v3(s.tx, 0, s.tz), rise = (x: number) => y - 3 + 5.5 * (1 - (x / half) ** 2);
        // the yoke: a beam bent upwards from wall to wall, a second one under it, tied together
        const K = fine ? 22 : 12, up = Array.from({ length: K + 1 }, (_, k) => { const x = -half + 2 * half * k / K; return at(s, mid + x, rise(x)); }), low = up.map((p, k) => p.clone().add(v3(0, -1.5 - 0.3 * Math.sin(k * PI / K), 0)));
        b.bar(up, 0.8, 0.62, BRONZE, t, 1); b.bar(low, 0.42, 0.34, IRON, t, 0.7); for (let k = 0; k < K; k++) b.rod(k % 2 ? up[k] : low[k], k % 2 ? low[k + 1] : up[k + 1], 0.13, 0.13, BRONZE, 5, 0.8);
        for (const p of [A, B]) for (const e of [-1, 1]) b.rod(p.clone().addScaledVector(t, e * 2.6).add(v3(0, -4.5, 0)), p.clone().addScaledVector(v3(s.rx, 0, s.rz), p === A ? 5 : -5).add(v3(0, 1, 0)), 0.2, 0.2, IRON, 6, 0.7);
        // the pipes, longest where the draught is strongest: each group is tuned another way
        const many = 9 + Math.floor(5 * h1(g, 5)), wide = Math.min(half * 1.5, s.hw * 1.7); for (let k = 0; k < many; k++) {
          const x = (k / (many - 1) - 0.5) * wide, top = rise(x) - 2.6, want = 3.2 + 8.5 * Math.abs(Math.sin(k * (0.42 + 0.2 * h1(g, 7)) + g * 1.3)), L = Math.min(want, top - CLEAR - 2.1), r = 0.24 + 0.026 * L, lean = 0.05 * (h1(k, g) - 0.5), z = 1.5 * (k % 2 ? 1 : -1), p = at(s, mid + x, top).addScaledVector(t, z), q = p.clone().add(v3(lean * L, -L, lean * L * 0.6)); if (L < 2) continue; const mat = h1(k, g + 9) > 0.68 ? PATINA : BRONZE;
          b.rod(q, p, r, r, mat, round, 0.95); for (const f of [0.02, 0.5, 0.97]) { const c = q.clone().lerp(p, f); b.rod(c.clone().add(v3(0, -0.1, 0)), c.clone().add(v3(0, 0.1, 0)), r * 1.16, r * 1.16, STEEL, round, 1); }
          for (const e of [-1, 1]) b.rod(p.clone().addScaledVector(t, e * r * 0.7), at(s, mid + x, rise(x) - 1.6).addScaledVector(t, z * 0.3), 0.045, 0.045, ROPE, 5, 1);
          // a sail of sheet metal below, it carries the wind into the pipe
          const c = q.clone().add(v3(0, -0.9, 0)); b.rod(q, c, 0.035, 0.035, ROPE, 5, 1); const d = t.clone().applyAxisAngle(v3(0, 1, 0), 2.6 * h1(k, 21)), blade = [[-0.55, 0.1], [0, 0.42], [0.55, 0.1], [0, -0.75]].map(([u, h]) => c.clone().addScaledVector(d, u).add(v3(0, h, 0))), nn = v3(-d.z, 0, d.x).multiplyScalar(0.04); b.sheet([blade.map(p2 => p2.clone().add(nn)), blade.map(p2 => p2.clone().sub(nn))], mat, { closed: true, edge: () => 0.9, sky: () => 1 });
        }
        for (const x of [-0.62, 0, 0.62]) { const p = at(s, mid + x * half, rise(x * half) - 1.9); b.rod(p.clone().add(v3(0, -0.55, 0)), p, 0.2, 0.26, LAMP, 8, 1); }
        done('Klangrohre', b, k0);
      }
      i += 74 + Math.round(58 * h1(g, 13));
    }
  }
  return out;
}
