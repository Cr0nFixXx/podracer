// Two purpose-built drive trains. Geometry stays on the model's own axis, +Z forward.
import * as THREE from 'three';
import { PartBuilder, M4, blade, boltRing, cyl, lathe, loft, prof, radial, rbox, torus, tube } from './podKit';
import { cablePylon, couplers, roundNozzle, sideFlap } from './podEngineKit';
import type { EngineGeo, EngineExtent, EngineSpec } from './podParts';

const HALF = Math.PI / 2, TAU = Math.PI * 2, sides = [-1, 1];
const SEC: [number, number, number] = [0, 0, 3];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const at = (a: number, r: number, z: number) => M4.trs(r*Math.sin(a), r*Math.cos(a), z, 0, 0, -a);
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w,h,d);

/** Press a circular blank into a shield: pull the centre of the leading edge
 * forward but cut the corners back. Adjacent lamellae overlap like roof tiles. */
function scute(z: number, r: number, seg: number, side: number, edge: boolean) {
  const angle = 0.054, span = 2.21;
  const rows = edge ? [[0.27,0.038],[0.34,0.035],[0.394,-0.005]] :
    [[-0.509,-0.21],[-0.286,-0.076],[-0.023,0],[0.303,0.028],[0.396,-0.026],[0.361,-0.16]];
  const shape = lathe(rows.map(([x,y])=>({r:r+y,z:z+x})),seg,edge ? 3 : 1,angle,span);
  const p = shape.attributes.position;
  for (let i=0;i<p.count;i++) {
    const phi = Math.atan2(p.getX(i),p.getY(i));
    const lobe = Math.sin((phi-angle)*Math.PI/span);
    p.setZ(i,p.getZ(i)+0.359*lobe-0.13*Math.sin(2*phi));
    p.setX(i,p.getX(i)*(0.875+0.113*lobe));
  }
  shape.computeVertexNormals();
  return {shape,mount:side<0 ? M4.mirrorX() : undefined};
}

