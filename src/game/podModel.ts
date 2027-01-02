import * as THREE from 'three';
import { binderTint, PILOTS, type PodDef } from './data';
import { assembleHero, assembleRival, bindExhaust, segFor, skinPoint, socketFrame, stackPhase, STACK_TRAVEL, visibleIndices, type BreakShow, type PartRange } from './podAssembly';
import { damageModel } from './podDamage';
import { newWear, scratchWear, stepWear, wearLook, type RaceWear } from './podWear';
import { COAT, raceDust } from './render/coat';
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
import { flapConfigFor } from './podFlaps';
import { RingSegServo, ringSegIndex } from './podRingServo';
import { newJetDamage, type JetDamage } from './podJet';
import {
  binderMaterial, cableFlexMaterial, distantExhaust, flameMaterial, flapHardwareMaterial, flapRamMaterial, hullMaterial, podFleetWear, podSharedTime,
  sharedOpponentBinderMaterial, sharedOpponentFarHullMaterial, sharedOpponentFlameMaterial, sharedOpponentHullMaterial,
  sharedPodMaterials, skinMaterial, suitMaterial, canopyGlass, type FxU, type HullU, type AlloyU, ALLOY_KEYS, petalMaterial, HIT_MARKS } from './podMaterials';

interface Driver { input?: { brake: number }; /** world velocity (m/s): only a pod that is driven (`PodState`) wears, the showroom passes none (3B-3) */ vel?: { x: number; y: number; z: number }; steer: number; roll: number; rollCtl?: number; slideK?: number; shake: number; structure?: Chassis }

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

/** 3D-2b-3-3a: one flame cone of the hero pod, read-only (podJets.ts hides the pair of an engine while its jet is on). Rivals in the near stage have none (their flames sit in merged buckets). */
export interface PodFlame { m: THREE.Mesh; side: number; engine: number; core: boolean }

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
  /** the flame cones, two per engine (outer, core); empty for a rival in the near stage (3D-2b-3-3a) */
  flames: PodFlame[];
  /** 3D-2b-3-3b-1: per engine the nominal nozzle radius and the cone-origin-to-exit distance measured at build time (hero and rival; same order as `exhaustLocal`) */
  exhaustJet: { radius: number; start: number }[];
  /** 3D-2b-3-3b-1: the flame meshes that are not one cone per engine: a rival's merged net, one per bank (the jets of podJets.ts hide them); the hero has none */
  plumes: THREE.Mesh[];
  /** 3D-2b-3-3b-1: the near stage is shown (the jets stand on the scene root and do not inherit the visibility of the near group); the hero: always */
  nearStage: () => boolean;
  /** 3D-2b-3-3b-2: the damage look of the two engine sides for the raymarched jets (index 0 = left, 1 = right), written by `update` with the values of the old flames: the hero's `sp`, a rival's sputter and weakening (near stage only); 1 = undamaged. Read by podJets.ts. */
  jetDamage: JetDamage;
  /** 3D-3-3a: what the heat haze feed of podJets.ts reads: `hero` (the player's pod: scale 1, reach 55 m; a rival: 0.885, 82 m), and `heat` and `speed` (m/s, horizontal) as the last `update` got them. Nothing else writes it. */
  haze: { hero: boolean; heat: number; speed: number };
  /** the place where Bruchteil `i` sat, in body space (debris and sparks start there; to the world with `bodyToWorld` of the physics pose) */
  partBody: (i: number, out: THREE.Vector3) => THREE.Vector3;
  fragments: ReturnType<typeof fragmentSource>;
  /** hero pod: leaves a Treffermarke (burn + bare metal) on the hull nearest to a hit. The point is given in BODY space
   *  (`worldToBody` of the physics pose – never through this model's matrices, they lag one frame); `strength` = impact speed */
  hitMark?: (x: number, y: number, z: number, strength: number) => void;
  /** hero pod: wipes all Treffermarken (respawn) */
  clearMarks?: () => void;
  /** hero pod (3B-3): the condition that grows over the race (Rennstaub, Ruß, Schrammen, Brandspuren, podWear.ts). Starts at 0 with every new model; the harness may set it. */
  wear?: RaceWear;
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
let sharedOppFarHull: THREE.Material | null = null;
function getOppGlow() { return sharedOppGlow ?? (sharedOppGlow = new THREE.MeshBasicMaterial({ vertexColors: true })); }
function getOppFarHull() { return sharedOppFarHull ?? (sharedOppFarHull = sharedOpponentFarHullMaterial()); } // 3B-3c: far and mid stage, with the Rennstaub of the field

/** Cuts lost Bruchteile (or the pilot) out of one mesh without an extra draw: the index buffer of its geometry is rewritten from a
 *  pristine copy, leaving out the hidden runs. The geometry must be owned by this model (merged buckets are). */
