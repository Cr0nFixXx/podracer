// VORTEX-09 from the viewer, converted to the game's material buckets and race envelope.
import * as THREE from 'three';
import { PartBuilder, M4, cyl, foil, lathe, prof, radial, torus, tube } from './podKit';
import { cablePylon, couplers, roundNozzle, sideFlap } from './podEngineKit';
import type { EngineGeo, EngineExtent, EngineSpec } from './podParts';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2, HALF = Math.PI / 2, sides = [-1, 1];
const SEC: [number, number, number] = [0, 0, 3];
const at = (r: number, a: number, z: number) => M4.trs(r*Math.sin(a), r*Math.cos(a), z, 0, 0, -a);
const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);

// A swept compressor blade. Keep the same camber and leading edge as the viewer;
// decimate the radial grid rather than changing blade count at a LOD transition.
function vane(n: number) {
  const rows = n >= 40 ? 12 : n >= 24 ? 5 : 2, cols = n >= 40 ? 4 : 1;
  const pos = [], uv = [], idx = [];
  for (let j=0; j<=rows; j++) {
    const t = j/rows, r = 0.275 + t*0.772;
    for (let i=0; i<=cols; i++) {
      const u = i/cols, a = 0.32*t*t + 0.08*t + 0.235*u;
      pos.push(r*Math.cos(a), r*Math.sin(a), 0.104*u + 0.037*Math.sin(t*Math.PI) - 0.046*t);
      uv.push(u*0.11,t*0.32);
      if (i < cols && j < rows) {
        const base = j*(cols+1)+i, next = base+cols+1;
        idx.push(base,next,base+1, base+1,next,next+1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// The registration is flush enamel on both curved cheeks, not a number plate.
function stencil(pb: PartBuilder) {
  for (const s of sides) {
    const stroke = (x: number, y: number, w: number, h: number) => {
      const a = 1.025 + y*0.57;
      const z = (u: number) => 1.074 + (0.5-u)*1.14*s;
      pb.add('dark', lathe(prof([[1.345,Math.min(z(x),z(x+w))],[1.345,Math.max(z(x),z(x+w))]]),
        Math.ceil(h*7),0,s > 0 ? a : -a-h*0.57,h*0.57));
    };
    for (const x of [0,0.55]) {
      stroke(x,0,0.45,0.15); stroke(x,0.85,0.45,0.15);
      stroke(x,0.15,0.118,x===0 ? 0.7 : 0.28); stroke(x+0.332,0.15,0.118,0.7);
    }
    stroke(0.55,0.43,0.332,0.149);
    stroke(0,1.086,1,0.031);
  }
}

export function vortex({ L, R, blades }: EngineSpec, seg: number): EngineGeo {
  const pb = new PartBuilder(), hi = seg >= 24, ultra = seg >= 40;
  const rear = -L/2, round = ultra ? 72 : seg;
  // Recessed stator with three amber tracks, scalloped steel rim and dog clamps.
  pb.add('dark',lathe(prof([[0.72,rear],[0.94,-2.05],[0.98,-1.61],[0.91,-0.74],
    [1.121,-0.12],[1.26,0.44],[1.284,2.62],[1.29,2.87,1],[1.073,2.87,1],
    [1.037,2.77],[1.044,2.088,1],[0,2.088]]),round,0));
  for (const [r,z] of [[0.482,2.106],[0.886,2.111],[1.043,2.64]]) {
    pb.add('glow',torus(r,0.029,ultra?8:4,round),M4.t(0,0,z));
  }
  pb.add('chrome',lathe(prof([[1.16,2.689],[1.196,2.824],[1.183,2.906],[1.124,2.916,1],
    [1.066,2.869],[1.058,2.79]]),round,0));
  for (let i=0; i<12; i++) {
    const a = TAU*i/12;
    pb.add(i%3 ? 'steel' : 'chrome',lathe(prof([[1.278,2.703],[1.321,2.763],[1.312,2.831],
      [1.249,2.925],[1.208,2.914],[1.191,2.86]]),Math.ceil(round/12),0,a+0.012,TAU/12-0.024));
    if (hi) for (const da of [0.072,0.449]) pb.add('dark',cyl(0.021,0.029,0.026,6).rotateX(HALF),at(1.235,a+da,2.923));
    if (i%3===0) {
      pb.add('dark',box(0.172,0.087,0.426),at(1.335,a,2.568));
      pb.add('glow',box(0.096,0.014,0.057),at(1.379,a,2.691));
    }
  }
  // Eight covers, a continuous dark pinstripe and an access vent in the top panel.
  for (let i=0;i<8;i++) {
    const a=i*TAU/8-TAU/16+0.011, span=TAU/8-0.022, n=Math.ceil(round/8);
    pb.add('hull',lathe(prof([[1.262,1.935],[1.337,1.987],[1.36,2.128],[1.344,2.619],[1.297,2.725]]),n,3,a,span));
    pb.add('dark',lathe(prof([[1.366,2.164],[1.362,2.218]]),n,0,a,span));
    if (ultra) for (const d of [0.05,span-0.05]) for (const z of [2.086,2.531]) {
      pb.add('steel',cyl(0.024,0.029,0.035,6),at(z>2.2?1.348:1.357,a+d,z));
    }
  }
  for (let i=0;i<6;i++) {
    const a=i*TAU/6+0.286, n=ultra ? 20 : hi ? 10 : 5;
    pb.add('hull',lathe(prof([[1.134,0.019],[1.266,0.233],[1.329,0.481],[1.329,1.834],[1.282,1.971]]),n,
      i===5 ? 3 : 1,a,TAU/6-0.034));
    if (hi) {
      for (const z of [0.578,1.68]) pb.add('steel',box(0.122,0.052,0.057),at(1.328,a-0.016,z));
      pb.add('copper',cyl(0.026,0.026,1.414,6).rotateX(HALF),at(1.315,a-0.016,1.154));
    }
  }
  if (hi) stencil(pb);
  pb.add('dark',box(0.551,0.092,0.734),M4.t(0,1.334,1.094));
  for (let i=0; i<7; i++) pb.add('steel',box(0.49,0.086,0.046).rotateX(0.39),M4.t(0,1.381,0.787+0.1*i));
  // Exposed annular heat exchanger and externally replaceable feed harnesses.
  for (const [r,z] of [[1.22,0.12],[1.134,-0.17],[1.05,-0.829],[1.049,-1.526],[0.936,-2.204]]) {
    pb.add('steel',lathe(prof([[r-0.135,z-0.056],[r,z-0.037,1],[r,z+0.037,1],[r-0.135,z+0.056]]),round,0));
  }
  pb.add('glow',torus(0.996,0.027,4,round),M4.t(0,0,-1.394));
  if (hi) for(let j=0;j<6;j++) pb.add(j===4?'copper':'dark',torus(1.035-j*0.017,0.035,5,round),M4.t(0,0,-0.28-0.082*j));
  for (let i=0;i<(hi?24:12);i++) {
    const a=TAU*i/(hi?24:12);
    pb.add(i%3?'steel':'copper',box(0.079,0.092,0.37),at(0.997,a,-1.15));
    if (ultra) pb.add('chrome',cyl(0.042,0.052,0.43,8).rotateX(HALF),at(1.072,a,-0.503));
  }
  for (const s of sides) {
    const pivot = s*R*1.08;
    // The swept brake leaf is wider than the exposed core: a fork spans the gap.
    for (const y of [-0.605,-0.103]) {
      pb.add('dark',box(0.746,0.104,0.181),M4.t(pivot-s*0.348,y,-0.787));
      pb.add('chrome',cyl(0.068,0.068,0.141,hi?12:6),M4.t(pivot,y,-0.787));
    }
    pb.brk(s<0?'feed-':'feed+',()=>{
      for (const j of [-1,0,1]) {
        const y=0.171+j*0.137;
        pb.add(j===1?'chrome':'copper',tube([V(s*1.221,y,0.63),V(s*1.364,y,0.369),V(s*1.348,y,0.135),
          V(s*1.184,y+0.284,-0.602),V(s*1.072,y+0.272,-1.368),V(s*0.891,y,-1.865)],j===0?0.059:0.041,ultra?30:hi?12:5,ultra?10:5));
      }
      for (const [x,y,z] of [[1.354,0.18,0.217],[1.127,0.45,-0.94]]) {
        pb.add('steel',box(0.134,0.472,0.068),M4.t(x*s,y,z));
        if (hi) for (const dy of [-0.162,0.162]) pb.add('dark',cyl(0.026,0.026,0.034,6).rotateZ(HALF),M4.t(s*(x+0.069),y+dy,z));
      }
    });
    pb.add('chrome',tube([V(s*0.188,1.262,0.378),V(s*0.188,1.404,0.128),V(s*0.181,1.32,-0.31),V(s*0.175,1.013,-1.65)],0.056,ultra?26:7,hi?8:5));
    if (hi) pb.add('copper',tube([V(s*1.072,-0.73,0.65),V(s*1.162,-0.637,0.158),V(s*0.967,-0.711,-0.747),V(s*0.709,-0.532,-1.855)],0.054,ultra?25:12,6));
  }
  pb.add('hull',foil([[-1.459,0.93],[-1.562,1.228],[-0.158,1.452],[0.369,1.262]],0.123).rotateY(-HALF),undefined,SEC);
  pb.add('hull',lathe(prof([[0.94,-2.229],[1.054,-2.121],[1.054,-1.781],[0.986,-1.69]]),round,3));
  for (let i=0;i<12;i++) {
    const a=i*TAU/12;
    pb.add('steel',lathe(prof([[0.715,rear],[0.764,-2.978],[0.97,-2.291],[0.953,-2.239]]),ultra?6:2,0,a+0.014,TAU/12-0.028));
    pb.add('dark',box(0.131,0.068,0.312),at(1.053,a,-1.954));
    pb.add('glow',box(0.057,0.015,0.237),at(1.092,a,-1.961));
  }
  const binder=V(1.532,-0.259,1.379);
  couplers(pb,1.289,binder.y,binder.z,1.67);
  const {py,pylon}=cablePylon(pb,1.04,-1.895);
  const fan = radial(()=>vane(seg),blades);
  const spinner=lathe(prof([[0.31,2.224],[0.387,2.324,1],[0.376,2.484,1],[0.308,2.548,1],
    [0.299,2.68],[0.179,2.92],[0.051,3.096],[0,3.102]]),round,0);
  return { ...roundNozzle(pb,0.716,rear,L,seg,hi), parts:pb.build(), breakParts:pb.buildBreaks(),
    spinner,fan,fanZ:2.375,fanSpin:0.81,fanMat:'steel',openRotor:true,binder,pylon,top:py,R,L,frontZ:3.102,
    flaps:sides.map(s=>sideFlap(0.072,0.96,1.9,V(s*1.297,-0.34,-0.787),-s)),
    hard:{nozzle:{z:rear,r0:0.722,r1:0.798,tipZ:-L*0.585,open:0.991}, mouth:{z:2.896,r:1.31,ri:1.045},spikeZ:3.102,
      body:{zA:-1.567,zB:0.052,r:1.087},spine:{zA:0.247,zB:1.973,y:1.335},tail:{z:-1.964,y:1.043},sideMax:1.496,bottomMax:1.458} };
}

export function vortexExtent({ L }: EngineSpec): EngineExtent {
  return { coll:1.419, side:1.54, bottom:1.458, top:1.385, halfL:L/2 };
}