// Material-free assembly of a pod: which geometry ends up in which draw – for the player model and for rivals.
// podModel.ts turns the result into meshes + materials; tools/ci/pods.ts audits it headless.
// Keep this file free of three/webgpu, TSL and DOM imports (it is bundled into the node CI).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { binderTint, type PilotHead, type PodDef } from './data';
import { M4, PartBuilder, cyl, heatAlong, lathe, prof, rbox, tube, torus, type MatKey } from './podKit';
import { engineExtent, engineGeo, type BreakPart, type EngineGeo } from './podParts';
import { flapConfigFor, assembleBankFlaps } from './podFlaps';
import { buildBinder3D } from './podBinder';
import { pressureTargets, serviceCover } from './podMechanics';
import { slatSwing } from './podSlats';
import { addTargets, binderTargets, Ride, rideTargets, springStruts, type Carrier, type Run } from './podRide';
import { engineKit, isWerk, kitGrade, NO_KIT, type EngineKit, type KitSet, type KitSpec } from './podKitParts';
import { cockpitGeo, type PilotRig, type CockpitDetail } from './podCockpits';
import { podLayout, type Extras, type PodLayout } from './podLayouts';
import { damageModel, type DamageModel } from './podDamage';
import { flapSweep } from './podKeepOut';
import { ensureMask, forge, ALLOY, setAlloy } from './forge';
import { isCell } from './podCells';



/** Tessellation of a pod build (detail level of the pods 1..4 = Niedrig, Hoch, Ultra, Extrem): the player pod 20 / 28 / 40 / 56 segments;
 *  Gegner 14, on Ultra 28, on Extrem 36. From 36 segments on the parts come from the pod forge (`levelFor` in forge/stage.ts). */
export function segFor(quality: number, isOpponent: boolean) { return isOpponent ? (quality >= 4 ? 36 : quality >= 3 ? 28 : 14) : (quality >= 4 ? 56 : quality >= 3 ? 40 : quality === 2 ? 28 : 20); }
/** Segments of the middle stage of a Gegner (Ultra and Extrem only): the near model of the lower levels, shown further away. */
export const MID_SEG = 14;
/** Cockpit detail of a build: Gegner below Ultra get the lite cockpit (silhouette + simple pilot); the player pod on Ultra gets the extras. */
export function detailFor(seg: number, isOpponent: boolean): CockpitDetail { return isOpponent ? (seg >= 24 ? 1 : 0) : (seg >= 40 ? 2 : 1); }

type Lists = Map<string, THREE.BufferGeometry[]>;
function push(lists: Lists, k: string, g: THREE.BufferGeometry) { let l = lists.get(k); if (!l) { l = []; lists.set(k, l); } l.push(g); }
/** Merges every bucket into one geometry (= one draw). A bucket whose parts carry different attributes cannot be merged – that is a bug, not a skip. */
function mergeAll(lists: Lists, owned: THREE.BufferGeometry[], where: string, each?: (k: string, g: THREE.BufferGeometry) => void) {
  const out = new Map<string, THREE.BufferGeometry>();
  for (const [k, list] of lists) {
    const mg = mergeGeometries(list, false); list.forEach(x => x.dispose());
    if (!mg) throw new Error(`pod assembly: bucket "${k}" of ${where} could not be merged (parts with different vertex attributes)`);
    each?.(k, mg);
    mg.computeBoundingSphere(); out.set(k, mg); owned.push(mg);
  }
  return out;
}

/** Blend only along the free span. The ferrules at either end must remain rigid. */
function cableWeight(z: number, start: number, end: number) {
  const sleeve = 0.27; // the 24 cm gland plus its angled lip
  return THREE.MathUtils.clamp((z - start - sleeve) / Math.max(0.1, end - start - sleeve - 0.12), 0, 1);
}

/** Joint transform in body space. The seat view enlarges the cabin about the
 * eye. Homogeneous weight 1/scale keeps the projected free span unchanged when
 * interpolating between that enlarged mount and the real engine (weight 1). */
export function socketFrame(cockpit: THREE.Object3D, view: THREE.Object3D, out: THREE.Matrix4) {
  cockpit.updateMatrix();
  view.updateMatrix();
  return out.multiplyMatrices(cockpit.matrix, view.matrix).multiplyScalar(1 / view.scale.x);
}

/** Bind once in bank coordinates. The far model is rigid, so never sample its
 * hidden near banks. A positive trail offset goes aft along the nozzle axis. */
export function bindExhaust(model: HeroAssembly | RivalAssembly, body: THREE.Object3D, engines: THREE.Object3D[], near?: THREE.Object3D, aim?: THREE.Vector3) {
  const aft = new THREE.Vector3(0, 0, -1);
  const sockets = model.exhaustLocal.map(exit => {
    const side = sideOf(exit.x), bank = model.banks.findIndex(b => b.side === side);
    const offset = exit.clone().sub(model.banks[bank].pivot);
    return { exit, offset, bank: engines[bank] };
  });
  return (i: number, time: number, point: THREE.Vector3, axis?: THREE.Vector3, trail = 0) => {
    const s = sockets[i], articulated = near?.visible !== false;
    const frame = articulated ? s.bank : body;
    point.copy(articulated ? s.offset : s.exit);
    if (articulated && model.ride) point.y += model.ride.lift(i, time);
    const direction = articulated && aim ? aim : aft;
    point.addScaledVector(direction, trail);
    frame.localToWorld(point);
    axis?.copy(direction).transformDirection(frame.matrixWorld);
  };
}

/** Every engine that floats on its own (podRide.ts) takes its parts along: banks, plumes, flap mechanics, binder and cables. Damage only
 *  hides indices, the vertices stay in place. */
function floatTargets(a: HeroAssembly | RivalAssembly) {
  const L = a.layout, runsOf = (engines: number[], n: number[]): Run[] => engines.map((who, k) => ({ who, n: n[k] }));
  for (const b of a.banks) {
    const engines = L.engines.map((_, i) => i).filter(i => sideOf(L.engines[i].x) === b.side), at = (i: number) => new THREE.Vector3(L.engines[i].x, L.engines[i].y, L.engines[i].z).sub(b.pivot);
    for (const [k, g] of b.buckets) rideTargets(g, b.runs.get(k)!, L, engines, at);
    const even = (g: THREE.BufferGeometry) => rideTargets(g, runsOf(engines, engines.map(() => g.attributes.position.count / engines.length)), L, engines, at);
    if ('rotors' in b) { if (b.petals) even(b.petals); if (b.flames) even(b.flames); }
    else { if (b.rams) rideTargets(b.rams, runsOf(engines, b.flapRuns.rams), L, engines, at); if (b.flapHardware) rideTargets(b.flapHardware, runsOf(engines, b.flapRuns.hardware), L, engines, at); }
  }
  const groups = binderGroups(L); // (one coupling per mesh on every racer with moving engines)
  a.binders.forEach((link, j) => binderTargets('geo' in link ? link.geo : link, L, groups[j][0].a, groups[j][0].b));
  if ('cables' in a) {
    const tags = a.cables.attributes.aLiv, n = tags.count, each = n / L.engines.length, movers = L.engines.map((_, i) => i).filter(i => L.ride![i]);
    addTargets(a.cables, movers, movers.map(e => { const d = new Float32Array(3 * n); for (let i = e * each; i < (e + 1) * each; i++) d[3*i+1] = L.ride![e] * tags.getY(i); return d; }));
  }
}

function buildFlexCables(L: PodLayout, seg: number, anchors: [THREE.Vector3, THREE.Vector3]) {
  const cp = new THREE.Vector3(0, L.cockpit.y, L.cockpit.z);
  const up = new THREE.Vector3(0, 1, 0);
  const list: THREE.BufferGeometry[] = [];
  const tagFlex = (g: THREE.BufferGeometry, isR: number, pA: THREE.Vector3, pB: THREE.Vector3, sleeve = 0) => {
    const p = g.attributes.position; const n = p.count;
    const liv = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const w = cableWeight(p.getZ(i), pB.z, pA.z);
      liv[i * 3] = isR; liv[i * 3 + 1] = w; liv[i * 3 + 2] = sleeve;
    }
    g.setAttribute('aLiv', new THREE.BufferAttribute(liv, 3));
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    list.push(g);
  };
  for (const em of L.engines) {
    const eg = engineGeo(em.spec, seg);
    const isR = em.x >= 0 ? 1 : 0;
    const a = eg.pylon.clone().add(new THREE.Vector3(em.x, em.y, em.z)); // engine pylon on top of the nacelle (rigid with the engine)
    const b = anchors[isR].clone().add(cp);                               // cockpit anchor (w=0)
    // Session 14: the old cable ran in a straight sagging line from the cockpit to the pylon at 58 % of the engine length – straight
    // THROUGH the rear half of the nacelle. It is now routed around it: free-hanging span to a saddle just above/behind the rear rim,
    // then clipped along the top of the nacelle to the pylon (that part moves rigidly with the engine).
    const rearZ = eg.exhaustZ + 0.12 * eg.L, topY = Math.max(eg.pylon.y + 0.044, engineExtent(em.spec).top + 0.126);
    const v1 = new THREE.Vector3(em.x, em.y + topY, em.z + rearZ - 0.19);
    const v2 = new THREE.Vector3(em.x, em.y + topY, em.z + rearZ + (eg.pylon.z - rearZ) * 0.5);
    const aft = eg.pylon.z < -0.25 * eg.L;
    if (aft) { v1.y = a.y + 0.052; v2.y = a.y + 0.043; }
    const dist = v1.distanceTo(b), sag = 0.25 + dist * 0.043;
    const hoses = [[0.058, 0, 1, 6], [0.033, 0.136, 1.45, 4]];
    if (seg >= 40 && L.engines.length === 2) hoses.push([0.021, -0.075, 1.73, 4]);
    for (const [r, off, s, rad] of hoses) {
      const pts: THREE.Vector3[] = []; const ox = off * (isR ? -1 : 1);
      for (let i = 0; i <= 8; i++) {
        const t = i / 8; const p = b.clone().lerp(v1, t);
        p.y -= sag * s * 4 * t * (1 - t) * (1 - 0.35 * t);
        if (aft) p.y -= 0.465 * Math.sin(Math.PI * t) ** 2;
        p.x += ox * Math.sin(t * Math.PI * 0.5);
        pts.push(p);
      }
      pts.push(v1.clone().lerp(v2, 0.5).add(new THREE.Vector3(ox, 0, 0)), v2.clone().add(new THREE.Vector3(ox, 0, 0)), a.clone().add(new THREE.Vector3(ox * 0.36, 0, 0)));
      tagFlex(tube(pts, r, Math.max(16, Math.round(seg * 0.8)), rad), isR, v1, b, off < 0 ? 0.45 : 0);
      if (seg >= 40 && off === 0) {
        const path = new THREE.CatmullRomCurve3(pts);
        for (const f of [0.039, 0.102, 0.287, 0.49, 0.649]) {
          const q = new THREE.Quaternion().setFromUnitVectors(up, path.getTangent(f));
          const clamp = cyl(0.078, 0.081, f < 0.11 ? 0.169 : 0.066, 8).applyQuaternion(q);
          const c = path.getPoint(f); tagFlex(clamp.translate(c.x, c.y, c.z), isR, v1, b, 1);
        }
      }
    }
    for (const [p, q] of [[a, v2], [b, v1]] as [THREE.Vector3, THREE.Vector3][]) {
      const dir = q.clone().sub(p).normalize();
      const fg = cyl(0.085, 0.07, 0.24, 7);
      fg.applyMatrix4(new THREE.Matrix4().compose(p.clone().addScaledVector(dir, 0.12), new THREE.Quaternion().setFromUnitVectors(up, dir), new THREE.Vector3(1, 1, 1)));
      tagFlex(fg, isR, v1, b, 0.72);
    }
    for (const sp of [v1, v2]) { const cl = torus(0.076, 0.022, 5, 8); cl.translate(sp.x, sp.y, sp.z); tagFlex(cl, isR, v1, b, 0.71); }
  }
  const mg = mergeGeometries(list, false)!; list.forEach(x => x.dispose());
  mg.computeBoundingSphere(); mg.boundingSphere!.radius += 1.2;
  return mg;
}

