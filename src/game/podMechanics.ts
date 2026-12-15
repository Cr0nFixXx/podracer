import * as THREE from 'three';
import { PartBuilder, M4, cyl, rbox, torus, tube } from './podKit';
import type { EngineGeo } from './podParts';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const HALF = Math.PI / 2;
const sides = [-1, 1];

/** Twin feed rails and a gimballed exit. Tangential frames on the shoulder keep
 * the hardware out of the swept area of the air brakes, even on the flat pods. */
export function driveTrain(pb: PartBuilder, eg: EngineGeo, seg: number) {
  const { body, nozzle, mouth, bottomMax } = eg.hard;
  const s = Math.min(1.09, body.r), span = body.zB - body.zA;
  const len = Math.min(2.48, Math.max(0.54, span * 0.83)), z = body.zA + span * 0.48;
  const ultra = seg >= 40;
  for (const side of sides) {
    const phi = side * 0.43;
    const seat = body.slot ? M4.t(side * body.slot[0] * 0.337, body.slot[1], z)
      : M4.trs(body.r * Math.sin(phi), body.r * Math.cos(phi), z, 0, 0, -phi);
    const frame = (x: number, y: number, u: number) => seat.clone().multiply(M4.t(x*s, y*s, u*len));
    const ram = (r: number, length: number, n = 6) => cyl(r*s, r*s, length*len, n).rotateX(HALF);
    pb.add('dark', rbox(0.25*s, 0.146*s, len, 0.01), frame(0, 0.04, 0));
    pb.add('chrome', ram(0.059, 0.92), frame(0, 0.198, 0));
    pb.add('copper', ram(0.106, 0.44, ultra ? 14 : 7), frame(0, 0.198, -0.14));
    for (const dir of sides) {
      pb.add('steel', rbox(0.253*s, 0.29*s, 0.087*len, 0.011), frame(0, 0.148, dir*0.424));
      pb.add('dark', ram(0.128, 0.048), frame(0, 0.198, -0.14 + dir*0.218));
      if (ultra) {
        pb.add('chrome', cyl(0.079*s, 0.079*s, 0.308*s, 10).rotateZ(HALF), frame(0, 0.216, dir*0.424));
        for (const x of sides) pb.add('copper', cyl(0.047*s, 0.047*s, 0.031*s, 6).rotateZ(HALF), frame(x*0.158, 0.216, dir*0.424));
        pb.add('steel', ram(0.116, 0.021, 10), frame(0, 0.198, -0.14 + dir*0.174));
      }
    }
    if (seg >= 24) {
      const end = V(side * 0.067, eg.pylon.y - 0.241, eg.pylon.z);
      const start = V(0, 0, 0).applyMatrix4(frame(0, 0.222, 0.423));
      const middle = start.clone().lerp(end, 0.5); middle.y += 0.131*s;
      pb.add('rubber', tube([start, middle, end], 0.036*s, ultra ? 14 : 6, 5));
      pb.add('chrome', ram(0.113, 0.046), frame(0, 0.197, 0.239));
    }
    if (ultra) {
      // Helical spring around the exposed piston rod, coiling between two stops.
      const wire = Array.from({ length: 41 }, (_, i) => {
        const turn = i * Math.PI / 4;
        return V(Math.cos(turn)*0.086*s, (0.198+Math.sin(turn)*0.086)*s, len*(0.104+i*0.003));
      });
      pb.add('steel', tube(wire, 0.009*s, 44, 4), seat);
      pb.add('dark', ram(0.071, 0.716), frame(-side*0.172, 0.086, -0.044));
      pb.add('glow', rbox(0.062*s, 0.031*s, len*0.47), frame(-side*0.174, 0.149, -0.024));
      const pipe = [V(-0.168*side*s, 0.104*s, -len*0.33), V(-0.161*side*s, 0.224*s, -len*0.392), V(0, 0.253*s, -len*0.409)];
      pb.add('copper', tube(pipe, 0.028*s, 9, 5), seat);
    }
  }

  // Actuator shoes bridge the shoulder to the nozzle. The forward pins are
  // visible from the chase camera. No elements enter the boost iris itself.
  if (seg < 24) return;
  const count = ultra ? 10 : 6;
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) / count, a = Math.PI * 2 * u, f = i < count / 2 ? 1 : -1;
    const r = Math.min(nozzle.r0 + 0.04*s, bottomMax - 0.079*s);
    const m = nozzle.slot ? M4.trs(nozzle.slot[0] * (4*(u % 0.5) - 1) * 0.87, f*(nozzle.slot[1]+0.065), nozzle.z, 0, 0, f < 0 ? Math.PI : 0)
      : M4.trs(Math.sin(a)*r, Math.cos(a)*r, nozzle.z, 0, 0, -a);
    pb.add('dark', rbox(0.152*s, 0.153*s, 0.229*s, 0.007), m.clone().multiply(M4.t(0, 0, s*0.109)));
    pb.add('chrome', cyl(0.04*s, 0.046*s, 0.372*s, 5).rotateX(1.28), m.clone().multiply(M4.t(0, s*0.065, s*0.314)));
    if (ultra) {
      pb.add('steel', cyl(0.069*s, 0.072*s, 0.313*s, 7).rotateX(1.22), m.clone().multiply(M4.t(0, s*0.151, s*0.567)));
      pb.add('copper', cyl(0.053*s, 0.056*s, 0.206*s, 7).rotateZ(HALF), m.clone().multiply(M4.t(0, 0, s*0.066)));
      pb.add('steel', cyl(0.047*s, 0.04*s, 0.056*s, 6).rotateX(HALF), m.clone().multiply(M4.t(0, 0, -s*0.022)));
    }
  }
  if (!ultra) return;
  // Break up the outer rim with eight locking segments, or two banks of
  // machined clamps on vertically stacked and rectangular air intakes.
  for (let i = 0; i < 8; i++) {
    const f = i < 4 ? 1 : -1, a = (i + 0.5) * Math.PI * 0.25;
    const r = mouth.r * 0.963;
    const m = mouth.slot ? M4.trs(((i % 4) - 1.5)*mouth.slot[0]*0.475, f*mouth.slot[1], mouth.z, 0, 0, f < 0 ? Math.PI : 0)
      : M4.trs(r*Math.sin(a), r*Math.cos(a), mouth.z, 0, 0, -a);
    pb.add('dark', rbox(0.145*s, 0.067*s, 0.188*s), m.clone().multiply(M4.t(0, 0, -0.063*s)));
    pb.add('steel', rbox(0.08*s, 0.057*s, 0.137*s), m.clone().multiply(M4.t(0, 0.031*s, -0.027*s)));
    pb.add('copper', cyl(0.026*s, 0.025*s, 0.04*s, 6), m.clone().multiply(M4.t(0, 0.064*s, -0.013*s)));
  }
}

