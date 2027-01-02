// ===== 3D-3-3b: der Schalter des Hitzeflimmerns (render/grade.ts, nur der Block heat; render/heat.ts `bind`, `tick`, der Hook auf `camPos`) =====
// Teil der Modultests von Teil 3 (aufgerufen aus unitPods.ts). Plan: docs/verlauf/teil3/3D-3.md, Abschnitt „3D-3-3: Plan der Aufteilung“. Vorgabe bleibt `HEAT.mode` 0 (der alte Block), das Spiel setzt ihn nie (3D-3-5 entscheidet).
// Gehalten wird hier:
//  (1) `HeatField.tick`: nichts gebunden = nichts geschrieben; gebunden = dasselbe wie `update(camera, stamp, strength)`; ein anderer Stempel loescht die Slots; schlechte Staerke gibt 0; der letzte `bind` gewinnt,
//  (2) der Hook: auf `camPos`, Art `render`, gibt nichts zurueck (ein Uniform-Knoten nimmt einen Rueckgabewert als neuen Wert), schreibt beim Aufruf den Frame,
//  (3) `Grade` echt gebaut (in Node): der Konstruktor bindet das Feld an SEINE Kamera, SEINE Uhr und SEINE Staerke (nur mit Linse); `build` laeuft mit Modus 0 und 1 und ohne Tiefe,
//  (4) die Verdrahtung im Quelltext von grade.ts: ein Schalter, der alte Block unveraendert im `else`, `HEAT.mode` nur an einer Stelle gelesen; Game.ts, post.ts und pipeline.ts kennen HEAT nicht; niemand im Spiel setzt den Modus, nur das Harness (`heat=`).
import { readFileSync, readdirSync, statSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { HEAT, HeatField } from '../../src/game/render/heat';
import { Grade } from '../../src/game/render/grade';
import { defaultGfx } from '../../src/game/settings';
import type { Bench } from './unitPods';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const code = (f: string) => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
const strip = (f: string) => code(f).replace(/\s+/g, '');
function walk(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) { const p = `${dir}/${f}`; if (statSync(p).isDirectory()) walk(p, out); else if (/\.ts$/.test(f)) out.push(p); }
  return out;
}
const camAt = (x: number, y: number, z: number) => { const c = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 1000); c.position.set(x, y, z); c.updateMatrixWorld(true); c.updateProjectionMatrix(); return c; };
const O = new THREE.Vector3(1, 1, -2), A = new THREE.Vector3(0, 0, -1);
/** every number a frame writes, as one comparable list */
const dump = (f: HeatField) => [...f.oLen.flatMap((u) => u.value.toArray()), ...f.aRad.flatMap((u) => u.value.toArray()), ...f.wPh.flatMap((u) => u.value.toArray()), ...f.camPos.value.toArray(), ...f.camWorld.value.toArray(), ...f.projInv.value.toArray(), f.near.value, f.far.value, f.strength.value];

