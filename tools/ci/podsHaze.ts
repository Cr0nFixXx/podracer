// ===== 3D-3-1: das Hitzeflimmern als Volumen um den Strahl, Zahlen und CPU-Zwilling (src/game/podHaze.ts) =====
// Teil der Modultests von Teil 3 (aufgerufen aus unitPods.ts). Plan: docs/verlauf/teil3/3D-3.md, Abschnitt 3D-3-0. Reine Zahlen: kein Bild, kein Spielverhalten, kein Shader (der kommt in 3D-3-2).
// Die Erwartungswerte unten sind **unabhaengig von Hand (Python) gerechnet**, nicht aus dem Modul gelesen (sonst waere es ein Selbstvergleich und keine Mutation schluege an):
//  (1) Tabelle, gefroren, und: sie ist die Zahlenfolge von HEUTE (Game.ts emitPod, render/grade.ts), im Quelltext gegengelesen, damit das Aussehen bleibt (Abnahme A3),
//  (2) Laenge, Radius, Gewicht, Entfernung, Slot-Gewicht von Hand, (3) Profil, (4) Sehstrahl gegen Achse mit Tiefentor (sechs Beispiele + Tor-Kante), (5) Kontrolle: Gewicht 0, Staerke 0, schlechte
//  Eingaben geben genau 0, (6) Bereich und Monotonie, (7) Grenzfaelle der Strecke (hinter der Kamera, hinter dem Ende, parallel), (8) die zehn Slots: die zehn naechsten, Reset je Bild, (9) rein.
// Nach 3D-3-5 (altes Flimmern entfernt) entfaellt die Gegenlesung der alten Zahlen in (1): dann ist die Tabelle die einzige Quelle.
import { readFileSync } from 'node:fs';
import { HAZE, HazeSlots, hazeAt, hazeFade, hazeGain, hazeGate, hazeLen, hazeProfile, hazeRadius, hazeSlotWeight, hazeSum, newHazeSlot, type HazeSlot } from '../../src/game/podHaze';
import type { Bench } from './unitPods';

const close = (a: number, b: number, tol = 1e-12) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
const strip = (f: string) => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/\s+/g, '');
/** Achse wie im Beispiel: Austritt im Ursprung, Richtung -z, Laenge 10, Radius 1 */
const slot = (w = 1, over: Partial<HazeSlot> = {}): HazeSlot => ({ ...newHazeSlot(), ax: 0, ay: 0, az: -1, len: 10, radius: 1, w, ...over });
const DOWN: [number, number, number] = [0, -1, 0];
const unit = (x: number, y: number, z: number): [number, number, number] => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };

