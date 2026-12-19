import type { TrackData } from './trackBuilder';

export interface Lane {
  x: number; z: number; dx: number; dz: number; half: number; r: number; length: number; y: number;
}

/** Exact distance to the two straight legs and their two semicircular returns. */
export function laneDistance(l: Lane, x: number, z: number) {
  const a = (x-l.x)*l.dx + (z-l.z)*l.dz;
  const b = (z-l.z)*l.dx - (x-l.x)*l.dz;
  return Math.abs(Math.hypot(Math.max(0, Math.abs(a)-l.half), b) - l.r);
}

/** Arc length is in metres; the heading and speed are continuous at each join. */
export function lanePose(l: Lane, distance: number) {
  const s = ((distance % l.length) + l.length) % l.length;
  const sign = s < l.length/2 ? 1 : -1;
  const d = s % (l.length/2), turn = Math.max(0, (d-2*l.half)/l.r);
  const a = sign*(turn ? l.half+l.r*Math.sin(turn) : d-l.half);
  const b = -sign*l.r*Math.cos(turn);
  return {
    x: l.x + l.dx*a - l.dz*b, z: l.z + l.dz*a + l.dx*b,
    yaw: Math.atan2(l.dx,l.dz) - turn + (sign < 0 ? Math.PI : 0),
    bank: Math.min(1, Math.sin(turn)*3.6),
  };
}

type Obstacle = { x: number; z: number; r: number; top: number };

// Fixed depots by station along the lap, not a personal orbit for each craft.
// Choose the lowest clear of three parallel corridors once, before take-off.
export function airRoute(td: TrackData, tier: number, height: (x: number, z: number) => number, tall: Obstacle[]) {
  // Put the first lane across the sightline of the starting straight.
  const station = td.main.samples[tier === 0 ? Math.min(td.N-1,td.startIdx+185) : Math.floor(td.N*[0,0.507,0.803,0.348][tier])];
  const yaw = Math.atan2(station.tx,station.tz) + [0.23,-0.42,0.61,-0.38][tier];
  const dx = Math.sin(yaw), dz = Math.cos(yaw);
  const half = 545 + tier*88, r = 152 + tier*34;
  const length = 4*half + Math.PI*2*r;
  const level = [59,86,111,138][tier];
  let best: Lane | undefined;
  for (const offset of [-1,1,0]) {
    const lane = { x: station.x - dz*offset*r, z: station.z + dx*offset*r, dx,dz,half,r,length,y:station.y+level };
    for (const path of td.paths) for (let i=0; i<path.samples.length; i+=3) {
      const p = path.samples[i];
      if (laneDistance(lane,p.x,p.z) < 125) lane.y = Math.max(lane.y,p.y+p.ramp+level);
    }
    for (let t=0; t<length; t+=26) {
      const p = lanePose(lane,t);
      lane.y = Math.max(lane.y, height(p.x,p.z)+39);
    }
    for (const obj of tall) if (laneDistance(lane,obj.x,obj.z) < obj.r+45) lane.y = Math.max(lane.y,obj.top+32);
    if (!best || lane.y<best.y) best=lane;
  }
  return best!;
}