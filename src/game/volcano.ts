// ===== A volcano that stands on the ground (step 2NY, 2027-01-01, issues #33 and #48) =====
// Until now the volcanoes of Mustafar and Malastare were open tubes with a level lower edge, set on the height of the land at their middle. Where the
// land fell away, that edge hung high in the air: half a mountain, and the sky below it. 175 of 753 views on Magma-Inferno showed
// one (tools/harness/rueckseiten.ts). The stream of lava was a straight glowing bar beside it.
// Here the foot of the cone follows the land on every side and ends below it. Water has cut gullies that widen downhill, the rim has a breach, and
// the lava runs in channels of its own that are part of the surface. Own design, no model outside the project.
// 2NZA (2027-01-02): it stood on the ground now, but as an even cone with a straight edge, like something put up to close a road. A mountain has a past: one flank has slid
// away and lies in hummocks at its foot, a second vent grew on another, the rim is lower on one side, the slopes differ all round, shoulders and hollows break its outline.
import * as THREE from 'three/webgpu';
import { valueNoise } from './landRim';

export interface VolcanoInput { /** middle */ x: number; z: number; /** height of the drawn land */ land: (x: number, z: number) => number; /** radius of the foot, height over the land, radius of the crater, m */ foot: number; high: number; crater: number; seed: number; /** the side the long stream runs down, radians */ way: number }
export interface Volcano { /** around the middle, heights as in the world */ rock: THREE.BufferGeometry; lava: THREE.BufferGeometry; /** mean height of the land at the foot, height of the rim */ base: number; top: number }

/** points round the cone, rings from the middle to the foot; of these in the crater */
const ROUND = 336, RINGS = 132, INNER = 16;
/** the last ring lies this far under the land */
const SUNK = 16;
/** lava over the surface it runs on, m */
const OVER = 2.4;
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** noise round a circle: no seam where the circle closes */
const ring = (a: number, f: number, along: number, seed: number) => valueNoise(Math.cos(a) * f + seed * 3.7 + 50, Math.sin(a) * f + along + seed * 9.1 + 50);
const ridge = (n: number) => 1 - Math.abs(2 * n - 1);

interface Stream { a: number; /** ends at this share of the flank */ end: number; wide: number; s: number }

/** Height of the cone over the sea at a distance `r` from its middle and a bearing `a`. */
export function volcanoHeight(v: VolcanoInput) {
  const near = Array.from({ length: 48 }, (_, k) => { const a = (k / 48) * Math.PI * 2; return v.land(v.x + Math.cos(a) * v.foot, v.z + Math.sin(a) * v.foot); });
  const base = near.reduce((s, y) => s + y, 0) / near.length;
  const streams: Stream[] = [{ a: v.way, end: 0.8, wide: 15, s: 1 }, { a: v.way + 0.62, end: 0.42, wide: 9, s: 2 }, { a: v.way - 2.1, end: 0.55, wide: 11, s: 3 }];
  /** bearing of a stream at a share of the flank: it winds */
  const course = (q: Stream, t: number) => q.a + (0.13 * Math.sin(t * 7.3 + q.s * 2.1 + v.seed) + 0.06 * Math.sin(t * 17 + q.s)) * ss(0, 0.2, t);
  /** bearings of the flank that slid, of the second vent, of the low side of the rim */
  const slid = v.way + 2.45 + 0.45 * Math.sin(v.seed * 3.1), vent = v.way - 1.2 - 0.35 * Math.sin(v.seed * 5.3), low = v.way + 1.1, off = mix(v.crater, v.foot, 0.47), vx = Math.cos(vent) * off, vz = Math.sin(vent) * off;
  const height = (r: number, a: number): number => {
    const notch = Math.exp(-((turn(a - v.way) / 0.2) ** 2)), side = Math.abs(turn(a - slid)), rim = v.high * (1 + 0.07 * (ring(a, 2.2, 0, v.seed) - 0.5) - 0.055 * (1 + Math.cos(a - low))) - 20 * notch - 0.11 * v.high * (1 - ss(0.2, 0.62, side));
    if (r < v.crater) { const q = r / v.crater; return base + rim - 46 * (1 - ss(0.3, 1, q)) * (1 - 0.25 * notch) + 5 * (ring(a, 3, q * 3, v.seed + 4) - 0.5) * ss(0.35, 0.8, q); }
    const t = Math.min(1, (r - v.crater) / (v.foot - v.crater)), body = Math.pow(1 - t, 1.62 + 0.75 * (ring(a, 1.15, 0, v.seed + 8) - 0.5));
    // gullies: few and shallow at the top, they join and deepen on the way down; a finer set between them
    const cut = 36 * ss(0.03, 0.34, t) * (1 - 0.45 * t) * ridge(ring(a + 0.05 * Math.sin(t * 6 + v.seed), 4.4, t * 1.1, v.seed + 1)) + 7 * ss(0.12, 0.5, t) * ridge(ring(a, 10.5, t * 2.6, v.seed + 2));
    // tongues of old lava lie on each other like steps
    const step = 5.5 * ss(0.1, 0.4, t) * (valueNoise(r / 46 + ring(a, 3.1, 0, v.seed + 3) * 5, ring(a, 1.7, 0, v.seed + 5) * 6) - 0.5);
    let y = rim * body - cut + step;
    // the scar: a steep head under the rim, walls on both sides, a floor full of blocks; what came down lies below it in hummocks
    const wide = 0.36 + 0.2 * t, in_ = 1 - ss(0.72, 1.06, side / wide + 0.16 * (ring(a, 7, t * 5, v.seed + 9) - 0.5)), lump = ring(a, 13, t * 9, v.seed + 11) - 0.4;
    y -= in_ * ss(0.0, 0.07, t) * (1 - ss(0.46, 0.7, t)) * (0.2 * v.high * (1 - 0.75 * t) - 15 * lump); y += (1 - ss(0.8, 1.35, side / wide)) * ss(0.56, 0.72, t) * (1 - ss(0.84, 0.98, t)) * (9 + 30 * Math.max(0, lump));
    // the second vent: a small cone on the flank with a crater of its own
    const d = Math.hypot(Math.cos(a) * r - vx, Math.sin(a) * r - vz), R = 0.2 * v.foot; if (d < R) y += 0.17 * v.high * Math.pow(1 - d / R, 1.15) - 17 * (1 - ss(0.1, 0.24, d / R));
    // shoulders and hollows as large as a third of the flank: they break the outline from every side. Ledges of old flows only here and there, never all the way round
    const mid = ss(0.06, 0.32, t) * (1 - ss(0.68, 0.88, t)); y += mid * v.high * (0.3 * (ring(a, 1.5, t * 1.7, v.seed + 14) - 0.5) + 0.13 * (ring(a, 3.6, t * 4.2, v.seed + 15) - 0.5));
    const q = (y / 24 + 3.4 * ring(a, 6.5, t * 5, v.seed + 12)) % 1, f = q < 0 ? q + 1 : q; y += 8 * (ss(0.3, 0.6, f) - f) * mid * ss(0.5, 0.66, ring(a, 4.3, t * 3.1, v.seed + 13));
    for (const q of streams) if (t < q.end + 0.05) { const off = Math.abs(turn(a - course(q, t))) * r, w = mix(q.wide, q.wide * 1.7, t); y -= 7 * (1 - ss(w * 0.55, w * 1.5, off)) * (1 - ss(q.end - 0.08, q.end + 0.05, t)); }
    // the foot: from four fifths of the way the cone goes over into the land and ends below it
    const k = ss(0.74, 1, t); if (k <= 0) return base + y;
    return mix(base + Math.max(y, -4), v.land(v.x + Math.cos(a) * r, v.z + Math.sin(a) * r) - SUNK * ss(0.86, 1, t), k);
  };
  return { height, base, streams, course };
}

