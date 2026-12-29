// How many textures does a material bind? (plan step 1H, 2026-12-25)
//
// WebGPU allows 16 sampled textures and 16 samplers per shader stage. A material above that is not drawn at all, without a word to the
// player: with SSGI the ground of every world was gone, because two lamps of a race cast shadows from "Hoch" on and nobody had counted them.
//
// Here the real post chain draws a small scene with the real materials on a device made of paper: every shader is written and every
// layout is counted the way WebGPU counts it, but nothing is compiled. Takes seconds, needs no browser and no graphics card.
//
// Part of `npm run check` (unit.ts, last test). Alone, with the list of every binding of the ground:
//   npx esbuild tools/ci/shaderlimits.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/shaderlimits.mjs --log-level=error
//   THEME=lava node tools/ci/out/shaderlimits.mjs      (without THEME: every world; CORE=0|1: surface core off or on; LINES=1: the line of a doubled name)
import * as THREE from 'three/webgpu';
import { jetLook } from '../../src/game/podJets';
import { uniform, vec2 } from 'three/tsl';
import { capGlow, capSkin, hoodSkin } from '../../src/game/glowCaps';
import { markFilm } from '../../src/game/podMarkArt';
import { duneMap } from '../../src/game/duneSand';
import { buildingSkin, clothSkin, crowdSkin } from '../../src/game/buildings/skin';
import { figureSkin, flagSkin, lanternSkin } from '../../src/game/onlookers';
import { lifeMat } from '../../src/game/wildlife';
import { wornSkin } from '../../src/game/wornSkin';
import { nearGround } from '../../src/game/nearGround';
import { seaMotion, lavaSeaMaterial, layersFor, LIQUIDS, STRATA, terrainMaterial, waterMaterial, type TerrainMatOpts } from '../../src/game/terrainMaterial';
import { glacierSkin, glacierVault } from '../../src/game/render/glacier';
import { caveMaterial, surfaceMaterial } from '../../src/game/materials';
import { setupPodCascades } from '../../src/game/render/cascades';
import { NextPost } from '../../src/game/render/pipeline';
import { HotLand, isHot } from '../../src/game/render/hotLand';
import { pourSkin, puffSkin, swirlSkin } from '../../src/game/courses/boonta';
import { flareSkin, gasFlagSkin, haloSkin } from '../../src/game/refineryLand';
import { billetSkin, pitGlow, pitSkin } from '../../src/game/foundryLand';
import { veilSkin } from '../../src/game/ashRain';
import { blowGlow } from '../../src/game/beltWorks';
import { holeSkin, meltfallGlow, meltfallSkin } from '../../src/game/courses/ashfall';
import { obsidianSkin } from '../../src/game/render/obsidian';
import { bombSkin, crackSkin, dropSkin, flowSkin, glassFloor, tongueSkin, trailSkin, tubeLight, veinGlow, veinSkin } from '../../src/game/courses/magma';
import { tubeLining, rimedLining } from '../../src/game/render/lavaGround';
import { footCracks, footLamps } from '../../src/game/render/lavaGround';
import { oreSkin } from '../../src/game/courses/pipeworks';
import { blisterSkin, capsuleGlass, resinSkin, rimeSkin, seepLight } from '../../src/game/render/seep';
import { blazeSkin, drawSkin, lampLit, plumeSkin, poolSkin, slickSkin } from '../../src/game/render/plumes';
import { bannerSkin, cloudSkin, headSkin, honeyCrystal, honeyLight, sweepSkin } from '../../src/game/courses/howler';
import { clearIce, deepLightSkin, dripSkin, gallerySkin, plateSkin, rillSkin, skylightSkin, slopeWindow } from '../../src/game/courses/frost';
import { RaceLights } from '../../src/game/raceLights';
import { storyMaterials } from '../../src/game/storyPlaces';
import { oceanLook, oceanTexture, seaDepth } from '../../src/game/ocean';
import { BANDS, OCEAN_FRAMES } from '../../src/game/oceanBake';
import { TunnelRoom } from '../../src/game/render/room';
import { Particles, PUFF } from '../../src/game/particles';
import { PRESETS } from '../../src/game/settings';
import { stackSets, type TexSet } from '../../src/game/textures';
import { THEMES as WORLDS } from '../../src/game/data';
import { groundOptions } from '../../src/game/groundOptions';
import { trackLife } from '../../src/game/groundTracks';
import { surfaceCore } from '../../src/game/render/surface';
import { buildSandDeck } from '../../src/game/sandDeck';
import { courseSandTones, SURFACES, useCourseTones } from '../../src/game/surfaces';
import { flameMaterial, hullMaterial, petalMaterial, sharedOpponentHullMaterial, sharedPodMaterials } from '../../src/game/podMaterials';
import { plumeMaterial, rivalPlume } from '../../src/game/render/exhaust';
import { floorLight } from '../../src/game/podBinderLight';
import { blazeMaterial, fireMaterial, waveMaterial } from '../../src/game/crashBlast';
import { veilMaterial } from '../../src/game/podVeil';
import { holoMaterial } from '../../src/game/podHolo';
import { gaugeMaterial } from '../../src/game/gaugesMaterial';
import { GaugeRig } from '../../src/game/gauges';

