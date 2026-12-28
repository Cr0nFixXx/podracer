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