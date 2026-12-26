// ===== Is there a straight edge between two materials beside the road? (plan step 2C, 2026-12-26) =====
// The plan asks for ten random places per track without a straight edge longer than 6 m. The camera looks straight down on the rim of the
// road, sun, sky and haze are replaced by an even white light, and everything that is not ground (rails, pods, lamps) is hidden. What is
// left is the colour of the ground itself. In it the longest straight line is searched on whose two sides the colour differs visibly.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;
const TSL = TSLmod as Any;
const W = window as Any, game = (): Any => W.__podracer;
const beat = () => new Promise<void>(r => requestAnimationFrame(() => requestAnimationFrame(() => r())));

/** Materials that are ground. Whatever else stands at the road is an object, not an edge between two grounds. */
const GROUND = /^(road|ground|groundBlend|terrain|cliff|cliffBlend|rock$|kerb|gridInlays|melt)/; // (boulders are bodies: their outline is no edge between two grounds)
/** searched: this far onto the road and this far out into the land (m) · whatever stands higher than this over the rim is cut away (m): the
 *  overhang of a cliff is no edge on the ground */
const IN = 8, OUT = 6, CUT = 2.4;
/** height of the camera (m), its vertical angle (degrees), rows of this length (m) */
const HIGH = 22, ANGLE = 50, ROW = 0.5;
/** What counts as an edge (CIE Lab). Between two grounds: the areas of 1.3 m on both sides differ by `AREA`, and at least `JUMP` of it happens
 *  within a hand's breadth. A vein or a crack in ONE ground fails the first, two grounds that thin out into each other fail the second.
 *  A painted or built line has the same ground on both sides, so a jump of `LINE` is one by itself. */
const AREA = 6, JUMP = 4.5, LINE = 11, BROAD = 1.3, NEAR = 0.35;

/** Which ground is which, for the flat picture. `terrain` mixes several grounds in one material, there the colour alone has to tell. */
const names: string[] = [], flat = new Map<string, THREE.Material>();
const several = (id: number) => id > 0 && names[id - 1].startsWith('terrain');
/** The same view with every ground in one flat colour of its own. The answer puts the materials back. A mesh that thins out (`aFade`) counts
 *  where more than half of it is left. */
function flatGrounds(G: Any): () => void {
  const back: [Any, THREE.Material][] = [];
  G.scene.traverse((o: Any) => {
    const m = o.material; if (!o.isMesh || !o.visible || !m || Array.isArray(m) || !GROUND.test(m.name)) return;
    const name = `${m.name}#${m.id}`, soft = m.transparent && !!o.geometry.attributes.aFade; let id = names.indexOf(name) + 1; if (!id) id = names.push(name);
    const key = `${id}|${soft}`; let f = flat.get(key) as Any;
    if (!f) { f = new THREE.MeshBasicNodeMaterial({ side: m.side }); f.name = m.name; f.fog = false; f.colorNode = TSL.vec4(id / 256, 0, 0, 1); if (soft) f.maskNode = TSL.attribute('aFade', 'float').greaterThan(0.5); flat.set(key, f); }
    back.push([o, m]); o.material = f;
  });
  return () => { for (const [o, m] of back) o.material = m; };
}

export interface RimSpot { sample: number; side: number; kind: string; /** m */ length: number; /** of the edge from the rim of the road, m, outwards */ off: number; /** Lab */ contrast: number; bild?: string }

const lab = (r: number, g: number, b: number): [number, number, number] => {
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116), x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};

