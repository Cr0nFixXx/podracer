// Who races: the Gegner of a race are drawn from all pods except the player's own.
import { PODS, type PodDef } from './data';

/** Style-Teile of a Gegner pod (look only): drawn from `seed`, so the same grid slot of the same race always looks the same. */
export function rivalKit(seed: number) {
  let s = (Math.imul(seed | 0, 2654435761) ^ 0x9e3779b9) >>> 0;
  const next = (count: number) => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s >>> 16) % count; };
  return { fins: next(6), intake: next(6), nozzle: next(6), canopy: next(4), deck: next(4) };
}

/** `n` different Gegner pods in random order (Fisher–Yates with `rnd`, default Math.random). Never the player's pod. */
export function pickRivals(playerId: string | readonly string[], n: number, rnd: () => number = Math.random): PodDef[] {
  const taken = typeof playerId === 'string' ? [playerId] : playerId; // (splitscreen: no Gegner flies a racer one of the humans flies)
  const pool = PODS.filter(p => !taken.includes(p.id));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
  return pool.slice(0, Math.max(0, Math.min(Math.floor(n), pool.length)));
}
