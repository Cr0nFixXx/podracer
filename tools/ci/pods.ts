// Headless pod audit (no browser, no GPU): part of `npm run check`.
// Builds every pod exactly the way the game does (src/game/podAssembly.ts, material-free) and checks:
//   1. mesh + triangle counts against the golden numbers in pods-baseline.json (measured on the real models in the browser)
//   2. every geometry: required attributes, no NaN, index range – a bucket with mismatching attributes would vanish in the merge
//   3. the visible pod against the physics shapes (podCollision / podEnvelope): how far it sticks out sideways or hangs below the ground clamp,
//      and the hull round it (src/game/podHulls.json – what tunnel vaults and overhead structures are tested against): the model in its
//      largest outfit (factory pod or with Teile) must lie inside it, and the hull must not be stale
//   4. the physics shapes themselves against pods-shapes.json: the handling of an existing pod must not move by accident
// Env: POD=<id> only that pod · UPDATE=1 prints fresh baseline rows instead of comparing · HULL=write measures the hulls again and
//      writes src/game/podHulls.json (after a pod, a cockpit, an engine style or a Teil changed shape – say why in the task's file in docs/verlauf/).
import { FRAMES } from '../../src/game/podCells3';
import * as THREE from 'three';
import fs from 'node:fs';
import { PILOTS, PODS, STAT_KEYS, type PodDef } from '../../src/game/data';
import { styleChoices } from '../../src/game/styleChoices';
import { tuneTiers, NO_KIT, type KitSpec } from '../../src/game/podKitParts';
import { podCollision, podEnvelope, HULL_SLAB } from '../../src/game/podDesigns';
import { assembleHero, assembleRival, segFor } from '../../src/game/podAssembly';
import BASE from './pods-baseline.json';
import SHAPES from './pods-shapes.json';
import HULLS from '../../src/game/podHulls.json';
import { PartCloud, outlineAt, type Slab } from './hull';
import { MASK } from '../../src/game/forge';
import { isCell } from '../../src/game/podCells';

/** How far the visible model may exceed the physics shapes (metres). Calibrated on the Session 19 pods: worst case + 5 cm
 *  (wide: Cicada C-5's blade wings 0.50 · engines: TB-4 0.02 · no cockpit hangs below its ground clamp). */
const TOL = { wide: 0.55, lowEngine: 0.07, lowCockpit: 0, /** how much wider than the factory pod kit parts may make it when that is already past `wide` */ kit: 0.12,
  /** hull round the pod (podHulls.json): the largest outfit may reach this far out of it · and the hull this far past the largest outfit (a stale hull) */ hull: 0.02, hullStale: 0.09 };
/** Triangle / draw budgets. Old pods are measured against their Session 19 numbers (`budgetRef` in pods-baseline.json):
 *  the player pod may grow 20 % below Ultra, a near Gegner must not grow at all. New pods and Ultra have absolute caps. */
/** Racers with an architecture of their own (podCells3.ts) carry open wiring, hoses, grilles and electronics (issue 32, 2026-12-29): their own cap on „Hoch“. */
const BUDGET = { playerGrow: 1.2, newPlayerHigh: 70000, ownPlayerHigh: 92000, ownUltraPlayer: 600000, newRivalNear: 26000, ultraPlayer: 520000, ultraPlayerDraws: 110, ultraRival: 150000, rivalDraws: 60, far: 1800,
  /** plan of part 3 (2026-12-26): the step „Extrem“, and the middle stage a Gegner shows between near and far on Ultra and Extrem */ extremePlayer: 1200000, extremeRival: 250000, midRival: 40000 };
const ONLY = process.env.POD, UPDATE = !!process.env.UPDATE, HULL_WRITE = process.env.HULL === 'write';
let failed = 0;
const fail = (msg: string) => { failed++; console.log('  FAIL ' + msg); };
const tris = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.attributes.position.count) / 3;

function checkGeo(g: THREE.BufferGeometry, where: string, need: string[]) {
  for (const a of need) if (!g.attributes[a]) fail(`${where}: attribute "${a}" missing`);
  const p = g.attributes.position;
  if (!p || p.count === 0) { fail(`${where}: empty geometry`); return; }
  for (const name of ['position', 'normal']) {
    const at = g.attributes[name]; if (!at) continue; const a = at.array as Float32Array;
    for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) { fail(`${where}: NaN in ${name}`); break; }
  }
  if (g.index) {
    const ia = g.index.array; let mx = 0; for (let i = 0; i < ia.length; i++) if (ia[i] > mx) mx = ia[i];
    if (mx >= p.count) fail(`${where}: index ${mx} out of range (${p.count} vertices)`);
    if (ia.length % 3) fail(`${where}: index count ${ia.length} is not a multiple of 3`);
  }
}

