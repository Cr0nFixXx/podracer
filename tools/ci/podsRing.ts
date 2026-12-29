// ===== 3C-2b: der Segmentring als Klappen (src/game/podRing.ts) =====
// Teil der Modultests von Teil 3 (aufgerufen aus unitPods.ts). Prueft ohne Blender und ohne Browser: vier Klappen je Stufe mit dem Vertex-Vertrag der Huelle,
// die Umrechnung von `mask.w`, die Lage des Pols und die Bewegung (Spreizen mit Kippen als kleine Drehung um den Pol), die Spiegelsymmetrie, reine Module.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { RING_GAIN, RING_LIV_MODE, RING_POLE, RING_STEEL_BYTE, RING_TINT, ringFlaps, ringLodFor, ringParts } from '../../src/game/podRing';
import { RING, RING_LODS, ringRadius } from '../../src/game/podSegRing';
import { RING_SERVO_MAX } from '../../src/game/podRingServo';
import { PODS } from '../../src/game/data';
import { podLayout } from '../../src/game/podLayouts';
import { podEnvelope } from '../../src/game/podDesigns';
import { MIN_ROAD_CLEAR } from '../../src/game/physics';
import type { Bench } from './unitPods';

const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
/** Segmentzahl je Stufe, wie `ringLodFor` sie waehlt. */
const SEG: Record<string, number> = { fine: 44, mid: 28, coarse: 12 };
const TRIS: Record<string, number> = { fine: 25728, mid: 5920, coarse: 1328 };

/** Mittlere radiale Hebung der Vorder- und Hinterkante (Aussenhaut) bei einem Servo-Winkel, und die mittlere axiale Wanderung der beiden Kanten. */
function edgeLift(f: ReturnType<typeof ringFlaps>[number], servo: number) {
  const pos = f.geo.attributes.position as THREE.BufferAttribute;
  const phi = f.phi!, pz = f.pivot.z;
  const axis = new THREE.Vector3(Math.cos(phi), -Math.sin(phi), 0);
  const q = new THREE.Quaternion().setFromAxisAngle(axis, f.sign * f.gain! * servo);
  const R = new THREE.Vector3(Math.sin(phi), Math.cos(phi), 0);
  const v = new THREE.Vector3(), w = new THREE.Vector3();
  const acc = { rear: 0, front: 0, nr: 0, nf: 0, ax: 0, mid: 0, nm: 0, max: 0 };
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const z = v.z + pz, ox = v.x + f.pivot.x, oy = v.y + f.pivot.y; // Motorrahmen
    const radius = Math.hypot(ox, oy);
    if (radius < ringRadius(z) - 0.004) continue; // nur die Aussenhaut
    const rear = z < RING.z0 + 0.003, front = z > RING.z1 - 0.003;
    if (!rear && !front) continue;
    w.copy(v).applyQuaternion(q).sub(v);
    const up = w.dot(R);
    if (rear) { acc.rear += up; acc.nr++; } else { acc.front += up; acc.nf++; }
    const dz = Math.abs(w.z);
    acc.ax += dz; acc.max = Math.max(acc.max, dz);
    // Abstand des Punktes vom Winkel der Segmentmitte: nahe der Mitte liegt der Punkt auf der Drehachsen-Ebene, an den Ecken eines 90-Grad-Bogens 0,4 m daneben
    const da = Math.abs(Math.atan2(Math.sin(Math.atan2(ox, oy) - phi), Math.cos(Math.atan2(ox, oy) - phi)));
    if (da < (6 * Math.PI) / 180) { acc.mid += dz; acc.nm++; }
  }
  return { rear: acc.rear / acc.nr, front: acc.front / acc.nf, drift: acc.ax / (acc.nr + acc.nf), mid: acc.mid / Math.max(1, acc.nm), max: acc.max, nr: acc.nr, nf: acc.nf, nm: acc.nm };
}

