// ===== How an arch of ice gives way (plan step 2LA) =====
// Before it falls the ice says so: cracks run through the arch while the leader comes closer, crumbs trickle off its underside. When a block
// strikes the road it bursts. Looks only – when it falls, where the blocks lie and what they hit is decided in setPieces.ts, as before.
import * as THREE from 'three/webgpu';
import { block, h2 } from './courses/shared';

/** samples of road before the arch at which the first crack shows, and at which it gives way */
export const STRAIN_FROM = 240, STRAIN_TO = 70;
/** 0 = sound … 1 = about to fall. On a circuit it holds for the first lap and only creaks. */
export function strainOf(idx: number, pods: { path: number; dead: number; prog: number; idx: number; lap: number }[], N: number, closed: boolean): number {
  let lead: (typeof pods)[number] | null = null; for (const p of pods) if (p.path === 0 && p.dead <= 0 && (!lead || p.prog > lead.prog)) lead = p; if (!lead) return 0;
  let ahead = idx - lead.idx; if (closed) { if (ahead < -N / 2) ahead += N; if (ahead > N / 2) ahead -= N; } if (ahead < 0) return 0;
  const k = Math.max(0, Math.min(1, (STRAIN_FROM - ahead) / (STRAIN_FROM - STRAIN_TO))); return closed && lead.lap < 1 ? k * 0.4 : k;
}

interface Bit { x: number; y: number; z: number; vx: number; vy: number; vz: number; spin: number; turn: number; size: number; floor: number; life: number }
const MAX = 150, G = 26;
/** pieces of ice in the air and on the road, drawn as one mesh */
export class IceShards {
  readonly mesh: THREE.InstancedMesh; private readonly bits: Bit[] = []; private next = 0; private readonly geo = block(1, 77); private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly e = new THREE.Euler(); private readonly p = new THREE.Vector3(); private readonly s = new THREE.Vector3();
  constructor(skin: THREE.Material) { this.mesh = new THREE.InstancedMesh(this.geo, skin, MAX); this.mesh.name = 'Eissplitter'; this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.visible = false; this.mesh.count = 0; }
  get alive() { return this.bits.length; }
  private add(b: Bit) { if (this.bits.length < MAX) this.bits.push(b); else this.bits[this.next = (this.next + 1) % MAX] = b; }
  /** a block has struck the road */
  burst(x: number, y: number, z: number, seed: number) { for (let i = 0; i < 44; i++) { const a = h2(i, seed) * 6.283, r = h2(i, seed + 1), v = 5 + 17 * r, up = 4 + 11 * h2(i, seed + 2); this.add({ x: x + Math.cos(a) * 1.6, y: y + 0.8 + 1.4 * r, z: z + Math.sin(a) * 1.6, vx: Math.cos(a) * v, vy: up, vz: Math.sin(a) * v, spin: 3 + 9 * h2(i, seed + 3), turn: a, size: 0.1 + 0.62 * h2(i, seed + 4) ** 2.4, floor: y - 1.2, life: 3 + 3.5 * h2(i, seed + 5) }); } }
  /** a crumb falls off the underside */
  crumb(x: number, y: number, z: number, floor: number, seed: number) { this.add({ x, y, z, vx: h2(seed, 1) - 0.5, vy: -1, vz: h2(seed, 2) - 0.5, spin: 6 * h2(seed, 3), turn: seed, size: 0.05 + 0.2 * h2(seed, 4) ** 3, floor, life: 3.2 }); }
  update(dt: number) {
    if (!this.bits.length) { if (this.mesh.visible) { this.mesh.visible = false; this.mesh.count = 0; } return; }
    for (let i = this.bits.length - 1; i >= 0; i--) { const b = this.bits[i]; b.life -= dt; if (b.life <= 0) { this.bits.splice(i, 1); continue; } b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.turn += b.spin * dt; if (b.y < b.floor + b.size * 0.4) { b.y = b.floor + b.size * 0.4; b.vy = Math.abs(b.vy) > 2 ? -b.vy * 0.24 : 0; const k = Math.exp(-dt * 5); b.vx *= k; b.vz *= k; b.spin *= k; } }
    this.bits.forEach((b, i) => { const k = b.size * Math.min(1, b.life / 0.7); this.mesh.setMatrixAt(i, this.m.compose(this.p.set(b.x, b.y, b.z), this.q.setFromEuler(this.e.set(b.turn, b.turn * 0.7, b.turn * 0.3)), this.s.set(k, k * 0.7, k * 1.2))); });
    this.mesh.count = this.bits.length; this.mesh.visible = this.bits.length > 0; this.mesh.instanceMatrix.needsUpdate = true;
  }
  /** the next race: no splinter lies about */
  clear() { this.bits.length = 0; this.mesh.count = 0; this.mesh.visible = false; }
  dispose() { this.geo.dispose(); this.mesh.dispose(); this.mesh.removeFromParent(); }
}
