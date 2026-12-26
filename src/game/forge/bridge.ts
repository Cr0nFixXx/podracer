import * as THREE from "three";

/**
 * Brücke, Stufe 1 des Vertex-Vertrags (ADR 0030): macht ein Schmiede-Bauteil (`MB.build()`) für den heutigen
 * `PartBuilder` tauglich, ohne dessen Material-Vertrag anzufassen.
 *
 * - `tint` und `mask` entfallen. Der Werkstoff steckt im `MatKey` des Eimers, in dem das Bauteil landet.
 * - Die UVs der Schmiede sind metrisch (1 UV = 1 m), der heutige Vertrag rechnet in Kacheln (`TILE` m je UV).
 * - `aLiv` setzt der `PartBuilder` selbst (Modus aus dem Aufruf).
 *
 * Verändert `g` an Ort und Stelle (gedacht für frisch gebaute Geometrie) und gibt sie zurück.
 */
export function legacyAttrs(g: THREE.BufferGeometry, tile: number): THREE.BufferGeometry {
  for (const name of ["tint", "mask"]) if (g.attributes[name]) g.deleteAttribute(name);
  const uv = g.attributes.uv as THREE.BufferAttribute | undefined;
  if (uv) for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile, uv.getY(i) / tile);
  return g;
}
