import type { Sample, TrackData } from './trackBuilder';

export const GUIDE_WIDTH = 15.6;
interface Guide {
  path: number; idx: number; turn: 1 | 0 | -1; side: 1 | -1;
  yaw: number; x: number; y: number; z: number;
}

function available(s: Sample) {
  return !s.openL && !s.openR && !s.roof && !s.zeroG && !s.gap && !s.ramp && !s.bridge && !s.underpass;
}

/** The outside of a turn is visible before the apex. Use signed curvature over
 * 52 m, biased toward the exit, so an isolated kink can't flip the arrows. */
export function turnGuides(td: TrackData, clear: (x: number, z: number, r: number, margin: number) => boolean) {
  const result: Guide[] = [];
  for (const path of td.paths) {
    const samples = path.samples, n = samples.length;
    const inset = path === td.main ? 17 : 70;
    let last = -100, straightSide: 1 | -1 = 1;
    for (let i = inset; i < n - inset; i += 2) {
      const s = samples[i];
      if (!available(s) || (!s.lake && Math.abs(s.curv) < 1/315) || i - last < 18) continue;
      if (path === td.main && (Math.abs(i - td.startIdx) < 70 || Math.abs(i - td.finishIdx) < 70)) continue;
      // The open sections include perfectly straight crossings. Never invent
      // a bend there: alternate upward markers on the two edges instead.
      const turn = s.lake && Math.abs(s.curv) < 0.0014 ? 0 : s.curv > 0 ? 1 : -1;
      const side: 1 | -1 = turn === 0 ? straightSide : turn === 1 ? -1 : 1;
      const outerHeight = turn > 0 ? s.hL : s.hR;
      if (outerHeight && !(turn > 0 ? s.rockL : s.rockR)) continue;
      let bend = 0, high = outerHeight, open = true;
      for (let j = i - 8; j <= i + 17; j++) {
        const q = samples[j];
        if (!available(q) || !!q.lake !== !!s.lake) { open = false; break; }
        high = Math.max(high, turn > 0 ? q.hL : q.hR);
        bend += q.curv * turn;
      }
      if (!open || (turn && bend < (s.lake ? 26/980 : 26/210)) || high > 10) continue;
      if (i - last < (s.lake ? (turn ? 37 : 62) : bend > 26/110 ? 21 : 29)) continue;
      const offset = side * (s.hw + 10.6);
      const x = s.x + s.rx * offset, z = s.z + s.rz * offset;
      if (!clear(x, z, GUIDE_WIDTH / 2 + 0.36, 0.1)) continue;
      const y = s.lake ? (s.lakeY ?? s.y) + 6.4 : s.y - side * s.hw * s.bank + Math.max(6.35, high + 2.82);
      // The front (+Z) points back and a little inwards. Both faces have a
      // positive determinant; reverse the left board's UV, never its mesh.
      const yaw = Math.atan2(s.tx, s.tz) + Math.PI - side * (s.lake ? 0.59 : 0.48);
      result.push({ path: path.id, idx: i, turn, side, x, y, z, yaw });
      if (turn === 0) straightSide = side === 1 ? -1 : 1;
      last = i;
    }
  }
  return result;
}