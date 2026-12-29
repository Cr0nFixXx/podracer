// ===== What stands over and beside the side ways of the desert (2026-12-29, issue #33) =====
// „The other routes are often less interesting": an arm was a bridge with a railing, two of them could not be told apart. Now each is a place of
// its own: the ribs of the freighter round the Kielsteg, a tank farm along the Tankweg, dyed cloth over the Gerberschlucht. The pieces are
// modelled in Blender (tools/blender/aufbau.py): 24 m long, drawn for a road of 17 m half width. They are bent along the way like the fields of
// a bridge (bridgework.ts). Nothing hangs lower than 16 m over a road.
import * as THREE from 'three';
import { bend, bridgeKit, FIELD } from './bridgework';
import { kitPart } from './kits';
import { DS, type Path, type TrackData } from './trackBuilder';

/** name of the way (data.ts) → its pieces in the order they come, one letter per field, a dot leaves 24 m free. The order repeats. */
const SUITE: Record<string, { kit: Record<string, string>; order: string; /** made for a gallery: only where the way has a roof, and all of it beside the road */ inside?: boolean }> = {
  Kielsteg: { kit: { a: 'kiel_a', b: 'kiel_b', c: 'kiel_c' }, order: 'bacaacab....bacb.....' },
  Tankweg: { kit: { a: 'tank_a', b: 'tank_b' }, order: 'ab.a..ba...' },
  Plattenweg: { kit: { a: 'platten_a', b: 'platten_b' }, order: 'aba..ab....' },
  Aquädukt: { kit: { a: 'aqua_a', b: 'aqua_b' }, order: 'aabaab...ab...' },
  Steinbruch: { kit: { a: 'saege_a', b: 'saege_b' }, order: 'ab.ab.ba' },
  Gerberschlucht: { kit: { a: 'gerber_a', b: 'gerber_b' }, order: 'ab..a.b....' },
  Sturmsteg: { kit: { a: 'sturm_a', b: 'sturm_b' }, order: 'aa..bb...' },
  Windbrücke: { kit: { a: 'segel' }, order: 'a..' },
  Rostklamm: { kit: { a: 'rost_a', b: 'rost_b' }, order: 'ab..a...' },
  Dünenkehle: { kit: { a: 'rechen_a', b: 'rechen_b' }, order: 'aa..b..bb...' },
  // the ways that were there before the arms
  Förderbrücke: { kit: { a: 'foerder_a', b: 'foerder_b' }, order: 'abaa...ab.a....' },
  Marktbrücke: { kit: { a: 'markt_a', b: 'markt_b', c: 'markt_c' }, order: 'abca...bac.....' },
  Muschelschlucht: { kit: { a: 'muschel_a', b: 'muschel_b', c: 'muschel_c' }, order: 'a..c.b...c.a....' },
  Klangschlucht: { kit: { a: 'klang_a', b: 'klang_b' }, order: 'ab..a....b.a...' },
  Krugkeller: { kit: { a: 'krug_a', b: 'krug_b' }, order: 'aba...ab....', inside: true },
  Sturmkeller: { kit: { a: 'keller_a', b: 'keller_b' }, order: 'ab..ba...a....', inside: true },
  Erzgang: { kit: { a: 'erz_a', b: 'erz_b' }, order: 'aba..ab..', inside: true },
};
/** samples at both ends of a way that stay free: there it leaves its road, and a pod must see where */
const MOUTH = 44;

/** where the pieces of a way begin, by sample; without geometry, so that everything else that wants to stand there can ask */
export function suiteOf(path: Path): { part: string; from: number }[] {
  const D = SUITE[path.name ?? '']; if (!D) return [];
  const S = path.samples, out: { part: string; from: number }[] = [];
  for (let from = MOUTH, k = 0; from + FIELD <= S.length - MOUTH; from += FIELD, k++) {
    const c = D.order[k % D.order.length]; if (c === '.' || S.slice(from, from + FIELD + 1).some(s => s.gap || s.roof > 0 !== !!D.inside)) continue;
    out.push({ part: D.kit[c], from });
  }
  return out;
}
export const suiteWays = (): string[] => Object.keys(SUITE);
export const suiteParts = (): string[] => Object.values(SUITE).flatMap(d => Object.values(d.kit));

