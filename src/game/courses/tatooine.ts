// ===== What stands in the desert of Tatooine (remake, 2026-12-28) =====
// Three courses, three stories, no part on two of them that is seen from the road at the same size: the wreck of an ore freighter on the
// Boonta-Kessel, the town round the Mos-Espa-Arena, the storm watch along the Dünenpass. All designs are our own (tools/blender/tatooine.py).
// Where everything stands follows from the track alone (`landOf`), so that rocks, animals and stories can keep clear of it. Look only: nothing
// here stands on a road, the ribs of the freighter have their feet beside it.
import { kindAt } from '../cuts';
import { linesOf, SEEN, sightOf, type Thing } from './sight';
import { ownKit, isAlpine } from '../canyon';
import * as THREE from 'three/webgpu';
import { apron, footOf, landSheet, levelGround, masonry, outline, plinth } from '../anchor';
import { kitGeometry, kitPart } from '../kits';
import { CAVES, rockMesh, type Cave } from '../rockParts';
import { TUNNEL_SHOULDER, tunnelProfile, type Sample, type TrackData } from '../trackBuilder';
import { TUNNEL_DECK } from '../physics';
import { addDoline, dolineOf } from './doline';
import { gallery, type Hood, roomOf } from './gallery';
import { dividesOf } from '../caveWall';
import { opened, type Reach } from '../riverCourse';
import { courseTones } from '../surfaces';
import { suiteOf } from '../superworks';
import { beside, h2, LEFT, overRoad, PI, reach, RIGHT, type Input, type Place } from './shared';

interface Spot { /** height of its floor and how far the ground drops away under it, once `settleLand` has looked */ floor?: number; drop?: number; part: string; /** sample of the main road it stands beside */ i?: number; x: number; z: number; yaw: number; k: number; /** metres it keeps free */ r: number; sink?: number; /** leans forward, to the side */ lean?: number; roll?: number; /** height of the road where it belongs to one */ y?: number; /** half its length, for something that lies on the land instead of standing on one spot */ half?: number; /** the way it belongs to, a branch of the course */ way?: number }
const seen = new WeakMap<TrackData, Spot[]>();
const COURSES = ['boonta', 'mosespa', 'dunepass'];
/** Every way beside the main road is a place of its own (issue #33): part, one per so many samples, metres from the road edge, size, metres it
 *  keeps free. The names are those of the ways in data.ts, a way without one is found by its course and kind. */
const DRESS: Record<string, [part: string, every: number, off: number, k: number, r: number, o?: { along?: boolean; sink?: number }][]> = {
  'boonta cut': [['bergung', 74, 8, 0.9, 11], ['rumpfstueck', 52, 7, 0.75, 11]], 'boonta gorge': [['wehr', 170, 8, 1.15, 12], ['rumpfstueck', 230, 8, 0.8, 12], ['quader', 260, 7, 0.9, 10]], 'boonta deck': [['windsaeule', 96, 12, 2.1, 7], ['rohrwerk', 210, 14, 1.2, 13]],
  Kielsteg: [['bergung', 90, 12, 1.2, 13], ['rumpfstueck', 70, 11, 1, 14]], Plattenweg: [['rohrwerk', 80, 11, 1.15, 13], ['glocke', 120, 10, 1, 11]], Tankweg: [['rohrwerk', 62, 10, 1.2, 13], ['windsaeule', 130, 12, 1.9, 7]],
  'mosespa cut': [['bottiche', 78, 7, 0.85, 9], ['nebelharfe', 40, 4, 1.2, 5]], 'mosespa deck': [['windsaeule', 88, 12, 2.0, 7], ['kuppel_a', 190, 16, 1, 16]], Steinbruch: [['derrick', 84, 9, 1.05, 9], ['quader', 46, 6, 1, 10]], Aquädukt: [['nebelharfe', 34, 9, 1.8, 6], ['wehr', 150, 14, 1.1, 12]], Gerberschlucht: [['bottiche', 58, 7, 1, 10], ['quader', 190, 7, 0.8, 9]],
  'dunepass gorge': [['sandzaun', 62, 6, 1, 12, { along: true }], ['rohrwerk', 260, 9, 1, 12]], Rostklamm: [['rohrwerk', 58, 8, 1.15, 13], ['schrott', 96, 8, 1, 13]], Sturmsteg: [['windsaeule', 52, 12, 2.2, 7], ['quader', 180, 12, 1, 10]], Dünenkehle: [['sandzaun', 44, 6, 1.05, 12, { along: true }], ['bergung', 240, 9, 0.9, 11]], Windbrücke: [['windsaeule', 38, 12, 2.4, 7], ['rohrwerk', 210, 14, 1.1, 13]],
  'canopy deck': [['baumhaus_a', 118, 13, 1.7, 13], ['hochsteg', 176, 12, 1.5, 17, { along: true }]], 'canopy gorge': [['samenturm', 124, 7, 1.15, 7], ['harzpresse', 96, 6, 1.3, 6.5]],
};
/** The Kronendach-Ring (step 2OB): share of the course, side of the road. Hamlets of tree houses, walkways between two crowns, and the stone heads with metres from
 *  the edge, size and turn. `LIVED` in riverCourse.ts keeps the open land away from all of them, the unit check `glades:` holds the two together. */
const HAMLETS = [[0.0305, -1], [0.157, 1], [0.18, -1], [0.229, -1], [0.2465, 1], [0.296, -1], [0.337, 1], [0.361, -1], [0.385, 1], [0.4135, -1], [0.432, -1], [0.4725, 1], [0.513, 1], [0.53, 1], [0.641, -1], [0.668, -1], [0.712, -1], [0.817, -1], [0.8455, -1], [0.93, -1]] as const;
const WALKWAYS = [[0.1645, 1], [0.3645, -1], [0.468, 1], [0.7165, -1], [0.881, -1]] as const;
const HEADS = [[0.2365, 1, 17, 1.75, -0.35], [0.15, -1, 18, 1.3, 0.3], [0.6325, 1, 15, 1.2, -0.3], [0.8865, -1, 13, 1.1, 0.3]] as const;
/** what is worth a gap in the forest */
const SHOWN = new Set(['baumhaus_a', 'waldkopf', 'hochsteg', 'pfahlhaus_a', 'stufenbau', 'wendelstein']);
export const onTatooine = (td: TrackData) => COURSES.includes(td.def.id);

