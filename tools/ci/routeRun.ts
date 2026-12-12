// One rival, alone on the track, from 900 m before the fork of a branch to its merge – on the branch (`route` = its path id) or on the
// main road (`route` = 0). Shared by tools/ci/routes.ts (balancing a Nebenstrecke) and the unit checks (tools/ci/unit.ts, "alts: …").
// The rival has the skill of the middle difficulty and flies pod `podNo` of the track's CI grid; `ai.route` (physics.ts → takesBranch)
// tells it which branch to take. Deterministic: the random numbers of the run come from a fixed seed.
import * as THREE from 'three';
import { DIFFICULTIES, PILOTS, TRACKS } from '../../src/game/data';
import { ciRoster } from './roster';
import type { Path, TrackData } from '../../src/game/trackBuilder';
import { aiInputs, collidePods, respawn, stepPod, HOVER, type PodState } from '../../src/game/physics';
import { effectiveStats } from '../../src/game/settings';

export interface RouteRun {
  /** seconds from the fork to the merge (NaN: the rival never arrived) */
  time: number;
  /** race time at which it died after the fork (0: it did not) */
  crashed: number;
  /** seconds it spent on the branch */
  onBranch: number;
  /** its slowest moment on the branch, m/s */
  vMin: number;
  /** wall and obstacle contacts on the whole run */
  wall: number;
}

export function routeRun(td: TrackData, br: Path, route: number, podNo = 0, trace?: (p: PodState, t: number) => void): RouteRun {
  const random = Math.random; let seed = 1234567; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  try {
    const S = td.main.samples, N = td.N, closed = td.main.closed, def = td.def;
    const diff = (Object.values(DIFFICULTIES) as { skill: number; speed: number }[])[1];
    const lead = Math.min(450, closed ? 450 : br.mainFrom - td.startIdx - 5), spawn = closed ? ((br.mainFrom - lead) % N + N) % N : br.mainFrom - lead;
    const pd = ciRoster(Math.max(0, TRACKS.findIndex(q => q.id === def.id)), false)[podNo], s = S[spawn], gY = s.y + 0.28; // (by id: tools/ci/altplan.ts builds a copy of the track)
    const pilot = PILOTS.find(p => p.id === pd.pilotId) ?? PILOTS[0], skill = diff.skill * (0.7 + 0.3 * pilot.skill);
    const p: PodState = {
      id: 0, isPlayer: false, def: pd, pilot, stats: effectiveStats(pd.id, undefined), name: pilot.name, color: pilot.color,
      pos: new THREE.Vector3(s.x, gY + HOVER, s.z), vel: new THREE.Vector3(s.tx * 90, 0, s.tz * 90), yaw: Math.atan2(s.tx, s.tz), yawRate: 0, steer: 0,
      path: 0, idx: spawn, lat: 0, grounded: true, zeroG: false, air: 0, groundY: gY, prevGroundY: gY, engYL: 0, engYR: 0, engVL: 0, engVR: 0, engPL: 0, engPR: 0,
      input: { throttle: 0, brake: 0, steer: 0, boost: false, airbrake: false, repair: false },
      hpL: 100, hpR: 100, heat: 0, boosting: false, overheat: false, repairing: false, airbraking: false,
      lap: 0, passedMid: true, rel: 0, prog: 0, finished: false, finishTime: 0, lapStart: 0, lapTimes: [],
      dead: 0, invuln: 0, lastSafePath: 0, lastSafeIdx: spawn, wrongWay: 0, roll: 0, pitch: 0, shake: 0, events: [], visual: null,
      ai: { skill, speedF: diff.speed * (0.93 + 0.09 * pilot.skill), lineOff: 0, takeShortcut: false, route, boostUntil: 0, repairMode: false, noiseT: 3, rubber: 1 }, place: 1,
    };
    const pods = [p], main = (q: PodState) => { if (q.path === 0) return q.idx; const pa = td.paths[q.path]; return ((Math.round(pa.mainFrom + (q.idx / (pa.samples.length - 1)) * (pa.mainTo - pa.mainFrom)) % N) + N) % N; };
    let dist = 0, prev = main(p), t = 0, t0 = -1, t1 = -1, crashed = 0, onBranch = 0, vMin = 1e9, wall = 0;
    const d0 = lead, d1 = lead + (br.mainTo - br.mainFrom), h = 1 / 120;
    while (t < 150 && t1 < 0) {
      t += 1 / 60;
      aiInputs(p, td, pods, t, null);
      for (let k = 0; k < 2; k++) { stepPod(p, td, h, t, 1, false); collidePods(pods, t, td); }
      for (const ev of p.events) if (ev.type === 'wall' || ev.type === 'obstacle') wall++;
      p.events.length = 0; trace?.(p, t);
      if (p.dead > 0) { if (t0 >= 0 && !crashed) crashed = t; p.dead -= 1 / 60; if (p.dead <= 0) respawn(p, td); continue; }
      const mi = main(p); let dm = mi - prev; if (closed) dm = ((dm + N / 2) % N + N) % N - N / 2; dist += dm; prev = mi;
      if (t0 < 0 && dist >= d0) t0 = t;
      if (t0 >= 0 && dist >= d1) t1 = t;
      if (t0 >= 0 && p.path === br.id) { onBranch++; vMin = Math.min(vMin, Math.hypot(p.vel.x, p.vel.z)); }
    }
    return { time: t1 < 0 ? NaN : t1 - t0, crashed, onBranch: onBranch / 60, vMin, wall };
  } finally { Math.random = random; }
}