export function ringFlapTests({ test, ok, eq }: Bench) {
  test('pods: 3C-2b ring flaps: four per stage, full vertex contract, triangles as in the data', () => {
    for (const lod of RING_LODS) {
      const seg = SEG[lod];
      eq(ringLodFor(seg), lod, `ringLodFor(${seg})`);
      const flaps = ringFlaps(seg);
      eq(flaps.length, 4, `${lod}: four segments`);
      let tris = 0;
      for (const f of flaps) {
        const g = f.geo, n = g.attributes.position.count;
        for (const name of ['position', 'normal', 'uv', 'aLiv', 'aTint', 'aMask']) ok(g.attributes[name], `${lod}: attribute ${name}`);
        for (const name of ['tint', 'mask']) ok(!g.attributes[name], `${lod}: "${name}" renamed by the bridge`);
        eq(g.attributes.aTint.count, n); eq(g.attributes.aMask.count, n); eq(g.attributes.uv.count, n);
        ok(g.attributes.aTint.normalized && g.attributes.aMask.normalized, `${lod}: RGBA8 normalised`);
        const tint = g.attributes.aTint.array as Uint8Array, mask = g.attributes.aMask.array as Uint8Array;
        for (let i = 0; i < n; i++) {
          ok(tint[i * 4 + 3] >= 1, 'forge data present (aTint.a >= 1)');
          ok(mask[i * 4 + 3] === 0 || mask[i * 4 + 3] === RING_STEEL_BYTE, `${lod}: aMask.w is paint (0) or inner steel (${RING_STEEL_BYTE}), never a light kind`);
        }
        ok(mask[3] / 255 < 0.45 && RING_STEEL_BYTE / 255 < 0.45, 'the hull shader (forgeV: aMask.w <= 0.45) keeps edge, cavity and heat on these vertices');
        eq(tint[3], RING_TINT[3], 'base roughness 0.28 like the hull');
        ok(g.index && g.index.count % 3 === 0, 'indexed triangles');
        tris += g.index!.count / 3;
        eq(f.sign, -1, 'dir +1: the front edge rises'); eq(f.dir, 1); eq(f.gain, RING_GAIN);
        eq(Object.keys(g.attributes).filter((k) => !['position', 'normal', 'uv', 'aLiv', 'aTint', 'aMask'].includes(k)).length, 0, 'no foreign attribute');
        const liv = g.attributes.aLiv.array as Float32Array;
        for (let i = 0; i < n; i++) eq(liv[i * 3 + 2], RING_LIV_MODE, 'livery mode 3 like the old barrel panels');
      }
      eq(tris, TRIS[lod], `${lod}: triangles of the four segments`);
      const angles = flaps.map((f) => (f.phi! * 180) / Math.PI).sort((a, b) => a - b).map((a) => Math.round(a));
      eq(angles.join(','), RING.centers.join(','), `${lod}: centre angles`);
    }
  });

  test('pods: 3C-2b the pole sits behind the segment on the surface radius, geometry is relative to the hinge', () => {
    eq(RING_POLE.z, RING.z0 - (RING.z1 - RING.z0), 'pole as far behind the rear edge as the segment is long');
    ok(Math.abs(RING_POLE.r - (ringRadius(RING.z0) + ringRadius(RING.z1)) / 2) < 1e-9, 'pole radius = mean of the surface radii at the two edges');
    for (const f of ringFlaps(44)) {
      ok(Math.abs(Math.hypot(f.pivot.x, f.pivot.y) - RING_POLE.r) < 1e-9 && Math.abs(f.pivot.z - RING_POLE.z) < 1e-9, 'hinge on the pole circle');
      ok(Math.abs(Math.atan2(f.pivot.x, f.pivot.y) - Math.atan2(Math.sin(f.phi!), Math.cos(f.phi!))) < 1e-9, 'hinge at the angle of the segment');
      // Zurueck in den Motorrahmen: die Segmente liegen zwischen z0 und z1 und auf der Flaechenfunktion (Ueberstand < 3 mm)
      const pos = f.geo.attributes.position as THREE.BufferAttribute;
      let zMin = 9, zMax = -9, over = -9;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i) + f.pivot.x, y = pos.getY(i) + f.pivot.y, z = pos.getZ(i) + f.pivot.z;
        zMin = Math.min(zMin, z); zMax = Math.max(zMax, z); over = Math.max(over, Math.hypot(x, y) - ringRadius(z));
      }
      ok(zMin > RING.z0 - 0.003 && zMax < RING.z1 + 0.003, `z range ${zMin.toFixed(3)} .. ${zMax.toFixed(3)}`);
      ok(over < 0.003, `closed pose stands at most 3 mm over the surface (${(over * 1000).toFixed(2)} mm)`);
    }
  });

  test('pods: 3C-2b opening is spreading with tilt: front edge twice as far as the rear edge, axial drift small on the centre line and bounded at the corners', () => {
    const full = 1.05 * 1.06; // groesster Servo-Winkel (FlapServos.angle, Anschlag 1,06)
    for (const lod of RING_LODS) {
      for (const f of ringFlaps(SEG[lod])) {
        const e = edgeLift(f, full);
        ok(e.nr > 20 && e.nf > 20, `${lod}: edge vertices found (${e.nr}/${e.nf})`);
        const th = RING_GAIN * full;
        const rear = Math.sin(th) * (RING.z0 - RING_POLE.z), front = Math.sin(th) * (RING.z1 - RING_POLE.z);
        ok(Math.abs(e.rear - rear) < 0.06 * rear, `${lod}: rear edge ${(e.rear * 1000).toFixed(1)} mm, computed ${(rear * 1000).toFixed(1)} mm`);
        ok(Math.abs(e.front - front) < 0.05 * front, `${lod}: front edge ${(e.front * 1000).toFixed(1)} mm, computed ${(front * 1000).toFixed(1)} mm`);
        ok(e.front / e.rear > 1.85 && e.front / e.rear < 2.15, `${lod}: ratio ${(e.front / e.rear).toFixed(2)}`);
        ok(e.rear > 0.27 && e.front < 0.80, 'between 27 cm (rear) and 80 cm (front) at full stroke (RING_GAIN 0.33)');
        // Die Drehung um eine gerade Tangentenachse ist eine Naeherung des Spreizens (3C-2a, Variante F). Die Kanten wandern axial, weil (a) die Vorderkante auf einem
        // Kreis um den Pol laeuft (Abstand 1,98 m, Term zweiter Ordnung d * (1 - cos a), rund 15 mm bei vollem Hub) und (b) die Ecken des 90-Grad-Bogens 0,4 m neben der
        // Achse liegen (a * 0,4 m). Gemessen am vollen Hub (fein / mittel / grob): Mittellinie 11,9 / 10,7 mm (grob hat dort keine Ecke), Ecken 41,5 / 41,3 / 40,9 mm,
        // Mittel 16,4 / 17,6 / 18,9 mm (bei RING_GAIN 0,11). Ob das im Bild reicht, prueft 3C-2c.
        // 3C-4c-3-1: bei RING_GAIN 0,33 (Winkel 0,367 rad) waechst der Term zweiter Ordnung auf 1,98 m * (1 - cos a) = 131 mm und der Eckenterm auf a * 0,4 m = 147 mm.
        // Gemessen am vollen Hub (fein / mittel / grob): Mittellinie 103,7 / 97,7 mm, Ecken 149,5 / 148,5 / 144,0 mm, Mittel 67,8 / 63,4 / 58,4 mm; Hinterkante 370 mm,
        // Vorderkante 719 mm. Die Grenzen unten liegen rund 20 % darueber. Die Vorderkante zieht sich dabei um rund 0,10 bis 0,15 m zum Pol zurueck: oeffnet das Segment, entsteht
        // vor dem festen Streifen (z 2,55) ein Spalt, durch den man auf die dunkle Innenwand sieht (gewollt, die Luftbremse oeffnet).
        if (lod !== 'coarse') { ok(e.nm > 3, `${lod}: centre-line vertices found (${e.nm})`); ok(e.mid < 0.125, `${lod}: axial drift on the centre line ${(e.mid * 1000).toFixed(1)} mm (at most 125 mm at full stroke)`); }
        ok(e.max < 0.18, `${lod}: axial drift at the corners ${(e.max * 1000).toFixed(1)} mm (at most 180 mm at full stroke)`);
        ok(e.drift < 0.08, `${lod}: mean axial drift of the edges ${(e.drift * 1000).toFixed(1)} mm (at most 80 mm)`);
      }
    }
    for (const f of ringFlaps(44)) { const e = edgeLift(f, 0); ok(Math.abs(e.rear) < 1e-12 && Math.abs(e.front) < 1e-12, 'angle 0: closed pose unchanged'); }
  });

  test('pods: 3C-2b the ring is mirror symmetric, so the left bank uses the same four parts', () => {
    const phis = ringFlaps(44).map((f) => f.phi!);
    for (const a of phis) {
      const m = (2 * Math.PI - a) % (2 * Math.PI);
      ok(phis.some((b) => Math.abs(b - m) < 1e-3 || Math.abs(Math.abs(b - m) - 2 * Math.PI) < 1e-3), `mirror partner of ${((a * 180) / Math.PI).toFixed(1)} deg`);
    }
    const parts = ringParts('fine');
    eq(parts.length, 4); eq(ringParts('fine'), parts, 'decoded once per stage');
  });

  test('pods: 3C-4c-3-3 the open ring stays clear of the road: it dips below the ground clamp edge by less than MIN_ROAD_CLEAR minus the safety gap', () => {
    // Die Bodenklemme (physics.ts, "strict 5-point repulsor ground collision clamp") haelt die tiefste Triebwerkskante `podEnvelope(def).engR.minY` an beiden
    // Triebwerksenden mindestens MIN_ROAD_CLEAR ueber der Strasse. Der voll geoeffnete Ring (Stufe fein, Winkel gain * RING_SERVO_MAX, Drehung um die Tangentenachse
    // durch den Pol wie im Spiel, gerechnet wie tools/harness/pods_ring_open.ts) liegt `dip` tiefer als diese Kante; seine Bodenfreiheit ist mit Klemme daher
    // mindestens MIN_ROAD_CLEAR - dip. Nicht gerechnet: Nicken und Rollen zusammen mit dem Ring und Strassenkuppen zwischen den Triebwerksenden; der Sicherheitsabstand
    // SAFE ist dafuer gewaehlt, nicht gemessen (heute 633 mm Freiheit bei 680 mm Klemme, also 333 mm Reserve ueber SAFE).
    const SAFE = 0.30;
    const def = PODS.find((p) => p.id === 'cinder')!;
    const mount = podLayout(def).engines.find((e) => e.x > 0)!; // rechtes Triebwerk, das linke ist gespiegelt
    const clampY = podEnvelope(def).engR.minY; // Klemmkante im Rahmen des Pods
    const flaps = ringFlaps(SEG.fine);
    const v = new THREE.Vector3();
    /** tiefster Punkt des Rings im Rahmen des Pods (y nach oben), Triebwerksachse bei mount.y */
    const ringBottom = (gain: number, servo = RING_SERVO_MAX) => {
      let down = 0;
      for (const f of flaps) {
        const pos = f.geo.attributes.position as THREE.BufferAttribute;
        const axis = new THREE.Vector3(Math.cos(f.phi!), -Math.sin(f.phi!), 0);
        const q = new THREE.Quaternion().setFromAxisAngle(axis, f.sign * gain * servo);
        for (let i = 0; i < pos.count; i++) down = Math.max(down, -v.fromBufferAttribute(pos, i).applyQuaternion(q).add(f.pivot).y);
      }
      return mount.y - down;
    };
    const dipOf = (gain: number, servo = RING_SERVO_MAX) => Math.max(0, clampY - ringBottom(gain, servo));
    const mm = (m: number) => `${(m * 1000).toFixed(0)} mm`;

    // 1. Der Wert im Spiel: voll geoeffnet, Ring-Unterkante hoechstens um MIN_ROAD_CLEAR - SAFE unter der Klemmkante
    const dip = dipOf(RING_GAIN);
    ok(Number.isFinite(dip), 'dip is a number');
    ok(dip <= MIN_ROAD_CLEAR - SAFE, `RING_GAIN ${RING_GAIN}: ring dips ${mm(dip)} below the clamp edge, allowed ${mm(MIN_ROAD_CLEAR - SAFE)} (MIN_ROAD_CLEAR ${mm(MIN_ROAD_CLEAR)} - safety ${mm(SAFE)}); clearance with clamp ${mm(MIN_ROAD_CLEAR - dip)}`);
    // 2. Die Probe sieht den Ring wirklich: zu liegt er ueber der Klemmkante, offen reicht er mindestens 0,2 m tiefer als zu (Hub 707 mm am Rand)
    ok(dipOf(0) === 0, 'closed ring (gain 0) lies above the clamp edge');
    ok(ringBottom(0) - ringBottom(RING_GAIN) > 0.2, `the probe sees the opening: open reaches ${mm(ringBottom(0) - ringBottom(RING_GAIN))} lower than closed`);
    ok(dipOf(RING_GAIN / 2) <= dip + 1e-9, 'half the gain never dips deeper than the full gain');
    // 3. Gegenprobe im Test: der Waechter kann anschlagen (dreifacher Hub verletzt die Bedingung, die Rechnung ist also nicht stumpf)
    ok(dipOf(3 * RING_GAIN) > MIN_ROAD_CLEAR - SAFE, `3 x RING_GAIN would dip ${mm(dipOf(3 * RING_GAIN))}: the guard fires`);
  });

  test('pods: 3C-2b podRing.ts has no browser code', () => {
    const src = strip(readFileSync('src/game/podRing.ts', 'utf8'));
    ok(!/\b(document|window|navigator|HTMLElement|three\/webgpu|three\/tsl)\b/.test(src), 'no DOM, no webgpu, no TSL');
    ok(/from 'three'/.test(src), 'plain three geometry');
  });
}