class Hider {
  private full: Uint16Array | Uint32Array; private hidden = new Set<string>(); private ids: Set<string>;
  constructor(private mesh: THREE.Mesh, private ranges: PartRange[]) {
    this.full = (mesh.geometry.index!.array as Uint16Array | Uint32Array).slice(); this.ids = new Set(ranges.map(r => r.id));
  }
  /** true when the mesh has to be rebuilt */
  set(id: string, off: boolean) { if (!this.ids.has(id) || this.hidden.has(id) === off) return false; if (off) this.hidden.add(id); else this.hidden.delete(id); return true; }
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
export interface PodLook { pattern?: number; finish?: number; kit?: { fins?: number; intake?: number; nozzle?: number; canopy?: number; spinner?: number; /** paint of the add-on parts: 0 Werk · 1 first colour · 2 second colour · 3 `partColor` */ paint?: number }; tune?: Partial<Record<StatKey, number>>; /** the own colour of the add-on parts, '#rrggbb' */ partColor?: string }
export function buildPodModel(def: PodDef, colors: [string, string, string], quality = 2, texRes = 1024, isOpponent = false, opts?: PodLook, relief = true): PodVisual {
  const seg = segFor(quality, isOpponent);
  const texSize = texRes >= 2048 && !isOpponent ? 2048 : 1024;
  const fin = opts?.finish ?? 0;
  const shaft = new RotorClock();
  const servos = new FlapServos();
  const steerRig = new SteerRig(def.stats.accel * 13 + def.stats.turn * 17);
  const drive = new DriveRig();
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
  // 3B-3b: the hero (not a rival) gets its own six alloys, so its Rennstaub and Ruß do not show on the shared alloys of the rivals
  if (!isOpponent) podFleetWear.uDust.value = 0; // 3B-3c: a new race (a new hero) starts with a clean field; `update` then sets it from the hero's dust
  const shared: Record<string, THREE.Material> = { ...(sharedPodMaterials(texSize, !isOpponent) as Record<string, THREE.Material>), glass: canopyGlass(opts?.kit?.canopy ?? 0) };
  const glowCol = new THREE.Color(colors[2]);
  const linkCol = new THREE.Color(binderTint(def, colors[2]));
  const pilot = PILOTS.find(p => p.id === def.pilotId) ?? PILOTS[0];
  const suit = suitMaterial(pilot.color), skin = skinMaterial(pilot.skin);

  const group = new THREE.Group(); const body = new THREE.Group(); group.add(body);

  // ==================== SHARED-PIPELINE, ARTICULATED 2-LOD OPPONENT POD ====================
  if (isOpponent) {
    const A = assembleRival(def, seg, pilot.head, colors, opts?.pattern, kit, true); // true: also the mid stage (3A-4)
    const animate = rig(A, pilot.skill*27);
    body.position.z = A.bodyZ;
    const oppHull = sharedOpponentHullMaterial(1024, relief);
    const oppFlame = sharedOpponentFlameMaterial();
    const oppBinder = sharedOpponentBinderMaterial();
    const oppGlow = getOppGlow();
    const shadowMeshes: THREE.Mesh[] = [];
    const engines: THREE.Object3D[] = [];

    const nearGrp = new THREE.Group(); body.add(nearGrp);
    const lamps = lampSockets(def.id, A, seg, kit.intake, nearGrp);
    const hiders: Hider[] = []; // meshes that carry Bruchteile
    const sootMeshes: { m: THREE.Mesh; where: 'cockpit' | number }[] = []; // hull meshes: soot per mesh (userData.scorch)
    const plumes: { m: THREE.Mesh; side: number }[] = [];                  // one merged plume mesh per engine side (userData.power)
    const haze = { hero: false, heat: 0, speed: 0 };                         // 3D-3-3a: what the heat haze feed of podJets.ts reads (written at the start of `update`)
    const jetDamage = newJetDamage();                                        // 3D-2b-3-3b-2: what the damage look of the nets is, for the raymarched jets (written below, near stage)
    const addBuckets = (buckets: Map<string, THREE.BufferGeometry>, parent: THREE.Object3D, where: 'cockpit' | number) => {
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
        if (k === 'hull') { m.userData.scorch = 0; m.userData.flapAngle = 0; sootMeshes.push({ m, where }); }
        parent.add(m);
        const rg = rangesIn(A.breaks, where, k); if (rg.length) hiders.push(new Hider(m, rg));
      }
    };

    // Articulated Left & Right engine groups pivoted at each bank's true 3D centroid!
    const oppPetals: { m: THREE.Mesh; side: number; engines: number[] }[] = []; let oppBoost = 0, oppThr = 0;
    const oppRotors: { m: THREE.Mesh; spin: number; engine: number; geo: THREE.BufferGeometry; lost?: THREE.BufferGeometry }[] = []; // open rotors turn on Gegner pods too (shared material, own mesh)
    const oppPivots: THREE.Vector3[] = [];
    A.banks.forEach((bank, bi) => {
      oppPivots.push(bank.pivot);
      const grp = new THREE.Group(); grp.position.copy(bank.pivot); nearGrp.add(grp); engines.push(grp);
      addBuckets(bank.buckets, grp, bi);
      for (const r of bank.rotors) { const rm = new THREE.Mesh(coat(r.geo,A.owned), shaftMat); rm.name = `Rotor-${r.engine}`; rm.rotation.z = r.engine*0.7; rm.position.copy(r.pos); rm.castShadow = false; rm.receiveShadow = true; grp.add(rm); oppRotors.push({ m: rm, spin: r.spin, engine: r.engine, geo: rm.geometry, lost: r.lost && coat(r.lost,A.owned) }); }
      if (bank.petals) {
        const pm = new THREE.Mesh(bank.petals, petalMaterial());
        pm.userData.open = nozzleAperture(0, 0); pm.userData.petalRate = 0; pm.userData.petalFlutter = 0; pm.userData.petalSpread = 0; pm.userData.petalPhase = 0; pm.userData.heat = 0; pm.userData.gimbal = new THREE.Vector2(0, 0); pm.userData.glowCol = glowCol.clone();
        grp.add(pm);
        oppPetals.push({ m: pm, side: bank.side, engines: bank.rotors.map(r => r.engine) });
      }
      if (bank.flames) {
        const fm = new THREE.Mesh(bank.flames, oppFlame);
        fm.renderOrder = 2;
        fm.userData = { power: 1, pinch: 0.2, jetPhase: drive.bank(bank.side).phase, aim: drive.aim, reach: 1 };
        grp.add(fm); plumes.push({ m: fm, side: bank.side });
        const rg: PartRange[] = []; for (const [id, sh] of A.breaks) for (const f of sh.flames) if (f.bank === bi) rg.push({ id, start: f.start, count: f.count }); // plumes of engines that can flame out
        if (rg.length) hiders.push(new Hider(fm, rg));
      }
    });
    // Cockpit + cables + extras
    addBuckets(A.cockpit, nearGrp, 'cockpit');
    const frames = bankFrames(engines, oppPivots, steerRig.pose);
    const actuate = pressureMotion(engines, drive);
    if (A.layout.floatingStack) for (const r of oppRotors) if (r.engine >= 2) r.m.userData.upperSide = r.engine === 2 ? -1 : 1;
    const binderMeshes = A.binders.map(b => {
      const bm = new THREE.Mesh(b.geo, oppBinder);
      bm.userData = { bankL: frames.left, bankR: frames.right, shift: 0, boost: 0, instability: 0, field: drive.field };
      bm.renderOrder = 3; nearGrp.add(bm); return bm;
    });

    // Far LOD (> 48 m): 3 shared-material draws
    const farGrp = new THREE.Group(); farGrp.visible = false; body.add(farGrp);
    const fhM = new THREE.Mesh(A.far.hull, getOppFarHull()); fhM.receiveShadow = true; farGrp.add(fhM);
    farGrp.add(new THREE.Mesh(A.far.dark, shared.dark));
    const farLight = new THREE.Mesh(A.far.glow, distantExhaust());
    farLight.userData.power = 1; farLight.userData.lost = 0;
    farGrp.add(farLight);

    // Mid LOD (3A-4, 48 .. 80 m): the near model frozen in its neutral pose, 3 draws with the far stage's materials. It is added AFTER the far
    // group on purpose: `win.stats` of tools/harness/pods.ts counts `body.children[0]` (near) and `[1]` (far).
    const midGrp = new THREE.Group(); midGrp.visible = false; body.add(midGrp);
    const mhM = new THREE.Mesh(A.mid!.hull, getOppFarHull()); mhM.receiveShadow = true; midGrp.add(mhM);
    midGrp.add(new THREE.Mesh(A.mid!.dark, shared.dark));
    const midLight = new THREE.Mesh(A.mid!.glow, distantExhaust());
    midLight.userData.power = 1; midLight.userData.lost = 0;
    midGrp.add(midLight);

    // The mid stage ends at 80 m: the probe of 3A-4 (docs/verlauf/teil3/3A-4.md) shows it calm there and shimmering at 105 m, where the far stage is cleaner.
    const MID_END = 80;
    const setDistance = (d: number, forceAll = false) => {
      if (forceAll) { nearGrp.visible = true; midGrp.visible = true; farGrp.visible = true; return; }
      const useNear = d < 48 * podLodScale, useMid = !useNear && d < MID_END * podLodScale;
      nearGrp.visible = useNear;
      midGrp.visible = useMid;
      farGrp.visible = !useNear && !useMid && d < 520 * Math.max(1, podLodScale);
      const wantSh = d < 78 * Math.min(2, podLodScale);
      if (useNear) for (let i = 0; i < shadowMeshes.length; i++) shadowMeshes[i].castShadow = wantSh;
      else if (useMid) mhM.castShadow = wantSh;
      else fhM.castShadow = wantSh;
    };
    const floatStack = A.layout.floatingStack ? floatingEngines(nearGrp) : undefined;
    let left = 0, right = 0, basePL = 0, basePR = 0, baseRB = 0;
    const applyOppBanks = () => frames.apply(left, right, basePL, basePR, baseRB);
    const setEngineMotion = (yL: number, yR: number, pitchL: number, pitchR: number, rollBank: number) => {
      left = yL; right = yR; basePL = pitchL; basePR = pitchR; baseRB = rollBank;
      if (nearGrp.visible) applyOppBanks();
    };
    // rivals: nozzle petals contract progressively with throttle and boost. `dmgL` / `dmgR` are HEALTH fractions like on the player pod.
    const update = (t: number, throttle = 0, boost = 0, airbrake = 0, dmgL = 1, dmgR = 1, heat = 0, driver?: Driver) => {
      haze.heat = heat; haze.speed = driver?.vel ? Math.hypot(driver.vel.x, driver.vel.z) : 0; // 3D-3-3a: the same two inputs the old haze reads (`pod.heat` and the horizontal speed)
      const dtR = servos.step(t, driver?.steer ?? 0, driver?.input?.brake ?? 0, airbrake, Math.max(0, throttle), boost);
      const sp = steerRig.step(t, driver?.steer ?? 0, driver?.rollCtl ?? 0, throttle, boost, driver?.input?.brake ?? 0, airbrake, left, right, driver?.slideK ?? 0, 0.78);
      if (nearGrp.visible) {
        applyOppBanks();
        animate(t, throttle, boost, airbrake, driver);
        for (const { m, where } of sootMeshes) {
          if (where !== 'cockpit') m.userData.flapAngle = servos.angle(A.banks[where].side);
        }
        A.moveCables(frames.left, frames.right, t); floatStack?.(t);
      }
      podSharedTime.value = t;
      oppThr += (Math.max(0, throttle) - oppThr) * Math.min(1, dtR * (throttle > oppThr ? 7 : 4.5));
      oppBoost += (boost - oppBoost) * Math.min(1, dtR * (boost > oppBoost ? 9 : 4.5));
      drive.step(dtR, t, oppThr, oppBoost, heat, sp);
      if (nearGrp.visible) actuate(Math.max(airbrake, driver?.input?.brake ?? 0));
      farLight.userData.power = midLight.userData.power = 0.61 + 0.27*throttle + 0.29*oppBoost;
      farLight.userData.lost = midLight.userData.lost = engineOut.reduce((mask, lost, i) => lost ? mask | (1 << i) : mask, 0);
      if (nearGrp.visible) { // damage look: soot per engine side, weaker and sputtering plumes below 35 % / 15 % health
        const hpMin = Math.min(dmgL, dmgR);
        for (let i = 0; i < sootMeshes.length; i++) { const s = sootMeshes[i]; s.m.userData.scorch = s.where === 'cockpit' ? Math.min(0.6, (1 - hpMin) * 0.6) : Math.min(1, (1 - (A.banks[s.where].side < 0 ? dmgL : dmgR)) * 1.1); }
        for (const link of binderMeshes) {
          link.userData.shift = sp.shift; link.userData.boost = oppBoost;
          link.userData.instability = Math.max(0, 0.55 - hpMin) / 0.55;
        }
        for (let i = 0; i < plumes.length; i++) {
          const { side, m } = plumes[i], bank = drive.bank(side), hp = side < 0 ? dmgL : dmgR;
          const sputter = hp < 0.15 ? 0.35 + 0.55 * Math.abs(Math.sin(t * (41 + i * 6))) : 1;
          const weak = hp < 0.35 ? 0.55 + 0.45 * hp / 0.35 : 1;
          m.userData.power = (0.48 + 0.38 * bank.throttle + 0.34 * bank.boost) * weak * sputter;
          m.userData.pinch = bank.pinch;
          m.userData.reach = bank.length * sputter;
          jetDamage.length[side < 0 ? 0 : 1] = sputter; jetDamage.glow[side < 0 ? 0 : 1] = weak * sputter; // 3D-2b-3-3b-2: the same two factors, without throttle and boost (the jet has its own)
        }
      }
      for (let i = 0; i < oppPetals.length; i++) {
        const p = oppPetals[i], dead = p.engines.length > 0 && p.engines.every(ei => engineOut[ei]);
        const bank = drive.bank(p.side);
        p.m.userData.open = dead ? 0.84 : bank.open;
        p.m.userData.petalRate = dead ? 0 : bank.rate; p.m.userData.petalFlutter = dead ? 0 : bank.flutter; p.m.userData.petalSpread = dead ? 0 : bank.spread; p.m.userData.petalPhase = bank.petalPhase; // 3D-1: every petal on its own
        p.m.userData.heat = dead ? 0 : bank.heat;
        (p.m.userData.gimbal as THREE.Vector2).set(dead ? 0 : sp.gimbalX, dead ? 0 : sp.gimbalY);
      }
      const angle = shaft.step(t, throttle, boost);
      if (nearGrp.visible) for (const r of oppRotors) if (!engineOut[r.engine]) r.m.rotation.z += shaftAdvance(angle,r.spin,A.layout.engines[r.engine].spec.blades);
    };
    // Bruchteile: geometry is cut out of the shared-material meshes (no extra draws, no extra pipelines); a rotor swaps to its damaged twin
    const engineOut = A.layout.engines.map(() => false);
    const setParts = partsSwitch(def.id, A.breaks, hiders, (_id, lost, sh) => {
      for (const e of sh.engines) engineOut[e] = lost;
      for (const e of sh.fans) for (const r of oppRotors) if (r.engine === e && r.lost) r.m.geometry = lost ? r.lost : r.geo;
    });
    const partBody = (i: number, out: THREE.Vector3) => { const sh = A.breaks.get(damageModel(def.id).parts[i]?.id ?? ''); return sh ? out.copy(sh.center) : out.set(0, 0, 0); };
    const dispose = () => { A.owned.forEach(g => g.dispose()); };
    const exhaustWorld = bindExhaust(A, body, engines, nearGrp, drive.aim);
    return { group, body, engines, drive, lamps, jetDamage, haze, smoke: engineOut.map(() => new EngineSmoke()), exhaustLocal: A.exhaustLocal, exhaustWorld, flames: [], exhaustJet: A.exhaustJet, plumes: plumes.map(p => p.m), nearStage: () => nearGrp.visible, eye: A.eye, hood: A.hood, update, setEngineMotion, setDistance, setParts, engineOut, partBody, fragments: fragmentSource(A, def.id, colors), dispose };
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
  const flameL = flameMaterial(glowCol, false), coreL = flameMaterial(glowCol, true);
  const flameR = flameMaterial(glowCol, false), coreR = flameMaterial(glowCol, true);
  const cabMat = cableFlexMaterial();
  const cabLift = cabMat.userData.uLift as { value: THREE.Vector2 };
  const cabBankL = cabMat.userData.uBankL as { value: THREE.Matrix4 };
  const cabBankR = cabMat.userData.uBankR as { value: THREE.Matrix4 };
  const cabFlex = cabMat.userData.uFlex as { value: THREE.Vector4 };
  const cabMount = cabMat.userData.mount as { value: THREE.Matrix4 };
  const own: THREE.Material[] = [hullL, hullR, hullC, glow, flameL, coreL, flameR, coreR, cabMat];
  // 3B-3b: the six alloys of this pod are its own, one uniform set (`wearU`) for all of them; they go with the pod
  const alloyU = shared.steel.userData.wearU as AlloyU;
  for (const k of ALLOY_KEYS) own.push(shared[k]);
  const matFor = (k: string, hull: THREE.Material) => (k === 'hull' ? hull : k === 'glow' ? glow : k === 'suit' ? suit : k === 'skin' ? skin : shared[k]);

  const hiders: Hider[] = []; // meshes that carry Bruchteile or the pilot
  const addMeshes = (parts: Map<string, THREE.BufferGeometry>, parent: THREE.Object3D, hull: THREE.Material, where: 'cockpit' | number) => {
    const made: { k: string; m: THREE.Mesh }[] = [];
    for (const [k, g] of parts) {
      const mat = matFor(k, hull); if (!mat) continue;
      const m = new THREE.Mesh(g, mat); const fx = k === 'glow' || k === 'glass';
      m.castShadow = !fx && SHADOW_KEYS.has(k); m.receiveShadow = !fx;
      if (k === 'glass') m.renderOrder = 1; parent.add(m); made.push({ k, m });
      const rg = rangesIn(A.breaks, where, k);
      if (where === 'cockpit') { const start = A.pilotStart.get(k); if (start !== undefined && g.index && start < g.index.count) rg.push({ id: PILOT, start, count: g.index.count - start }); } // the pilot's triangles are the last ones
      if (rg.length) hiders.push(new Hider(m, rg));
    }
    return made;
  };

  const engines: THREE.Object3D[] = [];
  const fans: THREE.Mesh[] = []; const fanGeo: { fan: THREE.BufferGeometry; lost?: THREE.BufferGeometry }[] = [];
  const flaps: { m: THREE.Object3D; sign: number; side: number; gain: number; axis: THREE.Vector3; seg: number }[] = [];
  // 3C-4b: an ring racer (Cinder) moves each of its four segments per bank by its own servo angle (podRingServo.ts); every other racer keeps one angle per bank
  const ringRacer = flapConfigFor(def.id).ring === true;
  const ringServos = ringRacer ? [new RingSegServo(-1), new RingSegServo(1)] : null;
  const ramMeshes: { m: THREE.Mesh; side: number }[] = [];
  const hwMeshes: { m: THREE.Mesh; side: number }[] = [];
  const petals: { m: THREE.Mesh; engine: number; side: number }[] = []; // (`m`: the hinge group of a flap)
  const flames: { m: THREE.Mesh; side: number; engine: number; core: boolean; flat: boolean }[] = [];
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
      {
        const pm = new THREE.Mesh(eg.petals, petalMaterial());
        pm.position.copy(off); pm.userData.open = nozzleAperture(0, 0); pm.userData.petalRate = 0; pm.userData.petalFlutter = 0; pm.userData.petalSpread = 0; pm.userData.petalPhase = 0; pm.userData.heat = 0; pm.userData.gimbal = new THREE.Vector2(0, 0); pm.userData.glowCol = glowCol.clone();
        pm.castShadow = false; pm.receiveShadow = true; engGrp.add(pm); petals.push({ m: pm, engine: index, side });
      }
      for (const f of egFlaps) { // a flap turns on a hinge group; its geometry stays in bank space, so the hull's Treffermarken land on it where they should
        const hinge = new THREE.Group(); hinge.position.copy(f.hinge); const m = new THREE.Mesh(f.geo, hull); m.position.copy(f.hinge).negate();
        const axis = new THREE.Vector3(Math.cos(f.phi), -Math.sin(f.phi), 0);
        m.castShadow = false; m.receiveShadow = true; hinge.add(m); engGrp.add(hinge);
        flaps.push({ m: hinge, sign: f.sign, side, gain: f.gain ?? 1, axis, seg: ringRacer ? ringSegIndex(f.phi ?? 0) : -1 });
      }
      for (const core of [false, true]) {
        const m = new THREE.Mesh(core ? eg.flameCore : eg.flameOuter, side < 0 ? (core ? coreL : flameL) : (core ? coreR : flameR));
        m.position.set(off.x, off.y, off.z + eg.flameZ); m.renderOrder = 2; engGrp.add(m);
        flames.push({ m, side, engine: index, core, flat: !!eg.hard.nozzle.slot });
      }
      if (A.layout.floatingStack && index >= 2) {
        for (let i = firstChild; i < engGrp.children.length; i++) engGrp.children[i].userData.upperSide = side;
      }
    }
    if (bank.flapHardware) {
      const hw = new THREE.Mesh(bank.flapHardware, flapHardwareMaterial());
      hw.userData.flapAngle = 0; hw.userData.flapOff = new THREE.Vector4(); hw.castShadow = false; hw.receiveShadow = true;
      engGrp.add(hw); hwMeshes.push({ m: hw, side });
    }
    if (bank.rams) {
      const rm = new THREE.Mesh(bank.rams, flapRamMaterial());
      rm.userData.flapAngle = 0; rm.userData.flapOff = new THREE.Vector4(); rm.castShadow = false; rm.receiveShadow = true;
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
  const cabMesh = new THREE.Mesh(A.cables, cabMat); cabMesh.castShadow = false; cabMesh.receiveShadow = true; body.add(cabMesh);

  let binderU: FxU | null = null;
  if (A.binders.length) { // one material, one mesh per binder (X on the Quadra Lumber)
    const bMat = binderMaterial(linkCol); own.push(bMat); binderU = bMat.userData.u as FxU;
    A.binders.forEach(g => {
      const bm = new THREE.Mesh(g, bMat); bm.renderOrder = 3; body.add(bm);
    });
  }
  const frames = bankFrames(engines, heroPivots, steerRig.pose);
  const actuate = pressureMotion(engines, drive);
  let inside = false, ckBX = 0, ckBY = 0, ckBZ = 0;
  let hYL = 0, hYR = 0, hPL = 0, hPR = 0, hRB = 0;
  const syncSockets = () => {
    socketFrame(ckGrp, ckView, cabMount.value);
  };
  const applyCockpitPose = () => {
    const sp = steerRig.pose;
    ckGrp.position.set(ckBX, ckBY, ckBZ);
    ckGrp.rotation.set(
      ckBZ * COCKPIT_SWAY.pitch,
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
    if (on === inside) return; inside = on;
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
  const wear = newWear(), look = wearLook(wear);
  const dustTint = new THREE.Color(); // 3B-4: the colour of the dust now (the world's, the storm's), written in `update`
  const qFlap = new THREE.Quaternion(), qDroop = new THREE.Quaternion(), zAxis = new THREE.Vector3(0, 0, 1);
  const haze = { hero: true, heat: 0, speed: 0 }; // 3D-3-3a: what the heat haze feed of podJets.ts reads (written at the start of `update`)
  const jetDamage = newJetDamage(); // 3D-2b-3-3b-2: the damage look of both sides for the raymarched jets (written in `update` from spL and spR)
  /** flame material: time, colour (`hc`) and power – called per frame, so no array is built for the four of them */
  const setFx = (m: THREE.Material, t: number, bank: DriveRig['left'], sputter: number) => {
    const u = m.userData.u as FxU; u.uTime.value = t; u.uColor.value.copy(hc);
    u.uPower.value = (0.48 + bank.throttle * 0.48 + bank.boost * 0.52) * sputter;
    if (u.uPinch) u.uPinch.value = bank.pinch;
    u.uPhase?.value.copy(bank.phase);
  };
  const update = (t: number, throttle: number, boost: number, airbrake: number, dmgL: number, dmgR: number, heat: number, driver?: Driver) => {
    haze.heat = heat; haze.speed = driver?.vel ? Math.hypot(driver.vel.x, driver.vel.z) : 0; // 3D-3-3a: the same two inputs the old haze reads (`pod.heat` and the horizontal speed)
    podSharedTime.value = t;
    animate(t, throttle, boost, airbrake, driver);
    floatStack?.(t);
    const dtF = servos.step(t, driver?.steer ?? 0, driver?.input?.brake ?? 0, airbrake, Math.max(0, throttle), boost);
    if (ringServos) { // 3C-4b: the demand is the one of FlapServos.step (airbrake, or the brake at 0.82)
      const dem = Math.max(airbrake, (driver?.input?.brake ?? 0) * 0.82);
      for (let s = 0; s < 2; s++) ringServos[s].step(dtF, servos.angle(ringServos[s].side), driver?.steer ?? 0, dem);
    }
    thrK += (Math.max(0, throttle) - thrK) * Math.min(1, dtF * (throttle > thrK ? 7 : 4.5));
    boostK += (boost - boostK) * Math.min(1, dtF * (boost > boostK ? 9 : 4.5));
    const stPose = steerRig.step(t, driver?.steer ?? 0, driver?.rollCtl ?? 0, throttle, boostK, driver?.input?.brake ?? 0, airbrake, hYL, hYR, driver?.slideK ?? 0);
    applyHeroBanks();
    applyCockpitPose();
    cabFlex.value.set(stPose.cableSag, stPose.cableWhip, t, boostK);
    drive.step(dtF, t, thrK, boostK, Math.max(glowH, heat), stPose);
    actuate(Math.max(airbrake, driver?.input?.brake ?? 0));
    const spL = dmgL < 0.15 ? 0.35 + 0.55 * Math.abs(Math.sin(t * 41)) : 1;
    const spR = dmgR < 0.15 ? 0.35 + 0.55 * Math.abs(Math.sin(t * 47 + 1)) : 1;
    jetDamage.length[0] = jetDamage.glow[0] = spL; jetDamage.length[1] = jetDamage.glow[1] = spR; // 3D-2b-3-3b-2: the jets burn as weak and as short as the cones below
    // Match exhaust plume width tightly to the contracted nozzle exit; stretch sharply into a focused supersonic lance on boost.
    for (let i = 0; i < flames.length; i++) {
      const f = flames[i]; const sp = f.side < 0 ? spL : spR;
      const bank = drive.bank(f.side), exitR = 1 - bank.pinch, wRound = 0.54 + 0.58 * exitR;
      const sx = f.flat ? 0.86 + 0.18 * exitR : wRound, sy = f.flat ? 0.38 + 0.78 * exitR : wRound;
      const sz = bank.length * (f.core ? 0.92 + 0.48 * bank.pinch : 1.0) * (0.93 + 0.09 * Math.sin(t * 53 + i * 2.1)) * sp;
      f.m.visible = !engineOut[f.engine];
      f.m.rotation.copy(drive.rotation);
      f.m.scale.set(sx, sy, Math.max(0.05, sz));
    }
    const thermal = Math.min(1, Math.max(0, heat - 0.6) * 2.5);
    hc.copy(glowCol).lerp(hot, thermal);
    setFx(flameL, t, drive.left, spL); setFx(coreL, t, drive.left, spL);
    setFx(flameR, t, drive.right, spR); setFx(coreR, t, drive.right, spR);
    glow.color.copy(hc).multiplyScalar(1.1 + boost * 0.3);
    const angle = shaft.step(t, throttle, boost);
    for (const fan of fans) if (!engineOut[fan.userData.engine]) fan.rotation.z += shaftAdvance(angle, fan.userData.spin, A.layout.engines[fan.userData.engine].spec.blades);
    // Session 13: on a badly damaged pod the air-brake flaps rattle loose in the airstream
    // (dmgL / dmgR are HEALTH fractions: 1 = intact – the first version read them as damage and rattled on every healthy pod)
    // Per-engine battle damage: below 55 % HP on an engine, THAT engine's cowling flaps bend ajar, twist & shudder in the airstream!
    const dmgFL = Math.max(0, 0.55 - dmgL) / 0.55, dmgFR = Math.max(0, 0.55 - dmgR) / 0.55;
    for (let i = 0; i < petals.length; i++) {
      const p = petals[i], out = engineOut[p.engine];
      const bank = drive.bank(p.side);
      p.m.userData.open = out ? 0.84 : bank.open;
      p.m.userData.petalRate = out ? 0 : bank.rate; p.m.userData.petalFlutter = out ? 0 : bank.flutter; p.m.userData.petalSpread = out ? 0 : bank.spread; p.m.userData.petalPhase = bank.petalPhase; // 3D-1: every petal on its own
      p.m.userData.heat = out ? 0 : bank.heat * (p.side < 0 ? spL : spR);
      (p.m.userData.gimbal as THREE.Vector2).set(out ? 0 : stPose.gimbalX, out ? 0 : stPose.gimbalY);
      (p.m.userData.glowCol as THREE.Color).copy(hc);
    }
    for (let i = 0; i < hwMeshes.length; i++) {
      const bankA = servos.angle(hwMeshes[i].side);
      hwMeshes[i].m.userData.flapAngle = bankA;
      if (ringServos) ringServos[hwMeshes[i].side < 0 ? 0 : 1].offsets(bankA, hwMeshes[i].m.userData.flapOff); // 3C-4b: the links follow the angle of their own segment
    }
    for (let i = 0; i < ramMeshes.length; i++) {
      const ramA = servos.angle(ramMeshes[i].side);
      ramMeshes[i].m.userData.flapAngle = ramA;
      if (ringServos) ringServos[ramMeshes[i].side < 0 ? 0 : 1].offsets(ramA, ramMeshes[i].m.userData.flapOff); // 3C-4c-2a: the rams follow the angle of their own segment
    }
    for (let i = 0; i < flaps.length; i++) {
      const flp = flaps[i], df = flp.side < 0 ? dmgFL : dmgFR;
      const segA = flp.seg >= 0 && ringServos ? ringServos[flp.side < 0 ? 0 : 1].a[flp.seg] : servos.angle(flp.side); // 3C-4b
      const ang = flp.sign * (segA * flp.gain + (df > 0 ? (0.14 + 0.11 * Math.sin(t * 39 + i * 2.1)) * df : 0));
      qFlap.setFromAxisAngle(flp.axis, ang);
      if (df > 0.25) {
        qDroop.setFromAxisAngle(zAxis, flp.sign * (df - 0.25) * 0.22);
        qFlap.multiply(qDroop);
      }
      flp.m.quaternion.copy(qFlap);
    }
    // The hull glow lags the heat value (metal warms up slowly and stays hot for a while) – a readable overheating indicator
    glowH += (heat - glowH) * Math.min(1, dtF * (heat > glowH ? 1.5 : 0.55));
    const uL = hullL.userData.u as HullU, uR = hullR.userData.u as HullU, uC = hullC.userData.u as HullU;
    // 3B-3: the condition grows with the race clock, but only on a pod that is driven (a velocity is given); the showroom keeps its pod as delivered
    const vel = driver?.vel;
    if (vel) stepWear(wear, dtF, Math.hypot(vel.x, vel.z), throttle, boost, heat, COAT.wet.value); // 3B-4c: the rain of the weather coat washes the dust off
    wearLook(wear, look);
    uL.uDust.value = uR.uDust.value = uC.uDust.value = look.dust; uL.uSoot.value = uR.uSoot.value = uC.uSoot.value = look.soot;
    alloyU.uDust.value = look.dust; alloyU.uSoot.value = look.soot; // 3B-3b: the forge hardware (pylon, couplers, flanges, belly strip) wears with the hull
    if (vel) podFleetWear.uDust.value = look.dust; // 3B-3c: the rivals (near, mid, far) carry the dust of the field = the hero's; a pod that is not driven (showroom) leaves it alone
    raceDust(dustTint); uL.uDustCol.value.copy(dustTint); uR.uDustCol.value.copy(dustTint); uC.uDustCol.value.copy(dustTint); alloyU.uDustCol.value.copy(dustTint); if (vel) podFleetWear.uDustCol.value.copy(dustTint); // 3B-4: the dust has the colour of the world (the storm's while one lies over the field); at dust 0 the colour is not read
    uL.uScorch.value = Math.min(1, (1 - dmgL) * 1.1 + Math.max(0, heat - 0.75) * 0.8 + look.scorchAdd); uL.uHeat.value = glowH; uL.uWear.value = 0.28 + (1 - dmgL) * 0.35 + look.wearAdd;
    uR.uScorch.value = Math.min(1, (1 - dmgR) * 1.1 + Math.max(0, heat - 0.75) * 0.8 + look.scorchAdd); uR.uHeat.value = glowH; uR.uWear.value = 0.28 + (1 - dmgR) * 0.35 + look.wearAdd;
    uC.uScorch.value = Math.min(0.6, (1 - Math.min(dmgL, dmgR)) * 0.6 + look.scorchAdd * 0.5); uC.uWear.value = 0.28 + (1 - Math.min(dmgL, dmgR)) * 0.3 + look.wearAdd;
    if (binderU) {
      const hpLow = Math.min(dmgL, dmgR);
      const instab = Math.max(0, 0.55 - hpLow) / 0.55;
      binderU.uTime.value = t; binderU.uColor.value.copy(linkCol).lerp(hot, thermal);
      binderU.uPower.value = (0.62 + throttle * 0.34 + boostK * 0.52) * (0.72 + 0.28 * Math.min(1, hpLow * 3));
      if (binderU.uBoost) binderU.uBoost.value = boostK;
      if (binderU.uShift) binderU.uShift.value = drive.shift;
      binderU.uField?.value.copy(drive.field);
      if (binderU.uInstability) binderU.uInstability.value = instab;
    }
    // dash lamps: boost (cyan while boosting) · heat (green → amber → red, blinks near the limit) · damage (worse engine side)
    const blink = Math.sin(t * 14) > 0 ? 1 : 0.25, hpMin = Math.min(dmgL, dmgR);
    if (boostK > 0.08) setLamp(0, 0.2, 1.9, 2.6); else setLamp(0, 0.02, 0.12, 0.2);
    if (heat > 0.85) setLamp(1, 2.6 * blink, 0.16 * blink, 0.05); else if (heat > 0.55) setLamp(1, 2.2, 1.1, 0.08); else setLamp(1, 0.12, 1.3, 0.25);
    if (hpMin < 0.3) setLamp(2, 2.6 * blink, 0.14 * blink, 0.06); else if (hpMin < 0.6) setLamp(2, 2.2, 1.1, 0.08); else setLamp(2, 0.12, 1.3, 0.25);
  };
  // Bruchteile: geometry is cut out of its meshes (no extra draws), engines flame out, a rotor swaps to its damaged twin; the energy link stays live
  const setParts = partsSwitch(def.id, A.breaks, hiders, (_id, lost, sh) => {
    for (const e of sh.engines) engineOut[e] = lost;
    for (const e of sh.fans) { const fg = fanGeo[e], fm = fans.find(f => f.userData.engine === e); if (fg?.lost && fm) fm.geometry = lost ? fg.lost : fg.fan; }
  });
  const partBody = (i: number, out: THREE.Vector3) => { const sh = A.breaks.get(damageModel(def.id).parts[i]?.id ?? ''); return sh ? out.copy(sh.center) : out.set(0, 0, 0); };
  // Treffermarken: each of the three hull materials (left bank, right bank, cockpit) remembers its last HIT_MARKS hits
  const hulls = [hullL, hullR, hullC].map(h => (h.userData.u as HullU).uHits), hitNext = [0, 0, 0], hv = new THREE.Vector3();
  const mark = (hull: number, x: number, y: number, z: number, k: number) => { hulls[hull][hitNext[hull]++ % HIT_MARKS].value.set(x, y, z, k); };
  const hitMark = (bx: number, by: number, bz: number, strength: number) => {
    scratchWear(wear, strength); // 3B-3: every hit also leaves its share of Schrammen on the whole hull (the Treffermarke below is the local burn)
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
  const dispose = () => { own.forEach(m => m.dispose()); A.owned.forEach(g => g.dispose()); };
  const exhaustWorld = bindExhaust(A, body, engines, undefined, drive.aim);
  return { group, body, engines, drive, lamps, jetDamage, haze, smoke: engineOut.map(() => new EngineSmoke()), exhaustLocal: A.exhaustLocal, exhaustWorld, flames, exhaustJet: A.exhaustJet, plumes: [], nearStage: () => true, eye: A.eye, cockpitFrame: ckGrp, hood: A.hood, update, setEngineMotion, setDistance: () => {}, setCockpitSway, setCockpitView, setParts, engineOut, partBody, fragments: fragmentSource(A, def.id, colors), hitMark, clearMarks, wear, dispose };
}
