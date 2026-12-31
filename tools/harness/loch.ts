// ===== How much of the picture shows the BACK of something solid? (2026-12-31, issue #48) =====
// Rock is drawn from its front only. Where a wall gapes, the eye looks past the front into the shell: its back is left out, the land behind shows, and the
// rock looks half transparent. tools/ci/shards.ts counts drawn-out mesh, this counts what a DRIVER sees: along every way of the course everything solid is drawn
// twice, only as far away as it is: once as the game does, once with its backs. A pixel where a back stands more than GAP metres in front of what the game shows is
// open. (The first version asked the shader for `frontFacing`: whole walls came out wrong, although every triangle of them faced the road.)
//
//   node tools/harness/live.mjs shot frost start /tmp/a.jpg
//   node tools/harness/live.mjs eval "return await window.holes({ step: 2 })"            the worst places, what is open there, and the mean over the course
//   … "return await window.holes({ step: 2, turn: [0], sheet: 6 })"                      with the masks of the six worst as one JPEG (data URL)
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const { floor, positionView, vec4 } = TSLmod as N;
const w = window as unknown as Record<string, N>; w.__three = THREE; w.__tsl = TSLmod; // (so that `live.mjs eval` can try something without loading the world again)
const GAP = 0.6;

export interface Hole { /** path and place on it (%) */ way: string; /** degrees away from the road, + = right */ turn: number; /** share of the picture (%) that shows a back within `far` metres */ share: number; /** metres to it, middle of all red pixels */ near: number; /** where in the picture, 0 … 1 */ x: number; y: number; /** who it belongs to */ what: string; /** eye and target, for the view `at_…` */ view: string }
interface Options { step?: number; side?: number; turn?: number[]; far?: number; top?: number; sheet?: number; W?: number; H?: number; paths?: number[] }

