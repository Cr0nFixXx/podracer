import * as THREE from 'three';
import { binderTint, PILOTS, type PodDef } from './data';
import { assembleHero, assembleRival, bindExhaust, segFor, skinPoint, socketFrame, stackPhase, STACK_TRAVEL, visibleIndices, type BreakShow, type PartRange } from './podAssembly';
import { damageModel } from './podDamage';
import { tuneTiers, type KitSpec } from './podKitParts';
import type { StatKey } from './data';
import { LAMP_VERTS } from './podCockpits';
import { softSkin } from './softSkin';
import { fragmentSource } from './wreckage';
import { pilotMotion } from './pilotMotion';
import type { Chassis } from './softBody';
import { DriveRig, FlapServos, nozzleAperture, RotorClock, shaftAdvance, spinnerMap, spinnerUVs, SteerRig, type SteerPose } from './rotor';
import { COCKPIT_SWAY } from './podDesigns';
import { millFinish } from './podTextures';
import { EngineSmoke } from './failure';
import { lampSockets } from './lights';
import { jetBoxes, jetRuns, plumeBox, plumeMaterial, rivalPlume } from './render/exhaust';
import { BinderLight } from './podBinderLight';
import { HoverPads, stillAir, type Air, type Flyer } from './podHover';
import { podLayout } from './podLayouts';
import { LooseParts } from './podLoose';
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