/** Steering-cable reels: metal cheeks and a return line attached to the
 * cockpit anchor, never to the pilot (the reels remain in cockpit view). */
export function cableWinches(pb: PartBuilder, anchors: THREE.Vector3[], ultra: boolean) {
  for (const p of anchors) {
    const side = Math.sign(p.x);
    const at = (x: number, y: number, z: number) => M4.t(p.x + side*x, p.y + y, p.z + z);
    pb.add('dark', rbox(0.213, 0.139, 0.336, 0.008), at(0, -0.128, -0.037));
    pb.add('copper', cyl(0.088, 0.088, 0.158, 10).rotateZ(HALF), at(0, -0.031, -0.067));
    for (const s of sides) pb.add('steel', cyl(0.117, 0.117, 0.026, 10).rotateZ(HALF), at(s*0.089, -0.031, -0.067));
    if (!ultra) continue;
    pb.add('chrome', cyl(0.051, 0.051, 0.24, 8).rotateZ(HALF), at(0, -0.031, -0.067));
    pb.add('rubber', tube([V(0, 0, 0), V(0.101*side, 0.034, -0.201), V(0.108*side, -0.013, -0.388), V(0.064*side, -0.141, -0.55)], 0.029, 16, 6), at(0.023, -0.047, -0.065));
    for (let i = 0; i < 5; i++) pb.add('dark', torus(0.092, 0.012, 4, 12), at(0.031*(i-2), -0.031, -0.067).multiply(M4.trs(0, 0, 0, 0, HALF)));
    for (const z of [-0.153, 0.087]) pb.add('chrome', cyl(0.027, 0.028, 0.051, 6), at(0.073, -0.06, z));
  }
}