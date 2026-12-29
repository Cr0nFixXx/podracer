// ===== 3C-4c-2a: die schraeg liegenden Zylinder unter dem Segmentring (podRingStrut.ts, Bau in podFlaps.ts `assembleBankFlaps`) =====
// Teil der Modultests von Teil 3 (aufgerufen aus unitPods.ts). Der Kern: die Lage, die der GPU-Shader (`flapRamMaterial`) fuer den Anker des Zylinders aus den
// Vertex-Daten des Spielerpods rechnet, ist dieselbe wie die der Mechanik (`strutRotate`). Gelenk, Vorzeichen und Rahmen sind damit zusammen abgesichert.
import { readFileSync } from 'node:fs';
import { PILOTS, PODS } from '../../src/game/data';
import { assembleHero } from '../../src/game/podAssembly';
import { RING_GAIN, RING_POLE, ringHardware } from '../../src/game/podRing';
import { ringHwParts, toLocal, toWorld } from '../../src/game/podRingHw';
import { RING } from '../../src/game/podSegRing';
import { CROSS_RIBS, RING_STRUTS, STRUT_POLE, STRUT_RADIUS, hLiner, hRibBottom, ringStrutPoints, strutClearance, strutLength, strutRotate } from '../../src/game/podRingStrut';
import type { Bench } from './unitPods';

const SEG = 28; // mittlere Stufe, wie die anderen Ring-Tests
const SERVO_MAX = 1.05 * 1.06;
const A_NOW = RING_GAIN * SERVO_MAX;

