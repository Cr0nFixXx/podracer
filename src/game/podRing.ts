// Cinder CX-32, 3C-2b: der Segmentring als Klappen (`FlapGeo`). Baustein, den `assembleBankFlaps` ab 3C-2c einhaengt.
// Die Netze kommen aus Blender (src/assets/pods/cinder-segring.json, Format podmesh/1, Skript tools/harness/pods_cinder_segring.py).
// Bewegung (Entscheidung 3C-2a, docs/verlauf/teil3/3C-2a.md): Spreizen mit Kippen, angenaehert als kleine Drehung um einen POL
// hinter dem Segment. Die Hinterkante hebt sich um (z0 - zPol) * a, die Vorderkante um (z1 - zPol) * a, also doppelt so weit.
// Das bestehende Gelenk (Tangentenachse durch einen Punkt, `flapAngle * gain * sign`) leistet das ohne neue Mechanik.
// Kein Browsercode: nur `three` (Geometrie) und reine Module, wie podFlaps.ts.
import * as THREE from 'three';
import ringDoc from '../assets/pods/cinder-segring.json';
import { contractAttrs } from './forge/bridge';
import { TILE } from './podKit';
import { decodePart, type PodMeshDoc, type PodMeshPart } from './podMesh';
import type { FlapGeo } from './podParts';
import { RING, ringRadius, type RingLod } from './podSegRing';

/** Pol der Bewegung: so weit hinter der Hinterkante, wie das Segment lang ist (Vorderkante hebt sich doppelt so weit wie die Hinterkante).
 *  Der Radius ist der Mittelwert der Flaechenradien an Hinter- und Vorderkante: Eine Drehung um eine Tangentenachse verschiebt einen Punkt im Abstand d
 *  von der Achse (radial) um a * d axial. Mit dem Mittelwert liegen beide Kanten gleich weit (rund 5 cm) ueber / unter dem Pol, die Wanderung ist dort gleich gross. */
export const RING_POLE = {
  z: RING.z0 - (RING.z1 - RING.z0),
  r: (ringRadius(RING.z0) + ringRadius(RING.z1)) / 2,
} as const;

/** Anteil am Servo-Winkel (`FlapServos.angle` bis 1,05 * 1,06 rad). 0,11 gibt bei vollem Ausschlag rund 0,12 rad: Hinterkante etwa 0,12 m, Vorderkante etwa 0,24 m
 *  (Gestaltungswert, 3C-4 legt ihn am Bild fest). */
export const RING_GAIN = 0.11;

/** Grundrauheit der Schmiede-Huelle (wie `hullMaterial`, 0,28) und Werkstoffart Innenstahl (1 von 8). */
export const RING_TINT: readonly [number, number, number, number] = [200, 205, 210, 72];
export const RING_STEEL_BYTE = Math.round(255 / 8);
/** Lackiermodus (`aLiv.z`) wie die alten Tonnenpaneele des Cinder (`i % 3 === 0 ? 1 : 3`): 3 = Hauptlack, die Hitze laeuft mit `heatAlong` ueber `aLiv.y`. */
export const RING_LIV_MODE = 3;

/** Stufe nach Segmentzahl des Modells: Hoch und Ultra (seg >= 40) fein, mittlere Stufe (seg >= 24) mittel, sonst grob. */
export function ringLodFor(seg: number): RingLod {
  return seg >= 40 ? 'fine' : seg >= 24 ? 'mid' : 'coarse';
}

const cache = new Map<RingLod, PodMeshPart[]>();
/** Die vier Segmente einer Stufe (decodiert, einmal je Stufe). */
export function ringParts(lod: RingLod): PodMeshPart[] {
  let hit = cache.get(lod);
  if (!hit) {
    const doc = ringDoc as unknown as PodMeshDoc;
    hit = doc.parts.filter((p) => p.lod === lod).map(decodePart);
    cache.set(lod, hit);
  }
  return hit;
}

/** Mittlerer Winkel eines Segments, 0 = oben (+y), positiv nach +x, in [0, 2 pi). */
export function ringAngle(p: PodMeshPart): number {
  let sx = 0, sy = 0;
  for (let i = 0; i < p.vertices; i++) { sx += p.position[i * 3]; sy += p.position[i * 3 + 1]; }
  const a = Math.atan2(sx, sy);
  return a < 0 ? a + 2 * Math.PI : a;
}

/** Ein Segment als Geometrie im Pod-Vertrag (`position normal uv aLiv aTint aMask`). Motorrahmen, Meter. */
export function ringSegmentGeo(p: PodMeshPart): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p.position.slice(), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(p.normal.slice(), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(p.uv.slice(), 2));
  const tint = new Uint8Array(p.vertices * 4);
  for (let i = 0; i < p.vertices; i++) tint.set(RING_TINT, i * 4);
  g.setAttribute('tint', new THREE.BufferAttribute(tint, 4, true));
  // Blender schreibt `w` = 255 fuer Innenstahl; der Vertrag meint "Werkstoffart / 8" und der Rumpf-Shader haelt w >= 0.5 fuer ein Lichtteil.
  const mask = p.mask.slice();
  for (let i = 3; i < mask.length; i += 4) if (mask[i] > 0) mask[i] = RING_STEEL_BYTE;
  g.setAttribute('mask', new THREE.BufferAttribute(mask, 4, true));
  g.setIndex(new THREE.BufferAttribute(p.index.slice(), 1));
  contractAttrs(g, TILE);
  const liv = new Float32Array(p.vertices * 3);
  for (let i = 0; i < p.vertices; i++) liv[i * 3 + 2] = RING_LIV_MODE;
  g.setAttribute('aLiv', new THREE.BufferAttribute(liv, 3));
  return g;
}

/** Vier Klappen, Gelenk am Pol, Geometrie relativ zum Gelenk (wie die Schaufeln: `assembleBankFlaps` schiebt sie danach zum Gelenk).
 *  `phi` ist der Winkel im Motorrahmen; der Ring ist spiegelsymmetrisch, die linke Bank braucht daher dieselben vier Teile. */
export function ringFlaps(seg: number): FlapGeo[] {
  return ringParts(ringLodFor(seg)).map((p) => {
    const phi = ringAngle(p);
    const pivot = new THREE.Vector3(RING_POLE.r * Math.sin(phi), RING_POLE.r * Math.cos(phi), RING_POLE.z);
    const geo = ringSegmentGeo(p);
    geo.translate(-pivot.x, -pivot.y, -pivot.z);
    return { geo, pivot, sign: -1, phi, dir: 1 as const, gain: RING_GAIN };
  });
}
