import * as THREE from 'three';
import { PartBuilder, M4, cyl, rbox, torus, tube, projUV, heatAlong, type MatKey } from './podKit';
import type { EngineGeo } from './podParts';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const HALF = Math.PI / 2;
const sides = [-1, 1];

/** Curved pressure cover over the outboard service bay. Its folded edges,
 * vents and screws are a single break group, not a decal on the barrel. */
export function serviceCover(eg: EngineGeo, side: number, seg: number) {
  const { body } = eg.hard, pb = new PartBuilder();
  const width = THREE.MathUtils.clamp(body.r * 0.71, 0.48, 0.98);
  const span = THREE.MathUtils.clamp((body.zB - body.zA) * 0.8, 1.2, 2.36);
  const z0 = Math.min((body.zA + body.zB) * 0.5, (body.front ?? Infinity) - span * 0.5);
  const phi = body.slot ? 0 : 1.14 * side, radius = body.slot ? 2.9 : body.r + 0.077;
  const seat = body.slot ? M4.t(side * body.slot[0] * 0.57, body.slot[1] + 0.04, z0)
    : M4.trs(Math.sin(phi)*radius, Math.cos(phi)*radius, z0, 0, 0, -phi);
  const ultra = seg >= 40;
  const plate = (key: MatKey, x0: number, z: number, w: number, l: number, y: number, depth: number, n: number) => {
    const g = new THREE.BoxGeometry(w, depth, l, n, 1, 1);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + x0, a = x/radius, r = radius + pos.getY(i) + y;
      const cut = Math.pow(Math.abs(x / width), 3) * span;
      pos.setXYZ(i, r*Math.sin(a), r*Math.cos(a)-radius, pos.getZ(i)+z - Math.sign(pos.getZ(i))*cut);
    }
    g.computeVertexNormals(); pb.add(key, projUV(g), seat);
  };
  plate('hull',0,0,width,span,0,0.089,ultra ? 9 : seg >= 20 ? 5 : 2);
  if (seg >= 20) {
    plate('dark',0,-0.10*span,width*0.71,0.56*span,0.044,0.019,ultra ? 5 : 2);
    const count = ultra ? 7 : 4;
    for (let i=0; i<count; i++) {
      const z = span * (-0.32 + 0.44 * i/(count-1));
      const g = new THREE.BoxGeometry(width*0.52,0.023,span*0.054,2).rotateX(0.31).translate(0,0.082,z);
      const pos = g.attributes.position, tag = new Float32Array(pos.count*3);
      for (let j=0; j<pos.count; j++) {
        const a = pos.getX(j)/radius;
        pos.setY(j, pos.getY(j) - radius*(1-Math.cos(a)));
        const lift = Math.max(0, (z - pos.getZ(j) + span*0.027)*0.81);
        tag[3*j] = lift*Math.sin(phi); tag[3*j+1] = lift*Math.cos(phi); tag[3*j+2] = 9;
      }
      g.computeVertexNormals(); g.setAttribute('aLiv',new THREE.BufferAttribute(tag,3));
      pb.add('steel',projUV(g),seat);
    }
  }
  if (ultra) {
    for (const x of [-0.408*width,0.408*width]) {
      plate('chrome',x,0,0.026,0.969*span,0.052,0.024,1);
      for (const z of [-0.32,0,0.32]) {
        const a = x / radius;
        const pin = M4.trs((radius+0.066)*Math.sin(a),(radius+0.066)*Math.cos(a)-radius,z*span,0,0,-a);
        pb.add('copper',cyl(0.023,0.028,0.021,6), seat.clone().multiply(pin));
      }
    }
    plate('copper',0,0.319*span,width*0.57,0.077*span,0.052,0.021,4);
  }
  const parts = pb.build();
  heatAlong(parts.get('hull')!, -eg.L/2, eg.L);
  return parts;
}

/** Pack the stroke into relative morphs after all material merging, including
 * the independent upper-motor suspension. No extra mesh or upload per tick. */
export function pressureTargets(buckets: Map<string, THREE.BufferGeometry>) {
  for (const key of ['steel','copper','dark']) {
    const g = buckets.get(key), tag = g?.attributes.aLiv;
    if (!g || !tag) continue;
    let delta: Float32Array | undefined;
    for (let i=0; i<tag.count; i++) {
      const type = tag.getZ(i);
      if (type !== 8 && type !== 9) continue;
      delta ??= new Float32Array(tag.count * 3);
      if (type === 8) delta[3*i+2] = tag.getX(i);
      else { delta[3*i] = tag.getX(i); delta[3*i+1] = tag.getY(i); }
    }
    if (!delta) continue;
    // Only these vertices move. Adding the largest stroke to the bounding
    // box of the entire steel bucket would move fixed fins and pipes too.
    g.computeBoundingBox();
    const pt = new THREE.Vector3(), afloat = [...(g.morphAttributes.position ?? [])];
    for (let i=0; i<tag.count; i++) {
      if (!delta[i*3] && !delta[i*3+1] && !delta[i*3+2]) continue;
      pt.fromBufferAttribute(g.attributes.position, i);
      pt.x += delta[i*3]; pt.y += delta[i*3+1]; pt.z += delta[i*3+2];
      g.boundingBox!.expandByPoint(pt);
      for (const m of afloat) { pt.y += m.getY(i); g.boundingBox!.expandByPoint(pt); }
    }
    g.boundingBox!.getBoundingSphere(g.boundingSphere ??= new THREE.Sphere());
    g.morphTargetsRelative = true;
    const targets = g.morphAttributes.position ??= [];
    g.userData.stroke = targets.length;
    targets.push(new THREE.BufferAttribute(delta,3));
  }
}

