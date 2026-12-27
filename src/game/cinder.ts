// Cinder CX-32: the CODEX viewer's axial engine, in native race coordinates.
// The old forward axis was -X. Keep the station spacing, with z = -x - 2.89.
import * as THREE from 'three';
import { Stock, forgeLevel, weave } from './forge';
import { PartBuilder, M4, cyl, foil, lathe, prof, radial, rbox, torus, tube } from './podKit';
import { cablePylon, roundNozzle } from './podEngineKit';
import type { EngineGeo, EngineExtent, EngineSpec } from './podParts';
import { CINDER_RING, ringBay } from './podRings';

const TAU = 2 * Math.PI, HALF = Math.PI / 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const at = (a: number, r: number, z: number) => M4.trs(Math.sin(a)*r, Math.cos(a)*r, z, 0, 0, -a);

// Sample the original twisted airfoil more sparsely at distance, not fewer vanes.
function compressorBlade(seg: number) {
  const lv = forgeLevel();
  if (lv) { // a solid airfoil from „Ultra“ on: round nose, thin tail, slimmer towards the tip
    const st = new Stock(), nr = lv === 2 ? 14 : 9, nc = lv === 2 ? 8 : 5;
    weave(st, 2*nc, nr, (i, j, k) => {
      const u = j/nr, r = 0.215 + 0.79*u, v = i <= nc ? i/nc : 2 - i/nc, side = i < nc ? 1 : -1;
      const a = 0.42*u*u + (0.27 - 0.075*u)*v + side*(0.011 - 0.006*u)*Math.pow(4*v*(1-v), 0.45)/r, z = 0.04*Math.sin(Math.PI*v) - 0.176*v - 0.088*u*u;
      k.x = r*Math.sin(a); k.y = r*Math.cos(a); k.z = z; k.s = v*0.29; k.t = u*0.82; k.edge = v < 0.02 || v > 0.98 ? 1 : 0;
    }, { wrap: true });
    return st.build();
  }
  const radialSteps = seg >= 40 ? 11 : seg >= 24 ? 5 : 2;
  const chordSteps = seg >= 40 ? 4 : 1;
  const xyz: number[] = [], uv: number[] = [], faces: number[] = [];
  for (let i = 0; i <= radialSteps; i++) {
    const u = i/radialSteps, r = 0.215 + 0.79*u;
    for (let j = 0; j <= chordSteps; j++) {
      const v = j/chordSteps, a = 0.42*u*u + (0.27 - 0.075*u)*v;
      const z = 0.04*Math.sin(Math.PI*v) - 0.176*v - 0.088*u*u;
      xyz.push(r*Math.sin(a), r*Math.cos(a), z);
      uv.push(v*0.12, u*0.34);
      if (i === radialSteps || j === chordSteps) continue;
      const k = i*(chordSteps+1)+j, next = k+chordSteps+1;
      faces.push(k,k+1,next, next,k+1,next+1);
    }
  }
  const blade = new THREE.BufferGeometry();
  blade.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  blade.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  blade.setIndex(faces); blade.computeVertexNormals();
  return blade;
}

function intake(pb: PartBuilder, seg: number) {
  const hi = seg >= 24, ultra = seg >= 40, n = ultra ? 96 : seg;
  // The casing falls back under the ring: that is the bay of the brake flaps.
  pb.add('dark',lathe(prof([[1.064,1.31],[1.19,1.485],[CINDER_RING.floor,1.51],[CINDER_RING.floor,2.55],[1.246,2.585],[1.227,3.05],
    [1.168,3.172,1],[1.05,3.172,1],[1.016,3.06],[1.027,2.701,1],[0,2.701]]),n,0));
  pb.add('chrome',lathe(prof([[1.173,3.113],[1.128,3.182],[1.099,3.214,1],
    [1.041,3.207],[1.008,3.14],[1.012,2.915]]),n,0));
  pb.add('glow',torus(1.008,0.018,4,n),M4.t(0,0,3.162));
  pb.add('glow',torus(0.575,0.059,4,n),M4.t(0,0,2.717));
  pb.add('steel',lathe(prof([[1.202,2.602],[1.302,2.632],[1.302,2.681],[1.213,2.711]]),n,0));
  for (let i=0; i<12; i++) {
    const a = i*TAU/12, start = a-0.254, steps = ultra ? 8 : hi ? 4 : 2;
    pb.add('hull',lathe(prof([[1.198,2.735],[1.307,2.788],[1.212,3.166],[1.139,3.188]]),steps,0,start,0.508));
    // Panels between the fences: on the outer flank they are the flaps, on the inner one they stay (podFlaps.ts knows the side).
    if (i%3 === 0) pb.add('hull',lathe(prof([[1.113,1.407],[1.29,1.681],[1.311,2.582],[1.211,2.616]]), steps,1,a-0.26,0.52));
    if (ultra) for (const da of [-0.175,0.175]) {
      pb.add('dark',cyl(0.024,0.031,0.052,6),at(a+da,1.28,2.837));
      if (i%3 === 0) pb.add('steel',cyl(0.025,0.034,0.042,6),at(a+da,1.294,1.779));
      pb.add('dark',cyl(0.013,0.018,0.024,6).rotateX(HALF),at(a+da,1.079,3.212));
    }
  }
  ringBay(pb,CINDER_RING,seg);
  // Tapered fences above and below the inlet.
  for (const a of [0,Math.PI]) {
    const root = at(a,0,0);
    pb.add('steel',foil([[3.60,1.073],[2.68,1.226],[1.56,1.21],[1.78,1.465],[2.78,1.465],[3.47,1.227]],0.18)
      .rotateY(-HALF),root);
    pb.add('hull',foil([[3.57,1.17],[2.69,1.444],[1.56,1.443],[1.42,1.73],[1.67,1.761],[3.38,1.325]],0.116)
      .rotateY(-HALF),root);
    if (hi) {
      pb.add('dark',rbox(0.288,0.111,1.142),at(a,1.317,2.225));
      for (const sign of [-1,1]) pb.add('chrome',rbox(0.053,0.051,0.865).translate(sign*0.122,0,0),at(a,1.372,2.411));
    }
  }
}

