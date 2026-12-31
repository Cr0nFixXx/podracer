import * as THREE from 'three';
import { binderTint, PILOTS, type PodDef } from './data';
import { assembleHero, assembleRival, bakeHullVertexColors, bindExhaust, segFor, skinPoint, socketFrame, visibleIndices, type BreakShow, type PartRange } from './podAssembly';
import type { Ride } from './podRide';
import { damageModel } from './podDamage';
import { tuneTiers, type KitSpec } from './podKitParts';
import type { StatKey } from './data';
import { LAMP_VERTS } from './podCockpits';
import { restAs, softSkin } from './softSkin';
import { flapPiece, fragmentSource, pieceSource } from './wreckage';
import { flapId, flapOf, readSheet, Shell } from './podShell';
import { flankOf, Scuffs, SOFT, Stripes, Tub } from './podScuffs';
import { cellOf } from './podCells';
import { pilotMotion } from './pilotMotion';
import type { Chassis } from './softBody';
import { DriveRig, FlapServos, nozzleAperture, RotorClock, shaftAdvance, spinnerMap, spinnerUVs, SteerRig, type SteerPose } from './rotor';
import { COCKPIT_SWAY } from './podDesigns';
import { millFinish } from './podTextures';
import { EngineSmoke } from './failure';
import { lampSockets } from './lights';
import { JET_INDEX, jetBoxes, jetData, jetOf, jetRuns, plumeBox, plumeMaterial, rivalLook, rivalPlume, type JetSize } from './render/exhaust';
import { jetLook } from './podJets';
import { BinderLight } from './podBinderLight';
import { HoverPads, stillAir, type Air, type Flyer } from './podHover';
import { podLayout, type PodLayout } from './podLayouts';
import { LooseParts } from './podLoose';
import { Scars, type Where } from './podWounds';
import { marksOf, outwards, type SignRun } from './podMarks';
import { trimKey, withTrim, type Trim } from './podTrim';
import { markMaterial } from './podMarkArt';
import { MASK } from './forge';
import { AWAKE, type Wake } from './podStart';
import { HOVER, worldToBody } from './physics';
import { veilAmount, veilGeometry, veilMaterial } from './podVeil';
import { CH, GaugeRig } from './gauges';
import { gaugeMaterial } from './gaugesMaterial';
import { HOLO, holoGeometry, holoMaterial } from './podHolo';
import { consoleLight } from './podConsoles';
import { hotSpots, type HotSpot } from './render/heat';
import {
  binderMaterial, cableFlexMaterial, distantExhaust, flameMaterial, flapHardwareMaterial, flapRamMaterial, hullMaterial, podSharedTime,
  sharedOpponentBinderMaterial, sharedOpponentFlameMaterial, sharedOpponentHullMaterial,
  sharedPodMaterials, skinMaterial, suitMaterial, canopyGlass, cabinMaterials, type FxU, type HullU, petalMaterial, HIT_MARKS } from './podMaterials';

interface Driver extends Partial<Pick<Flyer, 'yaw' | 'grounded' | 'zeroG'>> { input?: { brake: number }; steer: number; roll: number; rollCtl?: number; slideK?: number; shake: number; repairing?: boolean; structure?: Chassis;
  /** what the instruments show besides the arguments of `update` (all in `PodState`) */ vel?: { x: number; y: number; z: number }; pos?: { x: number; y: number; z: number }; groundY?: number; lap?: number; overheat?: boolean; boostFault?: boolean; pitch?: number }

function pressureMotion(engines: THREE.Object3D[], drive: DriveRig) {
  const sliders: { weights: number[]; index: number; side: number }[] = [];
  engines.forEach((bank,i) => bank.traverse(o => {
    if (o instanceof THREE.Mesh && o.geometry.userData.stroke !== undefined && o.morphTargetInfluences) {
      sliders.push({ weights: o.morphTargetInfluences, index: o.geometry.userData.stroke, side: i ? 1 : -1 });
    }
  }));
  return (brake: number) => {
    for (const s of sliders) s.weights[s.index] = drive.bank(s.side).stroke * (1 - brake*0.61);
  };
}

/** Resolve attachment points from the same body-space transforms on heroes and
 * rivals. Applying a bank delta to a rest socket accounts for the pivot's Z. */
function bankFrames(engines: THREE.Object3D[], pivots: THREE.Vector3[], pose: SteerPose) {
  const rest = pivots.map(p => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z));
  const matrices = pivots.map(() => new THREE.Matrix4());
  function apply(left: number, right: number, pitchL: number, pitchR: number, roll: number) {
    for (let i = 0; i < engines.length; i++) {
      const e = engines[i], pivot = pivots[i];
      e.position.set(pivot.x, pivot.y + (i ? right + pose.liftR : left + pose.liftL), pivot.z + (i ? pose.dzR : pose.dzL));
      e.rotation.set(i ? pitchR + pose.pitchR : pitchL + pose.pitchL, i ? pose.yawR : pose.yawL,
        roll * 0.22 + (i ? pose.rollR : pose.rollL), 'YXZ');
      e.updateMatrix();
      matrices[i].multiplyMatrices(e.matrix, rest[i]);
    }
  }
  return { apply, left: matrices[0], right: matrices[1] ?? matrices[0] };
}

/** Flaps of the Cicada C-5 tremble while they stand open (`PodLayout.hum`), every one in its own beat. */
const buzz = (L: PodLayout, t: number, i: number) => (L.hum ? L.hum * Math.sin(t * 131 + i * 2.1) * (0.65 + 0.35 * Math.sin(t * 17 + i)) : 0);
/** Engines that float on their own (podRide.ts): merged parts through their morph targets, separate meshes (`userData.rides` = engine) as a whole. */
function floatingEngines(root: THREE.Object3D, ride: Ride) {
  const morphs: { values: number[]; engines: number[] }[] = [], movers: { obj: THREE.Object3D; rest: number; engine: number }[] = [];
  root.traverse(obj => {
    if (obj instanceof THREE.Mesh && obj.geometry.userData.suspension) morphs.push({ values: obj.morphTargetInfluences!, engines: obj.geometry.userData.suspension });
    if (obj.userData.rides !== undefined) movers.push({ obj, rest: obj.position.y, engine: obj.userData.rides });
  });
  /** `left` / `right`: how high the banks stand */
  return (t: number, left: number, right: number) => {
    ride.step(t, left, right);
    for (const m of morphs) for (let i = 0; i < m.engines.length; i++) m.values[i] = ride.at(m.engines[i], t);
    for (const m of movers) m.obj.position.y = m.rest + ride.lift(m.engine, t);
  };
}

function rig(model: ReturnType<typeof assembleHero> | ReturnType<typeof assembleRival>, phase: number) {
  const pose = pilotMotion(model, phase), deform = softSkin(model, 5); // ms per picture after a hit
  return Object.assign((t: number, throttle: number, boost: number, brake: number, driver?: Driver, cheer = 0) => {
    pose(t, driver?.steer ?? 0, throttle, boost, brake, driver?.roll ?? 0, driver?.shake ?? 0, cheer, driver?.repairing);
    deform(driver?.structure);
  }, { bend: deform.add });
}

/** The axis of the engine or cockpit next to a point: from there a loose part lifts off and a torn edge points away. */
function axisFinder(L: PodLayout, pivot: (where: Where) => THREE.Vector3 | undefined) {
  const axes = [...L.engines.map(e => new THREE.Vector3(e.x, e.y, e.z)), new THREE.Vector3(0, L.cockpit.y, L.cockpit.z)], far = (q: THREE.Vector3, at: THREE.Vector3) => Math.hypot(q.x - at.x, q.y - at.y, (q.z - at.z) * 0.4);
  const body = (at: THREE.Vector3) => axes.reduce((best, q) => (far(q, at) < far(best, at) ? q : best));
  return { body, /** the same in the space of a bank */ local: (where: Where, at: THREE.Vector3) => { const p = pivot(where); return p ? body(at.clone().add(p)).clone().sub(p) : body(at); } };
}
/** lowest point of a set of buckets, `y` = height of their pivot; and how far it can sink before it lies on the ground */
const lowest = (b: Map<string, THREE.BufferGeometry>, y = 0) => Math.min(...[...b].filter(([k]) => k !== 'glow' && k !== 'glass').map(([, g]) => { if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox!.min.y + y; }));
const sinks = (low: number) => THREE.MathUtils.clamp(HOVER + low - 0.07, 0, 2.4);
/** Buckets with every triangle they were built with, whatever `Hider` has cut out by now. */
function wholeBuckets(buckets: Map<string, THREE.BufferGeometry>, hiderOf: (key: string) => Hider | undefined) {
  return new Map([...buckets].map(([k, g]) => { const h = hiderOf(k); if (!h) return [k, g] as const; const q = new THREE.BufferGeometry(); q.setAttribute('position', g.attributes.position); q.setAttribute('normal', g.attributes.normal); q.setIndex(new THREE.BufferAttribute(h.whole, 1)); restAs(q, g); return [k, q] as const; }));
}

