// ===== Acceptance probes of the steps 1D, 1F, 1G, 1H and 1M (2026-12-25) =====
// What the plan asks for is measured here, in the page, on the running game; `proben.mjs` opens the page, compares with the limits and
// writes the report. Light is read from the lit pass itself: linear, before the haze, the eye and the tone curve.
import * as THREE from 'three/webgpu';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;
const W = window as Any, game = (): Any => W.__podracer;
export interface ProbeResult { werte: Record<string, number | string>; bilder: Record<string, string> }

const settle = async (G: Any) => { const q = G.renderer.backend?.device?.queue; if (q) await q.onSubmittedWorkDone(); };
/** three runs every pass once per picture of the SCREEN: a second `render` before the screen has moved on draws the old picture again. On a
 *  fast card that is the rule, not the exception, so every single render of a probe waits for the screen first. */
const beat = () => new Promise<void>(r => requestAnimationFrame(() => requestAnimationFrame(() => r())));
const show = async (G: Any, dt = 0.016) => { await beat(); G.render(dt); await settle(G); };
/** Draws, and hands out the finished picture. It has to be read in the same breath: a WebGPU canvas is empty in the next task. */
async function draw(G: Any, dt = 0.016): Promise<{ data: ImageData; url: () => string }> {
  await beat(); G.render(dt); const c = G.renderer.domElement as HTMLCanvasElement, o = document.createElement('canvas'); o.width = c.width; o.height = c.height;
  const x = o.getContext('2d', { willReadFrequently: true })!; x.drawImage(c, 0, 0); const data = x.getImageData(0, 0, o.width, o.height); await settle(G); return { data, url: () => o.toDataURL('image/jpeg', 0.92) };
}
interface Light { w: number; h: number; lum: Float32Array }
/** Brightness of the lit scene per pixel, row 0 on top. */
async function light(G: Any): Promise<Light> {
  const t = G.post.scenePass.renderTarget, w = t.width, h = t.height, raw = await G.renderer.readRenderTargetPixelsAsync(t, 0, 0, w, h, 0) as Uint16Array | Float32Array;
  const f = raw instanceof Uint16Array ? THREE.DataUtils.fromHalfFloat : (v: number) => v, lum = new Float32Array(w * h);
  for (let i = 0; i < lum.length; i++) lum[i] = 0.2126 * f(raw[i * 4]) + 0.7152 * f(raw[i * 4 + 1]) + 0.0722 * f(raw[i * 4 + 2]);
  return { w, h, lum };
}
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : NaN; };
const degrees = (a: THREE.Vector3, b: THREE.Vector3) => THREE.MathUtils.radToDeg(a.angleTo(b));
/** direction from the eye through a pixel */
const through = (G: Any, w: number, h: number) => { const c = G.camera as THREE.PerspectiveCamera; c.updateMatrixWorld(); const eye = new THREE.Vector3().setFromMatrixPosition(c.matrixWorld); return { eye, at: (x: number, y: number) => new THREE.Vector3((x + 0.5) / w * 2 - 1, 1 - (y + 0.5) / h * 2, 0.5).unproject(c).sub(eye).normalize() }; };
const lookFrom = (e: THREE.Vector3, t: THREE.Vector3) => `at_${[...e.toArray(), ...t.toArray()].map(v => v.toFixed(3)).join('_')}`;

