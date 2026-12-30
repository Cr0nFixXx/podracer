// ===== Rennauge: the camera probes of the race (plan step 2J) =====
// A hooded lens on a slim barrel, three swept fins behind it, a ring to carry it by. Each probe guards a stretch of some 180 m, outside the
// edge of the road and above it. It drifts there until a pod comes, runs along with it, keeps it in the lens and goes back to its place.
// Its way is laid once and checked against every road, the ground and whatever stands there (unit.ts, "life: camera probes …").
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { dice } from './buildings';
import { overStream } from './riverRun';
import type { TrackData } from './trackBuilder';
import type { PodPos } from './wildlife';
import { wornSkin } from './wornSkin';

type P3 = { x: number; y: number; z: number };
export interface EyeWay { i: number; side: number; pts: P3[] }
/** half a stretch in samples and the step between two points of its way · free space to every road edge, above the road and above the ground (m) */
const HALF = 45, STEP = 5; export const EYE_KEEP = 7, EYE_UP = 7, EYE_GROUND = 4.5;
const SEEN = 260, FAST = 74, APART = 220;

export function eyeWays(td: TrackData, heightAt: (x: number, z: number) => number, edgeDist: (x: number, z: number) => number, taken: { x: number; z: number; r: number }[], detail: number, seed: number): EyeWay[] {
  const S = td.main.samples, N = S.length, roll = dice(seed), want = Math.round(Math.min(10, Math.max(4, N / 420)) * Math.min(1, 0.4 + detail * 0.6)), out: EyeWay[] = [];
  const wet = overStream(td), near = (a: number, b: number) => { const d = Math.abs(a - b); return td.main.closed ? Math.min(d, N - d) : d; };
  for (let t = 0; t < 900 && out.length < want; t++) {
    // (the first one at the start line, where everybody looks)
    const i = t < 40 ? (td.startIdx + 30 + t * 3) % N : Math.floor(roll() * N), side = roll() < 0.5 ? -1 : 1, off = 9 + roll() * 4, up = EYE_UP + 1.5 + roll() * 4;
    if (out.some(o => near(o.i, i) < APART) || (!td.main.closed && (i < HALF + 4 || i > N - HALF - 5))) continue;
    const pts: P3[] = []; let ok = true, top = -1e9;
    for (let k = -HALF; k <= HALF && ok; k += STEP) {
      const s = S[((i + k) % N + N) % N], x = s.x + s.rx * side * (s.hw + off), z = s.z + s.rz * side * (s.hw + off), g = heightAt(x, z);
      if (s.roof > 0 || s.gap || s.zeroG || s.bridge || s.underpass || s.ramp > 0 || (side > 0 ? s.hR : s.hL) > 14 || edgeDist(x, z) < EYE_KEEP || wet(x, z, 4) || taken.some(o => (o.x - x) ** 2 + (o.z - z) ** 2 < (o.r + 2.2) ** 2)) ok = false;
      const y = Math.max(s.y + up, g + EYE_GROUND + 1); if (y > s.y + 24) ok = false; top = Math.max(top, y); pts.push({ x, y, z });
    }
    if (!ok) continue;
    // (another stretch or a shortcut may run higher beside this one: above that road too)
    for (const p of pts) { for (const path of td.paths) for (let k = 0; k < path.samples.length; k += 3) { const s = path.samples[k], d = (s.x - p.x) ** 2 + (s.z - p.z) ** 2; if (d < (s.hw + 26) ** 2) p.y = Math.max(p.y, s.y + s.ramp + EYE_UP + 0.5); } if (p.y > S[i].y + 30) ok = false; }
    if (!ok) continue;
    for (let r = 0; r < 3; r++) pts.forEach((p, k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)]; p.y = Math.max(p.y, (a.y + b.y) / 2); }); // (it does not hop over a rock, it rises before it)
    out.push({ i, side, pts });
  }
  return out;
}

