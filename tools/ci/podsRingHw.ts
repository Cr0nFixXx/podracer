// ===== 3C-3b: die Hardware unter dem Segmentring (src/game/podRingHw.ts, Daten aus Blender) =====
// Teil der Modultests von Teil 3 (aufgerufen aus unitPods.ts). Pruefen ohne Blender und ohne Browser: Metadaten gegen die Konstanten, alle Teile je Stufe,
// Werkstoffarten, Einbauraum (Wand, Haut, Rippen) in der Ruhe UND in vier Zwischenstellungen bis voll offen, die Mechanik des Zweigelenks (wie weit das Knie
// klafft, ob jeder wahre Zapfenort in seiner Lasche liegt), Frische der Daten gegen das Skript.
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { RING_GAIN, RING_POLE } from '../../src/game/podRing';
import {
  dist2, lugDistance, posePoint, ringHwKind, ringHwMeta, ringHwParts, ringHwPiece, ringHwStations, rot2, toLocal, trueKnee, type RingHwStation,
} from '../../src/game/podRingHw';
import { RING, RING_LINER, RING_SURFACE, RING_LODS, linerRadius, ringRadius } from '../../src/game/podSegRing';
import type { PodMeshPart } from '../../src/game/podMesh';
import type { Bench } from './unitPods';

const FILE = 'src/assets/pods/cinder-ringhw.json';
/** Dreiecke je Bank und Stufe (Grenzen, nicht Wuensche: ein Spielerpod hat zwei Baenke). */
const TRI_MAX: Record<string, number> = { fine: 26000, mid: 11000, coarse: 2000 };
/** Grenzen der Mechanik (gemessen in 3C-3b, siehe Bericht): Klaffen am Knie und Abweichung des Segmentzapfens, in m, sowie Laschenlaenge. */
const GAP_MAX = 0.0135, S_ERR_MAX = 0.0125, LUG_HALF_MAX = 0.016;
/** Sammelt Verstoesse (je Schluessel der schlimmste), damit ein Lauf alle Fehler zeigt und nicht nur den ersten. */
function collector() {
  const worst = new Map<string, { v: number; msg: string }>();
  return {
    add(key: string, v: number, msg: string) { const o = worst.get(key); if (!o || v > o.v) worst.set(key, { v, msg }); },
    report() { return [...worst.values()].sort((a, b) => b.v - a.v).slice(0, 14).map((x) => x.msg).join(' | '); },
    get count() { return worst.size; },
  };
}
const IDS = (lod: string) => {
  const ids: string[] = ['strip'];
  for (let k = 0; k < 4; k++) {
    ids.push(`bock${k}`);
    if (lod !== 'coarse') ids.push(`mount${k}`, `vent${k}`);
    for (let s = 0; s < 4; s++) ids.push(`lo${k}_${s}`, `up${k}_${s}`);
  }
  return ids;
};

