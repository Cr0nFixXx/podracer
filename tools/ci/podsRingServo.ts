// ===== 3C-4a: der Servo am Segmentring (src/game/podRingServo.ts), Baustein ohne Einbau =====
// Teil der Modultests von Teil 3 (aufgerufen aus unitPods.ts). Gehalten wird: (1) welches Segment innen / aussen und oben / unten ist, auch gegen die Blender-Daten,
// (2) das Vorzeichen von `ringInside` gegen `flapTarget` (welche Bank oeffnet beim Lenken), (3) der Faktor je Segment (Bereich, Mittel 1, Spiegelung, Bremse),
// (4) Null bleibt Null und nichts geht ueber den Anschlag, bis zu dem die Hardware nachgerechnet ist (`aMax`), (5) der Verzug des unteren Paars,
// (6) der echte `FlapServos` bleibt unter dem Anschlag, (7) das Modul bleibt rein.
// 3C-4b (Einbau): (8) der Versatz je Segment und der Shader-Zwilling der Segmentwahl, (9) Quelltext-Waechter: nur der Ring-Racer, nur die Hardware.
import { readFileSync } from 'node:fs';
import { PODS } from '../../src/game/data';
import { flapConfigFor } from '../../src/game/podFlaps';
import { RING_GAIN, ringAngle, ringParts } from '../../src/game/podRing';
import {
  RING_BRAKE_FADE, RING_DT_MAX, RING_LAG_BOTTOM, RING_SEGS, RING_SERVO_MAX, RING_SPLIT, RingSegServo,
  ringInside, ringSegFacesCenter, ringSegIndex, ringSegIsTop, ringSegLag, ringSegMult, ringSegTarget,
} from '../../src/game/podRingServo';
import { ringHwMeta } from '../../src/game/podRingHw';
import { RING_LODS } from '../../src/game/podSegRing';
import { FlapServos, flapTarget } from '../../src/game/rotor';
import type { Bench } from './unitPods';

const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
const near = (a: number, b: number, tol = 1e-12) => Math.abs(a - b) <= tol;
const SIDES = [-1, 1], STEER = [-1, -0.5, 0, 0.5, 1], DEMAND = [0, 0.25, 0.5, 1];

