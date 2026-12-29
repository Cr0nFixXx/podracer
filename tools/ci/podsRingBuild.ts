// ===== 3C-3c: die Hardware unter dem Ring im Spiel (podRing.ts `ringHardware`, podFlaps.ts `assembleBankFlaps`) =====
// Teil der Modultests von Teil 3 (aufgerufen aus unitPods.ts). Der Kern: die Lage, die der GPU-Shader (`flapHardwareMaterial`) aus den Vertex-Daten
// des Spielerpods rechnet, ist fuer JEDEN Scheitel dieselbe wie die der Mechanik in podRingHw.ts (`posePoint`). Damit sind Gelenkpunkt, Vorzeichen,
// Faktor je Glied und der Rahmen (t, h, z) zusammen abgesichert, nicht nur einzeln.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { PILOTS, PODS } from '../../src/game/data';
import { assembleHero } from '../../src/game/podAssembly';
import { RING_GAIN, RING_LINKS_IN_GAME, ringHardware, ringHwKey, ringLodFor } from '../../src/game/podRing';
import { posePoint, ringHwMeta, ringHwParts, ringHwPiece, ringHwStations, toLocal } from '../../src/game/podRingHw';
import type { Bench } from './unitPods';

/** Stufe des Spielerpods im Test: wie der Servo-Test (28 = mittlere Stufe der Ringdaten). */
const SEG = 28;
const TOL = 5e-5;

/** Zahl der Punkte (`pts`, Dreier) ohne Gegenstueck in `bucket` nach Verschiebung um `shift` (Raster 2 cm, Toleranz `tol`). */
function missing(bucket: THREE.BufferGeometry, pts: ArrayLike<number>, n: number, shift: THREE.Vector3, tol: number): number {
  const pos = bucket.getAttribute('position'), cell = 0.02, grid = new Map<string, number[]>();
  const ck = (x: number, y: number, z: number) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
  for (let i = 0; i < pos.count; i++) { const k = ck(pos.getX(i), pos.getY(i), pos.getZ(i)); const l = grid.get(k); if (l) l.push(i); else grid.set(k, [i]); }
  let miss = 0;
  for (let j = 0; j < n; j++) {
    const x = pts[j * 3] + shift.x, y = pts[j * 3 + 1] + shift.y, z = pts[j * 3 + 2] + shift.z;
    const cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell);
    let hit = false;
    for (let dx = -1; dx <= 1 && !hit; dx++) for (let dy = -1; dy <= 1 && !hit; dy++) for (let dz = -1; dz <= 1 && !hit; dz++) {
      const l = grid.get(`${cx + dx},${cy + dy},${cz + dz}`);
      if (l) for (const i of l) if (Math.abs(pos.getX(i) - x) < tol && Math.abs(pos.getY(i) - y) < tol && Math.abs(pos.getZ(i) - z) < tol) { hit = true; break; }
    }
    if (!hit) miss++;
  }
  return miss;
}

