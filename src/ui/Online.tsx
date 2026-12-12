// Online (2026-12-12, ADR 0004): connecting to the relay, opening or joining a room, and the lobby of a guest. The host's lobby is
// the race setup (`RaceSetup` with `online`) – it picks track and settings there; this file holds the parts both use (`SeatList`,
// `OnlineSeats`). Everything fits 1280 × 720 inside `Fit`, every control is reachable by gamepad (text fields need the keyboard).
import { useState } from 'react';
import { DIFFICULTIES, PODS, THEMES, TRACKS } from '../game/data';
import { HUMAN_COLORS } from '../game/session';
import { allReady, serverUrl, type Seat } from '../net/protocol';
import { MAX_PLAYERS } from '../../server/rooms.mjs';
import type { OnlineLobby } from '../net/lobby';
import type { Profile } from '../game/settings';
import { timeOptionsFor, weatherOptionsFor } from '../game/environment';
import { Btn, Panel } from './common';
import { Fit } from './Fit';
import { Background, TrackMap } from './screens';

type Upd = (fn: (p: Profile) => Profile) => void;
const field = 'w-full bg-black/60 border border-stone-600 text-amber-100 px-2 py-1.5 text-sm';

/** The four places of the room: colour, name, racer, state. */
export function SeatList({ seats, me, compact = false }: { seats: Seat[]; me: number; /** the host's setup: no height to spare at 1280 × 720 */ compact?: boolean }) {
  return (
    <div className={`flex flex-col ${compact ? 'gap-0.5' : 'gap-1'}`} data-seats>
      {Array.from({ length: MAX_PLAYERS }, (_, slot) => {
        const s = seats.find(x => x.slot === slot);
        return (
          <div key={slot} className={`flex items-center gap-2 px-2 ${compact ? 'py-0.5' : 'py-1'} border ${s ? 'border-stone-600 bg-black/40' : 'border-stone-800 border-dashed'}`} data-seat={slot}>
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: s ? HUMAN_COLORS[slot] : '#333' }} />
            {s ? <>
              <span className={`text-sm truncate flex-1 min-w-0 ${slot === me ? 'text-amber-200 font-semibold' : 'text-white'}`}>{s.name}{slot === me ? ' (du)' : ''}</span>
              <span className="text-[10px] text-stone-400 truncate max-w-[110px]">{PODS.find(p => p.id === s.podId)?.name}</span>
              <span className={`text-[10px] uppercase tracking-wider w-14 text-right ${slot === 0 ? 'text-amber-300' : s.ready ? 'text-green-300' : 'text-stone-500'}`}>{slot === 0 ? 'Host' : s.ready ? 'bereit' : 'wartet'}</span>
            </> : <span className="text-[11px] text-stone-600 uppercase tracking-wider">frei</span>}
          </div>
        );
      })}
    </div>
  );
}

