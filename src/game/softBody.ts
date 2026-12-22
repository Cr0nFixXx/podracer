import type { PodDef } from './data';
import type { DamageZone } from './podDamage';
import { podLayout } from './podLayouts';

/** Twelve crush hoops, each with twelve masses. Keep the drive shafts rigid
 * while the surrounding skin folds independently at 120 Hz. */
export const RINGS = 12, SPOKES = 12;
const DT = 1 / 120, N = RINGS * SPOKES, TAU = 2*Math.PI;
const clamp = (v: number, l: number, h: number) => Math.max(l, Math.min(h, v));
export type CageBox = { x: number; y: number; z: number; rx: number; ry: number; rz: number };
export type Contact = { x: number; y: number; z: number };

export class CrushCage {
  readonly rest = new Float32Array(N*3);
  readonly pos = new Float32Array(N*3);
  readonly delta = new Float32Array(N*3);
  private readonly pins = new Float32Array(N*3);
  private readonly vel = new Float32Array(N*3);
  private readonly previous = new Float32Array(N*3);
  // Structure-of-Arrays XPBD constraints (cache-local, zero per-beam heap objects or GC in 10-pod pile-ups;
  // Float64 keeps identical solver precision to the original JS-number Beam objects).
  private readonly bCount: number;
  private readonly bA: Uint16Array;
  private readonly bB: Uint16Array;
  private readonly bOrig: Float64Array;
  private readonly bRest: Float64Array;
  private readonly bComp: Float64Array;
  private readonly bLambda: Float64Array;
  private readonly bFatigue: Float64Array;
  private readonly bIa: Float64Array;
  private readonly bIb: Float64Array;
  private readonly bDen: Float64Array;
  private readonly bBroken: Uint8Array;
  private readonly invMass = new Float32Array(N);
  private readonly damage = new Float32Array(N);
  private active = 0;
  version = 0;
  broken = 0;
  strain = 0;

  constructor(readonly box: CageBox) {
    const { rx, ry, rz } = box;
    for (let slice = 0; slice < RINGS; slice++) for (let j = 0; j < SPOKES; j++) {
      const id = slice*SPOKES+j, a = j*TAU/SPOKES, o = id*3;
      this.rest[o] = rx*Math.cos(a); this.rest[o+1] = ry*Math.sin(a); this.rest[o+2] = rz*(2*slice/(RINGS-1)-1);
      this.invMass[id] = slice === 0 || slice === RINGS-1 ? 1.26 : 0.92;
    }
    this.pos.set(this.rest); this.pins.set(this.rest);
    const tA: number[] = [], tB: number[] = [], tR: number[] = [], tC: number[] = [];
    const connect = (u: number, v: number, compliance: number) => {
      const a = 3*u, b = 3*v, p = this.rest;
      const dx = p[a]-p[b], dy = p[a+1]-p[b+1], dz = p[a+2]-p[b+2];
      tA.push(a); tB.push(b); tR.push(Math.sqrt(dx*dx + dy*dy + dz*dz)); tC.push(compliance / (DT*DT));
    };
    for (let s = 0; s < RINGS; s++) for (let j = 0; j < SPOKES; j++) {
      const a = s*SPOKES+j, b = s*SPOKES+(j+1)%SPOKES;
      connect(a, b, 0.00048);
      if (j < SPOKES/2) connect(a, a+SPOKES/2, 0.00082);
      if (s > 0) {
        connect(a, a-SPOKES, 0.00032);
        connect(a, b-SPOKES, 0.00066); connect(b, a-SPOKES, 0.00066);
      }
      // Longitudinal stringers resist kinks until a front crumple zone yields.
      if (s > 1 && !(j % 2)) connect(a, a-2*SPOKES, s >= RINGS-2 ? 0.0026 : 0.0011);
      // Hoop bending and crossed torsion straps spread a glancing blow along
      // the fairing without applying the same displacement to the whole side.
      connect(a, s*SPOKES+(j+2)%SPOKES, 0.00185);
      if (s > 1 && j % 2) {
        const d = (s - 2)*SPOKES;
        connect(a, d+(j+2)%SPOKES, 0.0021);
        connect(a, d+(j+SPOKES-2)%SPOKES, 0.0021);
      }
    }
    const m = tA.length;
    this.bCount = m;
    this.bA = new Uint16Array(tA); this.bB = new Uint16Array(tB);
    this.bOrig = new Float64Array(tR); this.bRest = new Float64Array(tR);
    this.bComp = new Float64Array(tC); this.bLambda = new Float64Array(m);
    this.bFatigue = new Float64Array(m); this.bBroken = new Uint8Array(m);
    this.bIa = new Float64Array(m); this.bIb = new Float64Array(m); this.bDen = new Float64Array(m);
    for (let k = 0; k < m; k++) {
      const ia = this.invMass[tA[k] / 3], ib = this.invMass[tB[k] / 3];
      this.bIa[k] = ia; this.bIb[k] = ib; this.bDen[k] = 1 / (ia + ib + tC[k]);
    }
  }

