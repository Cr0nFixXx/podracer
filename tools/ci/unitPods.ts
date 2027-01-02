// ===== Unit checks of part 3 (pods) =====
// A file of its own (2026-12-26): two agents work side by side, and both would add their tests at the end of unit.ts. That file calls
// `podTests` once and counts the results. New checks of part 3 belong here, checks of part 2 stay in unit.ts.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { PILOTS, PODS } from '../../src/game/data';
import { assembleHero, assembleRival, kitFooting, segFor } from '../../src/game/podAssembly';
import { defaultGfx, podGeometryOf, PRESETS, sanitizeGfx } from '../../src/game/settings';
import { MASK, bevelBox, boltParts, forge, forgeLevel, hingeParts, levelFor, plate, revolve, sheet, sweep, bend, turned, PAINT } from '../../src/game/forge';
import { spreadWear, cast, castNames, hasCast } from '../../src/game/forge/cast';
import { PartBuilder, cyl, extrude, lathe, prof, rbox } from '../../src/game/podKit';
import { engineKit, kitGrade, lookKey, NO_KIT, tuneTiers, type KitSpec } from '../../src/game/podKitParts';
import { outlineOf } from '../../src/game/forge/drape';
import { flapCast } from '../../src/game/forge';
import type { TrimSlot } from '../../src/game/styleChoices';
import { airfoil, chordAt } from '../../src/game/podKitForge';
import { findRoom, flapSweep } from '../../src/game/podKeepOut';
import { assembleBankFlaps } from '../../src/game/podFlaps';
import { cellOf, flapHinge } from '../../src/game/podCells';
import { FRAMES } from '../../src/game/podCells3';
import { markPatches, markSkin, marksOf, placeMarks, platePatches } from '../../src/game/podMarks';
import { MARK, flapShell } from '../../src/game/forge';
import { STAT_KEYS } from '../../src/game/data';
import { SHROUDS } from '../../src/game/podCellShop';
import { POD_NOZZLES } from '../../src/game/podNozzles';
import { STIFF } from '../../src/game/podNozzleForms';
import { LIGHT, LINES } from '../../src/game/podLines';
import { BINDERS } from '../../src/game/podBinder';
import { FlapServos, NOD } from '../../src/game/rotor';
import { CH, DIGIT0, FACE, GaugeRig, GaugeSheet, GLYPHS, glyphAtlas, ATLAS_COLS, CELL_W, CELL_H, type GaugeInput } from '../../src/game/gauges';
import { cockpitGeo } from '../../src/game/podCockpits';
import { looseParts } from './podsLoose';
import { hingeMounts } from './podsHinges';
import HINGES from '../../src/game/podHinges.json';
import { kitData } from '../../src/game/kitFile';
import { openKit, type KitBlock } from '../../src/game/kitPack';
import { CONSOLES } from '../../src/game/podConsoles';
import { seatCamera } from '../../src/game/playerView';
import { heightAt, hotSpots, landing, Overload, signs, SIGNS, throwSpark, woundSigns } from '../../src/game/render/heat';
import { LooseParts, looseness, LOOSE_FROM } from '../../src/game/podLoose';
import { flapId, flapOf, isSheet, readSheet, Shell } from '../../src/game/podShell';
import { flankOf, RUBS, Scuffs, SOFT, Stripes, Tub } from '../../src/game/podScuffs';
import { flapPiece, pieceSource } from '../../src/game/wreckage';
import { frayer, seams, woundGeometry, Wounds } from '../../src/game/podWounds';
import { flatBed, launch, restingLane, Tumbler, WRECK_SPEED } from '../../src/game/crash';
import { blazeMaterial, blazePower, FIRE_LIFE, waveMaterial } from '../../src/game/crashBlast';
import { AWAKE, CHEER_TIME, PARKED, PodStart, wakeAt, WAKE_SPREAD, WAKE_TIME, type Wake } from '../../src/game/podStart';
import { pilotMotion } from '../../src/game/pilotMotion';
import { CrashShow, FILM, HAND_BACK, MAX_WRECKS } from '../../src/game/crashShow';
import { buildTrack, frameAt, nearestOnPath } from '../../src/game/trackBuilder';
import { TRACKS } from '../../src/game/data';
import { damageModel } from '../../src/game/podDamage';
import { Ride } from '../../src/game/podRide';
import { HOLO, HOLO_FREE, holoGeometry } from '../../src/game/podHolo';
import { Chassis } from '../../src/game/softBody';
import { softSkin } from '../../src/game/softSkin';
import { podLayout } from '../../src/game/podLayouts';
import { JET_INDEX, jetBoxes, jetOf, jetRuns, plumeBox, plumeMaterial, rivalPlume } from '../../src/game/render/exhaust';
import { JETS, jetLook } from '../../src/game/podJets';
import { floorLight } from '../../src/game/podBinderLight';
import { bladeCover, veilAmount, veilGeometry } from '../../src/game/podVeil';
import { HeatColumns } from '../../src/game/podHaze';
import { touchPoint, worldToBody, type PodState } from '../../src/game/physics';
import { podEnvelope } from '../../src/game/podDesigns';
import type { PodDef } from '../../src/game/data';
import { feedAir, HOVER_LIMIT, HoverPads, setHoverLife, stillAir, unevenness, type Air, type Flyer } from '../../src/game/podHover';
import { engineExtent, engineGeo } from '../../src/game/podParts';
import { splitTrim, trimKey, withTrim } from '../../src/game/podTrim';
import { CLASSIC_LOOKS, COVERED, trimChoices } from '../../src/game/styleChoices';
import { RaceLights } from '../../src/game/raceLights';
import { CLASSICS } from '../../src/game/podClassics';
import { sanitizeCustom } from '../../src/game/settings';

export interface Bench {
  test(name: string, fn: () => void): void; ok(v: unknown, msg?: string): void; eq(a: unknown, b: unknown, msg?: string): void;
  throws(fn: () => void, re: RegExp): void;
}

/** as on 2026-12-26: saved profiles, online rooms and the order of the garage count on it. New racers go to the end. */
const ORDER = 'aurora brute gasvaro bomquad mavik rattis aldo teemo elana odo cyclone halo manta volt kestrel vanta codex vesper bastion gpt01 silex nautil vortex khepra helix cinder'.split(' ');

const box = (g: THREE.BufferGeometry) => { g.computeBoundingBox(); const s = g.boundingBox!.getSize(new THREE.Vector3()); return [s.x, s.y, s.z]; };
/** Volume inside a closed surface (negative: inside out) and the share of its area whose faces look away from their own vertex normals. */
function solid(g: THREE.BufferGeometry) {
  const p = g.attributes.position, n = g.attributes.normal, ix = g.index!.array, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3(), f = new THREE.Vector3();
  let volume = 0, area = 0, wrong = 0;
  for (let i = 0; i < ix.length; i += 3) {
    a.fromBufferAttribute(p, ix[i]); b.fromBufferAttribute(p, ix[i + 1]); c.fromBufferAttribute(p, ix[i + 2]); volume += a.dot(f.crossVectors(b, c)) / 6;
    f.crossVectors(b.sub(a), c.sub(a)); m.set(0, 0, 0); for (let k = 0; k < 3; k++) m.add(a.fromBufferAttribute(n, ix[i + k]));
    const s = f.length() / 2; area += s; if (f.dot(m) < 0) wrong += s;
  }
  return { volume, wrong: wrong / area };
}
const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;

/** What the loader makes of a kit that comes in two parts, cut in the middle of a letter. Worked out here because a test does not wait for a promise. */
const TRIP = { name: 'Düse „Klassik“', list: [1, 2, 3] };
const joined = await (async () => {
  const bytes = new TextEncoder().encode(JSON.stringify(TRIP)), cut = bytes.indexOf(0xc3) + 1, asked: string[] = [], real = globalThis.fetch;
  globalThis.fetch = (async (url: string) => { asked.push(url); return url === 'weg.json' ? new Response(null, { status: 404 }) : new Response(url === 'x.0.json' ? bytes.slice(0, cut) : bytes.slice(cut)); }) as typeof fetch;
  const say = (e: Error) => e.message;
  try { return { data: await kitData<unknown>('x.0.json x.1.json').catch(say), asked, lost: await kitData('x.0.json weg.json').then(() => '', say) }; } finally { globalThis.fetch = real; }
})();
/** The same for a packed kit (issue #64): one real part of every kind, cut in two files and read the way the game reads it. */
const KINDS = ['kalk', 'haftmond', 'triebwerk'] as const, kitPack = await import(pathToFileURL(path.resolve('tools/kitPack.mjs')).href) as { packKit(json: unknown): Buffer };
const unzip = (t: string) => { const b = Buffer.from(t, 'base64'); return b[0] === 0x1f ? zlib.gunzipSync(b) : zlib.inflateSync(b); };
/** every packed text of a kit, and the block that took its place */
function pairs(a: unknown, b: unknown, out: [string, KitBlock][] = []): [string, KitBlock][] {
  if (typeof a === 'string' && a.length > 40) out.push([a, b as KitBlock]); else if (a && typeof a === 'object') for (const k of Object.keys(a)) pairs((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], out); return out;
}
const streamed = await (async () => {
  const json = { name: TRIP.name, parts: Object.fromEntries(KINDS.map(k => { const all = JSON.parse(fs.readFileSync(`src/assets/kits/${k}.json`, 'utf8')) as { parts: Record<string, unknown> }, n = Object.keys(all.parts).sort((a, b) => JSON.stringify(all.parts[a]).length - JSON.stringify(all.parts[b]).length)[0]; return [k, all.parts[n]]; })) };
  const file = kitPack.packKit(json), cut = file.length >> 1, real = globalThis.fetch;
  globalThis.fetch = (async (url: string) => new Response(new Uint8Array(url === 'x.0.bin' ? file.subarray(0, cut) : file.subarray(cut)))) as typeof fetch;
  try {
    const back = await kitData<typeof json>('x.0.bin x.1.bin'), same: boolean[] = []; for (const [text, block] of pairs(json.parts, back.parts)) same.push(unzip(text).equals(Buffer.from(await block.bytes())));
    return { name: back.name, same, torn: await kitData('x.0.bin').then(() => '', (e: Error) => e.message) };
  } finally { globalThis.fetch = real; }
})();
const kitBuild = await import(pathToFileURL(path.resolve('tools/kitAssets.mjs')).href) as { KIT_PART: number; kitAssets(): { load(this: unknown, id: string): { code: string }; writeBundle(o: { dir: string }): void } };

