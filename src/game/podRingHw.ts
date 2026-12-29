// Cinder CX-32, 3C-3b / 3C-4c-2b: die Hardware unter dem Segmentring: Lagerboecke am Fuss und Lager am Anker der schraeg liegenden Zylinder,
// Lamellenpaket, rote Fugenleiste. Die Netze kommen aus Blender (src/assets/pods/cinder-ringhw.json, Format podmesh/1, Skript tools/harness/pods_cinder_ringhw.py),
// Fuss- und Ankerpunkte rechnet dasselbe Skript mit denselben Formeln wie `ringStrutPoints` in podRingStrut.ts und legt sie in den Metadaten ab
// (der Modultest vergleicht beide). Die Zweigelenk-Lenker aus 3C-3b sind seit 3C-4c-2b aus den Daten entfernt.
// Reines Modul wie podMesh.ts: kein three, kein Browsercode. Rechnung und Daten sind hier ohne Blender nachpruefbar (tools/ci/podsRingHw.ts).
//
// Koordinaten: Motorrahmen wie die Segmente (z entlang der Achse, Winkel ab +y nach +x, Meter). Jedes Segment k hat einen eigenen Rahmen (t, h, z):
// t = Tangente an der Segmentmitte, h = Abstand entlang der Segmentmitte nach aussen. Eine Drehung um die Tangentenachse bewegt nur (z, h).
// Drehsinn: `a` im Sinn der Ebene (z, h) gegen den Uhrzeigersinn (z nach rechts, h nach oben): Punkte hinter dem Gelenk steigen.
// Das Segment (und mit ihm das Lager am Anker) dreht mit dem Faktor 1 um den Pol (RING_POLE); die Lagerboecke und alles andere stehen fest.
import hwDoc from '../assets/pods/cinder-ringhw.json';
import { decodePart, type PodMeshDoc, type PodMeshPart } from './podMesh';
import { RING, type RingLod } from './podSegRing';

export type V2 = readonly [number, number];
export type V3 = readonly [number, number, number];

/** Ein Zylinder je Seite des Segments: Fuss auf der Wand (fest), Anker unter der Unterkante einer Querrippe (dreht mit dem Segment). */
export interface RingHwStrut {
  name: string; side: number;
  /** Lage in t als Anteil des halben Segmentwinkels. */
  u: number;
  /** Tangentenlage (m) im Rahmen des Segments, z des Fusses, Zapfenhoehe ueber der Wand (m), z der Querrippe am Anker. */
  t: number; zFoot: number; footLift: number; zRib: number;
  /** Zapfenmitte (z, h) am Fuss und am Anker im Rahmen des Segments bei a = 0. */
  foot: V2; anchor: V2;
}
export interface RingHwEye { eyeR: number; eyeLen: number }
export interface RingHwMeta {
  name: string; step: string; script: string;
  surface: number[][]; liner: number[][]; ring: Record<string, unknown>; crossRibs: number[];
  kind: Record<string, number>; kindScale: number;
  pole: { z: number; h: number }; ringGain: number; servoMax: number; aMax: number;
  lods: Record<string, { segs: number; bevel: number; mount: boolean; vent: boolean; eyes: boolean; cheeks: boolean }>;
  design: { pinR: number; strutRadius: number; strutUnder: number; foot: RingHwEye; anchor: RingHwEye; cheekTh: number; plate: number[] };
  struts: RingHwStrut[];
}

const DOC = hwDoc as unknown as PodMeshDoc & { meta: RingHwMeta };

export function ringHwMeta(): RingHwMeta { return DOC.meta; }
export function ringHwStruts(): RingHwStrut[] { return DOC.meta.struts; }

const cache = new Map<RingLod, Map<string, PodMeshPart>>();
/** Alle Teile einer Stufe nach Kennung (`bock0`, `mount0`, `vent0`, ..., `strip`). */
export function ringHwParts(lod: RingLod): Map<string, PodMeshPart> {
  let hit = cache.get(lod);
  if (!hit) {
    hit = new Map(DOC.parts.filter((p) => p.lod === lod).map((p) => [p.id, decodePart(p)] as const));
    cache.set(lod, hit);
  }
  return hit;
}

/** Werkstoffart eines Teils (Byte in `mask.w` geteilt durch den Massstab). */
export function ringHwKind(p: PodMeshPart): number {
  return Math.round(p.mask[3] / DOC.meta.kindScale);
}

// ---------------------------------------------------------------- Mechanik in der Ebene (z, h)
export function rot2(p: V2, c: V2, a: number): [number, number] {
  const ca = Math.cos(a), sa = Math.sin(a), dz = p[0] - c[0], dh = p[1] - c[1];
  return [c[0] + dz * ca - dh * sa, c[1] + dz * sa + dh * ca];
}
export const dist2 = (a: V2, b: V2) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Rahmen des Segments k: Winkel der Segmentmitte (rad). */
export const segAngle = (k: number) => ((RING.centers[k] as number) * Math.PI) / 180;
export function toLocal(x: number, y: number, z: number, k: number): V3 {
  const a = segAngle(k), c = Math.cos(a), s = Math.sin(a);
  return [c * x - s * y, s * x + c * y, z];
}
export function toWorld(t: number, h: number, z: number, k: number): V3 {
  const a = segAngle(k), c = Math.cos(a), s = Math.sin(a);
  return [c * t + s * h, -s * t + c * h, z];
}

/** `static`: steht fest in der Huelle (Bock, Lamellen, Leiste); `segment`: dreht starr mit dem Segment um den Pol (Lager am Anker). */
export type PieceClass = 'static' | 'segment';
/** Klasse und Segment eines Teils nach Kennung (`mount0` ist das Lager am Segment 0). */
export function ringHwPiece(id: string): { cls: PieceClass; k: number } {
  let m = /^mount(\d)$/.exec(id); if (m) return { cls: 'segment', k: +m[1] };
  m = /^(bock|vent)(\d)$/.exec(id); if (m) return { cls: 'static', k: +m[2] };
  if (id === 'strip') return { cls: 'static', k: -1 };
  throw new Error(`podRingHw: unknown part ${id}`);
}

/** Lage eines Punktes (z, h) eines Stuecks bei Segmentwinkel `a` (Bogenmass, 0 bis aMax). */
export function posePoint(cls: PieceClass, p: V2, a: number): [number, number] {
  const m = DOC.meta;
  if (cls === 'static') return [p[0], p[1]];
  return rot2(p, [m.pole.z, m.pole.h], a);
}