export function landOf(td: TrackData): Spot[] {
  let out = seen.get(td); if (out) return out; out = []; seen.set(td, out); const alpine = isAlpine(td.def.id); if (!onTatooine(td) && !alpine && !td.river) return out;
  const all = out, S = td.main.samples, N = S.length, W = (i: number) => S[td.main.closed ? ((Math.round(i) % N) + N) % N : Math.max(0, Math.min(N - 1, Math.round(i)))], roads = td.paths.flatMap(p => p.samples.filter((_, i) => i % 4 === 0));
  /** metres to the nearest road edge */
  const gap = (x: number, z: number) => { let d = 1e9; for (const s of roads) d = Math.min(d, Math.hypot(s.x - x, s.z - z) - s.hw); return d; };
  const calm = (s: Sample) => !s.gap && !s.roof && !s.bridge && !s.underpass && s.ramp === 0 && !s.openL && !s.openR && !s.lake && !s.canyon, free = (x: number, z: number, r: number) => all.every(o => Math.hypot(o.x - x, o.z - z) > (o.r + r) * 0.92);
  /** In the mountains the land breaks away beside the road for whole stretches. One house in five stood down there, up to 67 m deep, out of everybody's
   *  sight, and the tracks looked bare (user, issue #48): what does not fit on the rim goes to the other side of the road */
  const falls = (i: number, side: number) => alpine && kindAt(td.def.id, (((i % N) + N) % N) / N, side > 0 ? 1 : 0) === 'D';
  /** puts a part `off` metres beside the road edge at `f` of the course, further out if there is no room; it looks at the road unless told otherwise */
  const put = (part: string, f: number, side: number, off: number, k: number, r: number, o: Partial<Spot> & { turn?: number; along?: boolean } = {}) => {
    const i = Math.round(f * N), s = W(i); if (off + r > 9 && falls(i, side)) { if (o.along || falls(i, -side)) return false; side = -side; } for (let more = 0; more < 150; more += 12) {
      const p = beside(s, side * (s.hw + off + more)); if (gap(p.x, p.z) < r + 5 || !free(p.x, p.z, r)) continue;
      const yaw = o.along ? Math.atan2(s.tx, s.tz) : Math.atan2(-side * s.rx, -side * s.rz); all.push({ part, i, ...p, yaw: yaw + (o.turn ?? 0), k, r, sink: o.sink, lean: o.lean, roll: o.roll }); return true;
    } return false;
  };
  /** something long beside the road, clear over its whole length */
  const lay = (part: string, i0: number, side: number, off: number, k: number, half: number, wide: number, turn: number, o: Partial<Spot> = {}) => {
    for (let more = 0; more < 220; more += 14) { const s = W(i0), p = beside(s, side * (s.hw + off + more)), yaw = Math.atan2(s.tx, s.tz) + turn, ok = [-1, -0.5, 0, 0.5, 1].every(u => gap(p.x + Math.sin(yaw) * half * u, p.z + Math.cos(yaw) * half * u) > wide + 4); if (ok && free(p.x, p.z, half * 0.8)) { all.push({ part, i: i0, ...p, yaw, k, r: half * 0.8, half, ...o }); return true; } } return false;
  };
  /** the straightest open stretch of `len` samples between two places */
  const straight = (a: number, b: number, len: number) => { let best = -1, least = 1e9; for (let i = Math.round(a * N); i < b * N - len; i += 6) { let bend = 0; for (let j = 0; j <= len; j += 4) { const s = W(i + j); bend = Math.max(bend, calm(s) ? Math.abs(s.curv) * 400 + Math.max(0, s.hw - 40) * 0.1 : 1e6); } if (bend < least) { least = bend; best = i; } } return least < 1e5 ? best : -1; };
  /** a group of parts around a place, the big ones first */
  const cluster = (f: number, wide: number, side: number, near: number, deep: number, list: [string, number, number, number][], seed: number) => { let n = 0; for (const [part, count, k, r] of list) for (let c = 0; c < count; c++, n++) put(part, f + (h2(n, seed) - 0.5) * wide, side || (n % 2 ? 1 : -1), near + r + deep * h2(n, seed + 3) ** 1.4, k * (0.88 + 0.26 * h2(n, seed + 5)), r * k, { turn: (h2(n, seed + 7) - 0.5) * 1.1, sink: part.startsWith('pfahlhaus') ? 1.75 * k : part === 'steg' ? 0.95 * k : undefined }); };

  /** what the ways of the course are dressed with, by the name of the way (data.ts); the plain ones by what they are */
  const ways = () => { for (const p of td.paths.slice(1)) { const D = DRESS[p.name ?? ''] ?? DRESS[`${td.def.id} ${p.alt ?? 'cut'}`]; if (!D) continue; const n = p.samples.length, suite = suiteOf(p); let c = 0; for (const [part, every, off, k, r, o] of D) for (let i = 66 + Math.round(every * 0.4 * h2(p.id, c + 2)); i < n - 66; i += every, c++) { const s = p.samples[i]; if (s.roof || s.gap || suite.some(q => i > q.from - 8 && i < q.from + 20)) continue; const first = c % 2 ? 1 : -1; for (const side of [first, -first]) { let done = false; for (const more of [0, 7, 15]) { const q = beside(s, side * (s.hw + off + more)); if (gap(q.x, q.z) < r * 0.62 + 2.5 || !free(q.x, q.z, r)) continue; all.push({ part, ...q, yaw: (o?.along ? Math.atan2(s.tx, s.tz) + (side > 0 ? 0 : PI) : Math.atan2(-side * s.rx, -side * s.rz)) + (h2(c, 8) - 0.5) * (o?.along ? 0.12 : 0.7), k: k * (0.94 + 0.14 * h2(c, 5)), r, sink: o?.sink, way: p.id }); done = true; break; } if (done) break; } } } };
  if (td.river) {
    // Baroonda (step 2OA, tools/blender/urwald.py): whoever lives here lives from the river. Houses on stilts stand in its coves, their verandas to the
    // water, a landing stage and a lift net beside them, boats at the bank. What was here before them stands where the valley is wide: stepped buildings of
    // limestone and spirals round a spring, held together by roots
    /** at a reach of the river: `u` samples from the middle of a cove, `out` metres behind the end of the flight path, floating at the level of the water */
    const wet = (r: Reach, j: number, bank: number, part: string, out: number, k: number, free0: number, turn = 0) => {
      j = Math.round(j); if (j < 3 || j > r.n - 4) return false; const s = S[r.i0 + j], p = beside(s, r.side * (s.hw + bank + out)); if (gap(p.x, p.z) < free0 * 0.6 + 2 || !free(p.x, p.z, free0)) return false;
      all.push({ part, i: r.i0 + j, ...p, yaw: Math.atan2(-r.side * s.rx, -r.side * s.rz) + turn, k, r: free0, y: r.level[j] - 0.05 }); return true;
    };
    /** keeps an open view: nothing grows on the line from the road to something worth seeing. The driver comes from behind, so it opens towards him */
    const glade = (f: number, sd: number, to: number) => { const i = Math.round(f * N); for (const [back, u] of [[0, 0.35], [10, 0.45], [22, 0.3], [36, 0.18], [0, 0.75]] as const) { const s = W(i - back), p = beside(s, sd * (s.hw + 7 + to * u)); all.push({ part: 'lichtung', i: i - back, ...p, yaw: 0, k: 0, r: 11 }); } };
    /** Nothing grows on the line from the road to a house either. The forest stands so close that every village was hidden until the pod was past it: three
     *  drivers, 50 to 125 m before it, look straight at it */
    const clearings = () => { const cut: Spot[] = []; for (const t of all.slice()) { if (t.i === undefined || t.y !== undefined || !SHOWN.has(t.part)) continue; for (const back of [25, 44, 62]) {
      const e = W(t.i - back), dx = t.x - e.x, dz = t.z - e.z, far = Math.hypot(dx, dz); for (let d = far - t.r * 0.8; d > 14; d -= 10) { const x = e.x + dx * d / far, z = e.z + dz * d / far; if (gap(x, z) < 2) break; if (cut.every(o => Math.hypot(o.x - x, o.z - z) > 6)) cut.push({ part: 'lichtung', i: t.i - back, x, z, yaw: 0, k: 0, r: 8.5 }); } } } all.push(...cut); };
    if (td.def.id === 'canopy') {
      // The ring (step 2OB, tools/blender/kronen.py): who lives here lives in the trees and from them. Round houses on cut stems, walkways of tree discs
      // between two crowns, racks where seeds dry over glowing resin, a press for it. In the coves the houses stand in the water on their own roots. The
      // heads of those who were here before look at the road where the valley opens. Nobody builds where a pod may fly (`opened`)
      const quiet = (f: number, sd: number) => { const i = Math.round(f * N); for (let u = -21; u <= 21; u += 7) if (opened(W(i + u), sd)) return false; return true; };
      td.river.reaches.forEach((r, n) => { for (const [m, c] of r.coves.entries()) {
        const q = (x: number) => h2(n * 7 + m * 3 + x, 43), b = Math.max(c.bank, r.fly[c.at] + 2.4), at = (du: number, part: string, out: number, k: number, f: number, turn = 0) => wet(r, c.at + du, b, part, out, k, f, turn);
        at(-9, 'baumhaus_a', 12.5, 1.35, 10, (q(1) - 0.5) * 0.6); at(9, 'baumhaus_b', 13 + 4 * q(2), 1.35, 9, (q(3) - 0.5) * 0.8); if (c.deep > 24) at(0, 'baumhaus_b', 28, 1.55, 9, (q(4) - 0.5) * 1.2); at(21, 'samenturm', 14, 1.15, 7, q(5) * 6);
      } });
      for (const [f, sd, off, k, turn] of HEADS) if (put('waldkopf', f, sd, off, k, 9.6 * k, { turn, sink: 0.6 * k })) glade(f, sd, 9.6 * k);
      // two of them have sunk into the swamp up to their cheeks, the first one looks at whoever comes out of the bend
      for (const [f, sd, k] of [[0.0725, 1, 1.7], [0.0925, -1, 1.2]] as const) {
        const i = Math.round(f * N), s = W(i), room = (sd > 0 ? s.lakeR : s.lakeL) ?? 0, p = beside(s, sd * (s.hw + Math.max(11 * k, Math.min(30, room * 0.6)))); if (!s.lake || gap(p.x, p.z) < 9 * k || !free(p.x, p.z, 9.6 * k)) continue;
        all.push({ part: 'waldkopf', i, ...p, yaw: Math.atan2(-sd * s.rx, -sd * s.rz) - sd * 0.5, k, r: 9.6 * k, y: (s.lakeY ?? s.y) - 5.4 * k, lean: 0.1, roll: -0.09 * sd });
      }
      HAMLETS.forEach(([f, sd], n) => cluster(f, 0.0085, sd, 5, 14, [['baumhaus_a', 1, 1.3, 10], ['baumhaus_b', 2, 1.22, 8.5], [n % 2 ? 'samenturm' : 'harzpresse', 1, n % 2 ? 1.15 : 1.3, 6.5], [n % 2 ? 'harzpresse' : 'samenturm', n % 3 ? 0 : 1, 1.2, 6.5]], f * 1000));
      for (const [f, sd] of WALKWAYS) if (put('hochsteg', f, sd, 6, 1.3, 15, { along: true, turn: (h2(f * 1000, 5) - 0.5) * 0.3 })) glade(f, sd, 12);
      for (let n = 0; n < 34; n++) { const f = 0.012 + n * 0.0288 + (h2(n, 13) - 0.5) * 0.012, part = ['samenturm', 'baumhaus_b', 'harzpresse'][n % 3]; let sd = h2(n, 17) > 0.5 ? 1 : -1; if (!quiet(f, sd)) sd = -sd; if (quiet(f, sd)) put(part, f, sd, 4 + 9 * h2(n, 19), [1.15, 1.2, 1.35][n % 3], [6.5, 8.5, 6.5][n % 3], { turn: (h2(n, 23) - 0.5) * 0.8 }); }
      ways(); clearings(); return out;
    }
    td.river.reaches.forEach((r, n) => {
      for (const [m, c] of r.coves.entries()) {
        const q = (x: number) => h2(n * 7 + m * 3 + x, 41), b = Math.max(c.bank, r.fly[c.at] + 2.4), at = (du: number, part: string, out: number, k: number, f: number, turn = 0) => wet(r, c.at + du, b, part, out, k, f, turn);
        at(-10, 'pfahlhaus_a', 16.5, 1.55, 14, (q(1) - 0.5) * 0.5); at(8, q(2) > 0.4 ? 'pfahlhaus_b' : 'pfahlhaus_a', 17 + 4 * q(3), 1.5, 13, (q(4) - 0.5) * 0.8); if (c.deep > 24) at(-1, 'pfahlhaus_b', 30, 1.35, 11, (q(5) - 0.5) * 1.2);
        at(21, 'hebenetz', 19, 1.45, 8, (q(6) - 0.5) * 0.5); at(-22, 'steg', 10, 1.3, 8, (q(7) - 0.5) * 0.4);
        // across the road from every village stand the houses of those who keep to the land
        const f = (r.i0 + c.at) / N; put('pfahlhaus_a', f - 0.004, -r.side, 9, 1.5, 14, { sink: 2.6, turn: (q(21) - 0.5) * 0.5 }); put('pfahlhaus_b', f + 0.0025, -r.side, 11, 1.4, 12, { sink: 2.4, turn: (q(22) - 0.5) * 0.8 }); put('steg', f + 0.006, -r.side, 5, 1.2, 8, { sink: 1.1, along: true }); for (let i = 0; i < 4; i++) at(-16 + 9 * i + 4 * q(8 + i), 'boot', 3.8 + 3 * q(12 + i), 1.25, 3.6, PI / 2 + (q(16 + i) - 0.5) * 0.9);
      }
      // (between the coves a boat now and then, tied to the far bank)
      for (let j = 40 + Math.round(30 * h2(n, 5)); j < r.n - 40; j += 62 + Math.round(40 * h2(j, n))) if (r.width[j] > 22) wet(r, j, r.gap[j] + r.width[j], 'boot', -1.6, 1, 4, PI / 2 + (h2(j, 9) - 0.5) * 0.6);
    });
    for (const [f, sd, off, k, turn] of [[0.139, -1, 20, 1.5, 0.2], [0.154, 1, 22, 1.7, -0.3], [0.173, -1, 24, 1.45, 0.4], [0.512, 1, 18, 1.3, -0.2], [0.733, -1, 16, 1.05, 0.3], [0.928, -1, 16, 1.1, -0.3]] as const) if (put('stufenbau', f, sd, off, k, 15 * k, { turn })) glade(f, sd, 15 * k);
    // hamlets between the villages, where the wall steps back
    for (const [f, sd] of [[0.05, -1], [0.095, 1], [0.283, -1], [0.33, 1], [0.452, -1], [0.545, -1], [0.632, 1], [0.683, -1], [0.846, 1], [0.868, -1]] as const) cluster(f, 0.012, sd, 7, 16, [['pfahlhaus_a', 1, 1.5, 14], ['pfahlhaus_b', 2, 1.35, 12], ['steg', 1, 1.1, 8]], f * 1000);
    for (const [f, sd, off, k] of [[0.03, 1, 16, 0.9], [0.131, 1, 24, 1.1], [0.163, 1, 26, 1.2], [0.181, -1, 22, 1], [0.504, -1, 24, 1.1], [0.518, 1, 20, 0.9], [0.727, -1, 14, 0.85], [0.924, -1, 15, 0.9]] as const) put('wendelstein', f, sd, off, k, 9 * k, { turn: h2(f * 100, 3) * 6 });
    clearings(); return out;
  }
  if (alpine) {
    // Ando Prime: a plant that draws heat out of the mountain and keeps the pass open (until 2026-12-31 a monastery in timber and slate; the client: no wooden houses, issue #48), way marks in a loose chain from one end to the other, and wherever the mountains step back a
    // place where people live from the ice: shelters, a drill, a sledge that did not make it. The ring keeps to copper and warm light, the sprint to wind
    const ring = td.def.id === 'frost', big = ring ? [[0.275, 1, 1.25], [0.545, -1, 1.1], [0.905, 1, 1.45]] : [[0.148, -1, 1.3], [0.49, 1, 1.15], [0.79, -1, 1.45]]; for (const [f, sd, k] of big) put('tempel', f, sd, 58, k, 33 * k, { turn: (h2(f * 100, 3) - 0.5) * 0.5 }) || put('tempel', f + 0.02, -sd, 58, k * 0.85, 28 * k, {});
    for (const [f, w, side, n] of ring ? [[0.05, 0.05, 0, 11], [0.16, 0.035, 0, 21], [0.285, 0.05, 0, 31], [0.42, 0.02, 0, 41], [0.545, 0.05, 0, 51], [0.86, 0.05, 0, 61], [0.965, 0.03, 0, 71], [0.715, 0.05, 0, 81], [0.665, 0.03, 0, 91]] : [[0.022, 0.03, 0, 12], [0.145, 0.04, 0, 22], [0.315, 0.05, 0, 32], [0.495, 0.05, 0, 42], [0.665, 0.05, 0, 52], [0.785, 0.06, 0, 62], [0.87, 0.03, 0, 72], [0.235, 0.05, 0, 83], [0.545, 0.03, 0, 93]] as const)
      cluster(f, w, side, 7, 52, [['wohnmodul', n % 3 ? 2 : 1, 1.12, 12.5], ['kernbohrer', n % 20 > 5 || n > 50 ? 0 : 1, 1.15, 13], ['warte', 2 + (n % 3), 1.05, 11], ['schlitten', 1 + (n % 2), 1.05, 8], ['leinen', 2, 1.15, 9], ['schrein', 2, 1.1, 5],
        // (second row, issue #48: what they live from. Water out of the ice, stores off the ground, a fire for whoever the storm has caught)
        ['vorratshaus', 2 + (n % 2), 1.2, 9], ['kufenlager', 1, 1.1, 12], ['windofen', 1, 1.15, 7], [n % 20 < 10 ? 'spiegelkessel' : 'eisernte', 1, 1.2, 13], ['balancesteine', 1, 1.2, 7],
        // (third row, 2026-12-31: what they work with. The ring melts and burns, the sprint sails and cuts slate)
        ...(ring ? [['schmelzturm', 1, 1.15, 12.5], ['eisstapel', 1, 1.1, 9], ['holzmiete', 1, 1.05, 9.5], ['klangtor', n % 20 < 10 ? 1 : 0, 1.15, 10], ['seilwinde', n % 20 < 10 ? 0 : 1, 1.1, 13.5]] : [['eissegler', 2, 1.2, 7.5], ['plattenkran', 1, 1.15, 10], ['leitfeuer', 1, 1.1, 5], ['holzmiete', 1, 1.05, 9.5], ['seilwinde', n % 20 < 10 ? 1 : 0, 1.1, 13.5]]) as [string, number, number, number][]], n);
    for (let n = 0; n < 26; n++) { const f = 0.012 + n * 0.0385 + (h2(n, 13) - 0.5) * 0.016, sd = h2(n, 17) > 0.5 ? 1 : -1; if (n % 3 === 1) put('leinen', f, sd, 5 + 12 * h2(n, 19), 1.1, 8, { along: true, turn: (h2(n, 23) - 0.5) * 0.5 }); else put('schrein', f, sd, 4 + 10 * h2(n, 19), 1 + 0.35 * h2(n, 29), 4.5, {}); }
    // fences that keep the snow off the road, in pairs along the open stretches, and between the places a store or a shelter by itself
    for (let n = 0; n < 15; n++) { const f = 0.027 + n * 0.066 + (h2(n, 51) - 0.5) * 0.02, sd = h2(n, 53) > 0.5 ? 1 : -1, out = 15 + 9 * h2(n, 55); for (const d of [0, 0.0042]) put('schneezaun', f + d, sd, out + (d ? 1.5 : 0), 1.15, 13, { along: true, turn: (sd > 0 ? PI : 0) + (h2(n, 57) - 0.5) * 0.16 }); }
    for (let n = 0; n < 24; n++) { const f = 0.019 + n * 0.0412 + (h2(n, 61) - 0.5) * 0.018, sd = h2(n, 63) > 0.5 ? 1 : -1, q = n % 6; put(['balancesteine', 'vorratshaus', 'balancesteine', 'windofen', 'kufenlager', 'eisernte'][q], f, sd, (q % 2 ? 13 : 7) + 16 * h2(n, 65), 1.1 + 0.25 * h2(n, 67), [7, 10, 7, 8, 13, 14][q], { turn: (h2(n, 69) - 0.5) * 0.9 }); }
    if (!ring) for (let n = 0; n < 22; n++) put('kreisel', 0.03 + n * 0.0435 + (h2(n, 31) - 0.5) * 0.02, n % 2 ? 1 : -1, 16 + 44 * h2(n, 33), 1.25 + 0.6 * h2(n, 35), 6, {});
  } else if (td.def.id === 'boonta') {
    // the freighter came down along the road: stern, ribs of the middle ship over the road, bow
    const LEN = 168, i0 = Math.max(straight(0.7, 0.81, LEN), 0) || straight(0.44, 0.56, LEN);
    if (i0 > 0) {
      for (let k = 0; k < 7; k++) { const s = W(i0 + 14 + k * 23); if (!calm(s)) continue; all.push({ part: k === 2 || k === 5 ? 'rippe2' : 'rippe', i: i0 + 14 + k * 23, x: s.x, z: s.z, y: s.y - s.hw * Math.abs(s.bank) * 0.5 - 0.6 * k, yaw: Math.atan2(s.tx, s.tz) + (h2(k, 4) - 0.5) * 0.1 + (k % 2 ? PI : 0), k: (s.hw + 9.5) / 36, r: 0, roll: (h2(k, 9) - 0.5) * 0.07 }); }
      lay('bug', i0 + LEN + 78, 1, 74, 1.75, 118, 46, 0.32, { sink: 7, lean: -0.05, roll: 0.1 }); for (const [di, sd, t] of [[-66, -1, -0.38], [-66, 1, 0.3], [-110, -1, -0.2], [-110, 1, 0.2], [-30, -1, -0.3], [40, -1, -0.5], [120, -1, 0.4]] as const) if (lay('heck', i0 + di, sd, 60, 1.55, 58, 44, t, { sink: 8, lean: 0.07, roll: -0.12 })) break;
      cluster((i0 + 90) / N, 0.05, 0, 5, 44, [['bergung', 4, 1.05, 12], ['rumpfstueck', 7, 1, 14], ['schrott', 8, 1, 14], ['glocke', 3, 1, 11]], 11);
    }
    cluster(0.075, 0.045, 0, 5, 46, [['glocke', 3, 1.1, 11], ['schrott', 9, 1.1, 14], ['kuppel_a', 2, 1, 16]], 21); cluster(0.33, 0.05, 0, 5, 70, [['nebelharfe', 20, 1.6, 5], ['kuppel_a', 3, 1.05, 16]], 31);
    cluster(0.475, 0.03, -1, 8, 50, [['kuppel_b', 1, 1.1, 27], ['kuppel_a', 3, 1, 16], ['nebelharfe', 5, 1.4, 5]], 41); cluster(0.955, 0.045, 0, 8, 70, [['block_b', 1, 0.8, 34], ['turm', 2, 1.15, 16], ['klipper', 3, 1.25, 20], ['kuppel_b', 2, 1.1, 27], ['kuppel_a', 9, 1.05, 16], ['nebelharfe', 9, 1.4, 5]], 51); cluster(0.6, 0.03, 0, 6, 60, [['nebelharfe', 8, 1.5, 5], ['rumpfstueck', 3, 1, 14], ['schrott', 3, 1, 14], ['kuppel_a', 2, 1, 16]], 57); ways();
  } else if (td.def.id === 'mosespa') {
    // the town comes right up to the road: arcades along the edge (`arcades`), blocks behind them, landing towers over the roofs
    for (const [f, w, n, seed] of [[0.945, 0.075, 15, 61], [0.045, 0.055, 10, 71]] as const) cluster(f, w, 0, 20, 34, [['block_a', n >> 1, 0.95, 33], ['block_b', (n + 1) >> 1, 0.95, 33], ['turm', 3, 1.45, 14], ['kuppel_b', 2, 1.35, 26], ['kuppel_a', 8, 1.15, 16], ['nebelharfe', 6, 1.6, 5]], seed);
    for (const [f, sd] of [[0.88, 1], [0.8855, 1], [0.88, -1], [0.8855, -1]] as const) put('tribuene', f, sd, 19, 1.02, 15, { turn: PI });
    cluster(0.1515, 0.014, 1, 7, 34, [['turm', 1, 1.25, 15], ['kuppel_a', 2, 0.95, 15], ['nebelharfe', 4, 1.35, 5]], 83); // (a landing place in a bay of the ledge)
    cluster(0.84, 0.05, 0, 9, 60, [['klipper', 6, 1.35, 21], ['turm', 2, 1.3, 15], ['kuppel_a', 4, 1, 16], ['nebelharfe', 6, 1.5, 5]], 81); cluster(0.255, 0.035, 0, 8, 50, [['block_b', 1, 0.8, 33], ['kuppel_b', 1, 1.1, 27], ['kuppel_a', 6, 1.05, 16], ['nebelharfe', 8, 1.5, 5]], 91);
    cluster(0.415, 0.035, 0, 8, 50, [['block_a', 1, 0.8, 33], ['kuppel_a', 6, 1.1, 16], ['klipper', 2, 1.3, 21], ['nebelharfe', 9, 1.5, 5]], 101); cluster(0.755, 0.035, 0, 19, 56, [['block_b', 2, 0.85, 33], ['turm', 1, 1.2, 15], ['kuppel_a', 6, 1.05, 16], ['nebelharfe', 6, 1.5, 5]], 111); ways();
  } else {
    for (let n = 0; n < 17; n++) { const f = 0.035 + n * 0.0575 + (h2(n, 3) - 0.5) * 0.02, sd = n % 2 ? 1 : -1; put('pylon', f, sd, 27 + 30 * h2(n, 5), 0.95 + 0.4 * h2(n, 7), 19, { along: true, turn: (sd > 0 ? 0 : PI) + (h2(n, 9) - 0.5) * 0.5, ...(n % 5 === 3 ? { lean: 0.16, roll: 0.12, sink: 9 } : {}) }); }
    lay('pflug', Math.round(0.255 * N), -1, 44, 1.5, 50, 24, 0.4, { sink: 3.5, roll: 0.06 }); lay('pflug', Math.round(0.67 * N), 1, 48, 1.5, 50, 24, -0.5, { sink: 5, lean: -0.07 }); cluster(0.67, 0.035, -1, 8, 50, [['kuppel_a', 5, 1.05, 16], ['nebelharfe', 7, 1.5, 5], ['turm', 1, 1.05, 20]], 121); cluster(0.26, 0.03, 0, 6, 50, [['schrott', 5, 1, 14]], 131); cluster(0.45, 0.03, 0, 8, 60, [['kuppel_a', 3, 1, 16], ['nebelharfe', 6, 1.5, 5]], 137); cluster(0.93, 0.03, 0, 9, 50, [['klipper', 2, 1.3, 21], ['kuppel_a', 4, 1, 16]], 141); for (const [f, sd] of [[0.262, -1], [0.676, 1]] as const) for (let n = 0; n < 2; n++) put('bergung', f + n * 0.012, sd, 10 + 14 * h2(n, 4), 1, 12, { turn: (h2(n, 6) - 0.5) * 0.9 }); ways();
  }
  return out;
}
/** Moves every building to the most level ground near its place, before anything else asks where they stand. Wrecks (`half`) stay: they lie as they fell. */
export function settleLand(td: TrackData, heightAt: (x: number, z: number) => number, edgeDist: (x: number, z: number) => number) {
  const L = landOf(td); if (settled.has(L)) return; settled.set(L, true);
  // (the land knows only the roads that lie on it. A mast of the wind farm looked for level ground, found it under an elevated way and stood in the
  //  middle of its deck: 2026-12-29)
  const decks = td.paths.flatMap(p => p.samples.filter((q, i) => q.bridge && i % 3 === 0)), under = (x: number, z: number, r: number) => decks.some(q => (q.x - x) ** 2 + (q.z - z) ** 2 < (q.hw + r) ** 2);
  for (const s of L) { const K = kitPart(s.part); if (!K || s.y !== undefined || s.half) continue; const q = levelGround(footOf(K.geometry), s, heightAt, (x, z) => edgeDist(x, z) > s.r + 5 && !under(x, z, s.r * 0.62 + 2.5) && L.every(o => o === s || Math.hypot(o.x - x, o.z - z) > (o.r + s.r) * 0.92)); s.x = q.x; s.z = q.z; s.floor = q.y; s.drop = q.drop; }
  if (STOPGAPS[td.def.id]) fillSight(td, L, heightAt, edgeDist, under);
}
/** What closes a stretch where a driver sees nothing: part, scale, metres it keeps free. Ando Prime: the ring melts and burns, the sprint sails and cuts
 *  slate. Baroonda: the river people beside the sprint, the tree people along the ring. */
