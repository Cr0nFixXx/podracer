// ===== 3D-2a: ein Punkt je Triebwerk fuer Austritt, Duesenlicht und Partikel (src/game/podAssembly.ts `bindExhaust`) =====
// Teil der Modultests von Teil 3 (aufgerufen aus unitPods.ts). Gemessen vor dem Bauen (3D-2a): alle Verbraucher holen die Position ueber GENAU EINE Funktion,
// `visual.exhaustWorld(i, time, point, axis?, trail)`: die Partikel (Game.ts, trail 0, Achse als Richtung), das Duesenlicht (raceLights.ts, trail 0,29), weitere Stellen in Game.ts
// (trail 1,6 / 0,56 / 2,8 + Last, Zweck nicht einzeln gelesen), der Showroom. Sie unterscheiden sich nur im Versatz `trail` entlang der Strahlachse. Dieser Test haelt das fest, bevor 3D-2b den Abgasstrahl
// umbaut: (1) fuer alle 26 Racer, Hero und Rival, jedes Triebwerk: der Austrittspunkt ist `exhaustLocal[i]`, jeder `trail` liegt auf EINEM Strahl durch ihn (Achse = Duesenrichtung),
// (2) ein bewegter, gedrehter Koerper mit geschwenkter Duese: der Punkt geht starr mit, nur die Achse folgt dem Schwenk, (3) `exhaustLocal` = Triebwerksort + `exhaustZ`, und die Flamme
// beginnt davor (`flameZ`) auf derselben Achse, (4) Quelltext-Waechter: kein Verbraucher rechnet die Position selbst aus `exhaustLocal` (nur `.x` fuer die Seite), die Aufrufe bleiben.
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { PILOTS, PODS } from '../../src/game/data';
import { MID_SEG, STACK_TRAVEL, assembleHero, assembleRival, bindExhaust, stackPhase } from '../../src/game/podAssembly';
import { NO_KIT } from '../../src/game/podKitParts';
import { podLayout } from '../../src/game/podLayouts';
import { engineGeo } from '../../src/game/podParts';
import type { Bench } from './unitPods';

const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
const TRAILS = [0, 0.29, 0.56, 1.6, 2.8, 6.1]; // the trail values the real callers pass (nozzle light 0.29; other sites in Game.ts 0.56, 1.6, 2.8) and one far one
const dist = (a: THREE.Vector3, b: THREE.Vector3) => a.distanceTo(b);

type Model = ReturnType<typeof assembleHero> | ReturnType<typeof assembleRival>;
function rig(model: Model) {
  const body = new THREE.Group();
  const engines = model.banks.map((b) => { const g = new THREE.Group(); g.position.copy(b.pivot); body.add(g); return g; }); // as podModel does: one group per bank at its pivot
  const aim = new THREE.Vector3(0, 0, -1);
  return { body, engines, aim, exhaust: bindExhaust(model, body, engines, undefined, aim) };
}
const models = (def: (typeof PODS)[number]): Model[] => {
  const pilot = PILOTS.find((p) => p.id === def.pilotId) ?? PILOTS[0];
  return [assembleHero(def, 12, pilot.head), assembleRival(def, MID_SEG, pilot.head, def.colors, 1, NO_KIT, false)];
};

