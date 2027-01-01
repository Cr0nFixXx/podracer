// ===== 3D-2b-3-5e-1: die Boost-Lanze, Zahlen und CPU-Zwilling (src/game/podJet.ts) =====
// Teil der Modultests von Teil 3 (aufgerufen aus unitPods.ts). Plan: docs/verlauf/teil3/3D-2b.md, Abschnitt 3D-2b-3-5e-0. Die Lanze ist ein duenner, ruhiger Speer auf der Achse, der beim Boost ueber das Ende der
// Fahne hinausragt. Dieser Schnitt ist **reine Zahlen**: `JET_LANCE`, die zwei neuen Felder `lanceLen` und `lanceGain` in `JetSpec`, ihre Berechnung in `jetSpec`, ihre Kuerzung in `jetDamaged` und der CPU-Zwilling
// `jetLance`. Kein Bild, kein Spielverhalten: der Shader (render/exhaust.ts) bekommt die Felder nur als Uniforms, die Dichte liest sie noch nicht (3D-2b-3-5e-2).
// Die Erwartungswerte unten sind **unabhaengig von Hand (Python) gerechnet**, nicht aus dem Modul gelesen, sonst waere es ein Selbstvergleich und keine Mutation schluege an:
//  (1) die Tabelle und die Felder, (2) bis Boost 0,15 ist die Lanze exakt 0 (alle 24 Arten, jeder Schub, jede Verengung, NaN und Unendlich zaehlen als 0),
//  (3) zwei Beispiele von Hand (Boost 1 und Boost 0,5: die alten Felder wachsen nur durch den Boost, nicht durch die Lanze) und die Kappe bei 22 (I54-L, vorher 26) m,
//  (4) Bereich und Monotonie, (5) der Zwilling `jetLance` gegen die Formel, (6) jenseits der Huelle des Ueberspringens ist die Dichte unter 1e-5, (7) `jetDamaged` kuerzt die Lanze mit.
import { readFileSync } from 'node:fs';
import type { EngineStyle } from '../../src/game/data';
import { JET_CAP, JET_LANCE, JET_SHAPE, jetDamaged, jetHull, jetLance, jetRadius, jetSpec, newJetSpec } from '../../src/game/podJet';
import type { Bench } from './unitPods';

const STYLES = 'turbine long split heavy needle quad ring blade rotor hoop slab cage sunburst talon compressor scythe stack cryofan triad gyre vortex carapace induction axial'.split(' ') as EngineStyle[];
const close = (a: number, b: number, tol = 1e-12) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
/** states the game reaches: [throttle, boost, pinch] */
const STATES: [number, number, number][] = [[0, 0, 0], [0.5, 0, 0.2], [1, 0, 0.5], [1, 1, 1], [1.35, 1.35, 1], [0.2, 0, 1], [1, 0.5, 0], [1, 0.16, 0.3], [1, 0.84, 0.3]];

