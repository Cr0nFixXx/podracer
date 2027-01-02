// ===== 3D-3-3a: die Speisung des Hitzeflimmerns (podHaze.ts `hazeFeed`, podJets.ts `update`, podModel.ts `haze`) =====
// Teil der Modultests von Teil 3 (aufgerufen aus unitPods.ts). Plan: docs/verlauf/teil3/3D-3.md, Abschnitt „3D-3-3: Plan der Aufteilung“. Kein Bild, kein Shader: nichts liest die Slots (`HEAT.mode` 0).
// Gehalten wird hier:
//  (1) `hazeFeed` von Hand (Python, unabhaengig, nicht aus dem Modul gelesen): Spieler und Gegner, Reichweite, Last, Leerlauf, Vollgas, Abstand ausserhalb,
//  (2) `hazeFeed` gegen die Formeln des ALTEN Pfads (Game.ts `emitPod`), hier einzeln ausgeschrieben, ueber ein Raster von 8640 Eingaben,
//  (3) schlechte Eingaben, `out` wird beschrieben (keine Speicheranforderung je Aufruf),
//  (4) `PodJets.update` wirklich gelaufen, mit einem Stand-in-Pod (`Object.create(PodJets.prototype)`, ein Feld `HeatField` fuer sich): wer meldet sich, mit welchen Zahlen, und wer nicht
//      (ausgeschaltet, Pod versteckt, Triebwerk aus, Mittel- und Fernstufe, Gewicht 0, Reichweite),
//  (5) die Verdrahtung im Quelltext von podModel.ts (ein `haze` je Bauweg, Spieler `true`, Gegner `false`, beide `update` schreiben es zuerst), Game.ts und grade.ts kennen `HEAT` nicht.
import { readFileSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import { HAZE, hazeFeed, newHazeFeed } from '../../src/game/podHaze';
import { newJetDamage, newJetSpec } from '../../src/game/podJet';
import { PodJets } from '../../src/game/podJets';
import { HEAT, HeatField } from '../../src/game/render/heat';
import type { Bench } from './unitPods';

const close = (a: number, b: number, tol = 1e-12) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
const strip = (f: string) => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/\s+/g, '');
/** wie THREE.MathUtils.smoothstep(x, min, max), hier ausgeschrieben */
const sstep = (x: number, a: number, b: number) => { if (x <= a) return 0; if (x >= b) return 1; const t = (x - a) / (b - a); return t * t * (3 - 2 * t); };
/** der alte Pfad (Game.ts `emitPod`), Zahl fuer Zahl: Gewicht eines Slots */
const oldWeight = (thr: number, boost: number, heat: number, spd: number, scale: number, load: number, dist: number, reach: number) => {
  const w0 = Math.min(1.21, 0.22 + thr * 0.56 + boost * 0.51 + heat * 0.23) * (1 - 0.14 * Math.min(1, spd / 125)) * scale;
  return Math.min(1.21, w0 * load) * (1 - sstep(dist, reach * 0.57, reach));
};

interface Rig { pj: PodJets; field: HeatField; pod: Record<string, unknown>; trails: number[]; sets: { n: number }; vols: { mesh: { visible: boolean } }[] }

/** ein PodJets mit zwei Triebwerken (links Last 0,8, rechts 0,5) auf einem Stand-in-Pod: Austritt bei (-/+1,5; 1; -2 - Abstand), Achse (0, 0, -1); die Kamera des Feldes steht bei `cam` */
function rig(o: { hero?: boolean; near?: boolean; out?: boolean[]; loads?: [number, number]; cam?: [number, number, number]; enabled?: boolean; heat?: number; speed?: number } = {}): Rig {
  const field = new HeatField();
  field.camPos.value.set(...(o.cam ?? [0, 1, 28]));
  const trails: number[] = [], sets = { n: 0 }, loads = o.loads ?? [0.8, 0.5];
  const near = o.near ?? true;
  const pod = {
    plumes: [] as THREE.Mesh[], engineOut: o.out ?? [false, false], nearStage: () => near, jetDamage: newJetDamage(),
    haze: { hero: o.hero ?? true, heat: o.heat ?? 0.4, speed: o.speed ?? 62.5 },
    drive: { bank: (side: number) => ({ load: side < 0 ? loads[0] : loads[1], pinch: 1 }) },
    exhaustWorld: (i: number, _t: number, p: THREE.Vector3, a: THREE.Vector3 | undefined, trail: number) => { trails.push(trail); p.set(i === 0 ? -1.5 : 1.5, 1, -2 - trail); a?.set(0, 0, -1); },
  };
  const vols = [0, 1].map(() => ({ mesh: { visible: false }, set: () => { sets.n++; } }));
  const jets = [0, 1].map((engine) => ({ engine, side: engine === 0 ? -1 : 1, vol: vols[engine], cones: [] as THREE.Mesh[], info: { exit: new THREE.Vector3(), axis: new THREE.Vector3(), spec: newJetSpec(), start: 0.3, radius: 0.5, style: 'turbine' } }));
  const pj = Object.create(PodJets.prototype) as PodJets;
  Object.assign(pj, { pod, jets, color: new THREE.Color(), enabled: o.enabled ?? true, heat: field, hzO: new THREE.Vector3(), hzA: new THREE.Vector3(), feed: newHazeFeed() });
  return { pj, field, pod, trails, sets, vols };
}
const dist0 = (e: number, cam: [number, number, number]) => Math.hypot((e === 0 ? -1.5 : 1.5) - cam[0], 1 - cam[1], -2.56 - cam[2]);