/** 1D: surfaces in the sun must not change with the occlusion (< 2 %), surfaces in the shade must. */
W.probeOcclusion = async (i: number): Promise<ProbeResult> => {
  await W.refShot(i, 'start'); const G = game(), bilder: Record<string, string> = {};
  // Strength 0 is „off“ without building the chain anew: nothing else in the picture can change, and the memory of a second set of shaders is saved.
  const node = G.post.own.find((n: Any) => n?.scale?.isUniformNode && n?.distanceExponent), power = node?.scale.value; if (!node) throw new Error('keine Verdeckung in der Kette (ao=1 fehlt)');
  const take = async (ao: boolean, name: string) => { node.scale.value = ao ? power : 0; await show(G); bilder[name] = (await draw(G)).url(); return light(G); };
  const on = await take(true, 'verdeckung_an'), sun = G.sun.intensity; G.sun.intensity = 0; await show(G); const shade = await light(G); G.sun.intensity = sun;
  const off = await take(false, 'verdeckung_aus'); node.scale.value = power;
  let lit = 0, litSum = 0, dark = 0, darkSum = 0; const all: number[] = [];
  for (let k = 0; k < on.lum.length; k++) {
    const a = on.lum[k], b = off.lum[k]; if (b < 1e-3) continue; const share = (a - shade.lum[k]) / Math.max(a, 1e-4), d = Math.abs(a / b - 1);
    if (share > 0.5) { lit++; litSum += d; all.push(d); } else if (share < 0.05 && d > 1e-6) { dark++; darkSum += 1 - a / b; }
  }
  all.sort((x, y) => x - y);
  return { werte: { sonne_mittel_prozent: litSum / Math.max(1, lit) * 100, sonne_p95_prozent: (all[Math.floor(all.length * 0.95)] ?? 0) * 100, sonne_anteil_bild_prozent: lit / on.lum.length * 100, schatten_mittel_prozent: darkSum / Math.max(1, dark) * 100 }, bilder };
};

/** 1F, first half: the sun of the photograph, seen in the chrome ball and on the sky, against the direction the shadows are cast from – by day,
 *  at dusk and at dawn. Needs `?probe&tod=cycle`: only a race whose hours change can bake its reflections again. The game caps the sun in them
 *  (it is a light of its own); the wide glow that is left melts into the bright horizon and has no centre to measure. So the cap is lifted here. */
const HOURS: [string, number][] = [['tag', 0], ['abend', 97], ['morgen', 287]];
W.probeSun = async (i: number): Promise<ProbeResult> => {
  await W.refShot(i, 'start'); const G = game(), bilder: Record<string, string> = {}, werte: Record<string, number | string> = {}, ball = G.scene.getObjectByName('refProbe').children[0] as THREE.Object3D, c = ball.getWorldPosition(new THREE.Vector3()), R = 0.8, cap = G.photos.cap, usual = cap.value;
  const from = async (eye: THREE.Vector3, target: THREE.Vector3, fov: number) => { await W.track(i, lookFrom(eye, target)); G.camera.fov = fov; G.camera.updateProjectionMatrix(); }, bake = (v: number) => { cap.value = v; if (!G.rebake?.(G.tl.cur.lum)) throw new Error('Spiegelungen lassen sich nicht neu backen (tod=cycle fehlt)'); };
  let ballMost = 0, skyMost = 0;
  for (const [name, t] of HOURS) {
    G.raceTime = t; for (let k = 0; k < 12; k++) G.applyEnv(0.5);
    const cast = G.sunShadow.rings?.[0]?.light ?? G.sun, side = new THREE.Vector3(G.sunDir.z, 0, -G.sunDir.x).normalize(); if (side.dot(c.clone().sub(G.player.pos)) < 0) side.negate(); // the eye stands beside the ball, square to the sun and away from the pod
    await from(c.clone().addScaledVector(side, 2.6).add(new THREE.Vector3(0, 0.9, 0)), c, 44); await show(G); bilder[`kugel_${name}`] = (await draw(G)).url();
    const shadow = cast.position.clone().sub(cast.target.position).normalize() as THREE.Vector3; bake(400); const sun = G.sun.intensity; G.sun.intensity = 0; await show(G); const m = await light(G); G.sun.intensity = sun; bake(usual); // (without the light itself: its highlight would always sit right)
    const ray = through(G, m.w, m.h), mirror = (x: number, y: number): THREE.Vector3 | null => {
      const d = ray.at(x, y), o = ray.eye.clone().sub(c), b = o.dot(d), q = b * b - o.lengthSq() + R * R; if (q <= 0) return null;
      const n = ray.eye.clone().addScaledVector(d, -b - Math.sqrt(q)).sub(c).divideScalar(R); return n.dot(d) > -0.2 ? null : d.clone().reflect(n);
    };
    // (every pixel of the ball holds another piece of the sky: weighted by its size)
    const found: { r: THREE.Vector3; v: number; size: number }[] = []; let top = 0;
    for (let y = 0; y < m.h - 1; y++) for (let x = 0; x < m.w - 1; x++) { const r = mirror(x, y), a = r && mirror(x + 1, y), b = r && mirror(x, y + 1); if (!r || !a || !b || r.y < 0.02) continue; const v = m.lum[y * m.w + x]; found.push({ r, v, size: a.sub(r).cross(b.sub(r)).length() }); top = Math.max(top, v); }
    const centre = new THREE.Vector3(); for (const f of found) if (f.v > top * 0.5) centre.addScaledVector(f.r, (f.v - top * 0.5) * f.size);
    // the same sun on the open sky, sharp
    const high = G.player.pos.clone().add(new THREE.Vector3(0, 60, 0)); await from(high, high.clone().addScaledVector(shadow, 100), 24); await show(G); const s = await light(G), look = through(G, s.w, s.h), spot = new THREE.Vector3(); let most = 0; for (const v of s.lum) most = Math.max(most, v);
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const v = s.lum[y * s.w + x]; if (v > most * 0.7) spot.addScaledVector(look.at(x, y), v); }
    const inBall = degrees(centre.normalize(), shadow), onSky = degrees(spot.normalize(), shadow); ballMost = Math.max(ballMost, inBall); skyMost = Math.max(skyMost, onSky);
    werte[`kugel_${name}_grad`] = inBall; werte[`himmel_${name}_grad`] = onSky; werte[`sonnenhoehe_${name}_grad`] = THREE.MathUtils.radToDeg(Math.asin(shadow.y)); werte[`kugel_${name}_hell`] = top;
  }
  return { werte: { kugel_grad: ballMost, himmel_grad: skyMost, ...werte }, bilder };
};