/** Evaluate livery paint colour on CPU for opponent hull vertices so ALL rivals share 1 GPU shader pipeline! */
export function bakeHullVertexColors(g: THREE.BufferGeometry, c1Hex: string, c2Hex: string, livery: number) {
  const c1 = new THREE.Color(c1Hex), c2 = new THREE.Color(c2Hex);
  const liv = g.attributes.aLiv as THREE.BufferAttribute | undefined;
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  const band = (x: number, cc: number, w: number) => Math.abs(x - cc) < w ? 1 : 0;
  const fr = (x: number) => x - Math.floor(x);
  const lv = ((livery % 6) + 6) % 6;
  for (let i = 0; i < n; i++) {
    let m = 0;
    if (liv) {
      const c = liv.getX(i), a = liv.getY(i), z = liv.getZ(i);
      const cd = Math.min(c, 1 - c);
      if (z > 2.5) m = 1;
      else if (z >= 0.5 && z < 1.5) {
        if (lv === 0) m = Math.max(band(cd, 0, 0.06), band(a, 0.8, 0.035));
        else if (lv === 1) m = Math.max(band(cd, 0.055, 0.02), band(cd, 0, 0.014), a >= 0.86 ? 1 : 0);
        else if (lv === 2) m = (a >= 0.14 && cd < 0.12 + Math.abs(fr(a * 5) - 0.5) * 0.16) ? 1 : 0;
        else if (lv === 3) m = Math.max(band(a, 0.25, 0.042), band(a, 0.7, 0.042), (a >= 0.3 && a <= 0.65) ? band(Math.abs(cd - 0.25), 0, 0.03) : 0);
        else if (lv === 4) { const ch = fr(a * 3.5 - cd * 1.8); m = ((a >= 0.12 && a <= 0.9 && ch > 0.6 && ch < 0.88) || a >= 0.91) ? 1 : 0; }
        else { const chk = (a >= 0.56 && a <= 0.86 && ((fr(cd * 8) >= 0.5) !== (fr(a * 9) >= 0.5))) ? 1 : 0; m = Math.max(chk, band(cd, 0, 0.045)); }
      } else if (z >= 1.5) {
        const ck0 = Math.max(band(Math.abs(cd - 0.25 + (a - 0.5) * 0.12), 0, a * 0.02 + 0.035), a >= 0.9 ? 1 : 0);
        m = lv === 4 ? Math.max(ck0, band(fr(a * 3 - cd * 1.5), 0.5, 0.16)) : lv === 5 ? Math.max(ck0, band(cd, 0.035, 0.016), band(cd, 0.085, 0.01)) : lv >= 2 ? Math.max(ck0, band(cd, 0, 0.05)) : ck0;
      }
    }
    col[i * 3] = c1.r + (c2.r - c1.r) * m;
    col[i * 3 + 1] = c1.g + (c2.g - c1.g) * m;
    col[i * 3 + 2] = c1.b + (c2.b - c1.b) * m;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

export function bakeSolidColor(g: THREE.BufferGeometry, col: THREE.Color) {
  const n = g.attributes.position.count; const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}



/** Gives the engines of the far stage the paint of the near one. Every face gets one of the two colours, never a mixture (red and white would be
 *  pink): the faces where the near hull shows most of the second colour take it, until both stages show the same share of it. Read off the livery
 *  pattern alone, a corner that lies in a stripe coloured three metres of hull, and armour plates and flaps, painted for themselves, never showed. */
function paintFarLikeNear(far: THREE.BufferGeometry, banks: readonly { buckets: Map<string, THREE.BufferGeometry>; pivot: THREE.Vector3 }[], engines: PodLayout['engines'], c1Hex: string, c2Hex: string) {
  const NZ = 12, NU = 18, bins = engines.map(() => new Float64Array(NZ * NU * 4)), own = (x: number, y: number) => { let best = 0, d = Infinity; engines.forEach((e, i) => { const q = Math.hypot(x - e.x, y - e.y) / e.spec.R; if (q < d) { d = q; best = i; } }); return best; };
  const cell = (i: number, x: number, y: number, z: number): [number, number] => { const e = engines[i]; return [(z - e.z) / e.spec.L + 0.5, Math.atan2(x - e.x, y - e.y) / (2 * Math.PI) + 0.5]; };
  for (const b of banks) {
    const g = b.buckets.get('hull'), p = g?.attributes.position, c = g?.attributes.color, idx = g?.index; if (!p || !c || !idx) continue;
    for (let t = 0; t < idx.count; t += 3) {
      const i = idx.getX(t), j = idx.getX(t + 1), k = idx.getX(t + 2), ux = p.getX(j) - p.getX(i), uy = p.getY(j) - p.getY(i), uz = p.getZ(j) - p.getZ(i), vx = p.getX(k) - p.getX(i), vy = p.getY(k) - p.getY(i), vz = p.getZ(k) - p.getZ(i);
      const area = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx), x = (p.getX(i) + p.getX(j) + p.getX(k)) / 3 + b.pivot.x, y = (p.getY(i) + p.getY(j) + p.getY(k)) / 3 + b.pivot.y, e = own(x, y);
      const [a, u] = cell(e, x, y, (p.getZ(i) + p.getZ(j) + p.getZ(k)) / 3 + b.pivot.z); if (a < 0 || a > 1) continue;
      const q = (Math.min(NZ - 1, Math.floor(a * NZ)) * NU + Math.min(NU - 1, Math.floor(u * NU))) * 4, m = bins[e];
      m[q] += area * (c.getX(i) + c.getX(j) + c.getX(k)) / 3; m[q + 1] += area * (c.getY(i) + c.getY(j) + c.getY(k)) / 3; m[q + 2] += area * (c.getZ(i) + c.getZ(j) + c.getZ(k)) / 3; m[q + 3] += area;
    }
  }
  const c1 = new THREE.Color(c1Hex), c2 = new THREE.Color(c2Hex), dr = c2.r - c1.r, dg = c2.g - c1.g, db = c2.b - c1.b, len = dr * dr + dg * dg + db * db; if (len < 1e-5) return far;
  const flat = far.toNonIndexed(), P = flat.attributes.position, C = flat.attributes.color, liv = flat.attributes.aLiv; far.dispose();
  flat.setIndex(Array.from({ length: P.count }, (_, i) => i));
  type Face = { e: number; area: number; z0: number; z1: number; u: number; at: number[]; share: number };
  const faces = new Map<string, Face>(), p = [0, 1, 2].map(() => new THREE.Vector3()), n = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < P.count; i += 3) {
    if ([0, 1, 2].some(k => liv.getZ(i + k) < 0.5 || liv.getZ(i + k) > 1.5)) continue; // rings and fins keep the second colour, the cockpit its own
    p.forEach((v, k) => v.fromBufferAttribute(P, i + k)); n.subVectors(p[1], p[0]).cross(q.subVectors(p[2], p[0])); const area = n.length(); if (area < 1e-9) continue; n.divideScalar(area);
    const x = (p[0].x + p[1].x + p[2].x) / 3, y = (p[0].y + p[1].y + p[2].y) / 3, z = (p[0].z + p[1].z + p[2].z) / 3, e = own(x, y), [along] = cell(e, x, y, z); if (along < 0 || along > 1 || Math.hypot(n.x, n.y) < 0.3) continue;
    if (n.x * (x - engines[e].x) + n.y * (y - engines[e].y) < 0) n.negate();
    const z0 = Math.min(p[0].z, p[1].z, p[2].z), z1 = Math.max(p[0].z, p[1].z, p[2].z), key = [e, n.x * 8 + 0.013, n.y * 8 + 0.013, z0 * 4 + 0.013, z1 * 4 + 0.013].map(Math.round).join('|'), f = faces.get(key);
    if (f) { f.area += area; f.at.push(i); } else faces.set(key, { e, area, z0, z1, u: Math.atan2(n.x, n.y) / (2 * Math.PI) + 0.5, at: [i], share: 0 });
  }
  engines.forEach((engine, e) => {
    const own = [...faces.values()].filter(f => f.e === e), m = bins[e], row = (z: number) => Math.max(0, Math.min(NZ - 1, Math.floor(((z - engine.z) / engine.spec.L + 0.5) * NZ))); let due = 0, done = 0;
    for (const f of own) {
      const sum = [0, 0, 0, 0], mid = Math.floor(f.u * NU); for (let z = row(f.z0); z <= row(f.z1); z++) for (let d = -1; d <= 1; d++) { const k = (z * NU + ((mid + d) % NU + NU) % NU) * 4; for (let j = 0; j < 4; j++) sum[j] += m[k + j]; }
      if (sum[3] > 1e-6) f.share = Math.max(0, Math.min(1, ((sum[0] / sum[3] - c1.r) * dr + (sum[1] / sum[3] - c1.g) * dg + (sum[2] / sum[3] - c1.b) * db) / len)); due += f.share * f.area;
    }
    for (const f of own.sort((g, h) => h.share - g.share)) { const second = done + f.area / 2 <= due; if (second) done += f.area; const c = second ? c2 : c1; for (const i of f.at) for (let k = 0; k < 3; k++) C.setXYZ(i + k, c.r, c.g, c.b); }
  });
  return flat;
}

