// ===== 3C-3b / 3C-4c-2b: die Hardware unter dem Segmentring (src/game/podRingHw.ts, Daten aus Blender) =====
// Teil der Modultests von Teil 3 (aufgerufen aus unitPods.ts). Pruefen ohne Blender und ohne Browser: Metadaten gegen die Konstanten, alle Teile je Stufe,
// Werkstoffarten, Einbauraum (Wand, Haut, Rippen), Fuss- und Ankerpunkte der Zylinder gegen podRingStrut.ts, die Augen der Gabeln im Netz, die Bewegung der Lager,
// Frische der Daten gegen das Skript. (Die Mechanik-Tests des Zweigelenks aus 3C-3b entfielen mit den Lenkern.)
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { RING_GAIN, RING_POLE } from '../../src/game/podRing';
import { dist2, posePoint, ringHwKind, ringHwMeta, ringHwParts, ringHwStruts, toLocal } from '../../src/game/podRingHw';
import { CROSS_RIBS, RING_STRUTS, STRUT_RADIUS, STRUT_UNDER, ringStrutPoints, strutRotate } from '../../src/game/podRingStrut';
import { RING, RING_LINER, RING_SURFACE, RING_LODS, linerRadius, ringRadius } from '../../src/game/podSegRing';
import type { Bench } from './unitPods';

