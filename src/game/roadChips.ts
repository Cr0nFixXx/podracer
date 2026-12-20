import * as THREE from 'three';
import { mulberry32, type Sample } from './trackBuilder';
import { rockGeometry } from './decorGeo';
import { canScatter } from './roadBed';
import { surfacePalette, SURF, SURFACES } from './surfaces';
import { THEMES } from './data';

interface Sector {
  x: number; z: number; slate: boolean; transforms: THREE.Matrix4[]; colors: THREE.Color[];
}

/** Thin plates chipped out of a bed. The two shoulders lean in opposite
 * directions; cap their height rather than scaling the collision surface. */
function shard(slate: boolean) {
  const g = rockGeometry(slate ? 0 : 1, slate ? 328 : 371);
  const p = g.attributes.position, colors = new THREE.BufferAttribute(new Float32Array(p.count*3),3);
  for (let i=0;i<p.count;i++) {
    const x = p.getX(i), z = p.getZ(i);
    const y = Math.min(slate ? 0.39+0.26*x : 0.83, p.getY(i));
    p.setXYZ(i,slate ? x + 0.24*z : x,y,z);
    const light = (0.31+0.79*THREE.MathUtils.smoothstep(y,-0.17,0.54)) * (1+0.134*z);
    colors.setXYZ(i,light,light,light);
  }
  g.computeVertexNormals(); g.computeBoundingSphere(); g.setAttribute('color',colors);
  return g;
}

/** Small fans of shale *on* the outside of the racing surface. Sample the
 * actual triangles here, so chips sit on the bank, not on the terrain below. */
export function roadChips(theme: string, detail: number) {
  const cells = new Map<string, Sector>();
  const rng = mulberry32(731608);
  const edge = 198, pad = edge * Math.SQRT1_2;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const point = new THREE.Vector3(), up = new THREE.Vector3(0,1,0);
  const normal = new THREE.Vector3(), axis = new THREE.Quaternion(), spin = new THREE.Quaternion();
  const scale = new THREE.Vector3();

  function scatter(s: Sample, next: Sample, pos: number[], start: number, stride: number, across: number) {
    if (!canScatter(s) || !canScatter(next) || s.surf !== next.surf) return;
    const metres = Math.hypot(next.x-s.x,next.z-s.z);
    const built = s.surf === SURF.road, dunes = s.surf === SURF.dunes;
    const pockets = 0.74 + 0.34*Math.sin(s.x*0.086+s.z*0.048) + 0.23*Math.sin(s.z*0.102-s.x*0.033);
    if (rng() > pockets * detail * metres / (built ? 15 : dunes ? 11 : 6.8)) return;
    const sign = Math.abs(s.curv)>0.004 && rng()<0.67 ? -Math.sign(s.curv) : rng()<0.5 ? -1 : 1;
    // Most chips lie along the verge. Small loose fragments also reach the
    // racing line. They never enter the obstacle or collision lists.
    const fan = rng() < (built ? 0.19 : 0.48);
    const lip = fan ? rng()*0.65 : 0.56 + 0.34*Math.sqrt(rng());
    const length = (built ? 5 : 12) + Math.floor((built ? 7 : 14)*rng());
    const sweep = (rng()-0.5)*0.45;
    const pal = built ? THEMES[theme].palette.road : surfacePalette(theme, SURFACES[s.surf]);
    for (let i=0; i<length; i++) {
      const t = rng(), band = Math.min(0.931,Math.max(0,lip+(rng()-0.5)*0.26+(t-0.5)*sweep));
      const u = (1+sign*band)*0.5*across, j = Math.floor(u);
      let fx = u-j, fy = t;
      const base = start+j;
      b.fromArray(pos,3*(base+1)); c.fromArray(pos,3*(base+stride));
      if (fx+fy<=1) a.fromArray(pos,3*base);
      else { a.fromArray(pos,3*(base+stride+1)); fx=1-t; fy=1-(u-j); }
      b.sub(a); c.sub(a);
      normal.crossVectors(b,c).normalize();
      if (normal.y<0) normal.negate();
      if (normal.y<0.72) continue;
      const flake = rng() < 0.51;
      // One or two slab-sized pieces per spill; the remainder are small enough
      // to fly through. Keep the centre line lower than the verge.
      const r = (i < 2 ? 0.42+0.31*rng() : 0.065+0.394*rng()**2) * (fan || built ? 0.64 : 0.81+0.19*band);
      point.copy(a).addScaledVector(b,fx).addScaledVector(c,fy).addScaledVector(normal,0.032*r);
      axis.setFromUnitVectors(up,normal).multiply(spin.setFromAxisAngle(up,rng()*Math.PI*2));
      scale.set(r,r*((flake ? 0.19 : 0.28)+0.184*rng()),r*((flake ? 0.28 : 0.48)+0.38*rng()));
      const x = Math.floor(point.x/edge), z = Math.floor(point.z/edge), id = `${x}/${z}/${+flake}`;
      let cell = cells.get(id);
      if (!cell) { cell = { x:(x+0.5)*edge,z:(z+0.5)*edge,slate:flake,transforms:[],colors:[] }; cells.set(id,cell); }
      cell.transforms.push(new THREE.Matrix4().compose(point,axis,scale));
      cell.colors.push(new THREE.Color(pal[1]).lerp(new THREE.Color(pal[rng()<0.68?0:2]),0.27+rng()*0.63));
    }
  }

  function build(group: THREE.Group, disposables: { dispose(): void }[]) {
    if (!cells.size) return [];
    const pebble = shard(false), plate = shard(true);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.91, vertexColors: true });
    disposables.push(pebble,plate,mat);
    return Array.from(cells.values(), ({x,z,slate,transforms,colors}) => {
      const mesh = new THREE.InstancedMesh(slate ? plate : pebble,mat,transforms.length);
      transforms.forEach((m,i) => { mesh.setMatrixAt(i,m); mesh.setColorAt(i,colors[i]); });
      mesh.name = 'laneScree'; mesh.receiveShadow = true; mesh.computeBoundingSphere();
      group.add(mesh); disposables.push(mesh);
      return { mesh,x,z,pad,view2:(pad+108)**2 };
    });
  }
  return { scatter, build };
}