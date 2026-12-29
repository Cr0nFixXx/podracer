import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32, type TrackData } from './trackBuilder';
import type { TerrainField } from './terrain';

interface Footprint { x: number; z: number; r: number }
interface Site extends Footprint { station: boolean; y: number; yaw: number; top: number }
const TAU = Math.PI*2;

/** Keep the transport ring beside the deck and the disabled tugs down on
 * the regolith. Check every road, including a branch under a viaduct. */
export function lunarSites(td: TrackData, height: TerrainField['heightAt'], clear: TerrainField['roadClear'], taken: Footprint[]) {
  const sites: Site[] = [];
  if (td.def.theme !== 'oovo') return sites;
  const random = mulberry32(82891 + td.N);
  for (let k=0; k<Math.ceil(td.N/452); k++) {
    const station = k%3 === 0, r = station ? 44 : 30;
    for (let j=0; j<22; j++) {
      const idx = Math.floor(k*452 + 34 + random()*384);
      const s = td.main.samples[idx];
      if (!s || s.gap || s.roof || s.zeroG || s.underpass || s.openL || s.openR || s.ramp) continue;
      const side = random() < 0.5 ? -1 : 1;
      if (side > 0 ? s.hR > 8 : s.hL > 8) continue;
      const off = side*(s.hw + r + (station ? 65 + 126*random() : 14 + 46*random()));
      const x = s.x + off*s.rx, z = s.z + off*s.rz;
      if (!clear(x,z,r,9) || sites.some(a => Math.hypot(a.x-x,a.z-z) < r+a.r+85)) continue;
      if (taken.some(a => (a.x-x)**2 + (a.z-z)**2 < (r+a.r+3)**2)) continue;
      if (td.paths.some(p => p.samples.some(q => (q.x-x)**2 + (q.z-z)**2 <= (r+q.hw+7)**2))) continue;
      const y = height(x,z), span = r*0.52;
      const ground = [height(x-span,z),height(x+span,z),height(x,z+span),height(x,z-span)];
      if (Math.max(...ground)-Math.min(...ground) > (station ? 14 : 6) || (!station && s.y-y > 19)) continue;
      const yaw = Math.atan2(s.x-x,s.z-z) + (station ? -0.62*side : 0.84*side) + (random()-0.5)*0.45;
      sites.push({ station, x, y, z, yaw, r, top: y+(station ? 104 : 25) });
      break;
    }
  }
  return sites;
}

