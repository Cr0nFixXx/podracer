import * as THREE from 'three';
import { mulberry32, type Sample } from './trackBuilder';
import { canScatter } from './roadBed';
import { surfacePalette, SURF, SURFACES } from './surfaces';
import { THEMES } from './data';

class Sector {
  count = 0;
  private transforms = new Float32Array(16 * 64);
  private colors = new Float32Array(3 * 64);

  constructor(readonly x: number, readonly z: number, readonly slate: boolean) {}

  // Write directly into packed attributes instead of allocating a Matrix4,
  // a color and their backing arrays for every fragment on a 16 km course.
  add(m: THREE.Matrix4, tint: THREE.Color) {
    if (this.count * 16 === this.transforms.length) {
      const transforms = new Float32Array(this.transforms.length * 2);
      const colors = new Float32Array(this.colors.length * 2);
      transforms.set(this.transforms); this.transforms = transforms;
      colors.set(this.colors); this.colors = colors;
    }
    m.toArray(this.transforms, this.count * 16);
    tint.toArray(this.colors, this.count * 3);
    this.count++;
  }

  mesh(geo: THREE.BufferGeometry, material: THREE.Material) {
    const m = new THREE.InstancedMesh(geo, material, this.count);
    m.instanceMatrix.array.set(this.transforms.subarray(0, this.count * 16));
    m.instanceColor = new THREE.InstancedBufferAttribute(this.colors.slice(0, this.count * 3), 3);
    m.name = 'laneScree'; m.receiveShadow = true; m.computeBoundingSphere();
    return m;
  }
}

/** Split shale and stepped breccia. Build only exposed faces and a buried
 * skirt. The crown has a separate grain direction from the fractured edges. */
