// ===== The sinkhole of the great cave (plan step 2OB, 2026-12-31) =====
// Under the Kronendach-Ring the roof of the widest chamber has come down. A ring of limestone beds stands round the hole (tools/blender/kalk.py,
// `doline`), roots and lianas hang into it, a strip of forest grows where the day reaches the ground. Rain runs off the rim in a curtain and drips from
// everything else. `gallery.ts` leaves the rock out there, `buildTunnel` the ground above.
import * as THREE from 'three/webgpu';
import * as TSLmod from 'three/tsl';
import { kitPart } from '../kits';
import { DAYLIGHT } from '../render/glacier';
import { macroTexture } from '../textures';
import { TUNNEL_SHOULDER, type Sample, type TrackData } from '../trackBuilder';
import { dripSkin, skylightSkin } from './frost';
import { h2, type Input } from './shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TSL = TSLmod as any;
const { attribute, clamp, float, smoothstep, texture, time, uv, vec2, vec3, vec4 } = TSL;

/** sample of the main road, metres beside its middle, radius of the hole */
export interface Doline { i: number; lat: number; r: number }
/** share of the course, metres to the side, radius (the ring in Blender was built for `RING`) */
const WHERE: Record<string, readonly [f: number, lat: number, r: number]> = { canopy: [0.7732, 0, 17] };
const RING = 17;
/** the roof of the chamber lies this far under the ground above it, the ring stands `SEAT` m below the crown */
const SEAT = 2;
export function dolineOf(td: TrackData): Doline | null {
  const w = WHERE[td.def.id], S = td.main.samples; if (!w) return null; const i = Math.round(w[0] * S.length), s = S[i];
  return s && s.roof > 0 && s.tun === 3 && s.hw > w[2] * 1.8 ? { i, lat: w[1], r: w[2] } : null;
}
/** the ground above the cave is open here: the outer slope of the ring covers the edge */
export const overHole = (d: Doline, i: number, lat: number): boolean => Math.hypot((i - d.i) * 2, lat - d.lat) < d.r * 1.72;

/** Water that runs off the edge of a roof: strands that tear apart on their way. uv = metres along the edge, metres above the road · `aEdge` 0 at the ends of the curtain. */
function curtainSkin(): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), u = uv(), mac = macroTexture(), edge = attribute('aEdge', 'float'), high = clamp(u.y.div(34), 0, 1); m.name = 'Regenvorhang';
  const broad = texture(mac, vec2(u.x.mul(0.083), u.y.mul(0.009).add(time.mul(0.1)))).r, strand = texture(mac, vec2(u.x.mul(0.47), u.y.mul(0.021).add(time.mul(0.29)))).g, fine = texture(mac, vec2(u.x.mul(1.83), u.y.mul(0.062).add(time.mul(0.88)))).r;
  // (a closed sheet at the edge of the rock, threads further down)
  const body = smoothstep(float(0.62).sub(high.mul(0.1)), float(0.86).sub(high.mul(0.06)), broad.mul(0.42).add(strand.mul(0.44)).add(fine.mul(0.3)));
  m.colorNode = vec4(vec3(0.6, 0.68, 0.7).mul(fine.mul(0.5).add(0.72)).mul(DAYLIGHT.mul(0.85).add(0.06)), body.mul(edge).mul(high.mul(0.36).add(0.3))); return m;
}

