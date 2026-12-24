import * as THREE from "three/webgpu";
import * as TSL from "three/tsl";
import { ao } from "three/addons/tsl/display/GTAONode.js";
import { sss } from "three/addons/tsl/display/SSSNode.js";
import { ssr } from "three/addons/tsl/display/SSRNode.js";
import { ssgi } from "three/addons/tsl/display/SSGINode.js";
import { reprojectedBeauty } from "three/addons/tsl/display/ReprojectedBeautyNode.js";
import { temporalReproject } from "three/addons/tsl/display/TemporalReprojectNode.js";
import { recurrentDenoise } from "three/addons/tsl/display/RecurrentDenoiseNode.js";
import { traa } from "three/addons/tsl/display/TRAANode.js";
import { smaa } from "three/addons/tsl/display/SMAANode.js";
import { fxaa } from "three/addons/tsl/display/FXAANode.js";
import { bloom } from "three/addons/tsl/display/BloomNode.js";
import { dof } from "three/addons/tsl/display/DepthOfFieldNode.js";
import { sharpen } from "three/addons/tsl/display/SharpenNode.js";
import { U, type N } from "./materials";
import type { Settings } from "./settings";
import type { FocusShadow } from "./shadow";
import type { Sky } from "./sky";

const {
  pass, mrt, rtt, sample, screenUV, screenCoordinate, uv, uniform, vec2, vec3, vec4, float, int, mix, max, min, abs, exp, pow, dot, length, normalize, clamp, smoothstep, saturate, step, atan,
  normalView, metalness, roughness, velocity, velocityViewZ, packNormalToOctahedral, unpackOctahedralToNormal, builtinAOContext, builtinShadowContext, builtinIndirectSpecularContext, builtinIndirectDiffuseContext,
  Fn, Loop, texture3D, interleavedGradientNoise, getViewPosition, luminance, agxToneMapping, acesFilmicToneMapping, neutralToneMapping, workingToColorSpace, mx_noise_float, textureSize,
} = TSL as N;

/** Kachelbares 3D-Rauschen für Nebelschwaden. */
function fogNoise() {
  const n = 48, d = new Uint8Array(n ** 3), P = (x: number, y: number, z: number, p: number) => {
    const w = (a: number) => ((a % p) + p) % p, X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), h = (i: number, j: number, k: number) => { const s = Math.sin(w(i) * 127.1 + w(j) * 311.7 + w(k) * 74.7 + p) * 43758.5453; return s - Math.floor(s); };
    const f = (t: number) => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), q = f(z - Z), l = (a: number, b: number, t: number) => a + (b - a) * t;
    return l(l(l(h(X, Y, Z), h(X + 1, Y, Z), u), l(h(X, Y + 1, Z), h(X + 1, Y + 1, Z), u), v), l(l(h(X, Y, Z + 1), h(X + 1, Y, Z + 1), u), l(h(X, Y + 1, Z + 1), h(X + 1, Y + 1, Z + 1), u), v), q);
  };
  for (let z = 0, i = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, i++) d[i] = 255 * (P((x / n) * 4, (y / n) * 4, (z / n) * 4, 4) * 0.55 + P((x / n) * 9, (y / n) * 9, (z / n) * 9, 9) * 0.3 + P((x / n) * 19, (y / n) * 19, (z / n) * 19, 19) * 0.15);
  const t = new THREE.Data3DTexture(d, n, n, n);
  t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.needsUpdate = true;
  return t;
}