class Tally {
  meshes = 0; tris = 0; box = new THREE.Box3();
  private tmp = new THREE.Box3();
  /** `off` = where the mesh sits (body space); `solid` parts count for the bounds, flames / energy binders do not. */
  add(g: THREE.BufferGeometry, where: string, need: string[], off?: THREE.Vector3, solid = true) {
    this.meshes++; this.tris += tris(g); checkGeo(g, where, need);
    if (!solid) return;
    if (!g.boundingBox) g.computeBoundingBox();
    this.tmp.copy(g.boundingBox!); if (off) this.tmp.translate(off);
    this.box.union(this.tmp);
  }
}

const BUCKET = ['position', 'normal', 'uv', 'aLiv', MASK];
const V = (a: THREE.Vector3, b?: THREE.Vector3, z = 0) => { const v = a.clone(); if (b) v.add(b); v.z += z; return v; };

type Clouds = Record<'L' | 'R' | 'ck', PartCloud>;
/** `clouds`: the solid vertices of this build go into them (hull round the pod). */
function hero(def: PodDef, quality: number, kit: KitSpec = NO_KIT, clouds?: Clouds) {
  const pilot = PILOTS.find(p => p.id === def.pilotId) ?? PILOTS[0];
  const a = assembleHero(def, segFor(quality, false), pilot.head, kit);
  const all = new Tally(), bank: Record<string, Tally> = { L: new Tally(), R: new Tally() }, ck = new Tally();
  const w = `${def.id} hero q${quality}`;
  for (const b of a.banks) {
    const t = bank[b.side < 0 ? 'L' : 'R'], cl = clouds?.[b.side < 0 ? 'L' : 'R'];
    const both = (g: THREE.BufferGeometry, where: string, need: string[], off: THREE.Vector3, solid = true) => {
      all.add(g, where, need, off, solid); t.add(g, where, need, off, solid);
      if (solid && cl && g.attributes.position) cl.add(g.attributes.position.array as ArrayLike<number>, off.x, off.y, off.z);
    };
    for (const [k, g] of b.buckets) both(g, `${w} bank ${b.side} ${k}`, BUCKET, b.pivot);
    if (b.flapHardware) both(b.flapHardware, `${w} bank ${b.side} flapHardware`, [...BUCKET, 'aFlap', 'aFlapPhi'].filter(x => x !== MASK), b.pivot);
    if (b.rams) both(b.rams, `${w} bank ${b.side} rams`, [...BUCKET.filter(x => x !== MASK), 'aCowl', 'aFlapPt', 'aHinge', 'aFlapPhi'], b.pivot);
    for (const e of b.engines) {
      const o = V(b.pivot, e.off);
      both(e.geo.fan, `${w} fan`, ['position', 'normal'], V(o, undefined, e.geo.fanZ));
      both(e.geo.petals, `${w} petals`, ['position', 'normal', 'aPet', 'aPetMeta'], o);
      for (const f of e.flaps) both(f.geo, `${w} flap`, BUCKET.filter(x => x !== MASK), b.pivot); // (bank space)
      both(e.geo.flameOuter, `${w} flame`, ['position', 'aLiv'], o, false);
      both(e.geo.flameCore, `${w} flame core`, ['position', 'aLiv'], o, false);
    }
  }
  for (const [k, g] of a.cockpit) { all.add(g, `${w} cockpit ${k}`, BUCKET); ck.add(g, `${w} cockpit ${k}`, BUCKET); if (clouds && g.attributes.position) clouds.ck.add(g.attributes.position.array as ArrayLike<number>); }
  if (a.lamps) all.add(a.lamps, `${w} dash lamps`, ['position', 'normal', 'color'], undefined, false);
  for (const [k, start] of a.pilotStart) { const g = a.cockpit.get(k); if (!g || start > (g.index ? g.index.count : g.attributes.position.count)) fail(`${w}: pilot range of bucket "${k}" is outside the geometry`); }
  if (!(a.viewScale >= 1.4 && a.viewScale <= 3.2)) fail(`${w}: cockpit view scale ${a.viewScale} out of range`);
  all.add(a.cables, `${w} cables`, ['position', 'normal', 'uv', 'aLiv', 'aCab'], undefined, false);
  for (const g of a.binders) all.add(g, `${w} binder`, ['position', 'normal', 'uv', 'aPlane', 'aBind', 'aBindCenter', 'aBindSpan'], undefined, false);
  for (const g of a.owned) g.dispose();
  return { meshes: all.meshes, tris: Math.round(all.tris), bodyZ: a.bodyZ, L: bank.L.box, R: bank.R.box, ck: ck.box };
}