export function addDoline(o: Input, group: THREE.Group, keep: <T extends { dispose(): void }>(d: T) => T): void {
  const { td } = o, d = dolineOf(td), S = td.main.samples; if (!d) return; const s = S[d.i], a = S[d.i - 9], b = S[d.i + 9], k = d.r / RING, up = s.y + s.ramp;
  const at = (q: Sample, lat: number, y: number) => new THREE.Vector3(q.x + q.rx * lat, q.y + q.ramp - lat * q.bank + y, q.z + q.rz * lat);
  // the ring lies on the roof as the roof lies: tilted with the camber and the climb of the road below
  const ring = kitPart('doline'); if (ring) {
    const X = new THREE.Vector3(-s.rx, s.bank, -s.rz).normalize(), Z = new THREE.Vector3(s.tx, (b.y + b.roof - a.y - a.roof) / 36, s.tz).normalize(), Y = Z.clone().cross(X).normalize(), m = new THREE.Mesh(ring.geometry, o.skins.solid);
    m.matrixAutoUpdate = false; m.matrix.makeBasis(X, Y, Z).scale(new THREE.Vector3(k, 1, k)).setPosition(at(s, d.lat, s.roof - SEAT)); m.matrixWorldNeedsUpdate = true; m.name = 'Einsturztrichter'; m.castShadow = m.receiveShadow = true; group.add(m);
  }
  const green = kitPart('lichtgarten'); if (green) for (const side of [-1, 1]) for (const [n, along] of [[0, -7], [1, 6]] as const) {
    const q = S[d.i + along + (side > 0 ? 2 : 0)], m = new THREE.Mesh(green.geometry, o.skins.solid), p = at(q, side * (q.hw + 0.7), -0.1); m.position.copy(p); m.rotation.y = Math.atan2(q.tx, q.tz) + (side > 0 ? Math.PI : 0); m.scale.set(TUNNEL_SHOULDER / 3.1, 0.85 + 0.3 * h2(n, side + 5), 1); m.name = 'Lichtgarten'; m.castShadow = m.receiveShadow = true; group.add(m);
  }
  // the day that falls through
  const holder = new THREE.Group(); holder.position.copy(at(s, d.lat, 0)); holder.rotation.y = Math.atan2(s.tx, s.tz); group.add(holder); const H = s.roof;
  const beam = new THREE.Mesh(keep(new THREE.CylinderGeometry(d.r * 0.86, d.r * 1.3, H, 56, 1, true).translate(0, H / 2, 0)), keep(skylightSkin(true))); beam.name = 'Lichtkegel'; beam.renderOrder = 5; holder.add(beam);
  // the curtain: two pieces of the rim where the beds lean outwards
  { const pos: number[] = [], uvs: number[] = [], ed: number[] = [], idx: number[] = [];
    for (const [from, wide, r] of [[0.7, 1.5, d.r * 0.97], [3.5, 0.95, d.r * 1.0], [5.2, 0.6, d.r * 0.95]] as const) { const n = Math.round(wide * 14); for (let c = 0; c <= n; c++) { const w = from + wide * c / n, q = r + 0.35 * Math.sin(w * 9) + 0.2 * Math.sin(w * 23), e = Math.min(1, 4 * Math.min(c / n, 1 - c / n)); for (const y of [-0.4, H * 0.5, H - 1.2]) { pos.push(Math.cos(w) * q, y, Math.sin(w) * q); uvs.push(w * r, y); ed.push(e); } if (c) for (const t of [0, 1]) { const v = pos.length / 3 - 6 + t; idx.push(v, v + 1, v + 3, v + 1, v + 4, v + 3); } } }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('aEdge', new THREE.Float32BufferAttribute(ed, 1)); g.setIndex(idx);
    const m = new THREE.Mesh(g, keep(curtainSkin())); m.name = 'Regenvorhang'; m.renderOrder = 6; holder.add(m); }
  // drops from the rim, the roots and the sky
  { const pos: number[] = [], uvs: number[] = [], sd: number[] = [], idx: number[] = [], many = o.geometry >= 3 ? 340 : 160;
    for (let n = 0; n < many; n++) { const w = 6.2832 * h2(n, 3), r = d.r * (n % 3 ? 0.9 + 0.12 * h2(n, 4) : 0.85 * Math.sqrt(h2(n, 5))), x = Math.cos(w) * r, z = Math.sin(w) * r; for (const t of [0, Math.PI / 2]) { const v = pos.length / 3, dx = Math.cos(t) * 0.035, dz = Math.sin(t) * 0.035; for (const [u, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { pos.push(x + dx * u, y * H, z + dz * u); uvs.push(u * 0.5 + 0.5, y * H); sd.push(h2(n, 8)); } idx.push(v, v + 1, v + 2, v, v + 2, v + 3); } }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(sd, 1)); g.setIndex(idx); const m = new THREE.Mesh(g, keep(dripSkin())); m.name = 'Tropfen'; m.renderOrder = 6; holder.add(m); }
  void up;
}
