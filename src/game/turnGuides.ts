import type { Sample, TrackData } from './trackBuilder';

interface Guide {
  path: number; idx: number; turn: 1 | -1;
  yaw: number; x: number; y: number; z: number;
}

function available(s: Sample) {
  return !s.openL && !s.openR && !s.roof && !s.zeroG && !s.gap && !s.ramp && !s.lake && !s.bridge && !s.underpass;
}

/** The outside of a turn is visible before the apex. Use signed curvature over
 * 52 m, biased toward the exit, so an isolated kink can't flip the arrows. */
export function turnGuides(td: TrackData, clear: (x: number, z: number, r: number, margin: number) => boolean) {
  const result: Guide[] = [];
  for (const path of td.paths) {
    const samples = path.samples, n = samples.length;
    const inset = path === td.main ? 17 : 70;
    let last = -100;
    for (let i = inset; i < n - inset; i += 2) {
      const s = samples[i];
      if (!available(s) || Math.abs(s.curv) < 1/315 || i - last < 18) continue;
      if (path === td.main && (Math.abs(i - td.startIdx) < 70 || Math.abs(i - td.finishIdx) < 70)) continue;
      const turn = s.curv > 0 ? 1 : -1;
      const outerHeight = turn > 0 ? s.hL : s.hR;
      if (outerHeight && !(turn > 0 ? s.rockL : s.rockR)) continue;
      let bend = 0, high = outerHeight, open = true;
      for (let j = i - 8; j <= i + 17; j++) {
        const q = samples[j];
        if (!available(q)) { open = false; break; }
        high = Math.max(high, turn > 0 ? q.hL : q.hR);
        bend += q.curv * turn;
      }
      if (!open || bend < 26/210 || high > 10) continue;
      if (i - last < (bend > 26/110 ? 18 : 25)) continue;
      const offset = -turn * (s.hw + 6.1);
      const x = s.x + s.rx * offset, z = s.z + s.rz * offset;
      if (!clear(x, z, 4.96, 0.06)) continue;
      const y = s.y + turn * s.hw * s.bank + Math.max(5.55, high + 2.44);
      // The front (+Z) points back and a little inwards. Both faces have a
      // positive determinant; reverse the left board's UV, never its mesh.
      const yaw = Math.atan2(s.tx, s.tz) + Math.PI + turn * 0.48;
      result.push({ path: path.id, idx: i, turn, x, y, z, yaw });
      last = i;
    }
  }
  return result;
}