export function lanceTests({ test, ok, eq }: Bench) {
  test('pods: 3D-2b-3-5e-1 the lance table is exactly the planned numbers and frozen, a fresh spec has no lance', () => {
    eq({ ...JET_LANCE }, { from: 0.15, to: 0.85, over: 0.5, cap: 22, q: 12, inFrom: 0.5, inTo: 1.1, outFrom: 0.7, emit: 6.5 }, 'JET_LANCE:');
    ok(Object.isFrozen(JET_LANCE), 'the table is frozen');
    ok(JET_LANCE.cap >= JET_CAP.max, 'the cap of the lance is not below the nominal length cap, so a lance is never shorter than its plume');
    // sigma = 1 / sqrt(2 q) must not be thinner than the core at the exit (0.19 plume radii): the step rule radStep holds unchanged
    ok(1 / Math.sqrt(2 * JET_LANCE.q) >= 0.19 && close(1 / Math.sqrt(2 * JET_LANCE.q), 0.2041241452319315, 1e-12), `sigma ${1 / Math.sqrt(2 * JET_LANCE.q)} r0`);
    const f = newJetSpec();
    ok(f.lanceLen === 0 && f.lanceGain === 0, 'newJetSpec: no lance');
    for (const k of ['lanceLen', 'lanceGain']) ok(k in jetSpec('turbine', 0.4, 1, 1, 0), `jetSpec carries ${k}`);
  });

  test('pods: 3D-2b-3-5e-1 up to boost 0.15 the lance is exactly 0 for every style, throttle and pinch; NaN, infinity and negative boost count as 0', () => {
    for (const s of STYLES) for (const thr of [0, 0.5, 1, 1.35]) for (const pn of [0, 0.5, 1]) {
      for (const b of [0, 0.05, 0.1, 0.15, -1, NaN, Infinity, -Infinity]) {
        const sp = jetSpec(s, 0.4, thr, b, pn);
        ok(sp.lanceLen === 0 && sp.lanceGain === 0, `${s} thr ${thr} pinch ${pn} boost ${b}: lance ${sp.lanceLen} / ${sp.lanceGain}`);
      }
    }
    const bad = jetSpec('turbine', NaN, NaN, NaN, NaN);
    ok(bad.lanceLen === 0 && bad.lanceGain === 0, 'garbage in: no lance');
  });

  test('pods: 3D-2b-3-5e-1 two boost examples worked out by hand (turbine, nozzle 0.4 m, thrust 1, pinch 0): the old fields grow only through the boost, the lance is 1.5 and 1.25 plume lengths', () => {
    const A = jetSpec('turbine', 0.4, 1, 1, 0), B = jetSpec('turbine', 0.4, 1, 0.5, 0);
    // A: drive 0.155 + 0.845 + 0.6 = 1.6, 18 * 0.4 * 1.6 = 11.52 m, softly capped to 10 + 5 (1 - exp(-0.304)) (I54-L: was 21 per metre, 13.44 m); core 0.34 (1 + 0.5) of it; lk = 1
    const wantA: Record<string, number> = { length: 11.310695667747044, r0: 0.36, rMax: 0.648, coreLen: 5.768454790550993, lanceLen: 16.966043501620568, lanceGain: 1 };
    // B: boost 0.5 is the middle of the window 0.15 ... 0.85: lk = 0.5 exactly; drive 1 + 0.6 * 0.5^0.8 = 1.3446..., 9.6812... m (18 per metre, just below the knee of 10 m), core 0.34 (1 + 0.25)
    const wantB: Record<string, number> = { length: 9.681188446793595, coreLen: 4.114505089887278, lanceLen: 12.101485558491994, lanceGain: 0.5 };
    for (const k of Object.keys(wantA)) ok(close((A as unknown as Record<string, number>)[k], wantA[k]), `A ${k}: ${(A as unknown as Record<string, number>)[k]} against ${wantA[k]}`);
    for (const k of Object.keys(wantB)) ok(close((B as unknown as Record<string, number>)[k], wantB[k]), `B ${k}: ${(B as unknown as Record<string, number>)[k]} against ${wantB[k]}`);
    ok(close(A.lanceLen / A.length, 1.5) && close(B.lanceLen / B.length, 1.25), 'the lance is 1 + over * lk plume lengths');
    // the window ends: from 0.85 on the lance is full (lk exactly 1), at 1.35 it is still lk 1 and only the plume grew
    const top = jetSpec('turbine', 0.4, 1, 0.85, 0);
    ok(top.lanceGain === 1 && close(top.lanceLen, 16.351303813172088), `boost 0.85: ${top.lanceGain} / ${top.lanceLen}`);
    ok(jetSpec('turbine', 0.4, 1, 1.35, 0).lanceGain === 1 && close(jetSpec('turbine', 0.4, 1, 1.35, 0).lanceLen, 17.496673353291964), 'boost 1.35: lk stays 1, the lance follows the longer plume');
    // the cap: a needle with a huge nozzle has the longest plume (about 15 m, JET_CAP since I54-L) and 1.5 of it would be 22.5 m
    const n = jetSpec('needle', 3, 1.35, 1, 0);
    ok(n.length < 15 && n.length > 14.99 && n.lanceLen === 22, `needle, nozzle 3 m: plume ${n.length}, lance ${n.lanceLen} (cap 22)`);
  });

  test('pods: 3D-2b-3-5e-1 the lance is in range and never shorter than its plume, rises with the boost, for every style and state', () => {
    for (const s of STYLES) {
      for (const [t, b, p] of STATES) {
        const sp = jetSpec(s, 0.4, t, b, p);
        ok(sp.lanceGain >= 0 && sp.lanceGain <= 1, `${s} ${t}/${b}/${p}: gain ${sp.lanceGain}`);
        ok((sp.lanceLen === 0) === (sp.lanceGain === 0), `${s} ${t}/${b}/${p}: length and gain are 0 together`);
        if (sp.lanceLen > 0) ok(sp.lanceLen >= sp.length && sp.lanceLen <= Math.min(1.5 * sp.length, JET_LANCE.cap) + 1e-12, `${s} ${t}/${b}/${p}: lance ${sp.lanceLen} against plume ${sp.length}`);
      }
      let pl = -1, pg = -1;
      for (const b of [0, 0.1, 0.15, 0.3, 0.5, 0.7, 0.85, 1, 1.35]) {
        const sp = jetSpec(s, 0.4, 1, b, 0.3);
        ok(sp.lanceLen >= pl && sp.lanceGain >= pg, `${s}: the lance never shrinks with more boost (${b})`);
        pl = sp.lanceLen; pg = sp.lanceGain;
      }
    }
  });

  test('pods: 3D-2b-3-5e-1 jetLance, the CPU twin: values worked out by hand, 0 without a lance, at the exit and beyond its end, across the axis sigma 0.204 r0', () => {
    const A = jetSpec('turbine', 0.4, 1, 1, 0), B = jetSpec('turbine', 0.4, 1, 0.5, 0);
    // on the axis between the core and the fade-out the density is 1
    ok(close(jetLance(A, 10, 0), 1) && close(jetLance(B, 6, 0), 1), 'on the axis in the middle of the spear: 1');
    // across: exp(-12 (0.18 / 0.36)^2) = exp(-3)
    ok(close(jetLance(A, 10, 0.18), 0.049787068367863986), `across at half r0: ${jetLance(A, 10, 0.18)}`);
    // in the growth window (0.5 ... 1.1 coreLen = 2.8842 ... 6.3453 m): smooth(5) = 0.6642002263629727; in the fade-out (0.7 * 16.966 = 11.876 ... 16.966 m): 14 m gives 0.6229788144778383 (I54-L: the lance is shorter, the points moved; the formulas are the same, checked against the old values with the old lengths)
    ok(close(jetLance(A, 5, 0), 0.6642002263629727), `grow at 5 m: ${jetLance(A, 5, 0)}`);
    ok(close(jetLance(A, 14, 0), 0.6229788144778383), `fade-out at 14 m: ${jetLance(A, 14, 0)}`);
    ok(close(jetLance(B, 10, 0), 0.6172953678115101), `B at 10 m (fade-out 8.471 ... 12.101 m): ${jetLance(B, 10, 0)}`);
    // the ends: nothing at the source and up to the start of the growth, nothing at and beyond the end of the lance
    eq([jetLance(A, 0, 0), jetLance(A, 0.5 * A.coreLen, 0), jetLance(A, A.lanceLen, 0), jetLance(A, A.lanceLen + 5, 0), jetLance(A, 1e9, 0)], [0, 0, 0, 0, 0], 'the ends are exactly 0:');
    ok(jetLance(A, 1.1 * A.coreLen, 0) === 1 && jetLance(A, 0.7 * A.lanceLen, 0) === 1, 'the plateau is exactly 1 from 1.1 core lengths to 0.7 lance lengths');
    // thin: far from the axis nothing
    ok(jetLance(A, 10, 0.36) < 1e-5 && jetLance(A, 10, 1) < 1e-30, `at r0 ${jetLance(A, 10, 0.36)}, at 1 m ${jetLance(A, 10, 1)}`);
    // no lance, no density anywhere
    const none = jetSpec('turbine', 0.4, 1, 0, 0);
    for (const z of [0, 3, 8, 12, 20]) for (const r of [0, 0.1, 0.5]) ok(jetLance(none, z, r) === 0, `no lance at boost 0 (${z}, ${r})`);
    // a lance without a nozzle radius or with a broken core length does not divide by zero
    // (at z = 0 and coreLen = 0 the growth window is 0 / 0: without the guard smooth() gives NaN there, at z = 10 it happens to give 1)
    ok(jetLance({ ...A, r0: 0 }, 10, 0) === 0 && jetLance({ ...A, coreLen: 0 }, 10, 0) === 1 && jetLance({ ...A, coreLen: 0 }, 0, 0) === 1, 'r0 0 gives 0, coreLen 0 does not make NaN (at z 10 and at z 0)');
    // garbage in, finite and in range out
    for (const [z, r] of [[NaN, 0], [10, NaN], [Infinity, 0], [-5, 0], [10, -0.2], [NaN, NaN]]) { const v = jetLance(A, z, r); ok(Number.isFinite(v) && v >= 0 && v <= 1, `(${z}, ${r}) -> ${v}`); }
  });

  test('pods: 3D-2b-3-5e-1 the lance density is in range everywhere, reaches 1 at full boost, and is below 1e-5 beyond the skip radius of the march (no work there, nothing lost)', () => {
    for (const s of STYLES) for (const [t, b, p] of STATES) {
      const sp = jetSpec(s, 0.4, t, b, p);
      let peak = 0;
      for (let i = 0; i <= 120; i++) {
        const z = (sp.lanceLen * i) / 100; // past the end too
        for (const r of [0, 0.3 * sp.r0, sp.r0, 2 * sp.r0]) { const v = jetLance(sp, z, r); ok(Number.isFinite(v) && v >= 0 && v <= 1, `${s} ${t}/${b}/${p} at (${z}, ${r}): ${v}`); if (r === 0) peak = Math.max(peak, v); }
        // the shader skips every sample at r >= skipK * rz; the lance must have nothing to give there
        const rz = jetRadius(sp, z), at = jetLance(sp, z, JET_SHAPE.skipK * rz);
        ok(at < 1e-5, `${s} ${t}/${b}/${p}: the lance at the skip radius (z ${z.toFixed(2)}) is ${at}`);
      }
      if (sp.lanceGain === 1) ok(peak > 0.999, `${s} ${t}/${b}/${p}: a full lance reaches its plateau (peak ${peak})`);
      if (sp.lanceLen === 0) ok(peak === 0, `${s} ${t}/${b}/${p}: no lance, no density`);
    }
  });

  test('pods: 3D-2b-3-5e-1 jetDamaged shortens the lance with the length share and dims it with the glow share, 1 and 1 change nothing, NaN counts as 1, more damage never helps', () => {
    for (const s of STYLES) for (const [t, b, p] of STATES) {
      const ref = jetSpec(s, 0.55, t, b, p);
      eq({ ...jetDamaged(jetSpec(s, 0.55, t, b, p), 1, 1) }, { ...ref }, `${s} ${t}/${b}/${p}: 1 and 1 change nothing, bit for bit, lance included`);
      const d = jetDamaged(jetSpec(s, 0.55, t, b, p), 0.5, 0.25); // exact in binary
      ok(d.lanceLen === ref.lanceLen * 0.5, `${s} ${t}/${b}/${p}: the lance follows the length share (${d.lanceLen} of ${ref.lanceLen})`);
      ok(d.lanceGain === ref.lanceGain * 0.25, `${s} ${t}/${b}/${p}: the lance glow follows the glow share (${d.lanceGain} of ${ref.lanceGain})`);
    }
    const a = jetSpec('turbine', 0.5, 1, 1, 0.2);
    const n = jetDamaged({ ...a }, NaN, NaN);
    ok(n.lanceLen === a.lanceLen && n.lanceGain === a.lanceGain, 'NaN counts as 1: a broken damage value must not take the lance away');
    const o = jetDamaged({ ...a }, 7, -3);
    ok(o.lanceLen === a.lanceLen && o.lanceGain === 0, 'out of range clamps (length share 7 -> 1, glow share -3 -> 0)');
    let pl = Infinity, pg = Infinity;
    for (const k of [1, 0.8, 0.55, 0.35, 0.1, 0]) { const q = jetDamaged(jetSpec('turbine', 0.5, 1, 1, 0.2), k, k); ok(q.lanceLen <= pl && q.lanceGain <= pg, `monotone at ${k}`); pl = q.lanceLen; pg = q.lanceGain; }
    ok(jetLance(jetDamaged(jetSpec('turbine', 0.5, 1, 1, 0.2), 0, 1), 5, 0) === 0, 'a plume shortened to 0 has no lance density');
  });

  test('pods: 3D-2b-3-5e-2 jetHull reaches to the end of the lance (worked out by hand: turbine, nozzle 0.4 m, thrust 1, pinch 0), and is the old hull bit for bit without boost', () => {
    const A = jetSpec('turbine', 0.4, 1, 1, 0), B = jetSpec('turbine', 0.4, 1, 0.5, 0), O = jetSpec('turbine', 0.4, 1, 0, 0);
    ok(close(jetHull(A, 0).z1, 16.966043501620568) && close(jetHull(B, 0).z1, 12.101485558491994), `the hull ends at the lance: ${jetHull(A, 0).z1} and ${jetHull(B, 0).z1}`);
    ok(jetHull(O, 0).z1 === O.length && O.lanceLen === 0, 'without boost the hull ends at the plume, exactly');
    const h = jetHull(A, 3); ok(h.z0 === 3 && close(h.z1, 16.966043501620568) && h.radius === A.bound && h.visible, 'the start moves only z0');
    // the start is clamped to 10 m: a plume of 8 m has ended before it, a lance of 12 m has not (synthetic spec: jetHull reads only length, lanceLen and bound)
    const C = { ...A, length: 8, lanceLen: 12 };
    ok(jetHull(C, 10).visible && jetHull(C, 10).z1 === 12 && !jetHull({ ...C, lanceLen: 0 }, 10).visible, 'a plume that ended before the start is still drawn while the lance reaches further');
    for (const s of STYLES) for (const [t, b, p] of STATES) {
      const sp = jetSpec(s, 0.55, t, b, p), hh = jetHull(sp, 0);
      ok(hh.z1 === Math.max(sp.length, sp.lanceLen) && hh.z1 >= sp.length, `${s} ${t}/${b}/${p}: the hull is the longer of plume and lance`);
    }
    ok(jetHull({ ...A, lanceLen: NaN }, 0).z1 === A.length && jetHull({ ...A, lanceLen: -4 }, 0).z1 === A.length, 'a broken lance length means no lance');
  });

  test('pods: 3D-2b-3-5e-2 render/exhaust.ts reads lanceLen, lanceGain and every number of the lance shape of JET_LANCE by name (no literal copy), the term sits behind `lanceGain > 0`, inside the march', () => {
    const src = readFileSync('src/game/render/exhaust.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    ok(/u\.lanceLen\.value = sp\.lanceLen\b/.test(src) && /u\.lanceGain\.value = sp\.lanceGain\b/.test(src), 'both fields reach their uniforms');
    ok(/lanceLen: uniform\(0\)/.test(src) && /lanceGain: uniform\(0\)/.test(src), 'both uniforms start at 0');
    ok(/\bJET_LANCE\b/.test(src) && /\bL = JET_LANCE\b/.test(src), 'the numbers come from JET_LANCE');
    const loop = src.slice(src.indexOf('Loop(steps,')), term = loop.slice(loop.indexOf('u.lanceGain.greaterThan(0)'), loop.indexOf('through.mulAssign'));
    ok(loop.includes('u.lanceGain.greaterThan(0)') && /u\.lanceGain\.greaterThan\(0\)\.and\(u\.lanceLen\.greaterThan\(0\)\)/.test(loop), 'the lance term is behind lanceGain > 0 and lanceLen > 0, inside the march');
    for (const k of ['q', 'inFrom', 'inTo', 'outFrom', 'emit']) ok(new RegExp('\\bL\\.' + k + '\\b').test(term), `the lance term reads L.${k}`);
    for (const k of ['from', 'to', 'over', 'cap']) ok(!new RegExp('\\bL\\.' + k + '\\b').test(src), `L.${k} belongs to jetSpec on the CPU, not to the shader`);
    ok(/u\.lanceLen\b/.test(term) && /u\.lanceGain\b/.test(term) && /u\.coreLen\b/.test(term) && /u\.r0\b/.test(term), 'the term reads the lance length, the gain, the core length and the radius');
    ok(!/\b12\b|\b6\.5\b|\b26\b/.test(term), 'no literal copy of the lance numbers in the term');
    ok(/smoothstep\(u\.coreLen\.mul\(L\.inFrom\), u\.coreLen\.mul\(L\.inTo\)/.test(term), 'it grows out of the core between inFrom and inTo core lengths');
    ok(/smoothstep\(u\.lanceLen\.mul\(L\.outFrom\), u\.lanceLen, zv\)/.test(term), 'it fades out between outFrom of the lance length and its end');
    ok(/exp\(ql\.mul\(ql\)\.mul\(-L\.q\)\)/.test(term) && /ql = r\.div\(u\.r0\)/.test(term), 'the cross profile is exp(-q (r / r0)^2)');
    ok(/acc\.addAssign\(coreCol\.mul\(lance\.mul\(u\.lanceGain\)\.mul\(L\.emit\)\)\.mul\(through\)\.mul\(dt\)\)/.test(term), 'it adds core colour, gain, emit weight, transmittance and step length once');
  });
}
