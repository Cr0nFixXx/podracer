// ===== The end of the open land as something a pod crashes into (step 2OH, 2027-01-01, Issue #39) =====
// The physics knows walls that run along a road: its push always points straight at the road. Beside a road that is not enough, land ends across the way as well (a rock
// face, a bank, a row of boulders). So the end of the land is a line in the world (`Apron.line`), and every circle of a pod is held against it with the direction that
// piece of the line really has. What a hit costs is what a wall costs in physics.ts, a little more when it is taken head on.
import type { PodState } from './physics';
import { applyDamage, podParams, rebound } from './physics';
import { APRON_ROW, besideRoad } from './openLand';
import { podCollision } from './podDesigns';
import type { TrackData } from './trackBuilder';

/** dearest hit (the walls of the road: 28) */
const WORST = 40;
/** metres over the ground from which there is nothing left to crash into: the rocks at the end of the land are lower */
const OVER = 11;
const turnTo = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** After every step of the physics, for pods flown by people. Returns the speed it was hit with (0: nothing). */
export function landEdge(p: PodState, view: TrackData): number {
  if (p.dead > 0) return 0; const at = besideRoad(p, view); if (!at) return 0;
  const path = view.main, A = path.apron!, S = path.samples, n = S.length, wrap = (i: number) => (path.closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i)));
  // nothing to do on the road itself, away from every open side
  const near = (k: 0 | 1) => { const r = Math.round(at.i / APRON_ROW), a = A[k]; for (let q = -5; q <= 5; q++) { const v = a.line[((r + q + a.rows) % a.rows) * 2]; if (v === v) return true; } return false; }, left = near(0), right = near(1); if (!left && !right) return 0;
  const cy = Math.cos(p.yaw), sy = Math.sin(p.yaw), roll = Math.max(0.22, Math.abs(Math.cos((p.rollCtl ?? 0) * Math.PI / 2))); let deep = 0, nx = 0, nz = 0, hx = 0, hz = 0, side = 0;
  for (const c of podCollision(p.def).circles) {
    const wx = p.pos.x + c.x * roll * cy + c.z * sy, wz = p.pos.z - c.x * roll * sy + c.z * cy; let i = at.i, bd = 1e12;
    for (let k = -12; k <= 12; k++) { const j = wrap(at.i + k), q = S[j], d = (q.x - wx) ** 2 + (q.z - wz) ** 2; if (d < bd) { bd = d; i = j; } }
    const s = S[i], lat = (wx - s.x) * s.rx + (wz - s.z) * s.rz, sd = lat < 0 ? -1 : 1, a = A[sd > 0 ? 1 : 0]; if (!(sd > 0 ? right : left)) continue;
    // the nearest point on the line beside this circle, and the way the line looks there. (Inside or outside is asked of the line itself: in a bend the lines across the
    // road run together, and "how far beside the road" no longer says on which side of a corner a pod is.)
    const r0 = Math.floor(Math.max(0, Math.min(a.rows - 1.001, i / APRON_ROW))), L = a.line; let best = 1e9, px = 0, pz = 0, ix = 0, iz = 0;
    const look = (r: number) => { if (r < 0 || r + 1 >= a.rows) return null; const dx = L[r * 2 + 2] - L[r * 2], dz = L[r * 2 + 3] - L[r * 2 + 1], l = Math.hypot(dx, dz); return l > 1e-4 ? [dz / l * sd, -dx / l * sd] : null; };
    for (let q = -5; q <= 5; q++) {
      const r = r0 + q; if (r < 0 || r + 1 >= a.rows) continue; const x0 = L[r * 2], z0 = L[r * 2 + 1], dx = L[r * 2 + 2] - x0, dz = L[r * 2 + 3] - z0; if (!(x0 === x0 && dx === dx)) continue;
      const t = Math.max(0, Math.min(1, ((wx - x0) * dx + (wz - z0) * dz) / (dx * dx + dz * dz || 1))), ex = wx - x0 - dx * t, ez = wz - z0 - dz * t, d = ex * ex + ez * ez; if (d >= best) continue; best = d; px = x0 + dx * t; pz = z0 + dz * t;
      const m = look(r), o = t <= 0 ? look(r - 1) : t >= 1 ? look(r + 1) : null; ix = (m?.[0] ?? 0) + (o?.[0] ?? 0); iz = (m?.[1] ?? 0) + (o?.[1] ?? 0);
    }
    if (best > 400) continue; const d = Math.sqrt(best), inside = (wx - px) * ix + (wz - pz) * iz >= 0, pen = inside ? c.r - d : c.r + Math.min(d, 2.5); if (pen <= deep || d < 1e-4) continue;
    const w = inside ? 1 / d : -1 / d; deep = pen; nx = (wx - px) * w; nz = (wz - pz) * w; hx = px; hz = pz; side = c.side;
  }
  if (deep <= 0) return 0;
  p.pos.x += nx * deep; p.pos.z += nz * deep; const vt = -(p.vel.x * nx + p.vel.z * nz); if (vt <= 0) return 0;
  if (p.pos.y - p.groundY > OVER) { p.vel.x += nx * vt * 1.1; p.vel.z += nz * vt * 1.1; if (vt > 2) p.events.push({ type: 'field', strength: vt, x: hx, y: p.pos.y, z: hz, nx, nz }); return 0; } // (high in the air after a jump: turned away, not broken)
  const front = nx * Math.sin(p.yaw) + nz * Math.cos(p.yaw) < -0.5; rebound(p, nx, nz, vt, vt > 3 ? 0.35 : 0); const scrub = 1 - Math.min(0.35, vt * 0.012); p.vel.x *= scrub; p.vel.z *= scrub;
  // A hit turns the nose along what was hit: the way the pod was going, and where that is no way, towards the road and onwards. (The other way round it was led into the
  // corner where land ends, and stayed there.) A touch leaves the nose to the stick,
  // unless the pod hardly moves: then it cannot turn by itself and is helped off the wall.
  const slow = Math.hypot(p.vel.x, p.vel.z) < 14; if (vt > 3 || slow) {
    const s = S[at.i], v = (Math.hypot(p.vel.x, p.vel.z) || 1) * (slow ? 1e6 : 1) /* (a crawling pod is shown the way out, whichever way it creeps) */, home = at.lat < 0 ? 1 : -1, ahead = Math.sin(p.yaw) * s.tx + Math.cos(p.yaw) * s.tz < -0.3 ? -0.5 : 0.5, good = -nz * (p.vel.x / v * 0.9 + s.rx * home * 0.7 + s.tx * ahead) + nx * (p.vel.z / v * 0.9 + s.rz * home * 0.7 + s.tz * ahead) < 0 ? -1 : 1, d = turnTo(Math.atan2(-nz * good, nx * good) - p.yaw);
    p.yaw += vt > 3 ? Math.max(-0.6, Math.min(0.6, d * Math.min(1, vt * 0.014))) : Math.max(-0.022, Math.min(0.022, d * 0.08));
  }
  const cd = p as unknown as { wCd?: number };
  if (vt > 4 && p.invuln <= 0 && !(cd.wCd! > 0)) { cd.wCd = 0.2; applyDamage(p, side, Math.min(WORST, Math.max(0, vt - 9) * 0.7 * podParams(p).sturdy), front ? 'front' : 'side', hx, hz); p.shake = Math.min(1, p.shake + vt * 0.02); p.events.push({ type: 'obstacle', strength: vt, x: hx, y: p.pos.y, z: hz, nx, nz }); }
  return vt;
}
