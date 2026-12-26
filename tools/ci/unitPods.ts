// ===== Unit checks of part 3 (pods) =====
// A file of its own (2026-12-26): two agents work side by side, and both would add their tests at the end of unit.ts. That file calls
// `podTests` once and counts the results. New checks of part 3 belong here, checks of part 2 stay in unit.ts.
import { readdirSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { PODS } from '../../src/game/data';
import { KIND, MAT, MB, hinge, type Surf } from '../../src/game/forge';

export interface Bench {
  test(name: string, fn: () => void): void; ok(v: unknown, msg?: string): void; eq(a: unknown, b: unknown, msg?: string): void;
  throws(fn: () => void, re: RegExp): void;
}

/** as on 2026-12-26: saved profiles, online rooms and the order of the garage count on it. New racers go to the end. */
const ORDER = 'aurora brute gasvaro bomquad mavik rattis aldo teemo elana odo cyclone halo manta volt kestrel vanta codex vesper bastion gpt01 silex nautil vortex khepra helix cinder'.split(' ');

/** Vorzeichenbehaftetes Volumen eines indizierten Netzes: positiv, wenn alle Dreiecke nach außen zeigen. */
function volume(g: THREE.BufferGeometry): number {
  const p = g.attributes.position as THREE.BufferAttribute, ix = g.index!;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let v = 0;
  for (let i = 0; i < ix.count; i += 3) {
    a.fromBufferAttribute(p, ix.getX(i)); b.fromBufferAttribute(p, ix.getX(i + 1)); c.fromBufferAttribute(p, ix.getX(i + 2));
    v += a.dot(b.clone().cross(c)) / 6;
  }
  return v;
}
const size = (g: THREE.BufferGeometry) => g.boundingBox!.getSize(new THREE.Vector3());
/** Rechtecktafel in der XY-Ebene, u = x in Metern, v = y in Metern. */
const flat = (w: number, h: number): Surf => (u, v, o) => { o.set(u * w, v * h, 0); };

export function podTests({ test, ok, eq }: Bench) {
  test('pods: the 26 racers keep their ids and their order', () => {
    eq(PODS.slice(0, ORDER.length).map(p => p.id), ORDER, 'ids:');
  });

  // ---- 3A: Pod-Schmiede ----
  test('pods: forge stays free of browser code (three, never three/webgpu)', () => {
    const dir = 'src/game/forge';
    const files = readdirSync(dir).filter(f => f.endsWith('.ts'));
    ok(files.length >= 4, 'forge files: ' + files.join(','));
    for (const f of files) {
      // Kommentare dürfen die Begriffe nennen, der Code nicht
      const src = readFileSync(`${dir}/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      ok(!/three\/webgpu|from ['"]three\/examples|\bdocument\.|\bwindow\./.test(src), `${f} imports browser code`);
    }
  });

  test('pods: forge box is closed, outward and has the right size', () => {
    const g = new MB(1).use(MAT.steel).box(0.4, 0.2, 0.1, 0.008, 2).build();
    const s = size(g), vol = volume(g);
    ok(Math.abs(s.x - 0.4) < 1e-4 && Math.abs(s.y - 0.2) < 1e-4 && Math.abs(s.z - 0.1) < 1e-4, `bbox ${s.x},${s.y},${s.z}`);
    ok(vol > 0, 'windings point inwards (volume ' + vol + ')');
    ok(Math.abs(vol / (0.4 * 0.2 * 0.1) - 1) < 0.03, 'volume ' + vol);
  });

  test('pods: forge lathe and torus wind outward', () => {
    const cyl = new MB(1).use(MAT.steel).cyl(0.05, -0.1, 0.1, 32, 0.004).build();
    ok(volume(cyl) > 0, 'cylinder volume ' + volume(cyl));
    ok(Math.abs(volume(cyl) / (Math.PI * 0.05 * 0.05 * 0.2) - 1) < 0.05, 'cylinder ' + volume(cyl));
    const tor = new MB(1).use(MAT.steel).torus(0.3, 0.03, 0, 64, 12).build();
    const want = 2 * Math.PI * Math.PI * 0.3 * 0.03 * 0.03;
    ok(volume(tor) > 0 && Math.abs(volume(tor) / want - 1) < 0.06, 'torus ' + volume(tor) + ' vs ' + want);
  });

  test('pods: forge panel has metric uvs and carries edge, cavity, heat and material masks', () => {
    const mb = new MB(1).use(MAT.steel, 0, 0);
    mb.panel(flat(1, 0.5), 0, 1, 0, 1, {
      th: 0.03, bev: 0.007, rad: 0.03, back: true,
      feat: [{ k: 'sink', x0: 0.2, x1: 0.5, y0: 0.2, y1: 0.7, d: 0.004 }, { k: 'louver', x0: 0.6, x1: 0.9, y0: 0.2, y1: 0.8, d: 0.005, n: 5 }],
      heat: () => 1, seed: 0,
    });
    const g = mb.build(), p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
    const mk = g.attributes.mask as THREE.BufferAttribute, ix = g.index!;
    // Dreiecke der Oberseite (Normale +Z, über der halben Dicke): UV-Fläche = Weltfläche
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), ratios: number[] = [];
    for (let i = 0; i < ix.count; i += 3) {
      const [a, b, c] = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)];
      A.fromBufferAttribute(p, a); B.fromBufferAttribute(p, b); C.fromBufferAttribute(p, c);
      const n = B.clone().sub(A).cross(C.clone().sub(A)), area = n.length() / 2;
      if (area < 1e-9 || n.normalize().z < 0.999 || Math.min(A.z, B.z, C.z) < 0.02) continue;
      const u0 = [uv.getX(a), uv.getY(a)], u1 = [uv.getX(b), uv.getY(b)], u2 = [uv.getX(c), uv.getY(c)];
      const ua = Math.abs((u1[0] - u0[0]) * (u2[1] - u0[1]) - (u2[0] - u0[0]) * (u1[1] - u0[1])) / 2;
      ratios.push(ua / area);
    }
    ok(ratios.length > 200, 'top triangles ' + ratios.length);
    ratios.sort((x, y) => x - y);
    const med = ratios[ratios.length >> 1];
    ok(Math.abs(med - 1) < 0.03, 'uv area / world area = ' + med);
    let edge = 0, cav = 0, heat = 0, kind = 0;
    for (let i = 0; i < mk.count; i++) { edge = Math.max(edge, mk.getX(i)); cav = Math.max(cav, mk.getY(i)); heat = Math.max(heat, mk.getZ(i)); kind = Math.max(kind, mk.getW(i)); }
    ok(edge > 0.7, 'edge mask ' + edge);
    ok(cav > 0.3, 'cavity mask ' + cav);
    ok(heat > 0.99, 'heat mask ' + heat);
    ok(Math.abs(kind - KIND.metal / 8) < 0.01, 'material mask ' + kind);
  });

  test('pods: forge tube keeps length and radius, pipe adds bends', () => {
    const t = new MB(1).use(MAT.rubber).tube([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.5, 0, 0), new THREE.Vector3(1, 0, 0)], 0.02, 12).build();
    const s = size(t);
    ok(Math.abs(s.x - 1.0) < 0.03, 'tube length ' + s.x);
    ok(Math.abs(s.y - 0.04) < 0.002 && Math.abs(s.z - 0.04) < 0.002, 'tube width ' + s.y + ',' + s.z);
    ok(volume(t) > 0, 'tube winds inward');
    const pp = new MB(1).use(MAT.steel).pipe([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.4, 0, 0), new THREE.Vector3(0.4, 0.4, 0)], 0.015, 0.08, MAT.brass).build();
    const ps = size(pp);
    ok(ps.x > 0.4 && ps.x < 0.45 && ps.y > 0.4 && ps.y < 0.45, 'pipe bbox ' + ps.x + ',' + ps.y);
  });

  test('pods: forge hinge reports pivot and axes and fits its length', () => {
    const mb = new MB(1);
    const h = hinge(mb, { len: 0.2, open: Math.PI });
    const g = mb.build(), s = size(g);
    ok(s.x >= 0.2 && s.x < 0.215, 'hinge length ' + s.x);
    ok(h.axis.distanceTo(new THREE.Vector3(1, 0, 0)) < 1e-6, 'axis');
    ok(h.leafA.distanceTo(new THREE.Vector3(0, 0, 1)) < 1e-6, 'leaf A');
    ok(h.leafB.distanceTo(new THREE.Vector3(0, 0, -1)) < 1e-6, 'leaf B flat opposite');
    ok(g.boundingBox!.max.z > 0.04 && g.boundingBox!.min.z < -0.04, 'both leaves present');
    const closed = new MB(1);
    hinge(closed, { len: 0.2, open: 0 });
    ok(closed.build().boundingBox!.min.z > -0.02, 'closed hinge keeps both leaves on one side');
    // Das Scharnier folgt der Matrix des Aufrufers
    const moved = new MB(1);
    moved.at(1, 2, 3, 0, 0, 0);
    const hp = hinge(moved, { len: 0.1 });
    ok(hp.pivot.distanceTo(new THREE.Vector3(1, 2, 3)) < 1e-6, 'pivot follows the caller matrix');
  });

  test('pods: forge output is finite, indexed correctly and reproducible', () => {
    const make = () => {
      const mb = new MB(1).use(MAT.titan, 0.2, 0.1);
      mb.panel(flat(0.6, 0.4), 0, 1, 0, 1, { th: 0.02, back: true, feat: [{ k: 'groove', x0: 0.1, x1: 0.9, y0: 0.4, y1: 0.6, d: 0.003, w: 0.01 }] });
      hinge(mb, { len: 0.15 });
      mb.use(MAT.steel).boltRing(0.1, 0, 8, 0.008);
      return mb.build();
    };
    const a = make(), b = make();
    for (const name of ['position', 'normal', 'uv', 'tint', 'mask']) {
      const arr = (a.attributes[name] as THREE.BufferAttribute).array;
      for (let i = 0; i < arr.length; i++) if (!Number.isFinite(arr[i])) throw new Error(`${name}[${i}] is not finite`);
    }
    const n = a.attributes.position.count, ix = a.index!;
    ok(ix.count % 3 === 0 && ix.count > 3000, 'index count ' + ix.count);
    let max = 0;
    for (let i = 0; i < ix.count; i++) max = Math.max(max, ix.getX(i));
    ok(max < n, `index ${max} beyond ${n} vertices`);
    const na = a.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < n; i += 17) ok(Math.abs(Math.hypot(na.getX(i), na.getY(i), na.getZ(i)) - 1) < 1e-3, 'normal length at ' + i);
    eq(Array.from(a.attributes.position.array as Float32Array), Array.from(b.attributes.position.array as Float32Array), 'positions are reproducible');
    eq(Array.from(ix.array), Array.from(b.index!.array), 'indices are reproducible');
  });
}
