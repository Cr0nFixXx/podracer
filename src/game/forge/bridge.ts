import * as THREE from "three";

/**
 * Brücke zwischen Schmiede und `PartBuilder`, Stufe 2 des Vertex-Vertrags (ADR 0030, Schritt 3B-1).
 *
 * Vertrag der Pod-Geometrie, den jeder `PartBuilder`-Eimer einheitlich trägt:
 * - `aTint` (RGBA8, normalisiert): Farbe (Gamma 2) und Grundrauheit der Schmiede.
 * - `aMask` (RGBA8, normalisiert): x Kante, y Vertiefung / Schmutz, z Hitze, w Werkstoffart / 8.
 * - **Altteile** (alles, was nicht aus der Schmiede kommt) tragen `NEUTRAL_TINT` und `NEUTRAL_MASK`.
 *   `aTint.a == 0` heißt „keine Schmiededaten“: Schmiedeteile haben dort die Rauheit und mindestens 1
 *   (die Brücke hebt eine 0 auf 1), also kann der Shader beide Sorten sicher trennen.
 *
 * Bis 3B-2 liest kein Shader die beiden Attribute: Three.js bindet nur, was der Shader benutzt (kein
 * Vertex-Puffer, kein Zeichenaufruf, Bild bit-gleich), die Kosten sind 8 Byte CPU-Speicher je Vertex.
 */
export const NEUTRAL_TINT: readonly [number, number, number, number] = [255, 255, 255, 0];
export const NEUTRAL_MASK: readonly [number, number, number, number] = [0, 0, 0, 0];

/** Neutrales RGBA8-Attribut (normalisiert) für `n` Vertices. */
export function neutralBytes(n: number, v: readonly [number, number, number, number]): THREE.BufferAttribute {
  const a = new Uint8Array(n * 4);
  if (v[0] | v[1] | v[2] | v[3]) for (let i = 0; i < n; i++) { a[i * 4] = v[0]; a[i * 4 + 1] = v[1]; a[i * 4 + 2] = v[2]; a[i * 4 + 3] = v[3]; }
  return new THREE.BufferAttribute(a, 4, true);
}

/**
 * Macht ein Schmiede-Bauteil (`MB.build()`) für den `PartBuilder` tauglich:
 * - `tint` und `mask` heißen jetzt `aTint` und `aMask` (Werte unverändert, nur `aTint.a` mindestens 1).
 * - Die UVs der Schmiede sind metrisch (1 UV = 1 m), der Pod-Vertrag rechnet in Kacheln (`TILE` m je UV).
 * - `aLiv` setzt der `PartBuilder` selbst (Modus aus dem Aufruf).
 *
 * Verändert `g` an Ort und Stelle (gedacht für frisch gebaute Geometrie) und gibt sie zurück.
 */
export function contractAttrs(g: THREE.BufferGeometry, tile: number): THREE.BufferGeometry {
  for (const [from, to] of [["tint", "aTint"], ["mask", "aMask"]] as const) {
    const at = g.attributes[from] as THREE.BufferAttribute | undefined;
    if (!at) continue;
    g.deleteAttribute(from);
    g.setAttribute(to, at);
  }
  const tint = g.attributes.aTint as THREE.BufferAttribute | undefined;
  if (tint) { const a = tint.array as Uint8Array; for (let i = 3; i < a.length; i += 4) if (a[i] === 0) a[i] = 1; }
  const uv = g.attributes.uv as THREE.BufferAttribute | undefined;
  if (uv) for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile, uv.getY(i) / tile);
  return g;
}
