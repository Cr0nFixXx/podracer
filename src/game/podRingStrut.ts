// Cinder CX-32, 3C-4c-2a: die schraeg liegenden Zylinder unter dem Segmentring (Haubenstuetzen), die die Zweigelenk-Lenker aus 3C-3b ersetzen.
// Warum: die Lenker nehmen die Bewegung durch zwei starre Drehungen mit einem linearen Faktor an, der Fehler waechst mit dem Quadrat des Winkels
// (bei RING_GAIN 0,33 klaffen die Augen 52 bis 83 mm, Bericht docs/verlauf/teil3/3C-4c-1.md). Ein GPU-teleskopierender Zylinder (flapRamMaterial) rechnet
// Richtung und Laenge je Bild exakt aus dem Ankerpunkt, bei jedem Winkel. Radial waere er unglaubwuerdig (42 bis 50 mm geschlossen, 459 bis 619 mm offen,
// Faktor 9 bis 15); schraeg, fast parallel zur Haut, faehrt er nur um den Faktor 1,3 aus.
// Der Fuss sitzt flach auf der Wand, der Anker haengt an der Unterkante einer Querrippe (die Rippen sind 40 mm hoch und laufen quer, ein Zylinder
// kaeme sonst nicht an ihnen vorbei). Reines Modul wie podSegRing.ts: kein three, kein Browsercode. Die Zahlen rechnet auch tools/harness/pods_ring_reach.py.
import { RING, linerRadius, ringHalfAngle, ringRadius } from './podSegRing';

export type V3 = readonly [number, number, number];

/** Rohrradius des Zylinders (m). Stange 0,54 mal, Dichtring 1,24 mal (makeRadialRamTube). */
export const STRUT_RADIUS = 0.015;
/** Anker unter der Unterkante der Querrippe (m): Mitte des Zapfens. */
export const STRUT_UNDER = 0.02;
/** Querrippen unter der Haut (z, m), dieselben Zahlen wie `CROSS_RIBS` in tools/harness/pods_cinder_ringhw.py; Hoehe `RING.ribH` unter der Innenflaeche. */
export const CROSS_RIBS: readonly number[] = [1.84, 2.1, 2.36];

export interface RingStrutDef {
  name: 'a' | 'b';
  /** Seite in t (+1 nach +x im Rahmen des Segments, -1 nach -x). */
  side: 1 | -1;
  /** Lage in t als Anteil des halben Segmentwinkels (zwischen den Laengsrippen bei 0,42 und dem Lamellenpaket mit halber Breite 0,12 m). */
  u: number;
  /** z des Fusses auf der Wand und Hoehe der Zapfenmitte ueber der Wand (m). */
  zFoot: number;
  footLift: number;
  /** z der Querrippe, an der der Anker haengt. */
  zRib: number;
}

/** A: Fuss vorn, Anker an der hinteren Querrippe (z 2,36). B: Fuss hinten, Anker an der vorderen Querrippe (z 1,84). */
export const RING_STRUTS: readonly RingStrutDef[] = [
  { name: 'a', side: 1, u: 0.28, zFoot: 1.64, footLift: 0.03, zRib: 2.36 },
  { name: 'b', side: -1, u: 0.28, zFoot: 2.46, footLift: 0.02, zRib: 1.84 },
];

/** Pol der Bewegung, dieselbe Formel wie `RING_POLE` in podRing.ts (der Test vergleicht beide). */
export const STRUT_POLE = {
  z: RING.z0 - (RING.z1 - RING.z0),
  h: (ringRadius(RING.z0) + ringRadius(RING.z1)) / 2,
} as const;