/** 1F, second half: the hours run past, the picture may not jump by 0.3 EV. Needs `?tod=cycle`. A step of several seconds cannot tell a jump from
 *  an even dusk: where it changes by a quarter of a stop or more, those seconds are walked again in steps of `fine`, with one step before and
 *  three behind them. (Reflections and sky follow the hour with a delay: the same change comes a little later in a slow walk.) */
W.probeFade = async (i: number, from: number, to: number, step: number, fine: number): Promise<ProbeResult> => {
  await W.refShot(i, 'landschaft'); const G = game(), bilder: Record<string, string> = {}, fwd = G.camera.getWorldDirection(new THREE.Vector3()), l = Math.hypot(fwd.x, fwd.z) || 1, at = G.camera.position;
  const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), marks = [from, (from + to) / 2, to]; G.state = 'race';
  // The eye of the game follows by a tenth of a second per picture at most. A picture here stands for many of them: it follows for as long as they take.
  const eye = G.post.exposure, begin = eye.begin; eye.begin = function (this: Any, dt: number, night: number) { begin.call(this, dt, night); if (dt > 0.1) this.amount.value = 1 - Math.pow(1 - this.amount.value, dt / 0.1); };
  const walk = async (a: number, b: number, s: number, keep: boolean): Promise<[number, number][]> => {
    const rows: [number, number][] = []; G.raceTime = a; for (let k = 0; k < 12; k++) G.applyEnv(0.5); for (let k = 0; k < 3; k++) await show(G, 0.5);
    for (let t = a; t <= b + 1e-6; t += s) {
      G.raceTime = t; for (let k = 0; k < 4; k++) G.applyEnv(s / 4); G.placeShadow(at.x, at.y, at.z, fwd.x / l, fwd.z / l);
      const p = await draw(G, s), d = p.data.data; let sum = 0; for (let k = 0; k < d.length; k += 16) sum += 0.2126 * lin(d[k] / 255) + 0.7152 * lin(d[k + 1] / 255) + 0.0722 * lin(d[k + 2] / 255);
      rows.push([t, Math.log2(Math.max(1e-5, sum / (d.length / 16)))]); if (keep && marks.some(q => Math.abs(q - t) < s / 2)) bilder[`zeit_${Math.round(t)}s`] = p.url();
    }
    return rows;
  };
  const most = (r: [number, number][]): [number, number] => r.reduce<[number, number]>((m, q, k) => (k && Math.abs(q[1] - r[k - 1][1]) > m[0] ? [Math.abs(q[1] - r[k - 1][1]), q[0]] : m), [0, r[0][0]]);
  const rows = await walk(from, to, step, true), coarse = most(rows); let jump = coarse, looked = '', apart = 0;
  if (fine < step) {
    const spans: [number, number][] = []; rows.forEach((q, k) => { if (!k || Math.abs(q[1] - rows[k - 1][1]) < 0.25) return; const a = Math.max(from, rows[k - 1][0] - step), b = Math.min(to, q[0] + step * 3), last = spans[spans.length - 1]; if (last && last[1] >= a) last[1] = b; else spans.push([a, b]); });
    jump = [0, 0]; for (const [a, b] of spans) { const r = await walk(a, b, fine, false), m = most(r), there = rows.reduce((x, q) => (Math.abs(q[0] - b) < Math.abs(x[0] - b) ? q : x)); if (m[0] > jump[0]) jump = m; apart = Math.max(apart, Math.abs(r[r.length - 1][1] - there[1])); looked += `${a}-${b} s: ${r.map(q => q[1].toFixed(2)).join(' ')} | `; }
  }
  return { werte: { sprung_ev: jump[0], sprung_bei_s: jump[1], sprung_in_s: fine, ende_abweichung_ev: apart, grob_ev: coarse[0], grob_bei_s: coarse[1], grob_in_s: step, nachgemessen: looked, spanne_ev: Math.max(...rows.map(r => r[1])) - Math.min(...rows.map(r => r[1])), verlauf: rows.map(r => r[1].toFixed(2)).join(' ') }, bilder };
};