function rival(def: PodDef, quality: number, kit: KitSpec = NO_KIT) {
  const pilot = PILOTS.find(p => p.id === def.pilotId) ?? PILOTS[0];
  const a = assembleRival(def, segFor(quality, true), pilot.head, def.colors, 1, kit);
  const near = new Tally(), far = new Tally(); const w = `${def.id} rival q${quality}`;
  for (const b of a.banks) {
    for (const [k, g] of b.buckets) {
      const need = k === 'hull' || k === 'glow' ? [...BUCKET, 'color'] : k === 'steel' || k === 'copper' ? [...BUCKET, 'aFinish'] : BUCKET;
      near.add(g, `${w} bank ${b.side} ${k}`, need, b.pivot);
    }
    if (b.petals) near.add(b.petals, `${w} petals`, ['position', 'normal', 'aPet', 'aPetMeta'], b.pivot);
    for (const r of b.rotors) near.add(r.geo, `${w} rotor`, BUCKET.filter(x => x !== MASK), V(b.pivot, r.pos));
    if (b.flames) near.add(b.flames, `${w} flames`, ['position', 'aLiv', 'color', 'aJet'], b.pivot, false);
  }
  for (const [k, g] of a.cockpit) near.add(g, `${w} cockpit ${k}`, k === 'hull' || k === 'glow' ? [...BUCKET, 'color'] : BUCKET);
  for (const b of a.binders) near.add(b.geo, `${w} binder`, ['position', 'normal', 'uv', 'color', 'aPlane', 'aBind', 'aBindCenter', 'aBindSpan'], undefined, false);
  far.add(a.far.hull, `${w} far hull`, ['position', 'normal', 'color']); far.add(a.far.dark, `${w} far dark`, ['position', 'normal']); far.add(a.far.glow, `${w} far glow`, ['position', 'color']);
  const mid = new Tally();
  if (a.mid) { // same banks and the same Bruchteile as the near stage, or a lost part would come back at 22 m
    for (const b of a.mid.banks) { for (const [k, g] of b.buckets) mid.add(g, `${w} mid ${k}`, BUCKET, b.pivot); for (const r of b.rotors) mid.add(r.geo, `${w} mid rotor`, ['position'], V(b.pivot, r.pos)); if (b.petals) mid.add(b.petals, `${w} mid petals`, ['aPet'], b.pivot); if (b.flames) mid.add(b.flames, `${w} mid flames`, ['aJet'], b.pivot, false); }
    for (const [k, g] of a.mid.cockpit) mid.add(g, `${w} mid cockpit ${k}`, BUCKET); for (const b of a.mid.binders) mid.add(b.geo, `${w} mid binder`, ['aBind'], undefined, false);
    if (a.mid.banks.some((b, i) => b.side !== a.banks[i].side || b.pivot.distanceTo(a.banks[i].pivot) > 1e-6)) fail(`${w}: the middle stage has other banks than the near one`);
    if ([...a.breaks.keys()].sort().join() !== [...a.mid.breaks.keys()].sort().join()) fail(`${w}: the middle stage has other Bruchteile than the near one`);
  } else if (quality >= 3) fail(`${w}: no middle stage`);
  for (const g of a.owned) g.dispose();
  return { mid: { meshes: mid.meshes, tris: Math.round(mid.tris) }, near: { meshes: near.meshes, tris: Math.round(near.tris) }, far: { meshes: far.meshes, tris: Math.round(far.tris) } };
}