  isAwake(repair: boolean): boolean { return this.active > 0 || (repair && this.strain > 0.0001); }

  hit(side: number, zone: DamageZone, force: number, contact?: Contact) {
    if (force <= 0 || zone === 'heat') return;
    const { rx, ry, rz, x, y, z } = this.box;
    const lateral = side || (contact && contact.x < x ? -1 : 1);
    const ax = zone === 'side' ? lateral : zone === 'front' ? 0.34*lateral : 0;
    const ay = zone === 'belly' ? -1 : zone === 'top' ? 1 : 0;
    const az = zone === 'front' ? 1 : 0;
    const cx = contact ? clamp((contact.x-x)/rx,-1,1) : ax;
    const cy = contact ? clamp((contact.y-y)/ry,-1,1) : ay;
    const cz = az || (contact ? clamp((contact.z-z)/rz,-1,1) : 0.27);
    const impulse = Math.min(32, force*0.84);
    for (let id = 0; id < N; id++) {
      const i = 3*id, p = this.rest;
      const d2 = (p[i]/rx - cx)**2 + (p[i+1]/ry - cy)**2 + 3.74*(p[i+2]/rz - cz)**2;
      const falloff = Math.exp(-d2*(az ? 0.78 : 1.63));
      const f = impulse*falloff*this.invMass[id];
      const shear = (cx*p[i+1]/ry - cy*p[i]/rx)*f*0.26;
      // An eccentric nose impact both twists and concertinas successive ribs.
      const twist = az * (cx - 0.52*cy) * (p[i+2]/rz) * f * 0.31;
      const fold = az * (Math.floor(id/SPOKES)%2 ? 0.19 : -0.19);
      this.vel[i] -= f*(ax + p[i]/rx * (0.32+fold)) + twist*p[i+1]/ry;
      this.vel[i+1] -= f*(ay + p[i+1]/ry * (0.32+fold)) - twist*p[i]/rx;
      this.vel[i+2] -= f*az*(1 + 0.27*cz) + shear;
      this.vel[i+1] += shear*0.61;
    }
    this.active = 1.25;
  }

  step(repair: boolean) {
    if (this.active <= 0 && !(repair && this.strain > 0.0001)) return;
    const p = this.pos, rest = this.rest, old = this.previous, v = this.vel, pins = this.pins, dmg = this.damage, delta = this.delta;
    this.active -= DT;
    const mend = repair ? Math.exp(-1.22*DT) : 1;
    if (repair) this.active = Math.max(0.32, this.active);
    old.set(p);
    const kMount = DT * 795;
    for (let id = 0, i = 0; id < N; id++, i += 3) {
      // Local shock mounts attach the jacket to the non-deforming drive shaft.
      const ks = kMount * (1 - 0.52 * dmg[id]);
      if (repair) {
        pins[i] = rest[i] + (pins[i]-rest[i])*mend;
        pins[i+1] = rest[i+1] + (pins[i+1]-rest[i+1])*mend;
        pins[i+2] = rest[i+2] + (pins[i+2]-rest[i+2])*mend;
      }
      v[i] += (pins[i]-p[i])*ks; p[i] += v[i]*DT;
      v[i+1] += (pins[i+1]-p[i+1])*ks; p[i+1] += v[i+1]*DT;
      v[i+2] += (pins[i+2]-p[i+2])*ks; p[i+2] += v[i+2]*DT;
    }
    const m = this.bCount, bA = this.bA, bB = this.bB, bOrig = this.bOrig, bRest = this.bRest;
    const bComp = this.bComp, bLam = this.bLambda, bFat = this.bFatigue, bBrk = this.bBroken;
    const bIa = this.bIa, bIb = this.bIb, bDen = this.bDen;
    bLam.fill(0);
    for (let iteration = 0; iteration < 4; iteration++) {
      for (let k = 0; k < m; k++) {
        if (bBrk[k]) continue;
        const a = bA[k], b = bB[k];
        const x = p[a]-p[b], y = p[a+1]-p[b+1], z = p[a+2]-p[b+2];
        const len = Math.sqrt(x*x+y*y+z*z) || 1e-6;
        const rLen = bRest[k];
        // Extended position-based dynamics: finite compliance rather than rigid projections.
        const dl = (rLen - len - bComp[k]*bLam[k]) * bDen[k];
        bLam[k] += dl;
        const invL = dl / len, sa = bIa[k]*invL, sb = bIb[k]*invL;
        p[a] += x*sa; p[a+1] += y*sa; p[a+2] += z*sa;
        p[b] -= x*sb; p[b+1] -= y*sb; p[b+2] -= z*sb;
        if (iteration !== 0) continue;
        const orig = bOrig[k], strain = (len - rLen) / orig, absS = strain < 0 ? -strain : strain;
        let nextR = rLen;
        if (absS > 0.068) {
          const yieldLength = (strain - (strain < 0 ? -0.068 : 0.068)) * orig;
          nextR = clamp(nextR + 0.43*yieldLength, orig*0.61, orig*1.23);
        }
        // Only repeated excursions above the elastic range fatigue a joint.
        // Restoring pressure straightens it but never reconnects a torn beam.
        if (absS > 0.089) {
          const overload = absS - 0.089;
          bFat[k] += overload*overload*10;
        }
        if (bFat[k] >= 1 || (absS > 0.359 && Math.abs(len-orig) > 0.238)) {
          bBrk[k] = 1; this.broken++;
          // Failed joints reduce local support on subsequent impacts. Repair
          // straightens bent members but cannot replace a torn fastener.
          const pa = a / 3, pb = b / 3;
          dmg[pa] = Math.min(1, dmg[pa] + 0.21);
          dmg[pb] = Math.min(1, dmg[pb] + 0.21);
        }
        if (repair) nextR = orig + (nextR - orig)*mend;
        bRest[k] = nextR;
      }
    }
    let worst = 0, motion = 0;
    const limit = Math.min(0.48, this.box.rx*0.415, this.box.ry*0.49), damp = 0.819 / DT;
    for (let i = 0; i < N * 3; i += 3) {
      const dx = p[i]-rest[i], dy = p[i+1]-rest[i+1], dz = p[i+2]-rest[i+2];
      const d = Math.sqrt(dx*dx + dy*dy + dz*dz);
      const scale = d > limit ? limit/d : 1;
      const creep = !repair && d > 0.073 ? (1 - 0.073/d)*0.48 : 0;
      for (let j = i; j < i+3; j++) {
        const pj = rest[j] + (p[j]-rest[j])*scale;
        p[j] = pj;
        // Plastic set is driven by solved displacement, never by health alone.
        const dp = pj - pins[j];
        if (dp > 0.058 || dp < -0.058) pins[j] += dp*creep;
        const vj = (pj - old[j]) * damp;
        v[j] = vj;
        delta[j] = pj - rest[j];
        const w = Math.abs(pins[j] - rest[j]); if (w > worst) worst = w;
        const av = vj < 0 ? -vj : vj; if (av > motion) motion = av;
      }
    }
    this.strain = Math.min(1, worst/limit + this.broken*0.036);
    if (motion < 0.00043 && !repair) this.active = 0;
    this.version++;
  }