export function buildVolcano(v: VolcanoInput): Volcano {
  const { height, base, streams, course } = volcanoHeight(v), pos: number[] = [], idx: number[] = [], w = ROUND + 1;
  /** rings stand closer at the rim, where the shape turns */
  const far = (j: number) => (j <= INNER ? v.crater * Math.pow(j / INNER, 0.8) : mix(v.crater, v.foot, Math.pow((j - INNER) / (RINGS - INNER), 1.12)));
  for (let j = 0; j <= RINGS; j++) { const r = far(j); for (let i = 0; i <= ROUND; i++) { const a = ((i % ROUND) / ROUND) * Math.PI * 2; pos.push(Math.cos(a) * r, height(r, a), Math.sin(a) * r); } }
  for (let j = 0; j < RINGS; j++) for (let i = 0; i < ROUND; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; if (j) idx.push(a, b, c); idx.push(b, d, c); }
  const rock = new THREE.BufferGeometry(); rock.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rock.setIndex(idx); rock.computeVertexNormals();
  const n = rock.getAttribute('normal') as THREE.BufferAttribute, s = new THREE.Vector3(), e = new THREE.Vector3(); // (the circle closes without a seam)
  for (let j = 0; j <= RINGS; j++) { const a = j * w, b = a + ROUND; s.fromBufferAttribute(n, a).add(e.fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, s.x, s.y, s.z); n.setXYZ(b, s.x, s.y, s.z); }

  // the lava: the lake in the crater, and a ribbon in every channel that grows thin where it has cooled
  const lp: number[] = [], li: number[] = [], lake = 40, lakeY = base + v.high - 46 + OVER * 1.6; lp.push(0, lakeY, 0);
  for (let i = 0; i <= lake; i++) { const a = (i / lake) * Math.PI * 2, r = v.crater * (0.44 + 0.07 * ring(a, 2.6, 0, v.seed + 6)); lp.push(Math.cos(a) * r, lakeY, Math.sin(a) * r); if (i) li.push(0, i + 1, i); }
  const LONG = 64, ACROSS = 4;
  for (const q of streams) {
    const from = lp.length / 3; for (let j = 0; j <= LONG; j++) { const t = (j / LONG) * q.end, r = mix(v.crater * 0.97, v.foot, t), a = course(q, t), half = q.wide * 0.5 * mix(0.75, 1.15, t) * (1 - ss(0.72, 1, j / LONG)) * (0.8 + 0.4 * valueNoise(j / 5, q.s * 7 + v.seed)) + 0.3; for (let i = 0; i <= ACROSS; i++) { const b = a + ((i / ACROSS - 0.5) * 2 * half) / r; lp.push(Math.cos(b) * r, height(r, b) + OVER - (i === 0 || i === ACROSS ? OVER * 0.8 : 0), Math.sin(b) * r); } }
    for (let j = 0; j < LONG; j++) for (let i = 0; i < ACROSS; i++) { const a = from + j * (ACROSS + 1) + i, b = a + 1, c = a + ACROSS + 1, d = c + 1; li.push(a, b, c, b, d, c); }
  }
  const lava = new THREE.BufferGeometry(); lava.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lava.setIndex(li); lava.computeVertexNormals();
  return { rock, lava, base, top: base + v.high };
}