/** Longest straight edge in a picture of Lab values whose columns run along the road. `px` = metres per pixel. */
export function straightEdge(L: Float32Array, w: number, h: number, px: number, x0 = 0, x1 = w, hiddenBy: Uint8Array | null = null, /** the ground seen in every pixel (0 = none), and whether the road here is a natural one */ ids: Uint8Array | null = null, natural = false): { length: number; x: number; lean: number; from: number; contrast: number } {
  const rowPx = Math.max(4, Math.round(ROW / px)), rows = Math.floor(h / rowPx), gap = Math.max(1, Math.round(0.05 / px)), broad = Math.round(BROAD / px), near = Math.max(3, Math.round(NEAR / px)), best = { length: 0, x: 0, lean: 0, from: 0, contrast: 0 };
  const sum = new Float64Array((w + 1) * 3), D = new Float32Array(rows * w * 3), E = new Float32Array(rows * w), a = [0, 0, 0], b = [0, 0, 0];
  for (let deg = -16; deg <= 16; deg += 1) {
    const lean = Math.tan(deg * Math.PI / 180);
    // rows of the sheared picture, summed up along x: the mean colour of any strip is one subtraction then
    for (let r = 0; r < rows; r++) {
      sum.fill(0);
      for (let y = r * rowPx; y < (r + 1) * rowPx; y++) { const s = Math.round(lean * (y - h / 2)); for (let x = 0; x < w; x++) { const q = x + s, i = (y * w + (q < 0 ? 0 : q >= w ? w - 1 : q)) * 3, k = (x + 1) * 3; sum[k] += L[i]; sum[k + 1] += L[i + 1]; sum[k + 2] += L[i + 2]; } }
      for (let x = 1; x <= w; x++) for (let c = 0; c < 3; c++) sum[x * 3 + c] += sum[(x - 1) * 3 + c];
      const step = (x: number, n: number, out: number[]) => { let q = 0; for (let c = 0; c < 3; c++) { out[c] = (sum[(x + gap + n) * 3 + c] - sum[(x + gap) * 3 + c] - sum[(x - gap) * 3 + c] + sum[(x - gap - n) * 3 + c]) / (n * rowPx); q += out[c] ** 2; } return Math.sqrt(q); };
      for (let x = 0; x < w; x++) {
        const e = r * w + x; E[e] = 0; if (x < gap + broad || x >= w - gap - broad) continue;
        const jump = step(x, near, a); if (jump < JUMP) continue;
        const area = step(x, broad, b), same = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (jump * area + 1e-6);
        if (jump < LINE && (area < AREA || same < 0.6)) continue;
        // Between two places of ONE ground there is no edge between materials, only its own light and dark, its crystals and veins. On a built
        // deck a sharp line inside one material still counts: that is something painted or built.
        if (ids && (natural || jump < LINE)) { const y = (r + 0.5) * rowPx | 0, q = x + Math.round(lean * (y - h / 2)), side = Math.round(0.65 / px), u = ids[y * w + Math.max(0, q - side)], v = ids[y * w + Math.min(w - 1, q + side)]; if (u === v && !several(u)) continue; }
        // (an edge under a row of boulders is one nobody sees)
        if (hiddenBy) { let n = 0, all = 0; for (let y = r * rowPx; y < (r + 1) * rowPx; y += 2) { const q = x + Math.round(lean * (y - h / 2)); for (let d = -near; d <= near; d += 3) { all++; if (hiddenBy[y * w + Math.max(0, Math.min(w - 1, q + d))]) n++; } } if (n > all * 0.35) continue; }
        E[e] = jump; D[e * 3] = a[0]; D[e * 3 + 1] = a[1]; D[e * 3 + 2] = a[2];
      }
    }
    for (let x = Math.max(gap + broad, x0); x < Math.min(w - gap - broad, x1); x++) {
      let run = 0, from = 0, d0 = 0, d1 = 0, d2 = 0, total = 0;
      const close = () => { if (run * rowPx * px > best.length) { best.length = run * rowPx * px; best.x = x; best.lean = lean; best.from = from; best.contrast = total / run; } run = 0; d0 = d1 = d2 = total = 0; };
      for (let r = 0; r < rows; r++) {
        const e = r * w + x, v = E[e], p = D[e * 3], q = D[e * 3 + 1], t = D[e * 3 + 2], same = run && v ? (p * d0 + q * d1 + t * d2) / (v * Math.hypot(d0, d1, d2) + 1e-6) : 1;
        if (!v || same < 0.55) { if (run) close(); if (!v) continue; }
        if (!run) from = r; run++; d0 += p; d1 += q; d2 += t; total += v;
      }
      if (run) close();
    }
  }
  return { ...best, from: best.from * rowPx };
}