/** What is left of a pod when it blows up: one engine bank or the cockpit, copied as it looked in that moment, centred on its own middle and placed in the world. */
export interface WreckPiece { side: -1 | 0 | 1; group: THREE.Group; /** half its size, m */ half: THREE.Vector3; /** metals that still glow (`userData.glow`, 0 … 1) */ hot: THREE.Mesh[]; dispose(): void }
/** a mesh in its new dress, null = it does not survive */ type Dress = (m: THREE.Mesh) => { mat: THREE.Material; data: Record<string, unknown>; paint?: (g: THREE.BufferGeometry, src: THREE.BufferGeometry) => string[]; hull?: boolean } | null;
/** joints that are no part of the pilot: the two levers (pilotForge.ts) */ const LEVERS = new Set([0, 5, 8]);
/** The cockpit of a wreck: without the pilot's arms, and without what hangs at the far end of the cables, metres away from it. `to` = into the space of `box`. */
function trimCockpit(g: THREE.BufferGeometry, to: THREE.Matrix4, box: THREE.Box3) {
  const ix = g.index!.array, out = new Uint32Array(ix.length), p = g.attributes.position, tag = g.attributes.aLiv, v = new THREE.Vector3(); let n = 0;
  for (let i = 0; i < ix.length; i += 3) { const a = ix[i]; if (tag && tag.getZ(a) < 0 && !LEVERS.has(-tag.getZ(a))) continue; if (!box.containsPoint(v.fromBufferAttribute(p, a).applyMatrix4(to))) continue; out[n++] = a; out[n++] = ix[i + 1]; out[n++] = ix[i + 2]; }
  g.setIndex(new THREE.BufferAttribute(out.slice(0, n), 1)); return n;
}
/** `flat`: only the meshes that hang directly on `root` */
function wreckPieces(roots: { side: -1 | 0 | 1; root: THREE.Object3D; flat?: boolean }[], dress: Dress): WreckPiece[] {
  return roots.map(({ side, root, flat }) => {
    root.updateWorldMatrix(true, true); const inv = root.matrixWorld.clone().invert(), group = new THREE.Group(), box = new THREE.Box3(), all: THREE.Mesh[] = [], hot: THREE.Mesh[] = [], shared: [THREE.BufferGeometry, string[]][] = [];
    root.traverseVisible(o => {
      const m = o as THREE.Mesh, d = m.isMesh && (!flat || m.parent === root) ? dress(m) : null; if (!d || !m.geometry.index) return;
      // dents and lost parts change these buffers when the pod is whole again, so the wreck keeps copies. The rest is shared
      const src = m.geometry, g = new THREE.BufferGeometry(), lent: string[] = []; for (const [k, at] of Object.entries(src.attributes)) { const own = k === 'position' || k === 'normal' || k === MASK; g.setAttribute(k, own ? (at as THREE.BufferAttribute).clone() : at); if (!own) lent.push(k); }
      g.setIndex(new THREE.BufferAttribute(src.index!.array.slice(0, Math.min(src.index!.count, src.drawRange.count)), 1)); if (d.paint) lent.push(...d.paint(g, src)); shared.push([g, lent]);
      const c = new THREE.Mesh(g, d.mat); c.userData = d.data; c.castShadow = !!d.hull; c.receiveShadow = true; c.matrix.multiplyMatrices(inv, m.matrixWorld); c.matrixAutoUpdate = false; all.push(c); if (d.data.glow !== undefined && !d.hull) hot.push(c);
      if (d.hull) { g.computeBoundingBox(); box.union(g.boundingBox!.clone().applyMatrix4(c.matrix)); }
    });
    const mid = box.isEmpty() ? new THREE.Vector3() : box.getCenter(new THREE.Vector3()), half = box.isEmpty() ? new THREE.Vector3(1, 1, 2) : box.getSize(new THREE.Vector3()).multiplyScalar(0.43), away = new THREE.Matrix4().makeTranslation(-mid.x, -mid.y, -mid.z);
    const room = side === 0 && !box.isEmpty() ? box.clone().expandByScalar(0.75) : null;
    for (const c of all) { if (room && !trimCockpit(c.geometry, c.matrix, room)) continue; c.matrix.premultiply(away); group.add(c); } root.matrixWorld.decompose(new THREE.Vector3(), group.quaternion, new THREE.Vector3()); group.position.copy(mid).applyMatrix4(root.matrixWorld); group.name = 'Wrackteil';
    return { side, group, half: half.max(new THREE.Vector3(0.4, 0.4, 0.6)), hot, dispose: () => { for (const [g, lent] of shared) { for (const k of lent) g.deleteAttribute(k); g.dispose(); } } };
  });
}
/** the hull of the player in the paint of the Gegner: that shader knows soot, and it is compiled already */
function burntHull(c1: string, c2: string, livery: number) {
  const done = new WeakMap<THREE.BufferGeometry, THREE.BufferAttribute>(); let still4: THREE.BufferAttribute | null = null, still2: THREE.BufferAttribute | null = null;
  const colour = (src: THREE.BufferGeometry) => { let c = done.get(src); if (!c) { const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(src.attributes)) if (k !== 'color') g.setAttribute(k, a); bakeHullVertexColors(g, c1, c2, livery); done.set(src, c = g.attributes.color as THREE.BufferAttribute); } return c; };
  return { /** while the race loads: a hull of 200,000 corners takes its time */ ready(list: THREE.BufferGeometry[]) { const n = Math.max(1, ...list.map(g => g.attributes.position.count)); for (const g of list) colour(g); if (!still4 || still4.count < n) { still4 = new THREE.BufferAttribute(new Float32Array(n * 4), 4); still2 = new THREE.BufferAttribute(new Float32Array(n * 2), 2); } },
    paint(g: THREE.BufferGeometry, src: THREE.BufferGeometry) { this.ready([src]); g.setAttribute('color', colour(src)); g.setAttribute('aFlap', still4!); g.setAttribute('aFlapPhi', still2!); return ['color', 'aFlap', 'aFlapPhi']; } };
}
const SOOT = 0.94;

export interface PodVisual {
  /** the pieces of a pod that has just blown up (crashShow.ts takes them over) */
  wreck: (side: -1 | 0 | 1) => WreckPiece[];
  /** start-up on the grid, flap check, cheer past the finish line (podStart.ts); kept until the next call */
  wake: (w: Readonly<Wake>) => void;
  group: THREE.Group;
  body: THREE.Group;
  /** Left [0] & right [1] articulated engine assemblies (dynamically heave & pitch when steering!) */
  engines: THREE.Object3D[];
  /** Rest positions for indexing and side tags. Use exhaustWorld for emission. */
  exhaustLocal: THREE.Vector3[];
  exhaustWorld: ReturnType<typeof bindExhaust>;
  drive: DriveRig;
  smoke: EngineSmoke[];
  lamps: ReturnType<typeof lampSockets>;
  eye: THREE.Vector3;
  hood: THREE.Vector3;
  update: (t: number, throttle: number, boost: number, airbrake: number, dmgL: number, dmgR: number, heat: number, driver?: Driver) => void;
  /** Applies dynamic left/right engine vertical heave & pitch (moves engines, binder & control cables seamlessly!) */
  setEngineMotion: (yL: number, yR: number, pitchL: number, pitchR: number, rollBank: number) => void;
  /** Switches automatic distance LOD & shadow casting on opponent pods (use forceAll=true for shader warmup) */
  setDistance: (dist: number, forceAll?: boolean) => void;
  /** hero pod: cockpit pendulum offset in body space (cables follow) */
  setCockpitSway?: (x: number, y: number, z: number) => void;
  /** hero pod: `true` = cockpit camera. The pilot's body is hidden and the cockpit is enlarged about his eye, so the dashboard,
   *  frame and his hands stay in view although they sit inside the camera's 0.8 m near plane (the picture is unchanged). */
  setCockpitView?: (inside: boolean) => void;
  /** Hero only: the moving seat before the near-plane enlargement. */
  cockpitFrame?: THREE.Group;
  /** Shows the pod without its lost Bruchteile (bit i = part i of the racer's Schadensmodell is gone, `PodState.parts`): their
   *  triangles are cut out of the draw, engines flame out and rotors lose blades. The energy link stays live. 0 = intact. */
  setParts: (mask: number) => void;
  /** engines that have flamed out (same order as `exhaustLocal`) */
  engineOut: boolean[];
  /** where an overloaded drive throws sparks (render/heat.ts), in the space of `engines` */ hotSpots: HotSpot[];
  /** gusts, wake and ground under this pod, written once per step by `feedAir` (podHover.ts) */ air: Air;
  /** the place where Bruchteil `i` sat, in body space (debris and sparks start there; to the world with `bodyToWorld` of the physics pose) */
  partBody: (i: number, out: THREE.Vector3) => THREE.Vector3;
  fragments: ReturnType<typeof fragmentSource>;
  /** sheets of the bodywork that can come off (podShell.ts), only on the racers that have one */
  sheets?: Bodywork;
  /** hero pod: leaves a Treffermarke (burn + bare metal) on the hull nearest to a hit. The point is given in BODY space
   *  (`worldToBody` of the physics pose – never through this model's matrices, they lag one frame); `strength` = impact speed */
  hitMark?: (x: number, y: number, z: number, strength: number) => void;
  /** hero pod: wipes all Treffermarken (respawn) */
  /** something slid along this pod: the paint of the flank it touched is scraped (podScuffs.ts). `e` = the contact as the physics reports it, in the world */
  scrape?: (p: Parameters<typeof worldToBody>[0], e: Touch) => void;
  clearMarks?: () => void;
  /** hero pod: works out all torn edges now (0.1 to 0.5 s), so that none is due in the race */
  sewSeams?: () => void;
  dispose: () => void;
}

const rotorLooks = new Map<number, THREE.MeshStandardMaterial>();
const rotorMetal = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.93, roughness: 0.54,
  normalMap: millFinish().normal, normalScale: new THREE.Vector2(0.21, 0.21),
  roughnessMap: millFinish().finish, envMapIntensity: 1.03 });
rotorMetal.userData.shared = true;
const SHADOW_KEYS = new Set<string>(['hull', 'steel', 'dark', 'chrome', 'carbon']);
/** pseudo Bruchteil id of the pilot's body in the cockpit meshes (hidden by the cockpit camera) */
const PILOT = '#pilot';
const OPP_SHADOW_KEYS = new Set<string>(['hull', 'steel', 'dark']);
/** Graphics setting "Gegner-Pod-Detail": scales the distance at which rival pods switch from the detailed to the merged far model. */
let podLodScale = 1;
export function setPodLodScale(v: number) { podLodScale = Math.max(0.3, Math.min(4, v)); }

// Single shared vertex-coloured glow & far-hull materials for ALL opponents (zero per-pod material clones!)
let sharedOppGlow: THREE.MeshBasicMaterial | null = null;
let sharedOppFarHull: THREE.MeshStandardMaterial | null = null;
function getOppGlow() { return sharedOppGlow ?? (sharedOppGlow = new THREE.MeshBasicMaterial({ vertexColors: true })); }
function getOppFarHull() { return sharedOppFarHull ?? (sharedOppFarHull = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.1, roughness: 0.46 })); }

/** Cuts lost Bruchteile (or the pilot) out of one mesh without an extra draw: the index buffer of its geometry is rewritten from a
 *  pristine copy, leaving out the hidden runs. The geometry must be owned by this model (merged buckets are). */
class Hider {
  private full: Uint16Array | Uint32Array; private hidden = new Set<string>(); private ids: Set<string>;
  constructor(private mesh: THREE.Mesh, private ranges: PartRange[]) {
    this.full = (mesh.geometry.index!.array as Uint16Array | Uint32Array).slice(); this.ids = new Set(ranges.map(r => r.id));
  }
  /** true when the mesh has to be rebuilt */
  set(id: string, off: boolean) { if (!this.ids.has(id) || this.hidden.has(id) === off) return false; if (off) this.hidden.add(id); else this.hidden.delete(id); return true; }
  /** the index as it was built, with every part in it */ get whole() { return this.full; }
  is(m: THREE.Mesh) { return this.mesh === m; }
  apply() {
    const idx = this.mesh.geometry.index!, n = visibleIndices(this.full, this.ranges, this.hidden, idx.array as Uint16Array | Uint32Array);
    idx.needsUpdate = true; this.mesh.geometry.setDrawRange(0, n); this.mesh.visible = n > 0;
  }
}
export interface Touch { x: number; y: number; z: number; nx: number; nz: number; strength: number }
/** Turns a contact of the race into body space and hands it to the paint of the flanks. */
function scraper(rub: (z: number, nx: number, nz: number, speed: number) => void, body: THREE.Object3D): NonNullable<PodVisual['scrape']> {
  const at = new THREE.Vector3(); return (p, e) => { worldToBody(p, body.position.z, at.set(e.x, e.y, e.z)); const s = Math.sin(p.yaw), c = Math.cos(p.yaw); rub(at.z, e.nx * c - e.nz * s, e.nx * s + e.nz * c, e.strength); };
}
interface FlapMesh { m: THREE.Object3D; geo: THREE.BufferGeometry; /** where its bank is */ pivot: THREE.Vector3; side: number }
/** The bodywork of one model: which sheets are still there, and one of them as a piece of wreckage. The flaps of the player's pod go with it when it blows up. */
export interface Bodywork { shell: Shell; piece: (id: string, p: Parameters<ReturnType<typeof fragmentSource>>[1], clock: number) => THREE.BufferGeometry[] }
function bodywork(A: Parameters<typeof pieceSource>[0], paint: string[], hiders: Hider[], signs: { g: THREE.BufferGeometry; full: ArrayLike<number>; runs: SignRun[] }[] = [], flaps: FlapMesh[] = []): Bodywork | undefined {
  const shell: Shell = new Shell(A.breaks, (all, gone) => {
    const ids = all.filter(id => { const k = flapOf(id); if (k >= 0) flaps[k].m.visible = !gone; return k < 0; });
    const dirty = new Set<Hider>(); for (const id of ids) for (const h of hiders) if (h.set(id, gone)) dirty.add(h); for (const h of dirty) h.apply();
    for (const { g, full, runs } of signs) for (const id of ids) { const { name, engine } = readSheet(id); for (const r of runs) if (r.sheet === name && r.engine === engine) { const ix = g.index!; for (let i = r.start; i < r.start + r.count; i++) ix.setX(i, full[gone ? r.start : i]); ix.needsUpdate = true; } }
  }, flaps.map((_, k) => flapId(k)));
  if (!shell.sheets.length && !flaps.length) return undefined; const ids = shell.sheets.map(s => s.id), cut = pieceSource(A, ids, paint);
  const torn = (f: FlapMesh, p: { engYL?: number; engYR?: number }) => flapPiece(f.geo, f.m.position, f.m.quaternion, f.pivot.clone().setY(f.pivot.y + ((f.side < 0 ? p.engYL : p.engYR) ?? 0)), paint);
  return { shell, piece: (id, p, clock) => { const k = flapOf(id); return k >= 0 ? [torn(flaps[k], p)] : cut(ids.indexOf(id), p, clock); } };
}
/** the runs of all Bruchteile that lie in bucket `key` of `where` */
function rangesIn(breaks: Map<string, BreakShow>, where: 'cockpit' | number, key: string) {
  const out: PartRange[] = [];
  for (const [id, s] of breaks) for (const r of s.ranges) if (r.where === where && r.key === key) out.push({ id, start: r.start, count: r.count });
  return out;
}
/** Shared part of `setParts` for both kinds of model: walks the Bruchteile whose state changed and calls `each(id, lost, show)`. */
function partsSwitch(podId: string, breaks: Map<string, BreakShow>, hiders: Hider[], each: (id: string, lost: boolean, s: BreakShow) => void) {
  const parts = damageModel(podId).parts; let now = 0;
  return (mask: number) => {
    if (mask === now) return;
    const changed = mask ^ now; now = mask; const dirty = new Set<Hider>();
    for (let i = 0; i < parts.length; i++) {
      if (!((changed >> i) & 1)) continue;
      const id = parts[i].id, lost = !!((mask >> i) & 1), s = breaks.get(id); if (!s) continue;
      for (const h of hiders) if (h.set(id, lost)) dirty.add(h);
      each(id, lost, s);
    }
    for (const h of dirty) h.apply();
  };
}

