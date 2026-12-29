// ===== The powder snow as a real layer of drifts, 1 to 3 m deep, with the trenches the pods cut through it =====
// 2026-11-23 (user: "viel höherer Schnee, richtig 3D"; the step before, 2026-11-22: 0.58 m with pressed trails).
// One grid per powder run. RGBA stores cut, fresh depth and displaced bank height.
// 2LZA (Issue #37, "zu grob"): the cells are 1 m wide and used to be drawn as they are – the wall of a trench was a row of triangles. Now
// the heights run through a B-spline, the mesh has up to nine points per cell, and noise crumbles the shoulder of a cut. The vertex stage
// works out height and slope together, so light and shape always agree. What is finer than the mesh comes from `freshSnow`.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { DS } from './trackBuilder';
import { CUT_FACE, FRESH_CREST, freshSnow } from './render/freshSnow';
import { PILE_LIMIT, SNOW_CELL, SNOW_FLOOR, SNOW_MAX, SNOW_SUB, type SnowField } from './snowField';
import { macroTexture } from './textures';
import { DRIFT_SNOW, driftVeil } from './terrainMaterial';

// TSL typings are stricter than the runtime → loosely typed on purpose (see CLAUDE.md)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { attribute, clamp, float, floor, length, max, min, mix, normalize, oneMinus, positionLocal, positionView, smoothstep, texture, transformNormalToView, uv, varying, vec2, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/** Points of the mesh per cell of 1 m, each way: 0.33 m apart in Ultra. */
export const snowSteps = (geoQ: number) => (geoQ >= 3 ? 3 : geoQ >= 2 ? 2 : 1);

export interface SnowDeck { /** uploads the snow field where pods have cut since the last call */ update: () => void }