const MAX = 16, FRAGMENT = 2;
/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;

// ---- a graphics card made of paper
const layouts = new Map<object, Any[]>(), found = new Map<string, { textures: number; samplers: number; buffers: number; list: string[] }>();
function count(d: Any) {
  const name = String(d.label ?? '').replace(/^renderPipeline_/, '').replace(/_\d+$/, '') || 'ohne Namen';
  const all = ((d.layout?.groups ?? []) as object[]).flatMap(g => layouts.get(g) ?? []).filter(e => e.visibility & FRAGMENT);
  const now = { textures: all.filter(e => e.texture).length, samplers: all.filter(e => e.sampler).length, buffers: all.filter(e => e.buffer?.type === 'uniform' || (e.buffer && !e.buffer.type)).length, list: all.filter(e => e.texture).map(e => `${e.texture.viewDimension ?? '2d'}${e.texture.sampleType === 'depth' ? ' Schatten/Tiefe' : ''}`) };
  const old = found.get(name); if (!old || now.textures > old.textures) found.set(name, now);
  return thing({ getBindGroupLayout: () => ({}) });
}
/** a name declared twice in one block: WGSL refuses the whole shader, and three can write one when a node reads `normalView` while the
 *  normal itself is still being built (2026-12-25, the gloss of the ground) */