const oppFarCache = new Map<string, { hull: THREE.BufferGeometry; dark: THREE.BufferGeometry; glow: THREE.BufferGeometry }>();
function buildOpponentFarGeo(def: PodDef, L: PodLayout) {
  const hit = oppFarCache.get(def.id); if (hit) return hit;
  const pb = new PartBuilder();
  const cp = new THREE.Vector3(0, L.cockpit.y, L.cockpit.z);
  for (const [index, em] of L.engines.entries()) {
    const { L: len, R, style } = em.spec, ext = engineExtent(em.spec);
    if (style === 'induction') {
      pb.add('dark',lathe(prof([[0.48,-4.34],[0.87,-3.14],[0.89,-1.58],[0.35,-1.28],[0.35,2.43],[0.84,2.93],[0.64,4.12]]),8),M4.t(em.x,em.y,em.z));
      for (const a of [0, Math.PI]) {
        const turns = Array.from({length:15},(_,j) => new THREE.Vector3(em.x+Math.sin(a+0.6*j),em.y+Math.cos(a+0.6*j),em.z-1.596+0.314*j));
        pb.add('hull',tube(turns,0.136,14,3));
      }
      for (const z of [-2.59,3.51]) pb.add('hull',lathe(prof([[0.869,-0.639],[0.878,0.137],[0.719,0.671]]),8),M4.t(em.x,em.y,em.z+z));
      pb.add('glow',new THREE.ConeGeometry(0.386,4.18,7,1,true).rotateX(-Math.PI/2), M4.t(em.x,em.y,em.z-6.37),[index+1,0,0]);
    } else if (style === 'stack') {
      for (const sy of [-1, 1]) {
        pb.add('hull', new THREE.BoxGeometry(2.42, 1.338, len), M4.t(em.x, em.y + sy * 0.73, em.z), [0, 0.5, 1]);
        pb.add('dark', new THREE.BoxGeometry(2.084, 0.68, 0.068), M4.t(em.x, em.y + sy * 0.91, em.z + len / 2));
      }
      pb.add('glow', new THREE.ConeGeometry(0.71, len * 0.54, 6, 1, true).rotateX(-Math.PI / 2), M4.t(em.x, em.y, em.z - len * 0.75), [index + 1, 0, 0]);
    } else if (style === 'slab') { // flat plate with a wide flat flame
      pb.add('hull', rbox(ext.side * 1.8, R * 2, len, 0.12, 1), M4.t(em.x, em.y, em.z), [0, 0.5, 1]);
      pb.add('dark', rbox(ext.side * 1.5, R * 1.2, 0.1, 0.02), M4.t(em.x, em.y, em.z + len * 0.5));
      pb.add('glow', new THREE.ConeGeometry(R * 0.6, len * 0.5, 6, 1, true).rotateX(-Math.PI / 2), M4.trs(em.x, em.y, em.z - len * 0.74, 0, 0, 0, ext.side * 1.3 / R, 1, 1), [index + 1, 0, 0]);
    } else {
      pb.add('hull', lathe(prof([[R * 0.72, -len * 0.5, 1], [R, -len * 0.35], [R, len * 0.42], [R * 0.88, len * 0.5, 1]]), 9, 1), M4.t(em.x, em.y, em.z));
      pb.add('dark', new THREE.CircleGeometry(R * 0.84, 9), M4.t(em.x, em.y, em.z + len * 0.49));
      pb.add('glow', new THREE.ConeGeometry(R * 0.46, len * 0.55, 7, 1, true).rotateX(-Math.PI / 2), M4.t(em.x, em.y, em.z - len * 0.75), [index + 1, 0, 0]);
      // the ring that makes a rotor / ring-wing pod readable from afar (secondary paint)
      if (style === 'rotor' || style === 'hoop') pb.add('hull', torus(ext.side - 0.1, 0.08, 4, 12), M4.t(em.x, em.y, em.z + len * (style === 'rotor' ? 0.36 : 0.06)), [0, 0, 3]);
      if (style === 'sunburst' || style === 'compressor' || style === 'cryofan') pb.add('glow', torus(R * 0.81, 0.051, 3, 12), M4.t(em.x, em.y, em.z + len * 0.5));
      if (style === 'cryofan') pb.add('hull', new THREE.BoxGeometry(0.18, 0.671, 0.89), M4.trs(em.x, em.y + 1.265, em.z - 1.067, 0.52), [0, 0, 3]);
      if (style === 'axial') {
        pb.add('glow', torus(1.01, 0.037, 3, 12), M4.t(em.x, em.y, em.z + 3.19));
        pb.add('hull', lathe(prof([[1.27,1.52],[1.331,1.72],[1.331,2.59]]),12,3), M4.t(em.x,em.y,em.z));
        for (const s of [-1,1]) pb.add('hull',new THREE.BoxGeometry(0.13,0.31,1.96),M4.trs(em.x,em.y+s*1.381,em.z+2.47,s*0.18));
      }
      if (style === 'vortex') {
        pb.add('glow', torus(1.066,0.043,3,12),M4.t(em.x,em.y,em.z+2.86));
        pb.add('hull',lathe(prof([[1.34,1.95],[1.36,2.63]]),10,3),M4.t(em.x,em.y,em.z));
      }
      if (style === 'carapace') {
        pb.add('hull',lathe(prof([[1.12,-1.51],[1.525,0.406],[1.31,1.68]]),9,1),M4.t(em.x,em.y,em.z));
        for(const s of [-1,1]) pb.add('hull',new THREE.BoxGeometry(0.367,0.43,4.24),M4.trs(em.x+0.851*s,em.y-0.82,em.z+1.52,-0.09),[0,0,3]);
      }
      if (style === 'gyre') for (const s of [-1, 1]) {
        pb.add('hull', new THREE.BoxGeometry(0.34,0.68,2.5), M4.t(em.x + s*0.859, em.y + 0.16, em.z), [0,0,3]);
        pb.add('hull', new THREE.BoxGeometry(0.095,0.83,2.39), M4.trs(em.x + s*0.51, em.y - 1.013, em.z - 0.393,-0.22));
        pb.add('dark', new THREE.BoxGeometry(0.153,0.131,3.14), M4.t(em.x + s*1.148, em.y + 0.147, em.z));
      }
      if (style === 'triad') for (let i=0;i<3;i++) {
        const a = i*2*Math.PI/3;
        pb.add('hull',new THREE.BoxGeometry(0.41,0.36,6.734),M4.trs(em.x + 1.106*Math.sin(a),em.y + 1.106*Math.cos(a),em.z+0.76,0,0,-a));
      }
      if (style === 'scythe') for (const s of [-1, 1]) {
        pb.add('hull', new THREE.BoxGeometry(0.21, 0.36, 4.789), M4.trs(em.x + s * 0.818, em.y + 1.023, em.z + 1.99, -0.155, 0.107*s, -0.642*s), [0, 0.5, 3]);
        pb.add('hull', new THREE.BoxGeometry(0.168, 0.349, 2.151), M4.trs(em.x + s * 0.731, em.y - 0.749, em.z - 3.054, -0.425, 0, -0.35*s));
      }
      if (style === 'talon') for (const s of [-1, 1]) {
        pb.add('hull', new THREE.BoxGeometry(0.68, 0.28, len * 0.49), M4.trs(em.x, em.y + s * 1.18, em.z + len * 0.32, -s * 0.18), [0, 0.5, 3]);
      }
    }
    const a = new THREE.Vector3(em.x, em.y + R, em.z), b = cp.clone();
    pb.add('dark', tube([a, a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, -0.4, 0)), b], 0.055, 5, 4));
  }
  // cockpit: a silhouette cue of its design (Session 20) – disc, box with a tall fin, box with a roll cage, or the plain box
  const c = L.cockpit, CK: [number, number, number] = [0, 0.5, 2];
  if (c.far === 'disc') {
    pb.add('hull', cyl(c.hw * 0.72, c.hw, c.hw * 0.6, 10), M4.t(0, c.y - c.hw * 0.1, c.z), CK);
    pb.add('dark', new THREE.SphereGeometry(c.hw * 0.58, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2), M4.t(0, c.y + c.hw * 0.2, c.z));
  } else {
    pb.add('hull', rbox(c.hw * 1.7, c.hw * 0.82, c.len, 0.14, 1), M4.t(0, c.y, c.z), CK);
    pb.add('dark', rbox(c.hw * 0.9, c.hw * 0.45, c.len * 0.42, 0.05, 1), M4.t(0, c.y + c.hw * 0.42, c.z));
    if (c.far === 'fin') pb.add('hull', new THREE.BoxGeometry(0.06, 1.0, 0.9), M4.trs(0, c.y + c.hw * 0.4 + 0.5, c.z - c.len * 0.3, 0.35, 0, 0), [0, 0, 3]);
    if (c.far === 'cage') pb.add('dark', torus(c.hw * 0.8, 0.05, 4, 6, Math.PI), M4.t(0, c.y + c.hw * 0.4, c.z));
    if (c.far === 'ring') pb.add('hull', torus(1, 0.05, 4, 12), M4.trs(0, c.y + c.hw * 0.1, c.z, Math.PI / 2, 0, 0, c.hw * 1.25, c.len * 0.56, 1), [0, 0, 3]);
  }
  const linkStart = pb.buckets.get('glow')!.reduce((sum,g) => sum + g.attributes.position.count,0);
  for (const link of L.binders) { // every energy binder as a thin glowing bar (the X of the Quadra Lumber shows as an X)
    const A = L.engines[link.a], B = L.engines[link.b], z = link.zOff ?? 0;
    pb.add('glow', tube([new THREE.Vector3(A.x, A.y + 0.2, A.z + z), new THREE.Vector3(B.x, B.y + 0.2, B.z + z)], 0.09, 1, 4));
  }
  const built = pb.build();
  const out = { hull: built.get('hull')!, dark: built.get('dark')!, glow: built.get('glow')! };
  // Pack the vector from each nozzle axis in the unused tag components. The
  // shader can widen a subpixel rim without moving the tip, arc or intake.
  const { position, aLiv, uv } = out.glow.attributes;
  for (let i = 0; i < position.count; i++) {
    const id = aLiv.getX(i);
    if (id === 0 || uv.getY(i) === 1) continue;
    const engine = L.engines[id - 1];
    aLiv.setXYZ(i, id, position.getX(i) - engine.x, position.getY(i) - engine.y);
  }
  out.glow.boundingSphere!.radius += 1.08;
  out.glow.userData.linkStart = linkStart;
  oppFarCache.set(def.id, out);
  return out;
}

// ------------------------------------------------------------------ Bruchteile on the model
/** A tagged run of triangles inside a merged bucket (a Bruchteil): indices `start … start + count` of its index buffer. */
export interface PartRange { id: string; start: number; count: number; /** an add-on part: it leaves with the Bruchteil but is not part of its sheet */ kit?: boolean }
/** How one Bruchteil of the racer's Schadensmodell (podDamage.ts) shows on a model. No extra meshes: lost geometry is cut out of the
 *  index buffer of its bucket (`visibleIndices`), the rest are switches for podModel.ts. */