export function exhaustTests({ test, ok, eq }: Bench) {
  test('pods: 3D-2a one exit point per engine: every trail of every consumer lies on one ray through exhaustLocal (26 racers, hero and rival)', () => {
    let engines = 0, stacked = 0, worst = 0;
    for (const def of PODS) for (const model of models(def)) {
      const r = rig(model); r.body.updateMatrixWorld(true);
      const p = new THREE.Vector3(), q = new THREE.Vector3(), ax = new THREE.Vector3(), ax2 = new THREE.Vector3();
      model.exhaustLocal.forEach((exit, i) => {
        const upper = model.layout.floatingStack && i >= 2, side = exit.x < 0 ? -1 : 1;
        if (upper) stacked++;
        for (const t of [0, 0.37, 1.9]) {
          r.exhaust(i, t, p, ax, 0);
          const want = exit.clone(); if (upper) want.y -= STACK_TRAVEL * stackPhase(side, t);
          worst = Math.max(worst, dist(p, want));
          ok(dist(p, want) < 1e-9, `${def.id} engine ${i} t ${t}: the exit point is exhaustLocal (off by ${dist(p, want)})`);
          ok(dist(ax, new THREE.Vector3(0, 0, -1)) < 1e-9, `${def.id} engine ${i}: the axis of a resting nozzle is straight aft`);
          for (const trail of TRAILS) {
            r.exhaust(i, t, q, ax2, trail);
            const line = q.clone().sub(p).sub(ax2.clone().multiplyScalar(trail)).length();
            ok(line < 1e-9, `${def.id} engine ${i} trail ${trail}: off the ray by ${line}`);
          }
        }
        engines++;
      });
    }
    ok(engines >= 104, `${engines} engines checked (hero and rival of 26 racers)`);
    ok(stacked >= 4, `${stacked} stacked engines checked (they drop with the stack phase: the check follows it)`);
    ok(worst < 1e-9, `the exit is exhaustLocal to ${worst}`);
  });

  test('pods: 3D-2a a moved, turned body with a swivelled nozzle: the point goes along rigidly, the axis follows the swivel', () => {
    let n = 0;
    for (const def of PODS.filter((_, i) => i % 5 === 0)) for (const model of models(def)) {
      const r = rig(model);
      r.body.position.set(3, 1.5, -7); r.body.rotation.set(0.1, 0.7, -0.2); r.body.updateMatrixWorld(true);
      const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), ax = new THREE.Vector3();
      model.exhaustLocal.forEach((exit, i) => {
        if (model.layout.floatingStack && i >= 2) return; // the stack drop has its own check above
        r.aim.set(0, 0, -1); r.exhaust(i, 0, p0, ax, 0);
        ok(dist(p0, exit.clone().applyMatrix4(r.body.matrixWorld)) < 1e-9, `${def.id} engine ${i}: the exit point moves with the body`);
        r.aim.set(0.2, -0.1, -1).normalize(); r.exhaust(i, 0, p1, ax, 0);
        ok(dist(p0, p1) < 1e-9, `${def.id} engine ${i}: swivelling the nozzle does not move the exit point`);
        const want = r.aim.clone().transformDirection(r.body.matrixWorld);
        ok(dist(ax, want) < 1e-9, `${def.id} engine ${i}: the axis is the swivelled direction in the world`);
        for (const trail of TRAILS) { r.exhaust(i, 0, p1, undefined, trail); ok(dist(p1, p0.clone().addScaledVector(want, trail)) < 1e-9, `${def.id} engine ${i} trail ${trail}: on the swivelled ray`); }
        n++;
      });
    }
    ok(n >= 20, `${n} engines checked (six racers, hero and rival, the stacked ones are in the first test)`);
  });

  test('pods: 3D-2a exhaustLocal is the engine place plus exhaustZ, and the flame starts ahead of the exit on the same axis', () => {
    let n = 0, minAhead = Infinity, maxAhead = -Infinity;
    for (const def of PODS) {
      const hero = assembleHero(def, 12, (PILOTS.find((p) => p.id === def.pilotId) ?? PILOTS[0]).head);
      const lay = podLayout(def);
      eq(hero.exhaustLocal.length, lay.engines.length, `${def.id}: one exit per engine`);
      lay.engines.forEach((em, k) => {
        const eg = engineGeo(em.spec, 12), exit = hero.exhaustLocal[k];
        ok(Math.abs(exit.y - em.y) < 1e-12 && Math.abs(exit.z - (em.z + eg.exhaustZ)) < 1e-12, `${def.id} engine ${k}: exhaustLocal is (x, engine y, engine z + exhaustZ)`);
        const ahead = eg.flameZ - eg.exhaustZ; // the flame body starts this far in front of the exit point (towards +Z), on the same x and y (the flame mesh sits at the engine place)
        minAhead = Math.min(minAhead, ahead); maxAhead = Math.max(maxAhead, ahead);
        ok(ahead > 0 && ahead < eg.L, `${def.id} engine ${k}: the flame starts ${ahead.toFixed(3)} m ahead of the exit, inside the engine length ${eg.L}`);
        n++;
      });
    }
    ok(n >= 52, `${n} engines (the flame start measured between ${minAhead.toFixed(3)} and ${maxAhead.toFixed(3)} m ahead of the exit)`);
    if (process.env.EXHAUST_LOG) console.log(`3D-2a: ${n} engines, flame start ${minAhead.toFixed(4)} .. ${maxAhead.toFixed(4)} m ahead of the exit`);
  });

  test('pods: 3D-2a source: every consumer asks exhaustWorld, nobody computes the point from exhaustLocal', () => {
    const files = readdirSync('src/game').filter((f) => f.endsWith('.ts')).map((f) => ['src/game/' + f, strip(readFileSync('src/game/' + f, 'utf8'))] as const);
    for (const [f, s] of files) ok(!/exhaustLocal\[[^\]]*\]\.[yz]\b/.test(s), `${f}: no consumer reads the y or z of an exit point`);
    const get = (f: string) => files.find(([n]) => n === 'src/game/' + f)![1];
    const count = (s: string, re: RegExp) => (s.match(re) || []).length;
    ok(count(get('Game.ts'), /exhaustWorld\(/g) >= 5, 'Game.ts: the particles and the other sites ask exhaustWorld (at least 5 calls)');
    ok(count(get('raceLights.ts'), /exhaustWorld\(/g) >= 1, 'raceLights.ts: the nozzle light asks exhaustWorld');
    ok(count(get('showroom.ts'), /exhaustWorld\(/g) >= 1, 'showroom.ts: the showroom asks exhaustWorld');
    const g = get('Game.ts'), i0 = g.indexOf('const loc = v.exhaustLocal[i];');
    ok(i0 > 0, 'the particle loop of Game.ts is found');
    ok(!/\bloc\.[yz]\b/.test(g.slice(i0, i0 + 1200)), 'the particle loop reads only the side (loc.x) of the exit, the point comes from exhaustWorld');
    const asm = get('podAssembly.ts');
    ok(/exhaustLocal\.push\(new THREE\.Vector3\(em\.x, em\.y, em\.z \+ eg\.exhaustZ\)\);/.test(asm), 'exhaustLocal is the engine place plus exhaustZ');
    ok(/const offset = exit\.clone\(\)\.sub\(model\.banks\[bank\]\.pivot\);/.test(asm), 'bindExhaust: the exit relative to the bank pivot');
    ok(/point\.addScaledVector\(direction, trail\);\s*frame\.localToWorld\(point\);\s*axis\?\.copy\(direction\)\.transformDirection\(frame\.matrixWorld\);/.test(asm), 'bindExhaust: the trail runs along the direction, then the frame, and the axis is that direction in the world');
    ok(/if \(articulated && s\.upper\) point\.y -= STACK_TRAVEL \* stackPhase\(s\.side, time\);/.test(asm), 'bindExhaust: stacked engines drop with the stack phase');
  });
}