export function feedTests({ test, ok, eq }: Bench) {
  test('pods: 3D-3-3a hazeFeed by hand (player and rival, reach, load, idle, full throttle, out of reach; values worked out in Python, not read from the module)', () => {
    // throttle 1, boost 0.5, heat 0.4, speed 62.5, load 0.8
    const a = hazeFeed(1, 0.5, 0.4, 62.5, 0.8, 30, true);
    ok(close(a.len, 4.344) && close(a.radius, 0.83) && close(a.w, 0.8384880000000001), `player 30 m: ${JSON.stringify(a)}`);
    ok(close(hazeFeed(1, 0.5, 0.4, 62.5, 0.8, 40, true).w, 0.5840362995033529), 'player 40 m: the fade has started (0.6965 x 0.8385)');
    ok(close(hazeFeed(1, 0.5, 0.4, 62.5, 0.8, 60, false).w, 0.506158417936522), 'rival 60 m: scale 0.885 and reach 82 m (fade 0.6821)');
    eq(hazeFeed(1, 0.5, 0.4, 62.5, 0.8, 60, true).w, 0, 'the player has no haze at 60 m (reach 55 m) where the rival still has:');
    eq([hazeFeed(1, 0.5, 0.4, 62.5, 0.8, 55, true).w, hazeFeed(1, 0.5, 0.4, 62.5, 0.8, 82, false).w], [0, 0], 'at the reach the weight is 0 (player 55 m, rival 82 m):');
    const idle = hazeFeed(0, 0, 0, 0, 1, 10, true);
    ok(close(idle.len, 2.8) && close(idle.radius, 0.72) && close(idle.w, 0.22), `idle, load 1: ${JSON.stringify(idle)}`);
    const full = hazeFeed(1.35, 1.35, 1.35, 0, 1, 5, true);
    ok(close(full.len, 6.661) && close(full.radius, 1.017) && close(full.w, 1.21), `full throttle and boost: ${JSON.stringify(full)} (the weight is capped at 1.21)`);
    eq(hazeFeed(1, 0.5, 0.4, 62.5, 0, 10, true).w, 0, 'no load: no weight (the engine bank is idle):');
    ok(close(hazeFeed(1, 0.5, 0.4, 62.5, 0, 10, true).len, 2.8), 'no load: the length is the base only');
  });

  test('pods: 3D-3-3a hazeFeed equals the formulas of the old path (Game.ts emitPod) on a grid of 8640 inputs, player and rival', () => {
    let n = 0, worst = 0, bad = '';
    for (const thr of [0, 0.3, 1]) for (const boost of [0, 0.6, 1, 1.35]) for (const heat of [0, 0.5, 1.2]) for (const spd of [0, 40, 125, 300]) for (const load of [0, 0.35, 1])
      for (const dist of [0, 2, 20, 31.35, 45, 55, 70, 81, 82, 100]) for (const hero of [true, false]) {
        const f = hazeFeed(thr, boost, heat, spd, load, dist, hero);
        const w = oldWeight(thr, boost, heat, spd, hero ? 1.0 : 0.885, load, dist, hero ? 55 : 82);
        const len = 2.8 + (1.86 * boost + thr) * load, rad = 0.72 + boost * 0.22;
        const e = Math.max(Math.abs(f.w - w), Math.abs(f.len - len), Math.abs(f.radius - rad));
        n++;
        if (e > worst) { worst = e; bad = `thr ${thr} boost ${boost} heat ${heat} spd ${spd} load ${load} dist ${dist} hero ${hero}: ${JSON.stringify(f)} vs w ${w} len ${len} rad ${rad}`; }
      }
    eq(n, 8640, 'grid size:');
    ok(worst < 1e-12, `worst difference ${worst} at ${bad}`);
  });

  test('pods: 3D-3-3a hazeFeed: bad inputs give finite numbers and weight 0 for a bad distance, `out` is written (no allocation per call)', () => {
    for (const bad of [NaN, Infinity, -Infinity, -3]) {
      const f = hazeFeed(bad, bad, bad, bad, bad, 10, true);
      ok(Number.isFinite(f.len) && Number.isFinite(f.radius) && Number.isFinite(f.w) && f.len >= 0 && f.radius >= 0 && f.w >= 0, `garbage ${bad}: ${JSON.stringify(f)}`);
      eq(hazeFeed(1, 0.5, 0.4, 62.5, 0.8, bad, true).w, 0, `distance ${bad}: weight 0 (not the weight of a pod at 0 m):`);
      eq(hazeFeed(1, 0.5, 0.4, 62.5, 0.8, bad, false).w, 0, `distance ${bad} (rival): weight 0:`);
    }
    const o = newHazeFeed();
    ok(hazeFeed(1, 0.5, 0.4, 62.5, 0.8, 30, true, o) === o && close(o.w, 0.8384880000000001), 'the given `out` is written and returned');
    hazeFeed(0, 0, 0, 0, 1, 10, true, o);
    ok(close(o.w, 0.22) && close(o.len, 2.8), 'the next call overwrites it');
    const p = hazeFeed(1, 0.5, 0.4, 62.5, 0.8, 30, true), q = hazeFeed(0, 0, 0, 0, 1, 10, true);
    ok(p !== q && close(p.w, 0.8384880000000001) && close(q.w, 0.22), 'without `out` every call gets a fresh object');
  });

  test('pods: 3D-3-3a PodJets.update reports every live engine of the near stage to the field: exit 0.56 m behind the nozzle, axis, length, radius, weight, distance', () => {
    const r = rig();
    r.pj.update(12.5, 1, 0.5);
    eq(r.field.count(12.5), 2, 'two engines, two slots:');
    eq(r.trails.filter((t) => t === 0).length, 2, 'the old call (trail 0, for the jet itself) is still made once per engine:');
    eq(r.trails.filter((t) => t === 0.56).length, 2, 'and one more per engine at 0.56 m (the point of the old haze):');
    eq(r.sets.n, 2, 'both volumes were set as before:');
    const cam: [number, number, number] = [0, 1, 28];
    const want = [[0, 0.8], [1, 0.5]] as const;
    for (const [e, load] of want) {
      const s = r.field.set.slots.find((x) => x.ox === (e === 0 ? -1.5 : 1.5))!;
      ok(!!s, `slot of engine ${e} found`);
      const d = dist0(e, cam);
      ok(close(s.oy, 1) && close(s.oz, -2.56) && s.ax === 0 && s.ay === 0 && s.az === -1, `engine ${e}: exit ${s.ox},${s.oy},${s.oz} axis ${s.ax},${s.ay},${s.az}`);
      ok(close(s.len, 2.8 + (1.86 * 0.5 + 1) * load) && close(s.radius, 0.83), `engine ${e}: length ${s.len} radius ${s.radius}`);
      ok(close(s.w, oldWeight(1, 0.5, 0.4, 62.5, 1, load, d, 55), 1e-12), `engine ${e}: weight ${s.w} (old path ${oldWeight(1, 0.5, 0.4, 62.5, 1, load, d, 55)})`);
      ok(close(s.dist, d, 1e-12), `engine ${e}: distance ${s.dist} to the camera of the field (${d})`);
    }
    r.pj.update(12.6, 1, 0.5);
    eq(r.field.count(12.6), 2, 'a new frame resets the slots (still two, not four):');
    eq(r.field.count(12.5), 0, 'and the old frame is gone:');
  });

  test('pods: 3D-3-3a PodJets.update: a rival uses its own scale and reach; throttle, boost, heat and speed go to the right places', () => {
    const cam: [number, number, number] = [0, 1, 60];
    const rv = rig({ hero: false, cam });
    rv.pj.update(3, 1, 0.5);
    eq(rv.field.count(3), 2, 'a rival at 62 m still has haze (reach 82 m):');
    const s0 = rv.field.set.slots.find((x) => x.ox === -1.5)!;
    ok(close(s0.w, oldWeight(1, 0.5, 0.4, 62.5, 0.885, 0.8, dist0(0, cam), 82), 1e-12), `rival weight ${s0.w}`);
    const hr = rig({ hero: true, cam });
    hr.pj.update(3, 1, 0.5);
    eq(hr.field.count(3), 0, 'the player at the same distance has none (reach 55 m):');
    // Schub 0,2, Boost 0,9, Hitze 1,1, Fahrt 90: jeder Eingang an seiner Stelle
    const mix = rig({ heat: 1.1, speed: 90 });
    mix.pj.update(4, 0.2, 0.9);
    const m0 = mix.field.set.slots.find((x) => x.ox === -1.5)!;
    ok(close(m0.w, oldWeight(0.2, 0.9, 1.1, 90, 1, 0.8, dist0(0, [0, 1, 28]), 55), 1e-12), `mixed inputs: weight ${m0.w}`);
    ok(close(m0.len, 2.8 + (1.86 * 0.9 + 0.2) * 0.8) && close(m0.radius, 0.72 + 0.22 * 0.9), `mixed inputs: length ${m0.len} radius ${m0.radius}`);
  });

  test('pods: 3D-3-3a PodJets.update gives NO slot when it is off, the pod is hidden, the engine is out, the pod is not in the near stage, the weight is 0 or the pod is out of reach', () => {
    const none = (r: Rig, clock: number, what: string) => eq(r.field.count(clock), 0, `${what}: no slot:`);
    const off = rig({ enabled: false }); off.pj.update(5, 1, 0.5); none(off, 5, 'off'); eq(off.trails.length, 0, 'off: the module does not even ask the pod:');
    const hid = rig(); hid.pj.update(5, 1, 0.5, false); none(hid, 5, 'hidden pod'); eq(hid.sets.n, 0, 'hidden pod: no volume is set:');
    ok(hid.vols.every((v) => !v.mesh.visible), 'hidden pod: the volumes are hidden');
    const far = rig({ near: false }); far.pj.update(5, 1, 0.5); none(far, 5, 'not in the near stage');
    const out0 = rig({ out: [true, false] }); out0.pj.update(5, 1, 0.5);
    eq(out0.field.count(5), 1, 'engine 0 is out: only engine 1 reports:');
    eq(out0.field.set.slots[0].ox, 1.5, 'and it is the right one:');
    const out2 = rig({ out: [true, true] }); out2.pj.update(5, 1, 0.5); none(out2, 5, 'both engines out');
    const idle = rig({ loads: [0, 0.5] }); idle.pj.update(5, 1, 0.5);
    eq(idle.field.count(5), 1, 'engine 0 has no load (weight 0): no slot for it, the other reports:');
    const reach = rig({ cam: [0, 1, 200] }); reach.pj.update(5, 1, 0.5); none(reach, 5, 'out of reach (170 m)');
    eq(reach.sets.n, 2, 'out of reach: the jets themselves are still set (only the haze stays out):');
  });

  test('pods: 3D-3-3a the wiring in the source: podModel.ts has one `haze` per builder (player true, rival false), both updates write it first; Game.ts and grade.ts do not know HEAT; the mode stays 0', () => {
    const pm = strip('src/game/podModel.ts');
    eq(pm.split('consthaze={hero:false,heat:0,speed:0};').length - 1, 1, 'the rival builder has its haze (hero false):');
    eq(pm.split('consthaze={hero:true,heat:0,speed:0};').length - 1, 1, 'the player builder has its haze (hero true):');
    const w = 'haze.heat=heat;haze.speed=driver?.vel?Math.hypot(driver.vel.x,driver.vel.z):0;';
    eq(pm.split(w).length - 1, 2, 'both updates write heat and the horizontal speed (as the old path: hypot of x and z):');
    ok(pm.includes('heat=0,driver?:Driver)=>{' + w) && pm.includes('heat:number,driver?:Driver)=>{' + w), 'and write it as their FIRST statement');
    eq(pm.split('exhaustLocal:A.exhaustLocal,haze,exhaustWorld').length - 1, 2, 'both builders return it (after exhaustLocal, in the gap between the older guards: `lamps, jetDamage, smoke:` at the start and `exhaustWorld, flames` in the middle stay whole):');
    eq(pm.split('lamps,jetDamage,smoke:').length - 1, 2, 'the start of the return is still the one the older guard pins:');
    const pj = strip('src/game/podJets.ts');
    ok(pj.indexOf('if(!this.enabled)return;') < pj.indexOf('pod.exhaustWorld(j.engine,clock,this.hzO,this.hzA,0.56);') && pj.indexOf('if(!shown)') < pj.indexOf('this.heat.put('), 'podJets.ts: the feed comes after the off and the hidden checks');
    ok(pj.indexOf('j.vol.set(') < pj.indexOf('this.heat.put(') && pj.indexOf('continue;}') < pj.indexOf('this.heat.put('), 'podJets.ts: and after the near-stage and engine-out `continue`');
    for (const f of ['src/game/Game.ts']) ok(!/HEAT|render\/heat/.test(strip(f)), `${f} does not know the heat field (grade.ts is the reader since 3D-3-3b: podsSwitch.ts holds that)`);
    eq(HEAT.mode, 0, 'the game field is in mode 0:');
    eq([HAZE.slots, HAZE.reachHero, HAZE.reachRival], [10, 55, 82], 'the table the feed reads is unchanged:');
  });
}