function shard(slate: boolean) {
  const n = slate ? 7 : 11, rng = mulberry32(slate ? 328 : 371);
  const positions: number[] = [], colors: number[] = [], uv: number[] = [];
  const lower: THREE.Vector3[] = [], upper: THREE.Vector3[] = [];
  const crest = new THREE.Vector3(slate ? 0.32 : -0.21, 1, 0.07);
  for (let i=0; i<n; i++) {
    const phi = -(i + rng()*0.38) * 2*Math.PI/n;
    const x = Math.cos(phi) * (0.78 + 0.22*rng()), z = Math.sin(phi) * (0.73 + 0.27*rng());
    const shoulder = slate ? 0.94 : 0.51 + rng()*0.32;
    const top = slate ? 0.69 + 0.24*x + 0.05*z : 0.18 + rng()*0.59;
    lower.push(new THREE.Vector3(x + z*0.08, -0.62, z));
    upper.push(new THREE.Vector3(x*shoulder, top, z*shoulder));
  }
  function facet(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, top: boolean) {
    const shade = 0.89 + rng() * 0.22;
    const sideX = Math.abs(a.x-b.x) < Math.abs(a.z-b.z);
    for (const p of [a,b,c]) {
      const light = (0.23 + 0.84*THREE.MathUtils.smoothstep(p.y,-0.1,0.69))*shade;
      positions.push(p.x, p.y, p.z);
      colors.push(light, light * (0.96 + 0.04*p.y), light * (0.93 + 0.07*p.y));
      if (top) uv.push(0.39+p.x*0.22, 0.59-p.z*0.22);
      else uv.push(0.5+(sideX ? p.z : p.x)*0.3, 0.47+p.y*0.13);
    }
  }
  for (let i=0; i<n; i++) {
    const j = (i+1)%n;
    facet(lower[i], lower[j], upper[i], false);
    facet(upper[i], lower[j], upper[j], false);
    facet(upper[i], upper[j], crest, true);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals(); g.computeBoundingSphere();
  return g;
}

/** Small fans of shale *on* the outside of the racing surface. Sample the
 * actual triangles here, so chips sit on the bank, not on the terrain below. */
export function roadChips(theme: string, detail: number, normalMap: THREE.Texture | null = null) {
  const cells = new Map<string, Sector>();
  const rng = mulberry32(731608);
  const edge = 198, pad = edge * Math.SQRT1_2;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const point = new THREE.Vector3(), up = new THREE.Vector3(0,1,0);
  const normal = new THREE.Vector3(), axis = new THREE.Quaternion(), spin = new THREE.Quaternion();
  const scale = new THREE.Vector3(), transform = new THREE.Matrix4(), tint = new THREE.Color();
  const palettes = SURFACES.map(s => (s.id === 'road' ? THEMES[theme].palette.road : surfacePalette(theme,s)).map(c => new THREE.Color(c)));

  function scatter(s: Sample, next: Sample, pos: number[], start: number, stride: number, across: number) {
    if (!canScatter(s) || !canScatter(next) || s.surf !== next.surf) return;
    const metres = Math.hypot(next.x-s.x,next.z-s.z);
    const built = s.surf === SURF.road, dunes = s.surf === SURF.dunes;
    const hard = s.surf === SURF.rock || s.surf === SURF.gravel || s.surf === SURF.basalt;
    const pockets = 0.74 + 0.34*Math.sin(s.x*0.086+s.z*0.048) + 0.23*Math.sin(s.z*0.102-s.x*0.033);
    if (rng() > pockets * detail * metres / (built ? 12 : dunes ? 9 : hard ? 5.75 : 6.25)) return;
    const sign = Math.abs(s.curv)>0.004 && rng()<0.67 ? -Math.sign(s.curv) : rng()<0.5 ? -1 : 1;
    // Fan spills cross the racing line. Low chips are surface detail, not
    // additional collision obstacles.
    const fan = rng() < (built ? 0.33 : 0.53);
    const lip = fan ? rng()*0.65 : 0.56 + 0.34*Math.sqrt(rng());
    const length = (built ? 7 : 16) + Math.floor((built ? 8 : 16)*rng());
    const sweep = (rng()-0.5)*0.45;
    const pal = palettes[s.surf];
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
      const flake = rng() < (hard ? 0.52 : 0.63);
      // The larger fragments form a broken lip with fine debris in its wake.
      const shoulder = THREE.MathUtils.smoothstep(band,0.51,0.89);
      const r = (i < 4 ? 0.46+0.52*rng() : 0.065+0.57*rng()**2) *
        (built ? 0.54 : hard ? 0.78+0.32*shoulder : 0.62+0.31*shoulder);
      point.copy(a).addScaledVector(b,fx).addScaledVector(c,fy);
      axis.setFromUnitVectors(up,normal).multiply(spin.setFromAxisAngle(up,rng()*Math.PI*2));
      const cap = (built ? 0.13 : 0.198) + 0.115*shoulder;
      const rise = Math.min(cap,r*((flake ? 0.14 : 0.27)+0.17*rng()));
      scale.set(r,rise,r*((flake ? 0.29 : 0.54)+0.36*rng()));
      const x = Math.floor(point.x/edge), z = Math.floor(point.z/edge), id = `${x}/${z}/${+flake}`;
      let cell = cells.get(id);
      if (!cell) { cell = new Sector((x+0.5)*edge,(z+0.5)*edge,flake); cells.set(id,cell); }
      cell.add(transform.compose(point,axis,scale),tint.copy(pal[1]).lerp(pal[rng()<0.68?0:2],0.27+rng()*0.63));
    }
  }

  function build(group: THREE.Group, disposables: { dispose(): void }[]) {
    if (!cells.size) return [];
    const pebble = shard(false), plate = shard(true);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.86, vertexColors: true, normalMap, normalScale: new THREE.Vector2(0.6,0.6) });
    disposables.push(pebble,plate,mat);
    return Array.from(cells.values(), cell => {
      const { x,z,slate } = cell;
      const mesh = cell.mesh(slate ? plate : pebble,mat);
      group.add(mesh); disposables.push(mesh);
      return { mesh,x,z,pad,view2:(pad+108)**2 };
    });
  }
  return { scatter, build };
}