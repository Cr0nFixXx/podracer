// ===== Unpacks what tools/kitPack.mjs packed for the build (issue #64) =====
// A web host took about 119 MiB of the game and dropped the rest without a word, and 133 MiB of it were the parts made in Blender. They are packed as
// meshes now: a triangle names an edge that was there a moment ago, a new corner only its distance from where the neighbour points. Nothing is lost,
// every block comes back byte for byte as the unpackers in kits.ts, rockParts.ts and forge/cast.ts have always read it (tests `Bausatz:`).
import { inflateSync } from 'three/examples/jsm/libs/fflate.module.js';

/** A packed part: a text in the JSON file (tests, harness, dev server) or a block of the built file */
export type KitText = string | KitBlock;
type Head = number[]; /** corners · indices · third corners · far ones · one way of guessing per column */
type Entry = [size: number, kind: number, ...heads: Head[]];
interface Mesh { n: number; idx: Uint32Array; cols: (Uint8Array | Uint16Array)[] }
const RING = 85, BITS = [[], [16, 16, 16, 8, 8, 8, 8, 8], [16, 16, 16, 8, 8, 8, 8, 8, 8], [16, 16, 16, 8, 8, 8, 8]];

/** One mesh out of its streams, the counterpart of `packMesh`. Returns where the next one begins. */
function readMesh(d: Uint8Array, at: number, [n, m, thirds, fars, ...ways]: Head, bits: number[]): [Mesh, number] {
  const tri = m / 3, codes = d.subarray(at, at += tri), third = d.subarray(at, at += thirds), far = d.subarray(at, at += fars * 3);
  const idx = new Uint32Array(m), seen = new Uint8Array(n), order = new Uint32Array(n), from = new Int32Array(n * 3).fill(-1), eu = new Uint32Array(RING), ev = new Uint32Array(RING), eo = new Uint32Array(RING);
  let head = 0, next = 0, met = 0, t3 = 0, f = 0;
  const push = (u: number, v: number, o: number) => { eu[head] = u; ev[head] = v; eo[head] = o; head = head + 1 === RING ? 0 : head + 1; };
  const corner = (u: number, v: number, o: number) => {
    let z = third[t3++]; if (z === 255) { z = far[f] | (far[fars + f] << 8) | (far[fars * 2 + f] << 16); f++; }
    const w = z === 0 ? next : next - (z & 1 ? (z + 1) >> 1 : -(z >> 1));
    if (!seen[w]) { seen[w] = 1; order[met] = w; const k = met * 3; from[k] = u; from[k + 1] = v; from[k + 2] = o; met++; next = w + 1; }
    return w;
  };
  for (let t = 0; t < tri; t++) {
    const code = codes[t], i = t * 3;
    if (code === 255) { const a = corner(-1, -1, -1), b = corner(a, -1, -1), c = corner(a, b, -1); idx[i] = a; idx[i + 1] = b; idx[i + 2] = c; push(a, b, c); push(b, c, a); push(c, a, b); continue; }
    const r = code % 3, e = (head - 1 - (code - r) / 3 + RING) % RING, a = ev[e], b = eu[e], w = corner(a, b, eo[e]);
    idx[i + r] = a; idx[i + (r + 1) % 3] = b; idx[i + (r + 2) % 3] = w; push(b, w, a); push(w, a, b);
  }
  for (let i = 0; i < n; i++) if (!seen[i]) order[met++] = i;
  const cols = bits.map((b, c) => {
    const v = b === 8 ? new Uint8Array(n) : new Uint16Array(n), lo = d.subarray(at, at + n), hi = d.subarray(at + n, at + n * 2), way = ways[c]; at += n * b / 8; let last = 0;
    for (let i = 0, k = 0; i < n; i++, k += 3) {
      const u = from[k], q = from[k + 1], o = from[k + 2], z = b === 8 ? lo[i] : lo[i] | (hi[i] << 8); let p = last;
      if (o >= 0 && way === 0) p = v[u] + v[q] - v[o]; else if (q >= 0 && way < 2) p = (b === 8 ? ((v[u] << 24) >> 24) + ((v[q] << 24) >> 24) : v[u] + v[q]) >> 1; else if (u >= 0) p = v[u];
      const w = order[i]; v[w] = p + (z & 1 ? -((z + 1) >> 1) : z >> 1); last = v[w];
    }
    return v;
  });
  return [{ n, idx, cols }, at];
}

