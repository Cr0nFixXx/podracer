// ===== 3D-3-2: the heat haze as a volume, the shader (src/game/render/heat.ts) read against the CPU twin (src/game/podHaze.ts) =====
// Part of the unit tests of part 3 (called from unitPods.ts). Plan: docs/verlauf/teil3/3D-3.md. A shader cannot run in node, so two things are held here:
//  (1) `HeatField` (plain JS): the ten slots of a frame, refused ones, a new frame resets, the axis is normalised, bad axes are refused, the uniforms get the slots, zero weight for the rest, the camera of the pass;
//  (2) the SOURCE of `heatRefract` is the twin, step by step and in the same order (`hazeAt`), every number of the table comes from `HAZE` and none is copied as a literal,
//      there is no texture of its own (only `textureLoad`), no normal, the control (no haze, strength 0) returns `clamp(uvS)` and nothing else writes the result.
// The picture itself (A1 to A3 of the plan) is judged in 3D-3-3 on the graphics card. `shaderlimits.ts` writes the shader on a device made of paper (through `podMaterialList`, entry `pod Hitzeflimmern`).
// 3D-3-3a: podJets.ts imports heat.ts too (the feed, `HEAT.put`); after 3D-3-3b the importer check in (3) changes again: then `render/grade.ts` reads the slots.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import { HAZE } from '../../src/game/podHaze';
import { HEAT, HeatField, heatRefract, heatTestMaterial } from '../../src/game/render/heat';
import type { Bench } from './unitPods';

const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/\s+/g, '');
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** every .ts file under a folder */
function walk(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) { const p = `${dir}/${f}`; if (statSync(p).isDirectory()) walk(p, out); else if (/\.ts$/.test(f)) out.push(p); }
  return out;
}