export function hazeTests({ test, ok, eq }: Bench) {
  test('pods: 3D-3-1 the table is frozen and holds exactly the numbers of today (Game.ts emitPod and render/grade.ts read back from the source), so the look stays', () => {
    ok(Object.isFrozen(HAZE), 'the table is frozen');
    eq({ ...HAZE }, {
      slots: 10, radius: 0.72, radiusBoost: 0.22, lenBase: 2.8, lenBoost: 1.86, lenThrottle: 1, gainBase: 0.22, gainThrottle: 0.56, gainBoost: 0.51, gainHeat: 0.23, gainCap: 1.21, speedK: 0.14, speedRef: 125,
      reachHero: 55, reachRival: 82, fadeFrom: 0.57, scaleRival1: 0.92, scaleRival2: 0.85, widen: 0.32, fadeEnd: 0.53, edgeFrom: 0.04, edgeTo: 2.55, gate: 0.5, maxSum: 1.18,
    }, 'HAZE:');
    const g = strip('src/game/Game.ts'), r = strip('src/game/render/grade.ts');
    for (const [s, what] of [
      ['(0.72+boost*0.22)/dist', 'radius 0.72 + 0.22 boost'], ['2.8+(1.86*boost+pod.input.throttle)*load', 'length 2.8 + (1.86 boost + throttle) load'],
      ['Math.min(1.21,0.22+pod.input.throttle*0.56+boost*0.51+pod.heat*0.23)', 'gain'], ['(1-0.14*Math.min(1,podSpd/125))', 'speed damping'], ['maxDist*0.57', 'fade from 0.57 of the reach'],
      ['emitPod(p,0,55,1.0)', 'hero reach 55'], ['emitPod(r1,6,82,0.92)', 'rival 1: reach 82, scale 0.92'], ['emitPod(r2,8,82,0.85)', 'rival 2: reach 82, scale 0.85'],
    ] as const) ok(g.includes(s), `Game.ts still has today's ${what}`);
    for (const [s, what] of [['smoothstep(0.04,2.55,', 'profile edges 0.04 / 2.55'], ['oneMinus(along.mul(0.32))', 'widening 0.32'], ['oneMinus(along.mul(0.53))', 'end fade 0.53'], ['clamp(weight,0,1.18)', 'sum cap 1.18']] as const)
      ok(r.includes(s), `grade.ts still has today's ${what}`);
    const f = newHazeSlot();
    ok(f.len === 0 && f.w === 0 && f.radius === 0 && f.dist === Infinity && f.az === -1, 'a fresh slot has no weight and no length');
    ok(new HazeSlots().slots.length === 10 && new HazeSlots().n === 0, 'ten slots, none taken');
  });

  test('pods: 3D-3-1 length, radius, gain, fade and slot weight are the formulas of today, worked out by hand (throttle 1, boost 0.5, heat 0.4, speed 62.5, load 0.8, 30 m of a 55 m reach)', () => {
    ok(close(hazeLen(1, 0.5, 0.8), 4.344) && close(hazeRadius(0.5), 0.83), `length ${hazeLen(1, 0.5, 0.8)}, radius ${hazeRadius(0.5)}`);
    ok(close(hazeLen(0, 0, 0), 2.8) && close(hazeRadius(0), 0.72), 'idle: 2.8 m and 0.72 m, whatever the load');
    ok(close(hazeLen(1, 0.5, 0), 2.8), 'no load: the base length only (the load scales throttle and boost)');
    const g = hazeGain(1, 0.5, 0.4, 62.5, 1);
    ok(close(g, 1.04811), `gain ${g}`);
    ok(close(hazeFade(30, 55), 1) && close(hazeFade(40, 55), 0.6965350720622749) && hazeFade(60, 55) === 0 && close(hazeFade(55, 55), 0), 'fade: 1 up to 0.57 of the reach, smooth, 0 at the reach');
    ok(close(hazeSlotWeight(g, 0.8, hazeFade(30, 55)), 0.8384880000000001), `slot weight ${hazeSlotWeight(g, 0.8, 1)}`);
    ok(close(hazeSlotWeight(1.5, 1, 1), 1.21), 'the slot weight is capped at 1.21');
    // (found by the mutations M27 and M30: a fade of exactly 1 and a garbage test that zeroed the scale hid both)
    ok(close(hazeSlotWeight(g, 0.8, 0.6965350720622749), 0.8384880000000001 * 0.6965350720622749) && hazeSlotWeight(1, 1, 0) === 0, 'the distance fade multiplies the slot weight (a fade of 0 gives 0)');
    ok(close(hazeGain(-3, 0, 0, 0, 1), 0.22) && close(hazeGain(9, 0, 0, 0, 1), 0.22 + 0.56 * 1.35), 'the throttle is clamped to 0 ... 1.35 on its own (negative counts as 0, 9 as 1.35), the other inputs untouched');
    ok(close(hazeGain(0, -3, 0, 0, 1), 0.22) && close(hazeGain(0, 9, 0, 0, 1), Math.min(1.21, 0.22 + 0.51 * 1.35)) && close(hazeGain(0, 0, -3, 0, 1), 0.22), 'the boost and the heat are clamped the same way');
    ok(close(hazeGain(1.35, 1.35, 1, 0, 1), 1.21), 'the gain is capped at 1.21 (speed 0, scale 1)');
    ok(close(hazeGain(1, 0, 0, 1e6, 1), (0.22 + 0.56) * (1 - 0.14)), 'speed damps by at most 14 %');
    ok(close(hazeGain(1, 0.5, 0.4, 62.5, 0.5), g * 0.5), 'the scale (rivals) multiplies');
    for (const bad of [NaN, Infinity, -Infinity, -3]) {
      for (const v of [hazeLen(bad, bad, bad), hazeRadius(bad), hazeGain(bad, bad, bad, bad, bad), hazeFade(bad, 55), hazeSlotWeight(bad, bad, bad), hazeProfile(bad)]) ok(Number.isFinite(v) && v >= 0, `garbage ${bad}: ${v}`);
    }
    ok(hazeFade(10, 0) === 0 && hazeFade(10, NaN) === 0 && hazeFade(10, Infinity) === 0, 'a reach that is no length fades everything');
  });

  test('pods: 3D-3-1 the cross profile is 1 in the middle, 0 from 2.55, and worked-out values in between', () => {
    eq([hazeProfile(0), hazeProfile(0.04), hazeProfile(2.55), hazeProfile(9)], [1, 1, 0, 0], 'ends:');
    ok(close(hazeProfile(0.5), 0.9115503826506011) && close(hazeProfile(1), 0.6730478761135203) && close(hazeProfile(1.295), 0.5), `middle values ${hazeProfile(0.5)} ${hazeProfile(1)} ${hazeProfile(1.295)}`);
    let prev = 2;
    for (let q2 = 0; q2 <= 3; q2 += 0.05) { const v = hazeProfile(q2); ok(v <= prev && v >= 0 && v <= 1, `monotone at ${q2}`); prev = v; }
    ok(hazeProfile(-5) === 1, 'a negative square counts as 0');
  });

  test('pods: 3D-3-1 ray against axis with the depth gate, six examples worked out by hand (axis -z from the origin, 10 m, radius 1; ray down from above the axis at z = -4, t = 2)', () => {
    const v = (w: number, c: [number, number, number], T: number) => hazeAt(slot(w), c[0], c[1], c[2], DOWN[0], DOWN[1], DOWN[2], T);
    const mid: [number, number, number] = [0, 2, -4], side: [number, number, number] = [0.5, 2, -4];
    // u = 0.4: the end fade is 1 - 0.53 * 0.4 = 0.788; on the axis the profile is 1
    ok(close(v(1, mid, Infinity), 0.788), `free sight: ${v(1, mid, Infinity)}`);
    ok(v(1, mid, 1) === 0, `a surface in front of the haze (t 1): the haze does not distort it: ${v(1, mid, 1)}`);
    ok(close(v(1, mid, 4), 0.788), `a surface behind the haze (t 4): distorted: ${v(1, mid, 4)}`);
    ok(close(v(1, mid, 2), 0.394), `a surface exactly at the haze: half: ${v(1, mid, 2)}`);
    ok(close(v(1, mid, 2.25), 0.664875), `inside the soft edge (0.25 of the radius behind the middle): 27/32 of 0.788: ${v(1, mid, 2.25)}`);
    ok(close(v(1, side, Infinity), 0.77988347642752), `0.5 m beside the axis: ${v(1, side, Infinity)}`);
    ok(close(v(0.6, side, Infinity), 0.46793008585651197), `the slot weight multiplies: ${v(0.6, side, Infinity)}`);
    ok(close(hazeGate(2, 2, 1), 0.5) && hazeGate(Infinity, 2, 1) === 1 && hazeGate(NaN, 2, 1) === 1 && hazeGate(-Infinity, 2, 1) === 0, 'gate: 0.5 at the edge, 1 for no depth (sky) and for NaN, 0 for a surface at minus infinity');
    ok(hazeGate(1, 2, 0) === 0 && hazeGate(3, 2, 0) === 1 && hazeGate(1, 2, NaN) === 0, 'a haze without radius has a hard edge');
    // the edge is `gate` radii wide: a radius of 2 widens it (0.25 * 2 inside the band instead of 0.25)
    ok(close(hazeGate(2.25, 2, 1), 0.84375) && close(hazeGate(2.5, 2, 2), 0.84375), 'the soft edge is 0.5 radii wide on each side');
  });

  test('pods: 3D-3-1 control: weight 0, strength 0, no length, no radius and every bad input give exactly 0, nothing is NaN', () => {
    const c: [number, number, number] = [0, 2, -4];
    const at = (s: HazeSlot) => hazeAt(s, c[0], c[1], c[2], 0, -1, 0, Infinity);
    ok(at(slot(0)) === 0 && at(slot(-1)) === 0 && at(slot(1, { len: 0 })) === 0 && at(slot(1, { radius: 0 })) === 0 && at(slot(1, { len: -3 })) === 0, 'no weight / length / radius: 0');
    for (const k of ['w', 'len', 'radius', 'ox', 'ax', 'az'] as const) ok(Number.isFinite(at(slot(1, { [k]: NaN }))) && at(slot(1, { [k]: NaN })) >= 0, `NaN in ${k} stays finite`);
    for (const a of [NaN, Infinity]) ok(hazeAt(slot(1), a, 2, -4, 0, -1, 0, Infinity) === 0 && hazeAt(slot(1), 0, 2, -4, a, -1, 0, Infinity) === 0, `a camera or ray with ${a} gives 0`);
    ok(hazeAt(slot(1), 0, 2, -4, 0, -1, 0, NaN) === hazeAt(slot(1), 0, 2, -4, 0, -1, 0, Infinity), 'no depth (NaN) is the old look: the same as the sky');
    const S = [slot(1), slot(0.5)];
    ok(hazeSum(S, 2, 0, 2, -4, 0, -1, 0, Infinity, 0) === 0, 'strength 0: exactly 0');
    ok(hazeSum(S, 0, 0, 2, -4, 0, -1, 0, Infinity, 1) === 0, 'no slot in use: exactly 0');
    ok(hazeSum(S, 2, 0, 2, -4, 0, -1, 0, Infinity, NaN) === 0 && hazeSum(S, 2, 0, 2, -4, 0, -1, 0, Infinity, -2) === 0, 'a broken or negative strength: 0');
    ok(hazeSum(S, 99, 0, 2, -4, 0, -1, 0, Infinity, 1) === hazeSum(S, 2, 0, 2, -4, 0, -1, 0, Infinity, 1), 'n beyond the array counts only the slots there are');
    ok(close(hazeSum(S, 2, 0, 2, -4, 0, -1, 0, Infinity, 1), 1.5 * 0.788) || close(hazeSum(S, 2, 0, 2, -4, 0, -1, 0, Infinity, 1), 1.18), 'two slots add up (capped at 1.18)');
  });

  test('pods: 3D-3-1 the sum is capped at 1.18 and then scaled by the strength', () => {
    const five = [1, 2, 3, 4, 5].map(() => slot(1, { len: 100 }));
    // on the axis at u = 0.04 each slot gives 0.9788; five of them exceed the cap
    const one = hazeAt(five[0], 0, 2, -4, 0, -1, 0, Infinity);
    ok(one > 0.6 && one < 1.21, `one slot ${one}`);
    ok(close(hazeSum(five, 5, 0, 2, -4, 0, -1, 0, Infinity, 1), 1.18), `capped: ${hazeSum(five, 5, 0, 2, -4, 0, -1, 0, Infinity, 1)}`);
    ok(close(hazeSum(five, 5, 0, 2, -4, 0, -1, 0, Infinity, 0.5), 0.59), 'the strength scales the capped sum');
    ok(close(hazeSum(five, 5, 0, 2, -4, 0, -1, 0, Infinity, 1.5), 1.77), 'a strength above 1 is allowed (gfx.heatHaze)');
    ok(close(hazeSum(five, 1, 0, 2, -4, 0, -1, 0, Infinity, 1), one), 'below the cap the sum is the sum');
  });

  test('pods: 3D-3-1 every ray on a grid gives a value in 0 ... weight, and a surface that comes closer never raises it (gate is monotone)', () => {
    const s = slot(1.21, { len: 6, radius: 0.9, ax: 0.6, ay: 0.0, az: -0.8 });
    const vals = [-6, -2, 0, 3, 8];
    let n = 0;
    for (const x of vals) for (const y of vals) for (const z of vals) for (const [ox, oy, oz] of [[0, 0, 0], [0.4, 0.3, -0.2], [-1, 0.5, 0.7], [0.1, -0.1, -3]]) {
      let dx = ox - x + 0.01, dy = oy - y, dz = oz - z; const l = Math.hypot(dx, dy, dz); if (l < 1e-6) continue; dx /= l; dy /= l; dz /= l;
      let prev = Infinity;
      for (const T of [Infinity, 20, 10, 6, 4, 3, 2, 1, 0.5, 0]) {
        const v = hazeAt(s, x, y, z, dx, dy, dz, T);
        ok(Number.isFinite(v) && v >= 0 && v <= 1.21, `(${x},${y},${z}) -> (${ox},${oy},${oz}) T ${T}: ${v}`);
        ok(v <= prev + 1e-12, `(${x},${y},${z}) T ${T}: ${v} > ${prev}`); prev = v; n++;
      }
    }
    ok(n > 1000, `${n} cases`);
  });

  test('pods: 3D-3-1 edge cases of the segment: a camera behind the axis looking away, a ray that meets the axis beyond its end, a ray parallel to the axis', () => {
    // looking up and away from the axis: the nearest point of the ray is its start (t is clamped to 0), 2 m from the axis: q^2 = (2 * 0.872)^2 = 3.04 > 2.55
    ok(hazeAt(slot(1), 0, 2, -4, 0, 1, 0, Infinity) === 0, 'a ray that points away: the start is the nearest point, 2 m off the axis, outside the profile');
    // the ray passes the axis line at z = -14, 4 m beyond the end (10 m): the nearest point of the segment is its end
    ok(hazeAt(slot(1), 0, 2, -14, 0, -1, 0, Infinity) === 0, 'beyond the end the segment is clamped (4 m off the end, outside the profile), not extended');
    // just inside the end the fade is nearly 1 - 0.53
    const endV = hazeAt(slot(1), 0, 2, -9.99, 0, -1, 0, Infinity);
    ok(close(endV, 1 - 0.53 * 0.999, 1e-9), `at the end the weight is 1 - 0.53 u: ${endV}`);
    const par = hazeAt(slot(1), 1, 0, 5, 0, 0, -1, Infinity);
    ok(Number.isFinite(par) && par >= 0 && par <= 1, `a ray parallel to the axis stays finite and in range: ${par}`);
    ok(hazeAt(slot(1), 0, 0, 0, 0, 0, -1, Infinity) > 0.9, 'a ray along the axis from the exit: full');
    // slanted rays (worked out by hand in Python): the first clamp of the segment changes the result here (0.4598 against 0 and 0.4534 against 0.4430 without it)
    const u2 = unit(0, -0.2, 1), u3 = unit(0.2, -1, 0.6);
    const s2 = hazeAt(slot(1), 0.3, 0.5, -16, u2[0], u2[1], u2[2], Infinity), s3 = hazeAt(slot(1), 0.2, 1.2, -11.5, u3[0], u3[1], u3[2], Infinity);
    ok(close(s2, 0.45984763807435813, 1e-9), `slanted ray across the far end: ${s2}`);
    ok(close(s3, 0.45340587263827525, 1e-9), `slanted ray just beyond the end: ${s3}`);
  });

  test('pods: 3D-3-1 the result does not depend on where the haze is or how the axes point: the same picture moved and turned gives the same weight', () => {
    // the six rays of the examples above, each with the axis -z and the origin at 0 as reference
    const cases: [number, number, number, number, number, number, number][] = [
      [0, 2, -4, 0, -1, 0, Infinity], [0.5, 2, -4, 0, -1, 0, Infinity], [0, 2, -4, 0, -1, 0, 2.25], [0, 2, -4, 0, -1, 0, 1],
      [0.3, 0.5, -16, ...unit(0, -0.2, 1), Infinity], [0.2, 1.2, -11.5, ...unit(0.2, -1, 0.6), Infinity], [0.7, -1.1, -2, ...unit(-0.3, 0.8, -0.4), 5], [-1.2, 0.4, -7, ...unit(0.5, 0.1, -0.9), 9],
    ];
    // a turn by 0.7 rad about the axis (1, 2, 3) (Rodrigues) and a shift
    const k = unit(1, 2, 3), ang = 0.7, ca = Math.cos(ang), sa = Math.sin(ang);
    const rot = (x: number, y: number, z: number): [number, number, number] => {
      const kx = k[0], ky = k[1], kz = k[2], dot = kx * x + ky * y + kz * z;
      return [x * ca + (ky * z - kz * y) * sa + kx * dot * (1 - ca), y * ca + (kz * x - kx * z) * sa + ky * dot * (1 - ca), z * ca + (kx * y - ky * x) * sa + kz * dot * (1 - ca)];
    };
    const sh: [number, number, number] = [10, 5, -3];
    for (const [cx, cy, cz, dx, dy, dz, T] of cases) {
      const ref = hazeAt(slot(0.9), cx, cy, cz, dx, dy, dz, T);
      const sc = rot(cx, cy, cz), sd = rot(dx, dy, dz), sa2 = rot(0, 0, -1);
      const moved = slot(0.9, { ox: sh[0], oy: sh[1], oz: sh[2] });
      ok(close(hazeAt(moved, cx + sh[0], cy + sh[1], cz + sh[2], dx, dy, dz, T), ref, 1e-9), `shifted: ${ref}`);
      const turned = slot(0.9, { ax: sa2[0], ay: sa2[1], az: sa2[2] });
      ok(close(hazeAt(turned, sc[0], sc[1], sc[2], sd[0], sd[1], sd[2], T), ref, 1e-9), `turned: ${ref} against ${hazeAt(turned, sc[0], sc[1], sc[2], sd[0], sd[1], sd[2], T)}`);
      ok(close(hazeAt({ ...turned, ox: sh[0], oy: sh[1], oz: sh[2] }, sc[0] + sh[0], sc[1] + sh[1], sc[2] + sh[2], sd[0], sd[1], sd[2], T), ref, 1e-9), 'turned and shifted');
    }
    ok(hazeAt(slot(1), 0, 2, -4, 0, -1, 0, Infinity) > 0.7, 'the reference is not 0 (else the comparison proves nothing)');
    // the axes +x and +y with the camera placed the same way relative to the haze: 0.788 again
    ok(close(hazeAt(slot(1, { ax: 1, ay: 0, az: 0 }), 4, 2, 0, 0, -1, 0, Infinity), 0.788) && close(hazeAt(slot(1, { ax: 0, ay: 1, az: 0 }), 2, 4, 0, -1, 0, 0, Infinity), 0.788), 'axis +x and axis +y: the same 0.788');
  });

  test('pods: 3D-3-1 the ten slots keep the ten nearest of any order, a new stamp resets them, a distance that is no number is refused', () => {
    let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    for (let round = 0; round < 20; round++) {
      const ds = Array.from({ length: 25 }, (_, i) => i + 1 + 0.5);
      for (let i = ds.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [ds[i], ds[j]] = [ds[j], ds[i]]; }
      const H = new HazeSlots();
      for (const d of ds) { const s = H.claim(7, d); if (s) s.w = d; }
      const got = H.slots.map(s => s.dist).sort((a, b) => a - b);
      eq(got, [1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5, 9.5, 10.5], `round ${round}: the ten nearest:`);
      ok(H.n === 10, 'ten taken');
      ok(H.slots.every(s => s.w === s.dist), `round ${round}: a replaced slot carries the values of the new one (no mix)`);
    }
    const H = new HazeSlots();
    for (let i = 0; i < 12; i++) H.claim(1, i + 1);
    ok(H.claim(1, 10) === null, 'at the same distance as the farthest taken one: refused');
    ok(H.n === 10, 'still ten');
    ok(H.claim(2, 50) !== null && H.n === 1, 'a new stamp starts again: one taken');
    for (const bad of [NaN, -1, Infinity, -Infinity]) ok(H.claim(2, bad) === null && H.n === 1, `distance ${bad}: refused, nothing taken`);
    const z = H.claim(2, 0); ok(z !== null && H.n === 2, 'distance 0 is valid');
    ok(new HazeSlots().claim(NaN, 3) !== null, 'even a NaN stamp works (the first frame)');
  });

  test('pods: 3D-3-1 the module is pure: no three.js, no random, no clock, no DOM', () => {
    const src = strip('src/game/podHaze.ts');
    ok(!/from'three/.test(src) && !/require\(/.test(src), 'no three.js import');
    ok(!/Math\.random|Date\.now|performance\.now|document\.|window\./.test(src), 'no random, no clock, no DOM');
    ok(/exportconstHAZE=Object\.freeze\(\{/.test(src), 'the table is frozen in the source');
  });
}
