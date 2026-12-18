import * as THREE from 'three';
import { mulberry32, type Sample } from './trackBuilder';
import { rockGeometry } from './decorGeo';
import { canScatter } from './roadBed';
import { surfacePalette, SURF, SURFACES } from './surfaces';
import { THEMES } from './data';

interface Sector {
  x: number; z: number; transforms: THREE.Matrix4[]; colors: THREE.Color[];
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
    if (rng() > pockets * detail * metres / (built ? 21 : dunes ? 16 : 9)) return;
    const sign = Math.abs(s.curv)>0.004 && rng()<0.67 ? -Math.sign(s.curv) : rng()<0.5 ? -1 : 1;
    // Most chips lie along the verge. Small loose fragments also reach the
    // racing line. They never enter the obstacle or collision lists.
    const fan = !built && rng() < 0.38;
    const lip = fan ? rng()*0.64 : 0.56 + 0.34*Math.sqrt(rng());
    const length = (built ? 4 : 9) + Math.floor((built ? 7 : 13)*rng());
    const pal = built ? THEMES[theme].palette.road : surfacePalette(theme, SURFACES[s.surf]);
    for (let i=0; i<length; i++) {
      const t = rng(), band = Math.min(0.946,Math.max(0,lip+(rng()-0.5)*0.22+(t-0.5)*0.19));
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
      const flake = rng() < 0.35;
      const r = (0.057+0.398*rng()**2) * (fan || built ? 0.67 : 0.78 + 0.32*band);
      point.copy(a).addScaledVector(b,fx).addScaledVector(c,fy).addScaledVector(normal,0.032*r);
      axis.setFromUnitVectors(up,normal).multiply(spin.setFromAxisAngle(up,rng()*Math.PI*2));
      scale.set(r,r*((flake ? 0.13 : 0.24)+0.155*rng()),r*((flake ? 0.19 : 0.42)+0.38*rng()));
      const x = Math.floor(point.x/edge), z = Math.floor(point.z/edge), id = `${x}/${z}`;
      let cell = cells.get(id);
      if (!cell) { cell = { x:(x+0.5)*edge,z:(z+0.5)*edge,transforms:[],colors:[] }; cells.set(id,cell); }
      cell.transforms.push(new THREE.Matrix4().compose(point,axis,scale));
      cell.colors.push(new THREE.Color(pal[1]).lerp(new THREE.Color(pal[rng()<0.68?0:2]),0.27+rng()*0.63));
    }
  }

  function build(group: THREE.Group, disposables: { dispose(): void }[]) {
    const geo = rockGeometry(1,371), mat = new THREE.MeshStandardMaterial({ roughness: 0.91, vertexColors: true });
    const p = geo.attributes.position, color = new THREE.BufferAttribute(new Float32Array(p.count*3), 3);
    for (let i = 0; i < p.count; i++) {
      const light = 0.36 + 0.67 * THREE.MathUtils.smoothstep(p.getY(i), -0.15, 0.65);
      color.setXYZ(i,light,light,light);
    }
    geo.setAttribute('color', color);
    disposables.push(geo,mat);
    return Array.from(cells.values(), ({x,z,transforms,colors}) => {
      const mesh = new THREE.InstancedMesh(geo,mat,transforms.length);
      transforms.forEach((m,i) => { mesh.setMatrixAt(i,m); mesh.setColorAt(i,colors[i]); });
      mesh.name = 'laneScree'; mesh.receiveShadow = true; mesh.computeBoundingSphere();
      group.add(mesh); disposables.push(mesh);
      return { mesh,x,z,pad,view2:(pad+108)**2 };
    });
  }
  return { scatter, build };
}