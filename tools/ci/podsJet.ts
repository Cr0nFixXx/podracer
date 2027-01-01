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
import { JET_CAP, JET_LEN_PER_R, JET_SHAPE, JET_STYLE, jetBeyondSkip, jetCells, jetCore, jetDamaged, jetEdge, jetEnd, jetHull, jetMantle, jetRadius, jetSkipped, jetSpec, jetSteps, newJetDamage, newJetSpec, type JetSpec } from '../../src/game/podJet';
import type { EngineStyle } from '../../src/game/data';
import { PRESETS, defaultGfx, sanitizeGfx, GFX_REV } from '../../src/game/settings';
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
    // 3D-2b-3-1: the look of the plume at thrust 1 (soft lens-shaped cells instead of beads, a denser tail): mantleFade 1.4 -> 1.0, cellPow 5 -> 1.2, cellQ 22 -> 11, cellDecay 0.45 -> 0.8
    eq({ ...JET_SHAPE }, { expand: 0.30, barrelDecay: 0.50, mantleQ: 3.2, mantleFade: 1.0, coreQ: 14, cellPow: 1.2, cellQ: 11, cellDecay: 0.8, cellIn0: 0.3, cellIn1: 1.0, endFrom: 0.8, boundK: 1.6, edgeFrom: 0.8, steps: 32, stepsMin: 4, radStep: 0.36, axStep: 0.17, skipK: 2.4 }, 'JET_SHAPE:'); // 3D-2b-3-4d: stepsMin, radStep and axStep are the step spacing (see the test of jetSteps); 3D-2b-3-4e: skipK is the radius beyond which a sample is skipped (see jetBeyondSkip)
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
      // below the knee of the length cap (10 m since I54-L) the length is linear in the nozzle radius; above it it still grows, only more slowly (3D-2b-3-1). The exit radius is linear everywhere.
      ok(close(at(s, 0.1, 0.6, 0.3, 0.3).length * 2, at(s, 0.2, 0.6, 0.3, 0.3).length, 1e-9) && at(s, 0.8, 0.6, 0.3, 0.3).length > base.length, `${s}: the length scales with the nozzle radius (linear below the cap)`);
      ok(at(s, 0.8, 0.6, 0.3, 0.3).r0 > 1.9 * base.r0, `${s}: the exit radius scales with the nozzle radius`);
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
    const want: Record<string, number> = { length: 7.2, r0: 0.36, rMax: 0.648, coreLen: 2.448, pitch: 1.512, cells: 6, cellAmp: 0.22, barrel: 0.08, turb: 0.55, tint: 0.85, gain: 1.35, bound: 0.648 * 1.08 * 1.6 }; // 3D-2b-3-1: pinch 0 -> cellAmp 0.22, barrel 0.08; thrust 1 -> gain 0.75 + 0.6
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
    ok(close(jetMantle(sp, z3, jetRadius(sp, z3)), Math.exp(-3.2) * 0.7, 1e-12), 'mantle at the plume radius: exp(-3.2) (1 - s)^1.0 (s = 0.3)');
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

  test('pods: 3D-2b-3-1 the look at thrust 1: lens-shaped cells about half a pitch wide (no beads), wide enough across the axis, a chain of cells, a dense tail, bright enough', () => {
    // The numbers come from the Bildprobe of 3D-2b-2 (beads a quarter of a pitch long, a faint short plume at thrust 1); the bounds are worked out here, not read from the module.
    for (const s of STYLES) {
      const sp = jetSpec(s, 0.4, 1, 0, 0.5), P = sp.pitch;
      const kmax = Math.min(sp.cells, Math.floor((0.7 * sp.length) / P)); // the cells that lie inside 70 % of the plume (the end fade starts at 80 %)
      ok(kmax >= 2, `${s}: only ${kmax} cells fit into 70 % of the plume (pitch ${P.toFixed(2)}, length ${sp.length.toFixed(2)})`);
      const peak = (k: number) => { let m = 0; for (let i = -20; i <= 20; i++) m = Math.max(m, jetCells(sp, k * P + (i / 200) * P, 0)); return m; };
      for (let k = 1; k <= Math.min(kmax, 3); k++) {
        // full width at half height along the axis, in pitches (the beads of 3D-2b-2 were 0.24)
        const half = peak(k) / 2, N = 1000; let w = 0;
        for (let i = 0; i < N; i++) if (jetCells(sp, (k - 0.5 + (i + 0.5) / N) * P, 0) >= half) w += 1 / N;
        ok(w >= 0.34 && w <= 0.58, `${s} cell ${k}: ${w.toFixed(3)} pitches wide at half height`);
        // across the axis: at 0.3 of the local plume radius a cell keeps at least 30 % of its axis value (beads: 14 %)
        ok(jetCells(sp, k * P, 0.3 * jetRadius(sp, k * P)) >= 0.30 * jetCells(sp, k * P, 0), `${s} cell ${k}: too narrow across the axis`);
      }
      ok(peak(kmax) >= 0.28 * peak(1), `${s}: the chain fades too fast: the last cell has ${(peak(kmax) / peak(1)).toFixed(2)} of the first`);
      // the tail: on the axis at 60 % of the length the mantle keeps at least 35 % of its source value (the fade 1.4 of 3D-2b-2 gave 28 %)
      ok(jetMantle(sp, 0.6 * sp.length, 0) >= 0.35, `${s}: the tail is too thin: ${jetMantle(sp, 0.6 * sp.length, 0).toFixed(3)}`);
      // bright enough at thrust 1 (3D-2b-2: 1.05)
      ok(sp.gain >= 1.3, `${s}: gain ${sp.gain}`);
    }
    // Blow-out is NOT guarded here: it depends on the shader weights (2.4, 5, 6), the gain and the tone mapping, so it is measured in the picture (eval_jet.py: at most 0.5 % of the pixels at 250 or more).
    for (const s of STYLES) ok(jetSpec(s, 0.4, 1.35, 1.35, 1).cellAmp <= 1, `${s}: cellAmp stays within 1 in the strongest state`);
  });

  test('pods: 3D-2b-3-1 / I54-L the nominal length is capped softly: linear up to 10 m, smooth at the knee, never above 15 m, a Manta-sized nozzle gets 14.6 m instead of 22.3 m', () => {
    eq({ ...JET_CAP }, { knee: 10, max: 15 }, 'JET_CAP:');
    eq(JET_LEN_PER_R, 18, 'JET_LEN_PER_R (I54-L: issue #54 "a bit too long", was 21 since 3D-2b-3-1, 18 before):');
    ok(Object.isFrozen(JET_CAP), 'JET_CAP is frozen');
    // by hand: slab (len 1.05), nozzle radius 1.18 m (the Manta), thrust 1: 18 * 1.18 * 1.05 = 22.302 m raw; 10 + 5 (1 - exp(-(22.302 - 10) / 5)) = 14.573 m (3D-2b-3-0b measured 22.3 m with the old law, 17.42 m with 21 per metre)
    const manta = jetSpec('slab', 1.18, 1, 0, 0.3);
    ok(Math.abs(manta.length - 14.573) < 0.001, `a Manta-sized nozzle at thrust 1: ${manta.length}`);
    // below the knee nothing changes: a turbine at 0.5 m radius, thrust 1: 18 * 0.5 = 9 m
    ok(close(jetSpec('turbine', 0.5, 1, 0, 0).length, 9, 1e-12), 'linear below the knee');
    // smooth at the knee: 10.18 m raw (0.01 m more radius) gives a slope of 0.982 just above the knee (a kink would give 0.5 or less)
    const k0 = jetSpec('turbine', 10 / 18, 1, 0, 0).length, k1 = jetSpec('turbine', 10 / 18 + 0.01, 1, 0, 0).length, slope = (k1 - k0) / (18 * 0.01);
    ok(close(k0, 10, 1e-12) && slope > 0.97 && slope <= 1, `the cap is C1 at the knee: slope ${slope.toFixed(4)}`);
    // never above max, for every style, every state and every nozzle radius the module accepts
    for (const s of STYLES) for (const [t, b, p] of STATES) for (const R of [0.05, 0.4, 1.2, 3]) { const L = jetSpec(s, R, t, b, p).length; ok(L > 0 && L <= JET_CAP.max, `${s} ${t}/${b}/${p} R ${R}: length ${L}`); }
    // the cap keeps the order: a larger nozzle still gives a longer plume (the strongest state, where the cap bites most)
    for (const s of STYLES) ok(jetSpec(s, 1.2, 1, 1, 1).length < jetSpec(s, 3, 1, 1, 1).length && jetSpec(s, 0.6, 1, 1, 1).length < jetSpec(s, 1.2, 1, 1, 1).length, `${s}: the order of the radii is kept`);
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
    ok(/Loop\(steps,/.test(src) && /makeJetVolume\(steps: number = S\.steps(,|\))/.test(src), 'the march has the step count of JET_SHAPE');
    ok(!/Math\.random|Date\.now|performance\.now/.test(src), 'nothing random or clock-based in the volume');
  });

  // ---- 3D-2b-3-2: the cut with the ground (scene depth) ----
  test('pods: 3D-2b-3-2 render/exhaust.ts: with `depth` the march ends at the scene depth (one texture, only in that branch, no depth test), without it nothing changes', () => {
    const src = strip(readFileSync('src/game/render/exhaust.ts', 'utf8'));
    ok(/opts: \{ depth\?: boolean; depthNode\?: N \} = \{\}/.test(src) && /const withDepth = !!opts\.depth/.test(src), 'the option exists and is off by default (the old way: hull wall and depth test)');
    ok(/material\.depthTest = !withDepth/.test(src), 'with depth the material does not depth-test (the shader does the occlusion per pixel), without it it does');
    eq((src.match(/viewportDepthTexture\(\)/g) ?? []).length, 1, 'exactly one read of the scene depth:');
    const branch = src.slice(src.indexOf('if (withDepth) {'));
    ok(src.includes('if (withDepth) {') && /^if \(withDepth\) \{[^}]*viewportDepthTexture\(\)/.test(branch), 'the depth read sits inside the `if (withDepth)` branch (a volume without depth builds no texture)');
    ok(/perspectiveDepthToViewZ\(opts\.depthNode \?\? viewportDepthTexture\(\), cameraNear, cameraFar\)/.test(src), 'the depth becomes a view-space z with the camera planes (the pattern of the soft particles); a node passed in (podJets.ts: one for all engines of a pod) is used, only without it the volume makes its own copy');
    ok(/tHull = length\(positionWorld\.sub\(cameraPosition\)\)/.test(src), 'the distance to the hull fragment along the view ray');
    ok(/tExit = min\(tExit, tHull\.mul\(sceneZ\.div\(positionView\.z\)\)\)/.test(src), 'the ray ends at the nearer of hull and scene: t(scene) = t(hull) * viewZ(scene) / viewZ(hull), both negative');
    ok(/readonly depth: boolean/.test(src) && /mesh, steps, depth: withDepth/.test(src), 'the volume reports which way it was built');
    ok(!/\btexture\(/.test(src), 'still no `texture(` call: the scene depth is the only texture of the module');
  });

  // ---- 3D-2b-3-3a: the module that owns the jets of a pod (player's pod, off in the game) ----
  test('pods: 3D-2b-3-3a podJets.ts: off by default and idle while off, per engine one volume placed from exhaustWorld, the layout and the drive, cones hidden after pod.update from engineOut, one shared depth node, scene root', () => {
    const src = strip(readFileSync('src/game/podJets.ts', 'utf8'));
    ok(/^\s*enabled = false;/m.test(src), 'off by default (the field itself: `this.enabled = false` in dispose does not count)');
    ok(/update\(clock: number, throttle: number, boost: number, shown = true\) \{\s*if \(!this\.enabled\) return;/.test(src), 'while off, update returns before it touches anything (the picture of the old tree; 3D-2b-3-4a: `shown` is the fourth parameter, the off check stays first)');
    ok(/pod\.exhaustWorld\(j\.engine, clock, i\.exit, i\.axis, 0\)/.test(src), 'exit and axis come from exhaustWorld, the one point of the particles, the nozzle light and the jet (3D-2a)');
    ok(/podLayout\(def\)/.test(src) && /layout\.engines\[engine\]\.spec\.style/.test(src), 'the style of each engine comes from the layout');
    ok(/pod\.drive\.bank\(j\.side\)\.pinch/.test(src), 'the pinch comes from the drive bank of the engine\'s side');
    ok(/jetSpec\(i\.style as Parameters<typeof jetSpec>\[0\], i\.radius, throttle, boost, pod\.drive\.bank\(j\.side\)\.pinch, i\.spec\)/.test(src), 'the spec is built from style, nominal radius, throttle, boost and pinch (into the engine\'s own object)');
    ok(/j\.vol\.set\(i\.exit, i\.axis, i\.spec, i\.start, this\.color, Math\.min\(1, 0\.35 \* throttle \+ 0\.65 \* boost\), clock\)/.test(src), 'the volume gets point, axis, spec, source distance, colour, heat and clock');
    ok(/start: jet\.start, radius: jet\.radius/.test(src) && /const jet = pod\.exhaustJet\[engine\];/.test(src), 'radius and source distance come from `exhaustJet`, measured when the pod was built (a rival has no cone to measure)');
    // the order of the calls must not matter for a lost engine: engineOut is read, the cones' own `visible` never
    eq((src.match(/\.visible\b(?!\s*=[^=])/g) ?? []).length, 0, 'every use of `.visible` is an assignment (nothing reads the cones\' visibility):');
    ok(/for \(const m of j\.cones\) m\.visible = false;/.test(src) && /if \(!near \|\| pod\.engineOut\[j\.engine\]\) \{ j\.vol\.mesh\.visible = false; continue; \}/.test(src), 'while on, the cones step aside and a flamed-out engine shows neither');
    eq((src.match(/m\.visible = !this\.pod\.engineOut\[j\.engine\]/g) ?? []).length, 2, 'switching off and dispose give the cones back as far as their engine lives:');
    ok(/vol\.mesh\.visible = false;\s*this\.jets\.push\(/.test(src), 'a new volume is hidden until the first update has placed it');
    eq((src.match(/viewportDepthTexture\(\)/g) ?? []).length, 1, 'exactly one depth node per pod:');
    ok(/opts\.depth \? \(opts\.depthNode \?\? TSL\.viewportDepthTexture\(\)\) : undefined/.test(src) && /makeJetVolume\(undefined, \{ depth: !!opts\.depth, depthNode: this\.depthNode \}\)/.test(src), 'the node exists only with depth and every volume of the pod gets the same one');
    ok(/attach\(parent: THREE\.Object3D\) \{ this\.parent = parent; for \(const j of this\.jets\) parent\.add\(j\.vol\.mesh\); \}/.test(src) && !/\bgroup\.add\b|pod\.group/.test(src), 'the volumes hang on the parent given (the scene root), never in the pod\'s group');
    ok(/if \(!jet\) continue;/.test(src), 'an engine without measured jet data gets no jet');
    ok(/const near = pod\.nearStage\(\);/.test(src) && /if \(!near \|\| pod\.engineOut\[j\.engine\]\) \{ j\.vol\.mesh\.visible = false; continue; \}/.test(src), 'the jets show only while the near stage is shown (they hang on the scene root, not in the near group) and not for a flamed-out engine');
    ok(/for \(const m of pod\.plumes\) m\.visible = false;/.test(src), 'while on, a rival\'s merged flame nets are hidden');
    eq((src.match(/for \(const m of this\.pod\.plumes\) m\.visible = true;/g) ?? []).length, 2, 'switching off and dispose give the nets back:');
    const upd = src.slice(src.indexOf('update(clock'), src.indexOf('dispose()'));
    ok(upd.length > 200 && !/\bnew\b/.test(upd), 'update allocates nothing (it runs every frame)');
    ok(!/\btexture\(|\bnormalWorld\b|\bnormalView\b/.test(src), 'no texture and no normal node: the shared depth node is the only texture, and only in the volume\'s depth branch');
    ok(!/Math\.random|Date\.now|performance\.now/.test(src), 'nothing random or clock-based');
  });

  test('pods: 3D-2b-3-3a podModel.ts lists the flame cones in PodVisual (hero: the array its update loop scales, rival near stage: empty) and the harness uses the module', () => {
    const pm = strip(readFileSync('src/game/podModel.ts', 'utf8'));
    ok(/export interface PodFlame \{ m: THREE\.Mesh; side: number; engine: number; core: boolean \}/.test(pm), 'PodFlame has the four fields the module reads');
    ok(/engineOut: boolean\[\];\s*flames: PodFlame\[\];/.test(pm), 'PodVisual lists them next to engineOut');
    ok(/exhaustWorld, flames, exhaustJet: A\.exhaustJet, plumes: \[\], nearStage: \(\) => true, eye: A\.eye, cockpitFrame: ckGrp/.test(pm), 'the hero returns the very array `update` scales and shows, the jet data, no nets and always the near stage');
    ok(/exhaustWorld, flames: \[\], exhaustJet: A\.exhaustJet, plumes: plumes\.map\(p => p\.m\), nearStage: \(\) => nearGrp\.visible, eye: A\.eye, hood: A\.hood/.test(pm), 'a rival has no cone meshes, but the jet data, its nets (one per bank) and the near-stage query (3D-2b-3-3b-1)');
    ok(/exhaustJet: \{ radius: number; start: number \}\[\];\s*plumes: THREE\.Mesh\[\];\s*nearStage: \(\) => boolean;/.test(pm), 'PodVisual declares the three fields');
    const as = strip(readFileSync('src/game/podAssembly.ts', 'utf8'));
    ok(/function jetFrom\(eg:/.test(as) && /Math\.max\(bb\.max\.x, bb\.max\.y\)/.test(as) && /Math\.abs\(eg\.exhaustZ - eg\.flameZ\)/.test(as), 'radius = widest extent of the flame cone, start = |exhaustZ - flameZ|');
    ok(/exhaustLocal\.push\(new THREE\.Vector3\(em\.x, em\.y, em\.z \+ eg\.exhaustZ\)\); exhaustJet\.push\(jetFrom\(eg\)\);/.test(as) && /exhaustLocal, exhaustJet, eye, hood \}/.test(as), 'one entry per engine, in the order of exhaustLocal, for hero and rival (one base)');
    const h = strip(readFileSync('tools/harness/pods.ts', 'utf8'));
    ok(/new PodJets\(p, PODS\[idx\], \{ depth: o\.jetDepth \?\? !!o\.ground, engines: o\.jetAll \? undefined : \[0\] \}\)/.test(h), 'the harness builds the jets with the module: the first engine by default, all with jetAll');
    ok(/jets\.attach\(scene\); jets\.setEnabled\(true\); jets\.update\(clock, o\.throttle \?\? 1, o\.boost \? 1 : 0\)/.test(h), 'attach, switch on, one update');
    const aj = h.slice(h.indexOf('function attachJet'), h.indexOf('win.show = '));
    ok(aj.length > 300 && !/makeJetVolume|uPhase|flames\.sort|getWorldPosition/.test(aj), 'attachJet no longer searches for the cones or builds a volume by hand');
    ok(!/import \{[^}]*makeJetVolume/.test(h), 'the harness does not import the volume factory any more');
    const g = strip(readFileSync('src/game/Game.ts', 'utf8'));
    ok(/if \(this\.profile\.gfx\.podJets\) \{ const pj = new PodJets\(/.test(g) && (g.match(/new PodJets\(/g) ?? []).length === 1, 'the game knows the module only behind the switch `gfx.podJets` (3D-2b-3-4a, tested there; off in every level until 3D-2b-3-3c)');
  });

  // ---- 3D-2b-3-3b-2: the damage look of the jets (the old flames sputter and weaken; the jets must do the same before they are switched on) ----
  test('pods: 3D-2b-3-3b-2 jetDamaged: 1 and 1 leave the spec untouched, length and core scale with the length share, the gain with the glow share, widths stay, out of range clamps, NaN counts as 1', () => {
    const WIDTHS = ['r0', 'rMax', 'pitch', 'cells', 'cellAmp', 'barrel', 'turb', 'tint', 'bound'] as const;
    for (const s of STYLES) for (const [thr, bst, pn] of STATES) {
      const base = jetSpec(s, 0.55, thr, bst, pn), ref = { ...base };
      const same = jetDamaged(jetSpec(s, 0.55, thr, bst, pn), 1, 1);
      eq({ ...same }, ref, `${s} ${thr}/${bst}/${pn}: 1 and 1 change nothing, bit for bit`);
      const d = jetDamaged(jetSpec(s, 0.55, thr, bst, pn), 0.5, 0.25); // 0.5 and 0.25 are exact in binary: the products are exact
      ok(d.length === ref.length * 0.5 && d.coreLen === ref.coreLen * 0.5, `${s}: length and core halve together (${d.length} of ${ref.length}, core ${d.coreLen} of ${ref.coreLen})`);
      ok(d.gain === ref.gain * 0.25, `${s}: the gain follows the glow share, not the length share (${d.gain} of ${ref.gain})`);
      for (const k of WIDTHS) ok(d[k] === ref[k], `${s}: ${k} stays (the old cone scaled only along its axis)`);
      ok(d.coreLen <= 0.9 * d.length + 1e-12, `${s}: the core stays inside the plume (3D-2b-1 keeps it under 90 % of the length)`);
    }
    const a = jetSpec('turbine', 0.5, 1, 0, 0.2), L = a.length, G = a.gain;
    const o = jetDamaged({ ...a }, 7, -3); // above 1 counts as 1, below 0 as 0
    ok(o.length === L && o.gain === 0, `out of range clamps (length share 7 -> 1, glow share -3 -> 0): ${o.length} of ${L}, gain ${o.gain}`);
    const n = jetDamaged({ ...a }, NaN, Infinity), m = jetDamaged({ ...a }, -Infinity, NaN);
    ok(n.length === L && n.gain === G && m.length === L && m.gain === G, 'NaN and infinity count as 1: a broken damage value must not make the jet disappear (unlike jetSpec, where they count as 0)');
    const sp = jetSpec('turbine', 0.5, 1, 0, 0.2);
    ok(jetDamaged(sp, 0.3, 0.3) === sp, 'it works in place and returns the spec it was given');
    // a plume that sputters down to 0.35 of its length is shorter than the old start at rest and then draws nothing; at 1 it is drawn
    ok(jetHull(jetDamaged(jetSpec('turbine', 0.5, 0, 0, 0), 0.35, 1), 1.2).visible === false && jetHull(jetSpec('turbine', 0.5, 0, 0, 0), 1.2).visible === true, 'a sputtering plume at rest can fall short of the exit plane (hidden), the undamaged one is drawn');
    // more damage never makes it longer or brighter
    let pl = Infinity, pg = Infinity;
    for (const k of [1, 0.8, 0.55, 0.35, 0.1, 0]) { const q = jetDamaged(jetSpec('turbine', 0.5, 1, 0, 0.2), k, k); ok(q.length <= pl && q.gain <= pg, `monotone at ${k}`); pl = q.length; pg = q.gain; }
    const d1 = newJetDamage(), d2 = newJetDamage();
    eq(d1, { length: [1, 1], glow: [1, 1] }, 'undamaged is 1 on both sides');
    d1.length[0] = 0.4; d1.glow[1] = 0.2;
    eq(d2, { length: [1, 1], glow: [1, 1] }, 'every pod gets its own arrays (no shared state between pods)');
  });

  test('pods: 3D-2b-3-3b-2 the damage look is wired: pod.update writes the factors of the old flames per side (hero sp, rival sputter and weakening), podJets.ts applies them after jetSpec', () => {
    const pm = strip(readFileSync('src/game/podModel.ts', 'utf8'));
    ok(/import \{ newJetDamage, type JetDamage \} from '\.\/podJet';/.test(pm), 'podModel.ts takes the type and the factory from the pure module');
    ok(/nearStage: \(\) => boolean;\s*jetDamage: JetDamage;/.test(pm), 'PodVisual declares the field right after nearStage');
    ok((pm.match(/const jetDamage = newJetDamage\(\);/g) ?? []).length === 2, 'hero and rival builder each own one (no shared state)');
    ok((pm.match(/return \{ group, body, engines, drive, lamps, jetDamage, smoke:/g) ?? []).length === 2, 'both builders return it (at the start of the return: the older guards pin its end and the middle)');
    ok(/const spR = [^;]+;\s*jetDamage\.length\[0\] = jetDamage\.glow\[0\] = spL; jetDamage\.length\[1\] = jetDamage\.glow\[1\] = spR;/.test(pm), 'hero: both numbers per side are exactly the cone scale `sp` (spL, spR), written in the same frame');
    ok(/const weak = hp < 0\.35 \? 0\.55 \+ 0\.45 \* hp \/ 0\.35 : 1;/.test(pm) && /m\.userData\.power = \(0\.48 \+ 0\.38 \* bank\.throttle \+ 0\.34 \* bank\.boost\) \* weak \* sputter;/.test(pm) && /m\.userData\.reach = bank\.length \* sputter;/.test(pm), 'rival: the nets keep their formulas (power = throttle part x weakening x sputter, reach = length x sputter), the weakening is named once');
    ok(/jetDamage\.length\[side < 0 \? 0 : 1\] = sputter; jetDamage\.glow\[side < 0 \? 0 : 1\] = weak \* sputter;/.test(pm), 'rival: length share = sputter, glow share = weakening x sputter, per side, without throttle and boost (the jet has its own)');
    const jx = strip(readFileSync('src/game/podJets.ts', 'utf8'));
    ok(/import \{ jetDamaged, jetSpec, newJetSpec, type JetSpec \} from '\.\/podJet';/.test(jx), 'podJets.ts imports the pure function');
    ok(/jetSpec\([^;]*i\.spec\);\s*jetDamaged\(i\.spec, pod\.jetDamage\.length\[j\.side < 0 \? 0 : 1\], pod\.jetDamage\.glow\[j\.side < 0 \? 0 : 1\]\);\s*j\.vol\.set\(/.test(jx), 'after jetSpec and before the volume takes the spec: this side\'s length share and glow share (index 0 = left like the writer, `side < 0`)');
    ok(!/jetDamage\.(length|glow)\[[^\]]*\]\s*=[^=]/.test(jx), 'the module only reads the damage look, pod.update owns it');
  });
  test('pods: 3D-2b-3-4a the jets switch: `podJets` is one number per level (low 0, medium 1, high / ultra / extreme 2; 3D-2b-3-3c-1 switched it on), the sanitizer always writes it with the level as fallback, Game.ts only calls (create after buildPodModel, update after pod.update, hide with the group, show once at warm-up, dispose), a hidden group hides the volumes, the harness takes jets=', () => {
    const jx = strip(readFileSync('src/game/podJets.ts', 'utf8'));
    ok(/update\(clock: number, throttle: number, boost: number, shown = true\) \{\s*if \(!this\.enabled\) return;\s*if \(!shown\) \{ for \(const j of this\.jets\) j\.vol\.mesh\.visible = false; return; \}/.test(jx), 'PodJets.update: `shown` defaults to true, false hides every volume and returns before anything is placed (the cones and nets are the hidden group\'s business)');
    const st = strip(readFileSync('src/game/settings.ts', 'utf8'));
    ok(/podJets\?: number;/.test(st), 'GfxSettings declares the optional field');
    ok(/podJets: clampInt\(o\.podJets, 0, 2, \(PRESETS as Record<string, \{ podJets\?: number \} \| undefined>\)\[String\(o\.preset\)\]\?\.podJets \?\? d\.podJets \?\? 0\),/.test(st) && !/\.\.\.\(o\.podJets === undefined/.test(st), 'the sanitizer clamps it to 0 ... 2, always writes the key, and a profile without it takes the value of its level (pattern of surfaceSim; the profile test compares the key sets of the preset and the loaded profile)');
    eq((Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map(k => [k, PRESETS[k].podJets]), [['low', 0], ['medium', 1], ['high', 2], ['ultra', 2], ['extreme', 2]], 'every level carries its number (the old flames on low, the jet without depth on medium, with the scene depth from high on):');
    ok((st.match(/podJets: \d, /g) ?? []).length === 5, 'exactly the five preset lines carry the number (one per level)');
    eq(GFX_REV, 6, 'GFX_REV is unchanged: the fallback over the level needs no revision (only whoever merges raises it)');
    const gm = strip(readFileSync('src/game/Game.ts', 'utf8'));
    ok(/import \{ PodJets \} from '\.\/podJets';/.test(gm), 'Game.ts imports the module');
    ok(/private jets = new Map<ReturnType<typeof buildPodModel>, PodJets>\(\);/.test(gm), 'one PodJets per model, keyed by the visual');
    ok(/this\.scene\.add\(vis\.group\);\s*if \(this\.profile\.gfx\.podJets\) \{ const pj = new PodJets\(vis, e\.def, \{ depth: this\.profile\.gfx\.podJets === 2 \}\); pj\.attach\(this\.scene\); pj\.setEnabled\(true\); this\.jets\.set\(vis, pj\); \}/.test(gm), 'created right after the model joins the scene, only when the switch is on, depth only for 2, attached to the scene root');
    ok(/if \(!v\.group\.visible\) this\.jets\.get\(v\)\?\.update\(this\.clock, 0, 0, false\);\s*if \(!v\.group\.visible\) return;/.test(gm), 'a hidden group (dead, blinking, beyond 520 m) hides the volumes first, then podLook returns');
    ok(/v\.update\(this\.clock, p\.input\.throttle, thrust, [^;]*\);\s*this\.jets\.get\(v\)\?\.update\(this\.clock, p\.input\.throttle, thrust\);/.test(gm), 'the jets update right after pod.update, before the countdown return');
    ok(/setDistance\(10, true\);[^\n]*\s*for \(const j of this\.jets\.values\(\)\) j\.update\(this\.clock, 1, 0\);/.test(gm), 'the warm-up shows the near-stage jets once, so their shader is compiled there');
    ok(/for \(const j of this\.jets\.values\(\)\) j\.dispose\(\); this\.jets\.clear\(\);\s*this\.pods\.forEach\(p => p\.visual\?\.dispose\(\)\);/.test(gm), 'dispose frees them before the models');
    ok((gm.match(/this\.jets\./g) ?? []).length === 6 && (gm.match(/new PodJets\(/g) ?? []).length === 1, 'Game.ts only calls: six uses of the map (set, two get, two values, clear), one constructor call, no logic');
    const hz = strip(readFileSync('tools/harness/game.ts', 'utf8'));
    ok(/\['jets', 'podJets'\]/.test(hz), 'the harness page takes jets=0|1|2 next to the other numeric settings (needs preset=)');
  });

  test('pods: 3D-2b-3-3c-1 podJets over the levels: a profile saved before the field takes the value of its level, a chosen value stays, 0 ... 2 clamped, garbage takes the level, the key is always there', () => {
    const d = defaultGfx(), san = (o: object) => sanitizeGfx(o as never, d).podJets;
    eq(d.podJets, 2, 'the default profile is the level Hoch:');
    eq((['low', 'medium', 'high', 'ultra', 'extreme'] as const).map(k => san({ preset: k })), [0, 1, 2, 2, 2], 'saved before the field (no key): the value of the level:');
    eq([san({ preset: 'ultra', podJets: 0 }), san({ preset: 'low', podJets: 1 }), san({ preset: 'low', podJets: 2 }), san({ preset: 'high', podJets: 1 })], [0, 1, 2, 1], 'a chosen value stays, in any level:');
    eq([san({ preset: 'high', podJets: 7 }), san({ preset: 'high', podJets: -3 }), san({ preset: 'medium', podJets: 'x' }), san({ preset: 'low', podJets: NaN }), san({ preset: 'high', podJets: 1.6 })], [2, 0, 1, 0, 2], 'clamped to 0 ... 2, rounded, garbage and NaN take the level:');
    eq([san({ preset: 'custom' }), san({}), san(null as never), san({ preset: 'nonsense' })], [2, 2, 2, 2], 'custom, empty, null and an unknown level fall back to the default:');
    ok(Object.keys(sanitizeGfx({ preset: 'low' } as never, d)).includes('podJets'), 'the key is always in the loaded profile (the profile test compares the key sets)');
    const keys = (o: object) => Object.keys(o).sort().join(',');
    eq(keys(sanitizeGfx({ ...PRESETS.medium, preset: 'medium' } as never, d)), keys(d), 'the loaded profile has exactly the keys of the default profile:');
  });

  // ---- 3D-2b-3-4d: the step count follows the piece of ray (the +2.06 ms of the hero's hulls in the cockpit, 3D-2b-3-4c) ----
  test('pods: 3D-2b-3-4d jetSteps: worked out by hand for one jet, 4 to 32 steps, grows with the length, keeps the spacing of the thinnest structure, never finer than the old march, garbage gives the full march', () => {
    // by hand: turbine, nozzle radius 0.4 m, thrust 1, no boost, pinch 0: r0 = 0.36 m, pitch = 1.512 m -> across the axis 0.36 * 0.36 = 0.1296 m, along it 0.17 * 1.512 = 0.25704 m
    const sp = jetSpec('turbine', 0.4, 1, 0, 0), R = Math.SQRT1_2;
    eq(jetSteps(sp, 2, 1, 0), 16, 'across the axis, 2 m of ray (2 / 0.1296 = 15.4):');
    eq(jetSteps(sp, 7.4, 0, 1), 29, 'along the axis, 7.4 m of ray (7.4 / 0.25704 = 28.8):');
    eq(jetSteps(sp, 3, R, R), 17, 'at 45 degrees the finer spacing (across) decides: 3 * 0.7071 / 0.1296 = 16.4:');
    // the view ray may run toward the nozzle (cos < 0) and its perpendicular part has no sign either: the shader takes abs(zd) and sqrt(a), so the twin must not care
    eq(jetSteps(sp, 7.4, 0, -1), 29, 'a ray running toward the nozzle (negative cos) counts like one running away:');
    eq(jetSteps(sp, 2, -1, 0), 16, 'the sign of the across part does not matter either:');
    eq(jetSteps(sp, 3, -R, -R), 17, 'both parts negative at 45 degrees:');
    eq(jetSteps(sp, 3, R, -R), 17, 'toward the nozzle at 45 degrees:');
    eq(jetSteps(sp, 1e9, 1, 0), 32, 'a very long piece is capped at the old 32:');
    eq(jetSteps(sp, 0.05, 1, 0), 4, 'a very short piece takes the minimum of 4:');
    eq(jetSteps(sp, 0, 1, 0), 4, 'no length at all: the minimum:');
    eq(jetSteps(sp, -3, 1, 0), 4, 'a negative length counts as none:');
    eq(jetSteps(sp, 100, 1, 0, 8), 8, 'the cap is a parameter (8):');
    eq(jetSteps(sp, 100, 1, 0, 2), 2, 'the minimum never exceeds the cap:');
    // garbage in: the full march (the picture of the old tree), never a short one
    for (const [l, s, c] of [[NaN, 1, 0], [Infinity, 1, 0], [2, NaN, 0], [2, 1, NaN], [2, -Infinity, 0]] as [number, number, number][]) eq(jetSteps(sp, l, s, c), 32, `garbage ${l}/${s}/${c}:`);
    eq(jetSteps({ r0: 0, pitch: 1.5 }, 2, 1, 0), 32, 'a zero exit radius:'); eq(jetSteps({ r0: 0.3, pitch: -1 }, 2, 1, 0), 32, 'a negative pitch:'); eq(jetSteps({ r0: NaN, pitch: 1.5 }, 2, 1, 0), 32, 'a NaN radius:');
    // every style and state, all angles, lengths from 0 to 40 m
    let n = 0;
    for (const s of STYLES) for (const [t, b, p] of STATES) {
      const q = jetSpec(s, 0.4, t, b, p), hRad = 0.36 * q.r0, hAx = 0.17 * q.pitch;
      // the saving, relative to the hull (worked out by hand): across the whole hull the chord is 2 bound = 5.0 r0 (rest) ... 7.4 r0 (thrust 1.35, boost 1.35, pinch 1: rMax 1.8 r0, barrel 0.28, bound = 1.6 * 1.8 * 1.28 r0 = 3.69 r0),
      // at 0.36 r0 per step that is 14 ... 21 steps instead of 32; a short piece (a quarter of the hull radius) takes the minimum
      const across = jetSteps(q, 2 * q.bound, 1, 0), stub = jetSteps(q, 0.25 * q.bound, 1, 0);
      ok(across >= 14 && across <= 21, `${s} ${t}/${b}/${p}: a ray across the whole hull takes ${across} steps (old: 32)`);
      ok(stub === 4, `${s} ${t}/${b}/${p}: a short piece takes ${stub} steps`);
      for (let a = 0; a <= 12; a++) {
        const th = (a / 12) * (Math.PI / 2), sn = Math.sin(th), cs = Math.cos(th);
        let prev = 0;
        for (let i = 0; i <= 80; i++) {
          const len = i * 0.5, k = jetSteps(q, len, sn, cs);
          ok(Number.isInteger(k) && k >= 4 && k <= 32, `${s} ${t}/${b}/${p} angle ${a} len ${len}: ${k} steps`);
          ok(k >= prev, `${s}: the count does not fall as the piece grows (${len} m: ${k} after ${prev})`); prev = k;
          if (len > 0) {
            ok(len / k >= len / 32 - 1e-12, `${s}: never finer than the old march (${len / k} against ${len / 32})`);
            // between the minimum and the cap the spacing keeps the limits of the thinnest structure (across: the core, along: the shock cells)
            if (k > 4 && k < 32) ok((len / k) * Math.abs(sn) <= hRad * (1 + 1e-9) && (len / k) * Math.abs(cs) <= hAx * (1 + 1e-9), `${s} ${t}/${b}/${p} angle ${a} len ${len}: spacing ${len / k} across ${((len / k) * Math.abs(sn)).toFixed(4)} of ${hRad.toFixed(4)}, along ${((len / k) * Math.abs(cs)).toFixed(4)} of ${hAx.toFixed(4)}`);
          }
          n++;
        }
      }
    }
    ok(n > 10000, `samples ${n}`);
    // the coefficients: the integers and the ripple bound of the core (worked out here, not read from the module): 2 exp(-2 pi^2 (w / h)^2) < 1 % with w = 0.19 r0, h = radStep r0
    ok(Number.isInteger(JET_SHAPE.stepsMin) && JET_SHAPE.stepsMin >= 2 && JET_SHAPE.stepsMin <= 8 && JET_SHAPE.stepsMin < JET_SHAPE.steps, 'stepsMin is a small integer below steps');
    ok(2 * Math.exp(-2 * Math.PI * Math.PI * Math.pow(0.19 / JET_SHAPE.radStep, 2)) < 0.01, `the core ripple at the spacing radStep ${JET_SHAPE.radStep}: ${(200 * Math.exp(-2 * Math.PI * Math.PI * Math.pow(0.19 / JET_SHAPE.radStep, 2))).toFixed(2)} %`);
    ok(JET_SHAPE.axStep > 0 && 1 / JET_SHAPE.axStep >= 5.5 && 1 / JET_SHAPE.axStep <= 8, `samples per pitch along the axis: ${(1 / JET_SHAPE.axStep).toFixed(1)}`);
    ok(JET_SHAPE.radStep > 0.2, 'the new across spacing is coarser than the old one (2 bound / 32 = 0.2 r0), or the change saves nothing');
  });

  test('pods: 3D-2b-3-4d render/exhaust.ts builds the step count from the piece of ray and the shared coefficients and leaves the loop at i >= n (one Break), the fixed division by the step count is gone', () => {
    const src = strip(readFileSync('src/game/render/exhaust.ts', 'utf8'));
    ok(/const \{[^}]*\bBreak\b[^}]*\bceil\b[^}]*\bclamp\b[^}]*\} = TSL;/.test(src), 'Break, ceil and clamp come from TSL');
    ok(/const len = tExit\.sub\(tEnter\)/.test(src), 'the length of the piece of ray: exit minus entry');
    ok(/need = max\(sqrt\(a\)\.div\(u\.r0\.mul\(S\.radStep\)\), abs\(zd\)\.div\(u\.pitch\.mul\(S\.axStep\)\)\)/.test(src), 'steps per metre: across (the perpendicular part sqrt(a) of the unit ray, over radStep exit radii) or along (|zd| over axStep pitches), the larger');
    ok(/const nSteps = clamp\(ceil\(len\.mul\(need\)\), S\.stepsMin, steps\), dt = len\.div\(nSteps\)/.test(src), 'n = clamp(ceil(len * need), stepsMin, steps) and dt = len / n');
    ok(/Loop\(steps, \(\{ i \}: \{ i: N \}\) => \{\s*If\(float\(i\)\.greaterThanEqual\(nSteps\), \(\) => \{ Break\(\); \}\);/.test(src), 'the first statement of the loop leaves it at i >= n (the loop itself keeps the compile-time count `steps`)');
    eq((src.match(/\bBreak\(\)/g) ?? []).length, 1, 'exactly one Break:');
    ok(!/\.div\(steps\)/.test(src), 'no division by the fixed step count is left');
    // `n` is the noise value inside the loop body (`const n = mx_noise_float(...)`): a step count of the same name in the enclosing block would be a block-scoped clash and a ReferenceError at run time (tsc found it once)
    ok(/const n = mx_noise_float\(/.test(src) && !/const n = clamp\(/.test(src), 'the loop keeps `n` for the noise, the step count is called nSteps');
    eq((src.match(/const nSteps\b/g) ?? []).length, 1, 'one step count:');
  });

  // ---- 3D-2b-3-4e: the march does no work beyond skipK plume radii from the axis ----
  test('pods: 3D-2b-3-4e jetBeyondSkip and jetSkipped: beyond 2.4 plume radii every density is below 1e-5 for every style and state even with the worst turbulence (hand-worked values pinned), the skip engages inside the hull, garbage is not skipped', () => {
    // worked by hand, independent of the module (python): a spec with turb 0.95 and cellAmp 0.5 at z = 0.9 length, so s = 0.9, tb = 0.95 * 0.9^0.7 = 0.88246, q = 2.4 / (1 + 0.22 tb) = 2.00981,
    // mantle = exp(-3.2 q^2) (1 - s) (1 + 0.9 tb) = 4.367325e-7; without turbulence exp(-3.2 * 2.4^2) (1 - s) = 9.887446e-10; core exp(-14 * 2.4^2) = 9.516845e-36; cells exp(-11 * 2.4^2) * 0.5 = 1.520798e-28
    const hand: JetSpec = { ...newJetSpec(), length: 10, turb: 0.95, cellAmp: 0.5 }, near = (a: number, b: number) => Math.abs(a / b - 1) < 1e-4;
    const b = jetBeyondSkip(hand, 9), b0 = jetBeyondSkip(hand, 9, 0);
    ok(near(b.mantle, 4.367325e-7), `mantle with the worst noise at s = 0.9: ${b.mantle}`);
    ok(near(b0.mantle, 9.887446e-10), `mantle without noise: ${b0.mantle}`);
    ok(near(b.core, 9.516845e-36) && near(b.cells, 1.520798e-28), `core ${b.core} and cells ${b.cells}`);
    let peak = 0; for (let i = 0; i <= 400; i++) peak = Math.max(peak, jetBeyondSkip(hand, (10 * i) / 400).mantle);
    ok(peak > 5.9e-7 && peak < 6.4e-7, `over the whole length the mantle bound of a turb-0.95 plume peaks at 6.2e-7 (near s = 0.75): ${peak}`);
    // every style and state the game can reach: below 1e-5 (the rough bound without the fade (1 - s) is 6.2e-6)
    let worst = 0, count = 0;
    for (const style of STYLES) for (const thr of [0, 0.25, 0.5, 1, 1.35]) for (const bst of [0, 0.5, 1, 1.35]) for (const pn of [0, 0.5, 1]) {
      const sp = jetSpec(style, 0.55, thr, bst, pn);
      for (let i = 0; i <= 60; i++) {
        const z = (sp.length * i) / 60, v = jetBeyondSkip(sp, z), rz = jetRadius(sp, z);
        worst = Math.max(worst, v.mantle, v.core, v.cells); count++;
        // the noise-free twin of the density AT the skip radius is the noise-free bound (the fades only lower it), and the bound grows with the noise
        const calm = jetBeyondSkip(sp, z, 0);
        ok(jetMantle(sp, z, JET_SHAPE.skipK * rz) <= calm.mantle * (1 + 1e-9) + 1e-300 && calm.mantle <= v.mantle * (1 + 1e-12), `${style} z ${z.toFixed(2)}: the density at the skip radius is below the bound, the bound grows with the noise`);
        ok(jetCore(sp, z, JET_SHAPE.skipK * rz) <= v.core * (1 + 1e-9) + 1e-300 && jetCells(sp, z, JET_SHAPE.skipK * rz) <= v.cells * (1 + 1e-9) + 1e-300, `${style} z ${z.toFixed(2)}: core and cells at the skip radius are below their bounds`);
        ok(!jetSkipped(sp, z, 0) && jetSkipped(sp, z, JET_SHAPE.skipK * rz) && jetSkipped(sp, z, 3 * rz) && !jetSkipped(sp, z, JET_SHAPE.skipK * rz * 0.999), `${style} z ${z.toFixed(2)}: on the axis not skipped, from skipK radii on skipped`);
      }
      // the skip radius at the exit lies INSIDE the hull cylinder: a skip that could never fire would save nothing
      ok(JET_SHAPE.skipK * jetRadius(sp, 0) < sp.bound, `${style} thr ${thr} bst ${bst} pinch ${pn}: skipK r0 ${(JET_SHAPE.skipK * sp.r0).toFixed(3)} < hull radius ${sp.bound.toFixed(3)}`);
    }
    ok(count > 10000 && worst < 1e-5, `worst of ${count} points: ${worst}`);
    ok(worst > 1e-8, `the bound is not vacuous: a plume with turbulence reaches ${worst}`);
    ok(!jetSkipped(hand, 5, NaN) && !jetSkipped(hand, 5, Infinity) && !jetSkipped({ ...hand, length: NaN }, 5, 100), 'garbage (NaN, infinity) is NOT skipped: the sample is computed as before');
  });

  test('pods: 3D-2b-3-4e render/exhaust.ts: the density block runs only where r < skipK rz (one If, opened before the noise, closed right after the attenuation), the coefficient comes from JET_SHAPE', () => {
    const src = strip(readFileSync('src/game/render/exhaust.ts', 'utf8'));
    const iIf = src.search(/If\(r\.lessThan\(rz\.mul\(S\.skipK\)\), \(\) => \{/), iN = src.search(/const n = mx_noise_float\(/), iAcc = src.search(/acc\.addAssign\(/), iThr = src.search(/through\.mulAssign\(/);
    ok(iIf > 0 && iIf < iN && iN < iAcc && iAcc < iThr, 'the If opens before the noise and holds the accumulation and the attenuation');
    ok(/through\.mulAssign\([^;]*\);\s*\}\);\s*\}\);\s*\}\);/.test(src), 'it closes right after the attenuation, then the loop, then the branch of the hull hit');
    eq((src.match(/S\.skipK\b/g) ?? []).length, 1, 'skipK is read once, by name:');
    ok(!/rz\.mul\(\d/.test(src) && !/lessThan\(rz/.test(src.replace(/If\(r\.lessThan\(rz\.mul\(S\.skipK\)\)/, '')), 'no literal copy of the coefficient and no second comparison with rz');
    // the condition needs the distance from the axis and the plume radius: both are computed in front of the If, from the sample of THIS step
    ok(src.search(/rz = radius\(zv\)/) > 0 && src.search(/rz = radius\(zv\)/) < iIf && src.search(/r = length\(radial\)/) < iIf, 'r and rz are known before the If');
    ok(/Loop\(steps, \(\{ i \}: \{ i: N \}\) => \{\s*If\(float\(i\)\.greaterThanEqual\(nSteps\), \(\) => \{ Break\(\); \}\);/.test(src) && (src.match(/\bBreak\(\)/g) ?? []).length === 1, 'the step count and its one Break (3D-2b-3-4d) are untouched');
  });
}