/** station of the binder coils on both flanks; their housing reaches 0.434 m further forward */
const COUPLER = CINDER_RING.z0 - 0.45;
function gearbox(pb: PartBuilder, seg: number) {
  const hi = seg >= 24, ultra = seg >= 40, n = ultra ? 64 : seg;
  pb.add('dark',lathe(prof([[0.916,-1.5],[0.84,-0.783],[0.865,0.96],[1.082,1.14],[1.17,1.463]]),n,0));
  for (const [r,z] of [[1.137,1.338],[1.063,1.05],[0.981,0.286],[0.986,-0.33]]) {
    pb.add('steel',lathe(prof([[r-0.155,z-0.069],[r,z-0.037],[r,z+0.037],[r-0.155,z+0.064]]),n,0));
  }
  if (hi) for (let j=0; j<6; j++) {
    const z = 0.415 + 0.069*j;
    pb.add(j===3 ? 'copper':'steel',lathe(prof([[0.861,z],[0.95,z,1],[0.95,z+0.032],[0.861,z+0.032]]),n,0));
  }
  const count = ultra ? 32 : hi ? 16 : 8;
  for (let i=0; i<count; i++) {
    const a = TAU*(i+0.5)/count, r = i%4 === 1 ? 1.067 : 1.018;
    const frame = at(a,0,0);
    if (ultra) {
      pb.add(i%3 ? 'steel':'copper', tube([V(0,1.032,1.193),V(0,r,0.961),V(-0.014,r,0.69),
        V(-0.054,r,0.34),V(-0.054,r,-0.22),V(-0.054,0.85,-0.41)],i%4===1?0.042:0.026,15,7),frame);
      pb.add('chrome',cyl(0.049,0.049,0.073,8).rotateX(HALF).translate(-0.042,r,0.55),frame);
    } else pb.add(i%3 ? 'steel':'copper',rbox(0.085,0.067,1.773),at(a,r,0.431));
  }
  for (let i=0; i<8; i++) {
    const a = (i+0.5)*TAU/8;
    pb.add('dark',rbox(0.171,0.182,1.733,0),at(a,1.042,0.371));
    pb.add('steel',rbox(0.149,0.051,1.321),at(a,1.151,0.554));
    pb.add('glow',rbox(0.032,0.027,0.24),at(a,1.18,0.38));
  }
  for (const s of [-1,1]) {
    const frame = at(s*HALF,0,0);
    pb.brk(s<0?'ram-':'ram+',()=>{
      pb.add('dark',rbox(0.361,0.221,0.984,hi?0.024:0),at(s*HALF,1.143,0.507));
      pb.add('chrome',cyl(0.087,0.087,1.77,hi?14:7).rotateX(HALF),at(s*HALF,1.258,0.388));
      for (const z of [1.117,0.135,-0.347]) {
        pb.add('steel',cyl(0.138,0.138,0.216,hi?12:6).rotateX(HALF),at(s*HALF,1.258,z));
        pb.add('copper',cyl(0.144,0.144,0.029,hi?12:6).rotateX(HALF),at(s*HALF,1.258,z+0.087));
      }
      pb.add('copper',tube([V(0,1.04,1.292),V(0.252,1.276,0.9),V(0.19,1.223,-0.08),V(0,0.955,-0.411)],
        0.036,ultra?22:6,hi?7:4),frame);
    });
    const axis = M4.trs(s*1.033,0.2,COUPLER,0,s*HALF); // it ends behind the Segmentring: the flap above it swings free
    pb.add('steel',lathe(prof([[0.39,0],[0.434,0.157],[0.351,0.25],[0.225,0.428]]),n,0),axis);
    pb.add('glow',lathe(prof([[0.287,0.275],[0.197,0.465],[0,0.468]]),n,0),axis);
    if (hi) for (let i=0; i<3; i++) pb.add('copper',torus(0.224+i*0.041,0.023,4,n),
      axis.clone().multiply(M4.t(0,0,0.421-i*0.078)));
  }
}