const twice = new Set<string>();
function read(d: Any) {
  const blocks: Set<string>[] = [new Set()];
  for (const line of String(d.code ?? '').split('\n')) {
    const m = /^\s*(?:let|var(?:<[^>]*>)?)\s+(\w+)\s*[:=]/.exec(line); if (m) { const b = blocks[blocks.length - 1]; if (b.has(m[1])) twice.add(`${String(d.label ?? '').replace(/^\w+?_/, '')}: ${m[1]}${process.env.LINES ? ` ${line.trim().slice(0, 260)}` : ''}`); b.add(m[1]); }
    for (const c of line) if (c === '{') blocks.push(new Set()); else if (c === '}' && blocks.length > 1) blocks.pop();
  }
  return thing({ getCompilationInfo: async () => ({ messages: [] }) });
}
/** answers every question with something harmless */
const thing = (own: Any = {}): Any => new Proxy(own, { get: (o, k) => (k in o ? o[k] : k === 'then' ? undefined : k === Symbol.toPrimitive ? () => 0 : () => thing()) });
const device: Any = thing({
  features: new Set(['core-features-and-limits', 'rg11b10ufloat-renderable', 'float32-filterable', 'timestamp-query'].slice(0, 3)),
  limits: { maxSampledTexturesPerShaderStage: MAX, maxTextureDimension2D: 8192, maxColorAttachments: 8, maxUniformBufferBindingSize: 65536, maxStorageBufferBindingSize: 134217728, maxTextureArrayLayers: 256, minUniformBufferOffsetAlignment: 256 },
  lost: new Promise(() => {}), queue: thing(), popErrorScope: async () => null, addEventListener() {},
  createBindGroupLayout: (d: Any) => { const l = { label: d.label }; layouts.set(l, [...d.entries]); return l; },
  createPipelineLayout: (d: Any) => ({ groups: d.bindGroupLayouts }),
  createRenderPipeline: count, createRenderPipelineAsync: async (d: Any) => count(d), createShaderModule: read,
  createTexture: (d: Any) => thing({ width: d.size.width ?? 1, height: d.size.height ?? 1, depthOrArrayLayers: d.size.depthOrArrayLayers ?? 1, mipLevelCount: d.mipLevelCount ?? 1, sampleCount: d.sampleCount ?? 1, format: d.format, usage: d.usage, dimension: d.dimension ?? '2d', textureBindingViewDimension: d.textureBindingViewDimension }),
  createBuffer: (d: Any) => { const m = new ArrayBuffer(Math.max(4, d.size)); return thing({ size: d.size, usage: d.usage, getMappedRange: () => m, mapAsync: async () => undefined, mapState: 'unmapped' }); },
});
/** what three expects of a browser; the answer puts everything back as it was */
function pretend(): () => void {
  const g = globalThis as Any, was = new Map<string, PropertyDescriptor | undefined>();
  const put = (k: string, value: unknown) => { was.set(k, Object.getOwnPropertyDescriptor(g, k)); Object.defineProperty(g, k, { configurable: true, writable: true, value }); };
  put('self', g); put('requestAnimationFrame', () => 0); put('cancelAnimationFrame', () => {});
  put('navigator', { userAgent: 'node', gpu: { getPreferredCanvasFormat: () => 'bgra8unorm', wgslLanguageFeatures: new Set() } });
  put('GPUTextureUsage', { COPY_SRC: 1, COPY_DST: 2, TEXTURE_BINDING: 4, STORAGE_BINDING: 8, RENDER_ATTACHMENT: 16 });
  put('GPUBufferUsage', { MAP_READ: 1, MAP_WRITE: 2, COPY_SRC: 4, COPY_DST: 8, INDEX: 16, VERTEX: 32, UNIFORM: 64, STORAGE: 128, INDIRECT: 256, QUERY_RESOLVE: 512 });
  put('GPUMapMode', { READ: 1, WRITE: 2 }); put('GPURenderBundleEncoder', class {});
  const warn = console.warn; console.warn = () => {};
  return () => { console.warn = warn; for (const [k, d] of was) if (d) Object.defineProperty(g, k, d); else delete g[k]; };
}
const canvas: Any = { width: 64, height: 64, style: {}, addEventListener() {}, removeEventListener() {}, setAttribute() {}, getContext: () => thing({ getCurrentTexture: () => thing({ width: 64, height: 64, format: 'bgra8unorm' }) }) };

