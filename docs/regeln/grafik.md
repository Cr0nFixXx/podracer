# Rules: rendering, materials, textures, culling, particles

Part of `CLAUDE.md`. Read before changing the renderer, TSL materials, post-processing, culling, textures or particles. Design intent: `DESIGN.md` → section 7. Sky/fog/lights: `umwelt.md`. Pod materials: `pods.md`. Archived prior version: [grafik.md](../archiv/2026-12-23/regeln/grafik.md).

## Renderer & TSL
- **Imports:** renderer/node classes from `three/webgpu`, TSL from `three/tsl`. **No `ShaderMaterial`, `onBeforeCompile` or `EffectComposer`.**
- **WGSL strictness:** no constant `smoothstep(a, b, x)` with `a >= b` (use `ssInv`). Keep `.sample()` in uniform control flow; inside `If`/`Loop` use `textureLoad(...)` (depth), `.level(0)`, or `.grad(dx, dy)` with gradients hoisted outside the branch. In `Fn((_params, builder) => ...)`, `builder` is the 2nd arg.
- **Texture binding limit (16/stage):** height lives in `map.a`, roughness in `normalMap.a`. Always test **volcanic terrain** with 2 sun cascades AND 2 local shadow lights (gravel/crust reuse basalt normals to stay ≤ 16; never hide a failure by disabling lights/terrain).
- **Instanced meshes:** use `positionGeometry`, not `positionLocal` (the latter already includes the instance matrix).
- **Additive & rims:** additive fill stays ~`0.01–0.1` (0.14 linear blue already reads mid-blue). Keep disc rims narrow (`pow(r, 14)` = outer 8 % area). `screenUV` origin is **top-left** on both WebGPU and WebGL2 (flip NDC y: `0.5 - ndc.y * 0.5`).
- **Warmup:** `LakeMirror` preallocates at real viewport size and warms both LODs; `warmLakeSurfaces` disables frustum culling temporarily (restore in `finally`).

## Views (splitscreen, ADR 0004)
- **One renderer, one scene, one `THREE.CanvasTarget` per Ansicht** (`Game.views: PlayerView[]`). No `ArrayCamera`, scissor viewports or second renderer. Requires **WebGPU** (WebGL2 throws; menu locks it).
- **`Game.cur` / `withView(v, fn)`:** per-view code reads `this.camera`, `this.player`, `this.post`, `this.audio` (never `this.views[0]`). Simulation runs once/frame; camera, HUD, minimap, lens, audio, stuck hint and culling run per view.
- **Per-view `renderView` hooks:** canvas target, sky position, `placeShadow` (`view.shadowAt`), `world.view(cam)`, `applyCulling(view)`, `particles.setView(cam, vel)`, `setAmbientFade(1 − view.cover)`, `particles.setScale(rect.h × dpr)`, and `setCockpitView` (own view only). Any new camera-bound system needs a line here.
- **Sizing & warmup:** call `setCanvasTarget(v.target)` before `setPixelRatio`/`setSize` and before `await v.post.warmup(r)`, then restore view 1. `Game.splitGfx` forces `{ csm: false, surfaceSim: 0 }` without mutating the saved profile. `viewFov` preserves 16:9 horizontal FOV on wider-than-16:9 views.

## Occlusion culling & shadow layers (`src/game/culling.ts`, 2026-12-22)
- **Pure, Node-testable `WorldCuller`** (exposed as `world.culler`, toggleable via `culler.enabled` for A/B pixel-diff; unit checks `culling:`):
  - **2.5D horizon culling:** `MinHeightGrid` stamped from exact `17×17` terrain quadtree leaves (+ track carving) and `buildWallChains` canyon-wall polylines, lazy `192 × 16` polar horizon buffer (`HORIZON_BINS`, `HORIZON_RINGS`) with exact 2D wedge-distance refinement.
  - **Tunnel/cave portal culling:** `buildTunnelZones` (Luebke–Georges) for opaque tunnels/caves; **skips `tun === 2`** (glass sea tubes). `culler.justUnsealed` triggers `sunShadow.invalidateFar()`.
  - **Rivals:** `Game.applyCulling(view)` also tests in-frustum rival pods via `PodVisual.setOccluded`.
