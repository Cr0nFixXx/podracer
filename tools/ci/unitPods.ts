// ===== Unit checks of part 3 (pods) =====
// A file of its own (2026-12-26): two agents work side by side, and both would add their tests at the end of unit.ts. That file calls
// `podTests` once and counts the results. New checks of part 3 belong here, checks of part 2 stay in unit.ts.
import { readdirSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { PILOTS, PODS } from '../../src/game/data';
import { KIND, MAT, MB, fillet, hinge, type Surf } from '../../src/game/forge';
import { M4, PartBuilder, TILE, cyl, foil, lathe, prof, radial, rbox, sphere, torus, tube, tubeCounts, withTess, type MatKey } from '../../src/game/podKit';
import { FIN_BEVEL, FOIL_TAPER, HULL_FILLET, RING_DEPTH, bellyStrip, boxPlan, cablePylon, couplers, flangeProfile, flanges, foilPlan, foilSpan, growPolygon, hullPieces, hullProfile, hullTurns, lineBox, lineCyl, lineFin, lineFoil, lineTube, oldRing, roundNozzle } from '../../src/game/podEngineKit';
import { MID_SEG, assembleHero, assembleRival, podQuality, segFor } from '../../src/game/podAssembly';
import { DARK_ALBEDO, GAIN, TARGET, applyGain, colorGain, farTarget, matchMean, meanColor, surfaceArea } from '../../src/game/podFarColor';
import { NO_KIT } from '../../src/game/podKitParts';
import { gyreHullParts, gyreVane } from '../../src/game/podFoundry';
import { PRESETS, defaultGfx, sanitizeGfx } from '../../src/game/settings';
import { BELLY, DUST_LUM, LUM_W, bellyDust, bellyOf, dustTone, lumOf, raceDustRgb } from '../../src/game/podDust';
import { podMaterialList } from '../../src/game/podMaterialList';
import { segRingTests } from './podsSegRing';
import { ringFlapTests } from './podsRing';
import { ringRoomTests } from './podsRingRoom';
import { ringHwTests } from './podsRingHw';
import { ringBuildTests } from './podsRingBuild';
import { ringServoTests } from './podsRingServo';
import { ringStrutTests } from './podsRingStrut';
import { petalTests } from './podsPetals';
import { exhaustTests } from './podsExhaust';
import { jetTests } from './podsJet';
import { splitTests } from './podsSplit';
import { lampTests } from './podsLamps';
import { lanceTests } from './podsLance';
import { hazeTests } from './podsHaze'; // 3D-3-1: das Hitzeflimmern als Volumen, Zahlen und CPU-Zwilling (podHaze.ts)
import { heatTests } from './podsHeat'; // 3D-3-2: derselbe Shader (render/heat.ts), gegen den CPU-Zwilling gelesen
import { switchTests } from './podsSwitch'; // 3D-3-3b: der Schalter im Grade-Durchgang (HEAT.mode, bind/tick, nur der Block heat)
import { feedTests } from './podsFeed'; // 3D-3-3a: die Speisung des Hitzeflimmerns (hazeFeed, PodJets.update, PodVisual.haze)
import { hullTextures } from '../../src/game/podTextures';
import { BLACKBODY, BLACKBODY_MAX, PETAL_HEAT_MAX, PETAL_TEMP_0, blackbody, petalTemp, type Rgb as HeatRgb } from '../../src/game/podHeat';
import { BURN_TO_SCORCH, HEAT_LIMIT, HIT_BASE, HIT_GAIN, SCRATCH_TO_WEAR, WASH_RATE, WEAR_RATE, newWear, scratchWear, speedK, stepWear, wearLook, type RaceWear } from '../../src/game/podWear';

export interface Bench {
  test(name: string, fn: () => void): void; ok(v: unknown, msg?: string): void; eq(a: unknown, b: unknown, msg?: string): void;
  throws(fn: () => void, re: RegExp): void;
}

/** as on 2026-12-26: saved profiles, online rooms and the order of the garage count on it. New racers go to the end. */
const ORDER = 'aurora brute gasvaro bomquad mavik rattis aldo teemo elana odo cyclone halo manta volt kestrel vanta codex vesper bastion gpt01 silex nautil vortex khepra helix cinder'.split(' ');

/** Vertex contract of a `PartBuilder` geometry since 3B-1 (ADR 0030, stage 2), sorted like `Object.keys(...).sort()`. The far and mid stages (`frozen`) keep position, normal, uv, aLiv (and colour). */
const NEAR_ATTRS = ['aLiv', 'aMask', 'aTint', 'normal', 'position', 'uv'];

/** Vorzeichenbehaftetes Volumen eines indizierten Netzes: positiv, wenn alle Dreiecke nach außen zeigen. */
function volume(g: THREE.BufferGeometry): number {
  const p = g.attributes.position as THREE.BufferAttribute, ix = g.index!;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let v = 0;
  for (let i = 0; i < ix.count; i += 3) {
    a.fromBufferAttribute(p, ix.getX(i)); b.fromBufferAttribute(p, ix.getX(i + 1)); c.fromBufferAttribute(p, ix.getX(i + 2));
    v += a.dot(b.clone().cross(c)) / 6;
  }
  return v;
}
const size = (g: THREE.BufferGeometry) => g.boundingBox!.getSize(new THREE.Vector3());
/** Median von UV-Fläche / Weltfläche über die Dreiecke der Oberseite (Normale +Z, über 2 cm). */
function topUvRatio(g: THREE.BufferGeometry): { n: number; med: number } {
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute, ix = g.index!;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), r: number[] = [];
  for (let i = 0; i < ix.count; i += 3) {
    const [a, b, c] = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)];
    A.fromBufferAttribute(p, a); B.fromBufferAttribute(p, b); C.fromBufferAttribute(p, c);
    const n = B.clone().sub(A).cross(C.clone().sub(A)), area = n.length() / 2;
    if (area < 1e-9 || n.normalize().z < 0.999 || Math.min(A.z, B.z, C.z) < 0.02) continue;
    const ua = Math.abs((uv.getX(b) - uv.getX(a)) * (uv.getY(c) - uv.getY(a)) - (uv.getX(c) - uv.getX(a)) * (uv.getY(b) - uv.getY(a))) / 2;
    r.push(ua / area);
  }
  r.sort((x, y) => x - y);
  return { n: r.length, med: r[r.length >> 1] };
}
/** Rechtecktafel in der XY-Ebene, u = x in Metern, v = y in Metern. */
const flat = (w: number, h: number): Surf => (u, v, o) => { o.set(u * w, v * h, 0); };

