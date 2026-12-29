// 3C-4c-3, Messung VOR dem Umbau auf RING_GAIN 0,33 (Bericht docs/verlauf/teil3/3C-4c-3.md).
// Frage: Wie weit ragt der offene Segmentring des Cinder aus Kollisionskreis, Bodengrenze und Huelle, und wie nah kommt er dem Pylon und dem Nachbartriebwerk?
// Kein Spielcode, nur Messung: die vier Segmente (Stufe fein) werden mit derselben Drehung wie im Spiel (Tangentenachse durch den Pol,
// Winkel = Vorzeichen * Gain * Servo) auf vollen Ausschlag gedreht (Servo 1,05 * 1,06, `FlapServos.angle` mal Anschlag `RING_SERVO_MAX`).
//   npx esbuild tools/harness/pods_ring_open.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/pods_ring_open.mjs --log-level=error && node tools/ci/out/pods_ring_open.mjs [gain ...]
import * as THREE from 'three';
import { RING_GAIN, RING_POLE, ringFlaps } from '../../src/game/podRing';
import { RING } from '../../src/game/podSegRing';
import { PODS } from '../../src/game/data';
import { podLayout } from '../../src/game/podLayouts';
import { engineExtent } from '../../src/game/podParts';
import { HOVER, MIN_ROAD_CLEAR } from '../../src/game/physics';

const FULL = 1.05 * 1.06;
const deg = (r: number) => (r * 180) / Math.PI;
const mm = (m: number) => (m * 1000).toFixed(0).padStart(5);

const def = PODS.find((p) => p.id === 'cinder')!;
const L = podLayout(def);
const mount = L.engines.find((e) => e.x > 0)!; // rechtes Triebwerk (das linke ist gespiegelt)
const ext = engineExtent(mount.spec);
const R = mount.spec.R, len = mount.spec.L;
// Pylon im Motorrahmen (podEngineKit.cablePylon): Sockel z + 0,06 +- 0,399 mit z = Z(0,58), Pylonkopf bis z - 0,264 - 0,283
const zPylon = -len / 2 + 0.58 * len;
const pylonZ: [number, number] = [zPylon - 0.55, zPylon + 0.46];

const gains = process.argv.slice(2).map(Number).filter((g) => g > 0);
if (!gains.length) gains.push(0.11, 0.22, RING_GAIN); // 0,11 = Stand vor 3C-4c-3-1, die letzte Zahl ist der Wert im Spiel

console.log(`Cinder: Triebwerk R ${R} m, L ${len} m, bei x = +-${mount.x} m, y ${mount.y} m; Kollisionskreis ${ext.coll.toFixed(3)} m, Boden unter der Achse ${ext.bottom.toFixed(3)} m, seitlich ${ext.side.toFixed(3)} m, oben ${ext.top.toFixed(3)} m`);
console.log(`Ring z ${RING.z0} bis ${RING.z1}, Pol z ${RING_POLE.z.toFixed(3)} r ${RING_POLE.r.toFixed(3)}; Pylon z ${pylonZ[0].toFixed(2)} bis ${pylonZ[1].toFixed(2)} (Motorrahmen, Kopfhoehe ueber der Achse rund ${(R * 0.9 + 0.33).toFixed(2)} m)`);
console.log('Mass in mm; "hoch" = nach aussen gemessen von der geschlossenen Lage (radial), "ueber" = ueber der jeweiligen Grenze.\n');

const flaps = ringFlaps(44);
const v = new THREE.Vector3();

