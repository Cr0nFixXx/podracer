import { glassArch, glassStand, obsidianSkin, shift } from './render/obsidian';
import { IceShards, strainOf } from './iceBreak';
import { glacierSkin } from './render/glacier';
import * as THREE from 'three';
import { ARCH_R, rockArch } from './rockParts';
import { kitPart } from './kits';
import { onTatooine } from './courses/tatooine';
import { rockGeometryOf } from './rockKit';
import { type BuildingSet, dice, pieceQuality } from './buildings';
import { buildArms, buildBoom, buildChute, buildGate, buildLeaf, buildPost, buildStump, type Piece } from './buildings/pieces';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshBasicNodeMaterial, MeshStandardNodeMaterial } from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import type { ThemeDef } from './data';
import type { PodState } from './physics';
import { asteroidGeometry } from './decorGeo';
import { macroTexture } from './textures';
import { boulderState, bridgeSwing, bridgeWarn, gateDrop, gateWarn, nearestOnPath, rotorAngle, zgRockAt, type Obstacle, type Sample, type TrackData } from './trackBuilder';

// TSL typings are stricter than the runtime → loosely typed on purpose (see CLAUDE.md)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;

/**
 * Dynamic set pieces (visuals + state). Collision & AI timing live in physics.ts and read the exact same state:
 *  - rotor:   rotating hazard-striped blades on a deeply grounded armored hub pylon
 *  - gate:    futuristic 3-bay airlock / blast-door bulkhead fused organically into each world's rock/ice/metal scenery
 *  - arch:    stratified rock arch (with deep terrain abutments) that collapses into a navigable slalom when the leader arrives
 *  - icefall: glacier ice-bridge (with deep ice abutments) that fractures & drops crystalline monoliths (Ando Prime)
 *  - boulder: buttressed canyon stone chute launching giant bouncing boulders across the road (with warning beacon)
 *  - bridge:  twin side-pivoted swinging boom-bridge arms sweeping across outer lanes (leaving a bold center gap)
 */
export interface SetPieceFx { type: 'dust' | 'collapse' | 'slam' | 'ice'; x: number; y: number; z: number; strength: number; }
type Disp = { dispose: () => void }[];
type Fn = (t: number, rt: number, pods: PodState[], dt: number, frozen: boolean, fx: SetPieceFx[]) => void;

function h2(x: number, y: number) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function cragRock(g: THREE.BufferGeometry, amp: number, seed: number) {
  const gg = g.index ? g.toNonIndexed() : g; if (gg !== g) g.dispose();
  const p = gg.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + (h2(Math.round(x * 1.3 + seed), Math.round(y * 1.1 + z * 1.7)) - 0.5) * amp + Math.sin(y * 0.45 + seed) * amp * 0.25;
    p.setXYZ(i, x * k, y, z * k);
  }
  gg.computeVertexNormals();
  const uv = gg.attributes.uv as THREE.BufferAttribute | undefined;
  if (uv) for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + p.getZ(i)) / 14, p.getY(i) / 14);
  return gg;
}
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };
const merged = (list: THREE.BufferGeometry[]) => { const g = mergeGeometries(list.map(x => (x.index ? x.toNonIndexed() : x))); list.forEach(x => x.dispose()); return g!; };

/** A length of the ice bridge as a glacier leaves it: blocks with broken faces, old snow above, icicles below (plan step 2L; it was a ribbed ring of
 *  blue plastic). Bent by the place alone, so neighbours fit without a gap. `y` gets the height of the arch (× 1.18), as the hit test expects it. */
function brokenIce(g: THREE.BufferGeometry, k: number, segs: number, Ra: number, tube: number, seed: number): THREE.BufferGeometry {
  const p = g.attributes.position as THREE.BufferAttribute, q = seed * 0.37, step = (v: number, n: number) => { const a = v * n, b = Math.floor(a), f = a - b; return (b + Math.min(1, Math.max(0, (f - 0.38) / 0.24))) / n; };
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x), r = Math.hypot(x, y), out = r - Ra, big = Math.sin(a * 9.7 + q) * 0.55 + Math.sin(a * 17.3 + z * 0.42 + q * 2) * 0.45, fine = Math.sin(a * 41 + z * 1.3 + q) * Math.cos(out * 1.9 - z * 0.8 + q), block = step(big * 0.5 + 0.5, 4) - 0.5;
    const grow = 1 + block * 0.42 + fine * 0.1, r1 = Ra + (out + (out > 0 ? tube * 0.08 : 0)) * grow; p.setXYZ(i, Math.cos(a) * r1, Math.sin(a) * r1 * 1.18, z * (1.45 + 0.5 * step(Math.sin(a * 13.1 + q * 3) * 0.5 + 0.5, 3)) * (1 + fine * 0.08));
  }
  const parts = [g.toNonIndexed()]; g.dispose();
  for (let j = 0; j < 5; j++) { // icicles along the lower edge of both faces, the longest in the middle of the arch
    const a = ((k + (j + 0.5) / 5) * Math.PI) / segs, u = h2(k * 7 + j, seed), v = h2(j * 3 + 1, seed + k), long = tube * (0.35 + 1.15 * u) * Math.max(0.25, Math.sin(a)), w = tube * (0.09 + 0.08 * v), c = new THREE.ConeGeometry(w, long, 6, 3); c.rotateX(Math.PI); c.translate(Math.cos(a) * (Ra - tube * 0.8), Math.sin(a) * (Ra - tube * 0.8) * 1.18 - long * 0.42, (v - 0.5) * tube * 2.1); parts.push(c.toNonIndexed()); c.dispose();
  }
  const out = mergeGeometries(parts)!; for (const x of parts) x.dispose(); return out;
}
/** Safe foundation drop in local `s.y`-relative coordinates so side towers/arches never float above banked slopes or valleys. */
function footDrop(s: Sample, worldSide: number, off: number, heightAt: (x: number, z: number) => number, isPrison: boolean) {
  const edgeY = s.y - worldSide * Math.min(s.hw, off) * s.bank;
  if (isPrison) return edgeY - s.y - 8;
  const fx = s.x + s.rx * worldSide * off, fz = s.z + s.rz * worldSide * off;
  const gy = Math.min(heightAt(fx, fz), heightAt(fx + 3, fz), heightAt(fx - 3, fz), heightAt(fx, fz + 3), heightAt(fx, fz - 3));
  return Math.max(edgeY - s.y - 36, Math.min(edgeY - s.y - 6, gy - s.y - 6));
}