export function switchTests({ test, ok, eq }: Bench) {
  test('pods: 3D-3-3b the field writes its own frame: bind + tick is update(camera, stamp, strength), nothing bound writes nothing, another stamp clears the slots, bad strength is 0, the last bind wins', () => {
    const f = new HeatField(), cam = camAt(3, 2, 5);
    f.put(10, 7, O, A, 12, 0.4, 0.8);
    eq(f.tick(), 0, 'nothing bound: tick returns 0:');
    eq([f.oLen[0].value.toArray(), f.wPh[0].value.x, f.camPos.value.toArray()], [[0, 0, 0, 1], 0, [0, 0, 0]], 'and writes nothing (the uniforms keep their start values: a THREE.Vector4 starts with w = 1):');
    let stamp = 10, strength = 0.6;
    f.bind(cam, () => stamp, () => strength);
    eq(f.tick(), 1, 'bound: the one slot of the stamp 10:');
    eq(f.oLen[0].value.toArray(), [1, 1, -2, 12], 'exit and length:');
    eq([f.aRad[0].value.w, f.wPh[0].value.x, f.strength.value], [0.4, 0.8, 0.6], 'radius, weight, strength:');
    eq(f.camPos.value.toArray(), [3, 2, 5], 'the camera position of the bound camera:');
    const g = new HeatField(); g.put(10, 7, O, A, 12, 0.4, 0.8); g.update(cam, 10, 0.6);
    eq(dump(f), dump(g), 'tick writes exactly what update(camera, stamp, strength) writes (every uniform):');
    stamp = 11;
    eq(f.tick(), 0, 'another stamp: the slots of the frame before are gone:');
    eq([f.oLen[0].value.w, f.wPh[0].value.x], [0, 0], 'and their uniforms are zero:');
    stamp = 10; strength = NaN; f.tick();
    eq(f.strength.value, 0, 'a strength that is not a number is 0:');
    strength = -1; f.tick();
    eq(f.strength.value, 0, 'a negative strength is 0:');
    const cam2 = camAt(-4, 0, 9); f.bind(cam2, () => 10, () => 1); f.tick();
    eq(f.camPos.value.toArray(), [-4, 0, 9], 'the last bind wins (one field, the camera of the last pass):');
    eq(f.strength.value, 1, 'and its strength:');
  });

  test('pods: 3D-3-3b the hook sits on camPos (render, not frame), returns nothing, keeps the uniform a vector, and writes the frame when the renderer calls it', () => {
    const f = new HeatField(), node = f.camPos as unknown as { updateType: string; update: (frame: unknown) => unknown; value: THREE.Vector3 };
    eq(node.updateType, 'render', 'once per render of the pass (each view calls its own pass; `frame` would run once for all):');
    ok(typeof node.update === 'function', 'the node has an update function');
    const before = node.value;
    f.bind(camAt(2, 3, 4), () => 5, () => 0.9); f.put(5, 3, O, A, 9, 0.3, 0.7);
    const r = node.update({});
    eq(r, undefined, 'the callback returns nothing (a returned value would replace the uniform):');
    ok(node.value === before && node.value instanceof THREE.Vector3, 'the uniform is still the same Vector3');
    eq(node.value.toArray(), [2, 3, 4], 'the camera position was written by the hook:');
    eq([f.oLen[0].value.w, f.wPh[0].value.x, f.strength.value], [9, 0.7, 0.9], 'the frame was written (length, weight, strength):');
    const other = new HeatField();
    eq([other.oLen[0].value.toArray(), other.wPh[0].value.x], [[0, 0, 0, 1], 0], 'a field of its own is not touched by the hook of another:');
    const other2 = (other.camPos as unknown as { update: (f: unknown) => unknown }).update({});
    eq(other2, undefined, 'an unbound field: the hook does nothing and returns nothing:');
  });

  test('pods: 3D-3-3b Grade built for real: the constructor binds the field to ITS camera, clock and strength (with the lens only); build runs with mode 0, mode 1 and without a depth texture', () => {
    const cam = camAt(7, 8, 9), gfx = { ...defaultGfx(), lensFx: true };
    const g = new Grade(cam, gfx, {}, true);
    const field = HEAT as unknown as { cam: unknown; stampOf: unknown; strengthOf: unknown };
    ok(field.cam === cam, 'HEAT is bound to the camera of the Grade:');
    g.cine.uniforms.time.value = 42; g.heat!.strength.value = 0.25;
    HEAT.put(42, 5, O, A, 10, 0.5, 0.9);
    eq(HEAT.tick(), 1, 'its clock stamps the frame (the slot put with the same time is found):');
    eq(HEAT.strength.value, 0.25, 'its strength (the one the game smooths) is the strength of the frame:');
    eq(HEAT.camPos.value.toArray(), [7, 8, 9], 'its camera is the camera of the frame:');
    g.cine.uniforms.time.value = 43;
    eq(HEAT.tick(), 0, 'a later clock: the slot of the time before is gone:');
    // build: a node comes out in every mode (the TSL function runs here, in node, as in podsHeat.ts)
    const src = TSL.texture(new THREE.Texture()), depth = new THREE.DepthTexture(4, 4), solar = TSL.float(1);
    const was = HEAT.mode;
    try {
      for (const mode of [0, 1]) {
        HEAT.mode = mode;
        const gm = new Grade(camAt(0, 0, 0), gfx, {}, true);
        ok(gm.build(src, depth, solar)?.isNode === true, `build with HEAT.mode ${mode} and a depth texture gives a node`);
        const gn = new Grade(camAt(0, 0, 0), gfx, {}, false);
        ok(gn.build(src, null, solar)?.isNode === true, `build with HEAT.mode ${mode} and NO depth texture gives a node (mode 1 falls back to the old block):`);
      }
    } finally { HEAT.mode = was; (HEAT as unknown as { cam: unknown }).cam = null; }
    const off = new Grade(camAt(1, 1, 1), { ...gfx, lensFx: false }, {}, true);
    eq(off.heat, null, 'without the lens there is no old haze either:');
    ok(field.cam === null, 'the test unbound the field again (no camera of a fake Grade stays in the game field):');
  });

  test('pods: 3D-3-3b the wiring in the source: one switch in grade.ts (mode and depth), the old block untouched in the else branch, HEAT.mode read in one place, only the harness sets it; Game.ts, post.ts and pipeline.ts do not know HEAT', () => {
    const gr = strip('src/game/render/grade.ts');
    ok(gr.includes("import{HEAT,heatRefract}from'./heat';"), 'grade.ts imports the field and the shader function');
    eq(gr.split('if(lensOn&&HEAT.mode&&depthTex){').length - 1, 1, 'the switch: the lens on, the mode 1 AND a depth texture (else the old block):');
    ok(gr.includes('uvS=heatRefract(uvv,uvS,depthTex,u.time,aspectU);}elseif(lensOn){'), 'the volume takes the pixel, the scene depth and the game time; the old block is the else branch');
    eq(gr.split('HEAT.mode').length - 1, 1, 'HEAT.mode is read in exactly one place (at build time):');
    for (const k of ['heatP.forEach((hp,i)=>{', 'constamt=clamp(weight,0,1.18).mul(heatS);', 'refracted.addAssign(wob.add(vec2(roll,roll.mul(0.32)).mul(0.51)).div(asp2).mul(amt).mul(0.0018));', 'uvS=clamp(refracted,vec2(0.001),vec2(0.999));', 'If(hp.w.greaterThan(0),()=>{']) eq(gr.split(k).length - 1, 1, `the old block is whole: ${k.slice(0, 40)}`);
    ok(gr.includes('if(this.lensOn)HEAT.bind(camera,()=>this.cine.uniforms.time.value,()=>this.heat?.strength.value??0);'), 'the constructor binds the field (lens only, the clock of this Grade, the strength the game smooths)');
    for (const f of ['src/game/Game.ts', 'src/game/post.ts', 'src/game/render/pipeline.ts']) ok(!/HEAT|render\/heat/.test(strip(f)), `${f} does not know the heat field`);
    const setters = walk('src').filter((f) => /HEAT\.mode\s*=[^=]/.test(code(f)));
    eq(setters, [], 'nobody in the game sets HEAT.mode (3D-3-5 decides):');
    ok(/if\(qs\.get\('heat'\)\)HEAT\.mode=qs\.get\('heat'\)==='1'\?1:0;/.test(strip('tools/harness/game.ts')), 'the harness takes heat=0|1');
    ok(strip('tools/harness/game.ts').includes("if(qs.get('hz'))") && strip('tools/harness/game.ts').includes("heatHaze=+qs.get('hz')!;"), 'and hz=<n> (gfx.heatHaze; 0 keeps the strength exactly 0)');
    ok(strip('tools/harness/game.ts').includes('(globalThisas{__HEAT?:unknown}).__HEAT=HEAT;'), 'and hands the field out as globalThis.__HEAT (the A1 probe reads mode and slots from it; found by mutation W04 in the first run of mut3d33b.py)');
    eq(HEAT.mode, 0, 'the default of the game field is 0 (the old haze):');
    const heat = strip('src/game/render/heat.ts');
    ok(heat.includes('this.camPos.onRenderUpdate(()=>{this.tick();});'), 'heat.ts: the hook is set in the constructor, on camPos, as a render update');
    ok(heat.includes('returnthis.update(this.cam,this.stampOf(),this.strengthOf());'), 'heat.ts: tick is update(camera, stamp, strength)');
  });
}