interface Driver extends Partial<Pick<Flyer, 'yaw' | 'grounded' | 'zeroG'>> { input?: { brake: number }; steer: number; roll: number; rollCtl?: number; slideK?: number; shake: number; structure?: Chassis;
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

function floatingEngines(root: THREE.Group) {
  const morphs: { values: number[]; sides: number[] }[] = [];
  const movers: { obj: THREE.Object3D; rest: number; side: number }[] = [];
  root.traverse(obj => {
    if (obj instanceof THREE.Mesh && obj.geometry.userData.suspension) {
      morphs.push({ values: obj.morphTargetInfluences!, sides: obj.geometry.userData.suspension });
    }
    if (obj.userData.upperSide) movers.push({ obj, rest: obj.position.y, side: obj.userData.upperSide });
  });
  return (t: number) => {
    const l = stackPhase(-1, t), r = stackPhase(1, t);
    for (const m of morphs) for (let i = 0; i < m.sides.length; i++) m.values[i] = m.sides[i] < 0 ? l : r;
    for (const m of movers) m.obj.position.y = m.rest - (m.side < 0 ? l : r) * STACK_TRAVEL;
  };
}

function rig(model: ReturnType<typeof assembleHero> | ReturnType<typeof assembleRival>, phase: number) {
  const pose = pilotMotion(model, phase), deform = softSkin(model);
  return (t: number, throttle: number, boost: number, brake: number, driver?: Driver) => {
    pose(t, driver?.steer ?? 0, throttle, boost, brake, driver?.roll ?? 0, driver?.shake ?? 0);
    deform(driver?.structure);
  };
}

export interface PodVisual {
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
  /** hero pod: leaves a Treffermarke (burn + bare metal) on the hull nearest to a hit. The point is given in BODY space
   *  (`worldToBody` of the physics pose – never through this model's matrices, they lag one frame); `strength` = impact speed */
  hitMark?: (x: number, y: number, z: number, strength: number) => void;
  /** hero pod: wipes all Treffermarken (respawn) */
  clearMarks?: () => void;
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

export interface PodLook { pattern?: number; finish?: number; kit?: { fins?: number; intake?: number; nozzle?: number; canopy?: number; spinner?: number; /** paint of the add-on parts: 0 Werk · 1 first colour · 2 second colour · 3 `partColor` */ paint?: number }; tune?: Partial<Record<StatKey, number>>; /** the own colour of the add-on parts, '#rrggbb' */ partColor?: string }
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
  const kit: KitSpec = { fins: opts?.kit?.fins ?? 0, intake: opts?.kit?.intake ?? 0, nozzle: opts?.kit?.nozzle ?? 0, tune: tuneTiers(opts?.tune), paint: opts?.kit?.paint ?? 0 };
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
    const hiders: Hider[] = []; // meshes that carry Bruchteile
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
        if (k === 'hull') { m.userData.scorch = 0; m.userData.flapAngle = 0; sootMeshes.push({ m, where }); }
        parent.add(m);
        const rg = rangesIn(breaks, where, k); if (rg.length) hiders.push(new Hider(m, rg));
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
      for (const r of bank.rotors) { const rm = new THREE.Mesh(coat(r.geo,A.owned), shaftMat); rm.name = `Rotor-${r.engine}`; rm.rotation.z = r.engine*0.7; rm.position.copy(r.pos); rm.castShadow = false; rm.receiveShadow = true; grp.add(rm); oppRotors.push({ m: rm, spin: r.spin, engine: r.engine, geo: rm.geometry, lost: r.lost && coat(r.lost,A.owned) }); }
      if (bank.petals) {
        const pm = new THREE.Mesh(bank.petals, petalMaterial());
        pm.userData.open = nozzleAperture(0, 0); pm.userData.heat = 0; pm.userData.gimbal = new THREE.Vector2(0, 0); pm.userData.glowCol = glowCol.clone();
        grp.add(pm);
        oppPetals.push({ m: pm, side: bank.side, engines: bank.rotors.map(r => r.engine) });
      }
      if (bank.flames) {
        // near Gegner on Ultra and Extrem get the marched jet of the player; flat slot nozzles and the middle stage keep their cones
        const runs = S === A && quality >= 3 ? jetRuns(bank.flames) : [], boxed = runs.length > 0 && runs.every(j => !j.flat), jets = boxed ? jetBoxes(runs, glowCol) : bank.flames; if (boxed) A.owned.push(jets);
        const fm = new THREE.Mesh(jets, boxed ? rivalPlume(podSharedTime) : oppFlame);
        fm.renderOrder = 2;
        fm.userData = { power: 1, pinch: 0.2, jetPhase: drive.bank(bank.side).phase, aim: drive.aim, reach: 1 };
        grp.add(fm); plumes.push({ m: fm, side: bank.side });
        const rg: PartRange[] = []; for (const [id, sh] of S.breaks) for (const f of sh.flames) if (f.bank === bi) { const k = boxed ? runs.findIndex(j => j.start === f.start) : -1; rg.push(k < 0 ? { id, start: f.start, count: f.count } : { id, start: 36 * k, count: 36 }); } // plumes of engines that can flame out
        if (rg.length) hiders.push(new Hider(fm, rg));
      }
    });
    // Cockpit + cables + extras
    addBuckets(A.cockpit, nearGrp, 'cockpit'); if (M) addBuckets(M.cockpit, midGrp, 'cockpit', M.breaks);
    const frames = bankFrames(engines, oppPivots, steerRig.pose);
    const actuate = pressureMotion(engines, drive);
    if (A.layout.floatingStack) for (const r of oppRotors) if (r.engine >= 2) r.m.userData.upperSide = r.engine === 2 ? -1 : 1;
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

    const setDistance = (d: number, forceAll = false) => {
      if (forceAll) { detail.visible = nearGrp.visible = midGrp.visible = farGrp.visible = true; return; }
      // the middle stage takes over at 22 m and hands on to the far one at 60 m (× „Gegner-Pod-Detail“); without it the near one stays up to 48 m
      const useNear = d < (M ? 22 : 48) * podLodScale, useMid = !!M && !useNear && d < 60 * podLodScale;
      nearGrp.visible = useNear; midGrp.visible = useMid; detail.visible = useNear || useMid;
      farGrp.visible = !detail.visible && d < 520 * Math.max(1, podLodScale);
      const wantSh = d < 78 * Math.min(2, podLodScale);
      if (detail.visible) for (let i = 0; i < shadowMeshes.length; i++) shadowMeshes[i].castShadow = wantSh;
      else fhM.castShadow = wantSh;
    };
    const floatStack = A.layout.floatingStack ? floatingEngines(detail) : undefined;
    let left = 0, right = 0, basePL = 0, basePR = 0, baseRB = 0;
    const applyOppBanks = () => { frames.apply(left, right, basePL, basePR, baseRB); midEngines.forEach((e, i) => { e.position.copy(engines[i].position); e.rotation.copy(engines[i].rotation); }); };
    const setEngineMotion = (yL: number, yR: number, pitchL: number, pitchR: number, rollBank: number) => {
      left = yL; right = yR; basePL = pitchL; basePR = pitchR; baseRB = rollBank;
      if (detail.visible) applyOppBanks();
    };
    // rivals: nozzle petals contract progressively with throttle and boost. `dmgL` / `dmgR` are HEALTH fractions like on the player pod.
    const update = (t: number, throttle = 0, boost = 0, airbrake = 0, dmgL = 1, dmgR = 1, heat = 0, driver?: Driver) => {
      const dtR = servos.step(t, driver?.steer ?? 0, driver?.input?.brake ?? 0, airbrake, Math.max(0, throttle), boost);
      const sp = steerRig.step(t, driver?.steer ?? 0, driver?.rollCtl ?? 0, throttle, boost, driver?.input?.brake ?? 0, airbrake, left, right, driver?.slideK ?? 0, 0.78);
      if (detail.visible) {
        float(t, driver, throttle, boost, dmgL, dmgR, left, right); applyOppBanks();
        if (nearGrp.visible) animate(t, throttle, boost, airbrake, driver);
        if (midGrp.visible) animateMid?.(t, throttle, boost, airbrake, driver);
        for (const { m, where } of sootMeshes) {
          if (where !== 'cockpit') m.userData.flapAngle = servos.angle(A.banks[where].side);
        }
        if (nearGrp.visible) A.moveCables(frames.left, frames.right, t); if (midGrp.visible) M?.moveCables(frames.left, frames.right, t); floatStack?.(t);
      }
      podSharedTime.value = t;
      oppThr += (Math.max(0, throttle) - oppThr) * Math.min(1, dtR * (throttle > oppThr ? 7 : 4.5));
      oppBoost += (boost - oppBoost) * Math.min(1, dtR * (boost > oppBoost ? 9 : 4.5));
      drive.step(dtR, t, oppThr, oppBoost, heat, sp);
      if (nearGrp.visible) actuate(Math.max(airbrake, driver?.input?.brake ?? 0));
      farLight.userData.power = 0.61 + 0.27*throttle + 0.29*oppBoost;
      farLight.userData.lost = engineOut.reduce((mask, lost, i) => lost ? mask | (1 << i) : mask, 0);
      if (detail.visible) { // damage look: soot per engine side, weaker and sputtering plumes below 35 % / 15 % health
        const hpMin = Math.min(dmgL, dmgR);
        for (const h of hotMeshes) { const b = drive.bank(h.side); h.m.userData.glow = Math.min(1, 0.34 * b.throttle + 0.34 * b.boost + 0.5 * Math.max(0, heat - 0.35) + 1.6 * Math.max(0, heat - 0.8)); }
        for (let i = 0; i < sootMeshes.length; i++) { const s = sootMeshes[i]; s.m.userData.scorch = s.where === 'cockpit' ? Math.min(0.6, (1 - hpMin) * 0.6) : Math.min(1, (1 - (A.banks[s.where].side < 0 ? dmgL : dmgR)) * 1.1); }
        for (const link of binderMeshes) {
          link.userData.shift = sp.shift; link.userData.boost = oppBoost;
          link.userData.instability = Math.max(0, 0.55 - hpMin) / 0.55;
        }
        if (nearGrp.visible) lamp?.set((0.62 + 0.34 * oppThr + 0.52 * oppBoost) * (1.05 + 0.2 * Math.sin(t * 37 + A.layout.engines[0].x) * Math.sin(t * 13.3)), linkCol);
        for (let i = 0; i < plumes.length; i++) {
          const { side, m } = plumes[i], bank = drive.bank(side), hp = side < 0 ? dmgL : dmgR;
          const sputter = hp < 0.15 ? 0.35 + 0.55 * Math.abs(Math.sin(t * (41 + i * 6))) : 1;
          m.userData.power = (0.48 + 0.38 * bank.throttle + 0.34 * bank.boost) * (hp < 0.35 ? 0.55 + 0.45 * hp / 0.35 : 1) * sputter;
          m.userData.pinch = bank.pinch;
          m.userData.reach = bank.length * sputter;
        }
      }
      for (let i = 0; i < oppPetals.length; i++) {
        const p = oppPetals[i], dead = p.engines.length > 0 && p.engines.every(ei => engineOut[ei]);
        const bank = drive.bank(p.side);
        p.m.userData.open = dead ? 0.84 : bank.open;
        p.m.userData.heat = dead ? 0 : bank.heat;
        (p.m.userData.gimbal as THREE.Vector2).set(dead ? 0 : sp.gimbalX, dead ? 0 : sp.gimbalY);
      }
      const angle = shaft.step(t, throttle, boost);
      if (detail.visible) for (const r of oppRotors) if (!engineOut[r.engine]) r.m.rotation.z += shaftAdvance(angle,r.spin,A.layout.engines[r.engine].spec.blades);
    };
    // Bruchteile: geometry is cut out of the shared-material meshes (no extra draws, no extra pipelines); a rotor swaps to its damaged twin
    const engineOut = A.layout.engines.map(() => false);
    const setParts = partsSwitch(def.id, A.breaks, hiders, (_id, lost, sh) => {
      for (const e of sh.engines) engineOut[e] = lost;
      for (const e of sh.fans) for (const r of oppRotors) if (r.engine === e && r.lost) r.m.geometry = lost ? r.lost : r.geo;
    });
    const partBody = (i: number, out: THREE.Vector3) => { const sh = A.breaks.get(damageModel(def.id).parts[i]?.id ?? ''); return sh ? out.copy(sh.center) : out.set(0, 0, 0); };
    const dispose = () => { A.owned.forEach(g => g.dispose()); };
    const exhaustWorld = bindExhaust(A, body, engines, detail, drive.aim);
    return { group, body, engines, drive, lamps, smoke: engineOut.map(() => new EngineSmoke()), exhaustLocal: A.exhaustLocal, exhaustWorld, eye: A.eye, hood: A.hood, hotSpots: hotSpots(A.layout, A.banks, seg), air, update, setEngineMotion, setDistance, setParts, engineOut, partBody, fragments: fragmentSource(A, def.id, colors), dispose };
  }

  // ==================== FULL HERO PLAYER / HANGAR POD ====================
  const A = assembleHero(def, seg, pilot.head, kit);
  const lamps = lampSockets(def.id, A, seg, kit.intake);
  const animate = rig(A, pilot.skill*27);
  body.position.z = A.bodyZ;
  const liv = opts?.pattern !== undefined && opts.pattern >= 0 ? opts.pattern : A.layout.livery;
  const hullL = hullMaterial(colors[0], colors[1], colors[2], liv, texSize, fin, opts?.partColor, relief);
  const hullR = hullMaterial(colors[0], colors[1], colors[2], liv, texSize, fin, opts?.partColor, relief);
  const hullC = hullMaterial(colors[0], colors[1], colors[2], liv, texSize, fin, undefined, relief);
  const ckGrp = new THREE.Group(); // cockpit hangs on its cables and sways (setCockpitSway)
  const glow = new THREE.MeshBasicMaterial({ color: glowCol.clone().multiplyScalar(1.2) });
  // Ultra and Extrem march through the jet (render/exhaust.ts): one box per nozzle instead of two cones. Slot nozzles keep their flat flame.
  const nozzles = A.banks.flatMap(b => b.engines.map(e => e.geo)), jetGeo = seg >= 40 && !nozzles.some(e => e.hard.nozzle.slot) ? plumeBox(nozzles[0].flameOuter) : null;
  const jet = jetGeo?.userData.jet as { r: number; len: number } | undefined; if (jetGeo) A.owned.push(jetGeo);
  const plume = (core: boolean): THREE.Material => (jet ? plumeMaterial(glowCol, jet, seg >= 56 ? 22 : 14) : flameMaterial(glowCol, core));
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
  const flaps: { m: THREE.Object3D; sign: number; side: number; gain: number; axis: THREE.Vector3 }[] = [];
  const ramMeshes: { m: THREE.Mesh; side: number }[] = [];
  const hwMeshes: { m: THREE.Mesh; side: number }[] = [];
  const petals: { m: THREE.Mesh; engine: number; side: number }[] = []; // (`m`: the hinge group of a flap)
  const flames: { m: THREE.Mesh; side: number; engine: number; core: boolean; flat: boolean; /** size of this jet against the first one */ kr: number; kl: number }[] = [];
  /** engines that have flamed out (Bruchteile of the multi-engine racers) */
  const engineOut = A.layout.engines.map(() => false);
  const hc = new THREE.Color(), hot = new THREE.Color('#ff5a1a');

  const heroPivots: THREE.Vector3[] = [];
  /** per bank: the geometry drawn with the hull material (Treffermarken are put on its skin) */
  const skins: (THREE.BufferGeometry | undefined)[] = [];
  A.banks.forEach((bank, bi) => {
    const side = bank.side;
    heroPivots.push(bank.pivot);
    const engGrp = new THREE.Group(); engGrp.position.copy(bank.pivot); body.add(engGrp); engines.push(engGrp);
    const hull = side < 0 ? hullL : hullR;
    for (const { index, off, geo: eg, flaps: egFlaps } of bank.engines) {
      const firstChild = engGrp.children.length;
      const fan = new THREE.Mesh(coat(eg.fan,A.owned), shaftMat); fan.name = `Rotor-${index}`; fan.rotation.z = index*0.7; fan.position.set(off.x, off.y, off.z + eg.fanZ);
      fan.castShadow = !!eg.openRotor; fan.receiveShadow = !!eg.openRotor; fan.userData.spin = eg.fanSpin ?? 1; fan.userData.engine = index; engGrp.add(fan); fans.push(fan); fanGeo[index] = { fan: fan.geometry, lost: eg.fanLost && coat(eg.fanLost,A.owned) }; // a big open rotor throws a shadow, an enclosed fan does not
      if (seg >= 40) {
        if (!eg.spinner.boundingBox) eg.spinner.computeBoundingBox();
        const disc = veilGeometry(eg.fan, eg.spinner.boundingBox!.max.x, !!eg.openRotor);
        if (disc) { A.owned.push(disc); const vm = new THREE.Mesh(disc, veilMaterial()); vm.name = `Schleier-${index}`; vm.position.copy(fan.position); vm.renderOrder = 1; vm.castShadow = false; vm.visible = false; vm.userData = { veil: 0, engine: index, spin: eg.fanSpin ?? 1 }; engGrp.add(vm); veils.push(vm); }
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
        flaps.push({ m: hinge, sign: f.sign, side, gain: f.gain ?? 1, axis });
      }
      const own = jet && plumeBox(eg.flameOuter), kr = own && jet ? own.userData.jet.r / jet.r : 1, kl = own && jet ? own.userData.jet.len / jet.len : 1; own?.dispose();
      for (const core of jet ? [false] : [false, true]) {
        const m = new THREE.Mesh(jetGeo ?? (core ? eg.flameCore : eg.flameOuter), side < 0 ? (core ? coreL : flameL) : (core ? coreR : flameR));
        m.position.set(off.x, off.y, off.z + eg.flameZ); m.renderOrder = 2; engGrp.add(m);
        flames.push({ m, side, engine: index, core, flat: !!eg.hard.nozzle.slot, kr, kl });
      }
      if (A.layout.floatingStack && index >= 2) {
        for (let i = firstChild; i < engGrp.children.length; i++) engGrp.children[i].userData.upperSide = side;
      }
    }
    if (bank.flapHardware) {
      const hw = new THREE.Mesh(bank.flapHardware, flapHardwareMaterial());
      hw.userData.flapAngle = 0; hw.castShadow = false; hw.receiveShadow = true;
      engGrp.add(hw); hwMeshes.push({ m: hw, side });
    }
    if (bank.rams) {
      const rm = new THREE.Mesh(bank.rams, flapRamMaterial());
      rm.userData.flapAngle = 0; rm.castShadow = false; rm.receiveShadow = true;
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
  const cabMesh = new THREE.Mesh(A.cables, cabMat); cabMesh.castShadow = false; cabMesh.receiveShadow = true; body.add(cabMesh);

  let binderU: FxU | null = null;
  if (A.binders.length) { // one material, one mesh per binder (X on the Quadra Lumber)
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

  const floatStack = A.layout.floatingStack ? floatingEngines(body) : undefined;
  let thrK = 0, boostK = 0, glowH = 0;
  const qFlap = new THREE.Quaternion(), qDroop = new THREE.Quaternion(), zAxis = new THREE.Vector3(0, 0, 1);
  /** flame material: time, colour (`hc`) and power – called per frame, so no array is built for the four of them */
  const setFx = (m: THREE.Material, t: number, bank: DriveRig['left'], sputter: number) => {
    const u = m.userData.u as FxU; u.uTime.value = t; u.uColor.value.copy(hc);
    u.uPower.value = (0.48 + bank.throttle * 0.48 + bank.boost * 0.52) * sputter;
    if (u.uPinch) u.uPinch.value = bank.pinch;
    u.uPhase?.value.copy(bank.phase);
  };
  const update = (t: number, throttle: number, boost: number, airbrake: number, dmgL: number, dmgR: number, heat: number, driver?: Driver) => {
    podSharedTime.value = t;
    animate(t, throttle, boost, airbrake, driver);
    floatStack?.(t);
    const dtF = servos.step(t, driver?.steer ?? 0, driver?.input?.brake ?? 0, airbrake, Math.max(0, throttle), boost);
    thrK += (Math.max(0, throttle) - thrK) * Math.min(1, dtF * (throttle > thrK ? 7 : 4.5));
    boostK += (boost - boostK) * Math.min(1, dtF * (boost > boostK ? 9 : 4.5));
    const stPose = steerRig.step(t, driver?.steer ?? 0, driver?.rollCtl ?? 0, throttle, boostK, driver?.input?.brake ?? 0, airbrake, hYL, hYR, driver?.slideK ?? 0);
    float(t, driver, thrK, boostK, dmgL, dmgR, hYL, hYR);
    loose?.step(t, dmgL * 100, dmgR * 100, gone, driver?.vel ? Math.hypot(driver.vel.x, driver.vel.z) : 0);
    applyHeroBanks();
    applyCockpitPose();
    cabFlex.value.set(stPose.cableSag, stPose.cableWhip, t, boostK);
    drive.step(dtF, t, thrK, boostK, Math.max(glowH, heat), stPose);
    actuate(Math.max(airbrake, driver?.input?.brake ?? 0));
    const spL = dmgL < 0.15 ? 0.35 + 0.55 * Math.abs(Math.sin(t * 41)) : 1;
    const spR = dmgR < 0.15 ? 0.35 + 0.55 * Math.abs(Math.sin(t * 47 + 1)) : 1;
    // Match exhaust plume width tightly to the contracted nozzle exit; stretch sharply into a focused supersonic lance on boost.
    for (let i = 0; i < flames.length; i++) {
      const f = flames[i]; const sp = f.side < 0 ? spL : spR;
      const bank = drive.bank(f.side), exitR = 1 - bank.pinch, wRound = 0.54 + 0.58 * exitR;
      const sx = f.flat ? 0.86 + 0.18 * exitR : wRound, sy = f.flat ? 0.38 + 0.78 * exitR : wRound;
      const sz = bank.length * (f.core ? 0.92 + 0.48 * bank.pinch : 1.0) * (0.93 + 0.09 * Math.sin(t * 53 + i * 2.1)) * sp;
      f.m.visible = !engineOut[f.engine];
      f.m.rotation.copy(drive.rotation);
      f.m.scale.set(sx * f.kr, sy * f.kr, Math.max(0.05, sz * f.kl));
    }
    const thermal = Math.min(1, Math.max(0, heat - 0.6) * 2.5);
    hc.copy(glowCol).lerp(hot, thermal);
    setFx(flameL, t, drive.left, spL); setFx(coreL, t, drive.left, spL);
    setFx(flameR, t, drive.right, spR); setFx(coreR, t, drive.right, spR);
    glow.color.copy(hc).multiplyScalar(1.1 + boost * 0.3);
    const angle = shaft.step(t, throttle, boost);
    for (const fan of fans) if (!engineOut[fan.userData.engine]) fan.rotation.z += shaftAdvance(angle, fan.userData.spin, A.layout.engines[fan.userData.engine].spec.blades);
    for (const v of veils) { const e = v.userData.engine as number; v.visible = (v.userData.veil = engineOut[e] ? 0 : veilAmount(shaft.speed, v.userData.spin, A.layout.engines[e].spec.blades)) > 0.02; }
    // Session 13: on a badly damaged pod the air-brake flaps rattle loose in the airstream
    // (dmgL / dmgR are HEALTH fractions: 1 = intact – the first version read them as damage and rattled on every healthy pod)
    // Per-engine battle damage: below 55 % HP on an engine, THAT engine's cowling flaps bend ajar, twist & shudder in the airstream!
    const dmgFL = Math.max(0, 0.55 - dmgL) / 0.55, dmgFR = Math.max(0, 0.55 - dmgR) / 0.55;
    for (let i = 0; i < petals.length; i++) {
      const p = petals[i], out = engineOut[p.engine];
      const bank = drive.bank(p.side);
      p.m.userData.open = out ? 0.84 : bank.open;
      p.m.userData.heat = out ? 0 : bank.heat * (p.side < 0 ? spL : spR);
      (p.m.userData.gimbal as THREE.Vector2).set(out ? 0 : stPose.gimbalX, out ? 0 : stPose.gimbalY);
      (p.m.userData.glowCol as THREE.Color).copy(hc);
    }
    for (let i = 0; i < hwMeshes.length; i++) {
      hwMeshes[i].m.userData.flapAngle = servos.angle(hwMeshes[i].side);
    }
    for (let i = 0; i < ramMeshes.length; i++) {
      ramMeshes[i].m.userData.flapAngle = servos.angle(ramMeshes[i].side);
    }
    for (let i = 0; i < flaps.length; i++) {
      const flp = flaps[i], df = flp.side < 0 ? dmgFL : dmgFR;
      const ang = flp.sign * (servos.angle(flp.side) * flp.gain + (df > 0 ? (0.14 + 0.11 * Math.sin(t * 39 + i * 2.1)) * df : 0));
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
      const instab = Math.max(0, 0.55 - hpLow) / 0.55;
      binderU.uTime.value = t; binderU.uColor.value.copy(linkCol).lerp(hot, thermal);
      binderU.uPower.value = (0.62 + throttle * 0.34 + boostK * 0.52) * (0.72 + 0.28 * Math.min(1, hpLow * 3));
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
  const axes = [...A.layout.engines.map(e => new THREE.Vector3(e.x, e.y, e.z)), new THREE.Vector3(0, A.layout.cockpit.y, A.layout.cockpit.z)];
  const loose = seg >= 40 ? new LooseParts(damageModel(def.id).parts, A.breaks, (where, key) => { const m = meshAt.get(`${where}/${key}`), h = m && hiders.find(q => q.is(m)); return m && h ? { m, full: h.whole } : undefined; }, hideOne,
    at => axes.reduce((best, q) => (Math.hypot(q.x - at.x, q.y - at.y, (q.z - at.z) * 0.4) < Math.hypot(best.x - at.x, best.y - at.y, (best.z - at.z) * 0.4) ? q : best))) : null;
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
    const k = Math.max(0.4, Math.min(1, strength / 28)), ck = A.layout.cockpit;
    hv.set(bx, by, bz); // body space (engines at rest – near enough for a mark)
    const side = Math.abs(hv.x) < 0.4;   // a hit without a side (ceiling, landing, portal lip): the mark goes on top of an engine
    if (!side && hv.z < ck.z + ck.len * 0.5 + 0.5 && Math.abs(hv.x) < ck.hw + 1.4) { // on the cockpit: pulled onto its skin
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
  const clearMarks = () => { for (const h of hulls) for (const u of h) u.value.set(0, 0, 0, 0); };
  const dispose = () => { loose?.dispose(); own.forEach(m => m.dispose()); A.owned.forEach(g => g.dispose()); };
  const exhaustWorld = bindExhaust(A, body, engines, undefined, drive.aim);
  return { group, body, engines, drive, lamps, smoke: engineOut.map(() => new EngineSmoke()), exhaustLocal: A.exhaustLocal, exhaustWorld, eye: A.eye, cockpitFrame: ckGrp, hood: A.hood, hotSpots: hotSpots(A.layout, A.banks, seg), air, update, setEngineMotion, setDistance: () => {}, setCockpitSway, setCockpitView, setParts, engineOut, partBody, fragments: fragmentSource(A, def.id, colors), hitMark, clearMarks, dispose };
}