- **Shadow-safe layers:** `SUN_SHADOW_LAYER = 21` (enabled on single-map and CSM shadow cameras; `setMeshOccluded` keeps sun-shadow casters on layer 21 so shadows never pop while hiding from the main camera). `LOCAL_SHADOW_LAYER = 22` (restricts `RaceLights` shadow cameras to hero, near-rival and nearby casters).
- **Static flags:** `StaticBatcher` merges world-space chunks into 580 m tiles (no `BatchedMesh`, exposes `created`); `addArches` builds per-arch meshes; static instanced/arch/skyline meshes set `matrixAutoUpdate = false`.

## HDRIs, normals & materials
- **Per-world HDRIs (`worldHdri.ts`):** bespoke linear `HalfFloatType` equirectangular HDRIs for all 9 `THEMES` (`createWorldHdri` → `makeHdriDome` → PMREM at `ENV_MAP_SIZE = 512`, or `256` at `texRes 512`) and both showroom stages (`createShowroomHdri`). New theme → add to `WORLD_HDRI` (unit check `hdri:`).
- **POM, bump & `stationMaterial` (`materials.ts`):** distance-adaptive POM caches `prevH` across steps and adds soft directional self-shadowing from `SUN_LIGHT` (with early-out), cavity `aoNode`, and specular AA. `stationMaterial(wallTex)` gives Oovo IV detention blocks world-space triplanar plating reusing `wallTex` + `macroTexture()` (passed optionally into Node-safe `addDetention`).
- **Normals & displacement:** terrain/water/lava use derivative-free `xzNormalToView` / `transformNormalToView` + `polygonOffset`. Roads/cliffs/pods use 128× pre-scaled derivative TBN with silhouette-jump rejection. Never apply vertex `displace` to `wallMat`; taper `roadMat` displacement to 0 at `uv.x = 0/1`. Never use randomly rotated sampling on painted kerb atlases.
- **Soft-blended ground (`surfaceMaterial(…, { fade: 'soft' })`):** `transparent` with `depthWrite`, `alphaTest = 0.012`, `userData.ground` (counts as opaque in SSR). Draw via `GROUND_ORDER.BODY` (shoulders) then `GROUND_ORDER.OVER` (transitions/drifts). Keep solid roads on opaque `surfMat`, never `surfBlend`.
- **Built wall vs. natural rock (`hasBuiltWall` in `data.ts`):** on Aquilaris and Oovo IV, `wallTex`/`wallMat` (`cliff`) is strictly for **built** structures; `rockTex`/`rockMat` (`rock`) is for everything that **grew** (border rocks, boulders, arches, asteroids, ground-cover stones, terrain cliffs). Add any new man-made-wall theme to `hasBuiltWall`.
- **Caves & mines (`caveMaterial`):** world-space triplanar projection (15 m repeat, `|n|⁴` weights) with triplanar parallax and hoisted-gradient early-outs. Exterior berms/headwalls stay `surfaceMaterial`. Open-air Oovo IV mines draw the vault twice from **one** geometry (`mine.vault` `FrontSide` lit, `mine.hull` `BackSide` unlit rock) so lamp light never leaks outside. Gorge cables in `trackDetail.ts` skip `s.roof > 0` *after* drawing RNG values.
- **Terrain steepness:** `aSplat.w` stores `1 − normal.y` of the steepest of the 6 incident faces (prevents rock „teeth" at cliff rims; unit check `terrain:`).
- **Glint grains (`terrainMaterial.ts`):** `GLINT_CELLS = 22`, `GLINT_ROUGH = 0.59` (must stay well above the SSR mirror gate; no emissive sparkle).
- **Dynamic surfaces (`surfaceSim` 0/1/2):**
  - `sandDeck.ts`: 3-tap height relief with `.level(0)` early-outs; troughs wipe base ripples (`SAND_PRESS`). `driftVeil` uses two soft cloud channels (never ridged noise).
  - `waterDeck.ts` / `waterMaterial`: 8 dispersive `swellWaves` bands + `waterDetailTexture()` (512 px); near field + 2 m far cascade (192/256 cells, fades 191–386 m) with `.level(0)` early-outs. Base ocean/lava planes must be horizontal in local space (`liquidPlane`).
  - `buildBasins` displacement: `57` columns at level 1, `97` + interpolated rows at level 2; taper `aSwell` to 0 at edges.
  - `lavaDeck.ts`: `LavaField` (60 Hz, one RGBA8 upload/changed frame) uses `WakeLayer('lava')`, not `splashes`. Liquid lava = flowing-lava photo (`LAVA_TEX` → `lavaSeaMaterial`); solid `crust` = generated columnar basalt (`set: ''`, `tex.glow = 2.8`; emissive colour is applied twice, so pick it lighter).
  - `snowDeck.ts`: one `RGBAFormat` `DataTexture` (R cut, G undisturbed depth, B transported bank height), linear filter, no mipmaps, `needsUpdate` only when dirty; vertex reads use `.level(0)`; index order `i0, i1, i2` (`tangent × right` points down).

## Post-processing (`src/game/post.ts`)
- **AO:** 6-pair multi-scale symmetric `textureLoad` depth concavity (0 MRT, 0 flat-plane striping, immune to transparents), fade `38–135 m`, emissive guard, early-out when `strength ≤ 0.01`.
- **Bloom & grading:** when SSR or AO is active, materialize once via `convertToTexture(col)` before `bloom(col, 0.2 * bloomStrength, 0.28, 2.1)` (0.5× res). HDR clamp `[0, 12]`, subtle filmic grading, **zero film grain**. God rays = 14-tap `textureLoad` (keep `gRay.toVar()`).
- **Sun shafts (`sunShafts.ts`, `volumetrics === 3 && shadows > 0`, reworked 2026-12-22):** half-res shadow-map march (`18` steps, `24` at `shaderDetail >= 2`), `SHAFT_GLOW = 2.0`, `SHAFT_MAX = 0.24`, `SHAFT_SHADE = 0.48`, `SHAFT_FAR = [400, 1500]`. **No mipmaps / no screen-mean gate** (that caused tunnel-exit/arch flicker): uses smooth camera-depth `mouthU` + per-ray `beam`/`shade` with early-outs.
- **SSR & lake mirror:** `metalrough.r` = reflectivity, `.g` = roughness, `.b` = `0..0.5` metal / `0.625..0.75` icy ground / `0.875` frozen lake / `1.0` liquid lake; `metalnessNode` gates out rough/distant/sky pixels before tracing. In r187, SSR `.a` is hit distance, not opacity. `resolveMirror` adds ice-only smoothing; `resolvePlane` blends the 9-tap planar lake mirror (0.73 water, 0.82 ice). `reflRes` (0.35–1) and `ssr` are restart-only.
- **Optical raindrops & heat haze (`visor.ts`, `post.ts`):** gated by `gfx.lensFx`. Derive `dropRim` from **unscaled** `texel.b` + `unitLen` before multiplying by `amount` (otherwise fading/tunnel drops become flat grey discs) and recover un-faded `nSlope` for highlights. Flare peak add `< 0.85`. Heat haze uses **10** projected segments (up to 6 player nozzles + 1/bank on 2 nearest rivals) at `HEAT_HAZE_AMP = 0.00125`.
- **Warmup:** `WARM_FRAMES = 5` (multi-pass SSR/bloom/SMAA chains finish creating inner pipelines across frames). Always `await post.warmup(renderer)` before `onReady()`.

## Live vs. restart settings & sun shadows
- **Live (`Game.LIVE_GFX`):** `fov`, `showFps`, `renderScale`, `lodBias`, `podDetail`, `weatherFx`, `preset`, `bloom`, `bloomStrength`, `ao`, `godRays`, `motionBlur`, `cinematic`, `aa`, `lensFx`, `shadows`, `particles`, `drawDistance`, `volumetrics`, `anisotropy` (updates both world and pod textures). `POST_KEYS` or `shaftsOn` changes call `rebuildPost`. Keep `README.md` and pause UI in sync.
- **Sun shadows (`sunShadow.ts`):** single owner of shadow box/bias/CSM (9-tap `FilteredSun`). `SH_BACK = 2000 m`, `SH_BEYOND = 2400 m` (biases in metres ÷ depth range). Single-map `SH_BOX`: `120/76/2048` (196 m), `150/95/3072` (245 m), `180/115/4096` (295 m), soft edge fade `0.76–0.97`. CSM (Ultra): 2 cascades, `CSM_SPLIT = 0.146` (~102 m), `CSM_FAR = 700`, `CSM_DECOR_REACH = 420`; `onFov()` and `invalidateFar()` refresh the far cascade. Terrain never casts; `decorCells` scales by `lodD * lodB + secPad` with `shMax` (`110/120 m`) for small scree.

## Textures & caching
- **16 PBR photo sets (`src/assets/pbr/<name>_{c,n,p}.jpg`, lava also `_e`):** 1024 px tileable CC0 JPEGs, registered via `photoAssets.ts` (Node CI and `?nophoto` fall back to procedural `kind`). New set → `tools/photos/pbr.py`, `photoAssets.ts`, `README.md` credit. Never re-add un-warped Worley cracks to `rock`.
- **Workers & memory:** `texCore.ts` stays free of `three`/DOM. `worldTextureSpecs` is the single list for pre-warm and `buildWorld`. `beginTextureEpoch()` retains only current + previous world in RAM.
- **IndexedDB cache (`texStore.ts`, bypass `?nocache`):** `restoreSkyTiles()` before sky/PMREM, `restoreSurfaceTiles()` alongside world jobs (256² macro, 512² clouds/tiles, `surfaceTileKey` includes generator fingerprint). Hash embedded URLs once; defer writes 2.5 s; prune > 420 MiB; never persist failed-load fallbacks or live sim fields.
- **Ground cover (`groundCover.ts`):** cutout plants use separate full-bleed colour + alpha canvases and a steep alpha step before distance dither. Stones/pebbles use world-space triplanar `rockTex` (`STONE_TILE = 3.5 m`, `rockOf()`).

## Particles (`src/game/particles.ts`)
- **Stateless GPU ring buffers:** `Pool.spawn` writes `5 × vec4`; vertex shader integrates drag/gravity in closed form (no CPU `pos/vel` loop). Tests calling `Game.update()` without rendering must call `pool.fullUpload()`.
- **Styles:** `DISC` (0), `0..PUFF` (1, eroded sun-shaded billow, never brighter than its colour), `STREAK` (−1, velocity-stretched spark), and `whirlStyle` (≥ 2; keep shader and `whirlOffset` in sync; fades in by `age`, not life share). New emitters/layers go behind `fine` (`shaderDetail >= 1`) so detail 0 stays lean.
- **Soft edges & size cap:** one shared `viewportDepthTexture()` across both pools when `fine && amount >= 1` (never add a second node – doubles the depth copy). Size cap opens from 7–8 % near to 10 % (15 % when `big`) only beyond 10 m.
- **Wakes & smoke:** inherit ~80 % pod velocity, jitter back by up to 1 frame of travel (no beads), follow `roadClimb()`, shade unlit dust via `max(snowLight, (sunBaseI − 0.9) / 1.8)` (or `dustShade` indoors), keep shaded blue-grey tones for snow on bright worlds. `rivalTrailReach` / `moonWakeFar` thin rival wakes to 156 / 270 / 385 m (regolith: 260 m at `sd=1`, 385 m at `sd=2`). `engineSmoke` is a two-tier progressive plume from `SMOKE_START_HP = 78 %`. No baked skid marks on natural ground (`props.ts` scorch only on `surf === 0`).
- **Pool sizes:** `add` = `4200` (`big` = `amount > 1 && fine`) else `min(3200, 2400·amount + 300)`. `alpha` = (`5800` if `big` else `min(2200, 1600·amount + 300)`) + `smokeRoom` (`650·min(1, amount)` if `fine`) + `extraAlpha·min(1, amount)` (`sprayRoom` + `1400` snow + `MOON_DUST_ROOM = 5200` on regolith at `sd >= 1`).

## Performance target
- **Ultra** targets a gaming PC (Core i9 + RTX 4090, ADR 0002); lower presets must not get slower. Software GL cannot measure FPS – report draw calls, triangles and A/B pixel diffs. Splitscreen's ~4× laptop cost is tracked in `TODO.md`.