interface AsteroidSkin { cliff: THREE.Texture; regolith: THREE.Texture; quality: number }

/** Warning light of a gate: strong under the lamps of the header, drawn out by the dust, gone well above the road. (It was an even sheet of
 *  colour over the whole bay until 2026-12-27, a pink or yellow rectangle in the picture.) */
const warnLight = () => {
  const { exp, float, fract, materialOpacity, oneMinus, pow, smoothstep, texture, time, uv, vec2 } = TSL, u = uv(), dust = texture(macroTexture(), vec2(u.x.mul(0.83).add(time.mul(0.012)), u.y.mul(0.31).add(time.mul(0.021)))).r;
  // six lamps side by side: a narrow beam under each, wider and thinner further down, so that one sees lamps and not a coloured pane
  const down = oneMinus(u.y), cell = fract(u.x.mul(6)).sub(0.5), wide = down.mul(1.5).add(0.13); let beams = float(0); for (const k of [-1, 0, 1]) { const d = cell.add(k).div(wide); beams = beams.add(exp(d.mul(d).negate())); }
  return materialOpacity.mul(pow(u.y.max(1e-3), 3.1)).mul(beams.div(down.mul(5).add(1))).mul(dust.mul(1.5).add(0.3)).mul(smoothstep(0, 0.06, u.x)).mul(oneMinus(smoothstep(0.94, 1, u.x))).mul(3.4);
};
/** A row of `n` lamps `w` long, each `h` high and `d` deep. */
const lampRow = (w: number, n: number, x: number, y: number, z: number, h: number, d: number) => Array.from({ length: n }, (_, i) => new THREE.BoxGeometry((w / n) * 0.72, h, d).translate(x - w / 2 + ((i + 0.5) * w) / n, y, z));
/** The block that rolls over the road, `r` m large. (The lava world puts a glowing shell of the same shape over it, courses/magma.ts.) */
export function boulderShape(r: number): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(r, 3), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.88 + h2(Math.round(x * 1.4), Math.round(y * 1.4 + z * 2.1)) * 0.16 + Math.sin(x * 1.3 + y * 1.1) * 0.08; p.setXYZ(i, x * k, y * k, z * k); }
  g.computeVertexNormals(); return g;
}

/** the sweeper of the desert: height of its arm above the road, length it was built with (tools/blender/tatooine.py, `feger`) */
const ARM_Y = 1.9, ARM_L = 20;
/** radius of an arch over the road and half its thickness, metres: what is drawn and what the hit test uses */
export const archSize = (sp: { hw: number; idx: number }, ice = false) => ({ Ra: sp.hw + 8, tube: (ice ? 4.0 : 4.5) + h2(sp.idx, 3) * 1.5 });