const STOPGAPS: Record<string, readonly (readonly [part: string, k: number, r: number])[]> = {
  frost: [['schmelzturm', 1.1, 12.5], ['wohnmodul', 1.12, 12.5], ['holzmiete', 1.05, 9.5], ['schrein', 1.35, 8], ['eisstapel', 1.1, 9], ['windofen', 1.2, 8], ['klangtor', 1.15, 10], ['vorratshaus', 1.2, 9.5], ['seilwinde', 1.1, 13.5], ['balancesteine', 1.3, 7], ['schlitten', 1.15, 9], ['warte', 1.05, 11]],
  howler: [['leitfeuer', 1.15, 5.5], ['wohnmodul', 1.12, 12.5], ['eissegler', 1.2, 7.5], ['balancesteine', 1.3, 7], ['plattenkran', 1.15, 10], ['kreisel', 1.5, 6.5], ['holzmiete', 1.05, 9.5], ['schrein', 1.35, 8], ['seilwinde', 1.1, 13.5], ['vorratshaus', 1.2, 9.5], ['windofen', 1.2, 8], ['warte', 1.05, 11]],
  jungle: [['pfahlhaus_b', 1.35, 12], ['wendelstein', 0.95, 8.5], ['pfahlhaus_a', 1.45, 14], ['stufenbau', 0.55, 9]],
  canopy: [['baumhaus_b', 1.22, 8.5], ['samenturm', 1.2, 6.5], ['harzpresse', 1.4, 6.5], ['baumhaus_a', 1.25, 10], ['hochsteg', 1.1, 13]],
};
/** a driver has something to look at from this many lines on (720-line screen) */
const FULL = 42;
/** Both tracks of Ando Prime had more than 200 buildings and looked bare all the same (user, issue #48): counted from the seat, a quarter of the ring and a
 *  third of the sprint had none in view, up to 700 m on end. They stood behind swells, in an abyss, or far out. This drives the course once and sets
 *  something down ahead wherever the view is empty: on ground level enough for it, clear of every road and deck, where the eye really finds it. */
