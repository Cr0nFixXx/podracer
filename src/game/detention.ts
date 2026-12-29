import * as THREE from 'three';
import { DS, mulberry32, type TrackData } from './trackBuilder';

// The two wings occupy existing, surveyed main-road spans. Keep all gates out
// of the zero-G mouths, junctions and the moving crusher on the sprint.
const sites: Record<string, { first: number; bays: number; block: string }> = {
  oovo: { first: 1548, bays: 18, block: '07' }, // (2QA: 208 samples further on, the high bridge of the new fork came too close to its towers)
  executioner: { first: 3468, bays: 11, block: '12' },
};
const pitch = 12;
const half = pitch * DS / 2;

export function insideDetention(td: TrackData, i: number) {
  const site = sites[td.def.id];
  return !!site && td.def.theme === 'oovo' && i >= site.first - 28 && i <= site.first + pitch*site.bays + 28;
}

export function detentionLayout(td: TrackData) {
  const site = sites[td.def.id];
  if (!site || td.def.theme !== 'oovo') return [];
  return Array.from({ length: site.bays }, (_, j) => {
    const idx = site.first + pitch*j + pitch/2;
    const s = td.main.samples[idx];
    const strip = td.main.samples.slice(idx - pitch/2, idx + pitch/2 + 1);
    const wall = Math.ceil(Math.max(...strip.map(q => Math.max(q.wallL, q.wallR, q.hw)))) + 10;
    const gate = j === 0 || j === site.bays-1;
    const control = j === Math.floor(site.bays / 2);
    const covered = gate || control || j < 4 || j >= site.bays-4;
    const ceiling = s.y + 23 + Math.ceil(Math.abs(s.bank)*s.hw);
    const roof = covered ? { idx, half: half + 1.2, y0: ceiling, y1: ceiling + (gate ? 22 : control ? 26 : 14) } : null;
    return { idx, wall, gate, control, roof, block: site.block, x: s.x, y: s.y, z: s.z,
      yaw: Math.atan2(s.tx, s.tz), r: wall + 70, top: s.y + 149 };
  });
}

type Bay = ReturnType<typeof detentionLayout>[number];
type Resources = { dispose(): void }[];
const sides = [-1, 1];
// (2Q: sheet and ochre of block 07, warm light behind the slits. It was navy with neon blue and orange)
const dark = 0x2b2d31, graphite = 0x5a5e65, alloy = 0x9a9da2, white = 0xc4c4bf;
const rust = 0xb9822a, amber = 0xffc68a, ice = 0xfff0d8, blue = 0xc98d55;

/** The stencil is part of the gate, not a camera overlay. One atlas per course. */
function gateFace(block: string, resources: Resources) {
  if (typeof document === 'undefined') return undefined;
  const canvas = document.createElement('canvas');
  canvas.width = 1536; canvas.height = 256;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#17181b'; c.fillRect(0,0,1536,256);
  c.fillStyle = '#b9822a'; c.fillRect(10,10,1516,8); c.fillRect(10,238,1516,8);
  for (let j=0; j<6; j++) {
    c.save(); c.translate(22+j*52,42); c.transform(1,0,-0.4,1,66,0);
    c.fillRect(0,0,30,166); c.restore();
  }
  c.textAlign = 'center'; c.fillStyle = '#e9f7ff'; c.font = '900 138px sans-serif';
  c.fillText('OOVO IV',765,148);
  c.fillStyle = '#ffcf8c'; c.font = 'bold 42px monospace'; c.fillText('V E R W A H R U N G',763,207);
  c.fillStyle = '#8a6224'; c.fillRect(1163,34,334,187);
  c.fillStyle = '#fff8e3'; c.font = '900 150px sans-serif'; c.fillText(block,1330,181);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  resources.push(tex);
  return tex;
}

/** Blockhouse, covered transfer galleries, open yard, perimeter and command
 * towers. Matrices are in world space so the light pool sees the real fixtures. */
