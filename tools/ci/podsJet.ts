// ===== 3D-2b-1: the exhaust jet, data and CPU twin (src/game/podJet.ts) =====
// Teil der Modultests von Teil 3 (aufgerufen aus unitPods.ts). Das Modul ist reine Zahlen: eine Tabelle je Antriebsart (`JET_STYLE`), `jetSpec` (Meter aus Antriebsart und Zustand), `JET_SHAPE` (alle
// Beiwerte der Dichteformeln) und die CPU-Zwillinge `jetRadius`, `jetMantle`, `jetCore`, `jetCells`. Das Raymarching in render/exhaust.ts (3D-2b-2) baut seine Knoten aus denselben Zahlen.
// Die Erwartungswerte unten sind **im Test von Hand gerechnet** (nicht aus dem Modul gelesen), sonst waere es ein Selbstvergleich und keine Mutation schluege an.
//  (1) die Tabelle: genau die 24 Antriebsarten, jede Zahl in ihrem Bereich, jede Antriebsart eines Racers ist drin, die Arten unterscheiden sich,
//  (2) `jetSpec`: je Antriebsart waechst die Laenge mit Schub und Boost, die Verengung macht den Austritt schmaler, NaN und Unendlich zaehlen als 0, ein Beispiel auf 1e-12 gepinnt,
//  (3) die Zwillinge: Austrittsradius = r0 genau, Hals und Bauch der Tonne, Mantel, Kern und Zellen gegen die Formel, Null an der Wand und am Ende, Maxima der Zellen an den Vielfachen von `pitch`,
//  (4) die Huelle (`jetHull`), (5) Quelltext-Waechter: kein `three`, kein Browsercode, nichts Zufaelliges,
//  (6) 3D-2b-2: Quelltext-Waechter fuer das Shader-Volumen `render/exhaust.ts` (laeuft in Node nicht): liest `JET_SHAPE` und jedes Feld von `JetSpec`, keine Textur, keine Normale, kein Nebel, additiv, von innen genau einmal.
import { readFileSync } from 'node:fs';
import { PODS } from '../../src/game/data';
import { podLayout } from '../../src/game/podLayouts';
import { JET_SHAPE, JET_STYLE, jetCells, jetCore, jetEdge, jetEnd, jetHull, jetMantle, jetRadius, jetSpec, type JetSpec } from '../../src/game/podJet';
import type { EngineStyle } from '../../src/game/data';
import type { Bench } from './unitPods';

const STYLES = 'turbine long split heavy needle quad ring blade rotor hoop slab cage sunburst talon compressor scythe stack cryofan triad gyre vortex carapace induction axial'.split(' ') as EngineStyle[];
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
const close = (a: number, b: number, tol = 1e-12) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
/** states the game reaches: [throttle, boost, pinch] */
const STATES: [number, number, number][] = [[0, 0, 0], [0.5, 0, 0.2], [1, 0, 0.5], [1, 1, 1], [1.35, 1.35, 1], [0.2, 0, 1]];

