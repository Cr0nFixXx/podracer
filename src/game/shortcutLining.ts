// ===== Each shortcut of the desert is a place of its own (step 2KV, 2026-12-28) =====
// A shortcut used to be the standard tunnel, a little narrower. On the Boonta-Kessel one now flies through the ribs of a ship: frames of iron
// every ten metres, plates that hang loose between them, pipes along the whole length and lamps the salvagers have left. In the Arena it is a
// passage of clay as the town digs them: thick arches, a niche with a light in every pier, lengths of cloth high under the crown. The
// Dünenpass has no shortcut. Look only: everything keeps to the inside of the vault the physics knows and out of the way of a pod.
import * as THREE from 'three/webgpu';
import { Body, HULL } from './desertBridges';
import { TUNNEL_SHOULDER, tunnelArc, type Path, type Sample, type TrackData } from './trackBuilder';

const m = (c: number, r: number, k: number, ch?: number) => ({ c, r, k, ch }), IRON = m(0x4b4540, 0.56, 1), STEEL = m(0x807d77, 0.42, 1), BRONZE = m(0x94703f, 0.4, 1), CLAY = m(0xc4ab87, 0.93, 6), CLAY2 = m(0xa38462, 0.94, 6), LAMP = m(0xffb067, 1, 4, 0), COLD = m(0x86cfff, 1, 4, 0), CLOTHS = [m(0x9d4a30, 0.92, 3), m(0xc9b48c, 0.92, 3), m(0x4d6b64, 0.92, 3)];
const h1 = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, PI = Math.PI;

/** the roofed stretches of the shortcuts of a course: [path, first, last] */
export function shortcutRuns(td: TrackData): [Path, number, number][] {
  const out: [Path, number, number][] = []; for (const p of td.paths) { if (!p.id || p.alt || p.isCave) continue; const S = p.samples; let a = -1; for (let i = 0; i <= S.length; i++) { const on = i < S.length && S[i].roof > 0; if (on && a < 0) a = i; if (!on && a >= 0) { if (i - 1 - a >= 12) out.push([p, a, i - 1]); a = -1; } } } return out;
}