/** Ten places of a track (or `count`), the same ones in every run. */
W.probeRim = async (i: number, count = 10, pictures = true): Promise<RimSpot[]> => {
  await W.track(i, 'a'); const G = game(), S = G.td.main.samples as Any[], N = S.length, out: RimSpot[] = [];
  const land = (s: Any) => !(s.gap || s.lake || s.bridge || s.roof > 0 || s.underpass || s.zeroG || s.ramp), free = S.map((s, k) => ({ s, k })).filter(q => [-6, -3, 0, 3, 6].every(d => land(S[(q.k + d + N) % N]))).map(q => q.k);
  let seed = 7919 + i * 104729; const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // even light: what comes back is the colour of the ground
  const hidden: THREE.Object3D[] = [], keep = { sun: G.sun.intensity, env: G.scene.environmentIntensity, sky: G.hemi.color.clone(), land: G.hemi.groundColor.clone(), hemi: G.hemi.intensity, fov: G.camera.fov, near: G.camera.near };
  const even = () => { G.sun.intensity = 0; G.scene.environmentIntensity = 0; G.hemi.color.set(0xffffff); G.hemi.groundColor.set(0xffffff); G.hemi.intensity = Math.PI; G.scene.traverse((o: Any) => { if (o.isSpotLight || o.isPointLight) o.intensity = 0; if (o.isMesh || o.isPoints || o.isSprite || o.isLine) { const m = Array.isArray(o.material) ? o.material[0] : o.material; if (o.visible && (!GROUND.test(m?.name || o.name || '') || (o.isInstancedMesh && o.name !== 'gridInlays'))) { // (loose stones are bodies too)
         o.visible = false; hidden.push(o); } } }); };
  const c = G.camera as THREE.PerspectiveCamera;
  try {
    for (let n = 0; n < count && free.length; n++) {
      const k = free[Math.floor(rnd() * free.length)], s = S[k], side = rnd() < 0.5 ? -1 : 1, at = new THREE.Vector3(s.x + s.rx * s.hw * side, s.y - s.hw * side * s.bank, s.z + s.rz * s.hw * side);
      c.position.set(at.x, at.y + HIGH, at.z); c.up.set(0, 1, 0); c.lookAt(at.x + s.tx * 0.3, at.y, at.z + s.tz * 0.3); c.fov = ANGLE; c.near = HIGH - CUT; c.updateProjectionMatrix(); c.updateMatrixWorld();
      G.world.update(G.clock, c.position); even();
      for (let f = 0; f < 3; f++) { await beat(); even(); G.render(0.016); const q = G.renderer.backend?.device?.queue; if (q) await q.onSubmittedWorkDone(); }
      const t = G.post.scenePass.renderTarget, w = t.width as number, h = t.height as number, raw = await G.renderer.readRenderTargetPixelsAsync(t, 0, 0, w, h, 0) as Uint16Array | Float32Array, f = raw instanceof Uint16Array ? THREE.DataUtils.fromHalfFloat : (v: number) => v;
      // the same picture with every boulder in its place, and whole again: where the two differ, a stone covers the ground
      const stones = hidden.filter((o: Any) => o.isInstancedMesh && /stone|rock|boulder|kit/i.test(`${(Array.isArray(o.material) ? o.material[0] : o.material)?.name} ${o.name}`)); for (const o of stones) o.visible = true;
      c.near = 0.8; c.updateProjectionMatrix(); for (let f2 = 0; f2 < 2; f2++) { await beat(); G.render(0.016); const u = G.renderer.backend?.device?.queue; if (u) await u.onSubmittedWorkDone(); }
      const with_ = await G.renderer.readRenderTargetPixelsAsync(t, 0, 0, w, h, 0) as Uint16Array | Float32Array, covered = new Uint8Array(w * h); for (const o of stones) o.visible = false;
      const L = new Float32Array(w * h * 3), px = 2 * HIGH * Math.tan(ANGLE * Math.PI / 360) / h, line = raw.length / 4 / h; // (WebGPU pads the rows)
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = (y * line + x) * 4, [p, q, r] = lab(Math.min(1, f(raw[a])), Math.min(1, f(raw[a + 1])), Math.min(1, f(raw[a + 2]))); const b = (y * w + x) * 3; L[b] = p; L[b + 1] = q; L[b + 2] = r;
        if (stones.length && Math.abs(f(with_[a]) - f(raw[a])) + Math.abs(f(with_[a + 1]) - f(raw[a + 1])) + Math.abs(f(with_[a + 2]) - f(raw[a + 2])) > 0.03 * (0.2 + f(raw[a]) + f(raw[a + 1]) + f(raw[a + 2]))) covered[y * w + x] = 1; }
      const whole = flatGrounds(G); let which: Uint16Array | Float32Array; c.near = HIGH - CUT; c.updateProjectionMatrix();
      try { for (let f3 = 0; f3 < 3; f3++) { await beat(); even(); G.render(0.016); const u = G.renderer.backend?.device?.queue; if (u) await u.onSubmittedWorkDone(); } which = await G.renderer.readRenderTargetPixelsAsync(t, 0, 0, w, h, 0) as Uint16Array | Float32Array; } finally { whole(); }
      const ids = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) ids[y * w + x] = Math.round(f(which[(y * line + x) * 4]) * 256);
      if (new Set(ids).size < 2) throw new Error('das Bild der Böden zeigt nur einen Boden, die Prüfung wäre blind');
      const mid = w / 2, out1 = (side > 0 ? s.hR : s.hL) > 0 && !(side > 0 ? s.rockR : s.rockL) ? 2.6 : OUT, /* (behind the cut foot of a cliff lies land nobody sees) */ a0 = side > 0 ? IN : out1, a1 = side > 0 ? out1 : IN, e = straightEdge(L, w, h, px, Math.round(mid - a0 / px), Math.round(mid + a1 / px), s.rockL || s.rockR ? covered : null, ids, !!s.surf), spot: RimSpot = { sample: k, side, kind: `${s.surf ? 'Natur' : 'gebaut'}${(side > 0 ? s.hR : s.hL) > 0 ? ' Wand' : (side > 0 ? s.rockR : s.rockL) ? ' Felsreihe' : ''}`, length: +e.length.toFixed(1), off: +((e.x - w / 2) * px * side).toFixed(1), contrast: +e.contrast.toFixed(1) };
      if (pictures) {
        const o = document.createElement('canvas'); o.width = w; o.height = h; const g = o.getContext('2d')!, im = g.createImageData(w, h);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = (y * line + x) * 4, b = (y * w + x) * 4; for (let q = 0; q < 3; q++) im.data[b + q] = 255 * Math.pow(Math.min(1, Math.max(0, f(raw[a + q]))), 1 / 2.2); im.data[b + 3] = 255; if (covered[y * w + x] && (s.rockL || s.rockR)) for (let q = 0; q < 3; q++) im.data[b + q] = im.data[b + q] * 0.35 + 90; }
        g.putImageData(im, 0, 0); const X = (y: number) => e.x + e.lean * (y - h / 2), y0 = e.from, y1 = Math.min(h, e.from + e.length / px);
        g.strokeStyle = e.length > 6 ? '#ff2020' : '#20ff60'; g.lineWidth = 3; g.beginPath(); g.moveTo(X(y0) + 7, y0); g.lineTo(X(y1) + 7, y1); g.stroke();
        g.fillStyle = '#000'; g.fillRect(0, 0, 420, 34); g.fillStyle = '#fff'; g.font = '24px sans-serif'; g.fillText(`${k}${side > 0 ? 'R' : 'L'} ${spot.kind}: ${spot.length} m`, 8, 25);
        const small = document.createElement('canvas'); small.width = 640; small.height = Math.round(640 * h / w); small.getContext('2d')!.drawImage(o, 0, 0, 640, small.height); spot.bild = small.toDataURL('image/jpeg', 0.88);
      }
      out.push(spot);
    }
  } finally { for (const o of hidden) o.visible = true; G.sun.intensity = keep.sun; G.scene.environmentIntensity = keep.env; G.hemi.color.copy(keep.sky); G.hemi.groundColor.copy(keep.land); G.hemi.intensity = keep.hemi; c.fov = keep.fov; c.near = keep.near; c.updateProjectionMatrix(); }
  return out;
};
