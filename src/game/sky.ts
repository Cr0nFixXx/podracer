import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import type { ThemeDef } from './data';
import { SKY_GRADE } from './radiance';
import { cloudAtlas, macroTexture } from './textures';
import type { SkyPhotos } from './render/skyPhotos';
import { companionDisc, isHot } from './render/hotLand';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { asin, atan, cameraProjectionMatrix, cross, dot, exp, float, max, mix, modelViewMatrix, normalize, oneMinus, positionLocal, pow, sin, smoothstep, step, texture, uniform, vec2, vec3, vec4 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
const ssInv = (a: number, b: number, x: N) => oneMinus(smoothstep(b, a, x));

let stars: THREE.DataTexture | undefined;
function skyTile(bytes: Uint8Array, w: number, h: number) {
  const map = new THREE.DataTexture(bytes,w,h);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true; map.needsUpdate = true;
  return map;
}

/** Store cool and warm flux separately, not RGB plus unused alpha. This gives
 * smaller discs at nearly the old byte budget and colour-correct mip filtering. */
export function starAtlas() {
  if (stars) return stars;
  const w = 3072, h = 1536, data = new Uint8Array(w*h*2);
  let seed = 711020;
  const rnd = () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296;
  for (let i = 0; i < 5600; i++) {
    const x = rnd()*w, lat = Math.asin(2*rnd()-1), y = h*(0.5+lat/Math.PI);
    const intensity = 0.065 + 0.88*rnd()**4, width = 0.207 + intensity*0.341, tint = rnd()**2;
    const azimuth = Math.max(0.26, Math.cos(lat));
    for (let dy=-2; dy<=2; dy++) for (let dx=-4; dx<=4; dx++) {
      const px = Math.floor(x)+dx, py = Math.floor(y)+dy;
      if (py<0 || py>=h) continue;
      const dist = ((px+0.5-x)*azimuth)**2 + (py+0.5-y)**2;
      const a = intensity*255*(Math.exp(-dist/width) + 0.012*intensity*Math.exp(-dist/2.1));
      const off = (py*w+(px+w)%w)*2;
      data[off] = Math.min(255,data[off]+a*(1-tint));
      data[off+1] = Math.min(255,data[off+1]+a*tint);
    }
  }
  stars = skyTile(data,w,h);
  stars.format = THREE.RGFormat;
  stars.wrapT = THREE.ClampToEdgeWrapping;
  return stars;
}

export function sunDirection(theme: ThemeDef) {
  const el = theme.sunElev * Math.PI / 180, az = theme.sunAz * Math.PI / 180;
  return new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).normalize();
}

export function sunDirection2(theme: ThemeDef) {
  const el = (theme.sunElev - 2.5) * Math.PI / 180, az = (theme.sunAz + 7) * Math.PI / 180;
  return new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).normalize();
}

/**
 * Fast procedural sky dome (TSL):
 *  - The weather timeline lights two drifting cloud layers. Oovo IV keeps its belt and gas giant.
 *  - Environment captures omit tiny stars and hard solar discs to avoid strobing on reflective surfaces.
 */
