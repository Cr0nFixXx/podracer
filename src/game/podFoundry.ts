// Engine-space stations run from the intake towards the exhaust; the game looks down +Z.
import * as THREE from 'three';
import { PartBuilder, M4, blade, boltRing, cyl, extrude, lathe, prof, radial, rbox, torus, tube, type MatKey } from './podKit';
import type { EngineExtent, EngineGeo, EngineSpec } from './podParts';
import { cablePylon, couplers, roundNozzle, sideFlap } from './podEngineKit';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const pi = Math.PI, sides = [-1, 1];
const SEC: [number, number, number] = [0, 0, 3];
const ring = (r: number, z: number, w: number, seg: number) => lathe(prof([
  [r - 0.065, z - w/2], [r, z - w/2, 1], [r, z + w/2, 1], [r - 0.065, z + w/2],
]), seg, 0);
const fin = (points: [number, number][], depth: number) => extrude(points, depth, 0.012).rotateY(-pi/2);
const socket = (a: number, r: number, z: number) => M4.trs(r*Math.sin(a), r*Math.cos(a), z, 0, 0, -a);

// The viewer's eight individual orange plates, carried on an open heat exchanger.
// The 01 is enamel on the curved panels (second paint channel), not a floating decal.
function fairing(pb: PartBuilder, n: number, z: (s: number) => number) {
  const m = Math.max(3, Math.ceil(n / 8));
  for (let i = 0; i < 8; i++) {
    const a = i * pi/4 + 0.008;
    pb.add('hull', lathe(prof([[1.18,z(2.41)],[1.27,z(2.37)],[1.27,z(0.969)],[1.18,z(0.91)]]), m, 0, a, pi/4-0.016));
    if (n >= 24) {
      for (const s of [1.05, 2.27]) pb.add('steel', cyl(0.022, 0.027, 0.042, 6), socket(a+0.057, 1.26, z(s)));
      pb.add('dark', rbox(0.062, 0.051, 0.2), socket(a, 1.269, z(2.139)));
    }
  }
  for (const side of sides) {
    const arc = (u: number, width: number, phi: number, spread: number) => {
      const start = side > 0 ? u : 2.94-u-width;
      pb.add('hull', lathe(prof([[1.281, z(start+width)], [1.281, z(start)]]), Math.max(2,Math.ceil(spread*10)), 3,
        side > 0 ? phi : -phi-spread, spread));
    };
    arc(1.115, 0.088, 0.917, 0.49); arc(1.362, 0.088, 0.917, 0.49);
    for (const a of [0.917, 1.331]) arc(1.203, 0.159, a, 0.076);
    arc(1.598, 0.102, 0.917, 0.49); arc(1.529, 0.069, 0.963, 0.071);
    for (const [s,w] of [[1.12,0.161],[1.376,0.058]]) arc(s,w,1.78,0.47);
    arc(1.142, 0.79, 0.121, 0.107);
    pb.add('dark', rbox(0.329, 0.07, 0.358), socket(side*1.18, 1.256, z(side > 0 ? 2.06 : 1.995)));
    if (n >= 24) for (let i = -3; i <= 3; i++) {
      pb.add('steel', rbox(0.286,0.029,0.017), socket(side*1.18,1.29,z((side > 0 ? 2.06 : 1.995) + i*0.041)));
    }
  }
}