export function shortcutLining(td: TrackData, geometry: number): THREE.BufferGeometry[] {
  const id = td.def.id, out: THREE.BufferGeometry[] = []; if (id !== 'boonta' && id !== 'mosespa') return out; const K = geometry >= 2 ? 17 : 11;
  for (const [path, ra, rb] of shortcutRuns(td)) {
    const S = path.samples, b = new Body();
    /** a point on the inside of the vault: `u` 0 right foot … 1 left foot, `d` metres into the room */
    const at = (s: Sample, u: number, d: number) => { const [x, y] = tunnelArc(PI * Math.max(0.004, Math.min(0.996, u))), W = s.hw + TUNNEL_SHOULDER, l = Math.hypot(x * W, (y - 0.35) * s.roof) || 1, X = x * W - x * W / l * d, Y = y * s.roof - (y - 0.35) * s.roof / l * d; return new THREE.Vector3(s.x + s.rx * X, s.y + s.ramp - X * s.bank + Math.max(-0.4, Y), s.z + s.rz * X); };
    const arch = (s: Sample, u0: number, u1: number, d: number) => Array.from({ length: K }, (_, k) => at(s, u0 + (u1 - u0) * k / (K - 1), d)), run = (u: number, d: number, step = 3) => { const l: THREE.Vector3[] = []; for (let i = ra + 1; i < rb; i += step) l.push(at(S[i], u, d + 0.1 * Math.sin(i * 0.7))); return l; };
    if (id === 'boonta') {
      for (const [u, d, w] of [[0.16, 0.75, 0.3], [0.2, 0.7, 0.22], [0.41, 0.85, 0.42], [0.63, 0.75, 0.26], [0.84, 0.8, 0.34]] as const) b.bar(run(u, d), w, w, u === 0.41 ? BRONZE : STEEL, undefined, 0.5);
      for (let i = ra + 2, n = 0; i < rb - 1; i += 5, n++) {
        const s = S[i]; b.bar(arch(s, 0, 1, 0.5), 0.5, 0.95, n % 4 === 2 ? HULL[2] : IRON, new THREE.Vector3(s.tx, 0, s.tz), 0.45);
        if (i + 5 < rb) for (let c = 0; c < 5; c++) { // plates between two frames: some whole, some gone, some hanging by one edge
          const luck = h1(n, c + 3); if (luck < 0.38) continue; const u0 = 0.05 + c * 0.184, u1 = u0 + 0.17, e = S[i + 5], drop = luck > 0.86 && c > 0 && c < 4 ? 1.5 : 0, R = 3, Q = 4, face = (d: number) => Array.from({ length: R }, (_, a) => Array.from({ length: Q }, (_, k) => { const q = k / (Q - 1), u = u0 + (u1 - u0) * q; return at(s, u, d + drop * q).lerp(at(e, u, d + drop * q * 0.6), 0.06 + 0.88 * a / (R - 1)); })), a = face(0.2), z = face(0.34); b.sheet(a.map((r, k) => [...r, ...z[k].slice().reverse()]), HULL[Math.floor(h1(n, c + 11) * HULL.length)], { closed: true, edge: k => k === 0 || k === Q - 1 || k === Q || k === 2 * Q - 1 ? 0.95 : 0.3, sky: () => 0.45, shade: () => 0.78 + 0.35 * h1(c, n) });
        }
        if (n % 3 === 1) for (const u of [0.1, 0.9]) { const p = at(s, u, 0.95), q = at(s, u, 1.35); b.rod(p, q, 0.24, 0.17, n % 2 ? LAMP : COLD, 8, 1); }
        if (n % 5 === 3 && i + 10 < rb) { const p = at(s, 0.34, 0.9), q = at(S[i + 10], 0.52, 0.9); b.bar(Array.from({ length: 9 }, (_, k) => { const t = k / 8, r = p.clone().lerp(q, t); r.y -= 2.2 * Math.sin(PI * t); return r; }), 0.12, 0.12, IRON, undefined, 0.6); }
      }
    } else {
      for (let i = ra + 3, n = 0; i < rb - 2; i += 8, n++) {
        const s = S[i], wide = 1.25 + 0.35 * h1(n, 2); // a thick arch, rounded, wider at its feet
        const rows = Array.from({ length: K }, (_, k) => { const u = k / (K - 1), f = 1 + 0.55 * Math.abs(2 * u - 1) ** 3, w = wide * f, c = at(s, u, 0.1), q = at(s, u, 0.95 + 0.14 * Math.sin(k * 1.9 + n)), t = new THREE.Vector3(s.tx, 0, s.tz); return [c.clone().addScaledVector(t, -w), c.clone().lerp(q, 0.72).addScaledVector(t, -w * 0.86), q.clone().addScaledVector(t, -w * 0.45), q.clone().addScaledVector(t, w * 0.45), c.clone().lerp(q, 0.72).addScaledVector(t, w * 0.86), c.clone().addScaledVector(t, w)]; });
        b.sheet(rows, n % 3 === 1 ? CLAY2 : CLAY, { edge: k => k === 1 || k === 4 ? 0.5 : 0.15, sky: k => k === 0 || k === 5 ? 0.35 : 0.7, inside: false });
        for (const u of [0.075, 0.925]) { const p = at(s, u, 0.72), q = at(s, u, 1.12); b.rod(p, q, 0.36, 0.3, LAMP, 9, 1); b.bar([at(s, u - 0.02 * Math.sign(0.5 - u), 0.7), at(s, u - 0.02 * Math.sign(0.5 - u), 1.3)], 1.1, 0.13, CLAY2, new THREE.Vector3(s.tx, 0, s.tz), 0.8); }
        if (n % 2 === 0 && i + 8 < rb) { // cloth from arch to arch, high under the crown
          const e = S[i + 8], v = 0.42 + 0.16 * h1(n, 5), cloth = CLOTHS[n % 3], sail = (o: number) => Array.from({ length: 7 }, (_, a) => Array.from({ length: 5 }, (_, k) => { const t = a / 6, u = v - 0.07 + 0.14 * k / 4, p = at(s, u, 1.15).lerp(at(e, u, 1.15), t); p.y -= 1.9 * Math.sin(PI * t) + 0.25 * Math.sin(PI * k / 4) + o; return p; })); b.sheet(sail(0), cloth, { sky: () => 0.6 }); b.sheet(sail(0.04), cloth, { sky: () => 0.5, inside: true });
        }
      }
      for (const u of [0.028, 0.972]) b.bar(run(u, 0.35), 0.7, 0.5, CLAY2, undefined, 0.6); // a bench along each foot
    }
    if (b.size) out.push(b.kit());
  }
  return out;
}