export interface BreakShow {
  /** triangles to hide: index ranges in a bucket of the cockpit ('cockpit') or of an engine bank (index into `banks`) */
  ranges: { where: 'cockpit' | number; key: string; finish?: string; start: number; count: number; kit?: boolean }[];
  /** engines that flame out (indices into layout.engines) */
  engines: number[];
  /** engines whose fan loses a blade (`EngineGeo.fanLost`) */
  fans: number[];
  /** energy arcs that die: index ranges in `binders[binder]` */
  arcs: { binder: number; start: number; count: number }[];
  /** Gegner: index ranges of the dying engines' plumes in `banks[bank].flames` (the player pod has one flame mesh per engine) */
  flames: { bank: number; start: number; count: number }[];
  /** where it sat (body space, engines at rest): debris and sparks start here */
  center: THREE.Vector3;
}
/** Writes the indices of `full` without the ranges whose id is in `hidden` into `out` and returns how many it wrote
 *  (hiding a Bruchteil = `geometry.index.array` ← this, `setDrawRange(0, n)`). */
export function visibleIndices(full: Uint16Array | Uint32Array, ranges: readonly PartRange[], hidden: ReadonlySet<string>, out: Uint16Array | Uint32Array): number {
  const cut = ranges.filter(r => hidden.has(r.id)).sort((a, b) => a.start - b.start);
  let w = 0, r = 0;
  for (const c of cut) { if (c.start > r) { out.set(full.subarray(r, c.start), w); w += c.start - r; } r = Math.max(r, c.start + c.count); }
  if (full.length > r) { out.set(full.subarray(r), w); w += full.length - r; }
  return w;
}
/** Bucket lists that remember where tagged geometry ends up in the merged index buffer of its bucket. Every part of a bucket
 *  must be pushed through here, in the order it is merged. */
class Tagged {
  lists: Lists = new Map(); tags: (PartRange & { key: string; finish?: string })[] = []; private at = new Map<string, number>();
  /** who carries what is pushed next (podRide.ts), and the runs of vertices per bucket */ who: Carrier = null; readonly runs = new Map<string, Run[]>();
  constructor(private readonly bankAlloys = false) {}
  push(k: string, g: THREE.BufferGeometry, id?: string, kit = false) {
    const original = k; ensureMask(g);
    // Pack before tagging so fracture offsets and the upper-engine half of a
    // stacked bank still refer to the final index and vertex order. Never mix
    // shadow casters (steel/dark) with non-casters (copper/chrome).
    if (this.bankAlloys) {
      if (k === 'dark') k = 'steel';
      if (k === 'chrome') k = 'copper';
      if (k === 'steel' || k === 'copper') {
        const tag = new Float32Array(g.attributes.position.count);
        if (k !== original) tag.fill(1);
        g.setAttribute('aFinish', new THREE.BufferAttribute(tag, 1));
      }
    }
    const a = this.at.get(k) ?? 0, n = g.index ? g.index.count : g.attributes.position.count;
    if (id) { if (!g.index) throw new Error(`pod assembly: Bruchteil "${id}" has geometry without an index (bucket "${k}")`); this.tags.push({ key: k, finish: original, id, start: a, count: n, ...(kit ? { kit } : {}) }); }
    this.at.set(k, a + n); push(this.lists, k, g);
    let r = this.runs.get(k); if (!r) this.runs.set(k, r = []); r.push({ n: g.attributes.position.count, who: this.who });
  }
  count(k: string) { return this.at.get(k) ?? 0; }
}
/** Collects what each Bruchteil of one model shows. */
class Breaks {
  map = new Map<string, BreakShow>(); private n = new Map<string, number>();
  get(id: string) { let s = this.map.get(id); if (!s) { s = { ranges: [], engines: [], fans: [], arcs: [], flames: [], center: new THREE.Vector3() }; this.map.set(id, s); } return s; }
  /** one more place where this Bruchteil sits (the centre is their mean) */
  at(id: string, x: number, y: number, z: number) { const s = this.get(id), k = this.n.get(id) ?? 0; s.center.multiplyScalar(k).add(new THREE.Vector3(x, y, z)).divideScalar(k + 1); this.n.set(id, k + 1); }
  tags(T: Tagged, where: 'cockpit' | number) { for (const t of T.tags) this.get(t.id).ranges.push({ where, key: t.key, finish: t.finish, start: t.start, count: t.count, ...(t.kit ? { kit: true } : {}) }); }
}
/** Which Bruchteil a break part of an engine builder is on the bank of `side` (undefined = plain geometry there): flank parts
 *  ('…-' / '…+') count only on the pod's outer flank; the id gets the side's suffix. */
function engineBreakId(bpId: string, side: -1 | 1, wanted: ReadonlySet<string>, model: DamageModel) {
  const flank = bpId.endsWith('-') ? -1 : bpId.endsWith('+') ? 1 : 0;
  if (flank && flank !== side) return undefined;
  // The outer vent assembly shears off with the bank's second damage stage.
  if (bpId === 'vent-' || bpId === 'vent+') return model.parts.find(p => p.step === 35 && (!p.side || p.side === side))?.id;
  const id = (flank ? bpId.slice(0, -1) : bpId) + (side < 0 ? 'L' : 'R');
  return wanted.has(id) ? id : undefined;
}

// Use the current side's second fracture bit so multiplayer snapshots, cockpit
// lamps and the hangar damage preview always shed the very same whole panel.
function addShroud(bucket: Tagged, eg: EngineGeo, side: -1 | 1, seg: number, offset: THREE.Matrix4, model: DamageModel) {
  if (eg.cell) return; // (its own covers are Bruchteile `vent-` and `vent+`)
  const id = model.parts.find(p => p.step === 35 && (!p.side || p.side === side))!.id;
  for (const [key, g] of forge(seg, () => serviceCover(eg, side, seg))) bucket.push(key, g.applyMatrix4(offset), id);
}

// ------------------------------------------------------------------ what an add-on part stands on (plan step 3L)
/** A sheet of one engine bank (bank space = geometry + x, y, z) and the Bruchteil it belongs to. */
interface Skin { g: THREE.BufferGeometry; x: number; y: number; z: number; id?: string }
function bankSkins(slots: { off: THREE.Vector3; eg: EngineGeo }[], side: -1 | 1, seg: number, wanted: ReadonlySet<string>, model: DamageModel, extras: ExtraSet, piv: THREE.Vector3, /** fixed panels of a Segmentring, already in bank space */ cowls: Iterable<Iterable<[string, THREE.BufferGeometry]>>) {
  const list: Skin[] = [], made: THREE.BufferGeometry[] = [], dead = new Set(['glow', 'glass']), ex = { x: side * extras.spread - piv.x, y: -piv.y, z: -piv.z };
  const put = (parts: Iterable<[string, THREE.BufferGeometry]>, at: { x: number; y: number; z: number }, id?: string) => { for (const [k, g] of parts) if (!dead.has(k) && g.index) list.push({ g, x: at.x, y: at.y, z: at.z, id }); };
  const cover = model.parts.find(p => p.step === 35 && (!p.side || p.side === side))?.id;
  for (const { off, eg } of slots) {
    put(eg.parts, off); for (const bp of eg.breakParts) put(bp.parts, off, engineBreakId(bp.id, side, wanted, model));
    const c = [...forge(seg, () => serviceCover(eg, side, seg))]; made.push(...c.map(([, g]) => g)); put(c, off, cover);
  }
  for (const c of cowls) put(c, { x: 0, y: 0, z: 0 });
  put(extras.parts, ex); for (const bp of extras.breaks) { const part = model.parts.find(p => p.id === bp.id); put(bp.parts, ex, part && (!part.side || part.side === side) ? part.id : undefined); }
  return { list, free: () => made.forEach(g => g.dispose()) };
}
/** The triangles of a sheet by their place along the engine, 20 cm to a shelf. Engine geometry is cached, so a racer is sorted once and not at every change of a part. */
const SHELF = 0.2, shelves = new WeakMap<THREE.BufferGeometry, { z0: number; list: Uint32Array[] }>();
function shelf(g: THREE.BufferGeometry) {
  const hit = shelves.get(g); if (hit) return hit;
  const p = g.attributes.position.array, idx = g.index!.array; let z0 = Infinity, z1 = -Infinity; for (let i = 2; i < p.length; i += 3) { if (p[i] < z0) z0 = p[i]; if (p[i] > z1) z1 = p[i]; }
  const n = Math.max(1, Math.floor((z1 - z0) / SHELF) + 1), count = new Uint32Array(n), low = new Uint16Array(idx.length / 3), high = new Uint16Array(idx.length / 3);
  for (let i = 0, t = 0; i < idx.length; i += 3, t++) {
    const a = p[idx[i] * 3 + 2], b = p[idx[i + 1] * 3 + 2], c = p[idx[i + 2] * 3 + 2]; low[t] = Math.floor((Math.min(a, b, c) - z0) / SHELF); high[t] = Math.floor((Math.max(a, b, c) - z0) / SHELF);
    for (let k = low[t]; k <= high[t]; k++) count[k]++;
  }
  const list = Array.from(count, c => new Uint32Array(c)); count.fill(0);
  for (let t = 0; t < low.length; t++) for (let k = low[t]; k <= high[t]; k++) list[k][count[k]++] = t * 3;
  const made = { z0, list }; shelves.set(g, made); return made;
}
/** Distance to the first triangle along a short ray (`far` = none). */
function rayHit(g: THREE.BufferGeometry, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, far: number) {
  const p = g.attributes.position.array, idx = g.index!.array, ex = ox + dx * far, ey = oy + dy * far, ez = oz + dz * far;
  const x0 = Math.min(ox, ex), x1 = Math.max(ox, ex), y0 = Math.min(oy, ey), y1 = Math.max(oy, ey), z0 = Math.min(oz, ez), z1 = Math.max(oz, ez); let best = far;
  if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox!; if (b.min.x > x1 || b.max.x < x0 || b.min.y > y1 || b.max.y < y0 || b.min.z > z1 || b.max.z < z0) return best;
  const s = shelf(g), k1 = Math.min(s.list.length - 1, Math.floor((z1 - s.z0) / SHELF));
  for (let q = Math.max(0, Math.floor((z0 - s.z0) / SHELF)); q <= k1; q++) for (const i of s.list[q]) {
    const a = idx[i] * 3, c = idx[i + 1] * 3, e = idx[i + 2] * 3, az = p[a + 2], cz = p[c + 2], fz = p[e + 2]; if ((az > z1 && cz > z1 && fz > z1) || (az < z0 && cz < z0 && fz < z0)) continue;
    const ax = p[a], cx = p[c], fx = p[e]; if ((ax > x1 && cx > x1 && fx > x1) || (ax < x0 && cx < x0 && fx < x0)) continue;
    const ay = p[a + 1], ux = cx - ax, uy = p[c + 1] - ay, uz = cz - az, vx = fx - ax, vy = p[e + 1] - ay, vz = fz - az;
    const hx = dy * vz - dz * vy, hy = dz * vx - dx * vz, hz = dx * vy - dy * vx, det = ux * hx + uy * hy + uz * hz; if (Math.abs(det) < 1e-12) continue;
    const k = 1 / det, sx = ox - ax, sy = oy - ay, sz = oz - az, u = (sx * hx + sy * hy + sz * hz) * k; if (u < 0 || u > 1) continue;
    const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (dx * qx + dy * qy + dz * qz) * k; if (v < 0 || u + v > 1) continue;
    const t = (vx * qx + vy * qy + vz * qz) * k; if (t > 0 && t < best) best = t;
  }
  return best;
}
/** What is under each foot of an add-on part: null nothing within 20 cm of the skin, '' the hull, else the Bruchteil it stands on. */
export function underFeet(st: KitSet, skins: readonly Skin[], off: { x: number; y: number; z: number }) {
  const LIFT = 0.09;
  return st.seats.map(({ p, n }) => {
    const x = p.x + off.x + n.x * LIFT, y = p.y + off.y + n.y * LIFT, z = p.z + off.z + n.z * LIFT; let best = 0.3, id: string | null = null;
    for (const k of skins) { const t = rayHit(k.g, x - k.x, y - k.y, z - k.z, -n.x, -n.y, -n.z, best); if (t < best) { best = t; id = k.id ?? ''; } }
    return id;
  });
}
/** The Bruchteil an add-on part leaves with: the one most of its feet stand on, or on the pod's outer flank the one of its damage step, if that sits
 *  within a metre. None: it stands on the hull, stays and dents with it. */
