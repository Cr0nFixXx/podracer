// Engine-space stations run from the intake towards the exhaust; the game looks down +Z.
import * as THREE from 'three';
import { PartBuilder, M4, blade, boltRing, cyl, foil, lathe, prof, radial, torus, type MatKey } from './podKit';
import type { EngineExtent, EngineGeo, EngineSpec } from './podParts';
import { cablePylon, couplers, flanges, hullTurns, lineBox, lineFin, lineFoil, lineTube, roundNozzle } from './podEngineKit';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const pi = Math.PI, sides = [-1, 1];
const SEC: [number, number, number] = [0, 0, 3];
const fin = (points: [number, number][], depth: number) => foil(points, depth, 0.012).rotateY(-pi/2);
const socket = (a: number, r: number, z: number) => M4.trs(r*Math.sin(a), r*Math.cos(a), z, 0, 0, -a);

// The viewer's eight individual orange plates, carried on an open heat exchanger.
// The 01 is enamel on the curved panels (second paint channel), not a floating decal.
function fairing(pb: PartBuilder, ht: ReturnType<typeof hullTurns>, n: number, z: (s: number) => number) {
  const m = Math.max(3, Math.ceil(n / 8));
  for (let i = 0; i < 8; i++) {
    const a = i * pi/4 + 0.008;
    // 3A-5g: the eight plates are partial turns of `ht` (below 24 the old `lathe(prof(...), m, 0, a, pi/4-0.016)` call; the arcs below stay flat two-row strips on the old call)
    ht.add('hull', [{ z: z(2.41), r: 1.18 }, { z: z(2.37), r: 1.27 }, { z: z(0.969), r: 1.27 }, { z: z(0.91), r: 1.18 }], m, 0, a, pi/4-0.016);
    if (n >= 24) {
      for (const s of [1.05, 2.27]) pb.add('steel', cyl(0.022, 0.027, 0.042, 6), socket(a+0.057, 1.26, z(s)));
      lineBox(pb, 'dark', [0.062, 0.051, 0.2], n, socket(a, 1.269, z(2.139)));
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
    lineBox(pb, 'dark', [0.329, 0.07, 0.358], n, socket(side*1.18, 1.256, z(side > 0 ? 2.06 : 1.995)));
    if (n >= 24) for (let i = -3; i <= 3; i++) {
      lineBox(pb, 'steel', [0.286,0.029,0.017], n, socket(side*1.18,1.29,z((side > 0 ? 2.06 : 1.995) + i*0.041)));
    }
  }
}

function cryofan({ R, L, blades }: EngineSpec, seg: number): EngineGeo {
  const pb = new PartBuilder(), hi = seg >= 24, ultra = seg >= 40, fr = flanges(pb, seg), ht = hullTurns(pb, seg);
  const z = (station: number) => L/2 - station*L/5.93;
  // 3A-5f: the five revolved hull parts below 24 are the old `lathe` calls, from 24 one forge part per material and paint mode (`done()` below)
  const turn = (key: MatKey, rows: [number, number][], mode = 0) => {
    ht.add(key, rows.map(([s,r]) => ({ z:z(s),r })).reverse(), seg, mode);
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
    fr.add(w < 0.08 ? 'chrome' : 'steel',r,z(s),w,seg);
    if (ultra && w > 0.08) pb.add('chrome',boltRing(r,18,0.023,z(s),true));
  }
  fairing(pb,ht,seg,z);
  turn('hull', [[3.241,1.052],[3.292,1.155],[3.756,1.151],[3.806,1.088]],3);
  turn('hull', [[3.786,1.078],[3.804,1.151],[4.049,1.1],[4.106,1.014]],1);
  if (hi) for (let i=0;i<8;i++) fr.add('steel',1.099,z(2.63+i*0.068),0.026,seg);
  for (let i=0;i<(hi ? 16 : 8);i++) {
    const a = i*pi/(hi ? 8 : 4);
    pb.add('steel',cyl(0.091,0.095,0.762,7).rotateX(pi/2),socket(a,0.875,z(4.678)));
    lineBox(pb,'dark',[0.146,0.121,0.583],seg,socket(a,1.107,z(2.864)),{ r: 0.008 });
    if (hi) {
      pb.add('copper',cyl(0.104,0.104,0.114,7).rotateX(pi/2),socket(a,0.875,z(4.624)));
      lineBox(pb,'chrome',[0.051,0.041,0.17],seg,socket(a,1.164,z(0.46)));
      lineBox(pb,'glow',[0.045,0.017,0.319],seg,socket(a,1.167,z(2.862)));
    }
  }
  for (const s of sides) {
    // Paired copper return pipes tuck behind the taper of the aft cowling.
    for (const y of [1,-1]) {
      lineTube(pb,'copper',[V(s*0.922,0.73*y,z(2.352)), V(s*1.071,0.741*y,z(2.731)),
        V(s*1.035,0.684*y,z(4.127)),V(s*1.016,0.417*y,z(4.476)),V(s*0.84,0.129*y,z(4.821))],0.072,hi?24:7,hi?8:5,seg);
      if (hi) for (const t of [2.853,3.221,3.867]) pb.add('steel',cyl(0.093,0.093,0.075,8).rotateX(pi/2),M4.t(s*1.07,0.721*y,z(t)));
    }
    const tail = M4.trs(s*0.208,0,0,0,0,-s*0.094);
    lineFoil(pb,'hull',[[z(3.15),1.043],[z(4.039),1.641],[z(4.451),1.641],[z(4.162),0.914]],0.097,seg,tail,SEC[2]);
    lineFoil(pb,'hull',[[z(3.938),1.539],[z(4.068),1.64],[z(4.442),1.64],[z(4.372),1.539]],0.12,seg,tail);
    pb.brk(s < 0 ? 'foil-' : 'foil+', () => {
      const mount = M4.trs(s*1.23,-0.255,0,0,0,-pi/2*s);
      lineBox(pb,'steel',[0.19,0.296,0.644],seg,mount.clone().multiply(M4.t(0,0.067,z(2.061))),{ r: 0.013 });
      lineFoil(pb,'hull',[[z(1.81),0.094],[z(2.558),0.441],[z(2.88),0.438],[z(2.431),0.081]],0.106,seg,mount,SEC[2]);
      lineBox(pb,'dark',[0.08,0.062,0.33],seg,M4.t(s*1.661,-0.259,z(2.719)));
    });
  }
  const binder = V(1.451,0.014,z(1.35));
  couplers(pb,1.237,binder.y,binder.z,1.55, seg);
  const { pylon, py } = cablePylon(pb,0.989,z(4.137), seg);
  const flaps: EngineGeo['flaps'] = [];
  const jet = roundNozzle(pb,0.636,-L/2,L,seg,hi);
  fr.done(); ht.done();
  return { parts: pb.build(), breakParts: pb.buildBreaks(), spinner, fan, fanZ: z(0.356), fanSpin: 0.86, openRotor: true,
    ...jet, binder, flaps, R,L,pylon,top:py,frontZ:z(-0.243),hard:{
      nozzle:{ z:-L/2, r0:0.654,r1:0.73,tipZ:-L*0.585,open:0.888 },
      mouth:{ z:z(-0.02),r:1.138,ri:0.949 }, spikeZ:z(-0.243),
      body:{ zA:z(3.89),zB:z(2.476),r:1.144 }, spine:{ zA:z(2.88),zB:z(1.013),y:1.269 },
      tail:{ z:z(4.769),y:0.962 },sideMax:1.551,bottomMax:1.383,
    } };
}

// Silex: separated induction rails in a triangular cage. The central rotor can
// be seen from both ends of the vanes; their folded feet support the gearbox.
function triad({ L, R, blades }: EngineSpec, seg: number): EngineGeo {
  const pb = new PartBuilder(), hi = seg >= 24, ultra = seg >= 40, rear = -L/2, fr = flanges(pb, seg), ht = hullTurns(pb, seg);
  const rim = 2.49;
  // 3A-5h: the two revolved hull parts. Below 24 the old `lathe` calls (default paint mode 1 for the hull, 0 for the rotor housing), from 24 forge turns with
  // rounded corners; the housing's lip edge (the `hard` row at the rim) stays a sharp crease (`hullPieces` cuts the profile there).
  ht.add('hull', prof([[0.589,rear],[0.794,-3.68],[0.812,-2.88],[0.674,-2.393],[0.638,-1.16]]), seg, 1);
  ht.add('dark', prof([[0.64,-1.525],[0.67,-0.908],[0.414,-0.687],[0.417,1.402],[0.842,1.804],[0.874,2.431],[0.805,rim],[0.72,rim,1],[0.681,2.05],[0,2.034]]), seg, 0);
  fr.add('hull',0.89,2.109,0.51,seg);
  pb.add('glow',torus(0.712,0.032,6,seg),M4.t(0,0,2.387));
  for (const s of [-3.58,-2.987,-2.38,-1.34,1.87,2.36]) fr.add('chrome',s < -2.5 ? 0.818 : s < 0 ? 0.697 : 0.89,s,0.061,seg);
  for (let i=0;i<7;i++) fr.add(i%2 ? 'glow':'copper',0.493,-0.4+i*0.263,0.116,seg);
  for (let i=0;i<3;i++) {
    const a = i*2*pi/3, mount = socket(a,0,0);
    const point = (r: number,z: number,x = 0) => mount.clone().multiply(M4.t(x,r,z));
    pb.brk(i === 0 ? 'crest' : i === 1 ? 'spar+' : 'spar-',() => {
      lineFin(pb,'dark',[[-2.72,0.7],[-1.06,1.218],[2.72,1.193],[4.313,0.872],[1.601,0.796],[1.337,0.409],[-1.133,0.464]],0.377,seg,mount);
      lineFin(pb,'hull',[[-2.892,0.675],[-1.433,1.304],[1.168,1.508],[4.488,0.909],[2.018,0.975],[-0.696,0.942]],0.404,seg,mount);
      lineFin(pb,'hull',[[1.236,1.497],[1.891,1.382],[4.428,0.913],[3.231,1.012]],0.435,seg,mount,SEC[2]);
      lineFin(pb,'hull',[[-1.2,0.919],[-0.99,1.382],[-0.58,1.402],[-0.832,0.935]],0.452,seg,mount,SEC[2]);
      lineFin(pb,'glow',[[1.28,1.075],[4.111,0.931],[2.254,1.123],[1.321,1.157]],0.448,seg,mount);
      lineBox(pb,'steel',[0.554,0.119,0.464],seg,point(1.326,-0.792));
      for (const s of sides) {
        lineTube(pb,'copper',[V(0.15*s,0.648,-2.77),V(0.258*s,1.052,-1.138),V(0.236*s,1.001,0.596),V(0.167*s,0.81,1.94)],0.051,hi?22:6,6,seg,mount);
        if (hi) for (let j=0;j<6;j++) lineBox(pb,'steel',[0.083,0.27,0.067],seg,point(1.18+j*0.026,-0.42+j*0.2,s*0.201),{ rx: -0.42 });
      }
      if (ultra) for (let j=0;j<8;j++) {
        const z = 1.553 + 0.268*j, y = 1.498 - (z-1.237)*0.184;
        lineBox(pb,'dark',[0.257,0.061,0.13],seg,point(y,z),{ r: 0.009 });
        pb.add('chrome',cyl(0.018,0.033,0.038,6),point(y+0.039,z));
      }
    });
    const coupler = point(0.53,0.44);
    pb.add('steel',cyl(0.119,0.103,2.229,hi?11:6).rotateX(pi/2),coupler);
    lineBox(pb,'glow',[0.093,0.147,1.87],seg,point(0.548,0.44,0.096));
    pb.add('chrome',cyl(0.044,0.067,1.087,7).rotateX(pi/2),point(0.794,-3.356));
  }
  const binder = V(1.053,0,1.938);
  couplers(pb,0.878,0,binder.z,1.15, seg);
  const {py,pylon} = cablePylon(pb,0.801,-3.295, seg);
  const fan = radial(() => blade(0.174,0.708,0.307,0.052,1.17,0.413,hi?3:1),blades);
  const spinner = lathe(prof([[0.202,2.208],[0.237,2.436],[0.111,2.751],[0.05,3.051],[0,3.119]]),seg,0);
  const flaps: EngineGeo['flaps'] = [];
  const jet = roundNozzle(pb,0.584,rear,L,seg,hi);
  fr.done(); ht.done();
  return { parts:pb.build(),breakParts:pb.buildBreaks(),fan,spinner,fanZ:2.244,fanSpin:0.52,fanMat:'copper',openRotor:true,
    ...jet, binder, flaps, R,L,pylon,top:py,frontZ:4.5,hard:{
      nozzle:{ z:rear,r0:0.615,r1:0.686,tipZ:-L*0.585,open:0.822 },
      mouth:{ z:rim,r:0.854,ri:0.71 },spikeZ:3.119,
      body:{ zA:-3.141,zB:-1.437,r:0.759 },spine:{ zA:-0.766,zB:1.01,y:1.438 },
      tail:{ z:-3.195,y:0.801 },sideMax:1.482,bottomMax:1.107,
    } };
}

/** 3A-5i: the two revolved hull parts of `gyre` (Nautil), in the order `gyre` adds them, with everything its `hullTurns.add` call takes: the bucket, the rows as the old
 *  `lathe(prof(...))` took them (`[r, z, hard?]`) and the paint mode. `dark` (mode 0) is the pressure shaft with the intake lip; its `hard` row `[0.738, nose, 1]` is the crease of
 *  the lip. `hull` (mode 1, the default of `lathe`, so passed explicitly) is the front casing. One definition for `gyre` and for the unit test. */
export const gyreHullParts = (L: number): { key: MatKey; rows: ReturnType<typeof prof>; mode: number }[] => {
  const rear = -L / 2, nose = L / 2;
  return [
    { key: 'dark', mode: 0, rows: prof([[0.64,rear],[0.77,-3.02],[0.85,-2.71],[0.83,-1.56],
      [0.53,-1.29],[0.43,-0.75],[0.44,0.92],[0.64,1.43],[0.97,2.035],[0.97,3.12],
      [0.84,nose],[0.738,nose,1],[0.75,2.722],[0,2.721]]) },
    { key: 'hull', mode: 1, rows: prof([[0.681,-3.255],[0.902,-2.676],[0.883,-1.536],[0.752,-1.44]]) },
  ];
};

/** 3A-5j: one of the four swept vanes of `gyre` (Nautil), `i` = 0..3: the start angle `a` and `span` of its partial turn (`phi` from +y towards +x), and its two parts in the order
 *  `gyre` adds them (the swept shell, then the short inner band), each with the rows as the old `lathe(prof(...))` took them and the paint mode (0 and 3 alternate with the vane).
 *  One definition for `gyre` and for the unit test. */
export const gyreVane = (i: number): { a: number; span: number; parts: { rows: ReturnType<typeof prof>; mode: number }[] } => ({
  a: i * Math.PI / 2 - 0.698, span: 1.396,
  parts: [
    { rows: prof([[0.703,1.497],[1.033,2.068],[1.092,2.947],[1.048,3.106],[0.963,3.153]]), mode: i % 2 ? 0 : 3 },
    { rows: prof([[1.063,2.511],[1.082,2.669]]), mode: i % 2 ? 3 : 0 },
  ],
});

// Twin tidal drives. The intake, narrow pressure shaft and exhaust bell stay
// axial. A detachable bank of heat exchangers hangs beside the exposed shaft.
function gyre({ L, R, blades }: EngineSpec, seg: number): EngineGeo {
  const pb = new PartBuilder(), hi = seg >= 24, ultra = seg >= 40, fr = flanges(pb, seg), ht = hullTurns(pb, seg);
  const rear = -L / 2, nose = L / 2, n = hi ? 12 : 7;
  const shaft = (r: number, len: number) => cyl(r,r,len,n).rotateX(pi/2);
  // 3A-5i: the two hull parts on the forge. Below 24 the old `lathe` calls at the same place (`dark` mode 0, `hull` mode 1 = the default of `lathe`; both from `gyreHullParts`),
  // from 24 rounded corners with the lip crease kept sharp (`hullPieces`). The four vanes below followed in 3A-5j (lean rounding on Hoch, their full rounding did not fit the budget).
  for (const q of gyreHullParts(L)) ht.add(q.key, q.rows, seg, q.mode);
  for (const z of [-3.053,-2.843,-1.487,1.422,1.522,1.758,2.061,3.174]) {
    const r = z < -3 ? 0.81 : z < 0 ? 0.898 : z < 1.6 ? 0.741 : z < 2 ? 0.901 : 0.989;
    fr.add(z === 1.522 ? 'copper' : 'steel',r,z,0.089,seg);
  }
  // Four swept vanes around the axial fan, each cut back to show the stator.
  // 3A-5j: the vanes on the forge too, from `gyreVane` (below 24 the old partial lathe calls at the same place in the same order, from 24 the lean rounding: one chamfer step, no guard rows,
  // because the full rounding would put Nautil over its Hoch budget; from 40 the full one). Paint modes 0 and 3 give the buckets `hull:0` and `hull:3`.
  for (let i=0; i<4; i++) {
    const { a, span, parts } = gyreVane(i);
    for (const q of parts) ht.add('hull', q.rows, hi?12:6, q.mode, a, span, true);
    const seam = a+span+0.087;
    lineBox(pb,'steel',[0.107,0.123,1.13],seg,socket(seam,0.994,2.554),{ r: 0.01 });
    lineBox(pb,'glow',[0.045,0.023,0.659],seg,socket(seam,1.062,2.716));
    if (hi) for (let k=0;k<5;k++) lineBox(pb,'dark',[0.142,0.061,0.276],seg,socket(a+0.315+k*0.198,1.031,2.269),{ r: 0.006 });
  }
  pb.add('chrome',lathe(prof([[0.975,3.116],[0.97,3.226],[0.859,3.391],[0.774,3.388],[0.748,3.282]]),seg,0));
  pb.add('glow',torus(0.756,0.026,5,seg),M4.t(0,0,3.213));
  if (hi) pb.add('steel',boltRing(0.84,18,0.024,0.015),M4.t(0,0,3.396));
  for (let j = 0; j < 10; j++) {
    const z = -1.25 + j*0.276;
    fr.add(j%3===1?'copper':'steel',0.586,z,0.093,hi?20:12);
    if (hi) fr.add('glow',0.488,z+0.087,0.031,16);
  }
  for (const s of sides) {
    // Longeron, suspended pressure canisters and the flexible cooling circuit.
    for (const v of [-1,1]) {
      const at = (z: number) => M4.t(s*0.466,v*0.473,z);
      pb.add('steel',shaft(0.118,3.58),at(-0.047));
      pb.add('copper',shaft(0.129,1.723),at(-0.131));
      for (const z of [-1.227,0.943]) pb.add('chrome',shaft(0.157,0.124),at(z));
      lineTube(pb,'rubber',[V(s*0.71,v*0.417,1.876),V(s*1.119,v*0.471,1.428),
        V(s*1.289,v*0.413,0.584),V(s*1.127,v*0.406,-0.412),V(s*1.294,v*0.289,-1.15),V(s*0.742,v*0.3,-1.92)],0.082,ultra?32:hi?20:9,n,seg);
      lineTube(pb,'copper',[V(s*0.483,v*0.539,-2.571),V(s*0.721,v*0.661,-1.379),
        V(s*0.565,v*0.866,-0.392),V(s*0.472,v*0.706,1.098),V(s*0.41,v*0.721,1.895)],0.054,hi?20:8,hi?8:5,seg);
      if (hi) for (const z of [-1.17,0.54,1.382]) {
        const x = z<1 ? 1.27 : 1.132;
        pb.add('chrome',shaft(0.104,0.117),M4.t(s*x,v*(z<0 ? 0.291 : z>1 ? 0.477 : 0.412),z));
      }
    }
    pb.brk(s < 0 ? 'cooler-' : 'cooler+', () => {
      lineBox(pb,'steel',[0.56,0.142,2.69],seg,M4.t(s*0.746,-0.46,0),{ r: 0.011 });
      for (let j=0;j<4;j++) {
        const z = -0.983 + 0.634*j;
        const joint = (h: number) => M4.trs(s*(0.805+0.29*h),h,z,0,0,-s*0.282);
        pb.add('dark',cyl(0.213,0.247,0.731,n),joint(-0.101));
        pb.add('steel',cyl(0.13,0.13,0.608,n),joint(0.22));
        pb.add('hull',cyl(0.214,0.226,0.181,n),joint(0.538),SEC);
        pb.add('copper',cyl(0.167,0.214,0.099,n),joint(0.689));
        if (hi) {
          for (let k=0;k<6;k++) pb.add(k===4?'copper':'steel',cyl(0.241,0.245,0.036,n),joint(-0.372+k*0.101));
          pb.add('chrome',cyl(0.09,0.121,0.081,n),joint(0.776));
          lineTube(pb,'rubber',[V(s*1.023,0.774,z),V(s*0.86,0.919,z+0.092),V(s*0.49,0.613,z+0.106)],0.041,8,6,seg);
        }
        if (ultra) for (let k=0;k<6;k++) pb.add('chrome',cyl(0.014,0.02,0.035,6),joint(0.621).multiply(M4.t(0.182*Math.cos(k*pi/3),0,0.182*Math.sin(k*pi/3))));
      }
      pb.add('hull',fin([[-1.45,-0.341],[1.116,-0.353],[1.359,-0.472],[-0.872,-0.629],[-1.477,-0.574]],0.115),M4.t(s*1.051,0,0));
    });
    pb.add('hull',fin([[-3.421,1.037],[-2.891,1.028],[-1.361,0.386],[-2.95,0.223]],0.082),M4.trs(s*0.591,0,0,0,0,-s*0.392),SEC);
    pb.add('dark',fin([[-2.341,-0.324],[-1.382,-0.397],[1.681,-0.539],[1.307,-1.018],[-1.472,-1.617],[-2.044,-1.617]],0.12),M4.trs(s*0.391,0,0,0,0,s*0.141));
    pb.add('hull',fin([[-2.06,-1.228],[1.289,-0.82],[0.94,-1.079],[-1.517,-1.636],[-2.071,-1.639]],0.15),M4.trs(s*0.391,0,0,0,0,s*0.141));
    lineBox(pb,'glow',[0.058,0.029,0.554],seg,M4.t(s*0.615,-1.539,-1.778));
  }
  const binder = V(1.148,0.064,2.036);
  couplers(pb,1.027,0.064,2.036,0.94, seg);
  const { pylon, py } = cablePylon(pb,0.878,-2.347, seg);
  const flaps: EngineGeo['flaps'] = [];
  const fan = radial(() => blade(0.178,0.745,0.341,0.034,1.05,0.56,hi?3:1),blades);
  const spinner = lathe(prof([[0.181,2.781],[0.234,3.082],[0.212,3.228],[0.097,3.401],[0,3.412]]),seg,0);
  const jet = roundNozzle(pb,0.647,rear,L,seg,hi);
  fr.done(); ht.done();
  return { parts:pb.build(), breakParts:pb.buildBreaks(), fan, spinner, fanZ:2.943, fanSpin:0.72, openRotor:true,
    ...jet, binder, flaps, R, L, pylon, top:py, frontZ:3.412, hard:{
      nozzle:{z:rear,r0:0.669,r1:0.762,tipZ:-L*0.585,open:0.895}, mouth:{z:nose,r:0.937,ri:0.796}, spikeZ:3.412,
      body:{zA:-2.686,zB:-1.493,r:0.881}, spine:{zA:-0.92,zB:1.196,y:0.739},
      tail:{z:-2.849,y:0.829},sideMax:1.368,bottomMax:1.631,
    } };
}

export const foundryEngines = { cryofan, triad, gyre };
export const foundryExtents: Record<keyof typeof foundryEngines, (s: EngineSpec) => EngineExtent> = {
  cryofan: ({ L }) => ({ coll: 1.434, side: 1.683, bottom: 1.383, top: 1.28, halfL: L/2 }),
  triad: ({ L }) => ({ coll: 1.261, side: 1.49, bottom: 1.107, top: 1.511, halfL: L/2 }),
  gyre: ({ L }) => ({ coll: 1.291, side: 1.418, bottom: 1.714, top: 1.01, halfL: L/2 }),
};