export function buildSetPieces(td: TrackData, theme: ThemeDef, group: THREE.Group, disp: Disp, rockMat: THREE.Material,
    heightAt: (x: number, z: number) => number, skins: BuildingSet, geometry: number, skin?: AsteroidSkin, /** rock that reads its hollows from the corners (the arches from Blender) */ bridgeMat?: THREE.Material) {
  const S = td.main.samples, N = S.length; const fns: Fn[] = [];
  let waits = false; // online, on a guest: arches come down when the host says so
  if (!td.setPieces.length && !td.zgRocks.length) return { update: (): SetPieceFx[] => [] };
  // Reuse the six silhouettes and one material. A separate bound per rock
  // keeps a second tube kilometres away out of camera and shadow passes.
  if (td.zgRocks.length) {
    const zm = new MeshStandardNodeMaterial({ color: new THREE.Color('#aaa39e'), vertexColors: true, roughness: 0.85, metalness: 0.12 });
    // Project the existing cliff and lunar dust scans before the instance
    // transform. Veins, cavities and fine pitting turn with the spinning rock.
    if (skin) {
      const read = (map: THREE.Texture, scale: number) => {
        const tex = TSL.texture(map);
        return TSL.triplanarTexture(tex,tex,tex,TSL.float(scale),TSL.positionGeometry,TSL.normalGeometry.pow2());
      };
      const mineral = read(skin.cliff,1.71), dust = read(skin.regolith,3.29);
      const film = TSL.smoothstep(0.12,0.77,mineral.a).oneMinus();
      zm.colorNode = TSL.mix(mineral.rgb.mul(1.96),dust.rgb.mul(1.47),film.mul(0.68));
      zm.roughnessNode = TSL.mix(TSL.float(0.59),TSL.float(0.95),film);
      // Surface gradient of the triplanar scan. Reuse the existing height reads
      // and suppress derivatives at silhouettes instead of sampling a UV seam.
      const h = mineral.a.mul(0.069).add(dust.a.mul(0.028));
      const n = TSL.normalViewGeometry, dx = TSL.dFdx(TSL.positionView), dy = TSL.dFdy(TSL.positionView);
      const a = TSL.cross(dy,n), b = TSL.cross(n,dx), det = TSL.dot(a,dx);
      const gradient = a.mul(TSL.dFdx(h)).add(b.mul(TSL.dFdy(h))).mul(TSL.sign(det));
      const fade = TSL.smoothstep(0.25,1.6,TSL.dot(dx,dx).add(TSL.dot(dy,dy))).oneMinus();
      zm.normalNode = TSL.normalize(n.mul(TSL.max(TSL.abs(det),1e-6)).sub(gradient.mul(fade)));
    }
    const rim = TSL.oneMinus(TSL.dot(TSL.normalView, TSL.positionViewDirection).clamp(0, 1));
    // Broad reflected strip from the overhead conductors. The bump normal
    // rotates with the mineral, so the front face stays legible against space.
    const strip = TSL.dot(TSL.normalWorld, TSL.vec3(-0.49,0.78,0.386)).mul(0.68).add(0.32).clamp();
    const spill = TSL.vec3(0.44,0.47,0.5).mul(strip.pow(1.6)).add(0.1); // (neutral: blue light on warm rock came out violet)
    zm.emissiveNode = TSL.color(theme.barrierColor).mul(rim.pow(3.12)).mul(0.28)
      .add(TSL.diffuseColor.rgb.mul(spill));
    // Close to the eye a rock dissolves into grain, which the smoothing over time turns into a soft edge. (The camera behind a pod flies through
    // rocks the pod has just missed: cut open by the near plane they hung across the tube like a torn skin.)
    // `home` = middle and size of the one rock this mesh draws: with the eye inside it, the whole of it goes, its far side too.
    const home = TSL.uniform(new THREE.Vector4(0, 0, 0, 1)).onObjectUpdate(({ object }: { object: THREE.Object3D }, self: { value: THREE.Vector4 }) => (object.userData.home as THREE.Vector4 | undefined) ?? self.value);
    const clear = TSL.smoothstep(0.95, 1.55, TSL.distance(TSL.cameraPosition, home.xyz).div(home.w)).min(TSL.smoothstep(2.2, 8, TSL.length(TSL.positionView)));
    zm.maskNode = clear.greaterThan(TSL.interleavedGradientNoise(TSL.screenCoordinate.xy)); zm.maskShadowNode = TSL.bool(true);
    zm.name = 'zgRock'; disp.push(zm);
    const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(), pv = new THREE.Vector3(), sv = new THREE.Vector3();
    for (const shape of new Set(td.zgRocks.map(k => k.shape))) {
      const rocks = td.zgRocks.filter(k => k.shape === shape);
      const bg = asteroidGeometry(shape,skin?.quality);
      disp.push(bg);
      const meshes = rocks.map(k => {
        const im = new THREE.InstancedMesh(bg, zm, 1);
        im.castShadow = im.receiveShadow = true; im.name = 'zgRocks';
        im.setColorAt(0, new THREE.Color().setHSL(0.06+(k.seed%7)*0.01,0.03+(k.seed%3)*0.022,0.84));
        im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        im.boundingSphere = new THREE.Sphere(new THREE.Vector3(), k.r); im.userData.home = new THREE.Vector4(0, 0, 0, k.r);
        group.add(im); disp.push(im);
        return im;
      });
      let previous = NaN;
      const place = (rt: number) => {
        if (previous === rt) return;
        previous = rt;
        rocks.forEach((k, i) => {
          const p = zgRockAt(td, k, rt), spin = rt * (0.19 + 0.015*(k.seed%11));
          eu.set(k.px + spin + 0.21*Math.sin(k.ph+rt*0.31), k.ph - spin*(0.52+shape*0.081),
            k.seed + 0.43*Math.sin(k.px + 0.47*rt) + (k.seed%2 ? 1 : -1)*spin*0.34);
          const im = meshes[i];
          im.setMatrixAt(0, m4.compose(pv.set(p.x,p.y,p.z), qt.setFromEuler(eu), sv.setScalar(k.r)));
          im.boundingSphere!.center.copy(pv); (im.userData.home as THREE.Vector4).set(pv.x, pv.y, pv.z, k.r);
          im.instanceMatrix.needsUpdate = true;
        });
      };
      // Populate before warm-up, even if the first frame is a paused view.
      place(0);
      fns.push((_t, rt) => place(rt));
    }
  }
  const isPrison = theme.terrain === 'prison', isOcean = theme.terrain === 'ocean';
  // (2026-12-26, plan step 2G: every planet builds these in its own language, buildings/pieces.ts. Here stay their places and movements.)
  const id = theme.id, fineness = pieceQuality(geometry), put = (to: THREE.Object3D, p: Piece) => { for (const [g, m] of [[p.solid, skins.solid], [p.cloth, skins.cloth]] as const) if (g) { disp.push(g); to.add(mesh(g, m)); } };
  const dark = new THREE.MeshStandardMaterial({ color: '#242932', metalness: 0.78, roughness: 0.44 });
  const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(theme.barrierColor).multiplyScalar(1.3) });
  const iceMat = theme.id === 'ice' || theme.id === 'crystal' ? glacierSkin() : new THREE.MeshStandardMaterial({ color: '#b4e4ff', roughness: 0.18, metalness: 0.1 });
  disp.push(dark, glow, iceMat);
  const RED = new THREE.Color('#ff2e1c').multiplyScalar(1.4), AMBER = new THREE.Color('#ffae1e').multiplyScalar(1.35), OPEN = new THREE.Color(theme.barrierColor).lerp(new THREE.Color('#34ff9a'), isPrison ? 0.8 : 0.55).multiplyScalar(1.2), LIT = isPrison ? 0.42 : 1, /* (on the dark moon the exposure is up: the same lamp would burn out to white) */ OFF = new THREE.Color('#1c1410');

  for (const sp of td.setPieces) {
    const s = S[sp.idx]; const yaw = Math.atan2(s.tx, s.tz);
    if (sp.type === 'rotor') {
      const root = new THREE.Group(); root.position.set(sp.x, sp.y, sp.z); group.add(root);
      const rot = new THREE.Group(); root.add(rot);
      // (the desert has a sweeper from Blender: a trussed arm with dented plates round the same axis, as high and as long as the hit test takes it)
      const arm = onTatooine(td) ? kitPart('feger') : undefined, hub = kitPart('fegernabe'), foot = kitPart('fegerfuss');
      if (arm && hub && foot) {
        const add = (to: THREE.Group, g: THREE.BufferGeometry, name: string) => { const m = mesh(g, skins.solid); m.name = name; to.add(m); return m; };
        add(root, foot.geometry, 'Sturmfeger'); add(rot, hub.geometry, 'Sturmfeger').position.y = ARM_Y;
        for (let k = 0; k < sp.arms; k++) { const m = add(rot, arm.geometry, 'Sturmfeger'); m.position.y = ARM_Y; m.rotation.y = -(k / sp.arms) * Math.PI * 2; m.scale.x = sp.armLen / ARM_L; }
      } else { put(root, buildPost({ theme: id, dice: dice(900 + sp.idx), q: fineness })); put(rot, buildArms({ theme: id, arms: sp.arms, len: sp.armLen, dice: dice(901 + sp.idx), q: fineness })); }
      const lamps = [new THREE.SphereGeometry(0.44, 10, 8)]; disp.push(lamps[0]);
      for (let k = 0; k < sp.arms; k++) { const l = mesh(lamps[0], glow, false), a = (k / sp.arms) * Math.PI * 2; l.position.set(Math.cos(a) * (sp.armLen - 0.6), 3.9, Math.sin(a) * (sp.armLen - 0.6)); rot.add(l); }
      fns.push((_t, rt) => { rot.rotation.y = -rotorAngle(sp, rt); });
    } else if (sp.type === 'gate') {
      // three sliding doors under one housing
      const root = new THREE.Group(); root.position.set(sp.x, sp.y, sp.z); root.rotation.y = yaw; group.add(root);
      const span = Math.max(s.wallL, s.wallR) + 1.6; const w3 = (2 * sp.hw) / 3;
      const H_HEADER = 19.6, H_TOP = 24.4;
      (td.overheads ??= []).push({ idx: sp.idx, y0: s.y + H_HEADER - 1.1, y1: s.y + H_TOP + 0.6, half: 2.9 });

      // (local +x is the left side of the road, world -rx)
      const edge = (sd: number) => s.hw * sd * s.bank;
      put(root, buildGate({ theme: id, span, bays: [1, 2].map(k => sp.hw - k * w3), ground: [footDrop(s, -1, span + 2.5, heightAt, isPrison), footDrop(s, 1, span + 2.5, heightAt, isPrison)], deck: isPrison || isOcean ? [edge(1), edge(-1)] : undefined, low: H_HEADER - 1, top: H_TOP + 0.2, dice: dice(910 + sp.idx), q: fineness }));
      const frameD: THREE.BufferGeometry[] = [];

      // 3. Road-conforming recessed floor docking sill (sheared to exact road bank, tucked -1.2 m deep → zero floating!)
      for (let k = 0; k < 3; k++) {
        const latC = -sp.hw + (k + 0.5) * w3, lx = -latC;
        const e = Math.min(1, Math.abs(latC) / sp.hw);
        const sillY = -latC * s.bank + (1 - e * e) * 0.2;
        const sill = new THREE.BoxGeometry(w3 - 0.3, 1.25, 2.1);
        const spA = sill.attributes.position as THREE.BufferAttribute;
        for (let vi = 0; vi < spA.count; vi++) spA.setY(vi, spA.getY(vi) + spA.getX(vi) * s.bank);
        sill.computeVertexNormals();
        frameD.push(sill.translate(lx, sillY - 0.58, 0));
      }

      const sills = merged(frameD); disp.push(sills); root.add(mesh(sills, dark));

      // 4. Three sequenced futuristic armored blast-door bulkheads + synchronized plasma containment seams + chevron status bars
      const DOOR_H = 11.4, LIFT = 12.6;
      const doors: { grp: THREE.Group; baseY: number; lamp: THREE.MeshBasicMaterial; field: THREE.MeshBasicMaterial }[] = [];
      const wasDown = [false, false, false], hoods: THREE.BufferGeometry[] = [];
      for (let k = 0; k < 3; k++) {
        const latC = -sp.hw + (k + 0.5) * w3, lx = -latC;
        const baseY = -latC * s.bank + 0.15;
        const pw = w3 - 0.75;
        const dGrp = new THREE.Group(); dGrp.position.set(lx, baseY + LIFT, 0); root.add(dGrp);

        put(dGrp, buildLeaf({ theme: id, w: pw, h: DOOR_H + 0.3, dice: dice(920 + sp.idx + k), q: fineness }));

        // Status light material (shared by overhead bay indicator bar & blast-door plasma lock seam)
        const lm = new THREE.MeshBasicMaterial({ color: OPEN.clone() });
        const fm = new MeshBasicNodeMaterial({ color: RED.clone(), transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false }) as unknown as THREE.MeshBasicMaterial; (fm as unknown as { opacityNode: unknown }).opacityNode = warnLight();
        disp.push(lm, fm);

        // Luminous plasma seal along bottom lip + center telemetry bar on both sides of the blast door
        const row = Math.max(5, Math.round(pw / 0.95)), doorGlow = merged([-0.76, 0.76].flatMap(z => [...lampRow(pw * 0.94, row, 0, 0.14, z, 0.13, 0.1), ...lampRow(pw * 0.62, Math.max(3, Math.round(row * 0.6)), 0, DOOR_H * 0.72, z, 0.24, 0.1)]));
        disp.push(doorGlow); dGrp.add(mesh(doorGlow, lm, false));

        // The light of the header stands in the dust of the bay just before and while its door is down
        const fg = new THREE.PlaneGeometry(pw, H_HEADER - 1.2); disp.push(fg);
        const fMesh = new THREE.Mesh(fg, fm); fMesh.position.set(lx, baseY + (H_HEADER - 1.2) * 0.5, 0); root.add(fMesh);

        // Wide futuristic status indicator bars on both front & rear sides of overhead lock header
        const hdrBar = merged([-3.05, 3.05].flatMap(z => [...lampRow(pw * 0.76, row, lx, H_HEADER + 1.25, z, 0.44, 0.36), ...lampRow(pw * 0.4, Math.max(3, Math.round(row * 0.5)), lx, H_HEADER + 2.2, z, 0.2, 0.36)]));
        for (const z of [-3, 3]) hoods.push(new THREE.BoxGeometry(pw * 0.8, 0.78, 0.36).translate(lx, H_HEADER + 1.25, z), new THREE.BoxGeometry(pw * 0.44, 0.42, 0.36).translate(lx, H_HEADER + 2.2, z), new THREE.BoxGeometry(pw * 0.84, 0.09, 0.9).translate(lx, H_HEADER + 1.72, z + Math.sign(z) * 0.2)); // (the lamps sit in a trough under a hood)
        disp.push(hdrBar); root.add(mesh(hdrBar, lm, false));

        doors.push({ grp: dGrp, baseY, lamp: lm, field: fm });
      }
      const hood = merged(hoods); disp.push(hood); root.add(mesh(hood, dark));
      fns.push((t, rt, _pods, _dt, frozen, fx) => {
        for (let k = 0; k < 3; k++) {
          const d = doors[k], dr = gateDrop(sp, k, rt), warn = gateWarn(sp, k, rt);
          d.grp.position.y = d.baseY + (1 - dr) * LIFT;
          const blink = Math.sin(t * 22) > 0;
          d.lamp.color.copy(dr > 0.02 ? RED : warn ? (blink ? AMBER : OFF) : OPEN).multiplyScalar(LIT);
          d.field.color.copy(dr > 0.02 ? RED : AMBER).multiplyScalar(LIT);
          d.field.opacity = dr > 0.02 ? 0.11 * dr : warn ? (blink ? 0.14 : 0.03) : 0;
          const down = dr > 0.96;
          if (down && !wasDown[k] && !frozen && rt > 0.5) {
            const lat = -sp.hw + (k + 0.5) * w3;
            fx.push({ type: 'slam', x: sp.x + s.rx * lat, y: sp.y - lat * s.bank + 0.4, z: sp.z + s.rz * lat, strength: 0.9 });
          }
          wasDown[k] = down;
        }
      });
    } else if (sp.type === 'boulder') {
      // Sloped canyon rock-chute + deep foundation support piers + warning beacon + giant bouncing craggy boulder!
      const side = sp.lat; // +1 right, -1 left
      const chute = new THREE.Group(); chute.position.set(s.x, s.y, s.z); chute.rotation.y = yaw; group.add(chute);
      const lx = -side * (sp.hw + 5.5);
      const yBot = footDrop(s, side, sp.hw + 5.5, heightAt, isPrison);
      const mastBot = footDrop(s, side, sp.hw + 1.8, heightAt, isPrison);
      put(chute, buildChute({ theme: id, x: lx, s: side, ground: yBot, mast: [-side * (sp.hw + 1.8), mastBot], dice: dice(930 + sp.idx), q: fineness }));
      const lampMat = new THREE.MeshBasicMaterial({ color: OPEN.clone() });
      const lampG = new THREE.SphereGeometry(0.65, 12, 8).translate(-side * (sp.hw + 1.8), 9.8, -4.8);
      disp.push(lampMat, lampG); chute.add(mesh(lampG, lampMat, false));

      const bGeo = boulderShape(sp.armLen); disp.push(bGeo);
      const rock = mesh(bGeo, rockMat, true); group.add(rock);
      let prevBounce = false;
      fns.push((t, rt, _pods, _dt, frozen, fx) => {
        const bs = boulderState(sp, frozen ? 0 : rt);
        rock.visible = bs.active || bs.warn;
        const clLat = Math.max(-sp.hw, Math.min(sp.hw, bs.lat));
        const gy = s.y - clLat * s.bank;
        const bx = s.x + s.rx * bs.lat, bz = s.z + s.rz * bs.lat, by = gy + sp.armLen * 0.85 + bs.hop;
        rock.position.set(bx, by, bz);
        rock.rotation.set(bs.spin * 0.4, yaw, side * bs.spin);
        lampMat.color.copy(bs.active ? RED : bs.warn ? (Math.sin(t * 20) > 0 ? AMBER : OFF) : OPEN);
        if (bs.bounce && !prevBounce && !frozen && Math.abs(bs.lat) < sp.hw) {
          fx.push({ type: 'dust', x: bx, y: gy + 0.5, z: bz, strength: 0.85 });
        }
        prevBounce = bs.bounce;
      });
    } else if (sp.type === 'bridge') {
      // Twin side-mounted swing-bridge boom barriers with deep foundations down into terrain / sea-deck
      const root = new THREE.Group(); root.position.set(sp.x, sp.y, sp.z); root.rotation.y = yaw; group.add(root);
      const pivots: THREE.Group[] = [];
      const lampMat = new THREE.MeshBasicMaterial({ color: OPEN.clone() }); disp.push(lampMat);
      for (const sd of [-1, 1]) {
        const px = -sd * (sp.hw + 1.4);
        const edgeOff = -sd * sp.hw * s.bank;
        const yBot = footDrop(s, sd, sp.hw + 1.8, heightAt, isPrison);
        const topY = edgeOff + 9.0;
        const post = new THREE.Group(); post.position.x = px; root.add(post); put(post, buildStump({ theme: id, ground: yBot, edge: edgeOff, top: topY, s: -sd, dice: dice(940 + sp.idx + sd), q: fineness }));
        const lg = new THREE.SphereGeometry(0.6, 12, 8).translate(px, topY + 1.5, 0);
        disp.push(lg); root.add(mesh(lg, lampMat, false));
        const piv = new THREE.Group(); piv.position.set(px, edgeOff + 2.1, 0); root.add(piv);
        const L = sp.armLen; const dir = sd;
        const tipL = new THREE.SphereGeometry(0.42, 10, 8).translate(dir * (L + 1.2), 2.0, 0); disp.push(tipL);
        put(piv, buildBoom({ theme: id, len: L, dir, dice: dice(950 + sp.idx + sd), q: fineness })); piv.add(mesh(tipL, lampMat, false));
        pivots.push(piv);
      }
      fns.push((t, rt) => {
        const sw = bridgeSwing(sp, rt);
        pivots[0].rotation.y = (1 - sw) * (Math.PI * 0.48);
        pivots[1].rotation.y = -(1 - sw) * (Math.PI * 0.48);
        lampMat.color.copy(sw > 0.25 ? RED : bridgeWarn(sp, rt) || sw > 0.02 ? (Math.sin(t * 20) > 0 ? AMBER : OFF) : OPEN);
      });
    } else {
      // Collapsing rock arch ('arch') OR fracturing glacier ice-bridge ('icefall') with deep terrain-anchored abutments!
      const iceBridge = sp.type === 'icefall', glass = !iceBridge && td.def.id === 'ashfall', glassMat = glass ? obsidianSkin() : null, splitMat = glass ? obsidianSkin(false) : null; if (glassMat && splitMat) disp.push(glassMat, splitMat); // (volcanic glass on the Aschefall-Sprint, plan step 2NB)
      const root = new THREE.Group(); root.position.set(s.x, s.y - 3, s.z); root.rotation.y = yaw; group.add(root);
      const { Ra, tube } = archSize(sp, iceBridge), segs = 9; const pieces: THREE.Mesh[] = [];
      (td.overheads ??= []).push({ idx: sp.idx, y0: 0, y1: 0, half: tube * 1.5, arch: { R: Ra, sy: 1.18, inner: tube * 1.3, yOff: -3, thick: tube * 2.5, sp: td.setPieces.indexOf(sp) } });
      // Anchor BOTH arch springings deep into terrain below so neither stump EVER floats on half-canyons or banked turns!
      const abutParts: THREE.BufferGeometry[] = [];
      for (const sd of [-1, 1]) {
        const wSide = -sd;
        const yBot = footDrop(s, wSide, Ra, heightAt, isPrison) + 3; // relative to root at s.y - 3
        const pH = Math.max(8, 2.5 - yBot);
        abutParts.push(glass ? shift(glassStand(geometry >= 2 ? 13 : 9, 6.3, yBot - 1, 10 + 5 * h2(sp.idx, sd + 4), sp.idx + sd * 9), new THREE.Vector3(sd * (Ra + 0.6), 0, 0)) : cragRock(new THREE.CylinderGeometry(tube * 1.12, tube * 1.65, pH, iceBridge ? 7 : 11), 0.24, sp.idx + sd * 9).scale(1, 1, 1.45).translate(sd * Ra, yBot + pH * 0.5, 0));
      }
      const abutG = merged(abutParts); disp.push(abutG); { const foot = mesh(abutG, iceBridge ? iceMat : glassMat ?? rockMat); if (glass) foot.name = 'Glasfuß'; root.add(foot); }

      // (Tatooine: a natural bridge of its own for every course, modelled in Blender. Its underside follows the line the hit test uses, its three
      //  middle pieces are the ones that come down)
      // Ando Prime since 2026-12-29: two towers of ice that lean on a wedge (ring), floes the pressure has jammed upright (sprint)
      const bridge = !glass ? rockArch(td.def.id) : undefined;
      if (bridge) for (const b of bridge) {
        const g = rockGeometryOf({ pos: b.pos.map(v => v * Ra / ARCH_R), nor: b.nor, open: b.open, idx: b.idx }, 'Felsbogen'), c = g.boundingBox!.getCenter(new THREE.Vector3());
        g.translate(-c.x, -c.y, -c.z); g.computeBoundingSphere(); disp.push(g); const m = mesh(g, iceBridge ? iceMat : bridgeMat ?? rockMat); m.name = 'Felsbogen'; m.position.copy(c); root.add(m); pieces.push(m);
      }
      for (let k = 0; k < segs && !bridge; k++) {
        if (glassMat) { const g = glassArch(k, segs, Ra, tube, sp.idx, geometry >= 2); g.computeBoundingBox(); const c = g.boundingBox!.getCenter(new THREE.Vector3()); shift(g, c.clone().negate()); disp.push(g); const m = mesh(g, glassMat); m.name = 'Glasbogen'; m.position.copy(c); root.add(m); pieces.push(m); continue; }
        const rs = iceBridge ? 18 : 10, arc = Math.PI / segs;
        const tg = new THREE.TorusGeometry(Ra, tube, rs, iceBridge ? 13 : 8, arc);
        const cap = (ang: number, dir: number) => { const cg = new THREE.CircleGeometry(tube, rs); cg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-Math.sin(ang) * dir, Math.cos(ang) * dir, 0))); cg.translate(Math.cos(ang) * Ra, Math.sin(ang) * Ra, 0); return cg; };
        const c0 = cap(0, -1), c1 = cap(arc, 1);
        let g = mergeGeometries([tg, c0, c1])!; tg.dispose(); c0.dispose(); c1.dispose(); g.rotateZ((k * Math.PI) / segs);
        if (iceBridge) g = brokenIce(g, k, segs, Ra, tube, sp.idx);
        const p = g.attributes.position as THREE.BufferAttribute;
        if (!iceBridge) for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
          const nn = 0.85 + h2(Math.round(x * 0.7 + k), Math.round(y * 0.7 + z)) * 0.3;
          p.setXYZ(i, x, y * 1.18 + (nn - 1) * 2, z * nn * 1.45);
        }
        g.computeBoundingBox(); const c = g.boundingBox!.getCenter(new THREE.Vector3()); g.translate(-c.x, -c.y, -c.z); g.computeVertexNormals();
        disp.push(g);
        const m = mesh(g, iceBridge ? iceMat : rockMat); m.position.copy(c); root.add(m); pieces.push(m);
      }
      root.updateMatrixWorld(true);
      const falling = (bridge ? [1, 2, 3] : [3, 4, 5]).map(k => pieces[k]);
      const shards = iceBridge ? new IceShards(iceMat) : splitMat ? new IceShards(splitMat) : null; let strain = 0, crumbs = 0; if (shards) { group.add(shards.mesh); disp.push(shards); }
      const fades: { o: Obstacle; m: THREE.Mesh; t: number; done: boolean }[] = [];
      fns.push((_t, rt, pods, dt, frozen, fx) => {
        if (shards) { // (looks only: the ice says that it will give way, see iceBreak.ts)
          const to = sp.state > 0 ? 1 : frozen || rt < 1 ? 0 : strainOf(sp.idx, pods, N, !!td.main.closed); strain = to > strain ? Math.min(to, strain + dt * 0.9) : Math.max(to, strain - dt * 0.25); for (const m of pieces) m.userData.strain = strain;
          if (sp.state < 2 && strain > 0.22) { crumbs += dt * 13 * strain; while (crumbs > 1) { crumbs--; const a = (0.12 + 0.76 * Math.random()) * Math.PI, x = Math.cos(a) * (Ra - tube * 0.9); shards.crumb(s.x + s.rx * x + s.tx * (Math.random() - 0.5) * tube, s.y - 3 + Math.sin(a) * (Ra - tube) * 1.18, s.z + s.rz * x + s.tz * (Math.random() - 0.5) * tube, s.y + s.ramp - x * s.bank, Math.random() * 1000); } }
          shards.update(dt);
        }
        if (sp.state === 0) {
          if (frozen || rt < 1) return;
          if (waits && sp.cue === undefined) return; // (online the host says when, otherwise the rocks would lie elsewhere on every machine)
          let lead: PodState | null = null; for (const p of pods) if (p.path === 0 && p.dead <= 0 && (!lead || p.prog > lead.prog)) lead = p;
          if (!lead && !waits) return;
          if (lead && !waits) {
          let ahead = sp.idx - lead.idx; if (td.main.closed) { if (ahead < -N / 2) ahead += N; if (ahead > N / 2) ahead -= N; }
          if (!((td.main.closed ? lead.lap >= 1 : true) && ahead > 0 && ahead < 70)) return;
          }
          sp.state = 1; fx.push({ type: iceBridge ? 'ice' : 'collapse', x: sp.x, y: sp.y + 20, z: sp.z, strength: 1 });
          const targets: [number, number][] = [[-0.45, -14], [0.38, 4], [-0.02, 22]];
          falling.forEach((m, i) => {
            group.attach(m);
            const [lf, al] = targets[i]; const tx = s.x + s.rx * lf * sp.hw + s.tx * al, tz = s.z + s.rz * lf * sp.hw + s.tz * al;
            const drop = Math.max(1, m.position.y - (s.y + 1.7)); const tf = (3 + Math.sqrt(9 + 68 * drop)) / 34;
            sp.rocks.push({ x: m.position.x, y: m.position.y, z: m.position.z, vx: (tx - m.position.x) / tf, vy: 3, vz: (tz - m.position.z) / tf, r: 2.8, landed: false, hits: 0 });
          });
        } else if (sp.state === 1) {
          let all = true;
          sp.rocks.forEach((r, i) => {
            if (r.landed) return; all = false;
            r.vy -= 34 * dt; r.x += r.vx * dt; r.y += r.vy * dt; r.z += r.vz * dt;
            const m = falling[i]; m.position.set(r.x, r.y, r.z); m.rotation.x += dt * (0.9 + i * 0.4); m.rotation.z += dt * 0.6;
            m.scale.setScalar(Math.max(0.48, m.scale.x - dt * 0.4));
            const qi = nearestOnPath(td.main, r.x, r.z, sp.idx, 40, 40); const q = S[qi];
            const lat = (r.x - q.x) * q.rx + (r.z - q.z) * q.rz; const gy = q.y + q.ramp - Math.max(-q.hw, Math.min(q.hw, lat)) * q.bank;
            if (r.y - r.r * 0.6 <= gy) {
              r.landed = true; r.y = gy + r.r * 0.6; m.position.y = r.y; m.scale.setScalar(0.48);
              const o: Obstacle = { path: 0, idx: qi, lat, r: r.r, kind: 0, x: r.x, y: gy, z: r.z };
              td.obstacles.push(o); const bk = Math.floor(qi / 10); const mm = td.obstaclesByPath[0]; if (!mm.has(bk)) mm.set(bk, []); mm.get(bk)!.push(o);
              if (i !== 1) fades.push({ o, m, t: rt + 11 + i * 4, done: false });
              fx.push({ type: 'dust', x: r.x, y: gy + 1, z: r.z, strength: 1 }); shards?.burst(r.x, gy + 1.2, r.z, sp.idx + i * 31);
            }
          });
          if (all) sp.state = 2;
        }
        for (const f of fades) {
          if (f.done || rt < f.t) continue;
          const sc = f.m.scale.x - dt * 0.16; f.m.position.y -= dt * 0.9;
          if (sc <= 0.06) { f.done = true; f.m.visible = false; f.o.broken = true; f.o.x = 1e9; f.o.z = 1e9; f.o.lat = 1e6; }
          else { f.m.scale.setScalar(sc); if (Math.random() < dt * 6) fx.push({ type: 'dust', x: f.m.position.x, y: f.m.position.y + 1, z: f.m.position.z, strength: 0.5 }); }
        }
      });
    }
  }
  return { update: (t: number, rt: number, pods: PodState[], dt: number, frozen: boolean, wait = false) => { waits = wait; const fx: SetPieceFx[] = []; for (const f of fns) f(t, rt, pods, dt, frozen, fx); return fx; } };
}