export function kitHome(st: KitSet, skins: readonly Skin[], off: { x: number; y: number; z: number }, side: -1 | 1, model: DamageModel): string | undefined {
  const votes = new Map<string, number>(); for (const id of underFeet(st, skins, off)) if (id) votes.set(id, (votes.get(id) ?? 0) + 1);
  for (const [id, n] of votes) if (n * 2 > st.seats.length) return id;
  if (!st.step || st.flank !== side) return undefined;
  const id = model.parts.find(q => q.step === st.step && (!q.side || q.side === side))?.id; if (!id) return undefined;
  for (const k of skins) if (k.id === id) {
    const a = k.g.attributes.position; for (let i = 0; i < a.count; i += 3) for (const { p } of st.seats) if (Math.hypot(a.getX(i) + k.x - p.x - off.x, a.getY(i) + k.y - p.y - off.y, a.getZ(i) + k.z - p.z - off.z) < 1) return id;
  }
  return undefined;
}
/** Where the flaps of one engine swing: its add-on parts stay out of there. */
const sweepOf = (def: PodDef, side: -1 | 1, slot: number, seg: number, kit: KitSpec, flaps: HeroFlap[], off: THREE.Vector3, eg: EngineGeo, x: number, alone: boolean) => { const ring = flapConfigFor(def.id).ring; if (ring?.slats && flaps.length === ring.slats.at.length) flaps = [...flaps, ...slatSwing(ring, flaps, off) as unknown as HeroFlap[]]; return flapSweep(`${def.id}|${side}|${slot}|${seg}|${kit.tune.airbrake ?? 0}`, flaps, off, !!eg.hard.body.slot, side, alone ? Math.abs(x) - 0.3 : 0); };
/** How the add-on parts of a player pod are fastened, per outfit and part: what its feet stand on and what it breaks off with (checks only). */
export function kitFooting(def: PodDef, seg: number, head: PilotHead, kits: KitSpec[]) {
  const { b, engineExtras, model, wanted } = base(def, seg, head, false), L = b.layout, out: { kit: number; side: -1 | 1; set: KitSet; feet: (string | null)[]; home?: string }[] = [];
  for (const side of [-1, 1] as const) {
    const mounts = L.engines.filter(em => sideOf(em.x) === side); if (!mounts.length) continue;
    const piv = new THREE.Vector3(); for (const em of mounts) piv.add(new THREE.Vector3(em.x, em.y, em.z)); piv.divideScalar(mounts.length);
    const slots = mounts.map(em => { const eg = engineGeo(em.spec, seg); return { em, eg, spec: em.spec, hard: eg.hard, off: new THREE.Vector3(em.x, em.y, em.z).sub(piv) }; });
    const built = [0, 1, 2].map(tier => assembleBankFlaps(def.id, slots, side, seg, tier, false)), swing = built.map(f => f.perEngine), skins = bankSkins(slots, side, seg, wanted, model, engineExtras, piv, built[0].perEngineCowl);
    for (const f of built) { f.hardware?.dispose(); f.rams?.dispose(); }
    slots.forEach(({ em, off, eg }, n) => kits.forEach((kit, i) => { for (const set of engineKit(em.spec, seg, kit, kitGrade(def.id, L.engines.length), sweepOf(def, side, n, seg, kit, swing[kit.tune.airbrake ?? 0][n], off, eg, em.x, slots.length === 1)).sets) out.push({ kit: i, side, set, feet: underFeet(set, skins.list, off), home: kitHome(set, skins.list, off, side, model) }); }));
    skins.free();
  }
  disposeExtras(engineExtras); return out;
}
/** Adds the kit of one engine. Its lights go with whatever happens first: the engine flames out (`dead`) or the part breaks off. */
function addKit(T: Tagged, kit: EngineKit, home: (st: KitSet) => string | undefined, m: THREE.Matrix4, model: DamageModel, dead?: string) {
  const step = (id?: string) => model.parts.find(p => p.id === id)?.step ?? 0;
  for (const st of kit.sets) { const id = home(st); for (const [k, g] of st.parts) T.push(k, g.clone().applyMatrix4(m), k === 'glow' && step(dead) >= step(id) ? dead : id, true); }
}

// ------------------------------------------------------------------ shared base
interface Base {
  pilotRig: PilotRig;
  layout: PodLayout;
  /** body.position.z of the model: the pod origin sits between cockpit and engines */
  bodyZ: number;
  /** exhaust exits in body-local space (x < 0 = left, x > 0 = right) */
  exhaustLocal: THREE.Vector3[];
  /** the pilot's eye (body space, cockpit at rest) = where the cockpit camera sits; `hood` = the free view over the engines */
  eye: THREE.Vector3; hood: THREE.Vector3;
}
type ExtraSet = { parts: Map<string, THREE.BufferGeometry>; breaks: BreakPart[]; spread: number };
// Per-side visual allowance including the largest optional kit. The original
// driving circles are retained; tunnel clearance uses the measured outer hull.
// The upper tandem pair of the Ironclad passes the Magma vault on a bank.
const bankSpacing: Record<string, number> = { teemo: 0.184, rattis: 0.051, elana: 0.121, manta: 0.102, bastion: 0.095,
  codex: 0.202, volt: 0.154, brute: 0.276, mavik: 0.245, gpt01: 0.258, vanta: 0.25, kestrel: 0.275, aldo: 0.273, gasvaro: 0.27,
  vortex: 0.22, khepra: 0.177, helix: 0.316, cinder: 0.29 };
function base(def: PodDef, seg: number, head: PilotHead, isOpponent: boolean) {
  const L = podLayout(def);
  const spread = bankSpacing[def.id] ?? 0.329;
  for (const em of L.engines) em.x += Math.sign(em.x)*spread;
  // what is described next to the engines moves out with them (the extras are shifted when they are added)
  for (const s of L.struts ?? []) { s.from = [s.from[0] + spread, s.from[1], s.from[2]]; s.to = [s.to[0] + spread, s.to[1], s.to[2]]; }
  for (const q of L.valves ?? []) q.at = [q.at[0] + spread, q.at[1], q.at[2]];
  const exhaustLocal: THREE.Vector3[] = [];
  let frontZ = -Infinity, topY = 0, sumY = 0;
  for (const em of L.engines) {
    const eg = engineGeo(em.spec, seg);
    exhaustLocal.push(new THREE.Vector3(em.x, em.y, em.z + eg.exhaustZ));
    frontZ = Math.max(frontZ, em.z + eg.frontZ); topY = Math.max(topY, em.y + eg.R); sumY += em.y;
  }
  const ck = cockpitGeo(L, seg, head, detailFor(seg, isOpponent));
  /** a remade racer is painted smooth all over (`enamel` in podMaterials.ts) */
  const even = (sets: Iterable<Map<string, THREE.BufferGeometry>>) => { if (isCell(def.id)) for (const s of sets) { const g = s.get('hull'); if (g) setAlloy(g, ALLOY.polished); } };
  even([ck.parts, ...ck.breakParts.map(p => p.parts)] as Map<string, THREE.BufferGeometry>[]);
  const eye = new THREE.Vector3(0, L.cockpit.y, L.cockpit.z).add(ck.info.eye);
  const hood = new THREE.Vector3(0, sumY / Math.max(1, L.engines.length) + topY * 0.35 + 0.35, frontZ - 1.2);
  // pod extras: built fresh per model (the callers merge or dispose them); their Bruchteile (`pb.brk`) come as sets of their own
  const hi = seg >= 24; // full detail: player pod, Gegner on Ultra
  const build = (fn?: Extras): ExtraSet => { const pb = new PartBuilder(); forge(seg, () => fn?.(pb, podLayout(def), hi)); const parts = pb.build() as Map<string, THREE.BufferGeometry>, breaks = pb.buildBreaks(); even([parts, ...breaks.map(p => p.parts as Map<string, THREE.BufferGeometry>)]); return { parts, breaks, spread }; };
  const b: Base = { pilotRig: ck.rig, layout: L, bodyZ: -L.cockpit.z * 0.25, exhaustLocal, eye, hood };
  const model = damageModel(def.id);
  return { b, ck, engineExtras: build(L.engineExtras), model, wanted: new Set(model.parts.map(p => p.id)) as ReadonlySet<string> };
}
const sideOf = (x: number): -1 | 1 => (x < 0 ? -1 : 1);
/** Rear end and length of an engine bank in layout space: wings and plates mounted on it take their heat place from it (`heatAlong`). */
function bankSpan(mounts: { em: { z: number; spec: { L: number } } }[]): [number, number] {
  let z0 = Infinity, z1 = -Infinity;
  for (const { em } of mounts) { z0 = Math.min(z0, em.z - em.spec.L / 2); z1 = Math.max(z1, em.z + em.spec.L / 2); }
  return [z0, z1 - z0];
}
/** Engine-mounted extras (wings, struts …) ride with the engine bank of their side: the triangles on `side` (by centroid) go into
 *  that bank's lists, relative to its pivot. Extras that are Bruchteile go in whole, tagged with their id.
 *  `span`: the bank's rear end and length (`bankSpan`) – their plain and secondary-paint hull parts get their heat place from it. */
