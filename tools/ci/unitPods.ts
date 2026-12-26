// ===== Unit checks of part 3 (pods) =====
// A file of its own (2026-12-26): two agents work side by side, and both would add their tests at the end of unit.ts. That file calls
// `podTests` once and counts the results. New checks of part 3 belong here, checks of part 2 stay in unit.ts.
import { readdirSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { PODS } from '../../src/game/data';
import { KIND, MAT, MB, hinge, type Surf } from '../../src/game/forge';
import { PartBuilder, TILE, cyl } from '../../src/game/podKit';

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
/** Median von UV-Fläche / Weltfläche über die Dreiecke der Oberseite (Normale +Z, über 2 cm). */
function topUvRatio(g: THREE.BufferGeometry): { n: number; med: number } {
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute, ix = g.index!;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), r: number[] = [];
  for (let i = 0; i < ix.count; i += 3) {
    const [a, b, c] = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)];
    A.fromBufferAttribute(p, a); B.fromBufferAttribute(p, b); C.fromBufferAttribute(p, c);
    const n = B.clone().sub(A).cross(C.clone().sub(A)), area = n.length() / 2;
    if (area < 1e-9 || n.normalize().z < 0.999 || Math.min(A.z, B.z, C.z) < 0.02) continue;
    const ua = Math.abs((uv.getX(b) - uv.getX(a)) * (uv.getY(c) - uv.getY(a)) - (uv.getX(c) - uv.getX(a)) * (uv.getY(b) - uv.getY(a))) / 2;
    r.push(ua / area);
  }
  r.sort((x, y) => x - y);
  return { n: r.length, med: r[r.length >> 1] };
}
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
    const g = mb.build(), mk = g.attributes.mask as THREE.BufferAttribute;
    const top = topUvRatio(g);
    ok(top.n > 200, 'top triangles ' + top.n);
    ok(Math.abs(top.med - 1) < 0.03, 'uv area / world area = ' + top.med);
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

  test('pods: forge bridge delivers the present vertex contract and merges with old parts', () => {
    const forge = () => {
      const mb = new MB(1).use(MAT.steel);
      mb.panel(flat(0.6, 0.4), 0, 1, 0, 1, { th: 0.03, back: true, feat: [{ k: 'louver', x0: 0.2, x1: 0.8, y0: 0.2, y1: 0.8, d: 0.004, n: 4 }] });
      return mb.build();
    };
    const src = forge(), nSrc = src.attributes.position.count, box = size(src);
    const pb = new PartBuilder();
    const old = cyl(0.05, 0.05, 0.2, 12), nOld = old.attributes.position.count;
    pb.add('steel', old);
    pb.addForge('steel', src, undefined, 3);
    const out = pb.build(), steel = out.get('steel');
    ok(steel, 'bucket merged (null would mean mismatching attributes)');
    eq(Object.keys(steel!.attributes).sort(), ['aLiv', 'normal', 'position', 'uv'], 'attributes after the merge:');
    eq(steel!.attributes.position.count, nOld + nSrc, 'vertex count:');
    const liv = steel!.attributes.aLiv as THREE.BufferAttribute;
    ok(liv.getZ(nOld) === 3 && liv.getZ(nOld + nSrc - 1) === 3 && liv.getZ(0) === 0, 'livery mode of the forge part is 3, of the old part 0');
    // Welt-Maße bleiben, UVs werden von Metern auf Kacheln umgerechnet
    const fresh = forge();
    eq(box.toArray().map(v => +v.toFixed(5)), size(fresh).toArray().map(v => +v.toFixed(5)), 'size is untouched:');
    const top = topUvRatio(new PartBuilder().addForge('steel', fresh).build().get('steel')!);
    ok(top.n > 100, 'top triangles after the bridge: ' + top.n);
    ok(Math.abs(top.med * TILE * TILE - 1) < 0.03, 'uv area is in tiles: ' + top.med * TILE * TILE);
    // Bruchteile: Teile in brk() landen nicht im Hauptsatz
    const pb2 = new PartBuilder();
    pb2.brk('forge-flap', () => pb2.addForge('steel', forge()));
    ok(pb2.build().size === 0, 'break part stays out of the main set');
    const br = pb2.buildBreaks();
    ok(br.length === 1 && br[0].id === 'forge-flap' && br[0].parts.has('steel'), 'break part is collected under its id');
  });
}
