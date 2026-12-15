// Who races: the Gegner of a race are drawn from all pods except the player's own.
import { PODS, type PodDef } from './data';
import { styleChoices, type StyleSlot } from './styleChoices';

/** Style-Teile of a Gegner pod (look only): drawn from `seed`, so the same grid slot of the same race always looks the same. */
export function rivalKit(seed: number): { fins: number; intake: number; nozzle: number; canopy: number } {
  let s = (Math.imul(seed | 0, 2654435761) ^ 0x9e3779b9) >>> 0;
  const next = (slot: StyleSlot) => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return Math.floor(styleChoices[slot].length * (s / 4294967296)); };
  return { fins: next('fins'), intake: next('intake'), nozzle: next('nozzle'), canopy: next('canopy') };
}

/** `n` different Gegner pods in random order (Fisher–Yates with `rnd`, default Math.random). Never the player's pod. */
export function pickRivals(playerId: string | readonly string[], n: number, rnd: () => number = Math.random): PodDef[] {
  const taken = typeof playerId === 'string' ? [playerId] : playerId; // (splitscreen: no Gegner flies a racer one of the humans flies)
  const pool = PODS.filter(p => !taken.includes(p.id));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
  return pool.slice(0, Math.max(0, Math.min(Math.floor(n), pool.length)));
}