// Two enamel digits follow the curved aft panels, so no separate material or decal draw.
function raceNumber(pb: PartBuilder, s: number) {
  const stroke = (x: number,y: number,w: number,h: number) => {
    const start = -0.82 - (x-0.5)*s*0.656, end = start-w*s*0.656;
    const r = (z: number) => 1.143+0.067*(z+1.25);
    const z = Math.min(start,end), zz = Math.max(start,end);
    const a = HALF+(y-0.5)*0.402;
    pb.add('hull',lathe(prof([[r(z),z],[r(zz),zz]]), Math.ceil(h*8),3,s>0?a:-a-h*0.402,h*0.402));
  };
  for (const x of [0,0.544]) for (const y of [0,0.418,0.836]) stroke(x,y,0.453,0.164);
  stroke(0.321,0.164,0.132,0.254); stroke(0.321,0.582,0.132,0.254);
  stroke(0.865,0.164,0.132,0.254); stroke(0.544,0.582,0.132,0.254);
}

function tail(pb: PartBuilder, seg: number, rear: number) {
  const hi = seg >= 24, ultra = seg >= 40, n = ultra ? 72 : seg;
  pb.add('dark',lathe(prof([[0.709,rear],[0.969,-2.283],[0.936,-1.711],[1.039,-1.302],[1.122,-0.515],[1.032,-0.308]]),n,0));
  for (let i=0; i<8; i++) {
    const a = i*TAU/8, da = i%2 ? 0.338:0.377, steps = ultra ? 10 : hi ? 5 : 3;
    pb.add('hull',lathe(prof([[1.011,-1.68],[1.135,-1.25],[1.199,-0.38],[1.074,-0.343]]),steps,i%2?3:0,a-da,da*2));
    pb.add(i%2?'dark':'steel',lathe(prof([[1.129,-1.465],[1.154,-1.287]]),steps,0,a-da,da*2));
    if (i%2 && hi) {
      pb.add('dark',rbox(0.424,0.055,0.644).rotateX(-0.07),at(a,1.161,-0.823));
      for (let j=0; j<7; j++) pb.add('steel',rbox(0.392,0.084,0.032).rotateX(0.519),at(a,1.206+j*0.006,-1.062+j*0.081));
    }
  }
  if (hi) for (const s of [-1,1]) raceNumber(pb,s);
  for (const degrees of [-19,19,161,199]) {
    const frame = at(degrees*Math.PI/180,0,0);
    pb.add('dark',foil([[-0.44,1.072],[-1.36,1.079],[-2.11,1.359],[-1.589,1.424]],0.108).rotateY(-HALF),frame);
    pb.add('hull',foil([[-0.02,1.13],[-1.596,1.356],[-2.347,1.336],[-1.997,1.662],[-1.601,1.637]],0.073).rotateY(-HALF),frame);
  }
  pb.add('steel',lathe(prof([[0.87,-2.389],[0.991,-2.34],[1.002,-2.257],[0.948,-2.201]]),n,0));
  pb.add('glow',torus(0.957,0.035,5,n),M4.t(0,0,-2.142));
  for (let i=0; i<24; i++) {
    const a = TAU*i/24;
    pb.add(i%3?'steel':'chrome',lathe(prof([[0.742,rear],[0.921,-2.434],[0.841,-2.412]]),ultra?4:1,0,a,0.237));
    if (hi) pb.add('dark',rbox(0.05,0.031,0.648).rotateX(-0.235),at(a+0.118,0.868,-2.798));
  }
}

export function axial({ L, R, blades }: EngineSpec, seg: number): EngineGeo {
  const pb = new PartBuilder(), rear = -L/2;
  intake(pb,seg); gearbox(pb,seg); tail(pb,seg,rear);
  const { py,pylon } = cablePylon(pb,1.16,-1.37);
  const fan = radial(()=>compressorBlade(seg),blades);
  const spinner = lathe(prof([[0.322,2.87],[0.355,3.025],[0.331,3.065,1],[0.272,3.124,1],
    [0.215,3.206],[0.113,3.33],[0.053,3.363],[0,3.367]]),seg>=40?72:seg,0);
  return {
    ...roundNozzle(pb,0.704,rear,L,seg,seg>=24), parts:pb.build(), breakParts:pb.buildBreaks(),
    spinner,fan,fanZ:3.026,fanMat:'steel',fanSpin:0.76,openRotor:true,flaps:[],
    binder:V(1.501,0.2,COUPLER), pylon,top:py,R,L,frontZ:3.6,
    hard:{ nozzle:{z:rear,r0:0.742,r1:0.812,tipZ:rear-0.554,open:1.042}, mouth:{z:3.19,r:1.214,ri:1.008},
      spikeZ:3.367,body:{zA:-0.374,zB:1.26,r:1.085},spine:{zA:1.47,zB:2.652,y:1.328},
      tail:{z:-1.005,y:1.167},sideMax:1.492,bottomMax:1.779 },
  };
}

export function axialExtent(): EngineExtent {
  return { coll:1.419, side:1.531, bottom:1.78, top:1.414, halfL:3.6 };
}