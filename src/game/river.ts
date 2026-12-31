// ===== A river beside the road, the part that draws (plan step 2OA, 2026-12-30) =====
// Where it runs, how high it stands and how white it is: riverCourse.ts. Pods that fly over it press waves into it and churn it white, with
// the same field as the lakes (waterField.ts, waterDeck.ts).
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import type { River } from './riverCourse';
import { macroTexture, waterDetailTexture } from './textures';
import { wander } from './wander';
import type { WaveLook } from './waterDeck';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { pow, max, abs, attribute, cameraPosition, color, float, fract, interleavedGradientNoise, length, mix, normalize, oneMinus, positionLocal, positionView, positionWorld, screenCoordinate, smoothstep, texture, time, transformNormalToView, uv, vec2, vec3 } = TSL;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

export { edgeOf, hasRiver, River, type Reach } from './riverCourse';
const DS = 2;

/** The surface of every reach in one mesh. `uv` = metres across and down the river, `aRiver` = speed (negative: against the race), white, depth, share of the way to the nearest bank, `aDown` = along the road. */
export function riverGeometry(river: River, geometry: number): THREE.BufferGeometry {
  const S = river.road.samples, C = geometry >= 3 ? 34 : 18, pos: number[] = [], tex: number[] = [], how: number[] = [], down: number[] = [], index: number[] = [];
  for (const r of river.reaches) {
    const first = pos.length / 3; let far = 0;
    for (let j = 0; j < r.n; j++) {
      const s = S[r.i0 + j], w = r.width[j]; far += DS;
      for (let c = 0; c <= C; c++) {
        const u = c / C, e = r.gap[j] - 1.6 + (w + 3.2) * u, x = s.x + s.rx * r.side * (s.hw + e), z = s.z + s.rz * r.side * (s.hw + e), bank = 1 - Math.abs(2 * u - 1), wh = r.white[j];
        // standing waves where it runs over stones; they stay where they are, the water goes through them
        const hump = wh > 0.02 ? wh * (0.62 * (wander(far / 3.1 + u * 2.3, 41 + c * 0.63) - 0.45) + 0.3 * (wander(far / 1.4 - u * 5, 67 + c * 1.9) - 0.5)) * Math.min(1, bank * 5) : 0;
        pos.push(x, r.level[j] + hump, z); tex.push(w * u, far); how.push(r.flow[j] * (1.6 + 5.4 * wh) * (0.35 + 0.65 * Math.min(1, bank * 2.4)), wh, Math.min(1, bank * 1.5) * (1 - 0.5 * wh), bank); down.push(s.tx, s.tz);
      }
      if (j) { const a = first + (j - 1) * (C + 1), b = first + j * (C + 1); for (let c = 0; c < C; c++) { if (r.side > 0) index.push(a + c, a + c + 1, b + c, a + c + 1, b + c + 1, b + c); else index.push(a + c, b + c, a + c + 1, a + c + 1, b + c, b + c + 1); /* (seen from above. The other way round nobody ever saw the water) */ } }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); g.setAttribute('aRiver', new THREE.Float32BufferAttribute(how, 4)); g.setAttribute('aDown', new THREE.Float32BufferAttribute(down, 2)); g.setIndex(index); g.computeBoundingSphere(); return g;
}

/** Clear brown-green water of a forest, white where it falls. The pattern is carried by the current: two pictures slide and take turns, so that no bend tears it apart. */
export function riverMaterial(waves: WaveLook | null = null, look: { deep: string; shallow: string; foam: string } = { deep: '#12291f', shallow: '#4a5a34', foam: '#dfe6dc' }): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial({ metalness: 0, envMapIntensity: 1.05, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); mat.name = 'Fluss'; mat.userData.lake = true;
  const q = uv(), a = attribute('aRiver', 'vec4'), way = normalize(attribute('aDown', 'vec2')), speed = a.x, white = a.y, deep = a.z, bank = a.w, detail = waterDetailTexture(), m = macroTexture(), dist = length(positionView);
  const beat = time.mul(0.4), A = fract(beat), B = fract(beat.add(0.5)), turn = abs(A.sub(0.5)).mul(2), run = (ph: N, by: number, long: number, shift = 0): N => vec2(q.x.mul(by), q.y.sub(speed.mul(ph.sub(0.5)).mul(2.5)).mul(by * long)).add(shift);
  const both = (map: THREE.Texture, by: number, long: number, shift: number): N => mix(texture(map, run(A, by, long, shift)), texture(map, run(B, by, long, shift + 0.37)), turn);
  const fine = both(detail, 1 / 3.3, 0.62, 0).xy.mul(2).sub(1), broad = both(detail, 1 / 12.7, 0.5, 0.21).xy.mul(2).sub(1), churn = both(m, 1 / 10.3, 0.55, 0.11).toVar(), near = oneMinus(smoothstep(50, 240, dist));
  // (what the pods have pressed into it: slope, height and foam of the wave field)
  const wake = waves ? waves.ripple(positionWorld.xz, dist) : null; if (waves) mat.positionNode = positionLocal.add(vec3(0, waves.lift(positionLocal.xz, length(positionLocal.sub(cameraPosition))), 0));
  const lap = oneMinus(smoothstep(0.02, 0.11, bank)); // (a thin line of froth at the banks)
  // (rapids are streaks with dark water between them, only a fall is white all over: a reach of 50 m width used to look like a field of snow)
  const foam = smoothstep(0.62, 0.9, churn.b.mul(0.5).add(churn.g.mul(0.3)).add(white.mul(0.32)).add(pow(max(white, 1e-4), 5).mul(0.34)).add(lap.mul(0.24)).add(wake ? wake.foam.mul(0.9) : float(0))).mul(0.92).toVar();
  mat.colorNode = mix(mix(color(look.shallow), color(look.deep), smoothstep(0.04, 0.62, deep)).mul(churn.r.mul(0.34).add(0.8)), color(look.foam).mul(churn.g.mul(0.24).add(0.76)), foam);
  mat.roughnessNode = mix(mix(float(0.1), float(0.045), near), float(0.62), foam);
  const tilt = fine.mul(near.mul(0.17).add(0.03)).add(broad.mul(0.16)).mul(white.mul(2.3).add(0.62)), across = vec2(way.y.negate(), way.x), still = across.mul(tilt.x).add(way.mul(tilt.y)), lean = wake ? still.add(wake.grad.mul(1.35)) : still;
  mat.normalNode = transformNormalToView(normalize(vec3(lean.x.negate(), 1, lean.y.negate())));
  // the edge dissolves over the stones instead of ending in the straight lines of the terrain mesh
  mat.opacityNode = smoothstep(0.0, 0.05, bank.add(churn.g.sub(0.5).mul(0.03))); mat.alphaTestNode = interleavedGradientNoise(screenCoordinate.xy).mul(0.9).add(0.05);
  return mat;
}
