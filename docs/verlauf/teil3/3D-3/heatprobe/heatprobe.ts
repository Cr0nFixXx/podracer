// @ts-nocheck
// 3D-3-2b: the heat shader (src/game/render/heat.ts) on a REAL graphics card, against the CPU twin (src/game/podHaze.ts `hazeSum`). Evidence script, not game code.
// Build + run (GPU machine, WebGPU): `bash heatprobe_run.sh docs/verlauf/teil3/3D-3/heatprobe/heatprobe.ts '?only=1,2,3,4'`; query: only=<slots 1..5>, w=<width, default 160>, t=<time of the pattern, default 1.234>.
// Result of the 46th continuation (see docs/verlauf/teil3/3D-3.md, section 3D-3-2b): the shader agrees with the CPU reference to float32 precision; the first 'no shift in ~32 % of the pixels' was this probe clamping negatives (see K below).
// Until now the shader was only WRITTEN (paper device, tools/ci/shaderlimits.ts), never compiled. This page compiles it on WebGPU and compares it pixel by pixel:
//  scene: a wall at z = -30 that fills only the LOWER LEFT quarter of the picture (depth there, sky elsewhere), camera at the origin looking down -z, 160 x 90 pixels.
//  slots: S1 in front of the wall (must bend what is behind it), S2 BEHIND the wall (the depth gate must keep the wall still), S3 in the sky (bends), S4 along the view axis (the f32 limit: den ~ 0).
// The GPU answer per pixel is the shift of the sampling point (uvD - clamp(uv)); the CPU answer is `hazeSum` for the view ray of the same pixel with the analytic wall distance.
// Output: window.__result (JSON); `pattern` = GPU direction against a float64 re-computation of the pattern (2b). Controls: strength 0 and an empty frame must give EXACTLY 0 shift everywhere; no NaN or Infinity anywhere.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { openRenderer } from '../../../../../src/game/render/gpu';
import { HEAT, heatRefract } from '../../../../../src/game/render/heat';
import { HAZE, hazeAt, hazeSum } from '../../../../../src/game/podHaze';

const { vec4, vec2, screenUV, uniform, clamp } = TSLmod;
// resolution: 160 x 90 by default; `?w=640` makes the shift span several texels (the shift is 0.0018 of the width: 0.3 px at 160, 1.2 px at 640), which the edge guard needs to be exercised at all
const W = +(new URLSearchParams(location.search).get('w') || 160), H = Math.round(W * 9 / 16);
// NodeMaterial writes max(colour, 0): a SIGNED value would lose every negative part (the first version of this probe read uvD - base directly and saw 'no shift' in ~32 % of the
// pixels, where both components were negative). So the shift is encoded as shift * K + 0.5 and decoded on the CPU.
const K = 200;
const log = [];
window.__result = null;

