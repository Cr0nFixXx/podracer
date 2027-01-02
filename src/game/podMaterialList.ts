// Every material a pod is drawn with, by name (plan step 3B-6a, 2026-12-28).
//
// WebGPU draws a material that binds more than 16 textures or samplers in a stage not at all, without a word to the player (handoff trap 1). The sun with its
// cascades and the two race lamps already bind several, so a pod material has less room than its own `texture(` calls suggest. `tools/ci/shaderlimits.ts` sends
// this list through the real post chain on a device made of paper and counts; `unit.ts` fails above 16.
//
// Built with 4 x 4 stand-in textures (`podTextureStub`): node has no canvas, and a count does not need the picture. The switch is always put back.
import * as THREE from 'three/webgpu';
import { podTextureStub } from './podTextures';
import { makeJetVolume } from './render/exhaust'; // 3D-2b-3-3c-1: the raymarched jet is a pod material too (own shader, reads the scene depth with `depth`)
import { heatTestMaterial } from './render/heat'; // 3D-3-2: the heat haze volume (render/heat.ts), one stand-in material: colour read, depth read, no texture of its own
import {
  binderMaterial, cableFlexMaterial, canopyGlass, distantExhaust, flameMaterial, flapHardwareMaterial, flapRamMaterial, hullMaterial, petalMaterial,
  sharedOpponentBinderMaterial, sharedOpponentFarHullMaterial, sharedOpponentFlameMaterial, sharedOpponentHullMaterial, sharedPodMaterials, skinMaterial, suitMaterial,
} from './podMaterials';

/** what the pod materials read from the object they are drawn on (`userDataN`): neutral values, one object per entry */
const objectData = (): Record<string, unknown> => ({
  flapAngle: 0.4, flapOff: new THREE.Vector4(), scorch: 0.3, power: 1, lost: 0, pinch: 0.2, jetPhase: new THREE.Vector2(), aim: new THREE.Vector3(0, 0, 1), reach: 1, boost: 0, instability: 0, shift: 0,
  field: new THREE.Vector4(), bankL: new THREE.Matrix4(), bankR: new THREE.Matrix4(), open: 0, heat: 0.5, gimbal: new THREE.Vector2(), glowCol: new THREE.Color('#58c8ff'),
});

/** name, material and the data of the object it is drawn on */
export function podMaterialList(): [string, THREE.Material, Record<string, unknown>][] {
  const out: [string, THREE.Material, Record<string, unknown>][] = [];
  const add = (name: string, m: THREE.Material | undefined) => { if (m) out.push([`pod ${name}`, m, objectData()]); };
  podTextureStub(true);
  try {
    const plasma = new THREE.Color('#58c8ff');
    // the player's pod: three hulls (left, right, centre), the six own alloys and the rest of the shared set, the petals, flame, binder, cable
    add('Rumpf', hullMaterial('#c8c8c8', '#2a3a4a', '#58c8ff', 0, 1024, 0, undefined, true));
    add('Rumpf Lack 1', hullMaterial('#c8c8c8', '#2a3a4a', '#58c8ff', 3, 1024, 1, '#8a2a1a', false));
    const mine = sharedPodMaterials(1024, true);
    for (const k of Object.keys(mine) as (keyof typeof mine)[]) add(`Satz ${k}`, mine[k]);
    add('Düsenblatt', petalMaterial());
    add('Klappen-Beschlag', flapHardwareMaterial());
    add('Klappen-Kolben', flapRamMaterial());
    add('Kabel', cableFlexMaterial());
    add('Flamme', flameMaterial(plasma, false));
    add('Flammenkern', flameMaterial(plasma, true));
    add('Binder', binderMaterial(plasma));
    // the raymarched exhaust jet (3D-2b-3-3c-1), both compile-time variants: `podJets` 1 (hull wall decides) and 2 (the march ends at the scene depth: one more texture and sampler)
    for (const [name, depth] of [['Strahl', false], ['Strahl Tiefe', true]] as const) {
      const vol = makeJetVolume(undefined, { depth });
      add(name, vol.mesh.material as THREE.Material);
    }
    // the heat haze as a volume (3D-3-2, not connected to the game yet): what its full-screen pass will bind, counted here so that a texture added later cannot slip past the limit
    add('Hitzeflimmern', heatTestMaterial());
    add('Kanzel', canopyGlass(0));
    add('Anzug', suitMaterial('#33414f'));
    add('Haut', skinMaterial('#b8805f'));
    // the field: near (shared hull and alloys), mid and far (one hull material without a normal), and what a distant pod burns with
    add('Gegner nah', sharedOpponentHullMaterial(1024, true));
    add('Gegner fern', sharedOpponentFarHullMaterial());
    add('Gegner Flamme', sharedOpponentFlameMaterial());
    add('Gegner Binder', sharedOpponentBinderMaterial());
    add('Gegner Abgas fern', distantExhaust());
  } finally { podTextureStub(false); }
  return out;
}