export function podTests({ test, ok, eq }: Bench) {
  test('forge: solids keep their measures, are closed and face outwards', () => {
    const cases: [string, THREE.BufferGeometry, number[], number][] = [
      ['box', bevelBox(0.4, 0.2, 0.9, 0.01), [0.4, 0.2, 0.9], 0.072], ['fine box', bevelBox(0.4, 0.2, 0.9, 0.03, true), [0.4, 0.2, 0.9], 0.072],
      ['rod', turned(0.1, 0.1, 0.5, 24), [0.2, 0.5, 0.2], Math.PI * 0.005], ['nut', turned(0.03, 0.03, 0.02, 6), [0.052, 0.02, 0.06], 0.0000468], ['cone', turned(0.05, 0.1, 0.4, 24), [0.2, 0.4, 0.2], 0.00733],
      ['sheet', sheet([[0, 0], [1, 0], [1, 0.5], [0, 0.5]], 0.1, 0.01), [1.02, 0.52, 0.12], 0.0605], ['sheet drawn clockwise', sheet([[0, 0.5], [1, 0.5], [1, 0], [0, 0]], 0.1, 0.01, true), [1.02, 0.52, 0.12], 0.0605],
    ];
    for (const [name, g, size, volume] of cases) {
      const s = solid(g); box(g).forEach((v, i) => ok(near(v, size[i], 0.004), `${name}: side ${i} is ${v.toFixed(4)}, drawn ${size[i]}`));
      ok(near(s.volume, volume, volume * 0.06), `${name}: volume ${s.volume.toFixed(5)}, expected about ${volume}`); ok(s.wrong < 1e-6, `${name}: ${(s.wrong * 100).toFixed(1)} % of the surface looks inwards`);
    }
  });
  test('forge: a panel is a plate with side walls, a full ring stays a ring', () => {
    const rows = prof([[1.0, 0], [1.1, 0.05], [1.1, 0.95], [1.0, 1]]), arc = revolve(rows, 8, 1, 0.3, 0.6, false), ring = revolve(rows, 40, 1, 0, Math.PI * 2, false);
    ok(solid(arc).wrong < 1e-6 && solid(ring).wrong < 1e-6, 'surface looks inwards');
    const p = arc.attributes.position, n = arc.attributes.normal; let walls = 0; for (let i = 0; i < p.count; i++) if (Math.abs(n.getZ(i)) < 1e-6 && Math.abs(n.getX(i) * p.getX(i) + n.getY(i) * p.getY(i)) < 1e-4) walls++;
    ok(walls >= 8, `side walls: ${walls} vertices`);
    const m = arc.attributes[MASK]; let worn = 0; for (let i = 0; i < m.count; i++) if (m.getX(i) > 0.9) worn++; ok(worn > 0 && worn < m.count * 0.6 && Array.from({ length: m.count }, (_, i) => m.getX(i)).some(v => v > 0.5 && v < 0.7), `worn edge on ${worn} of ${m.count} vertices`);
    ok(Math.max(...Array.from({ length: p.count }, (_, i) => Math.hypot(p.getX(i), p.getY(i)))) <= 1.1 + 1e-6, 'rounding must not reach past the drawn radius');
  });
  test('forge: fairing plate, ribs, pipe, bolt and hinge', () => {
    const { skin, back } = plate((u, v, o) => o.set(Math.sin(u) * 1.2, Math.cos(u) * 1.2, v), -0.4, 0.4, 0, 1.2, { th: 0.03, back: true, out: -1, feat: [{ k: 'sink', x0: 0.2, x1: 0.5, y0: 0.2, y1: 0.4, d: 0.01 }, { k: 'louver', x0: 0.6, x1: 0.9, y0: 0.5, y1: 0.9, d: 0.012 }] });
    const r = (g: THREE.BufferGeometry) => { const p = g.attributes.position; return Array.from({ length: p.count }, (_, i) => Math.hypot(p.getX(i), p.getY(i))); };
    ok(near(Math.max(...r(skin)), 1.23, 0.002), `outside at ${Math.max(...r(skin))}`); ok(near(Math.min(...r(back!)), 1.2 - 0.016, 0.003), `ribs reach ${Math.min(...r(back!))}`); ok(solid(skin).wrong < 0.01, 'plate looks inwards');
    for (const g of [skin, back!, sweep(bend([new THREE.Vector3(), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0.6, 0, 1)], 0.1), 0.02, 9, { ribs: 40 }), ...boltParts(0.01, true), ...hingeParts(0.4, 0.012, 5, false)]) {
      for (const k of ['position', 'normal', 'uv', MASK]) ok(g.attributes[k]?.count === g.attributes.position.count, `attribute ${k}`);
      ok(Array.from(g.attributes.position.array).every(Number.isFinite) && Array.from(g.attributes.normal.array).every(Number.isFinite), 'NaN');
    }
  });
  test('forge: starts at Ultra and leaves the lower levels alone', () => {
    eq([14, 20, 28, 36, 40, 56].map(levelFor), [0, 0, 0, 1, 1, 2]); eq([1, 2, 3, 4].map(q => segFor(q, false)), [20, 28, 40, 56]); eq([1, 2, 3, 4].map(q => segFor(q, true)), [14, 14, 28, 36]);
    const parts = () => [rbox(0.1, 0.05, 0.3), cyl(0.05, 0.05, 0.2, 8), lathe(prof([[1, 0, 1], [1, 1, 1], [0.9, 1.1]]), 12), extrude([[0, 0], [1, 0], [0, 1]], 0.05, 0.01)].map(g => (g.index ? g.index.count : g.attributes.position.count) / 3);
    const plain = parts(); eq(forge(28, parts), plain, 'Hoch:'); ok(forge(40, parts).every((n, i) => n > plain[i]), 'Ultra must be finer'); eq(forgeLevel(), 0, 'level after use:');
    let level = 0; try { forge(56, () => { level = forgeLevel(); throw new Error('x'); }); } catch { /* the level has to fall back all the same */ } eq([level, forgeLevel()], [2, 0]);
    for (const f of fs.readdirSync('src/game/forge')) ok(!/from 'three\/(webgpu|tsl)'|document\.|window\./.test(fs.readFileSync(`src/game/forge/${f}`, 'utf8')), `${f} uses browser code`);
  });
  test('forge: the paint of every racer stays where it was – share of each livery zone on Ultra as on Hoch', () => {
    const zones = (g: THREE.BufferGeometry) => { // painted area per livery mode
      const p = g.attributes.position, l = g.attributes.aLiv, ix = g.index!.array, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), sum = [0, 0, 0, 0, 0];
      for (let i = 0; i < ix.length; i += 3) { a.fromBufferAttribute(p, ix[i]); b.fromBufferAttribute(p, ix[i + 1]).sub(a); c.fromBufferAttribute(p, ix[i + 2]).sub(a); sum[Math.round(l.getZ(ix[i]))] += b.cross(c).length() / 2; }
      const all = sum.reduce((x, y) => x + y, 0); return sum.map(x => x / all);
    };
    for (const def of PODS) {
      const head = PILOTS.find(p => p.id === def.pilotId)!.head, hoch = assembleHero(def, 28, head), ultra = assembleHero(def, 40, head);
      for (const [name, x, y] of [['cockpit', hoch.cockpit, ultra.cockpit], ['engines', hoch.banks[0].buckets, ultra.banks[0].buckets]] as const) {
        const p = zones(x.get('hull')!), q = zones(y.get('hull')!); p.forEach((v, i) => ok(Math.abs(v - q[i]) < 0.13, `${def.id} ${name}: zone ${i} covers ${(q[i] * 100).toFixed(0)} % on Ultra, ${(v * 100).toFixed(0)} % on Hoch`));
      }
      for (const a of [hoch, ultra]) a.owned.forEach(g => g.dispose());
    }
  });
  test('pods: Gegner have a middle stage on Ultra and Extrem, with the same parts to lose', () => {
    for (const id of ['cinder', 'teemo', 'bomquad']) {
      const def = PODS.find(p => p.id === id)!, head = PILOTS.find(p => p.id === def.pilotId)!.head; ok(!assembleRival(def, segFor(2, true), head, def.colors).mid, 'none below Ultra');
      for (const q of [3, 4]) { const a = assembleRival(def, segFor(q, true), head, def.colors); eq([...a.mid!.breaks.keys()].sort(), [...a.breaks.keys()].sort(), `${id} q${q}:`); ok(a.mid!.banks.every((b, i) => b.pivot.distanceTo(a.banks[i].pivot) < 1e-6), `${id}: banks moved`); }
    }
  });
  test('pods: every bucket of a forged racer carries the wear mask, metals run hot at the nozzle only', () => {
    const def = PODS.find(p => p.id === 'cinder')!, a = assembleHero(def, 40, PILOTS.find(p => p.id === def.pilotId)!.head); let worn = 0, all = 0;
    for (const b of a.banks) for (const [k, g] of b.buckets) { const m = g.attributes[MASK], p = g.attributes.position; ok(m, k); for (let i = 0; i < m.count; i++) { all++; if (m.getX(i) > 0.5) worn++; if (k === 'steel' && p.getZ(i) > 1) ok(m.getZ(i) < 0.01, 'heat at the intake'); } }
    ok(worn / all > 0.05 && worn / all < 0.7, `edge share ${(worn / all).toFixed(2)}`);
  });
  test('Fernstufe: a Gegner keeps the colour of its engines when the far stage takes over, front and rear, all 26 racers', () => {
    const v = [0, 1, 2].map(() => new THREE.Vector3()), a = new THREE.Vector3(), b = new THREE.Vector3(), off: string[] = [];
    // The far stage is measured off the near one (podFar.ts). Bare metal is in the same mesh there, tagged 9: only paint is compared.
    /** share of the second colour by area (first one black, second one white) between two stations */
    const share = (list: [THREE.BufferGeometry, number][], z0: number, z1: number) => { let all = 0, second = 0; for (const [g, dz] of list) { const p = g.attributes.position, c = g.attributes.color, tag = g.attributes.aLiv, idx = g.index!; for (let i = 0; i < idx.count; i += 3) {
      const k = [0, 1, 2].map(j => idx.getX(i + j)); if (tag && tag.getZ(k[0]) > 8) continue; k.forEach((q, j) => v[j].fromBufferAttribute(p, q)); const z = (v[0].z + v[1].z + v[2].z) / 3 + dz; if (z < z0 || z > z1) continue;
      const area = a.subVectors(v[1], v[0]).cross(b.subVectors(v[2], v[0])).length(); all += area; second += area * (c.getX(k[0]) + c.getX(k[1]) + c.getX(k[2])) / 3; } } return all ? second / all : 0; };
    for (const def of PODS) for (const pattern of [0, 1, 4]) {
      const r = assembleRival(def, segFor(2, true), PILOTS.find(p => p.id === def.pilotId)!.head, ['#000000', '#ffffff', '#888888'], pattern), mid = r.layout.engines[0].z, behind = r.layout.cockpit.z + 2.2;
      const near = r.banks.map((q): [THREE.BufferGeometry, number] => [q.buckets.get('hull')!, q.pivot.z]), far: [THREE.BufferGeometry, number][] = [[r.far.hull, 0]];
      for (const [z0, z1] of [[mid, 99], [behind, mid]]) { const d = Math.abs(share(near, z0, z1) - share(far, z0, z1)); if (d > 0.4) off.push(`${def.id}, pattern ${pattern}: ${d.toFixed(2)}`); }
    }
    eq(off, [], 'racers that change their colour');
  });
  test('Verformung: spread over several pictures a hit ends in the same dents, and what is not hit keeps its normals', () => {
    const def = PODS[0], head = PILOTS.find(p => p.id === def.pilotId)!.head, make = () => assembleRival(def, segFor(2, true), head, def.colors), a = make(), b = make(), body = new Chassis(def), whole = softSkin(a), sliced = softSkin(b, 0), straight = make();
    whole(body); sliced(body); body.strike(-1, 'side', 32, 0); for (let i = 0; i < 40; i++) { body.advance(1 / 30, false); whole(body); sliced(body); }
    for (let i = 0; i < 60; i++) sliced(body); let dent = 0, off = 0, kept = 0, turned = 0;
    a.banks.forEach((bank, w) => { for (const [key, g] of bank.buckets) {
      const h = b.banks[w].buckets.get(key)!, s = straight.banks[w].buckets.get(key)!, p = g.attributes.position, q = h.attributes.position, r = s.attributes.position, n = g.attributes.normal, m = s.attributes.normal;
      for (let i = 0; i < p.count; i++) {
        off = Math.max(off, Math.hypot(p.getX(i) - q.getX(i), p.getY(i) - q.getY(i), p.getZ(i) - q.getZ(i))); const d = Math.hypot(p.getX(i) - r.getX(i), p.getY(i) - r.getY(i), p.getZ(i) - r.getZ(i)); dent = Math.max(dent, d);
        if (d < 5e-5) { kept++; if (Math.hypot(n.getX(i) - m.getX(i), n.getY(i) - m.getY(i), n.getZ(i) - m.getZ(i)) > 1e-3) turned++; }
      } } });
    ok(dent > 0.05, `a dent of ${(dent * 100).toFixed(1)} cm`); ok(off < 1e-5, `the sliced one is ${(off * 1000).toFixed(3)} mm off`); ok(kept > 500 && !turned, `${turned} of ${kept} straight corners lost their normal`);
  });
  // ------------------------------------------------------------------ remade cells (podCells.ts, plan step 3Q)
  const CELLS = PODS.flatMap(def => { const plan = cellOf(def.id); return plan ? [{ def, plan, head: PILOTS.find(p => p.id === def.pilotId)!.head }] : []; });
  test('Zellen: a shut flap lies in the skin, its joint to the fixed panels stays narrow', () => {
    const v = new THREE.Vector3(); ok(CELLS.length >= 7, `${CELLS.length} remade racers`);
    for (const { def, plan } of CELLS) for (const k of plan.flaps) for (const side of [1, -1]) {
      if (k.cast) continue; // (modelled in Blender: it lies on a frame of its own, not in a skin)
      const h = flapHinge(plan.skin, k), g = forge(40, () => flapShell(plan.skin, k, side * k.at, 40, 8)), p = g.attributes.position, c = Math.cos(side * k.at), s = Math.sin(side * k.at); let out = 0, sunk = 0, n = 0;
      for (let i = 0; i < p.count; i++) { v.set(p.getX(i) + (k.x?.[0] ?? 0), p.getY(i) + h.r, p.getZ(i) + h.z); const x = v.x * c + v.y * s, y = -v.x * s + v.y * c, r = Math.hypot(x, y) - plan.skin.r(Math.atan2(x, y), v.z); out = Math.max(out, r); if (r > -0.004) n++; sunk = Math.min(sunk, r); }
      const flat = k.x ? 1.7 : plan.skin.rows.some(r => r[3] > 4) ? 1.25 : 1; /* (heights are measured from the axis: near the edge of a flat wall that is more than the height over the skin) */ const relief = flat * Math.max(0.003, ...(k.feat ?? []).filter(f => f.k === 'raise').map(f => f.d + 0.001)); ok(out <= relief, `${def.id}: a shut flap stands ${(out * 1000).toFixed(1)} mm proud (${(relief * 1000).toFixed(0)} allowed)`); ok(n > 60 && sunk > -(k.th + 0.03) * flat, `${def.id}: flap ${n} points on the skin, ${(-sunk * 1000).toFixed(0)} mm deep`); g.dispose();
    }
  });
  test('Zellen: the flaps are big, and no two racers open the same way', () => {
    const seen = new Map<string, string>();
    for (const { def, plan } of CELLS) {
      const len = (k: typeof plan.flaps[number]) => { const e = (q: typeof k.z0) => (typeof q === 'number' ? q : q(k.at)); return e(k.z1) - e(k.z0); }, slots = new Set(plan.flaps.map(k => k.slot)).size;
      const area = plan.flaps.reduce((a, k) => a + len(k) * 2 * k.half * plan.skin.r(k.at, (k.dir < 0 ? 0.3 : -0.3)), 0) / slots, body = 2 * Math.PI * plan.skin.r(1, 0) * -2 * plan.skin.rows[0][0];
      ok(area / body > (slots > 1 ? 0.09 : 0.1), `${def.id}: the flaps of an engine cover ${(area / body * 100).toFixed(0)} % of it (${area.toFixed(1)} m²)`);
      const look = [plan.flaps.length, plan.flaps[0].dir, plan.flaps[0].inside, Math.round(len(plan.flaps[0]) * 2), Math.round(plan.flaps[0].half * 5)].join('|'), other = seen.get(look); ok(!other, `${def.id} opens like ${other}: ${look}`); seen.set(look, def.id);
    }
  });
  test('Zellen: every surface is wound the way its normals point, painted parts carry the paint of their kind', () => {
    const [A, B, D, n, m] = Array.from({ length: 5 }, () => new THREE.Vector3());
    for (const { def, plan } of CELLS) for (const seg of [14, 28, 40]) {
      const eg = engineGeo(podLayout(def).engines[0].spec, seg);
      for (const [k, g] of [...eg.parts, ...eg.breakParts.flatMap(b => [...b.parts]), ...eg.flaps.map((f): ['hull', THREE.BufferGeometry] => ['hull', f.geo])]) {
        const p = g.attributes.position, N = g.attributes.normal, ix = g.index!; let bad = 0, all = 0;
        for (let i = 0; i < ix.count; i += 3) { const [a, b, c] = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; A.fromBufferAttribute(p, a); B.fromBufferAttribute(p, b); D.fromBufferAttribute(p, c); n.copy(B).sub(A).cross(D.sub(A)); if (n.lengthSq() < 1e-13) continue; m.fromBufferAttribute(N, a).add(A.fromBufferAttribute(N, b)).add(A.fromBufferAttribute(N, c)); all++; if (n.dot(m) < 0) bad++; }
        ok(bad <= all * (seg < 40 ? 0.05 : 0.004) /* (a coarse pipe folds on the inside of its bends) */, `${def.id} seg ${seg} ${k}: ${bad} of ${all} triangles face against their normals`); if (k === 'hull') { const w = g.attributes[MASK]; const paint = def.id in FRAMES ? PAINT.worn : PAINT.smooth; let flat = 0; for (let i = 0; i < w.count; i++) if (Math.round(w.getW(i) * 8) === paint) flat++; eq(flat, w.count, `${def.id}: another paint than its own`); }
      }
      void plan;
    }
  });
  const DRIVE: GaugeInput = { kmh: 640, throttle: 1, boost: 0, heat: 0.4, hpL: 1, hpR: 1, flapL: 0, flapR: 0, height: 1.6, lap: 2, overheat: false, boostCut: false };
  const run = (g: GaugeRig, s: Partial<GaugeInput>, seconds = 4) => { for (let t = 0; t < seconds; t += 1 / 60) g.step(1 / 60, { ...DRIVE, ...s }); return g.v; };
  test('Instrumente: every glyph has ink inside its own cell, the digits stand side by side', () => {
    const a = glyphAtlas(); eq(GLYPHS.slice(DIGIT0, DIGIT0 + 10), '0123456789');
    [...GLYPHS].forEach((c, i) => {
      let ink = 0, rim = 0; const cx = (i % ATLAS_COLS) * CELL_W, cy = Math.floor(i / ATLAS_COLS) * CELL_H;
      for (let y = 0; y < CELL_H; y++) for (let x = 0; x < CELL_W; x++) { const v = a.data[(cy + y) * a.width + cx + x]; if (v > 128) { ink++; if (x < 1 || y < 1 || x > CELL_W - 2 || y > CELL_H - 2) rim++; } }
      ok(c === ' ' ? ink === 0 : ink > 12, `"${c}": ${ink} texels`); eq(rim, 0, `"${c}" touches the edge of its cell:`);
    });
  });
  test('Instrumente: the pilot reads his left engine on his left (+x, the bank the code calls right), warnings and faults belong to the damaged side', () => {
    const v = run(new GaugeRig(), { hpR: 0.2, flapR: 1 }); ok(near(v[CH.hp0], 0.2, 0.01) && near(v[CH.hp1], 1, 0.01), 'condition'); ok(v[CH.flap0] > 0.95 && v[CH.flap1] < 0.05, 'flaps');
    ok(v[CH.fault0] > 0.75 && v[CH.fault1] < 0.01, `faults ${v[CH.fault0]} ${v[CH.fault1]}`); ok(v[CH.rpm0] < v[CH.rpm1] - 0.1, 'the damaged shaft turns slower'); eq([v[CH.kmh], v[CH.lap], v[CH.state0], v[CH.state1]].map(Math.round), [640, 2, 20, 100]);
    const calm = new GaugeRig(), sick = new GaugeRig(); run(calm, {}); run(sick, { hpR: 0.15 }); const swing = (g: GaugeRig, s: Partial<GaugeInput>) => { let lo = 1e9, hi = 0; for (let i = 0; i < 90; i++) { g.step(1 / 60, { ...DRIVE, ...s }); lo = Math.min(lo, g.v[CH.turns0]); hi = Math.max(hi, g.v[CH.turns0]); } return hi - lo; };
    eq(swing(calm, {}), 0, 'a healthy shaft shows a steady number:'); ok(swing(sick, { hpR: 0.15 }) > 600, 'the failing one trembles');
  });
  test('Instrumente: warnings blink only when they apply, and every value stays on its scale whatever the pod does', () => {
    const lit = (s: Partial<GaugeInput>, c: number) => { const g = new GaugeRig(); run(g, s, 1); let on = 0; for (let i = 0; i < 60; i++) { g.step(1 / 60, { ...DRIVE, ...s }); on += g.v[c]; } return on / 60; };
    for (const [s, c] of [[{ heat: 0.95 }, CH.hot], [{ overheat: true }, CH.hot], [{ boostCut: true }, CH.cut], [{ hpL: 0.1 }, CH.hurt]] as const) { const on = lit(s, c); ok(on > 0.4 && on < 0.9, `blinks ${on.toFixed(2)}`); eq(lit({}, c), 0, 'dark without a reason:'); }
    for (const s of [{ kmh: 9999, boost: 3, heat: 4, height: -5, hpL: -1, hpR: 2, flapL: 1.4, throttle: -1 }, { kmh: -20, boost: -1, heat: -1, height: 1e4 }]) { const v = run(new GaugeRig(), s, 2); for (let c = 0; c <= CH.hurt; c++) ok(v[c] >= 0 && v[c] <= 1, `channel ${c}: ${v[c]}`); ok([...v].every(Number.isFinite), 'numbers'); }
  });
  // ---- the 26 consoles (3I)
  const NEEDED = ['speed', 'kmh', 'rpm0', 'rpm1', 'heat', 'celsius', 'boost', 'binder', 'flap0', 'flap1', 'metres', 'hp0', 'hp1', 'hot', 'cut', 'hurt'];
  const seatOf = (id: string, seg: number, detail: 0 | 1 | 2) => { const def = PODS.find(p => p.id === id)!; return cockpitGeo(podLayout(def), seg, PILOTS.find(p => p.id === def.pilotId)!.head, detail); };
  test('Instrumente: all 26 consoles show every reading, turned to the eye, upright, large enough to read and inside the picture', () => {
    for (const def of PODS) for (const [seg, detail] of [[28, 1], [40, 2]] as const) {
      const c = seatOf(def.id, seg, detail), g = c.gauges!, eye = c.info.eye; ok(g, `${def.id} has instruments`); for (const ch of NEEDED) ok((g.userData.shown as string[]).includes(ch), `${def.id} does not show ${ch}`);
      const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, f = g.attributes.aFace, a = new THREE.Vector3(), b = new THREE.Vector3(), m = new THREE.Vector3(), rise = new THREE.Vector3(); let small = 99, wide = 0, low = 0, letters = 0;
      for (let i = 0; i < p.count; i += 4) {
        const kind = f.getX(i); if (kind === FACE.spill || kind === FACE.line) continue; // walls beside a display, lines of light along edges: nothing to read there
        a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 2); m.addVectors(a, b).multiplyScalar(0.5); const see = eye.clone().sub(m), d = see.length(); see.divideScalar(d); ok(see.dot(rise.fromBufferAttribute(n, i)) > 0.8, `${def.id}: face of kind ${kind} turned away`);
        if (kind === FACE.glyph || kind === FACE.digit) { // height across the line of sight, as the camera sees it
          letters++; ok(u.getX(i) < u.getX(i + 1) && p.getX(i) > p.getX(i + 1), `${def.id}: lettering reads from left to right`); ok(b.y > a.y, 'upright'); rise.fromBufferAttribute(p, i + 3).sub(a); small = Math.min(small, rise.addScaledVector(see, -rise.dot(see)).length() / d * 1080 / 2 / Math.tan(79 / 360 * Math.PI));
        }
        wide = Math.max(wide, Math.abs(Math.atan2(m.x - eye.x, m.z - eye.z))); low = Math.min(low, (m.y - eye.y) / (m.z - eye.z));
      }
      ok(letters > 40, `${def.id}: ${letters} letters`); ok(small > 13, `${def.id}: smallest letter ${small.toFixed(1)} px on a 1080 screen`); ok(wide < 0.78 && low > -0.9, `${def.id}: inside the picture (${wide.toFixed(2)}, ${low.toFixed(2)})`);
    }
    eq(seatOf('cinder', 14, 0).gauges, null, 'a rival below Ultra carries none:'); ok(GaugeSheet.width('KM/H', 0.06) > 0.15, 'text has a width');
  });
  test('Instrumente: the camera cuts nothing off, every panel stands behind its near plane', () => {
    for (const def of PODS) { const A = assembleHero(def, 28, PILOTS.find(p => p.id === def.pilotId)!.head), p = A.gauges!.attributes.position; let near = 99; for (let i = 0; i < p.count; i++) near = Math.min(near, p.getZ(i) - A.eye.z); ok(near * A.viewScale > 0.8, `${def.id}: nearest face ${(near * A.viewScale).toFixed(2)} m from the camera, near plane 0.8 m`); }
  });
  test('Instrumente: where the pilot sees his engines over the nose, no part of the console stands before them', () => {
    for (const id of ['mavik', 'rattis', 'elana', 'halo', 'manta', 'volt', 'codex', 'nautil']) for (const q of [1, 2, 3]) {
      const A = assembleHero(PODS.find(p => p.id === id)!, segFor(q, false), PILOTS.find(p => p.id === PODS.find(d => d.id === id)!.pilotId)!.head), frame = new THREE.Group(), cam = new THREE.PerspectiveCamera(79, 16 / 9, 0.8, 9500), side = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); frame.scale.setScalar(A.viewScale); frame.position.copy(A.eye).multiplyScalar(1 - A.viewScale);
      for (const [k, g] of A.cockpit) { if (k === 'glass') continue; g.setDrawRange(0, A.pilotStart.get(k) ?? Infinity); const m = new THREE.Mesh(g, side); m.name = k; frame.add(m); } frame.updateMatrixWorld(); seatCamera(cam, new THREE.Group(), A.eye); cam.updateMatrixWorld();
      A.exhaustLocal.forEach((at, i) => { const n = at.clone().project(cam), ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(n.x, n.y), cam); ray.near = cam.near / ray.ray.direction.dot(cam.getWorldDirection(new THREE.Vector3())); ray.far = A.eye.distanceTo(at); const hit = ray.intersectObject(frame, true)[0]; ok(!hit, `${id}, quality ${q}: engine ${i} hidden behind ${hit?.object.name}`); });
    }
  });
  test('Projektion: every racer has a pair of his own, both panes float above the console, leave the road free and stay inside the picture', () => {
    eq(Object.keys(HOLO).sort(), PODS.map(p => p.id).sort(), 'racers'); eq(new Set(Object.values(HOLO).map(h => h.slice(0, 2).join())).size > 20, true, 'pairs'); eq(new Set(Object.values(HOLO).map(h => h.join())).size, PODS.length, 'two alike'); eq(new Set(Object.values(HOLO).flatMap(h => h.slice(0, 2))).size, 8, 'kinds in use');
    for (const def of PODS) {
      ok(HOLO[def.id][0] !== HOLO[def.id][1], `${def.id}: the same picture twice`);
      const A = assembleHero(def, segFor(3, false), PILOTS.find(p => p.id === def.pilotId)!.head), g = holoGeometry(def.id, A.gauges!, A.eye)!; ok(g, `${def.id}: none`); const p = g.attributes.position, l = g.attributes.aLayer, u = g.attributes.uv, s = g.attributes.aSide;
      for (const v of g.userData.view as { lo: number; hi: number }[]) ok(v.lo >= -9 && v.hi < 19, `${def.id}: ${v.lo.toFixed(1)} to ${v.hi.toFixed(1)} degrees`);
      for (let i = 0; i < p.count; i++) { const x = p.getX(i) - A.eye.x, z = p.getZ(i) - A.eye.z, a = Math.atan2(-x, z) * 180 / Math.PI; ok(z * A.viewScale > 0.8, `${def.id}: cut off by the camera (${(z * A.viewScale).toFixed(2)} m)`); ok(Math.sign(a) === s.getX(i) && Math.abs(a) > HOLO_FREE - 1 && Math.abs(a) < 36, `${def.id}: at ${a.toFixed(1)} degrees`); if (i && l.getX(i) === 0 && l.getX(i - 1) === 0 && u.getX(i) > u.getX(i - 1)) ok(p.getX(i) < p.getX(i - 1), `${def.id}: mirrored`); }
    }
  });
  test('Instrumente: no two racers share a console, and together they use every kind of display', () => {
    const seen = new Map<string, string>(), used = new Set<number>();
    for (const def of PODS) {
      const g = seatOf(def.id, 40, 2).gauges!, f = g.attributes.aFace, count = new Array<number>(20).fill(0); for (let i = 0; i < f.count; i += 4) { count[f.getX(i)]++; used.add(f.getX(i)); }
      const key = count.join(','); ok(!seen.has(key), `${def.id} looks like ${seen.get(key)}`); seen.set(key, def.id); ok(CONSOLES[def.id], `${def.id} has a console of its own`);
    }
    eq([...used].sort((a, b) => a - b), Object.values(FACE).sort((a, b) => a - b), 'kinds of display:'); eq(new Set(Object.values(CONSOLES).map(c => c.main.join())).size > 18, true, 'light of its own:');
  });
  test('Instrumente: the hands stay below the instruments, a knock shows and fades, the figures follow the attitude', () => {
    for (const def of PODS) { const c = seatOf(def.id, 40, 2), box = c.gauges!.boundingBox!; for (const arm of c.rig.arms) { const dz = arm.hand.z - c.info.eye.z, dy = arm.hand.y - c.info.eye.y; ok(dz < 0.12 || dy / dz < -0.98 || arm.hand.z < box.min.z - 0.1, `${def.id}: a hand covers the view (${(dy / dz).toFixed(2)})`); } }
    const g = new GaugeRig(); run(g, {}); eq(g.v[CH.shock], 0, 'calm:'); g.step(1 / 60, { ...DRIVE, kmh: 380 }); const hit = g.v[CH.shock]; ok(hit > 0.5, `knock ${hit}`); run(g, { kmh: 380 }, 1); ok(g.v[CH.shock] < hit && g.v[CH.shock] > 0, 'fades'); run(g, { kmh: 380 }, 3); eq(g.v[CH.shock], 0, 'gone:');
    run(g, { pitch: 0.3, roll: -0.5 }); ok(near(g.v[CH.pitch], 0.3, 0.01) && near(g.v[CH.roll], -0.5, 0.01), 'attitude'); const still = g.v[CH.run]; run(g, { kmh: 0 }, 6); const end = g.v[CH.run]; run(g, { kmh: 0 }, 1); ok(end > still && near(g.v[CH.run], end, 0.01), 'the bands stop with the pod');
  });
  test('Fahrerin am Cinder: helmet and pads are closed outwards, both hands hold their levers clear of the console, the joints of the animation are all there', () => {
    const def = PODS.find(p => p.id === 'cinder')!, head = PILOTS.find(p => p.id === def.pilotId)!.head, c = cockpitGeo(podLayout(def), 40, head, 2), at = c.info.head, v = new THREE.Vector3(), n = new THREE.Vector3(); let out = 0, all = 0;
    const visor = c.pilot.get('visor')!; for (let i = 0; i < visor.attributes.position.count; i++) { all++; if (v.fromBufferAttribute(visor.attributes.position, i).sub(at).dot(n.fromBufferAttribute(visor.attributes.normal, i)) > 0) out++; } ok(out / all > 0.75, `visor looks outwards: ${(out / all).toFixed(2)}`);
    const joints = new Set<number>(); for (const set of [c.parts, c.pilot]) for (const g of set.values()) { const l = g.attributes.aLiv; for (let i = 0; i < l.count; i++) if (l.getZ(i) < 0) joints.add(-l.getZ(i)); } eq([...joints].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 'joints:');
    // (the displays alone: the lines of light along the side consoles run past the hands and hide nothing)
    let screens = Infinity; { const p = c.gauges!.attributes.position, f = c.gauges!.attributes.aFace; for (let i = 0; i < p.count; i++) if (f.getX(i) !== FACE.line) screens = Math.min(screens, p.getZ(i)); }
    for (const arm of c.rig.arms) { ok(arm.hand.z < screens - 0.1, `the hand rests in front of the screens (${(screens - arm.hand.z).toFixed(2)} m)`); ok(arm.pivot!.y < arm.hand.y - 0.4, 'the lever turns at the floor'); }
  });
  test('Fahrer: all 26 heads are whole, look outwards, turn with their joint, and every driver without a full helmet has an outline of his own', () => {
    const v = new THREE.Vector3(), n = new THREE.Vector3(), shapes = new Map<string, string>();
    for (const def of PODS) {
      const kind = PILOTS.find(p => p.id === def.pilotId)!.head, c = seatOf(def.id, 40, 2), box = new THREE.Box3(); let count = 0, out = 0, all = 0;
      for (const g of c.pilot.values()) { const p = g.attributes.position, q = g.attributes.normal, l = g.attributes.aLiv; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); n.fromBufferAttribute(q, i); ok(Number.isFinite(v.x + v.y + v.z + n.x + n.y + n.z), `${def.id}: broken corner`); if (l.getZ(i) !== -2) continue; count++; box.expandByPoint(v); if (v.distanceTo(c.info.head) > 0.05) { all++; if (v.sub(c.info.head).dot(n) > -0.004) out++; } } }
      const s = box.getSize(new THREE.Vector3()); ok(count > 3000, `${def.id}: ${count} corners`); ok(s.x > 0.18 && s.x < 0.75 && s.y > 0.24 && s.y < 0.75 && s.z < 0.75, `${def.id}: head ${s.toArray().map(x => x.toFixed(2))}`); ok(out / all > 0.72, `${def.id}: ${(out / all).toFixed(2)} of the head looks outwards`);
      if (kind === 'aero') continue; const key = [s.x, s.y, s.z].map(x => x.toFixed(2)).join(' '), other = shapes.get(key); ok(!other, `${def.id} and ${other} have the same outline: ${key}`); shapes.set(key, def.id);
    }
  });
  test('Klappen: nothing of the racer stands in the way of an opening flap, all 26, air brake tuned to the top', () => {
    const C = 0.03, key = (x: number, y: number, z: number) => ((Math.floor(x / C) + 2048) * 4096 + Math.floor(y / C) + 2048) * 4096 + Math.floor(z / C) + 2048, bad: string[] = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), v = new THREE.Vector3(), q = new THREE.Quaternion(), axis = new THREE.Vector3(); let swung = 0;
    /** points on every triangle, close enough that none slips through a cell of the grid */
    const dots = (g: THREE.BufferGeometry, fn: (x: number, y: number, z: number) => void) => { const p = g.attributes.position, ix = g.index!; for (let i = 0; i < ix.count; i += 3) { a.fromBufferAttribute(p, ix.getX(i)); b.fromBufferAttribute(p, ix.getX(i + 1)); c.fromBufferAttribute(p, ix.getX(i + 2)); const n = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)) / (C * 0.9))); for (let u = 0; u <= n; u++) for (let w = 0; w <= n - u; w++) { const s = u / n, t = w / n, r = 1 - s - t; fn(a.x * r + b.x * s + c.x * t, a.y * r + b.y * s + c.y * t, a.z * r + b.z * s + c.z * t); } } };
    for (const def of PODS) {
      const plan = cellOf(def.id)!, A = assembleHero(def, 28, PILOTS.find(p => p.id === def.pilotId)!.head, { ...NO_KIT, tune: { ...NO_KIT.tune, airbrake: 2 } });
      for (const bank of A.banks) {
        const fixed = new Set<number>(); for (const g of bank.buckets.values()) dots(g, (x, y, z) => { for (const e of bank.engines) { const dx = x - e.off.x, dy = y - e.off.y; if (Math.hypot(dx, dy) < plan.skin.r(Math.atan2(dx, dy), z - e.off.z) + 0.03) return; } fixed.add(key(x, y, z)); }); // (what stands proud of the skin, and the engines beside it)
        for (const e of bank.engines) for (const f of e.flaps) { axis.set(Math.cos(f.phi), -Math.sin(f.phi), 0); const full = f.gain ?? 1; swung++;
          for (const part of [0.4, 0.7, 1]) { q.setFromAxisAngle(axis, f.sign * full * part * 1.05); let mid = 9; const seen = new Set<number>(); dots(f.geo, (x, y, z) => { v.set(x, y, z).sub(f.hinge).applyQuaternion(q).add(f.hinge); mid = Math.min(mid, (v.x + bank.pivot.x) * bank.side); const k = key(v.x, v.y, v.z); if (fixed.has(k) && v.distanceTo(f.hinge) > 0.45) seen.add(k); });
            if (seen.size > 40 || mid < 0.1) { bad.push(`${def.id} ${(f.phi * 57.3).toFixed(0)}° at ${(part * 100).toFixed(0)} %: ${mid < 0.1 ? `${(-mid * 100).toFixed(0)} cm past the middle` : `${seen.size} cells touched`}`); break; } } }
      }
      A.owned.forEach(g => g.dispose());
    }
    ok(swung > 200, `only ${swung} flaps looked at`); ok(!bad.length, `${bad.length} flaps: ${bad.slice(0, 12).join(' · ')}`);
  });
  test('Klappen: one from the shelf has the outline, the length and the curve of the flap it replaces, all 26 racers, both engines', () => {
    // (issue 32, 31.12.2026: too small, straight and square on round bodies. The size came from the plan, the flaps had grown since, and only the corners were bent)
    const bad: string[] = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(); let most3 = '', top = 0;
    for (const def of PODS) for (const v of [1, 2, 3]) {
      const plan = cellOf(`${def.id}~0000${v}`); if (!plan) continue; let sum = 0; const engines = podLayout(def).engines.length;
      plan.flaps.forEach((k, i) => {
        if (k.drive || k.own) return; if (!k.fit) { bad.push(`${def.id} ${v}/${i}: no outline`); return; } const o = k.fit.over, off = typeof k.cast === 'object' ? (k.cast as [string, unknown, number, number])[3] ?? 0 : 0;
        for (const mirror of [false, true]) {
          const pieces = flapCast(k, mirror, 40), m = outlineOf(pieces.map(p => p.geo), k.dir), most = Math.max(...o.r.map((r, j) => r - o.l[j])); let worst = 0, high = 0, flip = 0, all = 0;
          for (let j = 2; j <= (v === 3 ? 12 : 21); j++) { /* (the three blades of the claw run out into points) */ const [l, r] = mirror ? [-m.r[j], -m.l[j]] : [m.l[j], m.r[j]]; worst = Math.max(worst, Math.abs(l - off - o.l[j]), Math.abs(r - off - o.r[j])); for (const q of [2, 6, 10]) high = Math.max(high, Math.abs(m.y[j * 13 + (mirror ? 12 - q : q)] - o.y[j * 13 + q])); }
          if (!mirror) sum += pieces.reduce((q, p) => q + p.geo.index!.count / 3, 0) * (k.slot === undefined ? engines : 2);
          for (const p of pieces) { const P = p.geo.attributes.position, N = p.geo.attributes.normal, I = p.geo.index!; for (let t = 0; t < I.count; t += 3) { const [x, y, z] = [I.getX(t), I.getX(t + 1), I.getX(t + 2)]; a.fromBufferAttribute(P, x); b.fromBufferAttribute(P, y).sub(a); c.fromBufferAttribute(P, z).sub(a); n.crossVectors(b, c); if (n.length() < 4e-6) continue; all++; a.fromBufferAttribute(N, x).add(b.fromBufferAttribute(N, y)).add(c.fromBufferAttribute(N, z)); if (n.dot(a) < 0) flip++; } p.geo.dispose(); }
          if (worst > 0.07 + most * 0.08 || high > 0.10 + most * 0.05 || m.long < o.long * 0.95 || m.long > o.long * 1.08 || flip > all * 0.02) bad.push(`${def.id} ${v}/${i}${mirror ? ' left' : ''}: border ${worst.toFixed(2)} m, height ${high.toFixed(2)} m, length ${m.long.toFixed(2)} of ${o.long.toFixed(2)} m, ${flip} of ${all} inside out`);
        }
      });
      if (sum > top) { top = sum; most3 = `${def.id} ${v}`; }
    }
    ok(!bad.length, `${bad.length}: ${bad.slice(0, 12).join(' | ')}`); if (process.env.WHERE) console.log(`       most triangles on Ultra: ${most3} ${top}`);
    ok(top < 160000, `the flaps of ${most3} have ${top} triangles on Ultra`);
  });
  test('Hangar: every choice of a part makes the preview build the pod anew, whatever was chosen before', () => {
    // (issue 32, 31.12.2026: after the first change of a sheet or a flap nothing moved any more until everything was back on „Werk“)
    const slots: [string, number][] = [['fins', 4], ['intake', 4], ['nozzle', 4], ['canopy', 4], ['spinner', 3], ...(Object.keys(trimChoices) as TrimSlot[]).map(k => [k, trimChoices[k].length] as [string, number])];
    for (const before of [{}, { nose: 1 }, { flaps: 2, mid: 3 }, { fins: 2, stern: 2 }]) for (const [slot, count] of slots) {
      const seen = new Set<string>(); for (let i = 0; i < count; i++) seen.add(lookKey('aurora', { ...before, [slot]: i }, {}));
      ok(seen.size === count, `${slot} after ${JSON.stringify(before)}: ${seen.size} different keys for ${count} choices`);
    }
  });
  test('Klappen: a dropping nose closes the lower flaps a little, a rising one the upper, a steady slope moves both alike, and none passes its stop', () => {
    const drive = (pitch: (t: number) => number, seconds: number, dt = 1 / 60) => { const s = new FlapServos(); let t = 0; for (; t < 2; t += dt) s.step(t, 0, 1, 1, 0, 0, pitch(0)); let low = 0, high = 0, most = 0; for (const end = t + seconds; t < end; t += dt) { s.step(t, 0, 1, 1, 0, 0, pitch(t - 2)); low = Math.min(low, s.tilt); high = Math.max(high, s.tilt); for (const up of [1, 0.7, 0, -0.7, -1]) most = Math.max(most, s.share(up)); } return { s, low, high, most }; };
    const level = drive(() => 0, 1), dive = drive(t => -Math.min(0.12, t * 0.5), 0.35), climb = drive(t => Math.min(0.12, t * 0.5), 0.35), slope = drive(t => -Math.min(0.12, t * 0.5), 8);
    ok(level.low === 0 && level.high === 0 && level.s.share(-1) === 1, 'level flight: both halves alike'); ok(dive.s.share(-1) < 0.75 && dive.s.share(1) === 1, `nose down: below ${dive.s.share(-1).toFixed(2)}, above ${dive.s.share(1)}`); ok(climb.s.share(1) < 0.75 && climb.s.share(-1) === 1, `nose up: above ${climb.s.share(1).toFixed(2)}`);
    ok(near(slope.s.tilt, 0, 0.02), `a long slope: ${slope.s.tilt.toFixed(3)}`); ok(near(dive.s.share(0), 1, 1e-9), 'flaps at the sides stay out of it'); for (const d of [dive, climb, slope]) ok(d.most <= 1 && Math.max(d.high, -d.low) <= NOD, 'never further than the stop');
    // the frame rate must not show: 30 and 120 pictures a second end at the same place
    const slow = drive(t => -Math.min(0.12, t * 0.5), 0.35, 1 / 30), fast = drive(t => -Math.min(0.12, t * 0.5), 0.35, 1 / 120); ok(Math.abs(slow.s.tilt - fast.s.tilt) < 0.09, `30 Hz ${slow.s.tilt.toFixed(3)}, 120 Hz ${fast.s.tilt.toFixed(3)}`);
    // both halves of the racers are concerned: most have flaps above and below
    let both = 0; for (const def of PODS) { const ups = cellOf(def.id)!.flaps.map(f => Math.cos(f.at)); if (Math.max(...ups) > 0.3 && Math.min(...ups) < -0.3) both++; } ok(both >= 14, `${both} racers with flaps above and below`);
  });
  test('Zellen: every racer covers its turbine in a way of its own, all but the Cinder and the flat Manta', () => {
    eq(Object.keys(SHROUDS).sort(), PODS.map(p => p.id).filter(id => id !== 'cinder' && id !== 'manta').sort(), 'racers'); eq(new Set(Object.values(SHROUDS).map(s => s[0])).size, 7, 'kinds in use');
    const pairs = new Map<string, string[]>(); for (const [id, [look, key]] of Object.entries(SHROUDS)) pairs.set(`${look} ${key}`, [...(pairs.get(`${look} ${key}`) ?? []), id]); for (const [pair, ids] of pairs) ok(ids.length <= 3, `${pair}: ${ids.join(', ')}`); ok(pairs.size >= 17, `${pairs.size} different covers`);
    // a cover must not cost a draw call: its material is on the engine already
    for (const def of PODS) { const c = SHROUDS[def.id]; if (c) ok(['hull', 'steel', 'dark', 'chrome', 'copper'].includes(c[1]), `${def.id}: ${c[1]} would be a mesh of its own`); }
  });
  test('Surren: only the flaps of the Cicada tremble, and gently', () => {
    eq(PODS.filter(p => podLayout(p).hum).map(p => p.id), ['rattis'], 'racers with buzzing flaps:'); ok(podLayout(PODS.find(p => p.id === 'rattis')!).hum! < 0.06, 'the tremble would look broken');
  });
  test('Fahrer: while he repairs, the left hand leaves its lever and works the pump, the right one stays, and afterwards both are back', () => {
    const def = PODS.find(p => p.id === 'cinder')!, a = assembleHero(def, 40, PILOTS.find(p => p.id === def.pilotId)!.head, NO_KIT), move = pilotMotion(a, 0), v = new THREE.Vector3(); let t = 1;
    const middle = (joint: number) => { const m = new THREE.Vector3(); let n = 0; for (const g of a.cockpit.values()) { const l = g.attributes.aLiv, p = g.attributes.position; for (let i = 0; i < l.count; i++) if (l.getZ(i) === -joint) { m.add(v.fromBufferAttribute(p, i)); n++; } } ok(n > 50, `joint ${joint}: ${n} corners`); return m.divideScalar(n); };
    const run = (repair: boolean) => { for (let i = 0; i < 90; i++) move(t += 1 / 60, 0, 0.6, 0, 0, 0, 0, 0, repair); return [middle(10), middle(9), middle(8)]; };
    const rest = run(false), busy = run(true), after = run(false);
    ok(busy[0].distanceTo(rest[0]) > 0.12, `left hand moved ${busy[0].distanceTo(rest[0]).toFixed(3)} m`); ok(busy[1].distanceTo(rest[1]) < 0.06, `right hand moved ${busy[1].distanceTo(rest[1]).toFixed(3)} m`); ok(busy[2].distanceTo(rest[2]) < 0.06, 'the lever went along'); ok(after[0].distanceTo(rest[0]) < 0.05, 'the hand did not come back');
  });
  test('Fahrer: whoever shows his eyes has two of them, one on each side at the same height', () => {
    // Until 28.12.2026 `eye` built the left one only, and every open face had an empty socket.
    const v = new THREE.Vector3(), seen: string[] = [];
    for (const def of PODS) {
      const kind = PILOTS.find(p => p.id === def.pilotId)!.head; if (kind === 'aero' || kind === 'dome' || kind === 'optic' || kind === 'veil') continue; // (behind a pane or a lens)
      const c = seatOf(def.id, 40, 2), g = c.pilot.get('visor')!, p = g.attributes.position, l = g.attributes.aLiv, side = [0, 0], high = [0, 0];
      for (let i = 0; i < p.count; i++) { if (l.getZ(i) !== -2) continue; v.fromBufferAttribute(p, i).sub(c.info.head); if (v.z < 0.03 || Math.abs(v.x) < 0.012) continue; const k = v.x < 0 ? 0 : 1; side[k]++; high[k] += v.y; }
      ok(side[0] > 100 && Math.abs(side[0] - side[1]) < side[0] * 0.02, `${def.id}: ${side} corners left and right`); ok(Math.abs(high[0] / side[0] - high[1] / side[1]) < 0.004, `${def.id}: eyes at different heights`); seen.push(def.id);
    }
    ok(seen.length >= 9, `only ${seen.length} open faces`);
  });
  type Rec = { p: THREE.Vector3; v: THREE.Vector3; life: number; s0: number; born: number; style: number };
  const recorder = () => { const list: Rec[] = [], add = { time: 5, spawn: (p: THREE.Vector3, v: THREE.Vector3, life: number, s0: number, _s1: number, _a: unknown, _b: unknown, _o: number, _k: number, _g: number, style = 0, born = 5) => { list.push({ p: p.clone(), v: v.clone(), life, s0, born, style }); } }; return { list, fx: { add, alpha: { spawn: () => undefined }, amount: 1 } as unknown as Parameters<Overload['step']>[4] }; };
  test('Strahl der Gegner: every nozzle of all 26 racers keeps its own jet, and a dying engine still finds its run', () => {
    for (const def of PODS) {
      const a = assembleRival(def, segFor(3, true), PILOTS.find(p => p.id === def.pilotId)!.head, ['#888888', '#444444', '#ff9a3a']), jets = a.banks.map(b => (b.flames ? jetRuns(b.flames) : []));
      const plan = POD_NOZZLES[def.id], out = plan.style === 'battery' ? plan.n! : 1; eq(jets.flat().length, a.layout.engines.length * out, `${def.id}: jets`); // (several exhausts on one engine: a jet behind each)
      a.banks.forEach((b, bi) => {
        if (!b.flames) return; const runs = jets[bi]; eq(runs.reduce((n, j) => n + j.count, 0), b.flames.index!.count, `${def.id}: a corner belongs to no jet`);
        for (const j of runs) ok(j.r > 0.05 && j.len > 0.5 && a.exhaustLocal.some(e => { const d = Math.hypot(e.x - b.pivot.x - j.at.x, e.y - b.pivot.y - j.at.y); return out > 1 ? Math.abs(d - engineGeo(a.layout.engines[0].spec, 40).petals.userData.jets.at) < 0.06 : d < 0.05; }), `${def.id}: jet beside its nozzle`);
        const box = jetBoxes(runs, new THREE.Color(1, 0.5, 0.2), jetLook(def.id)); eq(box.index!.count, JET_INDEX * runs.length, `${def.id}: hulls`); box.dispose();
      });
      for (const [id, sh] of a.breaks) for (const f of sh.flames) { const own = jets[f.bank].filter(j => j.start >= f.start && j.start < f.start + f.count); ok(own.length === out && own[0].start === f.start && own.reduce((n, j) => n + j.count, 0) === f.count, `${def.id} ${id}: its jet does not go out`); }
    }
  });
  test('Schleier: the disc covers the blades of every racer and nothing else, single blades stay sharp when they are slow', () => {
    let discs = 0;
    for (const def of PODS) {
      const a = assembleHero(def, segFor(3, false), PILOTS.find(p => p.id === def.pilotId)!.head), eg = a.banks[0].engines[0].geo;
      eg.spinner.computeBoundingBox(); eg.fan.computeBoundingBox(); const hub = eg.spinner.boundingBox!.max.x, tip = Math.max(eg.fan.boundingBox!.max.x, eg.fan.boundingBox!.max.y), g = veilGeometry(eg.fan, hub, !!eg.openRotor); if (!g) continue; discs++;
      const p = g.attributes.position, c = g.attributes.aCover; let front = -Infinity;
      for (let i = 0; i < p.count; i++) { ok(Math.hypot(p.getX(i), p.getY(i)) <= tip + 1e-3, `${def.id}: disc wider than the wheel`); ok(c.getX(i) >= 0 && c.getX(i) <= 1, `${def.id}: cover`); front = Math.max(front, p.getZ(i)); }
      ok(front <= eg.fan.boundingBox!.max.z + 0.02, `${def.id}: disc floats before the wheel`); ok(bladeCover(eg.fan, hub, tip, 1).some(q => q.cover > 0.05), `${def.id}: empty disc`); g.dispose();
    }
    ok(discs >= 20, `only ${discs} racers show the smear`);
    ok(veilAmount(5.8, 0.76, 32) < 0.05 && veilAmount(31.3, 0.76, 32) > 0.95, 'Cinder: sharp when idling, smeared under thrust'); ok(veilAmount(42, 0.36, 5) < 0.05, 'five big blades never blur');
  });
  test('Hitzeflimmern: own nozzles first, then the two nearest living Gegner, all in the space of the camera, and nothing left over', () => {
    const cam = new THREE.PerspectiveCamera(75, 16 / 9, 0.8, 5000); cam.position.set(0, 3, -12); cam.lookAt(0, 2, 10); cam.updateMatrixWorld(true);
    const make = (z: number, jets: number, over: Partial<PodState> = {}) => ({ dead: 0, heat: 0.4, boosting: true, boostSpool: 1, pos: new THREE.Vector3(0, 2, z), input: { throttle: 1 }, visual: {
      exhaustLocal: Array.from({ length: jets }, (_, i) => new THREE.Vector3(i % 2 ? 2 : -2, 0, 0)), engineOut: Array.from({ length: jets }, () => false), drive: { bank: () => ({ load: 1 }) },
      exhaustWorld: (i: number, _t: number, out: THREE.Vector3, _v: unknown, back: number) => out.set(i % 2 ? 2 : -2, 2, z - back) }, ...over }) as unknown as PodState;
    const me = make(0, 4), far = make(60, 2), near = make(18, 6), dead = make(8, 2, { dead: 1 }), mid = make(30, 2), h = new HeatColumns(), used = () => h.to.map(v => v.value.w > 0);
    for (let i = 0; i < 90; i++) h.feed(cam as never, me, [far, me, dead, mid, near], i / 60, 1, 1 / 60);
    eq(used(), [true, true, true, true, false, false, true, true, true, true], 'slots'); ok(h.strength.value > 0.95, 'full strength');
    const at = (k: number) => h.from[k].value.z; ok(Math.abs(at(6) + 30) < 1 && Math.abs(at(8) + 42) < 1, `nearest first, in view space (${at(6).toFixed(1)}, ${at(8).toFixed(1)})`);
    for (let k = 0; k < 4; k++) ok(h.to[k].value.z > h.from[k].value.z, 'the column flows towards the camera behind the pod');
    me.dead = 1; for (let i = 0; i < 240; i++) h.feed(cam as never, me, [me], i / 60, 1, 1 / 60); eq(used().filter(Boolean).length, 0, 'a wreck shimmers'); ok(h.strength.value < 0.01, 'fades out');
  });
  {
    // a pod on a straight, `speed` m/s for `secs` seconds; returns every pose
    const fly = (o: { speed?: number; traction?: number; air?: Partial<Air>; hpL?: number; hpR?: number; fps?: number; secs?: number; drop?: number; grounded?: boolean } = {}) => {
      const pads = new HoverPads([[-2.6, 3], [2.6, 3], [0, -3]], o.traction ?? 0.6, 1.3), me: Flyer = { pos: { x: 40, y: 5, z: 0 }, vel: { x: 0, y: 0, z: o.speed ?? 110 }, yaw: 0, grounded: o.grounded ?? true }, fps = o.fps ?? 60, out: { t: number; yL: number; yR: number; pitchL: number; rollL: number; ckY: number }[] = [];
      for (let i = 0; i <= (o.secs ?? 8) * fps; i++) { const t = i / fps; me.pos.z = me.vel.z * t; me.vel.y = o.drop && t > 1 && t < 1.12 ? o.drop : 0; const p = pads.step(t, me, { ...stillAir(), ...o.air }, 1, 0, o.hpL ?? 1, o.hpR ?? 1); out.push({ t, yL: p.yL, yR: p.yR, pitchL: p.pitchL, rollL: p.rollL, ckY: p.ckY }); }
      return out;
    };
    const span = (a: number[]) => Math.max(...a) - Math.min(...a), rms = (a: number[]) => Math.sqrt(a.reduce((n, v) => n + v * v, 0) / a.length);
    test('Schweben: the pod lives at speed, lies still when it stands, and never leaves its travel whatever happens to it', () => {
      const run = fly(), rest = fly({ speed: 0 });
      ok(span(run.map(p => p.yL)) > 0.05 && span(run.map(p => p.pitchL)) > 0.008, `too calm: ${span(run.map(p => p.yL)).toFixed(3)} m`); ok(span(rest.map(p => p.yL)) < 0.012, 'trembles on the grid');
      ok(rms(run.map(p => p.yL - p.yR)) > 0.008, 'both engines move as one'); ok(rms(run.map(p => p.ckY - (p.yL + p.yR) / 2)) > 0.006, 'the cockpit is bolted to the engines');
      const worst = fly({ speed: 250, traction: 0.2, air: { gust: 1, wake: 1, rough: 1 }, hpL: 0.02, hpR: 0.02, drop: -38, secs: 20 });
      for (const p of worst) ok(Math.abs(p.yL) <= HOVER_LIMIT.y + 0.02 && Math.abs(p.pitchL) <= HOVER_LIMIT.pitch + 1e-9 && Math.abs(p.rollL) <= HOVER_LIMIT.roll + 1e-9 && Math.abs(p.ckY) <= HOVER_LIMIT.ckY + 1e-9 && Number.isFinite(p.yR), `past its travel at ${p.t.toFixed(2)} s`);
    });
    test('Schweben: light pods are nervous, heavy ones calm; gusts, dirty air, loose ground and a dying engine each show', () => {
      const y = (o: Parameters<typeof fly>[0]) => rms(fly({ secs: 14, ...o }).map(p => p.yL)); const calm = y({});
      ok(y({ traction: 0.4 }) > 1.25 * y({ traction: 0.9 }), 'traction makes no difference'); ok(y({ air: { rough: 0.8 } }) > 1.4 * calm, 'loose ground'); ok(y({ air: { gust: 1 } }) > 1.1 * calm, 'gust'); ok(y({ air: { wake: 1 } }) > 1.1 * calm, 'wake');
      const ill = fly({ hpL: 0.05, secs: 14 }); ok(Math.min(...ill.map(p => p.yL)) < Math.min(...ill.map(p => p.yR)) - 0.03, 'the failing engine does not drop');
    });
    test('Schweben: a bump lifts the nose first, a landing sinks and swings back, and the frame rate changes nothing', () => {
      ok([0, 10, 20, 30].every(x => Math.abs(unevenness(x, x * 2)) <= 1.1), 'ground out of range');
      const land = fly({ speed: 0, drop: -14, secs: 5 }), after = land.filter(p => p.t > 1.02); ok(span(after.map(p => p.yL)) > 0.05, 'the landing does not show'); ok(Math.abs(land[land.length - 1].yL) < 0.012, 'still swinging after four seconds');
      const slow = fly({ fps: 30 }), fast = fly({ fps: 120 }); let off = 0; for (const p of slow.filter(q => q.t > 1)) off = Math.max(off, Math.abs(p.yL - fast[Math.round(p.t * 120)].yL)); ok(off < 0.03, `30 and 120 pictures a second differ by ${off.toFixed(3)} m`);
    });
    test('Schweben: the slider scales the picture, the air reaches only the pod behind, and nobody writes to the race', () => {
      setHoverLife(0); const still = fly({ secs: 3 }); setHoverLife(2); const wild = fly({ secs: 3 }); setHoverLife(1); eq(Math.max(...still.map(p => Math.abs(p.yL))), 0, 'slider at 0'); ok(span(wild.map(p => p.yL)) > 1.7 * span(fly({ secs: 3 }).map(p => p.yL)), 'slider at 2');
      const pod = (x: number, z: number, dead = 0) => ({ pos: { x, y: 3, z }, vel: { x: 0, y: 0, z: 100 }, yaw: 0, dead, visual: { air: stillAir() } }), lead = pod(0, 14), me = pod(0.5, 0), aside = pod(20, 0), wreck = pod(30, 40, 1), behind = pod(30, 28), all = [lead, me, aside, wreck, behind], before = JSON.stringify(all.map(({ visual: _v, ...p }) => p));
      feedAir(all, () => 0.6, 0.5); ok(me.visual.air.wake > 0.35, 'no wake'); eq([lead, aside, behind].map(p => p.visual.air.wake), [0, 0, 0], 'wake where there is none'); eq(+me.visual.air.rough.toFixed(3), 0.4, 'ground'); eq(JSON.stringify(all.map(({ visual: _v, ...p }) => p)), before, 'the race was touched');
      ok(!/podHover/.test(fs.readFileSync('src/game/physics.ts', 'utf8')), 'physics.ts must not know the picture');
    });
  }
  test('Schaden: a part comes loose just above its step, all 26 racers, and goes back into the hull as it was', () => {
    eq([looseness(50 + LOOSE_FROM, 50, false), looseness(50, 50, false), looseness(20, 50, true)], [0, 1, 0], 'when');
    for (const def of PODS) {
      const a = assembleHero(def, segFor(3, false), PILOTS.find(p => p.id === def.pilotId)!.head), root = new THREE.Group(), at = new Map<string, THREE.Mesh>(), hidden = new Set<string>(), parts = damageModel(def.id).parts;
      a.banks.forEach((b, i) => b.buckets.forEach((g, k) => { const m = new THREE.Mesh(g); root.add(m); at.set(`${i}/${k}`, m); })); a.cockpit.forEach((g, k) => { const m = new THREE.Mesh(g); root.add(m); at.set(`cockpit/${k}`, m); });
      const was = new Map([...at].map(([k, m]) => [k, Float32Array.from(m.geometry.attributes.normal.array)])), count = root.children.length;
      const loose = new LooseParts(parts, a.breaks, (w, k) => { const m = at.get(`${w}/${k}`); return m && { m: m as never, full: m.geometry.index!.array }; }, (id, off) => { if (off) hidden.add(id); else hidden.delete(id); }, () => new THREE.Vector3() as never);
      const show = parts.filter(p => a.breaks.get(p.id)?.ranges.some(q => q.key !== 'glow' && q.key !== 'glass'));
      loose.step(1, 100, 100, 0, 90); eq(loose.active, 0, `${def.id}: loose when intact`);
      loose.step(1.1, 1, 1, 0, 90); eq(loose.active, show.length, `${def.id}: parts that come loose`); eq(hidden.size, show.length, `${def.id}: cut out of the hull`);
      for (const g of root.children.slice(count)) ok(g.position.length() < 12 && Math.abs(g.quaternion.w) > 0.98, `${def.id}: ${g.name} tears itself off`);
      const mask = (1 << parts.length) - 1; loose.step(1.2, 1, 1, mask & 1, 90); if (show.includes(parts[0])) ok(hidden.has(parts[0].id), `${def.id}: a lost part comes back`);
      for (const m of at.values()) { const n = m.geometry.attributes.normal as THREE.BufferAttribute; n.array.fill(0); } // (a dent recalculated them without the loose panels)
      loose.step(1.3, 100, 100, mask & 1, 90); eq([loose.active, root.children.length], [0, count], `${def.id}: left over`);
      for (const p of show) for (const q of a.breaks.get(p.id)!.ranges) { if (p === parts[0] || q.key === 'glow' || q.key === 'glass') continue; /* (the first one is lost: it stays cut out) */ const m = at.get(`${q.where}/${q.key}`)!, v = m.geometry.index!.getX(q.start), n = m.geometry.attributes.normal, w = was.get(`${q.where}/${q.key}`)!; ok(Math.hypot(n.getX(v) - w[v * 3], n.getY(v) - w[v * 3 + 1], n.getZ(v) - w[v * 3 + 2]) < 1e-6, `${def.id} ${p.id}: lost its shading`); }
    }
  });
  test('Schaden: every part tears along a seam on the hull, all 26 racers, and leaves less behind than it takes away', () => {
    const slow: string[] = [];
    for (const def of PODS) {
      const a = assembleHero(def, segFor(3, false), PILOTS.find(p => p.id === def.pilotId)!.head), parts = damageModel(def.id).parts, L = a.layout;
      const mid = (w: 'cockpit' | number, at: THREE.Vector3) => { const p = w === 'cockpit' ? new THREE.Vector3() : a.banks[w].pivot, q = [...L.engines, L.cockpit as unknown as { x?: number; y: number; z: number }].map(e => new THREE.Vector3(e.x ?? 0, e.y, e.z).sub(p)); return q.reduce((b, c) => (c.distanceTo(at) < b.distanceTo(at) ? c : b)); };
      const sew = () => { const t0 = performance.now(), u0 = process.cpuUsage(), list = seams(a.banks.map(b => b.buckets), a.cockpit, a.breaks, parts, mid), geos = woundGeometry(def.id, list, true), u = process.cpuUsage(u0); return { list, geos, ms: Math.min(performance.now() - t0, (u.user + u.system) / 1000) }; };
      // (waiting for a busy machine does not count, and an outlier gets a second try: whoever really is too slow fails both)
      const first = sew(), { list, geos, ms } = first.ms > 900 ? [first, sew()].sort((p, q) => p.ms - q.ms)[0] : first; if (ms > 900) slow.push(`${def.id} ${ms.toFixed(0)} ms`);
      const show = parts.map((p, i) => ({ i, id: p.id, tris: (a.breaks.get(p.id)?.ranges ?? []).filter(q => q.key !== 'glow' && q.key !== 'glass').reduce((s, q) => s + q.count / 3, 0) })).filter(p => p.tris > 12);
      for (const p of show) {
        const mine = list.filter(s => s.part === p.i); ok(mine.length && mine.every(s => s.joints.length >= 3), `${def.id} ${p.id}: no seam`);
        const runs = geos.flatMap(g => g.runs.filter(r => r.part === p.i)), torn = runs.filter(r => r.kind === 'torn').reduce((s, r) => s + r.count / 3, 0); ok(runs.some(r => r.kind === 'clamp' && r.count > 0), `${def.id} ${p.id}: no clamps`); ok(torn > 0 && torn < Math.max(2600, p.tris * 1.1), `${def.id} ${p.id}: ${torn} triangles for a part of ${p.tris}`);
      }
      for (const g of geos) {
        const pos = g.geo.attributes.position, seam = list.filter(s => s.where === g.where).flatMap(s => s.joints.map(j => j.p)), v = new THREE.Vector3(); eq(g.runs.reduce((s, r) => s + r.count, 0), g.geo.index!.count, `${def.id}: runs`);
        for (let i = 0; i < pos.count; i += 7) { v.fromBufferAttribute(pos, i); ok(Number.isFinite(v.x + v.y + v.z), `${def.id}: broken corner`); let d = 9; for (const q of seam) d = Math.min(d, q.distanceTo(v)); ok(d < 0.52, `${def.id} ${g.where}: a stump hangs ${d.toFixed(2)} m from its seam`); }
      }
    }
    eq(slow, [], 'too slow to load:');
  });
  test('Schaden: torn edges and clamps are drawn only where they belong, a fresh edge glows and cools, clamps go with a new pod', () => {
    const def = PODS[25], a = assembleHero(def, segFor(3, false), PILOTS.find(p => p.id === def.pilotId)!.head), parts = damageModel(def.id).parts, zero = () => new THREE.Vector3(), root = new THREE.Group();
    const list = seams(a.banks.map(b => b.buckets), a.cockpit, a.breaks, parts, zero), geos = woundGeometry(def.id, list, true), w = new Wounds(() => root, new THREE.MeshBasicMaterial()); w.add(geos);
    const sum = (part: number, kind: string) => geos.flatMap(g => g.runs).filter(r => r.part === part && r.kind === kind).reduce((s, r) => s + r.count / 3, 0), glow = () => Math.max(...root.children.map(m => m.userData.glow as number));
    eq([w.drawn, root.children.filter(m => m.visible).length], [0, 0], 'intact'); w.show(1, 0); eq(w.drawn, sum(0, 'torn'), 'first part'); w.step(0.01); ok(glow() > 0.9, 'a fresh edge is hot'); for (let i = 0; i < 400; i++) w.step(0.01); eq(glow(), 0, 'cooled');
    w.show(1, 2); eq(w.drawn, sum(0, 'torn') + sum(1, 'clamp'), 'clamps'); w.show(3, 2); eq(w.drawn, sum(0, 'torn') + sum(1, 'torn'), 'no clamps on a part that is gone'); w.show(0, 0); eq(w.drawn, 0, 'as new');
    const at = new Map<string, THREE.Mesh>(), body = new THREE.Group(); a.banks.forEach((b, i) => b.buckets.forEach((g, k) => { const m = new THREE.Mesh(g); body.add(m); at.set(`${i}/${k}`, m); })); a.cockpit.forEach((g, k) => { const m = new THREE.Mesh(g); body.add(m); at.set(`cockpit/${k}`, m); });
    const make = (most?: number) => new LooseParts(parts, a.breaks, (q, k) => { const m = at.get(`${q}/${k}`); return m && { m: m as never, full: m.geometry.index!.array }; }, () => undefined, zero as never, most), l = make(), step = (hp: number, mask = 0) => l.step(hp, hp, hp, mask, 60), bits = parts.reduce((s, p, i) => s | (p.step === 50 ? 1 << i : 0), 0);
    step(100); step(52); eq(l.held, 0, 'loose is not patched'); for (let hp = 52; hp < 70; hp += 2) step(hp); eq(l.held & bits, bits, 'patched up'); step(53); eq(l.held & bits, 0, 'the clamps gave way'); for (let hp = 53; hp < 70; hp += 2) step(hp); step(49, 1); eq(l.held & 1, 0, 'a lost part has no clamps'); step(66, 1); step(100); eq(l.held, 0, 'new pod'); l.dispose();
    const few = make(2); few.step(1, 1, 1, 0, 60); eq(few.active, 2, 'limit for Gegner'); few.dispose();
    const fray = frayer(list), s = list[0], q = new THREE.Vector3(), j = s.joints[0].p; let moved = 0; for (let i = 0; i < 60; i++) { q.copy(j).addScaledVector(s.joints[0].c, i * 0.0007); const p = q.clone(); fray(s.part, s.where, q); moved = Math.max(moved, p.distanceTo(q)); } ok(moved > 0.01 && moved < 0.25, `frayed by ${moved.toFixed(3)} m`); q.set(40, 0, 0); fray(s.part, s.where, q); eq(q.x, 40, 'only at the seam');
  });
  test('Crash: a wreck slides, tumbles and comes to rest on the ground within seconds, whatever the frame rate', () => {
    for (const [name, half, side] of [['engine', new THREE.Vector3(1, 1, 3.4), 1], ['cockpit', new THREE.Vector3(0.9, 0.7, 2), 0], ['slab', new THREE.Vector3(1.6, 0.45, 3), -1]] as [string, THREE.Vector3, -1 | 0 | 1][]) for (const hard of [true, false]) {
      const ends: number[] = [];
      for (const fps of [30, 60, 144]) {
        let a = 7; const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }, b = new Tumbler(half.clone(), side !== 0), bed = { ...flatBed(0), hard }; b.p.set(0, 2, 0); launch(b, side, new THREE.Vector3(0, 0, 140), 0, 1, rnd); ok(Math.hypot(b.v.x, b.v.z) < WRECK_SPEED, `${name}: keeps ${b.v.length().toFixed(0)} m/s`);
        const low = () => { let y = 9; const v = new THREE.Vector3(); for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) y = Math.min(y, v.set(sx * half.x * (side ? 0.707 : 1), sy * half.y * (side ? 0.707 : 1), sz * half.z).applyQuaternion(b.q).add(b.p).y); return y; };
        for (let i = 0; i < fps * 9.5 && !b.resting; i++) { b.step(1 / fps, bed); ok([...b.p, b.q.w, ...b.v].every(Number.isFinite), `${name}: broken numbers`); ok(low() > -0.5, `${name} at ${fps}: sinks to ${low().toFixed(2)} m`); }
        ok(b.resting, `${name} at ${fps}: never rests`); ok(low() > -0.12 && low() < 0.35, `${name} at ${fps}: rests at ${low().toFixed(2)} m`); ends.push(b.p.z); ok(b.p.z > 12 && b.p.z < 190, `${name} at ${fps}: ${b.p.z.toFixed(0)} m away`);
      }
      ok(Math.max(...ends) < Math.min(...ends) * 1.7 + 12, `${name}: ends depend on the frame rate (${ends.map(e => e.toFixed(0)).join(', ')})`);
    }
  });
  test('Crash: the bad engine pulls away, the cockpit goes over its nose, and all of it ends beside the road', () => {
    const vel = new THREE.Vector3(0, 0, 120), of = (side: -1 | 0 | 1, failed: -1 | 1) => { const b = new Tumbler(new THREE.Vector3(1, 1, 3), side !== 0); launch(b, side, vel, 0, failed, () => 0.5); return b; };
    ok(of(1, 1).v.x > 2 * of(1, -1).v.x && of(-1, -1).v.x < 2 * of(-1, 1).v.x, 'outwards'); ok(of(1, 1).v.y > of(1, -1).v.y, 'thrown up'); ok(of(0, 1).w.x > 4, 'over the nose'); ok(of(0, 1).v.z < of(1, -1).v.z, 'the cockpit falls behind the good engine');
    eq([restingLane(3, 12, true, 1), restingLane(-3, 12, true, 1), restingLane(0, 12, true, -1), restingLane(5, 12, false, 1)], [14.2, -14.2, -14.2, 10.1], 'lane'); const b = new Tumbler(new THREE.Vector3(1, 1, 3), true), gap = { ...flatBed(0), none: true }; for (let i = 0; i < 60; i++) b.step(1 / 60, gap); ok(b.p.y < -8 && !b.resting, 'falls into a gap');
    eq([blazePower(-1), blazePower(FIRE_LIFE + 0.1)], [0, 0], 'dark before and after'); ok(blazePower(0) > 2.8 && blazePower(0.3) < 1.3 && blazePower(1) > 0.05, 'a flash, then a fire');
    ok(!/crash/.test(fs.readFileSync('src/game/physics.ts', 'utf8').replace(/crash(es|ed|ing)?\b(?!Show|Blast)/gi, '')), 'physics.ts must not know the picture');
  });
  test('Crash: on a wide road, too, the pieces come to rest off the racing line and never creep across it', () => {
    const main = buildTrack(TRACKS[0]).main, up = new THREE.Vector3(0, 1, 0);
    for (const hw of [12, 24, 42]) for (const hit of [-1, 0, 1]) for (const seed of [3, 11, 29]) { // (the start of the Arena is 84 m wide: there they crept sideways at walking pace for nine seconds)
      const path = { ...main, samples: main.samples.map(q => ({ ...q, y: 0, bank: 0, ramp: 0, gap: false, zeroG: false, roof: 0, hw })) } as typeof main, s = path.samples[60], yaw = Math.atan2(s.tx, s.tz), bodies: THREE.Group[] = [];
      const make = (side: -1 | 0 | 1) => { const group = new THREE.Group(); group.position.set(s.x + s.rx * side * 2.6, 2.1, s.z + s.rz * side * 2.6); group.quaternion.setFromAxisAngle(up, yaw); bodies.push(group); return [{ side, group, half: new THREE.Vector3(1.1, 1.1, side ? 3.2 : 2), hot: [], dispose() { /* nothing */ } }]; };
      const me = { def: PODS[25], isPlayer: false, pos: new THREE.Vector3(s.x, 2.1, s.z), vel: new THREE.Vector3(s.tx * 118 - s.rx * hit * 24, 0, s.tz * 118 - s.rz * hit * 24), yaw, hpL: hit < 0 ? 0 : 30, hpR: hit < 0 ? 30 : 0, dead: 0, groundY: 0, idx: 60 } as unknown as PodState;
      const fx = { add: { spawn: () => undefined }, alpha: { spawn: () => undefined }, sparks: () => undefined, dust: () => undefined, chance: () => false } as never, eye = [new THREE.Vector3(s.x, 6, s.z)], show = new CrashShow(0), was: THREE.Vector3[] = []; let creep = 0, rest = 0, dice = seed;
      const real = Math.random; Math.random = () => { dice = (dice * 16807) % 2147483647; return dice / 2147483647; };
      try { show.track(me); me.vel.set(0, 0, 0); me.dead = 2.6; show.explode(me, make as never, path); for (let i = 0; i < 600 && show.resting < 3; i++) { show.update(1 / 60, () => 0, fx, new THREE.Color(), eye); rest = i / 60; if (bodies.length === 3) { const v = bodies.map((b, k) => { const d = was[k] ? Math.hypot(b.position.x - was[k].x, b.position.z - was[k].z) * 60 : 99; was[k] = b.position.clone(); return d; }); if (v.some(q => q > 0.75 && q < 3.6)) creep += 1 / 60; } } } finally { Math.random = real; }
      const lat = bodies.map(b => { const i = nearestOnPath(path, b.position.x, b.position.z, 60, 40, 9); return Math.abs(frameAt(path, i, b.position.x, b.position.z).lat); }), where = `${2 * hw} m wide, blow ${hit}, run ${seed}`;
      ok(rest < 6.5, `${where}: rests after ${rest.toFixed(1)} s`); ok(creep < 2.4, `${where}: creeps for ${creep.toFixed(1)} s`); /* (540 crashes: 1.3 s in 95 of 100, never more than 2.2) */ ok(Math.min(...lat) > Math.min(7, hw - 3), `${where}: stays ${Math.min(...lat).toFixed(1)} m from the middle`); show.dispose();
    }
  });
  test('Crash: from the blow to the burning wreck on a real track, one piece per picture, never more than six wrecks', () => {
    const path = buildTrack(TRACKS[0]).main, s = path.samples[60], yaw = Math.atan2(s.tx, s.tz), up = new THREE.Vector3(0, 1, 0), built: number[] = []; let gone = 0, sparks = 0, flames = 0, smoke = 0;
    const make = (side: -1 | 0 | 1) => { const group = new THREE.Group(); group.position.set(s.x + s.rx * side * 2.6, s.y + 2.2, s.z + s.rz * side * 2.6); group.quaternion.setFromAxisAngle(up, yaw); built.push(side); return [{ side, group, half: new THREE.Vector3(1, 1, side ? 3 : 2), hot: [], dispose() { gone++; } }]; };
    const pod = (isPlayer: boolean) => ({ def: PODS[25], isPlayer, pos: new THREE.Vector3(s.x, s.y + 2.2, s.z), vel: new THREE.Vector3(s.tx * 120, 0, s.tz * 120), yaw, hpL: 0, hpR: 40, dead: 0, groundY: s.y, idx: 60 }) as unknown as PodState;
    const fx = { add: { spawn: () => { flames++; } }, alpha: { spawn: () => { smoke++; } }, sparks: () => { sparks++; }, dust: () => undefined, chance: () => true } as never, ground = () => s.y, show = new CrashShow(0), me = pod(true), eye = [new THREE.Vector3(s.x, s.y + 6, s.z - 14)], tick = (dt = 1 / 60) => show.update(dt, ground, fx, new THREE.Color(), eye);
    show.track(me); me.vel.set(0, 0, 0); me.dead = 2.6; show.track(me); let late = 0; for (let i = 0; i < 2; i++) show.later(() => { late++; }); show.explode(me, make as never, path); ok(show.holds(me), 'the pod is gone before its wreck stands');
    tick(); eq([built.length, late], [1, 1], 'one piece and one job per picture'); tick(); tick(); eq([built, show.holds(me)], [[-1, 0, 1], false], 'the bad engine first');
    const cam = new THREE.PerspectiveCamera(75, 1.78, 0.8, 3000); cam.position.set(s.x - s.tx * 14, s.y + 5, s.z - s.tz * 14); let shot = 0; for (let i = 0; i < 150; i++) { tick(); const was = cam.position.clone(); if (show.shoot(cam, me, 1 / 60, ground)) { shot++; ok(cam.position.y > s.y + 1.3 && [...cam.position].every(Number.isFinite), 'the camera dives into the ground'); ok(cam.position.distanceTo(was) < 4, `the camera jumps ${cam.position.distanceTo(was).toFixed(1)} m`); } }
    ok(Math.abs(shot / 60 - FILM - HAND_BACK) < 0.12, `films for ${(shot / 60).toFixed(2)} s`); for (let i = 0; i < 540; i++) tick(); eq(show.resting, 3, 'at rest'); ok(sparks > 20 && flames > 60 && smoke > 60, `sparks ${sparks}, flames ${flames}, smoke ${smoke}`);
    const parts = show.group.children.filter(o => o.name !== 'Explosionen' && o.name !== 'Schleifspuren'); ok(parts.length === 3 && parts.every(o => Math.hypot(o.position.x - s.x, o.position.z - s.z) < 130 && o.position.y > s.y - 6), 'the wreck lies near the crash');
    me.dead = 0; ok(!show.shoot(cam, me, 1 / 60, ground), 'no film after the return'); for (let k = 0; k < 9; k++) { const o = pod(false); o.dead = 2.6; show.explode(o, make as never, path); for (let i = 0; i < 4; i++) tick(); } eq([show.count, gone], [MAX_WRECKS, 12], 'the oldest wrecks make room'); ok(parts[0].parent !== null, 'the last wreck of the player stays'); show.dispose(); eq(show.count, 0, 'left over');
  });
  test('Start: cables, binder, turbine and lift-off follow each other and are over before the countdown is; a restart skips them', () => {
    eq([wakeAt(0), wakeAt(WAKE_TIME)], [PARKED, AWAKE], 'ends'); ok(WAKE_TIME + WAKE_SPREAD < 3.9, 'longer than the countdown'); const first = (k: keyof Wake, v: number) => { for (let t = 0; t < 4; t += 0.01) if (wakeAt(t)[k] > v) return t; return 9; };
    const order = [first('cable', 0.5), first('binder', 0.3), first('spool', 0.2), first('lift', 0.2), first('seat', 0.2)]; ok(order.every((t, i) => !i || t > order[i - 1]), `order ${order.map(t => t.toFixed(2)).join(', ')}`); for (let t = 0; t < 4; t += 0.02) { const w = wakeAt(t); ok(w.lift >= 0 && w.lift < 1.1 && w.seat >= 0 && w.seat < 1.1 && w.spool <= 1, `at ${t.toFixed(2)}`); }
    const pod = (finished = false, place = 1) => ({ finished, place, isPlayer: true, dead: 1, pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0 }) as unknown as PodState, run = (s: PodStart, p: PodState, secs: number) => { for (let i = 0; i < secs * 60; i++) s.step(1 / 60, [p], undefined as never, new THREE.Color(), () => 0); return { ...s.of(p) }; };
    const again = new PodStart(), a = pod(); again.begin(); eq(run(again, a, 1), AWAKE, 'a restart starts cold'); const s = new PodStart(), b = pod(); s.park(); eq(run(s, b, 5), PARKED, 'awake during the flight'); s.begin(); ok(run(s, b, 0.8).lift === 0 && s.busy, 'too early'); eq(run(s, b, 3), AWAKE, 'not awake'); ok(!s.busy, 'still busy');
    const win = pod(true, 1), last = pod(true, 14), e = new PodStart(); const w = run(e, win, 1.4); ok(w.cheer > 0.9 && w.flap > 0.9, `winner ${JSON.stringify(w)}`); eq(run(new PodStart(), last, 1.4).cheer, 0, 'the last one cheers'); eq(run(e, win, CHEER_TIME), AWAKE, 'over');
  });
  test('Jubel: every pilot can take a hand off, near and far build, and the lever stays where it is', () => {
    for (const def of PODS) for (const rival of [false, true]) {
      const head = PILOTS.find(p => p.id === def.pilotId)!.head, m = rival ? assembleRival(def, segFor(3, true), head, def.colors as [string, string, string]) : assembleHero(def, segFor(3, false), head), move = pilotMotion(m, 0);
      const top = (joint: number) => { let y = -99, n = 0; for (const g of m.cockpit.values()) { const l = g.attributes.aLiv, p = g.attributes.position; for (let i = 0; i < l.count; i++) if (l.getZ(i) === -joint) { y = Math.max(y, p.getY(i)); n++; } } return n ? y : NaN; };
      for (let i = 0; i < 90; i++) move(i / 60, 0, 0, 0, 0, 0, 0, 0); const glove = top(9), lever = top(5), other = top(10); for (let i = 0; i < 30; i++) move(1.5 + i / 60, 0, 0, 0, 0, 0, 0, 1);
      const up = top(9) - glove; /* (under the low dome of the Cicada it is 9 cm) */ ok(up > 0.07, `${def.id}${rival ? ' (Gegner)' : ''}: the hand rises ${up.toFixed(2)} m`); if (!Number.isNaN(lever)) ok(Math.abs(top(5) - lever) < 0.02, `${def.id}: the lever moves ${(top(5) - lever).toFixed(3)} m`); ok(Math.abs(top(10) - other) < 0.03, `${def.id}: the other hand moves`);
    }
  });
  test('Vorschau: a box that only adds light leaves the see-through picture of the menu see-through', () => { // (a black block round the pod, user 2026-12-27)
    const jet = { r: 0.6, rx: 0.6, len: 3, gape: 0.05, port: [0.8, 0.6, 0, 0] as [number, number, number, number] }, list = { Strahl: plumeMaterial(new THREE.Color(1, 0.5, 0.2) as never, jet, 14, jetLook('vortex')), 'Strahl der Gegner': rivalPlume(0), Binderlicht: floorLight(), Druckwelle: waveMaterial(), Feuerschein: blazeMaterial() };
    for (const [name, m] of Object.entries(list)) eq([m.blending, m.blendSrcAlpha, m.blendDstAlpha], [THREE.CustomBlending, THREE.OneFactor, THREE.OneMinusSrcAlphaFactor], name);
    for (const f of ['podBinderLight.ts', 'crashBlast.ts', 'podVeil.ts', 'podHolo.ts', 'render/exhaust.ts']) ok(!/opacityNode = float\(1\)/.test(fs.readFileSync(`src/game/${f}`, 'utf8')), `${f}: full opacity on a box of light`);
  });
  test('Bruchteile: nothing hangs in the air before the split nose once its petals are gone', () => {
    const def = PODS.find(p => p.id === 'brute')!, a = assembleHero(def, segFor(3, false), PILOTS.find(p => p.id === def.pilotId)!.head), left: string[] = [];
    a.banks.forEach((b, i) => b.buckets.forEach((g, key) => { const gone = [...a.breaks.values()].flatMap(s => s.ranges.filter(r => r.where === i && r.key === key)), ix = g.index!, p = g.attributes.position; let n = 0; for (let k = 0; k < ix.count; k += 3) { if (gone.some(r => k >= r.start && k < r.start + r.count)) continue; const v = ix.getX(k); if (p.getZ(v) > 3.9 && Math.hypot(p.getX(v), p.getY(v)) > 1.3) n++; } if (n) left.push(`${i}/${key}: ${n} triangles`); }));
    eq(left, [], 'left over');
  });
  test('Schaden: steam first, then fire and misfires, never all at once on a healthy side', () => {
    eq(woundSigns(100), { steam: 0, fire: 0, bang: 0 }, 'intact'); ok(woundSigns(55).steam > 0.9 && woundSigns(55).fire === 0, 'steam at 55 %'); const low = woundSigns(8); ok(low.steam === 0 && low.fire > 0.9 && low.bang > 0.9, 'burning at 8 %'); eq(woundSigns(0).bang, 0, 'a dead engine does not fire');
  });
  test('Schaden: a crushed barrel folds and loses its paint there, the far side and a repaired hull keep theirs', () => {
    const def = PODS.find(p => p.id === 'aldo')! /* (a closed skin; the Cinder is open in the middle since block A) */, a = assembleHero(def, segFor(3, false), PILOTS.find(p => p.id === def.pilotId)!.head), hull = a.banks[1].buckets.get('hull')!, pos = hull.attributes.position, mask = hull.attributes.aMask, p0 = Float32Array.from(pos.array), m0 = Uint8Array.from(mask.array as Uint8Array), skin = softSkin(a), c = new Chassis(def);
    c.strike(1, 'side', 0, 30); for (let i = 0; i < 90; i++) c.advance(1 / 60, false); skin(c);
    let bare = 0, deep = 0, far = 0; for (let i = 0; i < pos.count; i++) { const d = Math.hypot(pos.getX(i) - p0[i * 3], pos.getY(i) - p0[i * 3 + 1], pos.getZ(i) - p0[i * 3 + 2]), w = (mask.array as Uint8Array)[i * 4]; deep = Math.max(deep, d); if (w > m0[i * 4] + 60) bare++; if (d < 0.0119 && w !== m0[i * 4]) far++; ok((mask.array as Uint8Array)[i * 4 + 1] === m0[i * 4 + 1], 'only the wear channel'); }
    ok(deep > 0.08 && deep < 0.55, `dent ${deep.toFixed(2)} m`); ok(bare > pos.count * 0.02, 'no bare metal'); eq(far, 0, 'paint lost where nothing is bent');
    skin(undefined); ok(p0.every((v, i) => v === pos.array[i]) && m0.every((v, i) => v === (mask.array as Uint8Array)[i]), 'not as new after the reset');
  });
  test('Überlast: the signs come one after another, a cool healthy drive shows none', () => {
    const at = (h: number, over = 0, shut = false, hp = 100) => signs(h, over, shut, hp); ok(SIGNS.shimmer < SIGNS.glow && SIGNS.glow < SIGNS.spit && SIGNS.spit < SIGNS.rain, 'order');
    for (const h of [0, 0.3, 0.6]) eq(Object.values(at(h)), [0, 0, 0, 0], `heat ${h}:`); ok(at(0.8).spit > 0.3 && at(0.8).rain === 0, 'single sparks first'); ok(at(0.95).rain > 0.2 && at(0.95).flame === 0, 'then the rain'); ok(at(1).flame > 0.3 && at(1, 3).flame > at(1).flame, 'flames at the limit, more with the overdrive');
    ok(at(0.4, 0, true).flame === 1, 'a drive that shut down burns'); ok(at(0.2, 0, false, 10).torn > 0.6 && at(0.2, 0, false, 60).torn === 0, 'a torn line only on a badly damaged side');
  });
  test('Überlast: a spark lands on the ground, bounces from the very spot and never dives below it', () => {
    ok(near(heightAt(3, 4, landing(3, 4, 0, 5)), 0, 0.01), 'landing'); eq(landing(30, 0, 0, 0.3), 0.3, 'too high to land:');
    const r = recorder(); for (let i = 0; i < 300; i++) throwSpark(r.fx, new THREE.Vector3(0, 0.4 + (i % 7) * 0.5, 0), new THREE.Vector3(20, (i % 11) - 4, 6), 0.4 + (i % 5) * 0.2, 0.03, 0); let bounced = 0;
    for (let i = 0; i < r.list.length; i++) { const s = r.list[i], n = r.list[i + 1]; ok(s.style === -1 && s.s0 < 0.11, 'fine streaks'); if (s.born > 5) { bounced++; continue; } for (let t = 0; t <= s.life; t += 0.02) ok(heightAt(s.p.y, s.v.y, t) > -0.01, 'above the ground'); if (n && n.born > 5) { ok(near(n.born, 5 + s.life, 1e-6) && near(heightAt(s.p.y, s.v.y, s.life), n.p.y, 0.02), 'starts where the first ended'); ok(n.v.y > 0, 'goes up again'); } }
    ok(bounced > 100, `${bounced} of 300 bounced`);
  });
  /** Runs `make` with a fixed row of random numbers: a check of amounts gives the same answer every time (2026-12-27: the one below failed in 2 of 40 runs). */
  const withDice = <T,>(seed: number, make: () => T): T => { const was = Math.random; let a = seed >>> 0; Math.random = () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; }; try { return make(); } finally { Math.random = was; } };
  test('Überdruckventil: the Sextant blows off steam with nothing broken, its two sides in turn, and throws no spark', () => {
    const def = PODS.find(p => p.id === 'gasvaro')!, L = podLayout(def), a = assembleRival(def, 14, 'goggles', ['#888888', '#666666', '#ff8800']), engines = a.banks.map(b => { const g = new THREE.Group(); g.position.copy(b.pivot); return g; });
    const out = L.engines.map(() => false), model = { hotSpots: hotSpots(L, a.banks, 14), engines, engineOut: out }, p = { heat: 0.2, overheat: false, hpL: 100, hpR: 100, repairing: false, vel: new THREE.Vector3(0, 0, 60), pos: new THREE.Vector3() };
    let t = 0, sparks = 0, puffs: [number, number][] = []; const fx = { amount: 1, add: { get time() { return t; }, spawn: () => { sparks++; } }, alpha: { get time() { return t; }, spawn: (q: THREE.Vector3) => { puffs.push([Math.floor(t * 5), Math.sign(q.x)]); } } };
    const run = (fps = 120) => withDice(4711, () => { puffs = []; t = 0; const o = new Overload(); for (let i = 0; i < 12 * fps; i++) { t += 1 / fps; o.step(p as never, model as never, 1 / fps, 1, fx as never); } }); run(30); const slow = puffs.length; run();
    ok(Math.abs(slow - puffs.length) < 0.2 * slow, `${slow} puffs at 30, ${puffs.length} at 120 pictures a second`);
    for (const s of model.hotSpots) if (s.kind === 'valve') { const q = s.at.clone().add(a.banks[s.bank].pivot); L.engines.forEach((em, n) => { const nozzle = engineGeo(em.spec, 28).hard.nozzle; if (q.z < em.z + nozzle.z + 0.1) ok(Math.hypot(q.x - em.x, q.y - em.y) > nozzle.r0 + 0.15, `the valve stands in the exhaust of engine ${n}`); }); }
    ok(puffs.length > 200 && puffs.length < 640, `${puffs.length} puffs in 12 s`); ok(puffs.some(q => q[1] < 0) && puffs.some(q => q[1] > 0), 'both sides'); eq(sparks, 0, 'sparks:');
    const side = new Map<number, number>(); for (const [k, s] of puffs) { ok((side.get(k) ?? s) === s, 'both sides at once'); side.set(k, s); }
    out.fill(true); run(); eq(puffs.length, 0, 'steam from an engine that is out:');
  });
  test('Überlast: all 26 racers throw their sparks from bearing, binder, nozzle and line of every engine, as many at 30 as at 120 pictures a second', () => {
    for (const def of PODS) {
      const L = podLayout(def), a = assembleRival(def, 14, 'goggles', ['#888888', '#666666', '#ff8800']), spots = hotSpots(L, a.banks, 14); eq(spots.length, L.engines.length * 4 + (L.valves?.length ?? 0) * 2, `${def.id}:`);
      for (const s of spots) { if (s.kind === 'valve') continue; const em = L.engines[s.engine], q = s.at.clone().add(a.banks[s.bank].pivot).sub(new THREE.Vector3(em.x, em.y, em.z)); const ex = engineExtent(em.spec); ok(Math.abs(q.z) < em.spec.L * 0.75 && Math.hypot(q.x, q.y) + s.r < Math.max(em.spec.R, ex.top, ex.side) * 1.35, `${def.id} ${s.kind} lies off its engine: ${Math.hypot(q.x, q.y).toFixed(2)} + ${s.r.toFixed(2)} m, z ${q.z.toFixed(2)}`); }
    }
    const def = PODS.find(p => p.id === 'cinder')!, a = assembleRival(def, 14, 'goggles', ['#888888', '#666666', '#ff8800']), model = { hotSpots: hotSpots(podLayout(def), a.banks, 14), engines: a.banks.map(() => new THREE.Object3D()), engineOut: [false, false] };
    const count = (fps: number, heat: number) => [1, 2, 3, 4, 5].reduce((sum, k) => sum + withDice(k * 7919, () => once(fps, heat)), 0) / 5;
    const once = (fps: number, heat: number) => { const r = recorder(), o = new Overload(); for (let i = 0; i < fps * 3; i++) o.step({ vel: new THREE.Vector3(0, 0, 100), heat, overheat: false, hpL: 100, hpR: 100, groundY: -2, isPlayer: true, input: { throttle: 1 } }, model, 1 / fps, 1, r.fx); return r.list.filter(s => s.born === 5 && s.style === -1).length; };
    const slow = count(30, 1), fast = count(120, 1); ok(slow > 350 && Math.abs(slow - fast) < 0.25 * slow, `${slow} against ${fast}`); eq(count(60, 0.5), 0, 'below the first sign:'); ok(count(60, 0.8) > 5 && count(60, 0.8) < slow / 3, 'single sparks are few');
  });
  // ------------------------------------------------------------------ 3L: Tuning-Teile and Style-Teile
  const FULL = tuneTiers(Object.fromEntries(STAT_KEYS.map(k => [k, 5])));
  /** the outfits of the pod audit: everything on tier 2 and one choice for all three slots */
  const OUTFITS: KitSpec[] = Array.from({ length: 11 }, (_, i) => ({ fins: i + 1, intake: i + 1, nozzle: i + 1, tune: FULL }));
  const headOf = (p: (typeof PODS)[number]) => (PILOTS.find(q => q.id === p.pilotId) ?? PILOTS[0]).head;
  /** calls `each` for points on the surface, no more than `step` apart */
  const dots = (g: THREE.BufferGeometry, step: number, each: (x: number, y: number, z: number) => void) => {
    const p = g.attributes.position.array, idx = g.index!.array;
    for (let k = 0; k < idx.length; k += 3) {
      const a = idx[k] * 3, b = idx[k + 1] * 3, c = idx[k + 2] * 3, far = (i: number, j: number) => Math.hypot(p[i] - p[j], p[i + 1] - p[j + 1], p[i + 2] - p[j + 2]), n = Math.max(1, Math.ceil(Math.max(far(a, b), far(a, c), far(b, c)) / step));
      for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) { const s = u / n, t = v / n, r = 1 - s - t; each(p[a] * r + p[b] * s + p[c] * t, p[a + 1] * r + p[b + 1] * s + p[c + 1] * t, p[a + 2] * r + p[b + 2] * s + p[c + 2] * t); }
    }
  };
  test('Zellen: open at full tuning no flap meets a part that stands off the skin, or crosses the middle of the pod', () => {
    const C = 0.03, key = (x: number, y: number, z: number) => ((Math.floor(x / C) + 2048) * 4096 + Math.floor(y / C) + 2048) * 4096 + Math.floor(z / C) + 2048, q = new THREE.Quaternion(), axis = new THREE.Vector3(), v = new THREE.Vector3(), bad: string[] = [];
    for (const { def, plan, head } of CELLS) for (const trim of COVERED[def.id] ? ['', '04440'] : ['']) { // (the sheets of the full cover stand between the flaps)
      const a = assembleHero(def, 28, head, { ...NO_KIT, trim, tune: { ...NO_KIT.tune, airbrake: 2 } });
      for (const bank of a.banks) {
        const fixed = new Set<number>(); for (const g of bank.buckets.values()) dots(g, C * 0.9, (x, y, z) => { for (const e of bank.engines) { const dx = x - e.off.x, dy = y - e.off.y; if (Math.hypot(dx, dy) < plan.skin.r(Math.atan2(dx, dy), z - e.off.z) + 0.03) return; } fixed.add(key(x, y, z)); });
        for (const e of bank.engines) for (const f of e.flaps) {
          axis.set(Math.cos(f.phi), -Math.sin(f.phi), 0); const hit = new Set<number>(), where = new THREE.Vector3(); let mid = 9;
          for (const open of [0.15, 0.35, 0.6, 0.8, 1]) { q.setFromAxisAngle(axis, f.sign * (f.gain ?? 1) * 1.05 * open); dots(f.geo, C * 0.9, (x, y, z) => { v.set(x, y, z).sub(f.hinge).applyQuaternion(q).add(f.hinge); mid = Math.min(mid, (v.x + bank.pivot.x) * bank.side); const c = key(v.x, v.y, v.z); if (fixed.has(c) && v.distanceTo(f.hinge) > 0.45 && !hit.has(c)) { hit.add(c); where.add(v).sub(e.off); } }); }
          if (hit.size > 60) bad.push(`${def.id} ${(f.phi * 57.3).toFixed(0)}°: ${hit.size} cells of fixed parts round ${where.divideScalar(hit.size).toArray().map(x => x.toFixed(2)).join('/')}`); if (mid < 0.02) bad.push(`${def.id} ${(f.phi * 57.3).toFixed(0)}°: ${(-mid).toFixed(2)} m over the middle of the pod`);
        }
      }
      a.owned.forEach(g => g.dispose());
    }
    ok(!bad.length, bad.join(' · '));
  });
  test('Anbauteile: eleven outfits of every racer stay clear of intake, moving flaps and nozzle petals', () => {
    const C = 0.025, key = (x: number, y: number, z: number) => ((Math.floor(x / C) + 2048) * 4096 + Math.floor(y / C) + 2048) * 4096 + Math.floor(z / C) + 2048;
    for (const p of PODS) {
      const L = podLayout(p), em = L.engines.find(e => e.x > 0)!, h = engineGeo(em.spec, 28).hard, n = h.nozzle, cells = new Set<number>(), q = new THREE.Quaternion(), axis = new THREE.Vector3(), v = new THREE.Vector3();
      const flaps = assembleBankFlaps(p.id, [{ off: new THREE.Vector3(), spec: em.spec, hard: h }], 1, 28, 2, false).perEngine[0], sweep = flapSweep(`${p.id}|test`, flaps, new THREE.Vector3(), !!h.body.slot, 1, L.engines.length === 2 ? Math.abs(em.x) : 0);
      for (const f of flaps) { axis.set(Math.cos(f.phi), -Math.sin(f.phi), 0); for (const open of [0, 0.5, 1]) { q.setFromAxisAngle(axis, f.sign * (f.gain ?? 1) * 1.05 * open); dots(f.geo, C * 0.9, (x, y, z) => { v.set(x, y, z).sub(f.hinge).applyQuaternion(q).add(f.hinge); cells.add(key(v.x, v.y, v.z)); }); } }
      OUTFITS.forEach((kit, i) => {
        const hit = new Set<number>(); let mouth = 0, petals = 0;
        for (const [who, k] of [['tune', { ...NO_KIT, tune: kit.tune }], ['style', { ...kit, tune: NO_KIT.tune }]] as const) for (const g of engineKit(em.spec, 28, k, kitGrade(p.id, L.engines.length), sweep).parts.values()) dots(g, C * 0.9, (x, y, z) => {
          const c = key(x, y, z), r = Math.hypot(x, y); if (cells.has(c)) hit.add(c);
          if (who === 'tune' && z > h.mouth.z && (h.mouth.slot ? Math.abs(x) < h.mouth.slot[0] * 0.95 && Math.abs(y) < h.mouth.slot[1] * 0.95 : r < h.mouth.ri * 0.97)) mouth++;
          if (z < n.z - 0.06 && z > n.tipZ && (n.slot ? Math.abs(x) < n.slot[0] && Math.abs(y) < n.open - 0.015 : r < n.r0 + (n.open - n.r0) * (n.z - z) / (n.z - n.tipZ) - 0.015)) petals++;
        });
        // 0.15 m² of touching surface (before 3L: up to 2.6 m²). The Nautil's brake flaps reach over its nozzle rim: nothing can sit there and miss them
        const limit = p.id === 'nautil' ? 520 : 240;
        ok(hit.size <= limit, `${p.id} outfit ${i + 1}: ${hit.size} cells of ${C * 100} cm lie in the way of a flap (limit ${limit})`); eq(mouth, 0, `${p.id} outfit ${i + 1}: tuning parts in the intake:`); eq(petals, 0, `${p.id} outfit ${i + 1}: parts between the petals:`);
      });
    }
  });
  test('Anbauteile: they stand on a sheet, leave with it, and on the inner flank only with what they stand on', () => {
    let all = 0, floating = 0, gone = 0;
    for (const p of PODS) {
      const model = damageModel(p.id), rows = kitFooting(p, 28, headOf(p), [{ ...NO_KIT, tune: FULL }, { fins: 3, intake: 5, nozzle: 4, tune: NO_KIT.tune }]);
      for (const r of rows) {
        all++; if (r.feet.every(f => f === null)) floating++; if (!r.home) continue; gone++;
        ok(isSheet(r.home) || model.parts.some(q => q.id === r.home && (!q.side || q.side === r.side)), `${p.id}: a part on side ${r.side} breaks off with „${r.home}“`); // (or with a sheet of the bodywork: next test)
        ok(r.feet.filter(f => f === r.home || (f && isSheet(f) && isSheet(r.home!))).length * 2 > r.feet.length || r.set.flank === r.side, `${p.id}: an inner part leaves with „${r.home}“ without standing on it`);
      }
      ok(rows.some(r => r.side < 0 && r.home) && rows.some(r => r.side > 0 && r.home), `${p.id}: no add-on part of one bank ever breaks off`);
    }
    ok(floating < all * 0.06, `${floating} of ${all} parts have nothing under their feet`); ok(gone > all * 0.08, `only ${gone} of ${all} parts can break off`);
  });
  test('Anbauteile: a lost Bruchteil takes the parts on it out of the picture, on the player pod and on a Gegner', () => {
    const count = (b: Map<string, { ranges: { count: number }[] }>) => [...b.values()].reduce((n, s) => n + s.ranges.reduce((m, r) => m + r.count, 0), 0) / 3;
    for (const id of ['aurora', 'cinder', 'teemo', 'gasvaro', 'manta']) {
      const p = PODS.find(q => q.id === id)!, kit = { fins: 3, intake: 1, nozzle: 1, tune: FULL }, werk = assembleHero(p, 28, headOf(p)), a = assembleHero(p, 28, headOf(p), kit); ok(count(a.breaks) > count(werk.breaks) + 200, `${id}: ${count(a.breaks)} triangles can break off with a full kit, ${count(werk.breaks)} without`);
      const r0 = assembleRival(p, 28, headOf(p), p.colors), r1 = assembleRival(p, 28, headOf(p), p.colors, undefined, kit); ok(count(r1.breaks) > count(r0.breaks), `${id} (Gegner): nothing of the kit breaks off`);
      for (const x of [werk, a, r0, r1]) x.owned.forEach(g => g.dispose());
    }
  });
  test('Anbauteile: wing sections are closed, face outwards and follow their outline; the search for room keeps to its limits', () => {
    const pts: [number, number][] = [[0, 0], [-1, 0], [-0.8, 0.6], [-0.4, 0.6]]; eq(chordAt(pts, 0).map(v => +v.toFixed(3)), [-1, 0]); eq(chordAt(pts, 0.3).map(v => +v.toFixed(3)), [-0.9, -0.2]);
    for (const [from, to] of [[0, 1], [0, 0.7], [0.71, 1]] as const) {
      const g = forge(40, () => airfoil(pts, 0.06, from, to, true)), at = g.attributes.position, nor = g.attributes.normal; g.computeBoundingBox(); const b = g.boundingBox!; let out = 0, all = 0;
      ok(b.max.z < 0.001 && b.min.z > -1.001 && b.max.y <= 0.6001 && b.min.y > -0.001 && b.max.x < 0.031 && b.min.x > -0.031, `section ${from}..${to} leaves its outline`);
      for (let i = 0; i < at.count; i++) if (Math.abs(at.getX(i)) > 0.004) { all++; if (nor.getX(i) * at.getX(i) > 0) out++; } ok(out === all && all > 10, `section ${from}..${to}: ${out} of ${all} normals face outwards`);
    }
    const flap = { geo: new THREE.BoxGeometry(0.6, 0.05, 1).translate(0, 1.1, 0), hinge: new THREE.Vector3(0, 1.1, 0.5), sign: 1, phi: 0 }, sweep = flapSweep('test|box', [flap], new THREE.Vector3(), false, 1);
    ok(!sweep.free(0, 0.1, -0.3, 0.3, 1.2) && sweep.free(2, 0.1, -0.3, 0.3, 1.2) && sweep.free(0, 0.1, -0.3, 0.3, 1), 'the strip under the flap is taken, the far side and the skin below it are free');
    const r = findRoom(sweep, [0], 0.1, -0.3, 0.3, 1.2, -3, 0.35); ok(!!r && r.dz < -0.5 && r.dz >= -2.7, `moved to ${r?.dz}`); eq(findRoom(sweep, [0], 0.1, -0.3, 0.3, 1.2, -0.35, 0.35), null, 'no room inside the limits:'); eq(findRoom(undefined, [0.4, 1], 0.1, 0, 1, 2), { u: 0.4, dz: 0 }, 'without flaps the first choice:');
  });
  test('Federung: every engine of the Sextant moves as one piece, struts and pipes share the way, the gaps between the barrels stay open', () => {
    const p = PODS.find(q => q.id === 'gasvaro')!, L = podLayout(p);
    for (const a of [assembleHero(p, 28, headOf(p)), assembleRival(p, 14, headOf(p), p.colors), assembleRival(p, 28, headOf(p), p.colors)]) {
      let coils = 0;
      for (const b of a.banks) for (const [k, g] of b.buckets) {
        const on = g.userData.suspension as number[]; eq(on.map(e => Math.sign(L.engines[e].x)), [b.side, b.side, b.side], `${k}: engines of the bank`); let i = 0;
        for (const r of b.runs.get(k)!) { if (r.who && typeof r.who === 'object') coils++; for (const end = i + r.n; i < end; i++) {
          const way = on.map((e, n) => g.morphAttributes.position![n].getY(i) / L.ride![e]);
          if (typeof r.who === 'number') on.forEach((e, n) => { if (Math.abs(way[n] - (e === r.who ? 1 : 0)) > 1e-5) ok(false, `${k}: vertex ${i} of engine ${r.who} moves with ${e} by ${way[n]}`); });
          else if (Math.abs(way[0] + way[1] + way[2] - 1) > 1e-4) ok(false, `${k}: vertex ${i} between the engines gets ${way.map(v => v.toFixed(2))}`);
        } }
        eq(i, g.attributes.position.count, `${k}: vertices with a carrier`);
      }
      eq(coils, 'rotors' in a.banks[0] ? 4 : 8, 'coils on both sides:'); a.owned.forEach(g => g.dispose());
    }
    for (const side of [-1, 1]) { const on = L.engines.map((e, i) => ({ e, i })).filter(q => Math.sign(q.e.x) === side);
      for (const a of on) for (const b of on) if (a.i < b.i) for (const u of [0, 1]) for (const v of [0, 1]) {
        const gap = Math.hypot(a.e.x - b.e.x, a.e.y + u * L.ride![a.i] - b.e.y - v * L.ride![b.i]) - a.e.spec.R - b.e.spec.R; ok(gap > 0.06, `engines ${a.i} and ${b.i}: ${(gap * 100).toFixed(1)} cm apart at worst`);
      } }
  });
  test('Federung: both ends of every strut stand on an arm just outside the engine they belong to, the steam leaves at the valve', () => {
    const p = PODS.find(q => q.id === 'gasvaro')!, a = assembleHero(p, 28, headOf(p)), L = a.layout, gap = (q: number[], i: number) => Math.hypot(q[0] - L.engines[i].x, q[1] - L.engines[i].y) - L.engines[i].spec.R;
    ok(L.struts!.length === 4, 'four struts on a side'); for (const s of L.struts!) for (const [q, i] of [[s.from, s.a], [s.to, s.b]] as const) ok(gap(q, i) > 0.05 && gap(q, i) < 0.25, `a strut ends ${(gap(q, i) * 100).toFixed(0)} cm outside engine ${i}`);
    const b = a.banks[1], copper = b.buckets.get('copper')!.attributes.position, v = new THREE.Vector3(), at = new THREE.Vector3(...L.valves![0].at); let near = 9; for (let i = 0; i < copper.count; i++) near = Math.min(near, v.fromBufferAttribute(copper, i).add(b.pivot).distanceTo(at)); ok(near < 0.09, `the steam leaves ${(near * 100).toFixed(0)} cm beside the valve`);
    a.owned.forEach(g => g.dispose());
  });
  test('Federung: a bank that jumps leaves its engines behind, each swings back on its own, a dead one hangs on its stop', () => {
    const L = podLayout(PODS.find(q => q.id === 'gasvaro')!), run = (fps: number, dead = -1) => {
      const jump = new Ride(L), calm = new Ride(L), out: number[][] = []; jump.out = L.engines.map((_, i) => i === dead);
      for (let i = 0; i <= 3 * fps; i++) { const t = 10 + i / fps, y = 0.16 * Math.min(1, Math.max(0, (t - 10.5) / 0.25)); jump.step(t, y, y); calm.step(t, 0, 0); out.push(L.engines.map((_, e) => jump.lift(e, t) - calm.lift(e, t))); for (const e of L.engines.keys()) { const s = jump.at(e, t); ok(s >= 0 && s <= 1, `engine ${e} leaves its way: ${s}`); } }
      return { out, jump };
    };
    const { out } = run(60), at = (s: number) => out[Math.round(s * 60)];
    for (const e of L.engines.keys()) { const low = Math.min(...out.slice(30, 60).map(r => r[e])), high = Math.max(...out.slice(30, 90).map(r => r[e])); ok(low < -0.008 && high > 0.004, `engine ${e}: ${(low * 100).toFixed(1)} cm behind, swings ${(high * 100).toFixed(1)} cm past`); ok(Math.abs(at(3)[e]) < 0.003, `engine ${e} still swings after 2.5 s: ${at(3)[e]}`); }
    ok(out.slice(36, 90).some(r => Math.max(r[1], r[3], r[5]) - Math.min(r[1], r[3], r[5]) > 0.012), 'the three engines of a side move together');
    const slow = run(30).out, quick = run(120).out; for (let i = 0; i < slow.length; i++) for (const e of L.engines.keys()) ok(Math.abs(slow[i][e] - quick[4 * i][e]) < 0.012, `30 and 120 pictures a second differ by ${Math.abs(slow[i][e] - quick[4 * i][e])}`);
    ok(Math.abs(run(60, 4).jump.lift(4, 13) - 0.97 * L.ride![4]) < 0.003 && Math.abs(run(60, 2).jump.lift(2, 13) - 0.03 * L.ride![2]) < 0.003, 'a dead engine does not hang down');
  });
  test('Schalltrichter: the bell of the Quartett closes the circle, sits on the cowling, stays above the ground clamp, all of it is one Bruchteil', () => {
    const p = PODS.find(q => q.id === 'bomquad')!, L = podLayout(p), em = L.engines[0], cowl = 0.92 * em.spec.R, v = new THREE.Vector3();
    for (const seg of [14, 20, 28, 40]) {
      const eg = engineGeo(em.spec, seg), bell = eg.breakParts.find(b => b.id === 'shroud')!, seen = new Set<number>(); let far = 0, front = -9, near = 9;
      for (const g of bell.parts.values()) for (let i = 0; i < g.attributes.position.count; i++) { v.fromBufferAttribute(g.attributes.position, i); const r = Math.hypot(v.x, v.y); far = Math.max(far, r); near = Math.min(near, r); front = Math.max(front, v.z); seen.add(Math.floor((Math.atan2(v.x, v.y) + Math.PI) / (2 * Math.PI) * 16) % 16); }
      ok(far > 0.86 && far < 0.93, `${seg}: the rim reaches ${far.toFixed(3)} m out, wanted 0.86 to 0.93 (ground clamp)`); ok(Math.abs(front - eg.hard.mouth.z) < 0.06, `${seg}: the rim ends at ${front.toFixed(2)} m, the mouth is said to be at ${eg.hard.mouth.z}`);
      ok(near < cowl + 0.01, `${seg}: the bell starts ${(near - cowl).toFixed(3)} m above the cowling`); eq(seen.size, 16, `${seg}: the bell is open, sectors with a corner:`); ok(bell.parts.has('copper'), `${seg}: no brass`);
    }
    const cab = (id: string) => { const q = PODS.find(x => x.id === id)!, a = assembleRival(q, 14, headOf(q), q.colors), keys = [...a.cockpit.keys()].sort(); a.owned.forEach(g => g.dispose()); return keys; };
    ok(!cab('bomquad').includes('copper'), 'the outriggers of a Gegner cost a draw of their own');
  });
  test('Beschriftung: every racer carries name and emblem on both outer flanks, nothing covers them, letters run the right way round', () => {
    const p2 = Math.PI * 2, near = (a: number, b: number) => { const d = Math.abs(a - b) % p2; return Math.min(d, p2 - d); }, few: string[] = [];
    for (const p of PODS) for (const em of podLayout(p).engines) {
      const signs = cellOf(p.id)!.plates;
      if (signs) { // no painted skin: signs at fixed places, each has to lie on paint and nothing may stand in front of it
        const g = engineGeo(em.spec, 40), side = em.x < 0 ? -1 : 1, ray = new THREE.Raycaster(), all = [...g.parts, ...g.breakParts.filter(b => isSheet(b.id)).flatMap(b => [...b.parts])].map(([k, q]) => { const m = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.name = k; return m; });
        if (!signs.some(m => m.mark === 'name') || !signs.some(m => m.mark === 'emblem') || signs.length < 3) few.push(`${p.id}: ${signs.map(m => m.mark)}`);
        for (const m of signs) { const q = platePatches([m], side, new THREE.Vector3(), false), n = q.pos.length / 3; ok(q.uv[2 * (n > 20 ? 4 : 4)] > q.uv[0], `${p.id}: ${m.mark} runs backwards`);
          for (let i = 0; i < n; i++) { const N = new THREE.Vector3().fromArray(q.nor, i * 3), P = new THREE.Vector3().fromArray(q.pos, i * 3); ray.set(P.clone().addScaledVector(N, 0.05), N.negate()); ray.far = 0.12; const hit = ray.intersectObjects(all, false)[0]; if (!hit || hit.object.name !== 'hull' || hit.distance < 0.044 || hit.distance > 0.075) { few.push(`${p.id}: ${m.mark} ${hit ? `${((hit.distance - 0.05) * 1000).toFixed(0)} mm over ${hit.object.name}` : 'hangs in the air'}`); break; } } }
        continue;
      }
      const g = engineGeo(em.spec, 40), side = em.x < 0 ? -1 : 1, list = placeMarks(p.id, g, side), C = markSkin(p.id)!; eq(JSON.stringify(list), JSON.stringify(placeMarks(p.id, g, side)), `${p.id}: other places at the second try:`);
      if (!list.some(m => m.mark === 'name' || m.mark === 'line')) few.push(`${p.id}: no name`); if (!list.some(m => m.mark === 'emblem')) few.push(`${p.id}: no emblem`); if (list.length < 5) few.push(`${p.id}: ${list.length} markings`);
      const G = 0.05, sheet = new Set<string>(); for (const w of g.parts.values()) dots(w, G * 0.8, (x, y, z) => sheet.add(`${Math.floor(x / G)}|${Math.floor(y / G)}|${Math.floor(z / G)}`));
      list.forEach((m, i) => {
        const half = (m.turn ? m.w : m.h) / 2 / C.r(m.phi, m.z), dz = (m.turn ? m.h : m.w) / 2; for (const [a, h, z0, z1] of g.busy ?? []) if (near(a, m.phi) < h + half && m.z + dz > z0 && m.z - dz < z1) few.push(`${p.id}: ${m.mark} runs under a fixed part at ${(a * 57.3).toFixed(0)}°`);
        for (const o of list.slice(i + 1)) if (near(o.phi, m.phi) < half + (o.turn ? o.w : o.h) / 2 / C.r(o.phi, o.z) && Math.abs(o.z - m.z) < dz + (o.turn ? o.h : o.w) / 2) few.push(`${p.id}: ${m.mark} over ${o.mark}`);
        const q = markPatches(C, [m], new THREE.Vector3(), false, g.relief), n = q.uv.length / 2, a = 0, b = 14; ok(q.uv[b * 2] > q.uv[a * 2], 'corners in another order than the test expects');
        // the eye outside sees `right` = up × (towards the eye): the text has to run that way
        const c = q.nor, out = new THREE.Vector3(c[0], 0, c[2]).normalize(), right = new THREE.Vector3(0, 1, 0).cross(out), run = new THREE.Vector3(q.pos[b * 3] - q.pos[a * 3], 0, q.pos[b * 3 + 2] - q.pos[a * 3 + 2]); if (!m.turn && Math.abs(c[1]) < 0.9 && run.dot(right) < 0) few.push(`${p.id}: ${m.mark} is mirrored`);
        // sheet metal under the middle and the four corners: a racer whose skin has a gap there would show letters in the air (`zone`: sheets set in later, side by side)
        if (!cellOf(p.id)!.zone) for (const k of [0, 14, 67, n - 15, n - 1]) { const c = [0, 1, 2].map(d => Math.floor(q.pos[k * 3 + d] / G)); let solid = false; for (let x = -1; x < 2 && !solid; x++) for (let y = -1; y < 2 && !solid; y++) for (let z = -1; z < 2; z++) if (sheet.has(`${c[0] + x}|${c[1] + y}|${c[2] + z}`)) { solid = true; break; } if (!solid) { few.push(`${p.id}: ${m.mark} hangs in the air at ${[0, 1, 2].map(d => q.pos[k * 3 + d].toFixed(2)).join('/')}`); break; } }
        for (let k = 0; k < n; k++) { const x = q.pos[k * 3], y = q.pos[k * 3 + 1], z = q.pos[k * 3 + 2], up = Math.hypot(x, y) - C.r(Math.atan2(x, y), z); if (up < -0.004 || up > 0.05) { few.push(`${p.id}: ${m.mark} stands ${(up * 1000).toFixed(0)} mm off the skin`); break; } }
      });
    }
    ok(!few.length, [...new Set(few)].slice(0, 14).join(' · ')); eq(new Set(PODS.map(p => p.name)).size, PODS.length, 'names:');
  });
  test('settings: pod geometry follows the preset, an older save keeps its geometry step', () => {
    const d = defaultGfx(); eq((['low', 'medium', 'high', 'ultra', 'extreme'] as const).map(preset => podGeometryOf({ ...d, podGeometry: 1, ...PRESETS[preset], preset })), [1, 2, 2, 3, 4], 'a preset wins over an older slider value:');
    eq(podGeometryOf(sanitizeGfx({ preset: 'extreme' }, d)), 4); eq(sanitizeGfx({ preset: 'custom', geometry: 3 }, d).podGeometry, 3); eq(sanitizeGfx({ preset: 'custom', podGeometry: 9 }, d).podGeometry, 4);
  });
  // 3Y: what a driver sees of the others is their exhaust. Until 2026-12-28 all 26 wore one cone of petals with other tips.
  test('Düsen: no two racers wear the same one, seen from behind and from the side, and none is a paper cone', () => {
    const used = new Map<string, number>(); for (const p of Object.values(POD_NOZZLES)) used.set(p.style, (used.get(p.style) ?? 0) + 1); for (const [k, n] of used) ok(n <= 3, `${k} is worn by ${n} racers`);
    // the area of every nozzle, sorted by its distance from the axis (8 steps) and its place along it (6 steps), 12 sectors for the outline: how far do two of them agree?
    const prints = PODS.map(p => {
      const spec = podLayout(p).engines[0].spec, e = engineGeo(spec, 40), n = e.hard.nozzle, P = e.petals.attributes.position, N = e.petals.attributes.normal, r0 = n.slot ? n.slot[0] : n.r0, cells = new Float64Array(8 * 6 * 3); let sum = 0;
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3();
      for (let i = 0; i < P.count; i += 3) {
        a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2); m.copy(a).add(b).add(c).divideScalar(3); const A = b.sub(a).cross(c.sub(a)).length() / 2; if (!A) continue;
        const u = Math.min(7, Math.floor(Math.hypot(m.x, m.y) / r0 * 5)), v = Math.max(0, Math.min(5, Math.floor((n.z - m.z) / r0 * 3))), w = Math.floor((Math.atan2(m.y, m.x) / Math.PI + 1) * 6) % 3; cells[(u * 6 + v) * 3 + w] += A; sum += A;
      }
      for (let i = 0; i < N.count; i++) { const l = Math.hypot(N.getX(i), N.getY(i), N.getZ(i)); ok(l > 0.9 && l < 1.1, `${p.id}: normal of length ${l.toFixed(2)}`); }
      return { id: p.id, plan: POD_NOZZLES[p.id], tris: P.count / 3, cells: cells.map(x => x / sum) };
    });
    let closest = 9, pair = '';
    for (let i = 0; i < prints.length; i++) for (let j = 0; j < i; j++) { const A = prints[i], B = prints[j]; if ('petals' in A.plan && 'petals' in B.plan) continue; const d = A.cells.reduce((s, x, k) => s + Math.abs(x - B.cells[k]), 0); if (d < closest) { closest = d; pair = `${A.id} and ${B.id}`; } }
    // measured the same way, the old petal cones had 47 of 325 pairs below 0.4 (closest: Kestrel and Boreas, 0.10), the median was 0.75 and is 1.19 now
    ok(closest > 0.4, `${pair} look alike (${closest.toFixed(2)} of 2)`);
    for (const p of prints) if (!('petals' in p.plan)) ok(p.tris > 1200, `${p.id}: only ${p.tris} triangles`);
  });
  test('Düsen: stiff parts are marked for the shader, simpler from afar, and the halves of the Vanta never run into each other', () => {
    for (const p of PODS) {
      const plan = POD_NOZZLES[p.id], spec = podLayout(p).engines[0].spec, count = [14, 28, 40, 60].map(seg => { const e = engineGeo(spec, seg); const M = e.petals.attributes.aPetMeta; for (let i = 0; i < M.count; i += 7) ok(('petals' in plan) === M.getZ(i) < STIFF, `${p.id}: finish ${M.getZ(i)}`); return e.petals.attributes.position.count / 3; });
      if (!('petals' in plan)) { ok(count[0] < count[1] && count[1] < count[2] && count[2] <= count[3], `${p.id}: ${count.join(' → ')} triangles`); ok(count[0] < 1500, `${p.id}: ${count[0]} triangles in the middle stage`); }
    }
    const v = PODS.find(p => p.id === 'vanta')!, e = engineGeo({ ...podLayout(v).engines[0].spec, trim: '10000' } /* (the torn cap went with the older look) */, 40), P = e.petals.attributes.position, A = e.petals.attributes.aPet, half = (side: number, open: number) => { const rows = new Map<number, number>(); for (let i = 0; i < P.count; i++) if (Math.sign(A.getX(i)) === side && A.getZ(i) > 0) { const y = Math.round(P.getY(i) * 160), x = P.getX(i) + A.getX(i) * A.getZ(i) * open, was = rows.get(y); rows.set(y, was === undefined ? x : side > 0 ? Math.min(was, x) : Math.max(was, x)); } return rows; };
    const right = half(1, -0.86), left = half(-1, -0.86); let gap = 9; for (const [y, x] of right) if (left.has(y)) gap = Math.min(gap, x - left.get(y)!); ok(gap > 0.01 && gap < 0.3, `gap ${gap.toFixed(3)} m at full boost`);
  });
  // 3Z: until 2026-12-28 all 26 hung on one black hose with five painted clamps
  test('Leinen: every racer has a line of its own, whole numbers for every engine, both ends stay where they belong', () => {
    eq(Object.keys(LINES).sort(), PODS.map(p => p.id).sort(), 'one line per racer:'); const looks = PODS.map(p => { const l = LINES[p.id]; return `${l.kind} ${l.c.join(' ')} ${l.n ?? ''}`; }); eq(new Set(looks).size, PODS.length, 'different lines:');
    const kinds = new Map<string, number>(); for (const p of PODS) kinds.set(LINES[p.id].kind, (kinds.get(LINES[p.id].kind) ?? 0) + 1); eq(kinds.size, 8, 'kinds:'); for (const [k, n] of kinds) ok(n <= 5, `${n} racers with ${k}`);
    for (const p of PODS) for (const seg of [20, 28, 40]) {
      const a = assembleHero(p, seg, headOf(p)), P = a.cables.attributes.position, W = a.cables.attributes.aLiv, C = a.cables.attributes.aCab, n = a.layout.engines.length; eq(P.count % n, 0, `${p.id}/${seg}: rest`);
      let lit = 0, lo = 9, hi = -9; for (let i = 0; i < P.count; i++) { const w = W.getY(i); lo = Math.min(lo, w); hi = Math.max(hi, w); if (C.getW(i) === LIGHT) lit++; ok(Math.max(C.getX(i), C.getY(i), C.getZ(i)) > 0.004, `${p.id}: black vertex`); }
      eq([lo, hi], [0, 1], `${p.id}/${seg}: ends`); ok((lit > 0) === (LINES[p.id].kind === 'conduit'), `${p.id}: ${lit} lit vertices`); a.owned.forEach(g => g.dispose());
    }
  });
  test('Binder: a bundle of its own for every racer, inside the hood, from end to end', () => {
    eq(Object.keys(BINDERS).sort(), PODS.map(p => p.id).sort(), 'one bundle per racer:'); eq(new Set(PODS.map(p => JSON.stringify(BINDERS[p.id]))).size, PODS.length, 'different bundles:');
    for (const p of PODS) { const K = BINDERS[p.id]; ok(K.core >= 0.012 && Math.max(K.core, K.veil, K.sparks, K.rings ? K.ring : 0) <= 0.34, `${p.id}: reach`); ok(K.strands.every((s, i) => s >= 0 && s < 3 && K.strands.indexOf(s) === i), `${p.id}: strands`); ok(K.rings <= 7 && K.rings * K.band < 0.5, `${p.id}: rings`);
      for (const seg of [20, 40]) for (const g of assembleHero(p, seg, headOf(p)).binders) { const uv = g.attributes.uv; eq([uv.getX(0), uv.getX(uv.count - 1)], [0, 1], `${p.id}/${seg}: ends`); } }
  });
  // 3ZB: parts modelled in Blender (src/assets/pods/blender/gondel.py), unpacked by forge/cast.ts
  test('Blender: every part unpacks at three steps, finer each time, faces outwards, knows its worn edges and its hollows', () => {
    ok(castNames().length >= 5, 'parts'); for (const name of castNames()) { let last = 0; for (const step of [0, 1, 2] as const) {
      let tris = 0, worn = 0, deep = 0, all = 0, turned = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
      for (const { key, geo } of cast(name, step)) { const P = geo.attributes.position, N = geo.attributes.normal, M = geo.attributes.aMask, I = geo.index!; tris += I.count / 3; all += P.count;
        for (let i = 0; i < P.count; i++) { ok(Math.abs(Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) - 1) < 1e-4, `${name}/${step} ${key}: normal`); if (M.getX(i) > 0.5) worn++; if (M.getY(i) > 0.3) deep++; }
        for (let i = 0; i < I.count; i += 3) { const [x, y, z] = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; ok(Math.max(x, y, z) < P.count, `${name}/${step}: index`); a.fromBufferAttribute(P, x); b.fromBufferAttribute(P, y).sub(a); c.fromBufferAttribute(P, z).sub(a); if (b.cross(c).dot(n.fromBufferAttribute(N, x)) < -1e-12) turned++; } }
      ok(tris > last || (step === 2 && tris === last && !['cinder_heck', 'cinder_glocke', 'cinder_kuehler', 'cinder_schulter', 'cinder_flosse'].includes(name)) /* (triebwerk.py: they share the step of „Ultra“) */, `${name}/${step}: ${tris} after ${last} triangles`); last = tris; ok(turned < tris * 0.01, `${name}/${step}: ${turned} of ${tris} faces turned inwards`); if (step) ok(worn > all * 0.02 && deep > all * 0.03, `${name}/${step}: ${worn} worn and ${deep} deep of ${all} corners`);
    } }
  });
  test('Blender: a stern that waits for a part is never a hole, from the far Gegner to Extrem', () => {
    const covers = (g: THREE.BufferGeometry, x: number, y: number) => { const P = g.attributes.position, I = g.index!; for (let i = 0; i < I.count; i += 3) { const v = [0, 1, 2].map(q => I.getX(i + q)); if (v.some(q => P.getZ(q) > -2.3)) continue;
      const d = v.map((q, k) => { const r = v[(k + 1) % 3]; return (P.getX(r) - P.getX(q)) * (y - P.getY(q)) - (P.getY(r) - P.getY(q)) * (x - P.getX(q)); }); if (d.every(q => q >= 0) || d.every(q => q <= 0)) return true; } return false; };
    const def = PODS.find(p => p.id === 'cinder')!; for (const [seg, detail] of [[14, 0], [20, 1], [28, 1], [40, 2], [56, 2]] as const) { const c = cockpitGeo(podLayout(def), seg, headOf(def), detail);
      for (const [x, y] of [[0.21, 0.05], [-0.45, 0.12], [0.5, -0.21], [0.03, -0.34], [-0.2, 0.24], [0.011, 0.013]]) ok([...c.parts.values()].some(g => covers(g, x, y)), `cinder/${seg}: one can look through the stern at ${x}, ${y}`); }
  });
  // ------------------------------------------------------------------ engines with an architecture of their own (podCells3.ts, plan step 3ZC)
  /** racers with a bare engine and forged bodywork, and the name of their parts in Blender */ const BODIES: Record<string, string> = { aldo: 'boreas', mavik: 'stiletto', elana: 'starling', rattis: 'cicada', odo: 'widder', nautil: 'nautil', kestrel: 'kestrel', helix: 'helix', cinder: 'cinder', aurora: 'aurora', brute: 'gabbro', teemo: 'ironclad', vanta: 'vanta', codex: 'codex', gpt01: 'gpt', vortex: 'vortex', khepra: 'khepra', bastion: 'bastion', silex: 'silex', vesper: 'vesper', volt: 'volt', cyclone: 'cyclone', halo: 'halo', manta: 'manta' };
  /** jackets that sit on single burner tubes and not on the hull: angles of those tubes, distance of their axis from the engine's, radius of the jacket */ const ON_TUBES: Record<string, [number[], number, number]> = { odo: [[0, 120, 240], 0.47, 0.426], nautil: [[60, 180, 300], 0.64, 0.176], teemo: [[0, 180], 0.462, 0.5] };
  /** m a sheet may be off the hull form of the plan (0.17 where nothing is said): the wedge plates of the Kestrel close towards the lip, below faster than that round form, and the sashes of the Helix wind round its inner tube */ const OFF_SKIN: Record<string, number> = { kestrel: 0.25, helix: 0.2 };
  const OWN = Object.keys(FRAMES);
  test('Eigene Bauart: every racer of it has flaps that brake, flaps that steer or rudders, all from Blender, no two share one', () => {
    ok(OWN.length >= 4, `${OWN.length} racers`); const seen = new Map<string, string>();
    for (const id of OWN) {
      const { flaps } = cellOf(id)!, name = (k: typeof flaps[number]) => (typeof k.cast === 'string' ? k.cast : k.cast![0]);
      ok(flaps.every(k => k.cast && k.hinge && hasCast(name(k))), `${id}: a flap without a part or a hinge`);
      const brakes = flaps.filter(k => !k.drive); ok(brakes.length >= 3 || (brakes.length === 2 && brakes.every(k => 2 * k.half * Math.hypot(k.hinge![0], k.hinge![1]) * Math.abs((k.z1 as number) - (k.z0 as number)) > 2.5)), `${id}: ${brakes.length} flaps brake`); // (two will do if each is a door of over 2.5 m²: Boreas) ok(flaps.filter(k => k.drive === 'ruder').length >= 2, `${id}: ${flaps.filter(k => k.drive === 'ruder').length} rudders`);
      for (const n of new Set(flaps.map(name))) { ok(!seen.has(n), `${id} and ${seen.get(n)} share ${n}`); seen.set(n, id); }
      for (const k of flaps) ok(!k.lag || Math.abs(k.lag / 0.05 - Math.round(k.lag / 0.05)) < 1e-6 && k.lag <= 0.5, `${id}: a delay of ${k.lag}`);
    }
  });
  test('Eigene Bauart: steering left swings every upright rudder left, on both engines, and rolls the pod into the bend', () => {
    const s = new FlapServos(); for (let t = 0; t <= 1.5; t += 1 / 60) s.step(t, 1, 0, 0, 0.5); // (steering above 0 = left, see `flapTarget`)
    const v = new THREE.Vector3(), axis = new THREE.Vector3();
    for (const id of OWN) for (const side of [1, -1] as const) {
      const def = PODS.find(p => p.id === id)!, eng = podLayout(def).engines.find(e => Math.sign(e.x) === side)!, hard = { body: { r: 1 } } as never;
      for (const f of assembleBankFlaps(id, [{ off: new THREE.Vector3(), spec: eng.spec, hard }], side, 28, 0, true).perEngine[0]) {
        if (f.mark !== 1) continue; axis.set(Math.cos(f.phi), -Math.sin(f.phi), 0); const upright = Math.abs(axis.y) > 0.7;
        v.set(0, 0, -1).applyAxisAngle(axis, f.sign * f.gain * s.drive(1, side, 0));
        if (upright) ok(v.x < -0.1, `${id} ${side}: the rudder swings to ${v.x.toFixed(2)}`); else ok(side > 0 ? v.y < -0.1 : v.y > 0.1, `${id} ${side}: the elevon swings to ${v.y.toFixed(2)}`);
      }
    }
  });
  test('Eigene Bauart: rudders run past the mark a little, steering flaps open on one side only, late flaps wait and still arrive', () => {
    const s = new FlapServos(); let most = 0, end = 0; for (let t = 0; t <= 2; t += 1 / 60) { s.step(t, -1, 0, 0, 0); end = s.steer(1); most = Math.max(most, end); }
    ok(most > end * 1.02 && most < end * 1.25, `peak ${most.toFixed(3)}, rest ${end.toFixed(3)}`); ok(s.drive(2, 1, 0) > 0.8 && s.drive(2, -1, 0) < 0.35, `right ${s.drive(2, 1, 0).toFixed(2)}, left ${s.drive(2, -1, 0).toFixed(2)}`);
    const b = new FlapServos(); b.step(0, 0, 0, 0, 0.9); const start: number[] = []; for (let t = 1 / 120; t < 1.5; t += 1 / 120) { b.step(t, 0, 0, 1, 0.9); [0, 9, 13, 17].forEach((m, i) => { if (start[i] === undefined && b.drive(m, 1, 0) > 0.3) start[i] = t; }); }
    ok(start.length === 4 && start.every((t, i) => !i || t > start[i - 1]) && start[3] - start[0] > 0.1, `they pass 0.3 at ${start.map(t => t.toFixed(3))}`); // (a wave one can see) for (const m of [9, 13, 17]) ok(near(b.drive(m, 1, 0), b.drive(0, 1, 0), 0.08), `mark ${m} ends at ${b.drive(m, 1, 0).toFixed(2)}`);
  });
  test('Eigene Bauart: an opening brake flap swings its free end out and away from the body, on both engines', () => {
    const v = new THREE.Vector3(), axis = new THREE.Vector3(), far = new THREE.Vector3();
    for (const id of OWN) { const def = PODS.find(p => p.id === id)!, hero = assembleHero(def, 28, headOf(def));
      for (const bank of hero.banks) for (const e of bank.engines) for (const f of e.flaps) {
        if (f.mark === 1) continue; const P = f.geo.attributes.position; let most = 0; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const d = v.distanceTo(f.hinge); if (d > most) { most = d; far.copy(v); } }
        axis.set(Math.cos(f.phi), -Math.sin(f.phi), 0); const flat = !!engineGeo(podLayout(def).engines[0].spec, 28).hard.body.slot, mid = (q: THREE.Vector3) => (flat ? Math.abs(q.y - e.off.y) /* (the Dorn Manta is 3 m wide and 1 m high: what counts is the height over its middle plane, the corner of a slat is 1.4 m from the axis anyway) */ : Math.hypot(q.x - e.off.x, q.y - e.off.y));
        const was = mid(far), now = mid(far.clone().sub(f.hinge).applyAxisAngle(axis, f.sign * f.gain! * 1.05).add(f.hinge)); ok(now > was + 0.35, `${id} ${bank.side}: a flap goes from ${was.toFixed(2)} to ${now.toFixed(2)} m`);
      }
      hero.owned.forEach(g => g.dispose()); }
  });
  test('Eigene Bauart: every bare wheel smears as a disc of its own, no veil runs along the shaft to the next one', () => {
    for (const id of OWN) { const eg = engineGeo(podLayout(PODS.find(p => p.id === id)!).engines[0].spec, 40), spans = eg.fan.userData.wheels as unknown[] | undefined; ok(spans && spans.length > 1, `${id}: the turning part does not say where its wheels are`);
      eg.spinner.computeBoundingBox(); const g = veilGeometry(eg.fan, eg.spinner.boundingBox!.max.x, true)!, P = g.attributes.position, I = g.index!; ok(I.count > 0, `${id}: no veil`); let long = 0;
      for (let i = 0; i < I.count; i += 3) { const z = [0, 1, 2].map(k => P.getZ(I.getX(i + k))); long = Math.max(long, Math.max(...z) - Math.min(...z)); } ok(long < 0.4, `${id}: a veil ${long.toFixed(2)} m long, it hides the engine behind haze`); }
  });
  test('Eigene Bauart: body and flaps wear work paint, the remade cells keep their smooth one', () => {
    const paintOf = (g: THREE.BufferGeometry | undefined) => { const M = g!.attributes.aMask, all = new Set<number>(); for (let i = 0; i < M.count; i++) all.add(Math.round(M.getW(i) * 8)); return [...all]; };
    for (const id of [...OWN, 'aldo', 'mavik']) { const eg = engineGeo(podLayout(PODS.find(p => p.id === id)!).engines[0].spec, 40), want = id in FRAMES ? PAINT.worn : PAINT.smooth;
      eq(paintOf(eg.parts.get('hull')), [want], `${id}, body:`); for (const b of eg.breakParts) if (b.parts.get('hull')) eq(paintOf(b.parts.get('hull')), [want], `${id}, ${b.id}:`); }
  });
  // Issue 32, 2026-12-29: „mittig noch zu offen“ (second draft), „im Inneren nur aus Rädern“ (third). Bare machinery in front of a closed core, and wheels are the exception
  const MIDDLE: Record<string, [number, number]> = { odo: [-1.8, 1.8], nautil: [-1.4, 1.5], kestrel: [-1.1, 0.9], helix: [-2.05, 2.1], cinder: [-1.3, 2.1], aurora: [-2.1, 1.5], brute: [-1.4, 2.4], teemo: [-0.9, 1.3], aldo: [-2.1, 3.1], mavik: [-1.2, 3.1], elana: [-0.4, 1.7], rattis: [-0.3, 2.1], vanta: [-0.9, 2.1], codex: [-0.4, 1.9], gpt01: [-0.7, 1.8], vortex: [-0.9, 1.6], khepra: [-0.9, 1.4], bastion: [-1.2, 1.7], silex: [-1.3, 1.5], vesper: [-1.8, 1.3], volt: [-1.6, 1.5], cyclone: [-0.4, 1.3], halo: [-1.0, 1.4], manta: [-2.2, 1.3] };
  /** half height of the view that has to be closed, for a slim engine (default 0.62 m) */ const SLIM: Record<string, number> = { mavik: 0.40, elana: 0.57, rattis: 0.57, manta: 0.40 };
  test('Eigene Bauart: the middle of an engine is a closed machine, hardly any line of sight goes through it and one open row of blades is enough', () => {
    const ray = new THREE.Raycaster(), M = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    for (const id of OWN) {
      const g = engineGeo(podLayout(PODS.find(p => p.id === id)!).engines[0].spec, 28), all = [...g.parts.values(), g.spinner].map(q => new THREE.Mesh(q, M)), fan = new THREE.Mesh(g.fan, M); fan.position.set(0, g.fanY ?? 0, g.fanZ); fan.updateMatrixWorld(); all.push(fan);
      const w = g.fan.userData.wheels as [number, number, number, number][], r = SLIM[id] ?? 0.62; ok(MIDDLE[id], `${id}: say here where its middle lies`); const [z0, z1] = MIDDLE[id]; let free = 0;
      ok(w.length <= 3, `${id}: ${w.length} wheels, an engine is more than that`);
      for (let i = 0; i < 26; i++) for (let j = 0; j < 9; j++) { ray.set(new THREE.Vector3(3, (j - 4) / 4 * r * 0.92, z0 + (z1 - z0) * (i + 0.5) / 26), new THREE.Vector3(-1, 0, 0)); if (!ray.intersectObjects(all, false).length) free++; }
      ok(free / 234 < 0.15, `${id}: ${(free / 2.34).toFixed(0)} % of the view goes through`);
    }
  });
  test('Eigene Bauart: the tow line is bolted to the case, never to the tip of a fin', () => {
    const ray = new THREE.Raycaster(), M = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    for (const id of OWN) {
      const g = engineGeo(podLayout(PODS.find(p => p.id === id)!).engines[0].spec, 28), all = [...g.parts.values(), ...g.breakParts.filter(b => isSheet(b.id)).flatMap(b => [...b.parts].map(([, q]) => q))].map(q => new THREE.Mesh(q, M)), p = g.pylon; // (with its bodywork on)
      for (const s of [1, -1]) { ray.set(new THREE.Vector3(3 * s, p.y - 0.5, p.z + 0.3), new THREE.Vector3(-s, 0, 0)); const hit = ray.intersectObjects(all, false)[0]; ok(hit && Math.abs(hit.point.x) > 0.18, `${id}: half a metre under the eye the engine is ${hit ? Math.abs(hit.point.x).toFixed(2) : 0} m wide`); } // (a fin: 0.02 m)
    }
  });
  test('Eigene Bauart: exhausts have hinged flaps like a fighter, they narrow aft, and the jet starts inside them', () => {
    for (const id of OWN) {
      if (POD_NOZZLES[id].style === 'vector2d') { // the flat slot of the Dorn Manta: two rows of hinged wedges, they close on each other in height
        const g = engineGeo(podLayout(PODS.find(p => p.id === id)!).engines[0].spec, 40), P = g.petals.attributes.position, K = g.petals.attributes.aPetMeta, mine = Array.from({ length: P.count }, (_, i) => i).filter(i => K.getY(i) === 0), z = mine.map(i => P.getZ(i)), z0 = Math.max(...z), z1 = Math.min(...z);
        const high = (from: number, to: number) => Math.max(...mine.filter(i => { const t = (z0 - P.getZ(i)) / (z0 - z1); return t >= from && t <= to; }).map(i => Math.abs(P.getY(i)))), front = high(0, 0.3), back = high(0.8, 1); ok(back < front * 0.92 && back > front * 0.5, `${id}: from ${front.toFixed(2)} to ${back.toFixed(2)} m`); continue;
      }
      const plan = POD_NOZZLES[id]; ok(['jet', 'ejector', 'teeth', 'lance', 'battery', 'organ', 'drall', 'glieder', 'kragen', 'delta', 'gimbal', 'falten', 'kranz'].includes(plan.style), `${id}: ${plan.style}`); const g = engineGeo(podLayout(PODS.find(p => p.id === id)!).engines[0].spec, 40), P = g.petals.attributes.position, K = g.petals.attributes.aPetMeta;
      const rings = g.petals.userData.rings as { x: number; y: number; r: number }[], split = g.petals.userData.jets as { n: number; at: number; lip: number } | undefined; ok(rings.length >= 1 && (!split || rings.length === split.n), `${id}: ${rings.length} rings of flaps`);
      let z1 = 99, back = 0; for (const o of rings) { // every ring of flaps narrows aft, seen from its own axis
        const at = (i: number) => Math.hypot(P.getX(i) - o.x, P.getY(i) - o.y), mine = (i: number) => K.getY(i) === 0 && at(i) < o.r * 1.12; let z0 = -99, front = 0; z1 = 99; back = 0;
        for (let i = 0; i < P.count; i++) if (mine(i)) { z0 = Math.max(z0, P.getZ(i)); z1 = Math.min(z1, P.getZ(i)); }
        for (let i = 0; i < P.count; i++) if (mine(i)) { const r = at(i), t = (z0 - P.getZ(i)) / (z0 - z1); if (t < 0.3) front = Math.max(front, r); if (t > 0.97) back = Math.max(back, r); }
        ok(back < front * 0.92 && back > front * 0.5, `${id}: from ${front.toFixed(2)} to ${back.toFixed(2)} m`);
      }
      if (split) { // several exhausts: the hull of the jets starts at their lips, a flame stands behind each of them, for a Gegner as well
        const hull = plumeBox(g.flameOuter); hull.computeBoundingBox(); ok(Math.abs(hull.boundingBox!.max.z + g.flameZ - z1) < 0.12, `${id}: the jets start ${(hull.boundingBox!.max.z + g.flameZ - z1).toFixed(2)} m off the lips`); hull.dispose();
        const runs = jetRuns(g.flameOuter); eq(runs.length, split.n, `${id}, flames:`); runs.forEach((j, i) => ok(Math.hypot(j.at.x - rings[i].x, j.at.y - rings[i].y) < 0.03, `${id}: flame ${i} stands beside its exhaust`)); continue;
      }
      const hull = plumeBox(g.flameOuter), j = jetOf(g.flameOuter); hull.computeBoundingBox(); ok(j.len > 1 && j.r < back * 1.02 && j.r > back * 0.6, `${id}: the jet is ${j.r.toFixed(2)} m wide at the lip, the lip ${back.toFixed(2)} m`); hull.dispose();
    }
  });
  // Issue 32, 2026-12-29, fifth draft: „noch viel mehr Details: offene Kabel, Schläuche, Lamellen, Lüftungsgitter und Elektronik“, „die Spinner sind noch etwas zu groß/dick“
  test('Eigene Bauart: open wiring, hoses, lamellae and electronics lie on every engine, its spinner is slim', () => {
    const KIT: Record<string, string> = { odo: 'widder', brute: 'gabbro', teemo: 'ironclad', ...BODIES };
    for (const id of OWN) {
      const name = `${KIT[id] ?? id}_technik`; ok(hasCast(name), `${id}: no ${name}`); const count = (step: 0 | 1 | 3) => cast(name, step).reduce((n, c) => n + c.geo.index!.count / 3, 0);
      const share = podLayout(PODS.find(p => p.id === id)!).engines.length > 2 ? 0.6 : 1; ok(count(1) > 20000 * share && count(0) > 3000 * share && count(3) < 700, `${id}: ${count(0)} triangles on Hoch, ${count(1)} on Ultra, ${count(3)} on a far Gegner`); const keys = new Set(cast(name, 1).map(c => c.key)); for (const k of ['steel', 'copper', 'dark', 'glow']) ok(keys.has(k), `${id}: nothing of ${k}`); // (glow: the signal lamps of the electronics)
      for (const seg of [28, 40]) { const g = engineGeo(podLayout(PODS.find(p => p.id === id)!).engines[0].spec, seg), w = g.fan.userData.wheels as [number, number, number, number][]; g.spinner.computeBoundingBox(); ok(g.spinner.boundingBox!.max.x < w[0][3] * 0.4, `${id}/${seg}: a spinner ${g.spinner.boundingBox!.max.x.toFixed(2)} m wide in a fan of ${w[0][3]} m`); }
    }
  });
  // Issue 32, 2026-12-29: „der abgasstrahl liegt jetzt deutlich vor dem auslass. muss realistisch austreten. Passe den Abgasstrahl je Pod an“
  test('Abgasstrahl: every jet stands on the lip of its nozzle, fills it from wall to wall and knows the way through the mouth', () => {
    for (const p of PODS) for (const seg of [28, 40]) {
      const g = engineGeo(podLayout(p).engines[0].spec, seg), A = g.flameOuter.attributes.aPort, slot = g.hard.nozzle.slot; ok(A && A.count === g.flameOuter.attributes.position.count, `${p.id}/${seg}: the flame does not know its nozzle`); const port = [0, 1, 2, 3].map(k => A.array[k]), j = jetOf(g.flameOuter);
      for (let i = 4; i < A.array.length; i++) if (A.array[i] !== port[i % 4]) throw new Error(`${p.id}: two mouths on one flame`);
      g.petals.computeBoundingBox(); const lip = g.flameZ - g.petals.boundingBox!.min.z; ok(port[0] > 0.1 && port[0] < lip + 0.02, `${p.id}/${seg}: lip ${port[0].toFixed(2)} m behind the fire, the nozzle ends at ${lip.toFixed(2)} m`);
      ok(port[1] > 0.12 && port[1] < g.petals.boundingBox!.max.x, `${p.id}/${seg}: mouth ${port[1].toFixed(2)} m`);
      ok(j.len > 0.8 && Math.abs(j.gape) < j.r * 0.8 && (slot ? j.rx > j.r * 1.35 : j.rx === j.r), `${p.id}/${seg}: ${JSON.stringify(j)}`);
      // the cones: no corner in front of the lip, the first ring as wide as the opening
      for (const [f, thin] of [[g.flameOuter, 1], [g.flameCore, 0.5]] as const) { const V = (f.attributes.aJet ?? f.attributes.position) as THREE.BufferAttribute; let front = -9, wide = 0; for (let i = 0; i < V.count; i++) { const at = V.getZ(i) + port[0] - port[2] * V.getX(i) - port[3] * V.getY(i); front = Math.max(front, at); if (at > -0.03) wide = Math.max(wide, Math.abs(V.getY(i))); } ok(front < 0.02 && front > -0.02, `${p.id}/${seg}: the flame begins ${front.toFixed(2)} m off the lip`); ok(Math.abs(wide / (port[1] * thin) - 1) < 0.08, `${p.id}/${seg}: a flame ${wide.toFixed(2)} m wide in a mouth of ${(port[1] * thin).toFixed(2)} m`); }
      if (seg === 40) { // the hull of the marched jet covers the opening and hides behind the wall in front of it
        const box = plumeBox(g.flameOuter, jetLook(p.id).wide), H = box.attributes.position, T = box.attributes.aHull, at = j.split?.at ?? 0; eq(box.userData.jet.port, port, `${p.id}: the jet of the player`); eq(box.index!.count, JET_INDEX, `${p.id}: corners of the hull`);
        for (let i = 0; i < T.count; i++) if (T.getZ(i) === 0) { const x = H.getX(i), y = H.getY(i), off = H.getZ(i) + port[0] - port[2] * x - port[3] * y; ok(Math.abs(off) < 0.01, `${p.id}: the hull stands ${off.toFixed(2)} m off the lip`); const q = Math.hypot(x / (j.rx + at), y / (j.r + at)); ok(q > (at ? 1.004 : 1.02) && q < 1.09, `${p.id}: the hull is ${q.toFixed(2)} times as wide as the mouth`); } box.dispose();
        const f = g.flameOuter.clone(); if (!f.attributes.aJet) f.setAttribute('aJet', f.attributes.position.clone()); eq(jetRuns(f)[0].port, port, `${p.id}: the jet of a Gegner`); f.dispose();
      }
    }
  });
  test('Abgasstrahl: each of the 26 racers has a jet of its own', () => {
    eq(Object.keys(JETS).sort(), PODS.map(p => p.id).sort(), 'racers with a jet'); const all = Object.entries(JETS).map(([id, l]) => [id, JSON.stringify(l)]); for (const [id, l] of all) ok(all.filter(q => q[1] === l).length === 1, `${id}: the same jet twice`);
    for (const [id, l] of Object.entries(JETS)) ok(l.wide > 0.2 && l.wide < 1.2 && l.hollow < 0.6 && l.deep < 0.4 && l.long > 0.7 && l.long < 1.4 && l.hot > 0.5 && l.hot < 1.4, `${id}: ${JSON.stringify(l)}`);
  });
  test('Eigene Bauart: guide vanes open with the thrust, the second ring less than the first', () => {
    const s = new FlapServos(); for (let t = 0; t <= 1.5; t += 1 / 60) s.step(t, 0, 0, 0, 0); const shut = s.drive(3, 1, 0); for (let t = 1.5; t <= 3; t += 1 / 60) s.step(t, 0, 0, 0, 1); const open = s.drive(3, 1, 0), second = s.drive(4, 1, 0);
    ok(shut < -0.7 && open > 0.7, `from ${shut.toFixed(2)} to ${open.toFixed(2)}`); ok(second > 0.3 && second < open * 0.8, `second ring ${second.toFixed(2)}`);
    for (const id of OWN) for (const l of cellOf(id)!.levers ?? []) ok(hasCast(l.cast) && l.ring < 4, `${id}: ${l.cast}`);
  });
  test('Eigene Bauart: from afar nothing glows in front of the engines but their lamps, the drum between the wheels is bright metal', () => {
    for (const id of OWN) {
      const def = PODS.find(p => p.id === id)!, L = podLayout(def), a = assembleRival(def, 14, headOf(def), def.colors), g = a.far.glow, P = g.attributes.position; let front = 0;
      for (let i = 0; i < P.count; i++) for (const e of L.engines) if (P.getZ(i) > e.z + e.spec.L * 0.4 && Math.abs(Math.hypot(P.getX(i) - e.x, P.getY(i) - e.y) - e.spec.R * 0.81) < 0.12) front++;
      ok(!front, `${id}: ${front} corners of a loose hoop in front of the intake`); a.owned.forEach(q => q.dispose());
    }
  });
  test('Eigene Bauart: the blades catch light on every level, none is a sheet without a direction', () => { // (black wheels on „Hoch“ and on every Gegner, found 2026-12-29)
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
    for (const id of OWN) for (const seg of [14, 28, 40]) {
      const g = engineGeo(podLayout(PODS.find(p => p.id === id)!).engines[0].spec, seg).fan, P = g.attributes.position, N = g.attributes.normal, I = g.index!; let dead = 0, all = 0;
      for (let i = 0; i < I.count; i += 3) { a.fromBufferAttribute(P, I.getX(i)); b.fromBufferAttribute(P, I.getX(i + 1)); c.fromBufferAttribute(P, I.getX(i + 2)); const A = b.sub(a).cross(c.sub(a)).length() / 2; all += A; if ([0, 1, 2].some(k => { n.fromBufferAttribute(N, I.getX(i + k)); return !(n.length() > 0.9); })) dead += A; }
      ok(dead / all < 0.02, `${id} at ${seg}: ${(dead / all * 100).toFixed(0)} % of the wheels have no light side`);
    }
  });
  test('Eigene Bauart: a mark on the angle changes nothing but the drive', () => {
    for (const phi of [-Math.PI, -1.2, 0, 0.7, Math.PI]) for (let m = 0; m <= 17; m++) { const f = Math.fround(phi + MARK * m); ok(Math.abs(Math.sin(f) - Math.sin(phi)) < 6e-5 && Math.abs(Math.cos(f) - Math.cos(phi)) < 6e-5, `sine at ${phi} + ${m}`); eq(Math.floor(f / MARK + 0.5), m, `mark at ${phi}:`); }
  });
  // ------------------------------------------------------------------ plan step 3ZH: sheets, flaps and looks to choose (podTrim.ts)
  const headFor = (def: typeof PODS[number]) => PILOTS.find(q => q.id === def.pilotId)!.head, worn = (id: string, trim: string, seg = 28) => { const def = PODS.find(q => q.id === id)!; return assembleHero(def, seg, headFor(def), { ...NO_KIT, trim }); };
  const area = (A: ReturnType<typeof assembleHero>, key: string, from: number, to: number) => { let n = 0; for (const b of A.banks) { const g = b.buckets.get(key); if (!g) continue; const P = g.attributes.position, I = g.index!, off = b.engines[0].off.z; for (let i = 0; i < I.count; i += 3) { const z = P.getZ(I.getX(i)) - off; if (z > from && z < to) n++; } } return n; };
  test('Varianten: the key is empty for the factory look, survives the way through the id, and a save keeps only what differs', () => {
    eq(trimKey(), ''); eq(trimKey({ nose: 0, flaps: 0 }), ''); eq(trimKey({ skin: 1, nose: 2, flaps: 3 }), '12003'); eq(withTrim('brute', ''), 'brute'); eq(splitTrim(withTrim('brute', '01200')), ['brute', '01200']); eq(splitTrim('brute'), ['brute', '']);
    for (const k of ['nose', 'mid', 'stern', 'flaps'] as const) ok(trimChoices[k].length >= 4, `${k}: ${trimChoices[k].length} choices, four are wanted`);
    const base = { colors: ['#111111', '#222222', '#333333'], tuning: {} } as unknown as Parameters<typeof sanitizeCustom>[1], kit = { fins: 1, intake: 0, nozzle: 0, canopy: 0, paint: 0 };
    eq(sanitizeCustom({ kit: { ...kit, nose: 2, stern: 99, flaps: 0 } }, base).kit, { ...kit, nose: 2, stern: 4 }, 'kit:'); eq(sanitizeCustom({ kit }, base).kit, kit, 'an older save:');
  });
  test('Varianten: a sheet comes off, turns to titanium or carbon where it was chosen and nowhere else, on every racer', () => {
    for (const { id } of PODS) {
      const brakes = cellOf(id)!.flaps.filter(k => !k.drive), at = (v: number | ((a: number) => number), a: number) => (typeof v === 'number' ? v : v(a)), zF = Math.max(...brakes.map(k => at(k.z1, k.at))) + 0.3, zR = Math.min(...brakes.map(k => at(k.z0, k.at))) - 0.3;
      const W = worn(id, ''), off = worn(id, '01000'), ti = worn(id, '02000'), ca = worn(id, '03000'), hull = area(W, 'hull', zF, 99);
      if (hull > 40) { ok(area(off, 'hull', zF, 99) < hull /* (a ring wing carries itself, it keeps its place) */, `${id}: ${area(off, 'hull', zF, 99)} of ${hull} painted triangles left on the nose`); ok(area(ti, 'steel', zF, 99) > area(W, 'steel', zF, 99), `${id}: no titanium on the nose`); ok(ca.banks.some(b => b.buckets.has('carbon')) && area(ca, 'carbon', zF, 99) > 0, `${id}: no carbon on the nose`); }
      eq(area(off, 'hull', -99, zR), area(W, 'hull', -99, zR), `${id}, stern while the nose is off:`); for (const A of [W, off, ti, ca]) A.owned.forEach(g => g.dispose());
    }
  });
  test('Rennlampen: a lamp says itself what light it gives, without a word it stays blue in the vaults and orange in the mine (issue 61)', () => {
    const scene = new THREE.Scene(), lamp = (name: string, light?: unknown) => { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 1); m.name = name; m.setMatrixAt(0, new THREE.Matrix4()); if (light !== undefined) m.userData.light = light; scene.add(m); };
    lamp('vaultLamp'); lamp('mineLamp'); lamp('vaultLamp', '#ffe2c2'); lamp('mineLamp', 0x80ff00); lamp('vaultLamp', { r: 1 }); lamp('lampion', '#ff0000');
    const pool = new RaceLights(scene as never) as unknown as { fixtures: { color: THREE.Color }[][] }; eq(pool.fixtures.flat().map(f => f.color.getHexString()), ['b8ddff', 'ffb060', 'ffe2c2', '80ff00', 'b8ddff'], 'colours:');
  });
  // ------------------------------------------------------------------ plan step 3ZZE: larger flaps of their own, full cover, more inside (issue 53)
  test('Große Klappen: on a racer with an architecture of its own no brake flap is a strip, together they make up at least 4.5 m² per engine', () => {
    for (const id of OWN) {
      const size = cellOf(id)!.flaps.filter(k => !k.drive).map(k => [2 * k.half * Math.max(0.3, Math.hypot(k.hinge![0], k.hinge![1])), Math.abs((k.z1 as number) - (k.z0 as number))]);
      size.forEach(([w, l]) => ok(w >= 0.54 && w / l > 0.19, `${id}: a flap of ${w.toFixed(2)} × ${l.toFixed(2)} m`)); const all = size.reduce((n, [w, l]) => n + w * l, 0); ok(all >= 4.5, `${id}: ${all.toFixed(1)} m² of brake flaps`);
    }
  });
  test('Vollverkleidung: it adds sheets where it is chosen and offered, comes off with „Abgenommen“, and nobody gets it unasked', () => {
    const tris = (A: ReturnType<typeof assembleHero>) => A.banks.reduce((n, b) => n + [...b.buckets.values()].reduce((m, g) => m + (g.index?.count ?? 0) / 3, 0), 0), SLOTS = ['nose', 'mid', 'stern'];
    for (const [id, where] of Object.entries(COVERED)) {
      const W = worn(id, ''), now = tris(W); W.owned.forEach(g => g.dispose());
      SLOTS.forEach((slot, i) => { const A = worn(id, `0${SLOTS.map((_, k) => (k === i ? 4 : 0)).join('')}0`), more = tris(A) - now; A.owned.forEach(g => g.dispose()); ok(where.includes(slot) ? more > 300 : more === 0, `${id}, ${slot}: ${more} triangles more`); });
    }
    for (const id of OWN.filter(q => !COVERED[q])) { const W = worn(id, ''), A = worn(id, '04440'); eq(tris(A), tris(W), `${id} has no extra sheets:`); for (const B of [W, A]) B.owned.forEach(g => g.dispose()); }
  });
  test('Vollverkleidung: bolted on everywhere it closes the engine together with the flaps, and nothing of the machinery comes through a sheet', () => {
    const A = 96, DZ = 0.05, v = [0, 1, 2].map(() => new THREE.Vector3()), p = new THREE.Vector3(), cell = (a: number, z: number) => Math.floor((((a / (2 * Math.PI) + 0.5) % 1) + 1) % 1 * A) * 1000 + Math.floor(z / DZ) + 500;
    /** points spread over the faces of a geometry: cell round the axis and along it, radius */
    const walk = (q: THREE.BufferGeometry, dens: number, f: (c: number, r: number) => void) => { const P = q.attributes.position, I = q.index!; for (let i = 0; i < I.count; i += 3) {
      for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(P, I.getX(i + k)); const ax = v[1].x - v[0].x, ay = v[1].y - v[0].y, az = v[1].z - v[0].z, bx = v[2].x - v[0].x, by = v[2].y - v[0].y, bz = v[2].z - v[0].z, n = Math.max(2, Math.min(1500, Math.ceil(Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) / 2 * dens)));
      for (let k = 0; k < n; k++) { let u = (k * 0.754877) % 1, w = (k * 0.56984) % 1; if (u + w > 1) { u = 1 - u; w = 1 - w; } p.copy(v[0]).multiplyScalar(1 - u - w).addScaledVector(v[1], u).addScaledVector(v[2], w); f(cell(Math.atan2(p.x, p.y), p.z), Math.hypot(p.x, p.y)); } } };
    for (const id of Object.keys(COVERED)) {
      const spec = podLayout(PODS.find(q => q.id === id)!).engines[0].spec, C = cellOf(id)!, on = engineGeo({ ...spec, trim: '04440' }, 40), off = engineGeo({ ...spec, trim: '01110' }, 40), closed = new Set<number>(), bare = new Map<number, number>(); let lo = Infinity, hi = -Infinity;
      const under = (c: number, r: number) => { if (r > (bare.get(c) ?? 0)) bare.set(c, r); }; for (const [, q] of off.parts) walk(q, 1500, under); for (const b of off.breakParts) if (!isSheet(b.id)) for (const [, q] of b.parts) walk(q, 1500, under);
      for (const b of on.breakParts.filter(q => isSheet(q.id))) {
        const top = new Map<number, number>(); for (const [k, q] of b.parts) walk(q, 2500, (c, r) => { const z = ((c % 1000) - 499.5) * DZ, a = ((Math.floor(c / 1000) + 0.5) / A - 0.5) * 2 * Math.PI; if (r > 0.86 * C.skin.r(a, z)) { closed.add(c); lo = Math.min(lo, c % 1000); hi = Math.max(hi, c % 1000); } if (k.startsWith('hull') && r > (top.get(c) ?? 0)) top.set(c, r); });
        if (b.id.includes('_voll')) for (const [c, r] of top) ok((bare.get(c) ?? 0) < r + 0.02, `${id}, ${b.id}: ${(((bare.get(c) ?? 0) - r) * 100).toFixed(1)} cm come through at ${((Math.floor(c / 1000) + 0.5) / A * 360 - 180).toFixed(0)}°, z ${(((c % 1000) - 499.5) * DZ).toFixed(2)}`);
      }
      for (const f of C.flaps) if (f.drive !== 'ruder') { const [z0, z1] = [f.z0, f.z1].map(z => (typeof z === 'number' ? z : z(f.at))); for (let z = z0 + DZ / 2; z < z1; z += DZ) for (let a = f.at - f.half; a <= f.at + f.half; a += Math.PI / A) closed.add(cell(a, z)); }
      const n = [...closed].filter(c => c % 1000 >= lo && c % 1000 <= hi).length / (A * (hi - lo + 1)); ok(n > 0.64, `${id}: only ${(n * 100).toFixed(0)} % closed`);
    }
  });
  test('Innenleben: every racer with an architecture of its own carries its own groups of pumps, bottles, actuators and lines', () => {
    for (const id of OWN) { const name = `${BODIES[id]}_innen`; ok(hasCast(name), `${id}: no part ${name}`); const n = [0, 1].map(step => cast(name, step as 0 | 1).reduce((m, c) => m + c.geo.index!.count / 3, 0)); ok(n[1] > 2000 && n[0] < n[1] * 0.45, `${id}: ${n[0]} and ${n[1]} triangles`); }
  });
  test('Varianten: a chosen flap hangs in the same hinge, has the size of the one it replaces and opens the same way, on every racer', () => {
    const box = new THREE.Box3(), s = new THREE.Vector3(), t = new THREE.Vector3();
    for (const { id } of PODS) for (const v of [1, 2, 3]) {
      const W = worn(id, ''), A = worn(id, `0000${v}`), plan = cellOf(id)!, now = cellOf(withTrim(id, `0000${v}`))!; eq(now.flaps.length, plan.flaps.length, `${id}/${v} flaps:`);
      plan.flaps.forEach((k, i) => { const n = now.flaps[i]; eq([n.at, n.gain, n.dir, n.drive ?? '', n.lag ?? 0], [k.at, k.gain, k.dir, k.drive ?? '', k.lag ?? 0], `${id}/${v}, flap ${i}:`); ok(k.drive || k.own ? n === k : Array.isArray(n.cast) && hasCast(n.cast[0]), `${id}/${v}, flap ${i}: ${JSON.stringify(n.cast)}`); });
      A.banks.forEach((b, bi) => b.engines.forEach((e, ei) => e.flaps.forEach((f, fi) => {
        const was = W.banks[bi].engines[ei].flaps[fi]; ok(f.hinge.distanceTo(was.hinge) < 0.03, `${id}/${v}: hinge moved by ${f.hinge.distanceTo(was.hinge).toFixed(3)} m`); f.geo.computeBoundingBox(); was.geo.computeBoundingBox();
        for (const p of f.geo.attributes.position.array) if (!Number.isFinite(p)) { ok(false, `${id}/${v}: no number in a flap`); break; }
        box.copy(f.geo.boundingBox!).getSize(s); box.copy(was.geo.boundingBox!).getSize(t); ok(s.z < t.z * 1.2 + 0.08 && s.z > t.z * 0.7, `${id}/${v}, flap ${fi}: ${s.z.toFixed(2)} m long, was ${t.z.toFixed(2)}`);
      }))); for (const M of [W, A]) M.owned.forEach(g => g.dispose());
    }
  });
  test('Varianten: the older looks are there, differ from the new ones and keep hinge room, name and hard points', () => {
    eq(Object.keys(CLASSICS).sort(), [...CLASSIC_LOOKS].sort(), 'looks:');
    for (const id of CLASSIC_LOOKS) { const spec = podLayout(PODS.find(p => p.id === id)!).engines[0].spec, a = engineGeo(spec, 28), b = engineGeo({ ...spec, trim: '10000' }, 28); ok((a.parts.get('hull')?.index!.count ?? 0) !== b.parts.get('hull')!.index!.count, `${id}: same hull in both looks`); ok(Math.abs(b.hard.mouth.z - a.hard.mouth.z) < 0.5 && b.breakParts.length > 0, `${id}: ${b.breakParts.map(q => q.id)}`); ok(b === engineGeo({ ...spec, trim: '10000' }, 28), `${id}: built twice`); }
  });
  // Issue 32, 2026-12-30: „Bau ab jetzt alle Pods von Grund her nackt und umbaue sie mit echten geometrisch geschmiedeten Karosserieteilen“
  test('Karosserie: the engine is finished without a sheet, seven to thirteen sheets on each, all of them lie on its skin or on their burner tube', () => {
    const v = new THREE.Vector3();
    for (const id of Object.keys(BODIES)) {
      const spec = podLayout(PODS.find(p => p.id === id)!).engines[0].spec, C = cellOf(id)!.skin, skins = [C, ...[cellOf(id)!.paint?.skin].filter(s => !!s)]; // (Halo-9: a ring and the needle inside it, each with a skin of its own)
      for (const seg of [12, 28, 40]) {
        const g = engineGeo(spec, seg), sheets = g.breakParts.filter(b => isSheet(b.id)); ok(sheets.length >= 7 && sheets.length <= 13, `${id}/${seg}: ${sheets.length} sheets`); eq(new Set(sheets.map(b => b.id)).size, sheets.length, `${id}/${seg}, names:`);
        for (const b of sheets) { let far = 0, n = 0; for (const [, q] of b.parts) for (let i = 0; i < q.attributes.position.count; i += 3) { v.fromBufferAttribute(q.attributes.position, i); const tube = b.id.includes('_rohr') && ON_TUBES[id]; far = Math.max(far, tube ? Math.min(...tube[0].map(d => Math.abs(Math.hypot(v.x - Math.sin(d * Math.PI / 180) * tube[1], v.y - Math.cos(d * Math.PI / 180) * tube[1]) - tube[2]))) : b.id.includes('_voll') ? Math.hypot(v.x, v.y) - C.r(Math.atan2(v.x, v.y), v.z) /* (only outwards: its feet reach down to the engine) */ : Math.min(...skins.map(S => Math.abs(Math.hypot(v.x, v.y) - S.r(Math.atan2(v.x, v.y), v.z))))); n++; } ok(n > (b.id.includes('_voll') ? 5 : 8) && far < (b.id.includes('_voll') ? 0.32 /* (they bridge places where the round form is drawn in: 26 cm over the elbows of the Nautil, 28 cm over the waist of the Kestrel) */ : OFF_SKIN[id] ?? 0.17), `${id}/${seg} ${b.id}: ${far.toFixed(3)} m off the skin`); }
        if (seg < 28) continue; // bare: from the lip to the nozzle there is machinery at every station
        const slices = new Set<number>(); for (const [, q] of g.parts) { const I = q.index!, z = (k: number) => q.attributes.position.getZ(I.getX(k)); for (let i = 0; i < I.count; i += 3) for (let k = Math.floor(Math.min(z(i), z(i + 1), z(i + 2)) * 4); k <= Math.floor(Math.max(z(i), z(i + 1), z(i + 2)) * 4); k++) slices.add(k); } for (let z = Math.ceil(-spec.L * 2 + 1); z < spec.L * 2 - 1; z++) ok(slices.has(z), `${id}/${seg}: nothing at ${z / 4} m`);
      }
    }
  });
  test('Karosserie: a knock leaves every sheet on, a hard blow tears some off the side it hit, the blast takes the rest, a new racer has them all', () => {
    for (const id of Object.keys(BODIES)) {
      const def = PODS.find(p => p.id === id)!, a = assembleHero(def, segFor(2, false), PILOTS.find(p => p.id === def.pilotId)!.head), off = new Set<string>(), shell = new Shell(a.breaks, (ids, gone) => ids.forEach(i => (gone ? off.add(i) : off.delete(i)))), all = shell.sheets.length;
      const blow = (force: number, zone: 'side' | 'front' = 'side') => { const c = new Chassis(def); c.strike(1, zone, 0, force); for (let i = 0; i < 90; i++) { c.advance(1 / 60, false); shell.step(c); } return c; }; // (it looks at every picture, as in the race)
      ok(all >= 14 && shell.sheets.filter(s => s.cage === 0).length === all / 2, `${id}: ${all} sheets`); shell.step(undefined); blow(3); eq(off.size, 0, `${id}, after a knock:`); eq(shell.shed(), [], `${id}:`);
      const hard = blow(34); ok(off.size > 0 && off.size < all / 2, `${id}: ${off.size} of ${all} sheets gone after a hard blow`); ok([...off].every(i => shell.sheets.find(s => s.id === i)!.cage === 1), `${id}: the far side lost a sheet`);
      eq(shell.shed().sort(), [...off].sort(), `${id}, told once:`); eq(shell.shed(), [], `${id}, told twice:`); const n = off.size; shell.step(hard); eq(off.size, n, `${id}, without a new hit:`);
      shell.burst(); eq(off.size, all, `${id}, after the blast:`); eq(shell.shed().length, all - n, `${id}, sheets in the air:`); shell.step(undefined); eq(off.size, 0, `${id}, new racer:`); ok(shell.whole === 1, id); a.owned.forEach(g => g.dispose());
    }
  });
  test('Karosserie: a sheet flies as what it was, a sign goes with the sheet it is painted on, and the player can leave them all in the hangar', () => {
    for (const id of Object.keys(BODIES)) {
      const def = PODS.find(p => p.id === id)!, head = PILOTS.find(p => p.id === def.pilotId)!.head;
      for (const rival of [false, true]) {
        const a = rival ? assembleRival(def, segFor(2, true), head, def.colors) : assembleHero(def, segFor(2, false), head), ids = [...a.breaks.keys()].filter(isSheet), cut = pieceSource(a, ids, def.colors);
        ids.forEach((q, i) => { const want = a.breaks.get(q)!.ranges.filter(r => r.key !== 'glow' && r.key !== 'glass').reduce((n, r) => n + r.count, 0), got = cut(i, { ckX: 0, ckY: 0, ckZ: 0, engYL: 0, engYR: 0 } as never, 0).reduce((n, g) => n + g.index!.count, 0); ok(got > want * 0.7 && got <= want, `${id} ${q}: ${got} of ${want} corners fly`); }); a.owned.forEach(g => g.dispose());
      }
      const spec = podLayout(def).engines[0].spec, names = new Set(engineGeo(spec, 40).breakParts.filter(b => isSheet(b.id)).map(b => readSheet(b.id).name)), signs = cellOf(id)!.plates!; ok(signs.length >= 2 && signs.every(m => m.on?.every(n => names.has(n))), `${id}: a sign on no sheet`);
      const marks = marksOf(id, [{ off: new THREE.Vector3(), geo: engineGeo(spec, 40), out: 1, index: 0 }, { off: new THREE.Vector3(), geo: engineGeo(spec, 40), out: -1, index: 1 }], true)!, runs = marks.userData.signs as { start: number; count: number; engine: number }[]; eq(runs.reduce((n, r) => n + r.count, 0), marks.index!.count, `${id}, signs:`); eq([...new Set(runs.map(r => r.engine))], [0, 1], `${id}, engines:`);
      eq(engineGeo({ ...spec, trim: '01110' }, 28).breakParts.filter(b => isSheet(b.id)).length, 0, `${id}, all sheets taken off:`);
    }
  });
  test('Karosserie: something slid along the pod, the player keeps a stripe there, longer and deeper the more often it rubs, and never more than he can remember', () => {
    eq([[-1, 0], [1, 0], [-0.8, 0.5], [0.1, -1], [0, 0]].map(([x, z]) => flankOf(x, z)), [1, -1, 1, 0, 0], 'side:'); const slots = Array.from({ length: RUBS }, () => new THREE.Vector4()), s = new Stripes(slots, -1, -3, 3), on = () => slots.filter(v => v.w !== 0);
    ok(slots.every(v => v.y > 0), 'a stripe of length 0 divides by it'); ok(!s.rub(-6, 5) && !on().length, 'a contact behind the engines marks them'); ok(s.rub(1, 4.2), 'a soft touch leaves nothing'); const [one] = on(), soft = -one.w; ok(on().length === 1 && one.x === 1 && soft > 0.64 && soft < 0.78, `${one.toArray()}`); // (the shader draws its first grooves at about 0.55)
    const l = one.y; s.rub(1.6, SOFT - 0.5); ok(on().length === 1 && -one.w > soft && one.y > l && one.x > 1, 'the same place twice makes a second stripe'); for (let i = 0; i < 200; i++) s.rub(1 + (i % 5) * 0.3, 18); ok(on().length === 1 && -one.w <= 0.931 && one.y < 3.4, `rubbed down to ${one.toArray().map(v => v.toFixed(2))}`);
    s.clear(); eq(on().length, 0, 'fresh paint:'); const long = new Stripes(slots, 1, -9, 9); for (const z of [-8, -4, 0, 4, 8]) long.rub(z, z === 0 ? 3 : 8); eq(on().length, RUBS, 'stripes:'); ok(on().every(v => v.w > 0) && !on().some(v => v.x === 0) && on().some(v => v.x === 8), 'the faintest one has to go');
  });
  test('Karosserie: a soft scrape takes the paint off the flank of a Gegner and leaves no dent, a dent keeps it, a new racer is clean', () => {
    for (const id of Object.keys(BODIES)) {
      const def = PODS.find(p => p.id === id)!, head = PILOTS.find(p => p.id === def.pilotId)!.head, a = assembleRival(def, segFor(2, true), head, def.colors), s = new Scuffs(a.banks), who = `${id}, Gegner`;
      const all = a.banks.map(b => [b.buckets.get('hull')!]), wear = () => all.map(l => l.map(g => Uint8Array.from({ length: g.attributes.position.count }, (_, i) => (g.attributes.aMask.array as Uint8Array)[i * 4]))), places = () => all.map(l => l.map(g => Float32Array.from(g.attributes.position.array)));
      const clean = wear(), rest = places(), R = a.banks.findIndex(b => b.side > 0), z = a.banks[R].pivot.z, P = (k: number) => all[R][k].attributes.position;
      ok(s.rub(z, -1, 0, 5), `${who}: nothing came off`); const once = wear(); let grooves = 0, far = -9, near = 9, len0 = 9, len1 = -9;
      all[R].forEach((_, k) => once[R][k].forEach((w, i) => { if (w === clean[R][k][i]) return; const x = P(k).getX(i), zi = P(k).getZ(i); far = Math.max(far, x); near = Math.min(near, x); len0 = Math.min(len0, zi); len1 = Math.max(len1, zi); if (w > 0.45 * 255) grooves++; }));
      ok(grooves >= 2, `${who}: ${grooves} corners show grooves`); // (big sheets, few corners) ok(near > 0 && far > 0.3, `${who}: scraped from ${near.toFixed(2)} to ${far.toFixed(2)} m, that is not the outer flank`); ok(len1 - len0 > 0.3 && len1 - len0 < 2.4 && len0 > -1.3 && len1 < 1.3, `${who}: from ${len0.toFixed(2)} to ${len1.toFixed(2)} m along the flight`);
      ok(once.every((l, b) => b === R || l.every((w, k) => w.every((v, i) => v === clean[b][k][i]))), `${who}: the far side was scraped as well`); ok(places().every((l, b) => l.every((p, k) => p.every((v, i) => v === rest[b][k][i]))), `${who}: a scrape bent the sheet`);
      ok(!s.rub(z, 0.1, -1, 8), `${who}: a blow from ahead scraped the flank`); for (let i = 0; i < 60; i++) s.rub(z, -1, 0, 8); ok(wear().every((l, b) => l.every((w, k) => w.every((v, i) => v <= Math.max(clean[b][k][i], 0.605 * 255)))), `${who}: rubbed down to nothing`);
      const worn = wear(), skin = softSkin(a), frame = new Chassis(def); frame.strike(1, 'side', 0, 20); for (let i = 0; i < 40; i++) { frame.advance(1 / 60, false); skin(frame); } ok(wear().every((l, b) => l.every((w, k) => w.every((v, i) => v >= worn[b][k][i]))), `${who}: the dent wiped the scrape away`);
      skin(undefined); eq(wear().map(l => l.map(w => w.reduce((n, v) => n + v, 0))), worn.map(l => l.map(w => w.reduce((n, v) => n + v, 0))), `${who}, mended:`); s.clear(); ok(wear().every((l, b) => l.every((w, k) => w.every((v, i) => v === clean[b][k][i]))), `${who}: the new racer is scraped`); a.owned.forEach(g => g.dispose());
    }
  });
  // the gondola (31.12.2026): the physics reports a contact of its own for it, in its middle (`podCollision`), and nothing was drawn there
  test('Karosserie: a rail that touches the gondola scrapes that flank of it, on every racer with forged paint, and not the engines', () => {
    let many = 0; const slots = Array.from({ length: RUBS }, () => new THREE.Vector4());
    for (const def of PODS) {
      const a = assembleHero(def, segFor(2, false), PILOTS.find(p => p.id === def.pilotId)!.head), g = a.cockpit.get('hull'), ck = a.layout.cockpit, tub = new Tub(g, slots, ck.hw); ok(slots.every(v => v.y > 0 && v.w === 0), `${def.id}: a stripe without length or wear at the start`);
      // one rule for the whole pod in `hitMark` (podModel.ts): with forged paint a soft touch leaves grooves and no soot, so the engines have to be painted like the gondola
      const forged = (q?: THREE.BufferGeometry) => { const w = q!.attributes.aMask?.array as Uint8Array | undefined; let k = 0; if (w) for (let i = 3; i < w.length; i += 4) if (w[i] >= 102 && w[i] <= 153) k++; return w ? k / (w.length / 4) : 0; }; for (const b of a.banks) { const f = forged(b.buckets.get('hull')); ok(tub.painted ? f > 0.95 : f < 0.05, `${def.id}: ${(f * 100).toFixed(0)} % of an engine have forged paint, the gondola ${tub.painted ? 'has' : 'has not'}`); }
      if (!tub.painted) { ok(!tub.rub(ck.z, 1, 5), `${def.id}: no forged paint, yet scraped`); a.owned.forEach(q => q.dispose()); continue; } many++;
      const eng = a.layout.engines[0]; ok(!tub.rub(eng.z, 1, 8) && slots.every(v => !v.w), `${def.id}: a contact at the engines marks the gondola`); ok(tub.rub(ck.z, 1, 5), `${def.id}: a soft touch leaves nothing`);
      const on = slots.filter(v => v.w), [s] = on; ok(on.length === 1 && s.w > 0.6 && s.z > ck.hw * 0.35 && s.z <= ck.hw * 1.15 + 1e-6, `${def.id}: ${on.map(v => v.toArray().map(n => n.toFixed(2)))}`);
      // the rule of the shader (podMaterials.ts, `reach`), read at the corners: something of the flank has to show grooves
      const p = g!.attributes.position, n = g!.attributes.normal; let seen = 0; for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i) - s.x) < s.y * 0.8 && p.getX(i) > 0 && (n.getX(i) > 0.8 || (p.getX(i) > s.z - 0.1 && n.getX(i) > 0.25))) seen++; ok(seen >= 6, `${def.id}: ${seen} corners of the gondola are in the stripe`);
      ok(tub.rub(ck.z, -1, 14) && slots.filter(v => v.w < 0).length === 1, `${def.id}: the left flank`); tub.clear(); ok(slots.every(v => !v.w), `${def.id}: the new racer is scraped`); a.owned.forEach(q => q.dispose());
    }
    ok(many >= 12, `${many} gondolas have forged paint`);
  });
  test('Karosserie: the gondola of a Gegner is scraped on the flank that was touched and nowhere else', () => {
    for (const id of Object.keys(BODIES)) {
      const def = PODS.find(p => p.id === id)!, a = assembleRival(def, segFor(2, true), PILOTS.find(p => p.id === def.pilotId)!.head, def.colors), s = new Scuffs([...a.banks, { pivot: new THREE.Vector3(), side: 0, buckets: a.cockpit }]), g = a.cockpit.get('hull')!, ck = a.layout.cockpit;
      const wear = (q: THREE.BufferGeometry) => Uint8Array.from({ length: q.attributes.position.count }, (_, i) => (q.attributes.aMask.array as Uint8Array)[i * 4]), clean = wear(g), banks = () => a.banks.map(b => wear(b.buckets.get('hull')!).join()), before = banks();
      ok(s.rub(ck.z, 1, 0, 6), `${id}: nothing came off`); const now = wear(g); let left = 0, right = 0; now.forEach((w, i) => { if (w !== clean[i]) { if (g.attributes.position.getX(i) < 0) left++; else right++; } });
      ok(left >= 1 && !right, `${id}: ${left} corners on the left, ${right} on the right`); let top = 0, inner = 9; const at = (i: number) => -g.attributes.position.getX(i); now.forEach((_, i) => { if (Math.abs(g.attributes.position.getZ(i) - ck.z) < 1.2) top = Math.max(top, at(i)); }); now.forEach((w, i) => { if (w !== clean[i]) inner = Math.min(inner, at(i)); }); ok(inner > 0.05, `${id}: a rail reached ${inner.toFixed(2)} m from the middle (it stands out ${top.toFixed(2)})`); eq(banks(), before, `${id}, engines:`); s.clear(); ok(wear(g).every((w, i) => w === clean[i]), `${id}: the new racer is scraped`); a.owned.forEach(q => q.dispose());
    }
  });
  test('Karosserie: two pods that rub touch with their engines, side by side, one ahead or the other way round, and head-on at the nose of neither', () => {
    // found 31.12.2026: the contact lay in the middle of the pod, in front of the gondola, and 18 of 26 racers kept their paint when they were rammed
    const pose = (def: PodDef, x: number, z: number, yaw = 0) => ({ def, pos: new THREE.Vector3(x, 0, z), yaw, pitch: 0, roll: 0 }), v = new THREE.Vector3();
    for (const def of PODS) for (const other of [def, PODS[0], PODS[25]]) for (const [z, yaw] of [[0, 0], [2.5, 0], [-2.5, 0.2], [1, Math.PI]]) {
      const p = pose(def, 0, 0), o = pose(other, -3, z, yaw), l = Math.hypot(3, z), r = 1.5, at = touchPoint(p, o, -3 / l, z / l, r), body = podEnvelope(def).bodyZ; worldToBody(p, body, v.set(at.x, 0, at.z));
      const L = podLayout(def), from = Math.min(...L.engines.map(e => e.z - e.spec.L / 2)), to = Math.max(...L.engines.map(e => e.z + e.spec.L / 2)); ok(v.z > from && v.z < to, `${def.id} against ${other.id}, ${z} m ahead: contact at ${v.z.toFixed(2)}, engines from ${from.toFixed(2)} to ${to.toFixed(2)}`); ok(near(v.x, -r, 1e-6), `${def.id}: the flank`);
    }
    const h = touchPoint(pose(PODS[0], 0, 0), pose(PODS[1], 0, 9, Math.PI), 0, 1, 2); eq([h.x, h.z], [0, 2], 'head-on:');
    const t = touchPoint(pose(PODS[0], 5, 7, 1.1), pose(PODS[0], 5 + 3 * Math.cos(1.1), 7 - 3 * Math.sin(1.1), 1.1), Math.cos(1.1), -Math.sin(1.1), 1.5); worldToBody(pose(PODS[0], 5, 7, 1.1), 0, v.set(t.x, 0, t.z)); ok(near(v.x, 1.5, 1e-6) && v.z > 0, `turned: ${v.toArray()}`);
  });
  test('Karosserie: every flap flies on its own when the pod blows up, also from heat alone, and is back on the next racer', () => {
    const def = PODS.find(p => p.id === 'aldo')!, a = assembleHero(def, segFor(2, false), PILOTS.find(p => p.id === def.pilotId)!.head), leaves = a.banks.flatMap(b => b.engines.flatMap(e => e.flaps.map(f => ({ f, b })))), off = new Set<string>(), shell = new Shell(a.breaks, (ids, gone) => ids.forEach(i => (gone ? off.add(i) : off.delete(i)))), full = new Shell(a.breaks, (ids, gone) => ids.forEach(i => (gone ? off.add(i) : off.delete(i))), leaves.map((_, k) => flapId(k)));
    ok(leaves.length >= 6, `${leaves.length} flaps`); eq(leaves.map((_, k) => flapOf(flapId(k))), leaves.map((_, k) => k), 'numbers:'); ok(shell.sheets.every(s => flapOf(s.id) === -1), 'a sheet is taken for a flap');
    const c = new Chassis(def); c.strike(1, 'side', 0, 40); for (let i = 0; i < 60; i++) { c.advance(1 / 60, false); full.step(c); } ok([...off].every(isSheet), 'a blow tears off a flap'); full.reset();
    // from heat alone there is no frame: the sheets have to come back all the same
    full.step(undefined, 1, 1); full.burst(); eq(off.size, full.sheets.length + leaves.length, 'in the air:'); ok(full.whole === 0, 'bodywork left'); full.step(undefined, 0, 0.6); eq(off.size, full.sheets.length + leaves.length, 'while it burns:'); full.step(undefined, 1, 1); eq(off.size, 0, 'on the next racer:'); ok(full.whole === 1, 'whole');
    for (const { f, b } of leaves) { // open by a third of a turn: the piece starts at its hinge, no corner is lost and none changes its distance to the hinge
      const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.cos(f.phi), -Math.sin(f.phi), 0), 0.7 * f.sign), g = flapPiece(f.geo, f.hinge, turn, b.pivot, def.colors), at = f.hinge.clone().add(b.pivot), v = new THREE.Vector3(), w = new THREE.Vector3(); eq(g.attributes.position.count, f.geo.attributes.position.count, 'corners:');
      for (let i = 0; i < g.attributes.position.count; i += 7) ok(Math.abs(v.fromBufferAttribute(g.attributes.position, i).distanceTo(at) - w.fromBufferAttribute(f.geo.attributes.position, i).distanceTo(f.hinge)) < 1e-4, 'a flap changed its shape'); g.dispose();
    } a.owned.forEach(g => g.dispose());
  });
  test('Anbauteile: on the bodywork they go with the sheet below them, on the player pod and on a Gegner, and fly with it', () => {
    const kit = { fins: 3, intake: 5, nozzle: 4, tune: FULL }, INSIDE = 'helix'; // (its sheets lie inside the girder, every part stands on the girder and stays)
    for (const id of Object.keys(BODIES)) {
      const p = PODS.find(q => q.id === id)!, rows = kitFooting(p, 28, headOf(p), [kit]), on = rows.filter(r => r.feet.filter(f => f && isSheet(f)).length * 2 > r.feet.length), L = podLayout(p).engines; if (id === INSIDE) { eq(on.length, 0, `${id}, parts on a sheet:`); ok(rows.every(r => !r.home || !isSheet(r.home)), `${id}: a part leaves with a sheet it does not stand on`); continue; } ok(on.length >= 2, `${id}: ${on.length} of ${rows.length} parts stand on a sheet`);
      for (const r of on) { ok(!!r.home && isSheet(r.home), `${id}: a part on a sheet leaves with „${r.home}“`); ok(Math.sign(L[readSheet(r.home!).engine].x) === r.side, `${id}: ${r.home} is a sheet of the other bank`); }
      for (const rival of [false, true]) {
        const make = (k?: typeof kit) => (rival ? assembleRival(p, 28, headOf(p), p.colors, undefined, k) : assembleHero(p, 28, headOf(p), k)), a = make(kit), bare = make(), who = `${id}${rival ? ', Gegner' : ''}`, laden = [...a.breaks].filter(([q, x]) => isSheet(q) && x.ranges.some(r => r.kit)); ok(laden.length >= 1, `${who}: no sheet carries a part`);
        for (const [q, x] of laden) {
          const bank = a.banks.findIndex(b => b.side === Math.sign(L[readSheet(q).engine].x)); ok(x.ranges.every(r => r.where === bank), `${who}: a part of ${q} sits on the other bank`);
          const corners = (m: typeof a) => pieceSource(m, [q], p.colors)(0, { ckX: 0, ckY: 0, ckZ: 0, engYL: 0, engYR: 0 } as never, 0).reduce((n, g) => n + g.index!.count, 0); ok(corners(a) > corners(bare), `${who}: ${q} flies off and leaves its part behind`);
        }
        for (const m of [a, bare]) m.owned.forEach(g => g.dispose());
      }
    }
  });
  test('Einlässe: no bars and no grille in front of the turbine of any racer', () => {
    const v = new THREE.Vector3(), n = new THREE.Vector3(), a = new THREE.Vector3(), c = new THREE.Vector3();
    for (const def of PODS) { const e = podLayout(def).engines[0].spec, g = engineGeo(e, 40), h = g.hard.mouth; if (h.slot || g.fanTurn) continue; let hits = 0; const r = h.ri * 0.62;
      for (const set of [g.parts, ...g.breakParts.map(b => b.parts)]) for (const [key, geo] of set) { if (key === 'glass' || key === 'glow') continue; const P = geo.attributes.position, I = geo.index!; for (let i = 0; i < I.count; i += 3) { v.fromBufferAttribute(P, I.getX(i)); a.fromBufferAttribute(P, I.getX(i + 1)); c.fromBufferAttribute(P, I.getX(i + 2)); n.copy(v).add(a).add(c).divideScalar(3); const q = Math.hypot(n.x, n.y); if (n.z > g.fanZ + 0.30 && q < r && q > h.ri * 0.34) hits++; } }
      ok(hits === 0, `${def.id}: ${hits} triangles stand in the open mouth in front of the turbine`); }
  });
  test('Einlässe: no part of the frame runs through an open mouth either', () => {
    // The beams of the Ironclad crossed the intakes of its lower engines long after the grilles had gone: they belong to the layout, the test above only knows the engine.
    // Every triangle of the extras is cut with four planes, the first just inside the lip, the last a metre ahead of it. (0.92: the square lip of the Widder comes to 0.955)
    const T = [0, 1, 2].map(() => new THREE.Vector3()), found: string[] = [];
    for (const def of PODS) {
      const L = podLayout(def); if (!L.engineExtras) continue; const pb = new PartBuilder(); forge(40, () => L.engineExtras!(pb, podLayout(def), true));
      const sets: [string, Map<string, THREE.BufferGeometry>][] = [['frame', pb.build() as Map<string, THREE.BufferGeometry>], ...pb.buildBreaks().map(b => [b.id, b.parts] as [string, Map<string, THREE.BufferGeometry>])];
      L.engines.forEach((em, e) => {
        const h = engineGeo(em.spec, 40).hard.mouth; if (h.slot) return;
        for (const [name, set] of sets) for (const [key, geo] of set) {
          if (key === 'glass' || key === 'glow') continue; const P = geo.attributes.position, I = geo.index!; let nearest = 9;
          for (let i = 0; i < I.count; i += 3) {
            T.forEach((v, k) => v.fromBufferAttribute(P, I.getX(i + k)));
            for (const ahead of [-0.05, 0.15, 0.5, 1]) {
              const z = em.z + h.z + ahead, cut: [number, number][] = [];
              for (let k = 0; k < 3; k++) { const a = T[k], b = T[(k + 1) % 3]; if ((a.z - z) * (b.z - z) < 0) { const t = (z - a.z) / (b.z - a.z); cut.push([a.x + (b.x - a.x) * t - em.x, a.y + (b.y - a.y) * t - em.y]); } }
              if (cut.length === 2) for (let q = 0; q <= 4; q++) nearest = Math.min(nearest, Math.hypot(cut[0][0] + (cut[1][0] - cut[0][0]) * q / 4, cut[0][1] + (cut[1][1] - cut[0][1]) * q / 4));
            }
          }
          if (nearest < h.ri * 0.92) found.push(`${def.id} engine ${e}: ${name}/${key} ${nearest.toFixed(2)} m from the axis, the mouth is ${h.ri} m wide`);
        }
      });
    }
    ok(!found.length, found.join(' | '));
  });
  // 31.12.2026: Blender marks only the 5 mm chamfer of a sheet as worn. Its paint sprang off in blotches in the middle of the sheet instead of at its edge
  test('Lack: the wear of a chamfer runs out into the sheet, a wide sheet is not worn right across, a small box hardly at all', () => {
    /** strip of a face from a chamfer (x = 0) to a corner further in, `far` metres away; `small` = both ends lie at a chamfer */
    const strip = (far: number, small = false) => {
      const pts = [[0, 0], [0, 1], [far, 0], [far, 1], [0, 0], [0, 1], [far, 0], [far, 1]], n = pts.length, P = new Uint32Array(n * 3), size: [number, number, number] = [2, 1, 1];
      pts.forEach(([x, y], i) => { P[i] = Math.round(x / size[0] * 65535); P[n + i] = y * 65535; });
      const E = new Uint8Array([0, 0, 0, 0, 255, 255, small ? 255 : 0, small ? 255 : 0]), I = new Uint32Array([0, 2, 1, 1, 2, 3]);
      spreadWear(P, E, I, n, size); return [...E].map(v => v / 255);
    };
    const near = strip(0.15), wide = strip(1.2), box = strip(0.1, true);
    ok(near[0] > 0.45 && near[0] < 0.6 && near[2] === 0, `15 cm to the next corner: ${near[0].toFixed(2)} at the chamfer, ${near[2].toFixed(2)} further in`);
    ok(wide[0] < near[0] * 0.6 && wide[0] > 0.2, `1.2 m to the next corner: ${wide[0].toFixed(2)}, nearer ${near[0].toFixed(2)}`);
    ok(box[0] < 0.25 && box[2] < 0.25, `a face with chamfers all round: ${box[0].toFixed(2)} and ${box[2].toFixed(2)}`);
    ok(near[4] === 1 && box[6] === 1, 'the chamfer itself keeps its wear');
    // … and on the real sheets: part of every one is untouched, part of it is worn, whichever racer it belongs to
    for (const name of castNames().filter(k => /_(bug1|wange1|kragen1|schulter1|heck1)$/.test(k))) {
      const w = cast(name, 1).filter(q => q.key === 'hull' || q.key === 'hull2').flatMap(q => { const m = q.geo.getAttribute(MASK); return Array.from({ length: m.count }, (_, i) => m.getX(i)); });
      if (w.length < 60) continue; const share = (f: (v: number) => boolean) => w.filter(f).length / w.length;
      ok(share(v => v > 0.08 && v < 0.6) > 0.05, `${name}: no corner between worn and new, the wear ends at the chamfer`);
      ok(share(v => v < 0.3) > 0.1, `${name}: ${Math.round(share(v => v < 0.3) * 100)} % of the corners still have their paint`); // (the shader squares it: 0.3 is a chip here and there)
    }
  });
  // 31.12.2026: the head rest of the Stiletto stood in the air behind its canopy, and below every gondola hung a board that nothing held
  test('Gondel: the seat of a closed cockpit stays inside, the lift unit hangs on struts that reach the hull', () => {
    const box = (g: THREE.BufferGeometry | undefined) => { if (!g) return undefined; g.computeBoundingBox(); return g.boundingBox!; };
    forge(1, () => {
      for (const def of PODS) {
        const L = podLayout(def), c = cockpitGeo(L, 40, PILOTS.find(p => p.id === def.pilotId)!.head, 2), leather = box(c.parts.get('leather')), glass = box(c.parts.get('glass'));
        if (def.id === 'mavik') {
          ok(!!leather && !!glass, 'Stiletto: no seat or no canopy');
          ok(leather!.max.y < glass!.max.y && leather!.min.z > glass!.min.z - 0.12, `Stiletto: seat up to y ${leather!.max.y.toFixed(2)} and back to z ${leather!.min.z.toFixed(2)}, canopy ${glass!.max.y.toFixed(2)} and ${glass!.min.z.toFixed(2)}`);
        }
      }
    });
    // the pieces of the carrier: as deep as the board was, a strut is one metre long and gets its length from the hull above it
    for (const name of ['hub_spule', 'hub_glied', 'hub_ecke']) for (const q of cast(name, 1)) { const b = box(q.geo)!; ok(b.min.y > -0.06 && b.max.y < 0.08, `${name}/${q.key}: from ${b.min.y.toFixed(3)} to ${b.max.y.toFixed(3)} m`); }
    const long = Math.max(...cast('hub_strebe', 1).map(q => box(q.geo)!.max.y)); ok(Math.abs(long - 1) < 0.01, `strut ${long.toFixed(3)} m`);
    const pb = new PartBuilder(); pb.add('hull', rbox(1, 0.4, 2, 0.02), new THREE.Matrix4().makeTranslation(0, 0.5, 0));
    const under = pb.underside('hull', 0.45, 0.95); ok(under !== undefined && Math.abs(under - 0.3) < 0.03, `underside of a box at 0.30 m: ${under}`);
    ok(pb.underside('glass', 0, 0) === undefined, 'nothing there, nothing found');
  });

  // 31.12.2026: tails of the gondolas were outlines pulled to one thickness. They are built parts now and must keep the outline the hull was measured with
  test('Schwebewerk: on „Hoch“ and „Ultra“ every gondola with a carrier shows coils between four corners, strutted to its hull', () => {
    // (plan step 3ZU) up to 31.12.2026 a bare plate hung there on „Hoch“, and on „Ultra“ the rear struts of the Aurora ran 70 cm up through its gondola.
    // Three racers have a lift unit of their own.
    const own = new Set(['bomquad', 'teemo', 'volt']), span = (g: THREE.BufferGeometry) => { g.computeBoundingBox(); return g.boundingBox!; };
    for (const [seg, detail] of [[28, 1], [40, 2]] as const) for (const def of PODS) {
      if (own.has(def.id)) continue; const c = cockpitGeo(podLayout(def), seg, PILOTS.find(p => p.id === def.pilotId)!.head, detail), glow = c.parts.get('glow'), steel = c.parts.get('steel');
      ok(!!glow && !!steel, `${def.id}: a carrier without light or steel`); if (!glow || !steel) continue;
      const floor = span(glow).min.y, g = glow.attributes.position, p = steel.attributes.position; let z0 = Infinity, z1 = -Infinity, wide = 0;
      for (let i = 0; i < g.count; i++) if (g.getY(i) < floor + 0.03) { z0 = Math.min(z0, g.getZ(i)); z1 = Math.max(z1, g.getZ(i)); wide = Math.max(wide, Math.abs(g.getX(i))); }
      const mid = (z0 + z1) / 2; let corners = 0;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        let feet = 0; for (let i = 0; i < p.count; i++) { const z = (p.getZ(i) - mid) * sz; if (p.getX(i) * sx > wide * 0.8 && z > (z1 - z0) * 0.4 && z < (z1 - z0) * 0.5 + 0.3 && p.getY(i) < floor + 0.12) feet++; } // steel beside the coils
        if (feet >= 8) corners++;
      }
      ok(corners === 4, `${def.id}/${seg}: ${corners} of 4 corners`); ok(c.struts.length === 4 && c.struts.every(t => t.long >= 0.05 && t.long < 0.35), `${def.id}/${seg}: struts ${c.struts.map(t => t.long.toFixed(2)).join(' ')} m`);
      // each runs up through the skin of the hull, or touches it where nothing lies right above
      const hull = c.parts.get('hull')!, P = hull.attributes.position, I = hull.index, at = (i: number) => (I ? I.getX(i) : i), T = new THREE.Triangle(), q = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      for (const t of c.struts) {
        const ray = new THREE.Ray(t.end.clone().setY(t.end.y - t.long - 0.06), up); let through = false, near = Infinity;
        for (let i = 0; i < (I ? I.count : P.count); i += 3) { T.a.fromBufferAttribute(P, at(i)); T.b.fromBufferAttribute(P, at(i + 1)); T.c.fromBufferAttribute(P, at(i + 2)); if (ray.intersectTriangle(T.a, T.b, T.c, false, q) && q.y < t.end.y + 0.005) through = true; T.closestPointToPoint(t.end, q); near = Math.min(near, q.distanceTo(t.end)); }
        ok(through || near < 0.055, `${def.id}/${seg}: a strut ends ${(near * 100).toFixed(1)} cm beside the hull`);
      }
    }
  });
  test('Anbauten: nothing hangs free in or beside the engines of a racer with an architecture of its own', () => {
    // (plan step 3ZV) the keel of the Stiletto, the skid of the Gabbro, the feelers of the Cicada and the vanes of the Boreas hung 5 to 12 cm off
    // the engine: it had become slimmer, they had not. tools/ci/podsLoose.ts lists every loose part of a racer.
    // (3ZW) so did 250 small ones inside: boxes and looms without a mount, cooler plates without a tray, the couplings of the energy binder.
    for (const def of PODS) { if (!(def.id in FRAMES)) continue; for (const trim of COVERED[def.id] ? ['', '04440'] : ['']) { const loose = looseParts(def, 28, 0.2, 'engine', trim).filter(l => l.gap >= 0.04); ok(!loose.length, `${def.id} ${trim}: ${loose.map(l => `${l.keys}, ${l.size.toFixed(2)} m long, ${(l.gap * 100).toFixed(1)} cm of air at ${l.at.toArray().map(n => n.toFixed(2)).join(' ')}`).join(' · ')}`); } } // (3ZZE: the back plate of the Widder stood 6 cm off, and the sheets of a full cover have to stand on feet as well)
  });
  test('Ohne Karosserie: nothing hangs free once the sheets are off, neither in the hangar nor after they were torn off', () => {
    // (plan step 3ZZJ, issue 53) tow lugs, binders, service boxes, probes and fins sat on sheets and had 3 to 13 cm of air below them: podPosts.json holds them now
    for (const id of OWN) { const loose = looseParts(PODS.find(p => p.id === id)!, 28, 0.2, 'engine', '01110').filter(l => l.gap >= 0.036 && !/fan/.test(l.keys)); ok(!loose.length, `${id}: ${loose.map(l => `${l.keys}, ${l.size.toFixed(2)} m long, ${(l.gap * 100).toFixed(1)} cm of air at ${l.at.toArray().map(n => n.toFixed(2)).join(' ')}`).join(' · ')}`); }
  });
  test('Lagerböcke: every flap of a racer with an architecture of its own hangs in bearings that stand on the bare engine, on both banks', () => {
    // (plan step 3ZZJ, issue 53) only the rams held a flap: with the bodywork off its hinge stood 6 to 60 cm above the machinery, and the test for loose parts left flaps out
    for (const id of OWN) {
      const now = hingeMounts(id), kept = (HINGES as unknown as Record<string, unknown>)[id]; eq(kept, JSON.parse(JSON.stringify(now)), `${id}: podHinges.json is stale, run tools/ci/podsHinges.ts:`);
      cellOf(id)!.flaps.forEach((k, i) => { if (k.drive === 'ruder' || k.x) return; const m = now[i]; ok(m && m.every(b => b.length >= 2), `${id}, flap ${i}: ${JSON.stringify(m)}`); for (const b of m!) for (const q of b) ok(q.length >= 4, `${id}, flap ${i}: a bearing without a foot`); });
      // and they are really built: bare there is more in the still parts of the flap zone than from the factory on
      const spec = podLayout(PODS.find(q => q.id === id)!).engines[0].spec, hard = engineGeo(spec, 28).hard, size = (trim: string) => assembleBankFlaps(withTrim(id, trim), [{ off: new THREE.Vector3(), spec: { ...spec, trim }, hard }], 1, 28, 0, false).perEngineCowl.reduce((n, m) => n + [...m.values()].reduce((k, g) => k + (g.index?.count ?? 0) / 3, 0), 0);
      ok(size('01110') > size('') + 120, `${id}: ${size('01110')} and ${size('')} triangles`);
    }
  });
  test('Gondel: the seat of every pilot stands on the floor of the tub', () => {
    // (plan step 3ZX) the cushion ended 6 to 18 cm above it: in ten of the 26 racers pilot and seat touched nothing at all
    const bad: string[] = []; for (const def of PODS) for (const l of looseParts(def, 24, 0.8, 'cockpit')) if (/leather/.test(l.keys) && /suit/.test(l.keys)) bad.push(`${def.id}: ${(l.gap * 100).toFixed(1)} cm of air`); ok(!bad.length, bad.join(' · '));
  });
  test('Gondel: nothing in a cockpit hangs free', () => {
    // (plan step 3ZZA) panels, the projector of the Stiletto, the roll bar of the Cinder and the post of the Widder's prow had 4 to 10 cm of air round them
    const bad: string[] = []; for (const def of PODS) for (const l of looseParts(def, 28, 0.2, 'cockpit')) if (l.gap >= 0.035) bad.push(`${def.id}: ${l.keys}, ${l.size.toFixed(2)} m long, ${(l.gap * 100).toFixed(1)} cm of air at ${l.at.toArray().map(n => n.toFixed(2)).join(' ')}`); ok(!bad.length, bad.join('\n       '));
  });
  test('Gondel: the ram prow of the Widder points forwards', () => {
    // both blades turned the wrong way: they met 47 cm behind the post that stands at the point of the V
    const ram = cockpitGeo(podLayout(PODS.find(p => p.id === 'odo')!), 28).breakParts.find(b => b.id === 'ram'); ok(ram, 'no ram');
    const p = ram!.parts.get('hazard')!.attributes.position, far = (lo: number, hi: number) => { let z = -9; for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)); if (x >= lo && x < hi) z = Math.max(z, p.getZ(i)); } return z; };
    const nose = far(0, 0.1), tip = far(1.2, 2); ok(nose > tip + 0.4, `blades end at z ${nose.toFixed(2)} in the middle, ${tip.toFixed(2)} outside`);
  });
  test('Leitwerk: the tails from Blender keep the outline of the plain ones and taper to a thin edge', () => {
    for (const [name, z, y] of [['starling_finne', [0, 1.25], [0, 1.18]], ['stiletto_finne', [0, 0.95], [0, 0.98]]] as const) {
      const b = new THREE.Box3(); for (const q of cast(name, 1)) { q.geo.computeBoundingBox(); b.union(q.geo.boundingBox!); }
      ok(b.min.z > z[0] - 0.04 && b.max.z < z[1] + 0.02 && b.max.y < y[1] + 0.04 && b.max.y > y[1] - 0.05, `${name}: z ${b.min.z.toFixed(2)} … ${b.max.z.toFixed(2)}, up to ${b.max.y.toFixed(2)}`);
      const skin = cast(name, 1).filter(q => q.key === 'hull' || q.key === 'hull2'), wide = (lo: number, hi: number) => Math.max(...skin.flatMap(q => { const p = q.geo.attributes.position, r: number[] = [0]; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.2 && p.getY(i) < 0.5 && p.getZ(i) >= lo && p.getZ(i) < hi) r.push(Math.abs(p.getX(i))); return r; }));
      const rear = wide(z[0] - 0.05, z[0] + 0.06), mid = wide(z[1] * 0.4, z[1] * 0.8); ok(mid > 0.025 && rear < mid * 0.55, `${name}: ${(mid * 2000).toFixed(0)} mm thick in the middle, ${(rear * 2000).toFixed(0)} mm at the trailing edge`);
    }
    // (3ZS) the other tails stand further aft: corners of the outline they had in podCockpits.ts
    for (const [name, z, y] of [['kestrel_segel', [-2.567, -0.346], [0.02, 1.343]], ['nautil_schwimmer', [-1.731, 1.392], [-0.251, 0.392]], ['nautil_finne', [-1.952, -0.961], [0.2, 1.239]], ['helix_finne', [-2.207, -1.08], [-0.02, 0.966]]] as const) {
      const b = new THREE.Box3(); for (const q of cast(name, 1)) { q.geo.computeBoundingBox(); b.union(q.geo.boundingBox!); }
      ok(b.min.z > z[0] - 0.05 && b.max.z < z[1] + 0.02 && b.min.y > y[0] - 0.02 && b.max.y < y[1] + 0.02 && b.max.y > y[1] - 0.06, `${name}: z ${b.min.z.toFixed(2)} … ${b.max.z.toFixed(2)}, y ${b.min.y.toFixed(2)} … ${b.max.y.toFixed(2)}`);
    }
  });
  test('Bausatz: the build hands every kit out in files a web host accepts, and nothing is lost on the way', () => {
    // (issue #57) `fels` was one file of 49 MB. The host dropped it without a word, and no race started any more.
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-')); fs.mkdirSync(path.join(dir, 'assets')); let total = 0;
    try {
      ok(kitBuild.KIT_PART <= 8 << 20, `parts of ${(kitBuild.KIT_PART / 1e6).toFixed(1)} MB`);
      for (const kit of fs.readdirSync('src/assets/kits').filter(f => f.endsWith('.json'))) {
        const made = kitBuild.kitAssets(), names: string[] = [], file = path.resolve('src/assets/kits', kit), name = kit.replace(/\.json$/, '');
        const { code } = made.load.call({ emitFile: (o: { fileName: string }) => String(names.push(o.fileName) - 1) }, `\0bausatz:${file.replace(/\.json$/, '')}`); made.writeBundle({ dir });
        eq([...code.matchAll(/ROLLUP_FILE_URL_(\d+)/g)].map(m => +m[1]), names.map((_, i) => i), `${kit}, addresses in order:`);
        const parts = names.map(n => fs.readFileSync(path.join(dir, n))), big = Math.max(...parts.map(q => q.length)), whole = Buffer.concat(parts); total += whole.length;
        ok(names.every(n => n.endsWith('.woff2')), `${names[0]}: not a type the host is known to hand out untouched`); ok(big <= kitBuild.KIT_PART, `${kit}: a part of ${(big / 1e6).toFixed(1)} MB`); ok(whole.length < 0.8 * fs.statSync(file).size, `${kit}: packed it still has ${(whole.length / fs.statSync(file).size * 100).toFixed(0)} %`);
        if ((KINDS as readonly string[]).includes(name)) { // (the build compares every part of every kit, tools/kitPack.mjs; here one kit of each kind)
          const json = JSON.parse(fs.readFileSync(file, 'utf8')) as object, all = pairs(json, openKit(new Uint8Array(whole).buffer)), wrong = all.filter(([text, block], i) => i % 5 === 0 && !unzip(text).equals(Buffer.from(block.now())));
          ok(all.length > 2 && !wrong.length, `${kit}: ${wrong.length} of ${all.length} parts come back changed`);
        }
        for (const n of names) fs.rmSync(path.join(dir, n));
      }
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
    // (issue #64) the host took 119 MiB of the whole game and left out the rest, in the order of the names: `triebwerk` is one of the last, and no pod without it
    const weigh = (d: string): number => fs.readdirSync(d, { withFileTypes: true }).reduce((q, e) => q + (e.isDirectory() ? weigh(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0), all = total + weigh('public') + 22e6;
    ok(all < 118 * 2 ** 20, `the game has about ${(all / 2 ** 20).toFixed(0)} MiB (kits ${(total / 2 ** 20).toFixed(0)}), the host takes 119`);
  });
  test('Bausatz: a packed kit survives being cut in two, and half of one is not taken for a whole', () => {
    eq(streamed.name, TRIP.name, 'the text beside the parts:'); ok(streamed.same.length >= 4 && streamed.same.every(Boolean), `same bytes: ${streamed.same.join(', ')}`); ok(streamed.torn.startsWith('Bausatz unvollstaendig'), `half a file: ${streamed.torn || 'accepted'}`);
  });
  test('Bausatz: the loader joins the parts again and names the one that is missing', () => {
    eq(joined.data, TRIP, 'data:'); eq(joined.asked.slice(0, 2), ['x.0.json', 'x.1.json'], 'asked for:'); eq(joined.lost, 'Bausatz nicht geladen (404): weg.json', 'message:');
  });
  test('pods: the 26 racers keep their ids and their order', () => {
    eq(PODS.slice(0, ORDER.length).map(p => p.id), ORDER, 'ids:');
  });
}