async function main() {
  const renderer = await openRenderer({ antialias: false });
  await renderer.init();
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  document.body.appendChild(renderer.domElement);

  // ---- a scene with depth: the wall fills x <= 0 and y <= 0 at z = -30, that is the lower left quarter; the rest is sky (depth 1)
  const cam = new THREE.PerspectiveCamera(60, W / H, 0.1, 400);
  cam.position.set(0, 0, 0); cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
  const scene = new THREE.Scene();
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: 0x808080 }));
  wall.position.set(-100, -100, -30); scene.add(wall);
  const depthTex = new THREE.DepthTexture(W, H);
  const rtScene = new THREE.RenderTarget(W, H, { depthBuffer: true, depthTexture: depthTex });
  renderer.setRenderTarget(rtScene); renderer.setClearColor(0x000000, 1); renderer.render(scene, cam);

  // ---- the probe pass: colour = (shift x, shift y, screenUV y, 0) in a float target (alpha is forced to 1 by an opaque material, so it cannot carry a value; u is the column)
  const rtOut = new THREE.RenderTarget(W, H, { type: THREE.FloatType, format: THREE.RGBAFormat, depthBuffer: false });
  const T0 = +(new URLSearchParams(location.search).get('t') || 1.234); // the `time` of the pattern (a travelling wave: the direction at a given place depends on it)
  const time = uniform(T0), asp = uniform(W / H);
  const base = clamp(screenUV, vec2(0.001), vec2(0.999));
  const uvD = heatRefract(screenUV, screenUV, depthTex, time, asp);
  const mat = new THREE.NodeMaterial();
  mat.colorNode = vec4(uvD.x.sub(base.x).mul(K).add(0.5), uvD.y.sub(base.y).mul(K).add(0.5), screenUV.y, 0);
  const quad = new THREE.QuadMesh(mat);
  const pass = async () => {
    renderer.setRenderTarget(rtOut); quad.render(renderer); renderer.setRenderTarget(null);
    return await renderer.readRenderTargetPixelsAsync(rtOut, 0, 0, W, H);
  };

  // ---- the slots (world space, unit axes are normalised by put)
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const stamp = 7;
  const put = (dist, o, a, len, r, w) => { const ok = HEAT.put(stamp, dist, o, a, len, r, w); if (!ok) log.push('put refused'); };
  const only = (new URLSearchParams(location.search).get('only') || '1,2,3,4').split(',');
  const on = (k) => only.includes(String(k));
  if (on(1)) put(10, V(-4, -2, -6), V(0, 0, -1), 12, 0.9, 0.8);      // S1 in front of the wall
  if (on(2)) put(38, V(-4, -2, -36), V(0, 0, -1), 10, 1.0, 0.8);     // S2 behind the wall
  if (on(3)) put(11, V(5, 3, -10), V(0.2, 0, -1), 14, 1.2, 1.0);     // S3 in the sky
  if (on(4)) put(3, V(0, 0, -2), V(0, 0, -1), 20, 1.0, 0.6);         // S4 along the view axis
  if (on(5)) put(40, V(-6, -2, -36), V(1, 0, 0), 12, 1.0, 0.9);      // S5 BEHIND the wall, along x: crosses the vertical wall edge (x = 0), visible right of it, its shift can land on the wall
  HEAT.update(cam, stamp, 1);
  const slots = HEAT.set.slots, n = HEAT.count(stamp);

  // ---- 1. the real case
  const data = await pass();
  const res = { W, H, n, slotsTaken: n, t: T0, log };
  const N = W * H;
  let nan = 0, gpuShift = 0, cpuShift = 0, fp = 0, fn = 0, both = 0, maxShift = 0, axisBad = 0, axisPix = 0;
  const bad = [];
  // buckets of the CPU weight: how many pixels, how many of them the GPU shifts, and the mean of |shift| / weight over the shifted ones (constant over the buckets if the GPU weight equals the CPU weight)
  const EDGES = [1e-5, 1e-3, 1e-2, 5e-2, 0.2, 0.5, 1.0, 1.19], bk = EDGES.slice(0, -1).map(() => ({ n: 0, shifted: 0, sum: 0, sum2: 0 }));
  const fine = []; // every pixel of a window: # both, c CPU weight > 0.05 but no GPU shift, g GPU only, . neither (window rows 0-39, columns 95-154)
  const cell = []; // coarse map, every 10th pixel: # both, g GPU only, c CPU only (weight > 2e-3), . neither
  const pu = new THREE.Vector3(), dv = new THREE.Vector3(), dw = new THREE.Vector3();
  const uy0 = data[2], uyLast = data[(N - 1) * 4 + 2];
  res.orientation = { screenUV_y_of_readback_row0: uy0, screenUV_y_of_last_row: uyLast };
  for (let i = 0; i < N; i++) {
    const sx = (data[i * 4] - 0.5) / K, sy = (data[i * 4 + 1] - 0.5) / K, u = ((i % W) + 0.5) / W, v = data[i * 4 + 2];
    if (!Number.isFinite(sx) || !Number.isFinite(sy)) { nan++; continue; }
    // the view ray of the pixel, as the shader builds it (uv origin top left)
    pu.set(u * 2 - 1, 1 - v * 2, 1).applyMatrix4(cam.projectionMatrixInverse); dv.copy(pu).normalize();
    dw.copy(dv).transformDirection(cam.matrixWorld);
    const tWall = dw.z < 0 ? 30 / -dw.z : Infinity, px = dw.x * tWall, py = dw.y * tWall;
    const sceneT = (tWall < Infinity && px <= 0 && py <= 0) ? tWall : Infinity;
    const wgt = hazeSum(slots, n, 0, 0, 0, dw.x, dw.y, dw.z, sceneT, 1);
    const g = Math.hypot(sx, sy) > 2e-7, c = wgt > 1e-5;
    for (let b = 0; b < bk.length; b++) if (wgt >= EDGES[b] && wgt < EDGES[b + 1]) { bk[b].n++; if (g) { const q = Math.hypot(sx, sy) / wgt; bk[b].shifted++; bk[b].sum += q; bk[b].sum2 += q * q; } }
    { const row = Math.floor(i / W), col = i % W; if (row < 40 && col >= 95 && col < 155) fine[row] = (fine[row] || '') + (g && c ? '#' : g ? 'g' : wgt > 0.05 ? 'c' : '.'); }
    if (g) gpuShift++; if (c) cpuShift++; if (g && c) both++;
    maxShift = Math.max(maxShift, Math.hypot(sx, sy));
    const central = Math.hypot(u - 0.5, v - 0.5) < 0.08;
    if ((i % W) % 10 === 5 && Math.floor(i / W) % 10 === 5) { const r = Math.floor(i / W) / 10 | 0; cell[r] = (cell[r] || '') + (g && c ? '#' : g ? 'g' : wgt > 2e-3 ? 'c' : '.'); }
    if (central) { axisPix++; if (g !== c) axisBad++; }
    if (g && wgt < 1e-5) { fp++; if (bad.length < 6) bad.push({ i, u: +u.toFixed(3), v: +v.toFixed(3), kind: 'GPU shifts, CPU weight 0', wgt, shift: Math.hypot(sx, sy) }); }
    if (!g && wgt > 2e-3) { fn++; if (bad.length < 6) bad.push({ i, u: +u.toFixed(3), v: +v.toFixed(3), kind: 'CPU weight, GPU no shift', wgt, sceneT: sceneT === Infinity ? 'inf' : +sceneT.toFixed(2) }); }
  }
  res.buckets = bk.map((b, k) => ({ from: EDGES[k], to: EDGES[k + 1], n: b.n, shiftedFraction: b.n ? +(b.shifted / b.n).toFixed(3) : null, meanRatio: b.shifted ? +(b.sum / b.shifted).toPrecision(4) : null, cv: b.shifted > 1 ? +(Math.sqrt(Math.max(0, b.sum2 / b.shifted - (b.sum / b.shifted) ** 2)) / (b.sum / b.shifted)).toFixed(2) : null }));
  Object.assign(res, { fine, map: cell, only: only.join(','), nonFinite: nan, gpuShifted: gpuShift, cpuWeighted: cpuShift, both, gpuOnly: fp, cpuOnlyStrong: fn, maxShift, centralPixels: axisPix, centralDisagree: axisBad, first: bad });


  // ---- 2b. the PATTERN (direction of the shift): GPU against a float64 re-computation of the formulas of heat.ts (block "the pattern in plume coordinates").
  // The CPU twin `hazeSum` has only the weight, so the direction is computed here: per slot the same nearest point, phi, curl, rise, wob, roll; the mean weighted by the slot weights `hazeAt`.
  {
    const SHIFT = 0.0018, aspect = W / H, T = T0; // SHIFT: the constant of heat.ts (not exported); T: the `time` uniform of this page
    const patJS = (s, dx, dy, dz) => {
      const wx = -s.ox, wy = -s.oy, wz = -s.oz; // camera at the origin
      const b = dx * s.ax + dy * s.ay + dz * s.az, dd = dx * wx + dy * wy + dz * wz, e = s.ax * wx + s.ay * wy + s.az * wz;
      const den = 1 - b * b, z0 = den > 1e-9 ? (e - b * dd) / Math.max(den, 1e-9) : e;
      const z1 = Math.min(Math.max(z0, 0), s.len), t = Math.max(b * z1 - dd, 0), z = Math.min(Math.max(e + b * t, 0), s.len);
      const rx = dx * t - (s.ox + s.ax * z), ry = dy * t - (s.oy + s.ay * z), rz = dz * t - (s.oz + s.az * z);
      const lowY = Math.abs(s.ay) < 0.99, upx = lowY ? 0 : 1, upy = lowY ? 1 : 0;
      let p1x = -s.az * upy, p1y = s.az * upx, p1z = s.ax * upy - s.ay * upx; // cross(a, up), up.z = 0
      const l1 = Math.hypot(p1x, p1y, p1z); p1x /= l1; p1y /= l1; p1z /= l1;
      const p2x = s.ay * p1z - s.az * p1y, p2y = s.az * p1x - s.ax * p1z, p2z = s.ax * p1y - s.ay * p1x;
      const phi = Math.atan2(rx * p2x + ry * p2y + rz * p2z, rx * p1x + ry * p1y + rz * p1z + 0.00001);
      const curl = Math.sin(z * 3.1 + phi * 2 - T * 13), rise = z * 17 - T * 19 + curl * 2.6;
      const wobx = Math.sin(rise) + Math.sin(rise * 0.41 + phi * 3) * 0.56, woby = Math.sin(z * 7.3 + phi * 2 - T * 12 + curl) * 0.83;
      const roll = Math.sin(z * 5.1 - phi * 2 + T * 10 + curl * 1.62);
      return [wobx + roll * 0.51, woby + roll * 0.32 * 0.51, t];
    };
    const errs = [], out = [];
    let nEdge = 0, nCmp = 0, nCancel = 0, nDispWall = 0, nSkyToWall = 0; const errG = [];
    for (let i = 0; i < N; i++) {
      const row = Math.floor(i / W), col = i % W, u = (col + 0.5) / W, vv = (row + 0.5) / H;
      pu.set(u * 2 - 1, 1 - vv * 2, 1).applyMatrix4(cam.projectionMatrixInverse); dv.copy(pu).normalize(); dw.copy(dv).transformDirection(cam.matrixWorld);
      const tWall = dw.z < 0 ? 30 / -dw.z : Infinity, px = dw.x * tWall, py = dw.y * tWall;
      const sceneT = (tWall < Infinity && px <= 0 && py <= 0) ? tWall : Infinity;
      let sum = 0, ax = 0, ay = 0, bestV = 0, bestT = 0, bestG = 0;
      for (let k = 0; k < n; k++) { const wk = hazeAt(slots[k], 0, 0, 0, dw.x, dw.y, dw.z, sceneT); if (wk > 0) { const d = patJS(slots[k], dw.x, dw.y, dw.z); sum += wk; ax += d[0] * wk; ay += d[1] * wk; if (wk > bestV) { bestV = wk; bestT = d[2]; bestG = slots[k].radius * HAZE.gate; } } }
      if (sum < 0.05) continue;
      const amt = Math.min(sum, HAZE.maxSum), dJx = ax / sum, dJy = ay / sum;
      const sx = (data[i * 4] - 0.5) / K, sy = (data[i * 4 + 1] - 0.5) / K;
      // the edge guard of the shader: the depth at the DISPLACED texel; a surface there that is nearer than the haze cancels the shift (soft over the gate width)
      const zFume = bestT * -dv.z; // dv = the view ray of this pixel (camera at identity)
      const uD = Math.min(Math.max(u + dJx / aspect * amt * SHIFT, 0.001), 0.999), vD = Math.min(Math.max(vv + dJy * amt * SHIFT, 0.001), 0.999);
      const cD = Math.min(W - 1, Math.floor(uD * W)), rD = Math.min(H - 1, Math.floor(vD * H));
      pu.set(((cD + 0.5) / W) * 2 - 1, 1 - ((rD + 0.5) / H) * 2, 1).applyMatrix4(cam.projectionMatrixInverse); dv.copy(pu).normalize(); dw.copy(dv).transformDirection(cam.matrixWorld);
      const tW = dw.z < 0 ? 30 / -dw.z : Infinity, zD = (tW < Infinity && dw.x * tW <= 0 && dw.y * tW <= 0) ? 30 : 1e6;
      const ss = (a, b, x) => { const tt = Math.min(1, Math.max(0, (x - a) / (b - a))); return tt * tt * (3 - 2 * tt); };
      const keep = ss(zFume - bestG, zFume + bestG, zD);
      const gx = sx * aspect / (amt * SHIFT), gy = sy / (amt * SHIFT); // the direction the GPU used (already multiplied by keep)
      const err = Math.hypot(gx - keep * dJx, gy - keep * dJy);
      const border = col < 2 || col > W - 3 || row < 2 || row > H - 3;
      if (border) continue; // the shifted point is clamped to [0.001, 0.999] there
      const guarded = keep < 0.99;
      if (zD === 30) { nDispWall++; if (tWall === Infinity || !(sceneT < Infinity)) nSkyToWall++;  }
      if (guarded) { nEdge++; errG.push(err); if (keep < 0.01) nCancel++; }
      nCmp++; errs.push(err);
      if (err > 0.02 && out.length < 6) out.push({ col, row, keep: +keep.toFixed(3), sum: +sum.toFixed(3), gpu: [+gx.toFixed(4), +gy.toFixed(4)], js: [+dJx.toFixed(4), +dJy.toFixed(4)], err: +err.toExponential(2) });
    }
    errs.sort((a, b) => a - b);
    const q = (f) => errs.length ? errs[Math.min(errs.length - 1, Math.floor(f * errs.length))] : null;
    errG.sort((a, b) => a - b);
    res.pattern = { displacedOntoWall: nDispWall, skyPixelDisplacedOntoWall: nSkyToWall, compared: nCmp, guardedPixels: nEdge, guardCancelled: nCancel, errGuardedMax: errG.length ? errG[errG.length - 1] : null, errMean: errs.length ? errs.reduce((a, b) => a + b, 0) / errs.length : null, errP50: q(0.5), errP99: q(0.99), errMax: errs.length ? errs[errs.length - 1] : null,
      over002: errs.filter((e) => e > 0.02).length, over01: errs.filter((e) => e > 0.1).length, outliers: out };
  }

  // ---- 2. a wall test in numbers: pixels of the lower left quarter that the wall hides from S2 (behind it) must be unshifted there
  // (covered by the comparison above: S2 has weight only where the CPU gate lets it, and the comparison counts every disagreement)

  // ---- 3. controls: strength 0 and an empty frame give EXACTLY 0 shift
  HEAT.update(cam, stamp, 0);
  const d0 = await pass(); let z0 = 0;
  for (let i = 0; i < N; i++) if (d0[i * 4] !== 0.5 || d0[i * 4 + 1] !== 0.5) z0++;
  HEAT.update(cam, stamp + 1, 1); // nobody reported in this frame
  const d1 = await pass(); let z1 = 0;
  for (let i = 0; i < N; i++) if (d1[i * 4] !== 0.5 || d1[i * 4 + 1] !== 0.5) z1++;
  res.control = { strength0_nonzero: z0, emptyFrame_nonzero: z1 };
  res.ok = true;
  window.__result = res;
}
main().catch((e) => { window.__result = { ok: false, error: String(e && e.stack || e).slice(0, 1500), log }; });