export function heatTests({ test, ok, eq }: Bench) {
  test('pods: 3D-3-2 HeatField takes the ten slots of a frame, refuses the rest, resets per frame and writes them into the uniforms', () => {
    const f = new HeatField();
    eq([HAZE.slots, f.oLen.length, f.aRad.length, f.wPh.length], [10, 10, 10, 10], 'ten slots (HAZE.slots), three vec4 each:');
    eq(f.mode, 0, 'the mode is 0 (the old path) until 3D-3-3 switches it:');
    ok(HEAT instanceof HeatField && HEAT !== f, 'HEAT is the one field of the game, a field of its own is another');
    // ten slots at distances 10 ... 19, then a nearer one replaces the farthest, a farther one is refused
    for (let i = 0; i < 10; i++) ok(f.put(1, 10 + i, V(i, 1, 2), V(0, 0, -3), 5 + i, 0.7, 0.5 + i * 0.01), `slot ${i} is taken`);
    eq(f.count(1), 10, 'ten taken:');
    ok(f.put(1, 3, V(7, 7, 7), V(0, 0, -1), 6, 0.9, 1), 'a nearer candidate replaces the farthest');
    ok(!f.put(1, 500, V(8, 8, 8), V(0, 0, -1), 6, 0.9, 1), 'a farther one is refused');
    eq(f.count(1), 10, 'still ten:');
    ok(f.set.slots.some((s) => s.ox === 7 && s.dist === 3), 'the nearer one sits in a slot');
    ok(!f.set.slots.some((s) => s.dist === 19), 'the farthest (19) is gone');
    // the axis is normalised into the slot; a zero, NaN or infinite axis is refused and takes no slot
    const g = new HeatField();
    ok(g.put(5, 4, V(1, 2, 3), V(0, 0, -3), 8, 0.72, 1), 'an axis of length 3 is taken');
    eq([g.set.slots[0].ax, g.set.slots[0].ay, g.set.slots[0].az], [0, 0, -1], 'the axis is a unit vector in the slot:');
    eq([g.set.slots[0].ox, g.set.slots[0].oy, g.set.slots[0].oz, g.set.slots[0].len, g.set.slots[0].radius, g.set.slots[0].w], [1, 2, 3, 8, 0.72, 1], 'exit, length, radius and weight are copied:');
    for (const bad of [V(0, 0, 0), V(NaN, 0, 0), V(Infinity, 0, 0)]) ok(!g.put(5, 4, V(0, 0, 0), bad, 8, 0.72, 1), `axis ${bad.x},${bad.y},${bad.z} is refused`);
    eq(g.count(5), 1, 'only the good one is in:');
    // stale slots: a frame with ten slots written into the uniforms, then a frame nobody reported in, must leave every slot at zero weight, length and radius
    const cam0 = new THREE.PerspectiveCamera(60, 1.6, 0.8, 9500); cam0.updateMatrixWorld(true);
    eq(f.update(cam0, 1, 1), 10, 'ten slots written:');
    ok(f.wPh.every((u: { value: THREE.Vector4 }) => u.value.x > 0) && f.oLen.every((u: { value: THREE.Vector4 }) => u.value.w > 0) && f.aRad.every((u: { value: THREE.Vector4 }) => u.value.w > 0), 'all ten have weight, length and radius');
    eq(f.update(cam0, 2, 1), 0, 'the next frame nobody reported in: no slot:');
    eq([f.wPh.map((u: { value: THREE.Vector4 }) => u.value.x), f.oLen.map((u: { value: THREE.Vector4 }) => u.value.w), f.aRad.map((u: { value: THREE.Vector4 }) => u.value.w)], [new Array(10).fill(0), new Array(10).fill(0), new Array(10).fill(0)], 'stale slots are zero again (weight, length, radius):');
    // a new frame resets; a frame nobody reported in has none, whatever the last frame left
    eq(g.count(6), 0, 'a frame nobody reported in has no slot:');
    ok(!g.put(7, NaN, V(0, 0, 0), V(0, 0, -1), 5, 1, 1), 'a distance that is no number is refused');
    eq(g.count(7), 0, 'a refused first claim of a frame leaves it empty:');
    // the uniforms
    const cam = new THREE.PerspectiveCamera(60, 1.6, 0.8, 9500); cam.position.set(1, 2, 3); cam.rotation.set(0.1, 0.2, 0); cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
    eq(g.update(cam, 6, 0.7), 0, 'update on an empty frame returns 0:');
    eq(g.wPh.map((u: { value: THREE.Vector4 }) => u.value.x), new Array(10).fill(0), 'every weight is 0 on an empty frame:');
    g.put(8, 4, V(1, 2, 3), V(0, 0, -3), 8, 0.72, 0.9);
    eq(g.update(cam, 8, 0.7), 1, 'update returns the number of slots:');
    eq(g.oLen[0].value.toArray(), [1, 2, 3, 8], 'slot 0: exit and length:');
    eq(g.aRad[0].value.toArray(), [0, 0, -1, 0.72], 'slot 0: axis and radius:');
    eq(g.wPh[0].value.x, 0.9, 'slot 0: weight:');
    for (let i = 1; i < 10; i++) eq([g.oLen[i].value.toArray(), g.aRad[i].value.toArray(), g.wPh[i].value.toArray()], [[0, 0, 0, 0], [0, 0, -1, 0], [0, 0, 0, 0]], `unused slot ${i} is zero:`);
    eq(g.camWorld.value.elements, cam.matrixWorld.elements, 'the camera matrix of the pass:');
    eq(g.projInv.value.elements, cam.projectionMatrixInverse.elements, 'the inverse projection of the pass:');
    eq(g.camPos.value.toArray(), [1, 2, 3], 'the camera position:');
    eq([g.near.value, g.far.value, g.strength.value], [0.8, 9500, 0.7], 'near, far, strength:');
    for (const bad of [-1, NaN, Infinity * 0 + NaN]) { g.update(cam, 8, bad); eq(g.strength.value, 0, `strength ${bad} becomes 0:`); }
  });

  test('pods: 3D-3-2 heatRefract is the twin (hazeAt): the same steps in the same order, every number from HAZE, none copied', () => {
    const file = readFileSync('src/game/render/heat.ts', 'utf8'), all = strip(file);
    const at = all.indexOf('exportfunctionheatRefract('), end = all.indexOf('exportfunctionheatTestMaterial(');
    ok(at > 0 && end > at, 'heatRefract and heatTestMaterial are found');
    const body = all.slice(at, end);
    // the steps of hazeAt as shader code, in the order of the twin
    const steps = [
      'den=float(1).sub(b.mul(b))', 'z0=select(den.greaterThan(1e-9),e.sub(b.mul(dd)).div(max(den,1e-9)),e)', 'z1=clamp(z0,0,len)', 't=max(b.mul(z1).sub(dd),0)', 'z=clamp(e.add(b.mul(t)),0,len)',
      'rv=c.add(dW.mul(t)).sub(o.add(a.mul(z)))', 'u=z.div(len)', 'q=length(rv).mul(float(1).sub(u.mul(HAZE.widen))).div(rad)', 'profile=float(1).sub(smoothstep(HAZE.edgeFrom,HAZE.edgeTo,q.mul(q)))',
      'g=rad.mul(HAZE.gate)', 'float(1).sub(smoothstep(sceneT.sub(g),sceneT.add(g),t))', 'v=w.mul(profile).mul(float(1).sub(u.mul(HAZE.fadeEnd))).mul(gate)', 'min(sum,HAZE.maxSum).mul(H.strength)',
    ];
    let from = 0;
    for (const s of steps) { const i = body.indexOf(s, from); ok(i >= from, `step in order: ${s}`); if (i >= from) from = i + s.length; }
    // the twin has the same steps (so a change of one side asks for a change of the other)
    const twin = strip(readFileSync('src/game/podHaze.ts', 'utf8'));
    for (const s of ['den>1e-9?(e-b*d)/den:e', 'z=Math.min(Math.max(z,0),len);constt=Math.max(0,b*z-d);', 'z=Math.min(Math.max(e+b*t,0),len);', '(1-HAZE.widen*u)/radius', 'hazeProfile(q*q)', '(1-HAZE.fadeEnd*u)',
      'hazeGate(sceneT,t,radius)', 'g=HAZE.gate*Math.max(0,fin(radius))', '1-smooth(sceneT-g,sceneT+g,fin(t))', 'Math.min(sum,HAZE.maxSum)', '1-smooth(HAZE.edgeFrom,HAZE.edgeTo,Math.max(0,fin(q2)))'])
      ok(twin.includes(s), `the twin has: ${s}`);
    // every number of the table is read from HAZE, none is a literal in the shader function
    for (const k of ['widen', 'fadeEnd', 'edgeFrom', 'edgeTo', 'gate', 'maxSum']) ok(body.includes(`HAZE.${k}`), `HAZE.${k} is read`);
    ok(all.includes('length:HAZE.slots'), 'the number of slots is HAZE.slots');
    for (const lit of ['2.55', '1.18', '0.53', '0.04,', '0.57', '0.72', '0.22']) ok(!body.includes(lit), `the literal ${lit} of the table is not copied into the shader`);
    // guards of the slot: no weight, no length, no radius is skipped (the twin returns exactly 0)
    ok(body.includes('If(ol.w.greaterThan(0).and(ar.w.greaterThan(0)).and(wp.x.greaterThan(0))'), 'a slot without length, radius or weight is skipped');
    // the sky has no surface: the gate is 1 there (twin: Infinity)
    ok(body.includes('gate=select(sky,float(1),'), 'no surface (sky) gives gate 1');
    ok(body.includes('sky=d0.greaterThanEqual(SKY_DEPTH)') && all.includes('SKY_DEPTH=0.99995'), 'the sky test is the one of the sun shafts (0.99995)');
    // no texture of its own, no sampler, no normal: the depth is read with textureLoad
    ok(!/texture\(/.test(body) && !body.includes('.sample('), 'heatRefract binds no texture of its own (only textureLoad)');
    ok(/textureLoad\(depthTex/.test(body), 'the scene depth is read with textureLoad');
    for (const taboo of ['normalWorld', 'normalView', 'cameraNear', 'cameraFar', 'cameraProjectionMatrix', 'cameraWorldMatrix', 'cameraPosition']) ok(!all.includes(taboo), `no ${taboo} (normals are taboo, and the camera nodes mean the screen quad's camera here)`);
    ok(/H\.projInv\.mul\(vec4\(ndc,1,1\)\)/.test(body.replace(/\s/g, '')) || body.includes('H.projInv.mul(vec4(ndc,1,1))'), 'the view ray comes from the own inverse projection');
    ok(body.includes('H.camWorld.mul(vec4(dView,0)).xyz'), 'the direction is taken to the world with the own camera matrix (w = 0)');
    ok(body.includes('ndc=vec2(uvv.x.mul(2).sub(1),float(1).sub(uvv.y.mul(2)))'), 'the uv has its origin top left (as screenUV and the old slots `0.5 - y * 0.5`)');
  });

  test('pods: 3D-3-2 the control: no haze returns exactly clamp(uvS), and only the amt > 0 branch writes the result', () => {
    const all = strip(readFileSync('src/game/render/heat.ts', 'utf8'));
    const at = all.indexOf('exportfunctionheatRefract('), end = all.indexOf('exportfunctionheatTestMaterial('), body = all.slice(at, end);
    ok(body.includes('base=clamp(vec2(uvS),vec2(0.001),vec2(0.999))'), 'the base is the clamped uvS, as the old path clamps it');
    ok(body.includes('out=vec2(base).toVar()'), 'the result starts as the base');
    eq(body.split('out.assign(').length - 1, 1, 'the result is assigned exactly once:');
    const iff = body.indexOf('If(amt.greaterThan(0),'), asg = body.indexOf('out.assign(');
    ok(iff > 0 && asg > iff, 'the one assignment sits after (inside) the If(amt > 0)');
    ok(body.includes('amt=min(sum,HAZE.maxSum).mul(H.strength)'), 'the amount is the clamped sum times the strength: strength 0 or no slot gives amt 0');
    ok(body.includes('dir=pat.div(max(sum,1e-6))'), 'the direction is the weighted pattern, safe against a sum of 0');
    ok(body.includes('.mul(amt).mul(SHIFT)') && all.includes('SHIFT=0.0018'), 'the shift is amt times 0.0018, the size of the old path');
    ok(body.includes('dir.div(vec2(aspect,1.0))'), 'the shift is divided by the aspect (round in pixels), as in the old path');
    // edge guard: the displaced point is read again, a nearer surface cancels the shift
    ok(body.includes('keep=smoothstep(zFume.sub(bestG),zFume.add(bestG),zD)') && body.includes('out.assign(mix(base,uvD,keep))'), 'edge guard: a surface nearer than the haze at the displaced point cancels the shift');
    ok(body.includes('zFume=bestT.mul(dView.z.negate())'), 'the depth of the haze along the original ray is t times -viewZ of the direction');
  });

  test('pods: 3D-3-2 the game FEEDS the field (podJets.ts, 3D-3-3a) and only grade.ts READS it (3D-3-3b, behind HEAT.mode); the CI list uses the shader through a stand-in material, builds in node, and the pass adds no texture', () => {
    const users = walk('src').filter((f) => f !== 'src/game/render/heat.ts' && /from '(\.\/|\.\.\/|\.\/render\/)?(render\/)?heat'/.test(readFileSync(f, 'utf8')));
    eq(users, ['src/game/podJets.ts', 'src/game/podMaterialList.ts', 'src/game/render/grade.ts'], 'render/heat is imported by podJets.ts (the feed, 3D-3-3a), the CI list podMaterialList.ts and grade.ts (the reader, 3D-3-3b), by nobody else:');
    // the promise since 3D-3-3b: ONE reader of the slots (no shader call, no `HEAT.update`, no uniform of a slot) outside heat.ts itself: render/grade.ts; comments do not count. The CI list only builds the stand-in material.
    const code = (f: string) => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const readers = walk('src').filter((f) => f !== 'src/game/render/heat.ts' && /heatRefract|HEAT\.update|\.oLen\b|\.aRad\b|\.wPh\b|\.camWorld\b|\.projInv\b/.test(code(f)));
    eq(readers, ['src/game/render/grade.ts'], 'nobody but grade.ts reads the slots or calls the shader outside heat.ts (no Game.ts, no podJets.ts):');
    ok(/heatTestMaterial/.test(code('src/game/podMaterialList.ts')), 'the CI list reaches the shader only through the stand-in material heatTestMaterial');
    eq(HEAT.mode, 0, 'the mode is 0 by default (the old haze); podsSwitch.ts holds who may set it:');
    const m = heatTestMaterial() as unknown as { isMaterial?: boolean; colorNode?: unknown };
    ok(m.isMaterial === true && !!m.colorNode, 'heatTestMaterial is a node material with a colour node');
    const src = readFileSync('src/game/render/heat.ts', 'utf8');
    ok(!/new THREE\.WebGPURenderer|new WebGPURenderer/.test(src), 'no renderer is made here (openRenderer is the only way)');
    ok(typeof heatRefract === 'function', 'heatRefract is a function');
    // the stand-in material reads the colour once (one texture + sampler) and the depth with textureLoad: the pass binds the same two
    const test = strip(src.slice(src.indexOf('export function heatTestMaterial')));
    eq(test.split('texture(').length - 1, 1, 'the stand-in reads one colour texture:');
  });
}
