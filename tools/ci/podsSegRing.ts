// ===== 3C-1: Segmentring des Cinder (Blender-Daten) =====
// Teil der Modultests von Teil 3 (aufgerufen aus unitPods.ts). Prueft die Daten, die tools/harness/pods_cinder_segring.py schreibt,
// ohne Blender: Aktualitaet, Wasserdichtigkeit, Fuge, Ueberstand, Budget, Symmetrie und die Reinheit der Module.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { decodeDoc, type PodMeshDoc, type PodMeshPart } from '../../src/game/podMesh';
import { RING, RING_LODS, RING_SURFACE, ringHalfAngle, ringRadius } from '../../src/game/podSegRing';
import type { Bench } from './unitPods';

const FILE = 'src/assets/pods/cinder-segring.json';
const PY = ['tools/harness/pods_cinder_segring.py', 'tools/harness/pods_mesh_io.py'];
/** Untergrenze der Fuge an der Innenkante je Stufe (gemessen 3.84 / 3.77 / 3.63 mm; je gröber das Netz, desto stärker verschneidet Solidify). */
const INNER_MIN: Record<string, number> = { fine: 0.0038, mid: 0.0037, coarse: 0.0036 };
const wrap = (a: number) => ((((a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

/** Kanten je Dreieck ueber verschweisste Ecken: ein geschlossener Koerper hat jede Kante genau zweimal. */
function solid(p: PodMeshPart) {
  const ids = new Map<string, number>(), id: number[] = [];
  for (let i = 0; i < p.vertices; i++) {
    const k = `${Math.round(p.position[i * 3] * 1e5)},${Math.round(p.position[i * 3 + 1] * 1e5)},${Math.round(p.position[i * 3 + 2] * 1e5)}`;
    let v = ids.get(k);
    if (v === undefined) { v = ids.size; ids.set(k, v); }
    id.push(v);
  }
  const edges = new Map<number, number>();
  let degenerate = 0, vol = 0;
  for (let t = 0; t < p.triangles; t++) {
    const a = p.index[t * 3], b = p.index[t * 3 + 1], c = p.index[t * 3 + 2];
    const A = id[a], B = id[b], C = id[c];
    if (A === B || B === C || A === C) degenerate++;
    for (const [u, w] of [[A, B], [B, C], [C, A]]) { const k = Math.min(u, w) * 1e6 + Math.max(u, w); edges.set(k, (edges.get(k) ?? 0) + 1); }
    const ax = p.position[a * 3], ay = p.position[a * 3 + 1], az = p.position[a * 3 + 2];
    const bx = p.position[b * 3], by = p.position[b * 3 + 1], bz = p.position[b * 3 + 2];
    const cx = p.position[c * 3], cy = p.position[c * 3 + 1], cz = p.position[c * 3 + 2];
    vol += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6;
  }
  let bad = 0;
  for (const n of edges.values()) if (n !== 2) bad++;
  return { bad, degenerate, vol };
}

export function segRingTests({ test, ok, eq }: Bench) {
  const doc = JSON.parse(readFileSync(FILE, 'utf8')) as PodMeshDoc;
  const parts = decodeDoc(doc);
  const get = (lod: string, k: number) => parts.find((p) => p.lod === lod && p.id === `seg${k}`)!;
  const tris = (lod: string) => parts.filter((p) => p.lod === lod).reduce((s, p) => s + p.triangles, 0);

  test('pods: 3C-1 segment ring data is fresh and matches podSegRing.ts', () => {
    const h = createHash('sha256');
    for (const f of PY) h.update(readFileSync(f));
    eq(doc.meta.script, h.digest('hex'), 'the Blender scripts changed after the data were written: run tools/harness/pods_cinder_segring.py again');
    eq(doc.meta.step, '3C-1');
    eq(JSON.stringify(doc.meta.surface), JSON.stringify(RING_SURFACE), 'the surface function of the data is the one of podSegRing.ts');
    const prm = doc.meta.params as Record<string, unknown>;
    for (const k of Object.keys(RING) as (keyof typeof RING)[]) eq(JSON.stringify(prm[k]), JSON.stringify(RING[k]), `parameter ${k}`);
    eq(Object.keys(prm).length, Object.keys(RING).length, 'no parameter only on one side');
    eq(doc.meta.blender, '4.3.2');
  });

  test('pods: 3C-1 four segments in three levels of detail, within budget', () => {
    eq(parts.length, 12);
    for (const lod of RING_LODS) for (let k = 0; k < 4; k++) ok(get(lod, k), `segment ${k} in level ${lod}`);
    const f = tris('fine'), m = tris('mid'), c = tris('coarse');
    ok(f >= 22000 && f <= 30000, `fine: ${f} triangles in 22000..30000`);
    ok(m >= 4500 && m <= 7000, `mid: ${m} triangles in 4500..7000`);
    ok(c >= 900 && c <= 1600, `coarse: ${c} triangles in 900..1600`);
    for (const p of parts) ok(p.vertices < 65536, `${p.id}/${p.lod}: indices fit 16 bit`);
  });

  test('pods: 3C-1 every segment is a closed solid and points outward', () => {
    for (const p of parts) {
      const s = solid(p);
      eq(s.bad, 0, `${p.id}/${p.lod}: every edge has exactly two triangles (${s.bad} do not)`);
      eq(s.degenerate, 0, `${p.id}/${p.lod}: no collapsed triangle`);
      ok(s.vol > 0.05 && s.vol < 0.09, `${p.id}/${p.lod}: positive volume ${s.vol.toFixed(4)} m3 (skin plus ribs)`);
    }
  });

  test('pods: 3C-1 the skin follows the surface function: closed flap stands at most 0.5 mm over (plan: 3 mm)', () => {
    for (const p of parts) {
      let over = -1, under = 1, outer = 0;
      for (let i = 0; i < p.vertices; i++) {
        if (p.mask[i * 4 + 3] !== 0) continue; // Rippen liegen innen
        const x = p.position[i * 3], y = p.position[i * 3 + 1], z = p.position[i * 3 + 2];
        const dev = Math.hypot(x, y) - ringRadius(z);
        over = Math.max(over, dev);
        if (p.mask[i * 4 + 1] === 0) { under = Math.min(under, dev); outer++; }
      }
      ok(over <= 0.0005, `${p.id}/${p.lod}: highest vertex ${(over * 1000).toFixed(2)} mm over the surface function`);
      ok(under >= -0.0045 && outer > 20, `${p.id}/${p.lod}: the outer skin (${outer} vertices) lies within 4.5 mm below it (${(under * 1000).toFixed(2)} mm)`);
    }
  });

  test('pods: 3C-1 the seam between neighbours is 4 mm on the surface and never closes behind it', () => {
    eq(RING.gap, 0.004, 'gap of the plan (3C): 4 mm');
    for (const lod of RING_LODS) {
      for (let k = 0; k < 4; k++) {
        const seam = ((RING.centers[k] + 45) * Math.PI) / 180;
        // Wandecken (Abstand zur Fugenmitte rund 2 mm), getrennt nach Tiefe unter der Flaechenfunktion: Aussenkante / Innenkante
        const walls = (p: PodMeshPart, sign: number, inner: boolean) => {
          const out: number[] = [];
          for (let i = 0; i < p.vertices; i++) {
            if (p.mask[i * 4 + 3] !== 0) continue;
            const x = p.position[i * 3], y = p.position[i * 3 + 1], z = p.position[i * 3 + 2];
            const r = Math.hypot(x, y), depth = ringRadius(z) - r;
            if (inner ? depth < 0.02 : depth > 0.003) continue;
            const d = wrap(Math.atan2(x, y) - seam) * r * sign;
            if (d > 0.0018 && d < 0.0022) out.push(i);
          }
          return out;
        };
        const A = get(lod, k), B = get(lod, (k + 1) % 4);
        for (const inner of [false, true]) {
          const wa = walls(A, -1, inner), wb = walls(B, 1, inner);
          ok(wa.length >= 4 && wb.length >= 4, `${lod} seam ${k} ${inner ? 'inner' : 'outer'} edge: wall vertices on both sides (${wa.length}, ${wb.length})`);
          let lo = 1, hi = 0;
          for (const i of wa) {
            let best = 1;
            for (const j of wb) {
              const d = Math.hypot(A.position[i * 3] - B.position[j * 3], A.position[i * 3 + 1] - B.position[j * 3 + 1], A.position[i * 3 + 2] - B.position[j * 3 + 2]);
              if (d < best) best = d;
            }
            lo = Math.min(lo, best); hi = Math.max(hi, best);
          }
          const what = `${lod} seam ${k} ${inner ? 'inner' : 'outer'} edge: gap ${(lo * 1000).toFixed(3)} to ${(hi * 1000).toFixed(3)} mm`;
          if (inner) ok(lo >= INNER_MIN[lod] && hi <= 0.0040, `${what} (radial walls: narrower behind the surface, at least ${INNER_MIN[lod] * 1000} mm on this level, so closing never touches)`);
          else ok(lo >= 0.00399 && hi <= 0.00401, `${what} (on the surface: 4.00 mm everywhere)`);
        }
      }
    }
  });

  test('pods: 3C-1 the ring stays in its envelope and the four segments are turned copies', () => {
    const box = (p: PodMeshPart, rot: number) => {
      const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
      for (let i = 0; i < p.vertices; i++) {
        let x = p.position[i * 3], y = p.position[i * 3 + 1];
        for (let r = 0; r < rot; r++) [x, y] = [y, -x];
        const z = p.position[i * 3 + 2], v = [x, y, z];
        for (let a = 0; a < 3; a++) { b[a] = Math.min(b[a], v[a]); b[a + 3] = Math.max(b[a + 3], v[a]); }
      }
      return b;
    };
    for (const lod of RING_LODS) {
      for (let k = 0; k < 4; k++) {
        const p = get(lod, k);
        let rmax = 0, zmin = 9, zmax = -9;
        for (let i = 0; i < p.vertices; i++) {
          rmax = Math.max(rmax, Math.hypot(p.position[i * 3], p.position[i * 3 + 1]));
          zmin = Math.min(zmin, p.position[i * 3 + 2]); zmax = Math.max(zmax, p.position[i * 3 + 2]);
        }
        ok(rmax <= ringRadius(RING.z1) + 0.0005 && rmax <= 1.85, `${lod} seg${k}: radius ${rmax.toFixed(4)} within the ring limit`);
        // die Seitenwaende stehen senkrecht auf der Flaeche, nicht auf der Achse: die Innenkante rueckt um dicke mal sin(Neigung) in z (hinten 0,7 mm)
        ok(zmin >= RING.z0 - 0.001 && zmax <= RING.z1 + 0.0012, `${lod} seg${k}: z ${zmin.toFixed(4)}..${zmax.toFixed(4)} inside ${RING.z0}..${RING.z1} (walls are normal to the surface)`);
        const a = box(get(lod, 0), k), b = box(p, 0);
        ok(a.every((v, i) => Math.abs(v - b[i]) < 0.0004), `${lod} seg${k}: the box equals segment 0 turned by ${90 * k} degrees`);
      }
    }
    ok(ringHalfAngle(2.0) < Math.PI / 4 && ringHalfAngle(2.0) > Math.PI / 4 - 0.01, 'half angle: a quarter circle minus half the gap');
  });

  test('pods: 3C-1 decoded arrays are sound (normals, indices, masks, uv)', () => {
    for (const p of parts) {
      let nOk = true, fin = true;
      for (let i = 0; i < p.vertices; i++) {
        const l = Math.hypot(p.normal[i * 3], p.normal[i * 3 + 1], p.normal[i * 3 + 2]);
        if (Math.abs(l - 1) > 0.01) nOk = false;
      }
      for (const a of [p.position, p.normal, p.uv]) for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) fin = false;
      ok(nOk && fin, `${p.id}/${p.lod}: unit normals, finite values`);
      eq(p.index.length, p.triangles * 3);
      ok(p.mask.some((v, i) => i % 4 === 3 && v === 1 * 255) || p.lod === 'coarse', `${p.id}/${p.lod}: inner steel (material 1) present except on the coarse level`);
    }
  });

  test('pods: 3C-1 the new modules stay pure: no import, no three', () => {
    for (const f of ['src/game/podMesh.ts', 'src/game/podSegRing.ts']) ok(!/^\s*import\s/m.test(strip(readFileSync(f, 'utf8'))), `${f} has no import`);
  });
}