function addSideExtras(T: Tagged, extras: ExtraSet, side: -1 | 1, piv: THREE.Vector3, model: DamageModel, br: Breaks, span: [number, number]) {
  const shift = M4.t(side*extras.spread - piv.x, -piv.y, -piv.z);
  for (const [k, eg] of extras.parts) {
    const idx = eg.index!.array; const pos = eg.attributes.position;
    const keep: number[] = [];
    for (let t = 0; t < idx.length; t += 3) {
      const cx = (pos.getX(idx[t]) + pos.getX(idx[t + 1]) + pos.getX(idx[t + 2])) / 3;
      if (sideOf(cx) === side) keep.push(idx[t], idx[t + 1], idx[t + 2]);
    }
    if (keep.length) { const sub = eg.clone(); sub.setIndex(keep); if (k === 'hull') heatAlong(sub, span[0], span[1]); sub.applyMatrix4(shift); T.push(k, sub); }
  }
  for (const bp of extras.breaks) {
    const part = model.parts.find(p => p.id === bp.id);
    if ((part && part.side !== 0 ? part.side : sideOf(bp.center.x)) !== side) continue;
    for (const [k, g] of bp.parts) { const c = g.clone(); if (k === 'hull') heatAlong(c, span[0], span[1]); c.applyMatrix4(shift); T.push(k, c, part?.id); }
    if (part) br.at(part.id, bp.center.x + side*extras.spread, bp.center.y, bp.center.z);
  }
}
/** spring struts between the engines of a side: every piece rides with the engine it is bolted to */
function addStruts(T: Tagged, L: PodLayout, side: -1 | 1, piv: THREE.Vector3, seg: number, fine: 0 | 1 | 2, span: [number, number]) {
  const shift = M4.t(-piv.x, -piv.y, -piv.z);
  for (const { who, parts } of springStruts(L, side, seg, fine)) {
    T.who = who && typeof who === 'object' ? { ...who, from: who.from.clone().sub(piv) } : who;
    for (const [k, g] of parts) { if (k === 'hull') heatAlong(g, span[0], span[1]); T.push(k, g.applyMatrix4(shift)); }
  }
  T.who = null;
}
function disposeExtras(e: ExtraSet) { for (const g of e.parts.values()) g.dispose(); for (const bp of e.breaks) for (const g of bp.parts.values()) g.dispose(); }
/** Binders grouped by the engine pair they couple: parallel arcs between the same two engines become one mesh (one draw). */
function binderGroups(L: PodLayout) {
  const groups = new Map<string, PodLayout['binders']>();
  for (const link of L.binders) { const key = `${Math.min(link.a, link.b)}|${Math.max(link.a, link.b)}`; const g = groups.get(key); if (g) g.push(link); else groups.set(key, [link]); }
  return [...groups.values()];
}
function mergeBinders(list: THREE.BufferGeometry[]) {
  if (list.length === 1) return list[0];
  const mg = mergeGeometries(list, false); list.forEach(g => g.dispose());
  if (!mg) throw new Error('pod assembly: energy binders of one engine pair could not be merged');
  mg.computeBoundingSphere(); mg.boundingSphere!.radius += 1.4;
  return mg;
}
/** Both ends of an energy binder in body space, left-hand engine first. */
function binderEnds(L: PodLayout, seg: number, link: { a: number; b: number; zOff?: number }) {
  let A = L.engines[link.a], B = L.engines[link.b]; if (A.x > B.x) { const t = A; A = B; B = t; }
  const ea = engineGeo(A.spec, seg), eb = engineGeo(B.spec, seg), z = link.zOff ?? 0;
  return { A, B, ea, eb, ax: A.x + ea.binder.x, ay: A.y + ea.binder.y, az: A.z + ea.binder.z + z, bx: B.x - eb.binder.x, by: B.y + eb.binder.y, bz: B.z + eb.binder.z + z };
}
/** Engine index → the Bruchteil that makes it flame out (its glowing parts are cut out with it: a dead engine is dark). */
function flameOutOf(L: PodLayout, wanted: ReadonlySet<string>) {
  const out = new Map<number, string>();
  for (const [id, list] of Object.entries(L.flameOut ?? {})) if (wanted.has(id)) for (const i of list) out.set(i, id);
  return out;
}
/** Bruchteile that are switches rather than geometry (layout: flameOut, fanLoss, arcLoss). `arcAt` tells where binder link i went. */
function layoutBreaks(L: PodLayout, wanted: ReadonlySet<string>, br: Breaks, arcAt: Map<number, { binder: number; start: number; count: number; x: number; y: number; z: number }>) {
  const each = (rec: Record<string, number[]> | undefined, fn: (id: string, i: number) => void) => { for (const [id, list] of Object.entries(rec ?? {})) if (wanted.has(id)) for (const i of list) fn(id, i); };
  each(L.flameOut, (id, i) => { const e = L.engines[i]; br.get(id).engines.push(i); br.at(id, e.x, e.y, e.z); });
  each(L.fanLoss, (id, i) => { const e = L.engines[i]; br.get(id).fans.push(i); br.at(id, e.x, e.y, e.z + e.spec.L * 0.4); });
  each(L.arcLoss, (id, i) => { const a = arcAt.get(i); if (!a) return; br.get(id).arcs.push({ binder: a.binder, start: a.start, count: a.count }); br.at(id, a.x, a.y, a.z); });
}

// ------------------------------------------------------------------ player / hangar pod
/** An air-brake flap of the player pod. Its geometry is given in the space of its engine bank – the space the hull's Treffermarken are
 *  measured in – and it turns about `hinge` (same space); the model hangs it on a hinge group. */
export interface HeroFlap { geo: THREE.BufferGeometry; hinge: THREE.Vector3; sign: number; phi: number; dir: 1 | -1; gain?: number }
/** Treffermarken: the point of a bank's skin that a hit meets first. Seen along the engine, the hit comes towards the axis (`ax`, `ay`)
 *  against the direction (`dx`, `dy`) (unit length, pointing outwards); `z` = where along the engine it lands (a rough value: the
 *  contact comes from a collision circle). Among the corners of the visible triangles within `zWin` of that place it is the outermost
 *  one near that ray; a place further along the engine has to stand out by 15 cm per metre to win. "On the barrel radius" was right
 *  only for a round engine: on a slab it lay a metre inside the flank, on a ring wing on the core. Returns false when nothing is drawn. */
export function skinPoint(geo: THREE.BufferGeometry, ax: number, ay: number, dx: number, dy: number, z: number, zWin: number, out: THREE.Vector3): boolean {
  const P = (geo.attributes.position as THREE.BufferAttribute).array as ArrayLike<number>, idx = geo.index;
  const n = idx ? Math.min(idx.count, geo.drawRange.count) : (geo.attributes.position as THREE.BufferAttribute).count; // (a lost Bruchteil is no longer in the drawn part of the index)
  let best = -Infinity, bi = -1;
  for (let i = 0; i < n; i++) {
    const v = (idx ? idx.array[i] : i) * 3, dz = Math.abs(P[v + 2] - z); if (dz > zWin) continue;
    const rx = P[v] - ax, ry = P[v + 1] - ay, along = rx * dx + ry * dy, off = Math.abs(rx * dy - ry * dx);
    const sc = along - 2 * off - 0.15 * dz; if (sc > best) { best = sc; bi = v; }
  }
  if (bi < 0) return zWin < 50 ? skinPoint(geo, ax, ay, dx, dy, z, 99, out) : false; // nothing drawn that close along the engine: anywhere on it
  out.set(P[bi], P[bi + 1], P[bi + 2]); return true;
}
export interface EnginePart { /** index into layout.engines */ index: number; /** position relative to the bank pivot */ off: THREE.Vector3; geo: EngineGeo; /** air-brake flaps with the kit applied (larger / doubled by the Luftbremse tuning) */ flaps: HeroFlap[] }
export interface HeroBank { /** whose vertices the buckets, the flap mechanics and the rams hold, in order */ runs: Map<string, Run[]>; flapRuns: { hardware: number[]; rams: number[] }; side: -1 | 1; /** 3D centroid of this side's engines (body space) */ pivot: THREE.Vector3; engines: EnginePart[]; /** merged static parts of all engines of this side (+ engine-mounted extras), relative to the pivot */ buckets: Map<string, THREE.BufferGeometry>; /** merged GPU-hinged multi-material scoop ribs, hinge pins, cavities and louvers */ flapHardware: THREE.BufferGeometry | null; /** merged GPU-telescoping twin hydraulic actuator rams for this bank's primary scoops */ rams: THREE.BufferGeometry | null }
export interface HeroAssembly extends Base {
  /** engines that float on their own (podRide.ts) */ ride: Ride | null;
  /** left bank first, then right */
  banks: HeroBank[];
  /** cockpit + pilot (body space). The pilot's triangles are the LAST ones of each bucket:
   *  drawing only the first `pilotStart.get(key)` indices hides him (cockpit camera) without an extra draw. */
  cockpit: Map<string, THREE.BufferGeometry>;
  pilotStart: Map<string, number>;
  /** live dash lamps: `lampCount` discs of LAMP_VERTS vertices with a `color` attribute (body space, owned) */
  lamps: THREE.BufferGeometry | null; lampCount: number;
  /** live instruments of the cockpit in one mesh (body space, owned), null for a design without them */ gauges: THREE.BufferGeometry | null;
  /** cockpit camera: enlarge the cockpit by `k` about `eye` (same picture, but nothing sits inside the 0.8 m near plane any more) */
  viewScale: number;
  /** GPU-flexing control cables (aLiv = isRight, weight, 0) */
  cables: THREE.BufferGeometry;
  cableAnchors: THREE.Vector3[];
  /** one ribbon per energy binder */
  binders: THREE.BufferGeometry[];
  /** what every Bruchteil of the racer's Schadensmodell shows on this model (key = Bruchteil id) */
  breaks: Map<string, BreakShow>;
  /** geometries created for this model (dispose with it); cached engine / cockpit geometry is never listed */
  owned: THREE.BufferGeometry[];
}

/** How much the cockpit must grow about the eye so that its nearest part in view clears the camera's 0.8 m near plane. */
function cockpitViewScale(parts: Iterable<THREE.BufferGeometry>, eye: THREE.Vector3) {
  let near = Infinity;
  for (const g of parts) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const dz = p.getZ(i) - eye.z; if (dz < 0.1) continue;                                          // behind / beside the eye: never drawn
      const dx = Math.abs(p.getX(i) - eye.x), dy = p.getY(i) - eye.y;
      if (dx > dz * 1.6 || dy > dz * 1.1 || dy < -dz * 1.5) continue;                               // outside a generous view cone
      if (dz < near) near = dz;
    }
  }
  return Math.max(1.4, Math.min(3.2, 0.86 / near));
}