/** 1G: what the lit air costs on the graphics card. The march is timed by itself, march and composite as the difference of the whole picture. */
W.probeAir = async (i: number, frames: number): Promise<ProbeResult> => {
  await W.refShot(i, 'tempo'); const G = game(), size = G.renderer.getDrawingBufferSize(new THREE.Vector2()), info = G.renderer.backend?.device?.adapterInfo ?? {}, clock = new THREE.GPUTimer(G.renderer);
  const bilder: Record<string, string> = {};
  const run = async (n: number, march: Any): Promise<{ all: number[]; march: number[] }> => {
    const out = { all: [] as number[], march: [] as number[] }, open: Promise<unknown>[] = [], keep = (to: number[]) => { open.push(Promise.resolve(clock.end()).then((r: Any) => { if (r && Number.isFinite(r.delta)) to.push(r.delta); }).catch(() => {})); };
    for (let k = 0; k < n; k++) {
      await new Promise<void>(r => requestAnimationFrame(() => r())); // (one picture of the screen is enough here; a longer rest would let the card clock down)
      if (march && k % 2) { const f = march.updateBefore; march.updateBefore = (frame: unknown) => { clock.begin(); try { return f.call(march, frame); } finally { keep(out.march); } }; try { G.render(1 / 60); } finally { march.updateBefore = f; } }
      else { clock.begin(); G.render(1 / 60); keep(out.all); }
    }
    await settle(G); await Promise.all(open); return out;
  };
  const warm = Math.ceil(frames / 2), g3 = { ...G.profile.gfx, volumetrics: 3 }; G.applyLiveGfx(g3); await run(warm, null); bilder.luft_an = (await draw(G)).url(); const a = await run(frames, G.post.volume?.pass);
  G.applyLiveGfx({ ...g3, volumetrics: 0 }); await run(warm, null); bilder.luft_aus = (await draw(G)).url(); const b = await run(frames, null);
  G.applyLiveGfx(g3); await run(warm, null); const c = await run(frames, G.post.volume?.pass);
  const all = median([...a.all, ...c.all]), none = median(b.all), march = median([...a.march, ...c.march]), known = [march, all - none].filter(Number.isFinite);
  return { werte: { luft_ms: known.length ? Math.max(...known) : NaN, strahlen_ms: march, unterschied_ms: all - none, bild_mit_ms: all, bild_ohne_ms: none, messungen: a.all.length + b.all.length + c.all.length, stimmig: Number.isFinite(all) && Number.isFinite(march) && all > march ? 'ja' : 'nein', breite: size.x, hoehe: size.y, karte: [info.vendor, info.architecture, info.description].filter(Boolean).join(' ') || 'unbekannt' }, bilder };
};