// Khepra: short radial pump. A pair of hooked armoured runners protects the inlet.
function carapace({ L,R,blades }: EngineSpec, seg: number): EngineGeo {
  const pb = new PartBuilder(), hi = seg >= 24, ultra = seg >= 40, n = ultra ? 64 : seg;
  const aft = -L/2;
  pb.add('dark',lathe(prof([[0.793,aft],[0.88,-2.48],[1.059,-2.18],[1.161,-1.99],
    [1.21,-1.191],[1.289,0.12],[1.225,1.13],[1.035,2.086],[0.987,2.461,1],
    [0.87,2.52,1],[0.837,2.254],[0.851,1.677,1],[0,1.677]]),n,0));
  pb.add('glow',torus(0.827,0.052,hi?7:4,n),M4.t(0,0,2.192));
  pb.add('glow',torus(0.603,0.033,4,n),M4.t(0,0,1.746));
  pb.add('chrome',lathe(prof([[1.066,2.012],[1.038,2.317],[0.978,2.521],[0.929,2.585,1],[0.873,2.553,1],[0.85,2.344]]),n,0));
  pb.add('hull',lathe(prof([[0.948,-2.459],[1.156,-2.179],[1.183,-1.826],[1.107,-1.706]]),n,3));
  for (let i=0;i<10;i++) {
    const a=TAU*i/10;
    pb.add('steel',lathe(prof([[0.811,aft],[0.943,-2.584],[1.042,-2.297],[1.029,-2.255]]),ultra?6:3,0,a+0.02,TAU/10-0.04));
    pb.add('dark',box(0.254,0.087,0.336),at(a,1.153,-2.025));
    pb.add('glow',box(0.174,0.013,0.221),at(a,1.204,-2.025));
    if (hi) {
      pb.add('copper',cyl(0.086,0.078,0.458,8).rotateX(HALF),at(a,1.151,-1.56));
      pb.add('steel',cyl(0.102,0.102,0.059,8).rotateX(HALF),at(a,1.155,-1.461));
    }
  }
  const scales = [[-1.271,1.279],[-0.58,1.437],[0.128,1.492],[0.818,1.45],[1.51,1.293]];
  for (const s of sides) {
    for (const [i,[z,r]] of scales.entries()) {
      const plate = scute(z,r,ultra?24:hi?13:6,s,false);
      pb.add('hull',plate.shape,plate.mount);
      if (i===1 || i===4 || hi) {
        const lip = scute(z,r,ultra?24:hi?13:6,s,true);
        pb.add(i===1 || i===4 ? 'hull' : 'steel',lip.shape,lip.mount);
      }
      if (hi) for (let j=0;j<3;j++) {
        const a=s*(1.142+0.114*j), b=at(a,r+0.018,z+0.308+0.03*j);
        pb.add('dark',box(0.082,0.053,0.236),b);
        if(ultra) {
          pb.add('chrome',cyl(0.023,0.025,0.033,6),b.clone().multiply(M4.t(0,0.024,-0.074)));
          pb.add('glow',box(0.037,0.011,0.081),b.clone().multiply(M4.t(0,0.031,0.04)));
        }
      }
    }
    // The runner tapers in both planes and hooks upwards outside the rotating fan.
    const runner = (inlay:boolean) => {
      const g=loft([[-1.27,0.131,-0.839],[-0.63,0.268,-0.892],[0.84,0.313,-0.961],
        [1.859,0.297,-1.029],[2.777,0.217,-0.919],[3.417,0.102,-0.54],[3.7,0.032,-0.202]]
        .map(([z,w,y])=>({z,w:w*(inlay?1.034:1),hT:w*(inlay?0.27:1.09),hB:w*(inlay?0.26:1.23),y,n:3.9})),ultra?20:hi?12:6,inlay?3:0);
      const pos=g.attributes.position;
      for(let i=0;i<pos.count;i++) {
        const z=pos.getZ(i);
        pos.setX(i,pos.getX(i)+s*(0.927-0.087*Math.max(0,z-1.83)**2));
      }
      g.computeVertexNormals(); return g;
    };
    pb.brk(s<0?'guard-':'guard+',()=>{
      pb.add('hull',runner(false)); pb.add('hull',runner(true));
      pb.add('steel',cyl(0.281,0.281,0.2,hi?16:7).rotateZ(HALF),M4.t(s*1.189,-0.909,0.344));
      pb.add('glow',torus(0.186,0.022,4,hi?18:9),M4.trs(s*1.292,-0.909,0.344,0,HALF));
      if (hi) pb.add('copper',tube([V(s*1.218,-0.903,0.52),V(s*1.236,-0.908,1.603),
        V(s*1.111,-0.775,2.511),V(s*0.882,-0.582,3.248)],0.047,ultra?22:9,6));
    });
    pb.add('steel',box(0.382,0.756,0.125),M4.t(1.197*s,0.079,-1.045));
    pb.add('copper',tube([V(s*0.47,-0.989,-1.717),V(s*0.59,-1.217,-0.656),V(s*0.52,-1.221,1.836),V(s*0.34,-0.891,2.19)],0.084,hi?16:6,6));
  }
  pb.add('copper',tube(scales.map(([z,r])=>V(0,r-0.023,z)),0.088,hi?18:6,6));
  if (ultra) {
    pb.add('dark',boltRing(0.953,24,0.028,2.57));
    for (let i=0;i<14;i++) pb.add('chrome',box(0.052,0.073,0.27),at(TAU*i/14,0.851,2.005));
  }
  const binder=V(1.688,-0.06,0.639);
  couplers(pb,1.451,binder.y,binder.z,1.61);
  const {py,pylon}=cablePylon(pb,1.179,-1.96);
  const spinner=lathe(prof([[0.434,1.935],[0.427,2.272],[0.371,2.368,1],[0.258,2.453],[0.126,2.503],[0,2.503]]),n,0);
  const fan=radial(()=>blade(0.321,0.856,0.338,0.069,0.92,0.318,hi?3:1),blades);
  return {...roundNozzle(pb,0.79,aft,L,seg,hi), parts:pb.build(),breakParts:pb.buildBreaks(),
    spinner,fan,fanZ:2.019,fanSpin:0.49,fanMat:'copper',openRotor:true,R,L,binder,pylon,top:py,frontZ:3.731,
    flaps:sides.map(s=>sideFlap(0.1,1.258,1.706,V(s*1.39,0.081,-1.046),-s)),
    hard:{mouth:{z:2.553,r:1.007,ri:0.842},spikeZ:2.503,nozzle:{z:aft,r0:0.811,r1:0.986,tipZ:-L*0.585,open:1.106},
      body:{zA:-1.267,zB:0.312,r:1.336},spine:{zA:-0.816,zB:1.405,y:1.47},tail:{z:-1.935,y:1.136},sideMax:1.56,bottomMax:1.551}};
}