/** Twin feed rails and a gimballed exit. Tangential frames on the shoulder keep
 * the hardware out of the swept area of the air brakes, even on the flat pods. */
export function driveTrain(pb: PartBuilder, eg: EngineGeo, seg: number) {
  const { body, nozzle, mouth, bottomMax } = eg.hard;
  const s = Math.min(1.09, body.r), span = body.zB - body.zA;
  const len = Math.min(2.48, Math.max(0.54, span * 0.83)), z = Math.min(body.zA + span * 0.48, (body.front ?? Infinity) - len * 0.5);
  const ultra = seg >= 40;
  for (const side of sides) {
    const phi = side * 0.43;
    const seat = body.slot ? M4.t(side * body.slot[0] * 0.337, body.slot[1], z)
      : M4.trs(body.r * Math.sin(phi), body.r * Math.cos(phi), z, 0, 0, -phi);
    const frame = (x: number, y: number, u: number) => seat.clone().multiply(M4.t(x*s, y*s, u*len));
    const ram = (r: number, length: number, n = 6) => cyl(r*s, r*s, length*len, n).rotateX(HALF);
    pb.add('dark', rbox(0.25*s, 0.146*s, len, 0.01), frame(0, 0.04, 0));
    pb.add('chrome', ram(0.059, 0.92), frame(0, 0.198, 0));
    const slide: [number,number,number] = [0.114*len,0,8];
    pb.add('copper', ram(0.106, 0.44, ultra ? 14 : 7), frame(0, 0.198, -0.14), slide);
    for (const dir of sides) {
      pb.add('steel', rbox(0.253*s, 0.29*s, 0.087*len, 0.011), frame(0, 0.148, dir*0.424));
      pb.add('dark', ram(0.128, 0.048), frame(0, 0.198, -0.14 + dir*0.218), slide);
      if (ultra) {
        pb.add('chrome', cyl(0.079*s, 0.079*s, 0.308*s, 10).rotateZ(HALF), frame(0, 0.216, dir*0.424));
        for (const x of sides) pb.add('copper', cyl(0.047*s, 0.047*s, 0.031*s, 6).rotateZ(HALF), frame(x*0.158, 0.216, dir*0.424));
        pb.add('steel', ram(0.116, 0.021, 10), frame(0, 0.198, -0.14 + dir*0.174), slide);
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
      const spring = tube(wire, 0.009*s, 44, 4), tags = new Float32Array(spring.attributes.position.count*3);
      for (let i=0; i<tags.length/3; i++) {
        tags[3*i] = slide[0] * (1 - Math.floor(i/5)/44);
        tags[3*i+2] = 8;
      }
      spring.setAttribute('aLiv', new THREE.BufferAttribute(tags,3));
      pb.add('steel', spring, seat);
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
  // (on the split nose they sit on the intake petals and leave with them: they hung in the air once those had torn off, 2026-12-27)
  const rim = () => { for (let i = 0; i < 8; i++) {
    const f = i < 4 ? 1 : -1, a = (i + 0.5) * Math.PI * 0.25;
    const r = mouth.r * 0.963;
    const m = mouth.slot ? M4.trs(((i % 4) - 1.5)*mouth.slot[0]*0.475, f*mouth.slot[1], mouth.z, 0, 0, f < 0 ? Math.PI : 0)
      : M4.trs(r*Math.sin(a), r*Math.cos(a), mouth.z, 0, 0, -a);
    pb.add('dark', rbox(0.145*s, 0.067*s, 0.188*s), m.clone().multiply(M4.t(0, 0, -0.063*s)));
    pb.add('steel', rbox(0.08*s, 0.057*s, 0.137*s), m.clone().multiply(M4.t(0, 0.031*s, -0.027*s)));
    pb.add('copper', cyl(0.026*s, 0.025*s, 0.04*s, 6), m.clone().multiply(M4.t(0, 0.064*s, -0.013*s)));
  } };
  if (eg.breakParts.some(b => b.id === 'petals')) pb.brk('petals', rim); else rim();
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