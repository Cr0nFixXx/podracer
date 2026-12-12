// Types of `rooms.mjs` for the TypeScript checks (tools/ci/unit.ts imports it).
export const MAX_PLAYERS: number;
export const CODE_CHARS: string;
export const CODE_LEN: number;
export function normCode(s: unknown): string;
export type RelayOut = [id: number, msg: Record<string, unknown>];
export class Rooms {
  constructor(rnd?: () => number);
  rooms: Map<string, { code: string; members: Map<number, number>; locked: boolean }>;
  newCode(): string;
  handle(id: number, msg: Record<string, unknown>): RelayOut[];
  leave(id: number, out?: RelayOut[]): RelayOut[];
}