/** 1H: what the surface core costs on the graphics card, and where the time of a picture goes. The core is part of the materials, so the world is
 *  built twice. Every pass is timed in pictures of its own: a timer inside another one would count twice. */
W.probeCore = async (i: number, frames: number): Promise<ProbeResult> => {
  const home = location.search, bilder: Record<string, string> = {}; let size = new THREE.Vector2(), info: Any = {}, taken = 0;
  const measure = async (core: boolean): Promise<Record<string, number>> => {
    const q = new URLSearchParams(home); q.set('core', core ? '1' : '0'); history.replaceState(null, '', '?' + q);
    await W.refShot(i, 'start'); const G = game(), clock = new THREE.GPUTimer(G.renderer), open: Promise<unknown>[] = [], times: Record<string, number[]> = { bild: [] };
    size = G.renderer.getDrawingBufferSize(new THREE.Vector2()); info = G.renderer.backend?.device?.adapterInfo ?? {};
    const stages: [string, Any][] = [['bild', null], ...(G.post.stages() as [string, Any][]).map(([n, p]) => [n.toLowerCase(), p] as [string, Any])]; for (const [n] of stages) times[n] = [];
    const keep = (to: number[] | null) => { open.push(Promise.resolve(clock.end()).then((r: Any) => { if (to && r && Number.isFinite(r.delta)) { to.push(r.delta); taken++; } }).catch(() => {})); };
    const run = async (n: number, count: boolean) => {
      for (let k = 0; k < n; k++) {
        await new Promise<void>(r => requestAnimationFrame(() => r())); const [name, p] = stages[k % stages.length], to = count ? times[name] : null;
        if (!p) { clock.begin(); G.render(1 / 60); keep(to); continue; }
        const f = p.updateBefore; p.updateBefore = (frame: unknown) => { clock.begin(); try { return f.call(p, frame); } finally { keep(to); } }; try { G.render(1 / 60); } finally { p.updateBefore = f; }
      }
      await settle(G); await Promise.all(open);
    };
    await run(Math.ceil(frames / 2), false); await run(frames, true); bilder[core ? 'kern_an' : 'kern_aus'] = (await draw(G)).url();
    return Object.fromEntries(Object.entries(times).map(([n, t]) => [n, median(t)]));
  };
  const on = await measure(true), off = await measure(false); history.replaceState(null, '', home);
  const passes = (m: Record<string, number>) => m.vorpass + m.hauptbild, known = [passes(on) - passes(off), on.bild - off.bild].filter(Number.isFinite);
  return { werte: { kern_ms: known.length ? Math.max(...known) : NaN, kern_ganzes_bild_ms: on.bild - off.bild, bild_ms: on.bild, vorpass_ms: on.vorpass, hauptbild_ms: on.hauptbild, rest_ms: on.bild - passes(on), bild_ohne_kern_ms: off.bild, vorpass_ohne_kern_ms: off.vorpass, hauptbild_ohne_kern_ms: off.hauptbild, messungen: taken,
    // (the two passes are parts of the picture: together they cannot take longer than all of it, and the world without the core must be a like one)
    stimmig: on.vorpass > 0 && on.hauptbild > 0 && passes(on) < on.bild * 1.05 && passes(off) < off.bild * 1.05 ? 'ja' : 'nein', breite: size.x, hoehe: size.y, karte: [info.vendor, info.architecture, info.description].filter(Boolean).join(' ') || 'unbekannt' }, bilder };
};

