// ===== The open sea, the part that draws (plan step 2E, 2026-12-26) – how the waves come about is in oceanBake.ts =====
// `oceanLook` reads the loop: height for the corners of the mesh, slope and foam for every pixel. `oceanMesh` is a sheet of water that is
// fine under the camera and coarser with distance (every level half as fine as the one inside it), out to the horizon. `seaDepth` is a map
// of how deep the water is: colour, breaking waves at the shore and the light on the sand all follow from it.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { BANDS, bakeOcean, packOcean, unpackOcean, type OceanLoop } from './oceanBake';
import { newTextureWorker } from './textures';
import { readBytes, texPut } from './texStore';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { Fn, abs, cameraPosition, clamp, float, floor, fract, int, max, mix, mod, oneMinus, positionGeometry, positionWorld, sign, smoothstep, tanh, texture, varying, vec2, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const ssInv = (a: number, b: number, x: N): N => oneMinus(smoothstep(b, a, x));

const KEY = 'ocean|1'; let memo: Promise<OceanLoop> | null = null;
/** The loop, from the store of the browser, from the worker, or worked out right here. Asked for once per page. */
export function oceanLoop(): Promise<OceanLoop> {
  return (memo ??= (async () => {
    const kept = await readBytes(KEY).catch(() => null), known = kept && unpackOcean(kept); if (known) return known;
    const w = newTextureWorker();
    const loop = w ? await new Promise<OceanLoop>(done => { const here = () => { w.terminate(); done(bakeOcean()); }; w.onerror = here; w.onmessage = (e: MessageEvent<{ ocean?: OceanLoop }>) => { if (!e.data.ocean) { here(); return; } w.terminate(); done(e.data.ocean); }; w.postMessage({ id: 0, ocean: true }); }) : bakeOcean();
    void texPut([[KEY, packOcean(loop)]]).catch(() => {}); return loop;
  })());
}

/** All pictures of all patches in one array: one texture of the sixteen a material may bind. */
export function oceanTexture(o: OceanLoop): THREE.DataArrayTexture {
  const t = new THREE.DataArrayTexture(o.bytes as Uint8Array<ArrayBuffer>, o.n, o.n, o.frames * BANDS.length); t.name = 'Seegang'; t.format = THREE.RGBAFormat;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}

export interface OceanWaves { /** metres over the mean level */ h: N; /** ∂h/∂x, ∂h/∂z */ grad: N; /** 0 … 1 */ foam: N; /** mean square slope of the waves that are too small to be seen from here: goes into the roughness */ lost: N }
export interface OceanLook { /** for a pixel; `pixels` = metres it covers */ waves(wxz: N, pixels: N): OceanWaves; /** for a corner of a mesh whose corners stand `cell` metres apart */ lift(wxz: N, cell: N): N }

/** Highest wave that is drawn, m: the decks of the roads over the sea begin above it. */
export const OCEAN_TOP = 0.92;
/** The same waves, seen twice: once as they are and once turned and stretched (longer waves run slower round, as they do in nature). From
 *  above, no patch of the sea looks like the next one. */
const TWICE: { band: number; turn: number; stretch: number; share: number; shift: number }[] = [
  { band: 0, turn: 0, stretch: 1, share: 0.78, shift: 0 }, { band: 0, turn: 0.47, stretch: 1.618, share: 0.62, shift: 0.37 },
  { band: 1, turn: -0.18, stretch: 1, share: 0.8, shift: 0.11 }, { band: 1, turn: 0.71, stretch: 1.37, share: 0.6, shift: 0.63 },
  { band: 2, turn: 0.32, stretch: 1, share: 1, shift: 0.29 },
];
/** `clock` in seconds, `amp` = height of the sea (1 = as worked out), `wind` 0 … 1 raises the small waves */
export function oceanLook(o: OceanLoop, tex: THREE.DataArrayTexture, u: { clock: N; amp: N; wind: N }): OceanLook {
  const taps = TWICE.map(t => ({ ...t, ...BANDS[t.band], c: Math.cos(t.turn), s: Math.sin(t.turn), high: o.high[t.band] * t.share * t.stretch, steep: o.steep[t.band] * t.share, rough: o.rough[t.band] * t.share ** 2 }));
  /** the big waves stand as high as the sea is, the small ones follow the wind */
  const amount = (band: number): N => (band === 0 ? u.amp : band === 1 ? mix(u.amp, u.wind.mul(1.5).add(0.45), 0.5) : u.wind.mul(1.25).add(0.4));
  const read = (t: (typeof taps)[number], p: N, level?: number): N => {
    const q = vec2(p.x.mul(t.c).sub(p.y.mul(t.s)), p.x.mul(t.s).add(p.y.mul(t.c))).div(t.size * t.stretch), f = fract(u.clock.div(t.period * Math.sqrt(t.stretch)).add(t.shift)).mul(o.frames).toVar(), i = floor(f).toVar(), base = t.band * o.frames;
    const at = (k: N): N => { const s = texture(tex, q).depth(int(k.add(base))); return level === undefined ? s : s.level(level); };
    return mix(at(i), at(mod(i.add(1), o.frames)), fract(f));
  };
  const byte = (v: N): N => v.mul(255 / 127).sub(128 / 127);
  return {
    waves(p, pixels) {
      let h: N = float(0), gx: N = float(0), gz: N = float(0), foam: N = float(0), lost: N = float(0);
      for (const t of taps) {
        const shortest = Math.max(t.from, 0.2) * t.stretch, k = amount(t.band), seen = ssInv(shortest * 2.6, shortest * 0.45, pixels), v = read(t, p).toVar(), g = byte(v.yz).mul(t.steep).mul(k);
        // (turned back into the world)
        gx = gx.add(g.x.mul(t.c).add(g.y.mul(t.s))); gz = gz.add(g.y.mul(t.c).sub(g.x.mul(t.s))); h = h.add(byte(v.x).mul(t.high).mul(k));
        foam = foam.add(v.w.mul([0.62, 0.42, 0.14][t.band] * t.share)); // (how much of it stays is up to the wind, see `waterMaterial`)
        lost = lost.add(k.mul(k).mul(oneMinus(seen.mul(seen))).mul(t.rough));
      }
      return { h, grad: vec2(gx, gz), foam, lost };
    },
    lift(p, cell) {
      let y: N = float(0);
      for (const t of taps) if (t.band < 2) { const len = t.from * t.stretch; y = y.add(byte(read(t, p, 0).x).mul(t.high).mul(amount(t.band)).mul(ssInv(len * 0.85, len * 0.3, cell))); }
      return tanh(y.div(OCEAN_TOP)).mul(OCEAN_TOP);
    },
  };
}

/** Quads along the edge of a level, edge of the finest one (m), number of levels: 0.5 m under the camera, 8 km to the horizon. */
const GRID = 64, FINE = 0.5, LEVELS = 9;
/** Corner = (column, edge of the quad in metres, row): the vertex shader puts it into the world. */
function sheet(): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [], h = GRID / 2, w = GRID + 1;
  for (let l = 0; l < LEVELS; l++) {
    const base = pos.length / 3, cell = FINE * 2 ** l, hole = l ? h / 2 - 2 : 0; for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) pos.push(i - h, cell, j - h);
    for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) { const x = i - h, z = j - h; if (hole && x >= -hole && x < hole && z >= -hole && z < hole) continue; const a = base + j * w + i, b = a + 1, c = a + w, d = c + 1; if ((i + j) & 1) idx.push(a, c, d, a, d, b); else idx.push(a, c, b, b, c, d); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); return g;
}
/** The middle of a level: the camera, in steps of two quads, so that no corner ever slides over the water. */
const middle = (cell: N): N => floor(cameraPosition.xz.div(cell.mul(2)).add(0.5)).mul(cell).mul(2);
/** Where a corner of the sheet lies in the world: near the rim of its level it moves onto the corners of the next one. */
export const sheetPoint = Fn(() => {
  const c = positionGeometry.xz, cell = positionGeometry.y, d = max(abs(c.x), abs(c.y)).div(GRID / 2), to = smoothstep(0.72, 0.94, d); return c.sub(mod(abs(c), 2).mul(sign(c)).mul(to)).mul(cell).add(middle(cell));
});
/** false where a finer level of the sheet covers this one */
export function sheetShown(): N { const cell = varying(positionGeometry.y), fine = cell.mul(0.5), q = abs(positionWorld.xz.sub(middle(fine))), in2 = max(q.x, q.y).lessThan(fine.mul(GRID / 2)); return cell.lessThan(FINE * 1.5).or(in2.not()); }
/** water of a world at `level`; the material has to use `sheetPoint` (`fx.sheet` in `waterMaterial`) */
export function oceanMesh(mat: THREE.Material, level: number): THREE.Mesh { const m = new THREE.Mesh(sheet(), mat); m.name = 'Meer'; m.position.y = level; m.frustumCulled = false; m.receiveShadow = true; return m; }