// ---- the worlds
const tex = (name: string, srgb = false, n = 4) => { const t = new THREE.DataTexture(new Uint8Array(n * n * 4).fill(128), n, n); t.name = name; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
const set = (name: string, glow = false, n = 4): TexSet => ({ map: tex(`${name} Farbe`, true, n), normalMap: tex(`${name} Relief`, false, n), rhMap: tex(`${name} Höhe`, false, n), ...(glow ? { emissiveMap: tex(`${name} Glut`, true, n) } : {}) });
const THEMES = Object.keys(STRATA), /** where every ground is drawn: with rain, and dry */ GROUNDS_IN = ['jungle', 'desert'];

/** Part 3: the materials of the racers. Their atlases are painted on a canvas, here a blank one will do. */
let racers: [string, THREE.Material][] | undefined;
function podMats(): [string, THREE.Material][] {
  if (racers) return racers;
  const g = globalThis as Any, was = Object.getOwnPropertyDescriptor(g, 'document'), blank = (_x: number, _y: number, w = _x, h = _y) => ({ data: new Uint8ClampedArray(w * h * 4) });
  const pen = new Proxy({} as Any, { get: (o, k) => (k in o ? o[k] : k === 'getImageData' || k === 'createImageData' ? blank : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => undefined) });
  Object.defineProperty(g, 'document', { configurable: true, value: { createElement: () => ({ width: 1, height: 1, getContext: () => pen }) } });
  try {
    racers = [['podBeschriftung', markFilm(new THREE.DataTexture(new Uint8Array(64).fill(200), 4, 4))], ['crashFeuer', fireMaterial(22)], ['crashWelle', waveMaterial()], ['crashSchein', blazeMaterial()], ['podInstrumente', gaugeMaterial(new GaugeRig(), new THREE.Color(1, 0.84, 0.62), new THREE.Color('#ad67ff'))], ['podHull', hullMaterial('#d8482a', '#e8e2d6', '#ff9a3a', 0, 1024)], ['podHullGegner', sharedOpponentHullMaterial(1024)], ['podDuese', petalMaterial()], ['podStrahl', flameMaterial(new THREE.Color('#ff9a3a'), false)], ['podStrahlRaum', plumeMaterial(new THREE.Color('#ff9a3a'), { r: 0.6, rx: 0.6, len: 3, gape: 0.05, port: [0.8, 0.6, 0, 0] }, 14, jetLook('vortex'))], ['podStrahlGegner', rivalPlume(uniform(0))], ['podSchleier', veilMaterial()], ['podBinderlicht', floorLight()], ['podProjektion', holoMaterial('cinder', new GaugeRig(), new THREE.Color(1, 0.84, 0.62), new THREE.Color('#ad67ff'))]];
    for (const [k, m] of Object.entries(sharedPodMaterials(1024))) racers.push([`pod_${k}`, m as THREE.Material]);
  } finally { if (was) Object.defineProperty(g, 'document', was); else delete g.document; }
  return racers;
}

let broken: string[] = [];
async function world(theme: string) {
  found.clear(); twice.clear();
  const gfx = { ...PRESETS.ultra, engine: 'next', ssgi: true, aa: 'smaa' } as Any;
  const renderer = new THREE.WebGPURenderer({ canvas, device, antialias: false } as Any); await renderer.init(); renderer.shadowMap.enabled = true; renderer.setSize(64, 64, false);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.8, 9500); camera.position.set(0, 4, 12);
  const room = tex('Umgebung'); room.mapping = THREE.EquirectangularReflectionMapping; scene.environment = room;
  const tube = new TunnelRoom(room, { wall: new THREE.Color('#665544'), floor: new THREE.Color('#444444'), lamp: { 1: new THREE.Color('#b8ddff') }, sea: new THREE.Color('#1c6f8c') }); scene.environmentNode = tube.node; // (as in Game.ts)
  const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.position.set(40, 60, 20); scene.add(sun, sun.target, new THREE.HemisphereLight(0xffffff, 0x444444, 0.6));
  const hot = isHot(theme) ? new HotLand(scene, true) : null; // (the second sun of the desert worlds is one more light in every material)
  const shadow = setupPodCascades(sun, scene, gfx.shadows, true, 1, hot);
  const lamps = new RaceLights(scene); lamps.quality(gfx.shadows);
  const glow = theme === 'lava', layers = layersFor(theme);
  // (as in world.ts: gravel and basin never exceed 1024, ground and rock follow the setting – two sizes at 2K and 4K, the dearer case)
  const [ground, gravel, basin, rock] = stackSets([set('Boden', glow, 8), set('Geröll'), set('Senke', !!layers.basinEmissive), set('Fels', false, 8)]).sets;
  const core = surfaceCore(); // (as in the game)
  const land = { tex: tex('Landkarte'), x0: -500, z0: -500, cell: 10, nx: 100, nz: 100 };
  useCourseTones(theme === 'desert' ? 'boonta' : theme === 'mesa' ? 'dunepass' : ''); // (the blown sand of the desert asks for the colours of a course)
  const o: TerrainMatOpts = { land, wooded: core && theme === 'jungle', drifted: core ? courseSandTones() : undefined, relief: core ? 2 : 0, calm: core, rain: ['jungle', 'aquilaris', 'malastare', 'crystal'].includes(theme), sand: theme === 'mesa' ? duneMap([{ x: 0, z: 0, r: 20 }], () => 1, ['#937560', '#b49581', '#d0b5a0']) : undefined, themeId: theme, ground, gravel, basin, rock, layers, strata: STRATA[theme], cloud: 0.4, bump: true, waterY: theme === 'desert' || theme === 'mesa' || theme === 'oovo' ? undefined : -20, glint: 0.5, drift: '#ccaa88' };
  // (the fine rings round the camera: their corners come from textures the vertex stage reads)
  const ring = nearGround(theme, { c: 4, x0: -400, z0: -400, forget() {}, foot: () => [0, 1], read: (_i, _j, out, at = 0) => { out.fill(0.3, at, at + 12); out[at] = 0; } }, []), eye = new THREE.Vector3(0, 4, 0);
  if (core) { const m = terrainMaterial({ ...o, near: ring.inputs }); m.name = 'terrainNear'; ring.build(m, scene); for (let k = 0; k < 30; k++) ring.follow(eye, true); }
  const mats: [string, THREE.Material][] = [['terrain', terrainMaterial({ ...o, hole: core ? ring.inside : undefined })], ['road', surfaceMaterial(set('Piste', glow), { core, pan: theme === 'jungle' ? 'forest' : undefined, formation: theme === 'ice' ? 'ice' : 'deck', aggregate: 0.68, parallax: 0.057, layers: 14, wet: 0.85, rain: true, puddles: 0.38, snow: theme === 'ice' ? 1 : 0, displace: 0.4, micro: 0.92, cloud: 0.2, glint: theme === 'ice' ? 0.8 : 0, glintOn: 'snow' })],
    ...(theme === 'ice' && core ? [['Gletschereis', glacierSkin()] as [string, THREE.Material]] : []),
    ['stoneKit', surfaceMaterial(set('Stein'), { core, formation: 'rock', metres: 5.2, strata: STRATA[theme], ledge: { color: '#ccbbaa', amount: 0.5 }, normalScale: 1.5, detail: 0.62, micro: 0, cloud: 0.3, vertexColors: true, seat: { color: '#aa9977' } })],
    ['cliff', surfaceMaterial(set('Fels'), { core, mossy: theme === 'jungle', icefall: theme === 'ice', formation: 'rock', strata: STRATA[theme], ledge: { color: '#ccbbaa', amount: 0.5 }, parallax: 0.058, layers: 14, normalScale: 1.5, detail: 0.62, micro: 0.65, cloud: 0.2 })], ['stone', surfaceMaterial(set('Findling'), { core, formation: 'rock', metres: 5.2, strata: STRATA[theme], ledge: { color: '#ccbbaa', amount: 0.5 }, normalScale: 1.5, detail: 0.62, cloud: 0.2 })], ['caveRock', theme === 'ice' && core ? glacierVault({ lamp: new THREE.Color('#ffe9cc'), level: 0.6 }) : caveMaterial(set('Höhle'), { core, tile: 15, strata: STRATA[theme], normalScale: 1.5 } as Any)]];
  if (theme === 'jungle' && core) { const kind = vec2(0.4, 0.3); mats.push(['Leuchtpilz', capSkin(kind)], ['Pilzschein', capGlow(kind)], ['Großpilz', hoodSkin()]); } // (plan step 2O)
  if (theme === 'desert') { const sand = new THREE.Color('#ccaa88'); mats.push(['Rieselsand', pourSkin(sand)], ['Aufschlagstaub', puffSkin(sand)], ['Turbinenstaub', swirlSkin(sand, 20)]); } // (plan step 2KA)
  // Every ground of the game, in a world with rain and in a dry one: solid and as the soft edge that blends into its neighbour
  if (GROUNDS_IN.includes(theme)) {
    const deck = buildSandDeck(2, []);
    SURFACES.forEach((s, i) => {
      if (!s.tex) return; const so = groundOptions(i, WORLDS[theme], { plx: 1, layers: 14, bump: true, sim: 2, core, sand: deck && trackLife(i) > 0 ? deck.look : undefined });
      for (const fade of [undefined, 'soft'] as const) mats.push([`${s.id}${fade ? ' weich' : ''}`, surfaceMaterial(set(s.id, !!s.tex.emissive), { ...so, ashen: theme === 'lava', fade })]);
    });
    // … and the five liquids: the open water of the world, the three lakes with a look of their own, molten lava
    const loop = { n: 4, frames: OCEAN_FRAMES, bytes: new Uint8Array(4 * 4 * 4 * OCEAN_FRAMES * BANDS.length).fill(128), high: [0.7, 0.2, 0.04], steep: [0.1, 0.2, 0.2], rough: [0.001, 0.003, 0.004] }, depth = { ...seaDepth(() => -3, 0, { cx: 0, cz: 0, W: 200, D: 200 }) };
    mats.push(['sea', waterMaterial(theme, tex('Wellen'), 0.3, undefined, undefined, { swell: 1, ocean: oceanLook(loop, oceanTexture(loop), seaMotion()), depth, sheet: true }, core)]);
    mats.push(['water', waterMaterial(theme, tex('Wellen'), 0.3, undefined, undefined, { swell: 1 }, core)], ['lavalake', lavaSeaMaterial(set('Schmelze', true), undefined, core)]);
    for (const l in LIQUIDS) mats.push([l, waterMaterial(theme, tex('Wellen'), 0.3, undefined, LIQUIDS[l], { swell: 0.4 }, core)]);
  }
  storyMaterials(theme).forEach((m, i) => mats.push([i ? 'storySoot' : 'story', m])); // (plan step 2D)
  if (GROUNDS_IN.includes(theme)) mats.push(...podMats()); // (part 3, step 3B)
  // … and what the start areas are made of
  { const atlas = tex('Schilder', true); mats.push(['building', buildingSkin(theme, atlas)], /* (plan step 2N) */ ...(theme === 'lava' && core ? [['pit', pitSkin()], ['billet', billetSkin()], ['pitGlow', pitGlow()], ['footLamp', footLamps(new THREE.Color('#ff6a1a'))], ['footCrack', footCracks()], /* (Magma-Inferno, plan step 2NA) */ ['vein', veinSkin()], ['veinGlow', veinGlow()], ['flow', flowSkin()], ['crack', crackSkin()], ['glassFloor', glassFloor()], ['bomb', bombSkin()], ['trail', trailSkin()], ['drop', dropSkin()], ['tubeLight', tubeLight()], ['tongue', tongueSkin()], /* (Aschefall-Sprint, plan step 2NB) */ ['hearthLight', tubeLight(undefined, { steady: true })], ['glass', obsidianSkin()], ['splinter', obsidianSkin(false)], ['meltfall', meltfallSkin()], ['meltfallGlow', meltfallGlow()], ['holeSky', holeSkin('sky')], ['holeBeam', holeSkin('beam')], ['holeSpot', holeSkin('spot')], ['ashVeil', veilSkin()], ['blow', blowGlow()], ['coldRock', rimedLining(caveMaterial(set('Kühlstollen'), { core, tile: 9.5, normalScale: 1.7, light: { color: new THREE.Color('#b9d6ff') } }))], ['tubeRock', tubeLining(caveMaterial(set('Röhrenbasalt'), { core, dry: true, tile: 9.5, normalScale: 1.7, light: { color: new THREE.Color('#ffbf8a') } }), true)]] as [string, THREE.Material][] : []), ...(theme === 'malastare' && core ? [['flare', flareSkin()], ['halo', haloSkin()], ['gasFlag', gasFlagSkin()], /* (Methan-Derby, plan step 2MB) */ ['blister', blisterSkin()], ['seepLight', seepLight()], ['resinTar', resinSkin('tar')], ['resinPale', resinSkin('pale')], ['rime', rimeSkin()], ['capsuleGlass', capsuleGlass()], /* (Malastare-100-Sprint, plan step 2MA) */ ['steam', plumeSkin({ tint: [0.9, 0.9, 0.8], glow: [0.1, 0.05, 0], drift: 5 }, 'Dampf')], ['burst', plumeSkin({ tint: [1, 1, 1], fire: true }, 'Brandfall')], ['blaze', blazeSkin()], ['slick', slickSkin(true)], ['puddle', slickSkin(false)], ['draw', drawSkin()], ['pool', poolSkin()], ['ore', oreSkin()], ['lampLit', lampLit(buildingSkin(theme, atlas), 'beacon', 'Lampenlicht')], ['fireLit', lampLit(buildingSkin(theme, atlas), 'fire', 'Feuerschein')], ['panRoad', surfaceMaterial(set('Platte', true), { core, pan: true, microScale: [23, 23], cloud: 0.2, bump: true })], ['oilRock', surfaceMaterial(set('Ölfels'), { core, formation: 'rock', oily: true, strata: STRATA.malastare, cloud: 0.2, bump: true })]] as [string, THREE.Material][] : []), ...(theme === 'ice' && core ? [['gallery', gallerySkin(buildingSkin(theme, atlas))], ['plates', plateSkin()], ['slope', slopeWindow()], ['clearIce', clearIce()], ['rill', rillSkin()], ['drips', dripSkin()], ['thinIce', skylightSkin(false)], ['beam', skylightSkin(true)], ['deepLight', deepLightSkin()],
    /* (Heulerschlucht-Sprint, plan step 2LB) */ ['banner', bannerSkin()], ['sweep', sweepSkin()], ['honey', honeyCrystal()], ['honeyLight', honeyLight()], ['clouds', cloudSkin()], ['cloudVeil', cloudSkin(true)], ['cloudHead', headSkin()], ['mineIce', glacierVault({ lamp: new THREE.Color('#ffb26a') })]] as [string, THREE.Material][] : []), /* (Frostspalt-Ring, plan step 2LA) */ ['cloth', clothSkin(0.5)], ['crowd', crowdSkin()]); }
  // … the animals, the craft and the people beside the road (plan step 2J)
  mats.push(['hide', lifeMat('walker', { size: 5, hip: 2 })], ['wing', lifeMat('bird', { size: 1.7 })], ['veil', lifeMat('veil')], ['machine', lifeMat('hover', { size: 12 })], ['craft', wornSkin(12)], ['onlooker', figureSkin()], ['flag', flagSkin()], ['lantern', lanternSkin()]);
  for (const [name, m] of mats) {
    m.name = name; const geo = new THREE.PlaneGeometry(20, 20, 2, 2); geo.rotateX(-Math.PI / 2); const n = geo.attributes.position.count;
    geo.setAttribute('aSeat', new THREE.BufferAttribute(new Float32Array(n * 4).fill(0.4), 4)); for (const [k, w] of [['aFoot', 3], ['aDrip', 2], ['aRim', 1], ['aHang', 4], ['aLine', 2], ['aBase', 1], ['aSeed', 1], ['aWide', 1], ['aWay', 1], ['aAge', 1], ['aGlow', 2], ['aCap', 1], ['aLit', 1], ['aFade', 1], ['aOver', 1], ['aCorner', 2], ['aSize', 2], ['aHome', 3], ['aChip', 4]] as const) geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * w).fill(0.5), w)); geo.setAttribute('aAnim', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1)); geo.setAttribute('part', new THREE.BufferAttribute(new Float32Array(n * 2).fill(1), 2)); geo.setAttribute('who', new THREE.BufferAttribute(new Float32Array(n * 4).fill(0.5), 4)); geo.setAttribute('way', new THREE.BufferAttribute(new Float32Array(n * 2).fill(0.7), 2)); geo.setAttribute('aSplat', new THREE.BufferAttribute(new Float32Array(n * 4).fill(0.3), 4)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); geo.setAttribute('aFade', new THREE.BufferAttribute(new Float32Array(n).fill(0.5), 1)); geo.setAttribute('aMat', new THREE.BufferAttribute(new Float32Array(n * 4).fill(0.5), 4)); geo.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(n).fill(0.5), 1)); geo.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(n * 4).fill(0.5), 4)); geo.setAttribute('mask', new THREE.BufferAttribute(new Float32Array(n * 4).fill(0.1), 4)); geo.setAttribute('coat', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.5), 3));
    const mesh = new THREE.Mesh(geo, m); mesh.userData = { scorch: 0, glow: 0, flapAngle: 0, flapTilt: 0, open: 0, heat: 0, gimbal: new THREE.Vector2(), glowCol: new THREE.Color(), veil: 0, power: 1, pinch: 0, reach: 1, jetPhase: new THREE.Vector2(), aim: new THREE.Vector3(0, 0, -1), lamp: new THREE.Vector4(), tone: new THREE.Vector3(), at: new THREE.Vector3(), age: 0.2, size: 5, seed: 1, slim: new THREE.Vector2(1, 1), port: new THREE.Vector4(0.8, 0.6, 0, 0), gape: 0.05, look: new THREE.Vector4(0.5, 4, 0.7, 0), spin: new THREE.Vector2(0, 1), ...(name === 'podStrahlRaum' ? { size: new THREE.Vector3(0.6, 0.6, 3) } : {}) }; mesh.receiveShadow = mesh.castShadow = true; mesh.frustumCulled = false; scene.add(mesh);
  }
  const dust = new Particles(1.5, 0, 2, { shadows: shadow, compute: true }), at = new THREE.Vector3(0, 1, 0); dust.alpha.mat.name = 'dust'; dust.add.mat.name = 'glow'; scene.add(dust.group); // (one billow and one spark: what is not drawn is not counted)
  for (const pool of [dust.alpha, dust.add]) pool.spawn(at, at, 9, 1, 2, new THREE.Color(1, 1, 1), new THREE.Color(1, 1, 1), 0.5, 1, 0, PUFF);
  dust.update(0.016, camera.position, 0); dust.alpha.field!.pod(0, at, at); dust.alpha.field!.step(renderer, 0.016);
  { // what breaks (breakage/): its pieces take their place from a texture in the vertex stage
    const { breakShape } = await import('../../src/game/breakage/shapes'), { breakSkin, WIDE } = await import('../../src/game/breakage/skin'), g = breakShape('kristall', theme, 1).geometry, cells = new THREE.DataTexture(new Float32Array(WIDE * 4).fill(1), WIDE, 1, THREE.RGBAFormat, THREE.FloatType); cells.minFilter = cells.magFilter = THREE.NearestFilter; cells.needsUpdate = true;
    g.setAttribute('aObj', new THREE.InstancedBufferAttribute(new Float32Array(1), 1)); g.instanceCount = 1; const mesh = new THREE.Mesh(g, breakSkin(theme, set('Bruch'), cells)); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh);
  }
  const post = new NextPost(renderer, scene, camera, gfx, { world: theme, sun, sunShadow: shadow, flare: true, rain: 0 } as Any);
  for (let i = 0; i < 2; i++) { hot?.set({ dir: new THREE.Vector3(0.4, 0.5, 0.6).normalize(), colour: new THREE.Color(1, 0.9, 0.8), power: 4, dark: 0, storm: 0, sky: new THREE.Color(0.7, 0.8, 1) }); hot?.place(new THREE.Vector3()); shadow.update(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)); post.render(1 / 60); }
  post.dispose(); lamps.dispose();
  broken = [...twice]; return new Map(found);
}

