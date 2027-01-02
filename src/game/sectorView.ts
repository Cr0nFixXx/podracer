interface Draw { visible: boolean; castShadow: boolean }
export interface SectorCell {
  mesh: Draw; x: number; z: number;
  view2: number; min2?: number;
  lod?: Draw; lod2?: number;
  /** Dynamic shadow reach plus sector radius, or a fixed squared distance. */
  pad?: number; shadow2?: number;
}

interface Level {
  size: number;
  columns: Map<number, Map<number, SectorCell[]>>;
  last?: SectorCell[];
}

function hide(cell: SectorCell) {
  cell.mesh.visible = cell.mesh.castShadow = false;
  if (cell.lod) cell.lod.visible = cell.lod.castShadow = false;
}

/** Reverse index: each sector registers in every camera tile touched by its
 * bounding square. Only the broad phase is quantized. The final tests still
 * use the actual camera and the same strict radii, even in split view. */
/** What is small is drawn within a few hundred metres only. That distance follows „LOD-Distanz“ above 1, up to GROW_MOST times and GROW_TO metres: chips and scree on the
 *  road came into being 110 m ahead on every level (2027-01-02, issue #60). Things that are seen from further away anyway stay as they are. */
export const GROW_MOST = 2, GROW_TO = 520;
const furthest = (c: SectorCell, bias: number) => { const r = Math.sqrt(c.view2); return bias <= 1 || r >= GROW_TO || c.min2 || c.lod ? r : Math.min(GROW_TO, r * Math.min(GROW_MOST, bias)); };
export function sectorView(cells: SectorCell[]) {
  const levels: Level[] = [];
  for (const cell of cells) {
    hide(cell);
    const radius = furthest(cell, GROW_MOST);
    // Choose the grid by reach. Even 3.4 km skylines need at most 25 entries.
    let size = 256;
    while (radius > size * 2) size *= 2;
    let level = levels.find(l => l.size === size);
    if (!level) { level = { size, columns: new Map() }; levels.push(level); }
    const x1 = Math.floor((cell.x + radius)/size), z1 = Math.floor((cell.z + radius)/size);
    for (let x = Math.floor((cell.x - radius)/size); x <= x1; x++) {
      let column = level.columns.get(x);
      if (!column) { column = new Map(); level.columns.set(x, column); }
      for (let z = Math.floor((cell.z - radius)/size); z <= z1; z++) {
        let list = column.get(z);
        if (!list) { list = []; column.set(z, list); }
        list.push(cell);
      }
    }
  }

  return (camera: { x: number; z: number }, lodBias2 = 1, shadowReach = 0) => {
    let visited = 0; const bias = Math.sqrt(lodBias2), grown = bias > 1;
    for (const level of levels) {
      const x = Math.floor(camera.x/level.size), z = Math.floor(camera.z/level.size);
      const list = level.columns.get(x)?.get(z);
      if (list !== level.last) {
        if (level.last) for (const old of level.last) hide(old);
        level.last = list;
      }
      if (!list) continue;
      visited += list.length;
      for (let i = 0; i < list.length; i++) {
        const c = list[i], dx = c.x - camera.x, dz = c.z - camera.z, d2 = dx*dx + dz*dz;
        const visible = d2 >= (c.min2 ?? 0) && d2 < (grown && c.view2 < GROW_TO * GROW_TO && !c.min2 && !c.lod ? Math.min(GROW_TO * GROW_TO, c.view2 * Math.min(GROW_MOST * GROW_MOST, lodBias2)) : c.view2);
        const cast = visible && d2 < (c.pad ? (shadowReach + c.pad)**2 : c.shadow2 ?? 0);
        const near = !c.lod || d2 < c.lod2! * lodBias2;
        c.mesh.visible = visible && near;
        c.mesh.castShadow = cast;
        if (c.lod) {
          c.lod.visible = visible && !near;
          c.lod.castShadow = cast;
        }
      }
    }
    return visited;
  };
}