// Helix: a two-start induction cage. The full cross-section turns with the winding;
// the exposed bus bars and broad ceramic insulators share the same pitch and end caps.
function winding(phase: number, length: number, steps: number, conduit: boolean) {
  const pos=[], uv=[], indices=[];
  const section = conduit ? [[-0.033,0.055],[0.033,0.055],[0.033,0.029],[-0.033,0.029]] :
    [[-0.211,0.012],[-0.173,0.044],[0.173,0.044],[0.211,0.012],[0.211,-0.062],[0.145,-0.102],[-0.145,-0.102],[-0.211,-0.062]];
  const cols=section.length;
  for (let j=0;j<=steps;j++) {
    const t=j/steps, z=-1.596+t*length;
    const a=phase+TAU*1.34*t, radius=0.809+0.268*Math.sin(t*Math.PI);
    for (let k=0;k<cols;k++) {
      const [offset,height]=section[k];
      pos.push((radius+height)*Math.sin(a+offset),(radius+height)*Math.cos(a+offset),z);
      uv.push(k/cols,t*3.4);
      if (j<steps) {
        const b=j*cols+k, c=j*cols+(k+1)%cols;
        indices.push(b,b+cols,c, c,b+cols,c+cols);
      }
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(indices); g.computeVertexNormals();
  return g;
}

function induction({L,R,blades}:EngineSpec, seg:number): EngineGeo {
  const pb=new PartBuilder(), hi=seg>=24, ultra=seg>=40, n=ultra?60:seg, aft=-L/2;
  const length=4.379, steps=ultra?120:hi?46:21;
  // The long central spindle remains intact even when a coil breaks away.
  pb.add('dark',lathe(prof([[0.482,aft],[0.782,-3.598],[0.804,-2.844],[0.854,-1.742],
    [0.762,-1.466],[0.396,-1.277],[0.333,-1.145],[0.334,2.371],[0.807,2.686],
    [0.842,2.944],[0.751,3.813],[0.663,4.145,1],[0.589,4.132,1],[0.566,3.393],[0,3.393]]),n,0));
  pb.add('hull',lathe(prof([[0.581,-4.031],[0.858,-3.512],[0.887,-2.867],[0.855,-2.062],[0.936,-1.627],[0.824,-1.462]]),n,1));
  pb.add('chrome',lathe(prof([[0.877,2.811],[0.853,3.081],[0.763,3.612],[0.711,4.109],[0.628,4.238,1],[0.591,4.199],[0.568,4.033]]),n,0));
  pb.add('glow',torus(0.558,0.031,hi?6:4,n),M4.t(0,0,3.985));
  for (const [z,r] of [[-3.581,0.844],[-1.614,0.927],[2.713,0.882],[3.082,0.854]]) {
    pb.add('hull',lathe(prof([[r-0.052,z-0.143],[r+0.053,z-0.061],[r+0.053,z+0.034],[r-0.048,z+0.093]]),n,3));
    if (hi) pb.add('chrome',torus(r,0.032,5,n),M4.t(0,0,z+0.078));
  }
  for (let j=0;j<10;j++) {
    const z=-1.176+j*0.381;
    pb.add('glow',lathe(prof([[0.341,z],[0.346,z+0.18]]),seg,0));
    pb.add('steel',lathe(prof([[0.333,z+0.181],[0.414,z+0.197],[0.413,z+0.294],[0.331,z+0.344]]),seg,0));
    if (ultra) pb.add('copper',torus(0.405,0.018,6,n),M4.t(0,0,z+0.247));
  }
  for (const s of sides) {
    const phase = s>0 ? HALF : -HALF;
    pb.brk(s<0?'helix-':'helix+',()=>{
      pb.add('hull',winding(phase,length,steps,false));
      pb.add('glow',winding(phase,length,steps,true));
      const line = (d: number) => Array.from({length:25},(_,i)=>{
        const t=i/24, a=phase+TAU*1.34*t+d, r=0.809+0.268*Math.sin(t*Math.PI);
        return V(r*Math.sin(a),r*Math.cos(a),-1.596+length*t);
      });
      pb.add('copper',tube(line(-0.219),0.046,steps,ultra?9:5));
      if (hi) pb.add('steel',tube(line(0.211),0.039,steps,ultra?8:5));
      for (let j=0;j<6;j++) {
        const t=(j+0.5)/6, a=phase+TAU*1.34*t, r=0.809+0.268*Math.sin(t*Math.PI);
        const m=at(a,r,-1.596+length*t);
        pb.add('hull',box(0.461,0.16,0.093),m,SEC);
        pb.add('steel',cyl(0.054,0.089,r-0.318,hi?9:5),m.clone().multiply(M4.t(0,-(r-0.318)/2,0)));
        if(ultra) for (const x of [-0.159,0.159]) pb.add('dark',cyl(0.032,0.032,0.041,6),m.clone().multiply(M4.t(x,0.084,0)));
      }
    });
    for (const z of [-1.799,2.974]) {
      couplerSupport(pb,s,z,hi);
    }
    const arm=at(s*1.327,0.922,-2.246);
    pb.add('chrome',box(0.43,0.38,0.17),arm);
    pb.add('hull',rbox(0.094,0.34,1.018),M4.t(s*0.829,0.072,-3.032),SEC);
  }
  // Forward darts are split around a free central spinner, not a solid cone.
  for(let j=0;j<6;j++) {
    const a=j*TAU/6;
    pb.add('hull',lathe(prof([[0.854,3.096],[0.874,3.234],[0.782,3.904],[0.736,4.062],
      [0.709,4.035],[0.742,3.584]]),ultra?14:5,0,a+0.044,0.952));
    pb.add('dark',box(0.121,0.068,0.621).rotateX(0.149),at(a,0.808,3.597));
    if(hi) pb.add('glow',box(0.042,0.012,0.416).rotateX(0.149),at(a,0.847,3.601));
    pb.add('steel',box(0.12,0.051,0.552).rotateX(-0.37),at(a,0.631,-4.016));
    if (ultra) for(let k=0;k<4;k++) pb.add('chrome',box(0.212,0.052,0.022),at(a+0.518,0.871-0.016*k,3.279+0.098*k));
  }
  const {py,pylon}=cablePylon(pb,0.886,-3.054);
  const binder=V(1.147,0,2.974);
  const spinner=lathe(prof([[0.193,3.557],[0.242,3.792,1],[0.177,4.072],[0.105,4.239,1],[0.047,4.298],[0.017,4.714],[0,4.716]]),n,0);
  const fan=radial(()=>blade(0.151,0.577,0.242,0.029,1.134,0.294,hi?3:1),blades);
  return {...roundNozzle(pb,0.488,aft,L,seg,hi),parts:pb.build(),breakParts:pb.buildBreaks(),
    spinner,fan,fanZ:3.757,fanSpin:1.46,fanMat:'chrome',openRotor:true,R,L,binder,pylon,top:py,frontZ:4.716,
    flaps:sides.map(s=>sideFlap(0.072,0.926,2.012,V(1.053*s,0.242,-2.248),-s)),
    hard:{mouth:{z:4.18,r:0.713,ri:0.581},spikeZ:4.716,nozzle:{z:aft,r0:0.49,r1:0.611,tipZ:-L*0.585,open:0.679},
      body:{zA:-3.537,zB:-1.763,r:0.864},spine:{zA:-2.634,zB:-1.613,y:0.9},tail:{z:-3.277,y:0.881},sideMax:1.206,bottomMax:1.213}};
}

function couplerSupport(pb: PartBuilder, s: number, z: number, hi: boolean) {
  pb.add('dark',cyl(0.26,0.212,0.363,hi?16:7).rotateZ(HALF),M4.t(s*0.93,0,z));
  pb.add('glow',cyl(0.167,0.167,0.101,hi?14:6).rotateZ(HALF),M4.t(s*1.101,0,z));
  pb.add('copper',torus(0.212,0.039,4,hi?18:8),M4.trs(s*1.091,0,z,0,HALF));
}

export const inductionEngines = { carapace, induction };
export const inductionExtents: Record<keyof typeof inductionEngines, (s: EngineSpec) => EngineExtent> = {
  carapace: () => ({coll:1.468,side:1.721,bottom:1.562,top:1.532,halfL:3.7}),
  induction: () => ({coll:1.089,side:1.214,bottom:1.218,top:1.148,halfL:4.716}),
};