const r6 = (v: number) => Math.round(v * 1e6) / 1e6;
/** The numbers physics works with (collision circles: x, z, r, side · envelope sides: x, outerX, frontZ, backZ, minY · cockpit: z, minY). */
function shapeOf(def: PodDef) {
  const c = podCollision(def), e = podEnvelope(def);
  const side = (s: typeof e.engL) => [r6(s.x), r6(s.outerX), r6(s.frontZ), r6(s.backZ), r6(s.minY)];
  return { halfW: r6(c.halfW), circles: c.circles.map(q => [r6(q.x), r6(q.z), r6(q.r), q.side]), engL: side(e.engL), engR: side(e.engR), cockpit: [r6(e.cockpit.z), r6(e.cockpit.minY)] };
}

console.log('pod        hero q1        hero q2        hero q3        hero q4      rival q2      rival q3      rival q4       mid        far     wide   lowL   lowR   lowCk   hull  stale  result');
const fresh: (string | number)[][] = [], shapes: string[] = [], kitNote: string[] = [];
const hullFresh: Record<string, Record<'L' | 'R' | 'ck', number[][]>> = {};
const PARTS = ['L', 'R', 'ck'] as const; // left engine side, right engine side, cockpit
const rowOf = (s: Slab) => [s.x0, s.x1, s.y0, ...s.top], slabOf = (r: number[]): Slab => ({ x0: r[0], x1: r[1], y0: r[2], top: r.slice(3) });
const slabKey = (x0: number, x1: number) => Math.floor((x0 + x1) / 2 / HULL_SLAB);
for (const def of PODS) {
  if (ONLY && def.id !== ONLY) continue;
  const before = failed;
  // hull: the factory pod at every detail level (a coarser build stands up to 8 cm proud of the finest one) and every outfit below
  const clouds: Clouds = { L: new PartCloud(HULL_SLAB), R: new PartCloud(HULL_SLAB), ck: new PartCloud(HULL_SLAB) };
  const h = [1, 2, 3, 4].map(q => hero(def, q, NO_KIT, clouds)), n2 = rival(def, 2), n3 = rival(def, 3), n4 = rival(def, 4);
  const row = [def.id, ...h.slice(0, 3).flatMap(x => [x.meshes, x.tris]), n2.near.meshes, n2.near.tris, n3.near.meshes, n3.near.tris, n2.far.meshes, n2.far.tris, h[3].meshes, h[3].tris, n4.near.meshes, n4.near.tris, n3.mid.meshes, n3.mid.tris];
  fresh.push(row);
  const gold = (BASE.rows as (string | number)[][]).find(r => r[0] === def.id);
  if (!UPDATE) {
    if (!gold) fail(`${def.id}: no baseline row (run with UPDATE=1 and add it on purpose)`);
    else for (let i = 1; i < row.length; i++) if (row[i] !== gold[i]) fail(`${def.id}: ${BASE.columns[i]} = ${row[i]}, baseline ${gold[i]}`);
  }
  // budgets (docs/regeln/pods.md; decided in Session 20 (Pods)): below Ultra a pod must not cost more than before the overhaul, Ultra targets a gaming PC
  const ref = (BASE.budgetRef.rows as (string | number)[][]).find(r => r[0] === def.id) as number[] | undefined, remade = isCell(def.id); // Session 19 numbers
  /** a remade racer is a new model: the caps of new models hold, or its old ones where they were wider (six engines) */
  const capHigh = def.id in FRAMES ? BUDGET.ownPlayerHigh : remade ? Math.max(BUDGET.newPlayerHigh, (ref?.[4] ?? 0) * BUDGET.playerGrow) : BUDGET.newPlayerHigh, capNear = remade ? Math.max(BUDGET.newRivalNear, ref?.[8] ?? 0) : ref ? ref[8] : BUDGET.newRivalNear;
  const over = (what: string, v: number, lim: number) => { if (v > lim) fail(`${def.id}: ${what} = ${v}, budget ${Math.round(lim)}`); };
  if (ref && !remade) { over('player triangles on "Niedrig"', h[0].tris, ref[2] * BUDGET.playerGrow); over('player triangles on "Hoch"', h[1].tris, ref[4] * BUDGET.playerGrow); over('Gegner (near) triangles below Ultra', n2.near.tris, ref[8]); }
  else { over('player triangles on "Hoch"', h[1].tris, capHigh); over('Gegner (near) triangles below Ultra', n2.near.tris, capNear); }
  over('player triangles on Ultra', h[2].tris, def.id in FRAMES ? BUDGET.ownUltraPlayer : BUDGET.ultraPlayer); over('player draws on Ultra', h[2].meshes, BUDGET.ultraPlayerDraws);
  over('Gegner (near) triangles on Ultra', n3.near.tris, BUDGET.ultraRival); over('Gegner (near) draws', Math.max(n2.near.meshes, n3.near.meshes), BUDGET.rivalDraws);
  over('player triangles on Extrem', h[3].tris, BUDGET.extremePlayer); over('player draws on Extrem', h[3].meshes, BUDGET.ultraPlayerDraws); over('Gegner (near) triangles on Extrem', n4.near.tris, BUDGET.extremeRival);
  over('Gegner (middle) triangles', Math.max(n3.mid.tris, n4.mid.tris), BUDGET.midRival); over('Gegner (near) draws on Extrem', n4.near.meshes, BUDGET.rivalDraws);
  over('far LOD triangles', n2.far.tris, BUDGET.far); over('far LOD draws', n2.far.meshes, 3);
  // physics shapes vs their golden numbers
  const shape = shapeOf(def); shapes.push(`    ${JSON.stringify(def.id)}: ${JSON.stringify(shape)}`);
  if (!UPDATE && JSON.stringify(shape) !== JSON.stringify((SHAPES as Record<string, unknown>)[def.id]))
    fail(`${def.id}: collision circles / ground-clamp envelope differ from tools/ci/pods-shapes.json (an existing pod must keep its physics size)`);
  // visible model vs physics shapes (hero, quality 3 = the most detailed build)
  const hq = h[2], env = podEnvelope(def), halfW = podCollision(def).halfW;
  const wide = Math.max(-hq.L.min.x, hq.R.max.x, -hq.ck.min.x, hq.ck.max.x) - halfW;              // > 0: wider than the collision shape
  const lowL = env.engL.minY - hq.L.min.y, lowR = env.engR.minY - hq.R.min.y, lowCk = env.cockpit.minY - hq.ck.min.y; // > 0: hangs below the ground clamp
  if (wide > TOL.wide) fail(`${def.id}: ${wide.toFixed(2)} m wider than its collision shape (limit ${TOL.wide})`);
  if (lowL > TOL.lowEngine || lowR > TOL.lowEngine) fail(`${def.id}: engines hang ${Math.max(lowL, lowR).toFixed(2)} m below the ground clamp (limit ${TOL.lowEngine})`);
  if (lowCk > TOL.lowCockpit) fail(`${def.id}: cockpit hangs ${lowCk.toFixed(2)} m below the ground clamp (limit ${TOL.lowCockpit})`);
  // Tuning-Teile + Style-Teile (Phase 4): every Style-Teil choice with all tuning at tier 1 / tier 2 must build, stay inside the same
  // tolerances round the physics shapes and inside the Ultra budget; a Gegner with Style-Teile must not cost more than before the overhaul.
  let kitTris = 0, kitMeshes = 0, kitWide = -9, kitLow = -9, kitRival = 0;
  let kitTop = Math.max(hq.L.max.y, hq.R.max.y); // top of the engine sides over all outfits
  const styles = Math.max(styleChoices.fins.length, styleChoices.intake.length, styleChoices.nozzle.length);
  for (let ci = 1; ci < styles; ci++) {
    const tier = ci === 1 ? 1 : 2;
    const kit: KitSpec = { fins: ci, intake: ci, nozzle: ci, tune: tuneTiers(Object.fromEntries(STAT_KEYS.map(k => [k, tier * 2]))) };
    const k = hero(def, 3, kit, clouds), kr = rival(def, 2, { ...kit, tune: NO_KIT.tune });
    kitTris = Math.max(kitTris, k.tris); kitMeshes = Math.max(kitMeshes, k.meshes); kitRival = Math.max(kitRival, kr.near.tris);
    kitWide = Math.max(kitWide, Math.max(-k.L.min.x, k.R.max.x, -k.ck.min.x, k.ck.max.x) - halfW);
    kitLow = Math.max(kitLow, env.engL.minY - k.L.min.y, env.engR.minY - k.R.min.y);
    kitTop = Math.max(kitTop, k.L.max.y, k.R.max.y);
    over(`player triangles on Ultra with kit ${ci}`, k.tris, def.id in FRAMES ? BUDGET.ownUltraPlayer : BUDGET.ultraPlayer); over(`player draws on Ultra with kit ${ci}`, k.meshes, BUDGET.ultraPlayerDraws);
    over(`Gegner (near) triangles below Ultra with Style-Teile ${ci}`, kr.near.tris, capNear);
  }
  if (kitWide > Math.max(TOL.wide, wide + TOL.kit)) fail(`${def.id}: with kit ${kitWide.toFixed(2)} m wider than its collision shape (factory ${wide.toFixed(2)}, kit may add ${TOL.kit})`);
  if (kitLow > TOL.lowEngine) fail(`${def.id}: kit parts hang ${kitLow.toFixed(2)} m below the ground clamp (limit ${TOL.lowEngine})`);
  // hull round the pod (tunnel vaults, overhead structures): the largest outfit must lie inside the stored hull, and the hull must not be stale.
  // Per part a row of slabs (side-view outline pushed through the slab's width). Checked column by column of the side view (1 cm).
  hullFresh[def.id] = { L: clouds.L.build().map(rowOf), R: clouds.R.build().map(rowOf), ck: clouds.ck.build().map(rowOf) };
  const stored = (HULLS.pods as Record<string, Record<string, number[][]>>)[def.id];
  let hullOut = 0, hullSlack = 0, hullPts = 0;
  if (!stored) { if (!HULL_WRITE) fail(`${def.id}: no hull in src/game/podHulls.json (tunnel vaults and overheads need it) – measure it: HULL=write npm run check:pods`); }
  else for (const part of PARTS) {
    const have = new Map((stored[part] ?? []).map(r => { const sl = slabOf(r); hullPts += (sl.top.length / 2 + 2) * 2; return [slabKey(sl.x0, sl.x1), sl] as const; }));
    const exact = new Map(clouds[part].build(0).map(sl => [slabKey(sl.x0, sl.x1), sl] as const)); // the true outline (nothing thinned, nothing added)
    for (const col of clouds[part].columns()) {
      const key = slabKey(col.x0, col.x1), sl = have.get(key);
      const note = (why: string) => { if (process.env.WHERE) console.log(`    ${def.id} ${part} x ${col.x0.toFixed(2)}..${col.x1.toFixed(2)}: ${why}`); };
      if (!sl) { hullOut = 99; note(`no slab, z ${col.cols[0]?.[0].toFixed(2)}..${col.cols[col.cols.length - 1]?.[0].toFixed(2)}, y ${col.y0.toFixed(2)}..${Math.max(...col.cols.map(c => c[1])).toFixed(2)}`); continue; } // (a part of the model where the hull has no slab)
      let out = Math.max(sl.x0 - col.x0, col.x1 - sl.x1, sl.y0 - col.y0);
      for (const [z, y] of col.cols) out = Math.max(out, y - Math.min(outlineAt(sl.top, z), outlineAt(sl.top, z + 0.01)));
      if (out > TOL.hull) { const [z] = col.cols.reduce((a, b) => (b[1] - outlineAt(sl.top, b[0]) > a[1] - outlineAt(sl.top, a[0]) ? b : a)); note(`${out.toFixed(2)} m out, worst at z ${z.toFixed(2)}`); }
      hullOut = Math.max(hullOut, out);
    }
    for (const [key, sl] of have) {
      const ex = exact.get(key); if (!ex) { hullSlack = 99; continue; } // (a slab of the hull where the model has nothing)
      let slack = Math.max(ex.x0 - sl.x0, sl.x1 - ex.x1, ex.y0 - sl.y0);
      for (let i = 0; i < sl.top.length; i += 2) { const z = Math.max(ex.top[0], Math.min(ex.top[ex.top.length - 2], sl.top[i])); slack = Math.max(slack, sl.top[i + 1] - outlineAt(ex.top, z), Math.abs(sl.top[i] - z)); }
      hullSlack = Math.max(hullSlack, slack);
    }
  }
  if (stored && !HULL_WRITE) {
    if (hullOut > TOL.hull) fail(`${def.id}: the model reaches ${hullOut > 9 ? 'far' : hullOut.toFixed(2) + ' m'} out of its hull (limit ${TOL.hull}) – it would reach into tunnel vaults; measure the hull again: HULL=write npm run check:pods`);
    else if (hullSlack > TOL.hullStale) fail(`${def.id}: its hull is ${hullSlack >= 9 ? 'a whole slab' : hullSlack.toFixed(2) + ' m'} larger than the largest outfit (limit ${TOL.hullStale}) – a stale hull; measure it again: HULL=write npm run check:pods`);
  }
  kitNote.push(`${def.id.padEnd(9)} kit: player Ultra up to ${String(kitMeshes).padStart(3)} meshes (+${kitMeshes - hq.meshes}) / ${String(kitTris).padStart(6)} (+${kitTris - hq.tris}) · Gegner with Style-Teile up to ${String(kitRival).padStart(5)} · wide ${kitWide.toFixed(2)} · low ${kitLow.toFixed(2)} · Teile raise the top by ${(kitTop - Math.max(hq.L.max.y, hq.R.max.y)).toFixed(2)} · hull: ${hullPts} corners`);
  const c = (m: number, t: number) => `${String(m).padStart(3)}/${String(t).padStart(6)}`;
  const f = (v: number) => v.toFixed(2).padStart(6);
  console.log(`${def.id.padEnd(9)} ${c(h[0].meshes, h[0].tris)}     ${c(h[1].meshes, h[1].tris)}     ${c(h[2].meshes, h[2].tris)}    ${c(h[3].meshes, h[3].tris).padStart(11)}    ${c(n2.near.meshes, n2.near.tris)}    ${c(n3.near.meshes, n3.near.tris)}    ${c(n4.near.meshes, n4.near.tris)}  ${c(n3.mid.meshes, n3.mid.tris)}  ${c(n2.far.meshes, n2.far.tris).trim().padStart(6)} ${f(wide)} ${f(lowL)} ${f(lowR)} ${f(lowCk)} ${f(Math.min(hullOut, 9.99))} ${f(Math.min(hullSlack, 9.99))}  ${failed > before ? 'FAIL' : 'ok'}`);
}
if (UPDATE) console.log('\npods-baseline.json rows:\n' + fresh.map(r => '    ' + JSON.stringify(r)).join(',\n') + '\n\npods-shapes.json:\n{\n' + shapes.join(',\n') + '\n  }');
console.log(''); for (const l of kitNote) console.log(l);
if (process.env.UPDATE === 'write') { // take the fresh numbers over (deliberate step: say why in the task's file in docs/verlauf/)
  const file = 'tools/ci/pods-baseline.json', j = JSON.parse(fs.readFileSync(file, 'utf8'));
  j.rows = ONLY ? j.rows.map((r: unknown[]) => fresh.find(f => f[0] === r[0]) ?? r) : fresh; j.measured = process.env.NOTE ?? j.measured;
  const head = JSON.stringify({ ...j, rows: 0, budgetRef: 0 }, null, 2).replace(/\n\}$/, '');
  const list = (rows: unknown[][]) => '[\n' + rows.map(r => '    ' + JSON.stringify(r)).join(',\n') + '\n  ]';
  fs.writeFileSync(file, head.replace('"rows": 0', '"rows": ' + list(j.rows)).replace('"budgetRef": 0', '"budgetRef": { "note": ' + JSON.stringify(j.budgetRef.note) + ', "rows": ' + list(j.budgetRef.rows) + ' }') + '\n}\n');
  if (!ONLY) fs.writeFileSync('tools/ci/pods-shapes.json', '{\n' + shapes.join(',\n') + '\n  }\n'); // (one racer: its shape has to stay, the audit compares it)
  console.log(`\nwrote ${file}${ONLY ? ` (${ONLY} only)` : ' and tools/ci/pods-shapes.json'}`);
}
if (HULL_WRITE) { // take the freshly measured hulls over (deliberate step: say why in the task's file in docs/verlauf/)
  const file = 'src/game/podHulls.json', rows = (r: number[][]) => '[' + r.map(q => '[' + q.map(v => (Math.round(v * 100) / 100).toString()).join(', ') + ']').join(', ') + ']';
  fs.writeFileSync(file, '{\n  "note": ' + JSON.stringify(HULLS.note) + ',\n  "pods": {\n' + Object.entries({ ...(ONLY ? HULLS.pods as unknown as typeof hullFresh : {}), ...hullFresh }).map(([id, h]) => `    ${JSON.stringify(id)}: {\n      "L": ${rows(h.L)},\n      "R": ${rows(h.R)},\n      "ck": ${rows(h.ck)}\n    }`).join(',\n') + '\n  }\n}\n');
  console.log(`\nwrote ${file} – run the audit again to check it`);
}
console.log(failed ? `\n${failed} pod audit failure(s).` : '\nAll pods passed the audit (meshes/triangles per build; wide/low = metres outside the physics shape; hull = metres out of the hull in podHulls.json, largest outfit; stale = metres the hull is larger than that).');
process.exit(failed ? 1 : 0);