/** rockParts.ts: steps from the value before, low and high bytes in rows of their own */
function joinRock(lead: Uint8Array, { n, idx, cols }: Mesh) {
  const m = idx.length, out = new Uint8Array(32 + n * 11 + m * 4); new Uint32Array(out.buffer, 0, 2).set([n, m]); out.set(lead, 8); let at = 32;
  cols.forEach((v, c) => { let q = 0; if (c < 3) { for (let i = 0; i < n; i++) { const d = v[i] - q; out[at + i] = d; out[at + n + i] = d >> 8; q = v[i]; } at += n * 2; } else { for (let i = 0; i < n; i++) { out[at + i] = v[i] - q; q = v[i]; } at += n; } });
  for (let i = 0, q = 0; i < m; i++) { const d = idx[i] - q, z = d < 0 ? -2 * d - 1 : 2 * d; out[at + i] = z; out[at + m + i] = z >> 8; out[at + m * 2 + i] = z >> 16; out[at + m * 3 + i] = z >>> 24; q = idx[i]; }
  return out;
}
/** kits.ts: plain values, corner after corner */
function joinKit(lead: Uint8Array, { n, idx, cols }: Mesh) {
  const m = idx.length, at = 32 + n * 12, start = at + (4 - at % 4) % 4, out = new Uint8Array(start + m * (n > 65535 ? 4 : 2)); new Uint32Array(out.buffer, 0, 2).set([n, m]); out.set(lead, 8);
  const P = new Uint16Array(out.buffer, 32, n * 3); for (let i = 0, k = 0; i < n; i++, k += 3) for (let a = 0; a < 3; a++) { P[k + a] = cols[a][i]; out[32 + n * 6 + k + a] = cols[3 + a][i]; out[32 + n * 9 + k + a] = cols[6 + a][i]; }
  if (n > 65535) new Uint32Array(out.buffer, start, m).set(idx); else new Uint16Array(out.buffer, start, m).set(idx); return out;
}
/** forge/cast.ts: one mesh per material, zigzag steps in three rows */
function joinCast(meshes: Mesh[]) {
  const out = new Uint8Array(meshes.reduce((a, { n, idx }) => a + n * 13 + idx.length * 3, 0)); let at = 0;
  const steps = (v: ArrayLike<number>) => { const n = v.length; for (let i = 0, q = 0; i < n; i++) { const d = v[i] - q, z = d < 0 ? -2 * d - 1 : 2 * d; out[at + i] = z; out[at + n + i] = z >> 8; out[at + n * 2 + i] = z >> 16; q = v[i]; } at += n * 3; };
  for (const { n, idx, cols } of meshes) { for (let c = 0; c < 3; c++) steps(cols[c]); for (let c = 3; c < 7; c++) { out.set(cols[c], at); at += n; } steps(idx); }
  return out;
}

export class KitBlock {
  constructor(private zip: Uint8Array<ArrayBuffer>, private entry: Entry) {}
  private join(d: Uint8Array): Uint8Array<ArrayBuffer> {
    const [, kind, ...heads] = this.entry; if (kind === 0) return d as Uint8Array<ArrayBuffer>;
    let at = kind === 3 ? 0 : 24; const lead = d.subarray(0, at), meshes = heads.map(h => { const [mesh, end] = readMesh(d, at, h, BITS[kind]); at = end; return mesh; });
    return kind === 1 ? joinRock(lead, meshes[0]) : kind === 2 ? joinKit(lead, meshes[0]) : joinCast(meshes);
  }
  /** for the pods: they are built in one go and cannot wait */
  now() { return this.join(inflateSync(this.zip)); }
  async bytes() { return this.join(new Uint8Array(await new Response(new Blob([this.zip]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())); }
}
/** What a part was before it was packed, wherever it comes from */
export async function kitBytes(part: KitText): Promise<ArrayBuffer> {
  if (typeof part !== 'string') return (await part.bytes()).buffer;
  const zip = Uint8Array.from(atob(part), c => c.charCodeAt(0)); return new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

/** The built file -> the tree of the JSON file, with a `KitBlock` in place of every packed text. Nothing is unpacked yet. */
export function openKit<T>(file: ArrayBuffer): T {
  const all = new Uint8Array(file), size = new DataView(file).getUint32(4, true); if (String.fromCharCode(...all.subarray(0, 4)) !== 'KP1\0') throw new Error('Bausatz unlesbar: Kopf fehlt');
  const { tree, list } = JSON.parse(new TextDecoder().decode(inflateSync(all.subarray(8, 8 + size)))) as { tree: unknown; list: Entry[] }; let at = 8 + size;
  const blocks = list.map(e => new KitBlock(all.subarray(at, at += e[0]), e)); if (at !== all.length) throw new Error(`Bausatz unvollstaendig: ${all.length} von ${at} Bytes`);
  const walk = (v: unknown): unknown => { if (Array.isArray(v)) return v.map(walk); if (!v || typeof v !== 'object') return v; const k = (v as { $?: number }).$; return k !== undefined ? blocks[k] : Object.fromEntries(Object.entries(v).map(([name, q]) => [name, walk(q)])); };
  return walk(tree) as T;
}