export function jetTests({ test, ok, eq }: Bench) {
  test('pods: 3D-2b-1 the jet table has exactly the 24 drive styles, every number in range, and every style a racer uses', () => {
    eq(Object.keys(JET_STYLE).sort(), [...STYLES].sort(), 'styles:');
    for (const s of STYLES) {
      const j = JET_STYLE[s];
      ok(j.len >= 0.5 && j.len <= 2 && j.width >= 0.5 && j.width <= 1.6, `${s}: len ${j.len} width ${j.width}`);
      ok(j.core >= 0.15 && j.core <= 0.55, `${s}: core ${j.core}`); // with boost x1.5 the core stays under endFrom (0.8) of the length
      ok(Number.isInteger(j.cells) && j.cells >= 2 && j.cells <= 12, `${s}: cells ${j.cells}`);
      ok(j.turb >= 0 && j.turb <= 1 && j.tint >= 0.4 && j.tint <= 1, `${s}: turb ${j.turb} tint ${j.tint}`);
    }
    const used = new Set<string>();
    for (const def of PODS) for (const m of podLayout(def).engines) used.add(m.spec.style);
    for (const u of used) ok(u in JET_STYLE, `a racer uses the style "${u}" which has no jet`);
    ok(used.size >= 8, `styles in use: ${used.size}`);
    // the styles differ: no two share length and width (rounded to 0.01), and there are at least 12 different lengths
    const sig = new Set(STYLES.map(s => `${JET_STYLE[s].len.toFixed(2)}|${JET_STYLE[s].width.toFixed(2)}`));
    ok(sig.size >= 20, `distinct length/width pairs: ${sig.size} of 24`);
    ok(new Set(STYLES.map(s => JET_STYLE[s].len.toFixed(2))).size >= 12, 'distinct lengths');
  });

  test('pods: 3D-2b-1 the shape coefficients are the ones the shader will read', () => {
    eq({ ...JET_SHAPE }, { expand: 0.30, barrelDecay: 0.50, mantleQ: 3.2, mantleFade: 1.4, coreQ: 14, cellPow: 5, cellQ: 22, cellDecay: 0.45, cellIn0: 0.3, cellIn1: 1.0, endFrom: 0.8, boundK: 1.6, edgeFrom: 0.8, steps: 32 }, 'JET_SHAPE:');
    ok(Object.isFrozen(JET_SHAPE), 'JET_SHAPE is frozen');
  });

  test('pods: 3D-2b-1 jetSpec: longer with throttle and boost, narrower exit with pinch, a lance is the longest and thinnest, NaN counts as 0', () => {
    const at = (s: EngineStyle, R: number, t: number, b: number, p: number) => jetSpec(s, R, t, b, p);
    for (const s of STYLES) {
      const L = (t: number, b: number) => at(s, 0.4, t, b, 0.3).length;
      ok(L(0, 0) < L(0.5, 0) && L(0.5, 0) < L(1, 0), `${s}: length rises with throttle`);
      ok(L(1, 0) < L(1, 0.5) && L(1, 0.5) < L(1, 1) && L(1, 1) < L(1.35, 1.35), `${s}: length rises with boost`);
      ok(at(s, 0.4, 1, 0, 1).r0 < at(s, 0.4, 1, 0, 0).r0, `${s}: pinch narrows the exit`);
      ok(at(s, 0.4, 1, 0, 0.3).pitch > at(s, 0.4, 0, 0, 0.3).pitch, `${s}: the cells spread with throttle`);
      ok(at(s, 0.4, 1, 1, 0.3).gain > at(s, 0.4, 1, 0, 0.3).gain && at(s, 0.4, 1, 0, 0.3).gain > at(s, 0.4, 0, 0, 0.3).gain, `${s}: brighter with throttle and boost`);
      // every state value acts on the shape on its own (one input at a time, the others held)
      const base = at(s, 0.4, 0.6, 0.3, 0.3);
      ok(at(s, 0.4, 0.6, 0.3, 0.9).cellAmp > base.cellAmp && at(s, 0.4, 0.6, 0.3, 0.9).barrel > base.barrel, `${s}: pinch brightens the cells and deepens the barrel`);
      ok(at(s, 0.4, 0.6, 0.9, 0.3).cellAmp > base.cellAmp && at(s, 0.4, 0.6, 0.9, 0.3).barrel > base.barrel, `${s}: boost brightens the cells and deepens the barrel`);
      ok(at(s, 0.4, 0.6, 0.9, 0.3).pitch > base.pitch && at(s, 0.4, 0.6, 0.9, 0.3).coreLen > base.coreLen, `${s}: boost spreads the cells and lengthens the core`);
      ok(at(s, 0.4, 0.9, 0.3, 0.3).rMax / at(s, 0.4, 0.9, 0.3, 0.3).r0 > base.rMax / base.r0, `${s}: the plume widens more at higher throttle`);
      ok(at(s, 0.4, 0.9, 0.3, 0.3).turb > base.turb && base.turb > at(s, 0.4, 0.1, 0.3, 0.3).turb, `${s}: more turbulence with throttle`);
      ok(at(s, 0.8, 0.6, 0.3, 0.3).length > 1.9 * base.length && at(s, 0.8, 0.6, 0.3, 0.3).r0 > 1.9 * base.r0, `${s}: the plume scales with the nozzle radius`);
      for (const [t, b, p] of STATES) {
        const sp = at(s, 0.4, t, b, p);
        ok(sp.rMax > sp.r0 && sp.bound > sp.rMax && sp.coreLen > 0 && sp.coreLen <= 0.9 * sp.length + 1e-12, `${s} ${t}/${b}/${p}: r0 ${sp.r0} rMax ${sp.rMax} bound ${sp.bound} core ${sp.coreLen}`);
        ok(sp.coreLen <= JET_SHAPE.endFrom * sp.length + 1e-12, `${s} ${t}/${b}/${p}: the core ends before the plume does`);
      }
    }
    // a lance (needle) is the longest and the thinnest of all styles in the same state; the wide fans are wider than a turbine
    for (const [t, b, p] of STATES) {
      const n = at('needle', 0.4, t, b, p);
      for (const s of STYLES) if (s !== 'needle') { const o = at(s, 0.4, t, b, p); ok(n.length > o.length && n.r0 < o.r0, `needle against ${s} at ${t}/${b}/${p}`); }
    }
    for (const s of ['slab', 'blade', 'scythe', 'carapace', 'sunburst'] as EngineStyle[]) ok(at(s, 0.4, 1, 0, 0.3).r0 > 1.25 * at('turbine', 0.4, 1, 0, 0.3).r0, `${s} is a wide fan`);
    ok(STYLES.every(s => at('sunburst', 0.4, 1, 0, 0.3).length <= at(s, 0.4, 1, 0, 0.3).length), 'sunburst is the shortest');
    // garbage in, finite out
    const bad = jetSpec('turbine', NaN, NaN, Infinity, -Infinity);
    for (const [k, v] of Object.entries(bad)) ok(Number.isFinite(v as number), `bad input gives a finite ${k}`);
    const unknown = jetSpec('nonesuch' as EngineStyle, 0.4, 1, 0, 0.3);
    eq(unknown, jetSpec('turbine', 0.4, 1, 0, 0.3), 'an unknown style falls back to the turbine');
    // one example worked out by hand: turbine, exit radius 0.4 m, full throttle, no boost, pinch 0
    const x = jetSpec('turbine', 0.4, 1, 0, 0);
    const want: Record<string, number> = { length: 7.2, r0: 0.36, rMax: 0.648, coreLen: 2.448, pitch: 1.512, cells: 6, cellAmp: 0.35, barrel: 0.04, turb: 0.55, tint: 0.85, gain: 1.05, bound: 0.648 * 1.04 * 1.6 };
    for (const k of Object.keys(want)) ok(close((x as unknown as Record<string, number>)[k], want[k]), `${k}: ${(x as unknown as Record<string, number>)[k]} against ${want[k]}`);
  });

  test('pods: 3D-2b-1 the CPU twins: the exit radius is r0, necks and bellies of the barrel, mantle, core and cells against their formulas', () => {
    const sp = jetSpec('turbine', 0.4, 1, 0, 0) as JetSpec;
    const { length: L, pitch, r0, rMax, barrel } = sp;
    eq(jetRadius(sp, 0), r0, 'radius at the source is exactly r0:');
    const rm = (z: number) => r0 + (rMax - r0) * (1 - Math.exp(-z / (0.30 * L)));
    for (let k = 1; k <= 3; k++) {
      ok(close(jetRadius(sp, k * pitch), rm(k * pitch), 1e-9), `neck ${k}: ${jetRadius(sp, k * pitch)} against ${rm(k * pitch)}`);
      const zb = (k + 0.5) * pitch;
      ok(close(jetRadius(sp, zb), rm(zb) * (1 + barrel * Math.exp(-zb / (0.50 * L))), 1e-9), `belly ${k}`);
      ok(jetRadius(sp, zb) > jetRadius(sp, k * pitch) * 1.005, `belly ${k} is wider than its neck`);
    }
    eq(jetRadius(sp, NaN), r0, 'NaN counts as z = 0:');
    // mantle
    eq(jetMantle(sp, 0, 0), 1, 'mantle on the axis at the source is 1:');
    const z3 = 0.3 * L; // 0.8 L is where the end fade starts; the radius r = R(z) lies inside 0.8 of the hull wall (bound = 1.6 rMax (1 + barrel))
    ok(close(jetMantle(sp, z3, jetRadius(sp, z3)), Math.exp(-3.2) * Math.pow(0.7, 1.4), 1e-12), 'mantle at the plume radius: exp(-3.2) (1 - s)^1.4');
    let prev = 2;
    for (let i = 0; i <= 40; i++) { const m = jetMantle(sp, (i / 40) * L, 0); ok(m <= prev + 1e-12, `mantle falls along the axis (${i})`); prev = m; }
    prev = 2;
    for (let i = 0; i <= 40; i++) { const m = jetMantle(sp, 0.2 * L, (i / 40) * 1.3 * sp.bound); ok(m <= prev + 1e-12, `mantle falls with the radius (${i})`); prev = m; }
    // core: exp(-1) at coreLen on the axis, nearly gone at three core lengths
    ok(close(jetCore(sp, 0, 0), 1), 'core at the source is 1');
    for (const s of STYLES) for (const [t, b, p] of STATES) {
      const q = jetSpec(s, 0.4, t, b, p);
      ok(close(jetCore(q, q.coreLen, 0), Math.exp(-1), 1e-9), `${s} ${t}/${b}/${p}: core at coreLen`);
      ok(3 * q.coreLen >= q.length || jetCore(q, 3 * q.coreLen, 0) < 2e-4, `${s} ${t}/${b}/${p}: core gone at 3 coreLen`);
    }
    // cells: none at the exit, a maximum at every neck, a falling envelope
    eq(jetCells(sp, 0, 0), 0, 'no cell at the source:');
    for (let k = 1; k <= 3; k++) {
      const at = (z: number) => jetCells(sp, z, 0);
      ok(at(k * pitch) > at((k + 0.5) * pitch) && at(k * pitch) > at((k - 0.5) * pitch), `cells peak at ${k} pitch`);
      ok(at(k * pitch) > at((k + 1) * pitch), `the peaks fall (${k})`);
    }
    ok(jetCells(sp, pitch, 0) > 0.05 && jetCells(sp, pitch, 0) <= sp.cellAmp, 'the first cell is visible and not brighter than cellAmp');
    // fine tuning: a cinched, boosted engine has brighter cells than a resting one
    const hard = jetSpec('turbine', 0.4, 1, 1, 1), soft = jetSpec('turbine', 0.4, 1, 0, 0);
    ok(hard.cellAmp > soft.cellAmp && jetCells(hard, hard.pitch, 0) > jetCells(soft, soft.pitch, 0), 'load makes the cells brighter');
  });

  test('pods: 3D-2b-1 the density is 0 at the wall of the hull and at the end of the plume, finite and in range everywhere, for every style and state', () => {
    let n = 0, worst = 0;
    for (const s of STYLES) for (const [t, b, p] of STATES) {
      const sp = jetSpec(s, 0.4, t, b, p);
      for (let i = 0; i <= 24; i++) for (let j = 0; j <= 16; j++) {
        const z = (i / 24) * 1.25 * sp.length, r = (j / 16) * 1.3 * sp.bound;
        for (const d of [jetMantle(sp, z, r), jetCore(sp, z, r), jetCells(sp, z, r)]) {
          ok(Number.isFinite(d) && d >= 0 && d <= 1.2 + 1e-12, `${s} ${t}/${b}/${p} z ${z} r ${r}: ${d}`);
          if (r >= sp.bound) eq(d, 0, `${s}: wall z ${z}`);
          if (z >= sp.length) eq(d, 0, `${s}: end r ${r}`);
          worst = Math.max(worst, d); n++;
        }
      }
      eq(jetEdge(sp, sp.bound), 0, 'edge at the wall:'); eq(jetEdge(sp, 0), 1, 'edge on the axis:');
      eq(jetEnd(sp, sp.length), 0, 'end at the length:'); eq(jetEnd(sp, 0), 1, 'end at the source:');
    }
    ok(n > 10000 && worst <= 1.2, `samples ${n}, largest density ${worst}`);
  });

  test('pods: 3D-2b-1 jetHull: the volume is drawn from the exit plane to the end, nothing when the plume is shorter than the start (a resting engine)', () => {
    for (const s of STYLES) {
      const full = jetSpec(s, 0.3, 1, 0, 0.3), rest = jetSpec(s, 0.3, 0, 0, 0);
      for (const start of [0.93, 1.3, 1.69]) {
        const h = jetHull(full, start);
        ok(h.visible && h.z0 === start && h.z1 === full.length && h.radius === full.bound, `${s}: full throttle at start ${start}`);
        // at rest only a short glow stands behind the exit plane (at most 0.8 m, the lance of the needle the longest), at full throttle at least 2 m
        ok(rest.length - start < 0.8, `${s}: a resting engine shows ${(rest.length - start).toFixed(2)} m behind the exit at start ${start}`);
        ok(full.length - start > 2.0, `${s}: full throttle shows only ${(full.length - start).toFixed(2)} m behind the exit at start ${start}`);
        ok(rest.length - start < 0.25 * (full.length - start), `${s}: rest against full at start ${start}`);
      }
    }
    // a plume that ends before the exit plane draws nothing
    ok(!jetHull({ ...jetSpec('turbine', 0.3, 0, 0, 0), length: 0.5 }, 0.93).visible, 'a plume of 0.5 m with the source 0.93 m inside the nozzle is not drawn');
    ok(jetHull({ ...jetSpec('turbine', 0.3, 0, 0, 0), length: 1.2 }, 0.93).visible, 'a plume of 1.2 m is drawn (0.27 m behind the exit)');
    eq(jetHull(jetSpec('turbine', 0.4, 1, 0, 0), NaN).z0, 0, 'a NaN start counts as 0:');
  });

  test('pods: 3D-2b-1 podJet.ts stays pure: no three.js, no browser code, nothing random', () => {
    const src = strip(readFileSync('src/game/podJet.ts', 'utf8'));
    ok(!/from\s+['"]three|three\/webgpu|\bdocument\.|\bwindow\.|\bnavigator\b/.test(src), 'podJet.ts imports three or browser code');
    ok(!/Math\.random|Date\.now|performance\.now|new Date/.test(src), 'podJet.ts reads the clock or a random number');
    ok(/import type \{ EngineStyle \} from '\.\/data'/.test(src), 'only a type import from data');
    ok(/Record<EngineStyle, JetStyle>/.test(src), 'a new EngineStyle must not compile without a jet');
  });

  // ---- 3D-2b-2: the shader volume (render/exhaust.ts) cannot run in Node (three/webgpu), so the guard reads its source ----
  test('pods: 3D-2b-2 render/exhaust.ts reads JET_SHAPE and every JetSpec field, uses no texture, no normal and no fog, and adds once (BackSide, additive)', () => {
    const src = strip(readFileSync('src/game/render/exhaust.ts', 'utf8'));
    ok(/from '\.\.\/podJet'/.test(src) && /\bJET_SHAPE\b/.test(src), 'exhaust.ts takes its numbers from podJet.ts');
    // every coefficient of the table is read by name (boundK is used by jetSpec, which sets the hull radius); no literal copy of one
    for (const k of Object.keys(JET_SHAPE)) if (k !== 'boundK') ok(new RegExp(`\\bS\\.${k}\\b`).test(src), `the shader reads JET_SHAPE.${k}`);
    // every field of the spec reaches a uniform (a forgotten wire would leave the shader at its default value), the hull radius too
    for (const k of Object.keys(jetSpec('turbine', 0.4, 1, 0, 0))) {
      if (k === 'bound') ok(/u\.bound\.value = hull\.radius/.test(src), 'the hull radius reaches the uniform');
      else ok(new RegExp(`u\\.${k}\\.value = sp\\.${k}\\b`).test(src), `the spec field ${k} reaches its uniform`);
    }
    ok(/u\.start\.value = start/.test(src) && /u\.z1\.value = zLen/.test(src), 'start and the length of the drawn part reach their uniforms');
    // the shape of the pass: no texture (16-texture limit), no normal (naming clash in WebGPU), no fog (additive), drawn from the inside once
    ok(!/\btexture\(|\bnormalWorld\b|\bnormalView\b|\bnormalLocal\b|\bnormalGeometry\b/.test(src), 'no texture and no normal node');
    ok(/material\.fog = false/.test(src) && /THREE\.AdditiveBlending/.test(src) && /THREE\.BackSide/.test(src) && /depthWrite: false/.test(src), 'additive, BackSide, no fog, no depth write');
    ok(/Loop\(steps,/.test(src) && /makeJetVolume\(steps: number = S\.steps\)/.test(src), 'the march has the step count of JET_SHAPE');
    ok(!/Math\.random|Date\.now|performance\.now/.test(src), 'nothing random or clock-based in the volume');
  });
}
