// ===== 3D-1: jedes Duesenblatt bewegt sich fuer sich (src/game/podPetals.ts) =====
// Teil der Modultests von Teil 3 (aufgerufen aus unitPods.ts). Gehalten wird: (1) der Hash je Blatt (Bereich, float32-genau, jedes Blatt anders, Entwuerfe unterscheiden sich),
// (2) Ruhe ist exakt die gemeinsame Oeffnung (der CPU-Zwilling der Shader-Formel mit rate = flutter = spread = 0), (3) Verzoegerung, Flattern und Versatz wirken wie dokumentiert
// und nichts geht ueber den Anschlag, (4) Lastfunktionen und Ratenfilter, (5) der echte `DriveRig`: im Ruhezustand genau 0, unter Last und Boost nicht,
// (6) die Geometrie aller 26 Racer: `aPetVar` an jedem Blatt, ein Wert je Blatt, Dichtung = Mittel der Nachbarn, Kragen und flache Duesen null,
// (7) Quelltext-Waechter: Shader-Formel, Verdrahtung in rotor.ts / podModel.ts / podNozzles.ts / pods.ts, das Modul bleibt rein.
import { readFileSync } from 'node:fs';
import { PODS } from '../../src/game/data';
import { podLayout } from '../../src/game/podLayouts';
import { engineGeo } from '../../src/game/podParts';
import { nozzlePlanFor } from '../../src/game/podNozzles';
import { DriveRig, SteerRig, nozzleAperture } from '../../src/game/rotor';
import {
  PETAL_FLUTTER, PETAL_LAG, PETAL_OPEN_MAX, PETAL_RATE_MAX, PETAL_SPREAD_BOOST, PETAL_SPREAD_THROTTLE, TAU,
  petalFlutter, petalMean, petalOpen, petalPhase, petalSeed, petalSpread, petalVar, stepPetalRate, type PetalVar,
} from '../../src/game/podPetals';
import type { Bench } from './unitPods';

const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
const near = (a: number, b: number, tol = 1e-9) => Math.abs(a - b) <= tol;
const key = (v: ArrayLike<number>) => `${v[0]},${v[1]},${v[2]}`;