/** `kit`: Tuning-Teile + Style-Teile (podKitParts.ts); their geometry joins the engine buckets – no extra draws except double flaps. */
export function assembleHero(def: PodDef, seg: number, head: PilotHead, kit: KitSpec = NO_KIT): HeroAssembly {
  const { b, ck, engineExtras, model, wanted } = base(def, seg, head, false); const L = b.layout; const owned: THREE.BufferGeometry[] = [];
  const banks: HeroBank[] = []; const br = new Breaks(); const outOf = flameOutOf(L, wanted);
  for (const side of [-1, 1] as const) {
    const mounts = L.engines.map((em, index) => ({ em, index })).filter(m => sideOf(m.em.x) === side);
    if (!mounts.length) continue;
    // Pivot each engine bank around its true 3D center of mass so pitch & roll stay crisp and balanced!
    const piv = new THREE.Vector3();
    for (const { em } of mounts) { piv.x += em.x; piv.y += em.y; piv.z += em.z; }
    piv.divideScalar(mounts.length);
    const T = new Tagged(); const engines: EnginePart[] = [];
    const bankSlots = mounts.map(({ em }) => {
      const eg = engineGeo(em.spec, seg);
      return { off: new THREE.Vector3(em.x - piv.x, em.y - piv.y, em.z - piv.z), spec: em.spec, hard: eg.hard, eg };
    });
    const flapBuild = assembleBankFlaps(def.id, bankSlots, side, seg, kit.tune.airbrake ?? 0, false);
    if (flapBuild.hardware) owned.push(flapBuild.hardware);
    if (flapBuild.rams) owned.push(flapBuild.rams);
    const skins = isWerk(kit) ? null : bankSkins(bankSlots, side, seg, wanted, model, engineExtras, piv, flapBuild.perEngineCowl);
    mounts.forEach(({ em, index }, slot) => {
      const { off, eg } = bankSlots[slot]; const emM = M4.t(off.x, off.y, off.z); T.who = index;
      addShroud(T, eg, side, seg, emM, model);
      for (const [k, g] of eg.parts) { const gc = g.clone(); gc.applyMatrix4(emM); T.push(k, gc, k === 'glow' ? outOf.get(index) : undefined); } // (the lights of an engine that can flame out go with it)
      for (const bp of eg.breakParts) { // Bruchteile of the engine itself (slats, shroud, ring arcs …)
        const id = engineBreakId(bp.id, side, wanted, model);
        for (const [k, g] of bp.parts) { const gc = g.clone(); gc.applyMatrix4(emM); T.push(k, gc, id); }
        if (id) br.at(id, em.x + bp.center.x, em.y + bp.center.y, em.z + bp.center.z);
      }
      if (skins) addKit(T, engineKit(em.spec, seg, kit, kitGrade(def.id, L.engines.length), sweepOf(def, side, slot, seg, kit, flapBuild.perEngine[slot], off, eg, em.x, bankSlots.length === 1)), st => kitHome(st, skins.list, off, side, model), emM, model, outOf.get(index));
      for (const [k, g] of flapBuild.perEngineCowl[slot]) T.push(k, g);
      const flaps = flapBuild.perEngine[slot];
      for (const f of flaps) owned.push(f.geo);
      engines.push({ index, off, geo: eg, flaps });
    });
    skins?.free(); T.who = null;
    addSideExtras(T, engineExtras, side, piv, model, br, bankSpan(mounts)); addStruts(T, L, side, piv, seg, seg >= 40 ? 2 : seg >= 24 ? 1 : 0, bankSpan(mounts));
    br.tags(T, banks.length);
    banks.push({ side, pivot: piv, engines, buckets: mergeAll(T.lists, owned, `${def.id} engine bank ${side}`), flapHardware: flapBuild.hardware, rams: flapBuild.rams, runs: T.runs, flapRuns: flapBuild.runs });
  }
  disposeExtras(engineExtras);
  // Cockpit
  const T = new Tagged(); const ckM = M4.t(0, L.cockpit.y, L.cockpit.z);
  const pushC = (k: string, g: THREE.BufferGeometry, id?: string) => { const gc = g.clone(); gc.applyMatrix4(ckM); T.push(k, gc, id); };
  for (const [k, g] of ck.parts) pushC(k, g);
  for (const bp of ck.breakParts) { // a cockpit part the Schadensmodell names is a Bruchteil, any other one is plain cockpit
    const id = wanted.has(bp.id) ? bp.id : undefined;
    for (const [k, g] of bp.parts) pushC(k, g, id);
    if (id) br.at(id, bp.center.x, L.cockpit.y + bp.center.y, L.cockpit.z + bp.center.z);
  }
  const viewScale = L.cockpit.viewScale ?? cockpitViewScale([...T.lists.values()].flat(), b.eye);
  const pilotStart = new Map<string, number>(); // the pilot goes in last (see HeroAssembly.cockpit)
  for (const [k, g] of ck.pilot) { pilotStart.set(k, T.count(k)); pushC(k, g); }
  br.tags(T, 'cockpit');
  const cockpit = mergeAll(T.lists, owned, `${def.id} cockpit`);
  let lamps: THREE.BufferGeometry | null = null;
  if (ck.lamps) { lamps = ck.lamps.clone(); lamps.applyMatrix4(ckM); lamps.computeBoundingSphere(); owned.push(lamps); }
  const gauges = ck.gauges ? ck.gauges.clone().applyMatrix4(ckM) : null; if (gauges) { gauges.computeBoundingSphere(); owned.push(gauges); }
  const cables = buildFlexCables(L, seg, ck.info.anchors); owned.push(cables);
  const cableAnchors = ck.info.anchors.map(p => p.clone().applyMatrix4(ckM));
  const binders: THREE.BufferGeometry[] = []; const arcAt = new Map<number, { binder: number; start: number; count: number; x: number; y: number; z: number }>();
  for (const group of binderGroups(L)) { // one mesh per engine pair (two for the X of the Quadra Lumber, one for the three arcs of the Voltspire)
    let at = 0;
    const leanBinder = seg < 40 && def.id === 'aldo';
    const g = mergeBinders(group.map(link => {
      const e = binderEnds(L, seg, link), geo = buildBinder3D(new THREE.Vector3(e.ax, e.ay, e.az), new THREE.Vector3(e.bx, e.by, e.bz), { seg, compact: leanBinder }), n = geo.index!.count;
      arcAt.set(L.binders.indexOf(link), { binder: binders.length, start: at, count: n, x: (e.ax + e.bx) / 2, y: (e.ay + e.by) / 2, z: (e.az + e.bz) / 2 }); at += n;
      return geo;
    }));
    binders.push(g); owned.push(g);
  }
  layoutBreaks(L, wanted, br, arcAt);
  const assembly = { ...b, banks, cockpit, pilotStart, lamps, lampCount: ck.lampCount, gauges, viewScale, cables, cableAnchors, binders, ride: L.ride ? new Ride(L) : null, breaks: br.map, owned };
  if (L.ride) floatTargets(assembly);
  for (const bank of banks) pressureTargets(bank.buckets);
  return assembly;
}

// ------------------------------------------------------------------ rival pod (shared pipelines: paint + glow are baked into vertex colours)
/** A big open rotor of a Gegner pod: its own mesh so that it can turn (`pos` relative to the bank pivot). */
export interface RivalRotor { geo: THREE.BufferGeometry; pos: THREE.Vector3; mat: MatKey; spin: number; /** index into layout.engines */ engine: number; /** the rotor with a blade torn off */ lost?: THREE.BufferGeometry }
export interface RivalBank {
  side: -1 | 1; pivot: THREE.Vector3;
  /** Merged engines; the hull's aFlap holds pivot X/Z and signed hinge gain. */ buckets: Map<string, THREE.BufferGeometry>;
  petals: THREE.BufferGeometry | null; flames: THREE.BufferGeometry | null;
  /** Near rivals also spin the hub and blades as one unit. */ rotors: RivalRotor[];
  /** whose vertices the buckets hold, in order */ runs: Map<string, Run[]>;
}
export interface RivalAssembly extends Base {
  /** engines that float on their own (podRide.ts) */ ride: Ride | null;
  /** always two entries: left, right */
  banks: RivalBank[];
  /** cockpit + all extras + cables (body space) */
  cockpit: Map<string, THREE.BufferGeometry>;
  /** the pilot's runs in the buckets of the cockpit: a wreck is empty (crashShow.ts) */ pilotRuns: Map<string, { start: number; count: number }>;
  moveCables: (left: THREE.Matrix4, right: THREE.Matrix4, t: number) => void;
  binders: { geo: THREE.BufferGeometry }[];
  /** middle stage (Ultra and Extrem): the same pod with `MID_SEG` segments, same banks, same Bruchteile. Its geometry is in `owned` as well. */
  mid?: RivalAssembly;
  /** far LOD (> 48 m): 3 draws */
  far: { hull: THREE.BufferGeometry; dark: THREE.BufferGeometry; glow: THREE.BufferGeometry };
  /** what every Bruchteil of the racer's Schadensmodell shows on the near model (key = Bruchteil id) */
  breaks: Map<string, BreakShow>;
  owned: THREE.BufferGeometry[];
}