/** `drift` (graphics setting `surfaceSim` > 0): the wind drives veils of loose snow over the drifts (terrainMaterial.ts → `driftVeil`). */
export function buildSnowDeck(snow: SnowField, geoQ: number, group: THREE.Group, disp: { dispose: () => void }[], drift = false): SnowDeck {
  const texs: { tex: THREE.DataTexture; img: Uint8Array; run: { data: Uint8Array; bank: Float32Array; dirty: boolean } }[] = [];
  const sub = snowSteps(geoQ), q = 1 / sub; // points per cell · cells per point
  for (const run of snow.runs) {
    const { nx, nz, W, samples: S, a, n } = run, cz = DS / SNOW_SUB;
    // One RGBA upload: cut, undisturbed depth and transported bank height.
    const img = new Uint8Array(nx * nz * 4);
    for (let k = 0; k < nx*nz; k++) { img[k*4] = run.data[k]; img[k*4+1] = run.depth[k]; img[k*4+2] = Math.round(run.bank[k]*255/PILE_LIMIT); }
    const tex = new THREE.DataTexture(img, nx, nz, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.generateMipmaps = false; tex.needsUpdate = true;
    texs.push({ tex, img, run }); disp.push(tex);

    // ---- material ----
    const mat = new THREE.MeshStandardNodeMaterial({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const frame: N = attribute('aFrame', 'vec4'); // aFrame = right.xz, tangent.xz of the road at the vertex
    const wp: N = positionLocal.xz /* (the mesh is built in world coordinates) */, m = macroTexture(), cells: N = uv().mul(vec2(nx, nz));
    /** cut, drift, bank at a place given in cells: a B-spline over sixteen cells, read with four bilinear taps */
    const soft = (at: N): N => {
      const p: N = at.sub(0.5), i: N = floor(p), f: N = p.sub(i), f2: N = f.mul(f), f3: N = f2.mul(f), r: N = oneMinus(f), w0: N = r.mul(r).mul(r).div(6), w1: N = f3.mul(3).sub(f2.mul(6)).add(4).div(6), w3: N = f3.div(6);
      const g0: N = w0.add(w1), g1: N = oneMinus(g0), h0: N = i.sub(0.5).add(w1.div(g0)), h1: N = i.add(1.5).add(w3.div(g1)), T = (x: N, y: N): N => texture(tex, vec2(x.div(nx), y.div(nz))).level(0);
      return mix(mix(T(h1.x, h1.y), T(h0.x, h1.y), g0.x), mix(T(h1.x, h0.y), T(h0.x, h0.y), g0.x), g0.y);
    };
    /** The snow `dx` metres across and `dz` along from the vertex: x = height, y = cut, z = drift, w = bank */
    const snowAt = (dx: number, dz: number): N => {
      const P: N = wp.add(frame.xy.mul(dx)).add(frame.zw.mul(dz)), big = texture(m, P.mul(1 / 3.7)).level(0), small = texture(m, P.mul(1 / 0.91).add(0.43)).level(0);
      const t: N = soft(cells.add(vec2(dx / SNOW_CELL, dz / cz)).add(big.rg.sub(0.5).mul(0.72)).add(small.rg.sub(0.5).mul(0.3))), d: N = t.g.mul(SNOW_MAX);
      const cut: N = smoothstep(0.2, 0.82, t.r), wall: N = cut.mul(oneMinus(cut)).mul(4), body: N = min(d, float(1));
      // (the shoulder of a cut breaks off in clods, the floor keeps what has fallen back; untouched snow swells softly)
      const clods: N = small.r.sub(0.5).mul(wall.mul(0.2).add(cut.mul(0.12))).add(big.g.sub(0.5).mul(oneMinus(cut)).mul(0.16)).mul(body);
      return vec4(d.sub(d.sub(min(d, float(SNOW_FLOOR))).mul(cut)).add(t.b.mul(PILE_LIMIT)).add(clods), cut, d, t.b);
    };
    const e = Math.max(0.3, 0.85 * q), c0: N = snowAt(0, 0).toVar(), hx1: N = snowAt(e, 0).x.toVar(), hx0: N = snowAt(-e, 0).x.toVar(), hz1: N = snowAt(0, e).x.toVar(), hz0: N = snowAt(0, -e).x.toVar();
    mat.positionNode = positionLocal.add(vec3(0, c0.x, 0));
    // slope across and along, hollow (+) or crest (−), height · cut, drift, bank
    const shape: N = varying(vec4(hx1.sub(hx0).mul(0.5 / e), hz1.sub(hz0).mul(0.5 / e), clamp(hx1.add(hx0).add(hz1).add(hz0).sub(c0.x.mul(4)).mul(0.55 / e), -1, 1), c0.x)), what: N = varying(c0.yzw);
    const gx: N = shape.x, gz: N = shape.y, cav: N = shape.z, h0: N = shape.w, cut: N = what.x, d: N = what.y, dist: N = length(positionView);
    const steep: N = smoothstep(0.4, 1.35, length(vec2(gx, gz))), packed: N = smoothstep(0.45, 0.95, cut).mul(oneMinus(steep)), loose: N = oneMinus(cut).mul(min(d, float(1)));
    // (seen from above the grain would be drawn out on a wall: its height goes into the place where the grain is read)
    const s = freshSnow(wp.add(vec2(h0.mul(0.83), h0.mul(-0.61))), packed.mul(0.8), loose);
    // spindrift (2026-12-05): the wind drives veils of loose snow over the drifts – none in a trench (it is sheltered and packed)
    const veil: N = drift ? driftVeil(wp, dist).mul(loose) : null, tilt: N = veil ? s.tilt.mul(oneMinus(veil.mul(0.6))) : s.tilt;
    mat.normalNode = transformNormalToView(normalize(vec3(frame.x.mul(gx).add(frame.z.mul(gz)).negate().add(tilt.x), 1, frame.y.mul(gx).add(frame.w.mul(gz)).negate().add(tilt.y))));
    // The crest of a drift is brightest, a cut face lets blue light through. No shadow map reaches into a trench: the depth below the
    // surface of the drift darkens floor and foot of the walls.
    const sunk: N = clamp(d.sub(h0).mul(1 / SNOW_MAX), 0, 1), crest: N = clamp(d.sub(1.1).mul(0.45), 0, 1).mul(oneMinus(cut));
    const seams: N = texture(m, vec2(h0.mul(0.62), wp.x.add(wp.y).mul(1 / 37))).r.sub(0.5).mul(0.16).mul(steep); // (one snowfall over the other, seen in a cut)
    let colN: N = mix(mix(s.col, s.col.mul(vec3(...FRESH_CREST).div(vec3(0.825, 0.852, 0.882))), crest.mul(0.8)), s.col.mul(vec3(...CUT_FACE).div(vec3(0.825, 0.852, 0.882))), steep.mul(max(cut, 0.25)).mul(0.9));
    colN = colN.mul(oneMinus(sunk.mul(0.46))).mul(oneMinus(max(cav, 0).mul(0.13))).mul(max(cav.negate(), 0).mul(0.05).add(1)).mul(seams.add(1));
    if (veil) colN = mix(colN, vec3(0.93, 0.945, 0.965), veil.mul(DRIFT_SNOW));
    mat.colorNode = colN.mul(what.z.mul(0.06).add(1)); mat.roughnessNode = clamp(s.rough, 0.45, 1); mat.metalness = 0; mat.envMapIntensity = 0.6; mat.name = 'snow';
    disp.push(mat);

    // ---- mesh: rows across the track every `q` cells along it, in chunks of 48 cells (frustum culling) ----
    // (Where the snow thins out – both ends of the run, beyond the road edges – is part of the drift data, not of the mesh.)
    const cols = nx * sub + 1, rows = nz * sub + 1, CH = 48 * sub;
    for (let r0 = 0; r0 < rows - 1; r0 += CH) {
      const r1 = Math.min(rows - 1, r0 + CH), nr = r1 - r0 + 1;
      const pos = new Float32Array(nr * cols * 3), nor = new Float32Array(nr * cols * 3), uvs = new Float32Array(nr * cols * 2), fr = new Float32Array(nr * cols * 4);
      for (let r = r0; r <= r1; r++) {
        const v = r * q, kf = Math.min(n - 1, (v - SNOW_SUB / 2) / SNOW_SUB), k0 = Math.max(0, Math.min(n - 2, Math.floor(kf))), t = Math.max(0, Math.min(1, kf - k0));
        const A = S[a + k0], B = S[a + k0 + 1], L = (x: number, y: number) => x + (y - x) * t;
        const sx = L(A.x, B.x), sz = L(A.z, B.z), sy = L(A.y + A.ramp, B.y + B.ramp), hw = L(A.hw, B.hw), bank = L(A.bank, B.bank);
        let rx = L(A.rx, B.rx), rz = L(A.rz, B.rz), tx = L(A.tx, B.tx), tz = L(A.tz, B.tz);
        const rl = Math.hypot(rx, rz) || 1, tl = Math.hypot(tx, tz) || 1; rx /= rl; rz /= rl; tx /= tl; tz /= tl;
        for (let c = 0; c < cols; c++) {
          const lat = -W + c * q * SNOW_CELL, over = Math.max(0, Math.abs(lat) - hw), o = ((r - r0) * cols + c);
          const y = sy - Math.max(-hw, Math.min(hw, lat)) * bank + 0.05 - over * 0.55; // beyond the road edge the layer dips into the ground
          pos[o * 3] = sx + rx * lat; pos[o * 3 + 1] = y; pos[o * 3 + 2] = sz + rz * lat; nor[o * 3 + 1] = 1;
          uvs[o * 2] = (c * q) / nx; uvs[o * 2 + 1] = v / nz;
          fr[o * 4] = rx; fr[o * 4 + 1] = rz; fr[o * 4 + 2] = tx; fr[o * 4 + 3] = tz;
        }
      }
      const ind = new Uint32Array((nr - 1) * (cols - 1) * 6); let k = 0;
      for (let r = 0; r < nr - 1; r++) for (let c = 0; c < cols - 1; c++) { const i0 = r * cols + c, i1 = i0 + 1, i2 = i0 + cols, i3 = i2 + 1; ind[k++] = i0; ind[k++] = i1; ind[k++] = i2; ind[k++] = i1; ind[k++] = i3; ind[k++] = i2; } // (tangent × right points down: this order faces up)
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      g.setAttribute('aFrame', new THREE.BufferAttribute(fr, 4)); g.setIndex(new THREE.BufferAttribute(ind, 1));
      g.computeBoundingSphere(); if (g.boundingSphere) g.boundingSphere.radius += SNOW_MAX + 1; // (the shader lifts the layer)
      const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; mesh.name = 'snowDeck'; group.add(mesh); disp.push(g);
    }
  }
  return { update: () => {
    for (const { tex, img, run } of texs) if (run.dirty) {
      for (let k = 0; k < run.data.length; k++) {
        img[k*4] = run.data[k]; img[k*4+2] = Math.round(run.bank[k]*255/PILE_LIMIT);
      }
      tex.needsUpdate = true; run.dirty = false;
    }
  } };
}