w.holes = async ({ step = 2, side = 6, turn = [0, -48, 48], far = 450, top = 24, sheet = 0, W = 480, H = 270, paths }: Options = {}) => {
  const G = w.__podracer, r = G.renderer as N, scene = G.scene as THREE.Scene; G.paused = true;
  const LAYER = [21, 22, 23, 24], was = new Map<THREE.Object3D, number>(), on: [THREE.Object3D, number][] = [], solid: THREE.Mesh[] = [];
  scene.traverse(o => {
    const m = o as THREE.Mesh, mat = m.material as THREE.Material; if (!m.isMesh || Array.isArray(mat) || !mat || o.userData.herd || mat.transparent || !mat.depthWrite || !mat.visible || (m.layers.mask === 0)) return;
    // (3: its corners are moved on the card – the fine ground round the camera. In a cutting that sheet lies over the driver's head and is meant to be seen from above only)
    const k = mat.side === THREE.DoubleSide ? 1 : mat.side === THREE.BackSide ? 2 : (mat as N).positionNode || (mat as N).vertexNode ? 3 : 0; if (k === 2 && /kuppel|sky|himmel/i.test(m.name + mat.name)) return;
    was.set(o, o.layers.mask); on.push([o, LAYER[k]]); if (k === 0) solid.push(m);
  });
  // (distance in two channels, 0 … 255 and what is left of it: 7 mm steps over 450 m)
  const flat = (side: THREE.Side) => { const m = new THREE.MeshBasicNodeMaterial({ side, fog: false }); const d = positionView.length().div(far).clamp(0, 0.9999).mul(255), hi = floor(d); m.colorNode = vec4(hi.div(255), d.sub(hi), 0.5, 1); m.toneMapped = false; return m; };
  const mats = [flat(THREE.FrontSide), flat(THREE.DoubleSide), flat(THREE.BackSide)], targets = [0, 1].map(() => new THREE.RenderTarget(W, H, { type: THREE.UnsignedByteType, depthBuffer: true }));
  const cam = (G.camera as THREE.PerspectiveCamera).clone(), game = G.camera as THREE.PerspectiveCamera; cam.aspect = W / H; cam.updateProjectionMatrix();
  const found: (Hole & { mask?: Uint8Array })[] = [], clear = r.autoClear, bg = scene.background, tone = r.toneMapping; let sum = 0, views = 0; const mean: Record<string, number[]> = {};
  const P = G.td.paths as N[];
  try {
    for (const [pi, path] of P.entries()) {
      if (paths && !paths.includes(pi)) continue; const S = path.samples as N[], n = S.length, every = pi === 0 ? step : side;
      for (let at = 0; at < 100; at += every) {
        const wrap = (i: number) => (path.closed ? S[((i % n) + n) % n] : S[Math.max(0, Math.min(n - 1, i))]), i = Math.round(n * at / 100), a = wrap(i - 5), b = wrap(i + 24); if (a.zeroG) continue;
        const eye = new THREE.Vector3(a.x, a.y + a.ramp + 5.2, a.z), to = new THREE.Vector3(b.x, b.y + b.ramp + 3, b.z);
        for (const t of turn) {
          cam.position.copy(eye); cam.lookAt(to); cam.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), -t * Math.PI / 180); cam.updateMatrixWorld(true);
          game.position.copy(cam.position); game.quaternion.copy(cam.quaternion); game.updateMatrixWorld(true); G.world.update(G.clock + 5, game.position, undefined, G.lookOf(game));
          r.toneMapping = THREE.NoToneMapping; scene.background = null;
          // (both in one go, before anything is awaited: the loop of the game runs on in between and takes the pieces of a herd out of these layers again, see
          //  render/herd.ts. Whole walls were missing in one of the two pictures then.)
          for (const [o, k] of on) o.layers.enable(k);
          const take = (backs: boolean) => { const rt = targets[backs ? 1 : 0]; r.setRenderTarget(rt); for (const k of [0, 1, 2, 3]) { cam.layers.set(LAYER[k]); scene.overrideMaterial = mats[backs && k === 0 ? 1 : k === 3 ? 0 : k]; r.autoClear = k === 0; r.render(scene, cam); } scene.overrideMaterial = null; r.setRenderTarget(null); return r.readRenderTargetPixelsAsync(rt, 0, 0, W, H) as Promise<Uint8Array>; };
          const [plain, px] = await Promise.all([take(false), take(true)]), metres = (p: Uint8Array, q: number) => (p[q + 2] < 64 ? 1e6 : (p[q] + p[q + 1] / 255) / 255 * far);
          for (let q = 0; q + 3 < px.length; q += 4) { const d = metres(px, q), open = metres(plain, q) - d > GAP && d < far * 0.98; px[q + 1] = Math.min(253, Math.round(Math.min(1, d / far) * 255)); px[q] = open ? 255 : 0; if (d > 1e5) px[q + 1] = 0; }
          let c = 0, sx = 0, sy = 0; const deep: number[] = []; const row = Math.ceil(W * 4 / 256) * 64 /* pixels in a row of the answer */, wide = px.length >= row * 4 * (H - 1) + W * 4 && px.length !== W * H * 4 ? row : W;
          for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = (y * wide + x) * 4; if (px[q] > 127 && px[q + 1] < 254) { c++; sx += x; sy += y; deep.push(px[q + 1]); } }
          const share = c / (W * H) * 100; sum += share; views++; (mean[pi] ??= []).push(share); if (share < 0.02) continue;
          deep.sort((u, v) => u - v); const f = (v: number) => v.toFixed(1), d = new THREE.Vector3(0, 0, -30).applyQuaternion(cam.quaternion).add(eye);
          // (a red pixel near the middle of them all: the middle itself may lie beside the hole)
          let best = 1e9, bx = 0, by = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = (y * wide + x) * 4; if (px[q] > 127 && px[q + 1] < 254) { const e = (x - sx / c) ** 2 + (y - sy / c) ** 2; if (e < best) { best = e; bx = x; by = y; } } }
          found.push({ way: `${pi === 0 ? '' : `p${pi}`}@${at}`, turn: t, share: +share.toFixed(2), near: Math.round(deep[deep.length >> 1] / 255 * far), x: +(bx / W).toFixed(3), y: +(by / H).toFixed(3), what: '', view: ['at', f(eye.x), f(eye.y), f(eye.z), f(d.x), f(d.y), f(d.z)].join('_'), ...(sheet ? { mask: Uint8Array.from(px) } : {}) });
        }
      }
    }
    found.sort((u, v) => v.share - u.share); const list = found.slice(0, top), dbl = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), rc = new THREE.Raycaster();
    for (const h of list) {
      const v = h.view.split('_').slice(1).map(Number); cam.position.set(v[0], v[1], v[2]); cam.lookAt(v[3], v[4], v[5]); cam.updateMatrixWorld(true); G.world.update(G.clock + 5, cam.position, undefined, G.lookOf(cam));
      rc.setFromCamera(new THREE.Vector2(h.x * 2 - 1, 1 - h.y * 2), cam); rc.far = far * 1.2; const hits: THREE.Intersection[] = [];
      for (const m of solid) { if (!m.visible) continue; let p: THREE.Object3D | null = m.parent, on = true; while (p) { if (!p.visible) { on = false; break; } p = p.parent; } if (!on) continue; const keep = m.material; m.material = dbl; try { m.raycast(rc, hits); } catch { /* a mesh without corners */ } m.material = keep; }
      hits.sort((u, q) => u.distance - q.distance); const q = hits[0]; if (q) { const m = q.object as THREE.Mesh; h.what = `${(m.material as THREE.Material).name || '?'} / ${m.name || m.parent?.name || '?'} ${q.distance.toFixed(0)} m bei ${q.point.toArray().map(e => e.toFixed(0)).join(' ')}`; }
    }
    let url = ''; if (sheet) {
      const cv = document.createElement('canvas'), k = 3, rows = Math.ceil(Math.min(sheet, list.length) / k); cv.width = W * k; cv.height = H * rows; const g2 = cv.getContext('2d')!;
      list.slice(0, sheet).forEach((h, i) => { const im = g2.createImageData(W, H), px = h.mask!, row = Math.ceil(W * 4 / 256) * 64, wide = px.length !== W * H * 4 ? row : W; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = (y * wide + x) * 4, o = (y * W + x) * 4, red = px[q] > 127, s = 235 - px[q + 1] * 0.8; im.data[o] = red ? 255 : s; im.data[o + 1] = red ? 20 : s; im.data[o + 2] = red ? 60 : s; im.data[o + 3] = 255; } g2.putImageData(im, (i % k) * W, Math.floor(i / k) * H); });
      url = cv.toDataURL('image/jpeg', 0.85);
    }
    const avg = (a: number[]) => +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(3);
    return { track: G.td.def.id, views, mean: +(sum / Math.max(1, views)).toFixed(3), ways: Object.fromEntries(Object.entries(mean).map(([k, a]) => [k, avg(a)])), over1: found.filter(h => h.share >= 1).length, over03: found.filter(h => h.share >= 0.3).length, worst: list.map(({ mask, ...h }) => (void mask, h)), ...(url ? { url } : {}) };
  } finally {
    scene.overrideMaterial = null; scene.background = bg; r.autoClear = clear; r.toneMapping = tone; r.setRenderTarget(null); for (const [o, m] of was) o.layers.mask = m; for (const rt of targets) rt.dispose(); for (const m of mats) m.dispose();
  }
};
