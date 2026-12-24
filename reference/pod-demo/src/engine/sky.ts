import * as THREE from "three/webgpu";
import * as TSL from "three/tsl";
import { loadSky, type SkyData } from "./assets";
import type { N } from "./materials";
import type { Settings, SkyId } from "./settings";
import { DEG } from "./util";

const { texture, uniform, vec2, vec3, atan, asin, clamp, mix, smoothstep, normalize, positionLocal, min, max, dot, pow, Fn } = TSL as N;

export interface SkyPreset {
  /** Sonnenrichtung im HDRI (Azimut in rad) */
  az: number; elev: number;
  /** Gewünschter Azimut in der Szene (Grad, 0 = +X, 90 = +Z) */
  scene: number;
  sun: number; sunI: number; envI: number; exp: number; ground: [number, number, number];
  fog: number; fogH: number; g: number; wet: number; dust: number; mist: number; sunFog: number;
}
const az = (x: number, z: number) => Math.atan2(z, x);
export const SKIES: Record<SkyId, SkyPreset> = {
  gold: { az: az(0.7682, 0.6288), elev: 16, scene: 73, sun: 0xffb877, sunI: 6.9, envI: 1.18, exp: 0.95, ground: [0.1, 0.085, 0.07], fog: 0.0016, fogH: 13, g: 0.72, wet: 0, dust: 1, mist: 0.5, sunFog: 0.68 },
  noon: { az: az(0.5544, 0.3773), elev: 47.9, scene: 38, sun: 0xfff1dc, sunI: 8.2, envI: 1.4, exp: 0.72, ground: [0.13, 0.12, 0.105], fog: 0.0009, fogH: 22, g: 0.62, wet: 0, dust: 1, mist: 0.2, sunFog: 0.7 },
  dusk: { az: az(0.8012, 0.5969), elev: 8.5, scene: 74, sun: 0xff8f5a, sunI: 3.1, envI: 1.25, exp: 1.12, ground: [0.075, 0.066, 0.07], fog: 0.0026, fogH: 10, g: 0.78, wet: 0, dust: 0.8, mist: 0.9, sunFog: 1.1 },
  storm: { az: az(0.7984, -0.1566), elev: 38, scene: 52, sun: 0xdfe6ee, sunI: 1.3, envI: 1.18, exp: 1.02, ground: [0.06, 0.063, 0.066], fog: 0.0036, fogH: 16, g: 0.45, wet: 1, dust: 0.12, mist: 1.1, sunFog: 0.7 },
};

/** Fotografischer HDRI-Himmel, Umgebungslicht (PMREM) und Sonne. */
export class Sky {
  sun = new THREE.DirectionalLight(0xffffff, 5);
  sunDir = new THREE.Vector3(0, 1, 0);
  uSun = uniform(new THREE.Vector3(0, 1, 0)) as N;
  uSunCol = uniform(new THREE.Color(1, 1, 1)) as N;
  preset!: SkyPreset;
  data!: SkyData;
  dome!: THREE.Mesh;
  private rot = uniform(0) as N;
  private blank = new THREE.DataTexture(new Uint8Array([90, 100, 120, 255]), 1, 1);
  private lowBlank = new THREE.DataTexture(new Uint16Array([0x3800, 0x3800, 0x3800, 0x3c00]), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType);
  private tex: N; private lowTex: N; private uGround = uniform(new THREE.Color(0.1, 0.09, 0.08)) as N;
  private rt: THREE.RenderTarget | null = null;
  private envScene = new THREE.Scene();

  constructor(private scene: THREE.Scene) {
    this.blank.needsUpdate = this.lowBlank.needsUpdate = true;
    this.tex = texture(this.blank); this.lowTex = texture(this.lowBlank);
    // Himmelskuppel als Mesh, damit Bewegungsvektoren für TRAA und Bewegungsunschärfe stimmen
    const dm = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false });
    dm.name = "SkyDome";
    dm.colorNode = this.radiance(normalize(positionLocal));
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(6000, 64, 32), dm);
    this.dome.frustumCulled = false; this.dome.renderOrder = 1;
    scene.add(this.dome);
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false });
    const d = normalize(positionLocal);
    // Untere Halbkugel: dunkler Basaltboden statt gespiegelter Himmel
    m.colorNode = mix(this.uGround.mul(max(d.y.negate(), 0).mul(-0.35).add(1)), min(this.radiance(d), vec3(16)), smoothstep(-0.05, 0.03, d.y));
    this.envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), m));
    this.sun.castShadow = true;
    scene.add(this.sun, this.sun.target);
  }
  private uvOf(d: N) {
    const c = (TSL as N).cos(this.rot), s = (TSL as N).sin(this.rot);
    const x = d.x.mul(c).sub(d.z.mul(s)), z = d.x.mul(s).add(d.z.mul(c));
    return vec2(atan(z, x).mul(1 / (2 * Math.PI)).add(0.5), asin(clamp(d.y, -1, 1)).mul(1 / Math.PI).add(0.5));
  }
  /** HDR-Himmelsstrahldichte in Richtung d. */
  radiance(d: N): N {
    const b = this.tex.sample(this.uvOf(d)).level(0).rgb;
    return b.mul(4).div(max(b.oneMinus(), 0.012));
  }
  /** Weichgezeichneter Himmel in Horizontnähe, für Luftperspektive und Nebel. */
  haze = Fn(([d]: N[]) => {
    const y = clamp(d.y.mul(0.6).add(0.05), 0.035, 0.55);
    const f = normalize(vec3(d.x, y, d.z));
    return this.lowTex.sample(this.uvOf(f)).level(0).rgb;
  });
  /** Henyey-Greenstein-Phase. */
  phase = (d: N, g: N) => { const c = dot(d, this.uSun), g2 = g.mul(g); return g2.oneMinus().div(pow(g2.add(1).sub(g.mul(c).mul(2)).max(1e-4), 1.5)).mul(0.0796); };

  async set(id: SkyId, s: Settings, renderer: THREE.WebGPURenderer) {
    const next = await loadSky(id, s), old = this.data, p = SKIES[id];
    this.preset = p; this.data = next;
    this.tex.value = next.tex; this.lowTex.value = next.low;
    const a = p.scene * DEG;
    this.rot.value = p.az - a;
    this.sunDir.set(Math.cos(p.elev * DEG) * Math.cos(a), Math.sin(p.elev * DEG), Math.cos(p.elev * DEG) * Math.sin(a)).normalize();
    this.uSun.value.copy(this.sunDir);
    this.sun.color.setHex(p.sun); this.sun.intensity = p.sunI;
    this.uSunCol.value.copy(this.sun.color).multiplyScalar(p.sunI);
    this.uGround.value.setRGB(...p.ground);
    const gen = new THREE.PMREMGenerator(renderer);
    const rt = gen.fromScene(this.envScene, 0, 0.1, 50);
    gen.dispose();
    this.scene.environment = rt.texture;
    this.scene.environmentIntensity = p.envI;
    this.rt?.dispose(); this.rt = rt as unknown as THREE.RenderTarget;
    if (old) { old.tex.dispose(); old.low.dispose(); }
  }
}