export function ringHwTests({ test, ok, eq }: Bench) {
  const meta = ringHwMeta();
  const A_MAX = RING_GAIN * 1.05 * 1.06;

  test('pods: 3C-3b the hardware data carry the same numbers as the ring constants (surface, wall, ring, pole, servo)', () => {
    eq(JSON.stringify(meta.surface), JSON.stringify(RING_SURFACE), 'surface of the barrel');
    eq(JSON.stringify(meta.liner), JSON.stringify(RING_LINER), 'inner wall (3C-3a)');
    for (const key of ['z0', 'z1', 'gap', 'thick', 'rib', 'ribH'] as const) eq(meta.ring[key], RING[key], `RING.${key}`);
    eq(JSON.stringify(meta.ring.centers), JSON.stringify(RING.centers), 'segment centers');
    eq(meta.step, '3C-3b', 'step');
    ok(Math.abs(meta.pole.z - RING_POLE.z) < 1e-9 && Math.abs(meta.pole.h - RING_POLE.r) < 1e-9, `pole ${meta.pole.z}, ${meta.pole.h} equals RING_POLE`);
    ok(Math.abs(meta.ringGain - RING_GAIN) < 1e-12, 'RING_GAIN');
    ok(Math.abs(meta.aMax - A_MAX) < 1e-9, `aMax ${meta.aMax} equals RING_GAIN * 1.05 * 1.06 (${A_MAX})`);
    ok(A_MAX > 0.122 && A_MAX < 0.123, 'full servo turns the segment by about 0.1224 rad');
    eq(meta.kindScale, 16, 'material kind scale');
  });

  test('pods: 3C-3b the data are fresh: the checksum in the file is the checksum of the Blender scripts', () => {
    const h = createHash('sha256');
    h.update(readFileSync('tools/harness/pods_cinder_ringhw.py'));
    h.update(readFileSync('tools/harness/pods_mesh_io.py'));
    eq(meta.script, h.digest('hex'), 'cinder-ringhw.json was built by exactly these scripts (run pods_cinder_ringhw.py again after a change)');
  });

  test('pods: 3C-3b every level of detail has all its parts, within the triangle and size budgets, one material per part', () => {
    ok(statSync(FILE).size < 2.4e6, `file size ${(statSync(FILE).size / 1e6).toFixed(2)} MB below 2.4 MB`);
    for (const lod of RING_LODS) {
      const parts = ringHwParts(lod);
      const want = IDS(lod);
      eq([...parts.keys()].sort().join(','), want.slice().sort().join(','), `${lod}: the parts are exactly ${want.length}`);
      let tris = 0;
      for (const [id, p] of parts) {
        tris += p.triangles;
        ok(p.vertices < 65536 && p.triangles > 0, `${lod}/${id}: ${p.vertices} vertices, ${p.triangles} triangles`);
        const w0 = p.mask[3];
        for (let i = 0; i < p.vertices; i++) if (p.mask[i * 4 + 3] !== w0) throw new Error(`${lod}/${id}: more than one material kind in one part`);
        const kind = ringHwKind(p);
        ok(w0 === kind * 16 && kind >= 0 && kind <= 5, `${lod}/${id}: material kind ${kind}`);
        if (id === 'strip') eq(kind, 5, 'the seam strip is the red light band');
        else ok(kind <= 4, `${lod}/${id}: a metal kind`);
      }
      ok(tris <= TRI_MAX[lod], `${lod}: ${tris} triangles in ${TRI_MAX[lod]} (one bank)`);
      ok(tris > TRI_MAX[lod] * 0.05, `${lod}: ${tris} triangles is not empty`);
    }
  });

  test('pods: 3C-3b closed, every part lies in the room between the inner wall and the skin, and nothing stands in a cross rib', () => {
    let n = 0;
    const col = collector();
    for (const lod of RING_LODS) {
      for (const [id, p] of ringHwParts(lod)) {
        for (let i = 0; i < p.vertices; i++) {
          const x = p.position[i * 3], y = p.position[i * 3 + 1], z = p.position[i * 3 + 2], r = Math.hypot(x, y);
          const lo = linerRadius(z), hi = ringRadius(z) - RING.thick;
          n++;
          if (r < lo - 0.0035) col.add(`${lod}/${id} wall`, lo - r, `${lod}/${id}: z ${z.toFixed(3)} is ${((lo - r) * 1000).toFixed(1)} mm in the wall (at most 3.5 embedded)`);
          // Die Lagerplatten sind in die 30 mm dicke Haut eingeschweisst. Vorn ueberspannt die Platte den Knick der Flaeche bei z 1,681 (davor 33 Grad Neigung),
          // dort steckt sie bis 13 mm in der Haut: von aussen unsichtbar, solange sie weit unter der Wanddicke bleibt (hier 15 mm).
          const skinMax = id.startsWith('mount') ? 0.015 : 0.0035;
          if (r > hi + skinMax) col.add(`${lod}/${id} skin`, r - hi, `${lod}/${id}: z ${z.toFixed(3)} is ${((r - hi) * 1000).toFixed(1)} mm in the skin (at most ${skinMax * 1000} embedded)`);
          if (z < RING.z0 + 0.03 || z > RING.z1 - 0.01) col.add(`${lod}/${id} z`, 1, `${lod}/${id}: z ${z.toFixed(3)} lies outside the segments`);
          for (const zc of meta.crossRibs) {
            if (Math.abs(z - zc) <= RING.rib / 2 + 0.0015 && r > hi - RING.ribH - 0.0015 && id !== 'strip') col.add(`${lod}/${id} rib ${zc}`, r - (hi - RING.ribH), `${lod}/${id}: z ${z.toFixed(3)} stands in the cross rib at ${zc} (radius ${r.toFixed(3)}, rib bottom ${(hi - RING.ribH).toFixed(3)})`);
          }
        }
      }
    }
    ok(col.count === 0, col.report());
    ok(n > 40000, `${n} corners checked`);
  });

  test('pods: 3C-3b mechanics: the knee gap, the segment pin and the slot lugs hold at 33 angles from closed to full servo', () => {
    const st = ringHwStations();
    eq(st.length, 4, 'four stations per segment (front and rear, left and right)');
    for (const s of st) {
      ok(Math.abs(dist2(s.B, s.K0) - s.L1) < 1e-9 && Math.abs(dist2(s.S0, s.K0) - s.L2) < 1e-9, `${s.name}: the link lengths are the distances of the closed pins`);
      ok(s.lower.ratio > 2 && s.upper.ratio < -2, `${s.name}: the lower link rises (${s.lower.ratio.toFixed(2)}), the upper folds the other way (${s.upper.ratio.toFixed(2)})`);
      ok(Math.abs(s.lower.hinge[1] - s.B[1]) < 1e-12 && Math.abs(s.lower.hinge[2] - s.B[0]) < 1e-12, `${s.name}: the lower link turns about its bearing block pin B`);
      const C: [number, number] = [s.upper.hinge[2], s.upper.hinge[1]], Bp: [number, number] = [s.B[0], s.B[1]];
      const pole: [number, number] = [meta.pole.z, meta.pole.h];
      let gap = 0, sErr = 0, kneeLow = 0, prev: [number, number] = [s.K0[0], s.K0[1]];
      for (let i = 0; i <= 32; i++) {
        const a = (A_MAX * i) / 32;
        const kt = trueKnee(s, a, prev);
        ok(kt !== null, `${s.name}: the link reaches the lift at a ${a.toFixed(4)}`);
        prev = kt!;
        const kLow = rot2(s.K0, Bp, s.lower.ratio * a);                // Zapfen des unteren Glieds (traegt den Kniebolzen)
        const sSeg = rot2(s.S0, pole, a);                              // Zapfen am Segment (Lager)
        const kUp = rot2(s.K0, C, s.upper.ratio * a);                  // Nennauge des oberen Glieds am Knie
        const sUp = rot2(s.S0, C, s.upper.ratio * a);                  // Nennauge des oberen Glieds am Segment
        gap = Math.max(gap, dist2(kLow, kUp));
        sErr = Math.max(sErr, dist2(sSeg, sUp));
        kneeLow = Math.max(kneeLow, dist2(kLow, prev));
        // jeder wahre Zapfenort muss in der Lasche liegen (Rahmen des oberen Glieds, relativ zur Nennlage)
        const back = (P: [number, number]): [number, number] => rot2(P, C, -s.upper.ratio * a);
        const uS = back(sSeg), uK = back(kLow);
        const dS = lugDistance(s.upper.lugS, [uS[0] - s.S0[0], uS[1] - s.S0[1]]);
        const dK = lugDistance(s.upper.lugK, [uK[0] - s.K0[0], uK[1] - s.K0[1]]);
        ok(dS <= s.upper.lugS.radius - meta.design.pinR - 0.0015, `${s.name}: a ${a.toFixed(4)}: the segment pin is ${(dS * 1000).toFixed(1)} mm from the axis of its slot lug (room ${((s.upper.lugS.radius - meta.design.pinR) * 1000).toFixed(1)})`);
        ok(dK <= s.upper.lugK.radius - meta.design.pinR - 0.0015, `${s.name}: a ${a.toFixed(4)}: the knee bolt is ${(dK * 1000).toFixed(1)} mm from the axis of its slot lug`);
      }
      ok(gap <= GAP_MAX, `${s.name}: the knee eyes gap ${(gap * 1000).toFixed(1)} mm at most (limit ${GAP_MAX * 1000})`);
      ok(sErr <= S_ERR_MAX, `${s.name}: the segment pin is ${(sErr * 1000).toFixed(1)} mm off its nominal eye (limit ${S_ERR_MAX * 1000})`);
      ok(Math.abs(gap - s.gapMax) < 0.0008 && Math.abs(sErr - s.upper.sErr) < 0.0008, `${s.name}: the recomputed errors (${(gap * 1000).toFixed(1)} / ${(sErr * 1000).toFixed(1)}) equal the recorded ones (${(s.gapMax * 1000).toFixed(1)} / ${(s.upper.sErr * 1000).toFixed(1)})`);
      ok(kneeLow < 0.003, `${s.name}: the lower link follows the true knee within ${(kneeLow * 1000).toFixed(1)} mm (limit 3)`);
      ok(s.upper.lugS.half <= LUG_HALF_MAX && s.upper.lugK.half <= LUG_HALF_MAX, `${s.name}: slot lugs half ${(s.upper.lugS.half * 1000).toFixed(1)} / ${(s.upper.lugK.half * 1000).toFixed(1)} mm in ${LUG_HALF_MAX * 1000}`);
      ok(s.upper.lugS.spread < 0.004 && s.upper.lugK.spread < 0.004, `${s.name}: the deviation lies on a line (cross spread ${(s.upper.lugS.spread * 1000).toFixed(1)} / ${(s.upper.lugK.spread * 1000).toFixed(1)} mm)`);
    }
  });

  test('pods: 3C-3b in motion the links stay clear of the wall, under the skin and the mount plate, and out of the cross ribs, in every level of detail', () => {
    const stations = ringHwStations();
    const steps = [0, 0.25, 0.5, 0.75, 1];
    const pole: [number, number] = [meta.pole.z, meta.pole.h];
    const col = collector();
    let n = 0;
    for (const lod of RING_LODS) {
      const parts = ringHwParts(lod);
      for (const [id, p] of parts) {
        const pc = ringHwPiece(id);
        if (pc.cls !== 'lower' && pc.cls !== 'upper') continue;
        const s: RingHwStation = stations[pc.s];
        for (const f of steps) {
          const a = f * A_MAX;
          for (let i = 0; i < p.vertices; i++) {
            const [t, h, z] = toLocal(p.position[i * 3], p.position[i * 3 + 1], p.position[i * 3 + 2], pc.k);
            const [zp, hp] = posePoint(pc.cls, s, [z, h], a);
            const r = Math.hypot(t, hp);
            n++;
            const wall = linerRadius(zp) + 0.001;
            if (r < wall) col.add(`${lod}/${id} wall`, wall - r, `${lod}/${id} at ${f}: z ${zp.toFixed(3)} is ${((wall - r) * 1000).toFixed(1)} mm too low (wall)`);
            const [zs, hs] = rot2([zp, hp], pole, -a); // zurueck in den Rahmen des Segments: dort steht die Haut still
            const rs = Math.hypot(t, hs), inner = ringRadius(zs) - RING.thick;
            if (rs > inner - 0.0015) col.add(`${lod}/${id} skin`, rs - inner + 0.0015, `${lod}/${id} at ${f}: z ${zs.toFixed(3)} touches the skin (${((rs - inner + 0.0015) * 1000).toFixed(1)} mm)`);
            for (const zc of meta.crossRibs) {
              if (Math.abs(zs - zc) <= RING.rib / 2 + 0.001 && rs > inner - RING.ribH - 0.001) col.add(`${lod}/${id} rib ${zc}`, rs - (inner - RING.ribH), `${lod}/${id} at ${f}: z ${zs.toFixed(3)} stands in the cross rib at ${zc}`);
            }
            if (pc.cls === 'upper' && Math.abs(t - s.t_up) < 0.026 && Math.abs(zs - s.S0[0]) < 0.0265 && rs > inner - 0.0075) col.add(`${lod}/${id} plate`, rs - inner + 0.0075, `${lod}/${id} at ${f}: the lug is ${((rs - inner + 0.0075) * 1000).toFixed(1)} mm into the mount plate`);
          }
        }
      }
    }
    ok(col.count === 0, col.report());
    ok(n > 100000, `${n} corner positions checked`);
  });

  test('pods: 3C-3b in the mesh, the knee bolt follows the true knee, the bearing eye stays on its pin, and every pin stays inside its slot lug (fine and mid)', () => {
    const stations = ringHwStations();
    const { pinR, eyeR } = meta.design;
    type P2 = [number, number];
    /** Mitte (z, h) der Netzecken, die `pick` waehlt (Rahmen des Segments k). */
    const centroid = (p: PodMeshPart, k: number, pick: (t: number, z: number, h: number) => boolean): P2 => {
      let sz = 0, sh = 0, n = 0;
      for (let i = 0; i < p.vertices; i++) {
        const [t, h, z] = toLocal(p.position[i * 3], p.position[i * 3 + 1], p.position[i * 3 + 2], k);
        if (pick(t, z, h)) { sz += z; sh += h; n++; }
      }
      ok(n >= 6, `${p.id}/${p.lod}: ${n} pin corners found`);
      return [sz / n, sh / n];
    };
    const cross = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const hull = (pts: P2[]): P2[] => {
      const s = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const lo: P2[] = [], up: P2[] = [];
      for (const p of s) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
      for (const p of s.slice().reverse()) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
      return lo.slice(0, -1).concat(up.slice(0, -1));
    };
    /** Abstand des Punktes von der Huelle nach innen (negativ: ausserhalb). */
    const inside = (h: P2[], p: P2) => {
      let m = Infinity;
      for (let i = 0; i < h.length; i++) {
        const a = h[i], b = h[(i + 1) % h.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        m = Math.min(m, cross(a, b, p) / l);
      }
      return m;
    };
    const col = collector();
    for (const lod of ['fine', 'mid'] as const) {
      const parts = ringHwParts(lod);
      for (let k = 0; k < 4; k++) {
        const mt = parts.get(`mount${k}`)!;
        for (let si = 0; si < 4; si++) {
          const s = stations[si];
          const lo = parts.get(`lo${k}_${si}`)!, up = parts.get(`up${k}_${si}`)!;
          const knee = centroid(lo, k, (t, z, h) => Math.abs(t - s.t) < 0.0105 && Math.abs(Math.hypot(z - s.K0[0], h - s.K0[1]) - pinR) < 3e-4);
          const bEye = centroid(lo, k, (t, z, h) => Math.abs(t - s.t_low) < 0.0045 && Math.abs(Math.hypot(z - s.B[0], h - s.B[1]) - eyeR) < 3e-4);
          const sPin = centroid(mt, k, (t, z, h) => Math.abs(t - s.t_up) < 0.0135 && Math.abs(Math.hypot(z - s.S0[0], h - s.S0[1]) - pinR) < 3e-4);
          ok(Math.hypot(knee[0] - s.K0[0], knee[1] - s.K0[1]) < 5e-4, `${lod}/lo${k}_${si}: the knee bolt of the mesh sits on K0`);
          ok(Math.hypot(bEye[0] - s.B[0], bEye[1] - s.B[1]) < 5e-4, `${lod}/lo${k}_${si}: the lower eye of the mesh sits on B`);
          ok(Math.hypot(sPin[0] - s.S0[0], sPin[1] - s.S0[1]) < 5e-4, `${lod}/mount${k}: the bearing pin of the mesh sits on S0`);
          const cS: P2 = [s.S0[0] + s.upper.lugS.c[0], s.S0[1] + s.upper.lugS.c[1]], cK: P2 = [s.K0[0] + s.upper.lugK.c[0], s.K0[1] + s.upper.lugK.c[1]];
          const zoneS: P2[] = [], zoneK: P2[] = [];
          for (let i = 0; i < up.vertices; i++) {
            const [t, h, z] = toLocal(up.position[i * 3], up.position[i * 3 + 1], up.position[i * 3 + 2], k);
            if (Math.abs(t - s.t_up) > 0.0045) continue;
            if (Math.hypot(z - cS[0], h - cS[1]) <= s.upper.lugS.half + s.upper.lugS.radius + 0.0015) zoneS.push([z, h]);
            if (Math.hypot(z - cK[0], h - cK[1]) <= s.upper.lugK.half + s.upper.lugK.radius + 0.0015) zoneK.push([z, h]);
          }
          ok(zoneS.length > 8 && zoneK.length > 8, `${lod}/up${k}_${si}: both lugs are in the mesh (${zoneS.length} / ${zoneK.length} corners)`);
          let prev: P2 = [s.K0[0], s.K0[1]];
          for (let i = 0; i <= 32; i++) {
            const a = (A_MAX * i) / 32;
            const kt = trueKnee(s, a, prev)!;
            prev = kt;
            const kp = posePoint('lower', s, knee, a);
            const dk = Math.hypot(kp[0] - kt[0], kp[1] - kt[1]);
            if (dk > 0.003) col.add(`${lod}/lo${k}_${si} knee`, dk, `${lod}/lo${k}_${si}: the posed knee bolt is ${(dk * 1000).toFixed(1)} mm from the true knee at ${i}/32`);
            const be = posePoint('lower', s, bEye, a);
            const db = Math.hypot(be[0] - s.B[0], be[1] - s.B[1]);
            if (db > 0.0006) col.add(`${lod}/lo${k}_${si} B`, db, `${lod}/lo${k}_${si}: the lower eye leaves its bearing pin B by ${(db * 1000).toFixed(1)} mm at ${i}/32`);
            if (i % 4 !== 0) continue;
            const hK = hull(zoneK.map((p) => posePoint('upper', s, p, a)));
            const hS = hull(zoneS.map((p) => posePoint('upper', s, p, a)));
            const mK = inside(hK, kp), mS = inside(hS, posePoint('segment', null, sPin, a));
            if (mK < 0.002) col.add(`${lod}/up${k}_${si} lugK`, 0.002 - mK, `${lod}/up${k}_${si}: the knee bolt is ${(mK * 1000).toFixed(1)} mm inside its lug outline at ${i}/32 (need 2)`);
            if (mS < 0.002) col.add(`${lod}/up${k}_${si} lugS`, 0.002 - mS, `${lod}/up${k}_${si}: the bearing pin is ${(mS * 1000).toFixed(1)} mm inside its lug outline at ${i}/32 (need 2)`);
          }
        }
      }
    }
    ok(col.count === 0, col.report());
  });
}
