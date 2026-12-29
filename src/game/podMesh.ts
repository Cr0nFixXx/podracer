// podmesh/1: quantisierte Netze, in Blender modelliert (tools/harness/pods_mesh_io.py schreibt, dieses Modul liest).
// Reines Modul wie die Schmiede: kein `import`, kein three, kein Browsercode. Die Node-Pruefung laedt es genauso wie das Spiel.
// Das Spiel macht daraus `THREE.BufferGeometry` (ab 3C-2); hier entstehen nur typisierte Arrays.

export interface PodMeshRaw {
  id: string; lod: string; n: number; tris: number;
  center: number[]; half: number[];
  pos: string; nrm: string; uv: string; msk: string; idx: string;
}
export interface PodMeshDoc { format: string; meta: Record<string, unknown>; parts: PodMeshRaw[] }

export interface PodMeshPart {
  id: string; lod: string; vertices: number; triangles: number;
  /** Meter, Motorrahmen des Spiels (z entlang der Achse, Winkel ab +y nach +x). */
  position: Float32Array;
  normal: Float32Array;
  /** Meter (das Spiel teilt durch TILE). */
  uv: Float32Array;
  /** RGBA 0..255: Kante, Vertiefung, Hitze, Werkstoff (0 Lack, 1 Innenstahl). */
  mask: Uint8Array;
  index: Uint32Array;
}

function bytes(b64: string): ArrayBuffer {
  const s = atob(b64), u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return u.buffer;
}

export function decodePart(r: PodMeshRaw): PodMeshPart {
  const n = r.n;
  const q = new Int16Array(bytes(r.pos)), nq = new Int8Array(bytes(r.nrm)), uq = new Int16Array(bytes(r.uv));
  const mask = new Uint8Array(bytes(r.msk)), ix = new Uint16Array(bytes(r.idx));
  if (q.length !== n * 3 || nq.length !== n * 3 || uq.length !== n * 2 || mask.length !== n * 4 || ix.length !== r.tris * 3) {
    throw new Error(`podMesh: part ${r.id}/${r.lod} has inconsistent array lengths`);
  }
  const position = new Float32Array(n * 3), normal = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  for (let i = 0; i < n * 3; i++) position[i] = r.center[i % 3] + (q[i] / 32767) * r.half[i % 3];
  for (let i = 0; i < n; i++) {
    const x = nq[i * 3], y = nq[i * 3 + 1], z = nq[i * 3 + 2], l = Math.hypot(x, y, z) || 1;
    normal[i * 3] = x / l; normal[i * 3 + 1] = y / l; normal[i * 3 + 2] = z / l;
  }
  for (let i = 0; i < n * 2; i++) uv[i] = uq[i] / 2048;
  const index = new Uint32Array(ix.length);
  for (let i = 0; i < ix.length; i++) {
    if (ix[i] >= n) throw new Error(`podMesh: part ${r.id}/${r.lod} has an index beyond its ${n} vertices`);
    index[i] = ix[i];
  }
  return { id: r.id, lod: r.lod, vertices: n, triangles: r.tris, position, normal, uv, mask, index };
}

export function decodeDoc(doc: PodMeshDoc): PodMeshPart[] {
  if (doc.format !== 'podmesh/1') throw new Error(`podMesh: unknown format ${doc.format}`);
  return doc.parts.map(decodePart);
}