const paint = (g: THREE.BufferGeometry, c: string, flat = false) => { const f = g.index ? g.toNonIndexed() : g; f.deleteAttribute('uv'); if (flat) f.computeVertexNormals(); const k = new THREE.Color(c), a = new Float32Array(f.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = k.r; a[i + 1] = k.g; a[i + 2] = k.b; } f.setAttribute('color', new THREE.BufferAttribute(a, 3)); return f; };
/** nose = the lens, towards +z; 2.4 m long */
export function eyeModel(): { body: THREE.BufferGeometry; glow: THREE.BufferGeometry } {
  const rod = (r0: number, r1: number, l: number, z: number, seg = 18) => new THREE.CylinderGeometry(r0, r1, l, seg).rotateX(Math.PI / 2).translate(0, 0, z), body: THREE.BufferGeometry[] = [], glow: THREE.BufferGeometry[] = [];
  body.push(paint(rod(0.34, 0.3, 0.7, 0.35), '#d5d0c4'), paint(rod(0.3, 0.13, 0.85, -0.42), '#d5d0c4'), paint(rod(0.13, 0.05, 0.4, -1.03), '#2b2f33'), paint(rod(0.355, 0.355, 0.09, 0.12), '#b84a26'));
  body.push(paint(new THREE.CylinderGeometry(0.46, 0.35, 0.46, 20, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.9), '#24282c'), paint(new THREE.CylinderGeometry(0.44, 0.34, 0.46, 20, 1, true).scale(-1, 1, 1).rotateX(Math.PI / 2).translate(0, 0, 0.9), '#15181b'), paint(new THREE.SphereGeometry(0.31, 18, 8, 0, Math.PI * 2, 0, 1.1).rotateX(Math.PI / 2).translate(0, 0, 0.5), '#1d3a4a'));
  body.push(paint(new THREE.TorusGeometry(0.62, 0.045, 6, 26).translate(0, 0, 0.12), '#2b2f33'));
  for (let k = 0; k < 3; k++) {
    const turn = (g: THREE.BufferGeometry) => g.rotateZ((k / 3) * Math.PI * 2), fin = new THREE.BufferGeometry(), w = 0.035, out: [number, number][] = [[0.16, -0.25], [0.16, -0.95], [0.78, -1.45], [0.92, -1.2]], v: number[] = [];
    const face = (x: number, f: boolean) => { const q = out.map(([y, z]) => [x, y, z]), o = f ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; for (const j of o) v.push(...q[j]); }; face(w, false); face(-w, true); for (let j = 0; j < 4; j++) { const a = out[j], b = out[(j + 1) % 4]; v.push(-w, ...a, w, ...a, w, ...b, -w, ...a, w, ...b, -w, ...b); }
    fin.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); body.push(paint(turn(fin), '#b84a26', true), paint(turn(new THREE.BoxGeometry(0.07, 0.34, 0.07).translate(0, 0.46, 0.12)), '#2b2f33'), paint(turn(rod(0.07, 0.09, 0.3, -1.34, 8).translate(0, 0.84, 0)), '#2b2f33'));
    glow.push(turn(new THREE.CircleGeometry(0.075, 10).rotateY(Math.PI).translate(0, 0.84, -1.5)));
  }
  glow.push(new THREE.BoxGeometry(0.12, 0.07, 0.12).translate(0, 0.38, 0.45)); // (the lamp that says: recording)
  const all = (l: THREE.BufferGeometry[]) => { const n = l.map(g => { const f = g.index ? g.toNonIndexed() : g; f.deleteAttribute('uv'); return f; }), o = mergeGeometries(n)!; n.forEach(g => g.dispose()); return o; };
  return { body: all(body), glow: all(glow) };
}

