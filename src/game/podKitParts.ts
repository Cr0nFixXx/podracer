// Tuning-Teile and Style-Teile: extra parts that grow on the hard points of an engine (EngineGeo.hard, podParts.ts).
// They are added to the engine's material buckets and never replace base geometry; the physics shapes do not change (look only).
//   Tuning-Teil = follows a tuning value: tier 0 (step 0–1) nothing · tier 1 (step 2–3) the small part · tier 2 (step 4–5) the big one
//   Style-Teil  = free choice per slot: fins / intake / nozzle, 0 (Werk) .. 11 (podStyleParts.ts). The fourth slot, the canopy tint, is a glass material.
// Plan step 3L (2026-12-27): every part shows what it does (injectors and boost bottles, compressor, radiator, rudders on rams, repulsor keel, tool arm),
// stands on flanges with bolts and comes as a set of its own with its feet, so the assembly can let it break off with the sheet it stands on.
// Geometry only – no materials, no three/webgpu, no DOM (this file is bundled into the node CI).
import * as THREE from 'three';
import { isCell } from './podCells';
import { trimKey, type Trim } from './podTrim';
import { STAT_KEYS, type StatKey } from './data';
import { PartBuilder, M4, cyl, extrude, heatAlong, lathe, loft, prof, radial, rbox, sphere, torus, tube, type MatKey, type Section } from './podKit';
import { engineGeo, type EngineSpec, type FlapGeo } from './podParts';
import { tuneAirbrakeFlaps } from './podFlaps';
import { MASK, aim, bend, forge, forgeLevel, heatMask, plate, sweep } from './forge';
import { Bench, V, type Fit, type P2, type Seat, type Step, type Tag } from './podKitForge';
import { styleParts } from './podStyleParts';
import { findRoom, type Sweep } from './podKeepOut';

export interface KitSpec { fins: number; intake: number; nozzle: number; /** tier 0..2 per tuning value */ tune: Record<StatKey, number>;
  /** sheets and flaps of the engines (podTrim.ts) */ trim?: string;
  /** paint of the add-on parts: 0 Werk (bare metal) · 1 first colour · 2 second colour · 3 the own colour (`PodCustom.partColor`) */ paint?: number }
export const NO_TUNE = Object.freeze(Object.fromEntries(STAT_KEYS.map(k => [k, 0]))) as Record<StatKey, number>;
export const NO_KIT: KitSpec = { fins: 0, intake: 0, nozzle: 0, tune: NO_TUNE, paint: 0 };
/** Tuning steps (0..5) → part tiers (0..2). */
export function tuneTiers(tuning?: Partial<Record<StatKey, number>>): Record<StatKey, number> {
  return Object.fromEntries(STAT_KEYS.map(k => { const s = tuning?.[k] ?? 0; return [k, s >= 4 ? 2 : s >= 2 ? 1 : 0]; })) as Record<StatKey, number>;
}
// Retain the short preview id for older fits; 1/11/0 and 11/1/0 must never share a mesh.
export function styleKey(k?: Partial<Pick<KitSpec, 'fins' | 'intake' | 'nozzle'>>) {
  const ids = [k?.fins ?? 0, k?.intake ?? 0, k?.nozzle ?? 0];
  return ids.join(ids.some(v => v >= 10) ? ':' : '');
}
/** Everything the preview in the hangar has to rebuild for. Look, sheets and flaps were missing until 31.12.2026 (issue 32): the first change still showed, because the pod
 *  stopped being a factory one, every further one only after a detour over „Werk“. */
export const lookKey = (podId: string, kit: (Partial<Pick<KitSpec, 'fins' | 'intake' | 'nozzle' | 'paint'>> & Trim & { canopy?: number; spinner?: number }) | undefined, tiers: Partial<Record<StatKey, number>>, partColor?: string) =>
  `${podId}|${styleKey(kit)}|${STAT_KEYS.map(k => tiers[k] ?? 0).join('')}|${kit?.canopy ?? 0}${kit?.spinner ? `|hub ${kit.spinner}` : ''}${kit?.paint ? `|paint ${kit.paint}${kit.paint === 3 ? ' ' + (partColor ?? '') : ''}` : ''}${trimKey(kit) ? `|trim ${trimKey(kit)}` : ''}`;
export const kitKey = (k: KitSpec) => `${styleKey(k)}|${STAT_KEYS.map(s => k.tune[s] ?? 0).join('')}|${k.paint ?? 0}`;
export const isWerk = (k: KitSpec) => !k.fins && !k.intake && !k.nozzle && STAT_KEYS.every(s => !k.tune[s]); // (paint alone is no part)

/** One add-on part: its geometry per material bucket (engine space), where its feet stand and how it breaks. */
export interface KitSet { seats: Seat[]; /** side of the engine it sits on, 0 = both or the middle */ flank: -1 | 0 | 1; /** damage step it goes with on the pod's outer flank */ step?: Step; parts: Map<MatKey, THREE.BufferGeometry> }
/** The kit of one engine and the engine's air-brake flaps with the kit applied. */
export interface EngineKit { sets: KitSet[]; flaps: FlapGeo[]; /** all sets as one geometry per bucket (merged on first use) */ readonly parts: Map<MatKey, THREE.BufferGeometry> }
class Kit implements EngineKit {
  private all?: Map<MatKey, THREE.BufferGeometry>;
  constructor(readonly sets: KitSet[], readonly flaps: FlapGeo[]) {}
  get parts() {
    if (!this.all) { const pb = new PartBuilder(); for (const s of this.sets) for (const [k, g] of s.parts) pb.add(k, g.clone()); this.all = pb.build(); }
    return this.all;
  }
}

