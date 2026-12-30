// Web Worker entry: one share of the rock walls of a canyon (wallCrew.ts). It knows nothing of the page: road and land are built here once more from the
// same numbers, so nothing has to be handed over, and the work can begin while the page is still busy with its textures.
import * as THREE from 'three/webgpu';
import { canyonWalls } from './cliffFace';
import { courseLand } from './courses';
import { THEMES, TRACKS } from './data';
import { wallLevels } from './meshLevels';
import { makeTerrainField, recallLand, terrainCell, terrainExtent, terrainMeshHeight } from './terrain';
import { setTextureCacheEnabled } from './textures';
import { buildTrack, type Sample } from './trackBuilder';
import type { WallAsk, WallFace, WallPart, WallReply } from './wallCrew';

const ctx = self as unknown as { onmessage: ((e: MessageEvent<WallAsk & { share: [number, number] }>) => void) | null; postMessage: (m: WallReply, transfer: Transferable[]) => void };
ctx.onmessage = e => { void build(e.data).catch((err: unknown) => ctx.postMessage({ error: String(err).slice(0, 300) }, [])); };

async function build({ track, geometry, detail, reach, cache, share }: WallAsk & { share: [number, number] }) {
  const t0 = performance.now(), def = TRACKS.find(t => t.id === track)!, theme = THEMES[def.theme], td = buildTrack(def); setTextureCacheEnabled(cache);
  await recallLand(td, theme); const field = courseLand(td, makeTerrainField(td, theme, terrainCell(geometry))); if (!field.canyon) throw new Error('no canyon');
  const faces = new Map<Sample, (Float32Array | undefined)[]>(), land = terrainMeshHeight(field, terrainExtent(td, reach), geometry), t1 = performance.now();
  const { parts, stones, seams, marks } = canyonWalls({ td, plan: field.canyon, land, ceil: field.ceil, edgeDist: field.edgeDist, cell: terrainCell(geometry), geometry, detail, faces, deal: share }), t2 = performance.now();
  const where = new Map<Sample, [number, number]>(); td.paths.forEach((p, k) => p.samples.forEach((s, i) => where.set(s, [k, i])));
  const list: WallFace[] = [...faces].flatMap(([s, both]) => both.flatMap((f, side) => (f ? [{ at: where.get(s)!, side: side as 0 | 1, f }] : [])));
  ctx.postMessage({ marks, stones, seams, faces: list, ms: [t1 - t0, t2 - t1].map(Math.round) }, []);
  // one wall after the other, so that never more than one lies in memory twice
  for (let i = 0; i < parts.length; i++) {
    const g = parts[i], levels = geometry >= 2 ? await wallLevels(g) : null, attrs = Object.entries(g.attributes).map(([name, a]) => ({ name, array: a.array as Float32Array, size: a.itemSize, unit: a.normalized })), index = g.index!.array as Uint32Array, s = g.boundingSphere!, b = g.boundingBox!;
    const part: WallPart = { i, attrs, index, ball: [s.center.x, s.center.y, s.center.z, s.radius], box: [...b.min.toArray(), ...b.max.toArray()], loose: !!g.userData.loose, levels };
    ctx.postMessage({ part }, [index.buffer, ...attrs.map(a => a.array.buffer), ...(levels ? [levels.idx.buffer] : [])]); (parts as (THREE.BufferGeometry | null)[])[i] = null;
  }
  ctx.postMessage({ done: Math.round(performance.now() - t0) }, []);
}
