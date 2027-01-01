import * as THREE from 'three/webgpu';
import { boostThrust, type PodState } from './physics';

interface Fixture { position: THREE.Vector3; color: THREE.Color }

/** Darkness (0 day … 1 night) from which the glow of a nozzle casts shadows. In daylight nobody sees them, but each of the two maps is one
 *  more walk through the scene: together 1.5 ms of the processor in every picture (2026-12-26). A lamp under a roof always casts them. */
export const GLOW_SHADOW_DARK = 0.22;

/** Two shadow maps, independent of field size. In tunnels the even and odd
 * ceiling fixtures hand off at zero brightness, not midway through a cone. */
export class RaceLights {
  readonly spots: THREE.SpotLight[] = [];
  private readonly fixtures: Fixture[][] = [[], []];
  private readonly axis = new THREE.Vector3();
  private readonly white = new THREE.Color(0xfff5e3);
  private level = 0;

  constructor(private scene: THREE.Scene) {
    const matrix = new THREE.Matrix4();
    scene.traverse(o => {
      if (o.name !== 'vaultLamp' && o.name !== 'mineLamp') return;
      const lamps = o as THREE.InstancedMesh;
      // a lamp may carry its own colour (userData.light, a CSS string or a number, e.g. the warm-white lamps of the prison moon, issue #61); without it the old defaults stand
      const own = o.userData.light as unknown;
      const color = new THREE.Color(typeof own === 'string' || typeof own === 'number' ? own : o.name === 'mineLamp' ? 0xffb060 : 0xb8ddff);
      for (let i = 0; i < lamps.count; i++) {
        lamps.getMatrixAt(i, matrix);
        this.fixtures[i % 2].push({ position: new THREE.Vector3().setFromMatrixPosition(matrix), color });
      }
    });
    for (let i = 0; i < 2; i++) {
      const spot = new THREE.SpotLight(0xffffff, 0, 16, 0.93, 0.76, 2);
      spot.name = `bankLight${i}`;
      spot.shadow.camera.near = 0.32;
      spot.shadow.normalBias = 0.037;
      spot.shadow.bias = -0.00038;
      spot.shadow.radius = 1.55;
      spot.shadow.intensity = 0.81;
      this.spots.push(spot);
      scene.add(spot, spot.target);
    }
  }

  quality(level: number) {
    this.level = level;
    for (const spot of this.spots) {
      const size = level >= 3 ? 1024 : 512;
      spot.castShadow = level >= 2;
      spot.shadow.mapSize.set(size, size);
      spot.shadow.needsUpdate = true;
    }
  }

  update(first: PodState, second: PodState, time: number, dark: number, left: THREE.ColorRepresentation, right: THREE.ColorRepresentation) {
    for (let i = 0; i < 2; i++) {
      const spot = this.spots[i], p = i ? second : first;
      const visual = p.visual;
      spot.intensity = 0;
      spot.shadow.autoUpdate = false;
      if (!visual) continue;
      let nearest: Fixture | undefined, best = 34 * 34;
      for (const lamp of this.fixtures[i]) {
        const dy = lamp.position.y - p.pos.y;
        if (dy < 2 || dy > 52) continue;
        const d = (lamp.position.x - p.pos.x)**2 + (lamp.position.z - p.pos.z)**2;
        if (d < best) { best = d; nearest = lamp; }
      }
      const distance = Math.sqrt(best), roof = !!nearest && distance < 24;
      if (nearest && roof) {
        spot.position.copy(nearest.position); spot.position.y -= 0.24;
        spot.color.copy(nearest.color);
        spot.target.position.copy(spot.position);
        spot.target.position.y = p.groundY ?? p.pos.y - 2.85;
        spot.target.position.z += 0.25;
        const height = spot.position.y - spot.target.position.y;
        spot.distance = Math.max(20, height * 2.3);
        spot.intensity = Math.min(1350,height*height*1.36) * (1-THREE.MathUtils.smoothstep(distance,6,24));
      } else {
        if (p.dead > 0) continue;
        const nozzle = visual.exhaustLocal.findIndex((v, j) => !visual.engineOut[j] && (first !== second || (v.x > 0) === !!i));
        if (nozzle < 0) continue;
        visual.exhaustWorld(nozzle, time, spot.position, this.axis, 0.29);
        spot.target.position.copy(spot.position).addScaledVector(this.axis, 3.65);
        spot.target.position.y -= 2.42;
        spot.color.set(i ? right : left).lerp(this.white, 0.069);
        spot.distance = 14;
        const load = visual.drive.bank(visual.exhaustLocal[nozzle].x).load;
        const power = 2.3 + (9*p.input.throttle + 18*boostThrust(p))*load;
        spot.intensity = power * (0.57 + 0.43*dark) * THREE.MathUtils.smoothstep(distance,24,34);
      }
      spot.shadow.autoUpdate = this.level >= 2 && spot.intensity > 0.02 && (roof || dark > GLOW_SHADOW_DARK);
    }
  }

  dispose() {
    for (const spot of this.spots) { this.scene.remove(spot, spot.target); spot.dispose(); }
  }
}