/** Geometry comes from podAssembly.ts (material-free, audited in CI); this file adds materials, meshes and animation. */
/** Look options of a pod model: paint pattern / finish, Style-Teile (`kit`, 0 = Werk per slot) and the tuning steps whose parts show (`tune`). */
/** middle of all binders of a racer in body space: there its light on the ground comes from */
function binderMiddle(geos: THREE.BufferGeometry[]) {
  const all = new THREE.Box3(); for (const g of geos) { if (!g.boundingBox) g.computeBoundingBox(); all.union(g.boundingBox!); }
  return all.getCenter(new THREE.Vector3());
}

export interface PodLook { pattern?: number; finish?: number; kit?: { fins?: number; intake?: number; nozzle?: number; canopy?: number; spinner?: number; /** paint of the add-on parts: 0 Werk · 1 first colour · 2 second colour · 3 `partColor` */ paint?: number } & Trim; tune?: Partial<Record<StatKey, number>>; /** the own colour of the add-on parts, '#rrggbb' */ partColor?: string }
export function buildPodModel(def: PodDef, colors: [string, string, string], quality = 2, texRes = 1024, isOpponent = false, opts?: PodLook, relief = true): PodVisual {
  const seg = segFor(quality, isOpponent);
  const texSize = texRes >= 2048 && !isOpponent ? 2048 : 1024;
  const fin = opts?.finish ?? 0;
  const shaft = new RotorClock();
  const servos = new FlapServos();
  const steerRig = new SteerRig(def.stats.accel * 13 + def.stats.turn * 17);
  const drive = new DriveRig();
  // floating on its lifting points: added to the pose of the steering, so binder, cables and jets follow by themselves
  const spots = podLayout(def).engines, bankAt = (side: number): [number, number] => { const e = spots.filter(q => Math.sign(q.x) === side); return e.length ? [e.reduce((n, q) => n + q.x, 0) / e.length, e.reduce((n, q) => n + q.z, 0) / e.length] : [side * 2, 3]; };
  const air = stillAir(), pads = new HoverPads([bankAt(-1), bankAt(1), [0, -3]], def.stats.traction, def.stats.accel * 11 + def.stats.turn * 7);
  const float = (t: number, driver: Driver | undefined, thrust: number, boost: number, hpL: number, hpR: number, yL: number, yR: number) => {
    if (!driver?.pos || !driver.vel) return;
    const q = pads.step(t, { ...driver, pos: driver.pos, vel: driver.vel, yaw: driver.yaw ?? 0 }, air, Math.max(0, thrust), boost, hpL, hpR), p = steerRig.pose, room = (y: number, at: number) => THREE.MathUtils.clamp(y, Math.min(0, -1.1 - at), Math.max(0, 1.95 - at));
    p.liftL = room(p.liftL + q.yL, yL); p.liftR = room(p.liftR + q.yR, yR); p.pitchL += q.pitchL; p.pitchR += q.pitchR; p.rollL += q.rollL; p.rollR += q.rollR;
    p.ckLift = q.ckY; p.ckPitch = q.ckPitch; p.ckRollAdd += q.ckRoll;
  };
  const spinner = opts?.kit?.spinner ?? 0;
  if (spinner && !rotorLooks.has(spinner)) {
    const mat = rotorMetal.clone(); mat.map = spinnerMap(spinner); mat.userData.shared = true;
    rotorLooks.set(spinner, mat);
  }
  const shaftMat = rotorLooks.get(spinner) ?? rotorMetal;
  // Clone only for a custom finish, including the matching broken-blade variant.
  const coat = (g: THREE.BufferGeometry, owned: THREE.BufferGeometry[]) => {
    if (!spinner) return g;
    const copy = spinnerUVs(g.clone()); owned.push(copy); return copy;
  };
  const kit: KitSpec = { fins: opts?.kit?.fins ?? 0, intake: opts?.kit?.intake ?? 0, nozzle: opts?.kit?.nozzle ?? 0, tune: tuneTiers(opts?.tune), paint: opts?.kit?.paint ?? 0, trim: trimKey(opts?.kit) };
  // Shared canopy materials use the same shader, without an extra pipeline per tint.
  const shared: Record<string, THREE.Material> = { ...(sharedPodMaterials(texSize) as Record<string, THREE.Material>), glass: canopyGlass(opts?.kit?.canopy ?? 0) };
  const glowCol = new THREE.Color(colors[2]);
  const linkCol = new THREE.Color(binderTint(def, colors[2]));
  const pilot = PILOTS.find(p => p.id === def.pilotId) ?? PILOTS[0];
  const suit = suitMaterial(pilot.color), skin = skinMaterial(pilot.skin);

  const group = new THREE.Group(); const body = new THREE.Group(); group.add(body);

  // ==================== SHARED-PIPELINE, ARTICULATED 2-LOD OPPONENT POD ====================
  if (isOpponent) {
    const A = assembleRival(def, seg, pilot.head, colors, opts?.pattern, kit);
    const animate = rig(A, pilot.skill*27);
    body.position.z = A.bodyZ;
    const oppHull = sharedOpponentHullMaterial(1024, relief);
    const oppFlame = sharedOpponentFlameMaterial();
    const oppBinder = sharedOpponentBinderMaterial();
    const oppGlow = getOppGlow();
    const shadowMeshes: THREE.Mesh[] = [];
    const engines: THREE.Object3D[] = [];

    // Two articulated stages share one pose: the near model and, on Ultra and Extrem, the lighter middle one (`A.mid`). `detail` holds both.
    const M = A.mid, detail = new THREE.Group(), nearGrp = new THREE.Group(), midGrp = new THREE.Group(); body.add(detail); detail.add(nearGrp); if (M) { midGrp.visible = false; detail.add(midGrp); }
    const animateMid = M && rig(M, pilot.skill*27), midEngines: THREE.Object3D[] = [];
    const lamps = lampSockets(def.id, A, seg, kit.intake, detail);
    const hiders: Hider[] = [], nearHiders: Hider[] = [], oppAt = new Map<string, THREE.Mesh>(); // meshes that carry Bruchteile; those of the near stage by bucket
    const sootMeshes: { m: THREE.Mesh; where: 'cockpit' | number }[] = []; // hull meshes: soot per mesh (userData.scorch)
    const hotMeshes: { m: THREE.Mesh; side: number }[] = [];               // metals that glow at the nozzle (userData.glow)
    const plumes: { m: THREE.Mesh; side: number }[] = [];                  // one merged plume mesh per engine side (userData.power)
    const addBuckets = (buckets: Map<string, THREE.BufferGeometry>, parent: THREE.Object3D, where: 'cockpit' | number, breaks = A.breaks) => {
      for (const [k, mg] of buckets) {
        const mat = mg.hasAttribute('aFinish') ? (k === 'steel' ? shared.castAlloy : shared.trimAlloy)
          : k === 'hull' ? oppHull : k === 'glow' ? oppGlow : k === 'suit' ? suit : k === 'skin' ? skin : shared[k];
        if (!mat) continue;
        const m = new THREE.Mesh(mg, mat);
        const fx = k === 'glow' || k === 'glass';
        const cast = OPP_SHADOW_KEYS.has(k);
        m.castShadow = cast; m.receiveShadow = !fx;
        if (cast) shadowMeshes.push(m);
        if (k === 'glass') m.renderOrder = 1;
        m.userData.glow = 0; if (where !== 'cockpit' && k !== 'hull') hotMeshes.push({ m, side: A.banks[where].side });
        if (k === 'hull') { m.userData.scorch = 0; m.userData.flapAngle = 0; m.userData.flapTilt = 0; m.userData.flapSteer = 0; m.userData.flapVane = 0; m.userData.flapRun = 0; sootMeshes.push({ m, where }); }
        parent.add(m);
        const rg = rangesIn(breaks, where, k), run = where === 'cockpit' && (breaks === A.breaks ? A : A.mid)?.pilotRuns.get(k); if (run && run.count) rg.push({ id: PILOT, ...run });
        const h = rg.length ? new Hider(m, rg) : null; if (h) hiders.push(h);
        if (breaks === A.breaks) { oppAt.set(`${where}/${k}`, m); if (h) nearHiders.push(h); }
      }
    };

    // Articulated Left & Right engine groups pivoted at each bank's true 3D centroid!
    const oppPetals: { m: THREE.Mesh; side: number; engines: number[] }[] = []; let oppBoost = 0, oppThr = 0;
    const oppRotors: { m: THREE.Mesh; spin: number; engine: number; geo: THREE.BufferGeometry; lost?: THREE.BufferGeometry }[] = []; // open rotors turn on Gegner pods too (shared material, own mesh)
    const oppPivots: THREE.Vector3[] = [];
    for (const S of M ? [A, M] : [A]) S.banks.forEach((bank, bi) => {
      if (S === A) oppPivots.push(bank.pivot);
      const grp = new THREE.Group(); grp.position.copy(bank.pivot); (S === A ? nearGrp : midGrp).add(grp); (S === A ? engines : midEngines).push(grp);
      addBuckets(bank.buckets, grp, bi, S.breaks);
      for (const r of bank.rotors) { const rm = new THREE.Mesh(coat(r.geo,A.owned), shaftMat); rm.name = `Rotor-${r.engine}`; rm.rotation.z = r.engine*0.7; rm.position.copy(r.pos); if (r.turn) rm.rotation.y = Math.PI / 2; rm.castShadow = false; rm.receiveShadow = true; grp.add(rm); oppRotors.push({ m: rm, spin: r.spin, engine: r.engine, geo: rm.geometry, lost: r.lost && coat(r.lost,A.owned) }); }
      if (bank.petals) {
        const pm = new THREE.Mesh(bank.petals, petalMaterial());
        pm.userData.open = nozzleAperture(0, 0); pm.userData.heat = 0; pm.userData.gimbal = new THREE.Vector2(0, 0); pm.userData.glowCol = glowCol.clone();
        grp.add(pm);
        oppPetals.push({ m: pm, side: bank.side, engines: bank.rotors.map(r => r.engine) });
      }
      if (bank.flames) {
        // near Gegner on Ultra and Extrem get the marched jet of the player, the middle stage keeps its cones
        const runs = S === A && quality >= 3 ? jetRuns(bank.flames) : [], boxed = runs.length > 0, jets = boxed ? jetBoxes(runs, glowCol, jetLook(def.id)) : bank.flames; if (boxed) A.owned.push(jets);
        const fm = new THREE.Mesh(jets, boxed ? rivalPlume(podSharedTime) : oppFlame);
        fm.renderOrder = 2;
        fm.userData = { power: 1, pinch: 0.2, jetPhase: drive.bank(bank.side).phase, aim: drive.aim, reach: 1, open: 0, ...rivalLook(jetLook(def.id)) };
        grp.add(fm); plumes.push({ m: fm, side: bank.side });
        const rg: PartRange[] = []; for (const [id, sh] of S.breaks) for (const f of sh.flames) if (f.bank === bi) { const k = boxed ? runs.findIndex(j => j.start === f.start) : -1; rg.push(k < 0 ? { id, start: f.start, count: f.count } : { id, start: JET_INDEX * k, count: JET_INDEX * runs.filter(j => j.start >= f.start && j.start < f.start + f.count).length }); } // plumes of engines that can flame out
        if (rg.length) hiders.push(new Hider(fm, rg));
      }
    });
    // Cockpit + cables + extras
    addBuckets(A.cockpit, nearGrp, 'cockpit'); if (M) addBuckets(M.cockpit, midGrp, 'cockpit', M.breaks);
    const frames = bankFrames(engines, oppPivots, steerRig.pose);
    const actuate = pressureMotion(engines, drive);
    if (A.ride) for (const r of oppRotors) r.m.userData.rides = r.engine;
    const binderMeshes = [...A.binders.map(b => [b.geo, nearGrp] as const), ...(M?.binders ?? []).map(b => [b.geo, midGrp] as const)].map(([geo, parent]) => {
      const bm = new THREE.Mesh(geo, oppBinder);
      bm.userData = { bankL: frames.left, bankR: frames.right, shift: 0, boost: 0, instability: 0, field: drive.field };
      bm.renderOrder = 3; parent.add(bm); return bm;
    });
    const lamp = quality >= 3 && A.binders.length ? new BinderLight(nearGrp, binderMiddle(A.binders.map(b => b.geo))) : null;

    // Far LOD (> 48 m): 3 shared-material draws
    const farGrp = new THREE.Group(); farGrp.visible = false; body.add(farGrp);
    const fhM = new THREE.Mesh(A.far.hull, getOppFarHull()); fhM.receiveShadow = true; farGrp.add(fhM);
    const farDark = new THREE.Mesh(A.far.dark, shared.dark); farDark.userData.glow = 0; farGrp.add(farDark);
    const farLight = new THREE.Mesh(A.far.glow, distantExhaust());
    farLight.userData.power = 1; farLight.userData.lost = 0;
    farGrp.add(farLight);

    // Before the start every stage goes through every pass once, seen or not. What the warm-up leaves out is made when it is first drawn: 1.6 ms for each mesh and
    // pass, over 100 ms when a Gegner changes its stage in the middle of the race (measured on Ultra, issue 32, 30.12.2026).
    const culled = new Map<THREE.Object3D, boolean>();
    const setDistance = (d: number, forceAll = false) => {
      if (forceAll) {
        detail.visible = nearGrp.visible = midGrp.visible = farGrp.visible = true; for (const m of shadowMeshes) m.castShadow = true; fhM.castShadow = true;
        if (!culled.size) body.traverse(o => { if ((o as THREE.Mesh).isMesh) { culled.set(o, o.frustumCulled); o.frustumCulled = false; } }); return;
      }
      if (culled.size) { culled.forEach((was, o) => { o.frustumCulled = was; }); culled.clear(); }
      // the middle stage takes over at 22 m and hands on to the far one at 60 m (× „Gegner-Pod-Detail“); without it the near one stays up to 48 m
      // (never beyond 100 m: there a pod is 150 pixels long, the far stage is measured from the near one and takes 3 draws instead of 27, in every pass)
      const useNear = d < (M ? 22 : 48) * podLodScale, useMid = !!M && !useNear && d < Math.min(100, 60 * podLodScale);
      nearGrp.visible = useNear; midGrp.visible = useMid; detail.visible = useNear || useMid;
      farGrp.visible = !detail.visible && d < 520 * Math.max(1, podLodScale);
      const wantSh = d < 78 * Math.min(2, podLodScale);
      if (detail.visible) for (let i = 0; i < shadowMeshes.length; i++) shadowMeshes[i].castShadow = wantSh;
      else fhM.castShadow = wantSh;
    };
    const floatStack = A.ride ? floatingEngines(detail, A.ride) : undefined;
    let left = 0, right = 0, basePL = 0, basePR = 0, baseRB = 0, wake: Readonly<Wake> = AWAKE; const drop = sinks(Math.min(lowest(A.cockpit), ...A.banks.map(b => lowest(b.buckets, b.pivot.y))));
    const applyOppBanks = () => { frames.apply(left, right, basePL, basePR, baseRB); midEngines.forEach((e, i) => { e.position.copy(engines[i].position); e.rotation.copy(engines[i].rotation); }); };
    const setEngineMotion = (yL: number, yR: number, pitchL: number, pitchR: number, rollBank: number) => {
      left = yL; right = yR; basePL = pitchL; basePR = pitchR; baseRB = rollBank;
      if (detail.visible) applyOppBanks();
    };
    // rivals: nozzle petals contract progressively with throttle and boost. `dmgL` / `dmgR` are HEALTH fractions like on the player pod.
    const update = (t: number, throttle = 0, boost = 0, airbrake = 0, dmgL = 1, dmgR = 1, heat = 0, driver?: Driver) => {
      airbrake = Math.max(airbrake, wake.flap); body.position.y = -drop * (1 - wake.lift);
      const dtR = servos.step(t, driver?.steer ?? 0, driver?.input?.brake ?? 0, airbrake, Math.max(0, throttle), boost, driver?.pitch ?? 0);
      const sp = steerRig.step(t, driver?.steer ?? 0, driver?.rollCtl ?? 0, throttle, boost, driver?.input?.brake ?? 0, airbrake, left, right, driver?.slideK ?? 0, 0.78);
      if (detail.visible) {
        float(t, driver, throttle, boost, dmgL, dmgR, left, right); applyOppBanks();
        if (nearGrp.visible) { battle(t, dtR, dmgL * 100, dmgR * 100, driver); animate(t, throttle, boost, airbrake, driver, wake.cheer); work?.shell.step(driver?.structure, dmgL, dmgR); }
        if (midGrp.visible) animateMid?.(t, throttle, boost, airbrake, driver, wake.cheer);
        for (const { m, where } of sootMeshes) {
          if (where !== 'cockpit') { m.userData.flapAngle = servos.angle(A.banks[where].side) * (1 + buzz(A.layout, t, where)); m.userData.flapTilt = servos.tilt; m.userData.flapSteer = servos.steer(A.banks[where].side); m.userData.flapVane = servos.vanes; m.userData.flapRun = servos.run(A.banks[where].side); }
        }
        floatStack?.(t, left + sp.liftL, right + sp.liftR); if (nearGrp.visible) A.moveCables(frames.left, frames.right, t); if (midGrp.visible) M?.moveCables(frames.left, frames.right, t)
      }
      podSharedTime.value = t;
      oppThr += (Math.max(0, throttle) - oppThr) * Math.min(1, dtR * (throttle > oppThr ? 7 : 4.5));
      oppBoost += (boost - oppBoost) * Math.min(1, dtR * (boost > oppBoost ? 9 : 4.5));
      drive.step(dtR, t, oppThr, oppBoost, heat, sp);
      if (nearGrp.visible) actuate(Math.max(airbrake, driver?.input?.brake ?? 0));
      farLight.userData.power = (0.61 + 0.27*throttle + 0.29*oppBoost) * wake.spool;
      farLight.userData.lost = engineOut.reduce((mask, lost, i) => lost ? mask | (1 << i) : mask, 0);
      if (detail.visible) { // damage look: soot per engine side, weaker and sputtering plumes below 35 % / 15 % health
        const hpMin = Math.min(dmgL, dmgR);
        for (const h of hotMeshes) { const b = drive.bank(h.side); h.m.userData.glow = Math.min(1, 0.34 * b.throttle + 0.34 * b.boost + 0.5 * Math.max(0, heat - 0.35) + 1.6 * Math.max(0, heat - 0.8)); }
        for (let i = 0; i < sootMeshes.length; i++) { const s = sootMeshes[i]; s.m.userData.scorch = s.where === 'cockpit' ? Math.min(0.6, (1 - hpMin) * 0.6) : Math.min(1, (1 - (A.banks[s.where].side < 0 ? dmgL : dmgR)) * 1.1); }
        for (const link of binderMeshes) {
          link.userData.shift = sp.shift; link.userData.boost = oppBoost;
          link.userData.instability = Math.max(0.8 * (1 - wake.binder), Math.max(0, 0.55 - hpMin) / 0.55); link.visible = wake.binder > 0.1;
        }
        if (nearGrp.visible) lamp?.set(wake.binder * (0.62 + 0.34 * oppThr + 0.52 * oppBoost) * (1.05 + 0.2 * Math.sin(t * 37 + A.layout.engines[0].x) * Math.sin(t * 13.3)), linkCol);
        for (let i = 0; i < plumes.length; i++) {
          const { side, m } = plumes[i], bank = drive.bank(side), hp = side < 0 ? dmgL : dmgR;
          const sputter = hp < 0.15 ? 0.35 + 0.55 * Math.abs(Math.sin(t * (41 + i * 6))) : 1;
          m.userData.power = (0.48 + 0.38 * bank.throttle + 0.34 * bank.boost) * (hp < 0.35 ? 0.55 + 0.45 * hp / 0.35 : 1) * sputter * wake.spool;
          m.userData.pinch = bank.pinch;
          m.userData.open = THREE.MathUtils.lerp(-0.5, bank.open, wake.spool);
          m.userData.reach = bank.length * sputter * (0.3 + 0.7 * wake.spool);
        }
      }
      for (let i = 0; i < oppPetals.length; i++) {
        const p = oppPetals[i], dead = p.engines.length > 0 && p.engines.every(ei => engineOut[ei]);
        const bank = drive.bank(p.side);
        p.m.userData.open = dead ? 0.84 : THREE.MathUtils.lerp(-0.5, bank.open, wake.spool);
        p.m.userData.heat = dead ? 0 : bank.heat;
        (p.m.userData.gimbal as THREE.Vector2).set(dead ? 0 : sp.gimbalX, dead ? 0 : sp.gimbalY);
      }
      const angle = shaft.step(t, throttle, boost) * wake.spool;
      if (detail.visible) for (const r of oppRotors) if (!engineOut[r.engine]) r.m.rotation.z += shaftAdvance(angle,r.spin,A.layout.engines[r.engine].spec.blades);
    };
    // Bruchteile: geometry is cut out of the shared-material meshes (no extra draws, no extra pipelines); a rotor swaps to its damaged twin
    const engineOut = A.layout.engines.map(() => false); if (A.ride) A.ride.out = engineOut;
    // loose panels, torn edges and clamps: on Ultra and Extrem, on the near stage only
    const model = damageModel(def.id), axis = axisFinder(A.layout, w => (w === 'cockpit' ? undefined : A.banks[w].pivot)); let gone = 0;
    const loose = quality >= 3 ? new LooseParts(model.parts, A.breaks, (where, key) => { const m = oppAt.get(`${where}/${key}`), h = m && nearHiders.find(q => q.is(m)); return m && h ? { m, full: h.whole } : undefined; }, (id, off) => { for (const h of nearHiders) if (h.set(id, off)) h.apply(); }, axis.body, 2) : null;
    const scars = quality >= 3 ? new Scars({ id: def.id, parts: model.parts, breaks: A.breaks, banks: A.banks.length, middle: axis.local, fine: false, material: shared.steel, parent: w => (w === 'cockpit' ? nearGrp : engines[w]), keep: g => A.owned.push(g), bend: animate.bend,
      intact: w => wholeBuckets(w === 'cockpit' ? A.cockpit : A.banks[w].buckets, k => { const m = oppAt.get(`${w}/${k}`); return m && nearHiders.find(q => q.is(m)); }) }) : null;
    const battle = (t: number, dt: number, hpL: number, hpR: number, driver?: Driver) => { if (!loose || !scars) return; loose.step(t, hpL, hpR, gone, driver?.vel ? Math.hypot(driver.vel.x, driver.vel.z) : 0); scars.step(dt, gone, loose.held); };
    const switchParts = partsSwitch(def.id, A.breaks, hiders, (_id, lost, sh) => {
      for (const e of sh.engines) engineOut[e] = lost;
      for (const e of sh.fans) for (const r of oppRotors) if (r.engine === e && r.lost) r.m.geometry = lost ? r.lost : r.geo;
    });
    const setParts = (mask: number) => { gone = mask; switchParts(mask); };
    const partBody = (i: number, out: THREE.Vector3) => { const sh = A.breaks.get(damageModel(def.id).parts[i]?.id ?? ''); return sh ? out.copy(sh.center) : out.set(0, 0, 0); };
    const dispose = () => { loose?.dispose(); A.owned.forEach(g => g.dispose()); };
    const metals = new Set<THREE.Material>([shared.castAlloy, shared.trimAlloy, shared.steel, shared.dark, shared.copper, shared.chrome, shared.carbon]);
    const wreck = (side: -1 | 0 | 1) => {
      const close = nearGrp.visible || !M, E = close ? engines : midEngines, empty = (on: boolean) => { for (const h of hiders) if (h.set(PILOT, on)) h.apply(); }; empty(true); applyOppBanks();
      const out = wreckPieces([...A.banks.map((b, i) => ({ side: b.side, root: E[i] })), { side: 0 as const, root: close ? nearGrp : midGrp, flat: true }].filter(q => q.side === side), m => (m.material === oppHull ? { mat: oppHull, data: { scorch: SOOT, flapAngle: m.userData.flapAngle ?? 0, flapTilt: m.userData.flapTilt ?? 0, flapSteer: m.userData.flapSteer ?? 0, flapVane: m.userData.flapVane ?? 0, flapRun: m.userData.flapRun ?? 0, glow: 0 }, hull: true }
        : metals.has(m.material as THREE.Material) || m.material === shaftMat ? { mat: m.material as THREE.Material, data: { glow: 1 } } : oppPetals.some(p => p.m === m) ? { mat: m.material as THREE.Material, data: { ...m.userData, heat: 1, glow: 1 } } : null));
      empty(false); return out;
    };
    const exhaustWorld = bindExhaust(A, body, engines, detail, drive.aim), work = bodywork(A, colors, hiders), scuffs = new Scuffs([...A.banks, { pivot: new THREE.Vector3(), side: 0, buckets: A.cockpit }]);
    return { scrape: scraper((z, nx, nz, speed) => scuffs.rub(z, nx, nz, speed), body), clearMarks: () => scuffs.clear(), sheets: work, wreck, wake: w => { wake = w; }, group, body, engines, drive, lamps, smoke: engineOut.map(() => new EngineSmoke()), exhaustLocal: A.exhaustLocal, exhaustWorld, eye: A.eye, hood: A.hood, hotSpots: hotSpots(A.layout, A.banks, seg), air, update, setEngineMotion, setDistance, setParts, engineOut, partBody, fragments: fragmentSource(A, def.id, colors), dispose };
  }

  // ==================== FULL HERO PLAYER / HANGAR POD ====================
  const A = assembleHero(def, seg, pilot.head, kit);
  const lamps = lampSockets(def.id, A, seg, kit.intake);
  const animate = rig(A, pilot.skill*27);
  const axis = axisFinder(A.layout, w => (w === 'cockpit' ? undefined : A.banks[w].pivot));
  body.position.z = A.bodyZ;
  const liv = opts?.pattern !== undefined && opts.pattern >= 0 ? opts.pattern : A.layout.livery;
  const hullL = hullMaterial(colors[0], colors[1], colors[2], liv, texSize, fin, opts?.partColor, relief);
  const hullR = hullMaterial(colors[0], colors[1], colors[2], liv, texSize, fin, opts?.partColor, relief);
  const hullC = hullMaterial(colors[0], colors[1], colors[2], liv, texSize, fin, undefined, relief);
  const ckGrp = new THREE.Group(); // cockpit hangs on its cables and sways (setCockpitSway)
  const glow = new THREE.MeshBasicMaterial({ color: glowCol.clone().multiplyScalar(1.2) });
  // From „Hoch“ on the pod marches through its jets (render/exhaust.ts): one hull per nozzle instead of two cones, the gas of each racer behaves its own way (podJets.ts).
  const nozzles = A.banks.flatMap(b => b.engines.map(e => e.geo)), gas = jetLook(def.id), jetGeo = seg >= 24 ? plumeBox(nozzles.reduce((a, e) => (jetOf(e.flameOuter).len > jetOf(a.flameOuter).len ? e : a)).flameOuter, gas.wide) : null; if (jetGeo) { jetGeo.computeBoundingSphere(); jetGeo.boundingSphere!.radius *= 2.2; } // (`reach` stretches the jet)
  const jet = jetGeo?.userData.jet as JetSize | undefined; if (jetGeo) A.owned.push(jetGeo);
  const plume = (core: boolean): THREE.Material => (jet ? plumeMaterial(glowCol, jet, Math.round((seg >= 56 ? 24 : seg >= 40 ? 16 : 11) * (jet.split ? 1.9 : 1)), gas) : flameMaterial(glowCol, core));
  const flameL = plume(false), flameR = plume(false), coreL = jet ? flameL : plume(true), coreR = jet ? flameR : plume(true);
  const cabMat = cableFlexMaterial();
  const cabLift = cabMat.userData.uLift as { value: THREE.Vector2 };
  const cabBankL = cabMat.userData.uBankL as { value: THREE.Matrix4 };
  const cabBankR = cabMat.userData.uBankR as { value: THREE.Matrix4 };
  const cabFlex = cabMat.userData.uFlex as { value: THREE.Vector4 };
  const cabMount = cabMat.userData.mount as { value: THREE.Matrix4 };
  const own: THREE.Material[] = [hullL, hullR, hullC, glow, flameL, coreL, flameR, coreR, cabMat];
  // the player's cockpit is lit by its own instruments: copies of the shared materials with a lamp of their own
  const cabin = A.gauges ? cabinMaterials(shared) : null; if (cabin) Object.values(cabin.mats).forEach(m => own.push(m));
  const matFor = (k: string, hull: THREE.Material, inside = false) => (k === 'hull' ? hull : k === 'glow' ? glow : k === 'suit' ? suit : k === 'skin' ? skin : (inside && cabin?.mats[k]) || shared[k]);

  const hiders: Hider[] = []; // meshes that carry Bruchteile or the pilot
  const hotMeshes: { m: THREE.Mesh; side: number }[] = []; // metals that glow at the nozzle (userData.glow)
  const meshAt = new Map<string, THREE.Mesh>(); // merged mesh of each bucket, for parts that come loose
  const addMeshes = (parts: Map<string, THREE.BufferGeometry>, parent: THREE.Object3D, hull: THREE.Material, where: 'cockpit' | number) => {
    const made: { k: string; m: THREE.Mesh }[] = [];
    for (const [k, g] of parts) {
      const mat = matFor(k, hull, where === 'cockpit'); if (!mat) continue;
      const m = new THREE.Mesh(g, mat); const fx = k === 'glow' || k === 'glass';
      m.castShadow = !fx && SHADOW_KEYS.has(k); m.receiveShadow = !fx; m.userData.glow = 0; meshAt.set(`${where}/${k}`, m);
      if (where !== 'cockpit' && k !== 'hull') hotMeshes.push({ m, side: A.banks[where].side });
      if (k === 'glass') m.renderOrder = 1; parent.add(m); made.push({ k, m });
      const rg = rangesIn(A.breaks, where, k);
      if (where === 'cockpit') { const start = A.pilotStart.get(k); if (start !== undefined && g.index && start < g.index.count) rg.push({ id: PILOT, start, count: g.index.count - start }); } // the pilot's triangles are the last ones
      if (rg.length) hiders.push(new Hider(m, rg));
    }
    return made;
  };

  const engines: THREE.Object3D[] = [];
  const veils: THREE.Mesh[] = []; // the smear of each wheel at full speed (podVeil.ts)
  const fans: THREE.Mesh[] = []; const fanGeo: { fan: THREE.BufferGeometry; lost?: THREE.BufferGeometry }[] = [];
  const flaps: { m: THREE.Object3D; geo: THREE.BufferGeometry; pivot: THREE.Vector3; sign: number; side: number; gain: number; /** 1 on top of the engine, -1 below */ up: number; axis: THREE.Vector3; mark: number }[] = [];
  const ramMeshes: { m: THREE.Mesh; side: number }[] = [];
  const hwMeshes: { m: THREE.Mesh; side: number }[] = [];
  const petals: { m: THREE.Mesh; engine: number; side: number }[] = []; // (`m`: the hinge group of a flap)
  const flames: { m: THREE.Mesh; side: number; engine: number; core: boolean; flat: boolean; /** marched: size and mouth of its nozzle travel with the mesh */ own: boolean }[] = [];
  /** engines that have flamed out (Bruchteile of the multi-engine racers) */
  const engineOut = A.layout.engines.map(() => false); if (A.ride) A.ride.out = engineOut;
  const hc = new THREE.Color(), hot = new THREE.Color('#ff5a1a'); let pulseAt = 0;

  const heroPivots: THREE.Vector3[] = [];
  /** per bank: the geometry drawn with the hull material (Treffermarken are put on its skin) */
  const skins: (THREE.BufferGeometry | undefined)[] = [], signs: { g: THREE.BufferGeometry; full: ArrayLike<number>; runs: SignRun[] }[] = []; // (signs on sheets that can come off)
  const marks = seg >= 28 ? markMaterial({ ...def, colors: [colors[0], colors[1], colors[2]] }, texSize >= 1024) : null; if (marks) own.push(marks);
  A.banks.forEach((bank, bi) => {
    const side = bank.side;
    heroPivots.push(bank.pivot);
    const engGrp = new THREE.Group(); engGrp.position.copy(bank.pivot); body.add(engGrp); engines.push(engGrp);
    const hull = side < 0 ? hullL : hullR;
    /** emblem, name and warnings of these engines: one mesh, it bends with the skin after a hit */
    const letter = (list: { off: THREE.Vector3; geo: typeof bank.engines[number]['geo']; index?: number }[]) => {
      const g = marks && marksOf(withTrim(def.id, kit.trim), list.map(e => ({ off: e.off, geo: e.geo, out: outwards(bank.pivot.x + e.off.x), index: e.index })), seg >= 56); if (!g || !marks) return; if (g.userData.signs?.length) signs.push({ g, full: Array.from(g.index!.array), runs: g.userData.signs as SignRun[] });
      const m = new THREE.Mesh(g, marks); m.name = 'Beschriftung'; m.renderOrder = 1; m.castShadow = false; m.receiveShadow = true; engGrp.add(m); A.owned.push(g); animate.bend(bi, g);
    };
    for (const { index, off, geo: eg, flaps: egFlaps } of bank.engines) {
      const firstChild = engGrp.children.length;
      const fan = new THREE.Mesh(coat(eg.fan,A.owned), shaftMat); fan.name = `Rotor-${index}`; fan.rotation.z = index*0.7; fan.position.set(off.x, off.y + (eg.fanY ?? 0), off.z + eg.fanZ); if (eg.fanTurn) fan.rotation.y = Math.PI / 2;
      fan.castShadow = !!eg.openRotor; fan.receiveShadow = !!eg.openRotor; fan.userData.spin = eg.fanSpin ?? 1; fan.userData.engine = index; engGrp.add(fan); fans.push(fan); fanGeo[index] = { fan: fan.geometry, lost: eg.fanLost && coat(eg.fanLost,A.owned) }; // a big open rotor throws a shadow, an enclosed fan does not
      if (seg >= 40) {
        if (!eg.spinner.boundingBox) eg.spinner.computeBoundingBox();
        const disc = veilGeometry(eg.fan, eg.spinner.boundingBox!.max.x, !!eg.openRotor);
        if (disc) { A.owned.push(disc); const vm = new THREE.Mesh(disc, veilMaterial()); vm.name = `Schleier-${index}`; vm.position.copy(fan.position); vm.rotation.y = fan.rotation.y; vm.renderOrder = 1; vm.castShadow = false; vm.visible = false; vm.userData = { veil: 0, engine: index, spin: eg.fanSpin ?? 1 }; engGrp.add(vm); veils.push(vm); }
      }
      {
        const pm = new THREE.Mesh(eg.petals, petalMaterial());
        pm.position.copy(off); pm.userData.open = nozzleAperture(0, 0); pm.userData.heat = 0; pm.userData.gimbal = new THREE.Vector2(0, 0); pm.userData.glowCol = glowCol.clone();
        pm.castShadow = false; pm.receiveShadow = true; engGrp.add(pm); petals.push({ m: pm, engine: index, side });
      }
      for (const f of egFlaps) { // a flap turns on a hinge group; its geometry stays in bank space, so the hull's Treffermarken land on it where they should
        const hinge = new THREE.Group(); hinge.position.copy(f.hinge); const m = new THREE.Mesh(f.geo, hull); m.position.copy(f.hinge).negate();
        const axis = new THREE.Vector3(Math.cos(f.phi), -Math.sin(f.phi), 0);
        m.castShadow = false; m.receiveShadow = true; hinge.add(m); engGrp.add(hinge);
        flaps.push({ m: hinge, geo: f.geo, pivot: bank.pivot, sign: f.sign, side, gain: f.gain ?? 1, up: Math.cos(f.phi), axis, mark: f.mark ?? 0 });
      }
      for (const core of jet ? [false] : [false, true]) {
        if (!jetGeo) for (const g of [eg.flameCore, eg.flameOuter]) if (!g.attributes.aJet) g.setAttribute('aJet', g.attributes.position.clone());
        const m = new THREE.Mesh(jetGeo ?? (core ? eg.flameCore : eg.flameOuter), side < 0 ? (core ? coreL : flameL) : (core ? coreR : flameR));
        m.position.set(off.x, off.y, off.z + eg.flameZ); m.renderOrder = 2; engGrp.add(m);
        Object.assign(m.userData, jet ? jetData(jetOf(eg.flameOuter), gas.long) : { slim: new THREE.Vector2(1, 1), open: 0, reach: 1 }); if (!jet) m.frustumCulled = false; // (the shader moves its corners)
        flames.push({ m, side, engine: index, core, flat: !!eg.hard.nozzle.slot, own: !!jet });
      }
      if (A.ride) letter([{ off, geo: eg }]);
      if (A.ride) for (let i = firstChild; i < engGrp.children.length; i++) engGrp.children[i].userData.rides = index;
    }
    if (!A.ride) letter(bank.engines);
    if (bank.flapHardware) {
      const hw = new THREE.Mesh(bank.flapHardware, flapHardwareMaterial());
      hw.userData.flapAngle = 0; hw.userData.flapTilt = 0; hw.userData.flapSteer = 0; hw.userData.flapVane = 0; hw.userData.flapRun = 0; hw.castShadow = false; hw.receiveShadow = true;
      engGrp.add(hw); hwMeshes.push({ m: hw, side });
    }
    if (bank.rams) {
      const rm = new THREE.Mesh(bank.rams, flapRamMaterial());
      rm.userData.flapAngle = 0; rm.userData.flapTilt = 0; rm.userData.flapSteer = 0; rm.userData.flapVane = 0; rm.userData.flapRun = 0; rm.castShadow = false; rm.receiveShadow = true;
      engGrp.add(rm); ramMeshes.push({ m: rm, side });
    }
    skins[bi] = addMeshes(bank.buckets, engGrp, hull, bi).find(x => x.k === 'hull')?.m.geometry;
  });

  // Cockpit + GPU-flexing control cables. `ckView` carries the enlargement of the cockpit camera.
  const ckView = new THREE.Group(); ckGrp.add(ckView); body.add(ckGrp);
  const ckMeshes = addMeshes(A.cockpit, ckView, hullC, 'cockpit');
  // three live dash lamps (boost · heat · damage): one small vertex-coloured mesh
  let lampCol: THREE.BufferAttribute | null = null; const lampNow = new Float32Array(9).fill(-1);
  if (A.lamps) { const lm = new THREE.Mesh(A.lamps, getOppGlow()); ckView.add(lm); lampCol = A.lamps.attributes.color as THREE.BufferAttribute; }
  const setLamp = (i: number, r: number, g: number, b: number) => {
    if (!lampCol || (lampNow[i * 3] === r && lampNow[i * 3 + 1] === g && lampNow[i * 3 + 2] === b)) return;
    lampNow[i * 3] = r; lampNow[i * 3 + 1] = g; lampNow[i * 3 + 2] = b;
    for (let v = i * LAMP_VERTS; v < (i + 1) * LAMP_VERTS; v++) lampCol.setXYZ(v, r, g, b);
    lampCol.needsUpdate = true;
  };
  // instruments: one mesh, its numbers are uniforms
  const gauges = A.gauges && new GaugeRig(); let holo: THREE.Mesh | null = null; // (seen from the seat only: from outside the panes would hang before the pilot's face)
  if (A.gauges && gauges) { const gm = gaugeMaterial(gauges, new THREE.Color(...consoleLight(A.layout.cockpit.design ?? def.id)), linkCol); own.push(gm); const m = new THREE.Mesh(A.gauges, gm); m.name = 'Instrumente'; m.castShadow = m.receiveShadow = false; ckView.add(m);
    const hg = HOLO[def.id] && holoGeometry(def.id, A.gauges, A.eye); if (hg) { A.owned.push(hg); const hm = holoMaterial(def.id, gauges, new THREE.Color(...consoleLight(A.layout.cockpit.design ?? def.id)), linkCol); own.push(hm); const h = new THREE.Mesh(hg, hm); h.name = 'Projektion'; h.visible = false; holo = h; h.renderOrder = 4; h.castShadow = h.receiveShadow = false; ckView.add(h); }
  }
  const cabinTone = new THREE.Color(...consoleLight(A.layout.cockpit.design ?? def.id)), cabinRed = new THREE.Color(1, 0.09, 0.03);
  if (cabin && A.gauges) { const box = A.gauges.boundingBox ?? (A.gauges.computeBoundingBox(), A.gauges.boundingBox!); box.getCenter(cabin.at.value).lerp(A.eye, 0.34); (hullC.userData.u as HullU).uArc.value.set(cabin.at.value.x, cabin.at.value.y, cabin.at.value.z, 0.09); }
  const scars = seg >= 28 ? new Scars({ id: def.id, parts: damageModel(def.id).parts, breaks: A.breaks, banks: A.banks.length, middle: axis.local, fine: seg >= 40, material: shared.steel, parent: w => (w === 'cockpit' ? ckView : engines[w]), keep: g => A.owned.push(g), bend: animate.bend,
    intact: w => wholeBuckets(w === 'cockpit' ? A.cockpit : A.banks[w].buckets, k => { const m = meshAt.get(`${w}/${k}`); return m && hiders.find(q => q.is(m)); }) }) : null;
  const cabMesh = new THREE.Mesh(A.cables, cabMat); cabMesh.castShadow = false; cabMesh.receiveShadow = true; body.add(cabMesh);

  let binderU: FxU | null = null;
  if (A.binders.length) { // one material, one mesh per binder (X on the Quartett V-4)
    const bMat = binderMaterial(linkCol); own.push(bMat); binderU = bMat.userData.u as FxU;
    A.binders.forEach(g => {
      const bm = new THREE.Mesh(g, bMat); bm.renderOrder = 3; body.add(bm);
    });
  }
  const frames = bankFrames(engines, heroPivots, steerRig.pose);
  // light of the binder on the paint of both banks, thrown from the place where it is coupled in
  const arcs = A.binders.length ? A.banks.map(b => { const e = b.engines[0], u = (b.side < 0 ? hullL : hullR).userData.u as HullU; u.uArc.value.set(e.off.x - b.side * Math.abs(e.geo.binder.x), e.off.y + e.geo.binder.y, e.off.z + e.geo.binder.z, 0); return u; }) : [];
  const lamp = seg >= 40 && A.binders.length ? new BinderLight(body, binderMiddle(A.binders)) : null;
  const actuate = pressureMotion(engines, drive);
  let inside = false, ckBX = 0, ckBY = 0, ckBZ = 0;
  let hYL = 0, hYR = 0, hPL = 0, hPR = 0, hRB = 0;
  const syncSockets = () => {
    socketFrame(ckGrp, ckView, cabMount.value);
  };
  const applyCockpitPose = () => {
    const sp = steerRig.pose;
    const seat = inside ? 0.35 : 1; // (the pilot's eyes ride along: from the seat the same motion looks three times as large)
    ckGrp.position.set(ckBX, ckBY + sp.ckLift * seat, ckBZ);
    ckGrp.rotation.set(
      ckBZ * COCKPIT_SWAY.pitch + sp.ckPitch * seat,
      inside ? 0 : sp.ckYaw,
      -ckBX * COCKPIT_SWAY.roll + (inside ? 0 : sp.ckRollAdd),
      'YXZ'
    );
    syncSockets();
  };
  const setCockpitSway = (x: number, y: number, z: number) => {
    ckBX = x; ckBY = y; ckBZ = z;
    applyCockpitPose();
  };
  const setCockpitView = (on: boolean) => {
    if (on === inside) return; inside = on; if (holo) holo.visible = on;
    const kS = on ? A.viewScale : 1;
    ckView.scale.setScalar(kS); ckView.position.copy(A.eye).multiplyScalar(1 - kS); // p → eye + k·(p − eye)
    applyCockpitPose();
    for (const h of hiders) if (h.set(PILOT, on)) h.apply(); // the pilot is cut out of the cockpit meshes like a lost part
    for (const { k, m } of ckMeshes) if (SHADOW_KEYS.has(k)) m.castShadow = !on; // the enlarged cockpit must not throw an enlarged shadow
  };
  const applyHeroBanks = () => {
    const sp = steerRig.pose;
    frames.apply(hYL, hYR, hPL, hPR, hRB);
    cabLift.value.set(hYL + sp.liftL, hYR + sp.liftR);
    cabBankL.value.copy(frames.left); cabBankR.value.copy(frames.right);
    binderU?.uLift?.value.copy(cabLift.value);
    binderU?.uBankL?.value.copy(frames.left); binderU?.uBankR?.value.copy(frames.right);
  };
  const setEngineMotion = (yL: number, yR: number, pitchL: number, pitchR: number, rollBank: number) => {
    hYL = yL; hYR = yR; hPL = pitchL; hPR = pitchR; hRB = rollBank;
    applyHeroBanks();
  };

  const floatStack = A.ride ? floatingEngines(body, A.ride) : undefined;
  let thrK = 0, boostK = 0, glowH = 0, wake: Readonly<Wake> = AWAKE; const dropE = sinks(Math.min(...A.banks.map(b => lowest(b.buckets, b.pivot.y)))), dropC = sinks(lowest(A.cockpit));
  const qFlap = new THREE.Quaternion(), qDroop = new THREE.Quaternion(), zAxis = new THREE.Vector3(0, 0, 1);
  /** flame material: time, colour (`hc`) and power – called per frame, so no array is built for the four of them */
  const setFx = (m: THREE.Material, t: number, bank: DriveRig['left'], sputter: number) => {
    const u = m.userData.u as FxU; u.uTime.value = t; u.uColor.value.copy(hc);
    u.uPower.value = (0.48 + bank.throttle * 0.48 + bank.boost * 0.52) * sputter * wake.spool;
    if (u.uPinch) u.uPinch.value = bank.pinch;
    u.uPhase?.value.copy(bank.phase);
  };
  const update = (t: number, throttle: number, boost: number, airbrake: number, dmgL: number, dmgR: number, heat: number, driver?: Driver) => {
    podSharedTime.value = t; airbrake = Math.max(airbrake, wake.flap);
    animate(t, throttle, boost, airbrake, driver, wake.cheer); work?.shell.step(driver?.structure, dmgL, dmgR);
    const dtF = servos.step(t, driver?.steer ?? 0, driver?.input?.brake ?? 0, airbrake, Math.max(0, throttle), boost, driver?.pitch ?? 0);
    thrK += (Math.max(0, throttle) - thrK) * Math.min(1, dtF * (throttle > thrK ? 7 : 4.5));
    boostK += (boost - boostK) * Math.min(1, dtF * (boost > boostK ? 9 : 4.5));
    const stPose = steerRig.step(t, driver?.steer ?? 0, driver?.rollCtl ?? 0, throttle, boostK, driver?.input?.brake ?? 0, airbrake, hYL, hYR, driver?.slideK ?? 0);
    float(t, driver, thrK, boostK, dmgL, dmgR, hYL, hYR);
    if (wake.lift !== 1 || wake.seat !== 1) { stPose.liftL -= dropE * (1 - wake.lift); stPose.liftR -= dropE * (1 - wake.lift); stPose.ckLift = (driver?.pos ? stPose.ckLift : 0) - dropC * (1 - wake.seat); }
    floatStack?.(t, hYL + stPose.liftL, hYR + stPose.liftR);
    // idling: play in the bearings, the lines tremble
    const idle = (1 - Math.min(1, thrK * 3)) * wake.spool * (driver?.vel && driver.vel.x ** 2 + driver.vel.z ** 2 < 9 ? 1 : 0); if (idle > 0.01) { stPose.pitchL += idle * 0.0024 * Math.sin(t * 43); stPose.pitchR += idle * 0.0024 * Math.sin(t * 47 + 1); stPose.rollL += idle * 0.003 * Math.sin(t * 39 + 2); stPose.rollR += idle * 0.003 * Math.sin(t * 41); }
    loose?.step(t, dmgL * 100, dmgR * 100, gone, driver?.vel ? Math.hypot(driver.vel.x, driver.vel.z) : 0);
    scars?.step(dtF, gone, loose?.held ?? 0);
    applyHeroBanks();
    applyCockpitPose();
    cabFlex.value.set(stPose.cableSag + 0.34 * (1 - wake.cable), stPose.cableWhip + idle * 0.014 * Math.sin(t * 37), t, boostK);
    drive.step(dtF, t, thrK, boostK, Math.max(glowH, heat), stPose);
    actuate(Math.max(airbrake, driver?.input?.brake ?? 0));
    const spL = dmgL < 0.15 ? 0.35 + 0.55 * Math.abs(Math.sin(t * 41)) : 1;
    const spR = dmgR < 0.15 ? 0.35 + 0.55 * Math.abs(Math.sin(t * 47 + 1)) : 1;
    // The jet stands on the lip of its nozzle, whose flaps follow `open`; behind it the thrust draws it out into a lance.
    for (let i = 0; i < flames.length; i++) {
      const f = flames[i]; const sp = f.side < 0 ? spL : spR;
      const bank = drive.bank(f.side), exitR = 1 - bank.pinch, wRound = 0.54 + 0.58 * exitR;
      const sx = f.flat ? 0.86 + 0.18 * exitR : wRound, sy = f.flat ? 0.38 + 0.78 * exitR : wRound;
      const sz = bank.length * (f.core ? 0.92 + 0.48 * bank.pinch : 1.0) * (0.93 + 0.09 * Math.sin(t * 53 + i * 2.1)) * sp;
      f.m.visible = !engineOut[f.engine] && wake.spool > 0.04;
      f.m.rotation.copy(drive.rotation);
      const o = f.m.userData; o.reach = Math.max(0.05, sz * (0.3 + 0.7 * wake.spool)); o.open = THREE.MathUtils.lerp(-0.5, bank.open, wake.spool); if (!f.own) (o.slim as THREE.Vector2).set(sx, sy);
    }
    const thermal = Math.min(1, Math.max(0, heat - 0.6) * 2.5);
    hc.copy(glowCol).lerp(hot, thermal);
    setFx(flameL, t, drive.left, spL); setFx(coreL, t, drive.left, spL);
    setFx(flameR, t, drive.right, spR); setFx(coreR, t, drive.right, spR);
    glow.color.copy(hc).multiplyScalar((1.1 + boost * 0.3) * (0.15 + 0.85 * wake.binder) * (1 + (A.layout.pulse ?? 0) * Math.sin(pulseAt += dtF * (3.4 + 7 * heat))));
    const angle = shaft.step(t, throttle, boost) * wake.spool;
    for (const fan of fans) if (!engineOut[fan.userData.engine]) fan.rotation.z += shaftAdvance(angle, fan.userData.spin, A.layout.engines[fan.userData.engine].spec.blades);
    for (const v of veils) { const e = v.userData.engine as number; v.visible = (v.userData.veil = engineOut[e] ? 0 : veilAmount(shaft.speed * wake.spool, v.userData.spin, A.layout.engines[e].spec.blades)) > 0.02; }
    // Session 13: on a badly damaged pod the air-brake flaps rattle loose in the airstream
    // (dmgL / dmgR are HEALTH fractions: 1 = intact – the first version read them as damage and rattled on every healthy pod)
    // Per-engine battle damage: below 55 % HP on an engine, THAT engine's cowling flaps bend ajar, twist & shudder in the airstream!
    const dmgFL = Math.max(0, 0.55 - dmgL) / 0.55, dmgFR = Math.max(0, 0.55 - dmgR) / 0.55;
    for (let i = 0; i < petals.length; i++) {
      const p = petals[i], out = engineOut[p.engine];
      const bank = drive.bank(p.side);
      p.m.userData.open = out ? 0.84 : THREE.MathUtils.lerp(-0.5, bank.open, wake.spool);
      p.m.userData.heat = out ? 0 : bank.heat * (p.side < 0 ? spL : spR);
      (p.m.userData.gimbal as THREE.Vector2).set(out ? 0 : stPose.gimbalX, out ? 0 : stPose.gimbalY);
      (p.m.userData.glowCol as THREE.Color).copy(hc);
    }
    for (let i = 0; i < hwMeshes.length; i++) {
      hwMeshes[i].m.userData.flapAngle = servos.angle(hwMeshes[i].side); hwMeshes[i].m.userData.flapTilt = servos.tilt; hwMeshes[i].m.userData.flapSteer = servos.steer(hwMeshes[i].side); hwMeshes[i].m.userData.flapVane = servos.vanes; hwMeshes[i].m.userData.flapRun = servos.run(hwMeshes[i].side);
    }
    for (let i = 0; i < ramMeshes.length; i++) {
      ramMeshes[i].m.userData.flapAngle = servos.angle(ramMeshes[i].side); ramMeshes[i].m.userData.flapTilt = servos.tilt; ramMeshes[i].m.userData.flapSteer = servos.steer(ramMeshes[i].side); ramMeshes[i].m.userData.flapRun = servos.run(ramMeshes[i].side);
    }
    for (let i = 0; i < flaps.length; i++) {
      const flp = flaps[i], df = flp.side < 0 ? dmgFL : dmgFR;
      const ang = flp.sign * (servos.drive(flp.mark, flp.side, flp.up) * flp.gain * (1 + buzz(A.layout, t, i)) + (df > 0 ? (0.14 + 0.11 * Math.sin(t * 39 + i * 2.1)) * df : 0));
      qFlap.setFromAxisAngle(flp.axis, ang);
      if (df > 0.25) {
        qDroop.setFromAxisAngle(zAxis, flp.sign * (df - 0.25) * 0.22);
        qFlap.multiply(qDroop);
      }
      flp.m.quaternion.copy(qFlap);
    }
    // The hull glow lags the heat value (metal warms up slowly and stays hot for a while) – a readable overheating indicator
    glowH += (heat - glowH) * Math.min(1, dtF * (heat > glowH ? 1.5 : 0.55));
    for (const h of hotMeshes) { const b = drive.bank(h.side); h.m.userData.glow = Math.min(1, 0.34 * b.throttle + 0.34 * b.boost + 0.5 * Math.max(0, glowH - 0.35) + 1.6 * Math.max(0, glowH - 0.8)); /* near the limit the hot end turns yellow whatever the throttle does */ }
    const uL = hullL.userData.u as HullU, uR = hullR.userData.u as HullU, uC = hullC.userData.u as HullU;
    uL.uScorch.value = Math.min(1, (1 - dmgL) * 1.1 + Math.max(0, heat - 0.75) * 0.8); uL.uHeat.value = glowH; uL.uWear.value = 0.28 + (1 - dmgL) * 0.35;
    uR.uScorch.value = Math.min(1, (1 - dmgR) * 1.1 + Math.max(0, heat - 0.75) * 0.8); uR.uHeat.value = glowH; uR.uWear.value = 0.28 + (1 - dmgR) * 0.35;
    uC.uScorch.value = Math.min(0.6, (1 - Math.min(dmgL, dmgR)) * 0.6); uC.uWear.value = 0.28 + (1 - Math.min(dmgL, dmgR)) * 0.3;
    if (binderU) {
      const hpLow = Math.min(dmgL, dmgR);
      const instab = Math.max(0.8 * (1 - wake.binder), Math.max(0, 0.55 - hpLow) / 0.55);
      binderU.uTime.value = t; binderU.uColor.value.copy(linkCol).lerp(hot, thermal);
      binderU.uPower.value = (0.62 + throttle * 0.34 + boostK * 0.52) * (0.72 + 0.28 * Math.min(1, hpLow * 3)) * wake.binder;
      if (binderU.uBoost) binderU.uBoost.value = boostK;
      if (binderU.uShift) binderU.uShift.value = drive.shift;
      binderU.uField?.value.copy(drive.field);
      if (binderU.uInstability) binderU.uInstability.value = instab;
      const flash = binderU.uPower.value * (1.05 + 0.2 * Math.sin(t * 37) * Math.sin(t * 13.3) + 0.35 * instab * Math.sin(t * 61)); for (const u of arcs) { u.uArc.value.w = Math.max(0, flash); u.uArcCol.value.copy(binderU.uColor.value); }
      lamp?.set(flash, binderU.uColor.value);
    }
    if (gauges) {
      const v = driver?.vel, limit = 1.05; // full travel of the servos, rad
      gauges.step(dtF, { kmh: v ? Math.hypot(v.x, v.z) * 3.6 : 0, throttle: thrK, boost: boostK, heat, hpL: dmgL, hpR: dmgR, flapL: servos.angle(-1) / limit, flapR: servos.angle(1) / limit,
        height: driver?.pos ? driver.pos.y - (driver.groundY ?? 0) : 0, lap: driver?.lap ?? 0, overheat: !!driver?.overheat, boostCut: !!driver?.boostFault, pitch: driver?.pitch ?? 0, roll: driver?.roll ?? 0 });
      if (cabin) { // light of the panel, red with a warning, uneven when a side fails
        const q = gauges.v, warn = Math.max(q[CH.hot], q[CH.hurt], q[CH.cut] * 0.6), sick = Math.max(q[CH.fault0], q[CH.fault1]), beat = 1 - sick * (Math.sin(t * 47) * Math.sin(t * 19) > 0.3 ? 0.7 : 0.1);
        cabin.glow.value.copy(cabinTone).multiplyScalar(0.17 * beat); if (warn) cabin.glow.value.lerp(cabinRed, 0.3 * warn); (hullC.userData.u as HullU).uArcCol.value.copy(cabin.glow.value);
      }
    }
    // dash lamps: boost (cyan while boosting) · heat (green → amber → red, blinks near the limit) · damage (worse engine side)
    const blink = Math.sin(t * 14) > 0 ? 1 : 0.25, hpMin = Math.min(dmgL, dmgR);
    if (boostK > 0.08) setLamp(0, 0.2, 1.9, 2.6); else setLamp(0, 0.02, 0.12, 0.2);
    if (heat > 0.85) setLamp(1, 2.6 * blink, 0.16 * blink, 0.05); else if (heat > 0.55) setLamp(1, 2.2, 1.1, 0.08); else setLamp(1, 0.12, 1.3, 0.25);
    if (hpMin < 0.3) setLamp(2, 2.6 * blink, 0.14 * blink, 0.06); else if (hpMin < 0.6) setLamp(2, 2.2, 1.1, 0.08); else setLamp(2, 0.12, 1.3, 0.25);
  };
  // Bruchteile: geometry is cut out of its meshes (no extra draws), engines flame out, a rotor swaps to its damaged twin; the energy link stays live
  let gone = 0;
  const hideOne = (id: string, off: boolean) => { for (const h of hiders) if (h.set(id, off)) h.apply(); };
  const loose = seg >= 40 ? new LooseParts(damageModel(def.id).parts, A.breaks, (where, key) => { const m = meshAt.get(`${where}/${key}`), h = m && hiders.find(q => q.is(m)); return m && h ? { m, full: h.whole } : undefined; }, hideOne, axis.body) : null;
  const switchParts = partsSwitch(def.id, A.breaks, hiders, (_id, lost, sh) => {
    for (const e of sh.engines) engineOut[e] = lost;
    for (const e of sh.fans) { const fg = fanGeo[e], fm = fans.find(f => f.userData.engine === e); if (fg?.lost && fm) fm.geometry = lost ? fg.lost : fg.fan; }
  });
  const setParts = (mask: number) => { gone = mask; switchParts(mask); };
  const partBody = (i: number, out: THREE.Vector3) => { const sh = A.breaks.get(damageModel(def.id).parts[i]?.id ?? ''); return sh ? out.copy(sh.center) : out.set(0, 0, 0); };
  // Treffermarken: each of the three hull materials (left bank, right bank, cockpit) remembers its last HIT_MARKS hits
  const hulls = [hullL, hullR, hullC].map(h => (h.userData.u as HullU).uHits), hitNext = [0, 0, 0], hv = new THREE.Vector3();
  const mark = (hull: number, x: number, y: number, z: number, k: number) => { hulls[hull][hitNext[hull]++ % HIT_MARKS].value.set(x, y, z, k); };
  const hitMark = (bx: number, by: number, bz: number, strength: number) => {
    if (strength < SOFT && work?.shell.sheets.length) return; // (forged bodywork: a soft touch scrapes it, `scrape`, it does not burn)
    const k = Math.max(0.4, Math.min(1, strength / 28)), ck = A.layout.cockpit;
    hv.set(bx, by, bz); // body space (engines at rest – near enough for a mark)
    const side = Math.abs(hv.x) < 0.4;   // a hit without a side (ceiling, landing, portal lip): the mark goes on top of an engine
    if (!side && hv.z < ck.z + ck.len * 0.5 + 0.5 && Math.abs(hv.x) < ck.hw + 1.4) { // on the cockpit: pulled onto its skin
      if (strength < SOFT && tub.painted) return; // (a soft touch scrapes it as well)
      mark(2, Math.max(-ck.hw, Math.min(ck.hw, hv.x)), ck.y + Math.max(-0.5, Math.min(0.4, hv.y - ck.y)) * ck.hw, Math.max(ck.z - ck.len * 0.5, Math.min(ck.z + ck.len * 0.5, hv.z)), k);
      return;
    }
    const bi = A.banks.length < 2 ? 0 : (side ? Math.random() < 0.5 : hv.x > 0) ? 1 : 0, bank = A.banks[bi];
    let best = bank.engines[0], bd = Infinity; // the engine of that bank whose axis is nearest to the hit
    for (const e of bank.engines) { const d = Math.hypot(hv.x - bank.pivot.x - e.off.x, hv.y - bank.pivot.y - e.off.y); if (d < bd) { bd = d; best = e; } }
    const R = best.geo.R, hl = best.geo.L * 0.5;
    let dx = hv.x - bank.pivot.x - best.off.x, dy = hv.y - bank.pivot.y - best.off.y; const dl = Math.hypot(dx, dy);
    if (side || dl < 1e-3) { dx = 0; dy = 1; } else { dx /= dl; dy /= dl; } // the direction the hit came from, seen along the engine (no side: from above)
    const z = side ? (Math.random() * 1.2 - 0.3) * hl : Math.max(-hl * 0.8, Math.min(hl * 0.95, hv.z - bank.pivot.z - best.off.z));
    const skin = skins[bi]; // the mark goes on the skin the hit meets first – whatever the engine's shape (ring wing, slab, rotor hoop)
    if (skin && skinPoint(skin, best.off.x, best.off.y, dx, dy, best.off.z + z, hl + 0.3, hv)) mark(bank.side < 0 ? 0 : 1, hv.x, hv.y, hv.z, k);
    else mark(bank.side < 0 ? 0 : 1, best.off.x + dx * R, best.off.y + dy * R, best.off.z + z, k); // (no skin drawn: on the barrel)
  };
  const skinOf = cellOf(def.id)?.skin, stripes = A.banks.map(b => { const from = Math.min(...b.engines.map(e => e.off.z - e.geo.L / 2)), to = Math.max(...b.engines.map(e => e.off.z + e.geo.L / 2)); return { b, s: new Stripes(((b.side < 0 ? hullL : hullR).userData.u as HullU).uRubs.map(u => u.value), b.side < 0 ? -1 : 1, from, to, skinOf && (z => Math.max(...b.engines.map(e => e.off.x * Math.sign(b.side) + skinOf.r(Math.sign(b.side) * Math.PI / 2, z - e.off.z))))) }; });
  const tub = new Tub(A.cockpit.get('hull'), (hullC.userData.u as HullU).uRubs.map(u => u.value), A.layout.cockpit.hw);
  const scrape = scraper((z, nx, nz, speed) => { const side = flankOf(nx, nz); if (tub.rub(z, side, speed)) return; for (const { b, s } of stripes) if (b.side * side > 0) s.rub(z - b.pivot.z, speed); }, body), clearMarks = () => { tub.clear(); for (const q of stripes) q.s.clear(); for (const h of hulls) for (const u of h) u.value.set(0, 0, 0, 0); };
  const dispose = () => { loose?.dispose(); own.forEach(m => m.dispose()); A.owned.forEach(g => g.dispose()); };
  const burnt = burntHull(colors[0], colors[1], liv);
  const wreck = (side: -1 | 0 | 1) => {
    const was = inside, dark = sharedOpponentHullMaterial(1024, relief), paint = (g: THREE.BufferGeometry, src: THREE.BufferGeometry) => burnt.paint(g, src), keyOf = (m: THREE.Material) => (m === hullL || m === hullR || m === hullC ? 'hull' : Object.keys(shared).find(k => shared[k] === m || cabin?.mats[k] === m));
    setCockpitView(false); for (const h of hiders) if (h.set(PILOT, true)) h.apply();
    const out = wreckPieces([...A.banks.map((b, i) => ({ side: b.side, root: engines[i] })), { side: 0 as const, root: ckGrp }].filter(q => q.side === side), m => {
      const k = keyOf(m.material as THREE.Material); if (petals.some(p => p.m === m)) return { mat: m.material as THREE.Material, data: { ...m.userData, heat: 1, glow: 1 } }; if (m.material === shaftMat) return { mat: shaftMat, data: { glow: 1 } };
      return !k || k === 'glass' || flaps.some(f => f.m === m.parent) ? null : k === 'hull' ? { mat: dark, data: { scorch: SOOT, flapAngle: 0, flapTilt: 0, flapSteer: 0, flapVane: 0, flapRun: 0, glow: 0 }, paint, hull: true } : { mat: shared[k], data: { glow: 1 } };
    });
    for (const h of hiders) if (h.set(PILOT, false)) h.apply(); setCockpitView(was); return out;
  };
  const exhaustWorld = bindExhaust(A, body, engines, undefined, drive.aim), work = bodywork(A, colors, hiders, signs, flaps);
  return { scrape, sheets: work, wreck, wake: w => { wake = w; }, group, body, engines, drive, lamps, smoke: engineOut.map(() => new EngineSmoke()), exhaustLocal: A.exhaustLocal, exhaustWorld, eye: A.eye, cockpitFrame: ckGrp, hood: A.hood, hotSpots: hotSpots(A.layout, A.banks, seg), air, update, setEngineMotion, setDistance: () => {}, setCockpitSway, setCockpitView, setParts, engineOut, partBody, fragments: fragmentSource(A, def.id, colors, scars?.fray), sewSeams: () => { scars?.all(); burnt.ready([...A.banks.map(b => b.buckets), A.cockpit].flatMap(b => b.get('hull') ?? [])); }, hitMark, clearMarks, dispose };
}
