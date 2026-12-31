// ===== The ground within 64 m of the eye, the part that draws (plan step 2A, point 3) =====
// Two rings of one mesh, cells of 0.5 m and 1 m. The mesh never changes: it is shifted in steps of 2 m, and its vertices read the corners of the
// terrain mesh from a window of textures that follows the camera (nearRelief.ts). They interpolate those corners over the same two triangles as the
// terrain mesh, so without relief both are one surface. No cracks:
//  - inner ring to outer ring: towards its rim the inner grid slides onto the grid of the outer one,
//  - outer ring to terrain: the relief has faded there, the terrain leaves out what lies inside, the ring runs on 1.5 m under its edge.
// One view only: in splitscreen the window would have to jump between two cameras with every picture.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { CornerWindow, FADE, reliefTile, RIDGE, RING_CELL, RING_HALF, TILE, TILE_N, type Corners } from './nearRelief';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, If, abs, float, floor, fract, ivec2, max, min, mod, normalize, oneMinus, positionGeometry, positionWorld, sign, smoothstep, sqrt, step, texture, textureLoad, uniform, varyingProperty, vec2, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** what the terrain material reads from the rings instead of from the attributes of a terrain leaf */
export interface NearInputs { position: N; splat: N; uv: N; tint: N; normal: N }
export interface NearGround {
  inputs: NearInputs; /** the terrain leaves this square out: node, true inside */ inside: N;
  /** the mesh, once its material is there */ build: (mat: THREE.Material, group: THREE.Object3D) => void;
  /** before every picture: `on` = the camera is near the track */ follow: (cam: THREE.Vector3, on: boolean) => void;
  /** for tests and pictures: how much of the relief is there, 0 … 1 */ amount: { value: number }; readonly shown: boolean; /** the harness: draw without the rings */ off: boolean; readonly tile: Float32Array;
}
const CELLS = RING_HALF[0] / RING_CELL[0], SNAP = RING_CELL[1] * 2, REACH = RING_HALF[1], HOLE = REACH - 1.5;
/** corners worked out per picture: while driving · after a jump of the camera (some 5 µs each) */
const FILL = [260, 900] as const;