export class Pipeline {
  private rp: THREE.RenderPipeline;
  private nodes: N[] = [];
  private noise = fogNoise();
  depth: N = null;
  u = {
    exposure: uniform(1) as N, contrast: uniform(1) as N, saturation: uniform(1) as N, vignette: uniform(0.3) as N, chroma: uniform(0.1) as N, bloom: uniform(0.15) as N, sharp: uniform(1) as N,
    blur: uniform(0) as N, fog: uniform(0.002) as N, fogH: uniform(14) as N, base: uniform(5) as N, mist: uniform(0.5) as N, g: uniform(0.7) as N, sunFog: uniform(1) as N,
    focus: uniform(12) as N, range: uniform(30) as N, bokeh: uniform(1) as N, frame: uniform(0) as N, heat: uniform(0) as N,
    ha: [uniform(new THREE.Vector3()) as N, uniform(new THREE.Vector3()) as N], hb: [uniform(new THREE.Vector3()) as N, uniform(new THREE.Vector3()) as N],
    bl: uniform(new THREE.Vector3()) as N, bi: uniform(0) as N, gi: uniform(0) as N,
  };

  constructor(renderer: THREE.WebGPURenderer, private scene: THREE.Scene, private cam: THREE.PerspectiveCamera, private sky: Sky, private shadow: FocusShadow) {
    this.rp = new THREE.RenderPipeline(renderer);
  }