/** Bake solids and luminous inlays separately. Share each structure between sites. */
export function depotGeometry(station: boolean) {
  const solid: THREE.BufferGeometry[] = [], lamps: THREE.BufferGeometry[] = [];
  // (2Q: sheet, ochre and warm lamps as everywhere on this moon, no cyan)
  const hull=0xb4b3ac, steel=0x7a7d83, black=0x2b2d31, orange=0xb9822a, cyan=0xffe6c4, amber=0xffb066;
  const add = (g: THREE.BufferGeometry, tint: number, lit=false) => {
    const geo = g.index ? g.toNonIndexed() : g;
    if (geo !== g) g.dispose();
    geo.deleteAttribute('uv');
    const c = new THREE.Color(tint), count=geo.attributes.position.count;
    const rgb = new Float32Array(count*3);
    for (let j=0; j<count; j++) c.toArray(rgb,j*3);
    geo.setAttribute('color',new THREE.BufferAttribute(rgb,3));
    (lit ? lamps : solid).push(geo);
  };
  const box = (x:number,y:number,z:number,w:number,h:number,d:number,color:number,rz=0,lit=false) =>
    add(new THREE.BoxGeometry(w,h,d).rotateZ(rz).translate(x,y,z),color,lit);
  const loop = (y:number,z:number,r:number,width:number,color:number,lit=false) =>
    add(new THREE.TorusGeometry(r,width,6,36).translate(0,y,z),color,lit);
  if (station) {
    // Mass driver: four quadrants of shield plating around a clear launch bore.
    const axis = 52;
    add(new THREE.CylinderGeometry(22,33,23,12).translate(0,-2,0),steel);
    add(new THREE.CylinderGeometry(21,23,5,12).translate(0,11,0),black);
    box(0,16,0,56,6,28,hull);
    box(0,16,14.1,47,3.6,0.6,black);
    for (let i=-7; i<=7; i++) box(i*3,16,14.55,2.2,0.87,0.31,i%4 ? cyan : amber,0,true);
    for (const side of [-1,1]) {
      box(side*22,25,0,6,29,12,steel,-side*0.29);
      box(side*24,19,0,7,9,13,orange);
      box(side*27,28,5.9,0.7,13,0.62,amber,-side*0.29,true);
      const y = side < 0 ? 65 : 54;
      box(side*31,y,0,2.1,55,3.4,steel);
      box(side*31,y+26,0,0.42,16,0.42,hull);
      box(side*31,y+34,0,0.9,1.2,0.9,amber,0,true);
    }
    for (const z of [-4,4]) {
      loop(axis,z,28,2.9,steel);
      loop(axis,z,24.7,0.55,cyan,true);
      loop(axis,z,31.6,0.44,black);
    }
    for (let i=0; i<28; i++) {
      const a=TAU*i/28, x=Math.sin(a), y=Math.cos(a);
      box(28*x,axis+28*y,0,4.8,6.5,11.7,i%7 ? hull : orange,-a);
      box(32*x,axis+32*y,0,3.15,2.5,8.2,black,-a);
      box(27*x,axis+27*y,6.05,2.9,0.64,0.54,i%7 ? cyan : amber,-a,true);
      if (i%7 === 0) box(34*x,axis+34*y,0,5.8,10.6,13.9,steel,-a);
    }
    // Two arrays, one folded in maintenance position.
    for (const side of [-1,1]) {
      box(side*13,9,19,1,25,1,steel);
      for (let i=-2;i<=2;i++) add(new THREE.BoxGeometry(3.8,0.7,8.2).rotateX(side*0.41+0.56).translate(side*13+i*4.2,22,19),0x4a4b50);
    }
  } else {
    // An old tug lies nose-down; the fractured stern exposes ribs, split conduits and nozzles.
    const tilt = -0.31;
    const place = (g: THREE.BufferGeometry, tint:number, lit=false) => add(g.rotateZ(0.27).rotateX(tilt).translate(0,1.6,0),tint,lit);
    place(new THREE.CylinderGeometry(6.8,4.1,32,10).rotateX(Math.PI/2).translate(0,0,-3.4),hull);
    place(new THREE.CylinderGeometry(4.46,3.8,3,10).rotateX(Math.PI/2).translate(0,0,-19.45),black);
    place(new THREE.BoxGeometry(4.12,1.46,8.2).translate(0,5.15,-12.9),black);
    for (const z of [-17.6,-14.3,-10.9,-3.8,2.42,4.1]) {
      const r=5.65+z*0.085;
      place(new THREE.TorusGeometry(r,0.17,4,10).translate(0,0,z),z===-14.3?orange:steel);
    }
    for (const z of [-8,0,6.3,11,13,16.5]) {
      place(new THREE.TorusGeometry(5.8+z*0.072,0.47,5,15).translate(0,0,z), z===6.3?orange:steel);
    }
    for(let i=0;i<10;i++) {
      const a=TAU*i/10, r=6.34;
      place(new THREE.BoxGeometry(0.44,0.61,9+(i%4)*2).translate(0,r,13).rotateZ(a),i%3?black:orange);
      if(i%3) place(new THREE.BoxGeometry(3.1,0.42,4+(i%4)).translate(0,r+0.36,11).rotateZ(a),i%2?hull:steel);
    }
    for (const side of [-1,1]) {
      place(new THREE.BoxGeometry(15,1.84,10).translate(11*side,0,3),steel);
      place(new THREE.BoxGeometry(9,1.96,2).translate(11*side,0,-0.6),orange);
      for (let j=0; j<5; j++) place(new THREE.BoxGeometry(0.64,0.26,5.7).translate((10.55+j*1.22)*side,1,3.84),black);
      place(new THREE.CylinderGeometry(0.23,0.23,19,6).rotateX(Math.PI/2).translate(4.12*side,3.63,-2),orange);
      place(new THREE.BoxGeometry(0.8,10,6.7).rotateZ(-0.37*side).translate(15*side,4,3.8),hull);
      place(new THREE.CylinderGeometry(2.34,1.75,12,12).rotateX(Math.PI/2).translate(side*9,0,6.4),black);
      for (const z of [5,10,12.5]) place(new THREE.TorusGeometry(2.23,0.35,5,14).translate(9*side,0,z),steel);
      place(new THREE.TorusGeometry(1.6,0.095,4,15).translate(9*side,0,12.58),side===1?amber:0x952502,true);
    }
  }
  return [solid,lamps].map(parts => {
    const geo=mergeGeometries(parts)!;
    parts.forEach(p=>p.dispose());
    return geo;
  });
}

export function addLunarWorks(sites: Site[], group: THREE.Group, disp: {dispose():void}[], ground: TerrainField['heightAt']) {
  const materials = [new THREE.MeshStandardMaterial({ vertexColors:true, metalness:0.45, roughness:0.59, emissive:0x0c0b0a }),
    new THREE.MeshBasicMaterial({ vertexColors:true })];
  disp.push(...materials);
  const m = new THREE.Matrix4();
  for (const station of [true,false]) {
    const selected = sites.filter(site => site.station === station);
    if (!selected.length) continue;
    depotGeometry(station).forEach((geo,index) => {
      const mesh = new THREE.InstancedMesh(geo,materials[index],selected.length);
      mesh.name = (station ? 'lunarStation' : 'lunarWreck') + (index ? 'Lights' : '');
      mesh.receiveShadow = mesh.castShadow = !index;
      selected.forEach(({x,y,z,yaw},i)=>mesh.setMatrixAt(i,m.makeRotationY(yaw).setPosition(x,y,z)));
      mesh.computeBoundingSphere(); group.add(mesh); disp.push(geo,mesh);
    });
    if (station) continue;
    // Sample each loose plate separately. Baking it into a wreck would leave it
    // hanging above the sloped rim of a nearby impact.
    const plate = new THREE.BoxGeometry(1,1,1);
    const debris = new THREE.InstancedMesh(plate,materials[0],selected.length*14);
    plate.setAttribute('color',new THREE.BufferAttribute(new Float32Array(plate.attributes.position.count*3).fill(1),3));
    const rnd=mulberry32(4611);
    for (let i=0;i<debris.count;i++) {
      const site=selected[Math.floor(i/14)], a=i*2.413, r=14+rnd()*10;
      const x=site.x+r*Math.cos(a), z=site.z+r*Math.sin(a);
      m.makeRotationFromEuler(new THREE.Euler(rnd()*2.1, a, rnd()-0.5));
      m.scale(new THREE.Vector3(0.36+rnd(),1.4+rnd()*2.4,1.9+rnd()*2.2));
      debris.setMatrixAt(i,m.setPosition(x,ground(x,z)-0.24,z));
      debris.setColorAt(i,new THREE.Color(i%4 ? 0x6f7074 : 0x9a6c26));
    }
    debris.name='lunarDebris'; debris.receiveShadow=true;
    group.add(debris); disp.push(plate,debris);
  }
}