const HALF = Math.PI / 2;
const SEC: Tag = [0, 0, 3]; // solid secondary paint
/** paint modes of the hull material (aLiv.z): the first colour, the second colour, the own colour of the add-on parts */
const PAINT_MODES: (Tag | null)[] = [null, [0, 0, 0], SEC, [0, 0, 4]];
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** outline [z, y] of a swept wing on y = 0: root chord `cr` running towards -z from z = 0, tip chord `ct` at height `span`, leading edge swept back by `sweep` */
export const wingPts = (cr: number, ct: number, span: number, sweep: number): P2[] => [[0, 0], [-cr, 0], [-sweep - ct, span], [-sweep, span]];

/** Temper colours of an add-on part near the nozzle: straw and blue, not the burnt black of the petals. */
function temper(g: THREE.BufferGeometry, z0: number, reach: number) { heatMask(g, z0, reach); const m = g.attributes[MASK]; for (let i = 0; i < m.count; i++) m.setZ(i, m.getZ(i) * 0.5); }

const cache = new Map<string, EngineKit>();
/** A player can cycle through hundreds of outfits. Assemblies own their merged geometry, not these templates. */
function keep(key: string, made: EngineKit) { if (cache.size >= 160) cache.delete(cache.keys().next().value!); cache.set(key, made); }

/** Detail of the parts from „Ultra“ on: 2 everything · 1 without bolts and small hardware · 0 plain housings. A pod has one triangle budget: six engines, or
 *  the finest factory model (Cinder), leave less of it for add-on parts. */
export type KitGrade = 0 | 1 | 2;
/** (a remade cell brings its own detail, so its add-on parts are one step plainer) */
export const kitGrade = (id: string, engines: number): KitGrade => (isCell(id) ? (engines > 2 ? 0 : 1) : engines > 4 ? 0 : engines > 2 || id === 'cinder' ? 1 : 2);
/** `sweep`: where the flaps of this very engine swing. Without it every part stands at its first choice. */
export function engineKit(spec: EngineSpec, seg: number, kit: KitSpec, grade: KitGrade = 2, sweep?: Sweep): EngineKit {
  const eg = engineGeo(spec, seg);
  if (isWerk(kit)) return new Kit([], eg.flaps);
  const base = `${spec.L}|${spec.R}|${spec.style}|${spec.bands}|${spec.blades}|${spec.spike}|${spec.fins}|${seg}|${spec.trim ?? ''}|${grade}|${sweep?.key ?? ''}`, key = `${base}|${kitKey(kit)}`;
  const hit = cache.get(key); if (hit) return hit;
  // tuning and every Style-Teil are kept by themselves: a click in the hangar builds the part that changes, not the whole outfit
  const pieces: KitSpec[] = [{ ...NO_KIT, tune: kit.tune, paint: kit.paint }, ...(['fins', 'intake', 'nozzle'] as const).filter(k => kit[k]).map(k => ({ ...NO_KIT, [k]: kit[k], paint: kit.paint }))];
  if (pieces.length === 1 || (pieces.length === 2 && isWerk(pieces[0]))) { const made = forge(seg, () => makeKit(eg, spec, seg, kit, grade, sweep)); keep(key, made); return made; }
  const parts = pieces.filter(k => !isWerk(k)).map(k => engineKit(spec, seg, k, grade, sweep)), made = new Kit(parts.flatMap(p => p.sets), parts.find(p => p.flaps !== eg.flaps)?.flaps ?? eg.flaps);
  keep(key, made); return made;
}
function makeKit(eg: ReturnType<typeof engineGeo>, spec: EngineSpec, seg: number, kit: KitSpec, grade: KitGrade, sweep?: Sweep): EngineKit {
  const hp = eg.hard, bd = hp.body, hi = seg >= 24, ul = forgeLevel() > 0 && grade > 0, rich = ul && grade === 2;
  const pb = new PartBuilder(), len = bd.zB - bd.zA, s = clamp(bd.r, 0.45, 1.3); // `s`: add-on parts follow the engine size
  // Paint of the add-on parts (2026-11-25, user: "Tuning-Teile auch lackierbar machen"). Ex works a part's SHELL is bare metal and
  // only canards, armour plates and fins carry paint (the second colour). With `kit.paint` every shell goes into the hull bucket
  // in the chosen colour; ribs, pipes, hinges, grilles and lights stay what they are.
  const PAINT = PAINT_MODES[kit.paint ?? 0] ?? null, LIV = PAINT ?? SEC;
  /** the paint mode of every vertex of `g` (a lathe brings a mode of its own; a box gets it from `pb.add`) */
  const inPaint = (g: THREE.BufferGeometry) => { const a = PAINT && g.attributes.aLiv; if (a) for (let i = 0; i < a.count; i++) a.setZ(i, PAINT![2]); return g; };
  const shell = (ex: MatKey, g: THREE.BufferGeometry, m?: THREE.Matrix4) => { if (PAINT) pb.add('hull', inPaint(g), m, PAINT); else pb.add(ex, g, m); };
  const P = (a: number, r: number, z: number) => V(Math.sin(a) * r, Math.cos(a) * r, z);
  const notes: { seats: Seat[]; flank: -1 | 0 | 1; step?: Step }[] = [];
  const f: Fit = {
    pb, K: new Bench(pb, ul, rich, hi, shell, LIV), hp, pylon: eg.pylon, L: spec.L, seg: ul && !rich ? Math.min(seg, 26) : seg, s, hi, ul, rich, len, zm: (bd.zA + bd.zB) / 2, flat: bd.slot, W: bd.slot ? bd.slot[0] : 0, LIV, shell, P,
    set: (seats, make, flank = 0, step) => { notes.push({ seats, flank, step }); pb.brk(`${notes.length - 1}`, make); },
    room: (us, du, z0, z1, top, lo, hi, around) => findRoom(sweep, us, du, z0, z1, top, lo, hi, around), out: sweep?.out ?? 1,
    fits: (us, r, half = 0) => us.filter(u => !sweep || (bd.slot ? Math.abs(u) + half : Math.abs(Math.sin(u)) * r + half * Math.abs(Math.cos(u))) <= (u * sweep.out < 0 ? Math.max(hp.sideMax, sweep.inner) : hp.sideMax) + 0.1),
    over: (u, dy, seats, make) => {
      const m = Math.abs(u) < 1e-6 ? undefined : bd.slot ? M4.t(u, dy, 0) : M4.trs(0, 0, 0, 0, 0, -u);
      f.set(m ? seats.map(q => ({ p: q.p.clone().applyMatrix4(m), n: q.n.clone().transformDirection(m) })) : seats, () => mirrored(pb, m, make));
    },
    on: (a, r, z) => ({ p: P(a, r, z), n: P(a, 1, 0) }), at: (x, y, z, up = 1) => ({ p: V(x, y, z), n: V(0, up, 0) }),
    /** a part built standing on y = 0 and pointing +y → onto the body at angle `a` from the top, radius `r`, station `z` */
    onBody: (a, r, z) => M4.trs(Math.sin(a) * r, Math.cos(a) * r, z, 0, 0, -a),
  };
  tuneParts(f, kit.tune);
  styleParts(f, kit, inPaint);
  // ---- Luftbremse: larger primary radial scoops → two-stage radial cascade scoops (12 mm closed gap along N)
  const flaps = kit.tune.airbrake >= 1 ? tuneAirbrakeFlaps(eg.flaps, kit.tune.airbrake) : eg.flaps;
  const sets = pb.buildBreaks().map(b => ({ ...notes[+b.id], parts: b.parts }));
  // kit plates and fins glow by their place along the engine, bare metal tempers near the nozzle like the engine's own
  for (const { parts } of sets) for (const [k, g] of parts) { if (k === 'hull') heatAlong(g, -spec.L / 2, spec.L); if (forgeLevel() && k !== 'glow') temper(g, -spec.L / 2, spec.L * 0.36); }
  if (flaps !== eg.flaps) for (const q of flaps) heatAlong(q.geo, -spec.L / 2, spec.L, q.pivot.z);
  return new Kit(sets, flaps);
}