  build(s: Settings) {
    for (const n of this.nodes) n.dispose?.();
    this.nodes = [];
    const { scene, cam, sky, u } = this, keep = (n: N): N => { this.nodes.push(n); return n; };
    const pInv = uniform(cam.projectionMatrixInverse) as N, cW = uniform(cam.matrixWorld) as N;
    const taa = s.aa === "traa";

    /* ---- Prepass: Normalen, Material, Bewegung ---- */
    const pre = keep(pass(scene, cam)); pre.transparent = false; pre.name = "Prepass";
    pre.setMRT(mrt({ output: packNormalToOctahedral(normalView), metalrough: vec2(metalness, roughness), velocity: vec3(velocity, velocityViewZ) }));
    const nt = pre.getTexture("output"); nt.format = THREE.RGFormat; nt.minFilter = nt.magFilter = THREE.NearestFilter;
    const mt = pre.getTexture("metalrough"); mt.type = THREE.UnsignedByteType; mt.format = THREE.RGFormat;
    pre.getTexture("velocity").format = THREE.RGBAFormat;
    const preN = pre.getTextureNode(), depth = (this.depth = pre.getTextureNode("depth")), vel = pre.getTextureNode("velocity"), mr = pre.getTextureNode("metalrough");
    const dec = (v: N) => unpackOctahedralToNormal(v.rg), nor = sample((q: N) => dec(preN.sample(q)));

    /* ---- Szene mit eingespeister Verdeckung, Schatten, Reflexion ---- */
    const beauty = keep(pass(scene, cam)); beauty.name = "Beauty";
    let ctx: N = null;
    if (s.gi === "gtao") {
      const a = keep(ao(depth, nor, cam)); a.radius.value = 0.85; a.scale.value = 1.25; a.samples.value = 14; a.resolutionScale = s.renderScale >= 1 ? 0.75 : 0.5; a.useTemporalFiltering = taa;
      ctx = builtinAOContext(a.getTextureNode().sample(screenUV).r, ctx);
    } else if (s.gi === "ssgi") {
      const g = keep(ssgi(keep(rtt(reprojectedBeauty(beauty, pre))), depth, nor, cam)); g.stepCount.value = 10; g.sliceCount.value = 2; g.giIntensity.value = 7; g.radius.value = 9; g.useTemporalFiltering = taa;
      ctx = builtinIndirectDiffuseContext(vec4(g.getGINode().sample(screenUV).rgb.mul(Math.PI), g.getAONode().sample(screenUV).r.oneMinus()), ctx);
    }
    if (s.contactShadows && s.shadowRes) {
      const c = keep(sss(depth, cam, sky.sun)); c.maxDistance.value = 0.32; c.thickness.value = 0.045; c.quality.value = 0.55; c.shadowIntensity.value = 0.9; c.useTemporalFiltering = taa;
      ctx = builtinShadowContext(c.getTextureNode().sample(screenUV).r, sky.sun, ctx);
    }
    if (s.ssr !== "off") {
      const sto = s.ssr === "stochastic" && taa;
      const n = keep(ssr(reprojectedBeauty(beauty, pre), depth, nor, { camera: cam, stochastic: sto, roughnessNode: mr.g, metalnessNode: mr.r, reflectNonMetals: true, binaryRefine: true } as N));
      n.maxDistance.value = 26; n.thickness.value = 0.35; n.quality.value = sto ? 0.6 : 0.5; n.resolutionScale = sto ? 0.75 : 0.5;
      let refl: N = n.getTextureNode().sample(screenUV);
      if (sto) {
        const hit = n.getHitDistanceNode(), tr = keep(temporalReproject(n, depth, preN, vel, cam, { mode: "specular", accumulate: false, normalDecode: dec, hitDistance: hit } as N));
        tr.maxFrames.value = 16; tr.clampIntensity.value = 0.25;
        const dn = keep(recurrentDenoise(tr, cam, { depth, normal: nor, raw: n, hitDistance: hit, metalRoughness: mr, mode: "specular", accumulate: true } as N));
        dn.depthPhi.value = 20; dn.normalPhi.value = 0.3; dn.radius.value = 1.5; dn.alphaPhi.value = 5; dn.strength.value = 0.725; dn.adaptiveTrust.value = 1;
        tr.setHistoryTexture(dn); refl = dn.getTextureNode().sample(screenUV);
      }
      ctx = builtinIndirectSpecularContext(refl.mul(smoothstep(0.62, 0.4, mr.sample(screenUV).g)), ctx);
    }
    if (ctx) beauty.contextNode = ctx;
    const col = beauty.getTextureNode("output");

    /* ---- Volumetrisches Licht: Dunst, Bodennebel, Lichtschächte ---- */
    const viewOf = (q: N) => getViewPosition(q, depth.sample(q).r, pInv);
    let hdr: N = col;
    if (s.volumetrics) {
      const steps = s.volumeSteps, FAR = 250;
      const vol = Fn(() => {
        const q = uv(), d = depth.sample(q).r, sky1 = step(0.9999999, d), vp = getViewPosition(q, min(d, 0.9999995), pInv), wp = cW.mul(vec4(vp.xyz, 1)).xyz;
        const ro = cW.mul(vec4(0, 0, 0, 1)).xyz, rv = wp.sub(ro), dist = length(rv), rd = rv.div(dist), tm = min(dist, FAR).toVar();
        const jit = interleavedGradientNoise(screenCoordinate.xy.add(taa ? u.frame.mod(32).mul(5.588238) : 0));
        const ph = sky.phase(rd, u.g).mul(u.sunFog), amb = sky.haze(rd).toVar();
        const L = vec3(0).toVar(), T = float(1).toVar(), prev = float(0).toVar();
        Loop({ start: int(0), end: int(steps), type: "int", condition: "<" }, ({ i }: N) => {
          const t = pow(float(i).add(jit).div(steps), 1.65).mul(tm), dt = t.sub(prev); prev.assign(t);
          const p = ro.add(rd.mul(t)), y = max(p.y.sub(u.base), -2);
          const nz = texture3D(this.noise, p.mul(vec3(0.021, 0.034, 0.021)).add(vec3(U.time.mul(0.011), 0, U.time.mul(-0.006))), 0).r, nf = texture3D(this.noise, p.mul(0.085).add(vec3(U.time.mul(0.03), 0, 0)), 0).r;
          const w = smoothstep(0.3, 0.72, nz.mul(0.7).add(nf.mul(0.3)));
          const k = u.fog.mul(exp(y.div(u.fogH).negate())).mul(w.mul(1.1).add(0.45)).add(u.mist.mul(0.013).mul(exp(max(y, 0).mul(-0.62))).mul(w.mul(1.5).add(0.12)));
          const sh = s.shadowRes ? this.shadow.sampleAt(p) : float(1), e = exp(k.mul(dt).negate());
          L.addAssign(T.mul(e.oneMinus()).mul(sky.uSunCol.mul(ph).mul(sh).add(amb.mul(0.86)))); T.mulAssign(e);
        });
        // Geschlossene Lösung für lokale Lichter in homogenem Medium
        const pt = (P: N, c: N, k: N) => { const w = ro.sub(P), b = dot(rd, w), g = float(1).div(max(dot(w, w).sub(b.mul(b)), 0.02).sqrt()); return c.mul(k).mul(g).mul(atan(tm.add(b).mul(g)).sub(atan(b.mul(g)))); };
        const dens = u.fog.mul(1.6).add(u.mist.mul(0.004));
        L.addAssign(pt(u.bl, vec3(0.4, 0.95, 0.92), u.bi.mul(dens))); for (const h of u.ha) L.addAssign(pt(h, vec3(1, 0.58, 0.32), u.gi.mul(dens)));
        const T2 = exp(max(dist.sub(FAR), 0).mul(u.fog).mul(-0.27)).toVar(); T2.assign(mix(T2, 1, sky1));
        L.addAssign(T.mul(T2.oneMinus()).mul(amb));
        return vec4(L, T.mul(T2));
      })();
      const vt = keep(rtt(vol, null, null, { resolutionScale: 0.5 })); vt.name = "Volumetrik";
      hdr = Fn(() => {
        const q = uv(), z0 = viewOf(q).z.toConst(), px = vec2(1).div(textureSize(vt, 0)), acc = vec4(0).toVar(), ws = float(0).toVar();
        const O = [[0, 0, 1], [0.9, 0.35, 0.7], [-0.35, 0.9, 0.7], [-0.9, -0.35, 0.7], [0.35, -0.9, 0.7], [1.6, -1.2, 0.35], [1.2, 1.6, 0.35], [-1.6, 1.2, 0.35], [-1.2, -1.6, 0.35]];
        for (const [x, y, w] of O) { const o = q.add(px.mul(vec2(x, y))), k = exp(abs(viewOf(o).z.sub(z0)).div(abs(z0).mul(0.05).add(0.06)).negate()).mul(w).add(1e-5); acc.addAssign(vt.sample(o).mul(k)); ws.addAssign(k); }
        const v = acc.div(ws), c = col.sample(q);
        return vec4(max(c.rgb, 0).mul(v.a).add(v.rgb), 1);
      })();
    }

    /* ---- Kantenglättung (zeitlich) ---- */
    let img: N = keep(rtt(hdr)); img.name = "HDR";
    if (taa) { const t = keep(traa(img, depth, vel, cam)); t.useSubpixelCorrection = false; img = t.getTextureNode(); }

    /* ---- Hitzeflimmern und Bewegungsunschärfe in einem Schritt ---- */
    if (s.heatHaze || s.motionBlur > 0.01) {
      const src = img;
      img = keep(rtt(Fn(() => {
        const q = uv(), off = vec2(0).toVar();
        if (s.heatHaze) {
          const vp = viewOf(q), dist = length(vp), ro = cW.mul(vec4(0, 0, 0, 1)).xyz, rd = normalize(cW.mul(vec4(vp.xyz, 1)).xyz.sub(ro)), h = float(0).toVar();
          for (let k = 0; k < 2; k++) {
            const a = u.ha[k], e = u.hb[k].sub(a), w = ro.sub(a), b = dot(rd, e), c = dot(e, e), f = dot(rd, w), g = dot(e, w), sg = clamp(g.sub(b.mul(f)).div(max(c.sub(b.mul(b)), 1e-3)), 0, 1), P = a.add(e.mul(sg)), t = dot(P.sub(ro), rd), dd = length(ro.add(rd.mul(t)).sub(P)), R = sg.mul(0.9).add(0.42);
            h.addAssign(exp(dd.div(R).mul(dd.div(R)).negate()).mul(smoothstep(1, 0.15, sg)).mul(smoothstep(0, 0.6, dist.sub(t))).mul(step(0, t)).div(max(t.mul(0.09), 0.45)));
          }
          const n = q.mul(vec2(38, 26)); off.assign(vec2(mx_noise_float(vec3(n, U.time.mul(7))), mx_noise_float(vec3(n.add(19), U.time.mul(7.6)))).mul(min(h, 1.6)).mul(u.heat).mul(0.0034));
        }
        const v = s.motionBlur > 0.01 ? vel.sample(q).xy.mul(vec2(0.5, -0.5)).mul(u.blur) : vec2(0), l = length(v), vv = v.mul(min(l, 0.045).div(max(l, 1e-5)));
        if (s.motionBlur <= 0.01) return vec4(src.sample(q.add(off)).rgb, 1);
        const c = vec3(0).toVar(), j = interleavedGradientNoise(screenCoordinate.xy).sub(0.5), n = 9;
        for (let k = 0; k < n; k++) c.addAssign(src.sample(q.add(off).add(vv.mul(float((k + 0.5) / n - 0.5).add(j.div(n))))).rgb);
        return vec4(c.div(n), 1);
      })()));
    }
    // Der DoF-Knoten muss selbst Teil des Graphen sein, sonst wird er nicht aktualisiert
    if (s.dof) img = keep(rtt(keep(dof(img, viewOf(uv()).z, u.focus, u.range, u.bokeh))));

    /* ---- Belichtung, Bloom, Tonemapping, Farbkorrektur ---- */
    const bl = keep(bloom(Fn(() => img.sample(uv()).rgb.mul(u.exposure))(), 1, 0.55, 1.35));
    const tone = { agx: agxToneMapping, aces: acesFilmicToneMapping, neutral: neutralToneMapping }[s.tonemap], kC = s.tonemap === "agx" ? 1.1 : 1, kS = s.tonemap === "agx" ? 1.06 : 1;
    const grade = Fn(() => {
      const q = uv(), c = q.sub(0.5), r2 = dot(c, c), o = c.mul(r2).mul(u.chroma).mul(0.02);
      const x = vec3(img.sample(q.add(o)).r, img.sample(q).g, img.sample(q.sub(o)).b).mul(u.exposure).add(bl.rgb.mul(u.bloom));
      let y: N = tone(max(x.mul(smoothstep(0.1, 0.72, r2.mul(1.25)).mul(u.vignette).oneMinus()), 0), float(1));
      y = mix(vec3(luminance(y)), y, u.saturation.mul(kS));
      y = workingToColorSpace(vec4(clamp(y, 0, 1), 1), THREE.SRGBColorSpace).rgb;
      const p = u.contrast.mul(kC), a = y.sub(0.46).mul(p).add(0.46);
      y = mix(a, smoothstep(0, 1, saturate(a)), 0.16);
      return vec4(clamp(y.add(interleavedGradientNoise(screenCoordinate.xy).sub(0.5).div(255)), 0, 1), 1);
    })();
    let out: N = grade;
    if (s.aa === "smaa") out = keep(smaa(keep(rtt(out)))); else if (s.aa === "fxaa") out = keep(fxaa(keep(rtt(out))));
    if (s.sharpen > 0.02) out = keep(sharpen(out.isTextureNode ? out : keep(rtt(out)), u.sharp));
    this.rp.outputColorTransform = false;
    this.rp.outputNode = out;
    this.rp.needsUpdate = true;
  }

  look(s: Settings) {
    const u = this.u, p = this.sky.preset;
    u.contrast.value = s.contrast; u.saturation.value = s.saturation; u.vignette.value = s.vignette; u.chroma.value = s.chroma; u.bloom.value = s.bloom; u.sharp.value = 2 * (1 - s.sharpen); u.blur.value = s.motionBlur;
    if (p) { u.exposure.value = p.exp * 2 ** s.exposure; u.fog.value = p.fog * s.fogDensity; u.fogH.value = p.fogH; u.mist.value = p.mist * s.fogDensity; u.g.value = p.g; u.sunFog.value = p.sunFog * s.godrays; }
  }
  render() { this.u.frame.value = (this.u.frame.value + 1) % 1024; this.rp.render(); }
  dispose() { for (const n of this.nodes) n.dispose?.(); this.rp.dispose(); }
}
