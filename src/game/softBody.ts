import type { PodDef } from './data';
import type { DamageZone } from './podDamage';
import { podLayout } from './podLayouts';

/** Twelve crush hoops, each with twelve masses. Keep the drive shafts rigid
 * while the surrounding skin folds independently at 120 Hz. */
export const RINGS = 12, SPOKES = 12;
const DT = 1 / 120, N = RINGS * SPOKES, TAU = 2*Math.PI;
const clamp = (v: number, l: number, h: number) => Math.max(l, Math.min(h, v));
export type CageBox = { x: number; y: number; z: number; rx: number; ry: number; rz: number };
type Beam = { a: number; b: number; original: number; rest: number; compliance: number; lambda: number; fatigue: number; broken: boolean };
export type Contact = { x: number; y: number; z: number };

export class CrushCage {
  readonly rest = new Float32Array(N*3);
  readonly pos = new Float32Array(N*3);
  readonly delta = new Float32Array(N*3);
  private readonly pins = new Float32Array(N*3);
  private readonly vel = new Float32Array(N*3);
  private readonly previous = new Float32Array(N*3);
  private readonly beams: Beam[] = [];
  private readonly invMass = new Float32Array(N);
  private readonly damage = new Float32Array(N);
  private active = 0;
  version = 0;
  broken = 0;
  strain = 0;

  constructor(readonly box: CageBox) {
    const { rx, ry, rz } = box;
    for (let slice = 0; slice < RINGS; slice++) for (let j = 0; j < SPOKES; j++) {
      const id = slice*SPOKES+j, a = j*TAU/SPOKES;
      this.rest.set([rx*Math.cos(a), ry*Math.sin(a), rz*(2*slice/(RINGS-1)-1)], id*3);
      this.invMass[id] = slice === 0 || slice === RINGS-1 ? 1.26 : 0.92;
    }
    this.pos.set(this.rest); this.pins.set(this.rest);
    const connect = (u: number, v: number, compliance: number) => {
      const a = 3*u, b = 3*v, p = this.rest;
      const rest = Math.hypot(p[a]-p[b], p[a+1]-p[b+1], p[a+2]-p[b+2]);
      this.beams.push({ a, b, rest, original: rest, compliance: compliance / (DT*DT), lambda: 0, fatigue: 0, broken: false });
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
  }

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
    const { pos: p, rest, previous: old, vel: v, beams, pins } = this;
    this.active -= DT;
    const mend = repair ? Math.exp(-1.22*DT) : 1;
    if (repair) this.active = Math.max(0.32, this.active);
    old.set(p);
    for (let i = 0; i < p.length; i++) {
      if (repair) pins[i] = rest[i] + (pins[i]-rest[i])*mend;
      // Local shock mounts attach the jacket to the non-deforming drive shaft.
      v[i] += (pins[i]-p[i])*DT*795*(1 - 0.52*this.damage[Math.floor(i/3)]);
      p[i] += v[i]*DT;
    }
    for (const beam of beams) beam.lambda = 0;
    for (let iteration = 0; iteration < 4; iteration++) for (const beam of beams) {
      if (beam.broken) continue;
      const { a, b, compliance } = beam;
      const x = p[a]-p[b], y = p[a+1]-p[b+1], z = p[a+2]-p[b+2];
      const len = Math.sqrt(x*x+y*y+z*z) || 1e-6;
      const ia = this.invMass[a/3], ib = this.invMass[b/3];
      // Extended position-based dynamics: finite compliance rather than rigid projections.
      const dl = (beam.rest - len - compliance*beam.lambda)/(ia + ib + compliance);
      beam.lambda += dl;
      const sa = ia*dl/len, sb = ib*dl/len;
      p[a] += x*sa; p[a+1] += y*sa; p[a+2] += z*sa;
      p[b] -= x*sb; p[b+1] -= y*sb; p[b+2] -= z*sb;
      if (iteration !== 0) continue;
      const strain = (len - beam.rest)/beam.original;
      if (Math.abs(strain) > 0.068) {
        const yieldLength = (strain - Math.sign(strain)*0.068)*beam.original;
        beam.rest = clamp(beam.rest + 0.43*yieldLength, beam.original*0.61, beam.original*1.23);
      }
      // Only repeated excursions above the elastic range fatigue a joint.
      // Restoring pressure straightens it but never reconnects a torn beam.
      const overload = Math.max(0, Math.abs(strain) - 0.089);
      beam.fatigue += overload*overload*10;
      if (beam.fatigue >= 1 || (Math.abs(strain) > 0.359 && Math.abs(len-beam.original) > 0.238)) {
        beam.broken = true; this.broken++;
        // Failed joints reduce local support on subsequent impacts. Repair
        // straightens bent members but cannot replace a torn fastener.
        for (const point of [a/3, b/3]) this.damage[point] = Math.min(1, this.damage[point] + 0.21);
      }
      if (repair) beam.rest = beam.original+(beam.rest-beam.original)*mend;
    }
    let worst = 0, motion = 0;
    const limit = Math.min(0.48, this.box.rx*0.415, this.box.ry*0.49);
    for (let i = 0; i < p.length; i += 3) {
      const d = Math.hypot(p[i]-rest[i], p[i+1]-rest[i+1], p[i+2]-rest[i+2]);
      const scale = d > limit ? limit/d : 1;
      const creep = !repair && d > 0.073 ? (1 - 0.073/d)*0.48 : 0;
      for (let j = i; j < i+3; j++) {
        p[j] = rest[j] + (p[j]-rest[j])*scale;
        // Plastic set is driven by solved displacement, never by health alone.
        if (Math.abs(p[j]-pins[j]) > 0.058) pins[j] += (p[j]-pins[j])*creep;
        v[j] = (p[j] - old[j]) * 0.819 / DT;
        this.delta[j] = p[j] - rest[j];
        worst = Math.max(worst, Math.abs(pins[j] - rest[j]));
        motion = Math.max(motion, Math.abs(v[j]));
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
    this.remainder += clamp(dt, 0, 0.1);
    while (this.remainder + 1e-10 >= DT) {
      this.remainder -= DT;
      for (const cage of this.cages) cage.step(repairing);
    }
  }
}