export interface Piece { geometry: THREE.BufferGeometry; x: number; y: number; z: number; way: string; part: string }

/** Every piece in its place. One that would stand in the way of another road, or through a road above it, is left out. */
export function superworks(td: TrackData): Piece[] {
  const ways = td.paths.filter(p => SUITE[p.name ?? '']); if (!ways.length) return [];
  const C = 48, cells = new Map<string, { p: Path; i: number }[]>(), out: Piece[] = [];
  for (const p of td.paths) p.samples.forEach((s, i) => { if (i % 2) return; const k = `${Math.floor(s.x / C)},${Math.floor(s.z / C)}`; let l = cells.get(k); if (!l) cells.set(k, (l = [])); l.push({ p, i }); });
  const blocked = (g: THREE.BufferGeometry, at: THREE.Vector3, own: Path, mid: number) => {
    const P = g.attributes.position; for (let v = 0; v < P.count; v += 4) {
      const x = P.getX(v) + at.x, y = P.getY(v) + at.y, z = P.getZ(v) + at.z, cx = Math.floor(x / C), cz = Math.floor(z / C);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const { p, i } of cells.get(`${cx + a},${cz + b}`) ?? []) {
        if (p === own && Math.abs(i - mid) < 60) continue; const s = p.samples[i], up = y - s.y - s.ramp;
        if (up > -7 && up < 17 && (s.x - x) ** 2 + (s.z - z) ** 2 < (s.hw + 1.5) ** 2) return true;
      }
    } return false;
  };
  for (const path of ways) for (const { part, from } of suiteOf(path)) {
    const K = kitPart(part), S = path.samples, s = S[from + (FIELD >> 1)]; if (!K) continue;
    const at = new THREE.Vector3(s.x, s.y, s.z), g = bend(K, S, from, from + FIELD, at, 1); if (!g) continue;
    if (blocked(g, at, path, from + (FIELD >> 1))) { g.dispose(); continue; } out.push({ geometry: g, x: at.x, y: at.y, z: at.z, way: path.name!, part });
  }
  return out;
}
/** The charging pads of the main road: a frame of steel with coils let into it. They were a painted sheet of light a hand's breadth above the old
 *  road, and the sand of 2026-12-28 lies higher than that: only shreds of it showed. The places are those of props.ts. */
export function padSpots(td: TrackData): number[] {
  const S = td.main.samples, N = S.length, out: number[] = [];
  for (let i = 400; i < N - 10; i += 700) { let ok = true; for (let r = -2; r <= 2; r++) { const q = S[i + r]; if (q.gap || q.ramp > 0 || q.zeroG || q.openL || q.openR || q.lake) ok = false; } if (ok) out.push(i); }
  return out;
}
export const ownPads = (td: TrackData): boolean => bridgeKit(td.def.id) && !!kitPart('ladefeld');
export function chargePads(td: TrackData): Piece[] {
  const K = kitPart('ladefeld'), S = td.main.samples; if (!K || !ownPads(td)) return [];
  return padSpots(td).flatMap(i => { const s = S[i], at = new THREE.Vector3(s.x, s.y, s.z), g = bend(K, S, i - 2, i + 2, at, 1); return g ? [{ geometry: g, x: at.x, y: at.y + PAD_LIFT, z: at.z, way: '', part: 'ladefeld' }] : []; });
}
/** the frame stands this much higher than the plain road: sand and grit lie on it */
const PAD_LIFT = 0.14;
/** length of a piece along the way, metres */
export const PIECE = FIELD * DS;