function fillSight(td: TrackData, L: Spot[], heightAt: (x: number, z: number) => number, edgeDist: (x: number, z: number) => number, under: (x: number, z: number, r: number) => boolean) {
  const offers = STOPGAPS[td.def.id], road = td.main, S = road.samples, N = S.length, W = (i: number) => S[road.closed ? ((i % N) + N) % N : Math.max(0, Math.min(N - 1, i))]; if (!offers || !kitPart(offers[0][0])) return;
  const thing = (s: Spot): Thing[] => { const K = kitPart(s.part); return K && (s.drop ?? 0) <= DEEP ? [{ x: s.x, z: s.z, y: s.y ?? s.floor ?? heightAt(s.x, s.z), high: K.size.y * s.k, wide: 2 * Math.max(K.size.x, K.size.z) * s.k, part: s.part }] : []; }, things = L.flatMap(thing);
  for (let i = road.closed ? 0 : 12, n = 0; i < N - (road.closed ? 0 : 40); i += 9) {
    const s = W(i); if (s.roof > 0 || s.gap || s.zeroG || sightOf(road, i, things, heightAt).best >= FULL) continue;
    let best: Spot | null = null, top = SEEN * 1.1;
    // (second round: beside an underpass too. `under` keeps clear of the deck itself; the ring had 336 m with nothing to see where its road runs below a way, 2026-12-31)
    for (let q = 0; q < 8 && !best; q++) {
      const late = q > 3, [part, k0, r0] = offers[(n + q) % offers.length], K = kitPart(part); if (!K) continue; const k = k0 * (0.92 + 0.22 * h2(n, q + 3)), r = r0 * k;
      for (const ahead of [26, 36, 48, 62]) for (const side of h2(n, 11) > 0.5 ? [-1, 1] : [1, -1]) for (const off of [3.5, 9, 17, 27]) {
        const j = i + ahead, e = W(j); if (e.roof > 0 || e.gap || e.zeroG || e.lake || e.bridge || (e.underpass && !late) || e.ramp !== 0 || [-9, 0, 9].some(u => opened(W(j + u), side)) || (!road.closed && j > N - 24)) continue;
        const p = beside(e, side * (e.hw + off + r)); if (edgeDist(p.x, p.z) < r + 3 || under(p.x, p.z, r * 0.7 + 2.5) || L.some(o => Math.hypot(o.x - p.x, o.z - p.z) < (o.r + r) * 0.92)) continue;
        const spot: Spot = { part, i: ((j % N) + N) % N, x: p.x, z: p.z, yaw: Math.atan2(-side * e.rx, -side * e.rz) + (h2(n, 31) - 0.5) * 0.7, k, r }; if (linesOf(road, i, thing(spot)[0], heightAt) < top) continue;
        const g = levelGround(footOf(K.geometry), spot, heightAt, () => false); if (g.drop > 4.5) continue; spot.floor = g.y; spot.drop = g.drop;
        const v = Math.min(linesOf(road, i, thing(spot)[0], heightAt), 1.3 * linesOf(road, i + 9, thing(spot)[0], heightAt)); if (v > top) { top = v; best = spot; }
      }
    }
    if (best) { L.push(best); things.push(...thing(best)); n++; }
  }
}
const settled = new WeakMap<Spot[], boolean>();
/** deeper than this under one side of a house nobody builds a foundation: the place is left empty */
const DEEP = 17;
export interface Hanger { i: number; n: number; side: 1 | -1; seed: number }
const hung = new WeakMap<TrackData, Hanger[]>();
/** What hangs between the walls of the narrowest canyons, one kind per course: the wreck across the gorge, the sails of the shade market, the
 *  mills of the pass. The places follow from the track alone, so that the checks and the stories know them without a world. */