export function nearGround(theme: string, corners: Corners, disp: { dispose: () => void }[]): NearGround {
  const { c, x0, z0 } = corners, n = Math.ceil(2 * REACH / c) + 10, window = new CornerWindow(corners, n), tile = reliefTile(theme);
  const maps = window.data.map((d, i) => { const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.FloatType); t.name = `Nahboden ${i}`; t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; disp.push(t); return t; });
  // height and slope of the relief; the slope from both sides, over one metre
  const rel = new Uint16Array(TILE_N * TILE_N * 4), half = THREE.DataUtils.toHalfFloat, m = TILE_N - 1;
  for (let j = 0; j < TILE_N; j++) for (let i = 0; i < TILE_N; i++) {
    const k = (j * TILE_N + i) * 4, h = (a: number, b: number) => tile[((j + b) & m) * TILE_N + ((i + a) & m)];
    rel[k] = half(h(0, 0)); rel[k + 1] = half(h(1, 0) - h(-1, 0)); rel[k + 2] = half(h(0, 1) - h(0, -1)); rel[k + 3] = half(1);
  }
  const relief = new THREE.DataTexture(rel, TILE_N, TILE_N, THREE.RGBAFormat, THREE.HalfFloatType); relief.name = 'Nahboden Relief'; relief.wrapS = relief.wrapT = THREE.RepeatWrapping; relief.minFilter = relief.magFilter = THREE.LinearFilter; relief.generateMipmaps = false; relief.needsUpdate = true; disp.push(relief);

  const origin: N = uniform(new THREE.Vector2()), hole: N = uniform(0), amount: N = uniform(0), low: N = uniform(new THREE.Vector2(x0, z0));
  const VN: N = varyingProperty('vec3', 'vNearN'), VC: N = varyingProperty('vec3', 'vNearC'), VS: N = varyingProperty('vec4', 'vNearS');
  const position = Fn(() => {
    // position: x, z = cells from the middle, y = side of a cell
    const g = positionGeometry.xz, d = max(abs(g.x), abs(g.y)).div(CELLS), slide = smoothstep(0.8, 0.97, d);
    const off = g.sub(mod(abs(g), 2).mul(sign(g)).mul(slide)).mul(positionGeometry.y).toVar(), p = off.add(origin).toVar(), far = max(abs(off.x), abs(off.y)).div(REACH).toVar();
    const q = p.sub(low).div(c).toVar(), i = floor(q).toVar(), f = fract(q).toVar(), s = f.x.add(f.y).toVar(), lower = step(s, 1).toVar();
    const wa = max(oneMinus(s), 0).toVar(), wc = max(s.sub(1), 0).toVar(), wb = lower.mul(f.y).add(oneMinus(lower).mul(oneMinus(f.x))).toVar(), wd = lower.mul(f.x).add(oneMinus(lower).mul(oneMinus(f.y))).toVar();
    // (k + 0.5: a card may round k / n to just below the whole number when k is a multiple of n. The index was n then, outside the texture, the
    //  height 0: a wall across the salt pan of Boonta, 2026-12-28)
    const at = (a: number, b: number): N => { const k = i.add(vec2(a, b)); return ivec2(k.sub(floor(k.add(0.5).div(n)).mul(n))); }, ia = at(0, 0).toVar(), ib = at(0, 1).toVar(), ic = at(1, 1).toVar(), id = at(1, 0).toVar();
    // (a steep cell is split along its rim, the same rule as `rimCell` in nearRelief.ts)
    const ha = textureLoad(maps[0], ia).x.toVar(), hb = textureLoad(maps[0], ib).x.toVar(), hc = textureLoad(maps[0], ic).x.toVar(), hd = textureLoad(maps[0], id).x.toVar();
    If(abs(ha.sub(hc)).add(RIDGE).lessThan(abs(hb.sub(hd))).or(min(ha, hc).greaterThan(max(hb, hd).add(RIDGE))), () => {
      const up = step(f.x, f.y).toVar(); wa.assign(oneMinus(max(f.x, f.y))); wb.assign(up.mul(f.y.sub(f.x))); wc.assign(min(f.x, f.y)); wd.assign(oneMinus(up).mul(f.x.sub(f.y)));
    });
    const mixed = (t: THREE.Texture): N => textureLoad(t, ia).mul(wa).add(textureLoad(t, ib).mul(wb)).add(textureLoad(t, ic).mul(wc)).add(textureLoad(t, id).mul(wd));
    const A = mixed(maps[0]).toVar(), B = mixed(maps[1]).toVar(), C = mixed(maps[2]).toVar();
    const k = C.z.mul(amount).mul(oneMinus(smoothstep(FADE[0], FADE[1], far))).toVar(), r = texture(relief, p.div(TILE).add(0.5 / TILE_N)).level(0).toVar();
    const up = sqrt(max(oneMinus(A.y.mul(A.y)).sub(A.z.mul(A.z)), 0.01));
    VN.assign(normalize(vec3(A.y.sub(r.y.mul(k).mul(up)), up, A.z.sub(r.z.mul(k).mul(up)))));
    VC.assign(B.xyz.mul(r.x.mul(k).mul(0.9).add(1))); // (a hollow lies a little darker, a crest lighter)
    VS.assign(TSL.vec4(B.w, C.x, C.y, A.w));
    return vec3(p.x, A.x.add(r.x.mul(k)).sub(smoothstep(HOLE / REACH - 0.02, 1, far).mul(0.05)), p.y);
  })();
  const inside = max(abs(positionWorld.x.sub(origin.x)), abs(positionWorld.z.sub(origin.y))).lessThan(hole);

  let mesh: THREE.Mesh | null = null, shown = false;
  const self: NearGround = {
    off: false, inputs: { position, splat: VS, uv: positionWorld.xz.div(30), tint: VC, normal: normalize(VN) }, inside, amount, tile,
    get shown() { return shown; },
    build: (mat, group) => {
      const g = ringGeometry(); disp.push(g); mesh = new THREE.Mesh(g, mat); mesh.name = 'nearGround'; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.castShadow = false; mesh.matrixAutoUpdate = false; mesh.visible = false; group.add(mesh);
    },
    follow: (cam, on) => {
      if (!mesh) return;
      const ox = Math.round(cam.x / SNAP) * SNAP, oz = Math.round(cam.z / SNAP) * SNAP;
      if (on && !self.off) {
        if (window.moveTo(Math.round((ox - x0) / c), Math.round((oz - z0) / c))) { shown = false; amount.value = 0; }
        window.fill(shown ? FILL[0] : FILL[1]); if (window.dirty) { window.dirty = false; for (const t of maps) t.needsUpdate = true; }
        if (window.ready) shown = true;
      } else shown = false;
      origin.value.set(ox, oz); mesh.visible = shown; hole.value = shown ? HOLE : 0; amount.value = shown ? Math.min(1, amount.value + 0.05) : 0; // (it rises within a third of a second instead of popping up)
    },
  };
  return self;
}

/** Both rings as one mesh. The outer one is open where the inner one lies, but for a lap of one metre. */
export function ringGeometry(): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [], w = CELLS * 2 + 1;
  RING_CELL.forEach((cell, r) => {
    const base = pos.length / 3, open = r ? RING_HALF[0] / cell - 1 : 0;
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) pos.push(i - CELLS, cell, j - CELLS);
    for (let j = 0; j < w - 1; j++) for (let i = 0; i < w - 1; i++) {
      const x = i - CELLS, z = j - CELLS; if (x >= -open && x < open && z >= -open && z < open) continue;
      const a = base + j * w + i, b = a + w, cc = b + 1, d = a + 1; idx.push(a, b, d, b, cc, d); // (split like the cells of the terrain)
    }
  });
  const g = new THREE.BufferGeometry(), up = new Float32Array(pos.length); for (let k = 1; k < up.length; k += 3) up[k] = 1;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(up, 3)); g.setIndex(idx);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); void float; return g;
}
