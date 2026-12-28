// ===== What people have left between the wrecks and houses of the desert (step 2KV, 2026-12-28) =====
// The parts of the kit are big shapes: a hull, a dome, a tower. Up close nobody seemed to live or work there. This adds what is a metre high:
// at a wreck a salvage camp (a tripod with a winch, plates sorted by size, a hose into the hull, gas bottles), at a house jars, a bench, a
// sun sail on poles, a water tank with its pipe, and wires with small lamps from roof to roof. It follows from `landOf` alone, stands on the
// ground that is there and keeps off every road. In the skin of the buildings, a few meshes of 300 m.
import * as THREE from 'three/webgpu';
import { Body, HULL } from './desertBridges';
import { kitPart } from './kits';
import type { TrackData } from './trackBuilder';

export interface DetailSpot { part: string; x: number; z: number; yaw: number; k: number; r: number }
export interface DetailInput { td: TrackData; spots: DetailSpot[]; heightAt: (x: number, z: number) => number; /** metres to the nearest road edge */ edgeDist: (x: number, z: number) => number; geometry: number }

const h1 = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PI = Math.PI;
const m = (c: number, r: number, k: number, ch?: number) => ({ c, r, k, ch }), IRON = m(0x4b4540, 0.56, 1), STEEL = m(0x807d77, 0.42, 1), WOOD = m(0x683f2a, 0.8, 2), CLAY = m(0xa38462, 0.94, 6), RUBBER = m(0x2b2622, 0.9, 0), LAMP = m(0xffb067, 1, 4, 0), CLOTHS = [m(0x9d4a30, 0.92, 3), m(0xc9b48c, 0.92, 3), m(0x4d6b64, 0.92, 3)];
const HOUSES = ['kuppel_a', 'kuppel_b', 'block_a', 'block_b', 'turm'], WRECKS = ['heck', 'bug', 'schrott', 'pflug', 'glocke'];

