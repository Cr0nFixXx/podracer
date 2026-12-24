import * as THREE from "three/webgpu";
import * as TSL from "three/tsl";
import type { N } from "./materials";

const { Fn, If, float, vec2, dot, max, abs, uniform, positionWorld, shadow, texture, lightShadowMatrix } = TSL as N;

class ShadowProxy extends THREE.Object3D {
  target = new THREE.Object3D();
  shadow!: THREE.DirectionalLightShadow;
}
const Y = new THREE.Vector3(0, 1, 0);

/**
 * Drei auf den Racer zentrierte Schattenkaskaden: Millimeterauflösung am Fahrzeug,
 * Strecke und Schluchtwände in zwei gröberen, seltener aktualisierten Stufen.
 */
export class FocusShadow extends (THREE as N).ShadowBaseNode {
  half = [8.8, 46, 210];
  focus = new THREE.Vector3();
  lights: ShadowProxy[] = [];
  private maps: N[] = [];
  private uR = uniform(new THREE.Vector3(1, 0, 0)) as N;
  private uU = uniform(new THREE.Vector3(0, 1, 0)) as N;
  private uC = [0, 1, 2].map(() => uniform(new THREE.Vector2()) as N);
  private uH = [0, 1, 2].map((i) => uniform(this.half[i]) as N);
  private frame = 0;
  private last = [new THREE.Vector3(1e9), new THREE.Vector3(1e9), new THREE.Vector3(1e9)];
  private dir = new THREE.Vector3();

  constructor(light: THREE.DirectionalLight, res: number, radius: number) {
    super(light);
    for (let i = 0; i < 3; i++) {
      const p = new ShadowProxy(), s = light.shadow.clone() as THREE.DirectionalLightShadow, h = this.half[i];
      p.castShadow = true; p.name = `Kaskade ${i}`;
      s.mapSize.set(res, res); s.radius = radius * [1.25, 1.1, 0.9][i];
      Object.assign(s.camera, { left: -h, right: h, top: h, bottom: -h, near: 1, far: 520 });
      s.bias = [-0.00012, -0.0004, -0.0012][i]; s.normalBias = [0.012, 0.05, 0.22][i];
      s.autoUpdate = i === 0;
      if (i) s.camera.layers.set(1);
      p.shadow = s;
      this.lights.push(p); this.maps.push(shadow(p, s));
    }
  }
  invalidate() { this.last.forEach((l) => l.set(1e9, 0, 0)); }
  build(builder: N) { builder.addSequentialNode(this); return super.build(builder); }

  private edge(p: N, i: number) { return max(abs(dot(p, this.uR).sub(this.uC[i].x)), abs(dot(p, this.uU).sub(this.uC[i].y))).div(this.uH[i]); }

  setup() {
    return Fn((builder: N) => {
      this.setupShadowPosition(builder);
      const out = float(1).toVar("focusShadow");
      If(this.edge(positionWorld, 0).lessThan(0.97), () => { out.assign(this.maps[0]); })
        .ElseIf(this.edge(positionWorld, 1).lessThan(0.97), () => { out.assign(this.maps[1]); })
        .ElseIf(this.edge(positionWorld, 2).lessThan(0.98), () => { out.assign(this.maps[2]); });
      return out;
    })();
  }

  /** Harte Einzelabfrage für Volumetrik; p ist eine Weltposition. */
  sampleAt(p: N): N {
    const out = float(1).toVar();
    const tap = (i: number) => {
      const c = lightShadowMatrix(this.lights[i]).mul((TSL as N).vec4(p, 1)), q = c.xyz.div(c.w);
      return texture((this.lights[i].shadow.map as N).depthTexture, vec2(q.x, q.y.oneMinus())).compare(q.z).level(0).r;
    };
    If(this.edge(p, 0).lessThan(0.97), () => { out.assign(tap(0)); })
      .ElseIf(this.edge(p, 1).lessThan(0.97), () => { out.assign(tap(1)); })
      .ElseIf(this.edge(p, 2).lessThan(0.98), () => { out.assign(tap(2)); });
    return out;
  }

  updateBefore() {
    const l = this.light as THREE.DirectionalLight, d = this.dir.subVectors(l.position, l.target.position).normalize();
    const R = this.uR.value.crossVectors(Y, d).normalize() as THREE.Vector3, Up = this.uU.value.crossVectors(d, R) as THREE.Vector3;
    this.frame++;
    this.lights.forEach((p, i) => {
      if (p.parent === null) { l.parent!.add(p, p.target); }
      const every = [1, 2, 5][i], lim = [0, 5, 22][i], moved = this.last[i].distanceToSquared(this.focus);
      if (i && moved < 1e-4) return;
      if (i && this.frame % every !== 0 && moved < lim * lim) return;
      this.last[i].copy(this.focus);
      const s = p.shadow, tx = (this.half[i] * 2) / s.mapSize.x;
      const x = Math.floor(this.focus.dot(R) / tx) * tx, y = Math.floor(this.focus.dot(Up) / tx) * tx, z = this.focus.dot(d) + 260;
      this.uC[i].value.set(x, y);
      p.position.copy(R).multiplyScalar(x).addScaledVector(Up, y).addScaledVector(d, z);
      p.target.position.copy(p.position).sub(d);
      p.updateMatrixWorld(); p.target.updateMatrixWorld();
      s.needsUpdate = true;
    });
  }
  dispose() { this.maps.forEach((m) => m.dispose()); super.dispose(); }
}