function cryofan({ R, L, blades }: EngineSpec, seg: number): EngineGeo {
  const pb = new PartBuilder(), hi = seg >= 24, ultra = seg >= 40;
  const z = (station: number) => L/2 - station*L/5.93;
  const turn = (key: MatKey, rows: [number, number][], mode = 0) => {
    pb.add(key, lathe(rows.map(([s,r]) => ({ z:z(s),r })).reverse(), seg, mode));
  };
  turn('dark', [[0.681,0],[0.681,0.982],[0.208,0.956],[0,1.04],[0.034,1.118],[0.63,1.176],[2.36,1.19],
    [2.64,1.031],[3.48,1.026],[3.94,1.051],[4.417,0.86],[5.376,0.76],[5.93,0.626]]);
  turn('chrome', [[0.143,0.969],[0.011,1.02],[-0.021,1.084],[0.081,1.142],[0.293,1.164]]);
  turn('glow', [[0.212,0.958],[0.177,0.937],[0.123,0.967]]);
  pb.add('glow', torus(0.961,0.022,5,seg), M4.t(0,0,z(0.114)));
  const spinner = lathe(prof([[0.299,z(0.431)],[0.3,z(0.19),1],[0.251,z(0.058)],[0.08,z(-0.174)],[0,z(-0.243)]]),seg,0);
  const fan = radial(() => blade(0.227,0.967,0.312,0.027,1.017,0.63,hi ? 3 : 1),blades);
  for (const [s,r,w] of [[0.359,1.176,0.053],[0.661,1.219,0.207],[0.885,1.225,0.039],[2.489,1.218,0.091],
    [3.201,1.18,0.073],[4.104,1.069,0.107],[5.105,0.864,0.073],[5.396,0.821,0.16]]) {
    pb.add(w < 0.08 ? 'chrome' : 'steel',ring(r,z(s),w,seg));
    if (ultra && w > 0.08) pb.add('chrome',boltRing(r,18,0.023,z(s),true));
  }
  fairing(pb,seg,z);
  turn('hull', [[3.241,1.052],[3.292,1.155],[3.756,1.151],[3.806,1.088]],3);
  turn('hull', [[3.786,1.078],[3.804,1.151],[4.049,1.1],[4.106,1.014]],1);
  if (hi) for (let i=0;i<8;i++) pb.add('steel',ring(1.099,z(2.63+i*0.068),0.026,seg));
  for (let i=0;i<(hi ? 16 : 8);i++) {
    const a = i*pi/(hi ? 8 : 4);
    pb.add('steel',cyl(0.091,0.095,0.762,7).rotateX(pi/2),socket(a,0.875,z(4.678)));
    pb.add('dark',rbox(0.146,0.121,0.583,0.008),socket(a,1.107,z(2.864)));
    if (hi) {
      pb.add('copper',cyl(0.104,0.104,0.114,7).rotateX(pi/2),socket(a,0.875,z(4.624)));
      pb.add('chrome',rbox(0.051,0.041,0.17),socket(a,1.164,z(0.46)));
      pb.add('glow',rbox(0.045,0.017,0.319),socket(a,1.167,z(2.862)));
    }
  }
  for (const s of sides) {
    // Paired copper return pipes tuck behind the taper of the aft cowling.
    for (const y of [1,-1]) {
      pb.add('copper',tube([V(s*0.922,0.73*y,z(2.352)), V(s*1.071,0.741*y,z(2.731)),
        V(s*1.035,0.684*y,z(4.127)),V(s*1.016,0.417*y,z(4.476)),V(s*0.84,0.129*y,z(4.821))],0.072,hi?24:7,hi?8:5));
      if (hi) for (const t of [2.853,3.221,3.867]) pb.add('steel',cyl(0.093,0.093,0.075,8).rotateX(pi/2),M4.t(s*1.07,0.721*y,z(t)));
    }
    const tail = M4.trs(s*0.208,0,0,0,0,-s*0.094);
    pb.add('hull',fin([[z(3.15),1.043],[z(4.039),1.641],[z(4.451),1.641],[z(4.162),0.914]],0.097),tail,SEC);
    pb.add('hull',fin([[z(3.938),1.539],[z(4.068),1.64],[z(4.442),1.64],[z(4.372),1.539]],0.12),tail);
    pb.brk(s < 0 ? 'foil-' : 'foil+', () => {
      const mount = M4.trs(s*1.23,-0.255,0,0,0,-pi/2*s);
      pb.add('steel',rbox(0.19,0.296,0.644,0.013), mount.clone().multiply(M4.t(0,0.067,z(2.061))));
      pb.add('hull',fin([[z(1.81),0.094],[z(2.558),0.441],[z(2.88),0.438],[z(2.431),0.081]],0.106),mount,SEC);
      pb.add('dark',rbox(0.08,0.062,0.33),M4.t(s*1.661,-0.259,z(2.719)));
    });
  }
  const binder = V(1.451,0.014,z(1.35));
  couplers(pb,1.237,binder.y,binder.z,1.55);
  const { pylon, py } = cablePylon(pb,0.989,z(4.137));
  const flaps = sides.map(s => sideFlap(0.066,0.316,1.023,V(s*1.174,-0.118,z(3.169)),-s));
  const jet = roundNozzle(pb,0.636,-L/2,L,seg,hi);
  return { parts: pb.build(), breakParts: pb.buildBreaks(), spinner, fan, fanZ: z(0.356), fanSpin: 0.86, openRotor: true,
    ...jet, binder, flaps, R,L,pylon,top:py,frontZ:z(-0.243),hard:{
      nozzle:{ z:-L/2, r0:0.654,r1:0.73,tipZ:-L*0.585,open:0.888 },
      mouth:{ z:z(-0.02),r:1.138,ri:0.949 }, spikeZ:z(-0.243),
      body:{ zA:z(3.89),zB:z(2.476),r:1.144 }, spine:{ zA:z(2.88),zB:z(1.013),y:1.269 },
      tail:{ z:z(4.769),y:0.962 },sideMax:1.551,bottomMax:1.383,
    } };
}

export const foundryEngines = { cryofan };
export const foundryExtents: Record<keyof typeof foundryEngines, (s: EngineSpec) => EngineExtent> = {
  cryofan: ({ L }) => ({ coll: 1.434, side: 1.683, bottom: 1.383, top: 1.28, halfL: L/2 }),
};