/** 1M: the own pod stays sharp at 500 km/h while the ground is smeared. A flight in the real game loop, one and the same moment with and without blur. */
W.probeFast = async (i: number, speed: number, frames: number): Promise<ProbeResult> => {
  const idx = +(await W.refShot(i, 'tempo') as string).split('_')[1], G = game(), pl = G.player, keys = G.keys; await W.track(i, `chase_${idx}_0_${speed}`);
  G.state = 'race'; G.keys = new Set(['KeyW']); // (paused except for the step itself: the game's own loop would fly on between two pictures)
  let fast: Awaited<ReturnType<typeof draw>> | null = null;
  try { for (let k = 0; k < frames; k++) { await beat(); pl.vel.set(Math.sin(pl.yaw) * speed, pl.vel.y, Math.cos(pl.yaw) * speed); G.paused = false; try { G.update(1 / 60); } finally { G.paused = true; } if (k === frames - 1) fast = await draw(G, 1 / 60); else { G.render(1 / 60); await settle(G); } } } finally { G.keys = keys; G.paused = true; }
  G.post.tune({ ...G.profile.gfx, blurAmount: 0 }); const still = await draw(G, 1 / 60); G.post.tune(G.profile.gfx);
  // which part of the picture is the pod
  const { width: w, height: h } = fast!.data, cell = Math.max(3, Math.round(h / 90)), rc = new THREE.Raycaster(), solid: THREE.Object3D[] = [], ray = through(G, w, h); rc.camera = G.camera;
  rc.layers.enable(30); // (meshes a herd draws, render/herd.ts)
  pl.visual.group.traverseVisible((o: Any) => { if (o.isMesh && !o.material?.transparent && !Array.isArray(o.material)) solid.push(o); });
  const grey = (d: ImageData) => { const o = new Float32Array(w * h); for (let k = 0; k < o.length; k++) o[k] = 0.299 * d.data[k * 4] + 0.587 * d.data[k * 4 + 1] + 0.114 * d.data[k * 4 + 2]; return o; }, A = grey(fast!.data), B = grey(still.data);
  const edges = (Y: Float32Array, x0: number, y0: number) => { let s = 0; for (let y = y0; y < y0 + cell; y++) for (let x = x0; x < x0 + cell; x++) { const k = y * w + x; s += Math.hypot(Y[k + 1] - Y[k - 1], Y[k + w] - Y[k - w]); } return s; };
  // a smear only takes away what lies ALONG the way: the ground is judged by its changes on the line to the point the flight heads for
  const goal = ray.eye.clone().add(new THREE.Vector3(pl.vel.x, 0, pl.vel.z).normalize().multiplyScalar(5000)).project(G.camera), gx = (goal.x * 0.5 + 0.5) * w, gy = (0.5 - goal.y * 0.5) * h;
  const along = (Y: Float32Array, x0: number, y0: number) => { let s = 0; for (let y = y0; y < y0 + cell; y++) for (let x = x0; x < x0 + cell; x++) { const dx = x - gx, dy = y - gy, l = Math.hypot(dx, dy) || 1, k = y * w + x; s += Math.abs((Y[k + 1] - Y[k - 1]) * dx + (Y[k + w] - Y[k - w]) * dy) / l; } return s; };
  let podA = 0, podB = 0, landA = 0, landB = 0, cells = 0;
  for (let y = cell; y < h - cell * 2; y += cell) for (let x = cell; x < w - cell * 2; x += cell) {
    rc.set(ray.eye, ray.at(x + cell / 2, y + cell / 2)); rc.far = 40; const hit = rc.intersectObjects(solid, false).length > 0;
    if (hit) { podA += edges(A, x, y); podB += edges(B, x, y); cells++; } else if (y > h * 0.62) { landA += along(A, x, y); landB += along(B, x, y); }
  }
  return { werte: { pod_kanten_prozent: podA / Math.max(1e-6, podB) * 100, boden_kanten_prozent: landA / Math.max(1e-6, landB) * 100, km_h: Math.hypot(pl.vel.x, pl.vel.z) * 3.6, pod_felder: cells }, bilder: { tempo_mit_unschaerfe: fast!.url(), tempo_ohne_unschaerfe: still.url() } };
};
