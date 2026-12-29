// Cinder CX-32, 3C-1: der Segmentring. Vier Bogensegmente der Triebwerkstonne, modelliert in Blender
// (tools/harness/pods_cinder_segring.py, Daten in src/assets/pods/cinder-segring.json).
// Reines Modul: kein `import`, kein three. Die Zahlen hier muessen mit denen im Blender-Skript uebereinstimmen,
// der Modultest vergleicht sie mit den Metadaten der Datei (Veraltetes faellt dort sofort auf).

/** Flaechenfunktion der Tonne: Polygonzug (z, r), dasselbe Profil wie `prof([[1.113,1.407],[1.29,1.681],[1.311,2.582],[1.211,2.616]])` in cinder.ts. */
export const RING_SURFACE: readonly (readonly [number, number])[] = [[1.407, 1.113], [1.681, 1.29], [2.582, 1.311], [2.616, 1.211]];

export const RING = {
  z0: 1.56,           // Vorderkante der Segmente (m)
  z1: 2.55,           // Hinterkante
  gap: 0.004,         // Fuge, ueberall gleich breit, entlang der Flaeche gemessen
  thick: 0.03,        // Wandstaerke
  corner: 0.012,      // Eckenradius
  edge: 0.0016,       // Fase der Aussenkante
  centers: [45, 135, 225, 315], // Grad, ab +y nach +x
  rib: 0.004,         // Rippenstaerke
  ribH: 0.04,         // Rippenhoehe unter der Innenflaeche
} as const;

/** 3C-3a: die dunkle Innenwand unter dem Ring, Polygonzug (z, r), dieselben Zahlen wie `prof([[1.064,1.31],[1.166,1.66],[1.2,2.5],[1.246,2.61],...])` in cinder.ts
 *  (r, z dort). Sie liegt rund 50 mm tiefer als vorher, damit die Rippen der Segmente sie nicht mehr durchstossen und Raum fuer Lenker und Lagerboecke bleibt. */
export const RING_LINER: readonly (readonly [number, number])[] = [[1.31, 1.064], [1.66, 1.166], [2.5, 1.2], [2.61, 1.246], [3.05, 1.227]];
/** Die Innenwand vor 3C-3a (Beleg im Bericht 3C-3a, der Test haelt fest: nirgends tiefer als vorher gewollt, nirgends hoeher). */
export const RING_LINER_OLD: readonly (readonly [number, number])[] = [[1.31, 1.064], [1.66, 1.216], [2.61, 1.246], [3.05, 1.227]];

export function linerRadius(z: number, pts: readonly (readonly [number, number])[] = RING_LINER): number {
  if (z <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (z <= pts[i][0]) return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * (z - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]);
  }
  return pts[pts.length - 1][1];
}

/** Raum zwischen Innenwand und Innenflaeche der Segmente an der Stelle z (m). */
export function ringRoom(z: number): number {
  return ringRadius(z) - RING.thick - linerRadius(z);
}

export type RingLod = 'fine' | 'mid' | 'coarse';
export const RING_LODS: readonly RingLod[] = ['fine', 'mid', 'coarse'];

/** Radius der Tonne an der Stelle z: Rumpf und Klappe lesen dieselbe Funktion, daher ist die Fuge ueberall gleich breit. */
export function ringRadius(z: number): number {
  const p = RING_SURFACE;
  if (z <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++) {
    if (z <= p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (z - p[i - 1][0]) / (p[i][0] - p[i - 1][0]);
  }
  return p[p.length - 1][1];
}

/** Halber Oeffnungswinkel eines Segments an der Stelle z: ein Viertelkreis abzueglich der halben Fuge. */
export function ringHalfAngle(z: number): number {
  return Math.PI / 4 - (RING.gap / 2) / ringRadius(z);
}