/** Builds a part somewhere else: every piece of it goes through `m` as well (a mirror, a turn round the engine). */
function mirrored(pb: PartBuilder, m: THREE.Matrix4 | undefined, make: () => void) {
  if (!m) { make(); return; } const add = pb.add; pb.add = function (key, g, at, liv) { return add.call(this, key, g, at ? m.clone().multiply(at) : m, liv); }; try { make(); } finally { pb.add = add; }
}

// ================================================================ Tuning-Teile
function tuneParts(f: Fit, T: Record<StatKey, number>) {
  const { pb, K, hp, s, hi, ul, rich, seg, len, zm, flat, W, LIV, shell, set, on, at, P, onBody, room, over, out, fits } = f, { nozzle: nz, mouth: mo, body: bd } = hp;
  /** skin radius between the nozzle and the barrel */
  const skin = (z: number) => nz.r1 + (bd.r - nz.r1) * clamp((z - nz.z - 0.3) / Math.max(0.2, bd.zA - nz.z - 0.3), 0, 1);

  // ---- Höchstgeschwindigkeit: collar with a fuel rail and injectors → afterburner ribs, second glow ring, two boost bottles with feed lines
  if (T.topSpeed >= 1) {
    const big = T.topSpeed >= 2;
    if (nz.slot) {
      const [w, h] = nz.slot;
      for (const sy of [-1, 1]) set([-0.6, 0, 0.6].map(x => at(x * w, sy * h, nz.z + 0.17, sy)), () => {
        shell('steel', rbox(w * 2 + 0.16, big ? 0.1 : 0.06, 0.26, 0.02), M4.t(0, sy * (h + 0.12), nz.z + 0.17));
        pb.add('copper', ul ? cyl(0.014, 0.014, w * 2 + 0.1, 8).rotateZ(HALF) : rbox(w * 2 + 0.1, 0.025, 0.03, 0.008), M4.t(0, sy * (h + 0.11), nz.z + 0.02));
        if (hi) for (let i = -4; i <= 4; i++) pb.add('steel', cyl(0.013, 0.018, 0.05, 6).rotateX(HALF), M4.t(i * w * 0.22, sy * (h + 0.11), nz.z + 0.02));
        if (big) {
          for (let i = -5; i <= 5; i++) pb.add('dark', rbox(0.03, 0.1, 0.3, 0.008), M4.t(i * w * 0.18, sy * (h + 0.22), nz.z + 0.2));
          pb.add('glow', rbox(w * 1.9, 0.02, 0.02, 0.006), M4.t(0, sy * (h + 0.065), nz.z - 0.012));
        }
      });
      if (big) for (const sd of [-1, 1] as const) { const q = room([sd * w * 0.45], 0.08, nz.z + 0.4, nz.z + 1.1, nz.r1 + 0.14, nz.z + 0.35, nz.z + 1.7); if (q) set([at(q.u, nz.r1, nz.z + 0.75 + q.dz)], () => K.bottle(M4.t(q.u, nz.r1 + 0.08, nz.z + 0.75 + q.dz), 0.05, 0.6), sd, 35); }
    } else {
      const th = big ? 0.07 : 0.035, r0 = nz.r0 + 0.012, r1 = nz.r1 + 0.012, zA = nz.z + 0.03, zB = nz.z + 0.27, rm = (r0 + r1) / 2, zm2 = (zA + zB) / 2;
      set([0.4, 1.97, 3.54, 5.11].map(a => on(a, nz.r1, nz.z + 0.26)), () => {
        shell('steel', lathe(prof(ul ? [[r0, zA, 1], [r0 + th, zA + 0.02, 1], [rm + th, zm2 - 0.035, 1], [rm + th * 0.62, zm2 - 0.025, 1], [rm + th * 0.62, zm2 + 0.025, 1], [rm + th, zm2 + 0.035, 1], [r1 + th, zB - 0.02, 1], [r1, zB, 1]]
          : [[r0, zA, 1], [r0 + th, zA + 0.02], [r1 + th, zB - 0.02], [r1, zB, 1]]), seg, 0)); // follows the tail cone
        pb.add('copper', torus(r0 + th * 0.55, 0.016, 5, seg), M4.t(0, 0, zA - 0.004));
        if (ul) pb.add('steel', radial(() => cyl(0.013, 0.02, 0.05, 6).rotateX(HALF).translate(0, r0 + th * 0.55, zA + 0.006), rich ? 18 : 8));
        if (!big) return;
        pb.add('dark', radial(() => rich ? extrude([[0, 0], [0.21, 0], [0.17, 0.095], [0.05, 0.095]], 0.012, 0.002).rotateY(-HALF).translate(0, rm + th - 0.01, zA + 0.015) : rbox(0.022, 0.1, 0.2, 0.006).translate(0, rm + th + 0.035, zm2), rich ? 18 : ul ? 10 : 14));
        pb.add('glow', torus(r0 + th + 0.012, 0.018, 5, seg), M4.t(0, 0, zA + 0.03));
      });
      if (big) for (const sd of [-1, 1] as const) {
        const l = clamp(0.21 * f.L, 0.55, 1.05), wish = nz.z + 0.36 + l / 2, reach = 0.18 * s + 0.06, q = room([sd * HALF, sd * 1.25, sd * 1.95, sd * 2.25, sd * 0.95], 0.13, wish - l / 2 - 0.16, wish + l / 2 + 0.16, skin(wish) + reach, nz.z + 0.16, nz.z + 1.9); if (!q) continue;
        const zc = wish + q.dz, r = clamp((hp.sideMax - skin(zc + l / 2) - 0.03) / 2, 0.05, 0.09 * s + 0.018), m = onBody(q.u, skin(zc) + r + 0.02, zc).multiply(M4.trs(0, 0, 0, -Math.atan2(skin(zc + l / 2) - skin(zc - l / 2), l)));
        set([on(q.u, skin(zc - l * 0.26), zc - l * 0.26), on(q.u, skin(zc + l * 0.26), zc + l * 0.26)], () => {
          K.bottle(m, r, l);
          K.line([V(0, 0, l / 2 + r * 0.5), V(0, -r * 0.2, l / 2 + r * 1.3), V(r * 1.45, -r * 0.7, l / 2 + r * 0.4), V(r * 1.45, -r * 0.8, -l / 2 + 0.02), V(r * 0.7, -r * 0.6, -l / 2 - 0.12)], 0.009 * s + 0.004, 'copper', m);
        }, sd, 35);
      }
    }
  }
  // ---- Beschleunigung: ram scoops on the intake rim → two compressor snails with pressure pipes into the barrel
  if (T.accel >= 1) {
    const big = T.accel >= 2;
    if (mo.slot) {
      const [w, h] = mo.slot;
      for (const fx of [-0.7, -0.25, 0.25, 0.7]) { const q = room([fx * w], 0.13, mo.z - 0.48, mo.z - 0.02, h + 0.21, mo.z - 0.48, mo.z + 0.2); if (q) set([at(fx * w, h + 0.1, mo.z - 0.24 + q.dz)], () => { const m = M4.t(fx * w, h + 0.092, mo.z - 0.04 + q.dz); K.scoop(m, 0.21, 0.115, 0.42); K.foot(m.clone().multiply(M4.t(0, 0, -0.2)), 0.25, 0.3, 'steel', 0.016); }); }
      if (big) for (const sd of [-1, 1] as const) {
        const q = room([sd * 0.5 * w, sd * 0.85 * w, sd * 0.2 * w], 0.16, mo.z - 1.05, mo.z - 0.62, h + 0.42, mo.z - 1.6, mo.z - 0.05); if (!q) continue; const x = q.u, z = mo.z - 0.72 + q.dz;
        set([at(x, h + 0.1, z - 0.03)], () => { K.snail(M4.t(x, h + 0.27, z), 0.125); K.foot(M4.t(x + 0.08, h + 0.15, z), 0.16, 0.2, 'dark'); K.line([V(x, h + 0.27, z - 0.08), V(x, h + 0.27, z - 0.22), V(x, h + 0.06, z - 0.3)], 0.035, 'copper'); }, sd, 50);
      }
    } else {
      for (const w of [-1.2, -0.6, 0.6, 1.2]) { const g = Math.sign(w), q = room([w, w - g * 0.2, w + g * 0.2, w + g * 0.36], 0.13 * s / mo.r + 0.02, mo.z - 0.56 * s, mo.z, mo.r + 0.14 * s, mo.z - 0.56 * s, mo.z + 0.14); if (!q) continue; const a = q.u, dz = q.dz; set([on(a, mo.r, mo.z - 0.24 * s + dz)], () => { const m = onBody(a, mo.r - 0.012, mo.z - 0.04 * s + dz); K.scoop(m, 0.25 * s, 0.135 * s, 0.5 * s); if (rich) K.foot(m.clone().multiply(M4.t(0, 0.004, -0.22 * s)), 0.31 * s, 0.32 * s, 'steel', 0.016); }); }
      if (big) for (const sd of [-1, 1] as const) {
        const R = 0.19 * s + 0.012, wish = mo.z - 0.86 * s, q = room(fits([sd * 0.9, sd * 0.6, sd * 1.25, sd * 0.35, sd * 1.7, sd * 2.1], mo.r + 2 * R), R * 1.1 / mo.r, wish - R * 2.3, wish + R * 0.5, mo.r + 2 * R, wish - 1.9, mo.z - 0.1); if (!q) continue;
        const a = q.u, z0 = wish + q.dz, m = onBody(a, mo.r + R * 0.9, z0);
        set([on(a, mo.r, z0)], () => {
          K.snail(m, R); K.foot(onBody(a + 0.62 * R / mo.r, mo.r, z0), R * 1.1, R * 1.3, 'dark');
          K.line([V(0, 0, -R * 0.62), V(0, 0, -R * 1.55), V(0, -R * 1.05, -R * 2.1)], 0.036 * s + 0.01, 'copper', m); // pressure pipe into the skin right behind
        }, sd, 50);
      }
    }
  }
  // ---- Kühlung: heat-sink fins between two hoops → radiator packs on posts with coolant hoses
  if (T.cooling >= 1) {
    const big = T.cooling >= 2;
    if (flat) {
      for (const sd of [-1, 1] as const) {
        const zc = bd.zA + len * 0.86;
        const q0 = room([sd * 0.62 * W], 0.31 * W, zc - 0.19, zc + 0.19, bd.r + 0.12, bd.zA - 0.6, bd.zB + 1.4), z1 = zc + (q0?.dz ?? 0);
        if (q0) set([at(sd * 0.62 * W, bd.r, z1)], () => { for (let i = 0; i < 9; i++) pb.add('dark', rbox(0.02, 0.1, 0.34, 0.006), M4.t(sd * (0.36 + i * 0.065) * W, bd.r + 0.05, z1)); if (ul) for (const e of [-1, 1]) shell('steel', rbox(0.56 * W, 0.022, 0.03, 0.005), M4.t(sd * 0.62 * W, bd.r + 0.03, z1 + e * 0.14)); }, sd, 35);
        const zq = bd.zB + 0.1 * len, q = room([sd * 0.62 * W], 0.25 * W, zq - 0.6, zq + 0.44, bd.r + 0.16, bd.zA - 0.6, bd.zB + 1.6), z2 = zq + (q?.dz ?? 0);
        if (big && q) set([at(sd * 0.5 * W, bd.r, z2), at(sd * 0.74 * W, bd.r, z2)], () => {
          K.core(M4.t(sd * 0.62 * W, bd.r * 0.93 + 0.07, z2), 0.44 * W, 0.8, 0.1);
          K.line([V(sd * 0.7 * W, bd.r * 0.93 + 0.08, z2 - 0.36), V(sd * 0.7 * W, bd.r + 0.06, z2 - 0.5), V(sd * 0.7 * W, bd.r - 0.04, z2 - 0.56)], 0.024, 'copper');
        }, sd, 35);
      }
    } else {
      const zc = bd.zA + 0.16 * len, fl = Math.min(0.42, len * 0.3);
      set([0.5, 2.1, 3.7, 5.3].map(a => on(a, bd.r, zc)), () => {
        const n = rich ? 30 : ul ? 20 : 16; // no fin where a flap lies on the barrel
        for (let i = 0; i < n; i++) { const a = -0.2 - i / n * Math.PI * 2; if (room([Math.atan2(Math.sin(a), Math.cos(a))], 0.02, zc - fl / 2, zc + fl / 2, bd.r + 0.125 * s)) pb.add('dark', rbox(ul ? 0.011 : 0.02, 0.13 * s, fl, ul ? 0.002 : 0.006), onBody(a, bd.r + 0.055 * s, zc)); }
        if (ul) for (const e of [-1, 1]) shell('steel', torus(bd.r - 0.004 * s, 0.011 * s, 5, seg), M4.t(0, 0, zc + e * fl * 0.4));
      });
      if (big) for (const sd of [-1, 1] as const) {
        let pl = Math.max(0.5, len * 0.5), q: ReturnType<typeof room> = null;
        for (const k of [1, 0.72, 0.5]) { if (q || pl * k < 0.42) continue; q = room([sd * 0.56, sd * 0.36, sd * 0.8], 0.27 * s / bd.r, zm - pl * k / 2 - 0.32, zm + pl * k / 2 + 0.27, bd.r + 0.26 * s, bd.zA - 0.5, bd.zB + 0.9); if (q) pl *= k; }
        if (!q) continue; const a = q.u, zr = zm + q.dz, m = onBody(a, bd.r + 0.17 * s, zr), feet = [-0.3, 0.3].flatMap(z => [-0.13, 0.13].map(x => [a + x * s / bd.r, zr + z * pl]));
        set(feet.map(([q, z]) => on(q, bd.r, z)), () => {
          K.core(m, 0.46 * s, pl, 0.09 * s + 0.018);
          for (const [q, z] of ul ? feet : [[a, zr - 0.36 * pl], [a, zr + 0.36 * pl]]) { pb.add('steel', cyl(ul ? 0.013 : 0.024, ul ? 0.017 : 0.024, 0.17 * s, ul ? 8 : 5), onBody(q, bd.r + 0.085 * s, z)); if (rich) K.foot(onBody(q, bd.r, z), 0.07, 0.07, 'dark', 0.02); }
          K.line([P(a, bd.r + 0.15 * s, zr - 0.5 * pl), P(a, bd.r + 0.13 * s, zr - 0.5 * pl - 0.14), P(a, bd.r - 0.01, zr - 0.5 * pl - 0.24)], 0.02 * s + 0.006, 'copper');
          if (rich) K.line([P(a * 0.8, bd.r + 0.15 * s, zr + 0.5 * pl), P(a * 0.78, bd.r + 0.12 * s, zr + 0.5 * pl + 0.11), P(a * 0.78, bd.r - 0.01, zr + 0.5 * pl + 0.19)], 0.018 * s + 0.005, 'copper');
        }, sd, 35);
      }
    }
  }
  // ---- Wendigkeit: two canards on turntables behind the intake → four control vanes with rams round the nozzle
  if (T.turn >= 1) {
    const c = clamp(0.45 * bd.r + 0.15, 0.3, 0.6);
    for (const sd of [-1, 1] as const) {
      const q = mo.slot ? { u: 0, dz: 0 } : room(fits([sd * 0.96, sd * 1.2, sd * 0.75, sd * 0.55, sd * 1.65, sd * 2.05, sd * 2.4], mo.r + c), 0.16, mo.z - 1.16, mo.z - 0.38, mo.r + c, mo.z - 1.9, mo.z - 0.05); if (!q) continue;
      const z = mo.z - 0.4 + q.dz, m = mo.slot ? M4.trs(sd * (mo.slot[0] + 0.1), 0, mo.z - 0.5, 0, 0, -sd * 1.25) : onBody(q.u, mo.r - 0.03, z);
      set([mo.slot ? { p: V(sd * mo.slot[0], 0, mo.z - 0.75), n: V(sd, 0, 0) } : on(q.u, mo.r, z - 0.25)], () => {
        K.fin(wingPts(0.5, 0.3, c, 0.22), 0.035, m, { split: 0.7 });
        if (!ul) return; pb.add('dark', cyl(0.13, 0.15, 0.03, rich ? 24 : 14), m.clone().multiply(M4.t(0, 0.035, -0.26))); pb.add('steel', cyl(0.085, 0.1, 0.05, rich ? 20 : 12), m.clone().multiply(M4.t(0, 0.06, -0.26)));
        if (rich) K.bolts(m, Array.from({ length: 8 }, (_, i): P2 => [Math.sin(i * 0.785) * 0.115, -0.26 + Math.cos(i * 0.785) * 0.115]), 0.05, 0.009);
        K.ram(V(0.075, 0.045, -0.72), V(0.055, 0.085, -0.38), 0.02, m);
      }, sd, 50);
    }
    if (T.turn >= 2) for (const sd of [-1, 1] as const) for (const up of [1, -1]) {
      const a0 = sd * (up > 0 ? 0.785 : 2.356), g = sd * up, q = flat ? { u: a0, dz: 0 } : room([a0, a0 - g * 0.25, a0 + g * 0.25, a0 - g * 0.45], 0.1, nz.z + 0.02, nz.z + 0.94, nz.r1 + 0.34 * s + 0.06, nz.z - 0.1, nz.z + 1.5); if (!q) continue;
      const a = q.u, zv = nz.z + 0.62 + q.dz, m = flat ? M4.trs(sd * 0.4 * W, up * bd.r * 0.84, nz.z + 0.95, 0, 0, up > 0 ? 0 : Math.PI) : onBody(a, skin(zv - 0.2) - 0.015, zv);
      set([flat ? at(sd * 0.4 * W, up * bd.r * 0.84, nz.z + 0.75, up) : on(a, skin(zv - 0.17), zv - 0.17)], () => {
        K.fin(wingPts(0.42, 0.26, flat ? 0.18 : 0.32 * s + 0.06, 0.16), 0.03, m, { split: 0.62 });
        if (!ul) { pb.add('chrome', cyl(0.014, 0.014, 0.3, 5).rotateX(HALF), m.clone().multiply(M4.t(0.03, 0.05, 0.12))); return; }
        K.foot(m.clone().multiply(M4.t(0, 0.018, -0.2)), 0.12, 0.34, 'dark', 0.026); K.ram(V(0.05, 0.05, 0.3), V(0.034, 0.085, -0.06), 0.018, m); pb.add('dark', rbox(0.05, 0.05, 0.05, 0.008), m.clone().multiply(M4.t(0.05, 0.03, 0.3)));
      }, sd, up > 0 ? 35 : 20);
    }
  }
  // ---- Traktion: long repulsor keel with emitter tiles and skid rails → four outrigger emitters on struts
  if (T.traction >= 1) {
    const w = flat ? W * 1.1 : 0.5 * bd.r, yb = -(bd.r * (flat ? 0.9 : 1)) - 0.05 * s - 0.03; let l = len * 0.8, zk = zm;
    let turn = 0; const belly = flat ? Math.atan2(w * 0.63, -yb) : w * 0.63 / bd.r;
    for (const k of [1, 0.75, 0.55, 0.38]) { const q = room([Math.PI, 3.0 * -out + (out > 0 ? 2 * Math.PI : 0), Math.PI + 0.3 * out, Math.PI + 0.45 * out].slice(0, flat ? 1 : 4), belly, zm - l * k * 0.56, zm + l * k * 0.56, Math.hypot(yb - 0.06, flat ? w * 0.6 : 0), bd.zA - 0.5, flat ? bd.zB + 2.4 : bd.zB + 0.7, true); if (q || k === 0.38) { l *= k; zk = zm + (q?.dz ?? 0); turn = q ? q.u - Math.PI : 0; break; } }
    over(turn, 0, [-0.3, 0, 0.3].map(z => at(0, -bd.r * (flat ? 0.9 : 1), zk + z * l, -1)), () => {
      if (!ul) {
        shell('dark', rbox(w, 0.06, l, 0.02), M4.t(0, yb, zk)); pb.add('glow', rbox(w * 0.66, 0.03, l * 0.9, 0.008), M4.t(0, yb - 0.04, zk));
        for (const sd of [-1, 1]) pb.add('steel', tube([V(sd * w * 0.6, yb + 0.012, zk - l * 0.54), V(sd * w * 0.6, yb + 0.012, zk + l * 0.54)], 0.022, 1, 5)); return;
      }
      const S = (z: number, kw: number, kh: number): Section => ({ z: zk + z * l, w: w / 2 * kw, hT: 0.032 * kh, hB: 0.03 * kh, y: yb, n: 4.5 }), n = clamp(Math.round(l / 0.26), 3, rich ? 10 : 5), pitch = l * 0.74 / n;
      shell('dark', loft([S(-0.5, 0.3, 0.3), S(-0.46, 0.7, 0.8), S(-0.4, 1, 1), S(0.4, 1, 1), S(0.46, 0.7, 0.8), S(0.5, 0.3, 0.3)], rich ? 24 : 16, 0));
      for (let i = 0; i < n; i++) { const z = zk + (i - (n - 1) / 2) * pitch; pb.add('glow', rbox(w * 0.58, 0.018, pitch * 0.62, 0.004), M4.t(0, yb - 0.036, z)); pb.add('steel', rbox(w * 0.86, 0.034, pitch * 0.13, 0.004), M4.t(0, yb - 0.026, z + pitch / 2)); }
      for (const sd of [-1, 1]) pb.add('steel', sweep(bend([V(sd * w * 0.6, yb + 0.05, zk - l * 0.55), V(sd * w * 0.6, yb + 0.004, zk - l * 0.46), V(sd * w * 0.6, yb + 0.004, zk + l * 0.46), V(sd * w * 0.6, yb + 0.05, zk + l * 0.55)], 0.07, 3), 0.019, 8));
      for (const z of [-0.34, 0, 0.34]) { pb.add('steel', rbox(w * 1.24, 0.018, 0.05, 0.005), M4.t(0, yb + 0.022, zk + z * l)); pb.add('dark', rbox(w * 0.36, 0.05 * s + 0.05, 0.12, 0.01), M4.t(0, yb + 0.03 + 0.025 * s, zk + z * l)); }
    });
    if (T.traction >= 2) for (const sd of [-1, 1] as const) for (const fz of [-0.27, 0.27]) {
      const a0 = Math.PI - 0.72, r = 0.19 * s + 0.04, q = flat ? { u: sd * a0, dz: 0 } : room([sd * a0, sd * (a0 - 0.3), sd * (a0 + 0.2), sd * (a0 - 0.6)], r / bd.r + 0.03, zm + fz * len - r * 1.45, zm + fz * len + r * 1.45, bd.r + 0.27 * s, fz < 0 ? bd.zA - 0.5 : zm, fz < 0 ? zm : bd.zB + 0.8); if (!q) continue;
      const a = q.u, z = zm + fz * len + q.dz, m = flat ? M4.trs(sd * W * 0.82, yb + 0.03, z, 0, 0, Math.PI) : onBody(a, bd.r + 0.17 * s, z);
      set([flat ? at(sd * W * 0.82, -bd.r * 0.9, z, -1) : on(a, bd.r, z)], () => {
        if (!ul) {
          shell('dark', sphere(r, 10, 5, 0, Math.PI * 2, 0, HALF), m.clone().multiply(M4.trs(0, -0.02, 0, 0, 0, 0, 1, 0.45, 1.5))); pb.add('glow', cyl(0.11 * s + 0.02, 0.11 * s + 0.02, 0.02, 10), m.clone().multiply(M4.t(0, 0.075 * s + 0.012, 0)));
          if (!flat) pb.add('steel', cyl(0.03, 0.03, 0.2 * s, 5), onBody(a, bd.r + 0.07 * s, z)); return;
        }
        const y = 0.062 * s + 0.012, n = rich ? 26 : 12, long = m.clone().multiply(new THREE.Matrix4().makeScale(1, 1, 1.42));
        shell('dark', lathe(prof([[r * 0.24, -0.035], [r * 0.74, -0.026], [r * 0.97, y * 0.2], [r, y * 0.75, 1], [r * 0.93, y, 1], [r * 0.86, y * 0.8, 1], [r * 0.3, y * 0.62]]), n, 0).rotateX(-HALF), long);
        pb.add('glow', torus(r * 0.71, 0.013, 5, n).rotateX(HALF).translate(0, y * 0.92, 0), long); pb.add('steel', cyl(r * 0.26, r * 0.32, y * 0.5, rich ? 10 : 6).translate(0, y * 0.75, 0), m);
        if (rich) { pb.add('copper', torus(r * 0.5, 0.014, 5, n).rotateX(HALF).translate(0, y * 0.78, 0), long); pb.add('steel', sphere(0.045 * s + 0.01, 12, 8), m.clone().multiply(M4.t(0, -0.05 * s, 0))); }
        if (!flat) { pb.add('steel', cyl(0.026, 0.034, 0.17 * s, rich ? 10 : 6), onBody(a, bd.r + 0.06 * s, z)); K.foot(onBody(a, bd.r, z), 0.13 * s + 0.03, 0.15 * s + 0.03, 'dark'); }
      }, sd, 20);
    }
  }
  // ---- Reparatur: riveted doubler plates → tool chest on the cable pylon with a folding arm, extinguisher and status light
  if (T.repair >= 1) {
    for (const sd of [-1, 1] as const) {
      const r0 = bd.r + 0.05 * s + 0.012; let l = 0.48 * len, q: ReturnType<typeof room> = null;
      for (const k of [1, 0.7, 0.48]) if (!q) { q = flat ? room([sd * 0.56 * W], 0.27 * W, zm - 0.28 * len, zm + 0.18 * len, bd.r + 0.07, bd.zA - 0.4, bd.zB + 1.2) : room([sd * 1.2, sd * 1.5, sd * 0.9, sd * 1.85, sd * 2.2], 0.235, zm - l * k / 2, zm + l * k / 2, r0 + 0.05, bd.zA - 0.3, bd.zB + 0.5); if (q && !flat) l *= k; }
      if (!q) continue; const ap = q.u, zp = zm + q.dz, zA = zp - l / 2;
      set(flat ? [at(sd * 0.56 * W, bd.r, zp - 0.05 * len)] : [on(ap, bd.r, zp - 0.4 * l), on(ap, bd.r, zp), on(ap, bd.r, zp + 0.4 * l)], () => {
        if (flat) pb.add('hull', rbox(0.5 * W, 0.03, len * 0.42, 0.008), M4.t(sd * 0.56 * W, bd.r + 0.012, zp - 0.05 * len), LIV);
        else if (ul) {
          pb.add('hull', plate((u, v, o) => o.set(Math.sin(u) * r0, Math.cos(u) * r0, v), ap - 0.22, ap + 0.22, zA, zA + l, { th: 0.035, bev: 0.008, rad: 0.05, cell: rich ? 0.2 : 0.4, out: -1,
            feat: rich ? [{ k: 'groove', x0: 0.12, x1: 0.88, y0: 0.08, y1: 0.92, d: 0.008, w: 0.012 }] : [] }).skin, undefined, LIV);
          for (const z of [-0.4, 0.4]) pb.add('dark', rbox(0.16 * s, 0.05 * s + 0.02, 0.06, 0.008), onBody(ap, bd.r + 0.025 * s, zp + z * l)); // packers that carry it
        } else {
          const r1 = r0 + 0.035, g = lathe(prof([[r1, zA, 1], [r1, zA + l, 1], [r0, zA + l, 1], [r0, zA, 1], [r1, zA]]), Math.max(4, Math.round(seg * 0.12)), 3, ap - 0.22, 0.44);
          for (let i = 0; i < g.attributes.aLiv.count; i++) g.attributes.aLiv.setZ(i, LIV[2]); pb.add('hull', g);
        }
        if (hi) for (const fz of ul ? [-0.44, -0.22, 0, 0.22, 0.44] : [-0.42, 0.42]) for (const da of ul ? [-0.19, 0.19] : [0]) pb.add('chrome', cyl(0.014, 0.016, 0.014, 6), flat ? M4.t(sd * 0.56 * W + da * W, bd.r + 0.034, zp - 0.05 * len + fz * l * 0.8) : onBody(ap + da, r0 + 0.041, zp + fz * l));
      }, sd, 50);
    }
    if (T.repair >= 2) {
      const p = f.pylon, x0 = flat ? -0.19 : Math.sign(room([-0.19 / p.y, 0.19 / p.y], 0.15 / p.y, p.z - 0.55, p.z + 0.16, p.y + 0.24)?.u ?? -1) * 0.19, back = x0 > 0 ? M4.mirrorX() : undefined;
      set([{ p: V(x0 * 0.4, p.y - 0.32, p.z), n: V(0, 1, 0) }, { p: V(x0, bd.r * 0.96, p.z), n: V(0, 1, 0) }], () => mirrored(pb, back, () => {
        const box = M4.t(-0.19, p.y - 0.26, p.z); shell('dark', rbox(0.2, 0.22, 0.3, 0.03), box);
        pb.add('glow', sphere(0.025, 6, 4), M4.t(-0.3, p.y - 0.2, p.z + 0.1));
        const J = [V(-0.19, p.y - 0.14, p.z), V(-0.25, p.y + 0.1, p.z - 0.05), V(-0.13, p.y + 0.2, p.z - 0.29), V(-0.1, p.y + 0.09, p.z - 0.42)];
        if (!ul) { pb.add('chrome', tube(J, 0.02, 10, 5)); pb.add('steel', torus(0.04, 0.012, 4, 8, Math.PI * 1.4), M4.trs(-0.1, p.y + 0.05, p.z - 0.44, 0, HALF, 0)); return; }
        for (const y of [-0.05, 0.05]) { pb.add('steel', rbox(0.012, 0.075, 0.25, 0.004), box.clone().multiply(M4.t(-0.102, y, 0))); pb.add('chrome', rbox(0.014, 0.016, 0.07, 0.004), box.clone().multiply(M4.t(-0.112, y + 0.02, 0.05))); }
        pb.add('steel', cyl(0.055, 0.065, 0.05, 16), M4.t(-0.19, p.y - 0.13, p.z)); // turntable of the arm
        for (let i = 0; i < 3; i++) { const d = J[i + 1].clone().sub(J[i]), l = d.length(); pb.add(i === 1 ? 'steel' : 'dark', rbox(0.034 - i * 0.005, l, 0.028 - i * 0.004, 0.006).translate(0, l / 2, 0), aim(J[i], d)); pb.add('chrome', cyl(0.024 - i * 0.003, 0.024 - i * 0.003, 0.062 - i * 0.008, 10).rotateZ(HALF), M4.t(J[i + 1].x, J[i + 1].y, J[i + 1].z)); }
        K.ram(V(-0.215, p.y - 0.1, p.z - 0.03), V(-0.2, p.y + 0.14, p.z - 0.15), 0.013);
        for (let i = 0; i < (rich ? 3 : 2); i++) { const a = i * (rich ? 2.094 : Math.PI), x = Math.sin(a) * 0.028, y = Math.cos(a) * 0.028; pb.add('steel', sweep([V(0, 0, 0), V(x, y, -0.03), V(x * 0.9, y * 0.9, -0.07), V(x * 0.3, y * 0.3, -0.1)], 0.007, 6), M4.trs(J[3].x, J[3].y, J[3].z, -0.5)); }
        K.bottle(M4.trs(-0.19, p.y - 0.3, p.z - 0.32), 0.045, 0.26);
      }));
    }
  }
}
