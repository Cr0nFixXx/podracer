// ===== Unit checks of part 3 (pods) =====
// A file of its own (2026-12-26): two agents work side by side, and both would add their tests at the end of unit.ts. That file calls
// `podTests` once and counts the results. New checks of part 3 belong here, checks of part 2 stay in unit.ts.
import { PODS } from '../../src/game/data';

export interface Bench {
  test(name: string, fn: () => void): void; ok(v: unknown, msg?: string): void; eq(a: unknown, b: unknown, msg?: string): void;
  throws(fn: () => void, re: RegExp): void;
}

/** as on 2026-12-26: saved profiles, online rooms and the order of the garage count on it. New racers go to the end. */
const ORDER = 'aurora brute gasvaro bomquad mavik rattis aldo teemo elana odo cyclone halo manta volt kestrel vanta codex vesper bastion gpt01 silex nautil vortex khepra helix cinder'.split(' ');

export function podTests({ test, eq }: Bench) {
  test('pods: the 26 racers keep their ids and their order', () => {
    eq(PODS.slice(0, ORDER.length).map(p => p.id), ORDER, 'ids:');
  });
}
