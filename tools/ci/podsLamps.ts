// ===== Schritt I61 (Issue #61): RaceLights liest die Lampenfarbe aus userData.light =====
// Teil der Modultests von Teil 3 (aufgerufen aus unitPods.ts). src/game/raceLights.ts gehoert Teil 3. Agent 9E hat die Lampen des Gefaengnismonds warmweiss
// gefaerbt (world.ts, userData.light = '#ffe2c2'); RaceLights kannte nur zwei feste Farben (vaultLamp hellblau, mineLamp orange) und leuchtete den Boden blau an.
// Gilt: mit userData.light (CSS-Text oder Zahl) hat die Lampe diese Farbe, ohne bleibt es bei den alten Standardfarben, ein anderer Typ wird ignoriert.
import * as THREE from 'three/webgpu';
import { RaceLights } from '../../src/game/raceLights';
import type { Bench } from './unitPods';

type Fix = { position: THREE.Vector3; color: THREE.Color };

export function lampTests({ test, ok, eq }: Bench) {
  /** a scene with one instanced lamp group (two lamps) and the colours RaceLights stored for it */
  const colours = (name: string, light?: unknown) => {
    const scene = new THREE.Scene();
    const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 2);
    lamps.name = name;
    for (let i = 0; i < 2; i++) lamps.setMatrixAt(i, new THREE.Matrix4().makeTranslation(0, 24, 48 + i * 24));
    if (light !== undefined) lamps.userData.light = light;
    scene.add(lamps);
    const fixtures = (new RaceLights(scene) as unknown as { fixtures: Fix[][] }).fixtures;
    return fixtures.flat().map(f => f.color.getHex());
  };

  test('pods: I61 lamps without userData.light keep the old colours (vaultLamp pale blue, mineLamp orange)', () => {
    eq(colours('vaultLamp'), [0xb8ddff, 0xb8ddff], 'vaultLamp default:');
    eq(colours('mineLamp'), [0xffb060, 0xffb060], 'mineLamp default:');
  });

  test('pods: I61 userData.light sets the lamp colour (CSS text and number), on both lamp kinds', () => {
    const warm = new THREE.Color('#ffe2c2').getHex();
    eq(colours('vaultLamp', '#ffe2c2'), [warm, warm], 'warm-white text on vaultLamp:');
    eq(colours('mineLamp', '#ffe2c2'), [warm, warm], 'text on mineLamp overrides the orange:');
    eq(colours('vaultLamp', 0x88ccff), [new THREE.Color(0x88ccff).getHex(), new THREE.Color(0x88ccff).getHex()], 'number:');
    ok(warm !== 0xb8ddff && warm !== 0xffb060, 'the test colour differs from both defaults, so it proves the lookup');
  });

  test('pods: I61 a userData.light of another type is ignored, each lamp group keeps its own colour', () => {
    eq(colours('vaultLamp', { r: 1 }), [0xb8ddff, 0xb8ddff], 'object ignored:');
    eq(colours('mineLamp', null), [0xffb060, 0xffb060], 'null ignored:');
    eq(colours('mineLamp', true), [0xffb060, 0xffb060], 'boolean ignored:');
    // two groups in one scene: one with its own colour, one without
    const scene = new THREE.Scene();
    for (const [name, light] of [['vaultLamp', '#ffe2c2'], ['mineLamp', undefined]] as const) {
      const m = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 2);
      m.name = name; if (light) m.userData.light = light;
      for (let i = 0; i < 2; i++) m.setMatrixAt(i, new THREE.Matrix4().makeTranslation(0, 24, 48 + i * 24));
      scene.add(m);
    }
    const all = (new RaceLights(scene) as unknown as { fixtures: Fix[][] }).fixtures.flat().map(f => f.color.getHex()).sort();
    eq(all, [0xffb060, 0xffb060, new THREE.Color('#ffe2c2').getHex(), new THREE.Color('#ffe2c2').getHex()].sort(), 'mixed scene:');
  });
}