export function hangers(td: TrackData): Hanger[] {
  let out = hung.get(td); if (out) return out; out = []; hung.set(td, out); if (!onTatooine(td)) return out;
  const S = td.main.samples, N = S.length, open = (s: Sample) => !s.roof && !s.bridge && !s.underpass && !s.gap, L = (s: Sample) => s.hL > 14 && !s.rockL, R = (s: Sample) => s.hR > 14 && !s.rockR, both = (i: number) => { const s = S[((i % N) + N) % N]; return open(s) && L(s) && R(s); };
  if (td.def.id === 'boonta') { let at = -1, most = 5; for (const [a, b] of [[0.105, 0.122], [0.856, 0.886], [0.138, 0.156]]) for (let i = Math.round(a * N); i < b * N; i += 3) { let n = 0; for (let j = -18; j <= 18; j += 4) if (both(i + j)) n++; if (n > most) { most = n; at = i; } } if (at >= 0) out.push({ i: at, n: 0, side: 1, seed: 1 }); } else if (td.def.id === 'mosespa') {
    for (const [a, b, seed] of [[0.4385, 0.4545, 5], [0.521, 0.543, 9], [0.566, 0.606, 13]] as const) for (let i = Math.round(a * N), n = 0; i < b * N; i += 6 + Math.round(7 * h2(n, seed)), n++) if (both(i)) out.push({ i, n, side: 1, seed });
  } else { let last = -1e9, n = 0; for (let i = 20; i < N - 20; i += 4) { if (i - last < 44 + 62 * h2(n, 3)) continue; const free = (k: number, side: number) => { const s = S[i + k]; return open(s) && (side > 0 ? R(s) : L(s)); }, ok = (side: number) => [-8, -4, 0, 4, 8].every(k => free(k, side)), first = n % 2 ? LEFT : RIGHT, side = ok(first) ? first : ok(-first) ? -first : 0; if (!side) continue; out.push({ i, n, side: side as 1 | -1, seed: 3 }); last = i; n++; } }
  return out;
}
/** samples of the main road where the courses of the desert have something of their own to look at */
export const landMarks = (td: TrackData): number[] => [...hangers(td).map(h => h.i), ...landOf(td).filter(s => s.i !== undefined && s.k * (s.r || 20) > (isAlpine(td.def.id) || td.river ? 4 : 12)).map(s => s.i!)];
/** The arcades of Mos Espa: one bay of 24 m each, from sample `i` to `i + 12`, on one side of the road. */
const rows = new WeakMap<TrackData, { i: number; side: number }[]>();
export function arcades(td: TrackData): { i: number; side: number }[] {
  let out = rows.get(td); if (out) return out; out = []; rows.set(td, out); if (td.def.id !== 'mosespa') return out;
  const S = td.main.samples, N = S.length, roads = td.paths.flatMap(p => p.samples.map((s, j) => ({ s, j, main: p === td.main })).filter((_, j) => j % 3 === 0)), fits = (i: number, side: number) => { for (let j = i; j <= i + 12; j++) { const s = S[(j + N) % N]; if (s.gap || s.roof || s.bridge || s.underpass || s.ramp || s.lake || s.canyon || s.openL || s.openR || Math.abs(s.curv) > 0.0045) return false; } const m = S[(i + 6) % N], p = beside(m, side * (m.hw + 8)); return roads.every(q => (q.main && Math.min(Math.abs(q.j - i - 6), N - Math.abs(q.j - i - 6)) < 60) || Math.hypot(q.s.x - p.x, q.s.z - p.z) > q.s.hw + 15); };
  for (const [a, b] of [[0.902, 0.99], [0.0125, 0.074], [0.752, 0.768]]) for (const side of [-1, 1]) for (let i = Math.round(a * N); i + 12 <= b * N; i += 12) if (fits(i, side) && h2(i, side + 5) > 0.07) out.push({ i, side });
  return out;
}
/** where the arcades stand there is no edge of rock */
export interface Lane { i: number; side: number; part: string; /** stands this far back from the edge, metres */ back: number; /** runs the other way */ turned: boolean }
const LANE = ['gasse_lauben', 'gasse_hof', 'gasse_treppe', 'gasse_kontor', 'gasse_tanks', 'gasse_ruine'];
/** Which house stands where in the rows of the town (2026-12-29, issue #33: two wall panels in turn, eight metres deep, looked half finished).
 *  Neighbours are never alike, and a row does not stop, it runs out: a wall that crumbles, a well under a sail, stones in the sand. */
export function lanes(td: TrackData): Lane[] {
  const N = td.main.samples.length, all = arcades(td), out: Lane[] = []; let last = -1, before = -1;
  for (const side of [-1, 1]) { const row = all.filter(a => a.side === side), at = new Set(row.map(a => a.i)); row.forEach(({ i }, n) => { const opens = !at.has(i - 12) && !at.has(i - 12 + N), ends = !at.has(i + 12) && !at.has((i + 12) % N); let k = Math.floor(h2(i, side * 3 + 17) * LANE.length); while (k === last || k === before) k = (k + 1) % LANE.length; const edge = opens || ends; if (!edge) { before = last; last = k; } out.push({ i, side, part: edge ? 'gasse_ende' : LANE[k], back: edge ? 0 : 0.3 + 2.2 * h2(n, side + 41), turned: side > 0 ? ends : opens }); }); }
  return out;
}
export function builtUp(td: TrackData): (s: Sample, side: number) => boolean { const on = [new Set<Sample>(), new Set<Sample>()], S = td.main.samples; for (const { i, side } of arcades(td)) for (let j = i; j <= i + 12; j++) on[side > 0 ? 1 : 0].add(S[j % S.length]); return (s, side) => on[side > 0 ? 1 : 0].has(s); }
export const landPlaces = (td: TrackData): Place[] => landOf(td).filter(s => s.r > 0).map(s => ({ x: s.x, z: s.z, r: s.r }));

