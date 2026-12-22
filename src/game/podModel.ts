import * as THREE from 'three';
import { PILOTS, type PodDef } from './data';
import { assembleHero, assembleRival, bindExhaust, bindLights, rivalLodTier, segFor, skinPoint, socketFrame, stackPhase, STACK_TRAVEL, visibleIndices, type BreakShow, type PartRange, type RivalAssembly } from './podAssembly';
import { damageModel } from './podDamage';
import { tuneTiers, type KitSpec } from './podKitParts';
import type { StatKey } from './data';
import { LAMP_VERTS } from './podCockpits';
import { softSkin } from './softSkin';
import { fragmentSource } from './wreckage';
import { pilotMotion } from './pilotMotion';
import type { Chassis } from './softBody';
import { FlapServos, RotorClock, shaftAdvance, spinnerMap, spinnerUVs } from './rotor';
import { COCKPIT_SWAY } from './podDesigns';
import { LOCAL_SHADOW_LAYER, setMeshOccluded } from './culling';
import {
  binderMaterial, cableFlexMaterial, distantExhaust, flameMaterial, hullMaterial, mechMaterial, podSharedTime,
  sharedOpponentBinderMaterial, sharedOpponentFlameMaterial, sharedOpponentHullMaterial,
  sharedPodMaterials, skinMaterial, suitMaterial, canopyGlass, type FxU, type HullU, petalMaterial, HIT_MARKS } from './podMaterials';

interface Driver {
  input?: { brake: number }; steer: number; roll: number; shake: number;
  pitchCtl?: number; vel?: { x: number; z: number }; engVL?: number; engVR?: number;
  boostOut?: boolean; structure?: Chassis;
}