export function makeSky(theme: ThemeDef, forEnv = false, radiance?: THREE.Texture, photos?: SkyPhotos) {
  const isPrison = theme.terrain === 'prison';
  const hasSun2 = !photos && !forEnv && (theme.id === 'desert' || theme.id === 'mesa');
  const uniforms = {
    top: uniform(new THREE.Color(theme.skyTop)),
    horizon: uniform(new THREE.Color(theme.skyHorizon)),
    sunColor: uniform(new THREE.Color(theme.sunColor)),
    sunDir: uniform(sunDirection(theme)),
    clouds: uniform(theme.clouds),
    time: uniform(0),
    sunDir2: uniform(sunDirection2(theme)),
    flash: uniform(0), // lightning: lights the cloud deck from inside (weather.ts)
    flashCol: uniform(new THREE.Color(0.5, 0.6, 0.85)), // its colour (methane storm on Malastare: green – environment.ts METHANE)
    stars: uniform(theme.stars ?? 0), cloudLit: uniform(1), // runtime-blended by the environment timeline
  };

  const d = normalize(positionLocal);
  const sd = max(dot(d, normalize(uniforms.sunDir)), 0.0);
  let col = mix(uniforms.horizon, uniforms.top, pow(max(d.y, 0.0), 0.55));
  col = mix(col, uniforms.horizon.mul(0.6), ssInv(0.0, -0.25, d.y));
  // Smooth solar corona; omit the pinpoint disc from the reflection probe.
  // (no air on the prison moon: the sky is black right up to the disc, only the glare of the lens is left. It had a grey halo half the sky wide)
  col = col.add(uniforms.sunColor.mul((isPrison ? pow(sd, 900.0).mul(0.5).add(pow(sd, 90.0).mul(0.035)) : pow(sd, 6.0).mul(0.26).add(pow(sd, forEnv ? 24.0 : 64.0).mul(forEnv ? 0.37 : 0.57))).mul(oneMinus(uniforms.stars.mul(0.85)))));

  // The next chain: a photograph instead of gradient, haze, clouds and sun disc. Stars, aurora, moon and lightning stay on top of it.
  if (photos) col = photos.colour(d, forEnv);
  if (photos && !forEnv && isHot(theme.id)) col = col.add(companionDisc(d)); // (the pictures show one sun, this land has two)
  // Night sky is attenuated by the cloud decks and the horizon below.
  const nightMix = isPrison ? float(1) : uniforms.stars;
  const [light, sky] = SKY_GRADE[theme.id] ?? [1, 0];
  if (!photos && radiance && (forEnv || sky > 0)) {
    const az = Math.PI * (0.5 - theme.sunAz / 180);
    const coords = vec2(atan(d.z, d.x).sub(az).mul(1 / (2*Math.PI)).add(0.5), asin(d.y.clamp(-1,1)).mul(1/Math.PI).add(0.5));
    const shot = texture(radiance, coords).level(0).rgb.mul(light);
    // (the prison moon: its picture shows a blue nebula, four times as blue as red, and every shadow and every cave floor was navy. Without air a shadow
    //  is filled by sunlit dust and the planet alone: the same brightness, a touch warmer than grey.)
    const hdr = isPrison ? vec3(dot(shot, vec3(0.3, 0.55, 0.15))).mul(vec3(1.05, 1.0, 0.93)) : shot;
    if (forEnv) {
      // Keep the brightest sky in the dynamic timeline as the exposure reference.
      const lum = new THREE.Color(theme.skyTop).lerp(new THREE.Color(theme.skyHorizon), 0.6);
      const ev = isPrison ? 0.78 : Math.min(1.2, 2.5 * (lum.r*0.213 + lum.g*0.715 + lum.b*0.072));
      col = mix(col, hdr.mul(ev), mix(0.76, 0.49, smoothstep(-0.11,0.36,d.y)));
    } else {
      // Modulate cloud contrast rather than adding another photographic sun.
      const textureLight = hdr.div(hdr.add(0.7)).mul(1.8).add(0.19);
      const horizon = smoothstep(theme.id === 'ice' || theme.id === 'aquilaris' ? 0.21 : 0.024, 0.45, d.y);
      const strength = horizon.mul(sky).mul(isPrison ? 1 : oneMinus(nightMix));
      col = mix(col, col.mul(textureLight), strength);
    }
  }
  const altitude = max(d.y, 0);
  const sunFade = oneMinus(nightMix);
  if (!photos && !forEnv && !isPrison) {
    // Blue zenith and a shallow warm aerosol layer at lower sun elevations.
    const dusk = ssInv(0.48,0.075,uniforms.sunDir.y).mul(sunFade);
    const haze = exp(altitude.mul(-5.7)).mul(smoothstep(-0.04,0.056,d.y));
    const amber = mix(uniforms.horizon,vec3(1,0.361,0.087),dusk.mul(0.71));
    // Less blue at grazing angles, a violet counterglow opposite a low sun.
    const zenith = uniforms.top.mul(vec3(0.61,0.839,1.103));
    const counter = max(dot(d,uniforms.sunDir.negate()),0);
    const belt = exp(altitude.sub(0.168).pow2().mul(-58)).mul(dusk).mul(counter).mul(0.34);
    col = mix(col,zenith,smoothstep(0.054,0.67,d.y).mul(sunFade).mul(0.59));
    col = mix(col,vec3(0.53,0.184,0.242),belt);
    col = col.add(amber.mul(haze).mul(pow(sd,4).mul(0.38).add(0.09)).mul(sunFade));
  }
  if ((theme.stars !== undefined || isPrison) && !forEnv) {
    const uvSky = vec2(atan(d.z,d.x).mul(1/(2*Math.PI)).add(0.5),asin(d.y.clamp(-1,1)).mul(1/Math.PI).add(0.5));
    const flux = texture(starAtlas(),uvSky).rg;
    const field = vec3(0.651,0.779,1).mul(flux.x).add(vec3(1,0.78,0.51).mul(flux.y));
    const skyPos = d.xz.add(d.y.mul(vec2(0.361,0.74)));
    const dust = texture(cloudAtlas(),skyPos.mul(0.55)), filaments = texture(cloudAtlas(),skyPos.mul(1.92));
    const latitude = dot(d,vec3(0.281,0.891,-0.356)).add(dust.r.sub(0.5).mul(0.178));
    const lane = exp(latitude.add(filaments.g.sub(0.5).mul(0.117)).pow2().mul(-372));
    const band = exp(latitude.pow2().mul(-16)).mul(dust.r.mul(0.65).add(filaments.b.mul(0.35))).mul(oneMinus(lane.mul(0.64)));
    const nebula = mix(vec3(0.026,0.047,0.132),vec3(0.111,0.052,0.095),dust.g);
    // (the prison moon: hard white against black. Of the clouds of stars only a breath is left, in grey rather than violet)
    const veil = isPrison ? mix(nebula, vec3(dot(nebula, vec3(0.3, 0.5, 0.2))), 0.62).mul(0.26) : nebula;
    col = col.add(field.mul(isPrison ? 1.3 : 1.12).add(veil.mul(band)).mul(nightMix).mul(smoothstep(0.042,0.257,d.y)));
  }
  if (theme.id === 'ice' && theme.stars !== undefined && !forEnv) {
    const az = atan(d.z, d.x), t = uniforms.time;
    let glow: N = vec3(0.0);
    // [elevation of the lower edge (sin), how far it waves, waves round the horizon, drift, phase, azimuth of its middle]
    for (const [e0, amp, k, w, p, a0] of [[0.2, 0.05, 3, 0.021, 0.4, 0.6], [0.34, 0.07, 2, -0.016, 2.1, 2.4], [0.26, 0.04, 5, 0.012, 4.4, -1.9]]) {
      const edge = float(e0).add(sin(az.mul(k).add(t.mul(w)).add(p)).mul(amp)).add(sin(az.mul(7.0).sub(t.mul(0.05)).add(p * 2.3)).mul(0.018));
      const up = d.y.sub(edge);
      const body = smoothstep(0.0, 0.025, up).mul(exp(up.mul(-6.5)));
      const rays = sin(az.mul(70.0).add(sin(az.mul(9.0).add(t.mul(0.07)).add(p)).mul(3.0)).add(t.mul(0.25))).mul(0.5).add(0.5).mul(sin(az.mul(23.0).sub(t.mul(0.11)).add(p * 1.7)).mul(0.3).add(0.7));
      const part = smoothstep(-0.15, 0.6, sin(az.sub(a0).add(Math.PI / 2))); // (the half of the horizon round its middle)
      glow = glow.add(mix(vec3(0.16, 0.95, 0.5), vec3(0.5, 0.26, 0.9), smoothstep(0.04, 0.36, up)).mul(body).mul(mix(0.4, 1.0, rays.mul(rays))).mul(part));
    }
    col = col.add(glow.mul(0.55).mul(uniforms.stars).mul(smoothstep(0.05, 0.16, d.y)).mul(ssInv(0.86, 0.7, d.y)));
  }
  let covN: N = float(0.0);
  if (!photos && theme.clouds > 0.001) {
    const m = cloudAtlas();
    const cuv = d.xz.div(max(d.y, 0.0).add(0.1)).mul(0.26).add(vec2(uniforms.time.mul(0.0025), uniforms.time.mul(0.0014)));
    const ridge = texture(m, cuv), wisps = texture(m, cuv.mul(2.3).add(0.37));
    const billow = texture(m,cuv.mul(3.512).add(ridge.gb.mul(0.217)).add(uniforms.time.mul(0.0019)));
    const cn = ridge.r.mul(0.62).add(wisps.g.mul(0.241)).add(billow.b.mul(0.139));
    const edge = float(0.613).sub(uniforms.clouds.mul(0.442));
    const cov = smoothstep(edge,edge.add(0.147),cn).mul(smoothstep(0,0.17,uniforms.clouds));
    // Cloud albedo is lit by the ambient sky level: white by day, dark at night / under ash skies (was a constant 48 % white)
    const hc = new THREE.Color(theme.skyHorizon), tc = new THREE.Color(theme.skyTop);
    const lit = Math.min(1, (0.2126 * hc.r + 0.7152 * hc.g + 0.0722 * hc.b) * 2.4 + (0.2126 * tc.r + 0.7152 * tc.g + 0.0722 * tc.b) * 0.8);
    uniforms.cloudLit.value = lit;
    let cc = mix(uniforms.horizon.mul(1.08), vec3(uniforms.cloudLit), 0.48).mul(pow(sd, 4.0).mul(0.45).add(0.75));
    cc = mix(cc, uniforms.sunColor.mul(1.3), pow(sd, 12.0).mul(0.55));
    if (!forEnv && !isPrison) {
      // A sheared upper layer drifts over the lower cloud deck. It is lit by the same day/night timeline.
      const shear = ridge.gb.sub(0.5).mul(0.18);
      const silk = texture(m, cuv.mul(vec2(1.7, 5.4)).add(shear).sub(uniforms.time.mul(0.0021)));
      const cover = smoothstep(0.475, 0.76, silk.r.mul(0.66).add(wisps.r.mul(0.34)));
      const high = cover.mul(smoothstep(0.021, 0.159, d.y)).mul(uniforms.clouds.mul(0.21).add(0.117));
      col = mix(col, mix(cc, uniforms.sunColor, pow(sd, 11).mul(0.45)), high);
      const thickness = cn.mul(0.48).add(silk.g.mul(0.29)).add(ridge.b.mul(0.23));
      const sunward = texture(m, cuv.add(uniforms.sunDir.xz.mul(0.029))).r;
      const folds = smoothstep(0.31, 0.78, thickness.sub(sunward.sub(ridge.r).mul(0.78)));
      cc = cc.mul(mix(vec3(1.005, 0.997, 0.977), vec3(0.57, 0.626, 0.731), folds));
    }
    const cloudRim = cov.mul(oneMinus(cov)).mul(3.4).mul(pow(sd,7));
    cc = cc.mul(float(0.796).add(billow.r.mul(0.337))).add(uniforms.sunColor.mul(cloudRim).mul(0.41));
    cc = mix(cc,cc.mul(vec3(0.36,0.48,0.765)),nightMix);
    col = mix(col,cc,cov.mul(smoothstep(0.006,0.166,d.y)).mul(0.92));
    covN = cov;
  }
  if (!forEnv) col = col.add(vec3(uniforms.flashCol).mul(uniforms.flash).mul(covN.mul(0.75).add(0.25)).mul(smoothstep(-0.05, 0.3, d.y)));

  if (!forEnv) {
    const transmission = oneMinus(covN.mul(0.91));
    const sun = smoothstep(0.99926,0.99951,sd).mul(4.4).mul(sunFade);
    if (!photos) col = col.add(uniforms.sunColor.mul(sun).mul(transmission));
    if (!isPrison && theme.stars !== undefined) {
      // Light a sphere in its own tangent frame so the terminator curves and
      // the surface features stay attached as the moon changes azimuth.
      const east = normalize(cross(vec3(0,1,0),uniforms.sunDir).add(vec3(0.00001,0,0)));
      const north = cross(uniforms.sunDir,east);
      const face = vec2(dot(d,east),dot(d,north)).mul(18.4);
      const r2 = dot(face,face), disk = ssInv(1.051,0.932,r2).mul(step(0.9,sd));
      const nz = max(oneMinus(r2),0).sqrt();
      const maria = texture(macroTexture(),face.mul(0.18).add(0.398));
      const phase = dot(vec3(face,nz),vec3(-0.839,0.33,0.436)).add(maria.g.sub(0.5).mul(0.12));
      const albedo = smoothstep(0.32,0.68,maria.r).mul(0.51).add(maria.b.mul(0.34)).add(0.47);
      const lunar = vec3(0.569,0.727,1).mul(albedo).mul(smoothstep(-0.11,0.71,phase).mul(0.88).add(0.046));
      const glow = exp(r2.mul(-0.098)).mul(nightMix).mul(transmission).mul(step(0.9,sd));
      col = mix(col.add(vec3(0.023,0.045,0.096).mul(glow)),lunar,disk.mul(nightMix).mul(transmission));
    }
    if (hasSun2) {
      const sdB = max(dot(d, normalize(uniforms.sunDir2)), 0.0);
      col = col.add(uniforms.sunColor.mul(vec3(1.0, 0.82, 0.62)).mul(smoothstep(0.9995, 0.99975, sdB).mul(6.5).add(pow(sdB, 48.0).mul(0.28)).mul(transmission).mul(sunFade)));
    }
  }

  if (isPrison && !forEnv) {
    const m = macroTexture();
    // The only planet is the lit sphere with three rings in world.ts.
    // The asteroid belt: single rocks in a band that leans across the sky. (It was a soft brown gradient right above the horizon until 2026-12-31 and
    // read as haze, on a moon without air.)
    const pole = new THREE.Vector3(0.46, 0.83, -0.31).normalize(), east = new THREE.Vector3(0, 0, 1).cross(pole).normalize(), north = pole.clone().cross(east), dir = (v: THREE.Vector3) => dot(d, vec3(v.x, v.y, v.z));
    const lat = dir(pole), lon = atan(dir(north), dir(east)).mul(1 / (2 * Math.PI)), clump = texture(m, vec2(lon.mul(5), lat.mul(3.1))).r, band = exp(lat.sub(clump.sub(0.5).mul(0.05)).mul(13.5).pow2().negate());
    const rocks = texture(starAtlas(), vec2(lon.mul(3), lat.mul(3).add(0.5))).rg, fine = texture(starAtlas(), vec2(lon.mul(7).add(0.31), lat.mul(7).add(0.5))).rg;
    const lit = rocks.x.add(rocks.y).mul(1.5).add(fine.x.add(fine.y).mul(0.8)).mul(band).mul(smoothstep(0.24, 0.66, clump).mul(0.85).add(0.15));
    col = col.add(vec3(0.86, 0.75, 0.6).mul(lit.min(1.6)).add(vec3(0.021, 0.0175, 0.0135).mul(band.mul(band)).mul(clump)).mul(smoothstep(-0.01, 0.03, d.y)));
  }

  const mat = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false });
  mat.colorNode = col;
  if (!forEnv) {
    const clip = cameraProjectionMatrix.mul(modelViewMatrix).mul(vec4(positionLocal, 1.0));
    mat.vertexNode = vec4(clip.x, clip.y, clip.w, clip.w);
  }
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(forEnv ? 500 : 9000, 36, 20), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, uniforms };
}