/** A vault lined with a drawn relief: `x` 0 … 60 of the part runs over the arch, `y` into the room, `z` along the road. */
function lining(o: Input, S: Sample[], ra: number, rb: number, part: string, holes: { i: number; lat: number; along: number; across: number }[], at: THREE.Vector3): THREE.BufferGeometry[] {
  const K = kitPart(part); if (!K || !o.arc) return []; const n = K.pos.length / 3, ARC = o.arc, last = ARC.length - 1, out: THREE.BufferGeometry[] = [], arc = (a: number) => { const q = Math.max(0, Math.min(last - 1e-6, a * last)), i = Math.floor(q), f = q - i; return [ARC[i][0] + (ARC[i + 1][0] - ARC[i][0]) * f, ARC[i][1] + (ARC[i + 1][1] - ARC[i][1]) * f]; };
  for (let from = ra + 1; from < rb - 3; from += 12) {
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), lat = new Float32Array(n), high = new Float32Array(n), along = new Float32Array(n);
    for (let v = 0; v < n; v++) {
      const a = Math.max(0, Math.min(1, K.pos[v * 3] / 60)), i = Math.min(rb - 0.01, from + K.pos[v * 3 + 2] / 2), j = Math.floor(i), f = i - j, A = S[j], B = S[Math.min(S.length - 1, j + 1)], m = (p: number, q: number) => p + (q - p) * f, Wd = m(A.hw, B.hw) + TUNNEL_SHOULDER, H = m(A.roof || B.roof, B.roof || A.roof);
      const [u0, v0] = arc(Math.max(0, a - 0.006)), [u1, v1] = arc(Math.min(1, a + 0.006)), [u, w] = arc(a); let tx = (u1 - u0) * Wd, ty = (v1 - v0) * H; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; let nx = -ty, ny = tx; if (nx * -u * Wd + ny * (H * 0.45 - w * H) < 0) { nx = -nx; ny = -ny; }
      const d = K.pos[v * 3 + 1] + 0.42, x = u * Wd + nx * d, y = w * H + ny * d, rx = m(A.rx, B.rx), rz = m(A.rz, B.rz), bank = m(A.bank, B.bank), px = m(A.x, B.x) + rx * x, py = m(A.y + A.ramp, B.y + B.ramp) - x * bank + y, pz = m(A.z, B.z) + rz * x;
      pos[v * 3] = px - at.x; pos[v * 3 + 1] = py - at.y; pos[v * 3 + 2] = pz - at.z; lat[v] = x; high[v] = w; along[v] = from + K.pos[v * 3 + 2] / 2;
      const a1 = K.nor[v * 3], a2 = K.nor[v * 3 + 1], a3 = K.nor[v * 3 + 2], sx = tx * a1 + nx * a2, sy = ty * a1 + ny * a2; nor[v * 3] = rx * sx + A.tx * a3; nor[v * 3 + 1] = sy; nor[v * 3 + 2] = rz * sx + A.tz * a3;
    }
    const idx: number[] = []; for (let t = 0; t < K.idx.length; t += 3) {
      const [a, b, c] = [K.idx[t], K.idx[t + 1], K.idx[t + 2]]; if (Math.max(along[a], along[b], along[c]) > rb - 0.6) continue; const i = (along[a] + along[b] + along[c]) / 3, q = (lat[a] + lat[b] + lat[c]) / 3;
      if (high[a] > 0.5 && holes.some(h => ((i - h.i) / (h.along * 1.12)) ** 2 + ((q - h.lat) / (h.across * 1.12)) ** 2 < 1)) continue; idx.push(a, c, b);
    }
    out.push(kitGeometry({ pos, nor, uv: K.uv, tint: K.tint, mask: K.mask, idx: new Uint32Array(idx) }));
  }
  return out;
}

/** the roofed stretches of the main road that are no caves of the old kind, in the order of the race */
export function roofs(S: Sample[], /** also the caves */ all = false): [number, number][] { const out: [number, number][] = [], on = (s: Sample) => s.roof > 0 && (all || s.tun !== 3); for (let i = 0; i < S.length; i++) { if (!on(S[i])) continue; const a = i; while (i < S.length - 1 && on(S[i + 1])) i++; out.push([a, i]); } return out; }
/** What the `n`th of them is lined with. No two courses share a cave, and the five passages of the Boonta-Kessel are five different ones: the hull
 *  of the freighter, the washed-out cave, the old water house, the reef of a sea that is gone, and the salt workings right before the salt pan. */
/** The ways beside the main road: five passages, five ways to make one (gaenge.py). They used to be the same smooth tube in three colours. */
const SIDE_CAVES: Record<string, Cave> = { Rohrgang: CAVES.bohr, Erzgang: CAVES.ader, Sturmkeller: CAVES.wind, Mühlgang: CAVES.quader, Krugkeller: CAVES.krug };
export const sideCaveOf = (path: { id: number; name?: string }): Cave | null => (path.id && SIDE_CAVES[path.name ?? '']) || null;
export const sideCaveNames = () => Object.keys(SIDE_CAVES);
/** the outside of the skin `buildTunnel` lays round a side way, metres beyond the plain tube */
export const SKIN = 0.9;
/** The hood of rock over a side way as `buildTunnel` heaps it up: level on top, a slope to both sides, cut short where another road passes. */
export function hoodOf(td: TrackData, path: { samples: Sample[] }): Hood {
  const S = path.samples, roads: { q: Sample; own: number }[] = [], known = new Map<number, number>(); for (const p of td.paths) for (let j = 0; j < p.samples.length; j += 2) roads.push({ q: p.samples[j], own: p.samples === S ? j : -1 });
  const top = (s: Sample) => Math.max(s.hw + 1.5, s.hw + TUNNEL_SHOULDER - 1.5), foot = (i: number, side: number) => {
    const k = Math.max(0, Math.min(S.length - 1, Math.round(i / 3) * 3)), key = k * 2 + (side > 0 ? 1 : 0), old = known.get(key); if (old !== undefined) return old; const s = S[k], dw = top(s); let to = dw + 12 + (s.roof + TUNNEL_DECK) * 0.5;
    const near = roads.filter(({ q, own }) => (own < 0 || Math.abs(own - k) > 90) && (q.x - s.x) ** 2 + (q.z - s.z) ** 2 < (to + q.hw + 4) ** 2);
    while (to > dw + 0.6 && near.some(({ q }) => Math.hypot(q.x - s.x - s.rx * side * to, q.z - s.z - s.rz * side * to) < q.hw + 1.6)) to -= 0.5; known.set(key, to); return to;
  };
  return {
    inside(i, lat, up) {
      const s = S[Math.max(0, Math.min(S.length - 1, Math.round(i)))], D = s.roof + TUNNEL_DECK, w = Math.abs(lat), dw = top(s), e = SKIN - 0.3; if (up > D - 0.25) return false;
      if (w < s.hw + TUNNEL_SHOULDER + e && up <= 1.4 + (s.roof - 1.5 + e) * tunnelProfile(w / (s.hw + TUNNEL_SHOULDER + e))) return true; // (beyond the skin the slope decides: a "no" here drew the foot of every cave in)
      return w <= dw + (foot(i, lat < 0 ? -1 : 1) - dw) * Math.min(1, Math.max(0, (D - up) / (D + 1.5))) - 0.5;
    },
    room(side, from, to) { let least = 1e9; for (let i = from; i <= Math.min(S.length - 1, to); i += 6) least = Math.min(least, foot(i, side)); return least; },
  };
}
/** every stretch of a way that has a roof, whatever kind of tunnel it is */
export function covered(S: Sample[]): [number, number][] { const out: [number, number][] = []; for (let i = 0; i < S.length; i++) { if (!(S[i].roof > 0)) continue; const a = i; while (i < S.length - 1 && S[i + 1].roof > 0) i++; if (i - a >= 8) out.push([a, i]); } return out; }
/** The pass and the Arena have four passages each, and every one of them is something else (saele.py). Three of four used to be the same tube with the
 *  same lining. The two linings are kept for one passage each: the storm walls of the pass, the reliefs of the city. */
const MAIN_CAVES: Record<string, (Cave | null)[]> = { mosespa: [CAVES.kachel, CAVES.saeulen, CAVES.gang, null], dunepass: [CAVES.orgel, CAVES.spalt, CAVES.kristall, null],
  // (Ando Prime, 2026-12-29: the third passage of the ring is the avalanche gallery of frost.ts. Mirrored and turned the pieces of one hall never read the same)
  frost: [CAVES.firn, CAVES.stufen, null, CAVES.firn, CAVES.zapfen], howler: [CAVES.klemm, CAVES.zapfen, CAVES.klemm, CAVES.firn, CAVES.zapfen],
  // (Baroonda, 2026-12-31: roots, a flood tube, roots, a flood tube, and the great cave with its sinkhole)
  canopy: [CAVES.wurzel, CAVES.spuel, CAVES.wurzel, CAVES.spuel, CAVES.dom] };
/** the tubes that leave the great cave and come back to it: the water made them */
const BRANCH: Record<string, Cave> = { canopy: CAVES.spuel };
/** worlds beside the desert whose passages are halls from Blender */
export const hasHalls = (td: TrackData) => ownKit(td.def.id) && !!MAIN_CAVES[td.def.id];
export const caveOf = (td: TrackData, n: number): Cave | null => MAIN_CAVES[td.def.id] ? MAIN_CAVES[td.def.id][n] ?? null : td.def.id === 'boonta' ? [null, CAVES.klamm, CAVES.zisterne, CAVES.riff, CAVES.salz][n] ?? null : null;
/** Does the rock of the hall from sample `ra` on give way to side passages? (Until 2026-12-31 only in the jungle: on Ando Prime the driver of the side way
 *  flew through the wall of the hall, unseen from behind, issue #48.) */
export const hallOpens = (td: TrackData, ra: number) => td.main.samples[ra].tun === 3 && td.paths.some(p => p.isCave);
/** The great caves of a course as they are built, for whoever has to end at their walls. Empty until the rock is loaded. */
export function hallRooms(td: TrackData): ((x: number, y: number, z: number, m: number) => boolean)[] {
  if (!hasHalls(td)) return []; const S = td.main.samples;
  return roofs(S, true).flatMap(([ra, rb], n) => { const C = S[ra].tun === 3 ? caveOf(td, n) : null; return C && rockMesh(C.rock) && rb - ra >= 8 ? [roomOf(C, S, ra, rb)] : []; });
}
/** where the plain tube has to stay away, because the bays of the cave are deeper; it stays at both mouths */
export function deepRuns(td: TrackData, path: { id: number; name?: string; samples: Sample[]; isCave?: boolean } = td.main): [number, number][] {
  if (path.id && path.isCave && hasHalls(td)) { const C = BRANCH[td.def.id]; return C && rockMesh(C.rock) ? [[-1, path.samples.length]] : []; }
  if (path.id) { const C = onTatooine(td) ? sideCaveOf(path) : null; return C && rockMesh(C.rock) ? covered(path.samples).map(([a, b]) => [a + 4, b - 4]) : []; }
  return (onTatooine(td) || hasHalls(td)) && rockMesh('zisterne') ? roofs(td.main.samples, hasHalls(td)).map(([a, b], n) => [a + 4, b - 4, caveOf(td, n)?.deep ? 1 : 0] as const).filter(r => r[2]).map(([a, b]) => [a, b]) : []; }