export function ringStrutTests({ test, ok, eq }: Bench) {
  test('3C-4c-2a: the struts hang between the wall and a cross rib, the pole and the ribs are those of the ring and of the Blender script', () => {
    ok(Math.abs(STRUT_POLE.z - RING_POLE.z) < 1e-12 && Math.abs(STRUT_POLE.h - RING_POLE.r) < 1e-12, `pole ${STRUT_POLE.z}, ${STRUT_POLE.h} equals RING_POLE`);
    const py = readFileSync('tools/harness/pods_cinder_ringhw.py', 'utf8');
    const m = /CROSS_RIBS\s*=\s*\[([^\]]*)\]/.exec(py);
    ok(!!m, 'CROSS_RIBS is in the Blender script');
    eq(JSON.stringify(m![1].split(',').map(Number)), JSON.stringify([...CROSS_RIBS]), 'the cross ribs are the numbers of the Blender script');
    eq(RING_STRUTS.length, 2, 'two struts per segment');
    eq(RING_STRUTS.map((s) => s.side).sort().join(), '-1,1', 'one strut on each side of the segment middle');
    for (const s of RING_STRUTS) {
      const p = ringStrutPoints(s);
      ok(s.zFoot > RING.z0 && s.zFoot < RING.z1 + 0.2, `${s.name}: the foot lies under the ring`);
      ok(CROSS_RIBS.includes(s.zRib), `${s.name}: the anchor hangs at a cross rib (z ${s.zRib})`);
      ok(Math.abs(p.foot[1] - hLiner(s.zFoot, p.t) - s.footLift) < 1e-12 && p.foot[1] - hLiner(s.zFoot, p.t) > STRUT_RADIUS * 0.9, `${s.name}: the foot pin lies ${(s.footLift * 1000).toFixed(0)} mm over the wall, more than the tube radius`);
      ok(p.anchor[1] < hRibBottom(s.zRib, p.t), `${s.name}: the anchor lies under the lower edge of its rib`);
      ok(Math.abs(p.t) > 0.12 + STRUT_RADIUS + 0.03, `${s.name}: t ${p.t.toFixed(3)} m is clear of the louvre pack (half width 0.12 m)`);
    }
  });

  test('3C-4c-2a: a strut lengthens by a factor of about 1.3 at the planned lift, never as a radial ram would (42 to 50 mm shut, 459 to 619 mm open)', () => {
    const want = { a: [0.721, 0.923], b: [0.620, 0.809] } as const; // shut and open at RING_GAIN 0.33 for the built foot heights (a 30 mm, b 20 mm); the plan of 3C-4c-1 used 22 mm (929 / 808)
    for (const s of RING_STRUTS) {
      const p = ringStrutPoints(s), a33 = 0.33 * SERVO_MAX;
      const l0 = strutLength(p, 0), l33 = strutLength(p, a33), l44 = strutLength(p, 0.44 * SERVO_MAX);
      ok(Math.abs(l0 - want[s.name][0]) < 0.004 && Math.abs(l33 - want[s.name][1]) < 0.004, `${s.name}: shut ${(l0 * 1000).toFixed(0)} mm, open at 0.33 ${(l33 * 1000).toFixed(0)} mm (planned ${want[s.name][0] * 1000} / ${want[s.name][1] * 1000})`);
      ok(l33 / l0 > 1.15 && l33 / l0 < 1.45 && l44 / l0 < 1.6, `${s.name}: factor ${(l33 / l0).toFixed(2)} at 0.33, ${(l44 / l0).toFixed(2)} at 0.44`);
      // strut b (foot behind, anchor ahead) draws in by a few mm at first (the anchor moves towards the foot while it lifts), then it only grows
      let minL = l0, minAt = 0;
      for (let i = 0; i <= 120; i++) { const l = strutLength(p, (a33 * i) / 120); if (l < minL) { minL = l; minAt = i; } }
      ok(l0 - minL < 0.005, `${s.name}: the draw-in is ${((l0 - minL) * 1000).toFixed(1)} mm at most`);
      let prev = minL - 1e-9;
      for (let i = minAt; i <= 120; i++) { const l = strutLength(p, (a33 * i) / 120); ok(l > prev, `${s.name}: from the smallest length on, the ram only grows (step ${i})`); prev = l; }
    }
  });

  test('3C-4c-2a: shut, the tube clears the wall, the skin and the other cross ribs; open at 0.33 it stays off the wall', () => {
    for (const s of RING_STRUTS) {
      const c = strutClearance(s, 0.33 * SERVO_MAX);
      ok(c.wall > 0.001, `${s.name}: wall ${(c.wall * 1000).toFixed(1)} mm`);
      ok(c.rib > 0.003, `${s.name}: cross ribs ${(c.rib * 1000).toFixed(1)} mm`);
      ok(c.skin > 0.02, `${s.name}: skin ${(c.skin * 1000).toFixed(1)} mm`);
      ok(c.wallOpen > 0.001, `${s.name}: open, wall ${(c.wallOpen * 1000).toFixed(1)} mm`);
    }
  });

  test('3C-4c-2a: the player Cinder builds the rams, the shader pose of the anchor equals the mechanics at full servo, and the links are gone from the game', () => {
    ok(['fine', 'mid', 'coarse'].every((lod) => ![...ringHwParts(lod as 'fine').keys()].some((id) => /^(lo|up)\d/.test(id))), 'the data hold no links any more (3C-4c-2b: the rams replace them)');
    ok(ringHardware(SEG).moving.every((m) => m.id.startsWith('mount')), 'the moving ring hardware is the segment half only');
    const def = PODS.find((p) => p.id === 'cinder')!;
    const hero = assembleHero(def, SEG, (PILOTS.find((q) => q.id === def.pilotId) ?? PILOTS[0]).head);
    const sides = SEG >= 40 ? 16 : SEG >= 28 ? 12 : 8, per = (sides + 1) * 2, pieces = 4 * RING_STRUTS.length * 3;
    const angle = SERVO_MAX; // flapAngle at full servo
    for (const b of hero.banks) {
      const g = b.rams;
      ok(!!g, 'the Cinder bank has rams');
      if (!g) continue;
      eq(g.getAttribute('position').count, b.engines.length * pieces * per, `${pieces} ram pieces per engine, ${per} vertices each`);
      const C = g.getAttribute('aCowl'), F = g.getAttribute('aFlapPt'), H = g.getAttribute('aHinge'), P = g.getAttribute('aFlapPhi'), L = g.getAttribute('aLiv');
      let worstFoot = 0, worstAnchor = 0, worstPose = 0, badGain = 0, badKind = 0;
      for (let n = 0; n < pieces; n++) { // the first engine comes first: segment, strut, kind
        const v = n * per, sd = RING_STRUTS[Math.floor((n % 6) / 3)], kind = n % 3;
        const phi = P.getX(v), k = Math.round(((phi * 180) / Math.PI - 45) / 90);
        ok(k >= 0 && k <= 3, `piece ${n}: segment ${k}`);
        const eo = b.engines[0].off, pts = ringStrutPoints(sd);
        const fw = toWorld(pts.foot[0], pts.foot[1], pts.foot[2], k), aw = toWorld(pts.anchor[0], pts.anchor[1], pts.anchor[2], k);
        worstFoot = Math.max(worstFoot, Math.abs(C.getX(v) - eo.x - fw[0]), Math.abs(C.getY(v) - eo.y - fw[1]), Math.abs(C.getZ(v) - eo.z - fw[2]));
        worstAnchor = Math.max(worstAnchor, Math.abs(F.getX(v) - eo.x - aw[0]), Math.abs(F.getY(v) - eo.y - aw[1]), Math.abs(F.getZ(v) - eo.z - aw[2]));
        if (Math.abs(H.getW(v) + RING_GAIN) > 1e-6) badGain++; // Float32 attribute
        if (L.getZ(v) !== kind) badKind++;
        // the pose of the shader (flapRamMaterial): the anchor turns about the tangent axis through the hinge by signedGain * flapAngle
        const hx = H.getX(v), hy = H.getY(v), hz = H.getZ(v), th = H.getW(v) * angle;
        const cp = Math.cos(phi), sp = Math.sin(phi), ca = Math.cos(th), sa = Math.sin(th);
        const rx = F.getX(v) - hx, ry = F.getY(v) - hy, rz = F.getZ(v) - hz;
        const lx = rx * cp - ry * sp, ly = rx * sp + ry * cp, ny = ly * ca - rz * sa, nz = ly * sa + rz * ca;
        const ox = hx + lx * cp + ny * sp, oy = hy - lx * sp + ny * cp, oz = hz + nz;
        const s1 = toLocal(ox - eo.x, oy - eo.y, oz - eo.z, k);
        const want = strutRotate(pts.anchor[2], pts.anchor[1], A_NOW);
        worstPose = Math.max(worstPose, Math.abs(s1[2] - want[0]), Math.abs(s1[1] - want[1]), Math.abs(s1[0] - pts.anchor[0]));
      }
      ok(worstFoot < 1e-5 && worstAnchor < 1e-5, `foot and anchor sit where the data put them (worst ${worstFoot.toExponential(1)} / ${worstAnchor.toExponential(1)})`);
      ok(worstPose < 5e-5, `the shader pose of the anchor at full servo equals strutRotate for every piece (worst ${worstPose.toExponential(2)})`);
      eq(badGain, 0, 'the hinge carries -RING_GAIN (like the segment half of the hardware)');
      eq(badKind, 0, 'aLiv.z carries barrel, rod, gland');
    }
    hero.owned.forEach((g) => g.dispose());
  });

  test('3C-4c-2a: only the player pod builds the rams, they are built after the hardware, and the ring hinge feeds them', () => {
    const flaps = readFileSync('src/game/podFlaps.ts', 'utf8').replace(/\/\/.*$/gm, '');
    ok(/if \(cfg\.ring\) \{[\s\S]*?if \(!isOpponent\) \{[\s\S]*?ringHardware\(seg\)[\s\S]*?for \(let k = 0; k < 4; k\+\+\) \{[\s\S]*?const phi = segAngle\(k\), signedGain = -RING_GAIN;[\s\S]*?for \(const sd of RING_STRUTS\)[\s\S]*?makeRadialRamTube\(cowlPt, flapPt, hinge, phi, signedGain, STRUT_RADIUS, kind, strutSides\)/.test(flaps),
      'assembleBankFlaps: the rams of the ring are built only for the player pod, at the exact segment angle with the signed gain of the segment half');
    ok(/new THREE\.Vector3\(eng\.off\.x \+ fw\[0\], eng\.off\.y \+ fw\[1\], eng\.off\.z \+ fw\[2\]\)/.test(flaps) && /new THREE\.Vector3\(eng\.off\.x \+ aw\[0\], eng\.off\.y \+ aw\[1\], eng\.off\.z \+ aw\[2\]\)/.test(flaps),
      'foot and anchor carry the offset of the engine (the Cinder has one engine per bank, a forgotten offset would not show on it)');
  });
}