for (const g of gains) {
  console.log(`=== RING_GAIN ${g} (voller Servo ${FULL.toFixed(4)}, Winkel ${(g * FULL).toFixed(4)} rad = ${deg(g * FULL).toFixed(1)} Grad) ===`);
  console.log('Segment phi   r zu   r offen  hoch | z offen von..bis  | oben(y)  unten(-y)  aussen(x)  innen(x)');
  let allDown = 0, allUp = 0, allOut = 0, allIn = 0, zLo = 1e9;
  for (const f of flaps) {
    const pos = f.geo.attributes.position as THREE.BufferAttribute;
    const phi = f.phi!;
    const axis = new THREE.Vector3(Math.cos(phi), -Math.sin(phi), 0);
    const q = new THREE.Quaternion().setFromAxisAngle(axis, f.sign * g * FULL);
    let r0 = 0, r1 = 0, z0 = 1e9, z1 = -1e9, up = -1e9, down = 1e9, xo = -1e9, xi = 1e9;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const cx = v.x + f.pivot.x, cy = v.y + f.pivot.y;
      r0 = Math.max(r0, Math.hypot(cx, cy));
      v.applyQuaternion(q).add(f.pivot);
      r1 = Math.max(r1, Math.hypot(v.x, v.y));
      z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z);
      up = Math.max(up, v.y); down = Math.min(down, v.y); xo = Math.max(xo, v.x); xi = Math.min(xi, v.x);
    }
    zLo = Math.min(zLo, z0);
    allUp = Math.max(allUp, up); allDown = Math.max(allDown, -down); allOut = Math.max(allOut, xo, -xi);
    console.log(`  ${deg(phi).toFixed(0).padStart(4)}  ${mm(r0)}  ${mm(r1)}  ${mm(r1 - r0)} | ${z0.toFixed(2)} .. ${z1.toFixed(2)}    | ${mm(up)}   ${mm(-down)}    ${mm(xo)}     ${mm(-xi)}`);
    if (f.phi! > Math.PI) allIn = Math.max(allIn, xo); // linke Segmente reichen nach innen (x < 0 im Motorrahmen = Richtung Mitte beim rechten Triebwerk)
  }
  const inward = Math.max(...flaps.filter((f) => Math.sin(f.phi!) < 0).map((f) => {
    const pos = f.geo.attributes.position as THREE.BufferAttribute;
    const axis = new THREE.Vector3(Math.cos(f.phi!), -Math.sin(f.phi!), 0);
    const q = new THREE.Quaternion().setFromAxisAngle(axis, f.sign * g * FULL);
    let m = 0;
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyQuaternion(q).add(f.pivot); m = Math.max(m, -v.x); }
    return m;
  }));
  const outward = Math.max(...flaps.filter((f) => Math.sin(f.phi!) > 0).map((f) => {
    const pos = f.geo.attributes.position as THREE.BufferAttribute;
    const axis = new THREE.Vector3(Math.cos(f.phi!), -Math.sin(f.phi!), 0);
    const q = new THREE.Quaternion().setFromAxisAngle(axis, f.sign * g * FULL);
    let m = 0;
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyQuaternion(q).add(f.pivot); m = Math.max(m, v.x); }
    return m;
  }));
  void allIn;
  console.log(`  Grenzen: Kollisionskreis ${mm(ext.coll)} | seitlich ${mm(ext.side)} | Boden ${mm(ext.bottom)} | oben ${mm(ext.top)}`);
  console.log(`  ueber dem Kollisionskreis (aussen)   : ${mm(outward - ext.coll)} mm   (Reichweite aussen ${mm(outward)})`);
  console.log(`  ueber der Bodengrenze (nach unten)   : ${mm(allDown - ext.bottom)} mm   (Reichweite unten ${mm(allDown)})`);
  console.log(`  ueber 'oben' (Spine ohne Pylon)      : ${mm(allUp - ext.top)} mm   (Reichweite oben ${mm(allUp)})`);
  // 3C-4c-3-2: Schwebehoehe beim Bremsen. Der Pod schwebt mit seinem Bezugspunkt auf HOVER; unter ihn setzt die Physik eine harte Untergrenze
  // (HOVER - 0,52, `stepPod`), und die Bodenklemme ("strict 5-point repulsor ground collision clamp") haelt die tiefste Triebwerkskante
  // (`podEnvelope(..).engX.minY` = Achse - engineExtent().bottom) an beiden Triebwerksenden MIN_ROAD_CLEAR ueber der Strasse.
  const dip = Math.max(0, allDown - ext.bottom); // wie weit der offene Ring unter die Klemmkante reicht
  console.log(`  Bodenfreiheit der Ring-Unterkante (ebene Strasse, Pod ohne Rollen; HOVER ${mm(HOVER)} mm, Triebwerksachse ${mm(mount.y)} mm ueber dem Bezugspunkt):`);
  console.log(`    nominal (Pod auf HOVER)                           : ${mm(HOVER + mount.y - allDown)} mm`);
  console.log(`    auf der harten Untergrenze HOVER - 0,52 (ohne Klemme): ${mm(HOVER - 0.52 + mount.y - allDown)} mm`);
  console.log(`    mit Bodenklemme (Klemmkante >= ${mm(MIN_ROAD_CLEAR)} mm, Ring ${mm(dip)} mm tiefer)      : mindestens ${mm(MIN_ROAD_CLEAR - dip)} mm`);
  console.log(`  Reichweite nach innen (Mitte)        : ${mm(inward)} mm; Spalt zwischen den inneren Segmenten beider Triebwerke ${mm(2 * (mount.x - inward))} mm`);
  console.log(`  Pylon-Abstand axial: kleinstes z des offenen Rings ${zLo.toFixed(3)} m, Pylon endet bei z ${pylonZ[1].toFixed(2)} m, Luft ${mm(zLo - pylonZ[1])} mm`);
  console.log('');
}