/** Racer of this machine's human (the profile's pod, as in single player) and the way to the hangar. */
function MyRacer({ profile, update, go }: { profile: Profile; update: Upd; go: (s: string) => void }) {
  return (
    <div className="flex items-center gap-2">
      <select value={profile.podId} onChange={e => { const id = e.target.value; update(p => ({ ...p, podId: id })); }} aria-label="Dein Racer" className={`${field} flex-1 min-w-0`}>
        {PODS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      <button onClick={() => go('garage')} className="text-[11px] text-cyan-300 hover:underline shrink-0">Hangar ›</button>
    </div>
  );
}

/** The host's block in the race setup (where single player has camera and pod): the places and the own racer. The room code
 *  stands in the title, „Raum schließen" is the back button (the setup has no height to spare at 1280 × 720). */
export function OnlineSeats({ lobby, profile, update, go }: { lobby: OnlineLobby; profile: Profile; update: Upd; go: (s: string) => void }) {
  return (
    <div className="border-t border-stone-700 pt-2 mb-2" data-online-seats>
      <div className="text-[11px] uppercase tracking-widest text-stone-300 mb-1">Spieler</div>
      <SeatList seats={lobby.seats} me={lobby.slot} compact />
      <div className="mt-1.5"><MyRacer profile={profile} update={update} go={go} /></div>
    </div>
  );
}
/** The host may start: every guest is ready. */
export function hostCanStart(lobby: OnlineLobby) { return allReady(lobby.seats); }

/** Main menu → „Online": connect and open or join a room; in a room as a guest: the lobby. */
export function OnlineScreen({ lobby, profile, update, go }: { lobby: OnlineLobby; profile: Profile; update: Upd; go: (s: string) => void }) {
  const [code, setCode] = useState(''); const [busy, setBusy] = useState(''); const [err, setErr] = useState('');
  const setOnline = (k: keyof Profile['online'], v: string) => update(p => ({ ...p, online: { ...p.online, [k]: v } }));
  const run = (what: string, f: () => Promise<void>) => { setBusy(what); setErr(''); f().catch(e => setErr(String(e?.message ?? e))).finally(() => setBusy('')); };
  const auto = serverUrl('', typeof location !== 'undefined' ? location : null);
  if (lobby.inRoom && !lobby.host) return <GuestLobby lobby={lobby} profile={profile} update={update} go={go} />;
  return (
    <div className="relative w-full h-full overflow-hidden">
      <Background dim={0.7} />
      <Fit>
        <div className="relative z-10 flex-1 flex flex-col min-h-0 w-full p-6 max-w-[1200px] mx-auto">
          <div className="flex items-center justify-between mb-4 shrink-0">
            <h2 className="font-display text-3xl text-amber-200 tracking-[0.3em]">ONLINE</h2>
            <Btn pad="back" onClick={() => go('menu')}>‹ Zurück</Btn>
          </div>
          <div className="grid grid-cols-[1fr_1fr] gap-4">
            <Panel title="Verbindung">
              <label className="block mb-3">
                <div className="text-[11px] uppercase tracking-widest text-stone-300 mb-1">Dein Name</div>
                <input value={profile.online.name} maxLength={16} onChange={e => setOnline('name', e.target.value)} className={field} data-online-name />
              </label>
              <label className="block mb-1">
                <div className="text-[11px] uppercase tracking-widest text-stone-300 mb-1">Server-Adresse</div>
                <input value={profile.online.server} onChange={e => setOnline('server', e.target.value)} placeholder={`leer = ${auto}`} className={field} data-online-server />
              </label>
              <div className="text-[11px] text-stone-400 leading-snug mb-4">Ein PC startet den Server mit <span className="text-amber-200">npm run server</span>; die anderen tragen dessen Adresse ein (z. B. <span className="text-amber-200">192.168.0.5</span>). Leer lassen: {auto}.</div>
              <div className="text-[11px] uppercase tracking-widest text-stone-300 mb-1">Racer</div>
              <MyRacer profile={profile} update={update} go={go} />
            </Panel>
            <Panel title="Raum">
              <Btn big pad="default" className="w-full" disabled={!!busy} onClick={() => run('open', () => lobby.open(profile.online.server, profile))}>{busy === 'open' ? 'Verbinde …' : 'Raum öffnen'}</Btn>
              <div className="text-[11px] text-stone-400 mt-1 mb-5 leading-snug">Du bist der Host: du wählst Strecke, Runden, Gegner und Wetter; dein PC rechnet die Gegner. Bis zu {MAX_PLAYERS} Spieler.</div>
              <div className="text-[11px] uppercase tracking-widest text-stone-300 mb-1">Code eines Raums</div>
              <div className="flex gap-2">
                <input value={code} maxLength={4} onChange={e => setCode(e.target.value.toUpperCase())} onKeyDown={e => { if (e.key === 'Enter' && code.length === 4) run('join', () => lobby.join(profile.online.server, code, profile)); }} placeholder="ABCD" className={`${field} font-display tracking-[0.4em] text-lg uppercase w-40`} data-online-code />
                <Btn disabled={!!busy || code.trim().length !== 4} onClick={() => run('join', () => lobby.join(profile.online.server, code, profile))}>{busy === 'join' ? 'Verbinde …' : 'Beitreten'}</Btn>
              </div>
              {(err || lobby.notice) && <div className="mt-5 text-sm text-red-300 leading-snug" data-online-error>{err || lobby.notice}</div>}
            </Panel>
          </div>
        </div>
      </Fit>
    </div>
  );
}

/** A guest in a room: what the host picked, the places, the own racer, „Bereit". */
function GuestLobby({ lobby, profile, update, go }: { lobby: OnlineLobby; profile: Profile; update: Upd; go: (s: string) => void }) {
  const cfg = lobby.cfg, track = cfg ? TRACKS.find(t => t.id === cfg.trackId) : undefined;
  const tod = track && cfg ? timeOptionsFor(track.theme).find(([v]) => v === cfg.timeOfDay)?.[1] ?? '—' : '—';
  const wx = track && cfg ? weatherOptionsFor(track.theme).find(([v]) => v === cfg.weather)?.[1] ?? '—' : '—';
  return (
    <div className="relative w-full h-full overflow-hidden">
      <Background dim={0.7} />
      <Fit>
        <div className="relative z-10 flex-1 flex flex-col min-h-0 w-full p-6 max-w-[1500px] mx-auto">
          <div className="flex items-center justify-between mb-4 shrink-0">
            <h2 className="font-display text-3xl text-amber-200 tracking-[0.3em]">ONLINE · RAUM <span className="text-amber-100" data-room-code>{lobby.code}</span></h2>
            <Btn pad="back" onClick={() => { lobby.leave(); }}>Raum verlassen</Btn>
          </div>
          <div className="grid grid-cols-[330px_1fr_330px] gap-4 flex-1 min-h-0">
            <Panel title="Spieler">
              <SeatList seats={lobby.seats} me={lobby.slot} />
              <div className="text-[11px] text-stone-400 mt-4 leading-snug">Der Host startet das Rennen, sobald alle bereit sind.</div>
              {lobby.notice && <div className="mt-3 text-sm text-amber-300" data-online-error>{lobby.notice}</div>}
            </Panel>
            <Panel title={track ? track.name : 'Strecke'}>
              {track && cfg ? <>
                <div className="relative h-[330px] w-full rounded overflow-hidden" style={{ background: `radial-gradient(ellipse at 30% 20%, ${THEMES[track.theme].skyHorizon}33, ${THEMES[track.theme].skyTop}22 60%, #000a)` }}>
                  <TrackMap id={track.id} className="w-full h-full" />
                </div>
                <p className="text-stone-300 mt-4 leading-relaxed">{track.desc}</p>
                <div className="grid grid-cols-5 gap-2 mt-4 text-center">
                  {[['Runden', track.type === 'circuit' ? String(cfg.laps) : 'Sprint'], ['Gegner', String(cfg.opponents)], ['Stufe', DIFFICULTIES[cfg.difficulty]?.name ?? '—'], ['Tageszeit', tod], ['Wetter', wx]].map(([a, b]) => (
                    <div key={a} className="bg-black/40 border border-stone-700 p-2"><div className="text-[10px] uppercase tracking-widest text-stone-400">{a}</div><div className="font-display text-amber-200 text-sm truncate">{b}</div></div>
                  ))}
                </div>
              </> : <div className="text-stone-400">Warte auf den Host …</div>}
            </Panel>
            <Panel title="Dein Pod">
              <MyRacer profile={profile} update={update} go={go} />
              <div className="font-display text-amber-200 text-lg mt-3 mb-6">{PODS.find(p => p.id === profile.podId)!.name}</div>
              <Btn big pad="default start" active={lobby.ready} className="w-full" onClick={() => lobby.setMine(profile, !lobby.ready)}>{lobby.ready ? '✓ Bereit' : 'Bereit'}</Btn>
            </Panel>
          </div>
        </div>
      </Fit>
    </div>
  );
}