export class Umland {
  /** roofed stretches that bring their own lamps */ readonly galleries: { S: Sample[]; a: number; b: number }[] = [];
  readonly group = new THREE.Group(); private readonly gone: { dispose(): void }[] = []; private readonly things: { m: THREE.Object3D; x: number; z: number; far: number }[] = []; private readonly rotors: { m: THREE.Object3D; speed: number; from: number }[] = [];
  constructor(o: Input, skylights: (ra: number, rb: number) => { i: number; lat: number; along: number; across: number }[]) {
    const { td, heightAt, edgeDist } = o, S = td.main.samples, N = S.length, G = this.group, solid = o.skins.solid; G.name = 'Umland'; const desert = onTatooine(td); if (!desert) this.halls(o);
    const show = (g: THREE.BufferGeometry, name: string) => { const m = new THREE.Mesh(g, solid); m.name = name; m.castShadow = m.receiveShadow = true; G.add(m); return m; };
    const stones = masonry(), sheets: NonNullable<ReturnType<typeof apron>>[] = [], tone = (courseTones(td.def.id)?.wall ?? ['', desert ? '#b89a70' : '#8b857c'])[1], rgb = [1, 3, 5].map(k => Math.round(Math.pow(parseInt(tone.slice(k, k + 2), 16) / 255, 1.1) * 235)) as [number, number, number];
    for (const s of landOf(td)) {
      const K = kitPart(s.part); if (!K || (s.drop ?? 0) > DEEP) continue; const m = show(K.geometry, s.part), r = Math.max(4, s.r * 0.55), g = s.y ?? s.floor ?? (s.half ? [-0.8, -0.4, 0, 0.4, 0.8].reduce((t, u) => t + heightAt(s.x + Math.sin(s.yaw) * s.half! * u, s.z + Math.cos(s.yaw) * s.half! * u) / 5, 0) : Math.min(heightAt(s.x, s.z), heightAt(s.x + r, s.z), heightAt(s.x - r, s.z), heightAt(s.x, s.z + r), heightAt(s.x, s.z - r)) + 0.3);
      m.position.set(s.x, g - (s.sink ?? 0), s.z); m.rotation.set(s.lean ?? 0, s.yaw, s.roll ?? 0, 'YXZ'); m.scale.setScalar(s.k); if (s.part === 'bug') m.translateZ(-62 * s.k); if (s.part === 'heck') m.translateZ(-34 * s.k);
      this.things.push({ m, x: s.x, z: s.z, far: (430 + Math.max(K.size.x, K.size.y, K.size.z) * s.k * (desert || td.river ? 15 : 60)) ** 2 }); // (the walls of the canyon hide the rest, in the mountains one sees far)
      if (s.part === 'windsaeule') { const W2 = kitPart('windlaeufer'); if (W2) { const t = show(W2.geometry, 'Windlaeufer'); t.position.copy(m.position); t.scale.copy(m.scale); this.rotors.push({ m: t, speed: 0.85 + 0.9 * h2(s.x, s.z), from: h2(s.z, 3) * 6 }); this.things.push({ m: t, x: s.x, z: s.z, far: 1500 ** 2 }); } }
      if (s.part === 'kreisel') { const W2 = kitPart('kreisellauf'); if (W2) { const t = show(W2.geometry, 'Windkreisel'); t.position.copy(m.position); t.position.y += 8 * s.k; t.scale.copy(m.scale); this.rotors.push({ m: t, speed: (1.5 + 1.4 * h2(s.x, s.z)) * (h2(s.z, 7) > 0.5 ? 1 : -1), from: h2(s.z, 3) * 6 }); this.things.push({ m: t, x: s.x, z: s.z, far: 1700 ** 2 }); } }
      if (s.y !== undefined) continue; m.updateMatrixWorld(true);
      // what the ground leaves open under it is walled up, and sand lies against every foot (anchor.ts)
      const F = footOf(K.geometry), wreck = !!s.half, thin = s.part === 'nebelharfe' || s.part === 'pylon' || s.part === 'windsaeule' || s.part === 'derrick' || s.part === 'schrein' || s.part === 'leinen' || s.part === 'kreisel', floor = g - (s.sink ?? 0), seed = s.x * 0.37 + s.z * 0.11; if (!wreck && (s.drop ?? 0) > 0.5) plinth(stones, outline(F, m.matrixWorld, thin ? 0.7 : 1.1), floor + 0.12, heightAt, { tone: rgb }, seed);
      const wide = wreck ? 9 : thin ? 3.4 : 5.5, h = outline(F, m.matrixWorld, wreck ? 0.2 : (s.drop ?? 0) > 0.5 ? 1.5 : 0.5, wreck ? 4 : 2.2); if (h.some(([x, z]) => edgeDist(x, z) < wide * 1.5 + 1)) continue;
      const a = apron(h, (x, z) => Math.min(floor + 0.2, heightAt(x, z) + (wreck ? 2.6 : 0.7)), heightAt, wreck ? 1.7 : 0.75, wide, seed); if (a) sheets.push(a);
    }
    const flipped = new Map<string, THREE.BufferGeometry>(), turn = (part: string, g: THREE.BufferGeometry) => { let f = flipped.get(part); if (!f) { flipped.set(part, (f = this.keep(g.clone()))); const P = f.attributes.position as THREE.BufferAttribute, Q = f.attributes.normal as THREE.BufferAttribute, I = f.index!; for (let v = 0; v < P.count; v++) { P.setZ(v, 24 - P.getZ(v)); Q.setZ(v, -Q.getZ(v)); } for (let t = 0; t < I.count; t += 3) { const x = I.getX(t + 1); I.setX(t + 1, I.getX(t + 2)); I.setX(t + 2, x); } f.computeBoundingSphere(); f.computeBoundingBox(); } return f; };
    for (const { i, side, part, back, turned } of desert ? lanes(td) : []) {
      const K = kitPart(part); if (!K) break; const a = S[i], b = S[(i + 12) % N], edge = (s: Sample) => { const p = beside(s, side * (s.hw + 0.9 + back)); return new THREE.Vector3(p.x, s.y + s.ramp - side * s.hw * s.bank - 0.15, p.z); }, from = side > 0 ? edge(b) : edge(a), d = (side > 0 ? edge(a) : edge(b)).sub(from), flat = Math.hypot(d.x, d.z);
      const m = show(turned ? turn(part, K.geometry) : K.geometry, 'Gasse'); m.position.copy(from); m.rotation.set(-Math.atan2(d.y, flat), Math.atan2(d.x, d.z), 0, 'YXZ'); m.scale.z = Math.hypot(flat, d.y) / 24 + 0.004; this.things.push({ m, x: from.x, z: from.z, far: 1700 ** 2 });
      // (2026-12-29: behind the rows the land falls away, their backs hung up to 14 m in the air. The rock they stand on is walled up like that of every house)
      m.updateMatrixWorld(true); const F = footOf(K.geometry), low = Math.min(a.y + a.ramp - side * a.hw * a.bank, b.y + b.ramp - side * b.hw * b.bank); plinth(stones, outline(F, m.matrixWorld, 0.5), low - 0.55, (x, z) => (edgeDist(x, z) < 0.6 ? low : heightAt(x, z)), { tone: rgb }, i * 0.7 + side);
    }
    if (stones.idx.length) show(this.keep(kitGeometry({ pos: new Float32Array(stones.pos), nor: new Float32Array(stones.nor), uv: new Float32Array(stones.uv), tint: new Uint8Array(stones.tint), mask: new Uint8Array(stones.mask), idx: new Uint32Array(stones.idx) })), 'Grundmauern');
    const sheet = o.land ? landSheet(sheets) : null; if (sheet) { const m = new THREE.Mesh(this.keep(sheet), o.land!); m.name = 'Anwehung'; m.receiveShadow = true; G.add(m);
    }
    if (!desert) return; // (the rest is built for the desert)
    // One landmark per course that hangs between the walls of its narrowest canyon and is found nowhere else (`hangers`).
    const wall = overRoad(o.faceOf), seen2 = (m: THREE.Object3D, s: Sample, far: number) => this.things.push({ m, x: s.x, z: s.z, far: far ** 2 });
    /** where the walls stand `y` metres above the road, left and right of its middle */
    const span = (s: Sample, y: number): [number, number] => { const l = wall(s, LEFT), r = wall(s, RIGHT); return [-s.hw - (l ? reach(l, Math.min(y, l[l.length - 1] - 1)) : 6), s.hw + (r ? reach(r, Math.min(y, r[r.length - 1] - 1)) : 6)]; };
    for (const { i, n, side, seed } of hangers(td)) {
      const s = S[i];
      if (td.def.id === 'boonta') { // the stern of the freighter came down across the gorge and has been stuck there ever since
        const K = kitPart('heck'); if (!K) break; const w = span(s, 32), k = (w[1] - w[0] + 10) / 67, m = show(K.geometry, 'Wrackriegel'), p = beside(s, (w[0] + w[1]) / 2); m.position.set(p.x, s.y + s.ramp + 22.5 + 4 * k, p.z); m.rotation.set(-0.07, Math.atan2(s.rx, s.rz), 0.1, 'YXZ'); m.scale.setScalar(k); m.translateZ(-33.5 * k); seen2(m, s, 2600);
      } else if (td.def.id === 'mosespa') { // the shade market: sails from wall to wall over the road
        const y = (seed === 5 ? 27 : 21) + 16 * h2(n, seed + 1), w = span(s, y), K = kitPart(h2(n, seed + 2) > 0.45 ? 'segel_a' : 'segel_b'); if (!K) break; if (w[1] - w[0] > 78) continue; const p = beside(s, (w[0] + w[1]) / 2), m = show(K.geometry, 'Sonnensegel');
        m.position.set(p.x, s.y + s.ramp + y, p.z); m.rotation.set((h2(n, seed + 3) - 0.5) * 0.3, Math.atan2(s.tx, s.tz) + (h2(n, seed + 4) - 0.5) * 0.26 + (n % 2 ? PI : 0), (h2(n, seed + 5) - 0.5) * 0.16, 'YXZ'); m.scale.set((w[1] - w[0]) / 47, 1, 0.72 + 0.62 * h2(n, seed + 6)); seen2(m, s, 1500);
      } else { // the mills of the pass: upright rotors in the wind that the narrows squeeze out
        const arm = kitPart('klammarm'), rotor = kitPart('klammrad'), f = wall(s, side); if (!arm || !rotor) break; if (!f) continue; const k = 1 + 0.25 * h2(n, 5), y = Math.max(17, Math.min(21 + 7 * h2(n, 7), f[f.length - 1] - 20 * k)), lat = side * (s.hw + Math.max(reach(f, y), reach(f, Math.min(f[f.length - 1] - 1, y + 25 * k)) - 5)), p = beside(s, lat), dx = -side * s.rx, dz = -side * s.rz, h = s.y + s.ramp + y;
        const m = show(arm.geometry, 'Klammarm'); m.position.set(p.x, h, p.z); m.rotation.y = Math.atan2(-dz, dx); m.scale.setScalar(k); seen2(m, s, 1500);
        const q = show(rotor.geometry, 'Klammrad'); q.position.set(p.x + dx * 13 * k, h + 0.6 * k, p.z + dz * 13 * k); q.scale.setScalar(k); this.rotors.push({ m: q, speed: (1.3 + 0.9 * h2(n, 9)) * (n % 2 ? -1 : 1), from: 6 * h2(n, 11) }); seen2(q, s, 1500);
      }
    }
    // gates of start and finish
    for (const i of td.main.closed ? [td.startIdx] : [td.startIdx, td.finishIdx]) { const K = kitPart(`tor_${td.def.id}`), s = S[i]; if (!K) continue; const m = show(K.geometry, 'Tor'); m.position.set(s.x, s.y, s.z); m.rotation.y = Math.atan2(s.tx, s.tz); m.scale.set((s.hw + 2) / 38, 1, 1); }
    // marks along the open road, on the outside of bends and at uneven distances
    { const K = kitPart('poller'), list: THREE.Matrix4[] = [], q = new THREE.Quaternion(); if (K) { for (let i = 40, n = 0; i < N - 40; i += Math.abs(S[i].curv) > 0.0025 ? 11 + Math.round(5 * h2(n, 6)) : 26 + Math.round(38 * h2(n, 6)), n++) { const s = S[i], side = s.curv > 0.0015 ? -1 : s.curv < -0.0015 ? 1 : n % 2 ? 1 : -1, wall = side > 0 ? s.wallR : s.wallL; if (!(side > 0 ? s.rockR : s.rockL)) continue; const p = beside(s, side * (wall + 2.4 + 3 * h2(n, 8))); if (edgeDist(p.x, p.z) < 1.2) continue; q.setFromEuler(new THREE.Euler((h2(n, 1) - 0.5) * 0.34, h2(n, 2) * 6.28, (h2(n, 3) - 0.5) * 0.34)); const floor = heightAt(p.x, p.z), lift = Math.max(0, s.y + s.ramp - side * s.hw * s.bank + 0.9 - floor); if (lift > 3.4) continue; list.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, floor, p.z), q, new THREE.Vector3(1.35, 1.35 + 0.5 * h2(n, 4) + lift / Math.max(1, K.size.y), 1.35))); } // (the post is as much longer as the land lies below the road: it used to stand on nothing)
      const m = new THREE.InstancedMesh(K.geometry, solid, Math.max(1, list.length)); list.forEach((x, i) => m.setMatrixAt(i, x)); m.count = list.length; m.name = 'Streckenmarken'; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; G.add(m); this.gone.push(m); } }
    const dig = (W: Sample[], ra: number, rb: number, cave: Cave, look: THREE.Material, holes: ReturnType<typeof skylights>, hood?: Hood) => { // (only the hood lies over a side way, its rock has to keep the sun out itself)
      const at = new THREE.Vector3(W[ra].x, W[ra].y, W[ra].z), holder = new THREE.Group(), g = gallery(cave, W, ra, rb, holes, at, hood); holder.position.copy(at); holder.name = 'Felsgang'; G.add(holder); this.galleries.push({ S: W, a: ra, b: rb });
      for (const [list, mat, name] of [[g.rock, look, 'Felswand'], [g.fittings, solid, 'Stollentechnik'], [g.more, (cave.extra && o.caves?.(cave.extra)) || look, 'Kristall']] as const) for (const q of list) { const m = new THREE.Mesh(q, mat); m.name = name; m.receiveShadow = true; m.castShadow = !!hood || name === 'Stollentechnik'; holder.add(m); this.gone.push(q); }
    };
    for (const path of td.paths) { const cave = sideCaveOf(path), look = cave && o.caves?.(cave.rock); if (cave && look && rockMesh(cave.rock)) for (const [a, b] of covered(path.samples)) dig(path.samples, a, b, cave, look, [], hoodOf(td, path)); }
    // tunnels: each of them something else
    let run = 0; for (let i = 0; i < N; i++) { const on = (s: Sample) => s.roof > 0 && s.tun !== 3; if (!on(S[i])) continue; const ra = i; while (i < N - 1 && on(S[i + 1])) i++; const rb = i, n = run++; if (rb - ra < 8) continue;
      const cave = caveOf(td, n), look = cave && o.caves?.(cave.rock);
      if (cave && look && rockMesh(cave.rock)) { dig(S, ra, rb, cave, look, skylights(ra, rb)); continue; }
      if (cave) continue; const part = td.def.id === 'mosespa' ? 'relief_stadt' : td.def.id === 'boonta' ? 'relief_rumpf' : 'relief_sturm';
      const at = new THREE.Vector3(S[ra].x, S[ra].y, S[ra].z), holder = new THREE.Group(); holder.position.copy(at); G.add(holder); for (const g of lining(o, S, ra, rb, part, skylights(ra, rb), at)) { const m = new THREE.Mesh(g, solid); m.name = 'Auskleidung'; m.receiveShadow = true; holder.add(m); this.gone.push(g); } }
  }
  /** a mountain world takes only the halls under its rock, everything else about it is its own (Ando Prime) */
  private halls(o: Input) {
    const { td } = o, S = td.main.samples; if (!hasHalls(td)) return;
    roofs(S, true).forEach(([ra, rb], n) => {
      const cave = caveOf(td, n), look = cave && o.caves?.(cave.rock); if (!cave || !look || !rockMesh(cave.rock) || rb - ra < 8) return;
      const at = new THREE.Vector3(S[ra].x, S[ra].y, S[ra].z), holder = new THREE.Group(), pit = dolineOf(td), open = pit && pit.i > ra && pit.i < rb ? [{ i: pit.i, lat: pit.lat, along: pit.r / 2, across: pit.r }] : [], twigs = hallOpens(td, ra), g = gallery(cave, S, ra, rb, open, at, undefined, twigs && o.inCave ? (x, y, z, m) => o.inCave!(td.main, x, y, z, m) : undefined, twigs ? dividesOf(td) : []); holder.position.copy(at); holder.name = 'Felsgang'; this.group.add(holder); this.galleries.push({ S, a: ra, b: rb });
      // Where a side passage runs in, the rock of the hall ends in the open: from inside the passage one looks at its back (6 % of the picture at the exit of way 4 on the
      // ring, issue #48). There, and only there, it is drawn from both sides.
      let rock: THREE.Material = look; if (twigs) { rock = this.keep(look.clone()); rock.name = look.name; rock.side = THREE.DoubleSide; }
      // (rock that a hole lets the sun into has to throw a shadow: the vault that did it is gone there)
      for (const [list, mat, name] of [[g.rock, rock, 'Felswand'], [g.fittings, o.skins.solid, 'Hallentechnik']] as const) for (const q of list) { const m = new THREE.Mesh(q, mat); m.name = name; m.receiveShadow = true; m.castShadow = open.length > 0 || name === 'Hallentechnik'; holder.add(m); this.gone.push(q); }
    });
    // the tubes beside the great cave, each cut open where it runs into it
    const C = BRANCH[td.def.id], look = C && o.caves?.(C.rock); if (C && look && rockMesh(C.rock) && o.inCave) for (const p of td.paths) if (p.isCave) {
      const W = p.samples, at = new THREE.Vector3(W[0].x, W[0].y, W[0].z), holder = new THREE.Group(), g = gallery(C, W, 0, W.length - 1, [], at, undefined, (x, y, z, m) => o.inCave!(p, x, y, z, m)); holder.position.copy(at); holder.name = 'Felsgang'; this.group.add(holder); this.galleries.push({ S: W, a: 0, b: W.length - 1 });
      for (const [list, mat, name] of [[g.rock, look, 'Felswand'], [g.fittings, o.skins.solid, 'Hallentechnik']] as const) for (const q of list) { const m = new THREE.Mesh(q, mat); m.name = name; m.receiveShadow = true; m.castShadow = name === 'Hallentechnik'; holder.add(m); this.gone.push(q); }
    }
    addDoline(o, this.group, d => this.keep(d));
  }
  update(eye: THREE.Vector3) { const now = performance.now() / 1000; for (const r of this.rotors) r.m.rotation.y = r.from + now * r.speed; for (const t of this.things) t.m.visible = (t.x - eye.x) ** 2 + (t.z - eye.z) ** 2 < t.far; }
  private keep<T extends { dispose(): void }>(d: T) { this.gone.push(d); return d; }
  dispose() { for (const g of this.gone) g.dispose(); this.group.removeFromParent(); }
}
