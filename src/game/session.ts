// Who flies in a race (2026-12-12, splitscreen) – pure logic, no three import (the node checks read it).
// A race has a `RaceSession`: the humans that fly in it (pod, paint, pad layout, device) and how the window is shared. Single player is
// a session with one human taken from the profile; splitscreen adds player 2 (`Profile.player2`). Online will later add humans without
// a view to the same list (docs/adr/0004).
import { PODS } from './data';
import type { PodCustom, Profile } from './settings';
import type { KeyMap, PadMap } from './keymap';
import type { NetClient } from '../net/client';
import type { GridEntry, Seat } from '../net/protocol';

export type SplitLayout = 'stack' | 'side';
/** What a human steers with: the keyboard and/or the gamepad with this `Gamepad.index` (null = none). */
export interface Device { keyboard: boolean; pad: number | null }
export interface Human {
  podId: string; custom: PodCustom; pad: PadMap; /** null = the profile's keyboard layout is not this human's (no shared keyboard) */ keys: KeyMap | null;
  device: Device; /** shown in the standings and the result */ name: string; /** dot on the minimap */ color: string;
  /** online (2026-12-12): the human's place in the room, and whether it flies on another machine (then it has no view here) */
  slot?: number; remote?: boolean;
}
/** Online: the room this race runs in – the connection, this machine's place, whether it is the host, the grid the host dealt, the
 *  humans, and the places that have loaded the track (filled by the lobby as the messages come – also before `Game` exists). */
export interface NetRace { client: NetClient; slot: number; host: boolean; grid: GridEntry[]; seats: Seat[]; loaded: Set<number> }
export interface RaceSession { layout: 'solo' | SplitLayout; humans: Human[]; /** online only */ net?: NetRace }
export interface ViewRect { x: number; y: number; w: number; h: number }

/** Seconds the race waits for the second human after the first is home; whoever still flies then gets an estimate like the Gegner. */
export const SPLIT_GRACE = 45;
/** Colours of the humans on the minimap and in the result (Spieler 1, Spieler 2). */
export const HUMAN_COLORS = ['#ffffff', '#ffd166', '#7ee8ff', '#ff8fa3'] as const; // (online: one per place in the room)

/** Devices of the two humans from the connected gamepads (their `Gamepad.index`, in order). Player 1 has the keyboard and – with two
 *  pads – the first pad; player 2 a pad. With one pad only, player 1 flies with the keyboard. `swap` („Tauschen") exchanges what the
 *  two get: with one pad keyboard and pad, with two the two pads (the keyboard stays with player 1). No keyboard shared by two. */
export function assignDevices(pads: number[], swap: boolean): [Device, Device] {
  if (pads.length === 0) return [{ keyboard: true, pad: null }, { keyboard: false, pad: null }];
  if (pads.length === 1) return swap ? [{ keyboard: false, pad: pads[0] }, { keyboard: true, pad: null }] : [{ keyboard: true, pad: null }, { keyboard: false, pad: pads[0] }];
  const [a, b] = swap ? [pads[1], pads[0]] : [pads[0], pads[1]];
  return [{ keyboard: true, pad: a }, { keyboard: false, pad: b }];
}
/** Every human has something to steer with. */
export function splitReady(devices: Device[]) { return devices.every(d => d.keyboard || d.pad !== null); }

/** The parts of the window (CSS pixels) the views get: one, or two over and under / side by side – whole pixels, no gap, no overlap. */
export function viewRects(layout: 'solo' | SplitLayout, w: number, h: number): ViewRect[] {
  if (layout === 'stack') { const h1 = Math.floor(h / 2); return [{ x: 0, y: 0, w, h: h1 }, { x: 0, y: h1, w, h: h - h1 }]; }
  if (layout === 'side') { const w1 = Math.floor(w / 2); return [{ x: 0, y: 0, w: w1, h }, { x: w1, y: 0, w: w - w1, h }]; }
  return [{ x: 0, y: 0, w, h }];
}

/** Vertical field of view (degrees) for a view of this aspect. The setting `fov` is meant for 16:9. A wider view keeps the horizontal
 *  view of 16:9 (over and under on a 16:9 screen is 32:9 – the vertical setting would give 140° across); a narrower one keeps the vertical. */