export function addDetention(td: TrackData, bays: Bay[], parent: THREE.Group, resources: Resources) {
  if (!bays.length) return;
  const root = new THREE.Group(); root.name = 'detentionCampus'; parent.add(root);
  const random = mulberry32(407 + td.N);
  const pit = td.def.id === 'executioner', body = new THREE.MeshStandardMaterial({ color: pit ? 0xb59a84 : 0xffffff, metalness: 0.24, roughness: 0.7, emissive: pit ? 0x0a0705 : 0x0b0a09 }); // (2QB: in the pit the same yard is rusty and most of its lamps are dead)
  const glow = new THREE.MeshBasicMaterial({ color: pit ? new THREE.Color(1.05, 0.62, 0.36) : new THREE.Color().setScalar(1.36) });
  const alarm = new THREE.MeshBasicMaterial({ color: 0xff3216 });
  const face = new THREE.MeshBasicMaterial({ map: gateFace(bays[0].block, resources) ?? null });
  const block = new THREE.BoxGeometry(), drum = new THREE.CylinderGeometry(1,1,1,16);
  const panel = new THREE.PlaneGeometry();
  resources.push(body, glow, alarm, face, block, drum, panel);
  const frame = new THREE.Matrix4(), size = new THREE.Vector3(), origin = new THREE.Vector3();
  const rotation = new THREE.Quaternion(), axes = new THREE.Euler();
  const jobs: (() => void)[] = [];
  function batch(name: string, geo: THREE.BufferGeometry, material: THREE.Material, cast = false) {
    const poses: THREE.Matrix4[] = [], colors: number[] = [];
    jobs.push(() => {
      if (!poses.length) return;
      const mesh = new THREE.InstancedMesh(geo, material, poses.length);
      const tint = new THREE.Color();
      poses.forEach((m, i) => { mesh.setMatrixAt(i, m); mesh.setColorAt(i, tint.setHex(colors[i])); });
      mesh.name = name; mesh.receiveShadow = material === body; mesh.castShadow = cast;
      mesh.computeBoundingSphere(); root.add(mesh); resources.push(mesh);
    });
    return (x:number, y:number, z:number, w:number, h:number, d:number, color:number, roll=0, yaw=0, tilt=0) => {
      rotation.setFromEuler(axes.set(tilt,yaw,roll,'YXZ'));
      poses.push(new THREE.Matrix4().compose(origin.set(x,y,z), rotation, size.set(w,h,d)).premultiply(frame));
      colors.push(color);
    };
  }
  const shell = batch('detentionShell',block,body,true), trim = batch('detentionRibs',block,body);
  const lamp = batch('detentionWindows',block,glow), red = batch('detentionAlarm',block,alarm);
  const tube = batch('detentionDrums',drum,body,true), halo = batch('detentionBands',drum,glow);
  const label = batch('detentionID',panel,face);
  const overhead = batch('vaultLamp',block,glow);

  // A pair of faceted observation towers overlooks each airlock. The taller
  // command drum stands above the courtyard and reads from the other loops.
  function tower(x: number, h: number, command: boolean) {
    const r = command ? 20 : 13;
    tube(x, (h-57)/2, 0, r*0.8, h+57, r*0.8, graphite);
    for (let j=0;j<8;j++) {
      const a = j*Math.PI/4;
      trim(x+Math.sin(a)*r*0.83, h*0.5, Math.cos(a)*r*0.83, 3.7,h-8,2.6,alloy,0,a);
    }
    for (const [offset, radius, height, color] of [
      [-18,0.91,6,rust],[-12,1.12,4,alloy],[-7,1.05,6,dark],[-2,1.19,3,white],
      [2,0.89,5,graphite],[6,0.71,3,dark],[9,0.48,3,alloy],
    ]) tube(x,h+offset,0,r*radius,height,r*radius,color);
    halo(x,h-7,0,r*1.06,2.1,r*1.06,command ? amber : ice);
    halo(x,h-14.4,0,r*0.99,0.61,r*0.99,amber);
    for (let i=0;i<16;i++) {
      const a = (i+0.5)*Math.PI/8;
      trim(x+Math.sin(a)*r*1.05,h-7,Math.cos(a)*r*1.05,0.91,6.8,1.32,dark,0,a);
    }
    for (let k=-1;k<=1;k++) {
      const length = k ? 13 : 24;
      trim(x+k*4.7,h+8+length/2,0,0.65,length,0.65,alloy);
      red(x+k*4.7,h+8+length,0,1.04,1.48,1.04,0xffffff);
    }
  }

  bays.forEach((bay,j) => {
    const { x, y, z, yaw, wall, roof, control, gate } = bay;
    frame.makeRotationY(yaw).setPosition(x,y,z);
    for (const side of sides) {
      const led = side < 0 ? ice : amber;
      const faceX = side*wall;
      const height = gate ? 62 : control ? 72 : 45 + (j%3)*4;
      // Concrete plinths extend below the moon's eroded surface even on a high deck.
      shell(faceX+side*15, (height-61)/2, 0,30,height+61,26.8,graphite);
      shell(faceX+side*2, -6, 0, 8,19,26,alloy);
      trim(faceX-side*2.4,4.1,0,1.5,1.84,25.8,dark);
      lamp(faceX-side*3.2,4.3,0,0.24,0.31,20,led);
      for (let deck=0;deck<5;deck++) {
        const y0 = 8 + deck*7.6;
        // Each door has a recessed luminous slit, security bars and an outer gallery.
        trim(faceX-side*0.41,y0,0,1.18,5.8,23.6,dark);
        for (let cell=-2;cell<=2;cell++) {
          const z0 = cell*4.17;
          trim(faceX-side*1.03,y0,z0,0.35,5.26,3.56,deck%2 ? 0x44474d : 0x50545b);
          lamp(faceX-side*1.27,y0+0.51,z0,0.19,1.36,2.71,random() < (pit ? 0.72 : 0.24) ? 0x1c1b1a : random()<0.34 ? amber : blue);
          for (const k of sides) trim(faceX-side*1.43,y0+0.51,z0+k*0.51,0.19,1.69,0.212,dark);
        }
        trim(faceX-side*1.97,y0-3.19,0,4.2,0.71,25.42,alloy);
        trim(faceX-side*4,y0-2.06,0,0.17,0.2,23.61,white);
        for (const k of [-8,0,8]) trim(faceX-side*4,y0-2.51,k,0.15,1.25,0.16,graphite);
      }
      shell(faceX-side*2.2,height/2,11.65,6.23,height+1,2.54,alloy);
      trim(faceX-side*5.44,height/2,11.65,0.47,height-6,1.44,rust);
      trim(faceX-side*5,10,11.65,3.6,19,3.16,graphite,-side*0.173);
      shell(faceX+side*12,height-1,0,29,3.66,24.5,dark);
      for (const k of sides) {
        const r = 2.97 + random()*1.2;
        tube(faceX+side*13,height+3.53,6*k,r,6.5,r,alloy);
        tube(faceX+side*13,height+7,6*k,r*0.832,1.64,r*0.832,dark);
      }
      // Outer secure perimeter, service lane, storage drums and antennae.
      shell(faceX+side*54,-16,0,5.93,76,29.6,graphite);
      trim(faceX+side*54,21.72,0,7.29,1.53,29.6,rust);
      if (gate || (control && side === (bay.block === '07' ? 1 : -1))) {
        tower(faceX+side*41, control ? 112 : 78,control);
      } else if (j%4 === 2) {
        tower(faceX+side*39,58,false);
      } else {
        tube(faceX+side*40,-11,0,8.5,71,8.5,alloy);
        tube(faceX+side*40,25,0,6.7,4.2,6.7,dark);
        halo(faceX+side*40,25.35,0,6.82,0.75,6.82,blue);
      }
      if (gate) {
        // Armoured shoulders, caution flutes and vertical access strips face the approach.
        shell(faceX+side*21,1,-11.4,51,96,7,graphite);
        for (const k of [1,9,17,31,41]) {
          trim(faceX+side*k,26,-15,5,48,1.38,alloy);
          trim(faceX+side*k,24,-16,2.4,43,1.02,k===9 ? rust : dark);
          lamp(faceX+side*k,26,-16.7,0.47,28,0.45,k===9 ? amber : ice);
        }
        for (let t=0;t<6;t++) trim(faceX+side*2,3+t*3.28,-17,9.41,1.55,0.63,rust,side*0.32);
        red(faceX+side*2,52,-11,1.47,1.9,1.47,0xffffff);
      }
    }
    if (!roof) return;
    (td.overheads ??= []).push(roof);
    const h = roof.y0-y;
    const span = wall*2+4;
    const thick = roof.y1-roof.y0;
    shell(0,h+(thick+2)/2,0,span,thick-2,half*2+2.4,dark);
    trim(0,h+1.58,0,span,1.45,half*2+2.4,graphite);
    for (const side of sides) {
      trim(0,h+1.23,side*10,span,1.83,2.36,alloy);
      lamp(0,h+0.31,side*10,span-4,0.43,0.71,side<0?ice:blue);
      for (let k=0;k<3;k++) trim(side*(6+6*k),h+0.84,0,1.18,1.08,18.7,dark);
      lamp(side*15,h+0.19,0,0.64,0.32,16.8,ice);
      trim(side*(wall-7.8),h+4.7,-13.52,6.6,8.8,0.73,rust);
      for (let k=0;k<4;k++) lamp(side*(wall-7.8),h+1.96+k*1.69,-14,4.9,0.34,0.36,amber);
    }
    overhead(0,h+0.31,0,10.7,0.58,1.63,0xdaedff);
    if (gate || control) {
      // Sentry bridge with an uninterrupted eye-level strip and a readable block number.
      for (const side of sides) {
        const z0 = side*13.31;
        trim(0,h+13.45,z0,span,6,1.08,alloy);
        lamp(0,h+13.8,z0+side*0.67,span-2,1.72,0.36,control ? amber : blue);
        for (let i=-6;i<=6;i++) trim(i*5.54,h+13.8,z0+side*1.06,0.61,2.67,0.57,dark);
        label(0,h+5.59,side*13.39,48,8,1,0xffffff,0,side<0 ? Math.PI : 0);
        trim(0,h+thick-1.18,side*10.5,span,2.15,4.88,white);
      }
    }
  });
  jobs.forEach(run => run());
  return (t: number) => alarm.color.setHex(0xff3919).multiplyScalar(0.66+0.52*Math.sin(3.7*t));
}