export function ringBuildTests({ test, ok, eq }: Bench) {
  test('3C-3c: the player Cinder carries the ring hardware tagged for the GPU hinge, and the pose the shader computes equals the mechanics of podRingHw', () => {
    const def = PODS.find((p) => p.id === 'cinder')!;
    const hero = assembleHero(def, SEG, (PILOTS.find((q) => q.id === def.pilotId) ?? PILOTS[0]).head);
    const build = ringHardware(SEG);
    const src = ringHwParts(ringLodFor(SEG));
    const stations = ringHwStations();
    const nVert = build.moving.reduce((a, m) => a + m.geo.attributes.position.count, 0);
    // 3C-4c-2a: the two-bar links (lo*, up*) are not built any more, the slanting rams (podRingStrut.ts) replace them; the data keep them until 3C-4c-2b
    const isLink = (id: string) => ringHwPiece(id).cls === 'lower' || ringHwPiece(id).cls === 'upper';
    const nLinks = [...src.keys()].filter(isLink).length;
    const dataMoving = [...src.keys()].filter((id) => ringHwPiece(id).cls !== 'static' && (RING_LINKS_IN_GAME || !isLink(id))).length;
    eq(build.moving.length, dataMoving, 'every moving part of the data (without the links) becomes one tagged piece');
    eq(build.moving.length + build.fixed.length + (RING_LINKS_IN_GAME ? 0 : nLinks), src.size, 'moving + fixed + the links not built = all parts of the stage');
    ok(nLinks === 32 && !RING_LINKS_IN_GAME && build.moving.length === 4 && build.fixed.length >= 9, `mid stage: 4 moving (the segment halves) and 9 fixed parts, the 32 links stay in the data (${build.moving.length} / ${build.fixed.length} / ${nLinks})`);
    ok(build.moving.every((m) => m.kind >= 0 && m.kind <= 4 && Number.isInteger(m.kind)), 'moving pieces use the five kinds of flapHardwareMaterial (0..4)');
    // the ratios of the links come from the fit of 3C-3b (lower about +5.7, upper about -3.8 to -4.4: a two-bar linkage as two rigid turns); the segment half has 1
    ok(build.moving.every((m) => Number.isFinite(m.gain) && Math.abs(m.gain) <= 8 * RING_GAIN), 'the factor of a link is its ratio times -RING_GAIN (a link may turn against the segment, ratio < 0)');
    ok(Math.abs(build.moving.find((m) => m.id.startsWith('mount'))!.gain + RING_GAIN) < 1e-12, 'the segment half of a link turns with factor 1 (signedGain = -RING_GAIN)');

    const angle = ringHwMeta().aMax / RING_GAIN; // flapAngle at full servo (1.05 * 1.06)
    let maxMove = 0;
    eq(hero.banks.length, 2, 'the player pod has two banks');
    for (const b of hero.banks) {
      const hw = b.flapHardware;
      ok(!!hw, 'the Cinder bank has flapHardware');
      if (!hw) continue;
      const P = hw.getAttribute('position'), N = hw.getAttribute('normal'), F = hw.getAttribute('aFlap'), FP = hw.getAttribute('aFlapPhi'), L = hw.getAttribute('aLiv');
      ok(P.count > 0 && P.count % nVert === 0, `flapHardware holds whole sets of the ring pieces (${P.count} vertices, ${nVert} per engine)`);
      let off: THREE.Vector3 | null = null;
      let at = 0, worstRest = 0, worstPose = 0, worstNormal = 0, badKind = 0;
      for (const m of build.moving) {
        const part = src.get(m.id)!;
        const { cls, k, s } = ringHwPiece(m.id);
        const st = cls === 'lower' || cls === 'upper' ? stations[s] : null;
        for (let j = 0; j < part.vertices; j++, at++) {
          const e0 = [part.position[j * 3], part.position[j * 3 + 1], part.position[j * 3 + 2]] as const;
          const px = P.getX(at), py = P.getY(at), pz = P.getZ(at);
          if (!off) off = new THREE.Vector3(px - e0[0], py - e0[1], pz - e0[2]);
          // at rest the vertex sits where Blender put it, shifted by the offset of the engine (one offset for all vertices)
          worstRest = Math.max(worstRest, Math.abs(px - e0[0] - off.x), Math.abs(py - e0[1] - off.y), Math.abs(pz - e0[2] - off.z));
          if (L.getZ(at) !== m.kind) badKind++;
          // the normal at rest is the one of Blender (the tagging turns it with the piece, no more)
          worstNormal = Math.max(worstNormal, Math.abs(N.getX(at) - part.normal[j * 3]), Math.abs(N.getY(at) - part.normal[j * 3 + 1]), Math.abs(N.getZ(at) - part.normal[j * 3 + 2]));
          // the pose of the shader (flapHardwareMaterial, positionNode): rotation about the tangent axis through the hinge by `signedGain * flapAngle`
          const hx = F.getX(at), hy = F.getY(at), hz = F.getZ(at), th = F.getW(at) * angle, phi = FP.getX(at);
          const cp = Math.cos(phi), sp = Math.sin(phi), ca = Math.cos(th), sa = Math.sin(th);
          const dx = px - hx, dy = py - hy, dz = pz - hz;
          const lx = dx * cp - dy * sp, ly = dx * sp + dy * cp;
          const ny = ly * ca - dz * sa, nz = ly * sa + dz * ca;
          const ox = hx + lx * cp + ny * sp, oy = hy - lx * sp + ny * cp, oz = hz + nz;
          // in the frame of the segment (t, h, z), relative to the engine axis, compared with the mechanics
          const s0 = toLocal(e0[0], e0[1], e0[2], k);
          const s1 = toLocal(ox - off.x, oy - off.y, oz - off.z, k);
          const want = posePoint(cls, st, [s0[2], s0[1]], RING_GAIN * angle);
          worstPose = Math.max(worstPose, Math.abs(s1[2] - want[0]), Math.abs(s1[1] - want[1]), Math.abs(s1[0] - s0[0]));
          maxMove = Math.max(maxMove, Math.hypot(s1[2] - s0[2], s1[1] - s0[1]));
        }
      }
      eq(at, nVert, 'the pieces of the first engine come first and in the order of the data');
      // the offset estimated from the data must be the real offset of the first engine of the bank (a wrong one is self-consistent and would pass every check below)
      ok(!!off && off.distanceTo(b.engines[0].off) < 1e-5, `the hardware sits at the offset of the first engine of the bank (${off ? off.toArray().map((x) => x.toFixed(4)) : 'none'} vs ${b.engines[0].off.toArray().map((x) => x.toFixed(4))})`);
      ok(worstRest < TOL, `at rest every vertex is where Blender put it plus the engine offset (worst ${worstRest})`);
      ok(worstPose < TOL, `the shader pose at full servo equals posePoint of podRingHw for every vertex of every piece (worst ${worstPose})`);
      eq(badKind, 0, 'aLiv.z carries the material kind of the piece');
      ok(worstNormal < 1e-4, `at rest the normals are those of Blender (worst ${worstNormal})`);
      // fixed pieces: in the hull bucket of their key, moved by the offset of the engine (same frame as flapHardware)
      for (const f of ringHardware(SEG).fixed) {
        const part = src.get(f.id)!;
        const bucket = b.buckets.get(ringHwKey(f.kind));
        ok(!!bucket, `the bank has a '${ringHwKey(f.kind)}' bucket for the fixed piece ${f.id}`);
        if (bucket && off) eq(missing(bucket, part.position, part.vertices, off, 2e-4), 0, `${f.id}: every vertex lies in the '${ringHwKey(f.kind)}' bucket, moved by the engine offset only (measured in 3C-3c: no pivot shift)`);
        f.geo.dispose();
      }
    }
    ok(maxMove > 0.1, `the parts really move at full servo (largest travel ${maxMove.toFixed(3)} m)`);
    build.moving.forEach((m) => m.geo.dispose());
    build.fixed.forEach((m) => m.geo.dispose());
    hero.owned.forEach((g) => g.dispose());
  });

  test('3C-3c: fixed ring pieces go into the hull buckets of the engine, rivals get no ring hardware', () => {
    eq([0, 1, 2, 3, 4, 5].map(ringHwKey), ['dark', 'steel', 'chrome', 'copper', 'copper', 'glow'], 'material kind of a fixed piece -> bucket key (5 = the red seam strip glows)');
    const fixed = ringHardware(SEG).fixed;
    eq(fixed.map((f) => f.id).sort(), [...ringHwParts(ringLodFor(SEG)).keys()].filter((id) => ringHwPiece(id).cls === 'static').sort(), 'fixed = bearing blocks, louvres and the strip');
    ok(fixed.every((f) => f.geo.index && f.geo.attributes.position.count > 0 && f.geo.attributes.normal), 'fixed pieces are indexed with normals');
    fixed.forEach((f) => f.geo.dispose());
    const flaps = readFileSync('src/game/podFlaps.ts', 'utf8').replace(/\/\/.*$/gm, '');
    ok(/if \(cfg\.ring\) \{[\s\S]*?if \(!isOpponent\) \{[\s\S]*?ringHardware\(seg\)[\s\S]*?tagHardwarePiece\(m\.geo, hinge, m\.phi, m\.gain, m\.kind as HwKind\)[\s\S]*?cowlPb\.add\(ringHwKey\(s\.kind\)/.test(flaps),
      'assembleBankFlaps: ring hardware only for the player pod (not isOpponent), moving pieces tagged, fixed ones into cowlPb');
    // the Cinder has ONE engine per bank (offset 0 inside the bank), so a forgotten engine offset cannot be seen on it: guard the two lines at the source (mutants M04 and M07 of 3C-3c)
    ok(/new THREE\.Vector3\(eng\.off\.x \+ m\.hinge\.x, eng\.off\.y \+ m\.hinge\.y, eng\.off\.z \+ m\.hinge\.z\)/.test(flaps), 'moving ring pieces: the hinge carries the offset of the engine');
    ok(/cowlPb\.add\(ringHwKey\(s\.kind\), s\.geo, M4\.t\(eng\.off\.x, eng\.off\.y, eng\.off\.z\)\)/.test(flaps), 'fixed ring pieces: moved by the offset of the engine');
    eq((flaps.match(/ringHardware\(/g) || []).length, 1, 'ringHardware: exactly one call (in assembleBankFlaps)');
  });
}