/** `pattern`: livery pattern 0..5; undefined / negative = the pod's factory pattern. */
export function assembleRival(def: PodDef, seg: number, head: PilotHead, colors: [string, string, string], pattern?: number, kit: KitSpec = NO_KIT, /** the near stage hands its own to the middle one */ shared?: Ride | null): RivalAssembly {
  const { b, ck, engineExtras, model, wanted } = base(def, seg, head, true); const L = b.layout; const owned: THREE.BufferGeometry[] = [], ride = shared ?? (L.ride ? new Ride(L) : null);
  const liv = pattern !== undefined && pattern >= 0 ? pattern : L.livery;
  const glowCol = new THREE.Color(colors[2]), glowBoost = glowCol.clone().multiplyScalar(1.2);
  const linkCol = new THREE.Color(binderTint(def, colors[2]));
  const bake = (k: string, mg: THREE.BufferGeometry) => {
    if (k === 'hull') {
      bakeHullVertexColors(mg, colors[0], colors[1], liv);
      // The cockpit shares this pipeline. Zero gain keeps non-flap vertices fixed.
      const n = mg.attributes.position.count;
      mg.setAttribute('aFlap', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
      mg.setAttribute('aFlapPhi', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    } else if (k === 'glow') bakeSolidColor(mg, glowBoost);
  };
  const pushC = (T: Tagged, k: string, g: THREE.BufferGeometry, m?: THREE.Matrix4, id?: string) => { const c = g.clone(); if (m) c.applyMatrix4(m); T.push(k, c, id); };
  const br = new Breaks(); const flameAt = new Map<number, { bank: number; start: number; count: number }>(); const outOf = flameOutOf(L, wanted);

  // Articulated Left & Right engine groups pivoted at each bank's true 3D centroid!
  const banks: RivalBank[] = [];
  for (const side of [-1, 1] as const) {
    const sideMs = L.engines.map((em, index) => ({ em, index })).filter(m => sideOf(m.em.x) === side);
    const piv = new THREE.Vector3();
    for (const { em } of sideMs) { piv.x += em.x; piv.y += em.y; piv.z += em.z; }
    if (sideMs.length) piv.divideScalar(sideMs.length);
    const T = new Tagged(true); const fls: THREE.BufferGeometry[] = []; const pts: THREE.BufferGeometry[] = []; const rotors: RivalRotor[] = []; let flameN = 0;
    const hinges: { first: number; end: number; x: number; y: number; z: number; phi: number; gain: number }[] = [];
    const bankSlots = sideMs.map(({ em }) => {
      const eg = engineGeo(em.spec, seg);
      return { off: new THREE.Vector3(em.x - piv.x, em.y - piv.y, em.z - piv.z), spec: em.spec, hard: eg.hard, eg };
    });
    const flapBuild = assembleBankFlaps(def.id, bankSlots, side, seg, kit.tune.airbrake ?? 0, true);
    const skins = isWerk(kit) ? null : bankSkins(bankSlots, side, seg, wanted, model, engineExtras, piv, flapBuild.perEngineCowl);
    sideMs.forEach(({ em, index }, slot) => {
      const { off, eg } = bankSlots[slot], ox = off.x, oy = off.y, oz = off.z;
      const emM = M4.t(ox, oy, oz); T.who = index;
      addShroud(T, eg, side, seg, emM, model);
      for (const [k, g] of eg.parts) pushC(T, k, g, emM, k === 'glow' ? outOf.get(index) : undefined);
      for (const bp of eg.breakParts) {
        const id = engineBreakId(bp.id, side, wanted, model);
        for (const [k, g] of bp.parts) pushC(T, k, g, emM, id);
        if (id) br.at(id, em.x + bp.center.x, em.y + bp.center.y, em.z + bp.center.z);
      }
      if (skins) addKit(T, engineKit(em.spec, seg, kit, kitGrade(def.id, L.engines.length), sweepOf(def, side, slot, seg, kit, flapBuild.perEngine[slot], off, eg, em.x, bankSlots.length === 1)), st => kitHome(st, skins.list, off, side, model), emM, model, outOf.get(index));
      rotors.push({ geo: eg.fan, pos: new THREE.Vector3(ox, oy, oz + eg.fanZ), mat: eg.fanMat ?? 'dark', spin: eg.fanSpin ?? 1, engine: index, lost: eg.fanLost });
      for (const f of flapBuild.perEngine[slot]) {
        const first = T.count('hull');
        T.push('hull', f.geo);
        hinges.push({ first, end: T.count('hull'), x: f.hinge.x, y: f.hinge.y, z: f.hinge.z, phi: f.phi, gain: f.sign * f.gain });
      }
      for (const [k, g] of flapBuild.perEngineCowl[slot]) T.push(k, g); // (the fixed panels of a Segmentring; nothing on the other racers)
      // Keep an outlet-relative offset for vectoring each plume inside the shared bank draw.
      const fo = eg.flameOuter.clone();
      fo.setAttribute('aJet', fo.attributes.position.clone());
      fo.applyMatrix4(M4.t(ox, oy, oz + eg.flameZ)); fls.push(fo);
      flameAt.set(index, { bank: banks.length, start: flameN, count: fo.index!.count }); flameN += fo.index!.count;
      pts.push(eg.petals.clone().translate(ox, oy, oz));
    });
    skins?.free(); T.who = null;
    addSideExtras(T, engineExtras, side, piv, model, br, bankSpan(sideMs)); addStruts(T, L, side, piv, seg, 0, bankSpan(sideMs)); // Session 20: Gegner extras heave with their engines too (wings, struts)
    br.tags(T, banks.length);
    const buckets = mergeAll(T.lists, owned, `${def.id} rival bank ${side}`, bake);
    // Bind the original index runs once, before damage ever hides a range.
    const hull = buckets.get('hull')!;
    const hPos = hull.attributes.position as THREE.BufferAttribute;
    for (const h of hinges) for (let j = h.first; j < h.end; j++) {
      const vi = hull.index!.getX(j);
      hull.attributes.aFlap.setXYZW(vi, h.x, h.y, h.z, h.gain);
      hull.attributes.aFlapPhi.setXY(vi, h.phi, hPos.getY(vi));
    }
    let petals: THREE.BufferGeometry | null = null, flames: THREE.BufferGeometry | null = null;
    if (pts.length) { petals = mergeGeometries(pts, false)!; pts.forEach(x => x.dispose()); owned.push(petals); }
    if (fls.length) { flames = mergeGeometries(fls, false)!; fls.forEach(x => x.dispose()); bakeSolidColor(flames, glowCol); flames.computeBoundingSphere(); owned.push(flames); }
    banks.push({ side, pivot: piv, buckets, petals, flames, rotors, runs: T.runs });
  }
  disposeExtras(engineExtras);
  // Cockpit + cables + extras
  const T = new Tagged();
  const ckM = M4.t(0, L.cockpit.y, L.cockpit.z);
  for (const [k, g] of ck.parts) pushC(T, k, g, ckM);
  for (const bp of ck.breakParts) {
    const id = wanted.has(bp.id) ? bp.id : undefined;
    for (const [k, g] of bp.parts) pushC(T, k, g, ckM, id);
    if (id) br.at(id, bp.center.x, L.cockpit.y + bp.center.y, L.cockpit.z + bp.center.z);
  }
  const pilotRuns: RivalAssembly['pilotRuns'] = new Map(); for (const [k, g] of ck.pilot) { const start = T.count(k); pushC(T, k, g, ckM); pilotRuns.set(k, { start, count: T.count(k) - start }); }
  const cp = new THREE.Vector3(0, L.cockpit.y, L.cockpit.z);
  const cabPB = new PartBuilder();
  const cableRest: number[] = [];
  for (const em of L.engines) {
    const eg = engineGeo(em.spec, seg);
    const a = eg.pylon.clone().add(new THREE.Vector3(em.x, em.y, em.z));
    const anc = ck.info.anchors[em.x < 0 ? 0 : 1].clone().add(cp);
    const rear = new THREE.Vector3(em.x, Math.max(a.y, em.y + engineExtent(em.spec).top) + 0.09, em.z + eg.exhaustZ + 0.12 * eg.L - 0.2);
    const mid = rear.clone().lerp(anc, 0.5); mid.y -= 0.38;
    const hose = tube([anc, mid, rear, a], 0.055, 8, 5);
    const p = hose.attributes.position;
    for (let i = 0; i < p.count; i++) cableRest.push(p.getX(i), p.getY(i), p.getZ(i), (em.x < 0 ? -1 : 1) * cableWeight(p.getZ(i), anc.z, rear.z));
    cabPB.add('dark', hose);
  }
  for (const [k, g] of cabPB.build()) { pushC(T, k, g); g.dispose(); }
  br.tags(T, 'cockpit');
  const cockpit = mergeAll(T.lists, owned, `${def.id} rival cockpit`, bake);
  // A near rival shares a shader and a draw with the cockpit; update only the tail of this buffer.
  const pos = cockpit.get('dark')!.getAttribute('position') as THREE.BufferAttribute;
  const first = pos.count - cableRest.length / 4, mounted = new THREE.Vector3();
  const moveCables = (left: THREE.Matrix4, right: THREE.Matrix4, t: number) => {
    const each = cableRest.length / L.engines.length; let up = 0;
    for (let j = 0; j < cableRest.length; j += 4) {
      const x = cableRest[j], y = cableRest[j+1], z = cableRest[j+2], w = cableRest[j+3], aw = Math.abs(w);
      if (ride && j % each === 0) up = ride.lift(j / each, t);
      mounted.set(x, y + up, z).applyMatrix4(w < 0 ? left : right);
      pos.setXYZ(first + j / 4, x + (mounted.x - x) * aw, y + (mounted.y - y) * aw, z + (mounted.z - z) * aw);
    }
    pos.clearUpdateRanges(); pos.addUpdateRange(3 * first, (pos.count - first) * 3); pos.needsUpdate = true;
  };

  const binders: RivalAssembly['binders'] = [];
  const arcAt = new Map<number, { binder: number; start: number; count: number; x: number; y: number; z: number }>();
  for (const group of binderGroups(L)) { // one mesh per engine pair
    let at = 0;
    const bg = mergeBinders(group.map(link => {
      const e = binderEnds(L, seg, link);
      // Same rest space as the player. Rotate each socket about its actual pivot,
      // not the entire arc about the pod origin (which shifted off-axis links).
      const pa = new THREE.Vector3(e.ax, e.ay, e.az);
      const pb = new THREE.Vector3(e.bx, e.by, e.bz);
      const geo = buildBinder3D(pa, pb, { seg, vertCol: linkCol }), n = geo.index!.count;
      arcAt.set(L.binders.indexOf(link), { binder: binders.length, start: at, count: n, x: (e.ax + e.bx) / 2, y: (e.ay + e.by) / 2, z: (e.az + e.bz) / 2 }); at += n;
      return geo;
    }));
    owned.push(bg); binders.push({ geo: bg });
  }
  layoutBreaks(L, wanted, br, arcAt);
  for (const s of br.map.values()) for (const e of s.engines) { const f = flameAt.get(e); if (f) s.flames.push(f); } // a dying engine's plume: its run in the bank's merged flames

  // Far LOD (> 48 m): 3 shared-material draws
  const far0 = buildOpponentFarGeo(def, L);
  const hull = paintFarLikeNear(bakeHullVertexColors(far0.hull.clone(), colors[0], colors[1], liv), banks, L.engines, colors[0], colors[1]); owned.push(hull);
  const glow = bakeSolidColor(far0.glow.clone(), glowBoost); owned.push(glow);
  if (def.binder) {
    const c = glow.attributes.color;
    for (let i=far0.glow.userData.linkStart; i<c.count; i++) c.setXYZ(i,linkCol.r*1.2,linkCol.g*1.2,linkCol.b*1.2);
  }
  const mid = seg > MID_SEG * 1.5 ? assembleRival(def, MID_SEG, head, colors, pattern, kit, ride) : undefined; if (mid) owned.push(...mid.owned);
  const assembly: RivalAssembly = { ...b, banks, cockpit, pilotRuns, moveCables, binders, mid, ride, far: { hull, dark: far0.dark, glow }, breaks: br.map, owned };
  if (L.ride) floatTargets(assembly);
  for (const bank of banks) pressureTargets(bank.buckets);
  return assembly;
}