export function petalTests({ test, ok, eq }: Bench) {
  test('pods: 3D-1 petalVar: deterministic, in range, float32-exact, every petal and every design different', () => {
    const seeds = [1, 12345, 0xdeadbeef, petalSeed('fighter', 2, 18)];
    for (const seed of seeds) for (const np of [4, 6, 8, 10, 12, 14, 16, 18]) {
      const seen = new Set<string>();
      for (let q = 0; q < np; q++) {
        const v = petalVar(q, np, seed), w = petalVar(q, np, seed);
        eq(key(v), key(w), `deterministic (seed ${seed}, ${q} of ${np})`);
        ok(v[0] >= 0.25 && v[0] < 1 && v[1] >= 0 && v[1] < 1 && v[2] >= -1 && v[2] < 1, `in range: ${key(v)}`);
        ok(v.every((x) => Math.fround(x) === x), `float32-exact (the vertex attribute is float32): ${key(v)}`);
        seen.add(key(v));
      }
      eq(seen.size, np, `all ${np} petals differ (seed ${seed})`);
    }
    ok(key(petalVar(3, 18, 1)) !== key(petalVar(3, 18, 2)), 'another seed gives another petal');
    const ring = Array.from({ length: 18 }, (_, q) => petalVar(q, 18, seeds[3]));
    const lags = ring.map((v) => v[0]), biases = ring.map((v) => v[2]);
    ok(Math.max(...lags) - Math.min(...lags) > 0.4, `the lags of 18 petals spread over most of 0.25 .. 1 (${(Math.max(...lags) - Math.min(...lags)).toFixed(2)})`);
    ok(Math.min(...biases) < -0.3 && Math.max(...biases) > 0.3, 'the offsets go both ways');
    // the real designs: one seed per (style, finish, petals), no two designs share one
    const designs = new Set<string>(), seedsSeen = new Set<number>();
    for (const def of PODS) { const p = nozzlePlanFor(def.id); designs.add(`${p.style}/${p.finish}/${p.petals}`); seedsSeen.add(petalSeed(p.style, p.finish, p.petals)); }
    eq(seedsSeen.size, designs.size, `${designs.size} nozzle designs, ${seedsSeen.size} seeds`);
    const m = petalMean([0.5, 0.25, -1], [1, 0.75, 1]);
    eq(key(m), key([0.75, 0.5, 0].map(Math.fround)), 'the seal between two petals is the mean of both');
  });

  test('pods: 3D-1 petalOpen: a resting engine is exactly the common command', () => {
    const vars: PetalVar[] = [[0.25, 0, -1], [1, 0.999, 0.999], [0.6, 0.37, 0.2], petalVar(5, 18, 99), [0, 0, 0]];
    const opens = [0.82, 0.84, -0.84, PETAL_OPEN_MAX, -PETAL_OPEN_MAX, 0];
    for (let i = -860; i <= 860; i++) opens.push(i / 1000);
    let bad = 0;
    for (const o of opens) for (const ph of [0, 1.3, 5.9, TAU]) for (const v of vars) if (petalOpen(o, 0, 0, 0, ph, v) !== o) bad++;
    eq(bad, 0, `rate = flutter = spread = 0 gives exactly \`open\` in ${opens.length * 4 * vars.length} cases:`);
    eq(PETAL_OPEN_MAX, 0.86, 'the stop is the one the nozzle is built for (podNozzles.ts calibrates hard.nozzle.open to open = 0.86)');
    eq(petalOpen(0.9, 0, 0, 0, 0, [0.5, 0.5, 0]), PETAL_OPEN_MAX, 'above the range it stops at the stop');
    eq(petalOpen(-0.9, 0, 0, 0, 0, [0.5, 0.5, 0]), -PETAL_OPEN_MAX, 'below the range it stops at the stop');
  });

  test('pods: 3D-1 petalOpen: lag, flutter and spread act as documented and never pass the stop', () => {
    const slow: PetalVar = [1, 0, 0], fast: PetalVar = [0.25, 0, 0];
    // the throttle closes the nozzle (rate < 0): the slow actuator is still more open, by exactly the difference of the lags
    const closing = petalOpen(0, -2, 0, 0, 0, slow) - petalOpen(0, -2, 0, 0, 0, fast);
    ok(near(closing, (1 - 0.25) * PETAL_LAG * 2), `closing: the slow petal trails by ${closing.toFixed(4)}`);
    const opening = petalOpen(0, 2, 0, 0, 0, slow) - petalOpen(0, 2, 0, 0, 0, fast);
    ok(near(opening, -(1 - 0.25) * PETAL_LAG * 2), `opening: the slow petal is still more closed (${opening.toFixed(4)})`);
    eq(petalOpen(0.1, -2, 0, 0, 0, slow), petalOpen(0.1, -2, 0, 0, 7, slow), 'without flutter the phase does not matter');
    // flutter: amplitude exactly `flutter`, mean zero over a turn
    let lo = 9, hi = -9, sum = 0;
    for (let i = 0; i < 1000; i++) { const o = petalOpen(0, 0, 0.03, 0, 0, [0.5, i / 1000, 0]); lo = Math.min(lo, o); hi = Math.max(hi, o); sum += o; }
    ok(near(hi, 0.03, 1e-4) && near(lo, -0.03, 1e-4), `flutter swings +-0.03 (${lo.toFixed(5)} .. ${hi.toFixed(5)})`);
    ok(Math.abs(sum / 1000) < 1e-6, 'and has no mean');
    ok(near(petalOpen(0, 0, 0, 0.02, 0, [0.5, 0, -0.5]), -0.01) && near(petalOpen(0, 0, 0, 0.02, 0, [0.5, 0, 1]), 0.02), 'spread * bias is the static offset');
    // random sweep: never beyond the stop, even for absurd inputs
    let s = 1234567, worst = 0;
    const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 20000; i++) {
      const o = petalOpen((rnd() * 2 - 1) * 0.86, (rnd() * 2 - 1) * 50, rnd() * 2, rnd() * 2, rnd() * 100, [rnd(), rnd(), rnd() * 2 - 1]);
      worst = Math.max(worst, Math.abs(o));
    }
    ok(worst <= PETAL_OPEN_MAX, `20000 random inputs stay within +-${PETAL_OPEN_MAX} (largest ${worst})`);
  });

  test('pods: 3D-1 load functions and the rate filter', () => {
    eq(petalFlutter(0), 0, 'no boost, no flutter'); eq(petalFlutter(-1), 0, 'a negative boost counts as none');
    eq(petalFlutter(1), PETAL_FLUTTER, 'full boost: the amplitude'); eq(petalFlutter(3), PETAL_FLUTTER, 'capped');
    ok(petalFlutter(0.3) < petalFlutter(0.6), 'rises with the boost');
    eq(petalSpread(0, 0), 0, 'rest: no offset'); eq(petalSpread(1, 0), PETAL_SPREAD_THROTTLE, 'full throttle'); eq(petalSpread(0, 1), PETAL_SPREAD_BOOST, 'full boost');
    eq(petalSpread(1, 1), PETAL_SPREAD_THROTTLE + PETAL_SPREAD_BOOST, 'they add'); eq(petalSpread(5, 5), petalSpread(1, 1), 'capped'); eq(petalSpread(-1, -1), 0, 'never negative');
    eq(petalPhase(0), 0, 'phase 0 at time 0');
    for (const t of [0.01, 1, 33.3, 120, 599.9]) ok(petalPhase(t) >= 0 && petalPhase(t) < TAU && near(Math.sin(petalPhase(t)), Math.sin(t * 47), 1e-9), `phase at ${t} s is the common flutter's phase`);
    eq(stepPetalRate(0, 0, 1 / 60), 0, 'no change from rest stays exactly 0');
    eq(stepPetalRate(-1.5, 3, 0), -1.5, 'dt = 0: unchanged'); eq(stepPetalRate(-1.5, 3, -1), -1.5, 'dt < 0: unchanged'); eq(stepPetalRate(2, 3, Number.NaN), 2, 'dt NaN: unchanged');
    let r = 0;
    for (let i = 0; i < 120; i++) r = stepPetalRate(r, -2 / 60, 1 / 60);
    ok(Math.abs(r + 2) < 0.02, `a steady slope of -2 per second is found (${r.toFixed(4)})`);
    for (let i = 0; i < 60; i++) r = stepPetalRate(r, 0, 1 / 60);
    ok(Math.abs(r) < 1e-5, `and dies away within a second (${r.toExponential(2)})`);
    ok(Math.abs(stepPetalRate(0, 100, 1 / 60)) <= PETAL_RATE_MAX && Math.abs(stepPetalRate(0, -100, 1 / 60)) <= PETAL_RATE_MAX, 'one huge step cannot pass the cap');
  });

  test('pods: 3D-1 DriveRig: rest is exactly zero, throttle and boost feed the petals, the common command is unchanged', () => {
    const d = new DriveRig(), pose = new SteerRig().pose;
    for (let i = 0; i < 600; i++) d.step(1 / 60, i / 60, 0, 0, 0, pose);
    for (const b of [d.left, d.right]) {
      eq([b.rate, b.flutter, b.spread], [0, 0, 0], 'at rest rate, flutter and spread are exactly 0');
      eq(b.open, nozzleAperture(0, 0), 'and the common command is the idle aperture');
    }
    let t = 10, minRate = 0;
    for (let i = 0; i < 20; i++) { t += 1 / 60; d.step(1 / 60, t, i / 19, 0, 0, pose); minRate = Math.min(minRate, d.left.rate); }
    ok(minRate < -0.5, `a throttle step closes the nozzle: negative rate (${minRate.toFixed(2)})`);
    ok(d.left.spread > 0 && d.left.flutter === 0, 'under throttle: offset yes, flutter no (no boost)');
    for (let i = 0; i < 300; i++) { t += 1 / 60; d.step(1 / 60, t, 1, 0, 0, pose); }
    ok(Math.abs(d.left.rate) < 1e-4, `at a steady throttle the rate dies away (${d.left.rate.toExponential(2)})`);
    for (let i = 0; i < 10; i++) { t += 1 / 60; d.step(1 / 60, t, 1, 1, 0, pose); }
    ok(d.left.flutter > 0 && d.left.flutter === petalFlutter(d.left.boost), 'boost: flutter from the bank\'s own boost');
    for (const b of [d.left, d.right]) {
      const want = Math.min(0.86, Math.max(-0.86, nozzleAperture(b.throttle, b.boost) + b.boost * 0.016 * Math.sin(t * 47)));
      eq(b.open, want, 'the common command keeps its formula, with the common flutter');
      eq(b.petalPhase, petalPhase(t), 'the phase belongs to the same clock');
    }
  });

  test('pods: 3D-1 geometry: aPetVar on every petal vertex, one value per petal, the seal is the mean, fixed parts stay 0', () => {
    let round = 0, flat = 0, outerTotal = 0;
    for (const def of PODS) {
      const { spec } = podLayout(def).engines[0], plan = nozzlePlanFor(def.id);
      for (const seg of [12, 24, 40]) {
        const eg = engineGeo(spec, seg), a = eg.petals.attributes;
        const pos = a.position, pet = a.aPet, meta = a.aPetMeta, pv = a.aPetVar;
        ok(!!pv && pv.itemSize === 3 && pv.count === pos.count, `${def.id} seg ${seg}: aPetVar has one value per vertex`);
        if (eg.hard.nozzle.slot) {
          flat++;
          let nz = 0; for (let i = 0; i < pv.count * 3; i++) if (pv.array[i] !== 0) nz++;
          eq(nz, 0, `${def.id} seg ${seg}: the flat nozzle moves as one plate (all 0, the documented limit)`);
          continue;
        }
        round++;
        const groups = new Map<string, Set<string>>(); // direction + kind class -> the values seen
        for (let i = 0; i < pos.count; i++) {
          const kind = meta.getY(i), v = [pv.getX(i), pv.getY(i), pv.getZ(i)];
          if (kind === 4) { eq(key(v), '0,0,0', `${def.id} seg ${seg}: the induction collar is a fixed ring`); continue; }
          const cls = kind === 1 ? 'seal' : 'petal'; // outer petal, its ribs and links share one value; the seal has its own direction
          const k = `${cls}:${pet.getX(i).toFixed(5)},${pet.getY(i).toFixed(5)}`;
          if (!groups.has(k)) groups.set(k, new Set());
          groups.get(k)!.add(key(v));
        }
        let split = 0; groups.forEach((s) => { if (s.size !== 1) split++; });
        eq(split, 0, `${def.id} seg ${seg}: every petal carries exactly one value on all its vertices`);
        const outer = [...groups.keys()].filter((k) => k.startsWith('petal:'));
        const np = outer.length;
        if (seg === 40) {
          outerTotal += np;
          const seed = petalSeed(plan.style, plan.finish, np);
          const want = Array.from({ length: np }, (_, q) => petalVar(q, np, seed));
          const wantKeys = new Set(want.map(key)), got = new Set(outer.map((k) => [...groups.get(k)!][0]));
          eq([...got].sort().join('|'), [...wantKeys].sort().join('|'), `${def.id}: the petals carry the values of petalVar(q, ${np}, seed)`);
          const means = new Set(want.map((v, q) => key(petalMean(v, want[(q + 1) % np]))));
          for (const k of groups.keys()) if (k.startsWith('seal:')) ok(means.has([...groups.get(k)!][0]), `${def.id}: a seal carries the mean of its two neighbours`);
        }
      }
    }
    ok(round >= 20 && flat >= 1, `${round / 3} round and ${flat / 3} flat nozzle designs among the 26 racers`);
    ok(outerTotal > 100, `${outerTotal} primary petals checked at the top stage`);
  });

  test('pods: 3D-1 source: the shader formula, the wiring, the pure module', () => {
    const mat = strip(readFileSync('src/game/podMaterials.ts', 'utf8'));
    const p0 = mat.indexOf('export function petalMaterial'), p1 = mat.indexOf('\n}\n', p0);
    ok(p0 > 0 && p1 > p0, 'the petal material is found');
    const petal = mat.slice(p0, p1);
    ok(/import \{ PETAL_LAG, PETAL_OPEN_MAX, TAU \} from '\.\/podPetals';/.test(mat), 'the constants come from podPetals');
    ok(/const PV = attribute\('aPetVar', 'vec3'\);/.test(petal), 'the material reads aPetVar');
    ok(/const open = clamp\(\s*userDataN\('open', 'float'\)\s*\.sub\(PV\.x\.mul\(PETAL_LAG\)\.mul\(userDataN\('petalRate', 'float'\)\)\)\s*\.add\(userDataN\('petalFlutter', 'float'\)\.mul\(sin\(userDataN\('petalPhase', 'float'\)\.add\(PV\.y\.mul\(TAU\)\)\)\)\)\s*\.add\(userDataN\('petalSpread', 'float'\)\.mul\(PV\.z\)\),\s*-PETAL_OPEN_MAX, PETAL_OPEN_MAX\);/.test(petal), 'the formula is the CPU twin petalOpen: open - lag * LAG * rate + flutter * sin(phase0 + phase * TAU) + spread * bias, clamped');
    eq((petal.match(/userDataN\('open', 'float'\)/g) || []).length, 1, 'the common command is read once');
    ok(/const axial = open\.mul\(tip\)\.mul\(0\.085\);/.test(petal) && /const radial = vec2\(A\.x, A\.y\)\.mul\(A\.z\)\.mul\(open\);/.test(petal) && /const ang = open\.mul\(0\.44\)\.mul\(smoothstep\(0\.0, 0\.12, tip\)\);/.test(petal), 'axial travel, radial travel and normal tilt use the per-petal opening');
    const rot = strip(readFileSync('src/game/rotor.ts', 'utf8'));
    ok(/import \{ petalFlutter, petalPhase, petalSpread, stepPetalRate \} from '\.\/podPetals';/.test(rot), 'rotor.ts imports the four functions');
    ok(/const base = nozzleAperture\(this\.throttle, this\.boost\);\s*this\.open = THREE\.MathUtils\.clamp\(base \+ this\.boost \* 0\.016 \* Math\.sin\(time \* 47\), -0\.86, 0\.86\);/.test(rot), 'the common command keeps its formula and its flutter');
    ok(/this\.rate = this\.prevBase === this\.prevBase \? stepPetalRate\(this\.rate, base - this\.prevBase, dt\) : 0;/.test(rot) && /this\.flutter = petalFlutter\(this\.boost\); this\.spread = petalSpread\(this\.throttle, this\.boost\); this\.petalPhase = petalPhase\(time\);/.test(rot), 'the Outlet feeds rate, flutter, spread and phase');
    const mod = strip(readFileSync('src/game/podModel.ts', 'utf8'));
    eq((mod.match(/userData\.petalRate = /g) || []).length, 4, 'podModel.ts: two creation sites and two update sites write the four values');
    eq((mod.match(/pm\.userData\.petalRate = 0; pm\.userData\.petalFlutter = 0; pm\.userData\.petalSpread = 0; pm\.userData\.petalPhase = 0;/g) || []).length, 2, 'both creation sites start at 0');
    ok(/p\.m\.userData\.petalRate = dead \? 0 : bank\.rate; p\.m\.userData\.petalFlutter = dead \? 0 : bank\.flutter; p\.m\.userData\.petalSpread = dead \? 0 : bank\.spread; p\.m\.userData\.petalPhase = bank\.petalPhase;/.test(mod), 'a dead opponent engine: rate, flutter and spread 0');
    ok(/p\.m\.userData\.petalRate = out \? 0 : bank\.rate; p\.m\.userData\.petalFlutter = out \? 0 : bank\.flutter; p\.m\.userData\.petalSpread = out \? 0 : bank\.spread; p\.m\.userData\.petalPhase = bank\.petalPhase;/.test(mod), 'a lost engine of the player: rate, flutter and spread 0');
    const noz = strip(readFileSync('src/game/podNozzles.ts', 'utf8'));
    ok(/b\.var\.push\(b\.cur\[0\], b\.cur\[1\], b\.cur\[2\]\);/.test(noz), 'pushV writes the current value');
    ok(/const seed = petalSeed\(plan\.style, plan\.finish, np\);/.test(noz) && /b\.cur = pv\[q\];/.test(noz) && /b\.cur = petalMean\(pv\[q\], pv\[\(q \+ 1\) % np\]\);/.test(noz) && /b\.cur = \[0, 0, 0\];/.test(noz), 'petal, seal and fixed parts get their values');
    ok(/g\.setAttribute\('aPetVar', new THREE\.Float32BufferAttribute\(b\.var, 3\)\);/.test(noz), 'the geometry carries aPetVar');
    const audit = strip(readFileSync('tools/ci/pods.ts', 'utf8'));
    eq((audit.match(/'aPet', 'aPetMeta', 'aPetVar'/g) || []).length, 2, 'the pod audit lists aPetVar for the player and for the rivals');
    ok(!/^\s*import\s/m.test(strip(readFileSync('src/game/podPetals.ts', 'utf8'))), 'podPetals.ts stays pure: no import');
  });
}