export class RaceEyes {
  readonly group = new THREE.Group(); readonly ways: EyeWay[]; readonly at: { u: number; v: number; dir: THREE.Vector3; pos: THREE.Vector3; sees: boolean }[]; private readonly body?: THREE.InstancedMesh; private readonly glow?: THREE.InstancedMesh; private last = -1;
  constructor(ways: EyeWay[], disp: { dispose: () => void }[]) {
    this.ways = ways; this.group.name = 'Rennaugen'; const mid = (HALF / STEP);
    this.at = ways.map(w => ({ u: mid, v: 0, dir: new THREE.Vector3(0, -0.3, 1), pos: new THREE.Vector3(w.pts[mid].x, w.pts[mid].y, w.pts[mid].z), sees: false })); if (!ways.length) return;
    const m = eyeModel(), skin = wornSkin(2.2, 0.35, 0.45), light = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff5a3a').multiplyScalar(2) }), mk = (g: THREE.BufferGeometry, mat: THREE.Material, name: string) => { const im = new THREE.InstancedMesh(g, mat, ways.length); im.name = name; im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.group.add(im); disp.push(g, mat, im); return im; };
    this.body = mk(m.body, skin, 'Rennauge'); this.glow = mk(m.glow, light, 'Rennauge Licht'); this.body.castShadow = true; this.update(0);
  }
  update(t: number, pods?: PodPos[]) {
    if (!this.body || !this.glow) return; const dt = this.last < 0 ? 0 : Math.min(0.1, Math.max(0, t - this.last)); this.last = t;
    const m = new THREE.Matrix4(), look = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), x = new THREE.Vector3(), y = new THREE.Vector3();
    this.ways.forEach((w, k) => {
      const a = this.at[k], n = w.pts.length - 1, home = w.pts[n / 2]; let best = SEEN * SEEN, pod: PodPos | undefined;
      if (pods) for (const p of pods) if (!(p.dead > 0)) { const d = (p.pos.x - home.x) ** 2 + (p.pos.z - home.z) ** 2; if (d < best) { best = d; pod = p; } }
      let to = n / 2 + Math.sin(t * 0.21 + k * 1.9) * 1.6; a.sees = !!pod;
      if (pod) { let j = 0, d = 1e18; for (let q = 0; q <= n; q++) { const e = (pod.pos.x - w.pts[q].x) ** 2 + (pod.pos.z - w.pts[q].z) ** 2; if (e < d) { d = e; j = q; } } to = j; } // (level with the pod as long as its stretch goes)
      // a spring on the way, no faster than it can fly
      const lim = FAST / (STEP * 2), want = Math.max(-lim, Math.min(lim, (to - a.u) * 3.2)); a.v += (want - a.v) * Math.min(1, dt * 5); a.u = Math.max(0, Math.min(n, a.u + a.v * dt));
      const i = Math.min(n - 1, Math.floor(a.u)), f = a.u - i, p = w.pts[i], q = w.pts[i + 1]; a.pos.set(p.x + (q.x - p.x) * f, p.y + (q.y - p.y) * f + Math.sin(t * 1.3 + k) * 0.12, p.z + (q.z - p.z) * f);
      if (pod) look.copy(pod.pos).sub(a.pos).normalize(); else look.set(w.pts[n].x - w.pts[0].x, 0, w.pts[n].z - w.pts[0].z).normalize().multiplyScalar(Math.sin(t * 0.17 + k * 2.3) > 0 ? 1 : -1).setY(-0.22).normalize();
      a.dir.lerp(look, dt ? Math.min(1, dt * (pod ? 9 : 1.3)) : 1).normalize(); if (!Number.isFinite(a.dir.x)) a.dir.copy(look);
      x.crossVectors(up, a.dir).normalize(); y.crossVectors(a.dir, x); const s = 1.35; m.set(x.x * s, y.x * s, a.dir.x * s, a.pos.x, x.y * s, y.y * s, a.dir.y * s, a.pos.y, x.z * s, y.z * s, a.dir.z * s, a.pos.z, 0, 0, 0, 1);
      this.body!.setMatrixAt(k, m); this.glow!.setMatrixAt(k, m);
    });
    this.body.instanceMatrix.needsUpdate = this.glow.instanceMatrix.needsUpdate = true;
  }
}
