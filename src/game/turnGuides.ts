import type { Path, Sample, TrackData } from './trackBuilder';

export const GUIDE_WIDTH = 15.6;
export interface Guide {
  path: number; idx: number; turn: 1 | 0 | -1; side: 1 | -1;
  yaw: number; x: number; y: number; z: number;
  /** height of the road's edge beside it (on a lake: of the ice). What stands on the ground never begins lower */ foot: number;
}

function available(s: Sample) {
  return !s.openL && !s.openR && !s.roof && !s.zeroG && !s.gap && !s.ramp && !s.bridge && !s.underpass;
}

/** In the red mesa cutting the first bend fills the silhouette of the portal.
 * Reveal the depth with receding pairs of lamps, not a board across the lane. */
export function galleryGuides(theme: string, path: Path) {
  if (theme !== 'mesa' || path.alt !== 'mine') return [];
  const samples = path.samples, first = samples.findIndex(s => s.tun === 3 && s.roof > 0);
  if (first < 0) return [];
  const frames = [];
  for (let idx = first; idx <= first + 96; idx += 12) {
    const s = samples[idx];
    if (!s?.roof || s.tun !== 3 || s.openL || s.openR) break;
    const ahead = samples[idx + 6];
    let board;
    if (ahead?.roof && Math.abs(ahead.curv) > 1/300) {
      const side = ahead.curv < 0 ? 1 : -1;
      const lat = side * (ahead.hw + 1.59 + Math.max(0, ahead.hw - 13) * 0.08);
      // Tangential, turned slightly towards the approach. Even the leading
      // corner remains on the rock shelf under the full road bank.
      const yaw = Math.atan2(-side * ahead.rx - 0.225 * ahead.tx, -side * ahead.rz - 0.225 * ahead.tz);
      board = { idx: idx + 6, side, yaw, width: 8.4,
        x: ahead.x + lat * ahead.rx, y: ahead.y - lat * ahead.bank + 5.5, z: ahead.z + lat * ahead.rz };
    }
    frames.push({ idx, offset: s.hw + 1.87, board });
  }
  return frames;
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
      const foot = s.lake ? (s.lakeY ?? s.y) + 0.1 : s.y - side * s.hw * s.bank;
      result.push({ path: path.id, idx: i, turn, side, x, y, z, yaw, foot });
      if (turn === 0) straightSide = side === 1 ? -1 : 1;
      last = i;
    }
  }
  return result;
}