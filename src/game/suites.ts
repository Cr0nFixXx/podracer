// ===== Which pieces stand along which side way of the desert (2026-12-29, issue #33) =====
// Only the plan, no geometry: the land reads it too, and widens a gorge where something stands (canyon.ts). The pieces: superworks.ts.
import type { Path } from './trackBuilder';

/** samples of one field of a bridge and of one piece, 24 m */
export const FIELD = 12;
/** metres beside the road a piece may take. In a gorge the rock stands two metres from the road: without room of their own the giant shells of
 *  the Muschelschlucht were built into the wall, and nobody saw them. */
export const BAY = 10.4;

/** name of the way (data.ts) → its pieces in the order they come, one letter per field, a dot leaves 24 m free. The order repeats. */
export const SUITE: Record<string, { kit: Record<string, string>; order: string; /** made for a gallery: only where the way has a roof, and all of it beside the road */ inside?: boolean }> = {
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
  // the shortcuts: 12 m half width, half of them under rock
  Rohrgang: { kit: { a: 'rohr_a', b: 'rohr_b' }, order: 'abab.ba', inside: true },
  Mühlgang: { kit: { a: 'muehl_a', b: 'muehl_b' }, order: 'aba.bab', inside: true },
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
/** metres of ground a gorge has to leave free at each sample of a way (0 = as narrow as it likes) */
export function bays(path: Path): Float32Array | null {
  if (path.alt !== 'gorge') return null; const spots = suiteOf(path); if (!spots.length) return null; const out = new Float32Array(path.samples.length);
  // (the rock opens at 45 degrees at most, see `CanyonPlan`: the bay begins four samples early)
  for (const { from } of spots) for (let i = Math.max(0, from - 4); i <= Math.min(out.length - 1, from + FIELD + 4); i++) out[i] = BAY;
  return out;
}
