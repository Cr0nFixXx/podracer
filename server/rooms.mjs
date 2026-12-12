// Rooms of the online relay (2026-12-12, ADR 0004) – pure logic, no sockets: `server/relay.mjs` feeds it what arrives and sends what
// it returns. The relay knows no rules of the game: it keeps rooms with a code, gives every connection a place (slot 0 = the host, who
// opened the room), passes messages on and says who came and went. The host locks the room while a race runs (no late joining in V1);
// when the host leaves, the room closes. Unit checks `online: rooms …` (tools/ci/unit.ts), live check `npm run check:net`.

/** Humans per race (user decision 2026-12-12). */
export const MAX_PLAYERS = 4;
/** Letters of a room code: no 0/O, 1/I/L – read out over a call without spelling it. */
export const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LEN = 4;

/** A code the relay could have given out: four of `CODE_CHARS` (any case – the player types it). */
export function normCode(s) {
  const c = String(s ?? '').trim().toUpperCase();
  return c.length === CODE_LEN && [...c].every(ch => CODE_CHARS.includes(ch)) ? c : '';
}

export class Rooms {
  /** @param {() => number} rnd */
  constructor(rnd = Math.random) { this.rnd = rnd; /** code → room */ this.rooms = new Map(); /** connection id → { code, slot } */ this.where = new Map(); }

  newCode() {
    for (let k = 0; k < 1000; k++) {
      let c = ''; for (let i = 0; i < CODE_LEN; i++) c += CODE_CHARS[Math.floor(this.rnd() * CODE_CHARS.length)];
      if (!this.rooms.has(c)) return c;
    }
    throw new Error('no free room code');
  }

  /** One message from connection `id` → the list of `[connection id, message]` to send. */
  handle(id, msg) {
    const out = [], t = msg && msg.t;
    if (t === 'create') {
      this.leave(id, out);
      const code = this.newCode(), room = { code, members: new Map([[0, id]]), locked: false };
      this.rooms.set(code, room); this.where.set(id, { code, slot: 0 });
      out.push([id, { t: 'room', code, slot: 0, host: true, peers: [] }]);
    } else if (t === 'join') {
      const code = normCode(msg.code), room = code ? this.rooms.get(code) : undefined;
      if (!room) { out.push([id, { t: 'error', msg: `Kein Raum mit dem Code „${String(msg.code ?? '').trim().toUpperCase()}".` }]); return out; }
      if (room.locked) { out.push([id, { t: 'error', msg: 'In diesem Raum läuft gerade ein Rennen – nach dem Rennen noch einmal versuchen.' }]); return out; }
      if (room.members.size >= MAX_PLAYERS) { out.push([id, { t: 'error', msg: `Der Raum ist voll (${MAX_PLAYERS} Spieler).` }]); return out; }
      this.leave(id, out);
      let slot = 1; while (room.members.has(slot)) slot++;
      const peers = [...room.members.keys()];
      for (const [, other] of room.members) out.push([other, { t: 'peer', slot }]);
      room.members.set(slot, id); this.where.set(id, { code, slot });
      out.push([id, { t: 'room', code, slot, host: false, peers }]);
    } else if (t === 'leave') this.leave(id, out);
    else if (t === 'lock' || t === 'unlock') { const w = this.where.get(id); if (w && w.slot === 0) this.rooms.get(w.code).locked = t === 'lock'; }
    else if (t === 'msg') {
      // passed on as it is, with the sender's place; `to` = one slot, otherwise everybody else in the room
      const w = this.where.get(id); if (!w) return out;
      const room = this.rooms.get(w.code), fwd = { t: 'msg', from: w.slot, d: msg.d };
      if (typeof msg.to === 'number') { const dst = room.members.get(msg.to); if (dst !== undefined && dst !== id) out.push([dst, fwd]); }
      else for (const [, other] of room.members) if (other !== id) out.push([other, fwd]);
    }
    return out;
  }

  /** Connection `id` is gone (closed or asked to leave). The host leaving closes the room for everybody. */
  leave(id, out = []) {
    const w = this.where.get(id); if (!w) return out;
    this.where.delete(id);
    const room = this.rooms.get(w.code); room.members.delete(w.slot);
    if (w.slot === 0) {
      for (const [, other] of room.members) { this.where.delete(other); out.push([other, { t: 'closed', msg: 'Der Host hat den Raum verlassen.' }]); }
      this.rooms.delete(w.code);
    } else for (const [, other] of room.members) out.push([other, { t: 'gone', slot: w.slot }]);
    return out;
  }
}
