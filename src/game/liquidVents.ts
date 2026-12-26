// ===== What breaks out of a lava lake and a methane lake (plan step 2E, point 5) =====
// Fountains of melt and tongues of burning gas, beside the road and never on it: looks only, no hazard and nothing the rivals know of.
// The places follow the track alone, without the shared stream of random numbers, so that nothing else in a world moves because of them.
import { SURFACES } from './surfaces';
import type { TrackData } from './trackBuilder';

export interface Vent { x: number; y: number; z: number; type: 'lava' | 'flare' }
/** Metres of road between two vents, and how far from the edge of the road they keep (m, from … to). */
export const VENT_GAP = 46, VENT_OFF: [number, number] = [11, 34];

export function liquidVents(td: TrackData): Vent[] {
  const out: Vent[] = [], S = td.main.samples, step = Math.round(VENT_GAP / 2);
  for (let i = 0; i < S.length; i += step) {
    const s = S[i], liquid = s.lake ? SURFACES[s.surf]?.liquid : undefined; if (liquid !== 'lava' && liquid !== 'methane') continue;
    const dice = (k: number) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
    if (dice(1) < 0.22) continue;
    // on the side with room for it; the rim of the lake stays free
    const side = dice(2) < 0.5 ? -1 : 1, room = (side > 0 ? s.lakeR : s.lakeL) ?? 0, far = Math.min(room - 7, VENT_OFF[1]); if (far < VENT_OFF[0]) continue;
    const lat = side * (s.hw + VENT_OFF[0] + dice(3) * (far - VENT_OFF[0]));
    out.push({ x: s.x + s.rx * lat, y: (s.lakeY ?? s.y) - 0.15, z: s.z + s.rz * lat, type: liquid === 'lava' ? 'lava' : 'flare' });
  }
  return out;
}

/** How hard a vent blows at a moment, 0 … 1: it rests, bursts and sinks back, every one in its own time. */
export function ventForce(v: { x: number; z: number; type: string }, time: number): number {
  const own = Math.abs(Math.sin(v.x * 0.0731 + v.z * 0.1137)), period = v.type === 'lava' ? 7 + 6 * own : 9 + 8 * own, t = (time / period + own * 7.3) % 1, up = v.type === 'lava' ? 0.42 : 0.13;
  return t > up ? 0 : Math.min(1, t / (up * 0.14)) * (1 - t / up) ** 0.7;
}