export interface SeaDepth { tex: THREE.DataTexture; x0: number; z0: number; sx: number; sz: number; /** at a point of the world, metres (0 at the shore, −2 … 14) */ at(wxz: N): N }
/** How deep the water is, every `cell` metres. The drawn land is asked only where the shore runs – a query costs microseconds, and there are
 *  800,000 points –, everywhere else the coarse land (`rough`: the erosion grid) will do. */
export function seaDepth(land: (x: number, z: number) => number, level: number, ext: { cx: number; cz: number; W: number; D: number }, rough = land, cell = 6): SeaDepth {
  const S = 4, nx = Math.min(1024, Math.ceil(ext.W / cell / S) * S), nz = Math.min(1024, Math.ceil(ext.D / cell / S) * S), x0 = ext.cx - ext.W / 2, z0 = ext.cz - ext.D / 2, dx = ext.W / nx, dz = ext.D / nz, data = new Uint8Array(nx * nz);
  const X = (i: number) => x0 + (i + 0.5) * dx, Z = (j: number) => z0 + (j + 0.5) * dz, byte = (d: number) => Math.max(0, Math.min(255, Math.round((d + 2) / 16 * 255))), cx = nx / S + 1, cz = nz / S + 1, coarse = new Float32Array(cx * cz);
  for (let j = 0; j < cz; j++) for (let i = 0; i < cx; i++) coarse[j * cx + i] = level - rough(X(Math.min(nx - 1, i * S)), Z(Math.min(nz - 1, j * S)));
  for (let j = 0; j < cz - 1; j++) for (let i = 0; i < cx - 1; i++) {
    const a = coarse[j * cx + i], b = coarse[j * cx + i + 1], c = coarse[(j + 1) * cx + i], d = coarse[(j + 1) * cx + i + 1], shore = Math.min(a, b, c, d) < 1.3 && Math.max(a, b, c, d) > -1.1;
    for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) { const p = i * S + u, q = j * S + v, s = u / S, t = v / S; data[q * nx + p] = byte(shore ? level - land(X(p), Z(q)) : (a * (1 - s) + b * s) * (1 - t) + (c * (1 - s) + d * s) * t); }
  }
  const tex = new THREE.DataTexture(data, nx, nz, THREE.RedFormat, THREE.UnsignedByteType); tex.name = 'Meerestiefe'; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  return { tex, x0, z0, sx: ext.W, sz: ext.D, at: w => { const p = w.sub(vec2(x0, z0)).div(vec2(ext.W, ext.D)), in1 = step01(p); return mix(float(14), texture(tex, clamp(p, 0, 1)).r.mul(16).sub(2), in1); } };
}
/** 1 inside of the map, 0 beyond it, with a soft edge */
const step01 = (p: N): N => { const e = max(abs(p.x.sub(0.5)), abs(p.y.sub(0.5))); return oneMinus(smoothstep(0.485, 0.499, e)); };
void vec3;
