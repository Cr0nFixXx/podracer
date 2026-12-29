// Cinder CX-32, 3C-3b: die Hardware unter dem Segmentring (Lenker, Lagerboecke, Lamellenpaket, rote Fugenleiste).
// Die Netze kommen aus Blender (src/assets/pods/cinder-ringhw.json, Format podmesh/1, Skript tools/harness/pods_cinder_ringhw.py), die Mechanik
// rechnet dasselbe Skript und legt sie in den Metadaten ab. NOCH NICHT IM SPIEL: den Einbau macht 3C-3c (`flapHardware` und `rams` je Bank).
// Reines Modul wie podMesh.ts: kein three, kein Browsercode. Rechnung und Daten sind hier ohne Blender nachpruefbar (tools/ci/podsRingHw.ts).
//
// Koordinaten: Motorrahmen wie die Segmente (z entlang der Achse, Winkel ab +y nach +x, Meter). Jedes Segment k hat einen eigenen Rahmen (t, h, z):
// t = Tangente an der Segmentmitte, h = Abstand entlang der Segmentmitte nach aussen. Eine Drehung um die Tangentenachse bewegt nur (z, h).
// Drehsinn aller Faktoren: `ratio * a` im Sinn der Ebene (z, h) gegen den Uhrzeigersinn (z nach rechts, h nach oben): Punkte hinter dem Gelenk steigen.
// Das Segment selbst hat den Faktor 1 um den Pol (RING_POLE).
import hwDoc from '../assets/pods/cinder-ringhw.json';
import { decodePart, type PodMeshDoc, type PodMeshPart } from './podMesh';
import { RING, type RingLod } from './podSegRing';

export type V2 = readonly [number, number];
export type V3 = readonly [number, number, number];

export interface RingHwLug {
  /** Mitte der Lasche, Versatz von der Nennlage des Zapfens (z, h), im Rahmen des oberen Glieds bei a = 0. */
  c: V2;
  axis: V2;
  half: number;
  radius: number;
  spread: number;
  path: V2[];
}
export interface RingHwStation {
  name: string; side: number;
  /** Tangentenlage der Station und der beiden Glieder. */
  t: number; t_low: number; t_up: number;
  B: V2; S0: V2; K0: V2; L1: number; L2: number;
  lower: { hinge: V3; ratio: number; kneeErr: number };
  upper: { hinge: V3; ratio: number; kneeErr: number; sErr: number; lugS: RingHwLug; lugK: RingHwLug };
  gapMax: number; gaps: number[]; aSamples: number[];
}
export interface RingHwMeta {
  name: string; step: string; script: string;
  surface: number[][]; liner: number[][]; ring: Record<string, unknown>; crossRibs: number[];
  kind: Record<string, number>; kindScale: number;
  pole: { z: number; h: number }; ringGain: number; servoMax: number; aMax: number;
  lods: Record<string, { segs: number; bevel: number; mount: boolean; vent: boolean; eyes: boolean; cheeks: boolean }>;
  design: { u: number; tOff: number; barW: number; barTh: number; eyeR: number; pinR: number; clearB: number; clearS: number };
  stations: RingHwStation[];
}

const DOC = hwDoc as unknown as PodMeshDoc & { meta: RingHwMeta };

export function ringHwMeta(): RingHwMeta { return DOC.meta; }
export function ringHwStations(): RingHwStation[] { return DOC.meta.stations; }

const cache = new Map<RingLod, Map<string, PodMeshPart>>();
/** Alle Teile einer Stufe nach Kennung (`bock0`, `mount0`, `vent0`, `lo0_0`, `up0_0`, ..., `strip`). */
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

export type PieceClass = 'static' | 'segment' | 'lower' | 'upper';
/** Klasse und Station eines Teils nach Kennung (`lo0_2` ist das untere Glied der Station 2 am Segment 0). */
export function ringHwPiece(id: string): { cls: PieceClass; k: number; s: number } {
  let m = /^lo(\d)_(\d)$/.exec(id); if (m) return { cls: 'lower', k: +m[1], s: +m[2] };
  m = /^up(\d)_(\d)$/.exec(id); if (m) return { cls: 'upper', k: +m[1], s: +m[2] };
  m = /^mount(\d)$/.exec(id); if (m) return { cls: 'segment', k: +m[1], s: -1 };
  m = /^(bock|vent)(\d)$/.exec(id); if (m) return { cls: 'static', k: +m[2], s: -1 };
  if (id === 'strip') return { cls: 'static', k: -1, s: -1 };
  throw new Error(`podRingHw: unknown part ${id}`);
}

/** Lage eines Punktes (z, h) eines Stuecks bei Segmentwinkel `a` (Bogenmass, 0 bis aMax). */
export function posePoint(cls: PieceClass, st: RingHwStation | null, p: V2, a: number): [number, number] {
  const m = DOC.meta;
  if (cls === 'static') return [p[0], p[1]];
  if (cls === 'segment') return rot2(p, [m.pole.z, m.pole.h], a);
  const piece = cls === 'lower' ? st!.lower : st!.upper;
  return rot2(p, [piece.hinge[2], piece.hinge[1]], piece.ratio * a);
}

/** Echter Weg des Knies eines Zweigelenks B - K - S: Schnittpunkt der Kreise um B (L1) und S(a) (L2), der Zweig nahe `prev`. */
export function trueKnee(st: RingHwStation, a: number, prev: V2): [number, number] | null {
  const m = DOC.meta;
  const S = rot2(st.S0, [m.pole.z, m.pole.h], a), B = st.B;
  const d = dist2(B, S);
  if (d > st.L1 + st.L2 - 1e-9 || d < Math.abs(st.L1 - st.L2) + 1e-9) return null;
  const aa = (st.L1 * st.L1 - st.L2 * st.L2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(st.L1 * st.L1 - aa * aa, 0));
  const ex = [(S[0] - B[0]) / d, (S[1] - B[1]) / d];
  const px = B[0] + aa * ex[0], py = B[1] + aa * ex[1];
  const c1: V2 = [px - h * ex[1], py + h * ex[0]], c2: V2 = [px + h * ex[1], py - h * ex[0]];
  return dist2(c1, prev) < dist2(c2, prev) ? [c1[0], c1[1]] : [c2[0], c2[1]];
}

/** Abstand eines Punktes (im Rahmen des oberen Glieds, relativ zur Nennlage) von der Achse der Lasche, begrenzt auf ihre Laenge. */
export function lugDistance(lug: RingHwLug, u: V2): number {
  const dz = u[0] - lug.c[0], dh = u[1] - lug.c[1];
  const p = Math.max(-lug.half, Math.min(lug.half, dz * lug.axis[0] + dh * lug.axis[1]));
  return Math.hypot(dz - lug.axis[0] * p, dh - lug.axis[1] * p);
}
