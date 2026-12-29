// ===== 3C-3a: die Innenwand unter dem Segmentring (Raum fuer Lenker und Lagerboecke) =====
// Teil der Modultests von Teil 3 (aufgerufen aus unitPods.ts). Gemessen zu Beginn von 3C-3 (docs/verlauf/teil3/3C-3a.md): die Rippen der Segmente standen bis 18 mm
// in der dunklen Innenwand der Tonne (701 von 2230 Rippenecken), und zwischen Wand und Innenflaeche der Segmente blieben 9 mm (Vorderkante) bis 43 mm Raum.
// Die Wand liegt jetzt rund 50 mm tiefer. Diese Pruefungen halten fest, dass die Quelle (cinder.ts), die Konstante (podSegRing.ts) und die Daten (Blender) zusammenpassen.
import { readFileSync } from 'node:fs';
import { decodeDoc, type PodMeshDoc } from '../../src/game/podMesh';
import { RING, RING_LINER, RING_LINER_OLD, linerRadius, ringRadius, ringRoom } from '../../src/game/podSegRing';
import type { Bench } from './unitPods';

const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

export function ringRoomTests({ test, ok, eq }: Bench) {
  test('pods: 3C-3a the inner wall under the ring is the same line in cinder.ts and in podSegRing.ts (RING_LINER)', () => {
    const src = strip(readFileSync('src/game/cinder.ts', 'utf8'));
    const i = src.indexOf("prof([[1.064,1.31],"), j = src.indexOf('[1.168,3.172,1]', i);
    ok(i > 0 && j > i, 'the dark lathe of the intake is found in cinder.ts');
    const pts = [...src.slice(i + 'prof(['.length, j).matchAll(/\[([\d.]+),([\d.]+)\]/g)].map((m) => [+m[2], +m[1]]); // (r, z) in the source, (z, r) here
    eq(JSON.stringify(pts), JSON.stringify(RING_LINER), 'cinder.ts and RING_LINER hold the same points');
    eq(RING_LINER[0][0], RING_LINER_OLD[0][0], 'the wall still starts at z 1.31');
  });

  test('pods: 3C-3a the wall lies deeper than before under the ring and is unchanged behind it', () => {
    let deepest = 0;
    for (let z = 1.31; z <= 3.05; z += 0.01) {
      const d = linerRadius(z, RING_LINER_OLD) - linerRadius(z);
      ok(d >= -1e-9, `z ${z.toFixed(2)}: the wall is nowhere higher than before (${(d * 1000).toFixed(1)} mm)`);
      deepest = Math.max(deepest, d);
      if (z >= 2.61) ok(Math.abs(d) < 1e-9, `z ${z.toFixed(2)}: behind the ring the wall is unchanged`);
    }
    ok(deepest > 0.045 && deepest < 0.056, `deepest change ${(deepest * 1000).toFixed(1)} mm in 45..56`);
  });

  test('pods: 3C-3a the room under the segments holds the ribs and leaves room for hardware', () => {
    for (let z = RING.z0; z <= RING.z1 + 1e-9; z += 0.01) {
      ok(ringRoom(z) >= RING.ribH + 0.004, `z ${z.toFixed(2)}: ${(ringRoom(z) * 1000).toFixed(1)} mm room, ribs ${RING.ribH * 1000} mm`);
      if (z >= 1.7 && z <= 2.5) ok(ringRoom(z) >= RING.ribH + 0.030, `z ${z.toFixed(2)}: at least 30 mm for links and bearing blocks beside the ribs`);
    }
    ok(Math.abs(ringRoom(1.7) - (ringRadius(1.7) - RING.thick - linerRadius(1.7))) < 1e-12, 'ringRoom is the surface function minus the wall minus the skin');
  });

  test('pods: 3C-3a no rib of any segment touches the inner wall (at least 3 mm clear), in every level of detail', () => {
    const doc = JSON.parse(readFileSync('src/assets/pods/cinder-segring.json', 'utf8')) as PodMeshDoc;
    const parts = decodeDoc(doc);
    let ribs = 0, worst = 1;
    for (const p of parts) {
      for (let i = 0; i < p.vertices; i++) {
        if (p.mask[i * 4 + 3] === 0) continue; // Haut
        ribs++;
        const x = p.position[i * 3], y = p.position[i * 3 + 1], z = p.position[i * 3 + 2];
        const margin = Math.hypot(x, y) - linerRadius(z);
        worst = Math.min(worst, margin);
        ok(margin >= 0.003, `${p.id}/${p.lod}: a rib corner at z ${z.toFixed(3)} is ${(margin * 1000).toFixed(1)} mm above the wall (need 3)`);
      }
    }
    ok(ribs > 8000, `${ribs} rib corners were checked`);
    ok(worst < 0.2, `the closest rib corner is ${(worst * 1000).toFixed(1)} mm above the wall`);
  });
}