export function podTests({ test, ok, eq, throws }: Bench) {
  test('pods: the 26 racers keep their ids and their order', () => {
    eq(PODS.slice(0, ORDER.length).map(p => p.id), ORDER, 'ids:');
  });

  // ---- 3A: Pod-Schmiede ----
  test('pods: forge stays free of browser code (three, never three/webgpu)', () => {
    const dir = 'src/game/forge';
    const files = readdirSync(dir).filter(f => f.endsWith('.ts'));
    ok(files.length >= 4, 'forge files: ' + files.join(','));
    for (const f of files) {
      // Kommentare dürfen die Begriffe nennen, der Code nicht
      const src = readFileSync(`${dir}/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      ok(!/three\/webgpu|from ['"]three\/examples|\bdocument\.|\bwindow\./.test(src), `${f} imports browser code`);
    }
  });

  test('pods: forge box is closed, outward and has the right size', () => {
    const g = new MB(1).use(MAT.steel).box(0.4, 0.2, 0.1, 0.008, 2).build();
    const s = size(g), vol = volume(g);
    ok(Math.abs(s.x - 0.4) < 1e-4 && Math.abs(s.y - 0.2) < 1e-4 && Math.abs(s.z - 0.1) < 1e-4, `bbox ${s.x},${s.y},${s.z}`);
    ok(vol > 0, 'windings point inwards (volume ' + vol + ')');
    ok(Math.abs(vol / (0.4 * 0.2 * 0.1) - 1) < 0.03, 'volume ' + vol);
  });

  test('pods: forge lathe and torus wind outward', () => {
    const cyl = new MB(1).use(MAT.steel).cyl(0.05, -0.1, 0.1, 32, 0.004).build();
    ok(volume(cyl) > 0, 'cylinder volume ' + volume(cyl));
    ok(Math.abs(volume(cyl) / (Math.PI * 0.05 * 0.05 * 0.2) - 1) < 0.05, 'cylinder ' + volume(cyl));
    const tor = new MB(1).use(MAT.steel).torus(0.3, 0.03, 0, 64, 12).build();
    const want = 2 * Math.PI * Math.PI * 0.3 * 0.03 * 0.03;
    ok(volume(tor) > 0 && Math.abs(volume(tor) / want - 1) < 0.06, 'torus ' + volume(tor) + ' vs ' + want);
  });

  test('pods: forge panel has metric uvs and carries edge, cavity, heat and material masks', () => {
    const mb = new MB(1).use(MAT.steel, 0, 0);
    mb.panel(flat(1, 0.5), 0, 1, 0, 1, {
      th: 0.03, bev: 0.007, rad: 0.03, back: true,
      feat: [{ k: 'sink', x0: 0.2, x1: 0.5, y0: 0.2, y1: 0.7, d: 0.004 }, { k: 'louver', x0: 0.6, x1: 0.9, y0: 0.2, y1: 0.8, d: 0.005, n: 5 }],
      heat: () => 1, seed: 0,
    });
    const g = mb.build(), mk = g.attributes.mask as THREE.BufferAttribute;
    const top = topUvRatio(g);
    ok(top.n > 200, 'top triangles ' + top.n);
    ok(Math.abs(top.med - 1) < 0.03, 'uv area / world area = ' + top.med);
    let edge = 0, cav = 0, heat = 0, kind = 0;
    for (let i = 0; i < mk.count; i++) { edge = Math.max(edge, mk.getX(i)); cav = Math.max(cav, mk.getY(i)); heat = Math.max(heat, mk.getZ(i)); kind = Math.max(kind, mk.getW(i)); }
    ok(edge > 0.7, 'edge mask ' + edge);
    ok(cav > 0.3, 'cavity mask ' + cav);
    ok(heat > 0.99, 'heat mask ' + heat);
    ok(Math.abs(kind - KIND.metal / 8) < 0.01, 'material mask ' + kind);
  });

  test('pods: forge tube keeps length and radius, pipe adds bends', () => {
    const t = new MB(1).use(MAT.rubber).tube([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.5, 0, 0), new THREE.Vector3(1, 0, 0)], 0.02, 12).build();
    const s = size(t);
    ok(Math.abs(s.x - 1.0) < 0.03, 'tube length ' + s.x);
    ok(Math.abs(s.y - 0.04) < 0.002 && Math.abs(s.z - 0.04) < 0.002, 'tube width ' + s.y + ',' + s.z);
    ok(volume(t) > 0, 'tube winds inward');
    const pp = new MB(1).use(MAT.steel).pipe([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.4, 0, 0), new THREE.Vector3(0.4, 0.4, 0)], 0.015, 0.08, MAT.brass).build();
    const ps = size(pp);
    ok(ps.x > 0.4 && ps.x < 0.45 && ps.y > 0.4 && ps.y < 0.45, 'pipe bbox ' + ps.x + ',' + ps.y);
  });

  test('pods: forge hinge reports pivot and axes and fits its length', () => {
    const mb = new MB(1);
    const h = hinge(mb, { len: 0.2, open: Math.PI });
    const g = mb.build(), s = size(g);
    ok(s.x >= 0.2 && s.x < 0.215, 'hinge length ' + s.x);
    ok(h.axis.distanceTo(new THREE.Vector3(1, 0, 0)) < 1e-6, 'axis');
    ok(h.leafA.distanceTo(new THREE.Vector3(0, 0, 1)) < 1e-6, 'leaf A');
    ok(h.leafB.distanceTo(new THREE.Vector3(0, 0, -1)) < 1e-6, 'leaf B flat opposite');
    ok(g.boundingBox!.max.z > 0.04 && g.boundingBox!.min.z < -0.04, 'both leaves present');
    const closed = new MB(1);
    hinge(closed, { len: 0.2, open: 0 });
    ok(closed.build().boundingBox!.min.z > -0.02, 'closed hinge keeps both leaves on one side');
    // Das Scharnier folgt der Matrix des Aufrufers
    const moved = new MB(1);
    moved.at(1, 2, 3, 0, 0, 0);
    const hp = hinge(moved, { len: 0.1 });
    ok(hp.pivot.distanceTo(new THREE.Vector3(1, 2, 3)) < 1e-6, 'pivot follows the caller matrix');
  });

  test('pods: forge output is finite, indexed correctly and reproducible', () => {
    const make = () => {
      const mb = new MB(1).use(MAT.titan, 0.2, 0.1);
      mb.panel(flat(0.6, 0.4), 0, 1, 0, 1, { th: 0.02, back: true, feat: [{ k: 'groove', x0: 0.1, x1: 0.9, y0: 0.4, y1: 0.6, d: 0.003, w: 0.01 }] });
      hinge(mb, { len: 0.15 });
      mb.use(MAT.steel).boltRing(0.1, 0, 8, 0.008);
      return mb.build();
    };
    const a = make(), b = make();
    for (const name of ['position', 'normal', 'uv', 'tint', 'mask']) {
      const arr = (a.attributes[name] as THREE.BufferAttribute).array;
      for (let i = 0; i < arr.length; i++) if (!Number.isFinite(arr[i])) throw new Error(`${name}[${i}] is not finite`);
    }
    const n = a.attributes.position.count, ix = a.index!;
    ok(ix.count % 3 === 0 && ix.count > 3000, 'index count ' + ix.count);
    let max = 0;
    for (let i = 0; i < ix.count; i++) max = Math.max(max, ix.getX(i));
    ok(max < n, `index ${max} beyond ${n} vertices`);
    const na = a.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < n; i += 17) ok(Math.abs(Math.hypot(na.getX(i), na.getY(i), na.getZ(i)) - 1) < 1e-3, 'normal length at ' + i);
    eq(Array.from(a.attributes.position.array as Float32Array), Array.from(b.attributes.position.array as Float32Array), 'positions are reproducible');
    eq(Array.from(ix.array), Array.from(b.index!.array), 'indices are reproducible');
  });

  test('pods: 3B-1 vertex contract stage 2: aTint and aMask on every bucket, neutral on old parts, forge values passed through (also mirrored and in brk), a tint alpha of 0 only means "old part"', () => {
    const panelOf = (m: typeof MAT.steel) => { const mb = new MB(1).use(m); mb.panel(flat(0.6, 0.4), 0, 1, 0, 1, { th: 0.03, back: true }); return mb.build(); };
    const bytes = (g: THREE.BufferGeometry, name: string) => Array.from((g.attributes[name] as THREE.BufferAttribute).array as Uint8Array);
    // 1. what the forge delivers (copied before the bridge takes the attributes over)
    const src = panelOf(MAT.copper), nSrc = src.attributes.position.count;
    const tintSrc = bytes(src, 'tint'), maskSrc = bytes(src, 'mask');
    ok(tintSrc.length === nSrc * 4 && maskSrc.length === nSrc * 4, 'the forge delivers tint and mask as RGBA8');
    ok(tintSrc.some((v, i) => i % 4 === 3 && v > 0) && maskSrc.some(v => v > 0), 'the forge part carries real values (roughness, kind)');
    // 2. old part + forge part (moved) + forge part (mirrored, winding flipped) in one bucket
    const pb = new PartBuilder();
    const old = cyl(0.05, 0.05, 0.2, 12), nOld = old.attributes.position.count;
    pb.add('steel', old);
    pb.addForge('steel', src, M4.trs(1, 2, 3, 0.3, 0.2, 0.1), 3);
    pb.addForge('steel', panelOf(MAT.copper), M4.mirrorX());
    const steel = pb.build().get('steel');
    ok(steel, 'bucket merged (null would mean mismatching attributes)');
    eq(Object.keys(steel!.attributes).sort(), NEAR_ATTRS, 'attributes after the merge:');
    for (const name of ['aTint', 'aMask']) {
      const at = steel!.attributes[name] as THREE.BufferAttribute;
      ok(at.array instanceof Uint8Array && at.itemSize === 4 && at.normalized === true, `${name} is RGBA8 and normalised`);
      eq(at.count, steel!.attributes.position.count, `${name} has one entry per vertex:`);
    }
    const tint = bytes(steel!, 'aTint'), mask = bytes(steel!, 'aMask');
    ok(tint.slice(0, nOld * 4).every((v, i) => v === [255, 255, 255, 0][i % 4]), 'old part: aTint is neutral (white, alpha 0 = no forge data)');
    ok(mask.slice(0, nOld * 4).every(v => v === 0), 'old part: aMask is neutral (all 0)');
    const tintWant = tintSrc.map((v, i) => (i % 4 === 3 && v === 0 ? 1 : v));
    eq(tint.slice(nOld * 4, (nOld + nSrc) * 4), tintWant, 'forge part (moved): aTint passed through unchanged:');
    eq(mask.slice(nOld * 4, (nOld + nSrc) * 4), maskSrc, 'forge part (moved): aMask passed through unchanged:');
    eq(tint.slice((nOld + nSrc) * 4), tintWant, 'forge part (mirrored): aTint passed through unchanged:');
    eq(mask.slice((nOld + nSrc) * 4), maskSrc, 'forge part (mirrored): aMask passed through unchanged:');
    let minA = 255; for (let i = nOld * 4 + 3; i < tint.length; i += 4) minA = Math.min(minA, tint[i]);
    ok(minA >= 1, 'forge part: aTint alpha is at least 1, so 0 can only mean old part: ' + minA);
    // 3. a forge part with roughness 0 must not look like an old part
    const dull = panelOf({ c: [1, 1, 1], r: 0, k: 0 }), rawA = bytes(dull, 'tint').filter((_, i) => i % 4 === 3);
    ok(rawA.every(v => v === 0), 'precondition: the forge writes alpha 0 for roughness 0');
    const dullOut = new PartBuilder().addForge('hull', dull).build().get('hull')!;
    ok(bytes(dullOut, 'aTint').filter((_, i) => i % 4 === 3).every(v => v === 1), 'roughness 0 becomes alpha 1 at the bridge');
    // 4. Bruchteile (brk): the same contract, one set per id
    const pbk = new PartBuilder();
    pbk.add('dark', cyl(0.03, 0.03, 0.1, 8)); pbk.brk('fin', () => { pbk.add('dark', cyl(0.03, 0.03, 0.1, 8)); pbk.addForge('dark', panelOf(MAT.graphite)); });
    const main = pbk.build().get('dark')!, br = pbk.buildBreaks();
    eq(Object.keys(main.attributes).sort(), NEAR_ATTRS, 'main set, attributes:');
    eq(br.length, 1, 'one Bruchteil:');
    eq(Object.keys(br[0].parts.get('dark')!.attributes).sort(), NEAR_ATTRS, 'Bruchteil, attributes:');
    ok(bytes(br[0].parts.get('dark')!, 'aMask').some(v => v > 0), 'Bruchteil keeps the forge mask');
    // 5. a geometry that already carries the attributes keeps them (stage 2 passes data through, it never overwrites)
    const pre = cyl(0.04, 0.04, 0.1, 8), nPre = pre.attributes.position.count;
    pre.setAttribute('aTint', new THREE.BufferAttribute(new Uint8Array(nPre * 4).fill(7), 4, true));
    pre.setAttribute('aMask', new THREE.BufferAttribute(new Uint8Array(nPre * 4).fill(9), 4, true));
    const kept = new PartBuilder().add('steel', pre).build().get('steel')!;
    ok(bytes(kept, 'aTint').every(v => v === 7) && bytes(kept, 'aMask').every(v => v === 9), 'preset aTint / aMask are kept');
    // 6. the contract is part of the source: the list of kept attributes and the neutral values
    const kit = readFileSync('src/game/podKit.ts', 'utf8');
    ok(/\['position', 'normal', 'uv', 'aLiv', 'aTint', 'aMask'\]\.includes\(name\)/.test(kit), 'podKit keeps aTint and aMask when it cleans the attributes');
    ok(/NEUTRAL_TINT[^=]*= \[255, 255, 255, 0\]/.test(readFileSync('src/game/forge/bridge.ts', 'utf8')), 'neutral tint is white with alpha 0');
  });

  test('pods: 3B-2a hullMaterial reads the forge masks only where aTint.a is set, the shared opponent material reads neither (WebGPU allows 8 vertex buffers, it already reads 6, both masks would fill all 8)', () => {
    const src = readFileSync('src/game/podMaterials.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const a = src.indexOf('export function hullMaterial('), b = src.indexOf('export function sharedOpponentHullMaterial(');
    ok(a > 0 && b > a, 'both functions are found');
    const hull = src.slice(a, b), shared = src.slice(b, src.indexOf('export function distantExhaust('));
    ok(/attribute\('aTint', 'vec4'\)/.test(hull) && /attribute\('aMask', 'vec4'\)/.test(hull), 'hullMaterial reads aTint and aMask');
    ok(/forgeV = step\(0\.5 \/ 255, fTint\.w\)\.mul\(step\(fMask\.w, 0\.45\)\)/.test(hull), 'forge parts only: aTint.a >= 1/255 and no light kind');
    for (const k of ['fEdge', 'fCav', 'fHot']) ok(new RegExp(`const [^;]*\\b${k} = fMask\\.[xyz]\\.mul\\(forgeV\\)`).test(hull), `${k} is gated by forgeV`);
    ok(/scuffed = smoothstep\([^;]*fEdge/.test(hull) && /hGrime = clamp\([^;]*fCav/.test(hull) && /smoothstep\(0\.08, 0\.32, fHot\)/.test(hull), 'edge wears the paint, cavity darkens it, heat tints it');
    ok(!/aTint|aMask/.test(shared), 'the shared opponent hull material does not read the forge masks');
    const read = new Set([...shared.matchAll(/attribute\('(\w+)'/g)].map(m => m[1]));
    eq([...read].sort(), ['aFlap', 'aFlapPhi'], 'the shared material reads aFlap and aFlapPhi besides position, normal, uv, color:');
    ok(read.size + 4 + 2 <= 8, 'with both masks the shared material would still fit (8 of 8), with no room left: ' + (read.size + 4 + 2));
  });

  test('pods: 3B-2b the shared alloys read the forge masks only where aTint.a is set, and no forge part goes into a shared bucket that does not read them', () => {
    const src = readFileSync('src/game/podMaterials.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const a = src.indexOf('const alloy = ('), b = src.indexOf('const braid = braidNormal()');
    ok(a > 0 && b > a, 'alloy is found');
    const alloy = src.slice(a, b);
    ok(/attribute\('aTint', 'vec4'\)/.test(alloy) && /attribute\('aMask', 'vec4'\)/.test(alloy), 'alloy reads aTint and aMask');
    ok(/forgeV = step\(0\.5 \/ 255, fTint\.w\)\.mul\(step\(fMask\.w, 0\.45\)\)/.test(alloy), 'forge parts only: aTint.a >= 1/255 and no light kind');
    for (const k of ['fEdge', 'fCav', 'fHot']) ok(new RegExp(`\\b${k} = fMask\\.[xyz]\\.mul\\(forgeV\\)`).test(alloy), `${k} is gated by forgeV`);
    ok(/eW = smoothstep\([^;]*fEdge/.test(alloy) && /cavG = clamp\(fCav/.test(alloy), 'the edge wears (eW), the cavity darkens (cavG)');
    for (const s of ['0.08, 0.32', '0.34, 0.52', '0.54, 0.7', '0.7, 0.92']) ok(new RegExp(`smoothstep\\(${s.replace(/\./g, '\\.')}, fHot\\)`).test(alloy), `heat step ${s}`);
    // the old parts keep their exact old formulas, the new terms only multiply by the gated masks
    ok(/roughOld = rough\.mul\(f\.g\)\.add\(oneMinus\(f\.a\)\.mul\(0\.097\)\)/.test(alloy), 'the old roughness formula is untouched');
    ok(/mat\.roughnessNode = mix\(roughOld\.clamp\(0\.13, 0\.97\), roughNew\.clamp\(0\.08, 0\.97\), forgeV\)/.test(alloy), 'old parts take the old clamp, forge parts the new path (only through forgeV)');
    ok(/mat\.aoNode = f\.r\.mul\(oneMinus\(fCav\.mul\(/.test(alloy) && /mat\.metalnessNode = metal\.mul\(f\.b\)\.mul\(oneMinus\(cavG\.mul\(/.test(alloy), 'ao and metalness keep the old factors and multiply by gated terms');
    // vertex buffers: position, normal, uv + what the alloy reads (WebGPU allows 8)
    const read = new Set([...alloy.matchAll(/attribute\('(\w+)'/g)].map(m => m[1]));
    eq([...read].sort(), ['aFinish', 'aMask', 'aTint'], 'the alloy reads aFinish, aMask, aTint besides position, normal, uv:');
    ok(read.size + 3 <= 8, 'vertex buffers of castAlloy / trimAlloy: ' + (read.size + 3) + ' of 8');
    // buckets: a forge part may only go where the material reads the masks (hull: hullMaterial, glow: own material, the rest: alloy). `carbon` and the others do not yet.
    const keys = new Set<string>();
    const dirs = ['src/game', 'src/game/forge'];
    for (const d of dirs) for (const f of readdirSync(d)) if (f.endsWith('.ts')) {
      const t = readFileSync(`${d}/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      for (const m of t.matchAll(/addForge\('(\w+)'/g)) keys.add(m[1]);
      const rm = /const RING_MAT[^=]*=\s*\{([^}]*)\}/.exec(t);
      if (rm) for (const m of rm[1].matchAll(/(\w+):\s*MAT\./g)) keys.add(m[1]);
    }
    ok(keys.size >= 5, 'bucket keys found: ' + [...keys].sort().join(' '));
    const allowed = new Set(['hull', 'glow', 'steel', 'chrome', 'copper', 'dark']);
    const bad = [...keys].filter(k => !allowed.has(k));
    eq(bad, [], 'forge parts in a bucket whose material does not read aMask (make it read them first, 3B-2b left `carbon` for the first forge part there):');
  });

  test('pods: 3B-3 the condition of a pod grows over the race (dust, soot, scratches, burns) and never when it is not driven', () => {
    const run = (sec: number, fps: number, speed: number, thr: number, boost: number, heat: number, w: RaceWear = newWear()) => { for (let i = 0; i < sec * fps; i++) stepWear(w, 1 / fps, speed, thr, boost, heat); return w; };
    const all = (w: RaceWear) => [w.dust, w.soot, w.scratch, w.burn];
    // a fresh pod is as delivered: exactly 0 in the four values and in the four shader inputs
    eq(all(newWear()), [0, 0, 0, 0], 'a new state is 0 in all four:');
    const l0 = wearLook(newWear()); eq([l0.dust, l0.soot, l0.wearAdd, l0.scorchAdd], [0, 0, 0, 0], 'a new state gives exactly 0 to the shader:');
    // standing still (or no speed given, as in the showroom): nothing grows from driving, whatever the throttle
    eq(all(run(600, 30, 0, 1, 0, 0)), [0, 0, 0, 0], 'standing still for 10 min with full throttle: nothing grows:');
    // speed: soft, 0 at rest, 0.5 at 40 m/s, below 1
    ok(speedK(0) === 0 && speedK(-5) === 0 && Math.abs(speedK(40) - 0.5) < 1e-12 && speedK(1e6) < 1, 'speedK: 0 at rest, 0.5 at 40 m/s, always below 1');
    // a race of 5 minutes at 80 m/s with throttle 0.9: a clear film of dust, a little soot, no burn without boost or heat
    const r = run(300, 30, 80, 0.9, 0, 0.3);
    ok(r.dust > 0.65 && r.dust < 0.9, `dust after 5 min of racing: ${r.dust.toFixed(3)} (0.65 .. 0.9)`);
    ok(r.soot > 0.1 && r.soot < 0.35, `soot after 5 min without boost: ${r.soot.toFixed(3)} (0.1 .. 0.35)`);
    eq([r.burn, r.scratch], [0, 0], 'no burn without boost or heat, no scratch without a hit:');
    // boost makes soot and burn: 25 s of boost in the same race
    const b = run(25, 30, 110, 1, 1, 0.4, run(275, 30, 80, 0.9, 0, 0.3));
    ok(b.soot > 0.6 && b.soot < 0.9, `soot with 25 s of boost: ${b.soot.toFixed(3)} (0.6 .. 0.9)`);
    ok(b.burn > 0.15 && b.burn < 0.3, `burn with 25 s of boost: ${b.burn.toFixed(3)} (0.15 .. 0.3)`);
    // heat over the limit soots and burns, heat below it does not
    const cool = run(30, 30, 80, 0.9, 0, HEAT_LIMIT), hot = run(30, 30, 80, 0.9, 0, 1);
    ok(hot.burn > 0.5 && cool.burn === 0, `heat: burn ${hot.burn.toFixed(3)} at the limit +30 %, ${cool.burn} at ${HEAT_LIMIT}`);
    ok(hot.soot > cool.soot + 0.5, 'heat soots');
    // monotone, bounded, no NaN, whatever comes in
    const w = newWear(); let prev = all(w);
    for (let i = 0; i < 4000; i++) {
      stepWear(w, 1 / 60 + (i % 7) * 0.01, (i % 11) * 20, (i % 5) / 4, (i % 13) / 12, (i % 17) / 10);
      if (i % 9 === 0) scratchWear(w, (i % 50));
      const now = all(w);
      ok(now.every((v, k) => v >= prev[k] && v <= 1 && Number.isFinite(v)), `step ${i}: monotone, within 0..1, finite`);
      prev = now;
    }
    // bad clocks change nothing; a long frame counts as 0.1 s
    for (const dt of [0, -1, NaN]) { const q = newWear(); stepWear(q, dt, 80, 1, 1, 1); eq(all(q), [0, 0, 0, 0], `dt ${dt}: no change:`); }
    const long = newWear(), tenth = newWear(); stepWear(long, 5, 80, 1, 1, 1); stepWear(tenth, 0.1, 80, 1, 1, 1); eq(all(long), all(tenth), 'a frame of 5 s counts as 0.1 s:');
    // frame rate: 60 s at 20 fps and at 120 fps end close together
    const f20 = run(60, 20, 80, 0.9, 0.3, 0.8), f120 = run(60, 120, 80, 0.9, 0.3, 0.8);
    ok(all(f20).every((v, k) => Math.abs(v - all(f120)[k]) < 4e-3), `frame rate independent: ${all(f20).map(v => v.toFixed(4))} vs ${all(f120).map(v => v.toFixed(4))}`);
    // scratches: every hit adds its share of what is left, harder hits more, never to 1
    const one = scratchWear(newWear(), 28).scratch, soft = scratchWear(newWear(), 5).scratch, hard = scratchWear(newWear(), 90).scratch;
    ok(Math.abs(one - (HIT_BASE + HIT_GAIN)) < 1e-12 && Math.abs(soft - (HIT_BASE + HIT_GAIN * 0.4)) < 1e-12 && hard === one, `a hit of 28 m/s adds ${one}, a touch ${soft}, a crash the same as 28`);
    const many = newWear(); for (let i = 0; i < 30; i++) scratchWear(many, 40);
    ok(many.scratch > 0.85 && many.scratch < 1, `30 hard hits: ${many.scratch.toFixed(3)} (below 1)`);
    // what the shader gets: Schrammen widen `uWear` by 0.18 at most, Brandspuren add 0.5 at most to `uScorch`, dust and soot go through as they are
    const full = wearLook({ dust: 0.4, soot: 0.6, scratch: 1, burn: 1 });
    eq([full.dust, full.soot, full.wearAdd, full.scorchAdd], [0.4, 0.6, SCRATCH_TO_WEAR, BURN_TO_SCORCH], 'wearLook:');
    ok(SCRATCH_TO_WEAR === 0.18 && BURN_TO_SCORCH === 0.5 && WEAR_RATE.dust === 1 / 130, 'the rates of this step: 0.18, 0.5, 1/130');
  });

  test('pods: 3B-3 hullMaterial reads dust and soot as exact zeros on a new pod, the model grows them only when driven, a hit scratches', () => {
    const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const mat = strip(readFileSync('src/game/podMaterials.ts', 'utf8'));
    const a = mat.indexOf('export function hullMaterial('), b = mat.indexOf('export function sharedOpponentHullMaterial(');
    ok(a > 0 && b > a, 'hullMaterial is found');
    const hull = mat.slice(a, b);
    ok(/uDust: uniform\(0\), uSoot: uniform\(0\), uDustCol: uniform\(new THREE\.Color\(/.test(hull), 'a new hull starts with dust 0 and soot 0');
    ok(/uDust: \{ value: number \}; uSoot: \{ value: number \}; uDustCol: \{ value: THREE\.Color \}/.test(mat), 'HullU names the three');
    ok(/const dustK = clamp\(dustHere\.mul\([^;]*\), 0\.0, 0\.92\)\.mul\(oneMinus\(hBare\)\)/.test(hull), 'dust: scaled by the dust of this face (3B-4b, uDust inside), clamped, wiped by bare metal');
    ok(/const sootK = clamp\(u\.uSoot\.mul\(ssInv\(0\.5, 0\.0, a\)\)[^;]*, 0\.0, 0\.94\)\.mul\(oneMinus\(hBare\)\)/.test(hull), 'soot: scaled by uSoot, only behind the nozzle (a small), wiped by bare metal');
    ok(/col = mix\(col, u\.uDustCol\.mul\([^;]*\), dustK\.mul\(0\.72\)\)/.test(hull) && /col = mix\(col, vec3\(0\.017, 0\.015, 0\.014\), sootK\.mul\(0\.9\)\)/.test(hull), 'colour: dust and soot are mixed in by their factor (0 = the old colour)');
    ok(/\.add\(dustK\.mul\(0\.34\)\)\.add\(sootK\.mul\(0\.26\)\)/.test(hull), 'roughness: dust and soot are matte');
    ok(/\.mul\(oneMinus\(dustK\.mul\(0\.55\)\)\)\.mul\(oneMinus\(sootK\.mul\(0\.6\)\)\)/.test(hull), 'metalness: dust and soot cover the metal');
    ok(/mat\.clearcoatNode = [^;]*\.mul\(oneMinus\(dustK\.mul\(0\.85\)\)\)\.mul\(oneMinus\(sootK\)\);/.test(hull), 'clear coat: dust and soot cover it');
    // no new texture and no new vertex buffer: 3 textures, aLiv + the two forge masks (+ position, normal, uv = 6 of 8)
    eq((hull.match(/\btexture\(/g) || []).length, 3, 'textures read by hullMaterial (mask, decal, normal):');
    eq([...new Set([...hull.matchAll(/attribute\('(\w+)'/g)].map(m => m[1]))].sort(), ['aLiv', 'aMask', 'aTint'], 'vertex attributes read by hullMaterial:');
    // the shared opponent material reads the dust of the FIELD since 3B-3c (`podFleetWear`, one uniform, no buffer), never the hero's own uniforms and never soot
    const oppSrc = mat.slice(b, mat.indexOf('export function distantExhaust'));
    ok(!/\buDust\b|\buSoot\b/.test(oppSrc.replace(/podFleetWear\.uDust(Col)?/g, '')), 'the shared opponent hull reads only podFleetWear, not the hero\'s uDust or uSoot');
    // podModel: grows only with a velocity, a hit scratches, the inputs add to the old terms
    const mod = strip(readFileSync('src/game/podModel.ts', 'utf8'));
    ok(/const vel = driver\?\.vel;\s*if \(vel\) stepWear\(wear, dtF, Math\.hypot\(vel\.x, vel\.z\), throttle, boost, heat, COAT\.wet\.value\);/.test(mod), 'the condition only grows when the driver gives a velocity (not in the showroom)');
    ok(/const hitMark = \([^)]*\) => \{\s*scratchWear\(wear, strength\);/.test(mod), 'a hit scratches the whole hull first');
    ok(/uL\.uWear\.value = 0\.28 \+ \(1 - dmgL\) \* 0\.35 \+ look\.wearAdd;/.test(mod) && /uR\.uWear\.value = 0\.28 \+ \(1 - dmgR\) \* 0\.35 \+ look\.wearAdd;/.test(mod) && /uC\.uWear\.value = 0\.28 \+ \(1 - Math\.min\(dmgL, dmgR\)\) \* 0\.3 \+ look\.wearAdd;/.test(mod), 'Schrammen widen uWear on all three hulls, the damage terms are as before');
    ok(/uL\.uScorch\.value = Math\.min\(1, \(1 - dmgL\) \* 1\.1 \+ Math\.max\(0, heat - 0\.75\) \* 0\.8 \+ look\.scorchAdd\)/.test(mod) && /uC\.uScorch\.value = Math\.min\(0\.6, \(1 - Math\.min\(dmgL, dmgR\)\) \* 0\.6 \+ look\.scorchAdd \* 0\.5\)/.test(mod), 'Brandspuren add to uScorch, the old terms and caps are as before');
    ok(/uL\.uDust\.value = uR\.uDust\.value = uC\.uDust\.value = look\.dust; uL\.uSoot\.value = uR\.uSoot\.value = uC\.uSoot\.value = look\.soot;/.test(mod), 'dust and soot go to all three hulls');
    ok(/hitMark, clearMarks, wear, dispose \}/.test(mod) && /wear\?: RaceWear/.test(readFileSync('src/game/podModel.ts', 'utf8')), 'the hero model hands out its condition (`wear`)');
    ok(!/\bvel\b/.test(strip(readFileSync('src/game/showroom.ts', 'utf8'))), 'the showroom gives no velocity, so its pod stays as delivered');
    // podWear is pure: no three.js, so the Node bundles may take it
    const pw = readFileSync('src/game/podWear.ts', 'utf8');
    ok(!/from\s+['"]three/.test(pw) && !/\bimport\b/.test(strip(pw)), 'podWear.ts imports nothing');
  });

  test('pods: 3B-3b/3c the alloys wear: the hero has its own set with its own uniforms, the shared set of the rivals reads the uniforms of the field', () => {
    const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const mat = strip(readFileSync('src/game/podMaterials.ts', 'utf8'));
    ok(/export function sharedPodMaterials\(texSize: number, perPod = false\): MaterialSet \{/.test(mat), 'sharedPodMaterials takes perPod, off by default');
    ok(/const hit = perPod \? undefined : sharedCache\.get\(texSize\); if \(hit\) return hit;/.test(mat), 'a per-pod set never comes out of the cache');
    ok(/const wearU = perPod \? \{ uDust: uniform\(0\), uSoot: uniform\(0\), uDustCol: uniform\(new THREE\.Color\('#8a7d68'\)\) \} : podFleetWear;/.test(mat), 'a per-pod set has its own uniforms (both start at 0), the shared set reads the field\'s');
    ok(/export const ALLOY_KEYS = \['chrome', 'steel', 'dark', 'copper', 'castAlloy', 'trimAlloy'\] as const;/.test(mat), 'the six alloy keys');
    const a = mat.indexOf('const alloy = ('), c = mat.indexOf('if (perPod) {', a), b = mat.indexOf('const braid = braidNormal()');
    ok(a > 0 && c > a && b > c, 'alloy and the per-pod branch are found');
    const alloy = mat.slice(a, c), branch = mat.slice(c, b);
    // every term that reads wearU stands in ONE block at the end of the alloy, nothing of it before: the lines of the forge masks (3B-2b) stay as they were
    const g = alloy.indexOf('const wipe = oneMinus(eW.mul(0.8));');
    ok(g > 0, 'the wear block exists');
    const e = alloy.indexOf('return mat;', g);
    ok(e > g, 'the wear block ends the alloy');
    const block = alloy.slice(g, e), rest = alloy.slice(0, g);
    ok(!/wearU|uDust|uSoot|uDustCol|dustK|sootK/.test(rest), 'no dust or soot term before the block');
    ok(/const wipe = oneMinus\(eW\.mul\(0\.8\)\);/.test(block), 'a worn edge wipes the film');
    ok(/const dustU = bellyDustNode\(wearU\.uDust\);/.test(block), 'dust: both sets read the belly term, the hero\'s own (3B-4b-2) and the shared set of the rivals (3B-4b-3)');
    ok(/const dustK = clamp\(dustU\.mul\(oneMinus\(f\.a\)\.mul\(0\.45\)\.add\(0\.4\)\.add\(fCav\.mul\(0\.35\)\)\), 0\.0, 0\.92\)\.mul\(wipe\);/.test(block), 'dust: dustU, oxidation cloud and forge cavity, clamped, wiped');
    ok(/const sootK = clamp\(wearU\.uSoot\.mul\(fCav\.mul\(0\.85\)\.add\(0\.3\)\), 0\.0, 0\.9\)\.mul\(wipe\);/.test(block), 'soot: uSoot, thickest in the cavity, clamped, wiped');
    ok(/const dusty = mix\(col, wearU\.uDustCol\.mul\(dot\(col, vec3\(0\.3, 0\.55, 0\.15\)\)\.mul\(0\.5\)\.add\(0\.62\)\), dustK\.mul\(0\.72\)\);/.test(block) && /mat\.colorNode = mix\(dusty, vec3\(0\.017, 0\.015, 0\.014\), sootK\.mul\(0\.9\)\);/.test(block), 'colour: the dust of the hull, then the soot of the hull');
    ok(/mat\.roughnessNode = min\(\(mat\.roughnessNode as N\)\.add\(dustK\.mul\(0\.34\)\)\.add\(sootK\.mul\(0\.26\)\), float\(0\.97\)\);/.test(block), 'dust and soot dull the surface (the old value stays below 0.97, so 0 changes nothing)');
    ok(/mat\.metalnessNode = \(mat\.metalnessNode as N\)\.mul\(oneMinus\(dustK\.mul\(0\.55\)\)\)\.mul\(oneMinus\(sootK\.mul\(0\.6\)\)\);/.test(block), 'dust and soot take metalness');
    ok(!/texture\(|attribute\(/.test(block), 'no new texture, no new vertex buffer');
    // the per-pod branch: the shared set with the six alloys replaced, each carries the uniforms, none is marked shared (it is disposed with its pod)
    for (const k of ['chrome', 'steel', 'dark', 'copper']) ok(new RegExp(`${k}: alloy\\(${k}\\)`).test(branch), `per-pod ${k}`);
    ok(/castAlloy: alloy\(steel, dark\)/.test(branch) && /trimAlloy: alloy\(copper, chrome\)/.test(branch), 'per-pod cast and trim alloy');
    ok(/for \(const mat of Object\.values\(mine\)\) mat!\.userData\.wearU = wearU;/.test(branch), 'each own alloy carries the uniforms');
    ok(/return \{ \.\.\.sharedPodMaterials\(texSize\), \.\.\.mine \} as MaterialSet;/.test(branch), 'the own alloys win over the shared ones, everything else stays shared');
    ok(!/userData\.shared/.test(branch), 'an own alloy is not marked shared');
    // podModel: the hero asks for its own set, owns and disposes it, feeds it the same numbers as the hull; nobody else asks
    const mod = strip(readFileSync('src/game/podModel.ts', 'utf8'));
    ok(/sharedPodMaterials\(texSize, !isOpponent\)/.test(mod), 'the hero asks for its own alloys, a rival for the shared set');
    ok(/const alloyU = shared\.steel\.userData\.wearU as AlloyU;\s*for \(const k of ALLOY_KEYS\) own\.push\(shared\[k\]\);/.test(mod), 'the six own alloys are disposed with the pod');
    ok(/alloyU\.uDust\.value = look\.dust; alloyU\.uSoot\.value = look\.soot;/.test(mod), 'the forge hardware gets the dust and soot of the hull');
    const users: string[] = [];
    const scan = (dir: string) => { for (const e of readdirSync(dir, { withFileTypes: true })) { const p = `${dir}/${e.name}`; if (e.isDirectory()) scan(p); else if (/\.tsx?$/.test(e.name) && p !== 'src/game/podMaterials.ts' && /sharedPodMaterials\(/.test(strip(readFileSync(p, 'utf8')))) users.push(p); } };
    scan('src');
    // (3B-6a: plus the CI list `podMaterialList.ts`, which builds one set with stand-in textures so that `shaderlimits.ts` can count what it binds; the game never imports it)
    eq(users, ['src/game/podMaterialList.ts', 'src/game/podModel.ts'], 'only podModel (and the CI list podMaterialList) builds the pod materials:');
    const importers = readdirSync('src/game').filter((f) => /\.ts$/.test(f) && /podMaterialList/.test(strip(readFileSync(`src/game/${f}`, 'utf8')))).sort();
    eq(importers, ['podMaterialList.ts'], 'no game module imports the CI list podMaterialList:');
  });

  test('pods: 3B-3c the rivals wear the dust of the field: near hull, shared alloys, far and mid hull read one uniform set, nothing else changes', () => {
    const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const mat = strip(readFileSync('src/game/podMaterials.ts', 'utf8'));
    ok(/export const podFleetWear = \{ uDust: uniform\(0\), uSoot: uniform\(0\), uDustCol: uniform\(new THREE\.Color\('#8a7d68'\)\) \};/.test(mat), 'one uniform set for the whole field, dust and soot start at 0');
    // near hull of a rival
    const a = mat.indexOf('export function sharedOpponentHullMaterial('), b = mat.indexOf('export function sharedOpponentFarHullMaterial(');
    ok(a > 0 && b > a, 'near and far rival hull are found');
    const near = mat.slice(a, b);
    const dust = near.indexOf('const dustK = clamp(bellyDustNode(podFleetWear.uDust).mul(hMask.a.mul(0.6).add(0.4)), 0.0, 0.92);');
    const mixc = near.indexOf('col = mix(col, podFleetWear.uDustCol.mul(dot(col, vec3(0.3, 0.55, 0.15)).mul(0.5).add(0.62)), dustK.mul(0.72));');
    const scorch = near.indexOf('col = mix(col, vec3(0.02, 0.018, 0.016), hScorch);'), paint = near.indexOf('const paint = col.mul(hMask.r.mul(0.96).add(0.04));');
    ok(scorch > 0 && dust > scorch && mixc > dust && paint > mixc, 'near hull: the dust film lies on the scorched paint and under the mask of the panels');
    ok(/\.add\(hScorch\.mul\(0\.42\)\)\.add\(dustK\.mul\(0\.34\)\), 0\.14, 1\.0\);/.test(near), 'near hull: dust dulls the gloss (the clamp is the old one)');
    ok(/\.mul\(oneMinus\(hScorch\.mul\(0\.7\)\)\)\.mul\(oneMinus\(dustK\.mul\(0\.55\)\)\);/.test(near), 'near hull: dust takes metalness');
    ok(!/uSoot|uDustCol\.value/.test(near), 'near hull: no soot term, a rival has no place along the engine');
    eq((near.match(/attribute\(/g) ?? []).length, 2, 'near hull: no new vertex buffer (aFlap, aFlapPhi), the shared rival hull stays at 6 of 8:');
    ok(!/texture\(tex\.[a-z]+/.test(near.slice(dust, mixc + 200)), 'near hull: the dust term reads no texture of its own');
    // far and mid hull
    const c = mat.indexOf('let oppFlameCache');
    ok(c > b, 'the far hull function is found');
    const far = mat.slice(b, c);
    ok(/new THREE\.MeshStandardNodeMaterial\(\{ metalness: 0\.48, roughness: 0\.60 \}\)/.test(far), 'far hull: metalness 0.48 and, since 3B-6d, roughness 0.60 (was 0.34)');
    ok(!/vertexColors/.test(far) && /const vc = vertexColor\(\)\.rgb\.mul\(FAR_ALBEDO\);/.test(far) && (far.match(/vertexColor\(/g) || []).length === 1, 'far hull: the vertex colour is read once, with the albedo gain of 3B-6d, by the colour node (the flag would multiply it a second time)');
    ok(/const dustK = clamp\(bellyDustNode\(podFleetWear\.uDust\)\.mul\(0\.7\), 0\.0, 0\.92\);/.test(far), 'far hull: the belly term of the near stage times the mean of its mask factor (0.6 * 0.5 + 0.4), flat over the hull');
    ok(/mat\.colorNode = mix\(vc, podFleetWear\.uDustCol\.mul\(dot\(vc, vec3\(0\.3, 0\.55, 0\.15\)\)\.mul\(0\.5\)\.add\(0\.62\)\), dustK\.mul\(0\.72\)\);/.test(far), 'far hull: the colour of the near stage');
    ok(/mat\.roughnessNode = materialRoughness\.add\(dustK\.mul\(0\.34\)\);/.test(far) && /mat\.metalnessNode = materialMetalness\.mul\(oneMinus\(dustK\.mul\(0\.55\)\)\);/.test(far), 'far hull: roughness and metal of the near stage, on the material\'s own numbers (0 changes nothing)');
    ok(!/texture\(|attribute\(|uSoot/.test(far) && /mat\.userData\.shared = true;/.test(far), 'far hull: no texture, no soot, one shared instance');
    // the shared alloys of the rivals read the same set
    ok(/const wearU = perPod \? \{[^}]*\} : podFleetWear;/.test(mat), 'alloys: the shared set (no perPod) reads the field');
    // podModel: far AND mid stage use the new hull, the hero drives the value and starts a race clean, nobody else writes it
    const mod = strip(readFileSync('src/game/podModel.ts', 'utf8'));
    ok(/new THREE\.Mesh\(A\.far\.hull, getOppFarHull\(\)\)/.test(mod) && /new THREE\.Mesh\(A\.mid!\.hull, getOppFarHull\(\)\)/.test(mod), 'far and mid stage take the same far hull');
    ok(/sharedOppFarHull = sharedOpponentFarHullMaterial\(\)/.test(mod) && !/new THREE\.MeshStandardMaterial\(\{ vertexColors: true, metalness: 0\.48/.test(mod), 'the far hull is the new one, the plain material is gone');
    ok(/if \(!isOpponent\) podFleetWear\.uDust\.value = 0;/.test(mod), 'a new hero starts the field clean');
    const wl = mod.indexOf('wearLook(wear, look);'), fl = mod.indexOf('if (vel) podFleetWear.uDust.value = look.dust;');
    ok(wl > 0 && fl > wl, 'only a driven hero sets the field\'s dust, from the same look as its hull');
    const writers: string[] = [];
    const scan = (dir: string) => { for (const e of readdirSync(dir, { withFileTypes: true })) { const p = `${dir}/${e.name}`; if (e.isDirectory()) scan(p); else if (/\.tsx?$/.test(e.name) && /podFleetWear\.uSoot\.value\s*=|podFleetWear\.uDustCol\.value\s*=[^=]/.test(strip(readFileSync(p, 'utf8')))) writers.push(p); } };
    scan('src');
    eq(writers, [], 'nobody writes the field\'s soot, and nobody replaces the colour value (3B-4 only copies into it, from podModel):');
    const dustWriters: string[] = [];
    const scan2 = (dir: string) => { for (const e of readdirSync(dir, { withFileTypes: true })) { const p = `${dir}/${e.name}`; if (e.isDirectory()) scan2(p); else if (/\.tsx?$/.test(e.name) && /podFleetWear\.uDust\.value\s*=/.test(strip(readFileSync(p, 'utf8')))) dustWriters.push(p); } };
    scan2('src');
    eq(dustWriters, ['src/game/podModel.ts'], 'only podModel writes the dust of the field:');
  });

  test('pods: 3B-4c rain washes the race dust off (a wet hull collects none), soot, scratches and burns stay, a dry hull is the old state bit for bit', () => {
    const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const all = (w: RaceWear) => [w.dust, w.soot, w.scratch, w.burn];
    const run = (sec: number, fps: number, speed: number, thr: number, boost: number, heat: number, wet: number | undefined, w: RaceWear = newWear()) => { for (let i = 0; i < sec * fps; i++) (wet === undefined ? stepWear(w, 1 / fps, speed, thr, boost, heat) : stepWear(w, 1 / fps, speed, thr, boost, heat, wet)); return w; };
    ok(WASH_RATE === 1 / 28, 'the wash rate of this step: 1/28 per second at full rain');
    // dry = the old state, bit for bit: no argument, wet 0, and the closed form of the old growth step
    let seed = 777; const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const a = newWear(), b = newWear(); let same = 0;
    for (let i = 0; i < 3000; i++) { const dt = 1 / 60 + rnd() * 0.02, sp = rnd() * 140, th = rnd(), bo = rnd() < 0.2 ? 1 : 0, he = rnd() * 1.2; stepWear(a, dt, sp, th, bo, he); stepWear(b, dt, sp, th, bo, he, 0); if (all(a).every((v, k) => v === all(b)[k])) same++; }
    eq(same, 3000, 'wet omitted and wet 0 give the same four values in 3000 steps, to the bit:');
    for (const [d0, sp, dt] of [[0, 80, 1 / 60], [0.3, 40, 0.05], [0.9, 140, 0.1], [0.5, 0, 0.02]] as const) {
      const w = newWear(); w.dust = d0; stepWear(w, dt, sp, 0.5, 0, 0);
      const d = dt < 0.1 ? dt : 0.1; eq(w.dust, d0 + (1 - d0) * d * speedK(sp) * WEAR_RATE.dust, `dry step ${d0} / ${sp} m/s is the old closed form:`);
    }
    // standing in rain: the dust falls exponentially, never below 0, never up
    const w0 = newWear(); w0.dust = 0.8;
    const r28 = run(28, 60, 0, 0, 0, 0, 1, { ...w0 }), r120 = run(120, 60, 0, 0, 0, 0, 1, { ...w0 });
    ok(Math.abs(r28.dust - 0.8 * Math.exp(-1)) < 2e-3, `28 s of full rain: ${r28.dust.toFixed(4)} (0.8 / e = ${(0.8 * Math.exp(-1)).toFixed(4)})`);
    ok(r120.dust > 0 && r120.dust < 0.015, `120 s of full rain: ${r120.dust.toFixed(5)} (almost off, not below 0)`);
    const r28h = run(28, 60, 0, 0, 0, 0, 0.5, { ...w0 });
    ok(Math.abs(r28h.dust - 0.8 * Math.exp(-0.5)) < 2e-3, `28 s of half rain washes at half the rate: ${r28h.dust.toFixed(4)} (0.8 / sqrt(e) = ${(0.8 * Math.exp(-0.5)).toFixed(4)})`);
    let prev = 0.8, mono = true; const m = { ...w0 }; for (let i = 0; i < 6000; i++) { stepWear(m, 1 / 30, 0, 0, 0, 0, 1); if (!(m.dust <= prev && m.dust >= 0)) mono = false; prev = m.dust; }
    ok(mono, 'in rain the dust only falls and stays at or above 0');
    // driving in rain: a wet hull collects no dust (from 0 it stays exactly 0), half rain is in between
    eq(run(120, 30, 80, 1, 0, 0, 1).dust, 0, 'driving 2 min in full rain from a clean hull: still exactly 0:');
    const dry = run(60, 30, 80, 0.9, 0, 0.3, 0).dust, half = run(60, 30, 80, 0.9, 0, 0.3, 0.5).dust, full = run(60, 30, 80, 0.9, 0, 0.3, 1).dust;
    ok(dry > half && half > full && full === 0, `60 s at 80 m/s: dry ${dry.toFixed(3)} > half rain ${half.toFixed(3)} > full rain ${full}`);
    const wash = run(60, 30, 80, 0.9, 0, 0.3, 1, { ...w0 });
    ok(wash.dust < 0.8 * Math.exp(-60 / 28) + 2e-3 && wash.dust > 0, `a dusty pod driven 60 s in full rain: ${wash.dust.toFixed(4)}`);
    // only dust: soot, scratches and burns do not care about the rain
    const sa = run(90, 30, 100, 1, 1, 0.9, 0), sb = run(90, 30, 100, 1, 1, 0.9, 1);
    eq([sa.soot, sa.scratch, sa.burn], [sb.soot, sb.scratch, sb.burn], 'soot, scratches and burns are the same wet or dry:');
    // bad values: NaN and below 0 are dry, above 1 is full rain; a long frame counts as 0.1 s; the frame rate does not matter
    const at = (wet: number) => run(20, 30, 60, 1, 0, 0, wet, { ...w0 }).dust;
    ok(at(Number.NaN) === at(0) && at(-4) === at(0) && at(9) === at(1), 'wet: NaN and below 0 count as 0, above 1 as 1');
    const lg = { ...w0 }, tn = { ...w0 }; stepWear(lg, 5, 60, 1, 0, 0, 1); stepWear(tn, 0.1, 60, 1, 0, 0, 1); eq(all(lg), all(tn), 'a frame of 5 s counts as 0.1 s in the rain too:');
    const f20 = run(60, 20, 60, 0.9, 0, 0.3, 0.7, { ...w0 }).dust, f120 = run(60, 120, 60, 0.9, 0, 0.3, 0.7, { ...w0 }).dust;
    ok(Math.abs(f20 - f120) < 4e-3, `frame rate independent in the rain: ${f20.toFixed(4)} vs ${f120.toFixed(4)}`);
    // wiring
    ok(!/^\s*import\s/m.test(readFileSync('src/game/podWear.ts', 'utf8')), 'podWear.ts stays pure: no import');
    const mod = strip(readFileSync('src/game/podModel.ts', 'utf8'));
    ok(/import \{ COAT, raceDust \} from '\.\/render\/coat';/.test(mod), 'podModel reads COAT');
    eq((mod.match(/COAT\.wet\.value/g) ?? []).length, 1, 'podModel reads COAT.wet once, as the seventh argument of stepWear:');
    const har = strip(readFileSync('tools/harness/pods.ts', 'utf8'));
    ok(/COAT\.wet\.value = 1;[\s\S]*pod\.update\([^;]*rainDriver\);\s*COAT\.wet\.value = 0;/.test(har), 'the harness rains only while it steps the pod, and dries the coat before the picture');
  });

  test('pods: 3B-4 the race dust has the colour of the world (and of the storm): a pure tone inside a band of brightness, one setter, five readers, one call per world', () => {
    const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const rgb = (hex: string) => { const c = new THREE.Color(hex); return { r: c.r, g: c.g, b: c.b }; };
    const near = (a: number, b: number, e = 1e-9) => Math.abs(a - b) <= e;
    const out = { r: 0, g: 0, b: 0 };
    // the old fixed colour lies inside the band: a world that says nothing changes nothing, exactly
    const old = rgb('#8a7d68');
    ok(lumOf(old) > DUST_LUM.min && lumOf(old) < DUST_LUM.max, 'the old fixed dust colour lies inside the band');
    dustTone(old, out);
    ok(out.r === old.r && out.g === old.g && out.b === old.b, 'a colour inside the band is copied exactly');
    // frost and ash are brought to the edge of the band, the hue (ratio of the channels) stays
    for (const [hex, edge] of [['#e8f0f8', DUST_LUM.max], ['#fafafa', DUST_LUM.max], ['#2a2220', DUST_LUM.min], ['#0a0a0a', DUST_LUM.min]] as const) {
      const c = rgb(hex); dustTone(c, out);
      ok(near(lumOf(out), edge), `${hex} is brought to the edge of the band (${lumOf(out).toFixed(4)})`);
      ok(near(out.r * c.g, out.g * c.r) && near(out.b * c.g, out.g * c.b), `${hex} keeps its hue`);
    }
    dustTone({ r: 0, g: 0, b: 0 }, out);
    ok(out.r === DUST_LUM.min && out.g === DUST_LUM.min && out.b === DUST_LUM.min, 'black becomes a neutral grey of the low edge (no NaN, no divide by 0)');
    let seed = 12345, bad = 0; const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 500; i++) { dustTone({ r: rnd() * 1.2, g: rnd(), b: rnd() * 0.8 }, out); const l = lumOf(out); if (!(l >= DUST_LUM.min - 1e-9 && l <= DUST_LUM.max + 1e-9 && Number.isFinite(out.r + out.g + out.b))) bad++; }
    eq(bad, 0, '500 random colours end inside the band, finite:');
    // the storm: from the world's tone (0) to the storm's tone (1), clamped, NaN = 0
    const world = rgb('#c2a878'), storm = rgb('#3a302c'), tw = dustTone(world, { r: 0, g: 0, b: 0 }), ts = dustTone(storm, { r: 0, g: 0, b: 0 });
    const at = (a: number) => ({ ...raceDustRgb(world, storm, a, { r: 0, g: 0, b: 0 }) });
    const same = (a: { r: number; g: number; b: number }, b: { r: number; g: number; b: number }) => near(a.r, b.r, 1e-12) && near(a.g, b.g, 1e-12) && near(a.b, b.b, 1e-12);
    ok(same(at(0), tw), 'no storm: the tone of the world');
    ok(same(at(1), ts), 'a full storm: the tone of the storm');
    ok(same(at(0.5), { r: (tw.r + ts.r) / 2, g: (tw.g + ts.g) / 2, b: (tw.b + ts.b) / 2 }), 'half a storm: the middle');
    ok(same(at(7), ts) && same(at(-3), tw) && same(at(Number.NaN), tw), 'above 1 counts as 1, below 0 and NaN as 0');
    ok(lumOf(at(0.25)) < lumOf(at(0)) && lumOf(at(0.75)) < lumOf(at(0.25)), 'a dark storm darkens the dust step by step');
    // wiring
    ok(!/^\s*import\s/m.test(readFileSync('src/game/podDust.ts', 'utf8')), 'podDust.ts is pure: no import');
    ok(LUM_W.r === 0.3 && LUM_W.g === 0.55 && LUM_W.b === 0.15 && /dot\(col, vec3\(0\.3, 0\.55, 0\.15\)\)/.test(strip(readFileSync('src/game/podMaterials.ts', 'utf8'))), 'the brightness weights are the ones the hull shaders read');
    const coat = strip(readFileSync('src/game/render/coat.ts', 'utf8'));
    ok(/export const WORLD_DUST = new THREE\.Color\('#8a7d68'\);/.test(coat), 'the world dust starts as the old colour');
    ok(/export function setWorldDust\(hex: string\) \{ WORLD_DUST\.set\(hex\); \}/.test(coat), 'one setter');
    ok(/export function raceDust\(out: THREE\.Color\): THREE\.Color \{ raceDustRgb\(WORLD_DUST, COAT\.colour\.value, COAT\.dust\.value, out\); return out; \}/.test(coat), 'the pod colour comes from the world and the storm (COAT)');
    const mod = strip(readFileSync('src/game/podModel.ts', 'utf8'));
    ok(/raceDust\(dustTint\); uL\.uDustCol\.value\.copy\(dustTint\); uR\.uDustCol\.value\.copy\(dustTint\); uC\.uDustCol\.value\.copy\(dustTint\); alloyU\.uDustCol\.value\.copy\(dustTint\); if \(vel\) podFleetWear\.uDustCol\.value\.copy\(dustTint\);/.test(mod), 'three hulls, six own alloys and (driven hero only) the field get the colour');
    eq((mod.match(/uDustCol\.value/g) ?? []).length, 5, 'five writes of the colour in podModel, no more:');
    ok(mod.indexOf('wearLook(wear, look);') > 0 && mod.indexOf('wearLook(wear, look);') < mod.indexOf('raceDust(dustTint);'), 'the colour is written in `update`, after the look of this frame');
    const colWriters: string[] = [];
    const scan = (dir: string) => { for (const e of readdirSync(dir, { withFileTypes: true })) { const p = `${dir}/${e.name}`; if (e.isDirectory()) scan(p); else if (/\.tsx?$/.test(e.name) && /uDustCol\.value/.test(strip(readFileSync(p, 'utf8')))) colWriters.push(p); } };
    scan('src');
    eq(colWriters, ['src/game/podModel.ts'], 'only podModel writes a dust colour:');
    const game = strip(readFileSync('src/game/Game.ts', 'utf8'));
    eq((game.match(/setWorldDust\(/g) ?? []).length, 1, 'Game calls setWorldDust exactly once:');
    ok(/import \{ Coat, COAT, setWorldDust \} from '\.\/render\/coat';/.test(game), 'Game imports the setter');
    ok(/this\.dustBase\.set\(theme\.palette\.ground\[1\]\); this\.dustCol\.copy\(this\.dustBase\);\s*setWorldDust\(theme\.palette\.ground\[1\]\);/.test(game), 'once per world, from the ground colour, where the world is built (not per frame)');
    const har = strip(readFileSync('tools/harness/pods.ts', 'utf8'));
    eq((har.match(/setWorldDust\(o\.worldDust \?\? WORLD_DUST_DEFAULT\)/g) ?? []).length, 3, 'the harness resets the world colour in `show`, `chase1` and `lodView` every time:');
    const c1 = har.slice(har.indexOf('win.chase1 = '));
    ok(c1.indexOf('setWorldDust(') > 0 && c1.indexOf('setWorldDust(') < c1.indexOf('build(idx'), '`chase1` sets the world colour before it builds the pod (the first update of the pod reads it)');
    ok(/const WORLD_DUST_DEFAULT = '#8a7d68';/.test(har), 'the harness default is the old colour');
  });

  test('pods: 3B-4b the race dust settles on the belly first: exact at 0 and 1, belly ahead and top behind in between, one shader term fed by the constants of podDust', () => {
    const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    // the ends are the old picture, for every face
    let bad = 0;
    for (let k = 0; k <= 20; k++) { const b = k / 20; if (bellyDust(0, b) !== 0 || bellyDust(1, b) !== 1) bad++; }
    eq(bad, 0, 'dust 0 stays 0 and dust 1 stays 1 on every face:');
    ok(bellyDust(-3, 1) === 0 && bellyDust(7, 0) === 1 && bellyDust(Number.NaN, 0.3) === 0, 'dust below 0 and NaN count as 0, above 1 as 1');
    let mid = 0;
    for (let k = 1; k < 20; k++) { const d = k / 20; if (bellyDust(d, 0.5) !== d) mid++; }
    eq(mid, 0, "a face halfway between belly and top carries the pod's own dust, exactly:");
    // in between: belly ahead of the side, the side ahead of the top, and nothing leaves 0 … 1
    let order = 0, range = 0, mono = 0;
    for (let k = 1; k < 20; k++) {
      const d = k / 20;
      const top = bellyDust(d, bellyOf(1)), side = bellyDust(d, bellyOf(0)), bot = bellyDust(d, bellyOf(-1));
      if (!(bot > side && side > top)) order++;
      for (let j = 0; j <= 10; j++) { const v = bellyDust(d, j / 10); if (!(v >= 0 && v <= 1)) range++; }
    }
    eq(order, 0, 'belly > side > top for every dust in between:');
    eq(range, 0, 'the dust of a face stays inside 0 … 1:');
    for (let j = 0; j <= 10; j++) { let prev = -1; for (let k = 0; k <= 100; k++) { const v = bellyDust(k / 100, j / 10); if (v < prev - 1e-12) mono++; prev = v; } }
    eq(mono, 0, 'more dust on the pod never gives less on a face:');
    ok(bellyDust(0.5, 1) > 0.85 && bellyDust(0.5, 0) < 0.15, 'at half dust the belly is nearly covered and the top nearly clean');
    ok(bellyDust(0.785, bellyOf(-1)) === 1 && bellyDust(0.785, bellyOf(1)) < 0.785 - 0.1, 'late in a race (0.785) the belly is covered and the top is clearly cleaner than the pod mean');
    // the face: 1 below, 0 above, falling with the normal, a NaN is a side face
    ok(bellyOf(-1) === 1 && bellyOf(1) === 0 && bellyOf(-0.35) === 1 && bellyOf(0.55) === 0, 'belly 1 at the bottom, 0 on top, the edges of the band are exact');
    ok(bellyOf(0) > 0.5 && bellyOf(0) < 0.8 && bellyOf(Number.NaN) === bellyOf(0), 'a side face is mostly belly; a NaN normal counts as a side face');
    let fall = 0; for (let k = 1; k <= 200; k++) if (bellyOf(-1 + k / 100) > bellyOf(-1 + (k - 1) / 100) + 1e-12) fall++;
    eq(fall, 0, 'the belly value only falls as the normal turns up:');
    // wiring: one pure module, one shader term, the same numbers
    const dust = readFileSync('src/game/podDust.ts', 'utf8');
    ok(!/^\s*import\s/m.test(dust), 'podDust.ts stays pure: no import');
    ok(BELLY.lo === -0.35 && BELLY.hi === 0.55 && BELLY.gain === 1.6, 'the numbers of the band');
    const mat = strip(readFileSync('src/game/podMaterials.ts', 'utf8'));
    ok(/import \{ BELLY, FAR_ALBEDO \} from '\.\/podDust';/.test(mat), 'the hull material reads the constants of podDust (the belly, and since 3B-6d the albedo gain of the far stage)');
    ok(/const upView = TSL\.cameraViewMatrix\.mul\(vec4\(0, 1, 0, 0\)\)\.xyz;/.test(mat), 'the world up in view space comes from the camera matrix');
    ok(/const belly = oneMinus\(smoothstep\(BELLY\.lo, BELLY\.hi, dot\(normalize\(normalViewGeometry\), upView\)\)\);/.test(mat), 'the face comes from the geometry normal (not normalView or normalWorld: those must not feed the normal or the roughness)');
    ok(/const dustHere = clamp\(u\.uDust\.add\(u\.uDust\.mul\(oneMinus\(u\.uDust\)\)\.mul\(BELLY\.gain\)\.mul\(belly\.mul\(2\)\.sub\(1\)\)\), 0\.0, 1\.0\);/.test(mat), "the dust of the face: the pod's dust plus the belly term, which is 0 at 0 and 1");
    eq((mat.match(/\bu\.uDust\b(?!Col)/g) ?? []).length, 3, 'u.uDust is read only inside that one term (three times in it):');
    const rivals = mat.slice(mat.indexOf('sharedOpponentHullMaterial'), mat.indexOf('export const ALLOY_KEYS'));
    ok(!/belly|BELLY/.test(rivals.replace(/bellyDustNode\(/g, '')), 'the rivals (near, mid, far, exhaust, binder, shared alloys) hold no copy of the term: they only call the helper (3B-4b-3, own test)');
  });

  test('pods: 3B-4b-2 the hero\'s own six alloys settle dust belly first: one helper with the numbers and the term of the hull, one call in the wear block of the alloy (since 3B-4b-3 read by the shared set of the rivals too)', () => {
    const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const mat = strip(readFileSync('src/game/podMaterials.ts', 'utf8'));
    // the helper stands before the rivals, so the guard of 3B-4b (rivals read no belly) cannot see it
    const h0 = mat.indexOf('function bellyDustNode('), h1 = mat.indexOf('\n}\n', h0);
    ok(h0 > 0 && h1 > h0 && h1 < mat.indexOf('export function hullMaterial'), 'the helper is found and stands before the hull and the rivals');
    const helper = mat.slice(h0, h1);
    ok(/const upView = TSL\.cameraViewMatrix\.mul\(vec4\(0, 1, 0, 0\)\)\.xyz;/.test(helper), 'the world up in view space comes from the camera matrix');
    ok(/const belly = oneMinus\(smoothstep\(BELLY\.lo, BELLY\.hi, dot\(normalize\(normalViewGeometry\), upView\)\)\);/.test(helper), 'the face comes from the geometry normal');
    ok(/return clamp\(uDust\.add\(uDust\.mul\(oneMinus\(uDust\)\)\.mul\(BELLY\.gain\)\.mul\(belly\.mul\(2\)\.sub\(1\)\)\), 0\.0, 1\.0\);/.test(helper), 'the dust of the face: the dust plus the belly term (0 at 0 and 1)');
    ok(!/\bnormalView\b|\bnormalWorld\b|texture\(|attribute\(/.test(helper), 'no normalView or normalWorld, no texture, no vertex buffer in the helper');
    // drift guard: the same lines as the hull writes inline (hull: u.uDust, helper: uDust)
    const hull = mat.slice(mat.indexOf('export function hullMaterial'), mat.indexOf('export function sharedOpponentHullMaterial'));
    const line = (t: string, re: RegExp) => (t.match(re) ?? [''])[0];
    eq(line(helper, /const upView = [^;]*;/), line(hull, /const upView = [^;]*;/), 'the world-up line is the hull\'s, word for word:');
    eq(line(helper, /const belly = [^;]*;/), line(hull, /const belly = [^;]*;/), 'the belly line is the hull\'s, word for word:');
    eq(line(helper, /return clamp\([^;]*;/).replace(/^return /, '').replace(/uDust/g, 'U'), line(hull, /const dustHere = clamp\([^;]*;/).replace(/^const dustHere = /, '').replace(/u\.uDust/g, 'U'), 'the term is the hull\'s, with the uniform renamed:');
    // the calls: once in the wear block of the alloy (both sets, 3B-4b-3), once in the near hull and once in the far hull of the rivals (own test)
    eq((mat.match(/bellyDustNode\(/g) ?? []).length, 4, 'declared once, called three times (the alloys, the near hull and the far hull of the rivals):');
    const a = mat.indexOf('const alloy = ('), c = mat.indexOf('if (perPod) {', a);
    ok(a > 0 && c > a, 'the alloy is found');
    const alloy = mat.slice(a, c), g = alloy.indexOf('const wipe = oneMinus(eW.mul(0.8));');
    ok(g > 0, 'the wear block is found');
    ok(!/bellyDustNode|BELLY|belly/.test(alloy.slice(0, g)), 'nothing of it before the wear block');
    ok(/const dustU = bellyDustNode\(wearU\.uDust\);/.test(alloy.slice(g)), 'the belly is taken by every set (the hero\'s own: 3B-4b-2, the shared set of the rivals: 3B-4b-3)');
    eq((alloy.match(/wearU\.uDust\b(?!Col)/g) ?? []).length, 1, 'wearU.uDust is read only on that line:');
    ok(!/dustU/.test(alloy.slice(0, g)) && (alloy.match(/\bdustU\b/g) ?? []).length === 2, 'dustU is declared once and read once (the dust term)');
    ok(!/\bnormalView\b|\bnormalWorld\b/.test(alloy), 'the alloy reads neither normalView nor normalWorld');
    // the rivals and everything between the hull and the alloys hold no copy of the term (they call the helper, see the 3B-4b-3 test)
    ok(!/BELLY|const belly/.test(mat.slice(mat.indexOf('export function sharedOpponentHullMaterial'), mat.indexOf('export const ALLOY_KEYS'))), 'the rivals hold no copy of the term, only calls of the helper');
    // the vertex buffers and textures of an alloy do not change
    ok(!/texture\(|attribute\(/.test(alloy.slice(g, alloy.indexOf('return mat;', g))), 'no new texture, no new vertex buffer in the block');
  });

  test('pods: 3B-4b-3 the rivals settle the race dust belly first as the hero does: near, mid and far hull and the shared alloys call one helper, nothing else changes', () => {
    const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const mat = strip(readFileSync('src/game/podMaterials.ts', 'utf8'));
    const a = mat.indexOf('export function sharedOpponentHullMaterial('), b = mat.indexOf('export function sharedOpponentFarHullMaterial('), c = mat.indexOf('let oppFlameCache');
    ok(a > 0 && b > a && c > b, 'near hull, far hull and the code after them are found');
    const near = mat.slice(a, b), far = mat.slice(b, c);
    // one helper, the one of the hero; the rivals feed it the dust of the FIELD
    ok(/const dustK = clamp\(bellyDustNode\(podFleetWear\.uDust\)\.mul\(hMask\.a\.mul\(0\.6\)\.add\(0\.4\)\), 0\.0, 0\.92\);/.test(near), 'near hull: the belly term of the field\'s dust, then the dirt mask of the atlas');
    ok(/const dustK = clamp\(bellyDustNode\(podFleetWear\.uDust\)\.mul\(0\.7\), 0\.0, 0\.92\);/.test(far), 'far hull (far and mid stage): the same term, times the mean of the mask factor');
    eq((near.match(/bellyDustNode\(/g) ?? []).length, 1, 'near hull: one call:');
    eq((far.match(/bellyDustNode\(/g) ?? []).length, 1, 'far hull: one call:');
    // the field's dust is read raw nowhere in a rival hull: every read goes through the helper
    eq((near.match(/podFleetWear\.uDust\b(?!Col)/g) ?? []).length, 1, 'near hull: podFleetWear.uDust is read only inside the helper call:');
    eq((far.match(/podFleetWear\.uDust\b(?!Col)/g) ?? []).length, 1, 'far hull: podFleetWear.uDust is read only inside the helper call:');
    // the shared alloys: no branch behind perPod any more, wearU is the hero's own uniforms or the field's
    const al0 = mat.indexOf('const alloy = ('), al1 = mat.indexOf('if (perPod) {', al0);
    const alloy = mat.slice(al0, al1);
    ok(al0 > 0 && al1 > al0 && /const dustU = bellyDustNode\(wearU\.uDust\);/.test(alloy) && !/perPod \?/.test(alloy), 'alloys: both sets call the helper, decided by nothing');
    ok(/const wearU = perPod \? \{[^}]*\} : podFleetWear;/.test(mat), 'alloys: the shared set still reads the uniforms of the field');
    // the traps: the face is read inside the helper from normalViewGeometry; neither rival hull names normalView or normalWorld, where the normal or the roughness arises
    ok(!/\bnormalView\b|\bnormalWorld\b/.test(near) && !/\bnormalView\b|\bnormalWorld\b/.test(far), 'the rival hulls read neither normalView nor normalWorld');
    ok(!/normalViewGeometry|cameraViewMatrix|BELLY/.test(far), 'far hull: no copy of the term, the face is read inside the helper only');
    // no new vertex buffer, no new texture
    eq((near.match(/attribute\(/g) ?? []).length, 2, 'near hull: still aFlap and aFlapPhi, no new vertex buffer:');
    ok(!/texture\(|attribute\(/.test(far), 'far hull: no texture, no vertex buffer');
    // the far and mid geometry carry the normal the helper needs (a standard material reads it anyway)
    const asm = readFileSync('src/game/podAssembly.ts', 'utf8');
    ok(/The far and mid stages[^\n]*|hull `position normal uv aLiv aTint aMask color`/.test(asm), 'the far and mid stages keep their normal (podAssembly)');
  });

  test('pods: 3B-5a the colour of hot metal is one table: dull red to white, red never below green, nothing falls as it gets hotter, a CPU twin, the hull reads it through one node', () => {
    const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const n = BLACKBODY.length;
    const stop = (i: number): HeatRgb => ({ r: BLACKBODY[i][1], g: BLACKBODY[i][2], b: BLACKBODY[i][3] });
    ok(n >= 5 && BLACKBODY[0][0] === 0 && BLACKBODY_MAX === 1.3, 'the table starts at 0 and ends at the top of the hull range (1.3)');
    let order = 0, rgbOrder = 0, chan = 0, lumFall = 0, over = 0, strict = 0;
    for (let i = 0; i < n; i++) {
      const c = stop(i);
      if (i > 0 && !(BLACKBODY[i][0] > BLACKBODY[i - 1][0])) order++;
      if (!(c.r >= c.g && c.g >= c.b && c.b >= 0)) rgbOrder++;
      if (c.r > 1 || c.g > 1 || c.b > 1) over++;
      if (i > 0) {
        const q = stop(i - 1);
        if (c.r < q.r || c.g < q.g || c.b < q.b) chan++;
        if (lumOf(c) < lumOf(q)) lumFall++;
        if (i >= 2 && !(lumOf(c) > lumOf(q))) strict++;
      }
    }
    eq(order, 0, 'the temperatures rise strictly:');
    eq(rgbOrder, 0, 'red >= green >= blue in every stop (a black body):');
    eq(chan, 0, 'no channel falls as the metal gets hotter:');
    eq(lumFall, 0, 'the brightness does not fall:');
    eq(strict, 0, 'from the second stop on every stop is brighter than the one before (the first two are the same dull red on purpose):');
    eq(over, 0, 'no channel above 1 (the shader multiplies the brightness afterwards):');
    // the ends of the old ramp are kept: a cold engine keeps its old picture
    ok(BLACKBODY[0][1] === 0.5 && BLACKBODY[0][2] === 0.03 && BLACKBODY[0][3] === 0 && BLACKBODY[1][0] === 0.1 && BLACKBODY[1][1] === 0.5 && BLACKBODY[1][2] === 0.03 && BLACKBODY[1][3] === 0, 'up to hT 0.1 the colour is the old dull red');
    // the CPU twin: exact at the stops, linear between them, clamped outside, a NaN counts as cold
    const o: HeatRgb = { r: 0, g: 0, b: 0 };
    let exact = 0, mid = 0;
    for (let i = 0; i < n; i++) { blackbody(BLACKBODY[i][0], o); const c = stop(i); if (o.r !== c.r || o.g !== c.g || o.b !== c.b) exact++; }
    // a quarter, the middle and three quarters: a smooth curve crosses the middle at the same value as a line, so the middle alone would not tell them apart
    for (let i = 1; i < n; i++) for (const t of [0.25, 0.5, 0.75]) { const a = stop(i - 1), b = stop(i); blackbody(BLACKBODY[i - 1][0] + (BLACKBODY[i][0] - BLACKBODY[i - 1][0]) * t, o); if (Math.abs(o.r - (a.r + (b.r - a.r) * t)) > 1e-9 || Math.abs(o.g - (a.g + (b.g - a.g) * t)) > 1e-9 || Math.abs(o.b - (a.b + (b.b - a.b) * t)) > 1e-9) mid++; }
    eq(exact, 0, 'the twin returns the stops exactly:');
    eq(mid, 0, 'a quarter, halfway and three quarters between two stops it is on the line (linear):');
    const first = stop(0), last = stop(n - 1);
    const same = (c: HeatRgb) => o.r === c.r && o.g === c.g && o.b === c.b;
    blackbody(-5, o); ok(same(first), 'below 0 the first colour');
    blackbody(Number.NaN, o); ok(same(first), 'a NaN counts as cold');
    blackbody(-Infinity, o); ok(same(first), '-Infinity: the first colour');
    blackbody(9, o); ok(same(last), 'above the top the last colour');
    blackbody(Infinity, o); ok(same(last), 'Infinity: the last colour');
    // a fine sweep: red >= green >= blue, nothing falls, nothing leaves 0 … 1
    let sweep = 0, prev = -1;
    for (let k = 0; k <= 1300; k++) { blackbody(k / 1000, o); const l = lumOf(o); if (!(o.r >= o.g && o.g >= o.b) || l < prev - 1e-12 || o.r > 1 || o.b < 0) sweep++; prev = l; }
    eq(sweep, 0, 'a sweep over 0 … 1.3 in steps of 0.001: ordered, rising, inside 0 … 1:');
    // wiring: a pure file, one node built from the table, the hull calls it once, no second ramp
    ok(!/^\s*import\s/m.test(readFileSync('src/game/podHeat.ts', 'utf8')), 'podHeat.ts stays pure: no import');
    const mat = strip(readFileSync('src/game/podMaterials.ts', 'utf8'));
    ok(/import \{ BLACKBODY, BLACKBODY_MAX, PETAL_HEAT_MAX, PETAL_TEMP_0 \} from '\.\/podHeat';/.test(mat), 'the materials read the table of podHeat');
    const f0 = mat.indexOf('function blackbodyNode('), f1 = mat.indexOf('\n}\n', f0);
    ok(f0 > 0 && f1 > f0 && f1 < mat.indexOf('export function hullMaterial'), 'the node is found and stands before the hull');
    const fn = mat.slice(f0, f1);
    ok(/let c: N = vec3\(BLACKBODY\[0\]\[1\], BLACKBODY\[0\]\[2\], BLACKBODY\[0\]\[3\]\);/.test(fn), 'the chain starts at the first stop');
    ok(/c = mix\(c, vec3\(BLACKBODY\[i\]\[1\], BLACKBODY\[i\]\[2\], BLACKBODY\[i\]\[3\]\), clamp\(h\.sub\(h0\)\.div\(h1 - h0\), 0\.0, 1\.0\)\);/.test(fn), 'each segment mixes towards the next stop by the clamped linear position of h');
    ok(/const h0 = BLACKBODY\[i - 1\]\[0\], h1 = BLACKBODY\[i\]\[0\];/.test(fn), 'the segment ends are the temperatures of the table');
    ok(!/normalView|normalWorld|texture\(|attribute\(|userData/.test(fn), 'no normal, no texture, no vertex buffer, no per-object value in the node');
    const hull = mat.slice(mat.indexOf('export function hullMaterial'), mat.indexOf('export function sharedOpponentHullMaterial'));
    ok(/const hCol = blackbodyNode\(hT\);/.test(hull), 'the hull takes its glow colour from the table');
    ok(!/vec3\(0\.5, 0\.03, 0\.0\)|vec3\(1\.0, 0\.88, 0\.4\)|smoothstep\(0\.1, 0\.5, hT\)|smoothstep\(0\.55, 1\.05, hT\)/.test(hull), 'no second ramp is left in the hull');
    ok(/const hT = clamp\(u\.uHeat\.mul\(1\.3\)\.sub\(a\.mul\(1\.45\)\), 0\.0, 1\.3\);/.test(hull), 'the temperature of a fragment is the old one');
    ok(/const hGlow = hCol\.mul\(smoothstep\(0\.0, 0\.35, hT\)\.mul\(0\.85\)\.add\(pow\(hT, 3\.0\)\.mul\(1\.5\)\)\)\.mul\(hMask\.a\.mul\(0\.35\)\.add\(0\.65\)\);/.test(hull), 'the brightness factor is the old one (exactly 0 at hT 0, so a cold engine does not glow)');
    eq((mat.match(/blackbodyNode\(/g) ?? []).length, 3, 'declared once, called twice (the hull and the nozzle petals):');
    ok(!/blackbody|BLACKBODY/.test(mat.slice(mat.indexOf('export function sharedOpponentHullMaterial'), mat.indexOf('export function petalMaterial'))), 'between the hull and the nozzle petals nothing reads it (the opponents, the alloys, the plasma)');
    ok(!/blackbody|BLACKBODY/.test(mat.slice(mat.indexOf('\n}\n', mat.indexOf('export function petalMaterial')))), 'after the nozzle petals nothing reads it (the heat plates over the slot nozzles are hull parts and read it through the hull)');
  });

  test('pods: 3B-5b the nozzle petals read the same table: petalTemp maps the petal heat 0 … 1.2 onto 0.5 … 1.3 (rest = the old idle ember, top = white hot), the plasma colour and the brightness factors are the old ones, nothing else reads the table', () => {
    const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const o: HeatRgb = { r: 0, g: 0, b: 0 };
    const near = (a: number, b: number) => Math.abs(a - b) < 1e-12;
    // ---- the CPU twin of the temperature
    eq(PETAL_HEAT_MAX, 1.2, 'the petal heat range is the old one (the shader clamps userData.heat to 0 … 1.2):');
    eq(PETAL_TEMP_0, 0.5, 'a petal at rest sits at 0.5 on the table:');
    eq(petalTemp(0), 0.5, 'rest:');
    ok(near(petalTemp(PETAL_HEAT_MAX), BLACKBODY_MAX), 'the top of the petal range is the top of the table');
    ok(near(petalTemp(0.6), 0.9), 'linear: half the range is half way (0.9)');
    eq(petalTemp(-3), 0.5, 'below 0 is rest:');
    ok(near(petalTemp(9), BLACKBODY_MAX), 'above the range is the top');
    eq(petalTemp(Number.NaN), 0.5, 'a NaN counts as rest:');
    ok(near(petalTemp(Infinity), BLACKBODY_MAX) && petalTemp(-Infinity) === 0.5, 'the infinities clamp to the two ends');
    let sweepBad = 0, prev = -1;
    for (let k = 0; k <= 1200; k++) { const t = petalTemp(k / 1000); if (!(t >= prev) || t < 0.5 || t > BLACKBODY_MAX + 1e-12) sweepBad++; prev = t; }
    eq(sweepBad, 0, 'a sweep over 0 … 1.2 in steps of 0.001: rising, inside 0.5 … 1.3:');
    // ---- the picture: rest is the old idle ember, the top is white hot, a hotter petal is never darker
    blackbody(petalTemp(0), o);
    ok(Math.abs(o.r - 0.95) <= 0.025 && Math.abs(o.g - 0.26) <= 0.025 && Math.abs(o.b - 0.03) <= 0.025, `rest: the table gives the old idle ember (0.95, 0.26, 0.03) to within 0.025 per channel (got ${o.r.toFixed(3)}, ${o.g.toFixed(3)}, ${o.b.toFixed(3)})`);
    const last = BLACKBODY[BLACKBODY.length - 1];
    blackbody(petalTemp(PETAL_HEAT_MAX), o);
    ok(o.r === last[1] && o.g === last[2] && o.b === last[3], 'the hottest petal is the last stop of the table (white hot)');
    let lumFall = 0, rgbBad = 0, pl = -1;
    for (let k = 0; k <= 120; k++) { blackbody(petalTemp(k / 100), o); const l = lumOf(o); if (l < pl - 1e-12) lumFall++; if (!(o.r >= o.g && o.g >= o.b)) rgbBad++; pl = l; }
    eq(lumFall, 0, 'a hotter petal is never darker:');
    eq(rgbBad, 0, 'a petal is never bluer than green or greener than red:');
    // ---- the wiring in the material
    const mat = strip(readFileSync('src/game/podMaterials.ts', 'utf8'));
    ok(/import \{ BLACKBODY, BLACKBODY_MAX, PETAL_HEAT_MAX, PETAL_TEMP_0 \} from '\.\/podHeat';/.test(mat), 'the constants come from podHeat');
    const p0 = mat.indexOf('export function petalMaterial'), p1 = mat.indexOf('\n}\n', p0);
    ok(p0 > 0 && p1 > p0, 'the petal material is found');
    const petal = mat.slice(p0, p1);
    ok(/const h = clamp\(heat, 0\.0, 1\.2\);/.test(petal), 'the heat is clamped to the old range 0 … 1.2');
    ok(/const ember = blackbodyNode\(h\.mul\(\(BLACKBODY_MAX - PETAL_TEMP_0\) \/ PETAL_HEAT_MAX\)\.add\(PETAL_TEMP_0\)\);/.test(petal), 'the ember colour is the table at the temperature of petalTemp');
    ok(!/vec3\(1\.52, 0\.78, 0\.24\)|vec3\(0\.95, 0\.26, 0\.03\)|h\.sub\(0\.35\)\.mul\(1\.6\)/.test(petal), 'the old two-colour ember is gone');
    ok(/const innerFurnace = mix\(ember, glowCol\.mul\(1\.32\), 0\.48\)\.mul\(float\(0\.22\)\.add\(h\.mul\(1\.18\)\)\)\.mul\(oneMinus\(tip\.mul\(0\.45\)\)\);/.test(petal), 'the plasma colour (48 %) and the brightness factors of the inside are the old ones');
    ok(/const outerRim = ember\.mul\(h\)\.mul\(pow\(tip, 1\.55\)\)\.mul\(0\.78\);/.test(petal), 'the outer rim is the old one (0 at rest)');
    ok(/select\(isCollar, glowCol\.mul\(h\.mul\(0\.35\)\)/.test(petal), 'the collar keeps the plasma colour');
    eq((petal.match(/blackbodyNode\(/g) ?? []).length, 1, 'the petals call the node once:');
    ok(!/^\s*import\s/m.test(readFileSync('src/game/podHeat.ts', 'utf8')), 'podHeat.ts stays pure: no import');
  });

  test('pods: forge bridge delivers the present vertex contract and merges with old parts', () => {
    const forge = () => {
      const mb = new MB(1).use(MAT.steel);
      mb.panel(flat(0.6, 0.4), 0, 1, 0, 1, { th: 0.03, back: true, feat: [{ k: 'louver', x0: 0.2, x1: 0.8, y0: 0.2, y1: 0.8, d: 0.004, n: 4 }] });
      return mb.build();
    };
    const src = forge(), nSrc = src.attributes.position.count, box = size(src);
    const pb = new PartBuilder();
    const old = cyl(0.05, 0.05, 0.2, 12), nOld = old.attributes.position.count;
    pb.add('steel', old);
    pb.addForge('steel', src, undefined, 3);
    const out = pb.build(), steel = out.get('steel');
    ok(steel, 'bucket merged (null would mean mismatching attributes)');
    eq(Object.keys(steel!.attributes).sort(), NEAR_ATTRS, 'attributes after the merge:');
    eq(steel!.attributes.position.count, nOld + nSrc, 'vertex count:');
    const liv = steel!.attributes.aLiv as THREE.BufferAttribute;
    ok(liv.getZ(nOld) === 3 && liv.getZ(nOld + nSrc - 1) === 3 && liv.getZ(0) === 0, 'livery mode of the forge part is 3, of the old part 0');
    // Welt-Maße bleiben, UVs werden von Metern auf Kacheln umgerechnet
    const fresh = forge();
    eq(box.toArray().map(v => +v.toFixed(5)), size(fresh).toArray().map(v => +v.toFixed(5)), 'size is untouched:');
    const top = topUvRatio(new PartBuilder().addForge('steel', fresh).build().get('steel')!);
    ok(top.n > 100, 'top triangles after the bridge: ' + top.n);
    ok(Math.abs(top.med * TILE * TILE - 1) < 0.03, 'uv area is in tiles: ' + top.med * TILE * TILE);
    // Bruchteile: Teile in brk() landen nicht im Hauptsatz
    const pb2 = new PartBuilder();
    pb2.brk('forge-flap', () => pb2.addForge('steel', forge()));
    ok(pb2.build().size === 0, 'break part stays out of the main set');
    const br = pb2.buildBreaks();
    ok(br.length === 1 && br[0].id === 'forge-flap' && br[0].parts.has('steel'), 'break part is collected under its id');
  });

  // ---- 3A-3: the fourth detail stage -------------------------------------------------------------------------------------------------------------------
  test('pods: 3A-3 the stages (segFor) and the switch (podQuality, podGeoExtra)', () => {
    eq([1, 2, 3, 4].map(q => segFor(q, false)), [20, 28, 40, 64], 'player pod, stages 1 to 4:');
    eq([1, 2, 3, 4].map(q => segFor(q, true)), [14, 14, 28, 28], 'Gegner stay on stage 3 (their mid stage is 3A-4):');
    eq(([[1, 1], [2, 1], [3, 0], [3, undefined], [3, 1]] as [number, number | undefined][]).map(([geometry, podGeoExtra]) => podQuality({ geometry, podGeoExtra })), [1, 2, 3, 3, 4], 'podQuality:');
    eq((Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map(k => [k, PRESETS[k].podGeoExtra]), [['low', 0], ['medium', 0], ['high', 0], ['ultra', 1], ['extreme', 1]], 'presets:');
    // saved profiles: one saved as Ultra/Extrem before the field existed gets the stage once, a value chosen afterwards stays
    const d = defaultGfx(), san = (o: object) => sanitizeGfx(o as never, d).podGeoExtra;
    eq([san({ ...PRESETS.ultra, preset: 'ultra', podGeoExtra: undefined }), san({ ...PRESETS.extreme, preset: 'extreme', podGeoExtra: undefined }), san({ ...PRESETS.high, preset: 'high', podGeoExtra: undefined }), san({ preset: 'custom' })], [1, 1, 0, 0], 'saved before the field:');
    eq([san({ ...PRESETS.ultra, preset: 'ultra', podGeoExtra: 0 }), san({ ...PRESETS.high, preset: 'custom', podGeoExtra: 1 }), san({ podGeoExtra: 7 }), san({ podGeoExtra: -3 }), san({ podGeoExtra: 'x' })], [0, 1, 1, 0, 0], 'chosen values:');
  });
  test('pods: 3A-3 tessellation of stage 4 is scoped, radius-aware and leaves stages 1 to 3 as they were', () => {
    // radius-aware: a 2 cm bolt keeps its count, a 80 cm cowl gets the finer one
    const bolt = () => cyl(0.02, 0.02, 0.1, 8).attributes.position.count, cowl = () => lathe(prof([[0.8, 0], [0.8, 1]]), 40).attributes.position.count;
    const pipe = () => tube([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.3, 0.1, 1), new THREE.Vector3(0, 0, 2)], 0.02, 20, 6).attributes.position.count;
    const [b0, c0, p0] = [bolt(), cowl(), pipe()];
    const [b1, c1, p1] = withTess(64, () => [bolt(), cowl(), pipe()]);
    eq([b1, p1], [b0, p0], 'bolt and hairline hose at stage 4:');
    ok(c1 > c0 * 1.5 && c1 < c0 * 1.7, `the cowl gets about 64/40 of its columns: ${c0} -> ${c1}`);
    eq([bolt(), cowl(), pipe()], [b0, c0, p0], 'withTess has let go:');
    eq(withTess(40, cowl), c0, 'stage 3 (seg 40) is untouched:');
    // a build that throws must not leave the factor behind
    try { withTess(64, () => { throw new Error('boom'); }); } catch { /* expected */ }
    eq(cowl(), c0, 'after a throwing build:');
    // a whole pod: stage 4 builds more triangles in the same number of draws, and building it leaves stage 3 as it was
    const def = PODS.find(p => p.id === 'cinder')!, head = (PILOTS.find(p => p.id === def.pilotId) ?? PILOTS[0]).head;
    const count = (seg: number) => {
      const a = assembleHero(def, seg, head); let tris = 0, draws = 0;
      for (const b of a.banks) for (const [, g] of b.buckets) { tris += g.index!.count / 3; draws++; }
      a.owned.forEach(g => g.dispose());
      return { tris, draws };
    };
    const s3 = count(40), s4 = count(64), again = count(40);
    eq(again, s3, 'stage 3 after a stage 4 build:');
    eq(s4.draws, s3.draws, 'draw calls of the engine buckets:');
    ok(s4.tris > s3.tris * 1.25 && s4.tris < s3.tris * 2.2, `stage 4 triangles in the bank buckets: ${s3.tris} -> ${s4.tris}`);
  });

  // ---- 3A-4: the mid stage of a Gegner -------------------------------------------------------------------------------------------------------------------
  test('pods: 3A-4 the mid stage is optional, the same on every stage, and frozen in the neutral pose', () => {
    const def = PODS.find(p => p.id === 'cinder')!, head = (PILOTS.find(p => p.id === def.pilotId) ?? PILOTS[0]).head;
    const make = (seg: number, mid: boolean) => assembleRival(def, seg, head, def.colors, 1, undefined, mid);
    const same = (a: ArrayLike<number>, b: ArrayLike<number>) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
    const tris = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.attributes.position.count) / 3;
    const sig = (a: ReturnType<typeof make>) => JSON.stringify([a.banks.map(b => [...b.buckets].map(([k, g]) => [k, g.attributes.position.count, tris(g)])), [...a.cockpit].map(([k, g]) => [k, g.attributes.position.count, tris(g)])]);
    const plain = make(MID_SEG, false), near = make(MID_SEG, true), fine = make(segFor(3, true), true);
    ok(plain.mid === undefined, 'no mid stage unless it is asked for');
    ok(!!near.mid && !!fine.mid, 'asked for: there, on stage 2 and on stage 3');
    eq(sig(near), sig(plain), 'asking for the mid stage leaves the near model as it was:');
    const m = near.mid!, f = fine.mid!;
    // the same attributes as the far geometries: the far materials are shared with them, and a missing `uv` only shows up as a warning in the browser
    for (const k of ['hull', 'dark', 'glow'] as const) eq(Object.keys(m[k].attributes).sort(), Object.keys(near.far[k].attributes).sort(), `${k} attributes:`);
    eq(Object.keys(m.hull.attributes).sort(), ['aLiv', 'aMask', 'aTint', 'color', 'normal', 'position', 'uv'], 'hull attributes:');
    eq(Object.keys(m.dark.attributes).sort(), NEAR_ATTRS, 'dark attributes:');
    // the same on every stage: stage 3 builds it from MID_SEG segments, not from its own 28
    eq([tris(f.hull), tris(f.dark), tris(f.glow)], [tris(m.hull), tris(m.dark), tris(m.glow)], 'triangles from stage 3 and stage 2:');
    ok(same(f.hull.attributes.position.array, m.hull.attributes.position.array) && same(f.dark.attributes.position.array, m.dark.attributes.position.array), 'identical vertices from stage 3 and stage 2');
    const total = tris(m.hull) + tris(m.dark) + tris(m.glow);
    ok(total > tris(near.far.hull) * 2 && total < 40000, `richer than the far stage (${tris(near.far.hull)}) and inside the budget: ${total}`);
    // frozen: moving the cables moves the near cockpit, not the mid stage
    const rest = (m.dark.attributes.position.array as Float32Array).slice(), ck = near.cockpit.get('dark')!.attributes.position, ckRest = (ck.array as Float32Array).slice();
    near.moveCables(new THREE.Matrix4().makeTranslation(0, 0.5, 0), new THREE.Matrix4().makeTranslation(0, -0.5, 0), 0.5);
    ok(!same(ckRest, ck.array), 'the cables of the near cockpit moved (so the next check means something)');
    ok(same(rest, m.dark.attributes.position.array), 'the mid stage did not move with them');
    // the banks sit at their pivots: the hull reaches out to where the engines are
    m.hull.computeBoundingBox();
    const reach = Math.max(...near.banks.map(b => Math.abs(b.pivot.x))), box = m.hull.boundingBox!;
    ok(reach > 0.5 && box.max.x > reach - 0.3 && box.min.x < 0.3 - reach, `hull box x ${box.min.x.toFixed(2)} .. ${box.max.x.toFixed(2)} against the engine pivots at ±${reach.toFixed(2)}`);
    for (const a of [plain, near, fine]) a.owned.forEach(g => g.dispose());
  });

  // ---- 3A-5a: the first engine part on the forge -------------------------------------------------------------------------------------------------------
  test('pods: 3A-5a bellyStrip by stage: old pair below 24, forge from 24, bolts from 40, same outer box in every stage, `cap` changes no part', () => {
    const w = 0.3, len = 1.2, y = -0.5, z = 0.2, under = y - 0.08;
    const near = (a: number, b: number, tol = 0.001) => Math.abs(a - b) <= tol, tri = (g: THREE.BufferGeometry) => g.index!.count / 3;
    const build = (seg?: number) => { const pb = new PartBuilder(); bellyStrip(pb, w, len, y, z, seg); return pb.build(); };
    const arr = (g: THREE.BufferGeometry) => Array.from(g.attributes.position.array as Float32Array);
    // below 24: the old rbox pair, bit for bit (hero stage 1 and the rivals stay as the baseline has them)
    const old = new PartBuilder();
    old.add('dark', rbox(w, 0.1, len, 0.03), M4.t(0, y - 0.03, z));
    old.add('glow', rbox(w * 0.6, 0.035, len * 0.88, 0.01), M4.t(0, y - 0.09, z));
    const was = old.build();
    for (const seg of [14, 20, 23]) { const cur = build(seg); for (const k of ['dark', 'glow'] as const) eq(arr(cur.get(k)!), arr(was.get(k)!), `seg ${seg}, ${k} is the old part:`); }
    // from 24: the forge, with the outer box of the old pair (lens exactly, plate sides and top)
    for (const seg of [24, 28, 40, 64]) {
      const out = build(seg), dark = out.get('dark'), glow = out.get('glow');
      ok(dark && glow, `seg ${seg}: both buckets exist`);
      for (const g of [dark!, glow!]) eq(Object.keys(g.attributes).sort(), NEAR_ATTRS, `seg ${seg}, attributes of a bucket:`);
      const gb = glow!.boundingBox!, db = dark!.boundingBox!;
      ok(near(gb.min.x, -0.3 * w) && near(gb.max.x, 0.3 * w) && near(gb.min.y, y - 0.09 - 0.0175) && near(gb.max.y, y - 0.09 + 0.0175) && near(gb.min.z, z - 0.44 * len) && near(gb.max.z, z + 0.44 * len), `seg ${seg}, lens box ${gb.min.toArray()} .. ${gb.max.toArray()}`);
      ok(near(db.min.x, -w / 2) && near(db.max.x, w / 2) && near(db.max.y, y + 0.02) && near(db.min.z, z - len / 2) && near(db.max.z, z + len / 2), `seg ${seg}, plate box ${db.min.toArray()} .. ${db.max.toArray()}`);
      // a closed solid with outward faces: the volume is that of the box minus the chamfer
      const lensV = volume(glow!), boxV = 0.6 * w * 0.035 * 0.88 * len;
      ok(lensV > boxV * 0.94 && lensV <= boxV * 1.0001, `seg ${seg}, lens volume ${lensV} against box ${boxV}`);
      if (seg < 40) {
        ok(near(db.min.y, under), `seg ${seg}: no bolts, the underside is where it was (${db.min.y})`);
        ok(tri(dark!) <= 120 && tri(glow!) <= 120, `seg ${seg}: chamfered stage costs about the old pair: ${tri(dark!)} / ${tri(glow!)}`);
        continue;
      }
      // from 40: bolt heads reach below the old underside (at most 1.2 cm, hull tolerance 2 cm), only in the margins beside the strip (0.3 w .. 0.5 w), never under the lens
      ok(db.min.y < under - 0.004 && db.min.y > under - 0.012, `seg ${seg}, bolt heads below the underside: ${((under - db.min.y) * 100).toFixed(2)} cm`);
      const p = dark!.attributes.position as THREE.BufferAttribute;
      let heads = 0;
      for (let i = 0; i < p.count; i++) if (p.getY(i) < under - 1e-4) { heads++; const ax = Math.abs(p.getX(i)); if (!(ax > 0.3 * w && ax < 0.5 * w)) throw new Error('bolt head vertex outside the margin, x = ' + p.getX(i)); }
      ok(heads > 100, `seg ${seg}, bolt head vertices: ${heads}`);
      ok(tri(dark!) > 108 + 200 && tri(dark!) < 4000 && tri(glow!) > 12 && tri(glow!) < 600, `seg ${seg}, triangles ${tri(dark!)} / ${tri(glow!)}`);
    }
    // reproducible
    eq(arr(build(40).get('dark')!), arr(build(40).get('dark')!), 'positions are reproducible:');
    // the start size of the buffers is a pure speed knob: 16 vertices (grows many times) and 20000 give the same part, attribute by attribute
    const mk = (cap: number) => {
      const m = new MB(1, cap).use(MAT.iron).box(0.3, 0.1, 1.2, 0.012, 2).use(MAT.steel);
      for (let i = 0; i < 6; i++) m.bolt(new THREE.Vector3(0.1 * i - 0.25, -0.05, 0.1), new THREE.Vector3(0, -1, 0), 0.01);
      return m.build();
    };
    const a = mk(16), b = mk(20000);
    for (const name of ['position', 'normal', 'uv', 'tint', 'mask']) eq(Array.from(a.attributes[name].array as Float32Array), Array.from(b.attributes[name].array as Float32Array), `${name} does not depend on cap:`);
    eq(Array.from(a.index!.array), Array.from(b.index!.array), 'indices do not depend on cap:');
  });

  // ---- 3A-5b: the binder couplers on the forge ------------------------------------------------------------------------------------------------------
  test('pods: 3A-5b couplers by stage: old primitives below 24, forge from 24, six bolts per flank from 40, inside the old outer shape, both flanks alike', () => {
    const x = 1.2, y = 0.1, z = 0.3, H = Math.PI / 2;
    const tri = (g: THREE.BufferGeometry) => g.index!.count / 3;
    const arr = (g: THREE.BufferGeometry) => Array.from(g.attributes.position.array as Float32Array);
    for (const s of [0.55, 1.67]) {
      const build = (seg?: number) => { const pb = new PartBuilder(); couplers(pb, x, y, z, s, seg); return pb.build(); };
      // below 24: the old three primitives per flank, bit for bit (hero stage 1 and the rivals' stage 2 stay as the baseline has them)
      const old = new PartBuilder();
      for (const sd of [-1, 1]) {
        old.add('dark', cyl(0.15 * s, 0.19 * s, 0.1 * s, 10), M4.trs(sd * (x + 0.02 * s), y, z, 0, 0, sd * -H));
        old.add('copper', torus(0.13 * s, 0.024 * s, 5, 12), M4.trs(sd * (x + 0.06 * s), y, z, 0, H, 0));
        old.add('glow', sphere(0.075 * s, 8, 6), M4.t(sd * (x + 0.075 * s), y, z));
      }
      const was = old.build();
      for (const seg of [14, 20, 23]) { const cur = build(seg); for (const k of ['dark', 'copper', 'glow'] as const) eq(arr(cur.get(k)!), arr(was.get(k)!), `s ${s}, seg ${seg}, ${k} is the old part:`); }
      // the shape along the flank axis a = |px| - x (outward) and radially around (y, z)
      const stat = (g: THREE.BufferGeometry, a0 = -1, a1 = 1) => {
        const p = g.attributes.position as THREE.BufferAttribute;
        let aMin = 9, aMax = -9, rMax = 0, bolts = 0, boltTop = 0;
        for (let i = 0; i < p.count; i++) {
          const a = Math.abs(p.getX(i)) - x, r = Math.hypot(p.getY(i) - y, p.getZ(i) - z);
          aMin = Math.min(aMin, a); aMax = Math.max(aMax, a); rMax = Math.max(rMax, r);
          if (a > a0 * s && a < a1 * s && r > 0.1535 * s) { bolts++; boltTop = Math.max(boltTop, a); }
        }
        return { aMin, aMax, rMax, bolts, boltTop };
      };
      const t = 1e-4;
      const ref = { house: 2 * Math.PI * 0.1 * s / 3 * (0.19 ** 2 + 0.19 * 0.15 + 0.15 ** 2) * s * s, ring: 2 * 2 * Math.PI ** 2 * 0.13 * 0.024 ** 2 * s ** 3, lens: 2 * Math.PI * (0.08 * s) ** 2 * (3 * 0.075 * s - 0.08 * s) / 3 };
      for (const seg of [24, 28, 40, 64]) {
        const ultra = seg >= 40, out = build(seg), dark = out.get('dark'), cu = out.get('copper'), glow = out.get('glow');
        const tag = `s ${s}, seg ${seg}`;
        ok(dark && cu && glow, `${tag}: all three buckets exist`);
        for (const g of [dark!, cu!, glow!]) {
          eq(Object.keys(g.attributes).sort(), NEAR_ATTRS, `${tag}, attributes of a bucket:`);
          ok(Math.abs(g.boundingBox!.min.x + g.boundingBox!.max.x - 2 * 0) < t, `${tag}: both flanks are mirror images (x ${g.boundingBox!.min.x} .. ${g.boundingBox!.max.x})`);
        }
        // housing: from the hull side (-0.03 s) to the top (0.07 s), inside the old cone (0.19 s), bolts and all
        const d = stat(dark!, 0.0005, 0.012), c = stat(cu!), l = stat(glow!);
        ok(Math.abs(d.aMin + 0.03 * s) < t && Math.abs(d.aMax - 0.07 * s) < t, `${tag}, housing a ${d.aMin / s} .. ${d.aMax / s} (in s)`);
        ok(d.rMax <= 0.19 * s + t && d.rMax > 0.17 * s, `${tag}, housing radius ${d.rMax / s} s`);
        // ring: tube 0.024 s around a = 0.06 s, centre line 0.13 s: nothing outside the old torus
        ok(c.aMin >= 0.036 * s - t && c.aMax <= 0.084 * s + t && c.aMax > 0.078 * s && c.rMax <= 0.154 * s + t && c.rMax > 0.14 * s, `${tag}, ring a ${c.aMin / s} .. ${c.aMax / s}, radius ${c.rMax / s}`);
        // glow dome: from the housing top to the apex of the old sphere (centre 0.075 s, radius 0.075 s)
        ok(l.aMin >= 0.07 * s - t && Math.abs(l.aMax - 0.15 * s) < t && l.rMax <= 0.075 * s + t && l.rMax > 0.07 * s, `${tag}, dome a ${l.aMin / s} .. ${l.aMax / s}, radius ${l.rMax / s}`);
        // closed solids with outward faces: the volume is positive and a good part of the analytic one (flanks added)
        const vh = volume(dark!), vr = volume(cu!), vl = volume(glow!);
        ok(vh > ref.house * 0.7 && vh <= ref.house * 1.0001, `${tag}, housing volume ${vh / ref.house} of the frustum`);
        ok(vr > ref.ring * (ultra ? 0.8 : 0.5) && vr <= ref.ring * 1.0001, `${tag}, ring volume ${vr / ref.ring} of the torus`);
        ok(vl > ref.lens * (ultra ? 0.8 : 0.55) && vl <= ref.lens * 1.0001, `${tag}, dome volume ${vl / ref.lens} of the cap`);
        if (!ultra) {
          // chamfered stage: about the old counts (80 / 240 / 160 triangles for both flanks; the forge torus has at least 6 tube segments, so the ring is 288), no bolts
          ok(tri(dark!) <= 200 && tri(cu!) <= 300 && tri(glow!) <= 220 && tri(dark!) > 100 && tri(cu!) > 200, `${tag}: triangles ${tri(dark!)} / ${tri(cu!)} / ${tri(glow!)}`);
          eq(d.bolts, 0, `${tag}: no bolts below 40:`);
          continue;
        }
        // from 40: six bolt heads per flank on the step face at a = 0, standing at most 1.2 % of s out of it, only between neck and chamfer
        ok(d.bolts > 2 * 6 * 40 && d.boltTop < 0.012 * s, `${tag}, bolt head vertices ${d.bolts}, top at ${d.boltTop / s} s`);
        ok(tri(dark!) > 1200 && tri(dark!) < 8000 && tri(cu!) > 600 && tri(cu!) < 1200 && tri(glow!) > 300 && tri(glow!) < 800, `${tag}: triangles ${tri(dark!)} / ${tri(cu!)} / ${tri(glow!)}`);
      }
      eq(arr(build(40).get('dark')!), arr(build(40).get('dark')!), `s ${s}: positions are reproducible:`);
    }
  });

  // ---- 3A-5c: the cable pylon on the forge ------------------------------------------------------------------------------------------------------------
  test('pods: 3A-5c cablePylon by stage: old primitives below 24, forge from 24 with about the old triangle count, round parts twice as fine from 40, no bolts, return values and outer box of the old part in every stage', () => {
    const topR = 1.0, z = -0.5, H = Math.PI / 2, y = topR + 0.176, socketTop = topR + 0.107;
    const tri = (g: THREE.BufferGeometry) => g.index!.count / 3;
    const arr = (g: THREE.BufferGeometry) => Array.from(g.attributes.position.array as Float32Array);
    const build = (seg?: number) => { const pb = new PartBuilder(); const r = cablePylon(pb, topR, z, seg); return { out: pb.build(), r }; };
    // the old part, as the primitives stood before 3A-5c
    const old = new PartBuilder();
    old.add('dark', rbox(0.53, 0.162, 0.798, 0.025), M4.t(0, topR + 0.026, z + 0.06));
    for (const s of [-1, 1]) {
      old.add('steel', rbox(0.107, 0.184, 0.655, 0.01), M4.trs(0.164 * s, topR + 0.12, z + 0.049, -0.085, 0, 0.24 * s));
      old.add('chrome', cyl(0.045, 0.045, 0.061, 6), M4.t(0.186 * s, topR + 0.193, z + 0.202));
    }
    old.add('steel', cyl(0.156, 0.124, 0.46, 10).rotateX(H), M4.t(0, y, z));
    old.add('chrome', torus(0.128, 0.026, 5, 10), M4.t(0, y, z - 0.179));
    old.add('dark', cyl(0.109, 0.079, 0.214, 9).rotateX(H), M4.t(0, y, z - 0.283));
    const was = old.build(), keys = ['dark', 'steel', 'chrome'] as const;
    const oldTris = keys.reduce((n, k) => n + tri(was.get(k)!), 0), oldVol = Object.fromEntries(keys.map(k => [k, volume(was.get(k)!)]));
    for (const seg of [14, 20, 23, 24, 28, 40, 64, undefined]) {
      const { out, r } = build(seg);
      eq([r.py, r.pylon.x, r.pylon.y, r.pylon.z], [y + 0.157, 0, y, z - 0.264], `seg ${seg}: py and pylon are the old values:`);
      if (seg !== undefined && seg < 24) { for (const k of keys) eq(arr(out.get(k)!), arr(was.get(k)!), `seg ${seg}, ${k} is the old part:`); continue; }
      const tag = `seg ${seg ?? 'default'}`, ultra = (seg ?? 40) >= 40;
      let tot = 0;
      for (const k of keys) {
        const g = out.get(k);
        ok(g, `${tag}: bucket ${k} exists`);
        eq(Object.keys(g!.attributes).sort(), NEAR_ATTRS, `${tag}, attributes of ${k}:`);
        // inside the old box by 1 cm (polygon phase and chamfers), and not much smaller
        const a = g!.boundingBox!, b = was.get(k)!.boundingBox!, e = 0.01;
        ok(a.min.x >= b.min.x - e && a.min.y >= b.min.y - e && a.min.z >= b.min.z - e && a.max.x <= b.max.x + e && a.max.y <= b.max.y + e && a.max.z <= b.max.z + e, `${tag}, ${k} box ${a.min.toArray().map(v => v.toFixed(3))} .. ${a.max.toArray().map(v => v.toFixed(3))} against old ${b.min.toArray().map(v => v.toFixed(3))} .. ${b.max.toArray().map(v => v.toFixed(3))}`);
        const sz = a.getSize(new THREE.Vector3()), sb = b.getSize(new THREE.Vector3());
        ok(sz.x > sb.x - 0.03 && sz.y > sb.y - 0.03 && sz.z > sb.z - 0.03, `${tag}, ${k} is not smaller than the old part by more than 3 cm`);
        // closed solids with outward faces: positive volume, a good part of the old one
        const v = volume(g!), ratio = v / oldVol[k];
        // (finer polygons approach the true volume: the old 5-sided tube of the collar holds 0.76 of its circle, the 8-sided one 0.90, so the chrome part grows by up to ~25 %)
        ok(ratio > 0.6 && ratio < 1.4, `${tag}, ${k} volume ${ratio.toFixed(3)} of the old part`);
        tot += tri(g!);
      }
      // the budgets leave about 190 (Hoch) and 400 (Ultra with kit 8) triangles per pylon on Gasvaro, which carries six of them
      ok(tot >= oldTris && tot <= oldTris + (ultra ? 330 : 130), `${tag}: triangles ${tot} against old ${oldTris}`);
      // no bolts in any stage: nothing of the dark bucket above the socket top outside the tail (|x| > 0.2)
      const p = out.get('dark')!.attributes.position as THREE.BufferAttribute;
      let heads = 0;
      for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) > 0.2 && p.getY(i) > socketTop + 1e-4) heads++;
      eq(heads, 0, `${tag}: no bolt heads:`);
      // taper direction: gland and tail are symmetric inside their boxes, so the box checks above cannot see a swapped taper (radii 0.156 / 0.124 or 0.109 / 0.079 on the
      // wrong ends). The radius at the two end rings does: the highest point above the part axis within 2 cm of each end plane, against the old part (the old cylinder has
      // vertices only on its two end rings; a swapped taper differs by 2 to 3 cm there, polygon phase and chamfer by under 1 cm). Note: `at(…, rz = ±HALF)` only turns the
      // polygon about the axis (z), it does not flip the part, so it is no useful mutation.
      const endTop = (g: THREE.BufferGeometry, yMin: number, zEnd: number) => {
        const pp = g.attributes.position as THREE.BufferAttribute;
        let top = -1;
        for (let i = 0; i < pp.count; i++) if (pp.getY(i) > yMin && Math.abs(pp.getZ(i) - zEnd) <= 0.02) top = Math.max(top, pp.getY(i) - y);
        return top;
      };
      const parts: [string, 'steel' | 'dark', number, number, number][] = [['gland', 'steel', y + 0.09, z - 0.23, z + 0.23], ['tail', 'dark', topR + 0.16, z - 0.39, z - 0.176]];
      for (const [name, key, yMin, z0, z1] of parts) {
        for (const zEnd of [z0, z1]) {
          const a = endTop(out.get(key)!, yMin, zEnd), b = endTop(was.get(key)!, yMin, zEnd);
          ok(b > 0.06, `${tag}, ${name}: the old part has points at the end z ${zEnd.toFixed(3)}: ${b.toFixed(3)}`);
          ok(Math.abs(a - b) <= 0.014, `${tag}, ${name}: radius at the end z ${zEnd.toFixed(3)} is ${a.toFixed(3)} against old ${b.toFixed(3)} (taper direction)`);
        }
      }
    }
    eq(arr(build(40).out.get('dark')!), arr(build(40).out.get('dark')!), 'positions are reproducible:');
  });

  // ---- 3A-5d: the round nozzle on the forge -----------------------------------------------------------------------------------------------------------
  test('pods: 3A-5d roundNozzle by stage: old primitives below 24, forge from 24 with exactly the old triangle count in every bucket, same orientation, outer box and attributes, return values unchanged', () => {
    const rN = 0.66, z0 = -1.2, L = 2.4, H = Math.PI / 2, zi = z0 + 0.07 * L;
    const tri = (g: THREE.BufferGeometry) => g.index!.count / 3;
    const arr = (g: THREE.BufferGeometry) => Array.from(g.attributes.position.array as Float32Array);
    // area weighted mean of the stored normal z: tells a throat that faces the other way
    const meanNz = (g: THREE.BufferGeometry) => {
      const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, ix = g.index!;
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), fn = new THREE.Vector3();
      let area = 0, nz = 0;
      for (let t = 0; t < ix.count; t += 3) {
        a.fromBufferAttribute(p, ix.getX(t)); b.fromBufferAttribute(p, ix.getX(t + 1)); c.fromBufferAttribute(p, ix.getX(t + 2));
        const ar = fn.crossVectors(b.clone().sub(a), c.clone().sub(a)).length() / 2;
        area += ar; nz += ar * n.getZ(ix.getX(t));
      }
      return nz / area;
    };
    // the old nozzle, as the primitives stood before 3A-5d
    const oldBuild = (seg: number, hi: boolean) => {
      const o = new PartBuilder();
      o.add('dark', lathe(prof([[0, zi], [rN * 0.78, zi, 1], [rN * 0.81, zi - 0.01 * L], [rN * 0.89, z0, 1], [rN, z0]]), seg, 0));
      o.add('glow', new THREE.CircleGeometry(rN * 0.68, seg).rotateY(Math.PI).translate(0, 0, zi - 0.01));
      o.add('glow', torus(rN * 0.81, rN * 0.024, 6, seg), M4.t(0, 0, z0 + 0.035 * L));
      o.add('steel', torus(rN * 1.01, rN * 0.04, 6, seg), M4.t(0, 0, z0 + 0.005 * L));
      if (hi) {
        o.add('copper', torus(rN * 1.04, rN * 0.03, 6, seg), M4.t(0, 0, z0 + 0.055 * L));
        o.add('copper', radial(() => cyl(rN * 0.02, rN * 0.03, rN * 0.1, 6).rotateX(H).translate(0, rN * 0.95, z0 + 0.085 * L), 12));
      }
      return o.build();
    };
    for (const hi of [false, true]) for (const seg of [14, 20, 23, 24, 28, 40, 64]) {
      const tag = `seg ${seg}${hi ? ' hi' : ''}`;
      const was = oldBuild(seg, hi), pb = new PartBuilder(), r = roundNozzle(pb, rN, z0, L, seg, hi), out = pb.build();
      eq(Object.keys(r).sort(), ['exhaustZ', 'flameCore', 'flameOuter', 'flameZ', 'petals'], `${tag}: return keys:`);
      eq([r.flameZ, r.exhaustZ], [zi - 0.02, z0 - 0.12 * L], `${tag}: flameZ and exhaustZ are the old values:`);
      eq([...out.keys()].sort(), [...was.keys()].sort(), `${tag}: buckets:`);
      for (const k of was.keys()) {
        const g = out.get(k)!, w = was.get(k)!;
        if (seg < 24) { eq(arr(g), arr(w), `${tag}, ${k} is the old part:`); continue; }
        // exactly the old triangle count: Gasvaro (six nozzles) has 664 triangles left on Ultra with every kit, Aurora 416 on Hoch, nothing may grow
        eq(tri(g), tri(w), `${tag}, ${k} triangles:`);
        eq(Object.keys(g.attributes).sort(), Object.keys(w.attributes).sort(), `${tag}, attributes of ${k}:`);
        const a = g.boundingBox!, b = w.boundingBox!, e = 0.01;
        ok(a.min.distanceTo(b.min) <= e * 1.8 && a.max.distanceTo(b.max) <= e * 1.8 && Math.abs(a.min.x - b.min.x) <= e && Math.abs(a.max.x - b.max.x) <= e && Math.abs(a.min.z - b.min.z) <= e && Math.abs(a.max.z - b.max.z) <= e,
          `${tag}, ${k} box ${a.min.toArray().map(v => v.toFixed(3))} .. ${a.max.toArray().map(v => v.toFixed(3))} against old ${b.min.toArray().map(v => v.toFixed(3))} .. ${b.max.toArray().map(v => v.toFixed(3))}`);
        // orientation: the signed volume keeps its sign and size (a throat built the other way round flips it), and the mean normal z of the open throat keeps its side
        const ratio = volume(g) / volume(w);
        ok(ratio > 0.85 && ratio < 1.15, `${tag}, ${k} signed volume ${volume(g).toFixed(4)} against old ${volume(w).toFixed(4)} (ratio ${ratio.toFixed(3)})`);
        if (k === 'dark') ok(Math.abs(meanNz(g) - meanNz(w)) < 0.1, `${tag}, throat mean normal z ${meanNz(g).toFixed(3)} against old ${meanNz(w).toFixed(3)}`);
      }
    }
  });

  // ---- 3A-5e: the flange rings of the foundry engines on the forge ---------------------------------------------------------------------------------------
  test('pods: 3A-5e flanges by stage: old rings below 24 in the same order, forge from 24 with chamfers and guard rows (quarter circle from 40), inside the old outer box, same orientation, profile with edge marks', () => {
    const tri = (g: THREE.BufferGeometry) => g.index!.count / 3;
    const arr = (g: THREE.BufferGeometry) => Array.from(g.attributes.position.array as Float32Array);
    // every triangle's winding agrees with its stored vertex normals: counts the ones that do not
    const wrong = (g: THREE.BufferGeometry) => {
      const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, ix = g.index!;
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), fn = new THREE.Vector3(), vn = new THREE.Vector3();
      let bad = 0;
      for (let t = 0; t < ix.count; t += 3) {
        const i = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)];
        a.fromBufferAttribute(p, i[0]); b.fromBufferAttribute(p, i[1]); c.fromBufferAttribute(p, i[2]);
        fn.crossVectors(b.clone().sub(a), c.clone().sub(a));
        vn.set(0, 0, 0); for (const k of i) vn.add(new THREE.Vector3().fromBufferAttribute(n, k));
        if (fn.dot(vn) <= 0) bad++;
      }
      return bad;
    };
    // [material, radius, z, width, circumferential count]: the widths and radii the three engines use (narrow fins to the 0.51 wide flange)
    const cases: [MatKey, number, number, number, number][] = [
      ['steel', 1.099, 0.3, 0.026, 40], ['chrome', 0.818, -3.5, 0.061, 24], ['hull', 0.89, 2.109, 0.51, 28],
      ['glow', 0.488, 0.0, 0.031, 16], ['copper', 0.586, -1.2, 0.093, 20], ['steel', 1.219, 0.1, 0.207, 64], ['glow', 0.493, -0.4, 0.116, 12],
    ];
    for (const stage of [14, 23, 24, 28, 40, 64]) {
      const hi = stage >= 24, ultra = stage >= 40;
      for (const [key, r, z, w, n] of cases) {
        const tag = `stage ${stage}, ${key} r ${r} w ${w} n ${n}`;
        const old = new PartBuilder(); old.add(key, oldRing(r, z, w, n));
        const was = old.build().get(key)!;
        const pb = new PartBuilder(), fr = flanges(pb, stage); fr.add(key, r, z, w, n); fr.done(); fr.done();
        const out = pb.build(), got = out.get(key)!;
        eq([...out.keys()], [key], `${tag}: one bucket:`);
        if (!hi) { eq(arr(got), arr(was), `${tag}: the old ring, bit for bit:`); continue; }
        // rows of the profile: hi = 2 lip rows and per corner 2 chamfer rows (6); ultra = per corner a face guard, 3 chamfer rows (quarter circle) and, if the cylinder is wider
        // than 0.03 + 2 chamfers, a guard on the cylinder (10 or 12)
        const c = Math.min(0.012, w * 0.3), rows = ultra ? 2 + 2 * (1 + 3) + (w - 2 * c > 0.03 ? 2 : 0) : 2 + 2 * 2;
        eq(flangeProfile(r, z, w, ultra).length, rows, `${tag}: profile rows:`);
        eq(tri(got), 2 * n * (rows - 1), `${tag}: triangles 2 n (rows - 1):`);
        // hi: 10 n against 6 n (the Hoch budget of Nautil, 40 rings), ultra: at most 12 rows = 22 n
        ok(tri(got) > tri(was) && tri(got) <= (ultra ? 3.7 : 1.7) * tri(was), `${tag}: ${tri(got)} triangles against the old ${tri(was)}`);
        eq(Object.keys(got.attributes).sort(), Object.keys(was.attributes).sort(), `${tag}: attributes:`);
        // outer box: z exactly the faces of the old ring, x and y within a polygon phase of the old, nowhere outside
        const a = got.boundingBox!, b = was.boundingBox!, e = 0.012;
        ok(Math.abs(a.min.z - b.min.z) < 1e-4 && Math.abs(a.max.z - b.max.z) < 1e-4, `${tag}: z extent ${a.min.z.toFixed(4)}..${a.max.z.toFixed(4)} against old ${b.min.z.toFixed(4)}..${b.max.z.toFixed(4)}`);
        ok(Math.abs(a.min.x - b.min.x) < e && Math.abs(a.max.x - b.max.x) < e && Math.abs(a.min.y - b.min.y) < e && Math.abs(a.max.y - b.max.y) < e, `${tag}: x/y extent against the old`);
        ok(a.max.x <= b.max.x + 1e-4 || Math.abs(a.max.x - b.max.x) < e, `${tag}: not outside the old box`);
        // orientation: the winding agrees with the normals, and the open strip keeps the sign and about the size of its signed volume (a ring turned inside out flips it)
        eq(wrong(got), 0, `${tag}: triangles against their normals:`);
        const ratio = volume(got) / volume(was);
        ok(ratio > 0.9 && ratio < 1.05, `${tag}: signed volume ${volume(got).toFixed(4)} against old ${volume(was).toFixed(4)} (ratio ${ratio.toFixed(3)})`);
      }
    }
    // below 24 several materials in one engine keep the old order inside each bucket
    for (const stage of [14, 23]) {
      const seq: [MatKey, number, number, number, number][] = [['steel', 1.1, 0, 0.1, 12], ['chrome', 0.9, 0.4, 0.06, 12], ['steel', 1.0, 0.8, 0.09, 12], ['glow', 0.5, 1.2, 0.03, 16]];
      const old = new PartBuilder(); for (const [k, r, z, w, n] of seq) old.add(k, oldRing(r, z, w, n));
      const pb = new PartBuilder(), fr = flanges(pb, stage); for (const [k, r, z, w, n] of seq) fr.add(k, r, z, w, n); fr.done();
      const x = pb.build(), y = old.build();
      eq([...x.keys()].sort(), [...y.keys()].sort(), `stage ${stage}: buckets:`);
      for (const k of y.keys()) eq(arr(x.get(k)!), arr(y.get(k)!), `stage ${stage}: ${k} in the old order:`);
    }
    // the profile itself: runs from the +z face to the -z face (a never goes back), the lip rows carry no mark, the chamfer rows do, the cylinder keeps its radius and its two corners
    for (const ultra of [false, true]) for (const [, r, z, w] of cases) {
      const p = flangeProfile(r, z, w, ultra), tag = `profile ${ultra ? 'ultra' : 'hi'} r ${r} w ${w}`;
      for (let i = 1; i < p.length; i++) ok(p[i].a >= p[i - 1].a - 1e-9, `${tag}: a must not go back at row ${i}`);
      eq([p[0].a, p[0].r, p[0].e ?? 0], [-(z + w / 2), r - RING_DEPTH, 0], `${tag}: first row (lip, no mark):`);
      eq([p[p.length - 1].a, p[p.length - 1].r, p[p.length - 1].e ?? 0], [-(z - w / 2), r - RING_DEPTH, 0], `${tag}: last row (lip, no mark):`);
      const marked = p.filter(q => (q.e ?? 0) > 0), onCyl = p.filter(q => Math.abs(q.r - r) < 1e-9);
      eq(marked.length, ultra ? 6 : 4, `${tag}: rows with an edge mark:`);
      ok(onCyl.length >= 2 && onCyl.every(q => q.a >= -(z + w / 2) - 1e-9 && q.a <= -(z - w / 2) + 1e-9), `${tag}: the cylinder rows stay between the faces`);
      ok(p.every(q => q.r <= r + 1e-9 && q.r >= r - RING_DEPTH - 1e-9), `${tag}: no row outside radius r or below the lip`);
    }
  });

  // ---- 3A-5f: the revolved hull parts of cryofan (GPT-01) on the forge ----------------------------------------------------------------------------------
  test('pods: 3A-5f hullTurns by stage: old lathe calls below 24 in the same order, forge from 24 with rounded corners and wear / dirt marks (finer from 40), inside the old outer box, same ends and orientation, one forge part per material and paint mode', () => {
    const tri = (g: THREE.BufferGeometry) => g.index!.count / 3;
    const arr = (g: THREE.BufferGeometry) => Array.from(g.attributes.position.array as Float32Array);
    // triangles with an area (the body starts on the axis, r = 0: its first strip has one degenerate triangle per column, normal 0, which says nothing about the winding)
    const wrong = (g: THREE.BufferGeometry) => {
      const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, ix = g.index!;
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), fn = new THREE.Vector3(), vn = new THREE.Vector3();
      let bad = 0;
      for (let t = 0; t < ix.count; t += 3) {
        const i = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)];
        a.fromBufferAttribute(p, i[0]); b.fromBufferAttribute(p, i[1]); c.fromBufferAttribute(p, i[2]);
        fn.crossVectors(b.clone().sub(a), c.clone().sub(a));
        if (fn.lengthSq() < 1e-14) continue;
        vn.set(0, 0, 0); for (const k of i) vn.add(new THREE.Vector3().fromBufferAttribute(n, k));
        if (fn.dot(vn) <= 0) bad++;
      }
      return bad;
    };
    // the five revolved parts of `cryofan`, exactly as it builds them: stations s along the engine (L = 5.93, so z(s) = 2.965 - s), radius r, listed `.reverse()`d
    const zs = (s: number) => 2.965 - s;
    const mk = (rows: [number, number][]) => rows.map(([s, r]) => ({ z: zs(s), r })).reverse();
    const cases: [string, MatKey, { z: number; r: number }[], number][] = [
      ['body', 'dark', mk([[0.681,0],[0.681,0.982],[0.208,0.956],[0,1.04],[0.034,1.118],[0.63,1.176],[2.36,1.19],[2.64,1.031],[3.48,1.026],[3.94,1.051],[4.417,0.86],[5.376,0.76],[5.93,0.626]]), 0],
      ['nose ring', 'chrome', mk([[0.143,0.969],[0.011,1.02],[-0.021,1.084],[0.081,1.142],[0.293,1.164]]), 0],
      ['glow ring', 'glow', mk([[0.212,0.958],[0.177,0.937],[0.123,0.967]]), 0],
      ['hull ring A', 'hull', mk([[3.241,1.052],[3.292,1.155],[3.756,1.151],[3.806,1.088]]), 3],
      ['hull ring B', 'hull', mk([[3.786,1.078],[3.804,1.151],[4.049,1.1],[4.106,1.014]]), 1],
    ];
    for (const stage of [14, 23, 24, 28, 40, 64]) {
      const hi = stage >= 24, ultra = stage >= 40, F = ultra ? HULL_FILLET.ultra : HULL_FILLET.hi;
      for (const [name, key, rows, mode] of cases) {
        const tag = `stage ${stage}, ${name} (${key}, mode ${mode})`;
        const old = new PartBuilder(); old.add(key, lathe(rows, stage, mode));
        const was = old.build().get(key)!;
        const pb = new PartBuilder(), ht = hullTurns(pb, stage); ht.add(key, rows, stage, mode); ht.done(); ht.done();
        const out = pb.build(), got = out.get(key)!;
        eq([...out.keys()], [key], `${tag}: one bucket:`);
        if (!hi) { eq(arr(got), arr(was), `${tag}: the old lathe call, bit for bit:`); eq(Object.keys(got.attributes).sort(), Object.keys(was.attributes).sort(), `${tag}: attributes:`); continue; }
        const prof = hullProfile(rows, stage);
        eq(tri(got), 2 * stage * (prof.length - 1), `${tag}: triangles 2 n (rows - 1), ${prof.length} rows:`);
        ok(tri(got) > tri(was) && tri(got) <= (ultra ? 14 : 8) * tri(was), `${tag}: ${tri(got)} triangles against the old ${tri(was)}`);
        eq(Object.keys(got.attributes).sort(), Object.keys(was.attributes).sort(), `${tag}: attributes:`);
        // ends of the part unchanged: the forge list starts at the old last row and ends at the old first row (a = -z), the arcs stay inside the old rows' box
        eq([prof[0].a, prof[0].r], [-rows[rows.length - 1].z, rows[rows.length - 1].r], `${tag}: first forge row = old last row:`);
        eq([prof[prof.length - 1].a, prof[prof.length - 1].r], [-rows[0].z, rows[0].r], `${tag}: last forge row = old first row:`);
        const amin = Math.min(...rows.map(q => -q.z)), amax = Math.max(...rows.map(q => -q.z)), rmin = Math.min(...rows.map(q => q.r)), rmax = Math.max(...rows.map(q => q.r));
        ok(prof.every(q => q.a >= amin - 1e-9 && q.a <= amax + 1e-9 && q.r >= rmin - 1e-9 && q.r <= rmax + 1e-9), `${tag}: no profile row outside the old rows' box`);
        // marks: a convex corner is worn (e), a concave one dirty (c); every arc has n + 1 rows
        const marked = prof.filter(q => (q.e ?? 0) > 0 || (q.c ?? 0) > 0);
        ok(marked.length > 0 && marked.length % (F.n + 1) === 0, `${tag}: ${marked.length} marked rows, a multiple of ${F.n + 1}`);
        ok(prof.every(q => !((q.e ?? 0) > 0 && (q.c ?? 0) > 0)), `${tag}: no row is both worn and dirty`);
        if (name === 'glow ring') eq(marked.length, F.n + 1, `${tag}: one corner, one arc:`);
        // outer box: z inside the old extent and at most 6 mm shorter (a convex tip inside the list, like the nose of the body at s = 0, is rounded off; the ends of the part
        // are the old ends, see the first and last row above), x / y within a polygon phase of the old, nowhere outside
        const a = got.boundingBox!, b = was.boundingBox!, e = 0.014;
        ok(a.min.z >= b.min.z - 1e-4 && a.max.z <= b.max.z + 1e-4 && a.min.z - b.min.z < 0.006 && b.max.z - a.max.z < 0.006, `${tag}: z extent ${a.min.z.toFixed(4)}..${a.max.z.toFixed(4)} against old ${b.min.z.toFixed(4)}..${b.max.z.toFixed(4)}`);
        ok(Math.abs(a.min.x - b.min.x) < e && Math.abs(a.max.x - b.max.x) < e && Math.abs(a.min.y - b.min.y) < e && Math.abs(a.max.y - b.max.y) < e, `${tag}: x / y extent against the old`);
        ok(a.max.x <= b.max.x + e && a.min.x >= b.min.x - e && a.max.y <= b.max.y + e && a.min.y >= b.min.y - e, `${tag}: not outside the old box`);
        // orientation: the winding agrees with the normals, and the signed volume keeps its sign and about its size (a part turned inside out flips it)
        eq(wrong(got), 0, `${tag}: triangles against their normals:`);
        const ratio = volume(got) / volume(was);
        ok(ratio > 0.9 && ratio < 1.06, `${tag}: signed volume ${volume(got).toFixed(4)} against old ${volume(was).toFixed(4)} (ratio ${ratio.toFixed(3)})`);
      }
    }
    // below 24 the five parts of one engine keep the old order inside each bucket; from 24 the two hull rings (paint modes 3 and 1) share one bucket as two forge parts
    for (const stage of [14, 23, 24, 40]) {
      const old = new PartBuilder(); for (const [, k, rows, m] of cases) old.add(k, lathe(rows, stage, m));
      const pb = new PartBuilder(), ht = hullTurns(pb, stage); for (const [, k, rows, m] of cases) ht.add(k, rows, stage, m); ht.done();
      const x = pb.build(), y = old.build();
      eq([...x.keys()].sort(), [...y.keys()].sort(), `stage ${stage}: buckets:`);
      if (stage < 24) { for (const k of y.keys()) eq(arr(x.get(k)!), arr(y.get(k)!), `stage ${stage}: ${k} in the old order:`); continue; }
      const hull = x.get('hull')!, one = cases.filter(c => c[1] === 'hull').map(c => 2 * stage * (hullProfile(c[2], stage).length - 1));
      eq(tri(hull), one[0] + one[1], `stage ${stage}: the hull bucket holds both rings:`);
      const liv = hull.attributes.aLiv as THREE.BufferAttribute | undefined;
      ok(!!liv, `stage ${stage}: hull bucket carries aLiv`);
      if (liv) { const modes = new Set<number>(); for (let i = 0; i < liv.count; i++) modes.add(liv.getZ(i)); eq([...modes].sort(), [1, 3], `stage ${stage}: paint modes 1 and 3 kept:`); }
    }
  });

  // ---- 3A-5g: the eight fairing plates of cryofan (GPT-01) as partial turns on the forge -------------------------------------------------------------------
  test('pods: 3A-5g fairing plates by stage: the old partial lathe calls below 24, forge partial turns from 24 (same columns, same arc, rounded lips with wear marks), inside the old box, outward normals, one hull bucket; `minSeg` keeps 8 by default', () => {
    const tri = (g: THREE.BufferGeometry) => g.index!.count / 3;
    const arr = (g: THREE.BufferGeometry) => Array.from(g.attributes.position.array as Float32Array);
    const wrong = (g: THREE.BufferGeometry) => {
      const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, ix = g.index!;
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), fn = new THREE.Vector3(), vn = new THREE.Vector3();
      let bad = 0;
      for (let t = 0; t < ix.count; t += 3) {
        const i = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)];
        a.fromBufferAttribute(p, i[0]); b.fromBufferAttribute(p, i[1]); c.fromBufferAttribute(p, i[2]);
        fn.crossVectors(b.clone().sub(a), c.clone().sub(a));
        if (fn.lengthSq() < 1e-14) continue;
        vn.set(0, 0, 0); for (const k of i) vn.add(new THREE.Vector3().fromBufferAttribute(n, k));
        if (fn.dot(vn) <= 0) bad++;
      }
      return bad;
    };
    /** mean of (normal . radial direction in xy) over all vertices: positive for a surface that faces away from the axis */
    const radial = (g: THREE.BufferGeometry) => {
      const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
      let s = 0;
      for (let i = 0; i < p.count; i++) { const l = Math.hypot(p.getX(i), p.getY(i)) || 1; s += (n.getX(i) * p.getX(i) + n.getY(i) * p.getY(i)) / l; }
      return s / p.count;
    };
    // the plates of `cryofan`, exactly as `fairing` builds them: stations along the engine (L = 5.93, so z(s) = 2.965 - s), eight plates, `a` from +y towards +x
    const zs = (s: number) => 2.965 - s, TAU = Math.PI * 2, len = Math.PI / 4 - 0.016, start = (i: number) => i * Math.PI / 4 + 0.008;
    const rows = [{ z: zs(2.41), r: 1.18 }, { z: zs(2.37), r: 1.27 }, { z: zs(0.969), r: 1.27 }, { z: zs(0.91), r: 1.18 }];
    const phi = (x: number, y: number) => ((Math.atan2(x, y) % TAU) + TAU) % TAU;
    for (const stage of [14, 23, 24, 28, 40, 64]) {
      const hi = stage >= 24, ultra = stage >= 40, F = ultra ? HULL_FILLET.ultra : HULL_FILLET.hi, m = Math.max(3, Math.ceil(stage / 8)), tag = `stage ${stage} (m ${m})`;
      const old = new PartBuilder();
      for (let i = 0; i < 8; i++) old.add('hull', lathe(prof(rows.map((q): [number, number] => [q.r, q.z])), m, 0, start(i), len));
      const was = old.build().get('hull')!;
      const pb = new PartBuilder(), ht = hullTurns(pb, stage);
      for (let i = 0; i < 8; i++) ht.add('hull', rows, m, 0, start(i), len);
      ht.done();
      const out = pb.build(), got = out.get('hull')!;
      eq([...out.keys()], ['hull'], `${tag}: one bucket:`);
      eq(Object.keys(got.attributes).sort(), Object.keys(was.attributes).sort(), `${tag}: attributes:`);
      if (!hi) { eq(arr(got), arr(was), `${tag}: the old partial lathe calls, bit for bit:`); continue; }
      const P = hullProfile(rows, stage);
      eq(tri(got), 8 * 2 * m * (P.length - 1), `${tag}: triangles 8 x 2 m (rows - 1), ${P.length} rows:`);
      ok(tri(got) > tri(was) && tri(got) <= (ultra ? 6 : 4) * tri(was), `${tag}: ${tri(got)} triangles against the old ${tri(was)}`);
      // the arc of every plate: the vertices inside its window [start, start + len] reach both ends exactly; no vertex lies in a gap
      const p = got.attributes.position as THREE.BufferAttribute;
      let inWin = 0;
      for (let i = 0; i < 8; i++) {
        let lo = 1e9, up = -1e9, n = 0;
        for (let k = 0; k < p.count; k++) { const d = phi(p.getX(k), p.getY(k)) - start(i); if (d >= -1e-5 && d <= len + 1e-5) { n++; lo = Math.min(lo, d); up = Math.max(up, d); } }
        ok(n >= (m + 1) * 2, `${tag}, plate ${i}: ${n} vertices`);
        ok(Math.abs(lo) < 1e-4 && Math.abs(up - len) < 1e-4, `${tag}, plate ${i}: arc ${lo.toFixed(5)}..${up.toFixed(5)} against 0..${len.toFixed(5)}`);
        inWin += n;
      }
      eq(inWin, p.count, `${tag}: every vertex lies in one plate's window:`);
      // radius and z: nothing outside the old rows' box, the ends are the old ends (the lips rise from r 1.18 at the old end rows)
      let rmin = 1e9, rmax = -1e9;
      for (let k = 0; k < p.count; k++) { const r = Math.hypot(p.getX(k), p.getY(k)); rmin = Math.min(rmin, r); rmax = Math.max(rmax, r); }
      ok(rmin >= 1.18 - 1e-5 && rmax <= 1.27 + 1e-5, `${tag}: radius ${rmin.toFixed(4)}..${rmax.toFixed(4)} inside 1.18..1.27`);
      ok(Math.abs(rmin - 1.18) < 1e-4 && Math.abs(rmax - 1.27) < 3e-3, `${tag}: the part keeps the old radii (top may round off by up to 3 mm)`);
      const a = got.boundingBox!, b = was.boundingBox!;
      ok(a.min.z >= b.min.z - 1e-4 && a.max.z <= b.max.z + 1e-4 && a.min.z - b.min.z < 1e-4 && b.max.z - a.max.z < 1e-4, `${tag}: z extent ${a.min.z.toFixed(4)}..${a.max.z.toFixed(4)} = old ${b.min.z.toFixed(4)}..${b.max.z.toFixed(4)}`);
      // orientation: winding agrees with the normals, and the surface faces away from the axis like the old one
      eq(wrong(got), 0, `${tag}: triangles against their normals:`);
      const rg = radial(got), rw = radial(was);
      ok(rg > 0.3 && Math.abs(rg - rw) < 0.2, `${tag}: mean radial normal ${rg.toFixed(3)} against old ${rw.toFixed(3)}`);
      // marks: two convex lips, each an arc of n + 1 worn rows, no dirty ones
      const marked = P.filter(q => (q.e ?? 0) > 0), dirty = P.filter(q => (q.c ?? 0) > 0);
      eq(marked.length, 2 * (F.n + 1), `${tag}: two worn lips of ${F.n + 1} rows:`);
      eq(dirty.length, 0, `${tag}: no dirty row:`);
      // paint mode 0 on every vertex
      const liv = got.attributes.aLiv as THREE.BufferAttribute | undefined;
      ok(!!liv, `${tag}: aLiv`);
      if (liv) { const modes = new Set<number>(); for (let i = 0; i < liv.count; i++) modes.add(liv.getZ(i)); eq([...modes], [0], `${tag}: paint mode 0:`); }
    }
    // one asymmetric arc (a mirrored turn is invisible in the eight plates: the symmetric set maps onto itself, start(i) -> start(1 - i)), 0.3 .. 0.8 from +y towards +x
    for (const stage of [24, 40]) {
      const pb = new PartBuilder(), ht = hullTurns(pb, stage); ht.add('hull', rows, 4, 0, 0.3, 0.5); ht.done();
      const old = new PartBuilder(); old.add('hull', lathe(prof(rows.map((q): [number, number] => [q.r, q.z])), 4, 0, 0.3, 0.5));
      const g = pb.build().get('hull')!, w = old.build().get('hull')!, p = g.attributes.position as THREE.BufferAttribute;
      let lo = 1e9, up = -1e9;
      for (let k = 0; k < p.count; k++) { const f = phi(p.getX(k), p.getY(k)); lo = Math.min(lo, f); up = Math.max(up, f); }
      ok(Math.abs(lo - 0.3) < 1e-4 && Math.abs(up - 0.8) < 1e-4, `stage ${stage}: single arc ${lo.toFixed(5)}..${up.toFixed(5)} against 0.3..0.8`);
      const a = g.boundingBox!, b = w.boundingBox!, e = 1e-3;
      ok(Math.abs(a.min.x - b.min.x) < e && Math.abs(a.max.x - b.max.x) < e && Math.abs(a.min.y - b.min.y) < e && Math.abs(a.max.y - b.max.y) < e, `stage ${stage}: single arc x / y extent against the old`);
    }
    // `minSeg`: without it a lathe has at least 8 columns (all earlier callers), with 2 a partial turn keeps its few columns
    const pr = [{ a: 0, r: 1 }, { a: 1, r: 1 }];
    eq(tri(new MB(1).lathe(pr, 3).build()), 2 * 8, 'default minSeg: 3 asked, 8 columns:');
    eq(tri(new MB(1).lathe(pr, 3, { t0: 0, t1: 1 }).build()), 2 * 8, 'default minSeg with a partial turn: 8 columns:');
    eq(tri(new MB(1).lathe(pr, 3, { t0: 0, t1: 1, minSeg: 2 }).build()), 2 * 3, 'minSeg 2: 3 columns:');
    eq(tri(new MB(1).lathe(pr, 1, { t0: 0, t1: 1, minSeg: 2 }).build()), 2 * 2, 'minSeg 2: at least 2 columns:');
  });

  // ---- 3A-5h: the two revolved hull parts of triad (Silex) on the forge; the rotor housing has a crease (`hard` row) at its lip ----------------------------
  test('pods: 3A-5h triad hull by stage: old lathe calls below 24 (hard row kept), forge pieces from 24 (profile cut at the crease, every other corner rounded), the lip edge stays sharp, inside the old box, same ends and orientation, one bucket per material and paint mode', () => {
    const tri = (g: THREE.BufferGeometry) => g.index!.count / 3;
    const arr = (g: THREE.BufferGeometry) => Array.from(g.attributes.position.array as Float32Array);
    const wrong = (g: THREE.BufferGeometry) => {
      const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, ix = g.index!;
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), fn = new THREE.Vector3(), vn = new THREE.Vector3();
      let bad = 0;
      for (let t = 0; t < ix.count; t += 3) {
        const i = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)];
        a.fromBufferAttribute(p, i[0]); b.fromBufferAttribute(p, i[1]); c.fromBufferAttribute(p, i[2]);
        fn.crossVectors(b.clone().sub(a), c.clone().sub(a));
        if (fn.lengthSq() < 1e-14) continue; // the housing closes on the axis (r = 0): degenerate triangles say nothing about the winding
        vn.set(0, 0, 0); for (const k of i) vn.add(new THREE.Vector3().fromBufferAttribute(n, k));
        if (fn.dot(vn) <= 0) bad++;
      }
      return bad;
    };
    /** largest angle (degrees) between the normals of the vertices that sit at (r, z), measured in the (radial, z) plane (normals of different columns point around the axis and
     *  must not be compared in 3D): a crease has two normals about 90 degrees apart, a rounded or smooth row has one. */
    const creaseAngle = (g: THREE.BufferGeometry, r: number, z: number) => {
      const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, list: [number, number][] = [];
      for (let i = 0; i < p.count; i++) if (Math.abs(Math.hypot(p.getX(i), p.getY(i)) - r) < 1e-5 && Math.abs(p.getZ(i) - z) < 1e-5) {
        const rad = Math.hypot(p.getX(i), p.getY(i)) || 1;
        list.push([(n.getX(i) * p.getX(i) + n.getY(i) * p.getY(i)) / rad, n.getZ(i)]);
      }
      let m = 0; for (const u of list) for (const v of list) m = Math.max(m, Math.acos(Math.min(1, Math.max(-1, u[0] * v[0] + u[1] * v[1]))) * 180 / Math.PI);
      return { count: list.length, deg: m };
    };
    // the two revolved parts of `triad`, exactly as it builds them (Silex: L = 9, so rear = -4.5), listed as the old `lathe(prof(...))` took them
    const rear = -4.5, rim = 2.49;
    const cases: [string, MatKey, ReturnType<typeof prof>, number][] = [
      ['hull', 'hull', prof([[0.589, rear], [0.794, -3.68], [0.812, -2.88], [0.674, -2.393], [0.638, -1.16]]), 1],
      ['rotor housing', 'dark', prof([[0.64, -1.525], [0.67, -0.908], [0.414, -0.687], [0.417, 1.402], [0.842, 1.804], [0.874, 2.431], [0.805, rim], [0.72, rim, 1], [0.681, 2.05], [0, 2.034]]), 0],
    ];
    for (const stage of [14, 23, 24, 28, 40, 64]) {
      const hi = stage >= 24, ultra = stage >= 40, F = ultra ? HULL_FILLET.ultra : HULL_FILLET.hi;
      for (const [name, key, rows, mode] of cases) {
        const tag = `stage ${stage}, ${name} (${key}, mode ${mode})`;
        const old = new PartBuilder(); old.add(key, lathe(rows, stage, mode));
        const was = old.build().get(key)!;
        const pb = new PartBuilder(), ht = hullTurns(pb, stage); ht.add(key, rows, stage, mode); ht.done(); ht.done();
        const out = pb.build(), got = out.get(key)!;
        eq([...out.keys()], [key], `${tag}: one bucket:`);
        eq(Object.keys(got.attributes).sort(), Object.keys(was.attributes).sort(), `${tag}: attributes:`);
        if (!hi) { eq(arr(got), arr(was), `${tag}: the old lathe call (with its crease row), bit for bit:`); continue; }
        // pieces: one per crease, each rounded on its own; triangles 2 n (rows - 1) summed over the pieces
        const pieces = hullPieces(rows, stage), cuts = rows.filter((q, i) => q.hard && i > 0 && i < rows.length - 1).length;
        eq(pieces.length, cuts + 1, `${tag}: ${cuts + 1} piece(s):`);
        eq(tri(got), pieces.reduce((s, q) => s + 2 * stage * (q.length - 1), 0), `${tag}: triangles 2 n (rows - 1) per piece:`);
        ok(tri(got) > tri(was) && tri(got) <= (ultra ? 14 : 8) * tri(was), `${tag}: ${tri(got)} triangles against the old ${tri(was)}`);
        // ends: the forge list starts at the old last row and ends at the old first row (a = -z); the pieces meet at the crease row exactly
        const first = pieces[pieces.length - 1][0], last = pieces[0][pieces[0].length - 1], oL = rows[rows.length - 1], oF = rows[0];
        eq([first.a, first.r], [-oL.z, oL.r], `${tag}: first forge row = old last row:`);
        eq([last.a, last.r], [-oF.z, oF.r], `${tag}: last forge row = old first row:`);
        for (let k = 0; k < pieces.length - 1; k++) { const x = pieces[k][0], y = pieces[k + 1][pieces[k + 1].length - 1]; eq([x.a, x.r], [y.a, y.r], `${tag}: pieces ${k} and ${k + 1} share the crease row:`); }
        const amin = Math.min(...rows.map(q => -q.z)), amax = Math.max(...rows.map(q => -q.z)), rmin = Math.min(...rows.map(q => q.r)), rmax = Math.max(...rows.map(q => q.r));
        ok(pieces.flat().every(q => q.a >= amin - 1e-9 && q.a <= amax + 1e-9 && q.r >= rmin - 1e-9 && q.r <= rmax + 1e-9), `${tag}: no profile row outside the old rows' box`);
        // marks: a convex corner is worn (e), a concave one dirty (c); every arc has n + 1 rows
        const marked = pieces.flat().filter(q => (q.e ?? 0) > 0 || (q.c ?? 0) > 0);
        ok(marked.length > 0 && marked.length % (F.n + 1) === 0, `${tag}: ${marked.length} marked rows, a multiple of ${F.n + 1}`);
        ok(pieces.flat().every(q => !((q.e ?? 0) > 0 && (q.c ?? 0) > 0)), `${tag}: no row is both worn and dirty`);
        // outer box against the old part
        const a = got.boundingBox!, b = was.boundingBox!, e = 0.014;
        ok(a.min.z >= b.min.z - 1e-4 && a.max.z <= b.max.z + 1e-4 && a.min.z - b.min.z < 0.006 && b.max.z - a.max.z < 0.006, `${tag}: z extent ${a.min.z.toFixed(4)}..${a.max.z.toFixed(4)} against old ${b.min.z.toFixed(4)}..${b.max.z.toFixed(4)}`);
        ok(a.max.x <= b.max.x + e && a.min.x >= b.min.x - e && a.max.y <= b.max.y + e && a.min.y >= b.min.y - e, `${tag}: not outside the old box`);
        ok(Math.abs(a.min.x - b.min.x) < e && Math.abs(a.max.x - b.max.x) < e && Math.abs(a.min.y - b.min.y) < e && Math.abs(a.max.y - b.max.y) < e, `${tag}: x / y extent against the old`);
        // orientation
        eq(wrong(got), 0, `${tag}: triangles against their normals:`);
        const ratio = volume(got) / volume(was);
        ok(ratio > 0.9 && ratio < 1.06, `${tag}: signed volume ${volume(got).toFixed(4)} against old ${volume(was).toFixed(4)} (ratio ${ratio.toFixed(3)})`);
        // the crease of the housing's lip: rim 2.49, radius 0.72. The old part has two normals there (about 90 degrees apart); the forge part must keep them, a rounded corner would have none at all
        if (key === 'dark') {
          const cw = creaseAngle(was, 0.72, rim), cg = creaseAngle(got, 0.72, rim);
          ok(cw.count > 0 && cw.deg > 80 && cw.deg < 100, `${tag}: the old part has the crease (${cw.count} vertices, ${cw.deg.toFixed(1)} deg)`);
          ok(cg.count >= 2 * stage && cg.deg > 80 && cg.deg < 100 && Math.abs(cg.deg - cw.deg) < 0.5, `${tag}: the forge part keeps the same crease (${cg.count} vertices, ${cg.deg.toFixed(1)} deg against old ${cw.deg.toFixed(1)})`);
        }
      }
    }
    // without a crease row `hullPieces` is `hullProfile` (the 3A-5f / 3A-5g callers); a crease at an end cuts nothing
    for (const stage of [24, 64]) {
      eq(JSON.stringify(hullPieces(cases[0][2], stage)), JSON.stringify([hullProfile(cases[0][2], stage)]), `stage ${stage}: no crease, one piece = hullProfile:`);
      eq(hullPieces([{ z: 0, r: 1, hard: true }, { z: 1, r: 1.2 }, { z: 2, r: 1, hard: true }], stage).length, 1, `stage ${stage}: creases at the two ends cut nothing:`);
      eq(hullPieces([{ z: 0, r: 1 }, { z: 1, r: 1.2, hard: true }, { z: 2, r: 1, hard: true }, { z: 3, r: 1.1 }], stage).length, 3, `stage ${stage}: two inner creases, three pieces:`);
    }
    // both parts of one engine in one `hullTurns`: below 24 in the old order, from 24 one bucket each (paint modes 1 and 0 kept)
    for (const stage of [14, 23, 24, 40]) {
      const old = new PartBuilder(); for (const [, k, rows, m] of cases) old.add(k, lathe(rows, stage, m));
      const pb = new PartBuilder(), ht = hullTurns(pb, stage); for (const [, k, rows, m] of cases) ht.add(k, rows, stage, m); ht.done();
      const x = pb.build(), y = old.build();
      eq([...x.keys()].sort(), [...y.keys()].sort(), `stage ${stage}: buckets:`);
      if (stage < 24) { for (const k of y.keys()) eq(arr(x.get(k)!), arr(y.get(k)!), `stage ${stage}: ${k} in the old order:`); continue; }
      for (const [, k, rows, m] of cases) {
        eq(tri(x.get(k)!), hullPieces(rows, stage).reduce((s, q) => s + 2 * stage * (q.length - 1), 0), `stage ${stage}: ${k} bucket holds its part:`);
        const liv = x.get(k)!.attributes.aLiv as THREE.BufferAttribute | undefined;
        ok(!!liv, `stage ${stage}: ${k} carries aLiv`);
        if (liv) { const modes = new Set<number>(); for (let i = 0; i < liv.count; i++) modes.add(liv.getZ(i)); eq([...modes], [m], `stage ${stage}: ${k} paint mode ${m} kept:`); }
      }
    }
  });

  // ---- 3A-5i: the two revolved hull parts of gyre (Nautil) on the forge; the intake lip of the pressure shaft (`hard` row) stays a crease --------------------
  test('pods: 3A-5i gyre hull by stage: old lathe calls below 24 (hard row kept), forge pieces from 24 (profile cut at the intake lip, every other corner rounded), the lip stays sharp, inside the old box, same ends and orientation, one bucket per material and paint mode; every parameter comes from the one definition `gyreHullParts`', () => {
    const tri = (g: THREE.BufferGeometry) => g.index!.count / 3;
    const arr = (g: THREE.BufferGeometry) => Array.from(g.attributes.position.array as Float32Array);
    const wrong = (g: THREE.BufferGeometry) => {
      const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, ix = g.index!;
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), fn = new THREE.Vector3(), vn = new THREE.Vector3();
      let bad = 0;
      for (let t = 0; t < ix.count; t += 3) {
        const i = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)];
        a.fromBufferAttribute(p, i[0]); b.fromBufferAttribute(p, i[1]); c.fromBufferAttribute(p, i[2]);
        fn.crossVectors(b.clone().sub(a), c.clone().sub(a));
        if (fn.lengthSq() < 1e-14) continue; // the shaft closes on the axis (r = 0): degenerate triangles say nothing about the winding
        vn.set(0, 0, 0); for (const k of i) vn.add(new THREE.Vector3().fromBufferAttribute(n, k));
        if (fn.dot(vn) <= 0) bad++;
      }
      return bad;
    };
    /** largest angle (degrees) between the normals of the vertices at (r, z), measured in the (radial, z) plane (see the 3A-5h test): a crease has two normals about 90 degrees apart */
    const creaseAngle = (g: THREE.BufferGeometry, r: number, z: number) => {
      const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, list: [number, number][] = [];
      for (let i = 0; i < p.count; i++) if (Math.abs(Math.hypot(p.getX(i), p.getY(i)) - r) < 1e-5 && Math.abs(p.getZ(i) - z) < 1e-5) {
        const rad = Math.hypot(p.getX(i), p.getY(i)) || 1;
        list.push([(n.getX(i) * p.getX(i) + n.getY(i) * p.getY(i)) / rad, n.getZ(i)]);
      }
      let m = 0; for (const u of list) for (const v of list) m = Math.max(m, Math.acos(Math.min(1, Math.max(-1, u[0] * v[0] + u[1] * v[1]))) * 180 / Math.PI);
      return { count: list.length, deg: m };
    };
    // the two parts exactly as `gyre` adds them (Nautil: L = 6.72, so rear = -3.36 and nose = 3.36)
    const L = 6.72, nose = L / 2, rear = -L / 2, lipR = 0.738;
    const cases = gyreHullParts(L);
    // the definition itself (data, not machinery): two parts in this order, paint modes 0 and 1, 14 and 4 rows, one crease row (the intake lip at the nose), the shaft starts at the rear
    eq(cases.map(c => `${c.key}:${c.mode}:${c.rows.length}`), ['dark:0:14', 'hull:1:4'], 'the two parts, their buckets, paint modes and row counts:');
    eq(cases.map(c => c.rows.filter(q => q.hard).map(q => [q.r, q.z])), [[[lipR, nose]], []], 'one crease row (the intake lip at the nose), none on the casing:');
    eq([cases[0].rows[0].z, cases[0].rows[0].r], [rear, 0.64], 'the shaft starts at the rear row:');
    for (const stage of [14, 23, 24, 28, 40, 64]) {
      const hi = stage >= 24, ultra = stage >= 40, F = ultra ? HULL_FILLET.ultra : HULL_FILLET.hi;
      for (const { key, rows, mode } of cases) {
        const tag = `stage ${stage}, ${key} (mode ${mode})`;
        const old = new PartBuilder(); old.add(key, lathe(rows, stage, mode));
        const was = old.build().get(key)!;
        const pb = new PartBuilder(), ht = hullTurns(pb, stage); ht.add(key, rows, stage, mode); ht.done(); ht.done();
        const out = pb.build(), got = out.get(key)!;
        eq([...out.keys()], [key], `${tag}: one bucket:`);
        eq(Object.keys(got.attributes).sort(), Object.keys(was.attributes).sort(), `${tag}: attributes:`);
        if (!hi) { eq(arr(got), arr(was), `${tag}: the old lathe call (with its crease row), bit for bit:`); continue; }
        const pieces = hullPieces(rows, stage), cuts = rows.filter((q, i) => q.hard && i > 0 && i < rows.length - 1).length;
        eq(pieces.length, cuts + 1, `${tag}: ${cuts + 1} piece(s):`);
        eq(tri(got), pieces.reduce((s2, q) => s2 + 2 * stage * (q.length - 1), 0), `${tag}: triangles 2 n (rows - 1) per piece:`);
        ok(tri(got) > tri(was) && tri(got) <= (ultra ? 14 : 8) * tri(was), `${tag}: ${tri(got)} triangles against the old ${tri(was)}`);
        const first = pieces[pieces.length - 1][0], last = pieces[0][pieces[0].length - 1], oL = rows[rows.length - 1], oF = rows[0];
        eq([first.a, first.r], [-oL.z, oL.r], `${tag}: first forge row = old last row:`);
        eq([last.a, last.r], [-oF.z, oF.r], `${tag}: last forge row = old first row:`);
        for (let k = 0; k < pieces.length - 1; k++) { const x = pieces[k][0], y = pieces[k + 1][pieces[k + 1].length - 1]; eq([x.a, x.r], [y.a, y.r], `${tag}: pieces ${k} and ${k + 1} share the crease row:`); }
        const amin = Math.min(...rows.map(q => -q.z)), amax = Math.max(...rows.map(q => -q.z)), rmin = Math.min(...rows.map(q => q.r)), rmax = Math.max(...rows.map(q => q.r));
        ok(pieces.flat().every(q => q.a >= amin - 1e-9 && q.a <= amax + 1e-9 && q.r >= rmin - 1e-9 && q.r <= rmax + 1e-9), `${tag}: no profile row outside the old rows' box`);
        // the fillet keeps the part on its old outline. `fillet(rows, r, n)` cuts every corner back by `r` along both sides and rounds it with an arc, so a corner of turn t
        // deviates from the old polyline by at most r cos(t / 2) tan(t / 4) (2.9 mm for a right angle at r = 10 mm); over all turns the maximum is 0.30 r. `r` is written out here
        // (10 mm on Hoch, 8 mm from Ultra, as documented), not read from `HULL_FILLET`: a larger setback must not widen its own bound. This sees the inner corners (the closing
        // disc of the shaft) that the box and volume checks below do not.
        const line = rows.map((q): [number, number] => [-q.z, q.r]);
        const reachTo = (u: [number, number]) => { let d = Infinity; for (let k = 0; k + 1 < line.length; k++) { const [x0, y0] = line[k], [x1, y1] = line[k + 1], dx = x1 - x0, dy = y1 - y0, t = Math.max(0, Math.min(1, ((u[0] - x0) * dx + (u[1] - y0) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(u[0] - x0 - t * dx, u[1] - y0 - t * dy)); } return d; };
        let turn = 0; for (let k = 1; k + 1 < line.length; k++) { const u = [line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]], v = [line[k + 1][0] - line[k][0], line[k + 1][1] - line[k][1]]; turn = Math.max(turn, Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]))); }
        const cut = ultra ? 0.008 : 0.010, reach = 0.3 * cut + 1e-6, far = Math.max(...pieces.flat().map(q => reachTo([q.a, q.r])));
        ok(far <= reach, `${tag}: every forge row within ${(reach * 1000).toFixed(2)} mm of the old outline (farthest ${(far * 1000).toFixed(2)} mm, sharpest old corner ${(turn * 180 / Math.PI).toFixed(0)} deg)`);
        const marked = pieces.flat().filter(q => (q.e ?? 0) > 0 || (q.c ?? 0) > 0);
        ok(marked.length > 0 && marked.length % (F.n + 1) === 0, `${tag}: ${marked.length} marked rows, a multiple of ${F.n + 1}`);
        ok(pieces.flat().every(q => !((q.e ?? 0) > 0 && (q.c ?? 0) > 0)), `${tag}: no row is both worn and dirty`);
        const a = got.boundingBox!, b = was.boundingBox!, e = 0.014;
        ok(a.min.z >= b.min.z - 1e-4 && a.max.z <= b.max.z + 1e-4 && a.min.z - b.min.z < 0.006 && b.max.z - a.max.z < 0.006, `${tag}: z extent ${a.min.z.toFixed(4)}..${a.max.z.toFixed(4)} against old ${b.min.z.toFixed(4)}..${b.max.z.toFixed(4)}`);
        ok(a.max.x <= b.max.x + e && a.min.x >= b.min.x - e && a.max.y <= b.max.y + e && a.min.y >= b.min.y - e, `${tag}: not outside the old box`);
        ok(Math.abs(a.min.x - b.min.x) < e && Math.abs(a.max.x - b.max.x) < e && Math.abs(a.min.y - b.min.y) < e && Math.abs(a.max.y - b.max.y) < e, `${tag}: x / y extent against the old`);
        eq(wrong(got), 0, `${tag}: triangles against their normals:`);
        const ratio = volume(got) / volume(was);
        ok(ratio > 0.9 && ratio < 1.06, `${tag}: signed volume ${volume(got).toFixed(4)} against old ${volume(was).toFixed(4)} (ratio ${ratio.toFixed(3)})`);
        // the crease of the intake lip (r 0.738 at the nose): the old part has two normals there (about 90 degrees apart), the forge part must keep them
        if (key === 'dark') {
          const cw = creaseAngle(was, lipR, nose), cg = creaseAngle(got, lipR, nose);
          ok(cw.count > 0 && cw.deg > 80 && cw.deg < 100, `${tag}: the old part has the crease (${cw.count} vertices, ${cw.deg.toFixed(1)} deg)`);
          ok(cg.count >= 2 * stage && cg.deg > 80 && cg.deg < 100 && Math.abs(cg.deg - cw.deg) < 0.5, `${tag}: the forge part keeps the same crease (${cg.count} vertices, ${cg.deg.toFixed(1)} deg against old ${cw.deg.toFixed(1)})`);
        }
      }
    }
    // both parts of one engine in one `hullTurns`, added as `gyre` adds them: below 24 in the old order, from 24 one bucket each with its own paint mode
    for (const stage of [14, 23, 24, 40]) {
      const old = new PartBuilder(); for (const c of cases) old.add(c.key, lathe(c.rows, stage, c.mode));
      const pb = new PartBuilder(), ht = hullTurns(pb, stage); for (const c of cases) ht.add(c.key, c.rows, stage, c.mode); ht.done();
      const x = pb.build(), y = old.build();
      eq([...x.keys()].sort(), [...y.keys()].sort(), `stage ${stage}: buckets:`);
      if (stage < 24) { for (const k of y.keys()) eq(arr(x.get(k)!), arr(y.get(k)!), `stage ${stage}: ${k} in the old order:`); continue; }
      for (const c of cases) {
        eq(tri(x.get(c.key)!), hullPieces(c.rows, stage).reduce((s2, q) => s2 + 2 * stage * (q.length - 1), 0), `stage ${stage}: ${c.key} bucket holds its part:`);
        const liv = x.get(c.key)!.attributes.aLiv as THREE.BufferAttribute | undefined;
        ok(!!liv, `stage ${stage}: ${c.key} carries aLiv`);
        if (liv) { const modes = new Set<number>(); for (let i = 0; i < liv.count; i++) modes.add(liv.getZ(i)); eq([...modes], [c.mode], `stage ${stage}: ${c.key} paint mode ${c.mode} kept:`); }
      }
    }
  });

  // ---- 3A-5j: the four swept vanes of gyre (Nautil) as partial turns on the forge; on Hoch with the lean rounding (one chamfer step, no guard rows) ------------
  test('pods: 3A-5j gyre vanes by stage: old partial lathe calls below 24 in the same order, forge from 24 (lean rounding on Hoch: 8 + 2 rows per vane, the full rounding from 40), same arcs and ends, inside the old box, outward normals, paint modes 0 and 3 in one bucket; `fillet` keeps its guard rows by default; every parameter comes from the one definition `gyreVane`', () => {
    const tri = (g: THREE.BufferGeometry) => g.index!.count / 3;
    const arr = (g: THREE.BufferGeometry) => Array.from(g.attributes.position.array as Float32Array);
    const wrong = (g: THREE.BufferGeometry) => {
      const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, ix = g.index!;
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), fn = new THREE.Vector3(), vn = new THREE.Vector3();
      let bad = 0;
      for (let t = 0; t < ix.count; t += 3) {
        const i = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)];
        a.fromBufferAttribute(p, i[0]); b.fromBufferAttribute(p, i[1]); c.fromBufferAttribute(p, i[2]);
        fn.crossVectors(b.clone().sub(a), c.clone().sub(a));
        if (fn.lengthSq() < 1e-14) continue;
        vn.set(0, 0, 0); for (const k of i) vn.add(new THREE.Vector3().fromBufferAttribute(n, k));
        if (fn.dot(vn) <= 0) bad++;
      }
      return bad;
    };
    const radialMean = (g: THREE.BufferGeometry) => {
      const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
      let s = 0;
      for (let i = 0; i < p.count; i++) { const l = Math.hypot(p.getX(i), p.getY(i)) || 1; s += (n.getX(i) * p.getX(i) + n.getY(i) * p.getY(i)) / l; }
      return s / p.count;
    };
    const TAU = Math.PI * 2, phi = (x: number, y: number) => ((Math.atan2(x, y) % TAU) + TAU) % TAU;
    /** angle of a vertex inside a window that starts at `a`, in (-pi, pi]: 0 = start of the window, `span` = its end */
    const into = (x: number, y: number, a: number) => { let d = (phi(x, y) - a) % TAU; if (d < 0) d += TAU; return d > TAU - 1e-5 ? d - TAU : d; };
    const vanes = [0, 1, 2, 3].map(gyreVane);
    // the definition itself (data, not machinery): four vanes a quarter turn apart, each a shell of 5 rows and a band of 2 rows, the paint modes 0 and 3 alternating from vane to vane
    eq(vanes.map(v => v.parts.map(q => `${q.rows.length}:${q.mode}`)), [['5:3', '2:0'], ['5:0', '2:3'], ['5:3', '2:0'], ['5:0', '2:3']], 'two parts per vane, their rows and paint modes:');
    eq(vanes.map(v => v.span), [1.396, 1.396, 1.396, 1.396], 'span of every vane:');
    ok(vanes.every((v, i) => Math.abs(v.a - (i * Math.PI / 2 - 0.698)) < 1e-12), 'start angles i pi/2 - 0.698');
    ok(vanes.every(v => v.parts.every(q => q.rows.every(r => !r.hard))), 'no crease row on a vane');
    for (const stage of [14, 23, 24, 28, 39, 40, 64]) {
      const hi = stage >= 24, ultra = stage >= 40, m = hi ? 12 : 6, tag = `stage ${stage} (m ${m})`;
      const old = new PartBuilder();
      for (const v of vanes) for (const q of v.parts) old.add('hull', lathe(q.rows, m, q.mode, v.a, v.span));
      const was = old.build().get('hull')!;
      const pb = new PartBuilder(), ht = hullTurns(pb, stage);
      for (const v of vanes) for (const q of v.parts) ht.add('hull', q.rows, m, q.mode, v.a, v.span, true);
      ht.done();
      const out = pb.build(), got = out.get('hull')!;
      eq([...out.keys()], ['hull'], `${tag}: one bucket:`);
      eq(Object.keys(got.attributes).sort(), Object.keys(was.attributes).sort(), `${tag}: attributes:`);
      if (!hi) { eq(arr(got), arr(was), `${tag}: the old partial lathe calls, bit for bit:`); eq(tri(got), 480 / 2 * 1, `${tag}: 240 triangles (6 columns):`); continue; }
      // rows of the two parts: lean below 40 (corners get 2 rows, no guard rows), the full rounding from 40 (`lean` does not change it)
      const shell = hullProfile(vanes[0].parts[0].rows, stage, true), band = hullProfile(vanes[0].parts[1].rows, stage, true);
      const full = hullProfile(vanes[0].parts[0].rows, stage);
      if (!ultra) {
        eq([shell.length, band.length], [8, 2], `${tag}: lean rows 2 ends + 3 corners x 2, band 2:`);
        ok(shell.slice(1, -1).every(q => (q.e ?? 0) > 0 || (q.c ?? 0) > 0), `${tag}: every inner row of the shell is a marked arc row (no guard row)`);
        ok(full.length > shell.length, `${tag}: the full rounding would have ${full.length} rows`);
        eq(tri(got), 4 * 2 * m * (shell.length - 1 + band.length - 1), `${tag}: triangles 4 x 2 m (rows - 1):`);
        eq(tri(got), 768, `${tag}: 768 triangles against the old 480 (measured in session 12):`);
      } else {
        eq(hullProfile(vanes[0].parts[0].rows, stage, true), full, `${tag}: lean changes nothing from 40:`);
        ok(shell.some((q, i) => i > 0 && i < shell.length - 1 && !(q.e ?? 0) && !(q.c ?? 0)), `${tag}: the full rounding keeps its guard rows`);
        eq(tri(got), 4 * 2 * m * (shell.length - 1 + band.length - 1), `${tag}: triangles 4 x 2 m (rows - 1):`);
      }
      eq(tri(was), 480, `${tag}: the old part has 480 triangles:`);
      // arcs: every vertex lies in exactly one vane's window [a, a + span]; every vane's arc reaches both ends; the modes of a window
      const p = got.attributes.position as THREE.BufferAttribute, liv = got.attributes.aLiv as THREE.BufferAttribute | undefined;
      ok(!!liv, `${tag}: aLiv`);
      let inWin = 0;
      vanes.forEach((v, i) => {
        let lo = 1e9, up = -1e9, n = 0, c0 = 0, c3 = 0;
        for (let k = 0; k < p.count; k++) {
          const d = into(p.getX(k), p.getY(k), v.a);
          if (d >= -1e-5 && d <= v.span + 1e-5) { n++; lo = Math.min(lo, d); up = Math.max(up, d); if (liv) { const z = liv.getZ(k); if (z === 0) c0++; else if (z === 3) c3++; } }
        }
        ok(Math.abs(lo) < 1e-4 && Math.abs(up - v.span) < 1e-4, `${tag}, vane ${i}: arc ${lo.toFixed(5)}..${up.toFixed(5)} against 0..${v.span}`);
        ok(c0 + c3 === n, `${tag}, vane ${i}: only the paint modes 0 and 3`);
        // the shell (5 rows, more vertices) takes mode 3 on even vanes and mode 0 on odd ones, the band the other
        ok(i % 2 ? c0 > c3 && c3 > 0 : c3 > c0 && c0 > 0, `${tag}, vane ${i}: modes 0 / 3 = ${c0} / ${c3}`);
        inWin += n;
      });
      eq(inWin, p.count, `${tag}: every vertex lies in one vane's window:`);
      // size: the ends are the old ends, nothing outside the old rows' box (a convex corner may round off by a few millimetres)
      const rows = vanes[0].parts.flatMap(q => q.rows), rmin = Math.min(...rows.map(q => q.r)), rmax = Math.max(...rows.map(q => q.r));
      let gmin = 1e9, gmax = -1e9; for (let k = 0; k < p.count; k++) { const r = Math.hypot(p.getX(k), p.getY(k)); gmin = Math.min(gmin, r); gmax = Math.max(gmax, r); }
      ok(gmin >= rmin - 1e-5 && gmax <= rmax + 1e-5 && Math.abs(gmin - rmin) < 1e-4 && rmax - gmax < 4e-3, `${tag}: radius ${gmin.toFixed(4)}..${gmax.toFixed(4)} inside ${rmin}..${rmax}`);
      const a = got.boundingBox!, b = was.boundingBox!;
      ok(Math.abs(a.min.z - b.min.z) < 1e-4 && Math.abs(a.max.z - b.max.z) < 1e-4, `${tag}: z extent ${a.min.z.toFixed(4)}..${a.max.z.toFixed(4)} = old ${b.min.z.toFixed(4)}..${b.max.z.toFixed(4)}`);
      eq(wrong(got), 0, `${tag}: triangles against their normals:`);
      const rg = radialMean(got), rw = radialMean(was);
      ok(rg > 0.5 && Math.abs(rg - rw) < 0.2, `${tag}: mean radial normal ${rg.toFixed(3)} against old ${rw.toFixed(3)}`);
    }
    // the eight vane parts are symmetric as a set (a mirrored turn maps vane 1 onto 3 with the same modes): one asymmetric arc, 0.3 .. 0.8 from +y towards +x, with the lean rounding
    for (const stage of [24, 39, 40]) {
      const rows = vanes[0].parts[0].rows;
      const pb = new PartBuilder(), ht = hullTurns(pb, stage); ht.add('hull', rows, 4, 0, 0.3, 0.5, true); ht.done();
      const old = new PartBuilder(); old.add('hull', lathe(rows, 4, 0, 0.3, 0.5));
      const g = pb.build().get('hull')!, w = old.build().get('hull')!, p = g.attributes.position as THREE.BufferAttribute;
      let lo = 1e9, up = -1e9;
      for (let k = 0; k < p.count; k++) { const f = phi(p.getX(k), p.getY(k)); lo = Math.min(lo, f); up = Math.max(up, f); }
      ok(Math.abs(lo - 0.3) < 1e-4 && Math.abs(up - 0.8) < 1e-4, `stage ${stage}: single arc ${lo.toFixed(5)}..${up.toFixed(5)} against 0.3..0.8`);
      const a = g.boundingBox!, b = w.boundingBox!, e = 1e-3;
      ok(Math.abs(a.min.x - b.min.x) < e && Math.abs(a.max.x - b.max.x) < e && Math.abs(a.min.y - b.min.y) < e && Math.abs(a.max.y - b.max.y) < e, `stage ${stage}: single arc x / y extent against the old`);
    }
    // `lean` is off by default: every earlier caller (3A-5f .. 3A-5i) keeps the full rounding, with guard rows, on Hoch and Ultra
    for (const stage of [24, 28, 39, 40, 64]) {
      const rows = vanes[0].parts[0].rows;
      eq(hullPieces(rows, stage), hullPieces(rows, stage, false), `stage ${stage}: hullPieces without \`lean\` = with false:`);
      eq(hullProfile(rows, stage), hullProfile(rows, stage, false), `stage ${stage}: hullProfile without \`lean\` = with false:`);
      const pb = new PartBuilder(), ht = hullTurns(pb, stage); ht.add('hull', rows, 6, 0, 0.3, 0.5); ht.done();
      eq(tri(pb.build().get('hull')!), 2 * 6 * (hullProfile(rows, stage).length - 1), `stage ${stage}: \`add\` without \`lean\` builds the full profile:`);
    }
    // `fillet` itself: the guard rows stay the default, `false` drops exactly two per corner and keeps the arcs and their marks
    const sq: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const withG = fillet(sq, 0.01, 2), explicit = fillet(sq, 0.01, 2, true), lean = fillet(sq, 0.01, 2, false);
    eq(withG, explicit, 'fillet: guards are the default:');
    eq([withG.length, lean.length], [2 + 2 * (3 + 2), 2 + 2 * 3], 'fillet: 2 + 2 x (3 arc rows + 2 guards), without guards 2 + 2 x 3:');
    eq(lean.filter(q => (q.e ?? 0) > 0 || (q.c ?? 0) > 0).length, 6, 'fillet without guards: all six arc rows keep their marks:');
    eq(lean, withG.filter(q => (q.e ?? 0) > 0 || (q.c ?? 0) > 0 || q === withG[0] || q === withG[withG.length - 1]), 'fillet without guards = the same rows minus the unmarked inner ones:');
  });

  // ---- 3A-5k: the open lines (hoses and pipes) of the foundry engines on the forge; the old counts, no caps -------------------------------------------------
  test('pods: 3A-5k lineTube by stage: the old tube call below 24 (same positions), forge from 24 with the old path and ring counts (same triangles, ends, area), inside the old box, outward normals, one bucket, matrix applied', () => {
    const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const tri = (g: THREE.BufferGeometry) => g.index!.count / 3;
    const arr = (g: THREE.BufferGeometry) => Array.from(g.attributes.position.array as Float32Array);
    const area = (g: THREE.BufferGeometry) => {
      const p = g.attributes.position as THREE.BufferAttribute, ix = g.index!, a = V3(0, 0, 0), b = V3(0, 0, 0), c = V3(0, 0, 0);
      let t = 0;
      for (let i = 0; i < ix.count; i += 3) { a.fromBufferAttribute(p, ix.getX(i)); b.fromBufferAttribute(p, ix.getX(i + 1)); c.fromBufferAttribute(p, ix.getX(i + 2)); t += b.clone().sub(a).cross(c.clone().sub(a)).length() / 2; }
      return t;
    };
    const wrong = (g: THREE.BufferGeometry) => {
      const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, ix = g.index!;
      const a = V3(0, 0, 0), b = V3(0, 0, 0), c = V3(0, 0, 0), fn = V3(0, 0, 0), vn = V3(0, 0, 0);
      let bad = 0;
      for (let t = 0; t < ix.count; t += 3) {
        const i = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)];
        a.fromBufferAttribute(p, i[0]); b.fromBufferAttribute(p, i[1]); c.fromBufferAttribute(p, i[2]);
        fn.crossVectors(b.clone().sub(a), c.clone().sub(a));
        if (fn.lengthSq() < 1e-14) continue;
        vn.set(0, 0, 0); for (const k of i) vn.add(V3(0, 0, 0).fromBufferAttribute(n, k));
        if (fn.dot(vn) <= 0) bad++;
      }
      return bad;
    };
    /** vertices of the closing ring at a line end: all within `r` (plus a hair) of the end point */
    const ring = (g: THREE.BufferGeometry, e: THREE.Vector3, r: number) => {
      const p = g.attributes.position as THREE.BufferAttribute, q = V3(0, 0, 0);
      let k = 0;
      for (let i = 0; i < p.count; i++) if (q.fromBufferAttribute(p, i).distanceTo(e) < r * 1.002) k++;
      return k;
    };
    // the real parameters of the five line calls of `cryofan` (GPT-01), `triad` (Silex) and `gyre` (Nautil) in podFoundry.ts, mirror side s = 1
    const sites = [
      { name: 'cryofan copper', key: 'copper' as const, r: 0.072, segs: (h: boolean) => h ? 24 : 7, rad: (h: boolean) => h ? 8 : 5,
        pts: [V3(0.922, 0.73, 2.352), V3(1.071, 0.741, 2.731), V3(1.035, 0.684, 4.127), V3(1.016, 0.417, 4.476), V3(0.84, 0.129, 4.821)] },
      { name: 'triad copper', key: 'copper' as const, r: 0.051, segs: (h: boolean) => h ? 22 : 6, rad: () => 6,
        pts: [V3(0.15, 0.648, -2.77), V3(0.258, 1.052, -1.138), V3(0.236, 1.001, 0.596), V3(0.167, 0.81, 1.94)] },
      { name: 'gyre rubber (long)', key: 'rubber' as const, r: 0.082, segs: (h: boolean, u: boolean) => u ? 32 : h ? 20 : 9, rad: (h: boolean) => h ? 12 : 7,
        pts: [V3(0.71, 0.417, 1.876), V3(1.119, 0.471, 1.428), V3(1.289, 0.413, 0.584), V3(1.127, 0.406, -0.412), V3(1.294, 0.289, -1.15), V3(0.742, 0.3, -1.92)] },
      { name: 'gyre copper', key: 'copper' as const, r: 0.054, segs: (h: boolean) => h ? 20 : 8, rad: (h: boolean) => h ? 8 : 5,
        pts: [V3(0.483, 0.539, -2.571), V3(0.721, 0.661, -1.379), V3(0.565, 0.866, -0.392), V3(0.472, 0.706, 1.098), V3(0.41, 0.721, 1.895)] },
      { name: 'gyre rubber (short)', key: 'rubber' as const, r: 0.041, segs: () => 8, rad: () => 6,
        pts: [V3(1.023, 0.774, -1.17), V3(0.86, 0.919, -1.078), V3(0.49, 0.613, -1.064)] },
    ];
    const turn = new THREE.Matrix4().makeRotationY(0.7).setPosition(0.3, -0.2, 1.1);
    const mirror = new THREE.Matrix4().makeScale(-1, 1, 1).multiply(turn);
    for (const stage of [14, 23, 24, 28, 39, 40, 64]) {
      const hi = stage >= 24, ultra = stage >= 40;
      for (const s of sites) for (const [mn, m] of [['turned', turn], ['mirrored', mirror], ['none', undefined]] as const) {
        const tag = `stage ${stage} ${s.name} (${mn})`, segs = s.segs(hi, ultra), rad = s.rad(hi);
        const old = new PartBuilder(); withTess(stage, () => old.add(s.key, tube(s.pts, s.r, segs, rad), m));
        const was = old.build().get(s.key)!;
        const pb = new PartBuilder(); withTess(stage, () => lineTube(pb, s.key, s.pts, s.r, segs, rad, stage, m));
        const out = pb.build(), got = out.get(s.key)!;
        eq([...out.keys()], [s.key], `${tag}: one bucket:`);
        if (stage < 24) {
          eq(arr(got), arr(was), `${tag}: below 24 the old tube call, bit for bit:`);
          eq(Array.from(got.index!.array), Array.from(was.index!.array), `${tag}: below 24 the old index:`);
          continue;
        }
        // the counts of the forge hose are the old ones: `tubeCounts` against the parameters of a real `TubeGeometry`
        const par = (withTess(stage, () => tube(s.pts, s.r, segs, rad)) as any).parameters;
        eq(withTess(stage, () => tubeCounts(s.r, segs, rad)), { n: par.tubularSegments, nr: par.radialSegments }, `${tag}: tubeCounts = the counts of the old tube:`);
        eq(tri(got), tri(was), `${tag}: same triangle count (no caps):`);
        ok(Math.abs(area(got) / area(was) - 1) < 0.002, `${tag}: surface area within 0.2 % (${(area(got) / area(was) - 1).toFixed(5)})`);
        const a = got.boundingBox!, b = was.boundingBox!, e = 0.01;
        ok(a.min.distanceTo(b.min) < e * 1.8 && a.max.distanceTo(b.max) < e * 1.8, `${tag}: inside the old box (1 cm)`);
        eq(wrong(got), 0, `${tag}: outward normals:`);
        for (const [end, name] of [[s.pts[0], 'start'], [s.pts[s.pts.length - 1], 'end']] as const) {
          const E = m ? end.clone().applyMatrix4(m) : end.clone();
          eq(ring(got, E, s.r), ring(was, E, s.r), `${tag}: ${name} ring (vertices at the end point):`);
          ok(ring(got, E, s.r) >= par.radialSegments, `${tag}: ${name} ring exists`);
        }
        // the texture runs along the line from the start to the end: `v` of the end ring is larger by about the length in tiles (a reversed path would flip it)
        const vAt = (g: THREE.BufferGeometry, e: THREE.Vector3) => {
          const p = g.attributes.position as THREE.BufferAttribute, t = g.attributes.uv as THREE.BufferAttribute, q = V3(0, 0, 0);
          let k = 0, sum = 0; for (let i = 0; i < p.count; i++) if (q.fromBufferAttribute(p, i).distanceTo(e) < s.r * 1.002) { k++; sum += t.getY(i); }
          return sum / Math.max(1, k);
        };
        const E0 = m ? s.pts[0].clone().applyMatrix4(m) : s.pts[0].clone(), E1 = m ? s.pts[s.pts.length - 1].clone().applyMatrix4(m) : s.pts[s.pts.length - 1].clone();
        const lenTiles = new THREE.CatmullRomCurve3(s.pts, false, 'centripetal').getLength() / TILE;
        ok(vAt(got, E1) - vAt(got, E0) > 0.7 * lenTiles, `${tag}: v grows from the start ring to the end ring (${(vAt(got, E1) - vAt(got, E0)).toFixed(3)} of ${lenTiles.toFixed(3)} tiles)`);
        const nm = got.attributes.normal as THREE.BufferAttribute;
        let worst = 0; for (let i = 0; i < nm.count; i++) worst = Math.max(worst, Math.abs(Math.hypot(nm.getX(i), nm.getY(i), nm.getZ(i)) - 1));
        ok(worst < 1e-3 && !arr(got).some(v => !Number.isFinite(v)), `${tag}: finite positions, unit normals (${worst.toExponential(1)})`);
      }
    }
  });

  // ---- 3A-5k-2a: `MB.box` with n = 0 is the plain box (before: NaN positions) ------------------------------------------------------------------------------
  test('pods: 3A-5k-2a MB.box plain (n = 0): 12 triangles, exact size, closed and outward, no NaN, same triangles as the old plain rbox; n >= 1 unchanged (108 / 300)', () => {
    const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const tri = (g: THREE.BufferGeometry) => g.index!.count / 3;
    const finite = (g: THREE.BufferGeometry) => Array.from(g.attributes.position.array as Float32Array).every(Number.isFinite) && Array.from(g.attributes.normal.array as Float32Array).every(Number.isFinite);
    const wrong = (g: THREE.BufferGeometry) => {
      const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, ix = g.index!;
      const a = V3(0, 0, 0), b = V3(0, 0, 0), c = V3(0, 0, 0), fn = V3(0, 0, 0), vn = V3(0, 0, 0);
      let bad = 0;
      for (let t = 0; t < ix.count; t += 3) {
        const i = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)];
        a.fromBufferAttribute(p, i[0]); b.fromBufferAttribute(p, i[1]); c.fromBufferAttribute(p, i[2]);
        fn.crossVectors(b.clone().sub(a), c.clone().sub(a));
        vn.set(0, 0, 0); for (const k of i) vn.add(V3(0, 0, 0).fromBufferAttribute(n, k));
        if (fn.lengthSq() < 1e-14 || fn.dot(vn) <= 0) bad++;
      }
      return bad;
    };
    const sizes: [number, number, number][] = [[0.083, 0.27, 0.067], [0.051, 0.041, 0.17], [0.554, 0.119, 0.464], [0.2, 0.2, 0.2]];
    for (const [w, h, d] of sizes) {
      const tag = `${w} x ${h} x ${d}`;
      for (const b of [0, 0.0005, 0.008, 0.5]) {
        const g = new MB(1, 64).use(MAT.steel).box(w, h, d, b, 0).build(); g.computeBoundingBox();
        eq(tri(g), 12, `${tag} b ${b}: 12 triangles:`);
        eq(g.attributes.position.count, 24, `${tag} b ${b}: 24 vertices:`);
        ok(finite(g), `${tag} b ${b}: finite positions and normals`);
        const bb = g.boundingBox!, e = 1e-6;
        ok(Math.abs(bb.max.x - bb.min.x - w) < e && Math.abs(bb.max.y - bb.min.y - h) < e && Math.abs(bb.max.z - bb.min.z - d) < e, `${tag} b ${b}: exact size`);
        eq(wrong(g), 0, `${tag} b ${b}: outward normals:`);
        ok(Math.abs(volume(g) - w * h * d) < 1e-9, `${tag} b ${b}: closed box, volume ${volume(g).toExponential(4)} against ${(w * h * d).toExponential(4)}`);
      }
      // the same triangle count as the old plain rbox of a small part, and the same size
      const old = withTess(28, () => rbox(w, h, d)), oc = old.attributes.position.count / 3;
      if (oc === 12) {
        old.computeBoundingBox();
        const g = new MB(1, 64).use(MAT.steel).box(w, h, d, 0, 0).build(); g.computeBoundingBox();
        ok(old.boundingBox!.min.distanceTo(g.boundingBox!.min) < 1e-6 && old.boundingBox!.max.distanceTo(g.boundingBox!.max) < 1e-6, `${tag}: same box as the old plain rbox`);
      }
    }
    // n >= 1 is the old chamfered path, untouched: 108 triangles for n = 1, 300 for n = 2 (the default), equal positions for the default and an explicit 2
    const a = new MB(1, 256).use(MAT.steel).box(0.3, 0.2, 0.4, 0.01).build(), b2 = new MB(1, 256).use(MAT.steel).box(0.3, 0.2, 0.4, 0.01, 2).build(), c1 = new MB(1, 256).use(MAT.steel).box(0.3, 0.2, 0.4, 0.01, 1).build();
    eq([tri(a), tri(b2), tri(c1)], [300, 300, 108], 'default n = 2 (300), n = 1 (108):');
    eq(Array.from(a.attributes.position.array as Float32Array), Array.from(b2.attributes.position.array as Float32Array), 'the default is n = 2, bit for bit:');
    ok(finite(a) && finite(c1), 'chamfered boxes finite');
    // the matrix of `at` applies to the plain box too (a quarter turn about z swaps the x and y extents)
    const m = new MB(1, 64).use(MAT.steel); m.at(1, 2, 3, 0, 0, Math.PI / 2); m.box(0.2, 0.5, 0.1, 0, 0); m.pop();
    const g = m.build(); g.computeBoundingBox();
    const sz = g.boundingBox!.getSize(V3(0, 0, 0)), ct = g.boundingBox!.getCenter(V3(0, 0, 0));
    ok(Math.abs(sz.x - 0.5) < 1e-5 && Math.abs(sz.y - 0.2) < 1e-5 && Math.abs(sz.z - 0.1) < 1e-5 && ct.distanceTo(V3(1, 2, 3)) < 1e-5, `plain box follows the matrix (size ${sz.x.toFixed(3)} x ${sz.y.toFixed(3)} x ${sz.z.toFixed(3)} at ${ct.x.toFixed(2)}, ${ct.y.toFixed(2)}, ${ct.z.toFixed(2)})`);
  });

  // ---- 3A-5k-2b: the boxes and fins of `triad` (Silex) on the forge ------------------------------------------------------------------------------------------
  test('pods: 3A-5k-2b lineBox and lineFin by stage: the old rbox / foil calls below 24 bit for bit, forge from 24 (boxes: exactly the old triangles, box and volume; fins: the outline pushed out by the old bevel, so the old box and volume, rounded with a chamfer, more triangles), outward normals, one bucket, matrix and paint channel applied; `growPolygon` mitres and caps', () => {
    const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const tri = (g: THREE.BufferGeometry) => g.index!.count / 3;
    const arr = (g: THREE.BufferGeometry) => Array.from(g.attributes.position.array as Float32Array);
    const wrong = (g: THREE.BufferGeometry) => {
      const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, ix = g.index!;
      const a = V3(0, 0, 0), b = V3(0, 0, 0), c = V3(0, 0, 0), fn = V3(0, 0, 0), vn = V3(0, 0, 0);
      let bad = 0;
      for (let t = 0; t < ix.count; t += 3) {
        const i = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)];
        a.fromBufferAttribute(p, i[0]); b.fromBufferAttribute(p, i[1]); c.fromBufferAttribute(p, i[2]);
        fn.crossVectors(b.clone().sub(a), c.clone().sub(a));
        if (fn.lengthSq() < 1e-14) continue;
        vn.set(0, 0, 0); for (const k of i) vn.add(V3(0, 0, 0).fromBufferAttribute(n, k));
        if (fn.dot(vn) <= 0) bad++;
      }
      return bad;
    };
    /** Like `wrong`, but by area: at the sharpest tips of a fin (under 10 degrees) `MB.extrude` leaves a few slivers of 1 to 3 mm2 whose vertex normals cancel (found in session 15, not
     *  visible). A reversed cap or wall would be square decimetres, so: no flipped triangle above 0.2 cm2, and the flipped area as a whole under 0.3 cm2. */
    const flipped = (g: THREE.BufferGeometry) => {
      const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, ix = g.index!;
      const a = V3(0, 0, 0), b = V3(0, 0, 0), c = V3(0, 0, 0), fn = V3(0, 0, 0), vn = V3(0, 0, 0);
      let big = 0, area = 0;
      for (let t = 0; t < ix.count; t += 3) {
        const i = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)];
        a.fromBufferAttribute(p, i[0]); b.fromBufferAttribute(p, i[1]); c.fromBufferAttribute(p, i[2]);
        fn.crossVectors(b.clone().sub(a), c.clone().sub(a));
        if (fn.lengthSq() < 1e-14) continue;
        vn.set(0, 0, 0); for (const k of i) vn.add(V3(0, 0, 0).fromBufferAttribute(n, k));
        if (fn.dot(vn) <= 0) { const A = fn.length() / 2; area += A; if (A > 2e-5) big++; }
      }
      return { big, area };
    };
    const near = (a: THREE.Box3, b: THREE.Box3, e: number) => a.min.distanceTo(b.min) < e && a.max.distanceTo(b.max) < e;
    const area = (g: THREE.BufferGeometry) => {
      const p = g.attributes.position as THREE.BufferAttribute, ix = g.index!, a = V3(0, 0, 0), b = V3(0, 0, 0), c = V3(0, 0, 0);
      let t = 0;
      for (let i = 0; i < ix.count; i += 3) { a.fromBufferAttribute(p, ix.getX(i)); b.fromBufferAttribute(p, ix.getX(i + 1)); c.fromBufferAttribute(p, ix.getX(i + 2)); t += b.clone().sub(a).cross(c.clone().sub(a)).length() / 2; }
      return t;
    };
    // ---- growPolygon: mitre corners, either winding, concave corners, capped tips
    const r6 = (l: [number, number][]) => l.map((q) => q.map((v) => Math.round(v * 1e6) / 1e6));
    const sq: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
    eq(r6(growPolygon(sq, 0.1)), [[-0.1, -0.1], [1.1, -0.1], [1.1, 1.1], [-0.1, 1.1]], 'growPolygon: a counter-clockwise square grows by 0.1 on every side:');
    eq(r6(growPolygon([...sq].reverse(), 0.1)), [[-0.1, 1.1], [1.1, 1.1], [1.1, -0.1], [-0.1, -0.1]], 'growPolygon: the same for the clockwise order:');
    const el: [number, number][] = [[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]];
    eq(r6(growPolygon(el, 0.1))[3], [1.1, 1.1], 'growPolygon: the concave corner of an L moves into the notch:');
    eq(r6(growPolygon([...el].reverse(), 0.1))[2], [1.1, 1.1], 'growPolygon: the same concave corner for the clockwise order:');
    const spike = growPolygon([[0, 0], [10, 0.4], [0, 0.8]], 0.1), tip = Math.hypot(spike[1][0] - 10, spike[1][1] - 0.4);
    ok(tip > 0.1 && tip <= 0.1 * Math.SQRT2 + 1e-9, `growPolygon: a sharp tip grows by at most sqrt(2) d like the old bevel (${tip.toFixed(4)}), no spike`);
    // ---- boxes: the four real box sites of `triad` (podFoundry.ts L131, L144, L134 with rotateX(-0.42), L138 with the radius 0.009)
    const boxes = [
      { name: 'steel block (L131)', key: 'steel' as const, dim: [0.554, 0.119, 0.464] as [number, number, number], rb: 108 },
      { name: 'glow bar (L144)', key: 'glow' as const, dim: [0.093, 0.147, 1.87] as [number, number, number], rb: 108 },
      { name: 'clamp (L134, rx -0.42)', key: 'steel' as const, dim: [0.083, 0.27, 0.067] as [number, number, number], rx: -0.42, rb: 12 },
      { name: 'plate (L138, r 0.009)', key: 'dark' as const, dim: [0.257, 0.061, 0.13] as [number, number, number], r: 0.009, rb: 12 },
    ];
    const turn = new THREE.Matrix4().makeRotationY(0.7).setPosition(0.3, -0.2, 1.1);
    const mirror = new THREE.Matrix4().makeScale(-1, 1, 1).multiply(turn);
    for (const stage of [14, 23, 24, 28, 39, 40, 64]) {
      for (const s of boxes) for (const [mn, m] of [['turned', turn], ['mirrored', mirror], ['none', undefined]] as const) {
        const tag = `stage ${stage} ${s.name} (${mn})`;
        const old = new PartBuilder(); withTess(stage, () => { const g = rbox(s.dim[0], s.dim[1], s.dim[2], s.r ?? 0.04); if (s.rx) g.rotateX(s.rx); old.add(s.key, g, m); });
        const was = old.build().get(s.key)!;
        const pb = new PartBuilder(); withTess(stage, () => lineBox(pb, s.key, s.dim, stage, m, { r: s.r, rx: s.rx }));
        const out = pb.build(), got = out.get(s.key)!;
        eq([...out.keys()], [s.key], `${tag}: one bucket:`);
        if (stage < 24) {
          eq(arr(got), arr(was), `${tag}: below 24 the old rbox call, bit for bit:`);
          eq(Array.from(got.index!.array), Array.from(was.index!.array), `${tag}: below 24 the old index:`);
          continue;
        }
        eq(tri(was), s.rb, `${tag}: the old box has ${s.rb} triangles:`);
        eq(tri(got), tri(was), `${tag}: same triangle count:`);
        eq(boxPlan(s.dim[0], s.dim[1], s.dim[2], s.r ?? 0.04).plain, s.rb === 12, `${tag}: boxPlan = the plain / chamfered decision of rbox:`);
        ok(near(got.boundingBox!, was.boundingBox!, 1e-4), `${tag}: same box as the old rbox`);
        ok(Math.abs(volume(got) / volume(was) - 1) < 0.002, `${tag}: same volume (${(volume(got) / volume(was) - 1).toFixed(5)})`);
        eq(wrong(got), 0, `${tag}: outward normals:`);
      }
    }
    // ---- fins: the five real fins of `triad` (podFoundry.ts L126 to L130; SEC = paint channel 3) and one thin fin (gpt01, depth 0.097: the old tapered foil, stays old)
    const fins = [
      { name: 'dark', key: 'dark' as const, depth: 0.377, mode: 0, pts: [[-2.72, 0.7], [-1.06, 1.218], [2.72, 1.193], [4.313, 0.872], [1.601, 0.796], [1.337, 0.409], [-1.133, 0.464]] as [number, number][] },
      { name: 'hull', key: 'hull' as const, depth: 0.404, mode: 0, pts: [[-2.892, 0.675], [-1.433, 1.304], [1.168, 1.508], [4.488, 0.909], [2.018, 0.975], [-0.696, 0.942]] as [number, number][] },
      { name: 'hull SEC', key: 'hull' as const, depth: 0.435, mode: 3, pts: [[1.236, 1.497], [1.891, 1.382], [4.428, 0.913], [3.231, 1.012]] as [number, number][] },
      { name: 'hull SEC (rear)', key: 'hull' as const, depth: 0.452, mode: 3, pts: [[-1.2, 0.919], [-0.99, 1.382], [-0.58, 1.402], [-0.832, 0.935]] as [number, number][] },
      { name: 'glow', key: 'glow' as const, depth: 0.448, mode: 0, pts: [[1.28, 1.075], [4.111, 0.931], [2.254, 1.123], [1.321, 1.157]] as [number, number][] },
    ];
    const thin = { name: 'thin foil (depth 0.097)', key: 'hull' as const, depth: 0.097, mode: 3, pts: [[3.15, 1.043], [4.039, 1.641], [4.451, 1.641], [4.162, 0.914]] as [number, number][] };
    const spin = -Math.PI / 2;
    for (const stage of [14, 23, 24, 28, 39, 40, 64]) {
      for (const s of [...fins, thin]) for (const [mn, m] of [['turned', turn], ['mirrored', mirror], ['none', undefined]] as const) {
        const tag = `stage ${stage} fin ${s.name} (${mn})`;
        const old = new PartBuilder(); withTess(stage, () => old.add(s.key, foil(s.pts, s.depth, 0.012).rotateY(spin), m, s.mode ? [0, 0, s.mode] : undefined));
        const was = old.build().get(s.key)!;
        const pb = new PartBuilder(); withTess(stage, () => lineFin(pb, s.key, s.pts, s.depth, stage, m, s.mode));
        const out = pb.build(), got = out.get(s.key)!;
        eq([...out.keys()], [s.key], `${tag}: one bucket:`);
        if (stage < 24 || s === thin) {
          eq(arr(got), arr(was), `${tag}: the old foil call, bit for bit (below 24, or a thin fin on every stage):`);
          eq(Array.from(got.index!.array), Array.from(was.index!.array), `${tag}: the old index:`);
          eq(Array.from(got.attributes.aLiv.array), Array.from(was.attributes.aLiv.array), `${tag}: the old paint channel:`);
          continue;
        }
        ok(tri(got) >= 150 && tri(got) <= 360 && tri(got) > tri(was), `${tag}: forge extrusion with rounded corners, ${tri(was)} -> ${tri(got)} triangles`);
        ok(near(got.boundingBox!, was.boundingBox!, 0.015), `${tag}: same box as the old fin (1.5 cm: the rounded tips sit a few mm inside; without the pushed-out outline it is 19 to 23 mm off)`);
        const ar = area(got) / area(was) - 1, vr = volume(got) / volume(was) - 1;
        ok(Math.abs(ar) < 0.05, `${tag}: same surface area as the old fin within 5 % (${ar.toFixed(4)})`);
        // the volume of the long thin slivers (hull SEC, glow) differs more: the forge rounds their tips (measured +10.6 % and +6.8 %), the old bevel does not
        ok(Math.abs(vr) < 0.12, `${tag}: same volume as the old fin within 12 % (${vr.toFixed(4)})`);
        const fl = flipped(got);
        ok(fl.big === 0 && fl.area < 3e-5, `${tag}: outward normals (flipped slivers ${(fl.area * 1e4).toFixed(3)} cm2, none above 0.2 cm2)`);
        ok(volume(got) > 0, `${tag}: closed and outward (volume ${volume(got).toFixed(4)})`);
        const li = got.attributes.aLiv as THREE.BufferAttribute;
        let badLiv = 0; for (let i = 0; i < li.count; i++) if (li.getX(i) !== 0 || li.getY(i) !== 0 || li.getZ(i) !== s.mode) badLiv++;
        eq(badLiv, 0, `${tag}: paint channel ${s.mode} on every vertex:`);
        if (!m) {
          const z = size(got);
          ok(Math.abs(z.x - (s.depth + 2 * FIN_BEVEL)) < 1e-3, `${tag}: the thin axis is x and as thick as the old fin (${z.x.toFixed(4)} of ${(s.depth + 2 * FIN_BEVEL).toFixed(4)})`);
        }
      }
    }
  });

  // ---- 3A-5k-2c: every box of the three foundry engines goes through `lineBox`; a source guard (the triangle counts stay equal, so `check:pods` cannot see a forgotten stage) ------
  test('pods: 3A-5k-2c podFoundry boxes and fins: no raw rbox( call is left, every lineBox / lineFin call passes the stage (seg, or n inside fairing), and every box but the two chamfered blocks of triad is a plain 12-triangle box (no budget change)', () => {
    const src = readFileSync('src/game/podFoundry.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    eq((src.match(/\brbox\(/g) || []).length, 0, 'no raw rbox( call in podFoundry.ts:');
    const boxes = src.match(/lineBox\([^;]*;/g) || [];
    eq(boxes.length, 17, 'seventeen lineBox calls (triad 4, cryofan 8 with the fairing, gyre 5):');
    let chamfered = 0, plain = 0;
    for (const c of boxes) {
      ok(/^lineBox\(pb,\s*'[a-z]+',\s*\[[^\]]+\],\s*(seg|n),/.test(c), `lineBox passes the stage: ${c.slice(0, 70)}`);
      const d = /\[([^\]]+)\]/.exec(c)![1].split(',').map(Number), r = /\{ r: ([0-9.]+)/.exec(c);
      eq(d.length === 3 && d.every(Number.isFinite), true, `three numbers: ${c.slice(0, 50)}`);
      if (boxPlan(d[0], d[1], d[2], r ? Number(r[1]) : 0.04).plain) plain++; else chamfered++;
    }
    eq([chamfered, plain], [2, 15], 'exactly the two 108-triangle blocks of triad (L131, L144) are chamfered, the other fifteen are plain 12-triangle boxes:');
    const fins = src.match(/lineFin\([^;]*;/g) || [];
    eq(fins.length, 5, 'five lineFin calls (the five fins of triad):');
    for (const c of fins) ok(/\],[0-9.]+,seg,mount/.test(c), `lineFin passes the stage: ${c.slice(0, 70)}`);
  });

  // ---- 3A-5k-3a: the thin tapered fins of `cryofan` (GPT-01) on the forge ---------------------------------------------------------------------------------------------
  test('pods: 3A-5k-3a MB.extrude taper and lineFoil by stage: taper 0 = no taper bit for bit; the old foil call below 24 bit for bit; from 24 the forge extrusion on the thickness law of the old foil (faces at (thin / 2 + bevel) * (1 - 0.46 t) along the span, nothing beyond, within 2 mm of the old law), exact cap normals, a closed surface, outward walls, old box, area and volume, one bucket, paint channel and matrix applied; the three fins of cryofan (read from the source) pass the stage', () => {
    const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const tri = (g: THREE.BufferGeometry) => g.index!.count / 3;
    const arr = (g: THREE.BufferGeometry) => Array.from(g.attributes.position.array as Float32Array);
    const near = (a: THREE.Box3, b: THREE.Box3, e: number) => a.min.distanceTo(b.min) < e && a.max.distanceTo(b.max) < e;
    const c01 = (v: number) => Math.min(1, Math.max(0, v));
    /** The length of the sum of all area vectors: zero for a closed surface, however it is tilted (a crack or a gap along a tilted cap leaves a remainder). */
    const closure = (g: THREE.BufferGeometry) => {
      const Pg = g.attributes.position as THREE.BufferAttribute, Ig = g.index!, A = V3(0, 0, 0), B = V3(0, 0, 0), C = V3(0, 0, 0), S = V3(0, 0, 0);
      for (let t = 0; t < Ig.count; t += 3) {
        A.fromBufferAttribute(Pg, Ig.getX(t)); B.fromBufferAttribute(Pg, Ig.getX(t + 1)); C.fromBufferAttribute(Pg, Ig.getX(t + 2));
        S.add(B.clone().sub(A).cross(C.clone().sub(A)).multiplyScalar(0.5));
      }
      return S.length();
    };
    const area = (g: THREE.BufferGeometry) => {
      const p = g.attributes.position as THREE.BufferAttribute, ix = g.index!, a = V3(0, 0, 0), b = V3(0, 0, 0), c = V3(0, 0, 0);
      let t = 0;
      for (let i = 0; i < ix.count; i += 3) { a.fromBufferAttribute(p, ix.getX(i)); b.fromBufferAttribute(p, ix.getX(i + 1)); c.fromBufferAttribute(p, ix.getX(i + 2)); t += b.clone().sub(a).cross(c.clone().sub(a)).length() / 2; }
      return t;
    };
    /** Triangles whose face normal disagrees with the sum of their vertex normals, by area as in 3A-5k-2b (a reversed cap or wall would be square decimetres, tip slivers are mm2). */
    const flipped = (g: THREE.BufferGeometry) => {
      const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute, ix = g.index!;
      const a = V3(0, 0, 0), b = V3(0, 0, 0), c = V3(0, 0, 0), fn = V3(0, 0, 0), vn = V3(0, 0, 0);
      let big = 0, ar = 0;
      for (let t = 0; t < ix.count; t += 3) {
        const i = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)];
        a.fromBufferAttribute(p, i[0]); b.fromBufferAttribute(p, i[1]); c.fromBufferAttribute(p, i[2]);
        fn.crossVectors(b.clone().sub(a), c.clone().sub(a));
        if (fn.lengthSq() < 1e-14) continue;
        vn.set(0, 0, 0); for (const k of i) vn.add(V3(0, 0, 0).fromBufferAttribute(n, k));
        if (fn.dot(vn) <= 0) { const A = fn.length() / 2; ar += A; if (A > 2e-5) big++; }
      }
      return { big, area: ar };
    };

    // ---- 1. MB.extrude with a taper: `poly` is the outline of the two faces, the walls stand `b` outside it with circular corners; the plain path (no taper) is untouched (`check:pods`
    //         keeps the 25 other racers and the fins of Silex bit-identical). The tapered body is closed, outward, and loses about 0.77 of its volume at k = 0.46
    const poly: [number, number][] = [[0, 0], [1.2, 0.3], [0.9, 1.1], [0.1, 0.8]], b1 = 0.005;
    const mk = (k: number) => new MB(1, 512).use(MAT.iron).extrude(poly, -0.03, 0.03, b1, 0, { y0: -b1, len: 1.1 + 2 * b1, k }).build();
    const k0 = mk(0), k46 = mk(0.46);
    for (const [name, g] of [['k 0', k0], ['k 0.46', k46]] as const) {
      ok(closure(g) < 1e-9, `taper ${name}: a closed surface (${closure(g).toExponential(1)} m2)`);
      const fl = flipped(g);
      ok(fl.big === 0 && fl.area < 3e-5, `taper ${name}: outward normals (flipped ${(fl.area * 1e4).toFixed(3)} cm2)`);
      ok(volume(g) > 0, `taper ${name}: outward (volume ${volume(g).toFixed(5)})`);
    }
    k0.computeBoundingBox();
    ok(k0.boundingBox!.min.x > -b1 - 1e-6 && k0.boundingBox!.min.x < -0.9 * b1 && k0.boundingBox!.max.x > 1.2 + 0.9 * b1 && k0.boundingBox!.max.x < 1.2 + b1 + 1e-6, 'taper k 0: the wall stands b outside the face outline (x)');
    ok(Math.abs(k0.boundingBox!.max.z - 0.03) < 1e-6 && Math.abs(k0.boundingBox!.min.z + 0.03) < 1e-6, 'taper k 0: the faces at z = +-0.03');
    ok(volume(k46) / volume(k0) > 0.74 && volume(k46) / volume(k0) < 0.8, `taper k 0.46: the volume falls to about 0.77 (${(volume(k46) / volume(k0)).toFixed(3)})`);

    // ---- 2. the real fins of cryofan, read from the source (podFoundry.ts, L85, L86, L90): outline, depth, paint channel; z(s) at L = 5.93 (one metre per station)
    const src = readFileSync('src/game/podFoundry.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const calls = src.match(/lineFoil\([^;]*;/g) || [];
    eq(calls.length, 3, 'three lineFoil calls (the three fins of cryofan, mirrored by the loop over the sides):');
    const z = (s: number) => 5.93 / 2 - s;
    const foils = calls.map((c) => {
      const m = /^lineFoil\(pb,\s*'(\w+)',\s*(\[\[[^;]*?\]\]),\s*([0-9.]+),\s*seg,\s*(tail|mount)(,\s*SEC\[2\])?\);$/.exec(c);
      ok(m, `lineFoil passes the stage and a matrix: ${c.slice(0, 80)}`);
      return { key: m![1] as MatKey, pts: new Function('z', `return ${m![2]};`)(z) as [number, number][], depth: Number(m![3]), mode: m![5] ? 3 : 0 };
    });
    eq(foils.map((f) => f.depth), [0.097, 0.12, 0.106], 'the three depths of cryofan (all thin: 0.018 to 0.32):');
    for (const f of foils) ok(f.pts.length === 4 && f.pts.every((q) => Number.isFinite(q[0]) && Number.isFinite(q[1])), `four finite outline points for the fin of depth ${f.depth}`);

    const turn = new THREE.Matrix4().makeRotationY(0.7).setPosition(0.3, -0.2, 1.1);
    const mirror = new THREE.Matrix4().makeScale(-1, 1, 1).multiply(turn);
    const spin = -Math.PI / 2;
    for (const stage of [14, 23, 24, 28, 39, 40, 64]) {
      for (const f of foils) for (const [mn, m] of [['turned', turn], ['mirrored', mirror], ['none', undefined]] as const) {
        const tag = `stage ${stage} foil ${f.depth} (${mn})`;
        const old = new PartBuilder(); withTess(stage, () => old.add(f.key, foil(f.pts, f.depth, 0.012).rotateY(spin), m, f.mode ? [0, 0, f.mode] : undefined));
        const was = old.build().get(f.key)!;
        const pb = new PartBuilder(); withTess(stage, () => lineFoil(pb, f.key, f.pts, f.depth, stage, m, f.mode));
        const out = pb.build(), got = out.get(f.key)!;
        eq([...out.keys()], [f.key], `${tag}: one bucket:`);
        if (stage < 24) {
          eq(arr(got), arr(was), `${tag}: below 24 the old foil call, bit for bit:`);
          eq(Array.from(got.index!.array), Array.from(was.index!.array), `${tag}: below 24 the old index:`);
          eq(Array.from(got.attributes.aLiv.array), Array.from(was.attributes.aLiv.array), `${tag}: below 24 the old paint channel:`);
          continue;
        }
        ok(tri(got) >= 150 && tri(got) <= 400 && tri(got) > tri(was), `${tag}: forge extrusion with rounded corners, ${tri(was)} -> ${tri(got)} triangles`);
        eq(tri(got), 192, `${tag}: exactly 192 triangles (4 corners x 4 arc points = 16 contour points: 5 wall strips x 16 x 2, plus two caps as fans of 16; earcut would give 188, so a cap that fell back to it shows here):`);
        ok(near(got.boundingBox!, was.boundingBox!, 0.015), `${tag}: same box as the old foil (1.5 cm: the rounded tips sit a few mm inside)`);
        const ar = area(got) / area(was) - 1, vr = volume(got) / volume(was) - 1;
        ok(Math.abs(ar) < 0.05, `${tag}: same surface area as the old foil within 5 % (${ar.toFixed(4)})`);
        // a crack along a tilted cap shows up in the signed volume, not in the thickness (the rays of the first measurement matched the old fin to 0.3 % while the signed volume was
        // 19 % off: the taper span ended inside the cap, the surface kinked there, and earcut had dropped contour points that the wall ring keeps)
        ok(Math.abs(vr) < 0.06, `${tag}: same volume as the old foil within 6 % (${vr.toFixed(4)}; the forge bevel bulges (second ring at 0.7 b) and fills the corners of the small 0.12 fin 5 % fuller than the straight old chamfer)`);
        ok(closure(got) < 1e-6, `${tag}: the area vectors sum to zero, a closed surface (${closure(got).toExponential(1)} m2)`);
        const fl = flipped(got);
        ok(fl.big === 0 && fl.area < 3e-5, `${tag}: outward normals (flipped slivers ${(fl.area * 1e4).toFixed(3)} cm2, none above 0.2 cm2)`);
        ok(volume(got) > 0, `${tag}: closed and outward (volume ${volume(got).toFixed(4)})`);
        const li = got.attributes.aLiv as THREE.BufferAttribute;
        let badLiv = 0; for (let i = 0; i < li.count; i++) if (li.getX(i) !== 0 || li.getY(i) !== 0 || li.getZ(i) !== f.mode) badLiv++;
        eq(badLiv, 0, `${tag}: paint channel ${f.mode} on every vertex:`);
        if (m) continue;

        // ---- 3. the thickness law, without a matrix (after rotateY(-pi / 2) the thickness axis is x and the span is y). The old foil puts its faces on |x| = (thin / 2 + bevel) *
        //         (1 - 0.46 t), t = the position along the span from the lowest to the highest point of the outline, clamped; the forge fin on the same law over `foilSpan` (the grown
        //         outline, no clamping). Nothing may stick out beyond either, and the two laws differ by a millimetre or two at the edges
        const { thin, bevel } = foilPlan(f.depth);
        const ys = f.pts.map((q) => q[1]), y0 = Math.min(...ys), len = Math.max(...ys) - y0, h = thin / 2 + bevel, span = foilSpan(f.pts, bevel);
        const lawAt = (y: number, a0: number, l: number) => h * (1 - FOIL_TAPER * c01((y - a0) / l));
        const law = (g: THREE.BufferGeometry, a0: number, l: number) => {
          const p = g.attributes.position as THREE.BufferAttribute;
          let over = 0, outer = 0, root = 0, tip = 0, apart = 0;
          for (let i = 0; i < p.count; i++) {
            const t = c01((p.getY(i) - a0) / l), want = lawAt(p.getY(i), a0, l), ax = Math.abs(p.getX(i));
            over = Math.max(over, ax - want);
            if (ax > want - 1e-5) { outer++; apart = Math.max(apart, Math.abs(ax - lawAt(p.getY(i), y0, len))); }
            if (t <= 0.1) root = Math.max(root, ax);
            if (t >= 0.9) tip = Math.max(tip, ax);
          }
          return { over, share: outer / p.count, ratio: tip / root, apart };
        };
        const lw = law(was, y0, len), lg = law(got, span.y0, span.len);
        ok(lw.over < 1e-5, `${tag}: the old foil follows its law (largest excess ${lw.over.toExponential(1)})`);
        ok(lg.over < 1e-5, `${tag}: the forge fin follows its law, nothing beyond it (largest excess ${lg.over.toExponential(1)})`);
        ok(lg.share > 0.3, `${tag}: a good share of the vertices lies on the faces of the law (${lg.share.toFixed(2)})`);
        ok(lg.ratio > 0.5 && lg.ratio < 0.64, `${tag}: the free edge is about 0.54 to 0.6 as thick as the root (${lg.ratio.toFixed(3)}; old ${lw.ratio.toFixed(3)})`);
        ok(lg.apart < 2e-3, `${tag}: the faces of the forge fin are within 2 mm of the faces of the old law (${(lg.apart * 1000).toFixed(2)} mm)`);
        // the caps are planes tilted by the taper: the vertex normal must be that plane's normal, not the straight (0, 0, 1) of an untapered slab (1.2 degrees off at depth 0.097)
        const P = got.attributes.position as THREE.BufferAttribute, N = got.attributes.normal as THREE.BufferAttribute, ix = got.index!;
        let capTris = 0, worst = 1;
        const a = V3(0, 0, 0), b = V3(0, 0, 0), c = V3(0, 0, 0), fn = V3(0, 0, 0), vn = V3(0, 0, 0);
        for (let k = 0; k < ix.count; k += 3) {
          const id = [ix.getX(k), ix.getX(k + 1), ix.getX(k + 2)];
          // every contour point lies inside the span, so the whole cap is one tilted plane
          const onCap = id.every((v) => Math.abs(P.getX(v)) > lawAt(P.getY(v), span.y0, span.len) - 1e-5);
          if (!onCap) continue;
          a.fromBufferAttribute(P, id[0]); b.fromBufferAttribute(P, id[1]); c.fromBufferAttribute(P, id[2]);
          fn.crossVectors(b.clone().sub(a), c.clone().sub(a));
          if (fn.lengthSq() < 1e-14) continue;
          fn.normalize(); capTris++;
          for (const v of id) { vn.fromBufferAttribute(N, v).normalize(); worst = Math.min(worst, Math.abs(fn.dot(vn))); }
        }
        ok(capTris >= 4, `${tag}: cap triangles found (${capTris})`);
        ok(worst > Math.cos(0.15 * Math.PI / 180), `${tag}: cap vertex normals = the normal of the tilted cap plane (worst angle ${(Math.acos(Math.min(1, worst)) * 180 / Math.PI).toFixed(3)} degrees, limit 0.15)`);
      }
    }

    // ---- 4. source guard: `fin(` is only left in gyre (Nautil keeps the old foils, its reserve of 642 triangles on Hoch does not carry them)
    eq((src.match(/[^a-zA-Z.]fin\(/g) || []).length, 4, 'four `fin(` calls are left in podFoundry.ts (all in gyre):');
    eq((src.match(/lineFoil\(pb,'hull',\[\[z\(/g) || []).length, 3, 'all three lineFoil calls are in cryofan (outline in station units):');
  });

  test('pods: 3A-5k-3b MB.rod and lineCyl by stage: the plain forge cylinder is closed, outward, 4 n triangles and the exact volume of the polygonal frustum; below 24 the old cyl call bit for bit; from 24 the same polygon as the old cyl (every old corner is a corner of the new one), 4 triangles more; the seven cylinders of fairing, cryofan and triad are wired (3A-5k-3c adds the three of triad)', () => {
    const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const tri = (g: THREE.BufferGeometry) => g.index!.count / 3;
    const arr = (g: THREE.BufferGeometry) => Array.from(g.attributes.position.array as Float32Array);
    const near = (a: THREE.Box3, b: THREE.Box3, e: number) => a.min.distanceTo(b.min) < e && a.max.distanceTo(b.max) < e;
    const corners = (g: THREE.BufferGeometry, fn: (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, k: number) => void) => {
      const P = g.attributes.position as THREE.BufferAttribute, I = g.index!, A = V3(0, 0, 0), B = V3(0, 0, 0), C = V3(0, 0, 0);
      for (let t = 0; t < I.count; t += 3) { A.fromBufferAttribute(P, I.getX(t)); B.fromBufferAttribute(P, I.getX(t + 1)); C.fromBufferAttribute(P, I.getX(t + 2)); fn(A, B, C, t / 3); }
    };
    const volume = (g: THREE.BufferGeometry) => { let v = 0; corners(g, (a, b, c) => { v += a.dot(b.clone().cross(c)) / 6; }); return v; };
    const area = (g: THREE.BufferGeometry) => { let t = 0; corners(g, (a, b, c) => { t += b.clone().sub(a).cross(c.clone().sub(a)).length() / 2; }); return t; };
    const closure = (g: THREE.BufferGeometry) => { const S = V3(0, 0, 0); corners(g, (a, b, c) => { S.add(b.clone().sub(a).cross(c.clone().sub(a)).multiplyScalar(0.5)); }); return S.length(); };
    /** Area of the triangles whose face normal disagrees with the sum of their vertex normals (a reversed cap or wall is square centimetres). */
    const flipped = (g: THREE.BufferGeometry) => {
      const N = g.attributes.normal as THREE.BufferAttribute, I = g.index!, vn = V3(0, 0, 0);
      let ar = 0;
      corners(g, (a, b, c, k) => {
        const fn = b.clone().sub(a).cross(c.clone().sub(a));
        vn.set(0, 0, 0); for (let j = 0; j < 3; j++) vn.add(V3(0, 0, 0).fromBufferAttribute(N, I.getX(k * 3 + j)));
        if (fn.dot(vn) <= 0) ar += fn.length() / 2;
      });
      return ar;
    };

    // ---- 1. MB.rod: n sides, the frustum of two similar regular polygons (circumradius r, area n / 2 sin(2 pi / n) r^2), exact volume h / 3 (A1 + sqrt(A1 A2) + A2)
    for (const [rt, rb, h, n, ph] of [[0.05, 0.05, 0.2, 7, 0], [0.022, 0.027, 0.042, 6, -Math.PI / 2], [0.104, 0.104, 0.114, 12, 0.3], [0.2, 0.09, 0.5, 9, 1.1], [0.09, 0.2, 0.5, 8, 0]] as const) {
      const g = new MB(1, 64).use(MAT.iron).rod(rt, rb, h, n, ph).build(), tag = `rod ${rt}/${rb} h ${h} n ${n}`;
      eq(tri(g), 4 * n, `${tag}: 4 n triangles:`);
      ok(closure(g) < 1e-9, `${tag}: a closed surface (${closure(g).toExponential(1)} m2)`);
      ok(flipped(g) < 1e-9, `${tag}: outward normals (flipped ${(flipped(g) * 1e4).toFixed(4)} cm2)`);
      const af = (n / 2) * Math.sin((2 * Math.PI) / n), A1 = af * rt * rt, A2 = af * rb * rb, want = (h / 3) * (A1 + Math.sqrt(A1 * A2) + A2);
      ok(Math.abs(volume(g) / want - 1) < 1e-5, `${tag}: the volume is that of the polygonal frustum (${(volume(g) / want).toFixed(6)})`);
      g.computeBoundingBox();
      ok(Math.abs(g.boundingBox!.max.z - h / 2) < 1e-6 && Math.abs(g.boundingBox!.min.z + h / 2) < 1e-6, `${tag}: from z = -h/2 to +h/2 (the top, rTop, towards +z)`);
      const P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute, W = n + 1;
      let slope = 0, capz = 0;
      for (let i = 0; i <= n; i++) {
        const top = V3(0, 0, 0).fromBufferAttribute(P, i), bot = V3(0, 0, 0).fromBufferAttribute(P, W + i), nn = V3(0, 0, 0).fromBufferAttribute(N, i);
        slope = Math.max(slope, Math.abs(nn.dot(bot.sub(top).normalize())));
        capz = Math.max(capz, Math.abs(N.getZ(2 * W + i) - 1), Math.abs(N.getZ(3 * W + i) + 1));
      }
      ok(slope < 1e-5, `${tag}: the side normal is perpendicular to the generator line (${slope.toExponential(1)})`);
      ok(capz < 1e-6, `${tag}: the cap rings have their own flat normals (hard edge, ${capz.toExponential(1)})`);
    }

    // ---- 2. the seven cylinders of fairing (L22), cryofan (L69, L72, L82) and triad (L139, L143, L145), read from the source (podFoundry.ts): size, side count, stage (`n` inside fairing, `seg` elsewhere), axis
    const src = readFileSync('src/game/podFoundry.ts', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const calls = src.match(/lineCyl\([^;]*;/g) || [];
    eq(calls.length, 7, 'seven lineCyl calls (one in fairing, three in cryofan, three in triad):');
    const cyls = calls.map((c) => {
      const m = /^lineCyl\(pb,\s*'(\w+)',\s*([0-9.]+),\s*([0-9.]+),\s*([0-9.]+),\s*(\d+|hi\?\d+:\d+),\s*(n|seg),/.exec(c);
      ok(m, `lineCyl passes size, sides and the stage: ${c.slice(0, 80)}`);
      // `hi?A:B` is the side count of the coupler rod of triad: A from stage 24 (`hi`), B below
      const q = /^hi\?(\d+):(\d+)$/.exec(m![5]);
      const sides = (stage: number) => (q ? Number(q[stage >= 24 ? 1 : 2]) : Number(m![5]));
      return { key: m![1] as MatKey, rt: Number(m![2]), rb: Number(m![3]), h: Number(m![4]), expr: m![5], sides, along: /,\s*'y'\);$/.test(c) ? ('y' as const) : ('z' as const) };
    });
    eq(cyls.map((c) => c.along), ['y', 'z', 'z', 'z', 'y', 'z', 'z'], 'the axes (the socket pin of fairing and the crest bolt of triad along +y, the five others along +z):');
    eq(cyls.map((c) => c.expr), ['6', '7', '7', '8', '6', 'hi?11:6', '7'], 'the side counts of the seven cylinders (the coupler rod of triad is 11 from stage 24, 6 below):');

    const turn = new THREE.Matrix4().makeRotationY(0.7).setPosition(0.3, -0.2, 1.1);
    const mirror = new THREE.Matrix4().makeScale(-1, 1, 1).multiply(turn);
    const key = (x: number, y: number, z: number) => `${Math.round(x * 1e5)},${Math.round(y * 1e5)},${Math.round(z * 1e5)}`;
    for (const stage of [14, 23, 24, 28, 39, 40, 64]) {
      for (const c0 of cyls) for (const [mn, m] of [['turned', turn], ['mirrored', mirror], ['none', undefined]] as const) {
        const c = { ...c0, n: c0.sides(stage) };
        const tag = `stage ${stage} cylinder ${c.rt}/${c.rb} n ${c.n} along ${c.along} (${mn})`;
        const old = new PartBuilder(); withTess(stage, () => { const g = cyl(c.rt, c.rb, c.h, c.n); if (c.along === 'z') g.rotateX(Math.PI / 2); old.add(c.key, g, m); });
        const was = old.build().get(c.key)!;
        const pb = new PartBuilder(); withTess(stage, () => lineCyl(pb, c.key, c.rt, c.rb, c.h, c.n, stage, m, c.along));
        const out = pb.build(), got = out.get(c.key)!;
        eq([...out.keys()], [c.key], `${tag}: one bucket:`);
        if (stage < 24) {
          eq(arr(got), arr(was), `${tag}: below 24 the old cyl call, bit for bit:`);
          eq(Array.from(got.index!.array), Array.from(was.index!.array), `${tag}: below 24 the old index:`);
          eq(Array.from(got.attributes.aLiv.array), Array.from(was.attributes.aLiv.array), `${tag}: below 24 the old paint channel:`);
          continue;
        }
        eq(tri(got) - tri(was), 4, `${tag}: 4 triangles more than the old cyl (${tri(was)} -> ${tri(got)}):`);
        ok(near(got.boundingBox!, was.boundingBox!, 2e-5), `${tag}: the same box as the old cyl`);
        ok(Math.abs(volume(got) / volume(was) - 1) < 1e-4, `${tag}: the same volume (${(volume(got) / volume(was)).toFixed(6)})`);
        ok(Math.abs(area(got) / area(was) - 1) < 1e-4, `${tag}: the same surface area (${(area(got) / area(was)).toFixed(6)})`);
        ok(closure(got) < 1e-9 && flipped(got) < 1e-9, `${tag}: closed and outward`);
        // the same polygon: every corner of the old cylinder is a corner of the new one (a wrong phase, axis or side count leaves corners behind)
        const have = new Set<string>(); const pg = got.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pg.count; i++) have.add(key(pg.getX(i), pg.getY(i), pg.getZ(i)));
        const po = was.attributes.position as THREE.BufferAttribute; let missing = 0;
        for (let i = 0; i < po.count; i++) if (!have.has(key(po.getX(i), po.getY(i), po.getZ(i)))) missing++;
        eq(missing, 0, `${tag}: every corner of the old cylinder is a corner of the new one:`);
        const li = got.attributes.aLiv as THREE.BufferAttribute;
        let badLiv = 0; for (let i = 0; i < li.count; i++) if (li.getX(i) !== 0 || li.getY(i) !== 0 || li.getZ(i) !== 0) badLiv++;
        eq(badLiv, 0, `${tag}: paint channel 0 on every vertex:`);
      }
    }

    // ---- 3. source guard: the old `cyl(` is only left in gyre (8 calls: the `shaft` helper, 4 at the cooler joints, 2 on Hoch, 1 on Ultra; Nautil has 642 triangles of reserve on Hoch and 232 cylinders would cost +928);
    //         fairing, cryofan and triad have none
    const head = src.slice(src.indexOf('function fairing'), src.indexOf('function gyre'));
    eq((head.match(/[^a-zA-Z.]cyl\(/g) || []).length, 0, 'no cyl( call is left in fairing, cryofan and triad:');
    eq((src.match(/[^a-zA-Z.]cyl\(/g) || []).length, 8, 'eight cyl( calls are left in podFoundry.ts (all in gyre):');
  });

  test('pods: 3B-6a podMaterialList names every pod material (32 entries, one instance each), builds them in node, and the texture stub is always put back', () => {
    const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const mats = strip(readFileSync('src/game/podMaterials.ts', 'utf8')), list = strip(readFileSync('src/game/podMaterialList.ts', 'utf8'));
    const tex = strip(readFileSync('src/game/podTextures.ts', 'utf8')), limits = readFileSync('tools/ci/shaderlimits.ts', 'utf8');

    // ---- 1. a new pod material cannot slip past the count: every exported material factory of podMaterials.ts is called in the list
    const factories = [...mats.matchAll(/export function (\w+)\(/g)].map((m) => m[1]).filter((n) => /Material$|^sharedPodMaterials$|^canopyGlass$|^distantExhaust$/.test(n));
    ok(factories.length >= 16, `at least 16 material factories in podMaterials.ts (found ${factories.length})`);
    eq(factories.filter((n) => !new RegExp(`\\b${n}\\(`).test(list)), [], 'every material factory of podMaterials.ts is called in podMaterialList.ts:');

    // ---- 2. the list builds in node (no canvas) with one instance per name: an instance under two names would be renamed by the count
    const entries = podMaterialList(), names = entries.map((e) => e[0]);
    eq(entries.length, 32, 'the list has 32 entries (hull x2, the 12 of the own set, petals, hardware, ram, cable, flame x2, binder, jet x2 (3D-2b-3-3c-1), heat haze (3D-3-2), canopy, suit, skin, field x5):');
    eq(new Set(names).size, 32, 'the names are unique:');
    eq(new Set(entries.map((e) => e[1])).size, 32, 'one material instance per entry:');
    for (const [name, m, data] of entries) {
      ok((m as unknown as { isMaterial?: boolean }).isMaterial === true, `${name} is a material`);
      ok(typeof (data as { heat?: unknown }).heat === 'number' && (data as { glowCol?: unknown }).glowCol !== undefined, `${name} carries the object data the shaders read (userDataN)`);
    }
    for (const n of ['pod Rumpf', 'pod Gegner nah', 'pod Gegner fern', 'pod Düsenblatt', 'pod Satz chrome', 'pod Satz steel', 'pod Satz dark', 'pod Satz copper', 'pod Satz castAlloy', 'pod Satz trimAlloy', 'pod Strahl', 'pod Strahl Tiefe', 'pod Hitzeflimmern'])
      ok(names.includes(n), `${n} is in the list`);

    // ---- 2b. the raymarched jet (3D-2b-3-3c-1) is counted in both compile-time variants: without the scene depth (podJets 1) and with it (podJets 2, one more texture and sampler)
    ok(/\[\['Strahl', false\], \['Strahl Tiefe', true\]\] as const/.test(list) && /makeJetVolume\(undefined, \{ depth \}\)/.test(list) && /add\(name, vol\.mesh\.material as THREE\.Material\)/.test(list), 'the list builds the jet twice: Strahl (depth false) and Strahl Tiefe (depth true), through makeJetVolume with the same call as podJets.ts');
    ok(/import \{ makeJetVolume \} from '\.\/render\/exhaust';/.test(list), 'the list takes the factory from render/exhaust');

    // ---- 3. the stub is off again: without it the hull generator needs a canvas, and node has none
    throws(() => hullTextures(256), /document/);

    // ---- 4. the seam: off by default, each of the four canvas generators answers it first (before its cache), only the list turns it on, inside try, always off in finally
    ok(/let stubbed = false;/.test(tex), 'the stub is off by default');
    for (const f of ['hullTextures', 'interiorTextures', 'hazardTexture', 'carbonTexture']) {
      const at = tex.indexOf(`export function ${f}(`);
      ok(at >= 0 && /\{\s*\n\s*if \(stubbed\) return/.test(tex.slice(at, at + 220)), `${f} answers the stub first:`);
    }
    const users = readdirSync('src/game').filter((f) => /\.ts$/.test(f) && /podTextureStub\(/.test(readFileSync(`src/game/${f}`, 'utf8'))).sort();
    eq(users, ['podMaterialList.ts', 'podTextures.ts'], 'only podTextures.ts (the switch) and podMaterialList.ts use the stub:');
    ok(/podTextureStub\(true\);\s*try \{[\s\S]*\} finally \{ podTextureStub\(false\); \}/.test(list), 'the list turns the stub on before try and always off in finally');
    ok(/GROUNDS_IN\.includes\(theme\)\) for \(const p of podMaterialList\(\)\) mats\.push\(p\)/.test(limits), 'shaderlimits.ts sends the list through the count, in a wet and a dry world');
  });

  // ---- 3B-6d: the far stage of the rivals takes the colour of the mid stage (podFarColor.ts)
  test('pods: 3B-6d the far stage is as bright as the mid stage (podFarColor)', () => {
    const strip = (x: string) => x.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    // ---- 1. the numbers: area-weighted mean, with and without an index; the area
    const pos = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 3, 0, 0, 0, 1, 0]; // two triangles of area 0.5 and 1.5
    const col = [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0];  // red and green
    const m = meanColor(pos, col, null)!;
    eq([m.r, m.g, m.b], [0.25, 0.75, 0], 'area weighted: 0.5 red, 1.5 green gives 0.25 / 0.75 / 0');
    const mi = meanColor(pos, col, [0, 1, 2, 3, 4, 5])!;
    eq([mi.r, mi.g, mi.b], [0.25, 0.75, 0], 'the same with an index');
    eq(surfaceArea(pos, null), 2, 'the area of the two triangles');
    eq(surfaceArea(pos, [0, 1, 2]), 0.5, 'the area with an index');
    eq(meanColor([0, 0, 0, 1, 0, 0, 2, 0, 0], [1, 1, 1, 1, 1, 1, 1, 1, 1], null), null, 'a triangle without area has no mean');
    // ---- 2. the gain: to / from per channel, within GAIN, 1 for a black channel; applied in place and capped at 1
    const g = colorGain({ r: 0.4, g: 0.2, b: 0.2 }, { r: 0.1, g: 0.6, b: 0.2 });
    eq([g.r, g.g, g.b], [GAIN.min, GAIN.max, 1], 'gain: 0.25 clamped up to the lower bound, 3 clamped down to the upper bound, exact for equal means');
    ok(Math.abs(colorGain({ r: 0.2, g: 0.2, b: 0.2 }, { r: 0.3, g: 0.2, b: 0.2 }).r - 1.5) < 1e-9, 'inside the band the gain is to / from (1.5)');
    eq(colorGain({ r: 0, g: 0.5, b: 0.5 }, { r: 0.4, g: 0.5, b: 0.5 }).r, 1, 'a channel that is black has nothing to scale');
    const c = [0.6, 0.2, 0];
    applyGain(c, { r: 2, g: 2, b: 2 });
    eq(c.map((v) => Math.round(v * 1000) / 1000), [1, 0.4, 0], 'applied in place, capped at 1');
    eq([GAIN.min, GAIN.max, DARK_ALBEDO, TARGET.min, TARGET.max], [0.5, 2, 0.05, 0.02, 0.95], 'the constants');
    // ---- 3. the target: equal stages give the same hull colour; a far stage with more dark parts needs a brighter hull
    const same = farTarget({ r: 0.4, g: 0.3, b: 0.2 }, 100, 10, 100, 10)!;
    eq([same.r, same.g, same.b].map((v) => Math.round(v * 1e6) / 1e6), [0.4, 0.3, 0.2], 'same areas, same dark share: the colour of the mid hull');
    const darker = farTarget({ r: 0.4, g: 0.3, b: 0.2 }, 100, 10, 50, 50)!;
    ok(darker.r > 0.4 && darker.g > 0.3 && darker.b > 0.2, 'half of the far surface dark: its hull has to be brighter than the mid hull');
    const clamp = farTarget({ r: 0.9, g: 0.9, b: 0.9 }, 100, 0, 10, 90)!;
    eq(clamp.r, TARGET.max, 'the target never goes past TARGET.max');
    eq(farTarget({ r: 0.4, g: 0.3, b: 0.2 }, 100, 10, 0, 10), null, 'a far hull without area has no target');
    // ---- 4. matchMean: a channel that is 0 on 90 % of the hull and 1 on 10 % (a gain cannot lift it: it caps at 1) reaches its target by the shift
    const P: number[] = [], C: number[] = [];
    for (let t = 0; t < 10; t++) { P.push(0, 0, 0, 1, 0, 0, 0, 1, 0); const w = t === 0 ? 1 : 0; C.push(w, 0.2, 0.3, w, 0.2, 0.3, w, 0.2, 0.3); } // ten faces of equal area, one of them red
    matchMean(P, C, null, { r: 0.31, g: 0.47, b: 0.39 });
    const got = meanColor(P, C, null)!;
    ok(Math.abs(got.r - 0.31) < 0.005 && Math.abs(got.g - 0.47) < 0.005 && Math.abs(got.b - 0.39) < 0.005, `matchMean reaches the target (${got.r.toFixed(3)} ${got.g.toFixed(3)} ${got.b.toFixed(3)})`);
    ok(C.every((v) => v >= 0 && v <= 1), 'every value stays within 0..1');
    // ---- 5. the real rivals: with the mid stage built, the far stage as a whole has the mean colour of the mid stage as a whole; without it nothing changes
    const meanOf = (gg: THREE.BufferGeometry) => meanColor(gg.attributes.position.array as Float32Array, gg.attributes.color.array as Float32Array, gg.index ? (gg.index.array as Uint32Array) : null)!;
    const areaOf = (gg: THREE.BufferGeometry) => surfaceArea(gg.attributes.position.array as Float32Array, gg.index ? (gg.index.array as Uint32Array) : null);
    let moved = 0;
    for (const i of [0, 12, 19, 22, 24, 25]) {
      const def = PODS[i], pilot = PILOTS.find((p) => p.id === def.pilotId) ?? PILOTS[0];
      const raw = assembleRival(def, MID_SEG, pilot.head, def.colors, 1, NO_KIT, false);
      const full = assembleRival(def, MID_SEG, pilot.head, def.colors, 1, NO_KIT, true);
      const a0 = meanOf(raw.far.hull), a1 = meanOf(full.far.hull), b = meanOf(full.mid!.hull);
      const Ah = areaOf(full.far.hull), Ad = areaOf(full.far.dark), Bh = areaOf(full.mid!.hull), Bd = areaOf(full.mid!.dark);
      for (const ch of ['r', 'g', 'b'] as const) {
        const whole = (Bh * b[ch] + Bd * DARK_ALBEDO) / (Bh + Bd), farWhole = (Ah * a1[ch] + Ad * DARK_ALBEDO) / (Ah + Ad);
        const want = (whole * (Ah + Ad) - Ad * DARK_ALBEDO) / Ah;
        if (want > TARGET.min && want < TARGET.max) ok(Math.abs(farWhole - whole) < 0.01, `${def.id} ${ch}: the far stage as a whole ${farWhole.toFixed(3)} is the mid stage as a whole ${whole.toFixed(3)}`);
      }
      if (Math.abs(a1.r - a0.r) + Math.abs(a1.g - a0.g) + Math.abs(a1.b - a0.b) > 0.05) moved++;
      const rawAgain = meanOf(assembleRival(def, MID_SEG, pilot.head, def.colors, 1, NO_KIT, false).far.hull);
      eq([rawAgain.r, rawAgain.g, rawAgain.b], [a0.r, a0.g, a0.b], `${def.id}: without the mid stage the far hull is the plain bake`);
      ok(full.far.hull.attributes.color.array.every((v: number) => v >= 0 && v <= 1), `${def.id}: the far colours stay within 0..1`);
      for (const x of [raw, full]) x.owned.forEach((gg) => gg.dispose());
    }
    ok(moved >= 4, `the match moves the far hull on most of the six racers (${moved} of 6)`);
    // ---- 6. the source: one call, only when the mid stage is there, far onto mid; the module stays pure; the gain and the roughness of the shared material
    const asm = strip(readFileSync('src/game/podAssembly.ts', 'utf8'));
    eq((asm.match(/matchFarToMid\(/g) || []).length, 2, 'matchFarToMid: one definition and one call');
    ok(/if \(assembly\.mid\) matchFarToMid\(assembly\.far\.hull, assembly\.mid\.hull, assembly\.far\.dark, assembly\.mid\.dark\);/.test(asm), 'the call: only with a mid stage, far onto mid (never the other way round)');
    ok(/import \{ farTarget, matchMean, meanColor, surfaceArea \} from '\.\/podFarColor';/.test(asm), 'podAssembly reads the numbers of podFarColor');
    ok(!/^\s*import\s/m.test(strip(readFileSync('src/game/podFarColor.ts', 'utf8'))), 'podFarColor.ts stays pure: no import');
    ok(/export const FAR_ALBEDO = 0\.30;/.test(strip(readFileSync('src/game/podDust.ts', 'utf8'))), 'the albedo gain of the far and mid stage: 0.30 (measured in 3B-6d)');
  });
  segRingTests({ test, ok, eq, throws }); // 3C-1: Segmentring des Cinder (Daten aus Blender), eigene Datei tools/ci/podsSegRing.ts
  ringFlapTests({ test, ok, eq, throws }); // 3C-2b: der Segmentring als Klappen (podRing.ts), eigene Datei tools/ci/podsRing.ts
  ringRoomTests({ test, ok, eq, throws }); // 3C-3a: die Innenwand unter dem Ring (Raum fuer Lenker), eigene Datei tools/ci/podsRingRoom.ts
  ringHwTests({ test, ok, eq, throws }); // 3C-3b: die Hardware unter dem Ring (Lenker, Boecke, Lamellen, Fugenleiste), eigene Datei tools/ci/podsRingHw.ts
  ringBuildTests({ test, ok, eq, throws }); // 3C-3c: die Hardware im Spiel (GPU-Lage = Mechanik), eigene Datei tools/ci/podsRingBuild.ts
  ringServoTests({ test, ok, eq, throws }); // 3C-4a: der Servo am Ring (innen / aussen, oben / unten, Anschlag), eigene Datei tools/ci/podsRingServo.ts
  ringStrutTests({ test, ok, eq, throws }); // 3C-4c-2a: die schraeg liegenden Zylinder statt der Lenker, eigene Datei tools/ci/podsRingStrut.ts
  petalTests({ test, ok, eq, throws }); // 3D-1: jedes Duesenblatt bewegt sich fuer sich (podPetals.ts), eigene Datei tools/ci/podsPetals.ts
  exhaustTests({ test, ok, eq, throws }); // 3D-2a: ein Punkt je Triebwerk fuer Austritt, Duesenlicht und Partikel, eigene Datei tools/ci/podsExhaust.ts
  jetTests({ test, ok, eq, throws }); // 3D-2b-1: der Abgasstrahl, Daten und CPU-Zwilling (podJet.ts), eigene Datei tools/ci/podsJet.ts
  splitTests({ test, ok, eq, throws }); // 3D-2b-3-5d: der Splitscreen im Harness (split=1, layout, fakepad=1), eigene Datei tools/ci/podsSplit.ts
  lampTests({ test, ok, eq, throws }); // I61 (Issue #61): RaceLights liest userData.light, eigene Datei tools/ci/podsLamps.ts
  lanceTests({ test, ok, eq, throws }); // 3D-2b-3-5e-1: die Boost-Lanze, Zahlen und CPU-Zwilling (podJet.ts), eigene Datei tools/ci/podsLance.ts
  hazeTests({ test, ok, eq, throws }); // 3D-3-1: das Hitzeflimmern als Volumen, Zahlen und CPU-Zwilling (podHaze.ts), eigene Datei tools/ci/podsHaze.ts
  heatTests({ test, ok, eq, throws }); // 3D-3-2: der Shader dazu (render/heat.ts), gegen den Zwilling gelesen, eigene Datei tools/ci/podsHeat.ts
  switchTests({ test, ok, eq, throws }); // 3D-3-3b: der Schalter im Grade-Durchgang, eigene Datei tools/ci/podsSwitch.ts
  feedTests({ test, ok, eq, throws }); // 3D-3-3a: die Speisung des Hitzeflimmerns (podHaze.ts hazeFeed, podJets.ts update, podModel.ts haze), eigene Datei tools/ci/podsFeed.ts
}