export function viewFov(fov: number, aspect: number) {
  const ref = 16 / 9; if (aspect <= ref) return fov;
  return 2 * Math.atan(Math.tan(fov * Math.PI / 360) * ref / aspect) * 180 / Math.PI;
}

/** The race is over when every human is home – at the latest `SPLIT_GRACE` seconds after the first. */
export function raceOver(humans: { finished: boolean; finishTime: number }[], raceTime: number) {
  let first = Infinity, all = true;
  for (const h of humans) { if (h.finished) first = Math.min(first, h.finishTime); else all = false; }
  return all || raceTime >= first + SPLIT_GRACE;
}

/** `Gamepad.index` of every connected gamepad, in order (empty outside a browser). */
export function connectedPads(): number[] {
  const out: number[] = []; if (typeof navigator === 'undefined' || !navigator.getGamepads) return out;
  for (const g of navigator.getGamepads()) if (g && g.connected) out.push(g.index);
  return out;
}

/** Single player: the profile's pilot with keyboard and every gamepad (`pad: null` = whichever pad is connected). */
export function soloSession(p: Profile): RaceSession {
  return { layout: 'solo', humans: [{ podId: p.podId, custom: p.custom[p.podId], pad: p.pad!, keys: p.keys ?? null, device: { keyboard: true, pad: null }, name: 'Du', color: HUMAN_COLORS[0] }] };
}
/** Splitscreen: player 1 from the profile, player 2 from `profile.player2`; `pads` = indices of the connected gamepads. */
export function splitSession(p: Profile, pads: number[]): RaceSession {
  const [d1, d2] = assignDevices(pads, p.split.swap);
  const p2 = p.player2, id2 = PODS.some(x => x.id === p2.podId) ? p2.podId : PODS[0].id;
  return {
    layout: p.split.layout,
    humans: [
      { podId: p.podId, custom: p.custom[p.podId], pad: p.pad!, keys: d1.keyboard ? p.keys ?? null : null, device: d1, name: 'Spieler 1', color: HUMAN_COLORS[0] },
      { podId: id2, custom: p2.custom[id2], pad: p2.pad, keys: d2.keyboard ? p.keys ?? null : null, device: d2, name: 'Spieler 2', color: HUMAN_COLORS[1] },
    ],
  };
}

/** Online: every human of the room in slot order; this machine's one flies with keyboard and every gamepad as in single player, the
 *  others are `remote` (no view here). Racer and paint come from the seats the host sent with the start. */
export function onlineSession(p: Profile, net: NetRace): RaceSession {
  const seats = [...net.seats].sort((a, b) => a.slot - b.slot);
  return {
    layout: 'solo', net,
    humans: seats.map(s => {
      const me = s.slot === net.slot;
      return { podId: s.podId, custom: s.custom, pad: p.pad!, keys: me ? p.keys ?? null : null, device: { keyboard: me, pad: null }, name: s.name, color: HUMAN_COLORS[s.slot % HUMAN_COLORS.length], slot: s.slot, remote: !me };
    }),
  };
}

/** What the setup shows for a device: „Tastatur", „Gamepad 2", „Tastatur + Gamepad 1", or „kein Gamepad" (numbers count the connected pads). */
export function deviceLabel(d: Device, pads: number[]) {
  const pad = d.pad === null ? '' : `Gamepad ${pads.indexOf(d.pad) + 1}`;
  return d.keyboard ? (pad ? `Tastatur + ${pad}` : 'Tastatur') : pad || 'kein Gamepad';
}

/** Why splitscreen cannot start here ('' = it can): V1 draws two views only with WebGPU (docs/adr/0004). */
export function splitLock(hasGpu: boolean, backend: 'auto' | 'webgl' | undefined) {
  if (!hasGpu) return 'Splitscreen braucht WebGPU – dieser Browser bietet nur WebGL2.';
  if (backend === 'webgl') return 'Splitscreen braucht WebGPU – in den Grafik-Einstellungen „WebGL2 erzwingen" ausschalten.';
  return '';
}