/** Hoehe der Innenwand ueber der Achse an der Stelle (z, t) im Rahmen des Segments. */
export const hLiner = (z: number, t: number) => Math.sqrt(Math.max(linerRadius(z) ** 2 - t * t, 0));
/** Hoehe der Innenflaeche der Segmenthaut an der Stelle (z, t). */
export const hSkin = (z: number, t: number) => Math.sqrt(Math.max((ringRadius(z) - RING.thick) ** 2 - t * t, 0));
/** Hoehe der Unterkante einer Querrippe an der Stelle (z, t). */
export const hRibBottom = (z: number, t: number) => hSkin(z, t) - RING.ribH;

export interface RingStrutPoints {
  /** Lage in t (Rahmen des Segments). */
  t: number;
  /** Fuss und Anker als (t, h, z) im Rahmen des Segments (wie `toWorld` aus podRingHw.ts es erwartet). */
  foot: V3;
  anchor: V3;
}

export function ringStrutPoints(s: RingStrutDef): RingStrutPoints {
  const t = ringRadius(s.zFoot) * Math.sin(s.side * s.u * ringHalfAngle(s.zFoot));
  return {
    t,
    foot: [t, hLiner(s.zFoot, t) + s.footLift, s.zFoot],
    anchor: [t, hRibBottom(s.zRib, t) - STRUT_UNDER, s.zRib],
  };
}

/** Lage eines Punktes (z, h) bei Segmentwinkel `a` (Bogenmass, positiv = Ring oeffnet): Drehung um den Pol in der Ebene (z, h). */
export function strutRotate(z: number, h: number, a: number): [number, number] {
  const ca = Math.cos(a), sa = Math.sin(a), dz = z - STRUT_POLE.z, dh = h - STRUT_POLE.h;
  return [STRUT_POLE.z + dz * ca - dh * sa, STRUT_POLE.h + dz * sa + dh * ca];
}

/** Laenge der Mittellinie Fuss - Anker bei Segmentwinkel `a`. */
export function strutLength(p: RingStrutPoints, a: number): number {
  const [z, h] = strutRotate(p.anchor[2], p.anchor[1], a);
  return Math.hypot(z - p.foot[2], h - p.foot[1]);
}

export interface StrutClearance {
  /** Kleinster Abstand der Rohrwand (Radius `STRUT_RADIUS`) zur Wand, zur Haut und zu den Querrippen ausser der eigenen, geschlossen (m). */
  wall: number; skin: number; rib: number;
  /** Abstand zur Wand, wenn der Ring bei `a` offen steht (die Wand bleibt fest). */
  wallOpen: number;
}

/** Abstaende der Mittellinie (geschlossen) zu Wand, Haut und den Querrippen. Die Rippe des Ankers selbst zaehlt nicht (dort haengt der Zapfen). */
export function strutClearance(s: RingStrutDef, aOpen: number, steps = 400): StrutClearance {
  const p = ringStrutPoints(s), t = p.t;
  let wall = 9, skin = 9, rib = 9, wallOpen = 9;
  const [zo, ho] = strutRotate(p.anchor[2], p.anchor[1], aOpen);
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const z = p.foot[2] + (p.anchor[2] - p.foot[2]) * f, h = p.foot[1] + (p.anchor[1] - p.foot[1]) * f;
    wall = Math.min(wall, h - STRUT_RADIUS - hLiner(z, t));
    skin = Math.min(skin, hSkin(z, t) - h - STRUT_RADIUS);
    for (const rz of CROSS_RIBS) {
      if (Math.abs(rz - s.zRib) < 1e-9) continue;
      // die Rippe ist 4 mm dick: der Rohrquerschnitt schneidet sie nur dicht an z = rz
      if (Math.abs(z - rz) < STRUT_RADIUS) rib = Math.min(rib, hRibBottom(rz, t) - (h + STRUT_RADIUS));
    }
    const zz = p.foot[2] + (zo - p.foot[2]) * f, hh = p.foot[1] + (ho - p.foot[1]) * f;
    wallOpen = Math.min(wallOpen, hh - STRUT_RADIUS - hLiner(zz, t));
  }
  return { wall, skin, rib, wallOpen };
}