/** Visual-only 6-DOF engine-bank choreography (steer surge/toe/bank, brake flare/splay, boost lunge/torque/rumble). */
class BankChoreo {
  steer = 0; brake = 0; pitch = 0; lunge = 0; lungeV = 0;
  step(dt: number, steer: number, brake: number, boost: number, pitchCtl: number) {
    if (dt <= 0) return;
    const fs = 1 - Math.exp(-dt * 9.5), fb = 1 - Math.exp(-dt * 11);
    this.steer += (THREE.MathUtils.clamp(steer, -1, 1) - this.steer) * fs;
    this.brake += (THREE.MathUtils.clamp(brake, 0, 1) - this.brake) * fb;
    this.pitch += (THREE.MathUtils.clamp(pitchCtl, -1, 1) - this.pitch) * fs;
    // Punchy under-damped spring for boost ignition lunge (+0.32 m settled, ~+0.42 m kick)
    const n = Math.max(1, Math.ceil(dt / 0.016)), h = dt / n, w = 13.5, z = 0.48;
    for (let i = 0; i < n; i++) {
      this.lungeV += ((boost - this.lunge) * w * w - 2 * z * w * this.lungeV) * h;
      this.lunge += this.lungeV * h;
    }
  }
  apply(
    grp: THREE.Object3D, piv: THREE.Vector3, side: -1 | 1,
    baseY: number, baseP: number, baseRoll: number,
    t: number, dmg: number, vY: number, scale = 1,
  ) {
    const st = this.steer * scale, br = this.brake * scale, lg = this.lunge * scale;
    // side = -1 is screen-RIGHT (inner on steer > 0), side = +1 is screen-LEFT (outer on steer > 0)
    const outer = side * st;
    const rumble = (Math.max(0, lg) * 0.016 + br * 0.012 + dmg * 0.022) * scale;
    const rx = Math.sin(t * 47 + side * 1.7) * rumble, ry = Math.cos(t * 59 + side * 2.3) * rumble;
    const dx = side * (br * 0.095 - Math.max(0, lg) * 0.065) + rx;
    const dz = outer * 0.24 - br * 0.22 + lg * 0.30;
    const heaveP = THREE.MathUtils.clamp(-vY * 0.008, -0.04, 0.04) * scale;
    const rotX = baseP - outer * 0.048 + br * 0.055 - lg * 0.058 - this.pitch * 0.045 * scale + heaveP + ry * 0.4;
    const rotY = -st * 0.06 + side * br * 0.042;
    const rotZ = baseRoll * 0.22 + st * 0.13 + side * (Math.max(0, lg) * 0.05 - br * 0.035) + rx * 0.45;
    grp.position.set(piv.x + dx, piv.y + baseY + ry, piv.z + dz);
    grp.rotation.set(rotX, rotY, rotZ);
  }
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
  /** World-space pose of the pod's 4 mounted light sockets (0/1 = head L/R, 2/3 = nav L/R). */
  lightWorld: ReturnType<typeof bindLights>;
  /** True when the currently visible LOD already carries merged 3D headlight housings. */
  hasLightHousing: () => boolean;
  eye: THREE.Vector3;
  hood: THREE.Vector3;
  update: (t: number, throttle: number, boost: number, airbrake: number, dmgL: number, dmgR: number, heat: number, driver?: Driver) => void;
  /** Applies dynamic left/right engine vertical heave & pitch (moves engines, binder & control cables seamlessly!) */
  setEngineMotion: (yL: number, yR: number, pitchL: number, pitchR: number, rollBank: number) => void;
  /** Switches automatic distance LOD & shadow casting on opponent pods (use forceAll=true for shader warmup; `inView=false` skips off-screen CPU skinning & drops to shadow LOD) */
  setDistance: (dist: number, forceAll?: boolean, inView?: boolean) => void;
  /** Shadow-safe per-view occlusion toggle (disables layer 0 on pod meshes, keeps `SUN_SHADOW_LAYER` when `keepShadow`). */
  setOccluded?: (occluded: boolean, keepShadow: boolean) => void;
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
const rotorMetal = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.69, roughness: 0.31, envMapIntensity: 1.16 });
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
function getOppFarHull() { return sharedOppFarHull ?? (sharedOppFarHull = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.48, roughness: 0.34 })); }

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
export function buildPodModel(def: PodDef, colors: [string, string, string], quality = 2, texRes = 1024, isOpponent = false, opts?: PodLook): PodVisual {
  const seg = segFor(quality, isOpponent);
  const texSize = texRes >= 2048 && !isOpponent ? 2048 : 1024;
  const fin = opts?.finish ?? 0;
  const shaft = new RotorClock();
  const servos = new FlapServos();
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
  const pilot = PILOTS.find(p => p.id === def.pilotId) ?? PILOTS[0];
  const suit = suitMaterial(pilot.color), skin = skinMaterial(pilot.skin);

  const group = new THREE.Group(); const body = new THREE.Group(); group.add(body);

  // ==================== SHARED-PIPELINE, ARTICULATED 2/3-LOD OPPONENT POD ====================
  // On Ultra (quality >= 3, seg 28), adds a 14-seg `mid` tier (body.children[2], keeping near=[0] & far=[1] for statsAll!)
  // with identical shared materials (0 extra pipelines) and ~3× fewer triangles beyond 54 m or when off-screen.
  if (isOpponent) {
    const A = assembleRival(def, seg, pilot.head, colors, opts?.pattern, kit);
    const posePilot = pilotMotion(A, pilot.skill * 27), deformSkin = softSkin(A);
    body.position.z = A.bodyZ;
    const oppHull = sharedOpponentHullMaterial(1024);
    const oppFlame = sharedOpponentFlameMaterial();
    const oppBinder = sharedOpponentBinderMaterial();
    const oppGlow = getOppGlow();
    const hiders: Hider[] = []; // meshes that carry Bruchteile (both near & mid tiers)

    const buildTier = (R: RivalAssembly) => {
      const grp = new THREE.Group();
      const shadows: { m: THREE.Mesh; primary: boolean; hullOnly: boolean }[] = [];
      const engs: THREE.Object3D[] = [];
      const pivots: THREE.Vector3[] = [];
      const soot: { m: THREE.Mesh; where: 'cockpit' | number }[] = [];
      const plumes: { m: THREE.Mesh; side: number }[] = [];
      const petals: THREE.Mesh[] = [];
      const rotors: { m: THREE.Mesh; spin: number; engine: number; geo: THREE.BufferGeometry; lost?: THREE.BufferGeometry }[] = [];
      const binders: { m: THREE.Mesh; y: number }[] = [];
      const addBuckets = (buckets: Map<string, THREE.BufferGeometry>, parent: THREE.Object3D, where: 'cockpit' | number) => {
        for (const [k, mg] of buckets) {
          const mat = k === 'hull' ? oppHull : k === 'glow' ? oppGlow : k === 'suit' ? suit : k === 'skin' ? skin : shared[k];
          if (!mat) continue;
          const m = new THREE.Mesh(mg, mat);
          const fx = k === 'glow' || k === 'glass';
          const cast = OPP_SHADOW_KEYS.has(k);
          m.castShadow = cast; m.receiveShadow = !fx;
          if (cast) shadows.push({ m, primary: k === 'hull' || k === 'dark', hullOnly: k === 'hull' });
          if (k === 'glass') m.renderOrder = 1;
          if (k === 'hull') { m.userData.scorch = 0; m.userData.flapAngle = 0; soot.push({ m, where }); }
          parent.add(m);
          const rg = rangesIn(R.breaks, where, k); if (rg.length) hiders.push(new Hider(m, rg));
        }
      };
      R.banks.forEach((bank, bi) => {
        pivots.push(bank.pivot);
        const eg = new THREE.Group(); eg.position.copy(bank.pivot); grp.add(eg); engs.push(eg);
        addBuckets(bank.buckets, eg, bi);
        for (const r of bank.rotors) { const rm = new THREE.Mesh(coat(r.geo, R.owned), shaftMat); rm.name = `Rotor-${r.engine}`; rm.rotation.z = r.engine*0.7; rm.position.copy(r.pos); rm.castShadow = false; rm.receiveShadow = true; eg.add(rm); rotors.push({ m: rm, spin: r.spin, engine: r.engine, geo: rm.geometry, lost: r.lost && coat(r.lost, R.owned) }); }
        if (bank.petals) { const pm = new THREE.Mesh(bank.petals, petalMaterial()); pm.userData.open = 0; pm.userData.vecX = 0; pm.userData.vecY = 0; eg.add(pm); petals.push(pm); }
        if (bank.flames) {
          const fm = new THREE.Mesh(bank.flames, oppFlame); fm.renderOrder = 2; fm.userData.power = 1; eg.add(fm); plumes.push({ m: fm, side: bank.side });
          const rg: PartRange[] = []; for (const [id, sh] of R.breaks) for (const f of sh.flames) if (f.bank === bi) rg.push({ id, start: f.start, count: f.count });
          if (rg.length) hiders.push(new Hider(fm, rg));
        }
      });
      addBuckets(R.cockpit, grp, 'cockpit');
      if (R.layout.floatingStack) for (const r of rotors) if (r.engine >= 2) r.m.userData.upperSide = r.engine === 2 ? -1 : 1;
      R.binders.forEach(b => {
        const bm = new THREE.Mesh(b.geo, oppBinder); bm.position.y = b.baseY; bm.renderOrder = 3; grp.add(bm); binders.push({ m: bm, y: b.baseY });
      });
      const floatStack = R.layout.floatingStack ? floatingEngines(grp) : undefined;
      return { R, grp, shadows, engs, pivots, soot, plumes, petals, rotors, binders, floatStack, cabPrev: new Float64Array(6).fill(NaN) };
    };

    const nearT = buildTier(A);
    const nearGrp = nearT.grp, engines = nearT.engs, oppPivots = nearT.pivots;
    body.add(nearGrp); // body.children[0] (expected by tools/harness/pods.ts statsAll)

    // Far LOD: 3 shared-material draws — body.children[1] (expected by statsAll)
    const farGrp = new THREE.Group(); farGrp.visible = false; body.add(farGrp);
    const fhM = new THREE.Mesh(A.far.hull, getOppFarHull()); fhM.receiveShadow = true; farGrp.add(fhM);
    farGrp.add(new THREE.Mesh(A.far.dark, shared.dark));
    const farLight = new THREE.Mesh(A.far.glow, distantExhaust());
    farLight.userData.power = 1; farLight.userData.lost = 0;
    farGrp.add(farLight);

    // Optional Ultra mid LOD (14-seg, identical shared pipelines) — body.children[2]
    const midSeg = segFor(2, true);
    const midA = seg > midSeg ? assembleRival(def, midSeg, pilot.head, colors, opts?.pattern, kit) : null;
    const midT = midA ? buildTier(midA) : null;
    if (midT) { midT.grp.visible = false; body.add(midT.grp); }

    let curDist = 0, curInView = true, oppOpen = 0;
    const setDistance = (d: number, forceAll = false, inView = true) => {
      curDist = d; curInView = inView;
      if (forceAll) {
        nearGrp.visible = true; farGrp.visible = true; if (midT) midT.grp.visible = true;
        for (let i = 0; i < nearT.shadows.length; i++) { nearT.shadows[i].m.castShadow = true; nearT.shadows[i].m.layers.enable(LOCAL_SHADOW_LAYER); }
        return;
      }
      const tier = rivalLodTier(d, podLodScale, !!midT, inView);
      nearGrp.visible = tier === 'near';
      if (midT) midT.grp.visible = tier === 'mid';
      farGrp.visible = tier === 'far';
      const shMax = 78 * Math.min(2, podLodScale), wantLocal = d < 68;
      if (tier === 'near') {
        for (let i = 0; i < nearT.shadows.length; i++) {
          const s = nearT.shadows[i], c = d < shMax && (d < 68 || s.hullOnly);
          s.m.castShadow = c;
          if (c && wantLocal) s.m.layers.enable(LOCAL_SHADOW_LAYER); else s.m.layers.disable(LOCAL_SHADOW_LAYER);
        }
      } else if (tier === 'mid' && midT) {
        for (let i = 0; i < midT.shadows.length; i++) {
          const s = midT.shadows[i], c = d < shMax && (d < 110 ? s.primary : s.hullOnly);
          s.m.castShadow = c;
          if (c && wantLocal) s.m.layers.enable(LOCAL_SHADOW_LAYER); else s.m.layers.disable(LOCAL_SHADOW_LAYER);
        }
      } else if (tier === 'far') {
        fhM.castShadow = d < shMax;
      }
    };
    const spanX = A.spanX;
    const choreo = new BankChoreo();
    const oppML = new THREE.Matrix4(), oppMR = new THREE.Matrix4(), oppInv = new THREE.Matrix4();
    let left = 0, right = 0, pL0 = 0, pR0 = 0, rB0 = 0;
    const applyOppBanks = (t: number, dL: number, dR: number, active: typeof nearT) => {
      if (engines[0]) { choreo.apply(engines[0], oppPivots[0], -1, left, pL0, rB0, t, dL, 0, 0.72); engines[0].updateMatrix(); oppInv.makeTranslation(-oppPivots[0].x, -oppPivots[0].y, -oppPivots[0].z); oppML.multiplyMatrices(engines[0].matrix, oppInv); }
      if (engines[1]) { choreo.apply(engines[1], oppPivots[1], 1, right, pR0, rB0, t, dR, 0, 0.72); engines[1].updateMatrix(); oppInv.makeTranslation(-oppPivots[1].x, -oppPivots[1].y, -oppPivots[1].z); oppMR.multiplyMatrices(engines[1].matrix, oppInv); }
      if (active !== nearT) {
        for (let i = 0; i < active.engs.length; i++) {
          if (!engines[i]) continue;
          active.engs[i].position.copy(engines[i].position);
          active.engs[i].rotation.copy(engines[i].rotation);
        }
      }
      const dzL = engines[0] ? engines[0].position.z - oppPivots[0].z : 0, dzR = engines[1] ? engines[1].position.z - oppPivots[1].z : 0;
      const rz = Math.atan2(right - left, spanX), ry = -Math.atan2(dzR - dzL, spanX);
      for (let i = 0; i < active.binders.length; i++) {
        const b = active.binders[i];
        b.m.position.y = b.y + (left + right) * 0.5;
        b.m.position.z = (dzL + dzR) * 0.5;
        b.m.rotation.z = rz; b.m.rotation.y = ry;
      }
    };
    const syncCables = (tier: typeof nearT, t: number) => {
      const cp = tier.cabPrev;
      const dirty = !!A.layout.floatingStack
        || !(Math.abs(cp[0] - left) < 2e-4 && Math.abs(cp[1] - right) < 2e-4
          && Math.abs(cp[2] - choreo.steer) < 2e-4 && Math.abs(cp[3] - choreo.brake) < 2e-4
          && Math.abs(cp[4] - choreo.lunge) < 2e-4 && Math.abs(cp[5] - choreo.pitch) < 2e-4);
      if (!dirty) return;
      cp[0] = left; cp[1] = right; cp[2] = choreo.steer; cp[3] = choreo.brake; cp[4] = choreo.lunge; cp[5] = choreo.pitch;
      tier.R.moveCables(left, right, t, oppML, oppMR);
    };
    const setEngineMotion = (yL: number, yR: number, pitchL: number, pitchR: number, rollBank: number) => {
      left = yL; right = yR; pL0 = pitchL; pR0 = pitchR; rB0 = rollBank;
      const active = nearGrp.visible ? nearT : midT?.grp.visible ? midT : null;
      if (active) applyOppBanks(podSharedTime.value, 0, 0, active);
    };
    // rivals: nozzle petals open with boost (shared material, per-mesh userData). `dmgL` / `dmgR` are HEALTH fractions like on the player pod.
    const update = (t: number, throttle = 0, boost = 0, airbrake = 0, dmgL = 1, dmgR = 1, _heat = 0, driver?: Driver) => {
      const brk = Math.max(airbrake, (driver?.input?.brake ?? 0) * 0.75);
      const dtR = servos.step(t, driver?.steer ?? 0, driver?.input?.brake ?? 0, airbrake);
      choreo.step(dtR, driver?.steer ?? 0, brk, boost, driver?.pitchCtl ?? 0);
      podSharedTime.value = t; oppOpen += (boost - oppOpen) * 0.14;
      const angle = shaft.step(t, throttle, boost);
      if (farGrp.visible) farLight.userData.power = 0.61 + 0.27*throttle + 0.29*oppOpen;
      const active = nearGrp.visible ? nearT : midT?.grp.visible ? midT : null;
      if (!active) return;
      applyOppBanks(t, Math.max(0, 0.5 - dmgL), Math.max(0, 0.5 - dmgR), active);
      if (!curInView) return; // off-screen rival: banks positioned for accurate shadow, skip CPU skinning & VBO uploads!
      if (active === nearT) {
        if (curDist < 42) posePilot(t, driver?.steer ?? 0, throttle, boost, airbrake, driver?.roll ?? 0, driver?.shake ?? 0);
        if (curDist < 65) deformSkin(driver?.structure);
      }
      const hpMin = Math.min(dmgL, dmgR), banks = active.R.banks;
      for (let i = 0; i < active.soot.length; i++) {
        const s = active.soot[i];
        if (s.where === 'cockpit') s.m.userData.scorch = Math.min(0.6, (1 - hpMin) * 0.6);
        else {
          const sd = banks[s.where].side;
          s.m.userData.flapAngle = servos.angle(sd);
          s.m.userData.scorch = Math.min(1, (1 - (sd < 0 ? dmgL : dmgR)) * 1.1);
        }
      }
      syncCables(active, t);
      active.floatStack?.(t);
      for (let i = 0; i < active.plumes.length; i++) {
        const pl = active.plumes[i], hp = pl.side < 0 ? dmgL : dmgR;
        pl.m.userData.power = (hp < 0.35 ? 0.55 + 0.45 * hp / 0.35 : 1) * (hp < 0.15 ? 0.35 + 0.55 * Math.abs(Math.sin(t * (41 + i * 6))) : 1);
      }
      const o = 0.1 * throttle + 0.9 * oppOpen - brk * (1 - oppOpen) * 0.12;
      for (let i = 0; i < active.petals.length; i++) { const pm = active.petals[i]; pm.userData.open = o; pm.userData.vecX = choreo.steer * 0.26; pm.userData.vecY = -choreo.pitch * 0.2; }
      for (let i = 0; i < active.rotors.length; i++) { const r = active.rotors[i]; if (!engineOut[r.engine]) r.m.rotation.z += shaftAdvance(angle, r.spin, A.layout.engines[r.engine].spec.blades); }
    };
    // Bruchteile: geometry is cut out of the shared-material meshes (no extra draws, no extra pipelines); a rotor swaps to its damaged twin
    const engineOut = A.layout.engines.map(() => false);
    const setParts = partsSwitch(def.id, A.breaks, hiders, (_id, lost, sh) => {
      for (const e of sh.engines) engineOut[e] = lost;
      let mask = 0; for (let i = 0; i < engineOut.length; i++) if (engineOut[i]) mask |= 1 << i;
      farLight.userData.lost = mask;
      for (const e of sh.fans) {
        for (const r of nearT.rotors) if (r.engine === e && r.lost) r.m.geometry = lost ? r.lost : r.geo;
        if (midT) for (const r of midT.rotors) if (r.engine === e && r.lost) r.m.geometry = lost ? r.lost : r.geo;
      }
    });
    const partBody = (i: number, out: THREE.Vector3) => { const sh = A.breaks.get(damageModel(def.id).parts[i]?.id ?? ''); return sh ? out.copy(sh.center) : out.set(0, 0, 0); };
    const dispose = () => { A.owned.forEach(g => g.dispose()); midA?.owned.forEach(g => g.dispose()); };
    const isArt = () => nearGrp.visible || !!midT?.grp.visible;
    const exhaustWorld = bindExhaust(A, body, engines, isArt);
    const lightWorld = bindLights(A, body, engines, isArt);
    const hasLightHousing = () => nearGrp.visible && A.lights.hasHousing;
    const allMeshes: THREE.Mesh[] = [];
    body.traverse(o => { if ((o as THREE.Mesh).isMesh) allMeshes.push(o as THREE.Mesh); });
    let occState = 0; // 0 = visible, 1 = occluded+shadow, 2 = occluded-no-shadow
    const setOccluded = (occluded: boolean, keepShadow: boolean) => {
      const next = !occluded ? 0 : keepShadow ? 1 : 2;
      if (next === occState) return;
      occState = next;
      for (let i = 0; i < allMeshes.length; i++) setMeshOccluded(allMeshes[i], occluded, keepShadow);
    };
    return { group, body, engines, exhaustLocal: A.exhaustLocal, exhaustWorld, lightWorld, hasLightHousing, eye: A.eye, hood: A.hood, update, setEngineMotion, setDistance, setOccluded, setParts, engineOut, partBody, fragments: fragmentSource(A, def.id, colors), dispose };
  }

  // ==================== FULL HERO PLAYER / HANGAR POD ====================
  const A = assembleHero(def, seg, pilot.head, kit);
  const animate = rig(A, pilot.skill*27);
  body.position.z = A.bodyZ;
  const liv = opts?.pattern !== undefined && opts.pattern >= 0 ? opts.pattern : A.layout.livery;
  const hullL = hullMaterial(colors[0], colors[1], colors[2], liv, texSize, fin, opts?.partColor);
  const hullR = hullMaterial(colors[0], colors[1], colors[2], liv, texSize, fin, opts?.partColor);
  const hullC = hullMaterial(colors[0], colors[1], colors[2], liv, texSize, fin); // cockpit: own instance (no engine heat glow)
  const ckGrp = new THREE.Group(); // cockpit hangs on its cables and sways (setCockpitSway)
  const glow = new THREE.MeshBasicMaterial({ color: glowCol.clone().multiplyScalar(1.2) });
  const flameL = flameMaterial(glowCol, false), coreL = flameMaterial(glowCol, true);
  const flameR = flameMaterial(glowCol, false), coreR = flameMaterial(glowCol, true);
  const cabMat = cableFlexMaterial();
  const cabLift = cabMat.userData.uLift as { value: THREE.Vector2 };
  const cabMotorL = cabMat.userData.uMotorL as { value: THREE.Matrix4 };
  const cabMotorR = cabMat.userData.uMotorR as { value: THREE.Matrix4 };
  const cabFlex = cabMat.userData.uFlex as { value: THREE.Vector4 };
  const cabMount = cabMat.userData.mount as { value: THREE.Matrix4 };
  const own: THREE.Material[] = [hullL, hullR, hullC, glow, flameL, coreL, flameR, coreR, cabMat];
  const matFor = (k: string, hull: THREE.Material) => (k === 'hull' ? hull : k === 'glow' ? glow : k === 'suit' ? suit : k === 'skin' ? skin : shared[k]);

  const hiders: Hider[] = []; // meshes that carry Bruchteile or the pilot
  const addMeshes = (parts: Map<string, THREE.BufferGeometry>, parent: THREE.Object3D, hull: THREE.Material, where: 'cockpit' | number) => {
    const made: { k: string; m: THREE.Mesh }[] = [];
    for (const [k, g] of parts) {
      const mat = matFor(k, hull); if (!mat) continue;
      const m = new THREE.Mesh(g, mat); const fx = k === 'glow' || k === 'glass';
      m.castShadow = !fx && SHADOW_KEYS.has(k); m.receiveShadow = !fx;
      if (m.castShadow) m.layers.enable(LOCAL_SHADOW_LAYER);
      if (k === 'hull') m.userData.heatK = where === 'cockpit' ? 0 : 1;
      if (k === 'glass') m.renderOrder = 1; parent.add(m); made.push({ k, m });
      const rg = rangesIn(A.breaks, where, k);
      if (where === 'cockpit') { const start = A.pilotStart.get(k); if (start !== undefined && g.index && start < g.index.count) rg.push({ id: PILOT, start, count: g.index.count - start }); } // the pilot's triangles are the last ones
      if (rg.length) hiders.push(new Hider(m, rg));
    }
    return made;
  };

  const engines: THREE.Object3D[] = [];
  const fans: THREE.Mesh[] = []; const fanGeo: { fan: THREE.BufferGeometry; lost?: THREE.BufferGeometry }[] = [];
  const flaps: { m: THREE.Object3D; sign: number; side: number; gain: number; outboard: boolean }[] = [];
  const petals: { m: THREE.Mesh; side: number }[] = [];
  const mechs: { m: THREE.Mesh; side: number; engine: number }[] = [];
  const flames: { m: THREE.Mesh; side: number; engine: number }[] = [];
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
      fan.castShadow = !!eg.openRotor; fan.receiveShadow = !!eg.openRotor;
      if (fan.castShadow) fan.layers.enable(LOCAL_SHADOW_LAYER); fan.userData.spin = eg.fanSpin ?? 1; fan.userData.engine = index; engGrp.add(fan); fans.push(fan); fanGeo[index] = { fan: fan.geometry, lost: eg.fanLost && coat(eg.fanLost,A.owned) }; // a big open rotor throws a shadow, an enclosed fan does not
      { const pm = new THREE.Mesh(eg.petals, petalMaterial()); pm.position.copy(off); pm.userData.open = 0; pm.userData.vecX = 0; pm.userData.vecY = 0; pm.castShadow = false; engGrp.add(pm); petals.push({ m: pm, side }); }
      if (eg.mech) {
        const mm = new THREE.Mesh(eg.mech, mechMaterial()); mm.position.copy(off);
        mm.userData.mSpin = 0; mm.userData.mPhase = index * 0.9; mm.userData.mBoost = 0;
        mm.userData.mHeat = 0; mm.userData.mFlap = 0; mm.userData.mSteer = 0; mm.userData.mSide = side;
        mm.castShadow = false; mm.receiveShadow = true; engGrp.add(mm); mechs.push({ m: mm, side, engine: index });
      }
      for (const f of egFlaps) { // a flap turns on a hinge group; its geometry stays in bank space, so the hull's Treffermarken land on it where they should
        const hinge = new THREE.Group(); hinge.position.copy(f.hinge); const m = new THREE.Mesh(f.geo, hull); m.position.copy(f.hinge).negate();
        m.userData.heatK = 0.14; // slipstream-cooled aerodynamic leaf stays readable painted metal under high engine heat
        m.castShadow = false; m.receiveShadow = true; hinge.add(m); engGrp.add(hinge); flaps.push({ m: hinge, sign: f.sign, side, gain: f.gain ?? 1, outboard: -f.sign === side });
      }
      for (const core of [false, true]) {
        const m = new THREE.Mesh(core ? eg.flameCore : eg.flameOuter, side < 0 ? (core ? coreL : flameL) : (core ? coreR : flameR));
        m.position.set(off.x, off.y, off.z + eg.flameZ); m.renderOrder = 2; engGrp.add(m); flames.push({ m, side, engine: index });
      }
      if (A.layout.floatingStack && index >= 2) {
        for (let i = firstChild; i < engGrp.children.length; i++) engGrp.children[i].userData.upperSide = side;
      }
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

  let binderU: FxU | null = null; const binderSwap = false;
  if (A.binders.length) { // one material, one mesh per binder (X on the Quadra Lumber)
    const bMat = binderMaterial(glowCol); own.push(bMat); binderU = bMat.userData.u as FxU;
    A.binders.forEach(g => {
      const bm = new THREE.Mesh(g, bMat); bm.renderOrder = 3; body.add(bm);
    });
  }
  const syncSockets = () => {
    socketFrame(ckGrp, ckView, cabMount.value);
  };
  const setCockpitSway = (x: number, y: number, z: number) => {
    ckGrp.position.set(x, y, z); ckGrp.rotation.set(z * COCKPIT_SWAY.pitch, 0, -x * COCKPIT_SWAY.roll);
    syncSockets();
  };
  let inside = false;
  const setCockpitView = (on: boolean) => {
    if (on === inside) return; inside = on;
    const kS = on ? A.viewScale : 1;
    ckView.scale.setScalar(kS); ckView.position.copy(A.eye).multiplyScalar(1 - kS); // p → eye + k·(p − eye)
    syncSockets();
    for (const h of hiders) if (h.set(PILOT, on)) h.apply(); // the pilot is cut out of the cockpit meshes like a lost part
    for (const { k, m } of ckMeshes) if (SHADOW_KEYS.has(k)) m.castShadow = !on; // the enlarged cockpit must not throw an enlarged shadow
  };
  const choreo = new BankChoreo();
  const tmpInv = new THREE.Matrix4();
  let baseYL = 0, baseYR = 0, basePL = 0, basePR = 0, baseRoll = 0;
  let lastT = 0, lastDL = 0, lastDR = 0, lastVL = 0, lastVR = 0;
  const syncBank = (bi: number, out: THREE.Matrix4) => {
    const g = engines[bi], piv = heroPivots[bi];
    if (!g || !piv) { out.identity(); return; }
    g.updateMatrix();
    tmpInv.makeTranslation(-piv.x, -piv.y, -piv.z);
    out.multiplyMatrices(g.matrix, tmpInv);
  };
  const applyHeroBanks = () => {
    if (engines[0]) choreo.apply(engines[0], heroPivots[0], -1, baseYL, basePL, baseRoll, lastT, lastDL, lastVL, 1);
    if (engines[1]) choreo.apply(engines[1], heroPivots[1], 1, baseYR, basePR, baseRoll, lastT, lastDR, lastVR, 1);
    syncBank(0, cabMotorL.value);
    syncBank(1, cabMotorR.value);
    cabLift.value.set(baseYL, baseYR);
    if (binderU?.uLift) binderU.uLift.value.set(binderSwap ? baseYR : baseYL, binderSwap ? baseYL : baseYR);
    if (binderU?.uMotorL) binderU.uMotorL.value.copy(cabMotorL.value);
    if (binderU?.uMotorR) binderU.uMotorR.value.copy(cabMotorR.value);
  };
  const setEngineMotion = (yL: number, yR: number, pitchL: number, pitchR: number, rollBank: number) => {
    baseYL = yL; baseYR = yR; basePL = pitchL; basePR = pitchR; baseRoll = rollBank;
    applyHeroBanks();
  };

  const floatStack = A.layout.floatingStack ? floatingEngines(body) : undefined;
  let boostK = 0, glowH = 0, gillK = 0, sagK = 0;
  /** flame material: time, colour (`hc`) and power – called per frame, so no array is built for the four of them */
  const setFx = (m: THREE.Material, t: number, power: number) => { const u = m.userData.u as FxU; u.uTime.value = t; u.uColor.value.copy(hc); u.uPower.value = power; };
  const update = (t: number, throttle: number, boost: number, airbrake: number, dmgL: number, dmgR: number, heat: number, driver?: Driver) => {
    podSharedTime.value = t;
    const steer = driver?.steer ?? 0, brakeIn = driver?.input?.brake ?? 0, pitchCtl = driver?.pitchCtl ?? 0;
    const brk = Math.max(airbrake, brakeIn * 0.78);
    const speedN = driver?.vel ? Math.min(1.3, Math.hypot(driver.vel.x, driver.vel.z) / 145) : (0.15 + throttle * 0.5 + boost * 0.5);
    const dtF = servos.step(t, steer, brakeIn, airbrake);
    choreo.step(dtF, steer, brk, boost, pitchCtl);
    const dmgFL = Math.max(0, 0.55 - dmgL) / 0.55, dmgFR = Math.max(0, 0.55 - dmgR) / 0.55;
    lastT = t; lastDL = dmgFL; lastDR = dmgFR; lastVL = driver?.engVL ?? 0; lastVR = driver?.engVR ?? 0;
    applyHeroBanks();
    animate(t, throttle, boost, airbrake, driver);
    floatStack?.(t);
    boostK += (boost - boostK) * Math.min(1, dtF * (boost > boostK ? 10 : 4.2));
    // Cable tension (taut on boost/thrust, slack on brake) & slipstream flutter (strictly 0 at both ferrules)
    const tgtSag = boostK * 0.17 + throttle * 0.05 - brk * 0.15;
    sagK += (tgtSag - sagK) * Math.min(1, dtF * 8);
    cabFlex.value.set(sagK, driver ? (0.008 + speedN * 0.018 + boostK * 0.014 + brk * 0.012) : 0.004, choreo.steer * 0.06, t);

    const fl = 0.26 + throttle * 0.53 + boost * 0.34;
    const spL = dmgL < 0.15 ? 0.35 + 0.55 * Math.abs(Math.sin(t * 41)) : 1;
    const spR = dmgR < 0.15 ? 0.35 + 0.55 * Math.abs(Math.sin(t * 47 + 1)) : 1;
    // 2-axis thrust-vectoring deflection shared by nozzle petals & exhaust plumes
    const vecX = choreo.steer * 0.32, vecY = -choreo.pitch * 0.26;
    for (let i = 0; i < flames.length; i++) {
      const f = flames[i]; const sp = f.side < 0 ? spL : spR;
      const diff = 1 + f.side * choreo.steer * 0.14 - brk * 0.18;
      const w = (1 + boostK * 0.26) * (1 - brk * 0.08);
      f.m.visible = !engineOut[f.engine]; // a flamed-out engine has no plume
      f.m.scale.set(w, w, Math.max(0.05, fl * diff * (0.92 + 0.1 * Math.sin(t * 53 + i * 2.1)) * sp));
      f.m.rotation.set(choreo.pitch * 0.11, -choreo.steer * 0.13, 0);
    }
    hc.copy(glowCol).lerp(hot, Math.min(1, Math.max(0, heat - 0.6) * 2.5));
    const pw = 0.55 + throttle * 0.45 + boost * 0.5;
    setFx(flameL, t, pw * spL); setFx(coreL, t, pw * spL); setFx(flameR, t, pw * spR); setFx(coreR, t, pw * spR);
    glow.color.copy(hc).multiplyScalar(1.1 + boost * 0.3);
    const angle = shaft.step(t, throttle, boost);
    for (const fan of fans) if (!engineOut[fan.userData.engine]) fan.rotation.z += shaftAdvance(angle, fan.userData.spin, A.layout.engines[fan.userData.engine].spec.blades);
    const openBase = 0.12 * throttle + 0.92 * boostK * (1 + 0.045 * Math.sin(t * 43)) - brk * (1 - boostK) * 0.14;
    for (let i = 0; i < petals.length; i++) {
      const pt = petals[i], diffO = pt.side * choreo.steer * 0.09;
      pt.m.userData.open = THREE.MathUtils.clamp(openBase + diffO, -0.14, 1.12);
      pt.m.userData.vecX = vecX; pt.m.userData.vecY = vecY;
    }
    // Curved steering/airbrake flaps: hydraulic overshoot, outboard/inboard differential, boost tuck, aero-buffet & damage rattle
    let flapL = 0, flapR = 0;
    for (let i = 0; i < flaps.length; i++) {
      const flp = flaps[i], df = flp.side < 0 ? dmgFL : dmgFR;
      const ang = servos.dynamicAngle(flp.side, flp.outboard, t, boostK, speedN);
      if (flp.outboard && flp.gain <= 1.01) { if (flp.side < 0) flapL = ang; else flapR = ang; }
      flp.m.rotation.y = flp.sign * (ang * flp.gain + (df > 0 ? (0.18 + 0.14 * Math.sin(t * 39 + i * 2.1)) * df : 0));
      flp.m.rotation.z = df > 0.25 ? flp.sign * (df - 0.25) * 0.34 : 0; // bent hinge droop when badly damaged
    }
    // GPU-animated moving parts (rear turbine, shoulder pistons, thermal gills, flap rams, boost shroud, trim vanes)
    const dSpin = shaftAdvance(angle, 0.95, 10);
    const dPhase = dtF * (5.5 + throttle * 16 + boostK * 14);
    const tgtGill = THREE.MathUtils.clamp(0.08 + throttle * 0.22 + boostK * 0.48 + heat * 0.72, 0, 1);
    gillK += (tgtGill - gillK) * Math.min(1, dtF * 5.5);
    for (let i = 0; i < mechs.length; i++) {
      const mc = mechs[i], ud = mc.m.userData, deadE = engineOut[mc.engine];
      const df = mc.side < 0 ? dmgFL : dmgFR;
      if (!deadE) { ud.mSpin += dSpin * (1 - df * 0.25); ud.mPhase += dPhase * (1 - df * 0.2); }
      ud.mBoost = deadE ? 0 : THREE.MathUtils.clamp(boostK + throttle * 0.18, 0, 1.05);
      ud.mHeat = THREE.MathUtils.clamp(gillK + df * 0.25, 0, 1);
      ud.mFlap = mc.side < 0 ? flapL : flapR;
      ud.mSteer = choreo.steer;
    }
    // The hull glow lags the heat value (metal warms up slowly and stays hot for a while) – a readable overheating indicator
    glowH += (heat - glowH) * Math.min(1, dtF * (heat > glowH ? 1.5 : 0.55));
    const uL = hullL.userData.u as HullU, uR = hullR.userData.u as HullU, uC = hullC.userData.u as HullU;
    uL.uScorch.value = Math.min(1, (1 - dmgL) * 1.1 + Math.max(0, heat - 0.75) * 0.8); uL.uHeat.value = glowH; uL.uWear.value = 0.28 + (1 - dmgL) * 0.35;
    uR.uScorch.value = Math.min(1, (1 - dmgR) * 1.1 + Math.max(0, heat - 0.75) * 0.8); uR.uHeat.value = glowH; uR.uWear.value = 0.28 + (1 - dmgR) * 0.35;
    uC.uScorch.value = Math.min(0.6, (1 - Math.min(dmgL, dmgR)) * 0.6); uC.uWear.value = 0.28 + (1 - Math.min(dmgL, dmgR)) * 0.3;
    if (binderU) {
      binderU.uTime.value = t; binderU.uColor.value.copy(hc);
      binderU.uPower.value = (0.55 + throttle * 0.35 + boost * 0.6) * (0.69 + 0.31*Math.min(1,Math.min(dmgL,dmgR)*3));
    }
    // dash lamps: boost (cyan while boosting) · heat (green → amber → red, blinks near the limit) · damage (worse engine side)
    const blink = Math.sin(t * 14) > 0 ? 1 : 0.25, hpMin = Math.min(dmgL, dmgR);
    if (driver?.boostOut) setLamp(0, 2.4 * blink, 0.24 * blink, 0.04); else if (boostK > 0.08) setLamp(0, 0.2, 1.9, 2.6); else setLamp(0, 0.02, 0.12, 0.2);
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
  const exhaustWorld = bindExhaust(A, body, engines);
  const lightWorld = bindLights(A, body, engines);
  const allMeshes: THREE.Mesh[] = [];
  body.traverse(o => { if ((o as THREE.Mesh).isMesh) allMeshes.push(o as THREE.Mesh); });
  let occState = 0;
  const setOccluded = (occluded: boolean, keepShadow: boolean) => {
    const next = !occluded ? 0 : keepShadow ? 1 : 2;
    if (next === occState) return;
    occState = next;
    for (let i = 0; i < allMeshes.length; i++) {
      const m = allMeshes[i];
      setMeshOccluded(m, occluded, keepShadow && m.castShadow);
    }
  };
  return { group, body, engines, exhaustLocal: A.exhaustLocal, exhaustWorld, lightWorld, hasLightHousing: () => A.lights.hasHousing, eye: A.eye, cockpitFrame: ckGrp, hood: A.hood, update, setEngineMotion, setDistance: () => {}, setOccluded, setCockpitSway, setCockpitView, setParts, engineOut, partBody, fragments: fragmentSource(A, def.id, colors), hitMark, clearMarks, dispose };
}