const FILE = 'src/assets/pods/cinder-ringhw.json';
/** Dreiecke je Bank und Stufe (Grenzen, nicht Wuensche: ein Spielerpod hat zwei Baenke). */
const TRI_MAX: Record<string, number> = { fine: 10000, mid: 2600, coarse: 400 };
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
    eq(meta.step, '3C-4c-2b', 'step');
    ok(Math.abs(meta.pole.z - RING_POLE.z) < 1e-9 && Math.abs(meta.pole.h - RING_POLE.r) < 1e-9, `pole ${meta.pole.z}, ${meta.pole.h} equals RING_POLE`);
    ok(Math.abs(meta.ringGain - RING_GAIN) < 1e-12, 'RING_GAIN');
    ok(Math.abs(meta.aMax - A_MAX) < 1e-9, `aMax ${meta.aMax} equals RING_GAIN * 1.05 * 1.06 (${A_MAX})`);
    ok(A_MAX > 0.3672 && A_MAX < 0.3674, 'full servo turns the segment by about 0.3673 rad (RING_GAIN 0.33, 21 degrees)');
    eq(meta.kindScale, 16, 'material kind scale');
  });

  test('pods: 3C-3b the data are fresh: the checksum in the file is the checksum of the Blender scripts', () => {
    const h = createHash('sha256');
    h.update(readFileSync('tools/harness/pods_cinder_ringhw.py'));
    h.update(readFileSync('tools/harness/pods_mesh_io.py'));
    eq(meta.script, h.digest('hex'), 'cinder-ringhw.json was built by exactly these scripts (run pods_cinder_ringhw.py again after a change)');
  });

  test('pods: 3C-3b every level of detail has all its parts, within the triangle and size budgets, one material per part', () => {
    ok(statSync(FILE).size < 0.7e6, `file size ${(statSync(FILE).size / 1e6).toFixed(2)} MB below 0.7 MB (3C-3b: 1.44 MB with the links)`);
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
          // 3C-4c-2b: die Lager haengen unter den Querrippen (nicht mehr in der Haut), nichts steckt mehr als die Plattentiefe in der Haut.
          const skinMax = 0.0035;
          if (r > hi + skinMax) col.add(`${lod}/${id} skin`, r - hi, `${lod}/${id}: z ${z.toFixed(3)} is ${((r - hi) * 1000).toFixed(1)} mm in the skin (at most ${skinMax * 1000} embedded)`);
          if (z < RING.z0 + 0.03 || z > RING.z1 - 0.01) col.add(`${lod}/${id} z`, 1, `${lod}/${id}: z ${z.toFixed(3)} lies outside the segments`);
          for (const zc of meta.crossRibs) {
            if (Math.abs(z - zc) <= RING.rib / 2 + 0.0015 && r > hi - RING.ribH - 0.0015 && id !== 'strip') col.add(`${lod}/${id} rib ${zc}`, r - (hi - RING.ribH), `${lod}/${id}: z ${z.toFixed(3)} stands in the cross rib at ${zc} (radius ${r.toFixed(3)}, rib bottom ${(hi - RING.ribH).toFixed(3)})`);
          }
        }
      }
    }
    ok(col.count === 0, col.report());
    ok(n > 15000, `${n} corners checked`);
  });

  test('pods: 3C-4c-2b the data carry the foot and anchor points of the rams exactly as podRingStrut.ts computes them, and the eyes cover the open tube ends', () => {
    const st = ringHwStruts();
    eq(st.length, RING_STRUTS.length, 'one entry per ram of a segment');
    ok(Math.abs(meta.design.strutRadius - STRUT_RADIUS) < 1e-12 && Math.abs(meta.design.strutUnder - STRUT_UNDER) < 1e-12, 'ram radius and anchor depth under the rib are those of podRingStrut.ts');
    eq(JSON.stringify(meta.crossRibs), JSON.stringify(CROSS_RIBS), 'cross ribs');
    RING_STRUTS.forEach((def, i) => {
      const s = st[i], p = ringStrutPoints(def);
      eq(s.name, def.name, `${def.name}: name`);
      ok(s.side === def.side && s.u === def.u && s.zFoot === def.zFoot && s.footLift === def.footLift && s.zRib === def.zRib, `${def.name}: design numbers`);
      ok(Math.abs(s.t - p.t) < 1e-9, `${def.name}: t ${s.t} vs ${p.t}`);
      ok(dist2(s.foot, [p.foot[2], p.foot[1]]) < 1e-9, `${def.name}: foot (z, h) ${s.foot} vs ${p.foot[2]}, ${p.foot[1]}`);
      ok(dist2(s.anchor, [p.anchor[2], p.anchor[1]]) < 1e-9, `${def.name}: anchor (z, h) ${s.anchor} vs ${p.anchor[2]}, ${p.anchor[1]}`);
      // the anchor turns about the pole exactly as strutRotate does (the bearing turns with the segment, factor 1)
      for (const a of [0.02, 0.06, A_MAX]) {
        const r = strutRotate(p.anchor[2], p.anchor[1], a), q = posePoint('segment', s.anchor, a);
        ok(Math.abs(r[0] - q[0]) < 1e-9 && Math.abs(r[1] - q[1]) < 1e-9, `${def.name}: pose of the anchor at ${a}`);
      }
    });
    // the eyes cover the open tube ends (barrel of radius R at the foot, rod of 0.54 R at the anchor) and the cheeks leave 1 mm to the eye
    const { foot, anchor, cheekTh } = meta.design;
    ok(foot.eyeR >= STRUT_RADIUS && foot.eyeLen / 2 + 0.001 > STRUT_RADIUS, `the foot eye (${(foot.eyeR * 1000).toFixed(1)} mm) covers the barrel of ${STRUT_RADIUS * 1000} mm, the cheeks leave room`);
    ok(anchor.eyeR >= STRUT_RADIUS * 0.54 && anchor.eyeLen / 2 + 0.001 > STRUT_RADIUS * 0.54, `the anchor eye (${(anchor.eyeR * 1000).toFixed(1)} mm) covers the rod of ${(STRUT_RADIUS * 540).toFixed(1)} mm`);
    ok(cheekTh >= 0.004, 'the cheeks are at least 4 mm thick');
  });

  test('pods: 3C-4c-2b in the mesh, the eye of every foot block and bearing is centred on the foot or anchor point of its ram (fine and mid)', () => {
    const st = ringHwStruts();
    for (const lod of ['fine', 'mid'] as const) {
      const parts = ringHwParts(lod);
      for (let k = 0; k < 4; k++) {
        const jobs = [
          { what: 'foot', id: `bock${k}`, eye: meta.design.foot, at: (s: (typeof st)[number]) => s.foot },
          { what: 'anchor', id: `mount${k}`, eye: meta.design.anchor, at: (s: (typeof st)[number]) => s.anchor },
        ];
        for (const job of jobs) {
          const p = parts.get(job.id)!;
          for (const s of st) {
            const c = job.at(s);
            const seen = new Set<string>();
            let sz = 0, sh = 0, n = 0;
            for (let i = 0; i < p.vertices; i++) {
              const [t, h, z] = toLocal(p.position[i * 3], p.position[i * 3 + 1], p.position[i * 3 + 2], k);
              if (Math.abs(Math.abs(t - s.t) - job.eye.eyeLen / 2) > 1e-5) continue; // the two end faces of the eye
              if (Math.abs(Math.hypot(z - c[0], h - c[1]) - job.eye.eyeR) > 2e-5) continue; // on its rim
              const key = `${Math.round(t * 1e5)},${Math.round(h * 1e5)},${Math.round(z * 1e5)}`;
              if (seen.has(key)) continue; // split corners count once
              seen.add(key);
              sz += z; sh += h; n++;
            }
            ok(n >= 12, `${lod}/${job.id}/${s.name}: ${n} rim corners of the ${job.what} eye found`);
            ok(Math.abs(sz / n - c[0]) < 2e-5 && Math.abs(sh / n - c[1]) < 2e-5, `${lod}/${job.id}/${s.name}: the eye is centred on the ${job.what} point (${(sz / n).toFixed(5)}, ${(sh / n).toFixed(5)} vs ${c[0].toFixed(5)}, ${c[1].toFixed(5)})`);
          }
        }
      }
    }
  });

  test('pods: 3C-4c-2b in motion the bearings stay clear of the wall (at least 10 mm) from closed to full servo, in every level of detail', () => {
    let n = 0, worst = Infinity;
    for (const lod of RING_LODS) {
      for (let k = 0; k < 4; k++) {
        const mount = ringHwParts(lod).get(`mount${k}`);
        if (!mount) { eq(lod, 'coarse', `${lod}: only the coarse stage has no bearings`); continue; }
        for (let j = 0; j <= 8; j++) {
          const a = (A_MAX * j) / 8;
          for (let i = 0; i < mount.vertices; i++) {
            const [t, h, z] = toLocal(mount.position[i * 3], mount.position[i * 3 + 1], mount.position[i * 3 + 2], k);
            const [zp, hp] = posePoint('segment', [z, h], a);
            const wall = Math.sqrt(Math.max(linerRadius(zp) ** 2 - t * t, 0));
            worst = Math.min(worst, hp - wall);
            n++;
          }
        }
      }
    }
    ok(worst > 0.010, `the lowest corner of a bearing stays ${(worst * 1000).toFixed(1)} mm above the wall (10 mm required; measured 12.0 mm closed in 3C-4c-2b)`);
    ok(n > 20000, `${n} corners checked`);
  });
}