export function ringServoTests({ test, ok, eq, throws }: Bench) {
  test('pods: 3C-4a the four segments are told apart by side and height, and the module agrees with the Blender data', () => {
    eq(RING_SEGS, 4, 'four segments');
    eq(JSON.stringify([0, 1, 2, 3].filter((k) => ringSegFacesCenter(k, -1))), '[0,1]', 'left bank: the segments at 45 and 135 degrees face +x, the vehicle centre');
    eq(JSON.stringify([0, 1, 2, 3].filter((k) => ringSegFacesCenter(k, 1))), '[2,3]', 'right bank: the segments at 225 and 315 degrees face -x, the vehicle centre');
    eq(JSON.stringify([0, 1, 2, 3].map((k) => ringSegIsTop(k))), '[true,false,false,true]', 'top pair 315 and 45 degrees, bottom pair 135 and 225');
    eq(JSON.stringify([0, 1, 2, 3].map((k) => ringSegLag(k))), JSON.stringify([0, RING_LAG_BOTTOM, RING_LAG_BOTTOM, 0]), 'only the bottom pair lags');
    for (const lod of RING_LODS) {
      const idx = ringParts(lod).map((p) => ringSegIndex(ringAngle(p))).sort();
      eq(JSON.stringify(idx), '[0,1,2,3]', `${lod}: the four parts of the data map to the four indices`);
    }
    // jeder Winkel ist erlaubt, auch ueber die Naht bei 0 / 2 pi
    for (const [ang, want] of [[0.1, 0], [-0.1, 3], [3.2, 2], [6.2, 3], [2.2, 1], [-3.0, 2], [0.1 + 2 * Math.PI, 0]]) eq(ringSegIndex(ang), want, `angle ${ang} rad belongs to segment ${want}`);
    for (const bad of [-1, 4, 1.5, NaN]) throws(() => ringSegMult(bad, 1, 0, 0), /ring segment/);
  });

  test('pods: 3C-4a ringInside has the sign of flapTarget: the bank that opens for the steering is the inside bank', () => {
    for (const s of [-1, -0.5, 0.5, 1]) {
      const l = flapTarget(-1, s, 0, 0, 1, 0, 0), r = flapTarget(1, s, 0, 0, 1, 0, 0);
      ok(Math.abs(l - r) > 0.2, `steering ${s}: flapTarget opens one bank clearly more (${l.toFixed(3)} / ${r.toFixed(3)})`);
      const il = ringInside(-1, s), ir = ringInside(1, s);
      eq(il > ir, l > r, `steering ${s}: the bank flapTarget opens more is the one ringInside calls inside`);
      ok(near(il + ir, Math.abs(s)) && Math.min(il, ir) === 0, `steering ${s}: only one bank is inside, with |steering|`);
    }
    for (const side of SIDES) eq(ringInside(side, 0), 0, 'no steering: no bank is inside');
    eq(ringInside(-1, 5), 1, 'clamped to 1');
  });

  test('pods: 3C-4a the factor per segment stays in 0.6..1.15, averages 1 for every input, mirrors left to right, and braking evens it out', () => {
    let hi = 0, lo = 9;
    for (const side of SIDES) for (const s of STEER) for (const d of DEMAND) {
      let sum = 0;
      for (let k = 0; k < RING_SEGS; k++) {
        const m = ringSegMult(k, side, s, d);
        ok(m >= 0.6 && m <= 1.15 + 1e-12, `k ${k} side ${side} steer ${s} demand ${d}: ${m} in 0.6..1.15`);
        hi = Math.max(hi, m); lo = Math.min(lo, m);
        sum += m;
        ok(near(m, ringSegMult(RING_SEGS - 1 - k, -side, -s, d)), `mirror: segment ${k} of side ${side} equals segment ${RING_SEGS - 1 - k} of side ${-side} at steering ${-s}`);
        if (s === 0) eq(m, 1, 'straight ahead: every segment 1');
        if (ringInside(side, s) === 0) eq(m, 1, 'the outer bank is not split');
        else eq(m >= 1, ringSegFacesCenter(k, side), `k ${k}: segments facing the centre open more, the others less`);
      }
      ok(near(sum / RING_SEGS, 1), `side ${side} steer ${s} demand ${d}: mean ${sum / RING_SEGS}`);
    }
    ok(near(hi, 1 + RING_SPLIT) && near(lo, 1 - RING_SPLIT), `extremes ${lo} / ${hi}`);
    ok(near(RING_SPLIT, 0.15) && near(RING_BRAKE_FADE, 0.7), 'design values: split 15 %, brake takes 70 % of it');
    ok(near(ringSegMult(1, -1, 1, 0), 1.15) && near(ringSegMult(2, -1, 1, 0), 0.85), 'full inside lean without brake: +15 % and -15 %');
    ok(near(ringSegMult(1, -1, 1, 1), 1.045) && near(ringSegMult(2, -1, 1, 1), 0.955), 'full brake: only +-4.5 % remain');
    ok(near(ringSegMult(1, -1, 0.5, 0.5), 1 + 0.15 * 0.5 * 0.65), 'half steering and half brake: 0.15 * 0.5 * (1 - 0.7 * 0.5)');
    // Eingaben ausserhalb des Bereichs werden geklemmt, Seite 0 ist die rechte Bank (wie FlapServos.angle: kleiner 0 = links, sonst rechts)
    ok(near(ringSegMult(1, -1, 1, 5), ringSegMult(1, -1, 1, 1)) && near(ringSegMult(1, -1, 1, -3), ringSegMult(1, -1, 1, 0)), 'a brake demand outside 0..1 is clamped');
    ok(near(ringSegMult(1, -1, 9, 0), 1.15) && near(ringSegMult(2, 1, -9, 0), 1.15), 'a steering outside -1..1 is clamped');
    for (let k = 0; k < RING_SEGS; k++) {
      eq(ringSegFacesCenter(k, 0), ringSegFacesCenter(k, 1), `segment ${k}: side 0 is the right bank`);
      for (const s of STEER) eq(ringSegMult(k, 0, s, 0.3), ringSegMult(k, 1, s, 0.3), `segment ${k} steering ${s}: side 0 is the right bank`);
    }
    eq(ringInside(0, 1), ringInside(1, 1), 'ringInside: side 0 is the right bank');
  });

  test('pods: 3C-4a closed stays closed, the target grows with the bank and never passes the stop up to which the hardware is checked (aMax)', () => {
    const aMax = ringHwMeta().aMax;
    ok(near(RING_SERVO_MAX, 1.05 * 1.06), 'RING_SERVO_MAX is the largest FlapServos.angle (1.05 * 1.06)');
    ok(near(RING_GAIN * RING_SERVO_MAX, aMax, 1e-9), `RING_GAIN * RING_SERVO_MAX equals the aMax of the hardware data (${aMax})`);
    let clamped = 0;
    for (const side of SIDES) for (const s of STEER) for (const d of DEMAND) for (let k = 0; k < RING_SEGS; k++) {
      eq(ringSegTarget(k, side, 0, s, d), 0, 'closed: exactly 0');
      eq(ringSegTarget(k, side, -0.3, s, d), 0, 'a negative bank angle is closed');
      let prev = 0;
      for (let a = 0; a <= RING_SERVO_MAX + 0.2; a += 0.01) {
        const t = ringSegTarget(k, side, a, s, d);
        ok(t >= prev - 1e-15, `monotone in the bank angle (k ${k}, a ${a.toFixed(2)})`);
        ok(t <= RING_SERVO_MAX + 1e-15, `k ${k} a ${a.toFixed(2)}: target ${t} not above the servo stop`);
        ok(RING_GAIN * t <= aMax + 1e-12, `k ${k} a ${a.toFixed(2)}: ${(RING_GAIN * t).toFixed(5)} rad not above aMax ${aMax.toFixed(5)}`);
        if (t === RING_SERVO_MAX && a * ringSegMult(k, side, s, d) > RING_SERVO_MAX) clamped++;
        prev = t;
      }
    }
    ok(clamped > 100, `the stop is really reached by factors above 1 (${clamped} samples were clamped)`);
    ok(near(ringSegTarget(1, -1, 0.5, 0, 0), 0.5), 'without steering the segment follows the bank angle one to one');
  });

  test('pods: 3C-4a the bottom pair lags with a first-order delay, the top pair follows at once, nothing overshoots and the frame rate does not matter', () => {
    const top = [0, 3], bottom = [1, 2];
    const bank = new RingSegServo(-1);
    for (let i = 1; i <= 120; i++) {
      const t = i / 240, a = bank.step(1 / 240, 1, 0, 0);
      for (const k of top) eq(a[k], 1, 'top pair: no delay');
      for (const k of bottom) {
        ok(near(a[k], 1 - Math.exp(-t / RING_LAG_BOTTOM), 1e-12), `bottom pair at ${(t * 1000).toFixed(1)} ms: ${a[k]} equals 1 - exp(-t / tau)`);
        ok(a[k] <= 1 && (i < 90 ? a[k] < 1 : true), 'no overshoot, still below the target before 90 steps');
      }
    }
    // Zeitkonstante: nach tau 63,2 %
    const b2 = new RingSegServo(1);
    let v = 0;
    for (let i = 0; i < 25; i++) v = b2.step(RING_LAG_BOTTOM / 25, 1, 0, 0)[1];
    ok(near(v, 1 - Math.exp(-1), 1e-9), `after tau the bottom pair is at ${v} (63.2 %)`);
    // Bildrate: ein grosser Schritt gleich viele kleine
    const one = new RingSegServo(-1), many = new RingSegServo(-1);
    one.step(0.05, 0.8, 0.4, 0.2);
    for (let i = 0; i < 50; i++) many.step(0.001, 0.8, 0.4, 0.2);
    for (let k = 0; k < RING_SEGS; k++) ok(near(one.a[k], many.a[k], 1e-12), `segment ${k}: one step of 50 ms equals 50 steps of 1 ms`);
    // Loslassen: das untere Paar klingt ab, nie unter 0, Null bleibt Null
    const rel = new RingSegServo(-1);
    for (let i = 0; i < 60; i++) rel.step(1 / 60, 1, 0, 0);
    for (let i = 1; i <= 120; i++) {
      const a = rel.step(1 / 240, 0, 0, 0);
      for (const k of top) eq(a[k], 0, 'top pair closes at once');
      for (const k of bottom) ok(a[k] >= 0 && a[k] <= 1, 'bottom pair decays inside 0..1');
    }
    ok(near(rel.a[1], Math.exp(-0.5 / RING_LAG_BOTTOM), 1e-12) && rel.a[1] > 0, `after 0.5 s of release the bottom pair is at exp(-0.5 / tau) = ${Math.exp(-0.5 / RING_LAG_BOTTOM)}: almost closed, not exactly`);
    for (let i = 0; i < 600; i++) rel.step(1 / 60, 0, 0, 0);
    for (let k = 0; k < RING_SEGS; k++) eq(rel.a[k], 0, `segment ${k} is closed again, exactly 0 (the lagging pair snaps shut below RING_SNAP)`);
    const snap = new RingSegServo(-1);
    for (let i = 0; i < 80; i++) snap.step(1 / 60, 1, 0, 0);
    for (let k = 0; k < RING_SEGS; k++) eq(snap.a[k], 1, `segment ${k} reaches its target exactly (snap)`);
    const near2 = new RingSegServo(-1);
    for (let i = 0; i < 30; i++) near2.step(1 / 60, 1, 0, 0);
    ok(near2.a[1] < 1 && near2.a[1] > 1 - 1e-6, `after 0.5 s the bottom pair is 1 - ${(1 - near2.a[1]).toExponential(2)}: on the exponential, not yet snapped to the target`);
    // Anlauf von oben nach unten: waehrend des Oeffnens ist das obere Paar immer vorn
    const ramp = new RingSegServo(1);
    for (let i = 1; i <= 30; i++) {
      const a = ramp.step(1 / 120, i / 30, 0, 0);
      ok(a[0] >= a[1] && a[3] >= a[2], `ramp step ${i}: the top pair leads the bottom pair`);
    }
    // Schritte ohne Zeit und zu grosse Schritte
    const st = new RingSegServo(1);
    st.step(0.05, 1, 0, 0);
    const keep = st.a.slice();
    for (const dt of [0, -1, NaN]) {
      st.step(dt, 1, 0, 0);
      eq(JSON.stringify(st.a), JSON.stringify(keep), `dt ${dt}: the lagging pair does not move`);
    }
    const big = new RingSegServo(1), cap = new RingSegServo(1);
    big.step(5, 1, 0, 0); cap.step(RING_DT_MAX, 1, 0, 0);
    eq(JSON.stringify(big.a), JSON.stringify(cap.a), 'a step longer than RING_DT_MAX counts as RING_DT_MAX');
    big.reset();
    eq(JSON.stringify(big.a), '[0,0,0,0]', 'reset closes the ring');
  });

  test('pods: 3C-4a the real FlapServos drives the ring segments without passing the hardware limit, and the split shows in the picture', () => {
    const aMax = ringHwMeta().aMax;
    const sv = new FlapServos(), banks = [new RingSegServo(-1), new RingSegServo(1)];
    let maxBank = 0, maxSeg = 0, split = 0;
    for (let i = 1; i <= 960; i++) {
      const t = i / 60, ph = t % 8;
      const steer = ph < 2 ? 0 : ph < 4 ? 1 : ph < 6 ? -1 : 0.5;
      const brake = ph >= 3 && ph < 3.7 ? 1 : 0, air = ph >= 5 && ph < 5.6 ? 1 : 0, boost = ph < 1 ? 1 : 0;
      sv.step(t, steer, brake, air, 1, boost);
      const demand = Math.max(air, brake * 0.82);
      for (const b of banks) {
        const bank = sv.angle(b.side);
        maxBank = Math.max(maxBank, bank);
        const a = b.step(1 / 60, bank, steer, demand);
        for (const v of a) maxSeg = Math.max(maxSeg, v);
        split = Math.max(split, Math.max(...a) - Math.min(...a));
      }
    }
    ok(maxBank > 0.9 && maxBank <= RING_SERVO_MAX + 1e-12, `the bank angle reaches ${maxBank.toFixed(3)} and stays at or under the stop ${RING_SERVO_MAX.toFixed(3)}`);
    ok(RING_GAIN * maxSeg <= aMax + 1e-12, `no segment passes aMax (${(RING_GAIN * maxSeg).toFixed(5)} <= ${aMax.toFixed(5)})`);
    ok(split > 0.08, `inside and outside segments of one bank differ by up to ${split.toFixed(3)} servo units while steering`);
  });

  test('pods: 3C-4a podRingServo.ts stays a pure module (only podSegRing.ts imported, no three, no browser code, no randomness)', () => {
    const src = strip(readFileSync('src/game/podRingServo.ts', 'utf8'));
    const imports = [...src.matchAll(/^import [^;]* from '([^']+)'/gm)].map((m) => m[1]);
    eq(JSON.stringify(imports), JSON.stringify(['./podSegRing']), 'the only import is podSegRing.ts');
    ok(!/\b(THREE|three|window|document|performance|Date|requestAnimationFrame)\b|Math\.random/.test(src), 'no three, no browser code, no clock, no randomness');
  });

  test('pods: 3C-4b the offsets of the ring servo give the angle of every segment again, and the shader picks the segment the way ringSegIndex does', () => {
    const out = { v: [9, 9, 9, 9], set(x: number, y: number, z: number, w: number) { this.v = [x, y, z, w]; } };
    const bank = new RingSegServo(-1);
    for (let i = 0; i < 40; i++) bank.step(1 / 60, 0.9, 0.7, 0.2);
    bank.offsets(0.9, out);
    for (let k = 0; k < RING_SEGS; k++) ok(near(0.9 + out.v[k], bank.a[k]), `segment ${k}: bank angle plus offset equals the segment angle`);
    ok(out.v[1] > 0.02 && out.v[2] < -0.02, 'steering to the inside leaves a visible offset: segments facing the centre open more, the others less');
    ok(near(out.v[0] + out.v[1] + out.v[2] + out.v[3], 0, 1e-9), 'nothing clamps here, so the four offsets add up to 0');
    const rel = new RingSegServo(1);
    for (let i = 0; i < 60; i++) rel.step(1 / 60, 1, 0, 0);
    rel.offsets(1, out);
    ok(out.v.every((v) => v === 0), 'settled and straight: every offset is exactly 0, so the picture equals the old one');
    rel.step(1 / 60, 0, 0, 0); rel.offsets(0, out);
    ok(out.v[0] === 0 && out.v[3] === 0 && out.v[1] > 0 && out.v[2] > 0, 'closing: the top pair is shut, the bottom pair still trails open');
    // Shader: k = floor(phi / (pi / 2)), CPU-Zwilling ringSegIndex, fuer jeden Winkel ausser genau auf den Vierteln
    for (let deg = 0.5; deg < 360; deg += 1) {
      const phi = (deg * Math.PI) / 180;
      eq(Math.floor(phi / (Math.PI / 2)), ringSegIndex(phi), `${deg} degrees: the quarter is the segment`);
    }
    for (const lod of RING_LODS) for (const p of ringParts(lod)) {
      const phi = ringAngle(p);
      eq(Math.floor(phi / (Math.PI / 2)), ringSegIndex(phi), `${lod} ${p.id}: the real segment angle lies in its own quarter`);
      const deg = (phi * 180) / Math.PI, mid = 45 + 90 * ringSegIndex(phi);
      ok(Math.abs(deg - mid) < 1, `${lod} ${p.id}: the mean angle of the data (${deg.toFixed(3)} degrees) lies within 1 degree of the centre ${mid}, 44 degrees from the border of its quarter`);
    }
  });

  test('pods: 3C-4b only the ring racer moves its segments per servo angle: the hardware and the ram shaders read the offset, the rivals and the hull stay as they were', () => {
    eq(JSON.stringify(PODS.filter((p) => flapConfigFor(p.id).ring).map((p) => p.id)), '["cinder"]', 'the Cinder is the only ring racer');
    const mat = strip(readFileSync('src/game/podMaterials.ts', 'utf8'));
    const body = (name: string) => { const i = mat.indexOf(`export function ${name}(`), j = mat.slice(i + 10).search(/\n(?:export |const |let |function )/); ok(i >= 0, `${name} exists`); return mat.slice(i, j < 0 ? undefined : i + 10 + j); };
    eq(mat.split("'flapOff'").length - 1, 1, 'flapOff is read in exactly one place');
    eq(mat.split('ringOffsetNode(').length - 1, 2, 'ringOffsetNode is called exactly twice: the hardware shader and (3C-4c-2a) the ram shader');
    ok(body('flapRamMaterial').includes("userDataN('flapAngle', 'float').add(ringOffsetNode(phi))"), 'the ram shader turns by flapAngle + the offset of its segment (the slanting rams of the ring follow their own segment)');
    ok(body('flapHardwareMaterial').includes("userDataN('flapAngle', 'float').add(ringOffsetNode(fp.x))"), 'the hardware shader turns by flapAngle + the offset of its segment');
    for (const name of ['hullMaterial', 'sharedOpponentHullMaterial', 'sharedOpponentFarHullMaterial', 'petalMaterial']) ok(!body(name).includes('ringOffsetNode') && !body(name).includes('flapOff'), `${name} does not read the offset (rivals and rams stay bit-identical)`);
    ok(mat.includes("const q = floorN(phi.mul(2 / Math.PI));") && mat.includes('select(q.lessThan(0.5), off.x, select(q.lessThan(1.5), off.y, select(q.lessThan(2.5), off.z, off.w)))'), 'the shader picks the quarter k = floor(phi / (pi / 2)) and its component x y z w in this order');
    const pm = strip(readFileSync('src/game/podModel.ts', 'utf8'));
    ok(pm.includes('const ringRacer = flapConfigFor(def.id).ring === true;'), 'a racer is a ring racer by its flap config');
    ok(pm.includes('const ringServos = ringRacer ? [new RingSegServo(-1), new RingSegServo(1)] : null;'), 'the segment servos exist only for a ring racer, left bank first');
    eq(pm.split('new RingSegServo(').length - 1, 2, 'two segment servos, nowhere else');
    ok(pm.includes('seg: ringRacer ? ringSegIndex(f.phi ?? 0) : -1'), 'only a ring racer tags its flaps with a segment');
    ok(pm.includes('flp.seg >= 0 && ringServos ? ringServos[flp.side < 0 ? 0 : 1].a[flp.seg] : servos.angle(flp.side)'), 'a flap takes its segment angle only with a segment index, otherwise the bank angle as before');
    ok(pm.includes('ringServos[s].step(dtF, servos.angle(ringServos[s].side), driver?.steer ?? 0, dem)'), 'the segment servos follow the bank angle with the steering of FlapServos.step');
    ok(pm.includes('Math.max(airbrake, (driver?.input?.brake ?? 0) * 0.82)'), 'the demand is the one of FlapServos.step');
    ok(pm.includes('if (ringServos) ringServos[hwMeshes[i].side < 0 ? 0 : 1].offsets(bankA, hwMeshes[i].m.userData.flapOff);'), 'the hardware gets the offsets of its own bank');
    ok(pm.includes('hw.userData.flapOff = new THREE.Vector4();'), 'every hardware mesh starts with offset 0 (the shader reads it from the first frame)');
    ok(pm.includes('rm.userData.flapOff = new THREE.Vector4();'), 'every ram mesh starts with offset 0 (3C-4c-2a)');
    ok(pm.includes('if (ringServos) ringServos[ramMeshes[i].side < 0 ? 0 : 1].offsets(ramA, ramMeshes[i].m.userData.flapOff);'), 'the rams get the offsets of their own bank (3C-4c-2a)');
    const list = strip(readFileSync('src/game/podMaterialList.ts', 'utf8'));
    ok(list.includes('flapOff: new THREE.Vector4()'), 'the texture check builds the hardware material with the new user data');
  });
}