export interface LimitRow { theme: string; /** dearest material first */ materials: { name: string; textures: number; samplers: number }[]; /** what the ground binds; empty = it was not drawn, the count says nothing */ ground: string[]; /** names a shader declares twice, WebGPU refuses it then */ broken: string[] }
export const LIMIT = MAX;
export async function shaderLimits(themes: string[] = THEMES): Promise<LimitRow[]> {
  const back = pretend(), rows: LimitRow[] = [];
  try {
    for (const theme of themes) {
      const r = await world(theme);
      rows.push({ theme, materials: [...r].map(([name, v]) => ({ name, textures: v.textures, samplers: v.samplers })).sort((a, b) => b.textures - a.textures), ground: r.get('terrain')?.list ?? [], broken });
    }
  } finally { back(); }
  return rows;
}

if (/shaderlimits/.test(process.argv[1] ?? '')) {
  if (process.env.CORE) (globalThis as Any).__SURFACE_CORE = process.env.CORE === '1';
  const only = process.env.THEME, rows = await shaderLimits(only ? [only] : THEMES); let bad = 0;
  for (const { theme, materials, ground, broken: names } of rows) {
    const over = !ground.length || names.length > 0 || materials.some(m => m.textures > MAX || m.samplers > MAX); if (over) bad++;
    console.log(`${theme.padEnd(10)} ${!ground.length ? 'FEHLT   ' : over ? 'ZU VIELE' : 'ok      '} ${materials.slice(0, 4).map(m => `${m.name} ${m.textures}/${m.samplers}`).join(' · ')} (${materials.length} Materialien)`);
    if (names.length) console.log(`  doppelt vergeben: ${names.slice(0, 4).join(' · ')}`);
    if (only) console.log(`  Gelände: ${ground.join(' | ')}`);
  }
  console.log(bad ? `Shader limits: ${bad} world(s) above ${MAX} textures or samplers per stage.` : `Shader limits: ${rows.length} world(s), at most ${MAX} textures and samplers per stage.`);
  process.exit(bad ? 1 : 0);
}