  /** Change in local collision support at this longitudinal contact. */
  flank(x: number, z: number) {
    const s = x < this.box.x ? -1 : 1;
    const ring = Math.round(clamp(0.5 + (z-this.box.z)/(2*this.box.rz), 0, 1)*(RINGS-1));
    return clamp(this.delta[3*(ring*SPOKES + (s < 0 ? SPOKES/2 : 0))]*s, -0.24, 0.06);
  }
}

/** One cage per bank and one around the pilot cell. Boxes are measured from
 * the layout rather than a common sphere so the six-engine and flat pods fit. */
export class Chassis {
  readonly cages: CrushCage[];
  readonly bodyZ: number;
  private remainder = 0;
  constructor(def: PodDef) {
    const { engines, cockpit } = podLayout(def);
    this.bodyZ = -cockpit.z * 0.25;
    this.cages = [-1, 1].map(side => {
      const bank = engines.filter(e => Math.sign(e.x) === side);
      const bounds = (axis: 'x'|'y'|'z') => {
        const extent = bank.map(e => axis === 'z' ? e.spec.L/2 : axis === 'x' && e.spec.style === 'slab' ? 1.52 : e.spec.R);
        const a = Math.min(...bank.map((e,i) => e[axis]-extent[i])), b = Math.max(...bank.map((e,i) => e[axis]+extent[i]));
        return [(a+b)/2, (b-a)/2];
      };
      const [x,rx] = bounds('x'), [y,ry] = bounds('y'), [z,rz] = bounds('z');
      return new CrushCage({ x,y,z,rx,ry,rz });
    });
    this.cages.push(new CrushCage({ x: 0, y: cockpit.y, z: cockpit.z, rx: cockpit.hw, ry: cockpit.hw*0.63, rz: cockpit.len*0.5 }));
  }
  get drag() { return 0.018*(this.cages[0].strain + this.cages[1].strain) + 0.009*this.cages[2].strain; }
  strike(side: number | 'both', zone: DamageZone, left: number, right: number, contact?: Contact) {
    if (left > 0) this.cages[0].hit(-1, zone, left, contact);
    if (right > 0) this.cages[1].hit(1, zone, right, contact);
    if (side === 0 || side === 'both') this.cages[2].hit(0, zone, (left+right)*0.69, contact);
  }
  advance(dt: number, repairing: boolean) {
    const cs = this.cages;
    if (!cs[0].isAwake(repairing) && !cs[1].isAwake(repairing) && !cs[2].isAwake(repairing)) {
      this.remainder = 0;
      return;
    }
    this.remainder += clamp(dt, 0, 0.1);
    while (this.remainder + 1e-10 >= DT) {
      this.remainder -= DT;
      cs[0].step(repairing); cs[1].step(repairing); cs[2].step(repairing);
    }
  }
}