export function desertDetail({ spots, heightAt, edgeDist, geometry }: DetailInput): THREE.BufferGeometry[] {
  const cells = new Map<string, Body>(), fine = geometry >= 2 ? 1 : 0, N = fine ? 10 : 7, at = (x: number, z: number) => { const k = `${Math.round(x / 300)},${Math.round(z / 300)}`; let b = cells.get(k); if (!b) cells.set(k, b = new Body()); return b; };
  /** a turned shape on the ground: pairs of radius and height */
  const turned = (b: Body, x: number, y: number, z: number, prof: [number, number][], mat: Parameters<Body['sheet']>[1], n = N) => b.sheet(prof.map(([r, h]) => Array.from({ length: n }, (_, k) => v3(x + Math.cos(k / n * 2 * PI) * r, y + h, z + Math.sin(k / n * 2 * PI) * r))), mat, { closed: true, edge: () => 0.35, sky: () => 0.85 });
  const box = (b: Body, x: number, y: number, z: number, yaw: number, w: number, h: number, d: number, mat: Parameters<Body['sheet']>[1]) => b.bar([v3(x - Math.sin(yaw) * d / 2, y, z - Math.cos(yaw) * d / 2), v3(x + Math.sin(yaw) * d / 2, y, z + Math.cos(yaw) * d / 2)], w, h, mat, undefined, 0.8);
  const homes: { x: number; y: number; z: number }[] = [];
  spots.forEach((s, n) => {
    const K = kitPart(s.part), house = HOUSES.includes(s.part), wreck = WRECKS.includes(s.part); if (!house && !wreck) return;
    const foot = K ? Math.max(K.size.x, 3) * s.k : s.r * 0.6, high = K ? K.size.y * s.k : 8, b = at(s.x, s.z);
    /** a free place beside it, `a` radians round, `d` metres from its wall */
    const place = (a: number, d: number) => { const q = s.yaw + a, x = s.x + Math.sin(q) * (Math.min(foot, s.r) + d), z = s.z + Math.cos(q) * (Math.min(foot, s.r) + d); return edgeDist(x, z) < 3 ? null : { x, z, y: heightAt(x, z), q }; };
    if (house) {
      const top = heightAt(s.x, s.z) + high; if (high < 26) homes.push({ x: s.x, y: top - 0.6, z: s.z });
      { const p = place((h1(n, 1) - 0.5) * 1.6, 1.2); if (p) for (let k = 0, c = 2 + Math.floor(4 * h1(n, 2)); k < c; k++) { const x = p.x + (h1(n, k + 3) - 0.5) * 3, z = p.z + (h1(n, k + 9) - 0.5) * 3, q = 0.34 + 0.3 * h1(n, k + 5); turned(b, x, heightAt(x, z) - 0.08, z, [[0.02, 0], [q * 0.7, 0.02], [q, q * 0.9], [q * 0.92, q * 1.7], [q * 0.42, q * 2.3], [q * 0.52, q * 2.5], [0.02, q * 2.42]], k % 3 ? CLAY : m(0x7a4a33, 0.9, 6)); } }
      if (h1(n, 14) > 0.35) { const p = place(0.9 + h1(n, 15) * 1.2, 2.6); if (p) { // a sail on four poles, no two the same height
        const c = [[-2.1, -1.6], [2.1, -1.6], [2.1, 1.6], [-2.1, 1.6]].map(([u, w], k) => { const x = p.x + Math.cos(p.q) * u + Math.sin(p.q) * w, z = p.z - Math.sin(p.q) * u + Math.cos(p.q) * w, y = heightAt(x, z), h = 2.5 + 0.9 * h1(n, k + 20); b.rod(v3(x, y - 0.3, z), v3(x, y + h, z), 0.075, 0.055, WOOD, 6); return v3(x, y + h - 0.05, z); });
        const R = 6, rows = Array.from({ length: R }, (_, i) => Array.from({ length: R }, (_, j) => { const u = i / (R - 1), w = j / (R - 1), q = c[0].clone().lerp(c[1], u).lerp(c[3].clone().lerp(c[2], u), w); q.y -= 0.7 * Math.sin(PI * u) * Math.sin(PI * w); return q; })), cloth = CLOTHS[Math.floor(h1(n, 25) * 3)]; b.sheet(rows, cloth, { sky: () => 0.95 }); b.sheet(rows.map(r => r.map(q => q.clone().setY(q.y - 0.035))), cloth, { sky: () => 0.4, inside: true });
        box(b, p.x, heightAt(p.x, p.z) + 0.42, p.z, p.q, 0.5, 0.09, 2.1, WOOD); for (const u of [-0.8, 0.8]) { const x = p.x + Math.sin(p.q) * u, z = p.z + Math.cos(p.q) * u; box(b, x, heightAt(x, z) + 0.17, z, p.q, 0.42, 0.44, 0.14, WOOD); } } }
      if (h1(n, 30) > 0.45) { const p = place(-1.3 - h1(n, 31), 1.7); if (p) { // a tank on legs, its pipe goes into the wall
        const y = p.y + 2.1, r = 0.95; for (let k = 0; k < 3; k++) { const a = k / 3 * 2 * PI; b.rod(v3(p.x + Math.cos(a) * 0.95, p.y - 0.3, p.z + Math.sin(a) * 0.95), v3(p.x + Math.cos(a) * 0.72, y + 0.1, p.z + Math.sin(a) * 0.72), 0.07, 0.07, IRON, 5); } turned(b, p.x, y, p.z, [[0.03, -0.28], [r * 0.7, -0.16], [r, 0.12], [r, 1.75], [r * 0.72, 2.02], [0.2, 2.12], [0.2, 2.3], [0.03, 2.32]], HULL[Math.floor(h1(n, 33) * HULL.length)], N + 3); for (const h of [0.4, 1.5]) turned(b, p.x, y + h, p.z, [[r + 0.01, -0.05], [r + 0.06, -0.04], [r + 0.06, 0.04], [r + 0.01, 0.05]], STEEL, N + 3);
        b.bar([v3(p.x, y - 0.25, p.z), v3(p.x, y - 0.75, p.z), v3((p.x * 2 + s.x) / 3, y - 0.8, (p.z * 2 + s.z) / 3), v3((p.x + s.x) / 2, y - 0.7, (p.z + s.z) / 2)], 0.13, 0.13, STEEL); } }
      if (h1(n, 40) > 0.4) { const w = h1(n, 41) * 2 * PI, r = Math.min(foot, s.r) * 0.24, x = s.x + Math.cos(w) * r, z = s.z + Math.sin(w) * r, h = 2.6 + 3.2 * h1(n, 42); b.rod(v3(x, top - 1.6, z), v3(x, top + h, z), 0.07, 0.03, IRON, 5); for (let k = 0; k < 3; k++) { const y = top + h * (0.55 + 0.16 * k), q = 0.95 - 0.24 * k; box(b, x, y, z, w + k * 0.5, 0.05, 0.05, q * 2, STEEL); } }
    } else {
      const p = place((h1(n, 50) - 0.5) * 2.2, 2.4 + 2 * h1(n, 51)); if (!p) return;
      // three legs, a pulley, the rope on its way into the wreck
      const head = v3(p.x, p.y + 4.6, p.z); for (let k = 0; k < 3; k++) { const a = p.q + k / 3 * 2 * PI + 0.4, x = p.x + Math.cos(a) * 1.75, z = p.z + Math.sin(a) * 1.75; b.rod(v3(x, heightAt(x, z) - 0.25, z), head.clone().add(v3(Math.cos(a) * 0.08, 0.1, Math.sin(a) * 0.08)), 0.1, 0.07, k ? STEEL : IRON, 6); } turned(b, head.x, head.y - 0.65, head.z, [[0.05, -0.2], [0.24, -0.16], [0.24, 0.16], [0.05, 0.2]], IRON); b.bar([head.clone().add(v3(0, -0.5, 0)), v3((p.x * 2 + s.x) / 3, p.y + 3.1, (p.z * 2 + s.z) / 3), v3((p.x + s.x) / 2, p.y + 2.9, (p.z + s.z) / 2)], 0.06, 0.06, RUBBER);
      for (let k = 0, c = 2 + Math.floor(3 * h1(n, 55)); k < c; k++) { const a = p.q + 1.2 + k * 1.05, d = 2.7 + 1.3 * h1(n, k + 56), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (edgeDist(x, z) < 2.5) continue; const y = heightAt(x, z), yaw = h1(n, k + 60) * PI, many = 2 + Math.floor(4 * h1(n, k + 63)); for (let q = 0; q < many; q++) box(b, x + (h1(q, n) - 0.5) * 0.3, y + 0.07 + q * 0.17, z + (h1(q, n + 4) - 0.5) * 0.3, yaw + (h1(q, n + 7) - 0.5) * 0.35, 1.5 + 0.7 * h1(k, q), 0.11, 2.1 + 0.8 * h1(q, k + 3), HULL[(q + k + n) % HULL.length]); }
      { const a = p.q - 1.1, x = p.x + Math.sin(a) * 2.6, z = p.z + Math.cos(a) * 2.6; if (edgeDist(x, z) > 2.5) { const y = heightAt(x, z); for (const u of [-0.24, 0.24]) turned(b, x + u, y - 0.06, z, [[0.03, 0], [0.19, 0.02], [0.2, 1.15], [0.12, 1.36], [0.06, 1.42], [0.06, 1.55], [0.02, 1.56]], u > 0 ? HULL[2] : HULL[3]); b.bar([v3(x, y + 1.45, z), v3(x + 0.3, y + 0.35, z + 0.7), v3((x + p.x) / 2, heightAt((x + p.x) / 2, (z + p.z) / 2) + 0.07, (z + p.z) / 2), v3((p.x + s.x) / 2, heightAt((p.x + s.x) / 2, (p.z + s.z) / 2) + 0.5, (p.z + s.z) / 2)], 0.09, 0.09, RUBBER); } }
      { const a = p.q + 0.55, x = p.x + Math.sin(a) * 3.6, z = p.z + Math.cos(a) * 3.6; if (edgeDist(x, z) > 2.5) { const y = heightAt(x, z); b.rod(v3(x, y - 0.3, z), v3(x, y + 2.9, z), 0.055, 0.045, IRON, 6); turned(b, x, y + 2.95, z, [[0.03, -0.16], [0.17, -0.12], [0.19, 0.06], [0.03, 0.16]], LAMP); } }
    }
  });
  // wires from roof to roof, each with a few small lamps; none crosses a road
  const wired = new Set<number>(); homes.forEach((a, i) => { let best = -1, near = 58; homes.forEach((q, j) => { const d = Math.hypot(q.x - a.x, q.z - a.z); if (j > i && d < near && d > 9 && !wired.has(i * 1000 + j)) { near = d; best = j; } }); if (best < 0) return; const e = homes[best]; for (let t = 0; t <= 1; t += 0.1) if (edgeDist(a.x + (e.x - a.x) * t, a.z + (e.z - a.z) * t) < 1.5) return; wired.add(i * 1000 + best);
    const b = at(a.x, a.z), line = Array.from({ length: 12 }, (_, k) => { const t = k / 11; return v3(a.x + (e.x - a.x) * t, a.y + (e.y - a.y) * t - near * 0.075 * Math.sin(PI * t), a.z + (e.z - a.z) * t); }); b.bar(line, 0.045, 0.045, RUBBER, undefined, 1); for (const k of [2, 4, 6, 8, 10]) turned(b, line[k].x, line[k].y - 0.2, line[k].z, [[0.02, -0.13], [0.1, -0.08], [0.11, 0.05], [0.02, 0.13]], LAMP, 6); });
  return [...cells.values()].filter(b => b.size).map(b => b.kit());
}
